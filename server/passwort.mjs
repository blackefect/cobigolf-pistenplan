// Passwörter ableiten und vergleichen. Gespeichert wird immer nur die Ableitung.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

export const MINDESTLAENGE = 8;
const HOECHSTLAENGE = 1024;
const { N, r, p } = { N: 32768, r: 8, p: 1 };
const ableiten = promisify(scrypt);
const leite = (passwort, salz, n = N, block = r, parallel = p) =>
  ableiten(glaette(passwort), salz, 64, { N: n, r: block, p: parallel, maxmem: 256 * n * block });

/** Umlaute vom Mac und Leerzeichen am Rand dürfen nicht stören. */
export const glaette = (passwort) => passwort.trim().normalize('NFC');
export const laenge = (passwort) => [...glaette(passwort)].length;
export const istBrauchbar = (passwort) =>
  typeof passwort === 'string' && passwort.length <= HOECHSTLAENGE && laenge(passwort) >= MINDESTLAENGE;

export async function verschluessele(passwort) {
  const salz = randomBytes(16);
  return ['scrypt', N, r, p, salz.toString('base64'), (await leite(passwort, salz)).toString('base64')].join('$');
}

export async function stimmt(passwort, gespeichert) {
  if (typeof passwort !== 'string' || !passwort || passwort.length > HOECHSTLAENGE) return false;
  const [art, n, block, parallel, salz, soll] = gespeichert.split('$');
  if (art !== 'scrypt') return false;
  return timingSafeEqual(
    await leite(passwort, Buffer.from(salz, 'base64'), Number(n), Number(block), Number(parallel)),
    Buffer.from(soll, 'base64'),
  );
}
