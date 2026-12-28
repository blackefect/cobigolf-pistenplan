// Gemeinsame Pfade und Angaben zum Projekt.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WURZEL = fileURLToPath(new URL('../../', import.meta.url)).replace(/[\\/]$/, '');
export const DOCS = path.join(WURZEL, 'docs');
export const PROJEKT = 'Cobigolf_Pistenplan';
export const REPO = 'https://github.com/blackefect/cobigolf-pistenplan';
export const paket = JSON.parse(readFileSync(path.join(WURZEL, 'package.json'), 'utf8'));

const git = (...a) => {
  try {
    return execFileSync('git', a, { cwd: WURZEL, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return ''; // ohne Git, etwa im entpackten ZIP
  }
};

/** Stand für Deckblatt und Dateiname. Das Datum gilt für Deutschland, gleich wo gebaut wird. */
export function stand() {
  const jetzt = new Date(),
    tag = jetzt.toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });
  return {
    version: paket.version,
    tag,
    datum: jetzt.toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin', day: 'numeric', month: 'long', year: 'numeric' }),
    commit: git('rev-parse', 'HEAD') || 'nicht ermittelbar',
    commitDatum: git('log', '-1', '--format=%cd', '--date=format:%d.%m.%Y, %H:%M Uhr'),
    commitText: git('log', '-1', '--format=%s'),
    branch: git('rev-parse', '--abbrev-ref', 'HEAD'),
    offen: git('status', '--porcelain').split('\n').filter(Boolean).length,
  };
}
