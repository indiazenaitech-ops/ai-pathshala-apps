/* Cash Counter: count notes and coins by denomination, compare with an expected amount,
   work out change to return, print/share a slip, keep a small history. Nothing leaves the device.
   Amount in words: window.CASH_WORDS (words.js, a copy of the table used by the receipt makers).
   A = outside India (world.js): the country's notes and coins (values below 1 too), starting cash, what to take out for the bank, coin rolls, a blank sheet; a store of its own per currency. */
(function () {
  'use strict';
  var SLUG = 'cash-counter';
  var $ = EDU.$, $$ = EDU.$$, t = EDU.t, esc = EDU.esc, W = window.CASH_WORDS, A = window.CASH_WORLD || null, U = A ? A.unit : 100;
  var store = EDU.store(SLUG);
  if (A) store = (function (S, p) { return { get: function (k, d) { return S.get(p + k, d); }, set: function (k, v) { return S.set(p + k, v); } }; })(store, 'w_' + EDU.region.cur + '_');
  var NOTES = [500, 200, 100, 50, 20, 10], COINS = [20, 10, 5, 2, 1];
  var CHANGE = [['n', 500], ['n', 200], ['n', 100], ['n', 50], ['n', 20], ['n', 10], ['c', 5], ['c', 2], ['c', 1]];
  var QUICK = [50, 100, 200, 500, 1000, 2000];
  var MAX_COUNT = 999999, MAX_CUSTOM = 6, MAX_DEN = 100000, MAX_HIST = 50, MAX_WORDS = 99999999999;
  var COLORS = { n2000: '#c2478f', n500: '#8d9488', n200: '#f0a13a', n100: '#a79acb', n50: '#56b7c9', n20: '#b9c948', n10: '#9a6a44', c: '#c9b26a' };

  EDU.init({ slug: SLUG, title: 'app_title', waKey: 'shell_wa_tool' });

  /* ---------------- state ---------------- */
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function blank() { return { counts: {}, custom: [], expected: '', by: '', note: '', date: '', due: '', given: '', tab: 'count' }; }
  function blankA() { var b = blank(); b.start = ''; b.use = ''; b.rolls = false; return b; }              // use: the values that are switched on, '' = the usual ones, '-' = none
  var state = store.get('state', null);
  if (!state || typeof state !== 'object') state = A ? blankA() : blank();
  (function clean() {
    var b = A ? blankA() : blank();
    Object.keys(b).forEach(function (k) { if (typeof state[k] !== typeof b[k] || state[k] === null) state[k] = b[k]; });
    if (!Array.isArray(state.custom)) state.custom = [];
    state.custom = state.custom.filter(function (c) { return c && (c.k === 'n' || c.k === 'c') && validDen(c.v); }).slice(0, MAX_CUSTOM);
    if (['count', 'change', 'history'].indexOf(state.tab) < 0) state.tab = 'count';
    Object.keys(state.counts).forEach(function (id) { state.counts[id] = cnt(state.counts[id]); });
  })();
  var history = store.get('history', []);
  if (!Array.isArray(history)) history = [];
  function save() { store.set('state', state); }
  function saveHist() { store.set('history', history); }

  function validDen(v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= 1 && v <= MAX_DEN; }
  function cnt(v) { var m = /^\d{1,6}/.exec(String(v == null ? '' : v).trim()); return m ? Math.min(MAX_COUNT, Number(m[0])) : 0; }
  function used() { return state.use ? state.use.split(' ').filter(function (x) { return /^[nc]\d+(\.\d+)?$/.test(x); }) : A.usual; }
  function byValue(a, b) { return a.k === b.k ? b.v - a.v : a.k === 'n' ? -1 : 1; }
  function dens() {                                        // [{id, k:'n'|'c', v, custom}]
    var out = [];
    if (A) {
      out = used().map(function (x) { return { id: x, k: x.charAt(0), v: Number(x.slice(1)) }; }).sort(byValue);
      if (state.rolls && A.rolls) out = out.concat(out.filter(function (d) { return d.k === 'c' && A.rolls[d.v]; }).map(function (d) { return { id: 'r' + d.v, k: 'r', v: d.v, m: A.rolls[d.v] }; }));
      return out;
    }
    NOTES.forEach(function (v) { out.push({ id: 'n' + v, k: 'n', v: v }); });
    COINS.forEach(function (v) { out.push({ id: 'c' + v, k: 'c', v: v }); });
    state.custom.forEach(function (c) { out.push({ id: c.k + c.v, k: c.k, v: c.v, custom: true }); });
    return out;
  }
  function totals() {
    var r = { notes: 0, coins: 0, amtNotes: 0, amtCoins: 0, total: 0, rows: [] };
    dens().forEach(function (d) {
      var c = state.counts[d.id] || 0; if (!c) return;
      var m = d.m || 1;                                                                       // a full roll counts as its coins
      if (d.k === 'n') { r.notes += c; r.amtNotes += c * d.v; } else { r.coins += c * m; r.amtCoins += c * m * d.v; }
      r.rows.push([d.k, d.v, c]);
    });
    if (A) { r.amtNotes = whole(r.amtNotes); r.amtCoins = whole(r.amtCoins); }
    r.total = A ? whole(r.amtNotes + r.amtCoins) : r.amtNotes + r.amtCoins;
    return r;
  }

  function whole(x) { return Math.round(x * U) / U; }                                         // 3 × 0.1 is 0.3
  function worth(k, v) { return k === 'r' ? whole(v * A.rolls[v]) : v; }

  /* ---------------- formatting ---------------- */
  function fn(n) { return EDU.fmt(n); }
  /* in right-to-left text keep "₹500" together and in that order */
  function iso(x) { return document.documentElement.dir === 'rtl' ? '\u2066' + x + '\u2069' : x; }
  function rs(n) { if (A) return iso(EDU.cur + EDU.fmt(n, { minimumFractionDigits: A.dec, maximumFractionDigits: A.dec })); return iso('₹' + EDU.fmt(n, { maximumFractionDigits: 0 })); }             // whole rupees
  function money(paise) {                                                                    // paise -> ₹1,234.50
    var neg = paise < 0; paise = Math.abs(paise);
    if (A) return iso((neg ? '−' : '') + EDU.cur + EDU.fmt(paise / U, { minimumFractionDigits: A.dec, maximumFractionDigits: A.dec }));
    return iso((neg ? '−' : '') + '₹' + EDU.fmt(paise / 100, { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 }));
  }
  function amount(s) {                                     // '' -> null, valid -> paise, else NaN
    if (A) {
      s = String(s == null ? '' : s).split(EDU.region.s).join('').replace(new RegExp(EDU.region.cur, 'i'), '').replace(/[,\s'’]/g, '');
      return !s ? null : new RegExp('^\\d{1,11}' + (A.dec ? '(\\.\\d{1,' + A.dec + '})?' : '') + '$').test(s) ? Math.round(Number(s) * U) : NaN;
    }
    s = String(s == null ? '' : s).replace(/[₹,\s]/g, '');
    if (!s) return null;
    if (!/^\d{1,11}(\.\d{1,2})?$/.test(s)) return NaN;
    return Math.round(Number(s) * 100);
  }
  function words(n) { if (A) return ''; return n > 0 && n <= MAX_WORDS ? t('words_rs', { w: W.say(n, EDU.lang) }) : ''; }
  function denLabel(k, v) {
    if (A) return k === 'r' ? t('w_den_roll', { n: fn(A.rolls[v] || 0), v: iso(A.den(v)) }) : t(k === 'n' ? 'den_note' : 'den_coin', { v: iso(A.den(v)) });
    return t(k === 'n' ? 'den_note' : 'den_coin', { v: fn(v) }).replace(/₹[\d,.]+/, function (m) { return iso(m); });
  }
  function dateText(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return iso || '';
    if (A) return EDU.dayText(m[1], m[2], m[3]);
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    try { return new Intl.DateTimeFormat(EDU.langInfo(EDU.lang).tag, { day: 'numeric', month: 'short', year: 'numeric', numberingSystem: 'latn' }).format(d); }
    catch (e) { return iso; }
  }
  function slipDate() { return /^\d{4}-\d{2}-\d{2}$/.test(state.date) ? state.date : today(); }
  function diffText(total, expPaise) {
    if (expPaise === null || isNaN(expPaise)) return null;
    var d = A ? Math.round(total * U) - expPaise : total * 100 - expPaise;
    if (d === 0) return { cls: 'success', text: t('diff_match'), d: 0 };
    if (d < 0) return { cls: 'danger', text: t('diff_short', { amt: money(-d) }), d: d };
    return { cls: 'warning', text: t('diff_excess', { amt: money(d) }), d: d };
  }

  /* what should be in the drawer. India: the amount that was typed; abroad: starting cash + cash sales, once the sales are typed */
  function expected() {
    var e = amount(state.expected); if (!A || e === null) return e;
    var s = amount(state.start); return e + (s === null ? 0 : s);
  }

  /* ---------------- count tab ---------------- */
  function buildDens() {
    var list = $('#denList'); list.innerHTML = '';
    var groups = [['n', 'notes_h', 'hNotes'], ['c', 'coins_h', 'hCoins'], A ? ['r', 'w_rolls_h', 'hRolls'] : ['x', 'other_h', 'hOther']];
    var all = dens();
    groups.forEach(function (g) {
      var rows = all.filter(function (d) { return g[0] === 'x' ? d.custom : (!d.custom && d.k === g[0]); });
      if (!rows.length) return;
      list.appendChild(EDU.el('div', { class: 'den-h' }, EDU.el('span', { text: t(g[1]) })));
      rows.forEach(function (d) { list.appendChild(denRow(d)); });
    });
    if (A) buildPick();
  }
  function denRow(d) {
    var label = denLabel(d.k, d.v);
    var row = EDU.el('div', { class: 'den', dataset: { id: d.id, v: String(d.v), k: d.k } });
    var ico = EDU.el('span', { class: 'den-ico' + (d.k === 'c' ? ' coin' : ''), 'aria-hidden': 'true', style: { background: d.k === 'c' ? COLORS.c : (COLORS[d.id] || '#9fb3a5') } });
    if (A) { ico.classList.toggle('coin', d.k !== 'n'); ico.style.background = d.k === 'n' ? '#9fb3a5' : d.v >= 1 ? COLORS.c : d.v < A.copper ? '#b98a5e' : '#b4bcc6'; }
    var name = EDU.el('div', { class: 'den-name', title: label }, ico, A ? EDU.el('span', { class: 'den-w' + (A.den(worth(d.k, d.v), true).length > 8 ? ' s' : '') }, EDU.el('span', { class: 'num', text: iso(A.den(worth(d.k, d.v), true)) }), subName(d)) : EDU.el('span', { class: 'num', text: rs(d.v) }));
    if (d.custom) {
      var rm = EDU.el('button', { type: 'button', class: 'btn btn-ghost btn-sm den-rm', 'aria-label': t('remove_denom', { d: label }), title: t('remove_denom', { d: label }), text: '✕' });
      rm.addEventListener('click', function () {
        state.custom = state.custom.filter(function (c) { return c.k + c.v !== d.id; });
        delete state.counts[d.id]; save(); buildDens(); renderCount();
      });
      name.appendChild(rm);
    }
    name.appendChild(EDU.el('span', { class: 'x', 'aria-hidden': 'true', text: '×' }));
    var inp = EDU.el('input', { type: 'text', inputmode: 'numeric', maxlength: '6', dir: 'ltr', autocomplete: 'off', class: 'den-in', placeholder: '0', 'aria-label': t('aria_count', { d: label }), value: state.counts[d.id] ? String(state.counts[d.id]) : '' });
    function set(v, keepText) {
      v = Math.max(0, Math.min(MAX_COUNT, v));
      if (v) state.counts[d.id] = v; else delete state.counts[d.id];
      if (!keepText) inp.value = v ? String(v) : '';
      save(); renderCount();
    }
    inp.addEventListener('input', function () {
      var m = /^\d{0,6}/.exec(inp.value.trim()), clean = m ? m[0] : '';
      if (clean !== inp.value) inp.value = clean;
      set(clean ? Number(clean) : 0, true);
    });
    inp.addEventListener('focus', function () { try { inp.select(); } catch (e) { } });
    inp.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter') return;
      var ins = $$('.den-in'), i = ins.indexOf(inp);
      if (i >= 0 && ins[i + 1]) ins[i + 1].focus(); else $('#expected').focus();
      ev.preventDefault();
    });
    var minus = EDU.el('button', { type: 'button', class: 'btn den-minus', 'aria-label': t('aria_minus', { d: label }), text: '−' });
    var plus = EDU.el('button', { type: 'button', class: 'btn den-plus', 'aria-label': t('aria_plus', { d: label }), text: '+' });
    minus.addEventListener('click', function () { set((state.counts[d.id] || 0) - 1); });
    plus.addEventListener('click', function () { set((state.counts[d.id] || 0) + 1); });
    row.appendChild(name);
    row.appendChild(EDU.el('div', { class: 'step' }, minus, inp, plus));
    row.appendChild(EDU.el('div', { class: 'den-total num' }));
    return row;
  }
  function subName(d) {
    var s = d.k === 'r' ? d.m + ' × ' + A.den(d.v, true) : d.k === 'c' ? A.names[d.v] : '';
    return s ? EDU.el('small', { class: 'den-sub' + (d.k === 'r' ? ' num' : ''), text: s }) : null;
  }
  function renderCount() {
    var T = totals();
    $$('#denList .den').forEach(function (row) {
      var c = state.counts[row.dataset.id] || 0, out = $('.den-total', row);
      var amt = A ? whole(c * worth(row.dataset.k, Number(row.dataset.v))) : c * Number(row.dataset.v);
      out.textContent = A && A.long ? iso(EDU.fmt(amt, { minimumFractionDigits: A.dec, maximumFractionDigits: A.dec })) : rs(amt);
      out.classList.toggle('zero', !c);
      out.dataset.amt = String(amt);
    });
    $('#emptyHelp').hidden = T.total > 0;
    if (A) $('#btnSample').hidden = !dens().length;
    $('#nNotes').textContent = t('n_notes', { n: fn(T.notes) }); $('#nNotes').dataset.n = String(T.notes);
    $('#nCoins').textContent = t('n_coins', { n: fn(T.coins) }); $('#nCoins').dataset.n = String(T.coins);
    $('#amtNotes').textContent = rs(T.amtNotes); $('#amtCoins').textContent = rs(T.amtCoins);
    var g = $('#grand'); g.textContent = rs(T.total); g.dataset.total = String(T.total);
    $('#grandWords').textContent = words(T.total);
    var exp = expected(), diff = $('#diff'), bad = exp !== null && isNaN(exp) || (A && isNaN(amount(state.start)));
    $('#expErr').textContent = bad ? t('err_amount') : '';
    var d = diffText(T.total, exp);
    diff.textContent = d ? d.text : ''; diff.className = 'callout diff msg ' + (d ? d.cls : '');
    diff.dataset.diff = d ? String(d.d) : '';
    if (A) renderBank(T, exp);
    renderSlip(T, d);
  }
  /* abroad: what to take out so that the starting cash stays for the next day */
  function bank(T) {
    var s = amount(state.start), have = Math.round(T.total * U); if (s === null || isNaN(s) || have <= s) return s !== null && !isNaN(s) && have < s && have ? { less: s - have } : null;
    var rows = T.rows.slice().sort(function (a, b) { return worth(b[0], b[1]) - worth(a[0], a[1]); }), goal = have - s;
    var r = A.take(rows.map(function (x) { return [Math.round(worth(x[0], x[1]) * U), x[2]]; }), goal);
    return { goal: goal, out: goal - r.left, keep: s + r.left, left: r.left, rows: rows.map(function (x, i) { return [x[0], x[1], r.n[i] || 0]; }).filter(function (x) { return x[2]; }) };
  }
  function renderBank(T, exp) {
    var b = bank(T), box = $('#bank'), should = $('#should');
    should.textContent = exp !== null && !isNaN(exp) && amount(state.start) ? t('w_should', { amt: money(exp) }) : '';
    box.hidden = !b; if (!b) return;
    $('#bankOut').dataset.out = String(b.less ? -b.less : b.out);
    $('#bankOut').textContent = b.less ? t('w_dep_less', { amt: money(b.less) }) : t('w_dep_out', { amt: money(b.out) });
    $('#bankList').innerHTML = b.less ? '' : b.rows.map(function (r) {
      return '<li data-id="' + r[0] + r[1] + '" data-n="' + r[2] + '"><span>' + esc(denLabel(r[0], r[1])) + '</span><span class="cnt num">× ' + fn(r[2]) + '</span><span class="amt num">' + rs(whole(worth(r[0], r[1]) * r[2])) + '</span></li>';
    }).join('');
    $('#bankKeep').textContent = b.less ? '' : t('w_dep_keep', { amt: money(b.keep) }) + (b.left ? ' ' + t('w_dep_left', { amt: money(amount(state.start)) }) : '');
  }
  function renderSlip(T, d) {
    if (A) { $('#slip').innerHTML = sheetHtml(T, d, false); return; }
    var h = '<h1>' + esc(t('slip_title')) + '</h1>';
    h += '<p class="s-meta">' + esc(t('date_label')) + ': ' + esc(dateText(slipDate())) + '</p>';
    if (state.by.trim()) h += '<p class="s-meta">' + esc(t('by_label')) + ': ' + esc(state.by.trim()) + '</p>';
    h += '<table><thead><tr><th>' + esc(t('slip_denom')) + '</th><th class="r">' + esc(t('slip_count')) + '</th><th class="r">' + esc(t('slip_amount')) + '</th></tr></thead><tbody>';
    T.rows.forEach(function (r) {
      h += '<tr><td>' + esc(denLabel(r[0], r[1])) + '</td><td class="r"><span class="num">' + fn(r[2]) + '</span></td><td class="r"><span class="num">' + rs(r[1] * r[2]) + '</span></td></tr>';
    });
    h += '</tbody><tfoot><tr><td>' + esc(t('total')) + '</td><td class="r"><span class="num">' + fn(T.notes + T.coins) + '</span></td><td class="r"><span class="num">' + rs(T.total) + '</span></td></tr></tfoot></table>';
    h += '<p class="s-meta">' + esc(t('n_notes', { n: fn(T.notes) })) + ' · ' + esc(t('n_coins', { n: fn(T.coins) })) + '</p>';
    h += '<p class="s-total">' + esc(t('grand_total')) + ': <span class="num">' + rs(T.total) + '</span></p>';
    if (words(T.total)) h += '<p class="s-meta">' + esc(words(T.total)) + '</p>';
    if (d) h += '<p class="s-meta">' + esc(t('slip_expected')) + ': <span class="num">' + money(amount(state.expected)) + '</span> · <b>' + esc(d.text) + '</b></p>';
    if (state.note.trim()) h += '<p class="s-meta">' + esc(t('note_label')) + ': ' + esc(state.note.trim()) + '</p>';
    h += '<div class="s-sign"><span>' + esc(t('slip_sign')) + '</span></div>';
    $('#slip').innerHTML = h;
  }
  /* abroad: the printed count sheet; blank = every value with room to write */
  function sheetHtml(T, d, blank) {
    var line = function (k, v, strong) { return '<p class="s-meta">' + esc(t(k)) + ': ' + (blank ? '<span class="s-gap"></span>' : (strong ? '<b>' : '') + v + (strong ? '</b>' : '')) + '</p>'; }, n = function (x) { return '<span class="num">' + x + '</span>'; };
    var plain = function (k) { return t(k).replace(/\s*\([^)]*\)$/, ''); }, s = amount(state.start), e = amount(state.expected), b = blank ? null : bank(T);
    var h = '<h1>' + esc(t('slip_title')) + '</h1>' + line('date_label', esc(dateText(slipDate()))) + (blank || state.by.trim() ? line('by_label', esc(state.by.trim())) : '');
    h += '<table><thead><tr><th>' + esc(t('slip_denom')) + '</th><th class="r">' + esc(t('slip_count')) + '</th><th class="r">' + esc(t('slip_amount')) + '</th></tr></thead><tbody>';
    (blank ? dens().map(function (x) { return [x.k, x.v, 0]; }) : T.rows).forEach(function (r) {
      h += '<tr><td>' + esc(denLabel(r[0], r[1])) + (r[0] === 'c' && A.names[r[1]] ? ' (' + esc(A.names[r[1]]) + ')' : '') + '</td><td class="r">' + (blank ? '' : n(fn(r[2]))) + '</td><td class="r">' + (blank ? '' : n(rs(whole(worth(r[0], r[1]) * r[2])))) + '</td></tr>';
    });
    h += '</tbody><tfoot><tr><td>' + esc(t('grand_total')) + '</td><td></td><td class="r">' + (blank ? '' : n(rs(T.total))) + '</td></tr>';
    [['w_start', s], ['expected_label', e]].forEach(function (x) { if (blank || (x[1] !== null && !isNaN(x[1]))) h += '<tr><td colspan="2">' + esc(plain(x[0])) + '</td><td class="r">' + (blank ? '' : n(money(x[1]))) + '</td></tr>'; });
    if (blank || d) h += '<tr><td colspan="2">' + esc(t('slip_expected')) + '</td><td class="r">' + (blank ? '' : n(money(expected()))) + '</td></tr><tr><td colspan="2">' + esc(t('slip_diff')) + '</td><td class="r">' + (blank ? '' : n((d.d > 0 ? '+' : '') + money(d.d))) + '</td></tr>';
    if (blank || (b && !b.less)) h += '<tr><td colspan="2">' + esc(t('w_dep_h')) + '</td><td class="r">' + (blank ? '' : n(money(b.out))) + '</td></tr>';
    h += '</tfoot></table>';
    if (!blank && words(T.total)) h += '<p class="s-meta">' + esc(words(T.total)) + '</p>';
    if (b && !b.less) h += '<p class="s-meta">' + esc(t('w_dep_h')) + ': ' + n(b.rows.map(function (r) { return esc(short(r)); }).join(', ')) + '</p>';
    if (blank || state.note.trim()) h += line('note_label', esc(state.note.trim()));
    return h + '<div class="s-sign"><span>' + esc(t('slip_sign')) + '</span></div>';
  }
  function sheetText() {
    var T = totals(), d = diffText(T.total, expected()), b = bank(T), s = amount(state.start), L = [t('slip_title'), t('date_label') + ': ' + dateText(slipDate())];
    if (state.by.trim()) L.push(t('by_label') + ': ' + state.by.trim());
    L.push(''); T.rows.forEach(function (r) { L.push(denLabel(r[0], r[1]) + ' × ' + fn(r[2]) + ' = ' + rs(whole(worth(r[0], r[1]) * r[2]))); });
    L.push('', t('grand_total') + ': ' + rs(T.total));
    if (s) L.push(t('w_start').replace(/\s*\([^)]*\)$/, '') + ': ' + money(s));
    if (d) L.push(t('slip_expected') + ': ' + money(expected()), d.text);
    if (b && !b.less) L.push(t('w_dep_out', { amt: money(b.out) }) + ' (' + b.rows.map(short).join(', ') + ')');
    if (state.note.trim()) L.push(t('note_label') + ': ' + state.note.trim());
    return L.join('\n');
  }
  function short(r) { return (r[0] === 'r' ? t('w_roll_short', { v: A.den(r[1]) }) : A.den(r[1])) + '\u00a0×\u00a0' + fn(r[2]); }
  function slipText() {
    if (A) return sheetText();
    var T = totals(), d = diffText(T.total, amount(state.expected)), L = ['*' + t('slip_title') + '*', t('date_label') + ': ' + dateText(slipDate())];
    if (state.by.trim()) L.push(t('by_label') + ': ' + state.by.trim());
    L.push('');
    T.rows.forEach(function (r) { L.push(denLabel(r[0], r[1]) + ' × ' + fn(r[2]) + ' = ' + rs(r[1] * r[2])); });
    L.push('', t('n_notes', { n: fn(T.notes) }) + ' · ' + t('n_coins', { n: fn(T.coins) }));
    L.push('*' + t('grand_total') + ': ' + rs(T.total) + '*');
    if (words(T.total)) L.push(words(T.total));
    if (d) L.push(t('slip_expected') + ': ' + money(amount(state.expected)) + ' · ' + d.text);
    if (state.note.trim()) L.push(t('note_label') + ': ' + state.note.trim());
    return L.join('\n');
  }

  /* ---------------- change tab ---------------- */
  function breakup(rupees) {
    var out = [];
    if (A) {                                                 // small units (cents)
      dens().filter(function (d) { return d.k !== 'r'; }).sort(function (a, b) { return b.v - a.v; }).forEach(function (d) { var x = Math.round(d.v * U), n = Math.floor(rupees / x); if (n) { out.push([d.k, d.v, n]); rupees -= n * x; } });
      out.left = rupees; return out;
    }
    CHANGE.forEach(function (c) {
      var n = Math.floor(rupees / c[1]);
      if (n) { out.push([c[0], c[1], n]); rupees -= n * c[1]; }
    });
    return out;
  }
  function buildChips() {
    var box = $('#givenChips'); box.innerHTML = '';
    (A ? dens().filter(function (d) { return d.k === 'n'; }).slice(0, 6).map(function (d) { return d.v; }).reverse() : QUICK).forEach(function (v) {
      var b = EDU.el('button', { type: 'button', class: 'chip', dataset: { v: String(v) } }, EDU.el('span', { class: 'num', text: A ? iso(A.den(v, true)) : rs(v) }));
      b.addEventListener('click', function () { state.given = String(v); $('#given').value = state.given; save(); renderChange(); });
      box.appendChild(b);
    });
  }
  function renderChange() {
    var err = $('#chErr'), empty = $('#chEmpty'), info = $('#chInfo'), body = $('#chBody');
    err.textContent = ''; empty.textContent = ''; info.textContent = ''; body.hidden = true;
    var due = amount(state.due), given = amount(state.given);
    $$('#givenChips .chip').forEach(function (b) { b.setAttribute('aria-pressed', given === Number(b.dataset.v) * U ? 'true' : 'false'); });
    if ((due !== null && isNaN(due)) || (given !== null && isNaN(given))) { err.textContent = t('err_amount'); return; }
    if (due === null || given === null) { empty.textContent = t('ch_empty'); return; }
    var ch = given - due;
    info.dataset.change = String(ch);
    if (ch < 0) { info.className = 'callout warning msg'; info.textContent = t('ch_less', { amt: money(-ch) }); return; }
    if (ch === 0) { info.className = 'callout success msg'; info.textContent = t('ch_exact'); return; }
    body.hidden = false;
    var a = $('#chAmt'); a.textContent = money(ch); a.dataset.change = String(ch);
    $('#chWork').textContent = money(given) + ' − ' + money(due) + ' = ' + money(ch);
    var rupees = Math.floor(ch / 100), paise = ch % 100, rows = breakup(A ? ch : rupees), pieces = 0;
    if (A) paise = rows.length ? rows.left : 0;
    $('#chList').innerHTML = rows.map(function (r) {
      pieces += r[2];
      return '<li data-k="' + r[0] + '" data-v="' + r[1] + '" data-n="' + r[2] + '"><span>' + esc(denLabel(r[0], r[1])) + '</span><span class="cnt num">× ' + fn(r[2]) + '</span><span class="amt num">' + rs(A ? whole(r[1] * r[2]) : r[1] * r[2]) + '</span></li>';
    }).join('');
    $('#chBreakH').hidden = !rows.length;
    $('#chPieces').textContent = rows.length ? t('ch_pieces', { n: fn(pieces) }) : '';
    $('#chPieces').dataset.n = String(pieces);
    $('#chPaise').textContent = paise ? t('ch_paise', { amt: money(paise) }) : '';
  }

  /* ---------------- history ---------------- */
  function rowsText(rows) { if (A) return rows.map(short).join(', '); return rows.map(function (r) { return rs(r[1]) + '×' + fn(r[2]); }).join(', '); }
  function renderHistory() {
    var list = $('#histList'); list.innerHTML = '';
    $('#histEmpty').textContent = history.length ? '' : t('hist_empty');
    $('#histActions').hidden = !history.length;
    $('#histKeep').textContent = t('hist_keep', { n: fn(MAX_HIST) });
    history.forEach(function (h) {
      var d = diffText(h.total, h.expected === undefined ? null : h.expected);
      var item = EDU.el('div', { class: 'h-item', dataset: { id: String(h.id), total: String(h.total) } });
      var left = EDU.el('div', {});
      left.appendChild(EDU.el('div', { class: 'h-total' }, EDU.el('span', { class: 'num', text: rs(h.total) })));
      var meta = EDU.el('div', { class: 'h-meta' });
      meta.appendChild(document.createTextNode(dateText(h.date)));
      if (h.by) { meta.appendChild(document.createTextNode(' · ')); meta.appendChild(EDU.el('span', { class: 'no-i18n', text: h.by })); }
      left.appendChild(meta);
      if (d) left.appendChild(EDU.el('div', {}, EDU.el('span', { class: 'badge ' + (d.cls === 'warning' ? 'accent' : d.cls), text: d.text, style: { whiteSpace: 'normal' } })));
      left.appendChild(EDU.el('div', { class: 'h-rows' }, EDU.el('span', { class: 'num', text: rowsText(h.rows || []) })));
      if (A && h.out) left.appendChild(EDU.el('div', { class: 'h-meta', text: t('w_dep_out', { amt: money(h.out) }) }));
      if (h.note) left.appendChild(EDU.el('div', { class: 'h-meta no-i18n', text: h.note }));
      var del = EDU.el('button', { type: 'button', class: 'btn btn-danger h-del', 'aria-label': t('hist_delete'), title: t('hist_delete'), text: '✕' });
      del.addEventListener('click', function () { history = history.filter(function (x) { return x !== h; }); saveHist(); renderHistory(); });
      item.appendChild(EDU.el('div', { class: 'h-top' }, left, del));
      list.appendChild(item);
    });
  }
  function historyCsv() {
    if (A) return EDU.csv.stringify([[t('date_label'), t('by_label'), t('grand_total'), t('w_start').replace(/\s*\([^)]*\)$/, ''), t('slip_expected'), t('slip_diff'), t('w_dep_h'), t('notes_h'), t('coins_h'), t('slip_denom'), t('note_label')]].concat(history.map(function (h) {
      var e = typeof h.expected === 'number';
      return [h.date, h.by || '', h.total, h.start ? h.start / U : '', e ? h.expected / U : '', e ? (Math.round(h.total * U) - h.expected) / U : '', h.out ? h.out / U : '', h.notes, h.coins, (h.rows || []).map(function (r) { return (r[0] === 'r' ? 'roll ' : r[0] === 'c' ? 'coin ' : '') + r[1] + ' x ' + r[2]; }).join('; '), h.note || ''];
    })));
    var rows = [[t('date_label'), t('by_label'), t('grand_total'), t('slip_expected'), t('slip_diff'), t('notes_h'), t('coins_h'), t('slip_denom'), t('note_label')]];
    history.forEach(function (h) {
      var hasExp = typeof h.expected === 'number';
      rows.push([h.date, h.by || '', h.total, hasExp ? h.expected / 100 : '', hasExp ? (h.total * 100 - h.expected) / 100 : '', h.notes, h.coins,
        (h.rows || []).map(function (r) { return r[1] + (r[0] === 'c' ? 'c' : '') + 'x' + r[2]; }).join('; '), h.note || '']);
    });
    return EDU.csv.stringify(rows);
  }

  /* ---------------- shell ---------------- */
  function renderTabs() {
    $$('.tabs [role="tab"]').forEach(function (b) {
      var on = b.dataset.tab === state.tab;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      $('#' + b.getAttribute('aria-controls')).hidden = !on;
    });
  }
  function fill() {
    $('#expected').value = state.expected; $('#by').value = state.by; $('#note').value = state.note;
    if (A) $('#start').value = state.start;
    $('#date').value = slipDate(); $('#due').value = state.due; $('#given').value = state.given;
  }
  function renderAll() { fill(); renderTabs(); buildDens(); buildChips(); renderCount(); renderChange(); renderHistory(); }

  /* abroad: the parts of the page that exist only there */
  if (A) (function () {
    var el = EDU.el, first = $('#expected').closest('.gap'), two = el('div', { class: 'two stack-sm' });
    first.insertBefore(two, first.firstChild);
    two.appendChild(el('label', { class: 'field' }, el('span', { class: 'lbl', i18n: 'w_start' }), el('input', { id: 'start', type: 'text', inputmode: 'decimal', maxlength: '14', dir: 'ltr', autocomplete: 'off', placeholder: '0' }), el('span', { class: 'hint', i18n: 'w_start_hint' })));
    two.appendChild($('#expected').closest('label')); two.style.alignItems = 'start';
    first.insertBefore(el('p', { class: 'muted small msg', id: 'should', style: { margin: '8px 0 0' } }), $('#diff'));
    first.appendChild(el('div', { id: 'bank', hidden: true, 'aria-live': 'polite' }, el('h2', { i18n: 'w_dep_h', style: { margin: '22px 0 4px' } }), el('p', { id: 'bankOut', style: { margin: '0', fontWeight: '700' } }), el('ul', { class: 'ch-list', id: 'bankList' }), el('p', { class: 'muted small msg', id: 'bankKeep', style: { margin: '8px 0 0' } })));
    var add = $('#addDen'), v = $('#newVal');
    add.insertBefore(el('div', { id: 'pick' }), $('.add-row', add)); add.insertBefore(el('p', { class: 'muted small msg', id: 'pickSrc', style: { margin: '10px 0 0' } }), $('#denErr'));
    v.inputMode = A.dec ? 'decimal' : 'numeric'; v.placeholder = ''; v.maxLength = 9; if (A.none && !state.use) add.open = true;
    if (A.rolls) add.parentNode.insertBefore(el('label', { class: 'check', style: { marginTop: '10px' } }, el('input', { type: 'checkbox', id: 'rolls', onchange: function (e) {
      state.rolls = e.target.checked; if (!state.rolls) Object.keys(state.counts).forEach(function (x) { if (x.charAt(0) === 'r') delete state.counts[x]; });
      save(); buildDens(); renderCount();
    } }), ' ', el('span', { i18n: 'w_rolls_on' })), add);
    $('#btnPrint').parentNode.insertBefore(el('button', { type: 'button', class: 'btn', id: 'btnBlank', onclick: function () {
      if (!dens().length) { EDU.toast(t('w_pick')); return; }
      $('#slip').innerHTML = sheetHtml(null, null, true); window.print(); setTimeout(renderCount, 500);
    } }, '📄 ', el('span', { i18n: 'w_blank' })), $('#btnShare'));
  })();
  /* abroad: which notes and coins there are; a tap switches one on or off */
  function buildPick() {
    var box = $('#pick'), on = used(), all = A.all.concat(on.filter(function (x) { return A.all.indexOf(x) < 0; })); box.innerHTML = '';
    [['n', 'notes_h'], ['c', 'coins_h']].forEach(function (g) {
      var row = EDU.el('div', { class: 'chips', role: 'group', 'aria-label': t(g[1]) });
      all.filter(function (x) { return x.charAt(0) === g[0]; }).sort(function (a, b) { return b.slice(1) - a.slice(1); }).forEach(function (x) {
        row.appendChild(EDU.el('button', { type: 'button', class: 'chip', 'data-id': x, 'aria-pressed': on.indexOf(x) >= 0 ? 'true' : 'false', 'aria-label': denLabel(g[0], Number(x.slice(1))), onclick: function () {
          var now = used().slice(), i = now.indexOf(x), y = window.scrollY; if (i < 0) now.push(x); else { now.splice(i, 1); delete state.counts[x]; delete state.counts['r' + x.slice(1)]; }
          state.use = now.join(' ') || '-'; save(); buildDens(); buildChips(); renderCount(); renderChange();
          var b = $('#pick [data-id="' + x + '"]'); if (b) b.focus({ preventScroll: true }); window.scrollTo(0, y);
        } }, EDU.el('span', { class: 'num', text: iso(A.den(Number(x.slice(1)), true)) })));
      });
      box.appendChild(EDU.el('p', { class: 'small', style: { margin: '10px 0 0', fontWeight: '600' }, text: t(g[1]) })); box.appendChild(row);
    });
    $('#pickSrc').textContent = A.none ? t('w_pick_none', { cur: EDU.region.cur }) : t('w_pick_src', { src: A.src, date: dateText(A.read) });
    if ($('#rolls')) $('#rolls').checked = state.rolls;
  }

  (A ? [['#start', 'start', renderCount]] : []).concat([['#expected', 'expected', renderCount], ['#by', 'by', renderCount], ['#note', 'note', renderCount], ['#date', 'date', renderCount],
    ['#due', 'due', renderChange], ['#given', 'given', renderChange]]).forEach(function (b) {
    var e = $(b[0]);
    e.addEventListener('input', function () { state[b[1]] = e.value; save(); b[2](); });
  });
  $$('.tabs [role="tab"]').forEach(function (b) {
    b.addEventListener('click', function () { state.tab = b.dataset.tab; save(); renderTabs(); });
  });
  $('#btnSample').addEventListener('click', function () {
    if (A) { sampleAbroad(); return; }
    state.counts = { n500: 6, n200: 4, n100: 12, n50: 7, n20: 10, n10: 15, c10: 8, c5: 11, c2: 9, c1: 6 };
    state.expected = '5900'; state.by = t('s_by'); state.note = t('s_note');
    save(); fill(); buildDens(); renderCount();
  });
  /* abroad: some of every kind that is switched on; the drawer is a little short */
  function sampleAbroad() {
    var N = dens().filter(function (d) { return d.k === 'n'; }), C = dens().filter(function (d) { return d.k === 'c'; }), low = N[N.length - 1] || C[0], T;
    state.counts = {};
    N.forEach(function (d, i) { state.counts[d.id] = [28, 14, 11, 12, 2, 1, 1][N.length - 1 - i] || 1; });
    C.forEach(function (d, i) { state.counts[d.id] = [23, 31, 26, 18, 34, 15, 22, 17][i] || 9; });
    T = totals(); var start = Math.min(A.start || low.v * 30, Math.floor(T.total / 2 / low.v) * low.v), short = (C[1] || C[0] || low).v * 3;
    state.start = String(whole(start)); state.expected = whole(T.total - start + short).toFixed(A.dec); state.by = t('s_by'); state.note = t('s_note');
    save(); fill(); buildDens(); renderCount();
  }
  $('#btnAddDen').addEventListener('click', function () {
    if (A) {
      var a = amount($('#newVal').value), kind = $('#newKind').value === 'c' ? 'c' : 'n', x = kind + a / U;
      if (!a || isNaN(a) || used().indexOf(x) >= 0 || used().length > 24) { $('#denErr').textContent = t('err_denom'); return; }
      $('#denErr').textContent = ''; $('#newVal').value = ''; state.use = used().concat(x).join(' '); save(); buildDens(); buildChips(); renderCount(); renderChange(); return;
    }
    var raw = $('#newVal').value.trim(), v = /^\d{1,6}$/.test(raw) ? Number(raw) : NaN, k = $('#newKind').value === 'c' ? 'c' : 'n';
    var taken = dens().some(function (d) { return d.id === k + v; });
    if (!validDen(v) || taken || state.custom.length >= MAX_CUSTOM) { $('#denErr').textContent = t('err_denom'); return; }
    $('#denErr').textContent = '';
    state.custom.push({ k: k, v: v }); save(); $('#newVal').value = '';
    buildDens(); renderCount();
    var inp = $('.den[data-id="' + k + v + '"] .den-in'); if (inp) inp.focus();
  });
  $('#newVal').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); $('#btnAddDen').click(); } });
  $('#btnClear').addEventListener('click', function () {
    if (!confirm(t('confirm_clear'))) return;
    state.counts = {}; state.expected = ''; state.note = ''; state.date = '';                 // abroad the starting cash stays: it is the same every day
    save(); fill(); buildDens(); renderCount();
  });
  $('#btnSave').addEventListener('click', function () {
    var T = totals();
    if (!T.total) { EDU.toast(t('toast_nothing')); return; }
    var exp = expected(), h = { id: Date.now(), date: slipDate(), by: state.by.trim(), note: state.note.trim(), total: T.total, notes: T.notes, coins: T.coins, rows: T.rows };
    if (exp !== null && !isNaN(exp)) h.expected = exp;
    if (A) { var bk = bank(T), st = amount(state.start); if (st) h.start = st; if (bk && bk.out) h.out = bk.out; }
    history.unshift(h); history = history.slice(0, MAX_HIST); saveHist(); renderHistory();
    EDU.toast(t('toast_saved'));
  });
  $('#btnPrint').addEventListener('click', function () {
    if (!totals().total) { EDU.toast(t('toast_nothing')); return; }
    window.print();
  });
  $('#btnShare').addEventListener('click', function () {
    if (!totals().total) { EDU.toast(t('toast_nothing')); return; }
    var text = slipText(), touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (navigator.share && touch) navigator.share({ text: text }).catch(function () { });
    else EDU.copy(text);
  });
  $('#btnCsv').addEventListener('click', function () { if (history.length) EDU.download('cash-count-history.csv', historyCsv(), 'text/csv'); });
  $('#btnHistClear').addEventListener('click', function () {
    if (!confirm(t('confirm_hist_clear'))) return;
    history = []; saveHist(); renderHistory();
  });

  window.CASH = { slipText: slipText, historyCsv: historyCsv, breakup: breakup, totals: totals, words: words };
  EDU.onLang(renderAll);
  renderAll();
})();
