/* Reasoning and Aptitude Practice: the small pictures (a row of seats, a way on the map, a family tree, clocks). RSN_DRAW(pic) -> an SVG element.
   Colours come from the page (classes in index.html), so the same picture works in light, in dark and on paper. The sentences beside it say the same, so screen readers skip it. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', up = new Set(['f', 'm']), down = new Set(['s', 'd']), man = new Set(['f', 's', 'b', 'h']);
  const node = (tag, a, text) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (text !== undefined) e.textContent = text; return e; };
  const svg = (w, h, max) => { const s = node('svg', { viewBox: `0 0 ${w} ${h}`, class: 'rp-pic', 'aria-hidden': 'true', focusable: 'false' }); s.style.maxWidth = (max || w) + 'px'; return s; };
  const text = (s, x, y, t, c) => s.appendChild(node('text', { x, y, class: c || '' }, t)), line = (s, x1, y1, x2, y2, c) => s.appendChild(node('line', { x1, y1, x2, y2, class: c || '' }));

  /* seats in a row; left is always left, also in Urdu */
  function row(p) {
    const n = p.o.length, c = 46, w = n * c + 12, s = svg(w, 84);
    p.o.forEach((name, i) => { s.appendChild(node('rect', { x: 6 + i * c + 3, y: 4, width: c - 6, height: 44, rx: 9, class: i === p.hit ? 'hit' : '' })); if (name) text(s, 6 + i * c + c / 2, 27, name, i === p.hit ? 'big on' : 'big'); });
    text(s, 9, 66, p.left, 'side from'); text(s, w - 9, 66, p.right, 'side till'); return s;
  }
  /* the way: start = open ring, end = full dot, the straight way between them dashed; north is up */
  function walk(p) {
    const D = [[0, -1], [1, 0], [0, 1], [-1, 0]], pts = [[0, 0]]; let d = p.s / 2; p.legs.forEach(([turn, m]) => { d = (((d + turn / 2) % 4) + 4) % 4; const [x, y] = pts[pts.length - 1]; pts.push([x + D[d][0] * m, y + D[d][1] * m]); });
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.min(230 / Math.max(x1 - x0, 1), 170 / Math.max(y1 - y0, 1), 4), W = Math.max((x1 - x0) * k, 40), H = Math.max((y1 - y0) * k, 40), mx = 48, my = 34, s = svg(W + 2 * mx + 58, H + 2 * my), at = ([x, y]) => [mx + (x - x0) * k + (W - (x1 - x0) * k) / 2, my + (y - y0) * k + (H - (y1 - y0) * k) / 2];
    const a = at(pts[0]), z = at(pts[pts.length - 1]); if (a[0] !== z[0] || a[1] !== z[1]) line(s, a[0], a[1], z[0], z[1], 'dash');
    pts.slice(1).forEach((q, i) => {
      const [ax, ay] = at(pts[i]), [bx, by] = at(q), dx = Math.sign(bx - ax), dy = Math.sign(by - ay), mxx = (ax + bx) / 2, myy = (ay + by) / 2; line(s, ax, ay, bx, by, 'way'); s.appendChild(node('path', { d: dx ? `M${mxx - 5 * dx} ${myy - 6}l${9 * dx} 6l${-9 * dx} 6z` : `M${mxx - 6} ${myy - 5 * dy}l6 ${9 * dy}l6 ${-9 * dy}z`, class: 'arrow' }));
      /* the number stands on the side that is farther from the dashed line */
      const o = dx ? [0, -15] : [21, 0], off = (k) => Math.abs((z[0] - a[0]) * (myy + k * o[1] - a[1]) - (z[1] - a[1]) * (mxx + k * o[0] - a[0])), k = off(-1) > off(1) ? -1 : 1; text(s, mxx + k * o[0], myy + k * o[1], p.legs[i][1], 'halo');
    });
    s.appendChild(node('circle', { cx: a[0], cy: a[1], r: 6, class: 'start' })); s.appendChild(node('circle', { cx: z[0], cy: z[1], r: 6, class: 'end' }));
    const cx = W + 2 * mx + 20; line(s, cx, 46, cx, 14, 'way thin'); s.appendChild(node('path', { d: `M${cx - 6} 20l6 -11l6 11z`, class: 'arrow' })); const N = text(s, cx, 60, p.D[0], ''); if (String(p.D[0]).length > 5) { N.setAttribute('textLength', 62); N.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } return s;
  }
  /* the family: older people above, a man is a square, a woman a circle, a broken line = the sentences do not say, brothers and sisters under one bracket, a couple with a double line */
  function tree(p) {
    const n = p.who.length, R = 19, X = [0], Y = [0]; for (let i = 1; i < n; i++) { const c = p.path[i - 1], v = up.has(c) ? -1 : down.has(c) ? 1 : 0; X.push(X[i - 1] + (v ? 46 : 74)); Y.push(Y[i - 1] + v); }
    const top = Math.min(...Y), h = Math.max(...Y) - top, s = svg(X[n - 1] + 2 * R + 28, h * 78 + 2 * R + 34), at = (i) => [X[i] + R + 14, (Y[i] - top) * 78 + R + 22];
    for (let i = 1; i < n; i++) {
      const c = p.path[i - 1], [ax, ay] = at(i - 1), [bx, by] = at(i);
      if (c === 'h' || c === 'w') { line(s, ax, ay - 3, bx, by - 3, 'tie'); line(s, ax, ay + 3, bx, by + 3, 'tie'); }
      else if (c === 'b' || c === 'z') s.appendChild(node('path', { d: `M${ax} ${ay - R}v-11H${bx}v11`, class: 'tie' }));
      else { const y = (ay + by) / 2; s.appendChild(node('path', { d: `M${ax} ${ay}V${y}H${bx}V${by}`, class: 'tie' })); }
    }
    p.who.forEach((name, i) => { const [x, y] = at(i), male = i ? man.has(p.path[i - 1]) : p.man, on = name === p.x || name === p.y ? 'hit' : ''; s.appendChild(male === null || male === undefined ? node('rect', { x: x - R, y: y - R, width: 2 * R, height: 2 * R, rx: 12, class: on + ' any' }) : male ? node('rect', { x: x - R, y: y - R, width: 2 * R, height: 2 * R, rx: 4, class: on }) : node('circle', { cx: x, cy: y, r: R + 1, class: 'who ' + on })); text(s, x, y + 1, name, on ? 'big on' : 'big'); });
    return s;
  }
  /* a clock face without numbers but with a longer stroke at 12, 3, 6 and 9 */
  function face(s, cx, cy, r, h, m, flip, arc) {
    const pt = (deg, l) => { const a = ((deg - 90) * Math.PI) / 180, x = Math.cos(a) * l; return [cx + (flip ? -x : x), cy + Math.sin(a) * l]; }; s.appendChild(node('circle', { cx, cy, r, class: 'face' }));
    for (let i = 0; i < 12; i++) { const [a, b] = pt(i * 30, r - 4), [c, d] = pt(i * 30, r - (i % 3 ? 9 : 14)); line(s, a, b, c, d, i % 3 ? 'tick' : 'tick long'); }
    const H = ((h % 12) * 30 + m / 2) % 360, M = m * 6; if (arc) { let a = Math.min(H, M), b = Math.max(H, M); if (b - a > 180) [a, b] = [b, a + 360]; if (b > a) { const [x1, y1] = pt(a, r * 0.36), [x2, y2] = pt(b, r * 0.36); s.appendChild(b - a === 180 ? node('path', { d: `M${x1} ${y1}A${r * 0.36} ${r * 0.36} 0 0 1 ${x2} ${y2}`, class: 'arc' }) : node('path', { d: `M${cx} ${cy}L${x1} ${y1}A${r * 0.36} ${r * 0.36} 0 0 1 ${x2} ${y2}Z`, class: 'arc' })); } }
    const [hx, hy] = pt(H, r * 0.52), [mx, my] = pt(M, r * 0.8); line(s, cx, cy, hx, hy, 'hour'); line(s, cx, cy, mx, my, 'minute'); s.appendChild(node('circle', { cx, cy, r: 4, class: 'end' }));
  }
  const clock = (p) => { const s = svg(150, 150); face(s, 75, 75, 68, p.h, p.m, false, true); return s; };
  /* what the mirror shows (left) and the real clock (right) */
  function mirror(p) { const s = svg(270, 138), real = (720 - ((p.h % 12) * 60 + p.m)) % 720, show = (h, m) => (h || 12) + ':' + String(m).padStart(2, '0'); face(s, 62, 58, 54, p.h, p.m, false); face(s, 208, 58, 54, Math.floor(real / 60), real % 60, false); line(s, 135, 4, 135, 132, 'dash'); text(s, 62, 127, show(p.h % 12, p.m), ''); text(s, 208, 127, show(Math.floor(real / 60), real % 60), ''); return s; }
  const ALL = { row, walk, tree, clock, mirror };
  root.RSN_DRAW = (p) => ALL[p.t](p);
})(window);
