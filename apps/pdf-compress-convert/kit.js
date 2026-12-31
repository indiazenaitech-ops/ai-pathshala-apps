/* PDF Compress & JPG to PDF: opening, drawing and building PDFs, without any page, words or settings: window.PDFKIT. After layout.js.
   Used by the tool (app.js) and by the pages quick/jpg-to-pdf/ and quick/remove-password-from-pdf/ (tools/entries/, shared/entries.js).
   Everything happens in the browser: pdf.js reads and draws, pdf-lib writes, both come from the CDN below on the first use; no file and no password is ever sent anywhere. */
(function (root) {
  'use strict';
  var L2 = root.PDFLAY, PAGE = L2.PAGE, MARGIN = L2.MARGIN, fitBox = L2.fitBox;        /* layout.js */
  var CDN = 'https://cdn.jsdelivr.net/npm/';
  var PDFJS = CDN + 'pdfjs-dist@3.11.174/';
  var LIB = {
    pdfLib: CDN + 'pdf-lib@1.17.1/dist/pdf-lib.min.js',
    pdfjs: PDFJS + 'build/pdf.min.js',
    worker: PDFJS + 'build/pdf.worker.min.js',
    cmaps: PDFJS + 'cmaps/',
    fonts: PDFJS + 'standard_fonts/',
    jszip: CDN + 'jszip@3.10.1/dist/jszip.min.js'
  };
  var MAX_PX = 16777216;            /* biggest canvas iPhones allow (4096 x 4096) */
  var MAX_SIDE = 16384;
  var MAX_IMG_SIDE = 3600;          /* photos are never stored bigger than this (long side, pixels) */
  /* Sharpness in the size search is "A4 dpi": a page bigger than A4 gets the same number of pixels as an A4
     page would. Many phone "image to PDF" apps make 3024 x 4032 pt pages (42 x 56 inches): at a real 40 dpi
     such a page is still 1680 x 2240 px, so a fixed dpi floor could never reach 200 KB. */
  var A4_AREA = 595.28 * 841.89;
  function sizeK(wPt, hPt) { return Math.min(1, Math.sqrt(A4_AREA / Math.max(1, wPt * hPt))); }
  var CANCEL = new Error('cancelled'), PW_CANCEL = new Error('password-cancelled');

  /* ------------------------------------------------------------------ small helpers */
  function makeCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function free(c) { if (c && c.width) { c.width = 0; c.height = 0; } }
  function encode(c, type, q) {
    return new Promise(function (resolve, reject) {
      c.toBlob(function (b) { if (b) resolve(b); else reject(new Error('encode failed')); }, type || 'image/jpeg', q);
    });
  }
  function readBytes(blob) {
    if (blob.arrayBuffer) return blob.arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(new Uint8Array(r.result)); };
      r.onerror = reject;
      r.readAsArrayBuffer(blob);
    });
  }
  function baseName(name) { return String(name || 'document').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 80) || 'document'; }
  function cleanName(s) { return String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); }
  function looksPdf(bytes) {
    var n = Math.min(bytes.length - 4, 1024);
    for (var i = 0; i < n; i++) if (bytes[i] === 0x25 && bytes[i + 1] === 0x50 && bytes[i + 2] === 0x44 && bytes[i + 3] === 0x46) return true;
    return false;
  }
  /* sizes use 1000-based units (1 KB = 1000 bytes, as the size limits of the tool). Always rounded DOWN at the shown
     precision, so a file of 199,950 bytes reads "199.9 KB" (not "200 KB") next to "under 200 KB". */
  function sizeOf(b) {
    if (b < 1000) return { v: b, u: 'B' };
    var kb = Math.floor(b / 100) / 10;
    if (kb < 1000) return { v: kb, u: 'KB' };
    return { v: b < 1e7 ? Math.floor(b / 1e4) / 100 : Math.floor(b / 1e5) / 10, u: 'MB' };
  }

  /* ------------------------------------------------------------------ the PDF libraries (CDN, loaded once) */
  var pdfWorker = null;
  function loadScript(src, name) {
    return new Promise(function (resolve, reject) {
      if (window[name]) return resolve(window[name]);
      var s = document.createElement('script');
      s.src = src; s.async = true; s.crossOrigin = 'anonymous';
      var timer = setTimeout(function () { s.remove(); reject(new Error('timeout')); }, 60000);
      s.onload = function () { clearTimeout(timer); if (window[name]) resolve(window[name]); else reject(new Error('missing ' + name)); };
      s.onerror = function () { clearTimeout(timer); s.remove(); reject(new Error('load failed')); };
      document.head.appendChild(s);
    });
  }
  /* write = only the library that writes PDFs (photos to PDF need no more); a failure has .engine = true, and the next call tries again */
  function load(write) {
    return Promise.all(write ? [loadScript(LIB.pdfLib, 'PDFLib')] : [loadScript(LIB.pdfLib, 'PDFLib'), loadScript(LIB.pdfjs, 'pdfjsLib')]).then(function () {
      /* pdf.js parses PDFs in a Web Worker. A page can't start a worker straight from another origin (the
         CDN), so pdf.js wraps this URL in a same-origin Blob (importScripts) itself; that also works from a
         downloaded ZIP (file://). If workers are blocked it falls back to the main thread. */
      if (!write) window.pdfjsLib.GlobalWorkerOptions.workerSrc = LIB.worker;
    }, function (e) {
      var err = new Error('engine: ' + (e && e.message)); err.engine = true;
      throw err;
    });
  }
  function getWorker() {
    if (!pdfWorker || pdfWorker.destroyed) pdfWorker = new window.pdfjsLib.PDFWorker();
    return pdfWorker;
  }

  /* Opens a PDF with pdf.js -> { pdf, password (the one that opened it), asked }. A locked file calls ask(wrong), which
     promises the password, or null when the person gives up (then the error is PW_CANCEL). The password goes nowhere else. */
  function open(bytes, password, ask) {
    return load().then(function () {
      return new Promise(function (resolve, reject) {
        var lib = window.pdfjsLib, used = password || null, asked = false, over = false;
        var task = lib.getDocument({
          data: bytes.slice(),            /* pdf.js moves the buffer into its worker: give it a copy */
          password: password || undefined, worker: getWorker(),
          isEvalSupported: false,         /* never compile code from a PDF's fonts */
          cMapUrl: LIB.cmaps, cMapPacked: true, standardFontDataUrl: LIB.fonts
        });
        task.onPassword = function (update, reason) {
          asked = true;
          ask(reason === lib.PasswordResponses.INCORRECT_PASSWORD).then(function (pw) {
            if (pw === null) { over = true; task.destroy(); reject(PW_CANCEL); return; }
            used = pw; update(pw);
          });
        };
        task.promise.then(function (pdf) { if (!over) { over = true; resolve({ pdf: pdf, password: used, asked: asked }); } },
          function (e) { if (!over) { over = true; reject(e); } });
      });
    });
  }

  /* Draws one page on a white canvas. opt: { dpi }, { a4dpi } (see sizeK) or { width } (pixels). Capped for
     phones. Returns the real dpi and k (real dpi = A4 dpi x k). */
  async function render(pdf, n, opt) {
    var page = await pdf.getPage(n);
    try {
      var v1 = page.getViewport({ scale: 1 }), k = sizeK(v1.width, v1.height);
      var s = opt.width ? opt.width / v1.width : (opt.a4dpi ? opt.a4dpi * k : opt.dpi) / 72;
      var area = v1.width * v1.height * s * s;
      if (area > MAX_PX) s *= Math.sqrt(MAX_PX / area);
      s = Math.min(s, MAX_SIDE / v1.width, MAX_SIDE / v1.height);
      var vp = page.getViewport({ scale: s });
      var c = makeCanvas(Math.max(1, Math.floor(vp.width)), Math.max(1, Math.floor(vp.height)));
      var ctx = c.getContext('2d', { alpha: false });
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      /* AnnotationMode.ENABLE draws filled form fields and stamps too, so the copy looks like the screen */
      await page.render({ canvasContext: ctx, viewport: vp, annotationMode: window.pdfjsLib.AnnotationMode.ENABLE }).promise;
      return { canvas: c, wPt: v1.width, hPt: v1.height, dpi: s * 72, k: k };
    } finally { page.cleanup(); }
  }

  /* Reads a picked File (or {name, u8}) as a PDF: page count, password, page-1 preview. opener(bytes, name) = how it is opened.
     locked = it asked for a password; encrypted = it is protected in some way (printing or copying may be blocked) */
  async function prepare(src, opener, keepOpen) {
    var bytes = src.u8 instanceof Uint8Array ? src.u8 : await readBytes(src);
    if (!looksPdf(bytes)) { var e = new Error('not a pdf'); e.notPdf = true; throw e; }
    var file = { name: src.name || 'document.pdf', size: bytes.length, bytes: bytes, pages: 0, password: null, locked: false, encrypted: false, thumbUrl: '' };
    var o = await opener(bytes, file.name);
    file.password = o.password; file.locked = o.asked; file.pages = o.pdf.numPages;
    try { var meta = await o.pdf.getMetadata(); file.encrypted = !!(meta && meta.info && meta.info.EncryptFilterName); } catch (x) { }
    try {
      var r = await render(o.pdf, 1, { width: 360 });
      file.thumbUrl = r.canvas.toDataURL('image/jpeg', 0.85);
      free(r.canvas);
    } catch (x) { }
    if (keepOpen) file.pdf = o.pdf; else o.pdf.destroy();
    return file;
  }

  /* ------------------------------------------------------------------ pixels */
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function grayInPlace(c) {
    var ctx = c.getContext('2d'), d = ctx.getImageData(0, 0, c.width, c.height), p = d.data;
    for (var i = 0; i < p.length; i += 4) { var y = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8; p[i] = p[i + 1] = p[i + 2] = y; }
    ctx.putImageData(d, 0, 0);
  }
  /* Paper brightness around every pixel (a phone photo of a page is darker at the edges and in shadows):
     shrink the page to ~48 px, take the brightest nearby value (text is darker than paper), blur it. */
  function paperMap(lum, W, H) {
    var k = 48 / Math.max(W, H), w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k));
    var small = new Float32Array(w * h), cnt = new Float32Array(w * h), x, y, i;
    for (y = 0; y < H; y += 2) {
      var sy = Math.min(h - 1, Math.floor(y * h / H));
      for (x = 0; x < W; x += 2) { i = sy * w + Math.min(w - 1, Math.floor(x * w / W)); small[i] += lum[y * W + x]; cnt[i]++; }
    }
    for (i = 0; i < small.length; i++) small[i] = cnt[i] ? small[i] / cnt[i] : 255;
    function pass(src, op) {
      var out = new Float32Array(w * h);
      for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
        var m = op === 'max' ? 0 : 0, n = 0;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
          var X = xx + dx, Y = yy + dy;
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          var v = src[Y * w + X];
          if (op === 'max') { if (v > m) m = v; } else { m += v; n++; }
        }
        out[yy * w + xx] = op === 'max' ? m : m / n;
      }
      return out;
    }
    var bg = pass(pass(small, 'max'), 'avg');
    return { w: w, h: h, v: bg };
  }
  function sampleMap(map, x, y, W, H) {
    var fx = (x + 0.5) * map.w / W - 0.5, fy = (y + 0.5) * map.h / H - 0.5;
    var x0 = Math.max(0, Math.min(map.w - 1, Math.floor(fx))), y0 = Math.max(0, Math.min(map.h - 1, Math.floor(fy)));
    var x1 = Math.min(map.w - 1, x0 + 1), y1 = Math.min(map.h - 1, y0 + 1);
    var ax = clamp(fx - x0, 0, 1), ay = clamp(fy - y0, 0, 1), v = map.v, w = map.w;
    return (v[y0 * w + x0] * (1 - ax) + v[y0 * w + x1] * ax) * (1 - ay) + (v[y1 * w + x0] * (1 - ax) + v[y1 * w + x1] * ax) * ay;
  }
  /* look: original | gray | scan (white paper, crisp colour) | bw (black text on white) */
  function applyLook(c, look) {
    if (!look || look === 'original' || !c.width) return;
    var W = c.width, H = c.height, ctx = c.getContext('2d'), d = ctx.getImageData(0, 0, W, H), p = d.data, n = W * H, i, x, y;
    if (look === 'gray') {
      for (i = 0; i < p.length; i += 4) { var g = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8; p[i] = p[i + 1] = p[i + 2] = g; }
      ctx.putImageData(d, 0, 0);
      return;
    }
    var lum = new Float32Array(n);
    for (i = 0; i < n; i++) lum[i] = p[i * 4] * 0.299 + p[i * 4 + 1] * 0.587 + p[i * 4 + 2] * 0.114;
    var map = paperMap(lum, W, H);
    var gain = new Float32Array(n);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) gain[y * W + x] = 255 / Math.max(48, sampleMap(map, x, y, W, H));
    if (look === 'scan') {
      /* divide by the paper brightness, then stretch: shadows go, paper turns white, ink gets darker */
      var LUT = new Uint8ClampedArray(512);
      for (i = 0; i < 512; i++) { var v = Math.min(1, i / 255); v = (v - 0.12) / (0.92 - 0.12); v = v < 0 ? 0 : v > 1 ? 1 : v; LUT[i] = Math.round(255 * Math.pow(v, 1.25)); }
      for (i = 0; i < n; i++) {
        var k = gain[i], j = i * 4;
        p[j] = LUT[Math.min(511, p[j] * k | 0)]; p[j + 1] = LUT[Math.min(511, p[j + 1] * k | 0)]; p[j + 2] = LUT[Math.min(511, p[j + 2] * k | 0)];
      }
    } else {
      /* black & white: even out the light, then Otsu's threshold on the result */
      var hist = new Float64Array(256), norm = new Uint8ClampedArray(n);
      for (i = 0; i < n; i++) { norm[i] = Math.min(255, lum[i] * gain[i]); hist[norm[i]]++; }
      var sum = 0; for (i = 0; i < 256; i++) sum += i * hist[i];
      var sumB = 0, wB = 0, best = 0, th = 180;
      for (i = 0; i < 256; i++) {
        wB += hist[i]; if (!wB) continue;
        var wF = n - wB; if (!wF) break;
        sumB += i * hist[i];
        var mB = sumB / wB, mF = (sum - sumB) / wF, between = wB * wF * (mB - mF) * (mB - mF);
        if (between > best) { best = between; th = i; }
      }
      th = clamp(th, 120, 215);
      for (i = 0; i < n; i++) { var o = norm[i] < th ? 0 : 255, q4 = i * 4; p[q4] = p[q4 + 1] = p[q4 + 2] = o; }
    }
    ctx.putImageData(d, 0, 0);
  }

  /* ------------------------------------------------------------------ building a PDF */
  function stamp(doc) {
    try { doc.setProducer('AI Pathshala PDF tools (apnipathshala.ai)'); doc.setCreator('AI Pathshala PDF tools'); } catch (e) { }
  }

  /* A copy in which every page is a picture (a file that opened with its password then opens without one). step(k, all): called before each
     page and once before saving; an error thrown there stops the work. d is in A4 dpi (see sizeK). Reports the sharpness really used: dUsed (highest A4 dpi, for the next try),
     dA4 (lowest A4 dpi, for the low-sharpness warning) and dReal (lowest real dpi, shown to the user). */
  async function raster(pdf, d, q, gray, step) {
    var doc = await window.PDFLib.PDFDocument.create(), N = pdf.numPages, first = null, dUsed = 0, dA4 = Infinity, dReal = Infinity;
    for (var n = 1; n <= N; n++) {
      step(n - 1, N);
      var r = await render(pdf, n, { a4dpi: d });
      dUsed = Math.max(dUsed, r.dpi / r.k); dA4 = Math.min(dA4, r.dpi / r.k); dReal = Math.min(dReal, r.dpi);
      if (gray) grayInPlace(r.canvas);
      var blob = await encode(r.canvas, 'image/jpeg', q);
      free(r.canvas);
      if (n === 1) first = blob;
      var img = await doc.embedJpg(await readBytes(blob));
      doc.addPage([r.wPt, r.hPt]).drawImage(img, { x: 0, y: 0, width: r.wPt, height: r.hPt });
    }
    step(N, N);
    stamp(doc);
    var bytes = await doc.save({ useObjectStreams: true });
    return { bytes: bytes, first: first, pages: N, d: d, q: q, dUsed: dUsed, dA4: dA4, dReal: dReal };
  }

  /* ------------------------------------------------------------------ photos -> PDF */
  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        if (!img.naturalWidth || !img.naturalHeight) { URL.revokeObjectURL(url); reject(new Error('empty image')); return; }
        resolve({ img: img, url: url, w: img.naturalWidth, h: img.naturalHeight });
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
      img.src = url;   /* browsers apply the photo's EXIF rotation here */
    });
  }
  function effDims(item) { return item.rot % 180 ? { w: item.h, h: item.w } : { w: item.w, h: item.h }; }

  /* a chosen photo: its size, and a small picture of it (long side at most "side" pixels); rot = turned by 0, 90, 180 or 270 degrees */
  async function photo(file, side) {
    var L = await loadImage(file);
    var k = Math.min(1, side / Math.max(L.w, L.h));
    var th = makeCanvas(Math.max(1, Math.round(L.w * k)), Math.max(1, Math.round(L.h * k)));
    var ctx = th.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, th.width, th.height);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(L.img, 0, 0, th.width, th.height);
    URL.revokeObjectURL(L.url);
    return { file: file, w: L.w, h: L.h, rot: 0, thumb: th };
  }
  /* the small picture as it stands on the page: turned, and with the chosen look */
  function view(item, look) {
    var th = item.thumb, swap = item.rot % 180 !== 0;
    var v = makeCanvas(swap ? th.height : th.width, swap ? th.width : th.height), ctx = v.getContext('2d');
    ctx.translate(v.width / 2, v.height / 2);
    ctx.rotate(item.rot * Math.PI / 180);
    ctx.drawImage(th, -th.width / 2, -th.height / 2);
    applyLook(v, look);
    return v;
  }
  /* full-size picture for the PDF: rotated, never bigger than maxSide (or the photo itself), with the look */
  async function picture(item, maxSide, look) {
    var L = await loadImage(item.file);
    try {
      var w = L.w, h = L.h;
      var f = Math.min(1, maxSide / Math.max(w, h), Math.sqrt(MAX_PX / (w * h)));
      var sw = Math.max(1, Math.round(w * f)), sh = Math.max(1, Math.round(h * f));
      var swap = item.rot % 180 !== 0;
      var c = makeCanvas(swap ? sh : sw, swap ? sw : sh), ctx = c.getContext('2d', { alpha: false });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate(item.rot * Math.PI / 180);
      ctx.drawImage(L.img, -sw / 2, -sh / 2, sw, sh);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      applyLook(c, look);
      return c;
    } finally { URL.revokeObjectURL(L.url); }
  }

  /* Page layout in PDF points (y measured from the top). Every slot keeps the photo's shape.
     o: { size: 'a4', 'letter' or 'fit' (as large as the photo), orient: 'auto', 'portrait' or 'landscape', margin: 'none', 'small' or 'large', per: photos on a page, 1 or 2, card: two photos in the real size of a card } */
  function pages(items, o) {
    var out = [], m = MARGIN[o.margin], size = o.size;
    if (o.per === 2) {
      if (size === 'fit') size = 'a4';
      for (var i = 0; i < items.length; i += 2) {
        var pair = items.slice(i, i + 2);
        var build = function (land) {
          var p = L2.two(pair.map(effDims), PAGE[size], m, o.card, land);
          p.slots.forEach(function (s, j) { s.item = pair[j]; });
          return p;
        };
        var page, prev = out[out.length - 1];
        if (o.orient === 'portrait') page = build(false);
        else if (o.orient === 'landscape') page = build(true);
        else if (pair.length === 1 && prev) page = build(prev.w > prev.h);   /* a lone last photo keeps the pages alike */
        else {
          var a = build(false), b = build(true);
          var area = function (p) { return p.slots.reduce(function (s, x) { return s + x.w * x.h; }, 0); };
          page = area(b) > area(a) * 1.05 ? b : a;
        }
        out.push(page);
      }
      return out;
    }
    items.forEach(function (it) {
      var d = effDims(it), pw, ph;
      if (size === 'fit') {
        /* page has the photo's shape; its long side matches A4's long side (prints nicely) */
        var k = (PAGE.a4[1] - 2 * m) / Math.max(d.w, d.h);
        var iw = d.w * k, ih = d.h * k;
        out.push({ w: iw + 2 * m, h: ih + 2 * m, slots: [{ x: m, y: m, w: iw, h: ih, item: it }] });
        return;
      }
      var base = PAGE[size], land = o.orient === 'landscape' || (o.orient === 'auto' && d.w > d.h);
      pw = land ? base[1] : base[0]; ph = land ? base[0] : base[1];
      var s = fitBox(d, { x: m, y: m, w: pw - 2 * m, h: ph - 2 * m }, false);
      s.item = it;
      out.push({ w: pw, h: ph, slots: [s] });
    });
    return out;
  }

  async function jpeg(item, side, look, q) {
    var c = await picture(item, side, look), blob = await encode(c, 'image/jpeg', q), w = c.width, h = c.height;
    free(c);
    return { bytes: await readBytes(blob), w: w, h: h };
  }
  /* The PDF of these pages: every photo as a JPEG of quality q, as sharp as d dots per inch allow. step: as in raster().
     shot(item, side, look, q) = another way to the same JPEG { bytes, w, h }, for somebody who keeps the pictures of the last time */
  async function images(pages, d, q, look, step, shot) {
    var doc = await window.PDFLib.PDFDocument.create(), total = 0, k = 0, dUsed = 0;
    pages.forEach(function (p) { total += p.slots.length; });
    for (var i = 0; i < pages.length; i++) {
      var p = pages[i], pg = doc.addPage([p.w, p.h]);
      for (var j = 0; j < p.slots.length; j++) {
        var sl = p.slots[j];
        step(k, total);
        var c = await (shot || jpeg)(sl.item, Math.min(MAX_IMG_SIDE, Math.max(sl.w, sl.h) * d / 72), look, q);
        dUsed = Math.max(dUsed, Math.max(c.w, c.h) / Math.max(sl.w, sl.h) * 72);   /* small photos are never enlarged */
        var img = await doc.embedJpg(c.bytes);
        pg.drawImage(img, { x: sl.x, y: p.h - sl.y - sl.h, width: sl.w, height: sl.h });
        k++;
      }
    }
    step(total, total);
    stamp(doc);
    return { bytes: await doc.save({ useObjectStreams: true }), pages: pages.length, d: d, q: q, dUsed: dUsed };
  }

  root.PDFKIT = { LIB: LIB, MAX_IMG_SIDE: MAX_IMG_SIDE, CANCEL: CANCEL, PW_CANCEL: PW_CANCEL, canvas: makeCanvas, free: free, encode: encode, readBytes: readBytes, baseName: baseName, cleanName: cleanName, looksPdf: looksPdf, sizeOf: sizeOf,
    loadScript: loadScript, load: load, open: open, render: render, prepare: prepare, gray: grayInPlace, raster: raster, photo: photo, view: view, dims: effDims, picture: picture, jpeg: jpeg, pages: pages, images: images };
})(typeof window === 'undefined' ? globalThis : window);
