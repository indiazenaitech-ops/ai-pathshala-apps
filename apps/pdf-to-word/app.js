/* PDF to Word, Word to PDF: the page. The work itself is in raw, letters, read, layout, model, write, convert (PDF -> .docx)
   and word.js (.docx -> sheets of paper: the preview, and everything that is printed). Nothing leaves the device: the only things
   fetched are the PDF engine of the other PDF tools here and, for a few files, its lists of letters. */
(function () {
  'use strict';
  var t = EDU.t, el = EDU.el, $ = EDU.$, store = EDU.store('pdf-to-word');
  var CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/', LIB = { pdf: CDN + 'build/pdf.min.js', worker: CDN + 'build/pdf.worker.min.js', cmaps: CDN + 'cmaps/', fonts: CDN + 'standard_fonts/' };
  var MAX = 250 * 1048576;
  var S = { mode: 'a', job: 0, stop: false, busy: false, a: null, b: null, clean: store.get('clean', false) === true, view: 'word', page: 0, zoomA: false, zoomB: false, err: null, work: null };
  function code(c) { var e = new Error(c); e.code = c; return e; }
  function show(e, on) { if (typeof e === 'string') e = $(e); if (e.hidden === !!on) e.hidden = !on; }
  function text(e, s) { if (typeof e === 'string') e = $(e); if (e.textContent !== s) e.textContent = s; }
  function size(b) { return b < 1e6 ? EDU.fmt(Math.max(1, Math.round(b / 1000))) + ' KB' : EDU.fmt(b / 1e6, { maximumFractionDigits: 1 }) + ' MB'; }
  function bare(name) { return String(name || '').replace(/\.[^.\/\\]{1,5}$/, '').replace(/(\.(pdf|docx?))+$/i, '').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/^[.\s]+/, '').slice(0, 120).replace(/[.\s]+$/, '') || 'file'; }

  /* ------------------------------------------------------------------ the PDF engine: the one of the other PDF tools here */
  var engineP = null, worker = null, krutiP = null;
  function script(src, ok) {
    return new Promise(function (res, rej) {
      if (ok()) return res();
      var s = document.createElement('script'); s.src = src; s.async = true; if (/^https:/.test(src)) s.crossOrigin = 'anonymous';
      var timer = setTimeout(function () { s.remove(); rej(code('engine')); }, 60000);
      s.onload = function () { clearTimeout(timer); ok() ? res() : rej(code('engine')); }; s.onerror = function () { clearTimeout(timer); s.remove(); rej(code('engine')); };
      document.head.appendChild(s);
    });
  }
  /* its two files are read piece by piece: a phone line that falls silent is noticed after 20 seconds and tried again. The second one becomes an address of our own: a worker
     that is given the outside address starts even when nothing can be fetched there, and then never answers */
  var RAW = [320004, 1087212], came = [0, 0], workerUrl = '';
  function fetchCode(k, left) {
    var off = window.AbortController ? new AbortController() : null, timer = 0;
    function alive() { clearTimeout(timer); timer = setTimeout(function () { if (off) off.abort(); }, 20000); }
    came[k] = 0; alive();
    return fetch(k ? LIB.worker : LIB.pdf, off ? { signal: off.signal } : {}).then(function (r) {
      if (!r.ok) throw 0; if (!r.body || !r.body.getReader) return r.blob();
      var rd = r.body.getReader(), parts = [];
      return (function next() { return rd.read().then(function (x) { if (x.done) return new Blob(parts); alive(); parts.push(x.value); came[k] += x.value.length; coming(); return next(); }); })();
    }).then(function (b) { clearTimeout(timer); if (b.size < 1e5) throw 0; return URL.createObjectURL(new Blob([b], { type: 'application/javascript' })); })
      .catch(function () { clearTimeout(timer); if (!left) throw code('engine'); return new Promise(function (r) { setTimeout(r, 600); }).then(function () { return fetchCode(k, left - 1); }); });
  }
  function coming() { if (S.busy && !(S.work && S.work.of)) $('#workBar').firstElementChild.style.width = Math.min(100, Math.round(100 * (came[0] + came[1]) / (RAW[0] + RAW[1]))) + '%'; }
  function pdfCode() {
    if (window.pdfjsLib) return Promise.resolve();
    return fetchCode(0, 2).then(function (u) { return script(u, function () { return !!window.pdfjsLib; }).then(function () { URL.revokeObjectURL(u); }); });
  }
  function engine() {
    if (engineP) return engineP;
    $('#app').setAttribute('data-engine', 'loading');
    engineP = Promise.all([pdfCode(), workerUrl ? null : fetchCode(1, 2).then(function (u) { workerUrl = u; })]).then(function () {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl; $('#app').setAttribute('data-engine', 'ready'); warm();
    }).catch(function (e) { engineP = null; $('#app').setAttribute('data-engine', 'failed'); throw e && e.code ? e : code('engine'); });
    return engineP;
  }
  /* Stop works at once, also while the engine is still on its way */
  function orStop(p) { return new Promise(function (res, rej) { var i = setInterval(function () { if (S.stop) { clearInterval(i); rej(code('stopped')); } }, 80); p.then(function (v) { clearInterval(i); res(v); }, function (e) { clearInterval(i); rej(e); }); }); }
  function getWorker() {
    if (worker && !worker.destroyed) return worker;
    var w = null; try { w = new Worker(workerUrl, { name: 'pw-worker' }); } catch (e) { w = null; }
    return worker = w ? new window.pdfjsLib.PDFWorker({ port: w }) : new window.pdfjsLib.PDFWorker({ name: 'pw-worker' });
  }
  /* the first visit comes before the site's own memory for files works: put the engine there, so that it works offline later */
  function warm() {
    try {
      if (location.protocol !== 'https:' || !window.caches || !('serviceWorker' in navigator)) return;
      setTimeout(function () { caches.open('edu-apps-v1').then(function (c) { [LIB.pdf, LIB.worker].forEach(function (u) { c.match(u).then(function (hit) { if (!hit) return c.add(u); }).catch(function () { }); }); }).catch(function () { }); }, 5000);
    } catch (e) { }
  }
  /* old Hindi letters (Kruti Dev): the engine of our own converter, fetched only when such a file comes, and only in India */
  function kruti() {
    if (EDU.abroad) return Promise.resolve(null);
    krutiP = krutiP || script('../krutidev-unicode/convert.js', function () { return !!window.KRUTI; }).then(function () { return function (s) { return window.KRUTI.toUnicode(s).text; }; }).catch(function () { krutiP = null; return null; });
    return krutiP;
  }

  /* ------------------------------------------------------------------ messages */
  function fail(c, again) { S.err = c; S.again = again || null; message(); if (S.err) { $('#err').scrollIntoView({ block: 'nearest' }); } }
  function message() { var c = S.err; show('#err', !!c); if (!c) return; text('#errTxt', t(c)); show('#retry', !!S.again); }
  function errorKey(e) {
    var c = e && (e.code || e.message) || '', n = e && e.name || '';
    if (c === 'engine') return 'eng_failed'; if (c === 'olddoc') return 'old_doc'; if (c === 'locked') return 'locked_doc'; if (c === 'notdocx') return 'not_docx'; if (c === 'toobig' || e instanceof RangeError || /memory|allocation|too big/i.test(c)) return 'too_big';
    if (n === 'UnknownErrorException' && /memory/i.test(c)) return 'too_big'; return S.mode === 'a' ? 'bad_pdf' : 'bad_doc';
  }

  /* ------------------------------------------------------------------ what is on the screen */
  function screen() {
    var a = S.mode === 'a', busy = S.busy;
    $('#mA').setAttribute('aria-pressed', String(a)); $('#mB').setAttribute('aria-pressed', String(!a));
    show('#work', busy); show('#startA', a && !S.a && !busy); show('#startB', !a && !S.b && !busy); show('#doneA', a && !!S.a && !busy); show('#doneB', !a && !!S.b && !busy);
  }
  function progress(n, of) { S.work = { n: n, of: of }; var p = of ? Math.round(100 * n / of) : 0; $('#workBar').firstElementChild.style.width = p + '%'; $('#workBar').setAttribute('aria-valuenow', p); text('#workTxt', of ? t('page_of', { n: EDU.fmt(Math.min(of, n + (n < of ? 1 : 0))), total: EDU.fmt(of) }) : t('wait')); }
  function start(name) { S.job++; S.stop = false; S.busy = true; S.err = null; message(); text('#workName', name); progress(0, 0); screen(); return S.job; }
  function end() { S.busy = false; screen(); }

  /* ================================================================== PDF -> Word */
  function ask(name, wrong) {
    return new Promise(function (resolve) {
      var done = false, input = el('input', { type: 'password', id: 'pwInput', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': 'pwErr' }), eye = el('input', { type: 'checkbox', id: 'pwShow' }), close;
      var form = el('form', { class: 'stack', id: 'pwForm' },
        el('p', { class: 'pw-name no-i18n', dir: 'auto', text: name }), el('p', { class: 'mb0', text: t('pw_body') }),
        el('label', { class: 'field' }, el('span', { text: t('pw_label') }), input), el('label', { class: 'check' }, eye, el('span', { text: t('pw_show') })),
        el('p', { class: 'small mb0', id: 'pwErr', role: 'alert', style: { color: 'var(--danger)' }, text: wrong ? t('pw_wrong') : '' }), EDU.abroad ? null : el('p', { class: 'callout small mb0', text: t('pw_hint') }), el('p', { class: 'small muted mb0', text: '🔒 ' + t('pw_own') }),
        el('div', { class: 'row' }, el('button', { class: 'btn btn-primary', type: 'submit', id: 'pwOk', text: t('pw_unlock') }), el('button', { class: 'btn', type: 'button', id: 'pwNo', text: t('cancel'), onclick: function () { close(); } })));
      eye.addEventListener('change', function () { input.type = eye.checked ? 'text' : 'password'; input.focus(); });
      form.addEventListener('submit', function (e) { e.preventDefault(); if (!input.value) { input.focus(); return; } done = true; var v = input.value; close(); resolve(v); });
      close = EDU.modal(form, { title: '🔒 ' + t('pw_title'), onClose: function () { if (!done) { done = true; resolve(null); } } }); setTimeout(function () { input.focus(); }, 30);
    });
  }
  function openPdf(bytes, name) {
    return new Promise(function (resolve, reject) {
      var lib = window.pdfjsLib, over = false, task = lib.getDocument({ data: bytes.slice(), worker: getWorker(), isEvalSupported: false, fontExtraProperties: true, cMapUrl: LIB.cmaps, cMapPacked: true, standardFontDataUrl: LIB.fonts });
      task.onPassword = function (update, reason) { ask(name, reason === lib.PasswordResponses.INCORRECT_PASSWORD).then(function (pw) { if (pw === null) { over = true; task.destroy(); reject(code('cancel')); return; } update(pw); }); };
      task.promise.then(function (pdf) { if (!over) { over = true; resolve(pdf); } }, function (e) { if (!over) { over = true; reject(e); } });
    });
  }
  function isPdf(b) { for (var i = 0; i < Math.min(1024, b.length - 4); i++) if (b[i] === 37 && b[i + 1] === 80 && b[i + 2] === 68 && b[i + 3] === 70) return true; return false; }
  function isZip(b) { return b[0] === 80 && b[1] === 75; }
  function isOle(b) { return b[0] === 0xD0 && b[1] === 0xCF; }

  /* one way in for every file: a Word file chosen on the PDF side simply opens on the Word side, and the other way round */
  async function openFile(file, want) {
    if (!file || S.busy) return; S.err = null; message(); var bytes;
    if (file.size > MAX) return fail('too_big');
    try { bytes = new Uint8Array(await file.arrayBuffer()); } catch (e) { return fail(want === 'b' ? 'bad_doc' : 'bad_pdf'); }
    var side = isPdf(bytes) ? 'a' : isZip(bytes) || isOle(bytes) ? 'b' : ''; if (!side) return fail(want === 'b' ? 'not_docx' : 'not_pdf');
    S.mode = side; return side === 'a' ? fromPdf(bytes, file.name) : fromWord(bytes, file.name);
  }
  async function fromPdf(bytes, name) {
    var job = start(name), pdf = null;
    try {
      /* the file from before goes only when the new one is really open: a wrong password or a broken file takes nothing away */
      await orStop(engine()); pdf = await openPdf(bytes, name); if (S.stop) throw code('stopped');
      drop('a'); progress(0, pdf.numPages);
      var got = await window.CONVERT.pages(pdf, bytes, { from: 1, to: pdf.numPages, needKruti: kruti, stopped: function () { return S.stop || job !== S.job; }, onPage: progress });
      S.a = { name: name, pdf: pdf, got: got, n: pdf.numPages, from: 1, to: pdf.numPages }; S.page = 0; S.view = 'word'; S.zoomA = false; await make(); end(); await preview(); done('#grade');
    } catch (e) {
      if (pdf) { pdf.destroy(); drop('a'); } end(); var c = e && (e.code || e.message);
      if (c === 'cancel') return; if (c === 'stopped') { EDU.toast(t('stopped')); return; } if (c !== 'engine') console.warn('[pdf-to-word]', e && (e.stack || e.message)); fail(errorKey(e), c === 'engine' ? function () { fromPdf(bytes, name); } : null);
    }
  }
  function done(sel) { var e = $(sel); if (window.innerWidth < 900) window.scrollTo(0, 0); e.setAttribute('tabindex', '-1'); e.focus({ preventScroll: true }); }
  function drop(side) { var o = S[side]; if (!o) return; if (o.pdf) { try { o.pdf.destroy(); } catch (e) { } } if (o.word) o.word.close(); S[side] = null; $(side === 'a' ? '#stageA' : '#stageB').textContent = ''; }

  /* the Word file, made anew after every change of the choices */
  async function make() {
    var A = S.a, part = { pages: A.from === 1 && A.to === A.n ? A.got.pages : A.got.pages.slice(A.from - 1, A.to), media: A.got.media, ctx: A.got.ctx };
    var clean = S.clean, doc = window.CONVERT.build(part, { clean: clean }), g = window.CONVERT.grade(part, doc); var blob = null, word = null;
    if (g.level !== 'empty') {
      blob = await window.DOCX.write(doc, A.got.media, { clean: clean, title: bare(A.name), locale: EDU.abroad ? EDU.tag : 'en-IN', letter: paper(part) });
      word = await window.WORDFILE.open(new Uint8Array(await blob.arrayBuffer()), {});
    }
    if (A !== S.a) { if (word) word.close(); return; }
    if (A.word) A.word.close(); A.grade = g; A.blob = blob; A.word = word; verdict();
  }
  function paper(p) { var q = p.pages[0]; return !!q && Math.abs(Math.min(q.w, q.h) - 612) < 4 && Math.abs(Math.max(q.w, q.h) - 792) < 4; }

  /* ---- the honest answer */
  var ICON = { good: '✅', simple: '🟡', scan: '📷', letters: '❓', empty: '▫️' };
  function verdict() {
    var A = S.a; if (!A) return; var g = A.grade, ocr = g.level === 'scan' || g.level === 'letters', list = $('#why');
    $('#grade').setAttribute('data-level', g.level); text('#nameA', A.name); text('#gradeIc', ICON[g.level]); text('#gradeH', t('g_' + g.level)); text('#gradeP', t('g_' + g.level + '_p'));
    list.textContent = ''; var why = g.why.filter(function (w) { return !(S.clean && /^why_(draw|ground|cols|pics)$/.test(w[0])); });
    why.forEach(function (w) { list.appendChild(el('li', { text: t(S.clean && w[0] === 'why_scan' ? 'why_scan_c' : w[0], { n: EDU.fmt(w[1] || 0) }) })); }); show(list, why.length > 0);
    show('#save', !ocr && !!A.blob); show('#toOcr', ocr); show('#look', !ocr && g.level !== 'empty'); show('#opts', A.n > 1 || (!ocr && g.level !== 'empty')); show('#range', A.n > 1); if (A.blob) text('#saveSize', '(' + size(A.blob.size) + ')');
    $('#keep').setAttribute('aria-pressed', String(!S.clean)); $('#clean').setAttribute('aria-pressed', String(S.clean)); text('#lookTxt', t(S.clean ? 'clean_p' : 'keep_p'));
    ['#pFrom', '#pTo'].forEach(function (q, i) { var e = $(q); e.max = A.n; if (document.activeElement !== e) e.value = i ? A.to : A.from; });
    show($('#vWord').parentNode, wordly());
  }
  /* one after the other, and only the last wish counts; whoever saves in between gets the file of the last wish */
  var turn = 0, making = Promise.resolve();
  function again() {
    var my = ++turn, A = S.a; if (!A || S.busy) return; $('#stageA').classList.add('wait');
    making = making.then(function () { return new Promise(function (r) { setTimeout(r, 20); }); }).then(async function () {
      if (my !== turn || A !== S.a) return;
      try { await make(); if (my === turn && A === S.a) await preview(); } catch (e) { if (A === S.a) { console.warn('[pdf-to-word]', e && (e.stack || e.message)); fail(errorKey(e)); } }
      if (my === turn) $('#stageA').classList.remove('wait');
    });
  }

  /* ---- the preview: one page, as Word file or as PDF */
  var painting = 0;
  async function preview() {
    var A = S.a, my = ++painting, stage = $('#stageA'); if (!A) return; var n = A.to - A.from + 1; S.page = Math.max(0, Math.min(n - 1, S.page));
    var asWord = S.view === 'word' && wordly(); $('#vWord').setAttribute('aria-pressed', String(asWord)); $('#vPdf').setAttribute('aria-pressed', String(!asWord));
    pager(); var node;
    if (asWord) {
      node = document.createDocumentFragment(); await window.WORDFILE.flow(A.word, $('#bench'), { only: S.page, total: n, sheet: function (s) { node.appendChild(fit(s)); }, stopped: function () { return my !== painting; } }).catch(function (e) { if (e.message !== 'stopped') throw e; }); if (my !== painting) return;
    } else {
      var pg = await A.pdf.getPage(A.from + S.page), w = room(stage), v = pg.getViewport({ scale: 1 }), k = Math.min(w / v.width, 1.6) * (S.zoomA ? zoom(v.width, w) : 1), dpr = Math.min(2.5, window.devicePixelRatio || 1, Math.sqrt(12e6 / (v.width * v.height * k * k)));
      node = document.createElement('canvas'); node.width = Math.round(v.width * k * dpr); node.height = Math.round(v.height * k * dpr); node.style.width = Math.round(v.width * k) + 'px'; node.style.height = Math.round(v.height * k) + 'px'; node.setAttribute('role', 'img'); node.setAttribute('aria-label', 'PDF · ' + pageText());
      await pg.render({ canvasContext: node.getContext('2d'), viewport: pg.getViewport({ scale: k * dpr }) }).promise.catch(function () { }); if (my !== painting) return;
    }
    stage.textContent = ''; stage.appendChild(node); scale(stage, S.zoomA); if (!S.keepPlace) stage.scrollTop = 0; S.keepPlace = false; stage.setAttribute('data-page', String(S.page + 1)); stage.setAttribute('data-view', asWord ? 'word' : 'pdf');
  }
  /* nothing to show as a Word file: the page of the PDF stands there, and the person's choice waits */
  function wordly() { var A = S.a; return !!(A && A.word && !/^(scan|letters|empty)$/.test(A.grade.level)); }
  function pageText() { var A = S.a; return t('page_of', { n: EDU.fmt(S.page + 1), total: EDU.fmt(A.to - A.from + 1) }); }
  function pager() { var A = S.a, n = A.to - A.from + 1; text('#pageNo', pageText()); $('#turn').classList.toggle('one', n < 2); $('#prevP').disabled = S.page < 1; $('#nextP').disabled = S.page >= n - 1; }
  function room(stage) { return Math.max(200, stage.clientWidth - 16); }
  function zoom(w, r) { return Math.max(1.6, Math.min(3, w * 1.25 / Math.min(r, w * 1.6))); }
  function fit(s) { var f = el('div', { class: 'wd-fit' }); f.style.setProperty('--w', s.style.getPropertyValue('--w')); f.style.setProperty('--h', s.style.getPropertyValue('--h')); f.wdW = s.wdW; f.appendChild(s); return f; }
  function scale(stage, big) { var w = room(stage); [].forEach.call(stage.querySelectorAll('.wd-fit'), function (f) { var px = f.wdW / 0.75, k = Math.min(1.3, w / px); f.style.setProperty('--s', String(Math.round(k * (big ? zoom(f.wdW, w) : 1) * 1000) / 1000)); }); }

  async function save() { var A = S.a; if (!A) return; clearTimeout(slow); range(true); for (var w = null; w !== making;) { w = making; await w; } if (A !== S.a || !A.blob) return; EDU.download(bare(A.name) + '.docx', A.blob, A.blob.type); EDU.toast(t('saved')); }

  /* ================================================================== Word -> PDF */
  async function fromWord(bytes, name) {
    var job = start(name), D = null; drop('b');
    try {
      D = await window.WORDFILE.open(bytes, { needKruti: kruti }); var list = document.createDocumentFragment(), sizes = [], n;
      var o = { sheet: function (s, i) { var f = fit(s), k = Math.round(s.wdW * 10) + 'x' + Math.round(s.wdH * 10), p = sizes.indexOf(k); if (p < 0) p = sizes.push(k) - 1; f.style.setProperty('--pg', 'pw' + p); list.appendChild(f); text('#workTxt', t('page_n', { n: EDU.fmt(i) })); }, stopped: function () { return S.stop || job !== S.job; } };
      n = await window.WORDFILE.flow(D, $('#bench'), o);
      /* "Page 1 of 7": the number of pages is known only after the first time */
      if (Object.keys(D.rels).some(function (k) { var r = D.rels[k], E = /^(header|footer)$/.test(r.type) ? D.edge(k) : null; return E && /NUMPAGES|SECTIONPAGES/.test(E.root.textContent + [].map.call(E.root.getElementsByTagNameNS('*', 'fldSimple'), function (f) { return f.getAttribute('w:instr'); }).join()); })) { list = document.createDocumentFragment(); o.total = n; n = await window.WORDFILE.flow(D, $('#bench'), o); }
      S.b = { name: name, word: D, n: n, sizes: sizes }; S.zoomB = false; var st = $('#stageB'); st.textContent = ''; st.appendChild(list); end(); scale(st, false); st.scrollTop = 0; readyB(); done('#gradeB');
    } catch (e) { if (D) D.close(); $('#bench').textContent = ''; S.b = null; end(); var c = e && (e.code || e.message); if (c === 'stopped') { EDU.toast(t('stopped')); return; } if (!/^(olddoc|locked|notdocx)$/.test(c)) console.warn('[pdf-to-word]', e && (e.stack || e.message)); fail(errorKey(e)); }
  }
  function readyB() {
    var B = S.b; if (!B) return; var N = B.word.notes, list = $('#diffList'); text('#nameB', B.name); text('#readyB', B.n === 1 ? t('page_1') : t('pages_n', { n: EDU.fmt(B.n) })); list.textContent = '';
    if (N.fonts.length) list.appendChild(el('li', {}, el('span', { text: t('n_fonts') + ' ' }), el('span', { class: 'no-i18n', dir: 'auto', text: N.fonts.slice(0, 6).join(', ') + (N.fonts.length > 6 ? ' …' : '') })));
    ['shapes', 'pics', 'math', 'foot', 'changes', 'comments'].forEach(function (k) { if (N[k]) list.appendChild(el('li', { text: t('n_' + k) })); }); if (N.kruti) list.appendChild(el('li', { text: t('why_kruti') })); if (N.old) list.appendChild(el('li', { text: t('why_old') })); show('#diff', list.children.length > 0);
  }
  /* the paper of the print is the paper of the file */
  var sheetCss = null;
  function paperCss() {
    if (!sheetCss) { sheetCss = document.createElement('style'); document.head.appendChild(sheetCss); }
    var B = S.mode === 'b' && S.b, one = !B && $('#stageA .wd-fit'); if (!B) { sheetCss.textContent = one && !one.closest('[hidden]') ? '@page { size: ' + one.style.getPropertyValue('--w') + ' ' + one.style.getPropertyValue('--h') + '; margin: 0 }' : ''; return; }
    sheetCss.textContent = B.sizes.map(function (k, i) { var q = k.split('x'); return (i ? '' : '@page { size: ' + q[0] / 10 + 'pt ' + q[1] / 10 + 'pt; margin: 0 } ') + '@page pw' + i + ' { size: ' + q[0] / 10 + 'pt ' + q[1] / 10 + 'pt; margin: 0 }'; }).join('\n');
  }
  /* the name of the page is the name that the print window gives the PDF: a phone reads it a moment later, so it stays until the printing is over */
  function print() { if (!S.b) return; paperCss(); var was = document.title, name = bare(S.b.name), back = function () { window.removeEventListener('afterprint', back); if (document.title === name) document.title = was; }; document.title = name; window.addEventListener('afterprint', back); setTimeout(function () { window.print(); setTimeout(back, 30000); }, 60); }
  window.addEventListener('beforeprint', paperCss);

  /* ------------------------------------------------------------------ an example: a small PDF of our own */
  var SAMPLE = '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';
  function samplePdf() { var b = atob(SAMPLE), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  async function sampleB() {
    if (S.busy) return; start('Reading room.docx');
    try { await engine(); var u = samplePdf(), pdf = await openPdf(u, 'x'), got = await window.CONVERT.pages(pdf, u, { from: 1, to: pdf.numPages }), blob = await window.DOCX.write(window.CONVERT.build(got, {}), got.media, { title: 'Reading room' }); pdf.destroy(); S.busy = false; await fromWord(new Uint8Array(await blob.arrayBuffer()), 'Reading room.docx'); }
    catch (e) { end(); fail(errorKey(e), sampleB); }
  }

  /* ------------------------------------------------------------------ buttons */
  function mode(m) { if (S.busy || S.mode === m) return; S.mode = m; S.err = null; message(); screen(); if (m === 'a' && S.a) scale($('#stageA'), S.zoomA); if (m === 'b' && S.b) scale($('#stageB'), S.zoomB); }
  $('#mA').onclick = function () { mode('a'); }; $('#mB').onclick = function () { mode('b'); };
  function pick(q) { var f = $(q); f.value = ''; f.click(); }
  $('#openA').onclick = $('#otherA').onclick = function () { engine().catch(function () { /* told when a file is opened */ }); pick('#fileA'); }; $('#openB').onclick = $('#otherB').onclick = function () { pick('#fileB'); };
  $('#fileA').addEventListener('change', function () { openFile(this.files[0], 'a'); }); $('#fileB').addEventListener('change', function () { openFile(this.files[0], 'b'); });
  $('#sampleA').onclick = function () { if (!S.busy) fromPdf(samplePdf(), 'Reading room.pdf'); }; $('#sampleB').onclick = sampleB;
  $('#stop').onclick = function () { S.stop = true; }; $('#retry').onclick = function () { var f = S.again; S.err = null; S.again = null; message(); if (f) f(); };
  $('#save').onclick = save; $('#print').onclick = print;
  function look(c) { if (S.clean === c || !S.a) return; S.clean = c; store.set('clean', c); verdict(); again(); }
  $('#keep').onclick = function () { look(false); }; $('#clean').onclick = function () { look(true); };
  /* a number that is still being typed waits for the other digits; once the person has left the box, the box that was typed in last counts */
  var slow = 0, lastQ = '#pFrom';
  function range(done) { var A = S.a; if (!A) return; var a = parseInt($('#pFrom').value, 10), b = parseInt($('#pTo').value, 10); if (!(a >= 1 && a <= A.n)) a = A.from; if (!(b >= 1 && b <= A.n)) b = A.to; if (a > b) { if (done !== true) return; if (lastQ === '#pTo') a = b; else b = a; } if (a === A.from && b === A.to) return; A.from = a; A.to = b; S.page = 0; again(); }
  ['#pFrom', '#pTo'].forEach(function (q) { $(q).addEventListener('input', function () { lastQ = q; clearTimeout(slow); slow = setTimeout(range, 700); }); $(q).addEventListener('blur', function () { clearTimeout(slow); range(true); if (S.a) { $('#pFrom').value = S.a.from; $('#pTo').value = S.a.to; } }); });
  $('#prevP').onclick = function () { S.page--; preview(); }; $('#nextP').onclick = function () { S.page++; preview(); };
  $('#vWord').onclick = function () { S.view = 'word'; S.keepPlace = true; preview(); }; $('#vPdf').onclick = function () { S.view = 'pdf'; S.keepPlace = true; preview(); };
  function big(b, on) { b.setAttribute('aria-pressed', String(on)); b.firstElementChild.textContent = on ? '−' : '＋'; b.setAttribute('data-i18n-aria-label', on ? 'smaller' : 'bigger'); b.setAttribute('aria-label', t(on ? 'smaller' : 'bigger')); }
  $('#zoomA').onclick = function () { S.zoomA = !S.zoomA; big(this, S.zoomA); if (S.view === 'pdf' || !wordly()) preview(); else scale($('#stageA'), S.zoomA); }; $('#zoomB').onclick = function () { S.zoomB = !S.zoomB; big(this, S.zoomB); scale($('#stageB'), S.zoomB); };
  var over = 0;
  window.addEventListener('dragover', function (e) { if (!e.dataTransfer || [].indexOf.call(e.dataTransfer.types || [], 'Files') < 0) return; e.preventDefault(); if (S.busy) return; document.body.classList.add('pw-over'); clearTimeout(over); over = setTimeout(function () { document.body.classList.remove('pw-over'); }, 300); });
  window.addEventListener('drop', function (e) { if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); document.body.classList.remove('pw-over'); openFile(e.dataTransfer.files[0], S.mode); });
  var width = 0, calm = 0;
  window.addEventListener('resize', function () { if (window.innerWidth === width) return; width = window.innerWidth; clearTimeout(calm); calm = setTimeout(function () { if (S.mode === 'a' && S.a) { if (S.view === 'pdf' || !wordly()) preview(); else scale($('#stageA'), S.zoomA); } if (S.b) scale($('#stageB'), S.zoomB); }, 150); });
  /* the frame may give the stage its width only after the first drawing */
  if (window.ResizeObserver) { var seen = {}; ['#stageA', '#stageB'].forEach(function (q) { new ResizeObserver(function () { var w = $(q).clientWidth; if (w && w !== seen[q]) { seen[q] = w; scale($(q), q === '#stageA' ? S.zoomA : S.zoomB); } }).observe($(q)); }); }

  function render() { message(); if (S.busy && S.work) progress(S.work.n, S.work.of); if (S.a && S.a.grade) { verdict(); pager(); } readyB(); big($('#zoomA'), S.zoomA); big($('#zoomB'), S.zoomB); }
  EDU.init({ slug: 'pdf-to-word', title: 'app_title', wide: true, waKey: 'shell_wa_tool' });
  screen(); EDU.onLang(render); render();
  window.__appTest = { S: S, open: openFile, engine: engine, size: size, bare: bare };
})();
