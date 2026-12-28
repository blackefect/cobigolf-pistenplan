// Startet einen vorhandenen Chrome, Edge oder Chromium. Es wird nichts heruntergeladen.
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

const ORTE = [
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/snap/bin/chromium',
];
const MINDESTENS = 131; // ab hier kennt Chrome Kopf- und Fußzeilen je Seitentyp (@page mit Randfeldern)

/** Sucht in dieser Folge: Umgebungsvariable PISTENPLAN_CHROME, Chrome, Edge, übliche Orte unter Linux. */
export async function starteBrowser() {
  const wahl = [
    ...(process.env.PISTENPLAN_CHROME ? [{ executablePath: process.env.PISTENPLAN_CHROME }] : []),
    { channel: 'chrome' },
    { channel: 'msedge' },
    ...ORTE.filter((p) => existsSync(p)).map((executablePath) => ({ executablePath })),
  ];
  const args = process.getuid?.() === 0 ? ['--no-sandbox'] : []; // als root, etwa im Container, startet Chrome sonst nicht
  for (const w of wahl) {
    let b;
    try {
      b = await chromium.launch({ ...w, args });
    } catch {
      continue;
    }
    if (parseInt(b.version(), 10) >= MINDESTENS) return b;
    await b.close();
  }
  throw new Error(
    `Kein passender Browser gefunden. Nötig ist Chrome, Edge oder Chromium ab Version ${MINDESTENS}. ` +
      'Liegt er an einem anderen Ort, setze PISTENPLAN_CHROME auf den Pfad des Programms.',
  );
}
