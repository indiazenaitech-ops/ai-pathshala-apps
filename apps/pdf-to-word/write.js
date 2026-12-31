/* PDF to Word, step 4: the document -> a Word file (.docx: a zip with XML inside), written by hand, no library.
   DOCX.write(doc, media, { clean, title, lang }) -> Promise<Blob>
     media: id -> { data: Uint8Array, type: 'png' | 'jpeg' } */
(function () {
  'use strict';
  var L = window.LETTERS, NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  var HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  var REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  function x(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/g, '').replace(/(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '$1').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function tw(v) { return Math.round(v * 20); }
  function emu(v) { return Math.max(1, Math.round(v * 12700)); }

  var INDIC = { 'Nirmala UI': 1, 'Mangal': 1, 'Kokila': 1, 'Aparajita': 1, 'Utsaah': 1, 'Latha': 1, 'Vijaya': 1, 'Vrinda': 1, 'Shruti': 1, 'Raavi': 1, 'Kalinga': 1, 'Gautami': 1, 'Tunga': 1, 'Kartika': 1 };
  var ARAB = { 'Arial': 1, 'Times New Roman': 1, 'Tahoma': 1, 'Segoe UI': 1, 'Calibri': 1, 'Courier New': 1, 'Jameel Noori Nastaleeq': 1, 'Urdu Typesetting': 1, 'Traditional Arabic': 1, 'Simplified Arabic': 1 };
  function csFont(font, s) { return L.arab(s) ? (ARAB[font] ? font : 'Arial') : INDIC[font] ? font : L.isIndic(s) ? 'Nirmala UI' : font; }
  function safe(font, legacy) { return font; }

  async function write(doc, media, o) {
    o = o || {};
    var clean = !!o.clean, rels = [], files = [], used = new Map(), links = new Map(), drawn = 0, types = {}, parts = [];
    var base = doc.base, indic = 0, arab = 0, all = 0;
    window.MODEL.all(doc.sections, function (b) { if (b.t === 'p') b.runs.forEach(function (r) { if (!r.s) return; all += r.s.length; if (L.isIndic(r.s)) indic += r.s.length; else if (L.arab(r.s)) arab += r.s.length; }); });
    var probe = indic ? '\u0915' : arab ? '\u0627' : 'a', baseCs = csFont(base.font, probe), mult = doc.mult || 1.08;
    if (clean) mult = 1.1;
    /* Word takes the letters of India from the font in w:hAnsi: were that Arial, Word would pick one by itself (Mangal, with much taller lines) */
    var many = indic > 0.3 * all;
    function high(f) { return many ? csFont(f, '\u0915') : f; }
    function rel(list, type, target, ext) { var id = 'rId' + (list.length + 1); list.push('<Relationship Id="' + id + '" Type="' + REL + type + '" Target="' + x(target) + '"' + (ext ? ' TargetMode="External"' : '') + '/>'); return id; }

    /* ---- letters */
    function rpr(st, s, ref, extra) {
      /* only what differs from the paragraph's style is written down */
      var cs = csFont(st.font, s), asc = st.font, r = ref || {}, t = '';
      var big = clean ? r.size : st.size;
      if (st.url) t += '<w:rStyle w:val="Hyperlink"/>';
      if (!clean || (cs !== r.cs && s && (L.isIndic(s) || L.arab(s)))) if (clean ? true : asc !== r.font || (cs !== r.cs && /[^\u0000-\u024F\u2000-\u2BFF]/.test(s)) || (cs !== high(r.font) && L.isIndic(s))) t += '<w:rFonts' + (clean ? '' : ' w:ascii="' + x(asc) + '" w:hAnsi="' + x(L.isIndic(s) ? cs : high(asc)) + '"') + ' w:cs="' + x(cs) + '"/>';
      if (!!st.b !== !!r.b && !(clean && r.head)) t += st.b ? '<w:b/><w:bCs/>' : '<w:b w:val="0"/><w:bCs w:val="0"/>';
      if (!!st.i !== !!r.i && !(clean && r.head)) t += st.i ? '<w:i/><w:iCs/>' : '<w:i w:val="0"/><w:iCs w:val="0"/>';
      if (st.s) t += '<w:strike/>';
      if (!clean && st.c !== r.c) t += '<w:color w:val="' + (st.c === '000000' ? 'auto' : st.c) + '"/>';
      if (big !== r.size) t += '<w:sz w:val="' + Math.round(big * 2) + '"/><w:szCs w:val="' + Math.round(big * 2) + '"/>';
      if (st.bad) t += '<w:highlight w:val="yellow"/>';
      if (st.u && !(clean && st.url)) t += '<w:u w:val="single"/>'; else if (!st.u && st.url) t += '<w:u w:val="none"/>';
      if (st.va) t += '<w:vertAlign w:val="' + (st.va === 'sup' ? 'superscript' : 'subscript') + '"/>';
      if (extra) t += extra;
      return t ? '<w:rPr>' + t + '</w:rPr>' : '';
    }
    function run(s, st, ref, rtl, near) {
      if (!s) return '';
      if (st.way) {                                /* the PDF told which way it runs; a space at its edge goes with the line */
        var own = st.way === 2, m = own === !!rtl ? null : /^(\s*)([^]*?)(\s*)$/.exec(s), a = m && near[0] !== st.way ? m[1] : '', b = m && near[1] !== st.way && m[2] ? m[3] : '', one = function (q, r) { return q ? '<w:r>' + rpr(st, q, ref, r ? '<w:rtl/>' : '') + text(q) + '</w:r>' : ''; };
        return one(a, rtl) + one(s.slice(a.length, s.length - b.length), own) + one(b, rtl);
      }
      if (!L.arab(s)) return '<w:r>' + rpr(st, s, ref, rtl && !/[A-Za-z]/.test(s) ? '<w:rtl/>' : '') + text(s) + '</w:r>';
      return s.split(/([A-Za-z0-9][A-Za-z0-9@#%&+=_.,:\/-]*(?: +[A-Za-z][A-Za-z0-9@#%&+=_.,:\/-]*)*)/).filter(Boolean).map(function (q) { return '<w:r>' + rpr(st, q, ref, /[A-Za-z]/.test(q) ? '' : '<w:rtl/>') + text(q) + '</w:r>'; }).join('');
    }
    function text(s) { return '<w:t xml:space="preserve">' + x(s.replace(/[\t\n]/g, ' ')) + '</w:t>'; }
    function way(r) { return r && r.s && r.st ? r.st.way : 0; }
    function runs(p, ref, list) {
      var out = '', open = '';
      p.runs.forEach(function (r, i) {
        var u = r.s && r.st.url && r.s.trim() ? r.st.url : r.st && r.st.url && open === r.st.url ? open : '';
        if (u !== open) { if (open) out += '</w:hyperlink>'; if (u) { var key = u, id = (list.links = list.links || new Map()).get(key); if (!id) { id = rel(list, 'hyperlink', u, true); list.links.set(key, id); } out += '<w:hyperlink r:id="' + id + '" w:history="1">'; } open = u; }
        if (r.tab) out += clean ? '<w:r><w:tab/></w:r>' : '<w:r>' + rpr(r.st, '', ref) + '<w:tab/></w:r>';
        else if (r.field) { var fp = '<w:r>' + rpr(r.st, r.s, ref), fc = function (k) { return fp + '<w:fldChar w:fldCharType="' + k + '"/></w:r>'; }; out += fc('begin') + fp + '<w:instrText xml:space="preserve"> ' + r.field + ' </w:instrText></w:r>' + fc('separate') + fp + text(r.s) + '</w:r>' + fc('end'); }
        else out += run(r.s, r.st, ref, p.rtl, [way(p.runs[i - 1]), way(p.runs[i + 1])]);
      });
      return join(out) + (open ? '</w:hyperlink>' : '');
    }
    /* neighbours that look the same become one piece (a PDF often changes its font inside a word, which must not cut an Urdu word) */
    function join(t) {
      return t.replace(/(?:<w:r>(?:<w:rPr>(?:<(?!\/w:rPr>)[^>]*>)*<\/w:rPr>)?<w:t xml:space="preserve">[^<]*<\/w:t><\/w:r>){2,}/g, function (q) {
        var o = '', was = null; q.replace(/<w:r>((?:<w:rPr>(?:<(?!\/w:rPr>)[^>]*>)*<\/w:rPr>)?)<w:t xml:space="preserve">([^<]*)<\/w:t><\/w:r>/g, function (m, p, s) { o += p === was ? s : (was === null ? '' : '</w:t></w:r>') + '<w:r>' + p + '<w:t xml:space="preserve">' + s; was = p; return ''; });
        return o + '</w:t></w:r>';
      });
    }

    /* ---- pictures */
    function image(id, list, w, h, alt, how) {
      var m = media.get(id); if (!m) return '';
      var key = id, rid = (list.pics = list.pics || new Map()).get(key);
      if (!used.has(id)) { var name = 'image' + (used.size + 1) + '.' + m.type; used.set(id, name); files.push({ name: 'word/media/' + name, data: m.data, pressed: true }); types[m.type] = 1; }
      if (!rid) { rid = rel(list, 'image', 'media/' + used.get(id)); list.pics.set(key, rid); }
      var n = ++drawn, cx = emu(w), cy = emu(h);
      var g = '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + n + '" name="Picture ' + n + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>';
      var doc1 = '<wp:docPr id="' + n + '" name="Picture ' + n + '"' + (alt ? ' descr="' + x(alt.slice(0, 1500)) + '"' : '') + '/><wp:cNvGraphicFramePr/>';
      if (!how) return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/>' + doc1 + g + '</wp:inline></w:drawing></w:r>';
      return '<w:r><w:drawing><wp:anchor distT="45720" distB="45720" distL="114300" distR="114300" simplePos="0" relativeHeight="' + (251658240 + n) + '" behindDoc="' + (how.behind ? 1 : 0) + '" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>' + Math.round(how.x * 12700) + '</wp:posOffset></wp:positionH><wp:positionV relativeFrom="' + (how.page ? 'page' : 'paragraph') + '"><wp:posOffset>' + Math.round(how.y * 12700) + '</wp:posOffset></wp:positionV><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:effectExtent l="0" t="0" r="0" b="0"/>' + (how.behind || how.page ? '<wp:wrapNone/>' : '<wp:wrapSquare wrapText="bothSides"/>') + doc1 + g + '</wp:anchor></w:drawing></w:r>';
    }

    /* where a page of the PDF began: the same mark that Word itself leaves in a file. The preview finds the pages with it */
    var pageNow = 0, waiting = 0;
    function mark(b) { if (b.pg > pageNow) { waiting += b.pg - pageNow; pageNow = b.pg; } }
    function marks() { var n = waiting; waiting = 0; return n ? '<w:r>' + new Array(n + 1).join('<w:lastRenderedPageBreak/>') + '</w:r>' : ''; }
    /* ---- paragraphs */
    var heads = {}; doc.heads.forEach(function (h) { heads[h.lv] = h.st; });
    function ref(b) { var s = b.head && heads[b.head] || base, probe2 = indic ? '\u0915' : probe; return { head: b.head || 0, font: s.font, cs: csFont(s.font, probe2), size: clean ? (b.head ? { T: 20, 1: 16, 2: 14, 3: 12 }[b.head] : 11) : s.size, b: b.head ? (clean ? true : s.b) : false, i: b.head && !clean ? s.i : false, c: b.head ? s.c : base.c }; }
    function para(b, list, opt) {
      opt = opt || {}; var t = '', R = ref(b), sh = b.shift && !clean ? b.shift : 0;
      if (b.head) t += '<w:pStyle w:val="' + (b.head === 'T' ? 'Title' : 'Heading' + b.head) + '"/>'; else if (b.num) t += '<w:pStyle w:val="ListParagraph"/>'; else if (opt.style) t += '<w:pStyle w:val="' + opt.style + '"/>';
      if (b.pb && !clean) t += '<w:pageBreakBefore/>';
      if (b.num) t += '<w:numPr><w:ilvl w:val="' + b.num.lv + '"/><w:numId w:val="' + b.num.id + '"/></w:numPr>';
      if (!clean) {
        if (b.bb || b.bt) t += '<w:pBdr>' + (b.bt ? line('top', b.bt) : '') + (b.bb ? line('bottom', b.bb) : '') + '</w:pBdr>';
        if (b.shade) t += '<w:shd w:val="clear" w:color="auto" w:fill="' + b.shade + '"/>';
        if (b.tabs && b.tabs.length) { var seen = {}; t += '<w:tabs>' + b.tabs.map(function (q) { var at = tw(q.x + sh); if (seen[at] || at <= 0) return ''; seen[at] = 1; return '<w:tab w:val="' + q.k + '"' + (q.lead ? ' w:leader="' + q.lead + '"' : '') + ' w:pos="' + at + '"/>'; }).join('') + '</w:tabs>'; if (t.slice(-17) === '<w:tabs></w:tabs>') t = t.slice(0, -17); }
      }
      if (b.rtl) t += '<w:bidi/>';
      if (!clean) {
        var sp = ''; if (b.before > 0.8) sp += ' w:before="' + tw(b.before) + '"'; else if (b.head) sp += ' w:before="0"';
        if (opt.after > 1) sp += ' w:after="' + tw(opt.after) + '"';
        if (b.mult) sp += ' w:line="' + Math.round(240 * b.mult) + '" w:lineRule="auto"';
        if (sp) t += '<w:spacing' + sp + '/>';
        var i = b.ind || { l: 0, f: 0, r: 0 }, il = i.l + sh, s2 = '';
        if (!(b.num && b.std && !sh)) { if (Math.abs(il) > 0.5 || b.num) s2 += ' w:left="' + tw(il) + '"'; if (Math.abs(i.r) > 0.5) s2 += ' w:right="' + tw(i.r) + '"'; if (i.f < -0.5) s2 += ' w:hanging="' + tw(-i.f) + '"'; else if (i.f > 0.5) s2 += ' w:firstLine="' + tw(i.f) + '"'; else if (b.num) s2 += ' w:firstLine="0"'; }
        if (s2) t += '<w:ind' + s2 + '/>';
      } else if (opt.cell) t += '<w:spacing w:before="40" w:after="40" w:line="240" w:lineRule="auto"/>'; else if (opt.below && !b.head) t += '<w:spacing w:before="200"/>';
      if (b.jc && !(clean && b.jc === 'both')) t += '<w:jc w:val="' + b.jc + '"/>';
      if (opt.sect) t += opt.sect;
      var inner = opt.edge ? '' : marks();
      if (b.cb && !clean) inner += '<w:r><w:br w:type="column"/></w:r>';
      if (b.float && !clean) b.float.forEach(function (f) { inner += image(f.id, list, f.w, f.h, '', { x: f.x, y: f.y, page: 1, behind: f.behind }); });
      if (opt.before) inner += opt.before;
      return '<w:p>' + (t ? '<w:pPr>' + t + '</w:pPr>' : '') + inner + runs(b, R, list) + '</w:p>';
    }
    function line(side, l) { return '<w:' + side + ' w:val="single" w:sz="' + Math.max(2, Math.min(48, Math.round(l.w * 8))) + '" w:space="' + Math.round(l.s || 1) + '" w:color="' + (l.c === '000000' ? 'auto' : l.c) + '"/>'; }
    function tiny(sect, br) { return '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>' + (sect || '') + '<w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr></w:pPr>' + (br ? '<w:r><w:br w:type="' + br + '"/></w:r>' : '') + '</w:p>'; }
    /* pPr wants rPr before sectPr */
    function tinySect(sect, br, gap) { return '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="' + Math.max(20, tw(gap || 0)) + '" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr>' + sect + '</w:pPr>' + (br ? '<w:r><w:br w:type="' + br + '"/></w:r>' : '') + '</w:p>'; }

    /* ---- tables */
    function table(t, list, S) {
      var C = t.widths.length, sum = t.widths.reduce(function (a, b) { return a + b; }, 0), o1 = '<w:tbl><w:tblPr>', n = 0, full = true, i;
      t.rows.forEach(function (r) { r.cells.forEach(function (c) { if (!(c.b[0] && c.b[1] && c.b[2] && c.b[3])) full = false; }); });
      if (t.grid) full = false; var border = clean ? { c: 'A6A6A6', w: 0.5 } : t.line;
      function b(side, on, own) { var l = !clean && own || border; return on ? '<w:' + side + ' w:val="single" w:sz="' + Math.max(2, Math.round(l.w * 8)) + '" w:space="0" w:color="' + (l.c === '000000' ? 'auto' : l.c) + '"/>' : '<w:' + side + ' w:val="nil"/>'; }
      if (t.rtl) o1 += '<w:bidiVisual/>';
      o1 += '<w:tblW w:w="' + tw(sum) + '" w:type="dxa"/>';
      if (!clean) { var ind = t.rtl ? t.reg.x1 - t.x1 : t.x0 - t.reg.x0; o1 += '<w:tblInd w:w="' + tw(ind + (t.shift || 0)) + '" w:type="dxa"/>'; }
      if (full || clean) o1 += '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (s) { return b(s, true); }).join('') + '</w:tblBorders>';
      var mar = tw(clean ? 5.4 : t.pad), mar2 = tw(clean ? 5.4 : t.padR); o1 += '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="' + mar + '" w:type="dxa"/><w:right w:w="' + mar2 + '" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="04A0" w:firstRow="' + (t.head ? 1 : 0) + '" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>' + t.widths.map(function (w) { return '<w:gridCol w:w="' + tw(w) + '"/>'; }).join('') + '</w:tblGrid>';
      var hang = [];                                                                                    /* cells that reach down into the next rows */
      t.rows.forEach(function (r, ri) {
        if (r.pg) mark(r); var at = 0, row = '', cells = r.cells.map(function (c) { return { g: t.rtl ? C - c.c - c.cs : c.c, c: c }; }).sort(function (a, b2) { return a.g - b2.g; });
        function put(cs, inner, extra, c) {
          var w = 0; for (var k = at; k < at + cs; k++) w += t.widths[k];
          var bd = full || clean || !c ? '' : '<w:tcBorders>' + b('top', c.b[0], c.line) + b('left', c.b[t.rtl ? 1 : 3], c.line) + b('bottom', c.b[2], c.line) + b('right', c.b[t.rtl ? 3 : 1], c.line) + '</w:tcBorders>';
          row += '<w:tc><w:tcPr><w:tcW w:w="' + tw(w) + '" w:type="dxa"/>' + (cs > 1 ? '<w:gridSpan w:val="' + cs + '"/>' : '') + extra + bd + (c && c.shade && !clean ? '<w:shd w:val="clear" w:color="auto" w:fill="' + c.shade + '"/>' : '') + (c && c.bare && !clean ? '<w:tcMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar>' : '') + (c && c.up && !clean ? '<w:textDirection w:val="' + c.up + '"/>' : '') + (c && c.va && !clean ? '<w:vAlign w:val="' + c.va + '"/>' : '') + '</w:tcPr>' + (inner || '<w:p/>') + '</w:tc>'; at += cs;
        }
        function below() { var h = hang[at]; if (h && h.left > 0) { h.left--; var c = h.c; put(c.cs, '', '<w:vMerge/>', c); return true; } return false; }
        cells.forEach(function (q) {
          while (at < q.g) if (!below()) put(1, '', '', null);
          if (at > q.g) return;
          var first = q.g; hang[first] = null;
          put(q.c.cs, blocks(q.c.blocks, list, S, true), q.c.rs > 1 ? '<w:vMerge w:val="restart"/>' : '', q.c); if (q.c.rs > 1) hang[first] = { left: q.c.rs - 1, c: q.c };
        });
        while (at < C) if (!below()) put(1, '', '', null);
        o1 += '<w:tr><w:trPr>' + (clean || r.h > 320 ? '' : '<w:cantSplit/>') + (clean || !(r.h > 0) || (t.grid && r.h > 320) ? '' : '<w:trHeight w:val="' + Math.min(tw(Math.max(1, r.h - (t.loose ? 0.1 : 0.6) - (t.tight ? Math.min(1.4, 0.03 * r.h) : 0))), 28000) + '" w:hRule="atLeast"/>') + (ri < (t.head || 0) ? '<w:tblHeader/>' : '') + '</w:trPr>' + row + '</w:tr>'; n++;
      });
      return o1.replace(/<w:trPr><\/w:trPr>/g, '') + '</w:tbl>';
    }

    /* ---- a row of blocks */
    function blocks(list, rl, S, cell, end, gap) {
      var o1 = '', wait = '', n = list.length;
      list.forEach(function (b, i) {
        var last = i === n - 1 && end; if (!cell) mark(b);
        var ab = list[i - 1], air = !clean && b.t === 'p' && ab && ab.t === 'p' && b.shade && ab.shade && b.ground !== ab.ground && !b.pb && !b.cb && b.before > 1.5 ? b.before : 0;       /* two coloured lines: the space between them stays white */
        if (air) { o1 += '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="' + tw(air) + '" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr></w:pPr></w:p>'; b.before = 0; }
        if (b.t === 'p') { o1 += para(b, rl, { cell: cell, below: i && list[i - 1].t === 'table', before: wait, sect: last ? end : '', after: last ? gap : 0 }); wait = ''; if (last) end = null; return; }
        if (b.t === 'pic') {
          /* clean text has no pictures; the words that stand in a chart are kept as a line of text */
          if (clean) { if (b.crop && /\S/.test(b.alt)) o1 += '<w:p>' + marks() + '<w:r><w:t xml:space="preserve">' + x(b.alt) + '</w:t></w:r></w:p>'; return; }
          if (!media.get(b.id)) return;
          var w = b.x1 - b.x0, h = b.y1 - b.y0;
          if (b.beside) { var k = i + 1; while (list[k] && list[k].t === 'pic' && list[k].beside) k++; var next = list[k]; if (next && next.t === 'p') { wait += image(b.id, rl, w, h, b.alt, { x: b.x0, y: Math.max(-200, b.y0 - next.y0), page: 0 }); return; } }
          var W = b.reg.x1 - b.reg.x0, mid = (b.x0 + b.x1) / 2 - (b.reg.x0 + b.reg.x1) / 2, jc = Math.abs(mid) < Math.max(4, 0.02 * W) && w < 0.97 * W ? 'center' : b.reg.x1 - b.x1 < 4 && b.x0 - b.reg.x0 > 0.2 * W ? 'right' : '', left = !jc && Math.abs(b.x0 - b.reg.x0) > 1.5 ? b.x0 - b.reg.x0 : 0;
          o1 += '<w:p><w:pPr>' + (b.pb ? '<w:pageBreakBefore/>' : '') + '<w:spacing' + (b.before > 1 ? ' w:before="' + tw(b.before) + '"' : '') + ' w:line="240" w:lineRule="auto"/>' + (left ? '<w:ind w:left="' + tw(left) + '"/>' : '') + (jc ? '<w:jc w:val="' + jc + '"/>' : '') + '</w:pPr>' + marks() + (b.cb ? '<w:r><w:br w:type="column"/></w:r>' : '') + image(b.id, rl, w, h, b.alt) + '</w:p>'; return;
        }
        if (b.t === 'table') {
          var before = list[i - 1];
          if ((b.pb || b.cb) && !clean) o1 += tiny('', b.pb ? 'page' : 'column');
          else if (before && before.t === 'table' || (b.before > 2 && !clean) || clean) o1 += '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="' + Math.max(20, clean ? 120 : tw(Math.min(b.before || 4, 200))) + '" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr></w:pPr></w:p>';
          if (b.float && !clean) { var f = ''; b.float.forEach(function (q) { f += image(q.id, rl, q.w, q.h, '', { x: q.x, y: q.y, page: 1, behind: q.behind }); }); o1 += '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr>' + f + '</w:p>'; }
          o1 += table(b, rl, S);
          if (cell && i === n - 1) o1 += tiny();
        }
      });
      if (wait) o1 += '<w:p>' + wait + '</w:p>';
      if (end) o1 += (gap > 2 ? '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="' + tw(gap) + '" w:lineRule="exact"/></w:pPr></w:p>' : '') + tinySect(end);
      if (cell && !o1) o1 = '<w:p/>';
      return o1;
    }

    /* ---- pages and sections */
    var hcount = 0, water = !clean && doc.water, anyHead = !clean && !!water || !clean && doc.sections.some(function (s) { return s.hdr && (len(s.hdr.h) || len(s.hdr.f) || len(s.hdr.hEven) || len(s.hdr.fEven) || len(s.hdr.hFirst) || len(s.hdr.fFirst)); });
    function len(a) { return a ? a.length : 0; }
    function edge(z, list, kind) {
      var name = (z === 'h' ? 'header' : 'footer') + (++hcount) + '.xml', rl = [], tag = z === 'h' ? 'hdr' : 'ftr';
      var body = (list || []).map(function (b) { return para(b, rl, { edge: 1, style: z === 'h' ? 'Header' : 'Footer' }); }).join('') || '<w:p><w:pPr><w:pStyle w:val="' + (z === 'h' ? 'Header' : 'Footer') + '"/></w:pPr></w:p>';
      if (z === 'h' && water) body = body.replace('</w:p>', wash(hcount) + '</w:p>');
      files.push({ name: 'word/' + name, data: HEAD + '<w:' + tag + ' ' + NS + ' xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">' + body + '</w:' + tag + '>' });
      if (rl.length) files.push({ name: 'word/_rels/' + name + '.rels', data: HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rl.join('') + '</Relationships>' });
      parts.push([name, z === 'h' ? 'header' : 'footer']);
      return '<w:' + (z === 'h' ? 'header' : 'footer') + 'Reference w:type="' + kind + '" r:id="' + rel(rels, z === 'h' ? 'header' : 'footer', name) + '"/>';
    }
    /* DRAFT, COPY ... behind the text of every page, the way Word itself does it */
    function wash(n) {
      var q = water, deg = Math.round(((q.ang * 180 / Math.PI) % 360 + 360) % 360);
      return '<w:r><w:pict><v:shapetype id="_x0000_t136" coordsize="21600,21600" o:spt="136" adj="10800" path="m@7,l@8,m@5,21600l@6,21600e"><v:formulas><v:f eqn="sum #0 0 10800"/><v:f eqn="prod #0 2 1"/><v:f eqn="sum 21600 0 @1"/><v:f eqn="sum 0 0 @2"/><v:f eqn="sum 21600 0 @3"/><v:f eqn="if @0 @3 0"/><v:f eqn="if @0 21600 @1"/><v:f eqn="if @0 0 @2"/><v:f eqn="if @0 @4 21600"/><v:f eqn="mid @5 @6"/><v:f eqn="mid @8 @5"/><v:f eqn="mid @7 @8"/><v:f eqn="mid @6 @7"/><v:f eqn="sum @6 0 @5"/></v:formulas><v:path textpathok="t" o:connecttype="custom" o:connectlocs="@9,0;@10,10800;@11,21600;@12,10800" o:connectangles="270,180,90,0"/><v:textpath on="t" fitshape="t"/><v:handles><v:h position="#0,bottomRight" xrange="6629,14971"/></v:handles><o:lock v:ext="edit" text="t" shapetype="t"/></v:shapetype><v:shape id="PowerPlusWaterMarkObject' + n + '" o:spid="_x0000_s' + (2048 + n) + '" type="#_x0000_t136" style="position:absolute;margin-left:0;margin-top:0;width:' + Math.round(q.len) + 'pt;height:' + Math.round(q.sz * 0.9) + 'pt;rotation:' + deg + ';z-index:-251658752;mso-position-horizontal:center;mso-position-horizontal-relative:margin;mso-position-vertical:center;mso-position-vertical-relative:margin" o:allowincell="f" fillcolor="#' + q.c + '" stroked="f"><v:textpath style="font-family:&quot;Arial&quot;;font-size:1pt' + (q.b ? ';font-weight:bold' : '') + '" string="' + x(q.s) + '"/></v:shape></w:pict></w:r>';
    }
    function sect(S, n) {
      if (water && !S.hdr && S.type !== 'continuous') S.hdr = { h: [], f: [] };
      var t = '<w:sectPr>', m = S.m, l = m.l, r = m.r, c = '';
      if (anyHead && S.hdr) {
        ['h', 'f'].forEach(function (z) { t += edge(z, S.hdr[z], 'default'); if (doc.evenOdd) t += edge(z, S.hdr[z + 'Even'] || S.hdr[z], 'even'); if (S.first) t += edge(z, S.hdr[z + 'First'], 'first'); });
      }
      if (n) t += '<w:type w:val="' + S.type + '"/>';
      t += '<w:pgSz w:w="' + tw(S.w) + '" w:h="' + tw(S.h) + '"' + (S.w > S.h ? ' w:orient="landscape"' : '') + '/>';
      if (S.cols) {
        var k = S.cols.slice().sort(function (a, b) { return a.x0 - b.x0; }), ar = S.cols[0].x0 > S.cols[S.cols.length - 1].x0 && S.cols.length > 1; l = k[0].x0; r = Math.max(8, S.w - k[k.length - 1].x1 - 2);
        var ws = k.map(function (q) { return q.x1 - q.x0; }), g = k.slice(1).map(function (q, i) { return q.x0 - k[i].x1; }), W = S.w - l - r, same = Math.max.apply(null, ws) < 1.06 * Math.min.apply(null, ws);
        if (same) c = '<w:cols w:num="' + k.length + '" w:space="' + tw(g.reduce(function (a, b) { return a + b; }, 0) / g.length) + '"/>';
        else { var tot = tw(W), us = k.map(function (q, i) { return i < k.length - 1 ? [tw(k[i + 1].x0 - q.x0 - Math.max(4, g[i] - 2)), tw(Math.max(4, g[i] - 2))] : [0, 0]; }), sum = us.reduce(function (a, b) { return a + b[0] + b[1]; }, 0); us[us.length - 1][0] = Math.max(200, tot - sum); c = '<w:cols w:num="' + k.length + '" w:equalWidth="0">' + us.map(function (q, i) { return '<w:col w:w="' + q[0] + '"' + (i < us.length - 1 ? ' w:space="' + q[1] + '"' : '') + '/>'; }).join('') + '</w:cols>'; }
        if (ar) c += '<w:bidi/>';
      } else c = '<w:cols w:space="720"/>';
      t += '<w:pgMar w:top="' + tw(m.t) + '" w:right="' + tw(r) + '" w:bottom="' + tw(m.b) + '" w:left="' + tw(l) + '" w:header="' + tw(S.hy ? Math.min(S.hy, m.t) : Math.min(36, m.t / 2)) + '" w:footer="' + tw(S.fy ? Math.min(S.fy, m.b) : Math.min(36, m.b / 2)) + '" w:gutter="0"/>';
      if (S.frame) { var f = S.frame, sp = function (v) { return Math.max(0, Math.min(31, Math.round(v))); }; t += '<w:pgBorders w:offsetFrom="page">' + [['top', f.y0], ['left', f.x0], ['bottom', S.h - f.y1], ['right', S.w - f.x1]].map(function (q) { return '<w:' + q[0] + ' w:val="single" w:sz="' + Math.max(2, Math.min(48, Math.round(f.w * 8))) + '" w:space="' + sp(q[1]) + '" w:color="' + (f.c === '000000' ? 'auto' : f.c) + '"/>'; }).join('') + '</w:pgBorders>'; }
      if (S.start && S.start !== 1) t += '<w:pgNumType w:start="' + S.start + '"/>';
      var bi = c.indexOf('<w:bidi/>') >= 0; c = c.replace('<w:bidi/>', '');
      t += c + (S.first && anyHead ? '<w:titlePg/>' : '') + (bi ? '<w:bidi/>' : '');
      return t + '</w:sectPr>';
    }

    var body = '';
    if (clean) {
      var one = []; doc.sections.forEach(function (s) { one = one.concat(s.blocks); }); var A = o.letter ? [612, 792] : [595.3, 841.9];
      body = blocks(one, rels, null, false) + '<w:sectPr><w:pgSz w:w="' + tw(A[0]) + '" w:h="' + tw(A[1]) + '"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/><w:cols w:space="720"/></w:sectPr>';
    } else doc.sections.forEach(function (S, i) { var end = i === doc.sections.length - 1, s = sect(S, i); body += blocks(S.blocks, rels, S, false, end ? null : s, end ? 0 : doc.sections[i + 1].gap || 0) + (end ? s : ''); });
    if (!/<w:p[ >\/]/.test(body)) body = '<w:p/>' + body;
    if (/<\/w:p><w:sectPr>/.test(body) && !clean && doc.sections.length > 1 && !doc.sections[doc.sections.length - 1].blocks.length) body = body.replace(/(<w:sectPr>(?![\s\S]*<w:sectPr>))/, tiny() + '$1');
    if (/<\/w:tbl><w:sectPr>/.test(body)) body = body.replace(/<\/w:tbl>(<w:sectPr>(?![\s\S]*<w:sectPr>))/, '</w:tbl>' + tiny() + '$1');

    /* ---- the other files of a .docx */
    function font(f, cs) { return '<w:rFonts w:ascii="' + x(f) + '" w:hAnsi="' + x(clean ? f : high(f)) + '" w:eastAsia="' + x(f) + '" w:cs="' + x(cs) + '"/>'; }
    var bf = clean ? (indic ? 'Nirmala UI' : 'Calibri') : base.font, bc = clean ? (indic ? 'Nirmala UI' : arab ? 'Arial' : 'Calibri') : baseCs, bz = clean ? 22 : Math.round(base.size * 2), bi2 = o.lang === 'ur' || arab > indic ? 'ur-PK' : 'hi-IN';
    var st = HEAD + '<w:styles ' + NS + '><w:docDefaults><w:rPrDefault><w:rPr>' + font(bf, bc) + '<w:sz w:val="' + bz + '"/><w:szCs w:val="' + bz + '"/><w:lang w:val="' + (o.locale || 'en-IN') + '" w:eastAsia="en-US" w:bidi="' + bi2 + '"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="' + (clean ? 160 : 0) + '" w:line="' + Math.round(240 * mult) + '" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/>' + (!clean && base.c !== '000000' ? '<w:rPr><w:color w:val="' + base.c + '"/></w:rPr>' : '') + '</w:style>' +
      '<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/><w:unhideWhenUsed/></w:style>' +
      '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:unhideWhenUsed/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>';
    ['T', 1, 2, 3].forEach(function (lv) {
      var h = heads[lv]; if (!h) return; var s = clean ? { font: bf, size: { T: 20, 1: 16, 2: 14, 3: 12 }[lv], b: true, i: false, c: '000000' } : h;
      st += '<w:style w:type="paragraph" w:styleId="' + (lv === 'T' ? 'Title' : 'Heading' + lv) + '"><w:name w:val="' + (lv === 'T' ? 'Title' : 'heading ' + lv) + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="' + (lv === 'T' ? 10 : 9) + '"/><w:qFormat/><w:pPr><w:keepNext/><w:keepLines/>' + (clean ? '<w:spacing w:before="' + (lv === 'T' ? 0 : 240) + '" w:after="' + (lv === 'T' ? 200 : 80) + '"/>' : '') + (lv === 'T' ? '' : '<w:outlineLvl w:val="' + (lv - 1) + '"/>') + '</w:pPr><w:rPr>' + (s.font !== bf || clean ? font(s.font, csFont(s.font, probe)) : '') + (s.b ? '<w:b/><w:bCs/>' : '') + (s.i ? '<w:i/><w:iCs/>' : '') + (s.c !== base.c && !clean ? '<w:color w:val="' + (s.c === '000000' ? 'auto' : s.c) + '"/>' : '') + '<w:sz w:val="' + Math.round(s.size * 2) + '"/><w:szCs w:val="' + Math.round(s.size * 2) + '"/></w:rPr></w:style>';
    });
    st += '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="34"/><w:qFormat/>' + (clean ? '<w:pPr><w:contextualSpacing/></w:pPr>' : '') + '</w:style><w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:uiPriority w:val="99"/><w:unhideWhenUsed/><w:rPr>' + (clean ? '<w:color w:val="0563C1"/>' : '') + '<w:u w:val="single"/></w:rPr></w:style>';
    if (anyHead) st += '<w:style w:type="paragraph" w:styleId="Header"><w:name w:val="header"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="99"/><w:unhideWhenUsed/><w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr></w:style><w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="99"/><w:unhideWhenUsed/><w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr></w:style>';
    st += '</w:styles>';

    var nm = '';
    if (doc.nums.length) {
      nm = HEAD + '<w:numbering ' + NS + '>';
      doc.nums.forEach(function (n, i) {
        nm += '<w:abstractNum w:abstractNumId="' + i + '"><w:multiLevelType w:val="multilevel"/>';
        n.lv.forEach(function (v, k) {
          var left = clean ? 36 * (k + 1) : v.left, hg = clean ? 18 : v.hang, rp = '';
          if (v.text) rp = /[\u2022\u2013\u2014*-]/.test(v.text) ? '' : '<w:rFonts w:ascii="Segoe UI Symbol" w:hAnsi="Segoe UI Symbol" w:cs="Segoe UI Symbol" w:hint="default"/>';
          if (v.st.b) rp += '<w:b/><w:bCs/>'; if (!clean && v.st.c !== base.c) rp += '<w:color w:val="' + (v.st.c === '000000' ? 'auto' : v.st.c) + '"/>'; if (!clean && v.st.size !== base.size) rp += '<w:sz w:val="' + Math.round(v.st.size * 2) + '"/><w:szCs w:val="' + Math.round(v.st.size * 2) + '"/>';
          nm += '<w:lvl w:ilvl="' + k + '"><w:start w:val="' + Math.max(1, v.start) + '"/><w:numFmt w:val="' + v.fmt + '"/><w:lvlText w:val="' + x(v.text || v.pre + '%' + (k + 1) + v.post) + '"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="' + tw(left) + '" w:hanging="' + tw(hg) + '"/></w:pPr>' + (rp ? '<w:rPr>' + rp + '</w:rPr>' : '') + '</w:lvl>';
        });
        nm += '</w:abstractNum>';
      });
      doc.nums.forEach(function (n, i) { nm += '<w:num w:numId="' + (i + 1) + '"><w:abstractNumId w:val="' + i + '"/></w:num>'; });
      nm += '</w:numbering>';
    }
    var set = HEAD + '<w:settings ' + NS + '><w:zoom w:percent="100"/>' + (doc.evenOdd && anyHead ? '<w:evenAndOddHeaders/>' : '') + '<w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat><w:themeFontLang w:val="' + (o.locale || 'en-IN') + '" w:bidi="' + bi2 + '"/><w:decimalSymbol w:val="."/><w:listSeparator w:val=","/></w:settings>';
    rel(rels, 'styles', 'styles.xml'); rel(rels, 'settings', 'settings.xml'); if (nm) rel(rels, 'numbering', 'numbering.xml');
    var now = new Date().toISOString().replace(/\.\d+Z/, 'Z');
    var ct = HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + Object.keys(types).map(function (t) { return '<Default Extension="' + t + '" ContentType="image/' + t + '"/>'; }).join('') +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' + (nm ? '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' : '') + parts.map(function (p) { return '<Override PartName="/word/' + p[0] + '" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.' + p[1] + '+xml"/>'; }).join('') + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>';
    var all = [{ name: '[Content_Types].xml', data: ct },
      { name: '_rels/.rels', data: HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + REL + 'officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: 'docProps/core.xml', data: HEAD + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + x(o.title || '') + '</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created></cp:coreProperties>' },
      { name: 'word/document.xml', data: HEAD + '<w:document ' + NS + '><w:body>' + body + '</w:body></w:document>' },
      { name: 'word/_rels/document.xml.rels', data: HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rels.join('') + '</Relationships>' },
      { name: 'word/styles.xml', data: st }, { name: 'word/settings.xml', data: set }].concat(nm ? [{ name: 'word/numbering.xml', data: nm }] : [], files);
    return window.ZIP.write(all, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  }

  window.DOCX = { write: write };
})();
