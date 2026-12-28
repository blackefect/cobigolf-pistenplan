# ADR 0006: PDF entsteht im Browser

| Angabe | Wert |
| --- | --- |
| Datum | 25. Dezember 2026 |
| Status | gültig |
| Herkunft der Begründung | Auftrag, Kommentare in `quelle/pdf.js` |

**Ausgangssituation:** Der ganze Plan sollte wieder als PDF ausgegeben werden können.

**Problem:** Scharfe Zeichnungen, eingebettete Schrift, ohne Dienst und möglichst auch in der Einzeldatei.

**Entscheidung:** `quelle/pdf.js` schreibt die Datei selbst. Linien und Karte bleiben Vektoren.

**Begründung:** Nachträglich abgeleitet: Der Weg funktioniert ohne Server, zeigt genau den sichtbaren Stand und braucht keine Bibliothek.

**Alternativen:** Druckfunktion des Browsers, eine PDF-Bibliothek, Erzeugung am Server mit Chromium.

**Vorteile:** In jeder Größe scharf, durchsuchbarer Text, klickbares Verzeichnis, geringe Dateigröße.

**Nachteile:** Rund 1.000 Zeilen eigener Code. Neue Bildbausteine müssen übersetzt werden.

**Konsequenzen:** `quelle/bauen.mjs` lässt nur Bilder zu, die `bildBefehle` versteht.

**Betroffene Komponenten:** `quelle/pdf.js`, `quelle/schrift.mjs`, `quelle/bauen.mjs`

**Spätere Änderung:** Austauschbar, solange `alsPdf()` weiter eine Datei liefert.
