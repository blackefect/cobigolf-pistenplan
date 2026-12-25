# Pistenplan Cobigolf Essen-Vogelheim

Interaktiver Pistenplan der Anlage mit Lageplan, allen 18 Bahnen, Läufen, Bällen und Notizen. Läuft als Docker-Container.

- **Ansehen** kann den Plan jeder, der die Adresse kennt.
- **Bearbeiten** geht nur auf einer versteckten Seite und nur mit Passwort. Das Passwort prüft der Server.

## Einrichten

Du brauchst [Docker](https://docs.docker.com/get-started/get-docker/) und Git.

1. Projekt holen:

       git clone https://github.com/blackefect/cobigolf-pistenplan.git
       cd cobigolf-pistenplan

2. Vorlage für die Einstellungen kopieren:

       cp .env.beispiel .env

3. Die Datei `.env` öffnen und bei `PISTENPLAN_PASSWORT` zwischen den Anführungszeichen dein Passwort eintragen, mindestens 8 Zeichen. Am besten änderst du dort auch gleich das Wort für die versteckte Seite.
4. Starten:

       docker compose up -d

5. Im Browser öffnen:

   - Ansicht für alle: `http://localhost:8080`
   - Bearbeiten: `http://localhost:8080/bearbeiten` oder dein eigenes Wort

   Von anderen Geräten im Netz steht statt `localhost` die IP-Adresse des Rechners.

Die `.env` bleibt auf deinem Rechner. Git nimmt sie nicht auf, und Updates ändern sie nicht.

## Updates holen

    git pull
    docker compose up -d

Passwort, Einstellungen und alle gespeicherten Änderungen bleiben erhalten. Auch das Grundbild auffrischen:

    docker compose build --pull
    docker compose up -d

Zu einem früheren Stand zurück: `git log --oneline` ansehen, dann `git checkout <Kennung>` und `docker compose up -d`. Mit `git checkout main` geht es wieder zum neuesten Stand.

### Umstieg von einer Fassung mit `passwort.txt`

Das Passwort steht jetzt in der `.env`. Also einmalig `.env.beispiel` als `.env` kopieren, falls es sie noch nicht gibt, dort das Passwort bei `PISTENPLAN_PASSWORT` eintragen und `docker compose up -d` ausführen. Deine gespeicherten Daten bleiben erhalten, `passwort.txt` kannst du löschen.

## Bearbeiten

- Die versteckte Seite öffnen, Passwort eingeben, ändern, „Speichern“. Beim nächsten Laden sehen alle die neue Fassung.
- Die normale Seite zeigt keinen Knopf zum Bearbeiten, auch dann nicht, wenn du angemeldet bist.
- Speichern zwei Leute gleichzeitig, fragt der Plan, welche Fassung gelten soll.
- Nach 12 Stunden ohne Zugriff oder nach einem Neustart des Containers ist eine neue Anmeldung nötig.
- Änderungen aus der einzelnen HTML-Datei holst du über „Mehr“, „Daten aus anderer Datei übernehmen“, „Speichern“ herein.

Was du im Browser änderst, liegt im Docker-Volume und nicht in diesem Repository.

## Einstellungen

Alles steht in der `.env`. Nach jeder Änderung genügt `docker compose up -d`.

| Eintrag | Bedeutung | Standard |
| --- | --- | --- |
| `PISTENPLAN_PASSWORT` | Passwort zum Bearbeiten, mindestens 8 Zeichen | keiner, muss gesetzt sein |
| `PISTENPLAN_BEARBEITEN` | Wort für die versteckte Seite | `bearbeiten` |
| `PISTENPLAN_PORT` | Port auf deinem Rechner | `8080` |
| `PISTENPLAN_PROXY` | `1`, wenn ein Reverse Proxy mit HTTPS davor steht | `0` |

Lass das Passwort in den einfachen Anführungszeichen stehen, dann sind auch Zeichen wie `$` und `#` erlaubt. Nur `'` und `\` gehen nicht. Ein neues Passwort meldet alle ab.

In Portainer trägst du dieselben Namen unter „Environment variables“ ein, dort ohne Anführungszeichen.

## Wenn etwas nicht klappt

Die Meldungen erscheinen beim Start oder mit `docker compose logs`:

| Meldung | Bedeutung |
| --- | --- |
| `Passwort geladen (17 Zeichen).` | Alles gut. Stimmt die Zahl nicht mit deinem Passwort überein, fehlen in der `.env` die einfachen Anführungszeichen. |
| `Das Passwort hat nur 6 Zeichen` | Ein längeres Passwort eintragen, dann `docker compose up -d` |
| `In der Datei .env fehlt das Passwort` | Die `.env` fehlt, liegt im falschen Ordner oder das Passwort ist leer |
| `Bearbeiten: /…` | Unter dieser Adresse liegt die versteckte Seite |

## Aus dem Internet erreichbar machen

Nur über HTTPS, sonst geht das Passwort unverschlüsselt durchs Netz. Stelle einen Reverse Proxy davor (Caddy, Traefik, Nginx Proxy Manager) und setze `PISTENPLAN_PROXY='1'`. Läuft der Proxy auf demselben Rechner, setze `PISTENPLAN_PORT='127.0.0.1:8080'`, damit niemand an ihm vorbeikommt. Beispiel für Caddy:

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
| `server/start.mjs` | Start und Adressen des Servers, ohne Zusatzpakete |
| `server/einstellungen.mjs` | Einstellungen und Passwort aus der `.env` |
| `server/anmeldung.mjs` | Passwortprüfung, Sitzungen, Bremse gegen Raten |
| `server/ablage.mjs`, `server/plan.mjs` | Speichern, Sicherungen, Prüfung der Daten |
| `server/seite.mjs`, `server/antworten.mjs` | Auslieferung der Seite |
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
