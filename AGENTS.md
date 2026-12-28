# Regeln für die Weiterentwicklung

Diese Datei gilt für Menschen und KI-Modelle, die am Projekt arbeiten. Einen Überblick gibt [AI_HANDOVER.md](AI_HANDOVER.md), Einzelheiten stehen in [docs/](README.md#technische-dokumentation).

## Projekt in Kürze

Interaktiver Pistenplan der Cobigolfanlage Essen-Vogelheim. Node.js-Server ohne Zusatzpakete, SQLite, eine HTML-Seite ohne Framework, Betrieb als Docker-Container. Oberfläche, Code und Dokumentation sind deutsch.

## Verbindliche Architekturregeln

1. **Keine Laufzeitpakete.** Server und Seite kommen ohne npm-Pakete aus. `devDependencies` sind nur für Dokumentation und Browserprüfungen da.
2. **`Pistenplan.html` nie von Hand ändern.** Quellen liegen in `quelle/`, danach `npm run bauen` und das Ergebnis mit einchecken.
3. **Der Server prüft alles selbst.** Neue Felder in `server/plan.mjs` aufnehmen, neue Endpunkte mit Rolle in `wege` in `server/start.mjs`.
4. **Datenbank nur vorwärts ändern.** Bestehende Einträge in `AUFBAU` in `server/datenbank.mjs` bleiben unverändert, Neues kommt ans Ende.
5. **Alte Daten bleiben lesbar.** Neue Felder dürfen fehlen, entfernte werden beim Laden weggelassen.
6. **Keine fremden Dienste im Betrieb.** Nichts aus dem Internet nachladen.
7. **Texte nie als HTML einsetzen.** Elemente mit `el()` und `sv()` erzeugen.

Die fachlichen Regeln P1 bis P9 und R1 bis R8 stehen in [docs/07_BUSINESS_LOGIC.md](docs/07_BUSINESS_LOGIC.md#fachliche-regeln).

## Code schreiben

- Bezeichner, Kommentare und Meldungen auf Deutsch. Übliche technische Wörter bleiben englisch.
- Kurze Kommentare, die das Warum erklären.
- Prettier mit `.prettierrc.json`: 140 Zeichen, einfache Anführungszeichen.
- Server: ES-Module, je Datei eine Aufgabe. Erwartete Fehler als `Abgelehnt(code, text)`, der Text ist für Benutzer gedacht.
- Browser: `quelle/verwaltung.js` und `quelle/pdf.js` teilen sich den Namensraum mit `quelle/programm.js`. Neue Namen dürfen dort noch nicht vorkommen.
- Jede Änderung an den Daten im Browser folgt `merke()`, ändern, `geaendert()`, neu zeichnen.
- Jedes Bedienelement bekommt ein eindeutiges `data-f`.
- Texte der Oberfläche: Du-Form, kurz, ohne Fachwörter.

## Namen und Ordner

| Was | Wie |
| --- | --- |
| Dateien und Funktionen | deutsch, klein, ohne Umlaute: `pruefeLauf`, `sicherung.mjs` |
| Klassen | groß: `Ablage`, `PdfDatei` |
| Feste Werte | Großbuchstaben: `RUHEZEIT` |
| Dokumentation | `docs/NN_ENGLISCHER_NAME.md`, Inhalt deutsch |
| Server, Oberfläche, Tests, Werkzeuge | `server/`, `quelle/`, `pruefung/`, `scripts/` |

## Befehle

```bash
npm run bauen             # Pistenplan.html aus quelle/ bauen
npm run pruefen           # Servertests und Stand der HTML-Datei, ohne npm ci
npm ci                    # nur für die folgenden Befehle
npm run pruefen:browser   # Oberfläche in Chrome oder Edge
npm run docs:pruefen      # Dokumentation gegen den Code prüfen
npm run docs:build        # PDF-Handbuch neu erstellen
```

Lokal starten: `PISTENPLAN_DATEN=./daten PISTENPLAN_PASSWORT=nur-lokal-1 node server/start.mjs`

## Vorgehen bei neuen Funktionen

1. Betroffene Kapitel und Regeln lesen, Zeile in der [Änderungsmatrix](docs/15_MAINTENANCE.md#änderungsmatrix) suchen.
2. Branch anlegen, klein anfangen.
3. Browser, Server, Einzeldatei und beide Darstellungen im PDF bedenken.
4. Test schreiben, bauen, prüfen.
5. Dokumentation, `CHANGELOG.md` und Version anpassen.

## Vorgehen bei Fehlern

1. Fehler nachstellen, am besten mit einem Test, der fehlschlägt.
2. Ursache beheben, nicht nur die Auswirkung.
3. Verwandte Stellen prüfen: [Versteckte Abhängigkeiten](docs/06_CODE_DOCUMENTATION.md#versteckte-abhängigkeiten).
4. Eintrag im `CHANGELOG.md`, Liste in [docs/19_KNOWN_ISSUES.md](docs/19_KNOWN_ISSUES.md) anpassen.

## Git-Workflow

- Arbeit auf einem Branch, dann Pull Request. **Jeder Push auf `main` veröffentlicht ein neues Image.**
- Kein `--force`, keine Commits umschreiben, keine fremden Branches löschen.
- Commit-Texte auf Deutsch, bei neuen Versionen `Version X.Y.Z: …`.
- Nur pushen und veröffentlichen, wenn der Projektinhaber es möchte.

## Sicherheit

- Nie einchecken: `.env`, Passwörter, Tokens, `*.sqlite`, Sicherungen, echte Benutzerdaten.
- Nie abschwächen ohne Auftrag: Rollenprüfung und `X-Pistenplan` in `server/start.mjs`, `SCHUTZ` in `server/antworten.mjs`, `server/passwort.mjs`, `server/anmeldung.mjs`, Schutzangaben in `docker-compose.yml`.
- In Tests und Beispielen nur ausgedachte Namen und Passwörter.

## Nicht ändern ohne ausdrücklichen Auftrag

- Hinweis zu den Kartendaten in `quelle/stamm.json` und seine feste Anzeige. Er ist eine Lizenzpflicht.
- Name des Volumes `pistenplan_daten`. Sonst beginnt jede Installation mit leeren Daten.
- Fingerabdrücke in `server/umstieg.mjs` und das Format der Punkte.
- Sichtbarkeit des Repositories.
- Wappen, Logos oder Fotos des Vereins einbauen, solange keine Freigabe vorliegt.

## Dokumentationspflicht

**Bei jeder relevanten Änderung am Projekt müssen die davon betroffenen Dokumentationen überprüft und aktualisiert werden.** Das gehört zur Änderung selbst, nicht in einen späteren Schritt.

Das betrifft insbesondere:

- neue Funktionen und Änderungen an bestehenden
- neue Abhängigkeiten und Änderungen am Technologie-Stack
- Änderungen an Datenbank, API und Architektur
- Änderungen an Umgebungsvariablen und Deployment
- sicherheitsrelevante Änderungen
- Änderungen an der Benutzeroberfläche
- neue bekannte Probleme und behobene Fehler

| Änderung | Mindestens anpassen |
| --- | --- |
| Funktion für Benutzer | `README.md`, `docs/02_FEATURES.md`, `docs/07_BUSINESS_LOGIC.md`, `CHANGELOG.md` |
| Code | `docs/06_CODE_DOCUMENTATION.md`, bei neuen Dateien `docs/05_PROJECT_STRUCTURE.md` |
| Datenbank | `docs/08_DATABASE.md`, `docs/diagrams/source/er-modell.mmd` |
| Endpunkt | `docs/09_API.md`, `docs/api/openapi.yaml` |
| Umgebungsvariable | `docs/10_CONFIGURATION.md`, `.env.example` |
| Abhängigkeit, Werkzeug | `docs/03_TECH_STACK.md` |
| Betrieb, Ablauf auf GitHub | `docs/12_DEPLOYMENT.md`, `docs/22_GIT_WORKFLOW.md` |
| Sicherheit | `docs/16_SECURITY.md` |
| Oberfläche | `docs/14_DESIGN_SYSTEM.md`, Bilder mit `npm run docs:bilder` |
| Grundsatzentscheidung | neue Datei in `docs/adr/`, `docs/20_ARCHITECTURE_DECISIONS.md` |
| Regeln oder Überblick | `AGENTS.md`, `CLAUDE.md`, `AI_HANDOVER.md`, `AI_START_PROMPT.md` |

Danach Architekturdiagramme prüfen, `npm run docs:build` ausführen und das neue PDF mit einchecken.

## Fertig ist eine Änderung, wenn

- [ ] `npm run pruefen` und bei Änderungen der Oberfläche `npm run pruefen:browser` bestanden sind
- [ ] alte Daten weiter funktionieren
- [ ] Dokumentation, Changelog und PDF zum Code passen
- [ ] keine Zugangsdaten enthalten sind
