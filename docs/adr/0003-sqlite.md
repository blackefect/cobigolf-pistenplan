# ADR 0003: SQLite statt PostgreSQL

| Angabe | Wert |
| --- | --- |
| Datum | 25. Dezember 2026 |
| Status | gültig |
| Herkunft der Begründung | Auftrag und README |

**Ausgangssituation:** Bis Version 1.1 lagen die Daten in JSON-Dateien. Mit Benutzern, Rollen und Copyright-Texten kamen weitere Daten dazu. Der Auftrag ließ „sqlite Datenbank oder einer Postgres Datenbank“ zu.

**Problem:** Daten sicher speichern, ohne den Betrieb zu erschweren.

**Entscheidung:** SQLite in einer einzelnen Datei, ohne WAL.

**Begründung:** Laut README: Dafür ist kein weiterer Container nötig. Laut Kommentar im Code: Ohne WAL bleibt die Datenbank eine einzige Datei, die sich einfach sichern lässt.

**Alternativen:** PostgreSQL in einem zweiten Container.

**Vorteile:** Keine Zugangsdaten, kein zweiter Dienst, Sicherung durch Kopieren einer Datei.

**Nachteile:** Nur ein Serverprozess. Kein Zugriff übers Netz.

**Konsequenzen:** Sicherungen entstehen mit `VACUUM INTO`. Den Aufbau hebt der Server beim Start selbst an.

**Betroffene Komponenten:** `server/datenbank.mjs` und alle Klassen mit `db`

**Spätere Änderung:** Siehe Migration auf PostgreSQL in `docs/23_MIGRATION.md`.
