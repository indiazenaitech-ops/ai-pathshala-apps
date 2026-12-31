/* Shows a Word file (.docx) as sheets of paper: the preview of "PDF to Word", and the whole of "Word to PDF".
   WORDFILE.open(bytes, { kruti }) -> Promise<D>
     D.notes            what looks different here: { shapes, pics, math, foot, changes, comments, kruti, old, fonts: [names] }
     D.marks            number of pages the file remembers (the marks Word and our converter leave in it)
   WORDFILE.flow(D, bench, { sheet, only, grow, total, stopped }) -> Promise<number of sheets>
     bench              an empty element that is in the page, not scaled, may be invisible: everything is measured there
     sheet(el, n)       is handed every finished sheet
     only: k            only what stood on page k (0, 1, 2 ...) of the PDF, on one sheet that grows with its content
   Text goes in with text nodes only; pictures come out of the file itself; a link opens only http, https and mailto. */
(function () {
  'use strict';
  var L = window.LETTERS, W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  function rest() { return new Promise(function (r) { setTimeout(r, 0); }); }

  /* ------------------------------------------------------------------ reading XML, whatever its prefixes are called */
  function v(e, n) {
    if (!e) return null; var a = e.getAttribute('w:' + n); if (a !== null) return a;
    for (var i = 0; i < e.attributes.length; i++) if (e.attributes[i].localName === n) return e.attributes[i].value;
    return null;
  }
  function one(e, n) { if (!e) return null; for (var c = e.firstElementChild; c; c = c.nextElementSibling) if (c.localName === n) return c; return null; }
  function kids(e, n) { var o = []; if (e) for (var c = e.firstElementChild; c; c = c.nextElementSibling) if (!n || c.localName === n) o.push(c); return o; }
  function deep(e, n) { return e ? e.getElementsByTagNameNS('*', n) : []; }
  function on(e) { if (!e) return undefined; var a = v(e, 'val'); return !(a === '0' || a === 'false' || a === 'off' || a === 'none'); }
  function num(a, d) { var n = parseFloat(a); return isFinite(n) ? n : d; }
  function tw(a, d) { if (a === null || a === undefined || a === '') return d; var n = parseFloat(a); if (!isFinite(n)) return d; if (/pt$/.test(a)) return n; if (/mm$/.test(a)) return n * 2.8346; if (/cm$/.test(a)) return n * 28.346; if (/in$/.test(a)) return n * 72; return n / 20; }
  function hex(a) { return a && /^[0-9a-f]{6}$/i.test(a) ? '#' + a : ''; }
  function mix(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) if (b[k] !== undefined) o[k] = b[k]; return o; }
  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function pt(n) { return Math.round(n * 100) / 100 + 'pt'; }
  function parse(u) {
    var enc = u[0] === 0xFF && u[1] === 0xFE ? 'utf-16le' : u[0] === 0xFE && u[1] === 0xFF ? 'utf-16be' : 'utf-8';
    var d = new DOMParser().parseFromString(new TextDecoder(enc).decode(u), 'application/xml');
    if (d.getElementsByTagName('parsererror').length) throw new Error('xml');
    return d;
  }

  var HL = { yellow: '#ff0', green: '#0f0', cyan: '#0ff', magenta: '#f0f', blue: '#00f', red: '#f00', darkBlue: '#000080', darkCyan: '#008080', darkGreen: '#008000', darkMagenta: '#800080', darkRed: '#800000', darkYellow: '#808000', darkGray: '#808080', lightGray: '#c0c0c0', black: '#000', white: '#fff' };
  var DASH = { dotted: 'dotted', dashed: 'dashed', dashSmallGap: 'dashed', dotDash: 'dashed', dotDotDash: 'dashed', double: 'double', triple: 'double', nil: '', none: '' };
  var MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', jpe: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml' };
  /* what the letters of Word's sign fonts look like in ordinary letters */
  var SIGN = { 0xB7: '\u2022', 0xA7: '\u25AA', 0xFC: '\u2713', 0xFB: '\u2717', 0xD8: '\u27A2', 0xE0: '\u2192', 0xDF: '\u2190', 0x76: '\u2756', 0x6F: '\u25A1', 0x71: '\u2751', 0xA8: '\u25A1', 0xFE: '\u2611', 0x6E: '\u25A0', 0x6C: '\u25CF', 0x75: '\u25C6', 0xF0: '\u21E8', 0x46: '\u261E', 0x28: '\u260E', 0x2A: '\u2709', 0x4A: '\u263A' };
  function sign(c) { var k = c >= 0xF000 && c <= 0xF0FF ? c - 0xF000 : c; return SIGN[k] || (c >= 0xF000 ? '\u2022' : String.fromCodePoint(c)); }

  /* ------------------------------------------------------------------ which letters does this device have? */
  var has = {}, ratios = {}, probe = null;
  function hasFont(name) {
    if (name in has) return has[name];
    probe = probe || document.createElement('canvas').getContext('2d');
    var s = 'mmmiiWQ@\u0915\u0627gjp12', q = '"' + name.replace(/["\\]/g, '') + '"';
    has[name] = ['monospace', 'serif', 'sans-serif'].some(function (g) { probe.font = '60px ' + g; var a = probe.measureText(s).width; probe.font = '60px ' + q + ', ' + g; return Math.abs(probe.measureText(s).width - a) > 0.4; });
    return has[name];
  }
  function family(name) {
    var near = { Calibri: 'Carlito', Cambria: 'Caladea', 'Times New Roman': 'Liberation Serif', Arial: 'Liberation Sans', 'Courier New': 'Liberation Mono' }[name];
    var kind = /mono|courier|consol|typewriter/i.test(name) ? 'monospace' : /times|georgia|cambria|garamond|serif|roman|book|palatino|century|bodoni|baskerville|caladea|kokila|mangal|latha|vrinda|shruti|raavi|gautami|tunga|kartika|kalinga|aparajita|noori|nastaleeq|naskh|traditional arabic|urdu/i.test(name) && !/sans/i.test(name) ? 'serif' : 'sans-serif';
    return '"' + name.replace(/["\\]/g, '') + '"' + (near ? ', "' + near + '"' : '') + ', "Nirmala UI", ' + kind;
  }
  function ratio(bench, name) {
    if (ratios[name]) return ratios[name];
    var s = el('span'); s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;line-height:normal;font-size:100px'; s.style.fontFamily = family(name); s.textContent = 'Agjp'; bench.appendChild(s);
    var h = s.offsetHeight / 100; s.remove(); return ratios[name] = h > 0.8 && h < 3 ? h : 1.15;
  }

  /* ================================================================== the file */
  async function open(bytes, o) {
    o = o || {};
    if (bytes[0] === 0xD0 && bytes[1] === 0xCF) throw new Error(find(bytes, 'E\0n\0c\0r\0y\0p\0t\0e\0d\0P\0a\0c\0k\0a\0g\0e') ? 'locked' : 'olddoc');
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4B) throw new Error('notdocx');
    var zip = window.ZIP.read(bytes), D = { notes: { fonts: [] }, urls: [], foot: [] }, main = 'word/document.xml';
    function part(name) { var u = get(zip, name); return u ? parse(u) : null; }
    var top = part('_rels/.rels');
    if (top) [].forEach.call(top.documentElement.children, function (r) { if (/\/officeDocument$/.test(r.getAttribute('Type') || '')) main = (r.getAttribute('Target') || main).replace(/^\//, ''); });
    var doc = part(main); if (!doc) throw new Error('notdocx');
    if (o.needKruti && !o.kruti && [main, main.replace(/[^\/]*$/, 'styles.xml')].some(function (n) { var u = get(zip, n); return u && /="[^"<>]*(kruti|devlys)/i.test(new TextDecoder().decode(u)); })) o.kruti = await o.needKruti();
    var dir = main.replace(/[^\/]*$/, '');
    function rels(name) {
      var m = {}, d = part(name.replace(/([^\/]*)$/, '_rels/$1.rels'));
      if (d) [].forEach.call(d.documentElement.children, function (r) { var t = r.getAttribute('Target') || '', ext = r.getAttribute('TargetMode') === 'External'; m[r.getAttribute('Id')] = { type: (r.getAttribute('Type') || '').replace(/^.*\//, ''), to: ext ? t : t.charAt(0) === '/' ? t.slice(1) : path(name.replace(/[^\/]*$/, '') + t), ext: ext }; });
      return m;
    }
    function path(s) { var a = []; s.split('/').forEach(function (q) { if (q === '..') a.pop(); else if (q !== '.' && q) a.push(q); }); return a.join('/'); }
    D.rels = rels(main);
    function byType(t, name) { for (var k in D.rels) if (D.rels[k].type === t) return part(D.rels[k].to); return part(dir + name); }
    D.body = one(doc.documentElement, 'body'); if (!D.body) throw new Error('notdocx');

    /* ---- pictures */
    var made = {};
    D.pic = function (r) {
      if (!r || r.ext) return null; if (r.to in made) return made[r.to];
      var ext = (r.to.match(/\.(\w+)$/) || [])[1], u = MIME[(ext || '').toLowerCase()] ? get(zip, r.to) : null, url = u ? URL.createObjectURL(new Blob([u], { type: MIME[ext.toLowerCase()] })) : null;
      if (url) D.urls.push(url); return made[r.to] = url;
    };
    D.close = function () { D.urls.forEach(function (u) { URL.revokeObjectURL(u); }); D.urls = []; };

    /* ---- the letters and colours of the design */
    var theme = {}, th = byType('theme', 'theme/theme1.xml');
    if (th) [['major', 'majorFont'], ['minor', 'minorFont']].forEach(function (q) { var f = deep(th, q[1])[0]; ['latin', 'ea', 'cs'].forEach(function (k) { var c = one(f, k); theme[q[0] + k] = c ? c.getAttribute('typeface') || '' : ''; }); });
    function font(f, k) { var t = v(f, k + 'Theme') || (k === 'cs' ? v(f, 'cstheme') : null); if (t) { var s = theme[(/^major/.test(t) ? 'major' : 'minor') + (/Bidi$/.test(t) ? 'cs' : /EastAsia$/.test(t) ? 'ea' : 'latin')]; if (s) return s; } return v(f, k) || undefined; }

    function readR(r) {
      var q = {}; if (!r) return q;
      for (var c = r.firstElementChild; c; c = c.nextElementSibling) switch (c.localName) {
        case 'rStyle': q.style = v(c, 'val'); break;
        case 'rFonts': q.font = font(c, 'ascii') || font(c, 'hAnsi'); q.fcs = font(c, 'cs'); break;
        case 'b': q.b = on(c); break; case 'bCs': q.bcs = on(c); break; case 'i': q.i = on(c); break;
        case 'strike': case 'dstrike': q.s = on(c); break;
        case 'u': q.u = v(c, 'val') || 'single'; break;
        case 'caps': q.caps = on(c); break; case 'smallCaps': q.small = on(c); break;
        case 'color': q.c = v(c, 'val') || 'auto'; break;
        case 'sz': q.sz = num(v(c, 'val'), 22) / 2; break; case 'szCs': q.zcs = num(v(c, 'val'), 22) / 2; break;
        case 'highlight': q.hl = v(c, 'val'); break; case 'shd': q.sh = v(c, 'fill') || 'auto'; break;
        case 'vertAlign': q.va = v(c, 'val'); break; case 'vanish': q.hide = on(c); break; case 'rtl': q.rtl = on(c); break;
        case 'spacing': q.gap = tw(v(c, 'val'), 0); break; case 'position': q.up = num(v(c, 'val'), 0) / 2; break;
        case 'ins': case 'del': D.notes.changes = 1; break;
      }
      return q;
    }
    function bd(e) { if (!e) return undefined; var k = v(e, 'val') || 'single', d = k in DASH ? DASH[k] : 'solid'; if (!d) return null; return { k: d, w: Math.max(0.5, num(v(e, 'sz'), 4) / 8 * (d === 'double' ? 3 : 1)), c: hex(v(e, 'color')) || '#000', s: num(v(e, 'space'), 0) }; }
    function borders(e) { var q = {}; kids(e).forEach(function (c) { var n = { start: 'left', end: 'right' }[c.localName] || c.localName; q[n] = bd(c); }); return q; }
    function readP(p) {
      var q = {}; if (!p) return q;
      for (var c = p.firstElementChild; c; c = c.nextElementSibling) switch (c.localName) {
        case 'pStyle': q.style = v(c, 'val'); break;
        case 'jc': q.jc = v(c, 'val'); break;
        case 'ind': var l = v(c, 'left') || v(c, 'start'), r = v(c, 'right') || v(c, 'end'), h = v(c, 'hanging'), f = v(c, 'firstLine'); if (l !== null) q.l = tw(l, 0); if (r !== null) q.r = tw(r, 0); if (h !== null) q.f = -tw(h, 0); else if (f !== null) q.f = tw(f, 0); break;
        case 'spacing': var b = v(c, 'before'), a = v(c, 'after'), ln = v(c, 'line'); if (b !== null) q.sb = tw(b, 0); if (a !== null) q.sa = tw(a, 0); if (on1(v(c, 'beforeAutospacing'))) q.sb = 14; if (on1(v(c, 'afterAutospacing'))) q.sa = 14; if (ln !== null) { q.line = num(ln, 240); q.rule = v(c, 'lineRule') || 'auto'; } break;
        case 'contextualSpacing': q.ctx = on(c); break;
        case 'numPr': var id = one(c, 'numId'), lv = one(c, 'ilvl'); if (id) q.num = v(id, 'val'); if (lv) q.lv = +v(lv, 'val') || 0; break;
        case 'pBdr': q.bd = borders(c); break; case 'shd': q.sh = v(c, 'fill') || 'auto'; break;
        case 'bidi': q.rtl = on(c); break; case 'keepNext': q.kn = on(c); break; case 'keepLines': q.kl = on(c); break; case 'widowControl': q.wc = on(c); break;
        case 'pageBreakBefore': q.pb = on(c); break; case 'outlineLvl': q.out = +v(c, 'val'); break;
        case 'tabs': q.tabs = (q.tabs || []).concat(kids(c, 'tab').map(function (t) { return { x: tw(v(t, 'pos'), 0), k: v(t, 'val'), lead: v(t, 'leader') }; })); break;
      }
      return q;
    }
    function on1(a) { return a === '1' || a === 'true' || a === 'on'; }
    function readC(t) { var q = {}; if (!t) return q; var b = one(t, 'tcBorders'), s = one(t, 'shd'), m = one(t, 'tcMar') || one(t, 'tblCellMar'), a = one(t, 'vAlign'); if (b) q.bd = borders(b); if (s) q.sh = v(s, 'fill') || 'auto'; if (m) { q.mar = {}; kids(m).forEach(function (c) { q.mar[{ start: 'left', end: 'right' }[c.localName] || c.localName] = tw(v(c, 'w'), 0); }); } if (a) q.va = v(a, 'val'); return q; }

    /* ---- styles */
    var styles = {}, sx = byType('styles', 'styles.xml'), dP = { sb: 0, sa: 0, line: 240, rule: 'auto', l: 0, r: 0, f: 0 }, dR = { font: 'Times New Roman', sz: 10, c: 'auto' }, dPS = null, dTS = null;
    if (sx) {
      var dd = one(sx.documentElement, 'docDefaults'); dP = mix(dP, readP(one(one(dd, 'pPrDefault'), 'pPr'))); dR = mix(dR, readR(one(one(dd, 'rPrDefault'), 'rPr')));
      kids(sx.documentElement, 'style').forEach(function (s) {
        var t = one(s, 'tblPr'), q = { type: v(s, 'type'), based: v(one(s, 'basedOn'), 'val'), p: readP(one(s, 'pPr')), r: readR(one(s, 'rPr')), name: (v(one(s, 'name'), 'val') || '').toLowerCase() };
        if (q.type === 'table') { q.t = t ? mix(readC(t), { bd: one(t, 'tblBorders') ? borders(one(t, 'tblBorders')) : undefined, band: num(v(one(t, 'tblStyleRowBandSize'), 'val'), 1), jc: v(one(t, 'jc'), 'val') || undefined }) : {}; q.c = readC(one(s, 'tcPr')); q.part = {}; kids(s, 'tblStylePr').forEach(function (c) { q.part[v(c, 'type')] = { p: readP(one(c, 'pPr')), r: readR(one(c, 'rPr')), c: readC(one(c, 'tcPr')) }; }); }
        styles[v(s, 'styleId')] = q; if (on1(v(s, 'default'))) { if (q.type === 'paragraph') dPS = v(s, 'styleId'); if (q.type === 'table') dTS = v(s, 'styleId'); }
      });
    }
    function chain(id) { var a = [], seen = {}; while (id && styles[id] && !seen[id]) { seen[id] = 1; a.unshift(styles[id]); id = styles[id].based; } return a; }
    var memo = {};
    function sty(id) { if (memo[id]) return memo[id]; var q = { p: {}, r: {} }; chain(id).forEach(function (s) { q.p = mix(q.p, s.p); q.r = mix(q.r, s.r); q.name = s.name; }); return memo[id] = q; }

    /* ---- lists */
    var abs = {}, nums = {}, nx = byType('numbering', 'numbering.xml');
    if (nx) {
      kids(nx.documentElement, 'abstractNum').forEach(function (a) { var m = {}; kids(a, 'lvl').forEach(function (l) { m[+v(l, 'ilvl') || 0] = lvl(l); }); abs[v(a, 'abstractNumId')] = { lv: m, link: v(one(a, 'numStyleLink'), 'val') }; });
      kids(nx.documentElement, 'num').forEach(function (n) { var over = {}; kids(n, 'lvlOverride').forEach(function (l) { var s = one(l, 'startOverride'), k = one(l, 'lvl'); over[+v(l, 'ilvl') || 0] = { start: s ? +v(s, 'val') : undefined, lv: k ? lvl(k) : null }; }); nums[v(n, 'numId')] = { a: v(one(n, 'abstractNumId'), 'val'), over: over }; });
    }
    function lvl(l) { return { fmt: v(one(l, 'numFmt'), 'val') || 'decimal', text: v(one(l, 'lvlText'), 'val') || '', start: num(v(one(l, 'start'), 'val'), 1), suff: v(one(l, 'suff'), 'val') || 'tab', p: readP(one(l, 'pPr')), r: readR(one(l, 'rPr')), again: one(l, 'lvlRestart') ? +v(one(l, 'lvlRestart'), 'val') : null, legal: on(one(l, 'isLgl')) }; }
    function level(id, k) { var n = nums[id]; if (!n) return null; var a = abs[n.a]; if (a && a.link) { var s = styles[a.link]; if (s && s.p.num && nums[s.p.num]) a = abs[nums[s.p.num].a]; } if (!a) return null; return n.over[k] && n.over[k].lv || a.lv[k] || null; }
    function roman(n) { var o = ''; [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']].forEach(function (q) { while (n >= q[0]) { o += q[1]; n -= q[0]; } }); return o; }
    function count(n, f) {
      if (n < 1 || n > 9999) return String(n);
      if (f === 'lowerRoman') return roman(n); if (f === 'upperRoman') return roman(n).toUpperCase();
      if (f === 'lowerLetter' || f === 'upperLetter') { var s = new Array(Math.floor((n - 1) / 26) + 2).join(String.fromCharCode(97 + (n - 1) % 26)); return f === 'upperLetter' ? s.toUpperCase() : s; }
      if (f === 'decimalZero') return (n < 10 ? '0' : '') + n; if (f === 'none') return '';
      if (f === 'ordinal') return n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
      if (f === 'hindiNumbers') return String(n).replace(/\d/g, function (d) { return String.fromCharCode(0x966 + +d); });
      if (f === 'hindiConsonants') return String.fromCharCode(0x914 + Math.min(n, 37)); if (f === 'hindiVowels') return '\u0905\u0906\u0907\u0908\u0909\u090A\u090B\u090F\u0910\u0913\u0914'.charAt((n - 1) % 11);
      return String(n);
    }
    /* the signs of all lists, counted once from the beginning to the end */
    D.label = new Map(); var at = {}, begun = {};
    function numOf(p) { var q = readP(one(p, 'pPr')), s = sty(q.style || dPS).p, id = q.num !== undefined ? q.num : s.num; if (!id || id === '0') return null; return { id: id, lv: q.lv !== undefined ? q.lv : s.lv || 0, own: q.num !== undefined }; }
    [].forEach.call(D.body.getElementsByTagNameNS('*', 'p'), function (p) {
      if (p.namespaceURI !== W && !/wordprocessingml/.test(p.namespaceURI)) return; var n = numOf(p); if (!n || !one(p, 'pPr')) return; var l = level(n.id, n.lv), key = nums[n.id] && nums[n.id].a, c = at[key] = at[key] || []; if (!l) return;
      var ov = nums[n.id].over[n.lv]; if (ov && ov.start !== undefined && !begun[n.id + ':' + n.lv]) { begun[n.id + ':' + n.lv] = 1; c[n.lv] = undefined; }
      var first = ov && ov.start !== undefined ? ov.start : l.start; c[n.lv] = c[n.lv] === undefined ? first : c[n.lv] + 1;
      for (var k = n.lv + 1; k < 9; k++) c[k] = undefined;
      var t = l.fmt === 'bullet' ? [].map.call(l.text, function (x) { return sign(x.codePointAt(0)); }).join('') : l.text.replace(/%(\d)/g, function (m, d) { d = d - 1; var q = level(n.id, d); if (c[d] === undefined) c[d] = q ? q.start : 1; return count(c[d], l.legal ? 'decimal' : q ? q.fmt : 'decimal'); });
      if (l.fmt === 'bullet' && /^o$/.test(l.text) && /courier/i.test(l.r.font || '')) t = '\u25E6';
      if (l.fmt === 'bullet' && !l.text && l.text !== ' ') t = '\u2022';
      D.label.set(p, { t: t, lv: l, own: n.own });
    });

    /* ---- settings, parts of pages */
    var set = byType('settings', 'settings.xml'), sr = set && set.documentElement;
    D.evenOdd = !!on(one(sr, 'evenAndOddHeaders')); D.tab = tw(v(one(sr, 'defaultTabStop'), 'val'), 36) || 36;
    var cm = kids(one(sr, 'compat'), 'compatSetting').filter(function (c) { return v(c, 'name') === 'compatibilityMode'; })[0]; D.compat = cm ? +v(cm, 'val') : 12;
    var edges = {};
    D.edge = function (id) { var r = D.rels[id]; if (!r) return null; if (!edges[id]) { var d = part(r.to); edges[id] = d ? { root: d.documentElement, rels: rels(r.to) } : { root: null }; } return edges[id].root ? edges[id] : null; };
    var fx = byType('footnotes', 'footnotes.xml'), ex = byType('endnotes', 'endnotes.xml'), feet = { f: {}, e: {} };
    if (fx) kids(fx.documentElement, 'footnote').forEach(function (n) { feet.f[v(n, 'id')] = n; }); if (ex) kids(ex.documentElement, 'endnote').forEach(function (n) { feet.e[v(n, 'id')] = n; });
    if (deep(D.body, 'commentReference').length) D.notes.comments = 1; if (deep(D.body, 'ins').length || deep(D.body, 'del').length) D.notes.changes = 1;

    /* ---- the order of things: content controls and accepted changes are opened, sections are found */
    D.items = []; D.secs = []; var page = 0, from = 0;
    function open1(e) { kids(e).forEach(function (c) {
      var n = c.localName;
      if (n === 'sdt') open1(one(c, 'sdtContent')); else if (n === 'ins' || n === 'customXml' || n === 'moveTo') open1(c);
      else if (n === 'sectPr') D.secs.push(section(c));
      else if (n === 'p' || n === 'tbl') {
        var it = { e: c, s: D.secs.length, pg: page, tbl: n === 'tbl' }, m = deep(c, 'lastRenderedPageBreak');
        if (n === 'p') { page += m.length; if (m.length && early(c, m[0])) it.pg = page; }
        else { it.rows = kids(c, 'tr').map(function (r) { var k = deep(r, 'lastRenderedPageBreak').length; page += k; return page; }); if (it.rows.length) it.pg = it.rows[0]; }
        D.items.push(it); var s = n === 'p' && one(one(c, 'pPr'), 'sectPr'); if (s) D.secs.push(section(s));
      }
    }); }
    /* nothing but the mark stands in front of it: the paragraph begins on the new page */
    function early(p, m) { var t = deep(p, 't'); return !t.length || !!(m.compareDocumentPosition(t[0]) & 4); }
    function section(s) {
      var z = one(s, 'pgSz'), m = one(s, 'pgMar'), c = one(s, 'cols'), q = { w: tw(v(z, 'w'), 595.3), h: tw(v(z, 'h'), 841.9), t: Math.abs(tw(v(m, 'top'), 72)), b: Math.abs(tw(v(m, 'bottom'), 72)), l: tw(v(m, 'left'), 72) + tw(v(m, 'gutter'), 0), r: tw(v(m, 'right'), 72), hd: tw(v(m, 'header'), 36), fd: tw(v(m, 'footer'), 36), type: v(one(s, 'type'), 'val') || 'nextPage', first: on(one(s, 'titlePg')), head: {}, foot: {}, start: v(one(s, 'pgNumType'), 'start'), fmt: v(one(s, 'pgNumType'), 'fmt') || 'decimal', va: v(one(s, 'vAlign'), 'val') };
      if (!(q.w > 60 && q.w < 4000 && q.h > 60 && q.h < 4000)) { q.w = 595.3; q.h = 841.9; } if (q.w - q.l - q.r < 40) q.l = q.r = q.w * 0.1; if (q.h - q.t - q.b < 60) q.t = q.b = q.h * 0.08;
      var before = D.secs[D.secs.length - 1]; if (before) { q.head = mix(before.head, {}); q.foot = mix(before.foot, {}); }
      kids(s, 'headerReference').forEach(function (h) { q.head[v(h, 'type') || 'default'] = rid(h); }); kids(s, 'footerReference').forEach(function (h) { q.foot[v(h, 'type') || 'default'] = rid(h); });
      var W1 = q.w - q.l - q.r, n = c ? num(v(c, 'num'), 1) : 1, own = kids(c, 'col'), x = 0; q.cols = [];
      if (own.length > 1 && !on1(v(c, 'equalWidth'))) own.forEach(function (k) { var w = tw(v(k, 'w'), 100); q.cols.push({ x: x, w: w }); x += w + tw(v(k, 'space'), 0); });
      else { n = Math.max(1, Math.min(12, n)); var g = n > 1 ? tw(v(c, 'space'), 36) : 0, w = (W1 - g * (n - 1)) / n; for (var i = 0; i < n; i++) q.cols.push({ x: i * (w + g), w: w }); }
      q.sep = c && on1(v(c, 'sep')); var pb = one(s, 'pgBorders'); if (pb) { q.frame = borders(pb); q.fromPage = v(pb, 'offsetFrom') === 'page'; }
      return q;
    }
    function rid(e) { for (var i = 0; i < e.attributes.length; i++) if (e.attributes[i].localName === 'id') return e.attributes[i].value; return ''; }
    open1(D.body); if (!D.secs.length || D.items.some(function (i) { return i.s >= D.secs.length; })) D.secs.push(section(doc.createElementNS(W, 'sectPr'))); D.marks = page + 1;

    /* ================================================================ a paragraph -> element(s) */
    function runStyle(st, s, where) {
      var cs = L.isIndic(s) || L.arab(s), f = (cs || st.rtl) && st.fcs || st.font || 'Times New Roman', z = (cs || st.rtl) && st.zcs || st.sz, c = st.c && st.c !== 'auto' ? hex(st.c) : where.dark ? '#fff' : '', q = {};
      q.fontFamily = family(f); q.fontSize = pt(st.va === 'superscript' || st.va === 'subscript' ? z * 0.65 : z); if ((cs || st.rtl) && st.bcs !== undefined ? st.bcs : st.b) q.fontWeight = '700'; if (st.i) q.fontStyle = 'italic'; if (c) q.color = c;
      var d = (st.u && st.u !== 'none' ? 'underline' : '') + (st.s ? ' line-through' : ''); if (d) q.textDecoration = d; if (st.u === 'double') q.textDecorationStyle = 'double';
      if (st.caps) q.textTransform = 'uppercase'; if (st.small) q.fontVariant = 'small-caps';
      var g = st.hl && HL[st.hl] || hex(st.sh); if (g) q.backgroundColor = g;
      if (st.va === 'superscript') { q.verticalAlign = 'super'; q.lineHeight = '0'; } if (st.va === 'subscript') { q.verticalAlign = 'sub'; q.lineHeight = '0'; } if (st.up) { q.position = 'relative'; q.top = pt(-st.up); }
      if (st.gap) q.letterSpacing = pt(st.gap); return q;
    }
    function dress(e, q) { for (var k in q) e.style[k] = q[k]; }
    function note(name) { if (!name || name in D.seen) return; D.seen[name] = 1; if (!hasFont(name) && !/symbol|wingding|webding/i.test(name) && !L.legacy(name)) D.notes.fonts.push(name); }
    D.seen = {};

    /* X: { rels, page, total, sec, tp, tr (from the table), dark, bench } */
    function para(p, X) {
      var pp = one(p, 'pPr'), own = readP(pp), sid = own.style && styles[own.style] ? own.style : dPS, S = sty(sid), lab = D.label.get(p), P = mix(dP, X.tp || {}), R = mix(dR, X.tr || {});
      if (lab && !lab.own) P = mix(P, lab.lv.p); P = mix(P, S.p); if (lab && lab.own) P = mix(P, lab.lv.p); P = mix(P, own); R = mix(R, S.r);
      var out = [], div, main = null, small = 0, dark = X.dark, sh = P.sh && P.sh !== 'auto' ? hex(P.sh) : ''; if (sh) dark = !bright(sh);
      var tag = P.out >= 0 && P.out < 6 || /^(title|heading [1-6])$/.test(S.name || '') ? 'h' : '';
      function start() {
        div = el('div', 'wd-p'); var s = div.style; if (tag) { div.setAttribute('role', 'heading'); div.setAttribute('aria-level', String(P.out >= 0 ? P.out + 1 : 1)); }
        s.marginTop = pt(P.sb); s.marginBottom = pt(P.sa); div.dir = P.rtl ? 'rtl' : 'ltr';
        if (P.l) s.marginInlineStart = pt(P.l); if (P.r) s.marginInlineEnd = pt(P.r); if (P.f) s.textIndent = pt(P.f);
        var j = P.jc; if (j === 'center') s.textAlign = 'center'; else if (j === 'right' || j === 'end') s.textAlign = 'end'; else if (j === 'both' || j === 'distribute' || /Kashida/.test(j || '')) { s.textAlign = 'justify'; if (j === 'distribute') s.textAlignLast = 'justify'; }
        if (sh) s.backgroundColor = sh;
        if (P.bd) ['top', 'bottom', 'left', 'right'].forEach(function (k) { var b = P.bd[k]; if (b) { var K = k.charAt(0).toUpperCase() + k.slice(1); s['border' + K] = pt(b.w) + ' ' + b.k + ' ' + b.c; s['padding' + K] = pt(b.s); if (k === 'left' || k === 'right') s['margin' + K] = pt(-b.s + (k === 'left' ? P.l : P.r)); } });
        div.wd = { P: P, sid: sid }; out.push(div);
      }
      start();
      /* fields: { page } and friends */
      var fields = [], link = null;
      function box() { return link || div; }
      function put(node) { box().appendChild(node); }
      function way(node) { var w = el('span', 'wd-way'); w.appendChild(node); return w; }
      function write(s, st) {
        if (!s) return; if (st.hide) return; if (!main || (!main.t && s.trim())) { main = { f: ((L.isIndic(s) || L.arab(s)) && st.fcs) || st.font, t: s.trim() }; }
        var f = st.font || '', old = L.isIndic(s) || L.arab(s) ? '' : L.legacy(f) || L.legacy(st.fcs || '');
        if (/symbol|wingding|webding/i.test(f)) s = [].map.call(s, function (c) { return sign(c.codePointAt(0)); }).join('');
        else if (old === 'kruti' && !hasFont(f)) { if (o.kruti) { s = o.kruti(s); D.notes.kruti = 1; } else D.notes.old = 1; } else if (old && !hasFont(f)) D.notes.old = 1; else note((L.isIndic(s) || L.arab(s)) && st.fcs || f);
        var z = (L.isIndic(s) || L.arab(s)) && st.zcs || st.sz; if (z && !st.va) small = small ? Math.min(small, z) : z;
        var e = el('span'); dress(e, runStyle(st, s, { dark: dark })); if (st.rtl ? !P.rtl : P.rtl && !L.arab(s) && s.trim()) { e.style.direction = st.rtl ? 'rtl' : 'ltr'; e.style.unicodeBidi = 'embed'; } else if (st.rtl && !L.arab(s) && s.trim()) e.className = 'wd-way'; e.appendChild(document.createTextNode(s)); put(e);
      }
      function run(r, base) {
        var rp = readR(one(r, 'rPr')), st = mix(base, rp.style ? sty(rp.style).r : {}); st = mix(st, rp); if (rp.style && sty(rp.style).name === 'hyperlink' && !st.u) st.u = 'single';
        for (var c = r.firstElementChild; c; c = c.nextElementSibling) {
          var n = c.localName, top = fields[fields.length - 1];
          if (n === 'fldChar') {
            var k = v(c, 'fldCharType'), ff = one(c, 'ffData'), cb = one(ff, 'checkBox');
            if (k === 'begin') { fields.push({ ask: '', in: true }); if (cb) { var ck = one(cb, 'checked') || one(cb, 'default'); write(on(ck) ? '\u2611' : '\u2610', st); } }
            else if (k === 'separate' && top) { top.in = false; field(top, st); }
            else if (k === 'end' && top) { if (top.in) { top.in = false; field(top, st); if (top.val === undefined && /^\s*(PAGE|NUMPAGES|SECTIONPAGES)/.test(top.ask)) write('1', st); } if (top.link) link = null; fields.pop(); }
            continue;
          }
          if (n === 'instrText') { if (top) top.ask += c.textContent; continue; }
          if (fields.some(function (f) { return f.in || f.val !== undefined; })) continue;
          if (n === 't') write(c.textContent, st);
          else if (n === 'tab') { var t = el('span', 'wd-tab'); dress(t, { fontSize: pt(st.sz) }); t.textContent = '\t'; put(way(t)); div.wd.tabs = 1; }
          else if (n === 'ptab') { var t2 = el('span', 'wd-tab'); t2.textContent = '\t'; t2.wdAt = v(c, 'alignment'); put(way(t2)); div.wd.tabs = 1; }
          else if (n === 'br') { var ty = v(c, 'type'); if (ty === 'page' || ty === 'column') { if (X.inline) continue; out.push({ brk: ty }); link = null; start(); div.wd.cont = 1; div.style.marginTop = '0'; div.style.textIndent = '0'; } else put(el('br')); }
          else if (n === 'cr') put(el('br')); else if (n === 'noBreakHyphen') write('\u2011', st); else if (n === 'softHyphen') write('\u00AD', st);
          else if (n === 'sym') write(sign(parseInt(v(c, 'char'), 16) || 0x2022), mix(st, { font: 'Arial' }));
          else if (n === 'drawing') drawing(c, st); else if (n === 'pict' || n === 'object') vml(c, st);
          else if (n === 'AlternateContent') { var ch = one(c, 'Choice'), d = deep(ch, 'drawing')[0]; if (d) drawing(d, st); else { var fb = one(c, 'Fallback'); kids(fb).forEach(function (q) { if (q.localName === 'pict') vml(q, st); }); } }
          else if (n === 'footnoteReference' || n === 'endnoteReference') { var fn = feet[n.charAt(0) === 'f' ? 'f' : 'e'][v(c, 'id')]; if (fn && !X.edge) { if (D.foot.indexOf(fn) < 0) D.foot.push(fn); write(String(D.foot.indexOf(fn) + 1), mix(st, { va: 'superscript' })); D.notes.foot = 1; } }
          else if (n === 'footnoteRef' || n === 'endnoteRef') write(String(X.foot || ''), mix(st, { va: 'superscript' }));
        }
      }
      function field(f, st) {
        var a = f.ask.trim(), m = a.match(/^(\w+)/), n = m ? m[1].toUpperCase() : '';
        if (n === 'PAGE' && X.page) f.val = count(X.no || X.page, /roman/.test(a) ? 'lowerRoman' : /ROMAN/.test(a) ? 'upperRoman' : X.sec.fmt); else if ((n === 'NUMPAGES' || n === 'SECTIONPAGES') && X.total) f.val = String(X.total);
        if (f.val !== undefined) write(f.val, st);
        if (n === 'HYPERLINK') { var u = a.match(/^HYPERLINK\s+(?:\\\w\s+)?"([^"]+)"/i); if (u && href(u[1])) { f.link = 1; link = anchor(u[1]); div.appendChild(link); } }
      }
      function anchor(u) { var a = el('a', 'wd-a'); a.href = u; a.rel = 'noopener noreferrer nofollow'; a.target = '_blank'; return a; }
      function go(e, base) {
        for (var c = e.firstElementChild; c; c = c.nextElementSibling) switch (c.localName) {
          case 'r': run(c, base); break;
          case 'hyperlink': var r = X.rels[rid(c)], old = link; if (r && r.ext && href(r.to)) { link = anchor(r.to); div.appendChild(link); } go(c, base); link = old; break;
          case 'fldSimple': var f = { ask: v(c, 'instr') || '' }; field(f, mix(base, readR(one(one(c, 'r'), 'rPr')))); if (f.val === undefined) go(c, base); if (f.link) link = null; break;
          case 'ins': case 'moveTo': case 'smartTag': case 'customXml': case 'bdo': case 'dir': go(c, base); break;
          case 'sdt': if (one(c, 'sdtContent')) go(one(c, 'sdtContent'), base); break;
          case 'oMath': case 'oMathPara': D.notes.math = 1; write([].map.call(deep(c, 't'), function (t) { return t.textContent; }).join(''), mix(base, { i: true })); break;
        }
      }

      /* ---- pictures and text boxes */
      function blob(b, e, crop) {
        var id = null; for (var i = 0; b && i < b.attributes.length; i++) if (b.attributes[i].localName === 'embed' || (b.attributes[i].localName === 'id' && !id)) id = b.attributes[i].value;
        var url = D.pic(X.rels[id]); if (!url) { D.notes.pics = 1; e.classList.add('wd-none'); return e; }
        var im = el('img'); im.src = url; im.alt = ''; im.decoding = 'sync'; e.appendChild(im);
        if (crop) { var q = ['l', 't', 'r', 'b'].map(function (k) { return Math.max(0, num(crop.getAttribute(k), 0) / 100000); }), w = 1 - q[0] - q[2], h = 1 - q[1] - q[3]; if (w > 0.02 && h > 0.02 && (w < 0.999 || h < 0.999)) { im.style.cssText = 'position:absolute;width:' + 100 / w + '%;height:' + 100 / h + '%;left:' + -100 * q[0] / w + '%;top:' + -100 * q[1] / h + '%;max-width:none'; e.style.overflow = 'hidden'; } }
        return e;
      }
      function emu(e, a) { return num(e && e.getAttribute(a), 0) / 12700; }
      function drawing(d, st) {
        var a = d.firstElementChild; if (!a) return; var ex = one(a, 'extent'), w = emu(ex, 'cx'), h = emu(ex, 'cy'), bl = deep(a, 'blip')[0], tx = deep(a, 'txbxContent')[0], e = el('span', 'wd-pic'); if (!(w > 0 && h > 0)) return;
        if (bl && deep(a, 'pic').length < 2) { blob(bl, e, deep(a, 'srcRect')[0]); var dp = one(a, 'docPr'); if (e.firstChild && dp) e.firstChild.alt = dp.getAttribute('descr') || ''; }
        else if (tx) { e.className = 'wd-pic wd-box'; var sp = deep(a, 'spPr')[0], fi = one(one(sp, 'solidFill'), 'srgbClr'), ln = one(sp, 'ln'), lc = one(one(ln, 'solidFill'), 'srgbClr'), fc = fi && hex(fi.getAttribute('val')); if (fc) e.style.backgroundColor = fc; if (ln && !one(ln, 'noFill')) e.style.border = pt(Math.max(0.5, num(ln.getAttribute('w'), 9525) / 12700)) + ' solid ' + (lc && hex(lc.getAttribute('val')) || '#000'); inside(tx, e, fc ? !bright(fc) : false); if (deep(a, 'txbxContent').length > 1) D.notes.shapes = 1; }
        else { D.notes.shapes = 1; return; }
        e.style.width = pt(w); if (tx) e.style.minHeight = pt(h); else e.style.height = pt(h);
        if (a.localName === 'inline') { put(e); small = small || st.sz; return; }
        var H = one(a, 'positionH'), V = one(a, 'positionV'), behind = a.getAttribute('behindDoc') === '1', none = !!one(a, 'wrapNone') || behind, tb = !!one(a, 'wrapTopAndBottom');
        place(e, { w: w, h: h, none: none, tb: tb, behind: behind, hf: H && H.getAttribute('relativeFrom'), hx: H && one(H, 'posOffset') ? num(one(H, 'posOffset').textContent, 0) / 12700 : 0, ha: H && one(H, 'align') ? one(H, 'align').textContent : '', vf: V && V.getAttribute('relativeFrom'), vy: V && one(V, 'posOffset') ? num(one(V, 'posOffset').textContent, 0) / 12700 : 0, va: V && one(V, 'align') ? one(V, 'align').textContent : '', dl: emu(a, 'distL'), dr: emu(a, 'distR') });
      }
      function place(e, q) {
        var s = X.sec, W1 = X.width || s.w - s.l - s.r, x = q.ha === 'center' ? (W1 - q.w) / 2 : q.ha === 'right' || q.ha === 'outside' ? W1 - q.w : q.ha ? 0 : q.hf === 'page' ? q.hx - s.l : q.hx;
        if (q.none || (q.vf === 'page' || q.vf === 'margin') && !q.tb && !X.inline) { e.classList.add('wd-abs'); q.x = x; e.wdAt = q; if (q.none) { put(e); return; } }
        if (q.none) return; e.classList.remove('wd-abs'); e.wdAt = null;
        if (q.tb || q.w > 0.72 * W1) { e.style.display = 'block'; e.style.textIndent = '0'; e.style.marginInlineStart = pt(Math.max(0, x)); div.insertBefore(e, div.firstChild); return; }
        var right = x + q.w / 2 > W1 / 2, LI = P.rtl ? P.r || 0 : P.l || 0, RI = P.rtl ? P.l || 0 : P.r || 0; x = Math.max(x, 6 - s.l); e.style.cssFloat = right ? 'right' : 'left'; e.style.margin = pt(q.vf === 'paragraph' || !q.vf ? Math.max(0, Math.min(q.vy, 60)) : 0) + ' ' + pt(right ? W1 - x - q.w - RI : Math.max(4, q.dr)) + ' 4pt ' + pt(right ? Math.max(4, q.dl) : x - LI); div.insertBefore(e, div.firstChild);
      }
      function inside(c, e, dk) { kids(c).forEach(function (q) { var Y = mix(X, { inline: 1, width: 0, dark: dk, tp: null, tr: null }); if (q.localName === 'p') para(q, Y).forEach(function (b) { if (!b.brk) e.appendChild(b); }); else if (q.localName === 'tbl') e.appendChild(table(q, Y)); }); }
      function css(s, k) { var m = (s || '').match(new RegExp('(?:^|;)\\s*' + k + '\\s*:\\s*([^;]+)')); return m ? m[1].trim() : ''; }
      function vml(c, st) {
        var im = deep(c, 'imagedata')[0], tp = deep(c, 'textpath'), tx = deep(c, 'txbxContent')[0], sh = deep(c, 'shape')[0] || deep(c, 'rect')[0] || deep(c, 'roundrect')[0], s = sh && sh.getAttribute('style') || '', w = tw(css(s, 'width'), 0), h = tw(css(s, 'height'), 0); if (/^[\d.]+$/.test(css(s, 'width'))) { w = num(css(s, 'width'), 0) * 0.75; h = num(css(s, 'height'), 0) * 0.75; }
        var word = [].filter.call(tp, function (t) { return t.getAttribute('string'); })[0], e = el('span', 'wd-pic');
        if (word && w && h) { e.className = 'wd-pic wd-abs wd-wash'; e.style.width = pt(w); e.style.height = pt(h); var g = el('span'); g.textContent = word.getAttribute('string'); g.style.fontSize = pt(h); g.style.lineHeight = pt(h); g.style.color = (sh.getAttribute('fillcolor') || '#c0c0c0').replace(/ .*$/, ''); g.style.fontWeight = /bold/.test(word.getAttribute('style') || '') ? '700' : '400'; e.appendChild(g); e.wdAt = { none: 1, behind: 1, mid: 1, w: w, h: h, turn: num(css(s, 'rotation'), 0), word: 1 }; put(e); return; }
        if (im && w && h) { blob(im, e); e.style.width = pt(w); e.style.height = pt(h); if (/absolute/.test(css(s, 'position'))) place(e, { w: w, h: h, none: /wrap/.test(css(s, 'mso-wrap-style')) || num(css(s, 'z-index'), 1) < 0, behind: num(css(s, 'z-index'), 1) < 0, hf: 'column', hx: tw(css(s, 'margin-left'), 0), vf: 'paragraph', vy: tw(css(s, 'margin-top'), 0), dl: 4, dr: 4 }); else put(e); small = small || st.sz; return; }
        if (tx) { e.className = 'wd-pic wd-box'; if (w) e.style.width = pt(w); if (h) e.style.minHeight = pt(h); inside(tx, e, false); div.insertBefore(e, div.firstChild); e.style.cssFloat = 'right'; return; }
        if (sh || deep(c, 'line').length || deep(c, 'group').length || deep(c, 'OLEObject').length) D.notes.shapes = 1;
      }

      if (lab) {
        var lr = mix(mix(R, readR(one(pp, 'rPr'))), lab.lv.r), hang = P.f < 0 ? -P.f : 0, b = el('span', 'wd-num'); b.textContent = lab.t; dress(b, runStyle(mix(lr, { u: 'none', font: /symbol|wingding|courier/i.test(lr.font || '') ? 'Arial' : lr.font }), lab.t, { dark: dark }));
        b.style.textIndent = '0'; if (hang && lab.lv.suff === 'tab') { b.style.minWidth = pt(hang); b.style.display = 'inline-block'; } else b.style.marginInlineEnd = lab.lv.suff === 'nothing' ? '0' : '.35em'; div.appendChild(b);
      }
      go(p, R);
      var pm = mix(R, readR(one(pp, 'rPr')));
      out.forEach(function (d) {
        if (d.brk) return; var f = (main && main.f) || pm.font || 'Times New Roman', z = small || pm.sz, s = d.style, r = ratio(X.bench, f);
        s.fontFamily = family(f); s.fontSize = pt(z);
        if (P.rule === 'exact') s.lineHeight = pt(P.line / 20); else if (P.rule === 'atLeast') s.lineHeight = r * z >= P.line / 20 ? String(r) : pt(P.line / 20); else s.lineHeight = String(Math.round(r * P.line / 240 * 1000) / 1000);
        d.wd.empty = !d.querySelector('span:not(.wd-num),br,img') ; if (d.wd.empty && !d.firstChild) { d.appendChild(el('br')); s.fontSize = pt(pm.sz); }
      });
      /* a page break at the end of a paragraph leaves no empty line on the next page */
      if (out.length > 1 && out[out.length - 1].wd && out[out.length - 1].wd.empty) out.pop();
      if (out.length > 1 && out[0].wd && out[0].wd.empty && out[1].brk && !lab) out[0].wd.flat = 1;
      return out;
    }
    function bright(c) { var n = parseInt(c.slice(1), 16); return 0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255) > 110; }
    function href(u) { return /^(https?:|mailto:)/i.test(u) ? u : ''; }

    /* ================================================================ a table -> element */
    function table(t, X, only) {
      var tp = one(t, 'tblPr'), sid = v(one(tp, 'tblStyle'), 'val') || dTS, ch = chain(sid), T = { bd: {}, mar: { left: 5.4, right: 5.4, top: 0, bottom: 0 }, band: 1 }, tpP = {}, tpR = {}, cell0 = {}, part = {};
      ch.forEach(function (s) { if (s.t) { T.bd = mix(T.bd, s.t.bd); T.mar = mix(T.mar, s.t.mar); if (s.t.band) T.band = s.t.band; if (s.t.jc) T.jc = s.t.jc; } tpP = mix(tpP, s.p); tpR = mix(tpR, s.r); cell0 = mix(cell0, s.c); for (var k in s.part) { var q = part[k] || { p: {}, r: {}, c: {} }, z = s.part[k]; part[k] = { p: mix(q.p, z.p), r: mix(q.r, z.r), c: { bd: mix(q.c.bd || {}, z.c.bd), sh: z.c.sh || q.c.sh, va: z.c.va || q.c.va } }; } });
      var ow = readC(tp); if (one(tp, 'tblBorders')) T.bd = mix(T.bd, borders(one(tp, 'tblBorders'))); T.mar = mix(T.mar, ow.mar); T.jc = v(one(tp, 'jc'), 'val') || T.jc;
      var lk = one(tp, 'tblLook'), hx = parseInt(v(lk, 'val') || '0', 16) || 0, look = function (k, bit) { var a = v(lk, k); return a !== null ? on1(a) : !!(hx & bit); };
      var fr = look('firstRow', 32), lr = look('lastRow', 64), fc = look('firstColumn', 128), lc = look('lastColumn', 256), nh = look('noHBand', 512), nv = look('noVBand', 1024);
      var rows = kids(t).reduce(function (a, r) { if (r.localName === 'tr') a.push(r); else if (r.localName === 'sdt') a = a.concat(kids(one(r, 'sdtContent'), 'tr')); else if (r.localName === 'ins') a = a.concat(kids(r, 'tr')); return a; }, []);
      var grid = kids(one(t, 'tblGrid'), 'gridCol').map(function (g) { return tw(v(g, 'w'), 0); }), R = [], N = 0;
      rows.forEach(function (r) {
        var tr = one(r, 'trPr'), at = num(v(one(tr, 'gridBefore'), 'val'), 0), a = [], cells = kids(r).reduce(function (q, c) { if (c.localName === 'tc') q.push(c); else if (c.localName === 'sdt') q = q.concat(kids(one(c, 'sdtContent'), 'tc')); return q; }, []); if (one(tr, 'del')) return;
        if (at) a.push({ at: 0, cs: at, gap: 1 });
        cells.forEach(function (c) { var cp = one(c, 'tcPr'), cs = Math.max(1, num(v(one(cp, 'gridSpan'), 'val'), 1)), vm = one(cp, 'vMerge'); a.push({ e: c, cp: cp, at: at, cs: cs, vm: vm ? v(vm, 'val') === 'restart' ? 1 : 2 : 0, w: tw(v(one(cp, 'tcW'), 'w'), 0) }); at += cs; });
        N = Math.max(N, at); R.push({ e: r, tr: tr, cells: a, n: at });
      });
      if (grid.length < N || grid.some(function (g) { return !(g > 0); })) { grid = grid.slice(0, N); while (grid.length < N) grid.push(0); R.forEach(function (r) { r.cells.forEach(function (c) { if (c.cs === 1 && c.w > grid[c.at]) grid[c.at] = c.w; }); }); }
      var sum = grid.reduce(function (a, b) { return a + b; }, 0), full = X.width || X.sec.w - X.sec.l - X.sec.r; if (!sum) { grid = grid.map(function () { return full / Math.max(1, N); }); sum = full; } else grid = grid.map(function (g) { return g || 20; });
      sum = grid.reduce(function (a, b) { return a + b; }, 0);
      var tb = el('table', 'wd-t'), cg = el('colgroup'), body = el('tbody'); tb.style.width = pt(sum); if (on(one(tp, 'bidiVisual'))) tb.dir = 'rtl'; else tb.dir = 'ltr';
      grid.forEach(function (g) { var c = el('col'); c.style.width = pt(g); cg.appendChild(c); }); tb.appendChild(cg); tb.appendChild(body);
      var ind = tw(v(one(tp, 'tblInd'), 'w'), 0); if (D.compat < 15) ind -= T.mar.left;
      var RT = tb.dir === 'rtl', far = T.jc === 'right' || T.jc === 'end';   /* a table from right to left begins at the right edge */
      if (T.jc === 'center') { tb.style.marginLeft = tb.style.marginRight = 'auto'; } else if (far !== RT) { tb.style.marginLeft = 'auto'; if (ind && !far) tb.style.marginRight = pt(ind); } else if (ind && !far) tb.style.marginLeft = pt(ind);
      R.forEach(function (r, ri) {
        var tr = el('tr'), h = one(r.tr, 'trHeight'); if (h) tr.style.height = pt(tw(v(h, 'val'), 0)); if (on(one(r.tr, 'tblHeader'))) tr.wdHead = 1; if (on(one(r.tr, 'cantSplit'))) tr.wdWhole = 1; tr.wdRow = ri;
        r.cells.forEach(function (c) {
          if (c.gap) { var g = el('td', 'wd-gap'); g.colSpan = c.cs; tr.appendChild(g); return; } if (c.vm === 2) return;
          var td = el('td'), rs = 1; if (c.cs > 1) td.colSpan = c.cs;
          if (c.vm === 1) { for (var k = ri + 1; k < R.length; k++) { var q = R[k].cells.filter(function (z) { return z.at === c.at; })[0]; if (q && q.vm === 2) rs++; else break; } if (rs > 1) td.rowSpan = rs; }
          var own = readC(c.cp), ps = [], bd = {}, P = tpP, Q = tpR, sh = cell0.sh, va = cell0.va, top = ri === 0, low = ri + rs >= R.length, left = c.at === 0, right = c.at + c.cs >= N;
          if (!nv) ps.push(Math.floor((c.at - (fc ? 1 : 0)) / 1) % 2 ? 'band2Vert' : 'band1Vert'); if (!nh && !(fr && top)) ps.push(Math.floor((ri - (fr ? 1 : 0)) / T.band) % 2 ? 'band2Horz' : 'band1Horz'); if (fc && left) ps.push('firstCol'); if (lc && right) ps.push('lastCol'); if (fr && top) ps.push('firstRow'); if (lr && low) ps.push('lastRow');
          bd = { top: top ? T.bd.top : T.bd.insideH, bottom: low ? T.bd.bottom : T.bd.insideH, left: left ? T.bd.left : T.bd.insideV, right: right ? T.bd.right : T.bd.insideV };
          ps.forEach(function (k) { var z = part[k]; if (!z) return; P = mix(P, z.p); Q = mix(Q, z.r); if (z.c.sh) sh = z.c.sh; if (z.c.va) va = z.c.va; if (z.c.bd) { var b = z.c.bd; ['top', 'bottom', 'left', 'right'].forEach(function (s) { if (b[s] !== undefined) bd[s] = b[s]; }); if (b.insideV !== undefined && /Row|Horz/.test(k)) { if (!left) bd.left = b.insideV; if (!right) bd.right = b.insideV; } if (b.insideH !== undefined && /Col|Vert/.test(k)) { if (!top) bd.top = b.insideH; if (!low) bd.bottom = b.insideH; } } });
          if (own.bd) ['top', 'bottom', 'left', 'right'].forEach(function (s) { if (own.bd[s] !== undefined) bd[s] = own.bd[s]; }); if (own.sh) sh = own.sh; if (own.va) va = own.va;
          var m = mix(T.mar, own.mar), s = td.style, rtl = tb.dir === 'rtl'; s.padding = pt(m.top) + ' ' + pt(rtl ? m.left : m.right) + ' ' + pt(m.bottom) + ' ' + pt(rtl ? m.right : m.left);
          ['top', 'bottom', 'left', 'right'].forEach(function (k) { var b = bd[k], K = rtl && k === 'left' ? 'Right' : rtl && k === 'right' ? 'Left' : k.charAt(0).toUpperCase() + k.slice(1); s['border' + K] = b ? pt(b.w) + ' ' + b.k + ' ' + b.c : b === null ? 'hidden' : 'none'; });
          var bg = sh && sh !== 'auto' ? hex(sh) : ''; if (bg) s.backgroundColor = bg; if (va === 'center') s.verticalAlign = 'middle'; else if (va === 'bottom') s.verticalAlign = 'bottom';
          var dirn = v(one(c.cp, 'textDirection'), 'val'), into = td; if (dirn === 'btLr' || dirn === 'tbRl') { into = el('div', dirn === 'btLr' ? 'wd-up' : 'wd-down'); td.appendChild(into); }
          var w = 0; for (var j = c.at; j < c.at + c.cs; j++) w += grid[j] || 0; var Y = mix(X, { tp: P, tr: Q, dark: bg ? !bright(bg) : X.dark, width: Math.max(10, w - m.left - m.right), inline: 1 });
          fill(c.e, into, Y); tr.appendChild(td);
        });
        if (r.n < N) { var e = el('td', 'wd-gap'); e.colSpan = N - r.n; tr.appendChild(e); }
        if (tr.children.length || rows.length > 1) body.appendChild(tr);
      });
      /* the preview shows the rows of one page, with the head above them */
      if (only) { var keep = [].filter.call(body.children, function (r) { return only[r.wdRow]; }), heads = [].filter.call(body.children, function (r) { return r.wdHead && !only[r.wdRow]; }); body.textContent = ''; heads.concat(keep).forEach(function (r) { body.appendChild(r); }); }
      return tb;
    }
    function fill(c, into, Y) {
      kids(c).forEach(function (q) { var n = q.localName; if (n === 'p') para(q, Y).forEach(function (b) { if (!b.brk) into.appendChild(b); }); else if (n === 'tbl') into.appendChild(table(q, Y)); else if (n === 'sdt') fill(one(q, 'sdtContent'), into, Y); else if (n === 'ins' || n === 'customXml') fill(q, into, Y); });
      tight(into);
      /* the empty paragraph Word wants behind a table in a cell takes no room */
      var z = into.lastElementChild, y = z && z.previousElementSibling; if (z && z.wd && z.wd.empty && y && y.tagName === 'TABLE') z.style.cssText += ';line-height:1pt;font-size:1pt';
    }
    /* "no distance between paragraphs of the same kind" */
    function tight(box) { for (var a = box.firstElementChild; a; a = a.nextElementSibling) { var b = a.nextElementSibling; if (a.wd && b && b.wd && a.wd.sid === b.wd.sid) { if (a.wd.P.ctx) a.style.marginBottom = '0'; if (b.wd.P.ctx) b.style.marginTop = '0'; } } }

    D.para = para; D.table = table; D.fill = fill; D.count = count; D.base = mix(dR, sty(dPS).r);
    return D;
  }
  function find(u, s) { for (var i = 0, n = Math.min(u.length, 4e6) - s.length; i < n; i++) { if (u[i] !== s.charCodeAt(0)) continue; for (var k = 1; k < s.length && u[i + k] === s.charCodeAt(k); k++); if (k === s.length) return true; } return false; }
  function get(zip, name) { var f = Object.prototype.hasOwnProperty.call(zip, name) ? zip[name] : null; return f ? f() : null; }

  /* ================================================================== paper */
  async function flow(D, bench, o) {
    var items = o.only === undefined ? D.items : D.items.filter(function (i) { return i.tbl ? i.rows.indexOf(o.only) >= 0 : i.pg === o.only; }), sheets = 0, sheet = null, sec = null, frames = [], fi = 0, base = 0, no = 0, area = null, last = 0, grow = o.only !== undefined, prev = null;
    if (!items.length) items = [{ e: null, s: Math.min(D.secs.length - 1, (D.items.filter(function (i) { return i.pg < o.only; }).pop() || { s: 0 }).s) }];

    function X(more) { return mix({ rels: D.rels, sec: sec, bench: bench }, more || {}); }
    function edge(kind, which, h) {
      var set = sec[kind], id = set[which]; if (!id) return null; var E = D.edge(id); if (!E) return null;
      var box = el('div', 'wd-edge'); box.style.left = pt(sec.l); box.style.width = pt(sec.w - sec.l - sec.r); if (kind === 'head') box.style.top = pt(sec.hd); else box.style.bottom = pt(sec.fd);
      D.fill(E.root, box, X({ rels: E.rels, page: h.page, no: no, total: h.total, edge: 1, inline: 1 })); return box;
    }
    function begin(s) {
      finish(); sec = s; sheets++; no++; sheet = el('div', 'wd-sheet'); sheet.style.setProperty('--w', pt(sec.w)); sheet.style.setProperty('--h', pt(sec.h)); sheet.wdW = sec.w; sheet.wdH = sec.h; bench.appendChild(sheet);
      var pg = o.only !== undefined ? o.only + 1 : sheets, kind = sec.first && sec.used !== 1 ? 'first' : D.evenOdd && no % 2 === 0 ? 'even' : 'default', h = { page: pg, total: o.total || 0 }; sec.used = 1; if (o.only !== undefined) { no = pg; kind = sec.first && !D.items.some(function (i) { return i.pg < o.only && D.secs[i.s] === sec; }) ? 'first' : D.evenOdd && pg % 2 === 0 ? 'even' : 'default'; }
      var top = edge('head', kind, h), low = edge('foot', kind, h), t = sec.t, b = sec.b;
      if (top) { sheet.appendChild(top); tabs(top); t = Math.max(t, sec.hd + top.offsetHeight * 0.75); } if (low) { sheet.appendChild(low); tabs(low); b = Math.max(b, sec.fd + low.offsetHeight * 0.75); }
      if (sec.frame) { var f = el('div', 'wd-frame'), m = sec.frame, off = function (k, d) { return m[k] ? pt(sec.fromPage ? m[k].s : Math.max(2, d - m[k].s)) : pt(d); }; f.style.inset = off('top', sec.t) + ' ' + off('right', sec.r) + ' ' + off('bottom', sec.b) + ' ' + off('left', sec.l); ['top', 'right', 'bottom', 'left'].forEach(function (k) { if (m[k]) f.style['border' + k.charAt(0).toUpperCase() + k.slice(1)] = pt(m[k].w) + ' ' + m[k].k + ' ' + m[k].c; }); sheet.appendChild(f); }
      area = { t: t, h: Math.max(40, sec.h - t - b) }; columns(t);
    }
    function columns(y) {
      frames = sec.cols.map(function (c) { var f = el('div', 'wd-frame-text'); f.style.left = pt(sec.l + c.x); f.style.width = pt(c.w); f.style.top = pt(y); f.wdH = (area.t + area.h - y) / 0.75; f.wdY = y; sheet.appendChild(f); return f; }); fi = 0;
      if (sec.sep) sec.cols.slice(1).forEach(function (c, i) { var l = el('div', 'wd-sep'), a = sec.cols[i]; l.style.left = pt(sec.l + (a.x + a.w + c.x) / 2); l.style.top = pt(y); l.style.height = pt(area.t + area.h - y); sheet.appendChild(l); });
    }
    function bottom(f) { var z = f.lastElementChild; return z ? z.offsetTop + z.offsetHeight : 0; }
    function finish() {
      if (!sheet) return; var H = sec.h, need = 0;
      frames.forEach(function (f) { need = Math.max(need, f.wdY + bottom(f) * 0.75); });
      if (grow) { var free = sec.h - area.t - area.h; if (need + free > H + 1) { H = need + free; sheet.style.setProperty('--h', pt(H)); sheet.wdH = H; } }
      if (sec.va === 'center' && frames.length === 1 && fi === 0 && frames[0].wdY === area.t) { var room = area.h - bottom(frames[0]) * 0.75; if (room > 2) frames[0].style.top = pt(area.t + room / 2); }
      settle(); sheet.remove(); o.sheet(sheet, sheets); sheet = null;
    }
    /* pictures that stand anywhere on the page, behind or in front of the text */
    function settle() {
      var list = [].slice.call(sheet.querySelectorAll('.wd-abs')); if (!list.length) return; var S = sheet.getBoundingClientRect(), k = 0.75;
      list.forEach(function (e) {
        var q = e.wdAt, p = e.closest('.wd-p'), r = p ? p.getBoundingClientRect() : S, x, y, box = el('div', 'wd-layer' + (q.behind ? ' wd-low' : ''));
        if (q.mid) { x = sec.l + (sec.w - sec.l - sec.r - q.w) / 2; y = sec.t + (sec.h - sec.t - sec.b - q.h) / 2; }
        else {
          x = q.hf === 'page' ? (q.ha === 'center' ? (sec.w - q.w) / 2 : q.ha === 'right' ? sec.w - q.w : q.ha ? 0 : q.hx) : q.hf === 'margin' || !p ? sec.l + q.x : (p.parentNode.getBoundingClientRect().left - S.left) * k + q.x;
          y = q.vf === 'page' ? (q.va === 'center' ? (sec.h - q.h) / 2 : q.va === 'bottom' ? sec.h - q.h : q.va ? 0 : q.vy) : q.vf === 'margin' ? sec.t + (q.va === 'center' ? (sec.h - sec.t - sec.b - q.h) / 2 : q.va === 'bottom' ? sec.h - sec.t - sec.b - q.h : q.vy) : (r.top - S.top) * k + q.vy;
        }
        box.style.left = pt(x); box.style.top = pt(y); if (q.turn) box.style.transform = 'rotate(' + q.turn + 'deg)'; e.classList.remove('wd-abs'); box.appendChild(e); sheet.appendChild(box);
        if (q.word) { var g = e.firstChild, w = g.getBoundingClientRect ? g.offsetWidth * k : 0; if (w > 0) { g.style.transform = 'scaleX(' + q.w / w + ')'; } }
      });
    }

    /* tab stops: measured where the text stands */
    function tabs(root) {
      var list = root.wd && root.wd.tabs ? [root] : root.wd ? [] : [].filter.call(root.querySelectorAll('.wd-p'), function (p) { return p.wd && p.wd.tabs; });
      list.forEach(function (p) {
        var P = p.wd.P, rtl = !!P.rtl, stops = (P.tabs || []).filter(function (t) { return t.k !== 'clear' && t.k !== 'bar'; }).sort(function (a, b) { return a.x - b.x; }), W1 = p.parentNode.getBoundingClientRect().width * 0.75;
        [].forEach.call(p.querySelectorAll('.wd-tab'), function (t) {
          if (t.closest('.wd-p') !== p) return; t.style.width = '0'; t.style.display = 'inline-block';
          var B = p.parentNode.getBoundingClientRect(), r = t.getBoundingClientRect(), x = (rtl ? B.right - r.right : r.left - B.left) * 0.75, st = t.wdAt ? { x: t.wdAt === 'right' ? W1 : t.wdAt === 'center' ? W1 / 2 : 0, k: t.wdAt } : stops.filter(function (s) { return s.x > x + 0.8; })[0], w;
          if (P.f < 0 && P.l > x + 0.8 && (!st || st.x > P.l)) st = { x: P.l, k: 'left' };
          if (!st || st.x > W1 + 60) st = { x: (Math.floor(x / D.tab + 0.02) + 1) * D.tab, k: 'left' };
          w = st.x - x;
          if (st.k === 'right' || st.k === 'end' || st.k === 'center' || st.k === 'decimal') { var g = document.createRange(); g.setStartAfter(t); var n = [].filter.call(p.querySelectorAll('.wd-tab,br'), function (q) { return t.compareDocumentPosition(q) & 4; })[0]; if (n) g.setEndBefore(n); else g.setEnd(p, p.childNodes.length); var own = [].reduce.call(g.getClientRects(), function (a, c) { return c.width ? [Math.min(a[0], c.left), Math.max(a[1], c.right)] : a; }, [1e9, -1e9]), l = own[1] > own[0] ? (own[1] - own[0]) * 0.75 : 0; w -= st.k === 'center' ? l / 2 : l; }
          t.style.width = pt(Math.max(1, w)); if (st.lead && st.lead !== 'none') { t.classList.add('wd-lead'); t.style.borderBottomStyle = st.lead === 'dot' ? 'dotted' : st.lead === 'hyphen' ? 'dashed' : 'solid'; }
        });
      });
    }

    /* ---- cutting where the page ends. All numbers are pixels of the bench */
    function limitOf(f, b) { var P = b && b.wd && b.wd.P, r = P && P.rule !== 'exact' && P.rule !== 'atLeast' && P.line > 240 ? parseFloat(b.style.lineHeight) * parseFloat(b.style.fontSize) / 0.75 * (1 - 240 / P.line) : 0; return f.getBoundingClientRect().top + f.wdH + 0.7 + (r > 0 ? Math.min(r, 8) : 0); }
    function low(e) { return e.getBoundingClientRect().bottom; }
    function cutP(p, y) {
      if (p.wd && (p.wd.P.kl || p.wd.empty)) return null;
      var g = document.createRange(); g.selectNodeContents(p); var lines = [];
      [].forEach.call(g.getClientRects(), function (r) { if (r.height < 1 || (r.width < 0.1 && lines.length)) return; var m = (r.top + r.bottom) / 2, l = lines[lines.length - 1]; if (l && m < l.b && m > l.t) { l.b = Math.max(l.b, r.bottom); l.t = Math.min(l.t, r.top); } else if (!l || r.top > l.t) lines.push({ t: r.top, b: r.bottom }); });
      var n = lines.length, fit = 0; while (fit < n && lines[fit].b <= y) fit++;
      if (fit >= n) return null; var wc = !p.wd || p.wd.P.wc !== false; if (wc) { if (n - fit < 2) fit--; if (fit < 2) fit = 0; if (fit && n < 4) fit = 0; } if (fit < 1) return null;
      /* the first letter of the line behind the cut */
      var walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), nodes = [], total = 0, t; while ((t = walk.nextNode())) { if (t.length && !t.parentNode.closest('.wd-num,.wd-tab,.wd-pic')) { nodes.push({ n: t, a: total }); total += t.length; } }
      var mid = (lines[fit - 1].b + lines[fit].t) / 2, lo = 0, hi = total; function spot(k) { var i = nodes.length - 1; while (i > 0 && nodes[i].a > k) i--; return { n: nodes[i].n, o: k - nodes[i].a }; }
      function below(k) { for (var q = k; q < Math.min(total, k + 60); q++) { var s = spot(q); g.setStart(s.n, s.o); g.setEnd(s.n, Math.min(s.n.length, s.o + 1)); var r = g.getClientRects(); r = r[r.length - 1]; if (r && r.height > 0.5) return (r.top + r.bottom) / 2 > mid; } return true; }
      while (lo < hi) { var m2 = (lo + hi) >> 1; if (below(m2)) hi = m2; else lo = m2 + 1; }
      if (lo <= 0 || lo >= total) return null; var c = spot(lo); while (c.o > 0 && c.o < c.n.length && L.hangs(c.n.data.charAt(c.o))) c.o--;
      g.setStart(c.n, c.o); g.setEnd(p, p.childNodes.length); var part = g.extractContents(), q2 = p.cloneNode(false); q2.appendChild(part); q2.wd = mix(p.wd || {}, { cont: 1 }); q2.style.marginTop = '0'; q2.style.textIndent = '0'; p.style.marginBottom = '0'; if (p.style.textAlign === 'justify') p.style.textAlignLast = 'justify'; if (p.style.borderBottom) { p.style.borderBottom = ''; q2.style.borderTop = ''; }
      return q2;
    }
    function cutBox(box, y) {
      for (var a = box.firstElementChild; a; a = a.nextElementSibling) if (low(a) > y) break;
      if (!a) return []; var rest = [], q = a.tagName === 'TABLE' ? cutT(a, y) : a.wd ? cutP(a, y) : null, b = q ? a.nextElementSibling : a; if (q) rest.push(q);
      while (b) { var n = b.nextElementSibling; b.remove(); rest.push(b); b = n; } return rest;
    }
    function cutT(t, y) {
      var rows = [].slice.call(t.tBodies[0].rows), heads = 0, i, k, cut = -1; while (heads < rows.length - 1 && rows[heads].wdHead) heads++;
      for (i = 0; i < rows.length; i++) if (low(rows[i]) > y) { cut = i; break; } if (cut < 0) return null;
      /* cells that reach over several rows stay in one piece where that is possible */
      var start = cut; for (i = 0; i < start; i++) for (k = 0; k < rows[i].cells.length; k++) if (i + rows[i].cells[k].rowSpan > start && i > heads) { start = i; }
      var tall = rows[cut].getBoundingClientRect(), page = area.h / 0.75, part = null;
      if (cut >= heads && (!rows[cut].wdWhole || tall.height > page) && (tall.height > 0.35 * page || start <= heads) && y - tall.top > 40 && ![].some.call(rows[cut].cells, function (c) { return c.rowSpan > 1; })) {
        part = rows[cut].cloneNode(false); var some = false; [].forEach.call(rows[cut].cells, function (c) { var d = c.cloneNode(false); cutBox(c, y - 2).forEach(function (n) { d.appendChild(n); some = true; }); part.appendChild(d); }); rows[cut].style.height = part.style.height = ''; if (!some) part = null; start = cut + (part ? 1 : 0);
      }
      if (!part && start <= heads) { if (start <= 0 || cut <= heads) return null; start = Math.max(cut, heads + 1); }
      var t2 = t.cloneNode(false), body = el('tbody'); t2.appendChild(t.firstElementChild.cloneNode(true)); t2.appendChild(body); rows.slice(0, heads).forEach(function (r) { var c = r.cloneNode(true); c.wdHead = 1; body.appendChild(c); });
      if (part) body.appendChild(part); rows.slice(start).forEach(function (r) { body.appendChild(r); }); if (body.rows.length <= heads) return null; return t2;
    }

    function next(hard) { if (fi < frames.length - 1) fi++; else begin(sec); frames[fi].wdHard = hard; }
    function lay(b) {
      for (var guard = 0; guard < 400; guard++) {
        var f = frames[fi]; if (!f.firstChild && !f.wdHard && b.wd && !b.wd.first) b.style.marginTop = '0';
        f.appendChild(b); near(b); tabs(b); if (grow && fi === frames.length - 1) return; if (low(b) <= limitOf(f, b)) return;
        var more = b.tagName === 'TABLE' ? cutT(b, limitOf(f)) : cutP(b, limitOf(f, b));
        if (more) { next(); b = more; continue; }
        if (f.firstElementChild === b) { if (f.wdY > area.t + 1 && !grow) { b.remove(); next(); continue; } if (b.tagName === 'TABLE' && b.tBodies[0].rows.length > 1) { var t2 = force(b); if (t2) { next(); b = t2; continue; } } return; }
        /* headings go along with what they stand over */
        var take = [b], a = b.previousElementSibling; b.remove(); while (a && a.wd && a.wd.P.kn && a !== f.firstElementChild && take.length < 6) { var z = a.previousElementSibling; a.remove(); take.unshift(a); a = z; }
        next(); if (take.length > 1) { take.slice(0, -1).forEach(function (q) { lay(q); }); } b = take[take.length - 1];
      }
    }
    function force(t) { var rows = t.tBodies[0].rows; if (rows.length < 2) return null; var t2 = t.cloneNode(false), body = el('tbody'); t2.appendChild(t.firstElementChild.cloneNode(true)); t2.appendChild(body); while (rows.length > 1) body.insertBefore(rows[rows.length - 1], body.firstChild); return t2; }
    function near(b) { var a = b.previousElementSibling; if (a && a.wd && b.wd && a.wd.sid === b.wd.sid) { if (a.wd.P.ctx) a.style.marginBottom = '0'; if (b.wd.P.ctx) b.style.marginTop = '0'; } if (a && a.tagName === 'TABLE' && b.tagName === 'TABLE') b.style.marginTop = '-.75pt'; }

    /* columns end at the same height where the next section goes on below them */
    function even() {
      if (frames.length < 2 || fi === 0 && !frames[0].firstChild) return; var all = []; frames.forEach(function (f) { [].forEach.call(f.children, function (c) { all.push(c); }); }); if (all.length < 2 || frames.some(function (f) { return f.wdHard; })) return;
      var hs = all.map(function (c) { return c.getBoundingClientRect().height + parseFloat(getComputedStyle(c).marginBottom); }), sum = hs.reduce(function (a, b) { return a + b; }, 0), lo = Math.max(sum / frames.length * 0.95, 20), hi = frames[0].wdH, fit = function (h) { var k = 0, y = 0; for (var i = 0; i < hs.length; i++) { if (y + hs[i] > h + 1 && y) { k++; y = 0; } if (k >= frames.length || hs[i] > h + 1) return false; y += hs[i]; } return true; };
      if (!fit(hi)) return; for (var i = 0; i < 14; i++) { var m = (lo + hi) / 2; if (fit(m)) hi = m; else lo = m; } var k = 0, y = 0; all.forEach(function (c, n) { if (y + hs[n] > hi + 1 && y) { k++; y = 0; } frames[k].appendChild(c); y += hs[n]; });
    }

    var clock = performance.now(), i, seen = -1;
    D.secs.forEach(function (s) { s.used = 0; });
    for (i = 0; i < items.length; i++) {
      var it = items[i], s = D.secs[Math.min(it.s, D.secs.length - 1)];
      if (s !== sec || !sheet) {
        if (sheet && s.type === 'continuous' && Math.abs(s.w - sec.w) < 1 && Math.abs(s.h - sec.h) < 1) {
          if (o.only === undefined || true) even(); var y = 0; frames.forEach(function (f) { var z = f.lastElementChild; y = Math.max(y, f.wdY + (bottom(f) + (z ? parseFloat(getComputedStyle(z).marginBottom) || 0 : 0)) * 0.75); }); sec = s; s.used = 1;
          if (y > area.t + area.h - 14 && !grow) begin(s); else columns(y);
        } else { if (s.start !== null && s !== sec) no = +s.start - 1; if (/^(odd|even)Page$/.test(s.type) && sheet && (no + 1) % 2 !== (s.type === 'oddPage' ? 1 : 0)) begin(s); begin(s); }
      }
      if (it.e) {
        var out;
        if (it.tbl) { var pick = null; if (o.only !== undefined) { pick = {}; it.rows.forEach(function (p, r) { if (p === o.only) pick[r] = 1; }); } out = [D.table(it.e, X({ width: sec.cols[fi].w }), pick)]; }
        else { out = D.para(it.e, X({ width: sec.cols[fi].w })); if (out[0].wd && out[0].wd.P.pb && frames[fi].firstChild && o.only === undefined) { begin(sec); frames[fi].wdHard = 1; } }
        for (var j = 0; j < out.length; j++) {
          var b = out[j]; if (b.brk) { if (b.brk === 'page') { if (o.only === undefined) { begin(sec); frames[0].wdHard = 1; } } else next(1); continue; }
          if (b.wd && (b.wd.flat || b.wd.empty && !b.wd.first && one(one(it.e, 'pPr'), 'sectPr') && i && items[i - 1].s === it.s && !items[i - 1].tbl)) continue; if (!i && !j && b.wd) b.wd.first = 1; if (it.tbl) { b.wdT = 1; } if (b.querySelector && b.querySelector('img')) await pictures(b); lay(b);
        }
      }
      if (o.stopped && o.stopped()) { if (sheet) sheet.remove(); throw new Error('stopped'); }
      if (performance.now() - clock > 40) { await rest(); clock = performance.now(); }
    }
    /* footnotes stand at the end */
    if (o.only === undefined && D.foot.length) { var line = el('div', 'wd-p wd-foot'); lay(line); for (i = 0; i < D.foot.length; i++) { var box = el('div'); D.fill(D.foot[i], box, X({ foot: i + 1, width: sec.cols[0].w })); [].slice.call(box.children).forEach(function (c) { lay(c); }); } }
    finish(); void last; void prev; void seen; void base; return sheets;
  }
  /* sizes are known from the file, so nothing jumps; a picture only has to be there before the sheet is shown */
  function pictures(b) { return Promise.all([].map.call(b.querySelectorAll('img'), function (m) { return m.complete ? 0 : new Promise(function (r) { var t = setTimeout(r, 4000); m.onload = m.onerror = function () { clearTimeout(t); r(); }; }); })); }

  window.WORDFILE = { open: open, flow: flow, hasFont: hasFont };
})();
