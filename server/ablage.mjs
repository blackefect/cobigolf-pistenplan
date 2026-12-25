// Der Pistenplan in der Datenbank: Jedes Speichern legt eine neue Fassung an, die neueste gilt.
import { randomBytes } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, renameSync } from 'node:fs';
import path from 'node:path';
import { transaktion } from './datenbank.mjs';
import { Abgelehnt } from './fehler.mjs';
import { pruefePlan } from './plan.mjs';

const BEHALTEN = 200;
const neueRev = () => `s${Date.now().toString(36)}${randomBytes(4).toString('hex')}`;

export class Ablage {
  constructor(db, vorlage, sag) {
    this.db = db;
    this.vorlage = vorlage;
    this.sag = sag;
    this.plan = null; // die geltende Fassung: { rev, gespeichert, ...Plandaten }
    this.neueste = db.prepare('SELECT rev, gespeichert, daten FROM fassungen ORDER BY id DESC LIMIT 1');
    this.eine = db.prepare('SELECT id, gespeichert, daten FROM fassungen WHERE id = ?');
    this.uebersicht = db.prepare('SELECT id, gespeichert, benutzer, notiz FROM fassungen ORDER BY id DESC LIMIT 200');
    this.neu = db.prepare('INSERT INTO fassungen (rev, gespeichert, benutzer, notiz, daten) VALUES (?, ?, ?, ?, ?)');
    this.kuerze = db.prepare('DELETE FROM fassungen WHERE id <= (SELECT max(id) FROM fassungen) - ?');
  }

  /** @param {string} ordner Datenordner, in dem noch JSON-Dateien einer früheren Fassung liegen können */
  laden(ordner) {
    let zeile = this.neueste.get();
    if (!zeile) {
      transaktion(this.db, () => {
        const { rev, ...daten } = this.vorlage;
        this.neu.run(rev || neueRev(), '', 'Pistenplan', 'mitgelieferter Ausgangsstand', JSON.stringify(pruefePlan(daten)));
        this.uebernimmDateien(ordner);
      });
      zeile = this.neueste.get();
      this.raeumeDateienWeg(ordner);
    }
    this.plan = { rev: zeile.rev, gespeichert: zeile.gespeichert, ...pruefePlan(JSON.parse(zeile.daten)) };
  }

  /** Übernimmt pistenplan.json und die Sicherungen aus der Zeit vor der Datenbank. */
  uebernimmDateien(ordner) {
    const alte = path.join(ordner, 'sicherungen');
    const namen = existsSync(alte)
      ? readdirSync(alte)
          .filter((n) => /^pistenplan-.*\.json$/.test(n))
          .sort()
      : [];
    const dateien = [...namen.map((n) => path.join(alte, n)), path.join(ordner, 'pistenplan.json')].filter((d) => existsSync(d));
    const vergeben = new Set([this.vorlage.rev]);
    let zahl = 0;
    for (const datei of dateien) {
      try {
        const roh = JSON.parse(readFileSync(datei, 'utf8'));
        if (!roh.gespeichert) continue; // das war nur der Ausgangsstand
        const daten = JSON.stringify(pruefePlan(roh));
        // Die Kennung bleibt erhalten, damit eine noch offene Seite weiter speichern kann.
        const rev = typeof roh.rev === 'string' && roh.rev.length <= 80 && !vergeben.has(roh.rev) ? roh.rev : neueRev();
        this.neu.run(rev, String(roh.gespeichert).slice(0, 40), 'frühere Version', 'übernommen', daten);
        vergeben.add(rev);
        zahl++;
      } catch (e) {
        this.sag(`ACHTUNG: ${path.basename(datei)} ließ sich nicht übernehmen: ${e.message}`);
      }
    }
    if (zahl) this.sag(`${zahl} bisherige Fassungen in die Datenbank übernommen.`);
  }

  raeumeDateienWeg(ordner) {
    for (const [von, nach] of [
      ['pistenplan.json', 'alt-pistenplan.json'],
      ['sicherungen', 'alt-sicherungen'],
    ])
      if (existsSync(path.join(ordner, von)) && !existsSync(path.join(ordner, nach)))
        renameSync(path.join(ordner, von), path.join(ordner, nach));
  }

  /** Speichert nur, wenn die Änderung auf der geltenden Fassung beruht. */
  speichern(basis, daten, benutzer, notiz = '') {
    const neu = pruefePlan(daten);
    const { rev, gespeichert } = this.plan;
    if (basis !== rev) throw new Abgelehnt(409, 'Inzwischen wurde anderswo gespeichert.', { rev, gespeichert });
    const plan = { rev: neueRev(), gespeichert: new Date().toISOString(), ...neu };
    transaktion(this.db, () => {
      this.neu.run(plan.rev, plan.gespeichert, benutzer, notiz, JSON.stringify(neu));
      this.kuerze.run(BEHALTEN);
    });
    this.plan = plan;
    return { rev: plan.rev, gespeichert: plan.gespeichert };
  }

  liste() {
    return this.uebersicht.all().map((f, i) => ({ ...f, aktuell: i === 0 }));
  }

  /** Die alte Fassung wird als neue gespeichert, so geht auch dabei nichts verloren. */
  zurueckholen(id, benutzer) {
    const f = this.eine.get(Number(id));
    if (!f) throw new Abgelehnt(404, 'Diese Fassung gibt es nicht mehr.');
    return this.speichern(
      this.plan.rev,
      JSON.parse(f.daten),
      benutzer,
      f.gespeichert ? `zurückgeholt vom ${f.gespeichert}` : 'zurückgeholt: Ausgangsstand',
    );
  }
}
