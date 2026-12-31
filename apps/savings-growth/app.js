/* Sukanya & Savings Comparison (apps/savings-growth). What was typed stays on this device (EDU.store('savings-growth')). */
(function () {
  'use strict';
  const S = window.SAVE, store = EDU.store('savings-growth'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), MODES = ['cmp', 'ssy', 'ppf'], ICON = { cmp: '⚖️', sip: '🌱', rd: '🗓️', ppf: '📘', ssy: '👧🏽' };
  EDU.init({ slug: 'savings-growth', title: 'app_title', waKey: 'shell_wa_tool' });
  if (EDU.abroad) { window.SAVE_WORLD.start(); EDU.part({ cd: 1 }, window.SAVE_WORLD.cd); return; }        /* another tool outside India: world.js; #cd = one deposit (certificate of deposit) */
  const rs = (n) => '\u2066₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n)) + '\u2069';
  /* amounts are kept by kind (monthly, yearly), rates by way of saving */
  const D = { mode: 'cmp', m: 5000, y: 60000, r_sip: 12, r_rd: 6.7, r_ppf: 7.1, r_ssy: 8.2, years: 15, py: 15, infl: 5, pm: false }, saved = store.get('p', null) || {}, P = {};
  const num = (v) => { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) && n >= 0 && n <= 1e10 ? n : NaN; };
  Object.keys(D).forEach((k) => { const v = saved[k]; P[k] = k === 'mode' ? (MODES.includes(v) ? v : D.mode) : k === 'pm' ? !!v : k === 'py' ? ([15, 20, 25, 30].includes(v) ? v : 15) : v === undefined || Number.isNaN(num(v)) ? D[k] : num(v); });
  const gov = () => P.mode === 'ppf' || P.mode === 'ssy', amountKey = () => (P.mode === 'cmp' || P.pm ? 'm' : 'y');
  const args = () => ({ amount: P[amountKey()], rate: P['r_' + P.mode], years: P.py, monthly: P.pm });

  /* ---------- the form ---------- */
  const field = (key, ...i) => el('label', { class: 'field' }, el('span', { text: t(key) }), ...i);
  function box(k, key, max, step, name) {
    const i = el('input', { id: 'f-' + k, type: 'number', inputmode: 'decimal', min: '0', step: 'any' }), s = el('input', { type: 'range', min: String(step), max: String(max), step: String(step), 'aria-label': name || t(key) }); if (k === 'infl') s.min = '0'; i.value = Number.isNaN(P[k]) ? '' : P[k]; s.value = String(P[k] || 0);
    i.oninput = () => { P[k] = num(i.value); s.value = String(P[k] || 0); draw(); }; s.oninput = () => { P[k] = Number(s.value); i.value = s.value; draw(); }; const f = field(key, i, s); if (name) f.firstChild.textContent = name; f.classList.add('sl'); return f;
  }
  const pick = (k, key, list, on) => { const s = el('select', { id: 'f-' + k }); list.forEach(([v, x]) => s.append(el('option', { value: String(v), text: x }))); s.value = String(P[k]); s.onchange = () => { on(s.value); form(); draw(); $('f-' + k).focus({ preventScroll: true }); }; return field(key, s); };
  function form() {
    const m = P.mode, a = amountKey(), rate = 'r_' + m; $('modes').replaceChildren(...MODES.map((j) => { const b = el('button', { type: 'button', class: 'job', 'data-j': j, 'aria-pressed': String(m === j) }, el('span', { 'aria-hidden': 'true', text: ICON[j] }), el('span', { text: t('j_' + j) })); b.onclick = () => { P.mode = j; form(); draw(); $('modes').querySelector('[data-j="' + j + '"]').focus({ preventScroll: true }); }; return b; }));
    const f = gov() ? [pick('pm', 'how_l', [[false, t('how_y')], [true, t('how_m')]], (v) => { const on = v === 'true'; if (on !== P.pm) { if (on) P.m = Math.round(P.y / 12) || P.m; else P.y = P.m * 12 || P.y; } P.pm = on; })] : [];
    f.push(a === 'm' ? box('m', 'amt_m', gov() ? 12500 : 100000, gov() ? 50 : 500) : box('y', 'amt_y', 150000, 500)); if (m === 'cmp') { ['rd', 'ppf', 'sip'].forEach((k) => f.push(box('r_' + k, 'rate_l', k === 'sip' ? 20 : 12, 0.1, k.toUpperCase() + ' (%)'))); } else f.push(box(rate, 'rate_l', 12, 0.1));
    if (m === 'ppf') f.push(pick('py', 'years_l', [15, 20, 25, 30].map((v) => [v, String(v)]), (v) => { P.py = Number(v); })); else if (m === 'cmp') f.push(box('years', 'years_l', 40, 1)); if (m !== 'cmp') f.push(box('infl', 'infl_l', 12, 0.5));
    $('fields').replaceChildren(...f); $('note').textContent = t('n_' + m);
  }

  /* ---------- the answer ---------- */
  /* the same amount every month in each way */
  function compare() {
    const A = { amount: P.m, years: P.years }, get = (m, rate, more) => S.run(m, Object.assign({}, A, { rate }, more)), long = P.years >= 15, small = P.m * 12 <= S.LIMIT, L = [['cash', t('cash'), '🏠', get('sip', 0)], ['rd', 'RD', ICON.rd, get('rd', P.r_rd)], ['ppf', 'PPF', ICON.ppf, long && small ? get('ppf', P.r_ppf, { monthly: true }) : 0], ['sip', 'SIP', ICON.sip, get('sip', P.r_sip)]];
    const ok = L.every((x) => x[3] !== null) && P.years <= 50; $('bad').hidden = ok; $('cmp').hidden = !ok; if (!ok) return; const top = Math.max(...L.map((x) => (x[3] ? x[3].value : 0)));
    $('cmp').replaceChildren(el('p', { class: 'muted', text: t('paid') + ': ' + rs(L[0][3].value) }), ...L.map(([k, name, icon, r]) => { const bar = el('i', {}, el('i')); if (r) { bar.style.width = r.value / top * 100 + '%'; bar.firstChild.style.width = Math.min(100, r.paid / r.value * 100) + '%'; } return el('div', { class: 'way', 'data-c': k }, el('div', {}, el('span', { text: icon + ' ' + name }), r ? el('b', { text: rs(r.value) }) : ''), r ? bar : el('p', { class: 'muted', text: t(long ? 'ppf_max' : 'ppf_min') })); }));
  }
  function draw() {
    const c = P.mode === 'cmp'; $('cmp').hidden = !c; if (c) { store.set('p', P); $('res').hidden = $('grow').hidden = true; return compare(); }
    store.set('p', P); const r = S.run(P.mode, args()); $('bad').hidden = !!r; $('res').hidden = !r; $('grow').hidden = !r; if (!r) return;
    const end = r.rows[r.rows.length - 1].m, infl = P.infl >= 0 && P.infl <= 50 ? P.infl : 0; $('lim').hidden = !r.over; $('value').textContent = rs(r.value); $('paid').textContent = rs(r.paid); $('gain').textContent = rs(r.gain); $('today').hidden = !infl; $('today').textContent = t('today', { a: rs(S.today(r.value, infl, end)) });
    const share = Math.max(0, Math.min(100, r.paid / r.value * 100)); $('ring').style.setProperty('--p', share.toFixed(2) + '%'); const year = (m) => String(Math.round(m / 12 * 10) / 10), top = Math.max(...r.rows.map((x) => x.value));
    $('bars').replaceChildren(...r.rows.map((x) => { const b = el('i', {}, el('i')); b.style.height = Math.max(1, x.value / top * 100) + '%'; b.firstChild.style.height = Math.min(100, x.paid / x.value * 100) + '%'; return b; })); $('ax').replaceChildren(el('span', { text: year(r.rows[0].m) }), el('span', { text: t('th_y') }), el('span', { text: year(end) })); $('ax').hidden = r.rows.length < 2;
    $('table').replaceChildren(...r.rows.map((x) => el('tr', {}, el('td', { text: year(x.m) }), el('td', { text: rs(x.paid) }), el('td', { text: rs(x.value - x.paid) }), el('td', { text: rs(x.value) }))));
    const A = args(), lines = [t('app_title'), '*' + t('j_' + P.mode) + '*', t('amt_' + amountKey()) + ': ' + rs(A.amount), t('rate_l') + ': ' + A.rate, t('years_l') + ': ' + year(end), t('paid') + ': ' + rs(r.paid), t('gain') + ': ' + rs(r.gain), t('res_h') + ': ' + rs(r.value), '', $('note').textContent]; $('btn-wa').href = EDU.waLink(lines.join('\n'));
  }
  $('btn-print').onclick = () => window.print(); const words = () => { form(); draw(); }; EDU.onLang(words); words(); window.__appTest = { p: () => P, r: () => S.run(P.mode, args()) };
})();
