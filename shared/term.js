/* Funktionsterme lesen, auswerten und als MathML setzen.
   Term.parse("1/4x^3 - x²") -> { f, mathml, trig }  (wirft Error mit deutscher Meldung) */
(function (root) {
  'use strict';

  const FUNKTIONEN = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log, lg: Math.log10,
    exp: Math.exp, sqrt: Math.sqrt, abs: Math.abs,
  };
  const ALIAS = { log: 'lg', wurzel: 'sqrt', '√': 'sqrt', 'π': 'pi' };
  const WORT = /^(wurzel|sqrt|abs|exp|sin|cos|tan|log|ln|lg|pi|e|x|√|π)/;

  function zerlege(text) {
    const s = text.toLowerCase().replace(/[−–]/g, '-').replace(/[·⋅×]/g, '*').replace(/[:÷]/g, '/');
    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const rest = s.slice(i);
      let m;
      if ((m = /^\s+/.exec(rest))) { i += m[0].length; continue; }
      if ((m = /^(\d+([.,]\d*)?|[.,]\d+)/.exec(rest))) {
        tokens.push({ t: 'num', v: parseFloat(m[0].replace(',', '.')) });
      } else if ((m = /^[²³]/.exec(rest))) {
        tokens.push({ t: '^' }, { t: 'num', v: m[0] === '²' ? 2 : 3 });
      } else if ((m = WORT.exec(rest))) {
        const w = ALIAS[m[0]] || m[0];
        if (w === 'x') tokens.push({ t: 'x' });
        else if (w === 'pi' || w === 'e') tokens.push({ t: 'const', v: w });
        else tokens.push({ t: 'fn', v: w });
      } else if ((m = /^[-+*/^()|]/.exec(rest))) {
        tokens.push({ t: m[0] });
      } else {
        throw new Error(`„${text[i]}“ kann hier nicht verwendet werden.`);
      }
      i += m[0].length;
    }
    return tokens;
  }

  function baum(text) {
    const tk = zerlege(text);
    let p = 0, striche = 0;
    const typ = () => (p < tk.length ? tk[p].t : 'ende');
    const unvollstaendig = () => new Error('Der Term ist noch nicht vollständig.');

    function summe() {
      let l = produkt();
      while (typ() === '+' || typ() === '-') {
        const op = tk[p++].t;
        l = { k: op, l, r: produkt() };
      }
      return l;
    }
    function implizit() {
      const t = typ();
      return t === 'x' || t === 'const' || t === 'fn' || t === '(' || (t === '|' && striche === 0);
    }
    function produkt() {
      let l = vorzeichen();
      for (;;) {
        if (typ() === '*' || typ() === '/') {
          const op = tk[p++].t;
          l = { k: op, l, r: vorzeichen() };
        } else if (implizit()) {
          l = { k: '*', still: true, l, r: potenz() };
        } else return l;
      }
    }
    function vorzeichen() {
      if (typ() === '-') { p++; return { k: 'neg', l: vorzeichen() }; }
      if (typ() === '+') { p++; return vorzeichen(); }
      return potenz();
    }
    function potenz() {
      const l = atom();
      if (typ() === '^') { p++; return { k: '^', l, r: vorzeichen() }; }
      return l;
    }
    function atom() {
      const t = tk[p++];
      if (!t) throw unvollstaendig();
      if (t.t === 'num') return { k: 'num', v: t.v };
      if (t.t === 'x') return { k: 'x' };
      if (t.t === 'const') return { k: 'const', v: t.v };
      if (t.t === '(') {
        const merke = striche; striche = 0;
        const e = summe();
        striche = merke;
        if (typ() === ')') p++;
        else if (typ() !== 'ende') throw new Error('Eine Klammer ist nicht geschlossen.');
        return e;
      }
      if (t.t === '|') {
        striche++;
        const e = summe();
        striche--;
        if (typ() === '|') p++;
        else if (typ() !== 'ende') throw new Error('Ein Betragsstrich fehlt.');
        return { k: 'fn', v: 'abs', l: e };
      }
      if (t.t === 'fn') {
        let arg;
        if (typ() === '(' || t.v === 'sqrt') arg = atom();
        else {
          arg = potenz();
          while (typ() === 'x' || typ() === 'const') arg = { k: '*', still: true, l: arg, r: potenz() };
        }
        return { k: 'fn', v: t.v, l: arg };
      }
      if (t.t === ')') throw new Error('Vor der schließenden Klammer fehlt etwas.');
      throw new Error('Hier fehlt eine Zahl oder x.');
    }

    if (!tk.length) throw new Error('Gib einen Term mit x ein, zum Beispiel x².');
    const b = summe();
    if (typ() === ')') throw new Error('Es gibt eine schließende Klammer zu viel.');
    if (typ() !== 'ende') throw new Error('Zwischen zwei Teilen fehlt ein Rechenzeichen.');
    return b;
  }

  function funktion(b) {
    switch (b.k) {
      case 'num': { const v = b.v; return () => v; }
      case 'x': return (x) => x;
      case 'const': { const v = b.v === 'pi' ? Math.PI : Math.E; return () => v; }
      case 'neg': { const l = funktion(b.l); return (x) => -l(x); }
      case 'fn': { const g = FUNKTIONEN[b.v], l = funktion(b.l); return (x) => g(l(x)); }
    }
    const l = funktion(b.l), r = funktion(b.r);
    switch (b.k) {
      case '+': return (x) => l(x) + r(x);
      case '-': return (x) => l(x) - r(x);
      case '*': return (x) => l(x) * r(x);
      case '/': return (x) => l(x) / r(x);
      default: return (x) => Math.pow(l(x), r(x));
    }
  }

  const RANG = { '+': 1, '-': 1, neg: 1, '*': 2, '/': 2.5, '^': 3, fn: 3.5, num: 4, x: 4, const: 4 };
  function satz(b, min) {
    const s = roh(b);
    return RANG[b.k] < min ? `<mrow><mo>(</mo>${s}<mo>)</mo></mrow>` : s;
  }
  function roh(b) {
    switch (b.k) {
      case 'num': return `<mn>${String(b.v).replace('.', ',')}</mn>`;
      case 'x': return '<mi>x</mi>';
      case 'const': return b.v === 'pi' ? '<mi>π</mi>' : '<mi mathvariant="normal">e</mi>';
      case 'neg': return `<mrow><mo form="prefix">−</mo>${satz(b.l, 2)}</mrow>`;
      case '+': return `<mrow>${satz(b.l, 1)}<mo>+</mo>${satz(b.r, 1.5)}</mrow>`;
      case '-': return `<mrow>${satz(b.l, 1)}<mo>−</mo>${satz(b.r, 1.5)}</mrow>`;
      case '*': return `<mrow>${satz(b.l, 2)}${b.still ? '' : '<mo>⋅</mo>'}${satz(b.r, 2)}</mrow>`;
      case '/': return `<mfrac><mrow>${roh(b.l)}</mrow><mrow>${roh(b.r)}</mrow></mfrac>`;
      case '^': return `<msup><mrow>${satz(b.l, 4)}</mrow><mrow>${roh(b.r)}</mrow></msup>`;
      case 'fn':
        if (b.v === 'sqrt') return `<msqrt>${roh(b.l)}</msqrt>`;
        if (b.v === 'abs') return `<mrow><mo stretchy="false">|</mo>${roh(b.l)}<mo stretchy="false">|</mo></mrow>`;
        return `<mrow><mi>${b.v}</mi><mo>(</mo>${roh(b.l)}<mo>)</mo></mrow>`;
    }
  }

  function hatTrig(b) {
    return !!b && ((b.k === 'fn' && /^(sin|cos|tan)$/.test(b.v)) || hatTrig(b.l) || hatTrig(b.r));
  }

  root.Term = {
    parse(text) {
      const b = baum(text);
      return { f: funktion(b), mathml: roh(b), trig: hatTrig(b) };
    },
  };
})(typeof window === 'undefined' ? globalThis : window);
