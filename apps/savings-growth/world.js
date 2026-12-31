/* Outside India this tool is a compound interest calculator: a start amount, monthly deposits, daily to yearly compounding, up to three rates
   side by side. No Indian schemes. Its sums, its texts (English in every language) and its page are all in this file; app.js hands over to it.
   Kept apart from the Indian entries, per currency: EDU.store('savings-growth') 'w_USD' ...; opened as savings-growth/#cd (one deposit, the rate as an APY) it keeps its numbers in 'w_USD_cd', so what stood here before stays as it was. */
(function (root) {
  'use strict';
  /* p: { start, add (every month), rate (% a year), per (times a year interest is added: 365, 12, 4, 1), years, early (deposit on the first day of the month) }
     Between two interest days a deposit earns its share of the period, so 12 months always make one full year at that rate. */
  function run(p) {
    const ok = [p.start, p.add, p.rate, p.years].every((x) => Number.isFinite(x) && x >= 0);
    if (!ok || !(p.start + p.add > 0) || p.start > 1e12 || p.add > 1e12 || p.rate > 50 || p.years < 1 || p.years > 50 || p.years % 1 || ![365, 12, 4, 1].includes(p.per)) return null;
    const g = Math.pow(1 + p.rate / 100 / p.per, p.per / 12), rows = []; let v = p.start, paid = p.start;
    for (let m = 1; m <= p.years * 12; m++) { v = p.early ? (v + p.add) * g : v * g + p.add; paid += p.add; if (m % 12 === 0) rows.push({ y: m / 12, paid, value: v }); }
    return { rows, paid, value: v, gain: v - paid, real: (Math.pow(1 + p.rate / 100 / p.per, p.per) - 1) * 100 };
  }
  /* years until an amount has doubled, without deposits */
  const doubles = (real) => (real > 0 ? Math.log(2) / Math.log(1 + real / 100) : Infinity);
  root.SAVE_WORLD = { run, doubles };
  if (typeof document === 'undefined' || !root.EDU || !EDU.abroad) return;

  /* ---------- the page, before the frame is built ---------- */
  const el = EDU.el, $ = (i) => document.getElementById(i), among = (s) => (' ' + s + ' ').includes(' ' + EDU.region.c + ' ');
  document.querySelectorAll('main [data-in]').forEach((e) => e.remove());
  /* these texts are in English in every language */
  Object.keys(root.APP_WORLD).forEach((k) => Object.keys(root.APP_STRINGS).forEach((L) => { root.APP_STRINGS[L][k] = root.APP_WORLD[k]; }));
  document.querySelectorAll('main .stack, main .tips').forEach((e) => { e.lang = 'en'; e.dir = 'ltr'; });

  /* what a savings account's yearly rate "with compounding" is called: Regulation DD (US), NS&I (UK), CCPC (Ireland) */
  const EFF = among('US') ? 'APY' : among('GB IE') ? 'AER' : '';
  const TX = {
    start: 'Starting amount', add: 'Deposit every month', rate: 'Interest rate a year (%)', per: 'Compounding', years: 'Years', early: 'Deposits are made', infl: 'Prices rise a year by (%)', b: 'Second rate (%)', c: 'Third rate (%)',
    365: 'Daily', 12: 'Monthly', 4: 'Quarterly', 1: 'Yearly', first: 'at the start of the month', last: 'at the end of the month',
    hint: EFF ? 'Does your bank give the rate as ' + EFF + '? Then choose Yearly: ' + EFF + ' already includes the compounding.' : 'If the rate your bank gives already includes the compounding (an effective yearly rate), choose Yearly.',
    real: 'With compounding this is {r}% a year' + (EFF ? ' (' + EFF + ')' : '') + '.', dbl: 'At this rate money doubles in about {n} years.', cmp: 'Compare interest rates', more: '{a} more', less: '{a} less', bal: 'Balance', csv: 'Table as a CSV file', taxes: 'Tax and bank fees are not counted. Rates can change over the years.'
  };

  /* the last column of the table; when deposits are made and what prices do: the Settings tab on a phone; other rates: a card of their own */
  const th = document.querySelector('#tab th:last-child'); th.removeAttribute('data-i18n'); th.textContent = TX.bal;
  $('fields').after(el('p', { class: 'muted', id: 'apy', text: TX.hint }), el('div', { class: 'w-f', id: 'w-set', 'data-edu-pane': 'settings', lang: 'en', dir: 'ltr' }));
  $('grow').before(el('section', { class: 'card', id: 'w-cmp' }, el('h2', { text: TX.cmp }), el('div', { class: 'w-f', id: 'w-rates' }), el('div', { id: 'w-ways', 'aria-live': 'polite', hidden: true })));
  $('cmp').remove(); $('note').textContent = TX.taxes; $('gain').parentNode.after(el('p', { class: 'muted', id: 'real' }));

  root.SAVE_WORLD.start = function () {
    const t = EDU.t, store = EDU.store('savings-growth'), dec = EDU.region.d ? 2 : 0; let KEY = 'w_' + EDU.region.cur;
    const nf = (n, d) => new Intl.NumberFormat(EDU.tag, { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).format(n), cash = (n) => EDU.cur + nf(n, n < 1e7 ? dec : 0), whole = (n) => EDU.cur + nf(Math.round(n)), coin = (n) => Math.round(n * Math.pow(10, dec)) / Math.pow(10, dec), pct = (n) => new Intl.NumberFormat(EDU.tag, { maximumFractionDigits: 2 }).format(n);
    /* "10,000", "$10,000", "5%", where people write 12,50 also that; '' = nothing typed */
    const read = (s, money) => { s = String(s).split(EDU.region.s).join('').replace(/[\s'’\u00a0%]/g, ''); if (!s) return NaN; if (money && EDU.region.k && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); if (!s.includes('.') && /^\d+,\d{1,2}$/.test(s) && (EDU.region.k || /^0,/.test(s))) s = s.replace(',', '.'); s = s.replace(/,/g, ''); return /^(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN; };
    const P = {};
    function load(more) {
      const D = Object.assign({ start: EDU.sample(200000), add: EDU.sample(4000), rate: 5, per: 12, years: 10, early: 0, infl: 2, b: '', c: '' }, more), saved = store.get(KEY, null) || {};
      Object.keys(D).forEach((k) => { const v = saved[k]; P[k] = k === 'per' ? ([365, 12, 4, 1].includes(v) ? v : D.per) : k === 'early' ? (v ? 1 : 0) : v === '' || (typeof v === 'number' && Number.isFinite(v) && v >= 0) ? v : D[k]; });
    }
    load();

    /* ---------- the form ---------- */
    const val = (k) => (P[k] === '' ? NaN : P[k]);
    function box(k, max, step, min) {
      const money = k === 'start' || k === 'add', show = () => (P[k] === '' ? '' : new Intl.NumberFormat(EDU.tag, { maximumFractionDigits: 2, useGrouping: money }).format(P[k])), i = el('input', { id: 'f-' + k, type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: '18' });
      const f = el('label', { class: 'field' }, el('span', { text: money ? TX[k] + ' (' + EDU.region.s + ')' : TX[k] }), i); let s = null;
      if (max) { s = el('input', { type: 'range', min: String(min || 0), max: String(max), step: String(step), 'aria-label': TX[k] }); s.oninput = () => { P[k] = Number(s.value); i.value = show(); draw(); }; f.append(s); f.classList.add('sl'); }
      const set = () => { if (s) s.value = String(P[k] || 0); }; i.value = show(); set(); i.oninput = () => { const n = read(i.value, money); P[k] = Number.isNaN(n) ? '' : n; set(); draw(); }; i.onchange = () => { if (P[k] !== '') i.value = show(); }; return f;
    }
    function pick(k, list) { const s = el('select', { id: 'f-' + k }); list.forEach(([v, x]) => s.append(el('option', { value: String(v), text: x }))); s.value = String(P[k]); s.onchange = () => { P[k] = Number(s.value); draw(); }; return el('label', { class: 'field' }, el('span', { text: TX[k] }), s); }
    function form() {
      $('fields').replaceChildren(box('start', EDU.sample(2000000), EDU.sample(10000)), box('add', EDU.sample(40000), EDU.sample(500)), box('rate', 15, 0.05), box('years', 50, 1, 1), pick('per', [365, 12, 4, 1].map((n) => [n, TX[n]])));
      $('w-set').replaceChildren(pick('early', [[0, TX.last], [1, TX.first]]), box('infl', 10, 0.5)); $('w-rates').replaceChildren(box('b'), box('c'));
    }
    form();
    $('btn-wa').before(el('button', { class: 'btn', type: 'button', id: 'btn-csv', text: TX.csv, onclick: csv }));

    /* ---------- the answer ---------- */
    const args = (rate) => ({ start: P.start === '' ? 0 : P.start, add: P.add === '' ? 0 : P.add, rate, per: P.per, years: val('years'), early: !!P.early });
    let R = null;
    function draw() {
      store.set(KEY, P); R = run(args(val('rate'))); $('bad').hidden = !!R; $('res').hidden = $('grow').hidden = $('w-cmp').hidden = !R; $('w-ways').hidden = true; if (!R) return;
      const infl = val('infl') <= 50 ? val('infl') : 0, last = P.years; $('value').textContent = cash(R.value); $('paid').textContent = cash(R.paid); $('gain').textContent = cash(coin(R.value) - coin(R.paid));
      $('real').textContent = R.real ? (P.per > 1 ? TX.real.replace('{r}', pct(R.real)) + ' ' : '') + (doubles(R.real) < 100 ? TX.dbl.replace('{n}', pct(Math.round(doubles(R.real) * 10) / 10)) : '') : '';
      $('today').hidden = !infl; $('today').textContent = t('today', { a: whole(R.value / Math.pow(1 + infl / 100, last)) }); $('ring').style.setProperty('--p', Math.min(100, R.paid / R.value * 100).toFixed(2) + '%');
      const others = ['b', 'c'].map(val).filter((x) => Number.isFinite(x)).map((x) => [x, run(args(x))]).filter((x) => x[1]);
      if (others.length) { const all = [[P.rate, R]].concat(others), top = Math.max(...all.map((x) => x[1].value)); $('w-ways').hidden = false; $('w-ways').replaceChildren(...all.map(([rate, r], i) => { const bar = el('i', {}, el('i')), d = coin(r.value) - coin(R.value); bar.style.width = r.value / top * 100 + '%'; bar.firstChild.style.width = Math.min(100, r.paid / r.value * 100) + '%'; return el('div', { class: 'way', 'data-c': String(i) }, el('div', {}, el('span', { text: pct(rate) + '%' }), el('b', { text: cash(r.value) })), bar, i ? el('p', { class: 'muted', text: TX[d < 0 ? 'less' : 'more'].replace('{a}', cash(Math.abs(d))) }) : ''); })); }
      const top = Math.max(...R.rows.map((x) => x.value)); $('bars').replaceChildren(...R.rows.map((x) => { const b = el('i', {}, el('i')); b.style.height = Math.max(1, x.value / top * 100) + '%'; b.firstChild.style.height = Math.min(100, x.paid / x.value * 100) + '%'; return b; }));
      $('ax').replaceChildren(el('span', { text: '1' }), el('span', { text: t('th_y') }), el('span', { text: String(last) })); $('ax').hidden = R.rows.length < 2;
      /* big sums (rupiah, dong, naira) without the sign, so that four columns fit on a phone */
      const cell = R.value < 1e7 ? whole : (n) => nf(Math.round(n));
      $('table').replaceChildren(...R.rows.map((x) => el('tr', {}, el('td', { text: String(x.y) }), el('td', { text: cell(x.paid) }), el('td', { text: cell(x.value - x.paid) }), el('td', { text: cell(x.value) }))));
      const a = args(P.rate); $('btn-wa').href = EDU.waLink([t('app_title'), '', TX.start + ': ' + cash(a.start), TX.add + ': ' + cash(a.add), TX.rate + ': ' + pct(P.rate) + ' (' + TX[P.per].toLowerCase() + ')', TX.years + ': ' + last, '', t('res_h') + ': ' + cash(R.value), t('paid') + ': ' + cash(R.paid), t('gain') + ': ' + cash(coin(R.value) - coin(R.paid))].concat(others.length ? [''].concat(others.map((x) => pct(x[0]) + '%: ' + cash(x[1].value))) : [], ['', TX.taxes]).join('\n'));
    }
    /* where people write 12,50 their spreadsheet wants ; between the columns */
    function csv() { const k = EDU.region.k, n = (x) => { const s = x.toFixed(dec); return k ? s.replace('.', ',') : s; }; EDU.download('compound-interest.csv', '\ufeff' + [[t('th_y'), t('paid'), t('gain'), TX.bal]].concat(R.rows.map((x) => [x.y, n(x.paid), n(x.value - x.paid), n(x.value)])).map((r) => r.join(k ? ';' : ',')).join('\r\n') + '\r\n', 'text/csv'); }
    $('btn-print').onclick = () => window.print(); EDU.onLang(() => draw()); draw(); root.__appTest = { p: () => P, r: () => R };
    /* savings-growth/#cd: one deposit, nothing every month, a yearly rate that already includes the compounding */
    root.SAVE_WORLD.cd = () => { KEY = 'w_' + EDU.region.cur + '_cd'; load({ add: 0, rate: 4, per: 1, years: 5 }); form(); draw(); };
  };
})(typeof window === 'undefined' ? globalThis : window);
