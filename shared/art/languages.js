/* The drawings of the tools in "languages". What g can do: shared/art.js. */
EDU_ART.add({
  /* a letter is traced with a pencil, stroke by stroke */
  'alphabet-explorer': function (g) {
    var S = [[], [], [0, -.5, 0, .78], [-.72, -.5, .72, -.5]], i, a, u = g.loop(8), pen, k = u > .9 ? g.ease((1 - u) * 10) : 1; for (i = 0; i <= 20; i++) { a = -.55 - i / 20 * 5.2; S[0].push(-.33 + .38 * Math.cos(a), .2 + .3 * Math.sin(a)); a = 3.5 + i / 20 * 3.7; S[1].push(.36 + .33 * Math.cos(a), .26 + .31 * Math.sin(a)); }
    S.forEach(function (p) { g.line(p, { w: .13, a: .3 }); }); u = Math.min(u / .78, 1) * 4;
    S.forEach(function (p, n) { if (u <= n && n) return; var e = S[(n + 3) % 4], m = e.length, c = u - n, q = g.trace(p, g.ease(c * 1.3 - .3), c > .23 ? { hi: 1, w: .07, a: k } : null), z = g.ease(c / .23); if (c <= 1) pen = [g.mix(e[m - 2], q[0], z), g.mix(e[m - 1], q[1], z)]; }); pen = pen || [.72, -.5];
    g.at(pen[0], pen[1], .4, .95, function () { g.poly(0, 0, -.08, -.17, .08, -.17, { fill: .5, w: .025 }).box(0, -.3, .16, .26, .02, { fill: .35 }); });
  },
  /* today's word card turns over: the word, then its meaning */
  'daily-english-words': function (g) {
    var u = g.loop(7), turn = Math.PI * (g.ease(u * 5 - 1.9) + g.ease(u * 5 - 4)), c = Math.cos(turn), s = Math.max(Math.abs(c), .02), i, a;
    g.box(.13, -.24, 1.3, 1.02, .12, { a: .25 }); g.box(.065, -.17, 1.3, 1.02, .12, { a: .45 }); g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.x.globalAlpha = 1; g.x.fillRect(-.65 * s, -.61, 1.3 * s, 1.02); g.x.restore();
    g.x.save(); g.x.scale(s, 1); g.box(0, -.1, 1.3, 1.02, .12, { w: .045, fill: .12 });
    if (c > 0) g.text('Sun', 0, -.12, .6, { hi: 1 }); else { g.ring(0, -.1, .19, { hi: 1, w: .045, fill: .4 }); for (i = 0; i < 8; i++) { a = i * .7854 + g.t * .3; g.line(Math.cos(a) * .28, -.1 + Math.sin(a) * .28, Math.cos(a) * .39, -.1 + Math.sin(a) * .39, { hi: 1, w: .045 }); } } g.x.restore();
    for (i = 0; i < 7; i++) g.ring(-.6 + i * .2, .7, .065, { fill: i < 3 ? .8 : .05, a: i < 3 ? 1 : .5 }); g.disc(0, .7, .05 + .03 * g.wave(3.5), { hi: 1 });
  },
  /* two people, two languages: the same phrase goes over and comes back */
  'indian-languages-phrasebook': function (g) {
    var P = [['अ', 'அ'], ['ক', 'క'], ['ਮ', 'മ']], s = g.steps(3, 4), u = s[1], k = g.ease(u * 8) * g.ease((1 - u) * 8), one = g.wave(4), p = P[s[0]];
    function bubble(x, y, d, ch, on) { g.at(x, y, 0, 1 + .05 * on, function () { g.poly(-.48, -.34, .48, -.34, .48, .3, d * .1 + .1, .3, d * .3, .52, d * .3 - .16 * d, .3, -.48, .3, { w: .05, fill: .08 + .16 * on, a: .6 + .4 * on }).text(ch, 0, -.04, .5, { hi: 1, a: k * (.45 + .55 * on) }); }); }
    bubble(-.36, -.42, -1, p[0], 1 - one); bubble(.36, .3, 1, p[1], one);
    g.arc(.3, -.36, .4, -1.2, -.05, { a: .45 }).line(.6, -.46, .7, -.35, .8, -.46, { a: .45 }).arc(-.3, .3, .4, 1.95, 3.1, { a: .45 }).line(-.6, .4, -.7, .29, -.8, .4, { a: .45 });
    var a = g.mix(-1.2, -.05, u * 2 % 1); if (u < .5) g.disc(.3 + .4 * Math.cos(a), -.36 + .4 * Math.sin(a), .045, { hi: 1, a: g.ease(8 * u) * g.ease(8 * (.5 - u)) }); else g.disc(-.3 - .4 * Math.cos(a), .3 - .4 * Math.sin(a), .045, { hi: 1, a: g.ease(8 * u - 4) * g.ease(8 * (1 - u)) });
  },
  /* an open book speaks: the word being read is lit */
  'read-aloud': function (g) {
    var s = g.steps(6, .9), W = [[-.64, .28, .2], [-.3, .28, .24], [-.52, .52, .4], [.3, .28, .24], [.64, .28, .2], [.5, .52, .4]], i, u;
    [-1, 1].forEach(function (d) { var x = g.x; x.beginPath(); x.moveTo(0, .2); x.bezierCurveTo(.2 * d, .02, .6 * d, .02, .86 * d, .12); x.lineTo(.86 * d, .8); x.bezierCurveTo(.6 * d, .7, .2 * d, .7, 0, .88); x.closePath(); g.done({ w: .045, fill: .08 }); });
    W.forEach(function (w, n) { var on = n === s[0] ? Math.min(1, s[1] * 5, (1 - s[1]) * 5) : 0; g.line(w[0] - w[2] / 2, w[1], w[0] + w[2] / 2, w[1], { w: .07, a: .4 }); if (on) g.line(w[0] - w[2] / 2, w[1], w[0] + w[2] / 2, w[1], { w: .1, hi: 1, a: on }); });
    g.poly(-.42, -.62, -.24, -.62, .02, -.86, .02, -.16, -.24, -.4, -.42, -.4, { w: .05, fill: .25 });
    for (i = 0; i < 3; i++) { u = g.loop(2.4, i / 3); g.arc(.02, -.51, .14 + .5 * u, -.75, .75, { hi: 1, w: .05, a: Math.min(1, u * 5) * g.ease((1 - u) * 2) }); }
  },
  /* the bee brings the letters one at a time */
  'spelling-bee': function (g) {
    var s = g.steps(4, 1.7), X = [-.6, 0, .6, -.6], i = s[0], go = g.ease(s[1] * 2), x = g.mix(X[(i + 3) % 4], X[i], go), y = -.38 + .05 * Math.sin(g.t * 3.7) - .1 * Math.sin(go * 3.14), f = .3 * g.wave(.45), k = i === 3 ? 1 - g.ease(s[1] * 2) : 1, face = i === 3 ? 1 - 2 * g.ease(s[1] * 5) : i ? 1 : 2 * g.ease(s[1] * 5) - 1;
    X.slice(0, 3).forEach(function (q, n) { g.box(q, .55, .5, .56, .1, { w: .045, fill: .07, a: .85 }); var v = n < i ? 1 : n === i ? g.ease(s[1] * 2.6 - 1.2) : 0; if (v) g.text('BEE'[n], q, g.mix(.1, .55, v), .44, { hi: 1, a: v * k }); });
    g.x.save(); g.x.translate(x * .85, y); g.x.scale(face, 1);
    g.oval(0, 0, .3, .2, { w: .045, fill: .2 }); [-.1, .05].forEach(function (q) { g.line(q, -.18, q + .03, 0, q, .18, { w: .06 }); }); g.line(-.3, 0, -.4, .02, { w: .04 }).disc(.18, -.04, .03, { hi: 1 }).line(.22, -.14, .3, -.28, .37, -.27).line(.13, -.17, .18, -.33, .25, -.34);
    g.at(-.02, -.18, -.55 - f, 1, function () { g.oval(0, -.17, .1, .18, { hi: 1, fill: .2 }); }).at(-.08, -.17, -1.05 - f, 1, function () { g.oval(0, -.15, .08, .15, { hi: 1, fill: .2 }); }); g.x.restore();
  },
  /* an English key is pressed, an Indian letter comes out */
  'indian-typing': function (g) {
    var K = [['K', 'क', 1, 1], ['M', 'ம', 3, 2], ['B', 'ব', 2, 2], ['G', 'ગ', 0, 1]], q = g.loop(8, .1) * 4, n = Math.floor(q), k = K[n], u = q - n, down = g.ease(u * 7) * g.ease((.45 - u) * 7), r, c, x, y;
    g.box(0, .42, 1.76, .92, .12, { w: .045, fill: .05 });
    for (r = 0; r < 3; r++) for (c = 0; c < 5 - (r === 2); c++) { x = -.64 + c * .32 + (r === 2 ? .16 : 0); y = .15 + r * .27; if (r === k[3] && c === k[2]) { g.box(x, y + .02 * down, .27, .22, .05, { hi: 1, fill: .15 + .5 * down }).text(k[0], x, y + .02 * down, .19, { hi: 1 }); var kx = x, ky = y; } else g.box(x, y, .25, .2, .05, { a: .5, fill: .06 }); }
    var v = g.ease(u * 3 - .5), a = v * g.ease((1 - u) * 9); g.text(k[1], g.mix(kx, 0, v), g.mix(ky, -.5, v), g.mix(.2, .82, v), { hi: 1, a: a }); g.line(-.55, -.14, .55, -.14, { a: .4 });
  }
});
/* Word Unscrambler: four mixed-up letters fly one after the other into their places and make a word. */
EDU_ART.add({
  'word-unscrambler': function (g) {
    var u = g.loop(8), L = 'STAR', FROM = [[.62, -.56, .3], [-.62, -.42, -.28], [.2, -.28, -.16], [-.22, -.58, .2]], i, back = g.ease((u - .88) / .12), all = g.ease((u - .56) * 9) * (1 - back);
    for (i = 0; i < 4; i++) g.box(-.66 + i * .44, .46, .38, .46, .07, { a: .38, w: .03 });                       /* the four places */
    for (i = 0; i < 4; i++) {
      var k = g.ease((u - .06 - i * .11) / .13) * (1 - back), x = g.mix(FROM[i][0], -.66 + i * .44, k), y = g.mix(FROM[i][1] + .035 * Math.sin(g.t * 1.6 + i * 1.7) * (1 - k), .46, k) - .1 * Math.sin(k * Math.PI), on = k > .5;
      g.at(x, y, FROM[i][2] * (1 - k), 1 + .06 * all, function () { g.box(0, 0, .38, .46, .07, { w: .045, fill: on ? .3 : .12, hi: on }).text(L[i], 0, .01, .34, { hi: on }); });
    }
    if (all > .02) for (i = 0; i < 5; i++) { var a = -2.6 + i * .52; g.line(Math.cos(a) * .3 * 2, .02 + Math.sin(a) * .16, Math.cos(a) * .3 * 2.35, .02 + Math.sin(a) * .34, { hi: 1, w: .035, a: all }); }
    g.line(-.86, .84, g.mix(-.86, .86, all), .84, { hi: 1, w: .045, a: all });
  }
});
