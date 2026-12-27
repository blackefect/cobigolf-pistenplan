# Externe Dienste, Accounts und Kosten

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Hosting und Deployment](12_DEPLOYMENT.md) · weiter: [Designsystem](14_DESIGN_SYSTEM.md)
<!-- /nur-web -->

## Externe Dienste

Der laufende Pistenplan nutzt **keinen** fremden Dienst. Die folgenden Anbieter braucht es nur, um das Image zu bekommen oder weiterzuentwickeln.

<!-- quer -->
| Anbieter | Dienst | Zweck | Abhängigkeit | Kostenmodell | Alternative | Kündigungsrisiko |
| --- | --- | --- | --- | --- | --- | --- |
| GitHub | Repository | Quellcode und Verlauf | wichtig für die Entwicklung | Öffentliche Repositories sind kostenlos | GitLab, Codeberg, eigener Git-Server | Gering, jede Kopie enthält den ganzen Verlauf |
| GitHub | Actions | Prüfen und veröffentlichen | wichtig für Updates | Kostenlos für öffentliche Repositories mit Standardrechnern | Andere CI oder Bauen von Hand | Gering, das Image lässt sich lokal bauen |
| GitHub | Container Registry (ghcr.io) | Fertiges Image | wichtig für Updates | Kostenlos für öffentliche Images | Docker Hub, eigene Ablage, selbst bauen | Mittel, ohne Image kein einfaches Update |
| Docker Hub | Basis-Image `node:24-alpine` | Grundlage beim Bauen | nur beim Bauen | Kostenlos, ohne Anmeldung begrenzte Zahl von Abrufen | Anderes Node-Image | Gering |
| Docker | Docker Engine oder Desktop | Container ausführen | zwingend für den Containerbetrieb | Engine ist freie Software. Desktop ist für private Nutzung und kleine Firmen kostenlos | Podman, Betrieb ohne Container | Gering |
| npm | Pakete für die Dokumentation | PDF-Handbuch bauen | nur dafür | Kostenlos | – | Gering, Stände sind in `package-lock.json` festgehalten |
| Domain, DNS, Zertifikat | Zugang aus dem Internet | nur bei öffentlicher Adresse | unbekannt, im Repository nicht dokumentiert | abhängig vom Anbieter | jeder Anbieter | nicht beurteilbar |

E-Mail-Dienste, Zahlungsanbieter, KI-Dienste, Cloud-Speicher, Analyse- und Überwachungsdienste sind nicht im Einsatz.

### Zwingend, wahlfrei, ersetzbar

- **Zwingend für den Betrieb:** nur Docker oder Node.js auf dem eigenen Gerät. Ein einmal geladenes Image läuft ohne jede Verbindung ins Internet weiter.
- **Zwingend für bequeme Updates:** GitHub mit Actions und Container Registry.
- **Wahlfrei:** Docker Hub, npm, Domain.
- **Ersetzbar:** alles. Wie das geht, steht unter [Migration](23_MIGRATION.md).

### Welche Daten liegen beim Anbieter?

| Anbieter | Daten |
| --- | --- |
| GitHub | Quellcode, Ausgangsstand des Plans, Dokumentation, Image, Protokolle der Prüfungen. Keine Benutzer, keine gespeicherten Fassungen, keine Passwörter des Betriebs |
| Docker Hub, npm | Keine Projektdaten. Beim Abrufen sieht der Anbieter die Netzwerkadresse |

### Export und Kündigung

| Dienst | Export | Folge einer Kündigung |
| --- | --- | --- |
| Repository | `git clone --mirror https://github.com/blackefect/cobigolf-pistenplan.git` | Ohne Kopie geht der Verlauf verloren |
| Image | `docker pull` und `docker save -o pistenplan.tar ghcr.io/blackefect/cobigolf-pistenplan:1.8.0` | Laufende Container bleiben, neue Geräte brauchen das Archiv oder einen eigenen Bau |
| Actions | Abläufe stehen als Dateien im Repository | Prüfen und Veröffentlichen müssen von Hand geschehen |

### Herstellerbindung verringern

1. Einmal im Quartal einen Spiegel des Repositories auf einem eigenen Datenträger ablegen.
2. Das genutzte Image mit `docker save` sichern.
3. Den Eigenbau mit `docker-compose.bauen.yml` gelegentlich ausprobieren.

## Accounts

| Konto | Wofür | Wer sollte es kontrollieren | Was bei Verlust hilft |
| --- | --- | --- | --- |
| GitHub `blackefect` | Repository, Actions, Image | Projektinhaber, mit Zwei-Faktor-Anmeldung und sicher verwahrten Wiederherstellungscodes | Spiegel des Repositories, neues Konto, neuer Image-Name in `docker-compose.yml` |
| Zugang zum Gerät oder zu Portainer | Betrieb | Betreiber | Zugang des Geräts selbst |
| Benutzer `admin` im Pistenplan | Verwaltung | Betreiber | Anderes `PISTENPLAN_PASSWORT` setzen und neu starten |
| Weiterer Admin im Pistenplan | Ersatz | eine zweite Vertrauensperson | – |
| Domain, DNS | Adresse im Internet | nicht dokumentiert, falls vorhanden Projektinhaber | Anbieter |

> [!NOTE]
> Alle Commits im Verlauf sind unter dem Namen „Claude“ entstanden, dem KI-Werkzeug der bisherigen Entwicklung. Rechte am Repository hat allein das Konto `blackefect`. Für die Weiterarbeit ohne Claude ist kein Claude-Konto nötig.

## Laufende Kosten

Geprüft am 27. Dezember 2026 auf den Seiten der Anbieter:

| Posten | Kosten | Beleg |
| --- | --- | --- |
| GitHub Actions | 0 €, solange das Repository öffentlich ist und Standardrechner nutzt | [GitHub: Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage) |
| GitHub Container Registry | 0 € für öffentliche Pakete | [GitHub: Packages billing](https://docs.github.com/en/billing/concepts/product-billing/github-packages) |
| Docker Desktop | 0 € für private Nutzung und kleine Firmen | [Docker: Desktop license](https://docs.docker.com/subscription/desktop-license/) |
| Docker Hub | 0 €, Abrufe ohne Anmeldung sind begrenzt | [Docker: Usage and limits](https://docs.docker.com/docker-hub/usage/) |
| Gerät und Strom | nicht bekannt | – |
| Domain und Zertifikat | nicht bekannt, nur bei Betrieb im Internet | – |

> [!WARNING]
> Wird das Repository auf privat gestellt, gelten für Actions und Images begrenzte Freimengen. Außerdem können andere das Image dann nicht mehr ohne Anmeldung laden, und die `docker-compose.yml` funktioniert nur noch nach `docker login ghcr.io`.
