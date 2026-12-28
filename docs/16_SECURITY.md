# Sicherheit und Datenschutz

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Wartung](15_MAINTENANCE.md) · weiter: [Tests](17_TESTING.md)
<!-- /nur-web -->

## Authentifizierung

![Anmelden Schritt für Schritt](diagrams/rendered/anmeldung.svg)

| Thema | Umsetzung |
| --- | --- |
| Verfahren | Benutzername und Passwort, geprüft in `server/anmeldung.mjs` |
| Ableitung | scrypt mit N 32768, r 8, p 1, 64 Byte, eigenes Salz je Passwort |
| Mindestlänge | 8 Zeichen, sonst keine Vorgaben |
| Sitzung | Zufälliger Schlüssel mit 256 Bit. In der Datenbank steht nur sein SHA-256 |
| Cookie | `HttpOnly`, `SameSite=Strict`, hinter HTTPS-Proxy zusätzlich `Secure` |
| Dauer | 12 Stunden ohne Zugriff, bei Benutzung verlängert sie sich ohne Obergrenze |
| Bremse | 5 freie Versuche je Netzwerkadresse, danach 15 Sekunden bis 5 Minuten Pause |
| Namen erraten | Unbekannte Namen kosten dieselbe Rechenzeit und liefern dieselbe Meldung |
| Passwort vergessen | Admin setzt ein neues, oder ein anderes `PISTENPLAN_PASSWORT` für `admin` |
| Zwei-Faktor-Anmeldung | nicht vorhanden |

## Rollen und Rechte

| Aktion | Besucher | Bearbeiter | Admin |
| --- | :---: | :---: | :---: |
| Plan ansehen, PDF laden | ja | ja | ja |
| Plan ändern | – | ja | ja |
| Fassungen ansehen und zurückholen | – | ja | ja |
| Einzeldatei laden | – | ja | ja |
| Eigenes Passwort ändern | – | ja | ja |
| Copyright, Links, Zusatz ändern | – | – | ja |
| Benutzer verwalten | – | – | ja |
| Sicherung laden und einspielen | – | – | ja |

Jede Anfrage prüft die Rolle neu, direkt aus der Datenbank. Eine geänderte Rolle oder Sperre wirkt also sofort. Zwei Schutzregeln verhindern das Aussperren: Der letzte aktive Admin lässt sich nicht löschen, sperren oder herabstufen, und niemand kann das eigene Konto löschen.

## Schutzmaßnahmen

| Bereich | Maßnahme | Datei |
| --- | --- | --- |
| Fremde Seiten schreiben im Namen des Benutzers (CSRF) | Pflichtkopf `X-Pistenplan`, `SameSite=Strict` | `server/start.mjs`, `server/anmeldung.mjs` |
| Eingeschleuster Code (XSS) | Texte werden nie als HTML eingesetzt, `<` in JSON wird ersetzt, strenge Content Security Policy | `quelle/programm.js` (`el`), `server/seite.mjs`, `server/antworten.mjs` |
| SQL-Injection | Nur vorbereitete Abfragen mit Platzhaltern. Tabellennamen kommen aus festen Listen | alle Klassen mit `db` |
| Ungültige Daten | Prüfung und Neuaufbau Feld für Feld, Größengrenzen | `server/plan.mjs`, `server/fusszeile.mjs` |
| Gefährliche Links | Nur `https:`, `http:`, `mailto:` | `server/fusszeile.mjs` |
| Einbettung in fremde Seiten | `X-Frame-Options`, `frame-ancestors 'self'` | `server/antworten.mjs` |
| Einblick in Dateien | Datenbank und Sicherungen mit Rechten 600 | `server/datenbank.mjs`, `server/sicherung.mjs` |
| Ausbruch aus dem Container | Kein Root, Dateisystem nur lesbar, keine Sonderrechte | `Dockerfile`, `docker-compose.yml` |
| Lieferkette | Keine Laufzeitpakete, Image nur nach bestandener Prüfung | `package.json`, `.github/workflows/pruefen.yml` |

### Sicherheits-Kopfzeilen

<!-- aus: server/antworten.mjs -->
```js
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; " +
    "connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'self'",
```

`Strict-Transport-Security` setzt der Server nicht. Das gehört in den Reverse Proxy, der HTTPS bereitstellt.

### CORS

Der Server sendet keine CORS-Kopfzeilen. Browser verweigern damit fremden Webseiten den Zugriff auf die Schnittstelle. `GET /api/plan` ist trotzdem öffentlich lesbar, etwa mit `curl`. Das ist gewollt, denn derselbe Inhalt steht auf der Startseite.

## Geheimnisse verwalten

| Geheimnis | Aufbewahrung | Nie |
| --- | --- | --- |
| `PISTENPLAN_PASSWORT` | `.env` auf dem Gerät oder Umgebungsvariable in Portainer | im Repository, in Meldungen, in Bildschirmfotos |
| Benutzerpasswörter | nur abgeleitet in der Datenbank | im Protokoll. Der Server nennt höchstens die Zahl der Zeichen |
| `GITHUB_TOKEN` | erzeugt GitHub je Lauf, verfällt danach | – |
| Sicherungsdateien | verschlüsselter Datenträger oder geschützter Ordner | in Cloud-Ordnern mit Freigabe, im Repository |

Die Datenbank selbst ist nicht verschlüsselt. Wer die Datei lesen kann, sieht Pläne, Benutzernamen und die abgeleiteten Passwörter.

## Datenschutz

Diese Übersicht beschreibt die Technik. Sie ist keine rechtliche Bewertung.

| Daten | Wo | Wie lange | Löschen |
| --- | --- | --- | --- |
| Benutzername, Rolle, Zeitpunkt der letzten Anmeldung | Tabelle `benutzer` | bis zum Löschen | Admin, „Benutzer“, „Löschen“ |
| Name beim Speichern | Tabelle `fassungen` | bis 200 neuere Fassungen folgen | Kein eigener Weg. Verschwindet mit alten Fassungen |
| Sitzungen | Tabelle `sitzungen` | 12 Stunden ohne Zugriff | Abmelden |
| Netzwerkadresse bei Anmeldungen | Protokoll des Containers | bis Docker das Protokoll löscht | Protokoll begrenzen oder Container neu anlegen |
| Netzwerkadresse bei Fehlversuchen | Arbeitsspeicher | rund 1 Stunde | Neustart |
| Tägliche Kopien der Datenbank | `/daten/sicherungen` | 14 Tage | Dateien löschen |
| Entwurf und Kennung der Fassung | `localStorage` im Browser des Benutzers | bis er gelöscht oder verdrängt wird | Websitedaten im Browser löschen |

Gegenüber Besuchern setzt der Server keinen Cookie. Statistik, Werbung und Übertragungen an Dritte gibt es nicht. Schriften und Bilder kommen vom eigenen Server.

Ein vollständiges Löschkonzept, etwa für Namen in alten Fassungen und Sicherungen, ist nicht umgesetzt. Impressum und Datenschutzerklärung muss der Betreiber selbst beurteilen und kann sie unter „Copyright“ als Links eintragen.

## Bestätigte Schwachstellen und Risiken

**Bestätigt** heißt: am Code oder durch Ausprobieren nachgewiesen. Es ist keine Lücke bekannt, über die jemand ohne Konto Daten ändern oder fremde Passwörter lesen kann.

| Punkt | Art | Priorität | Empfehlung |
| --- | --- | --- | --- |
| Ohne HTTPS gehen Passwort und Cookie unverschlüsselt durchs Netz | bestätigt | hoch, sobald der Plan aus dem Internet erreichbar ist | Reverse Proxy mit HTTPS davor |
| `PISTENPLAN_PROXY=1` ohne Proxy: Die Adresse lässt sich fälschen und die Bremse umgehen | bestätigt | hoch bei falscher Einstellung | Nur setzen, wenn der Proxy wirklich davorsteht |
| `PISTENPLAN_PROXY=0` hinter einem Proxy: Alle Besucher teilen eine Adresse, ein Angreifer sperrt damit auch andere aus | bestätigt | mittel | Hinter einem Proxy auf `1` setzen |
| Sitzungen haben keine Höchstdauer | bestätigt | niedrig | Zusätzliche Obergrenze, zum Beispiel 30 Tage |
| Fehlversuche stehen nur im Arbeitsspeicher und beginnen nach einem Neustart von vorn | bestätigt | niedrig | In die Datenbank verlegen |
| Sicherungen liegen im selben Volume wie die Datenbank | bestätigt | hoch für die Verfügbarkeit | Regelmäßig herunterladen |
| Basis-Image und Actions sind nur auf Reihen festgelegt, nicht auf Prüfsummen | bestätigt | mittel | Prüfsummen eintragen oder automatische Updates einrichten |
| `style-src 'unsafe-inline'` erlaubt eingebettete Stile | bestätigt | niedrig | Inline-Stile im Code ersetzen, dann streichen |
| Kein Branch-Schutz auf `main` | bestätigt | mittel | In GitHub „Branch protection“ einschalten |
| Schwachstelle in Node.js oder SQLite | möglich | abhängig vom Einzelfall | Image regelmäßig neu bauen und aktualisieren |

## Sicherheitsproblem melden oder beheben

Einen eigenen Meldeweg gibt es bisher nicht. Bis dahin: keine Einzelheiten in öffentliche Issues schreiben, sondern den Projektinhaber direkt ansprechen. Nach einer Behebung die Version erhöhen, veröffentlichen und die Betreiber um ein Update bitten.
