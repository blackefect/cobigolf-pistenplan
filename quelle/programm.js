'use strict';
/* Pistenplan Cobigolf Essen-Vogelheim: ansehen und bearbeiten.
   Laeuft als einzelne Datei (speichert in sich selbst) oder am Pistenplan-Server (speichert dort nach Anmeldung).
   Einheiten: mm im Massstab 1:87, x vom Abschlag zum Loch, y nach unten (rechts vom Spieler).
   Punkt eines Laufs: [x, y, Bande 1/0, ab hier gestrichelt 1/0, Zeit in s oder null] */
(() => {
  const TEILE = window.__PISTENPLAN || {},
    lies = (id) => TEILE[id] || JSON.parse(document.getElementById(id).textContent);
  const SERVER = document.getElementById('server') ? lies('server') : null; // nur am Pistenplan-Server vorhanden
  const NURANSICHT = !!(SERVER && SERVER.ansicht);
  const STAMM = lies('stamm'),
    URSPRUNG = lies('ursprung');
  let GELADEN = lies('daten');
  const CM = 10 / 87,
    NRN = Array.from({ length: 18 }, (_, i) => i + 1);
  const FARBEN = [
    ['Grün', '#1C9412'],
    ['Blau', '#007FD0'],
    ['Rot', '#D8000F'],
    ['Pink', '#D6006E'],
    ['Orange', '#C96A00'],
    ['Violett', '#7A3FC2'],
    ['Schwarz', '#161D22'],
  ];
  const STANDARDNAME = 'Cobigolf_Vogelheim_Pistenplan';
  let angemeldet = !SERVER || !!SERVER.angemeldet,
    basis = GELADEN.rev;
  const imRahmen =
    !SERVER &&
    (() => {
      try {
        return window.self !== window.top;
      } catch (e) {
        return true;
      }
    })();
  const grob = matchMedia('(pointer: coarse)').matches;

  /* ---------- Daten pruefen ---------- */
  const text = (v, d = '') => (typeof v === 'string' ? v : d);
  const zahl = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
  const rund = (v) => Math.round(v * 100) / 100;
  const neueId = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function grenzen(n) {
    const b = STAMM.bahnen[n].vb;
    return [b[0], b[1], b[0] + b[2], b[1] + b[3]];
  }
  function pruefeLauf(l, n) {
    const g = grenzen(n),
      s = STAMM.bahnen[n];
    let p = Array.isArray(l.p)
      ? l.p
          .filter((q) => Array.isArray(q) && isFinite(q[0]) && isFinite(q[1]) && q[0] !== null && q[1] !== null)
          .map((q) => [
            rund(zahl(+q[0], g[0], g[2], 0)),
            rund(zahl(+q[1], g[1], g[3], 0)),
            q[2] ? 1 : 0,
            q[3] ? 1 : 0,
            typeof q[4] === 'number' && isFinite(q[4]) ? q[4] : null,
          ])
      : [];
    if (p.length < 2)
      p = [
        [s.tee[0], s.tee[1], 1, 0, null],
        [s.loch[0], s.loch[1], 1, 0, null],
      ];
    p[0][2] = 1;
    p[p.length - 1][2] = 1;
    p[p.length - 1][3] = 0;
    return {
      id: text(l.id) || neueId(),
      name: text(l.name, 'Lauf'),
      farbe: /^#[0-9a-f]{6}$/i.test(l.farbe) ? l.farbe : FARBEN[0][1],
      zeigen: l.zeigen !== false,
      text: text(l.text),
      ablegen: text(l.ablegen),
      abl: Array.isArray(l.abl)
        ? l.abl
            .filter((q) => Array.isArray(q) && isFinite(q[0]) && isFinite(q[1]))
            .map((q) => [rund(zahl(+q[0], -1.5, 1.5, 0)), rund(zahl(+q[1], -1.5, 1.5, 0))])
        : [],
      richtung: text(l.richtung),
      baelle: text(l.baelle),
      mehr: Array.isArray(l.mehr) ? l.mehr.filter((q) => q && typeof q === 'object').map((q) => ({ k: text(q.k), v: text(q.v) })) : [],
      quelle: text(l.quelle),
      dauer: zahl(l.dauer, 0.5, 60, 5),
      p,
    };
  }
  function pruefe(d) {
    if (!d || typeof d !== 'object' || !d.bahnen) throw new Error('Keine Pistenplan-Daten gefunden.');
    const o = { fassung: 1, titel: text(d.titel, 'Cobigolf Essen-Vogelheim'), unter: text(d.unter), notiz: text(d.notiz), bahnen: {} };
    for (const n of NRN) {
      const b = d.bahnen[n] || URSPRUNG.bahnen[n],
        l = (Array.isArray(b.laeufe) ? b.laeufe : []).filter((q) => q && typeof q === 'object').map((q) => pruefeLauf(q, n)),
        ids = new Set();
      for (const q of l) {
        if (ids.has(q.id)) q.id = neueId();
        ids.add(q.id);
      }
      o.bahnen[n] = {
        name: text(b.name),
        art: text(b.art),
        notiz: text(b.notiz),
        laeufe: l.length ? l : [pruefeLauf({ name: 'Lauf 1' }, n)],
      };
    }
    return o;
  }
  const klon = (o) => JSON.parse(JSON.stringify(o));
  const URTEXT = {};
  for (const n of NRN) for (const l of URSPRUNG.bahnen[n].laeufe) URTEXT[l.id] = JSON.stringify(pruefeLauf(l, n).p);

  /* ---------- Linie, Kurve, Tempo ---------- */
  function kurve(P) {
    // glatte Kurve durch alle Punkte zwischen zwei Banden: natuerlicher kubischer Spline
    const k = P.length;
    if (k === 2) return [[P[0], P[1]]];
    const h = [];
    for (let i = 0; i < k - 1; i++) h.push(Math.max(Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), 1e-3));
    const m = Array.from({ length: k }, () => [0, 0]);
    for (const c of [0, 1]) {
      const d = [],
        r = [];
      for (let i = 1; i < k - 1; i++) {
        let a = 2 * (h[i - 1] + h[i]),
          b = 6 * ((P[i + 1][c] - P[i][c]) / h[i] - (P[i][c] - P[i - 1][c]) / h[i - 1]);
        if (i > 1) {
          const w = h[i - 1] / d[i - 2];
          a -= w * h[i - 1];
          b -= w * r[i - 2];
        }
        d.push(a);
        r.push(b);
      }
      for (let i = k - 2; i >= 1; i--) m[i][c] = (r[i - 1] - (i < k - 2 ? h[i] * m[i + 1][c] : 0)) / d[i - 1];
    }
    const o = [];
    for (let i = 0; i < k - 1; i++) {
      const n = Math.min(80, Math.max(8, Math.ceil(h[i] / 0.2))),
        q = [];
      for (let j = 0; j <= n; j++) {
        const t = (h[i] * j) / n,
          a = h[i] - t,
          w = (c) =>
            (m[i][c] * a * a * a) / (6 * h[i]) +
            (m[i + 1][c] * t * t * t) / (6 * h[i]) +
            (P[i][c] / h[i] - (m[i][c] * h[i]) / 6) * a +
            (P[i + 1][c] / h[i] - (m[i + 1][c] * h[i]) / 6) * t;
        q.push([w(0), w(1)]);
      }
      q[0] = P[i];
      q[n] = P[i + 1];
      o.push(q);
    }
    return o;
  }
  function abschnitte(p) {
    // je Punktpaar ein Stueck Linie
    const o = [];
    let a = 0;
    for (let i = 1; i < p.length; i++)
      if (p[i][2] || i === p.length - 1) {
        o.push(...kurve(p.slice(a, i + 1)));
        a = i;
      }
    return o;
  }
  const zz = (v) => v.toFixed(2);
  function wege(p) {
    const A = abschnitte(p),
      M = (q) => 'M' + zz(q[0]) + ' ' + zz(q[1]),
      L = (q) => 'L' + zz(q[0]) + ' ' + zz(q[1]);
    let fest = '',
      strich = '',
      alles = '',
      vor = -1;
    const teile = A.map((q, i) => {
      const s = q.slice(1).map(L).join(''),
        h = p[i][3] ? 1 : 0;
      alles += (i ? '' : M(q[0])) + s;
      if (h) strich += (vor === 1 ? '' : M(q[0])) + s;
      else fest += (vor === 0 ? '' : M(q[0])) + s;
      vor = h;
      return M(q[0]) + s;
    });
    return { fest, strich, alles, teile, A };
  }
  function lauf2zeit(l) {
    // Punkte mit Zeit fuer den rollenden Ball
    const A = abschnitte(l.p),
      X = [l.p[0].slice(0, 2)],
      ecke = [],
      kn = [0];
    A.forEach((q, i) => {
      for (const r of q.slice(1)) X.push(r);
      kn.push(X.length - 1);
      if (i < A.length - 1 && l.p[i + 1][2]) ecke[X.length - 1] = true;
    });
    const s = [0];
    for (let i = 1; i < X.length; i++) s.push(s[i - 1] + Math.hypot(X[i][0] - X[i - 1][0], X[i][1] - X[i - 1][1]) / CM);
    const t = new Array(X.length).fill(0),
      z = l.p.map((q) => q[4]);
    let gemessen = z.every((v) => v !== null);
    for (let i = 1; i < z.length && gemessen; i++) if (z[i] <= z[i - 1]) gemessen = false;
    if (gemessen) {
      // Zeiten an den Punkten, dazwischen monotone Kurve
      const S = kn.map((i) => s[i]),
        n = S.length,
        d = [],
        m = [];
      for (let i = 0; i < n - 1; i++) d.push((z[i + 1] - z[i]) / Math.max(S[i + 1] - S[i], 1e-6));
      for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
      for (let i = 0; i < n - 1; i++)
        for (let j = kn[i]; j <= kn[i + 1]; j++) {
          const h = Math.max(S[i + 1] - S[i], 1e-6),
            u = Math.min(1, Math.max(0, (s[j] - S[i]) / h)),
            u2 = u * u,
            u3 = u2 * u;
          t[j] = z[i] * (2 * u3 - 3 * u2 + 1) + z[i + 1] * (3 * u2 - 2 * u3) + h * (m[i] * (u3 - 2 * u2 + u) + m[i + 1] * (u3 - u2));
        }
      const t0 = t[0];
      for (let i = 0; i < t.length; i++) t[i] -= t0;
    } else {
      // geschaetzt: gleichmaessig langsamer, an jeder Bande Verlust
      let v = 45;
      for (let i = X.length - 2; i >= 0; i--) {
        const d = s[i + 1] - s[i],
          w = Math.sqrt(v * v + 52 * d);
        t[i] = t[i + 1] - (2 * d) / (v + w);
        v = ecke[i] ? w / 0.8 : w;
      }
      const t0 = t[0];
      for (let i = 0; i < t.length; i++) t[i] -= t0;
    }
    for (let i = 1; i < t.length; i++) if (!(t[i] > t[i - 1])) t[i] = t[i - 1] + 1e-6;
    const f = l.dauer / t[t.length - 1];
    return { X, t: t.map((v) => v * f), kn };
  }

  /* ---------- Zustand ---------- */
  let D = pruefe(GELADEN);
  const Z = { nr: 0, art: 0, an: true, edit: false, punkt: -1, zoom: 1, mx: 0, my: 0, rollt: false, neu: null, handle: null };
  const verlauf = [],
    zukunft = [];
  let letzterSchluessel = '',
    letzteZeit = 0;
  let stand = { art: 'gleich', zeit: '' };
  const bahn = () => D.bahnen[Z.nr],
    lauf = () => bahn().laeufe[Z.art];
  function merke(schluessel, vorher) {
    // vor jeder Aenderung: alten Stand fuer Rueckgaengig ablegen
    const j = Date.now(),
      gleich = schluessel && schluessel === letzterSchluessel && j - letzteZeit < 4000 && !zukunft.length;
    letzterSchluessel = schluessel || '';
    letzteZeit = j;
    if (gleich) return;
    verlauf.push({ d: vorher || JSON.stringify(D), nr: Z.nr, art: Z.art });
    if (verlauf.length > 150) verlauf.shift();
    zukunft.length = 0;
  }
  function geaendert() {
    stand = { art: 'offen', zeit: '' };
    entwurfBald();
    zeigeStand();
    zeichneAngabenKnoepfe();
  }
  function springe(von, nach) {
    const v = von.pop();
    if (!v) return;
    nach.push({ d: JSON.stringify(D), nr: v.nr, art: v.art });
    letzterSchluessel = '';
    halt();
    Z.neu = null;
    D = JSON.parse(v.d);
    if (Z.nr !== v.nr) {
      Z.zoom = 1;
      setzeHash(v.nr);
    }
    Z.nr = v.nr;
    Z.art = v.art;
    Z.punkt = -1;
    geaendert();
    zeichne();
  }
  const zurueck = () => springe(verlauf, zukunft),
    vor = () => springe(zukunft, verlauf);

  /* ---------- Entwurf im Browser ---------- */
  const FACH = 'cobigolf-vogelheim:';
  const faecher = new Set([text(GELADEN.rev, 'r0')]);
  const speicher = (() => {
    try {
      const s = window.localStorage;
      s.setItem(FACH + 'probe', '1');
      s.removeItem(FACH + 'probe');
      return s;
    } catch (e) {
      return null;
    }
  })();
  let entwurfOk = !!speicher,
    uhrE = 0;
  function entwurfBald() {
    clearTimeout(uhrE);
    uhrE = setTimeout(entwurf, 400);
  }
  function entwurf() {
    clearTimeout(uhrE);
    uhrE = 0;
    if (!speicher) return;
    const s = JSON.stringify({ zeit: Date.now(), gesichert: stand.art !== 'offen', d: D });
    const lege = () => {
      for (const f of faecher) speicher.setItem(FACH + f, s);
    };
    try {
      try {
        lege();
      } catch (e) {
        raeume(0);
        lege();
      }
      entwurfOk = true;
    } catch (e) {
      entwurfOk = false;
    }
    zeigeStand();
  }
  function raeume(n) {
    // alte Entwuerfe anderer Dateifassungen entfernen
    const a = [];
    for (let i = 0; i < speicher.length; i++) {
      const k = speicher.key(i);
      if (k && k.startsWith(FACH) && !faecher.has(k.slice(FACH.length))) {
        let z = 0;
        try {
          z = JSON.parse(speicher.getItem(k)).zeit || 0;
        } catch (e) {
          z = 0;
        }
        a.push([z, k]);
      }
    }
    a.sort((x, y) => y[0] - x[0])
      .slice(n)
      .forEach((x) => speicher.removeItem(x[1]));
  }
  function alterEntwurf() {
    // am Server: ein nie gespeicherter Entwurf zu einer aelteren Fassung
    if (!SERVER) return;
    let best = null;
    for (let i = 0; i < speicher.length; i++) {
      const k = speicher.key(i);
      if (!k || !k.startsWith(FACH) || faecher.has(k.slice(FACH.length))) continue;
      try {
        const e = JSON.parse(speicher.getItem(k));
        if (e && !e.gesichert && !(e.gezeigt >= 3) && (!best || e.zeit > best.e.zeit)) best = { k, e };
      } catch (x) {
        /* unbrauchbar */
      }
    }
    if (!best) return;
    let d;
    try {
      d = pruefe(best.e.d);
    } catch (x) {
      return;
    }
    const weg = () => {
      try {
        speicher.removeItem(best.k);
      } catch (x) {
        /* egal */
      }
    };
    if (JSON.stringify(d) === JSON.stringify(D)) {
      weg();
      return;
    }
    try {
      speicher.setItem(best.k, JSON.stringify(Object.assign({}, best.e, { gezeigt: (best.e.gezeigt || 0) + 1 })));
    } catch (x) {
      /* egal */
    } // hoechstens dreimal erinnern
    setTimeout(
      () =>
        melde(
          'Es gibt noch einen Entwurf vom ' + tagzeit(new Date(best.e.zeit)) + ' Uhr, der nie gespeichert wurde.',
          'Entwurf öffnen',
          () => {
            halt();
            merke('');
            D = d;
            Z.art = 0;
            Z.punkt = -1;
            Z.neu = null;
            geaendert();
            entwurf();
            weg();
            zeichne();
          },
        ),
      0,
    );
  }
  function ladeEntwurf() {
    if (!speicher || !angemeldet) return;
    try {
      raeume(4);
      const s = speicher.getItem(FACH + text(GELADEN.rev, 'r0'));
      if (!s) {
        alterEntwurf();
        return;
      }
      const e = JSON.parse(s),
        d = pruefe(e.d);
      if (JSON.stringify(d) === JSON.stringify(D)) {
        alterEntwurf();
        return;
      }
      D = d;
      stand = { art: 'offen', zeit: '' };
      const t = tagzeit(new Date(e.zeit));
      const laden = JSON.stringify(pruefe(GELADEN));
      setTimeout(
        () =>
          melde('Deine letzten Änderungen vom ' + t + ' Uhr sind wieder da.', 'Verwerfen', () => {
            merke('');
            D = JSON.parse(laden);
            Z.art = 0;
            Z.punkt = -1;
            geaendert();
            stand = { art: 'gleich', zeit: '' };
            entwurf();
            zeichne();
          }),
        0,
      );
    } catch (e) {
      /* kein brauchbarer Entwurf */
    }
  }
  const uhrzeit = (d) => d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }),
    tagzeit = (d) => d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }) + ', ' + uhrzeit(d);

  /* ---------- Datei speichern ---------- */
  const sicher = (s) =>
    s
      .replace(/</g, '\\u003c')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
  const attr = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function datei(d, rev) {
    const roh = (id) => document.getElementById(id).textContent,
      js = (id, inhalt) => '<script type="application/json" id="' + id + '">' + inhalt + '<\/script>\n';
    return (
      '<!DOCTYPE html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' +
      attr(d.titel || 'Pistenplan') +
      '</title>\n<style id="stil">' +
      roh('stil') +
      '</style>\n</head>\n<body>\n<div id="app"></div>\n<noscript>' +
      STAMM.ohneSkript +
      '</noscript>\n' +
      js('daten', '\n' + sicher(JSON.stringify(Object.assign({ rev }, d))) + '\n') +
      js('ursprung', roh('ursprung')) +
      js('stamm', roh('stamm')) +
      '<script id="programm">' +
      roh('programm') +
      '<\/script>\n</body>\n</html>\n'
    );
  }
  function grundname() {
    let n = '';
    try {
      n = decodeURIComponent(location.pathname.split('/').pop() || '');
    } catch (e) {
      n = '';
    }
    n = /\.html?$/i.test(n) ? n.replace(/\.html?$/i, '') : STANDARDNAME;
    return n.replace(/ ?\(\d+\)$/, '').replace(/_\d{4}-\d\d-\d\d_\d{4}$/, '') || STANDARDNAME;
  }
  function fertigGespeichert(rev, art) {
    faecher.add(rev);
    stand = { art, zeit: uhrzeit(new Date()) };
    entwurf();
    zeigeStand();
  }
  function dateiname() {
    const j = new Date(),
      p = (v) => String(v).padStart(2, '0');
    return (
      grundname() +
      '_' +
      j.getFullYear() +
      '-' +
      p(j.getMonth() + 1) +
      '-' +
      p(j.getDate()) +
      '_' +
      p(j.getHours()) +
      p(j.getMinutes()) +
      '.html'
    );
  }
  function lade(inhalt, name) {
    const u = URL.createObjectURL(new Blob([inhalt], { type: 'text/html' })),
      a = document.createElement('a');
    a.href = u;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  async function speichern(unter) {
    if (SERVER) return serverSpeichern();
    schliesseMenue();
    beendeZeichnen(true);
    const rev = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (window.showSaveFilePicker && !imRahmen) {
      let h = unter ? null : Z.handle;
      try {
        if (!h)
          h = await window.showSaveFilePicker({
            suggestedName: grundname() + '.html',
            types: [{ description: 'HTML-Datei', accept: { 'text/html': ['.html'] } }],
          });
        const d = klon(D),
          s = datei(d, rev),
          w = await h.createWritable();
        await w.write(new Blob([s], { type: 'text/html' }));
        await w.close();
        const f = await h.getFile();
        if (f.size !== new Blob([s]).size) throw new Error('unvollständig');
        Z.handle = h;
        const gleich = JSON.stringify(d) === JSON.stringify(D);
        fertigGespeichert(rev, 'datei');
        if (!gleich) geaendert();
        melde('Gespeichert in „' + f.name + '“.');
        return true;
      } catch (e) {
        if (e && e.name === 'AbortError') return false;
        Z.handle = null; // sonst als neue Datei anbieten
      }
    }
    try {
      const n = dateiname();
      lade(datei(D, rev), n);
      if (imRahmen) {
        melde('Diese Vorschau darf oft keine Dateien speichern. Lade die HTML-Datei herunter und öffne sie im Browser.');
        return false;
      }
      fertigGespeichert(rev, 'download');
      melde('Neue Datei „' + n + '“ liegt bei deinen Downloads. Öffne ab jetzt diese Datei.');
      return true;
    } catch (e) {
      melde('Speichern hat nicht geklappt. Dein Entwurf bleibt in diesem Browser.');
      return false;
    }
  }
  /* ---------- Pistenplan-Server ---------- */
  async function frage(art, weg, inhalt) {
    const a = await fetch(weg, {
      method: art,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-Pistenplan': '1' },
      body: inhalt === undefined ? undefined : JSON.stringify(inhalt),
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
  function fenster(titel, inhalt, knoepfe) {
    // Dialog; liefert die Funktion zum Schliessen
    const vorher = document.activeElement,
      f = vorher && vorher.getAttribute ? vorher.getAttribute('data-f') : null,
      d = el(
        'dialog',
        { class: 'fenster', 'aria-labelledby': 'ftitel' },
        el('h2', { id: 'ftitel' }, titel),
        inhalt,
        knoepfe ? el('div', { class: 'reihe' }, knoepfe) : null,
      );
    const zu = () => {
      if (d.open) d.close();
      d.remove();
      const z = f && [...document.querySelectorAll('[data-f]')].find((q) => q.getAttribute('data-f') === f);
      if (z) z.focus({ preventScroll: true });
    };
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      zu();
    });
    document.body.append(d);
    d.showModal();
    return zu;
  }
  function anmelden(danach, grund) {
    if (document.querySelector('.fenster')) return;
    if (SERVER.sperre) {
      const warum =
        SERVER.sperre === 'kurz'
          ? 'Das eingerichtete Passwort ist zu kurz, es braucht mindestens 8 Zeichen.'
          : 'Auf dem Server ist noch kein Passwort eingerichtet.';
      let zu = null;
      zu = fenster(
        'Bearbeiten ist noch gesperrt',
        [
          el('p', {}, warum),
          el(
            'ol',
            { class: 'schritte' },
            el('li', {}, 'Trag in der Datei .env bei PISTENPLAN_PASSWORT ein Passwort zwischen die Anführungszeichen ein.'),
            el('li', {}, 'Starte im selben Ordner: docker compose up -d'),
            el('li', {}, 'Lade diese Seite neu.'),
          ),
        ],
        [el('button', { type: 'button', class: 'kn blau', onclick: () => zu() }, 'Schließen')],
      );
      return;
    }
    const eingabe = el('input', {
        type: 'password',
        id: 'pw',
        name: 'password',
        autocomplete: 'current-password',
        required: true,
        maxlength: 1024,
      }),
      fehler = el('p', { class: 'fehler', role: 'alert' }),
      los = el('button', { type: 'submit', class: 'kn blau' }, 'Anmelden');
    let zu = null,
      laeuft = false;
    const form = el(
      'form',
      {
        class: 'anmelden',
        onsubmit: async (e) => {
          e.preventDefault();
          if (laeuft || !eingabe.value) return;
          laeuft = true;
          los.disabled = true;
          fehler.textContent = '';
          try {
            const a = await frage('POST', 'api/anmelden', { passwort: eingabe.value });
            if (a.code === 200) {
              angemeldet = true;
              zu();
              await frisch(a.o.rev);
              danach();
              return;
            }
            const w = a.o.warten
              ? ' Der nächste Versuch geht in ' + (a.o.warten < 60 ? a.o.warten + ' Sekunden.' : Math.ceil(a.o.warten / 60) + ' Minuten.')
              : '';
            fehler.textContent =
              (a.o.fehler || 'Anmelden hat nicht geklappt.') + (a.code === 401 ? ' Achte auf Groß- und Kleinschreibung.' : '') + w;
            eingabe.select();
            eingabe.focus();
          } catch (x) {
            fehler.textContent = KEINNETZ;
          } finally {
            laeuft = false;
            los.disabled = false;
          }
        },
      },
      grund ? el('p', {}, grund) : null,
      el('input', {
        type: 'text',
        name: 'username',
        autocomplete: 'username',
        value: 'pistenplan',
        class: 'weg',
        tabindex: '-1',
        'aria-hidden': 'true',
        readonly: true,
      }),
      el('div', { class: 'feld' }, el('label', { for: 'pw' }, 'Passwort'), eingabe),
      el(
        'label',
        { class: 'haken', for: 'pwzeig' },
        el('input', {
          type: 'checkbox',
          id: 'pwzeig',
          onchange: (e) => {
            eingabe.type = e.target.checked ? 'text' : 'password';
          },
        }),
        el('span', {}, 'Passwort anzeigen'),
      ),
      fehler,
      el('div', { class: 'reihe' }, los, el('button', { type: 'button', class: 'kn', onclick: () => zu() }, 'Abbrechen')),
    );
    zu = fenster('Zum Bearbeiten anmelden', form);
    eingabe.focus();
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
  async function abmelden() {
    schliesseMenue();
    try {
      await frage('POST', 'api/abmelden', {});
    } catch (e) {
      melde(KEINNETZ + ' Du bist noch angemeldet.');
      return;
    }
    if (uhrE) entwurf();
    location.replace('./');
  }
  let speichert = false;
  async function serverSpeichern() {
    schliesseMenue();
    beendeZeichnen(true);
    if (speichert) return false;
    if (!angemeldet) {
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
        melde('Gespeichert. Alle sehen jetzt diese Fassung.');
        return true;
      }
      if (a.code === 401) {
        angemeldet = false;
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
  function konflikt(o) {
    if (document.querySelector('.fenster')) return;
    const wann = o.gespeichert ? 'Am ' + tagzeit(new Date(o.gespeichert)) + ' Uhr' : 'Inzwischen';
    let zu = null;
    zu = fenster('Es gibt eine neuere Fassung', el('p', {}, wann + ' wurde an anderer Stelle gespeichert. Welche Fassung soll gelten?'), [
      el(
        'button',
        {
          type: 'button',
          class: 'kn blau',
          onclick: () => {
            basis = o.rev;
            zu();
            serverSpeichern();
          },
        },
        'Meine Fassung speichern',
      ),
      el(
        'button',
        {
          type: 'button',
          class: 'kn',
          onclick: async () => {
            zu();
            try {
              const a = await frage('GET', 'api/plan');
              if (a.code !== 200) throw new Error();
              const alt = JSON.stringify(D);
              setzeServerstand(a.o);
              merke('', alt);
              zeichne();
              melde('Die neuere Fassung ist geladen.', 'Doch meine', () => {
                zurueck();
              });
            } catch (e) {
              melde(KEINNETZ + ' Es wurde nichts geändert.');
            }
          },
        },
        'Neuere Fassung laden',
      ),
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
        .replace(re, (m, x, y) => x + '\n' + sicher(JSON.stringify(Object.assign({ rev: neu }, D))) + '\n' + y)
        .replace(/<title>[\s\S]*?<\/title>/, () => '<title>' + attr(D.titel || 'Pistenplan') + '</title>');
      lade(h, dateiname());
      melde('Die HTML-Datei liegt bei deinen Downloads. Änderungen darin landen nicht auf dem Server.');
    } catch (e) {
      melde('Herunterladen hat nicht geklappt.');
    }
  }
  function uebernimm(f) {
    if (!f) return;
    f.text()
      .then((s) => {
        let d;
        const t = s.trim();
        if (t.startsWith('{')) d = JSON.parse(t);
        else {
          const x = new DOMParser().parseFromString(s, 'text/html').getElementById('daten');
          if (!x) throw new Error('Keine Pistenplan-Daten gefunden.');
          d = JSON.parse(x.textContent);
        }
        const neu = pruefe(d);
        halt();
        merke('');
        D = neu;
        Z.art = 0;
        Z.punkt = -1;
        Z.neu = null;
        geaendert();
        zeichne();
        melde('Daten aus „' + f.name + '“ übernommen.', 'Rückgängig', zurueck);
      })
      .catch(() => melde('In „' + f.name + '“ stecken keine lesbaren Pistenplan-Daten. Es wurde nichts geändert.'));
  }

  /* ---------- Bausteine ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  function fuelle(e, a, kinder) {
    for (const k in a) {
      const v = a[k];
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'value') e.value = v;
      else if (k === 'checked') e.checked = !!v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...kinder.flat(Infinity).filter((q) => q !== null && q !== undefined && q !== false));
    return e;
  }
  const tausche = (e, ...k) =>
    e.replaceChildren(...k.flat(Infinity).filter((q) => q !== null && q !== undefined && q !== false && q !== ''));
  const el = (t, a, ...k) => fuelle(document.createElement(t), a || {}, k);
  const sv = (t, a, ...k) => fuelle(document.createElementNS(NS, t), a || {}, k);
  const bild = {};
  for (const k in STAMM.bilder) {
    const b = STAMM.bilder[k];
    bild[k] = b.startsWith('data:') ? b : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(b);
  }
  const PFEIL = {
    l: 'M15 5L8 12L15 19',
    r: 'M9 5L16 12L9 19',
    plus: 'M12 5V19M5 12H19',
    minus: 'M5 12H19',
    undo: 'M9 14L4 9L9 4M4 9H14A6 6 0 0 1 14 21H11',
    redo: 'M15 14L20 9L15 4M20 9H10A6 6 0 0 0 10 21H13',
  };
  const zeichen = (k) =>
    sv(
      'svg',
      {
        viewBox: '0 0 24 24',
        width: 24,
        height: 24,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 2.6,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
      },
      sv('path', { d: PFEIL[k] }),
    );
  const knopf = (f, inhalt, tun, a) =>
    el('button', Object.assign({ type: 'button', class: 'kn', 'data-f': f, onclick: tun }, a || {}), inhalt);
  let feldNr = 0;
  function feld(name, schluessel, wert, setze, a) {
    const id = 'f' + ++feldNr,
      o = Object.assign({ id, value: wert, 'data-f': schluessel, autocomplete: 'off' }, a || {}),
      lang = o.zeilen;
    delete o.zeilen;
    const hilfe = o.hilfe,
      nach = o.nach;
    delete o.hilfe;
    delete o.nach;
    const e = el(lang ? 'textarea' : 'input', Object.assign(lang ? { rows: lang } : { type: 'text' }, o));
    e.addEventListener('input', () => {
      const vorher = JSON.stringify(D);
      if (setze(e.value) === false || JSON.stringify(D) === vorher) return;
      merke(schluessel, vorher);
      geaendert();
      nebenbei();
    });
    if (nach)
      e.addEventListener('change', () => {
        e.value = nach();
      });
    return el('div', { class: 'feld' }, el('label', { for: id }, name), e, hilfe ? el('p', { class: 'hilfe' }, hilfe) : null);
  }
  function mitFokus(tun) {
    // Fokus nach dem Neuzeichnen wieder auf dasselbe Bedienelement
    const a = document.activeElement,
      k = a && a.getAttribute ? a.getAttribute('data-f') : null;
    tun();
    if (k && !document.contains(a)) {
      const n = [...document.querySelectorAll('[data-f]')].find((q) => q.getAttribute('data-f') === k);
      if (n && !n.disabled) n.focus({ preventScroll: true });
    }
  }

  /* ---------- Grundgeruest ---------- */
  const app = document.getElementById('app');
  const kopf = el('header', { class: 'kopf' }),
    hinweisbox = el('div', { class: 'vorschau' }),
    karteBox = el('section', { class: 'karte', 'aria-label': 'Lageplan' }),
    inhalt = el('main', { class: 'inhalt' }),
    meldung = el('div', { class: 'meldung', role: 'status', 'aria-live': 'polite' }),
    fuss = el('footer', { class: 'fuss' });
  const wahlDatei = el('input', {
    type: 'file',
    accept: '.html,.htm,.json',
    class: 'weg',
    tabindex: '-1',
    'aria-hidden': 'true',
    onchange: () => {
      const f = wahlDatei.files[0];
      wahlDatei.value = '';
      uebernimm(f);
    },
  });
  app.append(kopf, hinweisbox, el('div', { class: 'seite' }, karteBox, inhalt), fuss, meldung, wahlDatei);
  if (imRahmen)
    hinweisbox.append(
      'Das ist die Vorschau. Zum Bearbeiten und Speichern lade die HTML-Datei herunter und öffne sie in Chrome, Edge, Firefox oder Safari.',
    );
  else hinweisbox.remove();
  fuss.append(...STAMM.quellen.map((q) => el('p', {}, q)));

  let uhrM = 0;
  function melde(t, knopftext, tun) {
    clearTimeout(uhrM);
    tausche(
      meldung,
      el('span', {}, t),
      ...(knopftext
        ? [
            el(
              'button',
              {
                type: 'button',
                onclick: () => {
                  meldung.classList.remove('da');
                  tun();
                },
              },
              knopftext,
            ),
          ]
        : []),
    );
    meldung.classList.add('da');
    uhrM = setTimeout(() => meldung.classList.remove('da'), knopftext ? 12000 : 7000);
  }
  const standText = el('span', { class: 'stand', role: 'status' });
  function zeigeStand() {
    const s = stand.art;
    standText.textContent =
      s === 'offen'
        ? entwurfOk
          ? 'Geändert, Entwurf in diesem Browser'
          : 'Geändert, noch nicht gespeichert'
        : s === 'datei'
          ? 'Gespeichert um ' + stand.zeit
          : s === 'download'
            ? 'Heruntergeladen um ' + stand.zeit
            : 'Keine Änderungen';
    kopf.querySelectorAll('[data-f="sichern"]').forEach((k) => k.classList.toggle('dran', s === 'offen'));
    const u = kopf.querySelector('[data-f="undo"]'),
      r = kopf.querySelector('[data-f="redo"]');
    if (u) u.disabled = !verlauf.length;
    if (r) r.disabled = !zukunft.length;
  }
  const bearbeite = (an) => {
    beendeZeichnen(true);
    Z.edit = an;
    Z.punkt = -1;
    halt();
    zeichne();
  };
  let menueOffen = false;
  function schliesseMenue() {
    if (menueOffen) {
      menueOffen = false;
      zeichneKopf();
    }
  }
  function zeichneKopf() {
    const E = Z.edit;
    tausche(
      kopf,
      el('div', { class: 'titel' }, el('h1', {}, D.titel || 'Pistenplan'), D.unter ? el('p', {}, D.unter) : null),
      el(
        'div',
        { class: 'leiste' },
        el(
          'button',
          {
            type: 'button',
            class: 'sw',
            role: 'switch',
            'aria-checked': String(Z.an),
            'data-f': 'spuren',
            onclick: () => {
              Z.an = !Z.an;
              if (!Z.an) halt();
              zeichne();
            },
          },
          el('span', {}, 'Spielspuren'),
          el('span', { class: 'sp', 'aria-hidden': 'true' }),
        ),
        NURANSICHT
          ? null
          : el(
              'button',
              {
                type: 'button',
                class: 'sw',
                role: 'switch',
                'aria-checked': String(E),
                'data-f': 'edit',
                onclick: () => {
                  if (!E && !angemeldet) {
                    anmelden(() => bearbeite(true));
                    return;
                  }
                  bearbeite(!E);
                },
              },
              el('span', {}, 'Bearbeiten'),
              el('span', { class: 'sp', 'aria-hidden': 'true' }),
            ),
        E ? knopf('undo', zeichen('undo'), zurueck, { class: 'kn hell', 'aria-label': 'Rückgängig', title: 'Rückgängig (Strg+Z)' }) : null,
        E ? knopf('redo', zeichen('redo'), vor, { class: 'kn hell', 'aria-label': 'Wiederholen', title: 'Wiederholen (Strg+Y)' }) : null,
        !angemeldet ? null : knopf('sichern', 'Speichern', () => speichern(false), { class: 'kn gelb', title: 'Speichern (Strg+S)' }),
        !angemeldet
          ? null
          : el(
              'div',
              { class: 'menue' },
              knopf(
                'menue',
                SERVER ? 'Mehr' : 'Datei',
                () => {
                  menueOffen = !menueOffen;
                  mitFokus(zeichneKopf);
                },
                { class: 'kn hell', 'aria-expanded': String(menueOffen) },
              ),
              menueOffen
                ? el(
                    'div',
                    { class: 'liste' },
                    SERVER
                      ? knopf('m1', 'Als HTML-Datei herunterladen', alsDatei, { class: 'mp' })
                      : knopf('m1', 'Speichern unter …', () => speichern(true), { class: 'mp' }),
                    knopf(
                      'm2',
                      'Daten aus anderer Datei übernehmen …',
                      () => {
                        schliesseMenue();
                        wahlDatei.click();
                      },
                      { class: 'mp' },
                    ),
                    knopf(
                      'm3',
                      'Alles auf den Ausgangsstand zurücksetzen',
                      () => {
                        schliesseMenue();
                        halt();
                        merke('');
                        D = pruefe(URSPRUNG);
                        Z.art = 0;
                        Z.punkt = -1;
                        Z.neu = null;
                        geaendert();
                        zeichne();
                        melde('Alles steht wieder auf dem Ausgangsstand.', 'Rückgängig', zurueck);
                      },
                      { class: 'mp' },
                    ),
                    SERVER ? knopf('m4', 'Abmelden', abmelden, { class: 'mp' }) : null,
                  )
                : null,
            ),
        angemeldet ? standText : null,
      ),
    );
    zeigeStand();
  }

  /* ---------- Karte ---------- */
  const K = STAMM.karte,
    karteUeber = sv('svg', { viewBox: '0 0 1325 2245', class: 'ueber', 'aria-label': 'Bahnen auf der Karte', role: 'group' });
  karteBox.append(
    el(
      'div',
      { class: 'blatt' },
      el('img', {
        src: bild.karte,
        alt: 'Lageplan der Cobigolfanlage Essen-Vogelheim von oben',
        width: 1325,
        height: 2245,
        draggable: 'false',
      }),
      karteUeber,
    ),
  );
  const PX = 1325 / 350.57;
  function zeichneKarte() {
    const spuren = [],
      g = [];
    for (const n of NRN) {
      const b = D.bahnen[n],
        s = STAMM.bahnen[n],
        l = b.laeufe.find((q) => q.zeigen);
      if (Z.an && l) {
        const w = wege(l.p);
        spuren.push(
          sv(
            'g',
            { transform: `scale(${PX}) translate(${s.pose[0]} ${s.pose[1]}) rotate(${s.pose[2]})` },
            sv('path', { d: w.alles, stroke: '#FFFFFF', 'stroke-width': 1.7 }),
            sv('path', { d: w.fest, stroke: l.farbe, 'stroke-width': 0.85 }),
            sv('path', { d: w.strich, stroke: l.farbe, 'stroke-width': 0.85, 'stroke-dasharray': '1.8 1.6' }),
          ),
        );
      }
      const x = s.feld,
        tun = () => gehe(n),
        S = K.schilder[n],
        N = K.namen[n];
      g.push(
        sv(
          'g',
          {
            class: 'kb' + (n === Z.nr ? ' da' : ''),
            role: 'button',
            tabindex: 0,
            'data-f': 'k' + n,
            'aria-label': 'Bahn ' + n + ', ' + b.name + ', groß ansehen',
            'aria-pressed': String(n === Z.nr),
            onclick: tun,
            onkeydown: (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                tun();
              }
            },
          },
          sv('rect', {
            x: -x[2] / 2,
            y: -x[3] / 2,
            width: x[2],
            height: x[3],
            rx: 6,
            transform: `translate(${x[0]} ${x[1]}) rotate(${x[4]})`,
            class: 'feldr',
          }),
          sv('rect', { x: S[0] - 3, y: S[1] - 3, width: 58, height: 58, fill: '#FFFFFF' }),
          sv('rect', { x: S[0], y: S[1], width: 52, height: 52, fill: '#1D4FA3' }),
          sv('text', { x: S[0] + 26, y: S[1] + 41, class: 'kz' }, String(n)),
          sv(
            'text',
            Object.assign(
              { class: 'kn2' },
              N[2] ? { transform: `translate(${N[0]} ${N[1]}) rotate(-90)`, y: 10, 'text-anchor': 'middle' } : { x: N[0], y: N[1] + 26 },
            ),
            b.name,
          ),
        ),
      );
    }
    const fest = K.texte.map((t) =>
      sv(
        'text',
        {
          class: 'kn2',
          transform: `translate(${t[0]} ${t[1]}) rotate(${t[2]})`,
          y: t[3] * 0.35,
          'text-anchor': 'middle',
          style: `font-size:${t[3]}px;fill:${t[4]}`,
        },
        t[5],
      ),
    );
    const nord = sv(
      'g',
      { transform: 'translate(222 1570)', 'aria-hidden': 'true' },
      sv(
        'g',
        { transform: 'translate(140 66) rotate(21.5)' },
        sv('path', { d: 'M0 -58L20 40L0 28Z', fill: '#161D22' }),
        sv('path', { d: 'M0 -58L-20 40L0 28Z', fill: '#FFFFFF', stroke: '#161D22', 'stroke-width': 2 }),
      ),
      sv('path', { d: 'M31.4 190H248.6', stroke: '#161D22', 'stroke-width': 12 }),
      sv('path', { d: 'M75 190H118.3M161.7 190H205.2', stroke: '#FFFFFF', 'stroke-width': 7 }),
    );
    mitFokus(() =>
      karteUeber.replaceChildren(
        sv('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'pointer-events': 'none' }, spuren),
        nord,
        ...fest,
        ...g,
      ),
    );
  }

  /* ---------- Uebersicht ---------- */
  function skizze(n) {
    // kleine Zeichnung mit allen eingeblendeten Laeufen
    const s = STAMM.bahnen[n],
      v = s.vb,
      f = v[2] / 77.44,
      g = [];
    if (Z.an)
      D.bahnen[n].laeufe
        .filter((l) => l.zeigen)
        .map((l, i) => [l, i])
        .reverse()
        .forEach(([l, i]) => {
          const w = wege(l.p),
            b = (i ? 0.55 : 0.95) * Math.sqrt(f);
          g.push(
            sv('path', { d: w.alles, stroke: '#FFFFFF', 'stroke-width': b * 1.9 }),
            sv('path', { d: w.fest, stroke: l.farbe, 'stroke-width': b }),
            sv('path', { d: w.strich, stroke: l.farbe, 'stroke-width': b, 'stroke-dasharray': '1.8 1.7' }),
          );
        });
    return sv(
      'svg',
      { viewBox: v.join(' '), class: 'skizze', 'aria-hidden': 'true', style: `aspect-ratio:${v[2]}/${v[3]}` },
      sv('image', { href: bild['b' + n], x: v[0], y: v[1], width: v[2], height: v[3], preserveAspectRatio: 'none' }),
      sv('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g),
    );
  }
  function zeichneUebersicht() {
    const karten = el(
      'div',
      { class: 'karten' },
      NRN.map((n) =>
        el(
          'a',
          {
            href: '#bahn-' + n,
            class: 'eine' + (n === 5 ? ' breit' : ''),
            'data-f': 'u' + n,
            onclick: (e) => {
              if (e.ctrlKey || e.metaKey || e.shiftKey) return;
              e.preventDefault();
              gehe(n);
            },
          },
          el(
            'span',
            { class: 'kz1' },
            el('span', { class: 'nrs' }, String(n)),
            el('span', { class: 'kt' }, el('strong', {}, D.bahnen[n].name), el('span', {}, D.bahnen[n].art)),
          ),
          skizze(n),
        ),
      ),
    );
    tausche(
      inhalt,
      ...(Z.edit
        ? [
            el(
              'section',
              { class: 'form' },
              el('h2', {}, 'Angaben zur Anlage'),
              feld('Titel', 'a.titel', D.titel, (v) => {
                D.titel = v;
              }),
              feld('Untertitel', 'a.unter', D.unter, (v) => {
                D.unter = v;
              }),
              feld(
                'Notizen zur Anlage',
                'a.notiz',
                D.notiz,
                (v) => {
                  D.notiz = v;
                },
                { zeilen: 4 },
              ),
              el('p', { class: 'hilfe' }, 'Läufe, Bälle und Texte einer Bahn änderst du, indem du die Bahn öffnest.'),
            ),
          ]
        : D.notiz
          ? [el('p', { class: 'notiz' }, D.notiz)]
          : []),
      karten,
    );
  }

  /* ---------- Bahn: Kopf, Auswahl, Angaben ---------- */
  const bk = el('div', { class: 'bk' }),
    buehne = sv('svg', { class: 'buehne', tabindex: 0, 'data-f': 'buehne' }),
    werk = el('div', { class: 'werk' }),
    wahl = el('div', { class: 'wahl' }),
    quelle = el('p', { class: 'quelle' }),
    angaben = el('div', { class: 'angaben' });
  const bahnseite = el('div', { class: 'bahnseite' }, bk, el('div', { class: 'rahmen' }, buehne), werk, wahl, quelle, angaben);
  function zeichneBahnkopf() {
    const n = Z.nr,
      b = bahn();
    tausche(
      bk,
      el('span', { class: 'nrg' }, String(n)),
      el('div', { class: 'bt' }, el('h2', {}, b.name), el('p', {}, b.art)),
      el(
        'div',
        { class: 'nav' },
        knopf('davor', zeichen('l'), () => gehe(n > 1 ? n - 1 : 18), { 'aria-label': 'Bahn davor' }),
        knopf('danach', zeichen('r'), () => gehe(n < 18 ? n + 1 : 1), { 'aria-label': 'Nächste Bahn' }),
        knopf('alle', 'Alle Bahnen', () => gehe(0)),
      ),
    );
  }
  function zeichneWahl() {
    const b = bahn(),
      l = lauf(),
      gesperrt = !!Z.neu;
    tausche(
      wahl,
      knopf('rolle', Z.rollt ? 'Anhalten' : 'Ball rollen', rolle, { class: 'kn blau', disabled: gesperrt }),
      ...b.laeufe.map((q, i) =>
        knopf(
          'l' + i,
          [el('span', { class: 'farbe', style: 'background:' + q.farbe }), el('span', {}, q.name || 'Ohne Namen')],
          () => {
            halt();
            Z.art = i;
            Z.punkt = -1;
            Z.an = true;
            zeichne();
          },
          { class: 'kn lauf', 'aria-pressed': String(i === Z.art), disabled: gesperrt },
        ),
      ),
      Z.edit ? knopf('neuerlauf', [zeichen('plus'), el('span', {}, 'Neuer Lauf')], neuerLauf, { class: 'kn', disabled: gesperrt }) : '',
    );
    const anders = URTEXT[l.id] !== undefined && URTEXT[l.id] !== JSON.stringify(l.p);
    quelle.textContent = [l.quelle, anders ? 'Linie von Hand angepasst.' : ''].filter(Boolean).join(' ');
  }
  function ablBild(l, tun) {
    // Abschlagkreis mit Ablegepunkten
    const gross = STAMM.bahnen[Z.nr].ring,
      e = sv(
        'svg',
        { viewBox: '-50 -50 100 100', class: 'ablage' + (tun ? ' tippen' : ''), fill: 'none', stroke: '#161D22' },
        sv('circle', { r: 48, fill: 'transparent', stroke: 'none' }),
        sv('circle', { r: 24, 'stroke-width': 4 }),
        gross ? sv('circle', { r: 34, 'stroke-width': 4 }) : null,
        l.abl.map((q) => sv('circle', { cx: q[0] * 24, cy: -q[1] * 24, r: 7.5, fill: '#161D22', stroke: 'none' })),
      );
    if (tun)
      e.addEventListener('click', (ev) => {
        const r = e.getBoundingClientRect(),
          x = (((ev.clientX - r.left) / r.width) * 100 - 50) / 24,
          y = -(((ev.clientY - r.top) / r.height) * 100 - 50) / 24;
        tun(x, y);
      });
    return e;
  }
  function zeichneAngaben() {
    const b = bahn(),
      l = lauf(),
      schraeg = el('img', { class: 'schraeg', src: bild['i' + Z.nr], alt: 'Bahn ' + Z.nr + ' schräg von der Seite', draggable: 'false' });
    if (!Z.edit) {
      const zeile = (k, v, zusatz) => (v || zusatz ? [el('dt', {}, k), el('dd', {}, el('span', {}, v), zusatz || null)] : []);
      tausche(
        angaben,
        schraeg,
        el(
          'div',
          { class: 'lies' },
          l.text ? el('p', { class: 'gross' }, l.text) : null,
          el(
            'dl',
            {},
            zeile('Ablegen', l.ablegen, l.abl.length ? ablBild(l) : null),
            zeile('Richtung', l.richtung),
            zeile('Bälle', l.baelle),
            l.mehr.map((q) => zeile(q.k || 'Angabe', q.v)),
          ),
          b.notiz ? el('div', { class: 'notiz' }, el('h3', {}, 'Notizen'), el('p', {}, b.notiz)) : null,
        ),
      );
      return;
    }
    const p = 'b' + Z.nr + '.' + l.id + '.',
      aend = (tun) => {
        merke('');
        tun();
        geaendert();
        zeichne();
      };
    const abl = el(
      'div',
      { class: 'ablwahl' },
      ablBild(l, (x, y) =>
        aend(() => {
          const i = l.abl.findIndex((q) => Math.hypot(q[0] - x, q[1] - y) < 0.42);
          if (i >= 0) {
            l.abl.splice(i, 1);
            return;
          }
          const r = Math.hypot(x, y),
            m = STAMM.bahnen[Z.nr].ring ? 1.42 : 1;
          let f = r > m ? m / r : 1;
          let q = [rund(x * f), rund(y * f)];
          for (const w of [
            [0, 0],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
            [0.5, 0],
            [-0.5, 0],
            ...(m > 1
              ? [
                  [m, 0],
                  [-m, 0],
                  [0, m],
                  [0, -m],
                ]
              : []),
          ])
            if (Math.hypot(w[0] - q[0], w[1] - q[1]) < 0.16) q = w.slice();
          l.abl.push(q);
        }),
      ),
      el(
        'p',
        { class: 'hilfe' },
        'In den Kreis tippen setzt einen Ablegepunkt, auf einen Punkt tippen entfernt ihn. Oben ist in Spielrichtung.',
      ),
    );
    const farben = el(
      'div',
      { class: 'feld' },
      el('span', { class: 'lab', id: 'farblabel' }, 'Farbe'),
      el(
        'div',
        { class: 'farben', role: 'group', 'aria-labelledby': 'farblabel' },
        FARBEN.map(([n, f]) =>
          el('button', {
            type: 'button',
            'data-f': 'farbe' + f,
            class: 'fk',
            'aria-label': n,
            title: n,
            'aria-pressed': String(l.farbe.toUpperCase() === f),
            style: 'background:' + f,
            onclick: () =>
              aend(() => {
                l.farbe = f;
              }),
          }),
        ),
      ),
    );
    const mehr = el(
      'div',
      { class: 'mehr' },
      l.mehr.map((q, i) =>
        el(
          'div',
          { class: 'mz' },
          feld('Bezeichnung', p + 'mk' + i, q.k, (v) => {
            q.k = v;
          }),
          feld('Angabe', p + 'mv' + i, q.v, (v) => {
            q.v = v;
          }),
          knopf(
            'mx' + i,
            'Entfernen',
            () =>
              aend(() => {
                l.mehr.splice(i, 1);
              }),
            { 'aria-label': 'Angabe ' + (q.k || i + 1) + ' entfernen' },
          ),
        ),
      ),
      knopf('mneu', [zeichen('plus'), el('span', {}, 'Eigene Angabe')], () =>
        aend(() => {
          l.mehr.push({ k: '', v: '' });
        }),
      ),
    );
    const i = Z.art,
      zahlFeld = feld(
        'Dauer in Sekunden',
        p + 'dauer',
        String(l.dauer).replace('.', ','),
        (v) => {
          const z = parseFloat(v.replace(',', '.'));
          if (!isFinite(z) || z < 0.5 || z > 60) return false;
          l.dauer = Math.round(z * 100) / 100;
          halt();
        },
        { inputmode: 'decimal', nach: () => String(l.dauer).replace('.', ','), hilfe: 'Von 0,5 bis 60. Gilt für „Ball rollen“.' },
      );
    const chk = el('input', {
      type: 'checkbox',
      id: 'zeigen',
      'data-f': 'zeigen',
      checked: l.zeigen,
      onchange: () =>
        aend(() => {
          l.zeigen = chk.checked;
        }),
    });
    const ur = URTEXT[l.id];
    tausche(
      angaben,
      el(
        'section',
        { class: 'form' },
        el('h3', {}, 'Dieser Lauf'),
        feld('Name', p + 'name', l.name, (v) => {
          l.name = v;
        }),
        feld(
          'Beschreibung',
          p + 'text',
          l.text,
          (v) => {
            l.text = v;
          },
          { zeilen: 3 },
        ),
        feld(
          'Bälle',
          p + 'baelle',
          l.baelle,
          (v) => {
            l.baelle = v;
          },
          { zeilen: 2 },
        ),
        feld('Richtung', p + 'richtung', l.richtung, (v) => {
          l.richtung = v;
        }),
        feld('Ablegen', p + 'ablegen', l.ablegen, (v) => {
          l.ablegen = v;
        }),
        abl,
        mehr,
        farben,
        zahlFeld,
        feld(
          'Hinweis unter der Zeichnung',
          p + 'quelle',
          l.quelle,
          (v) => {
            l.quelle = v;
          },
          { zeilen: 2 },
        ),
        el('label', { class: 'haken', for: 'zeigen' }, chk, el('span', {}, 'In Übersicht und Karte zeigen')),
        el(
          'div',
          { class: 'reihe' },
          knopf('lv', 'Verdoppeln', () =>
            aend(() => {
              const c = klon(l);
              c.id = neueId();
              c.name = (l.name || 'Lauf') + ' 2';
              b.laeufe.splice(i + 1, 0, c);
              Z.art = i + 1;
              Z.punkt = -1;
            }),
          ),
          knopf(
            'll',
            'Weiter nach vorn',
            () =>
              aend(() => {
                b.laeufe.splice(i - 1, 0, b.laeufe.splice(i, 1)[0]);
                Z.art = i - 1;
              }),
            { disabled: i === 0 },
          ),
          knopf(
            'lr',
            'Weiter nach hinten',
            () =>
              aend(() => {
                b.laeufe.splice(i + 1, 0, b.laeufe.splice(i, 1)[0]);
                Z.art = i + 1;
              }),
            { disabled: i === b.laeufe.length - 1 },
          ),
          ur !== undefined
            ? knopf(
                'lu',
                'Ausgangslinie zurückholen',
                () =>
                  aend(() => {
                    l.p = JSON.parse(ur);
                    Z.punkt = -1;
                  }),
                { disabled: ur === JSON.stringify(l.p) },
              )
            : null,
          knopf(
            'lx',
            'Lauf löschen',
            () => {
              const n = l.name || 'Ohne Namen';
              aend(() => {
                b.laeufe.splice(i, 1);
                Z.art = Math.max(0, i - 1);
                Z.punkt = -1;
              });
              melde('Lauf „' + n + '“ gelöscht.', 'Rückgängig', zurueck);
            },
            {
              class: 'kn rot',
              disabled: b.laeufe.length < 2,
              title: b.laeufe.length < 2 ? 'Der letzte Lauf einer Bahn bleibt erhalten' : null,
            },
          ),
        ),
      ),
      el(
        'section',
        { class: 'form' },
        el('h3', {}, 'Bahn ' + Z.nr),
        feld('Name der Bahn', 'b' + Z.nr + '.name', b.name, (v) => {
          b.name = v;
        }),
        feld('Untertitel', 'b' + Z.nr + '.art', b.art, (v) => {
          b.art = v;
        }),
        feld(
          'Notizen',
          'b' + Z.nr + '.notiz',
          b.notiz,
          (v) => {
            b.notiz = v;
          },
          { zeilen: 5, hilfe: 'Freier Text, erscheint unter den Angaben jeder Spielweise.' },
        ),
        schraeg,
      ),
    );
    [...angaben.querySelectorAll('.kn')].forEach((q) => {
      if (Z.neu) q.disabled = true;
    });
  }
  function neuerLauf() {
    const s = STAMM.bahnen[Z.nr],
      b = bahn();
    halt();
    merke('');
    const benutzt = new Set(b.laeufe.map((q) => q.farbe.toUpperCase())),
      f = (FARBEN.find((q) => !benutzt.has(q[1])) || FARBEN[0])[1];
    b.laeufe.push(
      pruefeLauf(
        {
          name: 'Lauf ' + (b.laeufe.length + 1),
          farbe: f,
          dauer: 5,
          p: [
            [s.tee[0], s.tee[1], 1, 0, null],
            [s.loch[0], s.loch[1], 1, 0, null],
          ],
        },
        Z.nr,
      ),
    );
    Z.art = b.laeufe.length - 1;
    Z.punkt = -1;
    Z.an = true;
    geaendert();
    zeichne();
    melde('Neuer Lauf angelegt. Tippe auf die Linie, um Punkte zu setzen, oder nutze „Neu zeichnen“.');
  }

  /* ---------- Zeichenflaeche ---------- */
  let sicht = { x: 0, y: 0, w: 1, h: 1, ppm: 1 };
  function messe() {
    // Ausschnitt aus Zoom, Mitte und Groesse der Flaeche
    const r = buehne.getBoundingClientRect(),
      v = STAMM.bahnen[Z.nr].vb,
      br = Math.max(r.width, 10),
      ho = Math.max(r.height, 10),
      f = Math.max(v[2] / br, v[3] / ho),
      W = br * f,
      H = ho * f,
      w = W / Z.zoom,
      h = H / Z.zoom,
      cx = v[0] + v[2] / 2,
      cy = v[1] + v[3] / 2;
    if (Z.zoom <= 1) {
      Z.mx = cx;
      Z.my = cy;
    }
    const gx = Math.max(0, (v[2] - w) / 2 + 2),
      gy = Math.max(0, (v[3] - h) / 2 + 2);
    Z.mx = Math.min(cx + gx, Math.max(cx - gx, Z.mx));
    Z.my = Math.min(cy + gy, Math.max(cy - gy, Z.my));
    sicht = { x: Z.mx - w / 2, y: Z.my - h / 2, w, h, ppm: br / w };
  }
  const ort = (e) => {
    const r = buehne.getBoundingClientRect();
    return [sicht.x + (e.clientX - r.left) / sicht.ppm, sicht.y + (e.clientY - r.top) / sicht.ppm];
  };
  const kugel = sv('circle', { r: 1, fill: '#FFD400', stroke: '#161D22', visibility: 'hidden' });
  let zeiger = null;
  function zeichneBuehne() {
    const n = Z.nr,
      v = STAMM.bahnen[n].vb,
      b = bahn(),
      l = lauf();
    messe();
    buehne.setAttribute('viewBox', [sicht.x, sicht.y, sicht.w, sicht.h].map((q) => q.toFixed(3)).join(' '));
    buehne.setAttribute(
      'aria-label',
      'Bahn ' + n + ' von oben' + (Z.edit ? ', bearbeitbar. Pfeiltasten verschieben den gewählten Punkt, Entf löscht ihn.' : ''),
    );
    buehne.setAttribute('role', Z.edit ? 'application' : 'img');
    buehne.classList.toggle('greif', Z.edit || Z.zoom > 1);
    buehne.classList.toggle('stift', !!Z.neu);
    const px = 1 / sicht.ppm,
      dick = Math.min(0.85, Math.max(Z.edit ? 0.1 : 0.42, 5 * px)),
      g = [],
      linie = sv('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'pointer-events': 'none' });
    const an = Z.an || Z.edit;
    if (an && !Z.neu)
      b.laeufe.forEach((q, i) => {
        if (i !== Z.art && q.zeigen && l.zeigen) {
          const w = wege(q.p);
          linie.append(
            sv('path', { d: w.alles, stroke: '#FFFFFF', 'stroke-width': dick * 0.9 }),
            sv('path', { d: w.alles, stroke: q.farbe, 'stroke-width': dick * 0.42 }),
          );
        }
      });
    const p = Z.neu ? Z.neu.p : l.p;
    if (an && p.length > 1) {
      const w = wege(p);
      linie.append(
        sv('path', { d: w.alles, stroke: '#FFFFFF', 'stroke-width': dick * 1.9 }),
        sv('path', { d: w.fest, stroke: l.farbe, 'stroke-width': dick }),
        sv('path', {
          d: w.strich,
          stroke: l.farbe,
          'stroke-width': dick,
          'stroke-dasharray': (dick * 2.2).toFixed(2) + ' ' + (dick * 2.2).toFixed(2),
        }),
      );
      if (Z.edit && !Z.neu) {
        w.teile.forEach((d, i) =>
          g.push(
            sv('path', {
              d,
              'data-i': i,
              class: 'treff',
              fill: 'none',
              stroke: 'transparent',
              'stroke-width': (grob ? 30 : 20) * px,
              'pointer-events': 'stroke',
            }),
          ),
        );
        w.A.forEach((q, i) => {
          const m = q.length === 2 ? [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2] : q[q.length >> 1],
            lang = q.reduce((s, r, j) => (j ? s + Math.hypot(r[0] - q[j - 1][0], r[1] - q[j - 1][1]) : 0), 0);
          if (lang > 34 * px)
            g.push(
              sv('circle', {
                cx: m[0],
                cy: m[1],
                r: 4 * px,
                fill: '#FFFFFF',
                stroke: l.farbe,
                'stroke-width': 1.5 * px,
                'pointer-events': 'none',
              }),
            );
        });
      }
    }
    if (Z.neu && p.length && zeiger)
      linie.append(
        sv('path', {
          d: `M${p[p.length - 1][0]} ${p[p.length - 1][1]}L${zeiger[0]} ${zeiger[1]}`,
          stroke: l.farbe,
          'stroke-width': dick * 0.6,
          'stroke-dasharray': `${3 * dick} ${2 * dick}`,
        }),
      );
    if (Z.edit)
      p.forEach((q, i) => {
        const r = (grob ? 11 : 8) * px,
          da = i === Z.punkt;
        if (da)
          g.push(
            sv('circle', {
              cx: q[0],
              cy: q[1],
              r: r + 5 * px,
              fill: '#FFD400',
              stroke: '#161D22',
              'stroke-width': 2 * px,
              'pointer-events': 'none',
            }),
          );
        g.push(
          sv('circle', {
            cx: q[0],
            cy: q[1],
            r,
            fill: q[2] ? l.farbe : '#FFFFFF',
            stroke: q[2] ? '#FFFFFF' : l.farbe,
            'stroke-width': (q[2] ? 2 : 3) * px,
            'pointer-events': 'none',
          }),
        );
        if (!Z.neu)
          g.push(sv('circle', { cx: q[0], cy: q[1], r: (grob ? 22 : 13) * px, fill: 'transparent', 'data-p': i, class: 'griff' }));
      });
    kugel.setAttribute('r', Math.max(0.55, 8 * px));
    kugel.setAttribute('stroke-width', Math.max(0.12, 2 * px));
    const alt = buehne.querySelector('image'),
      bi =
        alt && alt.getAttribute('data-n') === String(n)
          ? alt
          : sv('image', {
              href: bild['b' + n],
              'data-n': n,
              x: v[0],
              y: v[1],
              width: v[2],
              height: v[3],
              preserveAspectRatio: 'none',
              'pointer-events': 'none',
            });
    buehne.replaceChildren(bi, linie, ...g, kugel);
  }
  function zeichneWerk() {
    const zoom = el(
      'div',
      { class: 'gruppe' },
      knopf('zm', zeichen('minus'), () => zoome(1 / 1.6), { 'aria-label': 'Verkleinern', disabled: Z.zoom <= 1 }),
      knopf('zp', zeichen('plus'), () => zoome(1.6), { 'aria-label': 'Vergrößern', disabled: Z.zoom >= 12 }),
      knopf(
        'zg',
        'Ganze Bahn',
        () => {
          Z.zoom = 1;
          zeichneBuehne();
          mitFokus(zeichneWerk);
        },
        { disabled: Z.zoom <= 1 },
      ),
    );
    if (!Z.edit) {
      tausche(werk, zoom);
      return;
    }
    if (Z.neu) {
      const k = Z.neu.p.length;
      tausche(
        werk,
        zoom,
        el('p', { class: 'hilfe' }, k === 0 ? 'Tippe auf den Abschlag.' : 'Tippe auf jede Bande, zuletzt ins Loch.'),
        el(
          'div',
          { class: 'gruppe' },
          knopf(
            'nz',
            'Letzten Punkt entfernen',
            () => {
              Z.neu.p.pop();
              zeiger = null;
              zeichneBuehne();
              mitFokus(zeichneWerk);
            },
            { disabled: k === 0 },
          ),
          knopf(
            'nf',
            'Fertig',
            () => {
              beendeZeichnen(false);
            },
            { class: 'kn blau', disabled: k < 2 },
          ),
          knopf('na', 'Abbrechen', () => beendeZeichnen(true)),
        ),
      );
      return;
    }
    const l = lauf(),
      k = l.p.length,
      i = Z.punkt,
      q = l.p[i],
      innen = i > 0 && i < k - 1,
      aend = (tun) => {
        halt();
        merke('');
        tun();
        geaendert();
        zeichneBuehne();
        mitFokus(zeichneWerk);
        zeichneWahl();
        zeichneKarte();
      };
    const wahlP = (n) => {
      Z.punkt = n;
      zeichneBuehne();
      mitFokus(zeichneWerk);
    };
    const chk = q
      ? el('input', {
          type: 'checkbox',
          id: 'strich',
          'data-f': 'strich',
          checked: q[3],
          disabled: i === k - 1,
          onchange: () =>
            aend(() => {
              q[3] = chk.checked ? 1 : 0;
            }),
        })
      : null;
    tausche(
      werk,
      zoom,
      el(
        'div',
        { class: 'gruppe' },
        knopf('pl', zeichen('l'), () => wahlP(i <= 0 ? k - 1 : i - 1), { 'aria-label': 'Voriger Punkt' }),
        el('span', { class: 'pt' }, q ? (i === 0 ? 'Start' : i === k - 1 ? 'Ende' : 'Punkt ' + (i + 1)) + ' von ' + k : k + ' Punkte'),
        knopf('pr', zeichen('r'), () => wahlP(i < 0 || i >= k - 1 ? 0 : i + 1), { 'aria-label': 'Nächster Punkt' }),
      ),
      q
        ? el(
            'div',
            { class: 'gruppe', role: 'group', 'aria-label': 'Art des Punkts' },
            knopf(
              'pb',
              'Bogen',
              () =>
                aend(() => {
                  q[2] = 0;
                }),
              { 'aria-pressed': String(!q[2]), disabled: !innen },
            ),
            knopf(
              'pe',
              'Bande',
              () =>
                aend(() => {
                  q[2] = 1;
                }),
              { 'aria-pressed': String(!!q[2]), disabled: !innen },
            ),
          )
        : null,
      q ? el('label', { class: 'haken', for: 'strich' }, chk, el('span', {}, 'Ab hier gestrichelt')) : null,
      q ? knopf('px', 'Punkt löschen', () => loeschePunkt(), { disabled: !innen }) : null,
      knopf('neu', 'Neu zeichnen', () => {
        halt();
        Z.neu = { p: [] };
        Z.punkt = -1;
        zeiger = null;
        zeichne();
      }),
      q ? null : el('p', { class: 'hilfe' }, 'Punkte ziehen, auf die Linie tippen setzt einen neuen Punkt.'),
    );
  }
  function loeschePunkt() {
    const l = lauf(),
      i = Z.punkt;
    if (!(i > 0 && i < l.p.length - 1)) return;
    halt();
    merke('');
    l.p.splice(i, 1);
    Z.punkt = Math.min(i, l.p.length - 2);
    if (Z.punkt < 1) Z.punkt = -1;
    geaendert();
    zeichneBuehne();
    mitFokus(zeichneWerk);
    zeichneWahl();
    zeichneKarte();
  }
  function beendeZeichnen(abbruch) {
    if (!Z.neu) return;
    const p = Z.neu.p;
    Z.neu = null;
    zeiger = null;
    if (!abbruch && p.length > 1) {
      merke('');
      const l = lauf();
      l.p = pruefeLauf({ p }, Z.nr).p;
      geaendert();
    }
    zeichne();
  }
  function zoome(f, x, y) {
    const a = Math.min(12, Math.max(1, Z.zoom * f));
    let cx = x,
      cy = y;
    if (cx === undefined) {
      const q = Z.edit && !Z.neu && lauf().p[Z.punkt];
      if (q && Z.zoom === 1) {
        Z.mx = q[0];
        Z.my = q[1];
      }
      Z.zoom = a;
    } else {
      const v = Z.zoom;
      Z.mx = cx + ((Z.mx - cx) * v) / a;
      Z.my = cy + ((Z.my - cy) * v) / a;
      Z.zoom = a;
    }
    if (Z.zoom < 1.02) Z.zoom = 1;
    zeichneBuehne();
    mitFokus(zeichneWerk);
  }
  /* Ziehen, Verschieben, Zwei-Finger-Zoom */
  const finger = new Map();
  let zug = null;
  const ziel = (x, y, letzter) => {
    const g = grenzen(Z.nr),
      s = STAMM.bahnen[Z.nr].loch,
      r = Math.min(1.2, 14 / sicht.ppm);
    if (letzter && Math.hypot(x - s[0], y - s[1]) < r) return [s[0], s[1]];
    return [rund(Math.min(g[2], Math.max(g[0], x))), rund(Math.min(g[3], Math.max(g[1], y)))];
  };
  buehne.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const frei = Z.edit || Z.zoom > 1;
    if (!frei) return;
    finger.set(e.pointerId, [e.clientX, e.clientY]);
    try {
      buehne.setPointerCapture(e.pointerId);
    } catch (x) {
      /* ohne Fang weiter */
    }
    if (finger.size === 2) {
      zug = { art: 'zwei', d: abstandF(), m: mitteF() };
      zeichneBuehne();
      return;
    }
    if (finger.size > 2) return;
    const o = ort(e),
      t = e.target;
    if (Z.edit && !Z.neu && t.hasAttribute && t.hasAttribute('data-p')) {
      const i = +t.getAttribute('data-p'),
        q = lauf().p[i];
      halt();
      Z.punkt = i;
      zug = { art: 'punkt', i, dx: q[0] - o[0], dy: q[1] - o[1], x: e.clientX, y: e.clientY, vorher: JSON.stringify(D), bewegt: false };
      zeichneBuehne();
      zeichneWerk();
    } else if (Z.edit && !Z.neu && t.hasAttribute && t.hasAttribute('data-i') && e.pointerType === 'mouse') {
      const vorher = JSON.stringify(D),
        i = +t.getAttribute('data-i'),
        q = setzePunkt(i, o);
      zug = {
        art: 'punkt',
        i: i + 1,
        dx: q[0] - o[0],
        dy: q[1] - o[1],
        x: e.clientX,
        y: e.clientY,
        vorher,
        bewegt: false,
        neuerPunkt: true,
      };
    } else
      zug = {
        art: 'flaeche',
        x: e.clientX,
        y: e.clientY,
        mx: Z.mx,
        my: Z.my,
        bewegt: false,
        linie: Z.edit && !Z.neu && t.hasAttribute && t.hasAttribute('data-i') ? [+t.getAttribute('data-i'), o] : null,
      };
    if (e.pointerType === 'mouse') buehne.focus({ preventScroll: true });
  });
  buehne.addEventListener('pointermove', (e) => {
    if (Z.neu && !finger.size && e.pointerType === 'mouse') {
      zeiger = ort(e);
      zeichneBuehne();
      return;
    }
    if (!finger.has(e.pointerId)) return;
    finger.set(e.pointerId, [e.clientX, e.clientY]);
    if (!zug) return;
    if (zug.art === 'zwei') {
      if (finger.size < 2) return;
      const d = abstandF(),
        m = mitteF(),
        r = buehne.getBoundingClientRect();
      Z.mx -= (m[0] - zug.m[0]) / sicht.ppm;
      Z.my -= (m[1] - zug.m[1]) / sicht.ppm;
      messe();
      const x = sicht.x + (m[0] - r.left) / sicht.ppm,
        y = sicht.y + (m[1] - r.top) / sicht.ppm;
      zoome(d / Math.max(zug.d, 1), x, y);
      zug.d = d;
      zug.m = m;
      return;
    }
    if (!zug.bewegt && Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < (e.pointerType === 'mouse' ? 2 : 6)) return;
    if (zug.art === 'punkt') {
      const l = lauf(),
        o = ort(e);
      if (!l.p[zug.i]) return;
      if (!zug.bewegt && !zug.neuerPunkt) merke('', zug.vorher);
      zug.bewegt = true;
      const q = ziel(o[0] + zug.dx, o[1] + zug.dy, zug.i === l.p.length - 1);
      l.p[zug.i][0] = q[0];
      l.p[zug.i][1] = q[1];
      geaendert();
      zeichneBuehne();
    } else {
      zug.bewegt = true;
      if (Z.zoom > 1) {
        Z.mx = zug.mx - (e.clientX - zug.x) / sicht.ppm;
        Z.my = zug.my - (e.clientY - zug.y) / sicht.ppm;
        zeichneBuehne();
      }
    }
  });
  function loslassen(e) {
    if (!finger.delete(e.pointerId)) return;
    const z = zug;
    if (z && z.art === 'zwei') {
      if (!finger.size) zug = null;
      return;
    }
    zug = null;
    if (!z) return;
    if (z.art === 'punkt') {
      if (z.bewegt || z.neuerPunkt) {
        zeichneWahl();
        zeichneKarte();
        zeichneAngabenKnoepfe();
      }
      zeichneWerk();
      return;
    }
    if (e.type === 'pointercancel' || z.bewegt) return;
    if (Z.neu) {
      const o = ort(e),
        s = STAMM.bahnen[Z.nr].loch,
        k = Z.neu.p.length,
        q = ziel(o[0], o[1], k > 0),
        a = Z.neu.p[k - 1];
      if (a && Math.hypot(a[0] - q[0], a[1] - q[1]) < 0.05) return;
      Z.neu.p.push([q[0], q[1], 1, 0, null]);
      if (k > 0 && q[0] === s[0] && q[1] === s[1]) beendeZeichnen(false);
      else {
        zeichneBuehne();
        zeichneWerk();
      }
    } else if (z.linie) {
      setzePunkt(z.linie[0], z.linie[1]);
      zeichneAngabenKnoepfe();
      zeichneKarte();
    } // Finger: Tippen setzt einen Punkt, Wischen schiebt nur
    else if (Z.edit && Z.punkt >= 0) {
      Z.punkt = -1;
      zeichneBuehne();
      zeichneWerk();
    }
  }
  buehne.addEventListener('pointerup', loslassen);
  buehne.addEventListener('pointercancel', loslassen);
  buehne.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const o = ort(e);
      zoome(Math.exp(-e.deltaY * 0.004), o[0], o[1]);
    },
    { passive: false },
  );
  const abstandF = () => {
      const f = [...finger.values()];
      return Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]);
    },
    mitteF = () => {
      const f = [...finger.values()];
      return [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2];
    };
  function setzePunkt(i, o) {
    const l = lauf(),
      q = naechster(l, i, o);
    halt();
    merke('');
    l.p.splice(i + 1, 0, [rund(q[0]), rund(q[1]), 0, l.p[i][3], q[2]]);
    Z.punkt = i + 1;
    geaendert();
    zeichneBuehne();
    zeichneWerk();
    zeichneWahl();
    return q;
  }
  function naechster(l, i, o) {
    // naechster Ort auf dem Abschnitt i samt Zeit
    const A = abschnitte(l.p)[i];
    let b = [A[0][0], A[0][1], 0],
      best = 1e9,
      s = 0,
      sb = 0;
    for (let j = 1; j < A.length; j++) {
      const a = A[j - 1],
        c = A[j],
        dx = c[0] - a[0],
        dy = c[1] - a[1],
        L = Math.hypot(dx, dy),
        u = L ? Math.min(1, Math.max(0, ((o[0] - a[0]) * dx + (o[1] - a[1]) * dy) / (L * L))) : 0,
        x = a[0] + dx * u,
        y = a[1] + dy * u,
        d = Math.hypot(o[0] - x, o[1] - y);
      if (d < best) {
        best = d;
        b = [x, y];
        sb = s + L * u;
      }
      s += L;
    }
    const t0 = l.p[i][4],
      t1 = l.p[i + 1][4];
    return [b[0], b[1], t0 !== null && t1 !== null ? t0 + (t1 - t0) * Math.min(0.999, Math.max(0.001, s ? sb / s : 0.5)) : null];
  }
  buehne.addEventListener('keydown', (e) => {
    if (!Z.edit || Z.neu) {
      if (e.key === 'Escape' && Z.neu) beendeZeichnen(true);
      return;
    }
    const l = lauf(),
      q = l.p[Z.punkt],
      r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (r && q) {
      e.preventDefault();
      halt();
      merke('pfeil' + Z.nr + l.id + Z.punkt);
      const w = e.shiftKey ? 5 * CM : 0.5 * CM,
        z = ziel(q[0] + r[0] * w, q[1] + r[1] * w, false);
      q[0] = z[0];
      q[1] = z[1];
      geaendert();
      zeichneBuehne();
      zeichneWahl();
      zeichneKarte();
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && q) {
      e.preventDefault();
      loeschePunkt();
    } else if (e.key === 'Escape') {
      Z.punkt = -1;
      zeichneBuehne();
      zeichneWerk();
    }
  });

  /* ---------- Ball ---------- */
  let uhrB = 0,
    pause = 0;
  function halt() {
    cancelAnimationFrame(uhrB);
    clearTimeout(pause);
    kugel.setAttribute('visibility', 'hidden');
    if (Z.rollt) {
      Z.rollt = false;
      if (Z.nr) mitFokus(zeichneWahl);
    }
  }
  function rolle() {
    if (Z.rollt) {
      halt();
      return;
    }
    const W = lauf2zeit(lauf()),
      n = W.X.length,
      setze = (x, y) => {
        kugel.setAttribute('cx', x.toFixed(3));
        kugel.setAttribute('cy', y.toFixed(3));
        kugel.setAttribute('visibility', 'visible');
      };
    if (!Z.an) {
      Z.an = true;
      zeichne();
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setze(W.X[n - 1][0], W.X[n - 1][1]);
      return;
    }
    Z.rollt = true;
    mitFokus(zeichneWahl);
    setze(W.X[0][0], W.X[0][1]);
    let start = 0,
      i = 0;
    const lauf1 = (j) => {
      if (!start) start = j;
      const t = (j - start) / 1000;
      if (t >= W.t[n - 1]) {
        setze(W.X[n - 1][0], W.X[n - 1][1]);
        pause = setTimeout(halt, 500);
        return;
      }
      while (i < n - 2 && W.t[i + 1] < t) i++;
      const u = Math.min(1, Math.max(0, (t - W.t[i]) / Math.max(W.t[i + 1] - W.t[i], 1e-6))),
        a = W.X[i],
        b = W.X[i + 1];
      setze(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u);
      uhrB = requestAnimationFrame(lauf1);
    };
    uhrB = requestAnimationFrame(lauf1);
  }

  /* ---------- Steuerung ---------- */
  function setzeHash(n) {
    const h = n ? '#bahn-' + n : '#alle';
    if (location.hash === h || (!n && !location.hash)) return;
    try {
      history.pushState(null, '', h);
    } catch (e) {
      /* in der Vorschau nicht erlaubt */
    }
  }
  function gehe(n, ohneHash) {
    halt();
    if (Z.neu) {
      Z.neu = null;
      zeiger = null;
    }
    const vorher = Z.nr;
    Z.nr = n;
    Z.art = 0;
    Z.punkt = -1;
    Z.zoom = 1;
    if (!ohneHash) setzeHash(n);
    zeichne();
    if (vorher === 0 || n === 0 || schmal()) (n && schmal() ? inhalt : app).scrollIntoView({ block: 'start' });
    if (n === 0 && vorher) {
      const k = inhalt.querySelector('[data-f="u' + vorher + '"]');
      if (k) {
        k.focus({ preventScroll: true });
        if (schmal()) k.scrollIntoView({ block: 'center' });
      }
    }
  }
  const schmal = () => matchMedia('(max-width: 999px)').matches;
  const ausHash = () => {
    const m = /^#bahn-(\d+)$/.exec(location.hash),
      n = m ? +m[1] : 0;
    return n >= 1 && n <= 18 ? n : 0;
  };
  const beiHash = () => {
    const n = ausHash();
    if (n !== Z.nr) gehe(n, true);
  };
  window.addEventListener('popstate', beiHash);
  window.addEventListener('hashchange', beiHash);
  function nebenbei() {
    // nach dem Tippen in ein Feld: alles ausser dem Formular
    document.title = D.titel || 'Pistenplan';
    const h = kopf.querySelector('h1'),
      t = kopf.querySelector('.titel');
    h.textContent = D.titel || 'Pistenplan';
    let u = t.querySelector('p');
    if (D.unter) {
      if (!u) {
        u = el('p', {});
        t.append(u);
      }
      u.textContent = D.unter;
    } else if (u) u.remove();
    zeichneKarte();
    if (Z.nr) {
      zeichneBahnkopf();
      zeichneWahl();
    }
  }
  function zeichneAngabenKnoepfe() {
    if (!Z.edit || !Z.nr || !lauf()) return;
    const l = lauf(),
      k = angaben.querySelector('[data-f="lu"]');
    if (k) k.disabled = URTEXT[l.id] === JSON.stringify(l.p);
  }
  function zeichne() {
    document.title = D.titel || 'Pistenplan';
    app.classList.toggle('inbahn', Z.nr > 0);
    app.classList.toggle('edit', Z.edit);
    mitFokus(() => {
      zeichneKopf();
      zeichneKarte();
      if (Z.nr) {
        if (Z.art >= bahn().laeufe.length) Z.art = bahn().laeufe.length - 1;
        if (Z.punkt >= lauf().p.length) Z.punkt = -1;
        const v = STAMM.bahnen[Z.nr].vb;
        buehne.parentElement.style.setProperty('--v', String(v[2] / v[3]));
        if (inhalt.firstElementChild !== bahnseite) tausche(inhalt, bahnseite);
        zeichneBahnkopf();
        zeichneWahl();
        zeichneAngaben();
        zeichneBuehne();
        zeichneWerk();
      } else zeichneUebersicht();
    });
  }
  document.addEventListener('keydown', (e) => {
    const strg = (e.ctrlKey || e.metaKey) && !e.altKey,
      k = e.key.toLowerCase(),
      imFeld = /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'checkbox';
    if (document.querySelector('.fenster')) return;
    if (strg && k === 's' && angemeldet) {
      e.preventDefault();
      speichern(e.shiftKey);
      return;
    }
    if (e.key === 'Escape' && menueOffen) {
      schliesseMenue();
      const m = kopf.querySelector('[data-f="menue"]');
      if (m) m.focus();
      return;
    }
    if (e.key === 'Escape' && Z.neu) {
      beendeZeichnen(true);
      return;
    }
    if (!strg || imFeld || !Z.edit) return;
    if (k === 'z' && !e.shiftKey) {
      e.preventDefault();
      zurueck();
    } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
      e.preventDefault();
      vor();
    }
  });
  document.addEventListener('pointerdown', (e) => {
    if (menueOffen && !e.target.closest('.menue')) schliesseMenue();
  });
  if (window.ResizeObserver)
    new ResizeObserver(() => {
      if (Z.nr && buehne.isConnected) zeichneBuehne();
    }).observe(buehne);
  else
    window.addEventListener('resize', () => {
      if (Z.nr) zeichneBuehne();
    });
  let zweitesFenster = false;
  window.addEventListener('storage', (e) => {
    if (e.key && e.newValue && e.key.startsWith(FACH) && faecher.has(e.key.slice(FACH.length)) && !zweitesFenster) {
      zweitesFenster = true;
      melde(
        'Dieser Plan ist noch in einem anderen Fenster offen. Bearbeite ihn nur in einem davon, sonst überschreiben sich die Entwürfe.',
      );
    }
  });
  window.addEventListener('pagehide', () => {
    if (uhrE) entwurf();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && uhrE) entwurf();
  });
  window.addEventListener('beforeunload', (e) => {
    if (uhrE) entwurf();
    if (stand.art === 'offen' && !entwurfOk) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  ladeEntwurf();
  Z.nr = ausHash();
  zeichne();
  if (SERVER && !NURANSICHT && !angemeldet) anmelden(() => bearbeite(true));
})();
