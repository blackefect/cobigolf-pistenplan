// Prüft das Einlesen der Schriften für das PDF.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { liesSchrift } from '../quelle/schrift.mjs';

const ORDNER = new URL('../quelle/schriften/', import.meta.url),
  dateien = readdirSync(ORDNER).filter((n) => n.endsWith('.ttf'));

test('Schriften enthalten alles, was ein deutscher Text braucht', () => {
  assert.equal(dateien.length, 2);
  for (const n of dateien) {
    const s = liesSchrift(readFileSync(new URL(n, ORDNER)));
    assert.equal(s.zeichen.length, s.glyphen.length);
    assert.equal(new Set(s.zeichen).size, s.zeichen.length, 'kein Zeichen doppelt');
    for (const z of ' AZaz09ÄÖÜäöüßé„“’–…%&/()©') {
      const g = s.glyphen[s.zeichen.indexOf(z)];
      assert.ok(g > 0 && s.breiten[g] > 0, `${n}: ${z}`);
    }
    assert.ok(s.breiten[s.glyphen[s.zeichen.indexOf('m')]] > s.breiten[s.glyphen[s.zeichen.indexOf('i')]]);
    assert.ok(s.oben > 500 && s.unten < 0);
  }
});
