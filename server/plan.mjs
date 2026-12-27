// Prüft die Plandaten und liefert eine saubere Kopie ohne fremde Felder.
// Untertitel gibt es seit Version 1.7 nicht mehr. „unter“ und „art“ bleiben leer dabei, damit ältere Versionen die Daten weiter lesen.
import { Abgelehnt } from './fehler.mjs';

const istText = (v, max) => typeof v === 'string' && v.length <= max;
const istZahl = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e6;
const istObjekt = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const istListe = (v, von, bis) => Array.isArray(v) && v.length >= von && v.length <= bis;

function verlange(bedingung, text) {
  if (!bedingung) throw new Abgelehnt(400, text);
}

function pruefeLauf(l, wo) {
  verlange(istObjekt(l) && istText(l.id, 80) && istText(l.name, 500) && istZahl(l.dauer), `${wo}: Ein Lauf ist ungültig.`);
  verlange(typeof l.farbe === 'string' && /^#[0-9a-f]{6}$/i.test(l.farbe), `${wo}: Eine Farbe ist ungültig.`);
  for (const feld of ['text', 'ablegen', 'richtung', 'baelle', 'quelle']) {
    verlange(istText(l[feld], 20_000), `${wo}: Ein Text ist ungültig oder zu lang.`);
  }
  const punktOk = (q) => Array.isArray(q) && istZahl(q[0]) && istZahl(q[1]) && (q[4] == null || istZahl(q[4]));
  verlange(istListe(l.p, 2, 1000) && l.p.every(punktOk), `${wo}: Eine Linie ist ungültig.`);
  const ablegeOk = (q) => Array.isArray(q) && istZahl(q[0]) && istZahl(q[1]);
  verlange(istListe(l.abl, 0, 60) && l.abl.every(ablegeOk), `${wo}: Ein Ablegepunkt ist ungültig.`);
  const angabeOk = (q) => istObjekt(q) && istText(q.k, 500) && istText(q.v, 20_000);
  verlange(istListe(l.mehr, 0, 60) && l.mehr.every(angabeOk), `${wo}: Eine eigene Angabe ist ungültig.`);

  return {
    id: l.id,
    name: l.name,
    farbe: l.farbe,
    zeigen: l.zeigen !== false,
    text: l.text,
    ablegen: l.ablegen,
    abl: l.abl.map(([x, y]) => [x, y]),
    richtung: l.richtung,
    baelle: l.baelle,
    mehr: l.mehr.map(({ k, v }) => ({ k, v })),
    quelle: l.quelle,
    dauer: l.dauer,
    p: l.p.map((q) => [q[0], q[1], q[2] ? 1 : 0, q[3] ? 1 : 0, q[4] ?? null]),
  };
}

export function pruefePlan(d) {
  verlange(istObjekt(d) && istObjekt(d.bahnen), 'Die Daten haben nicht die erwartete Form.');
  verlange(istText(d.titel, 500) && istText(d.notiz, 100_000), 'Titel oder Notizen der Anlage sind ungültig oder zu lang.');
  const plan = { fassung: 1, titel: d.titel, unter: '', notiz: d.notiz, bahnen: {} };
  for (let n = 1; n <= 18; n++) {
    const b = d.bahnen[n];
    const wo = `Bahn ${n}`;
    verlange(istObjekt(b) && istText(b.name, 500) && istText(b.notiz, 100_000), `${wo}: Name oder Notizen sind ungültig oder zu lang.`);
    verlange(istListe(b.laeufe, 1, 60), `${wo}: Es braucht 1 bis 60 Läufe.`);
    plan.bahnen[n] = { name: b.name, art: '', notiz: b.notiz, laeufe: b.laeufe.map((l) => pruefeLauf(l, wo)) };
  }
  return plan;
}
