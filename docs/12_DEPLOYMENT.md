# Hosting, Deployment und Infrastruktur

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Installation](11_INSTALLATION.md) · weiter: [Externe Dienste](13_EXTERNAL_SERVICES.md)
<!-- /nur-web -->

## Infrastruktur

![Infrastruktur beim Betreiber](diagrams/rendered/hosting.svg)

| Bestandteil | Stand | Einzelheiten |
| --- | --- | --- |
| Quellcode | nachweislich vorhanden | GitHub, öffentliches Repository, Branch `main` |
| Prüfung und Veröffentlichung | nachweislich vorhanden | GitHub Actions, `.github/workflows/pruefen.yml` |
| Image-Ablage | nachweislich vorhanden | `ghcr.io/blackefect/cobigolf-pistenplan`, öffentlich, amd64 und arm64 |
| Gerät für den Betrieb | nicht dokumentiert | Welches Gerät der Inhaber nutzt, steht nicht im Repository |
| Domain, DNS, SSL-Zertifikat | nicht dokumentiert | Im Repository ist keine Domain eingetragen |
| Reverse Proxy | empfohlen für das Internet | Beispiel für Caddy in der [README](../README.md#aus-dem-internet-erreichbar-machen) |
| CDN, Cloud-Dienste | nicht vorhanden | – |
| Monitoring, Fehlerüberwachung | nicht vorhanden | Nur Healthcheck und Protokoll von Docker |
| Verfügbarkeit | keine Vorgabe bekannt | Neustart nach Absturz durch `restart: unless-stopped` |

## Hosting

### Container

| Eigenschaft | Wert | Festgelegt in |
| --- | --- | --- |
| Basis | `node:24-alpine` | `Dockerfile` |
| Benutzer | `node`, UID 1000, ohne Root-Rechte | `Dockerfile` |
| Dateisystem | nur lesbar, beschreibbar ist allein `/daten` | `read_only: true` in `docker-compose.yml` |
| Rechte | alle entzogen, keine neuen möglich | `cap_drop`, `security_opt` |
| Port | 8080 im Container | `Dockerfile` |
| Volume | `pistenplan_daten`, eingehängt unter `/daten` | `docker-compose.yml` |
| Neustart | außer nach manuellem Anhalten immer | `docker-compose.yml` |
| Gesundheit | alle 30 Sekunden, drei Fehlversuche | `Dockerfile` |

### Speicherorte

| Ort | Inhalt |
| --- | --- |
| `/daten/pistenplan.sqlite` | Datenbank |
| `/daten/sicherungen/pistenplan-JJJJ-MM-TT.sqlite` | Tägliche Kopien, 14 Tage |
| `/daten/sicherungen/vorher-….sqlite` | Stand vor dem Einspielen, die letzten fünf |
| `/daten/alt-pistenplan.json`, `/daten/alt-sicherungen/` | Nur nach dem Umstieg von Version 1.1 |

### Protokoll und Überwachung

```bash
docker compose logs --tail 50
docker compose logs -f                                    # laufend mitlesen
docker inspect --format '{{.State.Health.Status}}' $(docker compose ps -q pistenplan)
```

Das Protokoll nennt Anmeldungen mit Benutzername und Netzwerkadresse, Speichern, Umstiege und Fehler. Docker begrenzt seine Größe ohne weitere Einstellung nicht. Für lange Laufzeiten empfiehlt sich eine Begrenzung in der Docker-Konfiguration des Geräts.

### Leistung

Der Server antwortete bei einer lokalen Messung auf `/` in rund einer Millisekunde. Der erste Besuch überträgt gut 1 MB, jeder weitere wenige Kilobyte. Eine Anmeldung kostet absichtlich spürbar Rechenzeit, auf dem Messrechner rund 0,1 Sekunden.

## Build und Veröffentlichung

![Ablauf in GitHub Actions](diagrams/rendered/cicd.svg)

| Schritt | Was geschieht |
| --- | --- |
| `pruefen` | Servertests in `node:24-alpine`, Start ohne Passwort muss scheitern, Container von außen prüfen, Neustart mit neuem Passwort, beschädigte Datenbank nach Anleitung ersetzen |
| `veroeffentlichen` | Nur auf `main`: Image für amd64 und arm64 bauen und hochladen |
| `abrufen` | Image ohne Anmeldung holen, wie es Portainer tut, und einmal anmelden |

**Marken am Image:** `latest` zeigt immer auf den letzten erfolgreichen Stand von `main`. Eine Versionsnummer wie `1.8.0` vergibt der Ablauf nur, wenn es sie noch nicht gibt. Eine veröffentlichte Version ändert sich also nie.

> [!WARNING]
> Jeder Push auf `main` ist eine Veröffentlichung. Wer `latest` nutzt, bekommt den neuen Stand beim nächsten `docker compose up -d`. Größere Arbeiten gehören deshalb auf einen eigenen Branch.

## Erstmaliges Deployment

1. Docker mit Compose auf dem Gerät installieren.
2. Ordner anlegen und die Compose-Datei holen:

   ```bash
   mkdir pistenplan && cd pistenplan
   curl -fLO https://raw.githubusercontent.com/blackefect/cobigolf-pistenplan/main/docker-compose.yml
   curl -fL -o .env https://raw.githubusercontent.com/blackefect/cobigolf-pistenplan/main/.env.example
   ```

3. In `.env` bei `PISTENPLAN_PASSWORT` ein eigenes Passwort eintragen.
4. Starten und prüfen:

   ```bash
   docker compose up -d
   docker compose logs --tail 5
   ```

5. `http://ADRESSE-DES-GERÄTS:8080` öffnen, als `admin` anmelden, Benutzer anlegen, Copyright eintragen.
6. Eine erste Sicherung herunterladen und an einem zweiten Ort ablegen.

Mit Portainer geht es ohne Kommandozeile, siehe [README](../README.md#mit-portainer).

## Bestehende Installation aktualisieren

1. Sicherung herunterladen (Admin, „Sicherung“).
2. Neues Image holen:
   - **Kommandozeile:** `docker compose up -d`
   - **Portainer:** Stack öffnen, „Update the stack“, „Re-pull image“ einschalten
3. `docker compose logs --tail 10` ansehen.
4. Seite im Browser neu laden und die Punkte unter [Nach dem Update](26_CHECKLISTS.md#nach-dem-update) prüfen.

Die Unterbrechung dauert so lange wie der Neustart des Containers. Offene Entwürfe in Browsern bleiben erhalten.

## Neue Funktionen veröffentlichen

![Vom Ändern bis zum Update](diagrams/rendered/veroeffentlichen.svg)

1. Auf einem Branch ändern, `npm run bauen` und `npm run pruefen` ausführen.
2. Version in `package.json` erhöhen, `CHANGELOG.md` und die Dokumentation ergänzen.
3. Branch hochladen, Pull Request öffnen. GitHub prüft ihn, veröffentlicht aber nichts.
4. In `main` übernehmen. Danach veröffentlicht GitHub das Image.
5. Im Reiter „Actions“ prüfen, dass alle drei Jobs grün sind.

Die Regeln für Versionsnummern stehen unter [Git-Workflow](22_GIT_WORKFLOW.md#versionsnummern).

## Vorherige Version wiederherstellen

**Beim Betreiber, ohne den Code anzufassen:** In `.env` oder Portainer eine feste Version eintragen und neu starten.

```bash
# .env: PISTENPLAN_VERSION='1.7.0'
docker compose up -d
```

Das geht, solange die Datenbank denselben Aufbau hat. Bisher haben alle Versionen ab 1.2 den Aufbau 1. Hebt eine künftige Version ihn an, vorher eine Sicherung aus der alten Version bereithalten.

**Im Code, damit `latest` wieder stimmt:**

```bash
git switch main && git pull
git revert COMMIT          # legt einen neuen Commit an, der die Änderung zurücknimmt
npm run bauen && npm run pruefen
git push                   # veröffentlicht den korrigierten Stand
```

## Umzug auf einen anderen Server

1. Auf dem alten Gerät eine Sicherung herunterladen.
2. Auf dem neuen Gerät das [erstmalige Deployment](#erstmaliges-deployment) ausführen.
3. Dort als `admin` anmelden, „Sicherung“, „Sicherung einspielen“.
4. Neu anmelden, jetzt mit den Passwörtern aus der Sicherung.
5. Plan, Benutzer und Copyright prüfen, dann den alten Container beenden: `docker compose down` (**ohne** `-v`).

## Anderer Hosting-Anbieter

Der Pistenplan läuft überall, wo ein Container mit dauerhaftem Speicher laufen kann. Nötig sind:

- ein Volume oder Ordner unter `/daten`, der Neustarts übersteht und UID 1000 gehört
- die Umgebungsvariable `PISTENPLAN_PASSWORT`
- Port 8080 des Containers hinter einem HTTPS-Zugang, dazu `PISTENPLAN_PROXY=1`
- genau **eine** laufende Instanz

Nicht geeignet sind Plattformen ohne dauerhaften Speicher. Dort gehen alle Änderungen beim nächsten Neustart verloren. Mehr unter [Migration](23_MIGRATION.md).

## Wiederherstellung nach einem Ausfall

Die vollständige Anleitung mit allen Szenarien steht unter [Backup und Wiederherstellung](21_BACKUP_AND_RESTORE.md). Kurzfassung: Docker einrichten, Compose-Datei und Passwort setzen, starten, letzte Sicherung einspielen.
