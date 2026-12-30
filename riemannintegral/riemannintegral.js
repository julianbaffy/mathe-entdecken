(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const N_MAX = 1024;
  // Handy, hoch oder quer: gleiche Bedingung wie in der CSS-Datei
  const handy = matchMedia('(max-width: 680px) and (max-aspect-ratio: 5/6), (max-width: 620px) and (min-height: 501px), (max-width: 560px), (max-height: 500px) and (orientation: landscape)');
  let FUSS;                   // Platz für die Griffe am unteren Rand der Zeichnung, gesetzt in vermesse()
  const DAUMEN = 16;          // halber Reglerknopf: Verlauf und Regler teilen sich die n-Achse
  const F = { tinte: '#18202c', grau: '#505b6b', blau: '#1a5bb8', blauHell: '#b9d3f5', orange: '#b84e05', orangeHell: '#ffcf9e' };
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');

  const BEISPIELE = [
    { term: '1/2x+1', a: 0, b: 4 },
    { term: 'x²', a: 0, b: 2 },
    { term: '1/4x³−x²+3', a: -1, b: 4 },
    { term: 'sin(x)', a: 0, b: 1.5 * Math.PI },
    { term: '√x', a: 0, b: 4 },
    { term: '1/x', a: 1, b: 4 },
  ];

  const ERSTES = 1, START = { n: 4, u: true, o: true, i: false };

  const z = {
    ...START, term: null, a: 0, b: 2,
    sicht: { x0: -1, x1: 3, y0: -1, y1: 5 }, verschoben: false,
    analyse: null, s: null, reihe: [],
    anim: null, spielt: 0,
  };

  /* ---------- Zahlen ---------- */
  function zahl(v, stellen = 3) {
    if (Math.abs(v) >= 1e6) return v.toExponential(3).replace('.', ',').replace('-', '−').replace(/e\+?/, ' · 10^');
    const r = Number(v.toFixed(stellen)) || 0;
    return r.toLocaleString('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: stellen }).replace('-', '−');
  }
  const kurz = (v, st = 2) => String(Number(v.toFixed(st)) || 0).replace('.', ',').replace('-', '−');
  const gleich = (v) => (Math.abs(v - Number(v.toFixed(3))) < 1e-7 ? '=' : '≈');
  function piText(v) {
    const k = Math.round(v / (Math.PI / 12));
    if (Math.abs(v - (k * Math.PI) / 12) > 1e-6) return null;
    if (!k) return '0';
    const ggt = (p, q) => (q ? ggt(q, p % q) : p);
    const g = ggt(Math.abs(k), 12), p = Math.abs(k) / g, q = 12 / g;
    return (k < 0 ? '−' : '') + (p === 1 ? '' : p) + 'π' + (q === 1 ? '' : '/' + q);
  }
  const stelle = (v) => (z.term.trig && piText(v)) || kurz(v);

  /* ---------- Berechnen ---------- */
  const N_REIHE = [];
  for (let n = 1; n <= 32; n++) N_REIHE.push(n);
  for (let k = 41; k <= 80; k++) N_REIHE.push(Math.round(2 ** (k / 8)));

  function rechne() {
    z.anim = null;
    z.analyse = Summen.untersuche(z.term.f, z.a, z.b);
    z.reihe = z.analyse.ok
      ? N_REIHE.map((n) => { const s = Summen.summen(z.term.f, z.a, z.b, n, z.analyse.extrema); return { n, U: s.U, O: s.O }; })
      : [];
    rechneN();
  }
  function rechneN() {
    z.s = z.analyse.ok ? Summen.summen(z.term.f, z.a, z.b, z.n, z.analyse.extrema) : null;
    texte();
    male();
  }

  /* Beim Halbieren gleiten die neuen Streifen von der Höhe ihres alten Streifens zum neuen Wert. */
  function setzeN(n, gleiten) {
    n = Math.max(1, Math.min(N_MAX, Math.round(n)));
    if (n === z.n) return;
    const alt = z.s;
    z.n = n;
    z.anim = null;
    if (z.analyse.ok && gleiten && alt && n === alt.n * 2 && !ruhig.matches) z.anim = { alt, start: performance.now(), dauer: 520 };
    rechneN();
  }

  /* ---------- Texte ---------- */
  const setze = (id, html) => { const e = $(id); if (e._h !== html) { e._h = html; e.innerHTML = html; } };
  function texte() {
    const { s, n } = z, ok = !!s;
    const index = (b) => `<math><msub><mi>${b}</mi><mn>${n}</mn></msub></math>`;
    setze('wertU', z.u && ok ? `${index('U')} <span class="ergebnis">${gleich(s.U)} ${zahl(s.U)}</span>` : index('U'));
    setze('wertO', z.o && ok ? `${index('O')} <span class="ergebnis">${gleich(s.O)} ${zahl(s.O)}</span>` : index('O'));
    const integral = '<math><msubsup><mo>∫</mo><mi>a</mi><mrow><mspace width="0.25em"/><mi>b</mi></mrow></msubsup><mi>f</mi><mo>(</mo><mi>x</mi><mo>)</mo><mspace width="0.15em"/><mi mathvariant="normal">d</mi><mi>x</mi></math>';
    setze('wertI', z.i && ok ? `${integral} <span class="ergebnis">${gleich(z.analyse.integral)} ${zahl(z.analyse.integral)}</span>` : integral);
    $('zeigeU').setAttribute('aria-pressed', z.u);
    $('zeigeO').setAttribute('aria-pressed', z.o);
    $('zeigeI').setAttribute('aria-pressed', z.i);

    setze('anzahl', `<math><mi>n</mi><mo>=</mo></math> ${n}`);
    const dx = (z.b - z.a) / n;
    setze('breite', `Breite ${Math.abs(dx - Number(dx.toFixed(4))) < 1e-9 ? '=' : '≈'} ${kurz(dx, 4)}`);
    setze('abstand', ok ? `<math><msub><mi>O</mi><mn>${n}</mn></msub><mo>−</mo><msub><mi>U</mi><mn>${n}</mn></msub></math> ${gleich(s.O - s.U)} <strong>${zahl(s.O - s.U)}</strong>` : '&nbsp;');
    $('weniger').disabled = n <= 1;
    $('mehr').disabled = n >= N_MAX;
    $('halbieren').disabled = n * 2 > N_MAX;
    $('regler').setAttribute('aria-valuetext', `${n} Streifen`);

    const h = $('hinweis');
    h.hidden = ok;
    if (!ok) h.textContent = z.analyse.grund === 'unbeschraenkt'
      ? 'f ist zwischen a und b nicht beschränkt. Verschiebe a oder b.'
      : 'f ist zwischen a und b nicht überall definiert. Verschiebe a oder b.';

    for (const [id, v, name] of [['grenzeA', z.a, 'a'], ['grenzeB', z.b, 'b']]) {
      setze(id, `${name} = ${stelle(v)}`);
      $(id).setAttribute('aria-valuenow', Number(v.toFixed(4)));
      $(id).setAttribute('aria-valuemin', Number(z.sicht.x0.toFixed(2)));
      $(id).setAttribute('aria-valuemax', Number(z.sicht.x1.toFixed(2)));
      $(id).setAttribute('aria-valuetext', stelle(v));
    }
    $('ansicht').hidden = !z.verschoben;
    standZurueck();
  }
  // Solange nichts verändert ist, gibt es nichts zurückzusetzen.
  function standZurueck() {
    const b = BEISPIELE[ERSTES];
    $('zurueck').disabled = !z.spielt && feld.value === b.term && z.a === b.a && z.b === b.b && Object.keys(START).every((k) => z[k] === START[k]);
  }

  /* ---------- Zeichnen ---------- */
  const graph = $('graph'), verlauf = $('verlauf');
  let g = { w: 0, h: 0, m: 1 }, v = { w: 0, h: 0 }, bild = 0;
  // schaerfe: Die Verlaufskurve liegt im vergrößerten Bedienfeld und braucht entsprechend mehr Bildpunkte.
  function messe(c, schaerfe = 1) {
    const r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 3) * schaerfe;
    const { w, h, W } = c === graph ? zeichenflaeche(c, false) : { w: c.clientWidth || r.width, h: c.clientHeight || r.height, W: c.clientWidth || r.width };
    c.width = Math.round(W * d); c.height = Math.round(h * d);
    const ctx = c.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return { w, h, W, ctx };
  }
  function male() { if (!bild) bild = requestAnimationFrame(zeichne); }

  const X = (x) => ((x - z.sicht.x0) / (z.sicht.x1 - z.sicht.x0)) * g.w;
  const Y = (y) => (g.h - FUSS) * (1 - (y - z.sicht.y0) / (z.sicht.y1 - z.sicht.y0));
  const grenze = (p) => Math.max(-1e4, Math.min(1e4, p));

  function schritt(spanne, px, minPx, pi) {
    const min = (spanne / px) * minPx;
    if (pi) for (const q of [Math.PI / 6, Math.PI / 4, Math.PI / 2, Math.PI, 2 * Math.PI, 4 * Math.PI]) if (q >= min) return q;
    const p = 10 ** Math.floor(Math.log10(min));
    return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= min * 0.999);
  }

  function zeichne(jetzt) {
    bild = 0;
    if (!g.w || !z.term) return;
    let t = 1;
    if (z.anim) {
      t = Math.min(1, Math.max(0, (jetzt - z.anim.start) / z.anim.dauer));
      if (t >= 1) z.anim = null;
    }
    const e = 1 - (1 - t) ** 3;
    maleGraph(e);
    maleVerlauf(e);
    if (z.anim) male();
  }

  function maleGraph(e) {
    const c = g.ctx, m = g.m, { x0, x1, y0, y1 } = z.sicht, ok = !!z.s;
    c.clearRect(0, 0, g.W, g.h);
    c.save();
    c.beginPath(); c.rect(0, 0, g.W, g.h - FUSS); c.clip();
    const n = z.n, dx = (z.b - z.a) / n, alt = z.anim && z.anim.alt;
    const xs = (i) => X(z.a + i * dx), breite = xs(1) - xs(0), null0 = grenze(Y(0));
    const hoehe = (art) => (i) => {
      const ziel = z.s[art][i];
      return alt ? alt[art][i >> 1] + (ziel - alt[art][i >> 1]) * e : ziel;
    };
    const oben = ok && hoehe('hi'), unten = ok && hoehe('lo');

    if (ok) {
      const fuelle = (farbe, h, nimm) => {
        c.fillStyle = farbe;
        c.beginPath();
        for (let i = 0; i < n; i++) {
          const y = h(i);
          if (nimm(y)) { const p = grenze(Y(y)); c.rect(xs(i), Math.min(p, null0), breite, Math.abs(p - null0)); }
        }
        c.fill();
      };
      // Das betragsmäßig größere Rechteck liegt jeweils hinten.
      if (z.o) fuelle(F.orangeHell, oben, (y) => y > 0);
      if (z.u) fuelle(F.blauHell, unten, (y) => y < 0);
      if (z.u) fuelle(F.blauHell, unten, (y) => y > 0);
      if (z.o) fuelle(F.orangeHell, oben, (y) => y < 0);
    }

    // Gitter und Achsen
    const sx = schritt(x1 - x0, g.w, 64 * m, z.term.trig), sy = schritt(y1 - y0, g.h - FUSS, 48 * m);
    c.lineWidth = 1; c.strokeStyle = 'rgba(24,32,44,0.12)';
    c.beginPath();
    const kante = (p) => Math.round(p) + 0.5;
    for (let k = Math.ceil(x0 / sx); X(k * sx) <= g.W; k++) { c.moveTo(kante(X(k * sx)), 0); c.lineTo(kante(X(k * sx)), g.h - FUSS); }
    for (let k = Math.ceil(y0 / sy); k * sy <= y1; k++) { c.moveTo(0, kante(Y(k * sy))); c.lineTo(g.W, kante(Y(k * sy))); }
    c.stroke();

    if (ok) {
      const umriss = (farbe, h) => {
        c.strokeStyle = farbe; c.lineWidth = 1.5 * m; c.lineJoin = 'round';
        const seiten = Math.min(1, Math.max(0, (breite - 3) / 9));
        if (seiten > 0) {
          c.globalAlpha = seiten;
          c.beginPath();
          for (let i = 0; i < n; i++) { const p = grenze(Y(h(i))); c.moveTo(xs(i), null0); c.lineTo(xs(i), p); c.moveTo(xs(i + 1), p); c.lineTo(xs(i + 1), null0); }
          c.stroke();
          c.globalAlpha = 1;
        }
        c.beginPath();
        for (let i = 0; i < n; i++) { const p = grenze(Y(h(i))); c.moveTo(xs(i), p); c.lineTo(xs(i + 1), p); }
        c.stroke();
      };
      if (z.o) umriss(F.orange, oben);
      if (z.u) umriss(F.blau, unten);
    }

    // Integral: schraffierte Fläche zwischen Graph und x-Achse
    if (z.i && ok) {
      const l = X(z.a), r = X(z.b);
      c.save();
      c.beginPath(); c.moveTo(l, null0);
      for (let p = l; p < r; p += 1.5) c.lineTo(p, grenze(Y(z.term.f(x0 + (p / g.w) * (x1 - x0)))));
      c.lineTo(r, grenze(Y(z.term.f(z.b)))); c.lineTo(r, null0); c.closePath();
      c.clip();
      c.strokeStyle = 'rgba(24,32,44,0.5)'; c.lineWidth = 1.25 * m;
      c.beginPath();
      for (let p = -g.h; p < g.w; p += 10 * m) { c.moveTo(p, g.h); c.lineTo(p + g.h, 0); }
      c.stroke();
      c.restore();
    }

    c.strokeStyle = c.fillStyle = F.tinte; c.lineWidth = 1.5 * m;
    const ax = grenze(Y(0)), ay = grenze(X(0)), l = 11 * m;
    c.beginPath(); c.moveTo(0, ax); c.lineTo(g.w - 3, ax); c.moveTo(ay, 3); c.lineTo(ay, g.h - FUSS); c.stroke();
    const spitze = (...p) => { c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
    spitze([g.w - 1, ax], [g.w - 1 - l, ax - l / 2], [g.w - 1 - l, ax + l / 2]);
    spitze([ay, 1], [ay - l / 2, 1 + l], [ay + l / 2, 1 + l]);

    // Grenzen
    c.lineWidth = 2 * m;
    c.beginPath();
    for (const x of [z.a, z.b]) { c.moveTo(X(x), Math.min(ax, grenze(Y(z.term.f(x)) || ax))); c.lineTo(X(x), g.h); }
    c.stroke();

    // Graph
    c.lineWidth = 3 * m; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath();
    let stift = false, vor = 0;
    for (let p = 0; p <= g.W; p += 1) {
      const y = Y(z.term.f(x0 + (p / g.w) * (x1 - x0)));
      if (!Number.isFinite(y)) { stift = false; continue; }
      const q = grenze(y), sprung = stift && Math.abs(q - vor) > 2 * g.h && (q < 0) !== (vor < 0);
      if (stift && !sprung) c.lineTo(p, q); else c.moveTo(p, q);
      stift = true; vor = q;
    }
    c.stroke();

    // Stellen, an denen Minimum und Maximum angenommen werden
    if (ok && !z.anim && breite > 26 * m) {
      const punkt = (x, y, farbe) => { c.beginPath(); c.arc(X(x), Y(y), 5 * m, 0, 7); c.fillStyle = farbe; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5 * m; c.stroke(); };
      for (let i = 0; i < n; i++) {
        if (z.o) punkt(z.s.hiX[i], z.s.hi[i], F.orange);
        if (z.u) punkt(z.s.loX[i], z.s.lo[i], F.blau);
      }
    }
    c.restore();

    // Zahlen an den Achsen
    c.font = `500 ${15 * m}px system-ui, -apple-system, sans-serif`;
    c.fillStyle = F.tinte; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4 * m; c.lineJoin = 'round';
    const schreibe = (s, x, y) => { c.strokeText(s, x, y); c.fillText(s, x, y); };
    const st = (s) => Math.max(0, Math.ceil(-Math.log10(s) - 1e-9));
    const zx = Math.max(4, Math.min(g.h - FUSS - (handy.matches ? 13 : 22 * m), ax + 7 * m));
    c.textAlign = 'center'; c.textBaseline = 'top';
    for (let k = Math.ceil(x0 / sx); k * sx <= x1; k++) {
      const p = X(k * sx);
      const frei = Math.min(Math.abs(p - X(z.a)), Math.abs(p - X(z.b))) > 16 * m; // dort steht der Wert schon am Griff
      if (k && frei && p > 18 * m && p < g.w - 34 * m) schreibe((z.term.trig && piText(k * sx)) || kurz(k * sx, st(sx)), p, zx);
    }
    const links = ay < 44 * m;
    const zy = links ? Math.max(6 * m, ay + 8 * m) : Math.min(g.w - 6 * m, ay - 8 * m);
    c.textAlign = links ? 'left' : 'right'; c.textBaseline = 'middle';
    for (let k = Math.ceil(y0 / sy); k * sy <= y1; k++) {
      const p = Y(k * sy);
      if (k && p > 28 * m && p < g.h - FUSS - 12 * m) schreibe(kurz(k * sy, st(sy)), zy, p);
    }
    c.font = `italic 500 ${18 * m}px system-ui, -apple-system, sans-serif`;
    c.textAlign = 'center';
    const amGriff = Math.min(Math.abs(g.w - 12 * m - X(z.a)), Math.abs(g.w - 12 * m - X(z.b))) < 12 * m;
    if (ax > 0 && ax < g.h - FUSS && !amGriff) schreibe('x', g.w - 12 * m, zx + 8 * m);
    if (ay > 24 * m && ay < g.w) schreibe('y', ay - 16 * m, 12 * m);

    // Der Funktionsterm weicht der y-Achse und ihren Zahlen aus.
    const name = $('funktionsname');
    name.style.transform = ay > -8 && ay - 52 * m < name.offsetLeft + name.offsetWidth ? `translateX(${Math.max(0, ay + (links ? 40 * m : 0))}px)` : '';

    const A = $('grenzeA'), B = $('grenzeB');
    // Ganz aus dem Bild geschobene Griffe bleiben am Rand erreichbar.
    const halte = (p, el) => Math.max(0, Math.min(g.w - el.offsetWidth, p));
    A.style.transform = `translateX(${halte(X(z.a) + 1 - A.offsetWidth, A)}px)`;
    B.style.transform = `translateX(${halte(X(z.b) - 1, B)}px)`;
  }

  function maleVerlauf(e) {
    const c = v.ctx;
    c.clearRect(0, 0, v.w, v.h);
    const fuss = 22, kopf = 10, h = v.h - fuss;
    const px = (n) => DAUMEN + (Math.log2(n) / 10) * (v.w - 2 * DAUMEN);
    const nZeig = z.anim ? z.n / 2 ** (1 - e) : z.n;
    if (document.activeElement !== $('regler') || !regelt) $('regler').value = Math.log2(nZeig) * 100;

    c.font = '500 13px system-ui, -apple-system, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'bottom';
    c.lineWidth = 1;
    for (const n of [1, 4, 16, 64, 256, 1024]) {
      c.strokeStyle = '#d5dbe3';
      c.beginPath(); c.moveTo(kanteV(px(n)), kopf); c.lineTo(kanteV(px(n)), h); c.stroke();
      c.fillStyle = F.grau;
      c.fillText(n, Math.min(px(n), v.w - 15), v.h);
    }
    if (!z.s) return;
    let lo = Infinity, hi = -Infinity;
    for (const r of z.reihe) { lo = Math.min(lo, r.U); hi = Math.max(hi, r.O); }
    if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
    const py = (w) => kopf + (h - kopf - 6) * (1 - (w - lo) / (hi - lo));

    if (z.i) {
      const y = py(z.analyse.integral);
      c.strokeStyle = F.tinte; c.lineWidth = 1.5; c.setLineDash([6, 5]);
      c.beginPath(); c.moveTo(0, y); c.lineTo(v.w, y); c.stroke(); c.setLineDash([]);
    }
    c.strokeStyle = F.tinte; c.lineWidth = 2;
    c.beginPath(); c.moveTo(px(nZeig), kopf - 6); c.lineTo(px(nZeig), h); c.stroke();
    const kurve = (art, farbe) => {
      c.strokeStyle = c.fillStyle = farbe; c.lineWidth = 2; c.lineJoin = 'round';
      c.beginPath();
      z.reihe.forEach((r, i) => (i ? c.lineTo(px(r.n), py(r[art])) : c.moveTo(px(r.n), py(r[art]))));
      c.stroke();
      const wert = z.anim ? z.anim.alt[art] + (z.s[art] - z.anim.alt[art]) * e : z.s[art];
      c.beginPath(); c.arc(px(nZeig), py(wert), 6, 0, 7); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    };
    if (z.o) kurve('O', F.orange);
    if (z.u) kurve('U', F.blau);
  }
  const kanteV = (p) => Math.round(p) + 0.5;

  /* ---------- Ansicht ---------- */
  function passendeSicht() {
    const l = Math.min(z.a, 0), r = Math.max(z.b, 0), w = r - l;
    const s = { x0: l - 0.22 * w, x1: r + 0.22 * w };
    return Object.assign(s, passendeHoehe());
  }
  function passendeHoehe() {
    const w = z.b - z.a, werte = [];
    for (let i = 0; i <= 300; i++) { const y = z.term.f(z.a + (w * i) / 300); if (Number.isFinite(y)) werte.push(y); }
    werte.sort((p, q) => p - q);
    const rand = z.analyse.ok ? 0 : Math.floor(werte.length * 0.08); // Polstellen nicht mit einpassen
    let y0 = Math.min(0, werte.length ? werte[rand] : -1), y1 = Math.max(0, werte.length ? werte[werte.length - 1 - rand] : 1);
    if (y1 - y0 < 1e-9) y1 = 1;
    const d = y1 - y0;
    return { y0: y0 - (y0 < 0 ? 0.15 : 0.12) * d, y1: y1 + 0.24 * d };
  }
  let fahrt = 0;
  function fahre(ziel) {
    cancelAnimationFrame(fahrt);
    const von = { ...z.sicht }, start = performance.now();
    if (ruhig.matches) { z.sicht = ziel; texte(); male(); return; }
    (function schrittweise(jetzt) {
      const t = Math.min(1, Math.max(0, (jetzt - start) / 280)), e = 1 - (1 - t) ** 3;
      for (const k in ziel) z.sicht[k] = von[k] + (ziel[k] - von[k]) * e;
      male();
      if (t < 1) fahrt = requestAnimationFrame(schrittweise); else texte();
    })(start);
  }
  function hoeheBeiBedarf() {
    if (!z.s) return;
    let lo = 0, hi = 0;
    const s = Summen.summen(z.term.f, z.a, z.b, 1, z.analyse.extrema);
    lo = Math.min(lo, s.lo[0]); hi = Math.max(hi, s.hi[0]);
    if (lo < z.sicht.y0 || hi > z.sicht.y1) fahre({ x0: z.sicht.x0, x1: z.sicht.x1, ...passendeHoehe() });
  }

  /* Verschieben mit einem Finger, Zoomen mit zweien oder dem Mausrad */
  const finger = new Map();
  graph.addEventListener('pointerdown', (ev) => {
    if (finger.size >= 2) return;
    cancelAnimationFrame(fahrt);
    graph.setPointerCapture(ev.pointerId);
    finger.set(ev.pointerId, { x: ev.offsetX, y: ev.offsetY });
  });
  graph.addEventListener('pointermove', (ev) => {
    if (!finger.has(ev.pointerId)) return;
    const mitte = () => { const p = [...finger.values()]; const q = p[1] || p[0]; return { x: (p[0].x + q.x) / 2, y: (p[0].y + q.y) / 2, d: Math.hypot(p[0].x - q.x, p[0].y - q.y) }; };
    const vor = mitte();
    finger.set(ev.pointerId, { x: ev.offsetX, y: ev.offsetY });
    const nach = mitte();
    zoome(vor.x, vor.y, nach.x, nach.y, finger.size > 1 && vor.d > 10 && nach.d > 10 ? vor.d / nach.d : 1);
  });
  for (const art of ['pointerup', 'pointercancel']) graph.addEventListener(art, (ev) => finger.delete(ev.pointerId));
  graph.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    cancelAnimationFrame(fahrt);
    zoome(ev.offsetX, ev.offsetY, ev.offsetX, ev.offsetY, Math.exp(Math.max(-60, Math.min(60, ev.deltaY)) * 0.003));
  }, { passive: false });
  function zoome(px, py, qx, qy, k) {
    if (!g.w || g.h <= FUSS) return;
    const s = z.sicht, w = s.x1 - s.x0, h = s.y1 - s.y0, H = g.h - FUSS;
    if (w * k < 0.02 || w * k > 1e4 || h * k < 1e-3 || h * k > 1e7) k = 1;
    const x = s.x0 + (px / g.w) * w, y = s.y1 - (py / H) * h;
    s.x0 = x - (qx / g.w) * w * k; s.x1 = s.x0 + w * k;
    s.y1 = y + (qy / H) * h * k; s.y0 = s.y1 - h * k;
    if (!z.verschoben) { z.verschoben = true; texte(); }
    male();
  }
  $('ansicht').addEventListener('click', () => { z.verschoben = false; fahre(passendeSicht()); texte(); });

  /* ---------- Grenzen ziehen ---------- */
  const raster = () => (z.term.trig ? Math.PI / 12 : 0.1);
  function setzeGrenze(name, wert) {
    const r = raster();
    let w = Math.round(wert / r) * r;
    if (!z.term.trig) w = Number(w.toFixed(6));
    if (name === 'a') w = Math.min(w, z.b - r); else w = Math.max(w, z.a + r);
    if (!z.term.trig) w = Number(w.toFixed(6));
    if (Math.abs(w - z[name]) < 1e-9) return;
    z[name] = w;
    rechne();
  }
  for (const [id, name] of [['grenzeA', 'a'], ['grenzeB', 'b']]) {
    const el = $(id);
    let zug = null;
    el.addEventListener('pointerdown', (ev) => {
      if (zug) return;
      ev.preventDefault();
      halt();
      cancelAnimationFrame(fahrt);
      el.setPointerCapture(ev.pointerId);
      zug = { id: ev.pointerId, versatz: ev.clientX - X(z[name]) };
      el.classList.add('zieht');
    });
    el.addEventListener('pointermove', (ev) => {
      if (!zug || ev.pointerId !== zug.id) return;
      const p = Math.max(0, Math.min(g.w, ev.clientX - zug.versatz));
      setzeGrenze(name, z.sicht.x0 + (p / g.w) * (z.sicht.x1 - z.sicht.x0));
    });
    for (const art of ['pointerup', 'pointercancel']) el.addEventListener(art, (ev) => {
      if (!zug || ev.pointerId !== zug.id) return;
      zug = null;
      el.classList.remove('zieht');
      hoeheBeiBedarf();
    });
    el.addEventListener('keydown', (ev) => {
      const r = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key];
      if (!r) return;
      ev.preventDefault();
      halt();
      setzeGrenze(name, z[name] + r * raster());
    });
  }

  /* ---------- Streifenzahl ---------- */
  let regelt = false;
  const regler = $('regler');
  regler.addEventListener('input', () => { halt(); regelt = true; setzeN(2 ** (regler.value / 100)); });
  regler.addEventListener('change', () => { regelt = false; male(); });
  regler.addEventListener('keydown', (ev) => {
    const r = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key];
    if (r) { ev.preventDefault(); halt(); setzeN(z.n + r); }
  });
  $('weniger').addEventListener('click', () => { halt(); setzeN(z.n - 1); });
  $('mehr').addEventListener('click', () => { halt(); setzeN(z.n + 1); });
  $('halbieren').addEventListener('click', () => { halt(); setzeN(z.n * 2, true); });

  function halt() {
    clearTimeout(z.spielt);
    z.spielt = 0;
    $('spielText').textContent = 'Abspielen';
    $('symbol').setAttribute('d', 'M5 3l12 7-12 7z');
    standZurueck();
  }
  function weiter() {
    if (z.n * 2 > N_MAX) return halt();
    setzeN(z.n * 2, true);
    z.spielt = setTimeout(weiter, 1200);
  }
  $('spielen').addEventListener('click', () => {
    if (z.spielt) return halt();
    $('spielText').textContent = 'Anhalten';
    $('symbol').setAttribute('d', 'M4 3h4v14H4zM12 3h4v14h-4z');
    if (z.n * 2 > N_MAX) setzeN(1);
    z.spielt = setTimeout(weiter, 350);
    standZurueck();
  });

  for (const [id, k] of [['zeigeU', 'u'], ['zeigeO', 'o'], ['zeigeI', 'i']]) {
    $(id).addEventListener('click', () => { z[k] = !z[k]; texte(); male(); });
  }

  /* ---------- Funktion wählen und eingeben ---------- */
  const feld = $('term');
  function uebernimm(term) {
    halt();
    z.term = term;
    setze('funktionsname', `<math><mi>f</mi><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo>${term.mathml}</math>`);
    rechne();
    z.verschoben = false;
    z.sicht = passendeSicht();
    texte();
  }
  function markiere(i) {
    [...$('beispiele').children].forEach((k, j) => k.setAttribute('aria-pressed', i === j));
  }
  function beispiel(i) {
    const b = BEISPIELE[i];
    feld.value = b.term;
    $('fehler').hidden = true;
    z.a = b.a; z.b = b.b;
    uebernimm(Term.parse(b.term));
    markiere(i);
  }
  BEISPIELE.forEach((b, i) => {
    const k = document.createElement('button');
    k.className = 'knopf';
    k.innerHTML = `<math displaystyle="true">${Term.parse(b.term).mathml}</math>`;
    k.addEventListener('click', () => beispiel(i));
    $('beispiele').append(k);
  });

  let fehlerUhr = 0;
  function lies(sofort) {
    clearTimeout(fehlerUhr);
    try {
      const t = Term.parse(feld.value);
      $('fehler').hidden = true;
      markiere(-1);
      uebernimm(t);
      return true;
    } catch (err) {
      const zeige = () => { $('fehler').textContent = err.message; $('fehler').hidden = false; };
      if (sofort) zeige(); else fehlerUhr = setTimeout(zeige, 1200);
      return false;
    }
  }
  feld.addEventListener('input', () => { lies(false); standZurueck(); });
  $('zurueck').addEventListener('click', () => {
    if ($('zurueck').matches(':focus-visible')) $('regler').focus({ preventScroll: true });
    Object.assign(z, START);
    beispiel(ERSTES);
  });

  const loeschen = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10a1 1 0 011 1v10a1 1 0 01-1 1H7l-5-6zM9.5 7.5l5 5M14.5 7.5l-5 5"/></svg>';
  const m = (s) => `<math>${s}</math>`;
  // [Beschriftung, einzufügender Text, Schreibmarke zurück, Ansage]
  const TASTEN = [
    ['7', '7'], ['8', '8'], ['9', '9'], ['(', '('], [')', ')'], [loeschen, null, 0, 'Löschen'],
    ['4', '4'], ['5', '5'], ['6', '6'], ['+', '+', 0, 'plus'], ['−', '−', 0, 'minus'], [m('<mi>x</mi>'), 'x'],
    ['1', '1'], ['2', '2'], ['3', '3'], ['·', '·', 0, 'mal'], [':', '/', 0, 'geteilt durch'], [m('<msup><mi>x</mi><mn>2</mn></msup>'), '²', 0, 'hoch zwei'],
    ['0', '0'], [',', ',', 0, 'Komma'], ['π', 'π'], ['e', 'e'], ['√', '√(', 0, 'Wurzel'], [m('<msup><mi>x</mi><mi>n</mi></msup>'), '^', 0, 'hoch'],
    ['sin', 'sin('], ['cos', 'cos('], ['ln', 'ln('], ['|x|', '||', 1, 'Betrag'],
  ];
  TASTEN.forEach(([text, ein, zurueck, ansage], i) => {
    const k = document.createElement('button');
    k.type = 'button';
    k.className = 'knopf' + (i % 6 > 2 || i > 23 ? ' zeichen' : '');
    k.innerHTML = text;
    if (ansage) k.setAttribute('aria-label', ansage);
    k.addEventListener('click', () => {
      let s = feld.selectionStart, e = feld.selectionEnd;
      if (ein === null) { if (s === e && s > 0) s--; feld.setRangeText('', s, e, 'end'); }
      else {
        feld.setRangeText(ein, s, e, 'end');
        if (zurueck) { const p = feld.selectionEnd - zurueck; feld.setSelectionRange(p, p); }
      }
      feld.scrollLeft = feld.selectionEnd === feld.value.length ? feld.scrollWidth : feld.scrollLeft;
      lies(false); standZurueck();
    });
    $('tastatur').append(k);
  });
  const fertig = document.createElement('button');
  fertig.type = 'button';
  fertig.className = 'knopf haupt fertig';
  fertig.textContent = 'Fertig';
  $('tastatur').append(fertig);

  // Der Fokus bleibt im Feld, während die eigenen Tasten getippt werden.
  for (const art of ['pointerdown', 'mousedown']) $('tastatur').addEventListener(art, (ev) => ev.preventDefault());
  function tastatur(auf) {
    $('tastatur').hidden = !auf;
    $('beispiele').hidden = auf;
  }
  function schliesse() {
    try { Term.parse(feld.value); } catch (err) { lies(true); }
    feld.blur();
    tastatur(false);
  }
  feld.addEventListener('focus', () => tastatur(true));
  fertig.addEventListener('click', schliesse);
  feld.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === 'Escape') schliesse(); });
  document.addEventListener('pointerdown', (ev) => { if (!$('tastatur').hidden && !$('funktion').contains(ev.target)) schliesse(); });

  /* ---------- Start ---------- */
  beispiel(ERSTES);
  function vermesse() {
    // Ab iPad-Größe wächst alles mit, damit es am Beamer lesbar bleibt.
    const m = Math.max(1, Math.min(1.8, innerWidth / 1180, innerHeight / 720));
    document.documentElement.style.setProperty('--m', m.toFixed(3));
    FUSS = (handy.matches ? 48 : 60) * m;
    g = { ...messe(graph), m };
    v = messe(verlauf, m);
    cancelAnimationFrame(bild);
    bild = 0;
    zeichne(performance.now());
  }
  vermesse();
  const beobachter = new ResizeObserver(vermesse);
  beobachter.observe(graph.parentElement);
  beobachter.observe(verlauf);
})();
