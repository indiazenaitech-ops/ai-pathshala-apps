/* PDF Compress & JPG to PDF: the four PDF jobs people search for most, in one page.
   (a) Compress a PDF under a portal size limit (100 KB, 200 KB ...): pages are drawn with pdf.js at a
       sharpness d (dpi), saved as JPEG at quality q and rebuilt with pdf-lib. d and q are searched on a few
       sample pages, then the real file is built and measured (and rebuilt smaller if it is still too big).
       "Light" mode only re-saves the file (object streams, unused objects dropped), so text stays text.
   (b) Photos (JPG/PNG) to PDF: A4 / Letter / photo-sized pages, margins, 2 photos per page (ID-card
       front + back, optionally at real card size), "scan look" filters, optional size limit.
   (c) PDF pages to JPG/PNG at 72-300 dpi, one file each or one ZIP (JSZip, loaded only when needed).
   (d) Unlock your own PDF: pdf.js asks for the password here, then an unlocked copy is saved.
   Every file is read in the browser and never uploaded. */
(function () {
  'use strict';
  var SLUG = 'pdf-compress-convert';
  var store = EDU.store(SLUG);
  var t = EDU.t, el = EDU.el, $ = EDU.$, $$ = EDU.$$;

  /* ------------------------------------------------------------------ constants */
  var MAX_IMAGES = 300;
  var TABS = ['compress', 'img', 'jpg', 'unlock'];
  var KEY_OF = { compress: 'c', img: 'i', jpg: 'j', unlock: 'u' };
  var PANEL_OF = { c: 'compress', i: 'img', j: 'jpg', u: 'unlock' };
  var HASH = { compress: 'compress', img: 'jpg-to-pdf', jpg: 'pdf-to-jpg', unlock: 'unlock' };
  /* 1 KB = 1000 bytes here: a file "under 200 KB" then passes a portal that counts either 1000 or 1024. */
  var TARGETS = [100, 200, 500, 1000, 2000];
  var LIMITS = [0, 100, 200, 500, 1000, 2000, 5000];
  /* quality ladder: a JPEG quality is used only if the page can stay at least this sharp (dpi) */
  /* (small text stays readable longer with more dpi and a lower quality than the other way round) */
  var QL = [0.8, 0.7, 0.6, 0.5, 0.42, 0.34, 0.25, 0.18, 0.12];
  var MIN_D = [150, 125, 105, 90, 75, 66, 60, 54, 40];
  var D_FLOOR = 40, Q_FLOOR = 0.1, LOW_D = 75;
  /* opening, drawing and building PDFs: kit.js, also used by the pages quick/jpg-to-pdf/ and quick/remove-password-from-pdf/ */
  var KIT = window.PDFKIT, LIB = KIT.LIB, MAX_IMG_SIDE = KIT.MAX_IMG_SIDE, CANCEL = KIT.CANCEL, PW_CANCEL = KIT.PW_CANCEL, LOCKED = new Error('locked');
  var makeCanvas = KIT.canvas, free = KIT.free, encode = KIT.encode, readBytes = KIT.readBytes, baseName = KIT.baseName, cleanName = KIT.cleanName, loadScript = KIT.loadScript,
    renderPage = KIT.render, grayInPlace = KIT.gray, effDims = KIT.dims, itemCanvas = KIT.picture;

  /* ------------------------------------------------------------------ settings + state */
  var DEF = {
    tab: 'compress', cTarget: 200, cCustom: 300, cMode: 'strong', cGray: false,
    iSize: 'a4', iOrient: 'auto', iMargin: 'small', iPer: 1, iCard: false, iLook: 'original', iLimit: 0,
    jFmt: 'jpg', jDpi: 150, uDpi: 150
  };
  var S = Object.assign({}, DEF, store.get('settings', null) || {});
  function oneOf(v, list, d) { return list.indexOf(v) >= 0 ? v : d; }
  function fixSettings() {
    S.tab = oneOf(S.tab, TABS, DEF.tab);
    S.cTarget = oneOf(S.cTarget, TARGETS.concat([0]), DEF.cTarget);
    S.cCustom = EDU.clamp(parseInt(S.cCustom, 10) || DEF.cCustom, 10, 100000);
    S.cMode = oneOf(S.cMode, ['strong', 'light'], DEF.cMode);
    S.cGray = !!S.cGray;
    S.iSize = oneOf(S.iSize, ['a4', 'letter', 'fit'], DEF.iSize);
    S.iOrient = oneOf(S.iOrient, ['auto', 'portrait', 'landscape'], DEF.iOrient);
    S.iMargin = oneOf(S.iMargin, ['none', 'small', 'large'], DEF.iMargin);
    S.iPer = oneOf(S.iPer, [1, 2], DEF.iPer);
    S.iCard = !!S.iCard;
    S.iLook = oneOf(S.iLook, ['original', 'scan', 'gray', 'bw'], DEF.iLook);
    S.iLimit = oneOf(S.iLimit, LIMITS, DEF.iLimit);
    S.jFmt = oneOf(S.jFmt, ['jpg', 'png'], DEF.jFmt);
    S.jDpi = oneOf(S.jDpi, [72, 150, 300], DEF.jDpi);
    S.uDpi = oneOf(S.uDpi, [150, 200, 300], DEF.uDpi);
  }
  fixSettings();
  /* settings that only the address asked for (#id-card): what the visitor had chosen before stays remembered until they change it themselves */
  var lent = {};
  function lend(k, v) { if (S[k] !== v) { if (!lent[k]) lent[k] = [S[k]]; lent[k][1] = v; S[k] = v; } }
  function save() {
    var o = {}; Object.keys(S).forEach(function (k) { o[k] = S[k]; });
    Object.keys(lent).forEach(function (k) { if (S[k] === lent[k][1]) o[k] = lent[k][0]; else delete lent[k]; });
    store.set('settings', o);
  }

  var C = { file: null, result: null, err: null };                 /* compress */
  var I = { items: [], result: null, err: null, name: '' };          /* photos -> PDF */
  var J = { file: null, pdf: null, sel: [], outs: [], err: null, gen: 0 };   /* PDF -> images */
  var U = { file: null, kind: '', result: null, err: null };         /* unlock */
  var jobs = { c: null, i: null, j: null, u: null };
  var prog = { c: null, i: null, j: null, u: null };
  var urls = { c: [], i: [], j: [], u: [] };
  var uid = 0;

  /* ------------------------------------------------------------------ small helpers */
  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
  function keepUrl(k, blob) { var u = URL.createObjectURL(blob); urls[k].push(u); return u; }
  function dropUrls(k) { urls[k].forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) { } }); urls[k] = []; }
  function pdfBlob(bytes) { return new Blob([bytes], { type: 'application/pdf' }); }
  function pad(n, len) { n = String(n); while (n.length < len) n = '0' + n; return n; }
  /* "200 KB" inside Urdu (right-to-left) text would show as "KB 200": keep such runs left-to-right */
  function ltr(s) { return document.documentElement.dir === 'rtl' ? '\u2066' + s + '\u2069' : s; }
  function fmtSize(b) { var x = KIT.sizeOf(b); return ltr(EDU.fmt(x.v, { maximumFractionDigits: 2 }) + ' ' + x.u); }
  function kbLabel(kb) { return ltr(kb >= 1000 ? EDU.fmt(kb / 1000, { maximumFractionDigits: 2 }) + ' MB' : EDU.fmt(kb) + ' KB'); }
  function pagesText(n) { return n === 1 ? t('page_1') : t('pages_n', { n: EDU.fmt(n) }); }
  function iconBtn(txt, key, fn) { return el('button', { class: 'edu-iconbtn', type: 'button', 'aria-label': t(key), title: t(key), text: txt, onclick: fn }); }
  function sampleIdx(n) { return n <= 3 ? Array.from({ length: n }, function (_, i) { return i + 1; }) : [1, Math.ceil(n / 2), n]; }
  function checkJob(job) { if (job && job.cancelled) throw CANCEL; }
  function errKey(e, fallback) {
    if (e === CANCEL) return 'stopped';
    if (e === PW_CANCEL) return 'pw_needed';
    if (e === LOCKED) return 'c_light_locked';
    if (e && e.engine) return 'engine_failed';
    if (e && /memory|allocation|Invalid array length/i.test(String(e.message || e))) return 'too_big';
    return fallback || 'bad_pdf';
  }

  /* ------------------------------------------------------------------ PDF engine (CDN, loaded once) */
  var engineState = 'idle', enginePromise = null;
  function setEngine(st) { engineState = st; renderEngine(); }
  function renderEngine() {
    var b = $('#engineBadge');
    b.className = 'badge pc-engine' + (engineState === 'ready' ? ' ready' : engineState === 'failed' ? ' danger' : '');
    b.textContent = '';
    if (engineState === 'loading' || engineState === 'idle') b.appendChild(el('span', { class: 'pc-spin', 'aria-hidden': 'true' }));
    else b.appendChild(el('span', { 'aria-hidden': 'true', text: engineState === 'ready' ? '✓' : '⚠' }));
    b.appendChild(el('span', { text: t(engineState === 'ready' ? 'engine_ready' : engineState === 'failed' ? 'engine_off' : 'engine_loading') }));
    $('#engineFail').hidden = engineState !== 'failed';
    $('#app').setAttribute('data-engine', engineState);
  }
  function engine() {
    if (enginePromise) return enginePromise;
    setEngine('loading');
    enginePromise = KIT.load().then(function () { setEngine('ready'); }, function (e) { enginePromise = null; setEngine('failed'); throw e; });
    return enginePromise;
  }
  /* A locked file asks for its password here (never sent anywhere). */
  function openPdf(bytes, name, password) {
    return engine().then(function () { return KIT.open(bytes, password, function (wrong) { return askPassword(name, wrong); }); });
  }

  function askPassword(name, wrong) {
    return new Promise(function (resolve) {
      var done = false;
      var input = el('input', { type: 'password', id: 'pwInput', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': 'pwErr' });
      var show = el('input', { type: 'checkbox', id: 'pwShow' });
      var form = el('form', { class: 'stack pc-pw', id: 'pwForm' },
        el('p', { class: 'pc-fname no-i18n mb0', dir: 'auto', text: name }),
        el('p', { class: 'mb0', text: t('pw_body') }),
        el('label', { class: 'field' }, el('span', { text: t('pw_label') }), input),
        el('label', { class: 'check' }, show, el('span', { text: t('pw_show') })),
        el('p', { class: 'small bad mb0', id: 'pwErr', role: 'alert', text: wrong ? t('pw_wrong') : '' }),
        el('p', { class: 'callout small mb0', text: t('pw_hint') }),
        el('p', { class: 'small muted mb0', text: '🔒 ' + t('pw_own') }),
        el('div', { class: 'row' },
          el('button', { class: 'btn btn-primary', type: 'submit', id: 'pwOk', text: t('pw_unlock') }),
          el('button', { class: 'btn', type: 'button', text: t('cancel'), onclick: function () { close(); } })));
      show.addEventListener('change', function () { input.type = show.checked ? 'text' : 'password'; input.focus(); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!input.value) { input.focus(); return; }
        done = true;
        var v = input.value;
        close();
        resolve(v);
      });
      var close = EDU.modal(form, { title: '🔒 ' + t('pw_title'), onClose: function () { if (!done) { done = true; resolve(null); } } });
      setTimeout(function () { input.focus(); }, 30);
    });
  }

  function preparePdf(src, keepOpen) { return KIT.prepare(src, openPdf, keepOpen); }

  /* ------------------------------------------------------------------ pixels */
  function scaledCopy(src, f) {
    f = Math.min(1, f);
    var w = Math.max(1, Math.round(src.width * f)), h = Math.max(1, Math.round(src.height * f));
    var c = makeCanvas(w, h), ctx = c.getContext('2d', { alpha: false });
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, w, h);
    return c;
  }
  /* ------------------------------------------------------------------ size search (shared) */
  /* samples: [{canvas, dpi, k}] drawn at the highest sharpness (dpi = real dpi of the canvas, k = real dpi
     per A4 dpi); count: pages/photos in the whole file. d is in A4 dpi.
     Returns the best {d, q} whose estimated total stays inside budget. */
  async function searchSettings(samples, count, budget, dMax, job) {
    var cache = {};
    async function est(d, q) {
      var key = d.toFixed(1) + ':' + q;
      if (cache[key] !== undefined) return cache[key];
      var total = 0;
      for (var i = 0; i < samples.length; i++) {
        checkJob(job);
        var s = samples[i], c = scaledCopy(s.canvas, d * (s.k || 1) / s.dpi);
        var b = await encode(c, 'image/jpeg', q);
        total += b.size; free(c);
      }
      return (cache[key] = total / samples.length * count);
    }
    for (var i = 0; i < QL.length; i++) {
      var q = QL[i];
      if (await est(dMax, q) <= budget) return { d: dMax, q: q };
      var lo = Math.min(MIN_D[i], dMax);
      if (await est(lo, q) > budget) continue;
      var hi = dMax;
      for (var k = 0; k < 6; k++) {
        var mid = Math.sqrt(lo * hi);
        if (await est(mid, q) <= budget) lo = mid; else hi = mid;
      }
      return { d: lo, q: q };
    }
    return { d: D_FLOOR, q: QL[QL.length - 1], hard: true };
  }
  /* Builds, measures and (if still too big) rebuilds smaller, up to 4 times. */
  async function fitLoop(build, target, d, q) {
    var out;
    for (var pass = 1; pass <= 4; pass++) {
      out = await build(d, q, pass);
      if (!target || out.bytes.length < target) return out;
      /* a page can come out less sharp than asked (canvas size cap): shrink from what was really used,
         otherwise the next try would draw the same pixels again */
      if (out.dUsed && out.dUsed < d) d = Math.max(D_FLOOR, out.dUsed);
      if (d <= D_FLOOR + 0.5 && q <= Q_FLOOR + 0.001) break;
      var nd = d * Math.sqrt(target * 0.92 / out.bytes.length);
      if (nd < D_FLOOR) { nd = D_FLOOR; q = Math.max(Q_FLOOR, Math.round((q - 0.08) * 100) / 100); }
      d = nd;
    }
    out.over = true;
    return out;
  }
  /* ------------------------------------------------------------------ (a) compress */
  /* what the kit calls while it builds: before piece k of all, and with k = all before the file is put together. Stops when the visitor pressed Stop, else shows how far it is */
  function step(job, pass, one, again) {
    return function (k, all) {
      checkJob(job);
      if (k < all) setProg(job, 0.15 + 0.8 * k / all, pass > 1 ? again : one, { n: EDU.fmt(pass), p: EDU.fmt(k + 1), total: EDU.fmt(all) });
      else setProg(job, 0.97, 'busy_save');
    };
  }
  function rasterPdf(pdf, d, q, gray, job, pass) { return KIT.raster(pdf, d, q, gray, step(job, pass, 'busy_page', 'busy_try')); }

  async function compressStrong(file, target, gray, job) {
    var o = await openPdf(file.bytes, file.name, file.password);
    var pdf = o.pdf;
    try {
      var N = pdf.numPages, dMax = 200;
      var budget = Math.max(target * 0.95 - (1500 + 420 * N), N * 500);
      var idx = sampleIdx(N), samples = [];
      setProg(job, 0.02, 'busy_search');
      try {
        for (var i = 0; i < idx.length; i++) {
          checkJob(job);
          var r = await renderPage(pdf, idx[i], { a4dpi: dMax });
          if (gray) grayInPlace(r.canvas);
          samples.push(r);
          setProg(job, 0.03 + 0.1 * (i + 1) / idx.length, 'busy_search');
        }
        var pick = await searchSettings(samples, N, budget, dMax, job);
      } finally { samples.forEach(function (s) { free(s.canvas); }); }
      var out = await fitLoop(function (d, q, pass) { return rasterPdf(pdf, d, q, gray, job, pass); }, target, pick.d, pick.q);
      /* page 1 "before" at normal screen sharpness, so the side-by-side shows what was lost */
      var r1 = await renderPage(pdf, 1, { a4dpi: Math.min(200, Math.max(out.dUsed || out.d, 150)) });
      out.before = await encode(r1.canvas, 'image/jpeg', 0.92);
      free(r1.canvas);
      return out;
    } finally { pdf.destroy(); }
  }

  async function compressLight(file) {
    await engine();
    var L = window.PDFLib, src;
    try { src = await L.PDFDocument.load(file.bytes, { updateMetadata: false }); }
    catch (e) { if (/encrypt/i.test(String(e && (e.name + ' ' + e.message)))) throw LOCKED; throw e; }
    var best = await src.save({ useObjectStreams: true });
    try {
      /* copying the pages into a fresh file drops objects nothing uses any more (old edits, unused fonts) */
      var fresh = await L.PDFDocument.create();
      var pages = await fresh.copyPages(src, src.getPageIndices());
      pages.forEach(function (p) { fresh.addPage(p); });
      var alt = await fresh.save({ useObjectStreams: true });
      if (alt.length < best.length * 0.9) best = alt;
    } catch (e) { }
    return { bytes: best, pages: src.getPageCount() };
  }

  function targetKb() { return S.cTarget || S.cCustom; }
  /* small page-1 picture of a re-saved (text kept) PDF */
  async function afterPreview(R, name) {
    try {
      var o = await openPdf(R.bytes, name);
      try {
        var r = await renderPage(o.pdf, 1, { width: 360 });
        R.afterUrl = r.canvas.toDataURL('image/jpeg', 0.85);
        free(r.canvas);
      } finally { o.pdf.destroy(); }
    } catch (e) { }
  }

  async function runCompress() {
    if (jobs.c || C.err === 'reading') return;
    if (!C.file) { $('#cFile').click(); return; }
    if (S.cTarget === 0) commitCustom();
    var kb = targetKb(), target = kb * 1000;
    C.err = null;
    dropUrls('c');
    C.result = null;
    if (C.file.size < target) { C.result = { kind: 'under', kb: kb }; renderCompress(); return; }
    var job = startJob('c');
    try {
      var file = C.file, R;
      if (S.cMode === 'light') {
        setProg(job, 0.3, 'busy_light');
        await tick();
        var lo = await compressLight(file);
        checkJob(job);
        R = { mode: 'light', bytes: lo.bytes, size: lo.bytes.length, pages: lo.pages, kb: kb };
        if (R.size >= file.size) R.kind = 'light_none';
        else R.kind = R.size < target ? 'light_ok' : 'light_over';
        if (R.kind !== 'light_none') await afterPreview(R, file.name);
      } else {
        /* First a lossless re-save: if that alone fits, the text stays text and nothing turns into pictures. */
        setProg(job, 0.01, 'busy_light');
        var quick = null;
        try { quick = await compressLight(file); } catch (e) { if (e && e.engine) throw e; }
        checkJob(job);
        if (quick && quick.bytes.length < target && quick.bytes.length < file.size) {
          R = { mode: 'light', auto: true, bytes: quick.bytes, size: quick.bytes.length, pages: quick.pages, kb: kb, kind: 'light_ok' };
          await afterPreview(R, file.name);
          R.url = keepUrl('c', pdfBlob(R.bytes));
          C.result = R;
          return;
        }
        var out = await compressStrong(file, target, S.cGray, job);
        R = { mode: 'strong', bytes: out.bytes, size: out.bytes.length, pages: out.pages, d: out.dReal, dA4: out.dA4, q: out.q, kb: kb, gray: S.cGray };
        if (R.size >= file.size) R.kind = 'bigger';
        else R.kind = R.size < target ? 'ok' : 'over';
        if (R.kind !== 'ok' && quick && quick.bytes.length < file.size && quick.bytes.length <= R.size) {
          /* the target can't be reached, and the lossless copy is smaller than the picture copy: give that
             one (smaller, and the text stays sharp and selectable) */
          R = { mode: 'light', bytes: quick.bytes, size: quick.bytes.length, pages: quick.pages, kb: kb, kind: 'over' };
          await afterPreview(R, file.name);
        } else {
          R.afterUrl = keepUrl('c', out.first);
          R.beforeUrl = keepUrl('c', out.before);
        }
      }
      if (R.kind !== 'bigger' && R.kind !== 'light_none') R.url = keepUrl('c', pdfBlob(R.bytes));
      C.result = R;
    } catch (e) {
      if (e !== CANCEL) console.warn('[pdf-compress] ', e);
      C.err = errKey(e);
    } finally { endJob(job); }
  }

  /* ------------------------------------------------------------------ (b) photos -> PDF */
  async function addImages(files) {
    if (jobs.i) return;
    var list = Array.prototype.filter.call(files || [], function (f) { return f && (/^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|jfif|heic|heif|avif)$/i.test(f.name || '')); });
    if (!list.length) { if (files && files.length) EDU.toast(t('i_not_img')); return; }
    var room = MAX_IMAGES - I.items.length;
    if (list.length > room) { EDU.toast(t('i_too_many', { n: EDU.fmt(MAX_IMAGES) })); list = list.slice(0, Math.max(0, room)); }
    I.result = null; I.err = null; dropUrls('i');
    var bad = [];
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      try {
        var item = await KIT.photo(f, 168);
        item.id = 'im' + (++uid); item.name = f.name || ('photo-' + (I.items.length + 1) + '.jpg'); item.view = null;
        makeView(item);
        I.items.push(item);
      } catch (e) { bad.push(f.name || '?'); }
    }
    if (bad.length) EDU.toast(t('i_bad_img', { name: bad.slice(0, 3).join(', ') }), 5000);
    if (!I.name && I.items.length) I.name = baseName(I.items[0].name);
    renderImgs();
  }
  /* the small preview: rotated and with the chosen look */
  function makeView(item) { var v = KIT.view(item, S.iLook); v.setAttribute('aria-hidden', 'true'); item.view = v; }
  function layoutPages(items) { return KIT.pages(items, { size: S.iSize, orient: S.iOrient, margin: S.iMargin, per: S.iPer, card: S.iCard }); }

  function buildImagesPdf(pages, d, q, look, job, pass) { return KIT.images(pages, d, q, look, step(job, pass, 'busy_img', 'busy_try_img')); }

  async function runImages() {
    if (jobs.i) return;
    if (!I.items.length) { $('#iFile').click(); return; }
    I.result = null; I.err = null; dropUrls('i');
    var job = startJob('i');
    try {
      await engine();
      var pages = layoutPages(I.items), look = S.iLook, slots = [];
      pages.forEach(function (p) { p.slots.forEach(function (s) { slots.push(s); }); });
      var target = S.iLimit * 1000, d = 250, q = 0.85;
      if (target) {
        setProg(job, 0.02, 'busy_search');
        var idx = sampleIdx(slots.length), samples = [];
        try {
          for (var i = 0; i < idx.length; i++) {
            checkJob(job);
            var sl = slots[idx[i] - 1];
            var c = await itemCanvas(sl.item, Math.min(MAX_IMG_SIDE, Math.max(sl.w, sl.h) * 250 / 72), look);
            samples.push({ canvas: c, dpi: Math.max(c.width, c.height) / Math.max(sl.w, sl.h) * 72 });
            setProg(job, 0.03 + 0.1 * (i + 1) / idx.length, 'busy_search');
          }
          var budget = Math.max(target * 0.95 - (1500 + 500 * slots.length), slots.length * 500);
          var pick = await searchSettings(samples, slots.length, budget, 250, job);
          d = pick.d; q = pick.q;
        } finally { samples.forEach(function (s) { free(s.canvas); }); }
      }
      var out = await fitLoop(function (dd, qq, pass) { return buildImagesPdf(pages, dd, qq, look, job, pass); }, target, d, q);
      I.result = { bytes: out.bytes, size: out.bytes.length, pages: out.pages, over: !!out.over, kb: S.iLimit, url: keepUrl('i', pdfBlob(out.bytes)), name: (cleanName(I.name) || 'photos') + '.pdf' };
    } catch (e) {
      if (e !== CANCEL) console.warn('[pdf-compress] ', e);
      I.err = errKey(e, 'i_failed');
    } finally { endJob(job); }
  }

  /* ------------------------------------------------------------------ (c) PDF -> images */
  /* digits typed on an Indian-language or Urdu keyboard (१-३, ۱-۳, ௧) count as 1-3 */
  var DIGIT0 = [0x660, 0x6F0, 0x966, 0x9E6, 0xA66, 0xAE6, 0xB66, 0xBE6, 0xC66, 0xCE6, 0xD66];
  function latinDigits(s) {
    return String(s).replace(/[٠-٩۰-۹०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g, function (ch) {
      var c = ch.charCodeAt(0);
      for (var i = 0; i < DIGIT0.length; i++) if (c >= DIGIT0[i] && c <= DIGIT0[i] + 9) return String(c - DIGIT0[i]);
      return ch;
    });
  }
  function parseRange(text, N) {
    var s = latinDigits(text || '').replace(/[–—−]/g, '-').replace(/\s*-\s*/g, '-').trim();
    if (!s) return null;
    var sel = [], parts = s.split(/[,;\s\u060C]+/).filter(Boolean), i;   /* u060C = Urdu comma */
    for (i = 0; i < N; i++) sel.push(false);
    for (i = 0; i < parts.length; i++) {
      var m = /^(\d*)-(\d*)$/.exec(parts[i]), a, b;
      if (m) { a = m[1] ? +m[1] : 1; b = m[2] ? +m[2] : N; }
      else if (/^\d+$/.test(parts[i])) { a = b = +parts[i]; }
      else return null;
      if (a < 1 || b > N || a > b) return null;
      for (var k = a; k <= b; k++) sel[k - 1] = true;
    }
    return sel;
  }
  function rangeText(sel) {
    var out = [], i = 0, n = sel.length;
    while (i < n) {
      if (!sel[i]) { i++; continue; }
      var j = i; while (j + 1 < n && sel[j + 1]) j++;
      out.push(i === j ? String(i + 1) : (i + 1) + '-' + (j + 1));
      i = j + 1;
    }
    return out.join(', ');
  }

  /* The dpi chosen (72/150/300) is also written into each image file (JPEG JFIF density, PNG pHYs), so a
     300 dpi page prints at its real paper size instead of the 72/96 dpi that programs assume otherwise. */
  var CRC_T = null;
  function crc32(u8, a, b) {
    if (!CRC_T) {
      CRC_T = new Int32Array(256);
      for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c; }
    }
    var crc = -1;
    for (var i = a; i < b; i++) crc = CRC_T[(crc ^ u8[i]) & 255] ^ (crc >>> 8);
    return (crc ^ -1) >>> 0;
  }
  async function withDpi(blob, dpi) {
    dpi = Math.max(1, Math.min(65535, Math.round(dpi)));
    try {
      var u8 = await readBytes(blob);
      /* JPEG: the JFIF header right after the start marker has units + x/y density */
      if (u8[0] === 0xFF && u8[1] === 0xD8 && u8[2] === 0xFF && u8[3] === 0xE0 && String.fromCharCode(u8[6], u8[7], u8[8], u8[9]) === 'JFIF' && u8[10] === 0) {
        u8[13] = 1; u8[14] = dpi >> 8; u8[15] = dpi & 255; u8[16] = dpi >> 8; u8[17] = dpi & 255;
        return new Blob([u8], { type: blob.type });
      }
      /* PNG: add a pHYs chunk (pixels per metre) right after IHDR, unless there is one */
      if (u8[0] === 0x89 && String.fromCharCode(u8[12], u8[13], u8[14], u8[15]) === 'IHDR') {
        for (var at = 8; at + 8 <= u8.length;) {
          var len = ((u8[at] << 24) | (u8[at + 1] << 16) | (u8[at + 2] << 8) | u8[at + 3]) >>> 0, type = String.fromCharCode(u8[at + 4], u8[at + 5], u8[at + 6], u8[at + 7]);
          if (type === 'pHYs') return blob;
          if (type === 'IDAT' || type === 'IEND') break;
          at += 12 + len;
        }
        var ppm = Math.round(dpi / 0.0254), ch = new Uint8Array(21), dv = new DataView(ch.buffer);
        dv.setUint32(0, 9); ch.set([0x70, 0x48, 0x59, 0x73], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); ch[16] = 1;
        dv.setUint32(17, crc32(ch, 4, 17));
        return new Blob([u8.subarray(0, 33), ch, u8.subarray(33)], { type: blob.type });
      }
    } catch (e) { }
    return blob;
  }

  async function runJpg() {
    if (jobs.j) return;
    if (!J.file || !J.pdf) { $('#jFile').click(); return; }
    var pages = [];
    J.sel.forEach(function (on, i) { if (on) pages.push(i + 1); });
    if (!pages.length) { J.err = 'j_none_sel'; renderJpg(); return; }
    J.err = null; J.outs = []; dropUrls('j');
    var job = startJob('j');
    try {
      var fmt = S.jFmt, dpi = S.jDpi, base = baseName(J.file.name), digits = String(J.file.pages).length;
      for (var i = 0; i < pages.length; i++) {
        checkJob(job);
        setProg(job, i / pages.length, 'busy_page', { p: EDU.fmt(i + 1), total: EDU.fmt(pages.length) });
        var r = await renderPage(J.pdf, pages[i], { dpi: dpi });
        var blob = await withDpi(await encode(r.canvas, fmt === 'png' ? 'image/png' : 'image/jpeg', 0.92), r.dpi);
        J.outs.push({ n: pages[i], name: base + '-page-' + pad(pages[i], Math.max(2, digits)) + '.' + fmt, blob: blob, url: keepUrl('j', blob), w: r.canvas.width, h: r.canvas.height, size: blob.size });
        free(r.canvas);
      }
    } catch (e) {
      if (e !== CANCEL) console.warn('[pdf-compress] ', e);
      J.err = errKey(e);
      if (e !== CANCEL) { J.outs = []; dropUrls('j'); }
    } finally { endJob(job); }
  }

  async function downloadZip() {
    if (!J.outs.length) return;
    var btn = $('#jZip');
    if (btn) btn.disabled = true;
    try {
      var JSZip = await loadScript(LIB.jszip, 'JSZip');
      var zip = new JSZip();
      J.outs.forEach(function (o) { zip.file(o.name, o.blob, { binary: true }); });
      var blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
      EDU.download(baseName(J.file ? J.file.name : 'pages') + '-' + J.outs[0].name.split('.').pop() + '.zip', blob);
    } catch (e) {
      EDU.toast(t('zip_failed'), 5000);
    } finally { if (btn) btn.disabled = false; }
  }
  function saveEach() {
    var list = J.outs.slice(), i = 0;
    (function next() {
      if (i >= list.length) return;
      EDU.download(list[i].name, list[i].blob);
      i++;
      setTimeout(next, 450);
    })();
  }

  /* ------------------------------------------------------------------ (d) unlock */
  async function runUnlock() {
    if (jobs.u) return;
    if (!U.file) { $('#uFile').click(); return; }
    U.err = null; U.result = null; dropUrls('u');
    var job = startJob('u');
    try {
      var o = await openPdf(U.file.bytes, U.file.name, U.file.password);
      try { var out = await rasterPdf(o.pdf, S.uDpi, 0.85, false, job, 1); }
      finally { o.pdf.destroy(); }
      U.result = { bytes: out.bytes, size: out.bytes.length, pages: out.pages, url: keepUrl('u', pdfBlob(out.bytes)), name: baseName(U.file.name) + '-unlocked.pdf' };
    } catch (e) {
      if (e !== CANCEL) console.warn('[pdf-compress] ', e);
      U.err = errKey(e);
    } finally { endJob(job); }
  }

  /* ------------------------------------------------------------------ loading files */
  /* a newer pick (or Reset) wins: a big file that finishes opening after it must not replace it */
  var loadGen = { c: 0, u: 0 };
  async function loadCompress(src) {
    if (jobs.c) return;
    var gen = ++loadGen.c;
    dropUrls('c');
    C.file = null; C.result = null; C.err = 'reading';
    renderCompress();
    var file = null, err = null;
    try { file = await preparePdf(src, false); }
    catch (e) { err = e && e.notPdf ? 'not_pdf' : errKey(e); }
    if (gen !== loadGen.c) return;
    C.file = file; C.err = err;
    renderCompress();
  }
  async function loadJpg(src) {
    if (jobs.j) return;
    closeJ();
    J.err = 'reading';
    renderJpg();
    var gen = J.gen;
    try {
      var file = await preparePdf(src, true);
      if (gen !== J.gen) { try { file.pdf.destroy(); } catch (x) { } return; }
      J.file = file;
      J.pdf = J.file.pdf; delete J.file.pdf;
      J.sel = []; for (var i = 0; i < J.file.pages; i++) J.sel.push(true);
      J.err = null;
      buildPageGrid();
    } catch (e) {
      if (gen !== J.gen) return;
      J.file = null; J.err = e && e.notPdf ? 'not_pdf' : errKey(e);
    }
    renderJpg();
  }
  function closeJ() {
    J.gen++;
    if (J.pdf) { try { J.pdf.destroy(); } catch (e) { } }
    J.pdf = null; J.file = null; J.sel = []; J.outs = []; J.err = null;
    dropUrls('j');
    $('#jPages').textContent = '';
  }
  async function loadUnlock(src) {
    if (jobs.u) return;
    var gen = ++loadGen.u;
    dropUrls('u');
    U.file = null; U.result = null; U.kind = ''; U.err = 'reading';
    renderUnlock();
    var file = null, err = null;
    try { file = await preparePdf(src, false); }
    catch (e) { err = e && e.notPdf ? 'not_pdf' : e === PW_CANCEL ? 'u_cancel_pw' : errKey(e); }
    if (gen !== loadGen.u) return;
    U.file = file; U.err = err;
    U.kind = file ? (file.locked ? 'user' : file.encrypted ? 'owner' : 'none') : '';
    renderUnlock();
  }
  function sendToCompress() {
    if (!U.result) return;
    selectTab('compress', true);
    loadCompress({ name: U.result.name, u8: U.result.bytes });
  }

  /* ------------------------------------------------------------------ jobs + progress UI */
  function startJob(k) {
    var j = { k: k, cancelled: false };
    jobs[k] = j;
    prog[k] = { frac: 0, key: 'loading', vars: null };
    renderTool(k);
    return j;
  }
  function endJob(j) {
    if (jobs[j.k] !== j) return;
    jobs[j.k] = null; prog[j.k] = null;
    renderTool(j.k);
  }
  function setProg(job, frac, key, vars) {
    if (!job) return;
    prog[job.k] = { frac: frac, key: key, vars: vars || null };
    paintProg(job.k);
  }
  function paintProg(k) {
    var P = prog[k], box = $('#' + k + 'Prog');
    box.hidden = !jobs[k];
    $('#' + k + 'Stop').hidden = !jobs[k];
    if (!P) return;
    $('#' + k + 'Bar').style.width = Math.round(EDU.clamp(P.frac, 0, 1) * 100) + '%';
    $('#' + k + 'ProgTxt').textContent = t(P.key, P.vars || undefined);
  }
  /* every control in a busy tool is disabled except its Stop button */
  function lockPanel(k) {
    if (!jobs[k]) return;
    $$('button, input, select', $('#p-' + PANEL_OF[k])).forEach(function (x) { if (x.id !== k + 'Stop') x.disabled = true; });
  }
  function renderTool(k) { ({ c: renderCompress, i: renderImgs, j: renderJpg, u: renderUnlock })[k](); }

  function syncSeg(id, val) {
    $$('#' + id + ' button[data-v]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === String(val))); });
  }
  function enableAll(panelId) { $$('button, input, select', $('#' + panelId)).forEach(function (x) { x.disabled = false; }); }

  function fileInfo(box, file, onChange, onRemove) {
    box.textContent = '';
    box.hidden = !file;
    if (!file) return;
    var meta = [];
    if (file.pages) meta.push(pagesText(file.pages));
    meta.push(fmtSize(file.size));
    box.appendChild(el('span', { class: 'pc-fic', 'aria-hidden': 'true', text: file.locked ? '🔐' : '📄' }));
    box.appendChild(el('div', { class: 'grow' },
      el('div', { class: 'pc-fname no-i18n', dir: 'auto', text: file.name }),
      el('div', { class: 'small muted pc-meta', text: meta.join(' · ') })));
    box.appendChild(el('div', { class: 'row' },
      el('button', { class: 'btn btn-sm', type: 'button', text: t('change_file'), onclick: onChange }),
      iconBtn('✕', 'remove', onRemove)));
  }
  function emptyBox(icon, key) { return el('div', { class: 'pc-empty' }, el('span', { class: 'pc-drop-ic', 'aria-hidden': 'true', text: icon }), el('span', { text: t(key) })); }
  function msgBox(kind, text, id, dataKind) { var p = el('p', { class: 'callout mb0 ' + kind, text: text }); if (id) p.id = id; if (dataKind) p.setAttribute('data-kind', dataKind); return p; }
  function readingBox() { return el('p', { class: 'muted mb0' }, el('span', { class: 'pc-spin', 'aria-hidden': 'true' }), ' ', t('reading')); }
  function figure(url, caption, onClick) {
    var img = el('img', { class: 'pc-pv', src: url, alt: caption });
    var inner = onClick ? el('button', { type: 'button', class: 'pc-pvbtn', 'aria-label': t('compare'), title: t('compare'), onclick: onClick }, img) : img;
    return el('figure', {}, inner, el('figcaption', { text: caption }));
  }
  function downloadBtn(url, name, key) { return el('a', { class: 'btn btn-primary btn-lg', href: url, download: name, id: null }, el('span', { 'aria-hidden': 'true', text: '⬇' }), ' ', el('span', { text: t(key || 'download_pdf') })); }
  function openBtn(url) { return el('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener' }, el('span', { 'aria-hidden': 'true', text: '↗' }), ' ', el('span', { text: t('open_view') })); }

  /* ------------------------------------------------------------------ render: compress */
  function renderCompress() {
    var busy = !!jobs.c;
    enableAll('p-compress');
    $('#cDrop').hidden = !!C.file;
    fileInfo($('#cInfo'), C.file, function () { $('#cFile').click(); }, function () { dropUrls('c'); C.file = null; C.result = null; C.err = null; renderCompress(); });

    var chips = $('#cTargets');
    chips.textContent = '';
    TARGETS.concat([0]).forEach(function (kb) {
      chips.appendChild(el('button', {
        type: 'button', class: 'chip', id: 'cT-' + (kb || 'other'), 'aria-pressed': String(S.cTarget === kb),
        text: kb ? kbLabel(kb) : t('c_other'),
        onclick: function () { S.cTarget = kb; save(); if (C.result) { C.result = null; dropUrls('c'); } renderCompress(); if (!kb) $('#cCustom').focus(); }
      }));
    });
    $('#cCustomRow').hidden = S.cTarget !== 0;
    if (document.activeElement !== $('#cCustom')) $('#cCustom').value = S.cCustom;

    $('#cmStrong').checked = S.cMode === 'strong';
    $('#cmLight').checked = S.cMode === 'light';
    $('#cmStrongL').classList.toggle('on', S.cMode === 'strong');
    $('#cmLightL').classList.toggle('on', S.cMode === 'light');
    $('#cGray').checked = S.cGray;
    $('#cGrayRow').hidden = S.cMode !== 'strong';
    renderAim();
    renderCResult();
    lockPanel('c');
    paintProg('c');
  }
  function renderAim() {
    var box = $('#cAim');
    box.className = 'small mb0 pc-msg';
    box.textContent = '';
    if (!C.file) return;
    var kb = targetKb(), target = kb * 1000;
    if (C.file.size < target) { box.classList.add('ok'); box.textContent = '✓ ' + t('aim_under', { to: kbLabel(kb) }); return; }
    var pct = EDU.clamp(Math.round((1 - target / C.file.size) * 100), 1, 99);
    box.textContent = t('aim_now', { from: fmtSize(C.file.size), to: kbLabel(kb), pct: EDU.fmt(pct) });
    var per = target / (C.file.pages || 1) / 1000;
    if (S.cMode === 'strong' && per < 6) {
      box.appendChild(el('br'));
      box.appendChild(el('span', { class: 'bad', text: '⚠ ' + t('c_hard', { kb: EDU.fmt(Math.max(0.1, Math.round(per * 10) / 10)) }) }));
    }
  }
  function renderCResult() {
    var box = $('#cResult'), R = C.result;
    box.textContent = '';
    ['data-bytes', 'data-pages', 'data-kind'].forEach(function (a) { box.removeAttribute(a); });
    if (C.err === 'reading') { box.setAttribute('data-state', 'reading'); box.appendChild(readingBox()); return; }
    if (C.err) { box.setAttribute('data-state', 'error'); box.appendChild(msgBox(C.err === 'stopped' ? 'warning' : 'danger', t(C.err), 'cMsg', C.err)); }
    if (!C.file) { if (!C.err) { box.setAttribute('data-state', 'empty'); box.appendChild(emptyBox('📉', 'c_empty')); } return; }
    if (!R) {
      if (!C.err) box.setAttribute('data-state', jobs.c ? 'busy' : 'file');
      box.appendChild(el('div', { class: 'pc-ba', style: { gridTemplateColumns: 'minmax(0,1fr)' } }, C.file.thumbUrl ? figure(C.file.thumbUrl, t('page_n', { n: EDU.fmt(1) }) + ' · ' + fmtSize(C.file.size)) : null));
      if (!jobs.c && !C.err) box.appendChild(el('p', { class: 'small muted mb0 center', text: t('c_ready') }));
      return;
    }
    if (R.kind === 'under') {
      box.setAttribute('data-state', 'under');
      box.appendChild(msgBox('success', '✓ ' + t('c_already', { to: kbLabel(R.kb), size: fmtSize(C.file.size) }), 'cMsg', 'under'));
      if (C.file.thumbUrl) box.appendChild(el('div', { class: 'pc-ba', style: { gridTemplateColumns: 'minmax(0,1fr)' } }, figure(C.file.thumbUrl, t('page_n', { n: EDU.fmt(1) }))));
      return;
    }
    box.setAttribute('data-state', 'done');
    box.setAttribute('data-bytes', R.size);
    box.setAttribute('data-pages', R.pages);
    box.setAttribute('data-kind', R.kind);
    var fail = R.kind === 'bigger' || R.kind === 'light_none';
    if (!fail) {
      var pct = Math.max(0, Math.round((1 - R.size / C.file.size) * 100));
      box.appendChild(el('div', { class: 'pc-big' }, el('bdi', { text: fmtSize(C.file.size) }), el('span', { class: 'pc-arrow', 'aria-hidden': 'true', text: '→' }), el('bdi', { text: fmtSize(R.size) })));
      var badges = el('div', { class: 'row', style: { gap: '6px' } }, el('span', { class: 'badge success', text: t('c_saved', { pct: EDU.fmt(pct) }) }), el('span', { class: 'badge', text: pagesText(R.pages) }));
      if (R.mode === 'strong') badges.appendChild(el('span', { class: 'badge', text: t('c_settings', { dpi: EDU.fmt(Math.round(R.d)), q: EDU.fmt(Math.round(R.q * 100)) }) }));
      box.appendChild(badges);
    }
    var txt = {
      ok: ['success', '✓ ' + t('c_done_ok', { to: kbLabel(R.kb) })],
      over: ['warning', '⚠ ' + t('c_done_over', { size: fmtSize(R.size), to: kbLabel(R.kb) })],
      bigger: ['warning', t('c_bigger', { size: fmtSize(R.size) })],
      light_ok: ['success', '✓ ' + t('c_light_ok', { to: kbLabel(R.kb) })],
      light_over: ['warning', t('c_light_over', { to: kbLabel(R.kb) })],
      light_none: ['warning', t('c_light_none')]
    }[R.kind];
    box.appendChild(msgBox(txt[0], txt[1], 'cMsg', R.kind));
    if (R.auto) box.appendChild(el('p', { class: 'small mb0', id: 'cAuto', text: '✨ ' + t('c_auto') }));
    if (R.mode === 'strong' && !fail) {
      var cmp = function () { openCompare(R); };
      box.appendChild(el('div', { class: 'pc-ba' },
        figure(R.beforeUrl, t('c_before') + ' · ' + fmtSize(C.file.size), cmp),
        figure(R.afterUrl, t('c_after') + ' · ' + fmtSize(R.size), cmp)));
    } else if (R.mode === 'light' && !fail) {
      box.appendChild(el('div', { class: 'pc-ba' },
        C.file.thumbUrl ? figure(C.file.thumbUrl, t('c_before') + ' · ' + fmtSize(C.file.size)) : el('span'),
        R.afterUrl ? figure(R.afterUrl, t('c_after') + ' · ' + fmtSize(R.size)) : el('span')));
    }
    if (!fail) {
      var dl = downloadBtn(R.url, baseName(C.file.name) + '-compressed.pdf', 'download_pdf');
      dl.id = 'cDownload';
      var acts = el('div', { class: 'pc-actions' }, dl, openBtn(R.url));
      if (R.mode === 'strong') acts.appendChild(el('button', { class: 'btn', type: 'button', id: 'cCompare', onclick: function () { openCompare(R); } }, el('span', { 'aria-hidden': 'true', text: '🔍' }), ' ', el('span', { text: t('compare') })));
      box.appendChild(acts);
      if (R.mode === 'strong' && R.dA4 < LOW_D) box.appendChild(el('p', { class: 'small mb0 bad', id: 'cLowRes', text: '⚠ ' + t('c_low_res', { dpi: EDU.fmt(Math.round(R.d)) }) }));
      if (R.mode === 'strong') box.appendChild(el('p', { class: 'small muted mb0', text: 'ℹ️ ' + t('c_note_raster') }));
    }
  }
  function openCompare(R) {
    if (!R || !R.beforeUrl) return;
    var img = el('img', { alt: '' });
    var bB = el('button', { type: 'button', id: 'cmpBefore' }), bA = el('button', { type: 'button', id: 'cmpAfter' });
    function show(after) {
      img.src = after ? R.afterUrl : R.beforeUrl;
      img.alt = t(after ? 'c_after' : 'c_before');
      bA.setAttribute('aria-pressed', String(after)); bB.setAttribute('aria-pressed', String(!after));
    }
    bB.textContent = t('c_before') + ' · ' + fmtSize(C.file ? C.file.size : 0);
    bA.textContent = t('c_after') + ' · ' + fmtSize(R.size);
    bB.addEventListener('click', function () { show(false); });
    bA.addEventListener('click', function () { show(true); });
    var wrap = el('div', { class: 'pc-cmp stack' }, el('div', { class: 'seg', role: 'group' }, bB, bA), el('p', { class: 'small muted mb0', text: t('cmp_hint') }), img);
    wrap.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { show(img.src === R.beforeUrl); e.preventDefault(); } });
    show(true);
    EDU.modal(wrap, { title: t('compare') });
    setTimeout(function () { bA.focus(); }, 30);
  }

  /* ------------------------------------------------------------------ render: photos -> PDF */
  function renderImgs() {
    enableAll('p-img');
    var n = I.items.length;
    $('#iDrop').hidden = n > 0;
    $('#iListWrap').hidden = n === 0;
    $('#iCount').textContent = t('i_count', { n: EDU.fmt(n) });
    var list = $('#iList'), focusId = document.activeElement && document.activeElement.getAttribute('data-fid');
    list.textContent = '';
    I.items.forEach(function (item, i) { list.appendChild(tile(item, i, n)); });
    if (focusId) { var f = list.querySelector('[data-fid="' + focusId + '"]'); if (f && !f.disabled) f.focus(); }

    syncSeg('iSize', S.iSize); syncSeg('iOrient', S.iOrient); syncSeg('iMargin', S.iMargin);
    syncSeg('iPer', S.iPer); syncSeg('iLook', S.iLook);
    var fit1 = S.iSize === 'fit' && S.iPer === 1;
    $$('#iOrient button').forEach(function (b) { b.disabled = fit1; });
    $('#iCardRow').hidden = S.iPer !== 2;
    $('#iCard').checked = S.iCard;
    var note = S.iPer === 2 && S.iSize === 'fit' ? t('i_fit_2up') : fit1 ? t('i_fit_note') : '';
    $('#iFitNote').textContent = note;

    var sel = $('#iLimit');
    sel.textContent = '';
    LIMITS.forEach(function (kb) { sel.appendChild(el('option', { value: kb, text: kb ? t('limit_under', { x: kbLabel(kb) }) : t('no_limit') })); });
    sel.value = String(S.iLimit);
    if (document.activeElement !== $('#iName')) $('#iName').value = I.name;
    $('#iName').placeholder = t('i_name_ph');

    var pages = n ? layoutPages(I.items) : [];
    $('#iPagesBadge').textContent = n ? pagesText(pages.length) : '';
    drawLayout(pages);
    renderIResult();
    lockPanel('i');
    paintProg('i');
  }
  function tile(item, i, n) {
    var up = iconBtn('↑', 'i_up', function () { moveItem(i, i - 1); }); up.disabled = i === 0; up.setAttribute('data-fid', item.id + '-up');
    var dn = iconBtn('↓', 'i_down', function () { moveItem(i, i + 1); }); dn.disabled = i === n - 1; dn.setAttribute('data-fid', item.id + '-dn');
    var rot = iconBtn('⟳', 'i_rotate', function () { item.rot = (item.rot + 90) % 360; makeView(item); I.result = null; dropUrls('i'); renderImgs(); }); rot.setAttribute('data-fid', item.id + '-rot');
    var rm = iconBtn('✕', 'remove', function () { I.items.splice(i, 1); I.result = null; dropUrls('i'); if (!I.items.length) I.name = ''; renderImgs(); var nx = $('#iList [data-fid$="-rm"]'); if (nx) nx.focus(); });
    rm.setAttribute('data-fid', item.id + '-rm');
    var d = effDims(item);
    var box = el('div', { class: 'pc-tile', draggable: 'true', 'data-id': item.id },
      el('div', { class: 'pc-tthumb' }, item.view, el('span', { class: 'pc-num', 'aria-hidden': 'true', text: EDU.fmt(i + 1) })),
      el('div', { class: 'pc-tinfo' },
        el('div', { class: 'pc-tname no-i18n', dir: 'auto', title: item.name, text: item.name }),
        el('div', { class: 'tiny muted pc-meta', text: ltr(EDU.fmt(d.w) + ' × ' + EDU.fmt(d.h) + ' px') }),
        el('div', { class: 'pc-tbtns' }, up, dn, rot, rm)));
    box.addEventListener('dragstart', function (e) { if (jobs.i) { e.preventDefault(); return; } dragId = item.id; box.classList.add('drag'); try { e.dataTransfer.setData('text/plain', item.id); e.dataTransfer.effectAllowed = 'move'; } catch (x) { } });
    box.addEventListener('dragend', function () { dragId = null; box.classList.remove('drag'); $$('.pc-tile.dropto').forEach(function (x) { x.classList.remove('dropto'); }); });
    box.addEventListener('dragover', function (e) { if (dragId && dragId !== item.id) { e.preventDefault(); box.classList.add('dropto'); } });
    box.addEventListener('dragleave', function () { box.classList.remove('dropto'); });
    box.addEventListener('drop', function (e) {
      if (!dragId) return;
      e.preventDefault(); e.stopPropagation();
      var from = I.items.findIndex(function (x) { return x.id === dragId; }), to = I.items.indexOf(item);
      dragId = null;
      if (from >= 0 && to >= 0 && from !== to) moveItem(from, to);
    });
    return box;
  }
  var dragId = null;
  function moveItem(from, to) {
    if (to < 0 || to >= I.items.length) return;
    var it = I.items.splice(from, 1)[0];
    I.items.splice(to, 0, it);
    I.result = null; dropUrls('i');
    renderImgs();
  }
  function drawLayout(pages) {
    var cv = $('#iLayout');
    var cssW = Math.max(220, Math.round(cv.getBoundingClientRect().width || (cv.parentElement.clientWidth - 32) || 300));
    var cssH = Math.round(EDU.clamp(cssW * 0.55, 190, 300));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
    cv.style.height = cssH + 'px';
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    var font = getComputedStyle(document.body).fontFamily || 'sans-serif';
    var muted = EDU.css('--muted') || '#666', border = EDU.css('--border') || '#ccc', primary = EDU.css('--primary') || '#0b4f5c';
    if (!pages.length) {
      var ph0 = cssH - 36, pw0 = ph0 / 1.414, x0 = (cssW - pw0) / 2, y0 = 14;
      ctx.setLineDash([6, 5]); ctx.strokeStyle = muted; ctx.lineWidth = 1.5; ctx.strokeRect(x0, y0, pw0, ph0); ctx.setLineDash([]);
      ctx.fillStyle = muted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '600 13px ' + font;
      wrapText(ctx, t('i_empty'), cssW / 2, y0 + ph0 / 2, Math.max(80, pw0 - 14), 18);
      return;
    }
    var labelH = 22, maxH = cssH - labelH - 12, gap = 14;
    var tallest = Math.max.apply(null, pages.map(function (p) { return p.h; }));
    var k = maxH / tallest, shown = [], used = 0;
    for (var i = 0; i < pages.length; i++) {
      var w = pages[i].w * k;
      if (shown.length && used + gap + w > cssW - 50) break;
      used += (shown.length ? gap : 0) + w;
      shown.push(pages[i]);
    }
    var more = pages.length - shown.length;
    var x = Math.max(8, (cssW - used - (more ? 50 : 0)) / 2);
    if (document.documentElement.dir === 'rtl') { /* pages read right to left in Urdu */
      shown = shown.slice().reverse();
    }
    var startIdx = document.documentElement.dir === 'rtl' ? shown.length - 1 : 0;
    shown.forEach(function (p, j) {
      var pw = p.w * k, ph = p.h * k, y = 8 + (maxH - ph) / 2;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      ctx.fillStyle = '#fff'; ctx.fillRect(x, y, pw, ph);
      ctx.restore();
      ctx.strokeStyle = border; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, pw - 1, ph - 1);
      p.slots.forEach(function (s) { if (s.item.view && s.item.view.width) ctx.drawImage(s.item.view, x + s.x * k, y + s.y * k, Math.max(1, s.w * k), Math.max(1, s.h * k)); });
      var num = document.documentElement.dir === 'rtl' ? startIdx - j + 1 : j + 1;
      ctx.fillStyle = muted; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText(EDU.fmt(num), x + pw / 2, cssH - 8);
      x += pw + gap;
    });
    if (more) {
      ctx.fillStyle = primary; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 16px system-ui, sans-serif';
      var mx = document.documentElement.dir === 'rtl' ? 26 : Math.min(cssW - 26, x + 14);
      ctx.fillText('+' + EDU.fmt(more), mx, 8 + maxH / 2);
    }
  }
  function wrapText(ctx, text, cx, cy, maxW, lh) {
    var words = String(text).split(/\s+/), lines = [], line = '';
    words.forEach(function (w) { var test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; });
    if (line) lines.push(line);
    var y = cy - (lines.length - 1) * lh / 2;
    lines.forEach(function (l, i) { ctx.fillText(l, cx, y + i * lh); });
  }
  function renderIResult() {
    var box = $('#iResult'), R = I.result;
    box.textContent = '';
    ['data-bytes', 'data-pages'].forEach(function (a) { box.removeAttribute(a); });
    box.hidden = !R && !I.err;
    if (I.err) { box.setAttribute('data-state', 'error'); box.appendChild(msgBox(I.err === 'stopped' ? 'warning' : 'danger', t(I.err), 'iMsg', I.err)); return; }
    if (!R) { box.setAttribute('data-state', 'empty'); return; }
    box.setAttribute('data-state', 'done');
    box.setAttribute('data-bytes', R.size);
    box.setAttribute('data-pages', R.pages);
    box.appendChild(el('div', { class: 'pc-big' }, el('span', { 'aria-hidden': 'true', text: '📄 ' }), el('bdi', { text: fmtSize(R.size) })));
    box.appendChild(el('div', { class: 'row', style: { gap: '6px' } }, el('span', { class: 'badge', text: pagesText(R.pages) }), el('span', { class: 'badge no-i18n', dir: 'auto', text: R.name })));
    box.appendChild(R.over
      ? msgBox('warning', '⚠ ' + t('i_over', { size: fmtSize(R.size), to: kbLabel(R.kb) }), 'iMsg', 'over')
      : msgBox('success', '✓ ' + t('i_done'), 'iMsg', 'ok'));
    var dl = downloadBtn(R.url, R.name, 'download_pdf');
    dl.id = 'iDownload';
    box.appendChild(el('div', { class: 'pc-actions' }, dl, openBtn(R.url)));
  }

  /* ------------------------------------------------------------------ render: PDF -> images */
  function buildPageGrid() {
    var grid = $('#jPages'), gen = J.gen;
    grid.textContent = '';
    if (pageObserver) pageObserver.disconnect();
    if (!J.file) return;
    pageObserver = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { pageObserver.unobserve(e.target); queueThumb(e.target, gen); } });
    }, { root: grid, rootMargin: '300px' }) : null;
    for (var n = 1; n <= J.file.pages; n++) {
      var b = el('button', { type: 'button', class: 'pc-page', 'data-n': n, 'aria-pressed': String(!!J.sel[n - 1]), 'aria-label': t('page_n', { n: EDU.fmt(n) }) },
        el('span', { class: 'pc-ph', 'aria-hidden': 'true' }),
        el('span', { class: 'pc-pn', 'aria-hidden': 'true', text: EDU.fmt(n) }),
        el('span', { class: 'pc-tick', 'aria-hidden': 'true', text: '✓' }));
      grid.appendChild(b);
      if (pageObserver) pageObserver.observe(b); else queueThumb(b, gen);
    }
  }
  var pageObserver = null, thumbQueue = [], thumbBusy = false;
  function queueThumb(btn, gen) { thumbQueue.push({ btn: btn, gen: gen }); pumpThumbs(); }
  async function pumpThumbs() {
    if (thumbBusy) return;
    thumbBusy = true;
    while (thumbQueue.length) {
      var it = thumbQueue.shift();
      if (it.gen !== J.gen || !J.pdf) continue;
      try {
        var r = await renderPage(J.pdf, +it.btn.getAttribute('data-n'), { width: 150 });
        var ph = it.btn.querySelector('.pc-ph');
        if (it.gen === J.gen && ph) { r.canvas.setAttribute('aria-hidden', 'true'); ph.replaceWith(r.canvas); } else free(r.canvas);
      } catch (e) { }
    }
    thumbBusy = false;
  }
  function syncPageGrid() {
    $$('#jPages .pc-page').forEach(function (b) {
      var n = +b.getAttribute('data-n');
      b.setAttribute('aria-pressed', String(!!J.sel[n - 1]));
      b.setAttribute('aria-label', t('page_n', { n: EDU.fmt(n) }));
    });
  }
  function renderJpg() {
    enableAll('p-jpg');
    $('#jDrop').hidden = !!J.file;
    fileInfo($('#jInfo'), J.file, function () { $('#jFile').click(); }, function () { closeJ(); renderJpg(); });
    syncSeg('jFmt', S.jFmt); syncSeg('jDpi', S.jDpi);
    var has = !!J.file;
    $('#jPagesEmpty').hidden = has;
    $('#jPages').hidden = !has;
    var cnt = J.sel.filter(Boolean).length;
    $('#jSelCount').textContent = has ? t('j_sel', { n: EDU.fmt(cnt), total: EDU.fmt(J.file.pages) }) : '';
    $('#jRange').disabled = $('#jAll').disabled = $('#jNone').disabled = !has;
    if (has && document.activeElement !== $('#jRange')) $('#jRange').value = rangeText(J.sel);
    if (!has) $('#jRange').value = '';
    syncPageGrid();
    renderJResult();
    lockPanel('j');
    paintProg('j');
  }
  function renderJResult() {
    var box = $('#jResult');
    box.textContent = '';
    box.removeAttribute('data-count');
    var err = J.err;
    box.hidden = !err && !J.outs.length;
    if (err === 'reading') { box.hidden = false; box.setAttribute('data-state', 'reading'); box.appendChild(readingBox()); return; }
    if (err) { box.setAttribute('data-state', 'error'); box.appendChild(msgBox(err === 'stopped' ? 'warning' : 'danger', t(err), 'jMsg', err)); }
    if (!J.outs.length) { if (!err) box.setAttribute('data-state', 'empty'); return; }
    if (!err) box.setAttribute('data-state', 'done');
    box.setAttribute('data-count', J.outs.length);
    var total = J.outs.reduce(function (s, o) { return s + o.size; }, 0);
    box.appendChild(el('div', { class: 'row spread' },
      el('h3', { class: 'mb0', text: '✓ ' + t('j_done', { n: EDU.fmt(J.outs.length), size: fmtSize(total) }) })));
    var acts = el('div', { class: 'pc-actions' });
    if (J.outs.length === 1) {
      var one = downloadBtn(J.outs[0].url, J.outs[0].name, 'download');
      one.id = 'jOne';
      acts.appendChild(one);
    } else {
      acts.appendChild(el('button', { class: 'btn btn-primary btn-lg', type: 'button', id: 'jZip', onclick: downloadZip }, el('span', { 'aria-hidden': 'true', text: '🗂️' }), ' ', el('span', { text: t('j_zip') })));
      acts.appendChild(el('button', { class: 'btn', type: 'button', id: 'jEach', onclick: saveEach }, el('span', { 'aria-hidden': 'true', text: '⬇' }), ' ', el('span', { text: t('j_each') })));
    }
    box.appendChild(acts);
    var grid = el('div', { class: 'pc-outs' });
    J.outs.forEach(function (o) {
      grid.appendChild(el('div', { class: 'pc-out', 'data-w': o.w, 'data-h': o.h, 'data-n': o.n },
        el('img', { src: o.url, alt: t('page_n', { n: EDU.fmt(o.n) }), loading: 'lazy' }),
        el('div', { class: 'small', style: { fontWeight: '700' }, text: t('page_n', { n: EDU.fmt(o.n) }) }),
        el('div', { class: 'tiny muted pc-meta', text: ltr(EDU.fmt(o.w) + ' × ' + EDU.fmt(o.h) + ' px') + ' · ' + fmtSize(o.size) }),
        el('a', { class: 'btn btn-sm', href: o.url, download: o.name }, el('span', { 'aria-hidden': 'true', text: '⬇ ' }), el('span', { text: t('download') }))));
    });
    box.appendChild(grid);
  }

  /* ------------------------------------------------------------------ render: unlock */
  function renderUnlock() {
    enableAll('p-unlock');
    $('#uDrop').hidden = !!U.file;
    fileInfo($('#uInfo'), U.file, function () { $('#uFile').click(); }, function () { dropUrls('u'); U.file = null; U.result = null; U.err = null; U.kind = ''; renderUnlock(); });
    var st = $('#uStatus');
    st.textContent = ''; st.className = 'mb0 pc-msg'; st.removeAttribute('data-kind');
    var status = U.err === 'reading' ? null : U.err ? [U.err === 'stopped' ? 'warning' : 'danger', U.err] : U.kind === 'user' ? ['success', 'u_unlocked'] : U.kind === 'owner' ? ['warning', 'u_owner'] : U.kind === 'none' ? ['', 'u_none'] : null;
    if (U.err === 'reading') st.appendChild(readingBox());
    if (status) {
      st.className = 'mb0 pc-msg callout ' + status[0];
      st.setAttribute('data-kind', U.err ? U.err : U.kind);
      st.textContent = (U.kind === 'user' && !U.err ? '🔓 ' : '') + t(status[1]);
    }
    syncSeg('uDpi', S.uDpi);
    $('#uSaveBox').hidden = !U.file || U.kind === 'none';
    var box = $('#uResult'), R = U.result;
    box.textContent = '';
    box.removeAttribute('data-bytes');
    if (R) {
      box.setAttribute('data-state', 'done');
      box.setAttribute('data-bytes', R.size);
      box.appendChild(el('div', { class: 'pc-big' }, el('span', { 'aria-hidden': 'true', text: '🔓 ' }), el('bdi', { text: fmtSize(R.size) })));
      box.appendChild(msgBox('success', '✓ ' + t('u_done', { pages: pagesText(R.pages) }), 'uMsg', 'done'));
      if (U.file && U.file.thumbUrl) box.appendChild(el('div', { class: 'pc-ba', style: { gridTemplateColumns: 'minmax(0,1fr)' } }, figure(U.file.thumbUrl, t('page_n', { n: EDU.fmt(1) }))));
      var dl = downloadBtn(R.url, R.name, 'download_pdf');
      dl.id = 'uDownload';
      box.appendChild(el('div', { class: 'pc-actions' }, dl, openBtn(R.url),
        el('button', { class: 'btn', type: 'button', id: 'uToCompress', onclick: sendToCompress }, el('span', { 'aria-hidden': 'true', text: '🗜️' }), ' ', el('span', { text: t('u_compress') }))));
      box.appendChild(el('p', { class: 'small muted mb0', text: 'ℹ️ ' + t('u_note') }));
    } else if (U.file && U.file.thumbUrl) {
      box.setAttribute('data-state', 'file');
      box.appendChild(el('div', { class: 'pc-ba', style: { gridTemplateColumns: 'minmax(0,1fr)' } }, figure(U.file.thumbUrl, t('page_n', { n: EDU.fmt(1) }) + ' · ' + pagesText(U.file.pages))));
    } else {
      box.setAttribute('data-state', 'empty');
      box.appendChild(emptyBox('🔓', 'u_empty'));
    }
    lockPanel('u');
    paintProg('u');
  }

  /* ------------------------------------------------------------------ tabs */
  function selectTab(name, focus, byAddress) {
    S.tab = oneOf(name, TABS, 'compress');
    save();
    TABS.forEach(function (tb) {
      var b = $('#tab-' + tb), on = tb === S.tab;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      $('#p-' + tb).hidden = !on;
    });
    if (focus) $('#tab-' + S.tab).focus();
    if (!byAddress) try { history.replaceState(history.state, '', location.pathname + location.search + '#' + HASH[S.tab]); } catch (e) { }
    if (S.tab === 'img') drawLayout(I.items.length ? layoutPages(I.items) : []);
  }
  $('#tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) selectTab(b.getAttribute('data-tab')); });
  $('#tabs').addEventListener('keydown', function (e) {
    var i = TABS.indexOf(S.tab), rtl = document.documentElement.dir === 'rtl', d = 0;
    if (e.key === 'ArrowRight') d = rtl ? -1 : 1;
    else if (e.key === 'ArrowLeft') d = rtl ? 1 : -1;
    else if (e.key === 'Home') { selectTab(TABS[0], true); e.preventDefault(); return; }
    else if (e.key === 'End') { selectTab(TABS[TABS.length - 1], true); e.preventDefault(); return; }
    if (!d) return;
    e.preventDefault();
    selectTab(TABS[(i + d + TABS.length) % TABS.length], true);
  });

  /* ------------------------------------------------------------------ events */
  function onPick(input, fn) {
    input.addEventListener('change', function () {
      var files = input.files;
      if (files && files.length) fn(files);
      input.value = '';
    });
  }
  $('#cPick').addEventListener('click', function () { $('#cFile').click(); });
  $('#iPick').addEventListener('click', function () { $('#iFile').click(); });
  $('#iMore').addEventListener('click', function () { $('#iFile').click(); });
  $('#jPick').addEventListener('click', function () { $('#jFile').click(); });
  $('#uPick').addEventListener('click', function () { $('#uFile').click(); });
  onPick($('#cFile'), function (f) { loadCompress(f[0]); });
  onPick($('#iFile'), function (f) { addImages(f); });
  onPick($('#jFile'), function (f) { loadJpg(f[0]); });
  onPick($('#uFile'), function (f) { loadUnlock(f[0]); });

  /* drag and drop files onto a tool */
  function hasFiles(e) { var ty = e.dataTransfer && e.dataTransfer.types; return !!ty && Array.prototype.indexOf.call(ty, 'Files') >= 0; }
  $$('.pc-panel').forEach(function (p) {
    p.addEventListener('dragover', function (e) { if (!hasFiles(e)) return; e.preventDefault(); p.classList.add('pc-over'); });
    p.addEventListener('dragleave', function (e) { if (!p.contains(e.relatedTarget)) p.classList.remove('pc-over'); });
    p.addEventListener('drop', function (e) {
      if (!hasFiles(e)) return;
      e.preventDefault();
      p.classList.remove('pc-over');
      var files = e.dataTransfer.files;
      if (!files || !files.length) return;
      if (p.id === 'p-img') addImages(files);
      else if (p.id === 'p-compress') loadCompress(files[0]);
      else if (p.id === 'p-jpg') loadJpg(files[0]);
      else loadUnlock(files[0]);
    });
  });
  /* a file dropped next to a tool must not replace the page */
  window.addEventListener('dragover', function (e) { if (hasFiles(e)) e.preventDefault(); });
  window.addEventListener('drop', function (e) { if (hasFiles(e)) e.preventDefault(); });
  /* paste screenshots / copied photos straight into "JPG to PDF" */
  document.addEventListener('paste', function (e) {
    if (S.tab !== 'img' || !e.clipboardData) return;
    var files = [];
    Array.prototype.forEach.call(e.clipboardData.items || [], function (it) {
      if (it.kind === 'file' && /^image\//.test(it.type)) { var f = it.getAsFile(); if (f) files.push(new File([f], 'pasted-' + (I.items.length + files.length + 1) + '.' + (it.type.split('/')[1] || 'png').replace('jpeg', 'jpg'), { type: it.type })); }
    });
    if (files.length) { e.preventDefault(); addImages(files); }
  });

  /* compress */
  $('#cCustom').addEventListener('input', function () {
    var v = parseInt(this.value, 10);
    if (v >= 10 && v <= 100000) { S.cCustom = v; save(); if (C.result) { C.result = null; dropUrls('c'); renderCResult(); } renderAim(); }
  });
  /* a size outside 10-100000 KB (or an empty box) is corrected in the box itself, so the size shown is the
     size used (typing 5 used to keep the old 300 KB silently) */
  function commitCustom() {
    var box = $('#cCustom'), v = parseInt(box.value, 10);
    if (isNaN(v)) v = S.cCustom;
    v = EDU.clamp(v, 10, 100000);
    if (v !== S.cCustom) { S.cCustom = v; save(); if (C.result) { C.result = null; dropUrls('c'); renderCResult(); } }
    box.value = v;
    renderAim();
  }
  /* leaving the box by pressing Compress: correct it after the click, otherwise the changed hint above the
     button moves the button away from the pointer and the click is lost */
  var pointerIsDown = false;
  document.addEventListener('pointerdown', function () { pointerIsDown = true; }, true);
  ['pointerup', 'pointercancel'].forEach(function (ev) { document.addEventListener(ev, function () { pointerIsDown = false; }, true); });
  $('#cCustom').addEventListener('change', function () {
    if (!pointerIsDown) { commitCustom(); return; }
    var later = function () { document.removeEventListener('pointerup', later, true); document.removeEventListener('pointercancel', later, true); setTimeout(commitCustom, 0); };
    document.addEventListener('pointerup', later, true);
    document.addEventListener('pointercancel', later, true);
  });
  $('#cCustom').addEventListener('keydown', function (e) { if (e.key === 'Enter') { commitCustom(); runCompress(); } });
  $$('input[name="cMode"]').forEach(function (r) {
    r.addEventListener('change', function () { if (r.checked) { S.cMode = r.value; save(); renderCompress(); } });
  });
  $('#cGray').addEventListener('change', function () { S.cGray = this.checked; save(); });
  $('#cGo').addEventListener('click', runCompress);
  $('#cStop').addEventListener('click', function () { if (jobs.c) jobs.c.cancelled = true; });

  /* photos */
  function bindSeg(id, key, num) {
    $('#' + id).addEventListener('click', function (e) {
      var b = e.target.closest('button[data-v]');
      if (!b || b.disabled) return;
      var v = b.getAttribute('data-v');
      S[key] = num ? +v : v;
      save();
      if (key === 'iLook') I.items.forEach(makeView);
      if (key.charAt(0) === 'i') { I.result = null; dropUrls('i'); renderImgs(); }
      else if (key.charAt(0) === 'j') renderJpg();
      else renderUnlock();
    });
  }
  bindSeg('iSize', 'iSize'); bindSeg('iOrient', 'iOrient'); bindSeg('iMargin', 'iMargin');
  bindSeg('iPer', 'iPer', true); bindSeg('iLook', 'iLook');
  bindSeg('jFmt', 'jFmt'); bindSeg('jDpi', 'jDpi', true); bindSeg('uDpi', 'uDpi', true);
  $('#iCard').addEventListener('change', function () { S.iCard = this.checked; save(); I.result = null; dropUrls('i'); renderImgs(); });
  $('#iLimit').addEventListener('change', function () { S.iLimit = +this.value; save(); I.result = null; dropUrls('i'); renderIResult(); });
  $('#iName').addEventListener('input', function () { I.name = this.value; if (I.result) { I.result.name = (cleanName(I.name) || 'photos') + '.pdf'; renderIResult(); } });
  $('#iName').addEventListener('keydown', function (e) { if (e.key === 'Enter') runImages(); });
  $('#iSort').addEventListener('click', function () {
    I.items.sort(function (a, b) { return String(a.name).localeCompare(String(b.name), undefined, { numeric: true, sensitivity: 'base' }); });
    I.result = null; dropUrls('i'); renderImgs();
  });
  $('#iClear').addEventListener('click', function () {
    if (!I.items.length || !confirm(t('i_clear_q'))) return;
    I.items = []; I.result = null; I.err = null; I.name = ''; dropUrls('i'); renderImgs();
  });
  $('#iGo').addEventListener('click', runImages);
  $('#iStop').addEventListener('click', function () { if (jobs.i) jobs.i.cancelled = true; });

  /* pdf -> jpg */
  $('#jPages').addEventListener('click', function (e) {
    var b = e.target.closest('.pc-page');
    if (!b || jobs.j) return;
    var n = +b.getAttribute('data-n');
    J.sel[n - 1] = !J.sel[n - 1];
    $('#jRangeMsg').textContent = '';
    renderJpg();
  });
  $('#jRange').addEventListener('input', function () {
    if (!J.file) return;
    var sel = parseRange(this.value, J.file.pages);
    $('#jRangeMsg').textContent = sel || !this.value.trim() ? '' : t('j_range_bad', { n: EDU.fmt(J.file.pages) });
    if (sel) { J.sel = sel; renderJpg(); }
  });
  $('#jRange').addEventListener('keydown', function (e) { if (e.key === 'Enter') runJpg(); });
  $('#jAll').addEventListener('click', function () { J.sel = J.sel.map(function () { return true; }); $('#jRangeMsg').textContent = ''; renderJpg(); });
  $('#jNone').addEventListener('click', function () { J.sel = J.sel.map(function () { return false; }); $('#jRangeMsg').textContent = ''; renderJpg(); });
  $('#jGo').addEventListener('click', runJpg);
  $('#jStop').addEventListener('click', function () { if (jobs.j) jobs.j.cancelled = true; });

  /* unlock */
  $('#uGo').addEventListener('click', runUnlock);
  $('#uStop').addEventListener('click', function () { if (jobs.u) jobs.u.cancelled = true; });

  $('#engineRetry').addEventListener('click', function () { engine().catch(function () { }); });
  $('#resetAll').addEventListener('click', function () {
    if (!confirm(t('confirm_reset'))) return;
    TABS.forEach(function (tb) { var k = KEY_OF[tb]; if (jobs[k]) jobs[k].cancelled = true; });
    loadGen.c++; loadGen.u++;
    S = Object.assign({}, DEF);
    save();
    dropUrls('c'); dropUrls('i'); dropUrls('u');
    C.file = null; C.result = null; C.err = null;
    I.items = []; I.result = null; I.err = null; I.name = '';
    closeJ();
    U.file = null; U.result = null; U.err = null; U.kind = '';
    renderAll();
    selectTab('compress');
  });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (S.tab === 'img') drawLayout(I.items.length ? layoutPages(I.items) : []); }, 150);
  });
  EDU.onTheme(function () { if (S.tab === 'img') drawLayout(I.items.length ? layoutPages(I.items) : []); });

  /* ------------------------------------------------------------------ start */
  function renderAll() {
    renderEngine();
    renderCompress();
    renderImgs();
    renderJpg();
    renderUnlock();
  }
  EDU.init({ slug: SLUG, title: 'app_title', waKey: 'shell_wa_tool' });
  EDU.onLang(renderAll);
  renderAll();
  /* a part by its address: the four names above, and #id-card = both sides of a card on one page, in the real size of a card */
  var PART = { 'id-card': 'card' }; TABS.forEach(function (tb) { PART[HASH[tb]] = tb; });
  if (!EDU.part(PART, function (what) {
    if (what === 'card') { lend('iPer', 2); lend('iCard', true); if (S.iSize === 'fit') lend('iSize', 'a4'); I.result = null; dropUrls('i'); renderImgs(); }
    selectTab(what === 'card' ? 'img' : what, false, true);
  }).name) selectTab(S.tab);
  engine().catch(function () { });

  /* hooks for the automated test (read-only views of the current results) */
  window.PDFCC = {
    result: function (k) { return { c: C.result, i: I.result, u: U.result }[k] || null; },
    layout: function () { return layoutPages(I.items).map(function (p) { return { w: p.w, h: p.h, slots: p.slots.length }; }); }
  };
})();
