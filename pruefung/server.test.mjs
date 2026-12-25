// Prüft den Server ohne Docker: npm run pruefen
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { liesEinstellungen } from '../server/einstellungen.mjs';

const SERVER = fileURLToPath(new URL('../server/start.mjs', import.meta.url)),
  PW = 'Prüf$"wort 18',
  TUER = 'probe-tuer';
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
      env: { PATH: process.env.PATH, PORT: port, PISTENPLAN_DATEN: daten, PISTENPLAN_BEARBEITEN: TUER, ...umgebung },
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
            ...(mit ? { 'Content-Type': 'application/json', 'X-Pistenplan': '1' } : {}),
            ...(keks ? { Cookie: keks } : {}),
            ...kopf,
          },
        },
        (a) => {
          const t = [];
          a.on('data', (c) => t.push(c));
          a.on('end', () => {
            const text = Buffer.concat(t).toString();
            let j = null;
            try {
              j = JSON.parse(text);
            } catch {
              /* kein JSON */
            }
            ja({ code: a.statusCode, kopf: a.headers, text, j });
          });
        },
      );
    r.on('error', nein);
    r.end(roh ?? (mit ? JSON.stringify(daten) : undefined));
  });
}
const anmelden = (h, passwort, o) => ruf(h, 'POST', '/api/anmelden', { passwort }, o),
  keksVon = (a) => a.kopf['set-cookie'][0].split(';')[0],
  plan = async (h) => (await ruf(h, 'GET', '/api/plan')).j,
  klon = (o) => JSON.parse(JSON.stringify(o));
before(async () => {
  H = await starte({ PISTENPLAN_PASSWORT: PW });
});
after(async () => {
  for (const p of laufend) p.kill('SIGKILL');
  rmSync(ordner, { recursive: true, force: true });
});

test('öffentliche Seite verrät die versteckte Adresse nicht', async () => {
  const a = await ruf(H, 'GET', '/');
  assert.equal(a.code, 200);
  assert.match(a.text, /"ansicht":true/);
  let alles = a.text;
  const teile = [...a.text.matchAll(/(?:href|src)="((?:stil|stamm|programm)\.[^"]+)"/g)].map((m) => m[1]);
  assert.equal(teile.length, 3);
  for (const t of teile) {
    const b = await ruf(H, 'GET', '/' + t);
    assert.equal(b.code, 200);
    alles += b.text;
  }
  assert.ok(!alles.includes(TUER));
  assert.equal((await ruf(H, 'GET', '/bearbeiten')).code, 404);
  assert.equal((await ruf(H, 'GET', '/vorlage.html')).code, 404);
});
test('versteckte Seite ist da und bleibt Suchmaschinen fern', async () => {
  const a = await ruf(H, 'GET', '/' + TUER);
  assert.equal(a.code, 200);
  assert.match(a.text, /"angemeldet":false/);
  assert.match(a.kopf['x-robots-tag'], /noindex/);
  assert.equal((await ruf(H, 'GET', `/${TUER}/`)).code, 302);
  for (const w of [`/${TUER.toUpperCase()}`, `/${TUER}.html`]) assert.equal((await ruf(H, 'GET', w)).kopf.location, TUER, w);
});
test('ohne Anmeldung oder eigenen Kopf kein Speichern', async () => {
  const d = await plan(H),
    k = keksVon(await anmelden(H, PW)),
    p = { basis: d.rev, daten: d };
  assert.equal((await ruf(H, 'PUT', '/api/plan', p)).code, 401);
  assert.equal((await ruf(H, 'PUT', '/api/plan', p, { keks: 'pistenplan_sitzung=' + 'A'.repeat(43) })).code, 401);
  assert.equal((await ruf(H, 'PUT', '/api/plan', p, { keks: k, kopf: { 'Content-Type': 'text/plain' } })).code, 415);
  assert.equal((await ruf(H, 'PUT', '/api/plan', p, { keks: k, kopf: { 'X-Pistenplan': '' } })).code, 415);
  assert.deepEqual(await plan(H), d);
});
test('Speichern, Konflikt, Sicherung und Abmelden', async () => {
  const d = await plan(H),
    a = await anmelden(H, PW),
    k = keksVon(a),
    neu = klon(d);
  assert.match(a.kopf['set-cookie'][0], /HttpOnly; SameSite=Strict/);
  neu.bahnen[9].laeufe[0].baelle = '</script> $& Testball';
  const s = await ruf(H, 'PUT', '/api/plan', { basis: d.rev, daten: neu }, { keks: k });
  assert.equal(s.code, 200);
  assert.equal((await plan(H)).bahnen[9].laeufe[0].baelle, '</script> $& Testball');
  assert.ok(!(await ruf(H, 'GET', '/')).text.includes('</script> $&'));
  assert.equal((await ruf(H, 'PUT', '/api/plan', { basis: d.rev, daten: d }, { keks: k })).code, 409);
  assert.equal(readdirSync(path.join(H.daten, 'sicherungen')).length, 1);
  assert.equal((await ruf(H, 'POST', '/api/abmelden', {}, { keks: k })).code, 200);
  assert.equal((await ruf(H, 'PUT', '/api/plan', { basis: s.j.rev, daten: d }, { keks: k })).code, 401);
});
test('ungültige Daten werden abgelehnt', async () => {
  const d = await plan(H),
    k = keksVon(await anmelden(H, PW));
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
    assert.equal((await ruf(H, 'PUT', '/api/plan', { basis: d.rev, daten: x }, { keks: k })).code, 400);
  }
  assert.equal((await ruf(H, 'PUT', '/api/plan', undefined, { keks: k, roh: '{kaputt' })).code, 400);
  assert.deepEqual(await plan(H), d);
});
test('nur bekannte Adressen', async () => {
  for (const w of ['/server.mjs', '/passwort.txt', '/..%2f..%2fetc/passwd', '/api/', '/%00'])
    assert.equal((await ruf(H, 'GET', w)).code, 404, w);
});
test('Bremse nach fünf falschen Passwörtern', async () => {
  const h = await starte({ PISTENPLAN_PASSWORT: PW, PISTENPLAN_PROXY: '1' }),
    ip = (x) => ({ kopf: { 'X-Forwarded-For': '9.9.9.9, ' + x, 'X-Forwarded-Proto': 'https' } });
  for (let i = 0; i < 5; i++) assert.equal((await anmelden(h, 'falsch', ip('1.1.1.1'))).code, 401);
  assert.equal((await anmelden(h, PW, ip('1.1.1.1'))).code, 429);
  const a = await anmelden(h, PW, ip('2.2.2.2'));
  assert.equal(a.code, 200);
  assert.match(a.kopf['set-cookie'][0], /; Secure/);
  assert.ok(!h.log.includes(PW));
  await h.ende();
});
test('ohne oder mit zu kurzem Passwort bleibt Bearbeiten gesperrt', async () => {
  for (const p of ['', 'kurz']) {
    const h = await starte({ PISTENPLAN_PASSWORT: p });
    assert.equal((await anmelden(h, p)).code, 503);
    assert.match((await ruf(h, 'GET', '/' + TUER)).text, p ? /"sperre":"kurz"/ : /"sperre":"fehlt"/);
    assert.match(h.log, /ACHTUNG/);
    await h.ende();
  }
});
test('Daten überstehen Neustart und eine beschädigte Datei', async () => {
  const h = await starte({ PISTENPLAN_PASSWORT: PW });
  let d = await plan(h);
  const k = keksVon(await anmelden(h, PW));
  for (const t of ['eins', 'zwei']) {
    d.titel = t;
    d.rev = (await ruf(h, 'PUT', '/api/plan', { basis: d.rev, daten: d }, { keks: k })).j.rev;
  }
  assert.equal(await h.ende(), 0);
  const h2 = await starte({ PISTENPLAN_PASSWORT: PW }, h.daten);
  assert.equal((await plan(h2)).titel, 'zwei');
  await h2.ende();
  writeFileSync(path.join(h.daten, 'pistenplan.json'), '{halb');
  const h3 = await starte({ PISTENPLAN_PASSWORT: PW }, h.daten);
  assert.equal((await plan(h3)).titel, 'eins');
  assert.ok(readdirSync(h.daten).some((n) => n.startsWith('pistenplan.defekt-')));
  await h3.ende();
});
test('Passwort mit Sonderzeichen, Umlauten vom Mac und Leerzeichen am Rand', async () => {
  const wort = 'Ä$b $HOME #1 "x" 100% ü!';
  const h = await starte({ PISTENPLAN_PASSWORT: `  ${wort}\r` });
  assert.match(h.log, /Passwort geladen \(24 Zeichen\)/);
  assert.equal((await anmelden(h, wort)).code, 200);
  assert.equal((await anmelden(h, wort.normalize('NFD'))).code, 200);
  assert.equal((await anmelden(h, wort.toLowerCase())).code, 401);
  assert.equal((await anmelden(h, undefined)).code, 401);
  await h.ende();
});
test('zwei gleichzeitige Speicherungen: genau eine gewinnt', async () => {
  const d = await plan(H);
  const k = keksVon(await anmelden(H, PW));
  const codes = await Promise.all(
    [1, 2, 3].map((i) => ruf(H, 'PUT', '/api/plan', { basis: d.rev, daten: { ...d, titel: `Titel ${i}` } }, { keks: k })),
  );
  assert.deepEqual(codes.map((a) => a.code).sort(), [200, 409, 409]);
});
test('Einstellungen: ungültige Werte fallen auf den Standard zurück', () => {
  const e = liesEinstellungen({ PISTENPLAN_BEARBEITEN: 'mit/pfad', PISTENPLAN_PASSWORT: 'gut-genug', PISTENPLAN_PROXY: ' ja ' });
  assert.equal(e.tuer, 'bearbeiten');
  assert.equal(e.proxy, true);
  assert.equal(e.sperre, '');
  assert.equal(liesEinstellungen({ PISTENPLAN_BEARBEITEN: '/platzwart-7k2/' }).tuer, 'platzwart-7k2');
  assert.equal(liesEinstellungen({}).sperre, 'fehlt');
});
