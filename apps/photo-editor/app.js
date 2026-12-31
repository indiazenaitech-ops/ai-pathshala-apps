/* Crop & Edit Photo. One picture, five parts: crop, turn, light, write and mark, cut into parts. Nothing is uploaded.
   How it is built:
   - The picture itself is never changed. All that is remembered is a small description E of what to do with it: mirrored, quarter turns, straightened by, the frame,
     light, and the list of marks. Undo and redo step through a list of such descriptions, so undo gives back exactly the same picture.
   - Three spaces. S = the pixels of the photo as it stands upright. T = the photo after mirror, turn and straighten (whole numbers as long as nothing is straightened);
     the frame E.crop is a rectangle of whole pixels in T. Screen or file = T times a scale plus a shift. Marks are kept in S, so they stay on their place when the photo is turned;
     letters and numbers are always drawn upright.
   - On the screen a smaller copy is drawn (P.work); when saving, the full photo is opened once more if the smaller copy is not enough.
   - A cover is solid and is painted over the picture before the file is written: nothing below it reaches the file. The file is written new, so it has no EXIF block. */
(function () {
  'use strict';
  var EDU = window.EDU, H = window.HEIC, t = EDU.t;
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  EDU.init({ slug: 'photo-editor', title: 'app_title', waKey: 'shell_wa_tool' });
  var store = EDU.store('photo-editor'), app = $('#app');
  var COARSE = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  var APPLE = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  /* ---------------------------------------------------------------- icons (24 x 24, lines) */
  var IC = {
    open: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01', paste: 'M9 4h6v3H9zM15 5h3v15H6V5h3M9 12h6M9 16h4', spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v4M17 18h4',
    crop: 'M6 2v16h16M2 6h16v16', turn: 'M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5', light: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    write: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3M13 21h7', cut: 'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
    save: 'M12 3v12M7 10l5 5 5-5M4 20h16', minus: 'M5 12h14', plus: 'M5 12h14M12 5v14', ok: 'M4 12.5l5.5 5.5L20 7', x: 'M6 6l12 12M18 6L6 18', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', share: 'M4 12v8h16v-8M12 15V3M8 7l4-4 4 4',
    rotl: 'M4 12a8 8 0 1 0 2.6-5.9M4 3v5h5', rotr: 'M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5', fliph: 'M12 3v18M9 7l-6 10h6zM15 7l6 10h-6z', flipv: 'M3 12h18M7 9L17 3v6zM7 15l10 6v-6z',
    text: 'M5 7V4h14v3M12 4v16M9 20h6', arrow: 'M5 19L19 5M10 5h9v9', box: 'M4 6h16v12H4z', num: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM10.5 9.5L12.5 8v8', cover: 'M4 7h16v10H4z', hl: 'M14 4l6 6-8 8H8l-2-2v-4zM4 21h10', pen: 'M3 17c3-8 6-10 7-7s-3 8 0 8 4-7 6-7 1 5 5 4'
  };
  $$('svg[data-ic]').forEach(function (s) { var k = s.getAttribute('data-ic'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', IC[k] || ''); if (k === 'cover') p.setAttribute('fill', 'currentColor'); s.appendChild(p); });

  /* ---------------------------------------------------------------- small helpers */
  var RTL = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, rint = Math.round, hyp = Math.hypot;
  function iso(s) { return '\u2066' + s + '\u2069'; }             /* figures keep their order inside Urdu */
  function px(w, h) { return iso(w + ' × ' + h + ' px'); }
  function put(o, c) { return Object.assign({}, o, c); }
  function pause() { return new Promise(function (r) { setTimeout(r, 0); }); }
  function mk(w, h, cpu) { var c = document.createElement('canvas'); c.width = Math.max(1, rint(w)); c.height = Math.max(1, rint(h)); c.g = c.getContext('2d', cpu ? { willReadFrequently: true } : undefined); if (!c.g) throw new Error('canvas'); c.g.imageSmoothingQuality = 'high'; return c; }
  function free(c) { if (c) c.width = c.height = 1; }
  function show(e, on) { (typeof e === 'string' ? $(e) : e).hidden = !on; }
  function press(b, on) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function sizeText(n) { return iso(n < 1048576 ? Math.max(1, rint(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB'); }

  /* ---------------------------------------------------------------- what is remembered between visits: only how the marks looked and the parts */
  var COLS = [['red', '#e0241b'], ['yellow', '#ffd60a'], ['green', '#0e9f4f'], ['blue', '#1665e0'], ['black', '#000000'], ['white', '#ffffff']];
  var COLKEY = { red: 'col_2', yellow: 'col_6', green: 'col_3', blue: 'col_1', black: 'col_black', white: 'col_white' };
  var LOOK = { text: { c: '#ffffff', s: 7, plate: true }, arrow: { c: '#e0241b', s: 7 }, box: { c: '#e0241b', s: 6 }, num: { c: '#e0241b', s: 7 }, cover: { c: '#000000', s: 1 }, hl: { c: '#ffd60a', s: 7 }, pen: { c: '#e0241b', s: 5 } };
  var S = { look: LOOK, cx: 3, cy: 3 };
  (function () {
    var o = store.get('s', null); if (!o || typeof o !== 'object') return;
    var ok = function (n) { return Number.isInteger(n) && n >= 1 && n <= 9; };
    if (ok(o.cx) && ok(o.cy) && o.cx * o.cy >= 2 && o.cx * o.cy <= 9) { S.cx = o.cx; S.cy = o.cy; }
    if (o.look && typeof o.look === 'object') Object.keys(LOOK).forEach(function (k) {
      var l = o.look[k]; if (!l || typeof l !== 'object') return;
      LOOK[k] = { c: COLS.some(function (c) { return c[1] === l.c; }) ? l.c : LOOK[k].c, s: Number.isInteger(l.s) && l.s >= 1 && l.s <= 20 ? l.s : LOOK[k].s };
      if (k === 'text') LOOK[k].plate = l.plate !== false;
    });
  })();
  function keep() { store.set('s', { look: LOOK, cx: S.cx, cy: S.cy }); }

  /* ================================================================ geometry */
  /* a matrix is [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f (the order of the canvas) */
  function mul(A, B) { return [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]]; }
  function ap(M, x, y) { return [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]]; }
  function inv(M) { var q = M[0] * M[3] - M[1] * M[2]; return [M[3] / q, -M[1] / q, -M[2] / q, M[0] / q, (M[2] * M[5] - M[3] * M[4]) / q, (M[1] * M[4] - M[0] * M[5]) / q]; }
  /* S -> T for a photo of W x H: { M, I (back), w, h } */
  function geoOf(W, HH, m, rot, fine) {
    var R = [[1, 0, 0, 1, 0, 0], [0, 1, -1, 0, HH, 0], [-1, 0, 0, -1, W, HH], [0, -1, 1, 0, 0, W]][rot], dw = rot % 2 ? HH : W, dh = rot % 2 ? W : HH, M = m ? mul(R, [-1, 0, 0, 1, W, 0]) : R;
    if (fine) {
      /* the largest piece of the same shape that has no empty corners */
      var a = fine * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = 1 / (c + Math.max(dw / dh, dh / dw) * Math.abs(s)), tw = Math.max(1, Math.floor(dw * k) - 2), th = Math.max(1, Math.floor(dh * k) - 2), x = dw / 2, y = dh / 2;
      M = mul([c, s, -s, c, tw / 2 - c * x + s * y, th / 2 - s * x - c * y], M); dw = tw; dh = th;
    }
    return { M: M, I: inv(M), w: dw, h: dh };
  }
  var gKey = '', gVal = null;
  function geo(e) { var k = [P.id, e.m, e.rot, e.fine].join(); if (k !== gKey) { gVal = geoOf(P.w, P.h, e.m, e.rot, e.fine); gKey = k; } return gVal; }

  var RATIO = { '1:1': 1, '4:5': 4 / 5, '5:4': 5 / 4, '16:9': 16 / 9, '9:16': 9 / 16, circle: 1 }, SWAP = { '4:5': '5:4', '5:4': '4:5', '16:9': '9:16', '9:16': '16:9' };
  function ratioOf(e) { return e.ar === 'size' && e.size ? e.size.w / e.size.h : RATIO[e.ar] || 0; }
  function isWhole(e, G) { return e.crop.w === G.w && e.crop.h === G.h; }
  function minSide(G) { return Math.min(8, G.w, G.h); }
  function place(c, G) { return { x: clamp(rint(c.x), 0, G.w - c.w), y: clamp(rint(c.y), 0, G.h - c.h), w: c.w, h: c.h }; }
  /* a frame of this shape around the same middle. Not yet touched by hand: as large as possible; else about as large as before */
  function reshape(e, G, r) {
    var c = e.crop; if (!r) return e.hand ? c : { x: 0, y: 0, w: G.w, h: G.h };
    var w = e.hand ? Math.sqrt(c.w * c.h * r) : Infinity; w = Math.min(w, G.w, G.h * r); w = Math.max(w, Math.min(minSide(G), G.w, G.h * r));
    var W = clamp(rint(w), 1, G.w), HH = clamp(rint(w / r), 1, G.h);
    return place({ x: e.hand ? c.x + (c.w - W) / 2 : (G.w - W) / 2, y: e.hand ? c.y + (c.h - HH) / 2 : (G.h - HH) / 2, w: W, h: HH }, G);
  }
  function swapped(e) { return put(e, { ar: SWAP[e.ar] || e.ar, size: e.size ? { w: e.size.h, h: e.size.w } : null }); }
  var STEP = {
    right: function (e) { var G = geo(e), c = e.crop; return put(swapped(e), { rot: (e.rot + 1) % 4, crop: { x: G.h - c.y - c.h, y: c.x, w: c.h, h: c.w } }); },
    left: function (e) { var G = geo(e), c = e.crop; return put(swapped(e), { rot: (e.rot + 3) % 4, crop: { x: c.y, y: G.w - c.x - c.w, w: c.h, h: c.w } }); },
    h: function (e) { var G = geo(e), c = e.crop; return put(e, { m: e.m ? 0 : 1, rot: (4 - e.rot) % 4, fine: -e.fine || 0, crop: put(c, { x: G.w - c.x - c.w }) }); },
    v: function (e) { var G = geo(e), c = e.crop; return put(e, { m: e.m ? 0 : 1, rot: (6 - e.rot) % 4, fine: -e.fine || 0, crop: put(c, { y: G.h - c.y - c.h }) }); }
  };
  /* straighten: the middle of the frame stays on the same spot of the photo; a frame that no longer fits gets smaller */
  function straighten(base, fine) {
    var A = geoOf(P.w, P.h, base.m, base.rot, base.fine), e = put(base, { fine: fine }), G = geo(e), c = base.crop, r = ratioOf(base);
    if (isWhole(base, A)) return put(e, { crop: { x: 0, y: 0, w: G.w, h: G.h } });
    if (!base.hand) return put(e, { crop: reshape(e, G, r) });
    var s = ap(A.I, c.x + c.w / 2, c.y + c.h / 2), q = ap(G.M, s[0], s[1]), k = Math.min(1, G.w / c.w, G.h / c.h), w = Math.max(1, Math.floor(c.w * k)), h = Math.max(1, Math.floor(c.h * k));
    return put(e, { crop: place({ x: q[0] - w / 2, y: q[1] - h / 2, w: w, h: h }, G) });
  }
  /* the frame R0 pulled at a corner or side by dx, dy */
  function pull(R0, at, dx, dy, r, G) {
    var l = R0.x, u = R0.y, rr = l + R0.w, b = u + R0.h, m = minSide(G), west = at.indexOf('w') >= 0, east = at.indexOf('e') >= 0, north = at.indexOf('n') >= 0, south = at.indexOf('s') >= 0;
    if (!r) {
      if (west) l = clamp(rint(l + dx), 0, rr - m); if (east) rr = clamp(rint(rr + dx), l + m, G.w);
      if (north) u = clamp(rint(u + dy), 0, b - m); if (south) b = clamp(rint(b + dy), u + m, G.h);
      return { x: l, y: u, w: rr - l, h: b - u };
    }
    var aw = west ? rr : G.w - l, ah = north ? b : G.h - u, w0 = R0.w + (west ? -dx : dx), h0 = R0.h + (north ? -dy : dy);
    var w = Math.max(w0, h0 * r); w = Math.max(Math.min(w, aw, ah * r), Math.min(Math.max(m, m * r), aw, ah * r));
    var W = clamp(rint(w), 1, aw), HH = clamp(rint(w / r), 1, ah);
    return { x: west ? rr - W : l, y: north ? b - HH : u, w: W, h: HH };
  }

  /* ================================================================ the photo and the steps */
  var P = null;                                   /* { id, blob, name, type, w, h, work: [{ c, k }], alpha } */
  var E = null, hist = [], at = 0, lastKey = '', lastT = 0, savedE = null, ids = 1;
  var tab = 'crop', sel = 0, tool = '', fresh = 0, before = false, prevPhoto = null, startWith = 'crop', startCircle = false;
  function first(w, h) { return { m: 0, rot: 0, fine: 0, crop: { x: 0, y: 0, w: w, h: h }, ar: 'free', size: null, hand: false, light: 0, con: 0, warm: 0, bw: false, marks: [] }; }
  /* a step is remembered. The same kind of step in quick succession (a slider, typing, arrow keys) is one step; a key that ends in "!" is always one step until something else is done */
  function commit(e, key) {
    E = e; var now = Date.now();
    if (key && key === lastKey && at === hist.length - 1 && at > 0 && (key.slice(-1) === '!' || now - lastT < 1200)) hist[at] = e;
    else { hist = hist.slice(0, at + 1); hist.push(e); if (hist.length > 200) hist.splice(1, 1); at = hist.length - 1; }
    lastKey = key || ''; lastT = now; if (prevPhoto && at > 0) forget(); after();
  }
  function go(d) {
    if (E !== hist[at]) { E = hist[at]; sel = 0; tool = ''; lastKey = ''; after(); if (d < 0) return; }      /* an empty text field is not a step: undo takes it away */
    if (!hist[at + d]) return; var r = JSON.stringify(region()); at += d; E = hist[at]; lastKey = ''; fresh = 0; if (sel && !mark(sel)) { sel = 0; if (tool !== 'pen') tool = ''; } if (JSON.stringify(region()) !== r) fit(); after(); seek();
  }
  function after() { syncUi(); draw(); }
  function change(e) { if (JSON.stringify(e) !== JSON.stringify(E)) commit(e, ''); }
  function dirty() { return !!P && !P.sample && E !== savedE && (at > 0 || E !== hist[0]); }
  function mark(id) { return E.marks.filter(function (m) { return m.id === id; })[0] || null; }
  function setMark(id, c) { return put(E, { marks: E.marks.map(function (m) { return m.id === id ? put(m, c) : m; }) }); }

  /* ---------------------------------------------------------------- opening */
  var opening = 0;
  function say(key) { var m = $('#firstMsg'); m.textContent = key ? t(key) : ''; m.classList.toggle('pe-err', /^err|failed/.test(key || '')); m.dataset.k = key || ''; }
  function waiting(key) { app.dataset.busy = key ? '1' : '0'; show('#wait', !!key); $('#waitTx').textContent = key ? t(key) : ''; if (!P) say(key || ''); }
  function openBlob(file, name, old) {
    var my = ++opening, wasPrev = prevPhoto; waiting('loading');
    if (!old && P && dirty()) prevPhoto = { blob: P.blob, name: P.name, type: P.type, hist: hist, at: at, savedE: savedE };
    var isHeic = false;
    return H.decodeImg(file).catch(function () {
      return file.slice(0, 256).arrayBuffer().then(function (b) {
        if (H.sniff(new Uint8Array(b)) !== 'heic') throw new Error('open'); isHeic = true;
        if (!H.ready() && my === opening) waiting('heic_loading');
        return H.load().catch(function () { throw new Error('nolib'); });
      }).then(function () { return H.convert(file, 0.95); }).then(function (b) { file = b; return H.decodeImg(b); });
    }).then(function (d) {
      if (my !== opening) { d.close(); return; }
      var n = { id: my, blob: file, name: name || file.name || '', type: isHeic ? 'image/jpeg' : file.type || '', w: d.w, h: d.h, work: [], alpha: false };
      var k = Math.min(1, Math.sqrt((COARSE ? 3e6 : 6e6) / (d.w * d.h)), H.maxSide / Math.max(d.w, d.h)), c = mk(d.w * k, d.h * k, true), s;
      c.g.drawImage(d.src, 0, 0, c.width, c.height); d.close(); if (k < 1) k = c.width / d.w; n.work.push({ c: c, k: k });
      while (Math.max(c.width, c.height) > 640) { s = mk(c.width / 2, c.height / 2, true); s.g.drawImage(c, 0, 0, s.width, s.height); n.work.push({ c: s, k: s.width / d.w }); c = s; }
      if (!/jpe?g|bmp/i.test(n.type)) n.alpha = hasAlpha(n.work[0].c);
      if (P) P.work.forEach(function (x) { free(x.c); });
      P = n; P.sample = !!file.pe_sample; gKey = ''; sel = 0; tool = ''; fresh = 0; lastKey = ''; before = false;
      if (old) { hist = old.hist; at = old.at; savedE = old.savedE; prevPhoto = null; } else { hist = [first(d.w, d.h)]; at = 0; savedE = null; }
      E = hist[at]; waiting(''); app.dataset.open = '1'; show('#first', false); show('#ed', true); show('#back', !!prevPhoto);
      if (startCircle && !old) { startCircle = false; E = shape(E, 'circle'); hist = [hist[0], E]; at = 1; }
      layout(); setTab(old ? tab : startWith || 'crop');
    }).catch(function (e) {
      if (my !== opening) return;
      prevPhoto = wasPrev; waiting(''); var k = e && e.message === 'nolib' ? 'heic_failed' : isHeic ? 'err_heic' : 'err_open'; if (P) EDU.toast(t(k), 5000); else say(k);
    });
  }
  function hasAlpha(c) {
    var w = c.width, h = c.height, y, i, d;
    for (y = 0; y < h; y += 256) { d = c.g.getImageData(0, y, w, Math.min(256, h - y)).data; for (i = 3; i < d.length; i += 4) if (d[i] < 250) return true; }
    return false;
  }
  function forget() { prevPhoto = null; show('#back', false); }

  /* a sample picture, drawn here: a house by a lake, a little askew on purpose */
  function sample() {
    var c = mk(1200, 900), g = c.g, i, a;
    a = g.createLinearGradient(0, 0, 0, 560); a.addColorStop(0, '#4aa3e8'); a.addColorStop(1, '#ffe3b0'); g.fillStyle = a; g.fillRect(0, 0, 1200, 900);
    g.save(); g.translate(600, 450); g.rotate(-0.035); g.scale(1.08, 1.08); g.translate(-600, -450);
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(930, 190, 66, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; [[260, 150, 1], [560, 100, .7]].forEach(function (q) { [[0, 0, 46], [52, -16, 56], [112, 0, 44]].forEach(function (b) { g.beginPath(); g.arc(q[0] + b[0] * q[2], q[1] + b[1] * q[2], b[2] * q[2], 0, 7); g.fill(); }); });
    [['#7d93b8', [[-80, 560], [180, 250], [400, 500], [620, 230], [900, 520], [1080, 330], [1290, 560]]], ['#4f7f66', [[-80, 580], [140, 430], [420, 560], [760, 410], [1290, 580]]]].forEach(function (q) { g.fillStyle = q[0]; g.beginPath(); q[1].forEach(function (p, j) { g[j ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.lineTo(1290, 640); g.lineTo(-80, 640); g.fill(); });
    g.fillStyle = '#2f86b5'; g.fillRect(-80, 560, 1370, 200); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 5; for (i = 0; i < 14; i++) { a = (i * 337) % 1200; g.beginPath(); g.moveTo(a, 590 + (i * 53) % 150); g.lineTo(a + 70 + (i * 29) % 80, 590 + (i * 53) % 150); g.stroke(); }
    g.fillStyle = '#5aa04a'; g.beginPath(); g.moveTo(-80, 980); g.lineTo(-80, 700); g.quadraticCurveTo(480, 640, 1290, 760); g.lineTo(1290, 980); g.fill();
    g.fillStyle = '#f4e2c0'; g.fillRect(250, 520, 270, 200); g.fillStyle = '#b8432f'; g.beginPath(); g.moveTo(215, 530); g.lineTo(385, 400); g.lineTo(555, 530); g.fill();
    g.fillStyle = '#6b4427'; g.fillRect(350, 610, 70, 110); g.fillStyle = '#8fd0f0'; g.fillRect(275, 570, 50, 50); g.fillRect(445, 570, 50, 50);
    g.fillStyle = '#6b4427'; g.fillRect(845, 560, 30, 190); g.fillStyle = '#2f7a3a'; [[860, 480, 92], [800, 530, 62], [925, 530, 66]].forEach(function (b) { g.beginPath(); g.arc(b[0], b[1], b[2], 0, 7); g.fill(); });
    ['#e84a5f', '#ffd23f', '#ffffff', '#e84a5f', '#ffd23f'].forEach(function (q, j) { g.fillStyle = q; g.beginPath(); g.arc(150 + j * 210, 820 + (j % 2) * 26, 15, 0, 7); g.fill(); });
    g.restore();
    return new Promise(function (r) { c.toBlob(function (b) { free(c); b.pe_sample = true; r(b); }, 'image/jpeg', 0.95); });
  }

  /* ================================================================ drawing the picture */
  /* light: one table per colour, so that a pixel costs three look-ups */
  function tables(e) {
    if (!e.light && !e.con && !e.warm && !e.bw) return null;
    var g = Math.pow(2, -e.light / 100 * 1.15), c = 1 + e.con / 100 * (e.con > 0 ? 0.95 : 0.7), w = e.bw ? 0 : e.warm / 100, k = [1 + w * 0.2, 1 + w * 0.03, 1 - w * 0.24], T = [];
    for (var j = 0; j < 3; j++) { T[j] = new Uint8ClampedArray(256); for (var i = 0; i < 256; i++) T[j][i] = ((Math.pow(i / 255, g) - 0.5) * c + 0.5) * k[j] * 255; }
    return { t: T, bw: e.bw };
  }
  function tint(g, x, y, w, h, T) {
    if (w < 1 || h < 1) return;
    var D = g.getImageData(x, y, w, h), d = D.data, r = T.t[0], q = T.t[1], b = T.t[2], n = d.length, i, v;
    if (T.bw) for (i = 0; i < n; i += 4) { v = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; d[i] = d[i + 1] = d[i + 2] = r[v]; }
    else for (i = 0; i < n; i += 4) { d[i] = r[d[i]]; d[i + 1] = q[d[i + 1]]; d[i + 2] = b[d[i + 2]]; }
    g.putImageData(D, x, y);
  }
  /* V = { sx, sy, ox, oy }: T -> target. list = pictures of the same photo in falling size, k = their size against the photo */
  function picTo(g, V, e, list) {
    var G = geo(e), s = Math.max(V.sx, V.sy), p = list[0]; list.forEach(function (x) { if (x.k >= s * 0.999) p = x; });
    var M = mul(mul([V.sx, 0, 0, V.sy, V.ox, V.oy], G.M), [P.w / p.c.width, 0, 0, P.h / p.c.height, 0, 0]);
    g.save(); g.imageSmoothingEnabled = !(p.k === 1 && V.sx === 1 && V.sy === 1 && !e.fine); g.imageSmoothingQuality = 'high'; g.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]); g.drawImage(p.c, 0, 0); g.restore();
  }

  /* ---------------------------------------------------------------- letters in 12 scripts */
  var FONT = '"Noto Sans", system-ui, -apple-system, "Segoe UI", "Nirmala UI", Roboto, sans-serif', SCRIPTS = [['hi', 0x900, 0x97F], ['bn', 0x980, 0x9FF], ['pa', 0xA00, 0xA7F], ['gu', 0xA80, 0xAFF], ['or', 0xB00, 0xB7F], ['ta', 0xB80, 0xBFF], ['te', 0xC00, 0xC7F], ['kn', 0xC80, 0xCFF], ['ml', 0xD00, 0xD7F], ['ur', 0x600, 0x6FF]];
  var fontV = 0, fontAsked = {};
  function scriptsIn(s) { var f = {}; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c > 0x5FF) SCRIPTS.forEach(function (q) { if (c >= q[1] && c <= q[2]) f[q[0]] = 1; }); } return Object.keys(f); }
  function fontName(code) { var l = (EDU.LANGS || []).filter(function (x) { return x.code === code; })[0]; return l && l.font || ''; }
  function family(s) { return scriptsIn(s).map(fontName).filter(Boolean).map(function (f) { return '"' + f + '"'; }).concat(FONT).join(', '); }
  /* the device usually has these letters; the site's own font for the script is asked for once, by its name only, and the picture is drawn again when it is there */
  function needFonts(s) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(scriptsIn(s).map(function (code) {
      var f = fontName(code); if (!f) return null;
      if (!fontAsked[f]) {
        if (!navigator.onLine) return null;
        fontAsked[f] = new Promise(function (r) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.onload = l.onerror = r; l.href = 'https://fonts.googleapis.com/css2?family=' + f.replace(/ /g, '+') + ':wght@700&display=swap'; document.head.appendChild(l); setTimeout(r, 4000); });
      }
      return fontAsked[f].then(function () { return document.fonts.load('700 40px "' + f + '"', s); }).catch(function () { });
    })).then(function () { fontV++; draw(); });
  }
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { fontV++; draw(); });
  var ruler = mk(8, 8), wrapped = {};
  /* the lines of a text and its size, for letters of 100 px */
  function lay(txt, wide) {
    var key = fontV + '|' + rint(wide) + '|' + txt; if (wrapped[key]) return wrapped[key];
    var f = '700 100px ' + family(txt), g = ruler.g, lh = RTL.test(txt) ? 2.1 : /[\u0900-\u0DFF]/.test(txt) ? 1.5 : 1.26, out = [], max = 1; g.font = f;
    var W = function (s) { return g.measureText(s).width; };
    txt.split('\n').forEach(function (para) {
      var line = ''; para.split(/ +/).forEach(function (word) {
        var tr = line ? line + ' ' + word : word; if (line && W(tr) > wide) { out.push(line); line = word; } else line = tr;
        while (W(line) > wide && line.length > 1) { var cs = Array.from(line), n = cs.length - 1; while (n > 1 && W(cs.slice(0, n).join('')) > wide) n--; while (n > 1 && /\p{M}|\u200d|\u094d/u.test(cs[n])) n--; out.push(cs.slice(0, n).join('')); line = cs.slice(n).join(''); }
      }); out.push(line);
    });
    out.forEach(function (l) { max = Math.max(max, W(l)); });
    if (Object.keys(wrapped).length > 60) wrapped = {};
    return (wrapped[key] = { f: f, lines: out, w: max / 100, h: out.length * lh, lh: lh });
  }

  /* ================================================================ marks */
  function textPx(m) { return m.u * (2 + m.s * 0.75); }
  function numR(m) { return m.u * (1.1 + m.s * 0.42); }
  function lineW(m) { return m.k === 'hl' ? m.u * (1 + m.s * 0.6) : m.u * (0.3 + m.s * 0.17); }
  function dark(c) { var n = parseInt(c.slice(1), 16); return ((n >> 16) * 0.299 + (n >> 8 & 255) * 0.587 + (n & 255) * 0.114) < 150; }
  function pts(m, G) { var o = [], i; for (i = 0; i < m.p.length; i += 2) o.push(ap(G.M, m.p[i], m.p[i + 1])); return o; }
  function nth(m) { var n = 0; E.marks.some(function (x) { if (x.k === 'num') n++; return x.id === m.id; }); return n; }
  function textBox(m) { var f = textPx(m), L = lay(m.txt || t('text_label'), m.mw / f * 100); return { f: f, L: L, w: (L.w + 0.7) * f, h: (L.h + 0.34) * f }; }
  /* the rectangle around a mark, in T */
  function bounds(m, G) {
    var q = pts(m, G), x0, y0, x1, y1, a, r = 0;
    if (m.k === 'text') { a = textBox(m); return { x: q[0][0] - a.w / 2, y: q[0][1] - a.h / 2, w: a.w, h: a.h }; }
    if (m.k === 'num') r = numR(m); else if (m.k === 'pen' || m.k === 'arrow' || m.k === 'hl') r = lineW(m) / 2;
    x0 = x1 = q[0][0]; y0 = y1 = q[0][1]; q.forEach(function (v) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1]); });
    return { x: x0 - r, y: y0 - r, w: x1 - x0 + 2 * r, h: y1 - y0 + 2 * r };
  }
  function drawMark(g, m, V, e) {
    var G = geo(e), k = V.sx, q = pts(m, G).map(function (p) { return [p[0] * V.sx + V.ox, p[1] * V.sy + V.oy]; }), w, i, a, L;
    var halo = dark(m.c) ? 'rgba(255,255,255,.8)' : 'rgba(0,0,0,.6)', poly = function (close) { g.beginPath(); q.forEach(function (p, j) { g[j ? 'lineTo' : 'moveTo'](p[0], p[1]); }); if (close) g.closePath(); };
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.fillStyle = g.strokeStyle = m.c;
    if (m.k === 'cover') {
      var xs = q.map(function (p) { return p[0]; }), ys = q.map(function (p) { return p[1]; }), l = Math.min.apply(0, xs), r = Math.max.apply(0, xs), u = Math.min.apply(0, ys), b = Math.max.apply(0, ys);
      var flat = q.every(function (p) { return Math.min(Math.abs(p[0] - l), Math.abs(p[0] - r)) < 0.01 && Math.min(Math.abs(p[1] - u), Math.abs(p[1] - b)) < 0.01; });
      /* whole pixels outwards: no pixel that is half cover and half picture. When the photo is scaled or straightened, the pixels next to the cover are mixed from their neighbours,
         and some of those lie below it: so the cover reaches further than the mixing does (two pixels of the photo, or two of the file). Measured with photos that differ only below the cover */
      var far = V.sx === 1 && V.sy === 1 && !e.fine ? 0 : 2 * Math.max(1, V.sx, V.sy) + 1;
      if (flat) { l = Math.floor(l - far + 0.01); u = Math.floor(u - far + 0.01); g.fillRect(l, u, Math.ceil(r + far - 0.01) - l, Math.ceil(b + far - 0.01) - u); }
      else { poly(true); g.fill(); g.lineJoin = 'miter'; g.lineWidth = 2 * far; g.stroke(); }
    } else if (m.k === 'box') {
      w = Math.max(1.2, lineW(m) * k); poly(true); g.lineJoin = 'miter'; g.strokeStyle = halo; g.lineWidth = w * 1.5; g.stroke(); g.strokeStyle = m.c; g.lineWidth = w; g.stroke();
    } else if (m.k === 'arrow') {
      w = Math.max(1.4, lineW(m) * k); var dx = q[1][0] - q[0][0], dy = q[1][1] - q[0][1], len = hyp(dx, dy) || 1, hd = Math.min(w * 4.2, len * 0.7), n = [dx / len, dy / len], hw = hd * 0.52, neck = [q[1][0] - n[0] * hd * 0.86, q[1][1] - n[1] * hd * 0.86], bk = [q[1][0] - n[0] * hd, q[1][1] - n[1] * hd];
      g.beginPath(); g.moveTo(q[0][0] - n[1] * w * 0.32, q[0][1] + n[0] * w * 0.32); g.lineTo(neck[0] - n[1] * w * 0.5, neck[1] + n[0] * w * 0.5); g.lineTo(bk[0] - n[1] * hw, bk[1] + n[0] * hw); g.lineTo(q[1][0], q[1][1]); g.lineTo(bk[0] + n[1] * hw, bk[1] - n[0] * hw); g.lineTo(neck[0] + n[1] * w * 0.5, neck[1] - n[0] * w * 0.5); g.lineTo(q[0][0] + n[1] * w * 0.32, q[0][1] - n[0] * w * 0.32); g.closePath();
      g.strokeStyle = halo; g.lineWidth = w * 0.62; g.stroke(); g.strokeStyle = m.c; g.lineWidth = w * 0.18; g.stroke(); g.fill();
    } else if (m.k === 'hl') { poly(); g.globalAlpha = 0.42; g.lineCap = 'butt'; g.lineWidth = Math.max(2, lineW(m) * k); g.stroke(); }
    else if (m.k === 'pen') {
      g.lineWidth = Math.max(1.2, lineW(m) * k); g.beginPath(); g.moveTo(q[0][0], q[0][1]); if (q.length < 3) q.concat([[q[0][0] + 0.01, q[0][1]]]).forEach(function (p) { g.lineTo(p[0], p[1]); });
      else { for (i = 1; i < q.length - 1; i++) g.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); g.lineTo(q[i][0], q[i][1]); } g.stroke();
    } else if (m.k === 'num') {
      a = numR(m) * k; g.beginPath(); g.arc(q[0][0], q[0][1], a, 0, 7); g.fillStyle = dark(m.c) ? '#ffffff' : '#000000'; g.fill(); g.beginPath(); g.arc(q[0][0], q[0][1], a * 0.87, 0, 7); g.fillStyle = m.c; g.fill();
      var s = String(nth(m)); g.fillStyle = dark(m.c) ? '#ffffff' : '#000000'; g.font = '700 ' + a * (s.length > 1 ? 1 : 1.24) + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; i = g.measureText(s); g.fillText(s, q[0][0], q[0][1] + (i.actualBoundingBoxAscent - i.actualBoundingBoxDescent) / 2);
    } else if (m.k === 'text') {
      a = textBox(m); L = a.L; var f = a.f * k, x = q[0][0], y = q[0][1]; if (!m.txt) g.globalAlpha = 0.55;
      if (m.plate) { g.fillStyle = dark(m.c) ? 'rgba(255,255,255,.86)' : 'rgba(0,0,0,.72)'; g.beginPath(); rr(g, x - a.w * k / 2, y - a.h * k / 2, a.w * k, a.h * k, f * 0.24); g.fill(); }
      g.font = L.f.replace('100px', f + 'px'); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.direction = RTL.test(m.txt) ? 'rtl' : 'ltr';
      L.lines.forEach(function (line, j) {
        var ly = y - L.h * f / 2 + (j + 0.5) * L.lh * f + f * 0.34;
        if (!m.plate) { g.strokeStyle = dark(m.c) ? 'rgba(255,255,255,.9)' : 'rgba(0,0,0,.75)'; g.lineWidth = f * 0.13; g.strokeText(line, x, ly); }
        g.fillStyle = m.c; g.fillText(line, x, ly);
      });
    }
    g.restore();
  }
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  /* ================================================================ the screen */
  var cv = $('#stage'), cx = cv.getContext('2d'), DPR = 1, CW = 300, CH = 200, view = { z: 1, x: 0, y: 0 }, baseC = null, baseKey = '', asked = false, live = null;
  function framing() { return tab === 'crop' || tab === 'turn'; }
  function region() { if (framing()) { var G = geo(E); return { x: 0, y: 0, w: G.w, h: G.h }; } return E.crop; }
  function pad() { return 19; }
  function fitScale(R) { var p = pad(); return Math.min(Math.max(20, CW - 2 * p) / R.w, Math.max(20, CH - 2 * p) / R.h, 6); }
  function fit() {
    if (!P) return; var R = region(), s = fitScale(R), p = pad(); view = { z: 1, x: R.x + R.w / 2, y: R.y + R.h / 2 };
    if (R.h > R.w * 2.2 && R.w * s < CW * 0.45) { view.z = Math.min((CW - 2 * p) / R.w, 6) / s; view.y = R.y + (CH - 2 * p) / (2 * s * view.z); }       /* a long screenshot opens as wide as the screen, at its top */
    seek();
  }
  /* what was set by a number, a key, a button or by undo is brought into sight: on a long screenshot the frame or the mark could otherwise be far outside the view */
  function seek() {
    var m = tab === 'write' && sel ? mark(sel) : null, b = !P || CW < 20 ? null : framing() ? E.crop : m && m.txt !== '' ? bounds(m, geo(E)) : null; if (!b) return; var V = VV(), p = pad();
    function off(lo, hi, L) { return hi - lo > L - 2 * p ? (lo > p ? lo - p : hi < L - p ? hi - L + p : 0) : lo < p - 1 ? lo - p : hi > L - p + 1 ? hi - L + p : 0; }
    view.x += off(b.x * V.sx + V.ox, (b.x + b.w) * V.sx + V.ox, CW) / V.sx; view.y += off(b.y * V.sy + V.oy, (b.y + b.h) * V.sy + V.oy, CH) / V.sy; draw();
  }
  function zMax(R) { return Math.max(1, 10 / fitScale(R)); }
  function VV() {
    var R = region(), s = fitScale(R), k, vw, vh; view.z = clamp(view.z, 1, zMax(R)); k = s * view.z; vw = CW / k; vh = CH / k; var p = pad() / k;
    view.x = R.w + 2 * p <= vw + 1e-6 ? R.x + R.w / 2 : clamp(view.x, R.x - p + vw / 2, R.x + R.w + p - vw / 2); view.y = R.h + 2 * p <= vh + 1e-6 ? R.y + R.h / 2 : clamp(view.y, R.y - p + vh / 2, R.y + R.h + p - vh / 2);
    return { sx: k, sy: k, ox: CW / 2 - view.x * k, oy: CH / 2 - view.y * k };
  }
  function toT(p, V) { return [(p[0] - V.ox) / V.sx, (p[1] - V.oy) / V.sy]; }
  function zoomAt(f, p) { var V = VV(), q = toT(p || [CW / 2, CH / 2], V), R = region(), z = clamp(view.z * f, 1, zMax(R)), k = fitScale(R) * z; view.x = q[0] - ((p ? p[0] : CW / 2) - CW / 2) / k; view.y = q[1] - ((p ? p[1] : CH / 2) - CH / 2) / k; view.z = z; draw(); }
  function layout() {
    var b = $('#stageBox').getBoundingClientRect(); if (!P || b.width < 10 || b.height < 10) return;
    var w = rint(b.width - 2), h = rint(b.height - 2), d = Math.min(2, window.devicePixelRatio || 1), was = [CW, CH].join(); if (w === CW && h === CH && d === DPR && cv.width === rint(w * d)) return;
    CW = w; CH = h; DPR = d; cv.width = rint(w * d); cv.height = rint(h * d); baseKey = ''; if (was !== [CW, CH].join() && view.z === 1) fit(); paint();
  }
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe($('#stageBox')); else window.addEventListener('resize', layout);
  function draw() { if (asked || !P) return; asked = true; requestAnimationFrame(function () { asked = false; if (P) paint(); }); }

  function paint() {
    var V = VV(), D = { sx: V.sx * DPR, sy: V.sy * DPR, ox: V.ox * DPR, oy: V.oy * DPR }, G = geo(E), R = region(), c = E.crop, g = cx, W = cv.width, HH = cv.height;
    var x0 = Math.max(0, Math.floor(R.x * D.sx + D.ox)), y0 = Math.max(0, Math.floor(R.y * D.sy + D.oy)), x1 = Math.min(W, Math.ceil((R.x + R.w) * D.sx + D.ox)), y1 = Math.min(HH, Math.ceil((R.y + R.h) * D.sy + D.oy));
    /* the picture itself stands ready on a second canvas: moving a mark or the frame does not draw it again */
    var key = [P.id, W, HH, D.sx, D.ox, D.oy, E.m, E.rot, E.fine, framing() ? '' : [c.x, c.y, c.w, c.h], before ? '' : [E.light, E.con, E.warm, E.bw]].join('|');
    if (key !== baseKey) {
      if (!baseC || baseC.width !== W || baseC.height !== HH) { free(baseC); baseC = mk(W, HH, true); }
      var b = baseC.g; b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, HH); b.save(); b.beginPath(); b.rect(R.x * D.sx + D.ox, R.y * D.sy + D.oy, R.w * D.sx, R.h * D.sy); b.clip(); picTo(b, D, E, P.work); b.restore();
      var T = before ? null : tables(E); if (T) tint(b, x0, y0, x1 - x0, y1 - y0, T); baseKey = key;
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, HH);
    var X = function (v) { return v * D.sx + D.ox; }, Y = function (v) { return v * D.sy + D.oy; }, hair = Math.max(1, DPR), round = E.ar === 'circle';
    g.save();
    if (!framing() && round) { g.beginPath(); g.ellipse(X(c.x + c.w / 2), Y(c.y + c.h / 2), c.w * D.sx / 2, c.h * D.sy / 2, 0, 0, 7); g.clip(); } else { g.beginPath(); g.rect(X(R.x), Y(R.y), R.w * D.sx, R.h * D.sy); g.clip(); }
    if (P.alpha) { g.fillStyle = checks(); g.fillRect(x0, y0, x1 - x0, y1 - y0); }
    g.drawImage(baseC, 0, 0);
    E.marks.forEach(function (m) { if (m.txt !== '') drawMark(g, m, D, E); else if (m.id === sel) drawMark(g, m, D, E); });
    if (live && live.pen) drawMark(g, live.pen, D, E);
    g.restore();
    if (framing()) paintFrame(g, X, Y, D, R, c, round, hair);
    else if (tab === 'cut') paintParts(g, X, Y, D, c, hair);
    else if (tab === 'write' && sel && mark(sel)) paintSel(g, X, Y, mark(sel), G, hair);
    if (view.z > 1.01) scrollMarks(g, R, V, W, HH);
    if (live && live.loupe) loupe(g, live.loupe, D, W, HH);
    app.dataset.zoom = view.z.toFixed(2);
  }
  var checkP = null;
  function checks() { if (!checkP) { var c = mk(20 * DPR, 20 * DPR), n = 10 * DPR; c.g.fillStyle = '#f4f4f4'; c.g.fillRect(0, 0, n * 2, n * 2); c.g.fillStyle = '#cfcfcf'; c.g.fillRect(0, 0, n, n); c.g.fillRect(n, n, n, n); checkP = cx.createPattern(c, 'repeat'); } return checkP; }
  function line2(g, w, a, path) { g.beginPath(); path(); g.strokeStyle = 'rgba(0,0,0,' + a * 0.7 + ')'; g.lineWidth = w * 2.2; g.stroke(); g.strokeStyle = 'rgba(255,255,255,' + a + ')'; g.lineWidth = w; g.stroke(); }
  function paintFrame(g, X, Y, D, R, c, round, hair) {
    var x = X(c.x), y = Y(c.y), w = c.w * D.sx, h = c.h * D.sy;
    g.save(); g.fillStyle = 'rgba(8,10,14,.62)'; g.beginPath(); g.rect(X(R.x), Y(R.y), R.w * D.sx, R.h * D.sy); if (round) { g.moveTo(x + w, y + h / 2); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); } else g.rect(x, y, w, h); g.fill('evenodd');
    if (live && live.grid || tab === 'turn') { var n = tab === 'turn' && live && live.fine ? 6 : 3; line2(g, hair * 0.8, 0.6, function () { for (var i = 1; i < n; i++) { g.moveTo(x + w * i / n, y); g.lineTo(x + w * i / n, y + h); g.moveTo(x, y + h * i / n); g.lineTo(x + w, y + h * i / n); } }); }
    line2(g, hair * 1.4, 0.95, function () { g.rect(x, y, w, h); }); if (round) line2(g, hair, 0.8, function () { g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); });
    /* corners: thick, so that they can be seen under a finger's edge */
    var l = Math.min(24 * DPR, w * 0.42, h * 0.42), q = 2.2 * DPR; g.lineCap = 'round'; g.lineJoin = 'round';
    [['rgba(0,0,0,.55)', 7 * DPR], ['#ffffff', 4.4 * DPR]].forEach(function (s) { g.strokeStyle = s[0]; g.lineWidth = s[1]; [[x - q, y - q, 1, 1], [x + w + q, y - q, -1, 1], [x - q, y + h + q, 1, -1], [x + w + q, y + h + q, -1, -1]].forEach(function (p) { g.beginPath(); g.moveTo(p[0] + p[2] * l, p[1]); g.lineTo(p[0], p[1]); g.lineTo(p[0], p[1] + p[3] * l); g.stroke(); });
      if (!ratioOf(E) && w > 90 * DPR) [[x + w / 2, y - q], [x + w / 2, y + h + q]].forEach(function (p) { g.beginPath(); g.moveTo(p[0] - l * 0.6, p[1]); g.lineTo(p[0] + l * 0.6, p[1]); g.stroke(); });
      if (!ratioOf(E) && h > 90 * DPR) [[x - q, y + h / 2], [x + w + q, y + h / 2]].forEach(function (p) { g.beginPath(); g.moveTo(p[0], p[1] - l * 0.6); g.lineTo(p[0], p[1] + l * 0.6); g.stroke(); }); });
    g.restore();
  }
  function parts() { var c = E.crop, o = outSize(E), w = Math.floor(o.w / S.cx), h = Math.floor(o.h / S.cy); return { n: S.cx * S.cy, w: w, h: h, x: Math.floor((o.w - w * S.cx) / 2), y: Math.floor((o.h - h * S.cy) / 2), o: o, c: c }; }
  function paintParts(g, X, Y, D, c, hair) {
    var i, j, n = 0, w = c.w * D.sx / S.cx, h = c.h * D.sy / S.cy, x = X(c.x), y = Y(c.y), r = clamp(Math.min(w, h) * 0.2, 9 * DPR, 17 * DPR); g.save();
    line2(g, hair * 2, 1, function () { for (i = 1; i < S.cx; i++) { g.moveTo(x + w * i, y); g.lineTo(x + w * i, y + h * S.cy); } for (j = 1; j < S.cy; j++) { g.moveTo(x, y + h * j); g.lineTo(x + w * S.cx, y + h * j); } });
    for (j = 0; j < S.cy; j++) for (i = 0; i < S.cx; i++) { var a = x + w * (i + 0.5), b = y + h * (j + 0.5); g.fillStyle = 'rgba(0,0,0,.66)'; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = '700 ' + r * 1.15 + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(++n), a, b + r * 0.07); }
    g.restore();
  }
  function handlesOf(m, G) {
    var q = pts(m, G), b;
    if (m.k === 'arrow' || m.k === 'hl' || m.k === 'box' || m.k === 'cover') return q;
    if (m.k === 'text' || m.k === 'num') { b = bounds(m, G); return [[b.x + b.w, b.y + b.h]]; }
    return [];
  }
  function paintSel(g, X, Y, m, G, hair) {
    var b = bounds(m, G), q = 6 * DPR; g.save();
    if (m.k !== 'arrow' && m.k !== 'hl') { g.setLineDash([6 * DPR, 5 * DPR]); line2(g, hair, 0.95, function () { if (m.k === 'box' || m.k === 'cover') { pts(m, G).forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1])); }); g.closePath(); } else g.rect(X(b.x) - q / 2, Y(b.y) - q / 2, X(b.x + b.w) - X(b.x) + q, Y(b.y + b.h) - Y(b.y) + q); }); g.setLineDash([]); }
    var r = clamp(Math.max(X(b.x + b.w) - X(b.x), Y(b.y + b.h) - Y(b.y)) / DPR * 0.09, 5, 9) * DPR; handlesOf(m, G).forEach(function (p) { g.beginPath(); g.arc(X(p[0]), Y(p[1]), r, 0, 7); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = r / 3; g.strokeStyle = '#c2410c'; g.stroke(); });
    g.restore();
  }
  function scrollMarks(g, R, V, W, HH) {
    var vw = CW / V.sx, vh = CH / V.sy; g.save(); g.fillStyle = 'rgba(255,255,255,.85)'; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = DPR;
    if (vh < R.h) { var h = Math.max(24 * DPR, HH * vh / R.h), y = clamp((view.y - vh / 2 - R.y) / (R.h - vh), 0, 1) * (HH - h); g.beginPath(); rr(g, W - 7 * DPR, y + 2 * DPR, 4 * DPR, h - 4 * DPR, 2 * DPR); g.fill(); g.stroke(); }
    if (vw < R.w) { var w = Math.max(24 * DPR, W * vw / R.w), x = clamp((view.x - vw / 2 - R.x) / (R.w - vw), 0, 1) * (W - w); g.beginPath(); rr(g, x + 2 * DPR, HH - 7 * DPR, w - 4 * DPR, 4 * DPR, 2 * DPR); g.fill(); g.stroke(); }
    g.restore();
  }
  /* what lies under the finger, larger, in a corner away from it */
  function loupe(g, L, D, W, HH) {
    var r = 50 * DPR, m = 10 * DPR, sx = L[0] * D.sx + D.ox, sy = L[1] * D.sy + D.oy, left = !(sx < W / 2 && sy < HH / 2 + r), x = left ? m + r : W - m - r, y = m + r + 13 * DPR, k = Math.max(D.sx * 2.4, 1.2 * DPR), V = { sx: k, sy: k, ox: x - L[0] * k, oy: y - L[1] * k };
    if (r * 2.4 > W || y + r > HH) return;
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#20242c'; g.fill(); g.clip(); picTo(g, V, E, P.work); if (tab === 'write') E.marks.forEach(function (q) { if (q.txt !== '') drawMark(g, q, V, E); });
    if (framing()) { var c = E.crop; line2(g, DPR * 1.5, 1, function () { g.rect(c.x * k + V.ox, c.y * k + V.oy, c.w * k, c.h * k); }); } else line2(g, DPR, 0.9, function () { g.moveTo(x - 9 * DPR, y); g.lineTo(x + 9 * DPR, y); g.moveTo(x, y - 9 * DPR); g.lineTo(x, y + 9 * DPR); });
    g.restore(); g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = 3 * DPR; g.strokeStyle = '#ffffff'; g.stroke(); g.lineWidth = DPR; g.strokeStyle = 'rgba(0,0,0,.6)'; g.stroke();
  }

  /* ================================================================ fingers, mouse, keys on the picture */
  var ptr = {}, count = 0, G0 = null, slide = 0;
  function posOf(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * CW / r.width, (e.clientY - r.top) * CH / r.height]; }
  function hitFrame(p) {
    var V = VV(), c = E.crop, x = c.x * V.sx + V.ox, y = c.y * V.sy + V.oy, w = c.w * V.sx, h = c.h * V.sy, best = '', d = 1e9, r = ratioOf(E);
    var inn = Math.min(30, w / 3, h / 3), near = function (a, b) { return a < 0 ? -a <= 30 : a <= b; };
    [['nw', p[0] - x, p[1] - y], ['ne', x + w - p[0], p[1] - y], ['sw', p[0] - x, y + h - p[1]], ['se', x + w - p[0], y + h - p[1]]].forEach(function (q) { if (near(q[1], inn) && near(q[2], inn) && hyp(q[1], q[2]) < d) { d = hyp(q[1], q[2]); best = q[0]; } });
    if (best) return best; var ix = p[0] > x && p[0] < x + w, iy = p[1] > y && p[1] < y + h, il = Math.min(18, w / 4), it = Math.min(18, h / 4);
    if (!r) { if (iy && near(p[0] - x, il)) return 'w'; if (iy && near(x + w - p[0], il)) return 'e'; if (ix && near(p[1] - y, it)) return 'n'; if (ix && near(y + h - p[1], it)) return 's'; }
    return ix && iy ? 'move' : '';
  }
  function toLine(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, u = l ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l, 0, 1) : 0; return hyp(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); }
  function hitMark(p) {
    var V = VV(), G = geo(E), i, m, q, b, w, j, scr = function (v) { return [v[0] * V.sx + V.ox, v[1] * V.sy + V.oy]; }, inside = function (b, o) { return p[0] >= b.x * V.sx + V.ox - o && p[0] <= (b.x + b.w) * V.sx + V.ox + o && p[1] >= b.y * V.sy + V.oy - o && p[1] <= (b.y + b.h) * V.sy + V.oy + o; };
    for (i = E.marks.length - 1; i >= 0; i--) {
      m = E.marks[i]; q = pts(m, G).map(scr); b = bounds(m, G);
      if (m.k === 'text' || m.k === 'num' || m.k === 'cover' || (m.k === 'box' && m.id === sel)) { if (inside(b, 8)) return m; continue; }
      w = 14 + (m.k === 'box' ? lineW(m) * V.sx / 2 : lineW(m) * V.sx / 2); if (m.k === 'box') q.push(q[0]);
      for (j = 0; j < q.length - 1; j++) if (toLine(p, q[j], q[j + 1]) <= w) return m; if (q.length === 1 && hyp(p[0] - q[0][0], p[1] - q[0][1]) <= w) return m;
    }
    return null;
  }
  function hitHandle(p) { var m = sel && mark(sel); if (!m) return -1; var V = VV(), best = -1, d = 26; handlesOf(m, geo(E)).forEach(function (q, i) { var a = hyp(q[0] * V.sx + V.ox - p[0], q[1] * V.sy + V.oy - p[1]); if (a < d) { d = a; best = i; } }); return best; }
  function moved(m, dx, dy, G) { var a = G.I[0] * dx + G.I[2] * dy, b = G.I[1] * dx + G.I[3] * dy; return m.p.map(function (v, i) { return v + (i % 2 ? b : a); }); }
  function rectP(a, b, G) { var x0 = rint(Math.min(a[0], b[0])), y0 = rint(Math.min(a[1], b[1])), x1 = Math.max(x0 + 1, rint(Math.max(a[0], b[0]))), y1 = Math.max(y0 + 1, rint(Math.max(a[1], b[1]))); return [].concat(ap(G.I, x0, y0), ap(G.I, x1, y0), ap(G.I, x1, y1), ap(G.I, x0, y1)); }
  function inCrop(q) { var c = E.crop; return [clamp(q[0], c.x, c.x + c.w), clamp(q[1], c.y, c.y + c.h)]; }

  cv.addEventListener('pointerdown', function (ev) {
    if (!P || app.dataset.busy === '1' || (ev.pointerType === 'mouse' && ev.button > 1)) return;
    var p = posOf(ev); ptr[ev.pointerId] = p; count = Object.keys(ptr).length; try { cv.setPointerCapture(ev.pointerId); } catch (e) { }
    if (document.activeElement !== cv && !(tab === 'write' && document.activeElement === $('#mText'))) cv.focus({ preventScroll: true });
    if (count === 2) { stopSlide(); if (G0 && G0.E0) { E = G0.E0; sel = G0.sel0; } live = null; var k = Object.keys(ptr); G0 = { k: 'pinch', ids: k, d: hyp(ptr[k[0]][0] - ptr[k[1]][0], ptr[k[0]][1] - ptr[k[1]][1]), c: [(ptr[k[0]][0] + ptr[k[1]][0]) / 2, (ptr[k[0]][1] + ptr[k[1]][1]) / 2] }; syncUi(); draw(); return; }
    if (count > 2) return;
    var V = VV(), q = toT(p, V), touch = ev.pointerType !== 'mouse', h, m; G0 = { k: 'pan', p0: p, p: p, q0: q, x0: view.x, y0: view.y, E0: E, sel0: sel, touch: touch, moved: false };
    if (ev.button === 1) return;
    if (framing()) { h = hitFrame(p); if (h === 'move') { if (!isWhole(E, geo(E))) { G0.k = 'frame'; G0.at = h; } } else if (h) { G0.k = 'frame'; G0.at = h; live = { grid: true }; frameLoupe(); draw(); } }
    else if (tab === 'write') {
      if (tool === 'pen') { G0.k = 'pen'; G0.pen = [q]; return; }
      h = hitHandle(p); if (h >= 0) { G0.k = 'handle'; G0.i = h; G0.m0 = mark(sel); markLoupe(q); draw(); return; }
      m = hitMark(p); if (m) { if (sel !== m.id) { leaveMark(); if (!mark(m.id)) return; sel = m.id; tool = m.k; fresh = 0; G0.picked = true; G0.E0 = E; syncUi(); } G0.k = 'mark'; G0.m0 = mark(m.id); G0.b0 = bounds(m, geo(E)); draw(); return; }
      if (tool === 'arrow' || tool === 'box' || tool === 'cover' || tool === 'hl') G0.k = 'new'; else G0.k = 'tap';
    }
  });
  function frameLoupe() { if (!G0 || !G0.touch || !live) return; var c = E.crop, a = G0.at; live.loupe = [a.indexOf('w') >= 0 ? c.x : a.indexOf('e') >= 0 ? c.x + c.w : c.x + c.w / 2, a.indexOf('n') >= 0 ? c.y : a.indexOf('s') >= 0 ? c.y + c.h : c.y + c.h / 2]; if (a.length < 2) live.loupe = null; }
  function markLoupe(q) { live = { loupe: G0.touch ? q : null }; }
  function dragTo(p) {
    var V = VV(), q = toT(p, V), g = G0, G = geo(E), dx = q[0] - g.q0[0], dy = q[1] - g.q0[1], m, a, b, c;
    if (g.k === 'pan' || g.k === 'tap') { view.x = g.x0 - (p[0] - g.p0[0]) / V.sx; view.y = g.y0 - (p[1] - g.p0[1]) / V.sy; }
    else if (g.k === 'frame') {
      c = g.E0.crop; if (g.at === 'move') c = place({ x: c.x + dx, y: c.y + dy, w: c.w, h: c.h }, G); else c = pull(c, g.at, dx, dy, ratioOf(E), G);
      E = put(g.E0, { crop: c, hand: true }); live = { grid: true }; frameLoupe(); numbers();
    } else if (g.k === 'pen') { q = inCrop(q); a = g.pen[g.pen.length - 1]; if (hyp(a[0] - q[0], a[1] - q[1]) * V.sx > 1.6) g.pen.push(q); live = { pen: penMark(g.pen, G) }; }
    else if (g.k === 'mark') { b = g.b0; c = E.crop; dx = clamp(dx, c.x - b.x - b.w * 0.8, c.x + c.w - b.x - b.w * 0.2); dy = clamp(dy, c.y - b.y - b.h * 0.8, c.y + c.h - b.y - b.h * 0.2); E = setMark(sel, { p: moved(g.m0, dx, dy, G) }); fresh = 0; }
    else if (g.k === 'handle') {
      m = g.m0; fresh = 0; a = pts(m, G);
      if (m.k === 'arrow' || m.k === 'hl') { a[g.i] = inCrop([a[g.i][0] + dx, a[g.i][1] + dy]); E = setMark(sel, { p: [].concat(ap(G.I, a[0][0], a[0][1]), ap(G.I, a[1][0], a[1][1])) }); markLoupe(a[g.i]); }
      else if (m.k === 'box' || m.k === 'cover') { b = a[(g.i + 2) % 4]; c = inCrop([a[g.i][0] + dx, a[g.i][1] + dy]); E = setMark(sel, { p: rectP(b, c, G) }); markLoupe(c); }
      else { b = bounds(m, G); c = Math.max(0.15, 1 + (dx / (b.w / 2) + dy / (b.h / 2)) / 2); a = m.k === 'text' ? (2 + m.s * 0.75) : (1.1 + m.s * 0.42); a = m.k === 'text' ? (a * c - 2) / 0.75 : (a * c - 1.1) / 0.42; E = setMark(sel, { s: clamp(rint(a), 1, 20) }); live = null; }
    } else if (g.k === 'new') {
      var k = tool; a = inCrop(g.q0); b = inCrop(q);
      if (!g.id) { if (fresh && mark(fresh) && sel === fresh) { g.id = fresh; } else { leaveMark(); tool = k; m = newMark(k, a); g.id = m.id; E = put(E, { marks: E.marks.concat(m) }); sel = m.id; } fresh = 0; syncUi(); }
      E = setMark(g.id, { p: k === 'box' || k === 'cover' ? rectP(a, b, G) : [].concat(ap(G.I, a[0], a[1]), ap(G.I, b[0], b[1])) }); markLoupe(b);
    }
  }
  /* near the edge of a zoomed picture the view moves along by itself */
  function stopSlide() { if (slide) cancelAnimationFrame(slide); slide = 0; }
  function autoSlide() {
    slide = 0; if (!G0 || !G0.moved || view.z <= 1.01 || !/^(frame|new|handle|mark)$/.test(G0.k)) return;
    var p = G0.p, m = 34, sx = p[0] < m ? p[0] - m : p[0] > CW - m ? p[0] - CW + m : 0, sy = p[1] < m ? p[1] - m : p[1] > CH - m ? p[1] - CH + m : 0; if (!sx && !sy) return;
    var V = VV(), x = view.x, y = view.y; view.x += clamp(sx, -m, m) * 0.3 / V.sx; view.y += clamp(sy, -m, m) * 0.3 / V.sy; VV(); if (Math.abs(view.x - x) + Math.abs(view.y - y) < 1e-6) return; dragTo(p); draw(); slide = requestAnimationFrame(autoSlide);
  }
  cv.addEventListener('pointermove', function (ev) {
    var p = posOf(ev); if (!ptr[ev.pointerId]) { if (P && ev.pointerType === 'mouse') cursor(p); return; }
    ptr[ev.pointerId] = p; if (!G0) return;
    if (G0.k === 'pinch') { var a = ptr[G0.ids[0]], b = ptr[G0.ids[1]]; if (!a || !b) return; var d = hyp(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], V = VV(); view.x -= (c[0] - G0.c[0]) / V.sx; view.y -= (c[1] - G0.c[1]) / V.sy; zoomAt(d / (G0.d || 1), c); G0.d = d; G0.c = c; return; }
    if (count > 1) return; G0.p = p; if (!G0.moved && hyp(p[0] - G0.p0[0], p[1] - G0.p0[1]) < (G0.touch ? 6 : 3)) return; G0.moved = true;
    var L = ev.getCoalescedEvents && G0.k === 'pen' ? ev.getCoalescedEvents() : []; if (L.length > 1) L.forEach(function (q) { dragTo(posOf(q)); }); else dragTo(p);
    draw(); if (!slide) slide = requestAnimationFrame(autoSlide);
  });
  function up(ev, off) {
    if (!ptr[ev.pointerId]) return; delete ptr[ev.pointerId]; count = Object.keys(ptr).length; stopSlide(); var g = G0; if (!g) return;
    if (g.k === 'pinch') { if (!count) { G0 = null; live = null; draw(); } return; }
    G0 = null; live = null;
    if (off) { E = g.E0; sel = g.sel0; syncUi(); draw(); return; }
    var G = geo(E);
    if (g.k === 'pen') { var m = penMark(g.pen, G); m.id = ids++; commit(put(E, { marks: E.marks.concat(m) }), ''); return; }
    if (g.moved) {
      if (g.k === 'frame') { if (JSON.stringify(E.crop) !== JSON.stringify(g.E0.crop)) commit(E, ''); else { E = g.E0; draw(); } }
      else if (g.k === 'mark' || g.k === 'handle' || g.k === 'new') { var x = mark(sel); if (x && x.txt === '') draw(); else commit(E, ''); }
      else draw(); return;
    }
    if (tab === 'write' && (g.k === 'tap' || g.k === 'new')) {
      if (tool === 'num') { if (fresh && mark(fresh)) { var o = pts(mark(fresh), G)[0]; E = setMark(fresh, { p: moved(mark(fresh), g.q0[0] - o[0], g.q0[1] - o[1], G) }); fresh = 0; commit(E, ''); } else { var n = newMark('num', inCrop(g.q0)); sel = n.id; commit(put(E, { marks: E.marks.concat(n) }), ''); } }
      else if (sel) { leaveMark(); syncUi(); draw(); }
      else draw(); return;
    }
    draw();
  }
  cv.addEventListener('pointerup', function (e) { up(e); }); cv.addEventListener('pointercancel', function (e) { up(e, true); });
  cv.addEventListener('contextmenu', function (e) { if (COARSE) e.preventDefault(); });
  function cursor(p) {
    var c = 'default'; if (framing()) { var h = hitFrame(p); c = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', move: isWhole(E, geo(E)) ? (view.z > 1.01 ? 'grab' : 'default') : 'move' }[h] || (view.z > 1.01 ? 'grab' : 'default'); }
    else if (tab === 'write') c = tool === 'pen' ? 'crosshair' : hitHandle(p) >= 0 ? 'pointer' : hitMark(p) ? 'move' : tool && tool !== 'text' ? 'crosshair' : view.z > 1.01 ? 'grab' : 'default'; else if (view.z > 1.01) c = 'grab'; cv.style.cursor = c;
  }
  cv.addEventListener('wheel', function (ev) {
    if (!P || G0) return; var p = posOf(ev), f = ev.deltaMode === 1 ? 18 : 1;
    if (ev.ctrlKey || ev.metaKey) { ev.preventDefault(); zoomAt(Math.exp(-ev.deltaY * f * 0.0022), p); return; }
    if (view.z <= 1.01) return; var V = VV(), y = view.y, x = view.x; view.y += (ev.shiftKey ? 0 : ev.deltaY) * f / V.sy; view.x += (ev.shiftKey ? ev.deltaY : ev.deltaX) * f / V.sx; VV(); if (Math.abs(view.y - y) + Math.abs(view.x - x) > 1e-6) { ev.preventDefault(); draw(); }
  }, { passive: false });
  cv.addEventListener('keydown', function (ev) {
    if (!P || ev.ctrlKey || ev.metaKey || ev.altKey) return; var k = ev.key, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], V = VV(), n = Math.max(1, rint(5 / V.sx)), G = geo(E), m;
    if (k === '+' || k === '=') { ev.preventDefault(); zoomAt(1.4); return; } if (k === '-') { ev.preventDefault(); zoomAt(1 / 1.4); return; }
    if (tab === 'write' && sel && (m = mark(sel))) {
      if (k === 'Delete' || k === 'Backspace') { ev.preventDefault(); removeMark(); return; } if (k === 'Escape' || k === 'Enter') { ev.preventDefault(); leaveMark(); syncUi(); draw(); return; }
      if (!d) return; ev.preventDefault(); fresh = 0;
      if (ev.shiftKey) { var a = pts(m, G); if (a.length === 2) { a[1] = inCrop([a[1][0] + d[0] * n, a[1][1] + d[1] * n]); commit(setMark(sel, { p: [].concat(ap(G.I, a[0][0], a[0][1]), ap(G.I, a[1][0], a[1][1])) }), 'nudge'); } else if (a.length === 4) { var b = bounds(m, G); commit(setMark(sel, { p: rectP([b.x, b.y], inCrop([Math.max(b.x + 4, b.x + b.w + d[0] * n), Math.max(b.y + 4, b.y + b.h + d[1] * n)]), G) }), 'nudge'); } else commit(setMark(sel, { s: clamp(m.s + (d[0] - d[1] > 0 ? 1 : -1), 1, 20) }), 'nudge'); }
      else shift(m, d[0] * n, d[1] * n, 'nudge'); seek(); return;
    }
    if (d && framing()) { ev.preventDefault(); var c = E.crop, r = ratioOf(E); c = ev.shiftKey ? (r ? pull(c, 'se', (d[0] + d[1]) * n, (d[0] + d[1]) * n / r, r, G) : pull(c, 'se', d[0] * n, d[1] * n, 0, G)) : place({ x: c.x + d[0] * n, y: c.y + d[1] * n, w: c.w, h: c.h }, G); if (JSON.stringify(c) !== JSON.stringify(E.crop)) commit(put(E, { crop: c, hand: true }), 'nudge'); seek(); }
    else if (d && view.z > 1.01) { ev.preventDefault(); view.x += d[0] * 40 / V.sx; view.y += d[1] * 40 / V.sy; draw(); }
  });
  $('#zIn').addEventListener('click', function () { zoomAt(1.5); syncZoom(); }); $('#zOut').addEventListener('click', function () { zoomAt(1 / 1.5); syncZoom(); });
  function syncZoom() { if (P) $('#zOut').disabled = view.z <= 1.001; }

  /* ================================================================ making and changing marks */
  function unit() { return Math.max(1, Math.min(E.crop.w, E.crop.h) / 100); }
  function newMark(k, q) {
    var G = geo(E), L = LOOK[k], a = ap(G.I, q[0], q[1]), m = { id: ids++, k: k, p: a, c: L.c, s: L.s, u: unit() }; if (k === 'text') { m.txt = ''; m.plate = L.plate; m.mw = E.crop.w * 0.92; } return m;
  }
  function penMark(list, G) { var p = []; list.forEach(function (q) { var a = ap(G.I, q[0], q[1]); p.push(a[0], a[1]); }); return { id: 0, k: 'pen', p: p, c: LOOK.pen.c, s: LOOK.pen.s, u: unit() }; }
  /* a tool is pressed: its mark appears in the middle of what is seen */
  function addMark(k) {
    if (fresh && mark(fresh) && at > 0 && E === hist[at]) { hist = hist.slice(0, at); at--; E = hist[at]; lastKey = ''; fresh = 0; sel = 0; }            /* the mark of the button pressed before was not used */
    leaveMark(); tool = k; if (k === 'pen') { syncUi(); draw(); return; }
    var G = geo(E), V = VV(), c = E.crop, a = toT([0, 0], V), b = toT([CW, CH], V), x0 = Math.max(a[0], c.x), x1 = Math.min(b[0], c.x + c.w), y0 = Math.max(a[1], c.y), y1 = Math.min(b[1], c.y + c.h), L = Math.min(x1 - x0, y1 - y0), n = E.marks.filter(function (m) { return m.k === k; }).length % 5;
    var q = [(x0 + x1) / 2 + n * L * 0.05, (y0 + y1) / 2 + n * L * 0.05], m = newMark(k, q), at2 = function (w, h) { return [[q[0] - w * L, q[1] - h * L], [q[0] + w * L, q[1] + h * L]]; }, r;
    if (k === 'arrow') { r = at2(0.16, -0.16); m.p = [].concat(ap(G.I, r[0][0], r[0][1]), ap(G.I, r[1][0], r[1][1])); } else if (k === 'hl') { r = at2(0.24, 0); m.p = [].concat(ap(G.I, r[0][0], r[0][1]), ap(G.I, r[1][0], r[1][1])); } else if (k === 'box' || k === 'cover') { r = at2(0.22, 0.13); m.p = rectP(r[0], r[1], G); }
    E = put(E, { marks: E.marks.concat(m) }); sel = fresh = m.id;
    if (k === 'text') { fresh = 0; syncUi(); draw(); $('#mText').focus(); } else commit(E, '');
  }
  /* the mark is finished; an empty text disappears */
  function leaveMark() { var m = sel && mark(sel); if (m && m.k === 'text' && !m.txt.trim()) { var e = put(E, { marks: E.marks.filter(function (x) { return x !== m; }) }); if (hist[at].marks.some(function (x) { return x.id === m.id; })) commit(e, ''); else E = hist[at]; } sel = 0; fresh = 0; tool = ''; lastKey = ''; }
  function removeMark() { var id = sel; sel = 0; fresh = 0; tool = ''; if (hist[at].marks.some(function (x) { return x.id === id; })) commit(put(E, { marks: E.marks.filter(function (x) { return x.id !== id; }) }), ''); else { E = hist[at]; after(); } cv.focus({ preventScroll: true }); }
  function shift(m, dx, dy, key) { var G = geo(E), b = bounds(m, G), c = E.crop; dx = clamp(dx, c.x - b.x - b.w * 0.8, c.x + c.w - b.x - b.w * 0.2); dy = clamp(dy, c.y - b.y - b.h * 0.8, c.y + c.h - b.y - b.h * 0.2); var e = setMark(m.id, { p: moved(m, dx, dy, G) }); if (m.txt === '') { E = e; draw(); } else commit(e, key); }
  $$('#kinds [data-k]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-k'); if (k === 'pen' && tool === 'pen') { tool = ''; syncUi(); return; } addMark(k); }); });
  $('#mDone').addEventListener('click', function () { leaveMark(); syncUi(); draw(); $('#kinds button').focus({ preventScroll: true }); });
  $('#mDel').addEventListener('click', removeMark);
  $('#mText').addEventListener('input', function () { var m = mark(sel), v = this.value; if (!m || m.k !== 'text') return; grow(); var was = m.txt; E = setMark(sel, { txt: v }); if (v !== '' || was !== '') commit(E, 'text' + sel + '!'); needFonts(v); });
  function grow() { var a = $('#mText'); a.style.height = 'auto'; a.style.height = Math.min(120, Math.max(46, a.scrollHeight + 2)) + 'px'; }
  $('#mSize').addEventListener('input', function () { var v = +this.value, k = tool; if (LOOK[k]) { LOOK[k].s = v; keep(); } if (sel && mark(sel)) { fresh = 0; var e = setMark(sel, { s: v }); if (mark(sel).txt === '') { E = e; draw(); } else commit(e, slideKey('size' + sel)); } });
  $('#mPlate').addEventListener('click', function () { var m = mark(sel); if (!m) return; LOOK.text.plate = !m.plate; keep(); var e = setMark(sel, { plate: !m.plate }); if (m.txt === '') { E = e; after(); } else commit(e, ''); });
  $('#mTurn').addEventListener('click', function () { var m = mark(sel); if (!m || m.p.length !== 4) return; fresh = 0; var G = geo(E), a = pts(m, G), x = (a[0][0] + a[1][0]) / 2, y = (a[0][1] + a[1][1]) / 2, c = Math.SQRT1_2, r = a.map(function (p) { return [x + (p[0] - x) * c - (p[1] - y) * c, y + (p[0] - x) * c + (p[1] - y) * c]; }); commit(setMark(sel, { p: [].concat(ap(G.I, r[0][0], r[0][1]), ap(G.I, r[1][0], r[1][1])) }), ''); });
  COLS.forEach(function (c) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'pe-dot'; b.dataset.c = c[1]; b.setAttribute('data-i18n-aria-label', COLKEY[c[0]]); b.setAttribute('data-i18n-title', COLKEY[c[0]]); var i = document.createElement('i'); i.style.background = c[1]; b.appendChild(i); $('#dots').appendChild(b);
    b.addEventListener('click', function () { if (LOOK[tool]) { LOOK[tool].c = c[1]; keep(); } var m = sel && mark(sel); if (m) { fresh = 0; var e = setMark(sel, { c: c[1] }); if (m.txt === '') { E = e; after(); } else commit(e, ''); } else syncUi(); });
  });
  ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br'].forEach(function (k, i) {
    var b = document.createElement('button'); b.type = 'button'; b.dataset.pos = k; b.setAttribute('data-i18n-aria-label', 'pos_' + k); b.setAttribute('data-i18n-title', 'pos_' + k); b.appendChild(document.createElement('i')); $('#nine').appendChild(b);
    b.addEventListener('click', function () { var m = mark(sel); if (!m) return; fresh = 0; var G = geo(E), q = bounds(m, G), c = E.crop, g = Math.min(c.w, c.h) * 0.03, X = [c.x + g, c.x + (c.w - q.w) / 2, c.x + c.w - g - q.w][i % 3], Y = [c.y + g, c.y + (c.h - q.h) / 2, c.y + c.h - g - q.h][Math.floor(i / 3)]; var e = setMark(sel, { p: moved(m, rint(X - q.x), rint(Y - q.y), G) }); if (m.txt === '') { E = e; draw(); } else { commit(e, ''); seek(); } });
  });
  $('#posBtn').addEventListener('click', function () { var on = $('#posBox').hidden; show('#posBox', on); this.setAttribute('aria-expanded', on); numbers(); layout(); if (on) $('#posBox').scrollIntoView({ block: 'nearest' }); });
  ['mW', 'mH'].forEach(function (id) { $('#' + id).addEventListener('input', function () { var m = mark(sel), v = Math.floor(+this.value); if (!m || !(v >= 1)) return; fresh = 0; var G = geo(E), b = bounds(m, G), c = E.crop, w = id === 'mW' ? Math.min(v, c.w) : b.w, h = id === 'mH' ? Math.min(v, c.h) : b.h, x = clamp(b.x, c.x, c.x + c.w - w), y = clamp(b.y, c.y, c.y + c.h - h); if (b.x < c.x || b.y < c.y) { x = b.x; y = b.y; } commit(setMark(sel, { p: rectP([x, y], [x + w, y + h], G) }), id + sel + '!'); }); $('#' + id).addEventListener('change', function () { lastKey = ''; numbers(true); }); });

  /* ================================================================ the five parts and their controls */
  function setTab(k) {
    if (tab === 'write' && k !== 'write') { leaveMark(); } if (P && E !== hist[at]) E = hist[at];
    tab = startWith = k; app.dataset.tab = k; before = false; $$('#panel > [data-p]').forEach(function (d) { d.hidden = d.getAttribute('data-p') !== k; }); $('#panel').scrollTop = 0;
    if (P) { syncUi(); layout(); fit(); draw(); syncZoom(); }
  }
  $$('#tools [data-go]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-go'); part.leave(k); setTab(k); }); });
  function shape(e, v) {
    var G = geo(e), x = put(e, { ar: v }); if (v === 'size') x.size = e.size || { w: e.crop.w, h: e.crop.h }; if (v === 'free') return x; x.crop = reshape(x, G, ratioOf(x)); return x;
  }
  $$('#shapes [data-v]').forEach(function (b) { b.addEventListener('click', function () { change(shape(E, b.getAttribute('data-v'))); fit(); draw(); syncZoom(); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (E.ar === 'size' && !COARSE) $('#sW').select(); }); });
  $('#whole').addEventListener('click', function () { var G = geo(E); change(put(E, { ar: 'free', hand: false, crop: { x: 0, y: 0, w: G.w, h: G.h } })); fit(); draw(); syncZoom(); });
  $('#numsBtn').addEventListener('click', function () { var on = $('#numsBox').hidden; show('#numsBox', on); this.setAttribute('aria-expanded', on); numbers(); layout(); if (on) $('#numsBox').scrollIntoView({ block: 'nearest' }); });
  /* number fields: they work while typing, from the state the field was entered with, so that "1" on the way to "1200" spoils nothing */
  var numBase = null;
  ['nX', 'nY', 'nW', 'nH', 'sW', 'sH'].forEach(function (id) {
    var i = $('#' + id); i.addEventListener('focus', function () { numBase = E; }); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } });
    i.addEventListener('input', function () {
      var v = Math.floor(+i.value); if (i.value === '' || !(v >= (id === 'nX' || id === 'nY' ? 0 : 1))) return; var B = numBase && numBase.rot === E.rot ? numBase : E, G = geo(E), c = put(B.crop, {}), r = ratioOf(B), e;
      if (id[0] === 's') { var z = put(E.size || { w: 1, h: 1 }, {}); z[id === 'sW' ? 'w' : 'h'] = Math.min(v, H.maxSide); e = put(B, { ar: 'size', size: z }); e.crop = reshape(e, G, z.w / z.h); commit(e, id + '!'); return; }
      if (id === 'nX') c.x = Math.min(v, G.w - c.w); else if (id === 'nY') c.y = Math.min(v, G.h - c.h);
      else if (id === 'nW') { c.w = Math.min(v, G.w); if (r) { c.h = Math.max(1, rint(c.w / r)); if (c.h > G.h) { c.h = G.h; c.w = rint(G.h * r); } } } else { c.h = Math.min(v, G.h); if (r) { c.w = Math.max(1, rint(c.h * r)); if (c.w > G.w) { c.w = G.w; c.h = rint(G.w / r); } } }
      commit(put(E, { crop: place(c, G), hand: true }), id + '!'); seek();
    });
    i.addEventListener('change', function () { lastKey = ''; numbers(true); }); i.addEventListener('blur', function () { numbers(true); });
  });
  ['tLeft', 'tRight', 'tH', 'tV'].forEach(function (id) { $('#' + id).addEventListener('click', function () { commit(STEP[{ tLeft: 'left', tRight: 'right', tH: 'h', tV: 'v' }[id]](E), ''); fit(); draw(); }); });
  /* one pull at a slider is one step, however long it takes; with the keyboard, presses in quick succession are one step */
  var grabbed = false, grabs = 0; document.addEventListener('pointerdown', function (e) { grabbed = !!(e.target && e.target.type === 'range'); if (grabbed) grabs++; }, true); ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function () { setTimeout(function () { grabbed = false; }, 0); }, true); });
  function slideKey(id) { return id + grabs + (grabbed ? '!' : ''); }
  var fineBase = null, fineT = 0;
  $('#fine').addEventListener('input', function () {
    var v = +this.value; if (!fineBase || E !== fineBase.now || (grabbed ? fineBase.grab !== grabs : Date.now() - fineT > 1200)) fineBase = { e: E, grab: grabs }; fineT = Date.now();
    var e = v === fineBase.e.fine ? put(fineBase.e, {}) : straighten(fineBase.e, v); live = { fine: true }; commit(e, slideKey('fine')); fineBase.now = E; fit(); clearTimeout(fineBase.t); fineBase.t = setTimeout(function () { live = null; draw(); }, 700);
  });
  $$('#panel [data-l]').forEach(function (i) { i.addEventListener('input', function () { var c = {}, v = +i.value; c[i.getAttribute('data-l')] = Math.abs(v) < 3 && COARSE ? 0 : v; commit(put(E, c), slideKey(i.id)); }); });
  $('#bw').addEventListener('click', function () { commit(put(E, { bw: !E.bw }), ''); });
  $('#lReset').addEventListener('click', function () { if (E.light || E.con || E.warm || E.bw) commit(put(E, { light: 0, con: 0, warm: 0, bw: false }), ''); });
  function hold(on) { if (before !== on) { before = on; draw(); } }
  $('#hold').addEventListener('pointerdown', function (e) { try { this.setPointerCapture(e.pointerId); } catch (x) { } hold(true); });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(function (n) { $('#hold').addEventListener(n, function () { hold(false); }); });
  $('#hold').addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(true); } }); $('#hold').addEventListener('keyup', function () { hold(false); }); $('#hold').addEventListener('contextmenu', function (e) { e.preventDefault(); });
  function setCut(k, d) { var o = k === 'cx' ? 'cy' : 'cx', v = S[k] + d; if (v < 1 || v > 9) return; S[k] = v; while (S.cx * S.cy > 9) S[o]--; if (S.cx * S.cy < 2) S[o] = 2; keep(); syncUi(); draw(); }
  $('#cxM').addEventListener('click', function () { setCut('cx', -1); }); $('#cxP').addEventListener('click', function () { setCut('cx', 1); }); $('#cyM').addEventListener('click', function () { setCut('cy', -1); }); $('#cyP').addEventListener('click', function () { setCut('cy', 1); });
  $('#undo').addEventListener('click', function () { go(-1); }); $('#redo').addEventListener('click', function () { go(1); });
  document.addEventListener('keydown', function (e) {
    if (!P || $('#dlg').open || !(e.ctrlKey || e.metaKey) || e.altKey) return; var f = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range', k = e.key.toLowerCase();
    if (f) return; if (k === 'z') { e.preventDefault(); go(e.shiftKey ? 1 : -1); } else if (k === 'y') { e.preventDefault(); go(1); }
  });

  function val(id, v, force) { var i = $('#' + id); if ((force || document.activeElement !== i) && i.value !== String(v)) i.value = v; }
  function numbers(force) {
    if (!P) return; var c = E.crop, o = outSize(E), m = sel && mark(sel); $('#dims').textContent = px(o.w, o.h);
    val('nX', c.x, force); val('nY', c.y, force); val('nW', c.w, force); val('nH', c.h, force); if (E.size) { val('sW', E.size.w, force); val('sH', E.size.h, force); }
    show('#softer', E.ar === 'size' && !!E.size && E.size.w > c.w * 1.02);
    if (m && (m.k === 'box' || m.k === 'cover')) { var b = bounds(m, geo(E)); val('mW', rint(b.w), force); val('mH', rint(b.h), force); }
  }
  function syncUi() {
    if (!P) return; $('#undo').disabled = at === 0 && E === hist[at]; $('#redo').disabled = at >= hist.length - 1; app.dataset.steps = at;
    $$('#tools [data-go]').forEach(function (b) { press(b, b.getAttribute('data-go') === tab); });
    $$('#shapes [data-v]').forEach(function (b) { var v = b.getAttribute('data-v'); if (v === '4:5' || v === '5:4') { v = E.ar === '5:4' ? '5:4' : '4:5'; b.setAttribute('data-v', v); if (b.textContent !== v) b.textContent = v; } press(b, v === E.ar); });
    show('#sizeBox', E.ar === 'size'); numbers();
    val('fine', E.fine, true); $('#fineOut').textContent = (E.fine > 0 ? '+' : E.fine < 0 ? '−' : '') + Math.abs(E.fine) + '°';
    $$('#panel [data-l]').forEach(function (i) { var v = E[i.getAttribute('data-l')]; val(i.id, v, true); i.parentNode.querySelector('output').textContent = (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); });
    press($('#bw'), E.bw); $('#lWarm').disabled = E.bw; $('#lReset').disabled = !(E.light || E.con || E.warm || E.bw); $('#hold').disabled = $('#lReset').disabled;
    /* marks */
    var m = sel ? mark(sel) : null, k = m ? m.k : tool, L = m || LOOK[k]; show('#props', !!k); show('#kinds', !k || window.innerWidth >= 900); $$('#kinds [data-k]').forEach(function (b) { press(b, b.getAttribute('data-k') === k); });
    if (k) {
      show('#textRow', k === 'text'); if (m && k === 'text') { var a = $('#mText'); if (a.value !== m.txt) a.value = m.txt; grow(); }
      $$('#dots .pe-dot').forEach(function (b) { press(b, b.dataset.c === L.c); }); show('#mSizeRow', k !== 'cover'); val('mSize', L.s, true); press($('#mPlate'), !!L.plate); show('#mTurn', k === 'arrow' || k === 'hl'); show('#mDel', !!m); show('#posBtn', !!m && k !== 'pen'); show('#markWH', k === 'box' || k === 'cover'); if (!m || k === 'pen') { show('#posBox', false); $('#posBtn').setAttribute('aria-expanded', 'false'); }
    }
    var h = $('#hint'), key = !k ? 'hint_pick' : k === 'pen' ? 'hint_pen' : k === 'num' ? 'hint_num' : k === 'cover' ? 'hint_cover' : k === 'text' ? '' : 'hint_more'; h.dataset.k = key; h.textContent = key ? t(key) + (key === 'hint_cover' ? ' ' : '') : ''; h.hidden = !key;
    if (key === 'hint_cover') { var l = document.createElement('a'); l.href = '../face-blur/'; l.target = '_blank'; l.rel = 'noopener'; l.textContent = t('link_faces'); h.appendChild(l); }
    /* parts */
    $('#cx').textContent = S.cx; $('#cy').textContent = S.cy; $('#cxM').disabled = S.cx === 1; $('#cyM').disabled = S.cy === 1; $('#cxP').disabled = S.cx === 9; $('#cyP').disabled = S.cy === 9;
    [['cxM', 'cut_x', '−'], ['cxP', 'cut_x', '+'], ['cyM', 'cut_y', '−'], ['cyP', 'cut_y', '+']].forEach(function (q) { $('#' + q[0]).setAttribute('aria-label', t(q[1]) + ' ' + q[2]); });
    var w = parts(), ok = w.w >= 1 && w.h >= 1; $('#cutLine').textContent = ok ? t('cut_line', { n: w.n, s: px(w.w, w.h) }) : ''; $('#cutSave').textContent = t('cut_save', { n: w.n }); $('#cutSave').disabled = !ok; syncZoom();
  }

  /* ================================================================ saving */
  function outSize(e, k) {
    var w = e.ar === 'size' && e.size ? e.size.w : e.crop.w, h = e.ar === 'size' && e.size ? e.size.h : e.crop.h, q = Math.min(1, Math.sqrt(H.maxArea / (w * h)), H.maxSide / Math.max(w, h));
    if (q < 1) q *= 0.9995; q *= k || 1; return { w: Math.max(1, q < 1 ? Math.floor(w * q) : w), h: Math.max(1, q < 1 ? Math.floor(h * q) : h), less: q < 1, W: w, H: h };
  }
  /* the finished picture on a canvas of its own. "stop()" says whether it is still wanted */
  function render(e, k, stop) {
    var o = outSize(e, k), c = e.crop, V = { sx: o.w / c.w, sy: o.h / c.h, ox: 0, oy: 0 }, out = null, full = null; V.ox = -c.x * V.sx; V.oy = -c.y * V.sy;
    var enough = P.work[0].k === 1 || P.work[0].k >= Math.max(V.sx, V.sy) * 0.999, photo = P;
    return Promise.all(e.marks.map(function (m) { return m.k === 'text' ? needFonts(m.txt) : null; })).then(function () { return enough ? null : H.decodeImg(photo.blob); }).then(function (d) {
      full = d; if (stop()) throw new Error('stop'); out = mk(o.w, o.h, true); var list = P.work; if (d) list = [{ c: d.src, k: 1 }]; if (d) { d.src.width = d.w; d.src.height = d.h; }
      picTo(out.g, V, e, list); if (d) d.close(); full = null; return pause();
    }).then(function () {
      var T = tables(e), y = 0, step = Math.max(16, Math.floor(1.5e6 / o.w)); if (!T) return null;
      return (function next() { if (stop()) throw new Error('stop'); tint(out.g, 0, y, o.w, Math.min(step, o.h - y), T); y += step; return y < o.h ? pause().then(next) : null; })();
    }).then(function () {
      if (stop()) throw new Error('stop'); e.marks.forEach(function (m) { if (m.txt !== '') drawMark(out.g, m, V, e); });
      if (e.ar === 'circle') { out.g.globalCompositeOperation = 'destination-in'; out.g.fillStyle = '#000'; out.g.beginPath(); out.g.ellipse(o.w / 2, o.h / 2, o.w / 2, o.h / 2, 0, 0, 7); out.g.fill(); out.g.globalCompositeOperation = 'source-over'; }
      return { c: out, o: o, white: false };
    }).catch(function (x) { if (full) full.close(); free(out); throw x; });
  }
  var MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
  function encode(c, f) { return new Promise(function (r, j) { c.toBlob(function (b) { b && b.size && b.type === MIME[f] ? r(b) : j(new Error('encode')); }, MIME[f], f === 'png' ? undefined : 0.92); }); }
  function white(q) { if (q.white) return; var g = q.c.g; g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, q.c.width, q.c.height); g.globalCompositeOperation = 'source-over'; q.white = true; }
  function clear(e) { return e.ar === 'circle' || P.alpha; }
  /* at most 60 signs, and no half sign at the end */
  function baseName() { var n = (P.name || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim(); var l = Array.from(n); if (l.length > 60) n = l.slice(0, 60).join('').replace(/[\s\u200c\u200d\p{M}]+$/u, ''); return (n || (P.sample ? 'sample' : 'photo')) + '_edited'; }

  var D = null, webp = false;                      /* D = the open save window: { mode, f, pic, files } */
  (function () { var c = mk(2, 2); try { c.toBlob(function (b) { webp = !!b && b.type === 'image/webp'; show('#fWebp', webp); }, 'image/webp'); } catch (e) { } })();
  function openSave(mode) {
    if (!P || app.dataset.busy === '1') return; if (tab === 'write') { leaveMark(); syncUi(); } if (E !== hist[at]) E = hist[at];
    var png = clear(E) || /png|gif|svg/.test(P.type); D = { mode: mode, f: png ? 'png' : 'jpg', pic: null, files: null, n: 0 }; var d = $('#dlg');
    dlgText(); if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', ''); prepare(); $('#goSave').focus();
  }
  function prepare() {
    var my = ++D.n, me = D, e = E, stop = function () { return D !== me || me.n !== my; }; me.files = null; me.bad = false; me.say = ''; dropPic(); dlgText();
    var make = function (k) {
      return (me.pic && !(me.pic.white && me.f !== 'jpg' && clear(e)) ? Promise.resolve(me.pic) : (free(me.pic && me.pic.c), me.pic = null, render(e, k, stop))).then(function (q) {
        if (stop()) { if (me.pic !== q) free(q.c); throw new Error('stop'); } me.pic = q; if (me.f === 'jpg' && clear(e)) white(q);
        var ext = '.' + me.f, nm = baseName(); if (me.mode !== 'cut') return encode(q.c, me.f).then(function (b) { return [{ name: nm + ext, blob: b }]; });
        var w = Math.floor(q.o.w / S.cx), h = Math.floor(q.o.h / S.cy), x = Math.floor((q.o.w - w * S.cx) / 2), y = Math.floor((q.o.h - h * S.cy) / 2), list = [], i = 0, one = mk(w, h, true); me.pw = w; me.ph = h;
        return (function next() { if (stop()) throw new Error('stop'); one.g.clearRect(0, 0, w, h); one.g.drawImage(q.c, -(x + (i % S.cx) * w), -(y + Math.floor(i / S.cx) * h)); return encode(one, me.f).then(function (b) { list.push({ name: nm + '_' + (i + 1) + ext, blob: b }); return ++i < S.cx * S.cy ? next() : (free(one), list); }); })();
      }).catch(function (x) { if (x.message === 'stop' || k < 0.35) throw x; free(me.pic && me.pic.c); me.pic = null; return pause().then(function () { return make(k * 0.75); }); });         /* too little memory: a smaller picture */
    };
    make(1).then(function (list) { if (stop()) return; me.files = list; if (APPLE && me.mode === 'one') me.url = URL.createObjectURL(list[0].blob); dlgText(); }, function (x) { if (stop() || x.message === 'stop') return; me.bad = true; dlgText(); });
  }
  /* an iPhone does not always offer "Save Image" after Share (WebKit bug 255544): the finished picture is shown too, to hold a finger on it */
  function dropPic() { if (D && D.url) { URL.revokeObjectURL(D.url); D.url = ''; } }
  function shareable() { try { return !!navigator.canShare && !!D && !!D.files && navigator.canShare({ files: asFiles() }); } catch (e) { return false; } }
  function asFiles() { return D.files.map(function (f) { return new File([f.blob], f.name, { type: f.blob.type }); }); }
  function dlgText() {
    if (!D) return; var cut = D.mode === 'cut', ok = !!D.files, o = D.pic ? D.pic.o : outSize(E), n = $('#notes'), notes = [];
    $('#dlgH').textContent = cut ? t('cut_save', { n: S.cx * S.cy }) : t('save_title'); $$('#forms .chip').forEach(function (b) { press(b, b.getAttribute('data-v') === D.f); });
    var sum = ok ? D.files.reduce(function (a, f) { return a + f.blob.size; }, 0) : 0, pw = Math.floor(o.w / S.cx), ph = Math.floor(o.h / S.cy);
    $('#outLine').textContent = D.bad ? t('save_fail') : (cut ? t('cut_line', { n: S.cx * S.cy, s: px(pw, ph) }) : px(o.w, o.h)) + ' · ' + (ok ? sizeText(sum) : t('making')); $('#outLine').classList.toggle('pe-err', !!D.bad); app.dataset.ready = ok ? '1' : D.bad ? 'x' : '0';
    if (D.say) notes.push(t(D.say)); if (D.f === 'jpg' && clear(E)) notes.push(t('note_white')); if (o.less) notes.push(t('note_less', { a: px(o.W, o.H), b: px(o.w, o.h) }));
    if (n.dataset.v !== notes.join('\n')) { n.dataset.v = notes.join('\n'); n.textContent = ''; notes.forEach(function (s, i) { var p = document.createElement('p'); p.textContent = s; if (D.say && !i) p.className = 'pe-err'; n.appendChild(p); }); }          /* said here, not in a toast: that would lie behind this window */
    $('#goSave').disabled = !ok; $('#goSaveTx').textContent = cut ? t('zip_all') : t('save'); show('#goEach', cut); $('#goEach').disabled = !ok; var sh = shareable(); show('#goShare', sh); show('#iosHint', sh && APPLE);
    if (sh && APPLE) { $('#goShare').classList.add('btn-primary'); $('#goSave').classList.remove('btn-primary'); }
    var pic = $('#iosPic'), u = D.url || ''; show('#iosHold', !!u); show('#iosPic', !!u); if ((pic.getAttribute('src') || '') !== u) { if (u) { pic.src = u; pic.alt = D.files[0].name; } else pic.removeAttribute('src'); }
  }
  function closeSave() { var d = $('#dlg'); if (d.close) { if (d.open) d.close(); } else { d.removeAttribute('open'); endSave(); } }
  function endSave() { if (D) { D.n++; dropPic(); $('#iosPic').removeAttribute('src'); free(D.pic && D.pic.c); D = null; } app.dataset.ready = ''; }
  $('#dlg').addEventListener('close', endSave); $('#dlgX').addEventListener('click', closeSave); $('#dlg').addEventListener('click', function (e) { if (e.target === this) { var r = this.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeSave(); } });
  $$('#forms [data-v]').forEach(function (b) { b.addEventListener('click', function () { if (!D || D.f === b.getAttribute('data-v')) return; D.f = b.getAttribute('data-v'); prepare(); }); });
  /* the address of the file lives long enough for a slow phone that asks first where to put it */
  function toDisk(name, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 40000); }
  $('#save').addEventListener('click', function () { openSave('one'); }); $('#cutSave').addEventListener('click', function () { openSave('cut'); });
  $('#goSave').addEventListener('click', function () {
    if (!D || !D.files) return;
    if (D.mode === 'one') { savedE = E; toDisk(D.files[0].name, D.files[0].blob); EDU.toast(t('saved_as', { f: iso(D.files[0].name) }), 4000); closeSave(); return; }
    var nm = baseName() + '.zip', b = this, me = D, e = E; b.disabled = true; makeZip(D.files).then(function (z) { savedE = e; toDisk(nm, z); EDU.toast(t('saved_as', { f: iso(nm) }), 4000); if (D === me) closeSave(); }, function () { b.disabled = false; if (D === me) { me.say = 'zip_failed'; dlgText(); } });
  });
  $('#goEach').addEventListener('click', function () { if (!D || !D.files) return; var l = D.files, i = 0; savedE = E; EDU.toast(t('each_hint'), 5000); (function next() { if (i < l.length) { toDisk(l[i].name, l[i].blob); i++; setTimeout(next, 450); } })(); closeSave(); });
  $('#goShare').addEventListener('click', function () { if (!D || !D.files) return; var e = E, me = D; me.say = ''; dlgText(); navigator.share({ files: asFiles() }).then(function () { savedE = e; if (D === me) closeSave(); }, function (x) { if (x && x.name !== 'AbortError' && D === me) { me.say = 'share_bad'; dlgText(); } }); });

  /* a plain "stored" ZIP (pictures are packed already); names in UTF-8. The writer of the Image Compressor */
  var CRC = (function () { var a = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; a[n] = c >>> 0; } return a; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function makeZip(files) {
    var enc = new TextEncoder(), d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), body = [], central = [], off = 0, size = 0;
    return files.reduce(function (p, f) {
      return p.then(function () { return f.blob.arrayBuffer(); }).then(function (ab) {
        var u = new Uint8Array(ab), crc = crc32(u), nm = enc.encode(f.name), a = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
        a.setUint32(0, 0x04034b50, true); a.setUint16(4, 20, true); a.setUint16(6, 0x0800, true); a.setUint16(10, time, true); a.setUint16(12, date, true); a.setUint32(14, crc, true); a.setUint32(18, u.length, true); a.setUint32(22, u.length, true); a.setUint16(26, nm.length, true); body.push(a.buffer, nm, f.blob);
        c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true); c.setUint32(20, u.length, true); c.setUint32(24, u.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true); central.push(c.buffer, nm);
        off += 30 + nm.length + u.length; size += 46 + nm.length;
      });
    }, Promise.resolve()).then(function () { var z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, size, true); z.setUint32(16, off, true); return new Blob(body.concat(central, [z.buffer]), { type: 'application/zip' }); });
  }

  /* ================================================================ getting a picture in */
  function pick() { $('#fileIn').click(); }
  function take(list) { var f = Array.prototype.filter.call(list || [], function (x) { return /^image\//.test(x.type) || /\.(jpe?g|png|webp|gif|bmp|hei[cf]|avif|svg)$/i.test(x.name || ''); })[0]; if (f) openBlob(f, f.name); else if (list && list.length) { if (P) EDU.toast(t('err_open'), 5000); else say('err_open'); } }
  $('#pick').addEventListener('click', function () { pick(); }); $('#other').addEventListener('click', function () { startWith = tab; pick(); });
  $('#fileIn').addEventListener('change', function () { var l = Array.prototype.slice.call(this.files); this.value = ''; take(l); });
  $$('#ways [data-go]').forEach(function (b) { b.addEventListener('click', function () { startWith = b.getAttribute('data-go'); startCircle = false; pick(); }); });
  $('#sample').addEventListener('click', function () { waiting('loading'); sample().then(function (b) { openBlob(b, ''); }); });
  $('#back').addEventListener('click', function () { var o = prevPhoto; if (o) openBlob(o.blob, o.name, o); });
  $('#paste').addEventListener('click', function () {
    var no = function () { EDU.toast(t('paste_hint'), 5000); }; if (!navigator.clipboard || !navigator.clipboard.read) return no();
    navigator.clipboard.read().then(function (items) { for (var i = 0; i < items.length; i++) { var ty = items[i].types.filter(function (x) { return /^image\//.test(x); })[0]; if (ty) return items[i].getType(ty).then(function (b) { return openBlob(b, 'pasted'); }); } EDU.toast(t('paste_none'), 4000); }).catch(no);
  });
  document.addEventListener('paste', function (e) {
    if ($('#dlg').open) return; var l = [], cd = e.clipboardData; Array.prototype.forEach.call(cd && cd.items || [], function (x) { if (x.kind === 'file' && /^image\//.test(x.type)) { var f = x.getAsFile(); if (f) l.push(f); } }); if (!l.length) return;
    e.preventDefault(); openBlob(l[0], l[0].name && l[0].name !== 'image.png' ? l[0].name : 'pasted');
  });
  var depth = 0, files = function (e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; };
  document.addEventListener('dragenter', function (e) { if (files(e)) { depth++; $('#drop').classList.add('over'); } }); document.addEventListener('dragleave', function () { depth = Math.max(0, depth - 1); if (!depth) $('#drop').classList.remove('over'); });
  document.addEventListener('dragover', function (e) { if (files(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  document.addEventListener('drop', function (e) { if (!files(e)) return; e.preventDefault(); depth = 0; $('#drop').classList.remove('over'); if (!$('#dlg').open) take(e.dataTransfer.files); });
  window.addEventListener('beforeunload', function (e) { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('resize', function () { if (P) syncUi(); });

  /* ================================================================ start */
  function render12() { fontV++; var m = $('#firstMsg').dataset.k; if (m) say(m); if (P) { syncUi(); draw(); } dlgText(); }
  EDU.onLang(render12); EDU.onTheme(draw);
  if (EDU.apply) EDU.apply(document);
  render12();
  var part = EDU.part({ crop: 'crop', circle: 'circle', turn: 'turn', rotate: 'turn', light: 'light', write: 'write', text: 'write', split: 'cut' }, function (k) {
    startWith = k === 'circle' ? 'crop' : k; if (!P) { startCircle = k === 'circle'; return; } setTab(startWith); if (k === 'circle' && E.ar !== 'circle') { commit(shape(E, 'circle'), ''); fit(); syncZoom(); }
  });
  window.__appTest = { E: function () { return E; }, P: function () { return P; }, steps: function () { return { at: at, n: hist.length }; }, V: VV, geoOf: geoOf, step: STEP, openBlob: openBlob, render: function (k) { return render(E, k || 1, function () { return false; }); }, outSize: outSize, limits: H, lay: lay, sel: function () { return sel ? mark(sel) : null; }, bounds: function (m) { return bounds(m, geo(E)); }, dirty: dirty, files: function () { return D && D.files; }, commit: commit, makeZip: makeZip };
})();
