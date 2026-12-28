# Geschäftslogik und Programmabläufe

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Code-Dokumentation](06_CODE_DOCUMENTATION.md) · weiter: [Datenbank](08_DATABASE.md)
<!-- /nur-web -->

## Fachliche Regeln

Diese Regeln gelten unabhängig von der Technik. Sie müssen bei jeder Änderung erhalten bleiben.

### Regeln zum Plan

| Nr. | Regel | Umgesetzt in |
| --- | --- | --- |
| P1 | Die Anlage hat genau 18 Bahnen. Bahnen lassen sich nicht anlegen oder löschen | `NRN` in `quelle/programm.js`, `pruefePlan` in `server/plan.mjs` |
| P2 | Jede Bahn hat mindestens einen Schlag und höchstens 60 | `pruefe`, `pruefePlan` |
| P3 | Jeder Schlag hat eine einzige Farbe und eine durchgezogene Linie | `eigeneFarben`, `pruefeLauf` |
| P4 | Solange die sieben Farben reichen, hat jeder Schlag einer Bahn eine eigene | `eigeneFarben`, gesperrte Farbknöpfe in `zeichneAngaben` |
| P5 | Alle Schläge sind gleichwertig: im PDF gleich dick, nebeneinander statt übereinander, mit vollständigen Angaben | `versatz`, `pdfSpuren`, `karte` in `quelle/pdf.js` |
| P6 | Fehlt eine Angabe, steht „–“ statt einer leeren Stelle | `zeile` in `zeichneAngaben`, `quelle/pdf.js` |
| P7 | Start und Ende einer Linie lassen sich verschieben, aber nicht löschen | `loeschePunkt` |
| P8 | Untertitel gibt es nicht mehr, auch nicht aus alten Daten | `pruefe`, `pruefePlan` |
| P9 | Linien, die aus dem Video gemessen waren, gehören nicht zum Plan | `ohneVideoLinien` in `server/umstieg.mjs` |

### Regeln zu Rechten und Daten

| Nr. | Regel | Umgesetzt in |
| --- | --- | --- |
| R1 | Ansehen und PDF gehen ohne Anmeldung | Rolle `alle` in `server/start.mjs` |
| R2 | Bearbeiten beginnt über den Knopf „Admin“, nicht auf der öffentlichen Seite | `zeichneKopf`, `bereichPlan` |
| R3 | Nur Admins verwalten Benutzer, Copyright und Sicherungen | Rolle `admin` in `server/start.mjs` |
| R4 | Es gibt immer mindestens einen aktiven Admin | `verlangeAnderenAdmin` in `server/benutzer.mjs` |
| R5 | Speichern überschreibt nie unbemerkt die Arbeit anderer | `speichern` in `server/ablage.mjs` |
| R6 | Jedes Speichern und Zurückholen legt eine neue Fassung an, 200 bleiben erhalten | `BEHALTEN` in `server/ablage.mjs` |
| R7 | Der Hinweis zu Luftbildern und Straßen steht immer auf der Seite und im PDF | `zeichneFuss`, `pdfPlan` |
| R8 | Ein im Fenster geändertes Passwort gilt auch nach einem Neustart | `richteEin` in `server/benutzer.mjs` |

> [!WARNING]
> R7 ist eine Lizenzpflicht aus den verwendeten Kartendaten, siehe [Quellen in der README](../README.md#quellen). Den Hinweis nicht entfernbar machen.

## Rechenregeln

| Größe | Regel |
| --- | --- |
| Maßeinheit | Millimeter im Maßstab 1:87. Eine Bahn von 5 Metern ist gut 57 mm lang |
| Richtung | x zeigt vom Abschlag zum Loch, y aus Sicht des Spielers nach rechts |
| Bogen | Natürlicher kubischer Spline zwischen zwei Banden |
| Pfeiltaste | Verschiebt einen Punkt um 0,5 cm in Wirklichkeit, mit Umschalttaste um 5 cm |
| Ablegepunkt | Lage im Abschlagkreis, 1 ist der Rand. Bei Bahnen mit Außenring bis 1,42 |
| Einrasten | Der letzte Punkt springt ins Loch, wenn er nah genug ist (höchstens 1,2 mm oder 14 Bildpunkte) |
| Dauer | 0,5 bis 60 Sekunden. Unzulässige Eingaben werden verworfen |
| Sperre beim Anmelden | 5 Versuche frei, dann 15, 30, 60, 120, 240 und höchstens 300 Sekunden Pause je Adresse |

## Ablauf: Benutzer durch die Anwendung

![Wege durch die Anwendung](diagrams/rendered/benutzerablauf.svg)

## Ablauf: Anmelden

![Anmelden Schritt für Schritt](diagrams/rendered/anmeldung.svg)

| Punkt | Beschreibung |
| --- | --- |
| Auslöser | Knopf „Admin“ ohne Sitzung, oder eine abgelaufene Sitzung beim Speichern |
| Voraussetzung | Es gibt mindestens einen aktiven Admin. Sonst zeigt die Seite, wie man `PISTENPLAN_PASSWORT` setzt |
| Beteiligt | `anmelden` in `quelle/verwaltung.js`, `server/anmeldung.mjs`, `server/benutzer.mjs`, `server/passwort.mjs` |
| Datenbank | `benutzer` lesen, `sitzungen` schreiben, `letzte_anmeldung` setzen |
| Erfolg | Cookie, Fenster schließt, neueste Fassung wird geladen, Verwaltung öffnet sich |
| Fehler | 401 falsche Angaben, 429 zu viele Versuche, 503 kein Admin eingerichtet |

## Ablauf: Bearbeiten und speichern

1. „Pistenplan bearbeiten“ schaltet `Z.edit` ein.
2. Jede Änderung legt den alten Stand in `verlauf` ab und schreibt nach 0,4 Sekunden einen Entwurf.
3. „Speichern“ sendet den ganzen Plan mit der `basis`.
4. Der Server prüft, legt eine Fassung an und antwortet mit der neuen `rev`.
5. Die Seite merkt sich die `rev` als neue `basis`. Hat der Benutzer während des Speicherns weitergetippt, gilt der Plan weiter als geändert.

![Speichern und Konflikt](diagrams/rendered/speichern-konflikt.svg)

| Punkt | Beschreibung |
| --- | --- |
| Validierung | Im Browser durch `pruefe`, am Server durch `pruefePlan`. Der Server entscheidet |
| Datenbank | Eine Zeile in `fassungen`, die älteste über 200 wird gelöscht |
| Erfolg | „Gespeichert. Alle sehen jetzt diese Fassung.“ Andere sehen sie beim nächsten Laden |
| Fehler | 409 neuere Fassung, 401 abgelaufen, 400 ungültig, 413 zu groß, kein Netz |
| In jedem Fehlerfall | Der Entwurf bleibt im Browser |

## Ablauf: Frühere Fassung zurückholen

1. Bereich „Fassungen“ lädt die Liste mit Zeit, Benutzer und Notiz.
2. „Zurückholen“ ruft `POST /api/fassungen/{id}` auf.
3. Der Server prüft die alten Daten nach heutigen Regeln und speichert sie als **neue** Fassung mit der Notiz „zurückgeholt vom …“.
4. Die Seite lädt die geltende Fassung. Offene eigene Änderungen bleiben über „Rückgängig“ erreichbar.

Alte Fassungen durchlaufen dabei die heutige Prüfung. Untertitel aus Version 1.6 kommen deshalb nicht zurück.

## Ablauf: PDF erzeugen

Der Ablauf steht als Bild unter [quelle/pdf.js](06_CODE_DOCUMENTATION.md#quellepdfjs). Entscheidungen dabei:

| Bedingung | Folge |
| --- | --- |
| Offene Änderungen am Server | Kopf und Fußzeile nennen „Entwurf vom …“ statt „Stand: …“ |
| Bahn höher als 200 mm | Volle Breite, notfalls über mehrere Seiten |
| Schlag in Übersicht ausgeblendet | Eigene kleine Zeichnung in der Tabelle |
| Hinweise passen nicht unter die letzten Bahnen | Sie stehen auf Seite 1 unter dem Lageplan, sonst auf eigenen Seiten |
| Zeichen fehlen in der Schrift | Der Browser malt sie als kleines Bild |

## Ablauf: Benutzer verwalten

| Vorgang | Bedingung | Wirkung |
| --- | --- | --- |
| Anlegen | Name frei, Passwort ab 8 Zeichen | Konto ist sofort nutzbar |
| Rolle ändern | nicht beim letzten Admin | gilt ab der nächsten Anfrage |
| Sperren | nicht beim letzten Admin | alle Sitzungen enden sofort |
| Neues Passwort | ab 8 Zeichen | andere Sitzungen enden |
| Löschen | nicht das eigene Konto, nicht der letzte Admin | Fassungen behalten den Namen als Text |

## Ablauf: Umstieg auf eine neue Version

Beim Start passt der Server alte Daten in drei Stufen an:

1. **Aufbau der Datenbank** über `PRAGMA user_version` in `server/datenbank.mjs`.
2. **Inhalt beim Laden:** `pruefePlan` lässt weg, was es nicht mehr gibt. In der Datenbank ändert sich dabei nichts.
3. **Einmalige Umstellung** in `server/umstieg.mjs`. Sie speichert eine neue Fassung und merkt sich die Erledigung.

Doppelte Farben und Strichelung bereinigt erst der Browser (`pruefe`). Gespeichert wird das mit dem nächsten Speichern.

## Was zusammenhängt

- **Neue Angabe am Schlag:** Browser, Server, Ansicht, Formular und beide PDF-Darstellungen müssen sie kennen.
- **Andere Zahl von Fassungen:** `BEHALTEN` in `server/ablage.mjs` und `LIMIT 200` in derselben Datei gehören zusammen.
- **Neue Rolle:** `CHECK` in der Tabelle `benutzer`, `ROLLEN` in `server/benutzer.mjs`, `verlange` in `server/anmeldung.mjs`, `ROLLEN` in `quelle/verwaltung.js`.
- **Andere Punktstruktur:** `quelle/programm.js`, `server/plan.mjs` und die Fingerabdrücke in `server/umstieg.mjs` hängen daran.
