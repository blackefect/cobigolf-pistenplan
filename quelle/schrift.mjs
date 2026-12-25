// Liest aus einer TrueType-Datei, was das PDF zum Setzen von Text braucht: Zeichen, Breiten, Höhen.
export function liesSchrift(datei) {
  const tabelle = {};
  for (let i = 0; i < datei.readUInt16BE(4); i++) {
    const a = 12 + 16 * i;
    tabelle[datei.toString('latin1', a, a + 4)] = datei.readUInt32BE(a + 8);
  }
  const { head, hhea, hmtx, maxp, cmap } = tabelle,
    em = datei.readUInt16BE(head + 18),
    tausend = (v) => Math.round((v * 1000) / em);

  const anzahl = datei.readUInt16BE(maxp + 4),
    eigene = datei.readUInt16BE(hhea + 34),
    breiten = Array.from({ length: anzahl }, (_, i) => tausend(datei.readUInt16BE(hmtx + 4 * Math.min(i, eigene - 1))));

  // Zeichentabelle im Format 4: Abschnitte aufeinanderfolgender Zeichen
  let zeichen = '';
  const glyphen = [];
  let t = 0;
  for (let i = 0; i < datei.readUInt16BE(cmap + 2); i++) {
    const a = cmap + datei.readUInt32BE(cmap + 4 + 8 * i + 4);
    if (datei.readUInt16BE(a) === 4) t = a;
  }
  if (!t) throw new Error('Die Schrift hat keine Zeichentabelle im Format 4.');
  const n = datei.readUInt16BE(t + 6) / 2;
  for (let i = 0; i < n; i++) {
    const ende = datei.readUInt16BE(t + 14 + 2 * i),
      start = datei.readUInt16BE(t + 16 + 2 * (n + i)),
      plus = datei.readUInt16BE(t + 16 + 2 * (2 * n + i)),
      wo = t + 16 + 2 * (3 * n + i),
      versatz = datei.readUInt16BE(wo);
    for (let c = start; c <= ende && c < 0xffff; c++) {
      let g = c;
      if (versatz) g = datei.readUInt16BE(wo + versatz + 2 * (c - start));
      if (g || !versatz) g = (g + plus) & 0xffff;
      if (!g) continue;
      zeichen += String.fromCharCode(c);
      glyphen.push(g);
    }
  }
  return {
    zeichen,
    glyphen,
    breiten,
    oben: tausend(datei.readInt16BE(hhea + 4)),
    unten: tausend(datei.readInt16BE(hhea + 6)),
    rahmen: [36, 38, 40, 42].map((o) => tausend(datei.readInt16BE(head + o))),
    ttf: datei.toString('base64'),
  };
}
