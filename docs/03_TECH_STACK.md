# Technologie-Stack

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Funktionsumfang](02_FEATURES.md) · weiter: [Architektur](04_ARCHITECTURE.md)
<!-- /nur-web -->

## Gesamtübersicht

Spalte „Version“: **fest** ist genau vorgegeben, **Bereich** ist eine Mindestangabe, **gemessen** ist der Wert vom 28. Dezember 2026.

<!-- quer -->
| Technologie | Version | Verwendungszweck | Einsatzort | Abhängigkeiten | Austauschbarkeit |
| --- | --- | --- | --- | --- | --- |
| Node.js | Bereich: ab 22.13 (`package.json`), im Image Reihe 24, gemessen 24.24.0 | Laufzeit des Servers, Bauskript, Tests | `server/`, `quelle/bauen.mjs`, `pruefung/` | keine | Mittel: Der Server ist rund 1.150 Zeilen lang und nutzt nur Standardmodule |
| JavaScript (ES-Module, ES2022) | Sprachstand der Laufzeit | Alle Programme | ganzes Projekt | keine | Gering |
| `node:sqlite` | mit Node.js, gemessen SQLite 3.54.1 | Datenbankzugriff | `server/datenbank.mjs` und alle Klassen mit `db` | Node.js | Mittel: Alle Abfragen stehen in fünf Dateien |
| SQLite | mit Node.js | Speicher für Plan, Benutzer, Sitzungen | `/daten/pistenplan.sqlite` | keine | Mittel, siehe [Migration](23_MIGRATION.md#datenbank-wechseln) |
| HTML, CSS, SVG | Standard der Browser | Oberfläche | `quelle/stil.css`, `quelle/programm.js` | aktueller Browser | Gering |
| Schrift Nunito | Dateien im Repository | Oberfläche und PDF | `quelle/schriften/` | SIL Open Font License 1.1 | Hoch, siehe [Designsystem](14_DESIGN_SYSTEM.md#schriftarten-ändern) |
| Docker | Compose-Format v2 | Betrieb | `Dockerfile`, `docker-compose.yml` | Docker Engine | Hoch: `node server/start.mjs` läuft auch ohne Docker |
| `node:24-alpine` | Bereich: Reihe 24, nicht auf einen Stand festgelegt | Basis des Images | `Dockerfile` | Docker Hub | Hoch |
| GitHub Actions | `actions/checkout@v5`, `actions/setup-node@v5`, `actions/upload-artifact@v5` | Prüfen, veröffentlichen, Dokumentation | `.github/workflows/` | GitHub | Mittel |
| GitHub Container Registry | Dienst | Ablage der Images | `ghcr.io/blackefect/cobigolf-pistenplan` | GitHub | Hoch: jede andere Image-Ablage |
| Prettier | 3, wird bei Bedarf über `npx` geholt | Einheitliche Formatierung | `.prettierrc.json` | npm | Hoch |

## Programmiersprachen

| Sprache | Wo | Zweck |
| --- | --- | --- |
| JavaScript | `server/*.mjs`, `quelle/*.js`, `quelle/*.mjs`, `pruefung/*.mjs`, `scripts/doku/*.mjs` | Server, Oberfläche, Bauen, Prüfen, Dokumentation |
| CSS | `quelle/stil.css`, `docs/templates/handbuch.css` | Aussehen der Seite und dieses Handbuchs |
| SQL | in `server/datenbank.mjs` und den Klassen des Servers | Aufbau und Abfragen |
| YAML | `docker-compose.yml`, `docker-compose.bauen.yml`, `.github/workflows/`, `docs/api/openapi.yaml` | Betrieb, Abläufe, Schnittstelle |
| Shell | in `.github/workflows/pruefen.yml` | Prüfschritte |

TypeScript und ein Übersetzungsschritt kommen nicht vor. Was in `quelle/` steht, läuft unverändert im Browser.

## Frontend

| Thema | Umsetzung |
| --- | --- |
| Framework | Keines. Die Funktionen `el()` und `sv()` in `quelle/programm.js` erzeugen HTML- und SVG-Elemente |
| Bibliotheken | Keine, auch nicht für das PDF |
| Styling | Eine CSS-Datei mit Farbvariablen in `:root` |
| Zustand | Variablen `D` (Daten), `Z` (Ansicht) und `stand` (gespeichert oder nicht) in `quelle/programm.js` |
| Routing | Adressanhang `#bahn-N`, ausgewertet in `ausHash()` |
| Formulare | Funktion `feld()`, jede Eingabe schreibt sofort nach `D` |
| Validierung | `pruefe()` und `pruefeLauf()` beim Laden, zusätzlich immer auf dem Server |
| Animation | `requestAnimationFrame` für den rollenden Ball, sonst keine |
| Zeichnen | SVG im Browser, keine Canvas-Fläche. Ausnahme: seltene Zeichen im PDF |

## Backend

| Thema | Umsetzung |
| --- | --- |
| Framework | Keines, nur `node:http` |
| Routing | Liste `wege` in `server/start.mjs`: Methode, Muster, Rolle, Funktion |
| Middleware | Keine eigene Schicht. Rolle und Kopfzeile prüft `bediene()` vor jeder Funktion |
| Anmeldung | Eigene Umsetzung mit scrypt und Sitzungs-Cookie |
| Hintergrundprozesse | Ein Zeitgeber je Stunde: alte Sitzungen löschen, tägliche Sicherung anlegen |
| Protokoll | Standardausgabe, sichtbar mit `docker compose logs` |

## Datenbank

SQLite über das eingebaute Modul `node:sqlite`. Es gibt kein ORM und keinen Treiber zum Installieren. Den Aufbau und spätere Änderungen führt `oeffneDatenbank()` selbst aus. Einzelheiten stehen unter [Datenbank](08_DATABASE.md).

> [!NOTE]
> Unter Node.js 22 meldet `node:sqlite` beim Start eine `ExperimentalWarning`. Mit Node.js 24 aus dem Image erscheint sie nicht. Beides wurde am 28. Dezember 2026 geprüft.

## Entwicklungswerkzeuge

| Werkzeug | Zweck | Nötig? |
| --- | --- | --- |
| Node.js ab 22.13 | Bauen und Prüfen | ja |
| Git | Versionsverwaltung | ja |
| Docker mit Compose | Container lokal bauen | nur dafür |
| Prettier 3 | Formatierung, 140 Zeichen je Zeile, einfache Anführungszeichen | empfohlen |
| `node --test` | Testlauf, in Node.js enthalten | ja |
| Linter, Typprüfung | nicht eingerichtet | – |

## Pakete für Dokumentation und Browserprüfungen

Server und Seite brauchen kein einziges npm-Paket. Diese Pakete stehen als `devDependencies` in `package.json`, genaue Stände aller Unterpakete in `package-lock.json`. Sie gelangen nicht ins Docker-Image.

| Paket | Version (fest) | Zweck |
| --- | --- | --- |
| `playwright-core` | 1.66.1 | Steuert einen installierten Chrome oder Edge |
| `markdown-it` | 15.2.2 | Markdown in HTML |
| `highlight.js` | 11.13.0 | Farbige Codeblöcke |
| `mermaid` | 12.4.1 | Diagramme zeichnen |
| `pdfjs-dist` | 6.5.438 | Fertige PDF prüfen, Seitenzahlen auslesen |
| `acorn`, `acorn-walk` | 8.19.2, 8.3.5 | Funktionen aus dem Quellcode lesen |
| `yaml` | siehe `package.json` | OpenAPI-Datei prüfen |

## Warum diese Technik

Belegt durch die README, Kommentare im Code und die Aufträge: Das Projekt sollte ohne weiteren Container, ohne fremde Dienste und als einzelne Datei laufen. Daraus folgen SQLite statt eines Datenbankservers, eine Seite ohne nachgeladene Bibliotheken und ein Server ohne Zusatzpakete. Die Entscheidungen im Einzelnen stehen als [Architekturentscheidungen](20_ARCHITECTURE_DECISIONS.md).
