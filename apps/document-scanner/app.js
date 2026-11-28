/* Document Scanner: phone photos of paper -> a clean, flat, scanned PDF or JPG.
   Everything runs in this browser tab: edge finding, perspective correction (a homography),
   shadow removal, adaptive threshold, and a tiny PDF writer that embeds the JPEG pages as they are
   (DCTDecode). Pages live in memory only; only the settings go to EDU.store. Nothing is uploaded. */
(function () {
  'use strict';
  var $ = EDU.$, t = EDU.t;
  var SLUG = 'document-scanner';
  var store = EDU.store(SLUG);
  var SRC_MAX = 2400;        // working copy of each photo (long side, px)
  var OUT_MAX = 2000;        // flattened page (long side, px)
  var MAX_PAGES = 40, THUMB = 240, MIN_SIDE = 32;
  var LOOKS = ['original', 'color', 'gray', 'bw'];
  var INSET = [[0.05, 0.05], [0.95, 0.05], [0.95, 0.95], [0.05, 0.95]];
  var FULL = [[0, 0], [1, 0], [1, 1], [0, 1]];
  var A4 = [595.28, 841.89];  // PDF points

  function num(v, lo, hi, d) { v = Number(v); return isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d; }
  var cfg = {
    look: store.get('look', 'color'),
    bw: num(store.get('bw', 50), 0, 100, 50),
    quality: num(store.get('quality', 82), 30, 95, 82),
    maxSide: num(store.get('maxSide', 2000), 600, 2000, 2000),
    format: store.get('format', 'pdf'),
    pageSize: store.get('pageSize', 'a4'),
    name: store.get('name', '')
  };
  if (LOOKS.indexOf(cfg.look) < 0) cfg.look = 'color';
  if (cfg.format !== 'jpg') cfg.format = 'pdf';
  if (cfg.pageSize !== 'image') cfg.pageSize = 'a4';
  if (typeof cfg.name !== 'string') cfg.name = '';
  function saveCfg() { Object.keys(cfg).forEach(function (k) { store.set(k, cfg[k]); }); }

  EDU.init({ slug: SLUG, title: 'app_title', waKey: 'shell_wa_tool' });

  var pages = [], seq = 0, active = null, dirty = false;
  var lastDeleted = null, undoTimer = 0;
  var importChain = Promise.resolve(), importing = 0;
  var sampleCanvas = null, samplePromise = null;
  var encCache = {};   // page id -> { key, bytes, w, h }
  var lastEst = null;  // { kind: 'pdf'|'jpg', bytes } for re-rendering on language change
  var fitting = false;

  /* ================================================================ small helpers */
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function ctx2d(c) { return c.getContext('2d', { willReadFrequently: true }) || c.getContext('2d'); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function Aborted() { }
  var lastYield = 0;
  /* Let the page breathe: long loops call this every few rows so the UI never freezes. */
  function tick(job) {
    var now = performance.now();
    if (now - lastYield > 24) {
      return new Promise(function (r) { setTimeout(r, 0); }).then(function () {
        lastYield = performance.now();
        if (job && job.dead) throw new Aborted();
      });
    }
    if (job && job.dead) return Promise.reject(new Aborted());
    return null;
  }
  function toBlobP(cv, type, q) {
    return new Promise(function (res, rej) {
      try { cv.toBlob(function (b) { if (b) res(b); else rej(new Error('toBlob')); }, type, q); } catch (e) { rej(e); }
    });
  }
  function blobBytes(b) {
    if (b.arrayBuffer) return b.arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
    return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(new Uint8Array(r.result)); }; r.onerror = rej; r.readAsArrayBuffer(b); });
  }
  /* Decode an image Blob/File -> {img, w, h, done()} using <img> (respects EXIF rotation, works everywhere). */
  function decode(blob) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () { res({ img: img, w: img.naturalWidth, h: img.naturalHeight, done: function () { URL.revokeObjectURL(url); } }); };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('decode')); };
      img.src = url;
    });
  }
  async function blobToCanvas(blob, maxSide) {
    var d = await decode(blob);
    try {
      var s = maxSide ? Math.min(1, maxSide / Math.max(d.w, d.h)) : 1;
      var c = mk(Math.max(1, Math.round(d.w * s)), Math.max(1, Math.round(d.h * s)));
      var g = ctx2d(c); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(d.img, 0, 0, c.width, c.height);
      return c;
    } finally { d.done(); }
  }
  function fmtSize(bytes) {
    if (bytes < 1024 * 1024) return t('kb', { n: EDU.fmt(Math.max(1, Math.round(bytes / 1024))) });
    return t('mb', { n: EDU.fmt(bytes / 1048576, { maximumFractionDigits: 1 }) });
  }
  function reduced() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function setMsg(el, text, state) { el.textContent = text || ''; el.setAttribute('data-state', state || 'none'); }

  /* ================================================================ maths: homography */
  /* Solve for the 8 numbers h that map from[i] -> to[i] (4 point pairs):
     X = (h0 x + h1 y + h2) / (h6 x + h7 y + 1),  Y = (h3 x + h4 y + h5) / (h6 x + h7 y + 1) */
  function solveH(from, to) {
    var A = [], i, r, c, k;
    for (i = 0; i < 4; i++) {
      var x = from[i][0], y = from[i][1], X = to[i][0], Y = to[i][1];
      A.push([x, y, 1, 0, 0, 0, -x * X, -y * X, X]);
      A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y, Y]);
    }
    for (c = 0; c < 8; c++) {
      var p = c;
      for (r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      if (Math.abs(A[p][c]) < 1e-10) return null;
      var tmp = A[c]; A[c] = A[p]; A[p] = tmp;
      for (r = 0; r < 8; r++) {
        if (r === c) continue;
        var f = A[r][c] / A[c][c];
        if (f) for (k = c; k < 9; k++) A[r][k] -= f * A[c][k];
      }
    }
    var h = [];
    for (i = 0; i < 8; i++) h.push(A[i][8] / A[i][i]);
    return h;
  }

  /* For every pixel of the output rectangle [x0,x1)×[y0,y1) find where it comes from in src (via h)
     and blend the 4 nearest source pixels (bilinear). Outside the source: white, or untouched if keep. */
  async function mapPixels(src, sw, sh, h, out, ow, x0, y0, x1, y1, job, keep) {
    var o = out, h0 = h[0], h1 = h[1], h2 = h[2], h3 = h[3], h4 = h[4], h5 = h[5], h6 = h[6], h7 = h[7];
    for (var v = y0; v < y1; v++) {
      if ((v & 7) === 0) { var p = tick(job); if (p) await p; }
      var vv = v + 0.5, uu = x0 + 0.5;
      var nx = h0 * uu + h1 * vv + h2, ny = h3 * uu + h4 * vv + h5, dz = h6 * uu + h7 * vv + 1;
      var i = (v * ow + x0) * 4;
      for (var u = x0; u < x1; u++, i += 4, nx += h0, ny += h3, dz += h6) {
        var x = nx / dz - 0.5, y = ny / dz - 0.5;
        if (!(x > -1 && y > -1 && x < sw && y < sh)) {
          if (!keep) { o[i] = o[i + 1] = o[i + 2] = 255; o[i + 3] = 255; }
          continue;
        }
        if (x < 0) x = 0; if (y < 0) y = 0;
        if (x > sw - 1) x = sw - 1; if (y > sh - 1) y = sh - 1;
        var xa = x | 0, ya = y | 0, fx = x - xa, fy = y - ya;
        var xb = xa + 1 < sw ? xa + 1 : xa, yb = ya + 1 < sh ? ya + 1 : ya;
        var a = (ya * sw + xa) * 4, b = (ya * sw + xb) * 4, c = (yb * sw + xa) * 4, d = (yb * sw + xb) * 4;
        var w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
        o[i] = src[a] * w00 + src[b] * w10 + src[c] * w01 + src[d] * w11;
        o[i + 1] = src[a + 1] * w00 + src[b + 1] * w10 + src[c + 1] * w01 + src[d + 1] * w11;
        o[i + 2] = src[a + 2] * w00 + src[b + 2] * w10 + src[c + 2] * w01 + src[d + 2] * w11;
        o[i + 3] = 255;
      }
    }
  }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  /* Output size from the marked corners (fractions) on a sw × sh photo; never upscales, caps at OUT_MAX. */
  function outSize(q, sw, sh) {
    var P = q.map(function (c) { return [c[0] * sw, c[1] * sh]; });
    var W = Math.max(dist(P[0], P[1]), dist(P[3], P[2])), H = Math.max(dist(P[0], P[3]), dist(P[1], P[2]));
    var s = Math.min(1, OUT_MAX / Math.max(W, H, 1));
    return { w: Math.max(16, Math.round(W * s)), h: Math.max(16, Math.round(H * s)), P: P };
  }
  async function warpPage(srcData, corners, job) {
    var sw = srcData.width, sh = srcData.height, sz = outSize(corners, sw, sh);
    var out = new ImageData(sz.w, sz.h);
    var h = solveH([[0, 0], [sz.w, 0], [sz.w, sz.h], [0, sz.h]], sz.P);
    if (!h) { out.data.fill(255); return out; }
    await mapPixels(srcData.data, sw, sh, h, out.data, sz.w, 0, 0, sz.w, sz.h, job, false);
    return out;
  }

  /* ================================================================ looks (clean-up filters) */
  function grayPlane(d, n) {
    var g = new Uint8ClampedArray(n);
    for (var i = 0, j = 0; i < n; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
    return g;
  }
  /* The "paper brightness" map: the image is cut into blocks of about 1/48 of its long side; the brightest value
     in each block is how bright the paper is there (dark ink never fills a whole block). Blocks far darker than
     the page (photos, logos, deep black areas) are filled in from their neighbours, then the map is smoothed. */
  function gridInfo(w, h) {
    var B = Math.max(8, Math.round(Math.max(w, h) / 48)), gw = Math.ceil(w / B), gh = Math.ceil(h / B);
    var bx = new Int32Array(w), xl = new Int32Array(w), xh = new Int32Array(w), xf = new Float32Array(w);
    for (var x = 0; x < w; x++) {
      bx[x] = (x / B) | 0;
      var gx = (x + 0.5) / B - 0.5; if (gx < 0) gx = 0; if (gx > gw - 1) gx = gw - 1;
      var l = Math.floor(gx); xl[x] = l; xh[x] = Math.min(gw - 1, l + 1); xf[x] = gx - l;
    }
    return { B: B, gw: gw, gh: gh, bx: bx, xl: xl, xh: xh, xf: xf };
  }
  async function blockMax(arr, w, h, off, stride, G, job) {
    var g = new Float32Array(G.gw * G.gh), bx = G.bx, B = G.B;
    for (var y = 0; y < h; y++) {
      if ((y & 31) === 0) { var p = tick(job); if (p) await p; }
      var row = ((y / B) | 0) * G.gw, i = y * w * stride + off;
      for (var x = 0; x < w; x++, i += stride) { var v = arr[i], k = row + bx[x]; if (v > g[k]) g[k] = v; }
    }
    return g;
  }
  function invalidBlocks(g) {
    var s = Array.prototype.slice.call(g).sort(function (a, b) { return a - b; });
    var p90 = s[Math.min(s.length - 1, Math.floor(s.length * 0.9))] || 255, lim = p90 * 0.4, m = new Uint8Array(g.length);
    for (var i = 0; i < g.length; i++) m[i] = g[i] < lim ? 1 : 0;
    return { m: m, p90: p90 };
  }
  function smoothGrid(g, G, inv) {
    var gw = G.gw, gh = G.gh, n = g.length, a = Float32Array.from(g), bad = Uint8Array.from(inv.m), left = 0, i, x, y, dx, dy;
    for (i = 0; i < n; i++) left += bad[i];
    if (left === n) a.fill(inv.p90);
    while (left > 0) {   /* fill dark blocks from their good neighbours, ring by ring */
      var upd = [];
      for (i = 0; i < n; i++) {
        if (!bad[i]) continue;
        x = i % gw; y = (i / gw) | 0;
        var s = 0, c = 0;
        for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) {
          var xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= gw || yy >= gh) continue;
          var k = yy * gw + xx; if (!bad[k]) { s += a[k]; c++; }
        }
        if (c) upd.push(i, s / c);
      }
      if (!upd.length) break;
      for (i = 0; i < upd.length; i += 2) { a[upd[i]] = upd[i + 1]; bad[upd[i]] = 0; left--; }
    }
    for (var pass = 0; pass < 2; pass++) {   /* 3 × 3 box blur, twice */
      var b = new Float32Array(n);
      for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) {
        var sum = 0, cnt = 0;
        for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) {
          var x2 = x + dx, y2 = y + dy;
          if (x2 < 0 || y2 < 0 || x2 >= gw || y2 >= gh) continue;
          sum += a[y2 * gw + x2]; cnt++;
        }
        b[y * gw + x] = sum / cnt;
      }
      a = b;
    }
    return a;
  }
  function bgRow(a, G, y, out) {
    var gy = (y + 0.5) / G.B - 0.5; if (gy < 0) gy = 0; if (gy > G.gh - 1) gy = G.gh - 1;
    var yl = Math.floor(gy), yh = Math.min(G.gh - 1, yl + 1), fy = gy - yl, r0 = yl * G.gw, r1 = yh * G.gw;
    for (var x = 0, w = out.length; x < w; x++) {
      var l = G.xl[x], hh = G.xh[x], fx = G.xf[x];
      var top = a[r0 + l] + (a[r0 + hh] - a[r0 + l]) * fx, bot = a[r1 + l] + (a[r1 + hh] - a[r1 + l]) * fx;
      out[x] = top + (bot - top) * fy;
    }
  }
  /* black point = darkest 1.5 %, white point = 60th percentile (the paper); never stretch too hard */
  function stretchFrom(hist, n) {
    var lo = n * 0.015, hi = n * 0.6, c = 0, bp = -1, wp = -1;
    for (var v = 0; v < 256; v++) { c += hist[v]; if (bp < 0 && c >= lo) bp = v; if (wp < 0 && c >= hi) { wp = v; break; } }
    if (bp < 0) bp = 0; if (wp < 0) wp = 255;
    bp = Math.min(bp, 150); wp = Math.max(wp, 200);
    if (wp - bp < 60) bp = wp - 60;
    return { bp: bp, k: 255 / (wp - bp) };
  }
  async function applyLook(img, look, strength, job) {
    if (look === 'original') return img;
    var w = img.width, h = img.height, n = w * h, d = img.data;
    var out = new ImageData(w, h), o = out.data, G = gridInfo(w, h), gray = grayPlane(d, n);
    var gg = await blockMax(gray, w, h, 0, 1, G, job), inv = invalidBlocks(gg);
    var row = new Float32Array(w), hist = new Uint32Array(256), x, y, i, j, p, st;
    if (look === 'color') {
      /* each colour channel gets its own paper map: this fixes yellow bulbs (white balance) and shadows together */
      var bg = [], rows = [new Float32Array(w), new Float32Array(w), new Float32Array(w)];
      for (var c = 0; c < 3; c++) bg.push(smoothGrid(await blockMax(d, w, h, c, 4, G, job), G, inv));
      for (y = 0; y < h; y++) {
        if ((y & 15) === 0) { p = tick(job); if (p) await p; }
        bgRow(bg[0], G, y, rows[0]); bgRow(bg[1], G, y, rows[1]); bgRow(bg[2], G, y, rows[2]);
        for (x = 0, i = y * w * 4; x < w; x++, i += 4) {
          o[i] = d[i] * 255 / Math.max(rows[0][x], 85);
          o[i + 1] = d[i + 1] * 255 / Math.max(rows[1][x], 85);
          o[i + 2] = d[i + 2] * 255 / Math.max(rows[2][x], 85);
          o[i + 3] = 255;
          hist[(o[i] * 77 + o[i + 1] * 150 + o[i + 2] * 29) >> 8]++;
        }
      }
      st = stretchFrom(hist, n);
      var bp = st.bp, k = st.k;
      for (i = 0; i < n * 4; i += 4) {
        if ((i & 0x3ffff) === 0) { p = tick(job); if (p) await p; }
        var r = (o[i] - bp) * k, gr = (o[i + 1] - bp) * k, b = (o[i + 2] - bp) * k;
        var l = 0.299 * r + 0.587 * gr + 0.114 * b;
        o[i] = l + (r - l) * 1.2; o[i + 1] = l + (gr - l) * 1.2; o[i + 2] = l + (b - l) * 1.2;
      }
      return out;
    }
    var bgg = smoothGrid(gg, G, inv), pl = new Uint8ClampedArray(n);
    for (y = 0; y < h; y++) {
      if ((y & 15) === 0) { p = tick(job); if (p) await p; }
      bgRow(bgg, G, y, row);
      for (x = 0, i = y * w; x < w; x++, i++) { pl[i] = gray[i] * 255 / Math.max(row[x], 85); hist[pl[i]]++; }
    }
    st = stretchFrom(hist, n);
    for (i = 0; i < n; i++) pl[i] = (pl[i] - st.bp) * st.k;
    if (look === 'gray') {
      for (i = 0, j = 0; i < n; i++, j += 4) { o[j] = o[j + 1] = o[j + 2] = pl[i]; o[j + 3] = 255; }
      return out;
    }
    /* Black & white: a dot is ink if it is clearly darker than the average of its neighbourhood
       (Bradley's adaptive threshold, with an integral image so every window costs 4 look-ups),
       or if it is simply very dark. Big windows keep thick headings solid. */
    var W1 = w + 1, I = new Uint32Array(W1 * (h + 1));
    for (y = 0; y < h; y++) {
      if ((y & 31) === 0) { p = tick(job); if (p) await p; }
      var rs = 0, base = (y + 1) * W1, prev = y * W1;
      for (x = 0; x < w; x++) { rs += pl[y * w + x]; I[base + x + 1] = I[prev + x + 1] + rs; }
    }
    var win = Math.max(15, Math.round(Math.max(w, h) / 28)), rad = win >> 1;
    var T = 0.30 - strength * 0.0025, Gd = 60 + strength * 0.9;
    for (y = 0; y < h; y++) {
      if ((y & 15) === 0) { p = tick(job); if (p) await p; }
      var ya = Math.max(0, y - rad), yb = Math.min(h - 1, y + rad), ra = ya * W1, rb = (yb + 1) * W1;
      for (x = 0, i = y * w, j = i * 4; x < w; x++, i++, j += 4) {
        var xa = Math.max(0, x - rad), xb = Math.min(w - 1, x + rad);
        var cnt = (xb - xa + 1) * (yb - ya + 1), sum = I[rb + xb + 1] - I[ra + xb + 1] - I[rb + xa] + I[ra + xa];
        var v = pl[i], ink = v < Gd || v * cnt < sum * (1 - T);
        o[j] = o[j + 1] = o[j + 2] = ink ? 0 : 255; o[j + 3] = 255;
      }
    }
    return out;
  }
  /* put an ImageData on a canvas, turned by rot degrees (0/90/180/270) */
  function drawOut(img, rot, cv) {
    var w = img.width, h = img.height;
    if (!rot) { cv.width = w; cv.height = h; ctx2d(cv).putImageData(img, 0, 0); return cv; }
    var tmp = mk(w, h); ctx2d(tmp).putImageData(img, 0, 0);
    var side = rot % 180 !== 0;
    cv.width = side ? h : w; cv.height = side ? w : h;
    var g = ctx2d(cv);
    g.save(); g.translate(cv.width / 2, cv.height / 2); g.rotate(rot * Math.PI / 180); g.drawImage(tmp, -w / 2, -h / 2); g.restore();
    return cv;
  }

  /* ================================================================ edge finding (best effort, honest) */
  function orderQuad(pts) {
    var cx = 0, cy = 0;
    pts.forEach(function (p) { cx += p[0] / 4; cy += p[1] / 4; });
    var s = pts.slice().sort(function (a, b) { return Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx); });
    var k = 0;
    for (var i = 1; i < 4; i++) if (s[i][0] + s[i][1] < s[k][0] + s[k][1]) k = i;
    return s.slice(k).concat(s.slice(0, k));
  }
  function quadArea(q) {
    var a = 0;
    for (var i = 0; i < 4; i++) { var p = q[i], r = q[(i + 1) % 4]; a += p[0] * r[1] - r[0] * p[1]; }
    return Math.abs(a) / 2;
  }
  function quadOk(q, w, h) {
    var sign = 0, minSide = 0.2 * Math.min(w, h);
    for (var i = 0; i < 4; i++) {
      var a = q[(i + 3) % 4], b = q[i], c = q[(i + 1) % 4];
      var v1x = a[0] - b[0], v1y = a[1] - b[1], v2x = c[0] - b[0], v2y = c[1] - b[1];
      var cr = v1x * v2y - v1y * v2x, l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
      if (l2 < minSide) return false;
      var s = cr > 0 ? 1 : -1; if (sign && s !== sign) return false; sign = s;
      var ang = Math.acos(Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)))) * 180 / Math.PI;
      if (ang < 40 || ang > 140) return false;
    }
    return true;
  }
  /* Shrink the photo, split bright paper from the darker background (Otsu on log brightness, so soft shadows
     matter less), keep the biggest bright patch, fill its holes (text) and take its 4 outermost corners.
     Returns { quad: [[fx,fy]×4], sure }. When unsure the corners start slightly inside the photo. */
  function detectEdges(src) {
    try {
      var sw = src.width, sh = src.height, s = Math.min(1, 320 / Math.max(sw, sh));
      var w = Math.max(8, Math.round(sw * s)), h = Math.max(8, Math.round(sh * s)), n = w * h;
      var c = mk(w, h), g = ctx2d(c); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, w, h);
      var d = g.getImageData(0, 0, w, h).data, L = new Float32Array(n), T2 = new Float32Array(n), i, x, y;
      for (i = 0; i < n; i++) L[i] = Math.log(1 + ((d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8));
      for (var pass = 0; pass < 2; pass++) {   /* 3 × 3 blur, twice: text dissolves, edges stay */
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
          var sum = 0, cnt = 0;
          for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
            var xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            sum += L[yy * w + xx]; cnt++;
          }
          T2[y * w + x] = sum / cnt;
        }
        var sw2 = L; L = T2; T2 = sw2;
      }
      var lo = Infinity, hi = -Infinity;
      for (i = 0; i < n; i++) { if (L[i] < lo) lo = L[i]; if (L[i] > hi) hi = L[i]; }
      if (hi - lo < 0.3) return { quad: INSET, sure: false };
      var hist = new Float64Array(256);
      for (i = 0; i < n; i++) hist[Math.min(255, ((L[i] - lo) / (hi - lo) * 255) | 0)]++;
      var tot = 0, sumB = 0, wB = 0, best = -1, th = 128;
      for (i = 0; i < 256; i++) tot += i * hist[i];
      for (i = 0; i < 256; i++) {
        wB += hist[i]; if (!wB) continue; var wF = n - wB; if (!wF) break;
        sumB += i * hist[i];
        var mB = sumB / wB, mF = (tot - sumB) / wF, between = wB * wF * (mB - mF) * (mB - mF);
        if (between > best) { best = between; th = i; }
      }
      var cut = lo + (th + 0.5) / 255 * (hi - lo), mask = new Uint8Array(n);
      for (i = 0; i < n; i++) mask[i] = L[i] > cut ? 1 : 0;
      var first = fromMask(mask, -0.6);
      if (first) return first;
      /* second try: shave 2 pixels off the bright patch so light objects touching the paper come loose */
      for (var er = 0; er < 2; er++) {
        var m2 = new Uint8Array(n);
        for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; m2[i] = mask[i] & mask[i - 1] & mask[i + 1] & mask[i - w] & mask[i + w]; }
        mask = m2;
      }
      return fromMask(mask, 1.4) || { quad: INSET, sure: false };
    } catch (e) {
      return { quad: INSET, sure: false };
    }
    function fromMask(mask, grow) {
      var i, x, y;
      /* biggest bright patch */
      var lab = new Int32Array(n), stack = new Int32Array(n), bestLab = 0, bestCount = 0, next = 0;
      for (i = 0; i < n; i++) {
        if (!mask[i] || lab[i]) continue;
        next++; var sp = 0, count = 0; stack[sp++] = i; lab[i] = next;
        while (sp) {
          var q = stack[--sp]; count++;
          var qx = q % w, qy = (q / w) | 0;
          if (qx > 0 && mask[q - 1] && !lab[q - 1]) { lab[q - 1] = next; stack[sp++] = q - 1; }
          if (qx < w - 1 && mask[q + 1] && !lab[q + 1]) { lab[q + 1] = next; stack[sp++] = q + 1; }
          if (qy > 0 && mask[q - w] && !lab[q - w]) { lab[q - w] = next; stack[sp++] = q - w; }
          if (qy < h - 1 && mask[q + w] && !lab[q + w]) { lab[q + w] = next; stack[sp++] = q + w; }
        }
        if (count > bestCount) { bestCount = count; bestLab = next; }
      }
      if (!bestLab) return null;
      /* fill holes: anything not reachable from the border without crossing the patch belongs to it */
      var outside = new Uint8Array(n), sp2 = 0;
      function seed(k) { if (!outside[k] && lab[k] !== bestLab) { outside[k] = 1; stack[sp2++] = k; } }
      for (x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
      for (y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
      while (sp2) {
        var k = stack[--sp2], kx = k % w, ky = (k / w) | 0;
        if (kx > 0) seed(k - 1); if (kx < w - 1) seed(k + 1); if (ky > 0) seed(k - w); if (ky < h - 1) seed(k + w);
      }
      var area = 0, ex = { s0: [1e9], s1: [-1e9], d0: [1e9], d1: [-1e9], x0: [1e9], x1: [-1e9], y0: [1e9], y1: [-1e9] };
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        if (outside[y * w + x]) continue;
        area++;
        var px = x + 0.5, py = y + 0.5, ss = px + py, dd = px - py;
        if (ss < ex.s0[0]) ex.s0 = [ss, px, py]; if (ss > ex.s1[0]) ex.s1 = [ss, px, py];
        if (dd < ex.d0[0]) ex.d0 = [dd, px, py]; if (dd > ex.d1[0]) ex.d1 = [dd, px, py];
        if (px < ex.x0[0]) ex.x0 = [px, px, py]; if (px > ex.x1[0]) ex.x1 = [px, px, py];
        if (py < ex.y0[0]) ex.y0 = [py, px, py]; if (py > ex.y1[0]) ex.y1 = [py, px, py];
      }
      function pt(e) { return [e[1], e[2]]; }
      var qa = [pt(ex.s0), pt(ex.d1), pt(ex.s1), pt(ex.d0)];
      var qb = orderQuad([pt(ex.y0), pt(ex.x1), pt(ex.y1), pt(ex.x0)]);
      var quad = quadArea(qb) > quadArea(qa) * 1.02 ? qb : qa;
      /* move the corners by "grow" pixels of the small image: normally pulled in a little (a hair of paper lost is
         invisible, a sliver of table along the page edge is not); after shaving, pushed back out */
      var qcx = (quad[0][0] + quad[1][0] + quad[2][0] + quad[3][0]) / 4, qcy = (quad[0][1] + quad[1][1] + quad[2][1] + quad[3][1]) / 4;
      quad = quad.map(function (p) {
        var vx = p[0] - qcx, vy = p[1] - qcy, l = Math.hypot(vx, vy) || 1;
        return [Math.min(w, Math.max(0, p[0] + vx / l * grow)), Math.min(h, Math.max(0, p[1] + vy / l * grow))];
      });
      var qArea = quadArea(quad), fill = area / Math.max(1, qArea), frac = area / n;
      var sure = frac > 0.1 && fill > 0.95 && fill < 1.12 && quadOk(quad, w, h);
      /* the "paper" is the whole photo: no edge was really seen (white paper on a white table looks the same),
         so say so; "Whole photo" is one tap away when the page really fills the picture */
      var near = quad.every(function (p, j) { return Math.abs(p[0] / w - FULL[j][0]) < 0.03 && Math.abs(p[1] / h - FULL[j][1]) < 0.03; });
      if (near) sure = false;
      if (!sure) return null;
      return { quad: quad.map(function (p) { return [p[0] / w, p[1] / h]; }), sure: true };
    }
  }

  /* ================================================================ sample "photo" (drawn on a canvas) */
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function fitText(g, text, x, y, maxW, size, weight, font) {
    var sz = size;
    do { g.font = weight + ' ' + sz + 'px ' + font; if (g.measureText(text).width <= maxW) break; sz -= 1; } while (sz > 10);
    g.fillText(text, x, y);
  }
  function drawFlatPage() {
    var W = 840, H = 1188, c = mk(W, H), g = ctx2d(c);
    var font = getComputedStyle(document.body).fontFamily || 'sans-serif';
    var rtl = EDU.langInfo(EDU.lang).dir === 'rtl';
    g.direction = rtl ? 'rtl' : 'ltr';
    g.fillStyle = '#fdfcf6'; g.fillRect(0, 0, W, H);
    g.textBaseline = 'middle'; g.textAlign = 'center';
    g.fillStyle = '#1d3557'; fitText(g, t('s_school'), W / 2, 110, W - 180, 34, '700', font);
    g.fillStyle = '#b5121b'; fitText(g, t('s_title'), W / 2, 168, W - 220, 42, '800', font);
    g.fillStyle = '#1d3557'; g.fillRect(90, 208, W - 180, 4);
    var startX = rtl ? W - 90 : 90, al = rtl ? 'right' : 'left';
    g.textAlign = al; g.fillStyle = '#16202a';
    fitText(g, t('s_name'), startX, 262, W - 180, 28, '600', font);
    fitText(g, t('s_class'), startX, 306, W - 180, 26, '400', font);
    /* the marks table */
    var top = 360, rh = 62, L = 90, R = W - 90, split = rtl ? 280 : 560;
    var subs = [t('s_sub1'), t('s_sub2'), t('s_sub3'), t('s_sub4'), t('s_sub5')], marks = ['78', '85', '92', '88', '81'];
    g.fillStyle = '#e6edf5'; g.fillRect(L, top, R - L, rh);
    g.fillStyle = '#f3f0e6'; g.fillRect(L, top + rh * 6, R - L, rh);
    g.strokeStyle = '#26323d'; g.lineWidth = 2;
    for (var r = 0; r <= 7; r++) { g.beginPath(); g.moveTo(L, top + r * rh); g.lineTo(R, top + r * rh); g.stroke(); }
    [L, split, R].forEach(function (x) { g.beginPath(); g.moveTo(x, top); g.lineTo(x, top + 7 * rh); g.stroke(); });
    var subX = rtl ? R - 18 : L + 18, subW = rtl ? R - split - 36 : split - L - 36;
    var markX = rtl ? (L + split) / 2 : (split + R) / 2, markW = rtl ? split - L - 24 : R - split - 24;
    for (r = 0; r < 7; r++) {
      var y = top + r * rh + rh / 2, bold = r === 0 || r === 6;
      g.fillStyle = '#16202a';
      g.textAlign = al;
      fitText(g, r === 0 ? t('s_subject') : r === 6 ? t('s_total') : subs[r - 1], subX, y, subW, 26, bold ? '700' : '400', font);
      g.textAlign = 'center';
      if (r > 0) g.direction = 'ltr';   /* numbers like 424 / 500 must not be reordered in Urdu */
      fitText(g, r === 0 ? t('s_marks') : r === 6 ? '424 / 500' : marks[r - 1], markX, y, markW, r === 0 ? 22 : 28, bold ? '700' : '400', font);
      g.direction = rtl ? 'rtl' : 'ltr';
    }
    g.textAlign = al; g.fillStyle = '#1e6b34';
    fitText(g, t('s_result'), startX, 860, W - 180, 28, '700', font);
    /* stamp (top right of the signatures, away from the left margin) */
    g.save(); g.globalAlpha = 0.75; g.strokeStyle = '#3a4fc4'; g.lineWidth = 4;
    g.beginPath(); g.arc(W - 190, 975, 58, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(W - 190, 975, 46, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#3a4fc4'; g.textAlign = 'center'; g.font = '700 34px ' + font; g.fillText('★', W - 190, 977); g.restore();
    /* two signatures with labels */
    g.strokeStyle = '#1a237e'; g.lineWidth = 2.5;
    [[110, 330], [W - 330, W - 110]].forEach(function (s, k) {
      var rr = rng(11 + k), x0 = s[0] + 20, yb = 1060;
      g.beginPath(); g.moveTo(x0, yb);
      for (var q = 0; q < 9; q++) g.quadraticCurveTo(x0 + q * 20 + 10, yb - 18 - rr() * 22, x0 + q * 20 + 20, yb - rr() * 8);
      g.stroke();
      g.fillStyle = '#26323d'; g.fillRect(s[0], 1080, s[1] - s[0], 2);
      g.textAlign = 'center'; g.fillStyle = '#16202a';
      fitText(g, k === 0 ? t('s_teacher') : t('s_principal'), (s[0] + s[1]) / 2, 1108, s[1] - s[0], 22, '400', font);
    });
    return c;
  }
  var SAMPLE_QUAD = [[200, 180], [990, 215], [1020, 1440], [150, 1400]];   /* an A4 sheet seen a little from below */
  async function makeSample() {
    var W = 1200, H = 1600, c = mk(W, H), g = ctx2d(c), r = rng(7), i;
    var grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#5e3f25'); grd.addColorStop(1, '#332215');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    for (i = 0; i < 150; i++) {   /* wood grain */
      g.strokeStyle = 'rgba(20,12,5,' + (0.05 + r() * 0.12) + ')'; g.lineWidth = 1 + r() * 4;
      var y = r() * H; g.beginPath(); g.moveTo(0, y);
      g.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 60, W * 0.7, y + (r() - 0.5) * 60, W, y + (r() - 0.5) * 40); g.stroke();
    }
    var Q = SAMPLE_QUAD;
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40; g.shadowOffsetX = 14; g.shadowOffsetY = 18;
    g.fillStyle = '#2a1a0e'; g.beginPath(); g.moveTo(Q[0][0], Q[0][1]); for (i = 1; i < 4; i++) g.lineTo(Q[i][0], Q[i][1]); g.closePath(); g.fill(); g.restore();
    var page = drawFlatPage(), pw = page.width, ph = page.height;
    var pd = ctx2d(page).getImageData(0, 0, pw, ph).data, img = g.getImageData(0, 0, W, H), d = img.data;
    var hm = solveH(Q, [[0, 0], [pw, 0], [pw, ph], [0, ph]]);   /* photo -> flat page */
    await mapPixels(pd, pw, ph, hm, d, W, 120, 160, 1050, 1470, null, true);
    /* warm bulb light from the top right, and the soft shadow of a hand or phone over the lower left */
    for (var yy = 0; yy < H; yy++) {
      if ((yy & 31) === 0) { var p = tick(null); if (p) await p; }
      for (var x = 0, k = yy * W * 4; x < W; x++, k += 4) {
        var f = 0.8 + 0.2 * (x / W * 0.5 + (1 - yy / H) * 0.5);
        var dx = (x - 80) / 620, dy = (yy - 1560) / 760, ds = Math.sqrt(dx * dx + dy * dy);
        var sct = Math.min(1, Math.max(0, (ds - 0.45) / 0.55)); f *= 0.62 + 0.38 * sct * sct * (3 - 2 * sct);
        var nz = (r() - 0.5) * 10;
        d[k] = d[k] * f + nz; d[k + 1] = d[k + 1] * f * 0.95 + nz; d[k + 2] = d[k + 2] * f * 0.84 + nz;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  function refreshSample() {
    samplePromise = makeSample().then(function (c) {
      sampleCanvas = c;
      var pv = $('#samplePrev'), g = ctx2d(pv);
      g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, pv.width, pv.height);
      return c;
    });
    return samplePromise;
  }

  /* ================================================================ pages: add, process, list */
  function sanitizeFileName(name) { return String(name || '').slice(0, 120); }
  async function fileToCanvas(f) {
    var d = await decode(f);
    try {
      if (d.w < MIN_SIDE || d.h < MIN_SIDE) { var e = new Error('small'); e.small = true; throw e; }
      var s = Math.min(1, SRC_MAX / Math.max(d.w, d.h));
      var c = mk(Math.round(d.w * s), Math.round(d.h * s)), g = ctx2d(c);
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);   /* transparent PNGs become white paper */
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(d.img, 0, 0, c.width, c.height);
      return c;
    } finally { d.done(); }
  }
  function makeThumb(cv) {
    var s = Math.min(1, THUMB / Math.max(cv.width, cv.height)), c = mk(Math.max(1, Math.round(cv.width * s)), Math.max(1, Math.round(cv.height * s)));
    var g = ctx2d(c); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  }
  async function finishPage(p, cv, job) {
    var blob = await toBlobP(cv, 'image/jpeg', 0.95);
    if (job && job.dead) return false;
    p.outBlob = blob; p.outW = cv.width; p.outH = cv.height; p.thumb = makeThumb(cv); p.ver++;
    if (!p.sample) dirty = true;
    renderPages(); renderResultInfo(); scheduleEstimate();
    return true;
  }
  async function processOffscreen(p, src) {
    var data = ctx2d(src).getImageData(0, 0, src.width, src.height);
    var warped = await warpPage(data, p.corners, null);
    var img = await applyLook(warped, p.look, p.bw, null);
    var cv = drawOut(img, p.rot, mk(1, 1));
    var blob = await toBlobP(cv, 'image/jpeg', 0.95);
    p.outBlob = blob; p.outW = cv.width; p.outH = cv.height; p.thumb = makeThumb(cv); p.ver++;
  }
  async function addCanvasAsPage(cv, name, sample) {
    var det = detectEdges(cv);
    var p = { id: ++seq, name: sanitizeFileName(name), sample: !!sample, srcW: cv.width, srcH: cv.height,
      corners: det.quad.map(function (c) { return c.slice(); }), detected: det.sure ? 'found' : 'unsure',
      look: cfg.look, bw: cfg.bw, rot: 0, ver: 0 };
    p.srcBlob = await toBlobP(cv, 'image/jpeg', 0.92);
    await processOffscreen(p, cv);
    pages.push(p);
    if (!sample) dirty = true;
    return p;
  }
  function queueImport(fn) {
    importing++;
    var run = importChain.then(fn).catch(function () { EDU.toast(t('oops')); }).then(function () { importing--; renderPages(); scheduleEstimate(); });
    importChain = run;
    return run;
  }
  function isImage(f) {
    if (f.type) return /^image\//.test(f.type);
    return /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif|tiff?)$/i.test(f.name || '');
  }
  function addFiles(list) {
    var files = Array.prototype.slice.call(list || []);
    if (!files.length) return Promise.resolve();
    return queueImport(async function () {
      var msgs = [], added = 0, first = null, status = $('#addStatus');
      for (var i = 0; i < files.length; i++) {
        var f = files[i], name = f.name || 'photo';
        if (pages.length >= MAX_PAGES) { msgs.push(t('too_many', { n: MAX_PAGES })); break; }
        if (!isImage(f)) { msgs.push(t('skipped_type', { name: name })); continue; }
        setMsg(status, t('adding', { n: i + 1, total: files.length }), 'busy');
        var cv;
        try { cv = await fileToCanvas(f); } catch (e) { msgs.push(t(e && e.small ? 'skipped_small' : 'skipped_bad', { name: name })); continue; }
        var p = await addCanvasAsPage(cv, name, false);
        cv.width = cv.height = 1;
        added++; if (!first) first = p;
        renderPages();
      }
      var parts = [];
      if (added) parts.push(t('added_n', { n: EDU.fmt(added) }));
      setMsg(status, parts.concat(msgs).join(' '), msgs.length ? 'warn' : 'ok');
      if (first) await openEditor(first, true);
    });
  }
  function addSample() {
    return queueImport(async function () {
      if (pages.length >= MAX_PAGES) { setMsg($('#addStatus'), t('too_many', { n: MAX_PAGES }), 'warn'); return; }
      setMsg($('#addStatus'), t('working'), 'busy');
      var c = sampleCanvas || await samplePromise;
      var copy = mk(c.width, c.height); ctx2d(copy).drawImage(c, 0, 0);
      var p = await addCanvasAsPage(copy, 'sample', true);
      setMsg($('#addStatus'), t('added_n', { n: EDU.fmt(1) }), 'ok');
      renderPages();
      await openEditor(p, true);
    });
  }

  /* ================================================================ the editor */
  var curJob = null;
  function newJob() { if (curJob) curJob.dead = true; curJob = { dead: false }; return curJob; }
  function killJob() { if (curJob) curJob.dead = true; curJob = null; }
  function setBusy(on) { $('#resultWrap').setAttribute('data-busy', on ? '1' : '0'); }
  var handles = Array.prototype.slice.call(document.querySelectorAll('.ds-handle'));

  async function openEditor(p, scroll) {
    if (active && active.page === p && active.srcData) { renderEditorChrome(); return; }
    killJob(); setBusy(false);
    active = { page: p, src: null, srcData: null, warped: null, lookImg: null, view: null };
    $('#editCard').hidden = false;
    renderEditorChrome(); renderPages();
    var src = await blobToCanvas(p.srcBlob);
    if (!active || active.page !== p) return;
    active.src = src;
    active.srcData = ctx2d(src).getImageData(0, 0, src.width, src.height);
    layoutStage();
    var out = await blobToCanvas(p.outBlob);
    if (!active || active.page !== p) return;
    var pv = $('#preview'); pv.width = out.width; pv.height = out.height; ctx2d(pv).drawImage(out, 0, 0);
    renderResultInfo();
    if (scroll) $('#editCard').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  }
  function closeEditor() { killJob(); active = null; $('#editCard').hidden = true; }
  function renderEditorChrome() {
    if (!active) return;
    var p = active.page, idx = pages.indexOf(p);
    $('#pageOf').textContent = t('page_of', { n: EDU.fmt(idx + 1), total: EDU.fmt(pages.length) });
    EDU.$$('#looks .chip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.look === p.look)); });
    $('#bw').value = p.bw;
    $('#bwBox').hidden = p.look !== 'bw';
    var m = $('#detectMsg');
    setMsg(m, p.detected === 'found' ? t('detect_found') : p.detected === 'unsure' ? t('detect_unsure') : '', p.detected);
  }
  function renderResultInfo() {
    var el = $('#resultInfo');
    if (!active || !active.page.outW) { el.textContent = ''; return; }
    var p = active.page;
    el.textContent = t('result_size', { w: EDU.fmt(p.outW), h: EDU.fmt(p.outH) });
    var rw = $('#resultWrap'); rw.setAttribute('data-ver', p.ver); rw.setAttribute('data-w', p.outW); rw.setAttribute('data-h', p.outH);
  }
  async function runActive(stage) {
    var A = active; if (!A || !A.srcData) return;
    var job = newJob(), p = A.page;
    setBusy(true);
    try {
      if (stage === 'warp' || !A.warped) { var wp = await warpPage(A.srcData, p.corners, job); A.warped = wp; A.lookImg = null; }
      if (stage !== 'rot' || !A.lookImg) { var li = await applyLook(A.warped, p.look, p.bw, job); A.lookImg = li; }
      if (job.dead) return;
      drawOut(A.lookImg, p.rot, $('#preview'));
      await finishPage(p, $('#preview'), job);
    } catch (e) {
      if (!(e instanceof Aborted)) EDU.toast(t('oops'));
    } finally {
      if (curJob === job) { setBusy(false); curJob = null; }
    }
  }
  var warpTimer = 0;
  function scheduleWarp(ms) { clearTimeout(warpTimer); warpTimer = setTimeout(function () { runActive('warp'); }, ms); }

  /* stage: the photo with the 4 corner handles */
  function layoutStage() {
    var A = active; if (!A || !A.src) return;
    var box = $('#stageBox'), cv = $('#stageCv');
    var availW = Math.max(120, box.clientWidth), maxH = Math.max(260, Math.min(window.innerHeight * 0.7, 760));
    var sc = Math.min(availW / A.src.width, maxH / A.src.height);
    var cw = Math.max(40, Math.floor(A.src.width * sc)), ch = Math.max(40, Math.floor(A.src.height * sc));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    $('#stageWrap').style.width = cw + 'px';
    A.view = { cw: cw, ch: ch, dpr: dpr };
    drawStage();
  }
  function drawStage() {
    var A = active; if (!A || !A.src || !A.view) return;
    var V = A.view, g = ctx2d($('#stageCv')), cw = V.cw, ch = V.ch;
    g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(A.src, 0, 0, cw, ch);
    var P = A.page.corners.map(function (c) { return [c[0] * cw, c[1] * ch]; });
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.beginPath(); g.rect(0, 0, cw, ch);
    g.moveTo(P[0][0], P[0][1]); for (var i = 1; i < 4; i++) g.lineTo(P[i][0], P[i][1]); g.closePath();
    g.fill('evenodd');
    g.lineJoin = 'round';
    g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (i = 1; i < 4; i++) g.lineTo(P[i][0], P[i][1]); g.closePath();
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4; g.stroke();
    g.strokeStyle = EDU.css('--accent') || '#d9501c'; g.lineWidth = 2; g.stroke();
    handles.forEach(function (hd, k) { hd.style.transform = 'translate(' + P[k][0].toFixed(1) + 'px,' + P[k][1].toFixed(1) + 'px)'; });
  }
  var loupeTimer = 0;
  function showLoupe(ci) {
    var A = active; if (!A || !A.src || !A.view) return;
    var L = $('#loupe'), V = A.view, g = L.getContext('2d'), c = A.page.corners[ci];
    var sx = c[0] * A.src.width, sy = c[1] * A.src.height, mag = 3 * V.cw / A.src.width, size = 128 / mag;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#222'; g.fillRect(0, 0, 128, 128);
    var x0 = sx - size / 2, y0 = sy - size / 2, cx0 = Math.max(0, x0), cy0 = Math.max(0, y0);
    var cx1 = Math.min(A.src.width, x0 + size), cy1 = Math.min(A.src.height, y0 + size);
    if (cx1 > cx0 && cy1 > cy0) g.drawImage(A.src, cx0, cy0, cx1 - cx0, cy1 - cy0, (cx0 - x0) * mag, (cy0 - y0) * mag, (cx1 - cx0) * mag, (cy1 - cy0) * mag);
    var map = function (q) { return [(q[0] * A.src.width - sx) * mag + 64, (q[1] * A.src.height - sy) * mag + 64]; };
    var nb = [A.page.corners[(ci + 1) % 4], A.page.corners[(ci + 3) % 4]];
    g.strokeStyle = EDU.css('--accent') || '#d9501c'; g.lineWidth = 2;
    nb.forEach(function (q) { var m = map(q); g.beginPath(); g.moveTo(64, 64); g.lineTo(m[0], m[1]); g.stroke(); });
    g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(64, 44); g.lineTo(64, 84); g.moveTo(44, 64); g.lineTo(84, 64); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(64, 44); g.lineTo(64, 84); g.moveTo(44, 64); g.lineTo(84, 64); g.stroke();
    var dx = c[0] * V.cw, dy = c[1] * V.ch, lx = Math.min(Math.max(0, dx - 64), Math.max(0, V.cw - 128)), ly = dy - 64 - 96;
    if (ly < 0) ly = Math.min(Math.max(0, V.ch - 128), dy + 40);
    L.style.transform = 'translate(' + lx.toFixed(1) + 'px,' + ly.toFixed(1) + 'px)';
    L.hidden = false;
  }
  function hideLoupe() { clearTimeout(loupeTimer); $('#loupe').hidden = true; }

  var drag = null;
  function pointerFrac(e) {
    var r = $('#stageCv').getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  }
  function startDrag(ci, e, el) {
    if (!active || !active.view) return;
    e.preventDefault();
    var f = pointerFrac(e), c = active.page.corners[ci];
    drag = { ci: ci, id: e.pointerId, ox: c[0] - f[0], oy: c[1] - f[1] };
    handles[ci].classList.add('drag');
    try { el.setPointerCapture(e.pointerId); } catch (er) { }
    showLoupe(ci);
  }
  handles.forEach(function (hd, k) {
    hd.addEventListener('pointerdown', function (e) { startDrag(k, e, hd); });
    hd.addEventListener('keydown', function (e) {
      if (!active || !active.view) return;
      var step = (e.shiftKey ? 10 : 1), dx = 0, dy = 0;
      if (e.key === 'ArrowLeft') dx = -step; else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step; else if (e.key === 'ArrowDown') dy = step;
      else if (e.key === 'Escape') { hideLoupe(); return; }
      else return;
      e.preventDefault();
      var c = active.page.corners[k];
      c[0] = EDU.clamp(c[0] + dx / active.view.cw, 0, 1); c[1] = EDU.clamp(c[1] + dy / active.view.ch, 0, 1);
      active.page.detected = 'manual'; renderEditorChrome();
      drawStage(); showLoupe(k);
      clearTimeout(loupeTimer); loupeTimer = setTimeout(hideLoupe, 1400);
      scheduleWarp(450);
    });
    hd.addEventListener('blur', hideLoupe);
  });
  $('#stageCv').addEventListener('pointerdown', function (e) {
    if (!active || !active.view) return;
    var f = pointerFrac(e), V = active.view, best = -1, bd = 1e9;
    active.page.corners.forEach(function (c, k) { var d = Math.hypot((c[0] - f[0]) * V.cw, (c[1] - f[1]) * V.ch); if (d < bd) { bd = d; best = k; } });
    if (best >= 0 && bd < 56) startDrag(best, e, $('#stageCv'));
  });
  var stageWrap = $('#stageWrap');
  stageWrap.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var f = pointerFrac(e), c = active.page.corners[drag.ci];
    c[0] = EDU.clamp(f[0] + drag.ox, 0, 1); c[1] = EDU.clamp(f[1] + drag.oy, 0, 1);
    drawStage(); showLoupe(drag.ci);
  });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    handles[drag.ci].classList.remove('drag');
    drag = null; hideLoupe();
    active.page.detected = 'manual'; renderEditorChrome();
    scheduleWarp(120);
  }
  stageWrap.addEventListener('pointerup', endDrag);
  stageWrap.addEventListener('pointercancel', endDrag);
  stageWrap.addEventListener('lostpointercapture', function (e) { if (drag && e.pointerId === drag.id) endDrag(e); });

  if (window.ResizeObserver) {
    var lastW = 0;
    new ResizeObserver(function () { var w = $('#stageBox').clientWidth; if (w !== lastW) { lastW = w; layoutStage(); } }).observe($('#stageBox'));
  } else window.addEventListener('resize', layoutStage);

  $('#autoDetect').addEventListener('click', function () {
    if (!active || !active.src) return;
    var det = detectEdges(active.src);
    active.page.corners = det.quad.map(function (c) { return c.slice(); });
    active.page.detected = det.sure ? 'found' : 'unsure';
    renderEditorChrome(); drawStage(); runActive('warp');
  });
  $('#fullPhoto').addEventListener('click', function () {
    if (!active || !active.src) return;
    active.page.corners = FULL.map(function (c) { return c.slice(); });
    active.page.detected = 'manual';
    renderEditorChrome(); drawStage(); runActive('warp');
  });
  $('#applyCrop').addEventListener('click', function () { clearTimeout(warpTimer); runActive('warp'); });
  EDU.$$('#looks .chip').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!active) return;
      var look = b.dataset.look; if (LOOKS.indexOf(look) < 0) return;
      active.page.look = look; cfg.look = look; saveCfg();
      renderEditorChrome(); runActive('look');
    });
  });
  var bwTimer = 0;
  $('#bw').addEventListener('input', function () {
    if (!active) return;
    active.page.bw = num($('#bw').value, 0, 100, 50); cfg.bw = active.page.bw; saveCfg();
    clearTimeout(bwTimer); bwTimer = setTimeout(function () { runActive('look'); }, 160);
  });
  function rotate(by) { if (!active) return; active.page.rot = (active.page.rot + by + 360) % 360; runActive('rot'); }
  $('#rotL').addEventListener('click', function () { rotate(-90); });
  $('#rotR').addEventListener('click', function () { rotate(90); });

  /* ================================================================ page list */
  function renderPages(focus) {
    var list = $('#pageList'); list.innerHTML = '';
    pages.forEach(function (p, i) {
      var n = EDU.fmt(i + 1), isAct = !!(active && active.page === p);
      var tool = function (act, icon, key, disabled, flip) {
        return EDU.el('button', { type: 'button', class: 'btn btn-sm', 'data-act': act, 'aria-label': t(key) + ' (' + t('page_n', { n: n }) + ')', title: t(key), disabled: disabled ? true : null, onclick: function () { pageAction(p, act); } },
          EDU.el('span', { class: flip ? 'ds-flip' : '', 'aria-hidden': 'true', text: icon }));
      };
      var head = EDU.el('div', { class: 'ds-page-head' }, EDU.el('span', { text: t('page_n', { n: n }) }),
        isAct ? EDU.el('span', { class: 'badge primary', text: t('editing') }) : (p.sample ? EDU.el('span', { class: 'badge', text: t('sample_badge') }) : null));
      var li = EDU.el('li', { class: 'ds-page' + (isAct ? ' active' : ''), 'data-id': p.id, 'data-look': p.look },
        EDU.el('button', { type: 'button', class: 'ds-thumb', 'data-act': 'edit', 'aria-label': t('edit_page') + ' (' + t('page_n', { n: n }) + ')', onclick: function () { openEditor(p, true); } },
          EDU.el('img', { src: p.thumb || '', alt: t('page_n', { n: n }) })),
        head,
        EDU.el('div', { class: 'ds-page-tools' },
          tool('up', '‹', 'move_earlier', i === 0, true),
          tool('down', '›', 'move_later', i === pages.length - 1, true),
          tool('edit', '✎', 'edit_page'),
          tool('del', '🗑', 'delete_page')));
      list.appendChild(li);
    });
    $('#pagesCount').textContent = t('pages_count', { n: EDU.fmt(pages.length) });
    $('#noPages').hidden = pages.length > 0;
    $('#pagesNote').hidden = pages.length === 0;
    $('#clearAll').hidden = pages.length === 0;
    $('#saveBtn').disabled = pages.length === 0 || fitting;
    $('#shareBtn').disabled = pages.length === 0 || fitting;
    EDU.$$('#targets .chip').forEach(function (b) { b.disabled = pages.length === 0 || fitting; });
    if (active) $('#pageOf').textContent = t('page_of', { n: EDU.fmt(pages.indexOf(active.page) + 1), total: EDU.fmt(pages.length) });
    if (focus) {
      var b = list.querySelector('li[data-id="' + focus.id + '"] [data-act="' + focus.act + '"]');
      if (b && b.disabled) b = list.querySelector('li[data-id="' + focus.id + '"] .ds-thumb');
      if (b) b.focus();
    }
  }
  function pageAction(p, act) {
    var i = pages.indexOf(p); if (i < 0) return;
    if (act === 'up' && i > 0) { pages.splice(i, 1); pages.splice(i - 1, 0, p); dirty = true; renderPages({ id: p.id, act: 'up' }); scheduleEstimate(); }
    else if (act === 'down' && i < pages.length - 1) { pages.splice(i, 1); pages.splice(i + 1, 0, p); dirty = true; renderPages({ id: p.id, act: 'down' }); scheduleEstimate(); }
    else if (act === 'edit') openEditor(p, true);
    else if (act === 'del') {
      pages.splice(i, 1); delete encCache[p.id];
      lastDeleted = { page: p, index: i };
      $('#undoDel').hidden = false; clearTimeout(undoTimer); undoTimer = setTimeout(function () { $('#undoDel').hidden = true; lastDeleted = null; }, 20000);
      if (active && active.page === p) { if (pages.length) openEditor(pages[Math.min(i, pages.length - 1)], false); else closeEditor(); }
      renderPages(); scheduleEstimate();
      var nextBtn = $('#pageList li:nth-child(' + (Math.min(i, pages.length - 1) + 1) + ') .ds-thumb');
      (nextBtn || $('#undoDel')).focus();
    }
  }
  $('#undoDel').addEventListener('click', function () {
    if (!lastDeleted) return;
    pages.splice(Math.min(lastDeleted.index, pages.length), 0, lastDeleted.page);
    var p = lastDeleted.page; lastDeleted = null; $('#undoDel').hidden = true;
    if (!active) openEditor(p, false);
    renderPages({ id: p.id, act: 'edit' }); scheduleEstimate();
  });
  $('#clearAll').addEventListener('click', function () {
    if (!pages.length || !confirm(t('confirm_clear'))) return;
    pages = []; encCache = {}; lastDeleted = null; $('#undoDel').hidden = true; dirty = false;
    closeEditor(); renderPages(); scheduleEstimate();
    setMsg($('#addStatus'), '', 'none');
  });

  /* ================================================================ export: JPEG pages + a tiny PDF writer */
  async function encodePage(p, q, side) {
    var key = q + '|' + side + '|' + p.ver, c = encCache[p.id];
    if (c && c.key === key) return c;
    var d = await decode(p.outBlob), cv;
    try {
      var s = Math.min(1, side / Math.max(d.w, d.h));
      cv = mk(Math.max(1, Math.round(d.w * s)), Math.max(1, Math.round(d.h * s)));
      var g = ctx2d(cv); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(d.img, 0, 0, cv.width, cv.height);
    } finally { d.done(); }
    var bytes = await blobBytes(await toBlobP(cv, 'image/jpeg', q / 100));
    var e = { key: key, bytes: bytes, w: cv.width, h: cv.height };
    cv.width = cv.height = 1;
    encCache[p.id] = e;
    return e;
  }
  async function encodeAll(q, side, stale) {
    var list = pages.slice(), out = [];
    for (var i = 0; i < list.length; i++) {
      out.push(await encodePage(list[i], q, side));
      if (stale && stale()) return null;
    }
    return out;
  }
  function jpegInfo(b) {
    if (b[0] !== 0xFF || b[1] !== 0xD8) return null;
    var i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xFF) { i++; continue; }
      var m = b[i + 1];
      if (m === 0xFF) { i++; continue; }
      if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
      var len = (b[i + 2] << 8) | b[i + 3];
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8], comps: b[i + 9] };
      i += 2 + len;
    }
    return null;
  }
  function latin1(s) { var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; }
  function pdfNum(x) { return String(Math.round(x * 100) / 100); }
  function utf16hex(s) {
    var h = 'FEFF';
    for (var i = 0; i < s.length; i++) h += ('000' + s.charCodeAt(i).toString(16).toUpperCase()).slice(-4);
    return '<' + h + '>';
  }
  /* PDF 1.4: catalog, page tree, and per page: a page, its JPEG image (DCTDecode) and a 1-line content stream. */
  function buildPdf(entries, pageSize, title) {
    var parts = [], offsets = [], pos = 0, n = entries.length, infoId = 3 + 3 * n;
    function add(x) { if (typeof x === 'string') x = latin1(x); parts.push(x); pos += x.length; }
    function obj(id) { offsets[id] = pos; add(id + ' 0 obj\n'); }
    add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1); add('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    var kids = entries.map(function (e, i) { return (3 + 3 * i) + ' 0 R'; }).join(' ');
    obj(2); add('<< /Type /Pages /Kids [' + kids + '] /Count ' + n + ' >>\nendobj\n');
    entries.forEach(function (e, i) {
      var pid = 3 + 3 * i, iid = pid + 1, cid = pid + 2;
      var info = jpegInfo(e.bytes) || { w: e.w, h: e.h, comps: 3 };
      var iw = info.w, ih = info.h, PW, PH, dw, dh, x, y;
      if (pageSize === 'image') {
        var s0 = A4[1] / Math.max(iw, ih); PW = iw * s0; PH = ih * s0; dw = PW; dh = PH; x = 0; y = 0;
      } else {
        PW = iw > ih ? A4[1] : A4[0]; PH = iw > ih ? A4[0] : A4[1];
        var s1 = Math.min(PW / iw, PH / ih); dw = iw * s1; dh = ih * s1; x = (PW - dw) / 2; y = (PH - dh) / 2;
      }
      var cs = info.comps === 1 ? '/DeviceGray' : info.comps === 4 ? '/DeviceCMYK /Decode [1 0 1 0 1 0 1 0]' : '/DeviceRGB';
      var content = 'q ' + pdfNum(dw) + ' 0 0 ' + pdfNum(dh) + ' ' + pdfNum(x) + ' ' + pdfNum(y) + ' cm /Im0 Do Q\n';
      obj(pid); add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pdfNum(PW) + ' ' + pdfNum(PH) + '] /Resources << /XObject << /Im0 ' + iid + ' 0 R >> /ProcSet [/PDF /ImageB /ImageC] >> /Contents ' + cid + ' 0 R >>\nendobj\n');
      obj(iid); add('<< /Type /XObject /Subtype /Image /Width ' + iw + ' /Height ' + ih + ' /ColorSpace ' + cs + ' /BitsPerComponent 8 /Filter /DCTDecode /Length ' + e.bytes.length + ' >>\nstream\n');
      add(e.bytes); add('\nendstream\nendobj\n');
      obj(cid); add('<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream\nendobj\n');
    });
    var dt = new Date(), z = function (v) { return (v < 10 ? '0' : '') + v; };
    var stamp = 'D:' + dt.getFullYear() + z(dt.getMonth() + 1) + z(dt.getDate()) + z(dt.getHours()) + z(dt.getMinutes()) + z(dt.getSeconds());
    obj(infoId); add('<< /Title ' + utf16hex(title || 'scan') + ' /Producer (AI Pathshala Document Scanner) /CreationDate (' + stamp + ') >>\nendobj\n');
    var xref = pos, x2 = 'xref\n0 ' + (infoId + 1) + '\n0000000000 65535 f \n';
    for (var k = 1; k <= infoId; k++) x2 += ('0000000000' + offsets[k]).slice(-10) + ' 00000 n \n';
    add(x2 + 'trailer\n<< /Size ' + (infoId + 1) + ' /Root 1 0 R /Info ' + infoId + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    var all = new Uint8Array(pos), o = 0;
    parts.forEach(function (p) { all.set(p, o); o += p.length; });
    return all;
  }
  function sizeOf(entries) {
    if (cfg.format === 'jpg') return entries.reduce(function (m, e) { return Math.max(m, e.bytes.length); }, 0);
    return buildPdf(entries, cfg.pageSize, cleanName()).length;
  }

  var estTimer = 0, estSeq = 0;
  function scheduleEstimate() {
    clearTimeout(estTimer);
    var el = $('#estimate');
    if (!pages.length) { lastEst = null; setMsg(el, t('need_pages'), 'none'); el.removeAttribute('data-bytes'); return; }
    setMsg(el, t('estimating'), 'busy');
    estTimer = setTimeout(runEstimate, 380);
  }
  async function runEstimate() {
    var my = ++estSeq, el = $('#estimate');
    if (!pages.length) return scheduleEstimate();
    try {
      var entries = await encodeAll(cfg.quality, cfg.maxSide, function () { return my !== estSeq; });
      if (!entries || my !== estSeq) return;
      var bytes = sizeOf(entries);
      lastEst = { kind: cfg.format, bytes: bytes };
      renderEstimate();
      el.setAttribute('data-bytes', bytes);
    } catch (e) { if (my === estSeq) setMsg(el, t('oops'), 'none'); }
  }
  function renderEstimate() {
    var el = $('#estimate');
    if (!pages.length) { setMsg(el, t('need_pages'), 'none'); return; }
    if (!lastEst) return;
    setMsg(el, t(lastEst.kind === 'jpg' ? 'estimate_jpg' : 'estimate', { size: fmtSize(lastEst.bytes) }), 'ready');
  }
  /* Quick size: shrink the picture until it fits at a readable quality (60 %), then find the best quality. */
  async function fitTarget(kb) {
    if (!pages.length || fitting) return;
    fitting = true; renderPages();
    var msg = $('#fitMsg'), limit = kb * 1000 * 0.98;
    setMsg(msg, t('fitting', { size: kb >= 1000 ? t('mb', { n: EDU.fmt(kb / 1000) }) : t('kb', { n: EDU.fmt(kb) }) }), 'busy');
    try {
      await importChain;
      var measure = async function (q, side) { var e = await encodeAll(q, side); return sizeOf(e); };
      var biggest = pages.reduce(function (m, p) { return Math.max(m, p.outW || 0, p.outH || 0); }, 0);
      var side = Math.max(600, Math.min(2000, Math.ceil(biggest / 50) * 50 || 2000));
      for (var it = 0; it < 5; it++) {
        var s = await measure(60, side);
        if (s <= limit || side <= 600) break;
        side = Math.max(600, Math.floor(side * Math.sqrt(limit / s) * 0.97 / 50) * 50);
      }
      var lo = 35, hi = 92, best = -1;
      if (await measure(lo, side) <= limit) {
        best = lo;
        while (hi - lo > 2) { var mid = Math.round((lo + hi) / 2); if (await measure(mid, side) <= limit) { best = mid; lo = mid; } else hi = mid; }
      }
      if (best < 0) {
        var sz = await measure(35, 600);
        cfg.quality = 35; cfg.maxSide = 600;
        setMsg(msg, t('fit_fail', { size: fmtSize(sz) }), 'fail');
      } else {
        cfg.quality = best; cfg.maxSide = side;
        var fin = await measure(best, side);
        setMsg(msg, t('fit_ok', { q: EDU.fmt(best), px: EDU.fmt(side), size: fmtSize(fin) }), 'ok');
        msg.setAttribute('data-bytes', fin);
      }
      saveCfg(); renderSettings();
    } catch (e) { setMsg(msg, t('oops'), 'fail'); }
    fitting = false; renderPages(); scheduleEstimate();
  }
  EDU.$$('#targets .chip').forEach(function (b) { b.addEventListener('click', function () { fitTarget(Number(b.dataset.kb)); }); });

  function cleanName() {
    var s = String($('#fileName').value || '').replace(/\.(pdf|jpe?g)$/i, '').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/\s+/g, ' ').trim().replace(/^[.\-\s]+|[.\s]+$/g, '');
    return s.slice(0, 80) || defaultName();
  }
  function defaultName() { var d = new Date(), z = function (v) { return (v < 10 ? '0' : '') + v; }; return 'scan-' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
  async function waitIdle() { for (var i = 0; i < 600 && (curJob || importing); i++) await sleep(50); }
  var canShareFiles = (function () {
    try { return !!(navigator.share && navigator.canShare && window.File && navigator.canShare({ files: [new File([new Blob(['%PDF'], { type: 'application/pdf' })], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; }
  })();
  async function doSave(share) {
    var msg = $('#saveMsg');
    if (!pages.length) { setMsg(msg, t('need_pages'), 'none'); return; }
    setMsg(msg, t('saving'), 'busy');
    $('#saveBtn').disabled = true;
    try {
      await waitIdle();
      var entries = await encodeAll(cfg.quality, cfg.maxSide), name = cleanName(), files = [];
      if (cfg.format === 'pdf') {
        var bytes = buildPdf(entries, cfg.pageSize, name);
        files.push(new File([bytes], name + '.pdf', { type: 'application/pdf' }));
      } else {
        entries.forEach(function (e, i) { files.push(new File([e.bytes], entries.length > 1 ? name + '-' + (i + 1) + '.jpg' : name + '.jpg', { type: 'image/jpeg' })); });
      }
      if (share) {
        try { await navigator.share({ files: files, title: name }); }
        catch (e) { if (!e || e.name !== 'AbortError') EDU.toast(t('share_fail')); setMsg(msg, '', 'none'); return; }
      } else {
        for (var i = 0; i < files.length; i++) { EDU.download(files[i].name, files[i]); if (i < files.length - 1) await sleep(400); }
      }
      dirty = false;
      var total = files.reduce(function (s, f) { return s + f.size; }, 0);
      setMsg(msg, files.length === 1 ? t('saved_ok', { name: files[0].name, size: fmtSize(total) }) : t('saved_jpg', { n: EDU.fmt(files.length) }), 'done');
      msg.setAttribute('data-bytes', total);
    } catch (e) {
      setMsg(msg, t('oops'), 'fail');
    } finally { $('#saveBtn').disabled = pages.length === 0 || fitting; }
  }
  $('#saveBtn').addEventListener('click', function () { doSave(false); });
  $('#shareBtn').addEventListener('click', function () { doSave(true); });

  /* ================================================================ settings UI */
  function renderSettings() {
    EDU.$$('#fmtSeg .chip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.fmt === cfg.format)); });
    EDU.$$('#sizeSeg .chip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.size === cfg.pageSize)); });
    $('#sizeField').hidden = cfg.format !== 'pdf';
    $('#quality').value = cfg.quality; $('#maxSide').value = cfg.maxSide;
    $('#qLabel').textContent = t('quality', { n: EDU.fmt(cfg.quality) });
    $('#pxLabel').textContent = t('img_size', { n: EDU.fmt(cfg.maxSide) });
    $('#saveBtn').textContent = t(cfg.format === 'pdf' ? 'save_pdf' : 'save_jpg');
    $('#shareBtn').hidden = !canShareFiles;
  }
  EDU.$$('#fmtSeg .chip').forEach(function (b) { b.addEventListener('click', function () { cfg.format = b.dataset.fmt === 'jpg' ? 'jpg' : 'pdf'; saveCfg(); renderSettings(); scheduleEstimate(); }); });
  EDU.$$('#sizeSeg .chip').forEach(function (b) { b.addEventListener('click', function () { cfg.pageSize = b.dataset.size === 'image' ? 'image' : 'a4'; saveCfg(); renderSettings(); scheduleEstimate(); }); });
  $('#quality').addEventListener('input', function () { cfg.quality = num(this.value, 30, 95, 82); saveCfg(); renderSettings(); setMsg($('#fitMsg'), '', 'none'); scheduleEstimate(); });
  $('#maxSide').addEventListener('input', function () { cfg.maxSide = num(this.value, 600, 2000, 2000); saveCfg(); renderSettings(); setMsg($('#fitMsg'), '', 'none'); scheduleEstimate(); });
  var fileName = $('#fileName');
  fileName.value = cfg.name || defaultName();
  fileName.addEventListener('change', function () { var v = fileName.value.trim(); cfg.name = v === defaultName() ? '' : v.slice(0, 80); saveCfg(); });

  /* ================================================================ inputs: buttons, drop, paste */
  $('#btnCamera').addEventListener('click', function () { $('#fileCamera').click(); });
  $('#btnGallery').addEventListener('click', function () { $('#fileGallery').click(); });
  ['fileCamera', 'fileGallery'].forEach(function (id) {
    var inp = $('#' + id);
    inp.addEventListener('change', function () { var f = Array.prototype.slice.call(inp.files || []); inp.value = ''; addFiles(f); });
  });
  $('#sample').addEventListener('click', addSample);
  var dz = $('#addCard');
  dz.addEventListener('dragover', function (e) { e.preventDefault(); $('#dropZone').classList.add('drop'); });
  dz.addEventListener('dragleave', function (e) { if (!dz.contains(e.relatedTarget)) $('#dropZone').classList.remove('drop'); });
  dz.addEventListener('drop', function (e) { e.preventDefault(); $('#dropZone').classList.remove('drop'); if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files); });
  document.addEventListener('paste', function (e) {
    var tgt = e.target; if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA')) return;
    var items = (e.clipboardData && e.clipboardData.items) || [], files = [];
    for (var i = 0; i < items.length; i++) if (items[i].kind === 'file') { var f = items[i].getAsFile(); if (f) files.push(f); }
    if (files.length) { e.preventDefault(); addFiles(files); }
  });
  window.addEventListener('beforeunload', function (e) {
    if (dirty && pages.some(function (p) { return !p.sample; })) { e.preventDefault(); e.returnValue = ''; return ''; }
  });

  /* ================================================================ language / theme */
  var sampleLangTimer = 0;
  function render() {
    renderSettings(); renderPages(); renderEditorChrome(); renderResultInfo(); renderEstimate();
    clearTimeout(sampleLangTimer); sampleLangTimer = setTimeout(refreshSample, 250);
  }
  EDU.onLang(render);
  EDU.onTheme(function () { drawStage(); });
  renderSettings(); renderPages(); scheduleEstimate();
  refreshSample();
  window.addEventListener('resize', function () { if (!window.ResizeObserver) layoutStage(); });
})();
