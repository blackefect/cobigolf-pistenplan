// Druckt das Handbuch: Deckblatt, Angaben zum Dokument, Verzeichnis, Kapitel. Danach prüft es die fertige Datei.
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { DOCS, PROJEKT, REPO, stand, WURZEL } from './orte.mjs';

const ZIEL = path.join(DOCS, 'pdf'),
  STAMM = `${PROJEKT}_Technische_Gesamtdokumentation_v`,
  MM = 72 / 25.4;
const html = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const css = (s) => JSON.stringify(s).replace(/</g, '\\3c ');
const schrift = (n) =>
  'data:font/woff2;base64,' + readFileSync(path.join(WURZEL, `quelle/schriften/nunito-latin-${n}-normal.woff2`)).toString('base64');

/** Seitenränder mit Kopf- und Fußzeile. Jedes Kapitel hat eigene, damit oben sein Name steht. */
function seitenregeln(st, kapitel) {
  const text = 'font:400 8pt "Nunito",Arial,sans-serif;color:#5A6272;',
    regel = (name, oben, groesse = 'A4') => `@page ${name}{size:${groesse};margin:24mm 18mm 20mm;
@top-left{content:${css(oben)};${text}border-bottom:.6pt solid #D5D9E2;vertical-align:bottom;padding-bottom:2mm;margin-bottom:5mm;width:78%;text-align:left}
@top-right{content:"Cobigolf Pistenplan";${text}border-bottom:.6pt solid #D5D9E2;vertical-align:bottom;padding-bottom:2mm;margin-bottom:5mm;width:22%;text-align:right}
@bottom-left{content:${css(`Technische Gesamtdokumentation, Version ${st.version}, ${st.datum}`)};${text}}
@bottom-right{content:"Seite " counter(page) " von " counter(pages);${text}}}
`;
  return (
    '@page{size:A4;margin:0}\n.deckblatt{page:deckblatt}@page deckblatt{size:A4;margin:0}\n' +
    regel('vorspann', 'Dokumentinformationen') +
    '.vorspann{page:vorspann}\n' +
    regel('inhalt', 'Inhaltsverzeichnis') +
    '.inhalt{page:inhalt}\n' +
    kapitel
      .map(
        (k) =>
          regel(`k${k.nr}`, `${k.nr}  ${k.titel}`) +
          regel(`q${k.nr}`, `${k.nr}  ${k.titel}`, 'A4 landscape') +
          `#kapitel-${k.nr}{page:k${k.nr}}#kapitel-${k.nr} .quer{page:q${k.nr}}`,
      )
      .join('\n')
  );
}

function seite(st, { kapitel, versionen, abbildungen, dateien }, zahl) {
  const bahn = readFileSync(path.join(WURZEL, 'quelle/bilder/bahn_14.svg'), 'utf8'),
    info = [
      ['Projekt', 'Cobigolf Pistenplan, Anlage Essen-Vogelheim'],
      ['Dokument', 'Technische Gesamtdokumentation, Handbuch und Übergabedokument'],
      ['Projektversion', st.version],
      ['Erstellt am', st.datum],
      ['Git-Ausgangsstand', st.commit],
      ...(st.commitDatum ? [['Commit vom', `${st.commitDatum}: ${st.commitText}`]] : []),
      ['Branch beim Erstellen', st.branch || 'nicht ermittelbar'],
      ['Repository', REPO],
      ['Umfang', `${kapitel.length + 4} Kapitel aus ${dateien} Markdown-Dateien, ${abbildungen} Abbildungen`],
      ['Dokumentierter Code', `${zahl.funktionen} Funktionen in ${zahl.module} Dateien, ${zahl.endpunkte} Endpunkte`],
      ['Neu erstellen mit', 'npm run docs:build'],
    ];
  const stil = readFileSync(path.join(DOCS, 'templates/handbuch.css'), 'utf8')
    .replace('@@N400@@', schrift(400))
    .replace('@@N700@@', schrift(700));
  const zeile = (klasse, id, text) => `<a class="${klasse}" href="#${html(id)}" data-seite="000"><span>${html(text)}</span><i></i></a>\n`;
  return `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><title>Cobigolf Pistenplan: Technische Gesamtdokumentation ${html(st.version)}</title>
<style>${stil}\n${seitenregeln(st, kapitel)}</style></head><body>
<section class="deckblatt" id="kapitel-1">
<div class="oben"><div class="marke">Technische Gesamtdokumentation</div><h1>Cobigolf Pistenplan</h1>
<div class="unter">Handbuch, Nachschlagewerk und Übergabedokument für Betreiber, Entwickler und KI-Modelle</div></div>
<div class="bahn" aria-hidden="true">${bahn}</div>
<dl><dt>Version</dt><dd>${html(st.version)}</dd><dt>Erstellt am</dt><dd>${html(st.datum)}</dd><dt>Git-Ausgangsstand</dt><dd>${html(st.commit.replace(/^([0-9a-f]{12})[0-9a-f]+$/, '$1'))}</dd><dt>Repository</dt><dd>${html(REPO.replace('https://', ''))}</dd></dl>
</section>
<section class="vorspann"><h1 id="kapitel-2">Dokumentinformationen</h1>
<div class="tabelle"><table class="sp2"><tbody>${info.map(([a, b]) => `<tr><td><strong>${html(a)}</strong></td><td>${html(b)}</td></tr>`).join('')}</tbody></table></div>
<p>Der Git-Ausgangsstand ist der Commit, auf dem diese Fassung aufbaut. Das Handbuch selbst wird erst danach eingecheckt.</p>
<h2>So sind Angaben gemeint</h2>
<ul><li><strong>Ohne Zusatz:</strong> am Code, an der Konfiguration oder durch Ausführen geprüft.</li>
<li><strong>„Nachträglich abgeleitet“, „Vermutung“, „Einschätzung“:</strong> plausibel, aber nicht belegt.</li>
<li><strong>„Nicht dokumentiert“, „nicht bekannt“:</strong> Diese Information fehlt und muss vom Projektinhaber kommen.</li>
<li><strong>„Empfohlen“:</strong> ein Vorschlag, der noch nicht umgesetzt ist.</li></ul>
<h1 id="kapitel-3" style="margin-top:2em">Versionshistorie</h1>${versionen}</section>
<nav class="inhalt"><h1 id="kapitel-4">Inhaltsverzeichnis</h1>
${zeile('k', 'kapitel-1', '1  Deckblatt')}${zeile('k', 'kapitel-2', '2  Dokumentinformationen')}${zeile('k', 'kapitel-3', '3  Versionshistorie')}${zeile('k', 'kapitel-4', '4  Inhaltsverzeichnis')}
${kapitel.map((k) => zeile('k', k.id, `${k.nr}  ${k.titel}`) + k.punkte.map((p) => zeile('u', p.id, p.titel)).join('')).join('')}</nav>
${kapitel.map((k) => `<section class="kapitel" id="${k.id}"><h1><span>Kapitel ${k.nr}</span>${html(k.titel)}</h1>\n${k.html}</section>`).join('\n')}
</body></html>`;
}

const oeffne = (daten) => getDocument({ data: new Uint8Array(daten), verbosity: 0, useSystemFonts: true }).promise;
/** Seite jedes Sprungziels, von 1 an gezählt. */
async function ziele(pdf) {
  const o = {};
  for (const [name, ziel] of await pdf.getDestinations().then((d) => (d instanceof Map ? [...d] : Object.entries(d))))
    if (ziel?.[0]) o[decodeURIComponent(name)] = (await pdf.getPageIndex(ziel[0])) + 1;
  return o;
}

/** Prüft die fertige Datei. Liefert Mängel als Liste. */
async function pruefePdf(pdf, kapitel, eingetragen) {
  const maengel = [],
    wo = await ziele(pdf);
  for (const [id, s] of Object.entries(eingetragen))
    if (wo[id] !== s) maengel.push(`Verzeichnis nennt für ${id} Seite ${s}, richtig ist ${wo[id]}`);
  const marken = [],
    geh = (l) => l?.forEach((m) => (marken.push(m.title.replace(/\s+/g, ' ')), geh(m.items)));
  geh(await pdf.getOutline());
  for (const k of kapitel) if (!marken.some((m) => m.endsWith(k.titel))) maengel.push(`Lesezeichen für Kapitel ${k.nr} ${k.titel} fehlt`);
  let innen = 0;
  for (let i = 1; i <= pdf.numPages; i++) {
    const s = await pdf.getPage(i),
      [, , b, h] = s.view,
      { items } = await s.getTextContent(),
      satz = items.filter((t) => t.str.trim()),
      koerper = satz.filter((t) => t.transform[5] > 18 * MM && t.transform[5] < h - 21 * MM);
    if (i > 1) {
      if (!koerper.length) maengel.push(`Seite ${i} ist leer`);
      for (const t of koerper)
        if (t.transform[4] < 17 * MM || t.transform[4] + t.width > b - 16.5 * MM) {
          maengel.push(`Seite ${i}: „${t.str.slice(0, 40)}“ ragt über den Rand`);
          break;
        }
      if (
        !satz.some((t) => t.str.includes(`Seite ${i} von ${pdf.numPages}`)) &&
        !satz
          .map((t) => t.str)
          .join('')
          .replace(/\s+/g, ' ')
          .includes(`Seite ${i} von ${pdf.numPages}`)
      )
        maengel.push(`Seite ${i}: Seitenzahl fehlt`);
    }
    if (satz.some((t) => /\uFFFD|\u25A1/.test(t.str))) maengel.push(`Seite ${i}: Zeichen fehlt in der Schrift`);
    for (const a of await s.getAnnotations())
      if (a.subtype === 'Link' && a.dest) {
        innen++;
        const z = typeof a.dest === 'string' ? wo[decodeURIComponent(a.dest)] : a.dest[0];
        if (!z) maengel.push(`Seite ${i}: Link auf ${a.dest} führt ins Leere`);
      }
  }
  return { maengel, innen, marken: marken.length };
}

export async function bauePdf(browser, zahl) {
  const { setzeKapitel } = await import('./lesen.mjs'),
    st = stand(),
    inhalt = setzeKapitel(),
    s = await browser.newPage();
  await s.setContent(seite(st, inhalt, zahl), { waitUntil: 'load', timeout: 120_000 });
  await s.evaluate(() => document.fonts.ready);
  const kaputt = await s.evaluate(() => ({
    schriften: [...document.fonts].filter((f) => f.family.includes('Nunito') && f.status === 'loaded').length,
    bilder: [...document.images].filter((b) => !b.naturalWidth).length,
    links: [...document.querySelectorAll('a[href^="#"]')]
      .map((a) => decodeURIComponent(a.getAttribute('href').slice(1)))
      .filter((id) => !document.getElementById(id)),
  }));
  if (kaputt.schriften !== 2) throw new Error('Die Schrift Nunito wurde nicht geladen.');
  if (kaputt.bilder || kaputt.links.length)
    throw new Error(`Bilder ohne Inhalt: ${kaputt.bilder}, Links ohne Ziel: ${[...new Set(kaputt.links)].join(', ')}`);

  // Überschrift und Einleitung einer Tabelle im Querformat ziehen mit auf deren Seite, sonst stünden sie allein
  await s.evaluate(() => {
    for (const quer of document.querySelectorAll('.quer')) {
      const mit = [];
      for (let e = quer.previousElementSibling; e && /^(H\d|P|A)$/.test(e.tagName); e = e.previousElementSibling) mit.push(e);
      const erste = mit.findLastIndex((e) => /^H\d$/.test(e.tagName));
      quer.prepend(...mit.slice(0, erste + 1).reverse());
    }
  });

  const drucke = () => s.pdf({ preferCSSPageSize: true, printBackground: true, outline: true, tagged: true, timeout: 300_000 });
  // 1. Durchgang: Seitenzahlen ermitteln, 2. Durchgang: mit Seitenzahlen im Verzeichnis
  const wo = await ziele(await oeffne(await drucke())),
    eintraege = await s.evaluate((z) => {
      const o = {};
      for (const a of document.querySelectorAll('.inhalt a')) {
        const id = decodeURIComponent(a.getAttribute('href').slice(1));
        a.dataset.seite = o[id] = z[id];
      }
      return o;
    }, wo);
  const daten = await drucke();
  await s.close();
  const pdf = await oeffne(daten),
    { maengel, innen, marken } = await pruefePdf(pdf, inhalt.kapitel, eintraege);

  mkdirSync(ZIEL, { recursive: true });
  const name = `${STAMM}${st.version}_${st.tag}.pdf`,
    datei = path.join(ZIEL, name);
  if (maengel.length) {
    const probe = path.join(WURZEL, 'handbuch-fehlerhaft.log.pdf');
    writeFileSync(probe, daten);
    throw new Error(`Das PDF hat Mängel, zur Ansicht liegt es unter ${probe}:\n  ${maengel.slice(0, 40).join('\n  ')}`);
  }
  for (const n of readdirSync(ZIEL)) if (n.startsWith(STAMM) && n !== name) rmSync(path.join(ZIEL, n));
  writeFileSync(datei, daten);
  console.log(
    `PDF geprüft: ${inhalt.kapitel.length + 4} Kapitel, ${marken} Lesezeichen, ${innen} interne Links, keine leere Seite, nichts abgeschnitten.`,
  );
  return { datei: path.relative(WURZEL, datei), seiten: pdf.numPages, groesse: statSync(datei).size };
}
