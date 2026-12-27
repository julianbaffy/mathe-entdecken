/* Ableitung an einer Stelle, numerisch aus den Funktionswerten.
   Ableitung.an(f, x) -> { m }              f ist dort differenzierbar mit der Steigung m
                      -> { grund: 'undefiniert' | 'rand' | 'sprung' | 'knick' | 'senkrecht' } */
(function (root) {
  'use strict';
  const H = 1e-4;
  // Einseitige Steigung mit drei Punkten; s = 1 rechts, s = -1 links
  const seite = (f, x, s, h) => (s * (-3 * f(x) + 4 * f(x + s * h) - f(x + 2 * s * h))) / (2 * h);

  function an(f, x) {
    const y = f(x);
    if (!Number.isFinite(y)) return { grund: 'undefiniert' };
    const st = [];
    for (const s of [-1, 1]) {
      const a = seite(f, x, s, H), b = seite(f, x, s, H / 16);
      if (!Number.isFinite(a) || !Number.isFinite(b)) return { grund: 'rand' };
      // Wird die Steigung beim Verkleinern von h immer größer, gibt es keinen Grenzwert.
      if (Math.abs(b) > 3 * Math.abs(a) + 1) return { grund: Math.abs(f(x + s * H * 1e-3) - y) > 0.01 * (1 + Math.abs(y)) ? 'sprung' : 'senkrecht' };
      st.push(b);
    }
    const gross = 1 + Math.abs(st[0]) + Math.abs(st[1]);
    if (Math.abs(st[0] - st[1]) > 1e-3 * gross) return { grund: 'knick' };
    const h = 1e-3, d = (8 * (f(x + h) - f(x - h)) - (f(x + 2 * h) - f(x - 2 * h))) / (12 * h);
    const k = H / 4, um = (k) => (f(x + k) - f(x - k)) / (2 * k), mitte = 2 * um(k / 2) - um(k);
    // Liegt ganz in der Nähe ein Knick oder eine Polstelle, gilt die Rechnung mit dem kleineren Abstand.
    return { m: Math.abs(d - mitte) < 1e-5 * gross ? d : mitte };
  }
  root.Ableitung = { an };
})(typeof window === 'undefined' ? globalThis : window);
