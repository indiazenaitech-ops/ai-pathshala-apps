/* The drawings of the tools in "study-skills". What g can do: shared/art.js. */
EDU_ART.add({
  'ask-your-notes': function (g) {
    var u = g.loop(6.5), back = g.ease((u - .76) * 4.2), p = g.trace([.42, -.5, .02, -.5, .3, .56, .5, .16], g.ease(u * 3) * (1 - back), null), k = g.ease((u - .29) * 11) * (1 - back), i, j;
    g.box(-.08, 0, 1.44, 1.72, .1, { w: .045, fill: .07 }); for (i = 0; i < 5; i++) g.line(-.9, -.64 + i * .32, -.7, -.64 + i * .32, { w: .055 });
    for (i = 0; i < 3; i++) for (j = 0; j < 2; j++) g.line(-.54, -.6 + i * .5 + j * .17, [.38, .1, .28, .38, .4, .0][i * 2 + j], -.6 + i * .5 + j * .17, { w: .06, a: .4 });
    if (k > .01) { g.box(-.08, -.015, 1.12, .4, .08, { hi: 1, a: k, w: .035, fill: .16 }); g.line(-.54, -.1, .28, -.1, { hi: 1, a: k, w: .065 }).line(-.54, .07, .2, .07, { hi: 1, a: k, w: .065 }); }
    g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.x.globalAlpha = .85; g.x.beginPath(); g.x.arc(p[0], p[1], .29, 0, 6.2832); g.x.fill(); g.x.restore();
    g.ring(p[0], p[1], .29, { hi: 1, w: .055, fill: .1 }).line(p[0] + .21, p[1] + .21, p[0] + .38, p[1] + .38, { hi: 1, w: .09 }).text('?', p[0], p[1], .4, { hi: 1 });
  },
  'attendance-calculator': function (g) {
    var p = g.mix(.5, .88, g.wave(7)), a = -1.5708 + 6.2832 * p, on = g.ease((p - .74) * 25), h = .5 + .5 * Math.sin(g.t * 2.1);
    g.ring(0, 0, .76, { w: .075, a: .28 }).arc(0, 0, .76, -1.5708, a, { w: .075 }).disc(.76 * Math.cos(a), .76 * Math.sin(a), .08, { hi: 1 }); g.line(-.89, 0, -.6, 0, { hi: 1, w: .05 });
    g.ring(-.04, -.24, .15, { w: .045, fill: .2 }); g.x.beginPath(); g.x.moveTo(-.34, .26); g.x.quadraticCurveTo(-.34, 0, -.04, 0); g.x.quadraticCurveTo(.24, 0, .24, .26); g.x.closePath(); g.done({ w: .045, fill: .2 });
    g.line(.16, .06, .33, -.1, .3 + .04 * h, -.46, { hi: 1, w: .065 }).disc(.3 + .04 * h, -.5, .05, { hi: 1 }); g.text('75%', 0, .46, .26, { hi: on > .5 });
  },
  'cgpa-percentage-calculator': function (g) {
    var s = g.steps(3, 2.1), n = [['6', '57%'], ['8', '76%'], ['10', '95%']][s[0]], a = g.ease(Math.min(s[1], 1 - s[1]) * 9), w = .07 * Math.sin(6.2832 * g.t / 3.15), x = g.x, u = g.ease(s[1] * 3.5);
    x.beginPath(); x.moveTo(-.42, -.4); x.lineTo(-.42, -.12); x.quadraticCurveTo(0, .12, .42, -.12); x.lineTo(.42, -.4); g.done({ w: .045, fill: .12 }); g.poly(0, -.86, .8, -.54, 0, -.22, -.8, -.54, { w: .05, fill: .25 });
    g.line(0, -.54, .64, -.46, .64 + w, -.12, { hi: 1, w: .04 }).line(.64 + w, -.12, .6 + w * 1.3, .02, .7 + w * 1.3, .02, .64 + w, -.12, { hi: 1, w: .04, fill: .5 });
    g.box(-.62, .5, .52, .54, .12, { w: .045, fill: .1 }).box(.49, .5, .78, .54, .12, { w: .045, fill: .1 }); g.text(n[0], -.62, .5, .36, { hi: 1, a: a }).text(n[1], .49, .5, .33, { hi: 1, a: a });
    g.line(-.28, .5, .02, .5, { w: .045 }).line(-.07, .41, .02, .5, -.07, .59, { w: .045 }).disc(g.mix(-.28, .02, u), .5, .045, { hi: 1, a: a });
  },
  'word-counter': function (g) {
    var u = g.loop(8), f = g.ease((1 - u) * 9) * g.ease(u * 14), v = Math.min(8, u * 11), n = Math.floor(v), d = String(1000 + n * 25).slice(1), W = [[-.8, .34], [-.36, .22], [-.04, .4], [.46, .22], [-.8, .24], [-.46, .42], [.06, .2], [.36, .32]], i, X = -.8, Y = .16, k;
    for (i = 0; i < 3; i++) g.box(-.56 + i * .56, -.57, .48, .6, .09, { w: .045, fill: .14 }).text(d[i], -.56 + i * .56, -.57, .5, { hi: 1, a: f }).line(-.79 + i * .56, -.57, -.75 + i * .56, -.57, { w: .03 }).line(-.37 + i * .56, -.57, -.33 + i * .56, -.57, { w: .03 });
    for (i = 0; i < 8; i++) { k = Math.max(0, Math.min(1, v - i)); if (k > 0) { X = W[i][0] + W[i][1] * k; Y = i < 4 ? .16 : .44; g.line(W[i][0], Y, X, Y, { w: .085, a: f * .9 }); } }
    g.at(X + .02, Y - .02 + .02 * Math.sin(g.t * 9), .5, 1, function () { g.poly(0, 0, -.06, -.12, -.06, -.3, .06, -.3, .06, -.12, { hi: 1, a: f, w: .035, fill: .4 }); });
    g.box(0, .76, 1.68, .18, .09, { w: .035 }); g.box(-.78 + .78 * v / 8 * f, .76, 1.56 * v / 8 * f, .09, .045, { hi: 1, w: 0, fill: .9 });
  },
  'study-planner': function (g) {
    var u = g.loop(8), v = u * 15, f = g.ease((1 - u) * 9), i, X, Y, k, p = [], end = g.ease((v - 11) * 1.2) * f;
    g.box(0, .06, 1.72, 1.62, .13, { w: .05, fill: .06 }).line(-.84, -.36, .84, -.36, { w: .04 }); [-.42, .42].forEach(function (x) { g.line(x, -.9, x, -.6, { w: .08 }); }); g.line(-.2, -.55, .2, -.55, { w: .06, a: .6 });
    for (i = 0; i < 12; i++) { X = -.6 + (i % 4) * .4; Y = -.13 + Math.floor(i / 4) * .37; k = g.ease(v - i) * f; if (i < 11) { g.box(X, Y, .29, .27, .05, { w: .025, a: .6, fill: .1 }); if (k > .01) { g.box(X, Y, .29, .27, .05, { w: 0, fill: .4 * k }); g.trace([X - .07, Y, X - .02, Y + .06, X + .08, Y - .06], k, { hi: 1, w: .045 }); } } else for (k = 0; k < 10; k++) p.push(X + Math.sin(k * .6283) * (k % 2 ? .08 : .18) * (1 + .15 * end), Y - Math.cos(k * .6283) * (k % 2 ? .08 : .18) * (1 + .15 * end)); }
    g.poly(p, { hi: 1, w: .035, fill: .3 + .6 * end });
  },
  'flashcards': function (g) {
    var s = g.steps(2, 2.3), a = 3.1416 * (s[0] + g.ease((s[1] - .6) * 2.5)), c = Math.cos(a), h = Math.sin(a), w = .62 * c, q = .09 * h, back = c < 0;
    g.at(.17, -.14, .16, 1, function () { g.box(0, 0, 1.2, 1.24, .1, { w: .035, a: .35, fill: .1 }); }).at(.08, -.06, .07, 1, function () { g.box(0, 0, 1.2, 1.24, .1, { w: .035, a: .6, fill: .1 }); });
    g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.x.globalAlpha = .9; g.path([-w - .06, -.54 + q, w - .06, -.54 - q, w - .06, .72 + q, -w - .06, .72 - q], 1); g.x.fill(); g.x.restore();
    g.poly(-w - .06, -.54 + q, w - .06, -.54 - q, w - .06, .72 + q, -w - .06, .72 - q, { hi: 1, w: .05, fill: back ? .22 : .08 });
    g.x.save(); g.x.translate(-.06, .09); g.x.scale(Math.max(Math.abs(c), .02), 1); if (back) g.text('56', 0, -.04, .56, { hi: 1 }).line(-.16, .4, -.05, .5, .17, .3, { hi: 1, w: .06 }); else g.text('7×8', 0, -.04, .44).text('?', 0, .4, .3); g.x.restore();
  },
  'mind-map': function (g) {
    var u = g.loop(8), f = g.ease((1 - u) * 4), i, r = 1 + .05 * g.wave(2);
    [[-.62, -.68], [.62, -.68], [.68, .02], [.56, .7], [-.56, .7], [-.68, .02]].forEach(function (b, i) { var k = g.ease((u - i * .035) * 7) * f, y = b[1], d = b[0] < 0 ? -1 : 1, z = g.ease((k - .7) * 3.4); if (k < .01) return;
      g.curve(function (v) { v *= k; return [b[0] * v * v * (1.6 - .6 * v), y * (1 - (1 - v) * (1 - v))]; }, { w: .055 }, 24); if (z > .01) g.at(b[0], y, 0, z, function () { if (i % 3 === 0) g.box(0, 0, .44, .28, .14, { hi: 1, w: .045, fill: .25 }); if (i % 3 === 1) g.box(0, 0, .42, .28, .05, { hi: 1, w: .045, fill: .25 }); if (i % 3 === 2) g.ring(0, 0, .17, { hi: 1, w: .045, fill: .25 }); g.line(-.09, 0, .09, 0, { w: .05, hi: 1 }); }); });
    g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.x.globalAlpha = 1; g.x.beginPath(); g.x.arc(0, 0, .29 * r, 0, 6.2832); g.x.fill(); g.x.restore();
    g.ring(0, 0, .29 * r, { w: .05, fill: .25 }).arc(0, -.04, .13, 2.3, .84, { hi: 1, w: .04 }).line(-.08, .06, -.06, .13, .06, .13, .08, .06, { hi: 1, w: .04 });
  },
  'omr-sheet-maker': function (g) {
    var s = g.steps(6, 1.45), A = [1, 3, 0, 2, 1], X = function (c) { return -.42 + c * .28; }, Y = function (r) { return -.62 + r * .31; }, r, c, last = s[0] === 5, f = last ? 1 - g.ease(s[1] * 3) : 1, m = g.ease(s[1] * 3.2), i = s[0], q = (i + 5) % 6, at = function (n) { n = n > 4 ? 0 : n; return [X(A[n]), Y(n)]; }, a = i ? at(q) : at(0), b = at(i), k = last ? 0 : g.ease((s[1] - .3) * 2.6), wob = k > 0 && k < 1 ? .035 * Math.sin(g.t * 22) : 0;
    g.box(-.14, 0, 1.44, 1.74, .08, { w: .045, fill: .05 });
    for (r = 0; r < 5; r++) { g.box(-.7, Y(r), .16, .1, .01, { w: 0, fill: .9 }); for (c = 0; c < 4; c++) g.ring(X(c), Y(r), .11, { w: .032, a: .75 }); k = r < i ? f : r === i && !last ? g.ease((s[1] - .3) * 2.6) : 0; if (k > .01) g.disc(X(A[r]), Y(r), .1 * k, { hi: 1 }); }
    g.at(g.mix(a[0], b[0], m) + wob, g.mix(a[1], b[1], m), -.5, 1, function () { g.poly(.02, 0, .14, -.075, .46, -.075, .46, .075, .14, .075, { w: .035, hi: 1, fill: .4 }).line(.14, -.075, .14, .075, { w: .03, hi: 1 }); });
  },
  'typing-tutor': function (g) {
    var s = g.steps(6, 1.05), Q = [[0, 1, 'A'], [1, 4, 'क'], [0, 5, 'B'], [2, 2, 'ख'], [1, 1, 'C']], i, r, c, last = s[0] === 5, f = last ? 1 - g.ease(s[1] * 2) : 1, q = Q[s[0]], P = function (r, c) { return [(r % 2 ? -.56 : -.7) + c * .28, .02 + r * .25]; };
    g.box(0, .36, 1.8, 1.08, .1, { w: .045, fill: .05 });
    for (r = 0; r < 3; r++) for (c = 0; c < 6 - r % 2; c++) { var p = P(r, c), h = q && q[0] === r && q[1] === c ? g.ease(Math.min(s[1] * 5, (1 - s[1]) * 5)) : 0; g.box(p[0], p[1] + .02 * h, .21, .18, .04, { w: .028, fill: .15 }); if (h) g.box(p[0], p[1] + .02 * h, .21, .18, .04, { hi: 1, a: h, w: .045, fill: .8 }); }
    g.box(0, .76, .9, .14, .05, { w: .03, fill: .15 });
    for (i = 0; i < 5; i++) { if (i > s[0]) break; var z = i === s[0] ? g.ease(s[1] * 2.2) : 1, o = P(Q[i][0], Q[i][1]); g.text(Q[i][2], g.mix(o[0], -.7 + i * .32, z), g.mix(o[1], -.55, z), .36, { hi: 1, a: f * Math.min(1, z * 2) }); }
    var n = last ? g.mix(4.6, -.4, g.ease(s[1] * 2)) : s[0] - .4 + g.ease(s[1] * 2.2); g.line(-.7 + n * .32, -.74, -.7 + n * .32, -.38, { w: .045 }).line(-.86, -.28, .86, -.28, { w: .035, a: .5 });
  }
});
EDU_ART.add({
  'grade-calculator': function (g) {
    /* a result that is put together: three parts are there, the final exam is still open, then it fills up to the wished grade and the A lights up */
    var s = g.loop(7) * 7, out = 1 - g.ease((s - 6.2) / .7), last = g.ease((s - 1.5) / .9), x = -.34, w = .56, y = .78, goal = -.44, on = g.ease((s - 2.1) / .4) * out;
    g.box(x, 0, w + .14, 1.72, .16, { w: .045, a: .9 });
    [.38, .3, .24].forEach(function (h, i) { var u = g.ease((s - i * .28) / .5) * out; g.box(x, y - h * u / 2, w, h * u - .05, .06, { w: .035, fill: .3, a: .85 * Math.min(1, u * 1.4) }); y -= h; });
    var open = (1 - last) * out; if (open > .02) { g.box(x, (y + goal) / 2 - .01, w, y - goal - .05, .06, { w: .03, dash: [.06, .06], a: .7 * open }); g.text('?', x, (y + goal) / 2, .25, { a: open * (.55 + .45 * g.wave(1)) }); }
    if (last > .05) { var h = (y - goal) * last; g.box(x, y - h / 2, w, Math.max(.02, h - .05), .06, { hi: 1, w: .045, fill: .3, a: out }); }
    g.line(-.86, goal, .22, goal, { w: .04, dash: [.09, .07], a: .8 });
    g.line(.22, goal, .34, goal, { w: .04, a: .8 }).ring(.58, goal, .24, { w: .045, a: .6 + .4 * on, hi: on > .5 }).text('A', .58, goal, .3, { hi: on > .5, a: .55 + .45 * on });
    if (on > 0) g.trace([.42, .26, .55, .4, .8, .08], on, { hi: 1, w: .06, a: out });
  }
});
EDU_ART.add({
  'reasoning-practice': function (g) {
    /* a number series 2, 4, 8, ? : the light hops from box to box, goes along the four answers, and the right one flies up into the empty box */
    var s = g.loop(8) * 8, X = [-.69, -.23, .23, .69], top = -.3, low = .52, out = 1 - g.ease((s - 7.3) / .6), fly = g.ease((s - 3.9) / .8) * (s > 7.9 ? 0 : 1);
    X.forEach(function (x, i) { var hop = Math.max(0, 1 - Math.abs(s - .4 - i * .45) / .45), last = i === 3; g.box(x, top, .4, .46, .09, { w: .045, fill: last && fly > .95 ? .26 * out + .1 : .1, a: last ? .75 : 1, hi: last && fly > .95 ? 1 : 0 }); if (!last) g.text(['2', '4', '8'][i], x, top, .3, { a: 1, hi: hop > .5 ? 1 : 0 }); });
    for (var i = 0; i < 3; i++) { var u = g.ease((s - .3 - i * .5) / .5); if (u > .02) { var x0 = X[i], n = 8, px = x0, py = -.62; for (var k = 1; k <= n; k++) { var v = (k / n) * u, qx = x0 + v * .46, qy = -.62 - Math.sin(v * Math.PI) * .2; g.line(px, py, qx, qy, { hi: 1, w: .035, a: out }); px = qx; py = qy; } } }
    if (fly < .5) g.text('?', X[3], top, .32, { hi: 1, a: (1 - fly * 2) * (.6 + .4 * Math.abs(Math.sin(s * 2))) });
    var at = Math.min(2, Math.max(0, Math.floor((s - 1.9) / .6))), look = s > 1.9 && s < 7.3;
    ['12', '10', '16', '14'].forEach(function (n, j) { var on = look && j === at, right = j === 2, moved = right ? fly : 0; g.ring(X[j], low, .2, { w: on ? .045 : .03, a: on ? 1 : .4, hi: on ? 1 : 0 }); if (!right) g.text(n, X[j], low, .2, { a: .55 }); else if (moved < .02) g.text(n, X[j], low, .2, { a: on ? 1 : .55, hi: on ? 1 : 0 }); else g.text(n, g.mix(X[2], X[3], moved), g.mix(low, top, moved), g.mix(.2, .27, moved), { hi: 1, a: out }); });
  }
});
EDU_ART.add({
  'citation-maker': function (g) {
    /* books on the left; one after the other becomes an entry of the list: the first line begins further out, the next one is set in */
    var s = g.loop(6.6) * 6.6, out = 1 - g.ease((s - 5.8) / .7), P = [[.72, .46], [.62, .52], [.74, .38]], L = .02, q = .6 + .4 * g.wave(3.3);
    g.box(.38, 0, 1.06, 1.76, .1, { w: .045, a: .9 });
    [-.79, -.53].forEach(function (x, i) { g.box(x, .34, .21, 1.08 - i * .18, .05, { w: .04, fill: .14, a: .8 }); g.line(x - .1, .02 + i * .1, x + .1, .02 + i * .1, { w: .03, a: .6 }).line(x - .1, .64, x + .1, .64, { w: .03, a: .6 }); });
    /* quotation marks, opening and closing */
    [-.84, -.68].forEach(function (x) { g.box(x, -.53, .09, .09, .045, { w: .04, fill: .9, a: q }).line(x - .045, -.55, x + .03, -.72, { w: .04, a: q }); });
    [-.5, -.34].forEach(function (x) { g.box(x, -.67, .09, .09, .045, { w: .04, fill: .9, a: q }).line(x + .045, -.65, x - .03, -.48, { w: .04, a: q }); });
    P.forEach(function (p, i) {
      var y = -.58 + i * .52, c = .1 + i * 1.6, u = g.ease((s - c) / .7), a = g.ease((s - c - .55) / .5), b = g.ease((s - c - .95) / .45), now = s < c + 1.9, o = { w: .055, hi: now, a: (now ? 1 : .85) * out };
      if (u > 0 && u < 1) g.box(g.mix(-.53, L + .08, u), g.mix(.3, y, u) - .22 * Math.sin(Math.PI * u), .16, .22, .03, { hi: 1, w: .04, fill: .3 });
      if (a > .02) g.line(L, y, L + p[0] * a, y, o); if (b > .02) g.line(L + .22, y + .18, L + .22 + p[1] * b, y + .18, o);
    });
  }
});
