/* PDF to Excel, step 1 (the same as in PDF to Word): one page of a PDF -> what stands on it.
   PDFREAD.page(page, ctx) -> { w, h, glyphs, rules, fills, arts, images, links, fields, stats }
   pdf.js (3.11.174, the version of the other PDF tools here) gives the list of painting steps; this file walks through it and notes for
   every letter its place, size, font and colour, and for every line, coloured area and picture where it is.
   Points of 1/72 inch, x to the right, y down from the top edge of the page as it is seen. */
(function () {
  'use strict';
  var L = window.LETTERS;

  function mul(m, n) { return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; }
  function pt(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  function box(m, x0, y0, x1, y1) {
    var a = pt(m, x0, y0), b = pt(m, x1, y0), c = pt(m, x0, y1), d = pt(m, x1, y1);
    return { x0: Math.min(a[0], b[0], c[0], d[0]), x1: Math.max(a[0], b[0], c[0], d[0]), y0: Math.min(a[1], b[1], c[1], d[1]), y1: Math.max(a[1], b[1], c[1], d[1]) };
  }
  function hex(a) { if (typeof a[0] === 'string') return a[0].charAt(0) === '#' ? a[0].slice(1).toLowerCase() : null; if (typeof a[0] !== 'number') return null; return [0, 1, 2].map(function (i) { return ('0' + (a[i] & 255).toString(16)).slice(-2); }).join(''); }

  /* ---------------------------------------------------------------- fonts */
  var KNOWN = [[/^arial(mt|unicodems)?$|^helvetica(neue|ltstd)?$|^liberationsans$|^arimo$|^nimbussan|^freesans$/, 'Arial'], [/^arialnarrow|^liberationsansnarrow/, 'Arial Narrow'], [/^arialblack/, 'Arial Black'],
    [/^times(newroman)?(ps)?(mt)?$|^liberationserif$|^tinos$|^nimbusrom|^freeserif$|^cmr\d|^cmb\d|^cmbx|^cmti|^sfrm|^lmroman|^latinmodernroman/, 'Times New Roman'],
    [/^calibri(light)?$|^carlito$/, 'Calibri'], [/^cambria(math)?$|^caladea$/, 'Cambria'], [/^courier(new)?(ps)?(mt|std)?$|^liberationmono$|^cousine$|^cmtt|^nimbusmon/, 'Courier New'], [/^georgia$/, 'Georgia'], [/^verdana$/, 'Verdana'], [/^tahoma$/, 'Tahoma'],
    [/^trebuchet/, 'Trebuchet MS'], [/^garamond|^ebgaramond/, 'Garamond'], [/^bookantiqua|^palatino/, 'Book Antiqua'], [/^bookmanoldstyle/, 'Bookman Old Style'], [/^centurygothic/, 'Century Gothic'], [/^comicsans/, 'Comic Sans MS'],
    [/^consolas$/, 'Consolas'], [/^segoeui/, 'Segoe UI'], [/^candara/, 'Candara'], [/^constantia/, 'Constantia'], [/^corbel/, 'Corbel'], [/^franklingothic/, 'Franklin Gothic Book'], [/^impact$/, 'Impact'], [/^aptos/, 'Aptos'], [/^lucidaconsole/, 'Lucida Console'],
    [/^nirmala/, 'Nirmala UI'], [/^mangal/, 'Mangal'], [/^kokila/, 'Kokila'], [/^aparajita/, 'Aparajita'], [/^utsaah/, 'Utsaah'], [/^latha/, 'Latha'], [/^vrinda/, 'Vrinda'], [/^shruti/, 'Shruti'], [/^raavi/, 'Raavi'], [/^kalinga/, 'Kalinga'], [/^gautami/, 'Gautami'], [/^tunga/, 'Tunga'], [/^kartika/, 'Kartika'], [/^vijaya/, 'Vijaya'],
    [/^jameelnoori/, 'Jameel Noori Nastaleeq'], [/^urdutypesetting/, 'Urdu Typesetting'], [/^traditionalarabic/, 'Traditional Arabic'], [/^simplifiedarabic/, 'Simplified Arabic']];
  /* a typewriter font has an i as wide as an m. A small part of any other font, with a few signs that happen to be equally wide (all digits, one Urdu letter), is none */
  function even(f) {
    var map = f.toUnicode && f.toUnicode._map, slim = {}, broad = {}; if (!map || !f.widths) return !f.isType3Font;
    Object.keys(map).forEach(function (c) { var s = map[c], w = Math.round(f.widths[c] || 0); if (!w || typeof s !== 'string') return; if (/^[iljtfrI.,:;'!|()]$/.test(s)) slim[w] = 1; else if (/^[A-Za-z]$/.test(s)) broad[w] = 1; });
    return Object.keys(slim).some(function (w) { return broad[w]; });
  }
  function fontInfo(f, id) {
    var raw = String(f.name || id || '').replace(/^[A-Z]{6}\+/, ''), low = raw.toLowerCase(), base = low.replace(/[,\-_ ]*(bold|italic|oblique|regular|roman|semibold|demibold|demi|medium|light|black|heavy|bd|it)\b/g, '').replace(/(bold|italic|oblique|regular|semibold)+(mt)?$/, '').replace(/[^a-z0-9]/g, '');
    var fam = '', i;
    for (i = 0; i < KNOWN.length && !fam; i++) if (KNOWN[i][0].test(base) || KNOWN[i][0].test(low.replace(/[^a-z0-9]/g, ''))) fam = KNOWN[i][1];
    var mono = !!f.isMonospace && even(f) || /mono|courier|consol|code|typewriter/.test(low), serif = !!f.isSerifFont || f.fallbackName === 'serif' || /serif|roman|times|garamond|georgia|book|song|ming|cmr|minion|caslon|baskerville/.test(low) && !/sans/.test(low);
    var info = { id: id, name: raw, family: fam || (mono ? 'Courier New' : serif ? 'Times New Roman' : 'Arial'), known: !!fam, mono: mono,
      bold: !!(f.bold || f.black) || /bold|black|heavy|demi/.test(low), italic: !!f.italic || /italic|oblique/.test(low),
      type3: !!f.isType3Font, fm: f.fontMatrix || [0.001, 0, 0, 0.001, 0, 0], vertical: !!f.vertical, bbox: f.bbox, legacy: L.legacy(raw),
      symbol: /symbol|wingding|dingbat|webding|marlett/.test(low) && !/segoe/.test(low), composite: !!f.composite };
    /* is there a table "this shape = that letter"? */
    var u = f.toUnicode, map = u && u._map;
    info.map = map || null;
    info.blind = !!(f.composite && u && !map);
    if (!info.blind && f.differences && map && !f.composite) {                     /* shapes with numbers for names (g12, C0034) and no table */
      var named = 0, blind = 0;
      Object.keys(f.differences).forEach(function (c) { var g = f.differences[c]; if (typeof g !== 'string') return; named++; if (/^(g|c|cid|glyph|index|char|a|x|f|uni_)?_?[0-9]+$/i.test(g) && (!map[c] || map[c].charCodeAt(0) === +c)) blind++; });
      if (named && blind > named * 0.6 && !info.type3) info.blind = true;
      if (named && blind > named * 0.6 && info.type3) info.blind = blind === named;
    }
    return info;
  }
  /* Symbol and Wingdings: the few signs that people really use as bullets and ticks */
  var SYM = { 0xB7: '\u2022', 0xA7: '\u25AA', 0xD8: '\u27A2', 0xFC: '\u2713', 0xFB: '\u2717', 0xFE: '\u2611', 0xA8: '\u2610', 0x6F: '\u2610', 0x6E: '\u25A0', 0x6C: '\u25CF', 0x76: '\u2756', 0x77: '\u25C6', 0xE0: '\u2192', 0xF0: '\u21E8', 0x9F: '\u2022', 0xA1: '\u25CB', 0x71: '\u2751', 0x75: '\u25C6', 0x28: '\u260E', 0x2A: '\u2709' };

  function letter(g, font) {
    /* -> [text, readable] */
    var s = g.unicode || '', c = s.length === 1 ? s.charCodeAt(0) : s.codePointAt(0) || 0, code = g.originalCharCode;
    if (font.symbol) {
      var k = c >= 0xF000 && c <= 0xF0FF ? c - 0xF000 : code < 256 ? code : c;
      if (/symbol/i.test(font.name) && k !== 0xB7 && c && c < 0xE000 && c > 32) return [s, true];
      return SYM[k] ? [SYM[k], true] : c === 32 || k === 32 ? [' ', true] : c && c < 0xE000 && c > 0x2000 ? [s, true] : ['\u2022', true];
    }
    if (font.legacy === 'kruti') {
      var b = c >= 0xF000 && c <= 0xF0FF ? c - 0xF000 : !font.composite && code < 256 && code > 31 ? code : c;
      return [c >= 0x900 && c <= 0x97F ? s : b < 256 ? win(b) : s, true];
    }
    if (font.blind) return [c === 32 || g.isSpace ? ' ' : '\uFFFD', c === 32 || !!g.isSpace];
    if (c === 0xAD) return ['-', true];
    if (!s || c === 0 || c === 0xFFFD || c === 0xFFFF) return ['\uFFFD', false];
    if (c >= 0xF000 && c <= 0xF0FF) { var d = SYM[c - 0xF000]; if (d) return [d, true]; if (c > 0xF020 && c < 0xF07F) return [String.fromCharCode(c - 0xF000), true]; }
    if (c >= 0xE000 && c <= 0xF8FF) return ['\uFFFD', false];
    if (c < 32 && c !== 9 && c !== 10 && c !== 13) return font.map && font.map[code] === undefined && font.composite ? ['\uFFFD', false] : ['', true];
    if (font.map && font.composite && font.map[code] === undefined && c === code) return ['\uFFFD', false];      /* pdf.js then shows the number of the shape as a letter */
    if (/[\uFB00-\uFB06\uFB50-\uFDFF\uFE70-\uFEFC\u2F00-\u2FD5]/.test(s) && s !== '\uFDFA' && s !== '\uFDFD') s = s.normalize('NFKC');
    if (s === '\u00A0' || s === '\u2002' || s === '\u2003' || s === '\u2009' || s === '\t' || s === '\n' || s === '\r') s = ' ';
    if (s === '\u200B' || s === '\uFEFF') return ['', true];
    return [s, true];
  }
  var W = '\u20ac\u0081\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u008d\u017d\u008f\u0090\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u009d\u017e\u0178';
  function win(b) { return b >= 0x80 && b < 0xA0 ? W.charAt(b - 0x80) : String.fromCharCode(b); }

  /* ---------------------------------------------------------------- the walk */
  var OPS = null;
  async function page(pg, ctx, turn) {
    OPS = window.pdfjsLib.OPS;
    var vp = pg.getViewport({ scale: 1, rotation: ((pg.rotate || 0) + (turn || 0) + 360) % 360 }), list = await pg.getOperatorList({ annotationMode: 0 }), fn = list.fnArray, ar = list.argsArray, n = fn.length, i, k;
    var out = { w: vp.width, h: vp.height, glyphs: [], rules: [], fills: [], arts: [], images: [], links: [], fields: [], turned: [], hidden: 0, bad: 0, legacy: {}, spaces: 0, vp: vp };

    /* the fonts of this page */
    var ids = {}; for (i = 0; i < n; i++) { if (fn[i] === OPS.setFont) ids[ar[i][0]] = 1; else if (fn[i] === OPS.setGState) (ar[i][0] || []).forEach(function (p) { if (p[0] === 'Font') ids[p[1][0]] = 1; }); }
    for (var id in ids) if (!ctx.fonts[id]) ctx.fonts[id] = fontInfo(await new Promise(function (r) { var over = setTimeout(function () { r({ name: id }); }, 20000); try { pg.commonObjs.get(id, function (f) { clearTimeout(over); r(f || { name: id }); }); } catch (e) { clearTimeout(over); r({ name: id }); } }), id);

    /* words written next to joined letters: only looked up when this page has such places */
    var spans = 0, marks = null;
    for (i = 0; i < n; i++) if (fn[i] === OPS.beginMarkedContentProps || fn[i] === OPS.beginMarkedContent) spans++;
    var light = Object.keys(ids).some(function (k) { var f = ctx.fonts[k]; return f.type3 && !f.bold && !f.told; });
    if ((spans || light) && pg.ref) {
      var need = light; for (i = 0; i < n && !need; i++) if (fn[i] === OPS.beginMarkedContentProps && nameOf(ar[i][0]) === 'Span' && (ar[i][1] === null || ar[i][1] === undefined)) need = true;
      if (need) {
        try { var raw = ctx.raw(); marks = raw && raw.marks(pg.ref.num); } catch (e) { marks = null; }
        var sets = []; for (i = 0; i < n; i++) if (fn[i] === OPS.setFont) sets.push(ctx.fonts[ar[i][0]]);
        if (marks && marks.tf.length === sets.length) marks.tf.forEach(function (t, k) { var f = sets[k]; f.told = 1; if (t && t.w >= 600) f.bold = true; if (t && t.i && Math.abs(t.i) > 3 && Math.abs(t.i) < 45) f.italic = true; });
        if (!spans) marks = null; else if (marks && marks.length !== spans) marks = null; if (spans && !marks) ctx.noMarks = (ctx.noMarks || 0) + 1;
      }
    }
    out.marked = !!marks && marks.some(function (x) { return !!x; });
    var back = null, markAt = 0, open = [], group = 0, groups = 0, groupText = '', groupDeep = 0;

    var st = { m: vp.transform.slice(), font: null, size: 0, cs: 0, ws: 0, hs: 1, lead: 0, rise: 0, mode: 0, fill: '000000', stroke: '000000', lw: 1, tm: [1, 0, 0, 1, 0, 0], x: 0, y: 0, lx: 0, ly: 0, a: 1 }, stack = [], path = [], seq = 0, piece = 0, last = null;
    function save() { var c = {}; for (var q in st) c[q] = st[q]; stack.push(c); }
    function restore() { if (stack.length) st = stack.pop(); }
    function show(gl) {
      var f = st.font && ctx.fonts[st.font]; if (!f || !gl || !st.size) return;
      var dir = st.size < 0 ? -1 : 1, size = Math.abs(st.size), fm = f.fm, wide = f.type3 ? fm[0] * size : 0.001 * size * (fm[0] ? fm[0] / 0.001 : 1), x = 0;
      var T = mul(st.m, st.tm), sx = Math.hypot(T[0], T[1]), sy = Math.hypot(T[2], T[3]), ang = Math.atan2(T[1], T[0]);
      var up = !f.type3 || (Math.abs(fm[3]) > 0.0002 && Math.abs(fm[3]) < 0.00112) ? size : size * Math.abs(fm[3]) * 1000, sz = up * sy; if (f.type3 && f.bbox && (sz < 3 || sz > 400)) sz = size * Math.abs(fm[3]) * Math.abs((f.bbox[3] || 0) - (f.bbox[1] || 0)) * sy || 10;
      if (ang > Math.PI - 0.02 || ang < -Math.PI + 0.02) ang = Math.PI;
      var flat = Math.abs(ang) < 0.03;
      piece++;
      for (var g = 0; g < gl.length; g++) {
        var c = gl[g];
        if (typeof c === 'number') { x += (f.vertical ? 1 : -1) * c * size / 1000; continue; }
        if (!c) { continue; }
        var sp = (c.isSpace ? st.ws : 0) + st.cs, w = (c.width || 0) * wide, at = pt(T, st.x + x * st.hs * dir, st.y + st.rise), len = w * st.hs * sx;
        var ls = letter(c, f), s = ls[0];
        x += w + sp;
        if (st.mode === 3 || st.mode === 7) { if (s.trim()) out.hidden++; }
        if (!s) continue;
        if (s === ' ') { out.spaces++; }
        else if (!ls[1]) out.bad++;
        var o = { s: s, x0: at[0], x1: at[0] + (flat ? len + Math.max(0, st.cs * st.hs * sx) * (st.cs > 0 ? 1 : 0) : 0), y: at[1], sz: sz, f: st.font, c: st.fill, q: seq++, p: piece };
        if (st.mode === 3 || st.mode === 7) o.hid = 1;
        if (st.mode === 2 && st.lw > 0) o.b = 1;
        if (st.mode === 1) o.c = st.stroke;
        if (!ls[1]) o.bad = 1;
        if (group) { o.at = group; o.mark = groupText; }
        if (f.legacy && s !== ' ' && !/[\u0600-\u06FF\u0900-\u0DFF]/.test(s)) out.legacy[f.legacy] = (out.legacy[f.legacy] || 0) + 1;       /* new fonts with an old name write real letters */
        if (flat) out.glyphs.push(o); else { o.len = len; o.ang = ang; o.rx = at[0] * Math.cos(ang) + at[1] * Math.sin(ang); o.ry = at[1] * Math.cos(ang) - at[0] * Math.sin(ang); out.turned.push(o); }
      }
      st.x += x * st.hs * dir;
      last = null;
    }
    function rule(x0, y0, x1, y1, w, c) {
      if (Math.abs(y1 - y0) <= 0.6 && Math.abs(x1 - x0) > 1.5) out.rules.push({ h: 1, y: (y0 + y1) / 2, a: Math.min(x0, x1), b: Math.max(x0, x1), w: w, c: c, dash: st.dash });
      else if (Math.abs(x1 - x0) <= 0.6 && Math.abs(y1 - y0) > 1.5) out.rules.push({ h: 0, x: (x0 + x1) / 2, a: Math.min(y0, y1), b: Math.max(y0, y1), w: w, c: c });
      else return false;
      return true;
    }
    function art(b, k) { b.n = k || 1; if (b.x1 > 0 && b.y1 > 0 && b.x0 < out.w && b.y0 < out.h) out.arts.push(b); }
    /* a box with round corners: straight for a good part of its way round, and every point close to its edge */
    function rounded(p) {
      if (p.r) return p.r; if (!p.curve || !p.run) return null;
      var x = p.p.map(function (q) { return q[0]; }), y = p.p.map(function (q) { return q[1]; }), b = { x0: Math.min.apply(null, x), x1: Math.max.apply(null, x), y0: Math.min.apply(null, y), y1: Math.max.apply(null, y) }, w = b.x1 - b.x0, h = b.y1 - b.y0, t = 0.16 * Math.min(w, h) + 0.3;
      var tick = w < 17 && h < 17 && w > 5 && Math.abs(w - h) < 2; if (!tick && (w < 14 || h < 8) || p.run < (tick ? 0.45 : 0.75) * (w + h) || p.p.length > 220) return null; if (tick) t = 0.3 * w;
      return p.p.every(function (q) { return Math.min(q[0] - b.x0, b.x1 - q[0], q[1] - b.y0, b.y1 - q[1]) < t; }) ? b : null;
    }
    function soft(b, f, s, w) {
      if (s && b.x1 - b.x0 < 17 && b.y1 - b.y0 < 17 && st.a > 0.02) { rule(b.x0, b.y0, b.x1, b.y0, w, s); rule(b.x0, b.y1, b.x1, b.y1, w, s); rule(b.x0, b.y0, b.x0, b.y1, w, s); rule(b.x1, b.y0, b.x1, b.y1, w, s); return; }       /* a box to tick */
      if (st.a > 0.02 && b.x1 > 0 && b.y1 > 0 && b.x0 < out.w && b.y0 < out.h) out.arts.push({ x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, n: 8, curve: 1, fill: f ? 1 : 0, c: f || s, soft: { f: f, s: s, w: w }, q: seq });
    }
    function paint(fill, stroke) {
      if (path.length === 2 && fill && !stroke && (path[0].curve || path[1].curve)) {                     /* a line round a box, painted as the area between two boxes */
        var A = rounded(path[0]), B = rounded(path[1]); if (A && B && A.x1 - A.x0 < B.x1 - B.x0) { var swap = A; A = B; B = swap; }
        var e = A && B ? [B.x0 - A.x0, A.x1 - B.x1, B.y0 - A.y0, A.y1 - B.y1] : null;
        if (e && Math.min.apply(null, e) >= 0 && Math.max.apply(null, e) < 5) { soft(A, '', st.fill, Math.max(0.5, Math.max.apply(null, e))); path = []; return; }
      }
      path.forEach(function (p) {
        var box4 = p.curve && rounded(p); if (box4) { soft(box4, fill ? st.fill : '', stroke ? st.stroke : '', stroke ? st.lw * Math.hypot(st.m[0], st.m[1]) : 0); return; }
        if (p.r) {
          var r = p.r, w = r.x1 - r.x0, h = r.y1 - r.y0;
          if (fill && st.a > 0.02) {
            if (h <= 3 && w > 3 * h && h < 3) out.rules.push({ h: 1, y: (r.y0 + r.y1) / 2, a: r.x0, b: r.x1, w: h, c: st.fill, f: 1 });
            else if (w <= 3 && h > 3 * w) out.rules.push({ h: 0, x: (r.x0 + r.x1) / 2, a: r.y0, b: r.y1, w: w, c: st.fill, f: 1 });
            else out.fills.push({ x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1, c: st.fill, q: seq });
          }
          if (stroke) { var lw = st.lw * Math.hypot(st.m[0], st.m[1]); if (h <= 3 || w <= 3) { if (w > h) rule(r.x0, (r.y0 + r.y1) / 2, r.x1, (r.y0 + r.y1) / 2, h + lw, st.stroke); else rule((r.x0 + r.x1) / 2, r.y0, (r.x0 + r.x1) / 2, r.y1, w + lw, st.stroke); } else { rule(r.x0, r.y0, r.x1, r.y0, lw, st.stroke); rule(r.x0, r.y1, r.x1, r.y1, lw, st.stroke); rule(r.x0, r.y0, r.x0, r.y1, lw, st.stroke); rule(r.x1, r.y0, r.x1, r.y1, lw, st.stroke); } }
          return;
        }
        var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
        p.p.forEach(function (q) { b.x0 = Math.min(b.x0, q[0]); b.x1 = Math.max(b.x1, q[0]); b.y0 = Math.min(b.y0, q[1]); b.y1 = Math.max(b.y1, q[1]); });
        var W2 = b.x1 - b.x0, H2 = b.y1 - b.y0;
        if (stroke && !fill && !p.curve) {
          var ok = true, lw2 = st.lw * Math.hypot(st.m[0], st.m[1]), pts = p.closed ? p.p.concat([p.p[0]]) : p.p;
          for (var q = 1; q < pts.length; q++) if (Math.abs(pts[q][0] - pts[q - 1][0]) > 0.6 && Math.abs(pts[q][1] - pts[q - 1][1]) > 0.6) ok = false;
          if (ok) { for (q = 1; q < pts.length; q++) rule(pts[q - 1][0], pts[q - 1][1], pts[q][0], pts[q][1], lw2, st.stroke); return; }
        }
        if (fill && !p.curve && (H2 <= 3 || W2 <= 3)) { if (W2 > H2) out.rules.push({ h: 1, y: (b.y0 + b.y1) / 2, a: b.x0, b: b.x1, w: H2, c: st.fill, f: 1 }); else out.rules.push({ h: 0, x: (b.x0 + b.x1) / 2, a: b.y0, b: b.y1, w: W2, c: st.fill, f: 1 }); return; }
        if (fill && st.fill === 'ffffff' && !stroke) return;
        if (st.a <= 0.02) return;
        b.c = fill ? st.fill : st.stroke; b.curve = p.curve ? 1 : 0; b.fill = fill ? 1 : 0; art(b, p.p.length);
      });
      path = [];
    }
    function build(ops, a) {
      var j = 0, cur = null, x = 0, y = 0;
      function run(c, q) { var e = c.p[c.p.length - 1], w = Math.abs(e[0] - q[0]), h = Math.abs(e[1] - q[1]); if (Math.min(w, h) < 0.1) c.run = (c.run || 0) + w + h; }
      function start(px, py) { cur = { p: [pt(st.m, px, py)], raw: [[px, py]] }; path.push(cur); }
      ops.forEach(function (op) {
        if (op === OPS.rectangle) {
          x = a[j++]; y = a[j++]; var w = a[j++], h = a[j++];
          var tilt = Math.abs(st.m[1]) > 1e-3 && Math.abs(st.m[0]) > 1e-3;
          if (tilt) path.push({ p: [pt(st.m, x, y), pt(st.m, x + w, y), pt(st.m, x + w, y + h), pt(st.m, x, y + h)], closed: 1 }); else path.push({ r: box(st.m, x, y, x + w, y + h) });
          cur = null;
        } else if (op === OPS.moveTo) { x = a[j++]; y = a[j++]; start(x, y); }
        else if (op === OPS.lineTo) { x = a[j++]; y = a[j++]; if (!cur) start(x, y); else { cur.p.push(pt(st.m, x, y)); run(cur, cur.p[cur.p.length - 2]); } }
        else if (op === OPS.curveTo) { if (!cur) start(a[j], a[j + 1]); for (var q = 0; q < 3; q++) { x = a[j++]; y = a[j++]; cur.p.push(pt(st.m, x, y)); } cur.curve = 1; }
        else if (op === OPS.curveTo2 || op === OPS.curveTo3) { if (!cur) start(a[j], a[j + 1]); for (q = 0; q < 2; q++) { x = a[j++]; y = a[j++]; cur.p.push(pt(st.m, x, y)); } cur.curve = 1; }
        else if (op === OPS.closePath) { if (cur) { cur.closed = 1; run(cur, cur.p[0]); } }
      });
      /* a rectangle drawn with four lines is a rectangle */
      path.forEach(function (p) {
        if (p.r || p.curve || p.p.length < 4 || p.p.length > 5) return;
        var q = p.p, same = q.length === 5 ? Math.abs(q[4][0] - q[0][0]) + Math.abs(q[4][1] - q[0][1]) < 0.1 : p.closed; if (!same && q.length === 5) return;
        for (var e = 0; e < 4; e++) { var u = q[e], v = q[(e + 1) % 4]; if (Math.abs(u[0] - v[0]) > 0.05 && Math.abs(u[1] - v[1]) > 0.05) return; }
        if (!same && !p.closed) p.openRect = 1;
        p.r = { x0: Math.min(q[0][0], q[2][0]), x1: Math.max(q[0][0], q[2][0]), y0: Math.min(q[0][1], q[2][1]), y1: Math.max(q[0][1], q[2][1]) };
      });
    }
    function picture(kind, a) {
      var b = box(st.m, 0, 0, 1, 1); if (b.x1 - b.x0 < 0.5 || b.y1 - b.y0 < 0.5) return;
      if (b.x1 < 0 || b.y1 < 0 || b.x0 > out.w || b.y0 > out.h || st.a < 0.02) return;
      b.kind = kind; b.a = a; b.m = st.m.slice(); b.q = seq; out.images.push(b);
    }

    for (i = 0; i < n; i++) {
      var a = ar[i];
      switch (fn[i]) {
        case OPS.save: save(); break;
        case OPS.restore: restore(); break;
        case OPS.transform: st.m = mul(st.m, a); break;
        case OPS.paintFormXObjectBegin: save(); if (Array.isArray(a[0]) || (a[0] && a[0].length === 6)) st.m = mul(st.m, a[0]); break;
        case OPS.paintFormXObjectEnd: restore(); break;
        case OPS.beginText: st.tm = [1, 0, 0, 1, 0, 0]; st.x = st.y = st.lx = st.ly = 0; break;
        case OPS.setCharSpacing: st.cs = a[0]; break;
        case OPS.setWordSpacing: st.ws = a[0]; break;
        case OPS.setHScale: st.hs = a[0] / 100; break;
        case OPS.setLeading: st.lead = -a[0]; break;
        case OPS.setFont: st.font = a[0]; st.size = a[1]; break;
        case OPS.setTextRenderingMode: st.mode = a[0] & 3; if (a[0] === 7) st.mode = 3; break;
        case OPS.setTextRise: st.rise = a[0]; break;
        case OPS.moveText: st.x = st.lx += a[0]; st.y = st.ly += a[1]; break;
        case OPS.setLeadingMoveText: st.lead = a[1]; st.x = st.lx += a[0]; st.y = st.ly += a[1]; break;
        case OPS.setTextMatrix: st.tm = Array.prototype.slice.call(a, 0, 6); st.x = st.y = st.lx = st.ly = 0; break;
        case OPS.nextLine: st.x = st.lx; st.y = st.ly += st.lead; break;
        case OPS.showText: case OPS.showSpacedText: show(a[0]); break;
        case OPS.nextLineShowText: st.x = st.lx; st.y = st.ly += st.lead; show(a[0]); break;
        case OPS.setFillRGBColor: st.fill = hex(a) || st.fill; break;
        case OPS.setStrokeRGBColor: st.stroke = hex(a) || st.stroke; break;
        case OPS.setFillColorN: st.fill = '808080'; break;
        case OPS.setLineWidth: st.lw = a[0]; break;
        case OPS.setDash: st.dash = a[0] && a[0].length ? 1 : 0; break;
        case OPS.setGState: (a[0] || []).forEach(function (p) { if (p[0] === 'Font') { st.font = p[1][0]; st.size = p[1][1]; } else if (p[0] === 'ca') st.a = p[1]; else if (p[0] === 'LW') st.lw = p[1]; }); break;
        case OPS.constructPath: build(a[0], a[1]); break;
        case OPS.fill: case OPS.eoFill: paint(true, false); break;
        case OPS.stroke: case OPS.closeStroke: if (fn[i] === OPS.closeStroke) path.forEach(function (p) { p.closed = 1; }); paint(false, true); break;
        case OPS.fillStroke: case OPS.eoFillStroke: case OPS.closeFillStroke: case OPS.closeEOFillStroke: paint(true, true); break;
        case OPS.endPath: path = []; break;
        case OPS.shadingFill: out.shading = (out.shading || 0) + 1; break;
        case OPS.paintImageXObject: picture('obj', a); break;
        case OPS.paintInlineImageXObject: picture('data', a); break;
        case OPS.paintImageMaskXObject: case OPS.paintSolidColorImageMask: picture('mask', a); break;
        case OPS.paintImageMaskXObjectGroup: case OPS.paintInlineImageXObjectGroup: case OPS.paintImageXObjectRepeat: case OPS.paintImageMaskXObjectRepeat: many(fn[i], a); break;
        case OPS.beginMarkedContent: case OPS.beginMarkedContentProps:
          if (!back && nameOf(a[0]) === 'ReversedChars') back = { deep: open.length, at: out.glyphs.length, turn: out.turned.length };
          k = marks ? marks[markAt++] : null; open.push(k); if (!group && typeof k === 'string') { group = ++groups; groupText = k; groupDeep = open.length; } break;
        case OPS.endMarkedContent: open.pop(); if (group && open.length < groupDeep) group = 0; if (back && open.length <= back.deep) { slope(back.at); aslant(back.turn); back = null; } break;
      }
    }
    /* Nastaliq: the letters of a word run down a slope, the dots are shapes of their own. The browser writes such a word from its left end to
       its right end and notes where the line stands: one letter each, side by side, on that line. */
    function slope(at) {
      var n = even(out.glyphs.slice(at), pt(mul(st.m, st.tm), 0, 0)[1]); if (!n) return;
      out.glyphs.length = at; out.glyphs.push.apply(out.glyphs, n);
    }
    function aslant(at) {                          /* the same on a line that runs up or down the page */
      var o = out.turned.slice(at), p = pt(mul(st.m, st.tm), 0, 0); if (o.length < 2 || !o.every(function (q) { return q.ang === o[0].ang; })) return;
      var n = even(o.map(function (q) { return { x0: q.rx, x1: q.rx + q.len, y: q.ry, sz: q.sz, at: q.at, bad: q.bad, o: q }; }), p[1] * Math.cos(o[0].ang) - p[0] * Math.sin(o[0].ang)); if (!n) return;
      out.turned.length = at; n.forEach(function (q) { q.o.rx = q.x0; q.o.len = q.x1 - q.x0; q.o.ry = q.y; out.turned.push(q.o); });
    }
    function even(w, y) {
      var n = [], i;
      if (w.length < 2 || !w.some(function (o) { return Math.abs(o.y - y) > 0.04 * o.sz; }) || !w.every(function (o) { return Math.abs(o.y - y) < 2.2 * o.sz; })) return null;
      var a = Math.min.apply(null, w.map(function (o) { return o.x0; })), b = Math.max.apply(null, w.map(function (o) { return o.x1; }));
      for (i = 0; i < w.length; i++) {
        var o = w[i], p = n[n.length - 1];
        if (p && o.at && p.at === o.at) { if (o.x1 - o.x0 > p.wide) { p.wide = o.x1 - o.x0; p.x0 = o.x0; } if (o.bad) out.bad--; continue; }
        o.wide = o.x1 - o.x0; n.push(o);
      }
      n.forEach(function (o, i) { o.x0 = i ? Math.max(n[i - 1].x0 + 0.01, Math.min(o.x0, b)) : a; if (i) n[i - 1].x1 = o.x0; o.y = y; }); n[n.length - 1].x1 = Math.max(b, n[n.length - 1].x0);
      return n;
    }
    function many(op, a) {
      /* the same small picture many times: patterns, dotted lines, letters of old scans */
      try {
        var b = null;
        if (op === OPS.paintImageXObjectRepeat || op === OPS.paintImageMaskXObjectRepeat) {
          var pos = a[op === OPS.paintImageXObjectRepeat ? 3 : 5], sx = a[1], sy = a[op === OPS.paintImageXObjectRepeat ? 2 : 4];
          for (var j = 0; j < pos.length; j += 2) { var r = box(mul(st.m, [sx, 0, 0, sy, pos[j], pos[j + 1]]), 0, 0, 1, 1); b = join(b, r); }
        } else (op === OPS.paintInlineImageXObjectGroup ? a[1] : a[0]).forEach(function (im) { b = join(b, box(mul(st.m, im.transform), 0, 0, 1, 1)); });
        if (b) { b.kind = 'mask'; b.many = 1; b.q = seq; out.images.push(b); }
      } catch (e) { }
    }
    function join(b, r) { return b ? { x0: Math.min(b.x0, r.x0), y0: Math.min(b.y0, r.y0), x1: Math.max(b.x1, r.x1), y1: Math.max(b.y1, r.y1) } : r; }

    dots(out);

    /* links and forms */
    var an = []; try { an = await pg.getAnnotations({ intent: 'display' }); } catch (e) { }
    an.forEach(function (x) {
      if (!x.rect) return;
      var r = box(vp.transform, x.rect[0], x.rect[1], x.rect[2], x.rect[3]);
      if (x.subtype === 'Link' && (x.url || x.unsafeUrl)) { r.url = x.url || x.unsafeUrl; if (/^(https?|mailto|tel):/i.test(r.url)) out.links.push(r); }
      else if (x.subtype === 'Widget' && !x.hidden) { r.type = x.fieldType; r.v = x.fieldValue; r.check = !!x.checkBox || !!x.radioButton; r.on = x.checkBox ? x.fieldValue && x.fieldValue !== 'Off' && (!x.exportValue || x.fieldValue === x.exportValue) : x.radioButton ? x.fieldValue === x.buttonValue && !!x.fieldValue : false; r.push = !!x.pushButton; r.size = x.defaultAppearanceData && x.defaultAppearanceData.fontSize; r.o = x.options; out.fields.push(r); }
      else if (x.subtype === 'FreeText') { var tx = x.contentsObj && x.contentsObj.str || (x.textContent || []).join('\n'); if (tx && tx.trim()) { r.type = 'note'; r.v = tx; r.size = x.defaultAppearanceData && x.defaultAppearanceData.fontSize; out.fields.push(r); } }
      else if (/^(Stamp|Ink|Square|Circle|Line|Polygon|PolyLine)$/.test(x.subtype)) out.notes = (out.notes || 0) + 1;
    });
    return out;
  }
  /* a dotted or dashed line is often painted as a row of tiny squares */
  function dots(out) {
    var gone = new Set(), tiny = [];
    out.fills.forEach(function (f) { if (f.x1 - f.x0 < 9 && f.y1 - f.y0 < 9 && Math.min(f.x1 - f.x0, f.y1 - f.y0) < 2.6 && f.c !== 'ffffff') tiny.push({ x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1, c: f.c, o: f }); });
    out.rules.forEach(function (r) { if (r.f && r.b - r.a < 9 && r.w < 2.6) tiny.push(r.h ? { x0: r.a, x1: r.b, y0: r.y - r.w / 2, y1: r.y + r.w / 2, c: r.c, o: r } : { x0: r.x - r.w / 2, x1: r.x + r.w / 2, y0: r.a, y1: r.b, c: r.c, o: r }); });
    if (tiny.length < 6) return;
    [['x0', 'x1', 'y0', 'y1'], ['y0', 'y1', 'x0', 'x1']].forEach(function (d, v) {
      var A = d[0], B = d[1], C = d[2], D = d[3], by = new Map();
      /* squares right beside them: a code to scan or a pattern, no line */
      function pile(p, q, h, many) { var n = 0, top = 10 + 2 * many; for (var i = 0; i < tiny.length && n <= top; i++) { var f = tiny[i], k = Math.abs(f[C] - p[C]); if (k > 0.4 * h && k < 7.5 * h && f[B] > p[A] && f[A] < q[B] && f.c === p.c) n++; } return n > top; }
      tiny.forEach(function (f) { if (gone.has(f.o) || f[D] - f[C] > 2.6) return; var k = Math.round(f[C] * 4) + '|' + f.c; if (!by.has(k)) by.set(k, []); by.get(k).push(f); });
      by.forEach(function (l) {
        l.sort(function (a, b) { return a[A] - b[A]; });
        for (var i = 0; i < l.length;) {
          var j = i, h = l[i][D] - l[i][C]; while (j + 1 < l.length && l[j + 1][A] - l[j][B] < 5 && Math.abs(l[j + 1][D] - l[j + 1][C] - h) < 0.4) j++;
          if (j - i > 5 && !pile(l[i], l[j], h, j - i + 1)) {
            for (var q = i; q <= j; q++) gone.add(l[q].o);
            var m = (l[i][C] + l[i][D]) / 2, r = { h: v ? 0 : 1, a: l[i][A], b: l[j][B], w: h, c: l[i].c, f: 1, dash: 1 }; if (v) r.x = m; else r.y = m; out.rules.push(r);
          }
          i = j + 1;
        }
      });
    });
    if (gone.size) { out.fills = out.fills.filter(function (f) { return !gone.has(f); }); out.rules = out.rules.filter(function (r) { return !gone.has(r); }); }
  }
  function nameOf(x) { return x && x.name !== undefined ? x.name : x; }

  window.PDFREAD = { page: page, mul: mul, box: box };
})();
