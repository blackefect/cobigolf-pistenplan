# ADR 0011: Speicherformat bleibt für ältere Versionen lesbar

| Angabe | Wert |
| --- | --- |
| Datum | 27. Dezember 2026 |
| Status | gültig |
| Herkunft der Begründung | Kommentar in `server/plan.mjs` |

**Ausgangssituation:** Version 1.7 entfernt die Untertitel. Die Felder `unter` und `art` waren bis dahin Pflicht.

**Problem:** Wer auf eine ältere Version zurückgeht, soll seine Daten weiter öffnen können.

**Entscheidung:** Die Felder bleiben leer im gespeicherten Plan. Beim Laden und Speichern fallen alte Inhalte weg.

**Begründung:** Laut Kommentar: damit ältere Versionen die Daten weiter lesen.

**Alternativen:** Felder streichen und die Formatnummer `fassung` erhöhen.

**Vorteile:** Rückkehr zu Version 1.6 bleibt möglich, solange der Aufbau der Datenbank gleich ist.

**Nachteile:** Altlast im Format.

**Konsequenzen:** Neue Felder müssen fehlen dürfen, siehe `zusatz` in `server/fusszeile.mjs`.

**Betroffene Komponenten:** `server/plan.mjs`, `quelle/programm.js`

**Spätere Änderung:** Erst bei einem bewussten Bruch mit alten Versionen aufräumen.
