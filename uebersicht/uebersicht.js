(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const feld = $('suche');
  let alle = [], eintraege = [], stufen = [], gewaehlt = [];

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

  /* ---------- Zustand in der Adresse: ?suche=parabel&stufe=8,9 ---------- */
  function ausAdresse() {
    const p = new URLSearchParams(location.search);
    feld.value = p.get('suche') || '';
    gewaehlt = (p.get('stufe') || '').split(',').map(Number).filter((s) => stufen.includes(s));
  }
  let uhr = 0;
  function inAdresse() {
    clearTimeout(uhr);
    uhr = setTimeout(() => {
      const teile = [];
      if (feld.value.trim()) teile.push(`suche=${encodeURIComponent(feld.value.trim())}`);
      if (gewaehlt.length) teile.push(`stufe=${gewaehlt.join(',')}`);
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
  function baueKarte(app) {
    const li = knoten('li'), a = knoten('a', 'karte'), inhalt = knoten('div', 'inhalt');
    a.href = app.extern ? app.url : `app/?id=${encodeURIComponent(app.id)}`;
    const bild = knoten('img');
    bild.src = app.bild; bild.alt = ''; bild.loading = 'lazy'; bild.width = 640; bild.height = 400;
    inhalt.append(
      knoten('h2', '', app.titel),
      knoten('p', 'einordnung', `Klasse ${bereiche(app.stufen)} · ${app.thema}`),
      knoten('p', '', app.kurz),
    );
    const passt = knoten('p', 'gefunden');
    inhalt.append(passt);
    const angaben = [app.autor.join(', ')];
    if (app.lizenz) angaben.push(app.lizenz);
    if (app.extern) angaben.push(`öffnet ${new URL(app.url).hostname}`);
    inhalt.append(knoten('p', 'angaben', angaben.join(' · ')));
    a.append(bild, inhalt);
    li.append(a);
    return { li, passt };
  }

  function zeige() {
    const text = feld.value.trim();
    const treffer = Suche.finde(eintraege, text, gewaehlt);
    $('karten').replaceChildren(...treffer.map(karte));
    $('karten').hidden = !treffer.length;
    $('leeren').hidden = !feld.value;
    for (const k of $('stufen').children) k.setAttribute('aria-pressed', gewaehlt.includes(Number(k.dataset.stufe)));

    const wort = (n) => (n === 1 ? 'Applet' : 'Applets');
    const gefiltert = text || gewaehlt.length;
    $('anzahl').textContent = gefiltert ? `${treffer.length} von ${alle.length} ${wort(alle.length)}` : `${alle.length} ${wort(alle.length)}`;
    $('leer').hidden = treffer.length > 0;
    $('zurueck').hidden = !gefiltert;
    if (!treffer.length) {
      const klasse = gewaehlt.length ? ` für Klasse ${bereiche(gewaehlt)}` : '';
      $('leertext').textContent = !gefiltert ? 'Die Sammlung ist noch leer.'
        : text ? `Kein Applet${klasse} passt zu „${text}“. Versuche einen kürzeren oder allgemeineren Begriff.`
        : `Es gibt noch kein Applet${klasse}.`;
    }
  }

  function stufenknoepfe() {
    const belegt = new Set(alle.flatMap((a) => a.stufen));
    $('stufen').replaceChildren(...stufen.map((s) => {
      const k = knoten('button', 'knopf', s);
      k.type = 'button';
      k.dataset.stufe = s;
      k.setAttribute('aria-label', `Klasse ${s}`);
      k.disabled = !belegt.has(s) && !gewaehlt.includes(s);
      k.addEventListener('click', () => {
        gewaehlt = gewaehlt.includes(s) ? gewaehlt.filter((g) => g !== s) : [...gewaehlt, s].sort((a, b) => a - b);
        zeige();
        inAdresse();
      });
      return k;
    }));
  }

  /* ---------- Bedienung ---------- */
  feld.addEventListener('input', () => { zeige(); inAdresse(); });
  $('filter').addEventListener('submit', (ev) => { ev.preventDefault(); feld.blur(); }); // schließt die iPad-Tastatur
  $('leeren').addEventListener('click', () => { feld.value = ''; zeige(); inAdresse(); feld.focus(); });
  $('zurueck').addEventListener('click', () => {
    if (!alle.length) { location.reload(); return; }
    feld.value = ''; gewaehlt = [];
    zeige();
    inAdresse();
  });

  /* ---------- Start ---------- */
  fetch('apps.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then((d) => {
      alle = d.apps; stufen = d.stufen;
      eintraege = Suche.vorbereiten(alle);
      document.title = $('titel').textContent = d.titel;
      ausAdresse();
      stufenknoepfe();
      zeige();
      if (d.links.length) {
        $('fuss').replaceChildren(...d.links.map((l) => { const a = knoten('a', '', l.text); a.href = l.url; return a; }));
        $('fuss').hidden = false;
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
