/* The drawings of the tools in "coding". What g can do: shared/art.js. */
EDU_ART.add({
  'logic-gates': function (g) {
    var s = g.steps(4, 1.3), a = s[0] >> 1, b = s[0] & 1, on = a & b, u = g.ease(s[1] * 1.6);
    g.line(-.85, -.28, -.3, -.28, { a: a ? 1 : .45, hi: a }).line(-.85, .28, -.3, .28, { a: b ? 1 : .45, hi: b });
    g.x.beginPath(); g.x.moveTo(-.3, -.5); g.x.lineTo(.02, -.5); g.x.arc(.02, 0, .5, -1.5708, 1.5708); g.x.lineTo(-.3, .5); g.x.closePath(); g.done({ w: .045, fill: .1 });
    g.line(.52, 0, .72, 0, { a: on ? 1 : .45, hi: on }).ring(.8, 0, .09, { hi: on, fill: on ? .9 : .05 });
    if (a) g.spark([-.85, -.28, -.3, -.28], u); if (b) g.spark([-.85, .28, -.3, .28], u);
    g.text(a ? '1' : '0', -.72, -.5, .26, { hi: a }).text(b ? '1' : '0', -.72, .52, .26, { hi: b });
  },
  'turtle-coding': function (g) {
    var p = [], i, n = 14, a = -1.57, x = 0, y = 0, l = .12; for (i = 0; i < n; i++) { p.push(x, y); x += Math.cos(a) * l; y += Math.sin(a) * l; a += 1.5708; l += .1; } var u = g.loop(8) * 1.25, q = g.trace(p, 1, { a: .2, w: .02 }); q = g.trace(p, u, { hi: 1, w: .035 });
    g.at(q[0], q[1], q[2], 1, function () { g.oval(0, 0, .14, .11, { fill: .5 }).disc(.18, 0, .045, { hi: 1 }).line(-.02, -.1, .02, .1, { w: .015 }); [[.1, .12], [.1, -.12], [-.1, .12], [-.1, -.12]].forEach(function (f) { g.disc(f[0], f[1], .03); }); });
  }
});
