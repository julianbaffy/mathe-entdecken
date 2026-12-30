(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const NORMAL = { a: 1, d: 0, e: 0 };
  const SCHRITT = { a: 0.1, d: 0.5, e: 0.5 };
  const GRENZE = { a: 3, d: 5, e: 5 };
  const F = { tinte: '#18202c', blass: '#6f7d90', a: '#00756a', d: '#1a5bb8', e: '#b84e05' };
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');

  const z = { ...NORMAL, normal: true, wirkung: false, anim: null };

  /* ---------- Texte ---------- */
  const zahl = (v) => String(v).replace('.', ',').replace('-', '−');
  const mn = (v) => (v < 0 ? '<mo form="prefix">−</mo>' : '') + `<mn>${zahl(Math.abs(v))}</mn>`;
  const farbe = (p, inhalt) => `<mrow class="f${p}">${inhalt}</mrow>`;
  // Rechenzeichen und Betrag, z. B. „+ 2“ oder „− 3“
  const summand = (v) => `<mo form="infix">${v < 0 ? '−' : '+'}</mo><mn>${zahl(Math.abs(v))}</mn>`;

  function termMathml({ a, d, e }) {
    let t = '';
    if (a) {
      if (a === -1) t += farbe('a', '<mo form="prefix">−</mo>');
      else if (a !== 1) t += farbe('a', mn(a));
      t += d
        ? `<msup><mrow><mo>(</mo><mi>x</mi>${farbe('d', summand(-d))}<mo>)</mo></mrow><mn>2</mn></msup>`
        : '<msup><mi>x</mi><mn>2</mn></msup>';
      if (e) t += farbe('e', summand(e));
    } else t = farbe('e', mn(e));
    return `<math><mi>f</mi><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo>${t}</math>`;
  }

  function wirkungA(a) {
    if (!a) return 'a = 0: keine Parabel, sondern eine Gerade';
    const b = Math.abs(a), offen = a > 0 ? 'nach oben geöffnet' : 'nach unten geöffnet';
    if (b === 1) return a > 0 ? 'nach oben geöffnet, nicht gestreckt' : 'nach unten geöffnet, nur gespiegelt';
    return `${offen}, ${b > 1 ? 'gestreckt (schmaler)' : 'gestaucht (breiter)'}`;
  }
  const verschiebung = (v, plus, minus) => (v ? `um ${zahl(Math.abs(v))} nach ${v > 0 ? plus : minus} verschoben` : 'nicht verschoben');

  // Bei negativem d zusätzlich zeigen, warum in der Klammer ein Plus steht.
  const wirkungD = (d) => (d < 0 ? `um ${zahl(-d)} nach links; <span class="gleichung">x − (${zahl(d)}) = x + ${zahl(-d)}</span>` : verschiebung(d, 'rechts', 'links'));

  /* Für Vorleseprogramme: „−“ wird oft verschluckt, deshalb ausgeschrieben. */
  const sprich = (v) => (v < 0 ? 'minus ' : '') + zahl(Math.abs(v));
  const sprichSummand = (v) => ` ${v < 0 ? 'minus' : 'plus'} ${zahl(Math.abs(v))}`;
  function ansage({ a, d, e }) {
    if (!a) return `f von x gleich ${sprich(e)}. Waagerechte Gerade, kein Scheitelpunkt.`;
    const vor = a === 1 ? '' : a === -1 ? 'minus ' : `${sprich(a)} mal `;
    const quadrat = d ? `Klammer auf x${sprichSummand(-d)} Klammer zu, zum Quadrat` : 'x Quadrat';
    return `f von x gleich ${vor}${quadrat}${e ? sprichSummand(e) : ''}. Scheitelpunkt bei x gleich ${sprich(d)}, y gleich ${sprich(e)}.`;
  }

  const setze = (id, html) => { const el = $(id); if (el._h !== html) { el._h = html; el.innerHTML = html; } };
  function texte() {
    const { a, d, e } = z;
    setze('term', termMathml(z));
    setze('punkt', a ? `S(<span class="fd">${zahl(d)}</span> | <span class="fe">${zahl(e)}</span>)` : 'keiner');
    setze('wirkung-a', wirkungA(a));
    $('wirkung-a').classList.toggle('immer', !a);
    setze('wirkung-d', a ? wirkungD(d) : 'ohne Wirkung, weil a = 0 ist');
    setze('wirkung-e', verschiebung(e, 'oben', 'unten'));
    for (const p of ['a', 'd', 'e']) {
      setze('wert-' + p, `<math><mi>${p}</mi><mo>=</mo></math> ${zahl(z[p])}`);
      const r = $('regler-' + p);
      if (Number(r.value) !== z[p]) r.value = z[p];
      r.setAttribute('aria-valuetext', sprich(z[p]));
      $('weniger-' + p).disabled = z[p] <= -GRENZE[p];
      $('mehr-' + p).disabled = z[p] >= GRENZE[p];
    }
    const normal = a === NORMAL.a && d === NORMAL.d && e === NORMAL.e;
    if (normal && $('zurueck').matches(':focus-visible')) $('regler-a').focus({ preventScroll: true });
    $('zurueck').disabled = normal;
    $('zeigeNormal').disabled = normal; // beide Kurven liegen aufeinander, der Schalter hätte keine sichtbare Wirkung
    $('zeigeNormal').setAttribute('aria-pressed', z.normal);
    $('zeigeWirkung').setAttribute('aria-pressed', z.wirkung);
    document.body.classList.toggle('mit-wirkung', z.wirkung);
    graph.setAttribute('aria-label', a
      ? `Parabel, ${wirkungA(a)}, Scheitelpunkt bei x = ${sprich(d)} und y = ${sprich(e)}`
      : `Waagerechte Gerade auf der Höhe y = ${sprich(e)}`);
    merke();
  }

  /* ---------- Adresse ---------- */
  // Die Einstellung steht in der Adresse: Sie übersteht das Neuladen und lässt sich als Link weitergeben.
  let merkUhr = 0;
  function merke() {
    clearTimeout(merkUhr);
    merkUhr = setTimeout(() => {
      const t = ['a', 'd', 'e'].filter((p) => z[p] !== NORMAL[p]).map((p) => `${p}=${z[p]}`);
      if (z.wirkung) t.push('wirkung=1');
      if (!z.normal) t.push('normalparabel=0');
      const hash = t.length ? '#' + t.join('&') : '';
      try { history.replaceState(null, '', hash || location.pathname + location.search); } catch { /* ohne Adresse weiter */ }
      if (window.parent !== window) window.parent.postMessage({ typ: 'adresse', hash }, '*'); // Rahmenseite app/ übernimmt die Einstellung
    }, 300);
  }
  function lies() {
    const t = new URLSearchParams(location.hash.slice(1));
    for (const p of ['a', 'd', 'e']) {
      const v = t.has(p) ? Number(t.get(p).replace(',', '.')) : NaN;
      z[p] = Number.isFinite(v) ? passend(p, v) : NORMAL[p];
    }
    z.wirkung = t.get('wirkung') === '1';
    z.normal = t.get('normalparabel') !== '0';
    z.anim = null;
  }
  // Auf den erlaubten Bereich und die Schrittweite bringen; „|| 0“ macht aus −0 eine 0.
  function passend(p, v) {
    const n = 1 / SCHRITT[p];
    return Math.max(-GRENZE[p], Math.min(GRENZE[p], Math.round(v * n) / n)) || 0;
  }

  /* ---------- Zeichnen ---------- */
  const graph = $('graph');
  let g = { w: 0, h: 0, u: 1, m: 1 }, bild = 0;
  let belegt = []; // Flächen von Pfeilen und Beschriftungen, denen weitere Beschriftungen ausweichen

  function messe() {
    // Ab iPad-Größe wächst alles mit, damit es am Beamer lesbar bleibt.
    const m = Math.max(1, Math.min(1.8, innerWidth / 1180, innerHeight / 720));
    document.documentElement.style.setProperty('--m', m.toFixed(3));
    const { w, h, W, H } = zeichenflaeche(graph), dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (!w || !h) return;
    graph.width = Math.round(W * dpr); graph.height = Math.round(H * dpr);
    const c = graph.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Gleiche Einheiten auf beiden Achsen; jeder einstellbare Scheitelpunkt bleibt im Bild.
    g = { w, h, W, H, c, m, u: Math.min(w / 14, h / 12) };
    cancelAnimationFrame(bild);
    zeichne(performance.now());
  }
  function male() { if (!bild) bild = requestAnimationFrame(zeichne); }
  const X = (x) => g.w / 2 + x * g.u;
  const Y = (y) => g.h / 2 - y * g.u;
  const wertY = (p, i) => Y(p.a * ((i - g.w / 2) / g.u - p.d) ** 2 + p.e);

  function zeichne(jetzt) {
    bild = 0;
    if (!g.w) return;
    let s = z;
    if (z.anim) {
      const t = Math.min(1, Math.max(0, (jetzt - z.anim.start) / 280)), k = 1 - (1 - t) ** 3, v = z.anim.von;
      s = { a: v.a + (z.a - v.a) * k, d: v.d + (z.d - v.d) * k, e: v.e + (z.e - v.e) * k };
      if (t < 1) male(); else z.anim = null;
    }
    const c = g.c, m = g.m;
    c.clearRect(0, 0, g.W, g.H);
    c.lineJoin = c.lineCap = 'round';
    belegt = [];
    achsen(c);
    if (z.normal) kurve(c, NORMAL, F.blass, 2.5 * m);
    kurve(c, s, F.tinte, 3.5 * m);
    const schriften = z.wirkung ? pfeile(c, s) : [];
    if (s.a) {
      const x = X(s.d), y = Y(s.e), r = 7 * m, unten = s.a > 0 ? 1 : -1;
      c.beginPath(); c.arc(x, y, r, 0, 7);
      c.fillStyle = F.tinte; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2 * m; c.stroke();
      belegt.push([x - r, y - r, x + r, y + r]);
      beschrifte(c, s, 'S', F.tinte, '600', 20, [[x - 12 * m, y + 18 * m * unten, 'right'], [x + 12 * m, y + 18 * m * unten, 'left']]);
    }
    for (const t of schriften) beschrifte(c, s, ...t);
    achsenzahlen(c); // zuletzt, damit keine Zahl durchgestrichen wird
  }

  function schrift(c, stil, px) { c.font = `${stil} ${px * g.m}px system-ui, -apple-system, sans-serif`; }
  function schreibe(c, text, x, y, f, ausrichtung) {
    c.textAlign = ausrichtung; c.textBaseline = 'middle';
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4 * g.m; c.fillStyle = f;
    c.strokeText(text, x, y); c.fillText(text, x, y);
  }
  function kiste(c, text, x, y, ausrichtung, px) {
    const b = c.measureText(text).width, h = px * g.m * 0.4;
    const l = ausrichtung === 'left' ? x : ausrichtung === 'right' ? x - b : x - b / 2;
    return [l - 2, y - h, l + b + 2, y + h];
  }
  const trifft = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];

  /* Wählt aus mehreren Stellen die erste freie: im Bild, neben Pfeilen und anderen Beschriftungen, möglichst neben der Kurve. */
  function beschrifte(c, s, text, f, stil, px, orte) {
    schrift(c, stil, px);
    let beste = null;
    for (const [x, y, al] of orte) {
      const k = kiste(c, text, x, y, al, px);
      let kosten = belegt.filter((b) => trifft(k, b)).length * 10;
      if (k[0] < 0 || k[2] > g.w || k[1] < 0 || k[3] > g.h) kosten += 100;
      for (let i = k[0]; i <= k[2]; i += 2) { const p = wertY(s, i); if (p > k[1] && p < k[3]) { kosten += 1; break; } }
      if (!beste || kosten < beste.kosten) beste = { kosten, k, x, y, al };
    }
    belegt.push(beste.k);
    schreibe(c, text, beste.x, beste.y, f, beste.al);
  }

  function achsen(c) {
    const nx = Math.ceil((g.W - g.w / 2) / g.u), ny = Math.ceil((g.H - g.h / 2) / g.u), kante = (p) => Math.round(p) + 0.5, l = 11 * g.m;
    c.strokeStyle = 'rgba(24,32,44,0.12)'; c.lineWidth = 1;
    c.beginPath();
    for (let k = -nx; k <= nx; k++) { c.moveTo(kante(X(k)), 0); c.lineTo(kante(X(k)), g.H); }
    for (let k = -ny; k <= ny; k++) { c.moveTo(0, kante(Y(k))); c.lineTo(g.W, kante(Y(k))); }
    c.stroke();
    c.strokeStyle = c.fillStyle = F.tinte; c.lineWidth = 1.5 * g.m;
    c.beginPath(); c.moveTo(0, Y(0)); c.lineTo(g.w - 3, Y(0)); c.moveTo(X(0), g.H); c.lineTo(X(0), 3); c.stroke();
    spitze(c, g.w - 1, Y(0), 1, 0, l, l / 2); spitze(c, X(0), 1, 0, -1, l, l / 2);
  }

  function achsenzahlen(c) {
    const m = g.m, nx = Math.ceil(g.w / 2 / g.u), ny = Math.ceil(g.h / 2 / g.u), weite = g.u < 34 ? 2 : 1;
    // Eine verdeckte Zahl rückt zur Seite oder entfällt.
    const zeige = (text, orte) => {
      const ort = orte.find(([x, y, al]) => { const k = kiste(c, text, x, y, al, 15); return !belegt.some((b) => trifft(k, b)); });
      if (ort) schreibe(c, text, ort[0], ort[1], F.tinte, ort[2]);
    };
    schrift(c, '500', 15);
    for (let k = -nx; k <= nx; k++) {
      const x = X(k), y = Y(0) + 15 * m;
      if (k && k % weite === 0 && x > 14 * m && x < g.w - 30 * m) zeige(zahl(k), [[x, y, 'center'], [x + 9 * m, y, 'left'], [x - 9 * m, y, 'right']]);
    }
    for (let k = -ny; k <= ny; k++) if (k && k % weite === 0 && Y(k) > 28 * m && Y(k) < g.h - 12 * m) zeige(zahl(k), [[X(0) - 8 * m, Y(k), 'right']]);
    schrift(c, 'italic 500', 18);
    schreibe(c, 'x', g.w - 12 * m, Y(0) + 17 * m, F.tinte, 'center');
    schreibe(c, 'y', X(0) - 16 * m, 12 * m, F.tinte, 'center');
  }

  function kurve(c, p, f, breite) {
    c.strokeStyle = f; c.lineWidth = breite;
    c.beginPath();
    for (let i = 0; i <= g.W; i++) {
      const y = Math.max(-1e4, Math.min(1e4, wertY(p, i)));
      if (i) c.lineTo(i, y); else c.moveTo(i, y);
    }
    c.stroke();
  }

  function spitze(c, x, y, rx, ry, l, b) {
    c.beginPath(); c.moveTo(x, y);
    c.lineTo(x - rx * l - ry * b, y - ry * l + rx * b);
    c.lineTo(x - rx * l + ry * b, y - ry * l - rx * b);
    c.closePath(); c.fill();
  }
  function pfeil(c, x0, y0, x1, y1, f) {
    const m = g.m, l = Math.hypot(x1 - x0, y1 - y0);
    if (l < 1) return false;
    const rx = (x1 - x0) / l, ry = (y1 - y0) / l, kopf = Math.min(15 * m, l);
    c.strokeStyle = c.fillStyle = f; c.lineWidth = 4 * m;
    if (l > kopf) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - rx * kopf, y1 - ry * kopf); c.stroke(); }
    spitze(c, x1, y1, rx, ry, kopf, 7.5 * m); // auch ein sehr kurzer Pfeil behält eine breite Spitze
    const r = 3 * m;
    belegt.push([Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r]);
    return true;
  }

  /* d und e führen vom Ursprung zum Scheitelpunkt; a zeigt sich als „1 nach rechts, a nach oben“.
     Zeichnet die Pfeile und gibt ihre Beschriftungen mit möglichen Stellen zurück. */
  function pfeile(c, { a, d, e }) {
    const m = g.m, x = X(a ? d : 0), y = Y(e), t = [], buchstabe = 'italic 600';
    if (a && pfeil(c, X(0), Y(0), X(d), Y(0), F.d)) t.push(['d', F.d, buchstabe, 20, [[X(d / 2), Y(0) - 16 * m, 'center'], [X(d / 2), Y(0) + 17 * m, 'center']]]);
    if (pfeil(c, x, Y(0), x, y, F.e)) t.push(['e', F.e, buchstabe, 20, [[x + 9 * m, Y(e / 2), 'left'], [x - 9 * m, Y(e / 2), 'right']]]);
    if (!a) return t;
    const x1 = X(d + 1), y1 = Y(e + a), unten = a > 0 ? 1 : -1;
    c.strokeStyle = F.a; c.lineWidth = 2.5 * m; c.setLineDash([6 * m, 6 * m]);
    c.beginPath(); c.moveTo(X(d), y); c.lineTo(x1, y); c.stroke(); c.setLineDash([]);
    if (y1 >= 0 && y1 <= g.h) pfeil(c, x1, y, x1, y1, F.a);
    else {
      // Der Pfeil endet außerhalb des Bildes: Punkte am Rand zeigen, dass er weitergeht.
      const rand = y1 < 0 ? 0 : g.h, r = y1 < 0 ? 1 : -1;
      c.strokeStyle = c.fillStyle = F.a; c.lineWidth = 4 * m;
      if (Math.abs(rand - y) > 32 * m) { c.beginPath(); c.moveTo(x1, y); c.lineTo(x1, rand + r * 32 * m); c.stroke(); }
      for (const p of [5, 14, 23]) { c.beginPath(); c.arc(x1, rand + r * p * m, 2.5 * m, 0, 7); c.fill(); }
      belegt.push([x1 - 3 * m, Math.min(rand, y), x1 + 3 * m, Math.max(rand, y)]);
    }
    t.push(['+1', F.a, '600', 16, [[X(d + 0.55), y + 14 * m * unten, 'center'], [X(d + 0.55), y - 14 * m * unten, 'center']]]);
    const ya = Math.max(16 * m, Math.min(g.h - 16 * m, (y + Math.max(0, Math.min(g.h, y1))) / 2));
    t.push(['a', F.a, buchstabe, 20, [[x1 + 10 * m, ya, 'left'], [x1 + 10 * m, y + 16 * m * unten, 'left'], [x1 - 10 * m, ya, 'right']]]);
    return t;
  }

  /* ---------- Bedienen ---------- */
  function stelle(p, v) {
    v = passend(p, v);
    if (v === z[p]) return;
    z[p] = v;
    z.anim = null;
    texte(); male();
  }
  // Erst ansagen, wenn die Einstellung kurz ruht
  let sagUhr = 0;
  function sageAn() {
    clearTimeout(sagUhr);
    sagUhr = setTimeout(() => { $('ansage').textContent = ansage(z); }, 600);
  }
  for (const p of ['a', 'd', 'e']) {
    $('regler-' + p).addEventListener('input', (ev) => stelle(p, Number(ev.target.value)));
    $('regler-' + p).addEventListener('change', sageAn);
    $('weniger-' + p).addEventListener('click', () => { stelle(p, z[p] - SCHRITT[p]); sageAn(); });
    $('mehr-' + p).addEventListener('click', () => { stelle(p, z[p] + SCHRITT[p]); sageAn(); });
  }
  $('zeigeNormal').addEventListener('click', () => { z.normal = !z.normal; texte(); male(); });
  $('zeigeWirkung').addEventListener('click', () => { z.wirkung = !z.wirkung; texte(); male(); });
  $('zurueck').addEventListener('click', () => {
    const von = { a: z.a, d: z.d, e: z.e };
    Object.assign(z, NORMAL);
    z.anim = ruhig.matches ? null : { von, start: performance.now() };
    texte(); male(); sageAn();
  });
  addEventListener('hashchange', () => { lies(); texte(); male(); });
  addEventListener('resize', messe);

  lies();
  texte();
  messe();
  new ResizeObserver(messe).observe(graph.parentElement);
})();
