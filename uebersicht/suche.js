/* Suche und Filter, ohne Bezug zur Oberfläche. */
(function (root) {
  'use strict';
  const GEWICHT = { titel: 5, schlagwoerter: 4, thema: 3, kurz: 2, autor: 1, stufen: 1 };

  /* Zwei Formen je Text: ä → ae und ä → a. So treffen „schueler“, „schuler“ und „schüler“. */
  function formen(text) {
    const klein = String(text).normalize('NFC').toLowerCase().replace(/ß/g, 'ss');
    const glatt = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    return [glatt(klein.replace(/[äöü]/g, (u) => ({ ä: 'ae', ö: 'oe', ü: 'ue' })[u])), glatt(klein)];
  }
  function woerter(eingabe) {
    const [a, b] = formen(eingabe).map((f) => f.split(' ').filter(Boolean));
    return a.map((w, i) => [w, b[i]]);
  }
  // Zahlen zählen nur als ganzes Wort: „1“ soll nicht Klasse 12 finden.
  const enthaelt = (form, w) => (/^\d+$/.test(w) ? ` ${form} `.includes(` ${w} `) : form.includes(w));
  const trifft = (f, w) => enthaelt(f[0], w[0]) || enthaelt(f[1], w[1]);

  function vorbereiten(apps) {
    return apps.map((app) => ({
      app,
      felder: {
        titel: formen(app.titel),
        schlagwoerter: formen(app.schlagwoerter.join(' | ')),
        thema: formen(app.thema),
        kurz: formen(app.kurz),
        autor: formen(app.autor.join(' ')),
        stufen: formen(app.stufen.map((s) => `Klasse ${s} Stufe ${s} Jahrgang ${s} Jahrgangsstufe ${s}`).join(' ')),
      },
    }));
  }

  /* Jedes Wort muss irgendwo vorkommen; mehrere Stufen bedeuten „oder“. */
  function finde(eintraege, eingabe, stufen) {
    const ws = woerter(eingabe), treffer = [];
    for (const { app, felder } of eintraege) {
      if (stufen.length && !app.stufen.some((s) => stufen.includes(s))) continue;
      let punkte = 0, alle = true;
      for (const w of ws) {
        let best = 0;
        for (const f in GEWICHT) if (GEWICHT[f] > best && trifft(felder[f], w)) best = GEWICHT[f];
        if (!best) { alle = false; break; }
        punkte += best;
      }
      if (alle) treffer.push({ app, punkte });
    }
    return treffer.sort((a, b) => b.punkte - a.punkte || a.app.titel.localeCompare(b.app.titel, 'de')).map((t) => t.app);
  }

  /* Schlagwörter, die den Treffer erklären, weil das Wort auf der Karte sonst nicht zu sehen ist. */
  function erklaerung(app, eingabe) {
    const sichtbar = formen(`${app.titel} ${app.kurz} ${app.thema} ${app.autor.join(' ')}`);
    const verdeckt = woerter(eingabe).filter((w) => !trifft(sichtbar, w));
    return app.schlagwoerter.filter((s) => { const f = formen(s); return verdeckt.some((w) => trifft(f, w)); });
  }

  root.Suche = { vorbereiten, finde, erklaerung };
})(typeof window === 'undefined' ? globalThis : window);
