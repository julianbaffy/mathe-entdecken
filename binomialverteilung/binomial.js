/* Rechenkern der Binomialverteilung, ohne Bezug zur Oberfläche. */
(function (root) {
  'use strict';

  /* Alle Wahrscheinlichkeiten P(X = 0), …, P(X = n).
     Statt Fakultäten wird vom größten Wert aus nach beiden Seiten mit dem Quotienten
     P(X = k+1) / P(X = k) = (n−k)/(k+1) · p/(1−p) gerechnet und am Ende auf Summe 1 gebracht.
     So gibt es auch bei großem n weder Überlauf noch Auslöschung. */
  function verteilung(n, p) {
    if (!Number.isInteger(n) || n < 0) throw new RangeError('n muss eine natürliche Zahl sein.');
    if (!(p >= 0 && p <= 1)) throw new RangeError('p muss zwischen 0 und 1 liegen.');
    const w = new Float64Array(n + 1);
    if (p === 0) { w[0] = 1; return w; }
    if (p === 1) { w[n] = 1; return w; }
    const gipfel = Math.min(n, Math.floor((n + 1) * p)), c = p / (1 - p);
    w[gipfel] = 1;
    let summe = 1;
    for (let k = gipfel; k < n; k++) summe += w[k + 1] = (w[k] * (n - k) * c) / (k + 1);
    for (let k = gipfel; k > 0; k--) summe += w[k - 1] = (w[k] * k) / ((n - k + 1) * c);
    for (let k = 0; k <= n; k++) w[k] /= summe;
    return w;
  }

  /* P(a ≤ X ≤ b) */
  function intervall(w, a, b) {
    let s = 0;
    const l = Math.max(0, a), r = Math.min(w.length - 1, b);
    if (l === 0 && r === w.length - 1) return 1;
    for (let k = l; k <= r; k++) s += w[k];
    return Math.min(1, s);
  }

  const erwartung = (n, p) => n * p;
  const streuung = (n, p) => Math.sqrt(n * p * (1 - p));

  root.Binomial = { verteilung, intervall, erwartung, streuung };
})(typeof window === 'undefined' ? globalThis : window);
