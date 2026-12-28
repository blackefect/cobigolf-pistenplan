// Nimmt die Bilder der Oberfläche für die Dokumentation auf: npm run docs:bilder
// Arbeitet mit einem eigenen Server in einem Wegwerfordner und mit ausgedachten Benutzern.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { starteBrowser } from './browser.mjs';
import { DOCS, WURZEL } from './orte.mjs';

const ZIEL = path.join(DOCS, 'screenshots'),
  daten = mkdtempSync(path.join(tmpdir(), 'pistenplan-bilder-')),
  passwort = 'Bild-' + randomBytes(8).toString('hex'),
  port = await new Promise((ja) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => ja(p));
    });
  });
const server = spawn(process.execPath, [path.join(WURZEL, 'server/start.mjs')], {
  env: { PATH: process.env.PATH, PORT: port, PISTENPLAN_DATEN: daten, PISTENPLAN_PASSWORT: passwort },
});
let browser;
try {
  await new Promise((ja, nein) => {
    server.stdout.on('data', (d) => String(d).includes('läuft auf Port') && ja());
    server.once('exit', () => nein(new Error('Der Server ist nicht gestartet.')));
  });
  browser = await starteBrowser();
  mkdirSync(ZIEL, { recursive: true });
  const adresse = `http://127.0.0.1:${port}/`,
    profil = await browser.newContext({ viewport: { width: 1360, height: 850 }, deviceScaleFactor: 1.5 }),
    s = await profil.newPage(),
    f = (k) => s.locator(`[data-f="${k}"]`),
    warte = () => s.waitForTimeout(350),
    bild = async (name, seite = s, was = {}) => {
      await seite.waitForTimeout(350);
      await seite.screenshot({ path: path.join(ZIEL, name + '.jpg'), type: 'jpeg', quality: 82, ...was });
      console.log(`docs/screenshots/${name}.jpg`);
    };

  await s.goto(adresse);
  await s.waitForSelector('.kopf h1');
  await bild('uebersicht');
  await f('u1').click();
  await bild('bahnseite', s, { clip: { x: 0, y: 0, width: 1360, height: 1000 }, fullPage: true });

  await f('admin').click();
  await bild('anmelden', s, { clip: { x: 340, y: 60, width: 680, height: 600 } });
  await s.fill('#ben', 'admin');
  await s.fill('#pw', passwort);
  await s.keyboard.press('Enter');
  await s.waitForSelector('.reiter');
  await f('r-benutzer').click();
  for (const [name, rolle] of [
    ['Petra Beispiel', 'bearbeiter'],
    ['Max Muster', 'admin'],
  ]) {
    await s.fill('#nb-name', name);
    await s.selectOption('#nb-rolle', rolle);
    await s.fill('#nb-pw', passwort + name.length);
    await s.getByRole('button', { name: 'Anlegen' }).click();
    await s.waitForFunction((n) => document.querySelector('.eintraege').textContent.includes(n), name);
  }
  await f('r-benutzer').click(); // blendet die Meldung mit dem Passwort aus
  await warte();
  await s.evaluate(() => document.activeElement?.blur());
  await bild('admin-benutzer');
  await f('r-fuss').click();
  await s.fill('#fz-text', '© 2026 Beispielverein');
  await f('fz-neu').click();
  await s.fill('#fz-n1', 'Impressum');
  await s.fill('#fz-a1', 'https://example.org/impressum');
  await s.fill('#fz-zusatz', 'Fotos: Beispielname');
  await s.evaluate(() => document.activeElement?.blur());
  await s.setViewportSize({ width: 1360, height: 1120 });
  await bild('admin-copyright');
  await s.setViewportSize({ width: 1360, height: 850 });
  await f('r-plan').click();
  await f('v-edit').click();
  await f('alle').click();
  await f('u9').click();
  await f('pr').click();
  await f('pr').click();
  await bild('bearbeiten', s, { clip: { x: 0, y: 0, width: 1360, height: 1150 }, fullPage: true });

  const klein = await (
    await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  ).newPage();
  await klein.goto(adresse + '#bahn-9');
  await klein.waitForSelector('.bk');
  await bild('handy', klein);
} finally {
  await browser?.close();
  server.kill();
  rmSync(daten, { recursive: true, force: true });
}
