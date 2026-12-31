/* PDF to Excel: the small helpers that work on bytes (the same as in PDF to Word). No libraries, nothing leaves the device.
   ZIP.inflate(bytes, pos)        unpacks "deflate" data (PDF pages, Excel files)
   ZIP.read(bytes)                names and contents of a .zip / .xlsx
   ZIP.write(files)               -> Promise<Blob>, files: [{ name, data: Uint8Array | string, pressed: true for JPG and PNG }]
   RAW.open(bytes)                looks into a PDF for one thing pdf.js does not hand over: the words a program wrote next to
                                  joined letters ("ActualText"). Chrome, Google Docs and LibreOffice write Hindi, Tamil or Urdu
                                  letters that way: without it half of the vowel signs are missing. */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ inflate (RFC 1951) */
  var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  var LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  var DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  var ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

  /* code lengths -> { t: table over the next "bits" bits, value << 4 | length } */
  function huff(lens) {
    var max = 0, count = new Uint16Array(16), next = new Uint16Array(16), i, code = 0;
    for (i = 0; i < lens.length; i++) { count[lens[i]]++; if (lens[i] > max) max = lens[i]; }
    count[0] = 0;
    for (i = 1; i < 16; i++) { code = (code + count[i - 1]) << 1; next[i] = code; }
    var bits = max || 1, t = new Uint16Array(1 << bits);
    for (i = 0; i < lens.length; i++) {
      var l = lens[i]; if (!l) continue;
      var c = next[l]++, r = 0;
      for (var k = 0; k < l; k++) { r = r << 1 | (c & 1); c >>= 1; }
      for (var j = r; j < t.length; j += 1 << l) t[j] = i << 4 | l;
    }
    return { t: t, m: t.length - 1 };
  }
  var FIX_L = null, FIX_D = null;
  function inflate(src, pos, end) {
    pos = pos || 0; end = end || src.length;
    var out = new Uint8Array(Math.max(4096, (end - pos) * 4)), n = 0, hold = 0, have = 0, last = 0;
    function need(k) { while (have < k) { hold |= (pos < end ? src[pos] : 0) << have; if (pos > end + 8) throw new Error('inflate'); pos++; have += 8; } }
    function bits(k) { if (!k) return 0; need(k); var v = hold & ((1 << k) - 1); hold >>>= k; have -= k; return v; }
    function sym(h) { need(15); var e = h.t[hold & h.m], l = e & 15; if (!l) throw new Error('inflate'); hold >>>= l; have -= l; return e >> 4; }
    function room(k) { if (n + k > out.length) { var b = new Uint8Array(Math.max(out.length * 2, n + k)); b.set(out); out = b; } }
    while (!last) {
      last = bits(1);
      var type = bits(2);
      if (type === 0) {
        hold >>>= have & 7; have -= have & 7;
        while (have >= 8) { pos--; have -= 8; }
        hold = 0; have = 0;
        var len = src[pos] | src[pos + 1] << 8; pos += 4;
        room(len); out.set(src.subarray(pos, pos + len), n); n += len; pos += len;
        if (pos > end) throw new Error('inflate');
        continue;
      }
      if (type === 3) throw new Error('inflate');
      var L, D, i;
      if (type === 1) {
        if (!FIX_L) {
          var a = new Uint8Array(288); for (i = 0; i < 288; i++) a[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8;
          FIX_L = huff(a); FIX_D = huff(new Uint8Array(32).fill(5));
        }
        L = FIX_L; D = FIX_D;
      } else {
        var hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = new Uint8Array(19), all = new Uint8Array(hl + hd);
        for (i = 0; i < hc; i++) cl[ORDER[i]] = bits(3);
        var C = huff(cl);
        for (i = 0; i < hl + hd;) {
          var s = sym(C), rep, val = 0;
          if (s < 16) { all[i++] = s; continue; }
          if (s === 16) { val = all[i - 1]; rep = 3 + bits(2); } else if (s === 17) rep = 3 + bits(3); else rep = 11 + bits(7);
          while (rep-- && i < hl + hd) all[i++] = val;
        }
        L = huff(all.subarray(0, hl)); D = huff(all.subarray(hl));
      }
      for (;;) {
        var x = sym(L);
        if (x < 256) { if (n === out.length) room(1); out[n++] = x; continue; }
        if (x === 256) break;
        x -= 257;
        var ln = LB[x] + bits(LE[x]), d = sym(D), dist = DB[d] + bits(DE[d]);
        if (dist > n) throw new Error('inflate');
        room(ln);
        for (var q = n - dist, e2 = n + ln; n < e2;) out[n++] = out[q++];
      }
    }
    return out.subarray(0, n);
  }

  /* ------------------------------------------------------------------ zip */
  var CRC = null;
  function crc32(b) {
    if (!CRC) { CRC = new Uint32Array(256); for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[i] = c >>> 0; } }
    var r = 0xffffffff; for (var j = 0; j < b.length; j++) r = CRC[(r ^ b[j]) & 255] ^ (r >>> 8);
    return (r ^ 0xffffffff) >>> 0;
  }
  function read(b) {
    var v = new DataView(b.buffer, b.byteOffset, b.byteLength), i = b.length - 22, files = {};
    for (; i >= 0 && i > b.length - 70000; i--) if (v.getUint32(i, true) === 0x06054b50) break;
    if (i < 0 || v.getUint32(i, true) !== 0x06054b50) throw new Error('not a zip');
    var n = v.getUint16(i + 10, true), at = v.getUint32(i + 16, true), dec = new TextDecoder();
    for (var k = 0; k < n; k++) {
      if (v.getUint32(at, true) !== 0x02014b50) break;
      var how = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), full = v.getUint32(at + 24, true), nl = v.getUint16(at + 28, true), loc = v.getUint32(at + 42, true);
      var name = dec.decode(b.subarray(at + 46, at + 46 + nl));
      files[name] = entry(how, size, full, loc);
      at += 46 + nl + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
    function entry(how, size, full, loc) {
      return function () {
        if (full > 300 * 1048576) throw new Error('too big');
        var s = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true), d = b.subarray(s, s + size);
        return how === 0 ? d : how === 8 ? inflate(d, 0) : null;
      };
    }
    return files;
  }
  async function press(d) {
    if (typeof CompressionStream !== 'function') return null;
    try { return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { return null; }
  }
  async function write(files, type) {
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

  /* ------------------------------------------------------------------ reading the objects of a PDF */
  function space(c) { return c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0; }
  function digit(c) { return c >= 48 && c <= 57; }
  function delim(c) { return c === 40 || c === 41 || c === 60 || c === 62 || c === 91 || c === 93 || c === 123 || c === 125 || c === 47 || c === 37; }

  /* one value from the bytes: numbers, true..., { n: name }, { r: object number }, { s: bytes of a string }, arrays, { d: {...} } */
  function Lexer(b, p) { this.b = b; this.p = p || 0; }
  Lexer.prototype.skip = function () {
    var b = this.b, p = this.p;
    for (;;) {
      while (p < b.length && space(b[p])) p++;
      if (b[p] === 37) { while (p < b.length && b[p] !== 10 && b[p] !== 13) p++; } else break;
    }
    this.p = p;
  };
  Lexer.prototype.next = function () {           /* { op: 'word' } for operators and keywords, undefined at the end */
    this.skip();
    var b = this.b, p = this.p, c = b[p], s, o, x;
    if (p >= b.length) return undefined;
    if (c === 47) { s = ''; p++; while (p < b.length && !space(b[p]) && !delim(b[p])) { if (b[p] === 35) { s += String.fromCharCode(parseInt(String.fromCharCode(b[p + 1], b[p + 2]), 16)); p += 3; } else s += String.fromCharCode(b[p++]); } this.p = p; return { n: s }; }
    if (c === 40) return this.str();
    if (c === 60 && b[p + 1] === 60) {
      this.p = p + 2; o = {};
      for (;;) {
        var k = this.next();
        if (k === undefined || k.op === '>>') break;
        if (!k || k.n === undefined) continue;
        x = this.value(); if (x && x.op === '>>') break; o[k.n] = x;
      }
      return { d: o };
    }
    if (c === 60) {
      var h = []; p++; s = '';
      while (p < b.length && b[p] !== 62) { if (!space(b[p])) s += String.fromCharCode(b[p]); p++; }
      if (s.length & 1) s += '0';
      for (var i = 0; i < s.length; i += 2) h.push(parseInt(s.substr(i, 2), 16) & 255);
      this.p = p + 1; return { s: h };
    }
    if (c === 62 && b[p + 1] === 62) { this.p = p + 2; return { op: '>>' }; }
    if (c === 91) { this.p = p + 1; o = []; for (;;) { x = this.value(); if (x === undefined || (x && x.op === ']')) break; o.push(x); if (o.length > 200000) break; } return o; }
    if (c === 93) { this.p = p + 1; return { op: ']' }; }
    if (c === 41 || c === 62 || c === 123 || c === 125) { this.p = p + 1; return { op: String.fromCharCode(c) }; }
    var q = p; while (q < b.length && !space(b[q]) && !delim(b[q])) q++;
    s = ''; for (i = p; i < q; i++) s += String.fromCharCode(b[i]);
    this.p = q;
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return parseFloat(s);
    return s === 'true' ? true : s === 'false' ? false : s === 'null' ? null : { op: s };
  };
  Lexer.prototype.value = function () {          /* like next(), but "12 0 R" becomes a reference */
    var v = this.next();
    if (typeof v !== 'number' || v < 0 || v % 1) return v;
    var keep = this.p, g = this.next();
    if (typeof g === 'number') { var r = this.next(); if (r && r.op === 'R') return { r: v }; }
    this.p = keep; return v;
  };
  Lexer.prototype.str = function () {
    var b = this.b, p = this.p + 1, deep = 1, o = [];
    while (p < b.length) {
      var c = b[p++];
      if (c === 92) {
        c = b[p++];
        if (c >= 48 && c <= 55) { var v = c - 48; for (var k = 0; k < 2 && b[p] >= 48 && b[p] <= 55; k++) v = v * 8 + b[p++] - 48; o.push(v & 255); }
        else if (c === 13) { if (b[p] === 10) p++; } else if (c !== 10) o.push(c === 110 ? 10 : c === 114 ? 13 : c === 116 ? 9 : c === 98 ? 8 : c === 102 ? 12 : c);
        continue;
      }
      if (c === 40) deep++; else if (c === 41 && !--deep) break;
      o.push(c);
    }
    this.p = p; return { s: o };
  };

  function open(b) {
    var where = new Map(), cache = new Map(), streams = new Map(), packed = [], i = 0;
    /* a plain walk through the file: "12 0 obj". It also copes with damaged tables and with files that were saved several times (the last one counts). */
    while ((i = b.indexOf(111, i)) !== -1) {                                   /* o */
      if (b[i + 1] !== 98 || b[i + 2] !== 106 || !space(b[i - 1])) { i++; continue; }
      var p = i - 1; while (space(b[p])) p--; var g = p; while (digit(b[p])) p--;
      if (p === g || !space(b[p])) { i += 3; continue; }
      while (space(b[p])) p--; var e = p; while (digit(b[p])) p--;
      if (p === e) { i += 3; continue; }
      var num = 0; for (var k = p + 1; k <= e; k++) num = num * 10 + b[k] - 48;
      where.set(num, i + 3);
      var lx = new Lexer(b, i + 3); lx.skip();
      i += 3;
      if (b[lx.p] === 60 && b[lx.p + 1] === 60) {
        var o = lx.next(); lx.skip(); var d = o && o.d;
        if (d && b[lx.p] === 115 && b[lx.p + 1] === 116 && b[lx.p + 2] === 114) {     /* a stream: jump over its bytes */
          if (d.Type && d.Type.n === 'ObjStm') packed.push(num);
          i = typeof d.Length === 'number' && d.Length > 0 && lx.p + d.Length < b.length ? lx.p + d.Length : lx.p;
        } else i = Math.max(i, lx.p);
      }
    }
    var inside = new Map();
    packed.forEach(function (n) {
      var s = stream(n); if (!s) return;
      var d = s.dict, lx = new Lexer(s.data, 0), first = get(d.First), count = get(d.N);
      for (var j = 0; j < count; j++) { var a = lx.next(), off = lx.next(); if (typeof a !== 'number' || typeof off !== 'number') break; if (!where.has(a)) inside.set(a, [n, first + off]); }
    });

    function get(v) {                              /* follows references */
      for (var hop = 0; v && v.r !== undefined && hop < 20; hop++) {
        var n = v.r;
        if (!cache.has(n)) {
          var x;
          if (where.has(n)) x = new Lexer(b, where.get(n)).value();
          else if (inside.has(n)) { var q = inside.get(n), s = stream(q[0]); x = s ? new Lexer(s.data, q[1]).value() : null; }
          cache.set(n, x === undefined ? null : x);
        }
        v = cache.get(n);
      }
      return v;
    }
    function stream(n) {
      if (streams.has(n)) return streams.get(n);
      var res = null;
      try {
        var lx = new Lexer(b, where.get(n)), o = lx.next(); lx.skip();
        if (o && o.d && b[lx.p] === 115) {
          var s = lx.p + 6; if (b[s] === 13) s++; if (b[s] === 10) s++;
          var len = get(o.d.Length), end = s + (typeof len === 'number' ? len : 0), f = get(o.d.Filter);
          if (!len || !hasEnd(end)) { end = s; while (end < b.length && !hasEnd(end)) end++; }
          var data = b.subarray(s, end);
          if (Array.isArray(f)) f = f.length === 1 ? get(f[0]) : f.length ? { n: '?' } : null;
          if (f && f.n === 'FlateDecode') data = inflate(data, 2); else if (f) data = null;
          var pr = get(o.d.DecodeParms); if (Array.isArray(pr)) pr = get(pr[0]);
          if (data && pr && pr.d && get(pr.d.Predictor) > 1) data = null;
          if (data) res = { dict: o.d, data: data };
        }
      } catch (e) { res = null; }
      if (streams.size > 40) streams.clear();
      streams.set(n, res); return res;
    }
    function hasEnd(p) { while (space(b[p])) p++; return b[p] === 101 && b[p + 1] === 110 && b[p + 2] === 100 && b[p + 3] === 115 && b[p + 4] === 116; }

    /* every BMC / BDC of a page in the order in which it is painted (pages and the forms inside them): its ActualText, or null */
    function marks(pageNum) {
      var out = [], page = get({ r: pageNum });
      if (!page || !page.d) return null;
      var c = page.d.Contents, cc = get(c), list = Array.isArray(cc) ? cc : [c], all = [], size = 0;
      for (var i = 0; i < list.length; i++) { if (!list[i] || list[i].r === undefined) return null; var s = stream(list[i].r); if (!s) return null; all.push(s.data); size += s.data.length + 1; }
      var joined = new Uint8Array(size), at = 0; all.forEach(function (x) { joined.set(x, at); at += x.length; joined[at++] = 10; });
      var res = null, node = page; for (var hop = 0; node && node.d && hop < 40; hop++) { if (node.d.Resources) { res = get(node.d.Resources); break; } node = get(node.d.Parent); }
      out.tf = [];
      return walk(joined, res, out, 0) ? out : null;
    }
    /* how heavy the letters of a font are: today's web fonts have one name for thin and bold */
    function weight(R, name) {
      var F = get(R.Font), f = F && F.d && name && name.n !== undefined ? get(F.d[name.n]) : null, d = f && f.d ? get(f.d.FontDescriptor) : null;
      return d && d.d ? { w: get(d.d.FontWeight) || 0, i: get(d.d.ItalicAngle) || 0 } : null;
    }
    function walk(data, res, out, deep) {
      if (deep > 8) return false;
      var lx = new Lexer(data, 0), args = [], v, R = res && res.d || {};
      while ((v = lx.next()) !== undefined) {
        if (!v || v.op === undefined) { args.push(v); if (args.length > 60) args.shift(); continue; }
        var op = v.op;
        if (op === 'Tf') out.tf.push(weight(R, args[args.length - 2]));
        else if (op === 'BMC') out.push(null);
        else if (op === 'BDC') {
          var pr = args[args.length - 1];
          if (pr && pr.n !== undefined) { var P = get(R.Properties); pr = P && P.d ? get(P.d[pr.n]) : null; }
          var a = pr && pr.d && get(pr.d.ActualText);
          out.push(a && a.s ? text(a.s) : null);
        } else if (op === 'Do' && args.length && args[args.length - 1] && args[args.length - 1].n !== undefined) {
          var X = get(R.XObject), ref = X && X.d && X.d[args[args.length - 1].n], fd = ref && get(ref);
          if (fd && fd.d && get(fd.d.Subtype) && get(fd.d.Subtype).n === 'Form' && ref.r !== undefined) {
            var fs = stream(ref.r); if (!fs) return false;
            if (!walk(fs.data, fd.d.Resources ? get(fd.d.Resources) : res, out, deep + 1)) return false;
          }
        } else if (op === 'ID') {                  /* a picture inside the page: jump to its end */
          var p = lx.p + 1; while (p < data.length && !(data[p] === 69 && data[p + 1] === 73 && space(data[p - 1]) && (space(data[p + 2]) || p + 2 >= data.length))) p++;
          lx.p = p + 2;
        }
        args = [];
      }
      return true;
    }
    return { marks: marks };
  }
  function text(s) {
    var o = '', i;
    if (s[0] === 254 && s[1] === 255) { for (i = 2; i + 1 < s.length; i += 2) o += String.fromCharCode(s[i] << 8 | s[i + 1]); return o; }
    if (s[0] === 255 && s[1] === 254) { for (i = 2; i + 1 < s.length; i += 2) o += String.fromCharCode(s[i + 1] << 8 | s[i]); return o; }
    if (s[0] === 239 && s[1] === 187 && s[2] === 191) return new TextDecoder().decode(new Uint8Array(s.slice(3)));
    for (i = 0; i < s.length; i++) o += String.fromCharCode(s[i]);
    return o;
  }

  window.ZIP = { inflate: inflate, read: read, write: write, crc32: crc32 };
  window.RAW = { open: open };
})();
