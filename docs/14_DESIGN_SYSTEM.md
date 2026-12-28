# Designsystem

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Externe Dienste](13_EXTERNAL_SERVICES.md) · weiter: [Wartung](15_MAINTENANCE.md)
<!-- /nur-web -->

## Gestaltung

Farben und Aufbau orientieren sich an der Vereinsseite blau-gold-essen.de: Dunkelblau und Gold, klare Flächen, eckige Knöpfe, goldene Striche über aktiven Menüpunkten. Wappen und Fotos des Vereins sind **nicht** enthalten, weil dafür keine Dateien und keine Freigabe vorliegen. Ein eigenes Logo hat das Projekt nicht. Im Browser-Tab steht ein goldener Punkt auf Marine.

Eine Regel zieht sich durch: Gold steht nur auf Marine. Auf Weiß wäre es zu blass zum Lesen.

## Farbpalette

Alle Farben stehen als Variablen am Anfang von `quelle/stil.css`.

| Variable | HEX | RGB | Verwendung |
| --- | --- | --- | --- |
| `--marine` | `#02005B` | 2, 0, 91 | Kopf, Fuß, Fenstertitel, Schilder auf der Karte |
| `--gold` | `#E6B943` | 230, 185, 67 | Menü, Striche, Schalter |
| `--sonne` | `#FFBC00` | 255, 188, 0 | Titel im Kopf, Bahnnummern, Ball, gewählter Punkt |
| `--etikett` | `#0A3A6B` | 10, 58, 107 | Schilder „Bahn N“, Knöpfe, Links |
| `--titel` | `#001738` | 0, 23, 56 | Überschriften, Namen auf der Karte |
| `--text` | `#101319` | 16, 19, 25 | Fließtext |
| `--grau` | `#5A6272` | 90, 98, 114 | Hinweise, Beschriftungen |
| `--linie` | `#D5D9E2` | 213, 217, 226 | Trennlinien |
| `--rand` | `#868EA0` | 134, 142, 160 | Rahmen von Eingabefeldern |
| `--flaeche` | `#F4F5F9` | 244, 245, 249 | Formulare, Zeichenfläche |
| `--hauch` | `#E7EBF4` | 231, 235, 244 | Knopf unter dem Zeiger |
| `--rot` | `#B0000C` | 176, 0, 12 | Löschen, Fehlermeldungen |

Farben der Schläge, festgelegt in `FARBEN` in `quelle/programm.js`:

| Name | HEX | RGB |
| --- | --- | --- |
| Grün | `#1C9412` | 28, 148, 18 |
| Blau | `#007FD0` | 0, 127, 208 |
| Rot | `#D8000F` | 216, 0, 15 |
| Pink | `#D6006E` | 214, 0, 110 |
| Orange | `#C96A00` | 201, 106, 0 |
| Violett | `#7A3FC2` | 122, 63, 194 |
| Schwarz | `#161D22` | 22, 29, 34 |

Einen Dunkelmodus gibt es nicht. `color-scheme: light` hält Formulare auch bei dunkel eingestellten Geräten hell.

## Schrift

| Eigenschaft | Wert |
| --- | --- |
| Familie | Nunito, eingebettet. Ersatz: Segoe UI, Arial |
| Stärken | 400 und 700 |
| Zeichenvorrat | Lateinisch mit deutschen und den meisten westeuropäischen Zeichen |
| Fließtext | 16 px, Zeilenhöhe 1,56 |
| Titel der Seite | 26 bis 34 px, je nach Breite |
| Name der Bahn | 34 px, auf schmalen Geräten 28 px |
| Überschriften in Formularen | 22 px |
| Namen in der Übersicht | 18 px, Großbuchstaben |
| Hinweise | 15 px, Kartenquelle im Fuß 14 px |

## Abstände und Raster

| Element | Wert |
| --- | --- |
| Größte Breite des Inhalts | 1.640 px |
| Rand der Seite | 40 px, unter 1.000 px Breite 20 px |
| Spalten der Startseite | Karte links mit 34 % der Breite, Inhalt rechts |
| Kacheln | Raster ab 290 px Breite, Abstand 52 und 36 px |
| Kleinste Bedienfläche | 44 × 44 px, Admin-Knopf 36 px hoch |
| Ecken | eckig (`border-radius: 0`), nur Schalter und Farbknöpfe sind rund |

## Breakpoints und mobile Ansicht

![Startseite auf dem Handy](screenshots/handy.jpg)

| Breite | Was sich ändert |
| --- | --- |
| ab 1.000 px | Karte steht links und bleibt beim Scrollen stehen |
| bis 999 px | Eine Spalte. Auf einer Bahnseite ist die Karte ausgeblendet |
| bis 640 px | Formulare einspaltig, Menü über die ganze Breite, kleinere Überschriften |

Auf Geräten mit Fingerbedienung sind Griffe und Trefferflächen größer, unabhängig von der Breite (`grob` in `quelle/programm.js`).

## Seiten und Ansichten

| Seite | URL/Route | Zuständige Datei | Komponenten | Funktion |
| --- | --- | --- | --- | --- |
| Übersicht | `/` oder `#alle` | `quelle/programm.js` | `zeichneKopf`, `zeichneKarte`, `zeichneUebersicht` | Lageplan und alle Bahnen |
| Bahn | `#bahn-1` bis `#bahn-18` | `quelle/programm.js` | `zeichneBahnkopf`, `zeichneBuehne`, `zeichneWerk`, `zeichneWahl`, `zeichneAngaben` | Eine Bahn ansehen oder bearbeiten |
| Anmelden | Fenster | `quelle/verwaltung.js` | `anmelden` | Name und Passwort |
| Verwaltung | Fenster | `quelle/verwaltung.js` | `verwaltung`, sechs `bereich…`-Funktionen | Alles für Angemeldete |
| Nicht gefunden | jede unbekannte Adresse | `server/start.mjs` | `NICHT_DA` | Link zurück zum Plan |

![Anmeldefenster](screenshots/anmelden.jpg)

![Verwaltung, Bereich Copyright](screenshots/admin-copyright.jpg)

## Wiederverwendbare Bausteine

| Baustein | Funktion | Klassen |
| --- | --- | --- |
| Knopf | `knopf()` | `kn`, dazu `blau` (Hauptaktion), `rot` (Löschen), `hell` (Kopfzeile), `gelb` |
| Schalter | in `zeichneKopf` | `sw`, `sp` |
| Eingabefeld im Formular | `feld()` | `feld`, `hilfe` |
| Eingabefeld im Fenster | `eingabefeld()` | `feld` |
| Fenster | `fenster()` | `fenster`, `breitfenster` |
| Reiter im Fenster | in `verwaltung` | `reiter` |
| Meldung | `melde()` | `meldung`, `da` |
| Hinweiszeile im Fenster | `sag()` im Bereich | `meldezeile`, `schlecht` |
| Symbol | `zeichen()` | Pfade in `PFEIL` |
| Formularkasten | – | `form` |

## Zustände

| Zustand | Darstellung |
| --- | --- |
| Zeiger darüber | Goldener Strich oben, bei Knöpfen zarte Fläche |
| Tastaturfokus | Marineblauer Rahmen mit goldenem Schein, auf Marine weiß |
| Gewählt | `aria-pressed` oder `aria-current`, marineblaue Fläche mit goldenem Strich |
| Gesperrt | 45 % Deckkraft, vergebene Farben 22 % |
| Lädt | PDF-Knopf zeigt „PDF …“ und ist gesperrt. Andere Vorgänge sind kurz und haben keine Ladeanzeige |
| Fehler | Rote Schrift im Anmeldefenster, rote Meldezeile in der Verwaltung |
| Leer | „–“ statt einer leeren Angabe |

## Barrierefreiheit

- Alle Knöpfe, Felder und Karteneinträge sind mit der Tastatur erreichbar und beschriftet.
- Meldungen werden Vorleseprogrammen angekündigt (`role="status"`, `role="alert"`).
- Fenster nutzen `<dialog>`, Esc schließt sie, der Fokus kehrt zurück.
- Bei der Einstellung „Bewegung reduzieren“ rollt der Ball nicht.
- Punkte lassen sich mit Pfeiltasten verschieben und mit Entf löschen.

Eine Prüfung nach einem Standard wie WCAG hat nicht stattgefunden.

## Aussehen ändern

### Farben ändern

1. Wert in `:root` in `quelle/stil.css` ändern.
2. Denselben Wert in `PF` in `quelle/pdf.js` nachziehen, sonst bleibt das PDF beim alten Ton.
3. Feste Werte prüfen: `zeichneKarte` in `quelle/programm.js`, `SYMBOL` und `theme-color` in `server/seite.mjs`, `theme-color` in `quelle/bauen.mjs`, `NICHT_DA` in `server/start.mjs`.
4. `npm run bauen`, dann Seite und PDF ansehen.

### Schriftarten ändern

1. Neue Schrift als WOFF2 und als TrueType in `quelle/schriften/` legen, mit Lizenztext.
2. Namen in `schriften` in `quelle/bauen.mjs` eintragen.
3. `@font-face` und `font-family` in `quelle/stil.css` und `malerei` in `quelle/pdf.js` anpassen.
4. `npm run pruefen` ausführen. Der Schrifttest prüft, ob alle deutschen Zeichen da sind.

### Texte anpassen

| Text | Datei |
| --- | --- |
| Knöpfe, Hinweise, Meldungen | `quelle/programm.js`, `quelle/verwaltung.js` |
| Fehlermeldungen des Servers | jeweiliges Modul in `server/` |
| Hinweis zu den Kartendaten, Text ohne JavaScript | `quelle/stamm.json` |
| Namen, Beschreibungen, Bälle | in der Oberfläche, für neue Installationen `quelle/ausgangsstand.json` |

### Bilder austauschen

Datei in `quelle/bilder/` unter demselben Namen ersetzen und neu bauen. SVG-Dateien dürfen nur `svg`, `g`, `path`, `circle` und `rect` enthalten, sonst bricht der Bau mit einer Erklärung ab. `viewBox` und Maße müssen zu `quelle/stamm.json` passen.

### Logo einbauen

Bisher gibt es keins. Ein Weg mit wenig Aufwand:

1. Logo als SVG oder WebP in `quelle/bilder/` ablegen, nur mit Erlaubnis des Rechteinhabers.
2. In `quelle/bauen.mjs` in `bilder` aufnehmen, zum Beispiel als `logo`.
3. In `zeichneKopf` vor dem Titel `el('img', { src: bild.logo, alt: '…' })` einsetzen und in `quelle/stil.css` gestalten.
4. Für das PDF auf dem Deckblatt in `pdfPlan` ergänzen. Das geht nur mit SVG aus den erlaubten Bausteinen.

### Neue Seite anlegen

Seiten sind Ansichten derselben HTML-Datei. Eine neue Ansicht braucht einen Adressanhang in `ausHash` und `setzeHash`, einen Zustand in `Z` und einen Zweig in `zeichne`. Für Verwaltungsaufgaben ist ein neuer Bereich im Admin-Fenster einfacher, siehe [Wartung](15_MAINTENANCE.md#neuen-bereich-im-admin-fenster-anlegen).

### Navigation ergänzen

In der Kopfzeile: in `zeichneKopf` einen weiteren `knopf()` in die Leiste setzen. Im Menü „Mehr“: dort in die Liste `liste`.

### Mobiles Layout ändern

Die Blöcke `@media (max-width:999px)` und `@media (max-width:640px)` am Ende von `quelle/stil.css` bearbeiten. Die Grenze 999 steht zusätzlich in `schmal` in `quelle/programm.js`.
