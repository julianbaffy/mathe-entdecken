(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const F = { tinte: '#18202c', grau: '#7c899b', kurven: ['#00756a', '#1a5bb8', '#b8203f'] }; // f, f′, f″
  const SPUR_MS = 50; // Bei Bewegung kommt höchstens alle 50 Millisekunden ein Punkt zur Spur.
  // weit: sichtbarer Bereich von -weit bis weit
  const BEISPIELE = [
    { term: 'x²', weit: 3 }, { term: 'x³', weit: 2 }, { term: 'x^4', weit: 1.8 },
    { term: 'x³−3x', weit: 3 }, { term: 'x^4−2x²', weit: 2.2 }, { term: 'sin(x)', weit: 7 },
  ];
  const ERSTES = 3, WEIT = 5, X_MAX = 20;
  const START = { mit1: true, mit2: false, tangente: false, erklaerung: false, punkte: false, spur: false };
  const z = { ...START, text: '', x: 1, an: null, weit: WEIT, a: -WEIT, b: WEIT };
  let fkt = null; // { f, mathml }
  const spur = new Map(); // Stelle -> [f′, f″]

  /* ---------- Zahlen ---------- */
  const glatt = (v, n = 5) => Number(v.toFixed(n)) + 0;
  const deutsch = (v, n = 3) => String(glatt(v, n)).replace('.', ',').replace('-', '−');
  const genau = (v, n = 3) => Math.abs(v - glatt(v, n)) < 1e-7 * (1 + Math.abs(v));
  const mn = (v) => { const t = deutsch(v); return t[0] === '−' ? `<mrow><mo form="prefix">−</mo><mn>${t.slice(1)}</mn></mrow>` : `<mn>${t}</mn>`; };
  const math = (s) => `<math>${s}</math>`;
  const STRICH = ['', '<mo lspace="0.06em" rspace="0">′</mo>', '<mo lspace="0.06em" rspace="0">″</mo>'];
  const fVon = (i, s) => `<mrow><mi>f</mi>${STRICH[i]}<mo stretchy="false">(</mo>${s}<mo stretchy="false">)</mo></mrow>`;
  const g = (i, x) => (i ? (i === 1 ? z.an.f1(x) : z.an.f2(x)) : fkt.f(x));
  const vz = (v) => (Math.abs(v) < 1e-7 ? 0 : Math.sign(v));
  const sichtbar = () => [0, 1, 2].filter((i) => !i || z[`mit${i}`]);
  const stelle = (x) => z.an.stellen.find((s) => Math.abs(s.x - x) < 1e-6);

  /* ---------- Erklärung: was an der Stelle gilt, passend zu den sichtbaren Graphen ---------- */
  function erklaere() {
    const f = '<i>f</i>', f1 = '<i>f</i>′', f2 = '<i>f</i>″', wechsel = (a) => (a > 0 ? 'von − nach +' : 'von + nach −');
    const y = g(0, z.x), k = g(1, z.x), q = g(2, z.x), s = stelle(z.x), mit1 = z.mit1, mit2 = z.mit2;
    if (!Number.isFinite(y)) return `${f} ist hier nicht definiert.`;
    const null0 = s && s.null0 ? '<span class="neben">eine Nullstelle und </span>' : '';
    if (!Number.isFinite(k)) {
      const p = s && (s.extrem === 'hoch' ? 'einen <b>Hochpunkt</b>' : s.extrem === 'tief' ? 'einen <b>Tiefpunkt</b>' : '');
      return p ? `${f} hat hier ${null0}${p}, aber mit einem Knick: ${f1} ist hier nicht definiert.` : `${f} ist hier nicht differenzierbar: ${f1} ist nicht definiert.`;
    }
    if (s && (s.extrem === 'hoch' || s.extrem === 'tief')) {
      const hoch = s.extrem === 'hoch';
      return `${f} hat hier ${null0}einen <b>${hoch ? 'Hochpunkt' : 'Tiefpunkt'}</b>${mit1 ? `: ${f1} ist 0 und wechselt ${wechsel(hoch ? -1 : 1)}` : ''}.`
        + (mit2 && Number.isFinite(q) ? (vz(q) ? ` ${f2} ist ${q < 0 ? 'negativ' : 'positiv'}.` : ` ${f2} ist auch 0 und entscheidet hier nichts.`) : '');
    }
    if (s && s.extrem === 'sattel') {
      return `${f} hat hier ${null0}einen <b>Sattelpunkt</b>${mit1 ? `: ${f1} ist 0, wechselt aber das Vorzeichen nicht` : ''}.`
        + (mit2 ? ` ${f2} ist 0 und wechselt ${wechsel(s.wende[1])}.` : '');
    }
    if (s && s.wende) {
      return `${f} hat hier ${null0}einen <b>Wendepunkt</b>${mit2 ? (Number.isFinite(q) ? `: ${f2} ist 0 und wechselt ${wechsel(s.wende[1])}` : `: ${f2} springt ${wechsel(s.wende[1])}`) : ''}.`
        + (mit1 ? ` ${f1} hat hier einen ${s.wende[1] > 0 ? 'Tiefpunkt' : 'Hochpunkt'}.` : '');
    }
    const steigt = vz(k), vorn = s && s.null0 ? `<span class="neben">${f} hat hier eine Nullstelle. </span>` : '';
    const eins = vorn + (steigt ? `${f} ${steigt > 0 ? 'steigt' : 'fällt'}${mit1 ? `: ${f1} ist ${steigt > 0 ? 'positiv' : 'negativ'}` : ''}.` : `${f} ist hier waagerecht${mit1 ? `: ${f1} ist 0` : ''}.`);
    if (!Number.isFinite(q)) return eins;
    if (!vz(q)) return `${eins} ${s && s.flach ? (mit2 ? `${f2} ist 0, wechselt aber das Vorzeichen nicht: kein Wendepunkt.` : '') : `${f} ist nicht gekrümmt${mit2 ? `: ${f2} ist 0` : ''}.`}`;
    const links = q > 0, gruende = [mit1 && `${f1} ${links ? 'steigt' : 'fällt'}`, mit2 && `${f2} ist ${links ? 'positiv' : 'negativ'}`].filter(Boolean).join(', ');
    return `${eins} ${f} ist ${links ? 'linksgekrümmt' : 'rechtsgekrümmt'}${gruende ? `: ${gruende}` : ''}.`;
  }
  const klartext = (html) => html.replace(/<[^>]*>/g, '').replace(/f″/g, 'f zwei Strich').replace(/f′/g, 'f Strich').replace(/von \+ nach −/g, 'von plus nach minus').replace(/von − nach \+/g, 'von minus nach plus');
  const beschreibung = () => `x 0 gleich ${deutsch(z.x).replace('−', 'minus ')}. ${klartext(erklaere())}`;

  /* ---------- Anzeige ---------- */
  function texte() {
    const gx = genau(z.x) ? '=' : '≈';
    $('term-f').innerHTML = math(`${fVon(0, '<mi>x</mi>')}<mo>=</mo>${fkt.mathml}`);
    $('satz').innerHTML = erklaere();
    for (const i of [0, 1, 2]) {
      const w = g(i, z.x), kopf = fVon(i, mn(z.x));
      $(`stand-${i}`).innerHTML = Number.isFinite(w) ? math(`${kopf}<mo>${genau(w) && gx === '=' ? '=' : '≈'}</mo>${mn(w)}`)
        : `${math(kopf)}<span class="hinweis"> ${i ? 'existiert nicht' : 'ist nicht definiert'}</span>`;
    }
    $('wert-x').innerHTML = math(`<msub><mi>x</mi><mn>0</mn></msub><mo>${gx}</mo>${mn(z.x)}`);
    const r = $('regler-x');
    r.min = z.a; r.max = z.b; r.value = z.x;
    r.setAttribute('aria-valuetext', beschreibung());
    $('weniger-x').disabled = z.x <= z.a + 1e-9; $('mehr-x').disabled = z.x >= z.b - 1e-9;
    for (const n of Object.keys(START)) $(n).setAttribute('aria-pressed', z[n]);
    $('spur').disabled = !z.mit1 && !z.mit2;
    $('loeschen').disabled = $('spur').disabled || !z.spur || !spur.size;
    document.documentElement.classList.toggle('ohne-satz', !z.erklaerung);
    graph.setAttribute('aria-label', `Graphen von ${['f', 'f Strich', 'f zwei Strich'].filter((_, i) => sichtbar().includes(i)).join(', ')}. ${beschreibung()}`);
    standZurueck();
    passeEin();
    merke();
  }
  // Solange nichts verändert ist, gibt es nichts zurückzusetzen.
  function standZurueck() {
    const t = BEISPIELE[ERSTES].term;
    $('zurueck').disabled = feldEin.value === t && z.text === t && z.x === 1 && Object.keys(START).every((k) => z[k] === START[k]);
  }
  /* Passt die Erklärung auf schmalen Fenstern nicht, entfällt zuerst der Hinweis auf die Nullstelle, dann wird die Schrift kleiner. */
  // Lange Terme werden kleiner; erst wenn das nicht reicht, lassen sie sich schieben.
  function passeEin() {
    const el = $('term-f'), satz = $('satz'), zuLang = () => satz.clientHeight && satz.scrollHeight > satz.clientHeight + 8;
    satz.classList.remove('kurz', 'klein');
    if (zuLang()) satz.classList.add('kurz');
    if (zuLang()) satz.classList.add('klein');
    el.style.fontSize = '';
    if (el.clientWidth && el.scrollWidth > el.clientWidth + 1) el.style.fontSize = `${Math.max(0.62, (el.clientWidth / el.scrollWidth) * 0.985) * parseFloat(getComputedStyle(el).fontSize)}px`;
  }

  /* ---------- Adresse ---------- */
  // Die Einstellung steht in der Adresse: Sie übersteht das Neuladen und lässt sich als Link weitergeben.
  let merkUhr = 0;
  function merke() {
    clearTimeout(merkUhr);
    merkUhr = setTimeout(() => {
      const t = [];
      if (z.text !== BEISPIELE[ERSTES].term) t.push(`f=${encodeURIComponent(z.text)}`);
      if (z.x !== 1) t.push(`x=${glatt(z.x)}`);
      for (const n of Object.keys(START)) if (z[n] !== START[n]) t.push(`${n}=${z[n] ? 1 : 0}`);
      const hash = t.length ? '#' + t.join('&') : '';
      try { history.replaceState(null, '', hash || location.pathname + location.search); } catch { /* ohne Adresse weiter */ }
      if (window.parent !== window) window.parent.postMessage({ typ: 'adresse', hash }, '*'); // Rahmenseite app/ übernimmt die Einstellung
    }, 300);
  }
  function lies() {
    const t = new URLSearchParams(location.hash.slice(1)), x = parseFloat((t.get('x') || '1').replace(',', '.'));
    let text = (t.get('f') || BEISPIELE[ERSTES].term).slice(0, 80);
    try { Term.parse(text); } catch { text = BEISPIELE[ERSTES].term; }
    for (const n of Object.keys(START)) z[n] = t.has(n) ? t.get(n) === '1' : START[n];
    setzeTerm(text);
    z.x = Number.isFinite(x) ? Math.max(z.a, Math.min(z.b, x)) : 1;
    const s = z.an.stellen.find((s) => Math.abs(s.x - z.x) < 2e-5);
    if (s) z.x = s.x;
  }

  /* ---------- Zeichnen ---------- */
  const graph = $('graph');
  let W = 0, c = null, B = 0, H = 0, m = 1, u = 1, takt = 0, felder = [];
  const px = (x) => (x - z.a) * u;
  const xBei = (p) => p / u + z.a;
  const py = (v, y) => v.unten - ((y - v.von) / (v.bis - v.von)) * (v.unten - v.oben);
  function messe() {
    // Ab iPad-Größe wächst alles mit, damit es am Beamer lesbar bleibt.
    m = Math.max(1, Math.min(1.8, innerWidth / 1180, innerHeight / 720));
    document.documentElement.style.setProperty('--m', m.toFixed(3));
    passeEin();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    ({ w: B, h: H, W } = zeichenflaeche(graph, false));
    if (!B || !H) return;
    graph.width = Math.round(W * dpr); graph.height = Math.round(H * dpr);
    c = graph.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    zeichne();
  }
  function male() { if (!takt) takt = requestAnimationFrame(zeichne); }

  /* Höhenbereich eines Graphen: alles, was in der Mitte des Fensters und an den besonderen Stellen liegt.
     Ausreißer an Polstellen zählen nicht mit. */
  function hoehen(i) {
    const w = [], mitte = (z.a + z.b) / 2, r = (z.b - z.a) * 0.35;
    for (let k = -40; k <= 40; k++) { const y = g(i, mitte + (k * r) / 40 + 1e-6); if (Number.isFinite(y)) w.push(y); }
    const b = w.map(Math.abs).sort((p, q) => p - q), grenze = 20 * (b[b.length >> 1] || 0) + 1;
    const gut = w.filter((y) => Math.abs(y) <= grenze);
    for (const s of z.an.stellen) if (s.x > z.a && s.x < z.b) { const y = g(i, s.x); if (Number.isFinite(y)) gut.push(y); }
    let von = Math.min(0, ...gut), bis = Math.max(0, ...gut);
    const fehlt = 2 - (bis - von);
    if (fehlt > 0) { von -= fehlt / 2; bis += fehlt / 2; }
    const d = bis - von;
    return [von - 0.14 * d, bis + 0.2 * d];
  }
  /* Kurven und Höhen hängen nur von Term und Fenster ab und werden dafür nur einmal berechnet. */
  let vorrat = {};
  function kurvenpunkte(i) {
    const schluessel = [z.text, z.a, z.b, B, W].join();
    if (vorrat.schluessel !== schluessel) vorrat = { schluessel };
    if (!vorrat[i]) {
      const p = [];
      for (let k = 0; k <= W; k++) p.push(g(i, xBei(k)));
      vorrat[i] = { p, h: hoehen(i) };
    }
    return vorrat[i];
  }

  function zeichne() {
    cancelAnimationFrame(takt);
    takt = 0;
    if (!c) return;
    u = B / (z.b - z.a);
    c.fillStyle = '#f2f4f7'; c.fillRect(0, 0, W, H);
    const da = sichtbar(), luecke = 8 * m, frei = H - luecke * (da.length - 1), teile = da.map((i) => (i ? 1 : 1.25)), summe = teile.reduce((p, q) => p + q);
    let y = 0;
    felder = da.map((i, k) => {
      const h = (frei * teile[k]) / summe, { p, h: [von, bis] } = kurvenpunkte(i), v = { i, p, von, bis, oben: y, unten: y + h };
      y += h + luecke;
      return v;
    });
    for (const i of [0, 1, 2]) {
      const v = felder.find((v) => v.i === i), el = $(`stand-${i}`);
      el.hidden = !v;
      if (v) el.style.transform = `translate(${8}px, ${v.oben / m + 6}px)`;
    }
    for (const v of felder) feld(v, () => { c.fillStyle = '#fff'; c.fillRect(0, v.oben, W, v.unten - v.oben); v.st = achsen(v); });
    if (z.punkte) stellenlinien();
    const a = px(z.x);
    linie([[a, 0], [a, H]], F.tinte, 1.5, [5, 5]);
    for (const v of felder) feld(v, () => inhalt(v));
    for (const v of felder) feld(v, () => achsenzahlen(v));
  }
  function feld(v, tu) { c.save(); c.beginPath(); c.rect(0, v.oben, W, v.unten - v.oben); c.clip(); tu(); c.restore(); }
  function linie(p, farbe, breite, muster) {
    c.strokeStyle = farbe; c.lineWidth = breite * m; c.lineCap = 'butt';
    c.setLineDash((muster || []).map((s) => s * m));
    c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.stroke();
    c.setLineDash([]);
  }
  function scheibe(x, y, r, farbe, rand) {
    c.beginPath(); c.arc(x, y, r * m, 0, 7); c.fillStyle = farbe; c.fill();
    if (rand) { c.strokeStyle = rand; c.lineWidth = 2 * m; c.stroke(); }
  }

  function inhalt(v) {
    const farbe = F.kurven[v.i], w = g(v.i, z.x), a = px(z.x), b = py(v, w), da = Number.isFinite(w), alsSpur = z.spur && v.i;
    if (alsSpur) {
      for (const [x, y] of spur) if (Number.isFinite(y[v.i - 1])) { const p = px(x), q = py(v, y[v.i - 1]); if (p > -9 && p < B + 9 && q > v.oben - 9 && q < v.unten + 9) scheibe(p, q, 3.5, farbe); }
    } else kurve(v, farbe);
    if (z.tangente && da && v.i < 2 && (v.i === 0 || z.mit2)) {
      const k = g(v.i + 1, z.x);
      if (Number.isFinite(k)) tangente(v, a, b, k, F.kurven[v.i + 1]);
    }
    if (z.punkte) marken(v);
    if (!da) return;
    if (v.i) linie([[a, py(v, 0)], [a, Math.max(v.oben - 9, Math.min(v.unten + 9, b))]], farbe, 3.5); // die Höhe ist der Wert der Ableitung
    scheibe(a, b, 7.5, v.i ? farbe : F.tinte, '#fff');
  }
  function kurve(v, farbe) {
    const weit = 4 * H;
    c.strokeStyle = farbe; c.lineWidth = 3.5 * m; c.lineJoin = c.lineCap = 'round';
    c.beginPath();
    let vor = null;
    v.p.forEach((w, k) => {
      if (!Number.isFinite(w)) { vor = null; return; }
      const q = Math.max(v.oben - weit, Math.min(v.unten + weit, py(v, w)));
      // Von einem Bildrand zum gegenüberliegenden: Polstelle, keine Verbindung. Ein Sprung der Ableitung am Knick auch nicht.
      const pol = vor !== null && ((vor < v.oben && q > v.unten) || (vor > v.unten && q < v.oben));
      const sprung = vor !== null && v.i && Math.abs(q - vor) > 24 * m && k > 1 && k < W && Math.abs(v.p[k - 1] - v.p[k - 2]) < 0.1 * Math.abs(w - v.p[k - 1]) && Math.abs(v.p[k + 1] - w) < 0.1 * Math.abs(w - v.p[k - 1]);
      if (vor === null || pol || sprung) c.moveTo(k, q); else c.lineTo(k, q);
      vor = q;
    });
    c.stroke();
  }
  function tangente(v, a, b, k, farbe) {
    const s = (k * (v.unten - v.oben)) / (v.bis - v.von) / u, r = (130 * m) / Math.hypot(1, s); // Steigung im Bild
    linie([[a - r, b + r * s], [a + r, b - r * s]], farbe, 2.5);
  }

  /* Besondere Punkte: H, T, S und W auf f und die zugehörigen Stellen auf f′ und f″ */
  const NAMEN = { hoch: 'H', tief: 'T', sattel: 'S' };
  const besondere = () => z.an.stellen.filter((s) => (s.extrem || s.wende) && s.x >= z.a && s.x <= z.b);
  function stellenlinien() { for (const s of besondere()) linie([[px(s.x), 0], [px(s.x), H]], '#b4bdc9', 1.2); }
  function marken(v) {
    for (const s of besondere()) {
      const y = g(v.i, s.x);
      if (!Number.isFinite(y) || (v.i === 2 && !s.wende)) continue;
      const a = px(s.x), b = py(v, y);
      scheibe(a, b, 5, '#fff', F.kurven[v.i]);
      if (v.i) continue;
      const oben = s.extrem === 'tief' ? b + 18 * m > v.unten - 6 * m : b - 18 * m > v.oben + 8 * m;
      schreibe(s.extrem ? NAMEN[s.extrem] : 'W', a + (s.extrem === 'hoch' || s.extrem === 'tief' ? 0 : 14 * m), b + (oben ? -18 : 18) * m, F.kurven[0], 'center', `650 ${16 * m}px`);
    }
  }

  function teilung(proPx, minPx) {
    const min = minPx * m * proPx, p = 10 ** Math.floor(Math.log10(min));
    return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= min * 0.999);
  }
  const vielfache = (von, bis, s) => { const r = []; for (let k = Math.ceil(von / s); k * s <= bis; k++) r.push(k); return r; };
  function achsen(v) {
    const kante = (p) => Math.round(p) + 0.5, n = 10 * m, sx = teilung(1 / u, 46), sy = teilung((v.bis - v.von) / (v.unten - v.oben), 30);
    const st = { sx, sy, kx: vielfache(z.a, z.b, sx), ky: vielfache(v.von, v.bis, sy) };
    c.strokeStyle = 'rgba(24,32,44,0.12)'; c.lineWidth = 1;
    c.beginPath();
    for (const k of st.kx) { c.moveTo(kante(px(k * sx)), v.oben); c.lineTo(kante(px(k * sx)), v.unten); }
    for (const k of st.ky) { c.moveTo(0, kante(py(v, k * sy))); c.lineTo(B, kante(py(v, k * sy))); }
    c.stroke();
    const ax = py(v, 0), ay = px(0), spitze = (...p) => { c.fillStyle = F.tinte; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
    linie([[0, ax], [B - 3, ax]], F.tinte, 1.5); spitze([B - 1, ax], [B - 1 - n, ax - n / 2], [B - 1 - n, ax + n / 2]);
    if (ay > -20 && ay < B + 20) { linie([[ay, v.unten], [ay, v.oben + 3]], F.tinte, 1.5); spitze([ay, v.oben + 1], [ay - n / 2, v.oben + 1 + n], [ay + n / 2, v.oben + 1 + n]); }
    return st;
  }
  function schreibe(t, x, y, farbe, ausrichtung, schrift) {
    c.font = `${schrift} system-ui, -apple-system, sans-serif`;
    c.textAlign = ausrichtung; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4 * m; c.strokeText(t, x, y);
    c.fillStyle = farbe; c.fillText(t, x, y);
  }
  function achsenzahlen(v) {
    const { sx, sy, kx, ky } = v.st, ax = py(v, 0), ay = px(0), s = `500 ${14 * m}px`;
    const y = ax + 15 * m < v.unten - 6 * m ? ax + 15 * m : ax - 13 * m;
    for (const k of kx) { const x = px(k * sx); if (k && x > 14 * m && x < B - 28 * m) schreibe(deutsch(k * sx, 5), x, y, F.tinte, 'center', s); }
    const innen = ay < 46 * m, x = innen ? Math.max(6 * m, ay + 9 * m) : Math.min(B - 6 * m, ay - 9 * m);
    // Oben links steht der Funktionswert; dort keine Zahlen, wenn die y-Achse ganz links liegt.
    for (const k of ky) { const q = py(v, k * sy); if (k && q > v.oben + (innen ? 40 : 22) * m && q < v.unten - 10 * m && Math.abs(q - y) > 13 * m) schreibe(deutsch(k * sy, 5), x, q, F.tinte, innen ? 'left' : 'right', s); }
    schreibe('x', B - 11 * m, ax + (y > ax ? 15 : -13) * m, F.tinte, 'center', `italic 500 ${17 * m}px`);
  }

  /* ---------- Stelle x₀ verschieben ---------- */
  let spurUhr = 0, zuletzt = null, sagUhr = 0;
  function zeichneSpur() {
    if (!z.spur || spurUhr) return;
    zuletzt = z.x;
    spur.set(z.x, [g(1, z.x), g(2, z.x)]);
    spurUhr = setTimeout(() => { spurUhr = 0; if (z.x !== zuletzt) { zeichneSpur(); texte(); male(); } }, SPUR_MS);
  }
  function loescheSpur() { clearTimeout(spurUhr); spurUhr = 0; spur.clear(); }
  // Erst ansagen, wenn die Einstellung kurz ruht
  function neu() {
    texte(); male();
    clearTimeout(sagUhr);
    sagUhr = setTimeout(() => { $('ansage').textContent = beschreibung(); }, 700);
  }
  function setzeX(x) {
    x = Math.max(z.a, Math.min(z.b, x));
    if (x === z.x) return;
    z.x = x; zeichneSpur(); neu();
  }
  // An besonderen Stellen bleibt der Punkt leicht hängen, sonst rastet er auf glatte Werte ein.
  function raste(x) {
    const nah = Math.min(7 / u, 0.06 * (z.b - z.a) / 6);
    const s = z.an.stellen.filter((s) => s.x >= z.a && s.x <= z.b).reduce((p, s) => (Math.abs(s.x - x) < Math.abs((p ? p.x : Infinity) - x) ? s : p), null);
    if (s && Math.abs(s.x - x) <= nah) return s.x;
    const r = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5].find((r) => r * u >= 4) || 1;
    return glatt(Math.round(x / r) * r);
  }
  // Zum nächsten Zehntel; liegt eine besondere Stelle dazwischen, zuerst dorthin
  function schritt(r) {
    const ziel = glatt((r > 0 ? Math.floor(z.x * 10 + 1e-6) + 1 : Math.ceil(z.x * 10 - 1e-6) - 1) / 10);
    const s = z.an.stellen.filter((s) => (s.x - z.x) * r > 1e-6 && (ziel - s.x) * r > 1e-6).sort((p, q) => (p.x - q.x) * r)[0];
    setzeX(s ? s.x : ziel);
  }
  $('regler-x').addEventListener('input', (ev) => { setzeX(raste(Number(ev.target.value))); ev.target.value = z.x; });
  $('regler-x').addEventListener('keydown', (ev) => {
    const r = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key];
    if (r) { ev.preventDefault(); schritt(r); }
  });
  $('weniger-x').addEventListener('click', () => schritt(-1));
  $('mehr-x').addEventListener('click', () => schritt(1));

  /* Ein Finger verschiebt die Stelle, zwei Finger oder das Mausrad ändern den Ausschnitt. */
  const finger = new Map();
  let zieht = false, zwei = false;
  const ort = (ev) => ev.clientX - graph.getBoundingClientRect().left;
  function fenster(a, b) {
    const w = Math.max(0.5, Math.min(2 * X_MAX, b - a)), mitte = Math.max(-X_MAX + w / 2, Math.min(X_MAX - w / 2, (a + b) / 2));
    z.a = mitte - w / 2; z.b = mitte + w / 2; u = B / w;
    $('ansicht').hidden = false;
    z.x = Math.max(z.a, Math.min(z.b, z.x));
    texte(); male();
  }
  function ansicht() { z.a = -z.weit; z.b = z.weit; $('ansicht').hidden = true; z.x = Math.max(z.a, Math.min(z.b, z.x)); }
  graph.addEventListener('pointerdown', (ev) => {
    if (finger.size >= 2 || (ev.pointerType === 'mouse' && ev.button)) return;
    graph.setPointerCapture(ev.pointerId);
    finger.set(ev.pointerId, { x: ort(ev) });
    zwei = finger.size > 1 || (zwei && finger.size > 0);
    // Ein Finger könnte auch blättern oder zoomen wollen; er zählt erst ab der ersten Bewegung zur Seite oder beim Loslassen.
    zieht = ev.pointerType === 'mouse' && !zwei;
    if (zieht) setzeX(raste(xBei(ort(ev))));
  });
  graph.addEventListener('pointermove', (ev) => {
    const vor = finger.get(ev.pointerId);
    if (!vor) return;
    if (finger.size === 1) {
      if (zwei) return;
      if (!zieht && Math.abs(ort(ev) - vor.x) < 4) return;
      zieht = true;
      setzeX(raste(xBei(ort(ev))));
      return;
    }
    const lage = () => { const [p, q] = [...finger.values()]; return { x: (p.x + q.x) / 2, d: Math.max(30, Math.abs(p.x - q.x)) }; };
    const p = lage();
    finger.set(ev.pointerId, { x: ort(ev) });
    const q = lage(), w = ((z.b - z.a) * p.d) / q.d, x = xBei(p.x), a = x - (q.x / B) * w;
    fenster(a, a + w);
  });
  for (const art of ['pointerup', 'pointercancel']) graph.addEventListener(art, (ev) => {
    if (!finger.delete(ev.pointerId)) return;
    if (art === 'pointerup' && !zieht && !zwei) setzeX(raste(xBei(ort(ev))));
    if (!finger.size) zieht = zwei = false;
  });
  graph.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) { const d = ev.deltaX / u; fenster(z.a + d, z.b + d); return; }
    const k = Math.exp(Math.max(-60, Math.min(60, ev.deltaY)) * 0.003), x = xBei(ort(ev)), w = Math.max(0.5, Math.min(2 * X_MAX, (z.b - z.a) * k)), a = x - (ort(ev) / B) * w;
    fenster(a, a + w);
  }, { passive: false });
  $('ansicht').addEventListener('click', () => { ansicht(); neu(); });

  /* ---------- Schalter ---------- */
  for (const n of Object.keys(START)) $(n).addEventListener('click', () => { z[n] = !z[n]; neu(); });
  $('loeschen').addEventListener('click', () => { loescheSpur(); neu(); });
  $('zurueck').addEventListener('click', () => {
    if ($('zurueck').matches(':focus-visible')) $('regler-x').focus({ preventScroll: true });
    Object.assign(z, START); setzeTerm(BEISPIELE[ERSTES].term); z.x = 1; neu();
  });

  /* ---------- Funktionsterm ---------- */
  const feldEin = $('feld');
  function nimm(t, text, weit) {
    fkt = t; z.text = text; z.an = Analyse.von(t.f, X_MAX); z.weit = weit;
    loescheSpur();
  }
  function setzeTerm(text) {
    const i = BEISPIELE.findIndex((b) => b.term === text);
    nimm(Term.parse(text), text, i < 0 ? WEIT : BEISPIELE[i].weit);
    feldEin.value = text;
    $('fehler').hidden = true;
    ansicht();
    markiere(i);
  }
  function markiere(i) { [...$('beispiele').children].forEach((k, j) => k.setAttribute('aria-pressed', i === j)); }
  BEISPIELE.forEach((b) => {
    const k = document.createElement('button');
    k.type = 'button'; k.className = 'knopf';
    k.innerHTML = math(Term.parse(b.term).mathml);
    k.addEventListener('click', () => { setzeTerm(b.term); z.x = 1; neu(); });
    $('beispiele').append(k);
  });
  let fehlerUhr = 0;
  function pruefe(sofort) {
    clearTimeout(fehlerUhr);
    try {
      const t = Term.parse(feldEin.value);
      $('fehler').hidden = true;
      if (feldEin.value !== z.text) {
        const i = BEISPIELE.findIndex((b) => b.term === feldEin.value);
        nimm(t, feldEin.value, i < 0 ? WEIT : BEISPIELE[i].weit);
        if ($('ansicht').hidden) ansicht(); // ein selbst gewählter Ausschnitt bleibt
        markiere(i); neu();
      }
      return true;
    } catch (err) {
      const zeige = () => { $('fehler').textContent = err.message; $('fehler').hidden = false; };
      if (sofort) zeige(); else fehlerUhr = setTimeout(zeige, 1200);
      return false;
    }
  }
  feldEin.addEventListener('input', () => { pruefe(false); standZurueck(); });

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
      let s = feldEin.selectionStart, e = feldEin.selectionEnd;
      if (ein === null) { if (s === e && s > 0) s--; feldEin.setRangeText('', s, e, 'end'); }
      else if (feldEin.value.length - (e - s) + ein.length <= 80) {
        feldEin.setRangeText(ein, s, e, 'end');
        if (zurueck) { const p = feldEin.selectionEnd - zurueck; feldEin.setSelectionRange(p, p); }
      }
      if (feldEin.selectionEnd === feldEin.value.length) feldEin.scrollLeft = feldEin.scrollWidth;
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
    if (!pruefe(true)) { feldEin.value = z.text; $('fehler').hidden = true; clearTimeout(fehlerUhr); standZurueck(); }
    feldEin.blur();
    tastatur(false);
  }
  feldEin.addEventListener('focus', () => tastatur(true));
  // Bei einem Fehler bleibt die Tastatur offen und die Meldung steht da.
  fertig.addEventListener('click', () => { if (pruefe(true)) schliesse(); });
  feldEin.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' || (ev.key === 'Enter' && pruefe(true))) schliesse(); });
  document.addEventListener('pointerdown', (ev) => { if (!$('tastatur').hidden && !$('funktion').contains(ev.target)) schliesse(); });

  /* ---------- Start ---------- */
  addEventListener('hashchange', () => { lies(); texte(); messe(); });
  addEventListener('resize', messe);
  lies();
  texte();
  messe();
  new ResizeObserver(messe).observe(graph.parentElement);
  new ResizeObserver(passeEin).observe($('term-f')); // im Vollbild rückt die Zeile ein
})();
