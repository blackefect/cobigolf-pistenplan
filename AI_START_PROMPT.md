# Startprompts für KI-Modelle

Zum Kopieren für Claude, Claude Code, ChatGPT, Codex, Gemini, Cursor, GitHub Copilot, lokale Modelle und andere. Text in GROSSBUCHSTABEN ersetzen. Hat das Werkzeug keinen Zugriff auf den Projektordner, vorher `AI_HANDOVER.md`, `AGENTS.md` und die betroffenen Dateien hochladen, nie `.env` oder Datenbanken.

## Ausführlicher Startprompt

```text
Du übernimmst die Weiterentwicklung des Projekts "Cobigolf Pistenplan".
Es ist ein interaktiver Plan der Cobigolfanlage Essen-Vogelheim: Node.js-Server
ohne Zusatzpakete, SQLite, eine HTML-Seite ohne Framework, Betrieb als
Docker-Container, Veröffentlichung über GitHub Actions.

Arbeite so:

1. Lies zuerst AI_HANDOVER.md und AGENTS.md vollständig.
2. Lies danach docs/04_ARCHITECTURE.md, docs/07_BUSINESS_LOGIC.md und die Kapitel
   in docs/, die zur Aufgabe passen. Die Lesereihenfolge steht in AI_HANDOVER.md.
3. Sieh dir die Projektstruktur an und vergleiche sie mit docs/05_PROJECT_STRUCTURE.md.
4. Halte die Regeln aus AGENTS.md ein. Sie gehen deinen Gewohnheiten vor.
5. Respektiere die Architektur: keine Laufzeitpakete, kein Framework, keine fremden
   Dienste, Quellen in quelle/, nie Pistenplan.html von Hand ändern.
6. Beachte die Geschäftsregeln P1 bis P9 und R1 bis R8 in docs/07_BUSINESS_LOGIC.md.
7. Ändere nur, was für die Aufgabe nötig ist. Kein Aufräumen nebenbei.
8. Erhalte alle bestehenden Funktionen. Alte gespeicherte Daten müssen lesbar bleiben.
9. Prüfe vor jeder Änderung, wer die Stelle benutzt: docs/api/FUNKTIONSVERZEICHNIS.md
   und "Versteckte Abhängigkeiten" in docs/06_CODE_DOCUMENTATION.md.
10. Setze Änderungen in kleinen, nachvollziehbaren Schritten um und erkläre sie kurz.
11. Teste mit "npm run pruefen", bei Änderungen der Oberfläche auch mit
    "npm run pruefen:browser". Zeige mir das Ergebnis. Behaupte keine Tests, die du
    nicht ausgeführt hast.
12. Halte die Dokumentation aktuell, wie es AGENTS.md verlangt, auch CHANGELOG.md
    und das PDF mit "npm run docs:build".
13. Arbeite auf einem eigenen Branch. Ein Push auf main veröffentlicht sofort ein neues
    Docker-Image, das machst du nur, wenn ich es ausdrücklich sage. Kein Force-Push.
14. Schütze sensible Daten: Frage nie nach Passwörtern, gib keine aus und checke keine ein.
15. Kennzeichne Annahmen, die du nicht geprüft hast, als solche.

Antworte auf Deutsch, einfach und kurz.

Beginne noch nicht mit Änderungen. Fasse zuerst zusammen:
- was das Projekt tut und wie es aufgebaut ist
- welche Regeln du beachten wirst
- was dir unklar ist

Danach kommt meine Aufgabe:
AUFGABE
```

## Kompakter Startprompt

Für Modelle mit kleinem Kontextfenster.

```text
Projekt "Cobigolf Pistenplan": Node.js-Server ohne Pakete, SQLite, HTML-Seite ohne
Framework, Docker. Lies AI_HANDOVER.md, dann nur die Dateien zur Aufgabe.

Regeln: keine Laufzeitpakete. Pistenplan.html nie von Hand ändern, sondern quelle/ und
"npm run bauen". Neue Datenfelder auch in server/plan.mjs. Datenbankaufbau nur anhängen.
Alte Daten bleiben lesbar. Bestehende Funktionen erhalten, nichts nebenbei ändern.
Hinweis zu den Kartendaten bleibt. Keine Passwörter. Eigener Branch, kein Push auf main
ohne meine Zustimmung. Testen mit "npm run pruefen". Dokumentation in docs/ und
CHANGELOG.md mitpflegen. Ungeprüfte Annahmen benennen. Antworte auf Deutsch.

Aufgabe: AUFGABE
```

## Prompt zur Fehlerbehebung

```text
Im Projekt "Cobigolf Pistenplan" gibt es einen Fehler. Lies AI_HANDOVER.md, AGENTS.md
und docs/18_TROUBLESHOOTING.md.

Beobachtung: WAS PASSIERT
Erwartet: WAS PASSIEREN SOLLTE
Schritte: WIE ES ENTSTEHT
Version, Gerät, Browser: ANGABEN
Meldungen aus Protokoll oder Konsole: TEXT, OHNE PASSWÖRTER

Gehe so vor:
1. Nenne mögliche Ursachen und wie du sie unterscheidest.
2. Stelle den Fehler nach, am besten mit einem neuen Test in pruefung/.
3. Zeige mir die Ursache mit Datei und Funktion, bevor du etwas änderst.
4. Behebe die Ursache mit möglichst wenig Änderung.
5. Prüfe verwandte Stellen und führe alle Tests aus.
6. Ergänze CHANGELOG.md und die betroffene Dokumentation.
Lässt sich der Fehler nicht nachstellen, sag das und rate nicht.
```

## Prompt für neue Funktionen

```text
Im Projekt "Cobigolf Pistenplan" soll eine neue Funktion entstehen. Lies AI_HANDOVER.md,
AGENTS.md, docs/07_BUSINESS_LOGIC.md und docs/15_MAINTENANCE.md.

Wunsch: BESCHREIBUNG
Für wen: BESUCHER, BEARBEITER ODER ADMINS

Gehe so vor:
1. Beschreibe in wenigen Sätzen, was sich für Benutzer ändert.
2. Liste die betroffenen Dateien auf: Browser, Server, Datenbank, PDF, Einzeldatei.
3. Prüfe, ob eine Geschäftsregel oder Architekturentscheidung dagegen spricht.
4. Frage nur, wenn die Antwort das Ergebnis wirklich verändert.
5. Setze die Funktion auf einem eigenen Branch um, mit Tests.
6. Prüfe, dass alte Daten und eine ältere Einzeldatei weiter funktionieren.
7. Erhöhe die Version, ergänze CHANGELOG.md, README.md und docs/, baue das PDF neu.
8. Zeige mir am Ende: Änderungen, Testergebnisse, was ungeprüft ist.
```

## Prompt zur Projektanalyse

```text
Analysiere das Projekt "Cobigolf Pistenplan", ohne etwas zu ändern.
Lies AI_HANDOVER.md und die Dokumentation in docs/, dann den Quellcode in server/,
quelle/ und pruefung/.

Prüfe:
1. Stimmt die Dokumentation mit dem Code überein? Nenne Abweichungen mit Datei und Stelle.
2. Welche Fehler, Sicherheitslücken oder Wartungsrisiken findest du, die noch nicht in
   docs/19_KNOWN_ISSUES.md oder docs/16_SECURITY.md stehen?
3. Welche Tests fehlen für kritische Abläufe?
Trenne bestätigte Befunde von Vermutungen. Ordne nach kritisch, hoch, mittel, niedrig.
```

## Prompt zur vollständigen Projektübernahme

```text
Du übernimmst das Projekt "Cobigolf Pistenplan" vollständig von einem anderen KI-Modell.
Den früheren Chatverlauf gibt es nicht. Alles Nötige steht im Repository.

Phase 1, lesen: AI_HANDOVER.md, AGENTS.md, README.md, danach docs/ von 01 bis 27,
zuletzt den Quellcode.
Phase 2, prüfen: Richte das Projekt nach docs/11_INSTALLATION.md ein. Führe
"npm run pruefen", "npm ci", "npm run pruefen:browser" und "npm run docs:pruefen" aus.
Starte den Server lokal mit einem ausgedachten Passwort und sieh dir die Seite an.
Phase 3, berichten:
- Projekt in eigenen Worten, höchstens eine Seite
- Ergebnisse aller ausgeführten Befehle
- Unklarheiten, Widersprüche, fehlende Angaben
- die drei wichtigsten Risiken
- was du von mir brauchst, zum Beispiel Zugriffsrechte
Phase 4: Warte auf meine erste Aufgabe. Ändere bis dahin nichts und lade nichts hoch.

Halte dich dauerhaft an AGENTS.md. Frage nie nach Passwörtern.
```
