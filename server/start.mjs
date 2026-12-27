// Pistenplan-Server. Ansehen kann jeder. Der Admin-Knopf öffnet die Verwaltung, dafür braucht es ein Benutzerkonto.
// Braucht nur Node.js ab Version 22.13, keine Zusatzpakete.
import { mkdirSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { Ablage } from './ablage.mjs';
import { Anmeldung } from './anmeldung.mjs';
import { leite, liesJson, liesRoh, sende, sendeDatei, sendeJson, sendeTeil } from './antworten.mjs';
import { Benutzer } from './benutzer.mjs';
import { Angaben, oeffneDatenbank } from './datenbank.mjs';
import { liesEinstellungen, sag } from './einstellungen.mjs';
import { Abgelehnt } from './fehler.mjs';
import { pruefeFusszeile } from './fusszeile.mjs';
import { Seite } from './seite.mjs';
import { Sicherung } from './sicherung.mjs';
import { steigeUm } from './umstieg.mjs';

const NICHT_DA =
  '<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Nicht gefunden</title><p style="margin:0;padding:2em;background:#02005B;color:#fff;font:18px sans-serif">Diese Seite gibt es nicht. <a style="color:#E6B943" href="/">Zum Pistenplan</a></p></html>\n';
const KEIN_PLATZ = /EACCES|EPERM|EROFS|ENOSPC|readonly|unable to open|disk is full|disk I\/O/i;
const PLAN_MAX = 4 * 1024 * 1024;
const SICHERUNG_MAX = 200 * 1024 * 1024;
const SQLITE = 'application/vnd.sqlite3';

function oeffne(e) {
  try {
    mkdirSync(e.daten, { recursive: true });
    return oeffneDatenbank(path.join(e.daten, 'pistenplan.sqlite'));
  } catch (fehler) {
    if (KEIN_PLATZ.test(`${fehler.code} ${fehler.message}`))
      throw new Error(
        `In ${e.daten} kann nicht geschrieben werden. Der Ordner muss dem Benutzer ${process.getuid?.()} gehören. (${fehler.message})`,
      );
    throw fehler;
  }
}

async function starte() {
  const e = liesEinstellungen();
  const seite = new Seite(new URL('../Pistenplan.html', import.meta.url));
  const db = oeffne(e);
  const angaben = new Angaben(db);
  const ablage = new Ablage(db, seite.ausgangsstand, sag);
  const benutzer = new Benutzer(db, angaben, sag);
  const anmeldung = new Anmeldung(db, benutzer, e);
  const sicherung = new Sicherung(db, e.daten, sag);
  const ladePlan = () => {
    ablage.laden(e.daten);
    steigeUm({ ablage, angaben, sag });
  };
  ladePlan();
  await benutzer.richteEin(e.startpasswort);
  sicherung.taeglich();

  const fusszeile = () => angaben.hole('fusszeile', seite.fusszeile);
  const oeffentlich = (wer) => (wer ? { name: wer.name, rolle: wer.rolle } : null);
  const gut = (req, res, daten = {}, kopf) => sendeJson(req, res, 200, daten, kopf);

  /** Adressen der Schnittstelle: [Methode, Muster, nötige Rolle, Funktion]. "alle" heißt ohne Anmeldung. */
  const wege = [
    ['GET', /^\/api\/plan$/, 'alle', (req, res) => gut(req, res, ablage.plan)],
    [
      'POST',
      /^\/api\/anmelden$/,
      'alle',
      async (req, res) => {
        const { name, passwort } = (await liesJson(req, 8192)) ?? {};
        const adresse = anmeldung.adresse(req);
        try {
          const { wer, keks } = await anmeldung.anmelden(req, name, passwort);
          sag(`Angemeldet: ${wer.name} von ${adresse}`);
          return gut(req, res, { ich: wer, rev: ablage.plan.rev }, { 'Set-Cookie': keks });
        } catch (fehler) {
          if (fehler instanceof Abgelehnt) sag(`Anmeldung von ${adresse} abgelehnt: ${fehler.message}`);
          throw fehler;
        }
      },
    ],
    ['POST', /^\/api\/abmelden$/, 'alle', (req, res) => gut(req, res, {}, { 'Set-Cookie': anmeldung.abmelden(req) })],
    [
      'PUT',
      /^\/api\/plan$/,
      'bearbeiter',
      async (req, res, wer) => {
        const { basis, daten } = (await liesJson(req, PLAN_MAX)) ?? {};
        const stand = ablage.speichern(basis, daten, wer.name);
        sag(`Pistenplan gespeichert: ${wer.name}`);
        return gut(req, res, stand);
      },
    ],
    [
      'PUT',
      /^\/api\/passwort$/,
      'bearbeiter',
      async (req, res, wer) => {
        await benutzer.eigenesPasswort(wer.id, (await liesJson(req, 8192)) ?? {}, wer.abdruck);
        return gut(req, res);
      },
    ],
    ['GET', /^\/api\/fassungen$/, 'bearbeiter', (req, res) => gut(req, res, { fassungen: ablage.liste() })],
    ['POST', /^\/api\/fassungen\/(\d+)$/, 'bearbeiter', (req, res, wer, id) => gut(req, res, ablage.zurueckholen(id, wer.name))],
    [
      'PUT',
      /^\/api\/fusszeile$/,
      'admin',
      async (req, res) => {
        angaben.setze('fusszeile', pruefeFusszeile(await liesJson(req, 131072)));
        return gut(req, res, fusszeile());
      },
    ],
    ['GET', /^\/api\/benutzer$/, 'admin', (req, res) => gut(req, res, { benutzer: benutzer.liste() })],
    [
      'POST',
      /^\/api\/benutzer$/,
      'admin',
      async (req, res) => {
        await benutzer.anlegen((await liesJson(req, 8192)) ?? {});
        return gut(req, res, { benutzer: benutzer.liste() });
      },
    ],
    [
      'PUT',
      /^\/api\/benutzer\/(\d+)$/,
      'admin',
      async (req, res, wer, id) => {
        await benutzer.aendern(id, (await liesJson(req, 8192)) ?? {}, Number(id) === wer.id ? wer.abdruck : '');
        return gut(req, res, { benutzer: benutzer.liste() });
      },
    ],
    [
      'DELETE',
      /^\/api\/benutzer\/(\d+)$/,
      'admin',
      (req, res, wer, id) => {
        if (Number(id) === wer.id) throw new Abgelehnt(409, 'Dein eigenes Konto kannst du nicht löschen.');
        benutzer.loeschen(id);
        return gut(req, res, { benutzer: benutzer.liste() });
      },
    ],
    [
      'GET',
      /^\/api\/sicherung$/,
      'admin',
      (req, res) => sendeDatei(res, `pistenplan-${new Date().toISOString().slice(0, 10)}.sqlite`, SQLITE, sicherung.herunterladen()),
    ],
    [
      'POST',
      /^\/api\/sicherung$/,
      'admin',
      async (req, res, wer) => {
        sicherung.einspielen(await liesRoh(req, SQLITE, SICHERUNG_MAX));
        ladePlan();
        sag(`Sicherung eingespielt: ${wer.name}`);
        return gut(req, res, {}, { 'Set-Cookie': anmeldung.abmelden(req) }); // alle melden sich neu an
      },
    ],
  ];

  function lesen(req, res, weg) {
    if (weg === '/') {
      const zustand = { ich: oeffentlich(anmeldung.wer(req)), sperre: benutzer.sperre ?? '', fuss: fusszeile() };
      return sende(req, res, 200, 'text/html', seite.baue(ablage.plan, zustand));
    }
    if (seite.teile.has(weg)) return sendeTeil(req, res, seite.teile.get(weg));
    if (weg === '/gesund') return sende(req, res, 200, 'text/plain', 'gut\n');
    if (weg === '/vorlage.html' && anmeldung.wer(req)) return sende(req, res, 200, 'text/plain', seite.vorlage);
    if (weg === '/bearbeiten') return leite(res, './'); // Lesezeichen aus Version 1.1
    throw new Abgelehnt(404, 'Diese Seite gibt es nicht.');
  }

  async function bediene(req, res) {
    const weg = req.url.split('?')[0];
    if (weg.startsWith('/api/')) {
      const passend = wege.filter(([, muster]) => muster.test(weg));
      if (!passend.length) throw new Abgelehnt(404, 'Das gibt es nicht.');
      const treffer = passend.find(([methode]) => methode === req.method);
      if (!treffer) throw new Abgelehnt(405, 'So geht das nicht.');
      const [, muster, rolle, funktion] = treffer;
      const wer = rolle === 'alle' ? null : anmeldung.verlange(req, rolle);
      // Den eigenen Kopf können fremde Seiten nicht setzen, darum schreibt niemand im Namen des Angemeldeten.
      if (req.method !== 'GET' && req.headers['x-pistenplan'] !== '1') throw new Abgelehnt(415, 'Anfrage abgelehnt.');
      return funktion(req, res, wer, muster.exec(weg)[1]);
    }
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
    const text = KEIN_PLATZ.test(`${fehler.code} ${fehler.message}`)
      ? 'Der Server kann im Datenordner nicht schreiben.'
      : 'Auf dem Server ist etwas schiefgegangen.';
    return sendeJson(req, res, 500, { fehler: text });
  }

  const server = http.createServer({ requestTimeout: 120_000, headersTimeout: 10_000 }, (req, res) => {
    bediene(req, res)
      .catch((fehler) => melde(req, res, fehler))
      .catch(() => res.destroy());
  });
  setInterval(() => {
    anmeldung.aufraeumen();
    sicherung.taeglich();
  }, 3600e3).unref();

  const beende = (grund) => {
    sag(`Beende (${grund}).`);
    const schluss = () => {
      if (db.isOpen) db.close();
      process.exit(0);
    };
    server.close(schluss);
    server.closeIdleConnections();
    setTimeout(schluss, 8000).unref();
  };
  process.on('SIGTERM', beende);
  process.on('SIGINT', beende);

  server.on('error', (fehler) => {
    sag(`FEHLER: Port ${e.port}: ${fehler.message}`);
    process.exit(1);
  });
  server.listen(e.port, () => sag(`Pistenplan läuft auf Port ${e.port}. Zum Verwalten oben rechts auf „Admin“ klicken.`));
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
