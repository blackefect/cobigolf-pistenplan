// Pistenplan-Server. Ansehen kann jeder, Bearbeiten geht nur auf der versteckten Seite und mit Passwort.
// Braucht nur Node.js, keine Zusatzpakete.
import http from 'node:http';
import { Ablage } from './ablage.mjs';
import { Anmeldung } from './anmeldung.mjs';
import { leite, liesJson, sende, sendeJson, sendeTeil } from './antworten.mjs';
import { liesEinstellungen, sag } from './einstellungen.mjs';
import { Abgelehnt } from './fehler.mjs';
import { Seite } from './seite.mjs';

const NICHT_DA =
  '<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Nicht gefunden</title><p style="margin:2em;font:18px sans-serif">Diese Seite gibt es nicht. <a href="/">Zum Pistenplan</a></p></html>\n';
const KEIN_PLATZ = ['EACCES', 'EPERM', 'EROFS', 'ENOSPC', 'EDQUOT'];

async function starte() {
  const e = liesEinstellungen();
  e.hinweise.forEach((h) => sag(h));

  const seite = new Seite(new URL('../Pistenplan.html', import.meta.url));
  const ablage = new Ablage(e.daten, seite.ausgangsstand, sag);
  const anmeldung = new Anmeldung(e);
  await ablage.pruefeOrdner();
  await ablage.laden();
  await anmeldung.bereit();

  const tuer = `/${e.tuer}`;
  const aehnlich = new Set([`${tuer}/`, `${tuer}.html`].map((w) => w.toLowerCase()).concat(tuer.toLowerCase()));

  /** Schreibende Adressen: "METHODE Adresse" -> Funktion */
  const schreiben = {
    'POST /api/anmelden': async (req, res) => {
      const { passwort } = (await liesJson(req, 8192)) ?? {};
      const adresse = anmeldung.adresse(req);
      let keks;
      try {
        keks = await anmeldung.anmelden(req, passwort);
      } catch (fehler) {
        if (fehler instanceof Abgelehnt) sag(`Anmeldung von ${adresse} abgelehnt: ${fehler.message}`);
        throw fehler;
      }
      sag(`Angemeldet: ${adresse}`);
      return sendeJson(req, res, 200, { rev: ablage.plan.rev }, { 'Set-Cookie': keks });
    },
    'POST /api/abmelden': async (req, res) => {
      await liesJson(req, 1024);
      return sendeJson(req, res, 200, {}, { 'Set-Cookie': anmeldung.abmelden(req) });
    },
    'PUT /api/plan': async (req, res) => {
      anmeldung.verlangeSitzung(req);
      const { basis, daten } = (await liesJson(req, 4 * 1024 * 1024)) ?? {};
      const stand = await ablage.speichern(basis, daten);
      sag(`Gespeichert von ${anmeldung.adresse(req)}`);
      return sendeJson(req, res, 200, stand);
    },
  };

  function lesen(req, res, weg) {
    if (weg === '/') return sende(req, res, 200, 'text/html', seite.baue(ablage.plan, { ansicht: true }));
    if (weg === tuer) {
      const zustand = { angemeldet: !!anmeldung.sitzung(req), sperre: e.sperre };
      return sende(req, res, 200, 'text/html', seite.baue(ablage.plan, zustand), {
        'X-Robots-Tag': 'noindex, nofollow',
        'Referrer-Policy': 'no-referrer',
      });
    }
    if (aehnlich.has(weg.toLowerCase())) return leite(res, `${weg.endsWith('/') ? '../' : ''}${e.tuer}`);
    if (seite.teile.has(weg)) return sendeTeil(req, res, seite.teile.get(weg));
    if (weg === '/api/plan') return sendeJson(req, res, 200, ablage.plan);
    if (weg === '/gesund') return sende(req, res, 200, 'text/plain', 'gut\n');
    if (weg === '/vorlage.html' && anmeldung.sitzung(req)) return sende(req, res, 200, 'text/plain', seite.vorlage);
    throw new Abgelehnt(404, 'Diese Seite gibt es nicht.');
  }

  async function bediene(req, res) {
    const weg = req.url.split('?')[0];
    const funktion = schreiben[`${req.method} ${weg}`];
    if (funktion) return funktion(req, res);
    if (req.method === 'GET' || req.method === 'HEAD') return lesen(req, res, weg);
    throw new Abgelehnt(405, 'So geht das nicht.');
  }

  function melde(req, res, fehler) {
    if (res.headersSent) return res.destroy();
    req.resume();
    if (fehler instanceof Abgelehnt) {
      if (fehler.code === 404 && !req.url.startsWith('/api/')) return sende(req, res, 404, 'text/html', NICHT_DA);
      const warten = fehler.mehr.warten ? { 'Retry-After': fehler.mehr.warten } : {};
      return sendeJson(req, res, fehler.code, { fehler: fehler.message, ...fehler.mehr }, warten);
    }
    sag('FEHLER', req.method, req.url, fehler.code ?? '', fehler.message);
    const text = KEIN_PLATZ.includes(fehler.code)
      ? 'Der Server kann im Datenordner nicht schreiben.'
      : 'Auf dem Server ist etwas schiefgegangen.';
    return sendeJson(req, res, 500, { fehler: text });
  }

  const server = http.createServer({ requestTimeout: 30_000, headersTimeout: 10_000 }, (req, res) => {
    bediene(req, res)
      .catch((fehler) => melde(req, res, fehler))
      .catch(() => res.destroy());
  });
  setInterval(() => anmeldung.aufraeumen(), 600e3).unref();

  const beende = (grund) => {
    sag(`Beende (${grund}).`);
    server.close(() => ablage.ruhe().then(() => process.exit(0)));
    server.closeIdleConnections();
    setTimeout(() => process.exit(0), 8000).unref();
  };
  process.on('SIGTERM', beende);
  process.on('SIGINT', beende);

  server.on('error', (fehler) => {
    sag(`FEHLER: Port ${e.port}: ${fehler.message}`);
    process.exit(1);
  });
  server.listen(e.port, () => sag(`Pistenplan läuft auf Port ${e.port}. Ansicht: /  Bearbeiten: ${tuer}`));
}

/** Aufruf durch Docker: Antwortet der Server? */
function gesund() {
  const { port } = liesEinstellungen();
  http
    .get({ host: '127.0.0.1', port, path: '/gesund', timeout: 4000 }, (a) => process.exit(a.statusCode === 200 ? 0 : 1))
    .on('timeout', () => process.exit(1))
    .on('error', () => process.exit(1));
}

if (process.argv[2] === '--gesund') gesund();
else
  starte().catch((fehler) => {
    sag('FEHLER beim Start:', fehler.message);
    process.exit(1);
  });
