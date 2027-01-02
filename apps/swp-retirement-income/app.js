/* SWP & Retirement Calculator (apps/swp-retirement-income): the page. The sums are in engine.js (window.SWP). Nothing leaves this device.
   It is arithmetic, never advice: no fund names, no suggested rates, no "safe" percentages, never "for ever". See the specification before adding anything. */
(function () {
  'use strict';
  const M = window.SWP, SLUG = 'swp-retirement-income', store = EDU.store(SLUG), OUT = !!EDU.abroad, KEY = OUT ? 's_' + EDU.region.cur : 's', el = EDU.el, $ = (i) => document.getElementById(i), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  EDU.init({ slug: SLUG, title: 'app_title', waKey: 'shell_wa_tool', paper: true });
  const iso = (x) => '\u2066' + x + '\u2069', bare = (s) => String(s).replace(/[\u2066-\u2069]/g, ''), t = EDU.t;

  /* ---- the boxes. kind: money, pct (from, to), years (from, to) ---- */
  const F = { s: { k: 'f_save', money: 1 }, w: { k: 'f_w', money: 1 }, y: { k: 'f_years', lo: 1, hi: 60 }, g: { k: 'f_rise', lo: 0, hi: 30, pct: 1 }, r: { k: 'f_rate', lo: 0, hi: 30, pct: 1 },
    a: { k: 'g_start', money: 1 }, b: { k: 'g_end', money: 1 }, n: { k: 'g_years', lo: 0.1, hi: 100 }, p: { k: 'g_rate', lo: -90, hi: 100, pct: 1 } };
  const ASK = { lasts: 'swgr', monthly: 'sygr', needed: 'wygr' }, FIND = { b: 'anp', r: 'abn', n: 'abp', a: 'bnp' }, MAX = 1e13, TOP = 1e15;
  const EXAMPLE = OUT ? { s: EDU.sample(1e7), w: EDU.sample(5e4), y: 25, g: 2.5, r: 5, a: EDU.sample(2e5), b: EDU.sample(2e5) * 2, n: 10, p: 5 } : { s: 5000000, w: 30000, y: 25, g: 6, r: 8, a: 100000, b: 200000, n: 10, p: 8 };

  /* ---- what is remembered: numbers, cleaned when they are read ---- */
  function build(x) {
    x = x && typeof x === 'object' ? x : {}; const v = x.v && typeof x.v === 'object' && x.ex === false ? x.v : EXAMPLE, V = {};
    Object.keys(F).forEach((k) => { const n = v[k]; V[k] = typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= MAX && (n >= 0 || k === 'p') ? n : v === EXAMPLE || n === undefined ? EXAMPLE[k] : null; });
    return { q: ASK[x.q] || x.q === 'growth' ? x.q : 'lasts', u: FIND[x.u] ? x.u : OUT ? 'r' : 'b', ex: x.ex !== false, v: V };
  }
  let S = build(store.get(KEY, null)), Q = S.q, U = S.u, tab = 'plan', undo = null, part = null, R = null;        /* Q and U: what is on the screen; an address (#cagr) shows its part without changing what was chosen before */
  const keep = () => store.set(KEY, S);

  /* ---- numbers in and out ---- */
  const NF = {}, nf = (v, d) => (NF[d || 0] || (NF[d || 0] = new Intl.NumberFormat(EDU.tag, { maximumFractionDigits: d || 0 }))).format(v);
  const UNIT = { k: 1e3, thousand: 1e3, l: 1e5, lac: 1e5, lakh: 1e5, lakhs: 1e5, m: 1e6, mn: 1e6, million: 1e6, cr: 1e7, crore: 1e7, crores: 1e7, b: 1e9, bn: 1e9, billion: 1e9 }, ZERO = [0x660, 0x6F0, 0x966, 0x9E6, 0xA66, 0xAE6, 0xB66, 0xBE6, 0xC66, 0xCE6, 0xD66];
  /* a number as people type it: "50,00,000", "50L", "1.5 crore", "६.५", where people write 12,50 also that. null = empty, NaN = not a number */
  function read(raw, money) {
    let s = String(raw).replace(/\p{Nd}/gu, (c) => { const n = c.codePointAt(0), z = ZERO.find((q) => n >= q && n <= q + 9); return z ? String(n - z) : c; }).toLowerCase().split(EDU.region.s.toLowerCase()).join('').replace(/[\s'’_%₹$€£¥\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[\u2212\u2013]/g, '-').replace('\u066b', '.');
    if (!s) return null; let mul = 1; const m = /^(.*\d\.?)([^\d.,]+)$/.exec(s);
    if (m) { const w = m[2], own = [['w_k', 1e3], ['w_l', 1e5], ['w_cr', 1e7]].find((x) => bare(t(x[0], { n: '' })).trim().toLowerCase() === w); if (!money || !(own || UNIT[w])) return NaN; mul = own ? own[1] : UNIT[w]; s = m[1]; }
    if (EDU.region.k && money && /^\d{1,3}(\.\d{3})+(,\d*)?$/.test(s)) s = s.replace(/\./g, ''); if (!s.includes('.') && /^-?\d+,\d{1,2}$/.test(s) && (EDU.region.k || !money || mul > 1)) s = s.replace(',', '.');
    s = s.replace(/,/g, ''); return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) * mul : NaN;
  }
  const show = (k, v) => (v === null || Number.isNaN(v) ? '' : F[k].money ? nf(v, 2) : new Intl.NumberFormat(EDU.tag, { maximumFractionDigits: 4, useGrouping: false }).format(v));
  /* an amount without its sign; whole, because nobody plans 20 years to the paisa; very big ones in crore or billion */
  function num(v) { const a = Math.abs(v), x = a >= 1e12 ? (OUT ? nf(a / 1e9, 1) + ' billion' : bare(t('w_cr', { n: nf(a / 1e7) }))) : a < 100 && Math.abs(a - Math.round(a)) > 0.004 ? nf(a, 2) : nf(Math.round(a)); return (v < 0 && x !== '0' ? '\u2212' : '') + x; }
  const cash = (v) => { const x = num(v); return iso(x[0] === '\u2212' ? '\u2212' + EDU.cur + x.slice(1) : EDU.cur + x); }, pct = (v) => iso((v < 0 ? '\u2212' : '') + nf(Math.abs(v), 2) + '%');
  function words(v) {
    if (!(v >= 1000)) return ''; if (OUT) return v >= 1e9 ? nf(v / 1e9, 2) + ' billion' : v >= 1e6 ? nf(v / 1e6, 2) + ' million' : nf(v / 1e3, 2) + ' thousand';
    return v >= 1e7 ? t('w_cr', { n: nf(v / 1e7, 2) }) : v >= 1e5 ? t('w_l', { n: nf(v / 1e5, 2) }) : t('w_k', { n: nf(v / 1e3, 2) });
  }
  function short(v) {
    if (v < 1000) return EDU.cur + nf(v, 1); if (v >= 1e12) return EDU.cur + num(v); if (OUT) return EDU.cur + (v >= 1e9 ? nf(v / 1e9, 1) + 'B' : v >= 1e6 ? nf(v / 1e6, 1) + 'M' : nf(v / 1e3, 1) + 'K');
    return EDU.cur + bare(v >= 1e7 ? t('s_cr', { n: nf(v / 1e7, 2) }) : v >= 1e5 ? t('s_l', { n: nf(v / 1e5, 1) }) : t('s_k', { n: nf(v / 1e3, 1) }));
  }
  const some = (key, n) => (n === 1 ? t(key + '_1') : t(key + '_n', { n: iso(nf(n)) }));
  function time(months) { const y = Math.floor(months / 12), m = months % 12; return [y ? some('year', y) : '', m || !y ? some('month', m) : ''].filter(Boolean).join(' '); }
  /* the calendar month of the n-th payment, the first one is this month */
  function until(n) { const d = new Date(); return t('a_until', { m: new Date(d.getFullYear(), d.getMonth() + n - 1, 1).toLocaleDateString(EDU.langInfo(EDU.lang).tag, { month: 'long', year: 'numeric', numberingSystem: 'latn' }) }); }

  /* ---- reading the boxes ---- */
  const asked = () => (Q === 'growth' ? FIND[U] : ASK[Q]).split('');
  function check() {
    const v = {}, bad = {}; let msg = '', gap = false; const err = (k, text) => { bad[k] = 1; msg = msg || t(F[k].k) + ': ' + text; };
    asked().forEach((k) => {
      const f = F[k], x = read($('f-' + k).value, f.money); v[k] = x; if (x === null || (x === 0 && f.money)) { gap = true; return; }
      if (Number.isNaN(x) || (f.money && x < 0)) err(k, t('e_num')); else if (f.money ? x > MAX : false) err(k, t('e_big')); else if (!f.money && (x < f.lo || x > f.hi)) err(k, t('e_rng', { a: iso(nf(f.lo, 1).replace('-', '\u2212')), b: iso(nf(f.hi)) }));
    });
    if (!msg && !gap && Q === 'lasts' && v.w > v.s) { bad.w = 1; msg = t('e_first'); }
    return { v, bad, msg: msg || (gap ? t('e_fill') : ''), ok: !msg && !gap };
  }

  /* ---- the answer ---- */
  function solve(v) {
    if (Q === 'growth') {
      const o = { find: U, a: v.a, b: v.b, y: v.n, r: v.p }, x = M.grow(o); if (x === null) return { msg: t('g_never') }; if (!Number.isFinite(x) || (U !== 'n' && Math.abs(x) > TOP)) return { msg: t('e_big') }; o[{ a: 'a', b: 'b', r: 'r', n: 'y' }[U]] = x;
      const rows = [], at = (n) => o.a * Math.pow(1 + o.r / 100, n), whole = Math.floor(o.y + 1e-9); for (let i = 1; i <= whole; i++) rows.push({ y: i, x: i, gain: at(i) - at(i - 1), left: at(i) }); if (o.y - whole > 1e-6) rows.push({ y: Math.round(o.y * 100) / 100, x: o.y, gain: o.b - at(whole), left: o.b });
      return { grow: o, rows, start: o.a };
    }
    const o = { save: v.s, w: v.w, rise: v.g, rate: v.r, months: Math.round((v.y || 0) * 12) }, p = Q === 'lasts' ? M.run(o) : Q === 'monthly' ? M.monthly(o) : M.needed(o); if (Q === 'monthly') o.w = p.w; if (Q === 'needed') o.save = p.save;
    if (o.save > TOP) return { msg: t('e_big') }; const mark = (l) => l.rows.forEach((r) => { r.x = ((r.y - 1) * 12 + r.n) / 12; }), b = M.badStart(o, p); mark(p); if (!b.short) mark(b);
    return { o, plan: p, bad: b, rows: p.rows, start: o.save };
  }
  const P = (cls, text) => el('p', { class: cls, text }), sub = (text) => P('sw-sub', text), quiet = (text) => P('sw-sub sw-quiet', text);
  /* [label, big answer, lines below], and the same for the bad start */
  function texts() {
    if (R.grow) { const g = R.grow, x = g.b / g.a, L = { b: ['g_end', cash(g.b)], a: ['g_start', cash(g.a)], r: ['g_rate', pct(g.r)], n: ['g_years', time(Math.ceil(g.y * 12 - 1e-6))] }[U]; return { head: t(L[0]), big: L[1], lines: [U === 'a' || U === 'b' ? words(g[U]) : '', t('gain') + ': ' + cash(g.b - g.a), t('g_x', { x: iso(x < 1 ? String(+x.toPrecision(3)) : nf(x, 2)) })].filter(Boolean) }; }
    const p = R.plan, b = R.bad, T = { head: t({ lasts: 'a_lasts', monthly: 'a_month', needed: 'a_need' }[Q]), more: [] };
    if (Q === 'lasts') { T.big = p.over ? t('a_over') : time(p.months); T.lines = p.over ? [t('a_left', { a: cash(p.left) })] : [until(p.months), p.last ? t('a_last', { a: cash(p.last) }) : ''].filter(Boolean); }
    else { T.big = cash(Q === 'monthly' ? R.o.w : R.o.save); T.lines = [Q === 'needed' ? words(R.o.save) : '', time(p.months) + ' · ' + until(p.months)].filter(Boolean); }
    if (p.rows.length > 1 && R.o.rise) T.more.push(t('a_end', { a: cash(p.end) })); T.more.push(t('a_all', { a: cash(p.out) }));
    T.bad = b.short ? { big: '', line: t('b_short') } : { big: b.over ? t('a_over') : time(b.months), line: t('b_say', { q: pct(b.q), n: iso(b.N) }) }; return T;
  }
  let saying = 0;
  /* for a screen reader: one sentence, when the typing has stopped */
  function say(text) { clearTimeout(saying); saying = setTimeout(() => { if ($('say').textContent !== text) $('say').textContent = text; }, 900); }
  function draw() {
    const c = check(); asked().forEach((k) => { const i = $('f-' + k); if (c.bad[k]) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); }); $$('.sw-w[id]').forEach((e) => { const x = read($('f-' + e.id.slice(2)).value, true); e.textContent = x === null || Number.isNaN(x) || x > MAX ? '' : words(x); });
    R = c.ok ? solve(c.v) : { msg: c.msg }; const m = $('msg'), text = R.msg || ''; m.hidden = !text; if (m.textContent !== text) m.textContent = text; $('out').hidden = $('rule').hidden = $('years').hidden = !!text; if (text) { R = null; say(''); return; }
    const T = texts(); $('out').replaceChildren(P('sw-lab', T.head), P('sw-big', T.big), ...T.lines.map(sub), ...(T.more || []).map(quiet), ...(T.bad ? [el('div', { class: 'sw-bad' }, P('sw-lab', t('b_h')), T.bad.big ? P('sw-mid', T.bad.big) : null, quiet(T.bad.line))] : []));
    $('rule').textContent = t(R.grow ? 'g_rule' : 'rule'); say(T.head + ': ' + T.big + (R.grow ? '' : ' · ' + T.lines.join(' · ')) + (T.bad ? ' · ' + (T.bad.big ? t('b_h') + ': ' + T.bad.big : T.bad.line) : '')); years();
  }

  /* ---- year by year: the chart and the table ---- */
  const both = () => !!(R.bad && !R.bad.short), points = (l) => [[0, R.start]].concat(l.rows.map((r) => [r.x, r.left]));
  const key = () => (both() ? [el('span', {}, el('i'), t('plan')), el('span', {}, el('i', { class: 'b' }), t('bad'))] : []);
  const pen = document.createElement('canvas').getContext('2d'), wide = (s) => { pen.font = '12px ' + getComputedStyle(document.body).fontFamily; return pen.measureText(s).width; };
  let G = null;
  function chart(W, H) {
    const NS = 'http://www.w3.org/2000/svg', n = (tag, a, text) => { const e = document.createElementNS(NS, tag); Object.keys(a).forEach((k) => e.setAttribute(k, a[k])); if (text !== undefined) e.textContent = text; return e; };
    const A = points(R), B = both() ? points(R.bad) : null, end = Math.max(A[A.length - 1][0], B ? B[B.length - 1][0] : 0), top = Math.max(...A.concat(B || []).map((q) => q[1])), raw = top / 3, ten = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 2.5, 5, 10].find((x) => x * ten >= raw * 0.8) * ten;
    const marks = []; for (let v = 0; v <= top * 1.001; v += step) marks.push(v); const names = marks.map(short), left = Math.min(W * 0.34, Math.max(...names.map(wide)) + 10), up = 12, low = 40, X = (x) => left + (x / end) * (W - left - 10), Y = (v) => up + (1 - v / Math.max(top, marks[marks.length - 1])) * (H - up - low);
    const s = n('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'sw-ch', role: 'img', 'aria-label': t(R.grow ? 'grow_h' : 'ch') }), path = (l) => l.map((q, i) => (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('');
    marks.forEach((v, i) => s.append(n('line', { class: 'g', x1: left, x2: W - 10, y1: Y(v), y2: Y(v) }), n('text', { x: left - 7, y: Y(v) + 4, 'text-anchor': 'end' }, names[i])));
    const gap = [1, 2, 5, 10, 20, 25].find((g) => end / g <= 8) || 50; for (let x = 0; x <= end + 1e-9; x += gap) s.append(n('text', { x: X(x), y: H - low + 17, 'text-anchor': 'middle' }, String(x))); s.append(n('text', { x: (left + W - 10) / 2, y: H - 5, 'text-anchor': 'middle' }, t('th_y')));
    s.append(n('path', { class: 'a', d: path(A) + 'L' + X(A[A.length - 1][0]).toFixed(1) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z' }), n('path', { class: 'p', d: path(A) })); if (B) s.append(n('path', { class: 'b', d: path(B) })); const cross = n('line', { class: 'x', y1: up, y2: H - low, x1: 0, x2: 0, visibility: 'hidden' }); s.append(cross);
    return { svg: s, X, end, W, cross, A, B };
  }
  function point(e) {
    if (!G) return; const box = $('chart').getBoundingClientRect(), at = ((e.clientX - box.left) / box.width) * G.W, list = [...new Set(G.A.concat(G.B || []).map((q) => q[0]))], x = list.reduce((a, b) => (Math.abs(G.X(b) - at) < Math.abs(G.X(a) - at) ? b : a)), of = (l) => { const q = l.find((k) => Math.abs(k[0] - x) < 1e-6); return q ? q[1] : x > l[l.length - 1][0] ? 0 : null; };
    const row = (l, cls, name) => { const v = of(l); return v === null ? null : el('p', {}, el('i', { class: cls }), el('b', { text: cash(v) }), name ? el('span', { text: name }) : null); }; let tip = $('tip'); if (!tip) $('chart').append(tip = el('div', { id: 'tip', class: 'no-i18n', 'aria-hidden': 'true' })); tip.dir = document.documentElement.dir;
    tip.replaceChildren(...[el('p', { text: t('th_y') + ' ' + iso(nf(x, 2)) }), row(G.A, '', G.B ? t('plan') : ''), G.B ? row(G.B, 'b', t('bad')) : null].filter(Boolean)); G.cross.setAttribute('x1', G.X(x)); G.cross.setAttribute('x2', G.X(x)); G.cross.setAttribute('visibility', 'visible');
    const px = (G.X(x) / G.W) * box.width, w = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(box.width - w, px + (px > box.width / 2 ? -w - 10 : 10))) + 'px';
  }
  const away = () => { const tip = $('tip'); if (tip) tip.remove(); if (G) G.cross.setAttribute('visibility', 'hidden'); };
  ['pointerenter', 'pointermove'].forEach((n) => $('chart').addEventListener(n, point)); $('chart').addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') away(); }); document.addEventListener('scroll', away, { passive: true });

  /* rows of numbers that add up as they stand: growth is what is missing between the two ends */
  const heads = (more) => (R.grow ? [t('th_y'), t('gain'), t('th_amt')] : [t('th_y'), t('th_m'), t('th_out'), t('gain'), t('th_left')].concat(more ? [t('th_left') + ' (' + t('bad') + ')'] : []));
  function cells(l, more) { let was = Math.round(R.start); return l.rows.map((r, i) => { const now = Math.round(r.left), out = Math.round(r.out || 0), gain = now - was + out; was = now; const other = more && more.rows[i]; return R.grow ? [nf(r.y, 2), num(Math.abs(r.left) < 100 ? r.gain : gain), num(r.left)] : [nf(r.y), num(r.w), num(out), num(gain), num(r.left)].concat(more ? [num(other ? other.left : 0)] : []); }); }
  const table = (box, head, rows, hide) => box.replaceChildren(hide ? el('caption', { class: 'sr', text: hide }) : '', el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { scope: 'col', text: h })))), el('tbody', {}, ...rows.map((r) => el('tr', {}, ...r.map((c, i) => el(i ? 'td' : 'th', i ? {} : { scope: 'row' }, el('bdi', { dir: 'ltr', text: c })))))));
  const size = () => Math.max(260, Math.round($('chart').clientWidth || 320));
  function years() {
    $('ch-h').textContent = t(R.grow ? 'grow_h' : 'ch'); $('key').replaceChildren(...key()); $('key').hidden = $('which').hidden = !both(); if (!both()) tab = 'plan'; $$('#which button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === tab))); const W = size(); G = chart(W, W > 560 ? 260 : 210); $('chart').replaceChildren(G.svg);
    table($('tab'), heads(), cells(tab === 'bad' ? R.bad : R), t(tab === 'bad' ? 'bad' : R.grow ? 'grow_h' : 'plan'));
  }
  $$('#which button').forEach((b) => { b.onclick = () => { tab = b.dataset.t; years(); }; });
  let was = 0; window.addEventListener('resize', () => { if (R && size() !== was) { was = size(); years(); } });

  /* ---- on paper, as a table, as text ---- */
  const given = () => asked().map((k) => { const x = read($('f-' + k).value, F[k].money); return [t(F[k].k), F[k].money ? cash(x) : F[k].pct ? pct(x) : iso(nf(x, 2))]; });
  const told = () => { const T = texts(); return [T.head + ': ' + T.big].concat(T.lines, T.more || [], T.bad ? [(T.bad.big ? t('b_h') + ': ' + T.bad.big + '. ' : '') + T.bad.line] : []); };
  function sheet() {
    if (!R) { $('sheet').replaceChildren(el('h2', { text: t('app_title') }), el('p', { text: t('e_fill') })); return; } const L = told(), box = el('table'), other = both() ? R.bad : null; table(box, heads(!!other), cells(R, other));
    $('sheet').replaceChildren(el('h2', { text: t('app_title') }), el('table', { class: 'in' }, el('tbody', {}, ...given().map(([a, b]) => el('tr', {}, el('td', { text: a }), el('td', { text: b }))))), ...L.map((x, i) => el('p', { class: i ? '' : 'end', text: x })), el('p', { class: 'sw-key' }, ...key()), chart(700, 230).svg, el('p', { text: t('in_rs') }), box, el('p', { text: $('rule').textContent }), el('p', { text: t('no_adv') }));
  }
  window.addEventListener('beforeprint', sheet); $('btn-print').onclick = () => { sheet(); window.print(); };
  $('btn-copy').onclick = () => EDU.copy(bare([t('app_title'), ''].concat(given().map(([a, b]) => a + ': ' + b), '', told(), '', $('rule').textContent, t('no_adv')).join('\n')));
  /* where people write 12,50 their spreadsheet wants ; between the columns */
  function csv() {
    const k = EDU.region.k, x = (v) => { const s = v.toFixed(2); return k ? s.replace('.', ',') : s; }, b = both() ? R.bad.rows : null, head = heads(!!b), rows = R.rows.map((r, i) => (R.grow ? [r.y, x(r.gain), x(r.left)] : [r.y, x(r.w), x(r.out), x(r.gain), x(r.left)].concat(b ? [x(b[i] ? b[i].left : 0)] : [])));
    const cell = (c) => { const s = String(c); return /[",;\n]/.test(s) && !(k && /^-?\d+,\d+$/.test(s)) ? '"' + s.replace(/"/g, '""') + '"' : s; }; return '\ufeff' + [head].concat(rows).map((r) => r.map(cell).join(k ? ';' : ',')).join('\r\n') + '\r\n';
  }
  $('btn-csv').onclick = () => EDU.download('money-year-by-year.csv', csv(), 'text/csv');

  /* ---- the form ---- */
  function form() {
    const on = asked(); $$('#q button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.q === Q))); $$('#find button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.u === U))); $('find-box').hidden = $('more').hidden = Q !== 'growth'; $$('[data-f]').forEach((e) => { e.hidden = !on.includes(e.dataset.f); });
    $('ex').hidden = !S.ex; const b = $('btn-reset'); b.hidden = S.ex && !undo; b.textContent = t(S.ex ? 'undo' : 'reset');
  }
  const fill = () => Object.keys(F).forEach((k) => { $('f-' + k).value = show(k, S.v[k]); });
  const all = () => { form(); draw(); };
  Object.keys(F).forEach((k) => {
    const i = $('f-' + k), f = F[k];
    i.oninput = () => { const x = read(i.value, f.money); S.v[k] = x === null || Number.isNaN(x) || Math.abs(x) > MAX ? null : x; const first = S.ex; S.ex = false; undo = null; S.q = Q; S.u = U; keep(); if (first) form(); draw(); };
    if (f.money) i.onchange = () => { const x = read(i.value, true); if (x !== null && !Number.isNaN(x) && x >= 0 && x <= MAX) i.value = show(k, x); };
  });
  $$('#q button').forEach((b) => { b.onclick = () => { S.q = Q = b.dataset.q; U = S.u; keep(); if (part) part.leave(PART[Q]); all(); }; });
  $$('#find button').forEach((b) => { b.onclick = () => { S.u = U = b.dataset.u; S.q = Q; keep(); if (part) part.leave(null); all(); }; });
  /* back to the example, and back again */
  $('btn-reset').onclick = () => { if (S.ex) { if (undo) { S = undo; undo = null; } } else { undo = S; S = Object.assign(build(null), { q: Q, u: U }); } keep(); fill(); all(); };
  /* a touch on a box marks what is in it, so that the new number replaces it; Enter goes to the next box, after the last one the keyboard closes and the answer is free */
  $('calc').addEventListener('focusin', (e) => { if (e.target.matches && e.target.matches('.sw-in')) e.target.select(); });
  $('calc').addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing || !e.target.matches('.sw-in')) return; const l = $$('.sw-in').filter((x) => x.offsetParent), n = l[l.indexOf(e.target) + 1]; if (n) n.focus(); else e.target.blur(); });

  $$('.cur').forEach((e) => { e.textContent = '(' + EDU.region.s + ')'; }); if (OUT) $('link').href = '../savings-growth/';
  fill(); all(); EDU.onLang(all);
  const PART = { lasts: ['lasts'], monthly: ['monthly'], needed: ['needed'], growth: ['growth'], lumpsum: ['growth', 'b'], cagr: ['growth', 'r'] };
  part = EDU.part(PART, (p) => { Q = p[0]; if (p[1]) U = p[1]; all(); });
  window.__appTest = { get S() { return JSON.parse(JSON.stringify(S)); }, get R() { return R; }, get Q() { return Q; }, get U() { return U; }, read, csv, M, sheet, load: (x) => { S = build(x); Q = S.q; U = S.u; undo = null; fill(); all(); keep(); } };
})();
