/* Bangle Sort: rules, level maker and solver. A state is a list of stands, each a list of colour numbers from bottom to top.
   Levels are made from a seed with whole-number maths only, so level 12 is the same on every phone, and the solver has
   finished every level before it is shown. */
(function () {
  'use strict';
  const CAP = 4;
  function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return (t ^ t >>> 14) >>> 0; }; }
  const top = (s) => s[s.length - 1];
  const run = (s) => { let n = 0; for (let i = s.length - 1; i >= 0 && s[i] === top(s); i--) n++; return n; };
  const full = (s) => s.length === CAP && run(s) === CAP;
  const won = (st) => st.every((s) => !s.length || full(s));
  /* how many bangles would move from a to b (0 = not allowed) */
  function can(st, a, b) { const A = st[a], B = st[b]; if (a === b || !A.length || B.length === CAP || B.length && top(B) !== top(A)) return 0; return Math.min(run(A), CAP - B.length); }
  function move(st, a, b) { const n = can(st, a, b), out = st.map((s) => s.slice()); for (let i = 0; i < n; i++) out[b].push(out[a].pop()); return out; }
  /* moves worth trying: never break a finished stand, never carry a one-colour stand to an empty one, use only the first empty stand */
  function options(st) {
    const out = [], empty = st.findIndex((s) => !s.length);
    st.forEach((A, a) => {
      if (!A.length || full(A)) return;
      st.forEach((B, b) => { if (!can(st, a, b)) return; if (!B.length) { if (b === empty && run(A) !== A.length) out.push([a, b, 0]); } else out.push([a, b, run(A) === A.length ? 3 : can(st, a, b) === run(A) ? 2 : 1]); });
    });
    return out.sort((x, y) => y[2] - x[2]);
  }
  /* list of [from, to] that finishes the level; null = no way; undefined = gave up */
  function solve(st, budget) {
    const seen = new Set(), path = []; let left = budget || 60000, gave = false;
    const key = (s) => s.map((x) => x.join('')).sort().join('|');
    (function go(s) {
      if (won(s)) return true;
      if (--left < 0) { gave = true; return false; }
      const k = key(s); if (seen.has(k)) return false; seen.add(k);
      for (const [a, b] of options(s)) { path.push([a, b]); if (go(move(s, a, b))) return true; path.pop(); if (gave) return false; }
      return false;
    })(st) || path.splice(0);
    return path.length || won(st) ? path : gave ? undefined : null;
  }
  const colours = (n) => n < 2 ? 3 : n < 5 ? 4 : n < 10 ? 5 : n < 18 ? 6 : n < 30 ? 7 : n < 50 ? 8 : 9;
  function level(n) {
    const c = colours(n);
    for (let tryNo = 0; tryNo < 50; tryNo++) {
      const R = rng(n * 7919 + tryNo * 104729 + 5), bag = []; for (let k = 0; k < c; k++) for (let i = 0; i < CAP; i++) bag.push(k);
      for (let i = bag.length - 1; i > 0; i--) { const j = R() % (i + 1), t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
      const st = []; for (let k = 0; k < c; k++) st.push(bag.slice(k * CAP, k * CAP + CAP)); st.push([], []);
      if (st.some(full)) continue;
      const p = solve(st); if (p && p.length) return st;
    }
    return null;
  }
  window.BangleEngine = { CAP, can, move, won, full, run, solve, level };
})();
