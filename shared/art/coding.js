/* The drawings of the tools in "coding". What g can do: shared/art.js. */
EDU_ART.add({
  'logic-gates': function (g) {
    var s = g.steps(4, 1.3), a = s[0] >> 1, b = s[0] & 1, on = a & b, u = g.ease(s[1] * 1.6);
    g.line(-.85, -.28, -.3, -.28, { a: a ? 1 : .45, hi: a }).line(-.85, .28, -.3, .28, { a: b ? 1 : .45, hi: b });
    g.x.beginPath(); g.x.moveTo(-.3, -.5); g.x.lineTo(.02, -.5); g.x.arc(.02, 0, .5, -1.5708, 1.5708); g.x.lineTo(-.3, .5); g.x.closePath(); g.done({ w: .045, fill: .1 });
    g.line(.52, 0, .72, 0, { a: on ? 1 : .45, hi: on }).ring(.8, 0, .09, { hi: on, fill: on ? .9 : .05 });
    if (a) g.spark([-.85, -.28, -.3, -.28], u); if (b) g.spark([-.85, .28, -.3, .28], u);
    g.text(a ? '1' : '0', -.72, -.5, .26, { hi: a }).text(b ? '1' : '0', -.72, .52, .26, { hi: b });
  },
  'turtle-coding': function (g) {
    var p = [], i, n = 14, a = -1.57, x = 0, y = 0, l = .12; for (i = 0; i < n; i++) { p.push(x, y); x += Math.cos(a) * l; y += Math.sin(a) * l; a += 1.5708; l += .1; } var u = g.loop(8) * 1.25, q = g.trace(p, 1, { a: .2, w: .02 }); q = g.trace(p, u, { hi: 1, w: .035 });
    g.at(q[0], q[1], q[2], 1, function () { g.oval(0, 0, .14, .11, { fill: .5 }).disc(.18, 0, .045, { hi: 1 }).line(-.02, -.1, .02, .1, { w: .015 }); [[.1, .12], [.1, -.12], [-.1, .12], [-.1, -.12]].forEach(function (f) { g.disc(f[0], f[1], .03); }); });
  },
  'flowchart-maker': function (g) {
    var P = [0, -.76, 0, .06, .68, .06, .68, -.42, 0, -.42, 0, .06, -.6, .06, -.6, .7, .5, .7], s = g.loop(8), p, d, b;
    g.box(0, -.76, .62, .26, .13, { w: .04, fill: .15 }).line(0, -.63, 0, -.22, { w: .035 }).poly(0, -.22, .36, .06, 0, .34, -.36, .06, { w: .045, fill: .1 });
    g.line(.36, .06, .68, .06, .68, -.42, .08, -.42, { w: .035 }).line(.16, -.5, .06, -.42, .16, -.34, { w: .035 }).line(-.36, .06, -.6, .06, -.6, .5, { w: .035 }).line(-.68, .42, -.6, .52, -.52, .42, { w: .035 });
    g.box(-.46, .7, .72, .32, .04, { w: .04, fill: .15 }).text('?', 0, .05, .3);
    d = Math.min(1, s / .9); b = 1 - g.ease((s - .9) / .1); p = g.trace(P, d, null); if (Math.abs(p[0]) + Math.abs(p[1] - .06) < .3) g.poly(0, -.22, .36, .06, 0, .34, -.36, .06, { hi: 1, w: .045, a: b }); g.disc(p[0], p[1], .065, { hi: 1, a: b * Math.min(1, s * 12) });
    g.box(.5, .7, .5, .32, .04, { a: .6, w: .035 }).line(-.1, .7, .25, .7, { a: .6, w: .035 });
  },
  'pathfinding-visualizer': function (g) {
    var M = ['...#...', '.#.#.#.', '.#...#.', '.####..', '...#..#', '.#...#.', '.#.#...'], q = [[0, 6, -1]], seen = { 42: 1 }, n, i, S = .245, u = g.loop(6), f = 1 - g.ease((u - .93) / .07), goal, D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (n = 0; n < q.length; n++) { if (q[n][0] === 6 && q[n][1] === 0) goal = n; D.forEach(function (d) { var x = q[n][0] + d[0], y = q[n][1] + d[1]; if (M[y] && M[y][x] === '.' && seen[x + y * 7] === undefined) { seen[x + y * 7] = 1; q.push([x, y, n]); } }); }
    var X = function (v) { return (v - 3) * S; }; for (i = 0; i < 49; i++) if (M[i / 7 | 0][i % 7] === '#') g.box(X(i % 7), X(i / 7 | 0), .21, .21, .03, { fill: .5, w: .03 });
    q.forEach(function (c, i) { var k = g.ease(u / .3 * q.length - i) * f; g.disc(X(c[0]), X(c[1]), .022 + .022 * k, { a: .25 + .45 * k }); });
    for (i = [], n = goal; n >= 0; n = q[n][2]) i.unshift(X(q[n][0]), X(q[n][1])); g.trace(i, (u - .3) / .3, { hi: 1, w: .075, a: u > .3 ? f : 0 });
    g.disc(X(0), X(6), .075, { hi: 1 }).ring(X(6), X(0), .08, { hi: 1, w: .04 }).disc(X(6), X(0), .03, { hi: 1 });
  },
  'number-systems': function (g) {
    var s = g.steps(16, .9), n = (s[0] + 8) % 16, u = g.ease(s[1] * 4), o = (n + 15) % 16, i, on, was, k;
    g.text(String(n), -.4, -.42, .66, { hi: 1 }).text(n.toString(16).toUpperCase(), .52, -.42, .5).line(.12, -.62, .12, -.2, { a: .4 });
    for (i = 0; i < 4; i++) { on = n >> 3 - i & 1; was = o >> 3 - i & 1; k = g.mix(was, on, u); var x = -.66 + i * .44; g.box(x, .3, .28, .56, .14, { w: .04, fill: .08 + .35 * k, hi: k > .5 }).disc(x, .44 - .28 * k, .095, { hi: k > .5 }).text(on ? '1' : '0', x, .76, .26, { hi: on, a: on ? 1 : .7 }); }
  },
  'python-playground': function (g) {
    var p = [], i, x, y, r, h, u = g.t * 3.1416;
    g.box(0, 0, 1.76, 1.5, .1, { w: .04, fill: .05 }).line(-.88, -.48, .88, -.48, { a: .6 }); [-.72, -.58, -.44].forEach(function (x) { g.disc(x, -.615, .035); });
    g.line(-.7, -.3, -.56, -.18, -.7, -.06, { hi: 1, w: .05 }).line(-.46, -.3, -.32, -.18, -.46, -.06, { hi: 1, w: .05 }).line(-.14, -.06, .06, -.06, { hi: 1, w: .05, a: .25 + .75 * g.wave(1.5) });
    for (i = 0; i <= 80; i++) { x = i <= 40 ? i / 40 : 2 - i / 40; r = (i <= 40 ? -1 : 1) * .085 * Math.min(1, x * 5, .55 + (1 - x) * 6); y = x * 12.566 - u; h = Math.atan(1.55 * Math.cos(y)); p.push(-.68 + 1.14 * x - r * Math.sin(h), .36 + .16 * Math.sin(y) + r * Math.cos(h)); } h = [.46, .36 + .16 * Math.sin(-u)]; g.poly(p, { w: .035, fill: .35 });
    g.oval(h[0] + .12, h[1], .13, .1, { w: .035, fill: .35 }).disc(h[0] + .15, h[1] - .03, .03, { hi: 1 }).line(h[0] + .25, h[1], h[0] + .25 + .1 * g.wave(1), h[1], { hi: 1, w: .03 });
  },
  'sorting-visualizer': function (g) {
    var a = [5, 2, 6, 1, 4, 3], h = [], i, j, u = g.loop(9), n, k, w, q, X = function (i) { return -.7 + i * .28; }, b = a.slice(); for (i = 0; i < 6; i++) for (j = 0; j < 5 - i; j++) if (b[j] > b[j + 1]) { h.push(j); k = b[j]; b[j] = b[j + 1]; b[j + 1] = k; }
    q = Math.min(h.length, u / .84 * h.length); n = Math.floor(q); w = g.ease((q - n) * 1.4 - .2); for (i = 0; i < n; i++) { k = a[h[i]]; a[h[i]] = a[h[i] + 1]; a[h[i] + 1] = k; } k = u > .92 ? g.ease((u - .92) / .08) : 0;
    a.forEach(function (v, i) { var on = n < h.length && (i === h[n] || i === h[n] + 1), x = X(i) + (on ? (i === h[n] ? 1 : -1) * .28 * w : 0), H = .2 + (k ? g.mix(v, [5, 2, 6, 1, 4, 3][i], k) : v) * .205; g.box(x, .72 - H / 2, .2, H, .03, { hi: on, fill: on ? .35 : .15, w: .035, a: on && i !== h[n] ? .6 : 1 }); });
    if (n < h.length) { var m = (X(h[n]) + X(h[n] + 1)) / 2; g.line(m - .14, .84, m + .14, .84, { hi: 1, w: .035 }).line(m - .08, .78, m - .15, .84, m - .08, .9, { hi: 1 }).line(m + .08, .78, m + .15, .84, m + .08, .9, { hi: 1 }); } else g.line(-.12, .8, -.03, .89, .14, .76, { hi: 1, w: .05, a: 1 - k });
  },
  'sql-playground': function (g) {
    var u = g.loop(6), s = g.ease(u / .22), o = g.ease((u - .2) / .2), k = Math.min(1, u * 14) * (1 - g.ease((u - .9) / .1)), y = -.66 + .58 * s, x = -.42 + .92 * o;
    g.oval(-.44, -.66, .44, .16, { w: .045, fill: .12 }); [-.24, .2, .64].forEach(function (y) { g.x.beginPath(); g.x.ellipse(-.44, y, .44, .16, 0, 0, 3.1416); g.done({ w: .04 }); }); g.line(-.88, -.66, -.88, .64, { w: .045 }).line(0, -.66, 0, .64, { w: .045 });
    g.x.beginPath(); g.x.ellipse(-.44, y, .44, .16, 0, 0, 3.1416); g.done({ hi: 1, w: .06, a: k });
    g.clip(.53, .1, .94, .6, function () { g.box(x, .1, .8, .34, .05, { hi: 1, w: .045, fill: .2, a: k }); [-.25, 0, .25].forEach(function (d) { g.disc(x + d, .1, .05, { hi: 1, a: k }); }); });
    g.ring(.42, -.56, .2, { w: .05 }).line(.57, -.41, .74, -.24, { w: .07 }).line(.14, .5, .84, .5, { a: .35, w: .04 }).line(.14, .66, .84, .66, { a: .35, w: .04 });
  },
  'html-playground': function (g) {
    var x = g.mix(-.62, .62, g.wave(7, .36));
    g.box(0, 0, 1.76, 1.6, .1, { w: .045, fill: .04 }).line(-.88, -.5, .88, -.5, { w: .03 }); [-.72, -.58, -.44].forEach(function (x) { g.disc(x, -.65, .035); });
    g.clip((x - .88) / 2, .15, x + .88, 1.24, function () { g.line(-.5, -.22, -.72, .14, -.5, .5, { w: .08 }).line(.12, -.32, -.12, .6, { w: .08 }).line(.5, -.22, .72, .14, .5, .5, { w: .08 }); });
    g.clip((x + .88) / 2, .15, .88 - x, 1.24, function () { g.box(-.34, .02, .74, .74, .04, { fill: .12, w: .035 }).disc(-.5, -.16, .07).line(-.66, .32, -.44, .04, -.28, .22, -.16, .1, .02, .34, { w: .035 }).line(.2, -.26, .7, -.26, { w: .09 }).line(.2, -.04, .7, -.04, { a: .6, w: .04 }).line(.2, .14, .6, .14, { a: .6, w: .04 }).box(.38, .38, .4, .18, .09, { fill: .6 }).line(-.7, .6, .7, .6, { a: .5, w: .04 }); });
    g.line(x, -.48, x, .78, { hi: 1, w: .045 }).disc(x, .15, .075, { hi: 1 });
  }
});
EDU_ART.add({
  'morse-code': function (g) {
    /* a telegraph key sends SOS: each press leaves a dot or a dash on the paper tape, and the letters appear below it */
    var s = g.loop(8) * 8, u = (s - .35) / .2, out = 1 - g.ease((s - 7.2) / .6), code = '... --- ...', x = 0, on = 0, done = [0, 0, 0], k = 0, i, L, a, px;
    g.box(0, -.62, 1.8, .36, .06, { fill: .1, w: .04 });
    for (i = 0; i < code.length; i++) {
      if (code[i] === ' ') { done[k++] = g.ease((u - x + 1) / 2); x += 2; continue; }
      L = code[i] === '-' ? 3 : 1; a = Math.max(0, Math.min(1, (u - x) / L)); if (u >= x && u < x + L) on = 1;
      if (a > 0) { px = -.79 + x * .0585; if (L === 1) g.disc(px + .029, -.62, .034, { hi: 1, a: out }); else g.line(px + .03, -.62, px + .03 + .116 * a, -.62, { hi: 1, w: .066, a: out }); }
      x += L + 1;
    }
    done[2] = g.ease((u - x + 1) / 2);
    ['S', 'O', 'S'].forEach(function (c, j) { if (done[j] * out > .01) g.text(c, [-.57, 0, .57][j], -.2, .34, { a: done[j] * out }); });
    /* the key: base, pivot, lever with its knob; it tilts by a few degrees */
    var dip = 0; if (on) dip = 1; else { x = 0; for (i = 0; i < code.length; i++) { if (code[i] === ' ') { x += 2; continue; } L = code[i] === '-' ? 3 : 1; if (u >= x + L && u < x + L + .5) dip = 1 - (u - x - L) / .5; if (u < x && u > x - .3) dip = Math.max(dip, 1 - (x - u) / .3); x += L + 1; } }
    var y = .1 * dip; g.line(-.86, .84, .86, .84, { w: .06 }).line(-.2, .84, -.2, .52, { w: .055 }).line(-.8, .5 - y * .7, .5, .5 + y, { w: .055 }).line(-.7, .84, -.7, .72, { w: .05, a: .6 }).line(.5, .84, .5, .74, { w: .06, a: .7 });
    g.line(.5, .5 + y, .5, .38 + y, { w: .05 }).box(.5, .32 + y, .42, .12, .06, { hi: 1, fill: .35, w: .045 }).disc(-.2, .5, .05, { hi: 1 });
    if (dip > .02) { g.line(.8, .22, .87, .16, { hi: 1, a: dip, w: .04 }).line(.82, .34, .91, .33, { hi: 1, a: dip, w: .04 }).line(.2, .22, .13, .16, { hi: 1, a: dip, w: .04 }).line(.18, .34, .09, .33, { hi: 1, a: dip, w: .04 }); }
  }
});
