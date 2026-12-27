# ADR 0012: Hinweis zu den Kartendaten bleibt fest

| Angabe | Wert |
| --- | --- |
| Datum | 27. Dezember 2026 |
| Status | gültig |
| Herkunft der Begründung | Auftrag, Text im Admin-Fenster |

**Ausgangssituation:** Betreiber können Copyright und Links selbst pflegen. Der Lageplan beruht auf Luftbildern und OpenStreetMap.

**Problem:** Der Betreiber wollte die Angaben erweitern. Die Lizenzen verlangen aber die Nennung der Quellen.

**Entscheidung:** Der vorgeschriebene Text ist fest eingebaut und im Fenster zu sehen. Darunter lässt sich ein eigener Zusatz eintragen.

**Begründung:** Laut Oberfläche: weil die Lizenzen der Kartendaten ihn verlangen.

**Alternativen:** Freier Text für alles.

**Vorteile:** Der Pflichthinweis kann nicht versehentlich verschwinden.

**Nachteile:** Korrekturen am Pflichttext brauchen eine neue Version.

**Konsequenzen:** `STAMM.kartenquelle` steht auf der Seite und im PDF, `FUSS.zusatz` direkt darunter.

**Betroffene Komponenten:** `quelle/stamm.json`, `server/fusszeile.mjs`, `quelle/verwaltung.js`

**Spätere Änderung:** Nur zusammen mit einer neuen Kartengrundlage.
