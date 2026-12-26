/* The drawings of the tools in "science". What g can do: shared/art.js. */
EDU_ART.add({
  'acid-base-ph-lab': function (g) {
    var u = g.loop(2), d = g.steps(4, 2), i, lv = g.wave(8, .15), y = .3, p = [], hit = Math.max(0, 1 - Math.abs(u - .75) * 5);
    g.oval(-.5, -.78, .1, .12, { w: .035, fill: .5 }).line(-.6, -.64, -.4, -.64, { w: .045 }).line(-.56, -.64, -.54, -.5, -.5, -.42, -.46, -.5, -.44, -.64, { w: .03 });
    if (u < .7) g.disc(-.5, g.mix(-.4, y - .04, u / .7 * u / .7), .05, { hi: 1 });
    g.line(-.66, -.3, -.66, .02, -.9, .74, -.84, .84, .04 - .2, .84, -.1, .74, -.34, .02, -.34, -.3, { w: .045 }).line(-.72, -.3, -.28, -.3, { w: .05 });
    for (i = 0; i <= 10; i++) p.push(-.76 + i * .052, y + .03 * Math.sin(i * 1.3 + g.t * 3.1416) * (.4 + hit)); g.path(p.concat([-.12, .74, -.18, .82, -.82, .82, -.88, .74]), true).done({ fill: .15 + .35 * lv, w: .01, a: .8 }).line(p, { hi: 1, w: .035 });
    [[-.6, .2], [-.42, .6], [-.7, .75]].forEach(function (b) { var v = g.loop(4, b[1]); g.ring(b[0], g.mix(.78, .38, v), .035, { a: Math.sin(v * 3.1416), w: .02 }); });
    for (i = 0; i < 7; i++) g.box(.5, .75 - i * .25, .4, .2, .04, { fill: Math.abs(i - 6 * lv) < .5 ? .9 : .12 + .05 * i, hi: Math.abs(i - 6 * lv) < .5, w: .03 });
    i = .75 - lv * 1.5; g.poly(.24, i, .1, i - .08, .1, i + .08, { hi: 1, fill: .9 });
  },
  'equation-balancer': function (g) {
    var u = g.ease(g.wave(7, -.02) * 1.5 - .25), i, y = function (v) { return .035 * Math.sin(g.t * 1.7952 + v); };
    var O = [[g.mix(.52, 0, u), g.mix(-.32, -.46, u)], [g.mix(.52, 0, u), g.mix(.32, .46, u)]], H = [[-.76, -.42, -.56, -.1, 0], [-.34, -.42, .56, -.1, 0], [-.76, .42, -.56, .74, 1], [-.34, .42, .56, .74, 1]];
    H = H.map(function (h) { return [g.mix(h[0], h[2], u), g.mix(h[1], h[3], u) + y(h[4]), h[4]]; }); O.forEach(function (o, i) { o[1] += y(i); });
    i = 1 - u * 6; g.line(-.59, H[0][1], -.51, H[0][1], { a: i, w: .06 }).line(-.59, H[2][1], -.51, H[2][1], { a: i, w: .06 }).line(.46, -.06, .46, .06, { a: i, w: .05 }).line(.58, -.06, .58, .06, { a: i, w: .05 }).text('+', .02, 0, .4, { a: 1 - u * 3 });
    H.forEach(function (h) { var o = O[h[2]], c = Math.atan2(h[1] - o[1], h[0] - o[0]), x = Math.cos(c), y = Math.sin(c); g.line(o[0] + x * .26, o[1] + y * .26, h[0] - x * .19, h[1] - y * .19, { a: (u - .8) * 5, w: .06 }); });
    O.forEach(function (o) { g.ring(o[0], o[1], .24, { hi: 1, fill: .3, w: .04 }).text('O', o[0], o[1], .26, { hi: 1 }); }); H.forEach(function (h) { g.ring(h[0], h[1], .17, { fill: .3, w: .04 }).text('H', h[0], h[1], .2); });
  },
  'ray-optics-lab': function (g) {
    var f = .3, d = g.mix(.86, .56, g.wave(8, .1)), h = .47, v = d * f / (d - f), H = h * v / d, T = function (y) { return [-d, -h, 0, y, v, H]; };
    g.line(-.92, 0, .92, 0, { a: .45, w: .025 }).disc(-f, 0, .03).disc(f, 0, .03);
    g.x.beginPath(); g.x.moveTo(0, -.84); g.x.quadraticCurveTo(.26, 0, 0, .84); g.x.quadraticCurveTo(-.26, 0, 0, -.84); g.done({ w: .045, fill: .14 });
    [-h, 0, H].forEach(function (y, i) { g.line(T(y), { a: .75, w: .025 }).spark(T(y), g.loop(2.5, i * .08), .03); });
    g.line(-d, 0, -d, -h, { w: .06 }).poly(-d - .07, -h + .1, -d + .07, -h + .1, -d, -h - .02, { fill: 1 });
    g.line(v, 0, v, H, { hi: 1, w: .06 }).poly(v - .07, H - .1, v + .07, H - .1, v, H + .02, { hi: 1, fill: 1 });
  },
  'motion-graphs-lab': function (g) {
    var u = Math.min(1, g.loop(7) / .82), k = Math.min(1, u * 14) * (1 - g.ease((g.loop(7) - .88) / .12)), f = function (t) { return g.ease(t * 1.25 - .1); }, x = -.6 + 1.2 * f(u), p = [], i;
    for (i = 0; i <= 40; i++) p.push(-.7 + 1.45 * i / 40, .12 - .82 * f(i / 40));
    g.line(-.74, -.88, -.74, .16, .86, .16, { w: .04 }).line(-.8, -.8, -.74, -.88, -.68, -.8, { w: .04 }).line(.78, .1, .86, .16, .78, .22, { w: .04 }).line(p, { a: .22 });
    var q = g.trace(p, u, null); g.clip((-.7 + q[0]) / 2, -.4, Math.max(.001, q[0] + .7), 1.4, function () { g.line(p, { hi: 1, w: .05, a: k }); }); i = -.7 + 1.45 * u; g.disc(i, .12 - .82 * f(u), .06, { hi: 1, a: k });
    g.line(-.88, .86, .88, .86, { w: .035 });
    g.at(x, .64, 0, 1, function () { g.line(-.26, .08, -.26, -.03, -.14, -.05, -.07, -.17, .1, -.17, .18, -.04, .27, 0, .27, .08, -.26, .08, { hi: 1, w: .04, a: k, fill: .2 }); [-.15, .15].forEach(function (w) { g.ring(w, .12, .065, { w: .04, a: k }).line(w, .12, w + .05 * Math.cos(x * 15), .12 + .05 * Math.sin(x * 15), { w: .025, a: k }); }); });
  },
  'circuit-ohms-law': function (g) {
    var b = g.wave(6, .08), P = [-.3, .62, -.74, .62, -.74, -.5, -.4, -.5, -.33, -.64, -.2, -.36, -.07, -.64, .06, -.36, .19, -.64, .26, -.5, .74, -.5, .74, -.1, .74, .3, .74, .62, -.12, .62], i, a, s = (g.t * .1 + .06 * -Math.sin(6.2832 * (g.t / 6 + .08))) % 1;
    g.line(-.3, .62, -.74, .62, -.74, -.5, -.4, -.5, { w: .04 }).line(P.slice(6, 20), { w: .05 }).line(.26, -.5, .74, -.5, .74, -.18, { w: .04 }).line(.74, .28, .74, .62, -.12, .62, { w: .04 });
    g.line(-.3, .4, -.3, .84, { w: .05 }).line(-.12, .5, -.12, .74, { w: .09 }).ring(.68, .05, .23, { hi: 1, w: .045, fill: .1 + .6 * b }).line(.58, .16, .62, -.04, .68, .08, .74, -.04, .78, .16, { hi: 1, w: .025 });
    for (i = 0; i < 5; i++) { a = 2.2 + i * .47; g.line(.68 + Math.cos(a) * .31, .05 + Math.sin(a) * .31, .68 + Math.cos(a) * (.34 + .13 * b), .05 + Math.sin(a) * (.34 + .13 * b), { hi: 1, a: b }); }
    for (i = 0; i < 7; i++) g.spark(P, (1 + s + i / 7) % 1, .035); g.text('Ω', -.07, -.04, .42, { a: .9 });
  },
  'periodic-table': function (g) {
    var C = [], r, c, E = [['H', 0], ['Na', 7], ['Fe', 17], ['O', 5], ['Au', 38], ['Ca', 13]], s = g.steps(6, 1.5), k = Math.min(1, s[1] * 6, (1 - s[1]) * 6), D = .184, i;
    for (r = 0; r < 6; r++) for (c = 0; c < 10; c++) if (r === 0 ? c === 0 || c === 9 : r < 3 ? c < 2 || c > 6 : 1) C.push([-.828 + c * D, -.62 + r * D * 1.35]);
    var on = E[s[0]][1]; C.forEach(function (p, i) { g.box(p[0], p[1], .15, .2, .025, { w: .022, fill: i === on ? .15 + .8 * k : .12, hi: i === on && k > .3 }); });
    g.box(-.09, -.46, .66, .64, .06, { hi: 1, w: .04, fill: .1 }).text(E[s[0]][0], -.09, -.46, .42, { hi: 1, a: k });
  },
  'projectile-motion': function (g) {
    var X = -.76, Y = .7, u = Math.min(1, g.loop(4.5) / .8), k = Math.min(1, u * 14) * (1 - g.ease((g.loop(4.5) - .84) / .14)), R = [.6, 1.02, 1.54], A = [.42, .8, 1.36], arc = function (i) { return function (v) { return [X + R[i] * v, Y - 4 * A[i] * v * (1 - v)]; }; }, q = arc(2)(u), i;
    g.line(-.9, .78, .9, .78, { w: .045 }); [0, 1].forEach(function (i) { g.curve(arc(i), { a: .5, dash: [.07, .07], w: .025 }); });
    g.curve(arc(2), { a: .3, w: .025 }); if (u > .01) g.curve(function (v) { return arc(2)(v * u); }, { hi: 1, w: .045, a: k });
    var vx = .2, vy = .34 * (1 - 2 * u), z = k * Math.min(1, (1 - u) * 6 - .6); g.disc(q[0], q[1], .085, { hi: 1, a: k });
    if (u < 1) { var a = Math.atan2(-vy, vx), ex = q[0] + vx, ey = q[1] - vy; g.line(q[0], q[1], ex, ey, { w: .035, a: z }).line(ex + .1 * Math.cos(a + 2.6), ey + .1 * Math.sin(a + 2.6), ex, ey, ex + .1 * Math.cos(a - 2.6), ey + .1 * Math.sin(a - 2.6), { w: .035, a: z }); }
    [0, 1].forEach(function (r, i) { var v = Math.min(1, u * [2, 1.4][i]), p = arc(i)(v); g.disc(p[0], p[1], .05, { a: k * .8 }); }); g.arc(X, Y, .22, -1.28, 0, { w: .03 });
  },
  'sound-waves-lab': function (g) {
    var v = .035 * Math.sin(g.t * 12.566), i, u;
    g.at(0, 0, 0, 1, function () { g.line(-.17 - v, -.84, -.17, -.2, -.1, -.08, 0, -.04, .1, -.08, .17, -.2, .17 + v, -.84, { hi: 1, w: .08 }).line(0, -.04, 0, .3, { hi: 1, w: .08 }); });
    for (i = 0; i < 3; i++) { u = g.loop(3, i / 3); [0, 3.1416].forEach(function (m) { g.arc(m ? -.2 : .2, -.52, .1 + .55 * u, m - .75, m + .75, { a: Math.sin(u * 3.1416), w: .045 }); }); }
    g.curve(function (x) { return [-.88 + 1.76 * x, .62 + .22 * Math.sin(x * 25.13 - g.t * 4.18879) * (.55 + .45 * Math.cos((x - .5) * 6.28))]; }, { w: .05 }, 80);
  }
});
