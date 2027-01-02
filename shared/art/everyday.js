/* The drawings of the tools in "everyday". What g can do: shared/art.js. */
(function () {
  'use strict';
  var PI = Math.PI;
  /* a shape in front of what is already there: first wipe its place clean, then draw it. over(g, 'box', [x, y, w, h, r], o) */
  function over(g, kind, a, o) { var x = g.x, was = x.globalCompositeOperation; g[kind].apply(g, a.concat({ a: 0 })); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = o && o.wipe !== undefined ? o.wipe : 1; x.fill(); x.globalCompositeOperation = was; g[kind].apply(g, a.concat(o || {})); return g; }
  /* 0 .. 1 .. 1 .. 0: comes softly and goes softly within a loop */
  function show(g, u, k) { k = k || .08; return g.ease(u / k) * g.ease((1 - u) / k); }
  function person(g, x, y, s, o) { return g.at(x, y, 0, s, function () { g.ring(0, -.36, .3, o); g.x.beginPath(); g.x.moveTo(-.56, .62); g.x.bezierCurveTo(-.56, .02, .56, .02, .56, .62); g.done(o); }); }
  function scissors(g, x, y, turn, s, open, o) { return g.at(x, y, turn, s, function () { [1, -1].forEach(function (k) { g.at(0, 0, k * open, 1, function () { g.line(0, .3, 0, -.5, o).ring(k * -.13, .44, .15, o); }); }); }); }
  EDU_ART.add({
    'age-date-calculator': function (g) {
      var s = g.steps(6, 1.5), out = s[0] === 5 ? 1 - g.ease(s[1] * 3 - 2) : 1, i, f = .9 + .18 * g.wave(.9), a; for (i = 0; i < 13; i++) { a = PI * (1.08 + .84 * i / 12); var on = g.ease((s[0] + s[1]) * 2 - i) * out, L = [Math.cos(a) * .74, Math.sin(a) * .74 + .08, Math.cos(a) * .9, Math.sin(a) * .9 + .08]; g.line(L, { a: .3, w: .04 }).line(L, { hi: 1, a: on, w: .04 }); }
      g.box(0, .6, 1.4, .5, .07, { fill: .1, w: .04 }).box(0, .17, .92, .36, .07, { fill: .1, w: .04 }).curve(function (u) { return [-.46 + .92 * u, .12 + .06 * Math.cos(u * 31.4)]; }, { w: .03 }).box(0, -.15, .1, .26, .02, { w: .03 }).line(-.85, .87, .85, .87, { w: .04 });
      g.at(0, -.3, .06 * Math.sin(g.t * 5), f, function () { g.x.beginPath(); g.x.moveTo(0, -.28); g.x.quadraticCurveTo(.17, -.06, 0, 0); g.x.quadraticCurveTo(-.17, -.06, 0, -.28); g.done({ hi: 1, fill: .6 }); });
      g.text(String(16 + s[0]), 0, .61, .42, { hi: 1, a: show(g, s[1], .16) });
    },
    'application-letter-writer': function (g) {
      var u = g.loop(8), r = g.ease(u / .1) * g.ease((1 - u) / .1), y = g.mix(.62, .1, r), w = (u - .09) / .62, L = [], i, q; g.line(-.82, .06, 0, -.5, .82, .06, { a: .5, w: .04 });
      over(g, 'box', [0, y / 2, 1.16, 1.7 - y, .05], { fill: .08, w: .04 }); for (i = 0; i < 3; i++) L.push([-.4, y - .6 + i * .19, i === 2 ? .1 : .4, y - .6 + i * .19]);
      L.push([-.34, y + .05, -.24, y - .08, -.2, y + .06, -.08, y - .04, 0, y + .05, .14, y - .03, .36, y + .02]); for (i = 0; i < 4; i++) if (w * 4 > i) q = g.trace(L[i], w * 4 - i, { hi: i === 3, w: .045 });
      over(g, 'poly', [-.82, .06, 0, .5, .82, .06, .82, .87, -.82, .87], { fill: .1, w: .045 }).line(-.82, .87, -.25, .37, { a: .5 }).line(.82, .87, .25, .37, { a: .5 });
      if (q && w < 1.08) g.at(q[0], q[1], .9, 1, function () { over(g, 'poly', [0, 0, .07, -.13, .07, -.48, -.07, -.48, -.07, -.13], { hi: 1, fill: .3 }); });
    },
    'audio-recorder-trimmer': function (g) {
      var e = g.wave(7, .12), L = g.mix(-.7, -.46, e), R = g.mix(.68, .28, e), i, x, h, inn, p = g.mix(L, R, g.loop(3.5));
      for (i = 0; i < 15; i++) { x = -.8 + i * .114; inn = x > L - .01 && x < R + .01; h = .1 + .46 * g.rnd(i + 3) * (.55 + .45 * Math.sin(i * .9 + .6)) + .07 * g.wave(1.4, i * .13); g.line(x, -.24 - h, x, -.24 + h, { hi: inn, a: inn ? 1 : .3, w: .055 }); }
      h = show(g, g.loop(3.5), .1); g.line(p, -.8, p, .3, { a: .55 * h, w: .02 }).poly(p - .07, -.88, p + .07, -.88, p, -.78, { hi: 1, fill: .8, w: .02, a: h });
      [L, R].forEach(function (v) { g.line(v, -.78, v, .32, { w: .045, dash: [.07, .08] }); }); scissors(g, R, .56, 0, .54, .1 + .22 * g.wave(1.4), { w: .085 }); g.disc(L, .58, .09 + .03 * g.wave(1.4), { hi: 1 }).ring(L, .58, .2, { w: .045 });
    },
    'biodata-maker': function (g) {
      var u = g.loop(6), e = g.ease((u - .22) / .2) * g.ease((1 - u) / .1), d = g.mix(.36, .14, e); g.box(0, 0, 1.36, 1.76, .08, { w: .05, fill: .05 }).box(0, 0, 1.16, 1.56, .3, { a: .45, w: .025 });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { g.disc(c[0] * .54, c[1] * .74, .04); });
      g.oval(0, -.38, .3, .35, { w: .04, fill: .08 }); person(g, 0, -.34, .36, { w: .1, fill: .15 }); g.trace([-.4, .13, .4, .13], Math.min(u * 6, (1 - u) * 10), { hi: 1, w: .045 });
      g.ring(-d, .5, .2, { w: .055 }).ring(d, .5, .2, { hi: 1, w: .055 }); over(g, 'poly', [d, .33, d - .08, .24, d - .04, .19, d + .04, .19, d + .08, .24], { hi: 1, fill: .6, w: .025 });
    },
    'byaj-calculator': function (g) {
      var u = g.loop(9), v = u * 1.15 * 4, i, k, out = 1 - g.ease((u - .93) / .06), top = 0;
      function coin(y, o) { over(g, 'oval', [-.34, y + .12, .46, .13], o); over(g, 'box', [-.34, y + .06, .92, .12, 0], { a: 0 }); g.line(-.8, y, -.8, y + .12, o).line(.12, y, .12, y + .12, o); over(g, 'oval', [-.34, y, .46, .13], o); }
      for (i = 0; i < 3; i++) coin(.3 - i * .17, { fill: .12, w: .04 }); for (i = 0; i < 4; i++) { k = g.ease((v - i) * 1.5); if (k > 0 && out > .02) { top = g.mix(-.72, -.21 - i * .17, k); coin(top, { hi: 1, fill: .3, w: .04, a: Math.min(1, k * 4) * out }); } }
      g.text('%', .53, -.22, .8, {}); g.line(-.78, .72, .78, .72, { w: .045, a: .6 }); [-.75, .75].forEach(function (x) { over(g, 'box', [x, .72, .26, .26, .04], { w: .04 }); g.line(x - .13, .67, x + .13, .67, { w: .035 }); }); g.disc(g.mix(-.53, .53, Math.min(1, u * 1.08)), .72, .065, { hi: 1, a: out * g.ease(u * 20) });
    },
    'cricket-scorer': function (g) {
      var s = g.steps(6, 1.6), i, run = [41, 42, 46, 46, 52, 53], u = s[1], hit = u > .35, n = run[hit ? s[0] : (s[0] + 5) % 6], a = Math.min(1, Math.abs(u - .35) * 8), sw = g.ease(u / .35) * (1 - g.ease((u - .45) / .5));
      g.box(0, -.52, 1.72, .7, .08, { w: .045, fill: .07 }).line(.3, -.82, .3, -.22, { a: .4 }).text(String(n), -.3, -.51, .68, { hi: 1, a: a }).text('2', .58, -.51, .54, {});
      for (i = 0; i < 6; i++) { var on = (i < s[0] ? 1 : i === s[0] ? g.ease((u - .35) * 6) : 0) * (s[0] === 5 ? 1 - g.ease(u * 5 - 4) : 1); g.ring(-.7 + i * .28, .8, .085, { a: .45 }); if (on > 0) g.ring(-.7 + i * .28, .8, .085, { hi: 1, fill: .8, a: on }); }
      g.at(-.45, -.04, g.mix(.6, -.8, sw), 1.15, function () { g.line(0, -.02, 0, .16, { w: .06 }).box(0, .36, .18, .42, .05, { w: .04, fill: .2 }); });
      var v = (u - .35) / .65, x = hit ? g.mix(-.12, .82, v) : g.mix(.82, -.12, u / .35), y = hit ? .42 - 1.3 * v * (1 - v) * .75 : .42; g.disc(x, y, .085, { hi: 1, a: Math.min(1, (1 - u) * 6, u * 10) });
    },
    'crochet-helper': function (g) {
      var P = ['001101100', '011111110', '111111111', '111111111', '011111110', '001111100', '000111000', '000010000'], u = g.loop(11, .5), n = Math.min(71.9, u * 1.12 * 72), o = show(g, u, .04), c = .16, i, r, q, X, Y, on;
      function xy(i) { r = i / 9 | 0; q = r % 2 ? 8 - i % 9 : i % 9; X = -.82 + (q + .5) * c; Y = .54 - (r + .5) * c; on = P[7 - r][q] === '1'; }
      for (i = 0; i < 72; i++) { xy(i); if (i < n) g.box(X, Y, c * .8, c * .8, .03, { fill: on ? .85 : .14, w: on ? .02 : 0, a: o }); else g.disc(X, Y, .02, { a: .55 }); }
      xy(n | 0); g.curve(function (v) { return [g.mix(X, .55, v), g.mix(Y, .62, v) + .25 * Math.sin(v * PI)]; }, { w: .03, a: .8 * o });
      over(g, 'ring', [.58, .58, .29], { w: .04, fill: .12 }); g.at(.58, .58, g.t * .6, 1, function () { [-.12, 0, .12].forEach(function (d) { g.curve(function (v) { return [(v - .5) * .46, d + .1 * Math.sin(v * PI)]; }, { w: .03 }, 12); }); });
      g.at(X, Y, 1, 1, function () { g.line(-.06, .02, -.05, -.06, .02, -.06, .02, .03, .02, -.42, { hi: 1, w: .05, a: o }); });
    },
    'document-scanner': function (g) {
      var u = g.loop(6.5, .07), e = g.ease((u - .08) / .24) * g.ease((1 - u) / .1), A = [-.42, -.7, .62, -.46, .4, .72, -.66, .42], B = [-.56, -.72, .56, -.72, .56, .72, -.56, .72], Q = A.map(function (v, i) { return g.mix(v, B[i], e); }), b = (u - .34) / .5;
      function at(x, y) { return [0, 1].map(function (k) { return g.mix(g.mix(Q[k], Q[2 + k], x), g.mix(Q[6 + k], Q[4 + k], x), y); }); } function ln(x1, y1, x2, y2, o) { g.line(at(x1, y1).concat(at(x2, y2)), o); }
      g.poly(Q, { w: .045, fill: .08 + .12 * e }); ln(.3, .14, .7, .14, { w: .05 }); [.3, .42, .54, .66].forEach(function (y) { ln(.14, y, .56, y, { w: .03 }); ln(.7, y, .86, y, { w: .03 }); }); var c = at(.76, .85); g.ring(c[0], c[1], .09, { w: .03 });
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k) { var X = k[0] * .84, Y = k[1] * .88; g.line(X, Y - k[1] * .28, X, Y, X - k[0] * .28, Y, { hi: 1, w: .045 }); });
      if (b > 0 && b < 1) { var y = g.mix(-.8, .8, g.ease(b)), a = show(g, b, .12); g.box(0, y - .1, 1.6, .2, 0, { w: 0, fill: .22, hi: 1, a: a }).line(-.8, y, .8, y, { hi: 1, w: .05, a: a }); }
    },
    'duty-roster': function (g) {
      var s = g.steps(3, 2.6), turn = (s[0] + g.ease((s[1] - .55) / .4)) * PI * 2 / 3, i, a; g.ring(0, 0, .73, { a: .35, w: .035 });
      for (i = 0; i < 3; i++) { a = -PI / 6 + i * PI * 2 / 3; g.line(0, 0, Math.cos(a) * .5, Math.sin(a) * .5, { a: .5 }); }
      g.at(0, -.3, 0, .95, function () { g.ring(0, 0, .1, { hi: 1, fill: .5 }); for (i = 0; i < 8; i++) { a = i * PI / 4; g.line(Math.cos(a) * .15, Math.sin(a) * .15, Math.cos(a) * .2, Math.sin(a) * .2, { hi: 1 }); } });
      g.at(.27, .2, 0, .95, function () { g.arc(0, 0, .11, PI, 0, { hi: 1, fill: .5 }).line(-.2, .01, .2, .01, { hi: 1 }).line(-.12, .08, .12, .08, { hi: 1 }); for (i = 1; i < 4; i++) { a = -i * PI / 4; g.line(Math.cos(a) * .17, Math.sin(a) * .17, Math.cos(a) * .22, Math.sin(a) * .22, { hi: 1 }); } });
      g.at(-.27, .17, -.4, 1, function () { g.x.beginPath(); g.x.arc(0, 0, .15, .9, 5.38); g.x.quadraticCurveTo(-.06, 0, .093, .117); g.done({ hi: 1, fill: .5 }); });
      for (i = 0; i < 3; i++) { a = -PI / 2 + i * PI * 2 / 3 + turn; g.at(Math.cos(a) * .7, Math.sin(a) * .7 + .02, 0, 1, function () { over(g, 'ring', [0, 0, .2], { w: .04, fill: .1 }); person(g, 0, .02, .2, { w: .15, fill: i === 0 ? .6 : 0 }); }); }
    },
    'electricity-bill-calculator': function (g) {
      var i, v = g.t * .55, d = [2, 0, 4], x, k = g.loop(1.82), a; g.box(0, -.08, 1.44, 1.56, .16, { w: .05, fill: .06 });
      for (i = 0; i < 4; i++) { x = -.48 + i * .32; g.box(x, -.5, .28, .42, .04, { w: .03, hi: i === 3 }); if (i < 3) g.text(String(d[i]), x, -.49, .32, {}); }
      g.clip(.48, -.5, .24, .38, function () { var n = Math.floor(v) % 10, f = g.ease((v % 1 - .6) / .4); g.text(String(n), .48, -.49 - f * .42, .32, { hi: 1 }).text(String((n + 1) % 10), .48, -.07 - f * .42, .32, { hi: 1 }); });
      g.oval(0, .05, .56, .11, { w: .035, a: .6 }); over(g, 'oval', [0, -.02, .56, .11], { w: .04, fill: .15 }); for (i = 0; i < 2; i++) { a = g.t * 1.2 + i * PI; g.line(Math.cos(a) * .2, Math.sin(a) * .04 - .02, Math.cos(a) * .52, Math.sin(a) * .1 - .02, { hi: 1, w: .05 }); }
      g.poly(.07, .24, -.16, .5, -.01, .5, -.07, .68, .16, .42, .01, .42, { hi: 1, w: .035, fill: .3 + .5 * g.wave(1.82) }); [-.45, .45].forEach(function (x, j) { g.line(x, .72, x, .88, { w: .05 }).disc(x, .74 + .12 * (j ? 1 - k : k), .035, { hi: 1, a: Math.sin(k * PI) }); });
    },
    'emi-savings-calculator': function (g) {
      var n = 6, s = g.steps(n + 1, 1), k = s[0], f = g.ease((s[1] - .3) / .7), i, x, h, o = k === n ? 1 - f : k === 0 ? g.ease(s[1] * 4) : 1; function top(i) { return -.42 + i * .21; } function X(i) { return -.72 + i * .29; }
      for (i = 0; i < n; i++) { var y = top(i), q = g.ease(s[1] * 4), now = i === k ? q : i === k - 1 ? 1 - q : 0, past = i < k ? (k === n ? 1 - f : 1) : 0; g.box(X(i), (y + .88) / 2, .22, .88 - y, .03, { w: .035, fill: .1, a: g.mix(1, .4, past) * (1 - now * .9) }); if (now) g.box(X(i), (y + .88) / 2, .22, .88 - y, .03, { hi: 1, w: .035, fill: .35, a: now }); }
      i = Math.min(k, n - 1); x = k < n - 1 ? g.mix(X(k), X(k + 1), f) : X(i); h = k < n - 1 ? g.mix(top(k), top(k + 1), f * f) - .55 * f * (1 - f) : top(i); g.at(x, h - .24, 0, 1, function () { g.ring(0, 0, .2, { hi: 1, w: .045, fill: .15, a: o }).text('₹', 0, .01, .28, { hi: 1, a: o }); });
    },
    'form-photo-resizer': function (g) {
      var e = g.ease(g.wave(6, .07) * 1.3 - .15), k = g.mix(1, .56, e), h = 1.16 * k; g.box(-.14, -.28, 1.0, 1.16, .05, { a: .4, dash: [.06, .07], w: .025 }).box(-.14, .63, 1.0, .42, .05, { a: .4, dash: [.06, .07], w: .025 });
      g.at(-.14, -.28, 0, k, function () { over(g, 'box', [0, 0, 1.0, 1.16, .06], { fill: .1, w: .045 / k }); person(g, 0, .14, .7, { w: .06 / k }); });
      g.at(-.14, .63, 0, k, function () { over(g, 'box', [0, 0, 1.0, .42, .06], { fill: .1, w: .045 / k }); g.line(-.34, .06, -.22, -.12, -.18, .09, -.04, -.07, .04, .07, .16, -.04, .34, .03, { w: .045 / k, hi: 1 }); });
      g.line(.62, -.28 - h / 2, .62, -.28 + h / 2, { hi: 1, w: .035 }); [-1, 1].forEach(function (d) { var y = -.28 + d * h / 2; g.line(.52, y - d * .1, .62, y, .72, y - d * .1, { hi: 1, w: .035 }); }); g.line(.5, -.28 - .58, .74, -.28 - .58, { a: .35 }).line(.5, .3, .74, .3, { a: .35 });
    },
    'gift-draw': function (g) {
      var u = g.loop(6), e = g.ease((u - .05) / .22) * g.ease((.97 - u) / .16);
      g.at(0, g.mix(.42, -.13, e) + .02 * Math.sin(g.t * 2.1), .12 * Math.sin(g.t * 1.57), 1, function () { over(g, 'poly', [-.24, -.24, .14, -.24, .24, -.14, .24, .24, -.24, .24], { hi: 1, w: .045, fill: .15 }); g.text('?', 0, .01, .42, { hi: 1 }); });
      over(g, 'box', [0, .52, 1.2, .74, .05], { w: .05, fill: .1 }).line(-.1, .15, -.1, .89, { w: .035 }).line(.1, .15, .1, .89, { w: .035 });
      g.at(0, g.mix(.06, -.5, e), -.1 * e, 1, function () { over(g, 'box', [0, 0, 1.4, .2, .05], { w: .05, fill: .1 }).line(-.1, -.1, -.1, .1, { w: .035 }).line(.1, -.1, .1, .1, { w: .035 }); [-1, 1].forEach(function (d) { g.x.beginPath(); g.x.moveTo(0, -.11); g.x.bezierCurveTo(d * .08, -.42, d * .46, -.36, 0, -.11); g.done({ w: .045, fill: .2 }); }); });
    },
    'gold-silver-calculator': function (g) {
      var a = .13 * Math.sin(g.t * 2 * PI / 6 + .6), i; g.line(0, -.72, 0, .78, { w: .05 }).line(-.36, .84, .36, .84, { w: .06 }).disc(0, -.72, .07, { hi: 1 });
      [-1, 1].forEach(function (d) { var x = d * .56 * Math.cos(a), y = -.56 + d * .56 * Math.sin(a) * 1.6; g.line(0, -.6, x, y, { w: .05 }).line(x - .3, y + .8, x, y, x + .3, y + .8, { w: .025, a: .7 }).arc(x, y + .74, .32, .2, PI - .2, { w: .045, fill: .2 }).line(x - .32, y + .8, x + .32, y + .8, { w: .045 });
        if (d < 0) g.ring(x, y + .59, .17, { hi: 1, w: .06 }).poly(x - .1, y + .3, x + .1, y + .3, x + .13, y + .36, x, y + .47, x - .13, y + .36, { hi: 1, fill: .5 }); else [[-.12, .72], [.12, .72], [0, .57]].forEach(function (b) { g.poly(x + b[0] - .09, y + b[1] - .06, x + b[0] + .09, y + b[1] - .06, x + b[0] + .115, y + b[1] + .06, x + b[0] - .115, y + b[1] + .06, { w: .03, fill: .4 }); }); });
    },
    'grocery-list': function (g) {
      var u = g.loop(9), out = 1 - g.ease((u - .93) / .06), i, D = [
        function (a) { g.poly(-.13, -.14, .13, -.14, 0, .42, { hi: 1, w: .045, fill: .3, a: a }).line(-.12, -.34, 0, -.16, 0, -.38, 0, -.16, .12, -.34, { w: .04, a: a }); },
        function (a) { g.poly(-.08, -.36, .08, -.36, .08, -.2, .16, -.06, .16, .4, -.16, .4, -.16, -.06, -.08, -.2, { hi: 1, w: .045, fill: .2, a: a }); },
        function (a) { g.ring(0, 0, .19, { hi: 1, w: .045, fill: .3, a: a }).line(0, -.19, .04, -.32, { w: .04, a: a }).curve(function (v) { return [.04 + .17 * v, -.28 - .1 * Math.sin(v * PI)]; }, { w: .04, a: a }, 8); }];
      g.arc(0, 0, .56, PI, 0, { w: .045, a: .5 }); D.forEach(function (d, i) { var k = g.ease((u - .02 - i * .16) / .13); g.at(-.4 + i * .4, g.mix(-.5, i === 2 ? -.17 : -.15, k), 0, 1, function () { d(Math.min(1, k * 3) * out); }); });
      over(g, 'poly', [-.7, -.02, .7, -.02, .6, .87, -.6, .87], { w: .05, fill: .1 }); for (i = 0; i < 3; i++) { var y = .2 + i * .22, k = g.ease((u - .14 - i * .16) / .06); g.line(-.06, y, .36, y, { w: .04, a: .7 }); if (k > 0) g.trace([-.36, y, -.28, y + .07, -.16, y - .08], k, { hi: 1, w: .05, a: out }); }
    },
    'guitar-chords': function (g) {
      var C = [[[1, 3], [2, 2], [4, 1]], [[0, 3], [1, 2], [5, 3]], [[2, 2], [3, 2], [4, 1]], [[3, 2], [5, 2], [4, 3]]], s = g.steps(4, 2.2), A = C[s[0]], B = C[(s[0] + 1) % 4], m = g.ease((s[1] - .7) / .28), i; function X(i) { return -.6 + i * .24; }
      g.line(-.66, -.76, .66, -.76, { w: .1 }); for (i = 1; i < 5; i++) g.line(-.6, -.76 + i * .4, .6, -.76 + i * .4, { w: .03, a: .6 });
      for (i = 0; i < 6; i++) { var p = (s[1] - i * .045) / .6, v = p > 0 && p < 1 ? .045 * (1 - p) * Math.min(1, p * 9) : 0; g.curve(function (q) { return [X(i) + v * Math.sin(q * PI) * Math.sin(g.t * 26 + i), -.76 + 1.62 * q]; }, { hi: v > .004, w: .045 - i * .004, a: v > .004 ? 1 : .8 }, 14); }
      A.forEach(function (a, j) { var x = g.mix(X(a[0]), X(B[j][0]), m), y = g.mix(a[1], B[j][1], m) * .4 - .96; over(g, 'ring', [x, y, .125], { hi: 1, w: .04, fill: .85 }); });
    },
    'habit-tracker': function (g) {
      var s = g.steps(9, 1), n = Math.min(7, s[0]) + (s[0] < 7 ? g.ease(s[1] * 2) : 0), out = s[0] === 8 ? 1 - g.ease(s[1] * 1.2) : 1, i, a, k, f = .72 + .28 * n / 7 * out + .04 * Math.sin(g.t * 5);
      for (i = 0; i < 7; i++) { a = -PI / 2 + i * PI * 2 / 7; g.at(Math.cos(a) * .74, Math.sin(a) * .74 + .03, 0, 1, function () { k = Math.max(0, Math.min(1, n - i)); g.ring(0, 0, .16, { w: .04, a: g.mix(.5, 1, k * out), fill: .2 * k * out }); if (k) g.trace([-.075, 0, -.02, .06, .08, -.06], k, { hi: 1, w: .05, a: out }); }); }
      g.at(0, .36, 0, f, function () { g.x.beginPath(); g.x.moveTo(-.04, -.8); g.x.bezierCurveTo(.1, -.55, .36, -.42, .33, -.14); g.x.bezierCurveTo(.3, .1, -.3, .1, -.33, -.14); g.x.bezierCurveTo(-.34, -.32, -.22, -.4, -.18, -.5); g.x.bezierCurveTo(-.12, -.42, -.1, -.42, -.07, -.4); g.x.bezierCurveTo(-.02, -.55, -.02, -.65, -.04, -.8); g.done({ hi: 1, w: .05, fill: .2 });
        g.x.beginPath(); g.x.moveTo(.02, -.3); g.x.bezierCurveTo(.22, -.08, .12, .02, 0, .02); g.x.bezierCurveTo(-.14, .02, -.18, -.1, .02, -.3); g.done({ w: .035, fill: .5 }); });
    },
    'health-calculators': function (g) {
      var u = g.loop(6), e = g.ease((u - .06) / .22) * g.ease((.97 - u) / .18), y = g.mix(-.86, -.66, e), a = -PI + PI * (.5 * e + .06 * e * Math.sin(g.t * 3) * (1 - g.ease((u - .3) / .2))), i;
      g.line(-.62, -.88, -.62, .5, { w: .045 }); for (i = 0; i < 8; i++) g.line(-.62, -.8 + i * .17, i % 2 ? -.52 : -.45, -.8 + i * .17, { w: .035, a: .7 }); g.line(-.62, y, .28, y, { hi: 1, w: .06 });
      g.ring(.1, -.47, .15, { w: .045, fill: .15 }).line(.1, -.3, .1, .08, { w: .07 }).line(-.12, .02, .1, -.2, .32, .02, { w: .06 }).line(-.04, .44, .1, .08, .24, .44, { w: .07 });
      g.box(0, .69, 1.5, .4, .1, { w: .05, fill: .1 }); g.arc(.1, .8, .2, PI, 0, { w: .03 }); for (i = 0; i < 5; i++) g.disc(.1 + Math.cos(PI + i * PI / 4) * .2, .8 + Math.sin(PI + i * PI / 4) * .2, .018); g.line(.1, .8, .1 + Math.cos(a) * .17, .8 + Math.sin(a) * .17, { hi: 1, w: .045 });
    },
    'holiday-planner': function (g) {
      var e = g.wave(8, .1), i; g.box(0, .06, 1.7, 1.6, .12, { w: .05, fill: .05 }).line(-.85, -.42, .85, -.42, { w: .04 }); [-.45, 0, .45].forEach(function (x) { g.line(x, -.9, x, -.62, { w: .07 }); });
      g.clip(0, .22, 1.62, 1.2, function () { g.ring(.36, g.mix(.5, .04, e), .2, { hi: 1, w: .045, fill: .35 }); for (i = 0; i < 9; i++) { var a = PI + i * PI / 8; g.line(.36 + Math.cos(a) * .27, g.mix(.5, .04, e) + Math.sin(a) * .27, .36 + Math.cos(a) * .35, g.mix(.5, .04, e) + Math.sin(a) * .35, { hi: 1, w: .035 }); } });
      over(g, 'poly', [-.8, .46, .8, .46, .8, .8, -.8, .8], { a: 0 }); [0, 1].forEach(function (k) { g.curve(function (v) { return [-.8 + 1.6 * v, .5 + k * .17 + .035 * Math.sin(v * 22 + k * 2 - g.t * 1.57)]; }, { w: .04, a: 1 - k * .4 }); });
      g.curve(function (v) { return [-.5 + .16 * v * v, .78 - .82 * v]; }, { w: .07 }, 12); g.at(-.34, -.04, .05 * Math.sin(g.t * 1.57), 1, function () { [[-.4, .16], [-.32, -.14], [.02, -.27], [.32, -.12], [.38, .18]].forEach(function (f) { g.curve(function (v) { return [f[0] * v, f[1] * v * v - .2 * Math.sin(v * PI) * (Math.abs(f[0]) + .1)]; }, { w: .06 }, 10); }); g.disc(-.05, .06, .045).disc(.07, .06, .045); });
    },
    'home-materials': function (g) {
      var u = g.loop(7), e = g.ease(u / .6), o = show(g, u, .06), y = g.mix(-.62, .34, u < .6 ? e : 1 - g.ease((u - .82) / .18)), r, i, x;
      for (r = 0; r < 7; r++) for (i = 0; i < 4; i++) { x = -.84 + i * .48 - (r % 2 ? .24 : 0); var L = Math.max(-.84, x), R = Math.min(.84, x + .45); if (R - L > .06) g.box((L + R) / 2, -.75 + r * .25, R - L, .21, .03, { w: .03, fill: .08, a: .75 }); }
      over(g, 'box', [-.14, (g.mix(-.62, .34, e) - .86) / 2, 1.0, g.mix(-.62, .34, e) + .86, .02], { a: 0, wipe: o }); g.box(-.14, (g.mix(-.62, .34, e) - .86) / 2, 1.0, g.mix(-.62, .34, e) + .86, .02, { w: 0, hi: 1, fill: .5, a: o });
      over(g, 'box', [-.14, y, 1.14, .26, .08], { hi: 1, w: .05, fill: .25 }).line(.43, y, .6, y, .6, y + .24, -.14, y + .24, -.14, y + .32, { w: .05, hi: 1 }); over(g, 'box', [-.14, y + .43, .14, .22, .05], { hi: 1, w: .045, fill: .4 });
    },
    'invitation-card-maker': function (g) {
      var e = g.ease(g.wave(7, .14) * 1.5 - .1), i, a, f = 1 + .08 * Math.sin(g.t * 5); g.box(0, 0, .96, 1.5, .02, { w: .045, fill: .06 });
      for (i = 0; i < 5; i++) g.at(-.36 + i * .18, -.69 + .06 * Math.sin(i * PI / 4), 0, 1, function () { g.x.beginPath(); g.x.moveTo(0, 0); g.x.quadraticCurveTo(.09, .1, 0, .24); g.x.quadraticCurveTo(-.09, .1, 0, 0); g.done({ w: .03, fill: .3 }); });
      for (i = 0; i < 7; i++) { a = PI + (i + .5) * PI / 7; g.line(Math.cos(a) * .3, .12 + Math.sin(a) * .3, Math.cos(a) * .4, .12 + Math.sin(a) * .4, { hi: 1, w: .035, a: e }); }
      g.at(0, .2, 0, f, function () { g.x.beginPath(); g.x.moveTo(0, -.3); g.x.quadraticCurveTo(.17, -.08, 0, 0); g.x.quadraticCurveTo(-.17, -.08, 0, -.3); g.done({ hi: 1, w: .04, fill: .5 }); }); g.arc(0, .24, .3, 0, PI, { w: .045, fill: .25 }).line(-.34, .24, .34, .24, { w: .045 }).line(-.12, .6, .12, .6, { w: .05 });
      [-1, 1].forEach(function (d) { var X = .48 - Math.cos(e * PI * .8) * .48, s = .1 * Math.sin(e * PI * .8), o = d * X; over(g, 'poly', [d * .48, -.75, o, -.75 - s, o, .75 + s, d * .48, .75], { w: .045, fill: .12 }); g.arc(o, 0, .17, d > 0 ? -PI / 2 : PI / 2, d > 0 ? PI / 2 : PI * 1.5, { hi: 1, w: .04, a: 1 - g.ease(e * 4), fill: .4 }); });
    },
    'kitchen-measures': function (g) {
      var u = g.loop(7), e = g.ease((u - .05) / .13) * (1 - g.ease((u - .68) / .12)), k = g.ease((u - .16) / .5), o = 1 - g.ease((u - .92) / .08), n = Math.round(k * 24) * 5, pour = g.ease((u - .15) / .05) * (1 - g.ease((u - .64) / .05)), i;
      g.at(-.42, -.5, 1.15 * e, 1, function () { g.poly(-.26, -.24, .26, -.24, .2, .28, -.2, .28, { w: .05, fill: .08 }).arc(-.27, 0, .13, PI / 2, PI * 1.5, { w: .05 }); [-.08, .06].forEach(function (y) { g.line(.04, y, .2, y, { w: .03 }); }); });
      if (pour > 0) { g.line(-.04, -.32, .06, -.18, .06, .2, { hi: 1, w: .09, a: .35 * pour }); for (i = 0; i < 5; i++) g.disc(.06 + .03 * Math.sin(i * 4), g.mix(-.2, .22, g.loop(.7, i / 5)), .03, { hi: 1, a: pour }); }
      g.clip(.06, .2, 1.1, g.mix(0, .62, k), function () { g.x.beginPath(); g.x.ellipse(.06, .06, .46, .34, 0, 0, PI); g.x.closePath(); g.done({ w: .01, hi: 1, fill: .55, a: o }); });
      g.x.beginPath(); g.x.ellipse(.06, .06, .5, .38, 0, 0, PI); g.x.closePath(); g.done({ w: .05 }); g.line(-.6, .5, .72, .5, { w: .06 }); g.box(.06, .7, 1.5, .36, .08, { w: .05, fill: .1 }).text((o < 1 ? 120 : n) + ' g', .06, .7, .27, { hi: 1, a: o });
    },
    'land-area-converter': function (g) {
      var Q = [-.84, .06, -.02, -.52, .84, .02, .1, .78], u = g.loop(8), n = u * 1.25 * 12, o = 1 - g.ease((u - .92) / .07), i;
      function at(x, y) { return [0, 1].map(function (k) { return g.mix(g.mix(Q[k], Q[2 + k], x), g.mix(Q[6 + k], Q[4 + k], x), y); }); }
      for (i = 0; i < 12; i++) { var c = i % 4, r = i / 4 | 0, k = g.ease((n - i) * 1.2), p = [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]].map(function (q) { return at(.03 + q[0] * .235, .03 + q[1] * .313); }), m = at(.03 + (c + .5) * .235, .03 + (r + .5) * .313); g.poly([].concat.apply([], p), { w: .025, a: .45 }); if (k > 0) g.at(m[0], m[1], 0, 1, function () { g.poly([].concat.apply([], p.map(function (q) { return [(q[0] - m[0]) * .8 * k, (q[1] - m[1]) * .8 * k]; })), { hi: 1, w: .02, fill: .4, a: o }); }); }
      g.poly(Q, { w: .055 }); for (i = 0; i < 8; i += 2) { g.line(Q[i], Q[i + 1], Q[i], Q[i + 1] - .3, { w: .055 }).disc(Q[i], Q[i + 1] - .32, .055); } g.spark(Q.concat(Q[0], Q[1]), g.loop(8), .06);
    },
    'medicine-chart': function (g) {
      var s = g.steps(8, 1.1), o = s[0] === 7 ? 1 - g.ease(s[1]) : 1, i, a = g.t * 2 * PI / 8.8 - 1;
      g.at(-.08, .1, -.16, 1, function () { g.box(0, 0, 1.24, 1.36, .12, { w: .05, fill: .07 }); for (i = 0; i < 6; i++) { var x = i % 2 ? .28 : -.28, y = -.42 + (i >> 1) * .42, k = i < s[0] ? 1 : i === s[0] ? g.ease(s[1] * 1.8) : 0; k *= o; g.box(x, y, .46, .28, .14, { w: .03, a: .45 }); if (k < 1) g.at(x, y, 0, 1 - k, function () { g.box(0, 0, .4, .22, .11, { w: .04, a: 1 - k }).box(-.1, 0, .2, .22, .1, { w: 0, fill: .6 * (1 - k) }); }); if (k > 0) g.trace([x - .1, y, x - .03, y + .07, x + .12, y - .09], k, { hi: 1, w: .055, a: o }); } });
      over(g, 'ring', [.55, -.52, .33], { hi: 1, w: .05, fill: .12 }); g.line(.55, -.52, .55 + .2 * Math.cos(a), -.52 + .2 * Math.sin(a), { hi: 1, w: .045 }).line(.55, -.52, .55 + .13 * Math.cos(-1.2), -.52 + .13 * Math.sin(-1.2), { hi: 1, w: .055 });
    },
    'monthly-budget-planner': function (g) {
      var s = g.steps(7, 1.3), o = s[0] === 6 ? 1 - g.ease(s[1] * 1.1) : 1, i, j, x, n, add, X = [-.6, 0, .6], T = [0, 1, 2, 0, 1, 0], c = T[s[0]] || 0, f = s[1] / .72, I = [
        function (p) { g.poly(-.13, 0, 0, -.13, .13, 0, .09, 0, .09, .13, -.09, .13, -.09, 0, p); },
        function (p) { g.oval(-.07, -.07, .05, .07, p).line(-.07, 0, -.07, .14, p).line(.04, -.14, .04, -.04, .1, -.04, .1, -.14, p).line(.07, -.04, .07, .14, p); },
        function (p) { g.poly(0, -.13, .18, -.04, 0, .05, -.18, -.04, p).line(-.1, .01, -.1, .1, .1, .1, .1, .01, p); }];
      for (i = 0; i < 3; i++) { x = X[i]; for (n = 0, j = 0; j < 6; j++) if (T[j] === i) n += j < s[0] ? 1 : j === s[0] ? g.ease((s[1] - .68) / .3) : 0; add = .1 + .15 * n * o; g.line(x * .36, i === 1 ? -.32 : -.44, x, -.1, { w: .035, a: .5, dash: [.03, .08] });
        g.box(x, .84 - add / 2, .42, add, .04, { w: .015, hi: 1, fill: .4 }).box(x, .46, .52, .86, .13, { w: .05, fill: .06 }).box(x, 0, .44, .09, .04, { w: .045 }); g.at(x, .33, 0, 1, function () { I[i]({ w: .035 }); }); }
      if (s[0] < 6 && f < 1.1) g.disc(g.mix(0, X[c], g.ease(f)), g.mix(-.55, -.06, f), .075, { hi: 1, a: Math.min(1, f * 5, (1.1 - f) * 8) });
      over(g, 'ring', [0, -.6, .28 + .015 * Math.sin(g.t * 2 * PI / 1.3)], { hi: 1, w: .05, fill: .18 }); g.text('₹', 0, -.59, .38, { hi: 1 });
    },
    'monthly-hisab': function (g) {
      var n = g.loop(9) * 24, o = 1 - g.ease((g.loop(9) - .92) / .07), i, x, y; g.box(.14, -.1, 1.46, 1.5, .1, { w: .05, fill: .05 }).line(-.59, -.5, .87, -.5, { w: .04 }).line(-.25, -.92, -.25, -.76, { w: .06 }).line(.53, -.92, .53, -.76, { w: .06 });
      for (i = 0; i < 20; i++) { x = -.38 + (i % 5) * .26; y = -.3 + (i / 5 | 0) * .25; var k = g.ease(n - i) * o; if (i === 8 || i === 12) g.line(x - .05, y - .05, x + .05, y + .05, { w: .035, a: k }).line(x + .05, y - .05, x - .05, y + .05, { w: .035, a: k }); else g.disc(x, y, .035 + .045 * k, { hi: k > .02, a: .45 + .55 * k }); }
      g.at(-.48, .42, .06 * Math.sin(g.t * 2 * PI / 4.5), 1, function () { over(g, 'poly', [-.14, -.36, .14, -.36, .14, -.22, .3, -.02, .3, .44, -.3, .44, -.3, -.02, -.14, -.22], { w: .05, fill: .14 }); g.box(0, -.4, .4, .1, .04, { w: .045, fill: .4 }).line(-.3, .06, .3, .06, { w: .035 }); g.x.beginPath(); g.x.moveTo(0, .1); g.x.quadraticCurveTo(.17, .31, 0, .34); g.x.quadraticCurveTo(-.17, .31, 0, .1); g.done({ hi: 1, w: .035, fill: .7 }); });
    },
    'packing-list': function (g) {
      var u = g.loop(8), o = 1 - g.ease((u - .92) / .07), D = [[-.36, -.06, function (p) { g.poly(-.11, -.24, -.3, -.12, -.23, .02, -.16, -.02, -.16, .26, .16, .26, .16, -.02, .23, .02, .3, -.12, .11, -.24, 0, -.16, p); }],
        [.36, -.06, function (p) { g.poly(-.26, -.16, -.12, -.16, -.07, -.24, .07, -.24, .12, -.16, .26, -.16, .26, .22, -.26, .22, p).ring(0, .03, .12, p); }],
        [-.36, .56, function (p) { g.poly(-.27, -.16, -.1, -.16, -.03, 0, .2, .04, .28, .15, -.27, .15, p); }],
        [.36, .55, function (p) { g.poly(-.06, -.22, .06, -.22, .06, -.13, .13, -.06, .13, .21, -.13, .21, -.13, -.06, -.06, -.13, p).line(-.13, .06, .13, .06, p); }]];
      g.line(-.24, -.42, -.24, -.86, .24, -.86, .24, -.42, { w: .055 }).box(0, .22, 1.6, 1.26, .16, { w: .055, fill: .06 }).line(0, -.38, 0, .82, { a: .4 }).line(-.76, .27, .76, .27, { a: .4 }).disc(-.52, .88, .05).disc(.52, .88, .05);
      D.forEach(function (d, i) { var k = g.ease((u - .02 - i * .11) / .1); g.box(d[0], d[1], .5, .42, .06, { w: .025, a: .4 * (1 - k * o), dash: [.05, .06] }); g.at(d[0], d[1] - .25 * (1 - k), 0, 1, function () { d[2]({ hi: 1, w: .045, fill: .22, a: k * o }); }); });
    },
    'passport-photo-sheet': function (g) {
      var u = g.loop(7), y = g.mix(-1.2, 0, g.ease(u / .45)), a = 1 - g.ease((u - .9) / .09), i, on = u < .45; g.line(-.42, -.7, -.42, -.9, .42, -.9, .42, -.7, { w: .045, a: .7 });
      g.clip(0, .28, 1.8, 1.32, function () { g.box(0, .24 + y, 1.3, 1.22, .04, { w: .05, fill: .08, a: a }); for (i = 0; i < 6; i++) { var x = (i % 3 - 1) * .4, Y = -.04 + (i / 3 | 0) * .54 + y; g.box(x, Y, .33, .44, .02, { hi: 1, w: .03, fill: .12, a: a }); person(g, x, Y + .05, .24, { hi: 1, w: .14, fill: .3, a: a }); } g.line(-.6, .23 + y, .6, .23 + y, { dash: [.05, .06], w: .025, a: .6 * a }); });
      over(g, 'box', [0, -.52, 1.72, .4, .09], { w: .055, fill: .12 }).line(-.7, -.4, .7, -.4, { w: .05, a: .6 }); g.disc(.66, -.58, .045, { hi: 1, a: on ? .4 + .6 * g.wave(.8) : 1 }).line(-.7, -.58, -.4, -.58, { w: .04 });
    },
    'pdf-compress-convert': function (g) {
      var e = g.ease(g.wave(5.6, .1) * 1.5 - .15), h = g.mix(1.02, .34, e), w = g.mix(.84, 1.06, e), y = .66 - h; g.line(-.76, -.66, -.76, .7, { w: .05 }).line(.76, -.66, .76, .7, { w: .05 }).box(0, -.7, 1.72, .14, .05, { w: .05, fill: .2 }).box(0, .77, 1.72, .18, .05, { w: .05, fill: .2 });
      g.line(0, -.62, 0, y - .16, { w: .11 }).box(0, y - .09, 1.36, .13, .04, { hi: 1, w: .05, fill: .35 }).line(-.2, -.87, .2, -.87, { hi: 1, w: .06 }).line(0, -.87, 0, -.78, { w: .06 });
      g.at(0, .66 - h / 2, 0, 1, function () { g.poly(-w / 2, -h / 2, w / 2 - .2, -h / 2, w / 2, -h / 2 + .2 * h, w / 2, h / 2, -w / 2, h / 2, { w: .045, fill: .1 + .3 * e }); g.x.scale(1, g.mix(1, .62, e)); g.text('PDF', 0, 0, .38, { hi: 1 }); });
    },
    'percentage-calculator': function (g) {
      var u = g.loop(7), k = g.ease(u / .33) * (1 - g.ease((u - .86) / .13)), a = -PI / 2, q = [[-.46, -.44, .75], [.46, .44, .25]]; g.line(.47, -.78, -.47, .78, { w: .1 }).spark([-.47, .78, .47, -.78], g.wave(7), .06);
      q.forEach(function (c, i) { var f = c[2] * k * 2 * PI; g.ring(c[0], c[1], .36, { w: .05, a: .45 }); g.arc(c[0], c[1], .36, a, a + f, { hi: 1, w: .1 }); if (i) { g.x.beginPath(); g.x.moveTo(c[0], c[1]); g.x.arc(c[0], c[1], .24, a, a + f); g.x.closePath(); g.done({ hi: 1, w: .02, fill: .6 }); g.ring(c[0], c[1], .24, { a: .4, w: .025 }); } else g.text(String(Math.round(c[2] * 100 * k)), c[0], c[1], .34, { hi: 1 }); });
    }
  });
})();

/* second half: period-calendar to yoga-timer */
EDU_ART.add({
  'emergency-card': function (g) {
    var u = g.loop(4.5), ring = g.loop(2.25), on = ring < .55 ? Math.sin(ring / .55 * Math.PI) : 0, shake = Math.sin(ring * 2 * Math.PI * 9) * .1 * on, i, beat = [-.62, .57, -.34, .57, -.25, .47, -.15, .7, -.04, .3, .08, .78, .17, .57, .62, .57], o = 1 - g.ease((u - .86) / .14);
    g.box(0, .4, 1.6, .98, .13, { w: .05, fill: .08 });
    g.line(-.8, .19, .8, .19, { a: .45, w: .03 }); g.text('SOS', -.45, .045, .24);
    g.curve(function (k) { var a = k * 2 * Math.PI; return [.55 + Math.sin(a) * Math.pow(Math.sin(a / 2), 1.4) * .08, .045 - Math.cos(a) * .085]; }, { w: .035, fill: .5 });
    g.trace(beat, g.ease(u / .62), { hi: 1, w: .05, a: o }); if (u < .66) g.spark(beat, g.ease(u / .62), .04);
    g.at(0, -.52, -.35 + shake, 1, function () {
      g.arc(0, .22, .36, -Math.PI * .84, -Math.PI * .16, { hi: 1, w: .07 });
      g.at(-.33, .06, .28, 1, function () { g.box(0, 0, .17, .2, .05, { hi: 1, w: .03, fill: .9 }); }); g.at(.33, .06, -.28, 1, function () { g.box(0, 0, .17, .2, .05, { hi: 1, w: .03, fill: .9 }); });
    });
    for (i = 0; i < 2; i++) { g.arc(.1, -.52, .46 + i * .16, -.62, .12, { hi: 1, a: on * (1 - i * .35), w: .04 }); g.arc(-.1, -.46, .46 + i * .16, Math.PI - .12, Math.PI + .62, { hi: 1, a: on * (1 - i * .35), w: .04 }); }
  },
  'japa-counter': function (g) {
    var n = 16, s = g.steps(n, .5), i, a, x, y, on, now = s[0], u = s[1], PI = Math.PI, press = u < .3 ? g.ease(u / .3) : 1 - g.ease((u - .3) / .5), full = now === n - 1 ? g.ease(u * 2) : 0;
    g.ring(0, 0, .7, { a: .3, w: .025 });
    for (i = 0; i < n; i++) {
      a = -PI / 2 + i / n * 2 * PI; x = Math.cos(a) * .7; y = Math.sin(a) * .7; on = i < now ? 1 : i === now ? g.ease(u * 4) : now === 0 ? 1 - g.ease(u * 3) : 0;
      if (on > 0) g.disc(x, y, (.085 + (i === now ? .035 * press : 0)) * (.5 + .5 * on), { hi: i === now || full > 0, a: on }); if (on < 1) g.ring(x, y, .085, { a: .55 * (1 - on), w: .035 });
    }
    g.text(String(now + 1), 0, .03, .58, { hi: 1 });
    g.ring(0, 0, g.mix(.32, .52, u), { hi: 1, a: .5 * (1 - u) * (u > .02 ? 1 : 0), w: .03 });
  },
  'period-calendar': function (g) {
    var i, a, u = g.loop(8.4), d, b = 1 + .1 * g.wave(2.8);
    for (i = 0; i < 28; i++) { a = i / 28 * 6.2832 - 1.5708; d = Math.abs(((u * 28 - i + 42) % 28) - 14); if (i < 5) g.disc(.78 * Math.cos(a), .78 * Math.sin(a), .075, { hi: 1 }); else g.disc(.78 * Math.cos(a), .78 * Math.sin(a), .038 + .02 * Math.max(0, 1 - d / 2), { a: .75 }); }
    d = u * 28; a = (Math.floor(d) + g.ease(d % 1 * 1.6)) / 28 * 6.2832 - 1.5708; g.ring(.78 * Math.cos(a), .78 * Math.sin(a), .125, { hi: 1, w: .035 });
    g.box(0, .04, .84, .78, .1, { w: .045, fill: .08 }).line(-.42, -.15, .42, -.15, { w: .04 }).line(-.2, -.44, -.2, -.28, { w: .05 }).line(.2, -.44, .2, -.28, { w: .05 });
    g.at(0, .17, 0, b, function () { g.x.beginPath(); g.x.moveTo(0, -.22); g.x.bezierCurveTo(.05, -.1, .14, -.03, .14, .05); g.x.arc(0, .05, .14, 0, 3.1416); g.x.bezierCurveTo(-.14, -.03, -.05, -.1, 0, -.22); g.done({ hi: 1, fill: .6, w: .035 }); });
  },
  'photo-collage-maker': function (g) {
    var w = g.ease(g.wave(5, .5) * 1.3 - .15), d = .13 * w, r = .1 * w, S = { w: .04, fill: .07 };
    g.at(-.4 - d, -.32 - d, -r, 1, function () { g.box(0, 0, .72, .94, .06, S).ring(0, -.13, .15, { hi: 1, w: .04 }).arc(0, .4, .26, -2.9, -.24, { hi: 1, w: .04 }); });
    g.at(.4 + d, -.48 - d, r, 1, function () { g.box(0, 0, .72, .62, .06, S).disc(.18, -.13, .07, { hi: 1 }).line(-.3, .2, -.1, -.08, .06, .12, .15, .02, .3, .2, { hi: 1, w: .04 }); });
    g.at(.4 + d, .32 + d, -r, 1, function () { g.box(0, 0, .72, .82, .06, S); for (var i = 0; i < 6; i++) g.ring(.15 * Math.cos(i * 1.0472), .15 * Math.sin(i * 1.0472) - .04, .075, { hi: 1 }); g.disc(0, -.04, .06, { hi: 1 }); });
    g.at(-.4 - d, .5 + d, r, 1, function () { g.box(0, 0, .72, .46, .06, S).poly(.02, -.16, .16, -.02, .02, .12, -.12, -.02, { hi: 1, w: .035 }).curve(function (u) { return [-.12 - .16 * u, -.02 + .14 * u + .04 * Math.sin(u * 9)]; }, { hi: 1, w: .025 }, 12); });
    g.box(0, 0, 1.76, 1.72, .1, { a: 1 - w, w: .035, hi: 1 });
  },
  'photo-enhancer': function (g) {
    var s = g.mix(-.68, .68, g.wave(6, -.2)), i, j, x, y, k; g.box(0, 0, 1.64, 1.64, .12, { w: .045 });
    g.clip((s - .8) / 2, 0, s + .8, 1.6, function () { g.ring(0, -.14, .36, { w: .045, fill: .12 }).arc(0, -.14, .36, 3.5, 5.9, { w: .1 }).disc(-.13, -.16, .045, { hi: 1 }).disc(.13, -.16, .045, { hi: 1 }).arc(0, -.1, .17, .5, 2.64, { hi: 1, w: .04 }).arc(0, .92, .62, 3.4, 6.02, { w: .045, fill: .12 }); });
    g.clip((s + .8) / 2, 0, .8 - s, 1.6, function () { for (i = 0; i < 8; i++) for (j = 0; j < 8; j++) { x = -.7 + i * .2; y = -.7 + j * .2; k = Math.hypot(x, y + .14) < .42 ? (y < -.3 ? .75 : .32) : Math.hypot(x, y - .92) < .62 ? .5 : .07; g.box(x, y, .18, .18, 0, { w: 0, fill: k * 1.25 + .1 * g.rnd(i * 9 + j) }); } });
    g.line(s, -.9, s, .9, { hi: 1, w: .04 }).disc(s, 0, .07, { hi: 1 });
  },
  'plant-care': function (g) {
    var i, u, w = .05 * Math.sin(g.t * 1.05), L = function (x, y, a, s) { g.at(x, y, a + w, s, function () { g.x.beginPath(); g.x.moveTo(0, 0); g.x.quadraticCurveTo(.2, -.22, .5, 0); g.x.quadraticCurveTo(.2, .22, 0, 0); g.done({ w: .04, fill: .15 }).line(0, 0, .3, 0, { a: .6, w: .025 }); }); };
    g.poly(-.68, .4, .22, .4, .1, .88, -.56, .88, { w: .045, fill: .1 }).box(-.23, .36, 1.02, .14, .04, { w: .045 });
    g.curve(function (u) { return [-.23 - .06 * Math.sin(u * 3), .28 - .72 * u]; }, { w: .045 }); L(-.27, .02, -2.7, .95); L(-.27, -.16, -.75, .3 + .3 * g.wave(5, .1)); L(-.27, -.2, -2.4, .8); L(-.24, -.4, -1.75, .9);
    g.at(.47, -.46, -.36 - .14 * g.wave(4, .1), 1, function () { g.poly(-.2, -.2, .24, -.2, .28, .24, -.24, .24, { w: .045, fill: .12 }).line(-.23, .14, -.5, -.12, -.56, -.06, { w: .045 }).arc(.27, .02, .16, -1.4, 1.4, { w: .04 }); });
    for (i = 0; i < 3; i++) { u = g.loop(2.1, i / 3); g.disc(.01, g.mix(-.18, .24, u * u), .05, { hi: 1, a: Math.min(1, u * 6, (1 - u) * 6) }); }
  },
  'printable-calendar-maker': function (g) {
    var u = g.loop(6.4), p = g.ease(u / .42), a = 1 - g.ease((u - .88) / .1), y = g.mix(-1.42, .22, p), i, j;
    g.box(0, -.6, 1.62, .46, .12, { w: .045, fill: .1 }).line(-.66, -.42, .66, -.42, { w: .05 }).line(-.5, -.88, .5, -.88, { w: .045 }).line(-.5, -.88, -.5, -.83, { w: .045 }).line(.5, -.88, .5, -.83, { w: .045 }).disc(.6, -.64, .05, { hi: 1, a: .5 + .5 * g.wave(1.6) });
    g.clip(0, .28, 1.9, 1.36, function () { g.box(0, y, 1.14, 1.28, .05, { w: .04, a: a, fill: .06 }).box(0, y - .48, .96, .14, .04, { w: 0, fill: .85, a: a });
      for (j = 0; j < 4; j++) for (i = 0; i < 5; i++) g.box(-.4 + i * .2, y - .22 + j * .22, .13, .14, .03, i === 3 && j === 1 || i === 1 && j === 2 ? { hi: 1, fill: .9, a: a } : { w: 0, fill: .45, a: a }); });
  },
  'private-diary': function (g) {
    var o = g.ease(g.wave(6, .56) * 2.4 - 1.2);
    g.box(-.14, 0, 1.24, 1.7, .12, { w: .05, fill: .07 }).line(-.52, -.85, -.52, .85, { w: .04 }); [-.6, -.2, .2, .6].forEach(function (y) { g.line(-.86, y, -.68, y, { w: .05 }); });
    g.ring(-.02, -.42, .24, { w: .04 }).disc(-.1, -.47, .035).disc(.06, -.47, .035).arc(-.02, -.42, .13, .4, 2.74, { w: .035 });
    g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.box(.48, .34, .78, .66, .1, { w: 0, fill: 1 }); g.x.restore();
    g.box(.48, .36, .66, .52, .08, { w: .05, hi: 1, fill: .22 }).disc(.48, .32, .065, { hi: 1 }).line(.48, .34, .48, .48, { hi: 1, w: .05 });
    g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.box(.48, -.06, .5, .28, .1, { w: 0, fill: 1 }); g.x.restore();
    g.at(.67, .08, o * .7, 1, function () { g.line(0, 0, 0, -.1, { hi: 1, w: .06 }).arc(-.19, -.1, .19, -3.1416, 0, { hi: 1, w: .06 }).line(-.38, -.1, -.38, -.02, { hi: 1, w: .06 }); });
  },
  'qr-barcode-scanner': function (g) {
    var c = .125, s = g.mix(-.72, .72, g.wave(4.6, .12)), i, j, x, y; [[-1, -1], [1, -1], [-1, 1]].forEach(function (f) { g.box(f[0] * .375, f[1] * .375, .34, .34, .04, { w: .055 }).box(f[0] * .375, f[1] * .375, .13, .13, .02, { w: 0, fill: 1 }); });
    for (i = 0; i < 9; i++) for (j = 0; j < 9; j++) { if (i < 4 && j < 4 || i > 4 && j < 4 || i < 4 && j > 4 || g.rnd(i * 13 + j * 5) < .42) continue; x = (i - 4) * c; y = (j - 4) * c; g.box(x, y, c * .84, c * .84, .015, { w: 0, fill: 1, hi: Math.abs(y - s) < .14 }); }
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (f) { g.line(f[0] * .84, f[1] * .5, f[0] * .84, f[1] * .84, f[0] * .5, f[1] * .84, { w: .055 }); });
    g.line(-.84, s, .84, s, { hi: 1, w: .045 });
  },
  'recipe-finder': function (g) {
    var i, u, x, a, D = [function () { g.ring(0, 0, .14, { hi: 1, w: .04, fill: .25 }).line(-.07, -.15, 0, -.1, .07, -.15, { hi: 1, w: .035 }); }, function () { g.curve(function (v) { return [-.16 + .32 * v, .1 * Math.sin(v * 2.6)]; }, { hi: 1, w: .07 }, 12).line(-.16, 0, -.22, -.05, { hi: 1 }); }, function () { g.poly(-.09, -.12, .09, -.12, 0, .2, { hi: 1, w: .04, fill: .25 }).line(-.06, -.22, 0, -.13, .06, -.22, { hi: 1 }); }];
    for (i = 0; i < 3; i++) { u = g.loop(4.5, [.5, .17, .84][i]); x = [-.42, 0, .42][i]; a = Math.min(1, u * 5, (1 - u) * 7); g.x.save(); g.at(x, g.mix(-.62, .12, u * u), (u - .4) * [1, -1.4, .8][i], 1, function () { g.at(0, 0, 0, Math.max(a, .02) * 1.3, D[i]); }); g.x.restore(); }
    g.oval(0, .2, .68, .12, { w: .045 }); g.x.beginPath(); g.x.moveTo(-.68, .2); g.x.bezierCurveTo(-.6, .72, .6, .72, .68, .2); g.done({ w: .05, fill: .12 }); g.arc(-.76, .22, .1, .8, 5.4, { w: .045 }).arc(.76, .22, .1, -2.3, 2.3, { w: .045 });
    [-.3, 0, .3].forEach(function (f, i) { var h = .2 + .07 * g.wave(1.7, i * .33); g.curve(function (v) { return [f + .07 * Math.sin(v * 6.2832) * (1 - v * .3), .9 - h * (1 - Math.abs(2 * v - 1)) - .02]; }, { hi: 1, w: .045, fill: .5 }, 16); });
  },
  'renewal-reminder': function (g) {
    var r = g.t * .7, s = .26 * Math.sin(g.t * 4.2) * g.ease(g.wave(4.5, .1) * 1.6), i, a;
    for (i = 0; i < 2; i++) { a = r + i * 3.1416; g.arc(0, 0, .8, a, a + 2.6, { w: .05 }); g.at(.8 * Math.cos(a + 2.62), .8 * Math.sin(a + 2.62), a + 2.62 + 1.5708, 1, function () { g.line(-.1, -.12, .04, 0, -.1, .12, { w: .05 }); }); }
    g.at(0, -.42, s, 1, function () { g.x.beginPath(); g.x.moveTo(-.44, .68); g.x.bezierCurveTo(-.26, .52, -.38, .08, 0, .06); g.x.bezierCurveTo(.38, .08, .26, .52, .44, .68); g.x.closePath(); g.done({ hi: 1, w: .05, fill: .14 }).ring(0, 0, .06, { hi: 1, w: .04 }); });
    g.arc(-s * 1.5, .32, .13, .15, 3, { hi: 1, w: .06 });
  },
  'resume-builder': function (g) {
    var u = g.loop(7), k = function (i) { return g.ease((u - .03 - i * .045) / .12); }, o = 1 - g.ease((u - .9) / .1), i;
    g.box(-.05, 0, 1.36, 1.74, .08, { w: .045, fill: .05 }).box(-.38, -.48, .48, .54, .05, { w: .04 }).ring(-.38, -.56, .1, { w: .04, fill: .3 }).arc(-.38, -.22, .17, 3.3, 6.12, { w: .04, fill: .3 });
    g.box(-.02 + .22 * k(0), -.62, .44 * k(0), .12, .04, { w: 0, fill: 1, hi: 1, a: o }); g.line(-.02, -.42, .42, -.42, { a: .5, w: .04 }).line(-.02, -.28, .28, -.28, { a: .5, w: .04 });
    for (i = 0; i < 3; i++) { g.disc(-.54, .06 + i * .24, .05).line(-.36, .06 + i * .24, .42, .06 + i * .24, { a: .3, w: .07 }); if (k(i + 1) > 0) g.line(-.36, .06 + i * .24, -.36 + [.72, .5, .62][i] * k(i + 1), .06 + i * .24, { hi: 1, w: .07, a: o }); }
    g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.box(.6, .62, .56, .56, .28, { w: 0, fill: 1 }); g.x.restore(); g.ring(.6, .62, .23, { w: .045, fill: .1 }); g.trace([.49, .63, .57, .71, .72, .53], k(4.4), { hi: 1, w: .06, a: o });
  },
  'savings-growth': function (g) {
    var u = g.loop(8), o = 1 - g.ease((u - .9) / .09), c, i, x, n, k, y, f, h; g.line(-.88, .84, .88, .84, { w: .045 });
    for (c = 0; c < 3; c++) { x = -.58 + c * .58; n = [3, 5, 9][c]; k = g.ease(u / .5) * n; h = c === 2;
      for (i = 0; i < n; i++) { f = g.ease(k - i); if (f <= 0) break; y = .72 - i * .14 - (1 - f) * .12; g.x.beginPath(); g.x.ellipse(x, y, .23, .07, 0, i === Math.ceil(k) - 1 ? -3.1416 : 0, 3.1416); g.done({ hi: h, w: .04, a: f * o, fill: .1 }).line(x - .23, y, x - .23, y - .06, { hi: h, w: .04, a: f * o }).line(x + .23, y, x + .23, y - .06, { hi: h, w: .04, a: f * o }); }
      y = .72 - k * .14; g.text('₹', x, y - .22, .26, { hi: h, a: o * Math.min(1, k) }); }
  },
  'shagun-register': function (g) {
    var p = g.ease(g.wave(5.6, .04) * 1.3 - .1), y = g.mix(.2, -.42, p), i;
    g.clip(0, -.5, 1.9, .84, function () { g.box(0, y, 1.24, .82, .05, { hi: 1, w: .045, fill: .1 }).text('₹', -.4, y - .2, .3, { hi: 1 }).ring(.02, y - .2, .13, { hi: 1, w: .035 }).line(.3, y - .26, .5, y - .26, { hi: 1, w: .04 }).line(.3, y - .14, .5, y - .14, { hi: 1, w: .04 }); });
    g.box(0, .38, 1.72, .98, .08, { w: .05, fill: .1 }).ring(0, .38, .27, { w: .045, fill: .2 }).text('₹1', 0, .38, .27);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (f) { for (i = 0; i < 3; i++) g.arc(f[0] * .86, .38 + f[1] * .49, .14 + i * .1, Math.atan2(-f[1], -f[0]) - .7, Math.atan2(-f[1], -f[0]) + .7, { w: .03, a: .8 - i * .15 }); });
  },
  'shopping-calculator': function (g) {
    var m = .03 * Math.sin(g.t * 1.4), i, s = .16 * Math.sin(g.t * 1.75);
    g.at(m, 0, 0, 1, function () { g.line(-.88, -.34, -.66, -.34, -.42, .42, .56, .42, { w: .055 }).line(-.6, -.14, .76, -.14, .6, .24, -.48, .24, { w: .05 }); for (i = 0; i < 3; i++) g.line(-.24 + i * .28, -.12, -.2 + i * .24, .22, { w: .035, a: .7 });
      [-.28, .44].forEach(function (x) { g.ring(x, .66, .14, { w: .05 }); g.at(x, .66, m * 24, 1, function () { g.line(-.08, 0, .08, 0, { w: .035 }); }); }); });
    g.at(.14 + m, -.86, s, 1, function () { g.poly(0, 0, .3, .16, .3, .58, -.3, .58, -.3, .16, { hi: 1, w: .05, fill: .1 }).text('%', 0, .35, .34, { hi: 1 }).disc(0, .11, .035, { hi: 1 }); });
  },
  'signature-maker': function (g) {
    var K = [-.62, .2, -.5, -.3, -.3, -.66, -.2, -.5, -.36, -.05, -.62, .4, -.82, .3, -.6, .1, -.3, .1, -.16, -.12, -.16, .2, -.02, .16, .06, -.1, .08, .2, .2, .16, .28, -.1, .3, .18, .42, .14, .58, -.12, .5, .22, 0, .4, -.5, .5, -.3, .58, .1, .52, .56, .44], p = [], i, j, k, v, c, u = g.loop(6.5), o = 1 - g.ease((u - .88) / .1), q, n = K.length / 2;
    for (i = 0; i < n - 1; i++) for (j = 0; j < 7; j++) { v = j / 7; for (c = 0; c < 2; c++) { k = [Math.max(i - 1, 0), i, i + 1, Math.min(i + 2, n - 1)].map(function (m) { return K[m * 2 + c]; }); p.push(k[1] + .5 * v * (k[2] - k[0] + v * (2 * k[0] - 5 * k[1] + 4 * k[2] - k[3] + v * (3 * (k[1] - k[2]) + k[3] - k[0])))); } }
    g.line(-.86, .8, .86, .8, { w: .045, a: .5 }); q = g.trace(p, g.ease(u / .62), { hi: 1, w: .06, a: o }); g.at(q[0], q[1], .5, 1, function () { g.poly(0, 0, -.1, -.22, .1, -.22, { w: .045, fill: .3, a: o * Math.min(1, u * 20) }).line(-.1, -.22, -.1, -.56, .1, -.56, .1, -.22, { w: .045, a: o * Math.min(1, u * 20) }); });
  },
  'size-finder': function (g) {
    var s = g.steps(3, 3), u = s[1], R = [.34, .5, .42][s[0]], n = ['8', '20', '14'][s[0]], a = g.ease(u / .1) * g.ease((1 - u) / .08), k = g.ease((u - .12) / .46), fit = g.ease((u - .56) / .1) * a, r = g.mix(.1, R - .055, k), y = -.12, T = y - R - .07, m = -.76 + r * 3.1, i;
    g.ring(0, y, r, { hi: 1, w: .035, fill: .22 + .3 * fit, a: a });
    g.ring(0, y, R, { w: .045, a: a }).ring(0, y, R + .085, { w: .045, a: a }).poly(-.14, T - .09, -.08, T - .16, .08, T - .16, .14, T - .09, 0, T + .04, { w: .04, fill: .3, a: a, hi: fit > .5 ? 1 : 0 });
    if (fit > 0) g.text(n, 0, y, .4, { hi: 1, a: fit }); else g.line(-r, y, r, y, { hi: 1, w: .03, a: a });
    g.box(0, .73, 1.76, .32, .05, { w: .045, fill: .08 }); for (i = 0; i < 16; i++) g.line(-.76 + i * .101, .58, -.76 + i * .101, i % 5 ? .66 : .75, { w: .028, a: .75 });
    g.line(-.76, .82, m, .82, { hi: 1, w: .035, a: a }).line(m, .55, m, .89, { hi: 1, w: .05, a: a });
  },
  'smart-summarizer': function (g) {
    var i, u, y, w, a, k; g.line(-.84, -.3, -.13, .16, -.13, .38, { w: .05 }).line(.84, -.3, .13, .16, .13, .38, { w: .05 });
    for (i = 0; i < 6; i++) { u = g.loop(6, i / 6); y = -.88 + u * 1.12; w = (y < -.3 ? .72 : g.mix(.68, .06, Math.min(1, (y + .3) / .46))) * (.82 + .18 * g.rnd(i)); a = Math.min(1, u * 6, (1 - u) * 6); g.line(-w, y, w, y, { w: .055, a: a * .75 }); }
    for (i = 0; i < 3; i++) { k = g.ease((g.loop(6) - .02 - i * .1) / .1) * (1 - g.ease((g.loop(6) - .9) / .09)); g.disc(-.46, .52 + i * .17, .045, { hi: 1, a: k }); if (k > 0) g.line(-.3, .52 + i * .17, -.3 + [.8, .6, .72][i] * k, .52 + i * .17, { hi: 1, w: .06, a: k }); }
  },
  'split-bill': function (g) {
    var w = g.ease(g.wave(5, .02) * 1.5 - .25), d = .13 * w, i, a;
    for (i = 0; i < 3; i++) { a = i * 2.0944 - 2.618; g.at(d * Math.cos(a), d * Math.sin(a) - .1, 0, 1, function () { g.x.beginPath(); g.x.moveTo(0, 0); g.x.arc(0, 0, .35, a - 1.0472, a + 1.0472); g.x.closePath(); g.done({ hi: 1, w: .045, fill: .16 }); g.text('₹', .21 * Math.cos(a), .21 * Math.sin(a), .2, { hi: 1, a: w }); }); }
    [[-.66, -.72], [.66, -.72], [0, .63]].forEach(function (p) { g.ring(p[0], p[1], .13, { w: .045, fill: .15 }).arc(p[0], p[1] + .36, .22, -2.9, -.24, { w: .045, fill: .15 }); });
  },
  'sur-taal-trainer': function (g) {
    var s = g.steps(4, 1.1), side = s[0] % 2, D = function (x, y, r, h, b, on) { var q = Math.max(0, 1 - s[1] * 1.8) * on, i;
      g.oval(x, y, r, r * .32, { w: .05, fill: .08 }).oval(x, y, r * .42, r * .14, { hi: on, fill: .9 }); g.x.beginPath(); g.x.moveTo(x - r, y); g.x.bezierCurveTo(x - r * b, y + h * .5, x - r * b, y + h, x - r * .5, y + h); g.x.lineTo(x + r * .5, y + h); g.x.bezierCurveTo(x + r * b, y + h, x + r * b, y + h * .5, x + r, y); g.done({ w: .05, fill: .08 });
      for (i = -1; i < 2; i++) g.line(x + i * r * .62, y + r * (i ? .28 : .34), x + i * r * .5, y + h * .94, { w: .03, a: .6 }); if (on) { g.oval(x, y, r * (.5 + .7 * s[1]), r * (.16 + .24 * s[1]), { hi: 1, a: 1 - s[1], w: .04 }); } };
    D(-.44, .06, .4, .74, 1.3, !side); D(.46, .0, .32, .84, 1.2, side);
    g.text(['सा', 'रे', 'ग', 'म'][s[0]], side ? .46 : -.44, -.36 - .22 * g.ease(s[1]), .42, { hi: 1, a: Math.min(1, s[1] * 6, (1 - s[1]) * 5) });
  },
  'tailor-book': function (g) {
    var k = g.mix(-.12, .46, g.ease(g.wave(5, .02) * 1.2)), x, i;
    g.poly(-.2, -.84, -.42, -.74, -.88, -.14, -.66, .04, -.44, -.2, -.52, .86, .52, .86, .44, -.2, .66, .04, .88, -.14, .42, -.74, .2, -.84, { w: .05, fill: .08 }).arc(0, -.84, .2, 0, 3.1416, { w: .05 }).line(0, -.64, 0, -.26, { w: .04 }).disc(.07, -.5, .025).disc(.07, -.36, .025);
    g.line(-.46, -.1, k, -.1, { hi: 1, w: .035 }).line(-.46, .14, k, .14, { hi: 1, w: .035 }).line(-.46, -.1, -.46, .14, { hi: 1, w: .035 }).line(k, -.15, k, .19, { hi: 1, w: .06 });
    for (x = -.38, i = 0; x < k - .03; x += .08, i++) g.line(x, -.1, x, i % 3 ? -.03 : .05, { hi: 1, w: .025 }); g.text(String(Math.round(32 + 16 * (k + .12))), 0, .46, .36, { hi: 1 });
  },
  'tambola-housie': function (g) {
    var N = [22, 47, 90, 7, 61], C = [[4, 0], [1, 1], [5, 2], [0, 0], [3, 1]], s = g.steps(5, 1.7), u = s[1], i, j, F = [[1, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 1], [1, 0, 1, 0, 0, 1]], o = 1 - g.ease((s[0] + u - 4.7) / .28);
    g.box(0, .42, 1.76, .9, .07, { w: .05, fill: .04 }); g.line(-.86, .27, .86, .27, { w: .03, a: .6 }).line(-.86, .57, .86, .57, { w: .03, a: .6 }); for (i = 1; i < 6; i++) g.line(-.88 + i * .2933, .0, -.88 + i * .2933, .84, { w: .03, a: .6 });
    for (j = 0; j < 3; j++) for (i = 0; i < 6; i++) if (F[j][i]) g.box(-.733 + i * .2933, .12 + j * .3, .13, .14, .03, { w: 0, fill: .5 });
    for (i = 0; i <= s[0]; i++) { j = i < s[0] ? 1 : g.ease((u - .45) / .3); if (j > 0) g.ring(-.733 + C[i][0] * .2933, .12 + C[i][1] * .3, .1 + .1 * (1 - j), { hi: 1, w: .045, fill: .7, a: j * o }); }
    g.at(0, -.5, 0, .9 + .1 * g.ease(Math.min(u, 1 - u) * 5), function () { g.ring(0, 0, .36, { hi: 1, w: .05, fill: .08 }).ring(0, 0, .26, { w: .025 }).text(String(N[s[0]]), 0, 0, .3, { hi: 1, a: Math.min(1, u * 6, (1 - u) * 6) }); });
  },
  'text-to-handwriting': function (g) {
    var p = [], E = function (x, y, rx, ry, a, b) { for (var i = 0; i <= 14; i++) { var t = a + (b - a) * i / 14; p.push(x + rx * Math.cos(t), y + ry * Math.sin(t)); } }, u = g.loop(6.6), v = g.ease(u / .66), o = 1 - g.ease((u - .88) / .1), q, i, d;
    E(-.52, .46, .17, .19, -.7, -6); p.push(-.35, .3, -.35, .58); E(-.24, .56, .1, .1, 2.6, .6); p.push(-.04, .3); E(.04, .06, .1, .2, .6, -3); p.push(-.06, .5); E(.06, .5, .13, .15, 3, -.3); E(.24, .36, .06, .06, 2.6, .8); p.push(.3, .42); E(.54, .46, .18, .19, -2.6, -.7); E(.54, .46, .18, .19, -.7, -5.5);
    [.1, .4, .7].forEach(function (y, i) { g.line(-.88, y - .02 + (i > 1 ? 0 : 0), .88, y - .02, { w: .025, a: .35 }); }); g.line(-.88, .88, .88, .88, { w: .025, a: .35 });
    for (i = 0; i < 3; i++) { d = Math.max(0, 1 - Math.abs(v * 3 - i - .5) * 1.6) * .07; g.box(-.58 + i * .58, -.58 + d, .48, .48, .1, { w: .045, fill: .1 + d * 3 }).line(-.76 + i * .58, -.24, -.4 + i * .58, -.24, { w: .045, a: .6 }).text('abc'[i], -.58 + i * .58, -.62 + d, .34); }
    q = g.trace(p, v, { hi: 1, w: .055, a: o }); g.line(q[0], q[1], q[0] + .05, q[1] - .1, q[0] + .2, q[1] - .32, { w: .07, a: o * Math.min(1, u * 20) });
  },
  'text-tools': function (g) {
    var k = g.ease(g.wave(5.2, .02) * 1.5 - .25), W = [.42, .26, .5], G = [.4, .12], x, i, c, w;
    g.text('a', -.54, -.44, .8).text('A', .54, -.44, .86, { hi: 1, a: .4 + .6 * k }); g.line(-.2, -.42, .16, -.42, { w: .055 }).line(.03, -.55, .16, -.42, .03, -.29, { w: .055 });
    for (c = 0; c < 2; c++) { x = -.85; for (i = 0; i < 3; i++) { w = W[(i + c) % 3]; g.box(x + w / 2, .3 + c * .42, w, .25, .07, { w: .05, fill: .3, hi: i === 1 }); x += w + g.mix(G[(i + c) % 2], .1, k); } }
  },
  'todo-list': function (g) {
    var u = g.loop(7.5), o = 1 - g.ease((u - .9) / .09), i, y, k, w = [1, .74, .9]; for (i = 0; i < 3; i++) { y = -.6 + i * .6; k = g.ease((u - .07 - i * .22) / .12); g.box(-.62, y, .44, .44, .1, { w: .055, fill: .06 + .12 * k * o }).line(-.18, y, -.18 + w[i], y, { w: .08, a: 1 - .6 * k * o }); g.trace([-.74, y - .02, -.64, y + .1, -.4, y - .2], k, { hi: 1, w: .08, a: o }); }
  },
  'tournament-fixtures': function (g) {
    var u = g.loop(6.5), o = 1 - g.ease((u - .88) / .1), i, x, win = g.ease((u - .52) / .1) * o, P = [-.22, .64, -.22, .42, -.44, .42, -.44, .12, -.44, -.08, 0, -.08, 0, -.26], v = g.ease(u / .5);
    for (i = 0; i < 4; i++) { x = -.66 + i * .44; g.box(x, .76, .3, .24, .06, { w: .045, fill: i === 1 ? .1 + .5 * o * Math.min(1, u * 12) : .1, hi: i === 1 && u < .95 && u > .02 }); }
    for (i = -1; i < 2; i += 2) g.line(i * .66, .64, i * .66, .42, i * .22, .42, i * .22, .64, { w: .045 }).line(i * .44, .42, i * .44, .32, { w: .045 }).box(i * .44, .2, .34, .24, .06, { w: .045, fill: .1 }).line(i * .44, .08, i * .44, -.08, 0, -.08, { w: .045 }); g.line(0, -.08, 0, -.22, { w: .045 });
    g.trace(P, v, { hi: 1, w: .06, a: o }); if (o > .9) g.spark(P, v, .05);
    g.at(0, -.58, 0, 1 + .06 * win, function () { g.x.beginPath(); g.x.moveTo(-.24, -.28); g.x.lineTo(.24, -.28); g.x.bezierCurveTo(.24, .02, .12, .12, 0, .13); g.x.bezierCurveTo(-.12, .12, -.24, .02, -.24, -.28); g.done({ w: .05, fill: .1 + .7 * win, hi: win > .5 }); g.line(0, .13, 0, .24, { w: .05 }).line(-.15, .27, .15, .27, { w: .06 }).arc(-.25, -.14, .11, 1.5, 4.5, { w: .045 }).arc(.25, -.14, .11, -1.4, 1.6, { w: .045 }); });
  },
  'vaccine-dates': function (g) {
    var u = g.loop(6.4), k = g.ease(u / .3) * (1 - g.ease((u - .86) / .13)), y = g.mix(-.62, -.26, k), i, q;
    g.x.beginPath(); g.x.moveTo(-.3, -.88); g.x.bezierCurveTo(-.12, -.74, .06, -.7, .26, -.7); g.x.bezierCurveTo(.3, -.1, .1, .28, -.3, .46); g.x.bezierCurveTo(-.7, .28, -.9, -.1, -.86, -.7); g.x.bezierCurveTo(-.66, -.7, -.48, -.74, -.3, -.88); g.done({ w: .05, fill: .06 + .12 * k });
    g.ring(-.3, -.24, .27, { w: .045, fill: .1 }).arc(-.58, -.22, .06, 1.6, 4.7, { w: .04 }).arc(-.02, -.22, .06, -1.6, 1.6, { w: .04 }).disc(-.4, -.24, .032, { hi: 1 }).disc(-.2, -.24, .032, { hi: 1 }).arc(-.3, -.18, .11, .4, 2.74, { hi: 1, w: .035 }).arc(-.27, -.48, .06, 1.7, 6, { w: .035 });
    g.box(.62, -.14, .3, .72, .05, { w: .05 }).line(.42, -.5, .82, -.5, { w: .05 }).line(.62, y, .62, y - .22, { w: .05 }).line(.5, y - .22, .74, y - .22, { w: .055 }).box(.62, (y + .2) / 2, .2, .2 - y, .03, { w: 0, fill: .9, hi: 1 }).line(.62, .22, .62, .52, { w: .035 });
    q = g.ease((u - .22) / .2); g.disc(.62, .6 + .22 * q, .05, { hi: 1, a: u > .22 ? 1 - q : 0 });
    for (i = 0; i < 4; i++) { q = -.75 + i * .3; g.box(q, .74, .22, .22, .05, { w: .04, fill: .08 }); if (i < 3) g.trace([q - .06, .74, q - .01, .8, q + .08, .67], i < 2 ? 1 : g.ease((u - .28) / .1) * (1 - g.ease((u - .88) / .1)), { hi: 1, w: .045 }); }
  },
  'vehicle-log': function (g) {
    var i, x, a = -.35 - 2.4 * g.wave(7, .12), r = g.t * 4; [-.46, .54].forEach(function (x) { g.ring(x, .5, .2, { w: .06 }); for (i = 0; i < 3; i++) g.line(x, .5, x + .13 * Math.cos(r + i * 2.0944), .5 + .13 * Math.sin(r + i * 2.0944), { w: .03 }); });
    g.x.beginPath(); g.x.moveTo(-.2, .5); g.x.lineTo(.18, .5); g.x.lineTo(.36, -.2); g.x.lineTo(.3, -.36); g.x.moveTo(.36, -.2); g.x.lineTo(.54, .24); g.done({ w: .06 });
    g.x.beginPath(); g.x.moveTo(-.76, .4); g.x.bezierCurveTo(-.8, .1, -.6, .06, -.2, .06); g.x.lineTo(-.06, .5); g.x.lineTo(-.22, .5); g.x.arc(-.46, .5, .25, 0, -2.75, true); g.x.closePath(); g.done({ w: .05, fill: .12 }); g.line(-.74, -.02, -.16, -.02, { w: .1 }).line(.18, -.38, .4, -.38, { w: .06 }).disc(.46, -.24, .06, { hi: 1 }).arc(.54, .5, .28, -2.4, -.6, { w: .045 });
    for (i = 0; i < 5; i++) { x = .9 - ((g.t * .5 + i * .36) % 1.8); g.line(Math.max(-.88, x - .1), .82, Math.min(.88, x + .1), .82, { hi: 1, w: .045, a: Math.min(1, (.9 - Math.abs(x)) * 6) }); }
    g.arc(-.42, -.4, .4, 3.1416, 6.2832, { w: .05 }); for (i = 0; i < 5; i++) { x = 3.1416 + i * .7854; g.line(-.42 + .3 * Math.cos(x), -.4 + .3 * Math.sin(x), -.42 + .37 * Math.cos(x), -.4 + .37 * Math.sin(x), { w: .035 }); }
    g.line(-.42, -.4, -.42 + .27 * Math.cos(a), -.4 + .27 * Math.sin(a), { hi: 1, w: .055 }).disc(-.42, -.4, .06, { hi: 1 });
  },
  'voice-to-text': function (g) {
    var u = g.loop(6), o = 1 - g.ease((u - .9) / .09), i, h, k; g.box(-.56, -.2, .4, .84, .2, { w: .055, fill: .12 }).line(-.68, -.3, -.56, -.3, { w: .035, a: .7 }).line(-.68, -.16, -.56, -.16, { w: .035, a: .7 }).arc(-.56, -.02, .34, .1, 3.04, { w: .05 }).line(-.56, .34, -.56, .62, { w: .055 }).line(-.78, .64, -.34, .64, { w: .06 });
    for (i = 0; i < 7; i++) { h = .08 + .24 * g.rnd(i + 2) * (.35 + .65 * g.wave(1.5 + g.rnd(i) * .8, g.rnd(i + 9))); g.line(-.06 + i * .15, -.5 - h, -.06 + i * .15, -.5 + h, { w: .065 }); }
    g.line(.39, -.1, .39, .1, { w: .045 }).line(.29, .01, .39, .11, .49, .01, { w: .045 });
    for (i = 0; i < 3; i++) { k = g.ease((u - .04 - i * .11) / .1) * o; g.text(['अ', 'A', 'க'][i], .04 + i * .34, .4 + .08 * (1 - k), .36, { hi: 1, a: k }); } k = g.ease((u - .36) / .2); if (k > 0) g.line(-.1, .76, -.1 + .96 * k, .76, { hi: 1, w: .055, a: o });
  },
  'wedding-planner': function (g) {
    var s = g.steps(5, 1.1), w = .035 * Math.sin(g.t * 1.6), i, x, k; g.x.beginPath(); g.x.moveTo(-.88, -.44); g.x.quadraticCurveTo(-.3, -.52, 0, -.88); g.x.quadraticCurveTo(.3, -.52, .88, -.44); g.x.closePath(); g.done({ w: .05, fill: .12 });
    g.line(-.76, -.42, -.76, .46, { w: .065 }).line(.76, -.42, .76, .46, { w: .065 }).line(-.86, .48, .86, .48, { w: .05 });
    for (i = 0; i < 3; i++) for (k = 0; k <= 6; k++) g.disc(-.7 + i * .4667 + k * .0778 + w * Math.sin(k / 6 * 3.1416), -.36 + .17 * Math.sin(k / 6 * 3.1416), .032, { hi: 1 });
    g.ring(-.2, -.02, .11, { w: .045, fill: .2 }).line(-.32, -.06, -.2, -.17, -.08, -.06, { w: .05 }).poly(-.33, .44, -.3, .2, -.1, .2, -.07, .44, { w: .045, fill: .15 }).ring(.2, -.01, .11, { w: .045, fill: .2 }).curve(function (v) { return [.2 + .2 * Math.cos(3.3 + 2.8 * v) * (1 + .1 * v), .06 + .24 * Math.sin(3.3 + 2.8 * v)]; }, { w: .035 }).poly(.02, .44, .14, .2, .26, .2, .38, .44, { w: .045, fill: .15 });
    for (i = 0; i < 5; i++) { x = -.7 + i * .35; k = i === s[0] ? g.ease(Math.min(s[1], 1 - s[1]) * 5) : 0; g.ring(x, .66 - .03 * k, .075, { w: .04, fill: .15 }).arc(x, .9 - .03 * k, .13, -2.9, -.24, { w: .04 }); if (k) g.disc(x, .66 - .03 * k, .075, { hi: 1, a: k }).arc(x, .9 - .03 * k, .13, -2.9, -.24, { w: .05, hi: 1, a: k }); }
  },
  'weekly-menu': function (g) {
    var s = g.steps(7, 1), i, j, a, x, y, k; g.ring(0, 0, .87, { w: .05, fill: .05 }).ring(0, 0, .79, { w: .025, a: .5 });
    for (i = 0; i < 7; i++) { a = i * .8976 - 1.5708; x = .57 * Math.cos(a); y = .57 * Math.sin(a); k = i === s[0] ? g.ease(Math.min(s[1], 1 - s[1]) * 5) : 0; g.ring(x, y, .185, { w: .045, fill: .08 }); if (i % 3 === 0) g.disc(x, y, .1, { a: .55 }); else if (i % 3 === 1) for (j = 0; j < 5; j++) g.disc(x + .08 * Math.cos(j * 1.2566), y + .08 * Math.sin(j * 1.2566), .035, { a: .75 }); else for (j = -1; j < 2; j++) g.line(x - .08, y + j * .065, x + .08, y + j * .065, { w: .035, a: .75 }); if (k) g.ring(x, y, .185 + .02 * k, { hi: 1, w: .055, fill: .4, a: k }); }
    g.ring(0, 0, .27, { w: .04, fill: .1 }).text(String(s[0] + 1), 0, 0, .36, { hi: 1, a: g.ease(Math.min(s[1], 1 - s[1]) * 7) });
  },
  'where-is-it': function (g) {
    var C = [[-.4, -.42], [.4, -.42], [.4, .34], [-.4, .34]], s = g.steps(4, 1.9), e = g.ease((s[1] - .62) / .38), A = C[s[0]], B = C[(s[0] + 1) % 4], x = g.mix(A[0], B[0], e), y = g.mix(A[1], B[1], e), I = [
      function (o) { g.ring(-.1, 0, .08, o).line(-.02, 0, .19, 0, .19, .08, o).line(.11, 0, .11, .07, o); }, function (o) { g.ring(-.1, .02, .08, o).ring(.1, .02, .08, o).arc(0, .02, .03, -3, -.1, o).line(-.18, 0, -.2, -.07, o).line(.18, 0, .2, -.07, o); },
      function (o) { g.arc(0, 0, .18, 3.1416, 6.2832, o).line(-.18, 0, .18, 0, o).line(0, 0, 0, .13, o).arc(.035, .13, .035, 0, 3.1416, o); }, function (o) { g.box(0, 0, .24, .3, .03, o).ring(0, -.03, .055, o).line(-.05, .09, .05, .09, o); }];
    g.box(0, -.04, 1.68, 1.64, .08, { w: .05 }).line(-.84, -.04, .84, -.04, { w: .05 }).line(0, -.86, 0, .78, { w: .05 }); C.forEach(function (c, i) { g.at(c[0], c[1], 0, 1, function () { I[i]({ w: .04 }); }); });
    g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.box(x, y, .66, .66, .33, { w: 0, fill: 1 }); g.x.restore(); g.x.save(); g.x.beginPath(); g.x.arc(x, y, .3, 0, 6.2832); g.x.clip(); C.forEach(function (c, i) { g.at(x + (c[0] - x) * 1.4, y + (c[1] - y) * 1.4, 0, 1.4, function () { I[i]({ w: .036, hi: 1 }); }); }); g.x.restore();
    g.ring(x, y, .32, { hi: 1, w: .055, fill: .06 }).line(x + .24, y + .24, x + .42, y + .42, { hi: 1, w: .1 });
  },
  'work-hours': function (g) {
    var u = g.loop(9), h = u * 12, a = h / 12 * 6.2832 + 3.1416, o = 1 - g.ease((u - .9) / .09), i, S = function (f, t, q) { if (t <= f) return; g.x.beginPath(); g.x.moveTo(0, .16); g.x.arc(0, .16, .42, f, t); g.x.closePath(); g.done(q, 1); };
    g.box(0, .16, 1.76, 1.36, .16, { w: .055, fill: .05 }).line(-.3, -.54, -.3, -.76, .3, -.76, .3, -.54, { w: .06 }).line(-.86, .16, -.6, .16, { w: .045 }).line(.6, .16, .86, .16, { w: .045 }); g.ring(0, .16, .54, { w: .05 });
    S(3.1416, Math.min(a, 7.33), { fill: .4, a: o }); S(7.33, Math.min(a, 8.9), { fill: .75, hi: 1, a: o }); for (i = 0; i < 12; i += 1) g.line(.46 * Math.cos(i * .5236), .16 + .46 * Math.sin(i * .5236), .5 * Math.cos(i * .5236), .16 + .5 * Math.sin(i * .5236), { w: i % 3 ? .025 : .045 });
    g.line(0, .16, .3 * Math.cos(a), .16 + .3 * Math.sin(a), { hi: 1, w: .07 }).line(0, .16, .42 * Math.cos(u * 25.1327 - 1.5708), .16 + .42 * Math.sin(u * 25.1327 - 1.5708), { hi: 1, w: .045 }).disc(0, .16, .05, { hi: 1 });
  },
  'yoga-timer': function (g) {
    var b = g.wave(4.5, .1), u = g.loop(9), i; for (i = 0; i < 3; i++) g.ring(0, 0, .62 + i * (.03 + .05 * b) + .02 * b, { w: .03, a: .55 - i * .13 }); g.ring(0, 0, .86, { w: .035, a: .4 }); g.arc(0, 0, .86, -1.5708, -1.5708 + 6.2832 * g.ease(u / .9), { hi: 1, w: .06, a: 1 - g.ease((u - .92) / .07) });
    g.ring(0, -.4, .13, { w: .05, fill: .15 }).disc(0, -.56, .045); g.x.beginPath(); g.x.moveTo(-.2, -.18); g.x.quadraticCurveTo(0, -.24, .2, -.18); g.x.lineTo(.12, .3); g.x.lineTo(-.12, .3); g.x.closePath(); g.done({ w: .05, fill: .1 });
    g.line(-.2, -.18, -.36, .1, -.46, .34, { w: .055 }).line(.2, -.18, .36, .1, .46, .34, { w: .055 }).curve(function (v) { return [-.14 - .42 * Math.sin(v * 3.1416) + .42 * v, .32 + .2 * v]; }, { w: .06 }).curve(function (v) { return [.14 + .42 * Math.sin(v * 3.1416) - .42 * v, .32 + .2 * v]; }, { w: .06 });
    g.disc(0, 0, .045 + .045 * b, { hi: 1 });
  }
});
/* Prayer Times & Ramadan Calendar: the sun travels over the horizon and under it; five marks on its way light up one after the other, and with each its line in the timetable below. */
EDU_ART.add({
  'prayer-times': function (g) {
    var PI = Math.PI, u = g.loop(9), i, a, p, on, d, y0 = -.02, R = .68, sun, last = 0;
    function pos(h) { a = h * PI; return [Math.sin(a) * R, y0 - Math.cos(a) * .68]; }
    var marks = [-.63, .03, .28, .5, .68], now = -.74 + 1.58 * u, fade = Math.min(1, u * 9, (1 - u) * 9);
    g.curve(function (v) { return pos(-.5 + v); }, { a: .55, w: .03 });
    g.curve(function (v) { return pos(-.76 + v * .26); }, { a: .28, w: .025 }).curve(function (v) { return pos(.5 + v * .34); }, { a: .28, w: .025 });
    g.line(-.9, y0, .9, y0, { w: .04 });
    for (i = 0; i < 5; i++) {
      p = pos(marks[i]); d = now - marks[i]; on = d > 0 ? fade : 0; if (d > 0) last = i;
      g.ring(p[0], p[1], .06, { w: .035, a: 1 - on * .9 }); g.disc(p[0], p[1], .06 * g.ease(d * 14 + .2), { a: on, hi: 1 });
      if (d > 0 && d < .16) g.ring(p[0], p[1], .07 + d * .9, { hi: 1, a: fade * (1 - d / .16), w: .03 });
    }
    sun = pos(now); g.disc(sun[0], sun[1], .105, { hi: 1, a: fade }); for (i = 0; i < 8; i++) { a = i / 8 * 2 * PI + g.t * .35; g.line(sun[0] + Math.cos(a) * .15, sun[1] + Math.sin(a) * .15, sun[0] + Math.cos(a) * .2, sun[1] + Math.sin(a) * .2, { hi: 1, a: fade * .9, w: .03 }); }
    for (i = 0; i < 5; i++) { on = i === last ? fade : 0; g.box(-.72 + i * .36, .83, .28, .1, .05, { a: .35 + .65 * on, w: .025, hi: on > .5, fill: .15 + .75 * on }); }
  }
});
/* a teddy bear looks over a calendar: the weeks fill up one by one until the ringed day */
EDU_ART.add({ 'due-date-calculator': function (g) {
  var u = g.loop(7.8) * 1.18, n = 14, at = Math.min(n, u * n), out = 1 - g.ease((u - 1.1) / .08), i, x, y, k, b = .025 * g.wave(3.9), X = function (q) { return -.56 + (q % 5) * .28; }, Y = function (q) { return .12 + Math.floor(q / 5) * .27; };
  g.arc(0, -.36 - b, .36, 2.72, 6.7, { w: .045, fill: .1 }).arc(-.3, -.68 - b, .15, 2.1, 5.9, { w: .045, fill: .1 }).arc(.3, -.68 - b, .15, 3.5, 7.3, { w: .045, fill: .1 });
  g.disc(-.14, -.44 - b, .036, { hi: 1 }).disc(.14, -.44 - b, .036, { hi: 1 }).oval(0, -.29 - b, .1, .07, { w: .035 }).disc(0, -.32 - b, .03, { hi: 1 });
  g.box(0, .35, 1.6, 1.02, .1, { w: .05, fill: .1 }).line(-.8, -.03, .8, -.03, { w: .04 }).arc(-.4, -.16, .1, 1.6, 4.7, { w: .045 }).arc(.4, -.16, .1, 4.7, 7.8, { w: .045 });
  for (i = 0; i <= n; i++) { x = X(i); y = Y(i); k = g.ease(at - i + .5) * out; g.disc(x, y, .04, { a: .4 }); if (i < n) g.disc(x, y, .062, { hi: 1, a: k }); }
  g.ring(X(n), Y(n), .115 + .02 * g.wave(1.3), { hi: 1, w: .045, fill: .25 + .6 * g.ease((at - n + .4) * 2.5) * out });
} });
/* Tithi & Panchang Calendar: the moon grows and shrinks in the middle while a mark goes round the thirty tithis; full moon, new moon and the two elevenths are the big ones, and the arc behind the mark is what has passed. */
EDU_ART.add({
  'tithi-panchang': function (g) {
    var PI = Math.PI, u = g.loop(9), at = (u + .06) % 1, i, a, k, p = [], b, side, rx, y, R = .76, r = .43, big, d;
    function pos(v, q) { a = -PI / 2 + v * 2 * PI; return [Math.cos(a) * q, Math.sin(a) * q]; }
    for (i = 0; i < 30; i++) {
      big = i === 0 || i === 15 || i === 11 || i === 26; k = pos(i / 30, R); d = (at * 30 - i + 30) % 30;
      if (big) { g.ring(k[0], k[1], .07, { w: .035 }); if (d < 2.4) g.ring(k[0], k[1], .08 + d * .035, { hi: 1, a: 1 - d / 2.4, w: .03 }); } else g.disc(k[0], k[1], .024, { a: .55 });
    }
    b = at < .5 ? at * 2 : 2 - at * 2; side = at < .5 ? 1 : -1; rx = Math.cos(b * PI);
    for (i = 0; i <= 24; i++) { y = -1 + i / 12; p.push(side * Math.sqrt(Math.max(0, 1 - y * y)) * r, y * r); }
    for (i = 24; i >= 0; i--) { y = -1 + i / 12; p.push(side * rx * Math.sqrt(Math.max(0, 1 - y * y)) * r, y * r); }
    if (b > .03) g.poly(p, { hi: 1, fill: .8, w: .02 }); g.ring(0, 0, r + .03, { w: .035, a: .8 });
    k = pos(at, R); g.disc(k[0], k[1], .075, { hi: 1 }); k = [pos(at, .56), pos(at, .64)]; g.line(k[0][0], k[0][1], k[1][0], k[1][1], { hi: 1, w: .04 });
  }
});
EDU_ART.add({
  'number-to-words': function (g) {
    /* one number, two ways to write it: 44 runs down on the left into words that a pen writes on a slip, on the right into the letters X L I V */
    var s = g.loop(8) * 8, out = 1 - g.ease((s - 7.3) / .6), pen = g.ease((s - 1.3) / 1), pen2 = g.ease((s - 2.3) / .9), i, k, n, x, y;
    g.box(0, -.58, .86, .56, .13, { w: .055, fill: .1 }).text('44', 0, -.565, .46, { hi: 1 });
    var L = [-.2, -.28, -.2, -.12, -.5, -.12, -.5, .04], R = [.2, -.28, .2, -.12, .5, -.12, .5, .04]; g.line(L, { a: .4, w: .035 }).line(R, { a: .4, w: .035 });
    if (s > .4 && s < 2) { g.spark(L, g.ease((s - .4) / 1), .05); g.spark(R, g.ease((s - .4) / 1), .05); }
    g.box(-.47, .45, .82, .76, .08, { w: .045, fill: .08 }).line(-.76, .4, -.18, .4, { a: .3, w: .03 }).line(-.76, .66, -.18, .66, { a: .3, w: .03 });
    /* handwriting: a row of loops that grows from left to right */
    var write = function (y0, len, u) { var p = []; if (u <= 0 || out <= 0) return; n = 26; for (i = 0; i <= n * u; i++) { k = i / n; p.push(-.74 + len * k, y0 - .055 - .055 * Math.sin(k * 25)); } if (p.length > 3) { g.line(p, { hi: 1, w: .042, a: out }); x = p[p.length - 2]; y = p[p.length - 1]; if (u < 1) g.disc(x, y, .045, { hi: 1 }); } };
    write(.36, .54, pen); write(.62, .36, pen2);
    'XLIV'.split('').forEach(function (c, j) { var u = g.ease((s - 1.3 - j * .45) / .5) * out, beat = s > 3.6 && s < 7.2 ? .8 + .2 * Math.cos((s - 3.6) * 3.49 - j * .8) : 1; x = [.24, .74, .24, .74][j]; y = [.27, .27, .68, .68][j]; g.text(c, x, y, .4, { a: .22 }); if (u > 0) g.text(c, x, y, .4, { hi: 1, a: u * beat }); });
  }
});
/* cropping and marking: a crooked photo is turned straight, the four bright corners of the frame close in on the part one wants and the rest goes dark, then an arrow is drawn into it */
EDU_ART.add({ 'photo-editor': function (g) {
  var u = g.loop(7, .5), back = g.ease((u - .92) / .08), str = g.ease((u - .06) / .16) * (1 - back), k = g.ease((u - .28) / .22) * (1 - back), draw = g.ease((u - .58) / .14) * (1 - back);
  var x0 = g.mix(-.84, -.5, k), x1 = g.mix(.84, .62, k), y0 = g.mix(-.66, -.6, k), y1 = g.mix(.66, .56, k), L = .26, quiet = g.mix(.6, .22, k);
  var photo = function (a, f) {
    g.at(0, 0, (1 - str) * .12, 1, function () {
      g.box(0, 0, 1.6, 1.22, .06, { w: .045, a: a, fill: f });
      g.clip(0, 0, 1.56, 1.18, function () { g.line(-.86, .3, -.42, -.12, -.14, .2, .16, -.2, .5, .22, .86, -.02, { w: .045, a: a }).line(-.86, .42, .86, .42, { w: .04, a: a }).ring(.38, -.34, .12, { w: .04, a: a, fill: f * 3 }); });
    });
  };
  photo(quiet, .04);
  g.clip((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, function () { photo(.95, .1); });
  if (k > .02) g.line(g.mix(x0, x1, .333), y0, g.mix(x0, x1, .333), y1, { w: .02, a: .4 * k }).line(g.mix(x0, x1, .667), y0, g.mix(x0, x1, .667), y1, { w: .02, a: .4 * k }).line(x0, g.mix(y0, y1, .333), x1, g.mix(y0, y1, .333), { w: .02, a: .4 * k }).line(x0, g.mix(y0, y1, .667), x1, g.mix(y0, y1, .667), { w: .02, a: .4 * k });
  [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]].forEach(function (c) { g.line(c[0], c[1] + c[3] * L, c[0], c[1], c[0] + c[2] * L, c[1], { hi: 1, w: .09 }); });
  if (draw > .03) { var ax = g.mix(-.32, .2, draw), ay = g.mix(.38, -.14, draw); g.line(-.32, .38, ax, ay, { hi: 1, w: .075 }).line(ax - .2, ay + .01, ax, ay, ax - .01, ay + .2, { hi: 1, w: .075 }); }
} });
EDU_ART.add({
  'online-notepad': function (g) {
    /* a pad with a wire at the top: a line is typed, and a moment later it lies by itself in the box below */
    var s = g.loop(7.2) * 7.2, out = 1 - g.ease((s - 6.4) / .7), W = [[1.02, .8], [.7, .95], [.88, .6]], L = -.52, i, X = L, Y = -.34;
    g.box(0, -.18, 1.5, 1.24, .1, { w: .05, fill: .06 }).line(-.75, -.56, .75, -.56, { w: .03, a: .5 });
    for (i = 0; i < 5; i++) g.line(-.5 + i * .25, -.9, -.5 + i * .25, -.68, { w: .055 });
    g.line(-.86, .56, -.86, .88, .86, .88, .86, .56, { w: .05 });
    W.forEach(function (w, k) {
      var c = .2 + k * 1.75, u = Math.max(0, Math.min(1, (s - c) / .95)), f = g.ease((s - c - 1.05) / .6), y = -.34 + k * .3, now = s < c + 1.7;
      if (u > 0) { g.line(L, y, L + w[0] * u, y, { w: .07, hi: now, a: (now ? 1 : .8) * out }); X = L + w[0] * u; Y = y; }
      if (f > 0) g.box(-.52 + k * .52, g.mix(y + .1, .72, f), .4, .13, .04, { w: .035, fill: .3, hi: f < 1 || now, a: out * Math.min(1, f * 3) });
    });
    /* the cursor */
    g.line(X + .08, Y - .11, X + .08, Y + .11, { hi: 1, w: .05, a: out * (.35 + .65 * g.wave(1.2)) });
  }
});
EDU_ART.add({
  'swp-retirement-income': function (g) {
    /* a jar of savings: one coin after the other leaves it through the tap at the bottom, the level goes down, and each coin lights one more year of the row below; then the jar is full again */
    var N = 6, s = g.loop(9) * 9, u = Math.max(0, Math.min(N, (s - .5) / 1.15)), i = Math.min(N - 1, Math.floor(u)), f = u >= N ? 1 : u - i, back = g.ease((s - 8) / .9), gone = (i + g.ease(f / .5)) * (1 - back), level = g.mix(-.5, .2, gone / N), k;
    /* the jar with its lid, and what is in it */
    g.path([-.62, -.68, -.62, -.6, -.74, -.46, -.74, .16, -.62, .3, .3, .3, .42, .16, .42, -.46, .3, -.6, .3, -.68], true).done({ w: .05, fill: .07 }); g.line(-.7, -.76, .38, -.76, { w: .075 });
    g.clip(-.16, .24 - (.24 - level) / 2, 1.08, Math.max(0, .24 - level), function (q) { q.path([-.7, -1, .38, -1, .38, .14, .28, .26, -.6, .26, -.7, .14], true).done({ a: .34, fill: 1, w: .001 }); });
    if (level < .19) g.line(-.68, level, .36, level, { hi: 1, w: .035, a: .9 });
    /* the tap */
    g.line(.42, .06, .66, .06, .66, .2, { w: .06 }).line(.54, -.06, .54, .04, { w: .045 }).line(.46, -.07, .62, -.07, { w: .045 });
    /* the years */
    for (k = 0; k < N; k++) { var x = -.76 + k * .304, on = (k < i || (k === i && f > .92) || u >= N ? 1 : 0) * (1 - back); g.ring(x, .74, .1, { w: .04, a: .5 }); if (on > 0) g.disc(x, .74, .075, { hi: 1, a: on }); }
    /* the coin on its way */
    if (u > 0 && u < N && f < .92) { var v = f / .92, to = -.76 + i * .304, y = v < .3 ? g.mix(.26, .5, g.ease(v / .3)) : .5 + .24 * g.ease((v - .3) / .7), cx = v < .3 ? .66 : g.mix(.66, to, g.ease((v - .3) / .7)); g.disc(cx, y, .075, { hi: 1 }); g.ring(cx, y, .1, { hi: 1, w: .025, a: .8 }); }
  }
});
