# Funktionsumfang

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Projektübersicht](01_PROJECT_OVERVIEW.md) · weiter: [Technologie-Stack](03_TECH_STACK.md)
<!-- /nur-web -->

## Hauptfunktionen

### Ansehen

![Übersicht mit Lageplan und allen 18 Bahnen](screenshots/uebersicht.jpg)

Die Startseite zeigt links den Lageplan und rechts alle 18 Bahnen mit ihren Linien. Ein Klick auf eine Bahn öffnet sie groß. Der Schalter „Spielspuren“ blendet alle Linien aus und ein.

![Bahnseite mit zwei Schlägen](screenshots/bahnseite.jpg)

Auf der Bahnseite stehen die Angaben aller Schläge gleichwertig nebeneinander. „Ball rollen“ lässt eine Kugel die gewählte Linie abfahren.

### Bearbeiten

![Eine Bahn im Bearbeiten-Modus](screenshots/bearbeiten.jpg)

Punkte lassen sich ziehen, einfügen und löschen. Jeder Punkt ist ein Bogen oder eine Bande: Im Bogen läuft die Linie rund durch, an der Bande knickt sie. Alle Texte stehen in Feldern darunter. Jede Änderung liegt nach kurzer Zeit als Entwurf im Browser und lässt sich rückgängig machen.

### Verwalten

![Verwaltungsfenster mit Benutzern](screenshots/admin-benutzer.jpg)

Der Knopf „Admin“ öffnet nach der Anmeldung ein Fenster mit den Bereichen Pistenplan, Fassungen, Benutzer, Copyright, Sicherung und Mein Konto. Bearbeiter sehen nur Pistenplan, Fassungen und Mein Konto.

### Ausgeben

Der Knopf „PDF“ erzeugt den ganzen Plan im Format A4 direkt im Browser. Angemeldete Benutzer laden außerdem über „Mehr“ eine einzelne HTML-Datei, die ohne Server läuft.

## Funktionsübersicht

<!-- quer -->
| Funktion | Beschreibung | Status | Zuständige Dateien | Abhängigkeiten | Besonderheiten |
| --- | --- | --- | --- | --- | --- |
| Lageplan | Karte mit anklickbaren Bahnen, Linien, Nordpfeil und Maßstab | fertig | `quelle/programm.js` (`zeichneKarte`), `quelle/bilder/karte.svg` | `quelle/stamm.json` für Lage und Schilder | Lizenzhinweis zu den Kartendaten ist Pflicht |
| Übersicht | 18 Kacheln mit kleiner Zeichnung | fertig | `quelle/programm.js` (`zeichneUebersicht`, `skizze`) | Bahnbilder | Bahn 5 ist doppelt so breit |
| Bahnseite | Große Zeichnung, Angaben aller Schläge, Schrägansicht | fertig | `quelle/programm.js` (`zeichneBuehne`, `zeichneAngaben`) | Bahnbilder | Adresse `#bahn-1` bis `#bahn-18` ist verlinkbar |
| Ball rollen | Kugel fährt die Linie in der eingestellten Dauer ab | fertig | `quelle/programm.js` (`rolle`, `lauf2zeit`) | keine | Bei reduzierter Bewegung springt die Kugel ans Ende |
| Linie bearbeiten | Punkte ziehen, setzen, löschen, neu zeichnen, Zoom | fertig | `quelle/programm.js` (`setzePunkt`, `loeschePunkt`, `beendeZeichnen`) | keine | Maus, Finger, zwei Finger und Tastatur |
| Texte bearbeiten | Name, Beschreibung, Bälle, Richtung, Ablegen, eigene Angaben, Notizen | fertig | `quelle/programm.js` (`zeichneAngaben`, `feld`) | keine | Eine Eingabefolge ist ein Schritt beim Rückgängigmachen |
| Eigene Farbe je Schlag | Vergebene Farben sind gesperrt | fertig | `quelle/programm.js` (`eigeneFarben`) | keine | Sieben Farben, ab dem achten Schlag sind Doppelte erlaubt |
| Rückgängig, Wiederholen | Bis zu 150 Schritte | fertig | `quelle/programm.js` (`merke`, `springe`) | keine | Strg+Z, Strg+Y |
| Entwurf | Ungespeichertes bleibt im Browser erhalten | fertig | `quelle/programm.js` (`entwurf`, `ladeEntwurf`) | localStorage | Nur in diesem Browser auf diesem Gerät |
| Anmelden | Name und Passwort, Bremse gegen Raten | fertig | `server/anmeldung.mjs`, `quelle/verwaltung.js` | SQLite | 12 Stunden ohne Zugriff beenden die Sitzung |
| Benutzer verwalten | Anlegen, Rolle, sperren, Passwort, löschen | fertig | `server/benutzer.mjs`, `quelle/verwaltung.js` | SQLite | Der letzte Admin ist geschützt |
| Fassungen | Jedes Speichern ist eine Fassung, 200 bleiben | fertig | `server/ablage.mjs` | SQLite | Zurückholen legt eine neue Fassung an |
| Konflikt erkennen | Zwei Personen speichern gleichzeitig | fertig | `server/ablage.mjs`, `quelle/verwaltung.js` (`konflikt`) | keine | Der zweite entscheidet, welche Fassung gilt |
| Copyright, Links, weitere Angaben | Texte am Seitenende und im PDF | fertig | `server/fusszeile.mjs`, `quelle/verwaltung.js` (`bereichFuss`) | SQLite | Der Hinweis zu den Kartendaten bleibt fest |
| Sicherung | Täglich, dazu Laden und Einspielen | fertig | `server/sicherung.mjs` | SQLite | Einspielen meldet alle ab |
| PDF | Ganzer Plan als Vektor-PDF | fertig | `quelle/pdf.js`, `quelle/schrift.mjs` | keine Bibliothek | Ungespeicherte Änderungen stehen als „Entwurf“ darin |
| Einzeldatei | Plan als HTML-Datei ohne Server | fertig | `quelle/programm.js` (`datei`), `quelle/verwaltung.js` (`alsDatei`) | keine | Speichert in Chrome und Edge direkt in die Datei |
| Umstieg | Alte Daten werden beim Start angepasst | fertig | `server/umstieg.mjs`, `server/ablage.mjs`, `server/plan.mjs` | keine | Läuft einmal, der alte Stand bleibt als Fassung |
| Gesundheitsprüfung | Docker fragt, ob der Server antwortet | fertig | `server/start.mjs` (`gesund`), `Dockerfile` | keine | Prüft nicht die Datenbank |

## Nebenfunktionen

- **Lesezeichen und Zurück-Taste:** Jede Bahn hat eine eigene Adresse.
- **Hinweis auf zweites Fenster:** Ist derselbe Plan doppelt offen, warnt die Seite.
- **Vergessene Entwürfe:** Die Seite erinnert höchstens dreimal an einen nie gespeicherten Entwurf.
- **Druckstil:** Beim Drucken der Webseite verschwinden Knöpfe und Menüs. Für Papier ist das PDF gedacht.
- **Passwortvorschlag:** Beim Anlegen von Benutzern erzeugt ein Knopf ein zufälliges Passwort.

## Bekannte Einschränkungen

- Der Lageplan und die Bahnbilder lassen sich nicht in der Oberfläche ändern.
- Die Einzeldatei kennt keine Benutzer und kein Passwort.
- Ein Copyright-Text lässt sich nur am Server ändern, nicht in der Einzeldatei.
- Geprüft wurde die Oberfläche nur mit Chrome. Andere Browser sind nicht verifiziert.
