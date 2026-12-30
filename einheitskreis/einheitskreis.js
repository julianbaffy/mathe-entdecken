(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const SPUR_MS = 50; // Automatische Spur: Bei Bewegung kommt höchstens alle 50 Millisekunden ein Punkt zur Spur.
  const F = { tinte: '#18202c', grau: '#505b6b', w: '#786600', wHell: '#efe5ad', sin: '#b8203f', cos: '#00756a', tan: '#1a5bb8' };
  const NAMEN = ['sin', 'cos', 'tan'];
  const NULLSTELLEN = [90, 270]; // hier ist der Tangens nicht definiert
  const z = { w: 45, bogen: false, sin: true, cos: false, tan: false, auto: false }; // w: Winkel in ganzen Grad, 0 bis 360
  const START = { ...z };
  const spur = { sin: new Set(), cos: new Set(), tan: new Set() };

  /* ---------- Werte ---------- */
  const rad = (w) => (w * Math.PI) / 180;
  const definiert = (n, w) => n !== 'tan' || !NULLSTELLEN.includes(w);
  // Rundungsreste wie cos 90° = 6e-17 beseitigen
  const wert = (n, w) => Number(Math[n](rad(w)).toFixed(12)) || 0;
  const zahl = (v) => v.toFixed(2).replace('.', ',').replace(/^-(0,00)$/, '$1').replace('-', '−');
  const ggT = (a, b) => (b ? ggT(b, a % b) : a);
  function bruch(w) { // Vielfaches von π als Bruch, nur für Vielfache von 15°
    if (w % 15) return null;
    const t = ggT(w, 180) || 1;
    return [w / t, 180 / t];
  }
  const piText = (w) => { const [a, b] = bruch(w); return a === 0 ? '0' : `${a === 1 ? '' : a}π${b === 1 ? '' : '/' + b}`; };
  const winkelText = (w) => (z.bogen ? piText(w) : `${w}°`);

  const PHI = '<mi>φ</mi>';
  const mn = (t) => (t[0] === '−' ? `<mo form="prefix">−</mo><mn>${t.slice(1)}</mn>` : `<mn>${t}</mn>`);
  function winkelMathe() {
    if (!z.bogen) return `<math>${PHI}<mo>=</mo><mn>${z.w}°</mn></math>`;
    const b = bruch(z.w), dezimal = `<mo>≈</mo><mn>${zahl(rad(z.w))}</mn>`;
    if (!b) return `<math>${PHI}${dezimal}</math>`;
    if (!b[0]) return `<math>${PHI}<mo>=</mo><mn>0</mn></math>`;
    const oben = `<mrow>${b[0] === 1 ? '' : `<mn>${b[0]}</mn>`}<mi mathvariant="normal">π</mi></mrow>`;
    return `<math>${PHI}<mo>=</mo>${b[1] === 1 ? oben : `<mfrac>${oben}<mn>${b[1]}</mn></mfrac>`}${dezimal}</math>`;
  }
  function wertMathe(n) {
    const kopf = `<mi>${n}</mi><mo>&#8289;</mo><mspace width="0.17em"/>${PHI}`;
    if (!definiert(n, z.w)) return `<math>${kopf}</math> nicht definiert`;
    const v = wert(n, z.w), genau = Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;
    return `<math>${kopf}<mo>${genau ? '=' : '≈'}</mo>${mn(genau ? String(v).replace('.', ',').replace('-', '−') : zahl(v))}</math>`;
  }
  function beschreibung() {
    const t = [`Winkel ${z.bogen ? `${zahl(rad(z.w))} im Bogenmaß` : `${z.w} Grad`}`];
    const lang = { sin: 'Sinus', cos: 'Kosinus', tan: 'Tangens' };
    for (const n of NAMEN) if (z[n]) t.push(`${lang[n]} ${definiert(n, z.w) ? zahl(wert(n, z.w)).replace('−', 'minus ') : 'nicht definiert'}`);
    return t.join(', ');
  }

  function texte() {
    $('wert-w').innerHTML = winkelMathe();
    for (const n of NAMEN) {
      $(`wert-${n}`).innerHTML = z[n] ? wertMathe(n) : '';
      $(n).setAttribute('aria-pressed', z[n]);
    }
    $('grad').setAttribute('aria-pressed', !z.bogen);
    $('bogen').setAttribute('aria-pressed', z.bogen);
    $('auto').setAttribute('aria-pressed', z.auto);
    $('punkt').disabled = !NAMEN.some((n) => z[n] && definiert(n, z.w));
    $('loeschen').disabled = !NAMEN.some((n) => spur[n].size);
    $('zurueck').disabled = $('loeschen').disabled && Object.keys(START).every((k) => z[k] === START[k]);
    $('griff').setAttribute('aria-valuenow', z.w);
    $('griff').setAttribute('aria-valuetext', beschreibung());
    graph.setAttribute('aria-label', `Einheitskreis mit rechtwinkligem Dreieck, rechts daneben das Koordinatensystem. ${beschreibung()}.`);
    merke();
  }

  /* ---------- Adresse ---------- */
  // Die Einstellung steht in der Adresse: Sie übersteht das Neuladen und lässt sich als Link weitergeben.
  let merkUhr = 0;
  function merke() {
    clearTimeout(merkUhr);
    merkUhr = setTimeout(() => {
      const t = [], an = NAMEN.filter((n) => z[n]);
      if (z.w !== START.w) t.push(`w=${z.w}`);
      if (z.bogen) t.push('mass=bogen');
      if (an.join() !== 'sin') t.push(`f=${an.join('-') || 'keine'}`);
      if (z.auto) t.push('spur=auto');
      const hash = t.length ? '#' + t.join('&') : '';
      try { history.replaceState(null, '', hash || location.pathname + location.search); } catch { /* ohne Adresse weiter */ }
      if (window.parent !== window) window.parent.postMessage({ typ: 'adresse', hash }, '*'); // Rahmenseite app/ übernimmt die Einstellung
    }, 300);
  }
  function lies() {
    const t = new URLSearchParams(location.hash.slice(1)), w = parseInt(t.get('w'), 10);
    z.w = Number.isFinite(w) ? Math.max(0, Math.min(360, w)) : START.w;
    z.bogen = t.get('mass') === 'bogen';
    const an = t.has('f') ? t.get('f').split('-') : ['sin'];
    for (const n of NAMEN) z[n] = an.includes(n);
    z.auto = t.get('spur') === 'auto';
  }

  /* ---------- Maße ---------- */
  const graph = $('graph');
  let g = { w: 0 }, takt = 0;
  function messe() {
    // Ab iPad-Größe wächst alles mit, damit es am Beamer lesbar bleibt.
    const m = Math.max(1, Math.min(1.8, innerWidth / 1180, innerHeight / 720));
    document.documentElement.style.setProperty('--m', m.toFixed(3));
    const { w, h, W, H } = zeichenflaeche(graph), dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (!w || !h) return;
    graph.width = Math.round(W * dpr); graph.height = Math.round(H * dpr);
    const c = graph.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const schmal = w < 600, links = (schmal ? 48 : 52) * m, luecke = (schmal ? 58 : 96) * m, rechts = (schmal ? 26 : 44) * m;
    const platz = w - links - luecke - rechts;
    /* 1 auf der y-Achse ist der Radius. Auch die x-Achse hat diesen Maßstab: Der Bogen auf dem Kreis ist
       so lang wie die Strecke auf der x-Achse. Nur auf dem Handy wird sie gestaucht, sonst wäre der Kreis zu klein. */
    let r = Math.min(platz / (2 + 2 * Math.PI), h / 2.5, h / 2 - 26 * m), e = r;
    if (schmal) { r = Math.min(platz * 0.225, h / 2.5, h / 2 - 26 * m); e = (platz - 2 * r) / (2 * Math.PI); }
    const rest = Math.max(0, platz - 2 * r - 2 * Math.PI * e) / 2;
    const mx = links + rest + r;
    g = { w, h, W, H, c, m, r, e, schmal, eng: schmal || h < 300, mx, my: Math.round(h / 2), ox: mx + r + luecke };
    zeichne();
  }
  function male() { if (!takt) takt = requestAnimationFrame(zeichne); }

  /* ---------- Zeichnen ---------- */
  const linie = (farbe, breite, ...p) => { const c = g.c; c.strokeStyle = farbe; c.lineWidth = breite * g.m; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
  const flaeche = (farbe, ...p) => { const c = g.c; c.fillStyle = farbe; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
  const gestrichelt = (...a) => { g.c.setLineDash([6 * g.m, 6 * g.m]); linie(...a); g.c.setLineDash([]); };
  function punkt(x, y, radius, farbe, rand = 2) {
    const c = g.c;
    c.beginPath(); c.arc(x, y, radius * g.m, 0, 7);
    c.fillStyle = farbe; c.fill();
    if (rand) { c.strokeStyle = '#fff'; c.lineWidth = rand * g.m; c.stroke(); }
  }
  let belegt = []; // Rechtecke der Beschriftungen, damit P ihnen ausweichen kann
  function schreibe(text, x, y, farbe = F.tinte, al = 'center', schrift = '500 15') {
    const c = g.c, [art, px] = [schrift.slice(0, schrift.lastIndexOf(' ')), Number(schrift.split(' ').pop())];
    c.font = `${art} ${px * g.m}px system-ui, -apple-system, sans-serif`;
    c.textAlign = al; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4 * g.m; c.strokeText(text, x, y);
    c.fillStyle = farbe; c.fillText(text, x, y);
    const b = c.measureText(text).width, l = al === 'center' ? x - b / 2 : al === 'right' ? x - b : x, o = px * g.m * 0.4;
    belegt.push([l, y - o, l + b, y + o]);
  }
  /* P steht dicht am Punkt, am liebsten genau nach außen. Ist dort etwas beschriftet, dreht es sich um den Punkt zur nächsten
     freien Stelle. Auf Linien steht es nur, wenn sonst nichts frei ist. `linien` sind Rechtecke [links, oben, rechts, unten]. */
  function platzFuerP(b, px, py, linien) {
    const { m, r, mx, my, w, h } = g, bx = 8 * m, by = 8 * m;
    let bester = null, wenig = Infinity;
    for (const d of [25, 29, 33]) for (let k = -40; k <= 40; k++) {
      const a = b + k * 0.05, x = px + Math.cos(a) * d * m, y = py - Math.sin(a) * d * m;
      const trifft = ([l, o, re, u]) => l < x + bx && re > x - bx && o < y + by && u > y - by;
      let preis = Math.abs(k) * 0.05 + (d - 25) * 0.08;
      if (x < bx || x > w - bx || y < by || y > h - by || belegt.some(trifft)) preis += 100;
      if (linien.some(trifft)) preis += 1.5;
      if (Math.hypot(x - mx, y - my) < r + 9 * m) preis += 3; // auf oder in dem Kreis
      if (preis < wenig) { wenig = preis; bester = [x, y]; }
    }
    return bester;
  }

  function zeichne() {
    cancelAnimationFrame(takt); takt = 0;
    if (!g.w) return;
    const { c, m, r, e, mx, my, ox } = g, b = rad(z.w);
    const co = wert('cos', z.w), si = wert('sin', z.w), hatTan = z.tan && definiert('tan', z.w), ta = hatTan ? wert('tan', z.w) : 0;
    const px = mx + co * r, py = my - si * r, gx = ox + b * e;
    c.clearRect(0, 0, g.W, g.H);
    belegt = [];
    c.lineCap = 'round'; c.lineJoin = 'round';

    /* Koordinatensystem: Gitter, Achsen */
    const ende = ox + 2 * Math.PI * e, hoehe = Math.max(1, Math.floor((g.h / 2 - 14 * m) / r)), tief = Math.ceil((g.H - my) / r);
    c.lineCap = 'butt';
    for (let k = 1; k <= 4; k++) linie('rgba(24,32,44,0.12)', 1, [ox + (k * Math.PI * e) / 2, 0], [ox + (k * Math.PI * e) / 2, g.H]);
    for (let k = 1; k <= tief; k++) for (const y of k > hoehe ? [my + k * r] : [my - k * r, my + k * r]) linie('rgba(24,32,44,0.12)', 1, [ox, y], [ende, y]);
    const xe = Math.min(g.w - 3 * m, ende + 34 * m), l = 11 * m;
    linie(F.tinte, 1.5, [mx - r - 8 * m, my], [xe - l, my]);
    flaeche(F.tinte, [xe, my], [xe - l, my - l / 2], [xe - l, my + l / 2]);
    linie(F.tinte, 1.5, [ox, g.H], [ox, l]);
    flaeche(F.tinte, [ox, 1], [ox - l / 2, 1 + l], [ox + l / 2, 1 + l]);

    /* Kreis */
    linie(F.tinte, 1.5, [mx, my - r - 6 * m], [mx, my + r + 6 * m]);
    c.beginPath(); c.arc(mx, my, r, 0, 7); c.strokeStyle = F.tinte; c.lineWidth = 2 * m; c.stroke();
    if (z.tan) linie('rgba(24,32,44,0.35)', 1.2, [mx + r, 0], [mx + r, g.H]);

    /* Winkel im Gradmaß, Bogen im Bogenmaß */
    if (z.bogen) {
      c.beginPath(); c.arc(mx, my, r, 0, -b, true); c.strokeStyle = F.w; c.lineWidth = 7 * m; if (z.w) c.stroke();
    } else if (z.w) {
      c.beginPath(); c.moveTo(mx, my); c.arc(mx, my, r * 0.34, 0, -b, true); c.closePath(); c.fillStyle = F.wHell; c.fill();
      c.beginPath(); c.arc(mx, my, r * 0.34, 0, -b, true); c.strokeStyle = F.w; c.lineWidth = 2.5 * m; c.stroke();
    }
    linie(F.w, 6, [ox, my], [gx, my]);

    /* Verbindung vom Kreis zum Koordinatensystem */
    if (z.sin) gestrichelt(F.sin, 1.5, [px, py], [gx, py]);
    if (hatTan) {
      const ty = my - ta * r;
      gestrichelt(F.tan, 1.5, [mx + r, ty], [gx, ty]);
      // Der freie Schenkel trifft die Tangente, links der y-Achse erst nach hinten verlängert.
      if (co > 0) linie(F.grau, 1.5, [px, py], [mx + r, ty]); else gestrichelt(F.grau, 1.5, [mx, my], [mx + r, ty]);
    }

    /* Dreieck */
    if (co && si) {
      flaeche('rgba(24,32,44,0.06)', [mx, my], [px, my], [px, py]);
      const s = Math.min(11 * m, Math.abs(co) * r * 0.4, Math.abs(si) * r * 0.4), sx = px - Math.sign(co) * s, sy = my - Math.sign(si) * s;
      linie(F.tinte, 1.2, [sx, my], [sx, sy], [px, sy]);
    }
    c.lineCap = 'round';
    linie(F.tinte, 2.5, [mx, my], [px, py]);
    linie(z.cos ? F.cos : F.tinte, z.cos ? 5 : 2, [mx, my], [px, my]);
    linie(z.sin ? F.sin : F.tinte, z.sin ? 5 : 2, [px, my], [px, py]);
    if (hatTan) { linie(F.tan, 5, [mx + r, my], [mx + r, my - ta * r]); punkt(mx + r, my - ta * r, 5, F.tan); }

    /* Spur, darüber die aktuellen Werte. Kleinere Werte liegen vorn, damit beide Strecken zu sehen sind. */
    for (const n of NAMEN) if (z[n]) for (const w of spur[n]) punkt(ox + rad(w) * e, my - wert(n, w) * r, 4, F[n], 0);
    const an = NAMEN.filter((n) => z[n] && definiert(n, z.w)).sort((p, q) => Math.abs(wert(q, z.w)) - Math.abs(wert(p, z.w)));
    for (const n of an) linie(F[n], 4, [gx, my], [gx, my - wert(n, z.w) * r]);
    // Der aktuelle Wert ist ein Ring. Liegt dort schon ein gezeichneter Punkt, ist er darin zu sehen.
    for (const n of an) {
      const y = my - wert(n, z.w) * r;
      punkt(gx, y, 9, F[n], 0); punkt(gx, y, 6.5, '#fff', 0);
      if (spur[n].has(z.w)) punkt(gx, y, 4, F[n], 0);
    }

    /* Beschriftung zuletzt, damit keine Zahl durchgestrichen wird */
    const u = 17 * m;
    schreibe(winkelText(0), mx + r + 11 * m, my + u + 5 * m, F.tinte, 'left');
    schreibe(winkelText(90), mx + 18 * m, my - r - 15 * m, F.tinte, 'left');
    schreibe(winkelText(180), mx - r - 8 * m, my + u + 5 * m, F.tinte, 'right');
    schreibe(winkelText(270), mx + 18 * m, my + r + 16 * m, F.tinte, 'left');
    for (let k = g.schmal ? 2 : 1; k <= 4; k += g.schmal ? 2 : 1) schreibe(winkelText(k * 90), ox + (k * Math.PI * e) / 2, my + u);
    for (let k = 1; k <= hoehe; k++) { schreibe(String(k), ox - 9 * m, my - k * r, F.tinte, 'right'); schreibe(`−${k}`, ox - 9 * m, my + k * r, F.tinte, 'right'); }
    schreibe('φ', xe, my - 18 * m, F.w, 'right', 'italic 500 18');

    const fest = 'italic 600 17', lang = (v) => !g.eng && Math.abs(v) * r > 30 * m; // bei wenig Platz genügen die Farben
    if (z.sin && lang(si)) schreibe('sin φ', px + (co < 0 ? -9 : 9) * m, my - (si * r) / 2, F.sin, co < 0 ? 'right' : 'left', '600 16');
    if (z.cos && lang(co)) schreibe('cos φ', mx + (co * r) / 2, my + (si < 0 ? -15 : 16) * m, F.cos, 'center', '600 16');
    if (hatTan && lang(ta)) schreibe('tan φ', mx + r + 9 * m, ta > 0 ? my - Math.min(1, ta / 2) * r * 0.9 : my + Math.max(44 * m, Math.min(1, -ta / 2) * r * 0.9), F.tan, 'left', '600 16');
    if (co && si && Math.min(Math.abs(co), Math.abs(si)) > 0.2) { // Länge der Hypotenuse, außen am Dreieck
      schreibe('1', mx + co * r * 0.62 - Math.sign(co) * Math.abs(si) * 13 * m, my - si * r * 0.62 - Math.sign(si) * Math.abs(co) * 13 * m);
    }
    if (z.w >= 25) {
      let mitte = z.w / 2;
      if (z.bogen) { // außen am Bogen, neben den Beschriftungen 0, π/2 und π
        const frei = (Math.acos(Math.min(1, (58 * m) / (r + 17 * m))) * 180) / Math.PI; // bis hierhin steht rechts oben π/2
        if (mitte > frei && mitte < 108) mitte = mitte > 62 ? 108 : frei;
        mitte = Math.max(18, Math.min(160, mitte));
      }
      const d = z.bogen ? r + 17 * m : r * 0.2;
      schreibe('φ', mx + Math.cos(rad(mitte)) * d, my - Math.sin(rad(mitte)) * d, F.w, 'center', fest);
    }

    punkt(px, py, 13, F.tinte, 3);
    const linien = [[mx, my - r - 6 * m, mx, my + r + 6 * m], [mx - r - 8 * m, my, g.w, my]]; // die Achsen
    if (z.sin) linien.push([px, py, gx, py]);
    if (z.tan) linien.push([mx + r, 0, mx + r, g.h]);
    schreibe('P', ...platzFuerP(b, px, py, linien), F.tinte, 'center', '600 17');
    $('griff').style.transform = `translate(${px}px, ${py}px)`;
  }

  /* ---------- Spur ---------- */
  let spurUhr = 0, zuletzt = -1;
  function haltFest() { for (const n of NAMEN) if (z[n] && definiert(n, z.w)) spur[n].add(z.w); }
  function zeichneSpur() {
    if (!z.auto || spurUhr) return;
    zuletzt = z.w;
    haltFest();
    spurUhr = setTimeout(() => { spurUhr = 0; if (z.w !== zuletzt) { zeichneSpur(); texte(); male(); } }, SPUR_MS);
  }

  /* ---------- Bedienung ---------- */
  // Erst ansagen, wenn die Einstellung kurz ruht
  let sagUhr = 0;
  function sageAn() { clearTimeout(sagUhr); sagUhr = setTimeout(() => { $('ansage').textContent = beschreibung(); }, 600); }
  function stelle(w) {
    if (w === z.w) return;
    z.w = w;
    zeichneSpur(); texte(); male();
  }

  let zieht = null;
  const lage = (ev) => ({ x: ev.offsetX - g.mx, y: g.my - ev.offsetY });
  const amKreis = (p) => Math.abs(Math.hypot(p.x, p.y) - g.r) < 34 * g.m;
  function folge(p) {
    if (Math.hypot(p.x, p.y) < 8) return; // im Mittelpunkt ist die Richtung unbestimmt
    const d = ((Math.atan2(p.y, p.x) * 180) / Math.PI + 360) % 360;
    // Bei den besonderen Winkeln (0°, 30°, 45°, 60°, 90° …) rastet der Punkt leicht ein.
    const besonders = [Math.round(d / 30) * 30, Math.round(d / 45) * 45].find((s) => Math.abs(d - s) < 1.3);
    let w = besonders ?? Math.round(d);
    // Oben auf der x-Achse gibt es 0° und 360°: Es zählt, von welcher Seite man kommt.
    if (w % 360 === 0) w = z.w > 180 ? 360 : 0;
    stelle(w);
  }
  graph.addEventListener('pointerdown', (ev) => {
    if (zieht !== null || !g.w || (ev.pointerType === 'mouse' && ev.button) || !amKreis(lage(ev))) return;
    zieht = ev.pointerId;
    graph.setPointerCapture(ev.pointerId);
    graph.style.cursor = 'grabbing';
    folge(lage(ev));
  });
  graph.addEventListener('pointermove', (ev) => {
    if (ev.pointerId === zieht) folge(lage(ev));
    else if (zieht === null && ev.pointerType === 'mouse') graph.style.cursor = amKreis(lage(ev)) ? 'grab' : '';
  });
  for (const art of ['pointerup', 'pointercancel']) graph.addEventListener(art, (ev) => { if (ev.pointerId === zieht) { zieht = null; graph.style.cursor = ''; sageAn(); } });

  $('griff').addEventListener('keydown', (ev) => {
    const s = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -15, PageUp: 15 }[ev.key];
    const ziel = ev.key === 'Home' ? 0 : ev.key === 'End' ? 360 : s ? Math.max(0, Math.min(360, z.w + s)) : null;
    if (ziel === null) return;
    ev.preventDefault();
    stelle(ziel);
  });

  for (const n of [...NAMEN, 'auto']) $(n).addEventListener('click', () => { z[n] = !z[n]; texte(); male(); });
  for (const [id, an] of [['grad', false], ['bogen', true]]) $(id).addEventListener('click', () => { z.bogen = an; texte(); male(); });
  $('punkt').addEventListener('click', () => { haltFest(); texte(); male(); });
  $('loeschen').addEventListener('click', () => { for (const n of NAMEN) spur[n].clear(); texte(); male(); });

  $('zurueck').addEventListener('click', () => {
    if ($('zurueck').matches(':focus-visible')) $('griff').focus({ preventScroll: true });
    for (const n of NAMEN) spur[n].clear();
    Object.assign(z, START); texte(); male(); sageAn();
  });

  /* ---------- Start ---------- */
  // Handy hoch: Das Winkelmaß steht im Bedienfeld neben „Spur löschen“, sonst über dem Kreis. Gleiche Bedingung wie in der CSS-Datei.
  const hochkant = matchMedia('(max-width: 680px) and (max-aspect-ratio: 5/6), (max-width: 620px) and (min-height: 501px)');
  const setzeWahl = () => { if (hochkant.matches) $('loeschen').after($('wahl')); else $('ansage').before($('wahl')); };
  hochkant.addEventListener('change', setzeWahl);
  setzeWahl();
  addEventListener('hashchange', () => { lies(); texte(); male(); });
  addEventListener('resize', messe);
  lies();
  texte();
  messe();
  new ResizeObserver(messe).observe(graph.parentElement);
})();
