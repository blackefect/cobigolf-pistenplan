// Zerlegt Pistenplan.html in zwischenspeicherbare Teile und setzt daraus die Seite mit den aktuellen Daten zusammen.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const SYMBOL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%2302005B'/%3E%3Ccircle cx='16' cy='16' r='8' fill='%23FFBC00'/%3E%3C/svg%3E";

const html = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** JSON, das gefahrlos in einem script-Block stehen darf. */
const json = (o) =>
  JSON.stringify(o)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

export class Seite {
  constructor(datei) {
    const quelle = readFileSync(datei, 'utf8');
    const hole = (muster, was) => {
      const treffer = muster.exec(quelle);
      if (!treffer) throw new Error(`In Pistenplan.html fehlt: ${was}`);
      return treffer[1];
    };
    const block = (id) => hole(new RegExp(`<script[^>]* id="${id}">([\\s\\S]*?)</script>`), id);

    this.teile = new Map();
    this.vorlage = quelle; // die eigenständige Datei zum Herunterladen
    this.ausgangsstand = JSON.parse(block('daten'));
    this.fusszeile = JSON.parse(block('stamm')).fuss; // mitgelieferter Text, bis ein Admin ihn ändert
    this.ohneSkript = hole(/<noscript>([\s\S]*?)<\/noscript>/, 'noscript');
    this.stil = this.teil('stil', 'css', 'text/css', hole(/<style id="stil">([\s\S]*?)<\/style>/, 'stil'));
    this.stamm = this.teil(
      'stamm',
      'js',
      'text/javascript',
      `window.__PISTENPLAN={"stamm":${block('stamm')},"ursprung":${block('ursprung')}};`,
    );
    this.programm = this.teil('programm', 'js', 'text/javascript', block('programm'));
  }

  /** Der Name enthält den Inhalt als Prüfsumme, darum darf der Browser den Teil dauerhaft behalten. */
  teil(name, endung, typ, inhalt) {
    const roh = Buffer.from(inhalt);
    const pfad = `${name}.${createHash('sha256').update(roh).digest('hex').slice(0, 16)}.${endung}`;
    const br = brotliCompressSync(roh, { params: { [constants.BROTLI_PARAM_QUALITY]: 9, [constants.BROTLI_PARAM_SIZE_HINT]: roh.length } });
    this.teile.set(`/${pfad}`, { typ: `${typ}; charset=utf-8`, roh, br, gzip: gzipSync(roh, { level: 9 }) });
    return pfad;
  }

  /** @param {object} plan aktuelle Daten @param {object} zustand was die Seite über den Server wissen muss */
  baue(plan, zustand) {
    const { gespeichert, ...daten } = plan;
    return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#02005B">
<title>${html(plan.titel || 'Pistenplan')}</title>
<link rel="icon" href="${SYMBOL}">
<link rel="stylesheet" href="${this.stil}">
</head>
<body>
<div id="app"></div>
<noscript>${this.ohneSkript}</noscript>
<script type="application/json" id="daten">${json(daten)}</script>
<script type="application/json" id="server">${json(zustand)}</script>
<script src="${this.stamm}"></script>
<script src="${this.programm}"></script>
</body>
</html>
`;
  }
}
