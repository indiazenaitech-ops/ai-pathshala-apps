/* Kirana Shelves: rules, levels and a solver, without the page.
   A board is a list of shelves. A shelf is a list of rows, back to front (the last one is in front). A row is 3 places: 0 = empty, else the kind of goods.
   One move takes one thing from the front of a shelf to an empty front place of another shelf. Three alike on one shelf are sold;
   when the front row is empty the row behind comes forward. The board is solved when nothing is left. */
(function () {
  'use strict';
  const front = (s) => s[s.length - 1], copy = (b) => b.map((s) => s.map((r) => r.slice())), left = (b) => b.reduce((n, s) => n + s.reduce((m, r) => m + r.filter(Boolean).length, 0), 0), won = (b) => !left(b), three = (r) => r[0] && r[0] === r[1] && r[1] === r[2];
  /* sells three alike and brings the next row forward; says how many rows were sold */
  function settle(s) { let n = 0; for (;;) { const f = front(s); if (three(f)) { f.fill(0); n++; } if (f.every((x) => !x) && s.length > 1) s.pop(); else if (!three(f)) return n; } }
  const can = (b, m) => !!(b[m.a] && b[m.b] && m.a !== m.b && front(b[m.a])[m.i] && front(b[m.b])[m.j] === 0);
  /* changes the board b; returns how many threes were sold, or -1 when the move is not allowed */
  function move(b, m) { if (!can(b, m)) return -1; const f = front(b[m.a]), g = front(b[m.b]); g[m.j] = f[m.i]; f[m.i] = 0; const n = settle(b[m.b]); settle(b[m.a]); return n; }
  /* every move that makes a difference (which of the empty places is used does not matter) */
  function moves(b) {
    const out = [], to = []; let blank = false;
    b.forEach((s, k) => { const f = front(s), j = f.indexOf(0); if (j < 0) return; if (f.every((x) => !x)) { if (blank) return; blank = true; } to.push([k, j]); });
    b.forEach((s, a) => { const f = front(s), seen = new Set(), alone = s.length === 1 && f.filter(Boolean).length === 1; f.forEach((x, i) => { if (!x || seen.has(x)) return; seen.add(x); to.forEach(([k, j]) => { if (k !== a && !(alone && front(b[k]).every((y) => !y))) out.push({ a, i, b: k, j }); }); }); });
    return out;
  }
  const key = (b) => b.map((s) => s.map((r, i) => (i === s.length - 1 ? r.slice().sort((x, y) => x - y) : r.slice().sort((x, y) => x - y)).join('.')).join('/')).sort().join('|');
  /* smaller = nearer to the end */
  function score(b) {
    let v = 0, free = 0; const at = new Map();
    b.forEach((s) => { v += 4 * (s.length - 1); const f = front(s); free += f.filter((x) => !x).length; f.forEach((x) => { if (x) at.set(x, (at.get(x) || 0) + 1); }); if ((f[0] && (f[0] === f[1] || f[0] === f[2])) || (f[1] && f[1] === f[2])) v -= 3; });
    at.forEach((n) => { if (n >= 3) v -= 2; });
    return v + 5 * left(b) + (free < 2 ? 12 : free < 3 ? 4 : 0);
  }
  /* looks for a way to the end, the most hopeful boards first. A list of moves, false = there is no way, null = gave up */
  function solve(b, limit) {
    if (won(b)) return []; const seen = new Set([key(b)]), rows = new Map(), put = (n) => { const v = n.v; if (!rows.has(v)) rows.set(v, []); rows.get(v).push(n); }; put({ b, v: Math.round(score(b)), d: 0, up: null, m: null });
    for (let k = 0; k < (limit || 6000) && rows.size; k++) {
      const v = Math.min(...rows.keys()), l = rows.get(v), n = l.pop(); if (!l.length) rows.delete(v);
      for (const m of moves(n.b)) {
        const c = copy(n.b); move(c, m); const q = { b: c, m, up: n, d: n.d + 1, v: 0 };
        if (won(c)) { const out = []; for (let x = q; x.m; x = x.up) out.push(x.m); return out.reverse(); }
        const h = key(c); if (seen.has(h)) continue; seen.add(h); q.v = Math.round(score(c) + q.d * .5); put(q);
      }
    }
    return rows.size ? null : false;
  }

  /* ---------- levels ---------- */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  const mix = (l, r) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  /* shelves, kinds of goods, threes, empty places in front */
  function size(n) { if (n === 1) return [3, 2, 2, 3]; if (n === 2) return [3, 3, 3, 3]; if (n === 3) return [4, 4, 5, 4]; const s = Math.min(9, 5 + Math.floor((n - 4) / 7)), hard = n % 5 === 0 ? 1 : 0; return [s, Math.min(16, s + 1 + Math.floor(n / 8)), Math.round(s * Math.min(2.1, 1.6 + n * .015)) + hard, Math.max(2, (n < 8 ? 4 : n < 20 ? 3 : 2))]; }
  function lay([S, K, T, F], r) {
    const kinds = mix(Array.from({ length: 24 }, (_, i) => i + 1), r).slice(0, K), bag = []; for (let i = 0; i < T; i++) { const x = kinds[i % K]; bag.push(x, x, x); } mix(bag, r);
    const inFront = Math.min(bag.length, 3 * S - F), b = Array.from({ length: S }, () => [[0, 0, 0]]), spots = mix(Array.from({ length: 3 * S }, (_, i) => i), r).slice(0, inFront); spots.forEach((p) => { b[Math.floor(p / 3)][0][p % 3] = bag.pop(); });
    let turn = mix(b.map((_, i) => i), r), k = 0; while (bag.length) { const row = [0, 0, 0], n = Math.min(bag.length, r() < .35 ? 2 : 3); mix([0, 1, 2], r).slice(0, n).forEach((p) => { row[p] = bag.pop(); }); b[turn[k % S]].unshift(row); if (++k % S === 0) turn = mix(turn, r); }
    return b.some((s) => s.some(three) || front(s).every((x) => !x)) ? null : b;
  }
  /* the same number always gives the same board, on every device. boards.js names the deal for each level and day; beyond its end we deal until the solver has finished one */
  const LV = 700, DY = 500000, deal = (z, seed, k) => lay(z, rng(seed * 2000 + k)), daySize = (d) => 13 + (d % 7) * 4;
  function board(z, seed, list, i) { const k = list ? parseInt(list.substr(2 * i, 2), 36) : NaN, b = k >= 0 ? deal(z, seed, k) : null; if (b) return b; for (let q = 0; q < 900; q++) { const c = deal(z, seed, q); if (c && solve(c, 700)) return c; } return null; }
  const listOf = (k) => (window.SHELF_BOARDS || {})[k] || '', level = (n) => board(size(n), LV + n, listOf('L'), n - 1), daily = (day) => { const d = ((day % 366) + 366) % 366; return board(size(daySize(d)), DY + d, listOf('D'), d); };
  window.ShelfEngine = { front, copy, left, won, can, move, moves, solve, level, daily, deal, daySize, LV, DY, size, settle, three };
})();
