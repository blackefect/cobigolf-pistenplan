// Öffnet die SQLite-Datenbank und bringt ihren Aufbau auf den neuesten Stand.
import { chmodSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

/** Jeder Eintrag hebt die Datenbank um eine Version an. Bestehende Einträge nie ändern, nur neue anhängen. */
const AUFBAU = [
  `
  CREATE TABLE benutzer (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    name             TEXT NOT NULL,
    schluessel       TEXT NOT NULL UNIQUE,              -- Name in Kleinbuchstaben, damit "Anna" und "anna" gleich sind
    passwort         TEXT NOT NULL,                     -- nur die scrypt-Ableitung, nie das Passwort selbst
    rolle            TEXT NOT NULL CHECK (rolle IN ('admin', 'bearbeiter')),
    aktiv            INTEGER NOT NULL DEFAULT 1 CHECK (aktiv IN (0, 1)),
    erstellt         TEXT NOT NULL,
    letzte_anmeldung TEXT
  );
  CREATE TABLE sitzungen (
    abdruck     TEXT PRIMARY KEY,                       -- SHA-256 des Schlüssels aus dem Browser
    benutzer_id INTEGER NOT NULL REFERENCES benutzer (id) ON DELETE CASCADE,
    zuletzt     INTEGER NOT NULL
  );
  CREATE TABLE fassungen (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    rev         TEXT NOT NULL UNIQUE,
    gespeichert TEXT NOT NULL,
    benutzer    TEXT NOT NULL,                          -- Name zum Zeitpunkt des Speicherns
    notiz       TEXT NOT NULL DEFAULT '',
    daten       TEXT NOT NULL CHECK (json_valid(daten)) -- alle Bahnen, Läufe, Bälle und Texte
  );
  CREATE TABLE angaben (
    name TEXT PRIMARY KEY,
    wert TEXT NOT NULL CHECK (json_valid(wert))
  );
  `,
];

const KEINE_DATENBANK = new Set([11, 26]); // SQLITE_CORRUPT und SQLITE_NOTADB

export class ZuNeu extends Error {}

export function oeffneDatenbank(datei) {
  const db = new DatabaseSync(datei);
  try {
    // Ohne WAL bleibt die Datenbank eine einzige Datei, die sich einfach sichern lässt.
    db.exec(
      'PRAGMA journal_mode = DELETE; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA temp_store = MEMORY;',
    );
    const { quick_check: zustand } = db.prepare('PRAGMA quick_check').get();
    if (zustand !== 'ok') throw new Error(zustand);
  } catch (e) {
    db.close();
    if (KEINE_DATENBANK.has(e.errcode) || !e.errcode) throw new Error(`Die Datenbank ${datei} ist beschädigt: ${e.message}`);
    throw e;
  }
  if (datei !== ':memory:') chmodSync(datei, 0o600);

  const { user_version: version } = db.prepare('PRAGMA user_version').get();
  if (version > AUFBAU.length)
    throw new ZuNeu('Die Datenbank stammt von einer neueren Fassung des Pistenplans. Bitte das Projekt aktualisieren.');
  for (let v = version; v < AUFBAU.length; v++) {
    transaktion(db, () => {
      db.exec(AUFBAU[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
    });
  }
  return db;
}

/** Führt alles aus oder nichts. */
export function transaktion(db, arbeit) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const ergebnis = arbeit();
    db.exec('COMMIT');
    return ergebnis;
  } catch (e) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Bei voller Platte hat SQLite schon selbst zurückgerollt.
    }
    throw e;
  }
}

/** Einzelne benannte Angaben wie die Fußzeile. */
export class Angaben {
  constructor(db) {
    this.lesen = db.prepare('SELECT wert FROM angaben WHERE name = ?');
    this.setzen = db.prepare('INSERT INTO angaben (name, wert) VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET wert = excluded.wert');
  }

  hole(name, sonst = null) {
    const zeile = this.lesen.get(name);
    return zeile ? JSON.parse(zeile.wert) : sonst;
  }

  setze(name, wert) {
    this.setzen.run(name, JSON.stringify(wert));
  }
}
