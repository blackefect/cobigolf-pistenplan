# ADR 0004: Admin-Knopf statt versteckter Adresse

| Angabe | Wert |
| --- | --- |
| Datum | 25. Dezember 2026 |
| Status | gültig, ersetzt eine frühere Lösung |
| Herkunft der Begründung | Auftrag |

**Ausgangssituation:** Zuerst sollte das Bearbeiten nur über eine nicht sichtbare Adresse erreichbar sein. Die Versionen 1.0 und 1.1 setzten das mit `/bearbeiten` um.

**Problem:** Die versteckte Adresse war umständlich, und weitere Aufgaben wie Benutzer und Copyright brauchten einen Ort.

**Entscheidung:** Ein kleiner Knopf „Admin“ oben rechts öffnet Anmeldung und Verwaltungsfenster. Schalter zum Bearbeiten erscheinen erst dort.

**Begründung:** Ausdrücklicher Wunsch des Projektinhabers.

**Alternativen:** Versteckte Adresse behalten.

**Vorteile:** Ein Einstieg für alles. Der Schutz beruht auf der Anmeldung, nicht auf Geheimhaltung der Adresse.

**Nachteile:** Jeder Besucher sieht, dass es eine Verwaltung gibt.

**Konsequenzen:** `/bearbeiten` leitet nur noch weiter. Die Variable `PISTENPLAN_BEARBEITEN` entfällt.

**Betroffene Komponenten:** `quelle/verwaltung.js`, `quelle/programm.js` (`zeichneKopf`)

**Spätere Änderung:** Der Knopf ließe sich ausblenden und über einen Adressanhang öffnen.
