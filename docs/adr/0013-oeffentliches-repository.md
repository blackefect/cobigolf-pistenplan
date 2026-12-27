# ADR 0013: Öffentliches Repository

| Angabe | Wert |
| --- | --- |
| Datum | 25. Dezember 2026 |
| Status | gültig |
| Herkunft der Begründung | Ausdrückliche Wahl des Projektinhabers |

**Ausgangssituation:** Das Projekt sollte auf GitHub liegen und von dort Updates beziehen.

**Problem:** Öffentlich oder privat?

**Entscheidung:** Das Repository ist öffentlich.

**Begründung:** Der Inhaber hat auf Rückfrage „Öffentlich lassen“ gewählt. Weitere Gründe sind nicht überliefert.

**Alternativen:** Privates Repository.

**Vorteile:** Image und Compose-Datei lassen sich ohne Anmeldung laden. Actions und Pakete sind kostenlos.

**Nachteile:** Jeder kann Code und Ausgangsstand lesen. Eine Lizenz fehlt noch.

**Konsequenzen:** Zugangsdaten dürfen nie eingecheckt werden.

**Betroffene Komponenten:** gesamtes Repository, `.gitignore`

**Spätere Änderung:** Umstellen in den GitHub-Einstellungen. Folgen stehen in `docs/13_EXTERNAL_SERVICES.md`.
