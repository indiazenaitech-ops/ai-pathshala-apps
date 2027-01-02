/* The sums of the SWP & Retirement Calculator (no page, no words): window.SWP.
   The rule, the same everywhere: at the start of a month the amount is taken out, then a twelfth of the yearly rate is added to what is left (as in the SIP part of apps/emi-savings-calculator).
   The amount rises once every 12 months. Nothing is rounded here. */
(function (root) {
  'use strict';
  const CAP = 720, LOSS = -10, SHORT = 10, LONG = 30, EPS = 0.005, CRUMB = 0.01;        /* 60 years; a bad start: two years at -10%; plans under 10 years are not compared; a plan that is not used up is compared over 30 years; less than a hundredth of an amount is no month of its own, it goes with the last one (rounded amounts leave such crumbs) */

  /* taking the money out until it is gone, at most 60 years. o: { save, w (first month), rise (% a year), rate: % a year, or a function month -> % a year }
     months = how many months get money, the last one may get less: last = that smaller amount (0 = every month got the full amount). over = after 60 years something is left */
  function run(o) {
    const at = typeof o.rate === 'function' ? o.rate : () => o.rate, up = 1 + o.rise / 100, rows = [];
    let b = o.save, m = 0, last = 0, out = 0, w = o.w, row = null;
    while (m < CAP && b > EPS) {
      if (m % 12 === 0) { if (m) w *= up; rows.push(row = { y: m / 12 + 1, w, n: 0, out: 0, gain: 0, left: 0 }); }
      const pay = b - w < w * CRUMB ? b : w; if (b < w - EPS) last = b; b -= pay; const g = b * at(m) / 1200; b += g; if (b <= EPS) b = 0;
      row.n++; row.out += pay; row.gain += g; row.left = b; out += pay; m++;
    }
    return { months: m, last, over: b > 0, left: b, out, end: w, rows };
  }
  /* the same plan for exactly n months, worked out from the end (then nothing drifts, however long and steep it is): the savings that pay w at first, and the years */
  function back(n, w, rise, rate) {
    const up = 1 + rise / 100, i = 1 + rate / 1200, amount = (m) => w * Math.pow(up, Math.floor(m / 12)), rows = []; let after = 0, out = 0;
    for (let m = n - 1; m >= 0; m--) {        /* after = what must be there at the end of month m */
      const y = Math.floor(m / 12), a = amount(m); if (m === n - 1 || m % 12 === 11) rows.unshift({ y: y + 1, w: a, n: 0, out: 0, gain: 0, left: after });
      const rest = after / i, r = rows[0]; r.n++; r.out += a; r.gain += after - rest; out += a; after = rest + a;
    }
    return { months: n, last: 0, over: false, left: 0, out, end: amount(n - 1), rows, save: after, w };
  }
  const needed = (o) => back(o.months, o.w, o.rise, o.rate);
  function monthly(o) { const one = back(o.months, 1, o.rise, o.rate); return back(o.months, o.save / one.save, o.rise, o.rate); }

  /* a bad start: years 1 and 2 at -10%, then until year N the one rate that takes untouched money to the same end value as the typed rate does, later the typed rate */
  function badStart(o, plan) {
    const N = plan.over ? LONG : Math.floor(plan.months / 12); if (N < SHORT) return { N, short: true };
    const q = 1200 * (Math.pow(Math.pow(1 + o.rate / 1200, 12 * N) / Math.pow(1 + LOSS / 1200, 24), 1 / (12 * (N - 2))) - 1);
    return Object.assign(run({ save: o.save, w: o.w, rise: o.rise, rate: (m) => (m < 24 ? LOSS : m < 12 * N ? q : o.rate) }), { N, q });
  }

  /* one amount that grows once a year: end = start x (1 + rate)^years. find: which of the four is asked. null = it never gets there */
  function grow(o) {
    const a = o.a, b = o.b, y = o.y, r = o.r / 100;
    if (o.find === 'b') return a * Math.pow(1 + r, y);
    if (o.find === 'a') return b / Math.pow(1 + r, y);
    if (o.find === 'r') return 100 * (Math.pow(b / a, 1 / y) - 1);
    if (a === b) return 0;
    const n = Math.log(b / a) / Math.log(1 + r); return Number.isFinite(n) && n > 0 ? n : null;
  }
  root.SWP = { run, needed, monthly, badStart, grow, CAP };
})(typeof window === 'undefined' ? globalThis : window);
