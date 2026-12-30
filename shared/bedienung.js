/* Gemeinsames Skript zum Bedienfeld (shared/bedienung.css). Wird vor dem Skript des Applets eingebunden. */

/* Die Zeichnung läuft am Rand unter dem schwebenden Bedienfeld weiter. w und h sind der freie Bereich: Danach richten sich Maßstab,
   Mitte und Beschriftung. W und H reichen bis zum Fensterrand: So weit gehen Gitter und Graphen. Mit nachUnten = false bleibt H = h. */
window.zeichenflaeche = (canvas, nachUnten = true) => {
  const p = canvas.parentElement, r = p.getBoundingClientRect(), w = p.clientWidth, h = p.clientHeight;
  const W = Math.max(w, innerWidth - r.left), H = nachUnten ? Math.max(h, innerHeight - r.top) : h;
  canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
  return { w, h, W, H };
};

/* Auswahl „eins von mehreren“: Eine Pille wandert zum gewählten Knopf. Sie ist das ::after der Gruppe, hier wird nur ihre Lage gesetzt.
   Anteile statt Pixel: So stimmt sie auch im vergrößerten Bedienfeld am Beamer. */
for (const gruppe of document.querySelectorAll('.beispiele, .wahl, .auswahl')) {
  const gewaehlt = () => gruppe.querySelector('.knopf[aria-pressed="true"]:not(:disabled)');
  let vorher = null;
  const setze = (bewegt) => {
    const b = gruppe.offsetWidth, h = gruppe.offsetHeight, k = gewaehlt();
    if (!b || !h) { vorher = null; return; }
    const s = gruppe.style;
    if (k) {
      // Nach einer Lücke (eigener Term, anderer Wert) erscheint sie am neuen Platz, statt von irgendwoher zu kommen.
      gruppe.classList.toggle('pille-ruht', !bewegt || !vorher);
      s.setProperty('--po', `${(k.offsetTop / h) * 100}%`);
      s.setProperty('--pl', `${(k.offsetLeft / b) * 100}%`);
      s.setProperty('--pr', `${(1 - (k.offsetLeft + k.offsetWidth) / b) * 100}%`);
      s.setProperty('--pu', `${(1 - (k.offsetTop + k.offsetHeight) / h) * 100}%`);
    }
    s.setProperty('--pa', k ? 1 : 0);
    vorher = k;
  };
  new MutationObserver(() => { if (gewaehlt() !== vorher) setze(true); })
    .observe(gruppe, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'disabled'] });
  new ResizeObserver(() => setze(false)).observe(gruppe);
}
