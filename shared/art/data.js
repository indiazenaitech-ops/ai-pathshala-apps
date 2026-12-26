/* The drawings of the tools in "data". What g can do: shared/art.js. */
EDU_ART.add({
  'ab-test-calculator': function (g) {
    var u = g.loop(8), k = Math.min(1, u * 12, (1 - u) * 10), f = g.ease(u / .5), i, w = g.ease((u - .22) / .08) * k;
    [[-.46, 'A', .42], [.46, 'B', .82]].forEach(function (c, j) { var H = 1.02 * c[2] * f; g.box(c[0], .28, .74, 1.16, .08, { w: .045, hi: j && w > .5, fill: .05 }).box(c[0], .81 - H / 2, .62, H, .03, { fill: j ? .4 : .25, hi: j, w: .02, a: k }).text(c[1], c[0], .28, .46, { hi: j }); });
    g.ring(0, -.8, .06, { w: .04 }).line(0, -.72, 0, -.6, { a: .4 }).line(-.46, -.34, -.46, -.6, .46, -.6, .46, -.34, { a: .4 });
    for (i = 0; i < 6; i++) { var d = i % 2 ? .46 : -.46; g.spark([0, -.74, 0, -.6, d, -.6, d, -.34], g.loop(4, i / 6), .04); }
    g.line(.64, -.72, .72, -.62, .87, -.84, { hi: 1, w: .06, a: w });
  },
  'chart-maker': function (g) {
    var i, a = -1.5708, v = [.45, .25, .3], e = g.wave(8) * .12, H = [], p = [];
    v[0] += e; v[1] -= e / 2; v[2] -= e / 2; v.forEach(function (s, i) { var b = a + s * 6.2832, m = (a + b) / 2, x = -.44 + .05 * Math.cos(m), y = -.42 + .05 * Math.sin(m); g.x.beginPath(); g.x.arc(x, y, .4, a, b); g.x.arc(x, y, .2, b, a, true); g.x.closePath(); g.done({ hi: !i, fill: [.6, .15, .32][i], w: .03 }); a = b; });
    for (i = 0; i < 5; i++) { H[i] = .28 + .1 * i + .12 * Math.sin(g.t * 1.5708 + i * 1.9); g.box(-.66 + i * .33, .84 - H[i] / 2, .22, H[i], .03, { fill: .25, w: .035 }); p.push(-.66 + i * .33, .66 - H[i] - (i > 2 ? .22 : .04)); }
    g.line(-.86, .86, .86, .86, { w: .045 }).line(p, { hi: 1, w: .045 }); for (i = 0; i < 10; i += 2) g.disc(p[i], p[i + 1], .05, { hi: 1 });
  },
  'data-cleaning-lab': function (g) {
    var u = g.loop(7), x = g.mix(-.68, .68, g.ease(u / .8)), k = 1 - g.ease((u - .9) / .1), i, r, c;
    for (i = 0; i < 20; i++) { c = i % 5; r = i / 5 | 0; var X = -.68 + c * .34, Y = -.62 + r * .4, t = g.ease((x - X) * 5 + .3 + u * u * 1.2) * k, m = 1 - t, a = g.rnd(i) - .5, b = g.rnd(i + 40) - .5; g.at(X + a * .14 * m, Y + b * .2 * m, a * 1.8 * m, 1, function () { if (g.rnd(i + 9) > .72) g.line(-.07, -.07, .07, .07, { a: m * .8, w: .035 }).line(-.07, .07, .07, -.07, { a: m * .8, w: .035 }).box(0, 0, .22, .18, .03, { a: t, fill: .3 }); else g.box(0, 0, .22 + b * .16 * m, .18 + a * .1 * m, .03, { fill: .08 + .22 * t }); }); }
    g.at(x * .88, .1, .11 * Math.sin(g.t * 6.2832), 1, function () { var o = { hi: 1, w: .045, a: Math.min(1, u * 12, (.86 - u) * 14) }; g.line(0, -.9, 0, .28, o).poly(-.1, .28, .1, .28, .22, .68, -.22, .68, { hi: 1, w: .045, a: o.a, fill: .35 }).line(-.05, .4, -.09, .66, { hi: 1, w: .025, a: o.a }).line(.05, .4, .09, .66, { hi: 1, w: .025, a: o.a }); });
  },
  'csv-data-explorer': function (g) {
    var a = g.t * .7854 - .6, x = .34 * Math.cos(a) - .06, y = .26 * Math.sin(a) - .08, i, j, h;
    for (i = 0; i < 4; i++) for (j = 0; j < 5; j++) g.box(-.66 + i * .44, -.7 + j * .35, .36, .24, .03, { a: j ? .4 : .8, fill: j ? .04 : .4, w: .025 });
    g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.x.globalAlpha = 1; g.x.beginPath(); g.x.arc(x, y, .46, 0, 6.2832); g.x.fill(); g.x.restore();
    for (i = 0; i < 5; i++) { h = .12 + .34 * Math.abs(Math.sin(i * 1.3 + .5 + a / 2)); g.box(x - .26 + i * .13, y + .24 - h / 2, .09, h, .015, { hi: 1, fill: .6, w: .02 }); } g.line(x - .34, y + .26, x + .34, y + .26, { hi: 1 });
    g.ring(x, y, .46, { hi: 1, w: .055, fill: .05 }).line(x + .34, y + .34, x + .52, y + .52, { hi: 1, w: .1 });
  },
  'csv-join-merge': function (g) {
    var u = g.ease(g.wave(6, .32) * 1.5 - .25), d = g.mix(.2, 0, u), i;
    [-1, 1].forEach(function (m) { var x = m * d; g.line(x + m * .14, -.5, x + m * .72, -.5, x + m * .72, .8, x + m * .14, .8, { w: .04 }).line(x + m * .43, -.5, x + m * .43, .8, { a: .5 }); for (i = 0; i < 4; i++) { var y = -.32 + i * .32; if (i) g.line(x + m * .16, y - .16, x + m * .72, y - .16, { a: .5 }); g.disc(x + m * .28, y, .035, { a: .8 }).disc(x + m * .575, y, .035, { a: .8 }); }
      g.box(x, .15, .28, 1.3, .04, { hi: 1, w: .04, fill: .1 + .1 * u }); for (i = 0; i < 4; i++) g.line(x - .06, -.32 + i * .32, x + .06, -.32 + i * .32, { hi: 1, w: .06 }); });
    g.at(0, -.74, 0, 1, function () { g.ring(-.15, 0, .1, { hi: 1, w: .05 }).line(-.05, 0, .25, 0, .25, .09, { hi: 1, w: .05 }).line(.14, 0, .14, .07, { hi: 1, w: .05 }); });
  },
  'json-csv-converter': function (g) {
    var i, j, u, y;
    [-1, 1].forEach(function (m) { var c = -.52, o = function (a, b) { return [c + m * a, b]; }, x = g.x, q = function (a, b, d, e) { x.quadraticCurveTo(c + m * a, b, c + m * d, e); }; x.beginPath(); x.moveTo(c + m * .2, -.66); q(.3, -.66, .3, -.52); x.lineTo(c + m * .3, -.16); q(.3, 0, .4, 0); q(.3, 0, .3, .16); x.lineTo(c + m * .3, .52); q(.3, .66, .2, .66); g.done({ w: .07 }); });
    g.box(.52, 0, .74, 1.3, .05, { w: .045 }).line(.52, -.65, .52, .65, { w: .03 }); for (j = 0; j < 4; j++) { y = -.49 + j * .325; if (j) g.line(.15, y - .165, .89, y - .165, { w: .03 }); }
    g.box(.52, -.49, .74, .32, .04, { w: 0, fill: .35 });
    for (i = 0; i < 4; i++) { u = g.ease(g.loop(4, i * .25) * 1.7 - .15); var a = Math.min(1, u * 8, (1 - u) * 8); y = -.49 + i * .325; g.box(g.mix(-.52, i % 2 ? .7 : .34, u), g.mix(-.3 + i * .2, y, u), .19, .13, .04, { hi: 1, fill: .7, a: a }); g.box(i % 2 ? .705 : .335, y, .27, .22, .02, { hi: 1, w: 0, fill: .75 * g.ease((u - .85) * 8) * (1 - g.ease((g.loop(4, i * .25) - .9) * 10)) + .001 }).disc(-.62, -.3 + i * .2, .04, { a: .8 }).line(-.5, -.3 + i * .2, -.4, -.3 + i * .2, { a: .8, w: .05 }); }
  },
  'pivot-table-maker': function (g) {
    var u = g.ease(g.wave(7, .37) * 1.6 - .3), a = -1.5708 * (1 - u), X = -.63, Y = -.63, i, j, S = .4;
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) g.box(X + (i + 1) * S + .06, Y + (j + 1) * S + .06, .33, .33, .04, { fill: .08 + .5 * g.rnd(i * 3 + j + 2) * (.55 + .45 * Math.sin(g.t * .8976 + i + j * 2)), w: .03, a: 1 - 1.6 * u * (1 - u) });
    g.box(X, Y, .3, .3, .04, { w: .04, fill: .3 }); g.at(X, Y, 1.5708 + a, 1, function () { for (i = 1; i < 4; i++) g.box(i * S + .06, 0, .33, .26, .05, { hi: 1, fill: .6, w: .035 }); });
  },
  'sampling-lab': function (g) {
    var N = [1, 2, 4, 5, 4, 2, 1], q = [], i, c, k = 0, u = g.loop(9), n = 19, f = 1 - g.ease((u - .93) / .07), S = .22, T;
    for (i = 0; i < 5; i++) for (c = 0; c < 7; c++) if (N[c] > i) q.push([c, i, g.rnd(c * 7 + i) * .5 + i]); q.sort(function (a, b) { return a[2] - b[2]; });
    g.line(-.62, -.88, -.62, -.62, -.12, -.36, -.12, -.24, { w: .045 }).line(.62, -.88, .62, -.62, .12, -.36, .12, -.24, { w: .045 }); for (i = 0; i < 12; i++) g.disc(-.44 + (i % 5) * .2 + (i > 4) * .1 - (i > 8) * .1 + .02 * Math.sin(g.t * 2.0944 + i), -.78 + (i > 4) * .15 + (i > 8) * .15, .045, { a: .8 });
    q.forEach(function (p, i) { T = Math.max(0, Math.min(1, (u * 2.4 - i / n * .9) / .16)); if (T <= 0) return; var x = (p[0] - 3) * S, y = .78 - p[1] * .19; g.disc(g.mix(0, x, g.ease(T * 1.4)), g.mix(-.3, y, T * T), .08, { hi: T < 1, a: f * (T < 1 ? 1 : .85) }); });
    g.line(-.88, .89, .88, .89, { w: .04 }).curve(function (v) { var x = v * 2 - 1; return [x * .86, .84 - 1.05 * Math.exp(-x * x * 5.2)]; }, { hi: 1, w: .035, a: .35 + .55 * g.ease((u - .35) * 5) * f });
  }
});
