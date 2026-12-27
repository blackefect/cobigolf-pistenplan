# ADR 0008: Fertiges Image auf ghcr.io

| Angabe | Wert |
| --- | --- |
| Datum | 27. Dezember 2026 |
| Status | gültig |
| Herkunft der Begründung | Auftrag, README |

**Ausgangssituation:** Bis Version 1.4 baute jeder Betreiber das Image selbst aus dem Repository.

**Problem:** Portainer und ähnliche Programme sollten ohne Dockerfile auskommen.

**Entscheidung:** GitHub Actions baut das Image nach bestandener Prüfung und legt es öffentlich auf ghcr.io ab. Die `docker-compose.yml` allein genügt.

**Begründung:** Ausdrücklicher Wunsch: Compose so anpassen, dass man mit Portainer ohne Dockerfile arbeiten kann.

**Alternativen:** Weiter selbst bauen, Docker Hub als Ablage.

**Vorteile:** Update mit einem Klick. Läuft auf amd64 und arm64.

**Nachteile:** Abhängigkeit von GitHub. Jeder Push auf `main` wird zur Veröffentlichung.

**Konsequenzen:** Versionsnummern werden nie überschrieben. Der Job `abrufen` prüft den Weg eines fremden Betreibers.

**Betroffene Komponenten:** `docker-compose.yml`, `docker-compose.bauen.yml`, `.github/workflows/pruefen.yml`

**Spätere Änderung:** Andere Ablage: Name des Images in Ablauf und Compose-Datei ändern.
