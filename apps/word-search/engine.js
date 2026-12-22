/* Word Search: splits words into letters, picks the words of a level and lays them in the grid.
   No page code here, so the logic can be tested on its own. Whole-number maths only: every device makes the same grid. */
(function () {
  'use strict';
  const W = window.WORDS, CODES = W.codes;
  /* one square holds one written letter: a consonant keeps its matras and joins the next one after a virama.
     The Tamil pulli does not join: க் is a letter of its own */
  const JOIN = /[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0C4D\u0CCD\u0D4D]$/, MARK = /[\p{M}\u200C\u200D]/u;
  const letters = (word) => { const out = []; for (const c of String(word).normalize('NFC').toUpperCase()) { if (out.length && (MARK.test(c) || JOIN.test(out[out.length - 1]))) out[out.length - 1] += c; else out.push(c); } return out; };
  const THEMES = W.themes.map((t) => ({ icon: t[0], name: t[1].split('|'), words: t[2].map((w) => w.split('|')) }));
  const text = (theme, i, lang) => THEMES[theme].words[i][CODES.indexOf(lang)], title = (theme, lang) => THEMES[theme].name[CODES.indexOf(lang)];

  /* the words of each theme that fit a grid in this language: one word, 2 letters or more */
  const memo = {};
  function usable(lang, max) {
    const k = lang + max; if (memo[k]) return memo[k];
    return (memo[k] = THEMES.map((t, n) => ({ n, list: t.words.map((_, i) => i).filter((i) => { const w = text(n, i, lang), l = letters(w).length; return !/[\s\-]/.test(w) && l >= 2 && l <= max; }) })).filter((t) => t.list.length >= 4));
  }
  function rng(seed) { let s = (Math.imul(seed, 2654435761) ^ 0x3c6ef372) >>> 0; return (n) => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = (x + Math.imul(x ^ x >>> 7, 61 | x)) ^ x; return ((x ^ x >>> 14) >>> 0) % n; }; }
  const mix = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const FLAT = [[1, 0], [0, 1]], SLANT = [[1, 1], [1, -1]], BACK = [[-1, 0], [0, -1], [-1, -1], [-1, 1]];
  /* [size, words, themes, directions] */
  const plan = (n) => n <= 4 ? [6, 5, 1, FLAT] : n <= 12 ? [7, 6, 1, FLAT] : n <= 25 ? [8, 7, 2, FLAT.concat(SLANT)] : n <= 45 ? [9, 9, 2, FLAT.concat(SLANT)] : [9, 9, 3, FLAT.concat(SLANT, BACK)];

  function make(lang, seed, shape, first) {
    /* Malayalam letters are the widest: at most 7 squares side by side, so that they stay readable on a phone */
    const [full, most, mixed, dirs] = shape, size = lang === 'ml' ? Math.min(7, full) : full, many = Math.min(most, size), r = rng(seed), T = usable(lang, size), start = first === undefined ? r(T.length) : first % T.length, themes = [T[start]];
    while (themes.length < mixed) { const t = T[r(T.length)]; if (!themes.includes(t)) themes.push(t); }
    const seen = new Set(), pool = themes.map((t) => mix(t.list, r)), pick = [];
    for (let k = 0; pick.length < many && pool.some((p) => p.length); k++) { const p = k % pool.length, i = pool[p].pop(); if (i === undefined) continue; const w = letters(text(themes[p].n, i, lang)), id = w.join(''); if (!seen.has(id)) { seen.add(id); pick.push({ theme: themes[p].n, i, w }); } }
    pick.sort((a, b) => b.w.length - a.w.length);
    const extra = T.flatMap((t) => t.list.flatMap((i) => letters(text(t.n, i, lang))));
    for (let round = 0; ; round++) {
      const g = Array(size * size).fill(''), at = [];
      for (const p of pick) {
        let ok = null;
        for (let k = 0; k < 160 && !ok; k++) {
          const [dx, dy] = dirs[r(dirs.length)], x = r(size), y = r(size), L = p.w.length - 1, ex = x + dx * L, ey = y + dy * L;
          if (ex < 0 || ex >= size || ey < 0 || ey >= size) continue;
          const c = p.w.map((_, j) => (y + dy * j) * size + x + dx * j); if (c.every((q, j) => !g[q] || g[q] === p.w[j]) && c.some((q) => !g[q])) ok = c;
        }
        if (!ok) break; ok.forEach((q, j) => { g[q] = p.w[j]; }); at.push(ok);
      }
      if (at.length < pick.length && round < 80) continue;
      const cells = g.map((c) => c || extra[r(extra.length)]);
      return { size, cells, themes: themes.map((t) => t.n), words: at.map((cells, j) => ({ theme: pick[j].theme, i: pick[j].i, cells })) };
    }
  }
  /* the squares on the straight line from a to b; the nearest straight line when b is a little off */
  function line(size, a, b) {
    const x = a % size, y = (a - x) / size, X = b % size, Y = (b - X) / size, dx = X - x, dy = Y - y, ax = Math.abs(dx), ay = Math.abs(dy);
    let sx = Math.sign(dx), sy = Math.sign(dy); if (ax > ay * 2) sy = 0; else if (ay > ax * 2) sx = 0;
    const out = [a]; for (let k = 1, n = Math.max(sx ? ax : 0, sy ? ay : 0); k <= n; k++) { const p = x + sx * k, q = y + sy * k; if (p < 0 || p >= size || q < 0 || q >= size) break; out.push(q * size + p); } return out;
  }
  window.SearchEngine = { letters, usable, make, line, text, title, icon: (n) => THEMES[n].icon, level: (lang, n) => make(lang, n, plan(n), n - 1), daily: (lang, d) => make(lang, 700000 + d, [8, 8, 2, FLAT.concat(SLANT)]) };
})();
