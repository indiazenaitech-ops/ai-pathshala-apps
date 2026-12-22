/* To-Do List: dates and repeats, without the page. Days are 'YYYY-MM-DD'. */
(function () {
  'use strict';
  const num = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; }, str = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
  const valid = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && +s.slice(0, 4) > 1999 && str(num(s)) === s;
  /* the same day n months later; the 31st becomes the last day of a shorter month */
  function months(s, n) { const [y, m, d] = s.split('-').map(Number), last = new Date(Date.UTC(y, m + n, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10); }
  /* the next turn of a repeating task: after its own day and after today, counted from its first day (a), so 31 January goes 28 February, 31 March */
  function next(task, today) {
    const from = task.d > today ? task.d : today, a = task.a || task.d;
    if (task.r === 'd') return str(num(from) + 1);
    if (task.r === 'w') return str(num(a) + (Math.floor((num(from) - num(a)) / 7) + 1) * 7);
    const step = task.r === 'y' ? 12 : 1; let k = Math.max(0, Math.floor((num(from) - num(a)) / (step * 31)) - 1); while (months(a, k * step) <= from) k++;
    return months(a, k * step);
  }
  const group = (task, today) => task.done ? 'done' : !task.d ? 'some' : task.d < today ? 'late' : task.d === today ? 'today' : 'next';
  /* important first, then the older date, then the order of writing */
  const sort = (list) => list.map((x, i) => [x, i]).sort((p, q) => (p[0].d || '').localeCompare(q[0].d || '') || (q[0].s ? 1 : 0) - (p[0].s ? 1 : 0) || p[1] - q[1]).map((p) => p[0]);
  /* pasted lists: one task a line, without bullets, numbers and tick boxes */
  const lines = (s) => String(s).split(/\r?\n/).map((x) => x.replace(/^\s*(?:[-*•●▪◦–☐☑✓✔]|\[[ xX]?\]|\d{1,2}[.)](?=\s))\s*/, '').replace(/^\[[ xX]?\]\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 200)).filter(Boolean).slice(0, 100);
  window.TodoEngine = { num, str, valid, months, next, group, sort, lines };
})();
