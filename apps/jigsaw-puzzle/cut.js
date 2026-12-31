/* Jigsaw Puzzle: how a picture is cut and how pieces join. No page code here, so that tools/tests/jigsaw-puzzle.test.js can prove it.
   Every line between two pieces exists once and both pieces use that same line, one forwards and one backwards: there is no gap and no overlap by construction.
   Lengths are in picture units (the long side of a picture is 1400). A group of joined pieces lies at "turn r (quarter circles), then shift x, y": world = turn(p) + (x, y);
   a group with r = 0, x = 0, y = 0 lies exactly where it belongs. */
(function (root) {
  'use strict';
  const LONG = 1400, SIZES = [6, 12, 24, 48, 100, 200], STEPS = 8;

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* columns and rows for about n pieces: exactly n when the pieces do not become too long and thin, otherwise the nearest number that gives good pieces */
  function plan(n, ratio) {
    let best = null;
    for (let C = 2; C <= n; C++) for (let R = Math.max(2, Math.floor(n / C)); R <= Math.ceil(n / C); R++) {
      const N = C * R, cost = Math.abs(Math.log(ratio * R / C)) + (N === n ? 0 : .3 + 3 * Math.abs(Math.log(N / n)));
      if (!best || cost < best.cost - 1e-9) best = { C, R, n: N, cost };
    }
    return { C: best.C, R: best.R, n: best.n };
  }
  /* the picture's own size in units; very long strips are trimmed to 2.4 : 1 before this */
  const frame = (ratio) => ratio >= 1 ? { W: LONG, H: Math.round(LONG / ratio) } : { W: Math.round(LONG * ratio), H: LONG };

  function make(C, R, W, H, seed) {
    const r = rng(seed), cw = W / C, ch = H / R, s = Math.min(cw, ch), j = (k) => (r() - .5) * 2 * k * s, X = [], Y = [], hz = [], vt = [];
    for (let b = 0; b <= R; b++) for (let a = 0; a <= C; a++) { const jx = j(.045), jy = j(.045); X.push(a * cw + (a && a < C ? jx : 0)); Y.push(b * ch + (b && b < R ? jy : 0)); }
    /* one line with its knob: three Bezier curves, ten points */
    function line(p, q, side) {
      const ax = X[p], ay = Y[p], dx = X[q] - ax, dy = Y[q] - ay; if (side) return [ax, ay, ax + dx, ay + dy];
      const L = Math.sqrt(dx * dx + dy * dy), ux = dx / L, uy = dy / L, k = r() < .5 ? -1 : 1, t = (.096 + .02 * r()) * s, m = L / 2 + j(.06), c = j(.015), d = j(.03), a = j(.035), e = j(.035), out = [];
      const at = (l, v) => out.push(ax + ux * l - uy * k * v, ay + uy * l + ux * k * v);
      at(0, 0); at(L * .2, a); at(m + d, -t + c); at(m - t, t + c); at(m - 2 * t - d, 3 * t + c); at(m + 2 * t - d, 3 * t + c); at(m + t, t + c); at(m + d, -t + c); at(L * .8, e); at(L, 0);
      out[18] = X[q]; out[19] = Y[q]; return out;
    }
    for (let b = 0; b <= R; b++) for (let a = 0; a < C; a++) hz.push(line(b * (C + 1) + a, b * (C + 1) + a + 1, !b || b === R));
    for (let b = 0; b < R; b++) for (let a = 0; a <= C; a++) vt.push(line(b * (C + 1) + a, (b + 1) * (C + 1) + a, !a || a === C));
    const cut = { C, R, W, H, seed, n: C * R, cw, ch, s, hz, vt }; cut.box = []; for (let i = 0; i < cut.n; i++) cut.box.push(bounds(outline(cut, i))); return cut;
  }
  /* the four lines around piece i, clockwise: [points, backwards] */
  const sides = (cut, i) => { const c = i % cut.C, r = (i - c) / cut.C; return [[cut.hz[r * cut.C + c], false], [cut.vt[r * (cut.C + 1) + c + 1], false], [cut.hz[(r + 1) * cut.C + c], true], [cut.vt[r * (cut.C + 1) + c], true]]; };
  function trace(ctx, cut, i) {
    sides(cut, i).forEach(([p, back], k) => {
      const n = p.length, q = (m) => back ? n - 2 - m * 2 : m * 2; if (!k) ctx.moveTo(p[q(0)], p[q(0) + 1]);
      if (n === 4) ctx.lineTo(p[q(1)], p[q(1) + 1]); else for (let m = 1; m < 10; m += 3) ctx.bezierCurveTo(p[q(m)], p[q(m) + 1], p[q(m + 1)], p[q(m + 1) + 1], p[q(m + 2)], p[q(m + 2) + 1]);
    }); ctx.closePath();
  }
  function flat(p) {
    if (p.length === 4) return p; const o = [p[0], p[1]];
    for (let m = 0; m < 18; m += 6) for (let k = 1; k <= STEPS; k++) {
      if (k === STEPS) { o.push(p[m + 6], p[m + 7]); continue; } const t = k / STEPS, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      o.push(a * p[m] + b * p[m + 2] + c * p[m + 4] + d * p[m + 6], a * p[m + 1] + b * p[m + 3] + c * p[m + 5] + d * p[m + 7]);
    } return o;
  }
  /* the outline as many short straight lines [x, y, x, y ...], for "is this point on the piece?" */
  function outline(cut, i) {
    const o = []; for (const [p, back] of sides(cut, i)) { const f = flat(p); if (back) for (let k = f.length - 2; k > 0; k -= 2) o.push(f[k], f[k + 1]); else for (let k = 0; k < f.length - 2; k += 2) o.push(f[k], f[k + 1]); } return o;
  }
  function bounds(o) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let k = 0; k < o.length; k += 2) { a = Math.min(a, o[k]); c = Math.max(c, o[k]); b = Math.min(b, o[k + 1]); d = Math.max(d, o[k + 1]); } return [a, b, c, d]; }
  function inside(o, x, y) { let on = false; for (let k = 0, m = o.length - 2; k < o.length; m = k, k += 2) if (o[k + 1] > y !== o[m + 1] > y && x < (o[m] - o[k]) * (y - o[k + 1]) / (o[m + 1] - o[k + 1]) + o[k]) on = !on; return on; }
  const kind = (cut, i) => { const c = i % cut.C, r = (i - c) / cut.C, e = (!c || c === cut.C - 1) + (!r || r === cut.R - 1); return e === 2 ? 'corner' : e ? 'edge' : 'mid'; };
  const next = (cut, i) => { const c = i % cut.C, o = []; if (c) o.push(i - 1); if (c < cut.C - 1) o.push(i + 1); if (i >= cut.C) o.push(i - cut.C); if (i + cut.C < cut.n) o.push(i + cut.C); return o; };

  /* ---------- the game ---------- */
  const TURN = [(x, y) => [x, y], (x, y) => [-y, x], (x, y) => [-x, -y], (x, y) => [y, -x]], BACK = [0, 3, 2, 1];
  const world = (g, x, y) => { const p = TURN[g.r](x, y); return [p[0] + g.x, p[1] + g.y]; }, local = (g, x, y) => TURN[BACK[g.r]](x - g.x, y - g.y);

  class Game {
    /* own[i] = the group of piece i; home = the group of all pieces that lie in their place; tray = pieces beside the table, in their order; list = groups on the table, lowest first */
    constructor(cut, turned, r) {
      this.cut = cut; this.turned = !!turned; this.home = { m: [], r: 0, x: 0, y: 0, home: true }; this.list = []; this.own = []; this.tray = [];
      r = r || Math.random; const ids = Array.from({ length: cut.n }, (v, i) => i); for (let i = ids.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [ids[i], ids[k]] = [ids[k], ids[i]]; }
      for (const i of ids) { this.own[i] = { m: [i], r: turned ? Math.floor(r() * 4) : 0, x: 0, y: 0, tray: true }; this.tray.push(i); }
    }
    get placed() { return this.home.m.length; }
    get done() { return this.home.m.length === this.cut.n; }
    /* the rectangle a group covers on the table */
    area(g) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const i of g.m) { const q = this.cut.box[i], p = world(g, q[0], q[1]), s = world(g, q[2], q[3]); a = Math.min(a, p[0], s[0]); c = Math.max(c, p[0], s[0]); b = Math.min(b, p[1], s[1]); d = Math.max(d, p[1], s[1]); } return [a, b, c, d]; }
    /* the middle of the cell of piece i, wherever the piece lies */
    middle(i) { const c = i % this.cut.C; return world(this.own[i], (c + .5) * this.cut.cw, ((i - c) / this.cut.C + .5) * this.cut.ch); }
    /* put the group of piece i so that the middle of this piece comes to x, y */
    centre(i, x, y) { const g = this.own[i], p = this.middle(i); g.x += x - p[0]; g.y += y - p[1]; }
    untray(i) { const k = this.tray.indexOf(i), g = this.own[i]; if (k >= 0) this.tray.splice(k, 1); g.tray = false; if (!this.list.includes(g) && !g.home) this.list.push(g); return g; }
    /* only a single piece fits into the tray */
    totray(i, at) { const g = this.own[i]; if (g.home || g.m.length > 1) return false; const k = this.list.indexOf(g); if (k >= 0) this.list.splice(k, 1); const o = this.tray.indexOf(i); if (o >= 0) this.tray.splice(o, 1); g.tray = true; g.x = g.y = 0; this.tray.splice(at === undefined ? this.tray.length : Math.max(0, Math.min(at, this.tray.length)), 0, i); return true; }
    turn(i) { const g = this.own[i]; if (g.home) return; if (g.tray) { g.r = (g.r + 1) % 4; return; } const a = this.area(g), cx = (a[0] + a[2]) / 2, cy = (a[1] + a[3]) / 2, p = TURN[1](g.x - cx, g.y - cy); g.r = (g.r + 1) % 4; g.x = p[0] + cx; g.y = p[1] + cy; }
    /* keep the whole group on the table [x0, y0, x1, y1]: no piece can slip away over the rim */
    keep(g, t) { const a = this.area(g); for (const [lo, hi, k, T, U] of [[a[0], a[2], 'x', t[0], t[2]], [a[1], a[3], 'y', t[1], t[3]]]) g[k] += hi - lo >= U - T ? (T + U - lo - hi) / 2 : lo < T ? T - lo : hi > U ? U - hi : 0; }
    /* after a group was put down: does it lie (nearly) where it belongs, or beside pieces it belongs to? Then it moves there and joins. */
    settle(g, tol) {
      const out = { home: false, joined: 0 }; if (g.home || g.tray) return out;
      for (let again = true; again;) {
        again = false;
        if (g.r === 0 && Math.abs(g.x) <= tol && Math.abs(g.y) <= tol) { this.list.splice(this.list.indexOf(g), 1); for (const i of g.m) { this.own[i] = this.home; this.home.m.push(i); } g.x = g.y = 0; out.home = true; return out; }
        for (const i of g.m) { for (const k of next(this.cut, i)) { const h = this.own[k]; if (h === g || h.home || h.tray || h.r !== g.r || Math.abs(h.x - g.x) > tol || Math.abs(h.y - g.y) > tol) continue;
          g.x = h.x; g.y = h.y; for (const q of h.m) { this.own[q] = g; g.m.push(q); } this.list.splice(this.list.indexOf(h), 1); out.joined++; again = true; break; } if (again) break; }
      }
      return out;
    }
    /* small groups lie on top of large ones, otherwise the last one touched is on top: nothing stays hidden under a big part */
    raise(g) { const k = this.list.indexOf(g); if (k < 0) return; this.list.splice(k, 1); let at = this.list.length; while (at > 0 && this.list[at - 1].m.length < g.m.length) at--; this.list.splice(at, 0, g); }
    /* the topmost loose piece at this point; a finger beside a piece still gets it (reach) */
    hit(x, y, reach) {
      const o = this.lines || (this.lines = []); let best = -1, near = reach || 0;
      for (let k = this.list.length - 1; k >= 0; k--) { const g = this.list[k], p = local(g, x, y); for (const i of g.m) { const b = this.cut.box[i];
        if (p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3] && inside(o[i] || (o[i] = outline(this.cut, i)), p[0], p[1])) return i;
        const c = i % this.cut.C, dx = Math.abs(p[0] - (c + .5) * this.cut.cw) - this.cut.cw / 2, dy = Math.abs(p[1] - ((i - c) / this.cut.C + .5) * this.cut.ch) - this.cut.ch / 2, d = Math.max(dx, dy, 0); if (d < near) { near = d; best = i; } } }
      return best;
    }
    pack() { const f = (v) => Math.round(v * 10) / 10; return { home: this.home.m.slice(), list: this.list.map((g) => [g.r, f(g.x), f(g.y), g.m.slice()]), tray: this.tray.map((i) => [i, this.own[i].r]) }; }
    /* back from the store. Whatever is broken or missing goes into the tray: no piece is ever lost */
    static open(cut, turned, d) {
      const G = new Game(cut, false), seen = new Set(), ok = (i) => Number.isInteger(i) && i >= 0 && i < cut.n && !seen.has(i) && seen.add(i), arr = (v) => Array.isArray(v) ? v : [], num = (v) => typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e5;
      d = d && typeof d === 'object' ? d : {}; G.turned = !!turned; G.tray = []; const q = (r) => turned && [0, 1, 2, 3].includes(r) ? r : 0;
      for (const i of arr(d.home)) if (ok(i)) { G.own[i] = G.home; G.home.m.push(i); }
      for (const e of arr(d.list)) { if (!Array.isArray(e) || !num(e[1]) || !num(e[2])) continue; const m = arr(e[3]).filter(ok); if (!m.length) continue; const g = { m, r: q(e[0]), x: e[1], y: e[2] }; m.forEach((i) => { G.own[i] = g; }); G.list.push(g); }
      for (const e of arr(d.tray)) if (Array.isArray(e) && ok(e[0])) { G.own[e[0]] = { m: [e[0]], r: q(e[1]), x: 0, y: 0, tray: true }; G.tray.push(e[0]); }
      for (let i = 0; i < cut.n; i++) if (!seen.has(i)) { G.own[i] = { m: [i], r: 0, x: 0, y: 0, tray: true }; G.tray.push(i); }
      return G;
    }
  }
  const api = { LONG, SIZES, rng, plan, frame, make, sides, trace, flat, outline, bounds, inside, kind, next, world, local, Game };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JigsawCut = api;
})(typeof window === 'undefined' ? this : window);
