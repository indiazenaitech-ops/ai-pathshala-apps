/* Mileage & Vehicle Log (apps/vehicle-log): fuel fills, services and other costs of one or more vehicles.
   The maths is in engine.js. Everything stays on this device (EDU.store('vehicle-log')). */
(function () {
  'use strict';
  const E = window.VehicleEngine, store = EDU.store('vehicle-log'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'vehicle-log', title: 'app_title', waKey: 'shell_wa_tool' });
  const CUR = { INR: 'en-IN', USD: 'en-US', GBP: 'en-GB', EUR: 'en-IE', AED: 'en-AE', AUD: 'en-AU', CAD: 'en-CA', SGD: 'en-SG', NPR: 'en-NP', [EDU.region.cur]: EDU.tag };
  const UNITS = ['l', 'kg', 'kwh'], TYPES = ['fuel', 'service', 'other'], DAY = /^\d{4}-\d\d-\d\d$/;
  const okNum = (n) => typeof n === 'number' && isFinite(n) && n >= 0;
  const okEntry = (e) => e && e.id && TYPES.includes(e.type) && DAY.test(e.date) && okNum(e.amt) && okNum(e.qty) && (okNum(e.odo) || e.odo === null && e.type === 'other') && (e.type !== 'fuel' || e.qty > 0);
  let V = (store.get('vehicles', []) || []).filter((v) => v && v.id && typeof v.name === 'string' && UNITS.includes(v.unit) && Array.isArray(v.list));
  V.forEach((v) => { v.list = v.list.filter(okEntry); v.every = okNum(v.every) ? v.every : 3000; });
  let at = store.get('at', ''), cur = CUR[store.get('cur', '')] ? store.get('cur') : EDU.region.cur, edit = null, before = null, adding = !V.length;

  const v = () => V.find((x) => x.id === at) || V[0];
  const save = () => { store.set('vehicles', V); store.set('at', at); store.set('cur', cur); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const today = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  const money = (n, frac) => new Intl.NumberFormat(CUR[cur], { style: 'currency', currency: cur, maximumFractionDigits: frac ? 2 : 0 }).format(n);
  const nice = (s) => { const [y, m, d] = s.split('-').map(Number); try { return new Intl.DateTimeFormat(EDU.lang + '-IN', { numberingSystem: 'latn', calendar: 'gregory', day: 'numeric', month: 'short', year: '2-digit' }).format(new Date(y, m - 1, d)); } catch (e) { return s; } };
  const num = (n, d) => EDU.fmt(n, { maximumFractionDigits: d === undefined ? 1 : d });
  const km = (n) => num(n, 0) + ' ' + t('km'), rate = (n) => num(n) + ' ' + t('km') + '/' + t('unit_' + v().unit);
  function options(sel, list) { const o = sel.value; sel.replaceChildren(...list.map(([k, s]) => el('option', { value: k, text: s }))); if (list.some(([k]) => k === o)) sel.value = o; }
  function fail(box, msg, field) { box.textContent = msg; box.hidden = false; field.focus(); }

  /* ---------- vehicles ---------- */
  $('btn-vadd').onclick = () => { adding = true; $('v-name').value = ''; draw(); $('v-name').focus(); };
  $('btn-vcancel').onclick = () => { adding = false; draw(); };
  $('v-form').onsubmit = (e) => {
    e.preventDefault(); const name = $('v-name').value.trim();
    if (!name) return fail($('v-err'), t('err_vname'), $('v-name'));
    const x = { id: 'v' + uid(), name, unit: $('v-unit').value, every: 3000, list: [] }; V.push(x); at = x.id; adding = false; before = null; clearForm(); save(); draw(); $('f-odo').focus();
  };
  $('btn-vdel').onclick = () => { if (!confirm(t('del_confirm', { name: v().name }))) return; V = V.filter((x) => x !== v()); at = V.length ? V[0].id : ''; adding = !V.length; before = null; clearForm(); save(); draw(); };
  $('v-sel').onchange = () => { at = $('v-sel').value; before = null; clearForm(); save(); draw(); };

  /* ---------- entries ---------- */
  function clearForm() { edit = null; $('f-type').value = 'fuel'; $('f-date').value = today(); $('f-odo').value = $('f-qty').value = $('f-amt').value = $('f-note').value = ''; $('f-full').checked = true; formText(); }
  function formText() {
    options($('f-type'), TYPES.map((k) => [k, t('t_' + k)])); options($('v-unit'), UNITS.map((k) => [k, t('unit_' + k)]));
    const fuel = $('f-type').value === 'fuel'; $('w-qty').hidden = $('w-full').hidden = !fuel; $('err').hidden = $('v-err').hidden = true;
    $('l-qty').textContent = t('qty') + (v() ? ' (' + t('unit_' + v().unit) + ')' : ''); $('l-amt').textContent = t('amount') + ' (' + cur + ')';
    $('form-h').textContent = $('btn-save').textContent = t(edit ? 'edit_entry' : 'add_entry'); if (edit) $('btn-save').textContent = t('save'); $('btn-cancel').hidden = !edit;
  }
  $('f-type').onchange = formText;
  $('btn-cancel').onclick = clearForm;
  $('form').onsubmit = (e) => {
    e.preventDefault();
    const type = $('f-type').value, date = $('f-date').value, err = $('err'), odo = $('f-odo').value === '' ? null : Math.round(+$('f-odo').value), qty = type === 'fuel' ? +$('f-qty').value : 0;
    if (!DAY.test(date)) return fail(err, t('err_date'), $('f-date'));
    if ($('f-odo').validity.badInput || odo === null && type !== 'other') return fail(err, t('err_odo'), $('f-odo'));
    if (odo !== null) { const [a, b] = E.range(v().list, date, edit); if (odo < a || odo > b) return fail(err, t('err_order', { a: num(a, 0), b: num(b, 0) }), $('f-odo')); }
    if (type === 'fuel' && !(qty > 0)) return fail(err, t('err_qty'), $('f-qty'));
    if (!$('f-amt').checkValidity()) return $('f-amt').reportValidity();
    const x = { id: edit || 'e' + uid(), type, date, odo, qty, amt: +$('f-amt').value || 0, full: type === 'fuel' && $('f-full').checked, note: $('f-note').value.trim() }, k = v().list.findIndex((i) => i.id === edit);
    if (k < 0) v().list.push(x); else v().list[k] = x;
    before = null; clearForm(); save(); draw();
  };
  $('list').onclick = (e) => {
    const b = e.target.closest('[data-id]'), x = b && v().list.find((i) => i.id === b.dataset.id); if (!x) return;
    if (b.dataset.act === 'del') { before = v().list; v().list = before.filter((i) => i !== x); if (edit === x.id) clearForm(); save(); draw(); $('undo-t').textContent = t('deleted', { name: t('t_' + x.type) + ', ' + nice(x.date) }); return; }
    edit = x.id; $('f-type').value = x.type; formText(); $('f-date').value = x.date; $('f-odo').value = x.odo === null ? '' : x.odo; $('f-qty').value = x.qty || ''; $('f-amt').value = x.amt || ''; $('f-full').checked = x.full || x.type !== 'fuel'; $('f-note').value = x.note || '';
    $('form').scrollIntoView({ block: 'center' }); $('f-odo').focus({ preventScroll: true });
  };
  $('btn-undo').onclick = () => { if (before) { v().list = before; before = null; save(); draw(); } };
  $('f-every').onchange = () => { v().every = Math.min(100000, Math.max(0, Math.round(+$('f-every').value || 0))); save(); draw(); };
  $('cur').onchange = () => { cur = $('cur').value; save(); formText(); draw(); };
  $('btn-csv').onclick = () => {
    const rows = [['date', 'type', 'odo', 'qty', 'fuel_unit', 'amount', 'currency', 'full_tank', 'note'].map((k) => t(k))];
    v().list.slice().sort(E.byDate).forEach((x) => rows.push([x.date, t('t_' + x.type), x.odo === null ? '' : x.odo, x.qty || '', x.qty ? t('unit_' + v().unit) : '', x.amt, cur, x.type === 'fuel' ? t(x.full ? 'yes' : 'no') : '', x.note || '']));
    EDU.download('vehicle-log.csv', EDU.csv.stringify(rows), 'text/csv');
  };

  /* ---------- page ---------- */
  function draw() {
    $('v-form').hidden = !adding; $('v-row').hidden = adding; $('btn-vcancel').hidden = !V.length; $('body').hidden = adding || !V.length; document.querySelectorAll('#body > [data-edu-view]').forEach((e) => { e.hidden = adding || !V.length; }); $('undo').hidden = !before || adding;
    if (!V.length) return;
    $('v-sel').replaceChildren(...V.map((x) => el('option', { value: x.id, text: x.name }))); $('v-sel').value = v().id; $('cur').value = cur; $('f-every').value = v().every || '';
    const L = v().list, S = E.summary(L, v().every, today()), box = (label, val, c) => el('div', { class: c || '' }, el('b', { text: val }), el('span', { text: label }));
    $('nums').replaceChildren(...(S.avg === null ? [el('div', { class: 'main' }, el('span', { text: t('need_two') }))] : [box(t('avg'), rate(S.avg), 'main'), box(t('last'), rate(S.last)), box(t('best'), rate(S.best))]),
      ...(S.perKm === null ? [] : [box(t('cost_km'), money(S.perKm, true))]), box(t('month_cost'), money(S.month)), box(t('year_cost'), money(S.year)), box(t('dist'), km(S.dist)));
    $('svc').textContent = S.left === null ? t('svc_none') : S.left >= 0 ? t('svc_left', { n: num(S.left, 0) }) : t('svc_due', { n: num(-S.left, 0) }); $('svc').className = S.left !== null && S.left < 0 ? 'late' : '';
    const T = S.tanks.slice(-12), mx = Math.max(1, ...T.map((x) => x.avg)); $('chart').hidden = T.length < 2;
    $('bars').replaceChildren(...T.map((x) => el('div', { class: 'mrow' }, el('span', { text: nice(x.date) }), el('i', { style: { width: x.avg / mx * 100 + '%' }, 'aria-hidden': 'true' }), el('b', { text: rate(x.avg) }))));
    $('empty').hidden = L.length > 0; $('btn-csv').disabled = !L.length;
    $('list').replaceChildren(...L.slice().sort(E.byDate).reverse().map((x) => el('li', {}, el('div', {},
      el('p', {}, el('b', { text: t('t_' + x.type) }), ' · ' + nice(x.date) + (x.odo === null ? '' : ' · ' + km(x.odo))),
      el('p', { text: [x.qty ? num(x.qty, 2) + ' ' + t('unit_' + v().unit) : '', x.amt ? money(x.amt, x.amt % 1) : '', x.full ? '✓ ' + t('full_tank') : ''].filter(Boolean).join(' · ') }),
      x.note ? el('p', { class: 'muted no-i18n', text: x.note }) : ''),
      el('div', { class: 'acts' }, el('button', { class: 'btn', 'data-act': 'edit', 'data-id': x.id, text: t('edit') }), el('button', { class: 'btn', 'data-act': 'del', 'data-id': x.id, text: t('delete') })))));
  }
  $('cur').replaceChildren(...Object.keys(CUR).map((c) => el('option', { value: c, text: c })));
  EDU.onLang(() => { formText(); draw(); });
  clearForm(); draw();
  window.__appTest = { vehicles: () => JSON.parse(JSON.stringify(V)) };
})();
