/* The drawings of the tools in "math". What g can do: shared/art.js. */
EDU_ART.add({
  'mensuration-lab': function (g) {
    var W = .62, H = 1.12, dx = .44, dy = .36, x = -.62, y = .78, f = g.mix(.12, .86, g.wave(7, .1)) * H, r = x + 2 * W * .72, o = { w: .04 }, top = y - f;
    g.poly(x, y, r, y, r, y - H, x, y - H, o).line(x, y - H, x + dx, y - H - dy, r + dx, y - H - dy, r + dx, y - dy, r, y, o).line(r, y - H, r + dx, y - H - dy, o);
    g.line(x, y, x + dx, y - dy, r + dx, y - dy, { a: .3, w: .025 }).line(x + dx, y - dy, x + dx, y - H - dy, { a: .3, w: .025 });
    g.path([x, y, r, y, r + dx, y - dy, r + dx, top - dy, r, top, x, top], true).done({ fill: .28, w: .01, a: .6 }).poly(x, top, r, top, r + dx, top - dy, x + dx, top - dy, { hi: 1, fill: .22, w: .035 });
    g.line(x - .2, y, x - .2, top, { hi: 1, w: .03 }).line(x - .27, y, x - .13, y, { hi: 1, w: .03 }).line(x - .27, top, x - .13, top, { hi: 1, w: .03 });
  },
  'equation-solver': function (g) {
    var u = g.loop(8), s = g.ease((u - .15) / .25), b = g.ease((u - .42) / .1), k = 1 - g.ease((u - .92) / .08) * 1, q = u < .06 ? u / .06 : k, i, tilt = .035 * Math.sin(u * 25) * Math.max(0, 1 - Math.abs(u - .3) * 7);
    g.line(0, -.3, 0, .66, { w: .05 }).line(-.32, .7, .32, .7, { w: .06 }).disc(0, -.32, .06);
    g.at(0, -.32, tilt, 1, function () {
      g.line(-.6, 0, .6, 0, { w: .05 }); [-.6, .6].forEach(function (x) { g.line(x, 0, x - .27, .62, { w: .02, a: .6 }).line(x, 0, x + .27, .62, { w: .02, a: .6 }).line(x - .31, .62, x + .31, .62, { w: .05 }); });
      g.box(-.72, .47, .24, .24, .04, { hi: 1, a: q, fill: .2 }).text('x', -.72, .46, .24, { hi: 1, a: q }).box(-.46, .5, .17, .17, .03, { a: q * (1 - s), fill: .3 });
      for (i = 0; i < 4; i++) g.box(.51 + (i % 2) * .2, .5 - (i >> 1) * .21, .16, .16, .03, { a: i === 3 ? q * (1 - s) : q, fill: .3 });
      g.box(-.46, .5 - s * .55, .17, .17, .03, { hi: 1, a: q * s * (1 - s) * 4 }).box(.71, .29 - s * .5, .16, .16, .03, { hi: 1, a: q * s * (1 - s) * 4 });
    });
    g.text('x', -.26, -.72, .36, { hi: 1, a: q * (.7 + .3 * b) }).text('=', 0, -.72, .34, { a: q * (.7 + .3 * b) }).text(b > .3 ? '3' : '?', .26, -.72, .36, { hi: b > .3, a: q * (.7 + .3 * b) });
  },
  'fraction-lab': function (g) {
    var i, a, k, m, u = g.wave(5, .02) * .13, T = 6.2832 / 8, r = .62, cx = -.05, cy = -.1;
    for (i = 0; i < 8; i++) { a = -1.5708 + i * T; m = a + T / 2; k = i > 4; g.x.beginPath(); var ox = cx + Math.cos(m) * (k ? .07 + u : .03), oy = cy + Math.sin(m) * (k ? .07 + u : .03); g.x.moveTo(ox, oy); g.x.arc(ox, oy, r, a, a + T); g.x.closePath(); g.done({ hi: k, fill: k ? .38 : .08, w: .03, a: k ? 1 : .8 }); }
    g.text('3', .7, .34, .38, { hi: 1 }).line(.52, .54, .88, .54, { w: .045 }).text('8', .7, .76, .38);
  },
  'graph-plotter': function (g) {
    var a = g.mix(.22, 1.25, g.wave(8, .1)), h = .3 * Math.sin(g.t * .7854), i, f = function (x) { return .55 * a - 1.9 * a * (x - h) * (x - h); }, R = Math.sqrt(.55 / 1.9);
    for (i = -3; i <= 3; i++) if (i) g.line(i * .26, -.84, i * .26, .84, { a: .16, w: .015 }).line(-.84, i * .26, .84, i * .26, { a: .16, w: .015 });
    g.line(-.88, 0, .88, 0, { w: .035 }).line(0, .88, 0, -.88, { w: .035 }).line(.8, -.07, .88, 0, .8, .07).line(-.07, -.8, 0, -.88, .07, -.8);
    g.clip(0, 0, 1.76, 1.76, function () { g.curve(function (u) { var x = -.88 + 1.76 * u; return [x, -f(x)]; }, { hi: 1, w: .05 }); }).disc(h - R, 0, .055, { hi: 1 }).disc(h + R, 0, .055, { hi: 1 }).ring(h, -.55 * a, .075, { hi: 1 });
  },
  'worksheet-generator': function (g) {
    var u = g.loop(6), out = g.ease(u / .55), k = Math.min(1, u * 14) * (1 - g.ease((u - .88) / .1)), y = g.mix(-.95, -.02, out), i, s = [['3+4', '7'], ['6×5', '30'], ['9−2', '7']];
    g.box(0, -.62, 1.5, .5, .1, { w: .045, fill: .1 }).line(-.55, -.4, .55, -.4, { w: .05 }).disc(.55, -.7, .045, { hi: 1, a: .4 + .6 * g.wave(1) }).line(-.55, -.7, .1, -.7, { a: .4 });
    g.clip(0, .28, 1.3, 1.36, function () { g.box(0, y + .24, .96, 1.24, .03, { a: k, fill: .06, w: .035 }); for (i = 0; i < 3; i++) { var yy = y - .08 + i * .36; g.text(s[i][0], -.18, yy, .23, { a: k }).box(.27, yy, .2, .2, .03, { hi: 1, a: k * .9, w: .025 }); } });
  },
  'math-practice': function (g) {
    var s = g.steps(3, 2), Q = [['7×8', '56'], ['9×6', '54'], ['12²', '144']][s[0]], u = s[1], ans = u > .55, A = Math.min(1, u * 20), i, a;
    g.ring(0, .1, .74, { w: .05, fill: .05 }).line(0, -.64, 0, -.8, { w: .07 }).line(-.14, -.84, .14, -.84, { w: .07 }).line(.56, -.5, .66, -.6, { w: .07 });
    for (i = 0; i < 12; i++) { a = i * .5236; g.line(Math.cos(a) * .63, .1 + Math.sin(a) * .63, Math.cos(a) * .56, .1 + Math.sin(a) * .56, { a: .35 }); }
    a = g.loop(6); a = (a < .92 ? a / .92 : 1 - g.ease((a - .92) / .08)) * 6.2832 - 1.5708; g.arc(0, .1, .74, a, 4.7124, { hi: 1, w: .06 }).disc(Math.cos(a) * .74, .1 + Math.sin(a) * .74, .06, { hi: 1 });
    g.text(ans ? Q[1] : Q[0], 0, .1, ans ? g.mix(.36, .56, g.ease((u - .55) * 8)) : .44, { hi: ans, a: ans ? Math.min(1, (1 - u) * 20) : A });
  },
  'probability-lab': function (g) {
    var s = g.steps(6, 1.5), n = [3, 5, 2, 6, 1, 4], u = s[1], h = Math.min(1, u / .6), up = 4 * h * (1 - h), v = n[h < .5 ? (s[0] + 5) % 6 : s[0]], d = .17, i, k = [[], [0, 0], [-d, -d, d, d], [-d, -d, 0, 0, d, d], [-d, -d, d, d, -d, d, d, -d], [-d, -d, d, d, -d, d, d, -d, 0, 0], [-d, -d, d, d, -d, d, d, -d, -d, 0, d, 0]][v];
    g.at(0, -.2 - up * .2, g.ease(h) * 3.1416, 1, function () { g.box(0, 0, .74, .74, .15, { hi: 1, w: .045, fill: .12 }); for (i = 0; i < k.length; i += 2) g.disc(k[i], k[i + 1], .06, { hi: 1 }); });
    for (i = 0; i < 6; i++) { var on = n[s[0]] === i + 1 && h === 1, H = .36 + .2 * (1 - .8 * g.wave(9)) * Math.sin(g.t * 1.3963 + i * 2.1); g.box(-.7 + i * .28, .88 - H / 2, .2, H, .03, { fill: on ? .8 : .3, hi: on, w: .025 }); }
    g.line(-.88, .52, .88, .52, { hi: 1, dash: [.07, .07], a: .8, w: .025 });
  },
  'scientific-calculator': function (g) {
    var s = g.steps(8, .9), K = ['√', 'π', 'xʸ', 'log', '7', '8', '9', '÷', '4', '5', '6', '+'], ord = [0, 5, 9, 7, 2, 10, 1, 11][s[0]], p = Math.sin(s[1] * 3.1416), i;
    g.box(0, 0, 1.34, 1.8, .16, { w: .045, fill: .05 }).box(0, -.56, 1.08, .42, .06, { fill: .1 });
    g.curve(function (u) { return [-.46 + .92 * u, -.56 - .13 * Math.sin(u * 12.566 + g.t * 1.5708)]; }, { hi: 1, w: .04 });
    for (i = 0; i < 12; i++) { var x = -.42 + (i % 4) * .28, y = -.08 + (i >> 2) * .33, on = i === ord ? p : 0; g.box(x, y, .22, .25, .06, { fill: .1 + on * .5, w: .025, hi: on > .3 }).text(K[i], x, y, K[i].length > 2 ? .12 : .17, { hi: on > .3 }); }
  },
  'statistics-calculator': function (g) {
    var i, h, m = 0, n = 0, b = []; for (i = 0; i < 7; i++) { h = .2 + .85 * Math.exp(-Math.pow((i - 3 - 1.5 * Math.sin(g.t * .7854)) / 1.7, 2)); b.push(h); m += h * i; n += h; } m = -.72 + .24 * m / n;
    b.forEach(function (h, i) { g.box(-.72 + i * .24, .74 - h / 2, .21, h, .02, { fill: .2, w: .03 }); }); g.line(-.88, .76, .88, .76, { w: .045 });
    g.line(m, .74, m, -.5, { hi: 1, w: .045 }).poly(m, .8, m - .07, .9, m + .07, .9, { hi: 1, fill: .8 }).text('x', m, -.7, .36, { hi: 1 }).line(m - .1, -.86, m + .1, -.86, { hi: 1, w: .035 });
  },
  'trigonometry-lab': function (g) {
    var a = g.loop(9) * 6.2832 + .75 - 1.815, r = .72, x = Math.cos(a) * r, y = -Math.sin(a) * r;
    g.line(-.9, 0, .9, 0, { a: .4, w: .025 }).line(0, -.9, 0, .9, { a: .4, w: .025 }).ring(0, 0, r, { w: .045 });
    g.path([0, 0, x, 0, x, y], true).done({ fill: .22, w: .01, a: .7 }).line(0, 0, x, 0, { w: .055 }).line(x, 0, x, y, { hi: 1, w: .055 }).line(0, 0, x, y, { w: .035 }).disc(x, y, .065, { hi: 1 }).x.beginPath();
    var b = (a % 6.2832 + 6.2832) % 6.2832; g.arc(0, 0, .2, -b, 0, { hi: 1, w: .03, a: Math.min(1, (6.2832 - b) * 2) });
  },
  'unit-converter': function (g) {
    var x = g.mix(-.66, .66, g.wave(7, .06)), i;
    g.box(0, -.5, 1.76, .56, .07, { w: .04, fill: .07 }).box(0, .5, 1.76, .56, .07, { w: .04, fill: .07 });
    for (i = 0; i <= 14; i++) { var p = -.77 + i * .11; g.line(p, -.24, p, i % 5 ? -.35 : -.44, { a: p <= x ? 1 : .4, w: .025 }); }
    for (i = 0; i <= 11; i++) { p = -.77 + i * .14; g.line(p, .24, p, i % 4 ? .35 : .46, { a: p <= x ? 1 : .4, w: .025 }); }
    g.text('cm', -.62, -.6, .24).text('in', -.66, .62, .24).line(x, -.24, x, .24, { hi: 1, w: .05 }).poly(x - .08, -.13, x + .08, -.13, x, -.24, { hi: 1, fill: .9 }).poly(x - .08, .13, x + .08, .13, x, .24, { hi: 1, fill: .9 });
  },
  'vedic-maths': function (g) {
    var s = g.steps(4, 1.6), u = g.ease(s[1] * 1.8), n = s[0], x = .44, y0 = -.62, y1 = .06, L = [[-x, y0 + .2, -x, y1 - .2], [-x + .12, y0 + .16, x - .12, y1 - .16], [x, y0 + .2, x, y1 - .2]], f = n === 3 ? 1 - g.ease((s[1] - .8) * 5) : 1;
    g.text('1', -x, y0, .4).text('2', x, y0, .4).text('1', -x, y1, .4).text('3', x, y1, .4).line(-.8, .36, .8, .36, { w: .04 });
    L.forEach(function (l, i) { var on = n === i ? u : n > i ? 1 : 0; g.line(l, { a: .2 }); if (i === 1) g.line(-l[0], l[1], -l[2], l[3], { a: .2 }); if (on) { g.trace(l, on, { hi: 1, w: .045, a: f }); if (i === 1) g.trace([-l[0], l[1], -l[2], l[3]], on, { hi: 1, w: .045, a: f }); } });
    ['1', '5', '6'].forEach(function (d, i) { g.text(d, -.5 + i * .5, .66, .44, { hi: 1, a: f * (n > i ? 1 : n === i ? g.ease((s[1] - .4) * 3) : 0) }); });
  }
});
EDU_ART.add({
  'hcf-lcm-factors': function (g) {
    /* a factor tree that grows: 12 = 2 x 6, 6 = 2 x 3. The prime numbers at the ends are round and shine one after another */
    var s = g.loop(8) * 8, out = 1 - g.ease((s - 7.2) / .7), one = g.ease((s - .5) / .7), two = g.ease((s - 1.4) / .7), top = 1;
    var branch = function (x1, y1, x2, y2, u) { if (u > 0) g.line(x1, y1, g.mix(x1, x2, u), g.mix(y1, y2, u), { w: .045, a: .75 * out }); };
    var prime = function (n, x, y, u, k) { if (u < .6) return; var a = g.ease((u - .6) / .4) * out, p = Math.max(0, Math.sin((s - 2.2 - k * .55) * 3.2)), on = s > 2.2 + k * .55 && s < 7.2 ? p : 0; g.disc(x, y, .2 + on * .035, { a: .12 * a }).ring(x, y, .2 + on * .035, { hi: 1, w: .045, a: a }).text(n, x, y, .27, { hi: 1, a: a }); };
    branch(-.2, -.5, -.55, -.2, one); branch(-.08, -.5, .22, -.17, one); branch(.17, .17, -.1, .47, two); branch(.37, .17, .62, .47, two);
    g.box(-.14, -.68, .62, .36, .1, { w: .045, fill: .12, a: top }).text('12', -.14, -.68, .3, { a: top });
    if (one > .6) { var a = g.ease((one - .6) / .4) * out; g.box(.27, 0, .4, .34, .1, { w: .045, fill: .12, a: a }).text('6', .27, 0, .28, { a: a }); }
    prime('2', -.68, 0, one, 0); prime('2', -.2, .68, two, 1); prime('3', .7, .68, two, 2);
  }
});
EDU_ART.add({
  'time-calculator': function (g) {
    /* two clocks run to 1:45 and 2:30, a plus sign between them; both times run down into the display, which counts up to 4:15 */
    var PI = Math.PI, s = g.loop(8) * 8, out = 1 - g.ease((s - 7.3) / .6), in1 = g.ease((s - .1) / 1), in2 = g.ease((s - .7) / 1), sum = g.ease((s - 1.4) / 1), i;
    var clock = function (x, y, min, u) {
      var m = min * u * out, h = m / 720 * 2 * PI - PI / 2, k = m / 60 * 2 * PI - PI / 2; g.ring(x, y, .335, { w: .05, fill: .08 });
      for (i = 0; i < 4; i++) g.line(x + Math.cos(i * PI / 2) * .235, y + Math.sin(i * PI / 2) * .235, x + Math.cos(i * PI / 2) * .285, y + Math.sin(i * PI / 2) * .285, { w: .035, a: .6 });
      g.line(x, y, x + Math.cos(k) * .225, y + Math.sin(k) * .225, { hi: 1, w: .04 }).line(x, y, x + Math.cos(h) * .15, y + Math.sin(h) * .15, { hi: 1, w: .06 }).disc(x, y, .04, { hi: 1 });
    };
    clock(-.55, -.46, 105, in1); clock(.55, -.46, 150, in2);
    var p = 1 + .16 * Math.max(0, Math.sin((s - 1.1) * 3.2)) * (s > 1.1 && s < 2.1 ? 1 : 0); g.line(-.085 * p, -.46, .085 * p, -.46, { w: .055 }).line(0, -.46 - .085 * p, 0, -.46 + .085 * p, { w: .055 });
    var L = [-.55, -.08, -.55, .08, -.22, .08, -.22, .22], R = [.55, -.08, .55, .08, .22, .08, .22, .22]; g.line(L, { a: .4, w: .035 }).line(R, { a: .4, w: .035 });
    if (s > 1 && s < 2.6) { g.spark(L, g.ease((s - 1) / 1.2), .045); g.spark(R, g.ease((s - 1.3) / 1.2), .045); }
    g.box(0, .53, 1.7, .6, .13, { w: .055, fill: .1 });
    var t = Math.round(255 * sum * out), pulse = s > 2.7 && s < 7.2 ? .72 + .28 * Math.cos((s - 2.7) * PI) : 1;
    g.text(Math.floor(t / 60), -.36, .545, .5, { hi: 1 }).text(('0' + t % 60).slice(-2), .24, .545, .5, { hi: 1 }).disc(-.12, .44, .04, { hi: 1, a: pulse }).disc(-.12, .63, .04, { hi: 1, a: pulse });
  }
});
EDU_ART.add({
  'fraction-calculator': function (g) {
    /* dividing by a fraction: the second fraction turns over (2 over 5 becomes 5 over 2) and the ÷ becomes a × */
    var s = g.loop(7) * 7, go = g.ease((s - .7) / 1.3), back = g.ease((s - 5.4) / 1.2), u = go - back, a = (go + back) * Math.PI, turn = Math.sin(a), v = Math.abs(turn), dx = turn * (go > 0 && back > 0 ? -1 : 1) * .24, dy = Math.cos(a) * .37, cx = .58;
    g.line(-.84, 0, -.36, 0, { w: .055 }).text('3', -.6, -.37, .52).text('4', -.6, .37, .52);
    /* the sign: the two dots of the ÷ go, its bar turns into the × */
    var q = u * Math.PI / 4, x = Math.cos(q) * .14, y = Math.sin(q) * .14;
    g.line(-x, -y, x, y, { w: .05, hi: 1 }).line(-x, y, x, -y, { w: .05, hi: 1 });
    if (u < 1) g.disc(0, -.15, .04 * (1 - u), { hi: 1 }).disc(0, .15, .04 * (1 - u), { hi: 1 });
    /* the fraction that turns over: both numbers go round its line */
    g.line(cx - .24, 0, cx + .24, 0, { w: .055, a: 1 - .6 * v }).text('2', cx + dx * .75, -dy, .52, { hi: 1 }).text('5', cx - dx * .75, dy, .52, { hi: 1 });
    /* the way they go, bright while they turn */
    g.arc(cx, 0, .78, -Math.PI * .64, -Math.PI * .36, { w: .035, a: .25 + .65 * v }).arc(cx, 0, .78, Math.PI * .36, Math.PI * .64, { w: .035, a: .25 + .65 * v });
  }
});
