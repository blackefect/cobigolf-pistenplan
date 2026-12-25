# Pistenplan Cobigolf Essen-Vogelheim

Interaktiver Pistenplan der Anlage mit Lageplan, allen 18 Bahnen, Läufen, Bällen und Notizen. Läuft als Docker-Container.

- **Ansehen** kann den Plan jeder, der die Adresse kennt.
- **Bearbeiten** geht nur auf einer versteckten Seite und nur mit Passwort. Das Passwort prüft der Server.

## Einrichten

Du brauchst [Docker](https://docs.docker.com/get-started/get-docker/) und Git.

1. Projekt holen:

       git clone https://github.com/blackefect/cobigolf-pistenplan.git
       cd cobigolf-pistenplan

2. Im Ordner eine Datei `passwort.txt` anlegen, erste Zeile ist dein Passwort mit mindestens 8 Zeichen. Ohne diese Datei startet der Container nicht.
3. Wenn du Port oder versteckte Adresse ändern willst: `.env.beispiel` als `.env` kopieren und anpassen.
4. Starten:

       docker compose up -d --build

5. Im Browser öffnen:

   - Ansicht für alle: `http://localhost:8080`
   - Bearbeiten: `http://localhost:8080/bearbeiten`

   Von anderen Geräten im Netz steht statt `localhost` die IP-Adresse des Rechners.

`passwort.txt` und `.env` bleiben auf deinem Rechner. Git ignoriert beide.

## Updates holen

    git pull
    docker compose up -d --build

Passwort, Einstellungen und alle gespeicherten Änderungen bleiben erhalten. Auch das Grundbild auffrischen:

    docker compose build --pull
    docker compose up -d

Zu einem früheren Stand zurück: `git log --oneline` ansehen, dann `git checkout <Kennung>` und neu bauen. Mit `git checkout main` geht es wieder zum neuesten Stand.

### Umstieg von der ZIP-Fassung

`passwort.txt` aus dem alten Ordner in den neuen kopieren und dort starten. Der neue Container übernimmt die gespeicherten Daten, weil das Projekt gleich heißt. Eigene Werte für Port und versteckte Adresse kommen in die `.env`.

## Bearbeiten

- Die versteckte Seite öffnen, Passwort eingeben, ändern, „Speichern“. Beim nächsten Laden sehen alle die neue Fassung.
- Die normale Seite zeigt keinen Knopf zum Bearbeiten, auch dann nicht, wenn du angemeldet bist.
- Speichern zwei Leute gleichzeitig, fragt der Plan, welche Fassung gelten soll.
- Nach 12 Stunden ohne Zugriff oder nach einem Neustart des Containers ist eine neue Anmeldung nötig.
- Änderungen aus der einzelnen HTML-Datei holst du über „Mehr“, „Daten aus anderer Datei übernehmen“, „Speichern“ herein.

Was du im Browser änderst, liegt im Docker-Volume und nicht in diesem Repository.

## Einstellungen

In der `.env`, danach `docker compose up -d`:

| Eintrag | Bedeutung | Standard |
| --- | --- | --- |
| `PISTENPLAN_PORT` | Port auf deinem Rechner | `8080` |
| `PISTENPLAN_BEARBEITEN` | Wort der versteckten Adresse | `bearbeiten` |
| `PISTENPLAN_PROXY` | `1`, wenn ein Reverse Proxy mit HTTPS davor steht | `0` |

Das Passwort änderst du in `passwort.txt`, danach `docker compose restart`. Alle bisherigen Anmeldungen sind damit ungültig. Kann der Server die Datei unter Linux nicht lesen, hilft `chmod 644 passwort.txt`.

Ohne Passwortdatei, zum Beispiel in Portainer: statt `PISTENPLAN_PASSWORT_DATEI` die Variable `PISTENPLAN_PASSWORT` setzen und beide `secrets`-Abschnitte weglassen.

## Aus dem Internet erreichbar machen

Nur über HTTPS, sonst geht das Passwort unverschlüsselt durchs Netz. Stelle einen Reverse Proxy davor (Caddy, Traefik, Nginx Proxy Manager) und setze `PISTENPLAN_PROXY=1`. Läuft der Proxy auf demselben Rechner, setze `PISTENPLAN_PORT=127.0.0.1:8080`, damit niemand an ihm vorbeikommt. Beispiel für Caddy:

    plan.example.de {
        reverse_proxy 127.0.0.1:8080
    }

Ohne Proxy davor bleibt `PISTENPLAN_PROXY` auf `0`. Sonst lässt sich die Sperre nach falschen Passwörtern umgehen.

## Daten und Sicherung

Die Daten liegen im Docker-Volume `pistenplan_daten`. Sie überstehen Updates und `docker compose down`. **`docker compose down -v` löscht sie.**

Vor jedem Speichern legt der Server die bisherige Fassung unter `/daten/sicherungen` ab, die letzten 200 bleiben erhalten. Alles in einen Ordner kopieren:

    docker compose cp pistenplan:/daten ./sicherung

Eine ältere Fassung zurückholen: anmelden, „Mehr“, „Daten aus anderer Datei übernehmen“, die gewünschte `.json` aus `sicherung/sicherungen` wählen, „Speichern“.

## Aufbau des Projekts

| Pfad | Inhalt |
| --- | --- |
| `server.mjs` | Server mit Anmeldung, Speichern und Sicherungen, ohne Zusatzpakete |
| `Pistenplan.html` | fertige Seite, läuft auch allein als Datei. Wird aus `quelle/` gebaut |
| `quelle/programm.js`, `quelle/stil.css` | Programm und Aussehen der Seite |
| `quelle/ausgangsstand.json` | mitgelieferte Läufe, Bälle und Texte |
| `quelle/bilder/`, `quelle/stamm.json` | Lageplan, Bahnen und ihre Lage auf der Karte |
| `pruefung/` | automatische Prüfungen des Servers |

Nach Änderungen in `quelle/` neu bauen und prüfen (Node.js ab Version 22):

    npm run bauen
    npm run pruefen

Bei jedem Hochladen baut GitHub den Container und prüft ihn, siehe Reiter „Actions“.

## Quellen

- Lage der Bahnen, Wege und Gebäude: eingemessen aus Luftbildern von 2015, 2018 und 2021, © Regionalverband Ruhr, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0)
- Straßen: © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende
- Spielspuren, Ablegepunkte und Bälle im Ausgangsstand: nach dem Pistenplan „vogelheim_26“ des 1. Essener Cobigolf-Clubs Blau-Gold e. V., „Im Video“ nach dem Videopistenplan 2022
- Schriften: Big Shoulders Stencil und Barlow Semi Condensed, SIL Open Font License 1.1, Lizenztexte in `quelle/schriften/`
