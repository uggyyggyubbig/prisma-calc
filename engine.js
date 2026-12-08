/*!
 * Prisma Calc — motor de cálculo (sem dependências, sem eval)
 * Funciona no navegador (window.Engine) e no Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /*  Parser de expressões                                               */
  /* ------------------------------------------------------------------ */
  const KNOWN = ['asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'sin', 'cos', 'tan', 'ln', 'log', 'exp', 'abs', 'ans', 'pi', 'e'];

  function tokenize(src) {
    const s = String(src)
      .replace(/\s+/g, '')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/[−–]/g, '-')
      .replace(/,/g, '.');
    const out = [];
    let i = 0;
    while (i < s.length) {
      const rest = s.slice(i);
      let m = /^(?:\d+\.?\d*|\.\d+)(?:E[+-]?\d+)?/.exec(rest);
      if (m) { out.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      const c = s[i];
      if ('+-*/^()%!'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
      if (c === 'π') { out.push({ t: 'const', v: Math.PI }); i++; continue; }
      if (c === '√' || c === '∛') { out.push({ t: 'func', v: c }); i++; continue; }
      const name = KNOWN.find(k => rest.startsWith(k));
      if (name) {
        if (name === 'pi') out.push({ t: 'const', v: Math.PI });
        else if (name === 'e') out.push({ t: 'const', v: Math.E });
        else if (name === 'ans') out.push({ t: 'ans' });
        else out.push({ t: 'func', v: name });
        i += name.length;
        continue;
      }
      throw new Error('Caractere inválido: ' + c);
    }
    return out;
  }

  function factorial(n) {
    if (n < 0 || !Number.isInteger(n)) throw new Error('Fatorial só para inteiros ≥ 0');
    if (n > 170) throw new Error('Número muito grande');
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }

  function evaluate(src, opts) {
    const angle = (opts && opts.angle) || 'deg';
    const ans = (opts && opts.ans) || 0;
    const tokens = tokenize(src);
    if (!tokens.length) throw new Error('Expressão vazia');

    const toRad = x => (angle === 'deg' ? (x * Math.PI) / 180 : x);
    const fromRad = x => (angle === 'deg' ? (x * 180) / Math.PI : x);
    const clean = x => (Math.abs(x) < 1e-14 ? 0 : x);
    const domain = () => { throw new Error('Fora do domínio'); };

    const fn = {
      sin: x => clean(Math.sin(toRad(x))),
      cos: x => clean(Math.cos(toRad(x))),
      tan: x => {
        if (Math.abs(Math.cos(toRad(x))) < 1e-14) throw new Error('Tangente indefinida');
        return clean(Math.tan(toRad(x)));
      },
      asin: x => (x < -1 || x > 1 ? domain() : fromRad(Math.asin(x))),
      acos: x => (x < -1 || x > 1 ? domain() : fromRad(Math.acos(x))),
      atan: x => fromRad(Math.atan(x)),
      sinh: Math.sinh,
      cosh: Math.cosh,
      tanh: Math.tanh,
      ln: x => (x <= 0 ? domain() : Math.log(x)),
      log: x => (x <= 0 ? domain() : Math.log10(x)),
      exp: Math.exp,
      abs: Math.abs,
      '√': x => (x < 0 ? domain() : Math.sqrt(x)),
      '∛': Math.cbrt,
    };

    let p = 0;
    const peek = () => tokens[p];
    const isOp = (t, v) => !!t && t.t === 'op' && t.v === v;

    function expr() {
      let v = term();
      for (;;) {
        const t = peek();
        if (isOp(t, '+') || isOp(t, '-')) {
          p++;
          const start = p;
          let r = term();
          // 200 + 10%  →  200 + (10% de 200)
          if (p - start === 2 && tokens[start].t === 'num' && isOp(tokens[p - 1], '%')) r = v * r;
          v = t.v === '+' ? v + r : v - r;
        } else break;
      }
      return v;
    }

    function term() {
      let v = unary();
      for (;;) {
        const t = peek();
        if (!t) break;
        if (isOp(t, '*') || isOp(t, '/')) {
          p++;
          const r = unary();
          if (t.v === '/') {
            if (r === 0) throw new Error('Divisão por zero');
            v /= r;
          } else v *= r;
        } else if (t.t === 'num' || t.t === 'const' || t.t === 'func' || t.t === 'ans' || isOp(t, '(')) {
          v *= unary(); // multiplicação implícita: 2π, 3(4+1)
        } else break;
      }
      return v;
    }

    function unary() {
      const t = peek();
      if (isOp(t, '-')) { p++; return -unary(); }
      if (isOp(t, '+')) { p++; return unary(); }
      return power();
    }

    function power() {
      const b = postfix();
      if (isOp(peek(), '^')) { p++; return Math.pow(b, unary()); }
      return b;
    }

    function postfix() {
      let v = primary();
      for (;;) {
        const t = peek();
        if (isOp(t, '!')) { p++; v = factorial(v); }
        else if (isOp(t, '%')) { p++; v = v / 100; }
        else break;
      }
      return v;
    }

    function closeParen() {
      if (isOp(peek(), ')')) p++;
      else if (peek()) throw new Error('Parêntese esperado');
    }

    function primary() {
      const t = tokens[p++];
      if (!t) throw new Error('Expressão incompleta');
      if (t.t === 'num' || t.t === 'const') return t.v;
      if (t.t === 'ans') return ans;
      if (isOp(t, '(')) { const v = expr(); closeParen(); return v; }
      if (t.t === 'func') {
        let arg;
        if (isOp(peek(), '(')) { p++; arg = expr(); closeParen(); }
        else arg = power();
        return fn[t.v](arg);
      }
      throw new Error('Expressão inválida');
    }

    const result = expr();
    if (p < tokens.length) throw new Error('Expressão inválida');
    if (!Number.isFinite(result)) throw new Error('Resultado indefinido');
    return result;
  }

  function balance(src) {
    const open = (src.match(/\(/g) || []).length;
    const close = (src.match(/\)/g) || []).length;
    return open > close ? src + ')'.repeat(open - close) : src;
  }

  /** Avalia ignorando operadores soltos no fim e fechando parênteses abertos. */
  function evaluateLoose(src, opts) {
    return evaluate(balance(String(src).replace(/[+\-*/^.−×÷]+$/, '')), opts);
  }

  /* ------------------------------------------------------------------ */
  /*  Formatação                                                         */
  /* ------------------------------------------------------------------ */
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' };
  const toSup = n => String(n).split('').map(c => SUP[c] || c).join('');

  function formatNumber(n, o) {
    o = o || {};
    const sig = o.sig || 10;
    const maxFrac = o.maxFrac === undefined ? 10 : o.maxFrac;
    const hi = o.hi || 1e12;
    const lo = o.lo || 1e-6;
    if (!Number.isFinite(n)) return '—';
    if (n === 0) return '0';
    const a = Math.abs(n);
    if (a >= hi || a < lo) {
      const parts = n.toExponential(sig - 1).split('e');
      const mant = parts[0].replace(/\.?0+$/, '').replace('.', ',');
      return mant + ' × 10' + toSup(parseInt(parts[1], 10));
    }
    return parseFloat(n.toPrecision(sig)).toLocaleString('pt-BR', { maximumFractionDigits: maxFrac });
  }

  function formatResult(n) {
    if (!Number.isFinite(n)) return 'Erro';
    return formatNumber(n, { sig: 12, maxFrac: 12, hi: 1e15, lo: 1e-9 });
  }

  /** Representação "crua" (ASCII) de um número, segura para voltar a uma expressão. */
  function rawResult(n) {
    return String(parseFloat(n.toPrecision(12))).replace('e', 'E');
  }

  /* ------------------------------------------------------------------ */
  /*  Conversor de unidades                                              */
  /* ------------------------------------------------------------------ */
  const lin = (name, f) => ({ name, to: v => v * f, from: b => b / f });

  const CATEGORIES = {
    length: {
      label: 'Comprimento', def: ['km', 'mi'],
      units: {
        m: lin('Metro (m)', 1), km: lin('Quilômetro (km)', 1000), cm: lin('Centímetro (cm)', 0.01),
        mm: lin('Milímetro (mm)', 0.001), um: lin('Micrômetro (µm)', 1e-6), mi: lin('Milha (mi)', 1609.344),
        yd: lin('Jarda (yd)', 0.9144), ft: lin('Pé (ft)', 0.3048), in: lin('Polegada (in)', 0.0254),
        nmi: lin('Milha náutica (nmi)', 1852),
      },
    },
    mass: {
      label: 'Massa', def: ['kg', 'lb'],
      units: {
        kg: lin('Quilograma (kg)', 1), g: lin('Grama (g)', 0.001), mg: lin('Miligrama (mg)', 1e-6),
        t: lin('Tonelada (t)', 1000), lb: lin('Libra (lb)', 0.45359237), oz: lin('Onça (oz)', 0.028349523125),
        st: lin('Stone (st)', 6.35029318),
      },
    },
    temp: {
      label: 'Temperatura', def: ['c', 'f'],
      units: {
        c: { name: 'Celsius (°C)', to: v => v + 273.15, from: b => b - 273.15 },
        f: { name: 'Fahrenheit (°F)', to: v => ((v - 32) * 5) / 9 + 273.15, from: b => ((b - 273.15) * 9) / 5 + 32 },
        k: { name: 'Kelvin (K)', to: v => v, from: b => b },
      },
    },
    volume: {
      label: 'Volume', def: ['l', 'gal'],
      units: {
        l: lin('Litro (L)', 1), ml: lin('Mililitro (mL)', 0.001), m3: lin('Metro cúbico (m³)', 1000),
        gal: lin('Galão US (gal)', 3.785411784), qt: lin('Quarto US (qt)', 0.946352946),
        cup: lin('Xícara US (cup)', 0.2365882365), floz: lin('Onça fluida US (fl oz)', 0.0295735295625),
        tbsp: lin('Colher de sopa US', 0.01478676478125), tsp: lin('Colher de chá US', 0.00492892159375),
      },
    },
    area: {
      label: 'Área', def: ['m2', 'ft2'],
      units: {
        m2: lin('Metro quadrado (m²)', 1), km2: lin('Quilômetro quadrado (km²)', 1e6), ha: lin('Hectare (ha)', 1e4),
        cm2: lin('Centímetro quadrado (cm²)', 1e-4), ft2: lin('Pé quadrado (ft²)', 0.09290304),
        in2: lin('Polegada quadrada (in²)', 0.00064516), ac: lin('Acre (ac)', 4046.8564224),
        mi2: lin('Milha quadrada (mi²)', 2589988.110336),
      },
    },
    speed: {
      label: 'Velocidade', def: ['kmh', 'mph'],
      units: {
        ms: lin('Metro/segundo (m/s)', 1), kmh: lin('Quilômetro/hora (km/h)', 1 / 3.6), mph: lin('Milha/hora (mph)', 0.44704),
        kn: lin('Nó (kn)', 1852 / 3600), fts: lin('Pé/segundo (ft/s)', 0.3048),
      },
    },
    time: {
      label: 'Tempo', def: ['h', 'min'],
      units: {
        s: lin('Segundo (s)', 1), ms: lin('Milissegundo (ms)', 0.001), min: lin('Minuto (min)', 60),
        h: lin('Hora (h)', 3600), d: lin('Dia (d)', 86400), wk: lin('Semana', 604800),
        mo: lin('Mês (média)', 2629746), yr: lin('Ano (média)', 31556952),
      },
    },
    data: {
      label: 'Dados', def: ['gb', 'mb'],
      units: {
        bit: lin('Bit', 0.125), b: lin('Byte (B)', 1), kb: lin('Kilobyte (KB)', 1024),
        mb: lin('Megabyte (MB)', 1048576), gb: lin('Gigabyte (GB)', 1073741824),
        tb: lin('Terabyte (TB)', 1099511627776), pb: lin('Petabyte (PB)', 1125899906842624),
      },
    },
  };

  function convert(cat, from, to, value) {
    const u = CATEGORIES[cat].units;
    return u[to].from(u[from].to(value));
  }

  /* ------------------------------------------------------------------ */
  /*  Finanças e utilidades                                              */
  /* ------------------------------------------------------------------ */
  /** Parcela fixa (Tabela Price). rate em % por período. */
  function pmt(principal, rate, n) {
    if (!(n > 0)) return NaN;
    const i = rate / 100;
    if (i === 0) return principal / n;
    return (principal * i) / (1 - Math.pow(1 + i, -n));
  }

  /** Montante com aportes periódicos no fim de cada período. */
  function futureValue(principal, contribution, rate, n) {
    const i = rate / 100;
    if (i === 0) return principal + contribution * n;
    const g = Math.pow(1 + i, n);
    return principal * g + (contribution * (g - 1)) / i;
  }

  function stats(arr) {
    const n = arr.length;
    const sum = arr.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const s = [...arr].sort((a, b) => a - b);
    const median = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
    const sq = arr.reduce((a, b) => a + (b - mean) * (b - mean), 0);
    return {
      n, sum, mean, median, min: s[0], max: s[n - 1], range: s[n - 1] - s[0],
      std: Math.sqrt(sq / n), stdSample: n > 1 ? Math.sqrt(sq / (n - 1)) : NaN,
    };
  }

  function parseList(text) {
    const parts = String(text).split(/[\s;]+/).flatMap(t => ((t.match(/,/g) || []).length > 1 ? t.split(',') : [t.replace(',', '.')]));
    const nums = parts.filter(x => x !== '').map(Number);
    return { nums: nums.filter(Number.isFinite), invalid: nums.some(x => !Number.isFinite(x)) };
  }

  function dateDiff(a, b) {
    let d1 = new Date(a + 'T00:00:00Z');
    let d2 = new Date(b + 'T00:00:00Z');
    if (isNaN(d1) || isNaN(d2)) return null;
    if (d2 < d1) [d1, d2] = [d2, d1];
    const days = Math.round((d2 - d1) / 864e5);
    let y = d2.getUTCFullYear() - d1.getUTCFullYear();
    let m = d2.getUTCMonth() - d1.getUTCMonth();
    let d = d2.getUTCDate() - d1.getUTCDate();
    if (d < 0) { m--; d += new Date(Date.UTC(d2.getUTCFullYear(), d2.getUTCMonth(), 0)).getUTCDate(); }
    if (m < 0) { y--; m += 12; }
    let work = 0;
    for (let i = 0; i < days; i++) {
      const wd = new Date(d1.getTime() + i * 864e5).getUTCDay();
      if (wd !== 0 && wd !== 6) work++;
    }
    return { days, weeks: Math.floor(days / 7), y, m, d, work };
  }

  function bmiClass(b) {
    if (b < 18.5) return 'Abaixo do peso';
    if (b < 25) return 'Peso normal';
    if (b < 30) return 'Sobrepeso';
    if (b < 35) return 'Obesidade grau I';
    if (b < 40) return 'Obesidade grau II';
    return 'Obesidade grau III';
  }

  /* ------------------------------------------------------------------ */
  /*  Modo programador (BigInt)                                          */
  /* ------------------------------------------------------------------ */
  const maskFor = bits => (1n << BigInt(bits)) - 1n;

  function parseBig(str, base) {
    let s = String(str).replace(/[\s_]/g, '');
    if (!s) return null;
    let neg = false;
    if (s[0] === '-' && base === 10) { neg = true; s = s.slice(1); }
    const re = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^\d+$/, 16: /^[0-9a-f]+$/i }[base];
    if (!re.test(s)) return undefined;
    const v = base === 10 ? BigInt(s) : BigInt((base === 16 ? '0x' : base === 8 ? '0o' : '0b') + s);
    return neg ? -v : v;
  }

  function parseOperand(str) {
    let s = String(str).trim().replace(/[\s_]/g, '');
    if (!s) return null;
    let neg = false;
    if (s[0] === '-') { neg = true; s = s.slice(1); }
    let v;
    if (/^0x[0-9a-f]+$/i.test(s) || /^0b[01]+$/i.test(s) || /^0o[0-7]+$/i.test(s) || /^\d+$/.test(s)) v = BigInt(s);
    else return undefined;
    return neg ? -v : v;
  }

  const toSigned = (v, bits) => (v >= 1n << BigInt(bits - 1) ? v - (1n << BigInt(bits)) : v);

  function applyOp(op, a, b, bits) {
    const m = maskFor(bits);
    if ((op === 'shl' || op === 'shr') && (b < 0n || b > 1024n)) throw new Error('Deslocamento inválido');
    switch (op) {
      case 'and': return a & b & m;
      case 'or': return (a | b) & m;
      case 'xor': return (a ^ b) & m;
      case 'not': return ~a & m;
      case 'shl': return (a << b) & m;
      case 'shr': return a >> b;
      case 'add': return (a + b) & m;
      case 'sub': return (a - b) & m;
      case 'mul': return (a * b) & m;
      case 'div': if (b === 0n) throw new Error('Divisão por zero'); return (a / b) & m;
      case 'mod': if (b === 0n) throw new Error('Divisão por zero'); return (a % b) & m;
      default: throw new Error('Operação desconhecida');
    }
  }

  return {
    tokenize, evaluate, evaluateLoose, balance, formatNumber, formatResult, rawResult,
    CATEGORIES, convert, pmt, futureValue, stats, parseList, dateDiff, bmiClass,
    maskFor, parseBig, parseOperand, toSigned, applyOp,
  };
});
