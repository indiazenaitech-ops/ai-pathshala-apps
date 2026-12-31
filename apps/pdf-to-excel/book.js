/* Excel to PDF, step 2: reads an .xlsx (a zip with XML inside).
   BOOK.open(bytes, { needKruti }) -> { sheets: [{ name, hidden }], sheet(i, fmt) -> grid, css }     throws 'oldxls', 'locked', 'notxlsx'
   BOOK.table(rows) -> a book from a CSV
     grid: { name, rtl, cols: [{ w (pt), hidden }], rows: [{ h, hidden, set, c: [cell] }], merges, head: [first, last] | null, land, area, breaks, lines, notes }
     cell: { s: text, k: number of the style, t: 'n' | 's' | 'b' | 'e', color }
   The values are the ones stored in the file: no formula is calculated here, and none is run. */
(function () {
  'use strict';
  var MAXROWS = 20000, MAXCOLS = 500;
  function get(zip, name) { var f = Object.prototype.hasOwnProperty.call(zip, name) ? zip[name] : null; return f ? f() : null; }
  function parse(u) { var d = new DOMParser().parseFromString(new TextDecoder().decode(u).replace(/^\uFEFF/, ''), 'application/xml'); return d.getElementsByTagName('parsererror').length ? null : d; }
  function kids(e, n) { var a = []; for (var k = e && e.firstElementChild; k; k = k.nextElementSibling) if (!n || k.localName === n) a.push(k); return a; }
  function one(e, n) { for (var k = e && e.firstElementChild; k; k = k.nextElementSibling) if (k.localName === n) return k; return null; }
  function num(e, a, d) { var v = e ? parseFloat(e.getAttribute(a)) : NaN; return isFinite(v) ? v : d; }
  function on(e, a, d) { var v = e ? e.getAttribute(a) : null; return v === null ? !!d : v === '1' || v === 'true' || v === 'on'; }
  function find(b, s) { var n = Math.min(b.length, 4e6) - s.length, c = s.charCodeAt(0); for (var i = 0; i < n; i++) if (b[i] === c) { var k = 1; while (k < s.length && b[i + k] === s.charCodeAt(k)) k++; if (k === s.length) return true; } return false; }
  function col(s) { var n = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i) & 95; if (c < 65 || c > 90) break; n = n * 26 + c - 64; } return n - 1; }
  function ref(s) { var m = /^\$?([A-Za-z]{1,3})\$?(\d+)(?::\$?([A-Za-z]{1,3})\$?(\d+))?$/.exec(s || ''); return m ? { c0: col(m[1]), r0: +m[2] - 1, c1: col(m[3] || m[1]), r1: +(m[4] || m[2]) - 1 } : null; }
  function words(si) { var s = ''; for (var k = si.firstElementChild; k; k = k.nextElementSibling) { if (k.localName === 't') s += k.textContent; else if (k.localName === 'r') { var t = one(k, 't'); if (t) s += t.textContent; } } return s.indexOf('_x') < 0 ? s : s.replace(/_x([0-9A-Fa-f]{4})_/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/\r/g, ''); }

  /* ---------------------------------------------------------------- colours */
  var PAL = '000000FFFFFFFF000000FF000000FFFFFF00FF00FF00FFFF800000008000000080808000800080008080C0C0C08080809999FF993366FFFFCCCCFFFF660066FF80800066CCCCCCFF000080FF00FFFFFF0000FFFF8000808000000080800000FF00CCFFCCFFFFCCFFCCFFFF9999CCFFFF99CCCC99FFFFCC993366FF33CCCC99CC00FFCC00FF9900FF6600666699969696003366339966003300333300993300993366333399333333';
  function tint(hex, t) {
    if (!t) return hex; var r = parseInt(hex.slice(0, 2), 16) / 255, g = parseInt(hex.slice(2, 4), 16) / 255, b = parseInt(hex.slice(4), 16) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    l = t < 0 ? l * (1 + t) : l * (1 - t) + t; var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(h % 2 - 1)), o = l - c / 2, q = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x];
    return q.map(function (v) { return ('0' + Math.round(Math.max(0, Math.min(1, v + o)) * 255).toString(16)).slice(-2); }).join('').toUpperCase();
  }
  var THEME = ['FFFFFF', '000000', 'E7E6E6', '44546A', '4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47', '0563C1', '954F72'];

  /* ---------------------------------------------------------------- fonts: the one of the file first, then what a phone has */
  function family(n) {
    n = String(n || 'Calibri').replace(/["\\<>{};]/g, ''); var mono = /courier|consol|mono|lucida con/i.test(n), serif = /times|cambria|georgia|garamond|book|serif|roman|palatino|constantia/i.test(n) && !/sans/i.test(n);
    return '"' + n + '",' + (mono ? '"Courier New",monospace' : serif ? '"Times New Roman",serif' : (/^calibri|aptos/i.test(n) ? 'Calibri,Carlito,' : '') + 'Arial,Roboto,sans-serif');
  }
  var LINE = { hair: '.5pt dotted', thin: '.75pt solid', medium: '1.5pt solid', thick: '2.25pt solid', dashed: '.75pt dashed', dotted: '.75pt dotted', 'double': '2.25pt double', mediumDashed: '1.5pt dashed', dashDot: '.75pt dashed', mediumDashDot: '1.5pt dashed', dashDotDot: '.75pt dotted', mediumDashDotDot: '1.5pt dotted', slantDashDot: '1.5pt dashed' };

  async function open(bytes, o) {
    o = o || {};
    if (bytes[0] === 0xD0 && bytes[1] === 0xCF) throw new Error(find(bytes, 'E\0n\0c\0r\0y\0p\0t\0e\0d\0P\0a\0c\0k\0a\0g\0e') ? 'locked' : 'oldxls');
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4B) throw new Error('notxlsx');
    var zip = window.ZIP.read(bytes), main = 'xl/workbook.xml', B = { sheets: [], css: '', xfs: [] };
    function part(name) { var u = get(zip, name); return u ? parse(u) : null; }
    function path(s) { var a = []; s.split('/').forEach(function (q) { if (q === '..') a.pop(); else if (q !== '.' && q) a.push(q); }); return a.join('/'); }
    function rels(name) { var m = {}, d = part(name.replace(/([^\/]*)$/, '_rels/$1.rels')); kids(d && d.documentElement).forEach(function (r) { var t = r.getAttribute('Target') || ''; m[r.getAttribute('Id')] = { type: (r.getAttribute('Type') || '').replace(/^.*\//, ''), to: r.getAttribute('TargetMode') === 'External' ? '' : t.charAt(0) === '/' ? t.slice(1) : path(name.replace(/[^\/]*$/, '') + t) }; }); return m; }
    var top = part('_rels/.rels'); kids(top && top.documentElement).forEach(function (r) { if (/\/officeDocument$/.test(r.getAttribute('Type') || '')) main = (r.getAttribute('Target') || main).replace(/^\//, ''); });
    var wb = part(main); if (!wb || wb.documentElement.localName !== 'workbook') throw new Error('notxlsx');
    var R = rels(main), root = wb.documentElement, dir = main.replace(/[^\/]*$/, ''), old = on(one(root, 'workbookPr'), 'date1904');
    function byType(t, name) { for (var k in R) if (R[k].type === t) return part(R[k].to); return part(dir + name); }

    /* ---- theme, texts, styles */
    var th = byType('theme', 'theme/theme1.xml'), theme = THEME.slice(), sc = th && one(one(th.documentElement, 'themeElements'), 'clrScheme');
    if (sc) ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'].forEach(function (n, i) { var c = one(sc, n), q = c && c.firstElementChild, h = q && (q.getAttribute('lastClr') || q.getAttribute('val')); if (/^[0-9A-Fa-f]{6}$/.test(h || '')) theme[i] = h.toUpperCase(); });
    var st = byType('styles', 'styles.xml'), sr = st && st.documentElement, fmts = {}, pal = PAL;
    var own = sr && one(one(sr, 'colors'), 'indexedColors'); if (own) pal = kids(own).map(function (c) { return (c.getAttribute('rgb') || 'FF000000').slice(-6); }).slice(8).join('');
    function color(c) { if (!c) return ''; var h = c.getAttribute('rgb'), i; if (h) h = h.slice(-6); else if ((i = c.getAttribute('theme')) !== null) h = theme[+i] || ''; else if ((i = c.getAttribute('indexed')) !== null) h = +i < 8 ? pal.slice(+i * 6, +i * 6 + 6) : +i < 64 ? pal.slice((+i - 8) * 6, (+i - 8) * 6 + 6) : ''; if (!/^[0-9A-Fa-f]{6}$/.test(h || '')) return ''; return '#' + tint(h.toUpperCase(), num(c, 'tint', 0)); }
    kids(one(sr, 'numFmts')).forEach(function (n) { fmts[n.getAttribute('numFmtId')] = n.getAttribute('formatCode'); });
    var fonts = kids(one(sr, 'fonts')).map(function (f) {
      function flag(n) { var e = one(f, n); return e ? on(e, 'val', true) : false; } var u = one(f, 'u'), nm = one(f, 'name') || one(f, 'rFont'), va = one(f, 'vertAlign');
      return { b: flag('b'), i: flag('i'), s: flag('strike'), u: u && u.getAttribute('val') !== 'none', z: num(one(f, 'sz'), 'val', 11), c: color(one(f, 'color')), n: nm ? nm.getAttribute('val') : 'Calibri', v: va ? va.getAttribute('val') : '' };
    }), fills = kids(one(sr, 'fills')).map(function (f) {
      var p = one(f, 'patternFill'), g = one(f, 'gradientFill'); if (g) { var stp = one(g, 'stop'); return color(one(stp, 'color')); } if (!p) return ''; var ty = p.getAttribute('patternType'); if (!ty || ty === 'none') return ''; if (ty === 'solid') return color(one(p, 'fgColor')) || ''; return /gray125|gray0625/i.test(ty) ? (one(p, 'fgColor') || one(p, 'bgColor') ? '#EDEDED' : '') : color(one(p, 'bgColor')) || '#DDDDDD';
    }), borders = kids(one(sr, 'borders')).map(function (b) { var q = {}; ['left', 'right', 'top', 'bottom'].forEach(function (k) { var e = one(b, k) || (k === 'left' ? one(b, 'start') : k === 'right' ? one(b, 'end') : null), ty = e && e.getAttribute('style'); if (LINE[ty]) q[k] = LINE[ty] + ' ' + (color(one(e, 'color')) || '#000'); }); return q; });
    if (!fonts.length) fonts = [{ z: 11, n: 'Calibri', c: '' }];
    var css = [];
    kids(one(sr, 'cellXfs')).forEach(function (x, i) {
      var f = fonts[num(x, 'fontId', 0)] || fonts[0], bg = fills[num(x, 'fillId', 0)] || '', b = borders[num(x, 'borderId', 0)] || {}, id = x.getAttribute('numFmtId') || '0', a = one(x, 'alignment'), h = a && a.getAttribute('horizontal') || '', va = a && a.getAttribute('vertical') || 'bottom', turn = num(a, 'textRotation', 0), ind = num(a, 'indent', 0), s = '';
      s += 'font:' + (f.i ? 'italic ' : '') + (f.b ? '700 ' : '400 ') + f.z + 'pt/1.22 ' + family(f.n) + ';'; if (f.c && f.c !== '#000000') s += 'color:' + f.c + ';'; if (f.u || f.s) s += 'text-decoration:' + (f.u ? 'underline ' : '') + (f.s ? 'line-through' : '') + ';'; if (bg) s += 'background-color:' + bg + ';';
      for (var k in b) s += 'border-' + k + ':' + b[k] + ';'; s += 'vertical-align:' + (va === 'center' ? 'middle' : va === 'top' ? 'top' : 'bottom') + ';'; if (ind) s += 'padding-inline-' + (h === 'right' ? 'end' : 'start') + ':' + (2 + ind * 7) + 'pt;';
      var X = { fmt: fmts[id] || window.NUMFMT.BUILT[id] || 'General', h: h, wrap: on(a, 'wrapText') || h === 'justify' || h === 'distributed' || va === 'justify', up: turn >= 80 && turn < 180 ? (turn > 90 ? 2 : 1) : turn === 255 ? 3 : 0, bold: !!f.b, z: f.z, font: (f.i ? 'italic ' : '') + (f.b ? '700 ' : '') + f.z + 'pt ' + family(f.n), kruti: /kruti|devlys/i.test(f.n), bg: !!bg, line: Object.keys(b).length, border: b };
      B.xfs.push(X); css.push('.px-t .xs' + i + '{' + s + '}');
    });
    if (!B.xfs.length) { B.xfs.push({ fmt: 'General', h: '', z: 11, font: '11pt ' + family('Calibri'), border: {} }); css.push('.px-t .xs0{font:400 11pt/1.22 ' + family('Calibri') + ';vertical-align:bottom}'); }
    B.css = css.join('\n');
    if (o.needKruti && B.xfs.some(function (x) { return x.kruti; })) o.kruti = await o.needKruti();
    var ss = byType('sharedStrings', 'sharedStrings.xml'), strings = null; function text(i) { if (!strings) strings = kids(ss && ss.documentElement, 'si'); var e = strings[i]; if (e && typeof e !== 'string') e = strings[i] = words(e); return e || ''; }

    /* ---- the sheets and the names that belong to them */
    kids(one(root, 'sheets')).forEach(function (s) { var id = null; for (var i = 0; i < s.attributes.length; i++) if (s.attributes[i].localName === 'id' && s.attributes[i].name !== 'sheetId') id = s.attributes[i].value; var r = R[id]; B.sheets.push({ name: s.getAttribute('name') || '', hidden: /hidden/i.test(s.getAttribute('state') || ''), path: r && r.type === 'worksheet' ? r.to : '', chart: !r || r.type !== 'worksheet' }); });
    var defs = {}; kids(one(root, 'definedNames')).forEach(function (d) { var n = d.getAttribute('name'), i = d.getAttribute('localSheetId'); if (i !== null && /^_xlnm\.Print_(Titles|Area)$/i.test(n)) (defs[i] = defs[i] || {})[/Titles/i.test(n) ? 'titles' : 'area'] = d.textContent; });
    if (!B.sheets.some(function (s) { return s.path; })) throw new Error('notxlsx');

    B.sheet = function (i, F) {
      var S = B.sheets[i], G = { name: S.name, rtl: false, cols: [], rows: [], merges: [], head: null, land: false, area: null, breaks: {}, lines: false, notes: { fmt: 0, calc: 0, pics: 0, hidden: 0, rules: 0, cut: 0, kruti: 0 } }, d = S.path ? part(S.path) : null, ws = d && d.documentElement;
      if (!ws) { G.notes.pics = S.chart ? 1 : 0; return G; }
      F = Object.assign({ date1904: old }, F || {}); var N = G.notes, defs1 = defs[i] || {}, fp = one(ws, 'sheetFormatPr'), dw = num(fp, 'defaultColWidth', 0) || num(fp, 'baseColWidth', 8) + 1.140625, dh = num(fp, 'defaultRowHeight', 15), hideRows = on(fp, 'zeroHeight'), sv = one(one(ws, 'sheetViews'), 'sheetView');
      function pt(w) { return Math.floor((256 * w + 18) / 256 * 7) * 0.75; }
      G.rtl = on(sv, 'rightToLeft'); var po = one(ws, 'printOptions'), ps = one(ws, 'pageSetup'); G.lines = on(po, 'gridLines'); G.land = ps ? ps.getAttribute('orientation') === 'landscape' : false; G.dw = pt(dw); G.dh = dh;
      var set = []; kids(one(ws, 'cols')).forEach(function (c) { for (var k = num(c, 'min', 1) - 1, z = Math.min(MAXCOLS, num(c, 'max', 1)); k < z; k++) set[k] = { w: pt(num(c, 'width', dw)), hidden: on(c, 'hidden') || num(c, 'width', dw) === 0 }; });
      var last = -1, wide = -1, r = -1, sd = one(ws, 'sheetData');
      for (var e = sd && sd.firstElementChild; e; e = e.nextElementSibling) {
        if (e.localName !== 'row') continue; var rn = e.getAttribute('r'); r = rn ? +rn - 1 : r + 1; if (r >= MAXROWS) { N.cut = MAXROWS; break; }
        var q = { h: num(e, 'ht', 0), set: on(e, 'customHeight'), hidden: on(e, 'hidden') || (hideRows && !e.hasAttribute('ht')), c: [] }, x = -1, seen = false;
        for (var c = e.firstElementChild; c; c = c.nextElementSibling) {
          if (c.localName !== 'c') continue; var at = c.getAttribute('r'); x = at ? col(at) : x + 1; if (x >= MAXCOLS) break;
          var k = +(c.getAttribute('s') || 0), ty = c.getAttribute('t') || 'n', vE = one(c, 'v'), v = vE ? vE.textContent : '', X = B.xfs[k] || B.xfs[0], cell = { s: '', k: B.xfs[k] ? k : 0, t: 's', color: '' }, val;
          if (ty === 's') val = v === '' ? '' : text(+v); else if (ty === 'inlineStr') val = one(c, 'is') ? words(one(c, 'is')) : ''; else if (ty === 'str') val = v; else if (ty === 'b') { val = null; if (v !== '') { cell.t = 'b'; cell.s = v === '1' || v === 'true' ? 'TRUE' : 'FALSE'; } } else if (ty === 'e') { val = null; cell.t = 'e'; cell.s = v; }
          else if (ty === 'd') { var iso = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d)(?::(\d\d))?)?/.exec(v); val = iso ? (Date.UTC(+iso[1], iso[2] - 1, +iso[3]) - Date.UTC(1899, 11, 30)) / 864e5 + ((+iso[4] || 0) * 3600 + (+iso[5] || 0) * 60 + (+iso[6] || 0)) / 86400 : v; }
          else val = v === '' ? '' : isFinite(+v) ? +v : v;
          if (val === '' && one(c, 'f') && ty !== 'str') N.calc++;
          if (typeof val === 'number') { cell.t = 'n'; var t = window.NUMFMT.text(val, X.fmt, F); if (t) { cell.s = t.s; cell.color = t.color; } else { cell.s = String(val); N.fmt++; } }
          else if (val) { if (X.kruti && o.kruti) { val = o.kruti(val); N.kruti = 1; } var tt = X.fmt === 'General' || X.fmt === '@' ? null : window.NUMFMT.text(val, X.fmt, F); cell.s = tt ? tt.s : val; }
          if (cell.s || X.bg || X.line) { q.c[x] = cell; if (cell.s || X.line) { seen = true; if (x > wide) wide = x; } }
        }
        G.rows[r] = q; if (seen) last = r;
      }
      kids(one(ws, 'mergeCells')).forEach(function (m) { var a = ref(m.getAttribute('ref')); if (a && a.r0 <= last && a.c0 < MAXCOLS && (a.r1 > a.r0 || a.c1 > a.c0)) { a.r1 = Math.min(a.r1, MAXROWS); G.merges.push(a); var y = G.rows[a.r0], full = y && y.c[a.c0]; if (full && full.s) { last = Math.max(last, a.r1); wide = Math.max(wide, Math.min(MAXCOLS - 1, a.c1)); } } });
      G.merges.forEach(function (a) { a.r1 = Math.min(a.r1, last); a.c1 = Math.min(a.c1, wide); });
      var area = defs1.area ? ref(String(defs1.area).split(',')[0].replace(/^.*!/, '')) : null; if (area && area.r0 <= last && area.c0 <= wide) { G.area = area; last = Math.min(last, area.r1); wide = Math.min(wide, area.c1); }
      G.rows.length = last + 1; for (r = 0; r <= last; r++) { if (!G.rows[r]) G.rows[r] = { h: 0, set: false, hidden: hideRows, c: [] }; if (G.rows[r].hidden) N.hidden = 1; if (area && G.area && r < area.r0) G.rows[r].hidden = true; }
      for (x = 0; x <= wide; x++) { var w = set[x] || { w: G.dw, hidden: false }; if (w.hidden && !G.area) N.hidden = 1; G.cols.push({ w: w.w, hidden: w.hidden || (G.area ? x < area.c0 : false) }); }
      kids(one(ws, 'rowBreaks')).forEach(function (b) { if (on(b, 'man')) G.breaks[num(b, 'id', 0)] = 1; });
      if (kids(ws, 'conditionalFormatting').length) N.rules = 1;
      /* "Format as table": the colours stand in the name of the look, not in the cells */
      var rl = (one(ws, 'drawing') || one(ws, 'tableParts') || one(ws, 'legacyDrawing')) ? rels(S.path) : {};
      Object.keys(rl).forEach(function (id) {
        var z = rl[id]; if (z.type === 'drawing') { var dr = part(z.to); if (dr && dr.documentElement.firstElementChild) N.pics = 1; }
        if (z.type !== 'table') return; var tb = part(z.to), tr = tb && tb.documentElement, a = tr && ref(tr.getAttribute('ref')), inf = tr && one(tr, 'tableStyleInfo'), nm = /TableStyle(Light|Medium|Dark)(\d+)/.exec(inf && inf.getAttribute('name') || ''); if (!a) return;
        var hd = num(tr, 'headerRowCount', 1); if (hd && !G.head) G.head = [a.r0, a.r0]; if (!nm) return; var ac = (+nm[2] - 1) % 7, main1 = theme[ac ? 3 + ac : 1], full = nm[1] !== 'Light' || +nm[2] > 7 && +nm[2] < 15, band = on(inf, 'showRowStripes') && !(nm[1] === 'Light' && +nm[2] > 14);
        for (var y = a.r0; y <= Math.min(a.r1, last); y++) for (var c = a.c0; c <= Math.min(a.c1, wide); c++) { var hdr = hd && y === a.r0, row = G.rows[y]; if (!hdr && !(band && (y - a.r0 - hd) % 2 === 0)) continue; var ce = row.c[c] || (row.c[c] = { s: '', k: 0, t: 's', color: '' }), X = B.xfs[ce.k]; if (!X.bg) ce.x = hdr ? (full ? 'font-weight:700;color:#fff;background-color:#' + main1 : 'font-weight:700;border-bottom:.75pt solid #' + main1) : 'background-color:#' + tint(main1, ac ? 0.8 : 0.85); }
      });
      /* the heading: what the file repeats itself, else the first row that looks like one */
      var ti = defs1.titles && /\$(\d+):\$(\d+)/.exec(defs1.titles); if (ti) G.head = [+ti[1] - 1, Math.min(last, +ti[2] - 1)]; else if (!G.head) G.head = guess(G, one(sv, 'pane'), B); if (G.head && G.head[1] - G.head[0] > 9) G.head = null;
      return G;
    };
    return B;
  }
  function filled(row) { var n = 0; row && row.c.forEach(function (c) { if (c && c.s) n++; }); return n; }
  function guess(G, pane, B) {
    var n = G.rows.length, cut = pane && /frozen/.test(pane.getAttribute('state') || '') ? num(pane, 'ySplit', 0) : 0; if (cut > 0 && cut < 9 && cut < n) { var a = cut - 1; while (a > 0 && filled(G.rows[a - 1]) > 1 && cut - a < 3) a--; if (filled(G.rows[cut - 1])) return [a, cut - 1]; }
    for (var r = 0; r < Math.min(n - 1, 15); r++) {
      var q = G.rows[r]; if (q.hidden) continue; var f = filled(q), next = []; for (var k = r + 1; k < n && next.length < 5; k++) if (!G.rows[k].hidden && filled(G.rows[k])) next.push(filled(G.rows[k])); if (f < 2 || !next.length) continue;
      next.sort(function (x, y) { return x - y; }); if (f < 0.6 * next[next.length >> 1]) continue; var words = 0, strong = 0; q.c.forEach(function (c) { if (c && c.s) { if (c.t === 's') words++; if (B && B.xfs[c.k].bold) strong++; } });
      if (words >= 0.7 * f) { var y = G.rows[r + 1], numbers = false; for (k = r + 1; k < Math.min(n, r + 6); k++) if (G.rows[k].c.some(function (c) { return c && c.t === 'n' && c.s; })) numbers = true; if (numbers || strong > 0.5 * f || !y) return [r, r]; } return null;
    }
    return null;
  }

  /* a CSV: only texts, numbers to the right */
  function table(rows, name) {
    var B = { css: '.px-t .xs0,.px-t .xs1{font:400 11pt/1.22 ' + family('Calibri') + ';vertical-align:top}.px-t .xs1{font-weight:700}', xfs: [{ fmt: 'General', h: '', z: 11, font: '11pt ' + family('Calibri'), border: {} }, { fmt: 'General', h: '', z: 11, bold: true, font: '700 11pt ' + family('Calibri'), border: {} }], sheets: [{ name: name || '', hidden: false }], csv: true };
    B.sheet = function () {
      var G = { name: name || '', rtl: false, cols: [], rows: [], merges: [], head: null, land: false, area: null, breaks: {}, lines: true, dw: 48, dh: 15, notes: { fmt: 0, calc: 0, pics: 0, hidden: 0, rules: 0, cut: rows.length > MAXROWS ? MAXROWS : 0, kruti: 0 } }, w = [];
      rows.slice(0, MAXROWS).forEach(function (r) { var c = []; r.slice(0, MAXCOLS).forEach(function (s, i) { s = String(s).trim(); if (!s) return; c[i] = { s: s, k: 0, t: /^[+\-]?[\d.,]*\d%?$/.test(s) && s.replace(/\D/g, '').length < 16 && !/^0\d/.test(s) ? 'n' : 's', color: '' }; w[i] = Math.max(w[i] || 0, Math.min(45, s.length)); }); G.rows.push({ h: 0, set: false, hidden: false, c: c }); });
      while (G.rows.length && !filled(G.rows[G.rows.length - 1])) G.rows.pop(); for (var i = 0; i < w.length; i++) G.cols.push({ w: Math.max(30, (w[i] || 0) * 5.6 + 10), hidden: false }); G.head = guess(G, null, B); if (G.head) G.rows[G.head[0]].c.forEach(function (c) { if (c) c.k = 1; }); return G;
    };
    return B;
  }
  window.BOOK = { open: open, table: table, ref: ref };
})();
