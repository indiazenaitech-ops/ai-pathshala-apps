/* SIP, FD, RD & PPF Calculator: the sums. Rates in % a year, money in rupees; no page code here.
   sip/goal: monthly, paid at the start of the month, growth rate/12 a month (the usual SIP formula). one: grows once a year.
   fd/rd: interest added every 3 months, as Indian banks and the post office do.
   ppf/ssy: interest on the lowest balance after the 5th of each month, added once a year; ssy: 15 years of paying, 21 years in all. */
(function (root) {
  'use strict';
  const ok = (...a) => a.every((x) => Number.isFinite(x)), LIMIT = 150000;
  /* rows: what was paid in and what it is worth at the end of each year (and at the very end) */
  function months(n, pay, grow) { const rows = []; let v = 0, paid = 0; for (let m = 1; m <= n; m++) { const p = pay(m); paid += p; v = grow(v, p, m); if (m % 12 === 0 || m === n) rows.push({ m, paid, value: v }); } return rows; }
  const out = (rows, more) => { const e = rows[rows.length - 1]; return Object.assign({ rows, paid: e.paid, value: e.value, gain: e.value - e.paid }, more); };
  const yearly = (years, amount, rate, monthly, payYears) => { const rows = []; let v = 0, paid = 0; for (let y = 1; y <= years; y++) { const p = y <= payYears ? amount : 0; let i; if (monthly) { i = 0; for (let k = 1; k <= 12; k++) i += (v + p * k) * rate / 1200; paid += p * 12; v += p * 12 + i; } else { paid += p; v = (v + p) * (1 + rate / 100); } rows.push({ m: y * 12, paid, value: v }); } return out(rows); };
  const MODES = {
    sip(p) { const n = p.years * 12, i = p.rate / 1200; return out(months(n, (m) => p.amount * Math.pow(1 + (p.step || 0) / 100, Math.floor((m - 1) / 12)), (v, x) => (v + x) * (1 + i))); },
    one(p) { return out(months(p.years * 12, (m) => (m === 1 ? p.amount : 0), (v, x, m) => p.amount * Math.pow(1 + p.rate / 100, m / 12))); },
    fd(p) { return out(months(p.years * 12 + (p.months || 0), (m) => (m === 1 ? p.amount : 0), (v, x, m) => p.amount * Math.pow(1 + p.rate / 400, m / 3))); },
    rd(p) { const g = Math.pow(1 + p.rate / 400, 1 / 3); return out(months(p.years * 12 + (p.months || 0), () => p.amount, (v, x) => (v + x) * g)); },
    ppf(p) { return yearly(p.years, p.amount, p.rate, p.monthly, p.years); },
    ssy(p) { return yearly(21, p.amount, p.rate, p.monthly, 15); },
    /* the monthly amount that reaches the goal, rounded up to a whole rupee */
    goal(p) { const one = MODES.sip({ amount: 1, rate: p.rate, years: p.years, step: p.step }).value, need = Math.ceil(p.amount / one - 1e-9); return Object.assign(MODES.sip({ amount: need, rate: p.rate, years: p.years, step: p.step }), { need }); }
  };
  function run(mode, p) {
    const len = mode === 'ssy' ? 252 : p.years * 12 + (mode === 'fd' || mode === 'rd' ? p.months || 0 : 0);
    if (!MODES[mode] || !ok(p.amount, p.rate, len) || p.amount <= 0 || p.rate < 0 || p.rate > 50 || len < 1 || len > 600 || len % 1) return null;
    const r = MODES[mode](p); r.over = (mode === 'ppf' || mode === 'ssy') && p.amount * (p.monthly ? 12 : 1) > LIMIT; return r;
  }
  /* what a future amount buys in today's prices */
  const today = (value, infl, m) => value / Math.pow(1 + infl / 100, m / 12);
  root.SAVE = { run, today, LIMIT };
})(typeof window === 'undefined' ? globalThis : window);
