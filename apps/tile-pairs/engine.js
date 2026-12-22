/* Tile Pairs: board shapes, the rule for free tiles, puzzles that can always be solved, and a solver for hints.
   A place is [x, y, z] in half tiles (a tile is 2 wide and 2 high). Whole-number maths only: every device makes the same puzzle. */
(function () {
  'use strict';
  const rect = (x, y, cols, rows, z) => { const o = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) o.push([x + c * 2, y + r * 2, z]); return o; };
  const rows = (list, y, z) => list.flatMap((n, i) => n ? rect(7 - n, y + i * 2, n, 1, z) : []);
  const SHAPES = [
    [...rect(3, 0, 4, 4, 0), ...rect(5, 2, 2, 2, 1)],
    [...rect(2, 0, 5, 4, 0), ...rect(4, 2, 3, 2, 1)],
    [...rows([1, 3, 5, 7, 5, 3, 1], 0, 0), ...rows([1, 3, 1], 4, 1)],
    [...rect(4, 0, 3, 6, 0), ...rect(0, 4, 2, 2, 0), ...rect(10, 4, 2, 2, 0), ...rect(5, 3, 2, 3, 1)],
    [...rect(0, 0, 3, 5, 0), ...rect(8, 0, 3, 5, 0), ...rect(6, 2, 1, 1, 0), ...rect(6, 6, 1, 1, 0), ...rect(1, 2, 2, 3, 1), ...rect(9, 2, 2, 3, 1)],
    [...rows([1, 3, 5, 7, 7, 5, 3], 0, 0), ...rows([1, 3, 5, 5, 3], 2, 1), ...rows([2, 2], 6, 2)],
    [...rect(0, 0, 7, 2, 0), ...rect(0, 4, 2, 2, 0), ...rect(10, 4, 2, 2, 0), ...rect(0, 8, 7, 2, 0), ...rect(0, 1, 1, 5, 1), ...rect(12, 1, 1, 5, 1), ...rect(3, 0, 4, 1, 1), ...rect(3, 10, 4, 1, 1)],
    [...rect(0, 0, 7, 6, 0), ...rect(2, 2, 5, 4, 1), ...rect(4, 4, 3, 2, 2)]
  ];
  /* for every place: which places lie on it, and which touch its left and right side */
  function links(P) {
    return P.map(([x, y, z]) => {
      const up = [], l = [], r = [];
      P.forEach(([a, b, c], j) => { if (Math.abs(b - y) >= 2) return; if (c > z && Math.abs(a - x) < 2) up.push(j); if (c === z && a === x - 2) l.push(j); if (c === z && a === x + 2) r.push(j); });
      return { up, l, r };
    });
  }
  /* here[i] is true while the tile on place i is still on the board */
  const isFree = (K, here, i) => here[i] && !K[i].up.some((j) => here[j]) && (!K[i].l.some((j) => here[j]) || !K[i].r.some((j) => here[j]));
  const free = (K, here) => K.map((_, i) => i).filter((i) => isFree(K, here, i));
  const rng = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return (t ^ t >>> 14) >>> 0; };
  const mix = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r() % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* put pairs of pictures on the places in an order in which they can be taken away again */
  function deal(K, here0, pics, r) {
    for (let n = 0; n < 300; n++) {
      const here = here0.slice(), on = Array(K.length).fill(-1), order = mix(pics, r); let ok = true;
      for (const p of order) { const f = free(K, here); if (f.length < 2) { ok = false; break; } const a = f[r() % f.length], rest = f.filter((i) => i !== a), b = rest[r() % rest.length]; on[a] = on[b] = p; here[a] = here[b] = false; }
      if (ok) return on;
    }
    return null;
  }
  function puzzle(shape, seed, kinds) {
    const P = SHAPES[shape], K = links(P), r = rng(seed), n = P.length / 2, set = mix(Array.from({ length: kinds }, (_, i) => i), r).slice(0, Math.min(kinds, Math.ceil(n / 2)));
    return { P, K, on: deal(K, P.map(() => true), Array.from({ length: n }, (_, i) => set[i % set.length]), r) };
  }
  const level = (n, kinds) => puzzle(n <= SHAPES.length ? n - 1 : 2 + n % (SHAPES.length - 2), Math.imul(n, 7919), kinds);
  const daily = (d, kinds) => puzzle(3 + d % (SHAPES.length - 3), Math.imul(d, 104729) + 5, kinds);

  function pairs(K, here, on) { const f = free(K, here), o = []; for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (on[f[i]] === on[f[j]]) o.push([f[i], f[j]]); return o; }
  /* look for a way to the end by playing on many times; the first pair of that way is the hint. null = none found, [] = already clear */
  function solve(K, here0, on, tries) {
    const r = rng(12345);
    for (let n = 0; n < (tries || 400); n++) {
      const here = here0.slice(), way = []; let left = here.filter(Boolean).length;
      while (left) {
        const p = pairs(K, here, on); if (!p.length) break;
        /* when all remaining tiles of one picture are free, taking them never hurts */
        const sure = p.find(([a]) => { const s = on[a]; let all = 0, fr = 0; here.forEach((h, i) => { if (h && on[i] === s) { all++; if (isFree(K, here, i)) fr++; } }); return all === fr && all === 2; });
        const [a, b] = sure || p[r() % p.length]; way.push([a, b]); here[a] = here[b] = false; left -= 2;
      }
      if (!left) return way;
    }
    return null;
  }
  /* full search: true = every tile can still go, false = proven that it cannot, null = too many ways to look at all of them */
  function open(K, here0, on, most) {
    const seen = new Set(); let steps = 0;
    const go = (here) => {
      for (;;) {
        /* a picture whose remaining tiles are all free: taking them all never hurts */
        const p = pairs(K, here, on), all = {}, fr = {}; if (!here.some(Boolean)) return true; if (!p.length) return false;
        here.forEach((h, i) => { if (h) { all[on[i]] = (all[on[i]] || 0) + 1; if (isFree(K, here, i)) fr[on[i]] = (fr[on[i]] || 0) + 1; } });
        const sure = Object.keys(all).find((k) => all[k] === fr[k]);
        if (sure !== undefined) { here = here.map((h, i) => h && on[i] !== +sure); continue; }
        const key = here.map(Number).join(''); if (seen.has(key)) return false; seen.add(key);
        if (++steps > (most || 20000)) return null;
        let unsure = false;
        for (const [a, b] of p) { const n = here.slice(); n[a] = n[b] = false; const r = go(n); if (r) return true; if (r === null) { unsure = true; break; } }
        return unsure ? null : false;
      }
    };
    return go(here0.slice());
  }
  window.TileEngine = { SHAPES, links, free, isFree, deal, level, daily, pairs, solve, open, rng };
})();
