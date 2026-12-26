/* Meldet die Rahmenseite app/ „Vollbild“, liegt oben links ihr X-Knopf über dem Applet.
   Elemente mit der Klasse „ecke-frei“ rücken dann zur Seite (shared/applet.css). */
addEventListener('message', (ev) => {
  if (window.parent === window || ev.source !== window.parent || !ev.data || ev.data.typ !== 'vollbild') return;
  document.documentElement.classList.toggle('vollbild', ev.data.an === true);
});
