# Bekannte Probleme und technische Schulden

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Fehlerbehebung](18_TROUBLESHOOTING.md) · weiter: [Architekturentscheidungen](20_ARCHITECTURE_DECISIONS.md)
<!-- /nur-web -->

Aufwand: **klein** heißt wenige Zeilen, **mittel** ein abgegrenzter Umbau, **groß** ein Eingriff in mehrere Teile. Im Rahmen dieser Dokumentation wurde am Programm nichts geändert.

## Bekannte Fehler

Bestätigte Fehler, die Benutzer an einer Aufgabe hindern, sind mit Stand Version 1.8.0 **keine** bekannt. Diese kleineren Mängel sind am Code oder am Ergebnis nachgewiesen:

| Problem | Priorität | Auswirkung | Betroffene Dateien | Lösungsvorschlag | Aufwand |
| --- | --- | --- | --- | --- | --- |
| Im Verzeichnis auf Seite 1 des PDF rückt „Mensch ärgere dich nicht“ mit zwei Zeilen dicht an den nächsten Eintrag | Niedrig | Nur Optik | `quelle/pdf.js` | Höhe je Eintrag nach der Zeilenzahl berechnen | klein |
| Der Healthcheck prüft nur, ob der Server antwortet, nicht die Datenbank | Mittel | Ein Fehler beim Datenträger fällt erst beim Speichern auf | `server/start.mjs` | In `/gesund` eine einfache Abfrage ausführen | klein |
| Die tägliche Sicherung heißt nach dem Tag in UTC | Niedrig | Zwischen 0 und 1 Uhr, im Sommer bis 2 Uhr, trägt sie das Datum des Vortags | `server/sicherung.mjs` | Örtliches Datum verwenden oder so belassen | klein |
| Eine gespeicherte Einzeldatei enthält kein `theme-color`, die gebaute schon | Niedrig | Farbe der Browserleiste auf Handys | `quelle/programm.js` (`datei`), `quelle/bauen.mjs` | Gemeinsame Vorlage | klein |

## Offene Aufgaben

| Problem | Priorität | Auswirkung | Betroffene Dateien | Lösungsvorschlag | Aufwand |
| --- | --- | --- | --- | --- | --- |
| Keine Lizenzdatei im Repository | Hoch | Unklar, ob und wie andere den Code nutzen dürfen. Ohne Lizenz bleiben alle Rechte beim Inhaber | – | Der Inhaber entscheidet sich für eine Lizenz oder hält „Alle Rechte vorbehalten“ fest | klein |
| Sicherungen nur im selben Volume | Hoch | Ein defekter Datenträger nimmt Datenbank und Kopien mit | `server/sicherung.mjs` | Bis dahin regelmäßig herunterladen, später zweiter Ablageort | mittel |
| Nur mit Chrome geprüft | Mittel | Fehler in Firefox und Safari blieben unbemerkt | `pruefung/browser.test.mjs` | Prüfungen auch mit Firefox und WebKit | mittel |
| Browserprüfungen sind keine Bedingung für die Veröffentlichung | Mittel | Ein Fehler der Oberfläche kann in `latest` landen | `.github/workflows/pruefen.yml` | Als weiteren Job vor `veroeffentlichen` | klein |
| Kein Branch-Schutz | Mittel | Versehentlicher Push auf `main` veröffentlicht | GitHub-Einstellungen | Pull Request und bestandene Prüfung verlangen | klein |

## Technische Schulden

<!-- quer -->
| Problem | Priorität | Auswirkung | Betroffene Dateien | Lösungsvorschlag | Aufwand |
| --- | --- | --- | --- | --- | --- |
| Quellen der Karten- und Bahnbilder liegen außerhalb des Repositories | Mittel | Neue Bilder aus dem CAD-Modell nur mit dem Archiv vom 25. Dezember 2026 | `quelle/bilder/`, `quelle/stamm.json` | Archiv sicher verwahren. Erzeugende Skripte in ein eigenes Repository legen | mittel |
| Oberfläche ist eine Funktion mit rund 4.000 Zeilen aus drei Dateien | Mittel | Namen teilen sich einen Raum, Fehler zeigen sich erst im Browser | `quelle/programm.js`, `quelle/verwaltung.js`, `quelle/pdf.js` | In ES-Module aufteilen, dafür braucht das Bauskript einen Bündler | groß |
| `Pistenplan.html` ist erzeugt und trotzdem eingecheckt | Mittel | Das Repository wächst je Bau um gut 1 MB, bei parallelen Branches gibt es Konflikte | `Pistenplan.html`, `Dockerfile` | Erst beim Bau des Images erzeugen. Dann fehlt aber die Datei zum direkten Herunterladen | mittel |
| Kein Linter, keine Typprüfung | Mittel | Tippfehler fallen spät auf | ganzes Projekt | ESLint, oder `// @ts-check` mit JSDoc | mittel |
| Leere Altfelder `unter`, `art` und der vierte Punktwert | Niedrig | Unnötige Daten, erklärungsbedürftig | `server/plan.mjs`, `quelle/programm.js` | Erst streichen, wenn niemand mehr Version 1.6 nutzt. Fingerabdrücke in `server/umstieg.mjs` beachten | klein |
| Farben doppelt gepflegt für Seite und PDF | Niedrig | Können auseinanderlaufen | `quelle/stil.css`, `quelle/pdf.js` | Farben beim Bauen aus einer Quelle einsetzen | klein |
| Ähnliche Funktionen doppelt: `sicher` in Browser und Bauskript, `json` im Server | Niedrig | Änderungen an drei Stellen | `quelle/programm.js`, `quelle/bauen.mjs`, `server/seite.mjs` | Bei Umbau auf Module zusammenlegen | klein |
| Umstieg für Version 1.4 bleibt dauerhaft im Code | Niedrig | Mehr Code | `server/umstieg.mjs` | Entfernen, wenn keine alten Installationen mehr übrig sind | klein |
| Jede Fassung enthält den ganzen Plan | Niedrig | Bis rund 3,5 MB bei 200 Fassungen | `server/ablage.mjs` | Kein Handlungsbedarf bei dieser Größe | – |

Temporäre Lösungen, unbenutzte Komponenten oder auskommentierten Code gibt es nach Durchsicht aller Dateien nicht. Veraltete Laufzeitpakete kann es nicht geben, weil keine verwendet werden.

## Wartungs- und Übernahmerisiken

| Risiko | Einschätzung | Gegenmaßnahme |
| --- | --- | --- |
| Wissen steckte bisher im Chatverlauf | durch diese Dokumentation behoben | Dokumentation mitpflegen |
| Ein einziges GitHub-Konto kontrolliert alles | bestätigt | Zwei-Faktor-Anmeldung, Wiederherstellungscodes, Spiegel |
| `node:sqlite` ist vergleichsweise neu | Vermutung: Änderungen möglich | Tests bei jedem Wechsel der Node.js-Reihe |
| Deutsche Bezeichner im Code | Einschätzung: erschwert Entwicklern ohne Deutsch den Einstieg | [Glossar](25_GLOSSARY.md) |
| Rechte am Pistenplan des Vereins | nicht geprüft: Der Ausgangsstand folgt dem Plan „vogelheim_26“ | Mit dem Verein klären, falls noch nicht geschehen |

## Optimierungsmöglichkeiten

Vorschläge, keine Fehler. Reihenfolge nach Nutzen im Verhältnis zum Aufwand:

1. **Lizenz festlegen.** Klärt, was andere mit dem öffentlichen Code dürfen.
2. **Branch-Schutz und Browserprüfungen vor der Veröffentlichung.** Verhindert fehlerhafte Images.
3. **Zweiter Ablageort für Sicherungen,** zum Beispiel ein eingehängter Ordner auf einem anderen Gerät.
4. **Automatische Hinweise auf Updates** für Actions und Basis-Image über Dependabot, kostenlos in GitHub.
5. **Healthcheck mit Datenbankabfrage.**
6. **Prüfungen mit Firefox und WebKit.**
7. **Höchstdauer für Sitzungen.**
8. **Protokollgröße begrenzen** in `docker-compose.yml`.
9. **Oberfläche in Module aufteilen,** sobald größere neue Funktionen anstehen.
