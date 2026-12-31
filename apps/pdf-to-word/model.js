/* PDF to Word, step 3: pages -> a document as one would have typed it.
   MODEL.build(pages, opts) -> { sections: [{ w, h, m, cols, type, hdr, ftr, blocks }], base, heads, nums, notes }
     blocks: { t: 'p', runs, jc, ind, before, mult, head, num, tabs, ... } | { t: 'table', widths, rows } | { t: 'pic', ... }
   Lines become paragraphs again, words cut at a line end are joined, what stands on every page becomes a header or a footer. */
(function () {
  'use strict';
  var L = window.LETTERS, median = window.LAYOUT.median, style = window.LAYOUT.style;

  /* natural height of one line, as a share of the letter size, of the fonts we name in the Word file */
  var NAT = { 'Arial': 1.15, 'Arial Narrow': 1.147, 'Arial Black': 1.41, 'Times New Roman': 1.15, 'Calibri': 1.221, 'Cambria': 1.172, 'Courier New': 1.133, 'Georgia': 1.136, 'Verdana': 1.215, 'Tahoma': 1.207, 'Trebuchet MS': 1.161, 'Garamond': 1.125, 'Consolas': 1.171, 'Segoe UI': 1.33, 'Candara': 1.221, 'Constantia': 1.221, 'Corbel': 1.221,
    'Franklin Gothic Book': 1.134, 'Comic Sans MS': 1.394, 'Nirmala UI': 1.33, 'Mangal': 1.68, 'Kokila': 1.153, 'Aparajita': 1.182, 'Utsaah': 1.119, 'Latha': 1.66, 'Vrinda': 1.406, 'Shruti': 1.834, 'Raavi': 1.785, 'Kalinga': 1.582, 'Gautami': 1.906, 'Tunga': 1.77, 'Kartika': 1.426, 'Vijaya': 1.007, 'Book Antiqua': 1.243, 'Century Gothic': 1.226, 'Impact': 1.22, 'Aptos': 1.28 };
  /* Indian letters come from Nirmala UI when the font has none, and that one has taller lines */
  function nat(st, b) { var v = NAT[st.font] || 1.17; return b && b.ls && v < 1.33 && !/^(Kokila|Aparajita|Utsaah|Vijaya)$/.test(st.font) && indic(b) ? 1.33 : v; }
  function indic(b) { if (b.indic === undefined) b.indic = b.ls.some(function (l) { return L.isIndic(textOf(l)); }); return b.indic; }

  function quant(a, q) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.max(0, Math.min(b.length - 1, Math.round(q * (b.length - 1))))]; }
  function mode(map) { var k = null, n = -1; map.forEach(function (v, key) { if (v > n) { n = v; k = key; } }); return k; }
  function add(m, k, n) { m.set(k, (m.get(k) || 0) + n); }
  function textOf(l) { return l.parts.map(function (p) { return p.runs.map(function (r) { return r.s; }).join(''); }).join('\t'); }
  function eachLine(nodes, fn) { nodes.forEach(function (n) { if (n.t === 'lines') n.lines.forEach(fn); else if (n.t === 'cols') n.kids.forEach(function (k) { eachLine(k.nodes, fn); }); else if (n.t === 'table') n.cells.forEach(function (c) { eachLine(c.nodes, fn); }); }); }

  /* ---------------------------------------------------------------- signs at the beginning of a line */
  var BUL = /^[\u2022\u25CF\u25E6\u25CB\u25AA\u25A0\u25AB\u25A1\u2023\u2043\u27A2\u27A4\u2713\u2714\u2756\u25C6\u25C7\u2751\u00B7\u2219\uFFFDo*\u2013\u2014-]$/;
  function roman(s) { var v = { i: 1, v: 5, x: 10, l: 50, c: 100 }, n = 0; s = s.toLowerCase(); for (var i = 0; i < s.length; i++) { var a = v[s[i]], b = v[s[i + 1]] || 0; n += a < b ? -a : a; } return n; }
  function markOf(l) {
    var t = textOf(l), m = /^(\S+)([ \t]+)(\S)/.exec(t); if (!m) return null;
    var w = m[1], f = l.parts[0].runs[0], x;
    if (BUL.test(w)) {
      if (w === '\uFFFD' && !(f && f.st.bad && f.s.trim() === w)) return null;
      if ((w === '-' || w === '\u2013' || w === '\u2014' || w === '*' || w === 'o') && Math.abs(l.tx - (l.rtl ? l.x1 : l.x0)) < 0.55 * l.sz) return w === 'o' ? null : { k: 'b', ch: w, weak: 1, cut: w.length };
      return { k: 'b', ch: w === '\uFFFD' ? '\u2022' : w, cut: w.length };
    }
    if ((x = /^(\(?)(\d{1,3})([.)])$/.exec(w))) return { k: 'n', fmt: 'decimal', n: +x[2], pre: x[1], post: x[3], cut: w.length };
    if ((x = /^(\(?)([a-z]|[ivx]{2,5})([.)])$/.exec(w))) return /^[ivx]{2,}$/.test(x[2]) ? { k: 'n', fmt: 'lowerRoman', n: roman(x[2]), pre: x[1], post: x[3], cut: w.length } : { k: 'n', fmt: 'lowerLetter', n: x[2].charCodeAt(0) - 96, ch: x[2], pre: x[1], post: x[3], cut: w.length };
    if ((x = /^(\(?)([A-Z]|[IVX]{2,5})([.)])$/.exec(w))) return /^[IVX]{2,}$/.test(x[2]) ? { k: 'n', fmt: 'upperRoman', n: roman(x[2]), pre: x[1], post: x[3], cut: w.length } : (x[1] || x[3] === ')' || Math.abs(l.tx - l.x0) > 1.1 * l.sz) ? { k: 'n', fmt: 'upperLetter', n: x[2].charCodeAt(0) - 64, ch: x[2], pre: x[1], post: x[3], cut: w.length } : null;
    if (/^\(?(\d{1,2}(\.\d{1,2}){1,4}\.?|[\u0966-\u096F\u09E6-\u09EF\u0A66-\u0A6F\u0AE6-\u0AEF\u0B66-\u0B6F\u0BE6-\u0BEF\u0C66-\u0C6F\u0CE6-\u0CEF\u0D66-\u0D6F]{1,2}[.)]|\u0915\.|\u0916\.|\([^()\s]{1,3}\)|[\u0600-\u06FF]{1,2}[.)]|(Q|q)\.?\s?\d{1,3}[.)]?)$/.test(w) && w.length < 9) return { k: 't', cut: 0 };
    return null;
  }

  /* ---------------------------------------------------------------- lines -> paragraphs */
  function whole(l) {                              /* the style that nearly the whole line has */
    var m = new Map(), n = 0; l.parts.forEach(function (p) { p.runs.forEach(function (r) { var k = r.s.replace(/\s/g, '').length; n += k; add(m, r.st, k); }); });
    var s = mode(m); return { st: s, share: n ? m.get(s) / n : 1, bold: n > 0 && Array.from(m.keys()).every(function (x) { return x.b || !m.get(x); }) };
  }
  function normal(ctx, sz, rtl) { var k = ctx.pitch.get(Math.round(sz)); return k || (ctx.k || (rtl ? 1.75 : 1.32)) * sz; }

  function paras(lines, reg, ctx, pg) {
    var out = [], p = null, i, W = reg.x1 - reg.x0, mid = (reg.x0 + reg.x1) / 2;
    lines.forEach(function (l) { l.t = textOf(l); l.m = markOf(l); l.f = whole(l); });
    /* a block that is narrower than the column: its own right edge */
    var edge = lines.map(function (l) { return l.rtl ? reg.x0 : reg.x1; });
    for (i = 0; i < lines.length;) {
      var j = i; while (j + 1 < lines.length && lines[j + 1].rtl === lines[i].rtl && Math.abs(lines[j + 1].sz - lines[i].sz) < 0.6 && lines[j + 1].y - lines[j].y < 1.25 * normal(ctx, lines[i].sz, lines[i].rtl) && lines[j + 1].y > lines[j].y && lines[j + 1].parts.length === 1) j++;
      if (j - i >= 2) {
        var R = lines[i].rtl ? Math.min.apply(null, lines.slice(i, j + 1).map(function (l) { return l.x0; })) : Math.max.apply(null, lines.slice(i, j + 1).map(function (l) { return l.x1; })), hit = 0, words = 0;
        for (var q = i; q < j; q++) { words += lines[q].t.split(' ').length; if (Math.abs(R - (lines[q].rtl ? lines[q].x0 : lines[q].x1)) < lines[q + 1].fw + 0.3 * lines[q].sz) hit++; }
        if ((j - i > 2 ? hit >= 0.8 * (j - i) && words >= 4.5 * (j - i) : hit === 2 && words >= 14) && Math.abs(R - (lines[i].rtl ? reg.x0 : reg.x1)) > 1.5 * lines[i].sz) for (q = i; q <= j; q++) edge[q] = R;
      }
      i = j + 1;
    }
    /* short things below each other (phone, e-mail, town): not one sentence */
    var item = lines.map(function () { return 0; });
    if (!reg.cell) for (i = 0; i < lines.length; i = j + 1) {
      j = i; while (j + 1 < lines.length && Math.abs(lines[j + 1].sz - lines[i].sz) < 0.6 && lines[j + 1].y > lines[j].y && lines[j + 1].y - lines[j].y < 1.25 * normal(ctx, lines[i].sz, lines[i].rtl)) j++;
      var nw = 0; for (q = i; q <= j; q++) nw += lines[q].t.split(' ').length;
      if (j > i && nw < 3 * (j - i + 1) && !(ctx.base && lines[i].sz > 1.15 * ctx.base.size) && !lines[i].f.bold) for (q = i; q <= j; q++) item[q] = 1;
    }
    /* a block at the right side (the address of a letter): its lines do not flow into each other */
    var side = lines.map(function () { return 0; });
    for (i = 0; i < lines.length;) {
      j = i; while (j < lines.length && atEnd(lines[j]) && (j === i || (lines[j].y > lines[j - 1].y && lines[j].y - lines[j - 1].y < 2.4 * lines[j].sz))) j++;
      if (j - i > 1) {
        var xs = lines.slice(i, j).map(function (l) { return l.rtl ? l.x1 : l.x0; }), rest = xs.slice(1), nxt = lines[j], goes = nxt && nxt.y - lines[j - 1].y < 1.6 * nxt.sz && (nxt.rtl ? reg.x1 - nxt.x1 : nxt.x0 - reg.x0) > 0.12 * W;
        if (Math.max.apply(null, rest) - Math.min.apply(null, rest) > 3 || (!goes && Math.max.apply(null, xs) - Math.min.apply(null, xs) > 3)) for (q = i; q < j; q++) side[q] = 1;
      }
      i = Math.max(j, i + 1);
    }
    function atEnd(l) { return l.parts.length === 1 && !l.turned && (l.rtl ? l.x0 - reg.x0 : reg.x1 - l.x1) < 2.5 && (l.rtl ? reg.x1 - l.x1 : l.x0 - reg.x0) > 0.12 * W; }
    function centred(l) { return Math.abs((l.x0 + l.x1) / 2 - mid) < Math.max(2.5, 0.012 * W) && l.x0 - reg.x0 > 0.03 * W + 4; }
    function full(l, next, e) {                    /* would the first word of the next line have fitted into this one? */
      var need = next.fw + 0.22 * l.sz, room = centred(l) && centred(next) ? W - (l.x1 - l.x0) : l.rtl ? l.x0 - e : e - l.x1;
      if (/[-\u2010]$/.test(l.t)) { var h = next.fw; if (room < h + 0.2 * l.sz) return true; }
      if (/^[a-z]/.test(next.t) && /[a-z,]$/.test(l.t) && room < 0.16 * W && l.t.split(' ').length > 6 && !l.m === !next.m) return true;
      return room < need - 0.35;
    }
    for (i = 0; i < lines.length; i++) {
      var l = lines[i], a = p && p.last, join = false;
      if (a && !l.turned && !l.form && !a.form && !(side[i] && side[i - 1]) && !(item[i] && item[i - 1] && /^[A-Z0-9+(]|@|^www\.|^http/.test(l.t) && !/[,&(-]$/.test(a.t))) {
        var d = l.y - a.y, lim = p.n > 1 ? p.pitch * 1.14 + 0.8 : normal(ctx, l.sz, l.rtl) * 1.2 + 0.8;
        join = a.rtl === l.rtl && a.parts.length === 1 && l.parts.length === 1 && d > 0.55 * l.sz && d < lim && Math.abs(a.sz - l.sz) < 0.09 * l.sz + 0.1 && full(a, l, edge[i - 1]) && !(l.m && !l.m.weak && (l.m.k !== 't' || p.mark)) && !(l.m && l.m.weak && p.mark);
        if (join && a.f.bold !== l.f.bold && (a.f.share > 0.97 && l.f.share > 0.97) && (p.n === 1 || p.bold) && a.f.bold && !/[,(-]$/.test(a.t)) join = false;
        if (join && a.f.st && l.f.st && a.f.st.c !== l.f.st.c && a.f.share > 0.97 && l.f.share > 0.97 && p.n === 1 && a.f.st.b !== l.f.st.b) join = false;
        if (join && !centred(l)) {
          var in1 = l.rtl ? reg.x1 - l.x1 : l.x0 - reg.x0, in0 = l.rtl ? reg.x1 - a.x1 : a.x0 - reg.x0, step = in1 - in0, nx = lines[i + 1];
          if (p.mark) { var hang = l.rtl ? reg.x1 - p.first.tx : p.first.tx - reg.x0; if (p.n === 1 && step < -4) join = false; else if (p.n > 1 && Math.abs(step) > 0.8 * l.sz && Math.abs(in1 - hang) > 4) join = false; }
          else if (p.n > 1 && step > 0.8 * l.sz && !centred(a)) join = false;                        /* the next paragraph begins further in */
          else if (p.n === 1 && step > 0.8 * l.sz && nx && nx.y - l.y < lim && (l.rtl ? reg.x1 - nx.x1 : nx.x0 - reg.x0) < in1 - 0.8 * l.sz) join = false;
          else if (p.n > 1 && step < -0.8 * l.sz) join = false;
        }
      }
      if (join) { p.pitch = p.n === 1 ? l.y - a.y : (p.pitch * (p.n - 1) + l.y - a.y) / p.n; p.n++; p.ls.push(l); p.last = l; p.bold = p.bold && l.f.bold; }
      else { p = { t: 'p', pg: pg, side: side[i], ls: [l], first: l, last: l, n: 1, pitch: 0, mark: l.m, rtl: l.rtl, reg: reg, edge: edge[i], bold: l.f.bold }; out.push(p); }
      p.wide = Math.abs(edge[i] - (l.rtl ? l.x0 : l.x1));
    }
    out.forEach(function (q) { shape(q, reg, ctx); });
    return out;
  }

  /* place, indents, tab stops and words of a paragraph */
  function shape(p, reg, ctx) {
    var ls = p.ls, W = reg.x1 - reg.x0, mid = (reg.x0 + reg.x1) / 2, a = ls[0], rtl = p.rtl;
    function near(l) { return rtl ? reg.x1 - l.x1 : l.x0 - reg.x0; }
    function far(l) { return rtl ? l.x0 - reg.x0 : reg.x1 - l.x1; }
    p.sz = Math.max.apply(null, ls.map(function (l) { return l.sz; })); p.y0 = a.y - 0.8 * a.sz; p.y1 = p.last.y + 0.22 * p.last.sz; p.f = whole(a); p.st = p.f.st;
    if (ls.length > 1) { var m = new Map(); ls.forEach(function (l) { l.parts.forEach(function (q) { q.runs.forEach(function (r) { add(m, r.st, r.s.length); }); }); }); p.st = mode(m); }
    var single = ls.length === 1, cen = ls.every(function (l) { return Math.abs((l.x0 + l.x1) / 2 - mid) < Math.max(3, 0.014 * W); });
    var body = single ? near(a) : Math.min.apply(null, ls.slice(1).map(near)), one = near(a), R = Math.min.apply(null, ls.map(far));
    p.jc = '';
    if (a.turned) { p.ind = { l: 0, f: 0, r: 0 }; p.tabs = []; }
    else {
      if (a.parts.length === 1 && !p.mark) {
        var spread = Math.max.apply(null, ls.map(near)) - Math.min.apply(null, ls.map(near));
        if (cen && near(a) > 0.03 * W + 5 && (single || spread > 3)) p.jc = 'center';
        else if (p.side || single ? far(a) < 2.5 && (p.side || near(a) > 0.3 * W) : spread > 6 && ls.every(function (l) { return far(l) < 2.5; }) && near(a) > 0.12 * W) p.jc = 'right';
      }
      if (!p.jc && !single && (p.n > 2 || a.f.share)) {
        var ends = ls.slice(0, -1).map(function (l) { return rtl ? l.x0 : l.x1; }), lo = Math.min.apply(null, ends), hi = Math.max.apply(null, ends);
        if (hi - lo < 1.6 && (ends.length > 2 || (ends.length > 0 && Math.abs((rtl ? lo : hi) - (rtl ? reg.x0 : reg.x1)) < 2.5))) p.jc = 'both';
      }
      var ind = { l: 0, f: 0, r: 0 };
      if (p.jc !== 'center' && p.jc !== 'right') {
        if (p.mark) { var tx = rtl ? reg.x1 - a.tx : a.tx - reg.x0; ind.l = single || Math.abs(body - tx) < 5 ? tx : body; ind.f = one - ind.l; if (ind.f > 0) { ind.f = one - body; ind.l = body; } }
        else { ind.l = body; ind.f = one - body; }
        if (Math.abs(ind.l) < 1.6) ind.l = 0; if (Math.abs(ind.f) < 1.6) ind.f = 0;
        if (ls.length > 2 && p.edge !== (rtl ? reg.x0 : reg.x1)) ind.r = Math.max(0, Math.abs(p.edge - (rtl ? reg.x0 : reg.x1)) - 1);
      } else if (p.jc === 'right') { /* a block at the right side keeps its place through the alignment alone */ }
      p.ind = ind; p.tabs = [];
    }
    /* the words */
    var runs = [];
    ls.forEach(function (l, n) {
      if (n) glueLine(runs, l, ctx);
      l.parts.forEach(function (q, k) {
        if (k) { runs.push({ tab: 1, st: q.runs[0].st }); }
        if (k && !a.turned) { var toEnd = far(l) < 3.5 && k === l.parts.length - 1, at = rtl ? reg.x1 - q.x1 : q.x0 - reg.x0; if (toEnd) p.tabs.push({ k: 'right', x: rtl ? reg.x1 - q.x0 : q.x1 - reg.x0 }); else if (k === 1 && l.parts.length === 3 && Math.abs((q.x0 + q.x1) / 2 - mid) < 4) p.tabs.push({ k: 'center', x: (rtl ? reg.x1 - (q.x0 + q.x1) / 2 : (q.x0 + q.x1) / 2 - reg.x0) }); else p.tabs.push({ k: 'left', x: at }); }
        q.runs.forEach(function (r) { runs.push({ s: r.s, st: r.st }); });
      });
    });
    p.runs = leader(merge(runs), p, reg);
    p.wideEnd = p.wide;
    return p;
  }
  function merge(runs) {
    var out = [];
    runs.forEach(function (r) { var o = out[out.length - 1]; if (r.s === '') return; if (o && o.s && r.s && o.st === r.st) o.s += r.s; else out.push(r.s ? { s: r.s, st: r.st } : r); });
    return out;
  }
  function plain(runs) { return runs.map(function (r) { return r.tab ? '\t' : r.br ? '\n' : r.s || ''; }).join(''); }
  /* the beginning of a new line comes to the text before it */
  function glueLine(runs, l, ctx) {
    var last = runs[runs.length - 1], next = l.parts[0].runs[0]; if (!last || !last.s) return;
    var end = /(\S*?)([-\u2010])$/.exec(last.s), start = /^[\p{L}\p{M}]+/u.exec(l.t);
    if (end && start && end[1] && /\p{L}$/u.test(end[1])) {
      var whole2 = plain(runs), w1 = /([\p{L}\p{M}]+)[-\u2010]$/u.exec(whole2), first = w1 ? w1[1].toLowerCase() : '', second = start[0].toLowerCase(), up = start[0] !== second;
      var both = ctx.words.has(first + second), dash = ctx.words.has(first + '-' + second), parts = first.length > 2 && second.length > 2 && ctx.words.has(first) && ctx.words.has(second);
      if (both || (!dash && !parts && !up && !/^(self|well|non|half|cross|semi|anti|ex|co|post|pre|multi|long|short|high|low|full|part|on|off|so|mother|father|sister|brother|vice|by)$/.test(first))) { last.s = last.s.slice(0, -1); ctx.cut++; }
      return;
    }
    if (/[-\u2010\u2013\/]$/.test(last.s) && !/\s[-\u2010\u2013\/]$/.test(last.s)) return;
    if (/[\u3040-\u9FFF\uFF00-\uFFEF]$/.test(last.s) && /^[\u3040-\u9FFF\uFF00-\uFFEF]/.test(next.s)) return;
    if (!/\s$/.test(last.s) && !/^\s/.test(next.s)) last.s += ' ';
  }
  /* Contents ........ 12 */
  function leader(runs, p, reg) {
    var t = plain(runs), m = /[ \t]*(\.{5,}|(?:\. ){4,}\.?|\u2026{3,}|_{8,}(?=[ \t]*\d{1,4}$))[ \t]*(?=\S{1,8}$)/.exec(t); if (!m || p.ls.length > 1) return runs;
    var from = m.index, to = from + m[0].length, out = [], at = 0, l = p.ls[0], done = false;
    runs.forEach(function (r) {
      var len = r.s ? r.s.length : 1, a = at, b = at + len; at = b;
      if (b <= from || a >= to) { out.push(r); return; }
      if (r.s && a < from) out.push({ s: r.s.slice(0, from - a), st: r.st });
      if (!done) { out.push({ tab: 1, st: r.st }); done = true; }
      if (r.s && b > to) out.push({ s: r.s.slice(to - a), st: r.st });
    });
    p.tabs = p.tabs.filter(function (t2) { return t2.x < (p.rtl ? reg.x1 - l.x0 : l.x1 - reg.x0) - 60 && t.slice(0, from).indexOf('\t') >= 0; });
    p.tabs.push({ k: 'right', x: p.rtl ? reg.x1 - l.x0 : l.x1 - reg.x0, lead: m[1][0] === '_' ? 'underscore' : 'dot' });
    return out;
  }

  /* ---------------------------------------------------------------- tables */
  /* where the columns of a table without lines begin: words keep their left edge, numbers their right edge and get room to the left */
  function places(xs, lo, hi, right, rtl) {
    var C = xs.length - 1, c;
    for (c = 1; c < C; c++) if (lo[c] < 1e9) { var most = hi[c - 1] > -1e9 ? hi[c - 1] : xs[c] - 6; xs[c] = rtl ? Math.min(lo[c] - 1, most + 3) : right[c - 1] ? Math.max(hi[c - 1] + 1, Math.min(hi[c - 1] + 3, lo[c] - 1)) : right[c] ? Math.max(most + 1, Math.min(lo[c] - 3, (most + lo[c]) / 2)) : Math.max(most + 1, lo[c] - 3); }
  }
  function table(T, reg, ctx, pg) {
    var C = T.xs.length - 1, Rn = T.ys.length - 1, n = 0, ar = 0;
    T.cells.forEach(function (q) { eachLine(q.nodes, function (l) { n++; if (l.rtl) ar++; }); });
    var rtl = ar > n / 2, xs = T.xs.slice(), pad = 5.4, padR = 5.4;
    if (!T.loose) T.cells.forEach(function (q) { eachLine(q.nodes, function (l) { pad = Math.min(pad, Math.max(0, l.x0 - q.x0 - 0.4)); padR = Math.min(padR, Math.max(0, q.x1 - l.x1 - 0.6)); }); });
    if (T.loose) {
      var lo = [], hi = [], r = [], c; for (c = 0; c < C; c++) { lo[c] = 1e9; hi[c] = -1e9; }
      T.cells.forEach(function (q) { eachLine(q.nodes, function (l) { lo[q.c] = Math.min(lo[q.c], l.x0); hi[q.c] = Math.max(hi[q.c], l.x1); }); });
      pad = padR = 1.6; var right = [];
      if (!rtl) for (c = 0; c < C; c++) { var ed = []; T.cells.forEach(function (q) { if (q.c === c && q.r) eachLine(q.nodes, function (l) { ed.push(l); }); }); if (ed.length > 1) { var z0 = ed.map(function (l) { return l.x0; }), z1 = ed.map(function (l) { return l.x1; }), d0 = Math.max.apply(null, z0) - Math.min.apply(null, z0), d1 = Math.max.apply(null, z1) - Math.min.apply(null, z1); right[c] = d1 < 1.6 && d0 > 2.5; } }
      places(xs, lo, hi, right, rtl);
      xs[0] = lo[0] < 1e9 ? lo[0] - 3 : xs[0]; xs[C] = Math.max(xs[C], hi[C - 1] + 3);
      if (T.wide) { xs[0] = Math.min(xs[0], T.wide[0]); xs[C] = Math.max(hi[C - 1] + 2, T.wide[1]); }
    }
    var t = { t: 'table', pg: pg, rtl: rtl, x0: xs[0], x1: xs[C], y0: T.y0, y1: T.y1, loose: !!T.loose, grid: T.grid, pad: pad, padR: padR, widths: [], rows: [], line: null, reg: reg };
    if (T.loose) { t.xs = xs; t.lo = lo; t.hi = hi; t.right = right; }
    for (var i = 0; i < C; i++) t.widths.push(xs[i + 1] - xs[i]);
    for (i = 0; i < Rn; i++) t.rows.push({ h: T.ys[i + 1] - T.ys[i], cells: [] });
    var L0 = (T.h || [])[0] || (T.v || [])[0]; t.line = { c: L0 ? L0.c : '000000', w: L0 ? Math.max(0.25, Math.min(3, median((T.h || []).concat(T.v || []).map(function (x) { return x.w; })))) : 0.5 };
    T.cells.forEach(function (q) {
      var x0 = xs[q.c], x1 = xs[q.c + q.cs], gap = 1e9, gapR = 1e9; eachLine(q.nodes, function (l) { gap = Math.min(gap, l.x0 - x0); gapR = Math.min(gapR, x1 - l.x1); });
      var pd = q.bare ? 0 : Math.max(0, Math.min(pad, gap)), pr = q.bare ? 0 : Math.max(0, Math.min(padR, gapR)), R = { x0: x0 + pd, x1: x1 - pr, cell: 1 };
      var bl = blocks(q.nodes, R, ctx, pg), first = bl[0], last = bl[bl.length - 1], cell = { cs: q.cs, rs: q.rs, c: q.c, b: q.b, shade: q.shade, line: q.line, bare: q.bare, up: q.up, blocks: bl, va: '' };
      if (q.up) { bl.forEach(function (b) { if (b.t === 'p') b.jc = 'center'; }); cell.va = 'center'; first = null; }
      if (first && last) { var up = first.y0 - q.y0, down = q.y1 - last.y1; if (up > 0.25 * (first.sz || 10) && up + down > 0.7 * (first.sz || 10) && Math.abs(up - down) < 0.35 * (up + down) + 1.5) cell.va = 'center'; else if (up > 2.2 * (first.sz || 10) && down < 0.5 * up) cell.va = 'bottom'; }
      bl.forEach(function (b, k) { if (b.t === 'p') { if (!k) b.before = 0; } });
      /* the free space above the first line, when there is room for it below */
      if (first && first.t === 'p' && last && !cell.va && !q.bare && up > 0.25 * first.sz && down > 1.3 * up) first.before = Math.max(0, Math.min(14, first.first.y - q.y0 - 0.78 * (first.n > 1 && first.pitch ? first.pitch : normal(ctx, first.sz, first.rtl)) - 0.5));
      t.rows[q.r].cells.push(cell);
    });
    t.rows.forEach(function (r) { r.cells.sort(function (a, b) { return a.c - b.c; }); });
    if (rtl) { t.widths.reverse(); t.rows.forEach(function (r) { r.cells.reverse(); }); }
    /* one alignment per column: which edge do the lines of its cells share? */
    for (c = 0; c < C; c++) {
      var ls = [], cs = []; t.rows.forEach(function (r) { r.cells.forEach(function (q) { if (q.c === c && q.cs === 1) q.blocks.forEach(function (b) { if (b.t === 'p' && b.n === 1 && b.first.parts.length === 1 && !b.mark) { ls.push(b.first); cs.push([b, q]); } }); }); });
      if (ls.length < 3) continue;
      var body3 = ls.slice(1), sp = function (f, a) { var v = a.map(f); return Math.max.apply(null, v) - Math.min.apply(null, v); }, use = body3.length > 2 ? body3 : ls;
      var e0 = sp(function (l) { return l.x0; }, use), e1 = sp(function (l) { return l.x1; }, use), em = sp(function (l) { return (l.x0 + l.x1) / 2; }, use), al = null;
      if (e0 < 1.6 && e1 < 1.6) { var gl = median(cs.map(function (q) { return q[0].first.x0 - q[0].reg.x0; })), gr = median(cs.map(function (q) { return q[0].reg.x1 - q[0].first.x1; })); al = Math.abs(gl - gr) < 3 && gl > 4 ? 'center' : gr < 3 && gl > 5 ? (rtl ? 'left' : 'right') : rtl && gl < 3 && gr > 5 ? 'right' : 'left'; }
      else if (e1 < 1.6 && e0 > 2.5) al = rtl ? 'left' : 'right'; else if (e0 < 1.6 && e1 > 2.5) al = rtl ? 'right' : 'left'; else if (em < 1.6) al = 'center';
      if (!al) continue;
      var to = use.reduce(function (v, l) { return v + (al === 'center' ? (l.x0 + l.x1) / 2 : (al === 'right') !== !!rtl ? l.x1 : l.x0); }, 0) / use.length;
      cs.forEach(function (q) { var l = q[0].first, at = al === 'center' ? (l.x0 + l.x1) / 2 : (al === 'right') !== !!rtl ? l.x1 : l.x0; if (Math.abs(at - to) < 2) { q[0].jc = al === 'left' ? '' : al; if (al !== 'left') q[0].ind = { l: 0, f: 0, r: T.wide && al === 'right' && q[0].reg.x1 - at > 2.5 ? q[0].reg.x1 - at : 0 }; else if (!rtl && q[0].ind.l < 3) q[0].ind.l = 0; } });
    }
    return t;
  }

  /* ---------------------------------------------------------------- one column of a page */
  function blocks(nodes, reg, ctx, pg) {
    var out = [];
    nodes.forEach(function (n) {
      if (n.t === 'lines') { paras(n.lines, reg, ctx, pg).forEach(function (p) { out.push(p); }); }
      else if (n.t === 'table' && n.grid && ctx.clean) n.cells.forEach(function (q) { blocks(q.nodes, { x0: q.x0, x1: q.x1, cell: reg.cell }, ctx, pg).forEach(function (b) { b.shift = q.x0 - reg.x0; out.push(b); }); });
      else if (n.t === 'table') out.push(table(n, reg, ctx, pg));
      else if (n.t === 'pic') out.push({ t: 'pic', pg: pg, x0: n.x0, x1: n.x1, y0: n.y0, y1: n.y1, id: n.id, alt: n.alt || '', beside: n.beside && !reg.cell, reg: reg, crop: n.crop });
      else if (n.t === 'cols') { if (!reg.cell) ctx.nested = 1; n.kids.forEach(function (k) { blocks(k.nodes, { x0: k.x0, x1: k.x1, cell: reg.cell }, ctx, pg).forEach(function (b) { b.shift = k.x0 - reg.x0; out.push(b); }); }); }
    });
    gaps(out, null, ctx);
    return out;
  }
  function gaps(list, top, ctx) {
    var prev = null;
    list.forEach(function (b) {
      if (b.t === 'p') { b.mult = b.n > 1 && b.pitch ? b.pitch / (nat(b.st, b) * b.st.size) : 0; if (b.n > 1) add(ctx.mults, Math.round(b.sz) + '|' + b.st.font + '|' + Math.round(b.mult * 20) / 20, b.n); }
      if (prev) between(prev, b, ctx); else b.before = 0;
      if (!(b.t === 'pic' && b.beside)) prev = b;
    });
  }
  function between(prev, b, ctx) {                 /* the free space above b */
    function high(p) { return p.n > 1 && p.pitch ? p.pitch : ctx.base && p.sz > 1.3 * ctx.base.size ? nat(p.st, p) * p.sz : normal(ctx, p.sz, p.rtl); }
    if (b.t === 'p' && prev.t === 'p') { b.before = b.first.y - prev.last.y - (0.78 * high(b) + 0.22 * high(prev)); b.close = b.n === 1 && b.before < -0.4 ? Math.max(0.6, 1 + b.before / high(b)) : 0; }
    else if (b.t === 'p') b.before = b.first.y - 0.78 * high(b) - prev.y1;
    else b.before = b.y0 - (prev.t === 'p' ? prev.last.y + 0.22 * high(prev) : prev.y1);
    b.before = b.before > 0.8 ? Math.min(b.before, 260) : 0;
  }

  /* ---------------------------------------------------------------- headers and footers */
  var DIG = /[0-9\u0966-\u096F\u06F0-\u06F9]+/g;
  function num(s) { var n = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); n = n * 10 + (c < 58 ? c - 48 : c >= 0x6F0 ? c - 0x6F0 : c - 0x966); } return n; }
  function edges(pages) {
    var N = pages.length, seen = { t: new Map(), b: new Map() }, zs = new Map(), bz;
    pages.forEach(function (p) { eachLine(p.nodes, function (l) { add(zs, Math.round(l.sz), textOf(l).length); }); }); bz = mode(zs) || 11;
    var steps = [];
    pages.forEach(function (p, i) {
      var ls = []; p.nodes.forEach(function (n) { if (n.t === 'lines') n.lines.forEach(function (l) { if (!l.turned) ls.push(l); }); });
      ls.sort(function (a, b) { return a.y - b.y; }); p.all = ls; ls.forEach(function (l, e) { if (e && l.y - ls[e - 1].y > 0.5 * l.sz) steps.push(l.y - ls[e - 1].y); });
      p.top = ls.filter(function (l) { return l.y < 0.17 * p.h; }).slice(0, 4); p.bot = ls.filter(function (l) { return l.y > 0.85 * p.h; }).slice(-4).reverse();
      ['top', 'bot'].forEach(function (z) { p[z].forEach(function (l) { var t = textOf(l).replace(/\s+/g, ' ').trim(), k = t.replace(DIG, '#'); l.k = k; l.d = t.match(DIG) || []; var m = seen[z[0]], a = m.get(k); if (!a) m.set(k, a = []); a.push({ i: i, y: l.y, l: l, h: p.h }); }); });
    });
    steps = steps.sort(function (a, b) { return a - b; })[steps.length >> 1] || 0;
    ['t', 'b'].forEach(function (z) {
      seen[z].forEach(function (a) {
        /* at the same height */
        function at(x) { return z === 'b' ? x.h - x.y : x.y; }
        var g = []; a.forEach(function (x) { var hit = g.filter(function (q) { var d = Math.abs(at(q[0]) - at(x)); return d < 3.5 || (d < 15 && Math.abs(at(q[q.length - 1]) - at(x)) < 1.5); })[0];          /* some programs let it creep by a point a page */ if (hit) hit.push(x); else g.push([x]); });
        g.forEach(function (q) {
          var n = q.length, zone = z === 'b' ? (q[0].h - q[0].y) / q[0].h : q[0].y / q[0].h;
          if (n < 2 || (n < 3 && (N > 3 || zone > 0.11))) return;
          var span = q[n - 1].i - q[0].i + 1; if (n < 0.4 * span) return;
          /* numbers that change must count the pages */
          var D = q[0].l.d.length, kinds = [];
          for (var d = 0; d < D; d++) { var v = q.map(function (x) { return num(x.l.d[d]); }); if (v.every(function (x) { return x === v[0]; })) kinds.push(v[0] === N && d > 0 ? 'N' : 'c'); else if (v.every(function (x, e) { return x - q[e].i === v[0] - q[0].i; })) kinds.push('P'); else return; }
          if (kinds.indexOf('P') >= 0 && q[0].l.sz > 1.15 * bz && /[^#\s]{4}/.test(q[0].l.k)) return;                  /* "Chapter 7" on page 7 is a heading */
          q.forEach(function (x) { x.l.rep = { kinds: kinds, off: D ? num(x.l.d[Math.max(0, kinds.indexOf('P'))]) - x.i : 0 }; });
        });
      });
    });
    pages.forEach(function (p) {
      p.hdr = []; p.ftr = [];
      for (var i = 0; i < p.top.length && p.top[i].rep; i++) p.hdr.push(p.top[i]);
      while (p.hdr.length && !apart(p.hdr[p.hdr.length - 1], p.all[p.hdr.length], p)) p.hdr.pop();
      for (i = 0; i < p.bot.length && p.bot[i].rep; i++) if (p.hdr.indexOf(p.bot[i]) < 0) p.ftr.unshift(p.bot[i]);
      while (p.ftr.length && !apart(p.ftr[0], p.all[p.all.length - p.ftr.length - 1], p)) p.ftr.shift();
      if (p.hdr.length || p.ftr.length) p.nodes.forEach(function (n) { if (n.t === 'lines') n.lines = n.lines.filter(function (l) { return p.hdr.indexOf(l) < 0 && p.ftr.indexOf(l) < 0; }); });
      p.nodes = p.nodes.filter(function (n) { return n.t !== 'lines' || n.lines.length; });
      p.hk = p.hdr.map(sig).join('\n'); p.fk = p.ftr.map(sig).join('\n');
    });
    /* three letters that all begin with "To, The Manager": that is their text. A header stands in the margin, away from the text, or looks different, or counts the pages. */
    function apart(l, next, p) {
      if (l.rep.kinds.indexOf('P') >= 0 || l.sz < 0.93 * bz) return true;
      var d = Math.min(l.y, p.h - l.y); if (d > 0.1 * p.h) return false;
      return !next || Math.abs(next.y - l.y) > Math.max(1.9 * Math.max(l.sz, next.sz), 1.4 * steps);
    }
    function sig(l) { var i = 0; return l.k.replace(/#/g, function () { var k = l.rep.kinds[i]; return k === 'c' ? l.d[i++] : (i++, '#'); }); }
  }
  /* repeated pictures (a logo on every page) */
  function samePics(pages) {
    var by = new Map(), N = pages.length; if (N < 3) return;
    pages.forEach(function (p, i) { p.nodes.concat(p.back).forEach(function (n) { if (n.t !== 'pic' || n.id === undefined) return; var k = n.id + '|' + Math.round(n.x0 / 3) + '|' + Math.round(n.y0 / 3), a = by.get(k); if (!a) by.set(k, a = []); a.push(i); }); });
    by.forEach(function (a, k) { if (a.length < 3 || a.length < 0.6 * N) return; pages.forEach(function (p) { p.nodes = p.nodes.filter(test); p.back = p.back.filter(test); function test(n) { if (n.t === 'pic' && n.id !== undefined && n.id + '|' + Math.round(n.x0 / 3) + '|' + Math.round(n.y0 / 3) === k) { (p.hpics = p.hpics || []).push(n); return false; } return true; } }); });
  }
  function edgeBlocks(lines, pics, reg, ctx, single) {
    var out = [];
    lines.forEach(function (l) {
      var q = paras([l], reg, ctx, -1)[0], i = 0; q.edge = 1; q.mark = null;
      if (l.parts.length === 1) { var w = reg.x1 - reg.x0, c = (l.x0 + l.x1) / 2 - (reg.x0 + reg.x1) / 2; q.ind = { l: 0, f: 0, r: 0 }; q.jc = Math.abs(c) < 0.03 * w ? 'center' : Math.abs(reg.x1 - l.x1) < 6 && l.x0 - reg.x0 > 0.3 * w ? (l.rtl ? '' : 'right') : l.rtl && Math.abs(l.x0 - reg.x0) < 6 && reg.x1 - l.x1 > 0.3 * w ? 'right' : ''; if (!q.jc && Math.abs(l.x0 - reg.x0) > 3 && !l.rtl) q.ind.l = l.x0 - reg.x0; if (!q.jc && !l.rtl && l.x1 > reg.x1 + 1) { if (l.x0 - reg.x0 > 0.3 * w) { q.jc = 'right'; q.ind.l = 0; } q.ind.r = reg.x1 - l.x1 - (q.jc ? 0 : 2); } }
      var runs = [];
      q.runs.forEach(function (r) {
        if (!r.s) { runs.push(r); return; }
        var at = 0, m; DIG.lastIndex = 0; while ((m = DIG.exec(r.s))) { var k = l.rep.kinds[i++]; if (k === 'c' || !k) continue; if (m.index > at) runs.push({ s: r.s.slice(at, m.index), st: r.st }); runs.push({ field: k === 'P' ? 'PAGE' : 'NUMPAGES', st: r.st, s: m[0], hi: m[0].charCodeAt(0) > 255 }); at = m.index + m[0].length; }
        if (at < r.s.length) runs.push({ s: r.s.slice(at), st: r.st });
      });
      q.runs = runs; out.push(q);
    });
    gaps(out, null, ctx);
    (single || []).forEach(function (h) { var best = out[0]; out.forEach(function (p) { if (Math.abs(p.last.y - h.y) < Math.abs(best.last.y - h.y)) best = p; }); if (best) best[h.y > best.last.y - 2 ? 'bb' : 'bt'] = { c: h.c, w: h.w }; });
    (pics || []).forEach(function (n) { var p = out[0]; if (!p) { p = { t: 'p', pg: -1, runs: [], ind: { l: 0, f: 0, r: 0 }, tabs: [], st: ctx.base, jc: '', sz: ctx.base.size, n: 1, before: 0 }; out.push(p); } (p.float = p.float || []).push({ id: n.id, x: n.x0, y: n.y0, w: n.x1 - n.x0, h: n.y1 - n.y0, page: 1, behind: n.back }); });
    return out;
  }

  /* ---------------------------------------------------------------- the whole document */
  function build(pages, opts) {
    opts = opts || {};
    var ctx = { pitch: new Map(), k: 0, words: new Set(), cut: 0, mults: new Map(), clean: !!opts.clean }, sizes = new Map(), N = pages.length, i;
    pages = pages.map(function (p) { var q = {}; for (var k in p) q[k] = p[k]; q.nodes = copy(p.nodes); q.back = (p.back || []).slice(); return q; });
    edges(pages); samePics(pages);
    /* DRAFT across the pages stays behind the text; on one page of many it becomes a line of text */
    var wm = new Map(), water = null; pages.forEach(function (p) { if (p.water) add(wm, p.water.slant.s, 1); }); wm.forEach(function (n, k) { if (n >= 0.5 * N) water = k; });
    pages.forEach(function (p) { if (!p.water) return; if (p.water.slant.s === water && !opts.clean) { if (typeof ctx.water !== 'object') ctx.water = p.water.slant; } else if (p.water.slant.s !== water) p.nodes.push({ t: 'lines', lines: [p.water], x0: 0, x1: p.w, turned: 1 }); });

    /* what most of the text looks like */
    var stm = new Map(), ks = [], bys = {}, every = [];
    pages.forEach(function (p) {
      eachLine(p.nodes, function (l) { l.parts.forEach(function (q) { q.runs.forEach(function (r) { add(stm, r.st, r.s.length); }); }); (textOf(l).toLowerCase().match(/[\p{L}\p{M}]+(?:-[\p{L}\p{M}]+)*(?!-$)/gu) || []).forEach(function (w) { ctx.words.add(w); if (w.indexOf('-') > 0) w.split('-').forEach(function (x) { ctx.words.add(x); }); }); });
      walk(p.nodes, function (n) { for (var j = 1; j < n.lines.length; j++) { var a = n.lines[j - 1], b = n.lines[j], d = b.y - a.y; if (Math.abs(a.sz - b.sz) < 0.4 && d > 0.8 * b.sz && d < 2.6 * b.sz) every.push(d / b.sz); if (Math.abs(a.sz - b.sz) < 0.4 && d > 0.8 * b.sz && d < 2.6 * b.sz && a.parts.length === 1 && b.parts.length === 1 && (a.rtl ? a.x0 - n.x0 : n.x1 - a.x1) < Math.max(b.fw + 0.25 * b.sz, 1)) { ks.push(d / b.sz); var s = Math.round(b.sz); (bys[s] = bys[s] || []).push(d); } } });
    });
    function walk(nodes, fn) { nodes.forEach(function (n) { if (n.t === 'lines') fn(n); else if (n.t === 'cols') n.kids.forEach(function (k) { walk(k.nodes, fn); }); }); }
    ctx.k = ks.length > 2 ? quant(ks, 0.35) : ks.length ? Math.min.apply(null, ks) : every.length > 2 ? Math.min(1.5, quant(every, 0.05)) : 0; Object.keys(bys).forEach(function (s) { if (bys[s].length > 3) ctx.pitch.set(+s, quant(bys[s], 0.35)); });
    var sizeCount = new Map(); stm.forEach(function (n, s) { if (!s.va) add(sizeCount, s.size, n); });
    var bodySize = mode(sizeCount) || 11, fam = new Map(), col = new Map(); stm.forEach(function (n, s) { if (s.size === bodySize) { add(fam, s.font, n); add(col, s.c, n); } });
    ctx.base = style({ font: mode(fam) || 'Arial', size: bodySize, c: mode(col) || '000000' });

    /* pages of one size in a row have the same margins */
    var groups = [], g = null;
    pages.forEach(function (p, n) { if (!g || Math.abs(g.w - p.w) > 2 || Math.abs(g.h - p.h) > 2) { g = { w: p.w, h: p.h, p: [] }; groups.push(g); } g.p.push(p); p.g = g; p.n = n; });
    groups.forEach(function (g) {
      var l = [], r = [], t = [], b = [];
      g.p.forEach(function (p) {
        var a = 1e9, z = -1e9, y0 = 1e9, y1 = -1e9;
        p.nodes.forEach(function (n) { bound(n, function (x0, x1, q0, q1, tab) { a = Math.min(a, x0); z = Math.max(z, x1); y0 = Math.min(y0, q0); y1 = Math.max(y1, q1); }); });
        if (a < 1e9) { l.push(a); r.push(z); t.push(y0); b.push(y1); p.y0 = y0; p.y1 = y1; }
      });
      if (!l.length) { l = [56]; r = [g.w - 56]; t = [56]; b = [g.h - 56]; }
      g.l = clamp(quant(l, 0.2), 12, 0.4 * g.w); g.r = clamp(quant(r, 0.8), 0.55 * g.w, g.w - 12); g.t = clamp(quant(t, 0.2), 14, 0.35 * g.h);
      if (g.p.length === 1 && l.length === 1) { g.l = clamp(l[0], 12, 0.4 * g.w); g.r = clamp(r[0], 0.55 * g.w, g.w - 12); if (g.w - g.r > g.l && g.w - g.r > 40) g.r = Math.max(g.r, g.w - Math.max(g.l, 40)); }
      else if (g.w - g.r > g.l * 1.6 && g.p.length < 3) g.r = g.w - g.l;
      /* everything stands in the middle (a certificate, an invitation): the widest line does not show the margin */
      if (g.p.length < 3 && Math.abs(g.l - (g.w - g.r)) < 8) { var inMid = 0, sum = 0, ws = []; g.p.forEach(function (p) { p.nodes.forEach(function (n) { if (n.t === 'lines') n.lines.forEach(function (l) { sum++; ws.push(l.x1 - l.x0); if (Math.abs((l.x0 + l.x1) / 2 - g.w / 2) < 4) inMid++; }); }); }); if (sum > 2 && inMid > 0.6 * sum && Math.max.apply(null, ws) - Math.min.apply(null, ws) > 20) { g.l = Math.max(24, 0.55 * g.l); g.r = g.w - g.l; } }
      g.b = Math.max(quant(b, 0.9), g.t + 60); if (g.p.length < 3) g.b = Math.max(g.b, g.h - Math.max(40, Math.min(g.t, 90)));
      var low = g.h - 16; g.p.forEach(function (p) { if (p.ftr.length) low = Math.min(low, p.ftr[0].y - 1.1 * p.ftr[0].sz); });
      g.b = pages.length === 1 ? Math.max(low, Math.min(g.b + 1, g.h - 10)) : Math.max(Math.min(g.b + 12, low), Math.min(g.b + 1, g.h - 10));       /* one page only: letters of another font may need a little more room */
    });
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function bound(n, fn) { if (n.t === 'lines') n.lines.forEach(function (l) { if (!l.turned) fn(l.x0, l.x1, l.y - 0.8 * l.sz, l.y + 0.22 * l.sz); }); else if (n.t === 'cols') n.kids.forEach(function (k) { k.nodes.forEach(function (q) { bound(q, fn); }); }); else if (n.t === 'table') fn(n.x0, n.x1, n.y0, n.y1); else if (n.t === 'pic' && n.x1 - n.x0 < 0.93 * g.w) fn(Math.max(n.x0, 20), Math.min(n.x1, g.w - 20), n.y0, n.y1); }

    /* pages -> sections with blocks */
    var secs = [], S = null, notes = { tables: 0, pics: 0, turned: 0, cols: 0, back: 0 };
    function section(p, cols, type) { S = { g: p.g, w: p.w, h: p.h, cols: cols, type: type, blocks: [], pages: [p.n], hk: p.hk, fk: p.fk, frame: p.frame }; secs.push(S); return S; }
    /* a line at the top of the pages whose words change (the name of the chapter): each of these pages begins anew */
    var tops = new Map();
    function top(p) { var n = p.nodes && p.nodes[0], l = n && n.t === 'lines' && n.lines[0]; if (!l || l.turned) return ''; var m = n.lines[1] || (p.nodes[1] && p.nodes[1].t === 'lines' && p.nodes[1].lines[0]); if (m && m.y - l.y < 2.2 * Math.max(l.sz, m.sz)) return ''; return Math.round(l.y / 2) + '|' + Math.round(l.sz * 2) + '|' + textOf(l).split('\t').length; }
    function title(p) { var n = p.nodes && p.nodes[0], l = n && n.t === 'lines' && n.lines[0]; return l && !l.turned && l.sz > 1.3 * ctx.base.size && l.y < 0.2 * p.h ? 'T' + Math.round(l.sz * 2) : ''; }
    pages.forEach(function (p) { var k = top(p); if (k) add(tops, k, 1); k = title(p); if (k) add(tops, k, 1); });
    var prevPage = null;
    pages.forEach(function (p) {
      var G = p.g, reg = { x0: G.l, x1: G.r }, fresh = true;
      if (!S || S.g !== G) section(p, null, 'nextPage');
      (p.back || []).forEach(function (n) { n.pend = 1; });
      if (!p.nodes.length) { S.pages.push(p.n); prevPage = p; return; }
      p.nodes.forEach(function (n, ni) {
        if (n.t === 'cols' && !opts.clean) {
          notes.cols++;
          var same = S.cols && S.cols.length === n.kids.length && S.cols.every(function (c, k) { return Math.abs(c.x0 - n.kids[k].x0) < 12 && Math.abs(c.x1 - n.kids[k].x1) < 40; });
          if (!same) { var had = S.blocks.length; section(p, n.kids.map(function (k) { return { x0: k.x0, x1: k.x1 }; }), fresh && had && early(prevPage, p, n) ? 'nextPage' : had || secs.length > 1 ? 'continuous' : 'nextPage'); if (!had && secs.length > 1 && !secs[secs.length - 2].blocks.length) { secs.splice(secs.length - 2, 1); S.type = 'nextPage'; } }
          else if (fresh && early(prevPage, p, n)) S.brk = 'page';
          var bottom = Math.max.apply(null, n.kids.map(function (k) { return bottomOf(k.nodes); }));
          n.kids.forEach(function (k, ki) {
            var b = blocks(k.nodes, { x0: S.cols[ki].x0, x1: Math.max(S.cols[ki].x1, k.x1) }, ctx, p.n), sole = !(k.nodes.length === 1 && k.nodes[0].t === 'lines');
            push(b, ki ? (bottomOf(n.kids[ki - 1].nodes) < bottom - 2.6 * ctx.base.size || sole || !similar(n.kids) ? 'col' : 'flow') : fresh ? 'page' : 'none', p, p.g.b - bottom > 5 * ctx.base.size);
          });
          fresh = false; return;
        }
        if (n.t === 'cols') {
          var like = similar(n.kids);
          n.kids.forEach(function (k, ki) { push(blocks(k.nodes, { x0: k.x0, x1: k.x1 }, ctx, p.n), ki ? (like ? 'flow' : 'part') : fresh ? 'page' : 'none', p); fresh = false; });
          return;
        }
        if (S.cols) section(p, null, fresh && early(prevPage, p, n) ? 'nextPage' : 'continuous');
        var bl = blocks([n], reg, ctx, p.n);
        push(bl, fresh ? 'page' : 'none', p); fresh = false;
      });
      if (S.pages.indexOf(p.n) < 0) S.pages.push(p.n);
      prevPage = p;
    });
    function similar(k) { var w = k.map(function (x) { return x.x1 - x.x0; }); return Math.max.apply(null, w) < 1.35 * Math.min.apply(null, w); }
    function bottomOf(nodes) { var y = 0; nodes.forEach(function (n) { bound(n, function (a, b, c, d) { y = Math.max(y, d); }); }); return y; }
    function early(a, b, n) {                      /* did page a end although the next thing would still have fitted? */
      if (!a || a.y1 === undefined || b.y0 === undefined || a.g !== b.g) return !!a && a.g === b.g && a.y1 === undefined;
      var sz = ctx.base.size, need = 3.4 * sz, f = n || b.nodes[0];
      if (f.t === 'lines' && f.lines[0]) { var big = f.lines[0].sz > 1.12 * sz || f.lines[0].f && f.lines[0].f.bold || whole(f.lines[0]).bold; need = big ? 6.5 * sz + 2 * f.lines[0].sz : 3.4 * sz; }
      else if (f.t === 'table') need = Math.min(200, (f.ys[2] || f.ys[1]) - f.ys[0]) + 2.4 * sz; else if (f.t === 'pic') need = f.y1 - f.y0 + 2 * sz;
      if (!n && (tops.get(top(b)) > 2 || tops.get(title(b)) > Math.max(2, 0.6 * pages.length))) return true;
      return a.g.b - a.y1 > need;
    }
    function push(bl, how, p, short) {
      if (!bl.length) return;
      var list = S.blocks, a = list[list.length - 1], b = bl[0];
      if (p.back) p.back.forEach(function (n) { if (n.pend && n.id !== undefined) { n.pend = 0; notes.back++; (bl[0].float = bl[0].float || []).push({ id: n.id, x: n.x0, y: n.y0, w: n.x1 - n.x0, h: n.y1 - n.y0, page: 1, behind: 1 }); } });
      if (S.brk) { b.pb = 1; S.brk = ''; }
      else if (a && how === 'page') {
        if (!S.cols && prevPage && early(prevPage, p)) { b.pb = 1; b.before = Math.max(0, p.y0 - p.g.t - (b.t === 'p' ? Math.max(0, 0.78 * nat(b.st, b) * b.sz - 0.8 * b.sz) : 0)); if (b.before < 6) b.before = 0; }
        else if (joinP(a, b, true)) bl.shift();
        else if (joinT(a, b)) bl.shift();
        else { b.before = 0; if (b.t === 'p') b.auto = 1; }
      } else if (a && how === 'col') b.cb = 1;
      else if (a && how === 'flow') { if (!(short && /[.!?\u0964\u06D4:]$/.test(a.last && a.last.t || '')) && joinP(a, b, false)) { bl.shift(); if (short) S.balance = 1; } else { b.before = 0; if (short && !S.balance) b.cb = 1; else if (b.t === 'p') b.auto = 1; } }
      else if (a && how === 'none') between(a, b, ctx);
      else if (!a && S.type === 'continuous') { var ps = secs[secs.length - 2], pb = ps && ps.blocks[ps.blocks.length - 1]; b.before = 0; if (pb && pb.pg === b.pg) { var keep = b.before; if (ps.cols) { S.gap = Math.max(0, Math.min(120, b.y0 - colEnd(p, ps))); } else { between(pb, b, ctx); S.gap = b.before; b.before = keep; } } }
      else if (!a && how === 'page') { b.before = Math.max(0, p.y0 - p.g.t - (b.t === 'p' ? Math.max(0, 0.78 * nat(b.st, b) * b.sz - 0.8 * b.sz) : 0)); if (b.before < 6) b.before = 0; }
      if (p.y1 !== undefined && p.g.b - p.y1 < 14) bl.forEach(function (x) { if (x.t === 'table') x.tight = 1; });          /* a full page: its rows must not grow by a hair */
      bl.forEach(function (x) { list.push(x); });
    }
    function colEnd(p, sec) { var y = 0; sec.blocks.forEach(function (q) { if (q.pg === p.n) y = Math.max(y, q.t === 'p' ? q.last.y + 0.22 * q.sz : q.y1); }); return y; }
    function joinP(a, b, page) {
      if (a.t !== 'p' || b.t !== 'p' || a.rtl !== b.rtl || a.last.parts.length > 1 || b.first.parts.length > 1 || Math.abs(a.sz - b.sz) > 0.6 || b.mark || a.jc === 'center' || b.jc === 'center' || a.first.turned || b.first.turned) return false;
      if (a.bold !== b.bold && a.f.share > 0.97 && b.f.share > 0.97) return false;
      if (a.last.f && a.last.f.st && b.first.f.st && a.last.f.st.size !== b.first.f.st.size) return false;
      if (a.wide > b.first.fw + 0.25 * a.sz) return false;
      if (/[.!?\u0964\u06D4:]["\u201D\u2019)]?$/.test(a.last.t) && (b.ind.f > 0.8 * a.sz && b.n > 1 || (a.n > 1 && a.wide > 1.6 && a.jc === 'both'))) return false;
      if (b.n > 1 && b.ind.f > 0.8 * b.sz) return false;
      if (!a.mark && Math.abs(b.ind.l - a.ind.l) > 5 && b.n > 1 && a.n > 1) return false;
      glueLine(a.runs, b.first, ctx); a.runs = merge(a.runs.concat(b.runs));
      a.n += b.n; if (!a.pitch) a.pitch = b.pitch; a.last = b.last; a.wide = b.wide; if (a.jc !== 'both' && b.jc === 'both') a.jc = 'both'; if (b.float) a.float = (a.float || []).concat(b.float);
      if (!a.mult) a.mult = b.mult; if (!a.first.m && a.ls.length === 1) { a.ind.f = a.ind.l + a.ind.f - b.ind.l; a.ind.l = b.ind.l; }
      return true;
    }
    function joinT(a, b) {
      if (a.t !== 'table' || b.t !== 'table' || a.grid || b.grid || a.rtl !== b.rtl || a.widths.length !== b.widths.length || !!a.loose !== !!b.loose) return false;
      var t = function (r) { return r.cells.map(function (c) { return c.blocks.map(function (q) { return q.runs ? plain(q.runs) : ''; }).join(' '); }).join('|').trim(); };
      var w = 0, v = 0, tol = a.loose ? t(a.rows[0]).length > 8 && t(a.rows[0]) === t(b.rows[0]) ? 1e9 : 26 : 4; for (var i = 0; i < a.widths.length; i++) { w += a.widths[i]; v += b.widths[i]; if (Math.abs(w - v) > tol) return false; }
      if (Math.abs(a.x0 - b.x0) > Math.min(tol, 26)) return false;
      var h = 0; while (h < 3 && h < a.rows.length - 1 && h < b.rows.length && t(a.rows[h]).length > 3 && t(a.rows[h]) === t(b.rows[h])) h++;
      if (h) { a.head = h; b.rows.splice(0, h); }
      if (a.loose && !h && a.rows.length < 4) return false;
      /* the columns keep their side: numbers that all have the same width do not show it by themselves */
      var side = {}; a.rows.slice(1).forEach(function (r) { r.cells.forEach(function (c) { var q = c.blocks[0]; if (c.cs === 1 && q && q.t === 'p') side[c.c] = side[c.c] === undefined || side[c.c] === q.jc ? q.jc : null; }); });
      b.rows.forEach(function (r) { r.cells.forEach(function (c) { if (c.cs === 1 && side[c.c]) c.blocks.forEach(function (q) { if (q.t === 'p' && !q.jc && q.n === 1) { q.jc = side[c.c]; q.ind = { l: 0, f: 0, r: 0 }; } }); }); });
      if (h && a.loose && b.rows[0] && !a.rows[Math.min(h + 1, a.rows.length - 1)].cells.some(function (c) { return c.b[0]; })) b.rows[0].cells.forEach(function (c) { c.b[0] = false; });
      if (a.lo && b.lo && !a.rtl) { for (i = 0; i < a.widths.length; i++) { a.lo[i] = Math.min(a.lo[i], b.lo[i]); a.hi[i] = Math.max(a.hi[i], b.hi[i]); a.right[i] = a.right[i] || b.right[i]; } places(a.xs, a.lo, a.hi, a.right, false); a.xs[0] = Math.min(a.xs[0], b.xs[0]); a.xs[a.xs.length - 1] = Math.max(a.xs[a.xs.length - 1], b.xs[b.xs.length - 1]); a.widths = a.widths.map(function (w2, k) { return a.xs[k + 1] - a.xs[k]; }); a.x0 = a.xs[0]; a.x1 = a.xs[a.xs.length - 1]; }
      if (b.rows[0]) b.rows[0].pg = b.pg; a.rows = a.rows.concat(b.rows); a.y1 = b.y1; return true;
    }

    /* columns that end in the middle of a page: a section after them makes Word fill them evenly */
    for (i = secs.length - 1; i >= 0; i--) if (secs[i].balance && !(secs[i + 1] && secs[i + 1].type === 'continuous')) { var A = secs[i], lp = A.pages[A.pages.length - 1]; secs.splice(i + 1, 0, { g: A.g, w: A.w, h: A.h, cols: null, type: 'continuous', blocks: [], pages: [lp], hk: A.hk, fk: A.fk }); }
    finish(secs, pages, ctx, opts, notes); notes.nested = ctx.nested || 0;
    var doc = { sections: secs, base: ctx.base, mult: ctx.mult, heads: ctx.heads, nums: ctx.nums, notes: notes, cut: ctx.cut, evenOdd: ctx.evenOdd, water: ctx.water || null };
    return doc;
  }
  function copy(nodes) { return nodes.map(function (n) { var o = {}; for (var k in n) o[k] = n[k]; if (n.lines) o.lines = n.lines.slice(); if (n.kids) o.kids = n.kids.map(function (k) { return { x0: k.x0, x1: k.x1, nodes: copy(k.nodes) }; }); return o; }); }

  /* ---------------------------------------------------------------- headings, lists, lines, headers */
  function all(secs, fn) { secs.forEach(function (s) { (function go(list, cell) { list.forEach(function (b, i) { fn(b, i, list, cell, s); if (b.t === 'table') b.rows.forEach(function (r) { r.cells.forEach(function (c) { go(c.blocks, c); }); }); }); })(s.blocks, null); }); }
  function finish(secs, pages, ctx, opts, notes) {
    var base = ctx.base, bs = base.size;
    /* line distance of the text */
    var much = 0; all(secs, function (b) { if (b.t === 'p') much += indic(b) ? b.n : -b.n; }); much = much > 0;
    var mm = new Map(); ctx.mults.forEach(function (n, k) { var q = k.split('|'); if (+q[0] === Math.round(bs)) add(mm, q[2], n); }); ctx.mult = +(mode(mm) || 0) || (ctx.k ? ctx.k / (much ? Math.max(1.33, nat(base)) : nat(base)) : 1.08); ctx.mult = Math.max(0.8, Math.min(3, ctx.mult));

    /* coloured areas and single lines */
    pages.forEach(function (p) {
      var top = []; secs.forEach(function (s) { s.blocks.forEach(function (b) { if (b.pg === p.n) top.push(b); }); });
      (p.single || []).forEach(function (h) {
        function less(b, v) { if (b) b.before = Math.max(0, (b.before || 0) - v); }
        if (p.hdr.length && h.y < p.hdr[p.hdr.length - 1].y + 14) { (p.hr = p.hr || []).push(h); return; }
        if (p.ftr.length && h.y > p.ftr[0].y - 26) { (p.fr = p.fr || []).push(h); return; }
        var up = null, down = null; top.forEach(function (b) { if (b.t !== 'p') return; if (b.x0 > h.b) return; if (b.last.y <= h.y + 1 && b.last.y > h.y - 40 && b.last.x0 < h.b && b.last.x1 > h.a - 200 && (!up || b.last.y > up.last.y)) up = b; if (b.first.y > h.y && b.first.y < h.y + 60 && (!down || b.first.y < down.first.y)) down = b; });
        if (up && h.b - h.a > 0.5 * (up.reg.x1 - up.reg.x0)) up.bb = { c: h.c, w: h.w, s: Math.max(1, Math.min(20, h.y - up.last.y - 0.25 * up.sz)) }, less(top[top.indexOf(up) + 1], up.bb.s + h.w); else if (down && h.b - h.a > 0.5 * (down.reg.x1 - down.reg.x0)) down.bt = { c: h.c, w: h.w, s: Math.max(1, Math.min(20, down.first.y - 0.8 * down.sz - h.y)) }, less(down, down.bt.s + h.w);
      });
      (p.fills || []).forEach(function (f) { if (f.y1 - f.y0 > 0.3 * p.h || (f.g && p.kept)) return; top.forEach(function (b) { if (b.t === 'p' && b.first.y - 0.5 * b.sz > f.y0 - 1 && b.last.y < f.y1 + 1 && b.first.x0 > f.x0 - 2 && b.last.x1 < f.x1 + 2 && b.pg === p.n) { b.shade = f.c; b.ground = f; } }); });
    });
    /* two or three lines that happen to be equally long do not make a justified text: ask the long paragraphs */
    var just = 0, rag = 0; all(secs, function (b) { if (b.t === 'p' && b.ls && b.ls.length > 3) { if (b.jc === 'both') just++; else if (!b.jc) rag++; } });
    all(secs, function (b) { if (b.t === 'p' && b.jc === 'both' && b.ls.length < 4 && just < rag + (just ? 0 : 1)) b.jc = ''; });
    /* light letters need their dark ground, else nobody sees them on white paper */
    function light(c) { var r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16); return 0.3 * r + 0.59 * g + 0.11 * b > 205; }
    all(secs, function (b, i, list, cell) {
      if (b.t !== 'p' || (pages[b.pg] && pages[b.pg].kept)) return; var ground = b.shade || cell && cell.shade || '', dark = ground && !light(ground);
      b.runs.forEach(function (r) { var st = r.st; if (st && light(st.c) && !dark) r.st = style(set(st, { c: '000000' })); });
      if (light(b.st.c) && !dark) b.st = style(set(b.st, { c: '000000' }));
    });
    function set(s, o) { var q = {}; for (var k in s) q[k] = s[k]; for (k in o) q[k] = o[k]; return q; }

    /* headings: by size, then by weight */
    var cand = new Map(), any = [];
    all(secs, function (b, i, list, cell) {
      if (b.t !== 'p' || cell || b.first.turned || !b.runs.length) return;
      var t = plain(b.runs).trim(), size = b.st.size, big = size >= 1.14 * bs, bold = b.bold && b.st.b; if (!t || t.length > 180 || b.n > 4 || !/[\p{L}]/u.test(t)) return;
      if (b.f.share < 0.8 && !b.bold) return;
      if (b.mark && b.mark.k === 'b') return;
      var next = list[i + 1];
      if (big || (bold && b.n < 3 && t.length < 110 && next && !(next.t === 'p' && next.bold && next.st.size === size && next.n === b.n && Math.abs(next.before) < 1) && !/[,;]$/.test(t) && b.first.parts.length === 1)) { var k = Math.round(size * 2) / 2 + (big ? '' : 'b'); if (!cand.has(k)) cand.set(k, { size: size, big: big, list: [] }); cand.get(k).list.push(b); any.push(b); }
    });
    var levels = Array.from(cand.values()).filter(function (c) { return c.big || c.list.length > 0; }).sort(function (a, b) { return b.size - a.size || (b.big ? 1 : 0) - (a.big ? 1 : 0); });
    ctx.heads = [];
    if (levels.length && levels[0].list.length === 1 && levels.length > 1 && levels[0].list[0].pg === 0 && !opts.clean) { levels[0].list[0].head = 'T'; ctx.title = headOf(levels[0].list, 'T'); levels.shift(); }
    levels.forEach(function (c, n) { var lv = Math.min(3, n + 1); c.list.forEach(function (b) { b.head = lv; }); });
    [1, 2, 3].forEach(function (lv) { var l = any.filter(function (b) { return b.head === lv; }); if (l.length) ctx.heads.push(headOf(l, lv)); });
    if (ctx.title) ctx.heads.push(ctx.title);
    function headOf(list, lv) { var m = new Map(); list.forEach(function (b) { add(m, b.st, plain(b.runs).length); }); var s = mode(m); return { lv: lv, st: s }; }

    /* lists */
    ctx.nums = [];
    var lists = []; secs.forEach(function (s) { s.blocks.forEach(function (b) { if (b.t === 'table') b.rows.forEach(function (r) { r.cells.forEach(function (c) { lists.push(c.blocks); }); }); }); });
    var flat = []; secs.forEach(function (s) { flat = flat.concat(s.blocks); }); numbers(flat, ctx); lists.forEach(function (l) { numbers(l, ctx); });

    /* the first paragraph of a page: the distance that its kind usually has */
    var dist = {}, before = null; all(secs, function (b, i, list, cell) { if (b.t === 'p' && !cell && !b.auto && i && list[i - 1].t === 'p' && !(b.num && list[i - 1].num)) { var k = 'k' + (b.head || (b.num ? 'n' : '')); (dist[k] = dist[k] || []).push(b.before); } });
    all(secs, function (b, i, list) { if (b.auto) { var k = 'k' + (b.head || (b.num ? 'n' : '')), prev = list[i - 1]; b.before = b.num && prev && prev.num ? 0 : dist[k] ? Math.min(40, median(dist[k])) : b.head ? 12 : 0; } });

    /* line distance per paragraph, and the rest of the look */
    all(secs, function (b) { if (b.t !== 'p') return; if (b.mult) { b.mult = Math.max(0.7, Math.min(3.5, b.mult)); if (Math.abs(b.mult - ctx.mult) < 0.045) b.mult = 0; } if (b.n < 2 && b.st.size > 1.3 * bs) b.mult = Math.min(1, ctx.mult); else if (b.close && !b.mult) b.mult = Math.max(Math.min(0.82, ctx.mult), ctx.mult * b.close); });
    /* a table row must not grow because the text around it has wide lines */
    all(secs, function (b) { if (b.t === 'table') b.rows.forEach(function (r) { r.cells.forEach(function (c) { if (c.rs > 1 || !(r.h > 0)) return; var need = 0, low = 0, own = 0; c.blocks.forEach(function (q) { if (q.t === 'p') { var h = q.n * nat(q.st, q) * q.st.size; low += h; need += h * (q.mult || ctx.mult); if (q.n > 1 && q.mult) own = q.mult; } else low = 1e9; }); if (low && low < 1e8 && need > r.h - 0.6) { var m = Math.max(0.85, Math.min(ctx.mult, own || (r.h - 0.6) / low)); c.blocks.forEach(function (q) { if (!q.mult) q.mult = m; }); } }); }); });

    /* a page that ends with a break has to end where it ended: the free space gives way when the lines need more room in Word */
    function high(b) { return b.t === 'p' ? b.n * nat(b.st, b) * b.st.size * (b.mult || ctx.mult) : b.t === 'pic' ? (b.beside ? 0 : b.y1 - b.y0 + 2) : sum(b.rows.map(function (r) { return Math.max(r.h, Math.max.apply(null, [0].concat(r.cells.map(function (c) { return c.rs > 1 || c.up ? 0 : sum(c.blocks.map(function (q) { return high(q) + (q.before || 0); })); })))) + 0.5; })); }
    function sum(l) { return l.reduce(function (a, b) { return a + b; }, 0); }
    if (!opts.clean) secs.forEach(function (s, si) {
      if (s.cols || (secs[si + 1] && secs[si + 1].type === 'continuous') || s.type === 'continuous') return;
      var part = []; s.blocks.concat([null]).forEach(function (b, i) {
        if ((!b || b.pb) && part.length) {
          var one = part.every(function (q) { return q.pg === part[0].pg; }), room = s.g.b - s.g.t - 3, need = 1.02 * sum(part.map(function (q) { return high(q) + (q.before || 0); })), free = sum(part.map(function (q, k) { return k ? q.before || 0 : 0; }));
          if (one && need > room && free > 0 && need - room < 0.12 * room) { var f = Math.max(0.15, (free - (need - room)) / free); part.forEach(function (q, k) { if (k && q.before) q.before *= f; }); }
          part = [];
        }
        if (b) part.push(b);
      });
    });

    /* headers and footers: a new section where they change */
    var out = []; secs.forEach(function (s) { out.push(s); });
    if (!opts.clean) headers(out, pages, ctx);
    all(secs, function (b) { if (b.t === 'table' && !b.done && !b.grid) { b.done = 1; notes.tables++; } if (b.t === 'pic') notes.pics++; if (b.t === 'p' && b.first && b.first.turned) notes.turned++; });
    secs.forEach(function (s) { s.m = { l: s.g.l, r: s.w - s.g.r, t: s.g.t, b: Math.max(14, s.h - s.g.b) }; s.frame = pages[s.pages[0]].frame; });
  }

  /* numbers and bullets -> real lists, when they count on properly */
  function numbers(list, ctx) {
    var cur = null, i, open = [];
    function key(b) { return b.mark.fmt + b.mark.pre + b.mark.post; }
    var L1 = list.filter(function (b) { return b.t === 'p' && b.mark && (b.mark.k === 'n' || b.mark.k === 'b') && !b.head; });
    /* a single letter can also be a Roman number: i. ii. iii. */
    L1.forEach(function (b, n) { var m = b.mark, nx = L1[n + 1] && L1[n + 1].mark; if (m.k === 'n' && m.ch && /[ivxIVX]/.test(m.ch)) { var pv = null; for (var q = n - 1; q >= 0 && q > n - 12; q--) if (/Roman/.test(L1[q].mark.fmt || '') && L1[q].mark.post === m.post && L1[q].mark.n === roman(m.ch) - 1) { pv = L1[q]; break; } var up = m.ch < 'a'; if (pv || (roman(m.ch) === 1 && nx && /Roman/.test(nx.fmt || '') && nx.n === 2)) { m.fmt = up ? 'upperRoman' : 'lowerRoman'; m.n = roman(m.ch); } } });
    /* which ones belong to a counting row */
    L1.forEach(function (b, n) {
      if (b.mark.k !== 'n') return;
      for (var q = n + 1; q < L1.length && q < n + 60; q++) { var c = L1[q]; if (c.mark.k === 'n' && key(c) === key(b) && Math.abs(at(c) - at(b)) < 14) { if (c.mark.n === b.mark.n + 1) { b.mark.ok = c.mark.ok = 1; } break; } }
    });
    function at(b) { return b.ind.l + b.ind.f; }
    list.forEach(function (b) {
      if (b.t !== 'p' || !b.mark || b.head || b.mark.k === 't' || (b.mark.k === 'n' && !b.mark.ok) || (b.mark.weak && !(b.ind.f < -4))) {
        if (b.t === 'p' && b.mark && b.ind.f < -2) hang(b);
        if (b.t === 'p' && !b.mark && cur && b.ind.l < cur.left - 3) cur.gap = 1;
        if (b.t !== 'p' || b.head) cur = null;
        return;
      }
      var m = b.mark, x = at(b), k = m.k === 'b' ? 'b' + m.ch : key(b);
      /* the level: how far in it stands */
      if (cur && m.k === 'n') { var hit = null; cur.lv.forEach(function (v, n) { if (v.k === k && Math.abs(v.x - x) < 14) hit = n; }); if (hit === null && m.n === 1 && !(cur.lv.length && x > cur.lv[cur.lv.length - 1].x + 5 && cur.lv.length < 8)) cur = null; else if (hit !== null && cur.lv[hit].n + 1 !== m.n && !(m.n === 1 && hit > 0)) cur = null; else if (hit === null && m.n !== 1) cur = null; }
      if (cur && m.k === 'b' && !cur.lv.some(function (v) { return v.k === k && Math.abs(v.x - x) < 14; }) && !(x > cur.lv[cur.lv.length - 1].x + 5 && cur.lv.length < 8)) cur = null;
      if (!cur) { cur = { lv: [], left: b.ind.l }; ctx.nums.push(cur); }
      var lv = -1; cur.lv.forEach(function (v, n) { if (v.k === k && Math.abs(v.x - x) < 14) lv = n; });
      if (lv < 0) { cur.lv.push({ k: k, x: x, left: b.ind.l, hang: Math.max(0, -b.ind.f), fmt: m.k === 'b' ? 'bullet' : m.fmt, text: m.k === 'b' ? m.ch : null, pre: m.pre || '', post: m.post || '', start: m.k === 'b' ? 1 : m.n, n: m.n, st: b.runs[0].st }); lv = cur.lv.length - 1; }
      cur.lv[lv].n = m.n; for (var q = lv + 1; q < cur.lv.length; q++) cur.lv[q].n = 0;
      b.num = { id: ctx.nums.indexOf(cur) + 1, lv: lv }; b.label = m.k === 'b' ? m.ch : plain(b.runs).slice(0, m.cut);
      /* the sign itself leaves the text */
      var left = m.cut; while (left > 0 && b.runs.length) { var r = b.runs[0]; if (r.tab) { b.runs.shift(); continue; } if (r.s.length <= left) { left -= r.s.length; b.runs.shift(); } else { r.s = r.s.slice(left); left = 0; } }
      while (b.runs.length && (b.runs[0].tab || /^\s+/.test(b.runs[0].s || ''))) { if (b.runs[0].tab) { b.runs.shift(); b.tabs.shift(); } else { b.runs[0].s = b.runs[0].s.replace(/^\s+/, ''); if (!b.runs[0].s) b.runs.shift(); } }
      if (b.runs.length && cur.lv[lv].left === b.ind.l && cur.lv[lv].hang === -b.ind.f) b.std = 1;
    });
    /* "1.1  Text" stays typed: the sign, then a tab up to the indent */
    function hang(b) { if (b.runs[0] && b.runs[0].s && !b.tabs.length) { var m = /^(\S+)\s+/.exec(b.runs[0].s); if (m) { var r = b.runs[0]; b.runs.splice(0, 1, { s: m[1], st: r.st }, { tab: 1, st: r.st }, { s: r.s.slice(m[0].length), st: r.st }); b.runs = b.runs.filter(function (x) { return x.s !== ''; }); } else if (/^\S+$/.test(b.runs[0].s) && b.runs[1] && /^\s+/.test(b.runs[1].s || '')) { b.runs[1].s = b.runs[1].s.replace(/^\s+/, ''); b.runs.splice(1, 0, { tab: 1, st: b.runs[0].st }); } } }
  }

  function headers(secs, pages, ctx) {
    var N = pages.length; if (!pages.some(function (p) { return p.hk || p.fk || p.hpics; })) return;
    /* the usual one of each side; the first page may have none; left and right pages may differ */
    var i, s = 0;
    for (i = 0; i < secs.length; i++) {
      var S = secs[i], from = S.pages[0], to = i + 1 < secs.length ? secs[i + 1].type === 'continuous' ? secs[i + 1].pages[0] : secs[i + 1].pages[0] - 1 : N - 1; if (to < from) to = from;
      if (S.type === 'continuous') { S.hdr = null; continue; }                                     /* goes on with the header before it */
      var end = to; for (var j = i + 1; j < secs.length && secs[j].type === 'continuous'; j++) end = j + 1 < secs.length ? secs[j + 1].type === 'continuous' ? end : secs[j + 1].pages[0] - 1 : N - 1;
      if (i + 1 >= secs.length) end = N - 1;
      var ps = pages.slice(from, end + 1), G = S.g, reg = { x0: G.l, x1: G.r };
      S.hdr = {}; S.first = false;
      ['h', 'f'].forEach(function (z) {
        var key = z + 'k', rest = ps.length > 1 ? ps.slice(1) : ps, cnt = new Map(), odd = new Map(), even = new Map();
        rest.forEach(function (p) { add(cnt, p[key], 1); add((p.n + 1) % 2 ? odd : even, p[key], 1); });
        var usual = mode(cnt), o = mode(odd), e = mode(even), two = ps.length > 3 && o !== null && e !== null && o !== e && odd.get(o) > 0.7 * rest.length / 2 - 0.5 && even.get(e) > 0.7 * rest.length / 2 - 0.5;
        if (two) { ctx.evenOdd = true; S.hdr[z + 'Even'] = make(ps, key, e, z); usual = o; }
        S.hdr[z] = make(ps, key, usual, z);
        if (ps.length > 1 && ps[0][key] !== usual && !(two && ps[0].n % 2)) { S.first = true; S.hdr[z + 'First'] = ps[0][key] ? make(ps, key, ps[0][key], z) : []; }
      });
      if (S.first) ['h', 'f'].forEach(function (z) { if (!S.hdr[z + 'First']) S.hdr[z + 'First'] = S.hdr[z]; });
      var p0 = ps.filter(function (p) { return p.hk || p.fk; })[0]; if (p0) { var off = 0; (p0.hdr.concat(p0.ftr)).forEach(function (l) { if (l.rep.kinds.indexOf('P') >= 0) off = l.rep.off; }); if (i === 0 && off !== 1 && off > 0) S.start = off + from; }
      var hy = ps.filter(function (p) { return p.hdr.length; })[0], fy = ps.filter(function (p) { return p.ftr.length; })[0];
      S.hy = hy ? Math.max(8, hy.hdr[0].y - 0.8 * hy.hdr[0].sz) : 0; S.fy = fy ? Math.max(8, fy.h - fy.ftr[fy.ftr.length - 1].y - 0.25 * fy.ftr[0].sz) : 0;
    }
    function make(ps, key, want, z) {
      var p = ps.filter(function (x) { return x[key] === want && (z !== 'h' || x.hpics); })[0] || ps.filter(function (x) { return x[key] === want; })[0]; if (!p) return [];
      return edgeBlocks(z === 'h' ? p.hdr : p.ftr, z === 'h' ? p.hpics : null, { x0: p.g.l, x1: p.g.r }, ctx, z === 'h' ? p.hr : p.fr);
    }
  }

  window.MODEL = { build: build, plain: plain, nat: nat, whole: whole, all: all };
})();
