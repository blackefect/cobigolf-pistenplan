# Übergabe an Entwickler und KI-Modelle

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Migration](23_MIGRATION.md) · weiter: [Glossar](25_GLOSSARY.md)
<!-- /nur-web -->

## Übergabe an andere Entwickler

### Was übergeben wird

| Was | Woher | An wen |
| --- | --- | --- |
| Quellcode und Dokumentation | Repository oder ZIP-Archiv | jeder Entwickler |
| Schreibrecht | GitHub, „Settings“, „Collaborators“ | nur wer veröffentlichen soll |
| Sicherung der Datenbank | Betreiber, Admin-Fenster | nur bei Bedarf, enthält Benutzernamen |
| `PISTENPLAN_PASSWORT` und Zugang zum Gerät | Betreiber | nur wer den Betrieb übernimmt |
| CAD-Archiv vom 25. Dezember 2026 | Projektinhaber | nur wer Bilder neu erzeugen will |

Zum Entwickeln genügt die erste Zeile. Echte Betriebsdaten sind dafür nicht nötig.

### Lesereihenfolge für Entwickler

1. [README](../README.md): Was tut das Projekt, wie startet es?
2. [Architektur](04_ARCHITECTURE.md): Welche Teile gibt es?
3. [Fachliche Regeln](07_BUSINESS_LOGIC.md#fachliche-regeln): Was darf sich nicht ändern?
4. [Code-Dokumentation](06_CODE_DOCUMENTATION.md): Wo steht was?
5. [Änderungsmatrix](15_MAINTENANCE.md#änderungsmatrix): Wie geht man bei einer Änderung vor?
6. `AGENTS.md`: verbindliche Regeln, auch für Menschen

### Erster Tag

1. [Schnellstart](11_INSTALLATION.md#schnellstart-für-erfahrene-entwickler) durchführen.
2. In der Oberfläche einmal alles benutzen: bearbeiten, speichern, Fassung zurückholen, PDF.
3. Einen Text in `quelle/programm.js` ändern, bauen, ansehen, wieder verwerfen.
4. `pruefung/server.test.mjs` lesen. Die Namen der Tests erklären das gewünschte Verhalten.

### Abnahme der Übergabe

- [ ] Neuer Entwickler hat das Projekt ohne Hilfe gestartet
- [ ] `npm run pruefen` läuft bei ihm durch
- [ ] Ein Pull Request mit einer kleinen Änderung ist geprüft und übernommen
- [ ] Er hat eine Sicherung geladen und wieder eingespielt
- [ ] Zugänge sind übertragen, alte entzogen

## Übergabe an andere KI-Modelle

Ein anderes KI-Modell braucht weder den bisherigen Chatverlauf noch ein bestimmtes Werkzeug.

| Datei | Zweck |
| --- | --- |
| `AI_HANDOVER.md` | Kompakter Überblick zum Einlesen am Anfang |
| `AI_START_PROMPT.md` | Fertige Prompts zum Kopieren |
| `AGENTS.md` | Verbindliche Regeln, viele Werkzeuge lesen sie von selbst |
| `CLAUDE.md` | Dasselbe für Claude Code, verweist auf `AGENTS.md` |

### So geht es je nach Werkzeug

| Werkzeug | Vorgehen |
| --- | --- |
| Claude Code, Codex, Cursor, GitHub Copilot und andere mit Zugriff auf den Ordner | Projekt öffnen und den ausführlichen Startprompt einfügen. Ob das Werkzeug `AGENTS.md` selbst liest, steht in dessen Anleitung |
| ChatGPT, Gemini, Claude im Browser | ZIP-Archiv oder einzelne Dateien hochladen, mindestens `AI_HANDOVER.md` und `AGENTS.md`, dann den Startprompt |
| Lokale Modelle mit kleinem Kontextfenster | Kompakten Startprompt, `AI_HANDOVER.md` und nur die betroffenen Dateien |

### Worauf man achten sollte

- **Zuerst nur lesen lassen.** Das Modell soll das Projekt in eigenen Worten beschreiben, bevor es ändert. Stimmt die Beschreibung mit den [fachlichen Regeln](07_BUSINESS_LOGIC.md#fachliche-regeln) überein?
- **Kleine Schritte.** Eine Änderung je Branch, dazwischen prüfen.
- **Nichts glauben, was sich prüfen lässt.** Testausgabe zeigen lassen, Seite selbst ansehen.
- **Keine Geheimnisse hochladen:** keine `.env`, keine Sicherung der Datenbank.
- **Veröffentlichen bleibt beim Menschen.** Ein Push auf `main` geht an alle Betreiber.

### Was erfahrungsgemäß schiefgeht

| Fehler | Folge | Gegenmittel |
| --- | --- | --- |
| `Pistenplan.html` direkt ändern | Änderung verschwindet beim nächsten Bau | Regel in `AGENTS.md`, `npm run pruefen` |
| Neues Datenfeld nur im Browser | Wert geht beim Speichern verloren | [Anleitung](15_MAINTENANCE.md#neue-angabe-am-schlag-ergänzen) |
| Bibliothek einbauen | Widerspricht der Architektur, die Content Security Policy blockiert fremde Quellen | [ADR 0001](adr/0001-eine-html-datei.md), [ADR 0002](adr/0002-server-ohne-pakete.md) |
| Vorhandenen Eintrag in `AUFBAU` ändern | Alte Datenbanken bleiben ohne die Änderung | [Datenbank](08_DATABASE.md#tabelle-erweitern-oder-neu-anlegen) |
| Angabe nur in `karte()` ergänzen | Fehlt im PDF bei langen Texten | beide Darstellungen ändern |
