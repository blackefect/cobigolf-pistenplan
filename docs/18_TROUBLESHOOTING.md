# Fehleranalyse und Troubleshooting

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Tests](17_TESTING.md) · weiter: [Bekannte Probleme](19_KNOWN_ISSUES.md)
<!-- /nur-web -->

## Schnelle Diagnose

```bash
docker compose ps                        # läuft der Container, ist er "healthy"?
docker compose logs --tail 50            # was meldet der Server?
curl -i http://localhost:8080/gesund     # antwortet er?
docker compose config                    # welche Werte kommen wirklich an? (zeigt das Passwort!)
```

> [!WARNING]
> `docker compose config` zeigt das Passwort im Klartext. Die Ausgabe nicht weitergeben.

## Fehlerübersicht

<!-- quer -->
| Fehlerbild | Mögliche Ursache | Diagnose | Lösung | Betroffene Dateien |
| --- | --- | --- | --- | --- |
| `Bitte PISTENPLAN_PASSWORT setzen` beim Start | `.env` fehlt, liegt im falschen Ordner oder der Wert ist leer | `docker compose config` | `.env.example` als `.env` kopieren und ausfüllen, in Portainer die Variable anlegen | `docker-compose.yml`, `.env` |
| `PISTENPLAN_PASSWORT hat nur … Zeichen` | Passwort kürzer als 8 Zeichen | Protokoll | Längeres eintragen und neu starten | `server/benutzer.mjs` |
| „Name oder Passwort stimmt nicht“, obwohl es stimmt | Anführungszeichen in der `.env` fehlen, `$` oder `#` wurden verschluckt | Protokoll nennt beim Übernehmen die Zahl der Zeichen | Passwort in einfache Anführungszeichen setzen | `.env` |
| Neues Passwort in der `.env` gilt nicht | Container nicht neu angelegt | Zeile „Passwort … übernommen“ fehlt | `docker compose up -d`, nicht nur `restart` | `server/benutzer.mjs` |
| „Zu viele Versuche“ | Bremse nach fünf Fehlversuchen | Wartezeit steht in der Meldung | Warten. Hinter einem Proxy `PISTENPLAN_PROXY=1` setzen | `server/anmeldung.mjs` |
| „Es gibt noch keinen Admin“ | Kein gültiges Startpasswort beim ersten Start | Protokoll | Passwort setzen und neu starten | `server/benutzer.mjs` |
| Anmeldung klappt, danach sofort wieder abgemeldet | Browser verwirft den Cookie, etwa bei `Secure` ohne HTTPS | Entwicklerwerkzeuge, „Cookies“ | Proxy muss `X-Forwarded-Proto: https` nur bei HTTPS setzen | `server/anmeldung.mjs` |
| `Die Datenbank … ist beschädigt` | Datenträgerfehler oder abgebrochenes Kopieren | Protokoll | [Beschädigte Datenbank](21_BACKUP_AND_RESTORE.md#szenario-5-beschädigung-der-datenbank) | `server/datenbank.mjs` |
| `Die Datenbank stammt von einer neueren Fassung` | Ältere Version nach einem Update gestartet | Protokoll | Neue Version nutzen oder Sicherung der alten Version einspielen | `server/datenbank.mjs` |
| `In /daten kann nicht geschrieben werden` | Eingehängter Ordner gehört nicht UID 1000 | `ls -ln` auf dem Gerät | `sudo chown -R 1000:1000 ORDNER` | `server/start.mjs` |
| „Der Server kann im Datenordner nicht schreiben“ beim Speichern | Datenträger voll | `df -h` | Platz schaffen, der Entwurf bleibt im Browser | `server/start.mjs` |
| Port belegt | Anderes Programm nutzt 8080 | `docker compose ps`, Meldung `address already in use` | `PISTENPLAN_PORT` ändern | `docker-compose.yml` |
| Seite nach Update unverändert | Altes Image oder alte Seite im Browser | Bild in `docker compose images` vergleichen | „Re-pull image“, danach Seite neu laden | – |
| `denied` oder `unauthorized` beim Laden des Images | Image nicht öffentlich oder Name falsch | `docker pull ghcr.io/blackefect/cobigolf-pistenplan:latest` | Sichtbarkeit des Pakets auf GitHub prüfen | `docker-compose.yml` |
| Daten nach Neuanlage weg | Anderes Volume, oder `docker compose down -v` | `docker volume ls` | Sicherung einspielen | `docker-compose.yml` |
| „Es gibt eine neuere Fassung“ | Jemand hat zwischendurch gespeichert | – | Im Fenster wählen, siehe [Ablauf](07_BUSINESS_LOGIC.md#ablauf-bearbeiten-und-speichern) | `server/ablage.mjs` |
| Änderung verschwindet nach dem Speichern | Feld fehlt in der Prüfung des Servers | `GET /api/plan` ansehen | In `pruefeLauf` ergänzen | `server/plan.mjs` |
| Seite bleibt leer | Fehler im Programm oder JavaScript aus | Konsole des Browsers (F12) | Meldung lesen. Häufig: doppelter Name nach Änderung in `quelle/` | `quelle/programm.js` |
| `Pistenplan.html passt nicht zu quelle/` | Nicht neu gebaut | `npm run pruefen` | `npm run bauen` und mit einchecken | `quelle/bauen.mjs` |
| `Bild … enthält Bausteine, die das PDF nicht kennt` | SVG aus einem Zeichenprogramm | Meldung nennt die Bausteine | SVG vereinfachen, Stile in Merkmale umwandeln | `quelle/bilder/` |
| „Das PDF ließ sich nicht erstellen“ | Fehler in `pdf.js` | Konsole des Browsers | Meldung lesen, mit Ausgangsstand gegenprüfen | `quelle/pdf.js` |
| Linie liegt neben der Bahn | Bild und Stammdaten passen nicht zusammen | `vb` mit `viewBox` vergleichen | Werte in `quelle/stamm.json` angleichen | `quelle/stamm.json` |
| GitHub: Job `pruefen` rot | Test oder Container fehlerhaft | Reiter „Actions“, Lauf öffnen | Schritt lokal nachstellen | `.github/workflows/pruefen.yml` |
| GitHub: Job `veroeffentlichen` rot, `denied` | Rechte auf das Paket fehlen | Protokoll des Laufs | Paketeinstellungen auf GitHub: Repository muss schreiben dürfen | `.github/workflows/pruefen.yml` |
| `npm run docs:pruefen` meldet Fehler | Dokumentation passt nicht mehr zum Code | Liste lesen | Genannte Stelle anpassen | `docs/` |

## Protokolle finden und lesen

| Umgebung | Ort |
| --- | --- |
| Docker | `docker compose logs`, in Portainer „Logs“ am Container |
| Ohne Docker | Ausgabe des Programms im Terminal |
| Browser | F12, Reiter „Konsole“ und „Netzwerk“ |
| GitHub | Reiter „Actions“, Lauf, Job, Schritt |

Jede Zeile beginnt mit der Uhrzeit in UTC. Bedeutung der wichtigsten Zeilen:

| Zeile | Bedeutung |
| --- | --- |
| `Pistenplan läuft auf Port 8080` | Start war erfolgreich |
| `Benutzer "admin": Passwort aus PISTENPLAN_PASSWORT übernommen (17 Zeichen).` | Erster Start oder geänderter Eintrag |
| `Angemeldet: … von …` | Erfolgreiche Anmeldung |
| `Anmeldung von … abgelehnt: …` | Fehlversuch oder Sperre |
| `Pistenplan gespeichert: …` | Neue Fassung |
| `ACHTUNG: …` | Etwas hat nicht geklappt, der Server läuft weiter |
| `FEHLER PUT /api/plan …` | Unerwarteter Fehler, der Benutzer sah nur eine allgemeine Meldung |
| `FEHLER beim Start: …` | Server beendet sich |
| `Beende (SIGTERM).` | Normales Beenden |

## Debugging

- **Server:** `node --inspect server/start.mjs` starten und in Chrome `chrome://inspect` öffnen.
- **Oberfläche:** Entwicklerwerkzeuge des Browsers. Am Server heißt die Datei `programm.….js` und ist unverändert lesbar.
- **Alle Umgebungsvariablen eines Containers:** `docker compose exec pistenplan env` (zeigt das Passwort).

Eine ausführlichere Protokollstufe gibt es nicht. Zum Eingrenzen vorübergehend `sag()` im Server ergänzen.

## Fehler nachstellen

1. Sicherung oder Plan der betroffenen Installation holen, mit Einverständnis des Betreibers.
2. Lokal mit einem leeren Datenordner starten und einspielen.
3. Schritte wiederholen, Konsole und Protokoll mitlesen.
4. Einen Test schreiben, der den Fehler zeigt, dann beheben.

## Änderungen rückgängig machen

| Was | Wie |
| --- | --- |
| Änderung am Plan | „Rückgängig“ oder „Fassungen“, „Zurückholen“ |
| Nicht eingecheckte Codeänderung an einer Datei | `git restore DATEI` (verwirft sie endgültig) |
| Eingecheckte Änderung | `git revert COMMIT` |
| Veröffentlichte Version | `PISTENPLAN_VERSION` auf die vorige setzen, siehe [Deployment](12_DEPLOYMENT.md#vorherige-version-wiederherstellen) |
