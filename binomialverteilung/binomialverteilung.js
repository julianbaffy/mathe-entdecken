(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const B = window.Binomial;
  const F = { tinte: '#18202c', grau: '#505b6b', band: '#e9edf2', blau: '#1a5bb8', blauHell: '#b9d3f5', orange: '#b84e05', orangeHell: '#ffcf9e' };
  // Handy, hoch oder quer: gleiche Bedingung wie in der CSS-Datei
  const handy = matchMedia('(max-width: 680px) and (max-aspect-ratio: 5/6), (max-width: 620px) and (min-height: 501px), (max-width: 560px), (max-height: 500px) and (orientation: landscape)');
  let mass = 1;     // Vergrößerung auf großen Bildschirmen
  let KOPF, RAND;   // Platz für die Beschriftung oben und für die Griffe seitlich, gesetzt in vermesse()
  // Platz unten. Auf dem Handy bekommt das Histogramm den Platz der Griffe, solange kein Intervall gewählt ist.
  const fuss = () => (handy.matches ? (z.i ? 66 : 32) : 74 * mass);
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');

  /* Die Achsen hängen nur von dieser Auswahl ab, nie von n oder p.
     Nur so bleiben Lage, Breite und Höhe verschiedener Verteilungen vergleichbar. */
  const ACHSEN = [{ n: 20, y: 0.4 }, { n: 50, y: 0.3 }, { n: 100, y: 0.25 }];
  const BRUECHE = [[1, 6], [1, 3], [1, 2], [2, 3], [5, 6]];

  const START = {
    n: 10, p: 0.5, bruch: null, achse: ACHSEN[0],
    m: false, s: false, i: false,
    a: null, b: null, k: null,          // gewünschte Werte; für kleines n werden sie nur zeitweise gekappt
    fest: null,
  };
  const z = { ...START };
  let w = B.verteilung(z.n, z.p);
  const bild = { p: z.p, n: z.achse.n, y: z.achse.y, fuss: 0 };  // was gerade gezeichnet wird (gleitet)
  const grenzeA = () => Math.min(z.a, z.n), grenzeB = () => Math.min(z.b, z.n);

  /* ---------- Zahlen ---------- */
  const kurz = (v, st = 2) => String(Number(v.toFixed(st)) || 0).replace('.', ',').replace('-', '−');
  const mitZeichen = (v, st) => `${Math.abs(v - Number(v.toFixed(st))) < 1e-10 ? '=' : '≈'} ${kurz(v, st)}`;
  function wahrscheinlich(v, st = 4) {
    if (v === 0 || v === 1) return `= ${v}`;
    if (v < 0.5 * 10 ** -st) return `< ${kurz(10 ** -st, st)}`;
    if (v > 1 - 0.5 * 10 ** -st) return `> ${kurz(1 - 10 ** -st, st)}`;
    return `≈ ${v.toFixed(st).replace('.', ',')}`;
  }
  const pText = (p, bruch) => (bruch ? `${bruch[0]}/${bruch[1]}` : kurz(p));

  /* ---------- Texte ---------- */
  const setze = (id, html) => { const e = $(id); if (e._h !== html) { e._h = html; e.innerHTML = html; } };
  const mo = (s) => `<mo>${s}</mo>`, mi = (s) => `<mi>${s}</mi>`, mn = (s) => `<mn>${s}</mn>`;
  const fest = (s) => `<mo stretchy="false">${s}</mo>`; // Safari streckt Klammern sonst auf die Höhe der Brüche daneben
  const math = (s) => `<math>${s}</math>`;

  function texte() {
    const { n, p } = z, mu = B.erwartung(n, p), sigma = B.streuung(n, p);
    // Auf dem Handy steht nur das Zeichen da und darunter der Wert, sonst die ganze Formel.
    const kenn = (zeichen, formel, wert) => `<span class="lang">${math(formel)}</span><span class="knapp">${math(mi(zeichen))}</span> <span class="ergebnis">${wert}</span>`;
    setze('wertM', z.m ? kenn('μ', mi('μ') + mo('=') + mi('n') + mo('·') + mi('p'), mitZeichen(mu, 2)) : math(mi('μ')));
    setze('wertS', z.s
      ? kenn('σ', mi('σ') + mo('=') + `<msqrt>${mi('n') + mo('·') + mi('p') + mo('·') + mo('(') + mn(1) + mo('−') + mi('p') + mo(')')}</msqrt>`, mitZeichen(sigma, 2))
      : math(mi('σ')));
    const inter = (a, b) => math(mi('P') + mo('(') + a + mo('≤') + mi('X') + mo('≤') + b + mo(')'));
    setze('wertI', z.i ? `${inter(mn(grenzeA()), mn(grenzeB()))} <span class="ergebnis">${wahrscheinlich(B.intervall(w, grenzeA(), grenzeB()), 3)}</span>` : inter(mi('a'), mi('b')));
    for (const [id, k] of [['zeigeM', 'm'], ['zeigeS', 's'], ['zeigeI', 'i']]) $(id).setAttribute('aria-pressed', z[k]);

    setze('nWert', `${math(mi('n') + mo('='))} ${n}`);
    setze('pWert', `${math(mi('p') + mo('='))} ${z.bruch ? `${pText(p, z.bruch)}<span class="naeherung"> ${mitZeichen(p, 3)}</span>` : p.toFixed(2).replace('.', ',')}`);
    const nr = $('nRegler'), pr = $('pRegler');
    nr.max = z.achse.n; nr.value = n; pr.value = p * 100;
    nr.setAttribute('aria-valuetext', `${n} Versuche`);
    pr.setAttribute('aria-valuetext', pText(p, z.bruch));
    $('nWeniger').disabled = n <= 1; $('nMehr').disabled = n >= z.achse.n;
    $('pWeniger').disabled = p <= 0; $('pMehr').disabled = p >= 1;
    [...$('achse').querySelectorAll('button')].forEach((k, j) => k.setAttribute('aria-pressed', ACHSEN[j] === z.achse));
    [...$('brueche').children].forEach((k, j) => k.setAttribute('aria-pressed', Math.abs(BRUECHE[j][0] / BRUECHE[j][1] - p) < 1e-9));

    const k = z.k;
    if (k === null || k > n) setze('ablesen', '<span class="tipp">Tippe auf einen Balken<span class="lang">, um seine Wahrscheinlichkeit abzulesen</span><span class="knapp"> zum Ablesen</span>.</span>');
    else {
      const basis = (oben, unten, dezimal) => (z.bruch ? `<mrow>${mo('(')}<mfrac>${mn(oben)}${mn(unten)}</mfrac>${mo(')')}</mrow>` : mn(dezimal));
      const [t, q] = z.bruch || [0, 0];
      setze('ablesen', `<span>${math(
        mi('P') + fest('(') + mi('X') + mo('=') + mn(k) + fest(')') + mo('=')
        + `<mrow>${mo('(')}<mfrac linethickness="0">${mn(n)}${mn(k)}</mfrac>${mo(')')}</mrow>` + mo('·')
        + `<msup>${basis(t, q, kurz(p))}${mn(k)}</msup>` + mo('·')
        + `<msup>${basis(q - t, q, kurz(1 - p))}${mn(n - k)}</msup>`)} ${wahrscheinlich(w[k])}</span>`);
    }

    $('zurueck').disabled = Object.keys(START).every((k) => z[k] === START[k] || ((k === 'a' || k === 'b') && !z.i));

    const f = z.fest;
    setze('gehalten', f
      ? `<span class="kasten"></span><strong>n = ${f.n}; p = ${pText(f.p, f.bruch)}</strong><br>μ ${mitZeichen(B.erwartung(f.n, f.p), 2)}; σ ${mitZeichen(B.streuung(f.n, f.p), 2)}${f.n > z.achse.n ? ' (rechts abgeschnitten)' : ''}`
      : 'Der Umriss bleibt stehen, während du n und p änderst.');
    $('halten').textContent = f ? 'Neu festhalten' : 'Verteilung festhalten';
    $('entfernen').hidden = !f;

    for (const [id, wert, name, von, bis] of [['grenzeA', grenzeA(), 'a', 0, grenzeB()], ['grenzeB', grenzeB(), 'b', grenzeA(), n]]) {
      const e = $(id);
      e.hidden = !z.i;
      setze(id, `${name} = ${wert}`);
      e.setAttribute('aria-valuenow', wert); e.setAttribute('aria-valuemin', von); e.setAttribute('aria-valuemax', bis);
    }
    const da = k !== null && k <= n, h = $('graph');
    h.setAttribute('aria-label', `Histogramm der Binomialverteilung mit n = ${n} und p = ${pText(p, z.bruch)}, Balken auswählen`);
    h.setAttribute('aria-valuemin', 0); h.setAttribute('aria-valuemax', n);
    h.setAttribute('aria-valuenow', da ? k : Math.round(mu));
    h.setAttribute('aria-valuetext', da ? `k = ${k}, Wahrscheinlichkeit ${wahrscheinlich(w[k])}` : 'kein Balken ausgewählt');
  }

  /* ---------- Ändern ---------- */
  /* Sprünge per Knopf gleiten, damit man sieht, wohin die Verteilung wandert. Regler wirken sofort. */
  let fahrt = 0;
  function neu(gleiten) {
    w = B.verteilung(z.n, z.p);
    texte();
    cancelAnimationFrame(fahrt);
    const ziel = { p: z.p, n: z.achse.n, y: z.achse.y, fuss: fuss() };
    if (!gleiten || ruhig.matches) { Object.assign(bild, ziel); male(); return; }
    const von = { ...bild }, start = performance.now();
    (function schritt(jetzt) {
      const t = Math.min(1, Math.max(0, (jetzt - start) / 420)), e = 1 - (1 - t) ** 3;
      for (const k in ziel) bild[k] = t < 1 ? von[k] + (ziel[k] - von[k]) * e : ziel[k];
      male();
      if (t < 1) fahrt = requestAnimationFrame(schritt);
    })(start);
  }
  function setzeN(n) { z.n = Math.max(1, Math.min(z.achse.n, Math.round(n))); neu(false); }
  function setzeP(p) { z.p = Math.max(0, Math.min(100, Math.round(p * 100))) / 100; z.bruch = null; neu(false); }

  $('nRegler').addEventListener('input', (ev) => setzeN(+ev.target.value));
  $('pRegler').addEventListener('input', (ev) => setzeP(ev.target.value / 100));
  $('nWeniger').addEventListener('click', () => setzeN(z.n - 1));
  $('nMehr').addEventListener('click', () => setzeN(z.n + 1));
  // Von 1/6 aus führt − auf 0,16 und + auf 0,17.
  $('pWeniger').addEventListener('click', () => setzeP((Math.ceil(z.p * 100 - 1e-6) - 1) / 100));
  $('pMehr').addEventListener('click', () => setzeP((Math.floor(z.p * 100 + 1e-6) + 1) / 100));

  const knopf = (ziel, text, tu, ansage) => {
    const k = document.createElement('button');
    k.className = 'knopf';
    k.textContent = text;
    if (ansage) k.setAttribute('aria-label', ansage);
    k.addEventListener('click', tu);
    $(ziel).append(k);
  };
  ACHSEN.forEach((x) => knopf('achse', x.n, () => { z.achse = x; z.n = Math.min(z.n, x.n); neu(true); }, `Achse bis ${x.n}`));
  BRUECHE.forEach(([t, q]) => knopf('brueche', `${t}/${q}`, () => { z.p = t / q; z.bruch = q === 2 ? null : [t, q]; neu(true); }));

  $('zeigeM').addEventListener('click', () => { z.m = !z.m; neu(false); });
  $('zeigeS').addEventListener('click', () => { z.s = !z.s; neu(false); });
  $('zeigeI').addEventListener('click', () => {
    z.i = !z.i;
    if (z.a === null) {   // beim ersten Mal: die Werte zwischen μ − σ und μ + σ
      const mu = B.erwartung(z.n, z.p), s = B.streuung(z.n, z.p);
      z.a = Math.ceil(mu - s - 1e-9); z.b = Math.floor(mu + s + 1e-9);
      if (z.a > z.b) z.a = z.b = Math.round(mu);
    }
    neu(handy.matches);   // dort rückt die Achse für die Griffe nach oben
  });
  $('halten').addEventListener('click', () => { z.fest = { n: z.n, p: z.p, bruch: z.bruch, w }; neu(false); });
  $('entfernen').addEventListener('click', () => { z.fest = null; neu(false); $('halten').focus({ preventScroll: true }); });

  $('zurueck').addEventListener('click', () => {
    if ($('zurueck').matches(':focus-visible')) $('nRegler').focus({ preventScroll: true });
    Object.assign(z, START);
    neu(true);
  });

  /* ---------- Zeichnen ---------- */
  const graph = $('graph');
  let g = { w: 0, h: 0 }, geplant = 0;
  function vermesse() {
    // Ab iPad-Größe wächst alles mit, damit es am Beamer lesbar bleibt.
    const m = Math.max(1, Math.min(1.8, innerWidth / 1180, innerHeight / 720));
    document.documentElement.style.setProperty('--m', m.toFixed(3));
    mass = m;
    const d = Math.min(window.devicePixelRatio || 1, 3), breite = graph.clientWidth, hoehe = graph.clientHeight;
    graph.width = Math.round(breite * d); graph.height = Math.round(hoehe * d);
    const ctx = graph.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    g = { w: breite, h: hoehe, ctx };
    [KOPF, RAND] = handy.matches ? [80, 54] : [94 * m, 68 * m];
    bild.fuss = fuss();
    cancelAnimationFrame(geplant);
    zeichne();
  }
  function male() { if (!geplant) geplant = requestAnimationFrame(zeichne); }

  // Balken k reicht von k − 0,5 bis k + 0,5; seine Fläche ist also P(X = k).
  const einheit = () => (g.w - 2 * RAND) / (bild.n + 1);
  const X = (x) => RAND + (x + 0.5) * einheit();
  const Y = (y) => g.h - bild.fuss - (y / bild.y) * (g.h - bild.fuss - KOPF);

  function schrittweite(spanne, px, minPx) {
    const min = (spanne / px) * minPx, zehn = 10 ** Math.floor(Math.log10(min));
    return [1, 2, 5, 10].map((k) => k * zehn).find((s) => s >= min * 0.999);
  }

  function zeichne() {
    geplant = 0;
    if (g.h <= KOPF + bild.fuss || g.w <= 2 * RAND) return;
    const c = g.ctx, boden = Y(0), e = einheit(), n = z.n;
    const v = bild.p === z.p ? w : B.verteilung(n, bild.p);
    const mu = B.erwartung(n, bild.p), sigma = B.streuung(n, bild.p);
    const links = RAND, rechts = g.w - RAND;
    const kante = (q) => Math.round(q) + 0.5;
    c.clearRect(0, 0, g.w, g.h);

    // Bereich μ − σ bis μ + σ
    if (z.s && sigma > 0) { c.fillStyle = F.band; c.fillRect(X(mu - sigma), KOPF - 12 * mass, X(mu + sigma) - X(mu - sigma), boden - KOPF + 12 * mass); }

    // Gitter
    const sy = schrittweite(bild.y, boden - KOPF, (handy.matches ? 30 : 48) * mass), sx = Math.max(1, schrittweite(bild.n + 1, rechts - links, 27 * mass));
    c.strokeStyle = 'rgba(24,32,44,0.12)'; c.lineWidth = 1;
    c.beginPath();
    for (let k = 1; k * sy <= bild.y * 1.0001; k++) { c.moveTo(links, kante(Y(k * sy))); c.lineTo(rechts, kante(Y(k * sy))); }
    c.stroke();

    // Balken
    c.save();
    c.beginPath(); c.rect(links - 1, KOPF, rechts - links + 2, boden - KOPF); c.clip();
    const drin = (k) => z.i && k >= grenzeA() && k <= grenzeB();
    for (const innen of [false, true]) {
      c.beginPath();
      for (let k = 0; k <= n; k++) if (drin(k) === innen) c.rect(X(k - 0.5), Y(v[k]), e, boden - Y(v[k]));
      c.fillStyle = innen ? F.orangeHell : F.blauHell; c.fill();
      c.strokeStyle = innen ? F.orange : F.blau; c.lineWidth = (e > 14 ? 1.5 : 1) * mass; c.stroke();
    }
    if (z.k !== null && z.k <= n) {
      c.fillStyle = drin(z.k) ? F.orange : F.blau;
      c.fillRect(X(z.k - 0.5), Math.min(Y(v[z.k]), boden - 2), e, Math.max(2, boden - Y(v[z.k])));
    }

    // Festgehaltene Verteilung als Umriss
    if (z.fest) {
      const f = z.fest.w;
      c.beginPath();
      let stift = false;
      for (let k = 0; k < f.length; k++) {
        const y = Y(f[k]);
        if (boden - y < 0.7) { if (stift) c.lineTo(X(k - 0.5), boden); stift = false; continue; }
        if (!stift) c.moveTo(X(k - 0.5), boden);
        c.lineTo(X(k - 0.5), y); c.lineTo(X(k + 0.5), y);
        stift = true;
      }
      if (stift) c.lineTo(X(f.length - 0.5), boden);
      c.lineJoin = 'miter';
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 5 * mass; c.stroke();
      c.strokeStyle = F.grau; c.lineWidth = 2.5 * mass; c.stroke();
    }
    c.restore();

    // Balken, die über die Achse hinausragen: Bruchstelle
    const zuHoch = [];
    for (let k = 0; k <= n; k++) if (v[k] > bild.y * 1.0001) zuHoch.push(k);
    c.strokeStyle = '#fff'; c.lineWidth = 5 * mass; c.lineJoin = 'miter';
    for (const k of zuHoch) {
      const x0 = X(k - 0.5) - 2, x1 = X(k + 0.5) + 2, y = KOPF + 22 * mass, zacken = Math.max(2, 2 * Math.round(e / 16));
      c.beginPath();
      for (let j = 0; j <= zacken; j++) c.lineTo(x0 + ((x1 - x0) * j) / zacken, y + (j % 2 ? -4 : 4) * mass);
      c.stroke();
    }

    // Achsen
    c.strokeStyle = F.tinte; c.lineWidth = 1.5 * mass;
    c.beginPath(); c.moveTo(links, KOPF - 12 * mass); c.lineTo(links, boden); c.lineTo(rechts + 14 * mass, boden); c.stroke();

    // Kenngrößen
    c.font = `550 ${16 * mass}px system-ui, -apple-system, sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const schreibe = (s, x, y) => { c.strokeStyle = 'rgba(255,255,255,0.92)'; c.lineWidth = 4 * mass; c.lineJoin = 'round'; c.strokeText(s, x, y); c.fillText(s, x, y); };
    c.fillStyle = F.tinte;
    const zeile = KOPF - 32 * mass;
    if (z.s && sigma > 0) {
      c.strokeStyle = F.tinte; c.lineWidth = 1.5 * mass; c.setLineDash([5 * mass, 5 * mass]);
      c.beginPath();
      for (const x of [mu - sigma, mu + sigma]) { c.moveTo(X(x), KOPF - 24 * mass); c.lineTo(X(x), boden); }
      c.stroke(); c.setLineDash([]);
      // Bei schmaler Verteilung rücken die Beschriftungen nach außen, statt μ zu überdecken.
      const abstand = (z.m ? 38 : 26) * mass;
      schreibe('μ − σ', Math.min(X(mu - sigma), X(mu) - abstand), zeile);
      schreibe('μ + σ', Math.max(X(mu + sigma), X(mu) + abstand), zeile);
    }
    if (z.m) {
      c.strokeStyle = F.tinte; c.lineWidth = 2.5 * mass;
      c.beginPath(); c.moveTo(X(mu), KOPF - 24 * mass); c.lineTo(X(mu), boden + 5 * mass); c.stroke();
      schreibe('μ', X(mu), zeile);
    }

    // Werte der abgeschnittenen Balken
    c.font = `550 ${15 * mass}px system-ui, -apple-system, sans-serif`;
    c.textBaseline = 'middle';
    const belegt = [];
    for (const k of zuHoch.sort((p, q) => v[q] - v[p])) {
      const text = kurz(v[k], 3), breit = c.measureText(text).width;
      const l = zuHoch.includes(k - 1), r = zuHoch.includes(k + 1);
      // Neben den Balken, bei hohen Nachbarn (oder am linken Rand) in den Balken.
      let x = X(k + 0.5) + 6 * mass, y = KOPF + 10 * mass;
      if (r && !l && k > 0) x = X(k - 0.5) - 6 * mass - breit;
      else if (r) { if (breit > e + 8) continue; x = X(k) - breit / 2; y = KOPF + 44 * mass; }
      if (belegt.some((q) => q.y === y && x < q.bis + 6 && x + breit > q.von - 6)) continue;
      belegt.push({ y, von: x, bis: x + breit });
      c.textAlign = 'left'; c.fillStyle = F.blau;
      schreibe(text, x, y);
    }

    // Grenzen des Intervalls
    const la = X(grenzeA() - 0.5), lb = X(grenzeB() + 0.5);
    if (z.i) {
      c.strokeStyle = F.orange; c.lineWidth = 2 * mass;
      c.beginPath(); for (const x of [la, lb]) { c.moveTo(x, boden); c.lineTo(x, g.h - 4); } c.stroke();
      $('grenzeA').style.transform = `translateX(${la + 1 - RAND}px)`;
      $('grenzeB').style.transform = `translateX(${lb - 1}px)`;
    }

    // Zahlen an den Achsen
    c.font = `500 ${15 * mass}px system-ui, -apple-system, sans-serif`;
    c.fillStyle = F.tinte; c.textAlign = 'center'; c.textBaseline = 'top';
    for (let k = 0; k <= bild.n + 0.01; k += sx) {
      if (z.i && Math.min(Math.abs(X(k) - la), Math.abs(X(k) - lb)) < c.measureText(k).width / 2 + 2) continue;
      c.fillText(k, X(k), boden + 7 * mass);
    }
    c.font = `italic 500 ${16 * mass}px system-ui, -apple-system, sans-serif`;
    c.fillText('k', rechts + 26 * mass, boden - 9 * mass);
    c.font = `500 ${15 * mass}px system-ui, -apple-system, sans-serif`;
    c.textAlign = 'right'; c.textBaseline = 'middle';
    const st = Math.max(0, Math.ceil(-Math.log10(sy) - 1e-9));
    for (let k = 0; k * sy <= bild.y * 1.0001; k++) c.fillText(k ? (k * sy).toFixed(st).replace('.', ',') : '0', links - 8 * mass, Y(k * sy));
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText('P(X = k)', 6 * mass, KOPF - 14 * mass);
  }

  /* ---------- Balken ablesen ---------- */
  function waehle(k) { z.k = k; texte(); male(); }
  const balken = (x) => Math.floor((x - RAND) / einheit());
  let finger = null;
  graph.addEventListener('pointerdown', (ev) => {
    if (finger || ev.button) return;
    const k = balken(ev.offsetX), da = k >= 0 && k <= z.n;
    finger = { id: ev.pointerId, vorher: z.k, start: k, bewegt: false };
    graph.setPointerCapture(ev.pointerId);
    if (da) waehle(k);
  });
  graph.addEventListener('pointermove', (ev) => {
    if (!finger || ev.pointerId !== finger.id) return;
    const k = Math.max(0, Math.min(z.n, balken(ev.offsetX)));
    if (balken(ev.offsetX) !== finger.start) finger.bewegt = true;
    if (finger.bewegt && k !== z.k) waehle(k);
  });
  graph.addEventListener('pointerup', (ev) => {
    if (!finger || ev.pointerId !== finger.id) return;
    // Nochmaliges Tippen auf denselben Balken oder Tippen daneben hebt die Auswahl auf.
    if (!finger.bewegt && (finger.start === finger.vorher || finger.start < 0 || finger.start > z.n)) waehle(null);
    finger = null;
  });
  for (const art of ['pointercancel', 'lostpointercapture']) graph.addEventListener(art, (ev) => {
    if (!finger || ev.pointerId !== finger.id) return;
    waehle(finger.vorher);
    finger = null;
  });
  const pfeil = (ev) => ({ ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key]);
  graph.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') return waehle(null);
    const r = pfeil(ev);
    if (!r) return;
    ev.preventDefault();
    waehle(z.k === null || z.k > z.n ? Math.round(z.n * z.p) : Math.max(0, Math.min(z.n, z.k + r)));
  });

  /* ---------- Intervallgrenzen ziehen ---------- */
  function setzeGrenze(name, wert) {
    const a = grenzeA(), b = grenzeB();
    const neuerWert = name === 'a' ? Math.max(0, Math.min(b, wert)) : Math.max(a, Math.min(z.n, wert));
    if (neuerWert === (name === 'a' ? a : b)) return;
    z.a = a; z.b = b; z[name] = neuerWert;
    texte(); male();
  }
  for (const [id, name, halb] of [['grenzeA', 'a', -0.5], ['grenzeB', 'b', 0.5]]) {
    const el = $(id), wert = () => (name === 'a' ? grenzeA() : grenzeB());
    let zug = null;
    el.addEventListener('pointerdown', (ev) => {
      if (zug || ev.button) return;
      ev.preventDefault();
      el.focus({ preventScroll: true, focusVisible: false });
      el.setPointerCapture(ev.pointerId);
      zug = { id: ev.pointerId, versatz: ev.clientX - X(wert() + halb) };
      el.classList.add('zieht');
    });
    el.addEventListener('pointermove', (ev) => {
      if (!zug || ev.pointerId !== zug.id) return;
      setzeGrenze(name, Math.round((ev.clientX - zug.versatz - RAND) / einheit() - 0.5 - halb));
    });
    for (const art of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(art, (ev) => {
      if (!zug || ev.pointerId !== zug.id) return;
      zug = null;
      el.classList.remove('zieht');
    });
    el.addEventListener('keydown', (ev) => {
      const r = pfeil(ev);
      if (!r) return;
      ev.preventDefault();
      setzeGrenze(name, wert() + r);
    });
  }

  /* ---------- Start ---------- */
  texte();
  vermesse();   // sofort messen, nicht erst im ResizeObserver
  new ResizeObserver(vermesse).observe(graph);
})();
