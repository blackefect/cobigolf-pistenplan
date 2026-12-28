# ADR 0014: Dokumentation als Markdown, PDF über den Browser

| Angabe | Wert |
| --- | --- |
| Datum | 28. Dezember 2026 |
| Status | gültig |
| Herkunft der Begründung | Auftrag zur Gesamtdokumentation |

**Ausgangssituation:** Das Projekt soll ohne Chatverlauf übergeben werden können. Verlangt waren Markdown-Dateien, ein PDF-Handbuch und ein Befehl, der es neu erzeugt.

**Problem:** Dokumentation veraltet schnell, und PDF-Werkzeuge bringen oft viele Voraussetzungen mit.

**Entscheidung:** Markdown in `docs/`, Diagramme als Mermaid, PDF mit einem vorhandenen Chrome oder Edge. Vor dem Bau vergleicht eine Prüfung die Texte mit dem Code.

**Begründung:** Passt zu Node.js und JavaScript im Projekt. Der Browser liefert Schrift, Vektoren, Lesezeichen und Links ohne weitere Programme.

**Alternativen:** WeasyPrint oder LaTeX, Pandoc, ein Dokumentationsdienst.

**Vorteile:** Ein Befehl: `npm run docs:build`. Auf GitHub direkt lesbar.

**Nachteile:** Rund 140 MB Werkzeuge in `node_modules`, nur für die Dokumentation.

**Konsequenzen:** Neue Funktionen, Endpunkte und Variablen ohne Beschreibung lassen die Prüfung scheitern.

**Betroffene Komponenten:** `docs/`, `scripts/doku/`, `.github/workflows/dokumentation.yml`

**Spätere Änderung:** Die Markdown-Dateien sind unabhängig vom Werkzeug und lassen sich mit jedem anderen bauen.
