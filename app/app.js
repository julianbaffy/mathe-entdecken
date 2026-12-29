/* Zeigt ein Applet der Sammlung im Rahmen: app/binomialverteilung/#einstellung
   Diese Seiten mit Vorschau für geteilte Links entstehen erst beim Veröffentlichen, lokal gilt app/?id=binomialverteilung.
   Pfade gehen von document.baseURI aus: Das ist in beiden Fällen app/. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const eigene = document.documentElement.dataset.app;
  const id = eigene || new URLSearchParams(location.search).get('id') || '';

  // Zurück zur Übersicht mit der Suche und dem Filter, von denen man kam.
  const uebersicht = new URL('../', document.baseURI);
  try {
    const von = new URL(document.referrer);
    if (von.origin === uebersicht.origin && von.pathname.replace(/index\.html$/, '') === uebersicht.pathname) $('zurueck').href = von.href;
  } catch { /* direkt geöffnet */ }
  // Kam man direkt aus der Übersicht, führt der Knopf im Verlauf zurück: Sie steht dann genau so da wie vorher.
  $('zurueck').addEventListener('click', (ev) => {
    if (!window.navigation || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    const davor = navigation.entries()[navigation.currentEntry.index - 1];
    if (!davor || davor.url !== $('zurueck').href) return;
    ev.preventDefault();
    navigation.traverseTo(davor.key);
  });

  function melde(text, link, linktext) {
    $('meldungstext').textContent = text;
    if (link) { $('meldungslink').href = link; $('meldungslink').textContent = linktext; }
    $('meldung').hidden = false;
  }

  /* ---------- Menüs unter einem Knopf der Leiste ---------- */
  /* Als <dialog>: Klicks ins Applet (iframe) kämen hier sonst nicht an und könnten das Menü nicht schließen. */
  const menues = [$('mehrmenue'), $('infomenue'), $('teilmenue')], zu = new Map(); // Menü → Knopf und Breite
  function setzeOrt(menue) {
    // Rechtsbündig zum Knopf, auf schmalen Bildschirmen so weit nach rechts gerückt, dass links 8 px frei bleiben.
    const { knopf, wunsch } = zu.get(menue), k = knopf.getBoundingClientRect();
    if (!k.width) { menue.close(); return; } // der Knopf ist nach dem Drehen nicht mehr zu sehen
    const fenster = document.documentElement.clientWidth, breite = Math.min(wunsch, fenster - 16);
    const rechts = Math.max(8, Math.min(Math.round(fenster - k.right), fenster - breite - 8));
    menue.style.setProperty('--breite', `${wunsch}px`);
    menue.style.setProperty('--oben', `${Math.round(k.bottom + 5)}px`);
    menue.style.setProperty('--rechts', `${rechts}px`);
    menue.style.setProperty('--ursprung', `${k.left + k.width / 2 - (fenster - rechts - breite)}px`); // wächst aus dem Knopf heraus
  }
  const zustand = () => { for (const k of [$('info'), $('teilen'), $('mehr')]) k.setAttribute('aria-expanded', menues.some((m) => m.open && zu.get(m).knopf === k)); };
  function klappe(menue, knopf, wunsch) {
    zu.set(menue, { knopf, wunsch });
    setzeOrt(menue);
    menue.showModal();
    zustand();
  }
  for (const menue of menues) {
    menue.addEventListener('close', zustand);
    // Tippen daneben schließt. Nur mit der Maus kann eine Textauswahl im Menü beginnen und draußen als Klick enden, dann bleibt es offen.
    // Für Finger zählt allein der Klick: Das iPad meldet das Aufsetzen neben dem Menü anscheinend nicht überall.
    let auswahl = false;
    menue.addEventListener('pointerdown', (ev) => { auswahl = ev.pointerType === 'mouse' && ev.target !== menue; });
    menue.addEventListener('click', (ev) => { if (!auswahl && ev.target === menue) menue.close(); auswahl = false; });
  }
  addEventListener('resize', () => { for (const m of menues) if (m.open) setzeOrt(m); });
  $('mehr').addEventListener('click', () => klappe($('mehrmenue'), $('mehr'), 268));

  /* ---------- Info ---------- */
  function info(app) {
    if (app.info && !$('infotext').firstElementChild) $('infotext').innerHTML = app.info; // nur lokal, sonst steht der Text schon in der Seite
    if (!$('infotext').firstElementChild) return;
    const zeige = (knopf) => { klappe($('infomenue'), knopf, 420); $('infomenue').scrollTop = 0; };
    $('info').hidden = $('mehrInfo').hidden = false;
    $('info').addEventListener('click', () => zeige($('info')));
    $('infoZu').addEventListener('click', () => $('infomenue').close());
    $('mehrInfo').addEventListener('click', () => { $('mehrmenue').close(); zeige($('mehr')); });
  }

  /* ---------- Teilen ---------- */
  /* Geteilt wird die Adresse des Rahmens samt der Einstellung, die das Applet gerade meldet.
     Der QR-Code entsteht im Browser (qr.js), die Adresse geht an keinen fremden Dienst. */
  function teilen(app) {
    const teilmenue = $('teilmenue'), feld = $('link'), kopieren = $('kopieren'), hinweis = $('teilhinweis');
    function leereHinweis() { hinweis.textContent = ''; hinweis.classList.remove('still'); }
    function ruhe() { kopieren.classList.remove('kopiert'); leereHinweis(); } // der Haken bleibt, bis das Menü neu geöffnet wird
    function zeige(knopf) {
      ruhe();
      if (feld.value !== location.href) { feld.value = location.href; $('qr').hidden = true; $('qrErzeugen').hidden = false; }
      klappe(teilmenue, knopf, 320);
    }
    $('teilen').hidden = $('mehrTeilen').hidden = false;
    $('teilen').addEventListener('click', () => zeige($('teilen')));
    $('mehrTeilen').addEventListener('click', () => { $('mehrmenue').close(); zeige($('mehr')); });

    feld.addEventListener('focus', () => feld.select());
    feld.addEventListener('blur', () => { feld.setSelectionRange(0, 0); feld.scrollLeft = 0; }); // wieder den Anfang zeigen
    kopieren.addEventListener('click', async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(feld.value); ok = true; } catch { // ohne https oder ohne Erlaubnis
        feld.focus(); feld.setSelectionRange(0, feld.value.length);
        try { ok = document.execCommand('copy'); } catch { /* bleibt markiert */ }
        if (ok) kopieren.focus();
      }
      ruhe();
      void kopieren.offsetWidth; // beim erneuten Kopieren zeichnet sich der Haken noch einmal
      kopieren.classList.toggle('kopiert', ok);
      hinweis.classList.toggle('still', ok);
      hinweis.textContent = ok ? 'Link kopiert' : 'Kopieren nicht möglich. Der Link ist markiert.';
    });

    const bild = $('qrBild');
    $('qrErzeugen').addEventListener('click', () => {
      leereHinweis();
      let punkte;
      try { punkte = QR.erzeuge(feld.value); } catch { hinweis.textContent = 'Der Link ist zu lang für einen QR-Code.'; return; }
      // 4 Kästchen heller Rand gehören zum Code; mindestens 1000 Pixel, damit er auch gedruckt scharf ist.
      const rand = 4, n = punkte.length + 2 * rand, s = Math.ceil(1000 / n), c = bild.getContext('2d');
      bild.width = bild.height = n * s;
      c.fillStyle = '#fff'; c.fillRect(0, 0, n * s, n * s);
      c.fillStyle = '#000';
      punkte.forEach((zeile, y) => zeile.forEach((an, x) => { if (an) c.fillRect((x + rand) * s, (y + rand) * s, s, s); }));
      bild.setAttribute('aria-label', `QR-Code zum Applet „${app.titel}“`);
      $('qr').hidden = false; $('qrErzeugen').hidden = true;
      $('qrLaden').focus({ preventScroll: true });
      $('qrLaden').scrollIntoView({ block: 'nearest' });
    });
    $('qrLaden').addEventListener('click', () => {
      bild.toBlob((blob) => {
        const t = new Date(), zwei = (z) => String(z).padStart(2, '0'), a = document.createElement('a');
        const name = app.titel.replace(/[\\/:*?"<>|]+/g, '-'); // in Dateinamen nicht erlaubt
        a.href = URL.createObjectURL(blob);
        a.download = `QR-Code ${name} ${t.getFullYear()}-${zwei(t.getMonth() + 1)}-${zwei(t.getDate())}.png`;
        teilmenue.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      }, 'image/png');
    });
  }

  function oeffne(app, sammlung) {
    document.title = `${app.titel} – ${sammlung}`;
    $('titel').textContent = app.titel;
    info(app);
    teilen(app);
    if (app.extern) { // fremde Websites werden nie eingebettet, sondern erst auf Wunsch geöffnet
      melde(`„${app.titel}“ liegt auf einer anderen Website.`, app.url, `${new URL(app.url).hostname} öffnen`);
      return;
    }
    const adresse = () => new URL(`../${app.url}`, document.baseURI).href + location.hash;
    const rahmen = document.createElement('iframe');
    rahmen.title = app.titel;
    // Ohne allow-same-origin: Das Applet kann nicht auf den Rahmen und den Rest der Website zugreifen.
    rahmen.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-downloads allow-popups allow-popups-to-escape-sandbox');
    rahmen.src = adresse();
    $('buehne').append(rahmen);

    // Einstellungen im Applet gehören in die Adresse des Rahmens, damit man sie als Link weitergeben kann.
    addEventListener('message', (ev) => {
      if (ev.source !== rahmen.contentWindow || !ev.data || ev.data.typ !== 'adresse') return;
      const hash = ev.data.hash;
      if (typeof hash !== 'string' || hash.length > 1000 || (hash && hash[0] !== '#')) return;
      history.replaceState(null, '', location.pathname + location.search + hash);
    });
    addEventListener('hashchange', () => { rahmen.src = adresse(); });

    /* Vollbild: Die Leiste verschwindet, das Applet läuft ohne Neuladen weiter, oben links liegt das X.
       Mit Maus oder Trackpad kommt das echte Vollbild des Browsers dazu. Am iPad nicht: Dort beendet
       Wischen nach unten das echte Vollbild, das würde beim Ziehen im Applet ständig passieren. */
    const seite = document.documentElement;
    const echtes = () => document.fullscreenElement || document.webkitFullscreenElement;
    let gross = false;
    const melden = () => rahmen.contentWindow.postMessage({ typ: 'vollbild', an: gross }, '*');
    function setze(an) {
      if (an === gross) return;
      gross = an;
      document.body.classList.toggle('gross', an);
      $('schliessen').hidden = !an;
      $(an ? 'schliessen' : 'vollbild').focus({ preventScroll: true });
      melden();
    }
    function beende() {
      setze(false);
      if (echtes()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    }
    rahmen.addEventListener('load', melden);
    $('vollbild').hidden = false;
    $('vollbild').addEventListener('click', () => {
      setze(true);
      const start = seite.requestFullscreen || seite.webkitRequestFullscreen;
      if (!start || !matchMedia('(pointer: fine)').matches) return;
      try { const p = start.call(seite); if (p && p.catch) p.catch(() => {}); } catch { /* ohne echtes Vollbild weiter */ }
    });
    $('schliessen').addEventListener('click', beende);
    addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && gross) beende(); });
    for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, () => { if (!echtes()) setze(false); });
  }

  fetch('../apps.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then((d) => {
      const app = d.apps.find((a) => a.id === id);
      // Ältere Links und QR-Codes führen auf die eigene Seite weiter, damit auch von dort richtig geteilt wird.
      if (app && app.seite && !eigene) location.replace(new URL(`../${app.seite}`, document.baseURI).href + location.hash);
      else if (app) oeffne(app, d.titel); else melde('Dieses Applet gibt es in der Sammlung nicht oder nicht mehr.');
    })
    .catch((e) => {
      console.error(e);
      melde('Das Applet konnte nicht geladen werden. Prüfe die Internetverbindung.', location.href, 'Neu laden');
      $('meldungslink').addEventListener('click', (ev) => { ev.preventDefault(); location.reload(); });
    });
})();
