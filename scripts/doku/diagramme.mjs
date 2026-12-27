// Zeichnet die Mermaid-Quellen aus docs/diagrams/source als SVG nach docs/diagrams/rendered.
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DOCS, WURZEL } from './orte.mjs';

const QUELLE = path.join(DOCS, 'diagrams/source'),
  ZIEL = path.join(DOCS, 'diagrams/rendered');
const BREIT = 960, // größer gezeichnet würde die Schrift auf einer A4-Seite zu klein
  HOCH = 1300;
const schrift = (staerke) =>
  `@font-face{font-family:"Nunito";font-weight:${staerke};src:url(data:font/woff2;base64,${readFileSync(path.join(WURZEL, `quelle/schriften/nunito-latin-${staerke}-normal.woff2`)).toString('base64')}) format("woff2")}`;

/** Farben und Schrift wie auf der Seite, siehe quelle/stil.css. */
const EINSTELLUNG = {
  startOnLoad: false,
  securityLevel: 'strict',
  deterministicIds: true,
  handDrawnSeed: 1, // sonst zeichnet Mermaid Kästen bei jedem Lauf minimal anders
  htmlLabels: false,
  layout: 'dagre',
  look: 'classic',
  theme: 'base',
  themeCSS:
    '.edgeLabel rect, .edgeLabel .label rect { opacity: 1 !important; fill: #fff !important; } text.loopText, text.loopText tspan, .labelText, .labelText tspan { fill: #001738 !important; } .cluster-label text, .cluster text { font-weight: 700; }',
  fontFamily: 'Nunito, Arial, sans-serif',
  themeVariables: {
    fontFamily: 'Nunito, Arial, sans-serif',
    fontSize: '15px',
    primaryColor: '#E7EBF4',
    primaryBorderColor: '#0A3A6B',
    primaryTextColor: '#001738',
    secondaryColor: '#FDF5DF',
    secondaryBorderColor: '#E6B943',
    tertiaryColor: '#F4F5F9',
    tertiaryBorderColor: '#868EA0',
    lineColor: '#4A5468',
    textColor: '#101319',
    clusterBkg: '#F7F8FB',
    clusterBorder: '#A9B1C2',
    edgeLabelBackground: '#FFFFFF',
    noteBkgColor: '#FDF5DF',
    noteBorderColor: '#E6B943',
    noteTextColor: '#101319',
    actorBkg: '#02005B',
    actorBorder: '#02005B',
    actorTextColor: '#FFFFFF',
    actorLineColor: '#868EA0',
    signalColor: '#4A5468',
    signalTextColor: '#101319',
    labelBoxBkgColor: '#E7EBF4',
    labelBoxBorderColor: '#0A3A6B',
    activationBkgColor: '#FDF5DF',
    activationBorderColor: '#E6B943',
    sequenceNumberColor: '#FFFFFF',
    labelTextColor: '#001738',
    loopTextColor: '#001738',
  },
  flowchart: {
    htmlLabels: false,
    curve: 'basis',
    padding: 9,
    nodeSpacing: 24,
    rankSpacing: 34,
    wrappingWidth: 240,
    subGraphTitleMargin: { top: 4, bottom: 14 },
  },
  sequence: { mirrorActors: false, messageFontSize: 14, noteFontSize: 13, actorFontSize: 14, wrap: true, width: 150, actorMargin: 36 },
  er: { fontSize: 13, diagramPadding: 8, entityPadding: 9, minEntityWidth: 60 },
};

/** Liefert { name: svg } für alle Quellen. */
export async function zeichneDiagramme(browser) {
  const namen = readdirSync(QUELLE)
      .filter((n) => n.endsWith('.mmd'))
      .map((n) => n.slice(0, -4))
      .sort(),
    seite = await browser.newPage(),
    stil = schrift(400) + schrift(700);
  await seite.setContent(`<!DOCTYPE html><style>${stil}</style><p style="font-family:Nunito">a<b>b</b></p>`);
  await seite.addScriptTag({ path: path.join(WURZEL, 'node_modules/mermaid/dist/mermaid.min.js') });
  await seite.evaluate(async (e) => {
    await Promise.all([document.fonts.load('400 15px Nunito'), document.fonts.load('700 15px Nunito')]);
    window.mermaid.initialize(e);
  }, EINSTELLUNG);
  const fertig = {},
    zuGross = [];
  for (const name of namen) {
    const text = readFileSync(path.join(QUELLE, name + '.mmd'), 'utf8');
    let svg;
    try {
      svg = await seite.evaluate(
        async ([id, t]) => {
          const ort = document.body.appendChild(document.createElement('div'));
          ort.innerHTML = (await window.mermaid.render(id, t)).svg;
          const bild = ort.querySelector('svg');
          const rueckeNach = (e, x) => {
            const m = e.transform.baseVal.consolidate()?.matrix ?? { e: 0, f: 0 };
            e.setAttribute('transform', `translate(${(x - e.getBBox().x).toFixed(1)}, ${m.f})`);
          };
          // Titel von Gruppen nach links und über die Pfeile, sonst laufen diese mitten durch die Schrift
          for (const g of bild.querySelectorAll('.cluster')) {
            const titel = g.querySelector('.cluster-label'),
              rahmen = g.querySelector('rect')?.getBBox();
            if (!rahmen || !titel?.textContent.trim()) continue;
            rueckeNach(titel, rahmen.x + 10);
            titel.querySelector('text')?.setAttribute('style', 'paint-order:stroke;stroke:#F7F8FB;stroke-width:5px;stroke-linejoin:round');
            g.closest('.root')?.append(titel);
          }
          // Mermaid setzt die Namen von Zuständen nach links statt in die Mitte
          for (const e of bild.querySelectorAll('.statediagram-state > .label')) rueckeNach(e, -e.getBBox().width / 2);
          const fertig = new XMLSerializer().serializeToString(bild);
          ort.remove();
          return fertig;
        },
        ['d-' + name, text],
      );
    } catch (e) {
      throw new Error(`Diagramm ${name}.mmd ist fehlerhaft: ${e.message}`);
    }
    if (/<foreignObject/i.test(svg)) throw new Error(`Diagramm ${name}: enthält HTML-Beschriftungen, die außerhalb des Browsers fehlen.`);
    // feste Größe statt width="100%", damit das Bild überall in seiner Größe erscheint
    const [, , b, h] = /viewBox="([^"]+)"/.exec(svg)[1].split(/\s+/).map(Number);
    svg = svg
      .replace(/<svg([^>]*?) width="[^"]*"/, `<svg$1 width="${Math.ceil(b)}" height="${Math.ceil(h)}"`)
      .replace(/ style="max-width:[^"]*"/, '');
    if (b > BREIT || h > HOCH) zuGross.push(`${name}: ${Math.round(b)} x ${Math.round(h)}`);
    fertig[name] = svg;
  }
  await seite.close();
  for (const n of readdirSync(ZIEL)) if (n.endsWith('.svg') && !fertig[n.slice(0, -4)]) rmSync(path.join(ZIEL, n));
  for (const [name, svg] of Object.entries(fertig))
    writeFileSync(path.join(ZIEL, name + '.svg'), svg.replace(/(<svg[^>]*>)/, `$1<style>${stil}</style>`) + '\n');
  if (zuGross.length)
    throw new Error(`Diagramme größer als ${BREIT} x ${HOCH} Punkte, im PDF wäre die Schrift zu klein:\n  ${zuGross.join('\n  ')}`);
  return fertig;
}
