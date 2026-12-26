/* The drawings of the tools in "learn-ai". What g can do: shared/art.js. */
EDU_ART.add({
  'ai-basics-quiz': function (g) {
    var s = g.steps(4, 1.9), k = [1, 2, 0, 3][s[0]], on = g.ease((s[1] - .12) * 6) * g.ease((1 - s[1]) * 7), i, j;
    for (i = -1; i < 2; i++) for (j = -1; j < 2; j += 2) g.line(i * .17, j * .32, i * .17, j * .44).line(j * .32, i * .17, j * .44, i * .17);
    g.box(0, 0, .64, .64, .1, { w: .045, fill: .12 }).text('?', 0, 0, .5, { a: 1 - on }); if (on > .02) g.trace([-.16, .01, -.04, .14, .18, -.14], on, { hi: 1, w: .07 });
    ['A', 'B', 'C', 'D'].forEach(function (c, n) { var x = n % 2 ? .65 : -.65, y = n > 1 ? .65 : -.65, h = n === k ? on : 0; g.box(x, y, .46, .46, .14, { w: .04, fill: .06 }); if (h) g.box(x, y, .46, .46, .14, { hi: 1, a: h, w: .05, fill: .3 }); g.text(c, x, y, .32, { hi: h > .5 }); });
  },
  'ai-dictionary': function (g) {
    var u = g.ease(g.loop(5) * 1.5), c = Math.cos(3.1416 * u), h = Math.sin(3.1416 * u), i, r = .3 + .05 * g.wave(2.5), x = g.x;
    [-1, 1].forEach(function (d) { g.poly(0, .8, d * .42, .66, d * .86, .72, d * .86, -.1, d * .42, -.16, 0, -.02, { w: .045, fill: .1 }); });
    g.text('A', -.45, .28, .52).text('अ', .45, .28, .5); if (h > .02) g.poly(0, .8, c * .86, .72 - h * .2, c * .86, -.1 - h * .2, 0, -.02, { hi: 1, fill: .12, w: .03, a: Math.min(1, h * 3) });
    x.beginPath(); x.moveTo(0, -.56 - r); for (i = 1; i < 5; i++) x.quadraticCurveTo(0, -.56, Math.sin(i * 1.5708) * r, -.56 - Math.cos(i * 1.5708) * r); g.done({ hi: 1, fill: .5 });
    g.disc(-.5, -.6 + .06 * g.wave(3), .04).disc(.5, -.52 - .06 * g.wave(4), .04).disc(.34, -.8, .03).disc(-.32, -.38, .03);
  },
  'ai-ethics-dilemmas': function (g) {
    var a = .24 * Math.sin(6.2832 * (g.t / 6 - .15)), i;
    g.line(0, -.72, 0, .74, { w: .05 }).line(-.34, .8, .34, .8, { w: .06 }).disc(0, -.76, .06, { hi: 1 }); var X = .58 * Math.cos(a), Y = .58 * Math.sin(a); g.line(-X, -.6 - Y, X, -.6 + Y, { w: .055, hi: 1 });
    [-1, 1].forEach(function (d) { g.at(d * X, -.6 + d * Y, 0, 1, function () {
      g.line(-.29, .74, 0, 0, .29, .74, { w: .022, a: .7 }); g.x.beginPath(); g.x.arc(0, .74, .31, 0, 3.1416); g.x.closePath(); g.done({ w: .04, fill: .2 });
      if (d < 0) { g.box(0, .52, .26, .26, .04, { w: .035, fill: .25 }); for (i = -1; i < 2; i += 2) g.line(i * .06, .33, i * .06, .37).line(-.19, .52 + i * .06, -.15, .52 + i * .06).line(.15, .52 + i * .06, .19, .52 + i * .06); }
      else { g.x.beginPath(); g.x.moveTo(0, .69); g.x.bezierCurveTo(-.3, .48, -.14, .3, 0, .43); g.x.bezierCurveTo(.14, .3, .3, .48, 0, .69); g.done({ hi: 1, fill: .55 }); }
    }); });
  },
  'ai-around-us': function (g) {
    var s = g.steps(4, 1.9), d = s[0] % 2 ? 1 : -1, u = g.ease((s[1] - .3) * 1.6), x = d * .47 * u, y = -.4 + .9 * u * u - .12 * Math.sin(3.1416 * u), i;
    g.at(x, y, 0, 1.3 - .7 * u, function () { var o = { hi: 1, w: .045, a: Math.min(1, s[1] * 8, (1 - s[1]) * 9), fill: .1 };
      if (s[0] === 0) g.box(0, 0, .42, .72, .08, o).arc(0, .02, .1, .4, 2.75, { hi: 1, a: o.a, w: .035 }).disc(-.08, -.08, .03, o).disc(.08, -.08, .03, o);
      if (s[0] === 1) { for (i = 0; i < 3; i++) g.at(0, 0, g.t * 2.2 + i * 2.0944, 1, function () { g.oval(0, -.22, .09, .16, o); }); g.disc(0, 0, .06, o); }
      if (s[0] === 2) { g.x.beginPath(); g.x.arc(0, -.1, .23, 2.6, .54); g.x.lineTo(0, .36); g.x.closePath(); g.done(o); g.ring(0, -.1, .08, o); }
      if (s[0] === 3) g.arc(0, -.08, .24, 2.2, .94, o).line(-.14, .12, -.1, .24, .1, .24, .14, .12, o).line(-.06, .33, .06, .33, o); });
    [-1, 1].forEach(function (k) { g.poly(k * .47 - .39, .2, k * .47 - .31, .86, k * .47 + .31, .86, k * .47 + .39, .2, { w: .045, fill: k === d ? .1 + .12 * u : .1 }); });
    g.box(-.47, .54, .26, .26, .04, { w: .035 }); for (i = -1; i < 2; i += 2) g.line(-.47 + i * .06, .34, -.47 + i * .06, .4).line(-.47 + i * .06, .68, -.47 + i * .06, .74).line(-.67, .54 + i * .06, -.61, .54 + i * .06).line(-.33, .54 + i * .06, -.27, .54 + i * .06);
    g.ring(.47, .54, .17, { w: .04 }).line(.35, .42, .59, .66, { w: .04 });
  },
  'ai-project-cycle': function (g) {
    var s = g.steps(5, 1.7), i, a, icon = [function (o) { g.text('?', 0, 0, .28, o); }, function (o) { g.oval(0, -.08, .1, .04, o).line(-.1, -.08, -.1, .09, o).line(.1, -.08, .1, .09, o).arc(0, .07, .1, .3, 2.84, o); },
      function (o) { g.ring(-.02, -.02, .08, o).line(.04, .04, .11, .11, o); }, function (o) { g.line(-.09, -.08, .09, 0, -.09, .08, o).disc(-.09, -.08, .035, o).disc(-.09, .08, .035, o).disc(.09, 0, .035, o); }, function (o) { g.line(-.09, .01, -.02, .08, .1, -.07, o); }];
    for (i = 0; i < 5; i++) { a = -1.5708 + i * 1.2566; g.arc(0, .04, .66, a + .4, a + .84, { w: .035, a: .6 }); g.at(.66 * Math.cos(a + .84), .04 + .66 * Math.sin(a + .84), a + .84 + 1.5708, 1, function () { g.line(-.08, -.07, 0, 0, -.08, .07, { w: .035, a: .6 }); });
      g.at(.66 * Math.cos(a), .04 + .66 * Math.sin(a), 0, 1, function () { var h = i === s[0]; g.ring(0, 0, .21, { hi: h, fill: h ? .25 : .06, w: .04 }); icon[i]({ hi: h, w: .035 }); }); }
    a = -1.5708 + (s[0] + .32 + .36 * s[1]) * 1.2566; g.disc(.66 * Math.cos(a), .04 + .66 * Math.sin(a), .045, { hi: 1, a: g.ease(Math.min(s[1], 1 - s[1]) * 6) });
    g.at(0, .04, 0, 2.3, function () { icon[s[0]]({ hi: 1, w: .024, a: g.ease(Math.min(s[1], 1 - s[1]) * 4) }); });
  },
  'chatbot-builder': function (g) {
    var u = g.loop(5), k = g.ease((u - .12) * 7) * g.ease((1 - u) * 8), r = g.ease((u - .36) * 8) * g.ease((1 - u) * 8), b = u > .9 && u < .94 ? .2 : 1, i;
    g.poly(-.5, -.88, .85, -.88, .85, -.44, .7, -.44, .72, -.26, .5, -.44, -.5, -.44, { w: .04, fill: .08 }); g.line(-.34, -.66, -.2, -.66, { w: .09, a: .6 }).line(.46, -.66, .68, -.66, { w: .09, a: .6 }).line(-.02, -.66, .26, -.66, { w: .09, a: .6 }); if (k > .02) g.line(-.02, -.66, .26, -.66, { hi: 1, a: k, w: .11 });
    g.trace([.12, -.58, .12, -.3, -.4, -.3, -.4, -.1], k, { hi: 1, w: .025, dash: [.05, .06] }); g.disc(-.4, -.06, .06, { hi: k > .9 }).line(-.4, 0, -.4, .1, { w: .04 });
    g.box(-.4, .43, .84, .64, .16, { w: .05, fill: .12 }).line(-.88, .34, -.88, .54, { w: .05 }).line(.08, .34, .08, .54, { w: .05 }); g.oval(-.58, .35, .07, .08 * b, { hi: 1, fill: .8 }).oval(-.22, .35, .07, .08 * b, { hi: 1, fill: .8 }).oval(-.4, .58, .14, .02 + .05 * r * g.wave(.7), { w: .035, fill: .3 });
    if (r > .02) g.at(.24, .62, 0, .4 + .6 * r, function () { g.poly(.06, -.32, .64, -.32, .64, .1, .22, .1, .02, .22, .06, 0, { hi: 1, a: r, fill: .14, w: .04 }); for (i = 0; i < 3; i++) g.disc(.2 + i * .15, -.11 - .04 * g.wave(1.2, -i * .2), .035, { hi: 1, a: r }); });
  },
  'kmeans-clustering': function (g) {
    var u = g.loop(7), k = g.ease(u * 2.8) * g.ease((1 - u) * 5), C = [[-.47, -.44], [.47, -.36], [-.02, .48]], S = [[.1, -.1], [.3, .3], [-.3, .1]];
    C.forEach(function (c, n) { var x = g.mix(S[n][0], c[0], k), y = g.mix(S[n][1], c[1], k), i, a, r, X, Y; g.ring(c[0], c[1], .4, { a: k * .8, w: .03, fill: .1 });
      for (i = 0; i < 6; i++) { a = i * 1.047 + n; r = .22 + .09 * g.rnd(i + n * 7); X = c[0] + r * Math.cos(a); Y = c[1] + r * Math.sin(a); g.line(x, y, X, Y, { w: .016, a: .55 * k }); if (n === 0) g.disc(X, Y, .05); else if (n === 1) g.box(X, Y, .08, .08, .01, { w: .03, fill: .3 }); else g.poly(X, Y - .055, X + .05, Y + .04, X - .05, Y + .04, { w: .03, fill: .3 }); }
      g.line(x - .08, y, x + .08, y, { hi: 1, w: .06 }).line(x, y - .08, x, y + .08, { hi: 1, w: .06 }); });
  },
  'decision-tree-builder': function (g) {
    var s = g.steps(4, 2), k = [0, 2, 1, 3][s[0]], L = [-.68, -.24, .24, .68], u = g.ease(s[1] * 1.7), f = g.ease((1 - s[1]) * 8), on = g.ease((s[1] - .5) * 8) * f, m = k < 2 ? -.46 : .46, way = [m * .37, -.45, m, -.06, L[k], .52];
    [-.46, .46].forEach(function (x, i) { g.line(x * .37, -.45, x * .78, -.2, { a: .6 }).line(L[i * 2], .6, x, -.06, L[i * 2 + 1], .6, { a: .6 }); }); g.trace(way, u, { hi: 1, w: .05, a: f });
    [[0, -.66, .24], [-.46, -.06, .18], [.46, -.06, .18]].forEach(function (d, i) { g.poly(d[0], d[1] - d[2], d[0] + d[2], d[1], d[0], d[1] + d[2], d[0] - d[2], d[1], { w: .045, fill: .1 }); if (!i) g.text('?', 0, -.66, .28, { hi: 1 }); });
    L.forEach(function (x, i) { var h = i === k && on > .5, o = { hi: h, w: .035, fill: h ? .7 : .2 }; g.box(x, .68, .36, .36, .08, { hi: h, w: .035, fill: .08 }); if (i === 0) g.ring(x, .68, .09, o); if (i === 1) g.box(x, .68, .16, .16, .01, o); if (i === 2) g.poly(x, .58, x + .1, .76, x - .1, .76, o); if (i === 3) g.poly(x, .57, x + .1, .68, x, .79, x - .1, .68, o); });
    var p = g.trace(way, u, null); g.disc(p[0], p[1], .055, { hi: 1, a: f });
  },
  'image-pixels-filters': function (g) {
    var M = ['10000001', '11000011', '11111111', '11011011', '11111111', '11100111', '01111110', '00111100'], c = .218, p = g.trace([1, 1, 6, 1, 6, 3, 3, 3, 3, 4.5, 6, 4.5, 6, 6, 1, 6, 1, 1], g.loop(9, .52), null), i, j, on, near, X = (p[0] - 3.5) * c, Y = (p[1] - 3.5) * c;
    for (j = 0; j < 8; j++) for (i = 0; i < 8; i++) { on = M[j][i] === '1'; near = Math.max(0, Math.min(1, 2 - Math.abs(i - p[0]))) * Math.max(0, Math.min(1, 2 - Math.abs(j - p[1]))); g.box((i - 3.5) * c, (j - 3.5) * c, c * .86, c * .86, .03, { w: 0, fill: on ? .62 + .12 * g.rnd(i + j * 8) : .08 }); if (near) g.box((i - 3.5) * c, (j - 3.5) * c, c * .86, c * .86, .03, { w: 0, hi: 1, fill: (on ? .85 : .16) * near }); }
    g.box(X, Y, c * 3, c * 3, .04, { hi: 1, w: .05 });
  },
  'confusion-matrix-lab': function (g) {
    var h = .1 + .8 * g.wave(6), V = [1 - .55 * h, .95 - .8 * h, .15 + .75 * h, .4 + .55 * h];
    V.forEach(function (v, i) { var x = i % 2 ? .4 : -.4, y = i > 1 ? .21 : -.53, ok = i === 0 || i === 3, q = .68 * Math.sqrt(v) * .94; g.box(x, y, .74, .68, .08, { w: .035, a: .7 }).box(x, y, q, q * .92, .07, { w: 0, hi: ok, fill: ok ? .5 : .28 }); if (ok) g.line(x - .13, y + .01, x - .03, y + .12, x + .15, y - .11, { hi: 1, w: .06 }); else g.line(x - .1, y - .1, x + .1, y + .1, { w: .05 }).line(x + .1, y - .1, x - .1, y + .1, { w: .05 }); });
    g.line(-.76, .78, .76, .78, { w: .045, a: .6 }).line(-.76, .78, g.mix(-.76, .76, h), .78, { w: .05, hi: 1 }).disc(g.mix(-.76, .76, h), .78, .085, { hi: 1 });
  },
  'linear-regression-lab': function (g) {
    var u = g.loop(7), e = 1 - g.ease(u * 2.2) + g.ease((u - .84) * 6.2), m = -.72 + 1.1 * e, c = .02 + .12 * e, f = function (x) { return c + m * x; }, X = [-.62, -.44, -.25, -.08, .12, .3, .48, .68], N = [.16, -.17, .13, -.2, .17, -.12, .18, -.1];
    g.line(-.84, -.84, -.84, .84, .84, .84, { w: .05 }); X.forEach(function (x, i) { var y = .02 - .72 * x + N[i]; g.line(x, y, x, f(x), { w: .025, a: .5, dash: [.04, .05] }).disc(x, y, .06); }); g.line(-.72, f(-.72), .82, f(.82), { hi: 1, w: .06 });
  },
  'neural-network-playground': function (g) {
    var L = [[-.72, 3, .56], [0, 4, .46], [.72, 2, .7]], P = L.map(function (l) { var a = []; for (var i = 0; i < l[1]; i++) a.push([l[0], (i - (l[1] - 1) / 2) * l[2]]); return a; }), u = g.loop(3.2) * 3.4 - .7;
    [0, 1].forEach(function (k) { P[k].forEach(function (a, i) { P[k + 1].forEach(function (b, j) { var q = g.rnd(i * 5 + j * 3 + k * 31); g.line(a[0], a[1], b[0], b[1], { w: .015 + .03 * q, a: .25 + .4 * q }); if (q > .45 && u > k && u < k + 1) g.disc(g.mix(a[0], b[0], u - k), g.mix(a[1], b[1], u - k), .035, { hi: 1, a: Math.min(1, (u - k) * 6, (k + 1 - u) * 6) }); }); }); });
    P.forEach(function (a, k) { a.forEach(function (n, i) { var h = Math.max(0, 1 - Math.abs(u - k) * 1.6) * (k === 2 ? 1 - i * .8 : .5 + .5 * g.rnd(i + k * 9)); g.ring(n[0], n[1], .15, { w: .045, fill: .25 }); if (h) g.ring(n[0], n[1], .15, { hi: 1, w: .045, a: h, fill: .6 }); }); });
  },
  'next-word-predictor': function (g) {
    var u = g.loop(6), k = g.ease(u * 5), w = g.ease((u - .2) * 4.6), f = g.ease((1 - u) * 9), W = ['क', 'ख', 'ग'];
    W.forEach(function (c, i) { g.box(-.69 + i * .46, -.55, .4, .46, .08, { w: .04, fill: .14 }).text(c, -.69 + i * .46, -.55, .28); }); g.box(.69, -.55, .4, .46, .08, { w: .035, a: .8, dash: [.07, .07] }); if (w < .5) g.line(.69, -.68, .69, -.42, { w: .04, a: g.ease(u * 12) * (1 - w * 2) });
    [['घ', 1], ['च', .5], ['ट', .28]].forEach(function (c, i) { var y = .04 + i * .36, h = i === 0; g.box(-.69, y, .34, .3, .06, { w: .03, a: h ? 1 : .6 }).text(c[0], -.69, y, .2, { a: h ? 1 : .7 }); g.line(-.38, y, -.38 + 1.14 * c[1] * k * f + .01, y, { w: .11, hi: h, a: h ? .9 : .5 }); });
    if (w > .01) { g.at(g.mix(-.69, .69, g.ease(w * 1.7)), g.mix(.04, -.55, g.ease(w * 1.8 - .8)), 0, 1, function () { g.box(0, 0, .4, .44, .08, { hi: 1, a: f * Math.min(1, w * 6), w: .045, fill: .25 }).text('घ', 0, 0, .28, { hi: 1, a: f * Math.min(1, w * 6) }); }); }
  },
  'prompt-builder': function (g) {
    var u = g.loop(7), f = g.ease((1 - u) * 8), i, n = 0, x = g.x;
    g.poly(-.88, -.86, .5, -.86, .5, .56, -.38, .56, -.62, .84, -.62, .56, -.88, .56, { w: .045, fill: .06 });
    for (i = 0; i < 4; i++) { var k = g.ease((u - .03 - i * .07) * 8), y = -.66 + i * .34, W = [.7, 1.06, .86, 1.06][i]; n += k * f; if (k > 0) g.at(-.74 + (1 - k) * .5, y, 0, 1, function () { x.beginPath(); x.moveTo(0, -.12); x.lineTo(W, -.12); x.lineTo(W, .12); x.lineTo(.3, .12); x.arc(.22, .12, .07, 0, 3.1416); x.lineTo(0, .12); x.closePath(); g.done({ hi: i === 1, a: k * f, w: .035, fill: .3 }); }); }
    g.box(.75, -.1, .2, 1.5, .1, { w: .035 }); var h = .06 + 1.3 * n / 4; g.box(.75, .57 - h / 2, .1, h, .05, { hi: 1, w: 0, fill: .85 }); for (i = 1; i < 4; i++) g.line(.88, .57 - i * .34, .91, .57 - i * .34, { w: .03 });
    g.at(.75, .82, 0, 1, function () { g.line(-.08, -.01, -.02, .05, .09, -.07, { hi: 1, w: .045, a: .25 + .75 * g.ease((n - 3.5) * 3) }); });
  },
  'recommendation-lab': function (g) {
    var u = g.loop(7), l = g.ease((u - .08) * 9) * g.ease((1 - u) * 8), q = g.ease((u - .2) * 5) * g.ease((1 - u) * 8), i, S = function (n, x, y, r, o) { if (n === 0) g.ring(x, y, r, o); if (n === 1) g.box(x, y, r * 1.7, r * 1.7, .02, o); if (n === 2) g.poly(x, y - r, x + r, y, x, y + r, x - r, y, o); if (n === 3) { var p = [], j; for (j = 0; j < 10; j++) p.push(x + Math.sin(j * .6283) * r * (j % 2 ? .5 : 1.2), y - Math.cos(j * .6283) * r * (j % 2 ? .5 : 1.2)); g.poly(p, o); } };
    g.box(-.3, -.3, 1.16, 1, .1, { w: .045, fill: .08 }); S(3, -.3, -.36, .26, { hi: 1, w: .045, fill: .3 }); g.line(-.76, .06, .16, .06, { w: .04, a: .4 }).line(-.76, .06, -.76 + .92 * u * g.ease((1 - u) * 8), .06, { w: .045, hi: 1 });
    for (i = 0; i < 3; i++) { var y = -.6 + i * .6, k = g.ease(q * 3 - i); g.box(.62, y, .5, .44, .07, { w: .035, fill: .08 }); S(i, .62, y, .1, { w: .035, a: 1 - k }); if (k > .01) { g.box(.62, y, .5, .44, .07, { hi: 1, a: k, w: .04 }); S(3, .62, y, .1, { hi: 1, a: k, w: .035, fill: .5 }); } }
    g.at(-.3, .57, 0, .8 + .25 * l, function () { g.x.beginPath(); g.x.moveTo(0, .28); g.x.bezierCurveTo(-.5, -.06, -.2, -.34, 0, -.12); g.x.bezierCurveTo(.2, -.34, .5, -.06, 0, .28); g.done({ w: .045, fill: .1 }); if (l > .02) g.done({ hi: 1, a: l, w: .045, fill: .6 }); });
  },
  'qlearning-robot': function (g) {
    var c = .43, P = [0, 3, 0, 2, 1, 2, 1, 1, 1, 0, 2.15, 0].map(function (v) { return (v - 1.5) * c; }), u = g.loop(7), k = Math.min(1, u * 1.3), f = g.ease(u * 12) * g.ease((1 - u) * 8), p = g.trace(P, g.ease(k), null), i, j, D = [[0, 3, 0, -1], [0, 2, 1, 0], [1, 2, 0, -1], [1, 1, 0, -1], [1, 0, 1, 0], [2, 0, 1, 0]];
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) g.box((i - 1.5) * c, (j - 1.5) * c, .39, .39, .05, { w: .022, a: .55, fill: .06 });
    [[2, 1], [0, 0], [2, 3]].forEach(function (b) { var x = (b[0] - 1.5) * c, y = (b[1] - 1.5) * c; g.box(x, y, .39, .39, .05, { w: 0, fill: .35 }).line(x - .08, y - .08, x + .08, y + .08, { w: .045 }).line(x + .08, y - .08, x - .08, y + .08, { w: .045 }); });
    D.forEach(function (d, n) { var h = g.ease((g.ease(k) * 6 - n - .75) * 4) * f; if (h > 0) g.at((d[0] - 1.5) * c, (d[1] - 1.5) * c, Math.atan2(d[3], d[2]), 1, function () { g.line(-.1, 0, .1, 0, { hi: 1, a: h * .8, w: .04 }).line(.02, -.07, .1, 0, .02, .07, { hi: 1, a: h * .8, w: .04 }); }); });
    var s = [], w = 1 + .25 * g.ease((u - .72) * 8) * f; for (j = 0; j < 10; j++) s.push(1.5 * c + Math.sin(j * .6283) * (j % 2 ? .065 : .15) * w, -1.5 * c - Math.cos(j * .6283) * (j % 2 ? .065 : .15) * w); g.poly(s, { hi: 1, fill: .7 });
    g.at(p[0], p[1], 0, 1.15, function () { var o = { hi: 1, a: f, w: .03, fill: .08 }; g.line(0, -.13, 0, -.19, o).box(0, 0, .28, .24, .06, o).disc(-.06, -.01, .022, o).disc(.06, -.01, .022, o); });
  },
  'spam-classifier-lab': function (g) {
    var s = g.steps(2, 3.6), u = s[1], bad = s[0] === 0, f = g.ease(u * 9) * g.ease((1 - u) * 9), r = g.ease((u - .02) * 4), k = g.ease((u - .42) * 9) * f, W = bad ? ['₹', '!', '₹'] : ['A', '1', 'अ'], i;
    g.at(0, (1 - r) * .5, 0, 1, function () { g.box(-.02, -.28, 1.14, 1, .06, { w: .04, a: f, fill: .1 }); for (i = 0; i < 3; i++) { var h = u * 6 > i + .8; g.text(W[i], -.36 + i * .34, -.5, .34, { hi: bad && h, a: f }); g.line(-.44 + i * .34, -.2, -.28 + i * .34, -.2, { w: .05, a: f * (h ? 1 : .3), hi: h && bad }); } });
    g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.x.globalAlpha = 1; g.x.beginPath(); g.x.moveTo(-.84, -.04); g.x.lineTo(0, .5); g.x.lineTo(.84, -.04); g.x.lineTo(.84, .84); g.x.lineTo(-.84, .84); g.x.fill(); g.x.restore();
    g.poly(-.84, -.04, 0, .5, .84, -.04, .84, .84, -.84, .84, { w: .05, fill: .14 }).line(-.8, .8, -.24, .36, { a: .6 }).line(.8, .8, .24, .36, { a: .6 });
    if (k > .01) g.at(.52, .42, 0, 1.6 - .6 * k, function () { g.ring(0, 0, .3, { hi: 1, a: k, w: .065, fill: .22 }); if (bad) g.line(-.21, -.21, .21, .21, { hi: 1, a: k, w: .065 }); else g.line(-.13, .01, -.03, .12, .15, -.11, { hi: 1, a: k, w: .065 }); });
  },
  'speech-lab': function (g) {
    var i, h, u = g.loop(6), s = g.steps(3, 2);
    g.box(-.42, -.3, .44, .9, .22, { w: .05, fill: .16 }).line(-.6, -.42, -.42, -.42, { w: .03, a: .6 }).line(-.6, -.24, -.42, -.24, { w: .03, a: .6 }).line(-.6, -.06, -.42, -.06, { w: .03, a: .6 }); g.arc(-.42, -.08, .4, 0, 3.1416, { w: .05 }).line(-.42, .32, -.42, .72, { w: .05 }).line(-.68, .76, -.16, .76, { w: .06 });
    for (i = 0; i < 3; i++) { h = .1 + .2 * g.wave(1.3, -i * .22) + .08 * g.wave(.9, i * .4); g.line(.14 + i * .13, -.2 - h, .14 + i * .13, -.2 + h, { hi: 1, w: .055 }); }
    g.at(.69, -.16, 0, .85 + .15 * g.ease(s[1] * 5), function () { g.text(['अ', 'A', 'த'][s[0]], 0, 0, .46, { hi: 1, a: g.ease(Math.min(s[1], 1 - s[1]) * 8) }); }); g.line(.5, .2, .88, .2, { w: .045 });
    g.poly(.18, .5, .3, .5, .46, .36, .46, .84, .3, .7, .18, .7, { w: .04, fill: .2 }); for (i = 0; i < 2; i++) g.arc(.46, .6, .16 + i * .16, -.8, .8, { hi: 1, w: .04, a: .25 + .75 * g.wave(2, -i * .25) });
  },
  'teachable-machine': function (g) {
    var s = g.steps(2, 3), a = s[0] === 0, u = s[1], f = g.ease(Math.min(u, 1 - u) * 9), k = g.ease((u - .15) * 4), m = a ? k : 1 - k, z = .56 + .05 * g.wave(1.5), x = g.x;
    [-1, 1].forEach(function (i) { [-1, 1].forEach(function (j) { g.line(i * z, -.32 + j * (z - .2), i * z, -.32 + j * z, i * (z - .2), -.32 + j * z, { hi: 1, w: .05 }); }); });
    g.at(0, -.3, 0, 1, function () { if (a) { x.beginPath(); x.moveTo(0, -.18); x.bezierCurveTo(-.5, -.42, -.42, .4, -.08, .34); x.quadraticCurveTo(0, .3, .08, .34); x.bezierCurveTo(.42, .4, .5, -.42, 0, -.18); g.done({ a: f, w: .045, fill: .3 }).line(0, -.2, .05, -.38, { a: f, w: .045 }); } else { x.beginPath(); x.moveTo(-.34, -.26); x.quadraticCurveTo(-.3, .3, .34, .16); x.quadraticCurveTo(.2, .44, -.08, .38); x.quadraticCurveTo(-.5, .24, -.34, -.26); g.done({ a: f, w: .045, fill: .3 }); } });
    [m, 1 - m].forEach(function (v, i) { var y = .5 + i * .28; g.text('AB'[i], -.72, y, .24, { hi: v > .5 }).box(.12, y, 1.36, .17, .085, { w: .025, a: .5 }); g.line(-.48, y, -.48 + 1.2 * (.08 + .88 * v), y, { w: .1, hi: v > .5, a: .9 }); });
  },
  'tokenizer-lab': function (g) {
    var u = g.loop(7), f = g.ease((1 - u) * 8), T = ['न', 'म', 'स्ते'], W = [.42, .42, .64], cut = [g.ease((u - .1) * 11), g.ease((u - .24) * 11)], x = [-.74 + .21, -.32 + .21, .1 + .32], q = [cut[0] * -.12 * f, 0, cut[1] * .12 * f], sx = u < .15 ? g.mix(-.6, -.32, g.ease(u * 8)) : u < .4 ? g.mix(-.32, .1, g.ease((u - .16) * 9)) : g.mix(.1, .56, g.ease((u - .42) * 5)), o = .3 * Math.abs(Math.cos(g.t * 4)) + .12, sa = g.ease(u * 10) * g.ease((.66 - u) * 9);
    T.forEach(function (c, i) { g.box(x[i] + q[i], .1, W[i], .56, .05, { w: .045, fill: .16 }).text(c, x[i] + q[i], .1, .38); var on = i === 0 ? cut[0] : cut[1], X = [-.55, 0, .55][i]; if (on * f > .01) g.line(x[i] + q[i], .46, X, .6, { a: on * f * .6, w: .025 }).box(X, .74, .4, .26, .13, { hi: 1, a: on * f, w: .035, fill: .2 }).text(['7', '24', '91'][i], X, .74, .18, { hi: 1, a: on * f }); });
    if (sa > .01) g.at(sx, -.4, 0, 1, function () { [-1, 1].forEach(function (d) { g.at(0, 0, d * o, 1, function () { g.line(0, .28, 0, -.2, { hi: 1, w: .05, a: sa }).ring(d * .07, -.32, .11, { hi: 1, w: .045, a: sa }); }); }); });
  },
  'sentiment-trainer': function (g) {
    var m = Math.sin(6.2832 * (g.t / 7 - .1)), i, n, w = 1 - Math.abs(m) * .15, x = g.x;
    x.beginPath(); x.arc(0, -.26, .62, 2.45, 8.2); x.lineTo(-.5, .52); x.closePath(); g.done({ w: .05, fill: .1 });
    g.disc(-.24, -.46, .07, { hi: 1 }).disc(.24, -.46, .07, { hi: 1 }); x.beginPath(); x.moveTo(-.32 * w, -.06 - m * .1); x.quadraticCurveTo(0, -.06 + m * .32, .32 * w, -.06 - m * .1); g.done({ hi: 1, w: .07 }); if (m < 0) g.line(-.38, -.62, -.18, -.62 + m * -.1, { w: .045, a: -m }).line(.38, -.62, .18, -.62 + m * -.1, { w: .045, a: -m });
    g.line(-.86, .74, .86, .74, { w: .04, a: .5 }); g.line(-.86, .64, -.72, .64, { w: .05 }).line(.72, .6, .86, .6, { w: .05 }).line(.79, .53, .79, .67, { w: .05 }); n = g.mix(-.62, .62, (m + 1) / 2); g.line(0, .74, n, .74, { hi: 1, w: .07 }).disc(n, .74, .09, { hi: 1 });
  }
});
