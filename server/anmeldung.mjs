// Passwort prüfen, Sitzungen verwalten, Raten ausbremsen.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Abgelehnt } from './fehler.mjs';
import { glaette } from './einstellungen.mjs';

const KEKS = 'pistenplan_sitzung';
const KEKS_MUSTER = new RegExp(`(?:^|;\\s*)${KEKS}=([A-Za-z0-9_-]{43})(?:;|$)`);
const RUHEZEIT = 12 * 3600e3; // so lange bleibt man ohne Zugriff angemeldet
const FREIE_VERSUCHE = 5;
const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

const ableiten = promisify(scrypt);
const abdruck = (s) => createHash('sha256').update(s).digest('hex');

export class Anmeldung {
  constructor({ passwort, proxy }) {
    this.passwort = passwort;
    this.proxy = proxy;
    this.sitzungen = new Map(); // Abdruck des Schlüssels -> letzter Zugriff
    this.fehlversuche = new Map(); // Adresse -> { zahl, bis, zuletzt }
    this.laufend = 0;
  }

  async bereit() {
    if (!this.passwort) return;
    this.salz = randomBytes(16);
    this.soll = await ableiten(this.passwort, this.salz, 64, SCRYPT);
    this.passwort = '';
  }

  /** Adresse des Besuchers. Der Angabe im Kopf ist nur hinter dem eigenen Proxy zu trauen. */
  adresse(req) {
    const kopf = this.proxy
      ? String(req.headers['x-forwarded-for'] ?? '')
          .split(',')
          .pop()
          .trim()
      : '';
    return kopf || req.socket.remoteAddress || '?';
  }

  sitzung(req) {
    const schluessel = KEKS_MUSTER.exec(req.headers.cookie ?? '')?.[1];
    if (!schluessel) return null;
    const id = abdruck(schluessel);
    const zuletzt = this.sitzungen.get(id);
    if (zuletzt === undefined) return null;
    if (Date.now() - zuletzt > RUHEZEIT) {
      this.sitzungen.delete(id);
      return null;
    }
    this.sitzungen.set(id, Date.now());
    return id;
  }

  verlangeSitzung(req) {
    if (!this.sitzung(req)) throw new Abgelehnt(401, 'Bitte melde dich an.');
  }

  /** Liefert den Keks der neuen Sitzung oder wirft. */
  async anmelden(req, eingabe) {
    if (!this.soll) throw new Abgelehnt(503, 'Auf dem Server ist kein gültiges Passwort eingerichtet.');
    const adresse = this.adresse(req);
    const wartezeit = this.wartezeit(adresse) || (this.laufend >= 8 ? 5 : 0);
    if (wartezeit) throw new Abgelehnt(429, 'Zu viele Versuche.', { warten: wartezeit });

    if (!(await this.stimmt(eingabe))) {
      this.merkeFehlversuch(adresse);
      throw new Abgelehnt(401, 'Das Passwort stimmt nicht.', { warten: this.wartezeit(adresse) });
    }
    this.fehlversuche.delete(adresse);
    this.abmelden(req);
    const schluessel = randomBytes(32).toString('base64url');
    this.sitzungen.set(abdruck(schluessel), Date.now());
    return this.keks(req, schluessel);
  }

  abmelden(req) {
    const id = this.sitzung(req);
    if (id) this.sitzungen.delete(id);
    return this.keks(req, '', '; Max-Age=0');
  }

  async stimmt(eingabe) {
    if (typeof eingabe !== 'string' || !eingabe || eingabe.length > 1024) return false;
    this.laufend++;
    try {
      return timingSafeEqual(await ableiten(glaette(eingabe), this.salz, 64, SCRYPT), this.soll);
    } finally {
      this.laufend--;
    }
  }

  keks(req, wert, mehr = '') {
    const https = this.proxy && /^https\b/i.test(req.headers['x-forwarded-proto'] ?? '');
    return `${KEKS}=${wert}; Path=/; HttpOnly; SameSite=Strict${https ? '; Secure' : ''}${mehr}`;
  }

  /** Sekunden bis zum nächsten erlaubten Versuch, sonst 0. */
  wartezeit(adresse) {
    const rest = (this.fehlversuche.get(adresse)?.bis ?? 0) - Date.now();
    return rest > 0 ? Math.ceil(rest / 1000) : 0;
  }

  merkeFehlversuch(adresse) {
    const v = this.fehlversuche.get(adresse) ?? { zahl: 0, bis: 0 };
    v.zahl++;
    v.zuletzt = Date.now();
    if (v.zahl >= FREIE_VERSUCHE) v.bis = Date.now() + Math.min(300, 15 * 2 ** (v.zahl - FREIE_VERSUCHE)) * 1000;
    this.fehlversuche.set(adresse, v);
    if (this.fehlversuche.size > 10_000) this.fehlversuche.delete(this.fehlversuche.keys().next().value);
  }

  aufraeumen() {
    const jetzt = Date.now();
    for (const [id, zuletzt] of this.sitzungen) if (jetzt - zuletzt > RUHEZEIT) this.sitzungen.delete(id);
    for (const [adresse, v] of this.fehlversuche) if (jetzt - v.zuletzt > 3600e3) this.fehlversuche.delete(adresse);
  }
}
