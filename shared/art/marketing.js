/* The drawings of the tools in "marketing". What g can do: shared/art.js. */
(function () {
  /* takes away what is behind the shape that is drawn next (f makes the path) */
  function cut(g, f) { var x = g.x; x.save(); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; x.beginPath(); f(x); x.fill(); x.restore(); }
  function hills(g, w, h) { g.line(-w, h * .7, -w * .35, -h * .15, w * .1, h * .45, w * .4, h * .05, w, h * .7, { w: .05 }); }
  EDU_ART.add({
    /* the scene behind the flower is wiped away: squares = see-through */
    'background-remover': function (g) {
      var e = g.mix(-.86, .86, g.wave(7, .3)), i, j;
      g.clip((e - .86) / 2, 0, e + .86, 1.72, function () { for (i = 0; i < 8; i++) for (j = 0; j < 8; j++) if ((i + j) % 2) g.box(-.75 + i * .215, -.75 + j * .215, .2, .2, 0, { w: 0, fill: .28 }); });
      g.clip((e + .86) / 2, 0, .86 - e, 1.72, function () { g.ring(.56, -.52, .16, { fill: .2, w: .04 }).line(-.86, .3, -.5, -.1, -.1, .3, .4, -.05, .86, .35, { w: .04 }).line(-.86, .55, .86, .55, { w: .04 }).line(-.7, -.6, -.35, -.6, { w: .06, a: .6 }).line(-.6, -.45, -.2, -.45, { w: .06, a: .6 }); });
      g.box(0, 0, 1.72, 1.72, .1, { a: .6 });
      cut(g, function (x) { x.arc(0, -.32, .34, 0, 7); x.rect(-.04, 0, .08, .4); x.moveTo(-.3, .32); x.lineTo(.3, .32); x.lineTo(.22, .74); x.lineTo(-.22, .74); });
      for (i = 0; i < 6; i++) { var a = i * 1.0472 + .5; g.ring(.2 * Math.cos(a), -.32 + .2 * Math.sin(a), .12, { fill: .1, w: .035 }); } g.disc(0, -.32, .09, { hi: 1 }).line(0, -.02, 0, .32, { w: .05 }).line(0, .2, .16, .06, { w: .05 }).poly(-.3, .33, .3, .33, .22, .74, -.22, .74, { fill: .35, w: .05 });
      g.line(e, -.86, e, .86, { hi: 1, w: .05 }).ring(e, .0, .07, { hi: 1, fill: .9 });
    },
    /* the brush touches one colour, its matching colours light up */
    'colour-palette-tool': function (g) {
      var W = [[-.52, .1], [-.42, -.26], [-.1, -.46], [.28, -.42], [.52, -.12], [-.28, .42]], s = g.steps(6, 1.4), i = s[0], q = W[(i + 5) % 6], p = W[i], k = g.ease(s[1] * 2.4), x = g.x, bx = g.mix(q[0], p[0], k), by = g.mix(q[1], p[1], k) - .05 * Math.sin(k * 3.1416);
      x.beginPath(); x.moveTo(.1, .78); x.bezierCurveTo(-.5, .86, -.88, .5, -.84, -.02); x.bezierCurveTo(-.8, -.5, -.4, -.78, .06, -.76); x.bezierCurveTo(.55, -.74, .88, -.4, .84, 0); x.bezierCurveTo(.8, .34, .5, .22, .3, .3); x.bezierCurveTo(.05, .42, .36, .72, .1, .78); x.closePath(); g.done({ w: .055, fill: .08 });
      W.forEach(function (c, n) { var on = n % 2 === i % 2 ? g.ease(s[1] * 3 - 1) * g.ease((1 - s[1]) * 6) : 0; g.ring(c[0], c[1], .125, { fill: .12 + .14 * n, w: .035 }); if (on) g.ring(c[0], c[1], .125 + .03 * on, { hi: 1, fill: .75, a: on, w: .04 }); });
      g.at(bx, by, .72, 1, function () { cut(g, function (c) { c.rect(-.07, -.54, .14, .5); }); g.poly(0, 0, -.075, -.13, -.055, -.25, .055, -.25, .075, -.13, { hi: 1, fill: .7 }).poly(-.045, -.29, .045, -.29, .025, -.53, -.025, -.53, { fill: .4 }); });
    },
    /* a row of the sheet becomes a contact in the phone */
    'contact-list-vcf': function (g) {
      var q = g.loop(7.5, .1) * 3, n = Math.floor(q), u = q - n, v = g.ease(u * 1.8 - .2), i, y, a = g.ease((1 - u) * 8), f = g.ease(u * 6);
      g.box(-.48, 0, .8, 1.3, .06, { w: .045, fill: .05 }).line(-.88, -.36, -.08, -.36, { w: .04 }).line(-.6, -.65, -.6, .65, { w: .03, a: .6 }); for (i = 1; i < 4; i++) g.line(-.88, -.36 + i * .255, -.08, -.36 + i * .255, { w: .03, a: .6 });
      for (i = 0; i < 4; i++) g.line(-.48, -.235 + i * .255, -.2, -.235 + i * .255, { w: .05, a: .5 }).disc(-.74, -.235 + i * .255, .03, { a: .6 });
      g.box(.52, 0, .74, 1.66, .13, { w: .055, fill: .05 }).line(.42, -.7, .62, -.7, { w: .045 });
      for (i = 0; i < 3; i++) { y = -.38 + i * .42; g.ring(.32, y - .05, .06, { a: .35 }).arc(.32, y + .14, .11, 3.3, 6.12, { a: .35 }).line(.52, y, .76, y, { w: .05, a: .35 }); }
      for (i = 0; i <= n; i++) { y = -.38 + i * .42; var z = (i < n ? 1 : g.ease(u * 4 - 1.7)) * (n === 2 ? a : 1); g.ring(.32, y - .05, .06, { hi: 1, fill: .8, a: z }).arc(.32, y + .14, .11, 3.3, 6.12, { hi: 1, a: z, w: .045 }).line(.52, y, .76, y, { hi: 1, w: .06, a: z }); }
      a = f * g.ease(3.3 - u * 5); if (a) g.at(g.mix(-.48, .5, v), g.mix(-.235 + n * .255, -.38 + n * .42, v), 0, 1, function () { if (a > .5) cut(g, function (c) { c.rect(-.35, -.12, .7, .24); }); g.box(0, 0, .72, .25, .05, { hi: 1, fill: .2, w: .045, a: a }).disc(-.24, 0, .05, { hi: 1, a: a }).line(-.08, 0, .24, 0, { hi: 1, w: .06, a: a }); });
    },
    /* a festival poster: marigolds on top, a diya that burns, the offer below */
    'festival-poster-maker': function (g) {
      var x = g.x, f = Math.sin(g.t * 2.1) * .04 + Math.sin(g.t * 3.4) * .02, i, a;
      g.box(0, 0, 1.36, 1.76, .08, { w: .05, fill: .06 });
      for (i = 0; i < 17; i++) { a = i / 16; var y = -.76 + .2 * Math.abs(Math.sin(a * 6.2832)); g.ring(-.58 + a * 1.16, y, .038, { hi: i % 2, fill: .7, w: .03 }); }
      for (i = 0; i < 9; i++) { a = -2.75 + i * .295; var r = .4 + .05 * g.wave(3, i / 4.5); g.line(Math.cos(a) * r, -.02 + Math.sin(a) * r, Math.cos(a) * (r + .1), -.02 + Math.sin(a) * (r + .1), { w: .035, a: .7 }); }
      x.beginPath(); x.moveTo(-.12, .12); x.bezierCurveTo(-.2, -.08, f - .06, -.12, f * 1.6, -.32); x.bezierCurveTo(f + .08, -.12, .2, -.08, .12, .12); x.quadraticCurveTo(0, .2, -.12, .12); g.done({ hi: 1, fill: .45, w: .045 });
      x.beginPath(); x.moveTo(-.46, .14); x.quadraticCurveTo(0, .28, .46, .14); x.quadraticCurveTo(.34, .48, 0, .48); x.quadraticCurveTo(-.34, .48, -.46, .14); g.done({ w: .05, fill: .3 });
      g.box(0, .67, .92, .2, .1, { w: .035, fill: .15 }).text('%', -.28, .665, .17, { hi: 1 }).line(-.12, .67, .32, .67, { hi: 1, w: .05 });
    },
    /* single pictures below run as one moving picture above, round and round */
    'gif-maker': function (g) {
      var v = g.wave(3.2, .1), a = g.t * 6.2832 / 6.4, i;
      function man(h, v) { var b = g.mix(.75, -.62, v), y = -.07 * v * h, f = .08 + .22 * v; g.disc(0, y - .44 * h, .13 * h, { hi: 1 }); g.line(0, y - .24 * h, 0, y + .12 * h, { hi: 1, w: .09 * h });
        [-1, 1].forEach(function (d) { g.line(0, y - .2 * h, d * .38 * h * Math.cos(b), y + (-.2 + .38 * Math.sin(b)) * h, { hi: 1, w: .08 * h }).line(0, y + .12 * h, d * f * h, y + .54 * h, { hi: 1, w: .08 * h }); }); }
      g.at(0, -.24, 0, 1, function () { man(.72, v); }); [0, 3.1416].forEach(function (o) { var b = a + o, x = .57 * Math.cos(b + 2.6), y = -.24 + .57 * Math.sin(b + 2.6), d = b + 4.17; g.arc(0, -.24, .57, b, b + 2.6, { w: .055 }).line(x - .16 * Math.cos(d + .55), y - .16 * Math.sin(d + .55), x, y, x - .16 * Math.cos(d - .75), y - .16 * Math.sin(d - .75), { w: .055 }); });
      for (i = 0; i < 3; i++) { var on = Math.max(0, 1 - Math.abs(v * 2 - i) * 1.3); g.box(-.6 + i * .6, .66, .52, .44, .05, { w: .04, a: .55, fill: .08 }); if (on) g.box(-.6 + i * .6, .66, .52, .44, .05, { w: .05, hi: 1, fill: .12, a: on }); g.at(-.6 + i * .6, .655, 0, 1, function () { man(.32, i / 2); }); }
    },
    /* the photo is pressed small from four sides, and so is its weight */
    'image-compressor': function (g) {
      var v = g.ease(g.wave(6, .1) * 1.5 - .25), s = g.mix(.56, .36, v), d = s + .1, i;
      g.box(0, -.14, 1.12, 1.12, .08, { a: .4, dash: [.07, .08] }); g.box(0, -.14, s * 2, s * 2, .08, { w: .05, fill: .1 }); g.at(0, -.14, 0, s / .62, function () { hills(g, .56, .6); g.ring(.26, -.32, .1, { fill: .5 }); });
      for (i = 0; i < 4; i++) g.at((i % 2 ? 1 : -1) * d * .92, -.14 + (i > 1 ? 1 : -1) * d * .92, [.785, 2.356, -.785, -2.356][i], 1, function () { g.line(-.24, 0, 0, 0, { hi: 1, w: .055 }).line(-.12, -.11, 0, 0, -.12, .11, { hi: 1, w: .055 }); });
      g.box(0, .8, 1.5, .16, .08, { a: .5 }); var w = g.mix(1.5, .3, v); g.box(-.75 + w / 2, .8, w, .16, .08, { hi: 1, w: 0, fill: .85 });
    },
    /* a mark is built from circles, then stands as a logo above its name */
    'logo-maker': function (g) {
      var u = g.loop(8, .27), k = u > .92 ? g.ease((1 - u) / .08) : 1, v = Math.min(u / .5, 1) * 3, full = g.ease(u * 6 - 2.9) * k, i, a, L = [[], [0, .3], [0, .1]];
      for (i = 0; i <= 40; i++) { a = 1.5708 + i / 40 * 6.2832; L[0].push(.6 * Math.cos(a), -.18 + .6 * Math.sin(a)); }
      function leaf(p, x, y, tx, ty, b) { for (var j = 1; j <= 24; j++) { var w = j < 13 ? j / 12 : 2 - j / 12, o = b * Math.sin(w * 3.1416) * (j < 13 ? 1 : -1); p.push(x + (tx - x) * w - (ty - y) * o, y + (ty - y) * w + (tx - x) * o); } } leaf(L[1], 0, .3, .34, -.52, .26); leaf(L[2], 0, .1, -.42, -.26, .27);
      g.box(0, -.18, 1.36, 1.36, .02, { a: .28, w: .02 }).line(-.86, -.18, .86, -.18, { a: .28, w: .02 }).line(0, -.9, 0, .52, { a: .28, w: .02 }).ring(0, -.18, .36, { a: .3, dash: [.05, .06], w: .02 });
      L.forEach(function (p, n) { g.line(p, { a: .3 }); if (full) { g.path(p, true); g.done({ hi: 1, fill: n ? .7 : .1, a: full, w: .02 }); } var q = g.trace(p, v - n, { hi: 1, w: n ? .05 : .07, a: k }); if (v > n && v < n + 1) g.box(q[0], q[1], .12, .12, .01, { hi: 1, fill: .9 }); });
      g.line(-.52, .74, .52, .74, { w: .1, a: .35 }); var e = g.ease(u * 6 - 2.9); if (e) g.line(-.52, .74, -.52 + 1.04 * e, .74, { w: .1, hi: 1, a: k });
    },
    /* a rubber stamp puts the owner's sign on the photo */
    'photo-watermark': function (g) {
      var u = g.loop(6, .03), d = g.ease(u * 5 - .4) * (1 - g.ease(u * 5 - 1.7)), ink = g.ease(u * 14 - 3.4) * g.ease((1 - u) * 9), y = g.mix(-.4, .16, d), x = g.mix(.52, .3, d);
      g.box(-.06, .18, 1.56, 1.3, .08, { w: .05, fill: .06 }); g.at(-.06, .18, 0, 1, function () { g.line(-.76, .42, -.34, -.12, -.02, .3, .2, .06, .76, .5, { w: .045, a: .75 }).ring(-.48, -.36, .12, { w: .04, fill: .3 }); });
      g.ring(.28, .4, .28, { hi: 1, w: .055, a: ink }).arc(.28, .4, .13, .75, 5.53, { hi: 1, w: .055, a: ink });
      cut(g, function (c) { c.rect(x - .27, y - .08, .54, .2); c.rect(x - .09, y - .4, .18, .34); }); g.box(x, y + .02, .54, .2, .05, { w: .05, fill: .4 }).poly(x - .07, y - .08, x - .1, y - .34, x + .1, y - .34, x + .07, y - .08, { w: .045, fill: .2 }).ring(x, y - .37, .11, { w: .045, fill: .4 });
    },
    /* one picture, every shape: square, story, cover, round */
    'social-post-resizer': function (g) {
      var F = [[1.16, 1.16, .06], [.88, 1.7, .08], [1.72, .92, .06], [1.16, 1.16, .58]], q = g.loop(9, -.02) * 4, n = Math.floor(q), v = g.ease((q - n) * 2.4), a = F[(n + 3) % 4], b = F[n], w = g.mix(a[0], b[0], v), h = g.mix(a[1], b[1], v), r = g.mix(a[2], b[2], v), z = Math.min(w, h) / 1.16;
      F.forEach(function (f) { g.box(0, 0, f[0], f[1], f[2], { a: .3, w: .025 }); }); g.box(0, 0, w, h, r, { hi: 1, w: .06, fill: .1 });
      g.at(0, 0, 0, z, function () { var x = g.x; x.beginPath(); x.moveTo(0, .34); x.bezierCurveTo(-.55, 0, -.38, -.4, -.14, -.36); x.quadraticCurveTo(-.03, -.34, 0, -.2); x.quadraticCurveTo(.03, -.34, .14, -.36); x.bezierCurveTo(.38, -.4, .55, 0, 0, .34); x.closePath(); g.done({ w: .055, fill: .4 }); });
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { var k = .293 * r; g.box(c[0] * (w / 2 - k), c[1] * (h / 2 - k), .12, .12, .02, { hi: 1, fill: .9 }); });
    },
    /* a laughing sticker that comes off its sheet */
    'sticker-meme-maker': function (g) {
      var k = .14 + .28 * g.wave(5, .1), x = g.x, r = .8, a = Math.acos(1 - k / r), m = .785, s = .03 * Math.sin(g.t * 2.5), c = 2 * (r - k) * Math.cos(m);
      x.save(); x.beginPath(); x.arc(0, 0, r + .08, m + a, m - a + 6.2832); x.closePath(); x.clip();
      g.ring(0, 0, r, { hi: 1, w: .075 }).ring(0, 0, r - .13, { w: .045, fill: .14 }).line(-.38, -.3, -.2, -.18, -.38, -.07, { w: .06 }).line(.38, -.3, .2, -.18, .38, -.07, { w: .06 });
      x.beginPath(); x.moveTo(-.36, .06); x.lineTo(.36, .06); x.bezierCurveTo(.34, .54 + s, -.34, .54 + s, -.36, .06); x.closePath(); g.done({ w: .055, hi: 1, fill: .35 }); x.restore();
      cut(g, function (y) { y.arc(c, c, r, m + 3.1416 - a, m + 3.1416 + a); }); x.beginPath(); x.arc(c, c, r, m + 3.1416 - a, m + 3.1416 + a); x.closePath(); g.done({ w: .05, fill: .45 });
    },
    /* a link with a tag on it, and a count of who came through it */
    'utm-link-builder': function (g) {
      var s = .2 * Math.sin(g.t * 1.5708), u = g.loop(4), i;
      g.at(0, -.5, -.22, 1, function () { [-1, 1].forEach(function (d) { var x = g.x; x.beginPath(); x.moveTo(.16 * d, -.23); x.lineTo(.55 * d, -.23); x.arc(.55 * d, 0, .23, -1.5708, 1.5708, d < 0); x.lineTo(.16 * d, .23); g.done({ w: .1 }); }); g.line(-.36, 0, .36, 0, { w: .1 }); });
      g.spark([-.68, -.35, .68, -.65], g.ease(u), .06 * Math.min(1, u * 8, (1 - u) * 8));
      g.at(0, -.5, s, 1.2, function () { g.line(0, .06, 0, .26, { w: .035 }); cut(g, function (x) { x.moveTo(0, .24); x.lineTo(.32, .46); x.lineTo(.32, 1.12); x.lineTo(-.32, 1.12); x.lineTo(-.32, .46); }); g.poly(0, .24, .32, .46, .32, 1.12, -.32, 1.12, -.32, .46, { hi: 1, w: .05, fill: .14 }).ring(0, .42, .05, { hi: 1, w: .035 });
        for (i = 0; i < 3; i++) { var h = .14 + .1 * i + .1 * g.wave(4, i * .3); g.box(-.18 + i * .18, 1.02 - h / 2, .11, h, .01, { w: 0, fill: .95 }); } });
    },
    /* the shop answers in the chat */
    'whatsapp-business-kit': function (g) {
      var u = g.loop(6, .12), a = g.ease(u * 7) * g.ease((1 - u) * 9), b = g.ease(u * 7 - 2) * g.ease((1 - u) * 9), i, x;
      g.line(-.62, .1, -.62, .86, .62, .86, .62, .1, { w: .05 }).box(-.25, .58, .34, .56, .03, { fill: .2, w: .04 }).box(.27, .5, .4, .32, .03, { fill: .12, w: .04 }); g.line(-.62, -.24, -.8, .06, { w: .05 }).line(.62, -.24, .8, .06, { w: .05 }).line(-.62, -.24, .62, -.24, { w: .05 });
      for (i = 0; i < 5; i++) { x = -.64 + i * .32; g.x.beginPath(); g.x.moveTo(x * .775 - .124, -.24); g.x.lineTo(x * .775 + .124, -.24); g.x.lineTo(x + .16, .06); g.x.arc(x, .06, .16, 0, Math.PI); g.x.closePath(); g.done({ w: .035, fill: i % 2 ? .1 : .5 }); }
      g.at(-.36, -.62, 0, .6 + .4 * a, function () { g.poly(-.42, -.24, .3, -.24, .3, .17, -.1, .17, -.24, .32, -.24, .17, -.42, .17, { a: a, w: .045, fill: .15 }); for (var j = 0; j < 3; j++) g.disc(-.24 + j * .18, -.035, .035 + .02 * g.wave(1.5, -j * .2), { a: a }); });
      g.at(.44, -.62, 0, .6 + .4 * b, function () { g.poly(-.3, -.24, .42, -.24, .42, .17, .24, .17, .24, .32, .1, .17, -.3, .17, { hi: 1, a: b, w: .05, fill: .2 }).text('₹', -.12, -.035, .3, { hi: 1, a: b }).line(.06, -.03, .14, .05, .3, -.12, { hi: 1, a: b, w: .05 }); });
    },
    /* a wide cover with a big headline and an amazed face, and the click it wants */
    'thumbnail-maker': function (g) {
      var u = g.loop(5, .08), go = g.ease(u * 2.6) * (1 - g.ease(u * 4 - 3)), hit = u - .42, x = g.mix(.56, .04, go), y = g.mix(.4, .1, go), o = .02 * Math.sin(g.t * 3);
      g.box(0, -.06, 1.76, 1.3, .12, { w: .055, fill: .06 }).text('वाह!', -.36, -.34, .45, { hi: 1 });
      g.at(-.03, -.06, 0, 1.06, function () { g.ring(.48, -.16, .28, { w: .05, fill: .12 }).disc(.38, -.22, .04).disc(.58, -.22, .04).oval(.48, -.02, .07, .09 + o, { hi: 1, w: .04, fill: .4 }); });
      g.line(-.7, .4, .7, .4, { a: .4, w: .05 }).line(-.7, .4, -.7 + 1.4 * u, .4, { w: .05, a: g.ease((1 - u) * 9) }); g.poly(-.66, -.02, -.66, .26, -.4, .12, { fill: .8, w: .04 });
      if (hit > 0 && hit < .3) g.ring(.04, .1, .08 + hit * 1.1, { hi: 1, a: Math.min(1, hit * 25) * (1 - hit / .3), w: .045 });
      g.at(x, y, 0, 1 - .12 * g.ease(hit * 14 + 1) * g.ease(1 - hit * 14), function () { var p = [0, 0, 0, .44, .1, .34, .18, .5, .26, .46, .19, .31, .32, .3]; cut(g, function (c) { for (var i = 0; i < 14; i += 2) c.lineTo(p[i], p[i + 1]); }); g.poly(p, { hi: 1, w: .045, fill: .5 }); });
    }
  });
})();
EDU_ART.add({
  'stylish-text': function (g) {
    var s = g.steps(4, 1.7), n = s[0], u = s[1], C = [[-.44, .1], [.44, .1], [-.44, .66], [.44, .66]], i, x, y, on, o, k;
    g.box(0, -.6, 1.7, .5, .12, { w: .05, fill: .1 }).text('A', -.6, -.6, .4).line(-.36, -.76, -.36, -.44, { hi: 1, w: .045, a: .45 + .55 * g.wave(1.6) });
    for (i = 0; i < 4; i++) {
      x = C[i][0]; y = C[i][1]; on = i === n ? g.ease(u / .16) * g.ease((1 - u) / .16) : 0; o = { hi: on > .5 ? 1 : 0, w: .04 }; k = 1 + .06 * on;
      g.box(x, y, .8, .48, .1, { w: .035 + .008 * on, a: .4 + .6 * on, hi: o.hi, fill: .05 + .05 * on });
      g.at(x, y, 0, k, function () {
        if (i === 0) g.ring(0, 0, .18, o).text('A', 0, 0, .24, o);
        if (i === 1) g.box(0, 0, .35, .35, .05, { hi: o.hi, w: .04, fill: .4 - .4 * on }).text('A', 0, 0, .26, o);
        if (i === 2) { g.text('A', 0, 0, .34, o); [-.25, .25].forEach(function (d) { g.curve(function (v) { var q = v * 6.2832; return [d + .0052 * 16 * Math.pow(Math.sin(q), 3), -.0052 * (13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q))]; }, { hi: 1, w: .03, fill: .3 - .3 * on }); }); }
        if (i === 3) g.at(0, 0, Math.PI, 1, function () { g.text('A', 0, 0, .34, o); }).line(-.2, .19, .2, .19, o);
      });
    }
  }
});
/* a strip of film between two handles: the handles come together, the chosen piece lifts out and plays, the scissors wait beside it */
EDU_ART.add({ 'video-cutter': function (g) {
  var u = g.loop(8), go = g.ease(Math.min(1, u / .28)), up = g.ease(Math.max(0, Math.min(1, (u - .34) / .16))), home = g.ease(Math.max(0, Math.min(1, (u - .86) / .12)));
  go *= 1 - home; up *= 1 - home;
  var a = g.mix(-.8, -.2, go), b = g.mix(.8, .5, go), y = .46, i, x, lift = -.84 * up, shut = u > .28 && u < .36 ? .5 - .5 * Math.cos((u - .28) / .08 * 6.2832) : 0;
  g.box(0, y, 1.72, .56, .05, { w: .045, a: .75 });
  for (i = 0; i < 8; i++) { x = -.735 + i * .21; g.box(x, y - .2, .09, .055, .015, { w: .02, a: .55, fill: .25 }).box(x, y + .2, .09, .055, .015, { w: .02, a: .55, fill: .25 }); }
  g.box((a + b) / 2, y + lift, b - a, .56, .05, { hi: 1, w: .05, fill: .14 });
  g.poly((a + b) / 2 - .09, y + lift - .13, (a + b) / 2 + .13, y + lift, (a + b) / 2 - .09, y + lift + .13, { hi: 1, w: .045, fill: .7 }, true);
  [a, b].forEach(function (p) { g.line(p, y - .37 + lift, p, y + .37 + lift, { hi: 1, w: .07 }); g.disc(p, y - .37 + lift, .05, { hi: 1 }); });
  g.at(-.62, -.42, .5, .8, function () { var o = g.mix(.42, .06, shut);
    [1, -1].forEach(function (s) { g.at(0, 0, s * o, 1, function () { g.line(0, 0, .34, 0, { w: .05 }).line(0, 0, -.17, 0, { w: .045 }).ring(-.26, s * .06, .085, { w: .045 }); }); }); g.disc(0, 0, .035, {}); });
} });
/* a film picture between the ear cups of a pair of headphones: it folds away to a line, and its sound rises out of that line and dances */
EDU_ART.add({ 'mp3-converter': function (g) {
  var u = g.loop(7.4), k = g.ease(Math.max(0, Math.min(1, (u - .12) / .16))) * (1 - g.ease(Math.max(0, Math.min(1, (u - .84) / .13)))), y = .34, film = 1 - Math.min(1, k * 2), snd = Math.max(0, k * 2 - 1), i, h, beat = .5 + .5 * g.wave(1.3);
  g.arc(0, .06, .76, Math.PI * 1.02, Math.PI * 1.98, { w: .07 });
  [-1, 1].forEach(function (s) { g.box(s * .77, y, .2, .62, .09, { w: .05, fill: .2 + .5 * snd * beat }); });
  if (film > .02) { h = .78 * film; g.box(0, y, 1.14, h, .05 * film, { w: .05, fill: .1 });
    for (i = 0; i < 5; i++) [-1, 1].forEach(function (s) { g.box(-.42 + i * .21, y + s * h * .37, .09, .07 * film, .01, { w: .02, a: .7, fill: .4 }); });
    g.poly(-.12, y - .17 * film, .18, y, -.12, y + .17 * film, { hi: 1, w: .045, fill: .7 }, true); }
  if (k > .3) for (i = 0; i < 7; i++) { h = snd * (.07 + (.1 + .06 * ((i * 3 + 1) % 4)) * (.45 + .55 * Math.abs(g.wave(.95 + (i % 3) * .31, i * .27)))) + .012; h *= 1 + .55 * Math.cos((i - 3) * .5) * snd; g.line(-.45 + i * .15, y - h, -.45 + i * .15, y + h, { hi: 1, w: .075 }); }
} });
