# Änderungsverzeichnis

Neueste Version zuerst. Die Nummern stehen in `package.json`. Images gibt es ab Version 1.5.0 unter `ghcr.io/blackefect/cobigolf-pistenplan`. Hinweise zum Umstieg stehen in der [README](README.md#updates-holen).

## Dokumentation vom 28. Dezember 2026

Am Programm hat sich nichts geändert, die Version bleibt 1.8.0.

- Technische Dokumentation in `docs/` mit 27 Kapiteln, 14 Architekturentscheidungen, Diagrammen und OpenAPI-Beschreibung
- PDF-Handbuch, neu zu erstellen mit `npm run docs:build`
- `AGENTS.md`, `CLAUDE.md`, `AI_HANDOVER.md` und `AI_START_PROMPT.md` für die Weiterentwicklung
- Browserprüfungen in `pruefung/browser.test.mjs`, Start mit `npm run pruefen:browser`
- Ablauf `dokumentation.yml` auf GitHub, der Dokumentation und Oberfläche prüft
- Vorlage `.env.beispiel` heißt jetzt `.env.example`

## 1.8.0 vom 27. Dezember 2026

- Neues Feld „Weitere Angaben“ im Fenster „Admin“ unter „Copyright“
- Der Text steht auf der Seite und im PDF direkt unter dem Hinweis zu den Kartendaten
- Der vorgeschriebene Lizenzhinweis bleibt fest und ist im Fenster zu sehen

## 1.7.0 vom 27. Dezember 2026

- Untertitel entfernt: bei den Bahnen, im Kopf der Seite, im PDF und beim Bearbeiten
- Bereits gespeicherte Untertitel werden nicht mehr ausgeliefert
- Datenformat bleibt für ältere Versionen lesbar

## 1.6.0 vom 27. Dezember 2026

- PDF: alle Linien gleich dick, keine verdeckt die andere, volle Angaben zu jedem Schlag
- Bahnseite zeigt die Angaben aller Schläge nebeneinander
- Jeder Schlag hat eine eigene Farbe, vergebene Farben sind beim Bearbeiten gesperrt
- Keine gestrichelten Linien mehr, alte Daten werden beim Öffnen angepasst

## 1.5.0 vom 27. Dezember 2026

- Fertiges Docker-Image auf ghcr.io für amd64 und arm64, `docker-compose.yml` braucht kein Dockerfile mehr
- GitHub veröffentlicht das Image nach bestandener Prüfung
- PDF: bis zu sechs statt zwei Bahnen je Seite
- Aus dem Video gemessene Linien entfernt, bestehende Datenbanken werden einmalig bereinigt
- Spielspuren überall dünner

## 1.4.0 vom 26. Dezember 2026

- Neues Design in Marine und Gold im Stil der Vereinsseite, Schrift Nunito
- PDF im selben Stil

## 1.3.0 vom 25. Dezember 2026

- Knopf „PDF“ lädt den ganzen Pistenplan herunter, auch ohne Anmeldung

## 1.2.0 vom 25. Dezember 2026

- Knopf „Admin“ mit Verwaltungsfenster ersetzt die versteckte Seite `/bearbeiten`
- Benutzer mit Rollen, Fassungen, Copyright, Sicherung
- Alle Daten in einer SQLite-Datenbank, bisherige Dateien werden übernommen
- `PISTENPLAN_PASSWORT` gilt für den Benutzer `admin`, `PISTENPLAN_BEARBEITEN` entfällt

## 1.1.0 vom 25. Dezember 2026

- Passwort kommt zuverlässig aus der `.env` statt aus `passwort.txt`
- Server in Module aufgeteilt, Meldungen beim Start

## 1.0.0 vom 25. Dezember 2026

- Pistenplan als Docker-Container: Ansehen für alle, Bearbeiten mit Passwort, zentrales Speichern mit Sicherungen
- Automatische Prüfung auf GitHub
