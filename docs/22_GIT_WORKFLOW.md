# Git und Versionsverwaltung

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Backup und Wiederherstellung](21_BACKUP_AND_RESTORE.md) · weiter: [Migration](23_MIGRATION.md)
<!-- /nur-web -->

## Stand des Repositories

| Angabe | Stand vom 28. Dezember 2026 |
| --- | --- |
| Repository | <https://github.com/blackefect/cobigolf-pistenplan>, öffentlich |
| Remote | `origin` |
| Standardbranch | `main` |
| Weitere Branches | **docs/complete-project-documentation** für diese Dokumentation |
| Branch-Schutz | nicht eingerichtet |
| Tags und Releases | keine. Versionen gibt es als Marken am Image ab 1.5.0 |
| Pull Requests | bisher keine |
| Git LFS, Submodule | nicht verwendet |
| Automatische Abläufe | `pruefen.yml`, `dokumentation.yml` |
| Automatisches Deployment | Das Image wird veröffentlicht. Auf Geräten installiert sich nichts von selbst |

## Branch-Konzept

- **`main`** ist immer der veröffentlichte Stand. Jeder Push dorthin erzeugt ein neues Image.
- **Arbeitsbranches** heißen kurz nach ihrem Inhalt, zum Beispiel `tempo-feld` oder `docs/…` für Dokumentation.
- Ein Pull Request löst die Prüfung aus, veröffentlicht aber nichts.

Bis Version 1.8.0 gingen Änderungen direkt auf `main`. Für die Zukunft ist der Weg über Branch und Pull Request empfohlen.

## Commit-Konventionen

- Deutsch, erste Zeile sagt, was sich ändert, höchstens etwa 72 Zeichen
- Bei einer neuen Version beginnt sie mit `Version X.Y.Z: `
- Danach eine Leerzeile und Stichpunkte mit den Einzelheiten
- `Pistenplan.html` gehört in denselben Commit wie die Änderung in `quelle/`

Beispiel aus dem Verlauf:

```text
Version 1.7.0: Untertitel entfernt

- Keine Untertitel mehr bei den Bahnen, im Kopf der Seite und im PDF
- Eingabefelder dafür entfernt, bereits gespeicherte werden nicht mehr ausgeliefert
- Datenformat bleibt gleich, ältere Versionen können die Daten weiter lesen
```

## Versionsnummern

Die Version steht nur in `package.json`. Der Ablauf liest sie und vergibt die Marke am Image.

| Stelle | Wann erhöhen | Beispiel |
| --- | --- | --- |
| Erste | Alte Daten sind nicht mehr lesbar oder der Betrieb ändert sich grundlegend | 2.0.0 |
| Zweite | Neue oder entfernte Funktion | 1.8.0 → 1.9.0 |
| Dritte | Reine Fehlerbehebung | 1.8.0 → 1.8.1 |

Diese Regel fasst die bisherige Praxis zusammen. Ohne Erhöhung aktualisiert ein Push nur `latest`, eine vorhandene Versionsmarke bleibt unverändert.

## Befehle für die tägliche Arbeit

### Repository klonen

```bash
git clone https://github.com/blackefect/cobigolf-pistenplan.git
cd cobigolf-pistenplan
```

### Änderungen abrufen

```bash
git switch main
git pull --ff-only
```

`--ff-only` bricht ab, wenn eigene Commits im Weg stehen, statt ungefragt zusammenzuführen.

### Neuen Branch erstellen

```bash
git switch -c tempo-feld
```

### Änderungen überprüfen

```bash
git status                       # was ist geändert?
git diff                         # noch nicht vorgemerkte Änderungen
git diff --cached                # vorgemerkte Änderungen
```

`Pistenplan.html` zeigt Git dabei nur als geändert an, weil sie erzeugt ist (`.gitattributes`).

### Änderungen speichern und Commit erstellen

```bash
npm run bauen && npm run pruefen
git add -A
git diff --cached --stat         # steht nur drin, was hineinsoll?
git commit
```

### Änderungen hochladen

```bash
git push -u origin tempo-feld
```

Danach auf GitHub einen Pull Request öffnen und die Prüfung abwarten.

### Branch zusammenführen

Auf GitHub über „Merge pull request“, oder auf der Kommandozeile:

```bash
git switch main && git pull --ff-only
git merge --no-ff tempo-feld
git push                         # veröffentlicht ein neues Image
git branch -d tempo-feld         # löscht nur, wenn alles übernommen ist
```

### Versionshistorie anzeigen und vergleichen

```bash
git log --oneline -20
git log -p -- server/ablage.mjs              # Verlauf einer Datei
git diff 33971c3 ccc15e4 -- server quelle    # zwei Stände vergleichen
git show ccc15e4                             # einen Commit ansehen
```

### Frühere Version wiederherstellen

```bash
git switch --detach 33971c3      # nur ansehen und ausprobieren
git switch -                     # zurück zum vorigen Branch
git revert ccc15e4               # eine Änderung durch einen neuen Commit zurücknehmen
```

`git revert` ist der sichere Weg auf `main`, weil der Verlauf erhalten bleibt.

### Einzelne Datei wiederherstellen

```bash
git restore quelle/stil.css                      # verwirft eigene Änderungen an der Datei
git restore --source 33971c3 quelle/stil.css     # holt einen früheren Stand
```

> [!WARNING]
> `git restore` verwirft nicht eingecheckte Änderungen endgültig.

### Merge-Konflikte behandeln

1. `git status` nennt die betroffenen Dateien.
2. In Quelldateien die Stellen zwischen `<<<<<<<` und `>>>>>>>` auflösen.
3. In `Pistenplan.html` nichts von Hand auflösen, sondern neu bauen:

   ```bash
   git checkout --theirs Pistenplan.html
   npm run bauen
   git add -A && git commit
   ```

4. `npm run pruefen` ausführen.

Abbrechen geht jederzeit mit `git merge --abort`.

## Gefährliche Befehle

| Befehl | Wirkung | Stattdessen |
| --- | --- | --- |
| `git push --force` | Überschreibt den Verlauf auf GitHub, fremde Arbeit geht verloren | Neuen Commit anlegen |
| `git reset --hard` | Verwirft alle Änderungen und Commits danach | `git stash` oder neuer Branch |
| `git clean -fdx` | Löscht auch `.env`, Datenordner und Sicherungen im Projektordner | Einzelne Dateien löschen |
| `git branch -D` | Löscht einen Branch, auch wenn er nicht übernommen ist | `git branch -d` |

## Automatische Abläufe

Aufbau und Marken sind unter [Build und Veröffentlichung](12_DEPLOYMENT.md#build-und-veröffentlichung) beschrieben. Den Zustand zeigt der Reiter „Actions“ oder das Werkzeug `gh`:

```bash
gh run list --limit 5
gh run view --log-failed
```
