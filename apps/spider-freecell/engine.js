/* Spider Solitaire & FreeCell: the rules, the deals and the search for a way to win, without the page.
   A card is a number: value = card % 13 (0 ace .. 12 king). FreeCell uses 0..51, Spider 0..103 (two packs). Suits: 0 spades, 1 hearts, 2 clubs, 3 diamonds (odd = red).
   Spider   { k: 'spider', n: suits (1, 2 or 4), s: stock, t: 10 columns of { d: face down, u: face up }, f: [[the 13 cards of a finished run], ...] }
   FreeCell { k: 'freecell', c: [card or -1, four places], f: [cards home of each suit], t: 8 columns of { d: [], u: cards } }
   A move   { k: 'deal' } or { from: 't0'.. or 'c0'.., i: place in the face-up part, to: 't0'.., 'c0'.. or 'f' }; as text 'd' or 't3.2.t5' */
(function () {
  'use strict';
  const val = (c) => c % 13, last = (a) => a[a.length - 1], num = (p) => +p.slice(1);
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  const pack = (m) => m.k ? 'd' : m.from + '.' + (m.i || 0) + '.' + m.to;
  const unpack = (s) => { if (s === 'd') return { k: 'deal' }; const a = String(s).split('.'); return { from: a[0], i: +a[1], to: a[2] }; };
  const place = (p, n) => /^[tc]\d$/.test(p) && num(p) < (p[0] === 't' ? n : 4);
  const cols = (g) => g.t.map((p) => ({ d: p.d.slice(), u: p.u.slice() }));
  const empty = (p) => !p.u.length && !p.d.length;
  /* stored ways to win: one letter per step (a number 0..119), see the two way() functions */
  const code = (ch) => { let c = ch.charCodeAt(0); if (c > 126) c -= 66; if (c > 92) c--; return c - 35; };
  const letter = (n) => { let c = n + 35; if (c >= 92) c++; if (c > 126) c += 66; return String.fromCharCode(c); };

  /* the entry with the highest q comes out first */
  function heap() {
    const h = []; return { size: () => h.length,
      add(n) { let i = h.length; h.push(n); while (i) { const p = (i - 1) >> 1; if (h[p].q >= n.q) break; h[i] = h[p]; i = p; } h[i] = n; },
      take() { const top = h[0], n = h.pop(); if (h.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1].q > h[c].q) c++; if (h[c].q <= n.q) break; h[i] = h[c]; i = c; } h[i] = n; } return top; } };
  }

  /* ================= Spider ================= */
  const Spider = (function () {
    const suit = (g, c) => Math.floor(c / 13) % g.n;
    function deal(n, seed) {
      const r = rng(seed * 8 + n), a = Array.from({ length: 104 }, (_, i) => i); for (let i = 103; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      const t = []; for (let p = 0; p < 10; p++) { const d = a.splice(0, p < 4 ? 5 : 4); t.push({ d, u: a.splice(0, 1) }); } return { k: 'spider', n, s: a, t, f: [] };
    }
    const copy = (g) => ({ k: g.k, n: g.n, s: g.s.slice(), t: cols(g), f: g.f.map((x) => x.slice()) });
    /* where the part that can be moved together begins */
    function start(g, u) { let i = u.length - 1; while (i > 0 && val(u[i - 1]) === val(u[i]) + 1 && suit(g, u[i - 1]) === suit(g, u[i])) i--; return i; }
    const left = (g) => g.t.reduce((n, p) => n + p.d.length + p.u.length, 0);
    /* a row may not be empty when new cards come, unless there are too few cards left to fill them all */
    const gap = (g) => left(g) >= 10 && g.t.some(empty);
    const fits = (c, p) => p.u.length ? val(last(p.u)) === val(c) + 1 : !p.d.length;
    const cardsOf = (g, m) => place(m.from || '', 10) && m.from[0] === 't' ? g.t[num(m.from)].u.slice(m.i) : [];
    function legal(g, m) {
      if (m.k) return m.k === 'deal' && g.s.length > 0 && !gap(g);
      if (!place(m.from, 10) || !place(m.to, 10) || m.from[0] !== 't' || m.to[0] !== 't' || m.from === m.to) return false;
      const u = g.t[num(m.from)].u; return m.i >= 0 && m.i < u.length && Number.isInteger(m.i) && m.i >= start(g, u) && fits(u[m.i], g.t[num(m.to)]);
    }
    const turn = (p) => { if (!p.u.length && p.d.length) p.u.push(p.d.pop()); };
    /* 13 cards of one suit from king to ace leave the table */
    function done(g, p) { const u = p.u; if (u.length > 12 && val(last(u)) === 0 && start(g, u) <= u.length - 13) { g.f.push(u.splice(u.length - 13, 13)); turn(p); return true; } return false; }
    function play(g, m) {
      if (m.k) { g.t.forEach((p) => { p.u.push(g.s.pop()); }); g.t.forEach((p) => done(g, p)); return g; }
      const a = g.t[num(m.from)], b = g.t[num(m.to)]; b.u.push(...a.u.splice(m.i)); turn(a); done(g, b); return g;
    }
    const won = (g) => g.f.length === 8;
    function moves(g) {
      const out = []; g.t.forEach((p, a) => { if (!p.u.length) return; for (let i = start(g, p.u); i < p.u.length; i++) g.t.forEach((q, b) => { if (a !== b && fits(p.u[i], q)) out.push({ from: 't' + a, i, to: 't' + b }); }); });
      if (g.s.length && !gap(g)) out.push({ k: 'deal' }); return out;
    }
    /* where a tapped card goes by itself: on its own suit, on another suit, on an empty row */
    function best(g, from, i) {
      const a = num(from), p = g.t[a], c = p.u[i]; let top = null, most = -1; if (i < start(g, p.u)) return null;
      g.t.forEach((q, b) => { if (b === a || !fits(c, q)) return; const w = !q.u.length ? (i === 0 && !p.d.length ? -1 : 0) : suit(g, last(q.u)) === suit(g, c) ? 100 + q.u.length - start(g, q.u) : 50 - b / 10; if (w > most) { most = w; top = { from, i, to: 't' + b }; } });
      return top;
    }
    /* how good a table looks: finished runs, cards in order, open cards, empty rows */
    function worth(g) {
      let v = g.f.length * 150; for (const p of g.t) { if (!p.u.length) { v += 32; continue; } v -= p.d.length * 14 + (p.d.length ? 4 : 0); const u = p.u; let run = 1; if (!p.d.length && val(u[0]) === 12) v += 7;
        for (let i = 1; i < u.length; i++) { const down = val(u[i - 1]) === val(u[i]) + 1; if (down && suit(g, u[i - 1]) === suit(g, u[i])) { run++; v += 6 + run * .5; } else { run = 1; v -= down ? 1 : 7; } } }
      return v;
    }
    const key = (g) => { let s = g.s.length + '|'; for (const p of g.t) { s += p.d.length + String.fromCharCode(...p.u.map((c) => 48 + suit(g, c) * 13 + val(c))) + '/'; } return s; };
    /* a changed table that shares its untouched columns with the old one: for the searches */
    function after(g, m) { const t = g.t.slice(); if (m.k) for (let i = 0; i < 10; i++) t[i] = { d: g.t[i].d, u: g.t[i].u.slice() }; else for (const x of [num(m.from), num(m.to)]) t[x] = { d: g.t[x].d.slice(), u: g.t[x].u.slice() };
      if (m.k) for (let i = 0; i < 10; i++) if (t[i].u.length > 11) t[i].d = t[i].d.slice(); return play({ k: g.k, n: g.n, s: m.k ? g.s.slice() : g.s, t, f: g.f.slice() }, m); }
    /* moves worth a look: a run is not split when nothing is won by it */
    function good(g, deals) {
      const out = [], hole = g.t.findIndex(empty);
      for (let a = 0; a < 10; a++) { const p = g.t[a]; if (!p.u.length) continue; const s = start(g, p.u);
        for (let i = s; i < p.u.length; i++) for (let b = 0; b < 10; b++) { if (a === b || !fits(p.u[i], g.t[b])) continue; if (!g.t[b].u.length) { if (b !== hole || (i === 0 && !p.d.length)) continue; } else if (i > s && suit(g, last(g.t[b].u)) !== suit(g, p.u[i])) continue; out.push({ from: 't' + a, i, to: 't' + b }); } }
      if (deals && g.s.length && !gap(g)) out.push({ k: 'deal' }); return out;
    }
    /* the best the person can reach with the cards that can be seen: { m: the moves there, all: true when everything was looked at } */
    function advise(g, limit) {
      const first = worth(g), seen = new Set([key(g)]); let list = [{ g, m: [], v: first }], top = null, n = 0, all = true;
      while (list.length) {
        const next = []; for (const x of list) for (const m of good(x.g, false)) { const a = num(m.from), h = after(x.g, m), id = key(h); if (seen.has(id)) continue; seen.add(id); n++;
          const opened = h.t[a].d.length < x.g.t[a].d.length || h.f.length > x.g.f.length, y = { g: h, m: x.m.concat(m), v: worth(h) - x.m.length * .4 - .4 }; if (opened) y.v += 9; if (y.v > first + .5 && (!top || y.v > top.v + .01)) top = y; if (!opened) next.push(y); }
        if (n > limit) { all = false; break; } next.sort((x, y) => y.v - x.v); if (next.length > 60) { next.length = 60; all = false; } list = next;
      }
      return { m: top ? top.m : null, all };
    }
    /* the next moves worth making: a better table, else new cards (an empty row is filled first), else nothing */
    function hint(g, limit) {
      const r = advise(g, limit); if (r.m) return r; if (!g.s.length) return { m: null, all: r.all }; if (!gap(g)) return { m: [{ k: 'deal' }], all: r.all };
      let top = null, most = -1e9; for (const m of moves(g)) { if (m.k || g.t[num(m.to)].u.length || (m.i === 0 && !g.t[num(m.from)].d.length)) continue; const v = worth(after(g, m)) - (m.i > start(g, g.t[num(m.from)].u) ? 3 : 0); if (v > most) { most = v; top = m; } } return { m: top ? [top] : null, all: r.all };
    }
    /* Looking for a way to win; the search knows every card. From each table: tidy up as far as possible, keep the best few, take new cards, again.
       step(n) looks at n tables and gives the way (list of moves) or null (not yet); undefined = nothing found. */
    const SIZE = { 1: { keep: 4, each: 4, look: 150, end: 3000 }, 2: { keep: 8, each: 4, look: 200, end: 3000 }, 4: { keep: 10, each: 4, look: 200, end: 4000 } };
    function search(g, size) {
      const o = Object.assign({}, SIZE[g.n], size), path = (z) => { const l = []; for (; z.m; z = z.p) l.push(z.m); return l.reverse(); };
      function* run() {
        let outer = [{ g, m: null, p: null }];
        for (;;) {
          const pool = [], seen = new Set();
          for (const x of outer) {
            const id0 = key(x.g); if (seen.has(id0)) continue; seen.add(id0); x.v = worth(x.g); x.d = 0; x.q = x.v; const q = heap(), mine = []; q.add(x);
            for (let k = 0, most = x.g.s.length ? o.look : o.end; k < most && q.size(); k++) {
              const y = q.take(); if (won(y.g)) return path(y); if (y.g.s.length && !gap(y.g)) mine.push(y);
              for (const m of good(y.g, false)) { const h = after(y.g, m), id = key(h); if (seen.has(id)) continue; seen.add(id); const v = worth(h), z = { g: h, m, p: y, v, d: y.d + 1, q: v - .3 * (y.d + 1) }; if (won(h)) return path(z); q.add(z); }
              yield null;
            }
            while (q.size() && mine.length < 400) { const y = q.take(); if (y.g.s.length && !gap(y.g)) mine.push(y); }
            mine.sort((a, b) => b.v - a.v); pool.push(...mine.slice(0, o.each));
          }
          if (!pool.length) return undefined;
          outer = pool.map((x) => { const h = after(x.g, { k: 'deal' }); return { g: h, m: { k: 'deal' }, p: x, r: worth(h) * .5 + x.v }; }).sort((a, b) => b.r - a.r).slice(0, o.keep);
        }
      }
      const it = run(); let end = false; return { step(n) { if (end) return undefined; for (let i = 0; i < n; i++) { const r = it.next(); if (r.done) { end = true; return r.value; } } return null; } };
    }
    /* a stored way: one letter per step = from * 10 + to (0 = new cards); on an empty row a second letter says how many cards */
    function way(g, text) {
      const h = copy(g), out = []; for (let k = 0; k < text.length; k++) {
        const x = code(text[k]), a = Math.floor(x / 10), b = x % 10; let m; if (!x) m = { k: 'deal' }; else { const u = h.t[a].u, q = h.t[b]; m = { from: 't' + a, i: q.u.length ? u.length - (val(last(q.u)) - val(last(u))) : u.length - code(text[++k]), to: 't' + b }; }
        if (!legal(h, m)) return null; play(h, m); out.push(m); } return out;
    }
    const ids = (g) => g.s.concat(g.t.flatMap((p) => p.d.concat(p.u)), g.f.flat());
    return { suit, deal, copy, cardsOf, legal, play, won, moves, best, ids, start, gap, worth, key, after, good, advise, hint, search, way };
  })();

  /* ================= FreeCell ================= */
  const Free = (function () {
    const suit = (g, c) => Math.floor(c / 13), S = (c) => (c / 13) | 0, red = (c) => S(c) & 1, NUMS = [2, 3, 1, 0];
    /* the usual numbering: many FreeCell games deal the same cards under the same number (clubs, diamonds, hearts, spades; ace to king) */
    function deal(n, seed) {
      const a = Array.from({ length: 52 }, (_, i) => NUMS[i % 4] * 13 + Math.floor(i / 4)), t = Array.from({ length: 8 }, () => ({ d: [], u: [] })); let r = seed;
      for (let i = 0; i < 52; i++) { r = (r * 214013 + 2531011) % 2147483648; const j = Math.floor(r / 65536) % (52 - i); t[i % 8].u.push(a[j]); a[j] = a[51 - i]; }
      return { k: 'freecell', c: [-1, -1, -1, -1], f: [0, 0, 0, 0], t };
    }
    const copy = (g) => ({ k: g.k, c: g.c.slice(), f: g.f.slice(), t: cols(g) });
    const fits = (c, p) => !p.u.length || (val(last(p.u)) === val(c) + 1 && red(last(p.u)) !== red(c)), up = (c, g) => g.f[S(c)] === val(c);
    function start(g, u) { let i = u.length - 1; while (i > 0 && val(u[i - 1]) === val(u[i]) + 1 && red(u[i - 1]) !== red(u[i])) i--; return i; }
    /* how many cards can go together: one by one over the free places and empty rows (an empty row that is the goal does not count) */
    const most = (g, to) => { let e = g.t.filter((p) => !p.u.length).length; if (to && to[0] === 't' && !g.t[num(to)].u.length) e--; return (g.c.filter((c) => c < 0).length + 1) << e; };
    const cardsOf = (g, m) => { if (!place(m.from || '', 8)) return []; const n = num(m.from); return m.from[0] === 'c' ? (g.c[n] < 0 ? [] : [g.c[n]]) : g.t[n].u.slice(m.i); };
    function legal(g, m) {
      if (m.k || (m.to !== 'f' && !place(m.to, 8)) || m.from === m.to) return false; const l = cardsOf(g, m); if (!l.length) return false;
      if (m.from[0] === 't') { const u = g.t[num(m.from)].u; if (!Number.isInteger(m.i) || m.i < start(g, u)) return false; } else if (m.i) return false;
      if (m.to === 'f') return l.length === 1 && up(l[0], g); if (m.to[0] === 'c') return l.length === 1 && g.c[num(m.to)] < 0 && m.from[0] !== 'c';
      return fits(l[0], g.t[num(m.to)]) && l.length <= most(g, m.to);
    }
    function play(g, m) {
      const l = cardsOf(g, m), n = num(m.from); if (m.from[0] === 'c') g.c[n] = -1; else g.t[n].u.length -= l.length;
      if (m.to === 'f') g.f[S(l[0])]++; else if (m.to[0] === 'c') g.c[num(m.to)] = l[0]; else g.t[num(m.to)].u.push(...l); return g;
    }
    const won = (g) => g.f.every((x) => x === 13);
    function moves(g) {
      const out = [], hole = g.c.indexOf(-1), one = (from, i, c, n, end) => { if (end && up(c, g)) out.push({ from, i, to: 'f' }); if (end && hole >= 0 && from[0] === 't') out.push({ from, i, to: 'c' + hole }); g.t.forEach((q, b) => { if ('t' + b !== from && fits(c, q) && n <= most(g, 't' + b)) out.push({ from, i, to: 't' + b }); }); };
      g.c.forEach((c, i) => { if (c >= 0) one('c' + i, 0, c, 1, true); }); g.t.forEach((p, a) => { if (p.u.length) for (let i = start(g, p.u); i < p.u.length; i++) one('t' + a, i, p.u[i], p.u.length - i, i === p.u.length - 1); }); return out;
    }
    /* once every card that could still lie on it is home, a card may go home without harm */
    const safe = (c, g) => { const v = val(c), o = red(c) ? [0, 2] : [1, 3]; return v < 2 || o.every((s) => g.f[s] >= v); };
    /* where a tapped card goes by itself: home, on another card, on an empty row, on a free place */
    function best(g, from, i) {
      const l = cardsOf(g, { from, i }), t = g.t.map((p, b) => 't' + b); if (!l.length) return null;
      const list = [...(up(l[0], g) ? ['f'] : []), ...t.filter((x, b) => g.t[b].u.length), ...(from[0] === 't' && i === 0 ? [] : t.filter((x, b) => !g.t[b].u.length)), ...(from[0] === 't' ? ['c0', 'c1', 'c2', 'c3'] : [])];
      if (from[0] === 't' && l.length === 1 && g.c.indexOf(-1) >= 0) { /* one card: a free place is given back more easily than an empty row */ const c = 'c' + g.c.indexOf(-1), h = list.findIndex((x) => x[0] === 't' && !g.t[num(x)].u.length); if (h >= 0) list.splice(h, 0, c); }
      const to = list.find((x) => legal(g, { from, i, to: x })); return to ? { from, i, to } : null;
    }
    /* the cards that go home without harm, in a fixed order; plays them on g */
    function home(g, any) {
      const out = []; for (let more = true; more;) { more = false; for (let k = 0; k < 12; k++) { const p = k > 3 ? g.t[k - 4].u : null, c = p ? (p.length ? last(p) : -1) : g.c[k]; if (c < 0 || !up(c, g) || !(any || safe(c, g))) continue; const m = p ? { from: 't' + (k - 4), i: p.length - 1, to: 'f' } : { from: 'c' + k, i: 0, to: 'f' }; play(g, m); out.push(m); more = true; } } return out;
    }
    /* only going home is left: the moves, else null */
    function finish(g) { const h = copy(g), l = home(h, true); return won(h) && l.length ? l : null; }

    /* ---- looking for a way to win. A step is [card, how many, goal]: goal = the card it goes on, -1 empty row, -2 free place, -3 home ---- */
    const small = (g) => ({ t: g.t.map((p) => p.u), c: g.c.filter((c) => c >= 0).sort((a, b) => a - b), f: g.f });
    function homeSmall(x) { for (let more = true; more;) { more = false; const go = (c) => x.f[S(c)] === val(c) && safe(c, x);
      for (let i = 0; i < x.c.length; i++) if (go(x.c[i])) { x.f = x.f.slice(); x.f[S(x.c[i])]++; x.c = x.c.slice(); x.c.splice(i, 1); more = true; i--; }
      for (let i = 0; i < x.t.length; i++) { const u = x.t[i]; if (u.length && go(last(u))) { x.f = x.f.slice(); x.f[S(last(u))]++; x.t = x.t.slice(); x.t[i] = u.slice(0, -1); more = true; i--; } } } return x; }
    const keySmall = (x) => x.t.map((u) => String.fromCharCode(...u.map((c) => c + 48))).sort().join('/') + '|' + String.fromCharCode(...x.c.map((c) => c + 48)) + '|' + x.f.join();
    function cost(x) {
      let v = 0; const f = x.f; v += (52 - f[0] - f[1] - f[2] - f[3]) * 2.2 + x.c.length * 2.4 + (x.c.length === 4 ? 4 : 0);
      for (const u of x.t) { if (!u.length) { v -= 4; continue; } let low = 99; for (let i = 0; i < u.length; i++) { const c = u[i], w = val(c) - f[S(c)]; if (i) { const b = u[i - 1]; if (val(b) !== val(c) + 1 || red(b) === red(c)) v += 1.1; if (val(c) > low) v += 1.9; } if (val(c) < low) low = val(c); if (w <= 1) v += (u.length - 1 - i) * (w === 0 ? 1.1 : .5); } }
      return v;
    }
    /* a search that can be stopped and continued: step(n) looks at n positions and gives the way (list of moves), false (cannot be won) or null (not yet) */
    function search(g, max, weight) {
      const w = weight || .25, q = heap(), seen = new Set(); let count = 0, over = false;
      const put = (x, from, s) => { homeSmall(x); const id = keySmall(x); if (seen.has(id)) return; seen.add(id); x.n = (from ? from.n : 0) + 1; x.from = from; x.s = s; x.q = -cost(x) - x.n * w; q.add(x); };
      put(small(g), null, null);
      function open(x) {
        const free = 4 - x.c.length, holes = x.t.filter((u) => !u.length).length, hole = x.t.findIndex((u) => !u.length);
        for (let a = 0; a < 8; a++) { const u = x.t[a]; if (!u.length) continue; const s = start(null, u), z = last(u);
          if (x.f[S(z)] === val(z)) { const f = x.f.slice(); f[S(z)]++; const t = x.t.slice(); t[a] = u.slice(0, -1); put({ t, c: x.c, f }, x, [z, 1, -3]); }
          if (free) { const t = x.t.slice(); t[a] = u.slice(0, -1); put({ t, c: x.c.concat(z).sort((p, q) => p - q), f: x.f }, x, [z, 1, -2]); }
          for (let b = 0; b < 8; b++) { const q = x.t[b]; if (a === b || !q.length) continue; const y = last(q), i = u.length - (val(y) - val(z)); if (i < s || i >= u.length || red(u[i]) === red(y) || u.length - i > (free + 1) << holes) continue; const t = x.t.slice(); t[b] = q.concat(u.slice(i)); t[a] = u.slice(0, i); put({ t, c: x.c, f: x.f }, x, [u[i], u.length - i, y]); }
          if (hole >= 0) { const can = Math.min(u.length - s, (free + 1) << (holes - 1)); for (let k = 1; k <= can; k++) { if (k === u.length) continue; if (k > 1 && k < can) continue; const t = x.t.slice(); t[hole] = u.slice(u.length - k); t[a] = u.slice(0, -k); put({ t, c: x.c, f: x.f }, x, [u[u.length - k], k, -1]); } } }
        for (let i = 0; i < x.c.length; i++) { const z = x.c[i], c = x.c.slice(); c.splice(i, 1); if (x.f[S(z)] === val(z)) { const f = x.f.slice(); f[S(z)]++; put({ t: x.t, c, f }, x, [z, 1, -3]); }
          for (let b = 0; b < 8; b++) { const q = x.t[b]; if (q.length ? val(last(q)) !== val(z) + 1 || red(last(q)) === red(z) : b !== hole) continue; const t = x.t.slice(); t[b] = q.concat(z); put({ t, c, f: x.f }, x, [z, 1, q.length ? last(q) : -1]); } }
      }
      function steps(x) { const l = []; for (; x.from; x = x.from) l.push(x.s); return l.reverse(); }
      return { step(n) { for (let k = 0; k < n; k++) { if (!q.size()) return over ? undefined : false; const x = q.take(); if (x.f[0] + x.f[1] + x.f[2] + x.f[3] === 52) return real(g, steps(x)); if (++count > max) { over = true; return undefined; } open(x); } return null; }, get count() { return count; } };
    }
    /* when no sure way was found: the move after which the table looks best */
    function hint(g) { let top = null, least = 1e9; for (const m of moves(g)) { const h = play(copy(g), m), v = cost(small(h)); if (v < least) { least = v; top = m; } } return { m: top ? [top] : null }; }
    /* the steps as moves on the real table, with the cards that go home by themselves in between; each move carries q = the letter for it when it is a step */
    function real(g, l) {
      const h = copy(g), out = home(h); for (const [c, n, goal] of l) { const k = h.c.indexOf(c), a = h.t.findIndex((p) => p.u.includes(c)), b = goal >= 0 ? h.t.findIndex((p) => last(p.u) === goal) : goal === -1 ? h.t.findIndex((p) => !p.u.length) : h.c.indexOf(-1);
        const m = { from: k >= 0 ? 'c' + k : 't' + a, i: k >= 0 ? 0 : h.t[a].u.length - n, to: goal === -3 ? 'f' : (goal === -2 ? 'c' : 't') + b }; m.q = letter((k >= 0 ? 8 + k : a) * 10 + (goal === -3 ? 9 : goal === -2 ? 8 : b)) + (goal === -1 && k < 0 ? letter(n) : ''); play(h, m); out.push(m, ...home(h)); } return out;
    }
    /* a stored way: one letter per step = from (rows 0..7, free places 8..11) * 10 + to (rows 0..7, 8 = free place, 9 = home); on an empty row a second letter says how many cards */
    function way(g, text) {
      const h = copy(g), out = home(h); for (let k = 0; k < text.length; k++) {
        const x = code(text[k]), a = Math.floor(x / 10), b = x % 10, u = a < 8 ? h.t[a].u : null, m = { from: a < 8 ? 't' + a : 'c' + (a - 8), i: u ? u.length - 1 : 0, to: b === 9 ? 'f' : b === 8 ? 'c' + h.c.indexOf(-1) : 't' + b };
        if (u && b < 8) { const q = h.t[b].u; m.i = q.length ? u.length - (val(last(q)) - val(last(u))) : u.length - code(text[++k]); } if (!legal(h, m)) return null; play(h, m); out.push(m, ...home(h)); } return out;
    }
    const ids = (g) => g.t.flatMap((p) => p.u).concat(g.c.filter((c) => c >= 0), g.f.flatMap((n, s) => Array.from({ length: n }, (_, v) => s * 13 + v)));
    return { suit, deal, copy, cardsOf, legal, play, won, moves, best, ids, start, most, home, finish, hint, search, way };
  })();

  window.CardEngine = { val, rng, pack, unpack, letter, spider: Spider, freecell: Free };
})();
