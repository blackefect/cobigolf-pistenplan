# Datenbank

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Geschäftslogik](07_BUSINESS_LOGIC.md) · weiter: [Schnittstellen](09_API.md)
<!-- /nur-web -->

## Überblick

| Angabe | Wert |
| --- | --- |
| System | SQLite, eingebaut in Node.js (`node:sqlite`), gemessen Version 3.54.1 |
| Ort | `/daten/pistenplan.sqlite` im Volume `pistenplan_daten` |
| Hosting | Eigenes Gerät. Es gibt keinen Datenbankserver und keinen Anbieter |
| Verbindung | Eine offene Verbindung je Serverprozess, ohne Zugangsdaten |
| Aufbauversion | 1 (`PRAGMA user_version`) |
| Größe | 57 kB nach dem ersten Start, dazu rund 16 kB je gespeicherter Fassung |
| Dateirechte | 600, lesbar nur für den Benutzer des Servers |

Einstellungen beim Öffnen:

| PRAGMA | Wert | Grund |
| --- | --- | --- |
| `journal_mode` | `DELETE` | Die Datenbank bleibt eine einzige Datei und lässt sich einfach sichern |
| `synchronous` | `FULL` | Gespeichertes übersteht einen Stromausfall |
| `foreign_keys` | `ON` | Sitzungen verschwinden mit ihrem Benutzer |
| `busy_timeout` | `5000` | Wartet bis zu 5 Sekunden, falls die Datei belegt ist |
| `temp_store` | `MEMORY` | Keine Zwischendateien, das Dateisystem ist nur lesbar |

## Nicht vorhanden

Views, Trigger, gespeicherte Prozeduren, eigene Datenbankfunktionen, Rollen, Row Level Security und zusätzliche Indizes gibt es nicht. SQLite kennt keine Benutzer. Zugriff hat, wer die Datei lesen darf. Indizes legt SQLite nur für `PRIMARY KEY` und `UNIQUE` selbst an.

## ER-Modell

![Tabellen und Beziehungen](diagrams/rendered/er-modell.svg)

Die einzige feste Beziehung verbindet `sitzungen` mit `benutzer`. `fassungen.benutzer` ist absichtlich nur ein Name als Text: Wird ein Benutzer gelöscht, bleibt lesbar, wer eine Fassung gespeichert hat.

## Tabellen

### benutzer

| Spalte | Datentyp | Pflichtfeld | Standardwert | Beziehung | Beschreibung |
| --- | --- | --- | --- | --- | --- |
| `id` | INTEGER | ja | fortlaufend | Primärschlüssel | Wird nie wiederverwendet (`AUTOINCREMENT`) |
| `name` | TEXT | ja | – | – | Schreibweise wie eingegeben |
| `schluessel` | TEXT | ja | – | eindeutig | Name in Kleinbuchstaben |
| `passwort` | TEXT | ja | – | – | scrypt-Ableitung mit Kennzahlen und Salz |
| `rolle` | TEXT | ja | – | – | `admin` oder `bearbeiter` (`CHECK`) |
| `aktiv` | INTEGER | ja | 1 | – | 0 bedeutet gesperrt (`CHECK`) |
| `erstellt` | TEXT | ja | – | – | Zeitpunkt nach ISO 8601 in UTC |
| `letzte_anmeldung` | TEXT | nein | NULL | – | Zeitpunkt nach ISO 8601 in UTC |

### sitzungen

| Spalte | Datentyp | Pflichtfeld | Standardwert | Beziehung | Beschreibung |
| --- | --- | --- | --- | --- | --- |
| `abdruck` | TEXT | ja | – | Primärschlüssel | SHA-256 des Schlüssels aus dem Cookie |
| `benutzer_id` | INTEGER | ja | – | `benutzer.id`, löscht mit | Wem die Sitzung gehört |
| `zuletzt` | INTEGER | ja | – | – | Letzter Zugriff in Millisekunden seit 1970 |

### fassungen

| Spalte | Datentyp | Pflichtfeld | Standardwert | Beziehung | Beschreibung |
| --- | --- | --- | --- | --- | --- |
| `id` | INTEGER | ja | fortlaufend | Primärschlüssel | Die höchste Nummer gilt |
| `rev` | TEXT | ja | – | eindeutig | Kennung, mit der Konflikte erkannt werden |
| `gespeichert` | TEXT | ja | – | – | Zeitpunkt, leer beim Ausgangsstand |
| `benutzer` | TEXT | ja | – | – | Name zum Zeitpunkt des Speicherns |
| `notiz` | TEXT | ja | leer | – | Etwa „zurückgeholt vom …“ |
| `daten` | TEXT | ja | – | – | Ganzer Plan als JSON (`CHECK json_valid`) |

### angaben

| Spalte | Datentyp | Pflichtfeld | Standardwert | Beziehung | Beschreibung |
| --- | --- | --- | --- | --- | --- |
| `name` | TEXT | ja | – | Primärschlüssel | Name der Angabe |
| `wert` | TEXT | ja | – | – | Wert als JSON (`CHECK json_valid`) |

Verwendete Namen:

| Name | Inhalt | Geschrieben von |
| --- | --- | --- |
| `fusszeile` | `{ text, links, zusatz }` | `PUT /api/fusszeile` |
| `startpasswort` | Ableitung des zuletzt übernommenen `PISTENPLAN_PASSWORT` | `richteEin` in `server/benutzer.mjs` |
| `ohneVideoLinien` | `true`, sobald der Umstieg erledigt ist | `steigeUm` in `server/umstieg.mjs` |

## Datenmodell des Plans

Der Plan steht als ein JSON-Text in `fassungen.daten`. Dieselbe Form haben `quelle/ausgangsstand.json`, der Block `daten` in der HTML-Datei und die Schnittstelle.

![Aufbau der Plandaten](diagrams/rendered/datenmodell-plan.svg)

Gekürztes Beispiel mit einem Schlag:

```json
{
  "fassung": 1,
  "titel": "Cobigolf Essen-Vogelheim",
  "notiz": "",
  "bahnen": {
    "1": {
      "name": "Geradschlag",
      "notiz": "",
      "laeufe": [
        {
          "id": "1b",
          "name": "Vorlauf",
          "farbe": "#007FD0",
          "zeigen": true,
          "text": "Im flachen Bogen direkt ins Loch.",
          "ablegen": "links oder Mitte",
          "abl": [[-1, 0], [0, 0]],
          "richtung": "von links nach rechts",
          "baelle": "Beispielball",
          "mehr": [{ "k": "Schläger", "v": "hart" }],
          "quelle": "Linie nach dem Pistenplan des Vereins, Tempo geschätzt.",
          "dauer": 4.6,
          "p": [[3.87, 0.05, 1, 0, null], [34.17, 0.44, 0, 0, null], [63.79, 0, 1, 0, null]]
        }
      ]
    }
  }
}
```

| Feld eines Laufs | Bedeutung | Grenzen am Server |
| --- | --- | --- |
| `id` | Kennung, in einer Bahn eindeutig | bis 80 Zeichen |
| `name` | Name des Schlags | bis 500 Zeichen |
| `farbe` | Farbe der Linie | `#` und sechs Hexadezimalziffern |
| `zeigen` | In Übersicht, Karte und großer PDF-Zeichnung sichtbar | ja oder nein |
| `text`, `ablegen`, `richtung`, `baelle`, `quelle` | Freie Texte | je bis 20.000 Zeichen |
| `abl` | Ablegepunkte als `[x, y]` | bis 60 |
| `mehr` | Eigene Angaben aus Bezeichnung und Inhalt | bis 60 |
| `dauer` | Laufzeit des Balls in Sekunden | Zahl |
| `p` | Punkte der Linie | 2 bis 1.000 |

> [!NOTE]
> Der Server speichert zusätzlich die leeren Felder `unter` und `art`. Sie gehören zu den entfernten Untertiteln und sorgen dafür, dass sich Daten auch mit Version 1.6 und älter noch öffnen lassen.

## Tabelle erweitern oder neu anlegen

1. In `server/datenbank.mjs` einen **neuen** Eintrag an die Liste `AUFBAU` hängen, zum Beispiel:

   ```js
   `ALTER TABLE benutzer ADD COLUMN bemerkung TEXT NOT NULL DEFAULT '';`,
   ```

2. Neue Tabelle, deren Inhalt mit gesichert werden soll: in `server/sicherung.mjs` in `TABELLEN` ergänzen. Eine Tabelle mit Fremdschlüssel steht dort nach der Tabelle, auf die sie verweist.
3. Abfragen in der zuständigen Klasse ergänzen.
4. In `pruefung/server.test.mjs` einen Test schreiben, der mit einer Datenbank im alten Aufbau startet. Vorbild: „Umstieg von Version 1.6“.
5. `npm run pruefen` ausführen, dann dieses Kapitel und das ER-Modell anpassen.

Die Anhebung läuft beim nächsten Start von selbst, jeder Schritt in einer eigenen Transaktion. Einen Befehl zum Ausführen von Migrationen gibt es nicht.

> [!WARNING]
> Eine angehobene Datenbank lässt sich mit einer älteren Version nicht mehr öffnen. Der Server meldet dann „Die Datenbank stammt von einer neueren Fassung“. Vor einem solchen Update eine Sicherung herunterladen.

## Datenfeld im Plan ergänzen

Neue Felder am Schlag brauchen keine Änderung der Tabellen, weil der Plan als JSON gespeichert ist. Die Schritte stehen im [Wartungshandbuch](15_MAINTENANCE.md#neue-angabe-am-schlag-ergänzen).

## Sichern, exportieren, wiederherstellen

| Vorgang | Weg |
| --- | --- |
| Alles exportieren | Admin, Sicherung, „Sicherung herunterladen“ |
| Nur den Plan exportieren | `GET /api/plan` als JSON oder „Als HTML-Datei herunterladen“ |
| Alles einspielen | Admin, Sicherung, „Sicherung einspielen“ |
| Nur den Plan einspielen | Bearbeiten, „Mehr“, „Daten aus anderer Datei übernehmen“, speichern |

Die Reihenfolge bei einer Wiederherstellung und alle Notfälle stehen unter [Backup und Wiederherstellung](21_BACKUP_AND_RESTORE.md).

## Direkt in die Datenbank sehen

Nur lesend und an einer Kopie, nie an der laufenden Datei:

```bash
docker compose cp pistenplan:/daten/pistenplan.sqlite ./kopie.sqlite
node -e "
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync('kopie.sqlite', { readOnly: true });
  console.table(db.prepare('SELECT id, gespeichert, benutzer, notiz FROM fassungen ORDER BY id DESC LIMIT 5').all());
"
```

Die Kopie enthält Benutzernamen und abgeleitete Passwörter. Danach löschen und nicht weitergeben.
