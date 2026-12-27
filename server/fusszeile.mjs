// Copyright-Text, Links und weitere Angaben zu den Kartendaten am Seitenende.
import { Abgelehnt } from './fehler.mjs';

function pruefeAdresse(adresse) {
  const sauber = typeof adresse === 'string' ? adresse.trim() : '';
  const url = URL.canParse(sauber) ? new URL(sauber) : null;
  if (!url || !['https:', 'http:', 'mailto:'].includes(url.protocol) || sauber.length > 1000)
    throw new Abgelehnt(400, 'Jede Adresse muss mit https://, http:// oder mailto: beginnen.');
  return sauber;
}

export function pruefeFusszeile(d) {
  if (typeof d?.text !== 'string' || d.text.length > 5000) throw new Abgelehnt(400, 'Der Text ist ungültig oder zu lang.');
  const zusatz = d.zusatz ?? ''; // fehlt bei Daten bis Version 1.7
  if (typeof zusatz !== 'string' || zusatz.length > 5000) throw new Abgelehnt(400, 'Die weiteren Angaben sind ungültig oder zu lang.');
  if (!Array.isArray(d.links) || d.links.length > 10) throw new Abgelehnt(400, 'Es sind höchstens 10 Links möglich.');
  const links = d.links.map((l) => {
    const name = typeof l?.name === 'string' ? l.name.trim() : '';
    if (!name || name.length > 80) throw new Abgelehnt(400, 'Jeder Link braucht eine Beschriftung mit höchstens 80 Zeichen.');
    return { name, adresse: pruefeAdresse(l.adresse) };
  });
  return { text: d.text.trim(), links, zusatz: zusatz.trim() };
}
