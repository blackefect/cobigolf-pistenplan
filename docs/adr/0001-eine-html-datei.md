# ADR 0001: Eine HTML-Datei ohne Framework

| Angabe | Wert |
| --- | --- |
| Datum | 25. Dezember 2026 |
| Status | gültig |
| Herkunft der Begründung | Auftrag und Code |

**Ausgangssituation:** Der Pistenplan sollte in einem neuen Zweig vollständig „per html datei“ laufen, mit selbst änderbaren Läufen, Bällen und Texten.

**Problem:** Die Anwendung muss ohne Installation und ohne Internet funktionieren.

**Entscheidung:** Oberfläche, Bilder, Schriften und Daten stecken in einer einzigen Datei `Pistenplan.html`. Es gibt kein Framework und keine nachgeladenen Bibliotheken.

**Begründung:** Eine Datei lässt sich weitergeben, öffnen und in sich selbst speichern. Nachträglich abgeleitet: Ohne Bibliotheken entfallen Updates und Lizenzfragen.

**Alternativen:** Aus dem Code ist keine geprüfte Alternative erkennbar. Denkbar wären React oder Vue mit Bündler.

**Vorteile:** Läuft überall, wo ein aktueller Browser ist. Kein Übersetzungsschritt für das Programm.

**Nachteile:** Datei von gut 3 MB. Bausteine wie `el()` und `feld()` sind selbst geschrieben.

**Konsequenzen:** `quelle/bauen.mjs` setzt die Datei zusammen. Der Server zerlegt sie wieder, damit Browser Teile zwischenspeichern.

**Betroffene Komponenten:** `quelle/`, `server/seite.mjs`

**Spätere Änderung:** Ein Framework ließe sich einführen, wenn das Bauskript weiter eine einzelne Datei liefert.
