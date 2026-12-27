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

  function oeffne(app, sammlung) {
    document.title = `${app.titel} – ${sammlung}`;
    $('titel').textContent = app.titel;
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
