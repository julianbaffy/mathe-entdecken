(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  // a, b: Seiten des Rechtecks in Metern; x: Quadrate in einer Reihe, y: Anzahl der Reihen
  const MAX = { a: 10, b: 8 };
  const SEITE = { x: 'a', y: 'b' };
  const START = { a: 6, b: 4, x: 1, y: 1, masse: true };
  const ALLE = ['a', 'b', 'x', 'y'];
  const s = { ...START };

  const grenze = (k) => MAX[k] || s[SEITE[k]];
  const begrenzt = (k, v) => Math.max(1, Math.min(grenze(k), Math.round(v)));
  const voll = () => s.x === s.a && s.y === s.b;
  const anzahl = () => s.x * s.y;

  /* ---------- Texte ---------- */
  const ton = (k, t) => `<span class="ton ${k}">${t}</span>`;
  function texte() {
    $('anzahl').innerHTML = `${ton('a', s.x)} · ${ton('b', s.y)} = ${anzahl()}`;
    $('flaeche').classList.toggle('voll', voll());
    $('flaeche').innerHTML = voll()
      ? `<span class="lang">Das Rechteck ist voll: </span>A = ${ton('a', s.a + ' m')} · ${ton('b', s.b + ' m')} = ${anzahl()} m²`
      : 'Jedes Quadrat hat den Flächeninhalt 1 m².';
    for (const k of ALLE) {
      const r = $('regler-' + k), max = grenze(k), seite = !!MAX[k];
      r.max = max;
      r.value = s[k];
      r.setAttribute('aria-valuetext', seite ? `${s[k]} Meter` : `${s[k]} von ${max}`);
      $('wert-' + k).textContent = seite ? `${s[k]} m` : s[k];
      $('weniger-' + k).disabled = s[k] <= 1;
      $('mehr-' + k).disabled = s[k] >= max;
    }
    $('masse').setAttribute('aria-pressed', s.masse);
    const start = Object.keys(START).every((k) => s[k] === START[k]);
    if (start && $('zurueck').matches(':focus-visible')) $('regler-a').focus({ preventScroll: true });
    $('zurueck').disabled = start;
    $('bild').setAttribute('aria-label', beschreibung());
    merke();
  }
  const beschreibung = () => `Rechteck, ${s.a} Meter lang, ${s.b} Meter breit. Darin ${s.x} mal ${s.y} gleich ${anzahl()} Quadrate${voll() ? `. Das Rechteck ist voll, Flächeninhalt ${anzahl()} Quadratmeter` : ''}.`;

  /* ---------- Zeichnung ---------- */
  const F = { rand: '#18202c', a: '#00756a', b: '#b8203f', quadrat: '#cfdef4', gitter: '#1a5bb8' };
  let g = { w: 0, h: 0, m: 1 };

  function messe() {
    // Ab iPad-Größe wächst alles mit, damit es am Beamer lesbar bleibt.
    const m = Math.max(1, Math.min(1.8, innerWidth / 1180, innerHeight / 720));
    document.documentElement.style.setProperty('--m', m.toFixed(3));
    g = { w: $('zeichnung').clientWidth, h: $('zeichnung').clientHeight, m };
    zeichne();
  }

  function zeichne() {
    const { w, h } = g;
    if (!w || !h) return;
    const klein = Math.min(w / 560, h / 400), m = klein < 1 ? Math.max(0.78, klein) : g.m; // auf dem Handy kleinere Maße
    const rand = { l: 24 * m, r: 88 * m, o: 24 * m, u: 66 * m };
    const platz = (a, b) => Math.min((w - rand.l - rand.r) / a, (h - rand.o - rand.u) / b);
    // Das Quadrat behält möglichst seine Größe; nur für sehr große Rechtecke wird alles kleiner.
    const u = Math.min(platz(s.a, s.b), 1.4 * platz(MAX.a, MAX.b));
    const x0 = rand.l + (w - rand.l - rand.r - u * s.a) / 2;
    const y0 = h - rand.u - (h - rand.o - rand.u - u * s.b) / 2;
    const P = (x, y) => [x0 + u * x, y0 - u * y]; // Ursprung unten links
    const f = (v) => v.toFixed(1);
    const zug = (...p) => 'M' + p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L');

    const teile = [];
    const linie = (d, farbe, breite, mehr = '') => teile.push(`<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${f(breite)}" stroke-linejoin="round" stroke-linecap="round" ${mehr}/>`);
    const { a, b, x: nx, y: ny } = s;

    // Quadrate: unten links beginnend
    const reihe = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i));
    teile.push(`<path d="${zug(P(0, 0), P(nx, 0), P(nx, ny), P(0, ny))}Z" fill="${F.quadrat}"/>`);
    linie([...reihe(nx, (i) => zug(P(i, 0), P(i, ny))), ...reihe(ny, (i) => zug(P(0, i), P(nx, i)))].join(''), F.gitter, 1.75 * m);
    linie(zug(P(0, 0), P(a, 0), P(a, b), P(0, b)) + 'Z', F.rand, 3 * m);

    if (s.masse) {
      const ab = 32 * m, plus = ([x, y], dx, dy) => [x + dx, y + dy];
      const mass = (p, q, farbe) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]), rx = (q[0] - p[0]) / l, ry = (q[1] - p[1]) / l, k = Math.min(12 * m, l * 0.4), br = k * 0.4;
        linie(zug(plus(p, rx * k, ry * k), plus(q, -rx * k, -ry * k)), farbe, 2 * m);
        for (const [e, r] of [[p, 1], [q, -1]]) {
          const bx = e[0] + r * rx * k, by = e[1] + r * ry * k;
          teile.push(`<path d="${zug(e, [bx - ry * br, by + rx * br], [bx + ry * br, by - rx * br])}Z" fill="${farbe}"/>`);
        }
      };
      const hilfe = (p, q, farbe) => linie(zug(p, q), farbe, 1.5 * m, `stroke-dasharray="${f(5 * m)} ${f(5 * m)}"`);
      const text = (t, x, y, farbe, anker) => teile.push(`<text x="${f(x)}" y="${f(y)}" fill="${farbe}" font-size="${f(18 * m)}" font-weight="650" text-anchor="${anker}" dominant-baseline="central">${t} m</text>`);
      const ul = P(0, 0), ur = P(a, 0), or = P(a, b), luft = 5 * m;
      for (const p of [ul, ur]) hilfe(plus(p, 0, luft), plus(p, 0, ab + luft), F.a);
      mass(plus(ul, 0, ab), plus(ur, 0, ab), F.a);
      text(a, (ul[0] + ur[0]) / 2, ul[1] + ab + 18 * m, F.a, 'middle');
      for (const p of [ur, or]) hilfe(plus(p, luft, 0), plus(p, ab + luft, 0), F.b);
      mass(plus(ur, ab, 0), plus(or, ab, 0), F.b);
      text(b, ur[0] + ab + 10 * m, (ur[1] + or[1]) / 2, F.b, 'start');
    }
    const bild = $('bild');
    bild.setAttribute('viewBox', `0 0 ${w} ${h}`);
    bild.innerHTML = teile.join('');
  }

  /* ---------- Adresse ---------- */
  // Die Einstellung steht in der Adresse: Sie übersteht das Neuladen und lässt sich als Link weitergeben.
  let merkUhr = 0;
  function merke() {
    clearTimeout(merkUhr);
    merkUhr = setTimeout(() => {
      const t = ALLE.filter((k) => s[k] !== START[k]).map((k) => `${k}=${s[k]}`);
      if (!s.masse) t.push('masse=0');
      const hash = t.length ? '#' + t.join('&') : '';
      try { history.replaceState(null, '', hash || location.pathname + location.search); } catch { /* ohne Adresse weiter */ }
      if (window.parent !== window) window.parent.postMessage({ typ: 'adresse', hash }, '*'); // Rahmenseite app/ übernimmt die Einstellung
    }, 300);
  }
  function lies() {
    const t = new URLSearchParams(location.hash.slice(1));
    for (const k of ALLE) { // erst die Seiten, dann die Quadrate, die höchstens so weit reichen
      const v = t.has(k) && t.get(k) !== '' ? Number(t.get(k)) : NaN;
      s[k] = begrenzt(k, Number.isFinite(v) ? v : START[k]);
    }
    s.masse = t.get('masse') !== '0';
  }

  /* ---------- Bedienung ---------- */
  function stelle(k, v) {
    v = begrenzt(k, v);
    if (v === s[k]) return;
    s[k] = v;
    for (const w of ['x', 'y']) s[w] = begrenzt(w, s[w]); // Quadrate ragen nie aus dem Rechteck
    texte(); zeichne();
  }
  // Erst ansagen, wenn die Einstellung kurz ruht
  let sagUhr = 0;
  function sageAn() {
    clearTimeout(sagUhr);
    sagUhr = setTimeout(() => { $('ansage').textContent = beschreibung(); }, 600);
  }
  for (const k of ALLE) {
    $('regler-' + k).addEventListener('input', (ev) => stelle(k, Number(ev.target.value)));
    $('regler-' + k).addEventListener('change', sageAn);
    $('weniger-' + k).addEventListener('click', () => { stelle(k, s[k] - 1); sageAn(); });
    $('mehr-' + k).addEventListener('click', () => { stelle(k, s[k] + 1); sageAn(); });
  }
  $('masse').addEventListener('click', () => { s.masse = !s.masse; texte(); zeichne(); });
  $('zurueck').addEventListener('click', () => { Object.assign(s, START); texte(); zeichne(); sageAn(); });

  /* ---------- Start ---------- */
  addEventListener('hashchange', () => { lies(); texte(); zeichne(); });
  addEventListener('resize', messe);
  lies();
  texte();
  messe();
  new ResizeObserver(messe).observe($('zeichnung'));
})();
