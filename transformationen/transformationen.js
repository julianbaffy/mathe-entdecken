(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const PARAMETER = ['a', 'b', 'c', 'd'];
  const NEUTRAL = { a: 1, b: 1, c: 0, d: 0 };
  const F = { tinte: '#18202c', f: '#6f7d90', a: '#00756a', b: '#8e2a8e', c: '#1a5bb8', d: '#b84e05' };
  const BEISPIELE = ['x²', 'x³−3x', 'x⁴−2x²', 'sin(x)'];
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');

  const z = { ...NEUTRAL, text: '', fkt: null, x0: 1, wirkung: false, anim: null, sicht: { x: 0, y: 0, zoom: 1 } };
  const bild = (s, x) => s.a * z.fkt.f(s.b * (x - s.c)) + s.d;

  /* ---------- Zahlen ---------- */
  const zahl = (v, st = 2) => String(Number(v.toFixed(st)) || 0).replace('.', ',').replace('-', '−');
  function piText(v) {
    const k = Math.round(v / (Math.PI / 12));
    if (Math.abs(v - (k * Math.PI) / 12) > 1e-6) return null;
    if (!k) return '0';
    const t = ggt(Math.abs(k), 12), p = Math.abs(k) / t, q = 12 / t;
    return (k < 0 ? '−' : '') + (p === 1 ? '' : p) + 'π' + (q === 1 ? '' : '/' + q);
  }
  // Längen in x-Richtung stehen bei sin und cos als Vielfache von π.
  const xText = (v) => (z.fkt.trig && piText(v)) || zahl(v);
  const pText = (p, v = z[p]) => (p === 'c' ? xText(v) : zahl(v));

  /* Schrittweite und Bereich der Regler; gerechnet wird mit ganzen Schritten, damit nichts verrutscht. */
  function raster(p) {
    if (p === 'c') return z.fkt.trig ? { s: Math.PI / 12, n: 24 } : { s: 0.5, n: 10 };
    return p === 'd' ? { s: 0.5, n: 10 } : { s: 0.1, n: 30 };
  }
  const schritt = (p, v = z[p]) => { const r = raster(p); return Math.max(-r.n, Math.min(r.n, Math.round(v / r.s))) || 0; };
  const wertBei = (p, k) => Number((k * raster(p).s).toFixed(10)) || 0;
  const passend = (p, v) => wertBei(p, schritt(p, v));

  /* ---------- Terme ---------- */
  const farbe = (p, inhalt) => `<mrow class="f${p}">${inhalt}</mrow>`;
  const mn = (t) => (t[0] === '−' ? `<mo form="prefix">−</mo><mn>${t.slice(1)}</mn>` : `<mn>${t}</mn>`);
  const summand = (v, t) => `<mo form="infix">${v < 0 ? '−' : '+'}</mo><mn>${t.replace('−', '')}</mn>`;
  const klammer = (s) => `<mrow><mo stretchy="false">(</mo>${s}<mo stretchy="false">)</mo></mrow>`;

  // b · (x − c), so weit vereinfacht wie im Heft
  function innen({ b, c }) {
    const diff = c ? `<mi>x</mi>${farbe('c', summand(-c, pText('c', c)))}` : '<mi>x</mi>';
    if (b === 1) return { xml: `<mrow>${diff}</mrow>`, rang: c ? 1 : 4 };
    const vor = b === -1 ? farbe('b', '<mo form="prefix">−</mo>') : farbe('b', mn(zahl(b)));
    return { xml: `<mrow>${vor}${c ? (b === -1 ? '' : '<mo>⋅</mo>') + klammer(diff) : diff}</mrow>`, rang: b < 0 ? 1 : 2 };
  }
  // a · (…) + d
  function aussen({ a, d }, kern, rang) {
    let t = kern;
    if (a === -1) t = farbe('a', '<mo form="prefix">−</mo>') + (rang < 2 ? klammer(kern) : kern);
    else if (a !== 1) t = farbe('a', mn(zahl(a))) + '<mo>⋅</mo>' + (rang < 2 ? klammer(kern) : kern);
    return t + (d ? farbe('d', summand(d, zahl(d))) : '');
  }
  const ruhtX = (s) => !s.a || !s.b;
  function terme(s) {
    const kopf = '<mi>g</mi><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo>';
    if (!s.a) return [`<math>${kopf}${farbe('d', mn(zahl(s.d)))}</math>`, 'konstante Funktion'];
    const arg = s.b ? innen(s).xml : '<mn>0</mn>';
    const erste = `<math>${kopf}${aussen(s, `<mrow><mi>f</mi>${klammer(arg)}</mrow>`, 4)}</math>`;
    if (!s.b) return [erste, `<math><mo>=</mo>${mn(zahl(bild(s, 0)))}</math>&nbsp; konstante Funktion`];
    const u = innen(s);
    return [erste, `<math><mo>=</mo>${aussen(s, z.fkt.mathml(u), z.fkt.rang(u))}</math>`];
  }

  /* ---------- Erklärungen ---------- */
  const ggt = (p, q) => (q ? ggt(q, p % q) : p);
  // 1/|b| als Dezimalzahl, wenn das aufgeht, sonst als Bruch (b = 0,3 ergibt 10/3)
  function kehrwert(b) {
    const n = Math.round(Math.abs(b) * 10), v = 10 / n, t = ggt(n, 10);
    return Math.abs(v - Number(v.toFixed(2))) < 1e-9 ? zahl(v) : `${10 / t}/${n / t}`;
  }
  const dehnung = (faktor, richtung) => `in ${richtung}\u2011Richtung ${faktor > 1 ? 'gestreckt' : 'gestaucht'}`;
  function wirkungA(a) {
    if (!a) return 'a = 0: g ist konstant';
    const t = [];
    if (Math.abs(a) !== 1) t.push(`${dehnung(Math.abs(a), 'y')}, Faktor\u00a0${zahl(Math.abs(a))}`);
    if (a < 0) t.push('an der x\u2011Achse gespiegelt');
    return t.join(', ') || 'nicht gestreckt';
  }
  function wirkungB(b) {
    if (!b) return 'b = 0: g ist konstant';
    const t = [], k = 1 / Math.abs(b), T = z.fkt.periode;
    if (k !== 1) t.push(`${dehnung(k, 'x')}, ${T ? 'Periode\u00a0' + xText(T * k) : 'Faktor\u00a0' + kehrwert(b)}`);
    if (b < 0) t.push('an der y\u2011Achse gespiegelt');
    return t.join(', ') || 'nicht gestreckt' + (T ? `, Periode ${xText(T)}` : '');
  }
  function wirkungC(c) {
    if (!c) return 'nicht verschoben';
    const t = pText('c', Math.abs(c));
    return c > 0 ? `um ${t} nach rechts verschoben` : `um ${t} nach links <span class="gleichung">x − (−${t}) = x + ${t}</span>`;
  }
  const wirkungD = (d) => (d ? `um ${zahl(Math.abs(d))} nach ${d > 0 ? 'oben' : 'unten'} verschoben` : 'nicht verschoben');

  /* Für Vorleseprogramme: „−“ wird oft verschluckt, deshalb ausgeschrieben. */
  const sprich = (t) => t.replace(/−/g, 'minus ').replace(/\//g, ' durch ').replace(/π/g, ' Pi');
  const ohneTags = (s) => s.replace(/<[^>]*>/g, '');
  const ansage = () => PARAMETER.map((p) => `${p} gleich ${sprich(pText(p))}`).join(', ')
    + `. Graph von g: ${[[z.a !== 1, wirkungA(z.a)], [z.b !== 1, wirkungB(z.b)], [z.c, wirkungC(z.c).split(' <')[0]], [z.d, wirkungD(z.d)]].filter((t) => t[0]).map((t) => ohneTags(t[1])).join('; ') || 'wie f'}.`;

  const setze = (id, html) => { const el = $(id); if (el._h === html) return false; el._h = html; el.innerHTML = html; return true; };
  function texte() {
    const [erste, zweite] = terme(z);
    const neueErste = setze('term', erste), neueZweite = setze('eingesetzt', zweite);
    setze('wirkung-a', wirkungA(z.a));
    setze('wirkung-b', ruhtX(z) && z.b ? 'ohne Wirkung, weil a = 0 ist' : wirkungB(z.b));
    setze('wirkung-c', ruhtX(z) ? `ohne Wirkung, weil ${z.a ? 'b' : 'a'} = 0 ist` : wirkungC(z.c));
    setze('wirkung-d', wirkungD(z.d));
    $('wirkung-a').classList.toggle('immer', !z.a);
    $('wirkung-b').classList.toggle('immer', !z.b && !!z.a);
    for (const p of PARAMETER) {
      const r = $('regler-' + p), k = schritt(p), n = raster(p).n;
      setze('wert-' + p, `<math><mi>${p}</mi><mo>=</mo></math> ${pText(p)}`);
      if (Number(r.max) !== n) { r.min = -n; r.max = n; r.step = 1; }
      if (Number(r.value) !== k) r.value = k;
      r.setAttribute('aria-valuetext', sprich(pText(p)));
      $('weniger-' + p).disabled = k <= -n;
      $('mehr-' + p).disabled = k >= n;
      const marken = p === 'a' || p === 'b' ? [-30, -10, 0, 10, 30] : [-n, 0, n];
      setze('skala-' + p, marken.map((m) => `<span${m ? '' : ' class="null"'} style="--t:${(m + n) / (2 * n)}">${pText(p, wertBei(p, m))}</span>`).join(''));
    }
    const neutral = PARAMETER.every((p) => z[p] === NEUTRAL[p]);
    if (neutral && $('zurueck').matches(':focus-visible')) $('regler-a').focus({ preventScroll: true });
    $('zurueck').disabled = neutral;
    $('zeigeWirkung').setAttribute('aria-pressed', z.wirkung);
    document.body.classList.toggle('mit-wirkung', z.wirkung);
    const y0 = z.fkt.f(z.x0);
    $('punkte').hidden = !z.wirkung;
    setze('textP', `P(${xText(z.x0)} | ${zahl(y0)})`);
    setze('textQ', z.b ? `P′(${xText(z.x0 / z.b + z.c)} | ${zahl(z.a * y0 + z.d)})` : 'P′ gibt es nicht');
    if (neueErste || neueZweite) passeTermeEin();
    const gr = $('griff');
    gr.setAttribute('aria-valuenow', Number(z.x0.toFixed(4)));
    gr.setAttribute('aria-valuetext', sprich(`x gleich ${xText(z.x0)}`));
    graph.setAttribute('aria-label', `Graphen von f und g. ${ansage()}`);
    merke();
  }
  /* Lange Terme: Schrift bis auf 70 % verkleinern, danach lassen sie sich seitlich verschieben. */
  function passeTermeEin() {
    for (const el of [$('term'), $('eingesetzt')]) {
      el.style.fontSize = '';
      el.scrollLeft = 0;
      if (el.clientWidth && el.scrollWidth > el.clientWidth) el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * Math.max(0.7, (el.clientWidth / el.scrollWidth) * 0.97) + 'px';
    }
  }

  /* ---------- Adresse ---------- */
  // Die Einstellung steht in der Adresse: Sie übersteht das Neuladen und lässt sich als Link weitergeben.
  let merkUhr = 0;
  function merke() {
    clearTimeout(merkUhr);
    merkUhr = setTimeout(() => {
      const t = [];
      if (z.text !== BEISPIELE[0]) t.push('f=' + encodeURIComponent(z.text));
      for (const p of PARAMETER) if (z[p] !== NEUTRAL[p]) t.push(`${p}=${Number(z[p].toFixed(4))}`);
      if (z.wirkung) t.push('wirkung=1', `p=${Number(z.x0.toFixed(4))}`);
      const hash = t.length ? '#' + t.join('&') : '';
      try { history.replaceState(null, '', hash || location.pathname + location.search); } catch { /* ohne Adresse weiter */ }
      if (window.parent !== window) window.parent.postMessage({ typ: 'adresse', hash }, '*'); // Rahmenseite app/ übernimmt die Einstellung
    }, 300);
  }
  function lies() {
    const t = new URLSearchParams(location.hash.slice(1));
    const nr = (k) => { const v = t.has(k) ? Number(t.get(k).replace(',', '.')) : NaN; return Number.isFinite(v) ? v : null; };
    let text = t.get('f') || BEISPIELE[0];
    try { Funktion.lies(text); } catch { text = BEISPIELE[0]; }
    Object.assign(z, NEUTRAL);
    waehle(text);
    for (const p of PARAMETER) z[p] = nr(p) === null ? NEUTRAL[p] : passend(p, nr(p));
    if (nr('p') !== null) z.x0 = rasterP(nr('p'));
    z.wirkung = t.get('wirkung') === '1';
    z.anim = null;
  }

  /* ---------- Zeichnen ---------- */
  const graph = $('graph');
  let g = { w: 0, h: 0, u: 1, m: 1 }, takt = 0;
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
    g = { w, h, W, H, c, m, u: g.u };
    passeTermeEin();
    cancelAnimationFrame(takt);
    zeichne(performance.now());
  }
  function male() { if (!takt) takt = requestAnimationFrame(zeichne); }
  const X = (x) => g.w / 2 + (x - z.sicht.x) * g.u;
  const Y = (y) => g.h / 2 - (y - z.sicht.y) * g.u;
  const xBei = (px) => (px - g.w / 2) / g.u + z.sicht.x;
  const grenze = (p) => Math.max(-1e4, Math.min(1e4, p));

  function zeichne(jetzt) {
    takt = 0;
    if (!g.w || !z.fkt) return;
    // Gleiche Einheiten auf beiden Achsen, damit Streckungen in x- und y-Richtung vergleichbar sind
    g.u = Math.min(g.w / 14, g.h / 12) * z.sicht.zoom;
    let s = z;
    if (z.anim) {
      const t = Math.min(1, Math.max(0, (jetzt - z.anim.start) / 280)), k = 1 - (1 - t) ** 3;
      s = {};
      for (const p of PARAMETER) s[p] = z.anim.von[p] + (z[p] - z.anim.von[p]) * k;
      if (t < 1) male(); else z.anim = null;
    }
    const c = g.c, m = g.m;
    c.clearRect(0, 0, g.W, g.H);
    c.lineJoin = c.lineCap = 'round';
    belegt = [];
    const st = achsen(c);
    kurve(c, z.fkt.f, F.f, 2.5 * m);
    kurve(c, (x) => bild(s, x), F.tinte, 3.5 * m);
    if (z.wirkung) weg(c, s);
    legende();
    achsenzahlen(c, st); // zuletzt, damit keine Zahl durchgestrichen wird
    const px = X(z.x0), py = Y(z.fkt.f(z.x0)), gr = $('griff');
    gr.hidden = !z.wirkung || px < -10 || px > g.w + 10 || py < -10 || py > g.h + 10;
    if (!gr.hidden) gr.style.transform = `translate(${px}px, ${py}px)`;
  }

  // Die Legende steht oben links und weicht in eine untere Ecke aus, wenn dort der Weg von P verläuft.
  function legende() {
    const el = $('legende'), b = el.offsetWidth, h = el.offsetHeight, r = 10 * g.m;
    const ecken = [[r, r], [r, g.h - h - r], [g.w - b - r, g.h - h - r]];
    const [x, y] = ecken.find(([x, y]) => !belegt.some((k) => trifft(k, [x, y, x + b, y + h]))) || ecken[0];
    el.style.transform = `translate(${x}px, ${y}px)`;
    belegt.push([x, y, x + b, y + h]);
  }

  function schrift(c, stil, px) { c.font = `${stil} ${px * g.m}px system-ui, -apple-system, sans-serif`; }
  function schreibe(c, text, x, y, f, al) {
    c.textAlign = al; c.textBaseline = 'middle';
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4 * g.m; c.fillStyle = f;
    c.strokeText(text, x, y); c.fillText(text, x, y);
  }
  function kiste(c, text, x, y, al, px) {
    const b = c.measureText(text).width, h = px * g.m * 0.4;
    const l = al === 'left' ? x : al === 'right' ? x - b : x - b / 2;
    return [l - 2, y - h, l + b + 2, y + h];
  }
  const trifft = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];

  /* Wählt aus mehreren Stellen die erste freie: im Bild, neben Pfeilen und anderen Beschriftungen, möglichst neben den Kurven. */
  function beschrifte(c, s, text, f, stil, px, orte) {
    schrift(c, stil, px);
    let beste = null;
    for (const [x, y, al] of orte) {
      const k = kiste(c, text, x, y, al, px);
      let kosten = belegt.filter((b) => trifft(k, b)).length * 10;
      if (k[0] < 0 || k[2] > g.w || k[1] < 0 || k[3] > g.h) kosten += 100;
      for (const fn of [z.fkt.f, (v) => bild(s, v)]) {
        for (let i = k[0]; i <= k[2]; i += 2) { const p = Y(fn(xBei(i))); if (p > k[1] && p < k[3]) { kosten += 1; break; } }
      }
      if (!beste || kosten < beste.kosten) beste = { kosten, k, x, y, al };
    }
    if (beste.kosten >= 100) return; // außerhalb des Bildes
    belegt.push(beste.k);
    schreibe(c, text, beste.x, beste.y, f, beste.al);
  }

  function teilung(minPx, pi) {
    const min = (minPx * g.m) / g.u;
    if (pi) for (const q of [Math.PI / 6, Math.PI / 4, Math.PI / 2, Math.PI, 2 * Math.PI, 4 * Math.PI, 10 * Math.PI, 20 * Math.PI]) if (q >= min) return q;
    const p = 10 ** Math.floor(Math.log10(min));
    return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= min * 0.999);
  }
  const vielfache = (von, bis, s) => { const l = []; for (let k = Math.ceil(von / s); k * s <= bis; k++) l.push(k); return l; };

  function achsen(c) {
    const st = { x: teilung(z.fkt.trig ? 62 : 34, z.fkt.trig), y: teilung(34, false) }, kante = (p) => Math.round(p) + 0.5, l = 11 * g.m;
    st.kx = vielfache(xBei(0), xBei(g.W), st.x);
    st.ky = vielfache(z.sicht.y - (g.H - g.h / 2) / g.u, z.sicht.y + g.h / 2 / g.u, st.y);
    c.strokeStyle = 'rgba(24,32,44,0.12)'; c.lineWidth = 1;
    c.beginPath();
    for (const k of st.kx) { c.moveTo(kante(X(k * st.x)), 0); c.lineTo(kante(X(k * st.x)), g.H); }
    for (const k of st.ky) { c.moveTo(0, kante(Y(k * st.y))); c.lineTo(g.W, kante(Y(k * st.y))); }
    c.stroke();
    c.strokeStyle = c.fillStyle = F.tinte; c.lineWidth = 1.5 * g.m;
    const ax = Y(0), ay = X(0);
    if (ax > -20 && ax < g.h + 20) { c.beginPath(); c.moveTo(0, ax); c.lineTo(g.w - 3, ax); c.stroke(); spitze(c, g.w - 1, ax, 1, 0, l, l / 2); }
    if (ay > -20 && ay < g.w + 20) { c.beginPath(); c.moveTo(ay, g.H); c.lineTo(ay, 3); c.stroke(); spitze(c, ay, 1, 0, -1, l, l / 2); }
    return st;
  }

  function achsenzahlen(c, st) {
    const m = g.m;
    // Eine verdeckte Zahl rückt zur Seite oder entfällt.
    const zeige = (text, orte) => {
      const ort = orte.find(([x, y, al]) => { const k = kiste(c, text, x, y, al, 15); return !belegt.some((b) => trifft(k, b)); });
      if (ort) schreibe(c, text, ort[0], ort[1], F.tinte, ort[2]);
    };
    const stellen = (s) => Math.max(0, Math.ceil(-Math.log10(s) - 1e-9));
    schrift(c, '500', 15);
    // Liegt eine Achse außerhalb des Bildes, stehen ihre Zahlen am Rand.
    const y = Math.max(12 * m, Math.min(g.h - 14 * m, Y(0) + 15 * m));
    for (const k of st.kx) {
      const x = X(k * st.x);
      if (k && x > 16 * m && x < g.w - 32 * m) zeige((z.fkt.trig && piText(k * st.x)) || zahl(k * st.x, stellen(st.x)), [[x, y, 'center'], [x + 9 * m, y, 'left'], [x - 9 * m, y, 'right']]);
    }
    const links = X(0) < 48 * m, x = links ? Math.max(6 * m, X(0) + 8 * m) : Math.min(g.w - 6 * m, X(0) - 8 * m);
    for (const k of st.ky) {
      const yk = Y(k * st.y);
      if (k && yk > 28 * m && yk < g.h - 12 * m) zeige(zahl(k * st.y, stellen(st.y)), [[x, yk, links ? 'left' : 'right']]);
    }
    schrift(c, 'italic 500', 18);
    if (Y(0) > 0 && Y(0) < g.h - 20 * m) schreibe(c, 'x', g.w - 12 * m, Y(0) + 17 * m, F.tinte, 'center');
    if (X(0) > 24 * m && X(0) < g.w) schreibe(c, 'y', X(0) - 16 * m, 12 * m, F.tinte, 'center');
  }

  function kurve(c, fn, f, breite) {
    c.strokeStyle = f; c.lineWidth = breite;
    c.beginPath();
    for (let i = 0; i <= g.W; i += 0.5) { const y = grenze(Y(fn(xBei(i)))); if (i) c.lineTo(i, y); else c.moveTo(i, y); }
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
    const rx = (x1 - x0) / l, ry = (y1 - y0) / l, kopf = Math.min(14 * m, l);
    c.strokeStyle = c.fillStyle = f; c.lineWidth = 4 * m;
    if (l > kopf) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - rx * kopf, y1 - ry * kopf); c.stroke(); }
    spitze(c, x1, y1, rx, ry, kopf, 7 * m);
    const r = 3 * m;
    belegt.push([Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r]);
    return true;
  }

  /* Der Weg eines Punktes von f nach g: x durch b, y mal a, dann um c und d verschieben. */
  function weg(c, s) {
    const m = g.m, y0 = z.fkt.f(z.x0), schriften = [];
    const punkt = (x, y, f) => {
      const r = 7 * m;
      c.beginPath(); c.arc(X(x), grenze(Y(y)), r, 0, 7);
      c.fillStyle = f; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2 * m; c.stroke();
      belegt.push([X(x) - r, Y(y) - r, X(x) + r, Y(y) + r]);
    };
    const name = (text, x, y, f) => {
      const o = [];
      for (const v of [-1, 1]) for (const q of [-1, 1]) o.push([X(x) + 11 * m * q, Y(y) + 17 * m * v, q < 0 ? 'right' : 'left']);
      for (const v of [-1, 1]) o.push([X(x), Y(y) + 24 * m * v, 'center']);
      beschrifte(c, s, text, f, '600', 19, o);
    };
    if (Math.abs(s.b) > 1e-9) {
      const x1 = z.x0 / s.b, y1 = s.a * y0, x2 = x1 + s.c, y2 = y1 + s.d;
      let vorher = null; // zuletzt gezeichneter Pfeil: [waagerecht, Richtung]
      for (const [text, f, p, q] of [
        [': b', F.b, [z.x0, y0], [x1, y0]], ['· a', F.a, [x1, y0], [x1, y1]],
        ['+ c', F.c, [x1, y1], [x2, y1]], ['+ d', F.d, [x2, y1], [x2, y2]],
      ]) {
        let [px, py, qx, qy] = [grenze(X(p[0])), grenze(Y(p[1])), grenze(X(q[0])), grenze(Y(q[1]))];
        const waagerecht = p[1] === q[1] && p[0] !== q[0], sinn = Math.sign(waagerecht ? qx - px : qy - py);
        // Läuft ein Pfeil den vorigen zurück, rückt er daneben, damit beide zu sehen sind.
        if (vorher && vorher[0] === waagerecht && vorher[1] === -sinn) {
          if (waagerecht) { py += 11 * m; qy += 11 * m; } else { px += 11 * m; qx += 11 * m; }
        }
        if (!pfeil(c, px, py, qx, qy, f)) continue;
        vorher = [waagerecht, sinn];
        // Mitte des sichtbaren Teils
        const kl = (v, max) => Math.max(0, Math.min(max, v));
        const mx = (kl(px, g.w) + kl(qx, g.w)) / 2, my = (kl(py, g.h) + kl(qy, g.h)) / 2;
        schriften.push([text, f, '600', 18, waagerecht
          ? [0, 0.25, -0.25].flatMap((t) => [[mx + t * (qx - px), my - 15 * m, 'center'], [mx + t * (qx - px), my + 16 * m, 'center']])
          : [0, 0.25, -0.25].flatMap((t) => [[mx + 10 * m, my + t * (qy - py), 'left'], [mx - 10 * m, my + t * (qy - py), 'right']])]);
      }
      punkt(z.x0, y0, F.f);
      const neu = Math.hypot(X(x2) - X(z.x0), Y(y2) - Y(y0)) > 1;
      if (neu) punkt(x2, y2, F.tinte);
      for (const t of schriften) beschrifte(c, s, ...t);
      name('P', z.x0, y0, '#505b6b');
      if (neu) name('P′', x2, y2, F.tinte);
    } else { punkt(z.x0, y0, F.f); name('P', z.x0, y0, '#505b6b'); }
  }

  /* ---------- Punkt P ziehen ---------- */
  const rasterP = (x) => { const r = z.fkt.trig ? Math.PI / 12 : 0.1; return Number((Math.round(Math.max(-50, Math.min(50, x)) / r) * r).toFixed(10)) || 0; };
  function setzeP(x) { x = rasterP(x); if (x !== z.x0) { z.x0 = x; texte(); male(); } }
  /* Ein Punkt, an dem man die Streckungen gut sieht: möglichst ein Hoch- oder Tiefpunkt abseits der Achsen */
  function gutesP(f) {
    for (let x = 0.3; x <= 4; x += 0.01) for (const v of [x, -x]) {
      const y = f(v);
      if (Math.abs(y) > 0.3 && Math.abs(y) < 4 && (f(v + 0.01) - y) * (y - f(v - 0.01)) <= 0 && f(v + 0.3) !== y) return v;
    }
    return 1;
  }
  const griff = $('griff');
  let zug = null;
  griff.addEventListener('pointerdown', (ev) => {
    if (zug) return;
    ev.preventDefault();
    griff.focus({ preventScroll: true });
    griff.setPointerCapture(ev.pointerId);
    zug = { id: ev.pointerId, versatz: ev.clientX - X(z.x0) };
  });
  griff.addEventListener('pointermove', (ev) => { if (zug && ev.pointerId === zug.id) setzeP(xBei(Math.max(0, Math.min(g.w, ev.clientX - zug.versatz)))); });
  for (const art of ['pointerup', 'pointercancel']) griff.addEventListener(art, (ev) => { if (zug && ev.pointerId === zug.id) zug = null; });
  griff.addEventListener('keydown', (ev) => {
    const r = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key];
    if (r) { ev.preventDefault(); setzeP(z.x0 + r * (z.fkt.trig ? Math.PI / 12 : 0.1)); }
  });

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
    zoome(vor.x, vor.y, nach.x, nach.y, finger.size > 1 && vor.d > 10 && nach.d > 10 ? nach.d / vor.d : 1);
  });
  for (const art of ['pointerup', 'pointercancel']) graph.addEventListener(art, (ev) => finger.delete(ev.pointerId));
  graph.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    zoome(ev.offsetX, ev.offsetY, ev.offsetX, ev.offsetY, Math.exp(-Math.max(-60, Math.min(60, ev.deltaY)) * 0.003));
  }, { passive: false });
  function zoome(px, py, qx, qy, k) {
    const s = z.sicht, neu = Math.max(0.05, Math.min(8, s.zoom * k));
    if (!g.w || (k === 1 && px === qx && py === qy)) return;
    const x = xBei(px), y = s.y - (py - g.h / 2) / g.u;
    g.u *= neu / s.zoom; s.zoom = neu;
    s.x = x - (qx - g.w / 2) / g.u; s.y = y + (qy - g.h / 2) / g.u;
    $('ansicht').hidden = false;
    male();
  }
  function sichtZurueck() { z.sicht = { x: 0, y: 0, zoom: 1 }; $('ansicht').hidden = true; male(); }
  $('ansicht').addEventListener('click', sichtZurueck);

  /* ---------- Regler ---------- */
  function stelle(p, k) {
    const v = passend(p, k * raster(p).s);
    if (v === z[p]) return;
    z[p] = v;
    z.anim = null;
    texte(); male();
  }
  // Erst ansagen, wenn die Einstellung kurz ruht
  let sagUhr = 0;
  function sageAn() {
    clearTimeout(sagUhr);
    sagUhr = setTimeout(() => { $('ansage').textContent = ansage(); }, 600);
  }
  for (const p of PARAMETER) {
    $('regler-' + p).addEventListener('input', (ev) => stelle(p, Number(ev.target.value)));
    $('regler-' + p).addEventListener('change', sageAn);
    $('weniger-' + p).addEventListener('click', () => { stelle(p, schritt(p) - 1); sageAn(); });
    $('mehr-' + p).addEventListener('click', () => { stelle(p, schritt(p) + 1); sageAn(); });
  }
  $('zeigeWirkung').addEventListener('click', () => { z.wirkung = !z.wirkung; texte(); passeTermeEin(); male(); });
  $('zurueck').addEventListener('click', () => {
    const von = {};
    for (const p of PARAMETER) von[p] = z[p];
    Object.assign(z, NEUTRAL);
    z.anim = ruhig.matches ? null : { von, start: performance.now() };
    texte(); male(); sageAn();
  });

  /* ---------- Funktion wählen und eingeben ---------- */
  const feld = $('feld');
  function uebernimm(text, fkt) {
    z.text = text;
    z.fkt = fkt;
    z.anim = null;
    z.c = passend('c', z.c); // andere Schrittweite bei sin und cos
    z.x0 = rasterP(gutesP(fkt.f));
    [...$('beispiele').children].forEach((k, i) => k.setAttribute('aria-pressed', BEISPIELE[i] === text.replace(/-/g, '−').replace(/\s/g, '')));
  }
  function waehle(text) {
    feld.value = text;
    $('fehler').hidden = true;
    uebernimm(text, Funktion.lies(text));
  }
  for (const text of BEISPIELE) {
    const k = document.createElement('button');
    k.className = 'knopf';
    k.innerHTML = `<math>${Funktion.lies(text).mathml()}</math>`;
    k.setAttribute('aria-label', text.replace('²', ' hoch 2').replace('³', ' hoch 3').replace('⁴', ' hoch 4').replace('−', ' minus '));
    k.addEventListener('click', () => { waehle(text); sichtZurueck(); texte(); });
    $('beispiele').append(k);
  }

  let fehlerUhr = 0;
  function pruefe(sofort) {
    clearTimeout(fehlerUhr);
    try {
      const fkt = Funktion.lies(feld.value);
      $('fehler').hidden = true;
      if (feld.value !== z.text) { uebernimm(feld.value, fkt); texte(); male(); }
    } catch (err) {
      const zeige = () => { $('fehler').textContent = err.message; $('fehler').hidden = false; };
      if (sofort) zeige(); else fehlerUhr = setTimeout(zeige, 1200);
    }
  }
  feld.addEventListener('input', () => pruefe(false));

  const loeschen = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10a1 1 0 011 1v10a1 1 0 01-1 1H7l-5-6zM9.5 7.5l5 5M14.5 7.5l-5 5"/></svg>';
  const mathe = (s) => `<math>${s}</math>`;
  // [Beschriftung, einzufügender Text, Ansage]
  const TASTEN = [
    ['7', '7'], ['8', '8'], ['9', '9'], ['(', '(', 'Klammer auf'], [')', ')', 'Klammer zu'], [loeschen, null, 'Löschen'],
    ['4', '4'], ['5', '5'], ['6', '6'], ['+', '+', 'plus'], ['−', '−', 'minus'], [mathe('<mi>x</mi>'), 'x'],
    ['1', '1'], ['2', '2'], ['3', '3'], ['·', '·', 'mal'], [':', '/', 'geteilt durch'], [mathe('<msup><mi>x</mi><mi>n</mi></msup>'), '^', 'hoch'],
    ['0', '0'], [',', ',', 'Komma'], ['π', 'π', 'Pi'], ['sin', 'sin('], ['cos', 'cos('], [mathe('<msup><mi>x</mi><mn>2</mn></msup>'), '²', 'hoch zwei'],
  ];
  TASTEN.forEach(([text, ein, sage], i) => {
    const k = document.createElement('button');
    k.type = 'button';
    k.className = 'knopf' + (i % 6 > 2 ? ' zeichen' : '');
    k.innerHTML = text;
    if (sage) k.setAttribute('aria-label', sage);
    k.addEventListener('click', () => {
      let s = feld.selectionStart;
      const e = feld.selectionEnd;
      if (ein === null) { if (s === e && s > 0) s--; feld.setRangeText('', s, e, 'end'); }
      else feld.setRangeText(ein, s, e, 'end');
      if (feld.selectionEnd === feld.value.length) feld.scrollLeft = feld.scrollWidth;
      pruefe(false);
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
    if (auf === !$('tastatur').hidden) return;
    // Das Bedienfeld behält seine Höhe, damit das Eingabefeld nicht unter dem Finger wegrutscht.
    const b = $('bedienung');
    b.style.minHeight = auf ? b.offsetHeight + 'px' : '';
    $('tastatur').hidden = !auf;
    $('beispiele').hidden = auf;
    document.body.classList.toggle('tippt', auf);
  }
  function schliesse() {
    pruefe(true);
    // Unfertige Eingabe: zurück zur zuletzt gültigen Funktion, die auch gezeichnet ist
    if (!$('fehler').hidden) { feld.value = z.text; $('fehler').hidden = true; }
    feld.blur();
    tastatur(false);
  }
  feld.addEventListener('focus', () => tastatur(true));
  fertig.addEventListener('click', () => { pruefe(true); if ($('fehler').hidden) schliesse(); });
  feld.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') fertig.click();
    else if (ev.key === 'Escape') schliesse();
  });
  document.addEventListener('pointerdown', (ev) => { if (!$('tastatur').hidden && !$('funktion').contains(ev.target) && !$('zeichnung').contains(ev.target)) schliesse(); });

  /* ---------- Start ---------- */
  addEventListener('hashchange', () => { lies(); texte(); male(); });
  addEventListener('resize', messe);
  lies();
  texte();
  messe();
  new ResizeObserver(messe).observe(graph.parentElement);
  new ResizeObserver(passeTermeEin).observe(document.querySelector('.terme')); // z. B. wenn der X-Knopf im Vollbild Platz braucht
  setTimeout(() => document.body.classList.add('bereit'), 100); // beim Laden nichts einblenden
})();
