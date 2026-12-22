/* Mithai Match: the rules, without the page.
   The tray is 7 wide and 8 high. A place holds k + 8 * s: k = kind of sweet 0..5, s = 0 plain, 1 sweeps its row, 2 sweeps its column, 3 clears the 3 x 3 around it; 48 = the gift box, which takes all sweets of one kind.
   New sweets come from a counted random row that belongs to the board, so the same swaps always give the same game on every device. */
(function () {
  'use strict';
  const W = 7, H = 8, N = W * H, BOX = 48, kind = (v) => (v === BOX ? -1 : v & 7), sp = (v) => (v === BOX ? 4 : v >> 3), X = (i) => i % W, Y = (i) => (i / W) | 0;
  /* mulberry32: g.r is the state */
  function rnd(g, n) { g.r = (g.r + 0x6D2B79F5) >>> 0; let t = g.r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (((t ^ (t >>> 14)) >>> 0) / 4294967296 * n) | 0; }
  function runs(c) { const out = []; for (let d = 0; d < 2; d++) for (let a = 0; a < (d ? W : H); a++) { const L = d ? H : W, at = (b) => (d ? b * W + a : a * W + b); let s = 0; for (let b = 1; b <= L; b++) if (b === L || kind(c[at(b)]) !== kind(c[at(s)]) || c[at(s)] === BOX) { if (b - s >= 3) out.push({ d, k: kind(c[at(s)]), l: Array.from({ length: b - s }, (_, i) => at(s + i)) }); s = b; } } return out; }
  const near = (a, b) => (Math.abs(X(a) - X(b)) + Math.abs(Y(a) - Y(b))) === 1;
  function legal(c, a, b) { if (a < 0 || b < 0 || a >= N || b >= N || !near(a, b)) return false; if (c[a] === BOX || c[b] === BOX || (sp(c[a]) && sp(c[b]))) return true; const t = c.slice(); t[a] = c[b]; t[b] = c[a]; return line(t, a) || line(t, b); }
  /* is place i part of three alike? */
  function line(c, i) { const k = kind(c[i]); if (k < 0) return false; const go = (d, lim) => { let n = 0, j = i; while (n < lim && kind(c[j + d]) === k) { j += d; n++; } return n; }; return go(-1, X(i)) + go(1, W - 1 - X(i)) >= 2 || go(-W, Y(i)) + go(W, H - 1 - Y(i)) >= 2; }
  function moves(c) { const out = []; for (let i = 0; i < N; i++) { if (X(i) < W - 1 && legal(c, i, i + 1)) out.push([i, i + 1]); if (i + W < N && legal(c, i, i + W)) out.push([i, i + W]); } return out; }
  function fresh(g) { for (let t = 0; ; t++) { const c = []; for (let i = 0; i < N; i++) { let v; do v = rnd(g, g.n); while ((X(i) > 1 && c[i - 1] === v && c[i - 2] === v) || (Y(i) > 1 && c[i - W] === v && c[i - 2 * W] === v)); c.push(v); } if (moves(c).length > 2) return c; } }
  /* the kinds asked for: want[k] = how many; plates: places that still have silver foil under them */
  function start(p) { const g = { r: p.seed >>> 0, n: p.kinds, want: p.want.slice(), plates: new Set(p.plates || []), left: p.moves, used: 0 }; g.c = fresh(g); return g; }
  const copy = (g) => Object.assign({}, g, { c: g.c.slice(), want: g.want.slice(), plates: new Set(g.plates) }), won = (g) => !g.plates.size && g.want.every((n) => n <= 0);
  /* which places go when the ones in `hit` go: special sweets set off more. pick = what the gift box takes */
  function blast(c, hit, keep, pick) {
    const gone = new Set(hit), q = [...hit]; while (q.length) { const i = q.pop(), s = sp(c[i]); if (keep && keep.has(i) && !s) continue; const add = (j) => { if (!gone.has(j)) { gone.add(j); q.push(j); } };
      if (s === 1) for (let x = 0; x < W; x++) add(Y(i) * W + x); else if (s === 2) for (let y = 0; y < H; y++) add(y * W + X(i)); else if (s === 3) { for (let y = Y(i) - 1; y <= Y(i) + 1; y++) for (let x = X(i) - 1; x <= X(i) + 1; x++) if (x >= 0 && y >= 0 && x < W && y < H) add(y * W + x); } else if (s === 4) { let k = pick; if (k === undefined || k < 0) { const n = Array(8).fill(0); c.forEach((v) => { if (v !== BOX) n[kind(v)]++; }); k = n.indexOf(Math.max(...n)); } c.forEach((v, j) => { if (v !== BOX && kind(v) === k) add(j); }); } }
    return gone;
  }
  /* what the lines on the tray clear, and which special sweets they make. sw = the two swapped places */
  function clears(c, sw) {
    const rs = runs(c); if (!rs.length) return null; const hit = new Set(), made = new Map(), used = new Set(); rs.forEach((r) => r.l.forEach((i) => hit.add(i))); const spot = (r) => (sw || []).find((i) => r.l.includes(i)) ?? r.l[r.l.length >> 1];
    rs.filter((r) => r.l.length >= 5).forEach((r) => { made.set(spot(r), BOX); used.add(r); }); rs.forEach((r) => { if (r.d || used.has(r)) return; rs.forEach((q) => { if (!q.d || used.has(q) || used.has(r) || q.k !== r.k) return; const i = r.l.find((j) => q.l.includes(j)); if (i !== undefined && !made.has(i)) { made.set(i, r.k + 24); used.add(r); used.add(q); } }); });
    rs.forEach((r) => { if (r.l.length === 4 && !used.has(r)) { const i = spot(r); if (!made.has(i)) made.set(i, r.k + (r.d ? 8 : 16)); } }); return { hit, made };
  }
  function take(g, gone, made) { gone.forEach((i) => { const k = kind(g.c[i]); if (k >= 0) g.want[k]--; g.plates.delete(i); g.c[i] = -1; }); made.forEach((v, i) => { g.c[i] = v; }); }
  /* sweets fall, new ones come from above: [[from place or -rows above, to place], ...] */
  function fall(g) { const f = []; for (let x = 0; x < W; x++) { let y = H - 1; for (let s = H - 1; s >= 0; s--) { const v = g.c[s * W + x]; if (v >= 0) { if (s !== y) { g.c[y * W + x] = v; g.c[s * W + x] = -1; f.push([s, y, x]); } y--; } } for (let n = 1; y >= 0; y--, n++) { g.c[y * W + x] = rnd(g, g.n); f.push([-n, y, x]); } } return f; }
  function mix(g) { let t = 0; do { for (let i = N - 1; i > 0; i--) { const j = rnd(g, i + 1), v = g.c[i]; g.c[i] = g.c[j]; g.c[j] = v; } if (++t > 60) { g.c = fresh(g); break; } } while (runs(g.c).length || !moves(g.c).length); }
  /* one swap, played to the end; steps say what the page should show */
  function play(g, a, b, one) {
    if (!legal(g.c, a, b)) return null; const steps = [], va = g.c[a], vb = g.c[b]; g.c[a] = vb; g.c[b] = va; let sw = [a, b], first = null; g.left--; g.used++;
    if (va === BOX && vb === BOX) first = new Set(g.c.keys()); else if (va === BOX || vb === BOX) { const box = va === BOX ? b : a, o = va === BOX ? vb : va; first = blast(g.c, [box], null, kind(o)); } else if (sp(va) && sp(vb)) first = blast(g.c, [a, b]);
    for (let t = 0; t < 40; t++) { let gone, made = new Map(); if (first) { gone = first; first = null; } else { const z = clears(g.c, sw); if (!z) break; made = z.made; gone = blast(g.c, z.hit, made); } sw = null; const s = { gone: [...gone], made: [...made] }; take(g, gone, made); s.mid = one ? null : g.c.slice(); if (one) return s; s.fall = fall(g); s.c = g.c.slice(); steps.push(s); }
    if (!moves(g.c).length) { mix(g); steps.push({ mix: true, c: g.c.slice() }); } return steps;
  }
  /* a simple player: looks only at what a swap clears at once, never at what will fall */
  function value(g, m) { const t = copy(g), before = t.want.slice(), pl = t.plates.size, s = play(t, m[0], m[1], true); let v = s.gone.length * .2 + Math.max(...m) * .01; before.forEach((n, k) => { if (n > 0) v += 3 * (n - Math.max(0, t.want[k])); }); v += 5 * (pl - t.plates.size); s.made.forEach(([, x]) => { v += x === BOX ? 12 : 6; }); if (won(t)) v += 1000; return v; }
  function best(g) { let b = null, bv = -1; moves(g.c).forEach((m) => { const v = value(g, m); if (v > bv) { bv = v; b = m; } }); return b; }

  /* ---------- levels ---------- */
  const mini = (s) => { const g = { r: Math.imul(s, 2654435761) >>> 0 }; return (n) => rnd(g, n); }, SHAPES = [(x, y) => y > 5, (x, y) => (x === 3 || y === 4), (x, y) => Math.abs(x - 3) + Math.abs(y - 4) < 3, (x, y) => x > 1 && x < 5 && y > 1 && y < 6, (x, y) => x < 2 || x > 4, (x, y) => (x + y) % 2 === 0 && y > 2, (x, y) => x === 0 || y === 0 || x === 6 || y === 7, (x, y) => y > 3];
  /* what level n asks for; seed and moves come from boards.js */
  function ask(n, seed, daily) { const r = mini(seed), hard = daily ? 60 : n, kinds = hard < 6 ? 4 : hard < 25 ? 5 : 6, want = Array(6).fill(0), foil = daily ? r(2) : n > 7 && n % 3 === 2, l = [0, 1, 2, 3, 4, 5].slice(0, kinds); for (let i = kinds - 1; i > 0; i--) { const j = r(i + 1); [l[i], l[j]] = [l[j], l[i]]; } const many = foil ? (hard > 40 ? 1 : 0) : hard < 3 ? 1 : hard < 40 ? 2 : 2 + r(2), base = foil ? 14 : 12 + Math.min(18, hard >> 2); for (let i = 0; i < many; i++) want[l[i]] = base + r(6); let plates = []; if (foil) { const f = SHAPES[r(SHAPES.length)]; for (let i = 0; i < N; i++) if (f(X(i), Y(i))) plates.push(i); } return { seed, kinds, want, plates }; }
  const B = () => window.MITHAI_BOARDS, level = (n) => { const i = (n - 1) % (B().L.length / 2); return Object.assign(ask(n > B().L.length / 2 ? i + 1 : n, B().L[2 * i]), { moves: B().L[2 * i + 1] }); }, daily = (d) => { const i = d % (B().D.length / 2); return Object.assign(ask(0, B().D[2 * i], true), { moves: B().D[2 * i + 1] }); };
  window.MithaiEngine = { W, H, N, BOX, kind, sp, near, legal, moves, start, copy, won, play, best, value, runs, ask, level, daily, rnd, count: () => B().L.length / 2 };
})();
