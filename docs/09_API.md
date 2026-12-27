# APIs und Schnittstellen

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Datenbank](08_DATABASE.md) · weiter: [Konfiguration](10_CONFIGURATION.md)
<!-- /nur-web -->

## Grundlagen

| Thema | Festlegung |
| --- | --- |
| Basisadresse | Adresse der Seite, zum Beispiel `http://localhost:8080`. Eine Versionsnummer in der Adresse gibt es nicht |
| Format | JSON in UTF-8, nur Sicherungen sind SQLite-Dateien |
| Anmeldung | Cookie `pistenplan_sitzung`, gesetzt durch `POST /api/anmelden` |
| Pflichtkopf | `X-Pistenplan: 1` bei allem außer GET. Fehlt er, antwortet der Server mit 415 |
| Inhaltstyp | `Content-Type: application/json`, bei Sicherungen `application/vnd.sqlite3` |
| CORS | Nicht freigegeben. Fremde Webseiten können die Schnittstelle nicht nutzen |
| Fehler | Immer `{"fehler": "lesbarer Text"}`, dazu je nach Fall `warten`, `rev`, `gespeichert` |
| Webhooks | Keine |
| Externe Schnittstellen | Keine. Der Server ruft nichts im Internet auf |
| Wiederholung | Die Oberfläche wiederholt nichts von selbst. Nach einer abgelaufenen Sitzung speichert sie nach dem Anmelden erneut |
| Zeitgrenzen | Kopfzeilen 10 Sekunden, ganze Anfrage 120 Sekunden |

Die maschinenlesbare Beschreibung steht in [`docs/api/openapi.yaml`](api/openapi.yaml) (OpenAPI 3.1).

![Weg einer Anfrage durch den Server](diagrams/rendered/anfrage-lebenszyklus.svg)

## Übersicht der Endpunkte

<!-- quer -->
| Methode | Endpunkt | Funktion | Authentifizierung | Parameter | Rückgabe |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/plan` | Geltende Fassung lesen | keine | – | Plan mit `rev` und `gespeichert` |
| POST | `/api/anmelden` | Anmelden | keine | `name`, `passwort` | `ich`, `rev`, Cookie |
| POST | `/api/abmelden` | Sitzung beenden | keine | – | `{}`, leerer Cookie |
| PUT | `/api/plan` | Plan speichern | Bearbeiter | `basis`, `daten` | `rev`, `gespeichert` |
| PUT | `/api/passwort` | Eigenes Passwort ändern | Bearbeiter | `alt`, `neu` | `{}` |
| GET | `/api/fassungen` | Fassungen auflisten | Bearbeiter | – | `fassungen` |
| POST | `/api/fassungen/{id}` | Fassung zurückholen | Bearbeiter | `id` im Pfad | `rev`, `gespeichert` |
| PUT | `/api/fusszeile` | Copyright, Links, Zusatz speichern | Admin | `text`, `links`, `zusatz` | gespeicherte Werte |
| GET | `/api/benutzer` | Benutzer auflisten | Admin | – | `benutzer` |
| POST | `/api/benutzer` | Benutzer anlegen | Admin | `name`, `passwort`, `rolle` | `benutzer` |
| PUT | `/api/benutzer/{id}` | Rolle, Sperre, Passwort ändern | Admin | `rolle`, `aktiv`, `passwort`, alle wahlfrei | `benutzer` |
| DELETE | `/api/benutzer/{id}` | Benutzer löschen | Admin | `id` im Pfad | `benutzer` |
| GET | `/api/sicherung` | Datenbank herunterladen | Admin | – | SQLite-Datei |
| POST | `/api/sicherung` | Sicherung einspielen | Admin | SQLite-Datei als Inhalt | `{}`, alle werden abgemeldet |

„Bearbeiter“ heißt: jedes angemeldete Konto, also auch Admins. Query-Parameter gibt es nirgends. Alles hinter `?` wird ignoriert.

## Seiten und Dateien

| Methode | Pfad | Funktion | Anmeldung |
| --- | --- | --- | --- |
| GET | `/` | Seite mit aktuellen Daten | keine |
| GET | `/stil.….css`, `/stamm.….js`, `/programm.….js` | Teile der Seite, Name mit Prüfsumme | keine |
| GET | `/gesund` | `gut` mit Code 200, für Docker | keine |
| GET | `/vorlage.html` | Einzeldatei ohne aktuelle Daten, Grundlage für den Download | nötig, sonst 404 |
| GET | `/bearbeiten` | Weiterleitung auf `/`, altes Lesezeichen aus Version 1.1 | keine |

`HEAD` funktioniert überall, wo `GET` eine Seite liefert.

## Statuscodes

| Code | Bedeutung | Wann |
| ---: | --- | --- |
| 200 | Erfolg | immer bei Erfolg, auch beim Anlegen |
| 302 | Weiterleitung | nur `/bearbeiten` |
| 400 | Daten ungültig | Prüfung fehlgeschlagen, JSON unlesbar, keine brauchbare Sicherung |
| 401 | Nicht angemeldet | keine oder abgelaufene Sitzung, falsches Passwort beim Anmelden |
| 403 | Nicht erlaubt | Admin nötig, bisheriges Passwort falsch |
| 404 | Nicht gefunden | unbekannte Adresse, Fassung oder Benutzer |
| 405 | Methode passt nicht | Adresse gibt es, aber nicht mit dieser Methode |
| 409 | Konflikt | veraltete `basis`, Name vergeben, letzter Admin, eigenes Konto löschen |
| 413 | Zu groß | Plan über 4 MB, Sicherung über 200 MB, sonst über 8 kB, Fußzeile über 128 kB |
| 415 | Abgelehnt | Kopf `X-Pistenplan` oder Inhaltstyp fehlt |
| 429 | Zu viele Versuche | Bremse beim Anmelden, Kopf `Retry-After` nennt die Sekunden |
| 500 | Serverfehler | Einzelheiten nur im Protokoll |
| 503 | Nicht eingerichtet | Es gibt keinen Admin |

## Begrenzungen

- **Anmelden:** Nach fünf Fehlversuchen je Adresse 15 Sekunden Pause, bei jedem weiteren doppelt so lang, höchstens 5 Minuten. Höchstens acht Prüfungen laufen gleichzeitig.
- **Andere Endpunkte:** Keine Begrenzung der Häufigkeit. Schreibende Zugriffe brauchen ein Konto.

## Beispiele zu allen Endpunkten

Die Beispiele laufen gegen einen lokalen Server. Antworten sind echte Mitschnitte vom 27. Dezember 2026 mit Beispielbenutzern. Zuerst einmal festlegen:

```bash
B=http://localhost:8080
KOPF=(-H 'X-Pistenplan: 1' -H 'Content-Type: application/json' -b keks.txt -c keks.txt)
```

### POST /api/anmelden

Meldet an und setzt den Cookie. Zuständig: `Anmeldung.anmelden` in `server/anmeldung.mjs`.

```bash
curl "${KOPF[@]}" -d '{"name":"admin","passwort":"DEIN-PASSWORT"}' $B/api/anmelden
```

```json
{ "ich": { "name": "admin", "rolle": "admin" }, "rev": "a81a00313cf5b" }
```

| Fehler | Antwort |
| --- | --- |
| 401 | `{"fehler":"Name oder Passwort stimmt nicht.","warten":0}` |
| 429 | `{"fehler":"Zu viele Versuche.","warten":15}` |
| 503 | `{"fehler":"Auf dem Server ist noch kein gültiges Passwort eingerichtet."}` |

### POST /api/abmelden

Löscht die Sitzung. Antwortet auch ohne Sitzung mit 200. Zuständig: `Anmeldung.abmelden`.

```bash
curl "${KOPF[@]}" -X POST $B/api/abmelden
```

### GET /api/plan

Liefert die geltende Fassung, ohne Anmeldung. Zuständig: `Ablage` in `server/ablage.mjs`. Aufbau: [Datenmodell des Plans](08_DATABASE.md#datenmodell-des-plans).

```bash
curl $B/api/plan
```

```json
{ "rev": "a81a00313cf5b", "gespeichert": "", "fassung": 1, "titel": "Cobigolf Essen-Vogelheim", "unter": "", "notiz": "", "bahnen": {} }
```

`bahnen` ist hier gekürzt. Es enthält immer die Schlüssel `1` bis `18`.

### PUT /api/plan

Speichert den ganzen Plan als neue Fassung. `basis` ist die `rev`, auf der die Änderung beruht. Zuständig: `Ablage.speichern`.

```bash
curl -s $B/api/plan > plan.json
node -e "
  const d = JSON.parse(require('fs').readFileSync('plan.json'));
  d.notiz = 'Neue Notiz';
  require('fs').writeFileSync('anfrage.json', JSON.stringify({ basis: d.rev, daten: d }));
"
curl "${KOPF[@]}" -X PUT -d @anfrage.json $B/api/plan
```

```json
{ "rev": "smy6g7p6t3aa3895d", "gespeichert": "2026-12-27T22:57:19.685Z" }
```

| Fehler | Antwort |
| --- | --- |
| 400 | `{"fehler":"Bahn 3: Eine Farbe ist ungültig."}` |
| 409 | `{"fehler":"Inzwischen wurde anderswo gespeichert.","rev":"smy6g7p6t3aa3895d","gespeichert":"2026-12-27T22:57:19.685Z"}` |

### GET /api/fassungen

Listet höchstens 200 Fassungen, die neueste zuerst. Zuständig: `Ablage.liste`.

```bash
curl "${KOPF[@]}" $B/api/fassungen
```

```json
{
  "fassungen": [
    { "id": 2, "gespeichert": "2026-12-27T22:57:19.685Z", "benutzer": "admin", "notiz": "", "aktuell": true },
    { "id": 1, "gespeichert": "", "benutzer": "Pistenplan", "notiz": "mitgelieferter Ausgangsstand", "aktuell": false }
  ]
}
```

### POST /api/fassungen/{id}

Speichert eine frühere Fassung als neue. Zuständig: `Ablage.zurueckholen`. Fehler: 404 „Diese Fassung gibt es nicht mehr.“

```bash
curl "${KOPF[@]}" -X POST $B/api/fassungen/1
```

```json
{ "rev": "smy6g7p7q41a8b437", "gespeichert": "2026-12-27T22:57:19.718Z" }
```

### PUT /api/passwort

Ändert das eigene Passwort. Andere Geräte werden abgemeldet. Zuständig: `Benutzer.eigenesPasswort` in `server/benutzer.mjs`. Fehler: 403 „Das bisherige Passwort stimmt nicht.“, 400 bei weniger als 8 Zeichen.

```bash
curl "${KOPF[@]}" -X PUT -d '{"alt":"BISHERIGES","neu":"NEUES-PASSWORT"}' $B/api/passwort
```

### PUT /api/fusszeile

Speichert die Angaben am Seitenende. `zusatz` darf fehlen. Zuständig: `pruefeFusszeile` in `server/fusszeile.mjs`.

```bash
curl "${KOPF[@]}" -X PUT $B/api/fusszeile \
  -d '{"text":"© Beispielverein","links":[{"name":"Impressum","adresse":"https://example.org/impressum"}],"zusatz":"Fotos: Beispielname"}'
```

Die Antwort wiederholt die gespeicherten Werte. Fehler: 400 „Jede Adresse muss mit https://, http:// oder mailto: beginnen.“

### GET /api/benutzer

Listet alle Konten ohne Passwörter. Zuständig: `Benutzer.liste`.

```json
{
  "benutzer": [
    { "id": 1, "name": "admin", "rolle": "admin", "aktiv": true, "erstellt": "2026-12-27T22:57:18.509Z", "letzteAnmeldung": "2026-12-27T22:57:19.449Z" },
    { "id": 2, "name": "Petra Beispiel", "rolle": "bearbeiter", "aktiv": true, "erstellt": "2026-12-27T22:57:19.564Z", "letzteAnmeldung": null }
  ]
}
```

### POST /api/benutzer

Legt ein Konto an und antwortet mit der ganzen Liste. Zuständig: `Benutzer.anlegen`. Fehler: 400 bei Name, Rolle oder Passwort, 409 „Den Benutzer „…“ gibt es schon.“

```bash
curl "${KOPF[@]}" -d '{"name":"Petra Beispiel","passwort":"EIN-PASSWORT","rolle":"bearbeiter"}' $B/api/benutzer
```

### PUT /api/benutzer/{id}

Ändert nur die mitgeschickten Werte. Zuständig: `Benutzer.aendern`. Fehler: 409 „Das ist der letzte Admin. Lege zuerst einen weiteren an.“

```bash
curl "${KOPF[@]}" -X PUT -d '{"aktiv":false}' $B/api/benutzer/2
```

### DELETE /api/benutzer/{id}

Löscht ein Konto endgültig. Zuständig: `Benutzer.loeschen`. Fehler: 409 „Dein eigenes Konto kannst du nicht löschen.“

```bash
curl "${KOPF[@]}" -X DELETE $B/api/benutzer/2
```

### GET /api/sicherung

Liefert die Datenbank als Datei `pistenplan-JJJJ-MM-TT.sqlite`. Zuständig: `Sicherung.herunterladen` in `server/sicherung.mjs`.

```bash
curl -b keks.txt -o sicherung.sqlite $B/api/sicherung
```

### POST /api/sicherung

> [!WARNING]
> Ersetzt Pistenplan, Fassungen, Benutzer und Copyright vollständig. Der bisherige Stand liegt danach als `vorher-….sqlite` im Ordner `/daten/sicherungen`.

Zuständig: `Sicherung.einspielen`. Fehler: 400 „Das ist keine brauchbare Sicherung des Pistenplans. Es wurde nichts geändert.“

```bash
curl -b keks.txt -c keks.txt -H 'X-Pistenplan: 1' -H 'Content-Type: application/vnd.sqlite3' \
  --data-binary @sicherung.sqlite $B/api/sicherung
```

## Neuen Endpunkt ergänzen

Die Schritte stehen im [Wartungshandbuch](15_MAINTENANCE.md#neuen-api-endpunkt-hinzufügen). Der Bau der Dokumentation prüft, dass jeder Endpunkt aus `server/start.mjs` hier und in der OpenAPI-Datei vorkommt.
