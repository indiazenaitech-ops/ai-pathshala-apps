/* Bee Garden: rules, solver and board maker. Cells are numbered row by row from 0. A board: { w, h, bee: [0/1], num: [bees around], start }.
   No page code here, so the logic can be tested on its own. Whole-number maths only: every device makes the same garden. */
(function () {
  'use strict';
  const near = {};
  /* the up to eight cells around each cell */
  function around(w, h) {
    const k = w + 'x' + h; if (near[k]) return near[k]; const out = [];
    for (let i = 0; i < w * h; i++) { const x = i % w, y = (i - x) / w, a = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if ((dx || dy) && X >= 0 && X < w && Y >= 0 && Y < h) a.push(Y * w + X); } out.push(a); }
    return (near[k] = out);
  }
  /* open a cell; a cell with no bee around opens its neighbours too. "skip" = cells the player has marked */
  function spread(b, open, i, skip) {
    const N = around(b.w, b.h), todo = [i], fresh = [];
    while (todo.length) { const c = todo.pop(); if (open.has(c) || b.bee[c] || (skip && skip.has(c))) continue; open.add(c); fresh.push(c); if (!b.num[c]) todo.push(...N[c]); }
    return fresh;
  }

  /* everything that follows from the open numbers (and the bees already seen), step by step, easiest reason first:
     { safe: true/false, cells, why: [number cells], kind: 'one' | 'two' | 'all' }. "stop" ends the search at the first step it accepts */
  function deduce(b, open, seen, stop) {
    const N = around(b.w, b.h), total = b.bee.reduce((s, v) => s + v, 0), bees = new Set(seen || []), safe = new Set(), steps = [];
    const known = (c) => open.has(c) || bees.has(c) || safe.has(c);
    const add = (ok, cells, why, kind) => { const s = { safe: ok, cells, why, kind }; cells.forEach((c) => (ok ? safe : bees).add(c)); steps.push(s); return !!stop && stop(s); };
    for (;;) {
      const G = []; let found = false;
      for (const i of open) { const c = N[i].filter((x) => !known(x)); if (c.length) G.push({ i, c, n: b.num[i] - N[i].filter((x) => bees.has(x)).length }); }
      for (const g of G) if (g.n === 0 || g.n === g.c.length) { found = true; if (add(g.n === 0, g.c, [g.i], 'one')) return steps; break; }
      if (found) continue;
      for (let p = 0; p < G.length && !found; p++) for (let q = 0; q < G.length && !found; q++) {
        const A = G[p], B = G[q]; if (p === q || !A.c.some((x) => B.c.includes(x))) continue;
        const onlyB = B.c.filter((x) => !A.c.includes(x)), onlyA = A.c.filter((x) => !B.c.includes(x));
        if (B.n - A.n === onlyB.length && (onlyB.length || onlyA.length)) {
          found = true; if (onlyA.length && add(true, onlyA, [A.i, B.i], 'two')) return steps; if (onlyB.length && add(false, onlyB, [A.i, B.i], 'two')) return steps;
        }
      }
      if (found) continue;
      const rest = b.bee.map((_, i) => i).filter((i) => !known(i)), left = total - bees.size;
      if (rest.length && (left === 0 || left === rest.length)) { if (add(left === 0, rest, [], 'all')) return steps; continue; }
      return steps;
    }
  }
  /* can the whole garden be opened from the start without a guess? "hard" counts the steps that need two numbers */
  function solve(b) {
    const open = new Set(); let hard = 0; spread(b, open, b.start); const goal = b.w * b.h - b.bee.reduce((s, v) => s + v, 0);
    while (open.size < goal) { const s = deduce(b, open), ok = s.filter((x) => x.safe); if (!ok.length) return { ok: false, hard }; hard += s.filter((x) => x.kind !== 'one').length; ok.forEach((x) => x.cells.forEach((c) => spread(b, open, c))); }
    return { ok: true, hard };
  }

  function rng(seed) { let s = (Math.imul(seed, 2654435761) ^ 0x5bd1e995) >>> 0; return (n) => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = (x + Math.imul(x ^ x >>> 7, 61 | x)) ^ x; return ((x ^ x >>> 14) >>> 0) % n; }; }
  const plan = (n) => n <= 2 ? [6, 6, 4, 0] : n <= 5 ? [6, 8, 7, 0] : n <= 10 ? [7, 9, 10, 0] : n <= 18 ? [8, 10, 14, 1] : n <= 30 ? [8, 11, 16, 1] : n <= 50 ? [8, 12, 19, 2] : [8, 13, 22, 2];
  const DAILY = [8, 11, 16, 1];
  function make(seed, shape) {
    const [w, h, bees, hard] = shape, r = rng(seed), N = around(w, h); let best = null;
    for (let tries = 0; tries < 6000; tries++) {
      const start = (1 + r(h - 2)) * w + 1 + r(w - 2), free = new Set([start, ...N[start]]), bee = Array(w * h).fill(0);
      for (let k = 0; k < bees;) { const c = r(w * h); if (!bee[c] && !free.has(c)) { bee[c] = 1; k++; } }
      const b = { w, h, bee, start, num: bee.map((_, i) => N[i].reduce((s, c) => s + bee[c], 0)) }, s = solve(b);
      if (!s.ok) continue; b.hard = s.hard; if (s.hard >= hard) return b; best = best || b; if (tries > 3000) break;
    }
    return best;
  }
  window.BeeEngine = { around, spread, deduce, solve, make, level: (n) => make(n, plan(n)), daily: (d) => make(500000 + d, DAILY) };
})();
