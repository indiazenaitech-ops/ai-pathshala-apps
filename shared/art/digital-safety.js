/* The drawings of the tools in "digital-safety". What g can do: shared/art.js. */
EDU_ART.add({
  /* the face is found, then covered with squares */
  'face-blur': function (g) {
    var v = g.ease(g.wave(6) * 1.9 - .3), i, j, a, q = .6 + .05 * g.wave(3);
    g.x.beginPath(); g.x.moveTo(-.8, .88); g.x.bezierCurveTo(-.76, .45, -.4, .42, 0, .42); g.x.bezierCurveTo(.4, .42, .76, .45, .8, .88); g.done({ w: .05 });
    g.oval(0, -.2, .4, .5, { w: .05, a: 1 - v * .85 }); if (v < 1) g.disc(-.15, -.26, .045, { a: 1 - v }).disc(.15, -.26, .045, { a: 1 - v }).arc(0, -.12, .2, .5, 2.64, { w: .045, a: 1 - v });
    for (i = 0; i < 5; i++) for (j = 0; j < 6; j++) if (Math.hypot((i - 2) / 2.5, (j - 2.5) / 3) < .98) { a = g.ease(v * 2 - g.rnd(i * 7 + j)); if (a) g.box(-.36 + i * .18, -.65 + j * .18, .165, .165, .015, { w: 0, fill: .2 + .7 * g.rnd(i * 11 + j * 3), a: a }); }
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { var x = c[0] * q, y = -.22 + c[1] * (q - .04); g.line(x - c[0] * .2, y, x, y, x, y - c[1] * .2, { hi: 1, w: .05 }); });
  },
  /* the glass goes over the news and shows what is behind it */
  'fake-news-detective': function (g) {
    var a = 6.2832 * g.loop(8), x = .12 + .26 * Math.cos(a), y = .02 + .3 * Math.sin(a), k = g.ease(g.wave(8, .12) * 3 - 1);
    g.box(-.12, 0, 1.4, 1.7, .06, { w: .045, fill: .05 }).box(-.12, -.62, 1.1, .2, .03, { fill: .5, a: .8 }).box(-.42, -.14, .5, .46, .03, { fill: .15 }).line(-.64, .06, -.46, -.14, -.36, -.04, -.28, -.12, -.2, .06, { a: .7 });
    [-.32, -.14, .04].forEach(function (q) { g.line(.02, q, .42, q, { w: .05, a: .5 }); }); [.32, .5, .68].forEach(function (q, i) { g.line(-.66, q, i === 2 ? .1 : .42, q, { w: .05, a: .5 }); });
    g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.x.globalAlpha = 1; g.x.beginPath(); g.x.arc(x, y, .4, 0, 6.2832); g.x.fill(); g.x.restore();
    g.line(x + .29, y + .29, x + .5, y + .5, { w: .12 }).ring(x, y, .4, { w: .06, hi: 1, fill: .1 });
    g.line(x - .16, y - .16, x + .16, y + .16, { w: .08, hi: 1, a: k }).line(x + .16, y - .16, x - .16, y + .16, { w: .08, hi: 1, a: k }).text('?', x, y, .56, { hi: 1, a: 1 - k });
  },
  /* the longer the password, the fuller the bar, and the lock closes */
  'password-checker': function (g) {
    var u = g.loop(7), v = u < .86 ? Math.min(u / .62, 1) : 1 - g.ease((u - .86) / .14), n = v * 6, shut = g.ease(v * 6 - 5), i, y = -.44 - .16 * (1 - shut);
    g.x.beginPath(); g.x.moveTo(-.27, -.28); g.x.lineTo(-.27, y); g.x.arc(0, y, .27, Math.PI, 0); g.x.lineTo(.27, y + .16); g.done({ w: .08, hi: shut > .5 });
    g.box(0, .06, .92, .68, .12, { w: .05, fill: .1 + .2 * shut }); for (i = 0; i < 6; i++) { g.disc(-.325 + i * .13, .06, .022, { a: .4 }); g.disc(-.325 + i * .13, .06, .048 * g.ease(n - i), { hi: 1 }); }
    for (i = 0; i < 4; i++) { g.box(-.63 + i * .42, .68, .36, .16, .06, { a: .5 }); var z = .36 * g.ease(v * 4 - i); g.box(-.81 + i * .42 + z / 2, .68, z, .16, .06, { w: 0, fill: .4 + .2 * i, hi: 1 }); }
  },
  /* a message as bait on a hook, and a fish that thinks twice */
  'phishing-spotter': function (g) {
    var s = (g.wave(5) - .5) * .14, f = g.wave(6, .1), x = g.mix(.52, .36, f), y = .56 + .04 * Math.sin(g.t * 1.6), w = .07 * Math.sin(g.t * 4.2);
    g.at(-.2, -.95, s, 1, function () { g.line(0, .06, 0, .98, { w: .035 }).ring(0, 1.02, .05, { w: .035 }); g.x.beginPath(); g.x.moveTo(0, 1.07); g.x.lineTo(0, 1.42); g.x.arc(-.22, 1.42, .22, 0, Math.PI); g.x.lineTo(-.44, 1.32); g.done({ hi: 1, w: .06 }); g.line(-.44, 1.3, -.32, 1.43, { hi: 1, w: .05 });
      g.x.save(); g.x.globalCompositeOperation = 'destination-out'; g.x.globalAlpha = 1; g.x.fillRect(-.52, .3, 1.04, .6); g.x.restore(); g.poly(-.52, .28, .52, .28, .52, .84, -.08, .84, -.26, 1.02, -.26, .84, -.52, .84, { w: .05, fill: .14 }).text('₹', -.2, .56, .42, { hi: 1 }).line(.04, .48, .36, .48, { w: .05 }).line(.04, .64, .26, .64, { w: .05 }); });
    g.at(x, y, 0, 1.12, function () { g.x.beginPath(); g.x.moveTo(-.28, 0); g.x.quadraticCurveTo(-.02, -.28, .22, 0); g.x.quadraticCurveTo(-.02, .28, -.28, 0); g.done({ w: .045, fill: .2 }); g.poly(.2, 0, .32, -.13 + w, .32, .13 + w, { w: .04, fill: .2 }).disc(-.13, -.04, .03, { hi: 1 }); });
  },
  /* the kind boss at work: the mask slips */
  'workplace-scam-drill': function (g) {
    var v = g.ease(g.wave(7, .13) * 1.6 - .3), b = g.x;
    b.beginPath(); b.moveTo(-.85, .88); b.bezierCurveTo(-.8, .45, -.5, .36, -.2, .3); b.lineTo(0, .5); b.lineTo(.2, .3); b.bezierCurveTo(.5, .36, .8, .45, .85, .88); g.done({ w: .05, fill: .07 });
    g.poly(-.07, .5, .07, .5, .1, .88, -.1, .88, { w: .035, fill: .45 }); g.oval(0, -.24, .4, .48, { w: .05, fill: .06 });
    g.line(-.26, -.4, -.08, -.3, { w: .055, hi: 1 }).line(.26, -.4, .08, -.3, { w: .055, hi: 1 }).disc(-.16, -.24, .04, { hi: 1 }).disc(.16, -.24, .04, { hi: 1 }).line(-.18, .02, -.09, -.05, 0, .02, .09, -.05, .18, .02, { w: .045, hi: 1 });
    g.at(.36 * v, -.24 + .16 * v, .45 * v, 1 - .08 * v, function () { function m() { b.beginPath(); b.moveTo(-.42, -.38); b.quadraticCurveTo(0, -.54, .42, -.38); b.bezierCurveTo(.46, .1, .3, .42, 0, .5); b.bezierCurveTo(-.3, .42, -.46, .1, -.42, -.38); b.closePath(); }
      b.save(); b.globalCompositeOperation = 'destination-out'; b.globalAlpha = 1; m(); b.fill(); b.restore(); m(); g.done({ w: .05, fill: .28 }); g.arc(-.17, -.08, .09, 3.4, 6.03, { w: .05 }).arc(.17, -.08, .09, 3.4, 6.03, { w: .05 }).arc(0, .06, .22, .35, 2.8, { w: .05 }); });
  }
});
