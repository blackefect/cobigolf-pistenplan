# Backup und Wiederherstellung

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Architekturentscheidungen](20_ARCHITECTURE_DECISIONS.md) · weiter: [Git-Workflow](22_GIT_WORKFLOW.md)
<!-- /nur-web -->

## Was gesichert werden muss

| Was | In Git enthalten? | Wie sichern |
| --- | --- | --- |
| Quellcode, Oberfläche, Bilder, Tests, Dokumentation | ja | Spiegel des Repositories |
| Ausgangsstand des Plans | ja | wie oben |
| **Gespeicherte Pläne und Fassungen** | **nein** | Datenbank |
| **Benutzer, Rollen, abgeleitete Passwörter** | **nein** | Datenbank |
| **Copyright, Links, Zusatz** | **nein** | Datenbank |
| Werte aus `.env` oder Portainer | nein, mit Absicht | Passwortverwaltung |
| Fertiges Image | nein, liegt auf ghcr.io | `docker save`, oder neu bauen |
| Einrichtung von Proxy, Domain, Gerät | nein | eigene Aufzeichnung des Betreibers |
| CAD-Quellen der Bilder | nein | Archiv `Cobigolf_Vogelheim_Stand_2026-12-25.zip` |

> [!WARNING]
> Git sichert nur den Quellcode. Wer allein das Repository aufbewahrt, verliert bei einem Ausfall jeden in der Oberfläche gespeicherten Stand.

## Sicherungen erstellen

![Wege der Sicherung](diagrams/rendered/sicherung.svg)

| Weg | Inhalt | Wann sinnvoll |
| --- | --- | --- |
| Tägliche Kopie | Datenbank, 14 Tage, im selben Volume | Schutz vor Bedienfehlern, nicht vor Verlust des Geräts |
| Admin, „Sicherung herunterladen“ | Datenbank als Datei | Monatlich und vor jedem Update |
| `docker compose cp pistenplan:/daten ./sicherung` | Ganzer Ordner mit allen Kopien | Vor größeren Arbeiten am Gerät |
| „Als HTML-Datei herunterladen“ | Nur der Plan, ohne Benutzer | Zum Weitergeben oder als lesbare Kopie |

Sicherungsdateien enthalten Benutzernamen und abgeleitete Passwörter. Sie gehören auf einen geschützten, am besten verschlüsselten Datenträger. Der Ordner `sicherung/` und alle `*.sqlite` sind in `.gitignore` ausgeschlossen.

## Sicherung einspielen

1. Als Admin anmelden, „Sicherung“, „Sicherung einspielen …“.
2. Datei wählen und bestätigen.
3. Der Server prüft die Datei, legt den jetzigen Stand als `vorher-….sqlite` ab und ersetzt den Inhalt.
4. Alle melden sich neu an, mit den Passwörtern **aus der Sicherung**.

> [!NOTE]
> Beim nächsten Neustart gleicht der Server `PISTENPLAN_PASSWORT` ab. Stammt die Sicherung aus einer Zeit mit anderem Startpasswort, gilt danach für `admin` wieder der aktuelle Eintrag.

## Reihenfolge der Wiederherstellung

![Welcher Fall braucht welchen Weg?](diagrams/rendered/wiederherstellung.svg)

1. Gerät mit Docker
2. `docker-compose.yml`
3. `PISTENPLAN_PASSWORT`, bei Betrieb hinter einem Proxy auch `PISTENPLAN_PROXY`
4. Container starten, der Ausgangsstand erscheint
5. Sicherung einspielen
6. Proxy und Domain wieder verbinden
7. Prüfen nach der Liste unten

### Funktionsfähigkeit prüfen

- [ ] `docker compose ps` zeigt `healthy`
- [ ] Der Plan zeigt den zuletzt gespeicherten Stand, nicht den Ausgangsstand
- [ ] Anmelden klappt, die Benutzerliste stimmt
- [ ] Copyright und Links stehen unten auf der Seite
- [ ] Eine Änderung lässt sich speichern
- [ ] Unter `/daten/sicherungen` liegt eine Kopie von heute

## Disaster-Recovery-Handbuch

### Szenario 1: Verlust des lokalen Entwicklungsrechners

**Betroffen:** nur nicht hochgeladene Änderungen. **Vorgehen:** Neuen Rechner nach [Installation](11_INSTALLATION.md) einrichten und das Repository klonen. **Vorbeugen:** Täglich auf einen Branch hochladen.

### Szenario 2: Verlust der Entwicklungsplattform

Gemeint ist ein Ausfall oder die Sperre von GitHub.

1. Einen vorhandenen Klon oder Spiegel nehmen, er enthält den ganzen Verlauf.
2. Bei einem anderen Anbieter ein leeres Repository anlegen und hochladen:

   ```bash
   git remote set-url origin NEUE-ADRESSE
   git push --all && git push --tags
   ```

3. Image-Namen in `docker-compose.yml` und im Ablauf anpassen, siehe [Migration](23_MIGRATION.md#anderer-git-anbieter-und-andere-image-ablage).
4. Betreiber informieren. Laufende Installationen arbeiten unverändert weiter.

### Szenario 3: Ausfall des Hosting-Anbieters

Neues Gerät oder neuer Anbieter mit Docker, dann wie [Szenario 4](#szenario-4-verlust-des-servers). DNS auf die neue Adresse umstellen.

### Szenario 4: Verlust des Servers

```bash
mkdir pistenplan && cd pistenplan
curl -fLO https://raw.githubusercontent.com/blackefect/cobigolf-pistenplan/main/docker-compose.yml
printf "PISTENPLAN_PASSWORT='%s'\n" 'EIGENES-PASSWORT' > .env
docker compose up -d
```

Danach anmelden und die letzte Sicherung einspielen. Ohne Sicherung bleibt nur der Ausgangsstand aus dem Image oder eine früher geladene HTML- oder PDF-Datei. Aus der HTML-Datei lässt sich der Plan übernehmen: bearbeiten, „Mehr“, „Daten aus anderer Datei übernehmen“.

### Szenario 5: Beschädigung der Datenbank

Der Server meldet `Die Datenbank … ist beschädigt`, startet nicht und ändert nichts.

```bash
docker compose cp pistenplan:/daten ./sicherung
docker compose run --rm pistenplan mv /daten/pistenplan.sqlite /daten/pistenplan.kaputt
docker compose up -d
```

Dann als `admin` anmelden und die neueste brauchbare Kopie aus `./sicherung/sicherungen` einspielen. Diesen Ablauf prüft GitHub bei jeder Veröffentlichung im Schritt „Beschädigte Datenbank nach der Anleitung ersetzen“.

### Szenario 6: Fehlerhaftes Deployment

1. Vorige Version festlegen: `PISTENPLAN_VERSION='1.7.0'` und `docker compose up -d`.
2. Startet sie wegen einer neueren Datenbank nicht, die Sicherung von vor dem Update einspielen.
3. Fehler im Code mit `git revert` zurücknehmen, siehe [Deployment](12_DEPLOYMENT.md#vorherige-version-wiederherstellen).

### Szenario 7: Verlust des Zugangs zu einem externen Dienst

| Dienst | Folge | Vorgehen |
| --- | --- | --- |
| GitHub-Konto | Keine Updates mehr | Wiederherstellungscodes nutzen, sonst Szenario 2 |
| ghcr.io | Neue Geräte bekommen kein Image | Selbst bauen: `docker compose -f docker-compose.yml -f docker-compose.bauen.yml up -d` |
| Docker Hub | Image lässt sich nicht neu bauen | Vorhandenes Image weiter nutzen, anderes Node-Image eintragen |
| Domain | Adresse nicht erreichbar | Zugriff über die IP-Adresse, neue Domain |

### Szenario 8: Wechsel des KI-Modells

Repository öffnen, `AI_HANDOVER.md` lesen lassen und einen Prompt aus `AI_START_PROMPT.md` verwenden. Regeln stehen in `AGENTS.md`. Mehr unter [Übergabe](24_AI_HANDOVER_GUIDE.md).

### Szenario 9: Wechsel des Entwicklers

Schreibrecht auf GitHub geben, dieses Handbuch übergeben, gemeinsam einen Durchlauf von der Änderung bis zur Veröffentlichung machen. Bisherigen Zugängen die Rechte entziehen und `PISTENPLAN_PASSWORT` ändern, falls sie es kannten.

### Szenario 10: Vollständiger Neuaufbau des Systems

1. Repository aus Spiegel oder ZIP-Archiv wiederherstellen
2. Entwicklungsrechner nach [Installation](11_INSTALLATION.md) einrichten, `npm run pruefen`
3. Bei einem Git-Anbieter hochladen, Ablauf und Image-Ablage einrichten
4. Image veröffentlichen oder lokal bauen
5. Gerät nach [Deployment](12_DEPLOYMENT.md#erstmaliges-deployment) einrichten
6. Letzte Sicherung einspielen und prüfen

Dafür nötig sind: Repository oder Archiv, letzte Datenbanksicherung, `PISTENPLAN_PASSWORT` und, falls genutzt, Zugänge zu Domain und Proxy.
