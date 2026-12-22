/* Fruit Merge: falling circles in a box (no library). Box 100 x 140, y grows downwards; two equal fruits that touch become the next one.
   Position-based steps: move, push overlapping circles apart, take the speed from what really moved. */
(function (root) {
  'use strict';
  const W = 100, H = 140, LINE = 27, TOP = 13, R = [4.3, 5.8, 7.6, 9.4, 11.6, 13.8, 16.2, 19, 22, 25.4, 29.4], LAST = R.length - 1;
  const G = 260, SUB = 6, DT = 1 / 60, h = DT / SUB, MU = 0.12, VMAX = 260, PUSH = 60, GROW = 0.13, WAIT = 1.6;
  const pts = (k) => (k > LAST ? 100 : k * (k + 1) / 2);
  const roll = (rnd) => Math.floor(rnd() * 5);
  const create = (rnd) => ({ b: [], cur: roll(rnd), next: roll(rnd), score: 0, top: 0, over: false, id: 1 });
  const body = (S, x, y, k, r) => ({ id: S.id++, x, y, vx: 0, vy: 0, k, r, a: 0, t: 0, o: 0 });
  const clampX = (k, x) => Math.max(R[k], Math.min(W - R[k], x));
  function drop(S, x, rnd) { if (S.over) return null; const o = body(S, clampX(S.cur, x), TOP, S.cur, R[S.cur]); o.vy = 30; S.b.push(o); S.cur = S.next; S.next = roll(rnd); return o; }

  function contact(p, q) {
    const dx = q.x - p.x, dy = q.y - p.y, s = p.r + q.r, d2 = dx * dx + dy * dy; if (d2 >= s * s) return;
    const d = Math.sqrt(d2) || 1e-6, nx = d2 ? dx / d : 0, ny = d2 ? dy / d : 1, mp = p.r, mq = q.r, wp = mq / (mp + mq), wq = 1 - wp, c = Math.min(s - d, PUSH * h);
    p.x -= nx * c * wp; p.y -= ny * c * wp; q.x += nx * c * wq; q.y += ny * c * wq;
    const tx = -ny, ty = nx, sl = ((q.x - q.px) - (p.x - p.px)) * tx + ((q.y - q.py) - (p.y - p.py)) * ty, f = Math.max(-MU * c, Math.min(MU * c, sl * 0.5));
    p.x += tx * f * wp; p.y += ty * f * wp; q.x -= tx * f * wq; q.y -= ty * f * wq;
  }
  function walls(o) {
    if (o.y > H - o.r) { const c = o.y - H + o.r, sl = o.x - o.px; o.y = H - o.r; o.x -= Math.max(-MU * 3 * c, Math.min(MU * 3 * c, sl)); }
    if (o.x < o.r) o.x = o.r; else if (o.x > W - o.r) o.x = W - o.r;
  }
  /* one step of 1/60 s; returns what happened: [{k, x, y}] = a new fruit of size k (k > LAST: two melons vanished) */
  function step(S) {
    const B = S.b, out = [];
    for (const o of B) { o.t += DT; if (o.r < R[o.k]) o.r = Math.min(R[o.k], o.r + (R[o.k] - (o.k ? R[o.k - 1] : 0)) * DT / GROW); }
    for (let n = 0; n < SUB; n++) {
      for (const o of B) { o.vy += G * h; o.px = o.x; o.py = o.y; o.x += o.vx * h; o.y += o.vy * h; }
      for (let m = 0; m < 3; m++) { for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) contact(B[i], B[j]); B.forEach(walls); }
      for (const o of B) { o.vx = (o.x - o.px) / h; o.vy = (o.y - o.py) / h; const v = Math.hypot(o.vx, o.vy), f = v > VMAX ? VMAX / v : v < 1.5 ? 0.9 : 0.999; o.vx *= f; o.vy *= f; o.a += o.vx * h / o.r; }
    }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const p = B[i], q = B[j]; if (p.k !== q.k || p.gone || q.gone || p.t < 0.05 || q.t < 0.05) continue;
      if (Math.hypot(p.x - q.x, p.y - q.y) > p.r + q.r + 0.25) continue;
      p.gone = q.gone = true; const x = (p.x + q.x) / 2, y = (p.y + q.y) / 2, k = p.k + 1; S.score += pts(k); S.top = Math.max(S.top, Math.min(k, LAST)); out.push({ k, x, y });
      if (k <= LAST) { const o = body(S, x, y, k, Math.min(p.r, q.r)); o.vx = (p.vx + q.vx) / 2; o.vy = (p.vy + q.vy) / 2; o.a = p.a; B.push(o); }
    }
    if (out.length) S.b = B.filter((o) => !o.gone);
    for (const o of S.b) { o.o = o.t > 1 && o.y - o.r < LINE ? o.o + DT : 0; if (o.o > WAIT) S.over = true; }
    return out;
  }
  const still = (S) => S.b.every((o) => o.t > 0.4 && Math.abs(o.vx) + Math.abs(o.vy) < 1.2 && !o.o && o.r === R[o.k]);
  const pack = (S) => ({ b: S.b.map((o) => [o.k, +o.x.toFixed(2), +o.y.toFixed(2), +o.a.toFixed(2)]), cur: S.cur, next: S.next, score: S.score, top: S.top, over: S.over });
  function unpack(x) {
    const int = (n, m) => Number.isInteger(n) && n >= 0 && n <= m;
    if (!x || !Array.isArray(x.b) || x.b.length > 300 || !int(x.cur, 4) || !int(x.next, 4) || !int(x.score, 1e9) || !int(x.top, LAST)) return null;
    if (!x.b.every((o) => Array.isArray(o) && int(o[0], LAST) && o.slice(1, 4).every(Number.isFinite) && o[1] >= 0 && o[1] <= W && o[2] >= -60 && o[2] <= H)) return null;
    const S = { b: [], cur: x.cur, next: x.next, score: x.score, top: x.top, over: !!x.over, id: 1 };
    S.b = x.b.map((o) => { const n = body(S, o[1], o[2], o[0], R[o[0]]); n.a = o[3]; n.t = 1; return n; }); return S;
  }
  root.FruitEngine = { W, H, LINE, TOP, R, LAST, DT, pts, create, clampX, drop, step, still, pack, unpack };
})(typeof window !== 'undefined' ? window : globalThis);
