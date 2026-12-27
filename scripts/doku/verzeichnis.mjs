// Liest alle Funktionen, ihre Aufrufe und die Importe aus dem Quellcode. Daraus entstehen
// docs/api/FUNKTIONSVERZEICHNIS.md und das Diagramm der Servermodule.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'acorn';
import { ancestor } from 'acorn-walk';
import { DOCS, WURZEL } from './orte.mjs';

const lies = (p) => readFileSync(path.join(WURZEL, p), 'utf8');
/** Dateien, deren Funktionen dokumentiert sein müssen. */
export const QUELLEN = [
  ...readdirSync(path.join(WURZEL, 'server'))
    .filter((n) => n.endsWith('.mjs'))
    .sort()
    .map((n) => 'server/' + n),
  'quelle/programm.js',
  'quelle/verwaltung.js',
  'quelle/pdf.js',
  'quelle/bauen.mjs',
  'quelle/schrift.mjs',
];

function parameter(text, liste) {
  return liste.map((p) => text.slice(p.start, p.end).replace(/\s+/g, ' ')).join(', ');
}

/** Alle benannten Funktionen einer Datei samt der Namen, die sie aufrufen. */
function untersuche(datei) {
  const text = lies(datei),
    baum = parse(text, { ecmaVersion: 'latest', sourceType: datei.endsWith('.mjs') ? 'module' : 'script', locations: true }),
    funktionen = [],
    vonKnoten = new Map();
  ancestor(baum, {
    Function(knoten, _, ahnen) {
      const eltern = ahnen.at(-2);
      let name = knoten.id?.name,
        klasse = '';
      if (!name && eltern?.type === 'VariableDeclarator' && eltern.id.type === 'Identifier') name = eltern.id.name;
      if (!name && eltern?.type === 'MethodDefinition') {
        name = eltern.key.name;
        klasse = ahnen.findLast((a) => a.type === 'ClassDeclaration')?.id.name ?? '';
      }
      if (!name && eltern?.type === 'AssignmentExpression' && eltern.left.type === 'MemberExpression') name = eltern.left.property.name;
      if (!name && eltern?.type === 'CallExpression' && ahnen.at(-3)?.type === 'VariableDeclarator') name = ahnen.at(-3).id.name; // const x = (() => …)()
      if (!name) return;
      const f = {
        datei,
        name,
        klasse,
        zeile: knoten.loc.start.line,
        parameter: parameter(text, knoten.params),
        innen: false,
        ruft: new Set(),
      };
      vonKnoten.set(knoten, f);
      funktionen.push(f);
    },
  });
  // Hilfsfunktionen innerhalb einer anderen Funktion zählen zu dieser. Die umschließende Klammer von programm.js hat keinen Namen und zählt nicht.
  ancestor(baum, {
    Function(knoten, _, ahnen) {
      const f = vonKnoten.get(knoten);
      if (f) f.innen = ahnen.slice(0, -1).some((a) => vonKnoten.has(a));
    },
  });
  ancestor(baum, {
    Identifier(knoten, _, ahnen) {
      const wer = ahnen.filter((a) => vonKnoten.has(a) && !vonKnoten.get(a).innen).at(-1);
      if (wer) vonKnoten.get(wer).ruft.add(knoten.name);
    },
    MemberExpression(knoten, _, ahnen) {
      const wer = ahnen.filter((a) => vonKnoten.has(a) && !vonKnoten.get(a).innen).at(-1);
      if (wer && knoten.property.type === 'Identifier') vonKnoten.get(wer).ruft.add('.' + knoten.property.name);
    },
  });
  const eigene = baum.body.filter((k) => k.type === 'ImportDeclaration' && k.source.value.startsWith('./')),
    wohin = (k) => path.posix.join(path.posix.dirname(datei), k.source.value),
    namen = new Map(eigene.flatMap((k) => k.specifiers.map((q) => [q.local.name, wohin(k)])));
  return { datei, zeilen: text.split('\n').length - 1, funktionen: funktionen.filter((f) => !f.innen), importe: eigene.map(wohin), namen };
}

export function liesQuellen() {
  const module = QUELLEN.map(untersuche),
    alle = module.flatMap((m) => m.funktionen),
    seite = (d) => (d.startsWith('server/') ? 'server' : d.endsWith('.mjs') ? 'bauen' : 'browser'),
    importiert = new Map(module.map((m) => [m.datei, m.namen]));
  /** Darf f die Funktion g meinen, wenn dort deren Name steht? Module sehen nur Eigenes und Importiertes, die drei Browserdateien sind eine. */
  const erreichbar = (f, g, name) =>
    g.datei === f.datei || (seite(f.datei) === 'browser' && seite(g.datei) === 'browser') || importiert.get(f.datei).get(name) === g.datei;
  for (const f of alle) {
    f.ruftAuf = alle.filter((g) => {
      if (g === f || seite(g.datei) !== seite(f.datei)) return false;
      if (g.name === 'constructor') return f.ruft.has(g.klasse) && erreichbar(f, g, g.klasse);
      if (g.klasse) return f.ruft.has('.' + g.name);
      return f.ruft.has(g.name) && erreichbar(f, g, g.name);
    });
    f.gerufenVon = [];
  }
  for (const f of alle) for (const g of f.ruftAuf) g.gerufenVon.push(f);
  return { module, alle };
}

const nenne = (f) =>
  '`' +
  (f.klasse && f.name !== 'constructor' ? f.klasse + '.' : f.klasse ? 'new ' + f.klasse : '') +
  (f.name === 'constructor' ? '' : f.name) +
  '`';
const reihe = (l) => [...new Set(l.map(nenne))].join(', ') || '–';

export function schreibeVerzeichnis() {
  const { module, alle } = liesQuellen(),
    o = [
      '<!-- Erzeugt von scripts/doku/verzeichnis.mjs. Nicht von Hand ändern, sondern "npm run docs:build" ausführen. -->',
      '# Funktionsverzeichnis',
      '',
      `Alle ${alle.length} benannten Funktionen, Methoden und Klassen aus ${module.length} Quelldateien, automatisch aus dem Code gelesen. Was sie tun, steht in der [Code-Dokumentation](../06_CODE_DOCUMENTATION.md).`,
      '',
      'Hilfsfunktionen, die nur innerhalb einer anderen Funktion leben, sind ihr zugerechnet. Die Spalten „ruft auf“ und „gerufen von“ entstehen aus Namen. Bei gleichnamigen Methoden zweier Klassen kann deshalb ein Eintrag zu viel stehen.',
      '',
    ];
  for (const m of module) {
    o.push(
      `## ${m.datei}`,
      '',
      `${m.zeilen} Zeilen${m.importe.length ? ', importiert ' + m.importe.map((i) => '`' + i + '`').join(', ') : ''}.`,
      '',
    );
    if (!m.funktionen.length) {
      o.push('Keine benannten Funktionen, das Skript läuft von oben nach unten.', '');
      continue;
    }
    o.push('| Zeile | Name | Parameter | ruft auf | gerufen von |', '| ---: | --- | --- | --- | --- |');
    for (const f of m.funktionen.sort((a, b) => a.zeile - b.zeile))
      o.push(
        `| ${f.zeile} | ${nenne(f)} | ${f.parameter ? '`' + f.parameter.replace(/\|/g, '\\|').replace(/`/g, "'") + '`' : '–'} | ${reihe(f.ruftAuf)} | ${reihe(f.gerufenVon)} |`,
      );
    o.push('');
  }
  writeFileSync(path.join(DOCS, 'api/FUNKTIONSVERZEICHNIS.md'), o.join('\n'));

  const kurz = (d) => path.posix.basename(d, '.mjs'),
    kanten = module.filter((m) => m.datei.startsWith('server/')).flatMap((m) => m.importe.map((i) => [kurz(m.datei), kurz(i)]));
  writeFileSync(
    path.join(DOCS, 'diagrams/source/module-server.mmd'),
    '%% Erzeugt von scripts/doku/verzeichnis.mjs aus den import-Zeilen. fehler.mjs fehlt, weil fast jedes Modul es nutzt.\nflowchart LR\n' +
      kanten
        .filter(([, nach]) => nach !== 'fehler')
        .map(([von, nach]) => `  ${von}["${von}.mjs"] --> ${nach}["${nach}.mjs"]\n`)
        .join(''),
  );
  return { module, alle };
}
