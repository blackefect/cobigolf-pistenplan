/* Teil von programm.js, wird beim Bauen dort eingesetzt.
   Alles, was nur am Pistenplan-Server gebraucht wird: anmelden, speichern, Verwaltungsfenster. */

async function frage(art, weg, inhalt) {
  const a = await fetch(weg, {
    method: art,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': inhalt instanceof Blob ? SQLITE : 'application/json', 'X-Pistenplan': '1' },
    body: inhalt === undefined || inhalt instanceof Blob ? inhalt : JSON.stringify(inhalt),
  });
  let o = {};
  try {
    o = await a.json();
  } catch (e) {
    o = {};
  }
  return { code: a.status, o: o || {} };
}
const KEINNETZ = 'Keine Verbindung zum Server.';
const SQLITE = 'application/vnd.sqlite3';
const ROLLEN = { admin: 'Admin', bearbeiter: 'Bearbeiter' };
const wannGenau = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + uhrzeit(d) + ' Uhr';
};

/* ---------- Fenster ---------- */
let wartendeMeldung = null; // Meldungen liegen hinter einem offenen Fenster, darum erst danach zeigen
const fensterOffen = () => !!document.querySelector('.fenster');
function fenster(titel, inhalt, knoepfe, klasse) {
  const vorher = document.activeElement,
    f = vorher && vorher.getAttribute ? vorher.getAttribute('data-f') : null,
    d = el(
      'dialog',
      { class: 'fenster' + (klasse ? ' ' + klasse : ''), 'aria-labelledby': 'ftitel' },
      el('h2', { id: 'ftitel' }, titel),
      inhalt,
      knoepfe ? el('div', { class: 'reihe' }, knoepfe) : null,
    );
  const zu = () => {
    if (d.open) d.close();
    d.remove();
    const z = f && [...document.querySelectorAll('[data-f]')].find((q) => q.getAttribute('data-f') === f);
    if (z) z.focus({ preventScroll: true });
    if (wartendeMeldung) {
      const m = wartendeMeldung;
      wartendeMeldung = null;
      melde(...m);
    }
  };
  d.addEventListener('cancel', (e) => {
    e.preventDefault();
    zu();
  });
  document.body.append(d);
  d.showModal();
  return zu;
}
/** Eingabefeld mit Beschriftung für die Fenster. */
function eingabefeld(id, name, a) {
  const e = el('input', Object.assign({ id, type: 'text', autocomplete: 'off' }, a || {}));
  return { e, feld: el('div', { class: 'feld' }, el('label', { for: id }, name), e) };
}
function zeigeSchalter(id, felder) {
  return el(
    'label',
    { class: 'haken', for: id },
    el('input', { type: 'checkbox', id, onchange: (x) => felder.forEach((e) => (e.type = x.target.checked ? 'text' : 'password')) }),
    el('span', {}, felder.length > 1 ? 'Passwörter anzeigen' : 'Passwort anzeigen'),
  );
}

/* ---------- Anmelden ---------- */
function erklaereSperre() {
  const kurz = SERVER.sperre === 'kurz';
  let zu = null;
  zu = fenster(
    'Es gibt noch keinen Admin',
    [
      el(
        'p',
        {},
        kurz ? 'Das eingestellte Passwort ist zu kurz, es braucht mindestens 8 Zeichen.' : 'Es ist noch kein Passwort eingestellt.',
      ),
      el(
        'ol',
        { class: 'schritte' },
        el('li', {}, 'Trag bei PISTENPLAN_PASSWORT ein Passwort ein: in Portainer unter „Environment variables“, sonst in der Datei .env.'),
        el('li', {}, 'Starte den Stack neu, auf der Kommandozeile mit: docker compose up -d'),
        el('li', {}, 'Lade diese Seite neu und melde dich als admin an.'),
      ),
    ],
    [el('button', { type: 'button', class: 'kn blau', onclick: () => zu() }, 'Schließen')],
  );
}
function anmelden(danach, grund) {
  if (fensterOffen()) return;
  if (SERVER.sperre) return erklaereSperre();
  const name = eingabefeld('ben', 'Benutzername', {
      name: 'username',
      autocomplete: 'username',
      required: true,
      maxlength: 100,
      autocapitalize: 'none',
      spellcheck: 'false',
    }),
    pw = eingabefeld('pw', 'Passwort', {
      type: 'password',
      name: 'password',
      autocomplete: 'current-password',
      required: true,
      maxlength: 1024,
    }),
    fehler = el('p', { class: 'fehler', role: 'alert' }),
    los = el('button', { type: 'submit', class: 'kn blau' }, 'Anmelden');
  let zu = null,
    laeuft = false;
  const absenden = async (e) => {
    e.preventDefault();
    if (laeuft) return;
    laeuft = true;
    los.disabled = true;
    fehler.textContent = '';
    try {
      const a = await frage('POST', 'api/anmelden', { name: name.e.value, passwort: pw.e.value });
      if (a.code === 200) {
        ich = a.o.ich;
        zu();
        await frisch(a.o.rev);
        zeichne();
        danach();
        return;
      }
      const w = a.o.warten
        ? ' Der nächste Versuch geht in ' + (a.o.warten < 60 ? a.o.warten + ' Sekunden.' : Math.ceil(a.o.warten / 60) + ' Minuten.')
        : '';
      fehler.textContent = (a.o.fehler || 'Anmelden hat nicht geklappt.') + w;
      pw.e.select();
      pw.e.focus();
    } catch (x) {
      fehler.textContent = KEINNETZ;
    } finally {
      laeuft = false;
      los.disabled = false;
    }
  };
  zu = fenster(
    'Anmelden',
    el(
      'form',
      { class: 'anmelden', onsubmit: absenden },
      grund ? el('p', {}, grund) : null,
      name.feld,
      pw.feld,
      zeigeSchalter('pwzeig', [pw.e]),
      fehler,
      el('div', { class: 'reihe' }, los, el('button', { type: 'button', class: 'kn', onclick: () => zu() }, 'Abbrechen')),
    ),
  );
  name.e.focus();
}
function setzeServerstand(p, meldung) {
  // andere Fassung vom Server uebernehmen
  const d = pruefe(p);
  halt();
  GELADEN = p;
  basis = p.rev;
  faecher.clear();
  faecher.add(p.rev);
  D = d;
  Z.art = 0;
  Z.punkt = -1;
  Z.neu = null;
  stand = { art: 'gleich', zeit: '' };
  clearTimeout(uhrE);
  uhrE = 0;
  if (meldung) melde(meldung);
}
async function frisch(rev) {
  // nach dem Anmelden: neueste Fassung und eigener Entwurf
  if (stand.art === 'offen') return;
  if (rev !== basis) {
    try {
      const a = await frage('GET', 'api/plan');
      if (a.code === 200) setzeServerstand(a.o);
    } catch (e) {
      /* alte Fassung bleibt, Speichern prueft erneut */
    }
  }
  ladeEntwurf();
}

/* ---------- Pistenplan speichern ---------- */
let speichert = false;
async function serverSpeichern() {
  schliesseMenue();
  beendeZeichnen(true);
  if (speichert) return false;
  if (!ich) {
    anmelden(serverSpeichern);
    return false;
  }
  speichert = true;
  try {
    const d = klon(D),
      a = await frage('PUT', 'api/plan', { basis, daten: d });
    if (a.code === 200) {
      basis = a.o.rev;
      const gleich = JSON.stringify(d) === JSON.stringify(D);
      fertigGespeichert(a.o.rev, 'datei');
      if (!gleich) geaendert();
      if (!Z.edit) zeichneKopf();
      melde('Gespeichert. Alle sehen jetzt diese Fassung.');
      return true;
    }
    if (a.code === 401) {
      ich = null;
      anmelden(serverSpeichern, 'Deine Anmeldung ist abgelaufen. Danach wird gespeichert.');
      return false;
    }
    if (a.code === 409) {
      konflikt(a.o);
      return false;
    }
    melde('Nicht gespeichert: ' + (a.o.fehler || 'Der Server meldet Fehler ' + a.code + '.') + ' Dein Entwurf bleibt in diesem Browser.');
    return false;
  } catch (e) {
    melde(KEINNETZ + ' Nicht gespeichert, dein Entwurf bleibt in diesem Browser.');
    return false;
  } finally {
    speichert = false;
  }
}
async function ladeGeltende() {
  const a = await frage('GET', 'api/plan');
  if (a.code !== 200) throw new Error();
  const alt = JSON.stringify(D),
    offen = stand.art === 'offen';
  setzeServerstand(a.o);
  if (offen) merke('', alt); // eigene Aenderungen bleiben ueber "Rueckgaengig" erreichbar
  zeichne();
  return offen;
}
function konflikt(o) {
  if (fensterOffen()) return;
  const wann = o.gespeichert ? 'Am ' + tagzeit(new Date(o.gespeichert)) + ' Uhr' : 'Inzwischen';
  let zu = null;
  const meine = () => {
    basis = o.rev;
    zu();
    serverSpeichern();
  };
  const neuere = async () => {
    zu();
    try {
      await ladeGeltende();
      melde('Die neuere Fassung ist geladen.', 'Doch meine', zurueck);
    } catch (e) {
      melde(KEINNETZ + ' Es wurde nichts geändert.');
    }
  };
  zu = fenster('Es gibt eine neuere Fassung', el('p', {}, wann + ' wurde an anderer Stelle gespeichert. Welche Fassung soll gelten?'), [
    el('button', { type: 'button', class: 'kn blau', onclick: meine }, 'Meine Fassung speichern'),
    el('button', { type: 'button', class: 'kn', onclick: neuere }, 'Neuere Fassung laden'),
    el('button', { type: 'button', class: 'kn', onclick: () => zu() }, 'Abbrechen'),
  ]);
}
async function alsDatei() {
  // Einzeldatei mit den Daten, die gerade zu sehen sind
  schliesseMenue();
  beendeZeichnen(true);
  try {
    const a = await fetch('vorlage.html', { credentials: 'same-origin' });
    if (!a.ok) throw new Error();
    const s = await a.text(),
      neu = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      re = /(<script type="application\/json" id="daten">)[\s\S]*?(<\/script>)/;
    if (!re.test(s)) throw new Error();
    const h = s
      .replace(re, (m, x, y) => x + '\n' + sicher(JSON.stringify(Object.assign({ rev: neu, fuss: FUSS }, D))) + '\n' + y)
      .replace(/<title>[\s\S]*?<\/title>/, () => '<title>' + attr(D.titel || 'Pistenplan') + '</title>');
    lade(h, dateiname());
    melde('Die HTML-Datei liegt bei deinen Downloads. Änderungen darin landen nicht auf dem Server.');
  } catch (e) {
    melde('Herunterladen hat nicht geklappt.');
  }
}

/* ---------- Verwaltungsfenster ---------- */
function oeffneVerwaltung(reiter) {
  if (ich) verwaltung(reiter);
  else anmelden(() => verwaltung(reiter));
}
function verwaltung(reiter) {
  if (fensterOffen()) return;
  const admin = ich.rolle === 'admin',
    bereiche = [
      ['plan', 'Pistenplan', bereichPlan],
      ['fassungen', 'Fassungen', bereichFassungen],
      ...(admin
        ? [
            ['benutzer', 'Benutzer', bereichBenutzer],
            ['fuss', 'Copyright', bereichFuss],
            ['sicherung', 'Sicherung', bereichSicherung],
          ]
        : []),
      ['konto', 'Mein Konto', bereichKonto],
    ],
    nav = el('nav', { class: 'reiter', 'aria-label': 'Bereiche der Verwaltung' }),
    flaeche = el('div', { class: 'flaeche' }),
    zeile = el('p', { class: 'meldezeile', role: 'status' });
  let zu = null,
    jetzt = '';
  /** Fragt den Server und meldet Fehler im Fenster. Liefert die Antwort oder null. */
  const ruf = async (art, weg, inhalt) => {
    sag('');
    try {
      const a = await frage(art, weg, inhalt);
      if (a.code === 200) return a.o;
      if (a.code === 401) {
        ich = null;
        zu();
        zeichneKopf();
        anmelden(() => verwaltung(jetzt), 'Deine Anmeldung ist abgelaufen.');
      } else sag(a.o.fehler || 'Der Server meldet Fehler ' + a.code + '.', true);
    } catch (e) {
      sag(KEINNETZ, true);
    }
    return null;
  };
  const sag = (t, schlecht) => {
    zeile.textContent = t;
    zeile.classList.toggle('schlecht', !!schlecht);
    if (t) zeile.scrollIntoView({ block: 'nearest' });
  };
  const zeige = (r) => {
    const [name, , baue] = bereiche.find((b) => b[0] === r) || bereiche[0];
    jetzt = name;
    sag('');
    tausche(
      nav,
      bereiche.map(([k, titel]) =>
        el('button', { type: 'button', 'data-f': 'r-' + k, 'aria-current': k === name ? 'page' : null, onclick: () => zeige(k) }, titel),
      ),
    );
    flaeche.replaceChildren();
    baue({ flaeche, ruf, sag, zu: () => zu(), hier: () => jetzt === name && flaeche.isConnected });
    const b = nav.querySelector('[aria-current]');
    if (b) b.focus({ preventScroll: true });
  };
  zu = fenster(
    'Verwaltung',
    [el('p', { class: 'werbin' }, 'Angemeldet als ' + ich.name + ' (' + ROLLEN[ich.rolle] + ')'), nav, zeile, flaeche],
    [
      el('button', { type: 'button', class: 'kn', 'data-f': 'v-ab', onclick: () => abmelden(sag) }, 'Abmelden'),
      el('button', { type: 'button', class: 'kn', 'data-f': 'v-zu', onclick: () => zu() }, 'Schließen'),
    ],
    'breitfenster',
  );
  zeige(reiter);
}
async function abmelden(sag) {
  try {
    await frage('POST', 'api/abmelden');
  } catch (e) {
    sag(KEINNETZ + ' Du bist noch angemeldet.', true);
    return;
  }
  if (uhrE) entwurf();
  location.reload();
}

function bereichPlan({ flaeche, zu }) {
  const offen = stand.art === 'offen';
  tausche(
    flaeche,
    el('p', {}, 'Läufe, Bälle, Ablegepunkte, Notizen und den Titel der Anlage ändern.'),
    offen ? el('p', { class: 'wichtig' }, 'Du hast Änderungen, die noch nicht gespeichert sind.') : null,
    el(
      'div',
      { class: 'reihe' },
      el(
        'button',
        {
          type: 'button',
          class: 'kn blau gross',
          'data-f': 'v-edit',
          onclick: () => {
            zu();
            bearbeite(true);
          },
        },
        offen ? 'Weiter bearbeiten' : 'Pistenplan bearbeiten',
      ),
    ),
  );
}

async function bereichFassungen({ flaeche, ruf, sag, hier }) {
  const a = await ruf('GET', 'api/fassungen');
  if (!a || !hier()) return;
  const hole = async (f) => {
    if (!(await ruf('POST', 'api/fassungen/' + f.id))) return;
    try {
      await ladeGeltende();
    } catch (e) {
      sag(KEINNETZ, true);
      return;
    }
    if (!hier()) return;
    await bereichFassungen({ flaeche, ruf, sag, hier });
    sag('Zurückgeholt. Alle sehen jetzt diese Fassung.');
  };
  const notiz = (t) => t.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/, wannGenau);
  tausche(
    flaeche,
    el('p', {}, 'Jedes Speichern legt eine Fassung an. Beim Zurückholen bleibt auch die jetzige erhalten.'),
    el(
      'ul',
      { class: 'eintraege' },
      a.fassungen.map((f) =>
        el(
          'li',
          {},
          el(
            'div',
            { class: 'worum' },
            el('strong', {}, wannGenau(f.gespeichert) || 'Ausgangsstand'),
            el('span', {}, [f.benutzer, notiz(f.notiz)].filter(Boolean).join(', ')),
          ),
          f.aktuell
            ? el('span', { class: 'marke' }, 'gilt jetzt')
            : el('button', { type: 'button', class: 'kn', 'data-f': 'f-' + f.id, onclick: () => hole(f) }, 'Zurückholen'),
        ),
      ),
    ),
  );
}

function wuerfle() {
  const z = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789',
    o = [];
  while (o.length < 14)
    for (const b of crypto.getRandomValues(new Uint8Array(20))) if (b < z.length * 4 && o.length < 14) o.push(z[b % z.length]);
  return o.join('').replace(/^(.{5})(.{4})(.*)$/, '$1-$2-$3');
}
function rollenwahl(id, wert, a) {
  const s = el(
    'select',
    Object.assign({ id }, a || {}),
    Object.entries(ROLLEN).map(([k, t]) => el('option', { value: k }, t)),
  );
  s.value = wert;
  return s;
}
async function bereichBenutzer({ flaeche, ruf, sag, hier }, fertig) {
  const a = fertig || (await ruf('GET', 'api/benutzer'));
  if (!a || !hier()) return;
  const tu = async (art, weg, inhalt, text) => {
    const o = await ruf(art, weg, inhalt);
    if (o && hier()) {
      await bereichBenutzer({ flaeche, ruf, sag, hier }, o);
      sag(text);
    }
    return !!o;
  };
  const eintrag = (b) => {
    const selbst = b.name === ich.name,
      weg = 'api/benutzer/' + b.id,
      extra = el('div', { class: 'extra' }),
      rolle = rollenwahl('rolle-' + b.id, b.rolle, {
        'aria-label': 'Rolle von ' + b.name,
        disabled: selbst,
        onchange: async () => {
          if (!(await tu('PUT', weg, { rolle: rolle.value }, b.name + ' ist jetzt ' + ROLLEN[rolle.value] + '.'))) rolle.value = b.rolle;
        },
      });
    const neuesPasswort = () => {
      const p = eingabefeld('np-' + b.id, 'Neues Passwort für ' + b.name, { value: wuerfle(), maxlength: 1024, spellcheck: 'false' });
      tausche(
        extra,
        el(
          'form',
          {
            class: 'zeilenform',
            onsubmit: (e) => {
              e.preventDefault();
              tu('PUT', weg, { passwort: p.e.value }, 'Neues Passwort für ' + b.name + ' gespeichert. Gib es sicher weiter: ' + p.e.value);
            },
          },
          p.feld,
          el('button', { type: 'submit', class: 'kn blau' }, 'Speichern'),
          el('button', { type: 'button', class: 'kn', onclick: () => extra.replaceChildren() }, 'Abbrechen'),
        ),
      );
      p.e.select();
      p.e.focus();
    };
    const loeschen = () => {
      const ja = el(
        'button',
        { type: 'button', class: 'kn rot', onclick: () => tu('DELETE', weg, undefined, b.name + ' ist gelöscht.') },
        'Endgültig löschen',
      );
      tausche(
        extra,
        el('p', {}, b.name + ' wirklich löschen? Gespeicherte Fassungen bleiben erhalten.'),
        el(
          'div',
          { class: 'reihe' },
          ja,
          el('button', { type: 'button', class: 'kn', onclick: () => extra.replaceChildren() }, 'Abbrechen'),
        ),
      );
      ja.focus();
    };
    return el(
      'li',
      { class: b.aktiv ? '' : 'aus' },
      el(
        'div',
        { class: 'worum' },
        el('strong', {}, b.name + (selbst ? ' (du)' : '') + (b.aktiv ? '' : ', gesperrt')),
        el('span', {}, b.letzteAnmeldung ? 'Zuletzt da: ' + wannGenau(b.letzteAnmeldung) : 'Noch nie angemeldet'),
      ),
      el(
        'div',
        { class: 'taten' },
        rolle,
        selbst
          ? null
          : [
              el('button', { type: 'button', class: 'kn', onclick: neuesPasswort }, 'Neues Passwort'),
              el(
                'button',
                {
                  type: 'button',
                  class: 'kn',
                  onclick: () => tu('PUT', weg, { aktiv: !b.aktiv }, b.name + (b.aktiv ? ' ist gesperrt.' : ' ist wieder freigegeben.')),
                },
                b.aktiv ? 'Sperren' : 'Freigeben',
              ),
              el('button', { type: 'button', class: 'kn rot', onclick: loeschen }, 'Löschen'),
            ],
      ),
      extra,
    );
  };
  const name = eingabefeld('nb-name', 'Benutzername', { required: true, maxlength: 40, autocapitalize: 'none', spellcheck: 'false' }),
    pw = eingabefeld('nb-pw', 'Passwort, mindestens 8 Zeichen', { required: true, maxlength: 1024, spellcheck: 'false' }),
    rolle = rollenwahl('nb-rolle', 'bearbeiter');
  tausche(
    flaeche,
    el('ul', { class: 'eintraege' }, a.benutzer.map(eintrag)),
    el('h3', {}, 'Benutzer anlegen'),
    el('p', { class: 'hilfe' }, 'Bearbeiter ändern den Pistenplan. Admins verwalten zusätzlich Benutzer und Copyright.'),
    el(
      'form',
      {
        class: 'anlegen',
        onsubmit: (e) => {
          e.preventDefault();
          tu(
            'POST',
            'api/benutzer',
            { name: name.e.value, passwort: pw.e.value, rolle: rolle.value },
            'Benutzer ' + name.e.value.trim() + ' angelegt. Gib das Passwort sicher weiter: ' + pw.e.value,
          );
        },
      },
      name.feld,
      el('div', { class: 'feld' }, el('label', { for: 'nb-rolle' }, 'Rolle'), rolle),
      pw.feld,
      el(
        'div',
        { class: 'reihe' },
        el('button', { type: 'submit', class: 'kn blau' }, 'Anlegen'),
        el('button', { type: 'button', class: 'kn', onclick: () => (pw.e.value = wuerfle()) }, 'Passwort vorschlagen'),
      ),
    ),
  );
}

function bereichFuss({ flaeche, ruf, sag }) {
  const t = el('textarea', { id: 'fz-text', rows: 5, maxlength: 5000, value: FUSS.text }),
    zusatz = el('textarea', { id: 'fz-zusatz', rows: 5, maxlength: 5000, value: FUSS.zusatz || '', 'aria-describedby': 'fz-zusatz-hilfe' }),
    liste = el('div', { class: 'mehr' });
  let nr = 0;
  const neueZeile = (l) => {
    const i = ++nr,
      name = eingabefeld('fz-n' + i, 'Beschriftung', { value: l.name, maxlength: 80 }),
      adresse = eingabefeld('fz-a' + i, 'Adresse', { value: l.adresse, maxlength: 1000, placeholder: 'https://', inputmode: 'url' }),
      z = el(
        'div',
        { class: 'mz' },
        name.feld,
        adresse.feld,
        el('button', { type: 'button', class: 'kn', 'aria-label': 'Link entfernen', onclick: () => z.remove() }, 'Entfernen'),
      );
    z.lies = () => ({ name: name.e.value, adresse: adresse.e.value });
    liste.append(z);
    return name.e;
  };
  FUSS.links.forEach(neueZeile);
  tausche(
    flaeche,
    el(
      'form',
      {
        class: 'anlegen einspaltig',
        onsubmit: async (e) => {
          e.preventDefault();
          const links = [...liste.children].map((z) => z.lies()).filter((l) => l.name.trim() || l.adresse.trim()),
            o = await ruf('PUT', 'api/fusszeile', { text: t.value, links, zusatz: zusatz.value });
          if (!o) return;
          FUSS = o;
          zeichneFuss();
          sag('Gespeichert. Die Angaben stehen jetzt unten auf der Seite.');
        },
      },
      el('div', { class: 'feld' }, el('label', { for: 'fz-text' }, 'Copyright und Hinweise am Seitenende'), t),
      el('h3', {}, 'Links'),
      el('p', { class: 'hilfe' }, 'Zum Beispiel Impressum und Datenschutz.'),
      liste,
      el(
        'div',
        { class: 'reihe' },
        el('button', { type: 'button', class: 'kn', 'data-f': 'fz-neu', onclick: () => neueZeile({ name: '', adresse: '' }).focus() }, [
          zeichen('plus'),
          el('span', {}, 'Link'),
        ]),
      ),
      el('h3', {}, 'Kartendaten'),
      el('p', { class: 'hilfe' }, 'Dieser Hinweis steht immer da, weil die Lizenzen der Kartendaten ihn verlangen:'),
      el('p', { class: 'fest' }, STAMM.kartenquelle),
      el(
        'div',
        { class: 'feld' },
        el('label', { for: 'fz-zusatz' }, 'Weitere Angaben'),
        zusatz,
        el(
          'p',
          { class: 'hilfe', id: 'fz-zusatz-hilfe' },
          'Steht direkt unter dem Hinweis, auf der Seite und im PDF. Jede Zeile beginnt dort neu.',
        ),
      ),
      el('div', { class: 'reihe' }, el('button', { type: 'submit', class: 'kn blau' }, 'Speichern')),
    ),
  );
}

function bereichSicherung({ flaeche, ruf, sag, hier }) {
  const extra = el('div', { class: 'extra' }),
    wahl = el('input', { type: 'file', class: 'weg', tabindex: '-1', 'aria-hidden': 'true', onchange: () => frageNach() });
  const herunter = async () => {
    sag('');
    try {
      const a = await fetch('api/sicherung', { credentials: 'same-origin', cache: 'no-store' });
      if (!a.ok) throw new Error((await a.json()).fehler);
      lade(await a.blob(), 'pistenplan-' + new Date().toISOString().slice(0, 10) + '.sqlite', SQLITE);
      if (hier()) sag('Die Sicherung liegt bei deinen Downloads.');
    } catch (e) {
      if (hier()) sag(e instanceof TypeError ? KEINNETZ : e.message || 'Herunterladen hat nicht geklappt.', true);
    }
  };
  const frageNach = () => {
    const f = wahl.files[0];
    wahl.value = '';
    if (!f) return;
    sag('');
    const ja = el(
      'button',
      {
        type: 'button',
        class: 'kn rot',
        onclick: async () => {
          ja.disabled = true;
          if (await ruf('POST', 'api/sicherung', f)) location.reload();
          else ja.disabled = false;
        },
      },
      'Jetzt einspielen',
    );
    tausche(
      extra,
      el(
        'p',
        {},
        el('strong', {}, f.name),
        ' ersetzt Pistenplan, Fassungen, Benutzer und Copyright. Danach melden sich alle neu an, mit den Passwörtern aus der Sicherung.',
      ),
      el('div', { class: 'reihe' }, ja, el('button', { type: 'button', class: 'kn', onclick: () => extra.replaceChildren() }, 'Abbrechen')),
    );
    ja.focus();
  };
  tausche(
    flaeche,
    el('p', {}, 'Eine Kopie der ganzen Datenbank: Pistenplan, Fassungen, Benutzer und Copyright. Bewahre sie an einem sicheren Ort auf.'),
    el(
      'div',
      { class: 'reihe' },
      el('button', { type: 'button', class: 'kn blau', 'data-f': 'si-ab', onclick: herunter }, 'Sicherung herunterladen'),
      el('button', { type: 'button', class: 'kn', 'data-f': 'si-auf', onclick: () => wahl.click() }, 'Sicherung einspielen …'),
    ),
    wahl,
    extra,
  );
}

function bereichKonto({ flaeche, ruf, sag }) {
  const alt = eingabefeld('k-alt', 'Bisheriges Passwort', {
      type: 'password',
      autocomplete: 'current-password',
      required: true,
      maxlength: 1024,
    }),
    neu = eingabefeld('k-neu', 'Neues Passwort, mindestens 8 Zeichen', {
      type: 'password',
      autocomplete: 'new-password',
      required: true,
      maxlength: 1024,
    });
  tausche(
    flaeche,
    el('h3', {}, 'Passwort ändern'),
    el(
      'form',
      {
        class: 'anlegen einspaltig schmal',
        onsubmit: async (e) => {
          e.preventDefault();
          if (!(await ruf('PUT', 'api/passwort', { alt: alt.e.value, neu: neu.e.value }))) return;
          alt.e.value = neu.e.value = '';
          sag('Dein neues Passwort gilt ab sofort. Andere Geräte sind abgemeldet.');
        },
      },
      el('input', {
        type: 'text',
        autocomplete: 'username',
        value: ich.name,
        class: 'weg',
        tabindex: '-1',
        'aria-hidden': 'true',
        readonly: true,
      }),
      alt.feld,
      neu.feld,
      zeigeSchalter('k-zeig', [alt.e, neu.e]),
      el('div', { class: 'reihe' }, el('button', { type: 'submit', class: 'kn blau' }, 'Passwort ändern')),
    ),
  );
}
