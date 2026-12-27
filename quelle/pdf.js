/* Teil von programm.js, wird beim Bauen dort eingesetzt.
   Der ganze Pistenplan als PDF, im Browser erzeugt: Bilder und Linien als Vektoren, Text mit eingebetteten Schriften.
   Alle Maße in mm, Ursprung links oben. */

/* ---------- PDF: Zeichnen ---------- */
const PT = 72 / 25.4,
  zf = (v) => String(+v.toFixed(3)),
  farbwert = (f) => {
    const h = f.length === 4 ? f.replace(/[0-9a-f]/gi, '$&$&') : f;
    return [1, 3, 5].map((i) => zf(parseInt(h.slice(i, i + 2), 16) / 255)).join(' ');
  };

/** Pfad aus SVG in PDF-Befehle, alle Kurven kubisch. */
function pfadBefehle(d) {
  const o = [],
    t = d.match(/[a-z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [];
  let i = 0,
    b = '',
    x = 0,
    y = 0,
    x0 = 0,
    y0 = 0;
  const z = () => parseFloat(t[i++]);
  while (i < t.length) {
    if (/[a-z]/i.test(t[i])) b = t[i++];
    const rel = b >= 'a',
      X = () => z() + (rel ? x : 0),
      Y = () => z() + (rel ? y : 0);
    switch (b.toUpperCase()) {
      case 'M':
        [x, y] = [X(), Y()];
        [x0, y0] = [x, y];
        o.push(zf(x), zf(y), 'm');
        b = rel ? 'l' : 'L';
        break;
      case 'L':
        [x, y] = [X(), Y()];
        o.push(zf(x), zf(y), 'l');
        break;
      case 'H':
        x = X();
        o.push(zf(x), zf(y), 'l');
        break;
      case 'V':
        y = Y();
        o.push(zf(x), zf(y), 'l');
        break;
      case 'C': {
        const p = [X(), Y(), X(), Y(), X(), Y()];
        o.push(...p.map(zf), 'c');
        [x, y] = p.slice(4);
        break;
      }
      case 'Q': {
        const [a, c, u, v] = [X(), Y(), X(), Y()];
        o.push(...[x + ((a - x) * 2) / 3, y + ((c - y) * 2) / 3, u + ((a - u) * 2) / 3, v + ((c - v) * 2) / 3, u, v].map(zf), 'c');
        [x, y] = [u, v];
        break;
      }
      case 'Z':
        o.push('h');
        [x, y] = [x0, y0];
        break;
      default:
        throw new Error('Unbekannter Pfadbefehl ' + b);
    }
  }
  return o.join(' ');
}
function kreisPfad(x, y, r) {
  const k = 0.5522847 * r;
  return [
    [x + r, y, 'm'],
    [x + r, y + k, x + k, y + r, x, y + r, 'c'],
    [x - k, y + r, x - r, y + k, x - r, y, 'c'],
    [x - r, y - k, x - k, y - r, x, y - r, 'c'],
    [x + k, y - r, x + r, y - k, x + r, y, 'c'],
  ]
    .map((q) => q.map((v) => (typeof v === 'number' ? zf(v) : v)).join(' '))
    .join(' ');
}
const kastenPfad = (x, y, b, h, r) =>
  r
    ? pfadBefehle(
        `M${x + r} ${y}H${x + b - r}Q${x + b} ${y} ${x + b} ${y + r}V${y + h - r}Q${x + b} ${y + h} ${x + b - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`,
      )
    : [x, y, b, h].map(zf).join(' ') + ' re';
function lageBefehl(t) {
  // transform aus SVG als Folge von cm
  return [...t.matchAll(/(\w+)\(([^)]*)\)/g)]
    .map(([, art, w]) => {
      const [a, b] = w
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      if (art === 'translate') return `1 0 0 1 ${zf(a)} ${zf(b || 0)} cm`;
      if (art === 'scale') return `${a.toFixed(6)} 0 0 ${(b === undefined ? a : b).toFixed(6)} 0 0 cm`;
      const r = (a * Math.PI) / 180,
        [c, s] = [Math.cos(r), Math.sin(r)].map((v) => v.toFixed(6));
      return `${c} ${s} ${(-Math.sin(r)).toFixed(6)} ${c} 0 0 cm`;
    })
    .join(' ');
}
/** Füllt und umrandet einen Pfad. s: fill, stroke, breite, deckF, deckS, rund, ecken, strich */
function maleBefehle(pfad, s, deckung) {
  const fuell = s.fill && s.fill !== 'none',
    rand = s.stroke && s.stroke !== 'none' && s.breite > 0;
  if (!fuell && !rand) return '';
  const o = ['q'];
  if (fuell) o.push(farbwert(s.fill), 'rg');
  if (rand) {
    o.push(farbwert(s.stroke), 'RG', zf(s.breite), 'w', s.rund ? '1 J' : '0 J', s.ecken ? '1 j' : '0 j');
    if (s.strich) o.push('[' + s.strich.map(zf).join(' ') + '] 0 d');
  }
  const dF = fuell ? (s.deckF ?? 1) : 1,
    dS = rand ? (s.deckS ?? 1) : 1;
  if (dF < 1 || dS < 1) o.push('/' + deckung(dF, dS), 'gs');
  o.push(pfad, fuell && rand ? 'B' : fuell ? 'f' : 'S', 'Q');
  return o.join(' ');
}
/** Übersetzt eines unserer SVG-Bilder. bauen.mjs stellt sicher, dass nur bekannte Bausteine vorkommen. */
function bildBefehle(quelltext, deckung) {
  const o = [],
    wurzel = new DOMParser().parseFromString(quelltext, 'image/svg+xml').documentElement;
  const geh = (e, erbe) => {
    const a = (k) => e.getAttribute(k),
      n = (k) => parseFloat(a(k)) || 0,
      s = Object.assign({}, erbe);
    for (const [k, ziel, wert] of [
      ['fill', 'fill', String],
      ['stroke', 'stroke', String],
      ['stroke-width', 'breite', parseFloat],
      ['fill-opacity', 'deckF', parseFloat],
      ['stroke-opacity', 'deckS', parseFloat],
      ['stroke-linecap', 'rund', (v) => v === 'round'],
      ['stroke-linejoin', 'ecken', (v) => v === 'round'],
      ['stroke-dasharray', 'strich', (v) => v.split(/[\s,]+/).map(Number)],
    ])
      if (a(k) !== null) s[ziel] = wert(a(k));
    const lage = a('transform');
    if (lage) o.push('q', lageBefehl(lage));
    if (e.localName === 'path') o.push(maleBefehle(pfadBefehle(a('d')), s, deckung));
    else if (e.localName === 'circle') o.push(maleBefehle(kreisPfad(n('cx'), n('cy'), n('r')), s, deckung));
    else if (e.localName === 'rect') o.push(maleBefehle(kastenPfad(n('x'), n('y'), n('width'), n('height'), n('rx')), s, deckung));
    else for (const k of e.children) geh(k, s);
    if (lage) o.push('Q');
  };
  geh(wurzel, { fill: '#000000', stroke: 'none', breite: 1 });
  return { befehle: o.filter(Boolean).join('\n'), rahmen: wurzel.getAttribute('viewBox').split(/\s+/).map(Number) };
}

/* ---------- PDF: Datei ---------- */
class PdfDatei {
  constructor() {
    this.objekte = [];
    this.seiten = [];
    this.schriften = {};
    this.bilder = {};
    this.deckungen = new Map();
    this.ziele = [];
    this.deckung = (f, s) => {
      const k = f + ' ' + s;
      if (!this.deckungen.has(k)) this.deckungen.set(k, 'G' + this.deckungen.size);
      return this.deckungen.get(k);
    };
  }
  neu(inhalt, strom) {
    this.objekte.push({ inhalt, strom });
    return this.objekte.length;
  }
  schrift(k) {
    // Zeichen -> Glyphe, erst wenn die Schrift gebraucht wird
    if (!this.schriften[k]) {
      const q = STAMM.schriften[k];
      this.schriften[k] = {
        q,
        name: 'F' + Object.keys(this.schriften).length,
        karte: new Map([...q.zeichen].map((z, i) => [z, q.glyphen[i]])),
      };
    }
    return this.schriften[k];
  }
  /** Zerlegt Text in Stücke, die die Schrift kennt, und solche, die der Browser malen muss. */
  stuecke(s, k) {
    const { karte } = this.schrift(k),
      o = [];
    for (const z of s) {
      const da = karte.has(z),
        l = o[o.length - 1];
      if (l && l.da === da) l.s += z;
      else if (l && !l.da && z === ' ') l.s += z;
      else o.push({ da, s: z });
    }
    for (const q of o) {
      if (q.da) q.b = [...q.s].reduce((b, z) => b + this.schrift(k).q.breiten[karte.get(z)], 0) / 1000;
      else q.b = malerei(q.s, k).b;
    }
    return o;
  }
  breite(s, k, gr) {
    return this.stuecke(s, k).reduce((b, q) => b + q.b, 0) * gr;
  }
  seite() {
    const s = new PdfSeite(this);
    this.seiten.push(s);
    return s;
  }
  /** Ein Bild aus STAMM.bilder, nur einmal in der Datei. */
  bild(k) {
    if (!this.bilder[k]) {
      const { befehle, rahmen: r } = bildBefehle(STAMM.bilder[k], this.deckung);
      const i = k === 'karte' ? 0.4 : 0, // Karte knapp innen beschneiden, sonst schimmert am Rand das Papier durch
        box = [r[0] + i, r[1] + i, r[0] + r[2] - i, r[1] + r[3] - i].map(zf).join(' ');
      this.bilder[k] = { name: 'B' + Object.keys(this.bilder).length, rahmen: r };
      this.bilder[k].nr = this.neu(
        () => `/Type /XObject /Subtype /Form /BBox [${box}] /Resources << /ExtGState ${this.deckNr} 0 R >>`,
        befehle,
      );
    }
    return this.bilder[k];
  }
  /** Zeichen außerhalb der Schrift, etwa Emoji: als kleines Bild mit Durchsichtigkeit. */
  gemalt(s, k, farbe) {
    const name = 'gemalt ' + [k, farbe, s].join(' ');
    if (!this.bilder[name]) {
      const m = malerei(s, k, farbe),
        n = m.px.length / 4,
        rgb = new Uint8Array(n * 3),
        alpha = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        rgb.set(m.px.subarray(4 * i, 4 * i + 3), 3 * i);
        alpha[i] = m.px[4 * i + 3];
      }
      const kopf = `/Type /XObject /Subtype /Image /Width ${m.w} /Height ${m.h} /BitsPerComponent 8`,
        maske = this.neu(kopf + ' /ColorSpace /DeviceGray', alpha);
      this.bilder[name] = {
        name: 'B' + Object.keys(this.bilder).length,
        m,
        nr: this.neu(`${kopf} /ColorSpace /DeviceRGB /SMask ${maske} 0 R`, rgb),
      };
    }
    return this.bilder[name];
  }

  async fertig({ titel, zeit }) {
    const text = (s) => '<FEFF' + [...Array(s.length)].map((_, i) => s.charCodeAt(i).toString(16).padStart(4, '0')).join('') + '>',
      hex4 = (v) => v.toString(16).padStart(4, '0'),
      baum = this.neu(''),
      verweis = (o) => `<< ${o.join(' ')} >>`;
    const schriften = Object.values(this.schriften).map((s) => {
      const { q, karte } = s,
        name = 'PLANAA+' + s.name,
        roh = Uint8Array.from(atob(q.ttf), (c) => c.charCodeAt(0)),
        datei = this.neu(`/Length1 ${roh.length}`, roh),
        merkmale = this.neu(
          `<< /Type /FontDescriptor /FontName /${name} /Flags 4 /FontBBox [${q.rahmen.join(' ')}] /ItalicAngle 0 /Ascent ${q.oben} /Descent ${q.unten} /CapHeight 700 /StemV 90 /FontFile2 ${datei} 0 R >>`,
        ),
        kind = this.neu(
          `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${merkmale} 0 R /CIDToGIDMap /Identity /W [0 [${q.breiten.join(' ')}]] >>`,
        ),
        paare = [...new Map([...karte].reverse().map(([z, g]) => [g, z]))].map(([g, z]) => `<${hex4(g)}> <${hex4(z.charCodeAt(0))}>`),
        gruppen = [];
      for (let i = 0; i < paare.length; i += 100)
        gruppen.push(`${Math.min(100, paare.length - i)} beginbfchar\n${paare.slice(i, i + 100).join('\n')}\nendbfchar`);
      const zuText = this.neu(
        '',
        '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def ' +
          '/CMapName /Adobe-Identity-UCS def /CMapType 2 def 1 begincodespacerange <0000> <ffff> endcodespacerange\n' +
          gruppen.join('\n') +
          '\nendcmap CMapName currentdict /CMap defineresource pop end end',
      );
      return `/${s.name} ${this.neu(`<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${kind} 0 R] /ToUnicode ${zuText} 0 R >>`)} 0 R`;
    });
    this.deckNr = this.neu(
      verweis([...this.deckungen].map(([k, n]) => `/${n} << /ca ${zf(+k.split(' ')[0])} /CA ${zf(+k.split(' ')[1])} >>`)),
    );
    const mittel = this.neu(
      `<< /Font ${verweis(schriften)} /XObject ${verweis(Object.values(this.bilder).map((b) => `/${b.name} ${b.nr} 0 R`))} /ExtGState ${this.deckNr} 0 R >>`,
    );
    const nummern = this.seiten.map(() => this.neu(''));
    const ziel = (z) => `[${nummern[z.seite]} 0 R /XYZ null ${zf(842 - z.y * PT)} null]`;
    this.seiten.forEach((s, i) => {
      const inhalt = this.neu('', `${zf(PT)} 0 0 ${zf(-PT)} 0 841.89 cm\n` + s.o.join('\n'));
      const links = s.links.map((l) => {
        const [x, y, b, h] = l.feld.map((v) => v * PT),
          wohin = l.ziel ? `/Dest ${ziel(this.ziele[l.ziel])}` : `/A << /S /URI /URI (${l.adresse.replace(/[\\()]/g, '\\$&')}) >>`;
        return `<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${[x, 841.89 - y - h, x + b, 841.89 - y].map(zf).join(' ')}] ${wohin} >>`;
      });
      this.objekte[nummern[i] - 1].inhalt =
        `<< /Type /Page /Parent ${baum} 0 R /MediaBox [0 0 595.28 841.89] /Resources ${mittel} 0 R /Contents ${inhalt} 0 R /Annots [${links.join(' ')}] >>`;
    });
    this.objekte[baum - 1].inhalt = `<< /Type /Pages /Count ${nummern.length} /Kids [${nummern.map((n) => n + ' 0 R').join(' ')}] >>`;
    const marken = Object.values(this.ziele),
      liste = this.neu(''),
      erste = this.objekte.length + 1;
    marken.forEach((z, i) =>
      this.neu(
        `<< /Title ${text(z.name)} /Parent ${liste} 0 R /Dest ${ziel(z)}${i ? ` /Prev ${erste + i - 1} 0 R` : ''}${i < marken.length - 1 ? ` /Next ${erste + i + 1} 0 R` : ''} >>`,
      ),
    );
    this.objekte[liste - 1].inhalt =
      `<< /Type /Outlines /First ${erste} 0 R /Last ${erste + marken.length - 1} 0 R /Count ${marken.length} >>`;
    const wurzel = this.neu(
        `<< /Type /Catalog /Pages ${baum} 0 R /Outlines ${liste} 0 R /Lang (de-DE) /ViewerPreferences << /DisplayDocTitle true >> >>`,
      ),
      stempel = zeit.toISOString().replace(/[-:T]/g, '').slice(0, 14),
      angaben = this.neu(`<< /Title ${text(titel)} /Creator ${text('Pistenplan')} /CreationDate (D:${stempel}Z) >>`);
    return this.schreibe(wurzel, angaben);
  }
  async schreibe(wurzel, angaben) {
    const teile = [],
      stellen = [],
      kode = new TextEncoder();
    let lang = 0;
    const dazu = (t) => {
      const b = typeof t === 'string' ? kode.encode(t) : t;
      teile.push(b);
      lang += b.length;
    };
    dazu('%PDF-1.7\n');
    dazu(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
    for (const [i, { inhalt, strom }] of this.objekte.entries()) {
      stellen.push(lang);
      const kopf = typeof inhalt === 'function' ? inhalt() : inhalt;
      dazu(`${i + 1} 0 obj\n`);
      if (strom === undefined) dazu(kopf);
      else {
        const roh = typeof strom === 'string' ? kode.encode(strom) : strom,
          kurz = await presse(roh),
          b = kurz || roh;
        dazu(`<< ${kopf} /Length ${b.length}${kurz ? ' /Filter /FlateDecode' : ''} >>\nstream\n`);
        dazu(b);
        dazu('\nendstream');
      }
      dazu('\nendobj\n');
    }
    const tafel = lang;
    dazu(
      `xref\n0 ${stellen.length + 1}\n0000000000 65535 f \n` +
        stellen.map((s) => String(s).padStart(10, '0') + ' 00000 n \n').join('') +
        `trailer\n<< /Size ${stellen.length + 1} /Root ${wurzel} 0 R /Info ${angaben} 0 R >>\nstartxref\n${tafel}\n%%EOF\n`,
    );
    return new Blob(teile, { type: 'application/pdf' });
  }
}
/** Ältere Browser können nicht packen, dann bleibt der Inhalt ungepackt und die Datei wird nur größer. */
async function presse(b) {
  if (!window.CompressionStream) return null;
  try {
    return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  } catch (e) {
    return null;
  }
}
/** Lässt den Browser Text malen, den unsere Schrift nicht kann. Breite in Geviert, px als RGBA. */
function malerei(s, k, farbe) {
  const gr = farbe ? 96 : 100,
    c = document.createElement('canvas'),
    x = c.getContext('2d', { willReadFrequently: true }),
    art = `${k === 'N400' ? 400 : 700} ${gr}px "Nunito", system-ui, "Noto Sans", sans-serif`;
  x.font = art;
  const b = x.measureText(s).width / gr;
  if (!farbe) return { b };
  c.width = Math.min(8000, Math.max(1, Math.ceil(b * gr)));
  c.height = Math.ceil(gr * 1.4);
  x.font = art;
  x.fillStyle = farbe;
  x.textBaseline = 'alphabetic';
  x.fillText(s, 0, gr * 1.05);
  return { b, w: c.width, h: c.height, px: x.getImageData(0, 0, c.width, c.height).data };
}
class PdfSeite {
  constructor(pdf) {
    this.pdf = pdf;
    this.o = [];
    this.links = [];
  }
  pfad(p, s) {
    this.o.push(maleBefehle(p, s, this.pdf.deckung));
  }
  kasten(x, y, b, h, fill, r) {
    this.pfad(kastenPfad(x, y, b, h, r), { fill });
  }
  strich(x1, y1, x2, y2, stroke, breite) {
    this.pfad([x1, y1].map(zf).join(' ') + ' m ' + [x2, y2].map(zf).join(' ') + ' l', { stroke, breite });
  }
  kreis(x, y, r, s) {
    this.pfad(kreisPfad(x, y, r), s);
  }
  /** Bild mit seiner linken oberen Ecke bei x, y. Im selben Maß malt "dazu" darüber. */
  bild(k, x, y, mass, dazu) {
    const b = this.pdf.bild(k),
      m = mass.toFixed(6);
    this.o.push(`q ${m} 0 0 ${m} ${zf(x - b.rahmen[0] * mass)} ${zf(y - b.rahmen[1] * mass)} cm /${b.name} Do`);
    if (dazu) dazu();
    this.o.push('Q');
  }
  /** Eine Zeile Text, y ist die Grundlinie. a: schrift, gr, farbe, anker (0 links, 0.5 Mitte, 1 rechts), dreh (Grad) */
  text(s, x, y, { schrift = 'N400', gr = 3.35, farbe = '#101319', anker = 0, dreh = 0 } = {}) {
    const st = this.pdf.stuecke(s, schrift),
      f = this.pdf.schrift(schrift),
      ganz = st.reduce((b, q) => b + q.b, 0) * gr,
      r = (dreh * Math.PI) / 180,
      [c, d] = [Math.cos(r), Math.sin(r)];
    this.o.push(`q ${c.toFixed(6)} ${d.toFixed(6)} ${(-d).toFixed(6)} ${c.toFixed(6)} ${zf(x)} ${zf(y)} cm`);
    let hin = -ganz * anker;
    for (const q of st) {
      if (q.da) {
        const hex = [...q.s].map((z) => f.karte.get(z).toString(16).padStart(4, '0')).join('');
        this.o.push(`BT /${f.name} ${zf(gr)} Tf ${farbwert(farbe)} rg 1 0 0 -1 ${zf(hin)} 0 Tm <${hex}> Tj ET`);
      } else if (q.s.trim()) {
        const b = this.pdf.gemalt(q.s, schrift, farbe),
          m = gr / 96;
        this.o.push(`q ${zf(b.m.w * m)} 0 0 ${zf(-b.m.h * m)} ${zf(hin)} ${zf(b.m.h * m - 1.05 * gr)} cm /${b.name} Do Q`);
      }
      hin += q.b * gr;
    }
    this.o.push('Q');
    return ganz;
  }
}

/* ---------- PDF: Pistenplan ---------- */
const PF = {
  marine: '#02005B',
  gold: '#E6B943',
  sonne: '#FFBC00',
  etikett: '#0A3A6B',
  titel: '#001738',
  text: '#101319',
  grau: '#5A6272',
  linie: '#D5D9E2',
};
function pdfZeilen(pdf, s, breite, schrift, gr) {
  // Text auf Zeilen verteilen, zu lange Wörter werden getrennt
  const o = [];
  for (const absatz of s.normalize('NFC').split(/\r\n|\r|\n/)) {
    let z = '';
    for (let w of absatz
      .replace(/[\u0000-\u001f\u00ad\u200b]/g, ' ')
      .split(/[\s\u2028\u2029]+/)
      .filter(Boolean)) {
      if (z && pdf.breite(z + ' ' + w, schrift, gr) <= breite) {
        z += ' ' + w;
        continue;
      }
      if (z) o.push(z);
      while (pdf.breite(w, schrift, gr) > breite) {
        const t = [...w];
        let a = 1,
          e = t.length - 1;
        while (a < e) {
          const m = Math.ceil((a + e) / 2);
          if (pdf.breite(t.slice(0, m).join(''), schrift, gr) <= breite) a = m;
          else e = m - 1;
        }
        const fuge =
          t
            .slice(0, a)
            .join('')
            .search(/[-/][^-/]*$/) + 1;
        const n = fuge > 2 ? [...t.slice(0, a).join('').slice(0, fuge)].length : a;
        o.push(t.slice(0, n).join(''));
        w = t.slice(n).join('');
      }
      z = w;
    }
    o.push(z);
  }
  while (o.length && !o[o.length - 1]) o.pop();
  return o;
}
/** Höchstens eine Zeile, sonst mit Auslassungspunkten. */
function pdfKnapp(pdf, s, breite, schrift, gr) {
  const z = pdfZeilen(pdf, s, breite, schrift, gr);
  if (z.length < 2) return z[0] || '';
  return pdfZeilen(pdf, s, breite - pdf.breite('…', schrift, gr), schrift, gr)[0] + '…';
}
function pdfLauf(s, p, farbe, dick) {
  // Spielspur im Maß der Bahn, mit weißem Saum wie auf der Seite
  const w = wege(p),
    linie = { rund: true, ecken: true };
  s.pfad(pfadBefehle(w.alles), Object.assign({ stroke: '#FFFFFF', breite: dick * 1.9 }, linie));
  if (w.fest) s.pfad(pfadBefehle(w.fest), Object.assign({ stroke: farbe, breite: dick }, linie));
  if (w.strich) s.pfad(pfadBefehle(w.strich), Object.assign({ stroke: farbe, breite: dick, strich: [dick * 2, dick * 2] }, linie));
}
function pdfSchild(s, n, x, y, seite) {
  s.kasten(x, y, seite, seite, PF.marine);
  s.text(String(n), x + seite / 2, y + seite * 0.755, { schrift: 'N700', gr: seite * 0.71, farbe: PF.sonne, anker: 0.5 });
}
/** Blaues Etikett wie auf der Seite, liefert seine Breite. */
function pdfEtikett(s, t, x, y, gr = 3.5) {
  const b = s.pdf.breite(t, 'N400', gr) + 4.4;
  s.kasten(x, y, b, gr * 1.6, PF.etikett);
  s.text(t, x + 2.2, y + gr * 1.157, { gr, farbe: '#FFFFFF' });
  return b;
}
function pdfKarte(s, d, x, y, mass) {
  // Lageplan mit Spielspuren, Schildern und Namen, wie zeichneKarte
  const X = (v) => x + (v / PX) * mass,
    Y = (v) => y + (v / PX) * mass,
    L = (v) => (v / PX) * mass;
  s.bild('karte', x, y, mass, () => {
    for (const n of NRN) {
      const [px, py, dreh] = STAMM.bahnen[n].pose,
        l = d.bahnen[n].laeufe.find((q) => q.zeigen);
      if (!l) continue;
      s.o.push('q', lageBefehl(`translate(${px} ${py}) rotate(${dreh})`));
      pdfLauf(s, l.p, l.farbe, 0.85);
      s.o.push('Q');
    }
    s.o.push('q', lageBefehl(`scale(${1 / PX}) translate(222 1570)`), 'q', lageBefehl('translate(140 66) rotate(21.5)'));
    s.pfad(pfadBefehle('M0 -58L20 40L0 28Z'), { fill: PF.titel });
    s.pfad(pfadBefehle('M0 -58L-20 40L0 28Z'), { fill: '#FFFFFF', stroke: PF.titel, breite: 2 });
    s.o.push('Q');
    s.pfad(pfadBefehle('M31.4 190H248.6'), { stroke: PF.titel, breite: 12 });
    s.pfad(pfadBefehle('M75 190H118.3M161.7 190H205.2'), { stroke: '#FFFFFF', breite: 7 });
    s.o.push('Q');
  });
  const fett = { schrift: 'N700' };
  s.o.push('q', kastenPfad(x, y, (1325 / PX) * mass, (2245 / PX) * mass), 'W n'); // nichts ragt über die Karte hinaus
  for (const [tx, ty, dreh, gr, farbe, t] of K.texte) {
    const r = (dreh * Math.PI) / 180,
      ab = gr * 0.35;
    s.text(t, X(tx - Math.sin(r) * ab), Y(ty + Math.cos(r) * ab), Object.assign({ gr: L(gr), farbe, anker: 0.5, dreh }, fett));
  }
  for (const n of NRN) {
    const S = K.schilder[n],
      N = K.namen[n],
      F = STAMM.bahnen[n].feld,
      name = pdfKnapp(s.pdf, d.bahnen[n].name, L(460), 'N700', L(26));
    s.kasten(X(S[0] - 3), Y(S[1] - 3), L(58), L(58), '#FFFFFF');
    pdfSchild(s, n, X(S[0]), Y(S[1]), L(52));
    if (N[2]) s.text(name, X(N[0] + 10), Y(N[1]), Object.assign({ gr: L(26), anker: 0.5, dreh: -90 }, fett));
    else s.text(name, X(N[0]), Y(N[1] + 26), Object.assign({ gr: L(26) }, fett));
    const quer = Math.abs(Math.sin((F[4] * Math.PI) / 180)) > 0.7,
      [b, h] = quer ? [F[3], F[2]] : [F[2], F[3]];
    s.links.push({ feld: [X(F[0] - b / 2), Y(F[1] - h / 2), L(b), L(h)], ziel: 'b' + n });
    s.links.push({ feld: [X(S[0]), Y(S[1]), L(52), L(52)], ziel: 'b' + n });
  }
  s.o.push('Q');
}
async function pdfPlan(d, { zeit, entwurf }) {
  const pdf = new PdfDatei(),
    LI = 14,
    RE = 196,
    OBEN = 12,
    GR = 3.25, // Schriftgröße in mm, rund 9 pt
    UNTEN = 283.5,
    titel = d.titel.trim() || 'Pistenplan',
    datum = zeit.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }),
    stempel = (entwurf ? 'Entwurf vom ' : 'Stand: ') + datum;
  let s = null,
    y = 0;
  const neueSeite = () => {
    s = pdf.seite();
    y = OBEN;
    return s;
  };
  const zeilen = (t, b, schrift = 'N400', gr = GR) => pdfZeilen(pdf, t, b, schrift, gr);
  /** Textzeilen als Teile einer Zelle. */
  const satz = (t, b, a = {}) => {
    const gr = a.gr || GR,
      h = gr * 1.26;
    return zeilen(t, b, a.schrift, gr).map((q) => ({ h, male: (x, yy) => s.text(q, x, yy + gr * 0.98, Object.assign({}, a, { gr })) }));
  };
  const hoehe = (teile) => teile.reduce((h, t) => h + t.h, 0);
  /** Zellen nebeneinander. Was nicht auf die Seite passt, läuft auf der nächsten weiter. */
  const reihe = (zellen, wieder) => {
    const rest = zellen.map((z) => z.teile.slice()),
      hoch = Math.max(...rest.map(hoehe));
    if (y + hoch > UNTEN && hoch < UNTEN - OBEN - 30) {
      neueSeite();
      wieder();
    }
    while (rest.some((r) => r.length)) {
      const anfang = y;
      rest.forEach((r, i) => {
        let hier = anfang;
        while (r.length && hier + r[0].h <= UNTEN + 0.01) {
          const t = r.shift();
          t.male(zellen[i].x, hier);
          hier += t.h;
        }
        y = Math.max(y, hier);
      });
      if (rest.some((r) => r.length)) {
        neueSeite();
        wieder();
      }
    }
  };

  /* Seite 1 entsteht zuletzt, weil sie auf die Seitenzahlen der Bahnen verweist. */
  const deckblatt = neueSeite();
  pdf.ziele.karte = { name: 'Lageplan', seite: 0, y: 0 };
  neueSeite();

  if (d.notiz.trim()) {
    s.text('Notizen zur Anlage', LI, y + 5, { schrift: 'N700', gr: 6.2, farbe: PF.titel });
    y += 9;
    reihe([{ x: LI, teile: satz(d.notiz, RE - LI, { gr: 3.7 }) }], () => {});
    y += 9;
  }

  /* Bahn in voller Breite: nur wenn der Text für eine Karte zu lang ist. Bricht notfalls über mehrere Seiten um. */
  const SP = [
      [14, 25, 'Lauf'],
      [41, 57, 'Beschreibung'],
      [101, 27, 'Ablegen'],
      [131, 25, 'Richtung'],
      [159, 37, 'Bälle'],
    ],
    BREIT = RE - LI,
    KREIS = 0.115; // Abschlagkreis: 100 Einheiten wie in ablBild
  const breiteBahn = (n) => {
    const b = d.bahnen[n],
      st = STAMM.bahnen[n],
      [, , vw, vh] = st.vb,
      mass = Math.min(BREIT / vw, 60 / vh),
      bildHoch = vh * mass,
      schild = pdf.breite('Bahn ' + n, 'N400', 3.5) + 4.4 + 4, // Etikett und Abstand
      name = satz(b.name, BREIT - schild, { schrift: 'N700', gr: 6.2, farbe: PF.titel }),
      nameBreit = name.length === 1 ? pdf.breite(b.name.trim(), 'N700', 6.2) + 5 : BREIT,
      neben = BREIT - schild - nameBreit > 45, // Untertitel passt neben den Namen
      art = satz(b.art, BREIT - schild - (neben ? nameBreit : 0), { gr: 3.5, farbe: PF.grau }),
      kopfHoch = Math.max(7.6, neben ? Math.max(hoehe(name), hoehe(art) + 2.2) : hoehe(name) + hoehe(art));
    const spalten = () => {
      for (const [x, , t] of SP) s.text(t, x, y + 3, { gr: 2.9, farbe: PF.grau });
      y += 4.4;
    };
    const wieder = () => {
      const x = LI + pdfEtikett(s, 'Bahn ' + n, LI, y + 0.6) + 3.5;
      s.text(pdfKnapp(pdf, b.name, RE - x - pdf.breite(', Fortsetzung', 'N700', 4.4), 'N700', 4.4) + ', Fortsetzung', x, y + 5.1, {
        schrift: 'N700',
        gr: 4.4,
      });
      y += 10;
      spalten();
    };
    const laeufe = b.laeufe.map((l) => {
      const kreisHoch = (st.ring ? 84 : 58) * KREIS,
        kreis = {
          h: kreisHoch,
          male: (x, hier) => {
            const [mx, my] = [x + SP[2][1] - 5, hier + kreisHoch / 2];
            s.kreis(mx, my, 24 * KREIS, { stroke: PF.titel, breite: 4 * KREIS });
            if (st.ring) s.kreis(mx, my, 34 * KREIS, { stroke: PF.titel, breite: 4 * KREIS });
            for (const q of l.abl) s.kreis(mx + q[0] * 24 * KREIS, my - q[1] * 24 * KREIS, 7.5 * KREIS, { fill: PF.titel });
          },
        };
      const zellen = [
        {
          x: SP[0][0],
          teile: [
            { h: 2.8, male: (x, hier) => s.kasten(x, hier + 0.8, 14, 1.3, l.farbe) },
            ...satz(l.name || 'Ohne Namen', SP[0][1], { schrift: 'N700', gr: 3.4 }),
          ],
        },
        {
          x: SP[1][0],
          teile: [
            ...satz(l.text, SP[1][1]),
            ...l.mehr.filter((q) => q.k || q.v).flatMap((q) => satz((q.k || 'Angabe') + ': ' + q.v, SP[1][1], { farbe: PF.grau })),
          ],
        },
        { x: SP[2][0], teile: satz(l.ablegen, SP[2][1] - (l.abl.length ? 11 : 0)) },
        { x: SP[2][0], teile: l.abl.length ? [kreis] : [] },
        { x: SP[3][0], teile: satz(l.richtung, SP[3][1]) },
        { x: SP[4][0], teile: satz(l.baelle, SP[4][1]) },
      ];
      if (!l.zeigen) {
        // In der großen Zeichnung ausgeblendet: eigene kleine, rechts unter den kurzen Angaben oder unter der Beschreibung
        const m = Math.min(62 / vw, 18 / vh),
          klein = { h: vh * m + 1.5, male: (x, hier) => s.bild('b' + n, x, hier + 1.2, m, () => pdfLauf(s, l.p, l.farbe, 0.4 / m)) },
          drueber = Math.max(...zellen.slice(2).map((z) => hoehe(z.teile)));
        if (drueber < 40) zellen.push({ x: SP[2][0], teile: [{ h: drueber, male: () => {} }, klein] });
        else zellen[1].teile.push(klein);
      }
      return zellen;
    });
    const notiz = b.notiz.trim() ? satz('Notizen: ' + b.notiz.trim(), BREIT, { gr: 3.6 }) : [];
    const zeileHoch = (z) => Math.max(...z.map((q) => hoehe(q.teile))) + 2.4,
      vorweg = 3.4 + kopfHoch + 1.6 + bildHoch + 1.5 + 4.4,
      ganz = vorweg + laeufe.reduce((h, z) => h + zeileHoch(z), 0) + hoehe(notiz);
    if (y > OBEN && y + (ganz <= UNTEN - OBEN ? ganz : vorweg + Math.min(zeileHoch(laeufe[0]), 40)) > UNTEN) neueSeite();

    pdf.ziele['b' + n] = { name: n + ' ' + b.name, seite: pdf.seiten.length - 1, y: Math.max(0, y - 4) };
    s.kasten(LI, y, BREIT, 0.8, PF.gold);
    y += 3.4;
    pdfEtikett(s, 'Bahn ' + n, LI, y + 0.7);
    let hier = y;
    for (const t of name) {
      t.male(LI + schild, hier);
      hier += t.h;
    }
    if (neben) hier = y + 2.35;
    for (const t of art) {
      t.male(LI + schild + (neben ? nameBreit : 0), hier);
      hier += t.h;
    }
    y += kopfHoch + 1.6;
    s.bild('b' + n, LI, y, mass, () =>
      b.laeufe
        .filter((l) => l.zeigen)
        .map((l, i) => [l, (i ? 0.65 : 0.9) / mass])
        .reverse()
        .forEach(([l, dick]) => pdfLauf(s, l.p, l.farbe, dick)),
    );
    y += bildHoch + 1.5;
    spalten();
    for (const z of laeufe) {
      if (y + 10 > UNTEN) {
        neueSeite();
        wieder();
      }
      s.strich(LI, y, RE, y, PF.linie, 0.2);
      y += 0.8;
      reihe(z, wieder);
      y += 1.6;
    }
    if (notiz.length) reihe([{ x: LI, teile: notiz }], wieder);
    y += 6;
  };

  /* Bahn als Karte im Raster */
  const KB = 87.5, // Breite einer Karte
    KA = RE - LI - 2 * KB, // Abstand dazwischen
    KS = [
      [0, 17, 'Lauf'],
      [18.5, 22, 'Ablegen'],
      [41.5, 20.5, 'Richtung'],
      [63.5, 24, 'Bälle'],
    ];
  const karte = (n) => {
    const b = d.bahnen[n],
      st = STAMM.bahnen[n],
      [, , vw, vh] = st.vb,
      mass = Math.min(KB / vw, 32 / vh),
      wert = { gr: 3, farbe: PF.text },
      leise = { gr: 2.85, farbe: PF.grau },
      schild = pdf.breite('Bahn ' + n, 'N400', 3.2) + 7.6,
      name = satz(b.name, KB - schild, { schrift: 'N700', gr: 5, farbe: PF.titel }),
      art = satz(b.art, KB, { gr: 3.1, farbe: PF.grau }),
      kopfHoch = Math.max(6, hoehe(name)) + hoehe(art) + 1.6,
      kk = 0.095; // Abschlagkreis
    const laeufe = b.laeufe.map((l) => {
      const kreisHoch = (st.ring ? 80 : 56) * kk,
        kreis = l.abl.length
          ? [
              {
                h: kreisHoch,
                male: (x, hier) => {
                  const [mx, my] = [x + KS[1][1] - (st.ring ? 3.8 : 3.2), hier + kreisHoch / 2];
                  s.kreis(mx, my, 24 * kk, { stroke: PF.titel, breite: 4 * kk });
                  if (st.ring) s.kreis(mx, my, 34 * kk, { stroke: PF.titel, breite: 4 * kk });
                  for (const p of l.abl) s.kreis(mx + p[0] * 24 * kk, my - p[1] * 24 * kk, 7.5 * kk, { fill: PF.titel });
                },
              },
            ]
          : [],
        werte = [
          { x: KS[1][0], teile: satz(l.ablegen, KS[1][1] - (l.abl.length ? (st.ring ? 9.4 : 6.6) : 0), wert) },
          { x: KS[1][0], teile: kreis },
          { x: KS[2][0], teile: satz(l.richtung, KS[2][1], wert) },
        ],
        baelle = satz(l.baelle, KS[3][1], wert),
        neben = KS[3][0] - KS[1][0] - 1.5, // Beschreibung steht unter Ablegen und Richtung, neben den Bällen
        oben = Math.max(...werte.map((z) => hoehe(z.teile))),
        m = Math.min(neben / vw, 15 / vh),
        unten = [
          ...satz(l.text, neben, leise),
          ...l.mehr.filter((p) => p.k || p.v).flatMap((p) => satz((p.k || 'Angabe') + ': ' + p.v, neben, leise)),
          // in der großen Zeichnung ausgeblendet: eigene kleine
          ...(l.zeigen
            ? []
            : [{ h: vh * m + 1.5, male: (x, hier) => s.bild('b' + n, x, hier + 1.2, m, () => pdfLauf(s, l.p, l.farbe, 0.4 / m)) }]),
        ],
        titel = [
          { h: 2.4, male: (x, hier) => s.kasten(x, hier + 0.9, 11, 1.1, l.farbe) },
          ...satz(l.name || 'Ohne Namen', KS[0][1], { schrift: 'N700', gr: 3 }),
        ],
        luft = oben && unten.length ? 0.6 : 0;
      return {
        h: Math.max(hoehe(titel), hoehe(baelle), oben + luft + hoehe(unten)) + 2,
        zellen: [
          { x: 0, teile: titel },
          ...werte,
          { x: KS[3][0], teile: baelle },
          { x: KS[1][0], teile: [{ h: oben + luft, male: () => {} }, ...unten] },
        ],
      };
    });
    const notiz = b.notiz.trim() ? satz('Notizen: ' + b.notiz.trim(), KB, { gr: 3 }) : [],
      lauter = laeufe.reduce((h, l) => h + l.h, 0);
    const stapel = (teile, x, hier) => {
      for (const t of teile) {
        t.male(x, hier);
        hier += t.h;
      }
    };
    return {
      n,
      h: 3.2 + kopfHoch + vh * mass + 1 + 3.8 + lauter + (notiz.length ? hoehe(notiz) + 1 : 0),
      male: (x, y0) => {
        let hier = y0;
        pdf.ziele['b' + n] = { name: n + ' ' + b.name, seite: pdf.seiten.length - 1, y: Math.max(0, y0 - 4) };
        s.kasten(x, hier, KB, 0.8, PF.gold);
        hier += 3.2;
        pdfEtikett(s, 'Bahn ' + n, x, hier + 0.5, 3.2);
        stapel(name, x + schild, hier);
        stapel(art, x, hier + Math.max(6, hoehe(name)) + 0.4);
        hier += kopfHoch;
        s.bild('b' + n, x, hier, mass, () =>
          b.laeufe
            .filter((l) => l.zeigen)
            .map((l, i) => [l, (i ? 0.45 : 0.62) / mass])
            .reverse()
            .forEach(([l, dick]) => pdfLauf(s, l.p, l.farbe, dick)),
        );
        hier += vh * mass + 1;
        for (const [sx, , t] of KS) s.text(t, x + sx, hier + 2.6, { gr: 2.6, farbe: PF.grau });
        hier += 3.8;
        for (const l of laeufe) {
          s.strich(x, hier, x + KB, hier, PF.linie, 0.2);
          for (const z of l.zellen) stapel(z.teile, x + z.x, hier + 0.7);
          hier += l.h;
        }
        stapel(notiz, x, hier + 1);
      },
    };
  };

  /* Alle Bahnen in zwei Spalten, so viele Karten, wie auf die Seite passen. */
  const LUFT = 4,
    summe = (h) => h.reduce((a, b) => a + b, 0),
    spalte = (karten, i) => karten.filter((_, j) => j % 2 === i),
    passt = (karten) => [0, 1].every((i) => summe(spalte(karten, i).map((k) => k.h + LUFT)) - LUFT <= UNTEN - y);
  const setzeKarten = (karten, voll) => {
    if (!karten.length) return;
    const frei = UNTEN - y,
      oben = y,
      plaetze = [];
    /** Setzt untereinander, auf vollen Seiten verteilt sich der Rest der Höhe dazwischen. */
    const setze = (gruppen, hoehen) => {
      const luft = gruppen.length > 1 ? Math.min(voll ? 12 : LUFT + 2, (frei - summe(hoehen)) / (gruppen.length - 1)) : 0;
      let hier = oben;
      gruppen.forEach((g, i) => {
        for (const [k, sp] of g) plaetze.push([k, LI + sp * (KB + KA), hier]);
        hier += hoehen[i] + luft;
      });
      y = Math.max(y, hier - luft);
    };
    const links = spalte(karten, 0),
      rechts = spalte(karten, 1),
      reihen = links.map((k, i) =>
        rechts[i]
          ? [
              [k, 0],
              [rechts[i], 1],
            ]
          : [[k, 0]],
      ),
      hoch = reihen.map((r) => Math.max(...r.map(([k]) => k.h)));
    // Reihen auf gleicher Höhe sehen ruhiger aus. Reicht der Platz dafür nicht, stapelt jede Spalte für sich.
    if (summe(hoch) + LUFT * (hoch.length - 1) <= frei) setze(reihen, hoch);
    else
      [links, rechts].forEach((l, i) =>
        setze(
          l.map((k) => [[k, i]]),
          l.map((k) => k.h),
        ),
      );
    // in der Folge der Nummern zeichnen, damit Lesezeichen und Textfolge stimmen
    for (const [k, x, hier] of plaetze.sort((p, q) => p[0].n - q[0].n)) k.male(x, hier);
  };
  let warten = [];
  for (const n of NRN) {
    const k = karte(n);
    if (k.h > 200) {
      setzeKarten(warten, false);
      if (warten.length) y += 7;
      warten = [];
      breiteBahn(n);
    } else if (passt([...warten, k])) warten.push(k);
    else {
      setzeKarten(warten, true);
      neueSeite();
      warten = [k];
    }
  }
  setzeKarten(warten, !passt([...warten, { h: 20 }, { h: 20 }]));
  y += 7;

  /* Woher die Linien stammen, zusammengefasst statt bei jeder Bahn */
  const herkunft = new Map();
  for (const n of NRN)
    for (const l of d.bahnen[n].laeufe) {
      const t = l.quelle.trim();
      if (!t) continue;
      if (!herkunft.has(t)) herkunft.set(t, new Map());
      herkunft.get(t).set(n, [...(herkunft.get(t).get(n) || []), l.name || 'Ohne Namen']);
    }
  const quellen = [...herkunft].sort((p, q) => q[1].size - p[1].size),
    quellText = quellen.map(([t, wo], i) =>
      i || quellen.length === 1
        ? quellen.length === 1
          ? t
          : [...wo].map(([n, w]) => `Bahn ${n} (${w.join(', ')})`).join(', ') + ': ' + t
        : 'Alle übrigen Läufe: ' + t,
    );
  if (quellText.length > 1) quellText.push(quellText.shift()); // die große Mehrheit zuletzt

  /* Hinweise am Ende */
  const links = (FUSS.links || []).filter((l) => /^(https?:|mailto:)/i.test(l.adresse) && URL.canParse(l.adresse));
  const klein = { gr: 3, farbe: PF.grau },
    ende = [
      ...quellText.flatMap((t) => satz(t, RE - LI, klein)),
      ...(FUSS.text ? satz(FUSS.text, RE - LI, klein) : []),
      ...links.map((l) => ({
        h: 3.9,
        male: (x, hier) => {
          const t = zeilen(l.name + ': ' + l.adresse, RE - LI, 'N400', 3)[0],
            b = s.text(t, x, hier + 3, { gr: 3, farbe: PF.etikett });
          s.links.push({ feld: [x, hier, b, 3.9], adresse: new URL(l.adresse).href });
        },
      })),
      ...satz(STAMM.kartenquelle, RE - LI, klein),
    ];
  // Passen sie nicht mehr unter die letzten Bahnen, stehen sie auf Seite 1 unter dem Lageplan. Nur sehr lange brauchen eigene Seiten.
  const endeHoch = hoehe(ende) + 3,
    nachVorn = y + endeHoch > UNTEN && endeHoch < 62;
  const setzeEnde = () => {
    s.kasten(LI, y, RE - LI, 0.8, PF.gold);
    y += 3;
    reihe([{ x: LI, teile: ende }], () => {});
  };
  if (!nachVorn) {
    if (y + Math.min(endeHoch, 33) > UNTEN) neueSeite();
    setzeEnde();
  }

  /* Deckblatt */
  s = deckblatt;
  const gross = zeilen(titel, 130, 'N700', 9.6).slice(0, 3),
    unter = zeilen(d.unter === URSPRUNG.unter ? 'Pistenplan mit allen 18 Bahnen' : d.unter, 130, 'N400', 4.4).slice(0, 3),
    band = 7 + gross.length * 11 + unter.length * 5.6 + 4;
  s.kasten(0, 0, 210, band, PF.marine);
  gross.forEach((t, i) => s.text(t, LI, 15.5 + i * 11, { schrift: 'N700', gr: 9.6, farbe: PF.sonne }));
  unter.forEach((t, i) => s.text(t, LI, 10.5 + gross.length * 11 + i * 5.6, { gr: 4.4, farbe: '#FFFFFF' }));
  s.text(stempel, RE, band - 6.1, { gr: 3.7, farbe: '#FFFFFF', anker: 1 });
  const [, , kw, kh] = pdf.bild('karte').rahmen,
    kartenHoch = Math.min(283 - band - 6 - (nachVorn ? endeHoch + 7 : 0), (140 / kw) * kh),
    mass = kartenHoch / kh;
  pdfKarte(s, d, LI, band + 6, mass);
  const lx = LI + kw * mass + 7,
    schritt = kartenHoch / 18;
  for (const n of NRN) {
    const oben = band + 6 + (n - 1) * schritt,
      t = zeilen(d.bahnen[n].name, RE - lx - 9.5, 'N700', 3.4).slice(0, 2);
    pdfSchild(s, n, lx, oben, 7.5);
    t.forEach((q, i) => s.text(q, lx + 9.5, oben + 3 + i * 3.8, { schrift: 'N700', gr: 3.4 }));
    s.text('Seite ' + (pdf.ziele['b' + n].seite + 1), lx + 9.5, oben + 3 + t.length * 3.8, { gr: 2.9, farbe: PF.grau });
    s.links.push({ feld: [lx, oben, RE - lx, schritt - 1.5], ziel: 'b' + n });
  }

  if (nachVorn) {
    y = band + 6 + kartenHoch + 6;
    setzeEnde();
  }

  /* Fußzeilen */
  pdf.seiten.forEach((q, i) => {
    q.text([pdfKnapp(pdf, titel, 100, 'N400', 3), stempel].join(', '), LI, 290, { gr: 3, farbe: PF.grau });
    q.text(`Seite ${i + 1} von ${pdf.seiten.length}`, RE, 290, { gr: 3, farbe: PF.grau, anker: 1 });
  });
  return pdf.fertig({ titel, zeit });
}

let pdfLaeuft = false;
async function alsPdf() {
  if (pdfLaeuft) return;
  schliesseMenue();
  pdfLaeuft = true;
  mitFokus(zeichneKopf);
  try {
    await new Promise((ja) => setTimeout(ja, 30)); // erst den Knopf zeichnen lassen
    if (document.fonts) await document.fonts.ready;
    const zeit = new Date(),
      p = (v) => String(v).padStart(2, '0'),
      b = await pdfPlan(klon(D), { zeit, entwurf: !!SERVER && stand.art === 'offen' });
    lade(b, `${grundname()}_${zeit.getFullYear()}-${p(zeit.getMonth() + 1)}-${p(zeit.getDate())}.pdf`, 'application/pdf');
    melde(
      imRahmen
        ? 'Diese Vorschau darf oft keine Dateien speichern. Öffne den Plan direkt im Browser.'
        : 'Der Pistenplan liegt als PDF bei deinen Downloads.',
    );
  } catch (e) {
    console.error(e);
    melde('Das PDF ließ sich nicht erstellen.');
  } finally {
    pdfLaeuft = false;
    mitFokus(zeichneKopf);
  }
}
