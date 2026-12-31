/* The spinning wheel of the Name Picker (no words of its own): window.WHEEL. Also used by the page "spin the wheel" (tools/build_entries.js).
   below(n), unit(), shuffle(list): fair chance from the device's secure source, without a small favour for low numbers.
   make(canvas, o): o.css(name) = a colour of the page, o.lang(), o.names() = the words, o.empty(any) = what an empty wheel says, o.part(i) = colour 0 to 7 or -1 (in turn),
   o.dots() = a full stop after 6 and 9, o.tick() = a sound at each line -> { items (places in names()), rot, highlight, draw, size(css px), fresh, spin(place, done), at(rot) } */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, POINTER = -Math.PI / 2;           // the pointer sits at 12 o'clock
  function rnd32() {
    var c = root.crypto || root.msCrypto;
    if (c && c.getRandomValues) { var a = new Uint32Array(1); c.getRandomValues(a); return a[0]; }
    return Math.floor(Math.random() * 4294967296);
  }
  function below(n) {                          // uniform integer in [0, n), no modulo bias
    if (n <= 1) return 0;
    var limit = 4294967296 - (4294967296 % n), x;
    do { x = rnd32(); } while (x >= limit);
    return x % n;
  }
  function unit() { return rnd32() / 4294967296; }
  function shuffle(arr) {                      // Fisher-Yates
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = below(i + 1), x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  function mod(a, m) { return ((a % m) + m) % m; }
  function calm() { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  function rgbOf(color) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(color).trim());
    if (!m) return null;
    var v = parseInt(m[1], 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  function inkFor(color) {
    var c = rgbOf(color);
    if (!c) return '#ffffff';
    var lin = function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    var L = 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    return L > 0.2 ? '#111111' : '#ffffff';
  }
  /* a slice colour faded towards the wheel background (used for the slices that were not picked) */
  function fade(color, bg, k) {
    var a = rgbOf(color), b = rgbOf(bg);
    if (!a || !b) return color;
    var h = function (x) { return ('0' + Math.round(x).toString(16)).slice(-2); };
    return '#' + h(a[0] * k + b[0] * (1 - k)) + h(a[1] * k + b[1] * (1 - k)) + h(a[2] * k + b[2] * (1 - k));
  }
  function colorIndex(i, n) { var k = i % 8; if (n > 1 && i === n - 1 && k === 0) k = 3; return k; }
  var segmenter = (root.Intl && Intl.Segmenter) ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  function graphemes(s) { return segmenter ? Array.from(segmenter.segment(s), function (x) { return x.segment; }) : Array.from(s); }
  /* Nastaliq (the Urdu UI font) is a tall, slanting script: on the wheel the words spill across
     neighbouring slices. A flat Naskh face reads well at any angle, so Urdu labels use one. */
  var NASKH = '"Noto Naskh Arabic", "Segoe UI", Tahoma, Arial, sans-serif';

  function make(canvas, o) {
    var ctx = canvas.getContext('2d'), pal = null, fontFam = null, labelCache = {}, w = { items: [], rot: 0, highlight: [] };
    function palette() {
      if (!pal) {
        pal = { c: [] };
        for (var i = 1; i <= 8; i++) pal.c.push(o.css('--c' + i) || '#888888');
        ['surface', 'surface-2', 'border', 'text', 'muted', 'primary', 'accent'].forEach(function (k) { pal[k] = o.css('--' + k); });
      }
      return pal;
    }
    function family() {
      if (!fontFam) fontFam = o.lang() === 'ur' ? NASKH : (getComputedStyle(document.body).fontFamily || 'sans-serif');
      return fontFam;
    }
    function fit(s, maxW, key) {
      var k = key + '|' + s;
      if (labelCache[k] !== undefined) return labelCache[k];
      var out = s;
      if (ctx.measureText(s).width > maxW) {
        var g = graphemes(s);
        while (g.length > 1 && ctx.measureText(g.join('') + '…').width > maxW) g.pop();
        out = g.join('') + '…';
      }
      labelCache[k] = out;
      return out;
    }
    function part(i, n) { var k = o.part ? o.part(i) : -1; return k < 0 ? colorIndex(i, n) : k; }
    w.draw = function () {
      var W = canvas.width; if (!W) return;
      var cssW = canvas.getBoundingClientRect().width || W, k = W / cssW;
      var P = palette(), cx = W / 2, cy = W / 2, R = W / 2 - 2 * k, r = R - 7 * k;
      var pw = Math.max(10 * k, r * 0.05), ph = Math.max(20 * k, r * 0.1);       // pointer size
      var textEnd = Math.min(r - 12 * k, R - ph - 3 * k);                          // names stop before the pointer tip
      var items = w.items, n = items.length, names = o.names();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, W);
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fillStyle = P.border; ctx.fill();
      if (!n) {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = P['surface-2']; ctx.fill();
        ctx.fillStyle = P.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '600 ' + Math.round(Math.max(14 * k, r * 0.07)) + 'px ' + family();
        ctx.fillText(o.empty(names.length > 0), cx, cy + r * 0.45);
      } else {
        var seg = TAU / n, hl = w.highlight, hlSet = {};
        hl.forEach(function (i) { hlSet[i] = 1; });
        var fs = Math.round(Math.max(8 * k, Math.min(30 * k, seg * r * 0.4, r * 0.105)));
        var maxW = textEnd - r * 0.27, showText = seg * r * 0.62 >= 7 * k;      // 0.27r ≈ edge of the centre button
        ctx.font = '700 ' + fs + 'px ' + family();
        var key = fs + '|' + Math.round(maxW) + '|' + o.lang();
        for (var i = 0; i < n; i++) {
          var a0 = w.rot + i * seg, dim = hl.length && !hlSet[items[i]];
          var col = dim ? fade(P.c[part(i, n)], P.border, 0.32) : P.c[part(i, n)];
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a0 + seg); ctx.closePath();
          ctx.fillStyle = col; ctx.fill();
          if (n > 1) { ctx.lineWidth = Math.max(1, (n > 80 ? 0.6 : 1.8) * k); ctx.strokeStyle = P.surface; ctx.stroke(); }
          if (showText) {
            ctx.save();
            ctx.translate(cx, cy); ctx.rotate(a0 + seg / 2);
            // ink is chosen for the colour actually drawn, so faded slices stay readable in both themes
            ctx.fillStyle = inkFor(col); ctx.globalAlpha = dim ? 0.8 : 1;
            ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
            var label = String(names[items[i]] || '');
            if (o.dots && o.dots() && /^[69]$/.test(label)) label += '.';                   // a 6 upside down is a 9
            ctx.fillText(fit(label, maxW, key), textEnd, 0);
            ctx.restore();
          }
        }
        // ring around the chosen segment(s)
        hl.forEach(function (ix) {
          var p = items.indexOf(ix); if (p < 0) return;
          var a0 = w.rot + p * seg;
          ctx.beginPath(); ctx.arc(cx, cy, r - 3 * k, a0 + 0.004, a0 + seg - 0.004);
          ctx.lineWidth = 6 * k; ctx.strokeStyle = P.accent; ctx.stroke();
        });
      }
      // centre disc (the HTML "Spin" button sits on top of it)
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.15, 0, TAU); ctx.fillStyle = P.surface; ctx.fill();
      // pointer at the top
      ctx.beginPath(); ctx.moveTo(cx - pw, 2 * k); ctx.lineTo(cx + pw, 2 * k); ctx.lineTo(cx, ph); ctx.closePath();
      ctx.lineJoin = 'round'; ctx.lineWidth = 3 * k; ctx.strokeStyle = P.surface; ctx.stroke();
      ctx.fillStyle = P.accent; ctx.fill();
    };
    /* as sharp as the screen, for a width in CSS pixels */
    w.size = function (css) {
      var px = Math.round(css * Math.min(root.devicePixelRatio || 1, 2));
      if (canvas.width !== px) { canvas.width = px; canvas.height = px; labelCache = {}; }
    };
    /* other colours, letters or words: read them again */
    w.fresh = function () { pal = null; fontFam = null; labelCache = {}; };
    w.at = function (rot) { var n = w.items.length; return Math.floor(mod(POINTER - rot, TAU) / (TAU / n)) % n; };
    /* turns until the part at this place stands under the pointer: the choice is made before, the wheel only shows it */
    w.spin = function (pos, done) {
      var n = w.items.length, seg = TAU / n, red = calm();
      var target = POINTER - (pos + 0.15 + 0.7 * unit()) * seg;   // land inside the chosen segment, never on a line
      var start = w.rot, delta = mod(target - start, TAU) + TAU * (red ? 1 : 5 + below(3));
      var dur = red ? 700 : 4300 + below(1300), t0 = null, last = w.at(start), lastTick = 0;
      function frame(now) {
        if (t0 === null) t0 = now;
        var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);   // ease-out quart: fast start, slow finish
        w.rot = start + delta * e;
        var s = w.at(w.rot);
        if (s !== last) { last = s; if (o.tick && now - lastTick > 28) { lastTick = now; o.tick(); } }
        w.draw();
        if (p < 1) requestAnimationFrame(frame);
        else { w.rot = mod(w.rot, TAU); done(); }
      }
      requestAnimationFrame(frame);
    };
    return w;
  }
  root.WHEEL = { below: below, unit: unit, shuffle: shuffle, calm: calm, make: make };
})(typeof window === 'undefined' ? globalThis : window);
