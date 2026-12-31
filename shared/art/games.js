/* The drawings of the tools in "games". What g can do: shared/art.js. */
EDU_ART.add({
  'bangle-sort': function (g) {
    var u = g.loop(8), f = Math.min(1, u * 12, (1 - u) * 12), X = [-.6, 0, .6], Y = function (n) { return .6 - n * .2; };
    var ring = function (x, y, k) { if (k) g.oval(x, y, .25, .085, { hi: 1, w: .055, fill: .5, a: f }); else g.oval(x, y, .25, .085, { w: .045, a: f }); };
    var fly = function (a, n, b, m, s, e, k) { var v = Math.max(0, Math.min(1, (u - s) / (e - s))), up = g.ease(v * 3), over = g.ease(v * 3 - 1), down = g.ease(v * 3 - 2); ring(g.mix(X[a], X[b], over), g.mix(g.mix(Y(n), -.68, up), Y(m), down), k); };
    X.forEach(function (x) { g.line(x, -.42, x, .76, { a: .55, w: .04 }).line(x - .24, .8, x + .24, .8, { w: .06 }); });
    [0, 1, 2].forEach(function (i) { ring(X[0], Y(i), 1); ring(X[1], Y(i), 0); }); ring(X[2], Y(0), 0);
    fly(0, 3, 1, 3, .1, .46, 0); fly(2, 1, 0, 3, .5, .84, 1);
  },
  'bee-garden': function (g) {
    var N = [1, 2, 0, 1, 0, 2, 1, 1, 1], order = [6, 3, 0, 7, 8, 1, 5], u = g.loop(9), i;
    var bee = function (x, y) { var q = g.wave(1.8) * .05; g.at(x, y, -.2, 1, function () { g.oval(-.07, -.13, .075, .11 + q, { w: .028 }).oval(.07, -.13, .075, .11 + q, { w: .028 }).oval(-.02, .07, .185, .12, { hi: 1, w: .02, fill: 1 }).disc(.17, .04, .075, { hi: 1 }).line(.2, -.02, .24, -.1, { hi: 1, w: .022 });
      g.x.globalCompositeOperation = 'destination-out'; g.x.globalAlpha = 1; g.x.lineWidth = .045; [-.1, .02].forEach(function (d) { g.path([d, -.04, d, .18]); g.x.stroke(); }); }); };
    for (i = 0; i < 9; i++) {
      var x = (i % 3 - 1) * .6, y = (Math.floor(i / 3) - 1) * .6, k = order.indexOf(i), o = k < 0 ? 0 : g.ease((u - .04 - k * .075) * 14) * g.ease((.97 - u) * 14);
      g.box(x, y, .53, .53, .1, { w: .035, a: 1 - o * .6, fill: .3 * (1 - o) }); if (k >= 0) g.text(String(N[i]), x, y, .36, { hi: 1, a: o });
    }
    bee(0, 0); bee(.6, -.6);
  },
  'brain-puzzles': function (g) {
    var u = g.loop(7), f = Math.min(1, u * 12, (1 - u) * 12), C = function (i) { return -.645 + i * .43; }, i;
    var tile = function (n, c, r, o) { var s = o.s || 1; if (o.a === 0) return; g.box(C(c), C(r), .37 * s, .37 * s, .07, { hi: o.hi, a: o.a, w: .03, fill: o.hi ? .22 : .12 }).text(String(n), C(c), C(r), n > 9 ? .22 : .27, { hi: o.hi, a: o.a }); };
    g.box(0, 0, 1.78, 1.78, .12, { w: .035 }); for (i = 0; i < 16; i++) g.box(C(i % 4), C(i >> 2), .37, .37, .07, { w: 0, fill: .07 });
    tile(4, 0, 0, { a: .75 }); tile(16, 1, 0, { a: .75 }); tile(32, 0, 2, { a: .75 }); tile(2, 1, 2, { a: .75 }); tile(4, 2, 2, { a: .75 }); tile(8, 0, 3, { a: .75 });
    var s = u < .12 ? 0 : u < .36 ? 1 : u < .6 ? 2 : 3, v = s ? g.ease((u - [0, .12, .36, .6][s]) * 9) : 0, row = [[], [2, 2, 4, 8], [4, 4, 8], [8, 8]][s], pop = 1 + .16 * Math.sin(3.14 * g.ease((u - [0, .2, .44, .68][s]) * 14));
    if (!s) [2, 2, 4, 8].forEach(function (n, k) { tile(n, k, 1, { hi: 1, a: f }); });
    else if (v < 1) row.forEach(function (n, k) { tile(n, k ? k - v : 0, 1, { hi: 1, a: k ? 1 : 1 - v }); });
    else [[], [4, 4, 8], [8, 8], [16]][s].forEach(function (n, k) { tile(n, k, 1, { hi: 1, a: f, s: k ? 1 : pop }); });
  },
  'carrom': function (g) {
    var u = g.loop(6), f = Math.min(1, u * 10, (1 - u) * 10), shot = Math.max(0, Math.min(1, (u - .24) / .12)), go = 1 - Math.pow(1 - Math.max(0, Math.min(1, (u - .36) / .26)), 2), sink = g.ease((u - .56) * 14), i;
    g.box(0, 0, 1.8, 1.8, .1, { w: .06 }).ring(0, -.1, .2, { a: .4, w: .02 }); for (i = 0; i < 4; i++) g.ring(i & 1 ? .74 : -.74, i & 2 ? .74 : -.74, .13, { w: .035, fill: .25 });
    g.at(0, 0, 0, 1, function () { for (var k = 0; k < 4; k++) { g.line(-.45, .6, .45, .6, { a: .45, w: .025 }).disc(-.5, .6, .035, { a: .6 }).disc(.5, .6, .035, { a: .6 }); g.x.rotate(1.5708); } });
    [[-.42, -.12], [-.28, -.42], [.02, -.52], [.5, .1], [-.38, .22]].forEach(function (p, k) { g.ring(p[0], p[1], .09, { w: .03, fill: k % 2 ? .55 : .12 }); });
    g.ring(g.mix(.25, .74, go), g.mix(-.2, -.74, go), .09 * (1 - sink * .5), { hi: 1, w: .035, fill: .8, a: f * (1 - sink) });
    var sx = shot < 1 ? g.mix(-.15, .1, shot) : g.mix(.1, -.05, go), sy = shot < 1 ? g.mix(.6, -.04, shot) : g.mix(-.04, -.17, go);
    if (!shot) g.line(-.12, .5, g.mix(-.12, .09, g.ease(u * 6)), g.mix(.5, 0, g.ease(u * 6)), { hi: 1, dash: [.05, .07], a: f * .8, w: .022 });
    g.ring(sx, sy, .135, { hi: 1, w: .04, fill: .15, a: f }).ring(sx, sy, .06, { hi: 1, w: .02, a: f });
  },
  'chess': function (g) {
    var M = function (c, r) { var k = .29 + r * .036; return [(c - 2) * k * 1.02, -.16 + r * (.19 + r * .015)]; }, c, r, u = g.loop(6), b = u < .5 ? g.ease((u - .08) * 4) : 1 - g.ease((u - .58) * 4), A = M(1.5, 3.5), B = M(2.5, 1.5), hop = Math.sin(3.1416 * b);
    for (c = 0; c < 4; c++) for (r = 0; r < 4; r++) { var q = M(c, r).concat(M(c + 1, r), M(c + 1, r + 1), M(c, r + 1)), to = c === 2 && r === 1 || c === 1 && r === 3; g.poly(q, { w: .022, a: to ? 1 : .55, hi: to, fill: (c + r) % 2 ? .32 : .03 }); }
    var m = M(1.5, 1.5); g.line(A[0], A[1], m[0], m[1], B[0], B[1], { hi: 1, dash: [.05, .07], w: .025, a: .8 });
    var s = g.mix(1.2, 1, b), x = g.mix(A[0], B[0], b), y = g.mix(A[1], B[1], b) + .04 - hop * .22;
    g.at(x, y, 0, s, function () { var K = [-.25, 0, .25, 0, .22, -.11, .15, -.14, .22, -.36, .19, -.6, .08, -.77, -.02, -.82, -.04, -.92, -.11, -.8, -.2, -.7, -.33, -.5, -.29, -.41, -.2, -.42, -.07, -.5, -.05, -.42, -.17, -.28, -.17, -.14, -.22, -.11];
      g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.path(K, true); g.x.globalAlpha = 1; g.x.fill(); g.x.restore(); g.poly(K, { hi: 1, w: .04, fill: .28 }).line(-.17, -.14, .15, -.14, { hi: 1, w: .03 }).disc(-.12, -.64, .028, { hi: 1 }).line(.09, -.66, .12, -.48, .1, -.32, { w: .025 }); });
  },
  'colouring-book': function (g) {
    var u = g.loop(9), n = Math.min(5, Math.floor(u * 7)), v = u * 7 - n, gone = Math.min(1, (1 - u) * 10), i, k, cx = .06, cy = -.2, rx = .6, ry = .4;
    var Y = function (x) { return ry * Math.sqrt(Math.max(0, 1 - Math.pow((x - cx) / rx, 2))); };
    var slice = function (a, b) { var p = [], j, x; for (j = 0; j <= 12; j++) { x = a + (b - a) * j / 12; p.push(x, cy - Y(x)); } for (j = 12; j >= 0; j--) { x = a + (b - a) * j / 12; p.push(x, cy + Y(x)); } return p; };
    var PART = [
      { p: [-.5, cy, -.86, cy - .36, -.76, cy, -.86, cy + .36], x: -.7, y: cy, c: 0 },
      { p: slice(cx - rx, -.2), x: -.32, y: cy, c: 1 },
      { p: slice(-.2, .16), x: -.02, y: cy + .06, c: 2 },
      { p: slice(.16, cx + rx), x: .36, y: cy + .16, c: 1 },
      { p: [-.24, cy - .345, -.21, -.68, -.12, -.79, 0, -.84, .1, -.85, .14, -.8, .15, -.7, .2, -.6, .3, cy - .365], x: .02, y: -.7, c: 0 }], LOOK = [{ a: .95 }, { a: .5 }, { hi: 1, a: .95 }];
    PART.forEach(function (q, k) {                                                    /* the colour spreads from where the crayon stands */
      var r = k < n ? 1 : k === n ? g.ease((v - .35) * 1.9) : 0; if (r <= 0) return; g.x.save(); g.path(q.p, true); g.x.clip(); g.ring(q.x, q.y, r * .9, { w: .001, fill: LOOK[q.c].a * gone, hi: LOOK[q.c].hi }); g.x.restore();
    });
    PART.forEach(function (q) { g.poly(q.p, { w: .04 }); });
    g.disc(.42, -.3, .05, { hi: 1 }).arc(.47, -.12, .1, .5, 1.9, { w: .035 });
    for (i = 0; i < 2; i++) { k = g.loop(5, i * .5); g.ring(.8 + .03 * Math.sin(k * 9), g.mix(-.3, -.82, k), .035 + .02 * k, { w: .025, a: Math.sin(k * 3.14) }); }
    for (i = 0; i < 3; i++) { var on = n < 5 && PART[n].c === i; g.ring(-.6 + i * .46, .66, on ? .15 : .12, { w: .035, fill: LOOK[i].a, hi: LOOK[i].hi }); if (on) g.ring(-.6 + i * .46, .66, .21, { w: .025, hi: 1 }); }
    var A = PART[Math.max(0, Math.min(4, n - 1))], B = PART[Math.min(4, n)], m = n === 0 ? 1 : g.ease(v * 3), x = g.mix(A.x, B.x, m), y = g.mix(A.y, B.y, m) + .02 * Math.sin(g.t * 7);   /* the crayon, its tip on the part */
    if (n === 5) { m = g.ease(v * 1.4); x = g.mix(PART[4].x, .4, m); y = g.mix(PART[4].y, .3, m); }
    if (n === 0) { m = g.ease(v * 3); x = g.mix(.4, B.x, m); y = g.mix(.3, B.y, m); }
    g.at(x, y, -.62, 1, function () { g.poly(0, 0, -.07, .15, -.07, .52, .07, .52, .07, .15, { w: .035, hi: 1, fill: .3 }).line(-.07, .15, .07, .15, { w: .03, hi: 1 }).line(-.07, .42, .07, .42, { w: .025, hi: 1 }); });
  },
  'four-baskets': function (g) {
    var s = g.steps(4, 1.7), f = Math.min(1, g.loop(6.8) * 14, (1 - g.loop(6.8)) * 14), i, k, P = [[-.48, -.42], [.48, -.42], [-.48, .68], [.48, .68]];
    var sign = function (n, x, y, r, o) { if (n === 0) g.ring(x, y, r, o); else if (n === 1) g.box(x, y, r * 1.8, r * 1.8, .02, o); else if (n === 2) g.poly(x, y - r * 1.1, x + r * 1.1, y + r * .8, x - r * 1.1, y + r * .8, o); else g.poly(x, y - r * 1.25, x + r * 1.05, y, x, y + r * 1.25, x - r * 1.05, y, o); };
    for (i = 0; i < 4; i++) { var x = P[i][0], y = P[i][1]; g.poly(x - .38, y - .2, x + .38, y - .2, x + .28, y + .2, x - .28, y + .2, { w: .04, fill: .14 }).line(x - .32, y, x + .32, y, { a: .5, w: .022 }); [-.15, 0, .15].forEach(function (d) { g.line(x + d * 1.2, y - .2, x + d * .9, y + .2, { a: .5, w: .022 }); });
      for (k = 0; k < 3; k++) sign(i, x - .28 + k * .185, y - .32, .075, { w: .035, fill: .3 });
      var v = i < s[0] ? 1 : i > s[0] ? 0 : g.ease(s[1] * 1.9 - .8), done = i < s[0] || v === 1; if (i <= s[0]) sign(i, g.mix(0, x + .275, v), g.mix(.08, y - .32, v) - Math.sin(3.14 * v) * .12, g.mix(.17, .075, v), { hi: 1, w: .035, fill: .6, a: (done ? 1 : g.ease(s[1] * 8)) * f }); }
  },
  'fruit-merge': function (g) {
    var u = g.loop(5.2), f = Math.min(1, (1 - u) * 12), d = Math.max(0, Math.min(1, (u - .14) / .3)), fall = d * d, m = g.ease((u - .53) * 9), i;
    var fruit = function (x, y, r, o) { g.ring(x, y, r, o).line(x, y - r, x + r * .15, y - r * 1.35, { hi: o.hi, a: o.a, w: .03 }).oval(x + r * .42, y - r * 1.3, r * .27, r * .13, { hi: o.hi, a: o.a, w: .022, fill: .6 }); };
    g.line(-.82, -.42, -.76, .84, .76, .84, .82, -.42, { w: .05 });
    g.ring(.27, .37, .43, { w: .045, fill: .12 }); [-.24, 0, .24].forEach(function (k) { g.curve(function (v) { var a = (v - .5) * 2.5; return [.27 + k * 1.25 * Math.cos(a) + Math.sin(a * 3) * .02, .37 + .4 * Math.sin(a)]; }, { a: .6, w: .035 }, 16); });
    g.ring(.6, -.08, .11, { w: .035, fill: .5 });
    var o = { hi: 1, w: .04, fill: .3, a: f * Math.min(1, u * 12) }; if (m < 1) { fruit(-.46, g.mix(.6, .52, m), .2, { hi: 1, w: .04, fill: .3, a: o.a * (1 - m) }); fruit(-.46, g.mix(g.mix(-.62, .2, fall), .5, m), .2, { hi: 1, w: .04, fill: .3, a: o.a * (1 - m) }); }
    if (m > 0) { fruit(-.45, .53, g.mix(.2, .275, m) + Math.sin(3.14 * Math.min(1, (u - .53) * 5)) * .03, { hi: 1, w: .045, fill: .3, a: m * f }); for (i = 0; i < 6; i++) { var a = i * 1.047 - 1.57, q = g.ease((u - .56) * 5); g.disc(-.45 + Math.cos(a) * (.3 + q * .16), .45 + Math.sin(a) * (.3 + q * .16), .025, { hi: 1, a: Math.sin(3.14 * q) }); } }
  },
  'picture-logic': function (g) {
    var R = ['01010', '11111', '11111', '01110', '00100'], side = ['1 1', '5', '5', '3', '1'], top = ['2', '4', '4', '4', '2'], u = g.loop(8), out = g.ease((1 - u) * 8), n = 0, r, c, now = Math.min(16, Math.floor(u * 2.2 * 17)), row = -1;
    for (r = 0; r < 5; r++) for (c = 0; c < 5; c++) { var x = -.36 + c * .28, y = -.36 + r * .28; g.box(x, y, .25, .25, .04, { w: .022, a: .5, fill: .04 }); if (R[r][c] === '1') { var v = g.ease(u * 2.2 * 17 - n) * out; if (n === now) row = r; if (v > 0) g.box(x, y, .25 * v, .25 * v, .04, { hi: 1, w: .03, fill: .65, a: out }); n++; } }
    side.forEach(function (s, i) { g.text(s, -.7, -.36 + i * .28, .22, { hi: i === row, a: i === row ? 1 : .8 }); }); top.forEach(function (s, i) { g.text(s, -.36 + i * .28, -.7, .22, { a: .8 }); });
  },
  'indian-board-games': function (g) {
    var L = [-.8, -.27, .27, .8], pt = function (i, y) { return [L[i] * (y + .86) / 1.7, y]; }, H = [-.28, .1, .46], u = g.loop(6), f = Math.min(1, u * 10, (1 - u) * 10), v = g.ease((u - .22) * 3), a = pt(2, H[0]), b = pt(2, H[2]), z = pt(2, H[1]), hop = Math.sin(3.1416 * v);
    L.forEach(function (x) { g.line(0, -.86, x, .84, { w: .03 }); }); H.forEach(function (y) { g.line(-.8, y, .8, y, { w: .03 }); }); g.line(-.8, H[0], -.8, H[2], { w: .03 }).line(.8, H[0], .8, H[2], { w: .03 }).line(-.8, .84, .8, .84, { w: .03 });
    var goat = function (p, o) { if (o <= 0) return; g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.x.globalAlpha = o; g.x.beginPath(); g.x.arc(p[0], p[1], .1, 0, 6.3); g.x.fill(); g.x.restore(); g.ring(p[0], p[1], .1, { w: .032, fill: .2, a: o }).disc(p[0], p[1], .045, { a: o }); };
    goat(pt(0, H[1]), 1); goat(pt(1, H[2]), 1); goat([.8, H[1]], 1); goat(pt(0, .8), 1); goat(pt(2, .8), 1); goat([-.8, H[0]], 1); goat(z, u < .3 ? f : Math.max(0, 1 - g.ease((u - .36) * 6)));
    var x = g.mix(a[0], b[0], v), y = g.mix(a[1], b[1], v), s = 1 + hop * .4; g.at(x, y, 0, s, function () { g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.x.globalAlpha = f; g.x.beginPath(); g.x.arc(0, 0, .15, 0, 6.3); g.x.fill(); g.x.restore();
      g.ring(0, 0, .15, { hi: 1, w: .035, fill: .3, a: f }).disc(-.12, -.13, .045, { hi: 1, a: f }).disc(.12, -.13, .045, { hi: 1, a: f }).disc(-.055, -.01, .02, { hi: 1, a: f }).disc(.055, -.01, .02, { hi: 1, a: f }).line(0, -.13, 0, -.07, { hi: 1, w: .022, a: f }).line(-.13, .04, -.08, .04, { hi: 1, w: .022, a: f }).line(.13, .04, .08, .04, { hi: 1, w: .022, a: f }).line(-.03, .07, .03, .07, { hi: 1, w: .025, a: f }); });
  },
  'kirana-shelves': function (g) {
    var u = g.loop(6), f = Math.min(1, u * 10), v = g.ease((u - .16) * 3), sold = g.ease((u - .62) * 6), back = g.ease((u - .88) * 9), i;
    var thing = function (k, x, y, o) { if (k === 0) g.box(x, y - .17, .3, .34, .08, o).box(x, y - .38, .22, .07, .02, o); else if (k === 1) g.poly(x - .08, y - .43, x + .08, y - .43, x + .08, y - .33, x + .13, y - .24, x + .13, y, x - .13, y, x - .13, y - .24, x - .08, y - .33, o); else g.poly(x - .15, y - .38, x - .1, y - .33, x - .05, y - .38, x, y - .33, x + .05, y - .38, x + .1, y - .33, x + .15, y - .38, x + .14, y, x - .14, y, o).disc(x, y - .16, .05, { a: o.a }); };
    g.line(-.88, -.9, .88, -.9, { w: .04 }); for (i = 0; i < 6; i++) g.arc(-.73 + i * .292, -.76, .146, 0, 3.1416, { w: .04, fill: i % 2 ? .4 : .05 }).line(-.876 + i * .292, -.9, -.876 + i * .292, -.76, { w: .03 }); g.line(.876, -.9, .876, -.76, { w: .03 });
    g.line(-.88, .1, .88, .1, { w: .05 }).line(-.88, .82, .88, .82, { w: .05 }).line(-.88, -.7, -.88, .9, { w: .03, a: .6 }).line(.88, -.7, .88, .9, { w: .03, a: .6 });
    var a = Math.max(1 - sold, back), up = back > 0 ? 0 : sold * .1, hot = { hi: 1, w: .04, fill: .3, a: a }; thing(0, -.55, .07 - up, hot); thing(0, 0, .07 - up, hot); thing(1, -.55, .79, { w: .035, fill: .15 }); thing(2, .55, .79, { w: .035, fill: .15 });
    if (u < .88) thing(0, g.mix(0, .55, v), g.mix(.79, .07, v) - up, { hi: 1, w: .04, fill: .3, a: f * (1 - sold) }); if (sold > 0 && sold < 1) for (i = 0; i < 6; i++) g.disc(-.7 + i * .28, -.05 - sold * .4 - g.rnd(i) * .15, .028, { hi: 1, a: Math.sin(3.14 * sold) });
  },
  'kite-tangle': function (g) {
    var K = [[.7, .72, .34, .72, .34, 0, .34, -1.6], [-.72, -.62, -.72, .22, -.2, .22, 1.6, .22], [-.4, -.24, -.4, -.68, -.05, -.68, 1.6, -.68], [.02, .5, .02, .76, -.42, .76, -1.6, .76]], len = [1.08, 1.36, .79, .7], u = g.loop(8.4), i;
    for (i = 0; i < 5; i++) for (var j = 0; j < 5; j++) g.disc(-.72 + i * .36, -.7 + j * .36, .014, { a: .35 });
    K.forEach(function (p, i) {
      var total = 0, k, q = [], v = Math.max(0, (u - .05 - i * .19) / .26), go = v * v * 2.3, back = .7 + i * .055, a = u > back ? g.ease((u - back) * 9) : 1; if (u > back) go = 0; for (k = 2; k < p.length; k += 2) total += Math.hypot(p[k] - p[k - 2], p[k + 1] - p[k - 1]);
      for (k = 0; k <= 16; k++) { var e = g.trace(p, (go + len[i] * k / 16) / total, null); q.push(e[0], e[1]); } var room = Math.min(1, Math.max(0, (.86 - Math.max(Math.abs(e[0]), Math.abs(e[1]))) * 9)), fly = go > 0;
      a *= u > back ? 1 : Math.min(1, Math.max(0, (.95 + len[i] - go) * 3)); g.clip(0, 0, 1.82, 1.82, function () { g.line(q, { w: .035, hi: fly, a: a }); if (room > 0) g.at(e[0], e[1], e[2], 1, function () { g.poly(-.15, 0, .02, -.14, .19, 0, .02, .14, { hi: fly, w: .035, fill: fly ? .5 : .25, a: a * room }).line(-.13, 0, .17, 0, { w: .02, hi: fly, a: a * room }).line(.02, -.12, .02, .12, { w: .02, hi: fly, a: a * room }); }); });
    });
  },
  'ludo': function (g) {
    var P = [[6, 13], [6, 12], [6, 11], [6, 10], [6, 9], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8]], u = g.loop(6.4), f = Math.min(1, u * 12, (1 - u) * 12), two = u > .5, v = two ? u * 2 - 1 : u * 2, C = function (n) { return (n - 7) * .118; }, i, k;
    g.box(0, 0, 1.77, 1.77, .06, { w: .045 }); for (i = 0; i < 4; i++) { var sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1; g.box(sx * .53, sy * .53, .7, .7, .06, { w: .035, fill: .08 }); if (i < 3) for (k = 0; k < 4; k++) g.ring(sx * .53 + (k & 1 ? .15 : -.15), sy * .53 + (k & 2 ? .15 : -.15), .085, { w: .03, fill: (k + i) % 3 ? .6 : 0 }); }
    for (k = 1; k < 6; k++) [-1, 1].forEach(function (s) { var d = s * (.177 + k * .118); g.line(-.177, d, .177, d, { a: .32, w: .016 }).line(d, -.177, d, .177, { a: .32, w: .016 }); }); [-.059, .059].forEach(function (d) { g.line(d, -.88, d, -.18, { a: .32, w: .016 }).line(d, .18, d, .88, { a: .32, w: .016 }).line(-.88, d, -.18, d, { a: .32, w: .016 }).line(.18, d, .88, d, { a: .32, w: .016 }); });
    g.box(0, 0, .354, .354, 0, { w: .03 }).line(-.177, -.177, .177, .177, { w: .025 }).line(-.177, .177, .177, -.177, { w: .025 });
    var roll = 1 - g.ease(v * 3.2), n = roll > .35 ? [6, 3, 1, 2][Math.floor(v * 24) % 4] : two ? 5 : 4, spot = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n];
    g.at(.53, .53 - Math.abs(Math.sin(roll * 6.3)) * .06, roll * 3.1416, 1, function () { g.box(0, 0, .5, .5, .1, { hi: 1, w: .045, fill: .12 }); spot.forEach(function (s) { g.disc((s % 3 - 1) * .14, (Math.floor(s / 3) - 1) * .14, .045, { hi: 1 }); }); });
    var h = Math.max(0, Math.min(1, (v - .38) / .5)) * (two ? 5 : 4) + (two ? 4 : 0), a = Math.min(8, Math.floor(h)), w = g.ease(h - a), x = C(g.mix(P[a][0], P[a + 1][0], w)), y = C(g.mix(P[a][1], P[a + 1][1], w)) - Math.sin(3.14 * w) * .06;
    g.disc(x, y, .085, { hi: 1, a: f }).ring(x, y, .12, { hi: 1, w: .025, a: f });
  },
  'memory-match': function (g) {
    var s = g.steps(3, 3.6), T = [[0, 4], [2, 3], [1, 5]][s[0]], i, kind = s[0];
    var pic = function (k) { if (k === 0) g.poly(0, -.22, .16, -.02, 0, .17, -.16, -.02, { hi: 1, w: .035, fill: .3 }).line(0, -.22, 0, .17, { hi: 1, w: .02 }).line(0, .17, .05, .22, -.03, .27, { hi: 1, w: .025 }); else if (k === 1) { for (var j = 0; j < 6; j++) g.at(0, 0, j * 1.047, 1, function () { g.oval(0, -.13, .055, .085, { hi: 1, w: .028, fill: .3 }); }); g.disc(0, 0, .045, { hi: 1 }); } else g.oval(-.03, 0, .14, .09, { hi: 1, w: .035, fill: .3 }).poly(.1, 0, .2, -.09, .2, .09, { hi: 1, w: .035, fill: .3 }).disc(-.1, -.02, .02, { hi: 1 }); };
    for (i = 0; i < 6; i++) { var k = T.indexOf(i), v = k < 0 ? 0 : g.ease((s[1] - .05 - k * .22) * 5) * g.ease((.98 - s[1]) * 5), turn = Math.cos(v * 3.1416), both = k < 0 ? 0 : g.ease((s[1] - .46) * 7) * g.ease((.85 - s[1]) * 7);
      g.at((i % 3 - 1) * .59, i < 3 ? -.44 : .44, 0, 1 + both * .07, function () { g.x.scale(Math.max(.04, Math.abs(turn)), 1); g.box(0, 0, .5, .76, .08, { w: .04, hi: turn < 0, fill: turn < 0 ? .06 : .2 }); if (turn >= 0) g.poly(0, -.25, .15, 0, 0, .25, -.15, 0, { w: .025, a: .7 }).disc(0, 0, .04, { a: .7 }); else pic(kind); }); }
  },
  'party-games': function (g) {
    var A = [[-.55, -.5, .55, -.5], [-.5, .12, .42, -.62], [-.3, -.62, .3, -.62], [-.5, -.1, .5, -.1]], s = g.steps(4, 1.5), v = g.ease(s[1] * 2.2 - .2), p = A[s[0]], q = A[(s[0] + 1) % 4], h = p.map(function (a, i) { return g.mix(a, q[i], v); }), lean = g.mix([0, .1, 0, -.1][s[0]], [.1, 0, -.1, 0][s[0]], v), O = { hi: 1, w: .075 };
    g.arc(0, -.02, .84, 2.5, 6.925, { a: .3, w: .05 }).arc(0, -.02, .84, 2.5, 2.5 + 4.425 * (1 - g.loop(6) * .999), { w: .05, a: Math.min(1, g.loop(6) * 14) });
    var limb = function (x, y, X, Y, side) { var mx = (x + X) / 2 + side * .06, my = (y + Y) / 2 + .1; g.line(x, y, mx, my, X, Y, O); };
    g.at(0, .1, lean, 1, function () { g.ring(0, -.55, .15, { hi: 1, w: .05, fill: .2 }).line(0, -.38, 0, .12, O); limb(0, -.27, h[0], h[1], -1); limb(0, -.27, h[2], h[3], 1); g.line(-.24, .56, -.14, .33, 0, .12, .14, .33, .24, .56, O); });
    [-.62, 0, .62].forEach(function (x, i) { g.arc(x, 1, .24, 3.5, 5.9, { w: .045, a: .8 }); g.disc(x, .72 - g.wave(3, i * .33) * .03, .09, { a: .9 }); }); g.text('?', -.62, .4, .3, { a: g.wave(3) }).text('?', .62, .4, .3, { a: g.wave(3, .5) });
  },
  'rangoli-maker': function (g) {
    var u = g.loop(9), v = Math.min(1, u * 2.7), a = Math.min(1, (1 - u) * 9), i, k, one = [], two = [], n = 20; for (i = 0; i <= n; i++) { var w = i / n * 3.1416; one.push(Math.sin(w) * .17, -.3 - .52 * i / n); two.push(Math.sin(w) * .1, -.08 - .36 * i / n); }
    g.disc(0, 0, .05, {}); for (k = 0; k < 8; k++) g.at(0, 0, k * .7854, 1, function () { g.disc(0, -.6, .022, { a: .8 }).disc(0, -.36, .02, { a: .6 }); g.at(0, 0, .3927, 1, function () { g.disc(0, -.8, .03, { a: .9 }).disc(0, -.48, .02, { a: .7 }); });
      [1, -1].forEach(function (m) { g.x.save(); g.x.scale(m, 1); g.trace(one, 1, { w: .02, a: .22 }); g.trace(two, v * 2.4, { w: .03, a: a }); var q = g.trace(one, v * 1.8 - .7, { w: .038, a: a }); g.trace([0, -.82, .16, -.7, .29, -.7], v * 3.2 - 2.1, { w: .03, a: a }); if (v > .39 && v < .95) g.disc(q[0], q[1], .032, { hi: 1, a: a }); g.x.restore(); });
      g.oval(0, -.58, .09, .16, { w: 0.001, a: a * g.ease((v - .85) * 8), fill: .5, hi: 1 }); });
  },
  'rangoli-blocks': function (g) {
    var B = ['00000000', '00000010', '11000110', '11000010', '11011000', '11101101', '11101111'], u = g.loop(6), f = Math.min(1, u * 10, (1 - u) * 10), v = g.ease((u - .12) * 3.2), S = .166, r, c, X = function (c) { return .17 + (c - 3.5) * S; }, Y = function (r) { return .27 + (r - 3.5) * S; }, i, lit = g.ease((u - .6) * 6) * f;
    var cell = function (x, y, s, o) { if (s > 0) g.box(x, y, S * .84 * s, S * .84 * s, .03, o); };
    g.box(.17, .27, 1.4, 1.26, .06, { w: .04 }); for (r = 0; r < 7; r++) for (c = 0; c < 8; c++) { cell(X(c), Y(r + .5), 1, { w: 0, fill: .1 }); if (r === 6 || r === 5 && B[r][c] === '1' || B[r][c] === '1') { if (r === 6 && B[6][c] === '0') continue; var gone = r === 6 ? g.ease((u - .5 - c * .018) * 8) : 0, back = r === 6 ? g.ease((u - .9) * 11) : 0; cell(X(c), Y(r + .5), Math.max(1 - gone, back), { w: .025, fill: .4, hi: r === 6 && u > .45 && u < .8 }); } }
    [[3, 6], [3, 5], [3, 4], [4, 4]].forEach(function (p) { var gone = p[1] === 6 ? g.ease((u - .5 - p[0] * .018) * 8) : 0; cell(X(p[0]) + (1 - v) * .1, g.mix(Y(p[1] + .5) - 1, Y(p[1] + .5), v), 1 - gone, { hi: 1, w: .025, fill: .6, a: f }); });
    for (i = 0; i < 8; i++) g.at(-.6, -.6, i * .7854, 1, function () { g.oval(0, -.17, .06, .1, { w: .028, fill: i < 3 ? .7 : .05 }); if (i === 3) g.oval(0, -.17, .06, .1, { w: .028, hi: 1, fill: .8, a: lit }); }); g.disc(-.6, -.6, .04);
  },
  'score-sheet': function (g) {
    var u = g.loop(9), n = Math.min(2, Math.floor(u * 3.4)), T = [[24, 48, 101], [10, 10, 35], [31, 62, 80]], a = Math.min(1, u * 12, (1 - u) * 12), over = g.ease((u - .66) * 7) * a, i;
    var heart = function (x, y, s, t) { g.at(x, y, t, s, function () { g.curve(function (v) { var w = v * 6.2832, q = Math.sin(w); return [q * q * q, -(.81 * Math.cos(w) - .31 * Math.cos(2 * w) - .12 * Math.cos(3 * w) - .06 * Math.cos(4 * w))]; }, { w: .25, fill: .7 }, 26); }); };
    g.box(0, 0, 1.5, 1.78, .16, { w: .05, fill: .06 }); heart(-.55, -.68, .085, 0); heart(.55, .68, .085, 3.1416);
    T.forEach(function (t, r) { var y = -.42 + r * .44, q = Math.min(1, (u * 3.4 - n) * 4), out = r === 0, win = r === 1; g.disc(-.42, y - .06, .065, { a: out ? 1 - over * .6 : 1, hi: win && over > .5 }).arc(-.42, y + .13, .11, 3.1416, 6.2832, { w: .045, a: out ? 1 - over * .6 : 1, hi: win && over > .5 });
      if (n) g.text(String(t[n - 1]), .2, y - q * .12, .4, { hi: 1, a: a * (1 - g.ease(q * 2)) }); g.text(String(t[n]), .2, y + (1 - q) * .1, .4, { hi: 1, a: a * g.ease(q * 1.6 - .5) * (out ? 1 - over * .5 : 1) });
      if (r < 2) g.line(-.6, y + .22, .6, y + .22, { a: .4, w: .022 }); });
    if (over > 0) { g.line(-.18, -.42, -.18 + .76 * over, -.42, { hi: 1, w: .05 }); g.poly(-.53, -.09, -.55, -.23, -.47, -.16, -.42, -.26, -.37, -.16, -.29, -.23, -.31, -.09, { hi: 1, w: .025, fill: .6, a: over }); }
  },
  'snakes-ladders': function (g) {
    var C = function (n) { var r = Math.floor(n / 5), c = n % 5; return [(r % 2 ? 4 - c : c) * .34 - .68, .68 - r * .34]; }, i, u = g.loop(9), q, wig = g.wave(3) - .5;
    g.box(0, 0, 1.72, 1.72, .05, { w: .045 }); for (i = 1; i < 5; i++) g.line(-.85, -.85 + i * .34, .85, -.85 + i * .34, { a: .35, w: .02 }).line(-.85 + i * .34, -.85, -.85 + i * .34, .85, { a: .35, w: .02 });
    var A = C(3), B = C(12 + 3); g.at(0, 0, 0, 1, function () { var dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), nx = -dy / L * .08, ny = dx / L * .08; g.line(A[0] - nx, A[1] - ny, B[0] - nx, B[1] - ny, { w: .035 }).line(A[0] + nx, A[1] + ny, B[0] + nx, B[1] + ny, { w: .035 }); for (i = 1; i < 8; i++) { var x = A[0] + dx * i / 8, y = A[1] + dy * i / 8; g.line(x - nx, y - ny, x + nx, y + ny, { w: .03 }); } });
    var S = function (v) { var a = [-.34, -.62], b = [-.68, .6]; return [g.mix(a[0], b[0], v) + Math.sin(v * 11) * (.13 + wig * .03) * Math.min(1, v * 5, (1 - v) * 4), g.mix(a[1], b[1], v)]; }; g.curve(S, { w: .085, a: .95 }, 44).curve(S, { w: .03, hi: 1, dash: [.03, .1], a: .8 }, 44); g.oval(-.34, -.65, .1, .12, { w: .03, fill: .9 }).line(-.34, -.77, -.34, -.82, { w: .025, hi: 1 }).disc(-.385, -.68, .026, { hi: 1 }).disc(-.295, -.68, .026, { hi: 1 });
    var W = [C(0), C(1), C(2), A, B, C(16), C(17), C(18), C(19), C(20), C(21)], T = [0, .05, .1, .15, .38, .43, .48, .53, .58, .63, .68], p = C(0);
    if (u > .72) { q = S(g.ease((u - .72) * 4.2)); p = [q[0], u > .95 ? g.mix(q[1], .68, g.ease((u - .95) * 20)) : q[1]]; } else for (i = 0; i < 10; i++) if (u >= T[i]) { var v = g.ease((u - T[i]) / (T[i + 1] - T[i]) * 1.15); p = [g.mix(W[i][0], W[i + 1][0], v), g.mix(W[i][1], W[i + 1][1], v) - (i === 3 || i === 8 ? 0 : Math.sin(3.14 * v) * .09)]; }
    g.disc(p[0], p[1], .09, { hi: 1 }).ring(p[0], p[1], .13, { hi: 1, w: .028 });
  },
  'solitaire': function (g) {
    var u = g.loop(8), f = Math.min(1, u * 10, (1 - u) * 10), X = [-.68, -.227, .227, .68], a = g.ease((u - .1) * 5), flip = g.ease((u - .44) * 6), b = g.ease((u - .64) * 5);
    var suit = function (red, x, y, s, o) { if (red) g.poly(x, y - s * 1.2, x + s, y, x, y + s * 1.2, x - s, y, { w: .02, fill: .9, hi: o.hi, a: o.a }); else g.disc(x - s * .55, y + s * .2, s * .5, o).disc(x + s * .55, y + s * .2, s * .5, o).disc(x, y - s * .55, s * .5, o).line(x, y, x, y + s * 1.1, { w: .025, hi: o.hi, a: o.a }); };
    var card = function (x, y, n, red, o) { o = o || {}; var al = o.a === undefined ? 1 : o.a; if (al <= 0) return; g.at(x, y, 0, 1, function () { if (o.sx) g.x.scale(o.sx, 1); g.x.globalCompositeOperation = 'destination-out'; g.box(0, 0, .4, .58, .06, { w: 0, fill: 1, a: al }); g.x.globalCompositeOperation = g.light ? 'source-over' : 'lighter'; g.box(0, 0, .38, .56, .06, { w: .032, hi: o.hi, a: al, fill: n ? .08 : .35 }); if (n) { g.text(n, -.075, -.17, .2, { hi: o.hi, a: al }); suit(red, .09, -.17, .055, { hi: o.hi, a: al }); suit(red, 0, .11, .1, { hi: o.hi, a: al }); } else g.poly(0, -.16, .1, 0, 0, .16, -.1, 0, { w: .025, a: al }); }); };
    X.forEach(function (x, i) { g.box(x, -.6, .38, .56, .06, { w: .025, a: .45 }); }); card(X[0], -.6, 'A', 0); card(X[1], -.6, '2', 1);
    card(X[0], .1, 'K', 1); card(X[0], .32, 'Q', 0); card(X[2], .1, 'K', 0); card(X[3], .1, '', 0); card(X[3], .32, '9', 1);
    card(X[1], .1, '', 0); if (flip < .5) card(X[1], .32, '', 0, { sx: 1 - flip * 1.96 }); else if (!b) card(X[1], .32, '3', 1, { sx: flip * 1.96 - .96, hi: 1 });
    card(g.mix(X[1], X[0], a), g.mix(.54, .54, a) - Math.sin(3.14 * a) * .1, 'J', 1, { hi: 1, a: f }); if (b) card(X[1], g.mix(.32, -.6, b), '3', 1, { hi: 1, a: f }); if (u > .92) card(X[1], .32, '', 0, { a: g.ease((u - .92) * 12) });
  },
  'sudoku': function (g) {
    var B = ['53..7....', '6..195...', '.98....6.', '8...6...3', '4..8.3..1', '7...2...6', '.6....28.', '...419..5', '....8..79'], F = [[4, 4, '5'], [6, 5, '7'], [0, 2, '4']], s = g.steps(3, 3), t = F[s[0]], v = g.ease(s[1] * 4) * g.ease((1 - s[1]) * 8), C = function (n) { return (n - 4) * .195; }, i, r, c;
    g.box(C(t[1]), 0, .195, 1.755, 0, { w: 0, fill: .22, a: v }).box(0, C(t[0]), 1.755, .195, 0, { w: 0, fill: .22, a: v }).box(C(Math.floor(t[1] / 3) * 3 + 1), C(Math.floor(t[0] / 3) * 3 + 1), .585, .585, 0, { w: 0, fill: .16, a: v });
    for (i = 1; i < 9; i++) if (i % 3) g.line(-.878, C(i - .5), .878, C(i - .5), { a: .35, w: .016 }).line(C(i - .5), -.878, C(i - .5), .878, { a: .35, w: .016 }); [3, 6].forEach(function (k) { g.line(-.878, C(k - .5), .878, C(k - .5), { w: .035 }).line(C(k - .5), -.878, C(k - .5), .878, { w: .035 }); }); g.box(0, 0, 1.756, 1.756, .04, { w: .05 });
    for (r = 0; r < 9; r++) for (c = 0; c < 9; c++) if (B[r][c] !== '.') g.text(B[r][c], C(c), C(r), .185, { a: .95 });
    var w = g.ease((s[1] - .3) * 5) * g.ease((1 - s[1]) * 8); g.box(C(t[1]), C(t[0]), .24, .24, .04, { hi: 1, w: .035, a: v }).text(t[2], C(t[1]), C(t[0]), .17 + (1 - w) * .2, { hi: 1, a: w });
  },
  'pen-paper-games': function (g) {
    var M = [[1, 1, 1], [1, 0, 0], [0, 0, 1], [2, 2, 0], [0, 2, 1], [2, 0, 0], [0, 1, 1]], u = g.loop(8), a = Math.min(1, (1 - u) * 12), v = u * 11;
    [-.29, .29].forEach(function (d) { g.line(d, -.86, d, .86, { w: .055 }).line(-.86, d, .86, d, { w: .055 }); });
    M.forEach(function (m, i) { var q = g.ease((v - i) * 1.3), x = (m[0] - 1) * .58, y = (m[1] - 1) * .58; if (q <= 0) return; if (m[2]) g.trace([x - .16, y - .16, x + .16, y + .16], q * 2, { hi: 1, w: .07, a: a }), q > .5 && g.trace([x + .16, y - .16, x - .16, y + .16], q * 2 - 1, { hi: 1, w: .07, a: a }); else g.arc(x, y, .175, -1.57, -1.57 + 6.2832 * q, { w: .07, a: a }); });
    if (v > 7) g.trace([-.58, -.86, -.58, .86], g.ease((v - 7) * .9), { hi: 1, w: .05, a: a });
  },
  'tile-pairs': function (g) {
    var u = g.loop(6), f = Math.min(1, (1 - u) * 12), i, lift = g.ease((u - .1) * 6), meet = g.ease((u - .3) * 4.5), pop = g.ease((u - .56) * 7), back = g.ease((u - .88) * 9);
    var pic = function (k, o) { if (k === 0) { g.disc(0, 0, .065, o); for (var j = 0; j < 8; j++) g.line(Math.cos(j * .785) * .1, Math.sin(j * .785) * .1, Math.cos(j * .785) * .145, Math.sin(j * .785) * .145, o); } else if (k === 1) g.oval(-.02, 0, .1, .07, o).poly(.07, 0, .14, -.07, .14, .07, o); else if (k === 2) g.poly(0, -.15, .1, -.02, 0, .12, -.1, -.02, o).line(0, -.15, 0, .12, o); else g.curve(function (v) { return [-.12 + .24 * v, .02 + .09 * Math.sin(v * 3.14)]; }, o, 12).line(-.12, .02, .12, .02, o).curve(function (v) { var a = v * 6.283; return [Math.sin(a) * .035, -.07 - Math.cos(a) * .06]; }, o, 12); };
    var tile = function (x, y, k, o) { var a = o.a === undefined ? 1 : o.a; if (a <= 0) return; g.at(x, y, 0, o.s || 1, function () { g.x.globalCompositeOperation = 'destination-out'; g.box(.025, .03, .46, .58, .07, { w: 0, fill: 1, a: a }); g.x.globalCompositeOperation = g.light ? 'source-over' : 'lighter'; g.line(.24, -.2, .24, .3, -.16, .3, { w: .05, a: a * .6, hi: o.hi }).box(-.01, -.01, .41, .51, .06, { w: .035, a: a, hi: o.hi, fill: .14 }); pic(k, { w: .032, a: a, hi: o.hi, fill: .5 }); }); };
    var L = [[-.44, -.58, 2], [0, -.58, 1], [.44, -.58, 3], [-.22, 0, 3], [.22, 0, 1], [-.44, .58, 1], [0, .58, 2], [.44, .58, 3]]; L.forEach(function (t) { tile(t[0], t[1], t[2], {}); }); tile(0, -.03, 2, {});
    [-1, 1].forEach(function (s) { tile(s * .66, 0, 0, { hi: 1, a: back }); tile(s * g.mix(.66, .21, meet), -lift * .06, 0, { hi: 1, s: 1 + lift * .1 + Math.sin(3.14 * pop) * .12, a: back ? 0 : 1 - pop }); }); if (pop > 0 && pop < 1) for (i = 0; i < 8; i++) g.disc(Math.cos(i * .785) * (.3 + pop * .4), Math.sin(i * .785) * (.3 + pop * .4), .03, { hi: 1, a: Math.sin(3.14 * pop) });
  },
  'truth-dare': function (g) {
    var s = g.steps(6, 1.6), i, v = g.ease(s[1] * 2.2), turn = Math.cos(v * 3.1416), n = s[0] + (turn < 0 ? 1 : 0), th = (s[0] - 1 + v) * 1.0472 - 1.5708;
    for (i = 0; i < 6; i++) { var a = i * 1.0472 - 1.5708, x = Math.cos(a) * .72, y = Math.sin(a) * .68, on = i === s[0] ? v : i === (s[0] + 5) % 6 ? 1 - v : 0; g.at(x, y, 0, 1 + on * .12, function () { g.disc(0, -.06, .08, { a: .75 }).arc(0, .17, .13, 3.25, 6.17, { w: .05, a: .75 }); if (on > 0) g.disc(0, -.06, .08, { hi: 1, a: on }).arc(0, .17, .13, 3.25, 6.17, { hi: 1, w: .05, a: on }); }); }
    g.at(0, .02, 0, 1, function () { g.x.scale(Math.max(.05, Math.abs(turn)), 1); g.box(0, 0, .56, .74, .09, { hi: 1, w: .045, fill: .12 }); if (n % 2) g.poly(.06, -.24, -.14, .04, -.01, .04, -.06, .24, .14, -.06, .01, -.06, { hi: 1, w: .035, fill: .7 }); else g.text('?', 0, 0, .56, { hi: 1 }); });
    g.disc(Math.cos(th) * .45, Math.sin(th) * .47 + .02, .035, { hi: 1 });
  },
  'word-search': function (g) {
    var R = ['कमलपश', 'रबगनह', 'जटतकद', 'सडचखम', 'नगरयव'], W = [[0, 0, 2, 0], [1, 1, 3, 3], [4, 0, 4, 2], [0, 4, 2, 4]], u = g.loop(9) * 5, a = Math.min(1, (5 - u) * 4), C = function (n) { return (n - 2) * .355; }, r, c;
    W.forEach(function (w, i) { var v = g.ease((u - .15 - i) * 1.5); if (v <= 0) return; var x = C(w[0]), y = C(w[1]), X = C(w[2]), Y = C(w[3]), d = Math.atan2(Y - y, X - x), L = Math.hypot(X - x, Y - y) * v, hot = u < i + 1; g.at(x, y, d, 1, function () { g.box(L / 2, 0, L + .3, .3, .15, { hi: hot, w: .04, fill: hot ? .28 : .22, a: a }); }); });
    for (r = 0; r < 5; r++) for (c = 0; c < 5; c++) { var on = W.some(function (w, i) { var n = Math.max(w[2] - w[0], w[3] - w[1]), dx = Math.sign(w[2] - w[0]), dy = Math.sign(w[3] - w[1]); for (var k = 0; k <= n; k++) if (u > i + .2 && w[0] + dx * k === c && w[1] + dy * k === r && g.ease((u - .15 - i) * 1.5) >= k / n) return true; }); g.text(R[r][c], C(c), C(r), .22, { a: .75 }); if (on) g.text(R[r][c], C(c), C(r), .22, { hi: 1, a: a }); }
  },
  /* Chowka Bara: the 5 x 5 board with its crossed squares, a pawn on its way round the ring and into the middle, and four cowries that open and close below */
  'chowka-bara': function (g) {
    var T = 8, k = g.loop(T), s = 0.245, cx = 0, cy = -0.22, i, a, b;
    function X(c) { return cx + (c - 2) * s; } function Y(r) { return cy + (r - 2) * s; }
    /* the board */
    g.box(cx, cy, s * 5, s * 5, 0.04, { w: 0.045 });
    for (i = 1; i < 5; i++) { a = X(i) - s / 2; b = Y(i) - s / 2; g.line(a, cy - s * 2.5, a, cy + s * 2.5, { w: 0.02, a: 0.45 }); g.line(cx - s * 2.5, b, cx + s * 2.5, b, { w: 0.02, a: 0.45 }); }
    [[2, 0], [0, 2], [4, 2], [2, 4], [2, 2]].forEach(function (q) {
      var h = s * 0.36, x = X(q[0]), y = Y(q[1]); g.line(x - h, y - h, x + h, y + h, { w: 0.034 }); g.line(x + h, y - h, x - h, y + h, { w: 0.034 });
    });
    /* the way: bottom X square, round the outer ring against the clock, then the inner ring, then the middle */
    var way = [[2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [3, 0], [2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [1, 3], [1, 2], [1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [2, 3], [2, 2]];
    var n = way.length - 1, p = Math.min(1, k / 0.86) * n, at = Math.min(n - 1, Math.floor(p)), f = p - at, x, y;
    f = f * f * (3 - 2 * f);
    x = X(g.mix(way[at][0], way[at + 1][0], f)); y = Y(g.mix(way[at][1], way[at + 1][1], f)) - Math.sin(f * Math.PI) * 0.05;
    for (i = Math.max(0, at - 5); i < at; i++) g.disc(X(way[i][0]), Y(way[i][1]), 0.022, { hi: 1, a: 0.25 + 0.12 * (i - at + 5) });
    g.ring(x, y, 0.1, { hi: 1, w: 0.05 }); g.disc(x, y, 0.04, { hi: 1 });
    /* four cowries: another throw every two seconds */
    var th = Math.floor(k * 4) % 4, u = k * 4 - Math.floor(k * 4), fly = u < 0.3 ? Math.sin(u / 0.3 * Math.PI) : 0, open = [[1, 0, 1, 0], [1, 1, 1, 0], [0, 0, 0, 0], [1, 1, 1, 1]][th];
    for (i = 0; i < 4; i++) {
      var sx = (i - 1.5) * 0.4, sy = 0.72 - fly * 0.05, w = 0.13 * (1 - 0.7 * fly), h2 = 0.165;
      g.oval(sx, sy, w, h2, { w: 0.04 });
      if (open[i]) { g.line(sx, sy - h2 * 0.66, sx, sy + h2 * 0.66, { w: 0.045 }); if (!fly) [-0.07, 0, 0.07].forEach(function (d) { g.line(sx - 0.06, sy + d, sx + 0.06, sy + d, { w: 0.02 }); }); }
    }
  },
  /* Raja Mantri Chor Sipahi: four folded paper slips fall on the mat; the one with the crown opens, a bright frame goes round the others, and stops at the thief */
  'raja-mantri': function (g) {
    var T = 7.5, k = g.loop(T) * T, P = [[-.44, -.44, -.07], [.44, -.44, .06], [-.44, .44, .05], [.44, .44, -.06]], i, S = .345;
    var span = function (a, b) { return g.ease(Math.max(0, Math.min(1, (k - a) / (b - a)))); }, shutAll = 1 - span(6.5, 6.8), away = span(7.05, 7.45);
    var openOf = function (i) { return (i === 0 ? span(1.35, 1.75) : i === 3 ? span(4.35, 4.68) : 0) * shutAll; };
    /* where the frame is: 1, 2, 3, 1, 3 and it stays there */
    var way = [1, 2, 3, 1, 3], h = Math.max(0, Math.min(4, (k - 2.1) / .55)), a = Math.min(3, Math.floor(h)), f = Math.min(1, (h - a) * 2.2), p = P[way[a]], q = P[way[a + 1]], u = h >= 4 ? 1 : g.ease(f), on = span(1.9, 2.05) * shutAll;
    for (i = 0; i < 4; i++) {
      var down = span(i * .2, i * .2 + .5), o = openOf(i), fade = g.mix(.4, 1, Math.min(1, down * 1.6)) * g.mix(1, .4, away), s = g.mix(.55, 1, down) * g.mix(1, .55, away);   /* never quite gone: a tile may come to rest at any moment */
      g.at(P[i][0], P[i][1], P[i][2] + (1 - down + away) * .9, s, function () {
        var w = S * (1 - .6 * Math.sin(Math.PI * o)), lit = i === 0 || i === 3 ? o : 0;
        g.box(0, 0, w * 2, S * 2, .035, { w: .045, a: fade, fill: .1 + .06 * lit, hi: lit > .5 });
        if (o < .5) { g.line(-w, -S, w, S, { w: .03, a: fade * .75 }); g.line(w, -S, -w, S, { w: .03, a: fade * .75 }); return; }
        var z = w / S; g.at(0, 0, 0, 1, function () {
          if (i === 0) { g.poly(-.24 * z, .14, -.27 * z, -.14, -.12 * z, .0, 0, -.22, .12 * z, .0, .27 * z, -.14, .24 * z, .14, { hi: 1, w: .045, fill: .35, a: fade }); g.disc(0, -.23, .035, { hi: 1, a: fade }); g.disc(-.27 * z, -.16, .03, { hi: 1, a: fade }); g.disc(.27 * z, -.16, .03, { hi: 1, a: fade }); g.line(-.24 * z, .23, .24 * z, .23, { hi: 1, w: .045, a: fade }); return; }
          /* a round face with a mask over the eyes */
          g.arc(0, .02, .25 * z, .15, Math.PI - .15, { hi: 1, w: .035, a: fade }); g.arc(0, .0, .25 * z, Math.PI + .3, 2 * Math.PI - .3, { hi: 1, w: .035, a: fade });
          g.box(0, -.02, .56 * z, .17, .08, { hi: 1, w: .035, fill: .18, a: fade }); g.disc(-.12 * z, -.02, .036, { hi: 1, a: fade }); g.disc(.12 * z, -.02, .036, { hi: 1, a: fade });
        });
      });
    }
    if (on > 0) { var x = g.mix(p[0], q[0], u), y = g.mix(p[1], q[1], u), r = S * 2 + .1 + .03 * g.wave(1.2); g.at(x, y, g.mix(p[2], q[2], u), 1, function () { g.box(0, 0, r, r, .09, { hi: 1, w: .045, a: on * .95, dash: [.13, .09], off: -g.t * .25 }); }); }
  },
  /* Name, Place, Animal, Thing: a letter tile tumbles from one letter to the next, and the four boxes of the sheet below fill one after the other: a face, a house, a cat, a cup */
  'name-place-animal-thing': function (g) {
    var T = 8, u = g.loop(T) * T, n = Math.floor(g.t / T) % 3, L = ['A', 'क', 'M'], B = ['R', 'त', 'S'], X = [-.66, -.22, .22, .66], i;
    var span = function (a, b) { return g.ease(Math.max(0, Math.min(1, (u - a) / (b - a)))); }, off = span(7.1, 7.7);
    /* the tile: three quick turns, then the letter stays */
    var turn = Math.min(1, u / 1.3), k = turn * 3, flip = turn < 1 ? Math.abs(Math.cos(Math.PI * k)) : 1, still = turn >= 1, s = still ? L[n] : k < .5 ? L[(n + 2) % 3] : k < 1.5 ? B[n] : k < 2.5 ? B[(n + 1) % 3] : L[n];
    g.at(0, -.4, 0, 1, function () {
      var h = .96 * Math.max(.28, flip); g.box(0, 0, .96, h, Math.min(.16, h / 3), { w: .055, fill: .14 });
      if (flip > .45) g.text(s, 0, .03, .66 * flip, { hi: 1, a: Math.min(1, (flip - .4) * 2.5) });
      /* the clock runs round the tile */
      var q = still ? Math.min(1, (u - 1.3) / 5) : 0; if (q > 0) g.trace([0, -.48, .32, -.48, .45, -.42, .48, -.32, .48, .32, .45, .42, .32, .48, -.32, .48, -.45, .42, -.48, .32, -.48, -.32, -.45, -.42, -.32, -.48, 0, -.48], q, { hi: 1, w: .055, a: 1 - off });
    });
    /* the sheet with four boxes */
    for (i = 0; i < 4; i++) {
      var v = span(1.8 + i * .95, 2.35 + i * .95), a = v * (1 - off); g.box(X[i], .55, .37, .56, .06, { w: .04, fill: .05 + .1 * a, a: .55 + .45 * a });
      if (a <= .02) continue;
      g.at(X[i], .55, 0, g.mix(.5, 1, v), function () {
        var O = { hi: 1, w: .04, a: a };
        if (i === 0) { g.ring(0, -.08, .085, O); g.arc(0, .2, .13, Math.PI, 2 * Math.PI, O); }
        if (i === 1) { g.line(-.14, -.02, 0, -.17, .14, -.02, O); g.line(-.1, -.03, -.1, .17, .1, .17, .1, -.03, O); g.line(0, .17, 0, .06, O); }
        if (i === 2) { g.poly(-.12, -.17, -.05, -.09, .05, -.09, .12, -.17, .13, .06, .06, .15, -.06, .15, -.13, .06, O); g.disc(-.05, .02, .02, O); g.disc(.05, .02, .02, O); }
        if (i === 3) { g.poly(-.12, -.08, .07, -.08, .05, .16, -.1, .16, O); g.arc(.075, .03, .06, -1.5, 1.6, O); g.line(-.03, -.13, -.03 + .02 * g.wave(2), -.2, O); }
      });
    }
  }
});
/* came over from "everyday" with the helpers they use */
(function () {
  var PI = Math.PI;
  function over(g, kind, a, o) { var x = g.x, was = x.globalCompositeOperation; g[kind].apply(g, a.concat({ a: 0 })); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = o && o.wipe !== undefined ? o.wipe : 1; x.fill(); x.globalCompositeOperation = was; g[kind].apply(g, a.concat(o || {})); return g; }
  EDU_ART.add({
    'hand-cricket': function (g) {
      var R = [[1, 4], [4, 2], [2, 2], [3, 1]], v = g.loop(9.6, .15) * 4, u = v % 1, e = g.ease((u - .3) / .12) * g.ease((.98 - u) / .1), bob = u < .3 ? .12 * Math.abs(Math.sin(u / .3 * PI * 2)) : 0, p = R[Math.floor(v)], out = p[0] === p[1] ? g.ease((u - .42) / .1) * g.ease((.98 - u) / .08) : 0;
      [0, 1].forEach(function (k) { g.at(k ? .54 : -.54, -.14 - bob, 0, 1.16, function () { if (k) g.x.scale(-1, 1); g.line(-.15, .5, -.15, .84, .15, .84, .15, .5, { w: .045 }).box(0, .28, .56, .46, .15, { w: .045, fill: .12 });
        for (var i = 0; i < 4; i++) { var up = i < p[k] ? e : 0, h = g.mix(.2, [.6, .68, .62, .5][i], up); over(g, 'box', [.205 - i * .137, .2 - h / 2, .125, h, .06], { w: .04, hi: up > .1, fill: .1 + .3 * up }); } g.line(.27, .36, .12, .27, -.06, .29, { w: .055 }); }); });
      [-.1, 0, .1].forEach(function (x, i) { g.at(x, .83, (i - 1) * .3 * out, 1, function () { g.line(0, 0, 0, -.6, { w: .05, hi: out > .1 }); }); }); g.at(.03 * out, .2 - .5 * out, 1.4 * out, 1, function () { g.line(-.13, 0, .13, 0, { hi: 1, w: .05 }); });
    }
});
})();
EDU_ART.add({
    'mithai-match': function (g) {
      var u = g.loop(7), sw = g.ease((u - .1) / .12), glow = g.ease((u - .24) / .07), pop = g.ease((u - .7) / .09), back = g.ease((u - .81) / .13), M = ['JLB', 'LBL', 'BJJ'], c = .59, D = {
        L: function (o) { g.ring(0, 0, .19, o); [[0, 0], [.09, .05], [-.09, .04], [.03, -.1], [-.07, -.08], [.02, .11]].forEach(function (d) { g.disc(d[0], d[1], .02, { hi: o.hi }); }); },
        B: function (o) { g.poly(0, -.22, .17, 0, 0, .22, -.17, 0, o).line(-.07, 0, .07, 0, { w: .03 }); },
        J: function () { g.curve(function (v) { return [(.04 + .17 * v) * Math.cos(v * 15), (.04 + .17 * v) * Math.sin(v * 15)]; }, { w: .045 }, 44); } };
      for (var i = 0; i < 9; i++) { var r = i / 3 | 0, q = i % 3, moves = q === 1 && r < 2, match = i === 1 || i === 3 || i === 5, on = r === 1 ? glow * (1 - pop) : 0, z = back > 0 ? back : match || i === 4 ? 1 - pop : 1, y = r + (moves && !back ? (r ? -sw : sw) : 0);
        g.box((q - 1) * c, (r - 1) * c, .54, .54, .1, { w: .025, a: .4 + .4 * on, fill: .35 * on, hi: on > .02 }); if (i === 4 && !back) z = 1 - g.ease((u - .74) / .07); if (!match && i !== 4) z = 1;
        if (z > .02) g.at((q - 1) * c, (y - 1) * c, 0, z * (1 + (match ? .07 * on2() : 0)), function () { D[M[r][q]]({ w: .045, hi: match && glow > .3 && !back, fill: .25 + (match && !back ? .3 * glow : 0) }); }); }
      function on2() { return back ? 0 : glow * Math.sin(g.t * 5); }
    }
});
EDU_ART.add({
  'flip-coin-roll-dice': function (g) {
    /* a coin goes up, turns and comes down on the other side, while a die tips over and shows another face */
    var s = g.steps(4, 2.2), n = s[0], u = Math.min(1, s[1] / .72), up = Math.sin(u * Math.PI), y = .02 - .36 * up, turn = Math.cos(u * Math.PI * 5), flat = Math.max(.07, Math.abs(turn)), head = (turn > 0) === (n % 2 === 0), r = .4, x = -.4, i;
    g.oval(x, .6, .3 - .13 * up, .045, { a: .5 - .25 * up, w: .025 });
    g.oval(x, y, r, r * flat, { hi: 1, w: .05, fill: .22 });
    if (flat > .3) { g.oval(x, y, r * .74, r * .74 * flat, { w: .025, a: .6 }); if (head) g.oval(x, y - .1 * flat, .1, .1 * flat, { hi: 1, w: .035, fill: .5 }).curve(function (v) { return [x - .18 + .36 * v, y + (.19 - .15 * Math.sin(v * Math.PI)) * flat]; }, { hi: 1, w: .04 }); else for (i = 0; i < 5; i++) g.oval(x + .14 * Math.sin(i * 1.2566), y - .14 * Math.cos(i * 1.2566) * flat, .062, .062 * flat, { hi: 1, w: .03, fill: .5 }); }
    var v = g.ease(Math.min(1, s[1] / .5)), faces = [5, 3, 6, 2], pips = { 2: [2, 6], 3: [2, 4, 6], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[faces[v < .5 ? (n + 3) % 4 : n]];
    g.at(.47, .36 - .1 * Math.sin(v * Math.PI), v * Math.PI / 2, 1, function () { g.box(0, 0, .62, .62, .13, { w: .05, fill: .14 }); for (i = 0; i < pips.length; i++) g.disc(-.17 + (pips[i] % 3) * .17, -.17 + Math.floor(pips[i] / 3) * .17, .052, { hi: 1 }); });
    g.line(.16, .82, .78, .82, { a: .35, w: .025 });
  }
});
/* Spider Solitaire & FreeCell: a run of cards (7 6 5) moves over to the 8, while a small spider hangs on its thread between the rows. */
EDU_ART.add({
  'spider-freecell': function (g) {
    var u = g.loop(8), k = g.ease((u - .1) / .2), away = g.ease((u - .84) / .07), back = g.ease((u - .93) / .06), glow = g.ease((u - .3) * 14) * (1 - g.ease((u - .72) * 10)), i;
    var card = function (x, y, n, o) {
      o = o || {}; var a = o.a === undefined ? 1 : o.a; if (a <= .01) return;
      g.x.globalCompositeOperation = 'destination-out'; g.box(x, y, .5, .66, .07, { w: 0, fill: 1, a: a }); g.x.globalCompositeOperation = g.light ? 'source-over' : 'lighter';
      g.box(x, y, .48, .64, .07, { w: .036, hi: o.hi, a: a * (o.dim || 1), fill: o.fill || .08 }); if (n) g.text(n, x - (n.length > 1 ? .1 : .14), y - .215, .2, { hi: o.hi, a: a }); else g.line(x - .13, y - .22, x + .13, y - .22, { w: .03, a: a * .45 });
    };
    ['10', '9', '8'].forEach(function (n, j) { card(-.62, -.5 + j * .215, n, { fill: .08 + .16 * glow }); });
    for (i = 0; i < 2; i++) card(.62, -.5 + i * .13, '', { dim: .5 });
    var show = u > .92 ? back : 1 - away, x = u > .92 ? .62 : g.mix(.62, -.62, k), y = u > .92 ? -.24 : g.mix(-.24, .145, k) + .1 * Math.sin(3.14 * k);
    ['7', '6', '5'].forEach(function (n, j) { card(x, y + j * .215, n, { hi: 1, a: show, fill: .16 }); });
    var q = { hi: 1, a: show, w: 0, fill: .9 }, sx = x + .06, sy0 = y + .43 + .09; g.poly(sx, sy0 - .15, sx + .13, sy0 + .02, sx - .13, sy0 + .02, q).disc(sx - .065, sy0 + .04, .068, q).disc(sx + .065, sy0 + .04, .068, q).line(sx, sy0 + .03, sx, sy0 + .15, { w: .04, hi: 1, a: show });
    /* the spider */
    var sy = -.5 + .07 * g.wave(4), s = g.wave(2) * .02; g.line(0, -.9, 0, sy - .1, { w: .022, a: .8 });
    [-1, 1].forEach(function (d) { for (var j = 0; j < 4; j++) { var h = [-.16, -.07, .05, .15][j], kx = d * (.17 + (j % 3 ? .03 : 0)), e = [.0, .05, .14, .27][j]; g.line(d * .05, sy + .02, kx, sy + h - .05 + s * d, { w: .026 }).line(kx, sy + h - .05 + s * d, d * (.23 + (j === 1 || j === 2 ? .04 : 0)), sy + e + .02 - s * d, { w: .026 }); } });
    g.disc(0, sy + .06, .1, { w: 0, fill: 1, hi: 1 }).disc(0, sy - .06, .06, { w: 0, fill: 1, hi: 1 });
  }
});
/* Jigsaw Puzzle from Your Photo: three pieces of a photo (sun and hills) lie together, the last one floats in, turns and snaps into its place. */
EDU_ART.add({
  'jigsaw-puzzle': function (g) {
    var S = .82, u = g.loop(7), come = g.ease((u - .04) / .3), go = g.ease((u - .86) / .1), snap = g.ease((u - .33) * 16) * (1 - g.ease((u - .4) * 5)), k = come * (1 - go);
    /* one side of a piece from (x, y) to (x + dx, y + dy); s: the knob to the left (1), to the right (-1), or a plain side (0) */
    var side = function (p, x, y, dx, dy, s) {
      if (s) for (var i = 0; i <= 14; i++) { var a = -.522 - 5.239 * i / 14, t = .5 + .15 * Math.sin(a), h = (.13 - .15 * Math.cos(a)) * s; p.push(x + dx * t + dy * h, y + dy * t - dx * h); }
      p.push(x + dx, y + dy);
    };
    var shape = function (x, y, a, b, c, d) { var p = [x, y]; side(p, x, y, S, 0, a); side(p, x + S, y, 0, S, b); side(p, x + S, y + S, -S, 0, c); side(p, x, y + S, 0, -S, d); return p; };
    var photo = function (o) { g.disc(-.53, -.52, .14, { hi: 1, a: o }); g.line(-.84, .3, -.42, -.1, -.1, .24, .28, -.34, .84, .3, { w: .04, a: o }); g.curve(function (v) { return [-.84 + 1.68 * v, .56 + .07 * Math.sin(v * 9)]; }, { w: .03, a: .7 * o }); };
    var draw = function (p, o) { g.path(p, true).done(o); g.x.save(); g.path(p, true); g.x.clip(); photo(o.pic || .75); g.x.restore(); };
    var A = shape(-S, -S, 0, 1, -1, 0), B = shape(0, -S, 0, 0, 1, -1), C = shape(-S, 0, 1, -1, 0, 0), D = shape(0, 0, -1, 0, 0, 1);
    [A, B, C].forEach(function (p) { draw(p, { w: .038, fill: .08 + .24 * snap }); });
    /* the piece on its way: from the lower right, a little turned, larger in the hand */
    var c = S / 2, lift = 1 - k; g.at(c + .06 * lift, c + .06 * lift, .5 * lift, 1 - .16 * lift, function () { g.x.translate(-c, -c); var x = g.x; x.save(); if (k < .98) { g.path(D, true); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; x.fill(); x.globalCompositeOperation = g.light ? 'source-over' : 'lighter'; } x.restore(); draw(D, { w: .05, hi: 1, fill: .12 + .3 * snap, pic: .95 }); });
  }
});
/* Call Break, Spades & Hearts: four players put down one card each; the spade beats the three hearts, and the trick goes to its owner. */
EDU_ART.add({
  'call-break': function (g) {
    var u = g.loop(7), P = [[-.55, -.02], [0, -.5], [.55, -.02], [0, .46]], F = [[-.3, 0], [0, -.05], [.3, 0], [0, .06]], N = ['9', 'K', '4', '2'], win = g.ease((u - .37) * 12) * (1 - g.ease((u - .84) * 12)), go = g.ease((u - .74) * 7), i;
    var suit = function (spade, x, y, s, a, hi) {
      var o = { w: 0, fill: .95, a: a, hi: hi }, d = spade ? 1 : -1; g.disc(x - s * .5, y + d * s * .22, s * .54, o).disc(x + s * .5, y + d * s * .22, s * .54, o).poly(x - s * .98, y + d * s * .02, x + s * .98, y + d * s * .02, x, y - d * s * 1.15, o);
      if (spade) g.poly(x, y + s * .1, x + s * .42, y + s * 1.15, x - s * .42, y + s * 1.15, o);
    };
    var card = function (j, last) {     /* last: the spade of the round before lies there until the first new card is down, so the table is never empty */
      var k = g.ease((u - .03 - j * .085) * 11), sp = j === 3, a = last ? 1 - g.ease((u - .13) * 11) : k * (sp ? 1 : 1 - g.ease((u - .84) * 10)), x, y; if (last) k = 1; if (a <= .01) return;
      x = P[j][0] + F[j][0] * -(1 - k) * .4; y = P[j][1] + F[j][1] * (1 - k); x = g.mix(x, 0, go); y = g.mix(y, .46, go);
      g.x.globalCompositeOperation = 'destination-out'; g.box(x, y, .58, .8, .09, { w: 0, fill: 1, a: a }); g.x.globalCompositeOperation = g.light ? 'source-over' : 'lighter';
      g.box(x, y, .56, .78, .09, { w: sp ? .04 + .025 * win : .036, hi: sp, a: a, fill: sp ? .1 + .14 * win : .08 }); g.text(N[j], x - .14, y - .22, .25, { hi: sp, a: a }); suit(sp, x + .06, y + .1, .15 + (sp ? .025 * win : 0), a, sp);
    };
    if (u < .28) card(3, true); for (i = 0; i < 4; i++) card(i);
  }
});
