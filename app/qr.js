/* QR-Code nach ISO/IEC 18004, ohne Bibliothek und ohne Server: Byte-Modus, Fehlerkorrektur M (15 %).
   QR.erzeuge(text) liefert die Kästchen als Zeilen aus true (dunkel) und false (hell), ohne Rand. */
(function (root) {
  'use strict';
  // Je Version 1–40: Korrekturzeichen je Block und Anzahl der Blöcke, beides für Stufe M
  const KORREKTUR = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, ...Array(19).fill(28)];
  const BLOECKE = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
  const MASKEN = [
    (x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3),
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
  ];

  // Plätze der Ausrichtungsmuster
  function ausrichtung(v) {
    if (v === 1) return [];
    const anzahl = Math.floor(v / 7) + 2, schritt = Math.floor((v * 8 + anzahl * 3 + 5) / (anzahl * 4 - 4)) * 2;
    const orte = [];
    for (let i = 0; i < anzahl - 1; i++) orte.unshift(v * 4 + 10 - i * schritt);
    return [6, ...orte];
  }
  // Zeichen (Bytes), die in Version v für Daten und Korrektur zusammen frei sind
  function platz(v) {
    let bits = (16 * v + 128) * v + 64;
    if (v >= 2) { const a = Math.floor(v / 7) + 2; bits -= (25 * a - 10) * a - 55; if (v >= 7) bits -= 36; }
    return Math.floor(bits / 8);
  }

  /* ---------- Reed-Solomon über GF(256) ---------- */
  function mal(a, b) {
    let z = 0;
    for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((b >>> i) & 1) * a; }
    return z;
  }
  function generator(grad) {
    const g = Array(grad).fill(0);
    g[grad - 1] = 1;
    for (let i = 0, w = 1; i < grad; i++, w = mal(w, 2)) for (let j = 0; j < grad; j++) g[j] = mal(g[j], w) ^ (g[j + 1] || 0);
    return g;
  }
  function rest(daten, g) {
    const r = g.map(() => 0);
    for (const d of daten) { const f = d ^ r.shift(); r.push(0); g.forEach((k, i) => { r[i] ^= mal(k, f); }); }
    return r;
  }

  function zeichen(bytes) {
    const zaehler = (v) => (v < 10 ? 8 : 16);
    const daten = (v) => platz(v) - KORREKTUR[v - 1] * BLOECKE[v - 1];
    let v = 1;
    while (v <= 40 && 4 + zaehler(v) + bytes.length * 8 > daten(v) * 8) v++;
    if (v > 40) throw new RangeError('Der Text ist zu lang für einen QR-Code.');

    const bits = [], schreibe = (w, n) => { for (let i = n - 1; i >= 0; i--) bits.push((w >>> i) & 1); };
    schreibe(4, 4); schreibe(bytes.length, zaehler(v));
    for (const b of bytes) schreibe(b, 8);
    schreibe(0, Math.min(4, daten(v) * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const roh = [];
    for (let i = 0; i < bits.length; i += 8) roh.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let f = 0xec; roh.length < daten(v); f ^= 0xec ^ 0x11) roh.push(f);

    // Auf Blöcke verteilen (die hinteren sind um ein Zeichen länger) und verschränkt auslesen
    const n = BLOECKE[v - 1], g = generator(KORREKTUR[v - 1]), kurz = Math.floor(roh.length / n), lange = roh.length % n;
    const teile = [];
    for (let i = 0, k = 0; i < n; i++) { const l = kurz + (i >= n - lange ? 1 : 0); teile.push(roh.slice(k, k + l)); k += l; }
    const ecc = teile.map((t) => rest(t, g)), aus = [];
    for (let i = 0; i <= kurz; i++) for (const t of teile) if (i < t.length) aus.push(t[i]);
    for (let i = 0; i < g.length; i++) for (const e of ecc) aus.push(e[i]);
    return { v, aus };
  }

  function erzeuge(text) {
    const { v, aus } = zeichen(new TextEncoder().encode(text));
    const n = v * 4 + 17;
    const m = Array.from({ length: n }, () => Array(n).fill(false)), fest = Array.from({ length: n }, () => Array(n).fill(false));
    const setze = (x, y, an) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = !!an; fest[y][x] = true; } };

    // Taktlinien, Suchmuster in drei Ecken, Ausrichtungsmuster
    for (let i = 0; i < n; i++) { setze(6, i, i % 2 === 0); setze(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); setze(cx + dx, cy + dy, d !== 2 && d !== 4); }
    }
    const orte = ausrichtung(v), letzter = orte.length - 1;
    orte.forEach((x, i) => orte.forEach((y, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === letzter) || (i === letzter && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setze(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));

    function format(maske) { // Stufe M hat die Kennung 00
      let r = maske;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((maske << 10) | r) ^ 0x5412, bit = (i) => (b >>> i) & 1;
      for (let i = 0; i <= 5; i++) setze(8, i, bit(i));
      setze(8, 7, bit(6)); setze(8, 8, bit(7)); setze(7, 8, bit(8));
      for (let i = 9; i < 15; i++) setze(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) setze(n - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) setze(8, n - 15 + i, bit(i));
      setze(8, n - 8, true);
    }
    format(0);
    if (v >= 7) {
      let r = v;
      for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) { const x = n - 11 + (i % 3), y = Math.floor(i / 3); setze(x, y, (b >>> i) & 1); setze(y, x, (b >>> i) & 1); }
    }

    // Daten im Zickzack von rechts unten, immer zwei Spalten breit
    let i = 0;
    for (let rechts = n - 1; rechts >= 1; rechts -= 2) {
      if (rechts === 6) rechts = 5;
      for (let k = 0; k < n; k++) for (const x of [rechts, rechts - 1]) {
        const y = ((rechts + 1) & 2) === 0 ? n - 1 - k : k;
        if (!fest[y][x] && i < aus.length * 8) { m[y][x] = ((aus[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
      }
    }

    // Die Maske mit den wenigsten störenden Mustern gewinnt.
    const kippe = (f) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fest[y][x] && f(x, y) === 0) m[y][x] = !m[y][x]; };
    let beste = 0, min = Infinity;
    MASKEN.forEach((f, k) => { format(k); kippe(f); const s = strafe(m); if (s < min) { min = s; beste = k; } kippe(f); });
    format(beste); kippe(MASKEN[beste]);
    return m;
  }

  function strafe(m) {
    const n = m.length, sp = m.map((_, x) => m.map((z) => z[x]));
    let s = 0, dunkel = 0;
    for (const zeile of [...m, ...sp]) {
      const t = zeile.map((d) => (d ? 1 : 0)).join('');
      for (const l of t.match(/0+|1+/g)) if (l.length >= 5) s += l.length - 2;
      const breit = `0000${t}0000`;
      for (let i = 0; i + 11 <= breit.length; i++) { const a = breit.slice(i, i + 11); if (a === '10111010000' || a === '00001011101') s += 40; }
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (m[y][x]) dunkel++;
      if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3;
    }
    return s + Math.floor(Math.abs((dunkel * 20) / (n * n) - 10)) * 10;
  }

  root.QR = { erzeuge };
})(typeof window === 'undefined' ? globalThis : window);
