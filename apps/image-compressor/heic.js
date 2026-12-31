/* Photos of an iPhone (HEIC) for the Image Compressor (no page, no words): window.HEIC. Also used by the page "HEIC to JPG" (tools/build_entries.js).
   A browser that can open HEIC by itself does it (Safari). For the others the converter heic-to is fetched, once, and only after a HEIC photo was chosen. The photo itself never leaves the device.
   The converter must know the photos of iOS 18 and later (libheif 1.18 or newer): heic2any 0.0.4, used here until December 2026, refuses them. Try a new one with node tools/tests/_entries.check.js --part photo. */
(function (root) {
  'use strict';
  var URL_LIB = 'https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/iife/heic-to.js';
  /* Canvas limits: iOS Safari will not draw more than 16.7 million pixels (4096 x 4096); phones have little memory. */
  var IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var COARSE = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  var maxArea = IS_IOS ? 16777216 : COARSE ? 33554432 : 67108864;
  var maxSide = IS_IOS ? 8192 : 16384;

  /* the first bytes of a file -> 'heic', 'avif' or '' */
  function sniff(b) {
    var a = function (o) { var s = ''; for (var i = 0; i < 4; i++) s += String.fromCharCode(b[o + i] || 0); return s; };
    if (a(4) !== 'ftyp') return '';
    var end = Math.min(((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0, 256), brands = [a(8)];
    for (var i = 16; i + 4 <= end; i += 4) brands.push(a(i));
    if (brands.indexOf('avif') >= 0 || brands.indexOf('avis') >= 0) return 'avif';
    return brands.some(function (x) { return /^(heic|heix|hevc|hevx|heim|heis|hevm|hevs|mif1|msf1)$/.test(x); }) ? 'heic' : '';
  }
  function decodeImg(blob) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight;
        if (!w || !h) { URL.revokeObjectURL(url); return rej(new Error('empty')); }
        res({ src: img, w: w, h: h, close: function () { URL.revokeObjectURL(url); img.removeAttribute('src'); } });
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('decode')); };
      img.src = url;
    });
  }
  function ready() { return !!root.HeicTo; }
  /* fetch the converter; a slow line gets one minute */
  function load() {
    if (ready()) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = URL_LIB; s.async = true; s.crossOrigin = 'anonymous';
      var timer = setTimeout(function () { s.remove(); reject(new Error('timeout')); }, 60000);
      s.onload = function () { clearTimeout(timer); ready() ? resolve() : reject(new Error('missing')); };
      s.onerror = function () { clearTimeout(timer); s.remove(); reject(new Error('load')); };
      document.head.appendChild(s);
    });
  }
  /* HEIC -> JPG with the converter (after load) */
  function convert(blob, quality) {
    return root.HeicTo({ blob: blob, type: 'image/jpeg', quality: quality });
  }
  /* any photo -> { blob (JPG), w, h }: the browser itself first, else the converter (wait() is called before it is fetched) */
  function toJpg(file, quality, wait) {
    return decodeImg(file).then(function (d) {
      var k = Math.min(1, Math.sqrt(maxArea / (d.w * d.h)), maxSide / Math.max(d.w, d.h)), c = document.createElement('canvas'), x;
      c.width = Math.max(1, Math.round(d.w * k)); c.height = Math.max(1, Math.round(d.h * k)); x = c.getContext('2d');
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(d.src, 0, 0, c.width, c.height); d.close();
      return new Promise(function (res, rej) { c.toBlob(function (b) { var w = c.width, h = c.height; c.width = c.height = 1; b ? res({ blob: b, w: w, h: h }) : rej(new Error('encode')); }, 'image/jpeg', quality); });
    }, function () {
      return file.slice(0, 256).arrayBuffer().then(function (ab) {
        if (sniff(new Uint8Array(ab)) !== 'heic') throw new Error('open');
        if (!ready() && wait) wait();
        return load();
      }).then(function () { return convert(file, quality); }).then(function (b) { return decodeImg(b).then(function (d) { var r = { blob: b, w: d.w, h: d.h }; d.close(); return r; }); });
    });
  }
  root.HEIC = { maxArea: maxArea, maxSide: maxSide, sniff: sniff, decodeImg: decodeImg, ready: ready, load: load, convert: convert, toJpg: toJpg };
})(typeof window === 'undefined' ? globalThis : window);
