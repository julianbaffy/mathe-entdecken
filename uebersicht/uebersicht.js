(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const feld = $('suche');

  // Den Titel beim Ankommen und beim Neuladen animieren, aber nicht bei jeder Rückkehr aus einem Applet.
  // Beim Neuladen bleibt document.referrer erhalten, deshalb zählt er nur bei „navigate“.
  const besuch = (performance.getEntriesByType('navigation')[0] || {}).type;
  const ausApplet = document.referrer.startsWith(new URL('app/', location.href).href);
  const ankunft = !(besuch === 'back_forward' || (besuch === 'navigate' && ausApplet));
  if (!ankunft) $('worte').classList.add('ruhig');

  /* ---------- Titel aufklappen ---------- */
  /* Verweilen mit der Maus, Tippen oder Enter zeigt alle drei Wörter nebeneinander, aber erst, wenn die erste Animation durch ist. */
  const titel = $('titel'), worte = $('worte'), woerter = [...worte.children];
  let mausDa = false, warte = 0;
  const fertig = () => worte.classList.contains('ruhig');
  const offen = () => titel.getAttribute('aria-expanded') === 'true';
  function messe() {
    const abstand = 0.52 * parseFloat(getComputedStyle(titel).fontSize); // Komma und Leerzeichen
    let x = 0;
    for (const w of woerter) { w.style.setProperty('--x', `${x}px`); x += w.offsetWidth + abstand; }
    const breite = Math.ceil(worte.offsetLeft + x - abstand);
    titel.style.setProperty('--breite', `${breite}px`);
    titel.style.setProperty('--mass', Math.min(1, titel.parentElement.clientWidth / breite));
  }
  function klappe(auf) {
    clearTimeout(warte);
    if (!fertig() || auf === offen()) return;
    if (auf) {
      messe();
      worte.getBoundingClientRect(); // Ausgangslage übernehmen, erst danach gelten die Übergänge
      worte.classList.add('klappt');
    }
    titel.setAttribute('aria-expanded', auf);
  }
  const verweile = () => { warte = setTimeout(klappe, 150, true); }; // wer nur auf dem Weg zur Suche vorbeikommt, löst nichts aus
  woerter[2].addEventListener('animationend', () => {
    worte.classList.add('ruhig');
    if (mausDa) verweile();
  });
  titel.addEventListener('pointerenter', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    mausDa = true;
    verweile();
  });
  titel.addEventListener('pointerleave', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    mausDa = false;
    klappe(false);
  });
  titel.addEventListener('click', (ev) => klappe(mausDa && ev.detail ? true : !offen())); // detail 0: Tastatur
  addEventListener('resize', () => { if (offen()) messe(); });

  let alle = [], eintraege = [], stufen = [], gewaehlt = [], themen = [], gewaehlteThemen = [];

  function knoten(art, klasse, text) {
    const k = document.createElement(art);
    if (klasse) k.className = klasse;
    if (text !== undefined) k.textContent = text; // nie innerHTML: Einträge stammen auch von anderen
    return k;
  }

  /* [7, 8, 9, 12] → „7–9, 12“ */
  function bereiche(zahlen) {
    const teile = [];
    for (const s of zahlen) {
      const t = teile[teile.length - 1];
      if (t && s === t[1] + 1) t[1] = s; else teile.push([s, s]);
    }
    return teile.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(', ');
  }

  /* ---------- Zustand in der Adresse: ?suche=parabel&stufe=8,9&thema=Funktionen ---------- */
  function ausAdresse() {
    const p = new URLSearchParams(location.search);
    feld.value = p.get('suche') || '';
    gewaehlt = (p.get('stufe') || '').split(',').map(Number).filter((s) => stufen.includes(s));
    gewaehlteThemen = (p.get('thema') || '').split(',').filter((t) => themen.includes(t));
  }
  let uhr = 0;
  function inAdresse() {
    clearTimeout(uhr);
    uhr = setTimeout(() => {
      const teile = [];
      if (feld.value.trim()) teile.push(`suche=${encodeURIComponent(feld.value.trim())}`);
      if (gewaehlt.length) teile.push(`stufe=${gewaehlt.join(',')}`);
      if (gewaehlteThemen.length) teile.push(`thema=${gewaehlteThemen.map(encodeURIComponent).join(',')}`);
      history.replaceState(null, '', location.pathname + (teile.length ? `?${teile.join('&')}` : ''));
    }, 250);
  }

  /* ---------- Darstellung ---------- */
  /* Karten werden einmal gebaut und wiederverwendet, damit die Bilder beim Tippen nicht flackern. */
  const karten = new Map();
  function karte(app) {
    if (!karten.has(app)) karten.set(app, baueKarte(app));
    const { li, passt } = karten.get(app), gefunden = Suche.erklaerung(app, feld.value);
    passt.hidden = !gefunden.length;
    passt.textContent = `Passt zu: ${gefunden.join(', ')}`;
    return li;
  }
  /* Kleines Zeichen mit Text; das Zeichen hat für Vorleseprogramme einen Namen. */
  const ZEICHEN = {
    autor: 'M8 8.2a3 3 0 1 0 0-6a3 3 0 0 0 0 6zM2.4 14c.4-2.7 2.6-4.2 5.6-4.2s5.2 1.5 5.6 4.2',
    cc: 'M8 14.5a6.5 6.5 0 1 0 0-13a6.5 6.5 0 0 0 0 13zM7.3 6.7a1.7 1.7 0 1 0 0 2.6M11.7 6.7a1.7 1.7 0 1 0 0 2.6',
    lizenz: 'M8 14.5a6.5 6.5 0 1 0 0-13a6.5 6.5 0 0 0 0 13zM10 6.2a2.7 2.7 0 1 0 0 3.6',
    extern: 'M9.5 2.5h4v4M13.5 2.5l-6 6M11.5 9.5v4h-9v-9h4',
  };
  function angabe(zeichen, name, text) {
    const k = knoten('span', 'angabe'), SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg'), pfad = document.createElementNS(SVG, 'path');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', name);
    pfad.setAttribute('d', ZEICHEN[zeichen]);
    svg.append(pfad);
    k.append(svg, knoten('span', '', text));
    return k;
  }
  /* „Neu“ sind höchstens die drei neuesten Apps, und nur 30 Tage lang ab „published“ (der Tag selbst zählt mit).
     Gerechnet wird beim Öffnen, damit das Schild auch ohne neue Veröffentlichung verschwindet. */
  const NEU_TAGE = 30, NEU_MAX = 3;
  let neue = new Set();
  function neueste(apps, jetzt = new Date()) {
    const heute = Date.UTC(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate());
    const alter = (a) => (heute - Date.parse(a.published)) / 864e5; // in Tagen, beide Daten als UTC-Mitternacht
    return new Set(apps.filter((a) => alter(a) >= 0 && alter(a) < NEU_TAGE)
      .sort((a, b) => alter(a) - alter(b) || a.titel.localeCompare(b.titel, 'de')).slice(0, NEU_MAX));
  }

  function baueKarte(app) {
    const li = knoten('li'), a = knoten('a', 'karte'), inhalt = knoten('div', 'inhalt');
    a.href = app.extern ? app.url : app.seite || `app/?id=${encodeURIComponent(app.id)}`;
    const bild = knoten('img');
    bild.src = app.bild; bild.alt = ''; bild.loading = 'lazy'; bild.width = 640; bild.height = 400;
    const einordnung = knoten('p', 'einordnung');
    einordnung.append(knoten('span', '', `Klasse ${bereiche(app.stufen)}`), ' ', knoten('span', 'thema', app.thema));
    inhalt.append(
      knoten('h2', '', app.titel),
      einordnung,
      knoten('p', 'kurz', app.kurz),
    );
    const passt = knoten('p', 'gefunden');
    inhalt.append(passt);
    const angaben = knoten('p', 'angaben');
    angaben.append(angabe('autor', 'Autor', app.autor.join(', ')));
    if (app.lizenz) angaben.append(angabe(app.lizenz.startsWith('CC') ? 'cc' : 'lizenz', 'Lizenz', app.lizenz));
    if (app.extern) angaben.append(angabe('extern', 'Öffnet', new URL(app.url).hostname));
    inhalt.append(angaben);
    a.append(bild);
    if (neue.has(app)) a.append(knoten('span', 'neu', 'Neu'));
    a.append(inhalt);
    li.append(a);
    return { li, passt };
  }

  function zeige() {
    const text = feld.value.trim();
    const treffer = Suche.finde(eintraege, text, gewaehlt).filter((a) => !gewaehlteThemen.length || gewaehlteThemen.includes(a.thema));
    $('karten').replaceChildren(...treffer.map(karte));
    $('karten').hidden = !treffer.length;
    $('leeren').hidden = !feld.value;
    markiere('stufen', gewaehlt);
    markiere('themen', gewaehlteThemen);
    const klassen = bereiche(gewaehlt);
    beschrifte('stufen', 'Klasse', gewaehlt, klassen.length > 5 ? `${gewaehlt.length} Klassen` : `Klasse ${klassen}`);
    beschrifte('themen', 'Thema', gewaehlteThemen, gewaehlteThemen.length > 1 ? `${gewaehlteThemen.length} Themen` : gewaehlteThemen[0]);

    const wort = (n) => (n === 1 ? 'Applet' : 'Applets');
    const gefiltert = text || gewaehlt.length || gewaehlteThemen.length;
    $('anzahl').textContent = gefiltert ? `${treffer.length} von ${alle.length} ${wort(alle.length)}` : `${alle.length} ${wort(alle.length)}`;
    $('leer').hidden = treffer.length > 0;
    $('zurueck').hidden = !gefiltert;
    $('filterloeschen').hidden = !treffer.length || !(gewaehlt.length || gewaehlteThemen.length); // ohne Treffer steht dort „zurueck“
    if (!treffer.length) {
      const klasse = (gewaehlt.length ? ` für Klasse ${bereiche(gewaehlt)}` : '')
        + (gewaehlteThemen.length ? ` zum Thema ${gewaehlteThemen.join(' oder ')}` : '');
      $('leertext').textContent = !gefiltert ? 'Die Sammlung ist noch leer.'
        : text ? `Kein Applet${klasse} passt zu „${text}“. Versuche einen kürzeren oder allgemeineren Begriff.`
        : `Es gibt noch kein Applet${klasse}.`;
    }
  }

  /* Eine Zeile mit Filterknöpfen: „Alle“ und ein Knopf je Wert. `setze` bekommt die neue Auswahl in der Reihenfolge der Werte. */
  function filterzeile(ort, werte, name, alleName, lies, setze) {
    const knopf = (text, label, klick) => {
      const k = knoten('button', 'knopf', text);
      k.type = 'button';
      k.dataset.text = text;
      k.setAttribute('aria-label', label);
      k.addEventListener('click', () => { klick(); gleite(zeige); inAdresse(); holeInsBild(k, true); });
      return k;
    };
    $(ort).replaceChildren(knopf('Alle', alleName, () => setze([])), ...werte.map((w) => {
      const k = knopf(w, `${name} ${w}`, () => setze(werte.filter((x) => (x === w) !== lies().includes(x))));
      k.dataset.wert = w;
      return k;
    }));
  }
  function markiere(ort, auswahl) {
    for (const k of $(ort).children) k.setAttribute('aria-pressed', k.dataset.wert ? auswahl.map(String).includes(k.dataset.wert) : !auswahl.length);
  }
  function filterknoepfe() {
    filterzeile('stufen', stufen, 'Klasse', 'Alle Klassen', () => gewaehlt, (a) => { gewaehlt = a; });
    filterzeile('themen', themen, 'Thema', 'Alle Themen', () => gewaehlteThemen, (a) => { gewaehlteThemen = a; });
    // Klassen ohne Applets erscheinen erst, wenn es dort etwas gibt
    const belegt = new Set(alle.flatMap((a) => a.stufen));
    for (const k of $('stufen').children) k.hidden = !!k.dataset.wert && !belegt.has(Number(k.dataset.wert)) && !gewaehlt.includes(Number(k.dataset.wert));
  }

  /* ---------- Auswahlfelder auf dem Handy ---------- */
  /* Dort liegen die Filterknöpfe unter zwei Feldern. Ein Feld bleibt offen, damit man mehrere Werte antippen kann. */
  const zeilen = [...document.querySelectorAll('.stufen')];
  const auswahlfeld = (zeile) => zeile.querySelector('.auswahl');
  function oeffne(zeile) {
    for (const z of zeilen) {
      z.classList.toggle('offen', z === zeile);
      auswahlfeld(z).setAttribute('aria-expanded', z === zeile);
    }
  }
  function beschrifte(ort, name, auswahl, kurz) {
    const k = auswahlfeld($(ort).parentElement);
    k.classList.toggle('gesetzt', auswahl.length > 0);
    k.firstElementChild.replaceChildren(...(auswahl.length ? [kurz] : [name, knoten('small', '', 'Alle')]));
    k.setAttribute('aria-label', `${name}: ${auswahl.join(', ') || 'Alle'}`);
  }
  for (const z of zeilen) {
    const k = knoten('button', 'knopf auswahl'), liste = z.querySelector('.filterknoepfe');
    k.type = 'button';
    k.setAttribute('aria-expanded', 'false');
    k.setAttribute('aria-controls', liste.id);
    k.innerHTML = '<span></span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 8l4.5 4.5L14.5 8"/></svg>';
    k.addEventListener('click', () => oeffne(z.classList.contains('offen') ? null : z));
    liste.before(k);
  }
  const schmal = matchMedia('(max-width: 600px)'); // wie in uebersicht.css
  const alsPopup = () => { for (const z of zeilen) z.querySelector('.filterknoepfe').classList.toggle('popup', schmal.matches); };
  schmal.addEventListener('change', alsPopup);
  alsPopup();
  /* Tippen daneben schließt. Auch die Fläche über den Karten gehört zum Kopf. Erst der Klick zählt, damit man bei offenem Menü scrollen kann. */
  const daneben = (ev) => { if (!ev.target.closest('.offen')) oeffne(null); };
  document.querySelector('.kopf').addEventListener('click', daneben);
  document.addEventListener('focusin', daneben);
  // Ist das Menü aus dem Bild gescrollt, schließt es; sonst ginge der nächste Tipp auf eine Karte ins Leere.
  const imBild = new IntersectionObserver((e) => { if (e.some((x) => !x.isIntersecting && x.target.closest('.offen'))) oeffne(null); });
  for (const z of zeilen) imBild.observe(z.querySelector('.filterknoepfe'));
  document.addEventListener('keydown', (ev) => {
    const z = zeilen.find((x) => x.classList.contains('offen'));
    if (ev.key !== 'Escape' || !z) return;
    oeffne(null);
    auswahlfeld(z).focus();
  });

  /* ---------- Filterzeilen seitlich scrollen ---------- */
  /* Ab Tablet stehen die Filterknöpfe in einer Zeile. Passt sie nicht, blendet sie dort aus, wo noch etwas liegt, und ein Pfeil führt weiter. */
  const BLENDE = 56, LEER = 18; // px; so viel vor dem ersten und nach dem letzten Wort ist leer, dort fehlt also noch nichts
  function scrolle(liste, left, sanft) {
    liste.scrollTo({ left, behavior: sanft && !ruhig.matches ? 'smooth' : 'instant' });
  }
  function holeInsBild(k, sanft) {
    const liste = k.parentElement;
    if (schmal.matches || liste.scrollWidth <= liste.clientWidth) return;
    const l = liste.getBoundingClientRect(), r = k.getBoundingClientRect();
    const links = r.left - l.left - BLENDE, rechts = r.right - l.right + BLENDE;
    if (links < 0) scrolle(liste, liste.scrollLeft + links, sanft);
    else if (rechts > 0) scrolle(liste, liste.scrollLeft + Math.min(rechts, links), sanft);
  }
  function zeigeAuswahl() {
    for (const z of zeilen) {
      const k = z.querySelector('.filterknoepfe [aria-pressed="true"]');
      if (k) holeInsBild(k, false);
    }
  }
  for (const z of zeilen) {
    const liste = z.querySelector('.filterknoepfe');
    const pfeile = [-1, 1].map((richtung) => {
      const k = knoten('button', richtung < 0 ? 'weiter davor' : 'weiter');
      k.type = 'button';
      k.hidden = true;
      k.tabIndex = -1; // mit Tastatur und Vorleseprogramm erreicht man die Filterknöpfe direkt
      k.setAttribute('aria-hidden', 'true');
      k.innerHTML = '<svg viewBox="0 0 20 20"><path d="M8 5.5l4.5 4.5L8 14.5"/></svg>';
      k.addEventListener('mousedown', (ev) => ev.preventDefault()); // nimmt den Fokus nicht an sich
      k.addEventListener('click', () => scrolle(liste, liste.scrollLeft + richtung * 0.7 * liste.clientWidth, true));
      return k;
    });
    liste.after(...pfeile);
    const raender = () => {
      const rest = liste.scrollWidth - liste.clientWidth - liste.scrollLeft;
      [liste.scrollLeft, rest].forEach((fehlt, i) => {
        const breite = Math.max(0, Math.min(BLENDE, 2 * (fehlt - LEER)));
        liste.style.setProperty(i ? '--rechts' : '--links', `${breite}px`);
        pfeile[i].hidden = !breite;
        pfeile[i].style.opacity = breite / BLENDE;
      });
    };
    liste.addEventListener('scroll', raender, { passive: true });
    liste.addEventListener('focusin', (ev) => { if (ev.target.matches(':focus-visible')) holeInsBild(ev.target, false); });
    const groesse = new ResizeObserver(raender); // auch die Knöpfe: Sie ändern sich, wenn die Schrift geladen ist
    new MutationObserver(() => { groesse.disconnect(); for (const k of [liste, ...liste.children]) groesse.observe(k); }).observe(liste, { childList: true });
  }
  schmal.addEventListener('change', zeigeAuswahl);

  /* ---------- Bewegung beim Filtern ---------- */
  /* Orte vorher merken, Liste ändern, Orte nachher messen: Jede Karte startet optisch am alten Ort und gleitet
     an den neuen. Bewegt wird nur `transform`, deshalb muss der Browser das Layout nicht ständig neu berechnen. */
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
  function gleite(aendere) {
    const liste = $('karten');
    liste.classList.remove('ankunft');
    liste.querySelectorAll('.geht').forEach((k) => k.remove());
    const rahmen = liste.getBoundingClientRect(), vorher = new Map();
    for (const li of liste.children) vorher.set(li, li.getBoundingClientRect()); // auch mitten in einer Bewegung richtig
    for (const li of liste.children) li.getAnimations().forEach((a) => a.cancel());
    aendere();
    for (const li of [...liste.children]) {
      const alt = vorher.get(li), neu = li.getBoundingClientRect();
      vorher.delete(li);
      if (!alt) li.animate({ opacity: [0, 1], transform: [ruhig.matches ? 'none' : 'scale(0.96)', 'none'] }, { duration: 220, easing: EASE });
      else if (!ruhig.matches && (alt.left !== neu.left || alt.top !== neu.top)) {
        li.animate({ transform: [`translate(${alt.left - neu.left}px, ${alt.top - neu.top}px)`, 'none'] }, { duration: 280, easing: EASE });
      }
    }
    // Was wegfällt, blendet als Kopie am alten Ort aus; die Liste selbst ist schon fertig und bedienbar.
    if (liste.hidden) return;
    for (const [li, alt] of vorher) {
      const k = li.cloneNode(true);
      k.className = 'geht';
      k.inert = true;
      k.setAttribute('aria-hidden', 'true');
      Object.assign(k.style, { left: `${alt.left - rahmen.left}px`, top: `${alt.top - rahmen.top}px`, width: `${alt.width}px`, height: `${alt.height}px` });
      liste.append(k);
      k.animate({ opacity: [1, 0] }, { duration: 140, easing: 'ease', fill: 'forwards' }).finished.then(() => k.remove(), () => {});
    }
  }

  /* ---------- Bedienung ---------- */
  feld.addEventListener('input', () => { zeige(); inAdresse(); });
  $('filter').addEventListener('submit', (ev) => { ev.preventDefault(); feld.blur(); }); // schließt die iPad-Tastatur
  $('leeren').addEventListener('click', () => { feld.value = ''; zeige(); inAdresse(); feld.focus(); });
  $('filterloeschen').addEventListener('click', () => { // der Suchtext bleibt, er hat einen eigenen Knopf
    gewaehlt = []; gewaehlteThemen = [];
    gleite(zeige);
    inAdresse();
    auswahlfeld(zeilen[0]).focus({ preventScroll: true }); // der Knopf ist jetzt weg
  });
  $('zurueck').addEventListener('click', () => {
    if (!alle.length) { location.reload(); return; }
    feld.value = ''; gewaehlt = []; gewaehlteThemen = [];
    gleite(zeige);
    inAdresse();
    zeigeAuswahl();
  });

  /* ---------- Übergang zum Applet und zurück ---------- */
  /* Das Bild der Karte und die Fläche in app/ tragen für den Seitenwechsel denselben Namen („applet“).
     Der Browser macht daraus selbst eine Bewegung; ohne Unterstützung wechselt die Seite wie gewohnt. */
  function benenne(adresse, uebergang) {
    const u = adresse && new URL(adresse), m = u && /\/app\/(?:([^/]+)\/)?$/.exec(u.pathname);
    const id = m && (m[1] ? decodeURIComponent(m[1]) : u.searchParams.get('id'));
    const eintrag = id && karten.get(alle.find((a) => a.id === id));
    if (!eintrag || !eintrag.li.isConnected) return;
    const bild = eintrag.li.querySelector('img');
    bild.style.viewTransitionName = 'applet';
    uebergang.finished.finally(() => { bild.style.viewTransitionName = ''; });
  }
  addEventListener('pageswap', (ev) => { if (ev.viewTransition && ev.activation) benenne(ev.activation.entry.url, ev.viewTransition); });
  addEventListener('pagereveal', (ev) => {
    const a = window.navigation && navigation.activation;
    if (ev.viewTransition && a && a.from) benenne(a.from.url, ev.viewTransition);
  });

  /* ---------- Start ---------- */
  fetch('apps.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then((d) => {
      alle = d.apps; stufen = d.stufen;
      neue = neueste(alle);
      eintraege = Suche.vorbereiten(alle);
      themen = d.themen.filter((t) => alle.some((a) => a.thema === t)); // nur Themen, zu denen es etwas gibt
      ausAdresse();
      filterknoepfe();
      zeige();
      $('themenzeile').hidden = themen.length < 2;
      zeigeAuswahl();
      document.fonts.ready.then(zeigeAuswahl); // mit der fertigen Schrift stimmen die Breiten
      if (ankunft) {
        [...$('karten').children].forEach((li, i) => li.style.setProperty('--platz', Math.min(i, 8)));
        $('karten').classList.add('ankunft');
      }
      if (d.links.length) {
        $('fusslinks').replaceChildren(...d.links.map((l) => { const a = knoten('a', '', l.text); a.href = l.url; return a; }));
        $('fusslinks').hidden = false;
      }
    })
    .catch((e) => {
      console.error(e);
      $('filter').hidden = true;
      $('leertext').textContent = 'Die Liste der Applets konnte nicht geladen werden. Prüfe die Internetverbindung und lade die Seite neu.';
      $('zurueck').textContent = 'Neu laden';
      $('leer').hidden = false;
    });
})();
