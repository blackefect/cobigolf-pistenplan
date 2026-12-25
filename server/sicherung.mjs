// Kopien der Datenbank: täglich von selbst, zum Herunterladen und wieder einspielen.
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Angaben, oeffneDatenbank, transaktion, ZuNeu } from './datenbank.mjs';
import { Abgelehnt } from './fehler.mjs';
import { pruefeFusszeile } from './fusszeile.mjs';
import { pruefePlan } from './plan.mjs';

const TAGE = 14;
const VORHER = 5;
const TABELLEN = ['benutzer', 'fassungen', 'angaben'];

/** Wirft, wenn die Datei keine brauchbare Sicherung ist. Bringt eine ältere auf den heutigen Aufbau. */
function pruefeInhalt(datei) {
  const db = oeffneDatenbank(datei);
  try {
    const { zahl } = db.prepare("SELECT count(*) AS zahl FROM benutzer WHERE rolle = 'admin' AND aktiv = 1").get();
    if (!zahl) throw new Error('kein Admin');
    pruefePlan(JSON.parse(db.prepare('SELECT daten FROM fassungen ORDER BY id DESC LIMIT 1').get().daten));
    const fuss = new Angaben(db).hole('fusszeile');
    if (fuss) pruefeFusszeile(fuss);
  } finally {
    db.close();
  }
}

export class Sicherung {
  constructor(db, ordner, sag) {
    this.db = db;
    this.kopiere = db.prepare('VACUUM INTO ?');
    this.ordner = path.join(ordner, 'sicherungen');
    this.sag = sag;
  }

  kopie(name) {
    mkdirSync(this.ordner, { recursive: true });
    const ziel = path.join(this.ordner, name);
    this.kopiere.run(ziel);
    chmodSync(ziel, 0o600);
    return ziel;
  }

  behalte(muster, zahl) {
    const namen = readdirSync(this.ordner).filter((n) => muster.test(n));
    for (const n of namen.sort().slice(0, -zahl)) rmSync(path.join(this.ordner, n), { force: true });
  }

  taeglich() {
    const name = `pistenplan-${new Date().toISOString().slice(0, 10)}.sqlite`;
    if (existsSync(path.join(this.ordner, name))) return;
    try {
      this.kopie(name);
      this.behalte(/^pistenplan-[\d-]+\.sqlite$/, TAGE);
    } catch (e) {
      this.sag('ACHTUNG: Die tägliche Sicherung hat nicht geklappt:', e.message);
    }
  }

  herunterladen() {
    const datei = this.kopie(`.${randomBytes(6).toString('hex')}.sqlite`);
    try {
      return readFileSync(datei);
    } finally {
      rmSync(datei, { force: true });
    }
  }

  /** Ersetzt den ganzen Inhalt der Datenbank durch den der Sicherung. Der bisherige bleibt als "vorher-…" liegen. */
  einspielen(inhalt) {
    mkdirSync(this.ordner, { recursive: true });
    const probe = path.join(this.ordner, `.${randomBytes(6).toString('hex')}.sqlite`);
    try {
      writeFileSync(probe, inhalt, { mode: 0o600 });
      try {
        pruefeInhalt(probe);
      } catch (e) {
        if (e.code === 'ENOSPC') throw e;
        throw new Abgelehnt(
          400,
          e instanceof ZuNeu ? e.message : 'Das ist keine brauchbare Sicherung des Pistenplans. Es wurde nichts geändert.',
        );
      }
      this.kopie(`vorher-${new Date().toISOString().replace(/[:.]/g, '-')}.sqlite`);
      this.behalte(/^vorher-.*\.sqlite$/, VORHER);
      this.db.prepare('ATTACH ? AS quelle').run(probe);
      try {
        transaktion(this.db, () => {
          this.db.exec('DELETE FROM main.sitzungen');
          for (const t of TABELLEN) this.db.exec(`DELETE FROM main.${t}; INSERT INTO main.${t} SELECT * FROM quelle.${t};`);
        });
      } finally {
        this.db.exec('DETACH quelle');
      }
    } finally {
      for (const endung of ['', '-journal', '-wal', '-shm']) rmSync(probe + endung, { force: true });
    }
  }
}
