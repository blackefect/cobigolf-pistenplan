<!-- Erzeugt von scripts/doku/verzeichnis.mjs. Nicht von Hand ändern, sondern "npm run docs:build" ausführen. -->
# Funktionsverzeichnis

Alle 241 benannten Funktionen, Methoden und Klassen aus 19 Quelldateien, automatisch aus dem Code gelesen. Was sie tun, steht in der [Code-Dokumentation](../06_CODE_DOCUMENTATION.md).

Hilfsfunktionen, die nur innerhalb einer anderen Funktion leben, sind ihr zugerechnet. Die Spalten „ruft auf“ und „gerufen von“ entstehen aus Namen. Bei gleichnamigen Methoden zweier Klassen kann deshalb ein Eintrag zu viel stehen.

## server/ablage.mjs

106 Zeilen, importiert `server/datenbank.mjs`, `server/fehler.mjs`, `server/plan.mjs`.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 10 | `neueRev` | – | – | `Ablage.laden`, `Ablage.uebernimmDateien`, `Ablage.speichern` |
| 13 | `new Ablage` | `db, vorlage, sag` | – | `starte` |
| 26 | `Ablage.laden` | `ordner` | `neueRev`, `Ablage.uebernimmDateien`, `Ablage.raeumeDateienWeg`, `transaktion`, `pruefePlan` | `starte` |
| 41 | `Ablage.uebernimmDateien` | `ordner` | `neueRev`, `pruefePlan` | `Ablage.laden` |
| 68 | `Ablage.raeumeDateienWeg` | `ordner` | – | `Ablage.laden` |
| 78 | `Ablage.speichern` | `basis, daten, benutzer, notiz = ''` | `neueRev`, `transaktion`, `new Abgelehnt`, `pruefePlan` | `Ablage.zurueckholen`, `starte`, `steigeUm` |
| 91 | `Ablage.liste` | – | – | `starte` |
| 96 | `Ablage.zurueckholen` | `id, benutzer` | `Ablage.speichern`, `new Abgelehnt` | `starte` |

## server/anmeldung.mjs

121 Zeilen, importiert `server/fehler.mjs`, `server/passwort.mjs`.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 10 | `abdruck` | `s` | – | `Anmeldung.wer`, `Anmeldung.anmelden` |
| 13 | `new Anmeldung` | `db, benutzer, { proxy }` | – | `starte` |
| 28 | `Anmeldung.adresse` | `req` | – | `Anmeldung.anmelden`, `pruefeFusszeile`, `starte` |
| 39 | `Anmeldung.wer` | `req` | `abdruck` | `Anmeldung.verlange`, `Anmeldung.abmelden`, `starte` |
| 53 | `Anmeldung.verlange` | `req, rolle` | `Anmeldung.wer`, `new Abgelehnt` | `starte` |
| 61 | `Anmeldung.anmelden` | `req, name, passwort` | `abdruck`, `Anmeldung.adresse`, `Anmeldung.pruefe`, `Anmeldung.abmelden`, `Anmeldung.keks`, `Anmeldung.wartezeit`, `Anmeldung.merkeFehlversuch`, `Benutzer.findeZumAnmelden`, `Benutzer.merkeAnmeldung`, `new Abgelehnt` | `starte` |
| 81 | `Anmeldung.pruefe` | `passwort, b` | `verschluessele`, `stimmt` | `Anmeldung.anmelden` |
| 91 | `Anmeldung.abmelden` | `req` | `Anmeldung.wer`, `Anmeldung.keks` | `Anmeldung.anmelden`, `starte` |
| 97 | `Anmeldung.keks` | `req, wert, mehr = ''` | – | `Anmeldung.anmelden`, `Anmeldung.abmelden` |
| 103 | `Anmeldung.wartezeit` | `adresse` | – | `Anmeldung.anmelden` |
| 108 | `Anmeldung.merkeFehlversuch` | `adresse` | – | `Anmeldung.anmelden` |
| 117 | `Anmeldung.aufraeumen` | – | – | `starte` |

## server/antworten.mjs

84 Zeilen, importiert `server/fehler.mjs`.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 7 | `nimmt` | `req, art` | – | `sende`, `sendeTeil` |
| 19 | `sende` | `req, res, code, typ, inhalt, kopf = {}` | `nimmt` | `sendeJson`, `starte` |
| 31 | `sendeJson` | `req, res, code, daten, kopf` | `sende` | `starte` |
| 33 | `sendeTeil` | `req, res, teil` | `nimmt` | `starte` |
| 47 | `sendeDatei` | `res, name, typ, daten` | – | `starte` |
| 58 | `leite` | `res, ziel` | – | `starte` |
| 64 | `liesRoh` | `req, typ, hoechstens` | `new Abgelehnt` | `liesJson`, `starte` |
| 77 | `liesJson` | `req, hoechstens` | `liesRoh`, `new Abgelehnt` | `starte` |

## server/benutzer.mjs

128 Zeilen, importiert `server/fehler.mjs`, `server/passwort.mjs`.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 7 | `schluessel` | `name` | – | `Benutzer.findeZumAnmelden`, `Benutzer.anlegen` |
| 9 | `pruefeName` | `name` | `new Abgelehnt` | `Benutzer.anlegen` |
| 15 | `pruefePasswort` | `passwort` | `new Abgelehnt`, `istBrauchbar` | `Benutzer.anlegen`, `Benutzer.aendern` |
| 18 | `pruefeRolle` | `rolle` | `new Abgelehnt` | `Benutzer.anlegen`, `Benutzer.aendern` |
| 23 | `new Benutzer` | `db, angaben, sag` | – | `starte` |
| 44 | `Benutzer.richteEin` | `startpasswort` | `Benutzer.hole`, `Angaben.hole`, `Angaben.setze`, `laenge`, `istBrauchbar`, `verschluessele`, `stimmt` | `starte` |
| 65 | `Benutzer.liste` | – | – | `starte` |
| 69 | `Benutzer.hole` | `id` | `new Abgelehnt` | `Benutzer.richteEin`, `Benutzer.aendern`, `Benutzer.loeschen`, `Benutzer.eigenesPasswort`, `pruefeInhalt`, `starte`, `steigeUm` |
| 75 | `Benutzer.findeZumAnmelden` | `name` | `schluessel` | `Anmeldung.anmelden` |
| 80 | `Benutzer.merkeAnmeldung` | `id` | – | `Anmeldung.anmelden` |
| 84 | `Benutzer.anlegen` | `{ name, passwort, rolle }` | `schluessel`, `pruefeName`, `pruefePasswort`, `pruefeRolle`, `new Abgelehnt`, `verschluessele` | `starte` |
| 99 | `Benutzer.aendern` | `id, { rolle, aktiv, passwort }, eigeneSitzung = ''` | `pruefePasswort`, `pruefeRolle`, `Benutzer.hole`, `Benutzer.verlangeAnderenAdmin`, `Angaben.hole`, `new Abgelehnt`, `verschluessele` | `Benutzer.eigenesPasswort`, `starte` |
| 112 | `Benutzer.loeschen` | `id` | `Benutzer.hole`, `Benutzer.verlangeAnderenAdmin`, `Angaben.hole` | `starte` |
| 118 | `Benutzer.verlangeAnderenAdmin` | `b` | `new Abgelehnt` | `Benutzer.aendern`, `Benutzer.loeschen` |
| 124 | `Benutzer.eigenesPasswort` | `id, { alt, neu }, sitzung` | `Benutzer.hole`, `Benutzer.aendern`, `Angaben.hole`, `new Abgelehnt`, `stimmt` | `starte` |

## server/datenbank.mjs

102 Zeilen.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 42 | `oeffneDatenbank` | `datei` | `transaktion` | `pruefeInhalt`, `oeffne` |
| 71 | `transaktion` | `db, arbeit` | – | `Ablage.laden`, `Ablage.speichern`, `oeffneDatenbank`, `Sicherung.einspielen` |
| 89 | `new Angaben` | `db` | – | `pruefeInhalt`, `starte` |
| 94 | `Angaben.hole` | `name, sonst = null` | – | `Benutzer.richteEin`, `Benutzer.aendern`, `Benutzer.loeschen`, `Benutzer.eigenesPasswort`, `pruefeInhalt`, `starte`, `steigeUm` |
| 99 | `Angaben.setze` | `name, wert` | – | `Benutzer.richteEin`, `starte`, `steigeUm` |

## server/einstellungen.mjs

13 Zeilen.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 4 | `liesEinstellungen` | `umgebung = process.env` | – | `starte`, `gesund` |
| 13 | `sag` | `...teile` | – | `starte` |

## server/fehler.mjs

8 Zeilen.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 3 | `new Abgelehnt` | `code, text, mehr = {}` | – | `Ablage.speichern`, `Ablage.zurueckholen`, `Anmeldung.verlange`, `Anmeldung.anmelden`, `liesRoh`, `liesJson`, `pruefeName`, `pruefePasswort`, `pruefeRolle`, `Benutzer.hole`, `Benutzer.anlegen`, `Benutzer.aendern`, `Benutzer.verlangeAnderenAdmin`, `Benutzer.eigenesPasswort`, `pruefeAdresse`, `pruefeFusszeile`, `verlange`, `Sicherung.einspielen`, `starte` |

## server/fusszeile.mjs

23 Zeilen, importiert `server/fehler.mjs`.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 4 | `pruefeAdresse` | `adresse` | `new Abgelehnt` | `pruefeFusszeile` |
| 12 | `pruefeFusszeile` | `d` | `Anmeldung.adresse`, `new Abgelehnt`, `pruefeAdresse` | `pruefeInhalt`, `starte` |

## server/passwort.mjs

31 Zeilen.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 9 | `leite` | `passwort, salz, n = N, block = r, parallel = p` | `glaette` | `verschluessele`, `stimmt` |
| 13 | `glaette` | `passwort` | – | `leite`, `laenge` |
| 14 | `laenge` | `passwort` | `glaette` | `Benutzer.richteEin`, `istBrauchbar` |
| 15 | `istBrauchbar` | `passwort` | `laenge` | `pruefePasswort`, `Benutzer.richteEin` |
| 18 | `verschluessele` | `passwort` | `leite` | `Anmeldung.pruefe`, `Benutzer.richteEin`, `Benutzer.anlegen`, `Benutzer.aendern` |
| 23 | `stimmt` | `passwort, gespeichert` | `leite` | `Anmeldung.pruefe`, `Benutzer.richteEin`, `Benutzer.eigenesPasswort` |

## server/plan.mjs

56 Zeilen, importiert `server/fehler.mjs`.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 5 | `istText` | `v, max` | – | `pruefeLauf`, `pruefePlan` |
| 6 | `istZahl` | `v` | – | `pruefeLauf` |
| 7 | `istObjekt` | `v` | – | `pruefeLauf`, `pruefePlan` |
| 8 | `istListe` | `v, von, bis` | – | `pruefeLauf`, `pruefePlan` |
| 10 | `verlange` | `bedingung, text` | `new Abgelehnt` | `pruefeLauf`, `pruefePlan` |
| 14 | `pruefeLauf` | `l, wo` | `istText`, `istZahl`, `istObjekt`, `istListe`, `verlange` | `pruefePlan` |
| 44 | `pruefePlan` | `d` | `istText`, `istObjekt`, `istListe`, `verlange`, `pruefeLauf` | `Ablage.laden`, `Ablage.uebernimmDateien`, `Ablage.speichern`, `pruefeInhalt` |

## server/seite.mjs

75 Zeilen.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 9 | `html` | `s` | – | `Seite.baue` |
| 11 | `json` | `o` | – | `Seite.baue` |
| 18 | `new Seite` | `datei` | `Seite.teil` | `starte` |
| 43 | `Seite.teil` | `name, endung, typ, inhalt` | – | `new Seite` |
| 52 | `Seite.baue` | `plan, zustand` | `html`, `json` | `starte` |

## server/sicherung.mjs

99 Zeilen, importiert `server/datenbank.mjs`, `server/fehler.mjs`, `server/fusszeile.mjs`, `server/plan.mjs`.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 15 | `pruefeInhalt` | `datei` | `Benutzer.hole`, `oeffneDatenbank`, `new Angaben`, `Angaben.hole`, `pruefeFusszeile`, `pruefePlan` | `Sicherung.einspielen` |
| 29 | `new Sicherung` | `db, ordner, sag` | – | `starte` |
| 36 | `Sicherung.kopie` | `name` | – | `Sicherung.taeglich`, `Sicherung.herunterladen`, `Sicherung.einspielen` |
| 44 | `Sicherung.behalte` | `muster, zahl` | – | `Sicherung.taeglich`, `Sicherung.einspielen` |
| 49 | `Sicherung.taeglich` | – | `Sicherung.kopie`, `Sicherung.behalte` | `starte` |
| 60 | `Sicherung.herunterladen` | – | `Sicherung.kopie` | `starte` |
| 70 | `Sicherung.einspielen` | `inhalt` | `transaktion`, `new Abgelehnt`, `pruefeInhalt`, `Sicherung.kopie`, `Sicherung.behalte` | `starte` |

## server/start.mjs

247 Zeilen, importiert `server/ablage.mjs`, `server/anmeldung.mjs`, `server/antworten.mjs`, `server/benutzer.mjs`, `server/datenbank.mjs`, `server/einstellungen.mjs`, `server/fehler.mjs`, `server/fusszeile.mjs`, `server/seite.mjs`, `server/sicherung.mjs`, `server/umstieg.mjs`.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 25 | `oeffne` | `e` | `oeffneDatenbank` | `starte` |
| 38 | `starte` | – | `new Ablage`, `Ablage.laden`, `Ablage.speichern`, `Ablage.liste`, `Ablage.zurueckholen`, `new Anmeldung`, `Anmeldung.adresse`, `Anmeldung.wer`, `Anmeldung.verlange`, `Anmeldung.anmelden`, `Anmeldung.abmelden`, `Anmeldung.aufraeumen`, `sende`, `sendeJson`, `sendeTeil`, `sendeDatei`, `leite`, `liesRoh`, `liesJson`, `new Benutzer`, `Benutzer.richteEin`, `Benutzer.liste`, `Benutzer.hole`, `Benutzer.anlegen`, `Benutzer.aendern`, `Benutzer.loeschen`, `Benutzer.eigenesPasswort`, `new Angaben`, `Angaben.hole`, `Angaben.setze`, `liesEinstellungen`, `sag`, `new Abgelehnt`, `pruefeFusszeile`, `new Seite`, `Seite.baue`, `new Sicherung`, `Sicherung.taeglich`, `Sicherung.herunterladen`, `Sicherung.einspielen`, `oeffne`, `steigeUm` | – |
| 234 | `gesund` | – | `liesEinstellungen` | – |

## server/umstieg.mjs

57 Zeilen.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 27 | `abdruck` | `p` | – | `ohneVideoLinien` |
| 30 | `ohneVideoLinien` | `{ rev, gespeichert, ...plan }` | `abdruck` | `steigeUm` |
| 42 | `steigeUm` | `{ ablage, angaben, sag }` | `Ablage.speichern`, `Benutzer.hole`, `Angaben.hole`, `Angaben.setze`, `ohneVideoLinien` | `starte` |

## quelle/programm.js

2304 Zeilen.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 8 | `lies` | `id` | – | – |
| 14 | `NRN` | `_, i` | – | `pruefe`, `zeichneKarte`, `zeichneUebersicht`, `pdfKarte`, `pdfPlan` |
| 27 | `darf` | – | – | `ladeEntwurf` |
| 40 | `text` | `v, d = ''` | – | `pruefeLauf`, `pruefe`, `ladeEntwurf`, `bereichBenutzer`, `PdfDatei.fertig` |
| 41 | `zahl` | `v, a, b, d` | – | `pruefeLauf` |
| 42 | `rund` | `v` | – | `pruefeLauf`, `zeichneAngaben`, `ziel`, `setzePunkt` |
| 43 | `neueId` | – | – | `pruefeLauf`, `pruefe`, `zeichneAngaben` |
| 44 | `grenzen` | `n` | – | `pruefeLauf`, `ziel` |
| 48 | `pruefeLauf` | `l, n` | `text`, `zahl`, `rund`, `neueId`, `grenzen`, `PdfSeite.text` | `pruefe`, `neuerLauf`, `beendeZeichnen` |
| 90 | `eigeneFarben` | `laeufe` | – | `pruefe`, `zeichneAngaben` |
| 103 | `pruefe` | `d` | `NRN`, `text`, `neueId`, `pruefeLauf`, `eigeneFarben` | `alterEntwurf`, `ladeEntwurf`, `uebernimm`, `zeichneKopf`, `setzeServerstand` |
| 122 | `klon` | `o` | – | `speichern`, `zeichneAngaben`, `serverSpeichern`, `alsPdf` |
| 127 | `kurve` | `P` | – | `abschnitte` |
| 170 | `abschnitte` | `p` | `kurve` | `wege`, `raster`, `lauf2zeit`, `naechster` |
| 181 | `zz` | `v` | – | `wege`, `spuren` |
| 182 | `wege` | `p` | `abschnitte`, `zz` | `spuren`, `zeichneBuehne`, `pdfSpuren` |
| 195 | `raster` | `p, schritt` | `abschnitte` | `versatz` |
| 216 | `versatz` | `laeufe, dick` | `raster` | `spuren`, `pdfSpuren` |
| 256 | `spuren` | `laeufe, dick` | `zz`, `wege`, `versatz`, `sv` | `zeichneKarte`, `skizze` |
| 262 | `lauf2zeit` | `l` | `abschnitte` | `rolle` |
| 322 | `bahn` | – | – | `lauf`, `zeichneBahnkopf`, `zeichneWahl`, `zeichneAngaben`, `neuerLauf`, `zeichneBuehne`, `zeichne` |
| 323 | `lauf` | – | `bahn` | `zeichneWahl`, `zeichneAngaben`, `zeichneBuehne`, `zeichneWerk`, `loeschePunkt`, `beendeZeichnen`, `zoome`, `setzePunkt`, `rolle`, `zeichneAngabenKnoepfe`, `zeichne` |
| 324 | `merke` | `schluessel, vorher` | – | `alterEntwurf`, `ladeEntwurf`, `uebernimm`, `feld`, `zeichneKopf`, `zeichneAngaben`, `neuerLauf`, `zeichneWerk`, `loeschePunkt`, `beendeZeichnen`, `setzePunkt`, `ladeGeltende` |
| 335 | `geaendert` | – | `entwurfBald`, `zeigeStand`, `zeichneAngabenKnoepfe` | `springe`, `alterEntwurf`, `ladeEntwurf`, `speichern`, `uebernimm`, `feld`, `zeichneKopf`, `zeichneAngaben`, `neuerLauf`, `zeichneWerk`, `loeschePunkt`, `beendeZeichnen`, `setzePunkt`, `serverSpeichern` |
| 341 | `springe` | `von, nach` | `geaendert`, `halt`, `setzeHash`, `zeichne`, `PdfDatei.neu` | `zurueck`, `vor` |
| 359 | `zurueck` | – | `springe` | `uebernimm`, `zeichneKopf`, `zeichneAngaben`, `konflikt` |
| 360 | `vor` | – | `springe` | `zeichneKopf` |
| 365 | `speicher` | – | – | `entwurf`, `raeume`, `alterEntwurf`, `ladeEntwurf` |
| 377 | `entwurfBald` | – | `entwurf` | `geaendert` |
| 381 | `entwurf` | – | `speicher`, `raeume`, `zeigeStand` | `entwurfBald`, `alterEntwurf`, `ladeEntwurf`, `fertigGespeichert`, `abmelden`, `pdfPlan` |
| 402 | `raeume` | `n` | `speicher` | `entwurf`, `ladeEntwurf` |
| 421 | `alterEntwurf` | – | `pruefe`, `merke`, `geaendert`, `speicher`, `entwurf`, `tagzeit`, `melde`, `halt`, `zeichne`, `PdfDatei.neu` | `ladeEntwurf` |
| 479 | `ladeEntwurf` | – | `darf`, `text`, `pruefe`, `merke`, `geaendert`, `speicher`, `entwurf`, `raeume`, `alterEntwurf`, `tagzeit`, `melde`, `zeichne` | `frisch` |
| 516 | `uhrzeit` | `d` | – | `tagzeit`, `fertigGespeichert`, `wannGenau` |
| 517 | `tagzeit` | `d` | `uhrzeit` | `alterEntwurf`, `ladeEntwurf`, `konflikt` |
| 520 | `sicher` | `s` | – | `datei`, `alsDatei` |
| 525 | `attr` | `s` | – | `datei`, `alsDatei` |
| 526 | `datei` | `d, rev` | `sicher`, `attr` | `speichern`, `PdfDatei.fertig` |
| 545 | `grundname` | – | – | `dateiname`, `speichern`, `alsPdf` |
| 555 | `fertigGespeichert` | `rev, art` | `entwurf`, `uhrzeit`, `zeigeStand` | `speichern`, `serverSpeichern` |
| 561 | `dateiname` | – | `grundname` | `speichern`, `alsDatei` |
| 578 | `lade` | `inhalt, name, typ` | – | `speichern`, `alsDatei`, `bereichSicherung`, `alsPdf` |
| 588 | `speichern` | `unter` | `klon`, `geaendert`, `datei`, `grundname`, `fertigGespeichert`, `dateiname`, `lade`, `melde`, `schliesseMenue`, `beendeZeichnen`, `serverSpeichern` | `zeichneKopf` |
| 636 | `uebernimm` | `f` | `pruefe`, `merke`, `geaendert`, `zurueck`, `melde`, `halt`, `zeichne`, `PdfDatei.neu`, `PdfSeite.text` | – |
| 664 | `fuelle` | `e, a, kinder` | – | `el`, `sv` |
| 676 | `tausche` | `e, ...k` | – | `zeichneFuss`, `melde`, `zeichneKopf`, `zeichneUebersicht`, `zeichneBahnkopf`, `zeichneWahl`, `zeichneAngaben`, `zeichneWerk`, `zeichne`, `verwaltung`, `bereichPlan`, `bereichFassungen`, `bereichBenutzer`, `bereichFuss`, `bereichSicherung`, `bereichKonto` |
| 678 | `el` | `t, a, ...k` | `fuelle` | `knopf`, `feld`, `zeichneFuss`, `melde`, `zeichneKopf`, `etikett`, `zeichneUebersicht`, `zeichneBahnkopf`, `zeichneWahl`, `zeichneAngaben`, `zeichneWerk`, `fenster`, `eingabefeld`, `zeigeSchalter`, `erklaereSperre`, `anmelden`, `konflikt`, `verwaltung`, `bereichPlan`, `bereichFassungen`, `rollenwahl`, `bereichBenutzer`, `bereichFuss`, `bereichSicherung`, `bereichKonto` |
| 679 | `sv` | `t, a, ...k` | `fuelle` | `spuren`, `zeichen`, `zeichneKarte`, `skizze`, `ablBild`, `zeichneBuehne` |
| 693 | `zeichen` | `k` | `sv` | `zeichneKopf`, `zeichneBahnkopf`, `zeichneWahl`, `zeichneAngaben`, `zeichneWerk`, `bereichFuss` |
| 709 | `knopf` | `f, inhalt, tun, a` | `el` | `zeichneKopf`, `zeichneBahnkopf`, `zeichneWahl`, `zeichneAngaben`, `zeichneWerk` |
| 712 | `feld` | `name, schluessel, wert, setze, a` | `merke`, `geaendert`, `el`, `nebenbei` | `zeichneUebersicht`, `zeichneAngaben` |
| 735 | `mitFokus` | `tun` | – | `zeichneKopf`, `zeichneKarte`, `zeichneWerk`, `loeschePunkt`, `zoome`, `halt`, `rolle`, `zeichne`, `alsPdf` |
| 773 | `zeichneFuss` | – | `tausche`, `el`, `PdfSeite.text` | `bereichFuss` |
| 792 | `melde` | `t, knopftext, tun` | `tausche`, `el`, `fensterOffen` | `alterEntwurf`, `ladeEntwurf`, `speichern`, `uebernimm`, `zeichneKopf`, `zeichneAngaben`, `neuerLauf`, `fenster`, `setzeServerstand`, `serverSpeichern`, `konflikt`, `alsDatei`, `alsPdf` |
| 821 | `zeigeStand` | – | – | `geaendert`, `entwurf`, `fertigGespeichert`, `zeichneKopf` |
| 839 | `bearbeite` | `an` | `beendeZeichnen`, `halt`, `zeichne` | `zeichneKopf`, `bereichPlan` |
| 847 | `schliesseMenue` | – | `zeichneKopf` | `speichern`, `zeichneKopf`, `serverSpeichern`, `alsDatei`, `alsPdf` |
| 853 | `zeichneKopf` | – | `pruefe`, `merke`, `geaendert`, `zurueck`, `vor`, `speichern`, `tausche`, `el`, `zeichen`, `knopf`, `mitFokus`, `melde`, `zeigeStand`, `bearbeite`, `schliesseMenue`, `halt`, `zeichne`, `alsDatei`, `oeffneVerwaltung`, `PdfDatei.neu`, `alsPdf` | `schliesseMenue`, `zeichne`, `serverSpeichern`, `verwaltung`, `alsPdf` |
| 978 | `zeichneKarte` | – | `NRN`, `spuren`, `sv`, `mitFokus`, `gehe` | `zeichneWerk`, `loeschePunkt`, `loslassen`, `nebenbei`, `zeichne` |
| 1070 | `skizze` | `n` | `spuren`, `sv` | `zeichneUebersicht` |
| 1088 | `etikett` | `n` | `el` | `zeichneUebersicht`, `zeichneBahnkopf` |
| 1089 | `zeichneUebersicht` | – | `NRN`, `tausche`, `el`, `feld`, `skizze`, `etikett`, `gehe` | `zeichne` |
| 1150 | `zeichneBahnkopf` | – | `bahn`, `tausche`, `el`, `zeichen`, `knopf`, `etikett`, `gehe` | `nebenbei`, `zeichne` |
| 1165 | `zeichneWahl` | – | `bahn`, `lauf`, `tausche`, `el`, `zeichen`, `knopf`, `neuerLauf`, `halt`, `rolle`, `zeichne`, `PdfDatei.neu` | `zeichneWerk`, `loeschePunkt`, `loslassen`, `setzePunkt`, `halt`, `rolle`, `nebenbei`, `zeichne` |
| 1191 | `ablBild` | `l, tun` | `sv` | `zeichneAngaben` |
| 1211 | `zeichneAngaben` | – | `rund`, `neueId`, `eigeneFarben`, `klon`, `bahn`, `lauf`, `merke`, `geaendert`, `zurueck`, `tausche`, `el`, `zeichen`, `knopf`, `feld`, `melde`, `ablBild`, `halt`, `zeichne`, `PdfDatei.neu`, `PdfSeite.text` | `zeichne` |
| 1507 | `neuerLauf` | – | `pruefeLauf`, `bahn`, `merke`, `geaendert`, `melde`, `halt`, `zeichne` | `zeichneWahl` |
| 1538 | `messe` | – | – | `zeichneBuehne` |
| 1561 | `ort` | `e` | – | `loslassen` |
| 1567 | `zeichneBuehne` | – | `wege`, `bahn`, `lauf`, `sv`, `messe`, `PdfDatei.neu` | `zeichneWerk`, `loeschePunkt`, `zoome`, `loslassen`, `setzePunkt`, `zeichne` |
| 1692 | `zeichneWerk` | – | `lauf`, `merke`, `geaendert`, `tausche`, `el`, `zeichen`, `knopf`, `mitFokus`, `zeichneKarte`, `zeichneWahl`, `zeichneBuehne`, `loeschePunkt`, `beendeZeichnen`, `zoome`, `halt`, `zeichne`, `PdfDatei.neu` | `loeschePunkt`, `zoome`, `loslassen`, `setzePunkt`, `zeichne` |
| 1811 | `loeschePunkt` | – | `lauf`, `merke`, `geaendert`, `mitFokus`, `zeichneKarte`, `zeichneWahl`, `zeichneBuehne`, `zeichneWerk`, `halt` | `zeichneWerk` |
| 1826 | `beendeZeichnen` | `abbruch` | `pruefeLauf`, `lauf`, `merke`, `geaendert`, `zeichne`, `PdfDatei.neu` | `speichern`, `bearbeite`, `zeichneWerk`, `loslassen`, `serverSpeichern`, `alsDatei` |
| 1839 | `zoome` | `f, x, y` | `lauf`, `mitFokus`, `zeichneBuehne`, `zeichneWerk`, `PdfDatei.neu` | `zeichneWerk` |
| 1863 | `ziel` | `x, y, letzter` | `rund`, `grenzen` | `loslassen`, `bildBefehle`, `PdfDatei.fertig` |
| 1968 | `loslassen` | `e` | `zeichneKarte`, `zeichneWahl`, `ort`, `zeichneBuehne`, `zeichneWerk`, `beendeZeichnen`, `ziel`, `setzePunkt`, `zeichneAngabenKnoepfe`, `PdfDatei.neu` | – |
| 2023 | `abstandF` | – | – | – |
| 2027 | `mitteF` | – | – | – |
| 2031 | `setzePunkt` | `i, o` | `rund`, `lauf`, `merke`, `geaendert`, `zeichneWahl`, `zeichneBuehne`, `zeichneWerk`, `naechster`, `halt` | `loslassen` |
| 2044 | `naechster` | `l, i, o` | `abschnitte` | `setzePunkt` |
| 2105 | `halt` | – | `mitFokus`, `zeichneWahl` | `springe`, `alterEntwurf`, `uebernimm`, `bearbeite`, `zeichneKopf`, `zeichneWahl`, `zeichneAngaben`, `neuerLauf`, `zeichneWerk`, `loeschePunkt`, `setzePunkt`, `rolle`, `gehe`, `setzeServerstand` |
| 2114 | `rolle` | – | `lauf2zeit`, `lauf`, `mitFokus`, `zeichneWahl`, `halt`, `zeichne` | `zeichneWahl`, `bereichBenutzer` |
| 2158 | `setzeHash` | `n` | – | `springe`, `gehe` |
| 2167 | `gehe` | `n, ohneHash` | `halt`, `setzeHash`, `schmal`, `zeichne`, `PdfDatei.neu` | `zeichneKarte`, `zeichneUebersicht`, `zeichneBahnkopf`, `beiHash` |
| 2189 | `schmal` | – | – | `gehe` |
| 2190 | `ausHash` | – | – | `beiHash` |
| 2195 | `beiHash` | – | `gehe`, `ausHash` | – |
| 2201 | `nebenbei` | – | `zeichneKarte`, `zeichneBahnkopf`, `zeichneWahl` | `feld` |
| 2211 | `zeichneAngabenKnoepfe` | – | `lauf` | `geaendert`, `loslassen` |
| 2217 | `zeichne` | – | `bahn`, `lauf`, `tausche`, `mitFokus`, `zeichneKopf`, `zeichneKarte`, `zeichneUebersicht`, `zeichneBahnkopf`, `zeichneWahl`, `zeichneAngaben`, `zeichneBuehne`, `zeichneWerk` | `springe`, `alterEntwurf`, `ladeEntwurf`, `uebernimm`, `bearbeite`, `zeichneKopf`, `zeichneWahl`, `zeichneAngaben`, `neuerLauf`, `zeichneWerk`, `beendeZeichnen`, `rolle`, `gehe`, `anmelden`, `ladeGeltende` |

## quelle/verwaltung.js

753 Zeilen.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 4 | `frage` | `art, weg, inhalt` | – | `anmelden`, `frisch`, `serverSpeichern`, `ladeGeltende`, `verwaltung`, `abmelden` |
| 23 | `wannGenau` | `iso` | `uhrzeit` | `bereichFassungen`, `bereichBenutzer` |
| 30 | `fensterOffen` | – | – | `melde`, `anmelden`, `konflikt`, `verwaltung` |
| 31 | `fenster` | `titel, inhalt, knoepfe, klasse` | `el`, `melde` | `erklaereSperre`, `anmelden`, `konflikt`, `verwaltung` |
| 61 | `eingabefeld` | `id, name, a` | `el` | `anmelden`, `bereichBenutzer`, `bereichFuss`, `bereichKonto` |
| 65 | `zeigeSchalter` | `id, felder` | `el` | `anmelden`, `bereichKonto` |
| 75 | `erklaereSperre` | – | `el`, `fenster` | `anmelden` |
| 97 | `anmelden` | `danach, grund` | `el`, `zeichne`, `frage`, `fensterOffen`, `fenster`, `eingabefeld`, `zeigeSchalter`, `erklaereSperre`, `frisch` | `serverSpeichern`, `oeffneVerwaltung`, `verwaltung` |
| 163 | `setzeServerstand` | `p, meldung` | `pruefe`, `melde`, `halt`, `PdfDatei.neu` | `frisch`, `ladeGeltende` |
| 180 | `frisch` | `rev` | `ladeEntwurf`, `frage`, `setzeServerstand` | `anmelden` |
| 196 | `serverSpeichern` | – | `klon`, `geaendert`, `fertigGespeichert`, `melde`, `schliesseMenue`, `zeichneKopf`, `beendeZeichnen`, `frage`, `anmelden`, `konflikt` | `speichern`, `konflikt` |
| 235 | `ladeGeltende` | – | `merke`, `zeichne`, `frage`, `setzeServerstand` | `konflikt`, `bereichFassungen` |
| 245 | `konflikt` | `o` | `zurueck`, `tagzeit`, `el`, `melde`, `fensterOffen`, `fenster`, `serverSpeichern`, `ladeGeltende` | `serverSpeichern` |
| 269 | `alsDatei` | – | `sicher`, `attr`, `dateiname`, `lade`, `melde`, `schliesseMenue`, `beendeZeichnen`, `PdfSeite.text` | `zeichneKopf` |
| 291 | `oeffneVerwaltung` | `reiter` | `anmelden`, `verwaltung` | `zeichneKopf` |
| 295 | `verwaltung` | `reiter` | `tausche`, `el`, `zeichneKopf`, `frage`, `fensterOffen`, `fenster`, `anmelden`, `abmelden`, `bereichPlan`, `bereichFassungen`, `bereichBenutzer`, `bereichFuss`, `bereichSicherung`, `bereichKonto` | `oeffneVerwaltung` |
| 363 | `abmelden` | `sag` | `entwurf`, `frage` | `verwaltung` |
| 374 | `bereichPlan` | `{ flaeche, zu }` | `tausche`, `el`, `bearbeite` | `verwaltung` |
| 400 | `bereichFassungen` | `{ flaeche, ruf, sag, hier }` | `tausche`, `el`, `wannGenau`, `ladeGeltende` | `verwaltung` |
| 441 | `wuerfle` | – | – | `bereichBenutzer` |
| 448 | `rollenwahl` | `id, wert, a` | `el` | `bereichBenutzer` |
| 457 | `bereichBenutzer` | `{ flaeche, ruf, sag, hier }, fertig` | `text`, `tausche`, `el`, `rolle`, `wannGenau`, `eingabefeld`, `wuerfle`, `rollenwahl` | `verwaltung` |
| 585 | `bereichFuss` | `{ flaeche, ruf, sag }` | `tausche`, `el`, `zeichen`, `zeichneFuss`, `eingabefeld`, `PdfSeite.text` | `verwaltung` |
| 653 | `bereichSicherung` | `{ flaeche, ruf, sag, hier }` | `lade`, `tausche`, `el` | `verwaltung` |
| 711 | `bereichKonto` | `{ flaeche, ruf, sag }` | `tausche`, `el`, `eingabefeld`, `zeigeSchalter` | `verwaltung` |

## quelle/pdf.js

997 Zeilen.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 7 | `zf` | `v` | – | `farbwert`, `pfadBefehle`, `kreisPfad`, `kastenPfad`, `lageBefehl`, `maleBefehle`, `PdfDatei.bild`, `PdfDatei.fertig`, `PdfSeite.strich`, `PdfSeite.bild`, `PdfSeite.text`, `pdfSpuren` |
| 8 | `farbwert` | `f` | `zf` | `maleBefehle`, `PdfSeite.text` |
| 14 | `pfadBefehle` | `d` | `zf` | `kastenPfad`, `bildBefehle`, `pdfSpuren`, `pdfKarte` |
| 70 | `kreisPfad` | `x, y, r` | `zf` | `bildBefehle`, `PdfSeite.kreis` |
| 82 | `kastenPfad` | `x, y, b, h, r` | `zf`, `pfadBefehle` | `bildBefehle`, `PdfSeite.kasten`, `pdfKarte` |
| 88 | `lageBefehl` | `t` | `zf` | `bildBefehle`, `pdfKarte` |
| 105 | `maleBefehle` | `pfad, s, deckung` | `zf`, `farbwert`, `PdfDatei.breite`, `PdfSeite.strich` | `bildBefehle`, `PdfSeite.pfad` |
| 122 | `bildBefehle` | `quelltext, deckung` | `ziel`, `pfadBefehle`, `kreisPfad`, `kastenPfad`, `lageBefehl`, `maleBefehle` | `PdfDatei.bild` |
| 154 | `new PdfDatei` | – | – | `pdfPlan` |
| 167 | `PdfDatei.neu` | `inhalt, strom` | – | `springe`, `alterEntwurf`, `uebernimm`, `zeichneKopf`, `zeichneWahl`, `zeichneAngaben`, `zeichneBuehne`, `zeichneWerk`, `beendeZeichnen`, `zoome`, `loslassen`, `gehe`, `setzeServerstand`, `PdfDatei.bild`, `PdfDatei.gemalt`, `PdfDatei.fertig` |
| 171 | `PdfDatei.schrift` | `k` | – | `PdfDatei.stuecke`, `PdfSeite.text`, `pdfPlan` |
| 184 | `PdfDatei.stuecke` | `s, k` | `PdfDatei.schrift`, `malerei` | `PdfDatei.breite`, `PdfSeite.text` |
| 200 | `PdfDatei.breite` | `s, k, gr` | `PdfDatei.stuecke` | `maleBefehle`, `pdfZeilen`, `pdfKnapp`, `pdfEtikett`, `pdfPlan` |
| 203 | `PdfDatei.seite` | – | `new PdfSeite` | `PdfDatei.fertig`, `pdfPlan` |
| 209 | `PdfDatei.bild` | `k` | `zf`, `bildBefehle`, `PdfDatei.neu` | `PdfSeite.bild`, `pdfKarte`, `pdfPlan` |
| 223 | `PdfDatei.gemalt` | `s, k, farbe` | `PdfDatei.neu`, `malerei` | `PdfSeite.text` |
| 245 | `PdfDatei.fertig` | `{ titel, zeit }` | `text`, `datei`, `ziel`, `zf`, `PdfDatei.neu`, `PdfDatei.seite`, `PdfDatei.schreibe` | `pdfPlan` |
| 310 | `PdfDatei.schreibe` | `wurzel, angaben` | `presse` | `PdfDatei.fertig` |
| 347 | `presse` | `b` | – | `PdfDatei.schreibe` |
| 356 | `malerei` | `s, k, farbe` | – | `PdfDatei.stuecke`, `PdfDatei.gemalt` |
| 373 | `new PdfSeite` | `pdf` | – | `PdfDatei.seite` |
| 378 | `PdfSeite.pfad` | `p, s` | `maleBefehle` | `PdfSeite.kasten`, `PdfSeite.strich`, `PdfSeite.kreis`, `pdfSpuren`, `pdfKarte` |
| 381 | `PdfSeite.kasten` | `x, y, b, h, fill, r` | `kastenPfad`, `PdfSeite.pfad` | `pdfSchild`, `pdfEtikett`, `pdfKarte`, `pdfPlan` |
| 384 | `PdfSeite.strich` | `x1, y1, x2, y2, stroke, breite` | `zf`, `PdfSeite.pfad` | `maleBefehle`, `pdfPlan` |
| 387 | `PdfSeite.kreis` | `x, y, r, s` | `kreisPfad`, `PdfSeite.pfad` | `pdfPlan` |
| 391 | `PdfSeite.bild` | `k, x, y, mass, dazu` | `zf`, `PdfDatei.bild` | `pdfKarte`, `pdfPlan` |
| 399 | `PdfSeite.text` | `s, x, y, { schrift = 'N400', gr = 3.35, farbe = '#101319', anker = 0, dreh = 0 } = {}` | `zf`, `farbwert`, `PdfDatei.schrift`, `PdfDatei.stuecke`, `PdfDatei.gemalt` | `pruefeLauf`, `uebernimm`, `zeichneFuss`, `zeichneAngaben`, `alsDatei`, `bereichFuss`, `pdfSchild`, `pdfEtikett`, `pdfKarte`, `pdfPlan` |
| 434 | `pdfZeilen` | `pdf, s, breite, schrift, gr` | `PdfDatei.breite` | `pdfKnapp`, `pdfPlan` |
| 474 | `pdfKnapp` | `pdf, s, breite, schrift, gr` | `PdfDatei.breite`, `pdfZeilen` | `pdfKarte`, `pdfPlan` |
| 480 | `pdfSpuren` | `s, laeufe, dick` | `wege`, `versatz`, `zf`, `pfadBefehle`, `PdfSeite.pfad` | `pdfKarte`, `pdfPlan` |
| 491 | `pdfSchild` | `s, n, x, y, seite` | `PdfSeite.kasten`, `PdfSeite.text` | `pdfKarte`, `pdfPlan` |
| 496 | `pdfEtikett` | `s, t, x, y, gr = 3.5` | `PdfDatei.breite`, `PdfSeite.kasten`, `PdfSeite.text` | `pdfPlan` |
| 502 | `pdfKarte` | `s, d, x, y, mass` | `NRN`, `pfadBefehle`, `kastenPfad`, `lageBefehl`, `PdfDatei.bild`, `PdfSeite.pfad`, `PdfSeite.kasten`, `PdfSeite.bild`, `PdfSeite.text`, `pdfKnapp`, `pdfSpuren`, `pdfSchild` | `pdfPlan` |
| 547 | `pdfPlan` | `d, { zeit, entwurf }` | `NRN`, `entwurf`, `new PdfDatei`, `PdfDatei.schrift`, `PdfDatei.breite`, `PdfDatei.seite`, `PdfDatei.bild`, `PdfDatei.fertig`, `PdfSeite.kasten`, `PdfSeite.strich`, `PdfSeite.kreis`, `PdfSeite.bild`, `PdfSeite.text`, `pdfZeilen`, `pdfKnapp`, `pdfSpuren`, `pdfSchild`, `pdfEtikett`, `pdfKarte` | `alsPdf` |
| 973 | `alsPdf` | – | `klon`, `grundname`, `lade`, `mitFokus`, `melde`, `schliesseMenue`, `zeichneKopf`, `pdfPlan` | `zeichneKopf` |

## quelle/bauen.mjs

86 Zeilen, importiert `quelle/schrift.mjs`.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 10 | `lies` | `p` | – | – |
| 11 | `b64` | `p` | – | – |
| 12 | `sicher` | `o` | – | – |
| 17 | `html` | `s` | – | – |
| 18 | `nr` | `n` | – | – |
| 60 | `block` | `id, s` | – | – |

## quelle/schrift.mjs

50 Zeilen.

| Zeile | Name | Parameter | ruft auf | gerufen von |
| ---: | --- | --- | --- | --- |
| 2 | `liesSchrift` | `datei` | – | – |
