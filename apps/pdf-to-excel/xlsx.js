/* PDF to Excel, step 6: the tables -> an Excel file (.xlsx: a zip with XML inside), written by hand, no library.
   XLSX.write(sheets, { title }) -> Promise<Blob>      sheets: [{ name, blocks: [typed table of CONVERT.typed()] }]
   XLSX.names(list) -> names that Excel accepts (31 letters, no []:*?/\, no two the same)
   XLSX.rows(typed) -> [[text]] for a CSV: dates as 2027-02-01, numbers with a point, no text that Excel would run as a formula
   Text from a PDF is always written as text: a cell that begins with "=" can never become a formula. */
(function () {
  'use strict';
  var MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PKG = 'http://schemas.openxmlformats.org/package/2006/', HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

  function plain(s) {
    return String(s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
      .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, function (c) { return c.length === 2 ? c : ''; });
  }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /* "_x0041_" means a letter to Excel: a text that really contains this is written so that it stays as it is */
  function cellText(s) { return esc(plain(s).slice(0, 32767).replace(/_(?=x[0-9A-Fa-f]{4}_)/g, '_x005F_')); }
  function letters(i) { var s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }

  function names(list) {
    var used = {};
    return list.map(function (n, i) {
      n = plain(n || '').replace(/[\[\]:*?\/\\\n\t]+/g, ' ').replace(/\s+/g, ' ').replace(/^['\s]+|['\s]+$/g, '').slice(0, 31).trim() || 'Table ' + (i + 1); if (/^history$/i.test(n)) n += ' 1';
      var k = n, q = 2; while (used[k.toLowerCase()]) { var tail = ' (' + q++ + ')'; k = n.slice(0, 31 - tail.length).trim() + tail; } used[k.toLowerCase()] = 1; return k;
    });
  }

  /* ---------------------------------------------------------------- styles: only those that are used */
  function Styles() {
    var fmts = {}, list = [], xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'], known = {}, next = 164, BUILT = { General: 0, '0': 1, '0.00': 2, '#,##0': 3, '#,##0.00': 4, '0%': 9, '0.00%': 10, '@': 49 };
    this.id = function (f, bold, head, how, wrap) {
      var k = [f, bold ? 1 : 0, head ? 1 : 0, how || '', wrap ? 1 : 0].join('|'); if (known[k] !== undefined) return known[k]; if (k === 'General|0|0||0') return 0;
      var n = BUILT[f]; if (n === undefined) { if (!fmts[f]) { fmts[f] = next++; list.push(f); } n = fmts[f]; }
      var al = (how ? ' horizontal="' + how + '"' : '') + (wrap || head ? ' vertical="' + (head ? 'center' : 'top') + '" wrapText="1"' : ' vertical="top"');
      xfs.push('<xf numFmtId="' + n + '" fontId="' + (bold || head ? 1 : 0) + '" fillId="' + (head ? 2 : 0) + '" borderId="' + (head ? 1 : 0) + '" xfId="0"' + (n ? ' applyNumberFormat="1"' : '') + (bold || head ? ' applyFont="1"' : '') + (head ? ' applyFill="1" applyBorder="1"' : '') + ' applyAlignment="1"><alignment' + al + '/></xf>');
      return known[k] = xfs.length - 1;
    };
    this.xml = function () {
      return HEAD + '<styleSheet xmlns="' + MAIN + '">' + (list.length ? '<numFmts count="' + list.length + '">' + list.map(function (f) { return '<numFmt numFmtId="' + fmts[f] + '" formatCode="' + esc(plain(f)) + '"/>'; }).join('') + '</numFmts>' : '')
        + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts>'
        + '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE2EFDA"/><bgColor indexed="64"/></patternFill></fill></fills>'
        + '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FF70AD47"/></bottom><diagonal/></border></borders>'
        + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="' + xfs.length + '">' + xfs.join('') + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    };
  }

  /* how wide a text is, in digits */
  function wide(s) { var n = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); n += c >= 0x1100 && c < 0x11FF || c >= 0x2E80 && c < 0xFE30 || c >= 0xFF00 && c < 0xFF60 ? 2 : c >= 0x300 && c < 0x370 || c >= 0x200B && c < 0x2010 ? 0 : 1; } return n; }

  /* one sheet: one table, or several below each other with an empty row between them */
  function sheet(S, styles, strings) {
    var out = [], width = [], merges = [], row = 0, rtl = S.blocks.length > 0 && S.blocks.every(function (B) { return B.rtl; }), one = S.blocks.length === 1, codes = false, most = 1;
    function cell(c, xml) { return '<c r="' + letters(c) + (row + 1) + '"' + xml; }
    function txt(c, s, st) { if (/^[\s+\-(]*[\d.,\s\/)%]+$/.test(s)) codes = true; return cell(c, (st ? ' s="' + st + '"' : '') + ' t="s"><v>' + strings.id(s) + '</v></c>'); }
    S.blocks.forEach(function (B, k) {
      if (k) row++;
      most = Math.max(most, B.cols.length);
      B.head.forEach(function (h, at) {
        var x = '';
        B.cols.forEach(function (q, c) {
          var s = plain(h.c[c] || '').trim(), sp = h.sp && h.sp[c] || 1, right = q.kind === 'n' && at === B.head.length - 1 && sp < 2;
          if (s && sp < 2) width[c] = Math.max(width[c] || 0, Math.min(22, wide(s)) + 1);
          x += s ? txt(c, s, styles.id('General', 1, 1, sp > 1 ? 'center' : right ? 'right' : '', 1)) : cell(c, ' s="' + styles.id('General', 1, 1, '', 1) + '"/>');
          if (sp > 1) merges.push(letters(c) + (row + 1) + ':' + letters(Math.min(B.cols.length, c + sp) - 1) + (row + 1));
        });
        out.push('<row r="' + (row + 1) + '">' + x + '</row>'); row++;
      });
      for (var i = 0; i < B.n; i++) {
        var y = '', bold = B.totals[i] || B.rows[i] && B.rows[i].b;
        for (var c = 0; c < B.cols.length; c++) {
          var v = B.cols[c].vals[i]; if (!v) continue; var s = plain(v.s).trim(), w = wide(s);
          if (v.t === 'n') y += cell(c, ' s="' + styles.id(v.f, bold, 0, '') + '"><v>' + v.v + '</v></c>');
          else if (v.t === 'd') y += cell(c, ' s="' + styles.id(v.f, bold, 0, rtl ? '' : 'left') + '"><v>' + window.VALUES.serial(v.v) + '</v></c>');
          else if (s) { var num = /^[\s+\-(]*[\d.,\s\/)%]+$/.test(s); y += txt(c, s, styles.id(num ? '@' : 'General', bold, 0, '', !num && (w > 48 || s.indexOf('\n') >= 0))); }
          width[c] = Math.max(width[c] || 0, Math.min(50, w + (v.t === 's' ? 0 : 1)));
        }
        if (y) out.push('<row r="' + (row + 1) + '">' + y + '</row>'); row++;
      }
    });
    var last = letters(most - 1) + Math.max(1, row), head = one ? S.blocks[0].head.length : 0, total = 0, cols = '';
    for (var j = 0; j < most; j++) { var q = Math.max(7, Math.min(52, (width[j] || 0) * 1.06 + 2)); total += q; cols += '<col min="' + (j + 1) + '" max="' + (j + 1) + '" width="' + q.toFixed(2) + '" customWidth="1"/>'; }
    S.head = head;
    return HEAD + '<worksheet xmlns="' + MAIN + '"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:' + last + '"/><sheetViews><sheetView ' + (rtl ? 'rightToLeft="1" ' : '') + (S.first ? 'tabSelected="1" ' : '') + 'workbookViewId="0">'
      + (head && head < 8 && row > head ? '<pane ySplit="' + head + '" topLeftCell="A' + (head + 1) + '" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A' + (head + 1) + '" sqref="A' + (head + 1) + '"/>' : '') + '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>' + cols + '</cols>'
      + '<sheetData>' + out.join('') + '</sheetData>' + (merges.length ? '<mergeCells count="' + merges.length + '">' + merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells>' : '')
      + '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup' + (S.letter ? ' paperSize="1"' : ' paperSize="9"') + ' orientation="' + (total > 105 ? 'landscape' : 'portrait') + '" fitToWidth="1" fitToHeight="0"/>'
      + (codes ? '<ignoredErrors><ignoredError sqref="A1:' + last + '" numberStoredAsText="1"/></ignoredErrors>' : '') + '</worksheet>';
  }

  async function write(sheets, o) {
    o = o || {}; var styles = new Styles(), map = new Map(), list = [], uses = 0, nm = names(sheets.map(function (s) { return s.name; }));
    var strings = { id: function (s) { uses++; var i = map.get(s); if (i === undefined) { i = list.length; map.set(s, i); list.push(s); } return i; } };
    var body = sheets.map(function (s, i) { return sheet({ blocks: s.blocks, first: !i, letter: o.letter }, styles, strings); });
    var defined = sheets.map(function (s, i) { var h = s.blocks.length === 1 ? s.blocks[0].head.length : 0; return h ? '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">\'' + esc(nm[i].replace(/'/g, "''")) + '\'!$1:$' + h + '</definedName>' : ''; }).join('');
    var files = [
      { name: '[Content_Types].xml', data: HEAD + '<Types xmlns="' + PKG + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        + sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>' },
      { name: '_rels/.rels', data: HEAD + '<Relationships xmlns="' + PKG + 'relationships"><Relationship Id="rId1" Type="' + REL + '/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="' + PKG + 'relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: 'docProps/core.xml', data: HEAD + '<cp:coreProperties xmlns:cp="' + PKG + 'metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + esc(plain(o.title || '')) + '</dc:title></cp:coreProperties>' },
      { name: 'xl/workbook.xml', data: HEAD + '<workbook xmlns="' + MAIN + '" xmlns:r="' + REL + '"><bookViews><workbookView activeTab="0"/></bookViews><sheets>' + nm.map(function (n, i) { return '<sheet name="' + esc(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets>' + (defined ? '<definedNames>' + defined + '</definedNames>' : '') + '</workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', data: HEAD + '<Relationships xmlns="' + PKG + 'relationships">' + sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + REL + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + REL + '/styles" Target="styles.xml"/><Relationship Id="rId' + (sheets.length + 2) + '" Type="' + REL + '/sharedStrings" Target="sharedStrings.xml"/></Relationships>' },
      { name: 'xl/styles.xml', data: styles.xml() },
      { name: 'xl/sharedStrings.xml', data: HEAD + '<sst xmlns="' + MAIN + '" count="' + uses + '" uniqueCount="' + list.length + '">' + list.map(function (s) { return '<si><t xml:space="preserve">' + cellText(s) + '</t></si>'; }).join('') + '</sst>' }
    ].concat(body.map(function (x, i) { return { name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: x }; }));
    return window.ZIP.write(files, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  /* ---------------------------------------------------------------- CSV */
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function rows(B) {
    function safe(s) { s = plain(s || '').trim(); return /^[=@\t]/.test(s) || /^[+\-]/.test(s) && !/^[+\-][\d\s.,()\-]*%?$/.test(s) && !/^-+$/.test(s) ? "'" + s : s; }
    var out = B.head.map(function (h) { return h.c.map(safe); });
    for (var i = 0; i < B.n; i++) out.push(B.cols.map(function (q) {
      var v = q.vals[i]; if (!v) return ''; if (v.t === 's') return safe(v.s); if (v.t === 'n') return v.pct ? (v.v * 100).toFixed(v.dec) + '%' : v.v.toFixed(v.dec);
      var d = v.v; return d.y + '-' + two(d.m) + '-' + two(d.d) + (/:/.test(v.f) ? ' ' + two(d.h) + ':' + two(d.i) + (/ss/.test(v.f) ? ':' + two(d.s) : '') : '');
    }));
    return out;
  }

  window.XLSX = { write: write, names: names, rows: rows, letters: letters };
})();
