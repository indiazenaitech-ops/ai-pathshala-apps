/* Interest (Byaj) Calculator: dates and interest. Dates are "YYYY-MM-DD" strings. No page code here, so the maths can be tested on its own. */
(function () {
  'use strict';
  const DAY = /^\d{4}-\d\d-\d\d$/;
  const num = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  const ok = (s) => DAY.test(s) && new Date(num(s) * 864e5).toISOString().slice(0, 10) === s;
  const days = (a, b) => num(b) - num(a);
  /* n months later; 31 January + 1 month = the last day of February */
  function plus(s, n) {
    const [y, m, d] = s.split('-').map(Number), k = y * 12 + m - 1 + n, Y = Math.floor(k / 12), M = k % 12, last = new Date(Date.UTC(Y, M + 1, 0)).getUTCDate();
    return String(Y).padStart(4, '0') + '-' + String(M + 1).padStart(2, '0') + '-' + String(Math.min(d, last)).padStart(2, '0');
  }
  /* full calendar months, then the days left over */
  function span(a, b) {
    const [y, m] = a.split('-').map(Number), [Y, M] = b.split('-').map(Number); let n = (Y - y) * 12 + M - m;
    while (n > 0 && plus(a, n) > b) n--;
    return { m: n, d: days(plus(a, n), b) };
  }
  /* time in months: "cal" = months + days / 30, "day" = exact days of a 365-day year */
  function months(a, b, count) { if (count === 'day') return days(a, b) * 12 / 365; const s = span(a, b); return s.m + s.d / 30; }

  /* o: { amt, rate, per: 'm' | 'y', from, till, comp: 0 | 1 | 3 | 6 | 12 (months), count: 'cal' | 'day', pays: [{ date, amt }] }
     A payment covers the interest due first and then the amount. Interest that is due earns nothing itself until a
     "comp" date, when it joins the amount. */
  function work(o) {
    const pm = (o.per === 'y' ? o.rate / 12 : o.rate) / 100, ev = o.pays.map((p) => ({ date: p.date, kind: 'pay', amt: p.amt }));
    if (o.comp) for (let k = o.comp, d; (d = plus(o.from, k)) < o.till; k += o.comp) ev.push({ date: d, kind: 'comp' });
    ev.push({ date: o.till, kind: 'end' });
    const order = { pay: 0, comp: 1, end: 2 }; ev.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : order[a.kind] - order[b.kind]);
    let bal = o.amt, due = 0, interest = 0, paid = 0, extra = 0, done = 0;
    const rows = [{ date: o.from, kind: 'start', interest: 0, pay: 0, left: bal }];
    for (const e of ev) {
      /* all time is counted from the first date, so cutting it into pieces never adds or loses a day */
      const upto = months(o.from, e.date, o.count), add = bal * pm * (upto - done); done = upto; due += add; interest += add;
      if (e.kind === 'pay') {
        paid += e.amt; let a = e.amt; const i = Math.min(a, due); due -= i; a -= i; const p = Math.min(a, bal); bal -= p; extra += a - p;
      } else if (e.kind === 'comp') { bal += due; due = 0; }
      rows.push({ date: e.date, kind: e.kind, interest: add, pay: e.kind === 'pay' ? e.amt : 0, left: bal, due });
    }
    return { total: bal + due, interest, paid, extra, rows, span: span(o.from, o.till), days: days(o.from, o.till), year: pm * 1200, yearC: o.comp ? (Math.pow(1 + pm * o.comp, 12 / o.comp) - 1) * 100 : null };
  }
  window.ByajEngine = { ok, days, plus, span, months, work };
})();
