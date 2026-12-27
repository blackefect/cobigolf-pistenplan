// Einmalige Anpassungen an Daten aus früheren Versionen.
import { createHash } from 'node:crypto';

/** Kennung und Fingerabdruck der Linien, die bis Version 1.4 aus dem Video gemessen waren. */
const VIDEO = {
  v1: '9e421ff482',
  v2: '547c59033b',
  v3: 'b7de8d9757',
  v4: '44415da6eb',
  v5: 'a86e0aba48',
  v6: 'bbcbb03848',
  v7: 'f793632610',
  v8: '5c5da88809',
  v9: 'f6163568c5',
  v10: '7ecc7f13ac',
  v11: '581d148f8a',
  v12: 'cd86fb2963',
  v13: '041f684cfa',
  v14: 'da8091504a',
  v15: 'cf441335c5',
  v16: 'c41afa7ee3',
  v17: '9bf62ca473',
  v17b: 'fd70800f35',
  v18: '652d88d3cd',
};
const VIDEO_TEXT = /(\.?), „Im Video“ nach dem Videopistenplan 2022(\.?)/;
const abdruck = (p) => createHash('sha256').update(JSON.stringify(p)).digest('hex').slice(0, 10);

/** Entfernt die Linien aus dem Video. Was jemand von Hand umgezeichnet hat, bleibt, ebenso der letzte Lauf einer Bahn. */
export function ohneVideoLinien({ rev, gespeichert, ...plan }) {
  let entfernt = 0;
  const bahnen = {};
  for (const [n, b] of Object.entries(plan.bahnen)) {
    const laeufe = b.laeufe.filter((l) => VIDEO[l.id] !== abdruck(l.p));
    entfernt += laeufe.length ? b.laeufe.length - laeufe.length : 0;
    bahnen[n] = laeufe.length ? { ...b, laeufe } : b;
  }
  return { entfernt, plan: { ...plan, bahnen } };
}

/** Läuft beim Start und nach dem Einspielen einer Sicherung, ändert aber nur einmal etwas. */
export function steigeUm({ ablage, angaben, sag }) {
  if (angaben.hole('ohneVideoLinien')) return;
  try {
    const { entfernt, plan } = ohneVideoLinien(ablage.plan);
    if (entfernt) {
      ablage.speichern(ablage.plan.rev, plan, 'Pistenplan', 'Linien aus dem Video entfernt');
      sag(`${entfernt} Linie(n) aus dem Video entfernt. Die bisherige Fassung steht unter „Admin“, „Fassungen“.`);
    }
    const fuss = angaben.hole('fusszeile');
    if (fuss && VIDEO_TEXT.test(fuss.text))
      angaben.setze('fusszeile', { ...fuss, text: fuss.text.replace(VIDEO_TEXT, (_, davor, danach) => davor || danach) });
    angaben.setze('ohneVideoLinien', true);
  } catch (e) {
    sag('ACHTUNG: Die Linien aus dem Video ließen sich nicht entfernen:', e.message);
  }
}
