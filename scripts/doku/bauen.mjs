// Baut die Dokumentation.
//   node scripts/doku/bauen.mjs            Verzeichnis, Diagramme, Prüfung, PDF
//   node scripts/doku/bauen.mjs --pruefen  nur Prüfung, ohne Browser
import { starteBrowser } from './browser.mjs';
import { zeichneDiagramme } from './diagramme.mjs';
import { bauePdf } from './pdf.mjs';
import { pruefe } from './pruefen.mjs';
import { schreibeVerzeichnis } from './verzeichnis.mjs';

const nurPruefen = process.argv.includes('--pruefen');
const melde = (e) => {
  const { fehler, zahl } = e;
  console.log(
    `Geprüft: ${zahl.dokumente} Dokumente, ${zahl.links} Links, ${zahl.pfade} Pfade, ${zahl.auszuege} Codeauszüge, ${zahl.funktionen} Funktionen, ${zahl.endpunkte} Endpunkte.`,
  );
  if (!fehler.length) return e;
  console.error(`\n${fehler.length} Abweichungen:\n  ${fehler.join('\n  ')}`);
  process.exit(1);
};

if (nurPruefen) melde(pruefe());
else {
  schreibeVerzeichnis();
  const browser = await starteBrowser();
  try {
    console.log(`Diagramme gezeichnet: ${Object.keys(await zeichneDiagramme(browser)).length}`);
    const { zahl } = melde(pruefe());
    const { datei, seiten, groesse } = await bauePdf(browser, zahl);
    console.log(`${datei}\n${seiten} Seiten, ${(groesse / 1e6).toFixed(1)} MB`);
  } finally {
    await browser.close();
  }
}
