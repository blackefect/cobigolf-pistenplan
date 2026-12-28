# Pistenplan Cobigolf Essen-Vogelheim

Interaktiver Pistenplan der Anlage mit Lageplan, allen 18 Bahnen, Läufen, Bällen und Notizen. Läuft als Docker-Container.

- **Ansehen** kann den Plan jeder, der die Adresse kennt.
- **Ändern** kann nur, wer ein Benutzerkonto hat. Der kleine Knopf „Admin“ oben rechts öffnet die Anmeldung und danach die Verwaltung.
- **Gespeichert** wird alles in einer SQLite-Datenbank: Pistenplan, Fassungen, Benutzer und Copyright. Dafür ist kein weiterer Container nötig.

## Inhalt

- [Einrichten](#einrichten): [Portainer](#mit-portainer), [Kommandozeile](#auf-der-kommandozeile), [Anmelden](#anmelden)
- [Updates holen](#updates-holen)
- [Als PDF herunterladen](#als-pdf-herunterladen)
- [Verwaltung](#verwaltung)
- [Einstellungen](#einstellungen)
- [Wenn etwas nicht klappt](#wenn-etwas-nicht-klappt)
- [Aus dem Internet erreichbar machen](#aus-dem-internet-erreichbar-machen)
- [Daten und Sicherung](#daten-und-sicherung)
- [Weiterentwickeln](#weiterentwickeln)
- [Technische Dokumentation](#technische-dokumentation)
- [Quellen](#quellen)

## Einrichten

Du brauchst nur [Docker](https://docs.docker.com/get-started/get-docker/) und die Datei [`docker-compose.yml`](docker-compose.yml). Das fertige Image liegt bei GitHub unter `ghcr.io/blackefect/cobigolf-pistenplan` und läuft auf PC, Server, NAS und Raspberry Pi (amd64 und arm64).

### Mit Portainer

1. „Stacks“, „Add stack“, als Namen `pistenplan` eintragen.
2. Unter „Web editor“ den Inhalt der [`docker-compose.yml`](https://raw.githubusercontent.com/blackefect/cobigolf-pistenplan/main/docker-compose.yml) einfügen. Oder „Repository“ wählen und `https://github.com/blackefect/cobigolf-pistenplan` eintragen, bei „Repository reference“ `refs/heads/main`.
3. Unter „Environment variables“ `PISTENPLAN_PASSWORT` anlegen, mindestens 8 Zeichen, ohne Anführungszeichen. Ist Port 8080 schon belegt, zusätzlich `PISTENPLAN_PORT`, zum Beispiel `8090`.
4. „Deploy the stack“.

Dockge, Synology Container Manager und ähnliche Programme gehen genauso: Compose-Datei einfügen und die Werte als Umgebungsvariablen oder in der `.env` des Stacks setzen.

### Auf der Kommandozeile

1. Die Dateien `docker-compose.yml` und `.env.example` in einen Ordner legen, zum Beispiel so:

       git clone https://github.com/blackefect/cobigolf-pistenplan.git
       cd cobigolf-pistenplan

2. `.env.example` als `.env` kopieren und bei `PISTENPLAN_PASSWORT` zwischen den Anführungszeichen ein Passwort eintragen, mindestens 8 Zeichen.
3. Starten:

       docker compose up -d

Die `.env` bleibt auf deinem Rechner. Git nimmt sie nicht auf, und Updates ändern sie nicht.

### Anmelden

Im Browser `http://localhost:8080` öffnen, von anderen Geräten mit der IP-Adresse des Rechners. Oben rechts auf „Admin“ klicken und als `admin` mit dem Passwort anmelden.

## Updates holen

- **Portainer:** Stack öffnen, „Editor“, „Update the stack“ und dabei „Re-pull image“ einschalten. Bei einem Stack aus dem Repository: „Pull and redeploy“.
- **Kommandozeile:** `docker compose up -d` holt das neueste Image. Mit `git pull` davor kommt auch eine geänderte Compose-Datei an.

Benutzer, Einstellungen und alle gespeicherten Änderungen bleiben erhalten.

Wer nicht automatisch die neueste Fassung möchte, setzt `PISTENPLAN_VERSION`, zum Beispiel auf `1.8.0`. Alle veröffentlichten Versionen stehen beim [Image](https://github.com/blackefect/cobigolf-pistenplan/pkgs/container/cobigolf-pistenplan).

### Umstieg von Version 1.6 oder älter

Untertitel gibt es nicht mehr, weder bei den Bahnen noch im Kopf der Seite oder im PDF. Auch bereits gespeicherte werden nicht mehr angezeigt.

### Umstieg von Version 1.5 oder älter

Hatten zwei Schläge einer Bahn dieselbe Farbe, bekommt der zweite beim Anzeigen automatisch eine freie. Gestrichelte Stücke erscheinen durchgezogen. Dauerhaft gespeichert wird beides mit dem nächsten Speichern.

### Umstieg von Version 1.4 oder älter

`git pull` und `docker compose up -d` genügen, die Daten bleiben im selben Volume `pistenplan_daten`. Wer dabei von der Kommandozeile zu Portainer wechselt, beendet vorher den alten Container mit `docker compose down` (**ohne** `-v`) und legt dann den Stack wie oben an.

Die aus dem Video gemessenen Linien („Im Video“, „Video 1“, „Video 2“) gehören nicht mehr zum Plan. Der erste Start entfernt sie aus dem gespeicherten Stand. Von Hand umgezeichnete bleiben. Der bisherige Stand steht im Fenster „Admin“ unter „Fassungen“ und lässt sich zurückholen.

### Umstieg von Version 1.1 oder älter

`git pull` und `docker compose up -d` genügen. Beim ersten Start kommen der gespeicherte Plan und alle Sicherungen in die Datenbank, die alten Dateien bleiben als `alt-pistenplan.json` und `alt-sicherungen` im Datenordner liegen. Danach:

- Anmelden als `admin` mit dem Passwort aus der `.env`.
- Die versteckte Seite gibt es nicht mehr, `/bearbeiten` führt zur normalen Seite. Die Zeile `PISTENPLAN_BEARBEITEN` in der `.env` kannst du löschen.
- Gibt es noch keine `.env`, sondern eine `passwort.txt`: `.env.example` als `.env` kopieren und das Passwort dort eintragen.

## Als PDF herunterladen

Der Knopf „PDF“ oben auf der Seite lädt den ganzen Pistenplan als PDF im Format A4 herunter, auch ohne Anmeldung:

- Seite 1: Lageplan mit Spielspuren und Verzeichnis der Bahnen
- Danach alle Bahnen, bis zu sechs auf einer Seite, mit Zeichnung, Läufen, Ablegepunkten, Richtung, Bällen und Notizen
- Copyright, Links und Quellen unter dem Lageplan oder am Ende

Bahnen mit sehr langen Texten bekommen automatisch die volle Breite.

Alle Schläge einer Bahn sind gleich dick gezeichnet und stehen mit allen Angaben gleichwertig untereinander. Laufen zwei ein Stück auf derselben Linie, liegen sie dort nebeneinander, damit keiner den anderen verdeckt. Ein „–“ heißt: Dazu ist nichts eingetragen.

Läufe, die in Übersicht und Karte ausgeblendet sind, stehen mit einer eigenen kleinen Zeichnung in der Tabelle. Das PDF zeigt immer den Stand, der gerade im Browser zu sehen ist. Sind darin noch ungespeicherte Änderungen, steht „Entwurf“ darauf.

Es entsteht im Browser aus Vektoren, bleibt also beim Drucken in jeder Größe scharf. Verzeichnis und Lageplan sind am Bildschirm anklickbar.

## Verwaltung

Der Knopf „Admin“ oben rechts öffnet nach der Anmeldung dieses Fenster:

| Bereich | Was du dort machst | Wer |
| --- | --- | --- |
| Pistenplan | Das Bearbeiten starten: Läufe, Bälle, Ablegepunkte, Notizen, Titel | alle Benutzer |
| Fassungen | Sehen, wer wann gespeichert hat, und eine frühere Fassung zurückholen | alle Benutzer |
| Benutzer | Anlegen, Rolle ändern, sperren, neues Passwort setzen, löschen | Admins |
| Copyright | Text am Seitenende, Links wie Impressum und Datenschutz, weitere Angaben zu den Kartendaten | Admins |
| Sicherung | Die ganze Datenbank herunterladen oder einspielen | Admins |
| Mein Konto | Eigenes Passwort ändern | alle Benutzer |

- **Admins** dürfen alles, **Bearbeiter** ändern nur den Pistenplan. Der letzte Admin lässt sich nicht löschen oder sperren.
- Beim Bearbeiten erscheint oben „Speichern“. Beim nächsten Laden sehen alle die neue Fassung, „Fertig“ beendet das Bearbeiten.
- Jeder Schlag ist eine durchgezogene Linie in einer eigenen Farbe. Farben, die ein anderer Schlag der Bahn schon hat, sind gesperrt.
- Speichern zwei Leute gleichzeitig, fragt der Plan, welche Fassung gelten soll.
- Nach 12 Stunden ohne Zugriff ist eine neue Anmeldung nötig.
- Änderungen aus der einzelnen HTML-Datei holst du beim Bearbeiten über „Mehr“, „Daten aus anderer Datei übernehmen“, „Speichern“ herein.
- Der Hinweis zu Luftbildern und Straßen steht immer unter dem eigenen Copyright-Text, weil die Lizenzen der Kartendaten ihn verlangen. Unter „Weitere Angaben“ ergänzt du ihn um eigene Zeilen, sie erscheinen direkt darunter und auch im PDF.

### Passwort vergessen

Ein Admin setzt es unter „Benutzer“ neu. Kommt kein Admin mehr hinein: bei `PISTENPLAN_PASSWORT` ein **anderes** Passwort als bisher eintragen, in Portainer oder in der `.env`, und neu starten. Es gilt dann für `admin`. Solange der Eintrag gleich bleibt, zählt das im Fenster geänderte Passwort.

## Einstellungen

In Portainer stehen sie unter „Environment variables“, sonst in der `.env`. Nach jeder Änderung in Portainer „Update the stack“ wählen, auf der Kommandozeile `docker compose up -d` ausführen.

| Eintrag | Bedeutung | Standard |
| --- | --- | --- |
| `PISTENPLAN_PASSWORT` | Passwort für den Benutzer `admin`, mindestens 8 Zeichen | keiner, muss gesetzt sein |
| `PISTENPLAN_PORT` | Port auf deinem Rechner | `8080` |
| `PISTENPLAN_PROXY` | `1`, wenn ein Reverse Proxy mit HTTPS davor steht | `0` |
| `PISTENPLAN_VERSION` | Feste Version statt der neuesten, zum Beispiel `1.8.0` | `latest` |

In der `.env` lässt du das Passwort in den einfachen Anführungszeichen stehen, dann sind auch Zeichen wie `$` und `#` erlaubt. Nur `'` und `\` gehen nicht. In Portainer trägst du es ohne Anführungszeichen ein.

## Wenn etwas nicht klappt

Die Meldungen erscheinen beim Start oder mit `docker compose logs`:

| Meldung | Bedeutung |
| --- | --- |
| `Benutzer "admin": Passwort aus PISTENPLAN_PASSWORT übernommen (17 Zeichen).` | Alles gut. Die Meldung kommt beim ersten Start und wenn sich das eingestellte Passwort geändert hat. Stimmt die Zahl nicht mit deinem Passwort überein, fehlen in der `.env` die einfachen Anführungszeichen. |
| `PISTENPLAN_PASSWORT hat nur 6 Zeichen` | Ein längeres Passwort eintragen, dann `docker compose up -d` |
| `Bitte PISTENPLAN_PASSWORT setzen` | In Portainer fehlt die Umgebungsvariable. Sonst fehlt die `.env`, liegt im falschen Ordner oder das Passwort ist leer |
| `Die Datenbank … ist beschädigt` | Der Server startet nicht und ändert nichts. Weiter unter „Daten und Sicherung“ |

## Aus dem Internet erreichbar machen

Nur über HTTPS, sonst geht das Passwort unverschlüsselt durchs Netz. Stelle einen Reverse Proxy davor (Caddy, Traefik, Nginx Proxy Manager) und setze `PISTENPLAN_PROXY='1'`. Läuft der Proxy auf demselben Rechner, setze `PISTENPLAN_PORT='127.0.0.1:8080'`, damit niemand an ihm vorbeikommt. Beispiel für Caddy:

    plan.example.de {
        reverse_proxy 127.0.0.1:8080
    }

Ohne Proxy davor bleibt `PISTENPLAN_PROXY` auf `0`. Sonst lässt sich die Sperre nach falschen Passwörtern umgehen.

## Daten und Sicherung

Alles steht in der Datei `/daten/pistenplan.sqlite` im Docker-Volume `pistenplan_daten`. Sie übersteht Updates und `docker compose down`. **`docker compose down -v` löscht sie.**

- **Fassungen:** Jedes Speichern legt eine neue an, die letzten 200 bleiben erhalten.
- **Tägliche Kopie:** Der Server legt sie unter `/daten/sicherungen` ab und behält 14 Tage.
- **Eigene Sicherung:** im Fenster „Admin“, „Sicherung“, „Sicherung herunterladen“. Am selben Ort spielst du sie wieder ein, auch auf einem anderen Rechner. Die täglichen Kopien passen dort ebenso. Die Datei enthält Benutzernamen und verschlüsselte Passwörter, also nicht weitergeben.

Den ganzen Datenordner in einen Ordner kopieren:

    docker compose cp pistenplan:/daten ./sicherung

Startet der Server wegen einer beschädigten Datenbank nicht mehr, benennst du sie um und spielst danach im Fenster eine Sicherung ein:

    docker compose cp pistenplan:/daten ./sicherung
    docker compose run --rm pistenplan mv /daten/pistenplan.sqlite /daten/pistenplan.kaputt
    docker compose up -d

## Weiterentwickeln

Der Server liegt in `server/`, die Seite in `quelle/`, die Tests in `pruefung/`. `Pistenplan.html` wird aus `quelle/` gebaut und läuft auch allein als Datei. Nach Änderungen in `quelle/` neu bauen und prüfen (Node.js ab Version 22.13):

    npm run bauen
    npm run pruefen

Den Container aus dem eigenen Quelltext bauen und starten:

    docker compose -f docker-compose.yml -f docker-compose.bauen.yml up -d

Jeder Push auf `main` wird von GitHub geprüft und danach als neues Image veröffentlicht, siehe Reiter „Actions“. Regeln für Änderungen stehen in [AGENTS.md](AGENTS.md), alle Versionen in [CHANGELOG.md](CHANGELOG.md).

## Technische Dokumentation

Das vollständige Handbuch gibt es als PDF im Ordner [`docs/pdf/`](docs/pdf/) und hier zum Lesen. Mit `npm ci` und `npm run docs:build` wird das PDF neu erstellt.

| Verstehen | Betreiben | Ändern |
| --- | --- | --- |
| [01 Projektübersicht](docs/01_PROJECT_OVERVIEW.md) | [10 Konfiguration](docs/10_CONFIGURATION.md) | [06 Code-Dokumentation](docs/06_CODE_DOCUMENTATION.md) |
| [02 Funktionsumfang](docs/02_FEATURES.md) | [11 Installation](docs/11_INSTALLATION.md) | [08 Datenbank](docs/08_DATABASE.md) |
| [03 Technologie-Stack](docs/03_TECH_STACK.md) | [12 Hosting und Deployment](docs/12_DEPLOYMENT.md) | [09 Schnittstellen](docs/09_API.md) |
| [04 Architektur](docs/04_ARCHITECTURE.md) | [13 Externe Dienste, Kosten](docs/13_EXTERNAL_SERVICES.md) | [14 Designsystem](docs/14_DESIGN_SYSTEM.md) |
| [05 Projektstruktur](docs/05_PROJECT_STRUCTURE.md) | [16 Sicherheit, Datenschutz](docs/16_SECURITY.md) | [15 Wartung, Änderungsmatrix](docs/15_MAINTENANCE.md) |
| [07 Geschäftslogik](docs/07_BUSINESS_LOGIC.md) | [18 Fehlerbehebung](docs/18_TROUBLESHOOTING.md) | [17 Tests](docs/17_TESTING.md) |
| [19 Bekannte Probleme](docs/19_KNOWN_ISSUES.md) | [21 Backup, Wiederherstellung](docs/21_BACKUP_AND_RESTORE.md) | [22 Git-Workflow](docs/22_GIT_WORKFLOW.md) |
| [20 Architekturentscheidungen](docs/20_ARCHITECTURE_DECISIONS.md) | [23 Migration](docs/23_MIGRATION.md) | [24 Übergabe](docs/24_AI_HANDOVER_GUIDE.md) |
| [25 Glossar](docs/25_GLOSSARY.md) | [26 Checklisten](docs/26_CHECKLISTS.md) | [27 Dokumentation bauen](docs/27_DOCUMENTATION_BUILD.md) |

Dazu [Funktionsverzeichnis](docs/api/FUNKTIONSVERZEICHNIS.md) und [OpenAPI-Beschreibung](docs/api/openapi.yaml).

**Für andere KI-Modelle:** [AI_HANDOVER.md](AI_HANDOVER.md) zum Einlesen, [AI_START_PROMPT.md](AI_START_PROMPT.md) zum Kopieren.

## Quellen

- Lage der Bahnen, Wege und Gebäude: eingemessen aus Luftbildern von 2015, 2018 und 2021, © Regionalverband Ruhr, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0)
- Straßen: © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende
- Spielspuren, Ablegepunkte und Bälle im Ausgangsstand: nach dem Pistenplan „vogelheim_26“ des 1. Essener Cobigolf-Clubs Blau-Gold e. V.
- Schrift: Nunito, SIL Open Font License 1.1, Lizenztext in `quelle/schriften/`. Die `.ttf` sind dieselbe Schrift ohne Hinting, für das PDF umgewandelt
- Farben und Aufbau orientieren sich an der Vereinsseite blau-gold-essen.de. Wappen und Fotos des Vereins sind nicht enthalten
