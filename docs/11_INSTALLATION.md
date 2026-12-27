# Installation und lokale Entwicklungsumgebung

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Konfiguration](10_CONFIGURATION.md) · weiter: [Hosting und Deployment](12_DEPLOYMENT.md)
<!-- /nur-web -->

Dieses Kapitel richtet einen Rechner zum **Entwickeln** ein. Wer den Pistenplan nur betreiben will, braucht lediglich Docker und die [Anleitung in der README](../README.md#einrichten).

## Schnellstart für erfahrene Entwickler

```bash
git clone https://github.com/blackefect/cobigolf-pistenplan.git
cd cobigolf-pistenplan
npm run pruefen                                       # 26 Tests, ohne Installation von Paketen
PISTENPLAN_DATEN=./daten PISTENPLAN_PASSWORT=nur-lokal-1 node server/start.mjs
```

Danach <http://localhost:8080> öffnen und als `admin` mit `nur-lokal-1` anmelden. Nach Änderungen in `quelle/` folgt `npm run bauen` und ein Neustart des Servers.

## Voraussetzungen

| Was | Mindestens | Wofür | Pflicht? |
| --- | --- | --- | --- |
| Git | aktuelle Version | Quellcode holen und sichern | ja |
| Node.js | 22.13, empfohlen Reihe 24 wie im Image | Bauen, Prüfen, Server | ja |
| Docker mit Compose v2 | aktuelle Version | Container bauen und starten | nur für Container |
| Chrome oder Edge | 131 | PDF-Handbuch und Browserprüfungen | nur dafür |
| Texteditor | – | – | ja |

**Hardware:** Der Server belegte bei einer Messung mit Node.js 24 rund 175 MB Arbeitsspeicher nach dem Start. Ein Raspberry Pi mit 64-Bit-System genügt, das Image gibt es für amd64 und arm64. Das Repository braucht samt Verlauf rund 25 MB, die Werkzeuge für die Dokumentation in `node_modules` weitere rund 140 MB.

## Windows einrichten

In PowerShell:

```powershell
winget install --id Git.Git
winget install --id OpenJS.NodeJS.LTS
winget install --id Docker.DockerDesktop      # nur für Container
```

PowerShell neu öffnen, dann:

```powershell
git clone https://github.com/blackefect/cobigolf-pistenplan.git
cd cobigolf-pistenplan
node --version
npm run pruefen
```

Server starten:

```powershell
$env:PISTENPLAN_DATEN = "daten"
$env:PISTENPLAN_PASSWORT = "nur-lokal-1"
node server/start.mjs
```

> [!NOTE]
> Entwickelt und geprüft wurde unter Linux. Die Schritte für Windows und macOS entsprechen den üblichen Installationswegen, wurden für diese Dokumentation aber nicht ausgeführt.

## macOS einrichten

Mit [Homebrew](https://brew.sh):

```bash
brew install git node
brew install --cask docker-desktop   # nur für Container
git clone https://github.com/blackefect/cobigolf-pistenplan.git
cd cobigolf-pistenplan
npm run pruefen
```

## Linux einrichten

Git kommt aus der Paketverwaltung, zum Beispiel unter Debian und Ubuntu:

```bash
sudo apt update && sudo apt install -y git curl
```

Node.js aus der Paketverwaltung ist oft zu alt. Eine passende Version liefert zum Beispiel [nvm](https://github.com/nvm-sh/nvm#installing-and-updating). Danach:

```bash
nvm install 24
git clone https://github.com/blackefect/cobigolf-pistenplan.git
cd cobigolf-pistenplan
npm run pruefen
```

Docker wird nach der [offiziellen Anleitung](https://docs.docker.com/engine/install/) installiert.

## Abhängigkeiten installieren

Zum Bauen, Prüfen und Starten ist **keine** Installation nötig. Nur für das PDF-Handbuch und die Browserprüfungen:

```bash
npm ci
```

`npm ci` installiert genau die Stände aus `package-lock.json`. Einen Browser lädt es nicht herunter, genutzt wird der vorhandene Chrome oder Edge.

## Datenbank und externe Dienste

- **Datenbank einrichten:** entfällt. Der Server legt `pistenplan.sqlite` beim ersten Start an und füllt den Ausgangsstand ein.
- **Migrationen ausführen:** entfällt. Sie laufen beim Start von selbst.
- **Externe Dienste:** keine.
- **Weitere Services:** keine. Oberfläche und Server sind ein Prozess.

## Lokal starten

### Ohne Docker

```bash
PISTENPLAN_DATEN=./daten PISTENPLAN_PASSWORT=nur-lokal-1 PORT=8080 node server/start.mjs
```

Beenden mit Strg+C. Der Ordner `daten` enthält nur SQLite-Dateien, und die hält `.gitignore` zurück. Zum Neuanfang den Ordner löschen.

### Mit Docker aus dem eigenen Quelltext

```bash
cp .env.example .env            # Passwort eintragen
docker compose -f docker-compose.yml -f docker-compose.bauen.yml up -d
```

### Nur die Oberfläche ohne Server

`Pistenplan.html` im Browser öffnen. Speichern schreibt dann in eine Datei statt in die Datenbank.

## Arbeiten am Projekt

| Aufgabe | Befehl |
| --- | --- |
| Seite nach Änderungen in `quelle/` bauen | `npm run bauen` |
| Alle Servertests und Stand der HTML-Datei prüfen | `npm run pruefen` |
| Oberfläche im echten Browser prüfen | `npm run pruefen:browser` |
| Dokumentation prüfen, ohne PDF zu bauen | `npm run docs:pruefen` |
| PDF-Handbuch neu erstellen | `npm run docs:build` |
| Bilder der Oberfläche neu aufnehmen | `npm run docs:bilder` |
| Code formatieren | `npx prettier@3 --write "quelle/*.{js,mjs}" "server/*.mjs" "pruefung/*.mjs" "scripts/doku/*.mjs"` |

Einen eigenen „Production-Build“ gibt es nicht. Das Ergebnis von `npm run bauen` ist die Seite, die auch im Image läuft.

## Installation überprüfen

1. `npm run pruefen` endet mit `pass 26` und `fail 0`.
2. Der Server meldet `Pistenplan läuft auf Port 8080`.
3. <http://localhost:8080/gesund> zeigt `gut`.
4. Die Startseite zeigt Lageplan und 18 Bahnen.
5. Anmelden als `admin` öffnet das Fenster „Verwaltung“.
6. „PDF“ lädt eine Datei mit vier Seiten herunter.

## Häufige Installationsfehler

| Meldung | Ursache | Lösung |
| --- | --- | --- |
| `Cannot find module 'node:sqlite'` oder `No such built-in module` | Node.js ist zu alt | Node.js ab 22.13 installieren, `node --version` prüfen |
| `ExperimentalWarning: SQLite is an experimental feature` | Node.js 22 | Harmlos. Mit Node.js 24 verschwindet sie |
| `FEHLER: Port 8080: listen EADDRINUSE` | Port belegt | Anderen `PORT` oder `PISTENPLAN_PORT` wählen |
| `Pistenplan.html passt nicht zu quelle/` | Nicht neu gebaut oder Zeilenenden verändert | `npm run bauen`. Unter Windows sorgt `.gitattributes` für die richtigen Zeilenenden |
| `Bitte PISTENPLAN_PASSWORT setzen` | `.env` fehlt oder ist leer | `.env.example` kopieren und ausfüllen |
| `Kein passender Browser gefunden` | Chrome oder Edge fehlt | Installieren oder `PISTENPLAN_CHROME` setzen |
| `In … kann nicht geschrieben werden` | Falsche Rechte am Datenordner | Ordner dem genannten Benutzer geben |

Weitere Fehler stehen unter [Fehlerbehebung](18_TROUBLESHOOTING.md).
