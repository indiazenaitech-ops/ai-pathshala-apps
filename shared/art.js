/* The moving line drawings of the tools: one for every tool, used on the glass cards of the home page (ai/js/holo.js) and on the tiles of the
 * topic pages. The drawings themselves are in shared/art/<category>.js: EDU_ART.add({ 'gst-calculator': function (g) { ... } }).
 * A drawing is a function that paints one moment: g.t is the time in seconds. The picture goes from -1 to 1 both ways (y down); keep to -0.92 .. 0.92.
 * Looks: strokes glow in the card's colour; { hi: 1 } is the bright, moving part. No pictures, no network, nothing to download but this text.
 * How to write one, and how to look at it: tools/art.md. */
(function () {
  'use strict';
  /* an iPhone before iOS 16 has no round corners on a canvas */
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
  var A = window.EDU_ART = window.EDU_ART || {}; if (A.paint) return;
  var made = A.made = {}, loads = {}, HERE = (document.currentScript && document.currentScript.src || '/shared/art.js').replace(/art\.js.*$/, '');
  A.add = function (set) { for (var k in set) made[k] = set[k]; };
  A.has = function (slug) { return !!made[slug]; };
  /* the drawings of one category, asked for when they are needed; resolves in any case (a card without its drawing is still a card) */
  A.load = function (cat) {
    return loads[cat] || (loads[cat] = new Promise(function (done) { var s = document.createElement('script'); s.src = HERE + 'art/' + cat + '.js'; s.async = true; s.onload = function () { done(true); }; s.onerror = function () { delete loads[cat]; done(false); }; document.head.appendChild(s); }));
  };

  function mixWhite(c, k) { var n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, f = function (v) { return Math.round(v + (255 - v) * k); }; return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')'; }
  function shade(c, k) { var n = parseInt(c.slice(1), 16); return 'rgb(' + Math.round((n >> 16) * k) + ',' + Math.round((n >> 8 & 255) * k) + ',' + Math.round((n & 255) * k) + ')'; }

  function G(x, color, light) { this.x = x; this.light = light; this.main = light ? shade(color, .62) : color; this.high = light ? shade(color, .4) : mixWhite(color, .68); this.t = 0; }
  var P = G.prototype, OPT = {};
  /* o: w = width of the line (default .03), hi = bright, a = strength 0..1, fill = strength of the filling, dash = [on, off], off = where the dashes start */
  P.done = function (o, noStroke) {
    o = o || OPT; var x = this.x, a = o.a === undefined ? 1 : o.a, w = o.w || .03, c = o.hi ? this.high : this.main; if (a <= 0) return this;
    if (o.fill) { x.globalAlpha = a * o.fill; x.fillStyle = c; x.fill(); }
    if (noStroke) return this;
    x.strokeStyle = c; if (o.dash) { x.setLineDash(o.dash); x.lineDashOffset = o.off || 0; }
    if (!this.light) { x.globalAlpha = a * .13; x.lineWidth = w * 4.6; x.stroke(); x.globalAlpha = a * .22; x.lineWidth = w * 2.3; x.stroke(); }
    x.globalAlpha = a * (o.hi ? 1 : .9); x.lineWidth = w; x.stroke(); if (o.dash) x.setLineDash([]); return this;
  };
  function split(args) { var a = Array.prototype.slice.call(args), o = typeof a[a.length - 1] === 'object' && !Array.isArray(a[a.length - 1]) ? a.pop() : undefined; if (Array.isArray(a[0])) a = a[0]; return [a, o]; }
  P.path = function (p, close) { var x = this.x; x.beginPath(); for (var i = 0; i < p.length; i += 2) x[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); if (close) x.closePath(); return this; };
  P.line = function () { var s = split(arguments); return this.path(s[0]).done(s[1]); };                       /* line(x1,y1, x2,y2, ... , o) */
  P.poly = function () { var s = split(arguments); return this.path(s[0], true).done(s[1]); };                 /* the same, closed */
  P.ring = function (x, y, r, o) { this.x.beginPath(); this.x.arc(x, y, Math.max(r, 0), 0, 6.2832); return this.done(o); };
  P.oval = function (x, y, rx, ry, o) { this.x.beginPath(); this.x.ellipse(x, y, Math.max(rx, 0), Math.max(ry, 0), 0, 0, 6.2832); return this.done(o); };
  P.arc = function (x, y, r, a, b, o) { this.x.beginPath(); this.x.arc(x, y, Math.max(r, 0), a, b); return this.done(o); };
  P.disc = function (x, y, r, o) { o = o || OPT; var c = this.x, a = o.a === undefined ? 1 : o.a; if (a <= 0 || r <= 0) return this; c.fillStyle = o.hi ? this.high : this.main;
    if (!this.light) { c.globalAlpha = a * .16; c.beginPath(); c.arc(x, y, r * 2.1, 0, 6.2832); c.fill(); } c.globalAlpha = a; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); return this; };
  P.box = function (x, y, w, h, r, o) { var c = this.x; w = Math.max(w, 0); h = Math.max(h, 0); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, Math.min(r || 0, w / 2, h / 2)); return this.done(o, o && o.w === 0); };   /* x,y = the middle; w: 0 = filling only */
  P.text = function (s, x, y, size, o) { o = o || OPT; var c = this.x, a = o.a === undefined ? 1 : o.a; if (a <= 0) return this; c.save(); c.translate(x, y); c.scale(.01, .01); c.font = (o.bold === 0 ? '500 ' : '700 ') + size * 100 + 'px "Anek Latin","Anek Devanagari","Noto Sans","Nirmala UI",system-ui,sans-serif'; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.fillStyle = o.hi ? this.high : this.main;
    if (!this.light) { c.strokeStyle = c.fillStyle; c.globalAlpha = a * .16; c.lineWidth = size * 16; c.lineJoin = 'round'; c.strokeText(s, 0, size * 4); } c.globalAlpha = a; c.fillText(s, 0, size * 4); c.restore(); return this; };
  P.curve = function (f, o, n) { var p = [], k = n || 40, v; for (var i = 0; i <= k; i++) { v = f(i / k); p.push(v[0], v[1]); } return this.path(p).done(o); };            /* f(u) with u 0..1 gives [x, y] */
  /* the part of a line of points up to u (0..1): a line that draws itself. Returns where the pen is: [x, y, direction] */
  P.trace = function (p, u, o) { var L = [0], i, s; for (i = 2; i < p.length; i += 2) L.push(L[L.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); var end = L[L.length - 1] * Math.max(0, Math.min(1, u)), q = [p[0], p[1]], dir = 0;
    for (i = 1; i < L.length; i++) { dir = Math.atan2(p[i * 2 + 1] - p[i * 2 - 1], p[i * 2] - p[i * 2 - 2]); if (L[i] <= end) { q.push(p[i * 2], p[i * 2 + 1]); continue; } s = (end - L[i - 1]) / (L[i] - L[i - 1] || 1); q.push(p[i * 2 - 2] + (p[i * 2] - p[i * 2 - 2]) * s, p[i * 2 - 1] + (p[i * 2 + 1] - p[i * 2 - 1]) * s); break; }
    if (o !== null && q.length > 2) this.path(q).done(o); return [q[q.length - 2], q[q.length - 1], dir]; };
  P.spark = function (p, u, r) { var a = this.trace(p, u, null); return this.disc(a[0], a[1], r || .035, { hi: 1 }); };                                                     /* a bright spot running along the points */
  P.at = function (x, y, turn, size, draw) { var c = this.x; c.save(); c.translate(x, y); if (turn) c.rotate(turn); if (size !== 1) c.scale(size, size); draw(this); c.restore(); return this; };
  P.clip = function (x, y, w, h, draw) { var c = this.x; c.save(); c.beginPath(); c.rect(x - w / 2, y - h / 2, w, h); c.clip(); draw(this); c.restore(); return this; };
  /* time: all of these repeat by themselves */
  P.loop = function (secs, start) { var v = (this.t / secs + (start || 0)) % 1; return v < 0 ? v + 1 : v; };                                   /* 0 .. 1, again and again */
  P.wave = function (secs, start) { return .5 - .5 * Math.cos(6.2832 * (this.t / secs + (start || 0))); };                                       /* 0 .. 1 .. 0, soft */
  P.steps = function (n, secs) { var v = this.loop(n * secs) * n, i = Math.min(n - 1, Math.floor(v)); return [i, v - i]; };                      /* which of n things it is the turn of, and how far that turn is */
  P.ease = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  P.mix = function (a, b, u) { return a + (b - a) * u; };
  P.rnd = function (i) { var v = Math.sin(i * 91.345 + 17.13) * 47453.55; return v - Math.floor(v); };                                           /* always the same number for the same i */

  /* paint one moment of a tool's drawing on a square canvas */
  A.paint = function (canvas, slug, t, color, light) {
    var f = made[slug], n = canvas.width, x = canvas.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, n, n); if (!f) return false;
    x.save(); x.translate(n / 2, n / 2); x.scale(n / 2, n / 2); x.lineCap = x.lineJoin = 'round'; x.globalCompositeOperation = light ? 'source-over' : 'lighter';
    var g = new G(x, color, light); g.t = t; try { f(g); } catch (e) { if (A.strict) throw e; x.restore(); return false; } x.restore(); return true;
  };
  A.STILL = 2.6;       /* the moment shown when the device asks for less motion */
})();
