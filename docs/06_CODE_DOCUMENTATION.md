# Code-Dokumentation

<!-- nur-web -->
[Alle Dokumente](../README.md#technische-dokumentation) · zurück: [Projektstruktur](05_PROJECT_STRUCTURE.md) · weiter: [Geschäftslogik](07_BUSINESS_LOGIC.md)
<!-- /nur-web -->

## Lesehilfe

Dieses Kapitel beschreibt jede benannte Funktion. Zu jedem Modul stehen zuerst Aufgabe und Zusammenhang, dann eine Tabelle, danach die schwierigen Stellen mit echtem Code.

- **Zeilennummern, Parameter, Aufrufer und aufgerufene Funktionen** stehen im [Funktionsverzeichnis](api/FUNKTIONSVERZEICHNIS.md). Es wird bei jedem Bau dieses Handbuchs aus dem Code gelesen.
- **Codeauszüge** prüft der Bau wörtlich gegen die Quelldatei. Drei Punkte `…` stehen für ausgelassene Zeilen.
- **Fehlt eine Funktion in diesem Kapitel**, bricht `npm run docs:pruefen` ab.

Der Code ist deutsch benannt. Häufige Wörter:

| Wort im Code | Bedeutung |
| --- | --- |
| Lauf, Schlag | Eine Spielweise einer Bahn mit Linie, Ball und Texten. Im Code heißt sie `lauf`, in der Oberfläche auch „Schlag“ |
| Fassung | Ein gespeicherter Stand des ganzen Plans |
| `rev`, `basis` | Kennung einer Fassung, und die Kennung, auf der Änderungen beruhen |
| Bühne | Die große Zeichenfläche einer Bahn |
| Bande | Stelle, an der die Linie knickt |
| Abdruck | Prüfsumme (SHA-256) |
| Keks | Cookie |

## Frontend im Überblick

Die Oberfläche läuft ohne Framework. `quelle/programm.js` startet so:

1. Die Blöcke `daten`, `ursprung`, `stamm` und am Server auch `server` lesen (`lies`).
2. Alle Plandaten prüfen und bereinigen (`pruefe`). Ab hier arbeitet der Code nur mit gültigen Daten.
3. Grundgerüst aufbauen: Kopf, Karte, Inhalt, Fuß, Meldung.
4. Einen Entwurf aus dem Browserspeicher anbieten (`ladeEntwurf`).
5. Aus der Adresse die Bahn lesen (`ausHash`) und alles zeichnen (`zeichne`).

Gezeichnet wird immer vollständig neu: `zeichne()` ersetzt Kopf, Karte und Inhalt. `mitFokus()` sorgt dafür, dass der Tastaturfokus dabei auf demselben Knopf bleibt. Jedes Bedienelement trägt dafür ein eindeutiges `data-f`. Auch die Browserprüfungen finden Knöpfe über dieses Merkmal.

| Bereich | Einstieg | Ändern heißt meist |
| --- | --- | --- |
| Kopfzeile, Menü | `zeichneKopf` | Knopf mit `knopf()` ergänzen |
| Startseite | `zeichneUebersicht` | Kachel oder Formular anpassen |
| Bahnseite, Ansehen | `zeichneAngaben`, oberer Teil | Zeile mit `zeile()` ergänzen |
| Bahnseite, Bearbeiten | `zeichneAngaben`, unterer Teil | Feld mit `feld()` ergänzen |
| Zeichenfläche | `zeichneBuehne`, `zeichneWerk` | Linien, Griffe, Werkzeuge |
| Admin-Fenster | `verwaltung` | Neuen Bereich in die Liste `bereiche` |

## Backend im Überblick

Der Server startet in `starte()` in fester Reihenfolge: Einstellungen lesen, `Pistenplan.html` zerlegen, Datenbank öffnen und anheben, geltende Fassung laden, alte Daten umstellen, Startpasswort einrichten, tägliche Sicherung anlegen, dann erst den Port öffnen. Scheitert ein Schritt, beendet sich der Prozess mit einer Zeile `FEHLER beim Start`.

Die Klassen `Ablage`, `Benutzer`, `Anmeldung` und `Sicherung` bekommen die offene Datenbank und bereiten ihre Abfragen einmal vor. Alle Datenbankzugriffe sind synchron. Asynchron sind nur scrypt, das Packen von Antworten und das Einlesen von Anfragen.

> [!NOTE]
> Zwischen dem Lesen und Schreiben eines Benutzers liegt oft ein `await` für scrypt. `Benutzer.aendern()` liest den Benutzer deshalb erst **nach** dem Ableiten des Passworts. Diese Reihenfolge verhindert, dass zwei gleichzeitige Änderungen den letzten Admin entfernen.

## server/start.mjs

**Aufgabe:** Setzt alle Teile zusammen, nimmt Anfragen an, verteilt sie und beantwortet Fehler. **Verbunden mit:** allen anderen Servermodulen. **Getestet durch:** `pruefung/server.test.mjs`, jeder Test startet diese Datei als eigenen Prozess.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `oeffne` | Datenordner anlegen, Datenbank öffnen | Einstellungen → Datenbank | Übersetzt Schreibfehler in einen Satz mit der nötigen Benutzernummer |
| `starte` | Ganzer Server | – → Promise | Enthält `wege`, `lesen`, `bediene`, `melde`, `beende` und `ladePlan` als innere Funktionen |
| `gesund` | Prüfung für Docker | – → Exitcode 0 oder 1 | Fragt `/gesund` auf dem eigenen Port, wartet höchstens 4 Sekunden |

Jeder Endpunkt ist eine Zeile in der Liste `wege`:

<!-- aus: server/start.mjs -->
```js
    ['GET', /^\/api\/fassungen$/, 'bearbeiter', (req, res) => gut(req, res, { fassungen: ablage.liste() })],
    ['POST', /^\/api\/fassungen\/(\d+)$/, 'bearbeiter', (req, res, wer, id) => gut(req, res, ablage.zurueckholen(id, wer.name))],
```

Methode, Muster, nötige Rolle, Funktion. Was das Muster in Klammern findet, kommt als vierter Wert an. Die Rolle prüft `bediene()`, bevor die Funktion läuft:

<!-- aus: server/start.mjs -->
```js
      const [, muster, rolle, funktion] = treffer;
      const wer = rolle === 'alle' ? null : anmeldung.verlange(req, rolle);
      // Den eigenen Kopf können fremde Seiten nicht setzen, darum schreibt niemand im Namen des Angemeldeten.
      if (req.method !== 'GET' && req.headers['x-pistenplan'] !== '1') throw new Abgelehnt(415, 'Anfrage abgelehnt.');
      return funktion(req, res, wer, muster.exec(weg)[1]);
```

**Auswirkung von Änderungen:** Wer die Prüfung der Rolle oder der Kopfzeile verschiebt, öffnet den Server. Die Tests „ohne Anmeldung geht nichts außer Ansehen“ und „fremde Seiten können nicht im Namen des Angemeldeten schreiben“ schlagen dann an.

## server/einstellungen.mjs

**Aufgabe:** Einzige Stelle, die Umgebungsvariablen liest.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `liesEinstellungen` | Werte lesen und Standard einsetzen | Umgebung → `{ port, daten, proxy, startpasswort }` | `PISTENPLAN_PROXY` gilt bei `1`, `ja` oder `true` |
| `sag` | Zeile ins Protokoll schreiben | beliebige Werte → – | Setzt die Uhrzeit in UTC davor |

## server/datenbank.mjs

**Aufgabe:** Öffnet die Datenbank, prüft sie, bringt den Aufbau auf den neuesten Stand. **Warum so:** Die Versionsnummer steht in der Datenbank selbst (`PRAGMA user_version`). Ein eigenes Werkzeug für Migrationen ist nicht nötig.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `oeffneDatenbank` | Öffnen, prüfen, anheben | Dateipfad → `DatabaseSync` | Wirft bei Beschädigung und bei neuerem Aufbau (`ZuNeu`). Setzt die Dateirechte auf 600 |
| `transaktion` | Alles oder nichts ausführen | Datenbank, Funktion → deren Ergebnis | Rollt bei jedem Fehler zurück und wirft ihn weiter |
| `Angaben` | Einzelne benannte Werte als JSON | Datenbank | Tabelle `angaben` |
| `Angaben.hole` | Wert lesen | Name, Ersatz → Wert | Fehlt der Name, kommt der Ersatz zurück |
| `Angaben.setze` | Wert schreiben | Name, Wert → – | Legt an oder ersetzt |

So wächst der Aufbau:

<!-- aus: server/datenbank.mjs -->
```js
  for (let v = version; v < AUFBAU.length; v++) {
    transaktion(db, () => {
      db.exec(AUFBAU[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
    });
  }
```

> [!WARNING]
> Bestehende Einträge in `AUFBAU` nie ändern. Laufende Installationen haben sie schon ausgeführt und bekämen die Änderung nicht. Neues kommt als weiterer Eintrag ans Ende.

## server/ablage.mjs

**Aufgabe:** Hält die geltende Fassung im Arbeitsspeicher und verwaltet alle Fassungen in der Datenbank. **Verbunden mit:** `server/plan.mjs` prüft alles, was hinein- und herausgeht.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `neueRev` | Kennung einer Fassung erzeugen | – → Text wie `s…` | Zeit und Zufall, damit nie zwei gleich sind |
| `Ablage` | Abfragen vorbereiten | Datenbank, Ausgangsstand, `sag` | `plan` ist die geltende Fassung |
| `Ablage.laden` | Neueste Fassung laden | Datenordner → – | Leere Datenbank: Ausgangsstand und Dateien aus Version 1.1 übernehmen |
| `Ablage.uebernimmDateien` | `pistenplan.json` und alte Sicherungen einlesen | Datenordner → – | Unlesbare Dateien werden gemeldet und übersprungen |
| `Ablage.raeumeDateienWeg` | Alte Dateien umbenennen | Datenordner → – | Werden zu `alt-…`, nie gelöscht |
| `Ablage.speichern` | Neue Fassung anlegen | Basis, Daten, Benutzer, Notiz → `{ rev, gespeichert }` | 409 bei veralteter Basis, 400 bei ungültigen Daten |
| `Ablage.liste` | Übersicht für das Admin-Fenster | – → Liste | Höchstens 200, ohne die Plandaten |
| `Ablage.zurueckholen` | Alte Fassung wieder gelten lassen | Nummer, Benutzer → wie `speichern` | Speichert sie als neue Fassung, 404 wenn sie fehlt |

Der Kern ist die Prüfung auf Konflikte:

<!-- aus: server/ablage.mjs -->
```js
  speichern(basis, daten, benutzer, notiz = '') {
    const neu = pruefePlan(daten);
    const { rev, gespeichert } = this.plan;
    if (basis !== rev) throw new Abgelehnt(409, 'Inzwischen wurde anderswo gespeichert.', { rev, gespeichert });
```

Zwischen Prüfung und Schreiben liegt kein `await`. Von zwei gleichzeitigen Speicherungen gewinnt deshalb immer genau eine, siehe Test „zwei gleichzeitige Speicherungen: genau eine gewinnt“.

## server/plan.mjs

**Aufgabe:** Prüft Plandaten und liefert eine Kopie, in der nur bekannte Felder stehen. **Auswirkung:** Ein neues Datenfeld, das hier fehlt, verschwindet beim Speichern ohne Fehlermeldung.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `istText` | Ist es ein Text bis zu einer Länge? | Wert, Höchstlänge → ja oder nein | – |
| `istZahl` | Ist es eine brauchbare Zahl? | Wert → ja oder nein | Betrag unter einer Million |
| `istObjekt` | Ist es ein Objekt? | Wert → ja oder nein | Listen und `null` zählen nicht |
| `istListe` | Hat die Liste eine erlaubte Länge? | Wert, von, bis → ja oder nein | – |
| `verlange` | Sonst ablehnen | Bedingung, Text → – | Wirft `Abgelehnt(400)` |
| `pruefeLauf` | Einen Schlag prüfen | Lauf, Ort für die Meldung → sauberer Lauf | 2 bis 1.000 Punkte, höchstens 60 eigene Angaben |
| `pruefePlan` | Ganzen Plan prüfen | Daten → sauberer Plan | Setzt `unter` und `art` auf leer, damit Version 1.6 die Daten noch lesen kann |

## server/benutzer.mjs

**Aufgabe:** Benutzerkonten. **Regeln:** Namen sind ohne Groß- und Kleinschreibung eindeutig, und ein aktiver Admin bleibt immer übrig.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `schluessel` | Name in Vergleichsform | Name → Kleinbuchstaben | – |
| `pruefeName` | Name prüfen | Name → bereinigter Name | 2 bis 40 Zeichen, beginnt mit Buchstabe oder Ziffer |
| `pruefePasswort` | Länge prüfen | Passwort → – | Mindestens 8 Zeichen |
| `pruefeRolle` | Rolle prüfen | Rolle → – | `admin` oder `bearbeiter` |
| `Benutzer` | Abfragen vorbereiten | Datenbank, Angaben, `sag` | – |
| `Benutzer.richteEin` | `PISTENPLAN_PASSWORT` übernehmen | Passwort → – | Nur wenn es sich seit dem letzten Start geändert hat |
| `Benutzer.liste` | Alle Konten | – → Liste ohne Passwörter | – |
| `Benutzer.hole` | Ein Konto | Nummer → Zeile | 404, wenn es fehlt |
| `Benutzer.findeZumAnmelden` | Aktives Konto zum Namen | Name → Zeile oder `null` | Gesperrte gelten als unbekannt |
| `Benutzer.merkeAnmeldung` | Zeitpunkt festhalten | Nummer → – | – |
| `Benutzer.anlegen` | Neues Konto | `{ name, passwort, rolle }` → – | 409 bei vergebenem Namen |
| `Benutzer.aendern` | Rolle, Sperre, Passwort | Nummer, Änderungen, eigene Sitzung → – | Neues Passwort und Sperre beenden alle anderen Sitzungen |
| `Benutzer.loeschen` | Konto entfernen | Nummer → – | Sitzungen löscht der Fremdschlüssel mit |
| `Benutzer.verlangeAnderenAdmin` | Letzten Admin schützen | Zeile → – | 409 |
| `Benutzer.eigenesPasswort` | Eigenes Passwort ändern | Nummer, `{ alt, neu }`, Sitzung → – | 403, wenn das alte nicht stimmt |

Das Startpasswort setzt sich nur durch, wenn sich der Eintrag geändert hat:

<!-- aus: server/benutzer.mjs -->
```js
    const bekannt = this.angaben.hole('startpasswort');
    if (istBrauchbar(startpasswort)) {
      if (bekannt && (await stimmt(startpasswort, bekannt))) return;
      const passwort = await verschluessele(startpasswort);
```

So bleibt ein im Fenster geändertes Passwort nach einem Neustart gültig. Und wer sich ausgesperrt hat, trägt ein **anderes** Passwort ein und startet neu.

## server/passwort.mjs

**Aufgabe:** Passwörter ableiten und vergleichen. Gespeichert wird nie das Passwort, sondern `scrypt$N$r$p$Salz$Ableitung`.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `leite` | scrypt rechnen | Passwort, Salz, Kennzahlen → Promise mit 64 Byte | N 32768, r 8, p 1 |
| `glaette` | Schreibweisen angleichen | Text → Text | Entfernt Leerzeichen am Rand, vereinheitlicht Umlaute (NFC) |
| `laenge` | Zeichen zählen | Text → Zahl | Zählt Emoji als ein Zeichen |
| `istBrauchbar` | Darf das Passwort verwendet werden? | Wert → ja oder nein | 8 bis 1.024 Zeichen |
| `verschluessele` | Ableitung zum Speichern | Passwort → Promise mit Text | Neues Salz bei jedem Aufruf |
| `stimmt` | Vergleichen | Passwort, gespeicherter Wert → Promise ja oder nein | Gleich lange Laufzeit durch `timingSafeEqual` |

**Ändern:** Die Kennzahlen lassen sich erhöhen, weil jeder gespeicherte Wert seine eigenen enthält. Alte Passwörter bleiben gültig, neue werden stärker abgeleitet.

## server/anmeldung.mjs

**Aufgabe:** Anmelden, Sitzungen, Bremse gegen das Erraten von Passwörtern.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `abdruck` | Prüfsumme des Sitzungsschlüssels | Text → SHA-256 | Nur der Abdruck steht in der Datenbank |
| `Anmeldung` | Abfragen vorbereiten | Datenbank, Benutzer, `{ proxy }` | `fehlversuche` liegt im Arbeitsspeicher |
| `Anmeldung.adresse` | Adresse des Besuchers | Anfrage → Text | Liest `X-Forwarded-For` nur mit `PISTENPLAN_PROXY=1`, und davon den letzten Eintrag |
| `Anmeldung.wer` | Wer fragt? | Anfrage → Sitzung oder `null` | Beendet Sitzungen nach 12 Stunden Ruhe |
| `Anmeldung.verlange` | Rolle erzwingen | Anfrage, Rolle → Sitzung | 401 ohne Sitzung, 403 ohne Recht |
| `Anmeldung.anmelden` | Anmelden | Anfrage, Name, Passwort → `{ wer, keks }` | 401, 429 oder 503 |
| `Anmeldung.pruefe` | Passwort prüfen | Passwort, Benutzer oder `null` → Promise ja oder nein | Rechnet auch bei unbekannten Namen |
| `Anmeldung.abmelden` | Sitzung löschen | Anfrage → leerer Cookie | – |
| `Anmeldung.keks` | Cookie zusammensetzen | Anfrage, Wert, Zusatz → Text | `Secure` nur hinter einem HTTPS-Proxy |
| `Anmeldung.wartezeit` | Restzeit der Sperre | Adresse → Sekunden | – |
| `Anmeldung.merkeFehlversuch` | Fehlversuch zählen | Adresse → – | Ab dem fünften 15 Sekunden, dann jeweils doppelt, höchstens 5 Minuten |
| `Anmeldung.aufraeumen` | Altes löschen | – → – | Läuft stündlich |

Damit niemand Benutzernamen an der Antwortzeit erkennt, rechnet der Server auch ohne Treffer:

<!-- aus: server/anmeldung.mjs -->
```js
      this.ersatz ??= await verschluessele(randomBytes(16).toString('hex'));
      return (await stimmt(passwort, b?.passwort ?? this.ersatz)) && !!b;
```

## server/fusszeile.mjs

**Aufgabe:** Prüft die Angaben am Seitenende.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `pruefeAdresse` | Link prüfen | Text → bereinigte Adresse | Nur `https:`, `http:` und `mailto:`. Verhindert eingeschleuste `javascript:`-Links |
| `pruefeFusszeile` | Alles prüfen | `{ text, links, zusatz }` → bereinigt | Texte bis 5.000 Zeichen, höchstens 10 Links. `zusatz` darf fehlen |

## server/sicherung.mjs

**Aufgabe:** Kopien der Datenbank anlegen, ausliefern und einspielen.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `pruefeInhalt` | Ist die Datei eine brauchbare Sicherung? | Dateipfad → – | Hebt ältere auf den heutigen Aufbau an. Verlangt einen aktiven Admin |
| `Sicherung` | Abfrage vorbereiten | Datenbank, Ordner, `sag` | – |
| `Sicherung.kopie` | Kopie schreiben | Dateiname → Pfad | `VACUUM INTO`, Dateirechte 600 |
| `Sicherung.behalte` | Älteste löschen | Muster, Anzahl → – | – |
| `Sicherung.taeglich` | Kopie des Tages | – → – | Tut nichts, wenn sie schon da ist. Fehler stehen nur im Protokoll |
| `Sicherung.herunterladen` | Kopie zum Senden | – → Buffer | Löscht die Zwischendatei immer |
| `Sicherung.einspielen` | Inhalt ersetzen | Buffer → – | Prüft zuerst, sichert den alten Stand, ersetzt dann in einer Transaktion |

Beim Einspielen bleibt die Datenbankdatei dieselbe, nur ihr Inhalt wird getauscht:

<!-- aus: server/sicherung.mjs -->
```js
        transaktion(this.db, () => {
          this.db.exec('DELETE FROM main.sitzungen');
          for (const t of TABELLEN) this.db.exec(`DELETE FROM main.${t}; INSERT INTO main.${t} SELECT * FROM quelle.${t};`);
        });
```

**Versteckte Abhängigkeit:** Eine neue Tabelle muss in `TABELLEN` stehen, sonst fehlt sie nach dem Einspielen. Wegen `SELECT *` müssen beide Datenbanken dieselben Spalten in derselben Reihenfolge haben. Dafür sorgt `pruefeInhalt()`, weil es die Sicherung vorher anhebt.

## server/umstieg.mjs

**Aufgabe:** Einmalige Anpassung alter Daten. Bisher gibt es einen Umstieg: Version 1.5 entfernt die Linien, die aus einem Video gemessen waren.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `abdruck` | Kurze Prüfsumme einer Linie | Punkte → 10 Zeichen | Erkennt, ob jemand die Linie von Hand geändert hat |
| `ohneVideoLinien` | Alte Linien entfernen | Plan → `{ entfernt, plan }` | Der letzte Lauf einer Bahn bleibt immer |
| `steigeUm` | Umstieg einmal ausführen | `{ ablage, angaben, sag }` → – | Merkt sich die Erledigung in `angaben` unter `ohneVideoLinien` |

## server/seite.mjs

**Aufgabe:** Macht aus `Pistenplan.html` eine schnell ladende Seite mit aktuellen Daten.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `html` | Text für HTML absichern | Text → Text | – |
| `json` | JSON für einen `script`-Block | Objekt → Text | Ersetzt `<`, damit kein Text den Block beendet |
| `Seite` | Datei zerlegen | Dateipfad | Bricht ab, wenn ein Block fehlt |
| `Seite.teil` | Teil packen und benennen | Name, Endung, Typ, Inhalt → Dateiname | Prüfsumme im Namen |
| `Seite.baue` | Seite zusammensetzen | Plan, Zustand → HTML | `gespeichert` bleibt weg, `rev` geht mit |

## server/antworten.mjs

**Aufgabe:** Anfragen einlesen, Antworten senden. Hier stehen die Sicherheits-Kopfzeilen (`SCHUTZ`).

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `nimmt` | Versteht der Browser diese Packart? | Anfrage, Name → ja oder nein | – |
| `sende` | Antwort senden | Anfrage, Antwort, Code, Typ, Inhalt, Kopf → Promise | Packt ab 1.200 Byte |
| `sendeJson` | JSON senden | wie `sende` | – |
| `sendeTeil` | Teil der Seite senden | Anfrage, Antwort, Teil → – | Ein Jahr zwischenspeicherbar |
| `sendeDatei` | Datei zum Herunterladen | Antwort, Name, Typ, Inhalt → – | – |
| `leite` | Weiterleiten | Antwort, Ziel → – | Für das alte Lesezeichen `/bearbeiten` |
| `liesRoh` | Inhalt einlesen | Anfrage, Typ, Höchstgröße → Promise mit Buffer | 415 bei falschem Typ, 413 bei zu viel |
| `liesJson` | JSON einlesen | Anfrage, Höchstgröße → Promise mit Objekt | 400 bei unlesbarem Inhalt |

## server/fehler.mjs

`Abgelehnt` ist ein Fehler mit Statuscode und einem Text, den der Benutzer sehen darf. `mehr` enthält Zusatzwerte für die Antwort, etwa `warten`. Alles, was nicht `Abgelehnt` ist, wird zu einer neutralen Meldung mit Code 500.

## quelle/programm.js: Daten

**Aufgabe des Abschnitts:** Aus beliebigen Eingaben gültige Plandaten machen. Die Prüfung im Browser verbessert, was sich retten lässt. Die Prüfung am Server lehnt ab.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `lies` | Eingebetteten Block lesen | Kennung → Objekt | Am Server kommen Bilder aus `window.__PISTENPLAN` |
| `NRN` | Bahnnummern 1 bis 18 | – | Liste, keine Funktion |
| `darf` | Darf gespeichert werden? | – → ja oder nein | Ohne Server immer ja |
| `text`, `zahl`, `rund` | Werte absichern | Wert → Text, Zahl im Bereich, zwei Nachkommastellen | – |
| `neueId` | Kennung für einen Lauf | – → Text wie `e…` | – |
| `grenzen` | Erlaubter Bereich einer Bahn | Nummer → vier Zahlen | Aus `vb` in `quelle/stamm.json` |
| `pruefeLauf` | Einen Lauf bereinigen | Lauf, Bahnnummer → Lauf | Erster und letzter Punkt sind immer Bande. Vierter Punktwert ist immer 0 |
| `eigeneFarben` | Doppelte Farben auflösen | Läufe → dieselben Läufe | Der erste behält seine Farbe |
| `pruefe` | Ganzen Plan bereinigen | Daten → Plan | Fehlende Bahnen kommen aus dem Ausgangsstand |
| `klon` | Tiefe Kopie | Objekt → Objekt | – |

## quelle/programm.js: Linien

**Aufgabe des Abschnitts:** Aus wenigen Punkten eine glatte Linie, ihre Lage neben anderen und den Zeitverlauf des Balls berechnen.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `kurve` | Glatte Kurve durch Punkte | Punkte → je Punktpaar ein Linienzug | Natürlicher kubischer Spline |
| `abschnitte` | Linie an Banden teilen | Punkte → Linienzüge | Jede Bande beginnt eine neue Kurve |
| `zz` | Zahl für SVG | Zahl → zwei Nachkommastellen | – |
| `wege` | SVG-Pfade | Punkte → `{ alles, teile, A }` | `teile` sind die anklickbaren Stücke |
| `raster` | Punkte in gleichem Abstand | Punkte, Abstand → Punkte | Für `versatz` |
| `versatz` | Überlappende Linien nebeneinanderlegen | Läufe, Strichstärke → Verschiebungen | Merkt sich Ergebnisse in `versatzMerk` |
| `spuren` | Alle Linien einer Bahn als SVG | Läufe, Strichstärke → Elemente | Erst alle hellen Säume, dann alle Farben |
| `lauf2zeit` | Wo ist der Ball wann? | Lauf → Punkte mit Zeiten | Nutzt gemessene Zeiten oder schätzt |

### Warum `versatz` nötig ist

Zwei Schläge laufen oft ein Stück auf derselben Linie. Übereinander gezeichnet verdeckt der eine den anderen, und die Linie scheint die Farbe zu wechseln. `versatz()` misst, an wie vielen Stellen sich Linien verdecken, probiert vier Richtungen und alle Reihenfolgen und nimmt die Verschiebung mit den wenigsten Überdeckungen:

<!-- aus: quelle/programm.js -->
```js
    if (kosten > 6)
      for (const [x, y] of [
        [0, 1],
        [1, 0],
        [Math.SQRT1_2, Math.SQRT1_2],
        [Math.SQRT1_2, -Math.SQRT1_2],
      ])
        for (const r of n < 5 ? reihen(folge) : [folge]) {
```

Kreuzen sich Linien nur, bleibt die Zahl bei höchstens 6 und nichts wird verschoben. Ab fünf Läufen probiert die Funktion nur eine Reihenfolge, weil die Zahl der Möglichkeiten sonst zu groß wird. Karte, Kacheln und PDF nutzen dieselbe Funktion und sehen deshalb gleich aus.

### Wie der Ball sein Tempo bekommt

Hat jeder Punkt eine Zeit, fährt der Ball nach diesen Zeiten. Sonst rechnet `lauf2zeit()` rückwärts vom Loch: gleichmäßig abnehmendes Tempo, an jeder Bande ein Verlust. Am Ende wird alles auf die eingestellte `dauer` gestreckt. Die Werte sind eine Schätzung für eine glaubwürdige Bewegung, keine Messung.

## quelle/programm.js: Zustand und Entwurf

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `bahn`, `lauf` | Gewählte Bahn und gewählter Lauf | – → Objekt aus `D` | Verweise, keine Kopien |
| `merke` | Alten Stand für Rückgängig ablegen | Schlüssel, alter Stand → – | Gleicher Schlüssel innerhalb von 4 Sekunden zählt als ein Schritt |
| `geaendert` | Als geändert markieren | – → – | Startet den Entwurf |
| `springe` | Einen Schritt vor oder zurück | von, nach → – | Wechselt auch zur betroffenen Bahn |
| `zurueck`, `vor` | Rückgängig, Wiederholen | – → – | – |
| `speicher` | Zugriff auf `localStorage` | – → Speicher oder `null` | `null`, wenn der Browser ihn sperrt |
| `entwurfBald`, `entwurf` | Entwurf verzögert oder sofort schreiben | – → – | Ist der Speicher voll, werden alte Entwürfe gelöscht |
| `raeume` | Alte Entwürfe löschen | Anzahl, die bleibt → – | Nur Einträge dieses Projekts |
| `alterEntwurf` | An vergessenen Entwurf erinnern | – → – | Nur am Server, höchstens dreimal |
| `ladeEntwurf` | Entwurf zur geladenen Fassung öffnen | – → – | Bietet „Verwerfen“ an |
| `uhrzeit`, `tagzeit` | Zeit in deutscher Schreibweise | Datum → Text | – |

Jede Änderung an `D` folgt diesem Muster:

<!-- aus: quelle/programm.js -->
```js
      aend = (tun) => {
        merke('');
        tun();
        geaendert();
        zeichne();
      };
```

## quelle/programm.js: Dateien

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `sicher` | JSON für einen `script`-Block | Text → Text | Wie `json` am Server |
| `attr` | Text für HTML | Text → Text | – |
| `datei` | Vollständige Einzeldatei | Daten, Kennung → HTML | Setzt sich aus den eigenen Blöcken neu zusammen |
| `grundname`, `dateiname` | Dateinamen bilden | – → Text | Mit Datum und Uhrzeit |
| `fertigGespeichert` | Stand nach dem Speichern | Kennung, Art → – | – |
| `lade` | Download auslösen | Inhalt, Name, Typ → – | – |
| `speichern` | Speichern | „unter neuem Namen“ → Promise ja oder nein | Am Server ruft es `serverSpeichern`. Sonst Dateidialog in Chrome und Edge, in anderen Browsern Download |
| `uebernimm` | Daten aus anderer Datei | Datei → – | Liest HTML und JSON |

## quelle/programm.js: Bausteine

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `fuelle` | Merkmale und Kinder setzen | Element, Merkmale, Kinder → Element | `on…` wird zum Ereignis, `null` und `false` fallen weg |
| `tausche` | Kinder ersetzen | Element, Kinder → – | – |
| `el`, `sv` | HTML- und SVG-Element erzeugen | Name, Merkmale, Kinder → Element | Texte werden immer als Text eingesetzt, nie als HTML |
| `zeichen` | Symbol | Name → SVG | Namen stehen in `PFEIL` |
| `knopf` | Knopf | Kennung, Inhalt, Funktion, Merkmale → Element | Kennung landet in `data-f` |
| `feld` | Beschriftetes Eingabefeld | Name, Schlüssel, Wert, Setzer, Optionen → Element | Erledigt Rückgängig und Entwurf selbst |
| `mitFokus` | Neu zeichnen, Fokus behalten | Funktion → – | – |
| `zeichneFuss` | Seitenende | – → – | Hinweis zu den Kartendaten steht immer da |
| `melde` | Meldung unten im Bild | Text, Knopftext, Funktion → – | Wartet, solange ein Fenster offen ist |
| `zeigeStand` | „Keine Änderungen“, „Gespeichert um …“ | – → – | – |

Weil `el()` Texte nie als HTML einsetzt, kann ein Benutzer über Namen oder Notizen keinen fremden Code einschleusen.

## quelle/programm.js: Ansichten

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `bearbeite` | Bearbeiten ein- oder ausschalten | ja oder nein → – | – |
| `schliesseMenue` | Menü „Mehr“ oder „Datei“ schließen | – → – | – |
| `zeichneKopf` | Titel, Knöpfe, Menü | – → – | Zeigt je nach Betriebsart andere Knöpfe |
| `zeichneKarte` | Lageplan mit Linien | – → – | Rechnet mm im Modell über `pose` auf die Karte um |
| `skizze` | Kleine Zeichnung für die Kachel | Nummer → SVG | – |
| `etikett` | Blaues Schild „Bahn N“ | Nummer → Element | – |
| `zeichneUebersicht` | Startseite | – → – | Im Bearbeiten-Modus mit Titel und Notizen der Anlage |
| `zeichneBahnkopf` | Name und Blättern | – → – | – |
| `zeichneWahl` | Knöpfe der Schläge, „Ball rollen“ | – → – | – |
| `ablBild` | Abschlagkreis mit Ablegepunkten | Lauf, Funktion beim Tippen → SVG | – |
| `zeichneAngaben` | Angaben oder Formulare | – → – | Ansehen zeigt alle Schläge, Bearbeiten den gewählten |
| `neuerLauf` | Schlag anlegen | – → – | Gerade Linie vom Abschlag zum Loch |

## quelle/programm.js: Zeichenfläche

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `messe` | Sichtbaren Ausschnitt berechnen | – → – | Schreibt `sicht`, `ppm` sind Bildpunkte je mm |
| `ort` | Zeigerposition in mm | Ereignis → Punkt | – |
| `zeichneBuehne` | Bahn, Linien, Griffe | – → – | Griffe sind bei Fingerbedienung größer |
| `zeichneWerk` | Werkzeugleiste | – → – | Drei Zustände: Ansehen, Bearbeiten, neu Zeichnen |
| `loeschePunkt` | Gewählten Punkt löschen | – → – | Start und Ende bleiben |
| `beendeZeichnen` | Neu gezeichnete Linie übernehmen | Abbruch ja oder nein → – | – |
| `zoome` | Vergrößern | Faktor, Mitte → – | 1- bis 12-fach |
| `ziel` | Punkt in den erlaubten Bereich bringen | x, y, letzter Punkt → Punkt | Der letzte Punkt rastet im Loch ein |
| `loslassen` | Ende einer Zeigerbewegung | Ereignis → – | Unterscheidet Ziehen und Tippen |
| `abstandF`, `mitteF` | Abstand und Mitte zweier Finger | – → Zahl, Punkt | Für den Zwei-Finger-Zoom |
| `setzePunkt` | Punkt auf der Linie einfügen | Abschnitt, Ort → Punkt | – |
| `naechster` | Nächster Ort auf dem Abschnitt | Lauf, Abschnitt, Ort → Punkt mit Zeit | – |

Mit der Maus setzt ein Klick auf die Linie sofort einen Punkt. Mit dem Finger geschieht das erst beim Loslassen ohne Bewegung, damit Wischen nur verschiebt.

## quelle/programm.js: Ball und Steuerung

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `rolle` | Ball starten oder anhalten | – → – | Beachtet die Einstellung für reduzierte Bewegung |
| `halt` | Ball anhalten | – → – | Vor jeder Änderung aufrufen |
| `setzeHash` | Adresse setzen | Nummer → – | Neuer Eintrag im Verlauf des Browsers |
| `gehe` | Bahn oder Übersicht öffnen | Nummer (0 für Übersicht) → – | – |
| `schmal` | Kleiner Bildschirm? | – → ja oder nein | Bis 999 Bildpunkte |
| `ausHash`, `beiHash` | Adresse lesen und folgen | – → Nummer | Für Lesezeichen und Zurück-Taste |
| `nebenbei` | Alles außer dem Formular neu zeichnen | – → – | Beim Tippen, damit das Feld den Fokus behält |
| `zeichneAngabenKnoepfe` | „Ausgangslinie zurückholen“ ein- oder ausschalten | – → – | – |
| `zeichne` | Alles neu zeichnen | – → – | Zentrale Funktion der Oberfläche |

## quelle/verwaltung.js

**Aufgabe:** Alles, was nur am Server vorkommt: anmelden, speichern, Admin-Fenster. **Verbunden mit:** der [Schnittstelle](09_API.md) und den Bausteinen aus `quelle/programm.js`.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `frage` | Anfrage an den Server | Methode, Weg, Inhalt → `{ code, o }` | Setzt immer `X-Pistenplan: 1` |
| `wannGenau` | Datum und Uhrzeit | Zeitangabe → Text | – |
| `fensterOffen` | Ist ein Fenster offen? | – → ja oder nein | – |
| `fenster` | Fenster öffnen | Titel, Inhalt, Knöpfe, Klasse → Funktion zum Schließen | Nutzt `<dialog>`, gibt den Fokus zurück |
| `eingabefeld` | Feld für Fenster | Kennung, Name, Merkmale → `{ e, feld }` | – |
| `zeigeSchalter` | „Passwort anzeigen“ | Kennung, Felder → Element | – |
| `erklaereSperre` | Hinweis ohne gültiges Startpasswort | – → – | – |
| `anmelden` | Anmeldefenster | Funktion danach, Grund → – | Holt nach dem Anmelden die neueste Fassung |
| `setzeServerstand` | Andere Fassung übernehmen | Plan, Meldung → – | Setzt auch `basis` |
| `frisch` | Nach dem Anmelden aktualisieren | Kennung → Promise | Überschreibt keine offenen Änderungen |
| `serverSpeichern` | Am Server speichern | – → Promise ja oder nein | Behandelt 401, 409 und fehlendes Netz |
| `ladeGeltende` | Geltende Fassung holen | – → Promise | Eigene Änderungen bleiben über Rückgängig erreichbar |
| `konflikt` | Fenster „Es gibt eine neuere Fassung“ | Antwort des Servers → – | – |
| `alsDatei` | Einzeldatei herunterladen | – → Promise | Nutzt `/vorlage.html` |
| `oeffneVerwaltung` | Admin-Knopf | Bereich → – | Meldet bei Bedarf erst an |
| `verwaltung` | Admin-Fenster | Bereich → – | Bereiche hängen von der Rolle ab |
| `abmelden` | Abmelden | Funktion für Meldungen → Promise | Lädt die Seite neu |
| `bereichPlan` | Bereich „Pistenplan“ | Werkzeuge des Fensters → – | – |
| `bereichFassungen` | Bereich „Fassungen“ | Werkzeuge → Promise | – |
| `wuerfle` | Passwort vorschlagen | – → 14 Zeichen in drei Gruppen | Ohne leicht verwechselbare Zeichen |
| `rollenwahl` | Auswahlfeld für die Rolle | Kennung, Wert, Merkmale → Element | – |
| `bereichBenutzer` | Bereich „Benutzer“ | Werkzeuge, fertige Liste → Promise | – |
| `bereichFuss` | Bereich „Copyright“ | Werkzeuge → – | – |
| `bereichSicherung` | Bereich „Sicherung“ | Werkzeuge → – | – |
| `bereichKonto` | Bereich „Mein Konto“ | Werkzeuge → – | – |

Jeder Bereich bekommt dieselben Werkzeuge: `flaeche` zum Zeichnen, `ruf` für Anfragen mit Fehlermeldung, `sag` für die Meldezeile, `zu` zum Schließen und `hier`, um nach einer Antwort zu prüfen, ob der Bereich noch offen ist.

> [!NOTE]
> Welche Bereiche sichtbar sind, entscheidet die Oberfläche nur für die Übersicht. Den Schutz leistet allein der Server.

## quelle/pdf.js

**Aufgabe:** Schreibt das PDF im Browser, ohne Bibliothek und ohne Server. **Warum so:** Karte und Linien bleiben Vektoren, und der Download funktioniert auch in der Einzeldatei.

![Ablauf der PDF-Erzeugung](diagrams/rendered/pdf-erzeugung.svg)

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `zf` | Zahl für das PDF | Zahl → höchstens drei Nachkommastellen | – |
| `farbwert` | Farbe umrechnen | `#RRGGBB` → drei Werte von 0 bis 1 | – |
| `pfadBefehle` | SVG-Pfad übersetzen | Pfad → PDF-Befehle | Kennt M, L, H, V, C, Q, Z in beiden Schreibweisen |
| `kreisPfad`, `kastenPfad` | Kreis und Rechteck | Maße → PDF-Befehle | – |
| `lageBefehl` | `transform` übersetzen | Text → PDF-Befehle | Verschieben, Skalieren, Drehen |
| `maleBefehle` | Füllen und Umranden | Pfad, Stil, Deckung → PDF-Befehle | – |
| `bildBefehle` | Ganzes SVG-Bild übersetzen | SVG → `{ befehle, rahmen }` | Kann nur, was `quelle/bauen.mjs` zulässt |
| `PdfDatei` | Sammelt Objekte, Seiten, Schriften | – | – |
| `PdfDatei.neu` | Objekt anlegen | Inhalt, Datenstrom → Nummer | – |
| `PdfDatei.schrift` | Schrift bereitstellen | Kennung → Schrift | Erst beim ersten Gebrauch |
| `PdfDatei.stuecke` | Text zerlegen | Text, Schrift → Stücke | Trennt bekannte Zeichen von solchen, die gemalt werden |
| `PdfDatei.breite` | Textbreite | Text, Schrift, Größe → mm | – |
| `PdfDatei.seite` | Neue Seite | – → `PdfSeite` | – |
| `PdfDatei.bild` | Bild einmal ablegen | Name → Bild | Mehrfach genutzte Bilder stehen nur einmal in der Datei |
| `PdfDatei.gemalt` | Zeichen außerhalb der Schrift | Text, Schrift, Farbe → Bild | Emoji und fremde Alphabete als kleines Bild |
| `PdfDatei.fertig` | Datei abschließen | Titel, Zeit → Promise mit Blob | Schriften, Links, Lesezeichen, Metadaten |
| `PdfDatei.schreibe` | Bytes und Verzeichnis schreiben | Nummern → Promise mit Blob | – |
| `presse` | Packen | Bytes → Promise mit Bytes oder `null` | Ohne `CompressionStream` bleibt es ungepackt |
| `malerei` | Browser malt Text | Text, Schrift, Farbe → Maße und Bildpunkte | Einzige Stelle mit Canvas |
| `PdfSeite` | Befehle und Links einer Seite | Datei | – |
| `PdfSeite.pfad`, `PdfSeite.kasten`, `PdfSeite.strich`, `PdfSeite.kreis` | Formen zeichnen | Maße, Stil → – | Alle Maße in mm, Ursprung links oben |
| `PdfSeite.bild` | Bild setzen | Name, Lage, Maß, Zusatz → – | Der Zusatz zeichnet im selben Maß darüber |
| `PdfSeite.text` | Zeile setzen | Text, Lage, Optionen → Breite | – |
| `pdfZeilen` | Text umbrechen | Text, Breite, Schrift → Zeilen | Trennt überlange Wörter |
| `pdfKnapp` | Auf eine Zeile kürzen | wie `pdfZeilen` → Text | Mit Auslassungspunkten |
| `pdfSpuren` | Linien einer Bahn | Seite, Läufe, Stärke → – | Alle gleich dick, nutzt `versatz` |
| `pdfSchild`, `pdfEtikett` | Nummernschild, blaues Etikett | Seite, Text, Lage → – oder Breite | – |
| `pdfKarte` | Lageplan mit Namen und Links | Seite, Daten, Lage, Maß → – | Entspricht `zeichneKarte` |
| `pdfPlan` | Ganzes Dokument | Daten, `{ zeit, entwurf }` → Promise mit Blob | Enthält `karte`, `breiteBahn`, `setzeKarten` als innere Funktionen |
| `alsPdf` | Knopf „PDF“ | – → Promise | – |

Seite 1 entsteht zuletzt, weil ihr Verzeichnis die Seitenzahlen der Bahnen nennt. Welche Bahn als Karte in zwei Spalten steht und welche die volle Breite bekommt, entscheidet ihre Höhe:

<!-- aus: quelle/pdf.js -->
```js
    if (k.h > 200) {
      setzeKarten(warten, false);
      if (warten.length) y += 7;
      warten = [];
      breiteBahn(n);
    } else if (passt([...warten, k])) warten.push(k);
```

**Ändern:** Neue Angaben gehören in `karte()` **und** `breiteBahn()`, sonst fehlen sie in einer der beiden Darstellungen. Neue Bildbausteine brauchen eine Übersetzung in `bildBefehle()` und einen Eintrag in `quelle/bauen.mjs`.

## quelle/bauen.mjs

**Aufgabe:** Baut `Pistenplan.html`. Mit `--pruefen` vergleicht es nur.

| Funktion | Zweck | Eingabe → Rückgabe | Besonderheiten |
| --- | --- | --- | --- |
| `lies`, `b64` | Datei als Text oder Base64 | Pfad in `quelle/` → Text | `lies` vereinheitlicht Zeilenenden |
| `sicher`, `html` | Absichern | Objekt oder Text → Text | – |
| `nr` | Zweistellige Nummer | Zahl → Text | – |
| `block` | `script`-Block mit Daten | Kennung, Inhalt → HTML | – |

Das Skript bricht ab, wenn eine Einsetzstelle fehlt, wenn ein Bild Bausteine enthält, die das PDF nicht zeichnen kann, oder wenn Programm oder Stil die HTML-Datei zerreißen würden.

## quelle/schrift.mjs

`liesSchrift` liest aus einer TrueType-Datei die Zeichentabelle (nur Format 4), die Breiten und die Höhen. Rückgabe ist ein Objekt mit `zeichen`, `glyphen`, `breiten`, `oben`, `unten`, `rahmen` und der Datei als Base64. Es landet im Block `stamm`, damit `quelle/pdf.js` Text messen und die Schrift einbetten kann. Fehlt das Format 4, wirft die Funktion einen Fehler.

## Versteckte Abhängigkeiten

<!-- quer -->
| Wer das ändert | muss auch das prüfen | Warum |
| --- | --- | --- |
| Felder eines Laufs in `quelle/programm.js` | `pruefeLauf` in `server/plan.mjs` | Der Server wirft unbekannte Felder weg |
| Anzeige einer Angabe | `karte()` und `breiteBahn()` in `quelle/pdf.js` | Das PDF zeichnet unabhängig von der Seite |
| Kennungen der `script`-Blöcke | `server/seite.mjs`, `datei()` und `alsDatei()` | Alle suchen dieselben Kennungen |
| `bilder/bahn_NN.svg` | `vb`, `tee`, `loch` in `quelle/stamm.json` | Linien liegen sonst neben der Bahn |
| Farben in `quelle/stil.css` | `PF` in `quelle/pdf.js`, feste Werte in `zeichneKarte`, `SYMBOL` in `server/seite.mjs` | Das PDF kennt die CSS-Variablen nicht |
| Tabellen der Datenbank | `TABELLEN` in `server/sicherung.mjs` | Sonst fehlt der Inhalt nach dem Einspielen |
| `data-f` eines Knopfs | `pruefung/browser.test.mjs` | Tests und Fokus hängen daran |
| Texte im Protokoll des Servers | `pruefung/server.test.mjs`, `.github/workflows/pruefen.yml` | Beide suchen nach `läuft auf Port` und `FEHLER beim Start` |
| Name `pistenplan_daten` in `docker-compose.yml` | nichts, bitte nicht ändern | Sonst startet jede Installation mit leeren Daten |
