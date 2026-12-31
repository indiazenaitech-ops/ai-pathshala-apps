/* Holiday & Leave Planner 2027 (apps/holiday-planner). Choices stay on this device (EDU.store('holiday-planner')). */
(function () {
  'use strict';
  const H = window.HOLI, store = EDU.store('holiday-planner'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'holiday-planner', title: 'app_title', waKey: 'shell_wa_tool' });
  if (EDU.abroad) return window.HOLI_WORLD.start();        /* other countries' holidays: world.js */
  const str = (s, n) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n), int = (v, a, b, d) => { const n = Math.round(Number(v)); return v !== '' && v !== null && Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };
  const s0 = store.get('s', null) || {}, ids = H.LIST.map((x) => x.id), S = { w: ['1', '2', '24'].includes(s0.w) ? s0.w : '2', leave: int(s0.leave, 0, 40, 5), min: [4, 5, 7, 9].includes(s0.min) ? s0.min : 4, on: Array.isArray(s0.on) ? ids.filter((i) => s0.on.includes(i)) : H.LIST.filter((x) => x.g).map((x) => x.id), own: (Array.isArray(s0.own) ? s0.own : []).filter((x) => x && str(x.name, 40) && H.num(x.d) >= 0).slice(0, 60).map((x) => ({ name: str(x.name, 40), d: x.d })) };
  const save = () => store.set('s', S), name = (i) => t('names').split('|')[i];
  const intl = (o, n) => { try { return new Intl.DateTimeFormat(EDU.lang + '-IN', Object.assign({ numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC' }, o)).format(new Date(H.iso(n) + 'T00:00:00Z')); } catch (e) { return H.iso(n); } };
  const day = (n) => intl({ weekday: 'short', day: 'numeric', month: 'short' }, n), range = (c) => day(c.a) + ' – ' + day(c.b);
  /* every holiday the person gets: [{d, name}] in order of date */
  const mine = () => H.LIST.map((x, i) => ({ d: x.d, name: name(i), id: x.id })).filter((x) => S.on.includes(x.id)).concat(S.own.map((x) => ({ d: H.num(x.d), name: x.name }))).sort((a, b) => a.d - b.d);
  let P = { hol: [], off: [], plan: [], free: [] };

  function solve() { const hol = mine(), off = H.offDays(hol.map((x) => x.d), S.w), from = Math.max(0, H.today()); P = { hol, off, plan: H.best(off, S.w, S.leave, S.min, from), free: H.free(off, from) }; }
  const within = (c) => [...new Set(P.hol.filter((x) => x.d >= c.a && x.d <= c.b).map((x) => x.name))].join(' · ');
  const item = (c) => el('li', {}, el('div', { class: 'row spread' }, el('b', { text: range(c) }), el('span', { class: 'pill', text: t('days_n', { n: c.b - c.a + 1 }) })), c.leave.length ? el('p', { class: 'lv', text: t('take', { d: c.leave.map(day).join(' · ') }) }) : '', el('p', { class: 'muted no-i18n', text: within(c) }));
  function year() {
    const lv = new Set(P.plan.flatMap((c) => c.leave)), wd = [...Array(7).keys()].map((i) => intl({ weekday: 'narrow' }, 2 + i)); /* day 2 = Sunday, 3 January 2027 */
    return [...Array(12).keys()].map((m) => { const first = Date.UTC(H.YEAR, m, 1) / 864e5 - Date.UTC(H.YEAR, 0, 1) / 864e5, len = new Date(Date.UTC(H.YEAR, m + 1, 0)).getUTCDate(); return el('div', { class: 'mon' }, el('h3', { text: intl({ month: 'long' }, first) }), el('div', { class: 'days' }, ...wd.map((x) => el('i', { text: x })), ...Array.from({ length: H.dow(first) }, () => el('span')), ...Array.from({ length: len }, (_, i) => el('span', { class: lv.has(first + i) ? 'l' : P.off[first + i] === 2 ? 'h' : P.off[first + i] ? 'w' : '', text: i + 1 })))); });
  }
  const legend = () => [['h', 'k_hol'], ['l', 'k_lv'], ['w', 'wk_label']].map((x) => el('span', {}, el('span', { class: 'key ' + x[0] }), ' ' + t(x[1])));

  function draw() {
    solve(); const used = P.plan.reduce((n, c) => n + c.leave.length, 0), all = P.plan.reduce((n, c) => n + c.b - c.a + 1, 0);
    $('plan').replaceChildren(...P.plan.map(item)); $('none-b').hidden = !!P.plan.length; $('used').hidden = !P.plan.length; $('used').textContent = t('used', { n: used, m: S.leave, t: all });
    $('free').replaceChildren(...P.free.map(item)); $('none-f').hidden = !!P.free.length; $('year').replaceChildren(...year()); $('legend').replaceChildren(...legend());
    $('btn-wa').href = EDU.waLink([t('app_title')].concat(P.plan.length ? ['', t('best_h') + ':'] : [], P.plan.map((c) => '• ' + range(c) + ' (' + t('days_n', { n: c.b - c.a + 1 }) + ') · ' + t('take', { d: c.leave.map(day).join(' · ') })), P.free.length ? ['', t('free_h') + ':'] : [], P.free.map((c) => '• ' + range(c) + ' (' + within(c) + ')')).join('\n'));
  }
  function lists() {
    const row = (x, i) => { const c = el('input', { type: 'checkbox', 'data-h': x.id }); c.checked = S.on.includes(x.id); c.onchange = () => { S.on = ids.filter((j) => (j === x.id ? c.checked : S.on.includes(j))); save(); draw(); }; return el('label', { class: 'hol' }, c, el('span', {}, el('b', { text: name(i) }), el('small', { text: day(x.d) + (x.moon ? ' · 🌙' : '') }))); };
    const rows = H.LIST.map(row); $('gaz').replaceChildren(...rows.filter((_, i) => H.LIST[i].g)); $('res').replaceChildren(...rows.filter((_, i) => !H.LIST[i].g));
    $('own').replaceChildren(...S.own.map((x) => { const b = el('button', { class: 'btn', type: 'button', 'aria-label': t('delete') + ': ' + x.name, text: '✕' }); b.onclick = () => { S.own = S.own.filter((y) => y !== x); save(); lists(); draw(); $('n-name').focus({ preventScroll: true }); }; return el('div', { class: 'hol' }, el('span', { class: 'grow' }, el('b', { class: 'no-i18n', text: x.name }), el('small', { text: day(H.num(x.d)) })), b); }));
  }
  function words() { const m = $('min'); m.replaceChildren(...[4, 5, 7, 9].map((n) => el('option', { value: n, text: t('min_n', { n }) }))); m.value = S.min; lists(); draw(); }

  $('w').value = S.w; $('leave').value = S.leave;
  $('w').onchange = () => { S.w = $('w').value; save(); draw(); }; $('min').onchange = () => { S.min = +$('min').value; save(); draw(); };
  $('leave').oninput = () => { S.leave = int($('leave').value, 0, 40, 0); save(); draw(); }; $('leave').onchange = () => { $('leave').value = S.leave; };
  $('add').onsubmit = (e) => { e.preventDefault(); const n = str($('n-name').value, 40), d = $('n-date').value, bad = !n ? ['err_name', 'n-name'] : H.num(d) < 0 ? ['err_date', 'n-date'] : null; $('err').hidden = !bad; if (bad) { $('err').textContent = t(bad[0]); return $(bad[1]).focus(); } if (S.own.length < 60) S.own.push({ name: n, d }); S.own.sort((a, b) => a.d.localeCompare(b.d)); $('n-name').value = $('n-date').value = ''; save(); lists(); draw(); $('n-name').focus({ preventScroll: true }); };
  const ics = () => H.calendar(P.hol.map((x) => ({ a: x.d, b: x.d, title: x.name })).concat(P.plan.flatMap((c) => c.leave).map((n) => ({ a: n, b: n, title: t('k_lv') }))));
  $('btn-ics').onclick = () => { EDU.download('holidays-2027.ics', ics(), 'text/calendar'); EDU.toast(t('ics_ok'), 5000); };
  function paper() { $('paper').replaceChildren(el('h1', { text: t('app_title') }), el('div', { class: 'year' }, ...year()), el('p', { class: 'legend' }, ...legend()), P.plan.length ? el('h2', { text: t('best_h') }) : '', el('ul', {}, ...P.plan.map((c) => el('li', { text: range(c) + ' · ' + t('days_n', { n: c.b - c.a + 1 }) + ' · ' + t('take', { d: c.leave.map(day).join(' · ') }) }))), el('h2', { text: t('hol_h') }), el('p', { text: P.hol.map((x) => day(x.d) + ': ' + x.name).join('  |  ') })); }
  addEventListener('beforeprint', paper); $('btn-print').onclick = () => { paper(); window.print(); };
  EDU.onLang(words); words(); window.__appTest = { s: () => S, plan: () => P.plan, free: () => P.free, ics };
})();
