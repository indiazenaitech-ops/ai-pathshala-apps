/* The drawings of the tools in "teacher-tools". What g can do: shared/art.js. */
(function () {
  'use strict';
  function tick(g, x, y, s, u, o) { g.trace([x - s, y, x - s * .25, y + s * .7, x + s, y - s * .75], u, o); }
  function person(g, x, y, s, o) { g.ring(x, y - s * .45, s * .42, o).arc(x, y + s * .95, s * .8, 3.35, 6.07, o); }
  /* a pen with its tip at x,y; turn 0 = standing straight up */
  function pen(g, x, y, turn, s) { g.at(x, y, turn, s, function () { g.poly(0, 0, -.13, -.28, .13, -.28, { w: .035, fill: .35, hi: 1 }).box(0, -.62, .26, .68, .03, { w: .045, fill: .14 }).line(-.13, -.8, .13, -.8, { w: .035 }); }); }
  function fade(u, a) { return Math.max(0, Math.min(1, u / a, (1 - u) / a)); }

  EDU_ART.add({
    'attendance-register': function (g) {
      var s = g.steps(6, 1), r, c, y, on, out = s[0] === 5 ? 1 - g.ease(s[1]) : 1;
      g.box(0, 0, 1.76, 1.76, .1, { w: .04, fill: .05 }).line(-.36, -.88, -.36, .88, { a: .5 }).box(.62, 0, .42, 1.68, .08, { a: .5, fill: .16, w: .02 });
      for (r = 0; r < 4; r++) {
        y = -.63 + r * .42; person(g, -.62, y, .16, { w: .035, hi: r === s[0] });
        for (c = 0; c < 2; c++) if ((r * 3 + c * 5) % 7 === 5) g.disc(-.14 + c * .38, y, .03, { a: .5 }); else tick(g, -.14 + c * .38, y, .1, 1, { a: .5, w: .035 });
        on = r < s[0] ? 1 : r === s[0] ? g.ease(s[1] * 1.8) : 0; if (!on) continue;
        if (r === 1) g.trace([.52, y - .1, .72, y + .1], on * 2, { a: out, w: .055 }), g.trace([.72, y - .1, .52, y + .1], on * 2 - 1, { a: out, w: .055 }); else tick(g, .62, y, .14, on, { hi: 1, a: out, w: .055 });
      }
    },
    'bonafide-certificate-maker': function (g) {
      var u = g.loop(5), d = g.ease(u / .22) * (1 - g.ease((u - .28) / .2)), k = u > .24 ? 1 - g.ease((u - .9) / .1) : 0, x = .38, y = .26, i;
      g.box(0, .35, 1.76, 1.08, .06, { w: .045, fill: .05 });
      g.line(-.74, .4, -.74, .08, -.1, .08, -.1, .4, -.74, .4, { w: .035, fill: .08 }).poly(-.6, .08, -.42, -.09, -.24, .08, { w: .035, fill: .2 }).line(-.42, .4, -.42, .28, { w: .09 }); for (i = 0; i < 4; i++) g.line(-.65 + [0, .1, .36, .46][i], .19, -.65 + [0, .1, .36, .46][i], .26, { w: .035 });
      g.line(-.72, .58, .72, .58, { a: .45 }).line(-.72, .73, .3, .73, { a: .45 });
      g.ring(x, y, .27, { hi: 1, a: k, w: .045 }).ring(x, y, .19, { hi: 1, a: k * .7, w: .02 }); if (k) tick(g, x, y, .1, 1, { hi: 1, a: k, w: .05 });
      g.at(g.mix(.2, x, d), g.mix(-.36, y + .1, d), g.mix(-.35, 0, d), 1.1, function () { g.box(0, -.06, .56, .12, .03, { w: .04, fill: .5 }).poly(-.2, -.12, -.07, -.2, -.07, -.27, .07, -.27, .07, -.2, .2, -.12, { w: .035, fill: .2 }).ring(0, -.35, .09, { w: .04, fill: .3 }); });
    },
    'certificate-maker': function (g) {
      var u = g.loop(6), a = 1 - g.ease((u - .9) / .1), i, n = [], v, X = .4, Y = .36, s = [];
      g.line(-.02, .5, -.86, .5, -.86, -.78, .86, -.78, .86, .5, .8, .5, { w: .045 }).line(-.02, .4, -.76, .4, -.76, -.68, .76, -.68, .76, .1, { w: .018, a: .6 });
      g.line(-.32, -.48, .32, -.48, { w: .06 }).line(-.55, .08, .02, .08, { a: .5 }).line(-.55, .24, -.02, .24, { a: .5 });
      for (i = 0; i <= 40; i++) { v = i / 40; n.push(-.5 + v * .95, -.17 - Math.sin(v * 26) * .1 * (1 - v * .6)); } g.trace(n, g.ease(u / .5), { hi: 1, a: a, w: .04 });
      g.line(X - .16, Y + .24, X - .26, .9, X - .1, .78, X, .88, { w: .035 }).line(X + .16, Y + .24, X + .26, .9, X + .1, .78, X, .88, { w: .035 });
      g.curve(function (k) { var w = k * 6.2832, r = .3 + .025 * Math.cos(w * 12); return [X + Math.cos(w + g.t * .5236) * r, Y + Math.sin(w + g.t * .5236) * r]; }, { w: .035, fill: .15 }, 90);
      for (i = 0; i < 10; i++) { v = i * .6283 - 1.5708; s.push(X + Math.cos(v) * (i % 2 ? .08 : .19), Y + Math.sin(v) * (i % 2 ? .08 : .19)); } g.poly(s, { hi: 1, w: .03, fill: .25 + .5 * g.wave(3) });
    },
    'noise-meter': function (g) {
      var v = .22 + .4 * g.wave(6) + .18 * g.wave(1.5) + .08 * g.wave(1), i, a, cy = .12, h;
      g.arc(0, cy, .8, 3.1416, 5.1, { w: .07 }).arc(0, cy, .8, 5.25, 6.2832, { w: .13, a: .75 });
      for (i = 0; i <= 8; i++) { a = 3.1416 + i * .3927; g.line(Math.cos(a) * .62, cy + Math.sin(a) * .62, Math.cos(a) * .54, cy + Math.sin(a) * .54, { a: .5 }); }
      a = 3.1416 * (1 + v); g.line(Math.cos(a) * .1, cy + Math.sin(a) * .1, Math.cos(a) * .66, cy + Math.sin(a) * .66, { hi: 1, w: .055 }).ring(0, cy, .1, { hi: 1, fill: .5 });
      for (i = -5; i <= 5; i++) { h = .03 + .23 * v * (.35 + .65 * g.wave(1.5, g.rnd(i + 9))) * (1 - Math.abs(i) * .1); g.line(i * .155, .6 - h, i * .155, .6 + h, { w: .065, hi: Math.abs(i) < 2 }); }
    },
    'class-timer': function (g) {
      var t = g.loop(9) * 9, left = t < 8 ? 1 - t / 8 : g.ease(t - 8), n = t < 8 ? 8 - Math.floor(t) : 8, a = -1.5708 + 6.2832 * left, i, w, y = .12;
      g.ring(0, y, .76, { w: .05 }).box(0, -.82, .34, .12, .04, { w: .04, fill: .4 }).line(0, -.76, 0, -.66, { w: .08 }).line(.6, -.52, .7, -.62, { w: .09 });
      for (i = 0; i < 8; i++) { w = i * .7854; g.line(Math.cos(w) * .66, y + Math.sin(w) * .66, Math.cos(w) * .6, y + Math.sin(w) * .6, { a: .5 }); }
      g.x.beginPath(); g.x.moveTo(0, y); g.x.arc(0, y, .56, -1.5708, a); g.x.closePath(); g.done({ w: .01, fill: .22, a: .8 });
      g.arc(0, y, .56, -1.5708, a, { hi: 1, w: .06 }).disc(Math.cos(a) * .56, y + Math.sin(a) * .56, .06, { hi: 1 }).text(n, 0, y, .72, { hi: 1 });
    },
    'whiteboard': function (g) {
      var u = g.loop(7), a = 1 - g.ease((u - .88) / .12), i, q, p = [-.4, .28, .3, .28, .3, -.28, -.4, -.28, -.05, -.62, .3, -.28, -.4, .28, -.4, -.28, .3, .28];
      g.box(0, -.16, 1.76, 1.32, .07, { w: .05, fill: .05 }).line(-.5, .52, -.66, .9, { w: .045 }).line(.5, .52, .66, .9, { w: .045 }).line(-.58, .7, .58, .7, { w: .03, a: .5 });
      for (i = 0; i < 4; i++) g.disc(-.7, -.56 + i * .24, i === 1 ? .075 : .05, { hi: i === 1, a: i === 1 ? 1 : .6 });
      q = g.trace(p, g.ease(u / .72), { hi: 1, a: a, w: .05 }); pen(g, g.mix(p[0], q[0], a), g.mix(p[1], q[1], a), 2.5, .72);
    },
    'fee-receipt-maker': function (g) {
      var u = g.loop(6), o = g.ease(u / .34), end = g.ease((u - .88) / .12), y = g.mix(-1.5, 0, o) + end * .12, a = 1 - end, i, p;
      g.box(0, -.72, 1.6, .3, .1, { w: .05, fill: .14 }).line(-.62, -.68, .62, -.68, { w: .06, hi: 1 }).disc(.62, -.8, .025, { hi: 1 });
      g.clip(0, .16, 2, 1.64, function () {
        p = [-.52, y - .72, -.52, y + .82]; for (i = 1; i < 8; i++) p.push(-.52 + i * .13, y + (i % 2 ? .9 : .8)); p.push(.52, y + .82, .52, y - .72); g.line(p, { w: .04, fill: .07, a: a });
        g.ring(0, y - .2, .27, { hi: 1, w: .045, a: a, fill: .12 }).text('₹', 0, y - .2, .36, { hi: 1, a: a });
        g.line(-.34, y + .24, .02, y + .24, { a: a * .55 }).line(.2, y + .24, .34, y + .24, { a: a * .55 }).line(-.34, y + .39, -.06, y + .39, { a: a * .55 }).line(.2, y + .39, .34, y + .39, { a: a * .55 }).line(-.34, y + .6, .34, y + .6, { a: a, w: .07 });
      });
    },
    'handwriting-practice-sheets': function (g) {
      var u = g.loop(6), a = 1 - g.ease((u - .88) / .12), i, w, A = [], B = [0, -.72, 0, .38], q, k = u / .8;
      [-.72, -.22, .38, .82].forEach(function (y, i) { g.line(-.9, y, .9, y, { a: i % 3 ? .75 : .4, w: i % 3 ? .025 : .018 }); });
      for (i = 0; i <= 30; i++) { w = -.5 - i / 30 * 5.8; A.push(-.52 + Math.cos(w) * .3, .08 + Math.sin(w) * .3); } A.push(-.22, -.2, -.22, .38);
      for (i = 0; i <= 30; i++) { w = 3.1416 + i / 30 * 6.2832; B.push(.3 + Math.cos(w) * .3, .08 + Math.sin(w) * .3); }
      g.trace(A, 1, { dash: [.001, .085], w: .045, a: .7 }); g.trace(B, 1, { dash: [.001, .085], w: .045, a: .7 });
      q = g.trace(A, k / .45, { hi: 1, w: .075, a: a }); if (k > .5) q = g.trace(B, (k - .5) / .5, { hi: 1, w: .075, a: a }); else if (k > .45) w = g.ease((k - .45) / .05), q = [g.mix(q[0], 0, w), g.mix(q[1], -.72, w)];
      w = 1 - a; pen(g, g.mix(q[0], A[0], w), g.mix(q[1], A[1], w), 2.6, .58);
    },
    'id-card-maker': function (g) {
      var y = g.loop(4), i, b = [3, 1, 2, 1, 3, 2, 1, 2, 3];
      g.at(0, -.9, .07 * Math.sin(g.t * 1.5708), 1, function () {
        g.line(-.34, .02, 0, .36, .34, .02, { w: .06 }).box(0, .42, .16, .12, .03, { hi: 1, w: .035 }).box(0, 1.12, 1.16, 1.28, .12, { w: .05, fill: .08 }).line(-.12, .6, .12, .6, { w: .05 });
        g.box(-.24, 1.0, .46, .56, .05, { w: .03 }); person(g, -.24, 1.02, .2, { hi: 1, w: .045 });
        g.line(.14, .82, .42, .82, { w: .055, hi: 1 }).line(.14, .99, .42, .99, { a: .6 }).line(.14, 1.14, .34, 1.14, { a: .6 });
        for (i = 0; i < 9; i++) g.line(-.4 + i * .1, 1.44, -.4 + i * .1, 1.62, { w: .017 * b[i] });
        g.line(-.5, g.mix(.72, 1.66, g.wave(4)), .5, g.mix(.72, 1.66, g.wave(4)), { hi: 1, w: .02, a: .75 });
      });
    },
    'quiz-join': function (g) {
      var s = g.steps(8, .5), i, n = s[0], k = n > 4 ? 1 : n === 4 ? g.ease(s[1] * 1.6) : 0, a = n === 7 ? 1 - g.ease(s[1]) : 1, c = '4729', on, X, Y, o;
      g.box(-.3, 0, 1.14, 1.78, .16, { w: .05, fill: .06 }).line(-.42, -.76, -.18, -.76, { w: .04 });
      for (i = 0; i < 4; i++) { on = i < n ? 1 : i === n ? g.ease(s[1] * 2) : 0; g.box(-.675 + i * .25, -.4, .2, .34, .04, { w: .025, hi: i === n }).text(c[i], -.675 + i * .25, -.4, .3 * on || .01, { hi: 1, a: on * a }); }
      k *= a; for (i = 0; i < 4; i++) for (on = 0; on < 2; on++) { X = -.53 + i % 2 * .46; Y = .14 + (i >> 1) * .44; o = { w: .035, hi: on, a: on ? k : .7, fill: .2 + on * .3 };
        if (!i) g.poly(X, Y - .13, X + .14, Y + .11, X - .14, Y + .11, o); else if (i === 1) g.poly(X, Y - .15, X + .15, Y, X, Y + .15, X - .15, Y, o); else if (i === 2) g.ring(X, Y, .13, o); else g.box(X, Y, .25, .25, .03, o); }
      g.ring(.62, -.4, .27, { w: .045, fill: .05 + .25 * k }).ring(.62, -.4, .27, { hi: 1, a: k, w: .05 }).text('?', .62, -.4, .4).text('?', .62, -.4, .4, { hi: 1, a: k });
    },
    'lesson-plan-maker': function (g) {
      var u = g.loop(7), v = Math.min(3, u * 5.4), n = Math.floor(v), f = Math.min(1, (v - n) * 1.5), a = 1 - g.ease((u - .9) / .1), i, h, on, x, y, X = [-.66, -.22, .22, .66];
      function top(i) { return .52 - i * .24; }
      for (i = 0; i < 4; i++) { h = .88 - top(i); on = (i <= n ? 1 : i === n + 1 ? g.ease(f * 4 - 3) : 0) * a; g.box(X[i], .88 - h / 2, .38, h, .04, { w: .04, fill: .08 }).box(X[i], .88 - h / 2, .38, h, .04, { hi: 1, w: .045, fill: .2, a: on }).text(i + 1, X[i], top(i) + .19, .26).text(i + 1, X[i], top(i) + .19, .26, { hi: 1, a: on }); }
      g.poly(-.8, -.62, -.6, -.7, -.42, -.6, -.24, -.7, -.04, -.62, -.04, -.2, -.24, -.28, -.42, -.18, -.6, -.28, -.8, -.2, { w: .045, fill: .12 }).line(-.42, -.6, -.42, -.18).line(-.69, -.5, -.54, -.5, { a: .6 }).line(-.69, -.39, -.54, -.39, { a: .6 }).line(-.3, -.5, -.15, -.5, { a: .6 }).line(-.3, -.39, -.15, -.39, { a: .6 });
      if (n < 3) { x = g.mix(X[n], X[n + 1], f); y = g.mix(top(n), top(n + 1), f) - Math.sin(f * 3.1416) * .16; } else { x = X[3]; y = top(3); } g.disc(x, y - .1, .07, { hi: 1, a: a * Math.min(1, u * 20) });
      h = g.ease((u - .56) * 10) * a; g.arc(.66, -.64, .2, 2.2, 7.22, { hi: 1, w: .045, fill: .08 + .6 * h }).line(.56, -.4, .76, -.4, { w: .045 });
    },
    'live-quiz': function (g) {
      var i, x, h, u;
      g.box(0, -.4, 1.76, 1, .08, { w: .05, fill: .06 }).text('?', -.52, -.42, .72, { hi: 1 });
      for (i = 0; i < 4; i++) { h = .14 + .5 * [.35, .7, 1, .5][i] * (.65 + .35 * g.wave(4, i * .27)); x = -.08 + i * .24; g.box(x, -.04 - h / 2, .14, h, .03, { w: .03, fill: i === 2 ? .7 : .25, hi: i === 2 }); }
      for (i = -1; i < 2; i++) { x = i * .6; u = g.loop(2, i * .33 + .33); g.box(x, .64, .32, .48, .06, { w: .045, fill: .1 }).disc(x, .64, .07, { hi: 1, a: .4 + .6 * fade(u, .3) }); g.disc(x, g.mix(.36, .16, u), .045, { hi: 1, a: fade(u, .2) }); }
    },
    'marks-report-card': function (g) {
      var u = g.loop(7), k = g.ease(u / .45) * (1 - g.ease((u - .88) / .12)), i, w = [.95, .7, .85], s = k < .4 ? 'B' : k < .8 ? 'A' : 'A+';
      g.box(0, 0, 1.5, 1.8, .1, { w: .045, fill: .05 }).ring(0, -.36, .4, { w: .03, a: .4 }).arc(0, -.36, .4, -1.5708, -1.5708 + 6.2 * k, { hi: 1, w: .075 }).text(s, 0, -.36, .44, { hi: 1 });
      for (i = 0; i < 3; i++) { g.disc(-.56, .26 + i * .23, .045).line(-.4, .26 + i * .23, .56, .26 + i * .23, { a: .25, w: .09 }).line(-.4, .26 + i * .23, -.4 + .96 * w[i] * Math.max(.05, g.ease(k * 1.4 - i * .2)), .26 + i * .23, { w: .09 }); }
    },
    'name-picker': function (g) {
      var u = g.loop(6), r = 6.2832 * 2 * (1 - Math.pow(1 - g.ease(u / .8), 1.6)), won = g.ease((u - .74) / .06) * (1 - g.ease((u - .94) / .06)), i, a, N = 'RASMKPNV', x = g.x, y = .1;
      g.at(0, y, r - 1.5708, 1, function () {
        for (i = 0; i < 8; i++) { a = i * .7854; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, .74, a - .3927, a + .3927); x.closePath(); g.done({ w: .03, fill: i % 2 ? .05 : .28 });
          if (!i) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, .74, a - .3927, a + .3927); x.closePath(); g.done({ hi: 1, a: won, w: .05, fill: .4 }); }
          (function (a, c, b) { g.at(Math.cos(a) * .52, Math.sin(a) * .52, a + 1.5708, 1, function () { g.text(c, 0, 0, .24, { hi: b }); }); })(a, N[i], !i); }
      });
      g.ring(0, y, .78, { w: .05 }).ring(0, y, .1, { w: .05, hi: 1 }).poly(-.13, -.9, .13, -.9, 0, -.62, { hi: 1, fill: .8, w: .04 });
    },
    'qr-code-maker': function (g) {
      var n = 13, c = .132, i, x, y, X, Y, s = g.mix(-1, 1, g.wave(5)), k;
      for (i = 0; i < n * n; i++) { x = i % n; y = Math.floor(i / n); if ((x < 6 && y < 6) || (x > 6 && y < 6) || (x < 6 && y > 6) || g.rnd(i + 5) < .5) continue; X = (x - 6) * c; Y = (y - 6) * c; k = Math.max(0, 1 - Math.abs(Y - s * .86) * 3.2); g.box(X, Y, c * .84, c * .84, .02, { w: 0, fill: .75 }); if (k) g.box(X, Y, c * .84, c * .84, .02, { w: 0, fill: 1, hi: 1, a: k }); }
      [[-4, -4], [4, -4], [-4, 4]].forEach(function (f) { g.box(f[0] * c, f[1] * c, c * 4.4, c * 4.4, .07, { w: .08 }).box(f[0] * c, f[1] * c, c * 2, c * 2, .04, { w: 0, fill: 1, hi: 1 }); });
      g.line(-.9, s * .86, .9, s * .86, { hi: 1, w: .035 });
    },
    'question-paper-maker': function (g) {
      var u = g.loop(8), a = 1 - g.ease((u - .92) / .08);
      g.box(0, 0, 1.56, 1.8, .07, { w: .045, fill: .05 }).line(-.32, -.74, .32, -.74, { w: .06 }).line(-.62, -.6, .62, -.6, { a: .5 });
      [-.36, .1, .58].forEach(function (y, i) {
        var k = g.ease((u - i * .1) / .12), d = (1 - k) * .5, j; k *= a;
        g.text('ABC'[i], -.56 + d, y, .3, { a: k }).ring(.56 + d * .2, y, .13, { hi: 1, a: k, w: .035, fill: .15 }).text('135'[i], .56 + d * .2, y, .18, { hi: 1, a: k });
        if (!i) for (j = 0; j < 4; j++) g.ring(-.28 + j * .19 + d, y, .065, { a: k, w: .035, hi: j === 2, fill: j === 2 ? .9 : 0 });
        if (i === 1) g.line(-.34 + d, y + .02, -.2 + d, y + .02, { a: k, w: .05 }).line(-.1 + d, y + .1, .14 + d, y + .1, { a: k, hi: 1 }).line(.22 + d, y + .02, .32 + d, y + .02, { a: k, w: .05 });
        if (i === 2) { [-.14, 0, .14].forEach(function (z) { g.disc(-.32 + d, y + z, .035, { a: k }).disc(.3 + d, y + z, .035, { a: k }); }); g.line(-.32 + d, y - .14, .3 + d, y, { a: k, hi: 1 }).line(-.32 + d, y, .3 + d, y + .14, { a: k, hi: 1 }).line(-.32 + d, y + .14, .3 + d, y - .14, { a: k, hi: 1 }); }
      });
    },
    'quiz-maker': function (g) {
      var s = g.steps(5, 1), n = s[0], i, x, y, on, seq = [0, 1, 2, 2, 2], k = n > 1;
      g.ring(0, -.46, .4, { w: .05, fill: .08 }).text('?', 0, -.46 + .02 * Math.sin(g.t * 2.5133), .62, { hi: 1 });
      for (i = 0; i < 4; i++) { x = i % 2 ? .45 : -.45; y = i < 2 ? .28 : .68; on = seq[n] === i ? fade(n < 2 ? s[1] : (n - 2 + s[1]) / 3, n < 2 ? .25 : .1) : 0;
        g.box(x, y, .82, .32, .09, { w: .04, fill: .08 }).box(x, y, .82, .32, .09, { hi: 1, w: .05, fill: .1, a: on }).text('ABCD'[i], x - .22, y, .24).text('ABCD'[i], x - .22, y, .24, { hi: 1, a: on });
        if (i === 2 && k) tick(g, x + .16, y, .1, g.ease((n - 2 + s[1]) * 2.2), { hi: 1, w: .06, a: on }); else g.line(x + .02, y, x + .28, y, { a: .5, w: .035 }); }
    },
    'report-card-remarks': function (g) {
      var u = g.loop(6), a = 1 - g.ease((u - .88) / .12), i, v, p = [], q;
      g.line(-.3, .5, -.5, .84, -.56, .5, -.72, .5, -.86, .36, -.86, -.7, -.72, -.84, .72, -.84, .86, -.7, .86, .36, .72, .5, -.3, .5, { w: .05, fill: .06 });
      g.ring(-.46, -.44, .24, { hi: 1, w: .04, fill: .12 }).disc(-.54, -.5, .03, { hi: 1 }).disc(-.38, -.5, .03, { hi: 1 }).arc(-.46, -.43, .12, .3, 2.84, { hi: 1, w: .035 });
      for (i = 0; i < 3; i++) { var s = [], j; for (j = 0; j < 10; j++) { v = j * .6283 - 1.5708; s.push(.02 + i * .28 + Math.cos(v) * (j % 2 ? .05 : .115), -.44 + Math.sin(v) * (j % 2 ? .05 : .115)); } g.poly(s, { w: .025, fill: .3 + .5 * g.wave(3, -i * .15) }); }
      for (i = 0; i <= 60; i++) { v = i / 60; p.push(-.66 + v * 1.14 - .04 * Math.cos(v * 44), .12 - Math.sin(v * 44) * .1 * (.6 + .4 * Math.sin(v * 13))); }
      q = g.trace(p, g.ease(u / .7), { hi: 1, a: a, w: .045 }); pen(g, g.mix(p[0], q[0], a), g.mix(p[1], q[1], a), 2.6, .7);
    },
    'seating-chart-maker': function (g) {
      var P = [[0, 4], [2, 7], [3, 8]], s = g.steps(3, 2), m = P[s[0]], u = g.ease(s[1] * 1.3 - .15), b = fade(s[1], .15), i, x, y;
      function at(i) { return [-.6 + i % 3 * .6, -.32 + Math.floor(i / 3) * .5]; }
      g.box(0, -.78, 1, .18, .04, { w: .045, hi: 1, fill: .2 });
      for (i = 0; i < 9; i++) { x = at(i)[0]; y = at(i)[1]; g.box(x, y - .08, .46, .17, .04, { w: .045, fill: .14 }); g.disc(x, y + .15, .1, { a: m.indexOf(i) < 0 ? .7 : .7 * (1 - b) }); }
      [0, 1].forEach(function (k) { var A = at(m[k]), B = at(m[1 - k]), c = Math.sin(u * 3.1416) * .16, L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = (B[1] - A[1]) / L, ny = (A[0] - B[0]) / L;
        g.curve(function (v) { var h = Math.sin(v * 3.1416) * .16; return [g.mix(A[0], B[0], v) + nx * h, g.mix(A[1], B[1], v) + ny * h + .15]; }, { hi: 1, a: b * .6, w: .028, dash: [.05, .07] }).disc(g.mix(A[0], B[0], u) + nx * c, g.mix(A[1], B[1], u) + ny * c + .15, .12, { hi: 1, a: b }); });
    },
    'timetable-maker': function (g) {
      var u = g.loop(8), a = 1 - g.ease((u - .92) / .08), i, c, r, k, sw = .28 * Math.sin(g.t * 6.2832) * fade(g.loop(4), .3), F = [[0, 0, 1], [1, 0, 2], [2, 0, 1], [3, 0, 1], [4, 0, 2], [0, 1, 2], [2, 1, 1], [3, 1, 2], [1, 2, 1], [2, 2, 1], [4, 2, 1], [0, 3, 1], [1, 3, 1]];
      g.at(0, -.88, sw, 1, function () { g.line(-.2, .32, -.13, .22, -.13, .12, -.08, .04, .08, .04, .13, .12, .13, .22, .2, .32, -.2, .32, { hi: 1, w: .04, fill: .25 }).disc(0, .38, .04, { hi: 1 }); });
      g.box(0, .22, 1.76, 1.36, .08, { w: .045, fill: .04 }).line(-.88, -.18, .88, -.18, { a: .7 }); for (i = 0; i < 5; i++) g.text('MTWTF'[i], -.68 + i * .34, -.31, .19);
      F.forEach(function (f, i) { c = f[0]; r = f[1]; k = g.ease((u - i * .018) / .06) * a; g.box(-.68 + c * .34, -.04 + r * .25 + (f[2] - 1) * .125, .27 * k, (.18 + (f[2] - 1) * .25) * k, .04, { w: .025, a: k, hi: i % 4 === 1, fill: i % 4 === 1 ? .6 : .3 }); });
    },
    'word-puzzle-maker': function (g) {
      var R = ['KLRMS', 'GIPOU', 'BATEN', 'LODEW', 'AMYHS'], d = .36, u = g.loop(7), k = g.ease(u / .3), k2 = g.ease((u - .45) / .2), a = 1 - g.ease((u - .9) / .1), i, j, on, L = 4 * d * 1.414;
      function pill(x, y, turn, len, k) { if (k > 0) g.at(x, y, turn, 1, function () { g.box(len * k / 2, 0, len * k + .29, .29, .145, { hi: 1, a: a * Math.min(1, k * 5), w: .035, fill: .2 }); }); }
      g.box(0, 0, 1.8, 1.8, .1, { w: .035, a: .6, fill: .04 }); pill(-2 * d, -2 * d, .7854, L, k); pill(2 * d, -2 * d, 1.5708, 2 * d, k2);
      for (i = 0; i < 5; i++) for (j = 0; j < 5; j++) { on = i === j ? Math.max(0, Math.min(1, k * 5 - i)) * a : j === 4 && i < 3 ? Math.max(0, Math.min(1, k2 * 3 - i)) * a : 0; g.text(R[i][j], (j - 2) * d, (i - 2) * d, .25, { a: .75 }); if (on) g.text(R[i][j], (j - 2) * d, (i - 2) * d, .25, { hi: 1, a: on }); }
    }
  });
})();
