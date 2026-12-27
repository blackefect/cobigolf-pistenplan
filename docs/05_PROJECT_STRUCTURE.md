# Projekt- und Verzeichnisstruktur

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Architektur](04_ARCHITECTURE.md) · weiter: [Code-Dokumentation](06_CODE_DOCUMENTATION.md)
<!-- /nur-web -->

## Verzeichnisbaum

```text
cobigolf-pistenplan/
├── Pistenplan.html               fertige Seite, wird gebaut
├── Dockerfile                    baut das Image
├── docker-compose.yml            Betrieb mit fertigem Image
├── docker-compose.bauen.yml      Zusatz: Image selbst bauen
├── .env.example                  Vorlage für die Einstellungen
├── package.json                  Version, Befehle, Werkzeuge
├── package-lock.json             genaue Stände der Werkzeuge
├── README.md                     Anleitung für Betreiber
├── CHANGELOG.md                  Änderungen je Version
├── AGENTS.md, CLAUDE.md          Regeln für die Weiterentwicklung
├── AI_HANDOVER.md                Übergabe an andere KI-Modelle
├── AI_START_PROMPT.md            fertige Startprompts
├── .github/workflows/
│   ├── pruefen.yml               prüfen und Image veröffentlichen
│   └── dokumentation.yml         Dokumentation und Oberfläche prüfen
├── server/                       Server, 14 Module
├── quelle/                       Quellen der Seite
│   ├── programm.js               Ansehen und Bearbeiten
│   ├── verwaltung.js             Anmelden und Admin-Fenster
│   ├── pdf.js                    PDF erzeugen
│   ├── stil.css                  Aussehen
│   ├── bauen.mjs                 baut Pistenplan.html
│   ├── schrift.mjs               liest Schriften für das PDF
│   ├── ausgangsstand.json        mitgelieferte Läufe und Texte
│   ├── stamm.json                Lage, Maße, feste Texte
│   ├── bilder/                   Karte, 18 Draufsichten, 18 Schrägansichten
│   └── schriften/                Nunito mit Lizenz
├── pruefung/                     automatische Tests
├── scripts/doku/                 baut dieses Handbuch
└── docs/                         technische Dokumentation
    ├── 01_… bis 27_….md          Kapitel
    ├── adr/                      Architekturentscheidungen
    ├── api/                      OpenAPI, Funktionsverzeichnis
    ├── diagrams/source/          Mermaid-Quellen
    ├── diagrams/rendered/        gezeichnete SVG
    ├── screenshots/              Bilder der Oberfläche
    ├── templates/                Aufbau und Gestaltung des PDF
    └── pdf/                      fertiges Handbuch
```

## Kennzeichnung der Dateien

| Art | Dateien |
| --- | --- |
| Von Hand bearbeiten | `server/`, `quelle/` außer Bildern, `pruefung/`, `scripts/`, alle Markdown-Dateien, `docs/diagrams/source/` außer `module-server.mmd` |
| Automatisch erzeugt, eingecheckt | `Pistenplan.html`, `docs/diagrams/rendered/`, `docs/diagrams/source/module-server.mmd`, `docs/api/FUNKTIONSVERZEICHNIS.md`, `docs/screenshots/`, `docs/pdf/`, `package-lock.json` |
| Außerhalb erzeugt | `quelle/bilder/`, `quelle/stamm.json` (siehe [Herkunft der Bilder](#herkunft-der-bilder-und-stammdaten)) |
| Fremde Bestandteile | `quelle/schriften/` (Nunito, SIL Open Font License 1.1) |
| Nur lokal, nie einchecken | `.env`, `*.sqlite`, `sicherung/`, `passwort.txt`, `node_modules/` |
| Besonders kritisch | `server/datenbank.mjs`, `server/umstieg.mjs`, `server/passwort.mjs`, `server/anmeldung.mjs`, `docker-compose.yml` (Name des Volumes) |

> [!WARNING]
> `Pistenplan.html` nie von Hand ändern. Der nächste Lauf von `npm run bauen` überschreibt sie, und `npm run pruefen` schlägt fehl, wenn sie nicht zu `quelle/` passt.

## Dateien im Hauptordner

<!-- quer -->
| Dateipfad | Funktion | Abhängigkeiten | Änderungsrisiko | Hinweise |
| --- | --- | --- | --- | --- |
| `Pistenplan.html` | Fertige Seite. Der Server zerlegt sie beim Start | `quelle/` | hoch | Nur mit `npm run bauen` erzeugen und mit einchecken |
| `Dockerfile` | Image aus `node:24-alpine`, Benutzer `node`, Healthcheck | `server/`, `Pistenplan.html` | mittel | Kopiert nur, was `.dockerignore` erlaubt |
| `.dockerignore` | Lässt nur `server/` und `Pistenplan.html` ins Image | keine | mittel | Neue Laufzeitdateien hier und im `Dockerfile` eintragen |
| `docker-compose.yml` | Dienst, Port, Umgebung, Volume, Schutz | ghcr.io | hoch | Der Name `pistenplan_daten` entscheidet, wo die Daten liegen |
| `docker-compose.bauen.yml` | Zusatz, um das Image selbst zu bauen | `Dockerfile` | gering | Wird mit `-f` dazugegeben |
| `.env.example` | Vorlage für `.env` | `docker-compose.yml` | gering | Neue Variablen auch in [Konfiguration](10_CONFIGURATION.md) |
| `package.json` | Version, Befehle, Werkzeuge | keine | mittel | Die Version bestimmt die Marke des Images |
| `package-lock.json` | Genaue Stände der Werkzeuge | npm | gering | Nur durch `npm install` ändern |
| `.prettierrc.json` | Formatierung | Prettier | gering | 140 Zeichen, einfache Anführungszeichen |
| `.gitattributes` | Zeilenenden, Binärdateien, erzeugte Dateien | Git | gering | Zeilenenden sind immer LF, sonst passt die Prüfung der HTML-Datei nicht |
| `.gitignore` | Hält Geheimes und Persönliches zurück | Git | hoch | Nie lockern |
| `.github/workflows/pruefen.yml` | Prüfen, Image bauen und veröffentlichen | GitHub Actions | hoch | Ein Push auf `main` veröffentlicht |
| `.github/workflows/dokumentation.yml` | Dokumentation und Oberfläche prüfen, PDF auf Wunsch bauen | GitHub Actions | gering | Veröffentlicht nichts |

## Server

<!-- quer -->
| Dateipfad | Funktion | Abhängigkeiten | Änderungsrisiko | Hinweise |
| --- | --- | --- | --- | --- |
| `server/start.mjs` | Einstieg, Adressen, Fehlerantworten, Beenden | alle Module | hoch | Neue Endpunkte in die Liste `wege` |
| `server/einstellungen.mjs` | Liest Umgebungsvariablen, Protokollzeile `sag` | keine | gering | Neue Einstellungen zuerst hier |
| `server/datenbank.mjs` | Öffnen, Aufbau, Transaktion, Klasse `Angaben` | `node:sqlite` | sehr hoch | Einträge in `AUFBAU` nie ändern, nur anhängen |
| `server/ablage.mjs` | Fassungen des Plans | Datenbank, `plan.mjs` | hoch | Prüft Konflikte über `basis` |
| `server/plan.mjs` | Prüft und bereinigt Plandaten | `fehler.mjs` | hoch | Unbekannte Felder fallen hier weg |
| `server/benutzer.mjs` | Konten, Rollen, Startpasswort | Datenbank, `passwort.mjs` | hoch | Der letzte Admin ist geschützt |
| `server/passwort.mjs` | scrypt ableiten und vergleichen | `node:crypto` | sehr hoch | Kennzahlen stehen in jedem gespeicherten Wert |
| `server/anmeldung.mjs` | Sitzungen, Cookie, Bremse | Datenbank, `passwort.mjs` | sehr hoch | Mit den Tests zusammen ändern |
| `server/fusszeile.mjs` | Prüft Copyright, Links, Zusatz | `fehler.mjs` | mittel | Erlaubt nur https, http und mailto |
| `server/sicherung.mjs` | Tägliche Kopie, Laden, Einspielen | Datenbank, `plan.mjs`, `fusszeile.mjs` | hoch | Neue Tabellen in `TABELLEN` ergänzen |
| `server/umstieg.mjs` | Einmalige Anpassung alter Daten | keine | mittel | Fingerabdrücke nicht ändern |
| `server/seite.mjs` | Zerlegt `Pistenplan.html`, baut die Seite | `Pistenplan.html` | hoch | Sucht feste Kennungen im HTML |
| `server/antworten.mjs` | Senden, Packen, Kopfzeilen, Einlesen | `fehler.mjs` | hoch | Enthält die Sicherheits-Kopfzeilen |
| `server/fehler.mjs` | Klasse `Abgelehnt` | keine | gering | Text ist für Benutzer sichtbar |

## Quellen der Seite

<!-- quer -->
| Dateipfad | Funktion | Abhängigkeiten | Änderungsrisiko | Hinweise |
| --- | --- | --- | --- | --- |
| `quelle/programm.js` | Daten, Linien, Zeichnen, Bearbeiten, Speichern | Blöcke aus dem HTML | hoch | Rund 2.300 Zeilen in einer Funktion |
| `quelle/verwaltung.js` | Anmelden, Speichern am Server, Admin-Fenster | `programm.js`, Schnittstelle | mittel | Wird an `/* @@verwaltung.js@@ */` eingesetzt |
| `quelle/pdf.js` | Schreibt das PDF Byte für Byte | `programm.js`, Schriften | hoch | Wird an `/* @@pdf.js@@ */` eingesetzt |
| `quelle/stil.css` | Aussehen, Farben in `:root` | Schriften | mittel | `@@N400@@` und `@@N700@@` ersetzt das Bauskript |
| `quelle/bauen.mjs` | Baut `Pistenplan.html`, prüft Bilder | alles in `quelle/` | hoch | Bricht bei fremden SVG-Bausteinen ab |
| `quelle/schrift.mjs` | Liest TrueType-Dateien | keine | gering | Braucht eine Zeichentabelle im Format 4 |
| `quelle/ausgangsstand.json` | 31 mitgelieferte Schläge und Texte | keine | mittel | Wirkt nur auf neue Installationen |
| `quelle/stamm.json` | Bahnmaße, Lage, Schilder, Lizenztext, Text ohne JavaScript | Bilder | hoch | Maße müssen zu den Bildern passen |
| `quelle/bilder/karte.svg` | Lageplan | keine | mittel | Nur die Bausteine aus `quelle/bauen.mjs` |
| `quelle/bilder/bahn_01.svg` bis `quelle/bilder/bahn_18.svg` | Draufsichten | keine | mittel | `viewBox` gleich `vb` in `quelle/stamm.json` |
| `quelle/bilder/schraeg_01.webp` bis `quelle/bilder/schraeg_18.webp` | Schrägansichten | keine | gering | Nur Anzeige |
| `quelle/schriften/` | Nunito 400 und 700 als WOFF2 und TTF | keine | gering | WOFF2 für die Seite, TTF für das PDF |

## Tests und Dokumentation

<!-- quer -->
| Dateipfad | Funktion | Abhängigkeiten | Änderungsrisiko | Hinweise |
| --- | --- | --- | --- | --- |
| `pruefung/server.test.mjs` | 25 Tests gegen einen echten Serverprozess | `server/` | gering | Startet eigene Server mit eigenen Datenordnern |
| `pruefung/schrift.test.mjs` | 1 Test zum Einlesen der Schriften | `quelle/schrift.mjs` | gering | – |
| `pruefung/browser.test.mjs` | Prüft die Oberfläche in einem echten Browser | `playwright-core`, Chrome oder Edge | gering | Läuft mit `npm run pruefen:browser` |
| `pruefung/video-2.json` | Alte Linie für den Test des Umstiegs | keine | gering | Nicht im Image |
| `scripts/doku/bauen.mjs` | Einstieg für `npm run docs:build` | alle Skripte daneben | gering | Siehe [Dokumentation bauen](27_DOCUMENTATION_BUILD.md) |
| `scripts/doku/bildschirmfotos.mjs` | Macht die Bilder in `docs/screenshots/` | Server, Browser | gering | Arbeitet mit Beispielbenutzern in einem Wegwerfordner |
| `docs/templates/kapitel.json` | Reihenfolge der Kapitel im PDF | Markdown-Dateien | gering | Jeder Abschnitt muss genau einmal vorkommen |
| `docs/templates/handbuch.css` | Aussehen des PDF | keine | gering | Farben wie `quelle/stil.css` |

## Herkunft der Bilder und Stammdaten

![Woher Bilder und Daten stammen](diagrams/rendered/bilder-herkunft.svg)

Die Bilder in `quelle/bilder/` und die Maße in `quelle/stamm.json` sind Ergebnisse eines früheren Projektteils: eines CAD-Modells der Anlage im Maßstab 1:87. Dessen Quellen liegen **nicht** in diesem Repository. Sie stecken im Archiv `Cobigolf_Vogelheim_Stand_2026-12-25.zip`, das der Projektinhaber am 25. Dezember 2026 erhalten hat.

Für Betrieb und Weiterentwicklung des Pistenplans wird das Archiv nicht gebraucht. Nötig ist es nur, um Karte oder Bahnbilder aus dem Modell neu zu erzeugen. Einzelne SVG-Dateien lassen sich auch direkt bearbeiten.
