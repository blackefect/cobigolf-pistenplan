// Anmelden, Sitzungen, Bremse gegen das Erraten von Passwörtern.
import { createHash, randomBytes } from 'node:crypto';
import { Abgelehnt } from './fehler.mjs';
import { stimmt, verschluessele } from './passwort.mjs';

const KEKS = 'pistenplan_sitzung';
const KEKS_MUSTER = new RegExp(`(?:^|;\\s*)${KEKS}=([A-Za-z0-9_-]{43})(?:;|$)`);
const RUHEZEIT = 12 * 3600e3; // so lange bleibt man ohne Zugriff angemeldet
const FREIE_VERSUCHE = 5;
const abdruck = (s) => createHash('sha256').update(s).digest('hex');

export class Anmeldung {
  constructor(db, benutzer, { proxy }) {
    this.benutzer = benutzer;
    this.proxy = proxy;
    this.fehlversuche = new Map(); // Adresse -> { zahl, bis, zuletzt }
    this.laufend = 0;
    this.finde = db.prepare(
      'SELECT s.abdruck, s.zuletzt, b.id, b.name, b.rolle FROM sitzungen s JOIN benutzer b ON b.id = s.benutzer_id WHERE s.abdruck = ? AND b.aktiv = 1',
    );
    this.neu = db.prepare('INSERT INTO sitzungen (abdruck, benutzer_id, zuletzt) VALUES (?, ?, ?)');
    this.beruehre = db.prepare('UPDATE sitzungen SET zuletzt = ? WHERE abdruck = ?');
    this.weg = db.prepare('DELETE FROM sitzungen WHERE abdruck = ?');
    this.alteWeg = db.prepare('DELETE FROM sitzungen WHERE zuletzt < ?');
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

  /** Wer fragt da? Liefert { id, name, rolle, abdruck } oder null. */
  wer(req) {
    const schluessel = KEKS_MUSTER.exec(req.headers.cookie ?? '')?.[1];
    if (!schluessel) return null;
    const s = this.finde.get(abdruck(schluessel));
    if (!s) return null;
    const ruhe = Date.now() - s.zuletzt;
    if (ruhe > RUHEZEIT) {
      this.weg.run(s.abdruck);
      return null;
    }
    if (ruhe > 60e3) this.beruehre.run(Date.now(), s.abdruck); // höchstens einmal je Minute schreiben
    return s;
  }

  verlange(req, rolle) {
    const wer = this.wer(req);
    if (!wer) throw new Abgelehnt(401, 'Bitte melde dich an.');
    if (rolle === 'admin' && wer.rolle !== 'admin') throw new Abgelehnt(403, 'Das dürfen nur Admins.');
    return wer;
  }

  /** Liefert { wer, keks } oder wirft. */
  async anmelden(req, name, passwort) {
    if (this.benutzer.sperre) throw new Abgelehnt(503, 'Auf dem Server ist noch kein gültiges Passwort eingerichtet.');
    const adresse = this.adresse(req);
    const wartezeit = this.wartezeit(adresse) || (this.laufend >= 8 ? 5 : 0);
    if (wartezeit) throw new Abgelehnt(429, 'Zu viele Versuche.', { warten: wartezeit });

    const b = this.benutzer.findeZumAnmelden(name);
    if (!(await this.pruefe(passwort, b))) {
      this.merkeFehlversuch(adresse);
      throw new Abgelehnt(401, 'Name oder Passwort stimmt nicht.', { warten: this.wartezeit(adresse) });
    }
    this.fehlversuche.delete(adresse);
    this.abmelden(req);
    const schluessel = randomBytes(32).toString('base64url');
    this.neu.run(abdruck(schluessel), b.id, Date.now());
    this.benutzer.merkeAnmeldung(b.id);
    return { wer: { name: b.name, rolle: b.rolle }, keks: this.keks(req, schluessel) };
  }

  /** Rechnet auch bei unbekannten Namen gleich lange, damit sich Namen nicht erraten lassen. */
  async pruefe(passwort, b) {
    this.laufend++;
    try {
      this.ersatz ??= await verschluessele(randomBytes(16).toString('hex'));
      return (await stimmt(passwort, b?.passwort ?? this.ersatz)) && !!b;
    } finally {
      this.laufend--;
    }
  }

  abmelden(req) {
    const wer = this.wer(req);
    if (wer) this.weg.run(wer.abdruck);
    return this.keks(req, '', '; Max-Age=0');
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
    this.alteWeg.run(Date.now() - RUHEZEIT);
    for (const [adresse, v] of this.fehlversuche) if (Date.now() - v.zuletzt > 3600e3) this.fehlversuche.delete(adresse);
  }
}
