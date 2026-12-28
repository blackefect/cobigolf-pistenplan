# Tests und Qualitätssicherung

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Sicherheit](16_SECURITY.md) · weiter: [Fehlerbehebung](18_TROUBLESHOOTING.md)
<!-- /nur-web -->

## Testkonzept

| Art | Vorhanden | Umsetzung |
| --- | --- | --- |
| Unit-Tests | wenig | `pruefung/schrift.test.mjs`, dazu Teile der Servertests, die Module direkt laden |
| Integrations- und API-Tests | ja | `pruefung/server.test.mjs` startet den echten Server und spricht über HTTP mit ihm |
| UI- und End-to-End-Tests | ja | `pruefung/browser.test.mjs` steuert Chrome oder Edge |
| Tests des Containers | ja | `.github/workflows/pruefen.yml` |
| Umstiegstests | ja | Daten aus Version 1.1, 1.4 und 1.6 in `pruefung/server.test.mjs` |
| Regressionstests | ja | Die genannten Tests laufen bei jedem Push und Pull Request |
| Lasttests | nein | – |
| Linting, Type-Checking | nein | Nur Prettier für die Formatierung |
| Testabdeckung | nicht gemessen | `node --test --experimental-test-coverage` wäre möglich |

Alle Tests legen eigene Ordner an und löschen sie wieder. Eine laufende Installation berühren sie nicht.

## Testbefehle

| Befehl | Was er prüft | Braucht |
| --- | --- | --- |
| `npm run pruefen` | Stand der HTML-Datei, 25 Servertests, 1 Schrifttest | Node.js |
| `npm run pruefen:browser` | Oberfläche, PDF, Einzeldatei, Admin-Fenster | `npm ci`, Chrome oder Edge |
| `npm run docs:pruefen` | Dokumentation gegen den Code | `npm ci` |
| `npm run bauen -- --pruefen` | Nur Stand der HTML-Datei | Node.js |

Einzelnen Test ausführen:

```bash
node --test --test-name-pattern="Konflikt" pruefung/server.test.mjs
```

## Was die Servertests abdecken

| Bereich | Tests |
| --- | --- |
| Zugriff | Besucher sehen keine Benutzerdaten, ohne Anmeldung geht nur Ansehen, Bearbeiter verwalten nichts, fremde Seiten schreiben nicht |
| Speichern | Konflikt, gleichzeitiges Speichern, ungültige Daten, Zurückholen |
| Benutzer | Anlegen, sperren, löschen, letzter Admin, eigenes Passwort |
| Anmeldung | Bremse, fehlendes oder kurzes Startpasswort, Sonderzeichen und Umlaute |
| Copyright | Prüfen, Ausliefern, gefährliche Links |
| Sicherung | Laden, Einspielen, unbrauchbare Dateien |
| Neustart und Umstieg | Daten bleiben, Version 1.1, 1.4 und 1.6, beschädigte Dateien, beschädigte Datenbank |

## Was die Browserprüfungen abdecken

| Bereich | Prüfung |
| --- | --- |
| Ansehen | Alle 18 Bahnen öffnen ohne Fehler, Angaben aller Schläge, Adresse und Zurück-Taste |
| Bearbeiten | Punkt ziehen, einfügen, löschen, Rückgängig, Wiederholen, vergebene Farben gesperrt |
| Entwurf und Datei | Entwurf überlebt Neuladen, Einzeldatei speichern und wieder öffnen, fremder Code bleibt Text |
| Server | Anmelden, speichern, Konflikt, Fassung zurückholen, Benutzer anlegen, Copyright |
| PDF | Seitenzahl, alle Texte, gleiche Strichstärke, keine Strichelung, Entwurf-Vermerk |
| Handy | Keine Überbreite, Tippen setzt einen Punkt |

## Ergebnisse vom 28. Dezember 2026

Tatsächlich ausgeführt mit dem Stand dieser Dokumentation:

| Prüfung | Befehl | Ergebnis | Fehler | Empfehlung |
| --- | --- | --- | --- | --- |
| Servertests, Node.js 22.24 | `npm run pruefen` | 26 von 26 bestanden | keine | bei jeder Änderung |
| Servertests, Node.js 24.24 | `npm run pruefen` | 26 von 26 bestanden | keine | Reihe 24 läuft im Image |
| Oberfläche, Chrome 159 | `npm run pruefen:browser` | 9 von 9 bestanden | keine | andere Browser ergänzen |
| Dokumentation gegen Code | `npm run docs:pruefen` | keine Abweichung | keine | vor jedem Push |
| PDF-Handbuch | `npm run docs:build` | gebaut und geprüft | keine | nach jeder Änderung an `docs/` |
| Schnittstellenbeschreibung | `npx @redocly/cli lint docs/api/openapi.yaml` | gültig | keine, 1 Hinweis, weil `localhost` als Adresse steht | – |
| Bekannte Schwachstellen | `npm audit` | 0 Meldungen | keine | vierteljährlich |
| Formatierung | `npx prettier@3 --check` | einheitlich | keine | – |
| Container aus eigenem Quelltext | `docker compose up` mit `docker-compose.bauen.yml` | läuft | keine | – |
| Umstieg von Version 1.4 im Container | eigenes Prüfskript, 104 Punkte | bestanden | keine | Skript liegt nicht im Repository |
| Ausführliche Prüfung der Oberfläche | eigenes Prüfskript, 243 Punkte | bestanden | keine | Wichtiges steht in `pruefung/browser.test.mjs` |
| PDF des Pistenplans | eigenes Prüfskript, 46 Punkte | bestanden | keine | wie oben |
| Einrichtung in leerem Ordner | Schritte aus [Installation](11_INSTALLATION.md) unter Linux | bestanden | `docs:build` ohne Git scheiterte am Ordner `daten`, behoben | – |

Nicht ausgeführt, nur beschrieben: Einrichtung unter Windows und macOS, Betrieb in Portainer, Firefox und Safari, Betrieb hinter einem echten Reverse Proxy.

## Testdaten

- Benutzer in Tests heißen „Petra Beispiel“, „Emil“ oder ähnlich und haben Passwörter, die nur im Test vorkommen.
- `pruefung/video-2.json` enthält eine alte Linie, um den Umstieg von Version 1.4 zu prüfen.
- Echte Daten aus einer Installation gehören nicht in Tests.

## Kritische Anwendungsfälle

Diese Fälle müssen vor jeder Veröffentlichung funktionieren, weil ein Fehler Daten kostet oder den Zugang nimmt:

1. Speichern, während jemand anderes gespeichert hat
2. Start mit einer Datenbank aus der vorigen Version
3. Sicherung laden und wieder einspielen
4. Anmelden nach einem Neustart
5. Zugriff ohne Anmeldung wird abgewiesen

## Manuelle Testcheckliste

- [ ] Startseite zeigt Karte, 18 Bahnen und den Hinweis zu den Kartendaten
- [ ] Bahn mit zwei und drei Schlägen zeigt alle Angaben
- [ ] „Ball rollen“ startet und hält an
- [ ] Anmelden als Admin und als Bearbeiter, Bereiche stimmen
- [ ] Punkt verschieben, rückgängig machen, wiederholen
- [ ] Text ändern, speichern, in einem zweiten Browser neu laden
- [ ] In zwei Browsern gleichzeitig speichern: Das Fenster zum Konflikt erscheint
- [ ] Frühere Fassung zurückholen
- [ ] Copyright, Link und weitere Angaben ändern: Sie stehen auf der Seite und im PDF
- [ ] PDF laden: vier Seiten, Verzeichnis anklickbar, alle Schläge sichtbar
- [ ] Sicherung laden und einspielen
- [ ] Dasselbe Ansehen auf einem Handy

## Checkliste vor jedem Deployment

- [ ] `npm run bauen` ausgeführt, `git status` zeigt keine vergessene Datei
- [ ] `npm run pruefen` bestanden
- [ ] Bei Änderungen an der Oberfläche `npm run pruefen:browser` bestanden
- [ ] Version in `package.json` erhöht, `CHANGELOG.md` ergänzt
- [ ] `npm run docs:pruefen` bestanden, PDF neu gebaut
- [ ] Keine Zugangsdaten in den Änderungen: `git diff --cached` durchgesehen
- [ ] Bei neuem Aufbau der Datenbank: Umstiegstest und Hinweis zur Sicherung in der README

## Fehlende und empfohlene Tests

| Lücke | Empfehlung | Priorität |
| --- | --- | --- |
| Andere Browser | Firefox und WebKit über das volle `playwright`-Paket | mittel |
| Barrierefreiheit | Automatische Prüfung, etwa mit axe | niedrig |
| Browserprüfungen vor der Veröffentlichung | Als Bedingung für den Job `veroeffentlichen` eintragen | mittel |
| Reverse Proxy | Test mit Caddy im Ablauf `pruefen.yml` | mittel |
| Große Datenmengen | Test mit 200 Fassungen und großen Plänen | niedrig |
