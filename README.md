# Pistenplan Cobigolf Essen-Vogelheim

Interaktiver Pistenplan der Anlage mit Lageplan, allen 18 Bahnen, Läufen, Bällen und Notizen. Läuft als Docker-Container.

- **Ansehen** kann den Plan jeder, der die Adresse kennt.
- **Ändern** kann nur, wer ein Benutzerkonto hat. Der kleine Knopf „Admin“ oben rechts öffnet die Anmeldung und danach die Verwaltung.
- **Gespeichert** wird alles in einer SQLite-Datenbank: Pistenplan, Fassungen, Benutzer und Copyright. Dafür ist kein weiterer Container nötig.

## Einrichten

Du brauchst [Docker](https://docs.docker.com/get-started/get-docker/) und Git.

1. Projekt holen:

       git clone https://github.com/blackefect/cobigolf-pistenplan.git
       cd cobigolf-pistenplan

2. Vorlage für die Einstellungen kopieren:

       cp .env.beispiel .env

3. Die Datei `.env` öffnen und bei `PISTENPLAN_PASSWORT` zwischen den Anführungszeichen ein Passwort eintragen, mindestens 8 Zeichen. Es gilt für den ersten Benutzer `admin`.
4. Starten:

       docker compose up -d

5. Im Browser `http://localhost:8080` öffnen, oben rechts auf „Admin“ klicken und als `admin` mit diesem Passwort anmelden.

   Von anderen Geräten im Netz steht statt `localhost` die IP-Adresse des Rechners.

Die `.env` bleibt auf deinem Rechner. Git nimmt sie nicht auf, und Updates ändern sie nicht.

## Updates holen

    git pull
    docker compose up -d

Benutzer, Einstellungen und alle gespeicherten Änderungen bleiben erhalten. Auch das Grundbild auffrischen:

    docker compose build --pull
    docker compose up -d

Zu einem früheren Stand zurück: `git log --oneline` ansehen, dann `git checkout <Kennung>` und `docker compose up -d`. Mit `git checkout main` geht es wieder zum neuesten Stand.

### Umstieg von Version 1.1 oder älter

`git pull` und `docker compose up -d` genügen. Beim ersten Start kommen der gespeicherte Plan und alle Sicherungen in die Datenbank, die alten Dateien bleiben als `alt-pistenplan.json` und `alt-sicherungen` im Datenordner liegen. Danach:

- Anmelden als `admin` mit dem Passwort aus der `.env`.
- Die versteckte Seite gibt es nicht mehr, `/bearbeiten` führt zur normalen Seite. Die Zeile `PISTENPLAN_BEARBEITEN` in der `.env` kannst du löschen.
- Gibt es noch keine `.env`, sondern eine `passwort.txt`: `.env.beispiel` als `.env` kopieren und das Passwort dort eintragen.

## Als PDF herunterladen

Der Knopf „PDF“ oben auf der Seite lädt den ganzen Pistenplan als PDF im Format A4 herunter, auch ohne Anmeldung:

- Seite 1: Lageplan mit Spielspuren und Verzeichnis der Bahnen
- Danach jede Bahn mit großer Zeichnung, allen Läufen, Ablegepunkten, Richtung, Bällen und Notizen
- Zum Schluss Copyright, Links und Kartenquellen

Läufe, die in Übersicht und Karte ausgeblendet sind, stehen mit einer eigenen kleinen Zeichnung in der Tabelle. Das PDF zeigt immer den Stand, der gerade im Browser zu sehen ist. Sind darin noch ungespeicherte Änderungen, steht „Entwurf“ darauf.

Es entsteht im Browser aus Vektoren, bleibt also beim Drucken in jeder Größe scharf. Verzeichnis und Lageplan sind am Bildschirm anklickbar.

## Verwaltung

Der Knopf „Admin“ oben rechts öffnet nach der Anmeldung dieses Fenster:

| Bereich | Was du dort machst | Wer |
| --- | --- | --- |
| Pistenplan | Das Bearbeiten starten: Läufe, Bälle, Ablegepunkte, Notizen, Titel | alle Benutzer |
| Fassungen | Sehen, wer wann gespeichert hat, und eine frühere Fassung zurückholen | alle Benutzer |
| Benutzer | Anlegen, Rolle ändern, sperren, neues Passwort setzen, löschen | Admins |
| Copyright | Text am Seitenende und Links wie Impressum und Datenschutz | Admins |
| Sicherung | Die ganze Datenbank herunterladen oder einspielen | Admins |
| Mein Konto | Eigenes Passwort ändern | alle Benutzer |

- **Admins** dürfen alles, **Bearbeiter** ändern nur den Pistenplan. Der letzte Admin lässt sich nicht löschen oder sperren.
- Beim Bearbeiten erscheint oben „Speichern“. Beim nächsten Laden sehen alle die neue Fassung, „Fertig“ beendet das Bearbeiten.
- Speichern zwei Leute gleichzeitig, fragt der Plan, welche Fassung gelten soll.
- Nach 12 Stunden ohne Zugriff ist eine neue Anmeldung nötig.
- Änderungen aus der einzelnen HTML-Datei holst du beim Bearbeiten über „Mehr“, „Daten aus anderer Datei übernehmen“, „Speichern“ herein.
- Der Hinweis zu Luftbildern und Straßen steht immer unter dem eigenen Copyright-Text, weil die Lizenzen der Kartendaten ihn verlangen.

### Passwort vergessen

Ein Admin setzt es unter „Benutzer“ neu. Kommt kein Admin mehr hinein: in der `.env` bei `PISTENPLAN_PASSWORT` ein **anderes** Passwort als bisher eintragen und `docker compose up -d` ausführen. Es gilt dann für `admin`. Solange der Eintrag gleich bleibt, zählt das im Fenster geänderte Passwort.

## Einstellungen

Alles steht in der `.env`. Nach jeder Änderung genügt `docker compose up -d`.

| Eintrag | Bedeutung | Standard |
| --- | --- | --- |
| `PISTENPLAN_PASSWORT` | Passwort für den Benutzer `admin`, mindestens 8 Zeichen | keiner, muss gesetzt sein |
| `PISTENPLAN_PORT` | Port auf deinem Rechner | `8080` |
| `PISTENPLAN_PROXY` | `1`, wenn ein Reverse Proxy mit HTTPS davor steht | `0` |

Lass das Passwort in den einfachen Anführungszeichen stehen, dann sind auch Zeichen wie `$` und `#` erlaubt. Nur `'` und `\` gehen nicht.

In Portainer trägst du dieselben Namen unter „Environment variables“ ein, dort ohne Anführungszeichen.

## Wenn etwas nicht klappt

Die Meldungen erscheinen beim Start oder mit `docker compose logs`:

| Meldung | Bedeutung |
| --- | --- |
| `Benutzer "admin": Passwort aus der .env übernommen (17 Zeichen).` | Alles gut. Die Meldung kommt beim ersten Start und wenn sich das Passwort in der `.env` geändert hat. Stimmt die Zahl nicht mit deinem Passwort überein, fehlen in der `.env` die einfachen Anführungszeichen. |
| `Das Passwort in der .env hat nur 6 Zeichen` | Ein längeres Passwort eintragen, dann `docker compose up -d` |
| `In der Datei .env fehlt das Passwort` | Die `.env` fehlt, liegt im falschen Ordner oder das Passwort ist leer |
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

## Aufbau des Projekts

| Pfad | Inhalt |
| --- | --- |
| `server/start.mjs` | Start und Adressen des Servers, ohne Zusatzpakete |
| `server/einstellungen.mjs` | Einstellungen aus der `.env` |
| `server/datenbank.mjs` | Aufbau der SQLite-Datenbank und spätere Änderungen daran |
| `server/benutzer.mjs`, `server/passwort.mjs` | Benutzerkonten, Rollen, Passwörter |
| `server/anmeldung.mjs` | Anmelden, Sitzungen, Bremse gegen Raten |
| `server/ablage.mjs`, `server/plan.mjs` | Fassungen des Pistenplans, Prüfung der Daten |
| `server/fusszeile.mjs`, `server/sicherung.mjs` | Copyright-Text, Sicherungen |
| `server/seite.mjs`, `server/antworten.mjs` | Auslieferung der Seite |
| `Pistenplan.html` | fertige Seite, läuft auch allein als Datei. Wird aus `quelle/` gebaut |
| `quelle/programm.js`, `quelle/stil.css` | Programm und Aussehen der Seite, die Farben stehen ganz oben in `stil.css` |
| `quelle/verwaltung.js` | Anmeldung und Verwaltungsfenster |
| `quelle/pdf.js`, `quelle/schrift.mjs` | PDF erzeugen, Schriften dafür einlesen |
| `quelle/ausgangsstand.json` | mitgelieferte Läufe, Bälle und Texte |
| `quelle/bilder/`, `quelle/stamm.json` | Lageplan, Bahnen und ihre Lage auf der Karte |
| `pruefung/` | automatische Prüfungen des Servers |

Nach Änderungen in `quelle/` neu bauen und prüfen (Node.js ab Version 22.13):

    npm run bauen
    npm run pruefen

Bei jedem Hochladen baut GitHub den Container und prüft ihn, siehe Reiter „Actions“.

## Quellen

- Lage der Bahnen, Wege und Gebäude: eingemessen aus Luftbildern von 2015, 2018 und 2021, © Regionalverband Ruhr, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0)
- Straßen: © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende
- Spielspuren, Ablegepunkte und Bälle im Ausgangsstand: nach dem Pistenplan „vogelheim_26“ des 1. Essener Cobigolf-Clubs Blau-Gold e. V., „Im Video“ nach dem Videopistenplan 2022
- Schrift: Nunito, SIL Open Font License 1.1, Lizenztext in `quelle/schriften/`. Die `.ttf` sind dieselbe Schrift ohne Hinting, für das PDF umgewandelt
- Farben und Aufbau orientieren sich an der Vereinsseite blau-gold-essen.de. Wappen und Fotos des Vereins sind nicht enthalten
