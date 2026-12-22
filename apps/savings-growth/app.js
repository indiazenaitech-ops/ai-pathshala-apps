/* SIP, FD, RD & PPF Calculator (apps/savings-growth). What was typed stays on this device (EDU.store('savings-growth')). */
(function () {
  'use strict';
  const S = window.SAVE, store = EDU.store('savings-growth'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), MODES = ['sip', 'one', 'fd', 'rd', 'ppf', 'ssy', 'goal'], ICON = { sip: '🌱', one: '🪙', fd: '🏦', rd: '🗓️', ppf: '📘', ssy: '👧🏽', goal: '🎯' };
  EDU.init({ slug: 'savings-growth', title: 'app_title', waKey: 'shell_wa_tool' });
  const rs = (n) => '\u2066₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n)) + '\u2069';
  /* amounts are kept by kind (monthly, one time, yearly, goal), rates by way of saving */
  const D = { mode: 'sip', m: 5000, once: 100000, y: 60000, g: 1000000, r_sip: 12, r_one: 12, r_fd: 6.5, r_rd: 6.7, r_ppf: 7.1, r_ssy: 8.2, r_goal: 12, years: 10, py: 15, months: 0, step: 0, infl: 5, pm: false }, saved = store.get('p', null) || {}, P = {};
  const num = (v) => { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) && n >= 0 && n <= 1e10 ? n : NaN; };
  Object.keys(D).forEach((k) => { const v = saved[k]; P[k] = k === 'mode' ? (MODES.includes(v) ? v : D.mode) : k === 'pm' ? !!v : k === 'py' ? ([15, 20, 25, 30].includes(v) ? v : 15) : v === undefined || Number.isNaN(num(v)) ? D[k] : num(v); });
  const gov = () => P.mode === 'ppf' || P.mode === 'ssy', amountKey = () => ({ sip: 'm', rd: 'm', one: 'once', fd: 'once', goal: 'g' }[P.mode] || (P.pm ? 'm' : 'y'));
  const args = () => ({ amount: P[amountKey()], rate: P['r_' + P.mode], years: P.mode === 'ppf' ? P.py : P.years, months: P.months, step: P.step, monthly: P.pm });

  /* ---------- the form ---------- */
  const field = (key, ...i) => el('label', { class: 'field' }, el('span', { text: t(key) }), ...i);
  function box(k, key, max, step) {
    const i = el('input', { id: 'f-' + k, type: 'number', inputmode: 'decimal', min: '0', step: 'any' }), s = el('input', { type: 'range', min: String(step), max: String(max), step: String(step), 'aria-label': t(key) }); if (k === 'step' || k === 'months' || k === 'infl') s.min = '0'; i.value = Number.isNaN(P[k]) ? '' : P[k]; s.value = String(P[k] || 0);
    i.oninput = () => { P[k] = num(i.value); s.value = String(P[k] || 0); draw(); }; s.oninput = () => { P[k] = Number(s.value); i.value = s.value; draw(); }; const f = field(key, i, s); f.classList.add('sl'); return f;
  }
  const pick = (k, key, list, on) => { const s = el('select', { id: 'f-' + k }); list.forEach(([v, x]) => s.append(el('option', { value: String(v), text: x }))); s.value = String(P[k]); s.onchange = () => { on(s.value); form(); draw(); $('f-' + k).focus({ preventScroll: true }); }; return field(key, s); };
  function form() {
    const m = P.mode, a = amountKey(), rate = 'r_' + m; $('modes').replaceChildren(...MODES.map((j) => { const b = el('button', { type: 'button', class: 'job', 'data-j': j, 'aria-pressed': String(m === j) }, el('span', { 'aria-hidden': 'true', text: ICON[j] }), el('span', { text: t('j_' + j) })); b.onclick = () => { P.mode = j; form(); draw(); $('modes').querySelector('[data-j="' + j + '"]').focus({ preventScroll: true }); }; return b; }));
    const f = gov() ? [pick('pm', 'how_l', [[false, t('how_y')], [true, t('how_m')]], (v) => { const on = v === 'true'; if (on !== P.pm) { if (on) P.m = Math.round(P.y / 12) || P.m; else P.y = P.m * 12 || P.y; } P.pm = on; })] : [];
    f.push(a === 'm' ? box('m', 'amt_m', gov() ? 12500 : 100000, gov() ? 50 : 500) : a === 'y' ? box('y', 'amt_y', 150000, 500) : a === 'g' ? box('g', 'amt_g', 20000000, 50000) : box('once', 'amt_1', 2000000, 5000)); f.push(box(rate, 'rate_l', m === 'sip' || m === 'one' || m === 'goal' ? 20 : 12, 0.1));
    if (m === 'ppf') f.push(pick('py', 'years_l', [15, 20, 25, 30].map((v) => [v, String(v)]), (v) => { P.py = Number(v); })); else if (m !== 'ssy') f.push(box('years', 'years_l', m === 'fd' || m === 'rd' ? 10 : 40, 1)); if (m === 'fd' || m === 'rd') f.push(box('months', 'months_l', 11, 1)); if (m === 'sip' || m === 'goal') f.push(box('step', 'step_l', 20, 1)); f.push(box('infl', 'infl_l', 12, 0.5));
    $('fields').replaceChildren(...f); $('note').textContent = t('n_' + (m === 'sip' || m === 'one' || m === 'goal' ? 'fund' : m));
  }

  /* ---------- the answer ---------- */
  function draw() {
    store.set('p', P); const r = S.run(P.mode, args()); $('bad').hidden = !!r; $('res').hidden = !r; $('grow').hidden = !r; if (!r) return;
    const end = r.rows[r.rows.length - 1].m, infl = P.infl >= 0 && P.infl <= 50 ? P.infl : 0; $('lim').hidden = !r.over; $('need').hidden = !r.need; $('need').replaceChildren(...(r.need ? [el('span', { text: t('res_g') }), el('b', { text: rs(r.need) })] : [])); $('value').textContent = rs(r.value); $('paid').textContent = rs(r.paid); $('gain').textContent = rs(r.gain); $('today').hidden = !infl; $('today').textContent = t('today', { a: rs(S.today(r.value, infl, end)) });
    const share = Math.max(0, Math.min(100, r.paid / r.value * 100)); $('ring').style.setProperty('--p', share.toFixed(2) + '%'); const year = (m) => String(Math.round(m / 12 * 10) / 10), top = Math.max(...r.rows.map((x) => x.value));
    $('bars').replaceChildren(...r.rows.map((x) => { const b = el('i', {}, el('i')); b.style.height = Math.max(1, x.value / top * 100) + '%'; b.firstChild.style.height = Math.min(100, x.paid / x.value * 100) + '%'; return b; })); $('ax').replaceChildren(el('span', { text: year(r.rows[0].m) }), el('span', { text: t('th_y') }), el('span', { text: year(end) })); $('ax').hidden = r.rows.length < 2;
    $('table').replaceChildren(...r.rows.map((x) => el('tr', {}, el('td', { text: year(x.m) }), el('td', { text: rs(x.paid) }), el('td', { text: rs(x.value - x.paid) }), el('td', { text: rs(x.value) }))));
    const A = args(), lines = [t('app_title'), '*' + t('j_' + P.mode) + '*', t('amt_' + { m: 'm', once: '1', y: 'y', g: 'g' }[amountKey()]) + ': ' + rs(A.amount), t('rate_l') + ': ' + A.rate, t('years_l') + ': ' + year(end)].concat(r.need ? [t('res_g') + ': ' + rs(r.need)] : [], [t('paid') + ': ' + rs(r.paid), t('gain') + ': ' + rs(r.gain), t('res_h') + ': ' + rs(r.value), '', $('note').textContent]); $('btn-wa').href = EDU.waLink(lines.join('\n'));
  }
  $('btn-print').onclick = () => window.print(); const words = () => { form(); draw(); }; EDU.onLang(words); words(); window.__appTest = { p: () => P, r: () => S.run(P.mode, args()) };
})();
