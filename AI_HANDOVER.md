# Übergabe an ein neues KI-Modell

Diese Datei genügt für den Einstieg ohne früheren Chatverlauf. Stand: Version 1.8.0, 28. Dezember 2026. Verbindliche Regeln stehen in [AGENTS.md](AGENTS.md).

## Projekt und Ziele

**Cobigolf Pistenplan:** interaktiver Plan der Cobigolfanlage Essen-Vogelheim mit Lageplan, 18 Bahnen, Linien der Schläge, Bällen und Notizen. Jeder darf ansehen und ein PDF laden, angemeldete Benutzer ändern den Plan.

Ziele des Inhabers: ohne fremde Dienste, in der Oberfläche änderbar, mit Konten geschützt, dauerhaft gespeichert, druckbar, einfach in Portainer zu betreiben, unabhängig von einzelnen Entwicklern und KI-Modellen.

**Stand:** Alle beauftragten Funktionen sind fertig und veröffentlicht. Bekannte Fehler, die eine Aufgabe verhindern, gibt es nicht.

## Technologie-Stack

| Bereich | Technik |
| --- | --- |
| Server | Node.js ab 22.13, im Image Reihe 24, nur Standardmodule |
| Datenbank | SQLite über `node:sqlite`, eine Datei `/daten/pistenplan.sqlite` |
| Oberfläche | JavaScript ohne Framework, SVG, eine CSS-Datei, Schrift Nunito |
| PDF | eigener Schreiber in `quelle/pdf.js`, läuft im Browser |
| Betrieb | Docker, Image `ghcr.io/blackefect/cobigolf-pistenplan`, amd64 und arm64 |
| CI/CD | GitHub Actions: `pruefen.yml` veröffentlicht, `dokumentation.yml` prüft nur |
| Dokumentation | Markdown, Mermaid, PDF über Chrome, Werkzeuge in `scripts/doku/` |

## Architektur in fünf Sätzen

`quelle/bauen.mjs` setzt aus `quelle/` die Datei `Pistenplan.html` zusammen, die auch allein läuft. Der Server zerlegt sie beim Start in zwischenspeicherbare Teile und setzt die aktuellen Daten aus SQLite ein. `quelle/programm.js` erkennt am Block `server`, ob es am Server läuft. Gespeichert wird immer der ganze Plan als neue Fassung, veraltete Stände lehnt der Server mit 409 ab. Es gibt einen Prozess, einen Container und ein Volume.

## Ordner und Einstiegspunkte

| Pfad | Inhalt |
| --- | --- |
| `server/start.mjs` | Einstieg des Servers, Liste `wege` mit allen Endpunkten |
| `server/ablage.mjs`, `server/plan.mjs` | Fassungen speichern, Plandaten prüfen |
| `server/benutzer.mjs`, `server/anmeldung.mjs`, `server/passwort.mjs` | Konten, Sitzungen, scrypt |
| `server/datenbank.mjs`, `server/sicherung.mjs`, `server/umstieg.mjs` | Aufbau, Sicherungen, alte Daten |
| `server/seite.mjs`, `server/antworten.mjs` | Auslieferung, Sicherheits-Kopfzeilen |
| `quelle/programm.js` | Ansehen und Bearbeiten, zentrale Funktion `zeichne()` |
| `quelle/verwaltung.js`, `quelle/pdf.js` | Admin-Fenster und PDF, werden in `programm.js` eingesetzt |
| `quelle/stamm.json`, `quelle/bilder/` | Maße, Lage, Zeichnungen |
| `quelle/ausgangsstand.json` | Daten für neue Installationen |
| `pruefung/` | Servertests, Browserprüfungen |
| `docs/` | Dokumentation, Kapitel 01 bis 27 |

## Datenbank

Vier Tabellen: `benutzer` (Konto, Rolle, abgeleitetes Passwort), `sitzungen` (SHA-256 des Cookies), `fassungen` (ganzer Plan als JSON, höchste `id` gilt), `angaben` (Fußzeile, Startpasswort, erledigte Umstiege). Aufbauversion in `PRAGMA user_version`, derzeit 1.

Plan: `titel`, `notiz`, `bahnen` 1 bis 18, je Bahn `name`, `notiz`, `laeufe`. Ein Lauf hat `id`, `name`, `farbe`, `zeigen`, `text`, `ablegen`, `abl`, `richtung`, `baelle`, `mehr`, `quelle`, `dauer`, `p`. Punkte: `[x, y, Bande, 0, Zeit]` in mm im Maßstab 1:87.

## API

| Rolle | Endpunkte |
| --- | --- |
| alle | `GET /api/plan`, `POST /api/anmelden`, `POST /api/abmelden` |
| bearbeiter | `PUT /api/plan`, `PUT /api/passwort`, `GET /api/fassungen`, `POST /api/fassungen/{id}` |
| admin | `PUT /api/fusszeile`, `/api/benutzer` (GET, POST, PUT, DELETE), `/api/sicherung` (GET, POST) |

Alles außer GET braucht `X-Pistenplan: 1`. Fehler kommen als `{"fehler": "…"}`.

## Wichtigste Geschäftsregeln

1. 18 Bahnen, jede mit mindestens einem Schlag.
2. Jeder Schlag hat eine eigene Farbe und eine durchgezogene Linie. Keiner wird im PDF bevorzugt.
3. Ansehen ohne Anmeldung, bearbeiten nur über den Knopf „Admin“.
4. Ein aktiver Admin bleibt immer übrig.
5. Speichern überschreibt nie unbemerkt fremde Arbeit.
6. Der Hinweis zu den Kartendaten bleibt auf Seite und PDF stehen (Lizenzpflicht).
7. Untertitel und Linien aus dem Video wurden auf Wunsch entfernt und kommen nicht zurück.

## Design

Marine `#02005B`, Gold `#E6B943`, Sonne `#FFBC00`, Etikett `#0A3A6B`. Gold nur auf Marine. Eckige Knöpfe, mindestens 44 px hoch. Farben in `:root` in `quelle/stil.css` und noch einmal in `PF` in `quelle/pdf.js`. Kein Vereinswappen, dafür fehlt die Freigabe.

## Konventionen

Bezeichner und Texte deutsch, Prettier mit 140 Zeichen, Kommentare erklären das Warum, Commit-Texte deutsch, Versionen als `Version X.Y.Z: …`.

## Wichtige Entscheidungen

Eine HTML-Datei ohne Framework, Server ohne Pakete, SQLite statt PostgreSQL, PDF im Browser, fertiges Image auf ghcr.io, Speicherformat bleibt für ältere Versionen lesbar. Begründungen in [docs/20_ARCHITECTURE_DECISIONS.md](docs/20_ARCHITECTURE_DECISIONS.md).

## Heikle Stellen

| Stelle | Warum |
| --- | --- |
| `AUFBAU` in `server/datenbank.mjs` | nur anhängen, nie ändern |
| `pruefeLauf` in `server/plan.mjs` | hier fehlende Felder verschwinden beim Speichern |
| `Ablage.speichern` | zwischen Prüfung und Schreiben darf kein `await` stehen |
| `versatz` in `quelle/programm.js` | bestimmt die Lage der Linien in Karte, Kacheln und PDF |
| `karte` und `breiteBahn` in `quelle/pdf.js` | zwei Darstellungen derselben Angaben |
| Namensraum der drei Browserdateien | doppelte Namen verhindern den Start |
| Volume `pistenplan_daten` | anderer Name bedeutet leere Daten |

## Befehle

```bash
git clone https://github.com/blackefect/cobigolf-pistenplan.git && cd cobigolf-pistenplan
npm run pruefen                                                                 # Tests, keine Installation nötig
PISTENPLAN_DATEN=./daten PISTENPLAN_PASSWORT=nur-lokal-1 node server/start.mjs  # http://localhost:8080
npm run bauen                                                                   # nach Änderungen in quelle/
npm ci && npm run pruefen:browser                                               # Oberfläche
npm run docs:build                                                              # Handbuch als PDF
docker compose -f docker-compose.yml -f docker-compose.bauen.yml up -d          # eigenes Image
```

**Deployment:** Push auf `main` prüft und veröffentlicht `latest`, dazu die Versionsmarke, wenn `package.json` eine neue Nummer hat. Betreiber holen es mit `docker compose up -d` oder „Re-pull image“ in Portainer.

**Git:** Branch, Pull Request, dann `main`. Nie `--force`.

## Bekannte Probleme und Schulden

- Keine Lizenzdatei, der Inhaber muss entscheiden
- Tägliche Sicherungen liegen nur im selben Volume
- Oberfläche nur mit Chrome geprüft, Portainer selbst nicht
- Quellen der Karten- und Bahnbilder (CAD) liegen außerhalb des Repositories
- `quelle/programm.js` ist mit rund 2.300 Zeilen sehr groß, kein Linter

Vollständig: [docs/19_KNOWN_ISSUES.md](docs/19_KNOWN_ISSUES.md)

## Offene Aufgaben und nächste Schritte

Beauftragte Funktionen stehen nicht aus. Empfohlen, jeweils erst nach Rücksprache mit dem Inhaber:

1. Lizenz festlegen
2. Branch-Schutz einrichten, Browserprüfungen vor die Veröffentlichung setzen
3. Zweiter Ablageort für Sicherungen
4. Healthcheck mit Datenbankabfrage

## Dokumentationsrichtlinie

Jede relevante Änderung schließt die betroffenen Dokumente, Diagramme, das Changelog und das PDF ein. Tabelle in [AGENTS.md](AGENTS.md#dokumentationspflicht), Werkzeug in [docs/27_DOCUMENTATION_BUILD.md](docs/27_DOCUMENTATION_BUILD.md).

## Empfohlene Lesereihenfolge

1. `AGENTS.md`
2. [Architektur](docs/04_ARCHITECTURE.md)
3. [Geschäftslogik](docs/07_BUSINESS_LOGIC.md)
4. [Code-Dokumentation](docs/06_CODE_DOCUMENTATION.md), nur die betroffenen Module
5. [Änderungsmatrix](docs/15_MAINTENANCE.md#änderungsmatrix)
6. je nach Aufgabe [Datenbank](docs/08_DATABASE.md), [Schnittstellen](docs/09_API.md) oder [Designsystem](docs/14_DESIGN_SYSTEM.md)
7. die Quelldateien selbst und `pruefung/server.test.mjs`
