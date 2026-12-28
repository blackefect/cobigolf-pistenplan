# Checklisten

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Glossar](25_GLOSSARY.md) · weiter: [Dokumentation bauen](27_DOCUMENTATION_BUILD.md)
<!-- /nur-web -->

Die Listen zum Testen und zum Deployment stehen unter [Tests](17_TESTING.md#manuelle-testcheckliste).

## Erste Inbetriebnahme

- [ ] Docker läuft, `docker-compose.yml` liegt bereit
- [ ] Eigenes Passwort in `.env` oder Portainer eingetragen und in der Passwortverwaltung notiert
- [ ] Container ist `healthy`
- [ ] Als `admin` angemeldet, zweites Admin-Konto für eine Vertrauensperson angelegt
- [ ] Copyright, Impressum und Datenschutz eingetragen, falls nötig
- [ ] Bei Zugang aus dem Internet: HTTPS eingerichtet, `PISTENPLAN_PROXY=1`, Port nur lokal erreichbar
- [ ] Erste Sicherung heruntergeladen

## Vor dem Update

- [ ] Changelog gelesen
- [ ] Sicherung heruntergeladen
- [ ] Bisherige Versionsnummer notiert
- [ ] Niemand bearbeitet gerade

## Nach dem Update

- [ ] Protokoll ohne `FEHLER` und `ACHTUNG`
- [ ] Startseite, eine Bahn und das PDF geöffnet
- [ ] Angemeldet und eine kleine Änderung gespeichert
- [ ] Copyright und Zusatz stehen noch da

## Neue Funktion

- [ ] Branch angelegt
- [ ] Fachliche Regeln geprüft
- [ ] Browser, Server und PDF berücksichtigt
- [ ] Alte Daten bleiben lesbar
- [ ] Test geschrieben
- [ ] `npm run bauen`, `npm run pruefen`, `npm run pruefen:browser`
- [ ] Dokumentation, Changelog, Version, PDF

## Fehlerbehebung

- [ ] Fehler nachgestellt
- [ ] Test geschrieben, der ihn zeigt
- [ ] Ursache behoben, nicht nur die Auswirkung
- [ ] Verwandte Stellen geprüft
- [ ] Eintrag im Changelog, bei bekannten Problemen Liste angepasst

## Dokumentation pflegen

- [ ] Betroffene Kapitel angepasst
- [ ] Diagramme noch richtig
- [ ] Bilder der Oberfläche neu aufgenommen, falls sichtbar geändert
- [ ] `AI_HANDOVER.md` und `AGENTS.md` stimmen noch
- [ ] `npm run docs:build` ohne Fehler, neues PDF eingecheckt

## Sicherheit, vierteljährlich

- [ ] Benutzerliste durchgesehen
- [ ] Image aktuell
- [ ] Sicherung probeweise eingespielt
- [ ] Protokoll auf ungewöhnliche Anmeldeversuche durchgesehen
- [ ] GitHub: Zwei-Faktor-Anmeldung aktiv, fremde Zugriffe entfernt
