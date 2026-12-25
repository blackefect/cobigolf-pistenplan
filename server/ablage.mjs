// Speichert den Plan als JSON-Datei und hebt vor jedem Speichern die alte Fassung auf.
import { randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { Abgelehnt } from './fehler.mjs';
import { pruefePlan } from './plan.mjs';

const BEHALTEN = 200;
const neueRev = () => `s${Date.now().toString(36)}${randomBytes(4).toString('hex')}`;
const kurzerText = (v) => (typeof v === 'string' && v.length <= 80 ? v : '');

/** Erst daneben schreiben, dann umbenennen: So bleibt nie eine halbe Datei zurück. */
async function schreibe(ziel, inhalt) {
  const daneben = `${ziel}.${randomBytes(4).toString('hex')}.neu`;
  try {
    const datei = await fs.open(daneben, 'w', 0o640);
    try {
      await datei.writeFile(inhalt);
      await datei.sync();
    } finally {
      await datei.close();
    }
    await fs.rename(daneben, ziel);
  } catch (e) {
    await fs.rm(daneben, { force: true }).catch(() => {});
    throw e;
  }
}

export class Ablage {
  /** @param {string} ordner Datenordner @param {object} vorlage mitgelieferter Ausgangsstand @param {Function} sag Protokoll */
  constructor(ordner, vorlage, sag) {
    this.ordner = ordner;
    this.datei = path.join(ordner, 'pistenplan.json');
    this.alte = path.join(ordner, 'sicherungen');
    this.vorlage = vorlage;
    this.sag = sag;
    this.plan = null; // { rev, gespeichert, ...Plandaten }
    this.reihe = Promise.resolve();
  }

  async pruefeOrdner() {
    const probe = path.join(this.ordner, '.probe');
    try {
      await fs.mkdir(this.ordner, { recursive: true });
      await fs.writeFile(probe, '');
      await fs.rm(probe);
      return true;
    } catch (e) {
      this.sag(
        `ACHTUNG: In ${this.ordner} kann nicht geschrieben werden (${e.code}). Speichern geht so nicht. Der Ordner muss dem Benutzer ${process.getuid?.()} gehören.`,
      );
      return false;
    }
  }

  async lies(datei) {
    const roh = JSON.parse(await fs.readFile(datei, 'utf8'));
    return { rev: kurzerText(roh.rev) || neueRev(), gespeichert: kurzerText(roh.gespeichert), ...pruefePlan(roh) };
  }

  async laden() {
    try {
      this.plan = await this.lies(this.datei);
      this.sag(`Plan geladen, gespeichert ${this.plan.gespeichert || 'ohne Zeitangabe'}.`);
      return;
    } catch (e) {
      if (e.code !== 'ENOENT') {
        this.sag('ACHTUNG: pistenplan.json ist nicht lesbar:', e.message);
        if (await this.ausSicherung()) return;
      }
    }
    const { rev, ...daten } = this.vorlage;
    this.plan = { rev: rev || neueRev(), gespeichert: '', ...pruefePlan(daten) };
    this.sag('Noch keine eigenen Daten, es gilt der mitgelieferte Stand.');
  }

  async ausSicherung() {
    const defekt = path.join(this.ordner, `pistenplan.defekt-${Date.now()}.json`);
    await fs.rename(this.datei, defekt).then(
      () => this.sag('Die defekte Datei liegt jetzt als', path.basename(defekt)),
      () => {},
    );
    for (const name of (await this.sicherungen()).reverse()) {
      try {
        this.plan = await this.lies(path.join(this.alte, name));
        this.sag('Wiederhergestellt aus der Sicherung', name);
        return true;
      } catch {
        // auch diese ist unbrauchbar, die nächste versuchen
      }
    }
    return false;
  }

  async sicherungen() {
    const namen = await fs.readdir(this.alte).catch(() => []);
    return namen.filter((n) => /^pistenplan-.*\.json$/.test(n)).sort();
  }

  async sichereAlte() {
    await fs.mkdir(this.alte, { recursive: true });
    const zeit = new Date().toISOString().replace(/[:.]/g, '-');
    await schreibe(path.join(this.alte, `pistenplan-${zeit}.json`), JSON.stringify(this.plan, null, 1));
    const namen = await this.sicherungen();
    for (const n of namen.slice(0, Math.max(0, namen.length - BEHALTEN))) await fs.rm(path.join(this.alte, n), { force: true });
  }

  /** Speichert nur, wenn die Änderung auf der aktuellen Fassung beruht. Läuft immer nacheinander. */
  speichern(basis, daten) {
    const neu = pruefePlan(daten);
    const auftrag = this.reihe.then(async () => {
      const { rev, gespeichert } = this.plan;
      if (basis !== rev) throw new Abgelehnt(409, 'Inzwischen wurde anderswo gespeichert.', { rev, gespeichert });
      const plan = { rev: neueRev(), gespeichert: new Date().toISOString(), ...neu };
      await this.sichereAlte();
      await schreibe(this.datei, JSON.stringify(plan, null, 1));
      this.plan = plan;
      return { rev: plan.rev, gespeichert: plan.gespeichert };
    });
    this.reihe = auftrag.catch(() => {});
    return auftrag;
  }

  /** Wartet, bis ein laufendes Speichern fertig ist. */
  ruhe() {
    return this.reihe;
  }
}
