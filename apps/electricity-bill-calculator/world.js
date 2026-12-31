/* Outside India: what an appliance costs to run, at the price on the visitor's own bill. No tariffs, taxes or star ratings are built in: the person types the price.
   app.js hands over to EBC_WORLD.start(). Kept apart from the Indian numbers: EDU.store('electricity-bill-calculator') 'w_' + currency.
   Watts are typical values. Read on 31 December 2026: Virginia Tech Extension 2901-9014 (homes on 120 V); for 230 V the ranges of National Energy Action (nea.org.uk, 2024: kettle, dryer, oven,
   washing machine, iron, heater, shower ...); Japan: the watts on makers' and Toyota's lists (JAPAN); home charging of a car 7.2 kW: afdc.energy.gov. The rest: usual ratings; the page asks people to look at the label. */
(function (root) {
  'use strict';
  /* id: name, watts on 230 V, watts on 120 V, hours a day, days a week, group, hint (c = switches itself on and off, h = heats only part of the time) */
  const LIST = [
    ['fridge', 'Refrigerator', 150, 150, 8, 7, 'k', 'c'], ['freezer', 'Freezer', 120, 120, 8, 7, 'k', 'c'], ['oven', 'Electric oven', 2200, 2400, 0.75, 4, 'k'], ['hob', 'Electric stove, one burner', 1800, 1800, 0.75, 6, 'k'], ['micro', 'Microwave', 1200, 1100, 0.25, 7, 'k'], ['kettle', 'Electric kettle', 3000, 1500, 0.25, 7, 'k'], ['coffee', 'Coffee maker', 1000, 1000, 0.25, 7, 'k'], ['toaster', 'Toaster', 900, 900, 0.1, 7, 'k'], ['airfry', 'Air fryer', 1500, 1500, 0.4, 4, 'k'], ['dish', 'Dishwasher', 1800, 1800, 0.6, 5, 'k', 'h'],
    ['washer', 'Washing machine', 2000, 500, 0.4, 4, 'l', 'h'], ['dryer', 'Clothes dryer', 2500, 3000, 0.9, 3, 'l'], ['iron', 'Iron', 2000, 1200, 0.5, 1, 'l'], ['vacuum', 'Vacuum cleaner', 800, 1200, 0.5, 2, 'l'],
    ['heater', 'Space heater', 2000, 1500, 4, 7, 'h', 'c'], ['blanket', 'Electric blanket', 100, 100, 2, 7, 'h'], ['water', 'Electric water heater', 3000, 4500, 2, 7, 'h', 'c'], ['shower', 'Electric shower', 9000, 0, 0.15, 7, 'h'], ['ac', 'Air conditioner, one room', 1000, 1000, 6, 7, 'h', 'c'], ['cac', 'Central air conditioner', 3500, 3500, 6, 7, 'h', 'c'], ['fan', 'Fan', 50, 50, 8, 7, 'h'], ['cfan', 'Ceiling fan', 65, 65, 8, 7, 'h'], ['dehum', 'Dehumidifier', 400, 600, 6, 7, 'h', 'c'],
    ['tv', 'TV', 100, 100, 4, 7, 'e'], ['console', 'Game console', 150, 150, 2, 5, 'e'], ['pc', 'Desktop computer and screen', 150, 150, 4, 5, 'e'], ['laptop', 'Laptop', 50, 50, 6, 5, 'e'], ['router', 'Wi-Fi router', 10, 10, 24, 7, 'e'], ['phone', 'Phone charger', 10, 10, 2, 7, 'e'], ['led', 'LED bulb', 9, 9, 5, 7, 'e'], ['bulb', 'Old light bulb', 60, 60, 5, 7, 'e'], ['hair', 'Hair dryer', 1800, 1500, 0.15, 5, 'e'],
    ['ev', 'Electric car, home charger', 7200, 7200, 1.5, 6, 'c'], ['evs', 'Electric car, ordinary socket', 2300, 1400, 6, 6, 'c'], ['pool', 'Pool pump', 1100, 1500, 6, 7, 'c']
  ];
  const GROUP = { k: 'Kitchen', l: 'Laundry and cleaning', h: 'Heating, cooling, hot water', e: 'Living room, office, light', c: 'Car and pool' }, HOME = ['fridge', 'dish', 'washer', 'dryer', 'tv', 'laptop', 'router', 'led'];
  /* countries with about 100 to 127 V in the socket */
  const LOW = ' US CA MX PR TW JP CO VE EC DO CR PA GT HN SV NI CU HT JM BS BB BZ TT GU VI ', M = 365 / 12;
  /* names in Britain and Ireland; outside North America a "space heater" is an electric heater; central air conditioning only where homes often have it */
  const UK = { fridge: 'Fridge', hob: 'Hob, one ring', dryer: 'Tumble dryer', water: 'Immersion heater', pc: 'Desktop computer and monitor' }, COOL = ' US CA MX AU AE SA QA KW BH OM ';
  /* Japan: 100 V and 1,500 W from a socket, so what heats is smaller there */
  const JAPAN = { heater: 1200, hair: 1200, kettle: 1200, dryer: 1200, oven: 1300 };
  const kwh = (x, days) => x.w * x.q * x.h * (x.d / 7) * days / 1000;
  /* a bill: units over a number of days; p = { price, price2, above (kWh a month at the first price), day (standing charge a day), tax } */
  function bill(units, days, p) {
    const line = p.above > 0 && p.price2 > 0 ? p.above * days / M : Infinity, low = Math.min(units, line), high = units - low, energy = low * p.price + (high > 0 ? high * p.price2 : 0), stand = (p.day || 0) * days, tax = (energy + stand) * (p.tax || 0) / 100;
    return { units, low, high, energy, stand, tax, total: energy + stand + tax };
  }
  /* "0.245", "24.5p", "17¢", "30 ct/kWh", "0,30", "£0.25 per kWh" -> the price in whole money, NaN = not a price ("2,500" is two thousand five hundred).
     big: where people write 12,50 and money has big numbers, "1.444" is one thousand four hundred and forty-four */
  function price(s, sign, big) {
    s = String(s).toLowerCase(); if (sign) s = s.split(sign.toLowerCase()).join(''); s = s.replace(/\s/g, '').replace(/(\/|per|a)?(kwh|unit|day|month)$/, ''); let small = 1; const m = /(¢|p|pence|penny|ct|cts|cent|cents|c|öre|øre|gr|rp\.?)$/.exec(s); if (m) { small = 100; s = s.slice(0, -m[0].length); }
    if (s.includes('.') && s.includes(',')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (/^[1-9]\d{0,2}(\.\d{3}){2,}$/.test(s) || (big && small === 1 && /^[1-9]\d{0,2}\.\d{3}$/.test(s))) s = s.replace(/\./g, '');
    else if (/^\d+,\d+$/.test(s) && (/^0,/.test(s) || !/^\d{1,3},\d{3}$/.test(s))) s = s.replace(',', '.');
    s = s.replace(/,/g, ''); return /^(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat((parseFloat(s) / small).toPrecision(12)) : NaN;
  }
  root.EBC_WORLD = { LIST, kwh, bill, price, M };
  if (typeof document === 'undefined' || !root.EDU || !EDU.abroad) return;

  /* ---------- the page, before the frame is built (English in every language) ---------- */
  const el = EDU.el, $ = (i) => document.getElementById(i), A = root.APP_WORLD, R = EDU.region, low = LOW.includes(' ' + R.c + ' '), DAILY = /^(GB|IE|AU|NZ)$/.test(R.c), FIX = DAILY ? 'Standing charge' : 'Fixed charge', named = (x) => (/^(GB|IE)$/.test(R.c) && UK[x[0]]) || (x[0] === 'heater' && !/^(US|CA)$/.test(R.c) ? 'Electric heater' : x[1]);
  /* an example price, and how small money is written on bills there */
  const EX = EDU.sample(4000) / 1000, cents = R.d === 2 && EX < 1, CENT = R.cur === 'GBP' ? 'p' : /USD|CAD|SGD/.test(R.cur) ? '¢' : R.cur === 'EUR' && R.c !== 'IE' ? ' ct' : R.cur === 'CHF' ? ' Rp.' : 'c';
  A.tip1 = 'Take the price per kWh from your electricity bill.' + (cents ? ' You can type 0.24 or 24' + CENT + '.' : '');
  Object.keys(A).forEach((k) => Object.keys(root.APP_STRINGS).forEach((L) => { root.APP_STRINGS[L][k] = A[k]; }));
  $('tabs').before(el('div', { id: 'w-app', class: 'no-print', lang: 'en', dir: 'ltr' }));
  document.querySelectorAll('main [data-in]').forEach((e) => e.remove()); document.querySelectorAll('main details, main .eb-privacy').forEach((e) => { e.lang = 'en'; e.dir = 'ltr'; });
  const box = (id, text, more) => el('div', { class: 'field' }, el('label', { for: id, text }), el('input', Object.assign({ id, class: 'eb-num', type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: '14' }, more || {}))), pick = (id, text) => el('div', { class: 'field' }, el('label', { for: id, text }), el('select', { id }));
  const card = (key, title, ...kids) => el('section', Object.assign({ class: 'card stack' }, key ? { 'data-edu-view': key } : {}), title ? el('h2', { class: 'mb0', text: title }) : '', ...kids), res = (key, id) => el('section', { class: 'card eb-result', id, 'aria-live': 'polite', 'data-edu-view': key }), row = (...k) => el('div', { class: 'eb-in-row' }, ...k), note = (text, id) => el('p', Object.assign({ class: 'eb-note', text }, id ? { id } : {}));
  document.querySelector('main').setAttribute('data-edu-views', 'wide');
  $('w-app').append(
    el('section', { class: 'card stack w-price' }, row(box('w-price', 'Price per kWh (' + R.s + ')'), el('p', { class: 'eb-note', id: 'w-ex' }))),
    el('section', { class: 'card stack', 'data-edu-pane': 'settings', id: 'w-more' }, el('h2', { class: 'mb0', text: 'More about your price' }), row(box('w-day', FIX + (DAILY ? ' a day (' : ' a month (') + R.s + ')'), box('w-tax', 'Tax to add (%)'), box('w-p2', 'Second price per kWh (' + R.s + ')'), box('w-ab', 'It starts above (kWh a month)')), el('p', { class: 'eb-note eb-warn', id: 'w-odd', hidden: true }), note('Leave empty what your bill does not have. If the prices on your bill already include tax, leave the tax empty.')),
    el('div', { class: 'eb-two' }, card('tab_audit', A.tab_audit, pick('o-id', 'Appliance'), row(box('o-w', 'Watts'), box('o-q', 'How many')), row(box('o-h', 'Hours a day'), box('o-d', 'Days a week')), note('', 'o-hint'), el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn', id: 'o-add', text: 'Add to my home' }))), res('tab_audit', 'o-res')),
    card('tab_audit', 'What one hour costs', note('At your price, with typical watts. Look at the label of your own appliance.'), el('table', { class: 'eb-tbl', id: 'o-all' })),
    el('div', { class: 'eb-two eb-audit' }, el('div', { class: 'stack' }, card('audit_title', A.audit_title, el('div', { class: 'eb-add' }, el('label', { for: 'h-sel', class: 'ap-l', text: 'Appliance to add' }), el('select', { id: 'h-sel' }), el('button', { type: 'button', class: 'btn btn-primary', id: 'h-add', text: '＋ Add' })), el('div', { class: 'ap-head w-ap', 'aria-hidden': 'true' }, ...['Appliance', 'Watts', 'How many', 'Hours/\u200bday', 'Days/\u200bweek', 'A month', ''].map((x, i) => el('span', { class: i === 5 ? 'v' : '', text: x }))), el('div', { class: 'ap-rows', id: 'h-rows' }), el('p', { class: 'muted eb-empty', id: 'h-empty', text: 'Nothing here yet. Add your appliances above.' }), el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn', id: 'h-sample', text: 'Show an example home' }), el('button', { type: 'button', class: 'btn btn-danger', id: 'h-clear', text: 'Clear' })))), el('div', { class: 'stack' }, res('audit_title', 'h-res'), el('section', { class: 'card', 'data-edu-view': 'audit_title', id: 'h-rank' }, el('h2', { text: 'What costs the most' }), el('ol', { class: 'rk-list', id: 'h-list' })))),
    el('div', { class: 'eb-two' }, card('save_title', 'Use it less', pick('s-id', 'Appliance in my home'), row(box('s-h', 'New hours a day')), el('div', { id: 's-res', 'aria-live': 'polite' })), card('save_title', 'Buy a new one?', note('Compare the kWh a year that stand on the labels or in the shop.'), row(box('n-old', 'Old one, kWh a year'), box('n-new', 'New one, kWh a year')), row(box('n-cost', 'Price of the new one (' + R.s + ')')), el('div', { id: 'n-res', 'aria-live': 'polite' })), card('save_title', 'Always switched on', row(box('a-w', 'Watts, all day and night')), el('div', { id: 'a-res', 'aria-live': 'polite' }))),
    el('div', { class: 'eb-two' }, card('meter_title', A.meter_title, note('Read the meter twice, some days apart.'), row(box('m-a', 'First reading (kWh)'), box('m-b', 'Second reading (kWh)')), row(box('m-d', 'Days between'))), res('meter_title', 'm-res'))
  );

  root.EBC_WORLD.start = function () {
    const /* money: an amount typed by the visitor; per: the fixed charge is kept for a day, most bills give it for a month */
      store = EDU.store('electricity-bill-calculator'), KEY = 'w_' + R.cur, money = (s, big) => price(String(s).replace(new RegExp(R.cur, 'i'), ''), R.s, R.k && (big || EX >= 100)), per = DAILY ? 1 : M;
    const nf = (n, d) => new Intl.NumberFormat(EDU.tag, { maximumFractionDigits: d === undefined ? 2 : d }).format(n), dec = R.d ? 2 : 0;
    /* money: small amounts keep the digits that matter ($0.0018) */
    const cash = (n) => EDU.cur + (Math.abs(n) > 0 && Math.abs(n) < (dec ? 0.095 : 9.5) ? new Intl.NumberFormat(EDU.tag, { maximumSignificantDigits: 2 }).format(n) : new Intl.NumberFormat(EDU.tag, { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n));
    /* big: a number that has no decimals to speak of; where people write 12,50 their "2.500" is two thousand five hundred; "1.5 kW" = 1,500 watts */
    const read = (s, big) => { s = String(s).trim(); if (/\dkw$/i.test(s.replace(/\s/g, ''))) return read(s.replace(/kw$/i, '')) * 1000; if (big && R.k && /^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return s ? price(s.replace(/[a-z¢]+$/i, ''), R.s) : NaN; }, find = (id) => LIST.filter((x) => x[0] === id)[0], watts = (x) => (R.c === 'JP' && JAPAN[x[0]]) || (low ? x[3] : x[2]), ALL = LIST.filter((x) => watts(x) && (x[0] !== 'cac' || COOL.includes(' ' + R.c + ' '))), fresh = (id) => { const x = find(id); return { id, w: x ? watts(x) : 100, q: 1, h: x ? x[4] : 1, d: x ? x[5] : 7 }; }, nameOf = (it) => (find(it.id) ? named(find(it.id)) : 'Something else');
    const lim = (v, a, b, d) => (typeof v === 'number' && v >= a && v <= b ? v : d), it = (x) => (x && (find(x.id) || x.id === 'own') ? { id: x.id, w: lim(x.w, 0, 1e5, 100), q: lim(x.q, 0, 999, 1), h: lim(x.h, 0, 24, 1), d: lim(x.d, 0, 7, 7) } : null), o = store.get(KEY, null) || {}, opt = (v, b) => lim(v, 0, b, null);
    const S = { price: opt(o.price, 1e7), price2: opt(o.price2, 1e7), above: opt(o.above, 1e6), day: opt(o.day, 1e7), tax: opt(o.tax, 100), one: it(o.one) || fresh('heater'), home: (Array.isArray(o.home) ? o.home : HOME.map((id) => Object.assign(fresh(id), id === 'led' ? { q: 8 } : {}))).map(it).filter(Boolean).slice(0, 60), sh: opt(o.sh, 24), si: lim(o.si, 0, 59, -1), no: opt(o.no, 1e6), nn: opt(o.nn, 1e6), nc: opt(o.nc, 1e9), aw: lim(o.aw, 0, 1e5, 10), ma: opt(o.ma, 1e9), mb: opt(o.mb, 1e9), md: opt(o.md, 3660) };
    const P = () => ({ price: S.price === null ? EX : S.price, price2: S.price2, above: S.above, day: S.day, tax: S.tax }), withTax = (n) => n * (1 + (S.tax || 0) / 100), cost = (units) => withTax(units * P().price), kv = (rows) => el('dl', { class: 'eb-kv' }, ...rows.filter(Boolean).map(([k, v, c]) => el('div', { class: c || '' }, el('dt', { text: k }), el('dd', { text: v })))), big = (label, v, unit) => [el('div', { class: 'eb-res-lbl', text: label }), el('div', { class: 'eb-big' }, v, ' ', el('small', { text: unit || '' }))];
    const options = (sel, own) => { sel.replaceChildren(...Object.keys(GROUP).map((g) => el('optgroup', { label: GROUP[g] }, ...ALL.filter((x) => x[6] === g).map((x) => el('option', { value: x[0], text: named(x) })))), own ? el('option', { value: 'own', text: 'Something else' }) : ''); };
    const time = (h) => { const m = Math.round(h * 60); return m >= 60 ? (m % 60 ? nf(Math.floor(m / 60)) + ' h ' + (m % 60) + ' min' : nf(m / 60) + (m === 60 ? ' hour' : ' hours')) : m + ' minutes'; };
    /* a field that holds a number: text while typing, null = empty */
    const bind = (id, get, set, max, dflt) => { const i = $(id), show = () => { const v = get(); i.value = v === null || v === undefined ? '' : nf(v, 5); }; show(); i.oninput = () => { const v = read(i.value, max >= 1e5 && !/^m-/.test(id)); set(Number.isNaN(v) ? (dflt === undefined ? null : dflt) : Math.min(max, v)); draw(); }; i.onchange = show; return show; };

    function one() {
      const x = S.one, f = find(x.id), hour = x.w * x.q / 1000, year = kwh(x, 365), line = x.h % 1 === 0 ? '' : nf(x.h, 2) + (x.h < 1 ? ' of an hour is ' : ' hours are ') + time(x.h) + '. ';
      $('o-hint').textContent = line + (f && f[7] === 'c' ? 'It switches itself on and off: count only the time it really runs.' : f && f[7] === 'h' ? 'It heats only part of the time: count the time at full power.' : '');
      $('o-res').replaceChildren(...big('One hour costs', cash(cost(hour))), kv([['A day of use', cash(cost(hour * x.h))], ['A week', cash(cost(year / 365 * 7))], ['A month', cash(cost(year / 12)), 'big'], ['A year', cash(cost(year))], ['Electricity a year', nf(year, year < 10 ? 1 : 0) + ' kWh'], S.price2 && S.above ? ['One hour above ' + nf(S.above) + ' kWh a month', cash(withTax(hour * S.price2))] : null]));
      $('o-all').replaceChildren(el('thead', {}, el('tr', {}, el('th', { text: 'Appliance' }), el('th', { class: 'v', text: 'Watts' }), el('th', { class: 'v', text: 'One hour' }))), el('tbody', {}, ...ALL.slice().sort((a, b) => watts(b) - watts(a)).map((a) => el('tr', {}, el('td', { text: named(a) }), el('td', { class: 'v', text: nf(watts(a)) }), el('td', { class: 'v', text: cash(cost(watts(a) / 1000)) })))));
    }
    const homeUnits = (days) => S.home.reduce((n, x) => n + kwh(x, days), 0), homeYear = () => { const b = bill(homeUnits(M), M, P()), y = {}; Object.keys(b).forEach((k) => { y[k] = b[k] * 12; }); return y; };
    function rows() {
      $('h-rows').replaceChildren(...S.home.map((x, n) => {
        const f = (k, label, cls, max) => { const i = el('input', { class: 'eb-num', type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: '9', 'aria-label': nameOf(x) + ': ' + label, value: nf(x[k], 3) }); i.oninput = () => { const v = read(i.value, k === 'w'); x[k] = Number.isNaN(v) ? 0 : Math.min(max, v); draw(); }; i.onchange = () => { i.value = nf(x[k], 3); }; return el('div', { class: 'ap-f ' + cls }, el('span', { class: 'ap-l', 'aria-hidden': 'true', text: label }), i); };
        const del = el('button', { type: 'button', class: 'btn btn-ghost ap-del', 'aria-label': 'Remove: ' + nameOf(x), text: '✕' }); del.onclick = () => { S.home.splice(n, 1); all(); const next = $('h-rows').querySelectorAll('.ap-del')[Math.min(n, S.home.length - 1)] || $('h-sel'); next.focus({ preventScroll: true }); };
        return el('div', { class: 'ap-row w-ap' }, el('div', { class: 'ap-name', text: nameOf(x) }), f('w', 'Watts', 'ap-w', 1e5), f('q', 'How many', 'ap-q', 999), f('h', 'Hours/\u200bday', 'ap-h', 24), f('d', 'Days/\u200bweek', 'ap-d', 7), el('div', { class: 'ap-u' }), del);
      }));
    }
    function home() {
      const y = homeYear(), list = S.home.map((x) => ({ x, u: kwh(x, M) })), top = list.filter((r) => r.u > 0).sort((a, b) => b.u - a.u), sum = homeUnits(M); $('h-empty').hidden = !!S.home.length; $('h-rank').hidden = !top.length;
      list.forEach((r, i) => { const c = $('h-rows').children[i]; if (c) c.querySelector('.ap-u').textContent = cash(cost(r.u)); });
      $('h-res').replaceChildren(...big('Your electricity costs about', cash(y.total / 12), 'a month'), kv([['Electricity a month', nf(sum, 0) + ' kWh'], y.high > 0 ? ['Of it at the second price', nf(y.high / 12, 0) + ' kWh'] : null, y.stand ? [FIX, cash(y.stand / 12)] : null, y.tax ? ['Tax', cash(y.tax / 12)] : null, ['A day', cash(y.total / 365)], ['A year', cash(y.total), 'big']]));
      $('h-list').replaceChildren(...top.map((r, i) => { const bar = el('i'); bar.style.width = r.u / top[0].u * 100 + '%'; return el('li', { class: 'rk-item' + (i < 3 ? ' top' : '') }, el('span', { class: 'rk-name', text: (r.x.q > 1 ? nf(r.x.q) + ' × ' : '') + nameOf(r.x) }), el('span', { class: 'rk-val', text: nf(r.u / sum * 100, 0) + '%' }), el('div', { class: 'rk-bar', 'aria-hidden': 'true' }, bar)); }));
    }
    function save() {
      const use = S.home.length ? S.home : [S.one]; if (S.si < 0 || S.si >= use.length) { const may = use.filter((x) => !/^(fridge|freezer|router)$/.test(x.id)); S.si = use.indexOf((may.length ? may : use).slice().sort((a, b) => kwh(b, 365) - kwh(a, 365))[0]); S.sh = null; }
      $('s-id').replaceChildren(...use.map((x, i) => el('option', { value: String(i), text: (x.q > 1 ? nf(x.q) + ' × ' : '') + nameOf(x) }))); $('s-id').value = String(S.si);
      const x = use[S.si], h = S.sh === null ? Math.max(0, x.h - (x.h > 1 ? 1 : x.h / 2)) : S.sh; $('s-h').placeholder = nf(h, 2); const less = kwh(x, 365) - kwh(Object.assign({}, x, { h }), 365);
      $('s-res').replaceChildren(note('Now ' + time(x.h) + ' a day, then ' + time(h) + '.'), kv([[less < 0 ? 'More a month' : 'You save a month', cash(cost(Math.abs(less) / 12))], [less < 0 ? 'More a year' : 'You save a year', cash(cost(Math.abs(less))), 'big']]));
      const ok = S.no !== null && S.nn !== null, d = ok ? cost(S.no - S.nn) : 0; $('n-res').replaceChildren(!ok ? note('Type both numbers to see the difference.') : d <= 0 ? note('The new one does not use less electricity.') : kv([['You save a year', cash(d), 'big'], S.nc ? ['The price is back after', nf(S.nc / d, 1) + ' years'] : null, ['In 10 years', cash(d * 10)]]));
      $('a-res').replaceChildren(kv([['Electricity a year', nf(S.aw * 8.76, 1) + ' kWh'], ['It costs a year', cash(cost(S.aw * 8.76)), 'big']]));
    }
    function meter() {
      const u = S.mb - S.ma, ok = S.ma !== null && S.mb !== null && S.md > 0; $('m-res').hidden = false; if (!ok || u < 0) return $('m-res').replaceChildren(el('p', { class: ok ? 'eb-note eb-warn' : 'eb-note', text: ok ? 'The second reading must not be lower than the first one.' : 'Type both readings and the days between them.' }));
      const b = bill(u, S.md, P()); $('m-res').replaceChildren(...big('You used', nf(u, 1), 'kWh'), kv([['Cost of these ' + nf(S.md) + ' days', cash(b.total)], ['A day', nf(u / S.md, 1) + ' kWh'], ['A month like this', cash(b.total / S.md * M), 'big'], ['A year like this', cash(b.total / S.md * 365)]]));
    }
    function draw() {
      store.set(KEY, S); const e = $('w-ex'), odd = cents && S.price > 3; e.classList.toggle('eb-warn', odd);
      if (odd) e.replaceChildren('That is ' + cash(S.price) + ' for one kWh. ', el('button', { type: 'button', class: 'btn', id: 'w-fix', text: 'I mean ' + nf(S.price) + CENT, onclick: () => { S.price = S.price / 100; $('w-price').value = nf(S.price, 5); draw(); $('w-price').focus({ preventScroll: true }); } }));
      else e.textContent = S.price === null ? 'An example: ' + cash(EX) + '. Type the price from your own bill.' : 'Your own price. It stands on your electricity bill.';
      /* the other two amounts are often printed in pence too */
      const o = $('w-odd'), k = !cents ? '' : S.price2 > 3 ? 'price2' : DAILY && S.day > 5 ? 'day' : ''; o.hidden = !k; if (k) o.replaceChildren('That is ' + cash(S[k]) + (k === 'day' ? ' a day. ' : ' for one kWh. '), el('button', { type: 'button', class: 'btn', id: 'w-fix2', text: 'I mean ' + nf(S[k]) + CENT, onclick: () => { const i = $(k === 'day' ? 'w-day' : 'w-p2'); S[k] = S[k] / 100; i.value = nf(S[k], 5); draw(); i.focus({ preventScroll: true }); } }));
      one(); home(); save(); meter();
    }
    options($('o-id'), true); options($('h-sel'), true); $('h-sel').value = 'heater'; $('w-price').placeholder = cash(EX).replace(EDU.cur, '');
    /* the price may be typed in pence or cents: "24.5p" */
    const showP = () => { $('w-price').value = S.price === null ? '' : nf(S.price, 5); }; showP(); $('w-price').oninput = () => { const v = money($('w-price').value); S.price = Number.isNaN(v) || v > 1e7 ? null : v; draw(); }; $('w-price').onchange = showP;
    const num = (id, k, max, dflt) => bind(id, () => S[k], (v) => { S[k] = v; }, max, dflt); num('w-tax', 'tax', 100);
    [['w-day', 'day', per], ['w-p2', 'price2', 1]].forEach(([id, k, f]) => { const i = $(id), show = () => { i.value = S[k] === null ? '' : nf(S[k] * f, 5); }; show(); i.onchange = show; i.oninput = () => { const v = money(i.value, k === 'day'); S[k] = Number.isNaN(v) || v > 1e7 ? null : v / f; draw(); }; });
    num('w-ab', 'above', 1e6); num('s-h', 'sh', 24); num('n-old', 'no', 1e6); num('n-new', 'nn', 1e6); num('n-cost', 'nc', 1e9); num('a-w', 'aw', 1e5, 0); num('m-a', 'ma', 1e9); num('m-b', 'mb', 1e9); num('m-d', 'md', 3660);
    const oneShow = [['o-w', 'w', 1e5], ['o-q', 'q', 999], ['o-h', 'h', 24], ['o-d', 'd', 7]].map(([id, k, max]) => bind(id, () => S.one[k], (v) => { S.one[k] = v; }, max, 0));
    $('o-id').value = S.one.id; $('o-id').onchange = () => { S.one = fresh($('o-id').value); oneShow.forEach((f) => f()); draw(); };
    const full = () => S.home.length >= 60 && (EDU.toast('Your list is full: 60 appliances.'), true), example = () => HOME.map((id) => Object.assign(fresh(id), id === 'led' ? { q: 8 } : {})), same = () => JSON.stringify(S.home) === JSON.stringify(example());
    $('o-add').onclick = () => { if (full()) return; S.home.unshift(Object.assign({}, S.one)); S.si = -1; all(); EDU.toast(nameOf(S.one) + ': added to “' + A.audit_title + '”'); };
    $('h-add').onclick = () => { if (full()) return; S.home.unshift(fresh($('h-sel').value)); S.si = -1; all(); $('h-rows').querySelector('input').focus({ preventScroll: true }); };
    $('h-clear').onclick = () => { if (!S.home.length || (!same() && !confirm('Remove all appliances from your list?'))) return; S.home = []; S.si = -1; all(); }; $('h-sample').onclick = () => { if (S.home.length && !same() && !confirm('Replace your list with the example home?')) return; S.home = example(); S.si = -1; all(); };
    $('s-id').onchange = () => { S.si = +$('s-id').value; S.sh = null; $('s-h').value = ''; draw(); }; $('reset-btn').onclick = () => { if (!confirm(EDU.t('confirm_reset'))) return; store.set(KEY, null); location.reload(); };
    /* the sheet: my home, with empty lines to fill in by hand */
    function paper() {
      const y = homeYear(), td = (x, c) => el('td', { class: c || '', text: x }), now = new Date();
      $('print-area').replaceChildren(el('h1', { text: 'What our electricity costs' }), el('p', { class: 'pa-small', text: EDU.dayText(now.getFullYear(), now.getMonth() + 1, now.getDate()) + ' · Price per kWh: ' + cash(P().price) + (S.price === null ? ' (example)' : '') }), el('table', {}, el('thead', {}, el('tr', {}, ...['Appliance', 'Watts', 'How many', 'Hours a day', 'Days a week', 'kWh a month', 'A month', 'A year'].map((x, i) => el('th', { class: i ? 'v' : '', text: x })))), el('tbody', {}, ...S.home.map((x) => el('tr', {}, td(nameOf(x)), td(nf(x.w), 'v'), td(nf(x.q), 'v'), td(nf(x.h), 'v'), td(nf(x.d), 'v'), td(nf(kwh(x, M), 1), 'v'), td(cash(cost(kwh(x, M))), 'v'), td(cash(cost(kwh(x, 365))), 'v'))), ...Array.from({ length: Math.max(0, Math.min(4, 24 - S.home.length)) }, () => el('tr', { class: 'pa-blank' }, ...Array.from({ length: 8 }, () => td('')))), el('tr', { class: 'pa-sum' }, td('Together' + (y.stand || y.tax ? ', with ' + [y.stand ? FIX.toLowerCase() : '', y.tax ? 'tax' : ''].filter(Boolean).join(' and ') : '')), td(''), td(''), td(''), td(''), td(nf(y.units / 12, 1), 'v'), td(cash(y.total / 12), 'v'), td(cash(y.total), 'v')))), el('p', { class: 'pa-small', text: 'kWh = watts × how many × hours ÷ 1000. Watts are typical values: look at the label of your appliance.' }));
    }
    addEventListener('beforeprint', paper); $('print-btn').onclick = () => { paper(); window.print(); };
    function all() { rows(); draw(); }
    EDU.onLang(draw); all(); root.__appTest = { s: () => S, P };
  };
})(typeof window !== 'undefined' ? window : globalThis);
