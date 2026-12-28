# Projektübersicht

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · weiter: [Funktionsumfang](02_FEATURES.md)
<!-- /nur-web -->

## Management Summary

Der **Cobigolf Pistenplan** zeigt die Cobigolfanlage Essen-Vogelheim im Browser: einen Lageplan, alle 18 Bahnen von oben, die Linien der Schläge, dazu Ablegepunkte, Richtung, Bälle und Notizen. Jeder mit der Adresse kann den Plan ansehen und als PDF laden. Wer ein Benutzerkonto hat, bearbeitet ihn direkt im Browser.

| Frage | Antwort |
| --- | --- |
| Was wird betrieben? | Ein einziger Docker-Container mit einem kleinen Node.js-Server |
| Wo liegen die Daten? | In einer SQLite-Datei im Docker-Volume `pistenplan_daten` auf dem eigenen Gerät |
| Was kostet der Betrieb? | Das Projekt selbst nutzt keinen kostenpflichtigen Dienst. Strom, Gerät und eine mögliche Domain trägt der Betreiber |
| Wie kommt eine neue Version an? | Push auf `main`, GitHub prüft und veröffentlicht ein Image, der Betreiber holt es in Portainer oder mit `docker compose up -d` |
| Was braucht ein Entwickler? | Git, Node.js ab 22.13 und einen Texteditor. Zum Bauen und Prüfen sind keine Zusatzpakete nötig |
| Wie abhängig ist das Projekt? | Gering: keine Frameworks, keine Cloud-Datenbank, keine fremden Skripte in der Seite |

**Stand:** Version 1.8.0, alle bekannten Anforderungen sind umgesetzt. Die wichtigsten offenen Punkte sind eine fehlende Lizenzdatei, bisher ungeprüfte Browser außer Chrome und die Bilderzeugung, deren Quellen nicht im Repository liegen. Einzelheiten stehen unter [Bekannte Probleme](19_KNOWN_ISSUES.md).

**Für eine Übergabe genügen** dieses Repository, die Zugänge aus [Externe Dienste](13_EXTERNAL_SERVICES.md) und eine Sicherung der Datenbank aus dem laufenden Betrieb.

## Was das Projekt ist

| Angabe | Wert |
| --- | --- |
| Projektname | Cobigolf Pistenplan (Paketname `cobigolf-pistenplan`) |
| Anlage | Cobigolfanlage Essen-Vogelheim am Lichtenhorst, 18 Bahnen |
| Version | 1.8.0, steht in `package.json` |
| Repository | <https://github.com/blackefect/cobigolf-pistenplan>, öffentlich |
| Sprache | Oberfläche, Code und Dokumentation sind deutsch |

Cobigolf ist eine Spielart des Minigolf mit eigenen, genormten Bahnen. Spielerinnen und Spieler merken sich für jede Bahn, wo der Ball abgelegt wird, wohin er gespielt wird, welcher Ball passt und welchen Weg er nimmt. Genau das hält ein Pistenplan fest. Bisher gab es dafür ein PDF des Vereins mit gezeichneten Linien. Dieses Projekt macht daraus einen Plan, den man anklicken, gemeinsam ändern und wieder als PDF ausgeben kann.

## Zielgruppe und Rollen

| Rolle | Wer das ist | Was die Rolle darf |
| --- | --- | --- |
| Besucher | Jeder, der die Adresse kennt | Ansehen, Ball rollen lassen, PDF laden |
| Bearbeiter | Benutzerkonto mit der Rolle `bearbeiter` | Zusätzlich: Pistenplan ändern, Fassungen ansehen und zurückholen, eigenes Passwort ändern, Einzeldatei laden |
| Admin | Benutzerkonto mit der Rolle `admin` | Zusätzlich: Benutzer verwalten, Copyright und Kartendaten-Zusatz ändern, Sicherungen laden und einspielen |
| Betreiber | Wer den Container betreibt | Updates, Umgebungsvariablen, Sicherung des Volumes |

Die Rechte im Einzelnen stehen unter [Sicherheit](16_SECURITY.md#rollen-und-rechte).

## Anwendungsfälle

1. **Vor dem Training nachsehen:** Bahn auf dem Handy öffnen, Ablegepunkt und Ball ablesen, den Ball zur Probe rollen lassen.
2. **Erkenntnisse festhalten:** Nach dem Training meldet sich ein Bearbeiter an, zieht eine Linie zurecht und ergänzt den Ball.
3. **Plan drucken:** PDF laden und ausdrucken, vier Seiten im Ausgangsstand.
4. **Änderung zurücknehmen:** Eine frühere Fassung zurückholen, ohne die jetzige zu verlieren.
5. **Ohne Server arbeiten:** Die einzelne HTML-Datei auf dem Rechner öffnen, ändern und als neue Datei speichern.

## Projektziele

Aus den Aufträgen des Projektinhabers seit dem 25. Dezember 2026 ergeben sich diese Ziele:

- **Eigenständig:** Alles läuft aus einer HTML-Datei oder einem Container, ohne fremde Dienste.
- **Selbst änderbar:** Läufe, Bälle, Freitexte und Linien ändert man in der Oberfläche, nicht im Code.
- **Geschützt:** Ändern geht nur mit Konto. Ansehen bleibt für alle offen.
- **Dauerhaft:** Daten liegen in einer Datenbank und überstehen Updates.
- **Druckbar:** Der ganze Plan lässt sich jederzeit wieder als PDF ausgeben.
- **Einfach zu betreiben:** Portainer oder `docker compose` genügt, das Image kommt fertig von GitHub.
- **Unabhängig:** Der Inhaber kann das Projekt mit anderen Entwicklern oder KI-Modellen fortführen. Dafür gibt es diese Dokumentation.

## Entwicklungsstand

| Bereich | Stand |
| --- | --- |
| Ansehen, Lageplan, Bahnseiten, Ball rollen | fertig |
| Bearbeiten mit Rückgängig, Entwurf und Zoom | fertig |
| Anmeldung, Rollen, Benutzerverwaltung | fertig |
| Fassungen, tägliche Sicherung, Einspielen | fertig |
| PDF aus dem Browser | fertig |
| Veröffentlichung als Docker-Image | fertig, läuft automatisch |
| Teilweise umgesetzte Funktionen | keine bekannt |
| Geplante Funktionen | keine beauftragt, Vorschläge unter [Optimierungsmöglichkeiten](19_KNOWN_ISSUES.md#optimierungsmöglichkeiten) |

## Grenzen des Projekts

- Der Plan gilt für genau diese Anlage. Lage, Maße und Bilder der 18 Bahnen sind fest eingebaut.
- Die Linien sind Zeichnungen, keine Physik. „Ball rollen“ fährt die Linie in der eingestellten Dauer ab.
- Es gibt eine Instanz je Datenbank. Mehrere Server gegen dieselbe Datei sind nicht vorgesehen.
- Die Oberfläche braucht JavaScript und gibt es nur auf Deutsch.
