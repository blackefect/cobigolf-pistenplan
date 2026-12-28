# Dokumentation bauen

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Checklisten](26_CHECKLISTS.md)
<!-- /nur-web -->

## Ein Befehl

```bash
npm ci               # nur beim ersten Mal und nach geänderten Werkzeugen
npm run docs:build
```

Das Ergebnis ist `docs/pdf/Cobigolf_Pistenplan_Technische_Gesamtdokumentation_v[Version]_[Datum].pdf`. Eine ältere Fassung im selben Ordner wird ersetzt, damit sich keine Kopien ansammeln. Frühere Fassungen liegen im Git-Verlauf.

## Voraussetzungen

| Was | Version | Hinweis |
| --- | --- | --- |
| Node.js | ab 22.13 | wie für das Projekt |
| npm-Pakete | feste Stände in `package-lock.json` | `npm ci` |
| Chrome, Edge oder Chromium | ab 131 | wird gesucht, nicht heruntergeladen. Eigener Ort über `PISTENPLAN_CHROME` |

Internet braucht nur `npm ci`. Kostenpflichtige Dienste sind nicht beteiligt.

## Ohne eigene Entwicklungsumgebung

1. Auf GitHub „Actions“, „Dokumentation“, „Run workflow“.
2. Nach dem Lauf unten auf der Seite des Laufs „dokumentation-pdf“ herunterladen.

Das geht, sobald der Ablauf `.github/workflows/dokumentation.yml` auf `main` liegt.

## Was beim Bauen geschieht

![Schritte von npm run docs:build](diagrams/rendered/dokumentation-bauen.svg)

| Schritt | Skript |
| --- | --- |
| Funktionsverzeichnis und Moduldiagramm aus dem Code erzeugen | `scripts/doku/verzeichnis.mjs` |
| Diagramme zeichnen | `scripts/doku/diagramme.mjs` |
| Inhalt gegen den Code prüfen | `scripts/doku/pruefen.mjs` |
| Markdown lesen und in Kapitel sortieren | `scripts/doku/lesen.mjs` |
| PDF drucken, Seitenzahlen eintragen, PDF prüfen | `scripts/doku/pdf.mjs` |
| Alles der Reihe nach aufrufen | `scripts/doku/bauen.mjs` |
| Bilder der Oberfläche aufnehmen, nur auf Aufruf | `scripts/doku/bildschirmfotos.mjs` |

Version, Datum und Git-Stand kommen aus `package.json`, der Uhr und Git. Das Datum gilt für deutsche Zeit.

## Weitere Befehle

| Befehl | Zweck |
| --- | --- |
| `npm run docs:pruefen` | Nur prüfen, kein PDF, kein Browser nötig |
| `npm run docs:bilder` | Bilder in `docs/screenshots/` neu aufnehmen |

## Was die Prüfung findet

- Links auf fehlende Dateien oder Abschnitte
- Pfade im Text, die es im Projekt nicht gibt
- Codeauszüge, die nicht mehr wörtlich in der Quelle stehen
- Funktionen, die in der [Code-Dokumentation](06_CODE_DOCUMENTATION.md) fehlen
- Umgebungsvariablen, die in [Konfiguration](10_CONFIGURATION.md) oder `.env.example` fehlen
- Endpunkte, die in [Schnittstellen](09_API.md) oder `docs/api/openapi.yaml` fehlen
- Abweichende Versionsnummern
- Abschnitte, die in keinem Kapitel des PDF vorkommen
- Muster, die wie Zugangsdaten aussehen

Am fertigen PDF prüft der Bau Kapitel, Lesezeichen, interne Links, Seitenzahlen im Verzeichnis, leere Seiten und Inhalte, die über den Rand ragen.

Nicht automatisch prüfbar ist, ob eine Beschreibung inhaltlich stimmt. Nach größeren Änderungen das betroffene Kapitel lesen.

## Schreibweise der Markdown-Dateien

| Was | Schreibweise |
| --- | --- |
| Neuer Abschnitt | Überschrift mit `##`, danach in `docs/templates/kapitel.json` eintragen |
| Hinweis, Warnung | `> [!NOTE]` oder `> [!WARNING]` in der ersten Zeile eines Zitats |
| Nur auf GitHub sichtbar | zwischen `<!-- nur-web -->` und `<!-- /nur-web -->` |
| Breite Tabelle im Querformat | `<!-- quer -->` in der Zeile davor |
| Codeauszug mit Prüfung | `<!-- aus: server/plan.mjs -->` in der Zeile vor dem Codeblock |
| Diagramm | Quelle in `docs/diagrams/source/NAME.mmd`, Bild `diagrams/rendered/NAME.svg` |

## Aufbau und Aussehen ändern

- **Reihenfolge der Kapitel:** `docs/templates/kapitel.json`. Ein Kapitel besteht aus Abschnitten beliebiger Dateien. Jeder Abschnitt muss genau einmal vorkommen, sonst bricht der Bau ab.
- **Aussehen:** `docs/templates/handbuch.css`.
- **Deckblatt und Dokumentinformationen:** `scripts/doku/pdf.mjs`.
- **Diagramme:** Farben in `scripts/doku/diagramme.mjs`. Höchstens 960 × 1300 Punkte, sonst wäre die Schrift im PDF zu klein.

## Abhängigkeiten der Dokumentation

Die Pakete und ihre Aufgaben stehen unter [Technologie-Stack](03_TECH_STACK.md#pakete-für-dokumentation-und-browserprüfungen). Zum Aktualisieren:

```bash
npm outdated
npm install --save-dev --save-exact PAKET@VERSION
npm run docs:build
```

Mermaid ist auf Version 12 festgehalten. Version 13.0.0 lieferte beim Test am 28. Dezember 2026 Bilder ohne eingebettete Farben, die außerhalb des Browsers schwarz erschienen.

## Versionshistorie der Dokumentation

| Fassung | Datum | Projektstand | Inhalt |
| --- | --- | --- | --- |
| 1.0 | 28. Dezember 2026 | 1.8.0, Commit `82a8086` | Erste vollständige technische Dokumentation mit Handbuch, Diagrammen und KI-Übergabe |

Die Dokumentation trägt die Versionsnummer des Projekts. Eine neue Zeile kommt dazu, wenn sich die Dokumentation selbst wesentlich ändert. Änderungen am Projekt stehen im `CHANGELOG.md`.
