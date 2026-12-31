/* Medicine Chart & Tracker (apps/medicine-chart): a timetable of medicines as the doctor wrote them, daily ticks, stock and a printed chart.
   The rules are in engine.js. Everything stays on this device (EDU.store('medicine-chart')). */
(function () {
  'use strict';
  const E = window.MedEngine, store = EDU.store('medicine-chart'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'medicine-chart', title: 'app_title', waKey: 'shell_wa_tool', paper: true });
  const FORMS = ['tab', 'cap', 'ml', 'drop', 'spoon', 'puff', 'unit'], FOOD = ['any', 'before', 'after', 'with'], SLOTS = [0, 1, 2, 3], PIC = ['🌅', '☀️', '🌇', '🌙'], WEEK = [1, 2, 3, 4, 5, 6, 0], DAY = /^\d{4}-\d\d-\d\d$/;
  const num = (n) => typeof n === 'number' && isFinite(n);
  const ok = (m) => m && m.id && typeof m.name === 'string' && num(m.qty) && m.qty > 0 && FORMS.includes(m.form) && FOOD.includes(m.food) && Array.isArray(m.slots) && m.slots.length && m.slots.every((s) => SLOTS.includes(s)) && Array.isArray(m.days) && m.days.every((d) => WEEK.includes(d)) && DAY.test(m.from) && (!m.until || DAY.test(m.until)) && (m.stock === null || num(m.stock));
  let L = (store.get('list', []) || []).filter(ok), ticks = store.get('ticks', {}) || {}, times = store.get('times', null), edit = null, before = null, now = E.iso(new Date());
  if (!Array.isArray(times) || times.length !== 4 || !times.every((x) => /^\d\d:\d\d$/.test(x))) times = ['08:00', '14:00', '18:00', '21:00'];
  const save = () => { const old = E.plus(now, -60); Object.keys(ticks).forEach((d) => { if (d < old) delete ticks[d]; }); store.set('list', L); store.set('ticks', ticks); store.set('times', times); };
  const dfmt = (s, o) => { try { return new Intl.DateTimeFormat(EDU.lang + '-IN', Object.assign({ numberingSystem: 'latn', calendar: 'gregory' }, o)).format(E.day(s)); } catch (e) { return s; } };
  const dow = (d) => dfmt('2026-11-0' + (d + 1), { weekday: 'short' });                 /* 1 November 2026 is a Sunday */
  const amount = (m) => EDU.fmt(m.qty, { maximumFractionDigits: 2 }) + ' ' + t('f_' + m.form);
  const food = (m) => m.food === 'any' ? '' : t('fd_' + m.food);
  const dayText = (m) => m.days.length ? WEEK.filter((d) => m.days.includes(d)).map(dow).join(', ') : t('every_day');
  const line = (m) => [amount(m), food(m), m.note].filter(Boolean).join(' · ');

  /* ---------- form ---------- */
  const picked = (box) => [...$(box).querySelectorAll('input:checked')].map((i) => +i.value);
  function picks(box, list) { const on = $(box).children.length ? picked(box) : null; $(box).replaceChildren(...list.map(([v, s]) => el('label', {}, el('input', { type: 'checkbox', value: v }), el('span', { text: s })))); set(box, on || (box === 'p-days' ? WEEK : [])); }
  function set(box, on) { $(box).querySelectorAll('input').forEach((i) => { i.checked = on.includes(+i.value); }); }
  function options(sel, list) { const o = sel.value; sel.replaceChildren(...list.map(([k, s]) => el('option', { value: k, text: s }))); if (list.some(([k]) => k === o)) sel.value = o; }
  function formText() {
    options($('f-form'), FORMS.map((f) => [f, t('f_' + f)])); options($('f-food'), FOOD.map((f) => [f, t('fd_' + f)]));
    picks('p-slots', SLOTS.map((s) => [s, PIC[s] + ' ' + t('s' + s)])); picks('p-days', WEEK.map((d) => [d, dow(d)]));
    $('form-h').textContent = t(edit ? 'edit_med' : 'add_med'); $('btn-cancel').hidden = !edit; $('err').hidden = true;
  }
  function fill(m) {
    edit = m ? m.id : null; const x = m || { name: '', who: $('f-who').value, qty: 1, form: 'tab', food: 'any', slots: [], days: [], until: '', stock: null, note: '' };
    formText(); $('f-name').value = x.name; $('f-who').value = x.who; $('f-qty').value = x.qty; $('f-form').value = x.form; $('f-food').value = x.food; $('f-until').value = x.until; $('f-stock').value = x.stock === null ? '' : Math.max(0, x.stock); $('f-note').value = x.note;
    set('p-slots', x.slots); set('p-days', x.days.length ? x.days : WEEK);
  }
  $('btn-cancel').onclick = () => fill(null);
  $('form').onsubmit = (e) => {
    e.preventDefault();
    const name = $('f-name').value.trim(), qty = +$('f-qty').value, slots = picked('p-slots').sort(), days = picked('p-days').sort(), fail = (msg, f) => { $('err').textContent = t(msg); $('err').hidden = false; f.focus(); };
    if (!name) return fail('err_name', $('f-name')); if (!(qty > 0)) return fail('err_qty', $('f-qty'));
    if (!slots.length) return fail('err_when', $('p-slots').querySelector('input')); if (!days.length) return fail('err_days', $('p-days').querySelector('input'));
    if (!$('f-stock').checkValidity()) return $('f-stock').reportValidity(); if (!$('f-qty').checkValidity()) return $('f-qty').reportValidity(); if (!$('f-until').checkValidity()) return $('f-until').reportValidity();
    const k = L.findIndex((m) => m.id === edit);
    const m = { id: edit || 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, who: $('f-who').value.trim(), qty, form: $('f-form').value, food: $('f-food').value, slots, days: days.length === 7 ? [] : days, from: k < 0 ? now : L[k].from, until: $('f-until').value, stock: $('f-stock').value === '' ? null : +$('f-stock').value, note: $('f-note').value.trim() };
    if (k < 0) L.push(m); else L[k] = m;
    before = null; save(); fill(null); draw(); if (k < 0) $('f-name').focus();
  };

  /* ---------- ticks, list ---------- */
  $('doses').onclick = (e) => {
    const b = e.target.closest('[data-key]'); if (!b) return; roll();
    const [id] = b.dataset.key.split(':'), m = L.find((x) => x.id === id), T = ticks[now] || (ticks[now] = []), k = T.indexOf(b.dataset.key); if (!m) return;
    if (k < 0) T.push(b.dataset.key); else T.splice(k, 1);
    if (m.stock !== null) m.stock = Math.round((m.stock + (k < 0 ? -m.qty : m.qty)) * 100) / 100;
    before = null; save(); draw(); const again = $('doses').querySelector('[data-key="' + b.dataset.key + '"]'); if (again) again.focus({ preventScroll: true });
  };
  $('list').onclick = (e) => {
    const b = e.target.closest('[data-id]'), m = b && L.find((x) => x.id === b.dataset.id); if (!m) return;
    if (b.dataset.act === 'edit') { fill(m); $('form').scrollIntoView({ block: 'start' }); $('f-name').focus({ preventScroll: true }); return; }
    before = L; L = L.filter((x) => x !== m); if (edit === m.id) fill(null); save(); draw(); $('undo-t').textContent = t('deleted', { name: m.name });
  };
  $('btn-undo').onclick = () => { if (before) { L = before; before = null; save(); draw(); } };
  $('times').onchange = (e) => { const i = +e.target.dataset.s; if (/^\d\d:\d\d$/.test(e.target.value)) { times[i] = e.target.value; save(); } else e.target.value = times[i]; };
  const ics = () => E.calendar(L, times, now, (m) => m.name + ': ' + line(m), (s) => t('s' + s), new Date().toISOString().replace(/[-:]|\.\d+/g, ''));
  $('btn-ics').onclick = () => { EDU.download('medicines.ics', ics(), 'text/calendar'); EDU.toast(t('ics_ok'), 5000); };
  $('btn-print').onclick = () => window.print();

  /* ---------- page ---------- */
  function draw() {
    const D = E.doses(L, now), T = ticks[now] || [], [a, b] = E.score(L, ticks, now), many = new Set(L.map((m) => m.who)).size > 1;
    $('today').hidden = $('tools').hidden = !L.length; $('empty').hidden = !!L.length; $('undo').hidden = !before;
    $('today-h').textContent = t('today_h') + ' · ' + dfmt(now, { weekday: 'long', day: 'numeric', month: 'long' }); $('count').textContent = b ? t('taken_n', { a, b }) : '';
    $('doses').replaceChildren(...(b ? SLOTS.filter((s) => D.some((d) => d.slot === s)).map((s) => el('div', { class: 'slot' }, el('h3', { text: PIC[s] + ' ' + t('s' + s) }), ...D.filter((d) => d.slot === s).map((d) => { const on = T.includes(d.key);
      return el('button', { class: 'dose', 'data-key': d.key, 'aria-pressed': String(on) }, el('span', { class: 'box', 'aria-hidden': 'true', text: on ? '✓' : '' }), el('span', {}, el('b', { class: 'no-i18n', text: d.m.name }), many && d.m.who ? el('span', { class: 'no-i18n', text: ' (' + d.m.who + ')' }) : '', el('br'), line(d.m))); }))) : [el('p', { class: 'muted', text: t('none_today') })]));
    $('week').replaceChildren(...[6, 5, 4, 3, 2, 1, 0].map((n) => { const d = E.plus(now, -n), [x, y] = E.score(L, ticks, d); return el('div', { class: y && x === y ? 'all' : '' }, dfmt(d, { weekday: 'short' }), el('b', { text: y ? x + '/' + y : '–' })); }));
    $('list').replaceChildren(...L.map((m) => { const n = E.daysLeft(m);
      return el('li', {}, el('div', {}, el('p', {}, el('b', { class: 'no-i18n', text: m.name }), m.who ? el('span', { class: 'no-i18n', text: ' (' + m.who + ')' }) : ''), el('p', { text: line(m) }), el('p', { text: m.slots.map((s) => t('s' + s)).join(', ') + ' · ' + dayText(m) + (m.until ? ' · ' + dfmt(m.from, { day: 'numeric', month: 'short' }) + ' – ' + dfmt(m.until, { day: 'numeric', month: 'short', year: 'numeric' }) : '') }), n === null ? '' : el('p', { class: n <= 5 ? 'low' : 'muted', text: t(n <= 5 ? 'low' : 'days_left', { n }) })),
        el('div', { class: 'acts' }, el('button', { class: 'btn', 'data-act': 'edit', 'data-id': m.id, text: t('edit') }), el('button', { class: 'btn', 'data-act': 'del', 'data-id': m.id, text: t('delete') }))); }));
    $('whos').replaceChildren(...[...new Set(L.map((m) => m.who).filter(Boolean))].map((w) => el('option', { value: w })));
    $('times').replaceChildren(...SLOTS.map((s) => el('label', { class: 'field' }, el('span', { text: t('s' + s) }), el('input', { type: 'time', value: times[s], 'data-s': s }))));
    sheet();
  }
  /* the printed chart: one page for each person, medicines that are finished are left out */
  function sheet() {
    const live = L.filter((m) => !m.until || m.until >= now);
    $('sheet').replaceChildren(...[...new Set(live.map((m) => m.who))].map((w) => el('section', {}, el('h2', { text: t('chart_t') + (w ? ': ' + w : '') }),
      el('table', {}, el('thead', {}, el('tr', {}, el('th', { text: t('med_name') }), ...SLOTS.map((s) => el('th', { text: PIC[s] + ' ' + t('s' + s) })), el('th', { text: t('days') }))),
        el('tbody', {}, ...live.filter((m) => m.who === w).map((m) => el('tr', {}, el('td', {}, m.name, el('small', { text: [food(m), m.note].filter(Boolean).join(' · ') })), ...SLOTS.map((s) => el('td', { text: m.slots.includes(s) ? amount(m) : '' })), el('td', {}, dayText(m), m.until ? el('small', { text: '→ ' + dfmt(m.until, { day: 'numeric', month: 'short', year: 'numeric' }) }) : ''))))),
      el('table', { style: { marginTop: '6mm' } }, el('thead', {}, el('tr', {}, el('th', { text: t('tick_boxes') }), ...WEEK.map((d) => el('th', { text: dow(d) })))), el('tbody', {}, ...SLOTS.filter((s) => live.some((m) => m.who === w && m.slots.includes(s))).map((s) => el('tr', {}, el('td', { text: PIC[s] + ' ' + t('s' + s) }), ...WEEK.map(() => el('td', { text: '☐' })))))),
      el('p', { text: t('safe') }))));
  }
  function roll() { const d = E.iso(new Date()); if (d !== now) { now = d; draw(); } }                /* the page may stay open past midnight */
  setInterval(roll, 30000); document.addEventListener('visibilitychange', roll);
  EDU.onLang(() => { formText(); draw(); });
  fill(null); draw();
  window.__appTest = { list: () => JSON.parse(JSON.stringify(L)), ics };
})();
