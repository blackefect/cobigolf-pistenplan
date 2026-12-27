// Prüft die Oberfläche in Chrome oder Edge: npm ci, dann npm run pruefen:browser
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, afterEach, before, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { starteBrowser } from '../scripts/doku/browser.mjs';

const WURZEL = fileURLToPath(new URL('../', import.meta.url)),
  DATEI = pathToFileURL(path.join(WURZEL, 'Pistenplan.html')).href,
  PW = 'Probe-' + randomBytes(6).toString('hex'),
  PLAN = JSON.parse(readFileSync(path.join(WURZEL, 'quelle/ausgangsstand.json'), 'utf8')),
  ordner = mkdtempSync(path.join(tmpdir(), 'pistenplan-ui-')),
  BOESE = 'Köln </script><img src=x onerror="window.PECH=1"> & "Zitat"',
  fehler = [];
let browser, server, adresse;

before(async () => {
  const port = await new Promise((ja) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => ja(p));
    });
  });
  adresse = `http://127.0.0.1:${port}/`;
  server = spawn(process.execPath, [path.join(WURZEL, 'server/start.mjs')], {
    env: { PATH: process.env.PATH, PORT: port, PISTENPLAN_DATEN: ordner, PISTENPLAN_PASSWORT: PW },
  });
  await new Promise((ja, nein) => {
    server.stdout.on('data', (d) => String(d).includes('läuft auf Port') && ja());
    server.once('exit', (c) => nein(new Error(`Server beendet mit ${c}`)));
  });
  browser = await starteBrowser();
});
after(async () => {
  await browser?.close();
  server?.kill();
  rmSync(ordner, { recursive: true, force: true });
});
afterEach(() => {
  assert.deepEqual(fehler.splice(0), [], 'Fehlermeldungen im Browser');
});

/** Öffnet eine Seite in einem frischen Profil. Ohne Dateidialog, damit Speichern als Download ankommt. */
async function oeffne(url, { breite = 1440, hoehe = 900, handy = false } = {}) {
  const profil = await browser.newContext({
    viewport: { width: breite, height: hoehe },
    hasTouch: handy,
    isMobile: handy,
    acceptDownloads: true,
  });
  await profil.addInitScript(() => {
    window.showSaveFilePicker = undefined;
  });
  const s = await profil.newPage();
  s.on('pageerror', (e) => fehler.push(String(e)));
  // 401 und 409 gehören zu den geprüften Abläufen, der Browser meldet sie trotzdem als Fehler
  s.on('console', (m) => m.type() === 'error' && !/status of 4(01|09)/.test(m.text()) && fehler.push(m.text()));
  await s.goto(url);
  await s.waitForSelector('.kopf h1');
  s.f = (k) => s.locator(`[data-f="${k}"]`);
  return s;
}
/** Der Entwurf im Browserspeicher zeigt, was die Seite wirklich als Daten hat. */
async function daten(s) {
  await s.waitForTimeout(550);
  return s.evaluate(() => {
    const k = Object.keys(localStorage).find((q) => q.startsWith('cobigolf-vogelheim:'));
    return k ? JSON.parse(localStorage.getItem(k)).d : null;
  });
}
async function mitte(ort) {
  const r = await ort.boundingBox();
  return [r.x + r.width / 2, r.y + r.height / 2];
}
async function melde(s, name = 'admin', passwort = PW) {
  await s.f('admin').click();
  await s.fill('#ben', name);
  await s.fill('#pw', passwort);
  await s.keyboard.press('Enter');
  await s.waitForSelector('.reiter');
}
async function ladePdf(s) {
  const [d] = await Promise.all([s.waitForEvent('download'), s.f('pdf').click()]),
    pdf = await getDocument({ data: new Uint8Array(readFileSync(await d.path())), verbosity: 0 }).promise,
    texte = [];
  for (let i = 1; i <= pdf.numPages; i++) texte.push((await (await pdf.getPage(i)).getTextContent()).items.map((t) => t.str).join(' '));
  return { pdf, texte, name: d.suggestedFilename() };
}
const ohneLuecken = (t) => t.replace(/\s+/g, '');

test('Übersicht und alle 18 Bahnen zeigen vollständige Angaben', async () => {
  const s = await oeffne(DATEI);
  assert.equal(await s.locator('.eine').count(), 18);
  assert.match(await s.innerText('.fuss'), /Regionalverband Ruhr[\s\S]*OpenStreetMap/);
  for (const [n, b] of Object.entries(PLAN.bahnen)) {
    await s.goto(`${DATEI}#bahn-${n}`);
    await s.waitForFunction((name) => document.querySelector('.bk h2')?.textContent === name, b.name);
    const t = await s.innerText('main');
    for (const l of b.laeufe) for (const w of [l.name, l.text, l.richtung, l.baelle]) assert.ok(t.includes(w), `Bahn ${n}: ${w}`);
    assert.ok(!/undefined|null|NaN|\[object/.test(t), `Bahn ${n}: saubere Ausgabe`);
  }
  await s.goBack();
  await s.waitForFunction(() => document.querySelector('.bk .nrs')?.textContent === 'Bahn 17');
  assert.equal(await daten(s), null, 'Ansehen ändert nichts');
  await s.context().close();
});

test('Punkt ziehen, einfügen, löschen, rückgängig und wiederholen', async () => {
  const s = await oeffne(DATEI + '#bahn-9');
  await s.f('edit').click();
  const alt = PLAN.bahnen[9].laeufe[0].p,
    [x, y] = await mitte(s.locator('.griff[data-p="1"]'));
  await s.mouse.move(x, y);
  await s.mouse.down();
  await s.mouse.move(x + 30, y - 25, { steps: 5 });
  await s.mouse.up();
  const p = async () => (await daten(s)).bahnen[9].laeufe[0].p;
  const neu = await p();
  assert.notDeepEqual(neu[1].slice(0, 2), alt[1].slice(0, 2));
  assert.deepEqual([neu[0], ...neu.slice(2)], [alt[0], ...alt.slice(2)], 'nur der gezogene Punkt ändert sich');
  await s.keyboard.press('Control+z');
  assert.deepEqual(await p(), alt);
  await s.keyboard.press('Control+y');
  assert.deepEqual(await p(), neu);
  const ort = await s.evaluate(() => {
    const e = document.querySelector('.treff[data-i="0"]'),
      a = e.getPointAtLength(e.getTotalLength() * 0.3),
      m = e.getScreenCTM();
    return [a.x * m.a + m.e, a.y * m.d + m.f];
  });
  await s.mouse.click(...ort);
  assert.equal((await p()).length, alt.length + 1, 'Klick auf die Linie setzt einen Punkt');
  await s.f('buehne').focus();
  await s.keyboard.press('Delete');
  assert.equal((await p()).length, alt.length, 'Entf löscht ihn');
  await s.keyboard.press('Escape');
  await s.f('pr').click();
  assert.ok(await s.f('px').isDisabled(), 'der Start lässt sich nicht löschen');
  await s.context().close();
});

test('Jeder Schlag hat eine eigene Farbe, vergebene sind gesperrt, nichts ist gestrichelt', async () => {
  const s = await oeffne(DATEI + '#bahn-1');
  await s.f('edit').click();
  const [a, b] = PLAN.bahnen[1].laeufe.map((l) => l.farbe);
  assert.ok(await s.f('farbe' + b).isDisabled());
  assert.ok(await s.f('farbe' + a).isEnabled());
  await s.f('lv').click();
  const farben = (await daten(s)).bahnen[1].laeufe.map((l) => l.farbe);
  assert.equal(new Set(farben).size, 3);
  assert.equal(await s.locator('main [stroke-dasharray]').count(), 0);
  await s.context().close();
});

test('Entwurf überlebt Neuladen, Einzeldatei nimmt alles mit, fremder Code bleibt Text', async () => {
  const s = await oeffne(DATEI + '#bahn-2');
  await s.f('edit').click();
  await s.getByLabel('Bälle', { exact: true }).fill(BOESE);
  await s.getByLabel('Notizen', { exact: true }).fill('Erste Zeile\nzweite Zeile');
  await daten(s);
  await s.reload();
  await s.waitForSelector('.kopf h1');
  assert.ok((await s.innerText('main')).includes(BOESE), 'Entwurf ist wieder da');
  const [d] = await Promise.all([s.waitForEvent('download'), s.f('sichern').click()]),
    datei = path.join(ordner, 'gespeichert.html');
  writeFileSync(datei, readFileSync(await d.path()));
  const t = await oeffne(pathToFileURL(datei).href + '#bahn-2');
  assert.ok((await t.innerText('main')).includes(BOESE));
  assert.ok((await t.innerText('main')).includes('zweite Zeile'));
  assert.equal(await t.evaluate(() => window.PECH), undefined);
  assert.match(await t.innerText('.stand'), /Keine Änderungen/);
  await t.context().close();
  await s.context().close();
});

test('PDF: vier Seiten, alle Texte, alle Linien gleich dick und durchgezogen', async () => {
  const s = await oeffne(DATEI),
    { pdf, texte, name } = await ladePdf(s);
  assert.match(name, /^Pistenplan_\d{4}-\d\d-\d\d\.pdf$/);
  assert.equal(pdf.numPages, 4);
  assert.match(texte[0], /Stand: /);
  const alles = ohneLuecken(texte.join(''));
  for (const [n, b] of Object.entries(PLAN.bahnen))
    for (const l of b.laeufe) for (const w of [b.name, l.name, l.richtung]) assert.ok(alles.includes(ohneLuecken(w)), `Bahn ${n}: ${w}`);
  assert.ok(alles.includes('OpenStreetMap-Mitwirkende'));
  // Strichstärken der farbigen Linien, umgerechnet in mm. Bilder stecken in eigenen Formularen und zählen nicht.
  const farben = new Set(Object.values(PLAN.bahnen).flatMap((b) => b.laeufe.map((l) => l.farbe.toLowerCase()))),
    dicken = new Set();
  for (let i = 2; i <= pdf.numPages; i++) {
    const { fnArray, argsArray } = await (await pdf.getPage(i)).getOperatorList();
    let z = { mass: 1, dick: 1, farbe: '' },
      tief = 0;
    const stapel = [];
    fnArray.forEach((f, j) => {
      const a = argsArray[j];
      if (f === OPS.paintFormXObjectBegin) tief++;
      else if (f === OPS.paintFormXObjectEnd) tief--;
      else if (f === OPS.save) stapel.push({ ...z });
      else if (f === OPS.restore) z = stapel.pop() ?? z;
      else if (f === OPS.transform) z.mass *= Math.sqrt(Math.abs(a[0] * a[3] - a[1] * a[2]));
      else if (f === OPS.setLineWidth) z.dick = a[0];
      else if (f === OPS.setStrokeRGBColor)
        z.farbe = typeof a[0] === 'string' ? a[0].toLowerCase() : '#' + [...a].map((v) => v.toString(16).padStart(2, '0')).join('');
      else if (f === OPS.setDash && !tief) assert.equal(a[0].length, 0, 'gestrichelte Linie');
      if (f === OPS.constructPath && !tief && farben.has(z.farbe)) dicken.add(((z.dick * z.mass * 25.4) / 72).toFixed(2));
    });
  }
  assert.deepEqual([...dicken], ['0.55']);
  await s.context().close();
});

test('Server: anmelden, speichern, Entwurf im PDF, Besucher sieht die neue Fassung', async () => {
  const s = await oeffne(adresse);
  assert.equal(await s.f('edit').count(), 0, 'Besucher sehen keinen Knopf zum Bearbeiten');
  await s.f('admin').click();
  await s.fill('#ben', 'admin');
  await s.fill('#pw', 'falsches Passwort');
  await s.keyboard.press('Enter');
  await s.waitForFunction(() => document.querySelector('.fehler').textContent.includes('stimmt nicht'));
  await s.fill('#pw', PW);
  await s.keyboard.press('Enter');
  await s.waitForSelector('.reiter');
  await s.f('v-edit').click();
  await s.f('u4').click();
  await s.getByLabel('Richtung', { exact: true }).fill('neue Richtung');
  const { texte } = await ladePdf(s);
  assert.match(texte[0], /Entwurf vom/);
  assert.ok(ohneLuecken(texte.join('')).includes('neueRichtung'));
  await s.f('sichern').click();
  await s.waitForFunction(() => /Gespeichert um/.test(document.querySelector('.stand')?.textContent));
  const b = await oeffne(adresse + '#bahn-4');
  assert.ok((await b.innerText('main')).includes('neue Richtung'));
  await b.context().close();
  await s.context().close();
});

test('Server: Konflikt erkennen und frühere Fassung zurückholen', async () => {
  const [a, b] = [await oeffne(adresse), await oeffne(adresse)];
  for (const s of [a, b]) {
    await melde(s);
    await s.f('v-edit').click();
    await s.f('u6').click();
  }
  await a.getByLabel('Richtung', { exact: true }).fill('von A');
  await b.getByLabel('Richtung', { exact: true }).fill('von B');
  await a.f('sichern').click();
  await a.waitForFunction(() => /Gespeichert um/.test(document.querySelector('.stand')?.textContent));
  await b.f('sichern').click();
  await b.getByRole('button', { name: 'Neuere Fassung laden' }).click();
  await b.waitForFunction(
    () =>
      document.querySelector('main').textContent.includes('von A') ||
      [...document.querySelectorAll('main input')].some((e) => e.value === 'von A'),
  );
  await a.f('admin').click();
  await a.f('r-fassungen').click();
  await a.locator('.eintraege button').first().click();
  await a.waitForFunction(() => /Zurückgeholt/.test(document.querySelector('.meldezeile').textContent));
  const c = await oeffne(adresse + '#bahn-6');
  assert.ok(!(await c.innerText('main')).includes('von A'));
  for (const s of [a, b, c]) await s.context().close();
});

test('Verwaltung: Bearbeiter sieht weniger, weitere Angaben erscheinen auf Seite und im PDF', async () => {
  const s = await oeffne(adresse);
  await melde(s);
  await s.f('r-benutzer').click();
  await s.fill('#nb-name', 'Petra Beispiel');
  await s.fill('#nb-pw', PW + '-petra');
  await s.getByRole('button', { name: 'Anlegen' }).click();
  await s.waitForFunction(() => document.querySelector('.eintraege').textContent.includes('Petra Beispiel'));
  await s.f('r-fuss').click();
  await s.fill('#fz-zusatz', 'Fotos: Beispielname\nZweite Zeile');
  await s.locator('.flaeche [type=submit]').click();
  await s.waitForFunction(() => /Gespeichert/.test(document.querySelector('.meldezeile').textContent));
  const p = await oeffne(adresse);
  assert.equal(await p.innerText('.karte-zusatz'), 'Fotos: Beispielname\nZweite Zeile');
  assert.ok(ohneLuecken((await ladePdf(p)).texte.join('')).includes('ZweiteZeile'));
  await melde(p, 'petra beispiel', PW + '-petra');
  assert.deepEqual(await p.locator('.reiter button').allInnerTexts(), ['Pistenplan', 'Fassungen', 'Mein Konto']);
  for (const q of [s, p]) await q.context().close();
});

test('Handy: keine Überbreite, Tippen auf die Linie setzt einen Punkt', async () => {
  const s = await oeffne(DATEI, { breite: 390, hoehe: 844, handy: true });
  const breite = () => s.evaluate(() => document.documentElement.scrollWidth);
  assert.equal(await breite(), 390);
  await s.f('edit').tap();
  await s.f('u4').tap();
  assert.equal(await breite(), 390);
  const vorher = PLAN.bahnen[4].laeufe[0].p.length,
    ort = await s.evaluate(() => {
      const e = document.querySelector('.treff[data-i="0"]');
      e.scrollIntoView({ block: 'center' });
      const a = e.getPointAtLength(e.getTotalLength() * 0.5),
        m = e.getScreenCTM();
      return [a.x * m.a + m.e, a.y * m.d + m.f];
    });
  await s.touchscreen.tap(...ort);
  assert.equal((await daten(s)).bahnen[4].laeufe[0].p.length, vorher + 1);
  await s.context().close();
});
