/* Four Baskets: puzzle maker and rules. A word is a number: basket * 6 + place in the basket, the same in every language,
   so a puzzle can change language in the middle of a game. Whole-number maths only: the same puzzle on every device. */
(function () {
  'use strict';
  const PER = 6, CHANCES = 4;
  function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return (t ^ t >>> 14) >>> 0; }; }
  function shuffle(list, R) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R() % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const COUNT = window.BASKETS.en.length, ROUND = COUNT / 4, basket = (w) => Math.floor(w / PER);
  /* number n of a series: every ROUND puzzles use each basket exactly once */
  function make(n, salt) {
    const round = Math.floor(n / ROUND), at = (n % ROUND) * 4, all = [...Array(COUNT).keys()];
    const g = shuffle(all, rng(round * 7919 + salt)).slice(at, at + 4), R = rng(n * 104729 + salt + 1);
    const words = g.map((b) => shuffle([0, 1, 2, 3, 4, 5], R).slice(0, 4).map((k) => b * PER + k));
    return { g, words: shuffle([].concat(...words), R) };
  }
  const level = (n) => make(n - 1, 11), daily = (day) => make(day, 500009);
  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  /* how a choice of four words fits: 4 = a full basket, 3 = one away */
  const fit = (four) => Math.max(...four.map((w) => four.filter((x) => basket(x) === basket(w)).length));
  function status(p, tries) {
    const found = tries.filter((x) => fit(x) === 4).map((x) => basket(x[0])), wrong = tries.length - found.length;
    return { found, wrong, left: CHANCES - wrong, won: found.length === 4, over: found.length === 4 || wrong >= CHANCES };
  }
  /* is a saved list of tries possible in this puzzle? */
  function valid(p, tries) {
    if (!Array.isArray(tries) || tries.length > CHANCES + 4) return false;
    const ok = tries.every((x, i) => Array.isArray(x) && x.length === 4 && new Set(x).size === 4 && x.every((w) => p.words.includes(w)) && !tries.slice(0, i).some((y) => same(x, y)));
    return ok && status(p, tries).wrong <= CHANCES;
  }
  window.BasketEngine = { PER, CHANCES, basket, level, daily, same, fit, status, valid };
})();
