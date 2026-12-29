/* Work Hours & Overtime (apps/work-hours): a person's own time sheet, month by month. The maths is in engine.js.
   Everything stays on this device (EDU.store('work-hours')). */
(function () {
  'use strict';
  const E = window.HoursEngine, store = EDU.store('work-hours'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'work-hours', title: 'app_title', waKey: 'shell_wa_tool' });
  const CUR = { INR: 'en-IN', USD: 'en-US', GBP: 'en-GB', EUR: 'en-IE', AED: 'en-AE', AUD: 'en-AU', CAD: 'en-CA', SGD: 'en-SG', NPR: 'en-NP', [EDU.region.cur]: EDU.tag }, OT = [1, 1.5, 2];
  const DAY = /^\d{4}-\d\d-\d\d$/, TIME = /^([01]\d|2[0-3]):[0-5]\d$/, p2 = (n) => String(n).padStart(2, '0');
  const okWork = (e) => e && e.id && DAY.test(e.date) && TIME.test(e.from) && TIME.test(e.to) && e.from !== e.to && Number.isInteger(e.brk) && e.brk >= 0 && E.work(e) > 0, okGot = (g) => g && g.id && DAY.test(g.date) && g.amt > 0;
  let W = (store.get('work', []) || []).filter(okWork), G = (store.get('got', []) || []).filter(okGot), S = Object.assign({ by: 'hour', rate: 0, norm: 8, ot: 2, cur: EDU.region.cur }, store.get('settings', {})), run = store.get('run', null), edit = null, before = null, gone = '';
  if (!CUR[S.cur]) S.cur = EDU.region.cur; if (!(S.norm > 0 && S.norm <= 24)) S.norm = 8; if (!(S.rate >= 0)) S.rate = 0; if (!OT.includes(S.ot)) S.ot = 2;
  if (!run || !DAY.test(run.date) || !TIME.test(run.from)) run = null;
  const now = () => { const d = new Date(); return { date: d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), time: p2(d.getHours()) + ':' + p2(d.getMinutes()) }; };
  let month = now().date.slice(0, 7);
  const save = () => { store.set('work', W); store.set('got', G); store.set('settings', S); store.set('run', run); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), str = (s) => s.replace(/\s+/g, ' ').trim();
  const fmt = (s, o) => { const [y, m, d] = s.split('-').map(Number); try { return new Intl.DateTimeFormat(EDU.lang + '-IN', Object.assign({ numberingSystem: 'latn', calendar: 'gregory' }, o)).format(new Date(y, m - 1, d || 1)); } catch (e) { return s; } };
  const nice = (s) => fmt(s, { weekday: 'short', day: 'numeric', month: 'short' });
  const money = (n) => { const r = Math.round(n * 100) / 100; return new Intl.NumberFormat(CUR[S.cur], { style: 'currency', currency: S.cur, minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(r || 0); };
  const hm = (m) => t('hm', { h: Math.floor(m / 60), m: m % 60 });
  function fail(box, msg, field) { box.textContent = msg; box.hidden = false; field.focus(); return false; }
  function options(sel, list, v) { sel.replaceChildren(...list.map(([k, s]) => el('option', { value: k, text: s }))); sel.value = v; }

  /* ---------- start / finish now ---------- */
  $('btn-clock').onclick = () => {
    const n = now(); before = null;
    if (!run) run = { date: n.date, from: n.time };
    else {
      const past = Math.round((Date.parse(n.date + 'T00:00Z') - Date.parse(run.date + 'T00:00Z')) / 6e4) + E.mins(n.time) - E.mins(run.from);
      if (past === 0) run = null;                                  /* tapped by mistake */
      else {
        /* the times go into the form; when they cannot be saved as they are (forgotten finish, overlap), the person corrects them there */
        month = run.date.slice(0, 7); clearForm(); $('f-date').value = run.date; $('f-from').value = run.from;
        if (past > 0 && past < 1440) { $('f-to').value = n.time; put(); } else fail($('err'), t('err_time'), $('f-to'));
      }
    }
    save(); draw();
  };

  /* ---------- work days ---------- */
  function clearForm() { edit = null; $('f-date').value = now().date; $('f-from').value = $('f-to').value = $('f-break').value = $('f-note').value = ''; $('err').hidden = true; heads(); }
  function heads() { $('form-h').textContent = t(edit ? 'edit_entry' : 'add_day'); $('btn-save').textContent = t(edit ? 'save' : 'add'); $('btn-cancel').hidden = !edit; }
  function put() {
    const err = $('err'), e = { id: edit || 'w' + uid(), date: $('f-date').value, from: $('f-from').value.slice(0, 5), to: $('f-to').value.slice(0, 5), brk: Math.round(+$('f-break').value || 0), note: str($('f-note').value) };
    if (!DAY.test(e.date)) return fail(err, t('err_date'), $('f-date'));
    if (!TIME.test(e.from)) return fail(err, t('err_time'), $('f-from'));
    if (!TIME.test(e.to) || e.to === e.from) return fail(err, t('err_time'), $('f-to'));
    if (e.brk < 0 || E.work(e) <= 0) return fail(err, t('err_break'), $('f-break'));
    const c = E.clash(W, e, edit); if (c) return fail(err, t('err_same', { date: nice(c.date) }), $('f-from'));
    if (run && run.date === e.date && run.from === e.from) run = null;
    W = W.filter((x) => x.id !== edit).concat(e); month = e.date.slice(0, 7); before = null; clearForm(); save(); draw(); EDU.pane.reveal('#list'); return true;
  }
  $('form').onsubmit = (e) => { e.preventDefault(); put(); };
  $('btn-cancel').onclick = clearForm;
  $('gform').onsubmit = (e) => {
    e.preventDefault(); const date = $('g-date').value, amt = +$('g-amt').value, err = $('g-err'); err.hidden = true;
    if (!DAY.test(date)) return fail(err, t('err_date'), $('g-date'));
    if (!(amt > 0) || amt > 1e12) return fail(err, t('err_amt'), $('g-amt'));
    G.push({ id: 'g' + uid(), date, amt, note: str($('g-note').value) }); month = date.slice(0, 7); before = null; $('g-amt').value = $('g-note').value = ''; save(); draw(); EDU.pane.reveal('#list');
  };
  $('list').onclick = (e) => {
    const b = e.target.closest('[data-id]'); if (!b) return; const id = b.dataset.id, w = W.find((x) => x.id === id), g = G.find((x) => x.id === id);
    if (b.dataset.act === 'del') { before = [W, G]; gone = t('deleted', { name: nice((w || g).date) }); W = W.filter((x) => x !== w); G = G.filter((x) => x !== g); if (edit === id) clearForm(); save(); draw(); return; }
    edit = id; $('f-date').value = w.date; $('f-from').value = w.from; $('f-to').value = w.to; $('f-break').value = w.brk || ''; $('f-note').value = w.note || ''; $('err').hidden = true; heads(); $('form').scrollIntoView({ block: 'center' }); $('f-from').focus({ preventScroll: true });
  };
  $('btn-undo').onclick = () => { if (before) { [W, G] = before; before = null; save(); draw(); } };

  /* ---------- pay ---------- */
  $('s-by').onchange = () => { S.by = $('s-by').value; save(); draw(); };
  $('s-rate').oninput = () => { S.rate = Math.max(0, Math.min(1e9, +$('s-rate').value || 0)); save(); draw(); };
  $('s-norm').onchange = () => { const n = +$('s-norm').value; S.norm = n >= 1 && n <= 24 ? n : 8; $('s-norm').value = S.norm; save(); draw(); };
  $('s-ot').onchange = () => { S.ot = +$('s-ot').value; save(); draw(); }; $('cur').onchange = () => { S.cur = $('cur').value; save(); labels(); draw(); };
  function labels() {
    options($('s-by'), [['hour', t('per_hour')], ['day', t('per_day')]], S.by); options($('s-ot'), OT.map((n) => [n, n === 1 ? t('no_ot') : t('ot_n', { n })]), S.ot); options($('cur'), Object.keys(CUR).map((c) => [c, c]), S.cur);
    $('l-rate').textContent = t('rate') + ' (' + S.cur + ')'; $('l-got').textContent = t('got_amt') + ' (' + S.cur + ')'; heads();
  }

  /* ---------- the month ---------- */
  const go = (n) => { const [y, m] = month.split('-').map(Number), k = y * 12 + m - 1 + n; month = Math.floor(k / 12) + '-' + p2(k % 12 + 1); before = null; draw(); };
  $('btn-prev').onclick = () => go(-1); $('btn-next').onclick = () => go(1);
  const here = (l) => l.filter((x) => x.date.startsWith(month)), order = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.from || '99') < (b.from || '99') ? -1 : 1;
  const times = (e) => '\u2066' + e.from + ' – ' + e.to + '\u2069' + (e.to < e.from ? ' (' + t('next_day') + ')' : '');
  const totals = () => {
    const r = E.sum(here(W), here(G), S), pay = S.rate > 0 || r.received > 0;
    return { r, rows: [['tot_h', hm(r.min)], ['ot_h', hm(r.ot)], ['days', String(r.days)]].concat(S.rate > 0 ? [['earned', money(r.earned)]] : [], pay ? [['got_n', money(r.received)]] : [], S.rate > 0 ? [[r.left < -0.004 ? 'paid_more' : 'balance', money(Math.abs(r.left))]] : []) };
  };
  function draw() {
    $('btn-clock').textContent = (run ? '■ ' : '▶ ') + t(run ? 'stop_now' : 'start_now'); $('since').textContent = run ? t('running', { time: (run.date === now().date ? '' : nice(run.date) + ' ') + run.from }) : '';
    $('month').textContent = fmt(month, { month: 'long', year: 'numeric' }); const { rows } = totals(), L = here(W).concat(here(G)).sort(order);
    $('nums').replaceChildren(...rows.map(([k, v], i) => el('div', { class: i === (S.rate > 0 ? rows.length - 1 : 0) ? 'main' : '' }, el('b', { text: v }), el('span', { text: t(k) }))));
    $('empty').hidden = $('outs').hidden = true; $(L.length ? 'outs' : 'empty').hidden = false;
    $('list').replaceChildren(...L.slice().reverse().map((x) => {
      const w = !!x.from, del = el('button', { class: 'btn', type: 'button', 'data-act': 'del', 'data-id': x.id, text: t('delete') }); del.setAttribute('aria-label', t('delete') + ': ' + nice(x.date));
      return el('li', { class: w ? '' : 'in' }, el('div', {}, el('p', {}, el('b', { text: w ? hm(E.work(x)) : '+ ' + money(x.amt) }), ' · ' + nice(x.date)), el('p', { text: w ? times(x) + (x.brk ? ' · ' + t('break_t') + ': ' + x.brk : '') : t('got_h') }), x.note ? el('p', { class: 'muted no-i18n', text: x.note }) : ''),
        el('div', { class: 'acts' }, w ? el('button', { class: 'btn', type: 'button', 'data-act': 'edit', 'data-id': x.id, text: t('edit') }) : '', del));
    }));
    $('undo').hidden = !before; $('undo-t').textContent = gone;
  }
  $('btn-print').onclick = () => window.print();
  $('btn-copy').onclick = () => EDU.copy([t('app_title') + ' · ' + $('month').textContent].concat(totals().rows.map(([k, v]) => t(k) + ': ' + v)).join('\n'));
  $('btn-csv').onclick = () => {
    const rows = [['date', 'from_t', 'to_t', 'break_t', 'tot_h', 'got_amt', 'currency', 'note'].map((k) => t(k))];
    here(W).concat(here(G)).sort(order).forEach((x) => rows.push(x.from ? [x.date, x.from, x.to, x.brk, Math.round(E.work(x) / 60 * 100) / 100, '', '', x.note || ''] : [x.date, '', '', '', '', x.amt, S.cur, x.note || '']));
    EDU.download('work-hours-' + month + '.csv', EDU.csv.stringify(rows), 'text/csv');
  };
  EDU.onLang(() => { before = null; labels(); draw(); });
  $('s-rate').value = S.rate || ''; $('s-norm').value = S.norm; $('g-date').value = now().date; labels(); clearForm(); draw();
  window.__appTest = { state: () => JSON.parse(JSON.stringify({ W, G, S, run, month })), total: () => totals().r };
})();
