/* Duty Roster: shares the duties. A roster is { n, dow, off: {id: weekday or -1}, grid: {id: [cell]} }; dow = weekday of day 0 (0 = Sunday).
   A cell is a string: '' free, 'W' weekly off, 'L' leave, else the numbers of the duties ('0', '2', '02').
   Each day is solved as a whole (cheapest way to give every open duty to a different person), so nobody is left idle while a duty is open. */
(function () {
  'use strict';
  const isDuty = (c) => c !== '' && c !== 'W' && c !== 'L', has = (c, s) => isDuty(c) && c.includes(String(s)), BIG = 1e6;
  const rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  /* cost[row][col], rows <= cols -> the column of every row, with the smallest total */
  function match(cost) {
    const n = cost.length, m = n ? cost[0].length : 0, u = Array(n + 1).fill(0), v = Array(m + 1).fill(0), p = Array(m + 1).fill(0), way = Array(m + 1).fill(0);
    for (let i = 1; i <= n; i++) {
      p[0] = i; let j0 = 0; const min = Array(m + 1).fill(Infinity), used = Array(m + 1).fill(false);
      do {
        used[j0] = true; const i0 = p[j0]; let d = Infinity, j1 = 0;
        for (let j = 1; j <= m; j++) if (!used[j]) { const c = cost[i0 - 1][j - 1] - u[i0] - v[j]; if (c < min[j]) { min[j] = c; way[j] = j0; } if (min[j] < d) { d = min[j]; j1 = j; } }
        for (let j = 0; j <= m; j++) if (used[j]) { u[p[j]] += d; v[j] -= d; } else min[j] -= d;
        j0 = j1;
      } while (p[j0] !== 0);
      do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
    }
    const out = []; for (let j = 1; j <= m; j++) if (p[j]) out[p[j] - 1] = j - 1; return out;
  }
  /* the last duty of one day and the first duty of the next day do not go together */
  const clash = (R, id, d, s, o) => { const S = o.need.length, g = R.grid[id]; return o.rest && S > 1 && ((s === 0 && d > 0 && has(g[d - 1], S - 1)) || (s === S - 1 && d + 1 < R.n && has(g[d + 1], 0))); };
  const count = (R, id, S) => { const r = { all: 0, sun: 0, by: Array(S).fill(0), days: 0 }; R.grid[id].forEach((c, d) => { if (c !== 'W' && c !== 'L') r.days++; if (isDuty(c)) { r.all += c.length; if ((R.dow + d) % 7 === 0) r.sun++; [...c].forEach((s) => { r.by[+s]++; }); } }); return r; };
  const gaps = (R, ids, need, a = 0, b = R.n) => { const out = []; for (let d = a; d < b; d++) need.forEach((k, s) => { const got = ids.filter((id) => has(R.grid[id][d], s)).length; if (got < k) out.push({ d, s, n: k - got }); }); return out; };
  function fillDay(R, ids, d, o, rnd) {
    const S = o.need.length, open = []; gaps(R, ids, o.need, d, d + 1).forEach((g) => { for (let i = 0; i < g.n; i++) open.push(g.s); }); if (!open.length) return;
    const C = {}, sunday = (R.dow + d) % 7 === 0, wk = d - d % 7; ids.forEach((id) => { C[id] = count(R, id, S); });
    /* a person who is away is not made to catch up later: duties are compared with the days the person can work */
    const cost = (id, s) => {
      const c = C[id], f = R.n / Math.max(1, c.days); let x = 100 * c.all * f + 14 * c.by[s] * f + (sunday ? 40 * c.sun : 0) + rnd() * 6;
      if (o.week) { const b = R.grid[id].slice(wk, d).find(isDuty); if (b !== undefined) x += has(b, s) ? 0 : 260; else x += 60 * c.by[s] * f; }
      return x;
    };
    if (o.multi) return open.forEach((s) => { const w = ids.filter((id) => { const c = R.grid[id][d]; return c !== 'W' && c !== 'L' && !has(c, s) && !clash(R, id, d, s, o); }).map((id) => [cost(id, s) + 1000 * R.grid[id][d].length, id]).sort((a, b) => a[0] - b[0])[0]; if (w) { const id = w[1]; R.grid[id][d] = [...R.grid[id][d] + s].sort().join(''); C[id] = count(R, id, S); } });
    const free = ids.filter((id) => R.grid[id][d] === ''), M = open.map((s) => [...free.map((id) => (clash(R, id, d, s, o) ? 2 * BIG : cost(id, s))), ...open.map(() => BIG)]);
    match(M).forEach((j, i) => { if (j < free.length && M[i][j] < BIG) R.grid[free[j]][d] = String(open[i]); });
  }
  /* weekly offs that were left to us go to the weekdays with the fewest people away */
  function offs(people, first) {
    const at = Array(7).fill(0), off = {}; people.forEach((p) => { if (p.off >= 0) { off[p.id] = p.off; at[p.off]++; } else if (p.off === -1) off[p.id] = -1; });
    people.forEach((p) => { if (off[p.id] !== undefined) return; let b = first % 7; for (let k = 0; k < 7; k++) { const w = (first + k) % 7; if (at[w] < at[b]) b = w; } off[p.id] = b; at[b]++; }); return off;
  }
  const spread = (a) => (a.length ? Math.max(...a) - Math.min(...a) : 0);
  function rate(R, ids, need) { const c = ids.map((id) => count(R, id, need.length)), w = c.filter((x) => x.days); return gaps(R, ids, need).reduce((a, g) => a + g.n, 0) * 1e4 + spread(w.map((x) => x.all * R.n / x.days)) * 100 + spread(w.map((x) => x.sun)) * 20 + need.reduce((a, _, s) => a + spread(w.map((x) => x.by[s])), 0) * 6; }
  /* o = { need: [people per duty], rest, multi, week }; leave = {id: [day numbers]} */
  function make(people, o, n, dow, leave = {}, seed = 1) {
    const ids = people.map((p) => p.id); let best = null, score = Infinity;
    for (let k = 0; k < 14; k++) {
      const rnd = rng(seed * 101 + k), R = { n, dow, off: offs(people, seed + k), grid: {} };
      ids.forEach((id) => { R.grid[id] = Array.from({ length: n }, (_, d) => ((leave[id] || []).includes(d) ? 'L' : (dow + d) % 7 === R.off[id] ? 'W' : '')); });
      for (let d = 0; d < n; d++) fillDay(R, ids, d, o, rnd);
      const r = rate(R, ids, o.need); if (r < score) { score = r; best = R; }
    }
    return best;
  }
  /* keeps what is there and only looks for people for the open duties */
  function fill(R, people, o, seed = 1) { const ids = people.map((p) => p.id), rnd = rng(seed); for (let d = 0; d < R.n; d++) fillDay(R, ids, d, o, rnd); return R; }
  function extend(R, people, o, more, seed = 1) {
    people.forEach((p) => { for (let d = R.n; d < R.n + more; d++) R.grid[p.id].push((R.dow + d) % 7 === R.off[p.id] ? 'W' : ''); }); const from = R.n; R.n += more; const rnd = rng(seed), ids = people.map((p) => p.id);
    for (let d = from; d < R.n; d++) fillDay(R, ids, d, o, rnd); return R;
  }
  const clashes = (R, ids, o) => { const out = [], S = o.need.length; if (o.rest && S > 1) ids.forEach((id) => { for (let d = 1; d < R.n; d++) if (has(R.grid[id][d], 0) && has(R.grid[id][d - 1], S - 1)) out.push({ id, d }); }); return out; };
  window.RosterEngine = { isDuty, has, count, gaps, clashes, make, fill, extend, match };
})();
