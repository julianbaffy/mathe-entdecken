(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const PARAMETER = ['m', 'b'];
  const START = { m: 1, b: 0 };
  const SCHRITT = { m: 0.1, b: 0.5 };
  const GRENZE = { m: 3, b: 4 };
  const STELLEN = [-4, -3, -2, -1, 0, 1, 2, 3, 4]; // feste x-Werte der Wertetabelle
  const SICHTBAR = 5; // so viele Spalten sind ganz zu sehen, die übrigen durch Wischen
  const F = { tinte: '#18202c', grau: '#505b6b', m: '#00756a', b: '#b84e05' };
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  const handyQuer = matchMedia('(max-height: 500px) and (min-width: 561px)');

  // x ist die Stelle des gewählten Punktes P, null ohne Punkt. Bis zu P führt die Treppe aus Pfeilen.
  const z = { ...START, x: null, pfeile: false, tabelle: false, anim: null };

  /* ---------- Texte ---------- */
  const zehntel = (v) => Math.round(v * 10) / 10 || 0; // „|| 0“ macht aus −0 eine 0
  const hundertstel = (v) => Math.round(v * 100) / 100 || 0;
  const zahl = (v) => String(v).replace('.', ',').replace('-', '−');
  const mitZeichen = (v) => (v < 0 ? '−' : '+') + zahl(Math.abs(v));
  const mn = (v) => (v < 0 ? '<mo form="prefix">−</mo>' : '') + `<mn>${zahl(Math.abs(v))}</mn>`;
  const farbe = (p, inhalt) => `<mrow class="f${p}">${inhalt}</mrow>`;

  function gleichung({ m, b }) {
    let t = '';
    if (m) {
      if (m === -1) t = farbe('m', '<mo form="prefix">−</mo>');
      else if (m !== 1) t = farbe('m', mn(m)) + '<mo>·</mo>';
      t += '<mi>x</mi>';
      if (b) t += farbe('b', `<mo form="infix">${b < 0 ? '−' : '+'}</mo><mn>${zahl(Math.abs(b))}</mn>`);
    } else t = farbe('b', mn(b));
    return `<math><mi>y</mi><mo>=</mo>${t}</math>`;
  }
  const wirkungM = (m) => (m ? `1 nach rechts, ${zahl(Math.abs(m))} nach ${m > 0 ? 'oben' : 'unten'}` : 'waagerechte Gerade');
  const wirkungB = (b) => (b ? `schneidet die y-Achse bei ${zahl(b)}` : 'geht durch den Ursprung');

  /* In der Tabelle steht die Rechnung immer vollständig, auch bei m = 1 oder b = 0. */
  const rechnung = ({ m, b }, x) =>
    `<span class="rechnung"><span class="teil"><span class="fm">${zahl(m)}</span> · ${x < 0 ? `(${zahl(x)})` : x}</span> `
    + `<span class="teil fb">${b < 0 ? '−' : '+'} ${zahl(Math.abs(b))}</span></span><span class="ergebnis">= ${zahl(zehntel(m * x + b))}</span>`;

  /* Für Vorleseprogramme: „−“ wird oft verschluckt, deshalb ausgeschrieben. */
  const sprich = (v) => (v < 0 ? 'minus ' : '') + zahl(Math.abs(v));
  function ansage({ m, b }) {
    if (!m) return `y gleich ${sprich(b)}. Waagerechte Gerade.`;
    const vor = m === 1 ? '' : m === -1 ? 'minus ' : `${sprich(m)} mal `;
    return `y gleich ${vor}x${b ? ` ${b < 0 ? 'minus' : 'plus'} ${zahl(Math.abs(b))}` : ''}. Die Gerade ${m > 0 ? 'steigt' : 'fällt'}.`;
  }

  const setze = (id, html) => { const el = $(id); if (el._h !== html) { el._h = html; el.innerHTML = html; } };
  for (const [i, x] of STELLEN.entries()) {
    $('zeile-x').insertAdjacentHTML('beforeend', `<td><button type="button" aria-label="Pfeile bis x = ${zahl(x)}">${zahl(x)}</button></td>`);
    $('zeile-y').insertAdjacentHTML('beforeend', `<td id="y-${i}"></td>`);
  }
  function texte() {
    const { m, b } = z;
    setze('term', gleichung(z));
    setze('punkt', z.x === null ? '' : `P(${zahl(z.x)} | ${zahl(hundertstel(m * z.x + b))})`);
    setze('wirkung-m', wirkungM(m));
    setze('wirkung-b', wirkungB(b));
    STELLEN.forEach((x, i) => setze(`y-${i}`, rechnung(z, x)));
    for (const p of PARAMETER) {
      setze('wert-' + p, `<math><mi>${p}</mi><mo>=</mo></math> ${zahl(z[p])}`);
      const r = $('regler-' + p);
      if (Number(r.value) !== z[p]) r.value = z[p];
      r.setAttribute('aria-valuetext', sprich(z[p]));
      $('weniger-' + p).disabled = z[p] <= -GRENZE[p];
      $('mehr-' + p).disabled = z[p] >= GRENZE[p];
    }
    for (const zeile of [$('zeile-x'), $('zeile-y')]) STELLEN.forEach((x, i) => zeile.cells[i + 1].classList.toggle('gewaehlt', x === z.x));
    STELLEN.forEach((x, i) => $('zeile-x').cells[i + 1].firstChild.setAttribute('aria-pressed', x === z.x));
    const start = m === START.m && b === START.b && z.x === null;
    if (start && $('zurueck').matches(':focus-visible')) $('regler-m').focus({ preventScroll: true });
    $('zurueck').disabled = start;
    $('zeigePfeile').setAttribute('aria-pressed', z.pfeile);
    $('zeigeTabelle').setAttribute('aria-pressed', z.tabelle);
    document.querySelector('.applet').classList.toggle('mit-pfeilen', z.pfeile);
    $('tabelle').hidden = !z.tabelle;
    graph.setAttribute('aria-label', `${m ? (m > 0 ? 'Steigende' : 'Fallende') : 'Waagerechte'} Gerade mit m = ${sprich(m)} und b = ${sprich(b)}`);
    merke();
  }
  // Am Handy quer ist unter der Zeichnung kein Platz: Die Tabelle steht dann im Bedienfeld.
  function ordne() {
    if (handyQuer.matches) $('aktionen').after($('tabelle'));
    else document.querySelector('.buehne').append($('tabelle'));
  }

  /* ---------- Wertetabelle verschieben ---------- */
  const schiene = $('schiene');
  const WEITESTE = STELLEN.length - SICHTBAR;
  let erste = WEITESTE / 2, feldbreite = 0; // erste ganz sichtbare Spalte; zu Beginn steht 0 in der Mitte
  function spalten() {
    const kopf = $('zeile-x').cells[0].offsetWidth, breite = (schiene.scrollWidth - kopf) / STELLEN.length;
    return { breite, rest: (schiene.clientWidth - kopf - SICHTBAR * breite) / 2 };
  }
  function schiebe(neu, sanft) {
    erste = Math.max(0, Math.min(WEITESTE, neu));
    const { breite, rest } = spalten();
    schiene.scrollTo({ left: erste * breite - rest, behavior: sanft && !ruhig.matches ? 'smooth' : 'instant' });
  }
  // Die gewählte Spalte rückt so weit herein, dass auch ihre Nachbarn zu sehen sind.
  function zeigeSpalte(x, sanft) {
    const i = STELLEN.indexOf(x);
    if (i < 0) return; // P liegt zwischen den Spalten
    const neu = Math.max(i + 2 - SICHTBAR, Math.min(i - 1, erste));
    if (neu !== erste) schiebe(neu, sanft);
  }
  function enden() {
    $('links').classList.toggle('ende', schiene.scrollLeft < 2);
    $('rechts').classList.toggle('ende', schiene.scrollLeft > schiene.scrollWidth - schiene.clientWidth - 2);
  }
  schiene.addEventListener('scroll', () => {
    if (schiene.clientWidth !== feldbreite) return; // Größe ändert sich gerade, messe() rückt die Tabelle zurecht
    const { breite, rest } = spalten();
    erste = Math.max(0, Math.min(WEITESTE, Math.round((schiene.scrollLeft + rest) / breite)));
    enden();
  }, { passive: true });
  $('links').addEventListener('click', () => schiebe(erste - 2, true));
  $('rechts').addEventListener('click', () => schiebe(erste + 2, true));

  /* ---------- Adresse ---------- */
  // Die Einstellung steht in der Adresse: Sie übersteht das Neuladen und lässt sich als Link weitergeben.
  let merkUhr = 0;
  function merke() {
    clearTimeout(merkUhr);
    merkUhr = setTimeout(() => {
      const t = PARAMETER.filter((p) => z[p] !== START[p]).map((p) => `${p}=${z[p]}`);
      if (z.x !== null) t.push(`x=${z.x}`);
      if (z.pfeile) t.push('pfeile=1');
      if (z.tabelle) t.push('tabelle=1');
      const hash = t.length ? '#' + t.join('&') : '';
      try { history.replaceState(null, '', hash || location.pathname + location.search); } catch { /* ohne Adresse weiter */ }
      if (window.parent !== window) window.parent.postMessage({ typ: 'adresse', hash }, '*'); // Rahmenseite app/ übernimmt die Einstellung
    }, 300);
  }
  function lies() {
    const t = new URLSearchParams(location.hash.slice(1));
    for (const p of PARAMETER) {
      const v = t.get(p) ? Number(t.get(p).replace(',', '.')) : NaN;
      z[p] = Number.isFinite(v) ? passend(p, v) : START[p];
    }
    const x = t.get('x') ? Number(t.get('x').replace(',', '.')) : NaN;
    z.x = Number.isFinite(x) ? zehntel(Math.max(-20, Math.min(20, x))) : null;
    z.pfeile = t.get('pfeile') === '1';
    z.tabelle = t.get('tabelle') === '1';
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
  let mitteX = 0, mitte = 0; // x- und y-Wert in der Bildmitte
  let sicht = null; // selbst gewählte Ansicht { x, y, zoom }, sonst passt sich der Ausschnitt an
  // Schritte der Treppe, links von der y-Achse negativ. Ohne Punkt und bei x = 0 zeigt ein Schritt nach rechts, was m bedeutet.
  const schritte = () => z.x || 1;
  let gezeigt = { m: z.m, b: z.b, n: 1, p: null }; // p: Stelle von P, blick: Ausschnitt; zuletzt gezeichneter Stand, von dort geht jede Bewegung weiter
  let belegt = []; // Flächen von Pfeilen und Beschriftungen, denen weitere Beschriftungen ausweichen

  function messe() {
    // Ab iPad-Größe wächst alles mit, damit es am Beamer lesbar bleibt.
    const m = Math.max(1, Math.min(1.8, innerWidth / 1180, innerHeight / 720));
    document.documentElement.style.setProperty('--m', m.toFixed(3));
    if (schiene.clientWidth !== feldbreite) {
      feldbreite = schiene.clientWidth;
      if (feldbreite) { schiebe(erste); enden(); }
    }
    const { w, h, W, H } = zeichenflaeche(graph, $('tabelle').hidden || handyQuer.matches), dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (!w || !h) return;
    graph.width = Math.round(W * dpr); graph.height = Math.round(H * dpr);
    const c = graph.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Gleiche Einheiten auf beiden Achsen; die Pfeile vom Schnittpunkt mit der y-Achse reichen höchstens bis 7 oder −7.
    g = { w, h, W, H, c, m, u: 1 };
    cancelAnimationFrame(bild);
    zeichne(performance.now());
  }
  function male() { if (!bild) bild = requestAnimationFrame(zeichne); }
  const X = (x) => g.w / 2 + (x - mitteX) * g.u;
  const Y = (y) => g.h / 2 - (y - mitte) * g.u;
  /* Bestimmt Maßstab und Bildmitte. Läge das Ende der Treppe außerhalb, rückt der Ausschnitt gerade so weit mit.
     Passt sie mit der x-Achse nicht ins Bild oder neben ihr die Beschriftung nicht, wird die Einheit kleiner. */
  const einheit = () => Math.min(g.w / 14, g.h / 14.6);
  function ausschnitt({ m, b, n }) {
    let u = einheit();
    if (sicht) return { x: sicht.x, y: sicht.y, u: u * sicht.zoom };
    if (!z.pfeile && z.x === null) return { x: 0, y: 0, u };
    const ende = m * n + b, hoehe = Math.max(0, b, ende) - Math.min(0, b, ende), luft = 34 * g.m; // oben und unten frei für „y“ und Beschriftungen
    const breit = (g.w / 2 - (n < 0 ? 117 : 95) * g.m) / Math.abs(n || 1);
    u = Math.min(u, (g.h - 2 * luft) / Math.max(hoehe, 1), Math.max(breit, Math.min(0.6 * u, (g.w / 2 - 12 * g.m) / Math.abs(n || 1))));
    const rand = (g.h / 2 - luft) / u;
    return { x: 0, y: Math.max(0, ende - rand) + Math.min(0, ende + rand), u };
  }
  const xBei = (i) => (i - g.w / 2) / g.u + mitteX;
  const yBei = (i) => (g.h / 2 - i) / g.u + mitte;
  const wertY = (p, i) => Y(p.m * xBei(i) + p.b);

  function zeichne(jetzt) {
    bild = 0;
    if (!g.w) return;
    const ziel = { m: z.m, b: z.b, n: schritte(), p: z.x };
    ziel.blick = ausschnitt(ziel);
    let s = ziel;
    if (z.anim) {
      const t = Math.min(1, Math.max(0, (jetzt - z.anim.start) / 280)), k = 1 - (1 - t) ** 3, v = z.anim.von;
      s = { m: v.m + (z.m - v.m) * k, b: v.b + (z.b - v.b) * k, n: v.n + (ziel.n - v.n) * k, p: z.x === null || v.p === null ? z.x : v.p + (z.x - v.p) * k };
      s.blick = Object.fromEntries(['x', 'y', 'u'].map((i) => [i, v.blick[i] + (ziel.blick[i] - v.blick[i]) * k]));
      if (t < 1) male(); else { z.anim = null; s = ziel; }
    }
    gezeigt = s;
    ({ x: mitteX, y: mitte, u: g.u } = s.blick);
    const c = g.c, m = g.m;
    c.clearRect(0, 0, g.W, g.H);
    c.lineJoin = c.lineCap = 'round';
    belegt = sicht ? [knopfFlaeche()] : [];
    achsen(c);
    c.strokeStyle = F.tinte; c.lineWidth = 3.5 * m;
    c.beginPath(); c.moveTo(-9, wertY(s, -9)); c.lineTo(g.W + 9, wertY(s, g.W + 9)); c.stroke();
    const schriften = z.pfeile ? pfeile(c, s) : [];
    if (z.tabelle) punkte(c, s);
    if (s.p !== null) schriften.unshift(punktP(c, s));
    for (const t of schriften) beschrifte(c, s, ...t);
    if (s.p !== null) lote(c, s);
    achsenzahlen(c); // zuletzt, damit keine Zahl durchgestrichen wird
  }
  // Beschriftungen weichen auch dem Knopf „Ansicht zurücksetzen“ aus.
  function knopfFlaeche() {
    const k = $('ansicht');
    return [k.offsetLeft - 4, k.offsetTop - 4, k.offsetLeft + k.offsetWidth + 4, k.offsetTop + k.offsetHeight + 4];
  }
  // Lote von P auf die Achsen: Dort lassen sich die Koordinaten ablesen. Pfeile und Beschriftungen bleiben frei.
  function lote(c, { m, b, p }) {
    const x = X(p), y = Y(m * p + b);
    c.save();
    const quert = (k) => trifft(k, [x - 2, Math.min(y, Y(0)), x + 2, Math.max(y, Y(0))]) || trifft(k, [Math.min(x, X(0)), y - 2, Math.max(x, X(0)), y + 2]);
    for (const [l, o, r, u] of belegt.filter(quert)) { c.beginPath(); c.rect(0, 0, g.W, g.H); c.rect(l, o, r - l, u - o); c.clip('evenodd'); }
    c.strokeStyle = F.grau; c.lineWidth = 2 * g.m; c.setLineDash([6 * g.m, 5 * g.m]); c.lineCap = 'butt';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, Y(0));
    if (zehntel(m) && Math.abs(y - Y(0)) > 1) { c.moveTo(x, y); c.lineTo(X(0), y); } // sonst läge es auf der Geraden oder der Achse
    c.stroke();
    c.restore();
  }
  function kreis(c, x, y, r) {
    c.beginPath(); c.arc(x, y, r, 0, 7);
    c.fillStyle = F.tinte; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2 * g.m; c.stroke();
    belegt.push([x - r, y - r, x + r, y + r]);
  }
  // Zeichnet P und gibt seine Beschriftung mit möglichen Stellen zurück, zuerst die gegenüber der letzten Stufe.
  function punktP(c, { m: steigung, b, p }) {
    const m = g.m, x = X(p), y = Y(steigung * p + b), weg = p < 0 ? 1 : -1, hoch = steigung * p < 0 || (!p && steigung < 0) ? 1 : -1, al = (s) => (s < 0 ? 'right' : 'left');
    kreis(c, x, y, 6.5 * m);
    const ort = (s, h) => [x + s * 10 * m, y + h * 15 * m, al(s)];
    return ['P', F.tinte, 19, [ort(weg, hoch), ort(-weg, -hoch), ort(-weg, hoch), ort(weg, -hoch)]];
  }
  // Die Wertepaare der Tabelle liegen auf der Geraden.
  function punkte(c, s) {
    for (const x of STELLEN) {
      if (z.pfeile && x * s.n >= 0 && Math.abs(x) <= Math.abs(s.n) + 0.3) continue; // dort enden Pfeile, ihre Spitzen bleiben frei
      if (x !== s.p) kreis(c, X(x), Y(s.m * x + s.b), 5.5 * g.m);
    }
  }

  function schrift(c, stil, px) { c.font = `${stil} ${px * g.m}px system-ui, -apple-system, sans-serif`; }
  function schreibe(c, text, x, y, f, ausrichtung) {
    c.textAlign = ausrichtung; c.textBaseline = 'middle';
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 4 * g.m; c.fillStyle = f;
    c.strokeText(text, x, y); c.fillText(text, x, y);
  }
  function kiste(c, text, x, y, ausrichtung, px) {
    const b = c.measureText(text).width, h = px * g.m * 0.48;
    const l = ausrichtung === 'left' ? x : ausrichtung === 'right' ? x - b : x - b / 2;
    return [l - 2, y - h, l + b + 2, y + h];
  }
  const trifft = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];

  /* Wählt aus mehreren Stellen die beste (Verzichtbares entfällt, wenn keine frei ist): im Bild, neben Pfeilen und anderen Beschriftungen, möglichst neben der Geraden. */
  function beschrifte(c, s, text, f, px, orte, verzichtbar) {
    schrift(c, '600', px);
    let beste = null;
    for (const [x, y, al] of orte) {
      const k = kiste(c, text, x, y, al, px);
      let kosten = belegt.filter((b) => trifft(k, b)).length * 10;
      if (k[0] < 0 || k[2] > g.w || k[1] < 0 || k[3] > g.h) kosten += 100;
      const l = wertY(s, k[0]), r = wertY(s, k[2]), rand = 3 * g.m;
      if (Math.max(l, r) > k[1] - rand && Math.min(l, r) < k[3] + rand) kosten += 5;
      if (!beste || kosten < beste.kosten) beste = { kosten, k, x, y, al };
    }
    if (verzichtbar && beste.kosten >= 10) return;
    belegt.push(beste.k);
    schreibe(c, text, beste.x, beste.y, f, beste.al);
  }

  // Abstand der Zahlen an den Achsen und der Gitterlinien, passend zur Vergrößerung
  function teilung() {
    const passt = (s) => s * g.u >= (s === 1 || s === 2 ? 34 : 50);
    const zahlen = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].find(passt) || 100;
    return { zahlen, gitter: String(zahlen).includes('2') ? zahlen / 2 : zahlen };
  }
  const vielfache = (von, bis, s) => { const l = []; for (let k = Math.ceil(von / s); k * s <= bis; k++) l.push(k); return l; };

  function achsen(c) {
    const { gitter: s } = teilung(), kante = (p) => Math.round(p) + 0.5, l = 11 * g.m;
    c.strokeStyle = 'rgba(24,32,44,0.12)'; c.lineWidth = 1;
    c.beginPath();
    for (const k of vielfache(xBei(0), xBei(g.W), s)) { c.moveTo(kante(X(k * s)), 0); c.lineTo(kante(X(k * s)), g.H); }
    for (const k of vielfache(yBei(g.H), yBei(0), s)) { c.moveTo(0, kante(Y(k * s))); c.lineTo(g.W, kante(Y(k * s))); }
    c.stroke();
    c.strokeStyle = c.fillStyle = F.tinte; c.lineWidth = 1.5 * g.m;
    c.beginPath(); c.moveTo(0, Y(0)); c.lineTo(g.w - 3, Y(0)); c.moveTo(X(0), g.H); c.lineTo(X(0), 3); c.stroke();
    spitze(c, g.w - 1, Y(0), 1, 0, l, l / 2); spitze(c, X(0), 1, 0, -1, l, l / 2);
  }

  function achsenzahlen(c) {
    const m = g.m, { zahlen: s } = teilung(), text = (k) => zahl(hundertstel(k * s));
    // Liegt eine Achse außerhalb des Bildes, stehen ihre Zahlen am Rand.
    const unten = Math.max(12 * m, Math.min(g.h - 14 * m, Y(0) + 15 * m)), oben = Y(0) > 30 * m && Y(0) < g.h ? Y(0) - 14 * m : unten;
    const rechts = X(0) < 40 * m, spalte = rechts ? Math.max(6 * m, X(0) + 10 * m) : Math.min(g.w - 8 * m, X(0) - 8 * m);
    // Eine verdeckte Zahl rückt auf die andere Seite der Achse oder entfällt; neben ihrer Stelle wäre sie falsch.
    const zeige = (text, orte) => {
      const ort = orte.find(([x, y, al]) => { const k = kiste(c, text, x, y, al, 15); k[0] -= 4 * m; k[2] += 4 * m; return !belegt.some((b) => trifft(k, b)); });
      if (ort) schreibe(c, text, ort[0], ort[1], F.tinte, ort[2]);
    };
    schrift(c, '500', 15);
    for (const k of vielfache(xBei(0), xBei(g.w), s)) {
      const x = X(k * s);
      if (k && x > 14 * m && x < g.w - 30 * m) zeige(text(k), [[x, unten, 'center'], [x, oben, 'center']]);
    }
    for (const k of vielfache(yBei(g.h), yBei(0), s)) {
      const y = Y(k * s);
      if (k && y > 28 * m && y < g.h - 12 * m) zeige(text(k), [[spalte, y, rechts ? 'left' : 'right'], [spalte + (rechts ? 6 : -6) * m, y, rechts ? 'left' : 'right']]);
    }
    schrift(c, 'italic 500', 18);
    if (Y(0) > 0 && Y(0) < g.h) schreibe(c, 'x', g.w - 12 * m, Y(0) + (Y(0) < g.h - 28 * m ? 17 : -17) * m, F.tinte, 'center');
    if (X(0) > 0 && X(0) < g.w) schreibe(c, 'y', X(0) + (X(0) > 28 * m ? -16 : 16) * m, 12 * m, F.tinte, 'center');
  }

  function spitze(c, x, y, rx, ry, l, b) {
    c.beginPath(); c.moveTo(x, y);
    c.lineTo(x - rx * l - ry * b, y - ry * l + rx * b);
    c.lineTo(x - rx * l + ry * b, y - ry * l - rx * b);
    c.closePath(); c.fill();
  }
  function pfeil(c, x0, y0, x1, y1, f, staerke = 4) {
    const m = g.m, l = Math.hypot(x1 - x0, y1 - y0);
    if (l < 1) return;
    // Kurze Pfeile bekommen eine kürzere Spitze, damit noch ein Schaft zu sehen ist.
    const rx = (x1 - x0) / l, ry = (y1 - y0) / l, kopf = Math.min(3.75 * staerke * m, l, Math.max(0.6 * l, 9 * m));
    c.strokeStyle = c.fillStyle = f; c.lineWidth = staerke * m; c.lineCap = 'butt';
    if (l > kopf) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - rx * (kopf - 1), y1 - ry * (kopf - 1)); c.stroke(); }
    c.lineCap = 'round';
    spitze(c, x1, y1, rx, ry, kopf, Math.min(1.875 * staerke * m, 0.3 * g.u)); // auch ein sehr kurzer Pfeil behält eine breite Spitze
    const r = 3 * m;
    belegt.push([Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r]);
  }

  /* b führt vom Ursprung zum Schnittpunkt mit der y-Achse. Von dort führt eine Treppe zum gewählten Punkt:
     je Schritt 1 nach rechts und m nach oben, links der y-Achse 1 nach links und m zurück.
     Zeichnet die Pfeile und gibt ihre Beschriftungen mit möglichen Stellen zurück, die wichtigsten zuerst. */
  // Mitte des Teils, der im Bild liegt
  function halb(p, q) {
    const im = (y) => Math.max(20 * g.m, Math.min(g.h - 20 * g.m, y));
    return im(p) === im(q) ? (p + q) / 2 : (im(p) + im(q)) / 2;
  }
  function pfeile(c, { m: steigung, b, n }) {
    const m = g.m, px = g.u < 26 ? 14 : 17, t = [], einser = [];
    const seite = n < 0 ? -1 : 1, r = steigung * seite < 0 ? -1 : 1, hoehe = (x) => Y(steigung * x + b);
    if (zehntel(steigung)) {
      const ganz = seite > 0 ? `m = ${zahl(zehntel(steigung))}` : `−m = ${zahl(zehntel(-steigung))}`, al = seite > 0 ? 'left' : 'right';
      schrift(c, '600', px - 1);
      for (let i = 0; i < Math.abs(n) - 0.01; i++) {
        const weit = Math.min(1, Math.abs(n) - i); // zwischen zwei ganzen Zahlen ist die letzte Stufe nur ein Teil
        const x0 = seite * i, x1 = seite * (i + weit), y0 = hoehe(x0), y1 = hoehe(x1);
        pfeil(c, X(x0), y0, X(x1), y0, F.grau, 2.5);
        pfeil(c, X(x1), y0, X(x1), y1, F.m);
        const voll = weit > 0.99, teil = zehntel(seite * weit);
        if (!voll && z.anim) continue;
        const xs = X(x1) + seite * 12 * m, wert = hundertstel(teil * steigung), lang = `${zahl(teil)} · m = ${zahl(wert)}`;
        const platz = (seite > 0 ? g.w - xs : xs) - c.measureText(lang).width * (px + 1) / (px - 1) - 4 * m;
        const text = voll ? ganz : g.u < 28 * m || platz < 0 ? mitZeichen(wert) : lang;
        const ym = r * Math.max(r * halb(y0, y1), r * (y1 + r * 16 * m)); // bei kurzen Pfeilen weg von der Geraden
        t.unshift([text, F.m, px + 1, [[xs, ym, al], [xs, ym + r * 8 * m, al], [X(x1), y0 + r * 18 * m, seite > 0 ? 'right' : 'left']], true]);
        const xe = X((x0 + x1) / 2) - seite * 2 * m;
        const weg = mitZeichen(voll ? seite : teil);
        if (c.measureText(weg).width + 16 * m < weit * g.u) einser.push([weg, F.grau, px - 1, [[xe, y0 + 14 * m * r, 'center']], true]);
      }
      if (t.length) t[0].pop(); // die letzte Stufe ist immer beschriftet
    }
    if (zehntel(b)) {
      pfeil(c, X(0), Y(0), X(0), Y(b), F.b);
      const links = X(0) - 11 * m, y = halb(Y(0), Y(b));
      einser.push([`b = ${zahl(zehntel(b))}`, F.b, px + 1, [[X(0) + 11 * m, y, 'left'], [links, y, 'right'], [links - 16 * m, y, 'right'], [links, Y(0) + (b > 0 ? 16 : -14) * m, 'right']]]);
    }
    return [...t, ...einser];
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
  for (const p of PARAMETER) {
    $('regler-' + p).addEventListener('input', (ev) => stelle(p, Number(ev.target.value)));
    $('regler-' + p).addEventListener('change', sageAn);
    $('weniger-' + p).addEventListener('click', () => { stelle(p, z[p] - SCHRITT[p]); sageAn(); });
    $('mehr-' + p).addEventListener('click', () => { stelle(p, z[p] + SCHRITT[p]); sageAn(); });
  }
  $('zeigePfeile').addEventListener('click', () => { z.pfeile = !z.pfeile; ohneP = null; texte(); male(); });
  $('zeigeTabelle').addEventListener('click', () => { z.tabelle = !z.tabelle; texte(); messe(); });
  $('zurueck').addEventListener('click', () => {
    bewege({ ...START, x: null, pfeile: ohneP ?? z.pfeile });
    ohneP = null;
    schiebe(WEITESTE / 2, true);
    sageAn();
  });
  // Zum neuen Stand gleiten, auch mitten aus einer laufenden Bewegung heraus
  function bewege(ziel) {
    const von = gezeigt;
    Object.assign(z, ziel);
    z.anim = ruhig.matches ? null : { von, start: performance.now() };
    texte(); male();
  }
  // P wählen: Die Pfeile führen dorthin. Sind sie aus, gehen sie an und mit P wieder aus.
  let ohneP = null; // Stand des Schalters „Pfeile“ vor der Wahl, falls sie ihn geändert hat
  function waehle(x) {
    if (!z.pfeile) ohneP = false;
    bewege({ x, pfeile: true });
    zeigeSpalte(x, true);
    clearTimeout(sagUhr);
    $('ansage').textContent = `Punkt P bei x gleich ${sprich(x)}, y gleich ${sprich(hundertstel(z.m * x + z.b))}.`;
  }
  function entferneP() {
    if (z.x === null) return;
    bewege({ x: null, pfeile: ohneP ?? z.pfeile });
    ohneP = null;
    clearTimeout(sagUhr);
    $('ansage').textContent = 'Punkt P entfernt.';
  }
  $('tabelle').addEventListener('click', (ev) => {
    const zelle = ev.target.closest('td');
    if (!zelle) return;
    const x = STELLEN[zelle.cellIndex - 1];
    holeInsBild(x, z.m * x + z.b);
    waehle(x);
  });
  // Stelle auf der Geraden, die dem Tipp am nächsten liegt, in Zehnteln; neben der Geraden undefined
  function getroffen(ev) {
    const { m, b } = gezeigt, x = xBei(ev.offsetX), y = yBei(ev.offsetY);
    if (Math.abs(m * x + b - y) / Math.hypot(1, m) * g.u > 24 * g.m) return undefined;
    const fuss = (x + m * (y - b)) / (1 + m * m), ganz = Math.round(fuss);
    // Die Punkte der Tabelle sind leichter zu treffen.
    if (z.tabelle && STELLEN.includes(ganz) && Math.abs(fuss - ganz) * Math.hypot(1, m) * g.u < 10 * g.m) return ganz || 0;
    return zehntel(Math.max(-20, Math.min(20, fuss)));
  }
  // Ein Tipp auf die Gerade setzt P, ein Tipp daneben entfernt P. Regler und Schalter lassen P stehen, es wandert mit der Geraden.
  document.querySelector('.buehne').addEventListener('click', (ev) => {
    if (gezogen || ev.target.closest('#tabelle, button')) return;
    const x = ev.target === graph ? getroffen(ev) : undefined;
    if (x === undefined) entferneP(); else waehle(x);
  });
  addEventListener('keydown', (ev) => { if (ev.key === 'Escape') entferneP(); });

  /* ---------- Ansicht: mit einem Finger verschieben, mit zweien oder dem Mausrad zoomen ---------- */
  const finger = new Map();
  let gezogen = false; // erst nach ein paar Pixeln, damit ein Tipp ein Tipp bleibt
  addEventListener('pointerdown', () => { if (!finger.size) gezogen = false; }, true);
  graph.addEventListener('pointerdown', (ev) => {
    if (finger.size >= 2 || ev.button) return;
    graph.setPointerCapture(ev.pointerId);
    finger.set(ev.pointerId, { x: ev.offsetX, y: ev.offsetY });
    if (finger.size > 1) gezogen = true;
  });
  graph.addEventListener('pointermove', (ev) => {
    if (!finger.has(ev.pointerId)) {
      if (ev.pointerType === 'mouse') graph.classList.toggle('trifft', getroffen(ev) !== undefined);
      return;
    }
    const ort = { x: ev.offsetX, y: ev.offsetY }, start = finger.get(ev.pointerId);
    if (!gezogen) {
      if (Math.hypot(ort.x - start.x, ort.y - start.y) < (ev.pointerType === 'mouse' ? 4 : 10)) return;
      gezogen = true;
      graph.classList.add('zieht');
      finger.set(ev.pointerId, ort); // ab hier folgt das Bild, ohne zu springen
      return;
    }
    const lage = () => { const [p, q = p] = [...finger.values()]; return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, d: Math.hypot(p.x - q.x, p.y - q.y) }; };
    const vor = lage();
    finger.set(ev.pointerId, ort);
    const nach = lage();
    zoome(vor, nach, finger.size > 1 && vor.d > 10 && nach.d > 10 ? nach.d / vor.d : 1);
  });
  for (const art of ['pointerup', 'pointercancel']) graph.addEventListener(art, (ev) => { finger.delete(ev.pointerId); graph.classList.remove('zieht'); });
  graph.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const p = { x: ev.offsetX, y: ev.offsetY };
    zoome(p, p, Math.exp(-Math.max(-60, Math.min(60, ev.deltaY)) * 0.003));
  }, { passive: false });
  const begrenzt = (v, l) => Math.max(-l, Math.min(l, v));
  // Was bei p lag, liegt danach bei q, um den Faktor k vergrößert.
  function zoome(p, q, k) {
    if (!g.w || (k === 1 && p.x === q.x && p.y === q.y)) return;
    const jetzt = g.u / einheit(), zoom = Math.max(Math.min(0.4, jetzt), Math.min(8, jetzt * k));
    const x = xBei(p.x), y = yBei(p.y), u = einheit() * zoom;
    z.anim = null;
    sicht = { x: begrenzt(x - (q.x - g.w / 2) / u, 20), y: begrenzt(y + (q.y - g.h / 2) / u, 20), zoom };
    ({ x: mitteX, y: mitte } = sicht); g.u = u; // die nächste Bewegung kann noch vor dem Zeichnen kommen
    $('ansicht').hidden = false;
    male();
  }
  // In einer selbst gewählten Ansicht rückt ein Punkt der Tabelle gerade so weit herein, dass er zu sehen ist.
  function holeInsBild(x, y) {
    if (!sicht) return;
    const u = einheit() * sicht.zoom, rx = Math.max(0, g.w / 2 - 48 * g.m) / u, ry = Math.max(0, g.h / 2 - 56 * g.m) / u;
    sicht = { ...sicht, x: Math.max(x - rx, Math.min(x + rx, sicht.x)), y: Math.max(y - ry, Math.min(y + ry, sicht.y)) };
  }
  $('ansicht').addEventListener('click', () => { sicht = null; $('ansicht').hidden = true; bewege({}); });
  addEventListener('hashchange', () => { lies(); ohneP = null; texte(); zeigeSpalte(z.x); messe(); });
  addEventListener('resize', messe);
  handyQuer.addEventListener('change', () => { ordne(); messe(); });

  lies();
  ordne();
  texte();
  zeigeSpalte(z.x);
  messe();
  new ResizeObserver(messe).observe(graph.parentElement);
})();
