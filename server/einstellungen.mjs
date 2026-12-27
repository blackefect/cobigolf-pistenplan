// Liest die Einstellungen aus der Umgebung. Die Werte kommen aus der Datei .env oder aus Portainer.
import path from 'node:path';

export function liesEinstellungen(umgebung = process.env) {
  return {
    port: Number(umgebung.PORT) || 8080,
    daten: path.resolve(umgebung.PISTENPLAN_DATEN || '/daten'),
    proxy: /^(1|ja|true)$/i.test((umgebung.PISTENPLAN_PROXY ?? '').trim()),
    startpasswort: umgebung.PISTENPLAN_PASSWORT ?? '',
  };
}

export const sag = (...teile) => console.log(new Date().toISOString(), ...teile);
