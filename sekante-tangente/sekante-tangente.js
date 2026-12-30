(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const F = { tinte: '#18202c', grau: '#7c899b', f: '#00756a', t: '#1a5bb8', s: '#b84e05' };
  const SPUR_MS = 50; // Bei Bewegung kommt höchstens alle 50 Millisekunden ein Punkt zur Spur, wie bei den trigonometrischen Funktionen.
  // mitte: Bildmitte; tief: Höhe der Bildmitte, wenn die Spur an ist und der Ausschnitt größer wird
  const BEISPIELE = [
    { term: 'x²', x: 1, h: 1, mitte: [0.6, 2], tief: 0.6 },
    { term: 'x³', x: 1, h: -1, mitte: [0, 0.6], tief: 1.5 },
    { term: 'x³−3x', x: 1, h: 1, mitte: [0, 0.3], tief: 0.3 },
    { term: 'sin(x)', x: 1, h: 1, mitte: [1, 0.3], tief: 0.2 },
    { term: '|x|', x: 0, h: 1, mitte: [0, 1.2], tief: 0.8 },
  ];
  const X_MAX = 20, H_MIN = 0.0001, ZOOM_MAX = 1000;
  const STUFEN = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
  const START = { tangente: false, sekante: false, spur: false, lupe: true, modus: 'h', zoom: 3 };
  const z = { ...START, text: '', fkt: null, x: 1, h: 1, mitte: [0, 1], tief: 0.6, sicht: null };
  const spur = new Map(); // Stelle -> Steigung der Tangente

  /* ---------- Zahlen ---------- */
  const glatt = (v, n = 5) => Number(v.toFixed(n)) + 0;
  const deutsch = (v, n = 5) => String(glatt(v, n)).replace(/^(-?\d+(?:\.\d+)?)e-(\d+)$/, (t) => Number(t).toFixed(n)).replace('.', ',').replace('-', '−');
  const genau = (v, n) => Math.abs(v - glatt(v, n)) < 1e-9 * (1 + Math.abs(v));
  const mn = (v, n) => { const t = deutsch(v, n); return t[0] === '−' ? `<mrow><mo form="prefix">−</mo><mn>${t.slice(1)}</mn></mrow>` : `<mn>${t}</mn>`; };
  const math = (s) => `<math>${s}</math>`;
  const X = (i) => `<msub><mi>x</mi><mn>${i}</mn></msub>`;
  const fVon = (s) => `<mrow><mi>f</mi><mo stretchy="false">(</mo>${s}<mo stretchy="false">)</mo></mrow>`;
  const mitH = () => z.modus === 'h';
  const xq = () => glatt(z.x + z.h);
  const f = (x) => z.fkt.f(x);

  /* ---------- Anzeige ---------- */
  function differenzenquotient() {
    const kopf = mitH()
      ? `<mfrac><mrow>${fVon(`${X(0)}<mo>+</mo><mi>h</mi>`)}<mo>−</mo>${fVon(X(0))}</mrow><mi>h</mi></mfrac>`
      : `<mfrac><mrow>${fVon(X(2))}<mo>−</mo>${fVon(X(1))}</mrow><mrow>${X(2)}<mo>−</mo>${X(1)}</mrow></mfrac>`;
    const a = f(z.x), b = f(xq());
    const gross = (s) => `<math displaystyle="true">${s}</math>`;
    const hinweis = (t) => `${gross(kopf)}<span class="hinweis">&ensp;${t}</span>`;
    if (z.h === 0) return hinweis('ist nicht definiert<span class="grund">: Der Nenner ist 0.</span>');
    if (!Number.isFinite(a) || !Number.isFinite(b)) return hinweis(`f(${deutsch(Number.isFinite(a) ? xq() : z.x)}) ist nicht definiert.`);
    // Je kleiner h, desto mehr Stellen braucht man, um den Unterschied zu sehen.
    const k = Math.max(0, Math.ceil(-Math.log10(Math.abs(z.h)) - 1e-9)), n = Math.max(3, 2 * k), nq = Math.max(3, k + 1);
    const q = (b - a) / z.h;
    const subtrahend = glatt(a, n) < 0 ? `<mrow><mo stretchy="false">(</mo>${mn(a, n)}<mo stretchy="false">)</mo></mrow>` : mn(a, n);
    return `<span class="allgemein">${gross(`${kopf}<mo>${genau(a, n) && genau(b, n) ? '=' : '≈'}</mo>`)}</span>` + gross(`<mfrac><mrow>${mn(b, n)}<mo>−</mo>${subtrahend}</mrow>${mn(z.h)}</mfrac><mo>${Math.abs(q - glatt(q, nq)) < 1e-8 ? '=' : '≈'}</mo>${mn(q, nq)}`);
  }
  let abl = { m: 0 };
  function steigung() {
    if (abl.grund === 'undefiniert') return z.sekante ? '' : `<span class="hinweis">f(${deutsch(z.x)}) ist nicht definiert</span>`; // sonst steht es schon beim Differenzenquotienten
    if (!z.tangente && !z.spur) return '';
    const kopf = `<mrow><mi>f</mi><mo lspace="0.06em" rspace="0">′</mo><mo stretchy="false">(</mo>${mn(z.x)}<mo stretchy="false">)</mo></mrow>`;
    if (abl.grund) return `${math(kopf)}<span class="hinweis"> existiert nicht</span>`;
    return math(`${kopf}<mo>${Math.abs(abl.m - glatt(abl.m, 3)) < 1e-7 ? '=' : '≈'}</mo>${mn(abl.m, 3)}`);
  }
  const GRUND = { undefiniert: 'f ist dort nicht definiert', rand: 'f ist nur auf einer Seite definiert', sprung: 'f hat dort einen Sprung', knick: 'f hat dort einen Knick', senkrecht: 'der Graph wird dort senkrecht' };
  function beschreibung() {
    const t = [`P liegt bei x gleich ${deutsch(z.x)}.`];
    if (z.tangente || z.spur) t.push(abl.grund ? `Es gibt keine Tangente, ${GRUND[abl.grund]}.` : `Die Tangente hat die Steigung ${deutsch(abl.m, 3)}.`);
    if (z.sekante) {
      const q = (f(xq()) - f(z.x)) / z.h;
      t.push(Number.isFinite(q) ? `Q liegt bei x gleich ${deutsch(xq())}, die Sekante hat die Steigung ${deutsch(q, 4)}.` : 'Der Differenzenquotient ist nicht definiert.');
    }
    if (z.lupe) t.push(`Die Lupe vergrößert ${deutsch(rund(z.zoom), 1)}-fach.`);
    return t.join(' ').replace(/−/g, 'minus ');
  }
  const rund = (v) => (v < 10 ? glatt(v, 1) : v < 100 ? Math.round(v) : Math.round(v / 10) * 10);

  /* Lange Terme werden kleiner. Wäre der Differenzenquotient dann kaum lesbar, entfällt der allgemeine Bruch.
     Erst wenn auch das nicht reicht, lassen sie sich schieben. */
  function passeEin() {
    for (const el of [$('term-t'), $('term-f'), $('term-s')]) {
      el.style.fontSize = '';
      el.classList.remove('kurz');
      if (el.clientWidth < 0.8 * el.scrollWidth) el.classList.add('kurz');
      const gross = parseFloat(getComputedStyle(el).fontSize);
      // Zweimal, weil die Breite nicht ganz im selben Maß wie die Schrift schrumpft
      for (let k = 1, i = 0; i < 2 && el.clientWidth && el.scrollWidth > el.clientWidth + 1; i++) {
        k = Math.max(0.62, k * (el.clientWidth / el.scrollWidth) * 0.985);
        el.style.fontSize = `${k * gross}px`;
      }
    }
  }
  function regler(id, wert, text, sprich) {
    $(`wert-${id}`).innerHTML = text;
    $(`regler-${id}`).value = wert;
    $(`regler-${id}`).setAttribute('aria-valuetext', sprich);
  }
  function texte() {
    abl = Ableitung.an(z.fkt.f, z.x);
    $('term-f').innerHTML = math(`${fVon('<mi>x</mi>')}<mo>=</mo>${z.fkt.mathml}`);
    $('term-t').innerHTML = steigung();
    $('term-s').innerHTML = z.sekante ? differenzenquotient() : '';
    $('steigungen').hidden = !$('term-t').innerHTML && !z.sekante;
    const gl = '<mo>=</mo>';
    regler('x', z.x, math(X(mitH() ? 0 : 1) + gl + mn(z.x)), deutsch(z.x));
    const r = $('regler-h');
    [r.min, r.max] = mitH() ? [-3, 3] : [-5, 5];
    regler('h', mitH() ? z.h : xq(), mitH() ? math(`<mi>h</mi>${gl}${mn(z.h)}`) : math(`${X(2)}${gl}${mn(xq())}`), deutsch(mitH() ? z.h : xq()));
    const n1 = mitH() ? 'x 0' : 'x 1', n2 = mitH() ? 'h' : 'x 2';
    for (const [id, name] of [['x', n1], ['h', n2], ['z', 'Vergrößerung']]) {
      $(`regler-${id}`).setAttribute('aria-label', name);
      $(`weniger-${id}`).setAttribute('aria-label', `${name} verkleinern`);
      $(`mehr-${id}`).setAttribute('aria-label', `${name} vergrößern`);
    }
    regler('z', Math.log10(z.zoom), `${deutsch(rund(z.zoom), 1)}‑fach`, `${deutsch(rund(z.zoom), 1)}-fach`);
    $('weniger-z').disabled = !z.lupe || z.zoom <= 1;
    $('mehr-z').disabled = !z.lupe || z.zoom >= ZOOM_MAX;
    $('regler-z').disabled = !z.lupe;
    for (const id of ['regler-h', 'weniger-h', 'mehr-h', 'modus-h', 'modus-x']) $(id).disabled = !z.sekante;
    $('zeile-h').classList.toggle('aus', !z.sekante);
    $('zeile-z').classList.toggle('aus', !z.lupe);
    $('modus-h').setAttribute('aria-pressed', mitH());
    $('modus-x').setAttribute('aria-pressed', !mitH());
    $('tangente').setAttribute('aria-pressed', z.tangente);
    $('sekante').setAttribute('aria-pressed', z.sekante);
    $('spur').setAttribute('aria-pressed', z.spur);
    $('loeschen').disabled = !z.spur || !spur.size;
    $('mitLupe').setAttribute('aria-pressed', z.lupe);
    document.documentElement.classList.toggle('ohne-lupe', !z.lupe);
    $('naeher').innerHTML = mitH() ? `${math('<mi>h</mi>')} zehnteln` : `${math(X(2))} annähern`;
    $('naeher').setAttribute('aria-label', mitH() ? 'h zehnteln' : 'x 2 annähern');
    $('naeher').disabled = !z.sekante || Math.abs(z.h) < 1.5 * H_MIN;
    graph.setAttribute('aria-label', `Graph von f. ${beschreibung()}`);
    lupe.setAttribute('aria-label', `Umgebung von P, ${deutsch(rund(z.zoom), 1)}-fach vergrößert`);
    for (const [id, x] of [['p', z.x], ['q', xq()], ['l', xq()]]) {
      $(`griff-${id}`).setAttribute('aria-valuemin', -X_MAX);
      $(`griff-${id}`).setAttribute('aria-valuemax', X_MAX);
      $(`griff-${id}`).setAttribute('aria-valuenow', x);
      $(`griff-${id}`).setAttribute('aria-valuetext', `x gleich ${deutsch(x).replace('−', 'minus ')}`);
    }
    standZurueck();
    passeEin();
    merke();
  }
  // Solange nichts verändert ist, gibt es nichts zurückzusetzen.
  function standZurueck() {
    const b = BEISPIELE[0];
    $('zurueck').disabled = feld.value === b.term && z.text === b.term && z.x === b.x && z.h === b.h && Object.keys(START).every((k) => z[k] === START[k]);
  }

  /* ---------- Adresse ---------- */
  // Die Einstellung steht in der Adresse: Sie übersteht das Neuladen und lässt sich als Link weitergeben.
  let merkUhr = 0;
  function merke() {
    clearTimeout(merkUhr);
    merkUhr = setTimeout(() => {
      const t = [], b = BEISPIELE[0];
      if (z.text !== b.term) t.push(`f=${encodeURIComponent(z.text)}`);
      if (z.text !== b.term || z.x !== b.x) t.push(`x=${z.x}`);
      if (z.text !== b.term || z.h !== b.h) t.push(`h=${z.h}`);
      if (z.tangente) t.push('tangente=1');
      if (z.sekante) t.push('sekante=1');
      if (z.spur) t.push('spur=1');
      if (!mitH()) t.push('mit=x2');
      if (!z.lupe) t.push('lupe=0');
      if (z.zoom !== START.zoom) t.push(`zoom=${rund(z.zoom)}`);
      const hash = t.length ? '#' + t.join('&') : '';
      try { history.replaceState(null, '', hash || location.pathname + location.search); } catch { /* ohne Adresse weiter */ }
      if (window.parent !== window) window.parent.postMessage({ typ: 'adresse', hash }, '*'); // Rahmenseite app/ übernimmt die Einstellung
    }, 300);
  }
  function lies() {
    const t = new URLSearchParams(location.hash.slice(1));
    const wert = (k, min, max, sonst) => { const v = parseFloat((t.get(k) || '').replace(',', '.')); return Number.isFinite(v) ? Math.max(min, Math.min(max, glatt(v))) : sonst; };
    z.spur = t.get('spur') === '1'; // vor dem Term, denn davon hängt der Ausschnitt ab
    let text = (t.get('f') || BEISPIELE[0].term).slice(0, 80);
    try { Term.parse(text); } catch { text = BEISPIELE[0].term; }
    setzeTerm(text);
    z.x = wert('x', -X_MAX, X_MAX, z.x);
    z.h = wert('h', -2 * X_MAX, 2 * X_MAX, z.h);
    z.tangente = t.get('tangente') === '1';
    z.sekante = t.get('sekante') === '1';
    z.modus = t.get('mit') === 'x2' ? 'x' : 'h';
    z.lupe = t.get('lupe') !== '0';
    z.zoom = wert('zoom', 1, ZOOM_MAX, START.zoom);
  }

  /* ---------- Zeichnen ---------- */
  /* Eine Fläche v kennt ihre Größe (w, h), die Pixel je Einheit (u) und den Mittelpunkt (mx, my). */
  const graph = $('graph'), lupe = $('lupe');
  let v = null, l = null, m = 1, takt = 0;
  const px = (v, x) => v.w / 2 + (x - v.mx) * v.u;
  const py = (v, y) => v.h / 2 - (y - v.my) * v.u;
  const xBei = (v, p) => (p - v.w / 2) / v.u + v.mx;
  function flaeche(canvas) {
    const { w, h, W, H } = canvas === graph ? zeichenflaeche(graph) : { w: canvas.clientWidth, h: canvas.clientHeight, W: canvas.clientWidth, H: canvas.clientHeight }, dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (!w || !h) return null;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c, w, h, W, H, u: 1, mx: 0, my: 0 };
  }
  function messe() {
    // Ab iPad-Größe wächst alles mit, damit es am Beamer lesbar bleibt.
    m = Math.max(1, Math.min(1.8, innerWidth / 1180, innerHeight / 720));
    document.documentElement.style.setProperty('--m', m.toFixed(3));
    passeEin();
    v = flaeche(graph);
    l = z.lupe ? flaeche(lupe) : null;
    zeichne();
  }
  function male() { if (!takt) takt = requestAnimationFrame(zeichne); }

  function zeichne() {
    cancelAnimationFrame(takt);
    takt = 0;
    if (!v) return;
    v.u = Math.min(v.w / 7.5, v.h / 6.5) * z.sicht.zoom;
    v.mx = z.sicht.x; v.my = z.sicht.y;
    const y = f(z.x), da = Number.isFinite(y);
    v.c.clearRect(0, 0, v.W, v.H);
    const st = achsen(v, teilung(v, 46), true);
    if (l && da) rahmen(v, y);
    if (z.spur) maleSpur(v, y);
    inhalt(v);
    if (z.spur && !abl.grund) beschrifte(v, 'f′', px(v, z.x) + 23 * m, py(v, abl.m) + 13 * m, F.t, 17, 'center', true);
    achsenzahlen(v, st); // zuletzt, damit keine Zahl durchgestrichen wird
    setzeGriff('p', z.x, y, true);
    setzeGriff('q', xq(), f(xq()), z.sekante);
    if (!l) { setzeGriff('l', 0, 0, false); return; }
    l.c.clearRect(0, 0, l.w, l.h);
    l.u = v.u * z.zoom;
    l.mx = z.x; l.my = da ? y : 0;
    setzeGriff('l', xq(), f(xq()), z.sekante && da);
    if (!da) { beschrifte(l, `f(${deutsch(z.x)}) ist nicht definiert`, l.w / 2, l.h / 2, F.tinte, 15, 'center'); return; }
    const s = teilung(l, 46);
    achsen(l, s, false);
    inhalt(l);
    massstab(s);
  }

  function inhalt(v) {
    const y = f(z.x), x2 = xq(), y2 = f(x2), da = Number.isFinite(y), daQ = Number.isFinite(y2);
    kurve(v, F.f, 4.5 * m);
    if (z.tangente && !abl.grund) gerade(v, z.x, y, abl.m, F.t, 2.5 * m);
    if (z.sekante && da && daQ && z.h !== 0) {
      gerade(v, z.x, y, (y2 - y) / z.h, F.s, 2.5 * m);
      dreieck(v, z.x, y, x2, y2);
    }
    if (z.sekante && daQ && z.h !== 0) punkt(v, x2, y2, F.s, 'Q');
    if (da) punkt(v, z.x, y, F.tinte, 'P');
  }
  /* Zu jeder besuchten Stelle x ein Punkt in der Höhe der Tangentensteigung; der aktuelle Wert ist ein Ring. */
  function maleSpur(v, y) {
    const c = v.c;
    const scheibe = (a, b, r, farbe) => { c.beginPath(); c.arc(a, b, r * m, 0, 7); c.fillStyle = farbe; c.fill(); };
    for (const [x, k] of spur) { const a = px(v, x), b = py(v, k); if (a > -9 && a < v.w + 9 && b > -9 && b < v.h + 9) scheibe(a, b, 4, F.t); }
    if (abl.grund) return;
    const a = px(v, z.x), b = py(v, abl.m), p = py(v, y), ende = Math.max(-20, Math.min(v.h + 20, b));
    if (Math.abs(b - p) > 20 * m) {
      c.strokeStyle = F.t; c.lineWidth = 1.5 * m; c.setLineDash([2 * m, 5 * m]);
      c.beginPath(); c.moveTo(a, Math.max(-20, Math.min(v.h + 20, p))); c.lineTo(a, ende); c.stroke();
      c.setLineDash([]);
    }
    const r = Math.abs(b - p) < 14 * m ? 14 : 9; // liegt P darauf, bleibt der Ring außen herum sichtbar
    scheibe(a, b, r, F.t); scheibe(a, b, r - 2.5, '#fff');
    if (spur.has(z.x)) scheibe(a, b, 4, F.t);
  }
  function kurve(v, farbe, breite) {
    const c = v.c, weit = 4 * v.h;
    c.strokeStyle = farbe; c.lineWidth = breite; c.lineJoin = c.lineCap = 'round';
    c.beginPath();
    let vor = null;
    for (let i = 0; i <= 2 * v.W; i++) {
      const p = i / 2, w = f(xBei(v, p));
      if (!Number.isFinite(w)) { vor = null; continue; }
      const q = Math.max(-weit, Math.min(v.h + weit, py(v, w)));
      // Von einem Bildrand zum gegenüberliegenden: Polstelle, keine Verbindung
      if (vor === null || (vor < 0 && q > v.h) || (vor > v.h && q < 0)) c.moveTo(p, q); else c.lineTo(p, q);
      vor = q;
    }
    c.stroke();
  }
  function gerade(v, x, y, k, farbe, breite) {
    const c = v.c, r = Math.hypot(v.w, v.h) * 1.2 + Math.hypot(px(v, x) - v.w / 2, py(v, y) - v.h / 2), n = Math.hypot(1, k);
    c.strokeStyle = farbe; c.lineWidth = breite;
    c.beginPath();
    c.moveTo(px(v, x) - r / n, py(v, y) + (r * k) / n);
    c.lineTo(px(v, x) + r / n, py(v, y) - (r * k) / n);
    c.stroke();
  }
  function dreieck(v, x1, y1, x2, y2) {
    const c = v.c, a = px(v, x1), b = py(v, y1), d = px(v, x2), e = py(v, y2);
    if (Math.abs(d - a) < 3 * m) return;
    c.strokeStyle = F.s; c.lineWidth = 2 * m;
    c.setLineDash([6 * m, 5 * m]);
    // Weit außerhalb liegende Ecken kappen, sonst rechnet der Browser an Millionen Strichen.
    const kappe = (p, max) => Math.max(-50, Math.min(max + 50, p));
    c.beginPath(); c.moveTo(kappe(a, v.w), b); c.lineTo(kappe(d, v.w), b);
    if (d > -50 && d < v.w + 50) { c.moveTo(d, kappe(b, v.h)); c.lineTo(d, kappe(e, v.h)); }
    c.stroke();
    c.setLineDash([]);
    if (Math.abs(d - a) > 44 * m) {
      const mitte = (kappe(a, v.w) + kappe(d, v.w)) / 2;
      beschrifte(v, mitH() ? 'h' : 'Δx', mitte, b + (e < b ? 15 : -15) * m, F.s, 16, 'center', mitH());
    }
    if (Math.abs(e - b) > 40 * m && Math.abs(d - a) > 16 * m && d > 0 && d < v.w - 32 * m) beschrifte(v, 'Δy', d + (d > a ? 9 : -9) * m, (kappe(b, v.h) + kappe(e, v.h)) / 2, F.s, 16, d > a ? 'left' : 'right');
  }
  function punkt(v, x, y, farbe, name) {
    const c = v.c, a = px(v, x), b = py(v, y);
    if (a < -20 || a > v.w + 20 || b < -20 || b > v.h + 20) return;
    c.beginPath(); c.arc(a, b, 8 * m, 0, 7);
    c.fillStyle = farbe; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2 * m; c.stroke();
    // Liegen P und Q fast aufeinander, steht nur P dabei.
    if (name === 'Q' && Math.hypot(a - px(v, z.x), b - py(v, f(z.x))) < 26 * m) return;
    beschrifte(v, name, a - 15 * m, b - 15 * m, farbe, 17, 'center');
  }
  function beschrifte(v, t, x, y, farbe, groesse, ausrichtung, schraeg) {
    const c = v.c;
    c.font = `${schraeg ? 'italic ' : ''}600 ${groesse * m}px system-ui, -apple-system, sans-serif`;
    c.textAlign = ausrichtung; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4 * m; c.strokeText(t, x, y);
    c.fillStyle = farbe; c.fillText(t, x, y);
  }
  /* Der Ausschnitt der Lupe im großen Bild, mit Linien zu den nächsten Ecken der Lupe */
  function rahmen(v, y) {
    const feld = $('lupenfeld'), grund = graph.parentElement, ecke = { x: feld.offsetLeft - grund.offsetLeft, y: feld.offsetTop - grund.offsetTop };
    const c = v.c, a = px(v, z.x), b = py(v, y), klein = Math.min(l.w, l.h) / z.zoom < 26 * m;
    const bw = klein ? 13 * m : l.w / z.zoom / 2, bh = klein ? 13 * m : l.h / z.zoom / 2;
    c.strokeStyle = F.grau; c.lineWidth = 1.5 * m;
    c.beginPath();
    if (klein) c.arc(a, b, bw, 0, 7); else c.rect(a - bw, b - bh, 2 * bw, 2 * bh);
    c.stroke();
    c.strokeStyle = '#c3cbd6'; c.lineWidth = 1.5 * m;
    c.beginPath();
    if (ecke.y >= v.h) { // Lupe unter der Zeichnung: untere Ecken des Ausschnitts zu den oberen der Lupe
      const unten = b + (klein ? 0 : bh);
      if (b + bh < v.h) { c.moveTo(a - bw, unten); c.lineTo(ecke.x, ecke.y); c.moveTo(a + bw, unten); c.lineTo(ecke.x + feld.offsetWidth, ecke.y); }
    } else if (a + bw < v.w) { c.moveTo(a + (klein ? 0 : bw), b - bh); c.lineTo(ecke.x, ecke.y); c.moveTo(a + (klein ? 0 : bw), b + bh); c.lineTo(ecke.x, ecke.y + feld.offsetHeight); }
    c.stroke();
  }
  function massstab(s) {
    const c = l.c, b = s * l.u, x = l.w - 14 * m, y = l.h - 16 * m;
    beschrifte(l, `${deutsch(rund(z.zoom), 1)}‑fach`, 12 * m, 18 * m, F.tinte, 16, 'left');
    for (const [farbe, breite] of [['rgba(255,255,255,0.9)', 6], [F.tinte, 2]]) {
      c.strokeStyle = farbe; c.lineWidth = breite * m;
      c.beginPath(); c.moveTo(x - b, y - 5 * m); c.lineTo(x - b, y); c.lineTo(x, y); c.lineTo(x, y - 5 * m); c.stroke();
    }
    beschrifte(l, deutsch(s), x - b / 2, y - 14 * m, F.tinte, 14, 'center');
  }
  function teilung(v, minPx) {
    const min = (minPx * m) / v.u, p = 10 ** Math.floor(Math.log10(min));
    return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= min * 0.999);
  }
  const vielfache = (von, bis, s) => { const r = []; for (let k = Math.ceil(von / s); k * s <= bis; k++) r.push(k); return r; };
  function achsen(v, s, pfeile) {
    const c = v.c, kante = (p) => Math.round(p) + 0.5, n = 11 * m;
    const st = { s, kx: vielfache(xBei(v, 0), xBei(v, v.W), s), ky: vielfache(v.my - (v.H - v.h / 2) / v.u, v.my + v.h / 2 / v.u, s) };
    c.strokeStyle = 'rgba(24,32,44,0.12)'; c.lineWidth = 1;
    c.beginPath();
    for (const k of st.kx) { c.moveTo(kante(px(v, k * s)), 0); c.lineTo(kante(px(v, k * s)), v.H); }
    for (const k of st.ky) { c.moveTo(0, kante(py(v, k * s))); c.lineTo(v.W, kante(py(v, k * s))); }
    c.stroke();
    c.strokeStyle = c.fillStyle = F.tinte; c.lineWidth = 1.5 * m;
    const ax = py(v, 0), ay = px(v, 0);
    const spitze = (...p) => { if (!pfeile) return; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
    if (ax > -20 && ax < v.h + 20) { c.beginPath(); c.moveTo(0, ax); c.lineTo(v.w - (pfeile ? 3 : 0), ax); c.stroke(); spitze([v.w - 1, ax], [v.w - 1 - n, ax - n / 2], [v.w - 1 - n, ax + n / 2]); }
    if (ay > -20 && ay < v.w + 20) { c.beginPath(); c.moveTo(ay, v.H); c.lineTo(ay, pfeile ? 3 : 0); c.stroke(); spitze([ay, 1], [ay - n / 2, 1 + n], [ay + n / 2, 1 + n]); }
    return st;
  }
  function achsenzahlen(v, st) {
    const c = v.c;
    const schreibe = (t, x, y, al) => {
      c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = F.tinte;
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4 * m;
      c.strokeText(t, x, y); c.fillText(t, x, y);
    };
    c.font = `500 ${15 * m}px system-ui, -apple-system, sans-serif`;
    const ax = py(v, 0), ay = px(v, 0);
    // Liegt eine Achse außerhalb des Bildes, stehen ihre Zahlen am Rand.
    const y = Math.max(12 * m, Math.min(v.h - 14 * m, ax + 16 * m));
    for (const k of st.kx) { const x = px(v, k * st.s); if (k && x > 14 * m && x < v.w - 28 * m) schreibe(deutsch(k * st.s), x, y, 'center'); }
    const innen = ay < 40 * m, x = innen ? Math.max(6 * m, ay + 10 * m) : Math.min(v.w - 6 * m, ay - 11 * m);
    for (const k of st.ky) { const yk = py(v, k * st.s); if (k && yk > 28 * m && yk < v.h - 12 * m) schreibe(deutsch(k * st.s), x, yk, innen ? 'left' : 'right'); }
    c.font = `italic 500 ${18 * m}px system-ui, -apple-system, sans-serif`;
    if (ax > 0 && ax < v.h - 20 * m) schreibe('x', v.w - 12 * m, ax + 17 * m, 'center');
    if (ay > 24 * m && ay < v.w) schreibe('y', ay - 16 * m, 12 * m, 'center');
  }

  /* ---------- P und Q ziehen ---------- */
  /* Q hat auch in der Lupe einen Griff („l“): Dort lässt es sich fein verschieben, wenn es dicht an P liegt. */
  const GRIFFE = { p: () => v, q: () => v, l: () => l };
  function setzeGriff(id, x, y, an) {
    const el = $(`griff-${id}`), flaeche = GRIFFE[id]();
    if (zug) { if (!flaeche || !an) return; } // während des Ziehens bleibt jeder Griff bestehen, auch am Rand
    else {
      const a = flaeche && px(flaeche, x), b = flaeche && py(flaeche, y);
      el.hidden = !(flaeche && an && Number.isFinite(b) && a > -10 && a < flaeche.w + 10 && b > -10 && b < flaeche.h + 10);
      if (el.hidden) return;
    }
    const b = py(flaeche, y), rand = (p, max) => Math.max(0, Math.min(max, p));
    el.style.transform = `translate(${rand(px(flaeche, x), flaeche.w)}px, ${Number.isFinite(b) ? rand(b, flaeche.h) : flaeche.h / 2}px)`;
  }
  let zug = null;
  /* Liegen P und Q so dicht, dass sich ihre Griffe überdecken, entscheidet die Stelle der Berührung:
     Auf der Seite von Q (und genau auf P, wenn beide zusammenfallen) fasst man Q, auf der abgewandten Seite P. */
  function gemeint(id, ev) {
    if (id === 'l' || !z.sekante || $('griff-q').hidden || $('griff-p').hidden) return id;
    const r = graph.getBoundingClientRect(), a = px(v, z.x), b = py(v, f(z.x)), dx = px(v, xq()) - a, dy = py(v, f(xq())) - b, abstand = Math.hypot(dx, dy);
    if (abstand > 52) return id;
    if (abstand < 0.5) return 'q';
    const t = ((ev.clientX - r.left - a) * dx + (ev.clientY - r.top - b) * dy) / abstand;
    return t >= Math.max(0, abstand - 26) ? 'q' : 'p';
  }
  // Je stärker vergrößert, desto feiner rastet der Punkt ein.
  function raste(x) {
    const s = zug.id === 'l' ? Math.max(H_MIN, 10 ** Math.ceil(Math.log10(1.5 / l.u) - 1e-9)) : v.u > 300 * m ? 0.01 : 0.1;
    return glatt(Math.max(-X_MAX, Math.min(X_MAX, Math.round(x / s) * s)));
  }
  function setzeP(x) {
    if (!mitH()) z.h = glatt(z.x + z.h - x); // x₂ bleibt stehen
    if (x === z.x) return;
    z.x = x; zeichneSpur(); neu();
  }
  let spurUhr = 0, zuletzt = null;
  function zeichneSpur() {
    if (!z.spur || spurUhr) return;
    zuletzt = z.x;
    const a = Ableitung.an(z.fkt.f, z.x);
    if (!a.grund) spur.set(z.x, a.m);
    spurUhr = setTimeout(() => { spurUhr = 0; if (z.x !== zuletzt) { zeichneSpur(); texte(); male(); } }, SPUR_MS);
  }
  function loescheSpur() { clearTimeout(spurUhr); spurUhr = 0; spur.clear(); }
  function setzeQ(x) { z.h = glatt(x - z.x); neu(); }
  const stelle = (id) => (id === 'p' ? z.x : xq());
  for (const id of ['p', 'q', 'l']) {
    const el = $(`griff-${id}`);
    el.addEventListener('pointerdown', (ev) => {
      if (zug) return;
      ev.preventDefault();
      const wahl = gemeint(id, ev);
      $(`griff-${wahl}`).focus({ preventScroll: true });
      el.setPointerCapture(ev.pointerId);
      zug = { id: wahl, finger: ev.pointerId, versatz: ev.clientX - px(GRIFFE[wahl](), stelle(wahl)) };
    });
    el.addEventListener('pointermove', (ev) => {
      if (!zug || ev.pointerId !== zug.finger) return;
      const flaeche = GRIFFE[zug.id]();
      const x = raste(xBei(flaeche, Math.max(0, Math.min(flaeche.w, ev.clientX - zug.versatz))));
      if (x !== stelle(zug.id)) (zug.id === 'p' ? setzeP : setzeQ)(x);
    });
    for (const art of ['pointerup', 'pointercancel']) el.addEventListener(art, (ev) => { if (zug && ev.pointerId === zug.finger) { zug = null; male(); } });
    el.addEventListener('keydown', (ev) => {
      const r = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key];
      if (!r) return;
      ev.preventDefault();
      if (id === 'p') setzeP(schrittweise(z.x, r, X_MAX));
      else if (id === 'q') setzeQ(schrittweise(xq(), r, X_MAX));
      else { const s = Math.max(H_MIN, 10 ** Math.floor(Math.log10(40 / l.u))); setzeQ(glatt(Math.round(xq() / s + r) * s)); }
    });
  }

  /* ---------- Ansicht: mit einem Finger verschieben, mit zweien oder dem Mausrad zoomen ---------- */
  function finger(canvas, bewege) {
    const da = new Map();
    canvas.addEventListener('pointerdown', (ev) => {
      if (da.size >= 2) return;
      canvas.setPointerCapture(ev.pointerId);
      da.set(ev.pointerId, { x: ev.offsetX, y: ev.offsetY });
    });
    canvas.addEventListener('pointermove', (ev) => {
      if (!da.has(ev.pointerId)) return;
      const mitte = () => { const [p, q = p] = [...da.values()]; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, d: Math.hypot(p.x - q.x, p.y - q.y) }; };
      const vor = mitte();
      da.set(ev.pointerId, { x: ev.offsetX, y: ev.offsetY });
      const nach = mitte();
      bewege(vor, nach, da.size > 1 && vor.d > 10 && nach.d > 10 ? nach.d / vor.d : 1);
    });
    for (const art of ['pointerup', 'pointercancel']) canvas.addEventListener(art, (ev) => da.delete(ev.pointerId));
    canvas.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      const p = { x: ev.offsetX, y: ev.offsetY };
      bewege(p, p, Math.exp(-Math.max(-60, Math.min(60, ev.deltaY)) * 0.003));
    }, { passive: false });
  }
  finger(graph, (p, q, k) => {
    const s = z.sicht, neu = Math.max(0.1, Math.min(20, s.zoom * k));
    if (!v || (k === 1 && p.x === q.x && p.y === q.y)) return;
    const x = xBei(v, p.x), y = s.y - (p.y - v.h / 2) / v.u, u = (v.u * neu) / s.zoom;
    s.zoom = neu; s.x = x - (q.x - v.w / 2) / u; s.y = y + (q.y - v.h / 2) / u;
    v.u = u; v.mx = s.x; v.my = s.y;
    $('ansicht').hidden = false;
    male();
  });
  finger(lupe, (p, q, k) => { if (k !== 1) setzeZoom(z.zoom * k); });
  function ansicht() { z.sicht = { x: z.mitte[0], y: z.spur ? z.tief : z.mitte[1], zoom: z.spur ? 0.7 : 1 }; $('ansicht').hidden = true; }
  $('ansicht').addEventListener('click', () => { ansicht(); male(); });

  /* ---------- Bedienung ---------- */
  // Erst ansagen, wenn die Einstellung kurz ruht
  let sagUhr = 0;
  function neu() {
    texte(); male();
    clearTimeout(sagUhr);
    sagUhr = setTimeout(() => { $('ansage').textContent = beschreibung(); }, 700);
  }
  // Zum nächsten Zehntel; von 0,01 aus also auf 0 oder 0,1
  const schrittweise = (w, r, max) => glatt(Math.max(-max, Math.min(max, (r > 0 ? Math.floor(w * 10 + 1e-6) + 1 : Math.ceil(w * 10 - 1e-6) - 1) / 10)));
  const setzeH = (h) => { z.h = glatt(h); neu(); };
  const setzeZoom = (k) => { z.zoom = Math.max(1, Math.min(ZOOM_MAX, k)); neu(); };
  $('regler-x').addEventListener('input', (ev) => setzeP(glatt(Number(ev.target.value))));
  $('regler-h').addEventListener('input', (ev) => { const w = glatt(Number(ev.target.value)); if (mitH()) setzeH(w); else setzeQ(w); });
  $('regler-z').addEventListener('input', (ev) => setzeZoom(10 ** Number(ev.target.value)));
  for (const [knopf, r] of [['weniger', -1], ['mehr', 1]]) {
    $(`${knopf}-x`).addEventListener('click', () => setzeP(schrittweise(z.x, r, X_MAX)));
    $(`${knopf}-h`).addEventListener('click', () => { if (mitH()) setzeH(schrittweise(z.h, r, X_MAX)); else setzeQ(schrittweise(xq(), r, X_MAX)); });
    $(`${knopf}-z`).addEventListener('click', () => setzeZoom(r > 0 ? STUFEN.find((s) => s > z.zoom * 1.01) || ZOOM_MAX : STUFEN.findLast((s) => s < z.zoom * 0.99) || 1));
  }
  $('naeher').addEventListener('click', () => { const h = z.h / 10; setzeH(Math.abs(h) < H_MIN ? Math.sign(h) * H_MIN : h); });
  $('tangente').addEventListener('click', () => { z.tangente = !z.tangente; neu(); });
  $('sekante').addEventListener('click', () => { z.sekante = !z.sekante; neu(); });
  $('spur').addEventListener('click', () => {
    z.spur = !z.spur;
    if (z.spur) z.tangente = true; // Die Spur gehört zur Tangente; sie lässt sich danach trotzdem ausblenden.
    if ($('ansicht').hidden) ansicht(); // ein selbst gewählter Ausschnitt bleibt
    neu();
  });
  $('loeschen').addEventListener('click', () => { loescheSpur(); neu(); });
  $('mitLupe').addEventListener('click', () => { z.lupe = !z.lupe; neu(); messe(); });
  $('modus-h').addEventListener('click', () => { z.modus = 'h'; neu(); });
  $('modus-x').addEventListener('click', () => { z.modus = 'x'; neu(); });
  $('zurueck').addEventListener('click', () => {
    if ($('zurueck').matches(':focus-visible')) $('regler-x').focus({ preventScroll: true });
    Object.assign(z, START); setzeTerm(BEISPIELE[0].term); neu(); messe();
  });

  /* ---------- Funktionsterm ---------- */
  const feld = $('feld');
  function setzeTerm(text) {
    const i = BEISPIELE.findIndex((b) => b.term === text), b = BEISPIELE[i];
    z.fkt = Term.parse(text); z.text = text;
    feld.value = text;
    $('fehler').hidden = true;
    if (b) { z.x = b.x; z.h = b.h; }
    z.mitte = b ? b.mitte : [0, 1];
    z.tief = b ? b.tief : 0.6;
    loescheSpur();
    ansicht();
    markiere(i);
  }
  function markiere(i) { [...$('beispiele').children].forEach((k, j) => k.setAttribute('aria-pressed', i === j)); }
  BEISPIELE.forEach((b) => {
    const k = document.createElement('button');
    k.type = 'button'; k.className = 'knopf';
    k.innerHTML = math(Term.parse(b.term).mathml);
    k.addEventListener('click', () => { setzeTerm(b.term); neu(); });
    $('beispiele').append(k);
  });
  let fehlerUhr = 0;
  function pruefe(sofort) {
    clearTimeout(fehlerUhr);
    try {
      const t = Term.parse(feld.value);
      $('fehler').hidden = true;
      if (feld.value !== z.text) { z.fkt = t; z.text = feld.value; z.mitte = [0, 1]; z.tief = 0.6; loescheSpur(); markiere(BEISPIELE.findIndex((b) => b.term === z.text)); neu(); }
      return true;
    } catch (err) {
      const zeige = () => { $('fehler').textContent = err.message; $('fehler').hidden = false; };
      if (sofort) zeige(); else fehlerUhr = setTimeout(zeige, 1200);
      return false;
    }
  }
  feld.addEventListener('input', () => { pruefe(false); standZurueck(); });

  const loeschen = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10a1 1 0 011 1v10a1 1 0 01-1 1H7l-5-6zM9.5 7.5l5 5M14.5 7.5l-5 5"/></svg>';
  // [Beschriftung, einzufügender Text, Schreibmarke zurück, Ansage]
  const TASTEN = [
    ['7', '7'], ['8', '8'], ['9', '9'], ['(', '('], [')', ')'], [loeschen, null, 0, 'Löschen'],
    ['4', '4'], ['5', '5'], ['6', '6'], ['+', '+', 0, 'plus'], ['−', '−', 0, 'minus'], [math('<mi>x</mi>'), 'x'],
    ['1', '1'], ['2', '2'], ['3', '3'], ['·', '·', 0, 'mal'], [':', '/', 0, 'geteilt durch'], [math('<msup><mi>x</mi><mn>2</mn></msup>'), '²', 0, 'hoch zwei'],
    ['0', '0'], [',', ',', 0, 'Komma'], ['π', 'π'], ['e', 'e'], ['√', '√(', 0, 'Wurzel'], [math('<msup><mi>x</mi><mi>n</mi></msup>'), '^', 0, 'hoch'],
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
      else if (feld.value.length - (e - s) + ein.length <= 80) {
        feld.setRangeText(ein, s, e, 'end');
        if (zurueck) { const p = feld.selectionEnd - zurueck; feld.setSelectionRange(p, p); }
      }
      if (feld.selectionEnd === feld.value.length) feld.scrollLeft = feld.scrollWidth;
      pruefe(false); standZurueck();
    });
    $('tastatur').append(k);
  });
  const fertig = document.createElement('button');
  fertig.type = 'button'; fertig.className = 'knopf haupt fertig'; fertig.textContent = 'Fertig';
  $('tastatur').append(fertig);
  // Der Fokus bleibt im Feld, während die eigenen Tasten getippt werden.
  for (const art of ['pointerdown', 'mousedown']) $('tastatur').addEventListener(art, (ev) => ev.preventDefault());
  function tastatur(auf) {
    $('tastatur').hidden = !auf;
    $('beispiele').hidden = auf;
    document.documentElement.classList.toggle('tippt', auf);
  }
  function schliesse() {
    if (!pruefe(true)) { feld.value = z.text; $('fehler').hidden = true; clearTimeout(fehlerUhr); standZurueck(); }
    feld.blur();
    tastatur(false);
  }
  feld.addEventListener('focus', () => tastatur(true));
  // Bei einem Fehler bleibt die Tastatur offen und die Meldung steht da.
  fertig.addEventListener('click', () => { if (pruefe(true)) schliesse(); });
  feld.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' || (ev.key === 'Enter' && pruefe(true))) schliesse(); });
  document.addEventListener('pointerdown', (ev) => { if (!$('tastatur').hidden && !$('funktion').contains(ev.target)) schliesse(); });

  /* ---------- Start ---------- */
  addEventListener('hashchange', () => { lies(); texte(); messe(); });
  addEventListener('resize', messe);
  lies();
  texte();
  messe();
  const beobachter = new ResizeObserver(messe);
  beobachter.observe(graph.parentElement); beobachter.observe(lupe);
  new ResizeObserver(passeEin).observe(document.querySelector('.oben')); // Breite der Anzeige; im Vollbild rückt die Zeile ein
})();
