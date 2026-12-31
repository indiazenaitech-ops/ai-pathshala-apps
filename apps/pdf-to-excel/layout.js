/* PDF to Excel, step 2: what stands on a page -> lines of words, the drawn lines and boxes.
   LINES.page(raw, ctx) -> { w, h, lines, H, V, fills, grids, ... }
     line:   { y, sz, y0, y1, ph: [phrase] }          one line of text across the page
     phrase: { x0, x1, y, sz, y0, y1, b, w: [word] }  words that follow each other with ordinary spaces; a bigger hole begins a new phrase
     word:   { x0, x1, s }                            its letters are in reading order already
   LINES.join(words, rtl) -> text
   Letters to lines, ruled lines and boxes are read as in PDF to Word; the words and everything after them are this tool's own. */
(function () {
  'use strict';
  var L = window.LETTERS;

  function median(a) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); return b[b.length >> 1]; }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function cluster(vals, tol) {
    var v = vals.slice().sort(function (a, b) { return a - b; }), out = [], cur = [];
    v.forEach(function (x) { if (cur.length && x - cur[cur.length - 1] > tol) { out.push(sum(cur) / cur.length); cur = []; } cur.push(x); });
    if (cur.length) out.push(sum(cur) / cur.length);
    return out;
  }

  /* ---------------------------------------------------------------- letters -> lines of text pieces */
  function units(raw, ctx) {
    var g = raw.glyphs.filter(function (o) { return o.x1 > -2 && o.x0 < raw.w + 2 && o.y > 0 && o.y < raw.h + o.sz; }), seen = 0, hid = 0;
    g.forEach(function (o) { if (o.s !== ' ') { if (o.hid) hid++; else seen++; } });
    var big = raw.images.some(function (b) { return (Math.min(b.x1, raw.w) - Math.max(b.x0, 0)) * (Math.min(b.y1, raw.h) - Math.max(b.y0, 0)) > 0.55 * raw.w * raw.h; });
    var ocr = hid > 20 && seen < 0.2 * hid;
    g = g.filter(function (o) { return ocr ? o.hid : !o.hid; });
    raw.ocr = ocr; raw.big = big;
    /* one drawing of the font for two signs: the file may name the rarer one. Then 01-Jan-26 is no date, -1.3 % no number and ( ) a bracket of Arabic books */
    var arab = g.some(function (o) { return /[\u0620-\u06D3]/.test(o.s); });
    g.forEach(function (o) { if (/[\u00AD\u2010\u2011\uFD3E\uFD3F]/.test(o.s) && !(arab && /[\uFD3E\uFD3F]/.test(o.s))) o.s = o.s.replace(/[\u00AD\u2010\u2011]/g, '-').replace(/\uFD3E/g, '(').replace(/\uFD3F/g, ')'); });
    /* joined letters with their words written next to them */
    var out = [], i = 0;
    while (i < g.length) {
      var a = g[i];
      if (!a.at) { out.push(a); i++; continue; }
      var j = i; while (j < g.length && g[j].at === a.at) j++;
      var set = g.slice(i, j), flat = set.every(function (o) { return Math.abs(o.y - a.y) < 0.6 * a.sz; });
      if (!flat) set.forEach(function (o) { o.at = 0; out.push(o); });
      else if (a.mark && !/^[\u00AD\u200B]+$/.test(a.mark)) {
        var u = {}; for (var k in a) u[k] = a[k];
        var vis = set.filter(function (o) { return o.x1 > o.x0; });
        u.x0 = Math.min.apply(null, (vis.length ? vis : set).map(function (o) { return o.x0; })); u.x1 = Math.max.apply(null, set.map(function (o) { return o.x1; }));
        u.s = a.mark.replace(/[\r\n\t\u00A0]/g, ' '); u.bad = 0; u.at = 1; u.low = L.isIndic(u.s) && set[set.length - 1].x1 - set[set.length - 1].x0 < 0.03 * u.sz; raw.bad -= set.filter(function (o) { return o.bad; }).length;
        out.push(u);
      } else if (a.mark) { a.s = '-'; a.at = 0; out.push(a); }
      else raw.bad -= set.filter(function (o) { return o.bad; }).length;
      i = j;
    }
    return mend(out, raw);
  }
  /* signs that Word puts in their place one by one, a little higher or lower than the line */
  function mend(g, raw) {
    var out = [], i, k;
    for (i = 0; i < g.length; i++) {
      var o = g[i], p = out[out.length - 1], q = out[out.length - 2], thin = o.x1 - o.x0 < 0.05 * o.sz;
      if (!o.at && thin && p && L.isIndic(o.s) && L.hangs(o.s) && Math.abs(o.y - p.y) < 0.5 * o.sz) {
        /* the shape before it was given no letter: that is no space, both are one sign */
        if (p.s === ' ' && q && L.isIndic(q.s) && Math.abs(p.y - q.y) < 0.5 * o.sz && Math.abs(p.x0 - q.x1) < 0.25 * o.sz && Math.abs(o.x0 - p.x1) < 0.65 * o.sz) { out.pop(); raw.spaces--; o.x0 = p.x0; o.x1 = p.x1; o.y = p.y; }
        else if (L.isIndic(p.s) && Math.abs(o.x0 - p.x1) < 0.65 * o.sz) o.y = p.y;
      }
      /* zer, zabar, pesh: with the letter they stand on */
      if (!o.at && thin && L.kind(o.s) === 'M') {
        for (k = i + 1; k < g.length && L.kind(g[k].s) === 'M'; k++);
        var m = (o.x0 + o.x1) / 2, best = null; [g[k], p].forEach(function (z) { if (!best && z && L.kind(z.s) === 'R' && Math.abs(z.y - o.y) < o.sz && m > z.x0 - 0.5 && m < z.x1 + 0.5) best = z; });
        if (best) { best.s += o.s; continue; }
      }
      out.push(o);
    }
    return out;
  }

  /* pieces that follow each other without a hole */
  function chunks(g) {
    var out = [], cur = null, prev = null, base = null;
    g.forEach(function (o) {
      var ind = L.isIndic(o.s), same = cur && Math.abs(o.sz - prev.sz) < 0.06 * prev.sz, back = o.x0 - cur0();
      function cur0() { return cur ? cur.x0 - 0.5 : 0; }
      if (same && Math.abs(o.y - base.y) < 0.06 * base.sz && o.x0 - prev.x1 < 0.35 * o.sz && o.x0 - prev.x1 > -0.45 * o.sz && back > 0) { cur.g.push(o); cur.x1 = Math.max(cur.x1, o.x1); base = o; }
      /* signs above and below Indian letters are put in their place one by one: they stay with their word, in the order in which they were painted */
      else if (same && ind && !o.at && L.isIndic(base.s) && Math.abs(o.y - base.y) < 0.5 * base.sz && o.x0 - cur.x1 < 0.3 * o.sz && o.x0 - cur.x1 > -1.1 * o.sz && back > 0 && (Math.abs(o.y - base.y) < 0.06 * base.sz || L.hangs(o.s) || o.x1 - o.x0 < 0.12 * o.sz)) { cur.g.push(o); cur.x1 = Math.max(cur.x1, o.x1); }
      else { cur = { g: [o], x0: o.x0, x1: o.x1, y: o.y, sz: o.sz, q: out.length }; out.push(cur); base = o; }
      prev = o;
    });
    /* only spaces: they say "a word ends here" and nothing else */
    return out;
  }
  function twice(list) {
    /* the same words printed twice with a tiny shift: a cheap way to make bold letters or a shadow */
    var by = new Map();
    return list.filter(function (c) {
      var t = c.g.map(function (o) { return o.s; }).join(''); if (!t.trim()) return true;
      var k = t + '|' + Math.round(c.sz), old = by.get(k);
      if (old) for (var i = 0; i < old.length; i++) { var o = old[i]; if (Math.abs(o.x0 - c.x0) < 0.12 * c.sz && Math.abs(o.y - c.y) < 0.12 * c.sz) { if (Math.abs(o.x0 - c.x0) > 0.05) o.g.forEach(function (z) { z.b = 1; }); return false; } }
      (old || by.set(k, old = []).get(k)).push(c); return true;
    });
  }
  function bands(list) {
    var sorted = list.slice().sort(function (a, b) { return a.y - b.y || a.q - b.q; }), out = [];
    sorted.forEach(function (c) {
      var b = null; for (var i = out.length - 1; i >= 0 && i > out.length - 12; i--) if (Math.abs(out[i].y - c.y) <= 0.16 * Math.min(out[i].sz, c.sz) + 0.3) { b = out[i]; break; }
      if (!b) { b = { y: c.y, sz: c.sz, c: [] }; out.push(b); }
      b.c.push(c); if (c.x1 - c.x0 > 0 && c.sz > b.sz) { b.sz = c.sz; }
    });
    /* small letters just above or below a line: 12 m², H₂O */
    out.forEach(function (b) {
      if (b.gone || !b.c.some(ink)) return;
      b.c.slice().forEach(function (c) {
        if (!ink(c)) return;
        var best = null;
        out.forEach(function (n) {
          if (n === b || n.gone || n.sz * 0.87 < c.sz) return;
          var d = c.y - n.y; if (d < -0.62 * n.sz || d > 0.36 * n.sz || Math.abs(d) < 0.03 * n.sz) return;
          var near = n.c.some(function (x) { return x !== c && ink(x) && x.sz * 0.87 > c.sz && ((c.x0 - x.x1 < 0.45 * n.sz && c.x0 - x.x1 > -0.25 * n.sz) || (x.x0 - c.x1 < 0.3 * n.sz && x.x0 - c.x1 > -0.25 * n.sz) || (c.x0 > x.x0 && c.x1 < x.x1)); });
          if (near && (!best || Math.abs(d) < Math.abs(c.y - best.y))) best = n;
        });
        if (best) { c.g.forEach(function (o) { o.va = c.y < best.y ? 'sup' : 'sub'; o.big = best.sz; }); best.c.push(c); b.c.splice(b.c.indexOf(c), 1); }
      });
      if (!b.c.some(ink)) b.gone = 1;
    });
    return out.filter(function (b) { return !b.gone && b.c.length; });
  }
  function ink(c) { return c.g.some(function (o) { return o.s.trim(); }); }

  /* a band -> segments: text without a big hole */
  function segments(band, walls, explicit) {
    var g = []; band.c.sort(function (a, b) { return a.x0 - b.x0 || a.q - b.q; });
    band.c.forEach(function (c) { c.g.forEach(function (o) { g.push(o); }); });
    var items = [], sp = false, spaces = 0;
    g.forEach(function (o) { if (!o.s.trim()) { sp = true; spaces++; if (items.length) items[items.length - 1].sx = Math.max(items[items.length - 1].sx || 0, o.x1); return; } o.sp = sp; sp = false; items.push(o); });
    if (!items.length) return [];
    var gaps = [], tight = [], right = -1e9, i;
    items.forEach(function (o, i) { o.gap = i ? o.x0 - right : 0; right = Math.max(right, o.x1); if (i) { if (o.sp || o.gap > 0.17 * o.sz) gaps.push(o.gap); else if (!o.va) tight.push(o.gap); } });
    /* spread letters  l i k e  t h i s */
    var sz = band.sz, all = items.slice(1).map(function (o) { return o.gap; }), wide = 0;
    if (!spaces && all.length > 5) { var m = median(all); if (m > 0.12 * sz && m < 0.9 * sz) { var lo = all.filter(function (x) { return x < 1.5 * m; }); if (lo.length > 0.6 * all.length && items.every(function (o) { return o.s.length === 1; })) wide = m; } }
    var norm = gaps.filter(function (x) { return x > 0.12 * sz && x < 2 * sz; }).sort(function (a, b) { return a - b; }), word = norm[norm.length >> 2] || 0.25 * sz, segs = [],
      /* words pushed apart to fill the line: many of them, all gaps alike, mostly letters. In a table the gaps differ */
      prose = norm.length > 4 && norm[norm.length - 1] < 1.45 * norm[0] && items.length > 4.2 * norm.length && items.filter(function (o) { return /\d/.test(o.s); }).length < 0.2 * items.length, cur = null; right = -1e9;
    items.forEach(function (o, i) {
      var bare = i && (spaces || explicit) && L.isIndic(items[i - 1].s) && (items[i - 1].low || items[i - 1].x1 - items[i - 1].x0 < 0.03 * items[i - 1].sz);       /* a letter hung below: the way to the next one is written as a gap */
      var complex = i && (L.isIndic(o.s) || L.arab(o.s)) && (L.isIndic(items[i - 1].s) || L.arab(items[i - 1].s)), gap = o.gap, s0 = Math.min(o.sz, i ? items[i - 1].sz : o.sz) || sz;
      if (o.va || (i && items[i - 1].va)) s0 = sz;
      var stuck = i && L.isIndic(items[i - 1].s) && L.hangs(o.s) && Math.min(gap, o.x0 - (items[i - 1].sx || right)) < 0.35 * s0;                       /* a vowel sign never stands alone */
      var space = i && !stuck && (o.sp && gap > -0.4 * s0 || gap > wide * 1.5 + (bare ? 1.2 : complex ? (spaces ? 0.6 : 0.22) : (spaces && !/^[\u060C\u061B\u061F\u06D4]$/.test(o.s) ? 0.27 : 0.17)) * s0);          /* after an Urdu full stop comes a space, also before a number */
      var hole = i && !stuck && gap > Math.max((bare && !o.sp ? 1.5 : 0.78) * s0 + wide * 1.5, prose && gap < 1.6 * sz ? 1.75 * word : 0);
      var jump = false, own = i && o.p !== items[i - 1].p;
      if (i && !hole && !stuck && explicit && !o.sp && !complex && !bare && !wide && !o.va && gap > (own ? 0.21 : 0.62) * s0) jump = true;                 /* this program writes its spaces: a gap without one is a place of its own */
      if (i && !hole && !stuck && o.sp && own && !wide && !o.va && !bare && o.x0 - Math.max(right, items[i - 1].sx || right) > 0.3 * s0) jump = true;          /* the cell ends with a written space, the next one begins further on */
      if (jump) hole = true;
      if (i && !hole && !stuck && walls.length && gap > -1.5) for (var w = 0; w < walls.length; w++) { var v = walls[w]; if (v.x > right - 1.2 && v.x < o.x0 + 1.2 && v.a < band.y - 0.25 * sz && v.b > band.y - 0.45 * sz) { hole = true; break; } }
      if (!cur || hole) { cur = { t: 'seg', u: [], x0: o.x0, x1: o.x1, y: band.y, sz: 0, w: 0, jump: jump }; segs.push(cur); }
      else if (space) cur.u.push({ s: ' ', x0: right, x1: o.x0, y: o.y, sz: o.sz, f: o.f, c: o.c, space: 1 });
      cur.u.push(o); cur.x1 = Math.max(cur.x1, o.x1); right = cur.x1;
      if (!o.va) { var l = Math.max(0.1, o.x1 - o.x0); cur.sz += o.sz * l; cur.w += l; }
    });
    segs.forEach(function (s) { s.sz = s.w ? s.sz / s.w : sz; s.y0 = s.y - 0.74 * s.sz; s.y1 = s.y + 0.2 * s.sz; s.word = word; });
    return segs;
  }

  /* ---------------------------------------------------------------- ruled lines */
  function joinRules(list, h) {
    var k = h ? 'y' : 'x', v = list.slice().sort(function (a, b) { return a[k] - b[k] || a.a - b.a; }), rows = [];
    v.forEach(function (r) {
      for (var i = rows.length - 1; i >= 0 && i > rows.length - 40; i--) { var o = rows[i]; if (Math.abs(o[k] - r[k]) <= 1.3 && r.a <= o.b + 3 && r.b >= o.a - 3) { o.a = Math.min(o.a, r.a); o.b = Math.max(o.b, r.b); o.w = Math.max(o.w, r.w); if (!r.f) o.c = r.c; if (!r.dash) o.dash = 0; o.n++; return; } }
      var c = { h: h, a: r.a, b: r.b, w: r.w, c: r.c, n: 1, dash: r.dash || 0 }; c[k] = r[k]; rows.push(c);
    });
    /* a second pass: pieces that only touch after others were added */
    for (var again = true, turns = 0; again && turns < 4; turns++) { again = false; for (var i = 0; i < rows.length; i++) for (var j = i + 1; j < rows.length && rows[j][k] - rows[i][k] <= 1.3; j++) { var a = rows[i], b = rows[j]; if (b.a <= a.b + 3 && b.b >= a.a - 3) { a.a = Math.min(a.a, b.a); a.b = Math.max(a.b, b.b); a.w = Math.max(a.w, b.w); rows.splice(j, 1); j--; again = true; } } }
    return rows;
  }
  function cover(lines, k, at, a, b) {            /* which share of a..b is drawn at this place */
    var s = 0; lines.forEach(function (l) { if (Math.abs(l[k] - at) < 3.2) s += Math.max(0, Math.min(l.b, b) - Math.max(l.a, a)); });
    return b > a ? s / (b - a) : 0;
  }
  function grids(H, V, raw) {
    var n = H.length + V.length, up = []; for (var i = 0; i < n; i++) up.push(i);
    function root(x) { while (up[x] !== x) x = up[x] = up[up[x]]; return x; }
    H.forEach(function (h, i) { V.forEach(function (v, j) { if (v.x > h.a - 3.2 && v.x < h.b + 3.2 && h.y > v.a - 3.2 && h.y < v.b + 3.2) up[root(i)] = root(H.length + j); }); });
    var sets = {}; for (i = 0; i < n; i++) { var r = root(i); (sets[r] = sets[r] || { h: [], v: [] })[i < H.length ? 'h' : 'v'].push(i < H.length ? H[i] : V[i - H.length]); }
    var out = [];
    Object.keys(sets).forEach(function (k) {
      var h = sets[k].h, v = sets[k].v; if (h.length < 1 || v.length < 1 || h.length + v.length < 4) return;
      var xs = cluster(v.map(function (l) { return l.x; }), 3), ys = cluster(h.map(function (l) { return l.y; }), 3);
      var a = Math.min.apply(null, h.map(function (l) { return l.a; })), b = Math.max.apply(null, h.map(function (l) { return l.b; }));
      if (xs[0] - a > 12) xs.unshift(a); if (b - xs[xs.length - 1] > 12) xs.push(b);
      var top = Math.min.apply(null, v.map(function (l) { return l.a; })), end = Math.max.apply(null, v.map(function (l) { return l.b; }));
      if (ys[0] - top > 12) ys.unshift(top); if (end - ys[ys.length - 1] > 12) ys.push(end);
      if (xs.length < 2 || ys.length < 2) return;
      out.push({ t: 'table', xs: xs, ys: ys, h: h, v: v, x0: xs[0], x1: xs[xs.length - 1], y0: ys[0], y1: ys[ys.length - 1] });
    });
    return out;
  }
  function cells(T, fills) {
    /* two areas of colour that meet: two cells, even when no line stands between them */
    function meet(x, a, b) { var l = 0, r = 0; fills.forEach(function (f) { if (Math.min(f.y1, b) - Math.max(f.y0, a) < 0.7 * (b - a) || f.x1 - f.x0 < 8) return; if (Math.abs(f.x1 - x) < 2.2) l = 1; if (Math.abs(f.x0 - x) < 2.2) r = 1; }); return l && r; }
    var R = T.ys.length - 1, C = T.xs.length - 1, id = [], r, c, up = [];
    for (r = 0; r < R * C; r++) up.push(r);
    function root(x) { while (up[x] !== x) x = up[x] = up[up[x]]; return x; }
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
      if (c + 1 < C && cover(T.v, 'x', T.xs[c + 1], T.ys[r], T.ys[r + 1]) < 0.5 && !(R > 1 && meet(T.xs[c + 1], T.ys[r], T.ys[r + 1]))) up[root(r * C + c + 1)] = root(r * C + c);
      if (r + 1 < R && cover(T.h, 'y', T.ys[r + 1], T.xs[c], T.xs[c + 1]) < 0.5) up[root((r + 1) * C + c)] = root(r * C + c);
    }
    var set = {}; for (r = 0; r < R * C; r++) { var k = root(r); (set[k] = set[k] || []).push(r); }
    var list = [];
    Object.keys(set).forEach(function (k) {
      var m = set[k], r0 = R, r1 = 0, c0 = C, c1 = 0; m.forEach(function (x) { var a = Math.floor(x / C), b = x % C; r0 = Math.min(r0, a); r1 = Math.max(r1, a); c0 = Math.min(c0, b); c1 = Math.max(c1, b); });
      if (m.length === (r1 - r0 + 1) * (c1 - c0 + 1)) { list.push({ r: r0, c: c0, rs: r1 - r0 + 1, cs: c1 - c0 + 1 }); return; }
      /* not a rectangle: row by row */
      m.sort(function (a, b) { return a - b; });
      for (var i = 0; i < m.length;) { var j = i; while (j + 1 < m.length && m[j + 1] === m[j] + 1 && m[j + 1] % C && root(m[j + 1]) === root(m[j]) && cover(T.v, 'x', T.xs[m[j + 1] % C], T.ys[Math.floor(m[j] / C)], T.ys[Math.floor(m[j] / C) + 1]) < 0.5) j++; list.push({ r: Math.floor(m[i] / C), c: m[i] % C, rs: 1, cs: j - i + 1 }); i = j + 1; }
    });
    list.sort(function (a, b) { return a.r - b.r || a.c - b.c; });
    list.forEach(function (q) {
      q.x0 = T.xs[q.c]; q.x1 = T.xs[q.c + q.cs]; q.y0 = T.ys[q.r]; q.y1 = T.ys[q.r + q.rs]; q.el = [];
      q.shade = shadeOf(fills, q.x0, q.y0, q.x1, q.y1);
      q.b = [cover(T.h, 'y', q.y0, q.x0, q.x1) > 0.5, cover(T.v, 'x', q.x1, q.y0, q.y1) > 0.5, cover(T.h, 'y', q.y1, q.x0, q.x1) > 0.5, cover(T.v, 'x', q.x0, q.y0, q.y1) > 0.5];
    });
    return list;
  }
  function shadeOf(fills, x0, y0, x1, y1) {
    var c = '', A = (x1 - x0) * (y1 - y0);
    fills.forEach(function (f) { var w = Math.min(f.x1, x1) - Math.max(f.x0, x0), h = Math.min(f.y1, y1) - Math.max(f.y0, y0); if (w > 0 && h > 0 && w * h > 0.7 * A) c = f.c; });
    return c === 'ffffff' ? '' : c;
  }

  function kruti(us, env) {
    if (!env.legacy) return us;
    var out = [], w = null;
    us.forEach(function (u) {
      var f = env.fonts[u.f];
      if (!f || f.legacy !== 'kruti' || !env.kruti || u.space || u.va) { w = null; out.push(u); return; }
      if (w && w.f === u.f) { w.s += u.s; w.x1 = Math.max(w.x1, u.x1); w.ul = w.ul || u.ul; return; }
      w = {}; for (var k in u) w[k] = u[k]; w.un = 1; out.push(w);
    });
    out.forEach(function (u) { if (u.un) { u.s = env.kruti(u.s); u.at = 1; } });
    return out;
  }
  function field(f, raw, ctx) {
    var h = f.y1 - f.y0, w = f.x1 - f.x0, s; if (w < 3 || h < 3 || f.push || f.type === 'Sig') return null;
    if (f.check) s = f.on ? '\u2611' : '\u2610';
    else {
      s = Array.isArray(f.v) ? f.v.join(', ') : f.v === null || f.v === undefined ? '' : String(f.v);
      if (f.o && f.o.length) f.o.forEach(function (o) { if (o.exportValue === s && o.displayValue) s = o.displayValue; });
      if (!s.trim()) s = new Array(Math.max(4, Math.min(60, Math.round(w / 5.6)))).join('_');
    }
    var z = f.size && f.size > 3 && f.size < 60 ? f.size : Math.max(7, Math.min(12, h * 0.65)), id = '~form'; if (!ctx.fonts[id]) ctx.fonts[id] = { family: 'Arial', name: 'Arial' };
    var tall = f.type === 'note' || h > 2.4 * z, y = tall ? f.y0 + 1.1 * z : f.y1 - Math.max(2, (h - z) / 2 + 0.2 * z), u = [], x = f.x0 + 2, step = Math.min(0.5 * z, (w - 4) / Math.max(1, s.length));
    s.replace(/\s+/g, ' ').split('').forEach(function (c) { u.push({ s: c, x0: x, x1: x + step, y: y, sz: z, f: id, c: '000000', space: c === ' ' ? 1 : 0, at: 1 }); x += step; });
    return { t: 'seg', u: u, x0: f.x0 + 2, x1: Math.max(x, f.x0 + 3), y: y, sz: z, y0: y - 0.74 * z, y1: y + 0.2 * z, w: x - f.x0, word: 0.25 * z, field: 1 };
  }

  /* ---------------------------------------------------------------- words: a run of units -> words with their letters in reading order */
  function text(us, env) {
    us = kruti(us, env);
    if (env.indic) us = L.indic(us, env.visual);
    if (us.some(function (u) { return L.arab(u.s); })) us = L.bidi(us, true);
    return L.tidy(us.map(function (u) { return u.s; }).join('')).normalize('NFC');
  }
  function words(seg, env) {
    var out = [], cur = null;
    seg.u.forEach(function (u) { if (u.space) { cur = null; return; } if (!cur) { cur = { x0: u.x0, x1: u.x1, u: [] }; out.push(cur); } cur.u.push(u); cur.x0 = Math.min(cur.x0, u.x0); cur.x1 = Math.max(cur.x1, u.x1); });
    /* a sign written small above the line goes with its word: 1st, m2 */
    out.forEach(function (w) { w.s = text(w.u, env); w.u = null; }); return out.filter(function (w) { return w.s.trim(); });
  }
  /* words side by side on the page -> the text as one reads it */
  function join(ws, rtl) {
    if (!ws.length) return '';
    if (!ws.some(function (w) { return L.arab(w.s); })) return ws.map(function (w) { return w.s; }).join(' ');
    var us = []; ws.forEach(function (w, i) { if (i) us.push({ s: ' ', x0: w.x0, x1: w.x0 }); us.push({ s: w.s, x0: w.x0, x1: w.x1 }); });
    return L.bidi(us, rtl !== false).map(function (u) { return u.s; }).join('');
  }

  /* ---------------------------------------------------------------- a page */
  function page(raw, ctx) {
    var g = units(raw, ctx), list = twice(chunks(g)), H, V, segs = [];
    soft(raw, g);
    H = joinRules(raw.rules.filter(function (r) { return r.h; }), 1); V = joinRules(raw.rules.filter(function (r) { return !r.h && r.b - r.a > 4; }), 0);
    var sizes = {}, count = 0; g.forEach(function (o) { if (o.s !== ' ') { count++; var r = Math.round(o.sz); sizes[r] = (sizes[r] || 0) + 1; } });
    var body = +Object.keys(sizes).sort(function (a, b) { return sizes[b] - sizes[a]; })[0] || 11, writes = ctx.word || raw.spaces > 0.015 * g.length;
    bands(list).forEach(function (b) { segs = segs.concat(segments(b, V, writes)); });
    /* lines under and through words are no lines of a table */
    H = H.filter(function (h) { return !segs.some(function (s) { var d = h.y - s.y; return !(d < -0.5 * s.sz || d > 0.32 * s.sz || h.w > 0.2 * s.sz || h.a < s.x0 - 2.5 || h.b > s.x1 + 2.5 || h.b - h.a < 0.3 * s.sz); }); });
    raw.fields.forEach(function (f) { var s = field(f, raw, ctx); if (s) segs.push(s); });
    var hint = 0, any = false, arab = 0, latin = 0;
    segs.forEach(function (s) { if (s.u.some(function (o) { return L.isIndic(o.s); })) { any = true; hint += L.hint(s.u); } s.u.forEach(function (o) { if (L.arab(o.s)) arab++; else if (/[A-Za-z\u0900-\u0DFF]/.test(o.s)) latin++; }); });
    ctx.hint = (ctx.hint || 0) + hint;
    var env = { indic: any, visual: ctx.hint + (raw.marked && ctx.told ? -1e6 : ctx.word ? -2 : 0) >= 0, fonts: ctx.fonts, legacy: raw.legacy.kruti, kruti: ctx.kruti };
    var ph = segs.map(function (s) {
      var bold = 0; s.u.forEach(function (u) { var f = ctx.fonts[u.f]; if (u.b || f && f.bold) bold++; });
      return { x0: s.x0, x1: s.x1, y: s.y, sz: s.sz, y0: s.y0, y1: s.y1, b: bold > 0.7 * s.u.length ? 1 : 0, jump: s.jump ? 1 : 0, w: words(s, env) };
    });
    /* old programs draw their lines with signs: ----- is a line, | stands between two columns */
    ph = ph.reduce(function (out, p) {
      if (!p.w.some(function (w) { return /^([|\u2502\u2503]|[-=_~*+.\u2500\u2501|]{5,})$/.test(w.s); })) { out.push(p); return out; }
      var cur = null; p.w.forEach(function (w) {
        if (/^[|\u2502\u2503]$/.test(w.s)) { cur = null; return; }
        if (/^[-=_~*+.\u2500\u2501|]{5,}$/.test(w.s)) { if (!/^[.]+$/.test(w.s)) H.push({ y: p.y - 0.25 * p.sz, a: w.x0, b: w.x1, w: 0.5, drawn: 1 }); cur = null; return; }
        if (!cur) { cur = { x0: w.x0, x1: w.x1, y: p.y, sz: p.sz, y0: p.y0, y1: p.y1, b: p.b, jump: 1, w: [] }; out.push(cur); } cur.w.push(w); cur.x1 = w.x1;
      }); return out;
    }, []).filter(function (p) { return p.w.length; });
    /* words that run up or down: the narrow heads of some tables */
    var turned = raw.turned.length && raw.turned.length < 4000 ? aside(raw, env, ctx) : [];
    var fills = raw.fills.filter(function (f) { return f.x1 - f.x0 > 6 && f.y1 - f.y0 > 0.6 * body && f.y1 - f.y0 < 0.6 * raw.h; }).map(function (f) { return { x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1, c: f.c }; });
    return { w: raw.w, h: raw.h, ph: ph, turned: turned, H: H, V: V, fills: fills, grids: grids(H.filter(function (h) { return !h.drawn; }), V, raw), body: body, rtl: arab > latin, arab: arab, n: count, bad: Math.max(0, raw.bad), ocr: !!raw.ocr, images: raw.images.length, legacy: raw.legacy, hidden: raw.hidden };
  }
  /* a box with round corners round some words is a box, not a drawing */
  function soft(raw, g) {
    raw.arts.forEach(function (a) {
      if (!a.soft) return; var n = 0; for (var i = 0; i < g.length && n < 2; i++) { var o = g[i]; if (o.s !== ' ' && o.x0 > a.x0 - 1 && o.x1 < a.x1 + 1 && o.y > a.y0 && o.y - 0.4 * o.sz < a.y1) n++; }
      if (n < 2) return; if (a.soft.f) raw.fills.push({ x0: a.x0, x1: a.x1, y0: a.y0, y1: a.y1, c: a.soft.f });
      if (a.soft.s) [[1, a.y0, a.x0, a.x1], [1, a.y1, a.x0, a.x1], [0, a.x0, a.y0, a.y1], [0, a.x1, a.y0, a.y1]].forEach(function (e) { var r = { h: e[0], a: e[2], b: e[3], w: Math.max(0.5, a.soft.w), c: a.soft.s }; r[e[0] ? 'y' : 'x'] = e[1]; raw.rules.push(r); });
    });
  }
  function aside(raw, env, ctx) {
    var by = new Map(), out = [];
    raw.turned.forEach(function (o) { var k = Math.round(o.ang * 40); if (!by.has(k)) by.set(k, []); by.get(k).push(o); });
    by.forEach(function (list) {
      var ang = list[0].ang, a = ang / (Math.PI / 2); if (Math.abs(a - Math.round(a)) > 0.06 || Math.abs(a) > 1.5) return;
      var c = Math.cos(ang), s = Math.sin(ang), dx = 1e9, dy = 1e9; list.forEach(function (o) { dx = Math.min(dx, o.rx); dy = Math.min(dy, o.ry); }); dx -= 100; dy -= 200;
      var R = { w: 1e5, h: 1e5, images: [], bad: 0, spaces: 0, glyphs: list.map(function (o) { var q = {}; for (var k in o) q[k] = o[k]; q.x0 = o.rx - dx; q.x1 = q.x0 + o.len; q.y = o.ry - dy; return q; }) };
      R.spaces = list.filter(function (o) { return o.s === ' '; }).length; var g = units(R, ctx), e2 = {}; for (var k in env) e2[k] = env[k]; if (g.some(function (o) { return L.isIndic(o.s); })) e2.indic = true;
      bands(twice(chunks(g))).forEach(function (b) { segments(b, [], R.spaces > 0.06 * g.length).forEach(function (q) {
        var t = join(words(q, e2)); if (!t) return; var z = q.sz, y = q.y - 0.3 * z + dy, m = (q.x0 + q.x1) / 2 + dx, px = m * c - y * s, py = m * s + y * c, len = (q.x1 - q.x0) / 2;
        out.push({ x0: px - 0.5 * z, x1: px + 0.5 * z, y0: py - len, y1: py + len, s: t, up: a < 0 ? 1 : 0 });
      }); });
    });
    return out;
  }

  window.LINES = { page: page, join: join, cells: cells, cover: cover, shadeOf: shadeOf, median: median, sum: sum, cluster: cluster };
})();
