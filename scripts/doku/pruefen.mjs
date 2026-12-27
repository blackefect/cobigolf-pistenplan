// Vergleicht die Dokumentation mit dem Projekt. Liefert eine Liste der Abweichungen.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { dokumente, liesDokument, liesInhalt, setzeKapitel } from './lesen.mjs';
import { paket, WURZEL } from './orte.mjs';
import { liesQuellen, QUELLEN } from './verzeichnis.mjs';

const lies = (p) => readFileSync(path.join(WURZEL, p), 'utf8').replace(/\r\n/g, '\n'),
  da = (p) => existsSync(path.join(WURZEL, p));

/** Dateien, die nur zur Laufzeit oder beim Betreiber entstehen und trotzdem genannt werden dürfen. */
const NUR_BEISPIEL = /[*…<{]|NN|NAME|\[/;
const GEHEIM = [
  /\bgh[pousr]_[A-Za-z0-9]{30,}/,
  /\bgithub_pat_[A-Za-z0-9_]{30,}/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
  /\bsk-[A-Za-z0-9_-]{24,}/,
  /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\./,
  /\bscrypt\$\d+\$\d+\$\d+\$[A-Za-z0-9+/=]{20,}/, // abgeleitetes Passwort aus einer echten Datenbank
];

function dateien() {
  try {
    return execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {
      cwd: WURZEL,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .split('\n')
      .filter((p) => p && da(p));
  } catch {
    // Ohne Git, zum Beispiel aus dem ZIP: weglassen, was sonst .gitignore ausschließt
    return readdirSync(WURZEL, { recursive: true })
      .map((p) => String(p).replaceAll('\\', '/'))
      .filter(
        (p) =>
          !/^(node_modules|daten|sicherung)(\/|$)|(^|\/)(\.env|passwort\.txt)$|\.(sqlite|log)$/.test(p) &&
          statSync(path.join(WURZEL, p)).isFile(),
      );
  }
}

export function pruefe() {
  const fehler = [],
    alle = dokumente(),
    slugs = new Map(alle.map((p) => [p, liesDokument(p, { web: true }).slugs]));
  const zahl = { links: 0, pfade: 0, auszuege: 0 };

  for (const pfad of alle) {
    const { links, bilder, code, woerter } = liesInhalt(pfad),
      ort = (z) => path.posix.normalize(path.posix.join(path.posix.dirname(pfad), decodeURIComponent(z)));
    for (const l of links) {
      if (/^(https?:|mailto:)/.test(l)) continue;
      zahl.links++;
      const [datei, anker] = l.split('#'),
        ziel = datei ? ort(datei) : pfad;
      if (!da(ziel)) fehler.push(`${pfad}: Link auf ${l}, die Datei fehlt`);
      else if (anker !== undefined && slugs.has(ziel) && !slugs.get(ziel).has(decodeURIComponent(anker)))
        fehler.push(`${pfad}: Link auf ${l}, den Abschnitt gibt es nicht`);
    }
    for (const b of bilder) if (!da(ort(b))) fehler.push(`${pfad}: Bild ${b} fehlt`);
    // Pfade in Codeschrift, erkennbar am Ordner
    for (const w of woerter)
      if (/^(server|quelle|pruefung|docs|scripts|\.github)\/[\w./-]*$/.test(w) && !NUR_BEISPIEL.test(w)) {
        zahl.pfade++;
        if (!da(w)) fehler.push(`${pfad}: ${w} gibt es im Projekt nicht`);
      }
    for (const { aus, text } of code) {
      if (!aus) continue;
      zahl.auszuege++;
      if (!da(aus)) fehler.push(`${pfad}: Auszug aus ${aus}, die Datei fehlt`);
      else if (!lies(aus).includes(text.trimEnd()))
        fehler.push(`${pfad}: Auszug aus ${aus} stimmt nicht mehr: ${text.trim().split('\n')[0]}`);
    }
    for (const m of lies(pfad).matchAll(/npm run ([\w:]+)/g))
      if (!paket.scripts[m[1]]) fehler.push(`${pfad}: Befehl "npm run ${m[1]}" gibt es nicht`);
    if (/@@\w+@@/.test(lies(pfad).replace(/`[^`]*`/g, ''))) fehler.push(`${pfad}: Platzhalter nicht ausgefüllt`);
  }

  // Funktionen
  const { alle: funktionen, module } = liesQuellen(),
    doku = new Set(liesInhalt('docs/06_CODE_DOCUMENTATION.md').woerter),
    nennung = (f) => (f.name === 'constructor' ? f.klasse : f.klasse ? `${f.klasse}.${f.name}` : f.name);
  for (const f of funktionen) if (!doku.has(nennung(f))) fehler.push(`docs/06_CODE_DOCUMENTATION.md: ${nennung(f)} aus ${f.datei} fehlt`);
  // Dateien
  const struktur = lies('docs/05_PROJECT_STRUCTURE.md');
  for (const q of QUELLEN) if (!struktur.includes('`' + q + '`')) fehler.push(`docs/05_PROJECT_STRUCTURE.md: ${q} fehlt`);

  // Umgebungsvariablen
  const konfig = lies('docs/10_CONFIGURATION.md'),
    vorlage = lies('.env.example'),
    compose = new Set([...lies('docker-compose.yml').matchAll(/\$\{(\w+)/g)].map((m) => m[1])),
    gelesen = new Set([...lies('server/einstellungen.mjs').matchAll(/umgebung\.(\w+)/g)].map((m) => m[1]));
  for (const v of new Set([...compose, ...gelesen]))
    if (!konfig.includes('`' + v + '`')) fehler.push(`docs/10_CONFIGURATION.md: Variable ${v} fehlt`);
  for (const v of compose) if (!new RegExp(`^${v}=`, 'm').test(vorlage)) fehler.push(`.env.example: Variable ${v} fehlt`);
  if (!/^PISTENPLAN_PASSWORT=''$/m.test(vorlage)) fehler.push('.env.example: PISTENPLAN_PASSWORT muss leer sein');

  // Endpunkte: Zeilen in wege, aus dem Muster wird die Schreibweise mit {id}
  const start = lies('server/start.mjs'),
    wege = [...start.matchAll(/'(GET|POST|PUT|DELETE|PATCH)',\s*\/\^(.+?)\$\/,\s*'(\w+)'/g)].map((m) => ({
      methode: m[1],
      pfad: m[2].replace(/\\\//g, '/').replace(/\(\\d\+\)/g, '{id}'),
      rolle: m[3],
    })),
    api = lies('docs/09_API.md'),
    offen = parse(lies('docs/api/openapi.yaml'));
  if (wege.length < 10) fehler.push('server/start.mjs: Die Liste der Endpunkte ließ sich nicht lesen');
  for (const { methode, pfad } of wege) {
    if (!new RegExp(`\\| ${methode} \\| \`${pfad.replace(/[{}]/g, '\\$&')}\``).test(api))
      fehler.push(`docs/09_API.md: ${methode} ${pfad} fehlt in der Übersicht`);
    if (!offen.paths[pfad]?.[methode.toLowerCase()]) fehler.push(`docs/api/openapi.yaml: ${methode} ${pfad} fehlt`);
  }
  for (const [pfad, was] of Object.entries(offen.paths))
    for (const methode of Object.keys(was))
      if (methode !== 'parameters' && !wege.some((w) => w.pfad === pfad && w.methode.toLowerCase() === methode))
        fehler.push(`docs/api/openapi.yaml: ${methode.toUpperCase()} ${pfad} gibt es im Server nicht`);

  // Versionen
  const v = paket.version;
  if (offen.info.version !== v) fehler.push(`docs/api/openapi.yaml: Version ${offen.info.version} statt ${v}`);
  if (/^## (\d+\.\d+\.\d+)/m.exec(lies('CHANGELOG.md'))?.[1] !== v) fehler.push(`CHANGELOG.md: Der oberste Versionseintrag ist nicht ${v}`);
  for (const p of ['AI_HANDOVER.md', 'docs/01_PROJECT_OVERVIEW.md'])
    if (!lies(p).includes(v)) fehler.push(`${p}: nennt Version ${v} nicht`);

  // Kapitel vollständig?
  let kapitel = null;
  try {
    kapitel = setzeKapitel();
  } catch (e) {
    fehler.push(e.message);
  }

  // Zugangsdaten, in allen Dateien, die eingecheckt sind oder würden
  const liste = dateien();
  for (const p of liste) {
    if (/(^|\/)\.env$|\.sqlite$|passwort\.txt$|\.(pem|key|p12)$/.test(p)) fehler.push(`${p}: darf nicht ins Repository`);
    if (/\.(webp|woff2|ttf|jpg|png|pdf)$/.test(p)) continue;
    const text = lies(p);
    for (const g of GEHEIM) if (g.test(text)) fehler.push(`${p}: enthält etwas, das wie Zugangsdaten aussieht`);
  }
  return {
    fehler,
    zahl: {
      ...zahl,
      dokumente: alle.length,
      funktionen: funktionen.length,
      module: module.length,
      endpunkte: wege.length,
      dateien: liste.length,
    },
    kapitel,
  };
}
