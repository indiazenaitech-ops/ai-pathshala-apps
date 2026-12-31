/* PDF to Excel, step 3: lines of words -> tables.
   TABLES.find(pages) -> [T]         pages: what LINES.page gave, one after the other
     T: { parts: [part], xs, rows, head, rtl, ruled }     a table; one that runs over several pages has several parts
     part: { page, dx, x0, x1, y0, y1, lines, cuts, bands }   its place on one page
     row: { c: [text], sp: { column: how many columns }, page, y0, y1, b }
   TABLES.build(T)                   makes the rows (again), after a change of T.xs (column lines) or T.single (every line is a row)
   TABLES.edit(T)                    gets a table ready for that
   TABLES.whole(page)                the whole page as one table

   With drawn lines the lines say where a cell ends. Without them the holes between the words do: a hole that goes through (nearly) all
   lines is a column line. Which lines of text belong to one row is seen from the columns with amounts and dates: only a new row has one. */
(function () {
  'use strict';
  var L = window.LINES, K = function (s) { return window.VALUES.kind(s); };
  function by(k) { return function (a, b) { return a[k] - b[k]; }; }
  function last(a) { return a[a.length - 1]; }

  /* ---------------------------------------------------------------- lines of a page */
  function linesOf(ph) {
    var out = [];
    ph.slice().sort(function (a, b) { return a.y - b.y || a.x0 - b.x0; }).forEach(function (p) {
      for (var i = out.length - 1; i >= 0 && i > out.length - 6; i--) { var l = out[i]; if (Math.abs(l.y - p.y) <= 0.22 * Math.min(l.sz, p.sz) + 0.4 && !l.ph.some(function (q) { return Math.min(q.x1, p.x1) - Math.max(q.x0, p.x0) > 1.5; })) { l.ph.push(p); l.sz = Math.max(l.sz, p.sz); l.y0 = Math.min(l.y0, p.y0); l.y1 = Math.max(l.y1, p.y1); l.x0 = Math.min(l.x0, p.x0); l.x1 = Math.max(l.x1, p.x1); return; } }
      out.push({ y: p.y, sz: p.sz, y0: p.y0, y1: p.y1, x0: p.x0, x1: p.x1, ph: [p] });
    });
    out.forEach(function (l) { l.ph.sort(by('x0')); }); return out.sort(by('y'));
  }
  function plain(l) { return l.ph.map(function (p) { return L.join(p.w); }).join(' ').replace(/\s+/g, ' ').trim(); }
  function key(s) { return s.toLowerCase().replace(/[\s.:,\-_/|()]+/g, ''); }

  /* what stands at the top or the bottom of page after page is no part of a table: "Page 3 of 9", the name of the bank */
  function edges(P) {
    var seen = new Map(), n = P.length;
    P.forEach(function (p, i) {
      var l = p.lines, near = l.filter(function (q, k) { return q.y < 0.16 * p.h || q.y > 0.84 * p.h || k < 2 || k > l.length - 3; });
      near.forEach(function (q) { var k = key(plain(q)).replace(/\d+/g, '#'); if (!k) return; if (!seen.has(k)) seen.set(k, []); seen.get(k).push([i, q]); });
    });
    seen.forEach(function (list, k) {
      if (k === '#') list = list.filter(function (x) { return plain(x[1]).length < 6; }); var pages = new Set(list.map(function (x) { return x[0]; })); if (pages.size < Math.max(2, Math.min(4, 0.4 * n))) return;
      list.forEach(function (x) {
        var q = x[1], same = list.filter(function (o) { return o[0] !== x[0] && Math.abs(o[1].y - q.y) < 4 && (k !== '#' || Math.abs(o[1].x0 + o[1].x1 - q.x0 - q.x1) < 90); }).length; if (same < Math.max(1, 0.5 * (pages.size - 1)) && (pages.size < 0.7 * n || !paged(plain(q)) && !alone(P[x[0]], q))) return;
        /* the heads of a table repeat too: they have several words side by side and no page number */
        if (q.ph.length > 2 && !paged(plain(q))) return; if (q.ph.length > 1 && !paged(plain(q)) && q.ph.some(function (p) { return K(L.join(p.w)) === 'a'; })) return; if (q.ph.length === 2 && !paged(plain(q)) && q.y < 0.5 * P[x[0]].h) return;
        if (/#/.test(k) && !paged(plain(q)) && !alone(P[x[0]], q)) return; q.edge = 2;
      });
    });
    /* from the outside in: what stands inside a table stays */
    P.forEach(function (p) { [0, 1].forEach(function (up) { var l = up ? p.lines.slice().reverse() : p.lines, skip = 0; for (var i = 0; i < l.length; i++) { if (l[i].edge) l[i].edge = 1; else if (l[i].ph.length > 2 || ++skip > 2) break; }
      /* the first line of a head in two lines ("Closing" above "balance") */
      if (!up) for (i = p.lines.length - 2; i >= 0; i--) if (p.lines[i].edge === 1 && !p.lines[i + 1].edge && p.lines[i + 1].ph.length > 1 && p.lines[i + 1].y - p.lines[i].y < 1.7 * p.lines[i].sz && !paged(plain(p.lines[i]))) p.lines[i].edge = 0; }); p.lines.forEach(function (q) { if (q.edge === 2) q.edge = 0; }); });
    P.forEach(function (p) { p.lines.forEach(function (q) { if ((q.y > 0.88 * p.h || q.y < 0.1 * p.h) && q.ph.length < 3 && /^[-\u2013\s]*(page|p\.|pg\.?|seite|p\u00e1gina|\u092A\u0943\u0937\u094D\u0920|\u092A\u0947\u091C)?[\s:]*\d{1,4}(\s*(of|\/|von|de)\s*\d{1,4})?[-\u2013\s]*$/i.test(window.VALUES.ascii(plain(q))) && alone(p, q)) q.edge = 1; }); });
    P.forEach(function (p) { [p.lines[0], last(p.lines)].forEach(function (q) { if (q && !q.edge && q.ph.length < 4 && n > 1 && /page\s*(no\.?)?\s*[:\-]?\s*\d{1,4}\s*(of|\/)\s*\d{1,4}\W*$/i.test(window.VALUES.ascii(plain(q))) && !q.ph.some(function (r) { return /[ad]/.test(K(L.join(r.w))); })) q.edge = 1; }); });
  }
  /* a number alone at the edge is a page number only when no line of text stands close to it */
  function alone(p, q) { return !p.lines.some(function (l) { return l !== q && Math.abs(l.y - q.y) < 1.75 * Math.max(l.sz, q.sz) && Math.abs(l.y - q.y) > 0.5; }); }
  function paged(s) { return /page\W*\d|(^|[^\d\/.,\-])\d{1,4}\s*(of|\/)\s*\d{1,4}($|[^\d\/.,\-])/i.test(window.VALUES.ascii(s)); }

  /* ---------------------------------------------------------------- where are the columns? */
  /* lines -> { xs: [places of the column lines], voters } ; only lines with several phrases have a vote */
  function columns(lines, wide) {
    var multi = lines.filter(function (l) { return l.ph.length > 1; }); if (multi.length < 2) return null;
    var sizes = multi.map(function (l) { return l.ph.length; }).sort(function (a, b) { return a - b; }), top = sizes[Math.floor(0.8 * (sizes.length - 1))];
    var voters = multi.filter(function (l) { return l.ph.length >= Math.max(2, 0.5 * top); }); if (voters.length < 2) voters = multi;
    var X = Math.floor(Math.min.apply(null, multi.map(function (l) { return l.x0; }))) - 1, E = Math.ceil(Math.max.apply(null, multi.map(function (l) { return l.x1; }))) + 1, n = E - X + 2, cnt = new Int32Array(n), all = new Int32Array(n), i, x;
    function mark(a, l, step) { l.ph.forEach(function (p) { p.w.forEach(function (w) { var s = Math.max(0, Math.floor(w.x0 + 0.4) - X), e = Math.min(n - 1, Math.max(s + 1, Math.ceil(w.x1 - 0.4) - X)); a[s] += step; a[e] -= step; }); }); }
    voters.forEach(function (l) { mark(cnt, l, 1); }); lines.forEach(function (l) { mark(all, l, 1); });
    for (i = 1; i < n; i++) { cnt[i] += cnt[i - 1]; all[i] += all[i - 1]; }
    var found = [];
    function runs(tol) { var o = [], a = -1; for (x = 1; x < n - 1; x++) { if (cnt[x] <= tol) { if (a < 0) a = x; } else if (a >= 0) { o.push([a + X, x + X]); a = -1; } } return o.filter(function (r) { return r[0] > X + 1; }); }
    /* how many lines really jump here (more than a space), of those with words on both sides */
    function proof(r) {
      var strong = 0, both = 0; voters.forEach(function (l) {
        var left = false, right = false, weak = false; l.ph.forEach(function (p) { if (p.x1 <= r[0] + 1) left = true; else if (p.x0 >= r[1] - 1) right = true; else { left = left || p.x0 < r[0]; right = right || p.x1 > r[1]; if (p.x0 < r[0] + 1 && p.x1 > r[1] - 1) weak = true; } });
        if (left && right) { both++; if (!weak) strong++; }
      }); return { strong: strong, both: both };
    }
    /* a narrow hole, hardly wider than a space, that stands at the same place in every line: 01/04/2026 Cash paid */
    function straight(r) {
      if (r[1] - r[0] < 2) return false; var n = 0, both = 0, L0 = [], R0 = [], num = [0, 0, 0], seen = new Set(), one = 0, long = 0;
      voters.forEach(function (l) {
        var a = null, b = null, p = null; l.ph.forEach(function (q) { q.w.forEach(function (w, i) { if (w.x1 <= r[0] + 1) { a = w; } else if (!b && w.x0 >= r[1] - 1) { b = w; if (i && q.w[i - 1] === a) p = [q, i]; } }); });
        if (!a || !b) return; both++; L0.push(a.x1); R0.push(b.x0); if (b.x0 - a.x1 < 0.34 * l.sz) n++;
        var s = 0, e = p ? p[0].w.length : 0, x = p ? L.join(p[0].w.slice(s, p[1])) : '', y = p ? L.join(p[0].w.slice(p[1], e)) : ''; if (p) { one++; if (/[ad]/.test(K(x + ' ' + y))) n += 3; if (/[adn]/.test(K(x)) || /^\W?\d+\W?$/.test(x)) num[0]++; if (/[ad]/.test(K(y))) num[1]++; if (/[adn]/.test(K(b.s))) num[2]++; seen.add(y); long += y.length; }
      });
      function even(a) { var m = L.median(a); return a.filter(function (v) { return Math.abs(v - m) < 1.2; }).length >= 0.88 * a.length; }
      return both > 3 && one > 2 && n <= 0.12 * both && (even(R0) && num[0] > 0.8 * one && seen.size > Math.min(4, Math.max(2, 0.2 * one)) && long > 4 * one || even(L0) && (num[1] > 0.8 * one || num[2] > 0.8 * one && both > 4));
    }
    runs(0).forEach(function (r) { var p = proof(r); if (p.both >= 2 && p.strong >= Math.max(2, 0.34 * p.both) || straight(r)) { if (p.strong < 0.34 * p.both) r.thin = 1; found.push(r); } else if (p.both === 1 && p.strong === 1 && voters.length > 2 && r[1] - r[0] > 1.5 && voters[0].ph.length > 2 && voters[0].ph.some(function (q, i) { return i && q.x0 >= r[1] - 1 && voters[0].ph[i - 1].x1 <= r[0] + 1; }) && !voters[0].ph.some(function (q) { return /[ad]/.test(K(L.join(q.w))); })) { r.thin = 1; found.push(r); } });      /* a column with a head and nothing below it */
    if (voters.length > 3) {
      var tol = Math.max(1, Math.floor(0.08 * voters.length)); if (voters.length > 7) tol = Math.max(tol, 2);
      runs(tol).forEach(function (r) {
        if (found.some(function (f) { return f[0] < r[1] && f[1] > r[0]; }) || r[1] - r[0] < 2) return;
        var ok = voters.every(function (l) { return l.ph.every(function (p) { return p.x1 <= r[0] + 1 || p.x0 >= r[1] - 1 || p.x0 < r[0] - 1 || p.x1 > r[1] + 1; }); }); if (!ok) return;
        var p = proof(r); if (p.both >= 0.6 * voters.length && p.strong >= 0.6 * voters.length) found.push(r);
      });
    }
    found.sort(function (a, b) { return a[0] - b[0]; });
    /* a hole between two words of a long text is no column: what stands beside it belongs to words that go right across it */
    while (found.length) {
      var worst = 0, wi = -1; found.forEach(function (r, k) {
        if (r.thin) return;
        var a = k ? found[k - 1][1] : -1e9, b = k + 1 < found.length ? found[k + 1][0] : 1e9, A = 0, B = 0, over = 0;
        voters.forEach(function (l) { l.ph.forEach(function (p) { if (p.x0 < r[0] + 1 && p.x1 > r[1] - 1) over++; else if (p.x0 >= a - 1.5 && p.x1 <= r[0] + 1.5) A++; else if (p.x0 >= r[1] - 1.5 && p.x1 <= b + 1.5) B++; }); });
        var m = over / (Math.min(A, B) + 0.5); if (over && m >= 0.6 && m > worst) { worst = m; wi = k; }
      });
      if (wi < 0) break; found.splice(wi, 1);
    }
    /* "Rate" at the left edge and its numbers at the right edge are one column, though they never stand under each other */
    if (found.length) {
      var sets = found.map(function () { return new Set(); }); sets.push(new Set());
      voters.forEach(function (l, i) { l.ph.forEach(function (p) { for (var k = 0; k <= found.length; k++) if (Math.min(p.x1, k < found.length ? found[k][0] : 1e9) - Math.max(p.x0, k ? found[k - 1][1] : -1e9) > Math.min(3, 0.4 * (p.x1 - p.x0))) sets[k].add(i); }); });
      for (i = 0; i < found.length;) {
        var A0 = sets[i], B0 = sets[i + 1], few = Math.min(A0.size, B0.size), both0 = false; A0.forEach(function (v) { if (B0.has(v)) both0 = true; });
        if (!both0 && few <= Math.max(2, 0.12 * voters.length)) { B0.forEach(function (v) { A0.add(v); }); sets.splice(i + 1, 1); found.splice(i, 1); } else i++;
      }
    }
    if (!found.length) return null;
    var xs = found.map(function (r) {
      var low = 1e9, best = null, a = -1; for (x = r[0] - X; x < r[1] - X; x++) low = Math.min(low, all[x]);
      for (x = r[0] - X; x <= r[1] - X; x++) { if (x < r[1] - X && all[x] === low) { if (a < 0) a = x; } else if (a >= 0) { if (!best || x - a > best[1] - best[0]) best = [a, x]; a = -1; } }
      return (best[0] + best[1]) / 2 + X;
    });
    return { xs: xs, runs: found, voters: voters, x0: X, x1: E };
  }

  /* the words of a phrase -> the columns they stand in: [[column, words, spans?]] */
  function place(p, xs, line) {
    var n = xs.length - 1; if (p.c0 !== undefined && p.c0 >= 0) return [[p.c0, p.w, p.c1 > p.c0 ? p.c1 - p.c0 + 1 : 0]];
    function col(x) { for (var c = 0; c < n - 1; c++) if (x < xs[c + 1]) return c; return n - 1; }
    var g = []; p.w.forEach(function (w) { var c = col((w.x0 + w.x1) / 2), q = last(g); if (q && q[0] === c) q[1].push(w); else g.push([c, [w], 0]); });
    if (g.length < 2) { var one = g[0]; return p.x0 < xs[one[0]] - 1.5 || p.x1 > xs[one[0] + 1] + 1.5 ? [span(one[0])] : g; }
    var cut = g.every(function (q, i) { if (!i) return true; var e = xs[Math.max(q[0], g[i - 1][0])], a = last(g[i - 1][1]), b = q[1][0]; return a.x1 <= e + 1.3 && b.x0 >= xs[g[i - 1][0] + 1] - 1.3; });
    /* where the columns are known: a part must begin or end where the column's own words do, else it is a text that runs over */
    if (cut && xs.al && !g.every(function (q) { return /[adn]/.test(K(L.join(q[1]))); })) cut = g.every(function (q, i) { if (!i) return true; var o = xs.al[q[0]], e = xs.al[g[i - 1][0]], a = last(g[i - 1][1]).x1, b = q[1][0].x0; if (b - a > 0.45 * p.sz) return true; if (b - a < 0.3 * p.sz && !/[adn]/.test(K(L.join(q[1]))) && !/[adn]/.test(K(L.join(g[i - 1][1])))) return false; return near(o.l, b) || i === g.length - 1 && near(o.r, p.x1) || near(e.r, a); });
    if (cut && (line.ph.length > 1 || p.own || g.every(function (q) { return /[adn]/.test(K(L.join(q[1]))); }))) return g;
    return [span(null)];
    function near(v, x) { return v !== null && Math.abs(v - x) < 1.5; }
    function span() {
      var a = col(p.x0 + 0.5), b = col(p.x1 - 0.5), best = a, most = -1, full = 0;
      for (var c = a; c <= b; c++) { var o = Math.min(p.x1, xs[c + 1]) - Math.max(p.x0, xs[c]); if (o > most) { most = o; best = c; } if (o > 0.8 * (xs[c + 1] - xs[c])) full++; }
      if (full > 1 || b - a > 1 || xs.al && near(xs.al[a].l, p.x0)) best = a;
      var s = a; while (s < b && Math.min(p.x1, xs[s + 1]) - Math.max(p.x0, xs[s]) < 0.12 * (xs[s + 1] - xs[s]) && best !== s) s++;
      var e = b; while (e > s && Math.min(p.x1, xs[e + 1]) - Math.max(p.x0, xs[e]) < 0.12 * (xs[e + 1] - xs[e])) e--;
      return [best === a ? s : best, p.w, e > s ? e - s + 1 : 0];
    }
  }
  function lay(line, xs) { var c = {}; line.ph.forEach(function (p) { place(p, xs, line).forEach(function (q) { var o = c[q[0]] = c[q[0]] || { w: [], span: 0, x0: 1e9, x1: -1e9, b: 0 }; o.w = o.w.concat(q[1]); q[1].forEach(function (w) { o.x0 = Math.min(o.x0, w.x0); o.x1 = Math.max(o.x1, w.x1); }); o.span = Math.max(o.span, q[2]); o.b = Math.max(o.b, p.b); }); }); return c; }

  /* the edge at which most words of a column begin, and the one at which they end */
  function edges2(lines, xs) {
    var al = xs.slice(1).map(function () { return { l: [], r: [] }; });
    lines.forEach(function (l) { l.ph.forEach(function (p) { for (var c = 0; c < al.length; c++) if (p.x0 >= xs[c] - 1 && p.x1 <= xs[c + 1] + 1) { al[c].l.push(p.x0); al[c].r.push(p.x1); } }); });
    function mode(a) { var s = a.slice().sort(function (x, y) { return x - y; }), best = 0, at = null; for (var i = 0, j = 0; j < s.length; j++) { while (s[j] - s[i] > 1.6) i++; if (j - i + 1 > best) { best = j - i + 1; at = (s[i] + s[j]) / 2; } } return best > 1 && best >= 0.35 * s.length ? at : null; }
    xs.al = al.map(function (q) { return { l: mode(q.l), r: mode(q.r) }; });
  }

  /* ---------------------------------------------------------------- text in rows without lines around it: which lines are a table? */
  function edgesX(C, lines) { return [Math.min.apply(null, lines.map(function (l) { return l.x0; })) - 2].concat(C.xs, [Math.max.apply(null, lines.map(function (l) { return l.x1; })) + 2]); }
  function score(lines) {
    var C = columns(lines); if (!C) return null; var xs = edgesX(C, lines), s = 0, multi = 0, cross = 0, sides = xs.slice(1).map(function () { return { n: 0, len: 0, num: 0, w: 0, mark: 0 }; });
    lines.forEach(function (l) {
      var c = lay(l, xs), k = Object.keys(c), sp = k.some(function (q) { return c[q].span; }); if (l.ph.length > 1) multi++;
      k.forEach(function (q) { var t = L.join(c[q].w), o = sides[q]; if (!o) return; o.n++; o.len += t.length; o.w += c[q].x1 - c[q].x0; if (/[adn]/.test(K(t))) o.num++; if (/^(\(?[0-9ivxa-zA-Z]{1,4}[.)]|[\u2022\u25CF\u25AA\u25E6\u25CB*\u2013\-])$/.test(t)) o.mark++; });
      if (l.ph.length > 1) { s += k.length - 1; if (sp) { s -= 1.5; cross++; } } else if (sp) s -= 1.2;
    });
    if (multi < (C.xs.length > 1 ? 2 : 3)) return null;
    /* two columns of running text, or a list with numbers in front, are no table */
    if (C.xs.length < 3) {
      var used = sides.filter(function (o) { return o.n > 0; }), prose = used.length > 1 && used.every(function (o, i) { return o.len / o.n > 21 && o.w / o.n > 0.52 * widthOf(sides.indexOf(o)) && o.num < 0.2 * o.n; }); if (prose) return null;
      if (C.xs.length === 1 && sides[0].mark > 0.8 * sides[0].n) return null;
    }
    function widthOf(i) { return xs[i + 1] - xs[i]; }
    return { s: s - 2, C: C, xs: xs, cross: cross, multi: multi };
  }
  function loose(p, lines) {
    var n = lines.length, out = [], i, j; if (n < 2) return out;
    var pitch = L.median(lines.slice(1).map(function (l, k) { return l.y - lines[k].y; }).filter(function (d) { return d > 0.8 * p.body; })) || 1.4 * p.body;
    function torn(i) {                              /* a big hole above line i, and no drawn lines that hold both together */
      var a = lines[i - 1], b = lines[i], d = b.y - a.y; if (b.torn) return true; if (d <= Math.max(3 * Math.max(a.sz, b.sz), 1.9 * pitch)) return false;
      function drawn(y0, y1) { return p.H.some(function (h) { return h.y > y0 && h.y < y1 && h.b - h.a > 0.6 * (Math.max(a.x1, b.x1) - Math.min(a.x0, b.x0)); }); }
      if (d > 14 * p.body || !drawn(a.y - 1, b.y0 + 1)) return true;
      /* the line between them may be the last one of the table: lines above, none below, and other columns */
      return a.ph.some(function (q) { return /[ad]/.test(K(L.join(q.w))); }) && drawn(-1e9, a.y0 + 1) && !drawn(b.y - 1, b.y + 1.5 * d) && !alike(a, b);
    }
    var alike = under;
    var start = 0;
    for (i = 1; i <= n; i++) if (i === n || torn(i)) { var hd = headAt(start, i - 1); if (hd) { lines[hd].torn = 1; block(start, hd - 1); } block(hd || start, i - 1); start = i; }
    /* the address and the number of the account above the heads of the long table: where do the heads begin? */
    function words(l) { return l.ph.length > 2 && !l.ph.some(function (q) { var t = L.join(q.w); return /[adn]/.test(K(t)) || /^\d/.test(t); }); }
    function sums(l) { return l.ph.filter(function (q) { return /[ad]/.test(K(L.join(q.w))); }); }
    function headAt(a, b) {
      var seen = 0;
      for (var i = a; i < Math.min(a + 15, b - 1); i++) {
        if (!words(lines[i])) continue; var sc = score(lines.slice(i, Math.min(b + 1, i + 40))); if (!sc || sc.xs.length < 4) continue; var m = sc.xs.length - 1;
        function full(l) { var c = lay(l, sc.xs), k = Object.keys(c); return k.length >= 0.75 * m && !k.some(function (q) { return c[q].span; }); }
        if (!full(lines[i]) || lines.slice(i + 1, i + 9).filter(function (l) { return l.ph.some(function (q) { return /[adn]/.test(K(L.join(q.w))); }); }).length < 2) continue;
        var t = i; while (t > a && lines[t].y - lines[t - 1].y <= 1.7 * Math.max(lines[t].sz, lines[t - 1].sz)) t--; if (t < a + 2) { seen = 1; continue; }
        /* "Town | Pune | Statement | Page 1" looks like heads too: then the hole below it must be much bigger than the others, and no amount above */
        if (seen) { var g = lines[t].y - lines[t - 1].y, q0 = lines.slice(a + 1, t).map(function (l, k) { return l.y - lines[a + k].y; }).concat(lines.slice(i + 2, i + 9).map(function (l, k) { return l.y - lines[i + 1 + k].y; })); if (g < 1.3 * Math.max.apply(null, q0) || lines.slice(a, t).some(function (l) { return sums(l).length; })) return 0; }
        /* amounts and dates above that stand exactly over those below: the same table */
        var low = []; lines.slice(i + 1, i + 9).forEach(function (l) { low = low.concat(sums(l)); });
        return lines.slice(a, t).some(function (l) { var u = sums(l); return u.length && (full(l) || u.filter(function (q) { return low.some(function (w) { return Math.abs(w.x1 - q.x1) < 1.5 || Math.abs(w.x0 - q.x0) < 1.5; }); }).length > 1); }) ? 0 : t;
      }
      return 0;
    }
    function block(a, b) {
      while (a <= b && lines[a].ph.length < 2) a++; while (b >= a && lines[b].ph.length < 2) b--; if (b - a < 1) return;
      /* places where a table may begin or end */
      var cut = [a]; for (var k = a + 1; k <= b; k++) if (lines[k].ph.length < 2 || lines[k - 1].ph.length < 2 || !alike(lines[k - 1], lines[k])) cut.push(k); cut.push(b + 1);
      if (cut.length > 60) cut = cut.filter(function (c, q) { return !q || q === cut.length - 1 || q % Math.ceil(cut.length / 60) === 0; });
      var all = score(lines.slice(a, b + 1)); if (all && !all.cross && all.multi > 2 && all.C.voters.length > 0.8 * all.multi && all.C.xs.length >= 0.7 * (L.median(all.C.voters.map(function (l) { return l.ph.length; })) - 1)) { take(a, b); return; }
      var best = [{ s: 0, cuts: [] }];
      for (var e = 1; e < cut.length; e++) {
        best[e] = { s: best[e - 1].s, cuts: best[e - 1].cuts };
        for (var f = 0; f < e; f++) { if (lines[cut[f]].ph.length < 2 || lines[cut[e] - 1].ph.length < 2 || cut[e] - cut[f] < 2) continue; var r = score(lines.slice(cut[f], cut[e])); if (r && r.s > 0 && best[f].s + r.s > best[e].s + 1e-6) best[e] = { s: best[f].s + r.s, cuts: best[f].cuts.concat([[cut[f], cut[e] - 1]]) }; }
      }
      last(best).cuts.forEach(function (c) { take(c[0], c[1]); });
    }
    function take(a, b) { out.push([a, b]); }
    /* a head above in one phrase ("Marks" over three columns), words that go on below the last row */
    out = out.reduce(function (o, r) {
      var a = r[0], h = lines[a].ph.length > 1 && !/[ad]/.test(lines[a].ph.map(function (q) { return K(L.join(q.w)); }).join('')) ? key(plain(lines[a])) : '';
      if (h) for (var i = a + 3; i < r[1]; i++) if (key(plain(lines[i])) === h) { var e = i - 1; while (e > a + 1 && lines[e].ph.length < 2) e--; o.push([a, e]); a = i; }
      o.push([a, r[1]]); return o;
    }, []);
    /* an amount that stands above the heads ("balance of last month") is not part of the table */
    out.forEach(function (r) {
      var sc = score(lines.slice(r[0], r[1] + 1)); if (!sc || sc.xs.length < 4) return; var n = sc.xs.length - 1;
      for (var i = 1; i < 3 && r[0] + i < r[1] - 1; i++) { var q = lines[r[0] + i], c = lay(q, sc.xs), full = Object.keys(c).length; if (full >= 0.75 * n && !Object.keys(c).some(function (k) { return /[adn]/.test(K(L.join(c[k].w))); })) { var up = lines.slice(r[0], r[0] + i); if (up.some(function (l) { return l.ph.some(function (p) { return /[ad]/.test(K(L.join(p.w))); }); }) && up.every(function (l) { return Object.keys(lay(l, sc.xs)).length <= 0.6 * n; })) r[0] += i; break; } }
    });
    return out.map(function (r, k) {
      var a = r[0], b = r[1], low = k ? out[k - 1][1] : -1, high = k + 1 < out.length ? out[k + 1][0] : n, L1 = lines.slice(a, b + 1), sc = score(L1); if (!sc) return null; var xs = sc.xs;
      if (a - 1 > low && !torn(a)) { var u = lines[a - 1]; if (u.ph.length === 1 && lines[a].y - u.y < 2.2 * u.sz && u.x0 > xs[1] - 3 && u.x1 < last(xs) + 3) { a--; u.over = lines[a + 1].y - u.y < 0.8 * u.sz || above(u.ph[0], lines[a + 1]) ? 0 : 1; } }
      for (; b + 1 < high && !torn(b + 1); b++) {
        var v = lines[b + 1], c = v.ph.length === 1 ? place(v.ph[0], xs, v) : []; if (c.length !== 1 || c[0][2] || v.edge) break;
        var d = v.y - lines[b].y, pr = null; for (var q0 = b; q0 >= a && !pr && v.y - lines[q0].y < 2.3 * v.sz; q0--) pr = lay(lines[q0], xs)[c[0][0]]; if (d > 1.6 * v.sz || v.x0 < xs[0] - 1 || !pr) break;
        var together = glue(L.join(pr.w), plain(v)); if (/[ad]/.test(K(together)) && !/[ad]/.test(K(L.join(pr.w)))) continue;                     /* 17 Jan / 2026 */
        if (c[0][0] === 0 && xs.length > 2) { var w0 = Math.max.apply(null, L1.map(function (l) { var q = lay(l, xs)[0]; return q ? q.x1 - q.x0 : 0; })), f0 = v.ph[0].w[0]; var often = 0; L1.forEach(function (l, i) { if (i && Math.abs(l.y - L1[i - 1].y - d) < 1 && Math.abs(l.x0 - v.x0) < 3 && Math.abs(L1[i - 1].x0 - v.x0) < 3 && !/[ad]/.test(K(L.join(l.ph[0].w)))) often++; }); if (pr.x1 - pr.x0 + 0.28 * v.sz + f0.x1 - f0.x0 < w0 && often < 2) break; }
        if (/[ad]/.test(K(plain(v)))) break;
      }
      /* one or two lines at the top of a page, close above: the rest of an entry of the page before */
      var pre = []; if (!k) for (var z0 = a - 1; z0 >= 0 && z0 > a - 7 && lines[z0].ph.length === 1 && !lines[z0 + 1].torn && lines[z0 + 1].y - lines[z0].y < 2.6 * lines[z0].sz; z0--) { var pc = place(lines[z0].ph[0], xs, lines[z0]); if (pc.length !== 1 || pc[0][2] > 1) break; pre.unshift(lines[z0]); }
      if (pre.length && lines[0] !== pre[0]) pre = [];
      var set = lines.slice(a, b + 1); return { pre: pre, page: p.i, x0: Math.min.apply(null, set.map(function (l) { return l.x0; })), x1: Math.max.apply(null, set.map(function (l) { return l.x1; })), y0: set[0].y0, y1: last(set).y1, lines: set, xs: xs, k: xs.length - 1 };
    }).filter(Boolean);
  }
  /* two tables that stand side by side: the heads repeat, or their lines do not belong together */
  function apart(R) {
    var C = columns(R.lines); if (!C || C.xs.length < 3) return [R]; var best = null;
    var h = R.lines[0].ph.map(function (p) { return key(L.join(p.w)); }), m = h.length / 2;
    if (h.length > 3 && m % 1 === 0 && h.slice(0, m).every(function (s, i) { return s && s === h[m + i]; })) best = (R.lines[0].ph[m - 1].x1 + R.lines[0].ph[m].x0) / 2;
    else {
      var w = C.runs.map(function (r) { return r[1] - r[0]; });
      C.runs.forEach(function (r, i) {
        if (i < 1 || i > C.runs.length - 2 || w[i] < 9) return; var x = C.xs[i], l = [], q = [], b = 0, pl = [], pq = [], bl = [], bq = [];
        R.lines.forEach(function (n) { var a = n.ph.some(function (p) { return p.x1 < x; }), c = n.ph.some(function (p) { return p.x0 > x; }); var na = n.ph.filter(function (p) { return p.x1 < x; }).length, nc = n.ph.length - na; if (a && c) { b++; l.push(n.y); bl.push(na); bq.push(nc); } else if (a) { l.push(n.y); pl.push(na); } else { q.push(n.y); pq.push(nc); } });
        var low = Math.min(l.length - b, q.length), top = w[i] >= Math.max.apply(null, w); if (l.length - b < 3 || q.length < 3 || b > (top ? 1 : 0.5) * low) return;
        /* words of one row that wrap stand alone on their lines; a line of a second table is a whole row */
        if (b > 2 && (many(pl, bl) || many(pq, bq))) return;
        /* one table whose numbers stand a little lower than its words has the same step in every row */
        var d = q.map(function (y) { return Math.min.apply(null, l.map(function (v) { return Math.abs(v - y); })); }), m = L.median(d); if (d.filter(function (v) { return Math.abs(v - m) < 1; }).length > 0.7 * d.length && m < 0.6 * R.lines[0].sz) return;
        best = best === null || w[i] > best[1] ? [x, w[i]] : best;
      }); if (best) best = best[0];
    }
    if (best === null) return [R];
    function many(only, both) { return L.median(only) < 0.6 * L.median(both); }
    var out = []; [-1, 1].forEach(function (s) {
      var set = R.lines.map(function (l) { var p = l.ph.filter(function (q) { return s < 0 ? (q.x0 + q.x1) / 2 < best : (q.x0 + q.x1) / 2 > best; }); return p.length ? { y: l.y, sz: l.sz, y0: l.y0, y1: l.y1, x0: p[0].x0, x1: last(p).x1, ph: p } : null; }).filter(Boolean), sc = set.length > 1 && score(set);
      if (sc) out.push({ page: R.page, x0: Math.min.apply(null, set.map(function (l) { return l.x0; })), x1: Math.max.apply(null, set.map(function (l) { return l.x1; })), y0: set[0].y0, y1: last(set).y1, lines: set, xs: sc.xs, k: sc.xs.length - 1 });
    });
    return out.length === 2 ? out : [R];
  }

  /* ---------------------------------------------------------------- tables with drawn lines */
  function ruled(p) {
    var out = [], G = p.grids.filter(function (t) { var c = t.xs.length - 1, r = t.ys.length - 1; return c * r < 12000 && !(c === 1 && r === 1); });
    G.sort(function (a, b) { return (a.x1 - a.x0) * (a.y1 - a.y0) - (b.x1 - b.x0) * (b.y1 - b.y0); });
    G.forEach(function (t) {
      if (t.xs.length < 3) return;
      var mine = p.ph.filter(function (q) { if (q.in) return false; var x = (q.x0 + q.x1) / 2, y = q.y - 0.3 * q.sz; return x > t.x0 && x < t.x1 && y > t.y0 - 1 && y < t.y1 + 1; }); if (mine.length < 2) return;
      var cl = L.cells(t, p.fills), xs = t.xs, C = xs.length - 1, R = t.ys.length - 1, at = []; cl.forEach(function (q) { for (var r = q.r; r < q.r + q.rs; r++) for (var c = q.c; c < q.c + q.cs; c++) at[r * C + c] = q; });
      function find(v, a) { for (var i = 0; i < a.length - 2; i++) if (v < a[i + 1]) return i; return a.length - 2; }
      var wide = new Map(); mine.forEach(function (q) { q.cell = at[find(q.y - 0.3 * q.sz, t.ys) * C + find((q.x0 + q.x1) / 2, xs)]; if (q.cell && q.cell.cs > 1) { if (!wide.has(q.cell)) wide.set(q.cell, []); wide.get(q.cell).push(q); } });
      /* a wide cell with words in several of its columns: only the lines between them are missing */
      function fits(q) { var a = find(q.x0 + 1, xs), b = find(q.x1 - 1, xs); return a === b ? a : -1; }
      var free = 0, held = 0; wide.forEach(function (l, c) { var s = new Set(l.map(fits)); if (s.size > 1 && !s.has(-1)) { c.free = 1; free += c.rs; } else held++; });
      if (free > 0.4 * R) wide.forEach(function (l, c) { c.free = 1; });
      mine.forEach(function (q) { var c = q.cell; if (!c) return; if (c.free && fits(q) >= 0) { q.c0 = q.c1 = fits(q); q.r = c.rs > 1 ? find(q.y - 0.3 * q.sz, t.ys) : c.r; } else { q.c0 = c.c; q.c1 = c.c + c.cs - 1; q.r = c.r; } });
      var rows = new Set(), cols = new Set(), deep = {}; mine.forEach(function (q) { if (!q.cell) return; rows.add(q.r); cols.add(q.c0); var k = Math.round(q.y / 3); (deep[q.c0] = deep[q.c0] || new Set()).add(k); });
      var many = Object.keys(deep).filter(function (c) { return deep[c].size > 2; }).length > 1;
      if (cols.size < 2 || (rows.size < 2 && !many)) { mine.forEach(function (q) { q.c0 = q.c1 = undefined; q.cell = null; }); return; }
      /* a page that is drawn as one big frame of a few boxes: its text is read as without lines */
      if (R * C < 7 && t.x1 - t.x0 > 0.7 * p.w && t.y1 - t.y0 > 0.6 * p.h && !many) { mine.forEach(function (q) { q.c0 = q.c1 = undefined; q.cell = null; }); return; }
      (p.turned || []).forEach(function (q) { var x = (q.x0 + q.x1) / 2, y = (q.y0 + q.y1) / 2; if (q.in || x < t.x0 || x > t.x1 || y < t.y0 || y > t.y1) return; var c = at[find(y, t.ys) * C + find(x, xs)]; if (!c) return; q.in = 1; mine.push({ x0: xs[c.c] + 1, x1: xs[c.c + c.cs] - 1, y: y, sz: Math.min(9, q.x1 - q.x0), y0: q.y0, y1: q.y1, b: 1, w: [{ x0: q.x0, x1: q.x1, s: q.s }], c0: c.c, c1: c.c + c.cs - 1, r: c.r, cell: c, turned: 1 }); });
      mine.forEach(function (q) { q.in = 1; });
      var bands = []; for (var r = 0; r < R; r++) { var set = mine.filter(function (q) { return q.cell && q.r === r; }); if (set.length) bands.push({ y0: t.ys[r], y1: t.ys[r + 1], lines: linesOf(set), shade: L.shadeOf(p.fills, xs[0], t.ys[r], xs[C], t.ys[r + 1]) }); }
      out.push(inner({ page: p.i, x0: t.x0, x1: t.x1, y0: t.y0, y1: t.y1, xs: xs.slice(), k: C, bands: bands, ruled: 1, lines: [] }));
    });
    return out;
  }
  /* a drawn column that holds two: "Dr   Cr" side by side with no line between them */
  function inner(t) {
    var add = []; for (var c = 0; c < t.k; c++) {
      var ls = []; t.bands.forEach(function (b) { b.lines.forEach(function (l) { var p = l.ph.filter(function (q) { return q.c0 === c && q.c1 === c; }); if (p.length) ls.push({ y: l.y, sz: l.sz, x0: p[0].x0, x1: last(p).x1, ph: p }); }); });
      if (ls.length < 4) continue; var two = ls.filter(function (l) { return l.ph.length > 1; }); if (two.length < 0.7 * ls.length) continue;
      var C = columns(ls); if (!C || C.xs.length > 3) continue; var ex = [t.xs[c]].concat(C.xs, [t.xs[c + 1]]), ok = 0; ls.forEach(function (l) { var q = lay({ ph: l.ph.map(function (p) { return { x0: p.x0, x1: p.x1, w: p.w, b: 0 }; }) }, ex); if (Object.keys(q).length === ex.length - 1) ok++; });
      if (ok > 0.7 * ls.length) add.push([c, C.xs]);
    }
    add.reverse().forEach(function (a) {
      var c = a[0], n = a[1].length; t.xs = t.xs.slice(0, c + 1).concat(a[1], t.xs.slice(c + 1)); t.k += n;
      t.bands.forEach(function (b) { b.lines.forEach(function (l) { l.ph.forEach(function (p) { if (p.c0 > c) p.c0 += n; if (p.c1 > c) p.c1 += n; else if (p.c1 === c && p.c0 === c) { p.c0 = p.c1 = undefined; } else if (p.c1 === c) p.c1 += n; }); }); });
    });
    return t;
  }

  /* ---------------------------------------------------------------- which lines of text are one row? */
  /* two pieces of one date or one amount: 21 Jan / 2026,  2026-01- / 23,  1,00,000. / 00 */
  function broken(a, b) { if (!a || !b || /[ad]/.test(K(a)) || /[ad]/.test(K(b))) return false; var g = glue(a, b), k = K(g); return k === 'd' && /\d/.test(b) || k === 'a' && g.length === a.length + b.length; }
  /* the pieces hold their lines together, also a line of the next column that stands between them */
  function ties(ls, n) {
    ls.forEach(function (l) { l.tie = 0; for (var c in l.c) l.c[c].kk = null; });
    for (var c = 0; c < n; c++) {
      var a = [], three = 0, done = -1; ls.forEach(function (l, i) { if (l.c[c] && !l.c[c].span) a.push(i); });
      for (var j = 0; j < a.length - 1; j++) for (var m = 1; m < 3 && j + m < a.length; m++) {
        if (ls[a[j + m]].y - ls[a[j + m - 1]].y > 1.95 * ls[a[j]].sz) break;
        var t = ''; for (var q = 0; q < m; q++) t = glue(t, text(ls[a[j + q]].c[c])); if (!broken(t, text(ls[a[j + m]].c[c]))) continue;
        ls[a[j]].c[c].kk = K(glue(t, text(ls[a[j + m]].c[c]))); for (q = 1; q <= m; q++) ls[a[j + q]].c[c].kk = ' '; for (q = a[j] + 1; q <= a[j + m]; q++) ls[q].tie = 1; if (m === 2) three++; done = j += m; break;
      }
      /* 19 / Jan at the end of a page, 2026 on the next one */
      var z = a.length - 1; if (three > 1 && done === z - 2 && ls[a[z]].y - ls[a[z - 1]].y < 1.95 * ls[a[z]].sz) { ls[a[z - 1]].c[c].kk = 'd'; ls[a[z]].c[c].kk = ' '; for (q = a[z - 1] + 1; q <= a[z]; q++) ls[q].tie = 1; }
    }
  }
  function text(v) { return L.join(v.w); }
  function kindOf(v) { return v.kk || K(text(v)); }
  function wraps(prev, cur, max, wide) { var w = cur.w[0]; if (wide && prev.x1 - prev.x0 < 0.55 * wide) return false; return prev.x1 - prev.x0 + 0.27 * (cur.sz || 10) + (w ? w.x1 - w.x0 : 0) > max - 0.6; }
  function kinds(lines, n) {
    var o = []; for (var c = 0; c < n; c++) o.push({ n: 0, a: 0, d: 0, num: 0, max: 0 });
    lines.forEach(function (l) { for (var c in l.c) { var q = o[c], v = l.c[c]; if (!q || v.span || v.kk === ' ') continue; q.n++; var k = kindOf(v); if (k === 'a') q.a++; else if (k === 'd') q.d++; else if (k === 'n') q.num++; q.max = Math.max(q.max, v.x1 - v.x0); } });
    o.forEach(function (q) { var s = q.a + q.d; q.k = q.n > 1 && s >= 0.5 * q.n && s >= 2 || q.n === 1 && s === 1 && lines.length < 4 ? 2 : q.n > 1 && s + q.num >= 0.6 * q.n ? 1 : 0; });
    return o;
  }
  function split(ls, Q, cuts, whole, bare) {
    /* ls: lines with .c (columns -> words); -> groups of lines, one per row */
    var n = ls.length, out = [], i; if (n < 2) return n ? [ls] : [];
    var strong = Q.some(function (q) { return q.k === 2; });
    function anchor(l) { for (var c in l.c) if (Q[c] && Q[c].k >= (strong ? 2 : 1) && l.c[c].kk !== ' ') return true; return false; }
    function real(l) { var ad = 0, nn = 0, wo = 0; for (var c in l.c) if (Q[c] && Q[c].k >= (strong ? 2 : 1) && l.c[c].kk !== ' ') { var k = kindOf(l.c[c]); if (k === 'n') nn++; else if (/[ad]/.test(k)) ad++; else wo++; } return ad && ad >= wo || nn && !wo; }
    function forced(i) { return cuts.some(function (y) { return y > ls[i - 1].y - 0.15 * ls[i - 1].sz && y < ls[i].y - 0.35 * ls[i].sz; }); }
    function first(l) { return !!l.c[0] && l.c[0].kk !== ' '; }
    function unit(i) { for (var j = i; j < n && (j === i || near(j)); j++) if (anchor(ls[j])) return true; return false; }
    function gap(i) { return ls[i].y - ls[i - 1].y; }
    function near(i) { return ls[i].tie || gap(i) < 0.8 * Math.min(ls[i].sz, ls[i - 1].sz); }
    /* the heads: everything before the first line with an amount or a date */
    var h = 0; if (whole) { while (h < n && !real(ls[h])) h++; if (h > 6 || h >= n || !Q.some(function (q) { return q.k; })) h = 0; }
    /* wide and narrow distances between the lines: narrow inside a row, wide between two rows */
    var d = [], thr = 0, from = h; while (from > 0 && !forced(from) && near(from)) from--; if (!from && h && !bare) from = h; h = from; var modal = null; for (i = 1; i < n; i++) if (!near(i) && !forced(i)) d.push(gap(i));
    var s = d.slice().sort(function (a, b) { return a - b; }), most = 1.16, at = -1; for (i = 1; i < s.length; i++) if (s[i] / s[i - 1] > most && s[i - 1] < 1.75 * ls[0].sz && (i >= Math.min(2, s.length - 1) || s[1] > 1.45 * s[0] && s[0] < 1.35 * ls[0].sz)) { most = s[i] / s[i - 1]; at = i; }
    if (at > 0) {
      thr = (s[at - 1] + s[at]) / 2; while (from > 0 && !forced(from) && (near(from) || gap(from) < thr)) from--; if (!from && h && !bare) from = h;         /* the first row may begin above its first amount */
      var g = [], good = 0, one = 0, multi = 0; for (i = from; i < n; i++) if (i === from || forced(i) || !near(i) && gap(i) > thr) g.push([ls[i]]); else last(g).push(ls[i]);
      g.forEach(function (q) { var a = q.filter(anchor).length; if (a === 1) one++; if (q.length > 1) multi++; if (a < 2 && (a || q.some(first) || q.length < 2)) good++; });
      if (!(multi && good >= 0.88 * g.length && (strong ? one >= 0.7 * g.length : Q.some(function (q) { return q.k; }) ? one >= 0.6 * g.length : g.filter(function (q) { return q.some(first); }).length > 0.8 * g.length))) { thr = 0; from = h; }
    }
    /* a line under every row: then these lines alone say what belongs together */
    if (cuts.length > 2) { var fg = [], f1 = 0, f2 = 0; for (i = from; i < n; i++) if (i === from || forced(i)) fg.push([i]); else last(fg).push(i); fg.forEach(function (g) { var u = 0, has = false; g.forEach(function (x, q) { if (!q || !near(x)) has = false; if (anchor(ls[x]) && !has) { u++; has = true; } }); if (u < 2) f1++; if (u === 1) f2++; }); if (fg.length > 2 && f1 >= 0.88 * fg.length && f2 >= 0.6 * fg.length) { thr = 1e9; while (from > 0 && !forced(from)) from--; if (!from && h && !bare) from = h; } }
    if (!thr && Q.some(function (q) { return q.k; })) modal = level(h);
    if (modal) return modal;
    h = from; out = tops(h);
    if (h && h < n) out.push([ls[h]]); else if (!h) out.push([ls[0]]);
    /* the lines of the heads */
    function tops(h) { var out = [];
    for (var i = 0; i < h; i++) {
      if (!i || forced(i)) { out.push([ls[i]]); continue; }
      var up = last(out), u = ls[i - 1], v = ls[i], only = Object.keys(v.c), lone = only.length === 1 && only[0] === '0' && h > 1 && first(u) && !wraps(u.c[0], v.c[0], Q[0].max, Q[0].w);
      var over = u.ph.some(function (p) { return !above(p, v) && v.ph.filter(function (q) { return q.x1 > p.x0 - 1 && q.x0 < p.x1 + 1; }).length > 1 || v.ph.length > u.ph.length && !near(i) && v.ph.filter(function (q) { return Math.abs((q.x0 + q.x1) - (p.x0 + p.x1)) < 1.3 * (p.x1 - p.x0) + 60; }).length > 1 && Object.keys(u.c).length < 0.6 * only.length; });
      if (near(i) || gap(i) < 1.65 * v.sz && !lone && (!over || gap(i) < 1.25 * v.sz && Object.keys(u.c).length > 1)) up.push(v); else { out.push([v]); }
    }
    return out; }
    /* Excel writes the words of a tall row at its foot or in its middle, and its rows stand as close as its lines: then only the ends of the
       lines tell where a text goes on (the next word would not have fitted) */
    function level(h) {
      var U = [], best = null, base = 0, k; for (i = 0; i < n; i++) if (i && i !== h && near(i) && !forced(i)) last(U).push(ls[i]); else U.push([ls[i]]);
      var A = U.map(function (u) { return u.some(anchor) && u.some(real); }), at = []; A.forEach(function (a, q) { if (a) at.push(q); }); if (at.length < 3 || at.length === U.length || at.length < 0.2 * U.length) return null;
      var top = 0; for (k = 1; k < at[0]; k++) if (Object.keys(U[k][0].c).length > Object.keys(U[top][0].c).length) top = k; if (!at[0]) top = -1;
      function pair(u, v, join) { var cost = 0, any = 0; Q.forEach(function (q, c) { var a = null, b = null; u.forEach(function (l) { if (l.c[c]) a = l; }); v.slice().reverse().forEach(function (l) { if (l.c[c]) b = l; }); if (!a || !b) return; any++; b.c[c].sz = b.sz; var ta = L.join(a.c[c].w), tb = L.join(b.c[c].w), tg = broken(ta, tb); if (tg) { cost += join ? -0.5 : 1; return; } if (q.k) return; var w = wraps(a.c[c], b.c[c], q.max); if (join && !w) cost += 1; if (!join && w) cost += 0.3; }); return cost + (any || !join ? 0 : 0.2); }
      ['top', 'foot', 'mid'].forEach(function (m) {
        var g = [], cost = 0, own = U.map(function () { return -1; }), below = at[0] - top - 1;
        at.forEach(function (a, j) {
          own[a] = j; var e = j + 1 < at.length ? at[j + 1] : U.length, free = e - a - 1, t = m === 'top' ? free : m === 'foot' ? 0 : Math.min(free, below); if (m === 'mid' && below > free) cost += 3;
          for (k = a + 1; k < e; k++) own[k] = k <= a + t ? j : j + 1; if (j + 1 === at.length && t < free) cost += 3 * (free - t); below = free - t; if (m === 'mid' && j + 1 === at.length && below) cost += 3;
        });
        for (k = top + 1; k < at[0]; k++) { own[k] = m === 'top' ? -1 : 0; if (m === 'top') cost += 1; }
        for (k = 1; k < U.length; k++) cost += pair(U[k - 1], U[k], own[k] === own[k - 1] && !(own[k] < 0 && k <= top));
        if (Math.max.apply(null, d) - Math.min.apply(null, d) > 0.6) {                      /* the lines of one row stand closer than two rows */
          var J = [], S = []; for (k = Math.max(1, top + 2); k < U.length; k++) { var dy = U[k][0].y - last(U[k - 1]).y; (own[k] === own[k - 1] ? J : S).push(dy); }
          if (J.length && S.length) { var mj = L.median(J), ms = L.median(S); cost += 0.5 * (J.filter(function (v) { return v > ms - 0.5; }).length + S.filter(function (v) { return v < mj + 0.5; }).length); }
        }
        if (m === 'top') base = cost; if (!best || cost < best.cost) best = { m: m, cost: cost, own: own };
      });
      if (best.m === 'top' || best.cost > 0.6 * base || base < 1) return null;
      var rows = [], was = null, hl = 0; for (k = 0; k <= top; k++) hl += U[k].length; rows = tops(hl); U.forEach(function (u, k) { if (k <= top) return; if (best.own[k] < 0 || best.own[k] !== was) rows.push(u.slice()); else rows[rows.length - 1] = last(rows).concat(u); was = best.own[k]; }); return rows;
    }
    var typical = L.median(d) || 0;
    for (i = h + 1; i < n; i++) {
      var row = last(out), l = ls[i], pv = ls[i - 1], join;
      if (forced(i)) join = false; else if (near(i)) join = true; else if (thr) join = gap(i) < thr;
      else if (unit(i)) join = false;
      else {
        var ks = Object.keys(l.c), sp = ks.some(function (c) { return l.c[c].span; });
        if (sp && !row.some(function (r) { return ks.some(function (c) { return r.c[c] && r.c[c].span; }); })) join = false;
        else if (!first(l) && ks.length > 1 && !Q.some(function (q) { return q.k; })) join = gap(i) < 0.86 * typical || ks.every(function (c) { return pv.c[c] && wraps(pv.c[c], l.c[c], Q[c].max, Q[c].w); });
        else if (!first(l)) join = strong || Q.some(function (q) { return q.k; }) || gap(i) < 0.86 * typical || ks.some(function (c) { return pv.c[c] && wraps(pv.c[c], l.c[c], Q[c].max); }) || ks.length < 2 && gap(i) < 1.5 * l.sz;
        else { var both = ks.filter(function (c) { return pv.c[c]; }); join = both.length === ks.length && (gap(i) < 0.86 * typical || ks.every(function (c) { l.c[c].sz = l.sz; return wraps(pv.c[c], l.c[c], Q[c].max, Q[c].w); })) && ks.length < Math.max(2, Object.keys(row[0].c).length + 1) && !(ks.length === Object.keys(row[0].c).length && ks.length > 1 && gap(i) >= 0.95 * typical && !Q.some(function (q) { return q.k; })); }
      }
      if (join) row.push(l); else out.push([l]);
    }
    return out;
  }

  /* lines of one cell -> one text */
  function glue(a, b) {
    if (!a) return b; if (!b) return a;
    if (/\d[,.\/\-]$/.test(a) && /^\d/.test(b) && /[ad]/.test(K(a + b))) return a + b;                              /* 01-04- / 2026,  1,00,000. / 00 */
    if (/\d$/.test(a) && /^[,.\/\-]\d/.test(b) && /[ad]/.test(K(a + b))) return a + b;
    if (/[^\s\-]-$/.test(a) && !/^\s/.test(b)) return a + b;                                                      /* K- / 9794: broken after its hyphen */
    return a + ' ' + b;
  }
  function makeRow(g, n, rtl, part) {
    var r = { c: [], sp: {}, page: part.page, y0: 1e9, y1: -1e9, b: 1, lines: g.length }; for (var c = 0; c < n; c++) r.c.push('');
    g.forEach(function (l) { r.y0 = Math.min(r.y0, l.y0); r.y1 = Math.max(r.y1, l.y1); for (var c in l.c) { var q = l.c[c]; q.w.sort(by('x0')); r.c[c] = glue(r.c[c], L.join(q.w)); if (q.span) r.sp[c] = Math.max(r.sp[c] || 0, q.span); if (!q.b) r.b = 0; } });
    return r;
  }

  /* a phrase that begins or ends exactly where one phrase of the next line does belongs to that one: "Closing" above "balance" */
  function above(p, l) { var u = l.ph.filter(function (q) { return q.x1 > p.x0 - 1 && q.x0 < p.x1 + 1; }); return u.length === 1 && (Math.abs(u[0].x0 - p.x0) < 1.5 || Math.abs(u[0].x1 - p.x1) < 1.5); }
  /* the first lines of a page that say the same as the first lines of the table: its heads again */
  function again(a, b) { var k = 0; while (k < 6 && k < a.length - 1 && k < b.length && key(plain(a[k])) && key(plain(a[k])) === key(plain(b[k])) && Math.abs((a[k].y - a[0].y) - (b[k].y - b[0].y)) < 2) k++; return k > 1 || k && a[0].ph.length > 1 && !a[0].ph.some(function (p) { return /[ad]/.test(K(L.join(p.w))); }) ? k : 0; }

  /* ---------------------------------------------------------------- the rows of a table over all its pages */
  function build(T) {
    var twice = false, n = T.xs.length - 1, all = [], parts = T.parts, single = T.single; T.repeats = 0;
    if (parts.length > 1 && !single && !parts[0].ruled) { parts.slice(1).forEach(function (p) { p.rep = p.ruled ? 0 : again(parts[0].lines, p.lines); if (p.rep) twice = true; }); }
    parts.forEach(function (p) {
      var xs = T.xs.map(function (x) { return x + p.dx; }); if (!p.ruled && !T.edited) edges2(p.lines, xs);
      function laid(l) { if (T.moved || !p.ruled) l.ph.forEach(function (q) { if (T.moved) { q.c0 = q.c1 = undefined; if (q.turned) { q.x0 = q.w[0].x0; q.x1 = q.w[0].x1; } } }); l.c = lay(l, xs); return l; }
      if (p.ruled) p.bands.forEach(function (b) { b.lines.forEach(laid); all = all.concat(b.lines); }); else { p.lines.forEach(laid); all = all.concat(p.lines); }
    });
    parts.forEach(function (p) { if (p.ruled) p.bands.forEach(function (b) { ties(b.lines, n); }); else ties(p.lines, n); });
    var Q = kinds(all, n), rows = [];
    Q.forEach(function (q, c) { q.w = T.xs[c + 1] - T.xs[c]; });
    /* one head over several columns with numbers: it stands in the middle of them */
    var o = !parts[0].ruled && parts[0].lines[0]; if (o && o.over && o.ph.length === 1) { var c0 = +Object.keys(o.c)[0], c1 = c0; if (Q[c0].k) { while (c0 > 1 && Q[c0 - 1].k) c0--; while (c1 < n - 1 && Q[c1 + 1].k) c1++; var mid = (T.xs[c0] + T.xs[c1 + 1]) / 2 + parts[0].dx, w = T.xs[c1 + 1] - T.xs[c0], own = o.c[Object.keys(o.c)[0]]; if (c1 > c0 && Math.abs((own.x0 + own.x1) / 2 - mid) < 0.2 * w) { own.span = c1 - c0 + 1; o.c = {}; o.c[c0] = own; } } }
    /* in drawn columns the width of the column counts, not that of its words */
    if (parts[0].ruled) Q.forEach(function (q, c) { q.max = Math.max(q.max, T.xs[c + 1] - T.xs[c] - 8); });
    parts.forEach(function (p, k) {
      var mine = []; if (k && p.rep) p.rep = Math.min(p.rep, rows.slice(0, T.head).reduce(function (s, r) { return s + r.lines; }, 0));
      function add(g, b) { var r = makeRow(g, n, T.rtl, p); r.first = g[0]; if (b) { r.y0 = b.y0; r.y1 = b.y1; r.shade = b.shade; r.band = 1; } mine.push(r); }
      if (single) (p.ruled ? p.bands.reduce(function (a, b) { return a.concat(b.lines); }, []) : p.lines).forEach(function (l) { add([l]); });
      else if (p.ruled) p.bands.forEach(function (b, i) {
        var mid = L.median(p.bands.map(function (q) { return q.lines.length; }));
        /* one drawn row that holds many (only upright lines, or a frame round all of them) */
        var many = b.lines.length > 1 && (T.many && i || p.bands.length < 6 && b.lines.length > 2 || b.lines.length > 4 * mid + 2) && b.lines.filter(function (l) { return Object.keys(l.c).length > 1; }).length > 1;
        if (many) { var G = split(b.lines, (T.many ? Q : kinds(b.lines, n)).map(function (q, c) { q.max = Q[c].max; q.w = Q[c].w; return q; }), [], p.bands.length < 2); many = G.length > 1 && G.filter(function (g) { return g.some(function (l) { return Object.keys(l.c).length > 1; }); }).length > 1; if (many) { T.many = 1; G.forEach(function (g) { add(g); }); } }
        if (!many) add(b.lines, b);
      }); else split(k && p.rep ? p.lines.slice(p.rep) : p.lines, Q, p.cuts || [], true, k && p.rep).forEach(function (g) { add(g); }); if (k && p.rep) T.repeats++;
      /* the heads again on the next page; an entry that goes on there */
      if (k) {
        if (!T.head && mine.length > 1 && rows.length > 1 && alike(rows[0], mine[0]) && !rows[0].c.some(function (s) { return /[ad]/.test(K(s)); })) T.head = 1;
        var h = T.head, same = 0; while (same < h && same < mine.length && alike(rows[same], mine[same])) same++;
        if (same) { mine.splice(0, same); T.repeats = (T.repeats || 0) + 1; }
        if (mine.length && rows.length > h && !single) { var f = mine[0], pr = last(rows), ks = f.c.map(function (s, c) { return s ? c : -1; }).filter(function (c) { return c >= 0; }); if (ks.length && ks.length < f.c.length && !Object.keys(f.sp).length && Q.some(function (q) { return q.k; }) && ks.every(function (c) { if (broken(pr.c[c], f.c[c])) return true; return c > 0 && !(Q[c].k > (Q.some(function (q) { return q.k === 2; }) ? 1 : 0)); })) { ks.forEach(function (c) { pr.c[c] = glue(pr.c[c], f.c[c]); }); mine.shift(); } }
      }
      rows = rows.concat(mine); if (!k) { T.rows = rows; heads(T, Q); if (twice && !T.head && rows.length > 1) T.head = 1; }
    });
    rows = rows.filter(function (r) { return r.c.some(function (s) { return s; }); });
    T.rows = rows; tidy(T); return T;
  }
  function alike(a, b) { var n = 0, s = 0; a.c.forEach(function (x, i) { var p = key(x), q = key(b.c[i] || ''); if (p || q) { n++; if (p === q) s++; } }); if (n && s >= 0.8 * n) return true; return key(a.c.join('')) === key(b.c.join('')) && !!key(a.c.join('')); }
  var NAMED = /^(sr|s|sl|no|nr|id|code|name|names|date|day|time|town|city|village|state|country|district|place|address|class|grade|subject|teacher|student|item|items|article|product|particulars|description|details|remarks?|notes?|type|category|status|phone|mobile|e-?mail|price|rate|amount|qty|quantity|total|department|designation|language|capital|\u0928\u093E\u092E|\u0915\u094D\u0930\u092E|\u0926\u093F\u0928\u093E\u0902\u0915|\u0936\u0939\u0930|\u0915\u0915\u094D\u0937\u093E|\u0935\u093F\u0935\u0930\u0923)\W*(no|name)?\.?$/i;
  /* how many rows at the top are heads */
  function heads(T, Q) {
    var R = T.rows, n = 0, num = Q.map(function (q) { return q.k; }); T.head = 0; if (R.length < 2) return;
    function filled(r) { return r.c.filter(Boolean).length; }
    function data(r) { return r.c.some(function (s, c) { return s && num[c] && /[adn]/.test(K(s)); }); }
    function year(r) { var k = 0, ok = r.c.every(function (s, c) { if (!s || !/[adn]/.test(K(s))) return true; k++; return /^(19|20)\d\d$/.test(window.VALUES.ascii(s)); }); return ok && k > 0 && R.slice(1, 4).some(function (q) { return q.c.some(function (s, c) { return s && /[adn]/.test(K(s)) && !/^(19|20)\d\d$/.test(window.VALUES.ascii(s)); }); }); }
    while (n < Math.min(4, R.length - 1) && (!data(R[n]) || year(R[n])) && (filled(R[n]) > 1 || Object.keys(R[n].sp).length || (!n && !R[0].c[0]))) n++;
    if (!num.some(Boolean)) {                      /* only words: a head is bold, or stands on a colour of its own */
      /* 1, 2, 3 ... 31 above P, A, L: the days of a register */
      var days = R[0].c.filter(function (s) { return s; }), one = R[0].c.map(function (s, c) { return s && K(s) === 'n' && !R.slice(1).some(function (r) { return /[adn]/.test(K(r.c[c])); }) ? 1 : 0; }).filter(Boolean).length;
      n = one > 2 && one >= 0.6 * days.length ? 1 : R[0].c.filter(function (s) { return NAMED.test(s); }).length > 0.5 * filled(R[0]) && filled(R[0]) > 1 || R[0].b && !R[1].b && filled(R[0]) > 1 || R[0].shade && R[0].shade !== R[1].shade && R[0].shade !== (R[2] || {}).shade ? 1 : 0;
    } else if (n > 1) { for (var i = 1; i < n; i++) if (R[0].b && !R[i].b && !Object.keys(R[i - 1].sp).length) { n = i; break; } }
    T.head = n;
  }
  /* columns without a word go; a column with only the sign of the money goes to its amounts */
  function tidy(T) {
    var n = T.xs.length - 1; T.cols = []; T.gone = 0; T.signs = {};
    for (var c = 0; c < n; c++) { var body = T.rows.slice(T.head), full = body.filter(function (r) { return r.c[c]; }), any = T.rows.some(function (r) { return r.c[c]; });
      if (any && c + 1 < n && full.length && full.every(function (r) { return /^(\u20B9|\u20A8|rs\.?|inr|\$|\u20AC|\u00A3|usd|eur|gbp)$/i.test(r.c[c]); }) && !T.rows.slice(0, T.head).some(function (r) { return r.c[c] && r.c[c + 1]; })) { T.rows.forEach(function (r) { if (r.c[c]) { r.c[c + 1] = (r.c[c] + ' ' + r.c[c + 1]).trim(); r.c[c] = ''; if (r.sp[c]) { r.sp[c + 1] = r.sp[c] - 1; delete r.sp[c]; } } }); T.signs[c] = 1; any = false; }
      if (any) T.cols.push(c); else if (T.edited) T.cols.push(c); else T.gone++; }
    T.rows.forEach(function (r) {
      var sp = {}; for (var k in r.sp) { var a = +k, e = a + r.sp[k] - 1, i0 = T.cols.indexOf(a), i1 = -1; T.cols.forEach(function (x, i) { if (x >= a && x <= e) i1 = i; }); if (i0 >= 0 && i1 > i0) sp[i0] = i1 - i0 + 1; }
      r.sp = sp; r.c = T.cols.map(function (x) { return r.c[x]; });
    });
    /* from right to left: the first column is the one on the right */
    if (T.rtl) T.rows.forEach(function (r) { var n = r.c.length, sp = {}; r.c.reverse(); for (var k in r.sp) { var a = n - +k - r.sp[k]; sp[a] = r.sp[k]; if (r.c[a] === '') { r.c[a] = r.c[n - 1 - k]; r.c[n - 1 - k] = ''; } } r.sp = sp; });
  }

  /* ---------------------------------------------------------------- from page to page */
  function cutsOf(p, R) {
    var w = R.x1 - R.x0, c = []; p.H.forEach(function (h) { if (h.y > R.y0 - 2 && h.y < R.y1 + 2 && Math.min(h.b, R.x1) - Math.max(h.a, R.x0) > 0.45 * w) c.push(h.y); });
    p.fills.forEach(function (f) { if (Math.min(f.x1, R.x1) - Math.max(f.x0, R.x0) > 0.6 * w && f.y1 - f.y0 < 0.5 * (R.y1 - R.y0)) { if (f.y0 > R.y0 + 2) c.push(f.y0); if (f.y1 < R.y1 - 2) c.push(f.y1); } });
    return c.sort(function (a, b) { return a - b; });
  }
  function headKey(R) { var l = R.ruled ? R.bands[0] && R.bands[0].lines[0] : R.lines[0]; return l ? key(plain(l)) : ''; }
  function shift(R, dx) { return dx ? R.lines.map(function (l) { return { y: l.y, sz: l.sz, y0: l.y0, y1: l.y1, x0: l.x0 - dx, x1: l.x1 - dx, ph: l.ph.map(function (p) { return { x0: p.x0 - dx, x1: p.x1 - dx, y: p.y, sz: p.sz, b: p.b, w: p.w.map(function (w) { return { x0: w.x0 - dx, x1: w.x1 - dx, s: w.s }; }) }; }) }; }) : R.lines; }
  /* a head of its own: words (or bold words) where the lines below have numbers. A table that goes on begins with the old head or with its next row */
  function headed(R) {
    var ls = R.ruled ? R.bands.reduce(function (a, b) { return a.concat(b.lines); }, []) : R.lines, f = ls[0], num = {}, n = 0, w = 0, bold = 0; if (ls.length < 3 || f.ph.length < 2) return false;
    ls.slice(1, 40).forEach(function (l) { var c = lay(l, R.xs); for (var k in c) { var q = num[k] = num[k] || [0, 0]; q[0]++; if (/[adn]/.test(K(L.join(c[k].w)))) q[1]++; } if (l.ph.every(function (p) { return p.b; })) bold++; });
    var c0 = lay(f, R.xs); for (var k in num) if (num[k][1] > 0.6 * num[k][0] && num[k][1] > 1) { n++; if (c0[k]) { var s = L.join(c0[k].w); if (/^t$/.test(K(s)) && s.length > 1 && !/^(ab|abs|absent|nil|null|none|n\/?a|-+)$/i.test(s)) w++; } }
    return n > 0 && w === n || f.ph.every(function (p) { return p.b; }) && bold < 0.2 * ls.length;
  }
  /* "Class 7 A" above one page and "Class 7 B" above the next one, at the same place and just as big: two tables that only look alike */
  function titled(p, R) { var a = (p.lines || []).filter(function (l) { return !l.edge && l.y < R.y0 + 1 && !(R.lines && R.lines.indexOf(l) >= 0) && !l.ph.every(function (q) { return q.in; }) && (R.lines && R.lines[0] ? l.y < R.lines[0].y - 1 : true); }); return last(a) || null; }
  function renamed(T, R, P) { if (!headKey(R) || headKey(R) !== headKey(T.parts[0])) return false; var u = titled(P[T.parts[0].page], T.parts[0]), v = titled(P[R.page], R); 
    if (!u || !v || Math.abs(u.y - v.y) > 6 || Math.abs(u.sz - v.sz) > 0.3 || /contin|cont'?d|fortsetz|suite|seguito/i.test(plain(v)) || paged(plain(v)) || v.ph.some(function (p) { return /[ad]/.test(K(L.join(p.w))); })) return false;
    var a = plain(u), b = plain(v), n = a.match(/\d+/g) || [], m = b.match(/\d+/g) || []; if (key(a) === key(b)) return false; if (key(a).replace(/\d+/g, '#') !== key(b).replace(/\d+/g, '#')) return true;
    /* only a number is another one: Class 7 and Class 8, but not "Statement 1" on page 1 and "Statement 2" on page 2 */
    return m.some(function (x, i) { return x !== n[i] && x.length < 3 && +x !== R.page + 1; }) && !m.some(function (x, i) { return x !== n[i] && (x.length > 2 || +x === R.page + 1); }); }
  function goesOn(T, R, clean) {
    var A = last(T.parts), same = headKey(R) && headKey(R) === headKey(T.parts[0]) && !/^[\d#]*$/.test(headKey(R)); if (!same && !clean) return false; if (!!A.ruled !== !!R.ruled) return false;
    if (!same && headed(R)) return false;
    if (R.ruled) {
      if (R.k !== T.xs.length - 1) return false; var dx = R.xs[0] - T.xs[0]; if (Math.abs(dx) > 60 || !R.xs.every(function (x, i) { return Math.abs(x - dx - T.xs[i]) < 3.5; })) return false;
      R.dx = dx; return true;
    }
    var d = 0; if (Math.min(R.x1, A.x1) - Math.max(R.x0, A.x0) < 0.6 * Math.min(R.x1 - R.x0, A.x1 - A.x0)) return false;
    /* odd and even pages may stand a little to the side */
    if (same) { var h0 = T.parts[0].lines[0].ph, h1 = R.lines[0].ph; if (h0.length === h1.length) { d = L.median(h1.map(function (p, i) { return p.x0 - h0[i].x0; })); if (Math.abs(d) < 1.5 || Math.abs(d) > 60) d = 0; } }
    if (same && R.k === T.xs.length - 1 && R.xs.every(function (x, i) { return !i || i === R.k || Math.abs(x - d - T.xs[i]) < 3.5; })) { R.dx = d; return true; }
    var union = T.parts.reduce(function (a, p) { return a.concat(shift(p, p.dx)); }, []); if (union.length > 400) union = union.slice(0, 200).concat(union.slice(-200)); union = union.concat(shift(R, d));
    var s = score(union); if (!s || s.xs.length - 1 < Math.max(T.xs.length - 1, R.k)) return false; if (s.cross > 0.12 * union.length + 1) return false;
    R.dx = d; T.xs = s.xs; return true;
  }
  /* heads above numbers, with a hole above them: the small table with the sums below a statement */
  function ends(R) { var l = R.lines; return l.length > 1 && l.length < 9 && !l[0].ph.some(function (q) { return /[adn]/.test(K(L.join(q.w))); }) && l[1].ph.some(function (q) { return /[ad]/.test(K(L.join(q.w))); }); }
  /* the phrases of two lines stand under each other */
  function under(a, b) { var s = a.ph.length <= b.ph.length ? a : b, o = s === a ? b : a, k = 0; s.ph.forEach(function (q) { if (o.ph.some(function (r) { return Math.abs(r.x0 - q.x0) < 2 || Math.abs(r.x1 - q.x1) < 2 || Math.abs(r.x0 + r.x1 - q.x0 - q.x1) < 4; })) k++; }); return k >= 0.5 * s.ph.length && o.ph.length < 2.2 * s.ph.length; }
  /* the same heads on the next page, but its columns were not all seen there: do the known columns fit its lines? */
  function known(T, reg, rest, p) {
    var A = T.parts[0], h = headKey(A), R = reg[0]; if (A.ruled || R && R.ruled || !h || /^[\d#]*$/.test(h) || R && headKey(R) === h && R.k === T.xs.length - 1 && reg.length === 1) return null;
    var a = A.lines[0], b = rest.filter(function (l, i) { return i < 4 && (!R || l.y < R.lines[0].y + 0.5) && key(plain(l)) === h; })[0]; if (!b) return null; var d = b.x0 - a.x0; if (Math.abs(b.x1 - a.x1 - d) > 1.5 || Math.abs(d) > 60) return null; if (Math.abs(d) < 1.5) d = 0;
    function wrong(l) { return l.x0 - d < T.xs[0] - 3 || l.x1 - d > last(T.xs) + 3; }
    function cross(w) { return T.xs.some(function (v, i) { return i && i < T.xs.length - 1 && w.x0 - d < v - 1 && w.x1 - d > v + 1; }); }
    if (!R) { var at = rest.indexOf(b), z = at; while (z + 1 < rest.length && rest[z + 1].y - rest[z].y < 2.6 * rest[z].sz && !wrong(rest[z + 1]) && !rest[z + 1].ph.some(function (p) { return p.w.some(cross); })) z++; if (z === at) return null; reg.push({ page: p.i, lines: rest.slice(at, z + 1) }); }
    for (var m = reg.length; m > 0; m--) {
      if (reg.slice(0, m).some(function (q, i) { return q.ruled || i && q.lines[0].ph.length > 2 && !under(q.lines[0], b) && ends(q); })) continue; var end = last(reg[m - 1].lines).y, n = 0, x = 0;
      var ls = rest.filter(function (l) { return l.y > b.y - 0.5 && l.y < end + 0.5; }); ls.forEach(function (l) { l.ph.forEach(function (p) { p.w.forEach(function (w) { n++; if (cross(w)) x++; }); }); });
      if (x > 0.02 * n || ls.some(wrong)) continue;
      reg.splice(0, m, { page: p.i, x0: T.xs[0] + d, x1: last(T.xs) + d, y0: ls[0].y0, y1: last(ls).y1, lines: ls, xs: T.xs.map(function (v) { return v + d; }), k: T.xs.length - 1, dx: d, known: 1 }); return reg[0];
    }
    return null;
  }
  function mask(s) { return s.replace(/\d+/g, '#'); }
  function find(P) {
    var out = [], open = null, i;
    P.forEach(function (p, i) { p.i = i; p.ph.forEach(function (q) { q.in = q.edge = q.c0 = q.c1 = undefined; }); (p.turned || []).forEach(function (q) { q.in = undefined; }); p.lines = linesOf(p.ph); }); edges(P);
    P.forEach(function (p) {
      p.lines.forEach(function (l) { if (l.edge) l.ph.forEach(function (q) { q.edge = 1; }); });
      var reg = ruled(p), rest = p.lines.map(function (l) { var ph = l.ph.filter(function (q) { return !q.in && !q.edge; }); return !ph.length ? null : ph.length === l.ph.length ? l : linesOf(ph)[0]; }).filter(Boolean), pools = [rest];
      /* text left of a drawn table is not read together with text far below it */
      rest.forEach(function (l, k) { if (k && reg.some(function (t) { return t.y0 > rest[k - 1].y - 2 && t.y1 < l.y + 2; })) l.torn = 1; });
      /* what stood above the table on the page before stands here again: the table begins below it */
      var said = open && open.at === p.i - 1 ? open.top : [], z0 = -1; rest.forEach(function (l, k) { if (k < 14 && k <= z0 + 2 && said.some(function (o) { return Math.abs(o.y - l.y) < 3 && o.s === mask(plain(l)); })) { z0 = k; l.said = 1; } }); if (z0 >= 0 && rest[z0 + 1]) rest[z0 + 1].torn = 1;
      pools.forEach(function (ls) { loose(p, ls).forEach(function (R) { apart(R).forEach(function (q) { reg.push(q); }); }); });
      reg.sort(function (a, b) { return Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.3 * Math.min(a.y1 - a.y0, b.y1 - b.y0) ? (p.rtl ? b.x0 - a.x0 : a.x0 - b.x0) : a.y0 - b.y0; });
      if (open && open.T && open.at === p.i - 1) known(open.T, reg, rest, p);
      reg.forEach(function (R) { R.dx = R.dx || 0; if (!R.ruled) R.cuts = cutsOf(p, R); });
      p.free = p.lines.filter(function (l) { return !l.edge && !l.ph.every(function (q) { return q.in; }) && !reg.some(function (R) { return !R.ruled && R.lines.some(function (q) { return Math.abs(q.y - l.y) < 0.5 && q.x1 > l.x0 && q.x0 < l.x1; }); }); });
      /* the address of the customer above the table, on this page as on the last one, does not belong to the table that goes on; nor does anything else above a table with the same heads */
      reg.forEach(function (R) { R.said = R.lines.length > 14 ? '' : mask((R.ruled ? R.bands.reduce(function (a, b) { return a.concat(b.lines); }, []) : R.lines).map(plain).join('|')); });
      var skip = 0; if (open && open.T && open.at === p.i - 1) {
        while (skip < 3 && skip < reg.length - 1 && /[^\s\d#|.,:]{3}/.test(reg[skip].said) && open.said.some(function (o) { return o.s === reg[skip].said && Math.abs(o.y - reg[skip].y0) < 3; })) skip++;
        var h = headKey(open.T.parts[0]), at = h && !/^[\d#]*$/.test(h) ? reg.slice(0, 4).findIndex(function (R) { return !R.known && headKey(R) === h; }) : -1; if (at > skip && !reg.slice(0, at).some(function (R) { return R.known; })) skip = at;
      }
      reg.forEach(function (R, k) {
        var T = k >= skip && open && open.at === p.i - 1 && open.T, above = p.free.filter(function (l) { return l.y < R.y0 && !l.said; }).length;
        if (T && k < 4 && renamed(T, R, P)) { T = null; if (R.known) R.dx = 0; }
        if (k === skip && T && (R.known || goesOn(T, R, open.below < 3 && above < 3))) { if (R.pre && R.pre.length) { R.lines = R.pre.concat(R.lines); R.y0 = R.lines[0].y0; } T.parts.push(R); return; }
        /* several tables on the next page: one of them may still be the one with the same heads */
        if (k && T && k < 4 && last(T.parts).page === p.i - 1 && headKey(R) === headKey(T.parts[0]) && goesOn(T, R, false)) { T.parts.push(R); return; }
        out.push({ parts: [R], xs: R.xs.slice(), ruled: !!R.ruled, rtl: !!p.rtl });
      });
      if (reg.length) { var z = last(reg), Z = out.filter(function (T) { return last(T.parts) === z; })[0]; open = { T: Z, at: p.i, below: p.free.filter(function (l) { return l.y > z.y1; }).length, said: reg.map(function (R) { return { s: R.said, y: R.y0 }; }), top: p.lines.filter(function (l) { return l.y < Z.parts[Z.parts.length - 1].y0 && /[^\s\d.,:]{3}/.test(plain(l)); }).map(function (l) { return { s: mask(plain(l)), y: l.y }; }) }; } else open = null;
    });
    out.forEach(build); return out.filter(function (T) { return T.rows.length > 1 && T.cols.length > 1; });
  }

  /* before the person moves the column lines: empty columns go, from now on the lines count and nothing else */
  function edit(T) { if (T.edited) return T; T.xs = bounds(T); T.edited = T.moved = true; return build(T); }
  /* the column lines that are seen: those of empty columns are not */
  function bounds(T) { if (T.edited) return T.xs; var xs = [T.xs[0]]; T.cols.forEach(function (c, i) { if (i) { while (c > 0 && T.signs[c - 1]) c--; xs.push(T.xs[c]); } }); xs.push(last(T.xs)); return xs; }
  /* a page on which nothing was found, or something else than wanted: all its lines are rows */
  function whole(p) {
    var ls = linesOf(p.ph.concat([])).filter(function (l) { return !l.edge; }); if (!ls.length) return null;
    ls.forEach(function (l) { l.ph = l.ph.map(function (q) { var o = {}; for (var k in q) o[k] = q[k]; o.c0 = o.c1 = undefined; return o; }); });
    var C = columns(ls), x0 = Math.min.apply(null, ls.map(function (l) { return l.x0; })) - 2, x1 = Math.max.apply(null, ls.map(function (l) { return l.x1; })) + 2;
    var R = { page: p.i, dx: 0, x0: x0, x1: x1, y0: ls[0].y0, y1: last(ls).y1, lines: ls, cuts: [] }; R.cuts = cutsOf(p, R);
    return build({ parts: [R], xs: [x0].concat(C ? C.xs : [], [x1]), rtl: !!p.rtl, single: true, edited: true, made: true });
  }

  window.TABLES = { find: find, build: build, whole: whole, edit: edit, bounds: bounds, columns: columns, score: score, linesOf: linesOf, plain: plain };
})();
