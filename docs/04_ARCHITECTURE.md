# Systemarchitektur

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Technologie-Stack](03_TECH_STACK.md) · weiter: [Projektstruktur](05_PROJECT_STRUCTURE.md)
<!-- /nur-web -->

## Gesamtbild

![Gesamtarchitektur](diagrams/rendered/gesamtarchitektur.svg)

Das System besteht aus drei Teilen:

1. **Pistenplan.html** ist die fertige Oberfläche. Sie läuft allein als Datei und wird aus `quelle/` gebaut.
2. **Der Server** in `server/` liefert dieselbe Oberfläche aus, setzt aber die Daten aus der Datenbank ein. Er kennt Benutzer, Rechte, Fassungen und Sicherungen.
3. **Die Datenbank** ist eine einzige SQLite-Datei im Ordner `/daten`.

Zur Laufzeit gibt es genau einen Prozess. Fremde Dienste ruft er nicht auf.

## Architekturprinzipien

| Prinzip | Was das praktisch heißt | Beleg |
| --- | --- | --- |
| Eine Oberfläche für zwei Betriebsarten | `quelle/programm.js` erkennt am Block `server`, ob es am Server läuft. Es gibt keine zweite Version | `const SERVER = …` in `quelle/programm.js` |
| Keine Zusatzpakete im Betrieb | Kein `npm install` im Image, nur Standardmodule von Node.js | `Dockerfile`, `package.json` |
| Der Server vertraut niemandem | Jede Eingabe wird geprüft und Feld für Feld neu zusammengesetzt | `server/plan.mjs`, `server/fusszeile.mjs` |
| Nichts geht verloren | Speichern und Zurückholen legen neue Fassungen an, Einspielen sichert den alten Stand | `server/ablage.mjs`, `server/sicherung.mjs` |
| Lieber nicht starten als Daten beschädigen | Bei beschädigter Datenbank bricht der Start ab | `oeffneDatenbank()` in `server/datenbank.mjs` |
| Lizenzhinweise bleiben sichtbar | Der Text zu den Kartendaten ist fest eingebaut | `zeichneFuss()` in `quelle/programm.js` |

## Zusammenspiel von Oberfläche und Server

![Laden und Speichern](diagrams/rendered/frontend-backend.svg)

Der Server zerlegt `Pistenplan.html` beim Start in Teile (`server/seite.mjs`):

| Teil | Inhalt | Größe roh | Größe übertragen (Brotli) | Zwischenspeichern |
| --- | --- | ---: | ---: | --- |
| `/` | Rahmen mit Plandaten und Anmeldestand | 18 kB | rund 4 kB (gzip) | nie |
| `/stil.….css` | Aussehen mit Schriften | 59 kB | 37 kB | ein Jahr |
| `/programm.….js` | Programm | 139 kB | 39 kB | ein Jahr |
| `/stamm.….js` | Bilder, Maße, Schriften für das PDF, Ausgangsstand | 3.024 kB | 926 kB | ein Jahr |

Gemessen am 27. Dezember 2026 mit Version 1.8.0. Der Dateiname enthält eine Prüfsumme des Inhalts. Ändert sich ein Teil, ändert sich sein Name, und der Browser lädt ihn neu. Beim zweiten Besuch wird deshalb nur noch die kleine Seite übertragen.

Nach dem Laden spricht die Seite nur noch über die [Schnittstelle](09_API.md) mit dem Server, und das nur beim Anmelden, Speichern und Verwalten. Ansehen, Ball rollen und PDF brauchen keine weitere Anfrage.

## Datenfluss

![Datenfluss vom Quelltext bis zur Ausgabe](diagrams/rendered/datenfluss.svg)

Es gibt drei Orte für Plandaten, in dieser Rangfolge:

1. **Entwurf im Browser** (`localStorage`), solange er nicht gespeichert ist
2. **Geltende Fassung** in der Datenbank
3. **Ausgangsstand** aus `quelle/ausgangsstand.json`, nur beim allerersten Start und beim Zurücksetzen

## Aufbau des Servers

![Abhängigkeiten der Servermodule](diagrams/rendered/module-server.svg)

`server/start.mjs` baut alle Teile zusammen und ist das einzige Modul, das die anderen kennt. Die übrigen Module haben je eine Aufgabe und greifen kaum aufeinander zu. Gemeinsam nutzen sie nur die Fehlerklasse `Abgelehnt` aus `server/fehler.mjs`.

| Schicht | Module |
| --- | --- |
| Einstieg und Adressen | `server/start.mjs`, `server/einstellungen.mjs` |
| Anfragen und Antworten | `server/antworten.mjs`, `server/seite.mjs` |
| Benutzer und Anmeldung | `server/benutzer.mjs`, `server/anmeldung.mjs`, `server/passwort.mjs` |
| Inhalte | `server/ablage.mjs`, `server/plan.mjs`, `server/fusszeile.mjs`, `server/umstieg.mjs` |
| Speicher | `server/datenbank.mjs`, `server/sicherung.mjs` |

## Aufbau der Oberfläche

![Bereiche der Oberfläche](diagrams/rendered/module-frontend.svg)

`quelle/programm.js` ist eine einzige umschließende Funktion. `quelle/verwaltung.js` und `quelle/pdf.js` setzt das Bauskript an markierten Stellen in diese Funktion ein. Alle drei Dateien teilen sich deshalb ihre Variablen und Funktionen.

> [!WARNING]
> `quelle/verwaltung.js` und `quelle/pdf.js` sind keine eigenständigen Module. Ein neuer Name in einer der drei Dateien darf in keiner anderen schon vorkommen, sonst startet die Seite nicht.

## Lebenszyklus einer Anfrage

![Weg einer Anfrage durch den Server](diagrams/rendered/anfrage-lebenszyklus.svg)

Die Reihenfolge der Prüfungen ist Absicht: Erst Adresse und Methode, dann Sitzung und Rolle, dann die eigene Kopfzeile, zuletzt der Inhalt. Wer nicht angemeldet ist, erfährt also nicht, ob seine Daten gültig wären.

## Zustandsverwaltung im Browser

| Variable | Inhalt |
| --- | --- |
| `D` | Alle Plandaten, wie sie gerade zu sehen sind |
| `Z` | Ansicht: Bahn `nr`, Schlag `art`, Bearbeiten `edit`, gewählter Punkt `punkt`, Zoom, Zeichnen `neu` |
| `stand` | `gleich`, `offen`, `datei` oder `download`, dazu die Uhrzeit |
| `verlauf`, `zukunft` | Vollständige Kopien von `D` für Rückgängig und Wiederholen |
| `basis` | Kennung der Fassung, auf der die Änderungen beruhen |
| `ich` | Angemeldeter Benutzer oder `null` |

![Bearbeitungsstand](diagrams/rendered/bearbeitungsstand.svg)

Jede Änderung folgt demselben Muster: `merke()` legt den alten Stand ab, dann ändert der Code `D`, dann ruft er `geaendert()` und zeichnet neu. Wer davon abweicht, verliert Rückgängig oder den Entwurf.

## Ereignisse und Hintergrundaufgaben

| Auslöser | Was passiert | Wo |
| --- | --- | --- |
| Jede Stunde | Sitzungen über 12 Stunden löschen, alte Fehlversuche vergessen, tägliche Sicherung anlegen | `setInterval` in `server/start.mjs` |
| `SIGTERM`, `SIGINT` | Keine neuen Verbindungen, Datenbank schließen, nach spätestens 8 Sekunden beenden | `beende` in `server/start.mjs` |
| Alle 30 Sekunden | Docker ruft `node server/start.mjs --gesund` auf | `Dockerfile` |
| 0,4 Sekunden nach einer Änderung | Entwurf in den Browserspeicher schreiben | `entwurfBald()` in `quelle/programm.js` |
| Seite wird verlassen | Offenen Entwurf sofort schreiben | `pagehide`, `beforeunload` in `quelle/programm.js` |

Warteschlangen, Webhooks und zeitgesteuerte Dienste außerhalb des Prozesses gibt es nicht.

## Fehlerbehandlung

- **Erwartete Fehler** wirft der Server als `Abgelehnt(code, text)`. Den Text darf der Benutzer sehen.
- **Unerwartete Fehler** landen mit `FEHLER` im Protokoll. Der Benutzer bekommt nur „Auf dem Server ist etwas schiefgegangen.“
- **Fehler beim Start** beenden den Prozess mit Code 1. Docker startet ihn wegen `restart: unless-stopped` erneut.
- **Im Browser** meldet `melde()` Fehler unten im Bild. Während ein Fenster offen ist, wartet die Meldung, bis es geschlossen wird.

## Zwischenspeicher

| Was | Wo | Gültigkeit |
| --- | --- | --- |
| Teile der Seite | Browser | ein Jahr, über die Prüfsumme im Namen |
| Gepackte Teile (Brotli, gzip) | Arbeitsspeicher des Servers | bis zum Neustart |
| Geltende Fassung | `ablage.plan` im Arbeitsspeicher | bis zum nächsten Speichern |
| Versatz überlappender Linien | `versatzMerk` im Browser | 200 Einträge |

## Skalierung und Grenzen

Der Server ist für eine Anlage und wenige gleichzeitige Bearbeiter gedacht. Lesezugriffe kosten wenig, weil die Seite aus dem Arbeitsspeicher kommt.

- **Mehr Besucher:** Ein Reverse Proxy mit Zwischenspeicher für `/stil.*`, `/programm.*` und `/stamm.*` entlastet am meisten.
- **Mehrere Server:** Nicht möglich, ohne `ablage.plan` und die Fehlversuche aus dem Arbeitsspeicher in die Datenbank zu verlegen.
- **Größere Pläne:** Eine Anfrage darf 4 MB groß sein (`PLAN_MAX` in `server/start.mjs`). Der Ausgangsstand hat rund 17 kB.

## Systemabhängigkeiten

![Was wovon abhängt](diagrams/rendered/systemabhaengigkeiten.svg)
