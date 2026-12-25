// Pistenplan-Server: Ansehen ist offen, Bearbeiten und Speichern nur nach Anmeldung.
// Ohne Zusatzpakete, nur Node.js.
import http from 'node:http';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promises as fs, readFileSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { brotliCompressSync, constants, gzip, gzipSync } from 'node:zlib';

const U = process.env, PORT = Number(U.PORT) || 8080, DATEN = path.resolve(U.PISTENPLAN_DATEN || '/daten');
const DATEI = path.join(DATEN, 'pistenplan.json'), ALT = path.join(DATEN, 'sicherungen'), BEHALTEN = 200;
const PROXY = /^(1|ja|true)$/i.test(U.PISTENPLAN_PROXY || ''), MINDEST = 8, RUHE = 12 * 3600e3;
const sag = (...t) => console.log(new Date().toISOString(), ...t);
// Versteckte Adresse zum Bearbeiten: ein Wort aus Buchstaben, Ziffern, - und _
const TUER = (() => {
  const w = (U.PISTENPLAN_BEARBEITEN || 'bearbeiten').trim().replace(/^\/+|\/+$/g, '');
  if (/^[A-Za-z0-9_-]{3,80}$/.test(w) && !['api', 'gesund'].includes(w)) return w;
  sag('PISTENPLAN_BEARBEITEN ist ungültig (3 bis 80 Zeichen: Buchstaben ohne Umlaute, Ziffern, - und _). Es gilt: bearbeiten'); return 'bearbeiten';
})();

/* ---------- Passwort ---------- */
function liesPasswort() {
  let p = U.PISTENPLAN_PASSWORT || '';
  if (!p && U.PISTENPLAN_PASSWORT_DATEI) {
    try { p = readFileSync(U.PISTENPLAN_PASSWORT_DATEI, 'utf8'); } catch (e) { sag('Die Passwortdatei ist nicht lesbar:', e.code || e.message, '(unter Linux hilft: chmod 644 passwort.txt)'); }
  }
  p = p.replace(/^\uFEFF/, '').split(/\r?\n/)[0].trim().normalize('NFC');
  if (!p) { sag('Kein Passwort eingerichtet: Der Plan ist nur zum Ansehen da.'); return ''; }
  if ([...p].length < MINDEST) { sag(`Das Passwort ist kürzer als ${MINDEST} Zeichen und wird nicht angenommen: Der Plan ist nur zum Ansehen da.`); return ''; }
  return p;
}
const ableiten = promisify(scrypt), SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

/* ---------- Daten pruefen ---------- */
const istText = (v, max) => typeof v === 'string' && v.length <= max, istZahl = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e6;
function pruefe(d) {   // liefert eine saubere Kopie oder wirft
  const nein = (t) => { throw Object.assign(new Error(t), { nutzer: true }); };
  if (!d || typeof d !== 'object' || Array.isArray(d)) nein('Die Daten haben nicht die erwartete Form.');
  if (!istText(d.titel, 500) || !istText(d.unter, 2000) || !istText(d.notiz, 100000)) nein('Titel oder Notizen der Anlage sind ungültig oder zu lang.');
  if (!d.bahnen || typeof d.bahnen !== 'object') nein('Es fehlen die Bahnen.');
  const o = { fassung: 1, titel: d.titel, unter: d.unter, notiz: d.notiz, bahnen: {} };
  for (let n = 1; n <= 18; n++) {
    const b = d.bahnen[n], wo = `Bahn ${n}: `;
    if (!b || !istText(b.name, 500) || !istText(b.art, 2000) || !istText(b.notiz, 100000)) nein(wo + 'Name, Untertitel oder Notizen sind ungültig oder zu lang.');
    if (!Array.isArray(b.laeufe) || !b.laeufe.length || b.laeufe.length > 60) nein(wo + 'Es braucht 1 bis 60 Läufe.');
    o.bahnen[n] = { name: b.name, art: b.art, notiz: b.notiz, laeufe: b.laeufe.map((l) => {
      if (!l || !istText(l.id, 80) || !istText(l.name, 500) || !/^#[0-9a-f]{6}$/i.test(l.farbe) || !istZahl(l.dauer)) nein(wo + 'Ein Lauf ist ungültig.');
      for (const k of ['text', 'ablegen', 'richtung', 'baelle', 'quelle']) if (!istText(l[k], 20000)) nein(wo + 'Ein Text ist ungültig oder zu lang.');
      if (!Array.isArray(l.p) || l.p.length < 2 || l.p.length > 1000 || !l.p.every((q) => Array.isArray(q) && istZahl(q[0]) && istZahl(q[1]) && (q[4] === null || q[4] === undefined || istZahl(q[4])))) nein(wo + 'Eine Linie ist ungültig.');
      if (!Array.isArray(l.abl) || l.abl.length > 60 || !l.abl.every((q) => Array.isArray(q) && istZahl(q[0]) && istZahl(q[1]))) nein(wo + 'Ein Ablegepunkt ist ungültig.');
      if (!Array.isArray(l.mehr) || l.mehr.length > 60 || !l.mehr.every((q) => q && istText(q.k, 500) && istText(q.v, 20000))) nein(wo + 'Eine eigene Angabe ist ungültig.');
      return { id: l.id, name: l.name, farbe: l.farbe, zeigen: l.zeigen !== false, text: l.text, ablegen: l.ablegen, abl: l.abl.map((q) => [q[0], q[1]]), richtung: l.richtung, baelle: l.baelle, mehr: l.mehr.map((q) => ({ k: q.k, v: q.v })), quelle: l.quelle, dauer: l.dauer, p: l.p.map((q) => [q[0], q[1], q[2] ? 1 : 0, q[3] ? 1 : 0, q[4] ?? null]) };
    }) };
  }
  return o;
}

/* ---------- Ablage ---------- */
let plan = null;            // { rev, gespeichert, ...daten }
let reihe = Promise.resolve();
const neueRev = () => 's' + Date.now().toString(36) + randomBytes(4).toString('hex');
async function schreibe(ziel, inhalt) {   // erst daneben schreiben, dann umbenennen: nie eine halbe Datei
  const t = `${ziel}.${randomBytes(4).toString('hex')}.neu`, f = await fs.open(t, 'w', 0o640);
  try { await f.writeFile(inhalt); await f.sync(); } finally { await f.close(); }
  try { await fs.rename(t, ziel); } catch (e) { await fs.rm(t, { force: true }); throw e; }
}
async function liesPlan(p) { const j = JSON.parse(await fs.readFile(p, 'utf8')); return { rev: istText(j.rev, 80) ? j.rev : neueRev(), gespeichert: istText(j.gespeichert, 40) ? j.gespeichert : '', ...pruefe(j) }; }
async function ladePlan(vorlage) {
  try { plan = await liesPlan(DATEI); sag('Plan geladen, Fassung', plan.rev, plan.gespeichert ? 'vom ' + plan.gespeichert : ''); return; } catch (e) {
    if (e.code !== 'ENOENT') {
      sag('FEHLER: pistenplan.json ist nicht lesbar:', e.message);
      const weg = path.join(DATEN, `pistenplan.defekt-${Date.now()}.json`); await fs.rename(DATEI, weg).then(() => sag('Die defekte Datei liegt jetzt als', path.basename(weg)), () => {});
      for (const n of (await fs.readdir(ALT).catch(() => [])).filter((q) => q.endsWith('.json')).sort().reverse()) try { plan = await liesPlan(path.join(ALT, n)); sag('Wiederhergestellt aus der Sicherung', n); return; } catch { /* naechste */ }
    }
  }
  const { rev, ...d } = vorlage; plan = { rev: rev || neueRev(), gespeichert: '', ...pruefe(d) }; sag('Noch keine gespeicherten Daten, es gilt der Ausgangsstand.');
}
async function sichereAlt() {
  await fs.mkdir(ALT, { recursive: true }); const z = new Date().toISOString().replace(/[:.]/g, '-');
  await schreibe(path.join(ALT, `pistenplan-${z}.json`), JSON.stringify(plan, null, 1));
  const alle = (await fs.readdir(ALT)).filter((q) => /^pistenplan-.*\.json$/.test(q)).sort(); for (const n of alle.slice(0, Math.max(0, alle.length - BEHALTEN))) await fs.rm(path.join(ALT, n), { force: true });
}

/* ---------- Seite ---------- */
const sicher = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const html = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const teile = new Map(); let seite = null;
function ladeVorlage(datei) {   // dieselbe HTML-Datei, die auch allein laeuft, in zwischenspeicherbare Teile zerlegt
  const s = readFileSync(datei, 'utf8'), hol = (re, was) => { const m = re.exec(s); if (!m) throw new Error(`In der Vorlage fehlt: ${was}`); return m[1]; }, skript = (id) => hol(new RegExp(`<script[^>]* id="${id}">([\\s\\S]*?)</script>`), id);
  const teil = (name, endung, typ, inhalt) => {
    const b = Buffer.from(inhalt), n = `${name}.${createHash('sha256').update(b).digest('hex').slice(0, 16)}.${endung}`;
    teile.set('/' + n, { typ, b, gz: gzipSync(b, { level: 9 }), br: brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 9, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }) }); return n;
  };
  const stil = teil('stil', 'css', 'text/css; charset=utf-8', hol(/<style id="stil">([\s\S]*?)<\/style>/, 'stil'));
  const stamm = teil('stamm', 'js', 'text/javascript; charset=utf-8', `window.__PISTENPLAN={"stamm":${skript('stamm').trim()},"ursprung":${skript('ursprung').trim()}};`);
  const programm = teil('programm', 'js', 'text/javascript; charset=utf-8', skript('programm')), ohne = hol(/<noscript>([\s\S]*?)<\/noscript>/, 'noscript');
  const v = Buffer.from(s); teile.set('/vorlage.html', { typ: 'text/plain; charset=utf-8', b: v, gz: gzipSync(v, { level: 9 }), kurz: true });
  const bild = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%231D4FA3'/%3E%3Ccircle cx='16' cy='16' r='8' fill='%23FFD400'/%3E%3C/svg%3E";
  seite = (zustand, versteckt) => { const d = { ...plan }; delete d.gespeichert;
    return `<!DOCTYPE html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${html(plan.titel || 'Pistenplan')}</title>\n${versteckt ? '<meta name="robots" content="noindex, nofollow">\n' : ''}<link rel="icon" href="${bild}">\n<link rel="stylesheet" href="${stil}">\n</head>\n<body>\n<div id="app"></div>\n<noscript>${ohne}</noscript>\n<script type="application/json" id="daten">${sicher(d)}</script>\n<script type="application/json" id="server">${sicher(zustand)}</script>\n<script src="${stamm}"></script>\n<script src="${programm}"></script>\n</body>\n</html>\n`; };
  return JSON.parse(skript('daten'));
}

/* ---------- Anfragen ---------- */
const KOPF = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'SAMEORIGIN', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'self'" };
const zip = promisify(gzip);
async function antworte(req, res, code, typ, inhalt, kopf = {}) {
  let b = Buffer.from(inhalt); const h = { ...KOPF, 'Content-Type': typ, 'Cache-Control': 'no-store', Vary: 'Accept-Encoding', ...kopf };
  if (b.length > 1200 && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) { b = await zip(b); h['Content-Encoding'] = 'gzip'; }
  h['Content-Length'] = b.length; res.writeHead(code, h); res.end(req.method === 'HEAD' ? undefined : b);
}
const json = (req, res, code, o, kopf) => antworte(req, res, code, 'application/json; charset=utf-8', JSON.stringify(o), kopf);
function koerper(req, max) {
  return new Promise((ja, nein) => {
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '') || req.headers['x-pistenplan'] !== '1') return nein(Object.assign(new Error('Anfrage abgelehnt.'), { code: 415 }));
    if (Number(req.headers['content-length']) > max) return nein(Object.assign(new Error('Die Daten sind zu groß.'), { code: 413 }));
    let n = 0; const t = [];
    req.on('data', (c) => { n += c.length; if (n > max) { nein(Object.assign(new Error('Die Daten sind zu groß.'), { code: 413 })); req.removeAllListeners('data'); req.resume(); } else t.push(c); });
    req.on('end', () => { try { ja(JSON.parse(Buffer.concat(t).toString('utf8'))); } catch { nein(Object.assign(new Error('Die Daten sind nicht lesbar.'), { code: 400 })); } }); req.on('error', nein);
  });
}
const sitzungen = new Map(), fingerabdruck = (s) => createHash('sha256').update(s).digest('hex'), KEKS = 'pistenplan_sitzung';
function sitzung(req) {
  const m = new RegExp(`(?:^|;\\s*)${KEKS}=([A-Za-z0-9_-]{43})(?:;|$)`).exec(req.headers.cookie || ''); if (!m) return null;
  const k = fingerabdruck(m[1]), s = sitzungen.get(k); if (!s) return null; if (Date.now() - s.zuletzt > RUHE) { sitzungen.delete(k); return null; } s.zuletzt = Date.now(); return k;
}
const woher = (req) => (PROXY && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress || '?';
const keks = (req, wert, mehr = '') => `${KEKS}=${wert}; Path=/; HttpOnly; SameSite=Strict${PROXY && /^https\b/i.test(req.headers['x-forwarded-proto'] || '') ? '; Secure' : ''}${mehr}`;

/* ---------- Anmeldung mit Bremse ---------- */
const versuche = new Map(); let pruefend = 0;
function gesperrtBis(ip) { const v = versuche.get(ip); return v && v.bis > Date.now() ? v.bis : 0; }
function fehlversuch(ip) { const v = versuche.get(ip) || { n: 0, bis: 0 }; v.n++; v.zuletzt = Date.now(); if (v.n >= 5) v.bis = Date.now() + Math.min(300, 15 * 2 ** (v.n - 5)) * 1000; versuche.set(ip, v); if (versuche.size > 10000) versuche.delete(versuche.keys().next().value); }

async function start() {
  const vorlage = ladeVorlage(new URL('./Pistenplan.html', import.meta.url));
  await fs.mkdir(DATEN, { recursive: true }).catch(() => {});
  let schreibbar = true; try { const p = path.join(DATEN, '.probe'); await fs.writeFile(p, ''); await fs.rm(p); } catch (e) { schreibbar = false; sag(`FEHLER: In ${DATEN} kann nicht geschrieben werden (${e.code}). Speichern ist so nicht möglich. Der Ordner muss dem Benutzer ${process.getuid?.()} gehören.`); }
  await ladePlan(vorlage);
  const pass = liesPasswort(), salz = randomBytes(16), soll = pass ? await ableiten(pass, salz, 64, SCRYPT) : null;
  if (soll) sag(`Bearbeiten ist mit Passwort möglich, Adresse: /${TUER}`);

  async function bediene(req, res) {
    const weg = new URL(req.url, 'http://x').pathname, m = req.method, lesen = m === 'GET' || m === 'HEAD';
    if (lesen && weg === '/') return antworte(req, res, 200, 'text/html; charset=utf-8', seite({ ansicht: true }, false));   // fuer alle: nur ansehen
    if (lesen && weg === `/${TUER}`) return antworte(req, res, 200, 'text/html; charset=utf-8', seite({ angemeldet: !!sitzung(req), gesperrt: !soll }, true), { 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' });
    if (lesen && weg === `/${TUER}/`) { res.writeHead(308, { ...KOPF, Location: `../${TUER}`, 'Content-Length': 0 }); return res.end(); }
    if (lesen && weg === '/vorlage.html' && !sitzung(req)) return antworte(req, res, 404, 'text/plain; charset=utf-8', 'Nicht gefunden\n');
    if (lesen && teile.has(weg)) {
      const t = teile.get(weg), e = req.headers['accept-encoding'] || '', art = t.br && /\bbr\b/.test(e) ? 'br' : /\bgzip\b/.test(e) ? 'gz' : 'b', b = t[art];
      res.writeHead(200, { ...KOPF, 'Content-Type': t.typ, 'Content-Length': b.length, Vary: 'Accept-Encoding', 'Cache-Control': t.kurz ? 'no-store' : 'public, max-age=31536000, immutable', ...(art === 'b' ? {} : { 'Content-Encoding': art === 'br' ? 'br' : 'gzip' }) }); return res.end(m === 'HEAD' ? undefined : b);
    }
    if (lesen && weg === '/gesund') return antworte(req, res, 200, 'text/plain; charset=utf-8', 'gut\n');
    if (lesen && weg === '/api/plan') return json(req, res, 200, plan);
    if (m === 'POST' && weg === '/api/anmelden') {
      const d = await koerper(req, 4096), ip = woher(req);
      if (!soll) return json(req, res, 503, { fehler: 'Auf dem Server ist noch kein Passwort eingerichtet.' });
      const bis = gesperrtBis(ip); if (bis) return json(req, res, 429, { fehler: 'Zu viele Versuche.', warten: Math.ceil((bis - Date.now()) / 1000) }, { 'Retry-After': Math.ceil((bis - Date.now()) / 1000) });
      if (pruefend >= 8) return json(req, res, 429, { fehler: 'Zu viele Versuche.', warten: 5 }, { 'Retry-After': 5 });
      const p = typeof d?.passwort === 'string' ? d.passwort.trim().normalize('NFC') : ''; let gut = false;
      if (p && p.length <= 1024) { pruefend++; try { gut = timingSafeEqual(await ableiten(p, salz, 64, SCRYPT), soll); } finally { pruefend--; } }
      if (!gut) { fehlversuch(ip); sag('Anmeldung abgelehnt von', ip); const w = gesperrtBis(ip); return json(req, res, 401, { fehler: 'Das Passwort stimmt nicht.', warten: w ? Math.ceil((w - Date.now()) / 1000) : 0 }); }
      versuche.delete(ip); const alt = sitzung(req); if (alt) sitzungen.delete(alt); const t = randomBytes(32).toString('base64url'); sitzungen.set(fingerabdruck(t), { zuletzt: Date.now() }); sag('Angemeldet von', ip);
      return json(req, res, 200, { rev: plan.rev }, { 'Set-Cookie': keks(req, t) });
    }
    if (m === 'POST' && weg === '/api/abmelden') { await koerper(req, 1024); const k = sitzung(req); if (k) sitzungen.delete(k); return json(req, res, 200, {}, { 'Set-Cookie': keks(req, '', '; Max-Age=0') }); }
    if (m === 'PUT' && weg === '/api/plan') {
      if (!sitzung(req)) { req.resume(); return json(req, res, 401, { fehler: 'Bitte melde dich an.' }); }
      const d = await koerper(req, 4 * 1024 * 1024), neu = pruefe(d?.daten);
      const erg = await (reihe = reihe.catch(() => {}).then(async () => {
        if (d.basis !== plan.rev) return { code: 409, o: { fehler: 'Inzwischen wurde anderswo gespeichert.', rev: plan.rev, gespeichert: plan.gespeichert } };
        const p = { rev: neueRev(), gespeichert: new Date().toISOString(), ...neu };
        await sichereAlt(); await schreibe(DATEI, JSON.stringify(p, null, 1)); plan = p; sag('Gespeichert, Fassung', p.rev, 'von', woher(req)); return { code: 200, o: { rev: p.rev, gespeichert: p.gespeichert } };
      }));
      return json(req, res, erg.code, erg.o);
    }
    if (weg === '/' || weg.startsWith('/api/') && ['/api/plan', '/api/anmelden', '/api/abmelden'].includes(weg)) { req.resume(); return json(req, res, 405, { fehler: 'So geht das nicht.' }); }
    req.resume(); return antworte(req, res, 404, 'text/plain; charset=utf-8', 'Nicht gefunden\n');
  }
  const s = http.createServer({ requestTimeout: 30000, headersTimeout: 10000, maxHeaderSize: 16384 }, (req, res) => {
    bediene(req, res).catch((e) => {
      if (res.headersSent) return res.destroy(); req.resume();
      if (e.code >= 400 && e.code < 500) return json(req, res, e.code, { fehler: e.message }); if (e.nutzer) return json(req, res, 400, { fehler: e.message });
      if (e instanceof TypeError && e.code === 'ERR_INVALID_URL') return json(req, res, 400, { fehler: 'Ungültige Adresse.' });
      sag('FEHLER', req.method, req.url, e.code || '', e.message); json(req, res, 500, { fehler: ['EACCES', 'EPERM', 'EROFS', 'ENOSPC'].includes(e.code) ? 'Der Server kann im Datenordner nicht schreiben.' : 'Auf dem Server ist etwas schiefgegangen.' });
    });
  });
  const putzen = setInterval(() => { const j = Date.now(); for (const [k, v] of sitzungen) if (j - v.zuletzt > RUHE) sitzungen.delete(k); for (const [k, v] of versuche) if (j - v.zuletzt > 3600e3) versuche.delete(k); }, 600e3); putzen.unref();
  const ende = (g) => { sag('Beende nach', g); s.close(() => reihe.catch(() => {}).finally(() => process.exit(0))); s.closeIdleConnections(); setTimeout(() => process.exit(0), 8000).unref(); }; process.on('SIGTERM', ende); process.on('SIGINT', ende);
  s.on('error', (e) => { sag('FEHLER: Port', PORT, e.message); process.exit(1); });
  s.listen(PORT, () => sag(`Pistenplan läuft auf Port ${PORT}, Daten in ${DATEN}${schreibbar ? '' : ' (nur lesbar)'}`));
}

// Aufruf der Gesundheitspruefung im Container
if (process.argv[2] === '--gesund') {
  http.get({ host: '127.0.0.1', port: PORT, path: '/gesund', timeout: 4000 }, (r) => { r.resume(); process.exit(r.statusCode === 200 ? 0 : 1); }).on('timeout', () => process.exit(1)).on('error', () => process.exit(1));
} else start().catch((e) => { sag('FEHLER beim Start:', e.message); process.exit(1); });
