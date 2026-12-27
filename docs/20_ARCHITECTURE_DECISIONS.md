# Architekturentscheidungen

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Bekannte Probleme](19_KNOWN_ISSUES.md) · weiter: [Backup und Wiederherstellung](21_BACKUP_AND_RESTORE.md)
<!-- /nur-web -->

## Übersicht der Entscheidungen

Jede Entscheidung steht als eigene Datei in `docs/adr/`. Die Zeile „Herkunft der Begründung“ sagt, worauf sie beruht. Sätze mit „Nachträglich abgeleitet“ sind Einschätzungen aus dem Code, keine überlieferten Gründe.

| Nr. | Entscheidung | Datum |
| --- | --- | --- |
| [0001](adr/0001-eine-html-datei.md) | Eine HTML-Datei ohne Framework | 25.12.2026 |
| [0002](adr/0002-server-ohne-pakete.md) | Node.js-Server ohne Zusatzpakete | 25.12.2026 |
| [0003](adr/0003-sqlite.md) | SQLite statt PostgreSQL | 25.12.2026 |
| [0004](adr/0004-admin-knopf.md) | Admin-Knopf statt versteckter Adresse | 25.12.2026 |
| [0005](adr/0005-passwort-aus-umgebung.md) | Startpasswort aus der Umgebung | 25.12.2026 |
| [0006](adr/0006-pdf-im-browser.md) | PDF entsteht im Browser | 25.12.2026 |
| [0007](adr/0007-gestaltung-wie-vereinsseite.md) | Gestaltung im Stil der Vereinsseite | 26.12.2026 |
| [0008](adr/0008-fertiges-image.md) | Fertiges Image auf ghcr.io | 27.12.2026 |
| [0009](adr/0009-video-linien-entfernt.md) | Linien aus dem Video entfernt | 27.12.2026 |
| [0010](adr/0010-schlaege-gleichwertig.md) | Alle Schläge sind gleichwertig | 27.12.2026 |
| [0011](adr/0011-format-bleibt-lesbar.md) | Speicherformat bleibt für ältere Versionen lesbar | 27.12.2026 |
| [0012](adr/0012-lizenzhinweis-fest.md) | Hinweis zu den Kartendaten bleibt fest | 27.12.2026 |
| [0013](adr/0013-oeffentliches-repository.md) | Öffentliches Repository | 25.12.2026 |
| [0014](adr/0014-dokumentation-als-code.md) | Dokumentation als Markdown, PDF über den Browser | 28.12.2026 |

## Neue Entscheidung festhalten

1. Nächste freie Nummer nehmen, Datei nach dem Muster der vorhandenen anlegen.
2. In der Tabelle oben eintragen und in `docs/templates/kapitel.json` ergänzen.
3. Eine überholte Entscheidung nicht löschen, sondern im Feld „Status“ auf die neue verweisen.
