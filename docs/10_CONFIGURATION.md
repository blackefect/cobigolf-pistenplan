# Konfiguration und Umgebungsvariablen

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Schnittstellen](09_API.md) · weiter: [Installation](11_INSTALLATION.md)
<!-- /nur-web -->

## Wo etwas eingestellt wird

| Was | Wo | Wirksam |
| --- | --- | --- |
| Port, Passwort, Proxy, Version | `.env` oder „Environment variables“ in Portainer | nach `docker compose up -d` oder „Update the stack“ |
| Titel, Notizen, Bahnen, Läufe | In der Oberfläche, Admin, „Pistenplan bearbeiten“ | sofort nach dem Speichern |
| Copyright, Links, Zusatz zu den Kartendaten | In der Oberfläche, Admin, „Copyright“ | sofort |
| Benutzer und Rollen | In der Oberfläche, Admin, „Benutzer“ | sofort |
| Farben, Texte der Oberfläche, Bilder | `quelle/`, danach neu bauen | mit der nächsten Version |
| Fristen und Grenzen | Feste Werte im Code, siehe unten | mit der nächsten Version |

## Konfigurationsdateien

| Datei | Zweck |
| --- | --- |
| `docker-compose.yml` | Dienst, Port, Umgebungsvariablen, Volume, Schutzmaßnahmen |
| `docker-compose.bauen.yml` | Ersetzt das fertige Image durch ein selbst gebautes |
| `Dockerfile` | Aufbau des Images |
| `.env` | Persönliche Werte, bleibt lokal |
| `.prettierrc.json` | Formatierung |
| `.github/workflows/pruefen.yml` | Prüfen und veröffentlichen |
| `.github/workflows/dokumentation.yml` | Dokumentation prüfen |
| `docs/templates/kapitel.json` | Aufbau dieses Handbuchs |

## Umgebungen

| Umgebung | Vorhanden? | Beschreibung |
| --- | --- | --- |
| Entwicklung | ja, lokal | `node server/start.mjs` oder ein selbst gebauter Container |
| Test | ja, automatisch | Tests starten eigene Server mit Wegwerfordnern. GitHub Actions baut dafür einen Container |
| Staging | nein | Nicht eingerichtet. Ersatz: ein zweiter Stack mit anderem Namen, Port **und Volume** |
| Produktion | beim Betreiber | Ort und Gerät sind in diesem Repository nicht dokumentiert |

> [!WARNING]
> Ein zweiter Stack mit derselben `docker-compose.yml` benutzt dasselbe Volume `pistenplan_daten`. Für einen Teststand vorher den Volume-Namen und `name: pistenplan` ändern, sonst schreiben zwei Server in eine Datenbank.

## Umgebungsvariablen

### Für den Betrieb

| Variable | Beschreibung | Pflichtfeld | Beispielwert | Herkunft | Verwendungsort |
| --- | --- | --- | --- | --- | --- |
| `PISTENPLAN_PASSWORT` | Startpasswort für den Benutzer `admin`, mindestens 8 Zeichen | ja | `ein-eigenes-Passwort` | selbst ausdenken | `docker-compose.yml`, `server/einstellungen.mjs`, `server/benutzer.mjs` |
| `PISTENPLAN_PORT` | Port auf dem eigenen Gerät, auch mit Adresse wie `127.0.0.1:8080` | nein, Standard `8080` | `8090` | freier Port | nur `docker-compose.yml` |
| `PISTENPLAN_PROXY` | `1`, wenn ein Reverse Proxy mit HTTPS davorsteht | nein, Standard `0` | `1` | eigene Einrichtung | `docker-compose.yml`, `server/einstellungen.mjs`, `server/anmeldung.mjs` |
| `PISTENPLAN_VERSION` | Feste Version statt der neuesten | nein, Standard `latest` | `1.8.0` | Versionsliste des Images | nur `docker-compose.yml` |

### Im Image fest gesetzt

| Variable | Beschreibung | Wert | Verwendungsort |
| --- | --- | --- | --- |
| `PORT` | Port im Container | `8080` | `Dockerfile`, `server/einstellungen.mjs` |
| `PISTENPLAN_DATEN` | Datenordner | `/daten` | `Dockerfile`, `server/einstellungen.mjs` |
| `NODE_ENV` | Üblicher Schalter für Node.js. Der Server wertet ihn nicht aus | `production` | `Dockerfile` |

Wer den Server ohne Docker startet, setzt `PORT` und `PISTENPLAN_DATEN` selbst.

### Nur für Werkzeuge

| Variable | Beschreibung | Verwendungsort |
| --- | --- | --- |
| `PISTENPLAN_CHROME` | Pfad zu Chrome oder Edge, falls er nicht gefunden wird | `scripts/doku/browser.mjs` |
| `COMPOSE_FILE` | Legt in GitHub Actions fest, dass das Image aus dem Quelltext gebaut wird | `.github/workflows/pruefen.yml` |

## Die Datei .env

`.env.example` ist die vollständige Vorlage. Sie als `.env` in denselben Ordner kopieren und das Passwort eintragen:

```bash
cp .env.example .env
```

```ini
PISTENPLAN_PASSWORT='ein-eigenes-Passwort'
PISTENPLAN_PORT='8080'
PISTENPLAN_VERSION='latest'
PISTENPLAN_PROXY='0'
```

- Die einfachen Anführungszeichen bleiben stehen. So sind auch `$`, `#` und Leerzeichen erlaubt. Nur `'` und `\` gehen nicht.
- In Portainer kommen die Werte **ohne** Anführungszeichen in die Felder.
- `.env` steht in `.gitignore` und darf nie eingecheckt werden.

> [!NOTE]
> Bis Version 1.8.0 hieß die Vorlage `.env.beispiel`. Vorhandene `.env`-Dateien bleiben unverändert gültig.

## Zugänge einrichten

API-Schlüssel, Datenbankzugänge und Tokens braucht der Betrieb nicht. Diese Zugänge gibt es:

| Zugang | Anbieter | Wo einrichten | Nötige Berechtigung | Wo hinterlegt | Ändern |
| --- | --- | --- | --- | --- | --- |
| Benutzer `admin` | eigener Server | `PISTENPLAN_PASSWORT` | – | `.env` oder Portainer, abgeleitet in der Datenbank | Anderen Wert eintragen und neu starten, oder im Fenster „Mein Konto“ |
| Weitere Benutzer | eigener Server | Admin, „Benutzer“ | Admin | Datenbank | Admin, „Neues Passwort“ |
| Repository | GitHub | github.com, Einstellungen des Repositories | Schreibrecht auf `blackefect/cobigolf-pistenplan` | auf dem Rechner des Entwicklers | GitHub-Konto, „Settings“, „Developer settings“ |
| Image hochladen | GitHub Actions | automatisch | `packages: write`, steht in `pruefen.yml` | `GITHUB_TOKEN`, erzeugt GitHub je Lauf | nicht nötig |
| Image herunterladen | ghcr.io | nicht nötig | keine, das Image ist öffentlich | – | – |

## Feste Werte im Code

| Wert | Bedeutung | Name | Datei |
| --- | --- | --- | --- |
| 12 Stunden | Ruhezeit, danach neu anmelden | `RUHEZEIT` | `server/anmeldung.mjs` |
| 5 Versuche | frei, danach Pause | `FREIE_VERSUCHE` | `server/anmeldung.mjs` |
| 8 Zeichen | kürzestes Passwort | `MINDESTLAENGE` | `server/passwort.mjs` |
| 200 Fassungen | bleiben erhalten | `BEHALTEN` | `server/ablage.mjs` |
| 14 Tage | tägliche Kopien | `TAGE` | `server/sicherung.mjs` |
| 5 Kopien | vor dem Einspielen | `VORHER` | `server/sicherung.mjs` |
| 4 MB, 200 MB | größter Plan, größte Sicherung | `PLAN_MAX`, `SICHERUNG_MAX` | `server/start.mjs` |
| 200 mm | ab dieser Höhe volle Breite im PDF | `k.h > 200` | `quelle/pdf.js` |
| 7 Farben | für Schläge | `FARBEN` | `quelle/programm.js` |
