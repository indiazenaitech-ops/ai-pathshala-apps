/* Solitaire (Klondike): the rules, a solver and the deals, without the page.
   A card is 0..51: value = card % 13 (0 ace .. 12 king), suit = card / 13 (0 spades, 1 hearts, 2 clubs, 3 diamonds; odd = red).
   A game is { s: stock, w: waste, f: [cards up on each suit's home pile], t: 7 piles of { d: face down, u: face up }, n: cards drawn at a time }. */
(function () {
  'use strict';
  const val = (c) => c % 13, suit = (c) => Math.floor(c / 13), red = (c) => suit(c) & 1, last = (a) => a[a.length - 1];
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  function deal(seed, n) {
    const r = rng(seed), c = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
    const t = []; for (let p = 0; p < 7; p++) { const d = c.splice(0, p); t.push({ d, u: c.splice(0, 1) }); }
    return { s: c, w: [], f: [0, 0, 0, 0], t, n: n === 3 ? 3 : 1 };
  }
  const copy = (g) => ({ s: g.s.slice(), w: g.w.slice(), f: g.f.slice(), t: g.t.map((p) => ({ d: p.d.slice(), u: p.u.slice() })), n: g.n });
  const fits = (c, p) => p.u.length ? val(c) === val(last(p.u)) - 1 && red(c) !== red(last(p.u)) : !p.d.length && val(c) === 12, up = (c, g) => g.f[suit(c)] === val(c), won = (g) => g.f.every((x) => x === 13);
  /* a move: { k: 'draw' } or { from: 'w' | 'f0'..'f3' | 't0'..'t6', i: place in the face-up part, to: 'f' | 't0'..'t6' } */
  function cardsOf(g, m) { if (m.from === 'w') return g.w.length ? [last(g.w)] : []; const n = +m.from[1]; if (m.from[0] === 'f') return g.f[n] ? [n * 13 + g.f[n] - 1] : []; return g.t[n].u.slice(m.i); }
  function legal(g, m) {
    if (m.k === 'draw') return g.s.length + g.w.length > 0; const c = cardsOf(g, m); if (!c.length) return false;
    if (m.to === 'f') return m.from[0] !== 'f' && c.length === 1 && up(c[0], g); return m.to !== m.from && fits(c[0], g.t[+m.to[1]]);
  }
  /* plays the move on g itself */
  function play(g, m) {
    if (m.k === 'draw') { if (g.s.length) { for (let i = 0; i < g.n && g.s.length; i++) g.w.push(g.s.pop()); } else { g.s = g.w.reverse(); g.w = []; } return g; }
    const c = cardsOf(g, m); if (m.from === 'w') g.w.pop(); else if (m.from[0] === 'f') g.f[+m.from[1]]--; else { const p = g.t[+m.from[1]]; p.u.splice(p.u.length - c.length, c.length); if (!p.u.length && p.d.length) p.u.push(p.d.pop()); }
    if (m.to === 'f') g.f[suit(c[0])]++; else g.t[+m.to[1]].u.push(...c); return g;
  }
  /* once both cards that could still need it are up, a card may go home without harm */
  const safe = (c, g) => { const v = val(c), o = red(c) ? [0, 2] : [1, 3]; return v < 2 || o.every((s) => g.f[s] >= v); };

  /* every card that turning the stock can bring up, with the number of draws */
  function reach(g) {
    const out = [], h = { s: g.s.slice(), w: g.w.slice(), f: g.f, t: g.t, n: g.n }, seen = new Set(), most = 2 * Math.ceil((g.s.length + g.w.length) / g.n) + 3;
    for (let k = 0; k <= most; k++) { if (h.w.length) { const c = last(h.w); if (!seen.has(c)) { seen.add(c); out.push([c, k]); } } if (!h.s.length && !h.w.length) break; play(h, { k: 'draw' }); }
    return out;
  }
  const key = (g) => g.t.map((p) => String.fromCharCode(...p.u.map((c) => c + 33)) + p.d.length + (p.d.length ? 'p' + p.d[0] : '')).sort().join('/') + '|' + g.f.join() + '|' + (g.n === 1 ? g.s.length + g.w.length : g.s.length + ',' + g.w.length);
  /* big steps for the solver: each is [score, draws, move] */
  function steps(g) {
    const out = [], hole = g.t.findIndex((p) => !p.u.length && !p.d.length);
    for (let i = 0; i < 7; i++) {
      const p = g.t[i]; if (!p.u.length) continue; const c = last(p.u);
      if (up(c, g)) { if (safe(c, g)) return [[0, 0, { from: 't' + i, i: p.u.length - 1, to: 'f' }]]; out.push([p.u.length === 1 && p.d.length ? 90 : 40, 0, { from: 't' + i, i: p.u.length - 1, to: 'f' }]); }
      for (let j = 0; j < p.u.length; j++) for (let q = 0, king = false; q < 7; q++) {
        if (q === i || !fits(p.u[j], g.t[q])) continue; if (!g.t[q].u.length) { if (king || (!p.d.length && j === 0)) continue; king = true; }
        if (j === 0) out.push([p.d.length ? 80 + p.d.length : 30, 0, { from: 't' + i, i: j, to: 't' + q }]); else if (up(p.u[j - 1], g)) out.push([35, 0, { from: 't' + i, i: j, to: 't' + q }]);
      }
    }
    reach(g).forEach(([c, k]) => {
      if (up(c, g)) { if (safe(c, g) && (k === 0 || g.n === 1)) out.push([200, k, { from: 'w', to: 'f' }]); else out.push([60 - k / 9, k, { from: 'w', to: 'f' }]); }
      for (let q = 0, king = false; q < 7; q++) if (fits(c, g.t[q])) { if (!g.t[q].u.length) { if (king) continue; king = true; } out.push([(val(c) === 12 ? 45 : 50) - k / 9, k, { from: 'w', to: 't' + q }]); }
    });
    for (let s = 0; s < 4; s++) if (g.f[s] > 2) for (let q = 0; q < 7; q++) if (g.t[q].u.length && fits(s * 13 + g.f[s] - 1, g.t[q])) out.push([5, 0, { from: 'f' + s, to: 't' + q }]);
    return out;
  }
  /* depth first with a memory of what was seen; returns the moves (draws written out), false (cannot be won) or null (gave up) */
  function solve(start, limit, rnd) {
    const seen = new Set([key(start)]), path = []; let count = 0; const order = (g) => steps(g).map((x) => [x[0] + (rnd ? rnd() * 25 : 0), x[1], x[2]]).sort((a, b) => a[0] - b[0]);
    const stack = [{ g: start, l: won(start) ? [] : order(start) }];
    if (won(start)) return [];
    while (stack.length) {
      const top = last(stack); if (!top.l.length) { stack.pop(); path.pop(); continue; }
      const [, k, m] = top.l.pop(), g = copy(top.g); for (let i = 0; i < k; i++) play(g, { k: 'draw' }); play(g, m); const id = key(g); if (seen.has(id)) continue; seen.add(id);
      path.push([k, m]); if (won(g)) return path.flatMap(([d, x]) => Array.from({ length: d }, () => ({ k: 'draw' })).concat(x)); if (++count > limit) return null; stack.push({ g, l: order(g) });
    }
    return false;
  }
  /* all plain moves worth showing when no way to win was found in time */
  function useful(g) {
    const l = steps(g).filter((x) => x[0] !== 5 && (x[0] !== 30)).sort((a, b) => b[0] - a[0]); if (!l.length) return null; const [, k, m] = l[0]; return k ? { k: 'draw' } : m;
  }
  /* nothing is face down any more: the rest can be played by itself */
  const clear = (g) => !won(g) && g.t.every((p) => !p.d.length);
  /* the first deal from this number on that can surely be won; the same on every device */
  function find(from, n) { for (let s = from >>> 0; ; s = (s + 1) >>> 0) if (solve(deal(s, n), 4000)) return s; }
  const daily = (day) => find(day * 1000 + 7, 1);
  /* where a tapped card goes by itself: home, then on another card, then to an empty place */
  function best(g, from, i) {
    const tries = ['f'].concat([0, 1, 2, 3, 4, 5, 6].filter((q) => g.t[q].u.length).map((q) => 't' + q)); if (!(from[0] === 't' && i === 0 && !g.t[+from[1]].d.length)) tries.push(...[0, 1, 2, 3, 4, 5, 6].filter((q) => !g.t[q].u.length).map((q) => 't' + q));
    const to = tries.find((x) => legal(g, { from, i, to: x })); return to ? { from, i, to } : null;
  }
  window.SolitaireEngine = { val, suit, red, deal, copy, legal, play, cardsOf, won, safe, up, solve, useful, steps, clear, find, daily, best, rng };
})();
