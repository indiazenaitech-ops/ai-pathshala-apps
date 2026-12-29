/* Renewal Reminder (apps/renewal-reminder): one list of trials, subscriptions, warranties and documents with their dates.
   Date rules and the .ics file are in engine.js. The list stays on this device (EDU.store('renewal-reminder')). */
(function () {
  'use strict';
  const E = window.RenewalEngine, store = EDU.store('renewal-reminder'), t = EDU.t, el = EDU.el;
  const $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'renewal-reminder', title: 'app_title', waKey: 'shell_wa_tool' });

  const CUR = { INR: 'en-IN', USD: 'en-US', GBP: 'en-GB', EUR: 'en-IE', AED: 'en-AE', AUD: 'en-AU', CAD: 'en-CA', SGD: 'en-SG', NPR: 'en-NP', [EDU.region.cur]: EDU.tag };
  const KINDS = ['trial', 'sub', 'warranty', 'doc'], CYC = ['w', 'm', 'q', 'h', 'y', 'n'], LEAD = [0, 1, 2, 3, 7, 15, 30];
  const okItem = (i) => i && i.id && typeof i.name === 'string' && KINDS.includes(i.kind) && CYC.includes(i.cyc) && /^\d{4}-\d\d-\d\d$/.test(i.date) && i.amt >= 0 && LEAD.includes(i.lead);
  let L = (store.get('items', []) || []).filter(okItem), cur = CUR[store.get('cur', '')] ? store.get('cur') : EDU.region.cur;
  let edit = null, kind = 'trial', before = null;

  const save = () => { store.set('items', L); store.set('cur', cur); };
  const money = (v) => new Intl.NumberFormat(CUR[cur], { style: 'currency', currency: cur, maximumFractionDigits: v % 1 ? 2 : 0 }).format(v);
  const dfmt = (d, o) => { try { return new Intl.DateTimeFormat(EDU.lang + '-IN', Object.assign({ numberingSystem: 'latn', calendar: 'gregory' }, o)).format(d); } catch (e) { return E.iso(d); } };
  const nice = (s) => dfmt(E.day(s), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const when = (g) => g === 0 ? t('today') : g === 1 ? t('tomorrow') : g === -1 ? t('yesterday') : g > 0 ? t('in_n', { n: g }) : t('ago_n', { n: -g });
  const lead = (n) => n === 0 ? t('r0') : n === 1 ? t('r1') : t('rn', { n });
  const live = () => L.filter((i) => !i.done).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  function gcal(it) {
    const e = E.day(it.date); e.setDate(e.getDate() + 1);
    const p = new URLSearchParams({ action: 'TEMPLATE', text: it.name + ': ' + t('k_' + it.kind), dates: it.date.replace(/-/g, '') + '/' + E.iso(e).replace(/-/g, '') }), r = E.rrule(it);
    if (r) p.set('recur', r);
    return 'https://calendar.google.com/calendar/render?' + p;
  }

  /* ---------- form ---------- */
  function options(sel, list) { const v = sel.value; sel.replaceChildren(...list.map(([k, s]) => el('option', { value: k, text: s }))); if (list.some(([k]) => String(k) === v)) sel.value = v; }
  function formText() {
    options($('f-cyc'), CYC.map((c) => [c, t('c_' + c)])); options($('f-lead'), LEAD.map((n) => [n, lead(n)]));
    $('form-h').textContent = (edit ? t('edit_item') + ': ' : '') + t('k_' + kind);
    $('l-date').textContent = t('d_' + kind); $('l-amt').textContent = t(kind === 'trial' ? 'p_trial' : kind === 'sub' ? 'p_sub' : 'p_opt');
    $('w-cyc').hidden = kind === 'warranty'; $('err').hidden = true;
    document.querySelectorAll('[data-new]').forEach((b) => { const on = !$('form').hidden && b.dataset.new === kind; b.classList.toggle('btn-primary', on); b.setAttribute('aria-pressed', on); });
  }
  function open(k, it) {
    const typed = !it && !$('form').hidden && !edit;                 /* changing the type keeps what was already typed */
    kind = k; edit = it ? it.id : null; $('form').hidden = false; formText();
    if (it) { $('f-name').value = it.name; $('f-date').value = it.date; $('f-amt').value = it.amt || ''; $('f-cyc').value = it.cyc; $('f-lead').value = it.lead; $('f-note').value = it.note || ''; }
    else {
      if (!typed) $('f-name').value = $('f-date').value = $('f-amt').value = $('f-note').value = '';
      $('f-cyc').value = k === 'doc' ? 'y' : k === 'warranty' ? 'n' : 'm'; $('f-lead').value = k === 'doc' || k === 'warranty' ? 30 : 3;
    }
    $('f-name').focus();
  }
  function shut() { $('form').hidden = true; edit = null; formText(); }
  document.querySelectorAll('[data-new]').forEach((b) => { b.onclick = () => open(b.dataset.new); });
  $('btn-cancel').onclick = shut;
  $('form').onsubmit = (e) => {
    e.preventDefault();
    const name = $('f-name').value.trim(), date = $('f-date').value, raw = $('f-amt').value, amt = raw === '' ? 0 : +raw;
    const bad = !name ? ['err_name', 'f-name'] : !/^\d{4}-\d\d-\d\d$/.test(date) ? ['err_date', 'f-date'] : !(amt >= 0) || $('f-amt').validity.badInput ? ['err_price', 'f-amt'] : null;
    if (bad) { $('err').textContent = t(bad[0]); $('err').hidden = false; $(bad[1]).focus(); return; }
    const old = L.find((i) => i.id === edit);
    put({ id: edit || 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, kind, date, anchor: old && old.date === date && old.anchor || E.day(date).getDate(), amt, cyc: kind === 'warranty' ? 'n' : $('f-cyc').value, lead: +$('f-lead').value, note: $('f-note').value.trim(), done: !!(old && old.done) });
    shut();
  };

  /* ---------- changes, with one step of undo ---------- */
  function put(it) { const k = L.findIndex((i) => i.id === it.id); if (k < 0) L.push(it); else L[k] = it; before = null; save(); draw(); }
  function undoable(msg, fn) { const copy = JSON.stringify(L); fn(); before = copy; save(); draw(); $('undo-t').textContent = msg; }
  $('btn-undo').onclick = () => { if (before) { L = JSON.parse(before); before = null; save(); draw(); } };
  const act = {
    edit: (i) => open(i.kind, i),
    del: (i) => undoable(t('deleted', { name: i.name }), () => { L = L.filter((x) => x.id !== i.id); if (edit === i.id) shut(); }),
    done: (i) => undoable(i.name + (i.amt && i.cyc !== 'n' ? ': ' + t('saved_year', { amt: money(Math.round(i.amt * E.PER[i.cyc])) }) : ': ' + t('ended')), () => { L = L.map((x) => x.id === i.id ? Object.assign({}, x, { done: true }) : x); }),
    back: (i) => put(Object.assign({}, i, { done: false })),
    kept: (i) => { const d = E.rolled(i); undoable(i.name + ': ' + nice(d), () => { L = L.map((x) => x.id === i.id ? Object.assign({}, x, { kind: x.kind === 'trial' ? 'sub' : x.kind, date: d }) : x); }); }
  };
  document.getElementById('app').addEventListener('click', (e) => { const b = e.target.closest('[data-act]'), i = b && L.find((x) => x.id === b.dataset.id); if (i) act[b.dataset.act](i); });

  /* ---------- page ---------- */
  function buttons(i, all) {
    const b = (a, s, c) => el('button', { class: 'btn' + (c || ''), 'data-act': a, 'data-id': i.id, text: s }), out = [];
    if (i.done) return [b('back', t('back')), b('del', t('delete'))];
    if (E.gap(i.date) <= 0 && i.cyc !== 'n') out.push(b('kept', t('kept'), ' btn-primary'));
    out.push(b('done', t('cancelled')), el('a', { class: 'btn', href: gcal(i), target: '_blank', rel: 'noopener noreferrer', text: '📅 ' + t('gcal') }));
    if (all) out.push(b('edit', t('edit')), b('del', t('delete')));
    return out;
  }
  const price = (i) => i.amt ? money(i.amt) + ' · ' + t('c_' + i.cyc) : '';
  function draw() {
    const on = live(), n = on[0];
    $('cur').value = cur; $('undo').hidden = !before; $('money').hidden = !L.length; $('btn-ics').disabled = !on.length; $('btn-clear').hidden = !L.length;
    $('next').replaceChildren(...(n ? [el('p', { class: 'when', text: when(E.gap(n.date)) }), el('h3', { class: 'no-i18n', text: n.name }), el('p', { text: t('d_' + n.kind) + ': ' + nice(n.date) }), n.amt ? el('p', { text: price(n) }) : '', n.note ? el('p', { class: 'muted no-i18n', text: n.note }) : '', el('div', { class: 'acts' }, ...buttons(n))] : [el('p', { class: 'muted', text: t('empty_p') })]).filter(Boolean));
    const year = (k) => on.filter((i) => i.kind === k).reduce((s, i) => s + i.amt * E.PER[i.cyc], 0), tr = year('trial');
    $('sums').replaceChildren(...[el('div', { class: 'sum' }, el('b', { text: money(Math.round(year('sub'))) }), el('span', { text: t('year_subs') })), tr ? el('div', { class: 'sum bad' }, el('b', { text: money(Math.round(tr)) }), el('span', { text: t('year_trials') })) : ''].filter(Boolean));
    const M = E.months(on).filter((m) => m.v), mx = Math.max(1, ...M.map((m) => m.v));
    $('months').replaceChildren(...M.map((m) => el('div', { class: 'mrow' }, el('span', { text: dfmt(m.d, { month: 'short', year: '2-digit' }) }), el('i', { style: { width: m.v / mx * 100 + '%' }, 'aria-hidden': 'true' }), el('b', { text: money(Math.round(m.v)) }))));
    const q = $('q').value.trim().toLowerCase(), f = $('show').value;
    const rows = (f === 'done' ? L.filter((i) => i.done) : on.filter((i) => !f || i.kind === f)).filter((i) => !q || (i.name + ' ' + i.note).toLowerCase().includes(q));
    $('list').replaceChildren(...rows.map((i) => { const g = E.gap(i.date);
      return el('li', { class: 'card item' + (i.done ? ' off' : g <= Math.max(i.lead, 3) ? ' hot' : '') }, el('div', {}, ...[el('h3', { class: 'no-i18n', text: i.name }), el('p', { text: t('d_' + i.kind) + ': ' + nice(i.date) }), i.amt ? el('p', { text: price(i) }) : '', i.note ? el('p', { class: 'muted no-i18n', text: i.note }) : ''].filter(Boolean)), el('div', { class: 'when', text: i.done ? '✓' : when(g) }), el('div', { class: 'acts' }, ...buttons(i, true))); }));
    $('none').hidden = rows.length > 0;
  }
  function text() { options($('show'), [['', t('all_items')], ...KINDS.map((k) => [k, t('k_' + k)]), ['done', t('ended')]]); formText(); draw(); }
  $('cur').replaceChildren(...Object.keys(CUR).map((c) => el('option', { value: c, text: c })));
  $('cur').onchange = () => { cur = $('cur').value; save(); draw(); };
  $('q').oninput = $('show').onchange = draw;
  const ics = () => E.calendar(live(), money, (i) => t('k_' + i.kind));
  $('btn-ics').onclick = () => { EDU.download('renewals.ics', ics(), 'text/calendar'); EDU.toast(t('ics_ok'), 5000); };
  $('btn-clear').onclick = () => { if (confirm(t('confirm_reset'))) { L = []; before = null; save(); shut(); draw(); } };
  EDU.onLang(text);
  text();
  window.__appTest = { items: () => JSON.parse(JSON.stringify(L)), ics };
})();
