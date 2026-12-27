/* Raja Mantri Chor Sipahi: the rules, without any page (window.RajaEngine, or require() in node).
   Slips: R Raja, Q Rani, M Mantri, G Senapati, V Vidushak (jester), P Praja (villager), S Sipahi or Police, C Chor, and for the Bengali version B Babu, D Dakat.
   A round: every seat takes one slip; the head (R or B) shows himself and calls the seeker; the seeker points at one of the others, who are still hidden.
   Right: everyone keeps the points of the slip. Wrong: the seeker and the thief swap points. So a round always gives the same total. */
(function (root) {
  'use strict';
  const MIN = 4, MAX = 8, ROUNDS = [5, 10, 15], TOP = 9999;
  const SETS = {
    mantri: { four: ['R', 'M', 'S', 'C'], more: ['Q', 'G', 'V', 'P'], head: 'R', seek: 'M' },
    sipahi: { four: ['R', 'M', 'S', 'C'], more: ['Q', 'G', 'V', 'P'], head: 'R', seek: 'S' },
    rani: { four: ['R', 'Q', 'S', 'C'], more: ['M', 'G', 'V', 'P'], head: 'R', seek: 'S' },
    babu: { four: ['B', 'D', 'S', 'C'], more: null, head: 'B', seek: 'S' }
  };
  const ALL = ['R', 'B', 'Q', 'M', 'G', 'V', 'D', 'S', 'P', 'C'], PTS = { R: 1000, B: 1000, Q: 900, M: 800, G: 700, V: 600, D: 500, S: 500, P: 300, C: 0 };
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  /* a fair whole number 0 .. n-1 */
  function chance(n) {
    try { const a = new Uint32Array(1), top = Math.floor(4294967296 / n) * n; do { root.crypto.getRandomValues(a); } while (a[0] >= top); return a[0] % n; } catch (e) { return Math.floor(Math.random() * n); }
  }
  function mix(list, rnd) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (rnd || chance)(i + 1), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  /* the version with four slips only gives way to the one with Raja and Rani when more people play */
  const fit = (set, n) => (!SETS[set] ? 'mantri' : n > 4 && !SETS[set].more ? 'rani' : set);
  const roles = (set, n) => { const s = SETS[fit(set, n)]; return s.four.concat((s.more || []).slice(0, Math.max(0, n - 4))); };
  /* the usual points: the Rani in the place of the Mantri has his 800, the Bengali police 800 */
  function usual(set, n) { const f = fit(set, n), r = roles(f, n), o = {}; r.forEach((k) => { o[k] = k === 'Q' && !r.includes('M') ? 800 : k === 'S' && f === 'babu' ? 800 : PTS[k]; }); return o; }
  function points(set, n, own) { const o = usual(set, n); if (isObj(own)) Object.keys(o).forEach((k) => { if (int(own[k], 0, TOP)) o[k] = own[k]; }); return o; }
  /* what every seat gets: seat = the roles by seat, pick = the seat the seeker pointed at */
  function gains(seat, pts, seek, pick) { const s = seat.indexOf(seek), c = seat.indexOf('C'), g = seat.map((k) => pts[k]); if (pick !== c) { g[s] = pts.C; g[c] = pts[seek]; } return g; }

  /* ---------- a whole game on one phone. ph: take (slips are on the floor), all (everyone has one), guess, end (all open), over ---------- */
  function start(o) {
    const n = o.seats.length, set = fit(o.set, n);
    return { v: 1, set, rounds: o.rounds, pts: points(set, n, o.pts), seats: o.seats.map((s) => ({ n: String(s.n || '').slice(0, 20), cpu: s.cpu === true })), r: 0, ph: 'over', floor: [], has: [], pick: -1, log: [] };
  }
  function deal(g, rnd) { g.r++; g.ph = 'take'; g.floor = mix(roles(g.set, g.seats.length), rnd); g.has = g.seats.map(() => -1); g.pick = -1; return g; }
  /* who takes a slip when: the people first, a different one begins each round, the computer players after them */
  function order(g) { const n = g.seats.length, a = Array.from({ length: n }, (_, i) => i), men = a.filter((i) => !g.seats[i].cpu), k = men.length ? (g.r - 1) % men.length : 0; return men.slice(k).concat(men.slice(0, k), a.filter((i) => g.seats[i].cpu)); }
  const turn = (g) => { if (g.ph !== 'take') return -1; const i = order(g).find((x) => g.has[x] < 0); return i === undefined ? -1 : i; };
  const left = (g) => g.floor.map((_, i) => i).filter((i) => !g.has.includes(i));
  function take(g, slip) { const i = turn(g); if (i < 0 || !left(g).includes(slip)) return false; g.has[i] = slip; if (turn(g) < 0) g.ph = 'all'; return true; }
  const roleOf = (g, seat) => (g.has[seat] >= 0 ? g.floor[g.has[seat]] : ''), seatOf = (g, role) => g.seats.findIndex((_, i) => roleOf(g, i) === role), all = (g) => g.seats.map((_, i) => roleOf(g, i));
  const head = (g) => seatOf(g, SETS[g.set].head), seeker = (g) => seatOf(g, SETS[g.set].seek), thief = (g) => seatOf(g, 'C');
  const hidden = (g) => g.seats.map((_, i) => i).filter((i) => i !== head(g) && i !== seeker(g));
  function call(g) { if (g.ph !== 'all') return false; g.ph = 'guess'; return true; }
  function guess(g, seat) { if (g.ph !== 'guess' || !hidden(g).includes(seat)) return false; g.pick = seat; g.ph = 'end'; g.log.push({ g: gains(all(g), g.pts, SETS[g.set].seek, seat), ok: seat === thief(g) }); return true; }
  const blind = (g, rnd) => { const h = hidden(g); return h[(rnd || chance)(h.length)]; };
  const last = (g) => g.r >= g.rounds, totals = (g) => g.seats.map((_, i) => g.log.reduce((a, x) => a + x.g[i], 0));
  function next(g, rnd) { if (g.ph !== 'end') return false; if (last(g)) g.ph = 'over'; else deal(g, rnd); return true; }
  const best = (t) => t.map((_, i) => i).filter((i) => t[i] === Math.max(...t));
  /* places: equal totals share a place */
  const table = (t) => t.map((v, i) => ({ i, v, p: t.filter((x) => x > v).length + 1 })).sort((a, b) => a.p - b.p || a.i - b.i);

  /* a saved game, or null when anything in it is not possible */
  function clean(x) {
    if (!isObj(x) || x.v !== 1 || !Array.isArray(x.seats) || !int(x.seats.length, MIN, MAX) || !SETS[x.set] || fit(x.set, x.seats.length) !== x.set || !ROUNDS.includes(x.rounds)) return null;
    const n = x.seats.length, want = roles(x.set, n), seats = x.seats.map((s) => (isObj(s) ? { n: String(typeof s.n === 'string' ? s.n : '').slice(0, 20), cpu: s.cpu === true } : null)); if (seats.includes(null) || seats.every((s) => s.cpu)) return null;
    if (!int(x.r, 1, x.rounds) || !['take', 'all', 'guess', 'end', 'over'].includes(x.ph) || !Array.isArray(x.floor) || x.floor.slice().sort().join() !== want.slice().sort().join()) return null;
    if (!Array.isArray(x.has) || x.has.length !== n || !x.has.every((v) => int(v, -1, n - 1)) || x.has.some((v, i) => v >= 0 && x.has.indexOf(v) !== i) || (x.ph !== 'take') !== !x.has.includes(-1)) return null;
    const done = x.ph === 'end' || x.ph === 'over', pts = points(x.set, n, x.pts), sum = want.reduce((a, k) => a + pts[k], 0);
    if (!Array.isArray(x.log) || x.log.length !== (done ? x.r : x.r - 1) || (x.ph === 'over' && x.r !== x.rounds) || !x.log.every((l) => isObj(l) && Array.isArray(l.g) && l.g.length === n && l.g.every((v) => int(v, 0, TOP)) && l.g.reduce((a, b) => a + b, 0) === sum)) return null;
    const g = { v: 1, set: x.set, rounds: x.rounds, pts, seats, r: x.r, ph: x.ph, floor: x.floor.slice(), has: x.has.slice(), pick: -1, log: x.log.map((l) => ({ g: l.g.slice(), ok: l.ok === true })) };
    if (done) { if (!hidden(g).includes(x.pick)) return null; g.pick = x.pick; } return g;
  }
  const api = { MIN, MAX, ROUNDS, TOP, SETS, ALL, PTS, chance, mix, fit, roles, usual, points, gains, start, deal, order, turn, left, take, roleOf, seatOf, all, head, seeker, thief, hidden, call, guess, blind, last, totals, next, best, table, clean };
  root.RajaEngine = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
