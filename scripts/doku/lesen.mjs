// Liest die Markdown-Dateien und setzt daraus die Kapitel des Handbuchs zusammen.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import hljs from 'highlight.js/lib/common';
import dockerfile from 'highlight.js/lib/languages/dockerfile';
import powershell from 'highlight.js/lib/languages/powershell';
import MarkdownIt from 'markdown-it';
import { DOCS, REPO, WURZEL } from './orte.mjs';

hljs.registerLanguage('dockerfile', dockerfile);
hljs.registerLanguage('powershell', powershell);

export const HAUPTDATEIEN = ['README.md', 'AGENTS.md', 'CLAUDE.md', 'AI_HANDOVER.md', 'AI_START_PROMPT.md', 'CHANGELOG.md'];
const mdIn = (ordner) =>
  readdirSync(path.join(DOCS, ordner))
    .filter((n) => n.endsWith('.md'))
    .sort()
    .map((n) => path.posix.join('docs', ordner, n));
/** Alle Markdown-Dateien der Dokumentation. */
export const dokumente = () => [...HAUPTDATEIEN, ...mdIn('.'), ...mdIn('adr'), ...mdIn('api')];

const md = new MarkdownIt({ html: true, linkify: false });
const html = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const klartext = (inline) =>
  (inline.children ?? [])
    .map((t) => (t.type === 'text' || t.type === 'code_inline' ? t.content : t.type === 'softbreak' ? ' ' : ''))
    .join('');
const schluessel = (pfad) =>
  pfad
    .replace(/\.md$/, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .toLowerCase();

/** Abschnittsname wie auf GitHub, damit Links dort und im PDF gleich funktionieren. */
function abschnittsnamen() {
  const zahl = new Map();
  return (text) => {
    const roh = text
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
      .replace(/\s/g, '-');
    const n = zahl.get(roh) ?? 0;
    zahl.set(roh, n + 1);
    return n ? `${roh}-${n}` : roh;
  };
}

/** Zerlegt eine Datei in Einleitung und Abschnitte (##). Mit web: true bleibt auch stehen, was nur auf GitHub erscheint. */
export function liesDokument(pfad, { web = false } = {}) {
  let text = readFileSync(path.join(WURZEL, pfad), 'utf8').replace(/\r\n/g, '\n');
  if (!web) text = text.replace(/<!-- nur-web -->[\s\S]*?<!-- \/nur-web -->\n?/g, '');
  const teile = md.parse(text, {}),
    name = abschnittsnamen(),
    dok = { pfad, schluessel: schluessel(pfad), titel: '', slugs: new Set(), einleitung: [], abschnitte: [] };
  let ziel = dok.einleitung;
  for (let i = 0; i < teile.length; i++) {
    const t = teile[i];
    if (t.type === 'heading_open') {
      const titel = klartext(teile[i + 1]),
        slug = name(titel);
      dok.slugs.add(slug);
      t.meta = { titel, slug, id: `${dok.schluessel}--${slug}` };
      if (t.tag === 'h1') {
        dok.titel = titel;
        i += 2;
        continue;
      }
      if (t.tag === 'h2') {
        const a = { titel, slug, id: t.meta.id, teile: [] };
        dok.abschnitte.push(a);
        ziel = a.teile;
        i += 2;
        continue;
      }
    }
    ziel.push(t);
  }
  return dok;
}

/** Alle Links, Bilder, Codeblöcke und Codewörter einer Datei, für die Prüfung. */
export function liesInhalt(pfad) {
  const text = readFileSync(path.join(WURZEL, pfad), 'utf8').replace(/\r\n/g, '\n'),
    o = { links: [], bilder: [], code: [], woerter: [] };
  let aus = '';
  const geh = (teile) => {
    for (const t of teile) {
      if (t.type === 'link_open') o.links.push(t.attrGet('href'));
      if (t.type === 'image') o.bilder.push(t.attrGet('src'));
      if (t.type === 'code_inline') o.woerter.push(t.content);
      if (t.type === 'html_block' || t.type === 'html_inline') aus = /<!-- aus: (\S+) -->/.exec(t.content)?.[1] ?? '';
      if (t.type === 'fence') {
        o.code.push({ aus, sprache: t.info.trim(), text: t.content });
        aus = '';
      }
      if (t.children) geh(t.children);
    }
  };
  geh(md.parse(text, {}));
  return o;
}

export const kapitelplan = () => JSON.parse(readFileSync(path.join(DOCS, 'templates/kapitel.json'), 'utf8'));

function farbig(text, sprache) {
  const s = { js: 'javascript', sh: 'bash', text: '', '': '' }[sprache] ?? sprache;
  return s && hljs.getLanguage(s) ? hljs.highlight(text, { language: s, ignoreIllegals: true }).value : html(text);
}
export const codeblock = (text, sprache, unterschrift = '') =>
  `<figure class="code">${unterschrift ? `<figcaption>${html(unterschrift)}</figcaption>` : ''}<pre><code>${farbig(text.replace(/\n$/, ''), sprache)}</code></pre></figure>\n`;

/** Setzt alle Kapitel zu HTML zusammen. Liefert { kapitel: [{ nr, titel, id, html, punkte }], abbildungen, versionen }. */
export function setzeKapitel() {
  const plan = kapitelplan(),
    doks = new Map(dokumente().map((p) => [p, liesDokument(p)])),
    benutzt = new Set(),
    begonnen = new Set();
  let abbildung = 0;

  /** Übersetzt einen Link aus der Datei von in ein Ziel im PDF oder auf GitHub. */
  const verweis = (von, href) => {
    if (/^(https?:|mailto:)/.test(href)) return href;
    const [datei, anker = ''] = href.split('#'),
      ziel = datei ? path.posix.normalize(path.posix.join(path.posix.dirname(von), datei)) : von,
      dok = doks.get(ziel);
    if (!dok) return `${REPO}/${href.endsWith('/') ? 'tree' : 'blob'}/main/${ziel}`;
    return '#' + dok.schluessel + (anker ? '--' + decodeURIComponent(anker) : '');
  };

  /** ebene: um wie viele Stufen Überschriften tiefer rutschen */
  function male(teile, dok, ebene, nummer) {
    const o = [];
    let unter = 0,
      quer = false,
      aus = '',
      tabelle = false,
      hinweis = 0;
    for (let i = 0; i < teile.length; i++) {
      const t = teile[i];
      if (t.type === 'html_block') {
        quer = t.content.includes('<!-- quer -->');
        aus = /<!-- aus: (\S+) -->/.exec(t.content)?.[1] ?? '';
        if (!/^\s*(<!--[\s\S]*?-->\s*)+$/.test(t.content))
          throw new Error(`${dok.pfad}: HTML ist in der Dokumentation nicht vorgesehen: ${t.content}`);
        continue;
      }
      if (t.type === 'heading_open') {
        const stufe = Math.min(5, Number(t.tag[1]) + ebene),
          nr = stufe === 2 && nummer ? `${nummer}.${++unter} ` : '';
        o.push(`<h${stufe} id="${html(t.meta.id)}">${nr}${male([teile[i + 1]], dok, ebene)}</h${stufe}>\n`);
        if (stufe === 2) male.punkte?.push({ id: t.meta.id, titel: nr + t.meta.titel });
        i += 2;
        continue;
      }
      if (t.type === 'fence') {
        o.push(codeblock(t.content, t.info.trim(), aus ? `Auszug aus ${aus}` : ''));
        aus = '';
        continue;
      }
      if (t.type === 'blockquote_open') {
        const art = /^\[!(NOTE|WARNING)\]\s*/.exec(teile[i + 2]?.content ?? '')?.[1];
        if (art) {
          hinweis++;
          const inline = teile[i + 2];
          inline.children = inline.children.slice(inline.children.findIndex((c) => c.type === 'softbreak') + 1);
          o.push(`<aside class="${art === 'NOTE' ? 'hinweis' : 'warnung'}"><strong>${art === 'NOTE' ? 'Hinweis' : 'Achtung'}</strong>\n`);
          continue;
        }
      }
      if (t.type === 'blockquote_close' && hinweis) {
        hinweis--;
        o.push('</aside>\n');
        continue;
      }
      if (t.type === 'table_open') {
        const rest = teile.slice(i),
          zeilen = rest.slice(
            0,
            rest.findIndex((q) => q.type === 'table_close'),
          ),
          // Kurze Tabellen bleiben auf einer Seite zusammen
          kurz = zeilen.filter((q) => q.type === 'tr_open').length <= 9 ? ' kurz' : '';
        tabelle = true;
        o.push(
          `<div class="tabelle${quer ? ' quer' : ''}${kurz}"><table class="sp${rest.findIndex((q) => q.type === 'tr_close') / 3 - 1}">`,
        );
        continue;
      }
      if (t.type === 'table_close') {
        o.push('</table></div>\n');
        quer = tabelle = false;
        continue;
      }
      if (t.type === 'paragraph_open' && teile[i + 1].children?.length === 1 && teile[i + 1].children[0].type === 'image') {
        const b = teile[i + 1].children[0],
          pfad = path.posix.normalize(path.posix.join(path.posix.dirname(dok.pfad), b.attrGet('src'))),
          datei = path.join(WURZEL, pfad);
        if (!existsSync(datei)) throw new Error(`${dok.pfad}: Bild ${pfad} fehlt.`);
        const inhalt = pfad.endsWith('.svg')
          ? readFileSync(datei, 'utf8').replace(/<style>@font-face[\s\S]*?<\/style>/, '')
          : `<img src="data:image/jpeg;base64,${readFileSync(datei).toString('base64')}" alt="${html(b.content)}">`;
        const hoch = pfad.endsWith('handy.jpg') ? ' schmal' : pfad.endsWith('anmelden.jpg') ? ' mittel' : '';
        o.push(
          `<figure class="${pfad.endsWith('.svg') ? 'diagramm' : 'bild' + hoch}">${inhalt}<figcaption>Abbildung ${++abbildung}: ${html(b.content)}</figcaption></figure>\n`,
        );
        i += 2;
        continue;
      }
      if (t.type === 'inline') {
        for (const c of t.children)
          if (c.type === 'link_open') {
            const ziel = verweis(dok.pfad, c.attrGet('href'));
            c.attrSet('href', ziel);
            if (!ziel.startsWith('#')) c.attrSet('class', 'aussen');
          }
        const kopf = t.children[0];
        if (kopf?.type === 'text' && /^\[[ x]\] /.test(kopf.content)) {
          kopf.content = kopf.content.slice(4);
          o.push('<span class="kaestchen"></span>');
        }
        const satz = md.renderer.renderInline(t.children, md.options, {});
        // Lange Namen und Pfade brechen in Tabellen nur an Trennzeichen um
        o.push(
          tabelle
            ? satz.replace(/<code>[^<]*<\/code>/g, (c) => c.replace(/([/,_|=(]|\.(?=[A-Za-zÄÖÜäöü]{4}))(?!code>)/g, '$1<wbr>'))
            : satz,
        );
        continue;
      }
      o.push(md.renderer.render([t], md.options, {}));
    }
    return o.join('');
  }

  const kapitel = plan.kapitel.map((k, i) => {
    const nr = plan.ab + i,
      punkte = [],
      o = [];
    male.punkte = punkte;
    let unter = 0;
    /** Sprungziel der ganzen Datei, einmal dort, wo sie zuerst vorkommt. */
    const beginn = (dok) => {
      if (begonnen.has(dok.pfad)) return '';
      begonnen.add(dok.pfad);
      return `<a id="${dok.schluessel}"></a>`;
    };
    const abschnitt = (dok, a, einzeln) => {
      const marke = `${dok.pfad}#${a.slug}`;
      if (benutzt.has(marke)) throw new Error(`kapitel.json: ${marke} kommt doppelt vor.`);
      benutzt.add(marke);
      o.push(beginn(dok));
      const vorspann = dok.abschnitte[0] === a ? male(dok.einleitung, dok, 0) : '';
      if (einzeln) o.push(`<a id="${html(a.id)}"></a>${vorspann}`, male(a.teile, dok, -1, nr));
      else {
        const n = `${nr}.${++unter}`;
        punkte.push({ id: a.id, titel: `${n} ${a.titel}` });
        o.push(`${vorspann}<h2 id="${html(a.id)}">${n} ${html(a.titel)}</h2>\n`, male(a.teile, dok, 0));
      }
    };
    const inhalt = k.inhalt ?? [],
      quellen = inhalt.map((q) => {
        const [pfad, slug] = q.split('#'),
          dok = doks.get(pfad);
        if (!dok) throw new Error(`kapitel.json: ${pfad} gibt es nicht.`);
        const a = slug && dok.abschnitte.find((x) => x.slug === slug);
        if (slug && !a) throw new Error(`kapitel.json: ${q} gibt es nicht.`);
        return { dok, a };
      }),
      allein = quellen.length === 1 && !!quellen[0].a;
    for (const { dok, a } of quellen) {
      if (a) abschnitt(dok, a, allein);
      else if (quellen.length === 1 || /^docs\/\d\d_/.test(dok.pfad)) {
        o.push(beginn(dok));
        if (!dok.abschnitte.length) throw new Error(`${dok.pfad} hat keine Abschnitte.`);
        for (const x of dok.abschnitte) abschnitt(dok, x, false);
      } else {
        // ganze Datei als ein Unterkapitel, ihre Abschnitte rutschen eine Stufe tiefer
        const n = `${nr}.${++unter}`,
          id = dok.schluessel;
        begonnen.add(dok.pfad);
        punkte.push({ id, titel: `${n} ${dok.titel}` });
        o.push(`<h2 id="${id}">${n} ${html(dok.titel)}</h2>\n`, male(dok.einleitung, dok, 1));
        for (const x of dok.abschnitte) {
          benutzt.add(`${dok.pfad}#${x.slug}`);
          o.push(`<h3 id="${html(x.id)}">${html(x.titel)}</h3>\n`, male(x.teile, dok, 1));
        }
      }
    }
    for (const d of k.dateien ?? []) {
      const n = `${nr}.${++unter}`,
        id = `anhang-${unter}`;
      punkte.push({ id, titel: `${n} ${d.titel}` });
      o.push(
        `<h2 id="${id}">${n} ${html(d.titel)}</h2>\n`,
        codeblock(readFileSync(path.join(WURZEL, d.datei), 'utf8'), d.sprache, d.datei),
      );
    }
    return { nr, titel: k.titel, id: `kapitel-${nr}`, html: o.join(''), punkte };
  });

  const [vp, vs] = plan.versionshistorie.split('#'),
    vd = doks.get(vp),
    va = vd.abschnitte.find((x) => x.slug === vs);
  benutzt.add(plan.versionshistorie);
  const versionen = `<a id="${va.id}"></a>` + male(va.teile, vd, 0);

  const fehlen = [...doks.values()].flatMap((d) => d.abschnitte.map((a) => `${d.pfad}#${a.slug}`)).filter((m) => !benutzt.has(m));
  if (fehlen.length) throw new Error(`Diese Abschnitte fehlen in docs/templates/kapitel.json:\n  ${fehlen.join('\n  ')}`);
  return { kapitel, abbildungen: abbildung, versionen, dateien: doks.size };
}
