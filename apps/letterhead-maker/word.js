/* Letterhead Maker, last step: the head, the foot and the letter -> a Word file (.docx: a zip with XML inside), written by hand, no library.
   Taken from apps/pdf-to-word (raw.js: ZIP.write, letters.js: isIndic and arab, write.js: letters, pictures, paragraphs, headers and footers) and cut down to what a
   letterhead needs. What is new here: lines with an exact height, so that a head is as high in Word as it is in the preview.
   ZIP.write(files)               -> Promise<Blob>, files: [{ name, data: Uint8Array | string, pressed: true for JPG and PNG }]
   LETTERS.isIndic(s), .arab(s)
   DOCX.write(doc, media)         -> Promise<Blob>
     doc   { w, h, side, top, bottom, headAt, footAt, head, next, foot, body, font, size, rtl, title, locale, lang }, all sizes in points
           head, next (from page two, or null), foot: { lines: [line], pics: [{ id, x, y, w, h, alt }] }; body: [{ s, rtl }]
     line  { h, before, rtl, jc, l, r, tabs: [{ x, k }], runs: [{ s, st: { font, size, b, i, c }, ltr } | { tab: true }], rule: { w, c, k, at: 'top' } }
     media Map: id -> { data: Uint8Array, type: 'png' | 'jpeg' } */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ zip */
  var CRC = null;
  function crc32(b) {
    if (!CRC) { CRC = new Uint32Array(256); for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[i] = c >>> 0; } }
    var r = 0xffffffff; for (var j = 0; j < b.length; j++) r = CRC[(r ^ b[j]) & 255] ^ (r >>> 8);
    return (r ^ 0xffffffff) >>> 0;
  }
  async function press(d) {
    if (typeof CompressionStream !== 'function') return null;                    /* an older phone: the file is a little bigger, nothing else */
    try { return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { return null; }
  }
  async function zip(files, type) {
    var enc = new TextEncoder(), parts = [], dir = [], at = 0, dirLen = 0;
    for (var i = 0; i < files.length; i++) {
      var f = files[i], d = typeof f.data === 'string' ? enc.encode(f.data) : f.data, n = enc.encode(f.name);
      var z = f.pressed ? null : await press(d), how = z && z.length < d.length ? 8 : 0, body = how ? z : d;
      var h = new Uint8Array(30), v = new DataView(h.buffer), c = new Uint8Array(46), w = new DataView(c.buffer);
      v.setUint32(0, 0x04034b50, true);
      [[4, 20], [6, 0x800], [8, how], [10, 0], [12, 0x5d9f]].forEach(function (p) { v.setUint16(p[0], p[1], true); });
      v.setUint32(14, crc32(d), true); v.setUint32(18, body.length, true); v.setUint32(22, d.length, true); v.setUint16(26, n.length, true);
      w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true);
      c.set(h.subarray(4, 30), 6);
      w.setUint32(42, at, true);
      parts.push(h, n, body); dir.push(c, n);
      at += 30 + n.length + body.length; dirLen += 46 + n.length;
    }
    var e = new Uint8Array(22), u = new DataView(e.buffer);
    u.setUint32(0, 0x06054b50, true); u.setUint16(8, files.length, true); u.setUint16(10, files.length, true); u.setUint32(12, dirLen, true); u.setUint32(16, at, true);
    return new Blob(parts.concat(dir, [e]), { type: type || 'application/zip' });
  }

  /* ------------------------------------------------------------------ letters */
  function isIndic(s) { return /[\u0900-\u0D7F]/.test(s); }
  function arab(s) { return /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.test(s); }

  /* ------------------------------------------------------------------ the Word file */
  var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  var HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', PKG = 'http://schemas.openxmlformats.org/package/2006/';
  /* half of a letter made of two, and signs that XML does not allow, would make the file unreadable */
  function x(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/g, '').replace(/(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '$1').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function tw(v) { return Math.round(v * 20); }
  function emu(v) { return Math.max(1, Math.round(v * 12700)); }
  /* the font for the letters of India and for Urdu: both come with Windows and Word for Windows; elsewhere the device takes its own */
  function csFont(font, s) { return arab(s) ? (font === 'Georgia' ? 'Times New Roman' : 'Arial') : isIndic(s) ? 'Nirmala UI' : font; }
  function color(c) { return c && c !== '000000' ? c : 'auto'; }

  async function write(doc, media) {
    var files = [], rels = [], parts = [], used = new Map(), types = {}, drawn = 0, count = 0;
    var words = doc.body.map(function (p) { return p.s; }).join('') + (doc.mainText || ''), ur = arab(words), probe = ur && !isIndic(words) ? '\u0627' : '\u0915';
    function rel(list, type, target) { var id = 'rId' + (list.length + 1); list.push('<Relationship Id="' + id + '" Type="' + REL + type + '" Target="' + x(target) + '"/>'); return id; }

    /* ---- letters */
    function text(s) { return '<w:t xml:space="preserve">' + x(s.replace(/[\t\n]/g, ' ')) + '</w:t>'; }
    function rpr(st, s, extra) {
      var cs = csFont(st.font, s || probe), hz = Math.round(st.size * 2);
      return '<w:rPr><w:rFonts w:ascii="' + x(st.font) + '" w:hAnsi="' + x(isIndic(s) ? cs : st.font) + '" w:cs="' + x(cs) + '"/>' + (st.b ? '<w:b/><w:bCs/>' : '') + (st.i ? '<w:i/><w:iCs/>' : '') + '<w:color w:val="' + color(st.c) + '"/><w:sz w:val="' + hz + '"/><w:szCs w:val="' + hz + '"/>' + (extra || '') + '</w:rPr>';
    }
    /* Word decides by the mark w:rtl which way a piece runs. A phone number inside an Urdu line must not have it, or its groups change places */
    function run(q, rtl) {
      if (q.tab) return '<w:r><w:tab/></w:r>';
      if (!q.s) return '';
      if (q.ltr || (!arab(q.s) && (!rtl || /[A-Za-z\u0900-\u0D7F]/.test(q.s)))) return '<w:r>' + rpr(q.st, q.s) + text(q.s) + '</w:r>';
      if (!arab(q.s)) return '<w:r>' + rpr(q.st, q.s, '<w:rtl/>') + text(q.s) + '</w:r>';
      return q.s.split(/([A-Za-z0-9+][A-Za-z0-9@#%&+=_.,:\/-]*(?: +[A-Za-z0-9][A-Za-z0-9@#%&+=_.,:\/-]*)*)/).filter(Boolean).map(function (p) { return '<w:r>' + rpr(q.st, p, /^[A-Za-z0-9+]/.test(p) ? '' : '<w:rtl/>') + text(p) + '</w:r>'; }).join('');
    }

    /* ---- pictures that stand at a place of the page, behind the text */
    function image(p, list) {
      var m = media.get(p.id); if (!m) return '';
      if (!used.has(p.id)) { var name = 'image' + (used.size + 1) + '.' + m.type; used.set(p.id, name); files.push({ name: 'word/media/' + name, data: m.data, pressed: true }); types[m.type] = 1; }
      list.pics = list.pics || {}; if (!list.pics[p.id]) list.pics[p.id] = rel(list, 'image', 'media/' + used.get(p.id));
      var n = ++drawn, cx = emu(p.w), cy = emu(p.h);
      return '<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="' + (n + 1) + '" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>' + Math.round(p.x * 12700) + '</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>' + Math.round(p.y * 12700) + '</wp:posOffset></wp:positionV><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="' + n + '" name="Picture ' + n + '"' + (p.alt ? ' descr="' + x(p.alt.slice(0, 1500)) + '"' : '') + '/><wp:cNvGraphicFramePr/>' +
        '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + n + '" name="Picture ' + n + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + list.pics[p.id] + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>';
    }

    /* ---- one line of the head or foot */
    function para(b, style, before) {
      var t = '<w:pStyle w:val="' + style + '"/>', size = b.runs.filter(function (q) { return q.st; }).map(function (q) { return q.st.size; })[0] || 2;
      if (b.rule) t += '<w:pBdr><w:' + (b.rule.at || 'bottom') + ' w:val="' + (b.rule.k || 'single') + '" w:sz="' + Math.max(2, Math.min(48, Math.round(b.rule.w * 8))) + '" w:space="0" w:color="' + color(b.rule.c) + '"/></w:pBdr>';
      if (b.tabs && b.tabs.length) t += '<w:tabs>' + b.tabs.map(function (q) { return '<w:tab w:val="' + q.k + '" w:pos="' + tw(q.x) + '"/>'; }).join('') + '</w:tabs>';
      if (b.rtl) t += '<w:bidi/>';
      t += '<w:spacing w:before="' + tw(b.before || 0) + '" w:after="0" w:line="' + Math.max(20, tw(b.h)) + '" w:lineRule="exact"/>';
      if (b.l || b.r) t += '<w:ind' + (b.l ? ' w:left="' + tw(b.l) + '"' : '') + (b.r ? ' w:right="' + tw(b.r) + '"' : '') + '/>';
      if (b.jc) t += '<w:jc w:val="' + b.jc + '"/>';
      return '<w:p><w:pPr>' + t + '<w:rPr><w:sz w:val="' + Math.round(size * 2) + '"/><w:szCs w:val="' + Math.round(size * 2) + '"/></w:rPr></w:pPr>' + (before || '') + b.runs.map(function (q) { return run(q, b.rtl); }).join('') + '</w:p>';
    }
    function edge(z, block, kind) {
      var name = z + (++count) + '.xml', list = [], tag = z === 'header' ? 'hdr' : 'ftr', style = z === 'header' ? 'Header' : 'Footer';
      var pics = (block.pics || []).map(function (p) { return image(p, list); }).join(''), lines = block.lines.length ? block.lines : [{ h: 1, runs: [] }];
      var body = lines.map(function (b, i) { return para(b, style, i ? '' : pics); }).join('');
      files.push({ name: 'word/' + name, data: HEAD + '<w:' + tag + ' ' + NS + '>' + body + '</w:' + tag + '>' });
      if (list.length) files.push({ name: 'word/_rels/' + name + '.rels', data: HEAD + '<Relationships xmlns="' + PKG + 'relationships">' + list.join('') + '</Relationships>' });
      parts.push([name, z]);
      return '<w:' + z + 'Reference w:type="' + kind + '" r:id="' + rel(rels, z, name) + '"/>';
    }

    /* ---- the page */
    var sect = '<w:sectPr>' + edge('header', doc.next || doc.head, 'default') + edge('footer', doc.foot, 'default');
    if (doc.next) sect += edge('header', doc.head, 'first') + edge('footer', doc.foot, 'first');
    sect += '<w:pgSz w:w="' + tw(doc.w) + '" w:h="' + tw(doc.h) + '"/><w:pgMar w:top="' + tw(doc.top) + '" w:right="' + tw(doc.side) + '" w:bottom="' + tw(doc.bottom) + '" w:left="' + tw(doc.side) + '" w:header="' + tw(doc.headAt) + '" w:footer="' + tw(doc.footAt) + '" w:gutter="0"/>';
    if (doc.frame) { var f = doc.frame; sect += '<w:pgBorders w:offsetFrom="page">' + ['top', 'left', 'bottom', 'right'].map(function (s) { return '<w:' + s + ' w:val="' + (f.k || 'single') + '" w:sz="' + Math.round(f.w * 8) + '" w:space="' + Math.min(31, Math.round(f.at)) + '" w:color="' + color(f.c) + '"/>'; }).join('') + '</w:pgBorders>'; }
    sect += '<w:cols w:space="720"/>' + (doc.next ? '<w:titlePg/>' : '') + '</w:sectPr>';
    var body = (doc.body.length ? doc.body : [{ s: '', rtl: doc.rtl }]).map(function (p) {
      var st = { font: doc.font, size: doc.size, c: '' };
      return '<w:p>' + (p.rtl ? '<w:pPr><w:bidi/></w:pPr>' : '') + (p.s ? run({ s: p.s, st: st }, p.rtl).replace(/<w:color w:val="auto"\/><w:sz [^>]*><w:szCs [^>]*>/g, '') : '') + '</w:p>';
    }).join('');

    /* ---- the other files of a .docx */
    var hz = Math.round(doc.size * 2), bi = ur ? 'ur-PK' : (doc.lang || 'hi-IN'), loc = doc.locale || 'en-IN';
    var st = HEAD + '<w:styles ' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + x(doc.font) + '" w:hAnsi="' + x(doc.font) + '" w:eastAsia="' + x(doc.font) + '" w:cs="' + x(csFont(doc.font, probe)) + '"/><w:sz w:val="' + hz + '"/><w:szCs w:val="' + hz + '"/><w:lang w:val="' + loc + '" w:eastAsia="en-US" w:bidi="' + bi + '"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="0" w:line="' + Math.round(240 * (doc.mult || 1.15)) + '" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
      '<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/><w:unhideWhenUsed/></w:style>' +
      '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:unhideWhenUsed/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>' +
      ['Header', 'Footer'].map(function (n) { return '<w:style w:type="paragraph" w:styleId="' + n + '"><w:name w:val="' + n.toLowerCase() + '"/><w:basedOn w:val="Normal"/><w:uiPriority w:val="99"/><w:unhideWhenUsed/><w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr></w:style>'; }).join('') + '</w:styles>';
    var set = HEAD + '<w:settings ' + NS + '><w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat><w:themeFontLang w:val="' + loc + '" w:bidi="' + bi + '"/><w:decimalSymbol w:val="."/><w:listSeparator w:val=","/></w:settings>';
    rel(rels, 'styles', 'styles.xml'); rel(rels, 'settings', 'settings.xml');
    var WML = 'application/vnd.openxmlformats-officedocument.wordprocessingml.', ct = HEAD + '<Types xmlns="' + PKG + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + Object.keys(types).map(function (t) { return '<Default Extension="' + t + '" ContentType="image/' + t + '"/>'; }).join('') +
      '<Override PartName="/word/document.xml" ContentType="' + WML + 'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' + WML + 'styles+xml"/><Override PartName="/word/settings.xml" ContentType="' + WML + 'settings+xml"/>' + parts.map(function (p) { return '<Override PartName="/word/' + p[0] + '" ContentType="' + WML + p[1] + '+xml"/>'; }).join('') + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>';
    var all = [{ name: '[Content_Types].xml', data: ct },
      { name: '_rels/.rels', data: HEAD + '<Relationships xmlns="' + PKG + 'relationships"><Relationship Id="rId1" Type="' + REL + 'officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="' + PKG + 'relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: 'docProps/core.xml', data: HEAD + '<cp:coreProperties xmlns:cp="' + PKG + 'metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + x(doc.title || '') + '</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">' + new Date().toISOString().replace(/\.\d+Z/, 'Z') + '</dcterms:created></cp:coreProperties>' },
      { name: 'word/document.xml', data: HEAD + '<w:document ' + NS + '><w:body>' + body + sect + '</w:body></w:document>' },
      { name: 'word/_rels/document.xml.rels', data: HEAD + '<Relationships xmlns="' + PKG + 'relationships">' + rels.join('') + '</Relationships>' },
      { name: 'word/styles.xml', data: st }, { name: 'word/settings.xml', data: set }].concat(files);
    return zip(all, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  }

  window.ZIP = { write: zip };
  window.LETTERS = { isIndic: isIndic, arab: arab };
  window.DOCX = { write: write };
})();
