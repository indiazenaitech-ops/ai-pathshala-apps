/* Vehicle log maths: mileage from full tank to full tank, costs and service distance. No page code here.
   An entry: { id, type: 'fuel'|'service'|'other', date: 'YYYY-MM-DD', odo: km or null, qty, amt, full, note }. */
(function () {
  'use strict';
  const MAX = 999999;
  const byDate = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.odo || 0) - (b.odo || 0);
  /* one item per full tank after the first one; part fills count in the next full tank */
  function tanks(list) {
    const out = []; let last = null, qty = 0, amt = 0, paid = true;
    list.filter((e) => e.type === 'fuel').sort((a, b) => a.odo - b.odo || byDate(a, b)).forEach((e) => {
      if (last !== null && e.odo === last && e.full) {             /* topped up again at the same reading: belongs to the tank just finished */
        const p = out[out.length - 1]; if (p) { p.qty += e.qty; p.amt += e.amt; p.paid = p.paid && e.amt > 0; p.avg = p.dist / p.qty; } return;
      }
      if (last !== null) { qty += e.qty; amt += e.amt; paid = paid && e.amt > 0; }
      if (!e.full) return;
      if (last !== null && e.odo > last && qty > 0) out.push({ date: e.date, dist: e.odo - last, qty, amt, paid, avg: (e.odo - last) / qty });
      last = e.odo; qty = 0; amt = 0; paid = true;
    });
    return out;
  }
  const sum = (a, k) => a.reduce((s, x) => s + (x[k] || 0), 0);
  function summary(list, every, today) {
    const T = tanks(list), P = T.filter((x) => x.paid), odos = list.filter((e) => e.odo !== null).map((e) => e.odo), svc = list.filter((e) => e.type === 'service').map((e) => e.odo);
    const yearAgo = (+today.slice(0, 4) - 1) + today.slice(4), top = odos.length ? Math.max(...odos) : 0;
    return {
      tanks: T, avg: T.length ? sum(T, 'dist') / sum(T, 'qty') : null, last: T.length ? T[T.length - 1].avg : null, best: T.length ? Math.max(...T.map((x) => x.avg)) : null,
      perKm: P.length ? sum(P, 'amt') / sum(P, 'dist') : null,
      month: sum(list.filter((e) => e.date.slice(0, 7) === today.slice(0, 7)), 'amt'), year: sum(list.filter((e) => e.date > yearAgo && e.date <= today), 'amt'),
      dist: odos.length ? top - Math.min(...odos) : 0, left: svc.length && every ? Math.max(...svc) + every - top : null
    };
  }
  /* the meter only goes up: the readings allowed on a date, from the other entries */
  function range(list, date, skip) {
    let a = 0, b = MAX;
    list.forEach((e) => { if (e.id === skip || e.odo === null) return; if (e.date < date) a = Math.max(a, e.odo); if (e.date > date) b = Math.min(b, e.odo); });
    return [a, b];
  }
  window.VehicleEngine = { tanks, summary, range, byDate, MAX };
})();
