/* PDF to Word: runs the steps one after the other.
   CONVERT.pages(pdf, bytes, { from, to, onPage, stopped, kruti }) -> { pages, media, ctx }
   CONVERT.build(got, { clean }) -> document (see model.js)
   CONVERT.grade(got, doc) -> { level: 'good' | 'simple' | 'scan' | 'letters', why: [[key, number]] } */
(function () {
  'use strict';
  function rest() { return new Promise(function (r) { setTimeout(r, 0); }); }

  async function pages(pdf, bytes, o) {
    var raw = null, ctx = { fonts: {}, kruti: o.kruti || null, raw: function () { if (raw === null) { try { raw = bytes ? window.RAW.open(bytes) : false; } catch (e) { raw = false; } } return raw || null; } }, out = [], media = new Map(), seen = new Map();
    try { var by = String(((await pdf.getMetadata()).info || {}).Producer); ctx.word = /Microsoft.*(Word|Excel|PowerPoint|Publisher|Office|365)/i.test(by); ctx.told = /Skia|LibreOffice/i.test(by); } catch (e) { }
    for (var n = o.from; n <= o.to; n++) {
      if (o.stopped && o.stopped()) throw new Error('stopped');
      var pg = await pdf.getPage(n), r = await window.PDFREAD.page(pg, ctx), turn = 0;
      /* a page that lies on its side */
      if (r.turned.length > 20 && r.turned.length > 3 * r.glyphs.length) {
        var c = { a: 0, b: 0, c: 0 }; r.turned.forEach(function (g) { if (Math.abs(g.ang - Math.PI / 2) < 0.1) c.a++; else if (Math.abs(g.ang + Math.PI / 2) < 0.1) c.b++; else if (Math.abs(g.ang) > 3) c.c++; });
        turn = c.a > 0.7 * r.turned.length ? 270 : c.b > 0.7 * r.turned.length ? 90 : c.c > 0.7 * r.turned.length ? 180 : 0;
        if (turn) r = await window.PDFREAD.page(pg, ctx, turn);
      }
      if (r.legacy.kruti && !ctx.kruti && o.needKruti) { ctx.kruti = await o.needKruti(); }
      var L = window.LAYOUT.page(r, ctx); L.no = n;
      await pictures(pg, r, L, media, seen, turn);
      r = null; pg.cleanup(); out.push(L);
      if (o.onPage) o.onPage(n - o.from + 1, o.to - o.from + 1);
      if (n % 2 || o.to - o.from < 6) await rest();
    }
    return { pages: out, media: media, ctx: ctx };
  }

  /* ---- pictures: taken as they are where possible, else cut out of the painted page */
  async function pictures(pg, r, L, media, seen, turn) {
    var list = L.back.slice(); (function go(nodes) { nodes.forEach(function (n) { if (n.t === 'pic') list.push(n); else if (n.t === 'cols') n.kids.forEach(function (k) { go(k.nodes); }); else if (n.t === 'table') n.cells.forEach(function (c) { go(c.nodes); }); }); })(L.nodes);
    var sheet = null, scale = 1;
    for (var i = 0; i < list.length; i++) {
      var p = list[i], im = p.im, id = null; p.im = null;
      try {
        if (im && !p.crop && im.kind !== 'mask' && !im.many) {
          var m = im.m, straight = m[0] > 0 && m[3] < 0 && Math.abs(m[1]) + Math.abs(m[2]) < 0.02 * Math.abs(m[0]), cut = im.x0 < -2 || im.y0 < -2 || im.x1 > L.w + 2 || im.y1 > L.h + 2;
          if (straight && !cut) {
            var img = im.kind === 'data' ? im.a[0] : await obj(pg, im.a[0]);
            if (img) id = await keep(paint(img, p.x1 - p.x0, p.y1 - p.y0), media, seen);
          }
        }
        if (id === null && !p.back) {
          if (!sheet) { scale = Math.min(3, Math.sqrt(9e6 / (L.w * L.h))); var vp = pg.getViewport({ scale: scale, rotation: ((pg.rotate || 0) + (turn || 0) + 360) % 360 }); sheet = document.createElement('canvas'); sheet.width = Math.round(vp.width); sheet.height = Math.round(vp.height); await pg.render({ canvasContext: sheet.getContext('2d'), viewport: vp, annotationMode: 0 }).promise; }
          var x = Math.max(0, Math.floor(p.x0 * scale)), y = Math.max(0, Math.floor(p.y0 * scale)), w = Math.max(1, Math.min(sheet.width - x, Math.ceil((p.x1 - p.x0) * scale))), h = Math.max(1, Math.min(sheet.height - y, Math.ceil((p.y1 - p.y0) * scale)));
          var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(sheet, x, y, w, h, 0, 0, w, h);
          id = await keep({ c: c, clear: false }, media, seen); L.cropped = (L.cropped || 0) + 1;
        }
      } catch (e) { id = null; }
      if (id !== null) p.id = id; else L.lost = (L.lost || 0) + 1;
    }
    if (sheet) { sheet.width = sheet.height = 1; }
    if (L.ground) try { await ground(pg, L, media, seen, turn); } catch (e) { }
  }
  /* the colours behind the text become one picture under it: the page painted without its letters, or only its coloured areas */
  async function ground(pg, L, media, seen, turn) {
    var c = document.createElement('canvas'), k = Math.min(1.6, Math.sqrt(4e6 / (L.w * L.h))), x; c.width = Math.round(L.w * k); c.height = Math.round(L.h * k); x = c.getContext('2d', { willReadFrequently: true });
    if (L.plain && !L.back.length) {
      x.fillText = x.strokeText = function () { };
      await pg.render({ canvasContext: x, viewport: pg.getViewport({ scale: k, rotation: ((pg.rotate || 0) + (turn || 0) + 360) % 360 }), annotationMode: 0 }).promise;
      delete x.fillText; delete x.strokeText; L.frame = null; L.single = []; L.fills = []; L.kept = 2;
    } else if (L.ground === 1 && !L.back.length) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); L.fills.forEach(function (f) { if (f.g) { x.fillStyle = '#' + f.c; x.fillRect(f.x0 * k, f.y0 * k, (f.x1 - f.x0) * k, (f.y1 - f.y0) * k); } }); L.kept = 1; }
    else return;
    var id = await keep({ c: c, clear: false }, media, seen); if (id !== null) L.back.push({ t: 'pic', id: id, x0: 0, y0: 0, x1: L.w, y1: L.h, back: 1, ground: 1 }); else L.kept = 0;
  }
  function obj(pg, id) { return new Promise(function (res) { var t = setTimeout(function () { res(null); }, 15000), s = /^g_/.test(id) ? pg.commonObjs : pg.objs; try { s.get(id, function (v) { clearTimeout(t); res(v); }); } catch (e) { clearTimeout(t); res(null); } }); }
  function paint(img, w, h) {
    var W = img.width, H = img.height; if (!W || !H) return null;
    var c = document.createElement('canvas'), x, clear = false; c.width = W; c.height = H; x = c.getContext('2d', { willReadFrequently: true });
    if (img.bitmap) x.drawImage(img.bitmap, 0, 0);
    else if (img.data) {
      var d = x.createImageData(W, H), o = d.data, s = img.data, i, j;
      if (img.kind === 1) { var row = (W + 7) >> 3; for (var y = 0; y < H; y++) for (var q = 0; q < W; q++) { var v = s[y * row + (q >> 3)] & (128 >> (q & 7)) ? 255 : 0; j = (y * W + q) * 4; o[j] = o[j + 1] = o[j + 2] = v; o[j + 3] = 255; } }
      else if (img.kind === 2) { for (i = 0, j = 0; j < o.length; i += 3, j += 4) { o[j] = s[i]; o[j + 1] = s[i + 1]; o[j + 2] = s[i + 2]; o[j + 3] = 255; } }
      else o.set(s.subarray(0, o.length));
      x.putImageData(d, 0, 0);
    } else return null;
    /* not finer than 220 dots per inch */
    var k = Math.min(1, w * 220 / 72 / W); if (k < 0.8) { var b = document.createElement('canvas'); b.width = Math.max(1, Math.round(W * k)); b.height = Math.max(1, Math.round(H * k)); var z = b.getContext('2d', { willReadFrequently: true }); z.imageSmoothingQuality = 'high'; z.drawImage(c, 0, 0, b.width, b.height); c.width = 1; c = b; x = z; }
    var a = x.getImageData(0, 0, c.width, c.height).data; for (i = 3; i < a.length; i += 16) if (a[i] < 250) { clear = true; break; }
    return { c: c, clear: clear };
  }
  async function keep(p, media, seen) {
    if (!p) return null;
    var c = p.c, data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, kinds = new Set(), i, step = Math.max(4, 4 * Math.floor(data.length / 4 / 6000));
    for (i = 0; i < data.length && kinds.size < 300; i += step) kinds.add(data[i] << 16 | data[i + 1] << 8 | data[i + 2]);
    var photo = kinds.size >= 300 && !p.clear, type = photo ? 'jpeg' : 'png';
    var blob = await new Promise(function (r) { c.toBlob(r, 'image/' + type, 0.88); }); c.width = c.height = 1; if (!blob) return null;
    var b = new Uint8Array(await blob.arrayBuffer()), k = window.ZIP.crc32(b) + ':' + b.length;
    if (seen.has(k)) return seen.get(k);
    var id = media.size + 1; media.set(id, { data: b, type: type }); seen.set(k, id); return id;
  }

  /* ---------------------------------------------------------------- the honest answer before saving */
  function grade(got, doc) {
    var P = got.pages, n = P.length, chars = 0, bad = 0, scans = 0, empty = 0, old = 0, turned = 0, crops = 0, ocr = 0, fields = 0, notes = 0, lost = 0, small = 0, marks = got.ctx.noMarks || 0, why = [];
    P.forEach(function (p) {
      chars += p.n; bad += p.bad; if (p.ocr) ocr++; turned += p.turned; crops += p.crops; fields += p.fields; notes += p.notes; small += p.small || 0; lost += p.lost || 0; old += p.legacy.old || 0; if (p.legacy.kruti && !got.ctx.kruti) old += p.legacy.kruti;
      if (p.n < 12 && (p.scan || p.images)) scans++; else if (p.n < 1 && !p.images && !p.arts) empty++;
    });
    var kr = P.some(function (p) { return p.legacy.kruti; }) && got.ctx.kruti;
    if (chars < 12 * Math.max(1, n - empty) * 0.4 && scans >= Math.max(1, (n - empty) * 0.5)) return { level: 'scan', why: [], chars: chars };
    if (chars < 3) return { level: P.some(function (p) { return p.images || p.arts; }) ? 'scan' : 'empty', why: [], chars: chars };
    var share = (bad + old) / Math.max(1, chars);
    if (share > 0.25) return { level: 'letters', why: old > bad ? [['why_old', 0]] : [], share: share, chars: chars };
    if (bad) why.push(['why_bad', bad]);
    if (old) why.push(['why_old', 0]);
    if (marks) why.push(['why_marks', 0]);
    if (scans) why.push(['why_scan', scans]);
    if (ocr) why.push(['why_ocr', ocr]);
    if (kr) why.push(['why_kruti', 0]);
    if (crops) why.push(['why_draw', crops]);
    if (P.some(function (p) { return p.ground || p.kept; })) why.push(['why_ground', 0]);
    if (turned > 3) why.push(['why_turned', 0]);
    if (small) why.push(['why_small', small]);
    if (notes) why.push(['why_notes', notes]);
    if (lost) why.push(['why_pics', lost]);
    var many = doc && doc.notes.cols > 0 && doc.notes.nested; if (many) why.push(['why_cols', 0]);
    var hard = why.some(function (w) { return w[0] !== 'why_kruti'; });
    return { level: hard ? 'simple' : 'good', why: why, share: share, chars: chars };
  }

  window.CONVERT = { pages: pages, build: function (got, o) { return window.MODEL.build(got.pages, o); }, grade: grade };
})();
