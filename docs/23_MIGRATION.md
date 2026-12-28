# Migration auf andere Systeme

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Git-Workflow](22_GIT_WORKFLOW.md) · weiter: [Übergabe](24_AI_HANDOVER_GUIDE.md)
<!-- /nur-web -->

## Was sich austauschen lässt

| Bestandteil | Aufwand | Abschnitt |
| --- | --- | --- |
| Gerät oder Hosting-Anbieter | klein | [Umzug](12_DEPLOYMENT.md#umzug-auf-einen-anderen-server) |
| Docker | klein | [Betrieb ohne Docker](#betrieb-ohne-docker) |
| Git-Anbieter und Image-Ablage | klein | [Anderer Git-Anbieter](#anderer-git-anbieter-und-andere-image-ablage) |
| Datenbank | mittel | [Datenbank wechseln](#datenbank-wechseln) |
| Server in anderer Sprache | mittel | [Server ersetzen](#server-ersetzen) |
| Oberfläche mit Framework | groß | [Oberfläche ersetzen](#oberfläche-ersetzen) |
| Andere Anlage | mittel | [Andere Cobigolfanlage](#andere-cobigolfanlage) |

## Betrieb ohne Docker

Der Server ist ein gewöhnliches Node.js-Programm. Beispiel für Linux mit systemd, nicht Teil dieses Repositories und nicht geprüft:

```ini
# /etc/systemd/system/pistenplan.service
[Unit]
Description=Pistenplan
After=network.target

[Service]
User=pistenplan
WorkingDirectory=/opt/cobigolf-pistenplan
Environment=PORT=8080 PISTENPLAN_DATEN=/var/lib/pistenplan
EnvironmentFile=/etc/pistenplan.env
ExecStart=/usr/bin/node server/start.mjs
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

In `/etc/pistenplan.env` steht `PISTENPLAN_PASSWORT`, lesbar nur für root. Nötig sind nur `server/` und `Pistenplan.html`.

## Anderer Git-Anbieter und andere Image-Ablage

1. Repository mit allen Branches übertragen:

   ```bash
   git clone --mirror https://github.com/blackefect/cobigolf-pistenplan.git
   cd cobigolf-pistenplan.git
   git push --mirror NEUE-ADRESSE
   ```

2. Ablauf übersetzen. Die Schritte in `.github/workflows/pruefen.yml` sind gewöhnliche Shell-Befehle. Neu zu regeln sind nur Anmeldung und Name der Ablage.
3. Namen des Images ändern in `docker-compose.yml`, `Dockerfile` (Beschriftung `source`) und im Ablauf (`IMAGE`).
4. In der Dokumentation `REPO` in `scripts/doku/orte.mjs` und die Links in der README anpassen.
5. Betreiber tauschen die `docker-compose.yml` aus. Das Volume heißt gleich, die Daten bleiben.

## Datenbank wechseln

SQL steht in fünf Dateien: `server/datenbank.mjs`, `server/ablage.mjs`, `server/benutzer.mjs`, `server/anmeldung.mjs`, `server/sicherung.mjs`.

Für PostgreSQL zu ändern:

| Thema | Heute | PostgreSQL |
| --- | --- | --- |
| Zugriff | synchron | asynchron, alle Aufrufer brauchen `await` |
| Schlüssel | `INTEGER PRIMARY KEY AUTOINCREMENT` | `BIGINT GENERATED ALWAYS AS IDENTITY` |
| JSON | `TEXT` mit `json_valid` | `JSONB` |
| Platzhalter | `?` | `$1`, `$2` |
| Aufbauversion | `PRAGMA user_version` | eigene Tabelle |
| Konfliktprüfung | Vergleich im Arbeitsspeicher ohne `await` dazwischen | `UPDATE` oder `INSERT` mit Bedingung in einer Transaktion, sonst gewinnen zwei |
| Sicherung | `VACUUM INTO`, `ATTACH` | `pg_dump`, `pg_restore`, Bereich „Sicherung“ neu bauen |

> [!WARNING]
> Die Sicherheit bei gleichzeitigem Speichern beruht darauf, dass zwischen Prüfen und Schreiben kein anderer Code läuft. Mit einer asynchronen Datenbank muss sie eine Transaktion übernehmen.

Reihenfolge der Datenübernahme: `benutzer`, dann `fassungen` nach `id`, dann `angaben`. `sitzungen` nicht übernehmen, alle melden sich neu an. Die scrypt-Ableitungen bleiben gültig, wenn der neue Server dasselbe Format liest.

Ein Zugangspasswort zur Datenbank käme neu hinzu und gehört in eine Umgebungsvariable.

## Server ersetzen

Ein neuer Server muss leisten:

1. Die [Schnittstelle](09_API.md) mit denselben Statuscodes. Die Oberfläche wertet 200, 401, 409 und `warten` aus.
2. Die Startseite mit den Blöcken `daten` und `server` als JSON und den drei Teilen als Dateien, siehe `server/seite.mjs`.
3. Dieselben [Regeln](07_BUSINESS_LOGIC.md#fachliche-regeln), vor allem Konflikt, letzter Admin und Prüfung aller Eingaben.

`pruefung/server.test.mjs` spricht fast nur über HTTP mit dem Server. Startet man darin statt Node.js den neuen Server, dient die Datei als Abnahmetest.

## Oberfläche ersetzen

Daten und Schnittstelle bleiben gleich. Zu übernehmen sind vor allem die Berechnungen `kurve`, `versatz` und `lauf2zeit` und die Übersetzung der Linien auf die Karte über `pose`. Sie sind reine Funktionen und lassen sich fast unverändert kopieren.

## Andere Cobigolfanlage

1. `quelle/stamm.json`: Maße (`vb`, `tee`, `loch`), Lage (`pose`, `feld`), Schilder und Namen, Quellenangabe.
2. `quelle/bilder/`: Karte, Draufsichten, Schrägansichten.
3. `quelle/ausgangsstand.json`: Bahnen, Läufe, Texte.
4. Feste Werte in `quelle/programm.js` und `quelle/pdf.js`: 18 Bahnen (`NRN`), Größe der Karte 1325 × 2245, Umrechnung `PX`, Nordpfeil und Maßstab.
5. `server/plan.mjs`: Schleife bis 18.
6. Name in Titel, README, `package.json`.

## Checkliste vollständiger Anbieterwechsel

- [ ] Spiegel des Repositories auf eigenem Datenträger
- [ ] Datenbanksicherung heruntergeladen und probeweise eingespielt
- [ ] Neues Repository, Ablauf grün
- [ ] Neues Image öffentlich abrufbar
- [ ] `docker-compose.yml` bei allen Betreibern getauscht
- [ ] Domain und Proxy umgestellt
- [ ] Alte Zugänge und Tokens gelöscht
- [ ] Dokumentation und Links angepasst, PDF neu gebaut
