/* Cash Counter outside India (AGENTS.md "Outside India"): window.CASH_WORLD, only there. The till of a cafe, a fair or a club: the country's own notes and coins, starting cash, over or short,
   what to take out for the bank. Loaded after strings.js and before app.js.
   MONEY = notes and coins, only for currencies whose own central bank or mint names them (src, as of 31 Dec 2026; NZD, PLN and the coins of PHP only in the search engine's text of those pages, which do not open for us). "off" = exists, but few people meet it: in the list to choose from, not switched on.
   Everywhere else the visitor taps the values once (guess()). To add a currency: open the central bank's page first.
   Kept apart from the Indian counts and per currency: EDU.store('cash-counter') 'w_USD_state', 'w_USD_history'. */
(function () {
  'use strict';
  if (!window.EDU || !EDU.abroad) return;
  var R = EDU.region, X = window.APP_WORLD, S = window.APP_STRINGS;
  var MONEY = {
    USD: { n: '100 50 20 10 5 2 1', c: '1 0.5 0.25 0.1 0.05 0.01', off: 'n2 c1 c0.5', sub: '¢', start: 150, src: 'uscurrency.gov, usmint.gov' },
    EUR: { n: '500 200 100 50 20 10 5', c: '2 1 0.5 0.2 0.1 0.05 0.02 0.01', off: 'n500', sub: 'c', src: 'ecb.europa.eu' },
    GBP: { n: '50 20 10 5', c: '2 1 0.5 0.2 0.1 0.05 0.02 0.01', sub: 'p', src: 'bankofengland.co.uk, royalmint.com' },
    CAD: { n: '100 50 20 10 5', c: '2 1 0.5 0.25 0.1 0.05', off: 'c0.5', sub: '¢', src: 'bankofcanada.ca, mint.ca' },
    AUD: { n: '100 50 20 10 5', c: '2 1 0.5 0.2 0.1 0.05', sub: 'c', src: 'rba.gov.au, ramint.gov.au' },
    NZD: { n: '100 50 20 10 5', c: '2 1 0.5 0.2 0.1', sub: 'c', src: 'rbnz.govt.nz' },
    ZAR: { n: '200 100 50 20 10', c: '5 2 1 0.5 0.2 0.1', sub: 'c', src: 'resbank.co.za' },
    JPY: { n: '10000 5000 2000 1000', c: '500 100 50 10 5 1', off: 'n2000', src: 'boj.or.jp' },
    CHF: { n: '1000 200 100 50 20 10', c: '5 2 1 0.5 0.2 0.1 0.05', src: 'snb.ch' },
    SGD: { n: '100 50 10 5 2', c: '1 0.5 0.2 0.1 0.05', sub: '¢', src: 'mas.gov.sg' },
    SEK: { n: '1000 500 200 100 50 20', c: '10 5 2 1', src: 'riksbank.se' },
    NOK: { n: '1000 500 200 100 50', c: '20 10 5 1', src: 'norges-bank.no' },
    DKK: { n: '500 200 100 50', c: '20 10 5 2 1 0.5', sub: ' øre', src: 'nationalbanken.dk' },
    PLN: { n: '500 200 100 50 20 10', c: '5 2 1 0.5 0.2 0.1 0.05 0.02 0.01', sub: ' gr', src: 'nbp.pl' },
    PHP: { n: '1000 500 200 100 50 20', c: '20 10 5 1 0.25 0.05 0.01', off: 'c0.05 c0.01', src: 'bsp.gov.ph' },
    NGN: { n: '1000 500 200 100 50 20 10 5', c: '2 1 0.5', off: 'c2 c1 c0.5', src: 'cbn.gov.ng' }
  };
  /* what people call the coins, and how many go into a full roll (usmint.gov; Germany: the Bundesbank's rules for coin rolls) */
  var NAMES = { US: { 1: 'dollar coins', 0.5: 'half dollars', 0.25: 'quarters', 0.1: 'dimes', 0.05: 'nickels', 0.01: 'pennies' }, CA: { 2: 'toonies', 1: 'loonies', 0.25: 'quarters', 0.1: 'dimes', 0.05: 'nickels' } };
  var ROLLS = { US: { 1: 25, 0.5: 20, 0.25: 40, 0.1: 50, 0.05: 40, 0.01: 50 }, DE: { 2: 25, 1: 25, 0.5: 40, 0.2: 40, 0.1: 40, 0.05: 50, 0.02: 50, 0.01: 50 } };
  var dec = /^(KWD|BHD|OMR|JOD|TND)$/.test(R.cur) ? 3 : R.d ? 2 : 0, unit = dec === 3 ? 1000 : 100, M = MONEY[R.cur] || guess();

  /* no checked list: values of the usual steps, for the visitor to tap; nothing is switched on */
  function guess() {
    var top = EDU.sample(5000), p = Math.pow(10, Math.floor(Math.log(top) / Math.LN10 + 1e-9)), low = dec === 3 ? 0.005 : dec ? 0.01 : 1, all = [], n, c;
    [10, 1, 0.1, 0.01, 0.001, 1e-4, 1e-5, 1e-6, 1e-7].forEach(function (x) { [5, x * p === 0.1 ? 2.5 : 0, 2, 1].forEach(function (s) { var v = Math.round(s * x * p * 1000) / 1000; if (v && v <= top && v >= low) all.push(v); }); });
    n = all.slice(0, 12); c = all.filter(function (v) { return v <= top / 100; }).slice(0, 11);
    return { n: n.join(' '), c: c.join(' '), none: true };
  }
  function ids(k) { return M[k].split(' ').map(function (v) { return k + v; }); }

  /* texts: APP_WORLD is written for the United States; <key>_x = for the countries that say notes and till */
  Object.keys(X).forEach(function (k) { if (/_x$/.test(k) && R.tag !== 'en-US') X[k.slice(0, -2)] = X[k]; });
  if (!dec) X.err_amount = X.w_err_whole;
  /* another language abroad: its own words where they are right here too, the rest in English */
  var OWN = ' notes_h kind_note n_notes diff_short ';
  Object.keys(S).forEach(function (L) {
    if (L !== 'en') ['den_note', 'den_coin'].forEach(function (k) { S[L][k] = S[L][k].replace(/₹\s?\{v\}/, '{v}'); });
    Object.keys(X).forEach(function (k) { if (L === 'en' || (OWN + ' den_note den_coin ').indexOf(' ' + k + ' ') < 0) S[L][k] = X[k]; });
  });

  window.CASH_WORLD = {
    unit: unit, dec: dec, none: !!M.none, src: M.src || '', read: '2026-12-31',
    all: ids('n').concat(ids('c')),                                                  // everything there is to choose from
    usual: M.none ? [] : ids('n').concat(ids('c')).filter(function (x) { return (' ' + (M.off || '') + ' ').indexOf(' ' + x + ' ') < 0; }),
    rolls: ROLLS[R.c] || null, names: NAMES[R.c] || {},
    start: M.start,
    long: /\u00a0$/.test(EDU.cur) || Math.max.apply(null, M.n.split(' ')) >= 1e5,        // "AED " and "Rp100,000" take the room of the number on a phone: the rows go without the sign, the totals keep it
    copper: R.cur === 'EUR' ? 0.1 : 0.05,
    /* "25¢", "50p", "$20", "KD 0.250"; bare: "0.250" */
    den: function (v, bare) {
      if (v < 1 && M.sub) return Math.round(v * 100) + M.sub;
      return (bare && this.long ? '' : EDU.cur) + EDU.fmt(v, { minimumFractionDigits: v % 1 ? dec : 0, maximumFractionDigits: dec });
    },
    /* Which pieces to take out so that the starting cash stays: the most that is not more than "goal" (whole small units). items: [value, how many], the biggest first -> how many of each */
    take: function (items, goal) {
      var best = null, bestLeft = goal + 1, now = [], steps = 0;
      (function go(i, left) {
        if (left < bestLeft) { bestLeft = left; best = now.slice(); }
        if (!bestLeft || i >= items.length || steps++ > 20000) return;
        for (var n = Math.min(items[i][1], Math.floor(left / items[i][0])), end = Math.max(0, n - 12); n >= end && bestLeft; n--) { now[i] = n; go(i + 1, left - n * items[i][0]); }
        now.length = i;
      })(0, goal);
      return { n: best || [], left: bestLeft > goal ? goal : bestLeft };
    }
  };
})();
