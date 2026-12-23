/* Plant Care Diary: when to touch the soil next, without the page.
   A plant is { k: 't' likes water | 'm' medium | 'd' needs little, o: 1 outside, own: days set by hand or 0, f: what was learned (1 = as usual),
   last: day of the last watering, next: day of the next check, feed: days between plant food or 0, fed: day of the last plant food }.
   Days are whole numbers (days since 1970). The first guess only says when to LOOK; the answers then move it. */
(function () {
  'use strict';
  /* days until the next look: [summer Mar-Jun, rains Jul-Sep, winter Oct-Feb] */
  const BASE = { in: { t: [3, 5, 6], m: [5, 8, 10], d: [12, 20, 24] }, out: { t: [1, 3, 2], m: [2, 5, 4], d: [7, 18, 14] } };
  const month = (n) => new Date(n * 864e5).getUTCMonth(), season = (n) => { const m = month(n); return m >= 2 && m <= 5 ? 0 : m >= 6 && m <= 8 ? 1 : 2; };
  const keep = (x, a, b) => Math.min(b, Math.max(a, x));
  const every = (p, day) => p.own ? keep(p.own, 1, 90) : keep(Math.round(BASE[p.o ? 'out' : 'in'][p.k][season(day)] * p.f), 1, 60);
  /* the answers: 'water' the soil was dry, 'dry' it was too dry already, 'wet' still wet, 'rain' the rain did it */
  function answer(p, what, day) {
    const q = Object.assign({}, p), was = every(p, day);
    if (what === 'wet') { q.f = keep(p.f * 1.25, .3, 4); q.next = day + keep(Math.round(was * .35), 1, 7); return q; }
    if (what === 'dry') q.f = keep(p.f * .75, .3, 4);
    q.last = day; q.next = day + every(q, day); return q;
  }
  const due = (p, day) => p.next <= day, hungry = (p, day) => !!p.feed && p.fed + p.feed <= day;
  /* at the turn of a season an old long wait must not run on into the summer */
  const settle = (p, day) => { const last = p.last + every(p, day); return !p.own && p.next > day && p.next > last && last >= day && season(p.last) !== season(day) ? Object.assign({}, p, { next: last }) : p; };
  window.PlantEngine = { every, answer, due, hungry, settle, season };
})();
