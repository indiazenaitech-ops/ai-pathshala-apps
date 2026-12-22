/* Interest (Byaj) Calculator (apps/byaj-calculator): interest between two dates, with money paid back in between.
   The maths is in engine.js. What is typed stays on this device (EDU.store('byaj-calculator')). */
(function () {
  'use strict';
  const E = window.ByajEngine, store = EDU.store('byaj-calculator'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'byaj-calculator', title: 'app_title', waKey: 'shell_wa_tool' });
  const CUR = { INR: 'en-IN', USD: 'en-US', GBP: 'en-GB', EUR: 'en-IE', AED: 'en-AE', AUD: 'en-AU', CAD: 'en-CA', SGD: 'en-SG', NPR: 'en-NP' };
  const COMP = [[0, 'simple'], [1, 'c_m'], [3, 'c_q'], [6, 'c_h'], [12, 'c_y']];
  const today = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  const fresh = () => ({ amt: '10000', rate: '2', per: 'm', from: E.plus(today(), -12), till: today(), comp: 0, count: 'cal', cur: 'INR', pays: [] });
  let F = Object.assign(fresh(), store.get('form', {})), last = null;
  if (!CUR[F.cur]) F.cur = 'INR'; if (!Array.isArray(F.pays)) F.pays = [];
  const save = () => store.set('form', F);
  const money = (n) => { const r = Math.round(n * 100) / 100; return new Intl.NumberFormat(CUR[F.cur], { style: 'currency', currency: F.cur, minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(r || 0); };
  const pct = (n) => EDU.fmt(Math.round(n * 100) / 100, { maximumFractionDigits: 2 });
  const nice = (s) => { const [y, m, d] = s.split('-').map(Number); try { return new Intl.DateTimeFormat(EDU.lang + '-IN', { numberingSystem: 'latn', calendar: 'gregory', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d)); } catch (e) { return s; } };
  function options(sel, list, v) { sel.replaceChildren(...list.map(([k, s]) => el('option', { value: k, text: s }))); sel.value = v; }

  const FIELDS = { 'f-amt': 'amt', 'f-rate': 'rate', 'f-per': 'per', 'f-from': 'from', 'f-till': 'till', 'f-comp': 'comp', 'f-count': 'count', cur: 'cur' };
  for (const id in FIELDS) $(id).addEventListener('input', () => { F[FIELDS[id]] = id === 'f-comp' ? +$(id).value : $(id).value; save(); if (id === 'cur') labels(); show(); });

  function labels() {
    options($('f-per'), [['m', t('per_m')], ['y', t('per_y')]], F.per); options($('f-comp'), COMP.map(([k, s]) => [k, t(s)]), F.comp);
    options($('f-count'), [['cal', t('ct_cal')], ['day', t('ct_day')]], F.count); options($('cur'), Object.keys(CUR).map((c) => [c, c]), F.cur);
    $('l-amt').textContent = t('amount') + ' (' + F.cur + ')'; $('btn-pay').textContent = '+ ' + t('pay_add');
    for (const id of ['f-amt', 'f-rate', 'f-from', 'f-till']) $(id).value = F[FIELDS[id]];
  }
  function pays() {
    $('pays').replaceChildren(...F.pays.map((p, i) => {
      const a = el('input', { type: 'number', min: 0, step: 'any', inputmode: 'decimal', value: p.amt }), d = el('input', { type: 'date', value: p.date }), x = el('button', { class: 'btn', type: 'button', text: '✕' });
      x.setAttribute('aria-label', t('delete')); a.oninput = () => { p.amt = a.value; save(); show(); }; d.oninput = () => { p.date = d.value; save(); show(); };
      x.onclick = () => { F.pays.splice(i, 1); save(); pays(); show(); $('btn-pay').focus(); };
      return el('div', { class: 'pay' }, el('label', { class: 'field d' }, el('span', { text: t('date') }), d), el('label', { class: 'field' }, el('span', { text: t('w_pay') + ' (' + F.cur + ')' }), a), x);
    }));
    $('btn-pay').disabled = F.pays.length >= 60;
  }
  $('btn-pay').onclick = () => { F.pays.push({ date: '', amt: '' }); save(); pays(); show(); $('pays').lastElementChild.querySelector('input').focus(); };

  function read() {
    const amt = +F.amt, rate = +F.rate;
    if (!(amt > 0) || amt > 1e13) return t('err_amt');
    if (F.rate === '' || !(rate >= 0) || rate > 1000) return t('err_rate');
    if (!E.ok(F.from) || !E.ok(F.till) || F.till <= F.from || E.days(F.from, F.till) > 36600) return t('err_dates');
    const list = F.pays.filter((p) => p.amt !== '' || p.date);
    if (list.some((p) => !(+p.amt > 0) || !E.ok(p.date) || p.date < F.from || p.date > F.till)) return t('err_pay');
    return { amt, rate, per: F.per === 'y' ? 'y' : 'm', from: F.from, till: F.till, comp: COMP.some(([k]) => k === F.comp) ? F.comp : 0, count: F.count === 'day' ? 'day' : 'cal', pays: list.map((p) => ({ date: p.date, amt: +p.amt })) };
  }
  const time = (r, o) => o.count === 'day' ? t('time_d', { n: EDU.fmt(r.days) }) : t('time_md', { m: r.span.m, d: r.span.d });
  function show() {
    const o = read(), bad = typeof o === 'string'; $('err').hidden = !bad; $('res').hidden = $('steps').hidden = bad; last = null;
    if (bad) { $('err').textContent = o; return; }
    const r = E.work(o); last = { o, r };
    $('r-total').textContent = money(r.total); $('r-extra').textContent = r.extra > 0.005 ? t('extra', { amt: money(r.extra) }) : '';
    const box = (k, v) => el('div', {}, el('b', { text: v }), el('span', { text: t(k) }));
    $('nums').replaceChildren(box('interest', money(r.interest)), box('amount', money(o.amt)), ...(r.paid ? [box('paid', money(r.paid))] : []), box('time', time(r, o)));
    $('r-year').textContent = year(r);
    $('steps').hidden = r.rows.length < 3;
    const W = { start: 'w_start', comp: 'w_comp', pay: 'w_pay', end: 'w_end' };
    $('rows').replaceChildren(...r.rows.map((x) => el('tr', {}, el('td', { text: nice(x.date) }), el('td', { text: t(W[x.kind]) }), el('td', { text: x.kind === 'start' ? '' : money(x.interest) }), el('td', { text: x.pay ? money(x.pay) : '' }), el('td', { text: money(x.left) }))),
      el('tr', { class: 'sum' }, el('td', { text: '' }), el('td', { colspan: 3, text: t('total') }), el('td', { text: money(r.total) })));
  }
  const year = (r) => [t('yearly', { n: pct(r.year) }), r.yearC !== null && pct(r.yearC) !== pct(r.year) ? t('yearly_c', { n: pct(r.yearC) }) : ''].filter(Boolean).join(' ');
  $('btn-copy').onclick = () => {
    const { o, r } = last;
    EDU.copy([t('amount') + ': ' + money(o.amt), nice(o.from) + ' – ' + nice(o.till) + ' (' + time(r, o) + ')', t('rate') + ': ' + pct(o.rate) + ' ' + t(o.per === 'y' ? 'per_y' : 'per_m'), t('ioi') + ': ' + t(COMP.find(([k]) => k === o.comp)[1]), t('interest') + ': ' + money(r.interest)]
      .concat(o.pays.map((p) => t('w_pay') + ', ' + nice(p.date) + ': ' + money(p.amt)), [t('total') + ': ' + money(r.total)], r.extra > 0.005 ? [t('extra', { amt: money(r.extra) })] : []).join('\n'));
  };
  $('btn-print').onclick = () => window.print();
  $('btn-reset').onclick = () => { if (!confirm(t('confirm_reset'))) return; F = fresh(); save(); labels(); pays(); show(); };
  EDU.onLang(() => { labels(); pays(); show(); });
  labels(); pays(); show();
  window.__appTest = { result: () => last && { total: last.r.total, interest: last.r.interest, rows: last.r.rows.length } };
})();
