// Benutzerkonten: Admins verwalten alles, Bearbeiter ändern nur den Pistenplan.
import { Abgelehnt } from './fehler.mjs';
import { istBrauchbar, laenge, MINDESTLAENGE, stimmt, verschluessele } from './passwort.mjs';

const ROLLEN = ['admin', 'bearbeiter'];
const HAUPTKONTO = 'admin';
const schluessel = (name) => name.toLowerCase();

function pruefeName(name) {
  const sauber = typeof name === 'string' ? name.trim().normalize('NFC') : '';
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,39}$/u.test(sauber))
    throw new Abgelehnt(400, 'Der Name braucht 2 bis 40 Zeichen: Buchstaben, Ziffern, Leerzeichen, Punkt, - und _.');
  return sauber;
}
function pruefePasswort(passwort) {
  if (!istBrauchbar(passwort)) throw new Abgelehnt(400, `Das Passwort braucht mindestens ${MINDESTLAENGE} Zeichen.`);
}
function pruefeRolle(rolle) {
  if (!ROLLEN.includes(rolle)) throw new Abgelehnt(400, 'Diese Rolle gibt es nicht.');
}

export class Benutzer {
  constructor(db, angaben, sag) {
    this.db = db;
    this.angaben = angaben;
    this.sag = sag;
    this.nachName = db.prepare('SELECT * FROM benutzer WHERE schluessel = ?');
    this.nachId = db.prepare('SELECT * FROM benutzer WHERE id = ?');
    this.alle = db.prepare(
      'SELECT id, name, rolle, aktiv, erstellt, letzte_anmeldung AS letzteAnmeldung FROM benutzer ORDER BY schluessel',
    );
    this.admins = db.prepare("SELECT count(*) AS zahl FROM benutzer WHERE rolle = 'admin' AND aktiv = 1 AND id <> ?");
    this.neu = db.prepare('INSERT INTO benutzer (name, schluessel, passwort, rolle, erstellt) VALUES (?, ?, ?, ?, ?)');
    this.schreibe = db.prepare('UPDATE benutzer SET passwort = ?, rolle = ?, aktiv = ? WHERE id = ?');
    this.angemeldet = db.prepare('UPDATE benutzer SET letzte_anmeldung = ? WHERE id = ?');
    this.weg = db.prepare('DELETE FROM benutzer WHERE id = ?');
    this.sitzungenWeg = db.prepare('DELETE FROM sitzungen WHERE benutzer_id = ? AND abdruck <> ?');
  }

  /**
   * Das Passwort aus PISTENPLAN_PASSWORT gilt für den Benutzer "admin". Es wird übernommen, wenn es sich seit dem letzten Start
   * geändert hat. So lässt sich ein vergessenes Passwort zurücksetzen, und ein im Fenster geändertes bleibt bestehen.
   */
  async richteEin(startpasswort) {
    const zeichen = laenge(startpasswort);
    const bekannt = this.angaben.hole('startpasswort');
    if (istBrauchbar(startpasswort)) {
      if (bekannt && (await stimmt(startpasswort, bekannt))) return;
      const passwort = await verschluessele(startpasswort);
      const da = this.nachName.get(HAUPTKONTO);
      if (da) {
        this.schreibe.run(passwort, 'admin', 1, da.id);
        this.sitzungenWeg.run(da.id, '');
      } else this.neu.run(HAUPTKONTO, HAUPTKONTO, passwort, 'admin', new Date().toISOString());
      this.angaben.setze('startpasswort', passwort);
      this.sag(`Benutzer "${HAUPTKONTO}": Passwort aus PISTENPLAN_PASSWORT übernommen (${zeichen} Zeichen).`);
    } else if (zeichen)
      this.sag(`ACHTUNG: PISTENPLAN_PASSWORT hat nur ${zeichen} Zeichen, nötig sind ${MINDESTLAENGE}. Es wird nicht übernommen.`);
    else this.sag('ACHTUNG: PISTENPLAN_PASSWORT ist leer.');

    if (!this.admins.get(0).zahl) this.sperre = zeichen ? 'kurz' : 'fehlt';
    if (this.sperre) this.sag('ACHTUNG: Es gibt keinen Admin, darum kann sich niemand anmelden.');
  }

  liste() {
    return this.alle.all().map((b) => ({ ...b, aktiv: !!b.aktiv }));
  }

  hole(id) {
    const b = this.nachId.get(Number(id));
    if (!b) throw new Abgelehnt(404, 'Diesen Benutzer gibt es nicht mehr.');
    return b;
  }

  findeZumAnmelden(name) {
    const b = typeof name === 'string' && name.length <= 200 ? this.nachName.get(schluessel(name.trim().normalize('NFC'))) : undefined;
    return b?.aktiv ? b : null;
  }

  merkeAnmeldung(id) {
    this.angemeldet.run(new Date().toISOString(), id);
  }

  async anlegen({ name, passwort, rolle }) {
    const sauber = pruefeName(name);
    pruefeRolle(rolle);
    pruefePasswort(passwort);
    if (this.nachName.get(schluessel(sauber))) throw new Abgelehnt(409, `Den Benutzer „${sauber}“ gibt es schon.`);
    const abgeleitet = await verschluessele(passwort);
    try {
      this.neu.run(sauber, schluessel(sauber), abgeleitet, rolle, new Date().toISOString());
    } catch (e) {
      if (/UNIQUE/.test(e.message)) throw new Abgelehnt(409, `Den Benutzer „${sauber}“ gibt es schon.`);
      throw e;
    }
  }

  /** Ändert Rolle, Sperre oder Passwort. Einen Admin muss es immer geben. */
  async aendern(id, { rolle, aktiv, passwort }, eigeneSitzung = '') {
    if (rolle !== undefined) pruefeRolle(rolle);
    if (aktiv !== undefined && typeof aktiv !== 'boolean') throw new Abgelehnt(400, 'Die Angabe ist ungültig.');
    if (passwort !== undefined) pruefePasswort(passwort);
    const abgeleitet = passwort === undefined ? null : await verschluessele(passwort);
    const b = this.hole(id);
    const neueRolle = rolle ?? b.rolle;
    const neuAktiv = aktiv ?? !!b.aktiv;
    if (neueRolle !== 'admin' || !neuAktiv) this.verlangeAnderenAdmin(b);
    this.schreibe.run(abgeleitet ?? b.passwort, neueRolle, neuAktiv ? 1 : 0, b.id);
    if (abgeleitet || !neuAktiv) this.sitzungenWeg.run(b.id, eigeneSitzung);
  }

  loeschen(id) {
    const b = this.hole(id);
    this.verlangeAnderenAdmin(b);
    this.weg.run(b.id);
  }

  verlangeAnderenAdmin(b) {
    if (b.rolle === 'admin' && b.aktiv && !this.admins.get(b.id).zahl)
      throw new Abgelehnt(409, 'Das ist der letzte Admin. Lege zuerst einen weiteren an.');
  }

  /** Eigenes Passwort ändern: nur mit dem alten, alle anderen Geräte werden abgemeldet. */
  async eigenesPasswort(id, { alt, neu }, sitzung) {
    if (!(await stimmt(alt, this.hole(id).passwort))) throw new Abgelehnt(403, 'Das bisherige Passwort stimmt nicht.');
    await this.aendern(id, { passwort: neu }, sitzung);
  }
}
