/* Liest ganzrationale Funktionen und Sinus-/Kosinusfunktionen.
   Funktion.lies("x³ − 3x") -> { f, trig, periode, mathml(u) }  (wirft Error mit deutscher Meldung)
   mathml(u) setzt für x den Ausdruck u = { xml, rang } ein; ohne u bleibt x stehen. */
(function (root) {
  'use strict';
  const GRAD_MAX = 12;
  const HOCH = { '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6 };

  function zerlege(text) {
    const s = text.toLowerCase().replace(/[−–]/g, '-').replace(/[·⋅×]/g, '*').replace(/[:÷]/g, '/');
    const tk = [];
    let i = 0;
    while (i < s.length) {
      const rest = s.slice(i);
      let m;
      if ((m = /^\s+/.exec(rest))) { /* überspringen */ }
      else if ((m = /^(\d+([.,]\d*)?|[.,]\d+)/.exec(rest))) tk.push({ t: 'num', v: parseFloat(m[0].replace(',', '.')) });
      else if ((m = /^[²³⁴⁵⁶]/.exec(rest))) tk.push({ t: '^' }, { t: 'num', v: HOCH[m[0]] });
      else if ((m = /^(sin|cos)/.exec(rest))) tk.push({ t: 'fn', v: m[0] });
      else if ((m = /^(pi|π)/.exec(rest))) tk.push({ t: 'pi' });
      else if ((m = /^x/.exec(rest))) tk.push({ t: 'x' });
      else if ((m = /^[-+*/^()]/.exec(rest))) tk.push({ t: m[0] });
      else throw new Error(`„${(/^[a-zäöü]+/.exec(rest) || [text[i]])[0]}“ geht hier nicht. Möglich sind ganzrationale Funktionen, sin und cos.`);
      i += m[0].length;
    }
    return tk;
  }

  function baum(text) {
    const tk = zerlege(text);
    let p = 0;
    const typ = () => (p < tk.length ? tk[p].t : 'ende');
    const beginnt = () => ['x', 'pi', 'fn', '('].includes(typ());
    function summe() {
      let l = produkt();
      while (typ() === '+' || typ() === '-') { const k = tk[p++].t; l = { k, l, r: produkt() }; }
      return l;
    }
    function produkt() {
      let l = vorzeichen();
      for (;;) {
        if (typ() === '*') { p++; l = { k: '*', l, r: vorzeichen() }; }
        else if (typ() === '/') {
          p++;
          const r = vorzeichen();
          if (!konstant(r)) throw new Error('Durch x wird hier nicht geteilt. Möglich sind ganzrationale Funktionen, sin und cos.');
          if (!wert(r)(0)) throw new Error('Durch 0 kann man nicht teilen.');
          l = { k: '/', l, r };
        } else if (beginnt()) l = { k: '*', still: true, l, r: potenz() };
        else return l;
      }
    }
    function vorzeichen() {
      if (typ() === '-') { p++; return { k: 'neg', l: vorzeichen() }; }
      if (typ() === '+') { p++; return vorzeichen(); }
      return potenz();
    }
    function potenz() {
      const l = atom();
      if (typ() !== '^') return l;
      p++;
      const r = vorzeichen(), n = konstant(r) ? wert(r)(0) : NaN;
      if (!Number.isInteger(n) || n < 0) throw new Error('Als Hochzahl gehen hier nur 0, 1, 2, 3, …');
      if (n > GRAD_MAX) throw new Error(`Die Hochzahl darf höchstens ${GRAD_MAX} sein.`);
      return { k: '^', l, r, n };
    }
    function atom() {
      const t = tk[p++];
      if (!t) throw new Error('Der Term ist noch nicht vollständig.');
      if (t.t === 'num') return { k: 'num', v: t.v };
      if (t.t === 'x' || t.t === 'pi') return { k: t.t };
      if (t.t === '(') {
        const e = summe();
        if (typ() === ')') p++;
        else if (typ() !== 'ende') throw new Error('Eine Klammer ist nicht geschlossen.');
        return e;
      }
      if (t.t === 'fn') {
        if (typ() === '(') return { k: t.v, l: atom() };
        let arg = potenz();
        while (typ() === 'x' || typ() === 'pi') arg = { k: '*', still: true, l: arg, r: potenz() };
        return { k: t.v, l: arg };
      }
      if (t.t === ')') throw new Error('Vor der schließenden Klammer fehlt etwas.');
      throw new Error('Hier fehlt eine Zahl oder x.');
    }
    if (!tk.length) throw new Error('Gib einen Term mit x ein, zum Beispiel x² oder sin(x).');
    const b = summe();
    if (typ() === ')') throw new Error('Es gibt eine schließende Klammer zu viel.');
    if (typ() !== 'ende') throw new Error('Zwischen zwei Teilen fehlt ein Rechenzeichen.');
    return b;
  }

  const konstant = (b) => !b || (b.k !== 'x' && konstant(b.l) && konstant(b.r));
  const hatTrig = (b) => !!b && (b.k === 'sin' || b.k === 'cos' || hatTrig(b.l) || hatTrig(b.r));

  function wert(b) {
    const l = b.l && wert(b.l), r = b.r && wert(b.r);
    switch (b.k) {
      case 'num': { const v = b.v; return () => v; }
      case 'pi': return () => Math.PI;
      case 'x': return (x) => x;
      case 'neg': return (x) => -l(x);
      case 'sin': return (x) => Math.sin(l(x));
      case 'cos': return (x) => Math.cos(l(x));
      case '+': return (x) => l(x) + r(x);
      case '-': return (x) => l(x) - r(x);
      case '*': return (x) => l(x) * r(x);
      case '/': return (x) => l(x) / r(x);
      default: { const n = b.n; return (x) => l(x) ** n; }
    }
  }

  function grad(b) {
    if (konstant(b)) return 0;
    switch (b.k) {
      case 'x': return 1;
      case 'neg': case '/': return grad(b.l);
      case '+': case '-': return Math.max(grad(b.l), grad(b.r));
      case '*': return grad(b.l) + grad(b.r);
      case '^': return grad(b.l) * b.n;
      default: return NaN;
    }
  }
  /* Periode von Termen wie 2·sin(3x) + 1; 0 für konstante Teile, null wenn keine einfache Periode vorliegt */
  function periode(b) {
    if (konstant(b)) return 0;
    switch (b.k) {
      case 'sin': case 'cos': {
        if (grad(b.l) !== 1) return null;
        const f = wert(b.l), k = Math.abs(f(1) - f(0));
        return k > 1e-9 ? (2 * Math.PI) / k : null;
      }
      case 'neg': case '/': return periode(b.l);
      case '*': return konstant(b.l) ? periode(b.r) : konstant(b.r) ? periode(b.l) : null;
      case '+': case '-': {
        const l = periode(b.l), r = periode(b.r);
        if (l === null || r === null) return null;
        return !l || !r || Math.abs(l - r) < 1e-9 ? l || r : null;
      }
      default: return null;
    }
  }

  const RANG = { '+': 1, '-': 1, neg: 1, '*': 2, '/': 2.5, '^': 3, sin: 3.5, cos: 3.5, num: 4, pi: 4 };
  const klammer = (s) => `<mrow><mo stretchy="false">(</mo>${s}<mo stretchy="false">)</mo></mrow>`;
  const rang = (b, u) => (b.k === 'x' ? u.rang : RANG[b.k]);
  const satz = (b, min, u) => (rang(b, u) < min ? klammer(roh(b, u)) : roh(b, u));
  function roh(b, u) {
    switch (b.k) {
      case 'num': return `<mn>${String(b.v).replace('.', ',')}</mn>`;
      case 'pi': return '<mi>π</mi>';
      case 'x': return u.xml;
      case 'neg': return `<mrow><mo form="prefix">−</mo>${satz(b.l, 2, u)}</mrow>`;
      case '+': return `<mrow>${satz(b.l, 1, u)}<mo>+</mo>${satz(b.r, 1.5, u)}</mrow>`;
      case '-': return `<mrow>${satz(b.l, 1, u)}<mo>−</mo>${satz(b.r, 1.5, u)}</mrow>`;
      // Ohne Malpunkt darf rechts keine Zahl folgen, sonst würde aus 2 · 0,5x ein „20,5x“.
      case '*': return `<mrow>${satz(b.l, 2, u)}${b.still ? '' : '<mo>⋅</mo>'}${satz(b.r, b.still ? 2.6 : 2, u)}</mrow>`;
      case '/': return `<mfrac><mrow>${roh(b.l, u)}</mrow><mrow>${roh(b.r, u)}</mrow></mfrac>`;
      case '^': return `<msup>${satz(b.l, 4, u)}<mrow>${roh(b.r, u)}</mrow></msup>`;
      default: return `<mrow><mi>${b.k}</mi>${klammer(roh(b.l, u))}</mrow>`;
    }
  }

  const NUR_X = { xml: '<mi>x</mi>', rang: 4 };
  root.Funktion = {
    lies(text) {
      const b = baum(text);
      return {
        f: wert(b), trig: hatTrig(b), periode: periode(b) || null,
        mathml: (u = NUR_X) => roh(b, u), rang: (u = NUR_X) => rang(b, u),
      };
    },
  };
})(typeof window === 'undefined' ? globalThis : window);
