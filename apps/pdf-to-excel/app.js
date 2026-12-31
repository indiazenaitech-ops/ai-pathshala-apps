/* PDF to Excel, Excel to PDF: the page. The work itself is in raw, letters, read, layout, values, tables, convert, xlsx (PDF -> .xlsx) and in
   format, book, paper (.xlsx -> pages of paper: the preview, and everything that is printed). Nothing leaves the device: the only things
   fetched are the PDF engine of the other PDF tools here and, for a few files, its lists of letters. */
(function () {
  'use strict';
  var t = EDU.t, el = EDU.el, $ = EDU.$, store = EDU.store('pdf-to-excel');
  var CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/', LIB = { pdf: CDN + 'build/pdf.min.js', worker: CDN + 'build/pdf.worker.min.js', cmaps: CDN + 'cmaps/', fonts: CDN + 'standard_fonts/' };
  var MAX = 250 * 1048576, STEP = 100;
  var S = { mode: 'a', job: 0, stop: false, busy: false, a: null, b: null, all: store.get('all', false) === true, view: 'table', page: 0, k: 0, zoomA: false, zoomB: false, edit: false, line: 1, show: STEP, err: null, work: null };
  function code(c) { var e = new Error(c); e.code = c; return e; }
  function show(e, on) { if (typeof e === 'string') e = $(e); if (e.hidden === !!on) e.hidden = !on; }
  function text(e, s) { if (typeof e === 'string') e = $(e); if (e.textContent !== s) e.textContent = s; }
  function press(q, on) { $(q).setAttribute('aria-pressed', String(!!on)); }
  function size(b) { return b < 1e6 ? EDU.fmt(Math.max(1, Math.round(b / 1000))) + ' KB' : EDU.fmt(b / 1e6, { maximumFractionDigits: 1 }) + ' MB'; }
  function bare(name) { return String(name || '').replace(/\.[^.\/\\]{1,5}$/, '').replace(/(\.(pdf|xlsx?|csv))+$/i, '').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/^[.\s]+/, '').slice(0, 120).replace(/[.\s]+$/, '') || 'file'; }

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
    var w = null; try { w = new Worker(workerUrl, { name: 'px-worker' }); } catch (e) { w = null; }
    return worker = w ? new window.pdfjsLib.PDFWorker({ port: w }) : new window.pdfjsLib.PDFWorker({ name: 'px-worker' });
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
    if (c === 'engine') return 'eng_failed'; if (c === 'oldxls') return 'old_xls'; if (c === 'locked') return 'locked_xls'; if (c === 'notxlsx') return 'not_xlsx'; if (c === 'toobig' || e instanceof RangeError || /memory|allocation|too big/i.test(c)) return 'too_big';
    if (n === 'UnknownErrorException' && /memory/i.test(c)) return 'too_big'; return S.mode === 'a' ? 'bad_pdf' : 'bad_xls';
  }

  /* ------------------------------------------------------------------ what is on the screen */
  function screen() {
    var a = S.mode === 'a', busy = S.busy;
    press('#mA', a); press('#mB', !a);
    show('#work', busy); show('#startA', a && !S.a && !busy); show('#startB', !a && !S.b && !busy); show('#doneA', a && !!S.a && !busy); show('#doneB', !a && !!S.b && !busy);
  }
  function progress(n, of) { S.work = { n: n, of: of }; var p = of ? Math.round(100 * n / of) : 0; $('#workBar').firstElementChild.style.width = p + '%'; $('#workBar').setAttribute('aria-valuenow', p); text('#workTxt', of ? t('page_of', { n: EDU.fmt(Math.min(of, n + (n < of ? 1 : 0))), total: EDU.fmt(of) }) : t('wait')); }
  function start(name) { S.job++; S.stop = false; S.busy = true; S.err = null; message(); text('#workName', name); progress(0, 0); screen(); return S.job; }
  function end() { S.busy = false; screen(); }

  /* ================================================================== PDF -> Excel */
  function ask(name, wrong) {
    return new Promise(function (resolve) {
      var done = false, input = el('input', { type: 'password', id: 'pwInput', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': 'pwErr' }), eye = el('input', { type: 'checkbox', id: 'pwShow' }), close;
      var form = el('form', { class: 'stack', id: 'pwForm' },
        el('p', { class: 'px-name no-i18n', dir: 'auto', text: name }), el('p', { class: 'mb0', text: t('pw_body') }),
        el('label', { class: 'field' }, el('span', { text: t('pw_label') }), input), el('label', { class: 'check' }, eye, el('span', { text: t('pw_show') })),
        el('p', { class: 'small mb0', id: 'pwErr', role: 'alert', style: { color: 'var(--danger)' }, text: wrong ? t('pw_wrong') : '' }), el('p', { class: 'callout small mb0', text: t('pw_bank') }), el('p', { class: 'small muted mb0', text: '🔒 ' + t('pw_own') }),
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
  /* a CSV: only text, with commas, semicolons or tabs */
  function csvText(b, name) { if (!/\.(csv|tsv|txt)$/i.test(name) || b.length > 2e7) return null; for (var i = 0; i < Math.min(b.length, 2000); i++) if (b[i] === 0) return null; var s = new TextDecoder().decode(b); if (s.indexOf('\uFFFD') >= 0) try { s = new TextDecoder('windows-1252').decode(b); } catch (e) { } return /[,;\t]/.test(s) ? s : null; }

  /* one way in for every file: an Excel file chosen on the PDF side simply opens on the Excel side, and the other way round */
  async function openFile(file, want) {
    if (!file || S.busy) return; S.err = null; message(); var bytes;
    if (file.size > MAX) return fail('too_big');
    try { bytes = new Uint8Array(await file.arrayBuffer()); } catch (e) { return fail(want === 'b' ? 'bad_xls' : 'bad_pdf'); }
    var csv = null, side = isPdf(bytes) ? 'a' : isZip(bytes) || isOle(bytes) ? 'b' : (csv = csvText(bytes, file.name)) !== null ? 'b' : ''; if (!side) return fail(want === 'b' ? 'not_xlsx' : 'not_pdf');
    S.mode = side; return side === 'a' ? fromPdf(bytes, file.name) : fromExcel(bytes, file.name, csv);
  }
  async function fromPdf(bytes, name) {
    var job = start(name), pdf = null;
    try {
      /* the file from before goes only when the new one is really open: a wrong password or a broken file takes nothing away */
      await orStop(engine()); pdf = await openPdf(bytes, name); if (S.stop) throw code('stopped');
      drop('a'); progress(0, pdf.numPages);
      var got = await window.CONVERT.pages(pdf, bytes, { from: 1, to: pdf.numPages, needKruti: kruti, stopped: function () { return S.stop || job !== S.job; }, onPage: progress });
      S.a = { name: name, pdf: pdf, got: got, n: pdf.numPages, own: {} }; S.zoomA = false; await fresh(); end(); draw(); await preview(); done('#grade');
    } catch (e) {
      if (pdf) { pdf.destroy(); drop('a'); } end(); var c = e && (e.code || e.message);
      if (c === 'cancel') return; if (c === 'stopped') { EDU.toast(t('stopped')); return; } if (c !== 'engine') console.warn('[pdf-to-excel]', e && (e.stack || e.message)); fail(errorKey(e), c === 'engine' ? function () { fromPdf(bytes, name); } : null);
    }
  }
  function done(sel) { var e = $(sel); if (window.innerWidth < 900) window.scrollTo(0, 0); e.setAttribute('tabindex', '-1'); e.focus({ preventScroll: true }); }
  function drop(side) { var o = S[side]; if (!o) return; if (o.pdf) { try { o.pdf.destroy(); } catch (e) { } } S[side] = null; $(side === 'a' ? '#stageA' : '#stageB').textContent = ''; }

  /* ---- the tables, as the engine finds them */
  async function fresh() {
    var A = S.a; A.T = window.TABLES.find(A.got.pages); S.k = 0; S.edit = false; S.line = 1; S.show = STEP;
    /* the address above a bank statement and other small blocks are listed, but not ticked */
    learn(); var big = A.T.some(function (T) { return T.rows.length > 7; }), seen = {};
    A.T.forEach(function (T, i) { var y = A.Y[i], num = y.cols.some(function (c) { return c.kind === 'n'; }), key = JSON.stringify(T.rows.map(function (r) { return r.c; })); T.on = !(big && T.rows.length < 6 && !T.ruled && !num) && !(T.rows.length < 6 && seen[key]);
      /* the address block that stands on every page of a statement, at the same place with the same words: listed once */
      var o = seen[key], a = T.parts[0]; T.twin = big && !T.on && !!o && o.page !== a.page && Math.abs(o.x0 - a.x0) < 3 && Math.abs(o.y0 - a.y0) < 3; if (!o) seen[key] = a; });
    if (A.T.some(function (T) { return T.twin; })) { A.Y = A.Y.filter(function (y, i) { return !A.T[i].twin; }); A.T = A.T.filter(function (T) { return !T.twin; }); }
    if (A.T.length && !A.T.some(function (T) { return T.on; })) A.T[0].on = true; var most = 0; A.T.forEach(function (T, i) { if (T.on && T.rows.length > most) { most = T.rows.length; } }); A.T.some(function (T, i) { if (T.on && T.rows.length * 2 >= most) { S.k = i; return true; } });      /* the address above an invoice is not what one came for */
    S.view = A.T.length ? 'table' : 'pdf'; S.page = A.T.length ? A.T[S.k].parts[0].page : 0; await make();
  }
  /* what the words mean: numbers, dates */
  /* Germany, France ... write 1.234,50: there 1.234 is a thousand, and 1,234 is the one to ask about */
  function homeDot() { return EDU.abroad && EDU.region && EDU.region.k ? ',' : local().dot; }
  function learn() {
    var A = S.a; A.how = window.CONVERT.how(A.T, { dot: homeDot(), mdy: EDU.mdy }); if (A.own.dot) A.how.dot = A.own.dot; if (A.own.mdy !== undefined) A.how.mdy = A.own.mdy;
    A.Y = A.T.map(function (T) { return window.CONVERT.typed(T, A.how); }); A.grade = window.CONVERT.grade(A.got.pages, A.got.ctx, A.T);
  }
  function rebuild(T) { window.TABLES.build(T); if (T.want !== undefined) T.head = Math.min(T.want, Math.max(0, T.rows.length - 1)); learn(); }
  function chosen() { return S.a.T.map(function (T, i) { return i; }).filter(function (i) { return S.a.T[i].on; }); }
  function tname(i) { return t('table_n', { n: EDU.fmt(i + 1) }); }
  async function make() {
    var A = S.a, w = chosen(); A.blob = null; if (!w.length) return;
    var sheets = S.all && w.length > 1 ? [{ name: bare(A.name), blocks: w.map(function (i) { return A.Y[i]; }) }] : w.map(function (i) { return { name: tname(i), blocks: [A.Y[i]] }; });
    A.blob = await window.XLSX.write(sheets, { title: bare(A.name), letter: EDU.paper().letter });
  }
  /* one after the other, and only the last wish counts; whoever saves in between gets the file of the last wish */
  var turn = 0, making = Promise.resolve();
  function again() {
    var my = ++turn, A = S.a; if (!A || S.busy) return; draw();
    making = making.then(function () { return new Promise(function (r) { setTimeout(r, 20); }); }).then(async function () { if (my !== turn || A !== S.a) return; try { await make(); if (A === S.a) saving(); } catch (e) { console.warn('[pdf-to-excel]', e && (e.stack || e.message)); fail(errorKey(e)); } });
  }

  /* ---- the honest answer */
  var ICON = { good: '✅', none: '🔎', scan: '📷', letters: '❓', empty: '▫️' };
  function draw() { verdict(); tables(); view(); }
  function verdict() {
    var A = S.a; if (!A) return; var g = A.grade, ocr = g.level === 'scan' || g.level === 'letters', list = $('#why'), n = A.T.length, w = chosen();
    $('#grade').setAttribute('data-level', g.level); text('#nameA', A.name); text('#gradeIc', ICON[g.level]); text('#gradeH', g.level === 'good' ? n === 1 ? t('found_1') : t('found_n', { n: EDU.fmt(n) }) : t('g_' + g.level));
    show('#gradeP', g.level !== 'good'); if (g.level !== 'good') text('#gradeP', t('g_' + g.level + '_p'));
    var why = g.why.map(function (q) { return [q[0], { n: EDU.fmt(q[1] || 0) }]; }), side = 0, long = 0, br = 0, rep = 0, same = 0, other = 0;
    w.forEach(function (i) { rep += A.T[i].repeats || 0; A.Y[i].cols.forEach(function (c) { if (c.side) side++; long += c.long || 0; br += c.brackets || 0; if (c.told !== null && c.told !== undefined) { if (c.same) same++; else other++; } }); });
    if (same && !other) why.unshift(['why_same']); if (other) why.unshift(['why_diff']); if (rep) why.push(['why_rep']); if (side) why.push(['why_side']); if (br) why.push(['why_br', { n: EDU.fmt(br) }]); if (long) why.push(['why_long', { n: EDU.fmt(long) }]);
    list.textContent = ''; if (!ocr) why.forEach(function (q) { list.appendChild(el('li', { class: q[0] === 'why_same' ? 'px-yes' : q[0] === 'why_diff' ? 'px-no' : '', text: t(q[0], q[1]) })); }); show(list, list.children.length > 0);
    questions(); saving(); show('#toOcr', ocr); show('#readBig', g.level === 'none');
  }
  function saving() { var A = S.a; if (!A) return; var w = chosen().length > 0; show('#save', w); show('#csv', w && !!A.T[S.k]); if (A.blob) text('#saveSize', '(' + size(A.blob.size) + ')'); }
  /* 01/02/2027 and 1.234: when the PDF does not say it anywhere, the person does */
  function questions() {
    var A = S.a, box = $('#ask'), h = A.how; box.textContent = ''; if (!A.T.length) { show(box, false); return; }
    function one(d) { return '\u2066' + EDU.dayText(d.y, d.m, d.d) + '\u2069'; }
    function two(id, s, a, b) { box.appendChild(el('div', { class: 'px-q', id: id }, el('p', {}, el('strong', { text: t('q_mean', { s: '\u2066' + s + '\u2069' }) })), el('div', { class: 'px-how' }, [a, b].map(function (q, i) { return el('button', { type: 'button', id: id + (i ? 'b' : 'a'), 'aria-pressed': String(!!q[1]), class: 'no-i18n', text: q[0], onclick: function () { q[2](); learn(); again(); var e = document.getElementById(id + (i ? 'b' : 'a')); if (e) e.focus(); } }); })))); }
    if (h.askDay) { var d = window.VALUES.date(h.day), p = window.VALUES.dated(d, false).v, q = window.VALUES.dated(d, true).v; two('qDay', h.day, [one(p), !h.mdy, function () { A.own.mdy = false; }], [one(q), h.mdy, function () { A.own.mdy = true; }]); }
    if (h.askDot) { var home = homeDot(), far = home === '.' ? ',' : '.', D = h.num.split(home); two('qNum', h.num, [t('num_dec', { a: '\u2066' + D[0] + home + D[1] + '\u2069' }), h.dot === home, function () { A.own.dot = home; }], [t('num_whole', { a: D.join('') }), h.dot === far, function () { A.own.dot = far; }]); }
    show(box, box.children.length > 0);
  }

  /* ---- the list of the tables */
  function pagesOf(T) { var a = T.parts[0].page + 1, b = T.parts[T.parts.length - 1].page + 1; return a === b ? t('page_n', { n: EDU.fmt(a) }) : t('pages_ab', { a: EDU.fmt(a), b: EDU.fmt(b) }); }
  function tables() {
    var A = S.a, box = $('#list'), n = A.T.length; show('#opts', n > 1); if (n < 2) { box.textContent = ''; return; }
    var old = [].map.call(box.children, function (r) { return r.key; }).join(), now = A.T.map(function (T, i) { return i; }).join();
    if (old !== now) {
      box.textContent = ''; A.T.forEach(function (T, i) {
        var c = el('input', { type: 'checkbox', id: 'use' + i }), r = el('div', { class: 'px-item' }, el('label', { class: 'px-tick' }, c, el('span', { class: 'px-sr' })), el('button', { type: 'button', class: 'px-go' }, el('strong'), el('span', { class: 'px-mini', dir: 'auto' }), el('span', { class: 'px-small' }))); r.key = i;
        c.addEventListener('change', function () { S.a.T[i].on = c.checked; again(); }); r.lastChild.addEventListener('click', function () { go(i); }); box.appendChild(r);
      });
    }
    A.T.forEach(function (T, i) {
      var r = box.children[i], b = r.lastChild, first = T.rows[0].c.filter(Boolean).slice(0, 3).join(' · '); $('input', r).checked = !!T.on; text($('.px-sr', r), t('use_it', { s: tname(i) })); text(b.children[0], tname(i)); text(b.children[1], first); b.children[1].className = 'px-mini no-i18n'; text(b.children[2], t('rows_n', { n: EDU.fmt(A.Y[i].n) }) + ' · ' + pagesOf(T)); b.setAttribute('aria-current', String(i === S.k)); r.classList.toggle('on', i === S.k);
    });
    show('#arrange', chosen().length > 1); press('#each', !S.all); press('#together', S.all);
  }
  function go(i) { if (S.a.T[i]) { if (i !== S.k) { S.show = STEP; S.line = 1; S.edit = false; } S.k = i; S.page = S.a.T[i].parts[0].page; tables(); view(); preview(); saving(); if (window.innerWidth < 900 && EDU.pane && EDU.pane.reveal) EDU.pane.reveal($('#viewA')); } }

  /* ---- the view: the table as it will stand in Excel, or the page of the PDF with the tables drawn over it */
  function view() {
    var A = S.a, n = A.T.length, tab = S.view === 'table' && n > 0, T = A.T[S.k]; show($('#vTable').parentNode, n > 0); press('#vTable', tab); press('#vPdf', !tab); show('#zoomA', !tab);
    var of = tab ? n : A.n; $('#turn').classList.toggle('one', of < 2); $('#prevP').disabled = (tab ? S.k : S.page) < 1; $('#nextP').disabled = (tab ? S.k : S.page) >= of - 1;
    ['prevP', 'nextP'].forEach(function (id, i) { var k = (i ? 'next' : 'prev') + (tab ? '_t' : '_page'), b = $('#' + id); b.setAttribute('data-i18n-aria-label', k); b.setAttribute('aria-label', t(k)); });
    text('#pageNo', tab ? tname(S.k) + ' / ' + EDU.fmt(n) : t('page_of', { n: EDU.fmt(S.page + 1), total: EDU.fmt(A.n) }));
    show('#grid', tab); show('#gridTools', tab); show('#gridTop', tab); show('#stageA', !tab); show('#pdfTools', !tab); if (tab) grid(T, A.Y[S.k]); else tools();
  }
  /* a sum is written the way the PDF writes its numbers */
  function money(v, dec) { var A = S.a, tag = A.how.dot === ',' ? 'de-DE' : EDU.tag === 'en-IN' ? 'en-IN' : 'en-US'; return new Intl.NumberFormat(tag, { minimumFractionDigits: dec, maximumFractionDigits: dec, numberingSystem: 'latn' }).format(v); }
  function seen(v, c) { if (v.t === 'n') return v.pct ? money(v.v * 100, v.dec) + '%' : /^(General|0)/.test(v.f) ? (v.f === 'General' ? String(v.v) : v.v.toFixed(v.dec)).replace('.', S.a.how.dot) : money(v.v, v.dec); if (v.t === 'd') { var d = v.v; return EDU.dayText(d.y, d.m, d.d) + (/:/.test(v.f) ? ' ' + ('0' + d.h).slice(-2) + ':' + ('0' + d.i).slice(-2) : ''); } return v.s; }
  function grid(T, Y) {
    var box = $('#grid'), top = box.scrollTop, left = box.scrollLeft, keep = box.at === T, tb = el('table', { class: 'px-grid', dir: Y.rtl ? 'rtl' : 'ltr' }), head = el('thead'), body = el('tbody'), foot = el('tfoot'), n = Math.min(Y.n, S.show); box.at = T;
    text('#dims', t('rows_n', { n: EDU.fmt(Y.n) }) + ' · ' + t('cols_n', { n: EDU.fmt(Y.cols.length) }) + ' · ' + pagesOf(T));
    var cap = el('caption', { class: 'px-sr', text: tname(S.k) }); tb.appendChild(cap);
    Y.head.forEach(function (h) { var tr = el('tr', {}, el('td', { class: 'px-no-c' })); for (var c = 0; c < Y.cols.length; c++) { var sp = h.sp && h.sp[c] || 1; tr.appendChild(el('th', { scope: sp > 1 ? 'colgroup' : 'col', colspan: sp > 1 ? sp : null, dir: 'auto', class: 'no-i18n' + (Y.cols[c].kind === 'n' && sp < 2 ? ' px-r' : ''), text: h.c[c] || '' })); c += sp - 1; } head.appendChild(tr); });
    for (var i = 0; i < n; i++) { var tr = el('tr', { class: Y.totals[i] ? 'px-t-row' : '' }, el('td', { class: 'px-no-c', text: String(i + 1) })); Y.cols.forEach(function (c) { var v = c.vals[i]; tr.appendChild(el('td', { class: 'no-i18n' + (!v ? '' : v.t === 'n' ? ' px-r' : v.t === 'd' ? ' px-d' : ''), dir: v ? v.t === 's' ? 'auto' : 'ltr' : null, text: v ? seen(v, c) : '' })); }); body.appendChild(tr); }
    tb.appendChild(head); tb.appendChild(body);
    if (Y.cols.some(function (c) { return c.sum !== undefined; })) {
      tr = el('tr', {}, el('th', { scope: 'row', class: 'px-no-c', text: 'Σ', 'aria-label': t('sum') })); Y.cols.forEach(function (c) { var has = c.sum !== undefined, td = el('td', { class: 'px-r' }); if (has) { td.appendChild(el('strong', { class: 'no-i18n', text: money(c.sum, c.dec) })); if (c.told !== null && c.told !== undefined) td.appendChild(el('span', { class: c.same ? 'px-yes' : 'px-no', text: c.same ? '✓ ' + t('same_total') : t('other_total', { v: '\u2066' + money(c.told, c.dec) + '\u2069' }) })); } tr.appendChild(td); }); foot.appendChild(tr); tb.appendChild(foot);
    }
    box.dir = tb.dir; box.textContent = ''; box.appendChild(tb); if (keep) { box.scrollTop = top; box.scrollLeft = left; } else { box.scrollTop = 0; box.scrollLeft = 0; }
    show('#more', Y.n > n); $('#optHead').checked = T.head > 0; var tall = T.single || T.rows.some(function (r) { return r.lines > 1; }); show($('#optSingle').parentNode, tall); $('#optSingle').checked = !!T.single;
  }

  /* ---- the page of the PDF */
  var painting = 0;
  function partsHere() { var out = []; S.a.T.forEach(function (T, i) { T.parts.forEach(function (p) { if (p.page === S.page) out.push({ T: T, i: i, p: p }); }); }); return out; }
  async function preview() {
    var A = S.a, my = ++painting, stage = $('#stageA'); if (!A || !(S.view === 'pdf' || !A.T.length)) return; view();
    if (stage.page !== S.page || stage.pdf !== A.pdf || stage.big !== S.zoomA || stage.wide !== stage.clientWidth || !stage.firstChild) {
      var L = A.got.pages[S.page], pg = await A.pdf.getPage(S.page + 1), rot = (pg.rotate + (L.turn || 0)) % 360, w = Math.max(200, stage.clientWidth - 16), v = pg.getViewport({ scale: 1, rotation: rot }), k = Math.min(w / v.width, 1.6) * (S.zoomA ? Math.max(1.6, Math.min(3, v.width * 1.25 / Math.min(w, v.width * 1.6))) : 1), dpr = Math.min(2.5, window.devicePixelRatio || 1, Math.sqrt(12e6 / (v.width * v.height * k * k)));
      var node = document.createElement('canvas'); node.width = Math.round(v.width * k * dpr); node.height = Math.round(v.height * k * dpr); node.style.width = Math.round(v.width * k) + 'px'; node.style.height = Math.round(v.height * k) + 'px'; node.setAttribute('role', 'img'); node.setAttribute('aria-label', 'PDF · ' + t('page_of', { n: EDU.fmt(S.page + 1), total: EDU.fmt(A.n) }));
      await pg.render({ canvasContext: node.getContext('2d'), viewport: pg.getViewport({ scale: k * dpr, rotation: rot }) }).promise.catch(function () { }); if (my !== painting || A !== S.a) return;
      var sheet = el('div', { class: 'px-over', id: 'over' }); sheet.style.width = node.style.width; sheet.style.height = node.style.height; sheet.appendChild(node); sheet.appendChild(el('div', { class: 'px-marks', id: 'marks' })); sheet.k = k; stage.textContent = ''; stage.appendChild(sheet);
      if (stage.page !== S.page || stage.pdf !== A.pdf) stage.scrollTop = 0; stage.page = S.page; stage.pdf = A.pdf; stage.big = S.zoomA; stage.wide = stage.clientWidth;
    }
    marks(); stage.setAttribute('data-page', String(S.page + 1));
  }
  /* the tables drawn over the page: frame, column lines, rows */
  function marks() {
    var A = S.a, box = $('#marks'), over = $('#over'); if (!box || !A) return; var k = over.k, had = document.activeElement && document.activeElement.classList.contains('px-line'); box.textContent = '';
    partsHere().forEach(function (q) {
      var T = q.T, cur = q.i === S.k, xs = window.TABLES.bounds(T).map(function (x) { return (x + q.p.dx) * k; }), y0 = (q.p.y0 - 3) * k, y1 = (q.p.y1 + 3) * k, x0 = xs[0], x1 = xs[xs.length - 1], f = el('div', { class: 'px-frame' + (cur ? ' on' : '') + (T.on ? '' : ' off') });
      f.style.cssText = 'left:' + x0.toFixed(1) + 'px;top:' + y0.toFixed(1) + 'px;width:' + (x1 - x0).toFixed(1) + 'px;height:' + (y1 - y0).toFixed(1) + 'px'; f.appendChild(el('span', { class: 'px-tag no-i18n' + (x0 > 26 ? ' side' : ''), text: String(q.i + 1) })); box.appendChild(f);
      var R = T.rows.filter(function (r) { return r.page === S.page; }); R.forEach(function (r, i) { if (!i) return; var l = el('div', { class: 'px-rowline' }); l.style.cssText = 'top:' + (((R[i - 1].y1 + r.y0) / 2) * k - y0).toFixed(1) + 'px'; f.appendChild(l); });
      xs.slice(1, -1).forEach(function (x, i) {
        var no = i + 1, l;
        if (S.edit && cur) {
          l = el('div', { class: 'px-line' + (no === S.line ? ' on' : ''), role: 'slider', tabindex: no === S.line ? '0' : '-1', 'aria-orientation': 'horizontal', 'aria-valuemin': String(Math.round(T.xs[no - 1])), 'aria-valuemax': String(Math.round(T.xs[no + 1])), 'aria-valuenow': String(Math.round(T.xs[no])), 'aria-label': t('line_of', { n: EDU.fmt(no), total: EDU.fmt(xs.length - 2) }) }); l.no = no; l.x = x;
        } else l = el('div', { class: 'px-colline' });
        l.style.cssText = 'left:' + (x - x0).toFixed(1) + 'px'; f.appendChild(l);
      });
    });
    if (had) focusLine();
  }
  function focusLine() { var l = $('.px-line.on'); if (l) l.focus({ preventScroll: true }); }
  function tools() {
    var A = S.a, here = partsHere(), T = A.T[S.k], mine = here.some(function (q) { return q.i === S.k; }), n = T ? window.TABLES.bounds(T).length - 2 : 0; if (S.edit && !mine) S.edit = false;
    if (S.line > n) S.line = Math.max(1, n); show('#editGo', !S.edit && here.length > 0); show('#editBar', S.edit); show('#nothing', !here.length && A.grade.level !== 'none'); var alone = here.length && here.every(function (q) { return q.T.parts.length === 1; }); show('#readPage', A.grade.level === 'good' && !A.got.pages[S.page].n === false && (!here.length || S.edit && alone && !(here.length === 1 && T.made)));
    show('#reset', A.T.some(function (q) { return q.edited || q.made; }));
    if (S.edit) { text('#lineNo', n ? t('line_of', { n: EDU.fmt(S.line), total: EDU.fmt(n) }) : '–'); $('#prevL').disabled = S.line < 2; $('#nextL').disabled = S.line >= n; ['#moveL', '#moveR', '#delL'].forEach(function (q) { $(q).disabled = !n; }); }
  }
  function editOn() { var A = S.a, here = partsHere(); if (!here.length) return; if (!here.some(function (q) { return q.i === S.k; })) S.k = here[0].i; S.edit = true; var T = A.T[S.k]; if (!T.edited) { window.TABLES.edit(T); if (T.want !== undefined) T.head = T.want; learn(); } S.line = 1; changed(); }
  function changed() { again(); marks(); }
  function moveTo(no, x, more) { var T = S.a.T[S.k]; if (!T || !T.edited || no < 1 || no > T.xs.length - 2) return; T.xs[no] = Math.max(T.xs[no - 1] + 3, Math.min(T.xs[no + 1] - 3, x)); if (more) { marks(); return; } rebuild(T); changed(); }
  function step(d) { var T = S.a.T[S.k]; if (T && T.edited) moveTo(S.line, T.xs[S.line] + d); }
  function addLine() { var T = S.a.T[S.k], b = 0; if (!T || !T.edited) return; for (var i = 1; i < T.xs.length - 1; i++) if (T.xs[i + 1] - T.xs[i] > T.xs[b + 1] - T.xs[b]) b = i; if (T.xs[b + 1] - T.xs[b] < 12) return; T.xs.splice(b + 1, 0, (T.xs[b] + T.xs[b + 1]) / 2); S.line = b + 1; rebuild(T); changed(); }
  function delLine() { var T = S.a.T[S.k]; if (!T || !T.edited || T.xs.length < 3) return; T.xs.splice(S.line, 1); S.line = Math.max(1, Math.min(S.line, T.xs.length - 2)); rebuild(T); changed(); }
  function readPage() {
    var A = S.a, W = window.TABLES.whole(A.got.pages[S.page]); if (!W || !W.rows.length) { EDU.toast(t('not_here')); return; } W.on = true;
    A.T = A.T.filter(function (T) { return !(T.parts.length === 1 && T.parts[0].page === S.page); }); A.T.push(W); A.T.sort(function (a, b) { return a.parts[0].page - b.parts[0].page; }); S.k = A.T.indexOf(W); S.view = 'pdf'; S.edit = true; S.line = 1; learn(); $('#list').textContent = ''; again(); preview();
  }

  async function save() { var A = S.a; if (!A) return; for (var w = null; w !== making;) { w = making; await w; } if (A !== S.a || !A.blob) return; EDU.download(bare(A.name) + '.xlsx', A.blob, A.blob.type); EDU.toast(t('saved')); }
  function csv() { var A = S.a; if (!A || !A.Y[S.k]) return; EDU.download(bare(A.name) + (A.T.length > 1 ? ' ' + (S.k + 1) : '') + '.csv', EDU.csv.stringify(window.XLSX.rows(A.Y[S.k])), 'text/csv;charset=utf-8'); EDU.toast(t('saved')); }

  /* ================================================================== Excel -> PDF */
  /* the signs of the reader's country: 1,00,000.50 or 100.000,50, and its short date */
  var loc = null;
  function local() {
    if (loc && loc.tag === EDU.tag) return loc; var n = new Intl.NumberFormat(EDU.tag, { numberingSystem: 'latn', minimumFractionDigits: 1 }).formatToParts(1234567.5), g = '', d = '.', parts = []; n.forEach(function (p) { if (p.type === 'group') g = p.value; if (p.type === 'decimal') d = p.value; if (p.type === 'integer') parts.push(p.value.length); });
    var s = new Intl.DateTimeFormat(EDU.tag, { day: '2-digit', month: '2-digit', year: 'numeric', numberingSystem: 'latn' }).formatToParts(new Date(2027, 1, 3)).map(function (p) { return p.type === 'day' ? 'dd' : p.type === 'month' ? 'mm' : p.type === 'year' ? 'yyyy' : p.type === 'literal' ? p.value.replace(/\s/g, ' ') : ''; }).join('');
    return loc = { tag: EDU.tag, dot: d === ',' ? ',' : '.', comma: /\s/.test(g) ? '\u00A0' : g || ',', lakh: parts.length > 2 && parts[parts.length - 2] === 2, short: /^[dmy\/.\- ]+$/.test(s) ? s : 'dd/mm/yyyy', us: EDU.mdy };
  }
  async function fromExcel(bytes, name, csvT) {
    var job = start(name);
    try {
      await new Promise(function (r) { setTimeout(r, 30); }); var book = csvT ? window.BOOK.table(EDU.csv.parse(csvT, /\t/.test(csvT.slice(0, 3000)) && !/,/.test(csvT.slice(0, 3000).split('\n')[0]) ? '\t' : undefined), bare(name)) : await window.BOOK.open(bytes, { needKruti: kruti });
      var B = { name: name, book: book, grids: [], use: [], fit: true, way: 'auto', head: true, row: [], lines: [], nums: true }, any = false;
      for (var i = 0; i < book.sheets.length; i++) { if (S.stop) throw code('stopped'); var G = book.sheet(i, local()); B.grids.push(G); var full = G.rows.length > 0; B.use.push(full && !book.sheets[i].hidden); any = any || full; if (i % 3 === 2) await new Promise(function (r) { setTimeout(r, 0); }); }
      if (!B.use.some(Boolean) && any) B.use = B.grids.map(function (g) { return g.rows.length > 0; }); B.ruled = B.grids.map(function (g) { return g.lines || !g.rows.some(function (r) { return r.c.some(function (c) { return c && book.xfs[c.k].line; }); }); });
      if (job !== S.job) return; drop('b'); S.b = B; S.zoomB = false; await flow(job); end(); readyB(); scaleB(); $('#stageB').scrollTop = 0; done('#gradeB');
    } catch (e) { end(); var c = e && (e.code || e.message); if (c === 'stopped') { if (S.b && !S.b.n) drop('b'); screen(); EDU.toast(t('stopped')); return; } if (!/^(oldxls|locked|notxlsx)$/.test(c)) { console.warn('[pdf-to-excel]', e && (e.stack || e.message)); } if (B && S.b === B) drop('b'); screen(); fail(errorKey(e)); }
  }
  /* all chosen sheets -> pages of paper */
  async function flow(job, my) {
    var B = S.b, list = document.createDocumentFragment(), all = [], small = 1, st = $('#cellCss') || document.head.appendChild(el('style', { id: 'cellCss' })); st.textContent = B.book.css; B.papers = []; B.paper = paperNow();
    function stopped() { return my ? my !== wish : S.stop || job !== S.job; }
    for (var i = 0; i < B.grids.length; i++) {
      if (!B.use[i]) continue; var G = B.grids[i], h = B.head ? B.row[i] || G.head : null;
      var r = await window.PAPER.make(G, B.book, { paper: B.paper, way: B.way, fit: B.fit, head: h, lines: B.lines[i] === undefined ? B.ruled[i] : B.lines[i], bench: $('#bench'), stopped: stopped, page: function (p, q) { all.push([p, q]); if (S.busy && !my) text('#workTxt', t('page_n', { n: EDU.fmt(all.length) })); } }); small = Math.min(small, r.scale);
    }
    if (stopped()) throw new Error('stopped');
    all.forEach(function (q, i) { var p = q[0], f = el('div', { class: 'px-fit' }), k = p.land ? 'l' : 'p'; if (B.papers.indexOf(k) < 0) B.papers.push(k); f.style.setProperty('--w', p.style.getPropertyValue('--w')); f.style.setProperty('--h', p.style.getPropertyValue('--h')); f.style.setProperty('--pg', 'px' + k); f.mm = p.mm; if (B.nums && all.length > 1) p.appendChild(el('div', { class: 'px-num no-i18n', text: (i + 1) + ' / ' + all.length })); f.appendChild(p); list.appendChild(f); });
    B.n = all.length; B.scale = small; var s = $('#stageB'), top = s.scrollTop; s.textContent = ''; s.appendChild(list); scaleB(); s.scrollTop = top;
  }
  function paperNow() { return EDU.paper.pick(store.get('paper', 'a4')); }
  function scaleB() { var s = $('#stageB'), w = Math.max(200, s.clientWidth - 16); [].forEach.call(s.children, function (f) { var px = f.mm * 96 / 25.4; f.style.setProperty('--s', String(Math.round(Math.min(1.3, w / px) * (S.zoomB ? Math.max(1.6, Math.min(3, px * 1.25 / Math.min(w, px))) : 1) * 1000) / 1000)); }); }
  var wish = 0, flowing = Promise.resolve();
  function anew() {
    var my = ++wish, B = S.b; if (!B || S.busy) return; readyB(); $('#stageB').classList.add('wait');
    flowing = flowing.then(function () { return new Promise(function (r) { setTimeout(r, 20); }); }).then(async function () { if (my !== wish || B !== S.b) return; try { await flow(0, my); if (B === S.b) readyB(); } catch (e) { if (e.message !== 'stopped') { console.warn('[pdf-to-excel]', e && (e.stack || e.message)); fail(errorKey(e)); } } if (my === wish) $('#stageB').classList.remove('wait'); });
  }
  function readyB() {
    var B = S.b; if (!B || !B.grids) return; var N = { fmt: 0, calc: 0, pics: 0, hidden: 0, rules: 0, cut: 0, kruti: 0 }, list = $('#diffList'), used = []; B.grids.forEach(function (G, i) { if (B.use[i]) used.push(i); if (B.use[i] || G.notes.pics && !G.rows.length) for (var k in N) N[k] = k === 'cut' ? Math.max(N[k], G.notes[k] || 0) : N[k] + (G.notes[k] || 0); });
    text('#nameB', B.name); var none = !B.n; text('#readyIc', none ? '▫️' : '✅'); text('#readyB', none ? t('b_empty') : B.n === 1 ? t('page_1') : t('pages_n', { n: EDU.fmt(B.n) })); $('#print').disabled = none; list.textContent = '';
    [['calc', { n: EDU.fmt(N.calc) }], ['fmt', { n: EDU.fmt(N.fmt) }], ['cut', { n: EDU.fmt(N.cut) }], ['pics'], ['rules'], ['hidden'], ['kruti']].forEach(function (q) { if (N[q[0]]) list.appendChild(el('li', { text: t(q[0] === 'kruti' ? 'why_kruti' : 'n_' + q[0], q[1]) })); }); show('#diff', list.children.length > 0);
    /* the sheets */
    var box = $('#sheets'), many = B.grids.filter(function (g) { return g.rows.length; }).length > 1; show('#sheetsBox', many); if (box.book !== B) { box.book = B; box.textContent = ''; B.grids.forEach(function (G, i) { if (!G.rows.length) return; var c = el('input', { type: 'checkbox', id: 'sh' + i }); c.checked = B.use[i]; c.addEventListener('change', function () { B.use[i] = c.checked; anew(); }); box.appendChild(el('label', { class: 'check px-sheetname' }, c, el('span', {}, el('span', { class: 'no-i18n', dir: 'auto', text: G.name }), B.book.sheets[i].hidden ? el('span', { class: 'muted', text: ' · ' }) : null, B.book.sheets[i].hidden ? el('span', { class: 'muted', 'data-i18n': 'hidden_s', text: t('hidden_s') }) : null))); }); }
    press('#pA4', B.paper !== 'letter'); press('#pLe', B.paper === 'letter'); press('#wAuto', B.way === 'auto'); press('#wUp', B.way === 'up'); press('#wSide', B.way === 'side');
    var one = used.length === 1 ? used[0] : -1, h = one >= 0 ? B.row[one] || B.grids[one].head : null; $('#oFit').checked = B.fit; $('#oHead').checked = B.head; $('#oNums').checked = B.nums; $('#oLines').checked = used.length > 0 && used.every(function (i) { return B.lines[i] === undefined ? B.ruled[i] : B.lines[i]; });
    show('#rowBox', B.head && one >= 0); var inp = $('#oRow'); if (document.activeElement !== inp) inp.value = h ? h[0] + 1 : ''; if (one >= 0) inp.max = B.grids[one].rows.length;
    var pc = Math.round(100 * (B.scale || 1)); show('#small', pc < 100 && !none); if (pc < 100) text('#small', t('fit_n', { n: EDU.fmt(pc) }) + (pc < 50 ? ' ' + t('fit_small') : ''));
  }
  /* the paper of the print is the paper of the file */
  var sheetCss = null;
  function paperCss() {
    if (!sheetCss) { sheetCss = el('style', { id: 'px-paper' }); document.head.appendChild(sheetCss); }
    var B = S.mode === 'b' && S.b; if (!B || !B.n) { sheetCss.textContent = EDU.paper.page('12mm'); return; }
    var L = B.paper === 'letter', w = L ? 215.9 : 210, h = L ? 279.4 : 297, q = { p: w + 'mm ' + h + 'mm', l: h + 'mm ' + w + 'mm' }; sheetCss.textContent = '@page { size: ' + q[B.papers[0] || 'p'] + '; margin: 0 } @page pxp { size: ' + q.p + '; margin: 0 } @page pxl { size: ' + q.l + '; margin: 0 }';
  }
  /* the name of the page is the name that the print window gives the PDF: a phone reads it a moment later, so it stays until the printing is over */
  async function print() { if (!S.b) return; for (var w = null; w !== flowing;) { w = flowing; await w; } if (!S.b || !S.b.n) return; paperCss(); var was = document.title, name = bare(S.b.name), back = function () { window.removeEventListener('afterprint', back); if (document.title === name) document.title = was; }; document.title = name; window.addEventListener('afterprint', back); setTimeout(function () { window.print(); setTimeout(back, 30000); }, 60); }
  window.addEventListener('beforeprint', paperCss);

  /* ------------------------------------------------------------------ the examples: a small PDF of our own, and an Excel sheet made here */
  var SAMPLE = 'JVBERi0xLjUKJeLjz9MKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9Db3VudCAyIC9LaWRzIFs5IDAgUiAxMSAwIFJdID4+CmVuZG9iagozIDAgb2JqCjw8IC9UeXBlIC9Gb250IC9TdWJ0eXBlIC9UeXBlMSAvQmFzZUZvbnQgL0hlbHZldGljYSAvRW5jb2RpbmcgL1dpbkFuc2lFbmNvZGluZyAgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhLUJvbGQgL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcgID4+CmVuZG9iago1IDAgb2JqCjw8IC9UeXBlIC9Gb250IC9TdWJ0eXBlIC9UeXBlMSAvQmFzZUZvbnQgL0hlbHZldGljYS1PYmxpcXVlIC9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nICA+PgplbmRvYmoKNiAwIG9iago8PCAvVHlwZSAvRm9udCAvU3VidHlwZSAvVHlwZTEgL0Jhc2VGb250IC9UaW1lcy1Sb21hbiAvRW5jb2RpbmcgL1dpbkFuc2lFbmNvZGluZyAgPj4KZW5kb2JqCjcgMCBvYmoKPDwgL1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvQ291cmllciAvRW5jb2RpbmcgL1dpbkFuc2lFbmNvZGluZyAgPj4KZW5kb2JqCjggMCBvYmoKPDwgL0ZpbHRlciAvRmxhdGVEZWNvZGUgL0xlbmd0aCAxMDI3ID4+CnN0cmVhbQp4nKWYTW/jNhCG7/0VPLbAQCWHX2KP2W5vCywSY++yw8Tqam3D9m6Rf1/YljSDbWAN2VOcwyPyETnDl3pYqd//QmW8Wr0oo7TSyqigG61VTNc/q2/q1w/74y4f1dN2f/hDbbrTVq33+6+gPnVvCjXG39Tqb/Vx9cvD+DT9ztN8mJ72Z3fOdwnj/4Pkc9cPp7uUxdD4yKnHvMn9j/x8F3NWNyZx7HPXLyApNAE58tAN3W4zW+mmVf+ocFHQ6pvyNlx/Derp9kDz/iuy8ws377/an7npRRH44bI4/U5tu93zXdSl2OiWowheX/65i40z1W3lTAl86oZ8UvsXdd5m9dy93cWttdfZsnEh+MXZTpKEOTDL2E0ytKFOkoFf8ms+d+shn+7PE03jkIO2tQ16iRyHIIbQxPvYKBfcvO5lcgR+6oevqts9q/Uxdwu7bRQkOLjQeNHqMciCQb30XkZBhzNVJkhgzRZluIG2NVJJwjxobYSriHP1ujJJAj8OeXM+9pv+/KbW/TCI1pFwb1FYhXyy4EKSKfrU1iky8LHf5OtGfRn2348SQQYb74WVyKcK1rilpR8F41y/vkyQwJqNynAEY6SryLAADheLeJT0VPhlkgQ+5t1ZveyPV8nTdn+4P11zsyQeAZfPt8mSMAcotrRzEccySwIf86Hrj9NanjbdkEUblp5gtZNaMggSotDS6EpLAqs2rGFRxTor7KwMC4AhyA5/18613BZJMvBzd8hHte5eRYc/A03SQjkGBdDRy1bQhbmGU5lc4C2nO76B2ubhkBd66q0UGWzAicMbwxwElCq6uYCNLnMksmaX8oEhRGkpMiwApiS0RKy1JLIsozLQ2iQ8GRnkIQVhhHOa7kNlCZyR5SGVwUEv9sTJkCAP1kdZuLGRar4shjOyZpfygSHpxaIaLRkWAcPiFWW0pHuyKcvijKyJqQy/NUqRo2cBJ8bF8Dc6WlfrSGR5TmVw9EZYjQwKoHGxRY2GhnpNWRJnZNVeJRzB2MUDfLIkrAUThJd+pI9epiyOM7IqqTK+JKky7NZaZZqB6r8skDOyMqqyJ+DyfCdNgjxE6XcqdKFW0/2vyxXDEWyIwv7KsBb0MjZaIvWeskTOyLKwyocUf8hhUISERriGmvpOWRRnZHla5cMWpFWGBXBR6Gha6jpliZyRNfuUDwwhSc9Ihl16axJa+rbWksiytMpATNLvOAyK0EYry3K3k+k2VFkWZ2R5WmWw962wEhkUwRphxjGGvqWU5XFGVu1Sw+5UCRcvR5MlYQnQOdk6JkobZZGcwJqsSvTtKigRTCzhtFrL/KKu9COwPKcSG3UUlmFkPUandz73JA5hHG9+dKC9ZmUuOw0n7l8hJTeFCmVuZHN0cmVhbQplbmRvYmoKOSAwIG9iago8PCAvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbMCAwIDU5NSA4NDJdIC9SZXNvdXJjZXMgPDwgL0ZvbnQgPDwgL0YxIDMgMCBSIC9GMiA0IDAgUiAvRjMgNSAwIFIgL0Y0IDYgMCBSIC9GNSA3IDAgUiA+PiA+PiAvQ29udGVudHMgOCAwIFIgPj4KZW5kb2JqCjEwIDAgb2JqCjw8IC9GaWx0ZXIgL0ZsYXRlRGVjb2RlIC9MZW5ndGggNTUxID4+CnN0cmVhbQp4nJ2WS4/aMBCA7/0Vc2wlK7XH7ytqe1tptRv1bsA8tllAIWrFv68IEA8PJQ4ncuDL+PM8MpMSvv9CEBzKBQjgwEGA4QXnYG37U37C1x+hid+g/ICf5ZfJI0LoOyQ2YV3teymJptCWUm9xFtd/47wXU5IXwlPsNawHEG8KgxSZhCpsZp0VLxz8A8PBGgWfoKVpnyp4P71QPL4ipS7vQwkv4QDI0V6d5Ba83FQi30MV97BdQLOKMA+HXlxKWXB3FZiJ9jC9mPKi0EgxwRlqWeh+7qyJ2EVT4zQT+RY3DSy2dau5X213/QcWJ08SmSHP8LQ3mGM8W5N31YF6nCYnFbwL6/qSzv0sVLH/xCgKhVexhcnVTJBlTto8TWPdk5qEfKZoaWAmjxWZVbQEOxYt+qHbOWtq00Uz4zQT+Rp2sYZpWO5zkkhAq3BYr00igTxTzmQmUaYBYMfZSTp5Qn1gsIrVLtY5/UhgwZTO7UeCOcZlrqNIze/GOSbyqUJNuGCnWZJlmTDPrHZ5ltrzJy0J+TsuYxOmVcyqUxpSiwJ1jh2BPNPcDmFnO5N63o+zS+TLuvoDYTOHaR3DPMswwVqozE4kkGPeY2GzDFXXv5KPM0zkM1VKcMH88EfuPE4pxplXhiSy24K09Oct6PjUbUGPF0WNXXfnLInk7+W2CdXAimjbQyMZd8zjXUrvFj5+ywnPlHX3VesphqcFUZHNchkBj5nBC/cf6J1mZgplbmRzdHJlYW0KZW5kb2JqCjExIDAgb2JqCjw8IC9UeXBlIC9QYWdlIC9QYXJlbnQgMiAwIFIgL01lZGlhQm94IFswIDAgNTk1IDg0Ml0gL1Jlc291cmNlcyA8PCAvRm9udCA8PCAvRjEgMyAwIFIgL0YyIDQgMCBSIC9GMyA1IDAgUiAvRjQgNiAwIFIgL0Y1IDcgMCBSID4+ID4+IC9Db250ZW50cyAxMCAwIFIgPj4KZW5kb2JqCnhyZWYKMCAxMgowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMTUgMDAwMDAgbiAKMDAwMDAwMDA2NCAwMDAwMCBuIAowMDAwMDAwMTI4IDAwMDAwIG4gCjAwMDAwMDAyMjYgMDAwMDAgbiAKMDAwMDAwMDMyOSAwMDAwMCBuIAowMDAwMDAwNDM1IDAwMDAwIG4gCjAwMDAwMDA1MzUgMDAwMDAgbiAKMDAwMDAwMDYzMSAwMDAwMCBuIAowMDAwMDAxNzMxIDAwMDAwIG4gCjAwMDAwMDE4OTcgMDAwMDAgbiAKMDAwMDAwMjUyMSAwMDAwMCBuIAp0cmFpbGVyCjw8IC9TaXplIDEyIC9Sb290IDEgMCBSIC9JRCBbPDliMTNmMmZlMTZkYzVhYTVkNGQ4YzQyYTY0ZTlkZDk3PiA8OWIxM2YyZmUxNmRjNWFhNWQ0ZDhjNDJhNjRlOWRkOTc+XSA+PgpzdGFydHhyZWYKMjY4OQolJUVPRgo=';
  function samplePdf() { var b = atob(SAMPLE), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  async function sampleB() {
    if (S.busy) return; var M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), I = ['Rent', 'Electricity', 'Water', 'Salaries', 'Transport', 'Repairs', 'Paper and printing', 'Telephone', 'Cleaning', 'Insurance'], cols = [{ name: 'Expense', kind: 's', vals: [] }].concat(M.map(function (m) { return { name: m, kind: 'n', vals: [], sum: 0 }; }), [{ name: 'Total', kind: 'n', vals: [] }]);
    I.concat('Total').forEach(function (n, i) { var sum = 0; cols[0].vals.push({ t: 's', s: n }); M.forEach(function (m, k) { var c = cols[k + 1], v = i === I.length ? c.sum : i === 0 ? 12000 : i === 3 ? 28500 : 400 + (i * 733 + k * 291 + i * k * 57) % 2600; if (i < I.length) c.sum += v; sum += v; c.vals.push(num(v)); }); cols[13].vals.push(num(sum)); });
    function num(v) { return { t: 'n', v: v, f: '#,##0', s: v.toFixed(0) + ',', dec: 0 }; }
    var blob = await window.XLSX.write([{ name: 'Expenses 2027', blocks: [{ head: [{ c: cols.map(function (c) { return c.name; }), sp: {} }], cols: cols, n: I.length + 1, rows: [], rtl: false, totals: I.map(function () { return false; }).concat(true) }] }], { title: 'Expenses 2027' });
    fromExcel(new Uint8Array(await blob.arrayBuffer()), 'Expenses 2027.xlsx');
  }

  /* ------------------------------------------------------------------ buttons */
  function mode(m) { if (S.busy || S.mode === m) return; S.mode = m; S.err = null; message(); screen(); if (m === 'a' && S.a) preview(); if (m === 'b' && S.b) scaleB(); }
  $('#mA').onclick = function () { mode('a'); }; $('#mB').onclick = function () { mode('b'); };
  function pick(q) { var f = $(q); f.value = ''; f.click(); }
  $('#openA').onclick = $('#otherA').onclick = function () { engine().catch(function () { /* told when a file is opened */ }); pick('#fileA'); }; $('#openB').onclick = $('#otherB').onclick = function () { pick('#fileB'); };
  $('#fileA').addEventListener('change', function () { openFile(this.files[0], 'a'); }); $('#fileB').addEventListener('change', function () { openFile(this.files[0], 'b'); });
  $('#sampleA').onclick = function () { if (!S.busy) fromPdf(samplePdf(), 'Cash book May 2027.pdf'); }; $('#sampleB').onclick = sampleB;
  $('#stop').onclick = function () { S.stop = true; }; $('#retry').onclick = function () { var f = S.again; S.err = null; S.again = null; message(); if (f) f(); };
  $('#save').onclick = save; $('#csv').onclick = csv; $('#print').onclick = print;
  function arrange(on) { if (S.all === on || !S.a) return; S.all = on; store.set('all', on); again(); } $('#each').onclick = function () { arrange(false); }; $('#together').onclick = function () { arrange(true); };
  $('#vTable').onclick = function () { S.view = 'table'; view(); }; $('#vPdf').onclick = function () { S.view = 'pdf'; var T = S.a.T[S.k]; if (T && !T.parts.some(function (p) { return p.page === S.page; })) S.page = T.parts[0].page; view(); preview(); };
  function flip(d) { if (S.view === 'table' && S.a.T.length) { go(S.k + d); return; } S.page = Math.max(0, Math.min(S.a.n - 1, S.page + d)); var here = partsHere(); if (here.length && !here.some(function (q) { return q.i === S.k; })) { S.k = here[0].i; S.line = 1; S.edit = false; S.show = STEP; tables(); saving(); } view(); preview(); }
  $('#prevP').onclick = function () { flip(-1); }; $('#nextP').onclick = function () { flip(1); };
  $('#more').onclick = function () { S.show += 400; view(); };
  $('#optHead').addEventListener('change', function () { var T = S.a.T[S.k], on = this.checked; if (T.auto === undefined) T.auto = T.head; T.want = on ? Math.max(1, T.auto) : 0; rebuild(T); again(); });
  $('#optSingle').addEventListener('change', function () { var T = S.a.T[S.k]; T.single = this.checked; rebuild(T); again(); });
  $('#editGo').onclick = function () { editOn(); preview().then(focusLine); }; $('#editEnd').onclick = function () { S.edit = false; view(); marks(); $('#editGo').focus(); };
  $('#prevL').onclick = function () { S.line--; tools(); marks(); }; $('#nextL').onclick = function () { S.line++; tools(); marks(); }; $('#moveL').onclick = function () { step(-2); }; $('#moveR').onclick = function () { step(2); }; $('#addL').onclick = addLine; $('#delL').onclick = delLine;
  $('#readPage').onclick = $('#readBig').onclick = readPage; $('#reset').onclick = function () { if (S.busy || !S.a) return; var p = S.page; fresh().then(function () { $('#list').textContent = ''; S.view = 'pdf'; S.page = p; var h = partsHere()[0]; if (h) S.k = h.i; draw(); preview(); }); };
  /* the lines: arrow keys (with Shift further), Delete; or a finger or the mouse */
  $('#stageA').addEventListener('keydown', function (e) {
    var l = e.target.closest && e.target.closest('.px-line'); if (!l) return; var T = S.a.T[S.k], d = e.shiftKey ? 8 : 1;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -d : d); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); S.line = Math.max(1, Math.min(T.xs.length - 2, S.line + (e.key === 'ArrowUp' ? -1 : 1))); tools(); marks(); focusLine(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delLine(); focusLine(); }
  });
  $('#stageA').addEventListener('pointerdown', function (e) {
    var l = e.target.closest && e.target.closest('.px-line'); if (!l || e.button) return; e.preventDefault(); var over = $('#over'), T = S.a.T[S.k], no = l.no, from = e.clientX, x0 = T.xs[no], moved = false; S.line = no; marks(); tools(); focusLine();
    function go(q) { var d = (q.clientX - from) / over.k; if (!moved && Math.abs(q.clientX - from) < 3) return; moved = true; moveTo(no, x0 + d, true); } function up() { document.removeEventListener('pointermove', go); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); if (moved) moveTo(no, T.xs[no]); }
    document.addEventListener('pointermove', go); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  });
  $('#stageA').addEventListener('click', function (e) { var o = $('#over'); if (!o || S.edit) return; var r = o.getBoundingClientRect(), x = (e.clientX - r.left) / o.k, y = (e.clientY - r.top) / o.k, q = partsHere().filter(function (q) { var xs = window.TABLES.bounds(q.T); return x > xs[0] + q.p.dx - 3 && x < xs[xs.length - 1] + q.p.dx + 3 && y > q.p.y0 - 5 && y < q.p.y1 + 5; })[0]; if (q && q.i !== S.k) { S.k = q.i; S.line = 1; S.show = STEP; tables(); view(); marks(); saving(); } });
  function big(b, on) { b.setAttribute('aria-pressed', String(on)); b.firstElementChild.textContent = on ? '−' : '＋'; b.setAttribute('data-i18n-aria-label', on ? 'smaller' : 'bigger'); b.setAttribute('aria-label', t(on ? 'smaller' : 'bigger')); }
  $('#zoomA').onclick = function () { S.zoomA = !S.zoomA; big(this, S.zoomA); preview(); }; $('#zoomB').onclick = function () { S.zoomB = !S.zoomB; big(this, S.zoomB); scaleB(); };
  /* Excel -> PDF: the choices */
  function setPaper(id) { var B = S.b; if (!B) return; if (EDU.paper.pick(id) !== id) EDU.paper.set(id); if (EDU.paper.pick(id) === id) store.set('paper', id); if (B.paper !== id) { B.paper = id; anew(); } }
  $('#pA4').onclick = function () { setPaper('a4'); }; $('#pLe').onclick = function () { setPaper('letter'); };
  function way(w) { if (S.b && S.b.way !== w) { S.b.way = w; anew(); } } $('#wAuto').onclick = function () { way('auto'); }; $('#wUp').onclick = function () { way('up'); }; $('#wSide').onclick = function () { way('side'); };
  $('#oFit').addEventListener('change', function () { S.b.fit = this.checked; anew(); }); $('#oHead').addEventListener('change', function () { S.b.head = this.checked; anew(); }); $('#oNums').addEventListener('change', function () { S.b.nums = this.checked; anew(); });
  $('#oLines').addEventListener('change', function () { var B = S.b, on = this.checked; B.use.forEach(function (u, i) { if (u) B.lines[i] = on; }); anew(); });
  var slow = 0; $('#oRow').addEventListener('input', function () { var e = this; clearTimeout(slow); slow = setTimeout(function () { var B = S.b, i = B && B.use.indexOf(true), v = parseInt(e.value, 10); if (!B || i < 0 || !(v >= 1 && v <= B.grids[i].rows.length)) return; B.row[i] = [v - 1, v - 1]; anew(); }, 500); });
  EDU.paper.onChange(function () { if (S.b && S.b.paper !== paperNow()) anew(); if (S.a) again(); });

  var over = 0;
  window.addEventListener('dragover', function (e) { if (!e.dataTransfer || [].indexOf.call(e.dataTransfer.types || [], 'Files') < 0) return; e.preventDefault(); if (S.busy) return; document.body.classList.add('px-over-page'); clearTimeout(over); over = setTimeout(function () { document.body.classList.remove('px-over-page'); }, 300); });
  window.addEventListener('drop', function (e) { if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); document.body.classList.remove('px-over-page'); openFile(e.dataTransfer.files[0], S.mode); });
  /* the frame may give the stage its width only after the first drawing; a phone is turned */
  var calm = 0; function wider() { clearTimeout(calm); calm = setTimeout(function () { if (S.mode === 'a' && S.a && S.view === 'pdf') preview(); if (S.b) scaleB(); }, 150); }
  if (window.ResizeObserver) { var seenW = {}; ['#stageA', '#stageB'].forEach(function (q) { new ResizeObserver(function () { var w = $(q).clientWidth; if (w && w !== seenW[q]) { seenW[q] = w; wider(); } }).observe($(q)); }); } else window.addEventListener('resize', wider);

  function render() { loc = null; message(); if (S.busy && S.work) progress(S.work.n, S.work.of); if (S.a && S.a.grade && !S.busy) { draw(); if (S.view === 'pdf') marks(); } readyB(); big($('#zoomA'), S.zoomA); big($('#zoomB'), S.zoomB); }
  EDU.init({ slug: 'pdf-to-excel', title: 'app_title', wide: true, waKey: 'shell_wa_tool', paper: 'own' });
  screen(); EDU.onLang(render); render();
  window.__appTest = { S: S, open: openFile, engine: engine, size: size, bare: bare, busy: function () { return S.busy; }, rest: function () { return Promise.all([making, flowing]); } };
})();
