/* The drawings of the tools in "team". What g can do: shared/art.js. */
EDU_ART.add({
  'find-the-spy': function (g) {
    var P = [[-.54, -.44], [0, -.44], [.5, -.42], [-.54, .46], [0, .46], [.54, .46]], S = [2, 4, 0], s = g.steps(3, 3), u = g.ease(s[1] * 2.4), A = P[S[(s[0] + 2) % 3]], B = P[S[s[0]]], x = g.mix(A[0], B[0], u), y = g.mix(A[1], B[1], u) + Math.sin(3.14 * u) * .04, i;
    var man = function (p, o) { g.disc(p[0], p[1] - .1, .12, o).arc(p[0], p[1] + .27, .2, 3.3, 6.12, { w: .06, a: o.a }); };
    var spy = function (p) { man(p, { a: .9 }); g.at(p[0], p[1], 0, 1, function () { g.x.globalCompositeOperation = 'destination-out'; g.box(0, -.09, .26, .085, .03, { w: 0, fill: 1 }); g.x.globalCompositeOperation = g.light ? 'source-over' : 'lighter'; g.box(-.055, -.09, .085, .06, .025, { hi: 1, w: 0, fill: 1 }).box(.055, -.09, .085, .06, .025, { hi: 1, w: 0, fill: 1 }).line(-.19, -.17, .19, -.17, { hi: 1, w: .035 }).poly(-.1, -.19, -.075, -.28, .075, -.28, .1, -.19, { hi: 1, w: .025, fill: 1 }); }); };
    for (i = 0; i < 6; i++) man(P[i], { a: .8 }); g.x.save(); g.x.beginPath(); g.x.arc(x, y, .37, 0, 6.2832); g.x.clip(); g.x.clearRect(-1, -1, 2, 2);
    g.at(x, y, 0, 1.2, function () { g.x.translate(-x, -y); for (i = 0; i < 6; i++) if (i === 2) spy(P[i]); else man(P[i], { a: .9 }); }); g.x.restore();
    g.ring(x, y, .37, { hi: 1, w: .05 }).line(x + .27, y + .27, x + .35, y + .38, { hi: 1, w: .09 });
  },
  'secret-words': function (g) {
    var s = g.loop(7.5), a = g.ease((1 - s) * 9), W = [6, 13, 16], O = [2, 9, 20, 23], i, say = g.ease(s * 9) * a;
    g.box(0, -.63, 1.02, .46, .16, { w: .045, fill: .1 }).poly(-.12, -.4, .08, -.4, -.1, -.26, { w: .04, fill: .4 });
    g.ring(-.27, -.63, .1, { hi: 1, w: .045, a: say }).line(-.17, -.63, .1, -.63, .1, -.54, { hi: 1, w: .045, a: say }).line(.02, -.63, .02, -.56, { hi: 1, w: .045, a: say }).text('3', .33, -.63, .34, { hi: 1, a: say });
    for (i = 0; i < 25; i++) { var x = (i % 5 - 2) * .355, y = -.1 + Math.floor(i / 5) * .225, k = W.indexOf(i), v = k < 0 ? 0 : g.ease((s - .16 - k * .13) * 9) * a; g.at(x, y, 0, 1, function () { g.x.scale(1, Math.abs(1 - 2 * v) * .96 + .04); if (v > .5) g.box(0, 0, .32, .185, .05, { hi: 1, w: .03, fill: .85 }); else { g.box(0, 0, .31, .175, .05, { w: .025, fill: O.indexOf(i) < 0 ? .08 : .5 }); g.line(-.08, 0, .08, 0, { w: .028, a: .6 }); } }); }
  },
  'team-bingo': function (g) {
    var u = g.loop(8), a = g.ease((1 - u) * 10), i, r, c;
    var M = [[2, 0], [0, 0], [1, 1], [2, 2], [3, 3], [0, 2]], C = function (n) { return (n - 1.5) * .34; }, win = g.ease((u - .26) * 7) * a;
    g.at(-.1, .05, -.2, 1, function () { g.box(0, 0, 1.38, 1.38, .1, { w: .03, a: .35 }); }); g.at(.1, .05, .16, 1, function () { g.box(0, 0, 1.38, 1.38, .1, { w: .03, a: .35 }); });
    g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.box(0, .02, 1.5, 1.5, .1, { w: 0, fill: 1 }); g.x.restore(); g.box(0, .02, 1.48, 1.48, .1, { w: .05, fill: .06 });
    for (r = 0; r < 4; r++) for (c = 0; c < 4; c++) g.box(C(c), .02 + C(r), .29, .29, .05, { w: .025, a: .7, fill: .08 });
    M.forEach(function (m, k) { var v = g.ease((u - (k < 5 ? .01 + k * .045 : .6)) * 14), x = C(m[0]), y = .02 + C(m[1]), diag = m[0] === m[1]; if (v > 0) { g.box(x, y, .29, .29, .05, { w: 0, fill: (.28 + (diag ? win * .22 : 0)) * v, a: a }); g.trace([x - .08, y + .005, x - .02, y + .07, x + .1, y - .075], v, { hi: 1, w: .05, a: a }); } });
    if (win > 0) { g.trace([-.64, -.62, .64, .66], g.ease((u - .26) * 8), { hi: 1, w: .045, a: a }); for (i = 0; i < 8; i++) { var q = g.ease((u - .36) * 4), z = i * .785 + .39; g.disc(Math.cos(z) * (.55 + q * .3), Math.sin(z) * (.55 + q * .3), .03, { hi: 1, a: Math.sin(3.14 * q) }); } }
  },
  'team-race': function (g) {
    var u = g.loop(9), a = Math.min(1, u * 12, (1 - u) * 12), n = Math.min(3, Math.floor(u * 4)), v = u * 4 - n, go = g.ease(v * 2 - .7), T = [[0, .3, .52, .8, 1], [0, .16, .5, .62, .8], [0, .22, .3, .55, .66]], i, k;
    g.ring(-.55, -.55, .29, { w: .05, fill: .06 }).line(-.55, -.84, -.55, -.9, { w: .07 }).line(-.33, -.76, -.28, -.81, { w: .05 }); for (k = 0; k < 4; k++) g.line(-.55 + Math.cos(k * 1.571) * .22, -.55 + Math.sin(k * 1.571) * .22, -.55 + Math.cos(k * 1.571) * .25, -.55 + Math.sin(k * 1.571) * .25, { w: .03 }); g.x.beginPath(); g.x.moveTo(-.55, -.55); g.x.arc(-.55, -.55, .2, -1.571, -1.571 + 6.283 * v); g.x.closePath(); g.done({ hi: 1, w: .02, fill: .5, a: g.ease((1 - v) * 8) });
    var Q = [['7+5', '12'], ['9–4', '5'], ['6×3', '18'], ['8÷2', '4']][n], ok = g.ease(v * 7 - 2.4); g.box(.33, -.55, .98, .5, .12, { w: .045, fill: .08 }).text(Q[0], .33, -.55, .34, { hi: 1, a: a * (1 - g.ease(v * 7 - 1.4)) * g.ease(v * 9) }).text(Q[1], .33, -.55, .4, { hi: 1, a: a * ok * g.ease((1 - v) * 9) });
    for (i = 0; i < 10; i++) g.box(.76 + (i % 2) * .09, -.055 + i * .1, .09, .1, 0, { w: 0, fill: .9 }); g.line(-.86, -.12, .9, -.12, { w: .03, a: .6 }).line(-.86, .22, .72, .22, { w: .025, a: .4, dash: [.08, .08] }).line(-.86, .56, .72, .56, { w: .025, a: .4, dash: [.08, .08] }).line(-.86, .9, .9, .9, { w: .03, a: .6 });
    T.forEach(function (t, r) { var x = -.76 + g.mix(t[n], t[n + 1], go) * 1.26, y = .07 + r * .34; for (k = 0; k < 3; k++) g.disc(x + k * .16, y - .06, .054, { hi: r === 0, a: a }).arc(x + k * .16, y + .115, .08, 3.2, 6.22, { hi: r === 0, a: a, w: .045 }); if (go > 0 && go < 1) g.line(x - .22, y, x - .1, y, { w: .03, a: a * Math.sin(3.14 * go), hi: r === 0 }); });
  },
 'team-activities': function (g) {
    /* two people hand up cups in turn: together they build one tower, and at the end it shines */
    var u = g.loop(8), a = Math.min(1, u * 14, (1 - u) * 14), n = 6, S = [[-.27, .58], [0, .58], [.27, .58], [-.135, .22], [.135, .22], [0, -.14]], i, w = u * 7.6, now = Math.floor(w);
    var cup = function (x, y, o) { g.poly(x - .08, y - .15, x + .08, y - .15, x + .12, y + .15, x - .12, y + .15, o); };
    var busy = function (side) { return now < n && (now % 2 ? 1 : -1) === side ? Math.sin(3.14 * Math.min(1, (w - now) * 1.4 + .12)) : 0; };
    var man = function (side) { var x = side * .62, up = Math.max(0, busy(side)); g.disc(x, -.2, .15, { a: .95 }).arc(x, .3, .23, 3.14, 6.28, { w: .065 }).line(x - .23, .3, x - .23, .78, { w: .065 }).line(x + .23, .3, x + .23, .78, { w: .065 }); g.line(x - side * .1, .22, x - side * .26, g.mix(.42, -.14, up), { hi: 1, w: .06 }); };
    man(-1); man(1); g.line(-.42, .78, .42, .78, { w: .05, a: .8 });
    for (i = 0; i < n; i++) { var k = g.ease((w - i) * 1.4), side = i % 2 ? 1 : -1; if (w <= i) continue; cup(g.mix(side * .4, S[i][0], k), g.mix(-.25, S[i][1], k) - Math.sin(3.14 * k) * .2, { hi: k < 1 ? 1 : 0, w: .045, fill: .2, a: a }); }
    var s = g.ease((u - .78) * 9) * a; if (s > 0) for (i = 0; i < 7; i++) { var q = 3.46 + i * .42; g.line(Math.cos(q) * .3, -.2 + Math.sin(q) * .3, Math.cos(q) * (.32 + .2 * s), -.2 + Math.sin(q) * (.32 + .2 * s), { hi: 1, w: .045, a: s }); }
  },
 'talk-and-fix': function (g) {
    /* one sees the machine, the other has the book: words go over and come back, and the loose wire goes in */
    var u = g.loop(8), out = g.ease((1 - u) * 9), ask = g.ease(u * 7 - .2) * g.ease((.44 - u) * 12), say = g.ease((u - .42) * 9) * g.ease((.72 - u) * 12), fix = g.ease((u - .7) * 7) * out, i, turn = fix > .95 ? g.t * 1.4 : 0;
    /* the machine */
    g.box(-.47, .36, .82, .98, .1, { w: .05, fill: .08 }).box(-.47, .08, .5, .2, .05, { w: .03, fill: fix * .5 });
    g.disc(-.56, .08, .035, { hi: 1, a: .25 + fix * .75 }).disc(-.38, .08, .035, { hi: 1, a: .25 + fix * .75 });
    g.line(-.8, .4, -.14, .4, { w: .04 }).line(-.8, .72, -.14, .72, { w: .04 });
    g.line(-.8, .56, -.58, .56, { w: .05 }).line(-.36, .56, -.14, .56, { w: .05 });
    g.at(-.47, .56 + (1 - fix) * .13, (1 - fix) * .55, 1, function () { g.line(-.11, 0, .11, 0, { hi: 1, w: .07 }); });
    for (i = 0; i < 6; i++) g.line(-.47 + Math.cos(turn + i * 1.047) * .06, -.26 + Math.sin(turn + i * 1.047) * .06, -.47 + Math.cos(turn + i * 1.047) * .13, -.26 + Math.sin(turn + i * 1.047) * .13, { hi: 1, w: .04, a: fix });
    /* the book */
    g.poly(.46, .24, .12, .14, .12, .74, .46, .84, { w: .045, fill: .08 }).poly(.46, .24, .8, .14, .8, .74, .46, .84, { w: .045, fill: .08 });
    g.ring(.29, .36, .065, { w: .035, hi: 1, a: .35 + .65 * say }).line(.2, .56, .38, .61, { w: .03, a: .6 }).line(.55, .37, .73, .32, { w: .03, a: .6 }).line(.55, .52, .73, .47, { w: .05, hi: 1, a: .35 + .65 * say }).line(.55, .67, .73, .62, { w: .03, a: .6 });
    /* the words */
    var bubble = function (x, d, a) { if (a <= .02) return; g.box(x, -.62, .74, .42, .15, { w: .045, fill: .14, a: a }).poly(x + d * .1, -.41, x + d * .28, -.41, x + d * .27, -.24, { w: .03, fill: .4, a: a }); };
    bubble(-.42, -1, ask); g.ring(-.42, -.62, .1, { hi: 1, w: .05, a: ask });
    bubble(.42, 1, say); g.trace([.22, -.62, .6, -.62], g.ease((u - .47) * 8), { hi: 1, w: .06, a: say }); g.line(.48, -.72, .6, -.62, .48, -.52, { hi: 1, w: .06, a: say * g.ease((u - .54) * 12) });
  },
 'team-survival': function (g) {
    var u = g.loop(6), k = u < .22 ? 0 : u < .58 ? g.ease((u - .22) / .36) : u < .88 ? 1 : 1 - g.ease((u - .88) / .12), aim = -.8, own = [1.35, 2.75, -2.5], p = [[-.68, -.42], [0, -.72], [.68, -.42]], i, a, sway = Math.sin(g.loop(3) * 2 * Math.PI) * .12 * (1 - k);
    g.ring(0, .26, .56, { w: .05, fill: .08 }); g.ring(0, .26, .44, { w: .02, a: .4 });
    g.poly(-.07, -.2, .07, -.2, 0, -.36, { w: .03, fill: .9 });
    for (i = 0; i < 3; i++) {
      a = own[i] + (aim - own[i]) * k + sway * (i - 1);
      g.at(0, .26, a, 1, function () { g.poly(.4, 0, 0, .1, 0, -.1, { hi: 1, w: .025, a: .45 + .55 * k, fill: .3 + .6 * k }); g.poly(-.4, 0, 0, .1, 0, -.1, { w: .025, a: .5 }); });
      g.disc(p[i][0], p[i][1] - .1, .085, { hi: k > .95 ? 1 : 0 }); g.arc(p[i][0], p[i][1] + .2, .16, Math.PI * 1.08, Math.PI * 1.92, { w: .045 });
    }
    g.disc(0, .26, .045, {});
  },
 'same-wave': function (g) {
    /* ten steps that light up one after another to the secret one, while two people on both sides send the same wave */
    var goals = [7, 4, 9], s = g.steps(3, 3), n = goals[s[0]], u = g.ease(Math.min(1, s[1] * 1.7)), lit = Math.round(u * n), i, x, h, r;
    for (i = 1; i <= 10; i++) { x = -.945 + i * .1718; h = .14 + i * .052; g.box(x, .84 - h / 2, .125, h, .03, i <= lit ? { hi: i === n ? 1 : 0, fill: i === n ? 1 : .35, w: .03 } : { a: .45, w: .025 }); }
    g.disc(-.6, -.42, .13, {}).arc(-.6, -.02, .23, 3.3, 6.12, { w: .05 });
    g.disc(.6, -.42, .13, {}).arc(.6, -.02, .23, 3.3, 6.12, { w: .05 });
    for (i = 0; i < 3; i++) { r = .13 + ((g.t / 3 + i / 3) % 1) * .3; var a = .95 * (1 - (r - .13) / .32); g.arc(-.34, -.44, r, -.75, .75, { hi: 1, w: .035, a: a }).arc(.34, -.44, r, 2.39, 3.89, { hi: 1, w: .035, a: a }); }
  }
});
