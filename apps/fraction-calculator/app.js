/* Fraction Calculator with Steps (apps/fraction-calculator): the page. The sums are in engine.js (window.FRC). Nothing leaves this device. */
(function () {
  'use strict';
  const F = window.FRC, SLUG = 'fraction-calculator', store = EDU.store(SLUG), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  /* abroad the English text says GCF and LCD; where schools say HCF (Britain, Ireland, Australia ...) it stays HCF */
  if (EDU.abroad && 'GB IE AU NZ SG HK NG ZA KE MY GH PK BD LK NP'.split(' ').includes(EDU.region.c)) window.APP_WORLD = {};
  F.HOME.comma = !!(EDU.abroad && EDU.region.k);
  EDU.init({ slug: SLUG, title: 'app_title', paper: true });
  const SUMS = 10, ORDER = 8, VIEWS = ['v_calc', 'r_simp', 'v_dec', 'st_sorted', 'v_sheet'], KINDS = [...F.KINDS, 'mix'], LEVELS = ['lvl_easy', 'lvl_medium', 'lvl_hard'], OPS = ['+', '−', '×', '÷'];

  /* ---- what is remembered, cleaned when it is read ---- */
  const blank = (op) => ({ op: op || '+', open: 0, neg: false, w: '', n: '', d: '', close: 0 }), cell = (w, n, d, op) => Object.assign(blank(op), { w, n, d });
  const s0 = store.get('s', null), o = s0 && typeof s0 === 'object' && !Array.isArray(s0) ? s0 : {}, WHOLE = /^\d*(\.\d*(\(\d*\)?)?)?$/, str = (v, d) => (typeof v === 'string' ? v.slice(0, 400) : d), pick = (v, list, d) => (list.includes(v) ? v : d);
  const oneCell = (c) => { const x = c && typeof c === 'object' ? c : {}, dig = (v) => (typeof v === 'string' && /^\d{0,44}$/.test(v) ? v : ''); return { op: pick(x.op, OPS, '+'), open: pick(x.open, [0, 1, 2, 3], 0), neg: x.neg === true, w: typeof x.w === 'string' && x.w.length < 49 && WHOLE.test(x.w) ? x.w : '', n: dig(x.n), d: dig(x.d), close: pick(x.close, [0, 1, 2, 3], 0) }; };
  const cells = (v, min, max, d) => { const a = Array.isArray(v) ? v.slice(0, max).map(oneCell) : d(); while (a.length < min) a.push(blank()); return a; };
  const SAMPLE = () => [cell('2', '1', '3'), cell('', '4', '5', '÷')];
  /* ex: the example of the first part is still there; ex2: the examples of simplify, decimal and in order */
  const e2 = o.ex2 && typeof o.ex2 === 'object' ? o.ex2 : {}, S = { ex: o.ex !== false, ex2: { simp: e2.simp !== false, dec: e2.dec !== false, list: e2.list !== false }, mode: pick(o.mode, ['boxes', 'line'], 'boxes'), sum: cells(o.sum, 2, F.MANY, SAMPLE), line: str(o.line, '2 1/3 ÷ 4/5'), simp: cells(o.simp, 1, 1, () => [cell('', '84', '36')]), dec: str(o.dec, '0.1(6)').slice(0, 60), list: cells(o.list, 2, ORDER, () => [cell('', '2', '3'), cell('', '3', '5'), cell('', '5', '6')]), down: o.down === true, kind: pick(o.kind, KINDS, 'mul'), lv: pick(o.lv, [0, 1, 2], 0), seed: Number.isInteger(o.seed) && o.seed > 0 && o.seed < 1e9 ? o.seed : EDU.randInt(1, 999999), ans: o.ans === true, view: pick(o.view, VIEWS, 'v_calc') };
  const keep = () => store.set('s', S);

  /* ---- fractions as they stand in a school book; a screen reader gets the same as words ---- */
  const iso = (x) => '\u2066' + x + '\u2069', sp = (c, ...k) => el('span', { class: c }, ...k);
  const stack = (a, b) => sp('fr', sp('', a), sp('', b)), slim = (n, m) => (n === m ? String(n) : [el('s', { text: String(n) }), el('sup', { text: String(m) })]);
  function atom(a) {
    const minus = a.neg ? sp('mn', '−') : null; if (a.k === 'x') return el('i', { text: 'x' }); if (a.k === 'int') return sp('nb one', minus, String(a.w)); if (a.k === 'frac') return sp('nb', minus, stack(String(a.n), String(a.d))); if (a.k === 'mix') return sp('nb', minus, String(a.w), stack(String(a.n), String(a.d)));
    if (a.k === 'dec') return sp('nb one', minus, a.i + (a.f || a.r ? '.' + a.f : ''), a.r ? sp('rep', a.r) : null); if (a.k === 'cut') return sp('nb cut', minus, sp('fr', sp('', ...[].concat(slim(a.n, a.n2))), sp('', ...[].concat(slim(a.d, a.d2)))));
    return sp('nb', minus, stack(maths(a.top), maths(a.bot)));
  }
  const maths = (list) => sp('fc-l', ...list.map((p, i) => (typeof p === 'string' ? sp(p === '(' || p === ')' ? 'br' : p === '−' && (!i || list[i - 1] === '(') ? 'mn' : 'op', p) : atom(p))));
  const WORD = { '+': 'say_add', '−': 'say_sub', '×': 'say_mul', '÷': 'say_div', '=': 'say_eq', '(': 'say_open', ')': 'say_close', '<': 'say_lt', '>': 'say_gt' };
  function spoken(a) {
    const over = (n, d) => t('sp_frac', { n, d }), s = a.k === 'x' ? 'x' : a.k === 'int' ? String(a.w) : a.k === 'frac' ? over(a.n, a.d) : a.k === 'cut' ? over(a.n2, a.d2) : a.k === 'mix' ? t('sp_mix', { w: a.w, f: over(a.n, a.d) }) : a.k === 'dec' ? (a.r ? t('sp_rep', { x: a.i + '.' + a.f, r: a.r }) : F.one(Object.assign({}, a, { neg: false }))) : over(aloud(a.top), aloud(a.bot)); return a.neg ? t('sp_neg', { x: s }) : s; }
  const aloud = (list) => list.map((p, i) => (typeof p !== 'string' ? spoken(p) : p === '−' && (!i || list[i - 1] === '(') ? t('sp_neg', { x: '' }).trim() : t(WORD[p]))).join(' ');
  /* one line of maths: seen, read aloud, and as plain text (data-t) */
  function line(eq, go, cls) { const all = [], txt = (go ? '= ' : '') + eq.map(F.text).join(' = '); eq.forEach((l, i) => { if (i || go) all.push('='); all.push(...l); }); const seen = maths(all); seen.setAttribute('aria-hidden', 'true'); return el('p', { class: 'fc-m no-i18n' + (cls ? ' ' + cls : ''), 'data-t': txt }, seen, sp('sr', aloud(all))); }
  const val = (list) => { const s = maths(list), x = document.createDocumentFragment(); s.setAttribute('aria-hidden', 'true'); x.append(s, sp('sr', aloud(list))); return x; };

  /* ---- the steps as a list ---- */
  const why = (s) => { const v = Object.assign({}, s.v); if (s.k === 'mixed_how') { v.n = '\u2066' + v.n; v.w += '\u2069'; } else for (const k in v) v[k] = iso(v[k]); return t(s.k, v); };
  const work = (box, W) => { const last = W.steps.length - 1; box.replaceChildren(...(W.given ? [line(W.given.eq, false, 'given')] : []), el('ol', { class: 'fc-steps' }, ...W.steps.map((s, i) => el('li', {}, el('p', { class: 'fc-why', text: why(s) }), ...s.lines.map((l, k) => line(l.eq, l.go, i === last && k === s.lines.length - 1 ? 'end' : '')))))); };
  const asText = (head, W) => [head, '', ...W.steps.flatMap((s, i) => [(i + 1) + '. ' + why(s).replace(/[\u2066\u2069]/g, ''), ...s.lines.map((l) => '   ' + (l.go ? '= ' : '') + l.eq.map(F.text).join(' = ')), ''])].join('\n').trim();

  /* ---- the answer: mixed number large, the plain fraction beside it, then decimal and percent ---- */
  const dec = (v) => F.decimal(v), about = (a) => (a.approx ? '≈ ' : '');
  function answer(box, v, no) {
    const m = F.mixed(v), more = [], put = (k, node, id) => more.push(el('div', { class: 'fc-i', 'data-r': id }, el('small', { text: t(k) }), el('div', { class: 'fc-v no-i18n' }, node))); const same = m.k === 'mix' ? sp('fc-same', val(['=', F.atom(v[0], v[1])])) : null; if (same) same.dataset.r = 'frac';
    const D = dec(v), P = F.percent(v); if (!no) { const x = document.createDocumentFragment(); x.append(sp('', about(D), val([D]))); put('f_decimal', x, 'dec'); } const y = document.createDocumentFragment(); y.append(sp('', about(P), val([P]), '%')); put('f_percent', y, 'pct');
    const long = F.one(m).length, both = long + (same ? F.one(F.atom(v[0], v[1])).length : 0); box.replaceChildren(el('div', { class: 'fc-big' }, lead(), el('small', { text: t('answer_label') }), el('div', { class: 'fc-val no-i18n' + (long > 26 ? ' tiny' : long > 13 || both > 16 ? ' mid' : ''), 'data-r': 'main', 'data-t': F.one(m) }, val([m]), same)), el('div', { class: 'fc-more' }, ...more)); return !no && !!D.r;
  }
  /* on a phone the working stands below the keys: a button beside the answer leads there */
  const lead = () => el('button', { type: 'button', class: 'fc-go no-print', onclick: (e) => { const h = e.currentTarget.closest('.fc-duo').querySelector('.card + .card h2'), calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; h.tabIndex = -1; h.focus({ preventScroll: true }); h.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); } }, el('span', { text: t('working') }), el('span', { 'aria-hidden': 'true', text: '↓' }));
  /* the words under the sum when there is no answer (yet): a quiet hint while somebody is still typing, a clear note for a mistake */
  const TELL = { empty: 'e_empty', zero: 'fb_zero_den', both: 'fb_need_both', bracket: 'err_bracket', long: 'e_long', many: 'e_many', div0: 'e_div0', gap: 'e_gap', miss: 'e_miss', read: 'e_read', dec: 'e_dec' };
  const tell = (r) => t(TELL[r.bad] || 'e_read', { x: iso(r.at || '') });
  const problem = (box, r) => box.replaceChildren(el('p', { class: r.soft ? 'fc-hint' : 'callout fc-bad', text: tell(r) }));
  /* one quiet voice for screen readers, a moment after the last key */
  let hush = 0; const announce = (s) => { clearTimeout(hush); hush = setTimeout(() => { $('live').textContent = s; }, 700); };

  /* ---- three boxes for each number: whole, top, bottom. The page's own keys and a real keyboard do the same ---- */
  const isBlank = (c) => !c.w && !c.n && !c.d, cellText = (c) => '('.repeat(c.open) + (c.neg ? '−' : '') + [c.w, c.n || c.d ? c.n + '/' + c.d : ''].filter(Boolean).join(' ') + ')'.repeat(c.close);
  const trim = (L) => { const a = L.slice(); while (a.length > 1 && isBlank(a[a.length - 1])) a.pop(); return a; }, sumText = (L) => trim(L).map((c, k) => (k ? ' ' + c.op + ' ' : '') + cellText(c)).join('');
  /* half a fraction, or an empty number before the last one, is not passed over */
  const halves = (L) => { if (L.some((c) => !c.n !== !c.d)) return { bad: 'both', at: '', soft: true }; const a = trim(L), k = a.findIndex(isBlank); return k < 0 ? null : { bad: 'miss', at: (k ? a[k].op + ' ' : '') + (a[k + 1] ? a[k + 1].op : ''), soft: true }; };
  /* pieces of a sum -> boxes, or null when it does not fit (a minus before a bracket) */
  function toCells(list) {
    const out = []; let op = '+', open = 0; for (let i = 0; i < list.length; i++) { const p = list[i]; if (p === '(') { if (list[i + 2] === ')' && list[i + 1].neg) { const c = put(list[i + 1]); if (!c) return null; i += 2; continue; } open++; } else if (p === ')') out[out.length - 1].close++; else if (typeof p === 'string') { if (!i || (typeof list[i - 1] === 'string' && list[i - 1] !== ')')) return null; op = p; } else put(p); }
    function put(a) { const c = blank(op); c.open = open; open = 0; c.neg = a.neg; if (a.k === 'int') c.w = String(a.w); else if (a.k === 'dec') c.w = F.one(Object.assign({}, a, { neg: false })); else { if (a.k === 'mix') c.w = String(a.w); c.n = String(a.n); c.d = String(a.d); } out.push(c); return c; } return out; }
  /* the button for digits that repeat: 0.16 -> 0.1(6) -> 0.(16) -> 0.16 */
  const cycle = (s) => { const m = /^(.*?\.)(\d*)(?:\((\d*)\)?)?$/.exec(s); if (!m || !(m[2] + (m[3] || ''))) return null; const all = m[2] + (m[3] || ''), k = m[3] ? m[3].length + 1 : 1; return k > Math.min(all.length, 12) ? m[1] + all : m[1] + all.slice(0, -k) + '(' + all.slice(-k) + ')'; };
  const NAMES = { w: 'whole_num', n: 'numerator', d: 'denominator' };
  function Cells(q) {
    /* q: box, get() -> the list, ops (signs between the numbers), min, max, change(), first() (the example is still there) */
    const box = q.box; let i = 0, f = 'w', fresh = true, held = null, idle = true; const L = () => q.get(), inp = (a, b) => box.querySelector(`[data-i="${a}"][data-f="${b}"]`), here = () => box.contains(document.activeElement) && document.activeElement.matches('input');
    const size = (e) => { e.style.width = 'calc(' + Math.max(e.dataset.f === 'w' ? 1.6 : 2.2, Math.min(e.value.length, 46)) + 'ch + 18px)'; }, mark = () => box.querySelectorAll('input').forEach((e) => e.classList.toggle('on', Number(e.dataset.i) === i && e.dataset.f === f));
    const tool = (k, face, name) => { const b = el('button', { type: 'button', class: 'fc-plus', 'data-do': k, 'aria-label': t(name), title: t(name) }); b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + face + '"/></svg>'; return b; };
    const sign = (o2) => t({ '+': 'k_add', '−': 'op_sub', '×': 'k_mul', '÷': 'k_div' }[o2]);
    function draw(focus) {
      const list = L(); if (i >= list.length) { i = list.length - 1; f = 'w'; }
      const field = (c, a, b) => { const e = el('input', { class: 'fc-in no-i18n ' + b, type: 'text', dir: 'ltr', inputmode: 'none', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'next', 'data-i': String(a), 'data-f': b, 'aria-label': (q.max > 1 ? t('num_n', { n: a + 1 }) + ' · ' : '') + t(NAMES[b]) }); e.value = c[b]; size(e); return e; };
      box.replaceChildren(...list.map((c, a) => el('span', { class: 'fc-pair' }, a && q.ops ? el('button', { class: 'fc-op', type: 'button', 'data-op': String(a), 'aria-label': t('op_lab', { x: sign(c.op) }), text: c.op }) : null,
        el('span', { class: 'fc-cell', role: 'group', 'aria-label': t('num_n', { n: a + 1 }) }, c.open ? sp('fc-br', '('.repeat(c.open)) : null, c.neg ? sp('fc-mn', '−') : null, field(c, a, 'w'), sp('fc-frac', field(c, a, 'n'), field(c, a, 'd')), c.close ? sp('fc-br', ')'.repeat(c.close)) : null), !q.ops && a < list.length - 1 ? sp('fc-sep', ',') : null)), ...(q.max > 1 ? [sp('fc-edit no-print', list.length < q.max ? tool('add', 'M12 5v14M5 12h14', 'add_num') : null, list.length > q.min ? tool('drop', 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', 'drop_num') : null)] : [])); mark(); if (focus) go(i, f, true);
    }
    function go(a, b, force) { const was = force || here(); i = a; f = b; fresh = true; mark(); if (was) { const e = inp(i, f); if (e) { e.focus({ preventScroll: true }); e.select(); } } }
    const done = (redraw) => { idle = false; const was = here(); if (redraw) draw(was); q.change(); if (!was) announce(t('num_n', { n: i + 1 }) + ', ' + t(NAMES[f]) + ': ' + (L()[i][f] || t('e_none'))); };
    /* the example goes as soon as somebody writes over its first box, with our keys or with a real keyboard; who puts the cursor into another box changes the example.
       After a second visit (idle: nothing touched yet) the keys start a new sum as well */
    const start = () => fresh && !i && f === 'w' && (q.first() || (idle && !here())), clear = () => { const was = here(); L().splice(0, L().length, ...Array.from({ length: q.min }, () => blank())); draw(was); };
    const add = (op) => { const list = L(); if (list.length >= q.max) { EDU.toast(t(q.ops ? 'e_many' : 'o_many')); return false; } list.push(blank(op)); i = list.length - 1; f = 'w'; fresh = true; return true; };
    function type(s) {
      const c = L()[i], e = inp(i, f), foc = document.activeElement === e, v = c[f], a = foc ? e.selectionStart : fresh ? 0 : v.length, b = foc ? e.selectionEnd : v.length, now = v.slice(0, a) + s + v.slice(b);
      if (now.replace(/\D/g, '').length > F.DIGITS) return EDU.toast(t('e_long')); if (s === '.' && (v.slice(0, a) + v.slice(b)).includes('.')) return; c[f] = now; e.value = now; if (foc) e.setSelectionRange(a + s.length, a + s.length); fresh = false; size(e); done();
    }
    function press(k) {
      if ((k === '.' || (k === '(' && q.ops)) && start()) clear(); const list = L(), c = list[i], e = inp(i, f), v = c[f], end = list.length - 1;
      if (/^\d$/.test(k)) { if (start()) clear(); return type(k); }
      if (k === '.') { if (f === 'w') type('.'); return; } if (k === 'rep') { const x = f === 'w' && cycle(v); if (!x) return EDU.toast(t('e_rep')); c.w = x; e.value = x; size(e); fresh = false; return done(); }
      if (k === 'C') { list.splice(0, list.length, ...Array.from({ length: q.min }, () => blank())); i = 0; f = 'w'; fresh = true; return done(true); }
      if (k === '±') { c.neg = !c.neg; return done(true); }
      if (k === '/') { if (f === 'w') { if (v && !c.n && !c.d && /^\d+$/.test(v)) { c.n = v; c.w = ''; f = 'd'; done(true); return go(i, 'd'); } return go(i, 'n'); } if (f === 'n') return go(i, 'd'); if (!v || !q.ops) return; k = '÷'; }
      if (k === 'next') { if (f !== 'd') return go(i, f === 'w' ? 'n' : 'd'); if (i < end) return go(i + 1, 'w'); if (!q.ops && q.max > 1 && !isBlank(c) && add()) return done(true); return go(0, 'w'); }
      if (k === 'cell') { if (i < end) return go(i + 1, 'w'); if (!isBlank(c) && add()) done(true); return; }
      if (k === '(' || k === ')') { if (f === 'w' && k === '(' && /\.\d*$/.test(v)) return type('('); if (f === 'w' && k === ')' && /\(\d*$/.test(v)) return type(')'); if (!q.ops) return; const s = k === '(' ? 'open' : 'close'; c[s] = c[s] ? 0 : 1; return done(true); }
      if (OPS.includes(k)) {
        const free = isBlank(c); if (!q.ops) { if (k === '−' && (free || (f === 'w' && !v))) { c.neg = !c.neg; done(true); } return; }
        if (free) { if (k === '−' && (!i || c.open || c.op !== '+')) { c.neg = !c.neg; return done(true); } if (i) { c.op = k; return done(true); } return; }
        if (i < end) { list[i + 1].op = k; i++; f = 'w'; done(true); return go(i, 'w'); } if (add(k)) { done(true); go(i, 'w'); } return; }
      if (k === '⌫') {
        const foc = document.activeElement === e, a = foc ? e.selectionStart : fresh ? 0 : v.length, b = foc ? e.selectionEnd : v.length;
        if (v && (a || b)) { const x = a === b ? a - 1 : a; c[f] = v.slice(0, x) + v.slice(b); e.value = c[f]; if (foc) e.setSelectionRange(x, x); fresh = false; size(e); return done(); } if (v && foc) return;
        const back = (n, g) => { go(n, g); const z = inp(n, g); fresh = false; if (document.activeElement === z) z.setSelectionRange(z.value.length, z.value.length); };
        if (f === 'd') return back(i, 'n'); if (f === 'n') return back(i, 'w'); if (c.neg) { c.neg = false; return done(true); } if (c.open) { c.open--; return done(true); } if (!i) return;
        if (isBlank(c)) { if (list.length > q.min) { list.splice(i, 1); i--; f = L()[i].d ? 'd' : L()[i].n ? 'n' : 'w'; done(true); } else i--; } else i--; return back(i, L()[i].d ? 'd' : L()[i].n ? 'n' : 'w'); }
    }
    /* a whole sum, or a list, pasted or typed into one box spreads over all boxes */
    function spread(text) {
      if (!q.ops && q.max > 1) { const s = F.plain(text), parts = s.split(/\s*[;\n]\s*|\s*,\s+|\s*[<>=]\s*/).flatMap((x) => (/^[\d/.()−]+(,[\d/.()−]+)+$/.test(x) && !/^\d{1,3}(,\d{2,3})*,\d{3}$/.test(x) ? x.split(',') : [x])).filter(Boolean), got = []; for (const p of parts) { const r = F.read(p), a = !r.bad && F.alone(r.tree); if (!a || a.k !== 'num') return false; got.push(toCells([a.a])[0]); } if (got.length < 2) return one(got[0]); if (got.length > q.max) EDU.toast(t('o_many')); L().splice(0, L().length, ...got.slice(0, q.max)); i = 0; f = 'w'; done(true); return true; }
      const r = F.read(text); if (r.bad) return false; if (r.count === 1) { const a = F.alone(r.tree); return !!a && a.k === 'num' && one(toCells([a.a])[0]); } if (!q.ops) return false; const c = toCells(F.flat(r.tree)); if (!c) return false; while (c.length < q.min) c.push(blank()); L().splice(0, L().length, ...c); i = c.length - 1; f = c[i].d ? 'd' : 'w'; done(true); return true;
    }
    function one(c) { if (!c) return false; if (start()) clear(); const old = L()[i]; L()[i] = Object.assign(c, { op: old.op, open: old.open, close: old.close }); f = c.d ? 'd' : 'w'; done(true); return true; }
    box.addEventListener('focusin', (e) => { const x = e.target; if (!x.matches('input')) return; idle = false; i = Number(x.dataset.i); f = x.dataset.f; fresh = true; mark(); requestAnimationFrame(() => { if (document.activeElement === x && fresh) x.select(); }); });
    /* a slow click lets the browser put the cursor after the focus: the content is marked again, so that typing writes over it. A second click puts the cursor where the finger is */
    box.addEventListener('pointerdown', (e) => { held = document.activeElement === e.target ? e.target : null; }); box.addEventListener('click', (e) => { const x = e.target; if (!x.matches('input')) return; if (held === x) fresh = false; else if (fresh) x.select(); });
    box.addEventListener('keydown', (e) => {
      if (!e.target.matches('input') || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return; const x = e.target, k = { '*': '×', x: '×', X: '×', '×': '×', '÷': '÷', ':': '÷', '-': '−', '−': '−', '+': '+', '/': '/', '(': '(', ')': ')', ' ': 'next', Enter: 'next', '.': '.' }[e.key] || (e.key === ',' ? (F.HOME.comma && f === 'w' && x.value && !x.value.includes('.') ? '.' : q.ops ? '' : 'cell') : e.key === 'Backspace' ? '⌫' : null);
      if (k === '⌫' && x.value) return; if (k !== null && (k || e.key === ',')) { e.preventDefault(); if (k) press(k); return; }
      const all = [...box.querySelectorAll('input')], at = all.indexOf(x), side = e.key === 'ArrowRight' && x.selectionStart === x.value.length ? 1 : e.key === 'ArrowLeft' && x.selectionEnd === 0 ? -1 : 0, to = side && all[at + side]; if (to) { e.preventDefault(); go(Number(to.dataset.i), to.dataset.f); }
    });
    box.addEventListener('paste', (e) => { const s = e.clipboardData && e.clipboardData.getData('text'); if (!s || /^\s*\d+\s*$/.test(s)) return; e.preventDefault(); if (!spread(s)) { const r = F.read(s.slice(0, 400)); EDU.toast(r.bad ? tell(r) : t('e_read', { x: iso(s.trim().slice(0, 24)) })); } });
    box.addEventListener('input', (e) => { let x = e.target; const v = F.plain(x.value), ok = f === 'w' ? WHOLE.test(v) : /^\d*$/.test(v); if (ok && v && start()) { clear(); x = inp(0, 'w'); x.value = v; x.setSelectionRange(v.length, v.length); } const c = L()[i]; fresh = false; if (!ok) { const old = c[f]; x.value = old; if (!spread(v)) { size(x); EDU.toast(t('e_read', { x: iso(v.slice(0, 24)) })); } return; } if (v.replace(/\D/g, '').length > F.DIGITS) { x.value = c[f]; return EDU.toast(t('e_long')); } if (x.value !== v) x.value = v; c[f] = v; size(x); done(); });
    box.addEventListener('click', (e) => { const x = e.target.closest('[data-do]'); if (x) { if (x.dataset.do === 'drop') { L().pop(); return done(true); } if (add(q.ops ? '+' : '')) { done(true); go(i, 'w', true); } return; } const b = e.target.closest('[data-op]'); if (!b) return; const c = L()[Number(b.dataset.op)]; c.op = OPS[(OPS.indexOf(c.op) + 1) % 4]; b.textContent = c.op; b.setAttribute('aria-label', t('op_lab', { x: sign(c.op) })); q.change(); });
    return { draw, press, set: (a, b) => { i = a; f = b; fresh = true; idle = false; } };
  }
  /* one input for a line of text (a whole sum, or one decimal number) with the same keys */
  function Line(q) {
    const e = q.input; let at = null, idle = true; const set = (v, c) => { idle = false; if (v.length > 300) return; e.value = v; at = c; if (document.activeElement === e) e.setSelectionRange(c, c); q.change(v); if (document.activeElement !== e) announce(v); }; e.addEventListener('blur', () => { at = e.selectionEnd; }); e.addEventListener('input', () => { idle = false; q.change(e.value); });
    /* the example is marked when somebody goes into it, so that typing writes over it */
    let held = false; e.addEventListener('pointerdown', () => { held = document.activeElement === e; }); e.addEventListener('click', () => { if (!held && q.first()) e.select(); }); e.addEventListener('focus', () => { if (q.first()) e.select(); });
    return { press(k) {
      const foc = document.activeElement === e, v = e.value, a = foc ? e.selectionStart : at === null ? v.length : Math.min(at, v.length), b = foc ? e.selectionEnd : a; if ((/^\d$/.test(k) || k === '.') && !foc && (q.first() || (idle && at === null))) return set(k, 1); if (k === 'C') return set('', 0); if (k === '⌫') { if (!v) return; const x = a === b ? Math.max(0, a - 1) : a; return set(v.slice(0, x) + v.slice(b), x); }
      if (k === 'left') { const x = Math.max(0, a - 1); at = x; if (foc) e.setSelectionRange(x, x); return; } if (k === 'rep') { const m = /\d*[.,]\d*(?:\(\d*\)?)?$/.exec(v.slice(0, b)), x = m && cycle(m[0].replace(',', '.')); if (!x) return EDU.toast(t('e_rep')); return set(v.slice(0, m.index) + x + v.slice(b), m.index + x.length); }
      if (k === '±') { const s = /^\s*[-−]/.test(v) ? v.replace(/^\s*[-−]\s*/, '') : '−' + v; return set(s, s.length); } const s = k === 'next' ? ' ' : k; set(v.slice(0, a) + s + v.slice(b), a + s.length); } };
  }
  /* the keys. They never take the cursor out of a box */
  const KEY = { '÷': 'k_div', '×': 'k_mul', '−': 'k_sub', '+': 'k_add', '(': 'k_open', ')': 'k_close', '⌫': 'k_del', C: 'k_ac', '±': 'k_neg', '.': 'k_dot', '/': 'k_bar', rep: 'k_rep', left: 'k_left' };
  function pad(id, keys, press) {
    $(id).replaceChildren(...keys.split(' ').map((k) => { const n = k === 'next' ? t('next') : k === 'space' ? t('key_space') : null, face = k === 'rep' ? sp('no-i18n', '0.', sp('rep', '3')) : k === 'left' ? '←' : k === '/' ? sp('fc-slash', sp('', ''), sp('', '')) : n || k; return el('button', { type: 'button', class: 'fc-k' + (/^\d$/.test(k) ? '' : n ? ' wide' : OPS.includes(k) ? ' o' : ' s'), 'data-k': k, 'aria-label': n || (KEY[k] ? t(KEY[k]) : k) }, n ? face : typeof face === 'string' ? el('span', { 'aria-hidden': 'true', text: face }) : (face.setAttribute('aria-hidden', 'true'), face)); }));
    $(id).onpointerdown = (e) => e.preventDefault(); $(id).onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k === 'space' ? 'next' : b.dataset.k); };
  }

  /* ---- calculate ---- */
  let NOW = null;
  const example = () => { if (S.ex) { S.ex = false; $('c-ex').classList.add('done'); $('c-ex').setAttribute('aria-hidden', 'true'); } if (/^#sum=/.test(location.hash)) try { history.replaceState(history.state, '', location.href.split('#')[0]); } catch (e) { } };
  function calc() {
    const boxes = S.mode === 'boxes', src = boxes ? (S.sum.every(isBlank) ? '' : sumText(S.sum)) : S.line, r = (boxes && src && halves(S.sum)) || F.read(src), W = r.bad ? r : F.solve(r.tree), out = $('c-out'); NOW = null;
    $('c-read').hidden = boxes || !!r.bad; if (!boxes && !r.bad) { const list = F.flat(r.tree); $('c-read').replaceChildren(el('small', { text: t('read_as') }), line([list])); if (r.notes.length) $('c-read').append(el('small', { class: 'fc-left', text: t('left_right', { x: iso(r.notes[0]) }) })); }
    if (W.bad) { problem(out, W); $('c-rep').hidden = true; $('c-work').hidden = true; if (!W.soft) announce(tell(W)); return; }
    $('c-rep').hidden = !answer(out, W.v); $('c-work').hidden = false; work($('c-steps'), W); const sum = F.text(W.given.eq[0]), ans = F.one(F.mixed(W.v)); NOW = { sum, ans, W, head: sum === ans ? sum : sum + ' = ' + ans }; announce(t('answer_label') + ': ' + spoken(F.mixed(W.v)));
  }
  const C = Cells({ box: $('c-boxes'), get: () => S.sum, ops: true, min: 2, max: F.MANY, first: () => S.ex, change: () => { example(); keep(); calc(); } });
  const T = Line({ input: $('c-line'), first: () => S.ex, change: (v) => { S.line = v.slice(0, 400); example(); keep(); calc(); } });
  function mode() {
    if (!S.ex) $('c-ex').hidden = true;
    const b = S.mode === 'boxes'; $('c-inbox').hidden = !b; $('c-inline').hidden = b; [...$('c-mode').children].forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.m === S.mode)));
    pad('c-pad', b ? '7 8 9 ÷ ( ⌫ 4 5 6 × ) C 1 2 3 − ± rep 0 . / + next' : '7 8 9 ÷ ( ⌫ 4 5 6 × ) C 1 2 3 − left rep 0 . / + space', b ? C.press : T.press); if (b) C.draw(); else $('c-line').value = S.line;
  }
  $('c-mode').onclick = (e) => {
    const b = e.target.closest('[data-m]'), m = b && b.dataset.m; if (!m || m === S.mode) return;
    if (m === 'line') { const r = F.read(sumText(S.sum)); S.line = S.sum.every(isBlank) ? '' : r.bad ? sumText(S.sum) : F.text(F.flat(r.tree)); } else { const r = F.read(S.line); if (r.bad === 'empty') S.sum = [blank(), blank()]; else { const c = !r.bad && toCells(F.flat(r.tree)); if (!c) return EDU.toast(r.bad ? tell(r) : t('no_fit')); while (c.length < 2) c.push(blank()); S.sum = c; } C.set(0, 'w'); }
    S.mode = m; keep(); mode(); calc();
  };
  /* a link that opens this sum again: #sum=2_1/3:4/5 */
  const link = (s) => EDU.shareUrl().split('#')[0] + '#sum=' + encodeURIComponent(s.replace(/ ([+−×÷]) /g, '$1').replace(/ /g, '_').replace(/−/g, '-').replace(/×/g, 'x').replace(/÷/g, ':')).replace(/%2F/g, '/').replace(/%3A/g, ':').replace(/%2B/g, '+').replace(/\(/g, '%28').replace(/\)/g, '%29');
  function opened() { const m = /^#sum=(.+)/.exec(location.hash); if (!m) return false; let s = ''; try { s = decodeURIComponent(m[1]).replace(/_/g, ' ').slice(0, 300); } catch (e) { return false; } const r = F.read(s); if (r.bad) return false; const list = F.flat(r.tree), c = toCells(list); S.line = F.text(list); if (c) { while (c.length < 2) c.push(blank()); S.sum = c; S.mode = 'boxes'; } else S.mode = 'line'; S.ex = false; S.view = 'v_calc'; return true; }
  $('c-copy').onclick = () => NOW && EDU.copy(asText(NOW.head, NOW.W));
  $('c-share').onclick = () => { if (!NOW) return; const url = link(NOW.sum), touch = window.matchMedia && matchMedia('(pointer: coarse)').matches; if (navigator.share && touch) navigator.share({ title: NOW.head, text: NOW.head, url }).catch(() => { }); else EDU.copy(NOW.head + '\n' + url); };
  const paper = (...k) => { $('sheet').replaceChildren(...k); document.body.classList.add('fc-paper'); setTimeout(() => window.print(), 60); };
  window.addEventListener('afterprint', () => document.body.classList.remove('fc-paper')); const foot = () => el('p', { class: 'foot', text: t('app_title') + ' · ' + t('brand') });
  const printWork = (N) => { const box = el('div'); work(box, N.W); paper(el('div', { class: 'one' }, el('h2', { text: t('working') }), box, foot())); };
  $('c-print').onclick = () => NOW && printWork(NOW);

  /* ---- simplify ---- */
  let SI = null;
  function simp() {
    const c = S.simp[0], r = isBlank(c) ? { bad: 'empty', soft: true } : halves(S.simp) || F.read(cellText(Object.assign({}, c, { open: 0, close: 0 }))), W = r.bad ? r : F.solve(r.tree); SI = null; if (W.bad) { problem($('s-out'), W); $('s-work').hidden = true; $('s-rep').hidden = true; return; }
    $('s-rep').hidden = !answer($('s-out'), W.v); $('s-work').hidden = false; work($('s-steps'), W); const a = F.text(W.given.eq[0]), b = F.one(F.mixed(W.v)); SI = { W, head: a === b ? a : a + ' = ' + b }; announce(t('answer_label') + ': ' + spoken(F.mixed(W.v)));
  }
  const Q = Cells({ box: $('s-boxes'), get: () => S.simp, min: 1, max: 1, first: () => S.ex2.simp, change: () => { S.ex2.simp = false; keep(); simp(); } });
  $('s-copy').onclick = () => SI && EDU.copy(asText(SI.head, SI.W)); $('s-print').onclick = () => SI && printWork(SI);

  /* ---- decimal to fraction ---- */
  let DE = null;
  function decimal() {
    const r = F.readDec(S.dec), W = r.bad ? r : F.fromDecimal(r.a); DE = null; $('d-if').hidden = true; $('d-read').hidden = !!r.bad || !r.a.r; $('d-work').hidden = !!W.bad || !W.steps.length; if (W.bad) return problem($('d-out'), W); if (r.a.r) $('d-read').replaceChildren(val([r.a]), ' = ', el('span', { text: (r.a.neg ? '−' : '') + r.a.i + '.' + r.a.f + r.a.r.repeat(Math.max(2, Math.ceil(4 / r.a.r.length))) + '…' }));
    answer($('d-out'), W.v, true); if (!W.steps.length) $('d-out').querySelector('.fc-go').remove(); work($('d-steps'), Object.assign({}, W, { given: r.a.r ? null : W.given })); const a = F.one(r.a), b = F.one(F.mixed(W.v)); DE = { W, head: a === b ? a : a + ' = ' + b }; const g = F.guess(r.a); announce(t('answer_label') + ': ' + spoken(F.mixed(W.v)));
    if (g) { const m = F.mixed(g), x = F.decimal(g), s = F.one(x); $('d-if').hidden = false; $('d-if').replaceChildren(el('p', { text: t('d_if', { a: iso(F.one(r.a)), x: iso(s) }) }), el('button', { class: 'btn', type: 'button', id: 'd-use', 'data-x': s, onclick: () => { S.dec = s; $('d-in').value = s; keep(); decimal(); $('d-in').focus({ preventScroll: true }); } }, el('span', { class: 'fc-m no-i18n' }, val([x, '=', m])))); }
  }
  const D = Line({ input: $('d-in'), first: () => S.ex2.dec, change: (v) => { S.ex2.dec = false; S.dec = v.slice(0, 60); keep(); decimal(); } });
  $('d-copy').onclick = () => DE && EDU.copy(asText(DE.head, DE.W)); $('d-print').onclick = () => DE && printWork(DE);

  /* ---- in order ---- */
  let OR = null;
  function order() {
    const full = S.list.filter((c) => !isBlank(c)), h = halves(full); let bad = h; const atoms = []; OR = null;
    if (!bad) for (const c of full) { const r = F.read(cellText(Object.assign({}, c, { open: 0, close: 0 }))); if (r.bad) { bad = r; break; } const a = F.alone(r.tree); if (!a || a.k !== 'num') { bad = { bad: 'read', at: cellText(c) }; break; } atoms.push(a.a); }
    $('o-work').hidden = true; if (bad) return problem($('o-out'), bad); if (atoms.length < 2) return $('o-out').replaceChildren(el('p', { class: 'fc-hint', text: t('e_two') }));
    const R = F.order(atoms, S.down), W = { given: null, steps: R.steps }, head = F.text(R.line); $('o-out').replaceChildren(el('div', { class: 'fc-big' }, lead(), el('small', { text: t(S.down ? 'sort_desc' : 'sort_asc') }), el('div', { class: 'fc-val mid no-i18n', 'data-t': head }, val(R.line)))); $('o-work').hidden = false; work($('o-steps'), W); OR = { W, head, line: R.line }; announce(aloud(R.line));
  }
  const O = Cells({ box: $('o-boxes'), get: () => S.list, min: 2, max: ORDER, first: () => S.ex2.list, change: () => { S.ex2.list = false; keep(); order(); } });
  $('o-dir').onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b) return; S.down = b.dataset.d === '1'; keep(); dir(); order(); }; const dir = () => [...$('o-dir').children].forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.d === '1') === S.down)));
  $('o-copy').onclick = () => OR && EDU.copy(asText(OR.head, OR.W)); $('o-print').onclick = () => { if (OR) { const box = el('div'); work(box, OR.W); paper(el('div', { class: 'one' }, el('h2', { text: t('st_sorted') }), line([OR.line]), box, foot())); } };

  /* ---- the practice sheet ---- */
  const kindName = (k) => t({ mul: 'k_mul', div: 'k_div', madd: 'p_madd', mmul: 'p_mmul', mix: 'mode_mixed' }[k]), sums = () => F.sheet(S.kind, S.lv, S.seed, SUMS), question = (s) => F.flat(F.read(s.q).tree);
  function practice() { const list = sums(); $('w-list').replaceChildren(...list.map((s) => el('li', {}, line([question(s), ...(S.ans ? [[F.mixed(s.v)]] : [])], false, S.ans ? 'has' : '')))); $('w-ans').checked = S.ans; }
  const options = (id, list, v) => { $(id).replaceChildren(...list.map(([k, w]) => el('option', { value: String(k), text: w }))); $(id).value = String(v); };
  $('w-kind').onchange = () => { S.kind = pick($('w-kind').value, KINDS, 'mul'); keep(); practice(); }; $('w-level').onchange = () => { S.lv = Number($('w-level').value); keep(); practice(); }; $('w-new').onclick = () => { S.seed = EDU.randInt(1, 999999); keep(); practice(); }; $('w-ans').onchange = () => { S.ans = $('w-ans').checked; keep(); practice(); };
  $('w-print').onclick = () => { const list = sums(), head = t('p_title') + ' · ' + kindName(S.kind) + ' · ' + t(LEVELS[S.lv]); paper(el('div', { class: 'one' }, el('h2', { text: head }), el('div', { class: 'who' }, el('span', { text: t('col_name') + ':' }), el('span', { text: t('c_date') + ':' })), el('p', { class: 'how', text: t('p_how') }), el('ol', { class: 'sums' }, ...list.map((s) => el('li', {}, line([question(s)])))), foot()), el('div', { class: 'key' }, el('h2', { text: t('ws_answers') + ' · ' + head }), el('ol', { class: 'sums' }, ...list.map((s) => el('li', {}, line([question(s), [F.mixed(s.v)]]))))));  };

  /* ---- all words again after a change of language ---- */
  function draw() {
    $('c-ex').hidden = !S.ex; mode(); calc(); pad('s-pad', '7 8 9 ⌫ 4 5 6 C 1 2 3 ± 0 . / next', Q.press); Q.draw(); simp(); pad('d-pad', '7 8 9 ⌫ 4 5 6 C 1 2 3 ± 0 . rep', D.press); decimal(); pad('o-pad', '7 8 9 ⌫ 4 5 6 C 1 2 3 ± 0 . / next', O.press); O.draw(); dir(); order();
    options('w-kind', KINDS.map((k) => [k, kindName(k)]), S.kind); options('w-level', LEVELS.map((k, i) => [i, t(k)]), S.lv); practice(); clearTimeout(hush);
  }
  opened(); $('d-in').value = S.dec; EDU.onLang(draw); draw(); if (S.view !== 'v_calc') EDU.pane.view(S.view);
  window.addEventListener('hashchange', () => { if (opened()) { mode(); calc(); $('c-ex').hidden = true; EDU.pane.view('v_calc'); } });
  const part = EDU.part({ calculate: 'v_calc', simplify: 'r_simp', decimal: 'v_dec', order: 'st_sorted', practice: 'v_sheet' });        /* a part by its address */
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.edu-views [data-view]'); if (b) { S.view = b.getAttribute('data-view'); keep(); part.leave(S.view); } });
  window.__appTest = { S: () => S, now: () => NOW, solve: (s) => { const r = F.read(s); return r.bad ? r : F.solve(r.tree); }, aloud, sums, link, cycle, toCells, sumText };
})();
