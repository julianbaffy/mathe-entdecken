/* Erste und zweite Ableitung und die besonderen Stellen einer Funktion, numerisch aus den Funktionswerten.
   Analyse.von(f, max) -> { f1, f2, stellen }
   f1(x), f2(x)  Ableitungen; NaN, wo es sie nicht gibt
   stellen       [{ x, null0, extrem, wende, flach, knick }] im Bereich -max bis max, nach x geordnet
                 null0: Nullstelle; extrem: 'hoch' | 'tief' | 'sattel'; wende: [vorher, nachher] als Vorzeichen von f″;
                 flach: f″ ist 0 ohne Vorzeichenwechsel; knick: die Ableitung gibt es dort nicht */
(function (root) {
  'use strict';
  const NAH0 = 1e-7; // Beträge darunter gelten beim Suchen als 0 (Rundungsreste)
  const vz = (v) => (v > NAH0 ? 1 : v < -NAH0 ? -1 : 0);
  const eins = (f, x, h) => (8 * (f(x + h) - f(x - h)) - (f(x + 2 * h) - f(x - 2 * h))) / (12 * h);
  const zwei = (f, x, h) => (270 * (f(x + h) + f(x - h)) - 27 * (f(x + 2 * h) + f(x - 2 * h)) + 2 * (f(x + 3 * h) + f(x - 3 * h)) - 490 * f(x)) / (180 * h * h);
  const einig = (a, b, t) => Math.abs(a - b) <= t * (1 + Math.abs(b));
  // Der Unterschied der einseitigen Steigungen verschwindet bei glatten Stellen mit h, bei einem Knick bleibt er.
  function knick(f, x, h) {
    const y = f(x), luecke = (h) => Math.abs((f(x + h) - y) / h - (y - f(x - h)) / h), a = luecke(h), b = luecke(h / 8);
    return !(b < 1e-3 * (1 + Math.abs((f(x + h) - y) / h)) || b < 0.5 * a);
  }
  // Mit zwei Schrittweiten rechnen; stimmen sie nicht überein (Knick oder Pol in der Nähe), noch kleiner werden.
  function grenzwert(regel, f, x, schritte, genau) {
    let vor = regel(f, x, schritte[0]);
    for (let i = 1; i < schritte.length; i++) {
      const w = regel(f, x, schritte[i]);
      if (Number.isFinite(vor) && einig(vor, w, genau[i - 1])) return vor;
      vor = w;
    }
    return NaN;
  }

  function von(f, max) {
    const f1 = (x) => (Number.isFinite(f(x)) && !knick(f, x, 1e-5) ? grenzwert(eins, f, x, [1e-3, 1e-4, 1e-5, 1e-6], [1e-8, 1e-6, 1e-4]) : NaN);
    const f2 = (x) => (Number.isFinite(f1(x)) && !knick(f1, x, 1e-4) ? grenzwert(zwei, f, x, [1e-2, 2e-3, 4e-4, 1e-4], [1e-6, 1e-4, 1e-2]) : NaN);

    /* Alle Stellen, an denen g null wird oder das Vorzeichen wechselt */
    function nullstellen(g) {
      const s = 0.02, n = Math.round(max / s), r = [];
      let vor = null; // letzte Stelle mit deutlichem Vorzeichen
      let a = null, b = null; // die beiden Werte davor, für Berührstellen
      const glatt = (x, spiel) => {
        // Wo g sehr flach ist (z. B. x⁵ bei 0), ist die Stelle selbst nur grob zu finden, dafür g(q) fast genau 0.
        for (let k = 0; k <= 4; k++) { const q = Number(x.toFixed(k)), w = Math.abs(g(q)), d = Math.abs(q - x); if ((d < spiel && w < 1e-8) || (d < 0.06 && w < 1e-11)) return q; }
        return x;
      };
      const beruehrt = (l, m) => { // kleinster Betrag zwischen l und m
        const w = (x) => { const y = Math.abs(g(x)); return Number.isFinite(y) ? y : Infinity; };
        for (let i = 0; i < 60; i++) { const d = (m - l) / 3; if (w(l + d) <= w(m - d)) m -= d; else l += d; }
        const x = glatt((l + m) / 2, 2e-3);
        if (Math.abs(g(x)) < NAH0) r.push({ x, einfach: false });
      };
      for (let i = -n; i <= n; i++) {
        const x = Number((i * s).toFixed(4)), y = g(x), v = vz(y);
        if (Number.isFinite(y) && v) {
          if (vor && i - vor.i <= 25) {
            if (v !== vor.v) {
              let l = vor.x, m = x;
              for (let k = 0; k < 60; k++) { const q = (l + m) / 2, w = g(q); if (Number.isFinite(w) ? Math.sign(w) === v : q > (vor.x + x) / 2) m = q; else l = q; }
              r.push({ x: glatt((l + m) / 2, 2e-4), einfach: true });
            } else if (i - vor.i > 1) beruehrt(vor.x, x);
            else if (a && b && b.i === i - 1 && a.i === i - 2 && a.v === v && Math.abs(b.y) <= Math.abs(a.y) && Math.abs(b.y) <= Math.abs(y) && Math.abs(b.y) < 0.05 * (1 + Math.abs(y))) beruehrt(a.x, x);
          }
          vor = { i, x, v };
          a = b; b = { i, x, y, v };
        }
      }
      return r;
    }

    const stetig = (x) => Number.isFinite(f(x)) && Math.abs(f(x + 1e-7) - f(x - 1e-7)) < 1e-3;
    const roh = [];
    [f1, f2, f].forEach((g, art) => {
      for (const s of nullstellen(g)) {
        if (!stetig(s.x)) continue; // Polstelle
        const da = roh.find((t) => Math.abs(t.x - s.x) < 2e-3);
        if (!da) roh.push({ x: s.x, einfach: s.einfach, arten: [art] });
        else { da.arten.push(art); if (s.einfach && !da.einfach) { da.x = s.x; da.einfach = true; } }
      }
    });
    roh.sort((p, q) => p.x - q.x);
    const stellen = roh.map((s, i) => {
      const d = Math.min(0.05, ...[roh[i - 1], roh[i + 1]].filter(Boolean).map((t) => Math.abs(t.x - s.x) / 2));
      const [l1, r1, l2, r2] = [f1(s.x - d), f1(s.x + d), f2(s.x - d), f2(s.x + d)].map((v) => Math.sign(Math.abs(v) < 1e-12 ? 0 : v));
      const y1 = f1(s.x), e = { x: s.x, null0: Math.abs(f(s.x)) < 1e-9, extrem: null, wende: null, flach: false, knick: !Number.isFinite(y1) };
      if (s.arten.includes(0) && l1 && r1) e.extrem = l1 > r1 ? 'hoch' : l1 < r1 ? 'tief' : 'sattel';
      if (s.arten.includes(1) && l2 && r2 && !e.knick) { if (l2 !== r2) e.wende = [l2, r2]; else e.flach = true; }
      if (e.extrem === 'sattel' && !e.wende) e.extrem = null;
      return e;
    }).filter((e) => e.null0 || e.extrem || e.wende || e.flach);
    return { f1, f2, stellen };
  }
  root.Analyse = { von };
})(typeof window === 'undefined' ? globalThis : window);
