/* Work Hours: times, overtime and pay. Entries: { id, date: 'YYYY-MM-DD', from: 'HH:MM', to: 'HH:MM', brk: minutes, note }.
   Money received: { id, date, amt, note }. No page code here, so the maths can be tested on its own. */
(function () {
  'use strict';
  const mins = (s) => +s.slice(0, 2) * 60 + +s.slice(3), day = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 6e4; };
  /* a finish at or before the start is on the next day; the same time twice = a full 24 hours is refused by the page */
  const long = (e) => (mins(e.to) - mins(e.from) + 1440) % 1440, work = (e) => long(e) - e.brk;
  const clash = (list, e, skip) => { const a = day(e.date) + mins(e.from), b = a + long(e); return list.find((x) => { if (x.id === skip) return false; const c = day(x.date) + mins(x.from); return c < b && a < c + long(x); }); };
  /* overtime is counted per calendar day of the start: several entries on one day are added first */
  function sum(list, got, s) {
    const by = {}; let min = 0, ot = 0, received = 0; const norm = Math.round(s.norm * 60);
    list.forEach((e) => { by[e.date] = (by[e.date] || 0) + work(e); });
    for (const k in by) { min += by[k]; ot += Math.max(0, by[k] - norm); }
    got.forEach((g) => { received += g.amt; });
    const hour = s.by === 'day' ? s.rate / s.norm : s.rate, earned = ((min - ot) * hour + ot * hour * s.ot) / 60;
    return { min, ot, days: Object.keys(by).length, earned, received, left: earned - received };
  }
  window.HoursEngine = { mins, long, work, clash, sum };
})();
