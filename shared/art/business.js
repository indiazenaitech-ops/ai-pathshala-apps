/* The drawings of the tools in "business". What g can do: shared/art.js. */
(function () {
  /* cut: whatever is drawn in it hides what is behind it; fade: 0 at both ends of a loop, 1 between; who: head and shoulders; qr: a small square code, size s */
  function cut(g, draw) { var x = g.x, was = x.globalCompositeOperation; x.globalCompositeOperation = 'destination-out'; draw(); x.globalCompositeOperation = was; }
  function solid(g, x, y, w, h, r, o) { cut(g, function () { g.box(x, y, w, h, r, { w: 0, fill: 1 }); }); g.box(x, y, w, h, r, o); }
  function fade(u, k) { return Math.max(0, Math.min(1, Math.min(u, 1 - u) * (k || 10))); }
  function part(g, u, a, b) { return g.ease((u - a) / (b - a)); }
  function who(g, x, y, s, o) { g.ring(x, y - s * .5, s * .42, o).arc(x, y + s * .85, s * .75, 3.3, 6.12, o); }
  function qr(g, x, y, s, o) {
    var u = s / 9, i, j, k = 0; [[-3, -3], [3, -3], [-3, 3]].forEach(function (c) { g.box(x + c[0] * u, y + c[1] * u, u * 2.4, u * 2.4, u * .3, { w: u * .6, a: o && o.a }).box(x + c[0] * u, y + c[1] * u, u * .9, u * .9, 0, { w: 0, fill: o && o.a || 1 }); });
    for (i = -4; i < 5; i++) for (j = -4; j < 5; j++) { k++; if (i < -1 && Math.abs(j) > 1 || i > 1 && j < -1) continue; if (g.rnd(k) > .5) g.box(x + i * u, y + j * u, u * .95, u * .95, 0, { w: 0, fill: o && o.a || .95 }); }
  }
  EDU_ART.add({
    'barcode-label-maker': function (g) {
      var y = g.mix(.86, 1.38, g.wave(3.4)), w = [2, 1, 3, 1, 2, 1, 1, 3, 1, 2], x = -.42;
      g.arc(0, -.82, .07, 2.6, 6.8, { a: .5 }).at(0, -.8, .05 * Math.sin(g.t * 1.257), 1, function () {
        g.line(0, .02, 0, .2, { a: .6 }).poly(-.3, .06, .3, .06, .62, .36, .62, 1.62, -.62, 1.62, -.62, .36, { w: .045, fill: .08 }).ring(0, .25, .07).text('₹99', 0, .56, .36);
        w.forEach(function (b) { g.box(x + b * .0165, 1.12, b * .033, .56, 0, { w: 0, fill: .9 }); x += b * .033 + .042; });
        g.line(-.74, y, .74, y, { hi: 1, w: .045 });
      });
    },
    'cash-counter': function (g) {
      var s = g.steps(6, 1.1), i = s[0], u = i < 4 ? g.ease(s[1] * 1.25) : 0, n = Math.min(4, i) + (i < 4 && u >= 1 ? 1 : 0), out = i === 5 ? 1 - g.ease(s[1] * 1.6) : 1, k;
      g.line(-.84, .88, .84, .88, { w: .045, a: .7 }).text('₹' + n * 500, 0, -.68, .42, { hi: 1, a: i === 5 ? out : i ? 1 : g.ease(s[1] * 4) });
      for (k = 0; k < Math.min(4, i); k++) g.box(0, .78 - k * .17, 1.5, .12, .03, { w: .035, fill: .3, a: out });
      function note(y, h, a) { g.box(0, y, 1.5, h, .05, { w: .04, fill: .12, a: a }); g.x.save(); g.x.translate(0, y); g.x.scale(1, h / .74); g.ring(0, 0, .22, { hi: 1, a: a }).text('₹', 0, 0, .28, { hi: 1, a: a }).ring(-.55, 0, .06, { a: a }).ring(.55, 0, .06, { a: a }); g.x.restore(); }
      if (i < 4) note(g.mix(-.04, .78 - i * .17, u), g.mix(.74, .12, u), 1); if (i < 3 || i === 5) note(-.04, .74, i ? Math.max(0, s[1] - .4) * 1.7 : Math.max(0, s[1] - .6) * 2.5);
    },
    'gst-calculator': function (g) {
      var u = g.loop(7), e = part(g, u, .06, .22) * (1 - part(g, u, .86, .98)), f = part(g, u, .26, .4) * (1 - part(g, u, .74, .86)), a = -1.35, b = -.2, m = (a + b) / 2, X = -.14, Y = .16, R = .7;
      function slice(p, q, d, o) { var h = (p + q) / 2, x = X + Math.cos(m) * .26 * e + Math.cos(h) * d, y = Y + Math.sin(m) * .26 * e + Math.sin(h) * d; g.x.beginPath(); g.x.moveTo(x, y); g.x.arc(x, y, R, p, q); g.x.closePath(); g.done(o); }
      g.x.beginPath(); g.x.moveTo(X, Y); g.x.arc(X, Y, R, b, a + 6.2832); g.x.closePath(); g.done({ w: .045, fill: .14 }); g.text('₹', X - .22, Y + .18, .62);
      slice(a, m, 0, { hi: 1, w: .04, fill: .3 }); slice(m, b, .16 * f, { hi: 1, w: .04, fill: .3 });
      g.text('%', -.68, -.68, .36, { a: .7 });
    },
    'gst-invoice-maker': function (g) {
      var u = g.loop(7), a = 1 - part(g, u, .9, 1), y = g.mix(-.45, .84, part(g, u, .02, .5)), z = [-.55, -1.6], i;
      g.clip(0, .2, 2, 1.5, function () { g.at(0, y, 0, 1, function () {
        for (i = 0; i <= 10; i++) z.push(-.55 + i * .11, i % 2 ? .06 : -.03); z.push(.55, -1.6); g.line(z, { w: .04, a: a });
        g.x.beginPath(); for (i = 0; i < 3; i++) g.line(-.4, -1.14 + i * .17, i % 2 ? -.02 : .08, -1.14 + i * .17, { a: a * .75, w: .04 }).line(.26, -1.14 + i * .17, .4, -1.14 + i * .17, { a: a * .75, w: .04 });
        g.box(0, -.56, .88, .24, .04, { hi: 1, a: a, fill: .15 }).text('₹', -.28, -.56, .2, { hi: 1, a: a }).line(.02, -.56, .3, -.56, { hi: 1, a: a, w: .05 }); if (a > .5) qr(g, 0, -.24, .32, { a: (a - .5) * 2 });
      }); });
      solid(g, 0, -.68, 1.7, .4, .08, { w: .045, fill: .12 }); g.line(-.62, -.55, .62, -.55, { hi: 1, w: .04 }).disc(.64, -.74, .045, { hi: 1, a: .4 + .6 * g.wave(1.75) }).line(-.66, -.74, -.4, -.74, { a: .6 });
    },
    'image-to-text': function (g) {
      var u = g.loop(8), a = Math.min(1, (1 - u) * 9), f = Math.min(a, u * 9), x = g.mix(-.78, .78, part(g, u, .04, .44)), n = 0;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { var X = c[0] * .82, Y = -.32 + c[1] * .55; g.line(X - c[0] * .22, Y, X, Y, X, Y - c[1] * .22, { w: .05 }); });
      ['अ', 'A', 'த', 'ગ'].forEach(function (c, i) { var X = -.51 + i * .34, d = part(g, u, .09 + i * .085, .19 + i * .085), Y = -.32 + (i % 2 ? .14 : -.14); g.at(X, Y, (g.rnd(i + 3) - .5) * .7, 1, function () { g.text(c, 0, 0, .36, { a: .45 }); }); if (d > 0) { n = i + 1; g.at(X, g.mix(Y, .62, d), (g.rnd(i + 3) - .5) * .7 * (1 - d), 1, function () { g.text(c, 0, 0, .36, { hi: 1, a: a }); }); } });
      g.line(x, -.8, x, .16, { hi: 1, w: .04, a: f * (1 - part(g, u, .42, .5)) }).line(-.8, .87, .8, .87, { a: .5 }).line(-.68 + n * .34, .46, -.68 + n * .34, .76, { hi: 1, a: f * (.3 + .7 * g.wave(1)) });
    },
    'krutidev-unicode': function (g) {
      var s = g.steps(2, 2.6), v = part(g, s[1], .55, .95), th = (s[0] + v) * 3.1416, c = Math.cos(th), hindi = c < 0, k = Math.max(.03, Math.abs(c)), i;
      g.at(0, 0, th, 1, function () { for (i = 0; i < 2; i++) g.at(0, 0, i * 3.1416, 1, function () { g.arc(0, 0, .78, -2.5, -.75, { w: .045, a: .8 }).line(.6, -.69, .571, -.532, .38, -.55, { w: .045, a: .8 }); }); });
      g.x.save(); g.x.scale(k, 1); g.box(0, 0, .96, .96, .14, { w: .045, fill: .1, hi: hindi }).box(0, -.03, .76, .72, .1, { a: .35 }).text(hindi ? 'क' : 'd', 0, -.02, .66, { hi: hindi }); g.x.restore();
    },
    'live-poll': function (g) {
      var i, u, h, X = [-.56, 0, .56];
      g.box(0, -.34, 1.74, 1.08, .07, { w: .045, fill: .05 });
      for (i = 0; i < 3; i++) { h = .2 + .56 * g.wave(8, [.62, .2, .92][i]); g.box(X[i], .08 - h / 2, .3, h, .03, { w: .035, fill: .35, hi: i === 1 }); g.box(X[i], .66, .3, .46, .06, { w: .04, fill: .08 }).text('ABC'[i], X[i], .65, .26, { hi: i === 1 }); }
      for (i = 0; i < 6; i++) { u = g.loop(2.4, i * .37); g.disc(X[i % 3], g.mix(.42, .1, g.ease(u)), .045, { hi: 1, a: fade(u, 5) }); }
    },
    'notice-circular-maker': function (g) {
      var u = g.loop(6), a = fade(u, 12), w = .3 * Math.exp(-7 * u) * Math.cos(u * 34);
      g.line(-.62, .5, -.62, .9, { w: .05 }).line(.62, .5, .62, .9, { w: .05 }).box(0, -.2, 1.78, 1.36, .06, { w: .05, fill: .05 });
      g.at(-.62, -.42, -.06, 1, function () { g.box(0, 0, .34, .46, .02, { a: .4 }).disc(0, -.17, .03, { a: .5 }); }); g.at(.62, 0, .07, 1, function () { g.box(0, 0, .34, .5, .02, { a: .4 }).disc(0, -.19, .03, { a: .5 }); });
      g.at(0, -.72 - .1 * (1 - Math.min(1, u * 12)), w, 1, function () { cut(g, function () { g.box(0, .5, .74, 1.06, .03, { w: 0, fill: a }); }); g.box(0, .5, .74, 1.06, .03, { hi: 1, a: a, w: .045, fill: .12 }).disc(0, .07, .055, { hi: 1, a: a }).line(0, .26, 0, .52, { hi: 1, a: a, w: .1 }).disc(0, .68, .055, { hi: 1, a: a }).line(-.22, .86, .22, .86, { a: a, w: .04 }); });
    },
    'hr-letter-maker': function (g) {
      var u = g.loop(7), e = part(g, u, .04, .3) * (1 - part(g, u, .86, .99)), y = g.mix(.62, 0, e), t = part(g, u, .24, .34) * (1 - part(g, u, .8, .86));
      g.line(-.84, .02, 0, -.5, .84, .02, { a: .4, w: .04 });
      solid(g, 0, -.33 + y, 1.2, 1.1, .04, { w: .04, fill: .08 }); who(g, -.32, -.54 + y, .26); g.line(.02, -.66 + y, .42, -.66 + y, { w: .045 }).line(.02, -.48 + y, .3, -.48 + y, { w: .045, a: .6 }).line(-.44, -.16 + y, .44, -.16 + y, { a: .5, w: .04 });
      cut(g, function () { g.path([-.84, .02, 0, .5, .84, .02, .84, .88, -.84, .88], true).done({ w: 0, fill: 1 }, true); }); g.poly(-.84, .02, 0, .5, .84, .02, .84, .88, -.84, .88, { w: .05, fill: .08 });
      if (t > 0) g.at(.55, .44, 0, t, function () { cut(g, function () { g.ring(0, 0, .26, { fill: 1 }); }); g.ring(0, 0, .26, { hi: 1, w: .045, fill: .2 }).line(-.12, .01, -.03, .11, .13, -.1, { hi: 1, w: .055 }); });
    },
    'pdf-merge-split': function (g) {
      var u = g.loop(7), e = part(g, u, .08, .36) * (1 - part(g, u, .64, .92)), i, k = 1.12 + .22 * e;
      for (i = 2; i >= 0; i--) g.at((i - 1) * g.mix(.57, .13, e), -.12 + (1 - i) * .13 * e, 0, k, function () { cut(g, function () { g.path([-.25, -.4, .1, -.4, .25, -.25, .25, .4, -.25, .4], true).done({ fill: 1 }, true); }); g.poly(-.25, -.4, .1, -.4, .25, -.25, .25, .4, -.25, .4, { w: .04, fill: .1, hi: i === 0 && e > .5 }).line(.1, -.4, .1, -.25, .25, -.25).text(i + 1, -.02, .08, .34, { hi: 1 }); });
      [-1, 1].forEach(function (d) { var X = d * g.mix(.6, .36, e); g.line(X + d * .24, .78, X, .78, { hi: 1, w: .05 }).line(X + d * .1, .68, X, .78, X + d * .1, .88, { hi: 1, w: .05 }); });
    },
    'quotation-maker': function (g) {
      var u = g.loop(7), a = Math.min(1, (1 - u) * 8, u * 8), s = part(g, u, .16, .28), n = part(g, u, .28, .4);
      g.x.beginPath(); g.x.roundRect(-.86, -.86, 1.72, 1.08, .14); g.done({ w: .045, fill: .07 }); cut(g, function () { g.box(-.27, .245, .2, .13, 0, { w: 0, fill: 1 }); }); g.line(-.38, .22, -.46, .37, -.16, .22, { w: .045 });
      g.text('₹900', 0, -.58, .34, { a: a * g.mix(1, .5, n) }).line(-.42, -.52, -.42 + .84 * s, -.52 - .1 * s, { hi: 1, w: .05, a: a * (s > 0) }).at(0, -.14, 0, .7 + .3 * n, function () { g.text('₹750', 0, 0, .5, { hi: 1, a: a * n }); });
      who(g, -.58, .68, .3); who(g, .58, .68 + .03 * Math.sin(Math.min(1, Math.max(0, (u - .45) * 4)) * 12.566), .3, { a: .7 });
    },
    'rent-receipt-maker': function (g) {
      var u = g.loop(6), a = 1 - part(g, u, .9, 1), y = g.mix(-.62, 0, part(g, u, .04, .42)), i;
      g.line(-.88, -.2, 0, -.88, .88, -.2, { w: .055 }).line(-.68, -.34, -.68, .3, -.52, .3, { w: .05 }).line(.68, -.34, .68, .3, .52, .3, { w: .05 }).ring(0, -.42, .13, { w: .04, fill: .15 }).line(-.52, .02, .52, .02, { hi: 1, w: .05 });
      g.clip(0, .5, 2, .92, function () { g.at(0, y, 0, 1, function () { g.box(0, .42, .92, .9, .03, { w: .04, fill: .1, a: a }).text('₹', -.2, .34, .46, { hi: 1, a: a }).line(-.32, .7, .04, .7, { a: a * .7, w: .04 }).box(.24, .36, .26, .32, 0, { hi: 1, a: a, w: .04, dash: [.02, .06], fill: .25 }).line(.16, .7, .34, .7, { a: a * .7, w: .04 }); }); });
    },
    'menu-card-maker': function (g) {
      var s = g.steps(3, 1.5), i, on;
      g.box(0, 0, .96, 1.76, .06, { w: .045, fill: .06 });
      g.line(-.72, -.02, -.72, .8, { w: .05 }).line(-.84, -.62, -.84, -.24, { w: .035 }).line(-.72, -.62, -.72, -.02, { w: .035 }).line(-.6, -.62, -.6, -.24, { w: .035 }).arc(-.72, -.24, .12, 0, 3.1416, { w: .035 });
      g.line(.66, .8, .66, -.62, { w: .05 }).curve(function (u) { return [.66 + .19 * Math.sin(u * 3.1416), -.62 + u * .68]; }, { w: .04 });
      g.arc(0, -.36, .27, 0, 3.1416, { w: .045, fill: .2 }).line(-.33, -.36, .33, -.36, { w: .045 });
      for (i = -1; i < 2; i++) g.curve(function (u) { return [i * .14 + .03 * Math.sin(u * 7 - g.t * 2.5), -.45 - u * .24]; }, { hi: 1, w: .032, a: .35 + .65 * g.wave(3, i * .33) }, 12);
      for (i = 0; i < 3; i++) { on = s[0] === i; g.box(-.29, .16 + i * .26, .15, .15, .01, { w: .03, hi: on }).disc(-.29, .16 + i * .26, .036, { hi: on }).line(-.12, .16 + i * .26, .3, .16 + i * .26, { hi: on, w: .045, a: on ? 1 : .6 }); }
    },
    'salary-tax-calculator': function (g) {
      var u = g.loop(6), a = part(g, u, 0, .08), i, X = -.42, v, x, y;
      function coin(x, y, k, o) { if (!o.a) return; cut(g, function () { g.oval(x, y, .4 * k, .15 * k, { fill: o.a, a: o.a }); }); g.oval(x, y, .4 * k, .15 * k, o); }
      for (i = 0; i < 6; i++) coin(X, .6 - i * .16, 1, { w: .04, fill: .16, a: 1 });
      g.poly(.1, .12, .5, -.18, .9, .12, { w: .05, fill: .1 }).line(.08, .74, .92, .74, { w: .06 }); for (i = 0; i < 3; i++) g.line(.24 + i * .26, .24, .24 + i * .26, .64, { w: .065 });
      for (i = 0; i < 2; i++) { v = part(g, u, .34 - i * .16, .7 - i * .16); x = g.mix(X, .5, v); y = g.mix(.6 - (6 + i) * .16, -.3, v) - Math.sin(v * 3.1416) * .22; coin(x, y, 1 - .35 * v, { hi: 1, w: .04, fill: .3, a: a * (1 - part(g, v, .85, 1)) }); }
      g.curve(function (w) { return [-.9 + w * .96, .68 + Math.sin(w * 3.1416) * .2]; }, { w: .05 });
    },
    'salary-slip-maker': function (g) {
      var u = g.loop(7), a = 1 - part(g, u, .9, 1), i, p, m, n = part(g, u, .28, .38);
      g.box(0, 0, 1.76, 1.6, .05, { w: .045, fill: .05 }).line(-.66, -.8, -.66, .8, { a: .4 }).line(.66, -.8, .66, .8, { a: .4 }); for (i = 0; i < 5; i++) g.ring(-.77, -.6 + i * .3, .04, { a: .6 }).ring(.77, -.6 + i * .3, .04, { a: .6 });
      who(g, -.4, -.5, .22); g.line(-.12, -.58, .48, -.58, { w: .045 }).line(-.12, -.42, .26, -.42, { w: .045, a: .6 });
      g.text('+', -.3, -.14, .44).text('−', .3, -.14, .44);
      for (i = 0; i < 2; i++) { p = part(g, u, .02 + i * .05, .1 + i * .05); m = part(g, u, .14 + i * .05, .22 + i * .05); g.line(-.52, .08 + i * .13, -.52 + .44 * p, .08 + i * .13, { w: .06, a: a * (p > 0) }).line(.18, .08 + i * .13, .18 + (.26 - i * .1) * m, .08 + i * .13, { w: .06, a: a * .7 * (m > 0) }); }
      g.box(0, .53, 1.08, .32, .05, { hi: 1, w: .045 }).box(-.54 + .54 * n, .53, 1.08 * n, .32, .05, { hi: 1, w: 0, fill: .35 * a }).text('₹', 0, .53, .28, { hi: 1, a: .3 + .7 * n * a });
    },
    'screen-recorder': function (g) {
      var s = Math.floor(g.t % 10), x = -.42 + .24 * Math.sin(g.t * .785), y = -.1 + .12 * Math.sin(g.t * 1.571);
      g.box(0, -.14, 1.78, 1.24, .07, { w: .05, fill: .05 }).line(0, .5, 0, .78, { w: .05 }).line(-.36, .82, .36, .82, { w: .055 });
      g.ring(-.66, -.54, .1, { hi: 1 }).disc(-.66, -.54, .06, { hi: 1, a: .25 + .75 * g.wave(1.6667) }).text('0:0' + s, -.18, -.54, .28, { hi: 1 });
      g.poly(x, y, x, y + .34, x + .09, y + .26, x + .15, y + .38, x + .21, y + .35, x + .15, y + .23, x + .26, y + .23, { hi: 1, w: .035, fill: .35 });
      g.ring(.5, .1, .28, { w: .045, fill: .14 }).ring(.5, .02, .1, { w: .04 }).arc(.5, .36, .2, 3.6, 5.82, { w: .04 }); g.arc(.5, .1, .28 + .07 * g.wave(1.25), -.9, .9, { hi: 1, a: .8 });
    },
    'pdf-sign-fill': function (g) {
      var u = g.loop(7), a = 1 - part(g, u, .9, 1), p = [], i, v, q;
      for (i = 0; i <= 70; i++) { v = i / 70; q = .06 + .2 * Math.exp(-v * 5) + .09 * Math.exp(-Math.pow((v - .62) * 9, 2)); p.push(-.52 + v * .96 + (.05 + q * .35) * Math.sin(v * 34), .54 - q * (1 - Math.cos(v * 34))); }
      g.poly(-.78, -.88, .46, -.88, .78, -.56, .78, .88, -.78, .88, { w: .045, fill: .05 }).line(.46, -.88, .46, -.56, .78, -.56, { w: .04 });
      g.box(-.5, -.5, .24, .24, .03, { w: .04 }).line(-.24, -.5, .22, -.5, { w: .045, a: .6 }).trace([-.57, -.5, -.51, -.42, -.36, -.64], part(g, u, .6, .68), { hi: 1, w: .05, a: a * (u > .61) });
      g.line(-.6, .62, .6, .62, { w: .035, dash: [.04, .08], a: .8 }); q = g.trace(p, part(g, u, .04, .56), { hi: 1, w: .045, a: a });
      g.at(q[0], q[1], .62, 1, function () { cut(g, function () { g.path([0, 0, -.09, -.18, -.09, -.62, .09, -.62, .09, -.18], true).done({ fill: a }, true); }); g.poly(0, 0, -.09, -.18, -.09, -.62, .09, -.62, .09, -.18, { w: .035, fill: .25, a: a }).line(-.09, -.18, .09, -.18, { a: a }); });
    },
    'stock-register': function (g) {
      var u = g.loop(9), i, j, v, s, w = part(g, u, .24, .28) * (1 - part(g, u, .58, .64));
      function crate(x, y, k, o) { g.at(x, y, 0, k, function () { g.box(0, 0, .4, .4, .03, o).line(0, -.2, 0, -.06, { w: .06, hi: o.hi, a: o.a }); }); }
      g.line(-.84, -.88, -.84, .88, { w: .055 }).line(.84, -.88, .84, .88, { w: .055 }); for (i = 0; i < 3; i++) g.line(-.84, -.3 + i * .57, .84, -.3 + i * .57, { w: .05 });
      for (i = 0; i < 2; i++) for (j = 0; j < 3 - i; j++) crate(-.5 + j * .5, -.54 + i * .57, 1, { w: .035, fill: .14, a: .85 });
      for (j = 0; j < 3; j++) { v = part(g, u, .18 - j * .07, .25 - j * .07); s = part(g, u, .66 + j * .1, .75 + j * .1); if (j === 0) { v = 0; s = 1; } crate(-.5 + j * .5, .6 - .3 * (v - (v > 0 ? s : 0)) * .5, 1, { w: .04, fill: .25, hi: 1, a: v > 0 ? Math.max(1 - v, s) : 1 }); }
      g.poly(.25, .4, .47, .78, .03, .78, { hi: 1, w: .045, a: w }).line(.25, .54, .25, .64, { hi: 1, w: .045, a: w }).disc(.25, .715, .02, { hi: 1, a: w });
    },
    'timezone-meeting-planner': function (g) {
      var i, r, m = g.t * .9; 
      [[-.46, 0], [.46, 5.5]].forEach(function (c, k) { var h = m / 12 + .8 + c[1] * .5236, n = m + (k ? 3.1416 : 0); g.ring(c[0], -.44, .4, { w: .05, fill: .07 }); for (i = 0; i < 4; i++) g.line(c[0] + .32 * Math.cos(i * 1.5708), -.44 + .32 * Math.sin(i * 1.5708), c[0] + .28 * Math.cos(i * 1.5708), -.44 + .28 * Math.sin(i * 1.5708), { a: .7 }); g.line(c[0], -.44, c[0] + .17 * Math.sin(h), -.44 - .17 * Math.cos(h), { hi: 1, w: .055 }).line(c[0], -.44, c[0] + .27 * Math.sin(n), -.44 - .27 * Math.cos(n), { hi: 1, w: .035 }); });
      g.clip(0, .5, 2, .8, function () { g.ring(0, .98, .74, { w: .05, fill: .08 }).arc(0, .2, .72, .5, 2.64, { a: .5 }); for (i = 0; i < 4; i++) { r = Math.cos((i + g.loop(6)) * .7854); g.x.beginPath(); g.x.ellipse(0, .98, Math.abs(r) * .74, .74, 0, r > 0 ? -1.5708 : 1.5708, r > 0 ? 1.5708 : 4.7124); g.done({ a: .5 }); } });
      g.line(-.46, -.02, -.46, .38, { a: .7, dash: [.03, .07] }).line(.46, -.02, .46, .38, { a: .7, dash: [.03, .07] }).disc(-.46, .4, .055, { hi: 1 }).disc(.46, .4, .055, { hi: 1 }); g.curve(function (u) { return [-.46 + .92 * u, .4 - .3 * Math.sin(u * 3.1416)]; }, { a: .5 }); r = g.wave(4); g.disc(-.46 + .92 * r, .4 - .3 * Math.sin(r * 3.1416), .04, { hi: 1 });
    },
    'udhaar-khata': function (g) {
      var u = g.wave(5), i, x = g.mix(-.46, .46, u), y = -.24 - .4 * Math.sin(u * 3.1416);
      g.curve(function (v) { return [g.mix(-.46, .46, v), -.24 - .4 * Math.sin(v * 3.1416)]; }, { a: .5, dash: [.04, .08] });
      [-1, 1].forEach(function (d) { var on = g.ease(d < 0 ? 1 - u * 2.5 : u * 2.5 - 1.5); g.poly(0, .12, d * .45, -.02, d * .88, .02, d * .88, .74, d * .45, .7, 0, .86, { w: .05, fill: .08 }); for (i = 0; i < 3; i++) g.ring(d * .45 - .24, .2 + i * .18, .05, { w: .03 }).line(d * .45 - .1, .2 + i * .18, d * .45 + .22, .2 + i * .18, { w: .045, a: .7 }); g.disc(d * .45 - .24, .2, .05, { hi: 1, a: on }).line(d * .45 - .1, .2, d * .45 + .22, .2, { hi: 1, w: .055, a: on }); });
      g.at(x, y, 0, 1, function () { cut(g, function () { g.disc(0, 0, .25); }); g.ring(0, 0, .25, { hi: 1, w: .05, fill: .18 }).text('₹', 0, 0, .32, { hi: 1 }); });
    },
    'upi-qr-standee': function (g) {
      var u = g.loop(6), e = part(g, u, .04, .2) * (1 - part(g, u, .84, .98)), t = part(g, u, .36, .46) * (1 - part(g, u, .8, .86)), y = g.mix(-.8, .1, g.wave(1.5));
      g.box(-.18, -.2, 1.2, 1.36, .07, { w: .05, fill: .05 }).poly(-.62, .5, .26, .5, .46, .84, -.82, .84, { w: .05, fill: .1 }); qr(g, -.18, -.28, .98); g.text('₹', -.18, .34, .22);
      g.at(g.mix(.6, .52, e), g.mix(.4, .28, e), .1, 1, function () { solid(g, 0, 0, .54, 1, .08, { hi: 1, w: .045, fill: .1 }); if (t > 0) g.ring(0, -.04, .17 * t, { hi: 1, w: .04, fill: .25 }).trace([-.08, -.03, -.02, .04, .09, -.11], t, { hi: 1, w: .045 }); else g.line(-.17, g.mix(-.28, .28, g.wave(1.2)), .17, g.mix(-.28, .28, g.wave(1.2)), { hi: 1, a: e }); g.line(-.06, .4, .06, .4, { a: .7 }); });
    },
    'visiting-card-maker': function (g) {
      var e = .3 + .7 * g.wave(6, .1), i;
      for (i = 3; i >= 0; i--) g.at(-.54, .64, -.17 * i * e, 1, function () { solid(g, .68, -.4, 1.36, .8, .06, { w: .045, fill: i ? .05 : .1, a: i ? .55 : 1 }); });
      who(g, -.24, .16, .3, { hi: 1, w: .045 }); g.line(.08, .04, .56, .04, { hi: 1, w: .06 }).line(.08, .21, .26, .21, { w: .045, a: .7 }).line(-.4, .48, .22, .48, { w: .045, a: .7 }); qr(g, .54, .36, .36);
    }
  });
})();
EDU_ART.add({
  'invoice-maker': function (g) {
    /* an invoice writes itself line by line; the coins beside it take turns, so the total stands in rupees, dollars or euros; at the end the "paid" tick lands */
    var u = g.loop(8), k = function (a, b) { return g.ease(Math.max(0, Math.min(1, (u - a) / (b - a)))); }, a = 1 - k(.93, .99), S = ['₹', '$', '€'], n = Math.min(2, Math.floor(u / .2)), s = k(.6, .68), i, p, y;
    g.box(-.27, 0, 1.18, 1.76, .08, { w: .05, fill: .07 }).disc(-.65, -.62, .12, { a: .8 }).line(-.42, -.68, .06, -.68, { w: .05 }).line(-.42, -.55, -.12, -.55, { w: .04, a: .55 }).line(-.74, -.36, .2, -.36, { w: .04, a: .6 });
    for (i = 0; i < 3; i++) { p = k(.02 + i * .1, .1 + i * .1); y = -.17 + i * .19; if (p > .02) g.line(-.7, y, -.7 + .5 * p, y, { w: .05, a: a }).line(.16 - .2 * p, y, .16, y, { w: .05, a: a }); }
    g.box(-.27, .59, .94, .34, .06, { hi: 1, w: .045, fill: .16 }).text(S[n], -.52, .595, .3, { hi: 1 }).line(-.26, .59, .06, .59, { hi: 1, w: .06, a: .5 + .5 * g.wave(2) });
    for (i = 0; i < 3; i++) { p = i === n; g.ring(.65, -.66 + i * .45, .19, { hi: p, w: .04, fill: p ? .3 : .08, a: p ? 1 : .6 }).text(S[i], .65, -.655 + i * .45, .24, { hi: p, a: p ? 1 : .7 }); }
    if (s > .02) g.at(.62, .67, -.2, 1.5 - .5 * s, function () { g.ring(0, 0, .2, { hi: 1, w: .05, fill: .35, a: a * s }).line(-.09, .01, -.02, .08, .11, -.08, { hi: 1, w: .06, a: a * s }); });
  }
});
/* a laptop ten minutes before the call: a face in the camera picture, the loudness of the microphone, then the tick */
EDU_ART.add({ 'mic-camera-test': function (g) {
  var u = g.loop(6.4), i, h, k = g.ease((u - .55) / .07) * (1 - g.ease((u - .94) / .05)), n = .02 * g.wave(3.2), q = g.ease((u - .6) / .12);
  g.box(0, -.2, 1.5, 1.06, .1, { w: .05, fill: .1 }).poly(-.66, .4, .66, .4, .88, .66, -.88, .66, { w: .05, fill: .1 }).line(-.2, .55, .2, .55, { w: .04 });
  g.disc(0, -.63, .03, { hi: 1, a: .55 + .45 * g.wave(1.6) });
  g.ring(-.34, -.3 + n, .15, { w: .05, fill: .14 }).arc(-.34, .24 + n * .5, .27, 3.42, 6, { w: .05 });
  for (i = 0; i < 5; i++) { h = .06 + (.13 + .1 * ((i * 2 + 1) % 3)) * Math.abs(g.wave(.9 + (i % 3) * .37, i * .31)); g.line(.12 + i * .125, -.16 - h, .12 + i * .125, -.16 + h, { hi: 1, w: .05, a: 1 - k }); }
  g.ring(.37, -.16, .26, { w: .045, fill: .18, a: k }); if (k > .02) g.trace([.25, -.15, .34, -.05, .5, -.27], q, { hi: 1, w: .07, a: k });
} });
/* a photo of a place: the pin drops onto the spot, the band slides up from the lower edge and date and place are written on it line by line; a clock hand turns in the corner of the band */
EDU_ART.add({ 'photo-date-stamp': function (g) {
  var u = g.loop(7.5, .12), gone = 1 - g.ease((u - .93) / .07), drop = g.ease(u / .14), hop = u > .14 && u < .24 ? Math.sin((u - .14) / .1 * 3.1416) * .07 : 0, up = g.ease((u - .2) / .14) * gone;
  var py = g.mix(-.36, -.02, drop) - hop, a = drop * gone, lines = [[-.24, .62, .06], [-.24, .3, .045], [-.24, .48, .045]], top = .22;
  g.box(0, 0, 1.76, 1.5, .1, { w: .05, fill: .05 });
  g.clip(0, 0, 1.68, 1.42, function () {
    g.line(-.86, .22, -.5, -.18, -.24, .1, .1, -.32, .5, .12, .66, -.04, .86, .2, { w: .045, a: .6 }).ring(-.52, -.46, .11, { w: .04, a: .6, fill: .25 });
    g.oval(.1, .08, .16 * drop, .05 * drop, { w: .03, a: .7 * a });
    g.box(0, top + .3 + (1 - up) * .62, 1.7, .56, .02, { hi: 1, w: .035, fill: .2, a: Math.max(up, .001) });
    if (up > .02) g.at(0, (1 - up) * .62, 0, 1, function () {
      var y = top + .29; g.ring(-.55, y, .17, { hi: 1, w: .045, a: up }).line(-.55, y, -.55, y - .1, { hi: 1, w: .04, a: up }); g.at(-.55, y, g.t * 1.4, 1, function () { g.line(0, 0, .075, 0, { hi: 1, w: .04, a: up }); });
      lines.forEach(function (l, i) { var k = g.ease((u - .34 - i * .1) / .1); if (k > 0) g.line(l[0], y - .15 + i * .15, g.mix(l[0], l[1], k), y - .15 + i * .15, { hi: 1, w: l[2] + .015, a: up }); });
    });
  });
  if (a > 0) g.at(.1, py, 0, 1, function () { var x = g.x; x.beginPath(); x.moveTo(0, .1); x.bezierCurveTo(-.06, -.05, -.21, -.13, -.21, -.29); x.arc(0, -.29, .21, 3.1416, 6.2832); x.bezierCurveTo(.21, -.13, .06, -.05, 0, .1); x.closePath(); g.done({ hi: 1, w: .05, fill: .3, a: a }); g.disc(0, -.29, .075, { hi: 1, a: a }); });
} });
/* a fixed page on the left, an open page on the right: line after line flies over, then a cursor writes on in the last line */
EDU_ART.add({ 'pdf-to-word': function (g) {
  var u = g.loop(8), gone = g.ease(Math.max(0, Math.min(1, (u - .9) / .08))), i, W = [.46, .5, .38, .5, .3], y = function (k) { return -.34 + k * .2; };
  g.path([-.88, -.62, -.36, -.62, -.12, -.38, -.12, .66, -.88, .66], true).done({ w: .045, fill: .1 }); g.line(-.36, -.62, -.36, -.38, -.12, -.38, { w: .04 });
  g.box(.5, .08, .76, 1.44, .05, { w: .055, fill: .05 });
  for (i = 0; i < 5; i++) {
    var p = Math.max(0, Math.min(1, (u - .05 - i * .1) / .15)), e = g.ease(p), a = 1 - gone, n = W[i];
    g.line(-.76, y(i), -.76 + n, y(i), { w: .06, a: .55 });
    if (p > 0) { var x = g.mix(-.76, .24, e), h = y(i) - .3 * Math.sin(Math.PI * e) * (1 - e * .4) - .08 * e; g.line(x, h, x + n, h, { hi: 1, w: .07, a: a }); }
  }
  var t = Math.max(0, Math.min(1, (u - .64) / .2)), end = .24 + g.mix(0, .5, g.steps ? Math.round(t * 5) / 5 : t), yy = .62, on = u > .6 && (u < .84 || Math.sin(u * 8 * 7) > -.2) ? 1 : 0;
  if (t > 0) g.line(.24, yy, end, yy, { hi: 1, w: .07, a: 1 - gone });
  g.line(end + .05, yy - .1, end + .05, yy + .1, { hi: 1, w: .05, a: (u > .6 ? on : .35) * (1 - gone) + .35 * gone });
} });
/* above a page of a PDF, below the empty cells of a sheet: the numbers of the page drop into their cells one after the other, then the sum lights up */
EDU_ART.add({ 'pdf-to-excel': function (g) {
  var u = g.loop(8), gone = g.ease(Math.max(0, Math.min(1, (u - .92) / .07))), X = [-.6, -.02, .56], i, k, n = 0, keep = 1 - gone;
  g.path([-.52, -.06, -.52, -.88, .3, -.88, .52, -.66, .52, -.06]).done({ w: .045, fill: .08 }); g.line(.3, -.88, .3, -.66, .52, -.66, { w: .04 });
  g.box(0, .42, 1.76, .92, .05, { w: .055, fill: .05 });
  for (i = 0; i < 3; i++) g.line(-.88, .19 + i * .23, .88, .19 + i * .23, { w: .03, a: .6 });
  for (i = 0; i < 2; i++) g.line(X[i] + .29, -.04, X[i] + .29, .88, { w: .03, a: .6 });
  for (i = 0; i < 3; i++) g.line(X[i] - .15, .075, X[i] + .15, .075, { w: .07, a: .9 });
  for (k = 0; k < 2; k++) for (i = 0; i < 3; i++, n++) {
    var p = Math.max(0, Math.min(1, (u - .04 - n * .085) / .13)), e = g.ease(p), x0 = -.27 + i * .27, y0 = -.5 + k * .22, w = [.1, .07, .09][i], v = [.17, .12, .15][i];
    g.line(x0 - w, y0, x0 + w, y0, { w: .06, a: p > 0 ? .3 + .4 * gone : .7 });
    if (p > 0) { var x = g.mix(x0, X[i], e), y = g.mix(y0, .305 + k * .23, e * e), q = g.mix(w, v, e); g.line(x - q, y, x + q, y, { hi: 1, w: .075, a: keep }); }
  }
  var s = g.ease(Math.max(0, Math.min(1, (u - .66) / .08))), b = .5 + .5 * Math.sin(Math.max(0, u - .66) * 38);
  if (s > 0) { g.box(X[2], .765, .5, .17, .03, { hi: 1, w: .045, fill: .25 * b, a: s * keep }); g.line(X[2] - .15 * s, .765, X[2] + .15 * s, .765, { hi: 1, w: .075, a: s * keep }); }
} });
EDU_ART.add({
  'letterhead-maker': function (g) {
    /* three sheets one behind the other: the round logo and the name are written on the first one, and at once stand on the two behind it as well; then the letter itself is written below */
    var s = g.loop(8) * 8, out = 1 - g.ease((s - 7.2) / .7), logo = g.ease((s - .2) / .6), name = g.ease((s - .7) / .8), k, i;
    for (k = 2; k >= 0; k--) {
      var x = -.14 + k * .14, y = .15 - k * .14, on = k ? g.ease((s - 1.5 - k * .35) / .5) : 1, a = k ? .45 : 1;
      g.box(x, y, 1.12, 1.42, .05, { w: .045, fill: k ? .03 : .08, a: a });
      if (logo > 0 && on > 0) g.disc(x - .36, y - .5, .1 * (k ? on : logo), { hi: 1, a: out * (k ? .75 : 1) });
      if (name > 0 && on > 0) { var L = x - .18, W = .58 * (k ? on : name); g.line(L, y - .54, L + W, y - .54, { hi: 1, w: .075, a: out * (k ? .75 : 1) }); if (!k) g.line(L, y - .42, L + W * .7, y - .42, { hi: 1, w: .035, a: out }); }
      if (!k) g.line(x - .46, y - .3, x - .46 + .92 * name, y - .3, { w: .035, a: out });
    }
    for (i = 0; i < 4; i++) { var u = g.ease((s - 3 - i * .7) / .7); if (u > 0) g.line(-.62, .04 + i * .18, -.62 + [.92, .84, .92, .5][i] * u, .04 + i * .18, { w: .04, a: .6 * out }); }
  }
});
