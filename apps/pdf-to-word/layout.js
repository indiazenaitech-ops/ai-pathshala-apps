/* PDF to Word, step 2: what stands on a page -> lines, columns, tables and pictures in the order in which one reads them.
   LAYOUT.page(raw, ctx) -> { w, h, nodes, ... }
     nodes: { t: 'lines', lines, x0, x1 } | { t: 'cols', kids: [{ x0, x1, nodes }] } | { t: 'table', xs, ys, cells, ... } | { t: 'pic', ... }
     line: { y, x0, x1, sz, rtl, parts: [{ x0, x1, runs: [{ s, st }] }] }   (parts of a line stand far apart: tab stops)
   Styles (font, size, bold ...) are shared objects: LAYOUT.style(...) */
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

  /* ---------------------------------------------------------------- styles */
  var styles = new Map();
  function style(o) {
    var k = [o.font, o.size, o.b, o.i, o.c, o.u, o.s, o.va, o.url, o.bad, o.cs, o.way].join('|'), s = styles.get(k);
    if (!s) { s = { font: o.font, size: o.size, b: !!o.b, i: !!o.i, c: o.c || '000000', u: !!o.u, s: !!o.s, va: o.va || '', url: o.url || '', bad: !!o.bad, cs: o.cs || '', way: o.way || 0 }; styles.set(k, s); }
    return s;
  }
  function round(sz) { return Math.max(1, Math.round(sz * 2) / 2); }

  /* ---------------------------------------------------------------- letters -> lines of text pieces */
  function units(raw, ctx) {
    var g = raw.glyphs.filter(function (o) { return o.x1 > -2 && o.x0 < raw.w + 2 && o.y > 0 && o.y < raw.h + o.sz; }), seen = 0, hid = 0;
    g.forEach(function (o) { if (o.s !== ' ') { if (o.hid) hid++; else seen++; } });
    var big = raw.images.some(function (b) { return (Math.min(b.x1, raw.w) - Math.max(b.x0, 0)) * (Math.min(b.y1, raw.h) - Math.max(b.y0, 0)) > 0.55 * raw.w * raw.h; });
    var ocr = hid > 20 && seen < 0.2 * hid;
    g = g.filter(function (o) { return ocr ? o.hid : !o.hid; });
    raw.ocr = ocr; raw.big = big;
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
        u.s = a.mark.replace(/[\r\n\t\u00A0]/g, ' '); u.bad = 0; u.at = 1; raw.bad -= set.filter(function (o) { return o.bad; }).length;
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
    var norm = gaps.filter(function (x) { return x > 0.12 * sz && x < 2 * sz; }).sort(function (a, b) { return a - b; }), word = norm[norm.length >> 2] || 0.25 * sz, segs = [], cur = null; right = -1e9;
    items.forEach(function (o, i) {
      var bare = i && (spaces || explicit) && L.isIndic(items[i - 1].s) && items[i - 1].x1 - items[i - 1].x0 < 0.03 * items[i - 1].sz;       /* a letter hung below: the way to the next one is written as a gap */
      var complex = i && (L.isIndic(o.s) || L.arab(o.s)) && (L.isIndic(items[i - 1].s) || L.arab(items[i - 1].s)), gap = o.gap, s0 = Math.min(o.sz, i ? items[i - 1].sz : o.sz) || sz;
      if (o.va || (i && items[i - 1].va)) s0 = sz;
      var stuck = i && L.isIndic(items[i - 1].s) && L.hangs(o.s) && Math.min(gap, o.x0 - (items[i - 1].sx || right)) < 0.35 * s0;                       /* a vowel sign never stands alone */
      var space = i && !stuck && (o.sp && gap > -0.4 * s0 || gap > wide * 1.5 + (bare ? 1.2 : complex ? (spaces ? 0.6 : 0.22) : (spaces && !/^[\u060C\u061B\u061F\u06D4]$/.test(o.s) ? 0.27 : 0.17)) * s0);          /* after an Urdu full stop comes a space, also before a number */
      var hole = i && !stuck && gap > Math.max((bare && !o.sp ? 1.5 : 0.78) * s0 + wide * 1.5, gaps.length > 3 && gap < 2.6 * sz ? 1.75 * word : 0);
      if (i && !hole && !stuck && explicit && !o.sp && !complex && !bare && !wide && gap > 0.62 * s0 && !o.va) hole = true;                 /* this program writes its spaces: a gap without one is a place of its own */
      if (i && !hole && !stuck && walls.length && gap > -1.5) for (var w = 0; w < walls.length; w++) { var v = walls[w]; if (v.x > right - 1.2 && v.x < o.x0 + 1.2 && v.a < band.y - 0.25 * sz && v.b > band.y - 0.45 * sz) { hole = true; break; } }
      if (!cur || hole) { cur = { t: 'seg', u: [], x0: o.x0, x1: o.x1, y: band.y, sz: 0, w: 0 }; segs.push(cur); }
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

  /* ---------------------------------------------------------------- the order of reading */
  function rowsOf(els) {
    var e = els.slice().sort(function (a, b) { return a.y0 - b.y0 || a.x0 - b.x0; }), out = [], cur = null;
    e.forEach(function (x) { if (cur && x.y0 < cur.y1 - 0.12 * Math.min(12, x.y1 - x.y0)) { cur.e.push(x); cur.y1 = Math.max(cur.y1, x.y1); } else { cur = { e: [x], y0: x.y0, y1: x.y1 }; out.push(cur); } });
    out.forEach(function (r) {
      var iv = r.e.map(function (x) { return [x.x0, x.x1]; }).sort(function (a, b) { return a[0] - b[0]; }), m = [];
      iv.forEach(function (i) { if (m.length && i[0] <= m[m.length - 1][1] + 0.5) m[m.length - 1][1] = Math.max(m[m.length - 1][1], i[1]); else m.push(i.slice()); });
      r.iv = m;
    });
    return out;
  }
  function holes(row, X0, X1) { var o = [], x = X0; row.iv.forEach(function (i) { if (i[0] - x > 0.5) o.push([x, i[0]]); x = Math.max(x, i[1]); }); if (X1 - x > 0.5) o.push([x, X1]); return o; }
  function cross(a, b, min) { var o = []; a.forEach(function (p) { b.forEach(function (q) { var l = Math.max(p[0], q[0]), r = Math.min(p[1], q[1]); if (r - l >= min) o.push([l, r]); }); }); return o; }
  function chars(e) { return e.t === 'seg' ? e.blank ? 0 : e.u.length : 60; }

  function findCols(rows, i, X0, X1, body) {
    /* the longest stretch of rows from i on that shares a hole */
    var min = Math.max(8.5, 0.85 * body), gaps = holes(rows[i], X0 - 1000, X1 + 1000), j = i, keep = [gaps];
    while (j + 1 < rows.length) { var g = cross(gaps, holes(rows[j + 1], X0 - 1000, X1 + 1000), min); g = g.filter(inside); if (!g.length) break; if (rows[j + 1].y0 - rows[j].y1 > 9 * body && j - i > 2) break; gaps = g; j++; keep.push(gaps); }
    function inside(p) { return p[1] > X0 && p[0] < X1; }
    for (var end = j; end > i + 2; end = shorter(end)) {
      var cand = keep[end - i].filter(function (p) { return p[0] > X0 && p[1] < X1; }).sort(function (a, b) { return (b[1] - b[0]) - (a[1] - a[0]); });
      for (var k = 0; k < cand.length; k++) { var r = judge(i, end, cand[k]); if (r) return r; }
      if (end === i + 3) break;
    }
    return null;
    function shorter(e) { var want = keep[e - i].length, x = e - 1; while (x > i + 2 && keep[x - i].length <= want) x--; return x; }
    function judge(i, b, gap) {
      var a = i;
      var mid = (gap[0] + gap[1]) / 2;
      function side(e) { return (e.x0 + e.x1) / 2 < mid ? 0 : 1; }
      function sides(r) { var s = [0, 0]; r.e.forEach(function (e) { s[side(e)]++; }); return s; }
      while (a < b) { var s = sides(rows[a]); if (s[0] && s[1]) break; a++; }
      /* one column may begin a little higher than the other one */
      while (a > i) { var up = rows[a - 1], u0 = sides(up), sd = u0[1] ? 1 : 0, same1 = rows[a].e.concat(rows[a + 1] ? rows[a + 1].e : []).filter(function (e) { return side(e) === sd; }).sort(function (x, y) { return x.y0 - y.y0; })[0]; if ((u0[0] && u0[1]) || !same1 || same1.t !== 'seg' || !isSeg(up.e[0]) || same1.y0 - up.y1 > 0.75 * body || Math.abs(same1.sz - up.e[0].sz) > 0.6) break; a--; }
      /* the left column may be longer than the right one, but a lone line far below belongs under both */
      while (b > a) { var s2 = sides(rows[b]); if (s2[1] || rows[b].y0 - rows[b - 1].y1 < 1.6 * body) break; b--; }
      if (b - a < 2) return null;
      var l = [], r = []; for (var i2 = a; i2 <= b; i2++) rows[i2].e.forEach(function (e) { (side(e) ? r : l).push(e); });
      var form = 0; rows.slice(a, b + 1).forEach(function (r) { if (r.e.some(function (e) { return e.blank; })) form++; }); if (form > 0.3 * (b - a + 1)) return null;          /* a form: read it line by line */
      function lines(list) { var y = []; list.forEach(function (e) { if (e.t !== 'seg') { for (var k = 0; k < Math.min(8, (e.y1 - e.y0) / (1.3 * body)); k++) y.push(-1000 - y.length * 50); return; } if (!y.some(function (v) { return Math.abs(v - e.y) < 1.6; })) y.push(e.y); }); return y; }
      var yl = lines(l), yr = lines(r); if (yl.length < 3 || yr.length < 3) return null;
      var few = yl.length < yr.length ? yl : yr, many = few === yl ? yr : yl, same = few.filter(function (y) { return many.some(function (v) { return Math.abs(v - y) < 1.6; }); }).length / few.length;
      var cl = sum(l.map(chars)) / yl.length, cr = sum(r.map(chars)) / yr.length;
      function fill(list, a0, a1) { var by = {}, w; list.forEach(function (e) { if (e.t === 'seg' && !e.blank) { var y = Math.round(e.y / 2); if (by[y - 1]) y--; by[y] = (by[y] || 0) + e.x1 - e.x0; } }); w = Object.keys(by).map(function (y) { return by[y]; }); return w.length ? median(w) / Math.max(1, a1 - a0) : 1; }
      var lx0 = Math.min.apply(null, l.map(function (e) { return e.x0; })), lx1 = Math.max.apply(null, l.map(function (e) { return e.x1; })), rx0 = Math.min.apply(null, r.map(function (e) { return e.x0; })), rx1 = Math.max.apply(null, r.map(function (e) { return e.x1; }));
      var fl = fill(l, lx0, lx1), fr = fill(r, rx0, rx1), rows2 = 0; for (i2 = a; i2 <= b; i2++) { s = sides(rows[i2]); if (s[0] && s[1]) rows2++; }
      var text = cl >= 20 && cr >= 20 && fl > 0.5 && fr > 0.5, loose = same < 0.6 && (cl >= 14 || cr >= 14);
      if (!(text || loose) || rows[b].y1 - rows[a].y0 < 4 * body) return null;
      /* rows of a table without lines: many holes, the same baselines */
      if (!loose && Math.min(cl, cr) < 26 && rows2 < 5) return null;
      return { a: a, b: b, gap: [lx1, rx0], left: l, right: r, x: [Math.min(X0, lx0), lx1, rx0, Math.max(X1, rx1)] };
    }
  }

  /* text in rows without any lines around it, or only with lines across: is it a table? */
  function looseTable(rows, i, body, H, fills) {
    if (rows[i].e.length < 2 || !rows[i].e.every(isSeg)) return null;
    var first = rows[i], j = i, full = 1, keep = inner(first), pitch = 0, chain = [], stop = 1e9, k;
    function inner(r) { return holes(r, -1e4, 1e4).filter(function (p) { return p[0] > -9e3 && p[1] < 9e3; }); }
    /* lines across, one below the other, equally long: the table ends with the last one */
    var X = [first.iv[0][0], first.iv[first.iv.length - 1][1]];
    H.filter(function (h) { return h.y > first.y0 - 1.3 * body && h.b - h.a > 0.7 * (X[1] - X[0]) && h.a < X[0] + 12 && h.b > X[1] - 12; }).sort(function (a, b) { return a.y - b.y; }).forEach(function (h) {
      var l = chain[chain.length - 1]; if (!l) { if (h.y < first.y1 + 1.2 * body) chain.push(h); return; }
      if (stop < 1e9 || Math.abs(h.a - l.a) > 8 || Math.abs(h.b - l.b) > 8) return;
      if (h.y - l.y > 14 * body) { stop = l.y; return; } chain.push(h);
    });
    var ruled = chain.length >= 3; if (ruled) stop = chain[chain.length - 1].y;
    while (j + 1 < rows.length) {
      var r = rows[j + 1]; if (!r.e.every(isSeg)) break;
      if (ruled && r.y0 > stop - 2) break;
      var jump = r.y0 - rows[j].y1, inside = ruled && r.y1 < stop + 4; if (!inside && jump > Math.max(2.2 * body, pitch * 2.2)) break;
      var g = cross(keep, holes(r, -1e4, 1e4), 0.5 * body); if (!g.length) break;
      if (r.e.length > 1) full++; else if (!inside && (jump > 0.75 * body || r.e[0].x1 - r.e[0].x0 > 0.62 * (X[1] - X[0]))) break;
      if (g.length < keep.length && full > 3 && g.length < 2) break;
      keep = g; j++; pitch = Math.max(pitch, jump);
    }
    while (j > i && rows[j].e.length < 2 && !ruled) j--;
    var lines = ruled ? chain : H.filter(function (h) { return h.y > rows[i].y0 - 1.6 * body && h.y < rows[j].y1 + 1.2 * body && h.b - h.a > 0.5 * (span(i, j)[1] - span(i, j)[0]); });
    if (full < (ruled ? 2 : 3) || keep.length < (lines.length > 2 ? 1 : 2)) return null;
    var ext = span(i, j), xs = [ext[0]].concat(keep.map(function (p) { return (p[0] + p[1]) / 2; }), [ext[1]]), C = xs.length - 1, out = [], cur = null;
    function span(a, b) { var l = 1e9, r = -1e9; for (var q = a; q <= b; q++) rows[q].iv.forEach(function (v) { l = Math.min(l, v[0]); r = Math.max(r, v[1]); }); return [l, r]; }
    /* a new row begins with every line of text, except where a cell simply goes on in the next line */
    for (k = i; k <= j; k++) {
      var cut = lines.some(function (h) { return k > i && h.y > rows[k - 1].y1 - 3 && h.y < rows[k].y0 + 3; }), col = {}; rows[k].e.forEach(function (e) { col[at(e)] = 1; });
      var more = cur && !cut && (ruled || (!col[0] && Object.keys(col).length === 1 && rows[k].y0 - rows[k - 1].y1 < 0.75 * body));
      if (!more) { cur = { e: [], y0: rows[k].y0, y1: rows[k].y1, line: cut || (k === i && lines.some(function (h) { return h.y < rows[i].y0 + 3; })) }; out.push(cur); }
      rows[k].e.forEach(function (e) { cur.e.push(e); }); cur.y1 = rows[k].y1;
    }
    function at(e) { var m = (e.x0 + e.x1) / 2; for (var c = 0; c < C - 1; c++) if (m < xs[c + 1]) return c; return C - 1; }
    if (out.length < 2) return null;
    var ys = [out[0].y0]; for (k = 1; k < out.length; k++) ys.push((out[k - 1].y1 + out[k].y0) / 2); ys.push(out[out.length - 1].y1);
    lines.forEach(function (h) { for (var q = 0; q < ys.length; q++) { var lo = q ? out[q - 1].y1 - 3 : ys[0] - 1.3 * body, hi = q < out.length ? out[q].y0 + 3 : ys[q] + 1.3 * body; if (h.y > lo && h.y < hi) { ys[q] = h.y; break; } } });
    var T = { t: 'table', loose: 1, xs: xs, ys: ys, x0: xs[0], x1: xs[C], y0: ys[0], y1: ys[out.length], h: lines, v: [], cells: [] };
    out.forEach(function (r, ri) { for (var c = 0; c < C; c++) { var q = { r: ri, c: c, rs: 1, cs: 1, x0: xs[c], x1: xs[c + 1], y0: ys[ri], y1: ys[ri + 1], el: r.e.filter(function (e) { return at(e) === c; }), b: [r.line, false, false, false], shade: '' }; if (ri < out.length - 1 ? out[ri + 1].line : lines.some(function (h) { return h.y > rows[j].y1 - 3; })) q.b[2] = true; T.cells.push(q); } });
    lines.forEach(function (h) { h.used = 1; });
    /* the colour behind a cell: a row of heads, every second row */
    var wide = [1e9, -1e9]; lines.forEach(function (h) { wide = [Math.min(wide[0], h.a), Math.max(wide[1], h.b)]; });
    out.forEach(function (r, ri) {
      var on = [], a = 1e9, b = -1e9; T.cells.forEach(function (q) {
        if (q.r !== ri) return; var f = null; (fills || []).forEach(function (x) { if (q.el.length ? q.el.every(function (e) { return x.x0 < e.x0 + 1 && x.x1 > e.x1 - 1 && x.y0 < e.y - 0.5 * e.sz && x.y1 > e.y - 0.1 * e.sz; }) : shadeOf([x], q.x0, r.y0, q.x1, r.y1)) f = x; });
        if (f) { q.shade = f.c; on.push(f); a = Math.min(a, f.y0); b = Math.max(b, f.y1); wide = [Math.min(wide[0], f.x0), Math.max(wide[1], f.x1)]; }
      });
      if (!on.length || b - a > r.y1 - r.y0 + 4 * body) return;
      if (a > (ri ? out[ri - 1].y1 - 1.5 : r.y0 - 2 * body)) ys[ri] = a; if (b < (ri < out.length - 1 ? out[ri + 1].y0 + 1.5 : r.y1 + 2 * body)) ys[ri + 1] = b;
    });
    T.y0 = ys[0]; T.y1 = ys[out.length]; T.cells.forEach(function (q) { q.y0 = ys[q.r]; q.y1 = ys[q.r + 1]; });
    if (wide[0] < ext[0] + 1 && wide[0] > ext[0] - 40 && wide[1] > ext[1] - 1) T.wide = wide;
    T.end = j; return T;
  }
  function isSeg(e) { return e.t === 'seg'; }

  function flow(els, X0, X1, env, deep) {
    var nodes = [], rows = rowsOf(els), body = env.body, i = 0, text = null;
    function lines() { if (!text) { text = { t: 'lines', lines: [], x0: X0, x1: X1 }; nodes.push(text); } return text.lines; }
    while (i < rows.length) {
      var B = beside(rows[i], env, deep); if (B) { nodes.push(B); text = null; i++; continue; }
      var c = deep < 4 && rows.length - i > 2 ? findCols(rows, i, X0, X1, body) : null;
      if (c) {
        for (; i < c.a; i++) row(rows[i]);
        text = null;
        var kids = [{ x0: c.x[0], x1: c.x[1], nodes: flow(c.left, c.x[0], c.x[1], env, deep + 1) }], r = flow(c.right, c.x[2], c.x[3], env, deep + 1);
        if (r.length === 1 && r[0].t === 'cols') kids = kids.concat(r[0].kids); else kids.push({ x0: c.x[2], x1: c.x[3], nodes: r });
        if (env.rtl) kids.reverse();
        nodes.push({ t: 'cols', kids: kids, y0: rows[c.a].y0, y1: rows[c.b].y1 });
        i = c.b + 1; continue;
      }
      var T = env.noLoose ? null : looseTable(rows, i, body, env.H, env.fills);
      if (T) { fillCells(T, env, deep); nodes.push(T); text = null; i = T.end + 1; continue; }
      row(rows[i++]);
    }
    return nodes;
    function row(r) {
      var other = r.e.filter(function (e) { return e.t !== 'seg'; }), segs = r.e.filter(isSeg);
      other.sort(function (a, b) { return a.y0 - b.y0 || a.x0 - b.x0; }).forEach(function (o) { if (o.t === 'pic') { o.beside = segs.length > 0; o.X0 = X0; o.X1 = X1; } nodes.push(o); text = null; });
      var ys = []; segs.sort(function (a, b) { return a.y - b.y; }).forEach(function (s) { var l = ys[ys.length - 1]; if (l && Math.abs(l.y - s.y) < 0.2 * Math.min(l.sz, s.sz) + 0.4) { l.s.push(s); l.sz = Math.max(l.sz, s.sz); } else ys.push({ y: s.y, s: [s], sz: s.sz }); });
      /* a big number beside two lines stands in front of the first one */
      for (var k = 1; k < ys.length - 1; k++) {
        var o = ys[k], up = ys[k - 1], dn = ys[k + 1]; if (o.s.length !== 1 || o.s[0].u.length > 3 || o.y - up.y > 1.6 * o.sz || dn.y - o.y > 1.6 * o.sz) continue;
        if (!up.s.concat(dn.s).every(function (s) { return env.rtl ? s.x1 < o.s[0].x0 : s.x0 > o.s[0].x1; })) continue;
        o.s[0].u.forEach(function (u) { u.y = up.y; }); o.s[0].y = up.y; up.s.push(o.s[0]); ys.splice(k--, 1);
      }
      ys.forEach(function (l) { lines().push(makeLine(l.s, env)); });
    }
  }
  /* boxes that stand side by side: one row of a table that only keeps them in their places */
  function beside(row, env, deep) {
    var n = row.e.filter(function (e) { return e.t === 'table'; }).length; if (n < 1 || deep > 7) return null;
    var g = row.iv.map(function (v) { return { x0: v[0], x1: v[1], e: row.e.filter(function (e) { return e.x0 >= v[0] - 0.6 && e.x1 <= v[1] + 0.6; }) }; }).filter(function (c) { return c.e.length; });
    if (n === 1) {                                 /* one box with three or more lines of text at its side */
      var G = []; g.forEach(function (c) { var tab = c.e.some(function (e) { return e.t !== 'seg'; }), l = G[G.length - 1]; if (l && !tab && !l.tab) { l.x1 = c.x1; l.e = l.e.concat(c.e); } else { c.tab = tab; G.push(c); } });
      /* or a box for a stamp or a photo with text on both sides: two lines are enough there, when the box is higher than they are */
      var mid = G.length === 3 && G[1].tab && !G[0].tab && !G[2].tab && G[1].e.length === 1 && G[1].e[0].cells.length === 1;
      if (!(mid || G.length === 2 && G[0].tab !== G[1].tab) || row.e.some(function (e) { return e.t === 'pic'; })) return null; g = G;
      function rows(l) { var ty = []; l.forEach(function (s) { if (!ty.some(function (y) { return Math.abs(y - s.y) < 2; })) ty.push(s.y); }); return ty.length; }
      if (mid ? Math.max(rows(g[0].e), rows(g[2].e)) < 2 || g[1].e[0].y1 - g[1].e[0].y0 < 3 * env.body : rows((g[0].tab ? g[1] : g[0]).e) < 3) return null;
    } else if (g.length < 2 || g.filter(function (c) { return c.e.some(function (e) { return e.t === 'table'; }); }).length < 2) return null;
    var xs = [], T = { t: 'table', grid: 1, ys: [row.y0, row.y1], y0: row.y0, y1: row.y1, h: [], v: [], cells: [] };
    g.forEach(function (c) { if (!xs.length || c.x0 - xs[xs.length - 1] > 1.5) xs.push(c.x0); c.at = xs.length - 1; xs.push(c.x1); });
    g.forEach(function (c, i) { if (c.e.length > 1 && (i + 1 === g.length || g[i + 1].x0 - c.x1 > 5)) xs[c.at + 1] += 2; });      /* room for the edge of the boxes inside */
    T.xs = xs; T.x0 = xs[0]; T.x1 = xs[xs.length - 1];
    g.forEach(function (c) {
      var b = c.e[0], one = c.e.length === 1 && b.t === 'table' && b.cells.length === 1, q = { r: 0, c: c.at, rs: 1, cs: 1, x0: xs[c.at], x1: c.x1, y0: row.y0, y1: row.y1, b: one ? b.cells[0].b : [false, false, false, false], shade: one ? b.cells[0].shade : '', el: null };
      if (!one) q.bare = 1;
      if (one && b.h[0]) q.line = { c: b.h[0].c, w: Math.max(0.25, Math.min(3, b.h[0].w)) };
      q.nodes = one ? b.cells[0].nodes : flow(c.e, c.x0, c.x1, env, Math.max(3, deep + 1)); T.cells.push(q);
    });
    return T;
  }
  function fillCells(T, env, deep) {
    var e2 = {}; for (var k in env) e2[k] = env[k]; if (!T.loose) e2.noLoose = true;
    T.cells.forEach(function (q) { q.nodes = q.stand ? [{ t: 'lines', lines: q.stand, x0: q.x0, x1: q.x1, turned: 1 }] : flow(q.el, q.x0, q.x1, e2, Math.max(deep + 1, T.loose ? 9 : 3)); q.el = null; });
  }

  /* ---------------------------------------------------------------- one line of text in reading order */
  function makeLine(segs, env) {
    segs.sort(function (a, b) { return a.x0 - b.x0; });
    var parts = [], sz = Math.max.apply(null, segs.map(function (s) { return s.sz; })), W = 0;
    segs.forEach(function (s) { W += s.x1 - s.x0; });
    var word = segs[0].word || 0.25 * sz;
    segs.forEach(function (s) {
      var p = parts[parts.length - 1], gap = p ? s.x0 - p.x1 : 0;
      /* spread-out words of a justified line are no columns */
      if (p && gap < Math.max(parts.length === 1 && p.u.length < 6 && /^([\u2022\u25CF\u25E6\u25CB\u25AA\u25A0\uF0B7\uFFFDo*\u2013-]|\(?[A-Za-z\d.]{1,5}[.)])$/.test(p.u.map(function (o) { return o.s; }).join('')) ? 2.2 * sz : 0, Math.min(1.45 * sz, Math.max(3 * word, 0.95 * sz)), Math.min(2.3 * word, 2.6 * sz)) && segs.length > 1 && !(s.sign && p.x1 > p.x0)) { p.u.push({ s: ' ', x0: p.x1, x1: s.x0, y: s.y, sz: s.sz, f: s.u[0].f, c: s.u[0].c, space: 1 }); p.u = p.u.concat(s.u); p.x1 = s.x1; }
      else parts.push({ x0: s.x0, x1: s.x1, u: s.u });
    });
    var rtl = 0, ltr = 0; parts.forEach(function (p) { p.u.forEach(function (o) { var k = L.arab(o.s) ? 1 : /[A-Za-z\u0900-\u0DFF]/.test(o.s) ? -1 : 0; if (k > 0) rtl++; else if (k < 0) ltr++; }); });
    var line = { y: segs[0].y, x0: parts[0].x0, x1: Math.max.apply(null, parts.map(function (p) { return p.x1; })), sz: sz, rtl: rtl + ltr ? rtl > 0 && rtl >= ltr * 0.6 || !rtl && env.rtl && parts.some(function (p) { return behind(p.u, true); }) : !!env.rtl, w: W, form: segs.some(function (s) { return s.blank; }) };
    var base = parts.reduce(function (y, p) { var a = p.u.filter(function (o) { return !o.va && !o.space; }); return a.length ? a[0].y : y; }, segs[0].y); line.y = base;
    /* how wide the first word is, and where the second one begins: needed to see whether a line was broken or ended */
    var us = parts[line.rtl ? parts.length - 1 : 0].u, i, n = us.length;
    if (!line.rtl) { for (i = 0; i < n && !us[i].space; i++); line.fw = (i < n ? us[i].x0 : us[n - 1].x1) - line.x0; line.tx = i < n ? us[i].x1 : parts[1] ? parts[1].x0 : line.x1; }
    else { for (i = n - 1; i >= 0 && !us[i].space; i--); line.fw = line.x1 - (i >= 0 ? us[i].x1 : us[0].x0); line.tx = i >= 0 ? us[i].x0 : parts.length > 1 ? parts[parts.length - 2].x1 : line.x0; }
    if (line.rtl) parts.reverse();
    line.parts = parts.map(function (p) { return { x0: p.x0, x1: p.x1, runs: runs(p.u, line, env) }; });
    return line;
  }
  /* a part of an Urdu line without a letter of its own: "(1)" is stored as ")1(" and "1." as ".1", and the lines to write on stand on the other side */
  function behind(us, only) {
    var s = us.map(function (u) { return u.s; }).join('');
    return /^[^()\[\]]*[)\]][^()\[\]]+[(\[]/.test(s) || !only && !/[A-Za-z]/.test(s) && (/_{3}|[\u2610-\u2612]/.test(s) || /^\s*\.\d{1,3}\s*$/.test(s));
  }
  function runs(us, line, env) {
    us = kruti(us, env);
    if (env.indic) us = L.indic(us, env.visual);
    if (us.some(function (u) { return L.arab(u.s); })) us = L.bidi(us, line.rtl); else if (line.rtl && behind(us)) us = L.bidi(us, true, true); else if (line.rtl) us.forEach(function (u) { u.way = 1; });
    var out = [], cur = null;
    us.forEach(function (u) {
      var f = env.fonts[u.f] || { family: 'Arial' }, link = u.space ? '' : linkAt(u, env.links);
      var s = style({ font: u.un || f.legacy === 'old' || (f.legacy && !env.kruti) ? (u.un ? 'Nirmala UI' : f.name) : f.family, size: round(u.va ? u.big : u.un ? u.sz * 0.82 : u.sz), b: f.bold || u.b, i: f.italic, c: u.c, u: u.ul, s: u.st, va: u.va, url: link, bad: u.bad, way: u.way });
      if (cur && u.space) { cur.s += ' '; return; }
      if (cur && cur.st === s) cur.s += u.s; else { cur = { s: u.s, st: s }; out.push(cur); }
    });
    out.forEach(function (r) { r.s = L.tidy(r.s).normalize('NFC'); });
    /* a sign must not be cut off from its letter by a change of style */
    for (var i = 1; i < out.length; i++) if (/^[\u0300-\u036F\u093A-\u094D\u0901-\u0903\u0981-\u0983\u09BC-\u09CD\u0A3C-\u0A4D\u0ABC-\u0ACD\u0B3C-\u0B4D\u0BBE-\u0BCD\u0C3E-\u0C4D\u0CBC-\u0CCD\u0D3E-\u0D4D]/.test(out[i].s) && out[i - 1].st.url === out[i].st.url) { out[i - 1].s += out[i].s; out.splice(i--, 1); }
    return out;
  }
  function linkAt(u, links) { var x = (u.x0 + u.x1) / 2, y = u.y - 0.3 * u.sz; for (var i = 0; i < links.length; i++) { var r = links[i]; if (x > r.x0 - 0.5 && x < r.x1 + 0.5 && y > r.y0 - 1 && y < r.y1 + 1) return r.url; } return ''; }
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

  /* ---------------------------------------------------------------- pictures drawn with lines (charts, logos) */
  /* coloured boxes without a word on them: the bars of a chart, blocks of colour. Bars that stand on one line, or start at one line, are one chart */
  function bare(raw, tables, segs) {
    var l = raw.fills.filter(function (f) {
      var w = f.x1 - f.x0, h = f.y1 - f.y0, c = parseInt(f.c, 16); if (Math.min(w, h) < 4 || w * h < 60 || w > 0.9 * raw.w || h > 0.9 * raw.h || (c >> 16) + (c >> 8 & 255) + (c & 255) > 690) return false;
      return !tables.some(function (t) { return f.x0 > t.x0 - 3 && f.x1 < t.x1 + 3 && f.y0 > t.y0 - 3 && f.y1 < t.y1 + 3; });
    });
    if (!l.length || l.length > 1500) return [];
    l = l.filter(function (f) { return !segs.some(function (s) { return Math.min(s.x1, f.x1) - Math.max(s.x0, f.x0) > 0.5 * Math.min(s.x1 - s.x0, f.x1 - f.x0) && s.y - 0.35 * s.sz > f.y0 && s.y - 0.35 * s.sz < f.y1; }); });
    var out = l.map(function (f) { return { x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1, n: f.x1 - f.x0 > 24 && f.y1 - f.y0 > 24 ? 3 : 1, k: 1, bar: 1 }; });
    for (var i = 0; i < l.length; i++) for (var j = i + 1; j < l.length; j++) {
      var a = l[i], b = l[j], aw = a.x1 - a.x0, bw = b.x1 - b.x0, ah = a.y1 - a.y0, bh = b.y1 - b.y0, up = Math.abs(a.y1 - b.y1) < 1.5 && Math.abs(aw - bw) < 1.5 && Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1) < 3.5 * aw && Math.max(ah, bh) > 14, on = Math.abs(a.x0 - b.x0) < 1.5 && Math.abs(ah - bh) < 1.5 && Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1) < 3.5 * ah && Math.max(aw, bw) > 14;
      if (up || on) out.push({ x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1), n: 3, k: 1, bar: 1 });
    }
    return out;
  }
  function drawings(raw, tables, segs) {
    var plain = bare(raw, tables, segs), list = raw.arts.filter(function (a) { return a.x1 - a.x0 < 0.97 * raw.w || a.y1 - a.y0 < 0.9 * raw.h; }).map(function (a) { return { x0: a.x0, x1: a.x1, y0: a.y0, y1: a.y1, n: a.n, k: 1, curve: a.curve }; });
    list = list.concat(plain); if (!list.length && raw.fills.length < 60) return [];
    /* a code to scan: many small squares, no words between them; it may stand in a box or a table too */
    function code(a) { var w = a.x1 - a.x0, h = a.y1 - a.y0; return a.s > 60 && w > 24 && w < 1.5 * h && h < 1.5 * w && !segs.some(function (s) { return s.x1 > a.x0 && s.x0 < a.x1 && s.y > a.y0 && s.y0 < a.y1; }); }
    var bits = raw.fills.filter(function (f) { return f.c !== 'ffffff' && f.x1 - f.x0 < 12 && f.y1 - f.y0 < 12 && tables.some(function (t) { return f.x0 > t.x0 - 3 && f.x1 < t.x1 + 3 && f.y0 > t.y0 - 3 && f.y1 < t.y1 + 3; }); });
    var codes = bits.length > 60 && bits.length < 60000 ? near(bits.map(function (f) { return { x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1, n: 1, k: 0, s: 1 }; }), raw).filter(code) : [];
    /* coloured areas and short lines that touch a drawing belong to it (the bars of a chart) */
    var more = raw.fills.filter(function (f) { return f.c !== 'ffffff' && (f.x1 - f.x0) * (f.y1 - f.y0) < 0.25 * raw.w * raw.h && !tables.some(function (t) { return f.x0 > t.x0 - 3 && f.x1 < t.x1 + 3 && f.y0 > t.y0 - 3 && f.y1 < t.y1 + 3; }); }).map(function (f) { return { x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1, n: 1, k: 0, s: Math.max(f.x1 - f.x0, f.y1 - f.y0) < 40 ? 1 : 0 }; });
    raw.rules.forEach(function (r) { if (r.used) return; more.push(r.h ? { x0: r.a, x1: r.b, y0: r.y - 0.5, y1: r.y + 0.5, n: 1, k: 0 } : { x0: r.x - 0.5, x1: r.x + 0.5, y0: r.a, y1: r.b, n: 1, k: 0 }); });
    if (more.length < 60000) list = list.concat(more);
    list = list.filter(function (a) { return !tables.some(function (t) { return !t.box && a.x0 > t.x0 - 3 && a.x1 < t.x1 + 3 && a.y0 > t.y0 - 3 && a.y1 < t.y1 + 3; }); });
    if (list.length > 150) list = near(list, raw);
    for (var again = true; again;) {
      again = false;
      for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) { var a = list[i], b = list[j]; if (a.x0 - 9 < b.x1 && b.x0 - 9 < a.x1 && a.y0 - 9 < b.y1 && b.y0 - 9 < a.y1) { list[i] = { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1), n: a.n + b.n, k: a.k + b.k, s: (a.s || 0) + (b.s || 0), curve: a.curve || b.curve }; list.splice(j, 1); j--; again = true; } }
    }
    return list.filter(function (a) {
      var w = a.x1 - a.x0, h = a.y1 - a.y0; if (w < 14 || h < 14 || a.n < 3) return false;
      if (!a.k) return code(a);
      /* text all over it: a coloured background, not a picture */
      var t = segs.filter(function (s) { return s.x0 > a.x0 - 2 && s.x1 < a.x1 + 2 && s.y > a.y0 && s.y < a.y1 + 2; }), area = sum(t.map(function (s) { return (s.x1 - s.x0) * s.sz; }));
      return area < 0.32 * w * h && !(w > 0.9 * raw.w && h > 0.8 * raw.h);
    }).concat(codes);
  }

  /* maps and technical drawings have thousands of lines: what lies in the same small square of the page belongs together */
  function near(list, raw) {
    var up = list.map(function (a, i) { return i; }), own = new Map(), W = Math.ceil(raw.w / 9) + 2, H = Math.ceil(raw.h / 9) + 2, sets = new Map();
    function root(x) { while (up[x] !== x) x = up[x] = up[up[x]]; return x; }
    function lim(v, m) { return Math.max(0, Math.min(m, Math.floor(v / 9))); }
    list.forEach(function (a, i) {
      for (var x = lim(a.x0, W), x1 = lim(a.x1, W), y1 = lim(a.y1, H); x <= x1; x++) for (var y = lim(a.y0, H); y <= y1; y++) { var k = x * 4096 + y, o = own.get(k); if (o === undefined) own.set(k, i); else up[root(i)] = root(o); }
    });
    list.forEach(function (a, i) { var r = root(i), b = sets.get(r); if (!b) sets.set(r, a); else sets.set(r, { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1), n: a.n + b.n, k: a.k + b.k, s: (a.s || 0) + (b.s || 0), curve: a.curve || b.curve }); });
    return Array.from(sets.values());
  }

  /* ---------------------------------------------------------------- a page */
  function page(raw, ctx) {
    var g = units(raw, ctx), list = twice(chunks(g)), H, V, body, bs, segs = [], tables, k;
    soften(raw, g);
    H = joinRules(raw.rules.filter(function (r) { return r.h; }), 1); V = joinRules(raw.rules.filter(function (r) { return !r.h && r.b - r.a > 4; }), 0);
    bs = bands(list);
    var sizes = {}; g.forEach(function (o) { if (o.s !== ' ') { var r = Math.round(o.sz); sizes[r] = (sizes[r] || 0) + 1; } });
    body = +Object.keys(sizes).sort(function (a, b) { return sizes[b] - sizes[a]; })[0] || 11;
    bs.forEach(function (b) { segs = segs.concat(segments(b, V, raw.spaces > 0.06 * g.length)); });

    /* lines under and through words */
    H = H.filter(function (h) {
      var hit = false;
      segs.forEach(function (s) {
        var d = h.y - s.y; if (d < -0.5 * s.sz || d > 0.32 * s.sz || h.w > 0.2 * s.sz || h.a < s.x0 - 2.5 || h.b > s.x1 + 2.5 || h.b - h.a < 0.3 * s.sz) return;
        if (d < -0.02 * s.sz && d > -0.14 * s.sz) return;
        hit = true; s.u.forEach(function (o) { var m = (o.x0 + o.x1) / 2; if (m > h.a - 0.5 && m < h.b + 0.5) { if (d < 0) o.st = 1; else o.ul = 1; } });
      });
      return !hit;
    });

    /* forms: what was typed into the fields belongs to the text */
    raw.fields.forEach(function (f) { var s = field(f, raw, ctx); if (s) segs.push(s); });

    signs(raw, segs, H, V);
    tables = grids(H, V, raw); tables = tables.concat(cards(raw, tables, segs, body));
    var inkArea = segs.reduce(function (b, s) { return { x0: Math.min(b.x0, s.x0), x1: Math.max(b.x1, s.x1), y0: Math.min(b.y0, s.y0), y1: Math.max(b.y1, s.y1) }; }, { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 });
    var frame = null;
    tables = tables.filter(function (t) {
      var one = t.xs.length === 2 && t.ys.length === 2, w = t.x1 - t.x0, h = t.y1 - t.y0, inside = segs.filter(function (s) { return s.x0 > t.x0 - 2 && s.x1 < t.x1 + 2 && s.y > t.y0 && s.y < t.y1 + 2; });
      t.n = inside.length; t.box = one;
      if (w > 0.72 * raw.w && h > 0.72 * raw.h && (one || (t.xs.length - 1) * (t.ys.length - 1) <= 9) && inside.length > 0.8 * segs.length && hollow(t, inside)) { frame = { x0: t.x0, x1: t.x1, y0: t.y0, y1: t.y1, c: t.h[0].c, w: Math.max(t.h[0].w, 0.5) }; return false; }
      if (!inside.length && (w < 14 || h < 14)) return false;                            /* a tick box */
      if (!inside.length && one) return false;
      if (one && inside.length === 1 && h < 2.6 * inside[0].sz && segs.some(function (s) { return s !== inside[0] && Math.abs(s.y - inside[0].y) < 0.6 * Math.max(s.sz, inside[0].sz) && (s.x1 < t.x0 || s.x0 > t.x1) && !s.blank && !tables.some(function (q) { return q !== t && s.x0 > q.x0 && s.x1 < q.x1 && s.y > q.y0 && s.y < q.y1; }); })) { t.h.concat(t.v).forEach(function (r) { r.used = 1; }); return false; }       /* a word in a frame at the side of a line */
      if (one && w < 44 && h < 44 && inside.length === 1 && inside[0].u.length < 4 && segs.some(function (s) { return s !== inside[0] && s.x0 > t.x1 - 1 && s.x0 < t.x1 + 40 && s.y > t.y0 - 2 && s.y0 < t.y1 + 2; })) { t.h.concat(t.v).forEach(function (r) { r.used = 1; }); return false; }       /* a number in a little box in front of a line */
      if ((t.xs.length - 1) * (t.ys.length - 1) > 3000) return false;
      return true;
    });
    function hollow(t, inside) { if (t.xs.length === 2 && t.ys.length === 2) return true; var q = cells(t, []), most = 0; q.forEach(function (c) { most = Math.max(most, inside.filter(function (s) { return s.x0 > c.x0 - 2 && s.x1 < c.x1 + 2 && s.y > c.y0 && s.y < c.y1 + 2; }).length); }); return most > 0.95 * inside.length; }
    tables.forEach(function (t) { t.h.concat(t.v).forEach(function (r) { r.used = 1; }); });
    /* a page border of two lines, with corners: all of it belongs to the border */
    if (frame) H.forEach(function (h) { if (Math.min(Math.abs(h.y - frame.y0), Math.abs(h.y - frame.y1)) < 12 && (h.a < frame.x0 + 14 || h.b > frame.x1 - 14)) h.used = 1; });
    raw.rules.forEach(function (r) { tables.forEach(function (t) { if (r.h ? r.y > t.y0 - 3 && r.y < t.y1 + 3 && r.a > t.x0 - 4 && r.b < t.x1 + 4 : r.x > t.x0 - 3 && r.x < t.x1 + 3 && r.a > t.y0 - 4 && r.b < t.y1 + 4) r.used = 1; }); if (frame && (r.h ? Math.min(Math.abs(r.y - frame.y0), Math.abs(r.y - frame.y1)) < 12 : Math.min(Math.abs(r.x - frame.x0), Math.abs(r.x - frame.x1)) < 12)) r.used = 1; });

    blanks(raw, H, segs, body);

    /* pictures */
    var pics = [], area = raw.w * raw.h, back = null;
    raw.images.forEach(function (b) {
      var w = Math.min(b.x1, raw.w) - Math.max(b.x0, 0), h = Math.min(b.y1, raw.h) - Math.max(b.y0, 0); if (w < 3 || h < 3 || (w < 9 && h < 9 && !b.many)) return;
      var full = w * h > 0.7 * area;
      if (full) { if (raw.ocr) return; if (segs.length) { back = back || b; b.back = 1; } }
      pics.push({ t: 'pic', x0: Math.max(0, b.x0), x1: Math.min(raw.w, b.x1), y0: Math.max(0, b.y0), y1: Math.min(raw.h, b.y1), im: b, back: !!b.back });
    });
    pics = glue(pics);
    var art = drawings(raw, tables, segs);
    art.forEach(function (a) {
      if (pics.some(function (p) { return !p.back && p.x0 < a.x0 + 3 && p.x1 > a.x1 - 3 && p.y0 < a.y0 + 3 && p.y1 > a.y1 - 3; })) return;
      var b = { x0: Math.max(0, a.x0 - 1), x1: Math.min(raw.w, a.x1 + 1), y0: Math.max(0, a.y0 - 1), y1: Math.min(raw.h, a.y1 + 1) }, inside;
      /* the words of a chart stay in its picture; they are kept as its description too */
      for (var t = 0; t < 2; t++) { inside = segs.filter(function (s) { return s.x1 > b.x0 - 4 && s.x0 < b.x1 + 4 && s.y > b.y0 - 2 && s.y0 < b.y1 + 0.5 * s.sz && s.x1 - s.x0 < 0.8 * (b.x1 - b.x0); }); inside.forEach(function (s) { b.x0 = Math.max(0, Math.min(b.x0, s.x0 - 1)); b.x1 = Math.min(raw.w, Math.max(b.x1, s.x1 + 1)); b.y0 = Math.max(0, Math.min(b.y0, s.y0 - 1)); b.y1 = Math.min(raw.h, Math.max(b.y1, s.y1 + 2)); }); }
      segs = segs.filter(function (s) { return inside.indexOf(s) < 0; });
      tables = tables.filter(function (q) { return !(q.x0 > b.x0 - 4 && q.x1 < b.x1 + 4 && q.y0 > b.y0 - 4 && q.y1 < b.y1 + 4); });
      pics = pics.filter(function (p) { return p.back || !(p.x0 > b.x0 - 2 && p.x1 < b.x1 + 2 && p.y0 > b.y0 - 2 && p.y1 < b.y1 + 2); });
      pics.push({ t: 'pic', x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, crop: 1, words: inside });
    });
    /* small drawings and coloured pieces that go nowhere: they are counted, and the page says so */
    var small = raw.arts.concat(bare(raw, tables, segs)).filter(function (a) { var w = a.x1 - a.x0, h = a.y1 - a.y0; return Math.min(w, h) >= 4 && w * h >= 40 && w * h < 0.05 * raw.w * raw.h && !pics.some(function (p) { return !p.back && a.x0 > p.x0 - 3 && a.x1 < p.x1 + 3 && a.y0 > p.y0 - 3 && a.y1 < p.y1 + 3; }) && !segs.some(function (s) { return s.x1 > a.x0 + 1 && s.x0 < a.x1 - 1 && s.y > a.y0 + 1 && s.y0 < a.y1 - 1; }); });
    small = small.length ? near(small, raw).length : 0;

    /* what kind of letters */
    var hintN = 0, any = false, arab = 0, latin = 0;
    segs.forEach(function (s) { if (s.u.some(function (o) { return L.isIndic(o.s); })) { any = true; hintN += L.hint(s.u); } s.u.forEach(function (o) { if (L.arab(o.s)) arab++; else if (/[A-Za-z\u0900-\u0DFF]/.test(o.s)) latin++; }); });
    ctx.hint = (ctx.hint || 0) + hintN;
    /* the browser notes the letters in reading order, and so does Word */
    var order = ctx.hint + (raw.marked && ctx.told ? -1e6 : ctx.word ? -2 : 0);
    var env = { body: body, fonts: ctx.fonts, links: raw.links, indic: any, visual: order >= 0, rtl: arab > latin, H: H.filter(function (h) { return !h.used && h.b - h.a > 20; }), fills: raw.fills.filter(function (f) { return f.c !== 'ffffff' && f.x1 - f.x0 > 12 && f.y1 - f.y0 > 0.8 * body && f.y1 - f.y0 < 0.3 * raw.h; }), legacy: raw.legacy.kruti, kruti: ctx.kruti };

    /* words into their tables, small tables into the cells of big ones */
    tables.sort(function (a, b) { return (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0); });
    var top = [], front = pics.filter(function (p) { return !p.back; });
    tables.forEach(function (t) { t.cells = cells(t, raw.fills); });
    function put(e, own) {
      for (var i = tables.length - 1; i >= 0; i--) {                                      /* the smallest first */
        var t = tables[i]; if (t === own || (own && (t.x1 - t.x0) * (t.y1 - t.y0) <= (own.x1 - own.x0) * (own.y1 - own.y0))) continue;
        var x = (e.x0 + e.x1) / 2, y = e.t === 'seg' ? e.y - 0.3 * e.sz : (e.y0 + e.y1) / 2;
        if (x < t.x0 || x > t.x1 || y < t.y0 || y > t.y1) continue;
        if (e.t !== 'seg' && (e.x1 - e.x0 > t.x1 - t.x0 + 6 || e.y1 - e.y0 > t.y1 - t.y0 + 6)) continue;
        for (var c = 0; c < t.cells.length; c++) { var q = t.cells[c]; if (x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1) { q.el.push(e); return; } }
      }
      top.push(e);
    }
    var lists = pairs(raw, env.H, segs, body); if (lists.length) env.H = env.H.filter(function (h) { return !h.used; });
    segs.forEach(function (s) { if (!s.placed) put(s); }); lists.forEach(function (t) { put(t, t); fillCells(t, env, 3); }); front.forEach(function (p) { put(p); });
    var all = tables.slice(); all.reverse().forEach(function (t) { put(t, t); });
    /* words that run up or down in a narrow cell */
    var stand = raw.turned.length ? turned(raw, env, ctx) : [];
    stand = stand.filter(function (l) {
      if (!l.up) return true;
      for (var i = tables.length - 1; i >= 0; i--) { var t = tables[i]; if (l.px < t.x0 || l.px > t.x1 || l.py < t.y0 || l.py > t.y1) continue; for (var c = 0; c < t.cells.length; c++) { var q = t.cells[c]; if (l.px > q.x0 && l.px < q.x1 && l.py > q.y0 && l.py < q.y1 && !q.el.length && (!q.up || q.up === l.up)) { q.up = l.up; (q.stand = q.stand || []).push(l); raw.turned.length = Math.max(0, raw.turned.length - l.n); return false; } } }
      return true;
    });
    all.forEach(function (t) { fillCells(t, env, 3); });
    var X0 = inkArea.x0 < 1e9 ? inkArea.x0 : 0, X1 = inkArea.x1 > 0 ? inkArea.x1 : raw.w;
    tables.forEach(function (t) { X0 = Math.min(X0, t.x0); X1 = Math.max(X1, t.x1); });
    var nodes = flow(top, X0, X1, env, 0);
    var water = null; if (stand.length) { var tl = stand; var sl = tl.filter(function (l) { return l.slant; }); if (sl.length === 1) { water = sl[0]; raw.turned.length = Math.max(0, raw.turned.length - water.slant.s.length); tl = tl.filter(function (l) { return l !== water; }); } if (tl.length) { nodes.push({ t: 'lines', lines: tl, x0: X0, x1: X1, turned: 1 }); } }
    pics.forEach(function (p) { if (p.words) { p.alt = p.words.map(function (s) { return runs(s.u, { rtl: false }, env).map(function (r) { return r.s; }).join(''); }).join(' '); p.words = null; } });
    /* single lines across between paragraphs */
    var single = env.H.filter(function (h) { return !h.used && h.b - h.a > 40 && h.w < 6 && !pics.some(function (p) { return h.y > p.y0 - 1 && h.y < p.y1 + 1 && h.a > p.x0 - 2 && h.b < p.x1 + 2; }); }).map(function (h) { return { y: h.y, a: h.a, b: h.b, c: h.c, w: h.w }; });
    var fills = raw.fills.filter(function (f) { return f.c !== 'ffffff' && f.y1 - f.y0 > 6 && f.x1 - f.x0 > 30; });
    /* colour behind whole parts of the page (a blue column, a certificate) */
    var ground = 0; fills.forEach(function (f) { if (!tables.some(function (t) { return f.x0 > t.x0 - 4 && f.x1 < t.x1 + 4 && f.y0 > t.y0 - 4 && f.y1 < t.y1 + 4; }) && (f.y1 - f.y0 > 0.3 * raw.h || (f.y1 - f.y0 > 100 && f.x1 - f.x0 < 0.6 * raw.w))) { f.g = 1; ground = Math.max(ground, 1); } });
    var A = raw.w * raw.h; if (raw.shading || raw.arts.some(function (a) { return (Math.min(a.x1, raw.w) - Math.max(0, a.x0)) * (Math.min(a.y1, raw.h) - Math.max(0, a.y0)) > 0.05 * A && !pics.some(function (p) { return p.crop && a.x0 > p.x0 - 6 && a.x1 < p.x1 + 6 && a.y0 > p.y0 - 6 && a.y1 < p.y1 + 6; }); })) ground = 2;
    return { water: water, ground: ground, plain: !tables.length && !pics.length, w: raw.w, h: raw.h, nodes: nodes, back: pics.filter(function (p) { return p.back; }), frame: frame, single: single, fills: fills, body: body, n: g.filter(function (o) { return o.s !== ' '; }).length, bad: Math.max(0, raw.bad), ocr: raw.ocr, scan: raw.big, images: raw.images.length, arts: raw.arts.length, crops: art.length, small: small, legacy: raw.legacy, turned: raw.turned.length, fields: raw.fields.length, notes: raw.notes || 0, rtl: env.rtl, X0: X0, X1: X1, indic: any, sizes: sizes };
  }
  /* areas of colour with words in them that stand side by side: boxes, even without a line round them. Each is read by itself */
  function cards(raw, tables, segs, body) {
    var l = raw.fills.filter(function (f) { var w = f.x1 - f.x0, h = f.y1 - f.y0; return f.c !== 'ffffff' && w > 40 && w < 0.72 * raw.w && h > 2.4 * body && h < 0.5 * raw.h && !tables.some(function (t) { return Math.min(f.x1, t.x1) > Math.max(f.x0, t.x0) + 2 && Math.min(f.y1, t.y1) > Math.max(f.y0, t.y0) + 2; }); });
    /* one entry of a list with lines between its entries is no box */
    l = l.filter(function (f) { return !raw.rules.some(function (r) { return r.h && Math.abs(r.a - f.x0) < 4 && Math.abs(r.b - f.x1) < 4 && Math.min(Math.abs(r.y - f.y0), Math.abs(r.y - f.y1)) < 2; }); });
    if (l.length < 2 || l.length > 400) return [];
    l = l.filter(function (f, i) { return !l.some(function (o, k) { return o !== f && o.x0 < f.x0 + 1.5 && o.x1 > f.x1 - 1.5 && o.y0 < f.y0 + 1.5 && o.y1 > f.y1 - 1.5 && (k < i || (o.x1 - o.x0) * (o.y1 - o.y0) > (f.x1 - f.x0) * (f.y1 - f.y0) + 20); }); });
    l = l.filter(function (f) {
      var ys = []; f.n = 0;
      for (var i = 0; i < segs.length; i++) { var s = segs[i], y = s.y - 0.3 * s.sz; if (y < f.y0 || y > f.y1 || s.x1 < f.x0 + 1 || s.x0 > f.x1 - 1) continue; if (s.x0 < f.x0 - 1 || s.x1 > f.x1 + 1) return false; if (!ys.some(function (v) { return Math.abs(v - s.y) < 2; })) ys.push(s.y); }
      f.n = ys.length; return f.n > 0;
    });
    function next(a, b) { return a !== b && Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1) > 3 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.6 * Math.min(a.y1 - a.y0, b.y1 - b.y0); }
    l = l.filter(function (f) { return l.some(function (o) { return next(f, o) && f.n + o.n > 2; }); });
    if (l.some(function (f) { return l.some(function (o) { return o !== f && Math.min(f.x1, o.x1) > Math.max(f.x0, o.x0) + 2 && Math.min(f.y1, o.y1) > Math.max(f.y0, o.y0) + 2; }); })) return [];
    return l.map(function (f) { return { t: 'table', xs: [f.x0, f.x1], ys: [f.y0, f.y1], h: [], v: [], x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1 }; });
  }
  /* a box with round corners and words in it is a box, not a drawing: its words stay words */
  function soften(raw, g) {
    var more = 0;
    /* a ring or a dot behind a number or a letter */
    raw.arts = raw.arts.filter(function (a) {
      var w = a.x1 - a.x0, h = a.y1 - a.y0; if (!a.curve || w < 6 || h < 6 || w > 34 || h > 34 || Math.abs(w - h) > 0.35 * Math.max(w, h)) return true;
      var n = g.filter(function (o) { return o.s !== ' ' && o.x1 > a.x0 && o.x0 < a.x1 && o.y > a.y0 && o.y - 0.7 * o.sz < a.y1; });
      return !(n.length && n.length < 4 && n.every(function (o) { return /[\p{L}\p{N}]/u.test(o.s) && o.x0 > a.x0 - 1 && o.x1 < a.x1 + 1 && o.y < a.y1 + 1 && o.y - 0.7 * o.sz > a.y0 - 2; }));
    });
    raw.arts = raw.arts.filter(function (a) {
      if (!a.soft) return true;
      var n = 0; for (var i = 0; i < g.length && n < 2; i++) { var o = g[i]; if (o.s !== ' ' && o.x0 > a.x0 - 1 && o.x1 < a.x1 + 1 && o.y > a.y0 && o.y - 0.4 * o.sz < a.y1 && o.y - 0.4 * o.sz > a.y0) n++; }
      if (n < 2) return true;
      if (a.soft.f) { raw.fills.push({ x0: a.x0, x1: a.x1, y0: a.y0, y1: a.y1, c: a.soft.f, q: a.q }); more++; }
      if (a.soft.s) [[1, a.y0, a.x0, a.x1], [1, a.y1, a.x0, a.x1], [0, a.x0, a.y0, a.y1], [0, a.x1, a.y0, a.y1]].forEach(function (e) { var r = { h: e[0], a: e[2], b: e[3], w: Math.max(0.5, a.soft.w), c: a.soft.s }; r[e[0] ? 'y' : 'x'] = e[1]; raw.rules.push(r); });
      return false;
    });
    if (more) raw.fills.sort(function (a, b) { return (a.q || 0) - (b.q || 0); });
  }
  /* lines to write on ("Name ________") are drawn; in Word they are typed */
  function blanks(raw, H, segs, body) {
    var made = [];
    H.forEach(function (h) { if (h.used || h.w > 2.6 || h.b - h.a < 18 || h.b - h.a > 0.95 * raw.w) return;
      /* bars or another line that stand on it: the ground line of a chart */
      if (raw.rules.some(function (r) { return !r.h && r.b - r.a > 8 && Math.abs(r.b - h.y) < 1.6 && r.x > h.a - 2 && r.x < h.b + 2; }) || raw.fills.some(function (f) { return f.c !== 'ffffff' && f.y1 - f.y0 > 4 && Math.abs(f.y1 - h.y) < 1.6 && f.x0 > h.a - 2 && f.x1 < h.b + 2 && f.x1 - f.x0 < 0.8 * (h.b - h.a); })) return;
      h.free = 1; });
    var list = H.filter(function (h) { return h.free; }).sort(function (a, b) { return a.y - b.y || a.a - b.a; });
    list.forEach(function (h) {
      var best = null, below = null, above = false, right = false;
      segs.forEach(function (s) {
        if (s.sign && !/[\u2610\u2611\u2612]/.test(s.u[0].s)) return;
        var d = h.y - s.y;
        if (d > -0.14 * s.sz && d < 0.62 * s.sz) { if (s.x1 < h.a + 3 && h.a - s.x1 < 40 && (!best || s.x1 > best.x1)) best = s; if (s.x0 > h.b - 3 && s.x0 - h.b < 40) right = s; }
        if (s.x1 > h.a && s.x0 < h.b) { if (s.y0 > h.y - 1 && s.y0 - h.y < 1.1 * s.sz && s.x0 > h.a - 6 && s.x1 < h.b + 6 && (!below || s.y < below.y)) below = s; if (h.y > s.y - 1 && h.y - s.y < 1.3 * s.sz) above = true; }
      });
      var last = made.filter(function (m) { return h.y - m.h.y > 11 && h.y - m.h.y < 46 && (Math.abs(m.h.b - h.b) < 6 || Math.abs(m.h.a - h.a) < 6); })[0];
      var twin = h.dash && list.some(function (o) { return o !== h && o.dash && Math.abs(o.a - h.a) < 4 && Math.abs(o.b - h.b) < 4 && Math.abs(o.y - h.y) > 11 && Math.abs(o.y - h.y) < 46 && !between(o, h); });
      if (!(best && !above) && !(right && !best && !above) && !(last && !above && !between(last.h, h)) && !twin && !(below && !above && h.b - h.a < 0.5 * raw.w)) return;
      var near = best || right || last && last.s || below, sz = near ? near.sz : body, w = 0.556 * sz, n = Math.max(3, Math.floor((h.b - h.a) / w)), y = (best || right) ? (best || right).y : h.y - 0.1 * sz, u = [], k = { font: near && near.u[0].f };
      for (var i = 0; i < n; i++) u.push({ s: '_', x0: h.a + i * (h.b - h.a) / n, x1: h.a + (i + 1) * (h.b - h.a) / n, y: y, sz: sz, f: '', c: h.c, q: 1e6 });
      made.push({ h: h, s: { t: 'seg', blank: 1, u: u, x0: h.a, x1: h.b, y: y, sz: sz, y0: y - 0.74 * sz, y1: y + 0.2 * sz, w: h.b - h.a, word: 0.25 * sz } });
    });
    function between(p, q) { var a = Math.min(p.y, q.y), b = Math.max(p.y, q.y); return segs.some(function (s) { return s.y > a + 1 && s.y0 < b - 1 && s.x1 > q.a && s.x0 < q.b && s.y < b + 0.3 * s.sz && s.y - 0.4 * s.sz > a; }); }
    made.forEach(function (m) { m.h.used = 1; segs.push(m.s); raw.rules.forEach(function (r) { if (r.h && Math.abs(r.y - m.h.y) < 1.4 && r.a > m.h.a - 3 && r.b < m.h.b + 3) r.used = 1; }); });
    return made.length;
  }
  /* lists with a line under every entry (word and meaning, thing and price) that stand side by side on the page */
  function pairs(raw, H, segs, body) {
    var by = [], out = [];
    H.forEach(function (h) { if (h.used || h.w > 2.5 || h.b - h.a < 0.18 * raw.w || h.b - h.a > 0.62 * raw.w) return; var g = by.filter(function (q) { return Math.abs(q.a - h.a) < 2.5 && Math.abs(q.b - h.b) < 2.5; })[0]; if (!g) by.push(g = { a: h.a, b: h.b, h: [] }); g.h.push(h); });
    by = by.filter(function (g) { g.h.sort(function (x, y) { return x.y - y.y; }); g.y0 = g.h[0].y; g.y1 = g.h[g.h.length - 1].y; return g.h.length > 3; });
    by.filter(function (g) { return by.some(function (q) { return q !== g && (q.a > g.b - 3 || q.b < g.a + 3) && Math.min(q.y1, g.y1) - Math.max(q.y0, g.y0) > 0.4 * (g.y1 - g.y0); }); }).forEach(function (g) {
      var mine = segs.filter(function (s) { return s.x0 > g.a - 3 && s.x1 < g.b + 3; }), heads = raw.fills.filter(function (f) { return f.c !== 'ffffff' && f.x0 > g.a - 4 && f.x1 < g.b + 4 && f.x1 - f.x0 > 0.5 * (g.b - g.a) && f.y1 - f.y0 < 4 * body && !(at(f.y0) && at(f.y1)); });
      function at(y) { return g.h.some(function (h) { return Math.abs(h.y - y) < 2.5; }); }          /* a coloured entry between two lines is no heading */
      var d = median(g.h.slice(1).map(function (h, i) { return h.y - g.h[i].y; })), bs = [], cur = null, runsOf = [];
      if (d < 0.9 * body || d > 8 * body) return;
      function within(t, b) { return mine.filter(function (s) { var y = s.y - 0.3 * s.sz; return y > t && y < b; }); }
      function band(t, b, rule) {
        var e = within(t, b), iv = []; if (!e.length || heads.some(function (f) { return f.y1 > t + 2 && f.y0 < b - 2; })) return null;
        e.slice().sort(function (x, y) { return x.x0 - y.x0; }).forEach(function (s) { var l = iv[iv.length - 1]; if (l && s.x0 < l[1] + 0.3 * s.sz) l[1] = Math.max(l[1], s.x1); else iv.push([s.x0, s.x1]); });
        return iv.length > 1 && iv.length < 6 ? { e: e, iv: iv, t: t, b: b, rule: rule } : null;
      }
      g.h.forEach(function (h, i) {
        var up = i ? g.h[i - 1].y : -1e9, t = h.y - up < 2.6 * d ? up : h.y - 1.5 * d, next = g.h[i + 1]; heads.forEach(function (f) { if (f.y1 < h.y && f.y1 > t) t = f.y1; });
        bs.push(band(t, h.y, h));
        var low = Math.min(next ? next.y : 1e9, h.y + 1.35 * d); heads.forEach(function (f) { if (f.y0 > h.y && f.y0 < low) low = f.y0; });
        if (!next || next.y - low > 0.5 * d) { bs.push(band(h.y, low, null)); bs.push(null); }
      });
      bs.concat([null]).forEach(function (q) {
        var keep = q && holesOf(q); if (cur && q) keep = cross(cur.keep, keep, 0.4 * body);
        if (cur && (!q || !keep.length || Math.abs(q.t - cur.r[cur.r.length - 1].b) > 1.6)) { if (cur.r.length > 2) runsOf.push(cur); cur = null; keep = q && holesOf(q); }
        if (!q) return; if (!cur) cur = { r: [], keep: keep }; cur.r.push(q); cur.keep = keep;
      });
      function holesOf(q) { var o = []; for (var i = 1; i < q.iv.length; i++) o.push([q.iv[i - 1][1], q.iv[i][0]]); return o; }
      runsOf.forEach(function (c) {
        var ys = [Math.min.apply(null, c.r[0].e.map(function (s) { return s.y0; })) - 1].concat(c.r.map(function (q) { return q.b; })), xs = [g.a].concat(c.keep.map(function (p) { return (p[0] + p[1]) / 2; }), [g.b]), C = xs.length - 1;
        if (!c.r[c.r.length - 1].rule) ys[ys.length - 1] = Math.max.apply(null, c.r[c.r.length - 1].e.map(function (s) { return s.y1; })) + 1;
        ys[0] = Math.max(ys[0], c.r[0].t);
        var T = { t: 'table', loose: 1, xs: xs, ys: ys, x0: xs[0], x1: xs[C], y0: ys[0], y1: ys[ys.length - 1], h: c.r.filter(function (q) { return q.rule; }).map(function (q) { return q.rule; }), v: [], cells: [] };
        c.r.forEach(function (q, r) { for (var k = 0; k < C; k++) { T.cells.push({ r: r, c: k, rs: 1, cs: 1, x0: xs[k], x1: xs[k + 1], y0: ys[r], y1: ys[r + 1], b: [r > 0 && !!c.r[r - 1].rule, false, !!q.rule, false], shade: shadeOf(raw.fills, xs[k], ys[r], xs[k + 1], ys[r + 1]), el: q.e.filter(function (s) { var m = (s.x0 + s.x1) / 2; return m > xs[k] - 3 && (m <= xs[k + 1] || k === C - 1) && !(k && m <= xs[k]); }) }); } });
        T.h.forEach(function (h) { h.used = 1; }); out.push(T);
      });
    });
    out.forEach(function (T) { T.cells.forEach(function (q) { q.el.forEach(function (s) { s.placed = 1; }); }); });
    return out;
  }
  /* bullets and tick boxes that are drawn, not written */
  function signs(raw, segs, H, V) {
    function next(x0, x1, y0, y1) {                /* the text to the right of it */
      var h = y1 - y0, best = null; segs.forEach(function (s) { if (s.sign || s.x0 < x1 - 0.5 || s.x0 - x1 > 3 * s.sz || h > 1.25 * s.sz || h < 0.16 * s.sz) return; var m = (y0 + y1) / 2; if (m > s.y + 0.12 * s.sz || m < s.y - 0.85 * s.sz) return; if (!best || s.x0 < best.x0) best = s; }); return best;
    }
    function put(ch, x0, x1, s) { var u = {}; for (var k in s.u[0]) u[k] = s.u[0][k]; u.s = ch; u.x0 = x0; u.x1 = x1; u.va = ''; u.at = 0; u.y = s.y; u.ul = 0; segs.push({ t: 'seg', u: [u], x0: x0, x1: x1, y: s.y, sz: s.sz, y0: s.y0, y1: s.y1, w: x1 - x0, word: s.word, sign: 1 }); }
    /* a bullet stands alone: parts of a drawing or of a code with little squares have others close by */
    var parts = raw.arts.concat(raw.fills.filter(function (f) { return f.c !== 'ffffff'; }));
    function alone(b, s) {
      if (parts.length > 4000 || s.x0 - b.x1 > 45 || /^[\u2600-\u27BF\uD83C-\uD83E]/.test(s.u[0].s)) return false;
      var w = Math.max(b.x1 - b.x0, 3); return !parts.some(function (q) { return q !== b && !(q.x0 < b.x0 - 1 && q.x1 > b.x1 + 1 && q.y0 < b.y0 - 1 && q.y1 > b.y1 + 1 && q.y1 - q.y0 > 2.2 * w) && q.x0 < b.x1 + w && q.x1 > b.x0 - w && q.y0 < b.y1 + 0.5 * w && q.y1 > b.y0 - 0.5 * w && !(q.x1 - q.x0 > 40 * w); });
    }
    function small(b, s) { if (!alone(b, s)) return false; var w = b.x1 - b.x0, h = b.y1 - b.y0; return w > 0.16 * s.sz && w < 0.62 * s.sz && Math.abs(w - h) < 0.3 * Math.max(w, h); }
    raw.arts = raw.arts.filter(function (a) { if (a.x1 - a.x0 > 16) return true; var s = next(a.x0, a.x1, a.y0, a.y1); if (!s || !small(a, s) || segs.some(function (q) { return q.x1 > a.x0 - 1 && q.x0 < a.x0 && Math.abs(q.y - s.y) < 2; })) return true; put(a.curve ? (a.fill ? '\u2022' : '\u25CB') : '\u25AA', a.x0, a.x1, s); return false; });
    raw.fills = raw.fills.filter(function (a) { if (a.x1 - a.x0 > 16 || a.c === 'ffffff') return true; var s = next(a.x0, a.x1, a.y0, a.y1); if (!s || !small(a, s) || segs.some(function (q) { return q.x1 > a.x0 - 1 && q.x0 < a.x0 && Math.abs(q.y - s.y) < 2; })) return true; put('\u25AA', a.x0, a.x1, s); return false; });
    /* an empty box as high as a letter, with words behind it */
    for (var i = 0; i < V.length; i++) for (var j = 0; j < V.length; j++) {
      var a = V[i], b = V[j], w = b.x - a.x, h = a.b - a.a; if (w < 5 || w > 17 || Math.abs(w - h) > 3 || Math.abs(a.a - b.a) > 1 || Math.abs(a.b - b.b) > 1 || a.gone || b.gone) continue;
      var top = null, low = null; H.forEach(function (q) { if (q.b - q.a < w + 3 && q.a > a.x - 2 && q.b < b.x + 2) { if (Math.abs(q.y - a.a) < 1.5) top = q; if (Math.abs(q.y - a.b) < 1.5) low = q; } }); if (!top || !low || top === low) continue;
      if (segs.some(function (s) { return s.x1 > a.x + 1 && s.x0 < b.x - 1 && s.y > a.a && s.y - 0.5 * s.sz < a.b; })) continue;
      var s = next(a.x, b.x, a.a, a.b); if (!s) continue; put('\u2610', a.x, b.x, s); a.gone = b.gone = top.gone = low.gone = 1;
    }
    [H, V].forEach(function (l) { for (var i = l.length - 1; i >= 0; i--) if (l[i].gone) l.splice(i, 1); });
  }
  /* strips of one picture (old scanners and some printers cut a picture into bands) */
  function glue(p) {
    for (var again = true, n = 0; again && n < 60; n++) {
      again = false;
      for (var i = 0; i < p.length && !again; i++) for (var j = 0; j < p.length; j++) {
        var a = p[i], b = p[j]; if (i === j || a.back !== b.back) continue;
        if (Math.abs(a.x0 - b.x0) < 1.5 && Math.abs(a.x1 - b.x1) < 1.5 && Math.abs(a.y1 - b.y0) < 1.2 && (a.crop || a.y1 - a.y0 < 60 || b.y1 - b.y0 < 60)) { p[i] = { t: 'pic', x0: a.x0, x1: a.x1, y0: a.y0, y1: b.y1, crop: 1, back: a.back }; p.splice(j, 1); again = true; break; }
      }
    }
    /* one picture on top of another: taken as they look */
    p.forEach(function (a, i) { p.forEach(function (b, j) { if (i !== j && !a.back && !b.back && !a.dead && !b.dead && a.x0 <= b.x0 + 1 && a.x1 >= b.x1 - 1 && a.y0 <= b.y0 + 1 && a.y1 >= b.y1 - 1) { a.crop = 1; b.dead = 1; } }); });
    return p.filter(function (a) { return !a.dead; });
  }
  function turned(raw, env, ctx) {
    var by = new Map(), out = [];
    raw.turned.forEach(function (o) { var k = Math.round(o.ang * 40); if (!by.has(k)) by.set(k, []); by.get(k).push(o); });
    by.forEach(function (list) {
      /* laid flat they are read like all other lines */
      var ang = list[0].ang, c = Math.cos(ang), s = Math.sin(ang), dx = 1e9, dy = 1e9; list.forEach(function (o) { dx = Math.min(dx, o.rx); dy = Math.min(dy, o.ry); }); dx -= 100; dy -= 200;
      var R = { w: 1e5, h: 1e5, images: [], bad: 0, spaces: 0, glyphs: list.map(function (o) { var q = {}; for (var k in o) q[k] = o[k]; q.x0 = o.rx - dx; q.x1 = q.x0 + o.len; q.y = o.ry - dy; return q; }) };
      R.spaces = list.filter(function (o) { return o.s === ' '; }).length;
      var g = units(R, ctx); raw.bad += R.bad; if (g.some(function (o) { return L.isIndic(o.s); })) env.indic = true;
      bands(twice(chunks(g))).forEach(function (b) { segments(b, [], R.spaces > 0.06 * g.length).forEach(function (q) {
        var t = q.u.map(function (o) { return o.s; }).join('').trim(); if (!t) return;
        var rtl = q.u.some(function (o) { return L.arab(o.s); }), u0 = q.u[0], z = q.sz, m = (q.x0 + q.x1) / 2 + dx, y = q.y - 0.3 * z + dy, a = ang / (Math.PI / 2), off = Math.abs(a - Math.round(a)) > 0.06;
        out.push({ y: raw.h + 20, x0: 0, x1: 1, sz: z, rtl: rtl, w: 1, turned: 1, n: t.length, px: m * c - y * s, py: m * s + y * c, up: off ? '' : a < -0.5 && a > -1.5 ? 'btLr' : a > 0.5 && a < 1.5 ? 'tbRl' : '',
          slant: off && z > 1.6 * env.body && t.length < 70 ? { s: t, sz: z, ang: ang, len: q.x1 - q.x0, c: u0.c, b: !!(env.fonts[u0.f] || {}).bold } : null, parts: [{ x0: 0, x1: 1, runs: runs(q.u, { rtl: rtl }, env) }] });
      }); });
    });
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

  window.LAYOUT = { page: page, median: median, sum: sum, style: style, cluster: cluster };
})();
