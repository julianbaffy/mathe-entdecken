(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  // a, b, c: Kanten des Quaders in Metern; x, y, z: Würfel neben-, hinter- und übereinander
  const MAX = { a: 8, b: 10, c: 6 };
  const KANTE = { x: 'a', y: 'b', z: 'c' };
  const START = { a: 5, b: 4, c: 3, x: 1, y: 1, z: 1, masse: true };
  const ALLE = ['a', 'b', 'c', 'x', 'y', 'z'];
  const s = { ...START };

  const grenze = (k) => MAX[k] || s[KANTE[k]];
  const begrenzt = (k, v) => Math.max(1, Math.min(grenze(k), Math.round(v)));
  const voll = () => s.x === s.a && s.y === s.b && s.z === s.c;
  const anzahl = () => s.x * s.y * s.z;

  /* ---------- Texte ---------- */
  const ton = (k, t) => `<span class="ton ${k}">${t}</span>`;
  function texte() {
    $('anzahl').innerHTML = `${ton('a', s.x)} · ${ton('b', s.y)} · ${ton('c', s.z)} = ${anzahl()}`;
    $('volumen').classList.toggle('voll', voll());
    $('volumen').innerHTML = voll()
      ? `<span class="lang">Der Quader ist voll: </span>V = ${ton('a', s.a + ' m')} · ${ton('b', s.b + ' m')} · ${ton('c', s.c + ' m')} = ${anzahl()} m³`
      : 'Jeder Würfel hat das Volumen 1 m³.';
    for (const k of ALLE) {
      const r = $('regler-' + k), max = grenze(k), kante = !!MAX[k];
      r.max = max;
      r.value = s[k];
      r.setAttribute('aria-valuetext', kante ? `${s[k]} Meter` : `${s[k]} von ${max}`);
      $('wert-' + k).textContent = kante ? `${s[k]} m` : s[k];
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
  const beschreibung = () => `Quader, ${s.a} Meter breit, ${s.b} Meter tief, ${s.c} Meter hoch. Darin ${s.x} mal ${s.y} mal ${s.z} gleich ${anzahl()} Würfel${voll() ? `. Der Quader ist voll, Volumen ${anzahl()} Kubikmeter` : ''}.`;

  /* ---------- Zeichnung ---------- */
  // Schrägbild: Eine Einheit nach hinten geht um T Einheiten nach rechts und nach oben.
  const T = 0.33;
  const F = { tinte: '#18202c', kante: '#505b6b', a: '#00756a', b: '#b8203f', c: '#1a5bb8', vorn: '#cce3e0', oben: '#f6d2d9', rechts: '#cfdef4' };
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
    const rand = { l: 18 * m, r: 84 * m, o: 18 * m, u: 66 * m };
    const platz = (a, b, c) => Math.min((w - rand.l - rand.r) / (a + T * b), (h - rand.o - rand.u) / (c + T * b));
    // Der Würfel behält möglichst seine Größe; nur für sehr große Quader wird alles kleiner.
    const u = Math.min(platz(s.a, s.b, s.c), 1.4 * platz(MAX.a, MAX.b, MAX.c));
    const x0 = rand.l + (w - rand.l - rand.r - u * (s.a + T * s.b)) / 2;
    const y0 = h - rand.u - (h - rand.o - rand.u - u * (s.c + T * s.b)) / 2;
    // x nach rechts, y von der Rückwand nach vorn, z nach oben
    const P = (x, y, z) => [x0 + u * (x + T * (s.b - y)), y0 - u * (z + T * (s.b - y))];
    const f = (v) => v.toFixed(1);
    const zug = (...p) => 'M' + p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L');

    const teile = [];
    const linie = (d, farbe, breite, mehr = '') => teile.push(`<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${f(breite)}" stroke-linejoin="round" stroke-linecap="round" ${mehr}/>`);
    const { a, b, c, x: nx, y: ny, z: nz } = s;

    // verdeckte Kanten des Quaders
    linie(zug(P(0, b, 0), P(0, 0, 0), P(a, 0, 0)) + zug(P(0, 0, 0), P(0, 0, c)), F.kante, 2 * m, `stroke-dasharray="${f(7 * m)} ${f(6 * m)}"`);

    // Würfel: hinten links unten beginnend; sichtbar sind Vorder-, Ober- und rechte Seite
    const seite = (ecken, gitter, fuellung, farbe) => {
      teile.push(`<path d="${zug(...ecken)}Z" fill="${fuellung}"/>`);
      linie(gitter.join(''), farbe, 1.5 * m);
    };
    const reihe = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i));
    seite([P(0, ny, nz), P(nx, ny, nz), P(nx, 0, nz), P(0, 0, nz)],
      [...reihe(nx, (i) => zug(P(i, 0, nz), P(i, ny, nz))), ...reihe(ny, (i) => zug(P(0, i, nz), P(nx, i, nz)))], F.oben, F.b);
    seite([P(nx, ny, 0), P(nx, 0, 0), P(nx, 0, nz), P(nx, ny, nz)],
      [...reihe(ny, (i) => zug(P(nx, i, 0), P(nx, i, nz))), ...reihe(nz, (i) => zug(P(nx, 0, i), P(nx, ny, i)))], F.rechts, F.c);
    seite([P(0, ny, 0), P(nx, ny, 0), P(nx, ny, nz), P(0, ny, nz)],
      [...reihe(nx, (i) => zug(P(i, ny, 0), P(i, ny, nz))), ...reihe(nz, (i) => zug(P(0, ny, i), P(nx, ny, i)))], F.vorn, F.a);

    // sichtbare Kanten des Quaders liegen vor den Würfeln
    linie(zug(P(0, b, 0), P(a, b, 0), P(a, b, c), P(0, b, c)) + 'Z' + zug(P(0, b, c), P(0, 0, c), P(a, 0, c), P(a, b, c)) + zug(P(a, 0, c), P(a, 0, 0), P(a, b, 0)), F.kante, 3 * m);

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
      const vl = P(0, b, 0), vr = P(a, b, 0), hr = P(a, 0, 0), ho = P(a, 0, c), luft = 5 * m;
      hilfe(plus(vl, 0, luft), plus(vl, 0, ab + luft), F.a);
      hilfe(plus(vr, 0, luft), plus(vr, 0, ab + luft), F.a);
      mass(plus(vl, 0, ab), plus(vr, 0, ab), F.a);
      text(a, (vl[0] + vr[0]) / 2, vl[1] + ab + 18 * m, F.a, 'middle');
      hilfe(plus(hr, 0, luft), plus(hr, 0, ab + luft), F.b);
      mass(plus(vr, 0, ab), plus(hr, 0, ab), F.b);
      text(b, (vr[0] + hr[0]) / 2 + 12 * m, (vr[1] + hr[1]) / 2 + ab + 12 * m, F.b, 'start');
      hilfe(plus(hr, luft, 0), plus(hr, ab + luft, 0), F.c);
      hilfe(plus(ho, luft, 0), plus(ho, ab + luft, 0), F.c);
      mass(plus(hr, ab, 0), plus(ho, ab, 0), F.c);
      text(c, hr[0] + ab + 10 * m, (hr[1] + ho[1]) / 2, F.c, 'start');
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
    for (const k of ALLE) { // erst die Kanten, dann die Würfel, die höchstens so weit reichen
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
    for (const w of ['x', 'y', 'z']) s[w] = begrenzt(w, s[w]); // Würfel ragen nie aus dem Quader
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
