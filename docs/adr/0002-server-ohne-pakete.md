# ADR 0002: Node.js-Server ohne Zusatzpakete

| Angabe | Wert |
| --- | --- |
| Datum | 25. Dezember 2026 |
| Status | gültig |
| Herkunft der Begründung | Kommentar in `server/start.mjs`, README |

**Ausgangssituation:** Der Plan sollte als Docker-Container laufen und das Bearbeiten mit einem Passwort schützen.

**Problem:** Ein Server für wenige Endpunkte, der lange ohne Pflege laufen soll.

**Entscheidung:** Der Server nutzt nur Standardmodule von Node.js, darunter `node:http` und `node:sqlite`.

**Begründung:** Nachträglich abgeleitet: Ohne Pakete gibt es keine Schwachstellen in Abhängigkeiten und keinen Installationsschritt im Image.

**Alternativen:** Express, Fastify oder ein anderer Server wie Caddy mit Skripten. Eine Abwägung ist nicht überliefert.

**Vorteile:** Kleines, übersichtliches Image. Alles ist im Repository lesbar.

**Nachteile:** Cookies, Kopfzeilen und Einlesen sind selbst umgesetzt und müssen selbst getestet werden.

**Konsequenzen:** Mindestversion Node.js 22.13. Neue Endpunkte kommen in die Liste `wege`.

**Betroffene Komponenten:** `server/`, `Dockerfile`

**Spätere Änderung:** Die Funktionen der Endpunkte lassen sich in ein Framework übernehmen, weil Verteilung und Inhalt getrennt sind.
