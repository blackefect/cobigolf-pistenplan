// Prüft den Server ohne Docker: npm run pruefen
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SERVER = fileURLToPath(new URL('../server/start.mjs', import.meta.url)),
  PW = 'Prüf$"wort 18',
  SQLITE = 'application/vnd.sqlite3';
const ordner = mkdtempSync(path.join(tmpdir(), 'pistenplan-')),
  laufend = new Set();
let H;
const freierPort = () =>
  new Promise((ja) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => ja(port));
    });
  });
async function starte(umgebung = {}, daten = mkdtempSync(path.join(ordner, 'd-'))) {
  const port = await freierPort(),
    p = spawn(process.execPath, [SERVER], {
      env: { PATH: process.env.PATH, PORT: port, PISTENPLAN_DATEN: daten, PISTENPLAN_PASSWORT: PW, ...umgebung },
    });
  laufend.add(p);
  const h = {
    port,
    daten,
    log: '',
    ende: () =>
      new Promise((ja) => {
        p.once('exit', (c) => {
          laufend.delete(p);
          ja(c);
        });
        p.kill('SIGTERM');
      }),
  };
  p.stdout.on('data', (d) => {
    h.log += d;
  });
  p.stderr.on('data', (d) => {
    h.log += d;
  });
  for (let i = 0; i < 100 && !h.log.includes('läuft auf Port'); i++) await new Promise((ja) => setTimeout(ja, 50));
  assert.match(h.log, /läuft auf Port/);
  return h;
}
function ruf(h, methode, weg, daten, { kopf = {}, keks, roh } = {}) {
  return new Promise((ja, nein) => {
    const mit = daten !== undefined || roh !== undefined,
      r = request(
        {
          host: '127.0.0.1',
          port: h.port,
          method: methode,
          path: weg,
          headers: {
            ...(mit ? { 'Content-Type': 'application/json' } : {}),
            ...(methode === 'GET' ? {} : { 'X-Pistenplan': '1' }),
            ...(keks ? { Cookie: keks } : {}),
            ...kopf,
          },
        },
        (a) => {
          const t = [];
          a.on('data', (c) => t.push(c));
          a.on('end', () => {
            const roh = Buffer.concat(t),
              text = roh.toString();
            let j = null;
            try {
              j = JSON.parse(text);
            } catch {
              /* kein JSON */
            }
            ja({ code: a.statusCode, kopf: a.headers, roh, text, j });
          });
        },
      );
    r.on('error', nein);
    r.end(roh ?? (mit ? JSON.stringify(daten) : undefined));
  });
}
const melde = (h, name, passwort, o) => ruf(h, 'POST', '/api/anmelden', { name, passwort }, o),
  keksVon = (a) => a.kopf['set-cookie'][0].split(';')[0],
  /** Meldet an und liefert den Keks. */
  als = async (h, name = 'admin', passwort = PW) => {
    const a = await melde(h, name, passwort);
    assert.equal(a.code, 200, `${name}: ${a.text}`);
    return { keks: keksVon(a) };
  },
  plan = async (h) => (await ruf(h, 'GET', '/api/plan')).j,
  klon = (o) => JSON.parse(JSON.stringify(o)),
  /** Legt einen Benutzer an und liefert seinen Eintrag. */
  anlegen = async (h, k, name, rolle = 'bearbeiter', passwort = 'Passwort-' + name) => {
    const a = await ruf(h, 'POST', '/api/benutzer', { name, rolle, passwort }, k);
    assert.equal(a.code, 200, a.text);
    return a.j.benutzer.find((b) => b.name === name);
  };

before(async () => {
  H = await starte();
});
after(async () => {
  for (const p of laufend) p.kill('SIGKILL');
  rmSync(ordner, { recursive: true, force: true });
});

test('Besucher bekommt die Seite, aber keine Benutzerdaten', async () => {
  const a = await ruf(H, 'GET', '/');
  assert.equal(a.code, 200);
  assert.match(a.text, /"ich":null,"sperre":"","fuss":\{"text":/);
  const teile = [...a.text.matchAll(/(?:href|src)="((?:stil|stamm|programm)\.[^"]+)"/g)].map((m) => m[1]);
  assert.equal(teile.length, 3);
  for (const t of teile) assert.equal((await ruf(H, 'GET', '/' + t)).code, 200);
  assert.equal((await ruf(H, 'GET', '/vorlage.html')).code, 404);
  assert.equal((await ruf(H, 'GET', '/bearbeiten')).kopf.location, './');
});

test('ohne Anmeldung geht nichts außer Ansehen', async () => {
  const d = await plan(H);
  for (const [m, w, inhalt] of [
    ['PUT', '/api/plan', { basis: d.rev, daten: d }],
    ['PUT', '/api/passwort', { alt: PW, neu: 'neu-neu-neu' }],
    ['GET', '/api/fassungen'],
    ['POST', '/api/fassungen/1', {}],
    ['PUT', '/api/fusszeile', { text: 'x', links: [] }],
    ['GET', '/api/benutzer'],
    ['POST', '/api/benutzer', { name: 'eve', passwort: 'eve-eve-eve', rolle: 'admin' }],
    ['PUT', '/api/benutzer/1', { passwort: 'eve-eve-eve' }],
    ['DELETE', '/api/benutzer/1'],
    ['GET', '/api/sicherung'],
    ['POST', '/api/sicherung', {}],
  ]) {
    assert.equal((await ruf(H, m, w, inhalt)).code, 401, `${m} ${w}`);
    assert.equal((await ruf(H, m, w, inhalt, { keks: 'pistenplan_sitzung=' + 'A'.repeat(43) })).code, 401, `${m} ${w}`);
  }
  assert.deepEqual(await plan(H), d);
});

test('Bearbeiter dürfen den Plan ändern, aber nichts verwalten', async () => {
  const k = await als(H);
  await anlegen(H, k, 'Berta');
  const b = await als(H, 'BERTA', 'Passwort-Berta');
  for (const [m, w, inhalt] of [
    ['PUT', '/api/fusszeile', { text: 'x', links: [] }],
    ['GET', '/api/benutzer'],
    ['POST', '/api/benutzer', { name: 'eve', passwort: 'eve-eve-eve', rolle: 'admin' }],
    ['PUT', '/api/benutzer/2', { rolle: 'admin' }],
    ['DELETE', '/api/benutzer/1'],
    ['GET', '/api/sicherung'],
    ['POST', '/api/sicherung', {}],
  ])
    assert.equal((await ruf(H, m, w, inhalt, b)).code, 403, `${m} ${w}`);
  const d = await plan(H);
  assert.equal((await ruf(H, 'PUT', '/api/plan', { basis: d.rev, daten: { ...d, titel: 'Von Berta' } }, b)).code, 200);
  const f = (await ruf(H, 'GET', '/api/fassungen', undefined, b)).j.fassungen;
  assert.equal(f[0].benutzer, 'Berta');
  assert.ok(f[0].aktuell && !f[1].aktuell);
});

test('fremde Seiten können nicht im Namen des Angemeldeten schreiben', async () => {
  const d = await plan(H),
    k = await als(H),
    p = { basis: d.rev, daten: d };
  assert.equal((await ruf(H, 'PUT', '/api/plan', p, { ...k, kopf: { 'Content-Type': 'text/plain' } })).code, 415);
  assert.equal((await ruf(H, 'PUT', '/api/plan', p, { ...k, kopf: { 'X-Pistenplan': '' } })).code, 415);
  assert.equal((await ruf(H, 'DELETE', '/api/benutzer/2', undefined, { ...k, kopf: { 'X-Pistenplan': '' } })).code, 415);
  assert.deepEqual(await plan(H), d);
});

test('Speichern, Konflikt und Abmelden', async () => {
  const d = await plan(H),
    a = await melde(H, ' admin ', PW),
    k = { keks: keksVon(a) },
    neu = klon(d);
  assert.deepEqual(a.j.ich, { name: 'admin', rolle: 'admin' });
  assert.match(a.kopf['set-cookie'][0], /HttpOnly; SameSite=Strict/);
  neu.bahnen[9].laeufe[0].baelle = '</script> $& Testball';
  const s = await ruf(H, 'PUT', '/api/plan', { basis: d.rev, daten: neu }, k);
  assert.equal(s.code, 200);
  assert.equal((await plan(H)).bahnen[9].laeufe[0].baelle, '</script> $& Testball');
  assert.ok(!(await ruf(H, 'GET', '/')).text.includes('</script> $&'));
  assert.equal((await ruf(H, 'PUT', '/api/plan', { basis: d.rev, daten: d }, k)).code, 409);
  assert.equal((await ruf(H, 'POST', '/api/abmelden', {}, k)).code, 200);
  assert.equal((await ruf(H, 'PUT', '/api/plan', { basis: s.j.rev, daten: d }, k)).code, 401);
});

test('ungültige Plandaten werden abgelehnt', async () => {
  const d = await plan(H),
    k = await als(H);
  for (const f of [
    (x) => delete x.bahnen[7],
    (x) => {
      x.bahnen[3].laeufe = [];
    },
    (x) => {
      x.bahnen[3].laeufe[0].farbe = 'red';
    },
    (x) => {
      x.bahnen[3].laeufe[0].p = [[1, 2]];
    },
    (x) => {
      x.titel = 5;
    },
  ]) {
    const x = klon(d);
    f(x);
    assert.equal((await ruf(H, 'PUT', '/api/plan', { basis: d.rev, daten: x }, k)).code, 400);
  }
  for (const roh of ['{kaputt', 'null', '[]'])
    assert.ok([400, 409].includes((await ruf(H, 'PUT', '/api/plan', undefined, { ...k, roh })).code), roh);
  assert.deepEqual(await plan(H), d);
});

test('zwei gleichzeitige Speicherungen: genau eine gewinnt', async () => {
  const d = await plan(H),
    k = await als(H);
  const codes = await Promise.all(
    [1, 2, 3].map((i) => ruf(H, 'PUT', '/api/plan', { basis: d.rev, daten: { ...d, titel: `Titel ${i}` } }, k)),
  );
  assert.deepEqual(codes.map((a) => a.code).sort(), [200, 409, 409]);
});

test('frühere Fassung zurückholen, ohne die jetzige zu verlieren', async () => {
  const k = await als(H),
    vorher = await plan(H);
  const s = await ruf(H, 'PUT', '/api/plan', { basis: vorher.rev, daten: { ...vorher, titel: 'Versehen' } }, k);
  const liste = async () => (await ruf(H, 'GET', '/api/fassungen', undefined, k)).j.fassungen;
  const f = await liste();
  const a = await ruf(H, 'POST', `/api/fassungen/${f[1].id}`, {}, k);
  assert.equal(a.code, 200);
  assert.equal((await plan(H)).titel, vorher.titel);
  assert.notEqual(a.j.rev, s.j.rev);
  const g = await liste();
  assert.equal(g.length, f.length + 1);
  assert.match(g[0].notiz, /^zurückgeholt/);
  assert.equal((await ruf(H, 'POST', '/api/fassungen/99999', {}, k)).code, 404);
});

test('Benutzer anlegen: Name, Passwort und Rolle werden geprüft', async () => {
  const k = await als(H),
    neu = async (d) => (await ruf(H, 'POST', '/api/benutzer', d, k)).code;
  assert.equal(await neu({ name: 'Jörg Müller', passwort: 'gut genug', rolle: 'bearbeiter' }), 200);
  assert.equal(await neu({ name: 'JÖRG müller', passwort: 'gut genug', rolle: 'bearbeiter' }), 409);
  for (const d of [
    { name: 'x', passwort: 'gut genug', rolle: 'bearbeiter' },
    { name: '<b>eve</b>', passwort: 'gut genug', rolle: 'bearbeiter' },
    { name: 'eve', passwort: 'kurz', rolle: 'bearbeiter' },
    { name: 'eve', passwort: 'gut genug', rolle: 'chef' },
    { name: 'eve', passwort: 'gut genug' },
    { name: 5, passwort: 5, rolle: 5 },
    null,
  ])
    assert.equal(await neu(d), 400, JSON.stringify(d));
  const liste = (await ruf(H, 'GET', '/api/benutzer', undefined, k)).text;
  assert.ok(!liste.includes('scrypt') && !liste.includes('eve'));
});

test('sperren, neues Passwort und löschen wirken sofort', async () => {
  const k = await als(H),
    c = await anlegen(H, k, 'Carla'),
    weg = `/api/benutzer/${c.id}`,
    darf = async (s) => (await ruf(H, 'GET', '/api/fassungen', undefined, s)).code;
  let s = await als(H, 'carla', 'Passwort-Carla');
  assert.equal((await ruf(H, 'PUT', weg, { aktiv: false }, k)).code, 200);
  assert.equal(await darf(s), 401);
  assert.equal((await melde(H, 'Carla', 'Passwort-Carla')).code, 401);
  await ruf(H, 'PUT', weg, { aktiv: true }, k);
  assert.equal(await darf(s), 401, 'alte Sitzung lebt nicht wieder auf');
  s = await als(H, 'Carla', 'Passwort-Carla');
  await ruf(H, 'PUT', weg, { passwort: 'ganz neues Wort' }, k);
  assert.equal(await darf(s), 401);
  s = await als(H, 'Carla', 'ganz neues Wort');
  await ruf(H, 'PUT', weg, { rolle: 'admin' }, k);
  assert.equal((await ruf(H, 'GET', '/api/benutzer', undefined, s)).code, 200, 'neue Rolle gilt sofort');
  assert.equal((await ruf(H, 'DELETE', weg, undefined, k)).code, 200);
  assert.equal(await darf(s), 401);
  assert.equal((await ruf(H, 'DELETE', weg, undefined, k)).code, 404);
});

test('es bleibt immer ein Admin übrig', async () => {
  const h = await starte(),
    k = await als(h),
    id = (await ruf(h, 'GET', '/api/benutzer', undefined, k)).j.benutzer[0].id;
  assert.equal((await ruf(h, 'PUT', `/api/benutzer/${id}`, { rolle: 'bearbeiter' }, k)).code, 409);
  assert.equal((await ruf(h, 'PUT', `/api/benutzer/${id}`, { aktiv: false }, k)).code, 409);
  assert.equal((await ruf(h, 'DELETE', `/api/benutzer/${id}`, undefined, k)).code, 409);
  const z = await anlegen(h, k, 'Zweiter', 'admin');
  await ruf(h, 'PUT', `/api/benutzer/${z.id}`, { aktiv: false }, k);
  assert.equal((await ruf(h, 'PUT', `/api/benutzer/${id}`, { rolle: 'bearbeiter' }, k)).code, 409, 'ein gesperrter Admin zählt nicht');
  await h.ende();
});

test('eigenes Passwort: altes nötig, andere Geräte werden abgemeldet', async () => {
  const k = await als(H);
  await anlegen(H, k, 'Dora');
  const hier = await als(H, 'Dora', 'Passwort-Dora'),
    dort = await als(H, 'Dora', 'Passwort-Dora'),
    setze = async (alt, neu) => (await ruf(H, 'PUT', '/api/passwort', { alt, neu }, hier)).code;
  assert.equal(await setze('falsch', 'neues Passwort'), 403);
  assert.equal(await setze('Passwort-Dora', 'kurz'), 400);
  assert.equal(await setze('Passwort-Dora', 'neues Passwort'), 200);
  assert.equal((await ruf(H, 'GET', '/api/fassungen', undefined, hier)).code, 200);
  assert.equal((await ruf(H, 'GET', '/api/fassungen', undefined, dort)).code, 401);
  await als(H, 'Dora', 'neues Passwort');
});

test('Copyright und Links: speichern, prüfen, ausliefern', async () => {
  const k = await als(H),
    setze = (d) => ruf(H, 'PUT', '/api/fusszeile', d, k);
  const gut = {
    text: '© 2026 Verein </script><b>',
    links: [{ name: 'Impressum', adresse: 'https://example.org/impressum?a=1&b=2' }],
    zusatz: 'Fotos: Verein </script>\nVermessung: 2026',
  };
  assert.deepEqual((await setze({ text: 'wie bis Version 1.7', links: [] })).j, { text: 'wie bis Version 1.7', links: [], zusatz: '' });
  assert.deepEqual((await setze({ ...gut, zusatz: `  ${gut.zusatz}\n\n` })).j, gut);
  const s = (await ruf(H, 'GET', '/')).text;
  assert.ok(s.includes('© 2026 Verein \\u003c/script>') && !s.includes('Verein </script>'));
  assert.ok(s.includes('Vermessung: 2026'));
  for (const d of [
    { text: 5, links: [] },
    { text: 'x'.repeat(5001), links: [] },
    { text: 'x' },
    { text: 'x', links: [], zusatz: 5 },
    { text: 'x', links: [], zusatz: 'x'.repeat(5001) },
    { text: 'x', links: [{ name: 'Böse', adresse: 'javascript:alert(1)' }] },
    { text: 'x', links: [{ name: 'Böse', adresse: ' data:text/html,x' }] },
    { text: 'x', links: [{ name: '', adresse: 'https://example.org' }] },
    { text: 'x', links: Array(11).fill({ name: 'a', adresse: 'https://example.org' }) },
    null,
  ])
    assert.equal((await setze(d)).code, 400, JSON.stringify(d)?.slice(0, 80));
  assert.ok((await ruf(H, 'GET', '/')).text.includes('© 2026 Verein'));
});

test('Sicherung herunterladen und einspielen', async () => {
  const h = await starte(),
    k = await als(h);
  await anlegen(h, k, 'Emil');
  await ruf(h, 'PUT', '/api/fusszeile', { text: 'gesichert', links: [] }, k);
  const s = await ruf(h, 'GET', '/api/sicherung', undefined, k);
  assert.equal(s.code, 200);
  assert.match(s.kopf['content-disposition'], /pistenplan-[\d-]+\.sqlite/);
  const d = await plan(h);
  await ruf(h, 'PUT', '/api/plan', { basis: d.rev, daten: { ...d, titel: 'später' } }, k);
  await ruf(h, 'PUT', '/api/fusszeile', { text: 'später', links: [] }, k);
  await anlegen(h, k, 'Frieda', 'admin');

  const spiele = (roh) => ruf(h, 'POST', '/api/sicherung', undefined, { ...k, roh, kopf: { 'Content-Type': SQLITE } });
  const leer = path.join(h.daten, 'leer.sqlite');
  new DatabaseSync(leer).exec('PRAGMA user_version = 1; CREATE TABLE x (y)');
  for (const roh of [Buffer.from('Quatsch'), Buffer.alloc(0), s.roh.subarray(0, s.roh.length / 2), readFileSync(leer)])
    assert.equal((await spiele(roh)).code, 400);
  const neuer = path.join(h.daten, 'neuer.sqlite');
  new DatabaseSync(neuer).exec('PRAGMA user_version = 99; CREATE TABLE x (y)');
  assert.match((await spiele(readFileSync(neuer))).j.fehler, /neueren Fassung/);
  assert.equal((await plan(h)).titel, 'später', 'nach Fehlversuchen unverändert');

  assert.equal((await spiele(s.roh)).code, 200);
  assert.deepEqual(await plan(h), d);
  assert.equal((await ruf(h, 'GET', '/api/benutzer', undefined, k)).code, 401, 'alle sind abgemeldet');
  const namen = (await ruf(h, 'GET', '/api/benutzer', undefined, await als(h))).j.benutzer.map((b) => b.name);
  assert.deepEqual(namen, ['admin', 'Emil']);
  assert.match((await ruf(h, 'GET', '/')).text, /"text":"gesichert"/);
  const ordner = readdirSync(path.join(h.daten, 'sicherungen'));
  assert.equal(ordner.filter((n) => n.startsWith('vorher-')).length, 1);
  assert.equal(ordner.filter((n) => n.startsWith('.')).length, 0, 'keine Reste');
  await h.ende();
  const h2 = await starte({}, h.daten);
  assert.deepEqual(await plan(h2), d);
  await h2.ende();
});

test('nur bekannte Adressen', async () => {
  for (const w of ['/server.mjs', '/pistenplan.sqlite', '/..%2f..%2fetc/passwd', '/api/', '/%00', '/api/benutzer/1/x'])
    assert.equal((await ruf(H, 'GET', w)).code, 404, w);
  assert.equal((await ruf(H, 'DELETE', '/api/plan')).code, 405);
});

test('Bremse nach fünf falschen Passwörtern', async () => {
  const h = await starte({ PISTENPLAN_PROXY: '1' }),
    ip = (x) => ({ kopf: { 'X-Forwarded-For': '9.9.9.9, ' + x, 'X-Forwarded-Proto': 'https' } });
  for (const name of ['admin', 'admin', 'gibtesnicht', undefined, 'admin'])
    assert.equal((await melde(h, name, 'falsch', ip('1.1.1.1'))).code, 401);
  assert.equal((await melde(h, 'admin', PW, ip('1.1.1.1'))).code, 429);
  const a = await melde(h, 'admin', PW, ip('2.2.2.2'));
  assert.equal(a.code, 200);
  assert.match(a.kopf['set-cookie'][0], /; Secure/);
  assert.ok(!h.log.includes(PW));
  await h.ende();
});

test('ohne oder mit zu kurzem Passwort gibt es keinen Admin', async () => {
  for (const p of ['', 'kurz']) {
    const h = await starte({ PISTENPLAN_PASSWORT: p });
    assert.equal((await melde(h, 'admin', p)).code, 503);
    assert.match((await ruf(h, 'GET', '/')).text, p ? /"sperre":"kurz"/ : /"sperre":"fehlt"/);
    assert.match(h.log, /ACHTUNG/);
    await h.ende();
  }
});

test('Neustart: Daten, Sitzung und im Fenster geändertes Passwort bleiben', async () => {
  const h = await starte(),
    k = await als(h),
    d = await plan(h);
  const s = await ruf(h, 'PUT', '/api/plan', { basis: d.rev, daten: { ...d, titel: 'eins' } }, k);
  assert.equal((await ruf(h, 'PUT', '/api/passwort', { alt: PW, neu: 'im Fenster geändert' }, k)).code, 200);
  assert.equal(await h.ende(), 0);
  assert.equal(statSync(path.join(h.daten, 'pistenplan.sqlite')).mode & 0o777, 0o600);
  assert.ok(!readFileSync(path.join(h.daten, 'pistenplan.sqlite')).includes('im Fenster geändert'));

  const h2 = await starte({}, h.daten);
  assert.deepEqual([(await plan(h2)).titel, (await plan(h2)).rev], ['eins', s.j.rev]);
  assert.equal((await ruf(h2, 'GET', '/api/benutzer', undefined, k)).code, 200, 'Sitzung lebt weiter');
  assert.equal((await melde(h2, 'admin', PW)).code, 401);
  await als(h2, 'admin', 'im Fenster geändert');
  await h2.ende();

  const h3 = await starte({ PISTENPLAN_PASSWORT: 'Neu aus der .env' }, h.daten);
  assert.equal((await ruf(h3, 'GET', '/api/benutzer', undefined, k)).code, 401, 'neues Passwort in der .env meldet ab');
  await als(h3, 'admin', 'Neu aus der .env');
  await h3.ende();

  const h4 = await starte({ PISTENPLAN_PASSWORT: 'kurz' }, h.daten);
  assert.match(h4.log, /nicht übernommen/);
  await als(h4, 'admin', 'Neu aus der .env');
  await h4.ende();
});

test('ein ausgesperrter Admin kommt über die .env wieder hinein', async () => {
  const h = await starte(),
    k = await als(h);
  await anlegen(h, k, 'Gerd', 'admin');
  const g = await als(h, 'Gerd', 'Passwort-Gerd'),
    id = (await ruf(h, 'GET', '/api/benutzer', undefined, g)).j.benutzer.find((b) => b.name === 'admin').id;
  assert.equal((await ruf(h, 'PUT', `/api/benutzer/${id}`, { aktiv: false, rolle: 'bearbeiter' }, g)).code, 200);
  await h.ende();
  const h2 = await starte({ PISTENPLAN_PASSWORT: 'Zurück im Spiel' }, h.daten);
  assert.equal((await ruf(h2, 'GET', '/api/benutzer', undefined, await als(h2, 'admin', 'Zurück im Spiel'))).code, 200);
  await h2.ende();
});

test('Umstieg von Version 1.1: gespeicherte Dateien kommen in die Datenbank', async () => {
  const d = await plan(H),
    daten = mkdtempSync(path.join(ordner, 'alt-')),
    alt = path.join(daten, 'sicherungen'),
    datei = (name, rev, gespeichert, titel) => writeFileSync(path.join(daten, name), JSON.stringify({ ...d, rev, gespeichert, titel }));
  mkdirSync(alt);
  datei('sicherungen/pistenplan-2026-12-24T10-00-00-000Z.json', 'v1', '', 'Ausgang');
  datei('sicherungen/pistenplan-2026-12-24T11-00-00-000Z.json', 's1', '2026-12-24T10:00:00.000Z', 'eins');
  writeFileSync(path.join(alt, 'pistenplan-2026-12-24T12-00-00-000Z.json'), '{halb');
  datei('pistenplan.json', 's3', '2026-12-24T12:00:00.000Z', 'drei');
  const h = await starte({}, daten);
  const p = await plan(h);
  assert.deepEqual([p.titel, p.rev, p.gespeichert], ['drei', 's3', '2026-12-24T12:00:00.000Z']);
  assert.match(h.log, /2 bisherige Fassungen/);
  assert.match(h.log, /ACHTUNG: pistenplan-2026-12-24T12/);
  const f = (await ruf(h, 'GET', '/api/fassungen', undefined, await als(h))).j.fassungen;
  assert.deepEqual(
    f.map((x) => x.gespeichert),
    ['2026-12-24T12:00:00.000Z', '2026-12-24T10:00:00.000Z', ''],
  );
  assert.ok(existsSync(path.join(daten, 'alt-pistenplan.json')) && existsSync(path.join(daten, 'alt-sicherungen')), 'nichts gelöscht');
  await h.ende();
  const h2 = await starte({}, daten);
  assert.equal((await plan(h2)).rev, 's3');
  assert.ok(!h2.log.includes('übernommen'));
  await h2.ende();
});

test('Umstieg von Version 1.4: Linien aus dem Video verschwinden einmalig, Eigenes bleibt', async () => {
  const video = (id, p) => ({ ...lauf(id, p), name: 'Im Video', zeigen: false, quelle: 'Im Video gemessen' }),
    lauf = (id, p) => ({ ...d.bahnen[2].laeufe[0], id, p }),
    d = await plan(H),
    echt = JSON.parse(readFileSync(new URL('video-2.json', import.meta.url), 'utf8')); // Linie v2 aus Version 1.4
  const h = await starte(),
    k = await als(h),
    vorher = await plan(h);
  assert.ok(!JSON.stringify(vorher).includes('Im Video'), 'der Ausgangsstand hat keine mehr');
  vorher.bahnen[2].laeufe.push(video('v2', echt));
  vorher.bahnen[3].laeufe.push(video('v3', echt)); // von Hand umgezeichnet
  vorher.bahnen[4].laeufe = [{ ...video('v2', echt), name: 'Einziger' }];
  vorher.notiz = 'meine Notiz';
  assert.equal((await ruf(h, 'PUT', '/api/plan', { basis: vorher.rev, daten: vorher }, k)).code, 200);
  await ruf(h, 'PUT', '/api/fusszeile', { text: 'Plan des Vereins, „Im Video“ nach dem Videopistenplan 2022.', links: [] }, k);
  await h.ende();
  const db = new DatabaseSync(path.join(h.daten, 'pistenplan.sqlite'));
  db.exec("DELETE FROM angaben WHERE name = 'ohneVideoLinien'"); // so sieht eine Datenbank aus Version 1.4 aus
  db.close();

  const h2 = await starte({}, h.daten),
    p = await plan(h2),
    namen = (n) => p.bahnen[n].laeufe.map((l) => l.id);
  assert.match(h2.log, /1 Linie\(n\) aus dem Video entfernt/);
  assert.deepEqual([namen(2).includes('v2'), namen(3).includes('v3'), namen(4)], [false, true, ['v2']]);
  assert.equal(p.notiz, 'meine Notiz');
  assert.match((await ruf(h2, 'GET', '/')).text, /"text":"Plan des Vereins\."/);
  const k2 = await als(h2),
    f = (await ruf(h2, 'GET', '/api/fassungen', undefined, k2)).j.fassungen;
  assert.deepEqual([f[0].benutzer, f[0].notiz, f[1].benutzer], ['Pistenplan', 'Linien aus dem Video entfernt', 'admin']);
  assert.equal((await ruf(h2, 'POST', `/api/fassungen/${f[1].id}`, {}, k2)).code, 200, 'zurückholbar');
  await h2.ende();
  const h3 = await starte({}, h.daten);
  assert.ok(
    (await plan(h3)).bahnen[2].laeufe.some((l) => l.id === 'v2'),
    'Zurückgeholtes bleibt beim nächsten Start',
  );
  await h3.ende();
});

test('Umstieg von Version 1.6: Untertitel verschwinden, alles andere bleibt', async () => {
  const h = await starte(),
    ohne = await plan(h);
  await h.ende();
  const datei = path.join(h.daten, 'pistenplan.sqlite'),
    { rev, gespeichert, ...alt } = structuredClone(ohne);
  alt.unter = 'Untertitel der Anlage';
  for (const b of Object.values(alt.bahnen)) b.art = 'Untertitel der Bahn';
  alt.bahnen[7].notiz = 'bleibt';
  const db = new DatabaseSync(datei);
  db.prepare('UPDATE fassungen SET daten = ?').run(JSON.stringify(alt)); // so sieht eine Datenbank aus Version 1.6 aus
  db.close();

  const h2 = await starte({}, h.daten),
    seite = (await ruf(h2, 'GET', '/')).text,
    p = await plan(h2);
  assert.ok(!seite.includes('Untertitel der'), 'auch nicht im Quelltext der Seite');
  assert.equal(p.bahnen[7].notiz, 'bleibt');
  p.bahnen[7].notiz = ohne.bahnen[7].notiz;
  assert.deepEqual(p, ohne);

  // Die Oberfläche schickt die alten Felder nicht mehr mit, offene Seiten aus Version 1.6 noch schon.
  const k = await als(h2);
  delete p.unter;
  for (const b of Object.values(p.bahnen)) delete b.art;
  const r = await ruf(h2, 'PUT', '/api/plan', { basis: p.rev, daten: p }, k);
  assert.equal(r.code, 200);
  assert.equal((await ruf(h2, 'PUT', '/api/plan', { basis: r.j.rev, daten: alt }, k)).code, 200);
  assert.ok(!(await ruf(h2, 'GET', '/')).text.includes('Untertitel der'));
  await h2.ende();
});

test('Umstieg mit beschädigter pistenplan.json nimmt die letzte Sicherung', async () => {
  const d = await plan(H),
    daten = mkdtempSync(path.join(ordner, 'alt-'));
  mkdirSync(path.join(daten, 'sicherungen'));
  writeFileSync(
    path.join(daten, 'sicherungen/pistenplan-1.json'),
    JSON.stringify({ ...d, rev: 'a', gespeichert: '2026-12-24T10:00:00Z', titel: 'heil' }),
  );
  writeFileSync(path.join(daten, 'pistenplan.json'), '{halb');
  const h = await starte({}, daten);
  assert.equal((await plan(h)).titel, 'heil');
  await h.ende();
});

test('beschädigte Datenbank: Der Server startet nicht und überschreibt nichts', async () => {
  const h = await starte();
  await h.ende();
  const datei = path.join(h.daten, 'pistenplan.sqlite');
  const kaputt = readFileSync(datei).fill(7, 100, 9000);
  writeFileSync(datei, kaputt);
  const p = spawn(process.execPath, [SERVER], {
    env: { PATH: process.env.PATH, PORT: await freierPort(), PISTENPLAN_DATEN: h.daten, PISTENPLAN_PASSWORT: PW },
  });
  let log = '';
  p.stdout.on('data', (t) => (log += t));
  assert.equal(await new Promise((ja) => p.once('exit', ja)), 1);
  assert.match(log, /FEHLER beim Start: Die Datenbank .*pistenplan\.sqlite ist beschädigt/);
  assert.deepEqual(readFileSync(datei), kaputt);
});

test('Passwort mit Sonderzeichen, Umlauten vom Mac und Leerzeichen am Rand', async () => {
  const wort = 'Ä$b $HOME #1 "x" 100% ü!';
  const h = await starte({ PISTENPLAN_PASSWORT: `  ${wort}\r` });
  assert.match(h.log, /übernommen \(24 Zeichen\)/);
  await als(h, 'admin', wort);
  await als(h, 'Admin', wort.normalize('NFD'));
  assert.equal((await melde(h, 'admin', wort.toLowerCase())).code, 401);
  assert.equal((await melde(h, 'admin', undefined)).code, 401);
  await h.ende();
});
