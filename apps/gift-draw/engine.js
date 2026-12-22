/* Secret Santa Gift Draw: the draw. Everyone gives to one person and gets from one, nobody gets themselves,
   and two people who are kept apart never draw each other. No page code here. */
(function (root) {
  'use strict';
  const fair = (n) => { const a = new Uint32Array(1), top = Math.floor(4294967296 / n) * n; do crypto.getRandomValues(a); while (a[0] >= top); return a[0] % n; };
  const shuffle = (list, rnd) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* the names typed: one a line (or with commas), spaces tidied; returns { names } or { error, name } */
  function names(text, max) {
    const list = String(text || '').split(/[\n,;،]+/).map((s) => s.replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean), seen = new Set();
    for (const n of list) { const k = n.toLocaleLowerCase(); if (seen.has(k)) return { error: 'same', name: n }; seen.add(k); }
    return list.length < 3 ? { error: 'few' } : { names: list.slice(0, max || 100) };
  }
  /* n people, apart = [[a, b], …] by number; returns to[i] = whom i gives to, or null when it cannot be done */
  function draw(n, apart, rnd) {
    rnd = rnd || fair; if (n < 2) return null; const no = Array.from({ length: n }, (_, i) => new Set([i])); (apart || []).forEach(([a, b]) => { if (no[a] && no[b]) { no[a].add(b); no[b].add(a); } }); const all = [...Array(n).keys()];
    /* simply shuffle until it fits: every possible draw is equally likely */
    for (let k = 0; k < 3000; k++) { const to = shuffle(all, rnd); if (to.every((x, i) => !no[i].has(x))) return to; }
    /* many pairs apart: find one that fits, if there is one */
    const by = Array(n).fill(-1), place = (i, tried) => { for (const x of shuffle(all, rnd)) { if (no[i].has(x) || tried.has(x)) continue; tried.add(x); if (by[x] < 0 || place(by[x], tried)) { by[x] = i; return true; } } return false; };
    for (const i of shuffle(all, rnd)) if (!place(i, new Set())) return null; const to = Array(n); by.forEach((i, x) => { to[i] = x; }); return to;
  }
  root.GIFT = { names, draw };
})(typeof window === 'undefined' ? globalThis : window);
