// Liest alle Einstellungen aus der Umgebung. Die Werte kommen aus der Datei .env.
import path from 'node:path';

export const MINDESTLAENGE = 8;
const TUER_STANDARD = 'bearbeiten';
const RESERVIERT = ['api', 'gesund'];

/** Passwörter immer gleich behandeln: Umlaute vom Mac und Leerzeichen am Rand dürfen nicht stören. */
export const glaette = (passwort) => passwort.trim().normalize('NFC');

export function liesEinstellungen(umgebung = process.env) {
  const hinweise = [];

  const passwort = glaette(umgebung.PISTENPLAN_PASSWORT ?? '');
  const zeichen = [...passwort].length;
  let sperre = '';
  if (!zeichen) sperre = 'fehlt';
  else if (zeichen < MINDESTLAENGE) sperre = 'kurz';

  if (sperre === 'fehlt') hinweise.push('ACHTUNG: PISTENPLAN_PASSWORT ist leer. Bearbeiten ist gesperrt.');
  if (sperre === 'kurz')
    hinweise.push(`ACHTUNG: Das Passwort hat nur ${zeichen} Zeichen, nötig sind ${MINDESTLAENGE}. Bearbeiten ist gesperrt.`);
  if (!sperre) hinweise.push(`Passwort geladen (${zeichen} Zeichen).`);

  let tuer = (umgebung.PISTENPLAN_BEARBEITEN ?? '').trim().replace(/^\/+|\/+$/g, '') || TUER_STANDARD;
  if (!/^[A-Za-z0-9_-]{3,80}$/.test(tuer) || RESERVIERT.includes(tuer.toLowerCase())) {
    hinweise.push(
      `ACHTUNG: PISTENPLAN_BEARBEITEN="${tuer}" geht nicht. Erlaubt sind 3 bis 80 Zeichen: Buchstaben ohne Umlaute, Ziffern, - und _.`,
    );
    tuer = TUER_STANDARD;
  }

  return {
    port: Number(umgebung.PORT) || 8080,
    daten: path.resolve(umgebung.PISTENPLAN_DATEN || '/daten'),
    proxy: /^(1|ja|true)$/i.test((umgebung.PISTENPLAN_PROXY ?? '').trim()),
    passwort: sperre ? '' : passwort,
    sperre,
    tuer,
    hinweise,
  };
}

export const sag = (...teile) => console.log(new Date().toISOString(), ...teile);
