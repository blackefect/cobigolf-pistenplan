// Kleine Helfer für Anfragen und Antworten.
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { Abgelehnt } from './fehler.mjs';

const zip = promisify(gzip);
const nimmt = (req, art) => new RegExp(`\\b${art}\\b`).test(req.headers['accept-encoding'] ?? '');

export const SCHUTZ = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; " +
    "connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'self'",
};

export async function sende(req, res, code, typ, inhalt, kopf = {}) {
  let daten = Buffer.from(inhalt);
  const alle = { ...SCHUTZ, 'Content-Type': `${typ}; charset=utf-8`, 'Cache-Control': 'no-store', Vary: 'Accept-Encoding', ...kopf };
  if (daten.length > 1200 && nimmt(req, 'gzip')) {
    daten = await zip(daten);
    alle['Content-Encoding'] = 'gzip';
  }
  alle['Content-Length'] = daten.length;
  res.writeHead(code, alle);
  res.end(req.method === 'HEAD' ? undefined : daten);
}

export const sendeJson = (req, res, code, daten, kopf) => sende(req, res, code, 'application/json', JSON.stringify(daten), kopf);

export function sendeTeil(req, res, teil) {
  const art = nimmt(req, 'br') ? 'br' : nimmt(req, 'gzip') ? 'gzip' : '';
  const daten = art ? teil[art] : teil.roh;
  res.writeHead(200, {
    ...SCHUTZ,
    'Content-Type': teil.typ,
    'Content-Length': daten.length,
    'Cache-Control': 'public, max-age=31536000, immutable',
    Vary: 'Accept-Encoding',
    ...(art && { 'Content-Encoding': art }),
  });
  res.end(req.method === 'HEAD' ? undefined : daten);
}

export function sendeDatei(res, name, typ, daten) {
  res.writeHead(200, {
    ...SCHUTZ,
    'Content-Type': typ,
    'Content-Length': daten.length,
    'Content-Disposition': `attachment; filename="${name}"`,
    'Cache-Control': 'no-store',
  });
  res.end(daten);
}

export function leite(res, ziel) {
  res.writeHead(302, { ...SCHUTZ, Location: ziel, 'Cache-Control': 'no-store', 'Content-Length': 0 });
  res.end();
}

/** Liest den Inhalt einer Anfrage. */
export async function liesRoh(req, typ, hoechstens) {
  const art = (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
  if (art !== typ) throw new Abgelehnt(415, 'Anfrage abgelehnt.');
  const teile = [];
  let laenge = 0;
  for await (const teil of req) {
    laenge += teil.length;
    if (laenge <= hoechstens) teile.push(teil); // zu viel: zu Ende lesen, aber nicht behalten
  }
  if (laenge > hoechstens) throw new Abgelehnt(413, 'Die Daten sind zu groß.');
  return Buffer.concat(teile);
}

export async function liesJson(req, hoechstens) {
  const roh = await liesRoh(req, 'application/json', hoechstens);
  try {
    return JSON.parse(roh.toString('utf8'));
  } catch {
    throw new Abgelehnt(400, 'Die Daten sind nicht lesbar.');
  }
}
