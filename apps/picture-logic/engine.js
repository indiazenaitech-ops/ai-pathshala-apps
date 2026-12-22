/* Picture Logic: rules, line solver and pattern maker. A picture is a list of rows; a row is a list of 0 / 1.
   No page code here, so the logic can be tested on its own. Whole-number maths only: every device makes the same pattern. */
(function () {
  'use strict';
  const FILL = 1, EMPTY = 2;                       /* what a player's cell can hold; 0 = not known yet */
  const runs = (line) => { const r = []; let n = 0; for (const c of line.concat(0)) { if (c === FILL) n++; else if (n) { r.push(n); n = 0; } } return r.length ? r : [0]; };
  const col = (g, x) => g.map((r) => r[x]), clues = (p) => ({ rows: p.map(runs), cols: p[0].map((_, x) => runs(col(p, x))) });

  /* every way to put these runs in a line of n cells, as bit masks */
  const memo = {};
  function ways(n, r) {
    const k = n + ':' + r; if (memo[k]) return memo[k]; const out = [];
    (function put(i, from, mask) {
      if (i === r.length || r[0] === 0) { out.push(mask); return; }
      let rest = r.length - i - 1; for (let j = i; j < r.length; j++) rest += r[j];
      for (let at = from; at + rest <= n; at++) put(i + 1, at + r[i] + 1, mask | ((1 << r[i]) - 1) << at);
    })(0, 0, 0);
    return (memo[k] = out);
  }
  /* cells of a line that can only be one thing; null when the line cannot be finished any more */
  function forced(line, r) {
    const n = line.length; let on = 0, off = 0, all = (1 << n) - 1, any = 0, seen = false;
    line.forEach((c, i) => { if (c === FILL) on |= 1 << i; else if (c === EMPTY) off |= 1 << i; });
    for (const m of ways(n, r)) if ((m & on) === on && !(m & off)) { seen = true; all &= m; any |= m; }
    return seen ? line.map((c, i) => all >> i & 1 ? FILL : any >> i & 1 ? 0 : EMPTY) : null;
  }
  /* one step of logic: the first line that tells something new -> { row | col, cells: [[y, x, value]] } */
  function step(g, cl) {
    const h = g.length, w = g[0].length;
    for (let i = 0; i < h + w; i++) {
      const isRow = i < h, k = isRow ? i : i - h, line = isRow ? g[k] : col(g, k), f = forced(line, isRow ? cl.rows[k] : cl.cols[k]);
      if (!f) return null;
      const cells = f.map((v, j) => v && !line[j] ? (isRow ? [k, j, v] : [j, k, v]) : null).filter(Boolean);
      if (cells.length) return { row: isRow ? k : -1, col: isRow ? -1 : k, cells };
    }
    return null;
  }
  /* solve with line logic alone. "rounds" says how much looking back and forth it takes; ok = no guessing needed, so only one answer */
  function solve(cl) {
    const h = cl.rows.length, w = cl.cols.length, g = Array.from({ length: h }, () => Array(w).fill(0)); let rounds = 0, more = true;
    while (more) {
      more = false; rounds++;
      for (let i = 0; i < h + w; i++) {
        const isRow = i < h, k = isRow ? i : i - h, line = isRow ? g[k] : col(g, k), f = forced(line, isRow ? cl.rows[k] : cl.cols[k]);
        if (!f) return { ok: false, g, rounds };
        f.forEach((v, j) => { if (v && !line[j]) { more = true; if (isRow) g[k][j] = v; else g[j][k] = v; } });
      }
    }
    return { ok: g.every((r) => r.every(Boolean)), g, rounds };
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const won = (g, cl) => same(clues(g.map((r) => r.map((c) => c === FILL ? 1 : 0))), cl);

  const rng = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return (t ^ t >>> 14) >>> 0; };
  /* a rangoli: one quarter is drawn by chance and mirrored to the other three. Only patterns that need no guessing are kept. */
  function pattern(seed) {
    const r = rng(Math.imul(seed + 1, 2654435761 | 0));
    for (let n = 0; n < 4000; n++) {
      const q = Array.from({ length: 5 }, () => Array(5).fill(0)), dense = 45 + r() % 20;
      for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { let p = dense; if (x && q[y][x - 1]) p += 14; else if (x) p -= 14; q[y][x] = r() % 100 < p ? 1 : 0; }
      if (r() % 2) for (let y = 0; y < 5; y++) for (let x = 0; x < y; x++) q[y][x] = q[x][y];
      const p = Array.from({ length: 10 }, (_, y) => Array.from({ length: 10 }, (_, x) => q[y < 5 ? y : 9 - y][x < 5 ? x : 9 - x])), sum = p.reduce((a, l) => a + l.reduce((b, c) => b + c, 0), 0);
      if (sum < 40 || sum > 72 || p.some((l) => !l.includes(1))) continue;
      const s = solve(clues(p)); if (s.ok && s.rounds >= 3) return p;
    }
    return null;
  }
  window.PictureEngine = { FILL, EMPTY, runs, clues, forced, step, solve, won, pattern, col };
})();
