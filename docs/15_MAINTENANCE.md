# Wartung und Weiterentwicklung

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Designsystem](14_DESIGN_SYSTEM.md) · weiter: [Sicherheit](16_SECURITY.md)
<!-- /nur-web -->

## Grundablauf jeder Änderung

1. Branch anlegen: `git switch -c kurze-beschreibung`
2. Nur in `server/`, `quelle/`, `pruefung/`, `docs/` oder den Dateien im Hauptordner ändern, nie in `Pistenplan.html`
3. Nach Änderungen in `quelle/`: `npm run bauen`
4. `npm run pruefen`, bei Änderungen an der Oberfläche auch `npm run pruefen:browser`
5. Betroffene Dokumentation anpassen, `npm run docs:pruefen`
6. Version in `package.json` erhöhen und Eintrag in `CHANGELOG.md` schreiben, wenn sich für Benutzer etwas ändert
7. Commit, Push, Pull Request, dann nach `main`

## Änderungsmatrix

<!-- quer -->
| Gewünschte Änderung | Betroffene Dateien | Vorgehensweise | Abhängigkeiten | Nebenwirkungen | Erforderliche Tests |
| --- | --- | --- | --- | --- | --- |
| Lauf, Ball, Text einer Bahn ändern | keine | In der Oberfläche bearbeiten | Benutzerkonto | Neue Fassung | Seite neu laden |
| Ausgangsstand für neue Installationen ändern | `quelle/ausgangsstand.json` | Datei ändern, `npm run bauen` | Aufbau wie im [Datenmodell](08_DATABASE.md#datenmodell-des-plans) | Bestehende Installationen bleiben, nur „Zurücksetzen“ nutzt den neuen Stand | `npm run pruefen` |
| Text eines Knopfs ändern | `quelle/programm.js` oder `quelle/verwaltung.js` | Text suchen und ersetzen, bauen | – | Browserprüfungen können nach dem Text suchen | `npm run pruefen:browser` |
| Farbe der Oberfläche ändern | `quelle/stil.css`, `quelle/pdf.js` | Siehe [Farben ändern](14_DESIGN_SYSTEM.md#farben-ändern) | `PF`, feste Werte | PDF und Seite können auseinanderlaufen | Sichtprüfung Seite und PDF |
| Farbe für Schläge ergänzen | `quelle/programm.js` | Eintrag in `FARBEN` | – | Mehr Schläge mit eigener Farbe möglich | Browserprüfung, PDF ansehen |
| Neue Angabe am Schlag | `quelle/programm.js`, `quelle/pdf.js`, `server/plan.mjs` | [Anleitung](#neue-angabe-am-schlag-ergänzen) | Datenmodell | Ältere Versionen werfen das Feld weg | `npm run pruefen`, Browserprüfung, PDF |
| Frist bis zur neuen Anmeldung | `server/anmeldung.mjs` | `RUHEZEIT` ändern | – | Gilt sofort für alle Sitzungen | `npm run pruefen` |
| Mehr Fassungen behalten | `server/ablage.mjs` | `BEHALTEN` und `LIMIT 200` ändern | – | Datenbank wächst um rund 16 kB je Fassung | `npm run pruefen` |
| Neue Benutzerrolle | `server/datenbank.mjs`, `server/benutzer.mjs`, `server/anmeldung.mjs`, `server/start.mjs`, `quelle/verwaltung.js` | [Anleitung](#benutzerrollen-erweitern) | `CHECK` in der Tabelle | Umbau der Tabelle nötig | Neue Tests je Endpunkt |
| Neuer Endpunkt | `server/start.mjs`, `docs/09_API.md`, `docs/api/openapi.yaml` | [Anleitung](#neuen-api-endpunkt-hinzufügen) | Rolle festlegen | – | Test mit und ohne Anmeldung |
| Neue Tabelle | `server/datenbank.mjs`, `server/sicherung.mjs` | [Anleitung](08_DATABASE.md#tabelle-erweitern-oder-neu-anlegen) | `TABELLEN` | Ältere Versionen öffnen die Datenbank nicht mehr | Umstiegstest |
| Neue Umgebungsvariable | `server/einstellungen.mjs`, `docker-compose.yml`, `.env.example`, `docs/10_CONFIGURATION.md` | Lesen, durchreichen, dokumentieren | – | – | Start mit und ohne den Wert |
| Karte oder Bahnbild ersetzen | `quelle/bilder/`, `quelle/stamm.json` | Datei ersetzen, bauen | Erlaubte SVG-Bausteine | Linien können neben der Bahn liegen | Sichtprüfung Seite und PDF |
| Aufbau des PDF | `quelle/pdf.js` | `karte` **und** `breiteBahn` ändern | Schrift, Bilder | Seitenzahl kann sich ändern | PDF mit Ausgangsstand und mit sehr langen Texten |
| Node.js im Image anheben | `Dockerfile`, `.github/workflows/`, `package.json` | Reihe ändern | `node:sqlite` | – | `npm run pruefen`, Container bauen |
| Werkzeuge der Dokumentation anheben | `package.json`, `package-lock.json` | `npm outdated`, `npm install --save-dev --save-exact PAKET@VERSION` | – | Diagramme können anders aussehen | `npm run docs:build`, PDF ansehen |

## Neue Angabe am Schlag ergänzen

Beispiel: Ein Feld `tempo` für das empfohlene Tempo.

1. **Browser prüfen lassen:** in `pruefeLauf` in `quelle/programm.js` neben `richtung` ergänzen:

   ```js
   tempo: text(l.tempo),
   ```

2. **Server prüfen lassen:** in `pruefeLauf` in `server/plan.mjs`. Alte Daten haben das Feld nicht, darum darf es fehlen:

   ```js
   verlange(l.tempo === undefined || istText(l.tempo, 20_000), `${wo}: Ein Text ist ungültig oder zu lang.`);
   // … und in der Rückgabe:
   tempo: l.tempo ?? '',
   ```

3. **Anzeigen:** in `zeichneAngaben` eine Zeile `zeile('Tempo', q.tempo)`.
4. **Bearbeiten:** im selben Formular ein `feld('Tempo', p + 'tempo', l.tempo, (v) => { l.tempo = v; })`.
5. **PDF:** in `karte()` und in `breiteBahn()` ergänzen.
6. **Testen:** speichern, neu laden, alte Fassung zurückholen, PDF ansehen, Einzeldatei laden und wieder einlesen.

Vergisst man Schritt 2, verschwindet der Wert beim Speichern ohne Meldung.

## Bestehende Funktion verändern

1. Funktion im [Funktionsverzeichnis](api/FUNKTIONSVERZEICHNIS.md) suchen und die Spalte „gerufen von“ lesen.
2. [Versteckte Abhängigkeiten](06_CODE_DOCUMENTATION.md#versteckte-abhängigkeiten) prüfen.
3. Zugehörige [fachliche Regel](07_BUSINESS_LOGIC.md#fachliche-regeln) prüfen.
4. Ändern, testen, Dokumentation anpassen.

## Funktion entfernen

Beim Entfernen der Untertitel in Version 1.7 hat sich dieses Vorgehen bewährt:

1. Anzeige, Formular und PDF entfernen.
2. `pruefe` und `pruefePlan` so ändern, dass alte Daten weiter lesbar sind und das Feld wegfällt.
3. Leeres Feld im Speicherformat lassen, damit ältere Versionen die Daten noch öffnen.
4. Test schreiben, der mit alten Daten startet.
5. Umstieg in der README und im Changelog erklären.

## Neuen API-Endpunkt hinzufügen

1. In `server/start.mjs` eine Zeile in `wege` ergänzen:

   ```js
   ['GET', /^\/api\/beispiel$/, 'bearbeiter', (req, res, wer) => gut(req, res, { hallo: wer.name })],
   ```

2. Rolle bewusst wählen: `alle` ist öffentlich, `bearbeiter` jedes Konto, `admin` nur Admins.
3. Eingaben mit `liesJson(req, GRENZE)` lesen und selbst prüfen. Bei Fehlern `Abgelehnt` werfen.
4. In `pruefung/server.test.mjs` den Endpunkt in die Listen der Tests „ohne Anmeldung geht nichts außer Ansehen“ und „Bearbeiter dürfen den Plan ändern, aber nichts verwalten“ aufnehmen.
5. In `docs/09_API.md` und `docs/api/openapi.yaml` beschreiben. `npm run docs:pruefen` meldet, wenn etwas fehlt.

## Neuen Bereich im Admin-Fenster anlegen

1. In `quelle/verwaltung.js` eine Funktion `bereichBeispiel({ flaeche, ruf, sag })` schreiben. Vorbild: `bereichKonto`.
2. In der Liste `bereiche` in `verwaltung` eintragen, nur für Admins im Block `admin`.
3. Den Endpunkt dazu anlegen und dort die Rolle prüfen. Die Oberfläche allein schützt nicht.

## Formular erweitern

Formulare der Bahnseite nutzen `feld()`. Es braucht einen **eindeutigen** Schlüssel, weil daran Fokus und Rückgängig hängen. Formulare in Fenstern nutzen `eingabefeld()` und senden erst beim Absenden.

## Benutzerrollen erweitern

SQLite kann eine `CHECK`-Bedingung nicht ändern. Die Tabelle `benutzer` muss in einem neuen Eintrag von `AUFBAU` neu angelegt, befüllt und umbenannt werden. Danach:

- `ROLLEN` in `server/benutzer.mjs` und in `quelle/verwaltung.js`
- `verlange` in `server/anmeldung.mjs`: bisher ist nur `admin` mehr als angemeldet
- jede Zeile in `wege` in `server/start.mjs` durchgehen
- Text in `bereichBenutzer`, der die Rollen erklärt

## Externen Dienst anbinden oder austauschen

Bisher ruft der Server nichts im Internet auf, und die Seite darf es nicht: Die Regel `connect-src 'self'` in `server/antworten.mjs` verbietet es. Ein Dienst gehört deshalb auf den Server, sein Schlüssel in eine Umgebungsvariable. Vorher prüfen, ob das Ziel „ohne fremde Dienste“ aufgegeben werden soll, und die Entscheidung als [ADR](20_ARCHITECTURE_DECISIONS.md) festhalten.

## Abhängigkeiten aktualisieren

| Was | Wie | Wie oft |
| --- | --- | --- |
| Node.js im Image | Neue Stände der Reihe 24 kommen bei jedem Bau von selbst (`--pull`) | Bei Sicherheitsmeldungen einen Lauf in „Actions“ von Hand starten |
| Reihe von Node.js | `node:24-alpine` in `Dockerfile` und `pruefen.yml` ersetzen | Wenn die Reihe ausläuft |
| GitHub Actions | `@v5` in den Abläufen anheben | Jährlich oder bei Hinweisen im Protokoll |
| Werkzeuge der Dokumentation | siehe Änderungsmatrix | Halbjährlich |

## Regelmäßige Aufgaben

| Rhythmus | Aufgabe |
| --- | --- |
| Monatlich | Sicherung herunterladen und an einem zweiten Ort ablegen |
| Monatlich | Update einspielen, Protokoll ansehen |
| Vierteljährlich | Sicherung probeweise in einem Teststand einspielen |
| Vierteljährlich | Benutzerliste durchsehen, alte Konten sperren |
| Vierteljährlich | Spiegel des Repositories ablegen |
| Bei jeder Änderung | Dokumentation und PDF aktualisieren |
