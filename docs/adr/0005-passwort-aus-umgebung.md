# ADR 0005: Startpasswort aus der Umgebung

| Angabe | Wert |
| --- | --- |
| Datum | 25. Dezember 2026 |
| Status | gültig, ersetzt eine frühere Lösung |
| Herkunft der Begründung | Auftrag, Commit `c0b3caf`, Kommentar in `server/benutzer.mjs` |

**Ausgangssituation:** Version 1.0 las das Passwort aus `passwort.txt`, eingebunden als Docker Secret. Laut Commit `c0b3caf` wirkten Änderungen erst nach einem Neustart, und Dateirechte, leere Zeilen oder Windows-Kodierung sperrten das Bearbeiten.

**Problem:** Das Passwort muss bei jedem Weg des Betriebs ankommen, auch in Portainer, und darf nach einer Änderung im Fenster nicht zurückspringen.

**Entscheidung:** `PISTENPLAN_PASSWORT` kommt als Umgebungsvariable. Übernommen wird es nur, wenn es sich seit dem letzten Start geändert hat.

**Begründung:** Laut Kommentar: So lässt sich ein vergessenes Passwort zurücksetzen, und ein im Fenster geändertes bleibt bestehen.

**Alternativen:** Die bisherige Passwortdatei verbessern. Einrichtung beim ersten Aufruf der Seite.

**Vorteile:** Funktioniert in `.env` und Portainer gleich. Das Protokoll nennt die Zahl der Zeichen und macht Tippfehler sichtbar.

**Nachteile:** Wer die Umgebung des Containers lesen darf, sieht das Passwort.

**Konsequenzen:** Die Ableitung des zuletzt übernommenen Werts steht in `angaben` unter `startpasswort`.

**Betroffene Komponenten:** `server/benutzer.mjs`, `server/einstellungen.mjs`, `docker-compose.yml`

**Spätere Änderung:** Docker Secrets ließen sich in `liesEinstellungen` zusätzlich lesen.
