/* What a photo file says about itself, read on the device: when it was taken and where.
   Only small pieces of the file are read (never the whole photo), so 100 large photos are no problem.
   Understands JPEG, HEIC / HEIF / AVIF, PNG and WebP. Anything broken or unknown gives "nothing found", never an error.
   PhotoMeta.read(file) -> Promise<{ kind, date: {y,m,d,h,mi,s}|null, off: '+05:30'|'', pos: {lat, lng, acc|null}|null }>
   PhotoMeta.plusCode(lat, lng, digits) -> '7JFJ...' (Open Location Code, worked out here)
   PhotoMeta.parseLL(text) -> {lat, lng, dec}|null */
(function () {
  'use strict';
  var EMPTY = new DataView(new ArrayBuffer(0));

  function bytes(file, from, n) {
    return new Promise(function (res) {
      if (from < 0 || n <= 0 || from >= file.size) { res(EMPTY); return; }
      var r = new FileReader();
      r.onload = function () { res(new DataView(r.result)); };
      r.onerror = function () { res(EMPTY); };
      r.readAsArrayBuffer(file.slice(from, Math.min(file.size, from + n)));
    });
  }
  function word(v, p, n) { var s = '', i; for (i = 0; i < n && p + i < v.byteLength; i++) s += String.fromCharCode(v.getUint8(p + i)); return s; }
  function sub(v, p, n) { return new DataView(v.buffer, v.byteOffset + p, Math.max(0, Math.min(n, v.byteLength - p))); }

  /* ---------------------------------------------------------------- the EXIF block itself (a small TIFF) */
  var SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  function tiff(v) {
    var out = { date: null, off: '', pos: null }, le, len = v.byteLength;
    if (len < 14) return out;
    if (v.getUint16(0) === 0x4949) le = true; else if (v.getUint16(0) === 0x4D4D) le = false; else return out;
    if (v.getUint16(2, le) !== 42) return out;
    function ifd(p) {
      var o = {}, n, i, e, type, count, size, at;
      if (!p || p + 2 > len) return o;
      n = Math.min(v.getUint16(p, le), 400);
      for (i = 0; i < n; i++) {
        e = p + 2 + i * 12;
        if (e + 12 > len) break;
        type = v.getUint16(e + 2, le); count = v.getUint32(e + 4, le);
        if (!SIZE[type] || count > 65535) continue;
        size = SIZE[type] * count;
        at = size <= 4 ? e + 8 : v.getUint32(e + 8, le);
        if (at + size > len) continue;
        o[v.getUint16(e, le)] = { type: type, count: count, at: at };
      }
      return o;
    }
    function text(x) { return x && x.type === 2 ? word(v, x.at, x.count).replace(/\0[\s\S]*$/, '').trim() : ''; }
    function num(x) { return !x ? 0 : x.type === 3 ? v.getUint16(x.at, le) : x.type === 4 ? v.getUint32(x.at, le) : 0; }
    function ratio(x, i) {
      if (!x || (x.type !== 5 && x.type !== 10) || i >= x.count) return NaN;
      var a = x.type === 5 ? v.getUint32(x.at + i * 8, le) : v.getInt32(x.at + i * 8, le), b = x.type === 5 ? v.getUint32(x.at + i * 8 + 4, le) : v.getInt32(x.at + i * 8 + 4, le);
      return b ? a / b : NaN;
    }
    var first = ifd(v.getUint32(4, le));
    var ex = ifd(num(first[0x8769])), gps = ifd(num(first[0x8825]));
    /* 0x9003 = when the photo was taken, 0x9004 = when it was stored in the camera. 0x0132 is the last change of the file: not used */
    [0x9003, 0x9004].some(function (tag, i) {
      out.date = when(text(ex[tag]));
      if (out.date) { var z = text(ex[i ? 0x9012 : 0x9011]); if (/^[+-]\d\d:\d\d$/.test(z)) out.off = z; }
      return !!out.date;
    });
    function angle(x) {
      var d = ratio(x, 0), m = x && x.count > 1 ? ratio(x, 1) : 0, s = x && x.count > 2 ? ratio(x, 2) : 0;
      if (isNaN(m)) m = 0;
      if (isNaN(s)) s = 0;
      return d + m / 60 + s / 3600;
    }
    var ns = text(gps[1]).charAt(0).toUpperCase(), ew = text(gps[3]).charAt(0).toUpperCase();
    var lat = angle(gps[2]), lng = angle(gps[4]);
    if (/[NS]/.test(ns) && /[EW]/.test(ew) && lat >= 0 && lat <= 90 && lng >= 0 && lng <= 180 && (lat || lng)) {
      var acc = ratio(gps[0x1F], 0);
      out.pos = { lat: ns === 'S' ? -lat : lat, lng: ew === 'W' ? -lng : lng, acc: acc > 0 && acc < 1e6 ? acc : null };
    }
    return out;
  }
  function when(s) {
    var m = /^(\d{4})[:\-\/.](\d\d)[:\-\/.](\d\d)[ T]+(\d\d):(\d\d)(?::(\d\d))?/.exec(s || '');
    if (!m) return null;
    var o = { y: +m[1], m: +m[2], d: +m[3], h: +m[4], mi: +m[5], s: +(m[6] || 0) };
    var back = new Date(Date.UTC(o.y, o.m - 1, o.d));
    if (o.y < 1990 || o.y > 2100 || back.getUTCMonth() !== o.m - 1 || back.getUTCDate() !== o.d || o.h > 23 || o.mi > 59 || o.s > 60) return null;
    return o;
  }

  /* ---------------------------------------------------------------- where the block stands in each kind of file */
  function jpeg(file) {
    var guard = 0;
    function step(p) {
      if (++guard > 60) return Promise.resolve(null);
      return bytes(file, p, 65550).then(function (v) {
        var q = 0, id, n;
        while (q + 4 <= v.byteLength) {
          if (v.getUint8(q) !== 0xFF) return null;
          id = v.getUint8(q + 1);
          if (id === 0xFF) { q++; continue; }
          if (id === 0xD8 || id === 0x01 || (id >= 0xD0 && id <= 0xD7)) { q += 2; continue; }
          if (id === 0xDA || id === 0xD9) return null;
          n = v.getUint16(q + 2);
          if (n < 2) return null;
          if (id === 0xE1) {
            if (q + 2 + n > v.byteLength && q > 0) return step(p + q);
            if (word(v, q + 4, 6) === 'Exif\0\0') return tiff(sub(v, q + 10, n - 8));
          }
          q += 2 + n;
        }
        return v.byteLength ? step(p + q) : null;
      });
    }
    return step(0);
  }

  function heic(file) {
    /* boxes: find "meta", in it the item of type "Exif" (iinf / infe) and where its bytes stand (iloc) */
    var guard = 0;
    function top(p) {
      if (++guard > 40 || p + 8 > file.size) return Promise.resolve(null);
      return bytes(file, p, 16).then(function (v) {
        if (v.byteLength < 8) return null;
        var n = v.getUint32(0), id = word(v, 4, 4);
        if (n === 1 && v.byteLength >= 16) n = v.getUint32(8) * 4294967296 + v.getUint32(12);
        if (n === 0) n = file.size - p;
        if (n < 8) return null;
        if (id === 'meta') return bytes(file, p, Math.min(n, 4194304)).then(function (m) { return item(m); });
        return top(p + n);
      });
    }
    function item(m) {
      var p = 12, n, id, exif = -1, loc = null;
      if (word(m, 4, 4) !== 'meta') return null;
      while (p + 8 <= m.byteLength) {
        n = m.getUint32(p); id = word(m, p + 4, 4);
        if (n < 8 || p + n > m.byteLength) break;
        if (id === 'iinf') exif = findExif(sub(m, p, n));
        if (id === 'iloc') loc = sub(m, p, n);
        p += n;
      }
      if (exif < 0 || !loc) return null;
      var at = place(loc, exif);
      if (!at || at.n < 12) return null;
      return bytes(file, at.from, Math.min(at.n, 262144)).then(function (v) {
        if (v.byteLength < 12) return null;
        var o = 4 + v.getUint32(0);
        if (word(v, o, 6) === 'Exif\0\0') o += 6;
        return o + 14 < v.byteLength ? tiff(sub(v, o, v.byteLength - o)) : null;
      });
    }
    function findExif(v) {
      var ver = v.getUint8(8), p = 12 + (ver ? 4 : 2), n, iv, id, type;
      while (p + 12 <= v.byteLength) {
        n = v.getUint32(p);
        if (n < 12 || word(v, p + 4, 4) !== 'infe') break;
        iv = v.getUint8(p + 8);
        if (iv >= 2 && p + (iv === 2 ? 20 : 22) <= v.byteLength) {
          id = iv === 2 ? v.getUint16(p + 12) : v.getUint32(p + 12);
          type = word(v, p + 12 + (iv === 2 ? 4 : 6), 4);
          if (type === 'Exif') return id;
        }
        p += n;
      }
      return -1;
    }
    function place(v, want) {
      var ver = v.getUint8(8), a = v.getUint8(12), b = v.getUint8(13), so = a >> 4, sl = a & 15, sb = b >> 4, si = ver ? b & 15 : 0, p = 14, n, i, id, how, base, ext, k, off, len;
      function size(k2) { var r = 0; for (var q = 0; q < k2; q++) r = r * 256 + v.getUint8(p + q); p += k2; return r; }
      if (ver < 2) { n = v.getUint16(p); p += 2; } else { n = v.getUint32(p); p += 4; }
      for (i = 0; i < n && p + 8 <= v.byteLength; i++) {
        if (ver < 2) { id = v.getUint16(p); p += 2; } else { id = v.getUint32(p); p += 4; }
        how = 0;
        if (ver === 1 || ver === 2) { how = v.getUint16(p) & 15; p += 2; }
        p += 2;
        base = size(sb); ext = v.getUint16(p); p += 2;
        for (k = 0; k < ext; k++) {
          size(si); off = size(so); len = size(sl);
          if (id === want && k === 0) return how === 0 ? { from: base + off, n: len } : null;
        }
      }
      return null;
    }
    return top(0);
  }

  function png(file) {
    var guard = 0;
    function step(p) {
      if (++guard > 80) return Promise.resolve(null);
      return bytes(file, p, 8).then(function (v) {
        if (v.byteLength < 8) return null;
        var n = v.getUint32(0), id = word(v, 4, 4);
        if (id === 'eXIf') return bytes(file, p + 8, Math.min(n, 262144)).then(tiff);
        return id === 'IEND' ? null : step(p + 12 + n);
      });
    }
    return step(8);
  }
  function webp(file) {
    var guard = 0;
    function step(p) {
      if (++guard > 80) return Promise.resolve(null);
      return bytes(file, p, 8).then(function (v) {
        if (v.byteLength < 8) return null;
        var n = v.getUint32(4, true);
        if (word(v, 0, 4) === 'EXIF') return bytes(file, p + 8, Math.min(n, 262144)).then(function (x) { return tiff(word(x, 0, 6) === 'Exif\0\0' ? sub(x, 6, x.byteLength - 6) : x); });
        return step(p + 8 + n + (n & 1));
      });
    }
    return step(12);
  }

  function read(file) {
    var kind = '';
    return bytes(file, 0, 32).then(function (v) {
      if (v.byteLength < 12) return null;
      if (v.getUint16(0) === 0xFFD8) { kind = 'jpeg'; return jpeg(file); }
      if (word(v, 4, 4) === 'ftyp') {
        kind = /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(word(v, 8, 4)) ? 'heic' : /^avi/.test(word(v, 8, 4)) ? 'avif' : '';
        return kind ? heic(file) : null;
      }
      if (v.getUint32(0) === 0x89504E47) { kind = 'png'; return png(file); }
      if (word(v, 0, 4) === 'RIFF' && word(v, 8, 4) === 'WEBP') { kind = 'webp'; return webp(file); }
      return null;
    }).catch(function () { return null; }).then(function (r) {
      return { kind: kind, date: r && r.date || null, off: r && r.off || '', pos: r && r.pos || null };
    });
  }

  /* ---------------------------------------------------------------- plus code (Open Location Code): 20 signs, two for each step, "+" after eight */
  var ALPHA = '23456789CFGHJMPQRVWX';
  function plusCode(lat, lng, digits) {
    if (!isFinite(lat) || !isFinite(lng)) return '';
    lat = Math.min(90, Math.max(-90, lat));
    lng = ((lng + 180) % 360 + 360) % 360;
    /* counted in steps of 1/8000 degree, the size of a code with ten signs; the rounding takes away the tiny errors of the sums */
    var a = Math.min(180 * 8000 - 1, Math.floor(Math.round((lat + 90) * 8000 * 1e6) / 1e6));
    var b = Math.floor(Math.round(lng * 8000 * 1e6) / 1e6) % (360 * 8000), s = '', i;
    for (i = 0; i < 5; i++) { s = ALPHA.charAt(a % 20) + ALPHA.charAt(b % 20) + s; a = Math.floor(a / 20); b = Math.floor(b / 20); }
    return s.slice(0, 8) + '+' + (digits === 8 ? '' : s.slice(8));
  }

  /* ---------------------------------------------------------------- latitude and longitude as people type or paste them */
  var N = '([+-]?\\d{1,3}(?:\\.\\d+)?)(?!\\d)\\s*(?:[°º]\\s*(?:(\\d{1,2}(?:\\.\\d+)?)\\s*[\'′’]\\s*(?:(\\d{1,2}(?:\\.\\d+)?)\\s*(?:"|″|”|\'\')\\s*)?)?)?';
  function parseLL(text) {
    var s = String(text || '').replace(/[\u2212\u2013]/g, '-').replace(/[\u200e\u200f\u2066-\u2069]/g, '').replace(/[\u00a0()[\]]/g, ' ').trim(), m, got = [], rest;
    m = /^([+-]?\d{1,3}),(\d+)\s*[;,\s]\s*([+-]?\d{1,3}),(\d+)$/.exec(s);                      /* 48,13743; 11,57549 */
    if (m) s = m[1] + '.' + m[2] + ' ' + m[3] + '.' + m[4];
    rest = s.replace(new RegExp('([NSEW])\\s*' + N + '|' + N + '\\s*([NSEW])?', 'gi'), function () {
      var a = arguments, pre = !!a[1], k = pre ? 2 : 5;
      got.push({ l: (a[1] || a[8] || '').toUpperCase(), d: a[k], m: a[k + 1], s: a[k + 2] });
      return ' ';
    });
    if (got.length !== 2 || /[^\s,;]/.test(rest)) return null;
    var v = got.map(function (g) {
      var n = parseFloat(g.d), minus = /^-/.test(g.d), x = Math.abs(n) + (g.m ? parseFloat(g.m) / 60 : 0) + (g.s ? parseFloat(g.s) / 3600 : 0);
      if ((g.m && parseFloat(g.m) >= 60) || (g.s && parseFloat(g.s) >= 60) || (minus && /[SW]/.test(g.l))) return null;
      return { l: g.l, x: minus || /[SW]/.test(g.l) ? -x : x, dec: g.s ? 5 : g.m ? 4 : Math.min(6, (g.d.split('.')[1] || '').length) };
    });
    if (!v[0] || !v[1]) return null;
    if (/[EW]/.test(v[0].l) || /[NS]/.test(v[1].l)) v.reverse();
    if (/[EW]/.test(v[0].l) || /[NS]/.test(v[1].l)) return null;
    if (Math.abs(v[0].x) > 90 || Math.abs(v[1].x) > 180) return null;
    return { lat: v[0].x, lng: v[1].x, dec: Math.max(v[0].dec, v[1].dec) };
  }

  window.PhotoMeta = { read: read, tiff: tiff, plusCode: plusCode, parseLL: parseLL };
})();
