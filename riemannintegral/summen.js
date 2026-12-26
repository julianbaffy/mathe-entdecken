/* Rechenkern: Extremstellen, Ober-/Untersummen und Integral, ohne Bezug zur Oberfläche. */
(function (root) {
  'use strict';
  const PROBEN = 2000;

  /* Goldener Schnitt; s = 1 sucht ein Maximum, s = -1 ein Minimum. */
  function verfeinere(f, l, r, s) {
    const g = (Math.sqrt(5) - 1) / 2;
    let c = r - g * (r - l), d = l + g * (r - l), fc = s * f(c), fd = s * f(d);
    for (let i = 0; i < 60; i++) {
      if (fc > fd) { r = d; d = c; fd = fc; c = r - g * (r - l); fc = s * f(c); }
      else { l = c; c = d; fc = fd; d = l + g * (r - l); fd = s * f(d); }
    }
    const x = (l + r) / 2;
    return { x, y: f(x) };
  }

  /* Sup und Inf eines Teilintervalls liegen am Rand oder an einer lokalen Extremstelle.
     Deshalb genügt es, diese Stellen einmal für ganz [a; b] zu bestimmen. */
  function untersuche(f, a, b) {
    const h = (b - a) / PROBEN;
    const y = new Float64Array(PROBEN + 1);
    for (let i = 0; i <= PROBEN; i++) {
      y[i] = f(i === PROBEN ? b : a + i * h);
      if (!Number.isFinite(y[i])) return { ok: false, grund: 'undefiniert' };
    }
    const extrema = [];
    for (let i = 1; i < PROBEN; i++) {
      const v = y[i - 1], m = y[i], n = y[i + 1];
      if (v === m && m === n) continue;
      const s = m >= v && m >= n ? 1 : m <= v && m <= n ? -1 : 0;
      if (!s) continue;
      const x = a + i * h;
      let e = verfeinere(f, x - h, x + h, s);
      if (Number.isNaN(e.y)) return { ok: false, grund: 'undefiniert' };
      const gross = Math.max(Math.abs(v), Math.abs(m), Math.abs(n));
      if (Math.abs(e.y) > 20 * gross + 1) return { ok: false, grund: 'unbeschraenkt' };
      if (s * e.y < s * m) e = { x, y: m };
      extrema.push(e);
    }
    let summe = 0;
    for (let i = 0; i < PROBEN; i++) summe += y[i] + 4 * f(a + (i + 0.5) * h) + y[i + 1];
    return { ok: true, extrema, integral: (summe * h) / 6 };
  }

  function summen(f, a, b, n, extrema) {
    const lo = new Float64Array(n), hi = new Float64Array(n);
    const loX = new Float64Array(n), hiX = new Float64Array(n);
    let U = 0, O = 0, k = 0, xl = a, yl = f(a);
    for (let i = 0; i < n; i++) {
      const xr = i === n - 1 ? b : a + ((b - a) * (i + 1)) / n, yr = f(xr);
      let mi = yl, mx = yl, mix = xl, mxx = xl;
      if (yr < mi) { mi = yr; mix = xr; }
      if (yr > mx) { mx = yr; mxx = xr; }
      while (k < extrema.length && extrema[k].x <= xr) {
        const e = extrema[k++];
        if (e.y < mi) { mi = e.y; mix = e.x; }
        if (e.y > mx) { mx = e.y; mxx = e.x; }
      }
      lo[i] = mi; hi[i] = mx; loX[i] = mix; hiX[i] = mxx;
      U += mi; O += mx;
      xl = xr; yl = yr;
    }
    const dx = (b - a) / n;
    return { n, lo, hi, loX, hiX, U: U * dx, O: O * dx };
  }

  root.Summen = { untersuche, summen };
})(typeof window === 'undefined' ? globalThis : window);
