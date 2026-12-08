/* Prisma Calc — interface */
(function () {
  'use strict';

  const E = window.Engine;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ------------------------------------------------------------------ */
  /*  Utilidades                                                         */
  /* ------------------------------------------------------------------ */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('prisma.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('prisma.' + k, JSON.stringify(v)); } catch (e) { /* ignora */ } },
  };

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  }

  async function copyText(txt) {
    try { await navigator.clipboard.writeText(txt); toast('Copiado: ' + txt); }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Copiado: ' + txt); } catch (err) { toast('Não foi possível copiar'); }
      ta.remove();
    }
  }

  const parseNum = s => {
    const t = String(s).trim().replace(',', '.');
    return t === '' ? NaN : Number(t);
  };
  const plainNum = n => String(parseFloat(n.toPrecision(10))).replace('.', ',');
  const rawToCopy = raw => String(raw).replace('E', 'e').replace('.', ',');

  /* ------------------------------------------------------------------ */
  /*  Tema, cor e abas                                                   */
  /* ------------------------------------------------------------------ */
  const root = document.documentElement;
  $('#themeBtn').addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    store.set('theme', next);
    $('meta[name="theme-color"]').content = next === 'light' ? '#eef0fa' : '#090a13';
  });
  $$('.accents button').forEach(b => b.addEventListener('click', () => {
    root.dataset.accent = b.dataset.accent;
    store.set('accent', b.dataset.accent);
  }));

  let currentView = 'calc';
  function showView(v) {
    currentView = v;
    $$('.view').forEach(el => el.classList.toggle('active', el.id === 'view-' + v));
    $$('.tab').forEach(b => {
      const on = b.dataset.view === v;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on);
    });
    store.set('view', v);
  }
  $$('.tab').forEach(b => b.addEventListener('click', () => showView(b.dataset.view)));

  /* ------------------------------------------------------------------ */
  /*  Calculadora                                                        */
  /* ------------------------------------------------------------------ */
  const calc = {
    expr: '', done: false, doneExpr: '', ans: 0, error: null, lastPreview: '0',
    angle: store.get('angle', 'deg'),
    memory: store.get('mem', 0),
    history: store.get('history', []),
  };
  const OPS = ['+', '-', '*', '/', '^'];
  const opts = () => ({ angle: calc.angle, ans: calc.ans });

  const d = n => ({ l: n, t: n });
  const KEYS = [
    { l: 'AC', a: 'clear', c: 'fn', k: 'Escape' },
    { l: '⌫', a: 'back', c: 'fn', k: 'Backspace' },
    { l: '(', t: '(', c: 'fn' }, { l: ')', t: ')', c: 'fn' }, { l: '÷', t: '/', c: 'op' },
    { l: '%', t: '%', c: 'fn' }, d('7'), d('8'), d('9'), { l: '×', t: '*', c: 'op' },
    { l: 'x²', t: '^2', c: 'fn' }, d('4'), d('5'), d('6'), { l: '−', t: '-', c: 'op' },
    { l: '√', t: '√(', c: 'fn' }, d('1'), d('2'), d('3'), { l: '+', t: '+', c: 'op' },
    { l: 'Ans', t: 'ans', c: 'fn' }, d('0'), d('.'), { l: '=', a: 'equals', c: 'eq', k: 'Enter', span: 2 },
  ];
  const SCI = [
    { l: 'sin', t: 'sin(' }, { l: 'cos', t: 'cos(' }, { l: 'tan', t: 'tan(' }, { l: 'π', t: 'π', hot: 1 }, { l: 'e', t: 'e', hot: 1 },
    { l: 'sin⁻¹', t: 'asin(' }, { l: 'cos⁻¹', t: 'acos(' }, { l: 'tan⁻¹', t: 'atan(' }, { l: 'xʸ', t: '^' }, { l: 'x!', t: '!' },
    { l: 'ln', t: 'ln(' }, { l: 'log', t: 'log(' }, { l: 'eˣ', t: 'exp(' }, { l: '10ˣ', t: '10^' }, { l: '1/x', t: '1/(' },
    { l: '∛', t: '∛(' }, { l: '|x|', t: 'abs(' }, { l: 'sinh', t: 'sinh(' }, { l: 'cosh', t: 'cosh(' }, { l: 'tanh', t: 'tanh(' },
  ];

  function displayExpr(s) {
    return s.replace(/ans/g, 'Ans').replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−').replace(/\./g, ',');
  }

  function renderCalc() {
    const exprEl = $('#expr');
    const resEl = $('#result');
    exprEl.textContent = calc.error ? calc.error : calc.done ? displayExpr(calc.doneExpr) + ' =' : displayExpr(calc.expr);
    exprEl.scrollLeft = exprEl.scrollWidth;

    let text = '0';
    if (calc.error) text = 'Erro';
    else if (calc.done) text = E.formatResult(calc.ans);
    else if (calc.expr) {
      try { text = E.formatResult(E.evaluateLoose(calc.expr, opts())); calc.lastPreview = text; }
      catch (e) { text = calc.lastPreview; }
    }
    resEl.textContent = text;
    resEl.classList.toggle('error', !!calc.error);
    const len = text.length;
    resEl.style.fontSize = calc.error ? '' : len > 20 ? '24px' : len > 16 ? '30px' : len > 12 ? '38px' : '';

    $('#angleBadge').textContent = calc.angle.toUpperCase();
    $('#memBadge').hidden = calc.memory === 0;
    $$('#angleSeg button').forEach(b => b.classList.toggle('on', b.dataset.angle === calc.angle));
  }

  function press(tok) {
    calc.error = null;
    if (calc.done) {
      calc.done = false;
      if (!/^[+\-*/^%!)]/.test(tok)) { calc.expr = ''; calc.lastPreview = '0'; }
    }
    let s = calc.expr;
    const last = s.slice(-1);
    if (s.length > 120) return renderCalc();

    if (OPS.includes(tok)) {
      if (!s) { if (tok === '-') calc.expr = '-'; }
      else if (last === '(') { if (tok === '-') calc.expr += '-'; }
      else if (tok === '-' && '*/^'.includes(last)) calc.expr += '-';
      else calc.expr = s.replace(/[+\-*/^]+$/, '') + tok;
    } else if (tok === '%' || tok === '!') {
      if (/[\d)πes]$/.test(s)) calc.expr += tok;
    } else if (tok === '^2') {
      if (/[\d)πes]$/.test(s)) calc.expr += '^2';
    } else if (tok === ')') {
      const open = (s.match(/\(/g) || []).length, close = (s.match(/\)/g) || []).length;
      if (open > close && !/[(+\-*/^]$/.test(s)) calc.expr += ')';
    } else if (tok === '.') {
      const run = /[\d.]*$/.exec(s)[0];
      if (!run.includes('.')) calc.expr += run === '' ? '0.' : '.';
    } else if (/^\d$/.test(tok)) {
      const run = /[\d.]*$/.exec(s)[0];
      calc.expr = run === '0' ? s.slice(0, -1) + tok : s + tok;
    } else {
      calc.expr += tok;
    }
    renderCalc();
  }

  function clearAll() {
    Object.assign(calc, { expr: '', done: false, doneExpr: '', error: null, lastPreview: '0' });
    renderCalc();
  }

  function back() {
    calc.error = null;
    if (calc.done) { calc.done = false; }
    const next = calc.expr.replace(/(asin\(|acos\(|atan\(|sinh\(|cosh\(|tanh\(|sin\(|cos\(|tan\(|ln\(|log\(|exp\(|abs\(|√\(|∛\(|ans)$/, '');
    calc.expr = next !== calc.expr ? next : calc.expr.slice(0, -1);
    renderCalc();
  }

  function equals() {
    if (!calc.expr || calc.done) return;
    try {
      const v = E.evaluateLoose(calc.expr, opts());
      const raw = E.rawResult(v);
      addHistory(calc.expr, raw);
      calc.doneExpr = E.balance(calc.expr.replace(/[+\-*/^.]+$/, ''));
      calc.ans = v;
      calc.expr = raw;
      calc.done = true;
      calc.error = null;
    } catch (err) {
      calc.error = err.message || 'Erro';
      const disp = $('#display');
      disp.classList.remove('shake');
      void disp.offsetWidth;
      disp.classList.add('shake');
    }
    renderCalc();
  }

  function currentValue() {
    if (calc.done) return calc.ans;
    try { return E.evaluateLoose(calc.expr || '0', opts()); } catch (e) { return null; }
  }

  function memory(action) {
    if (action === 'mc') calc.memory = 0;
    else if (action === 'mr') {
      const raw = E.rawResult(calc.memory);
      press(calc.memory < 0 ? '(' + raw + ')' : raw);
    } else {
      const v = currentValue();
      if (v === null) return toast('Nada para guardar');
      if (action === 'm+') calc.memory += v;
      else if (action === 'm-') calc.memory -= v;
      else if (action === 'ms') calc.memory = v;
      toast('Memória: ' + E.formatResult(calc.memory));
    }
    store.set('mem', calc.memory);
    renderCalc();
  }

  /* histórico */
  function addHistory(expr, raw) {
    calc.history.unshift({ e: expr, r: raw });
    calc.history = calc.history.slice(0, 60);
    store.set('history', calc.history);
    renderHistory(true);
  }

  function renderHistory(animateFirst) {
    const ul = $('#historyList');
    ul.textContent = '';
    $('#historyEmpty').hidden = calc.history.length > 0;
    calc.history.forEach((h, idx) => {
      const li = document.createElement('li');
      if (animateFirst && idx === 0) li.className = 'new';
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'h-item';
      const ex = document.createElement('span');
      ex.className = 'h-expr';
      ex.textContent = displayExpr(h.e) + ' =';
      const rs = document.createElement('span');
      rs.className = 'h-res';
      rs.textContent = E.formatResult(parseFloat(h.r));
      item.append(ex, rs);
      item.addEventListener('click', () => {
        Object.assign(calc, { expr: h.r, done: true, doneExpr: h.e, ans: parseFloat(h.r), error: null });
        renderCalc();
      });
      const cp = document.createElement('button');
      cp.type = 'button';
      cp.className = 'h-copy';
      cp.title = 'Copiar resultado';
      cp.setAttribute('aria-label', 'Copiar resultado');
      cp.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
      cp.addEventListener('click', () => copyText(rawToCopy(h.r)));
      li.append(item, cp);
      ul.appendChild(li);
    });
  }

  /* montagem do teclado */
  function act(cfg) {
    if (cfg.a === 'clear') clearAll();
    else if (cfg.a === 'back') back();
    else if (cfg.a === 'equals') equals();
    else press(cfg.t);
  }
  function buildKeys(list, container, extra) {
    list.forEach(cfg => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'key ' + (cfg.c || 'num') + (extra ? ' ' + extra : '') + (cfg.hot ? ' hot' : '');
      b.textContent = cfg.l;
      b.dataset.k = cfg.k || cfg.t || cfg.l;
      if (cfg.span) b.style.gridColumn = 'span ' + cfg.span;
      b.addEventListener('click', () => act(cfg));
      container.appendChild(b);
    });
  }
  buildKeys(KEYS, $('#keypad'));
  buildKeys(SCI, $('#sciGrid'), 'sm');

  $$('[data-mem]').forEach(b => b.addEventListener('click', () => memory(b.dataset.mem)));
  $$('#angleSeg button').forEach(b => b.addEventListener('click', () => {
    calc.angle = b.dataset.angle;
    store.set('angle', calc.angle);
    renderCalc();
  }));
  $('#sciToggle').addEventListener('click', () => {
    const open = !$('#sci').classList.contains('open');
    $('#sci').classList.toggle('open', open);
    $('#sciToggle').setAttribute('aria-expanded', open);
    store.set('sci', open);
  });
  if (store.get('sci', false)) { $('#sci').classList.add('open'); $('#sciToggle').setAttribute('aria-expanded', 'true'); }

  $('#copyBtn').addEventListener('click', () => {
    const v = currentValue();
    if (v === null) return toast('Nada para copiar');
    copyText(rawToCopy(E.rawResult(v)));
  });
  $('#result').addEventListener('dblclick', () => $('#copyBtn').click());
  $('#clearHistory').addEventListener('click', () => {
    calc.history = [];
    store.set('history', []);
    renderHistory();
  });

  /* teclado físico */
  function flashKey(k) {
    const el = $(`#keypad [data-k="${CSS.escape(k)}"]`);
    if (!el) return;
    el.classList.add('pressed');
    setTimeout(() => el.classList.remove('pressed'), 130);
  }
  document.addEventListener('keydown', e => {
    if (currentView !== 'calc') return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    let flash = k;
    if (/^[0-9]$/.test(k)) press(k);
    else if (k === '.' || k === ',') { press('.'); flash = '.'; }
    else if (['+', '-', '*', '/', '^', '%', '!', '(', ')'].includes(k)) press(k);
    else if (k === 'x' || k === 'X') { press('*'); flash = '*'; }
    else if (k === 'Enter' || k === '=') { equals(); flash = 'Enter'; }
    else if (k === 'Backspace') back();
    else if (k === 'Escape' || k === 'Delete') { clearAll(); flash = 'Escape'; }
    else if (k === 'p' || k === 'P') press('π');
    else return;
    e.preventDefault();
    flashKey(flash);
  });

  /* ------------------------------------------------------------------ */
  /*  Conversor                                                          */
  /* ------------------------------------------------------------------ */
  const conv = { cat: store.get('convCat', 'length') };
  if (!E.CATEGORIES[conv.cat]) conv.cat = 'length';

  function buildConvCats() {
    const box = $('#convCats');
    box.textContent = '';
    Object.entries(E.CATEGORIES).forEach(([id, c]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (id === conv.cat ? ' on' : '');
      b.textContent = c.label;
      b.addEventListener('click', () => { conv.cat = id; store.set('convCat', id); buildConvCats(); fillUnits(true); });
      box.appendChild(b);
    });
  }

  function fillUnits(reset) {
    const c = E.CATEGORIES[conv.cat];
    ['#convFromUnit', '#convToUnit'].forEach((sel, i) => {
      const el = $(sel);
      el.textContent = '';
      Object.entries(c.units).forEach(([id, u]) => {
        const o = document.createElement('option');
        o.value = id; o.textContent = u.name;
        el.appendChild(o);
      });
      el.value = c.def[i];
    });
    if (reset) $('#convFrom').value = '1';
    convRecompute('from');
  }

  function convRecompute(source) {
    const cat = conv.cat;
    const fromU = $('#convFromUnit').value, toU = $('#convToUnit').value;
    const units = E.CATEGORIES[cat].units;
    const a = $('#convFrom'), b = $('#convTo');
    let value;
    if (source === 'from') {
      value = parseNum(a.value);
      a.classList.toggle('invalid', a.value.trim() !== '' && Number.isNaN(value));
      b.value = Number.isFinite(value) ? plainNum(E.convert(cat, fromU, toU, value)) : '';
    } else {
      const v2 = parseNum(b.value);
      b.classList.toggle('invalid', b.value.trim() !== '' && Number.isNaN(v2));
      if (Number.isFinite(v2)) { value = E.convert(cat, toU, fromU, v2); a.value = plainNum(value); }
      else { a.value = ''; value = NaN; }
    }
    const baseVal = Number.isFinite(value) ? value : NaN;
    $('#convFormula').textContent = Number.isFinite(baseVal)
      ? `${E.formatNumber(baseVal)} ${units[fromU].name} = ${E.formatNumber(E.convert(cat, fromU, toU, baseVal))} ${units[toU].name}`
      : 'Digite um valor válido.';

    const all = $('#convAll');
    all.textContent = '';
    Object.entries(units).forEach(([id, u]) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'conv-card';
      const v = document.createElement('span'); v.className = 'v';
      v.textContent = Number.isFinite(baseVal) ? E.formatNumber(E.convert(cat, fromU, id, baseVal)) : '—';
      const n = document.createElement('span'); n.className = 'u'; n.textContent = u.name;
      card.append(v, n);
      card.title = 'Clique para definir como unidade de destino';
      card.addEventListener('click', () => { $('#convToUnit').value = id; convRecompute('from'); });
      all.appendChild(card);
    });
  }

  $('#convFrom').addEventListener('input', () => convRecompute('from'));
  $('#convTo').addEventListener('input', () => convRecompute('to'));
  $('#convFromUnit').addEventListener('change', () => convRecompute('from'));
  $('#convToUnit').addEventListener('change', () => convRecompute('from'));
  $('#convSwap').addEventListener('click', () => {
    const fu = $('#convFromUnit').value, tu = $('#convToUnit').value, tv = $('#convTo').value;
    $('#convFromUnit').value = tu;
    $('#convToUnit').value = fu;
    $('#convFrom').value = tv;
    convRecompute('from');
  });
  buildConvCats();
  fillUnits(false);

  /* ------------------------------------------------------------------ */
  /*  Programador                                                        */
  /* ------------------------------------------------------------------ */
  const prog = { bits: [8, 16, 32, 64].includes(store.get('bits', 32)) ? store.get('bits', 32) : 32, val: 0n };
  const FIELDS = { 16: '#pHex', 10: '#pDec', 8: '#pOct', 2: '#pBin' };
  const group = (s, n) => s.replace(new RegExp('\\B(?=(?:.{' + n + '})+$)', 'g'), ' ');

  function renderProg(skipBase) {
    const v = prog.val;
    const set = (base, text) => { if (base !== skipBase) { const el = $(FIELDS[base]); el.value = text; el.classList.remove('invalid'); } };
    set(16, group(v.toString(16).toUpperCase(), 4));
    set(10, v.toString(10));
    set(8, group(v.toString(8), 3));
    set(2, group(v.toString(2), 4));

    $$('#bitWidth button').forEach(b => b.classList.toggle('on', Number(b.dataset.bits) === prog.bits));

    const bits = $('#bits');
    bits.textContent = '';
    let rowEl = null;
    for (let top = prog.bits - 1; top >= 0; top -= 4) {
      if ((prog.bits - 1 - top) % 16 === 0) {
        rowEl = document.createElement('div');
        rowEl.className = 'bit-row';
        bits.appendChild(rowEl);
      }
      const nib = document.createElement('div');
      nib.className = 'nibble';
      const row = document.createElement('div');
      row.className = 'nb-bits';
      for (let i = top; i > top - 4; i--) {
        const b = document.createElement('button');
        b.type = 'button';
        const on = ((v >> BigInt(i)) & 1n) === 1n;
        b.className = 'bit' + (on ? ' on' : '');
        b.textContent = on ? '1' : '0';
        b.setAttribute('aria-label', 'Bit ' + i + ': ' + (on ? '1' : '0'));
        b.addEventListener('click', () => { prog.val ^= 1n << BigInt(i); renderProg(); });
        row.appendChild(b);
      }
      const lab = document.createElement('span');
      lab.className = 'nb-label';
      lab.textContent = top;
      nib.append(row, lab);
      rowEl.appendChild(nib);
    }

    const ones = v.toString(2).split('1').length - 1;
    const signed = E.toSigned(v, prog.bits);
    const ch = v >= 32n && v <= 126n ? ` · ASCII: "${String.fromCharCode(Number(v))}"` : '';
    $('#progInfo').textContent = `Com sinal: ${signed} · Bits ligados: ${ones} · ${prog.bits / 8} byte${prog.bits > 8 ? 's' : ''}${ch}`;
  }

  $$('.base-row input').forEach(inp => {
    inp.addEventListener('input', () => {
      const base = Number(inp.dataset.base);
      const parsed = E.parseBig(inp.value, base);
      if (parsed === undefined) { inp.classList.add('invalid'); return; }
      inp.classList.remove('invalid');
      prog.val = (parsed === null ? 0n : parsed) & E.maskFor(prog.bits);
      renderProg(base);
    });
    inp.addEventListener('blur', () => renderProg());
  });
  $$('#bitWidth button').forEach(b => b.addEventListener('click', () => {
    prog.bits = Number(b.dataset.bits);
    store.set('bits', prog.bits);
    prog.val &= E.maskFor(prog.bits);
    renderProg();
  }));
  $('#progClear').addEventListener('click', () => { prog.val = 0n; renderProg(); });
  $$('#progOps button').forEach(b => b.addEventListener('click', () => {
    const op = b.dataset.op;
    let operand = 0n;
    if (op !== 'not') {
      operand = E.parseOperand($('#operandB').value);
      if (operand === undefined || operand === null) {
        $('#operandB').classList.add('invalid');
        return toast('Informe um operando B válido (ex.: 255, 0xFF, 0b1010)');
      }
      $('#operandB').classList.remove('invalid');
    }
    try { prog.val = E.applyOp(op, prog.val, operand, prog.bits); renderProg(); }
    catch (err) { toast(err.message); }
  }));
  renderProg();

  /* ------------------------------------------------------------------ */
  /*  Ferramentas                                                        */
  /* ------------------------------------------------------------------ */
  const pad = n => String(n).padStart(2, '0');
  const isoDate = dt => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
  const inDays = n => { const dt = new Date(); dt.setDate(dt.getDate() + n); return isoDate(dt); };
  const brl = n => (Number.isFinite(n) ? n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—');
  const pct = n => (Number.isFinite(n) ? E.formatNumber(n, { sig: 8 }) + '%' : '—');
  const num = n => E.formatNumber(n, { sig: 10 });
  const ok = (...a) => a.every(Number.isFinite);
  const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;

  const TOOLS = [
    {
      id: 'pct-of', icon: '%', title: 'Quanto é X% de Y?',
      fields: [{ id: 'x', label: 'Percentual (%)', value: '15' }, { id: 'y', label: 'Valor', value: '200' }],
      calc: v => ok(v.x, v.y) ? [['Resultado', num((v.x * v.y) / 100), 1]] : null,
    },
    {
      id: 'pct-is', icon: '÷%', title: 'X representa quantos % de Y?',
      fields: [{ id: 'x', label: 'Parte (X)', value: '30' }, { id: 'y', label: 'Total (Y)', value: '120' }],
      calc: v => ok(v.x, v.y) && v.y !== 0 ? [['Percentual', pct((v.x / v.y) * 100), 1]] : null,
    },
    {
      id: 'pct-var', icon: 'Δ', title: 'Variação percentual',
      fields: [{ id: 'x', label: 'Valor inicial', value: '80' }, { id: 'y', label: 'Valor final', value: '100' }],
      calc: v => {
        if (!ok(v.x, v.y) || v.x === 0) return null;
        const r = ((v.y - v.x) / Math.abs(v.x)) * 100;
        return [['Variação', (r > 0 ? '+' : '') + pct(r), 1], ['Tipo', r > 0 ? 'Aumento' : r < 0 ? 'Redução' : 'Sem variação'], ['Diferença', num(v.y - v.x)]];
      },
    },
    {
      id: 'discount', icon: '🏷', title: 'Desconto',
      fields: [{ id: 'p', label: 'Preço (R$)', value: '259,90' }, { id: 'd', label: 'Desconto (%)', value: '20' }],
      calc: v => ok(v.p, v.d) ? [['Preço final', brl(v.p * (1 - v.d / 100)), 1], ['Você economiza', brl((v.p * v.d) / 100)]] : null,
    },
    {
      id: 'tip', icon: '$', title: 'Gorjeta e divisão da conta',
      fields: [{ id: 'b', label: 'Conta (R$)', value: '180' }, { id: 't', label: 'Gorjeta (%)', value: '10' }, { id: 'n', label: 'Pessoas', value: '4', wide: 1 }],
      calc: v => {
        if (!ok(v.b, v.t, v.n) || v.n < 1) return null;
        const tip = (v.b * v.t) / 100, total = v.b + tip;
        return [['Por pessoa', brl(total / Math.floor(v.n)), 1], ['Gorjeta', brl(tip)], ['Total', brl(total)]];
      },
    },
    {
      id: 'loan', icon: 'R$', title: 'Financiamento (Tabela Price)',
      fields: [{ id: 'p', label: 'Valor (R$)', value: '30000' }, { id: 'i', label: 'Taxa (% ao mês)', value: '1,5' }, { id: 'n', label: 'Prazo (meses)', value: '36', wide: 1 }],
      calc: v => {
        if (!ok(v.p, v.i, v.n) || v.n < 1 || v.p < 0) return null;
        const n = Math.round(v.n), pm = E.pmt(v.p, v.i, n);
        return [['Parcela mensal', brl(pm), 1], ['Total pago', brl(pm * n)], ['Total de juros', brl(pm * n - v.p)]];
      },
    },
    {
      id: 'compound', icon: '↗', title: 'Juros compostos e investimentos',
      fields: [{ id: 'p', label: 'Capital inicial (R$)', value: '5000' }, { id: 'a', label: 'Aporte mensal (R$)', value: '300' }, { id: 'i', label: 'Taxa (% ao mês)', value: '0,8' }, { id: 'n', label: 'Prazo (meses)', value: '24' }],
      calc: v => {
        if (!ok(v.p, v.a, v.i, v.n) || v.n < 0) return null;
        const n = Math.round(v.n), fv = E.futureValue(v.p, v.a, v.i, n), inv = v.p + v.a * n;
        return [['Montante final', brl(fv), 1], ['Total investido', brl(inv)], ['Rendimento', brl(fv - inv)]];
      },
    },
    {
      id: 'rule3', icon: '∝', title: 'Regra de três simples',
      fields: [{ id: 'a', label: 'A', value: '5' }, { id: 'b', label: 'está para B', value: '20' }, { id: 'c', label: 'C', value: '8' }],
      calc: v => ok(v.a, v.b, v.c) && v.a !== 0 ? [['C está para', num((v.b * v.c) / v.a), 1]] : null,
    },
    {
      id: 'dates', icon: '📅', title: 'Diferença entre datas',
      fields: [{ id: 'd1', label: 'Data inicial', type: 'date', value: isoDate(new Date()) }, { id: 'd2', label: 'Data final', type: 'date', value: inDays(30) }],
      calc: v => {
        const r = v.d1 && v.d2 ? E.dateDiff(v.d1, v.d2) : null;
        if (!r) return null;
        return [
          ['Total', plural(r.days, 'dia', 'dias'), 1],
          ['Período', `${plural(r.y, 'ano', 'anos')}, ${plural(r.m, 'mês', 'meses')} e ${plural(r.d, 'dia', 'dias')}`],
          ['Semanas', plural(r.weeks, 'semana', 'semanas')],
          ['Dias úteis', plural(r.work, 'dia', 'dias')],
        ];
      },
    },
    {
      id: 'bmi', icon: 'IMC', title: 'Índice de Massa Corporal',
      fields: [{ id: 'w', label: 'Peso (kg)', value: '72' }, { id: 'h', label: 'Altura (cm)', value: '175' }],
      calc: v => {
        if (!ok(v.w, v.h) || v.h <= 0) return null;
        const b = v.w / Math.pow(v.h / 100, 2);
        return [['IMC', num(Math.round(b * 10) / 10), 1], ['Classificação', E.bmiClass(b)]];
      },
    },
    {
      id: 'stats', icon: 'Σ', title: 'Estatísticas de uma lista',
      fields: [{ id: 'l', label: 'Números (separe por espaço, ; ou linha)', type: 'area', value: '12 18 7 25 31 9', wide: 1 }],
      calc: v => {
        const { nums, invalid } = E.parseList(v.l || '');
        if (!nums.length) return null;
        const s = E.stats(nums);
        const rows = [['Média', num(s.mean), 1], ['Quantidade', String(s.n)], ['Soma', num(s.sum)], ['Mediana', num(s.median)], ['Mínimo / Máximo', `${num(s.min)} / ${num(s.max)}`], ['Amplitude', num(s.range)], ['Desvio padrão (pop.)', num(s.std)]];
        if (Number.isFinite(s.stdSample)) rows.push(['Desvio padrão (amostra)', num(s.stdSample)]);
        if (invalid) rows.push(['Aviso', 'Alguns itens foram ignorados']);
        return rows;
      },
    },
  ];

  function buildTools() {
    const grid = $('#toolsGrid');
    TOOLS.forEach(tool => {
      const card = document.createElement('article');
      card.className = 'tool glass';
      card.dataset.search = (tool.title + ' ' + tool.id).toLowerCase();

      const head = document.createElement('header');
      const ic = document.createElement('span'); ic.className = 't-icon'; ic.textContent = tool.icon;
      const h = document.createElement('h3'); h.textContent = tool.title;
      head.append(ic, h);

      const fields = document.createElement('div');
      fields.className = 't-fields';
      const inputs = {};
      tool.fields.forEach(f => {
        const lab = document.createElement('label');
        lab.className = 'field' + (f.wide ? ' wide' : '');
        const sp = document.createElement('span'); sp.textContent = f.label;
        let inp;
        if (f.type === 'area') { inp = document.createElement('textarea'); inp.spellcheck = false; }
        else if (f.type === 'date') { inp = document.createElement('input'); inp.type = 'date'; }
        else { inp = document.createElement('input'); inp.type = 'text'; inp.inputMode = 'decimal'; inp.autocomplete = 'off'; }
        inp.value = f.value;
        inputs[f.id] = { el: inp, type: f.type };
        inp.addEventListener('input', run);
        lab.append(sp, inp);
        fields.appendChild(lab);
      });

      const out = document.createElement('div');
      out.className = 't-results';

      function run() {
        const vals = {};
        Object.entries(inputs).forEach(([id, i]) => { vals[id] = i.type === 'area' || i.type === 'date' ? i.el.value : parseNum(i.el.value); });
        let rows = null;
        try { rows = tool.calc(vals); } catch (e) { rows = null; }
        out.textContent = '';
        if (!rows) {
          const m = document.createElement('p'); m.className = 't-msg'; m.textContent = 'Preencha os campos com valores válidos.';
          out.appendChild(m);
          return;
        }
        rows.forEach(([label, value, main]) => {
          const r = document.createElement('div');
          r.className = 't-row' + (main ? ' main' : '');
          const s = document.createElement('span'); s.textContent = label;
          const b = document.createElement('b'); b.textContent = value;
          r.append(s, b);
          out.appendChild(r);
        });
      }

      card.append(head, fields, out);
      grid.appendChild(card);
      run();
    });
  }
  buildTools();

  $('#toolSearch').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    let shown = 0;
    $$('.tool').forEach(c => {
      const hit = !q || c.dataset.search.includes(q);
      c.hidden = !hit;
      if (hit) shown++;
    });
    $('#toolsEmpty').hidden = shown > 0;
  });

  /* ------------------------------------------------------------------ */
  /*  Início                                                             */
  /* ------------------------------------------------------------------ */
  renderHistory();
  renderCalc();
  const savedView = store.get('view', 'calc');
  if (['calc', 'convert', 'prog', 'tools'].includes(savedView)) showView(savedView);
})();
