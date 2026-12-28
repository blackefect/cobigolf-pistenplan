# Glossar und Abkürzungen

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Übergabe](24_AI_HANDOVER_GUIDE.md) · weiter: [Checklisten](26_CHECKLISTS.md)
<!-- /nur-web -->

## Begriffe aus dem Spiel

| Begriff | Bedeutung |
| --- | --- |
| Cobigolf | Spielart des Minigolf mit eigenen, genormten Bahnen |
| Bahn | Eine Spielfläche mit Abschlag, Hindernis und Loch. Diese Anlage hat 18 |
| Abschlag, Tee | Stelle, von der gespielt wird |
| Ablegepunkt | Genaue Stelle im Abschlagkreis, an der der Ball liegt |
| Bande | Begrenzung, an der der Ball abprallt. In einer Linie ein Punkt mit Knick |
| Vorlauf | Schlag, der direkt ins Loch geht |
| Rücklauf | Schlag, der erst hinten an die Bande läuft und zurück ins Loch rollt |
| Lauf, Schlag | Eine Spielweise mit Linie, Ball und Hinweisen |
| Pistenplan | Sammlung aller Spielweisen einer Anlage |
| H0 | Modellmaßstab 1:87, Einheit aller Maße im Projekt |

## Begriffe aus dem Projekt

| Begriff | Bedeutung |
| --- | --- |
| Ausgangsstand | Mitgelieferte Daten in `quelle/ausgangsstand.json` |
| Fassung | Ein gespeicherter Stand des ganzen Plans |
| Entwurf | Ungespeicherte Änderungen im Browser |
| Einzeldatei | `Pistenplan.html`, die ohne Server läuft |
| Bühne | Zeichenfläche einer Bahn |
| Spielspuren | Alle eingeblendeten Linien |
| Zusatz | Eigene Angaben unter dem Hinweis zu den Kartendaten |
| Stammdaten | Feste Maße, Lage und Bilder in `quelle/stamm.json` und `quelle/bilder/` |
| Umstieg | Einmalige Anpassung alter Daten nach einem Update |
| Admin, Bearbeiter | Die beiden Rollen mit Konto |

## Technische Begriffe

| Begriff | Bedeutung |
| --- | --- |
| Container | Abgeschottetes Programm mit allem, was es braucht |
| Image | Vorlage, aus der ein Container startet |
| Volume | Dauerhafter Speicher, der neue Container überlebt |
| Stack | Name in Portainer für eine Compose-Datei mit ihren Containern |
| Reverse Proxy | Programm vor dem Server, das HTTPS bereitstellt |
| Commit | Festgehaltener Stand in Git |
| Branch | Eigener Zweig für Änderungen |
| Pull Request | Vorschlag, einen Branch zu übernehmen |
| Migration | Umbau der Datenbank auf einen neuen Aufbau |
| Transaktion | Mehrere Schritte, die ganz oder gar nicht gelten |
| Prüfsumme, Hash | Kurzer Wert, der sich mit dem Inhalt ändert |
| Salz | Zufallswert, damit gleiche Passwörter verschieden gespeichert werden |
| Spline | Glatte Kurve durch vorgegebene Punkte |

## Abkürzungen

| Abkürzung | Bedeutung |
| --- | --- |
| ADR | Architecture Decision Record, festgehaltene Entscheidung |
| API | Application Programming Interface, Schnittstelle |
| CI/CD | Continuous Integration und Delivery, automatisches Prüfen und Veröffentlichen |
| CORS | Cross-Origin Resource Sharing, Freigabe für fremde Webseiten |
| CSP | Content Security Policy, Regeln für erlaubte Quellen einer Seite |
| CSRF | Cross-Site Request Forgery, Anfragen im Namen eines angemeldeten Benutzers |
| ER | Entity Relationship, Tabellen und Beziehungen |
| GHCR | GitHub Container Registry, `ghcr.io` |
| JSON | JavaScript Object Notation, Textformat für Daten |
| NFC | Einheitliche Schreibweise für Zeichen mit Punkten oder Strichen |
| UID | Nummer eines Benutzers unter Linux |
| UTC | Weltzeit, eine Stunde hinter der deutschen Winterzeit |
| WAL | Write-Ahead Logging, hier abgeschaltete Betriebsart von SQLite |
| XSS | Cross-Site Scripting, eingeschleuster Code |
