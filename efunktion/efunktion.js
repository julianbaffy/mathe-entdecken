(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const F = { tinte: '#18202c', f: '#00756a', fs: '#1a5bb8', t: '#b84e05' };
  const MIN = 0.1, MAX = 5;
  const MITTE = { x: -0.8, y: 2.3, zoom: 1 };
  const START = { a: 2, basis: false, tangente: false };
  const z = { ...START, sicht: { ...MITTE }, lauf: null };

  /* ---------- Zahlen und Terme ---------- */
  const istE = () => z.a === Math.E;
  const zeigtE = () => istE() && z.basis; // Der Buchstabe e erscheint nur mit gewählter Basis e.
  const deutsch = (t) => t.replace('.', ',').replace('-', '−');
  // Während der Animation immer zwei Stellen, sonst zappelt die Anzeige.
  const zahl = (v) => deutsch(z.lauf ? v.toFixed(2) : String(Number(v.toFixed(2)) || 0));
  const aText = () => (istE() ? '2,718' : zahl(z.a));
  const exakt = () => zeigtE() || z.a === 1; // sonst ist der Faktor ln(a) gerundet
  const mn = (t) => (t[0] === '−' ? `<mo form="prefix">−</mo><mn>${t.slice(1)}</mn>` : `<mn>${t}</mn>`);
  const hoch = (basis, exponent) => `<msup>${basis}<mrow>${exponent}</mrow></msup>`;
  const E = '<mi>e</mi>', X = '<mi>x</mi>';

  function terme() {
    const k = Math.log(z.a), basisA = `<mn>${aText()}</mn>`;
    const ln = `<mrow><mi>ln</mi><mo stretchy="false">(</mo><mn>${aText()}</mn><mo stretchy="false">)</mo></mrow>`;
    const mal = '<mo>⋅</mo>', gleich = exakt() ? '<mo>=</mo>' : '<mo>≈</mo>';
    const kopf = (n) => `${n}<mo stretchy="false">(</mo>${X}<mo stretchy="false">)</mo>`;
    const fs = '<mrow><mi>f</mi><mo lspace="0.06em" rspace="0">′</mo></mrow>';
    let f, ab;
    if (zeigtE()) { f = hoch(E, X); ab = `<mo>=</mo>${f}`; }
    else if (z.basis) { f = hoch(E, ln + mal + X); ab = `<mo>=</mo>${ln}${mal}${f}`; }
    else { f = hoch(basisA, X); ab = `${gleich}${mn(zahl(k))}${mal}${f}`; }
    $('term-f').innerHTML = `<math>${kopf('<mi>f</mi>')}<mo>=</mo>${f}</math>`;
    $('term-fs').innerHTML = `<math>${kopf(fs)}${ab}</math>`;
    const steigung = istE() ? X : z.a === 1 ? '' : mn(zahl(k)) + X;
    $('term-t').innerHTML = `<math>${kopf('<mi>t</mi>')}${gleich}${steigung}${steigung ? '<mo>+</mo>' : ''}<mn>1</mn></math>`;
    $('term-t').hidden = !z.tangente;
    // Mit Basis e steht beim Treffer dabei, wie groß e ist und warum der Faktor ln(a) wegfällt.
    $('treffer').hidden = !zeigtE();
    $('treffer').innerHTML = `<math>${E}<mo>≈</mo><mn>2,718</mn></math><math><mi>ln</mi><mo stretchy="false">(</mo>${E}<mo stretchy="false">)</mo><mo>=</mo><mn>1</mn></math>`;
  }
  function befund() {
    const k = zahl(Math.log(z.a)), ca = exakt() ? '' : 'etwa ';
    if (istE()) return z.tangente ? 'f′ und f sind gleich. Die Tangente hat die Steigung 1.' : 'f′ und f sind gleich.';
    if (z.a === 1) return 'f ist konstant, also ist f′ überall 0.';
    const t = `f′ ist das ${ca ? 'etwa ' : ''}${k}‑Fache von f.`;
    return z.tangente ? `${t} Die Tangente hat die Steigung f′(0) ≈ ${k}.` : t;
  }
  const beschreibung = () => `a gleich ${zeigtE() ? 'e, ungefähr 2,718' : aText()}. ${zeigtE() ? 'ln von e ist 1. ' : ''}${befund()}`.replace(/−/g, 'minus ').replace(/′/g, ' Strich').replace('≈', 'ungefähr gleich');

  const symbol = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
  function texte() {
    terme();
    $('befund').textContent = befund();
    $('wert').innerHTML = `<math><mi>a</mi><mo>=</mo>${zeigtE() ? E : ''}</math> ${zeigtE() ? '' : aText()}`;
    $('regler').value = z.a;
    $('regler').setAttribute('aria-valuetext', zeigtE() ? 'e, ungefähr 2,718' : aText());
    $('weniger').disabled = z.a <= MIN;
    $('mehr').disabled = z.a >= MAX;
    $('basis').setAttribute('aria-pressed', z.basis);
    $('tangente').setAttribute('aria-pressed', z.tangente);
    $('zurueck').disabled = !z.lauf && Object.keys(START).every((k) => z[k] === START[k]);
    if (!z.lauf) graph.setAttribute('aria-label', `Graphen von f und f′. ${beschreibung()}`);
    merke();
  }
  function spielknopf() {
    $('spielen').innerHTML = z.lauf ? `${symbol('M5 4h3.5v12H5zM11.5 4H15v12h-3.5z')}Anhalten` : `${symbol('M6 3.5v13l10.5-6.5z')}Abspielen`;
  }

  /* ---------- Adresse ---------- */
  // Die Einstellung steht in der Adresse: Sie übersteht das Neuladen und lässt sich als Link weitergeben.
  let merkUhr = 0;
  function merke() {
    clearTimeout(merkUhr);
    merkUhr = setTimeout(() => {
      const t = [];
      if (z.a !== START.a) t.push(`a=${istE() ? 'e' : Number(z.a.toFixed(2))}`);
      if (z.basis) t.push('basis=e');
      if (z.tangente) t.push('tangente=1');
      const hash = t.length ? '#' + t.join('&') : '';
      try { history.replaceState(null, '', hash || location.pathname + location.search); } catch { /* ohne Adresse weiter */ }
      if (window.parent !== window) window.parent.postMessage({ typ: 'adresse', hash }, '*'); // Rahmenseite app/ übernimmt die Einstellung
    }, 300);
  }
  // 2,72 gilt als Treffer: Dann wird mit dem genauen Wert von e gerechnet.
  const passend = (v) => { const r = Number(v.toFixed(2)); return r === 2.72 ? Math.E : Math.max(MIN, Math.min(MAX, r)); };
  function lies() {
    const t = new URLSearchParams(location.hash.slice(1)), a = parseFloat((t.get('a') || '').replace(',', '.'));
    z.a = t.get('a') === 'e' ? Math.E : Number.isFinite(a) ? passend(a) : START.a;
    z.basis = t.get('basis') === 'e';
    z.tangente = t.get('tangente') === '1';
  }

  /* ---------- Zeichnen ---------- */
  const graph = $('graph');
  let g = { w: 0, h: 0, u: 1, m: 1 }, takt = 0;

  function messe() {
    // Ab iPad-Größe wächst alles mit, damit es am Beamer lesbar bleibt.
    const m = Math.max(1, Math.min(1.8, innerWidth / 1180, innerHeight / 720));
    document.documentElement.style.setProperty('--m', m.toFixed(3));
    const { w, h, W, H } = zeichenflaeche(graph), dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (!w || !h) return;
    graph.width = Math.round(W * dpr); graph.height = Math.round(H * dpr);
    const c = graph.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    g = { w, h, W, H, c, m, u: g.u };
    zeichne();
  }
  function male() { if (!takt) takt = requestAnimationFrame(zeichne); }
  const px = (x) => g.w / 2 + (x - z.sicht.x) * g.u;
  const py = (y) => g.h / 2 - (y - z.sicht.y) * g.u;
  const xBei = (p) => (p - g.w / 2) / g.u + z.sicht.x;

  function zeichne() {
    cancelAnimationFrame(takt);
    takt = 0;
    if (!g.w) return;
    g.u = Math.min(g.w / 11, g.h / 8.2) * z.sicht.zoom;
    const c = g.c, m = g.m, k = Math.log(z.a);
    c.clearRect(0, 0, g.W, g.H);
    c.lineJoin = c.lineCap = 'round';
    const st = achsen(c);
    kurve(c, (x) => z.a ** x, F.f, 5 * m);
    // Bei a = e liegt f′ genau auf f: gestrichelt sind beide zu sehen.
    if (istE()) c.setLineDash([12 * m, 14 * m]);
    kurve(c, (x) => k * z.a ** x, F.fs, (istE() ? 5 : 2.5) * m);
    c.setLineDash([]);
    if (z.tangente) {
      kurve(c, (x) => k * x + 1, F.t, 2.5 * m);
      punkt(c, 0, 1, F.t);
      punkt(c, 0, k, F.fs);
    }
    achsenzahlen(c, st); // zuletzt, damit keine Zahl durchgestrichen wird
  }
  function kurve(c, fn, farbe, breite) {
    c.strokeStyle = farbe; c.lineWidth = breite;
    c.beginPath();
    for (let i = 0; i <= g.W; i += 0.5) {
      const y = Math.max(-1e4, Math.min(1e4, py(fn(xBei(i)))));
      if (i) c.lineTo(i, y); else c.moveTo(i, y);
    }
    c.stroke();
  }
  function punkt(c, x, y, farbe) {
    c.beginPath(); c.arc(px(x), py(y), 7 * g.m, 0, 7);
    c.fillStyle = farbe; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2 * g.m; c.stroke();
  }
  function teilung(minPx) {
    const min = (minPx * g.m) / g.u, p = 10 ** Math.floor(Math.log10(min));
    return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= min * 0.999);
  }
  const vielfache = (von, bis, s) => { const l = []; for (let k = Math.ceil(von / s); k * s <= bis; k++) l.push(k); return l; };

  function achsen(c) {
    const s = teilung(50), kante = (p) => Math.round(p) + 0.5, l = 11 * g.m;
    const st = { s, kx: vielfache(xBei(0), xBei(g.W), s), ky: vielfache(z.sicht.y - (g.H - g.h / 2) / g.u, z.sicht.y + g.h / 2 / g.u, s) };
    c.strokeStyle = 'rgba(24,32,44,0.12)'; c.lineWidth = 1;
    c.beginPath();
    for (const k of st.kx) { c.moveTo(kante(px(k * s)), 0); c.lineTo(kante(px(k * s)), g.H); }
    for (const k of st.ky) { c.moveTo(0, kante(py(k * s))); c.lineTo(g.W, kante(py(k * s))); }
    c.stroke();
    c.strokeStyle = c.fillStyle = F.tinte; c.lineWidth = 1.5 * g.m;
    const ax = py(0), ay = px(0);
    const spitze = (...p) => { c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
    if (ax > -20 && ax < g.h + 20) { c.beginPath(); c.moveTo(0, ax); c.lineTo(g.w - 3, ax); c.stroke(); spitze([g.w - 1, ax], [g.w - 1 - l, ax - l / 2], [g.w - 1 - l, ax + l / 2]); }
    if (ay > -20 && ay < g.w + 20) { c.beginPath(); c.moveTo(ay, g.H); c.lineTo(ay, 3); c.stroke(); spitze([ay, 1], [ay - l / 2, 1 + l], [ay + l / 2, 1 + l]); }
    return st;
  }
  function achsenzahlen(c, st) {
    const m = g.m, stellen = Math.max(0, Math.ceil(-Math.log10(st.s) - 1e-9));
    const schreibe = (t, x, y, al) => {
      c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = F.tinte;
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4 * m;
      c.strokeText(t, x, y); c.fillText(t, x, y);
    };
    const text = (k) => deutsch(String(Number((k * st.s).toFixed(stellen))));
    c.font = `500 ${15 * m}px system-ui, -apple-system, sans-serif`;
    // Liegt eine Achse außerhalb des Bildes, stehen ihre Zahlen am Rand.
    const y = Math.max(12 * m, Math.min(g.h - 14 * m, py(0) + 16 * m));
    for (const k of st.kx) { const x = px(k * st.s); if (k && x > 14 * m && x < g.w - 30 * m) schreibe(text(k), x, y, 'center'); }
    // Rechts der y-Achse steigen die Kurven meist an, links ist mehr Platz.
    const links = px(0) < 48 * m, x = links ? Math.max(6 * m, px(0) + 10 * m) : Math.min(g.w - 6 * m, px(0) - 12 * m);
    for (const k of st.ky) { const yk = py(k * st.s); if (k && yk > 28 * m && yk < g.h - 12 * m) schreibe(text(k), x, yk, links ? 'left' : 'right'); }
    c.font = `italic 500 ${18 * m}px system-ui, -apple-system, sans-serif`;
    if (py(0) > 0 && py(0) < g.h - 20 * m) schreibe('x', g.w - 12 * m, py(0) + 17 * m, 'center');
    if (px(0) > 24 * m && px(0) < g.w) schreibe('y', px(0) - 16 * m, 12 * m, 'center');
  }

  /* ---------- Ansicht: mit einem Finger verschieben, mit zweien oder dem Mausrad zoomen ---------- */
  const finger = new Map();
  graph.addEventListener('pointerdown', (ev) => {
    if (finger.size >= 2) return;
    graph.setPointerCapture(ev.pointerId);
    finger.set(ev.pointerId, { x: ev.offsetX, y: ev.offsetY });
  });
  graph.addEventListener('pointermove', (ev) => {
    if (!finger.has(ev.pointerId)) return;
    const mitte = () => { const [p, q = p] = [...finger.values()]; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, d: Math.hypot(p.x - q.x, p.y - q.y) }; };
    const vor = mitte();
    finger.set(ev.pointerId, { x: ev.offsetX, y: ev.offsetY });
    const nach = mitte();
    zoome(vor, nach, finger.size > 1 && vor.d > 10 && nach.d > 10 ? nach.d / vor.d : 1);
  });
  for (const art of ['pointerup', 'pointercancel']) graph.addEventListener(art, (ev) => finger.delete(ev.pointerId));
  graph.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const p = { x: ev.offsetX, y: ev.offsetY };
    zoome(p, p, Math.exp(-Math.max(-60, Math.min(60, ev.deltaY)) * 0.003));
  }, { passive: false });
  function zoome(p, q, k) {
    const s = z.sicht, neu = Math.max(0.1, Math.min(10, s.zoom * k));
    if (!g.w || (k === 1 && p.x === q.x && p.y === q.y)) return;
    const x = xBei(p.x), y = s.y - (p.y - g.h / 2) / g.u;
    g.u *= neu / s.zoom; s.zoom = neu;
    s.x = x - (q.x - g.w / 2) / g.u; s.y = y + (q.y - g.h / 2) / g.u;
    $('ansicht').hidden = false;
    male();
  }
  $('ansicht').addEventListener('click', () => { z.sicht = { ...MITTE }; $('ansicht').hidden = true; male(); });

  /* ---------- Bedienung ---------- */
  // Erst ansagen, wenn die Einstellung kurz ruht
  let sagUhr = 0;
  function sageAn() {
    clearTimeout(sagUhr);
    sagUhr = setTimeout(() => { if (!z.lauf) $('ansage').textContent = beschreibung(); }, 600);
  }
  function halteAn() {
    if (!z.lauf) return;
    cancelAnimationFrame(z.lauf.bild);
    z.lauf = null;
    z.a = passend(z.a);
    spielknopf();
  }
  function stelle(a) { halteAn(); z.a = a; texte(); male(); sageAn(); }

  // Der Regler springt in Zehnteln und bleibt bei e etwas hängen, − und + gehen in Hundertsteln.
  $('regler').addEventListener('input', (ev) => {
    const v = Number(ev.target.value);
    stelle(v > 2.65 && v < 2.82 ? Math.E : passend(Math.round(v * 10) / 10));
  });
  $('regler').addEventListener('keydown', (ev) => {
    const r = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key];
    if (r) { ev.preventDefault(); const n = passend(Math.round((istE() && r < 0 ? 2.8 : z.a) * 10 + r) / 10); stelle((z.a - Math.E) * (n - Math.E) < 0 ? Math.E : n); }
  });
  $('weniger').addEventListener('click', () => stelle(passend((istE() ? 2.72 : z.a) - 0.01)));
  $('mehr').addEventListener('click', () => stelle(passend((istE() ? 2.72 : z.a) + 0.01)));
  for (const k of ['basis', 'tangente']) $(k).addEventListener('click', () => { z[k] = !z[k]; texte(); male(); if (!z.lauf) sageAn(); });
  $('zurueck').addEventListener('click', () => { z.basis = START.basis; z.tangente = START.tangente; stelle(START.a); });

  /* a läuft gleichmäßig zwischen 0,1 und 5 hin und her, bis man anhält oder selbst eingreift. Bei e hält es kurz inne. */
  $('spielen').addEventListener('click', () => {
    if (z.lauf) { stelle(passend(z.a)); return; }
    z.lauf = { bild: 0, zeit: 0, warte: 0, richtung: z.a >= MAX ? -1 : 1 };
    spielknopf();
    const schritt = (jetzt) => {
      const l = z.lauf;
      if (l.zeit && jetzt >= l.warte) {
        const vor = z.a;
        z.a += l.richtung * 0.6 * Math.min(0.1, (jetzt - l.zeit) / 1000);
        if (z.a >= MAX) { z.a = MAX; l.richtung = -1; }
        if (z.a <= MIN) { z.a = MIN; l.richtung = 1; }
        if ((vor - Math.E) * (z.a - Math.E) < 0) { z.a = Math.E; l.warte = jetzt + 1000; }
      }
      l.zeit = jetzt;
      texte(); zeichne();
      l.bild = requestAnimationFrame(schritt);
    };
    z.lauf.bild = requestAnimationFrame(schritt);
  });

  /* ---------- Start ---------- */
  $('skala').innerHTML = [1, 2, 3, 4, 5].map((v) => `<span style="--p:${(v - MIN) / (MAX - MIN)}">${v}</span>`).join('');
  addEventListener('hashchange', () => { halteAn(); lies(); texte(); male(); });
  addEventListener('resize', messe);
  lies();
  spielknopf();
  texte();
  messe();
  new ResizeObserver(messe).observe(graph.parentElement);
})();
