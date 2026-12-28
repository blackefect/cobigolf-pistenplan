# ADR 0010: Alle Schläge sind gleichwertig

| Angabe | Wert |
| --- | --- |
| Datum | 27. Dezember 2026 |
| Status | gültig |
| Herkunft der Begründung | Auftrag |

**Ausgangssituation:** Ein Schlag war in Zeichnung und PDF hervorgehoben, Teile von Linien waren gestrichelt, Farben konnten sich wiederholen.

**Problem:** Der Betrachter soll jeden Schlag vollständig und ohne Vorliebe sehen.

**Entscheidung:** Gleiche Strichstärke, volle Angaben je Schlag, eine eigene Farbe, keine Strichelung. Überlappende Linien liegen nebeneinander.

**Begründung:** Ausdrücklicher Wunsch des Projektinhabers.

**Alternativen:** Hervorhebung nur beim Bearbeiten behalten. Das ist in der Zeichenfläche weiterhin so.

**Vorteile:** Beide Schläge sind auf einen Blick vergleichbar.

**Nachteile:** Die Verschiebung zeichnet Linien an gemeinsamen Stellen leicht versetzt.

**Konsequenzen:** `versatz` berechnet die Lage für Karte, Kacheln und PDF gemeinsam. Vergebene Farben sind beim Bearbeiten gesperrt.

**Betroffene Komponenten:** `quelle/programm.js`, `quelle/pdf.js`

**Spätere Änderung:** Strichstärke und Abstand sind Werte in `versatz`, `spuren` und `pdfSpuren`.
