# ADR 0007: Gestaltung im Stil der Vereinsseite

| Angabe | Wert |
| --- | --- |
| Datum | 26. Dezember 2026 |
| Status | gültig |
| Herkunft der Begründung | Auftrag, README |

**Ausgangssituation:** Das Aussehen sollte sich nach der Seite blau-gold-essen.de richten.

**Problem:** Wiedererkennbar sein, ohne fremde Inhalte zu übernehmen.

**Entscheidung:** Farben, Schrift und Aufbau orientieren sich an der Vereinsseite. Wappen und Fotos sind nicht enthalten.

**Begründung:** Wunsch des Projektinhabers. Für Wappen und Fotos lag keine Datei mit Freigabe vor.

**Alternativen:** Eigenständige Gestaltung wie in den Versionen bis 1.3.

**Vorteile:** Passt zum Auftritt des Vereins. Gute Lesbarkeit durch klare Kontraste.

**Nachteile:** Ändert der Verein seinen Auftritt, passt es nicht mehr automatisch.

**Konsequenzen:** Alle Farben stehen als Variablen in `quelle/stil.css`, fürs PDF zusätzlich in `PF`.

**Betroffene Komponenten:** `quelle/stil.css`, `quelle/pdf.js`

**Spätere Änderung:** Farben zentral ändern, Wappen nachreichen, siehe `docs/14_DESIGN_SYSTEM.md`.
