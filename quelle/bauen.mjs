// Baut aus den Dateien in quelle/ die eigenständige Pistenplan.html.
//   node quelle/bauen.mjs            schreibt Pistenplan.html
//   node quelle/bauen.mjs --pruefen  prüft nur, ob Pistenplan.html zum Quellstand passt
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const Q = new URL('./', import.meta.url),
  ZIEL = new URL('../Pistenplan.html', import.meta.url);
const lies = (p) => readFileSync(new URL(p, Q), 'utf8').replace(/\r\n/g, '\n'),
  b64 = (p) => readFileSync(new URL(p, Q)).toString('base64');
const sicher = (o) =>
  JSON.stringify(o)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
const html = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
  nr = (n) => String(n).padStart(2, '0');

const daten = JSON.parse(lies('ausgangsstand.json')),
  stamm = JSON.parse(lies('stamm.json'));
const bilder = { karte: lies('bilder/karte.svg') };
for (let n = 1; n <= 18; n++) {
  bilder['b' + n] = lies(`bilder/bahn_${nr(n)}.svg`);
  bilder['i' + n] = 'data:image/webp;base64,' + b64(`bilder/schraeg_${nr(n)}.webp`);
}
const schriften = {
  SCHABLONE: 'big-shoulders-stencil-latin-800-normal',
  B500: 'barlow-semi-condensed-latin-500-normal',
  B700: 'barlow-semi-condensed-latin-700-normal',
};
let stil = lies('stil.css');
for (const [k, v] of Object.entries(schriften))
  stil = stil.replace(`@@${k}@@`, () => `data:font/woff2;base64,${b64(`schriften/${v}.woff2`)}`);
const MARKE = '/* @@verwaltung.js@@ */';
if (!lies('programm.js').includes(MARKE)) throw new Error('In programm.js fehlt die Stelle für verwaltung.js.');
const programm = lies('programm.js').replace(MARKE, () => lies('verwaltung.js'));
if (/<\/script|<!--/i.test(programm) || /<\/style|@@/i.test(stil))
  throw new Error('programm.js oder stil.css enthält Zeichenfolgen, die eine HTML-Datei zerreißen.');
const rev = 'a' + createHash('sha256').update(JSON.stringify(daten)).digest('hex').slice(0, 12),
  block = (id, s) => `<script type="application/json" id="${id}">${s}</script>\n`;

const s =
  '<!DOCTYPE html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' +
  html(daten.titel) +
  '</title>\n<style id="stil">' +
  stil +
  '</style>\n</head>\n<body>\n<div id="app"></div>\n<noscript>' +
  stamm.ohneSkript +
  '</noscript>\n' +
  block('daten', '\n' + sicher({ rev, ...daten }) + '\n') +
  block('ursprung', sicher(daten)) +
  block('stamm', sicher({ ...stamm, bilder })) +
  '<script id="programm">' +
  programm +
  '</script>\n</body>\n</html>\n';

if (process.argv.includes('--pruefen')) {
  if (!existsSync(ZIEL) || readFileSync(ZIEL, 'utf8') !== s) {
    console.error('Pistenplan.html passt nicht zu quelle/. Bitte "node quelle/bauen.mjs" ausführen und mit einchecken.');
    process.exit(1);
  }
  console.log('Pistenplan.html ist aktuell.');
} else {
  writeFileSync(ZIEL, s);
  console.log(`Pistenplan.html geschrieben, ${(Buffer.byteLength(s) / 1e6).toFixed(2)} MB`);
}
