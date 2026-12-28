# ADR 0009: Linien aus dem Video entfernt

| Angabe | Wert |
| --- | --- |
| Datum | 27. Dezember 2026 |
| Status | gültig |
| Herkunft der Begründung | Auftrag, Code in `server/umstieg.mjs` |

**Ausgangssituation:** Der Ausgangsstand enthielt neben den Linien nach dem Vereinsplan auch Linien, die aus einem Video gemessen waren.

**Problem:** Sie sollten verschwinden, auch aus bereits gespeicherten Daten, ohne eigene Arbeit zu löschen.

**Entscheidung:** Ein einmaliger Umstieg beim Start entfernt genau die unveränderten Linien. Erkannt werden sie an Kennung und Fingerabdruck.

**Begründung:** Ausdrücklicher Wunsch. Von Hand umgezeichnete Linien gelten als eigene Arbeit und bleiben.

**Alternativen:** Nur den Ausgangsstand ändern, alles mit der Kennung löschen.

**Vorteile:** Kein Datenverlust, der alte Stand bleibt als Fassung.

**Nachteile:** Zusätzlicher Code, der nur einmal gebraucht wird.

**Konsequenzen:** `angaben.ohneVideoLinien` merkt sich die Erledigung. Der vierte Punktwert muss im Speicherformat bleiben, sonst passen die Fingerabdrücke nicht.

**Betroffene Komponenten:** `server/umstieg.mjs`, `quelle/ausgangsstand.json`

**Spätere Änderung:** Entfernen, sobald keine Installation mit Version 1.4 oder älter mehr existiert.
