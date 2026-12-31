/* Video Cutter & Compressor: the page. The work on the video itself is in engine.js (window.VCUT). */
(function () {
  'use strict';
  var V = window.VCUT || { room: function () { return Promise.resolve({ max: 0 }); }, load: function () { return Promise.reject({ code: 'old' }); }, open: function () { return Promise.reject({ code: 'old' }); }, close: function () { } }, t = EDU.t, store = EDU.store('video-cutter');
  var $ = function (s) { return document.querySelector(s); }, all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var MIN = 0.2, MAXPARTS = 200;
  var S = { i: null, url: '', panel: 'cut', view: 'start', work: null, results: [] };
  function fresh() { S.a = 0; S.b = S.i ? S.i.dur : 0; S.remove = false; S.mode = S.i && !S.i.anew ? 'copy' : 'anew'; S.split = 0; S.max = 0; S.short = 0; S.ratio = 0; S.pos = 0.5; S.turn = 0; S.sound = true; S.at = 0; }
  var ownSec = store.get('ownSec'), ownMb = store.get('ownMb');
  if (!(typeof ownSec === 'number' && ownSec >= 1 && ownSec <= 3600)) ownSec = 45;
  if (!(typeof ownMb === 'number' && ownMb >= 0.2 && ownMb <= 4000)) ownMb = 10;
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ---------------------------------------------------------------- times and sizes as text */
  function clock(s, dec) {
    var k = dec === undefined ? 1 : dec, p = Math.pow(10, k), n = Math.round(Math.max(0, s) * p) / p, h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), r = (n % 60).toFixed(k);
    if (n % 60 < 10) r = '0' + r;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + r;
  }
  function T(s, dec) { return '\u2066' + clock(s, dec) + '\u2069'; }
  function short(s) { return T(s, Math.abs(s - Math.round(s)) < 0.05 ? 0 : 1); }
  function parseTime(x) {
    x = String(x).trim().replace(/[٫,]/g, '.').replace(/[٠-٩۰-۹]/g, function (c) { return c.charCodeAt(0) & 15; }).replace(/[०-൯]/g, function (c) { var d = (c.charCodeAt(0) - 0x966) % 128; return d < 10 ? d : c; });        /* the scripts of India stand 128 places apart */
    if (!/^(\d{1,3}:){0,2}\d+(\.\d*)?$/.test(x)) return NaN;
    return x.split(':').reduce(function (n, p) { return n * 60 + parseFloat(p); }, 0);
  }
  function size(b) {
    var mb = b / V.MB;
    return '\u2066' + (mb < 0.95 ? EDU.fmt(Math.max(1, Math.round(b / 1000))) + ' KB' : mb < 1000 ? EDU.fmt(mb, { maximumFractionDigits: mb < 100 ? 1 : 0 }) + ' MB' : EDU.fmt(mb / 1000, { maximumFractionDigits: 1 }) + ' GB') + '\u2069';
  }
  function wh(w, h) { return '\u2066' + w + ' × ' + h + '\u2069'; }
  function show(el, on) { if (el.hidden === !!on) el.hidden = !on; }
  function text(el, s) { if (el.textContent !== s) el.textContent = s; }

  /* ---------------------------------------------------------------- what the choices mean for the file */
  function wish() {
    var i = S.i, o = { a: S.a, b: S.b, remove: S.remove, split: S.split === 'own' ? ownSec : S.split, target: (S.max === 'own' ? ownMb : S.max) * V.MB, short: S.short, ratio: S.ratio, pos: S.pos, turn: S.turn, sound: S.sound && !!i.a };
    var whole = !o.remove && o.a < 0.03 && o.b > i.dur - 0.03; if (whole) { o.a = 0; o.b = i.dur; }
    var len = o.remove ? o.a + i.dur - o.b : o.b - o.a, parts = V.chunks(len, o.split), side = o.turn % 180 !== 0, w = side ? i.h : i.w, h = side ? i.w : i.h, c = V.cropOf(w, h, o.ratio, o.pos);
    o.len = len; o.longest = Math.max.apply(null, parts); o.parts = parts.length; if (parts.length === 1) o.split = 0;
    var must = !!c || (o.short && o.short < (c ? Math.min(c.width, c.height) : i.big)) || (o.target && (i.vb + (o.sound ? i.ab : 0)) * o.longest / 8 * 1.06 > o.target);
    o.changed = !whole || o.split > 0 || o.turn > 0 || (i.a && !o.sound) || !!must;
    if (!i.anew) { o.anew = false; o.blocked = !!must; }
    else o.anew = !i.canCopy || !!must || (whole && !o.split ? !o.changed && S.mode === 'anew' : S.mode === 'anew');
    o.must = !!must && i.anew;
    /* nothing to do at all: the same H.264 file again */
    if (!o.changed && !(o.anew && (i.vc !== 'avc' || i.box !== 'mp4'))) o.idle = true;
    if (o.anew && !o.short && i.big > 1080 && (V.small || !i.canBig)) { o.short = 1080; o.capped = true; }
    return o;
  }

  /* ---------------------------------------------------------------- the editor */
  var vid = $('#vid'), still = $('#still'), frame = $('#frame'), crop = $('#crop'), live = false, seeking = false, seekT = 0, want = null, partPlay = false;
  /* the height is taken when the video opens or the phone is turned, not when the browser's bar slides away while somebody scrolls: the picture must not grow under the finger */
  var tall = 0, seenW = 0;
  function layout() {
    if (!S.i || S.view !== 'edit') return;
    if (seenW !== window.innerWidth || window.innerWidth >= 900 || Math.abs(tall - window.innerHeight) > 160) { seenW = window.innerWidth; tall = window.innerHeight; } var low = window.innerWidth < 900 && tall <= 740; $('#edit').classList.toggle('low', low);
    var box = $('#stage').clientWidth, wide = window.innerWidth >= 900, free = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--edu-h')) || window.innerHeight - 130;
    var high = wide ? Math.max(220, free - 250) : low ? clamp(tall * 0.245, 130, 190) : clamp(tall * 0.38, 190, 380), side = S.turn % 180 !== 0, w = side ? S.i.h : S.i.w, h = side ? S.i.w : S.i.h, k = Math.min(box / w, high / h);
    var fw = Math.max(60, Math.round(w * k)), fh = Math.max(60, Math.round(h * k)); frame.style.width = fw + 'px'; frame.style.height = fh + 'px';
    [vid, still].forEach(function (e) { e.style.width = (side ? fh : fw) + 'px'; e.style.height = (side ? fw : fh) + 'px'; e.style.transform = 'translate(-50%,-50%) rotate(' + S.turn + 'deg)'; });
    var c = V.cropOf(w, h, S.ratio, S.pos); show(crop, !!c); show($('#posW'), !!c);
    if (c) { crop.style.insetInlineStart = c.left / w * 100 + '%'; crop.style.insetBlockStart = c.top / h * 100 + '%'; crop.style.width = c.width / w * 100 + '%'; crop.style.height = c.height / h * 100 + '%'; crop.setAttribute('aria-valuenow', Math.round(S.pos * 100)); crop.setAttribute('aria-orientation', w / h > S.ratio ? 'horizontal' : 'vertical'); $('#pos').value = Math.round(S.pos * 100); }
  }
  function marks() {
    var d = S.i.dur, A = S.a / d * 100, B = S.b / d * 100, tl = $('#tl'), px = tl.clientWidth - 44;
    tl.classList.toggle('rm', S.remove);
    $('#hA').style.insetInlineStart = (px * A / 100) + 'px'; $('#hB').style.insetInlineStart = (22 + px * B / 100) + 'px';
    var x = $('#offA').style, y = $('#offB').style;
    if (S.remove) { x.insetInlineStart = A + '%'; x.width = B - A + '%'; y.width = '0'; } else { x.insetInlineStart = '0'; x.width = A + '%'; y.insetInlineStart = B + '%'; y.width = 100 - B + '%'; }
    [['#hA', S.a], ['#hB', S.b]].forEach(function (q) { var e = $(q[0]); e.setAttribute('aria-valuemax', d.toFixed(1)); e.setAttribute('aria-valuenow', q[1].toFixed(1)); e.setAttribute('aria-valuetext', clock(q[1])); });
    playhead();
  }
  function playhead() {
    if (!S.i) return; var h = $('#head'); h.style.setProperty('--at', clamp(S.at / S.i.dur * 100, 0, 100) + '%'); h.setAttribute('aria-valuemax', S.i.dur.toFixed(1)); h.setAttribute('aria-valuenow', S.at.toFixed(1)); h.setAttribute('aria-valuetext', clock(S.at));
    text($('#cur'), clock(S.at));
  }
  function ticks(list) {
    var box = $('#ticks'); box.textContent = '';
    if (list && list.length > 1 && list.length <= 60) list.forEach(function (x) { var i = document.createElement('i'); i.className = 'vc-tick'; i.style.insetInlineStart = x / S.i.dur * 100 + '%'; box.appendChild(i); });
  }
  /* show the picture of a moment; while a finger moves, only the last wish counts */
  function seek(s) {
    S.at = clamp(s, 0, S.i.dur); playhead(); want = Math.min(S.at, Math.max(0, S.i.vEnd - 0.02));
    if (live) { if (!busy()) jump(); }
    else if (S.i.canRead) drawStill();
  }
  function busy() { return seeking && performance.now() - seekT < 1200; }        /* a player that forgets to answer must not stop everything */
  function jump() { seeking = true; seekT = performance.now(); try { vid.currentTime = Math.max(want, 0.001); } catch (e) { seeking = false; } want = null; }
  vid.addEventListener('seeked', function () { seeking = false; if (want !== null && live) jump(); });
  var drawing = false;
  async function drawStill() {
    if (drawing) return; drawing = true; var i = S.i;
    try { while (want !== null && S.i === i) { var s = want; want = null; var c = await V.frameAt(i, s, { height: Math.min(i.h, 540), poolSize: 1 }); if (c && S.i === i) { still.width = c.width; still.height = c.height; still.getContext('2d').drawImage(c, 0, 0); } } } catch (e) { /* the picture stays as it was */ }
    drawing = false;
  }
  function playing() { return live && !vid.paused; }
  function pause() { if (live) vid.pause(); }
  function toggle() {
    if (!live) return; if (playing()) return pause();
    var d = S.i.dur;
    if (S.remove) { if (S.at >= d - 0.1) seek(0); partPlay = true; }
    else { var inside = S.at >= S.a - 0.02 && S.at < S.b - 0.08; if (!inside && (S.at >= d - 0.1 || Math.abs(S.at - S.b) < 0.4 || S.at < S.a)) { seek(S.a); inside = true; } partPlay = inside; }
    vid.muted = !S.sound; var p = vid.play(); if (p) p.catch(function () { /* the next press tries again */ }); tick();
  }
  function tick() {
    if (!playing()) return; requestAnimationFrame(tick); if (busy()) return;
    S.at = vid.currentTime; playhead();
    if (!partPlay) return;
    if (S.remove) { if (S.at >= S.a && S.at < S.b - 0.05) { if (S.b >= S.i.dur - 0.05) { pause(); seek(S.a); } else seek(S.b); } }
    else if (S.at >= S.b - 0.02) { pause(); seek(S.b); }
  }
  ['play', 'pause', 'ended'].forEach(function (n) { vid.addEventListener(n, playState); });
  function playState() { var on = playing(); frame.classList.toggle('on', on); text($('#playTxt'), on ? t('pause') : t('play')); $('#playBtn b').textContent = on ? '⏸️' : '▶️'; $('#bigPlay').setAttribute('aria-label', on ? t('pause') : t('play')); }

  /* everything the choices change on the page */
  var job = 0;
  function sumLine(o, p, len, parts, longest, est) {
    var i = S.i, sum = [parts > 1 ? t('parts', { n: EDU.fmt(parts), t: short(longest) }) : T(len)]; if (p.w !== i.w || p.h !== i.h) sum.push(wh(p.w, p.h));
    sum.push(t(parts > 1 ? 'about_each' : 'about', { size: size(est) })); if (i.a && !o.sound) sum.push(t('sound_off'));
    text($('#sum'), sum.join(' · ')); text($('#goTxt'), parts > 1 ? t('go_n', { n: EDU.fmt(parts) }) : t('go'));
  }
  /* the seconds of each file of a layout */
  function lengths(files) { return files.map(function (f) { return f.reduce(function (n, q) { return n + q[1] - q[0]; }, 0); }); }
  function most(l) { return l.reduce(function (a, b) { return Math.max(a, b); }, 0); }
  function update() {
    if (!S.i || S.view !== 'edit') return;
    var i = S.i, o = wish(), n = ++job, p, anew = i.anew;
    layout(); marks();
    ['aIn', 'bIn'].forEach(function (id) { var e = $('#' + id); if (document.activeElement !== e) e.value = clock(id === 'aIn' ? S.a : S.b); });
    text($('#lenTxt'), t(S.remove ? 'removed' : 'length', { t: T(S.b - S.a) }));
    all('#keepSeg button').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.keep === '1') !== S.remove)); });
    all('#modeSeg button').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.mode === 'anew') === (o.must ? true : S.mode === 'anew'))); b.disabled = (b.dataset.mode === 'anew' && !anew) || (b.dataset.mode === 'copy' && (!i.canCopy || o.must)); });
    all('#switch button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.p === S.panel)); }); ['cut', 'split', 'size', 'shape'].forEach(function (k) { show($('#p_' + k), S.panel === k); });
    press('#splitChips', S.split); press('#maxChips', S.max); press('#picChips', S.short); press('#shapeChips', S.ratio); show($('#ownSecW'), S.split === 'own'); show($('#ownMbW'), S.max === 'own');
    all('#maxChips button, #picChips button, #shapeChips button').forEach(function (b) { b.disabled = !anew && b.dataset.v !== '0'; });
    $('#soundBtn').setAttribute('aria-pressed', String(S.sound && !!i.a)); $('#soundBtn').disabled = !i.a; $('#soundBtn b').textContent = S.sound && i.a ? '🔊' : '🔇'; text($('#soundTxt'), t(S.sound && i.a ? 'sound_on' : 'sound_off')); vid.muted = !S.sound;

    var how = $('#howHint'), why = i.canRead ? 'no_write' : 'no_read';
    text(how, !anew ? t(why) : o.must ? t('must') : S.mode === 'anew' ? t('exact_h') : t('fast_h'));
    if (S.mode === 'copy' && !o.must) V[S.remove ? 'keyAfter' : 'keyBefore'](i, S.remove ? S.b : S.a).then(function (k) {
      if (n !== job) return; var off = k === null ? (i.dur - S.b > 0.04 ? 1 : 0) : Math.abs(k - (S.remove ? S.b : S.a)), s = anew ? t('fast_h') : t(why);
      /* no full picture after the gap: a copy would lose the whole rest of the video, and nobody asked for that */
      if (S.remove && k === null && off && anew) { S.mode = 'anew'; update(); text(how, t('gap_exact')); return; }
      if (off > 0.06) s += ' · ' + (S.remove ? (k === null ? t('fast_none') : t('fast_on', { t: T(k) })) : t('fast_at', { t: T(k) })); text(how, s);
    }).catch(function () { /* the plain text stays */ });

    var ok = true, note = '', bad = false;
    if (o.parts > MAXPARTS) { ok = false; note = t('too_many', { n: EDU.fmt(o.parts) }); }
    else if (o.len < 0.1) { ok = false; note = t('all_gone'); }
    p = V.plan(i, o, o.longest);
    if (ok && o.target && p.tooSmall) { ok = false; note = t('too_small', { n: EDU.fmt(Math.max(p.least, Math.ceil(o.target / V.MB) )) }); }
    if (!note && o.capped) note = t('capped');
    if (!note && p.lost) { note = t('no_sound'); }
    if (o.idle) { ok = false; }
    if (o.idle) { text($('#sum'), t(o.target ? 'fits_size' : 'idle')); text($('#goTxt'), t('go')); } else sumLine(o, p, o.len, o.parts, o.longest, p.est);
    $('#goBtn').disabled = !ok; $('#goCard').classList.toggle('idle', !!o.idle && !o.target);
    say(note || S.err || '', bad); S.o = o; S.p = p;

    /* the parts: in the exact way they are known at once; the fast way has to look for the full pictures first */
    var info = $('#splitInfo'), exact = function () { var x = 0, l = V.chunks(o.len, o.split), pts = l.map(function (d) { var y = x; x += d; return o.remove && y >= o.a ? y + o.b - o.a : y + (o.remove ? 0 : o.a); }); ticks(o.split ? pts : null); text(info, o.split ? t('parts', { n: EDU.fmt(o.parts), t: short(o.longest) }) : S.split ? t('fits_one') : ''); };
    if (!o.split || o.anew || o.parts > MAXPARTS) exact();
    /* a copy is longer or shorter than the handles say: the line above the button gives the real length */
    if (!o.anew && !o.idle && o.parts <= MAXPARTS) V.layout(i, o).then(function (f) {
      if (n !== job) return; if (f && f.length) { var l = lengths(f), top = most(l); sumLine(o, p, l[0], l.length, top, (i.vb + p.ab) * top / 8); } if (!o.split) return;
      if (!f) { ticks(null); text(info, anew ? '' : t('far_apart')); if (anew) { S.mode = 'anew'; update(); text(info, info.textContent + ' · ' + t('now_exact')); } else $('#goBtn').disabled = true; return; }
      ticks(f.map(function (s) { return s[0][0]; })); text(info, t('parts', { n: EDU.fmt(f.length), t: short(most(lengths(f))) }) + ' · ' + t('parts_fast'));
    }).catch(function () { /* told when the work starts */ });
  }
  function press(sel, v) { all(sel + ' button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(v) || (typeof v === 'number' && Math.abs(parseFloat(b.dataset.v) - v) < 0.001))); }); }
  function say(s) { var e = $('#note'); text(e, s); show(e, !!s); }
  function pictureChips() {
    var box = $('#picChips'); box.textContent = '';
    [0, 1080, 720, 480, 360].forEach(function (v) { if (v && v >= S.i.big) return; var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.v = v; b.textContent = v ? '\u2066' + v + 'p\u2069' : t('as_is') + ' (\u2066' + S.i.big + 'p\u2069)'; box.appendChild(b); });
  }
  function fileRow() { if (!S.i) return; text($('#fName'), S.i.name); text($('#fInfo'), [short(S.i.dur), wh(S.i.w, S.i.h), size(S.i.size)].join(' · ')); text($('#whole'), clock(S.i.dur)); }

  /* ---------------------------------------------------------------- opening */
  function view(v) { S.view = v; show($('#start'), v === 'start'); show($('#edit'), v === 'edit'); show($('#work'), v === 'work'); if (v !== 'edit') pause(); window.scrollTo(0, 0); }
  var startErr = null;
  function fail(e) { startErr = e; startMsg(errText(e)); }
  function trouble(e) { S.oops = e; S.err = e ? errText(e) : ''; }
  function startMsg(s, busy) { var e = $('#startMsg'); text(e, s); show(e, !!s); e.classList.toggle('warning', !busy); all('#start button').forEach(function (b) { b.disabled = !!busy; }); }
  function errText(e) {
    var c = e && e.code; if (c === 'storage') return t('e_storage', { need: size(e.need), free: size(e.free) }); if (c === 'big') return t('e_big', { size: size(e.max) });
    if (c === 'small') return t('e_small'); return t({ offline: 'e_offline', old: 'e_old', novideo: 'e_novideo', codec: 'e_codec', unreadable: 'e_open' }[c] || 'e_failed');
  }
  var opening = 0;
  async function openFile(f, panel) {
    if (!f) return; var n = ++opening, back = S.view; if (panel) S.panel = panel;
    if (S.work) return; startErr = null; pause(); if (back !== 'start') view('start'); startMsg(t('opening'), true);
    try {
      var i = await V.open(f); if (n !== opening) return V.close(i);
      closeFile(); S.i = i; S.err = ''; fresh(); startMsg(''); view('edit'); live = false; seeking = false; want = null;
      show(vid, true); show(still, false); show(frame, true); show($('#noView'), false); show($('#bigPlay'), true); $('#playBtn').disabled = false; $('#picBtn').disabled = false; $('#bigPlay').style.visibility = 'hidden';
      fileRow(); pictureChips(); update(); player(i); film();
    } catch (e) {
      if (n !== opening) return; if (!e.code) console.warn(e); if (!S.i) return fail(e);
      /* a file that cannot be opened must not cost the video that was open before */
      startMsg(''); view(back === 'work' && S.results.length ? 'work' : 'edit'); if (S.view === 'work') EDU.toast(errText(e)); else { trouble(e); update(); film(); $('#note').scrollIntoView({ block: 'nearest' }); }
    }
  }
  function closeFile() { if (S.url) { vid.removeAttribute('src'); vid.load(); URL.revokeObjectURL(S.url); S.url = ''; } V.close(S.i); S.i = null; dropResults(); }
  function player(i) {
    S.url = URL.createObjectURL(i.file); var done = false;
    function ok() { if (done || S.i !== i) return; if (!vid.videoWidth) return no(); done = true; live = true; $('#bigPlay').style.visibility = ''; seek(S.at); playState(); }
    function no() {        /* the browser's player refuses: pictures from the library, or none at all */
      if (done || S.i !== i) return; done = true; live = false; show(vid, false); show($('#bigPlay'), false); $('#playBtn').disabled = true;
      if (i.canRead) { show(still, true); seek(S.at); } else { show(frame, false); show($('#noView'), true); $('#picBtn').disabled = true; }
    }
    vid.onloadedmetadata = ok; vid.onerror = no; vid.muted = !S.sound; vid.src = S.url; vid.load(); setTimeout(no, 7000);
  }
  /* the strip of small pictures behind the handles */
  var reel = 0;
  async function film() {
    var me = ++reel, i = S.i, c = $('#strip'), r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r); if (!w || !h) return; c.width = w; c.height = h; if (!i.canRead) return;
    var n = clamp(Math.round(w / (h * i.w / i.h)), 4, 12), x = c.getContext('2d'), sw = w / n;
    try { await V.strip(i, n, h, function (k, img) { var s = Math.max(sw / img.width, h / img.height), dw = sw / s, dh = h / s; x.drawImage(img, (img.width - dw) / 2, (img.height - dh) / 2, dw, dh, Math.floor(k * sw), 0, Math.ceil(sw), h); }, function () { return S.i === i && me === reel && S.view !== 'start'; }); } catch (e) { /* the times work without pictures */ }
  }

  /* ---------------------------------------------------------------- making */
  var lock = null, hid = false;
  async function awake() { try { if (navigator.wakeLock && document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen'); } catch (e) { lock = null; } }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') hid = true; else if (S.work) awake(); });
  function seen() { return new Promise(function (ok) { if (document.visibilityState === 'visible') return ok(); document.addEventListener('visibilitychange', function f() { if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', f); ok(); } }); }); }
  window.addEventListener('beforeunload', function (e) { if (S.work) { e.preventDefault(); e.returnValue = ''; } });

  function stem() { return S.i.name.replace(/\.[^.]{1,5}$/, '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').trim().slice(0, 60).replace(/[\ud800-\udbff]$/, '') || 'video'; }
  async function go() {
    if (S.work || !S.i) return; var i = S.i, o = wish(); if (o.idle || $('#goBtn').disabled) return;
    var sig = { stop: false }; S.err = ''; S.work = { sig: sig, part: 0, n: o.parts, done: 0, t0: performance.now(), pass: 1 }; dropResults(); hid = false; view('work'); show($('#wBusy'), true); show($('#rRow'), false); show($('#rAll'), false); show($('#rVid'), false); show($('#rNote'), false); $('#rList').textContent = ''; progress(0); awake(); $('#wTitle').focus({ preventScroll: true });
    try {
      for (var round = 0; ; round++) {
        var files = await V.layout(i, o), end = files && files.length ? files[files.length - 1] : null; if (!files || (o.remove && !o.anew && i.anew && i.dur - o.b > 0.04 && (!end || end[end.length - 1][1] <= o.b))) { if (!i.anew) throw V.E('failed'); o.anew = true; continue; } if (!files.length) throw V.E('failed');
        var lens = lengths(files), total = lens.reduce(function (a, b) { return a + b; }, 0), plan = V.plan(i, o, most(lens));
        var r = await V.room(); if (files.length > 1 && r.disk && plan.est / most(lens) * total * 1.1 > r.free) throw V.E('storage', { need: plan.est / most(lens) * total, free: r.free });
        S.work.n = files.length; S.work.t0 = performance.now(); S.work.gone = 0; var again = false;
        for (var k = 0; k < files.length; k++) {
          S.work.part = k; S.work.pass = 1; title();
          var step = function (x) { progress((S.work.gone + lens[k] * x) / total); };
          try { var out = await V.make(i, { segs: files[k], plan: plan, turn: o.turn, target: o.target }, { signal: sig, progress: step, again: function (q) { S.work.pass = q; title(); } }); }
          catch (e) {
            if (e.code === 'over' && !o.anew && i.anew) { o.anew = true; again = true; break; }        /* the copy came out too big: once more, written anew */
            if (e.code === 'failed' && hid && !S.work.retry) { S.work.retry = true; await seen(); hid = false; k--; continue; }        /* phones stop a page that is out of sight */
            throw e;
          }
          S.work.gone += lens[k]; add(out, k, files.length, o);
        }
        if (!again) break; dropResults(); $('#rList').textContent = '';
      }
      finish(o, plan);
    } catch (e) {
      if (e !== V.CANCEL && !e.code) console.warn(e); var some = S.results.length; S.work = null; unlock();
      if (some) { finish(o, null, e); } else { trouble(e === V.CANCEL ? null : e); view('edit'); update(); if (e !== V.CANCEL) $('#note').scrollIntoView({ block: 'nearest' }); if (e === V.CANCEL) EDU.toast(t('stopped')); $('#goBtn').focus({ preventScroll: true }); }
    }
  }
  function unlock() { if (lock) { try { lock.release(); } catch (e) { /* gone already */ } lock = null; } }
  function title() { var w = S.work; if (!w) return; text($('#wTitle'), w.n > 1 ? t('part_of', { a: EDU.fmt(w.part + 1), b: EDU.fmt(w.n) }) : t('making')); }
  function progress(x) {
    var w = S.work; if (!w) return; w.x = x; var p = Math.min(99, Math.floor(x * 100)); text($('#wPct'), EDU.fmt(p) + '%'); $('#wBar').style.width = p + '%'; $('#wProg').setAttribute('aria-valuenow', p);
    var s = (performance.now() - w.t0) / 1000, left = x > 0.02 && s > 1.5 ? s / x * (1 - x) : 0;
    text($('#wLeft'), (w.pass > 1 ? t('again') : left > 90 ? t('left_m', { n: EDU.fmt(Math.round(left / 60)) }) : left ? t('left_s', { n: EDU.fmt(Math.max(1, Math.ceil(left / 5) * 5)) }) : ''));
  }
  function canShare(f) { try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } }
  function add(out, k, n, o) {
    var ext = out.box === 'webm' ? '.webm' : '.mp4', num = String(k + 1); while (num.length < String(n).length) num = '0' + num;
    var name = stem() + '_' + (n > 1 ? num : o.target || o.short ? 'small' : 'cut') + ext, r = { name: name, size: out.blob.size, len: out.len, w: out.w, h: out.h, url: URL.createObjectURL(out.blob), file: new File([out.blob], name, { type: out.blob.type }), drop: out.drop, saved: false, no: n > 1 ? '\u2066' + EDU.fmt(k + 1) + '/' + EDU.fmt(n) + '\u2069' : '' }; S.results.push(r);
    r.li = document.createElement('li'); $('#rList').appendChild(r.li); row(r); if (n === 1) see(r);
  }
  function row(r) {
    var li = r.li, many = S.results.length > 1 || (S.work && S.work.n > 1); li.textContent = ''; li.classList.toggle('done', r.saved);
    var d = document.createElement('div'), b = document.createElement('bdi'), s = document.createElement('small'), box = document.createElement('div'); b.className = 'no-i18n'; b.textContent = r.name; s.className = 'muted small'; /* the name may be cut off at its end, where the number is */ s.textContent = (r.no ? [r.no] : []).concat([short(r.len), wh(r.w, r.h), size(r.size)]).join(' · ') + (r.saved ? ' · ✓ ' + t('saved_mark') : ''); d.appendChild(b); d.appendChild(s); li.appendChild(d); box.className = 'row';
    if (many) { var v = document.createElement('button'); v.type = 'button'; v.className = 'btn vc-see'; v.setAttribute('aria-label', t('play') + ' · ' + r.name); v.innerHTML = '<span aria-hidden="true">▶</span>'; v.onclick = function () { see(r); $('#rVid').scrollIntoView({ block: 'nearest' }); var p = $('#rVid').play(); if (p) p.catch(function () { }); }; box.appendChild(v); }
    var a = document.createElement('a'); a.className = 'btn' + (r.saved ? '' : ' btn-primary'); a.href = r.url; a.download = r.name; a.textContent = t('save'); r.a = a; a.addEventListener('click', function () { r.saved = true; setTimeout(function () { mark(r); }, 50); }); box.appendChild(a);
    if (canShare(r.file)) { var c = document.createElement('button'); c.type = 'button'; c.className = 'btn'; c.textContent = t('share'); c.onclick = function () { navigator.share({ files: [r.file] }).then(function () { r.saved = true; mark(r); }).catch(function (e) { if (e && e.name !== 'AbortError') EDU.toast(t('no_share')); }); }; box.appendChild(c); }
    li.appendChild(box);
  }
  function mark(r) { var had = r.li.contains(document.activeElement); row(r); if (had) r.a.focus({ preventScroll: true }); }
  function see(r) { var e = $('#rVid'); e.src = r.url; show(e, true); }
  function finish(o, plan, err) {
    var n = S.results.length; S.work = null; unlock(); show($('#wBusy'), false); show($('#rRow'), true); show($('#rAll'), n > 1); S.end = { o: o, plan: plan, err: err }; endText(); if (n > 1) see(S.results[0]); $('#wTitle').focus({ preventScroll: true });
  }
  function endText() {
    var E = S.end; if (!E || !S.results.length) return; var n = S.results.length, r = S.results[0], s = '';
    text($('#wTitle'), E.err ? t('some', { n: EDU.fmt(n) }) : n > 1 ? t('ready_n', { n: EDU.fmt(n) }) : t('ready'));
    if (E.err) s = E.err === V.CANCEL ? '' : errText(E.err); else if (E.plan && E.plan.lost) s = t('no_sound'); else if (n === 1 && (E.o.target || E.o.short)) s = t('was', { a: size(S.i.size), b: size(r.size) }); else if (r.name.slice(-5) === '.webm') s = t('webm');
    text($('#rNote'), s); show($('#rNote'), !!s);
  }
  function dropResults() { S.results.forEach(function (r) { URL.revokeObjectURL(r.url); r.drop(); }); S.results = []; S.end = null; var e = $('#rVid'); if (e.getAttribute('src')) { e.removeAttribute('src'); e.load(); } }
  async function saveAll() { for (var k = 0; k < S.results.length; k++) { var r = S.results[k]; r.a.click(); await new Promise(function (ok) { setTimeout(ok, 700); }); } }

  /* one picture of the video, turned and cropped like the video, as JPG */
  async function picture() {
    var i = S.i, c = null, b = $('#picBtn'); if (!i) return; pause(); b.disabled = true;
    try {
      try { if (i.canRead) c = await V.frameAt(i, S.at); } catch (e) { c = null; } if (!c && live) c = vid; if (!c) throw 0;
      var w0 = c.videoWidth || c.width, h0 = c.videoHeight || c.height, side = S.turn % 180 !== 0, w = side ? h0 : w0, h = side ? w0 : h0, k = V.cropOf(w, h, S.ratio, S.pos) || { left: 0, top: 0, width: w, height: h }, out = document.createElement('canvas'), x = out.getContext('2d');
      out.width = k.width; out.height = k.height; x.translate(-k.left + w / 2, -k.top + h / 2); x.rotate(S.turn * Math.PI / 180); x.drawImage(c, -w0 / 2, -h0 / 2, w0, h0);
      var blob = await new Promise(function (ok) { out.toBlob(ok, 'image/jpeg', 0.93); }); if (!blob) throw 0; S.pic = { w: out.width, h: out.height, size: blob.size, canvas: out };
      EDU.download(stem() + '_' + clock(S.at).replace(/:/g, '-') + '.jpg', blob); EDU.toast(t('pic_saved'));
    } catch (e) { EDU.toast(t('e_failed')); }
    b.disabled = false;
  }

  /* ---------------------------------------------------------------- hands and keys */
  function setEnd(which, v) { if (which === 'a') S.a = clamp(v, 0, Math.max(0, S.b - MIN)); else S.b = clamp(v, Math.min(S.a + MIN, S.i.dur), S.i.dur); S.err = ''; }
  function move(which, v) { pause(); setEnd(which, v); seek(which === 'a' ? S.a : S.b); update(); }
  function timeAt(x) { var r = $('#head').getBoundingClientRect(); return clamp((x - r.left) / r.width, 0, 1) * S.i.dur; }
  function drag(el, start, go, end) {
    el.addEventListener('pointerdown', function (e) {
      if (e.button) return; var id = e.pointerId, keep = start(e); frame.classList.add('scrub'); try { el.setPointerCapture(id); } catch (x) { /* fine without */ }
      function m(q) { if (q.pointerId === id) go(q, keep); } function u(q) { if (q.pointerId !== id) return; el.removeEventListener('pointermove', m); el.removeEventListener('pointerup', u); el.removeEventListener('pointercancel', u); frame.classList.remove('scrub'); if (end) end(q, keep); }
      el.addEventListener('pointermove', m); el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u);
    });
  }
  ['a', 'b'].forEach(function (w) {
    var el = $(w === 'a' ? '#hA' : '#hB');
    drag(el, function (e) { e.preventDefault(); el.focus({ preventScroll: true }); return { off: S[w] - timeAt(e.clientX) }; }, function (e, k) { move(w, timeAt(e.clientX) + k.off); });
    el.addEventListener('keydown', function (e) { var d = keyStep(e); if (d === null) return; e.preventDefault(); move(w, d === -Infinity ? 0 : d === Infinity ? S.i.dur : S[w] + d); });
  });
  function keyStep(e) { var k = e.key, f = e.shiftKey ? 1 : 0.1; return k === 'ArrowRight' || k === 'ArrowUp' ? f : k === 'ArrowLeft' || k === 'ArrowDown' ? -f : k === 'PageUp' ? 5 : k === 'PageDown' ? -5 : k === 'Home' ? -Infinity : k === 'End' ? Infinity : null; }
  drag($('#head'), function (e) { pause(); seek(timeAt(e.clientX)); return 1; }, function (e) { seek(timeAt(e.clientX)); });
  $('#head').addEventListener('keydown', function (e) { var d = keyStep(e); if (d === null) return; e.preventDefault(); pause(); seek(d === -Infinity ? 0 : d === Infinity ? S.i.dur : S.at + d); });
  drag(crop, function (e) { e.preventDefault(); crop.focus({ preventScroll: true }); return { x: e.clientX, y: e.clientY, p: S.pos, far: 0 }; }, function (e, k) {
    var f = frame.getBoundingClientRect(), c = crop.getBoundingClientRect(), across = f.width - c.width > f.height - c.height, room = across ? f.width - c.width : f.height - c.height, d = across ? e.clientX - k.x : e.clientY - k.y; k.far = Math.max(k.far, Math.abs(e.clientX - k.x) + Math.abs(e.clientY - k.y)); if (k.far < 5 || room < 2) return; S.pos = clamp(k.p + d / room, 0, 1); layout();
  }, function (e, k) { if (k.far < 5) toggle(); else update(); });
  crop.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); return toggle(); } var d = keyStep(e); if (d === null) return; e.preventDefault(); var up = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; S.pos = d === -Infinity ? 0 : d === Infinity ? 1 : clamp(S.pos + (up || Math.sign(d)) * (e.shiftKey || Math.abs(d) > 1 ? 0.1 : 0.02), 0, 1); update(); });
  $('#pos').addEventListener('input', function () { S.pos = this.value / 100; layout(); }); $('#pos').addEventListener('change', update);

  all('.vc-step button').forEach(function (b) {        /* one press = a tenth of a second; held down it runs, faster and faster */
    var w = b.dataset.step[0], sign = b.dataset.step[1] === '+' ? 1 : -1, timer = 0, ran = false;
    function stop() { clearTimeout(timer); timer = 0; }
    b.addEventListener('pointerdown', function (e) { if (e.button) return; ran = false; var n = 0; stop(); timer = setTimeout(function f() { ran = true; n++; move(w, S[w] + sign * (n < 12 ? 0.1 : n < 40 ? 0.5 : 2)); timer = setTimeout(f, 90); }, 420); });
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (x) { b.addEventListener(x, stop); }); b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () { stop(); if (ran) { ran = false; return; } move(w, Math.round(S[w] * 10 + sign) / 10); });
  });
  [['aIn', 'a'], ['bIn', 'b']].forEach(function (q) {
    var e = $('#' + q[0]); function take() { var v = parseTime(e.value); if (!isNaN(v) && Math.abs(v - S[q[1]]) > 0.049) move(q[1], v); e.value = clock(S[q[1]]); }
    e.addEventListener('blur', take); e.addEventListener('keydown', function (k) { if (k.key === 'Enter') { take(); e.select(); } }); e.addEventListener('focus', function () { e.select(); });
  });
  $('#hereA').onclick = function () { pause(); if (S.at > S.i.dur - MIN) return; if (S.at > S.b - MIN) S.b = S.i.dur; setEnd('a', S.at); update(); };
  $('#hereB').onclick = function () { pause(); if (S.at < MIN) return; if (S.at < S.a + MIN) S.a = 0; setEnd('b', S.at); update(); };
  all('#keepSeg button').forEach(function (b) { b.onclick = function () {
    var r = b.dataset.keep === '0'; if (r === S.remove) return; S.remove = r; S.err = ''; pause();
    /* everything is still chosen: show at once what "remove" means, with a piece in the middle */
    if (r && S.a < 0.03 && S.b > S.i.dur - 0.03) { S.a = Math.round(S.i.dur * 4) / 10; S.b = Math.round(S.i.dur * 6) / 10; S.auto = S.a + ':' + S.b; } else if (!r && S.auto === S.a + ':' + S.b) { S.a = 0; S.b = S.i.dur; }
    update();
  }; });
  all('#modeSeg button').forEach(function (b) { b.onclick = function () { S.mode = b.dataset.mode; S.err = ''; update(); }; });
  all('#switch button').forEach(function (b) { b.onclick = function () { S.panel = b.dataset.p; update(); }; });
  function chips(sel, key, num, after) { $(sel).addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || b.disabled) return; S[key] = b.dataset.v === 'own' ? 'own' : parseFloat(b.dataset.v); if (key === 'ratio') S.ratio = { 0.5625: 9 / 16, 1.7778: 16 / 9 }[b.dataset.v] || S.ratio; S.err = ''; update(); if (S[key] === 'own' && after) $(after).focus({ preventScroll: true }); }); }
  chips('#splitChips', 'split', 1, '#ownSec'); chips('#maxChips', 'max', 1, '#ownMb'); chips('#picChips', 'short'); chips('#shapeChips', 'ratio');
  $('#ownSec').value = ownSec; $('#ownMb').value = ownMb;
  $('#ownSec').addEventListener('input', function () { var v = parseFloat(this.value); if (v > 0) { ownSec = v = clamp(v, 1, 3600); store.set('ownSec', v); S.err = ''; update(); } }); $('#ownSec').addEventListener('blur', function () { this.value = ownSec; });
  $('#ownMb').addEventListener('input', function () { var v = parseFloat(String(this.value).replace(',', '.')); if (v > 0) { ownMb = v = clamp(v, 0.2, 4000); store.set('ownMb', v); S.err = ''; update(); } }); $('#ownMb').addEventListener('blur', function () { this.value = ownMb; });
  $('#playBtn').onclick = toggle; $('#bigPlay').onclick = toggle; vid.addEventListener('click', toggle); $('#picBtn').onclick = picture; $('#goBtn').onclick = go;
  $('#soundBtn').onclick = function () { S.sound = !S.sound; update(); }; $('#turnBtn').onclick = function () { S.turn = (S.turn + 90) % 360; S.err = ''; update(); };
  $('#stopBtn').onclick = function () { if (S.work) S.work.sig.stop = true; }; $('#allBtn').onclick = saveAll;
  $('#backBtn').onclick = function () { view('edit'); update(); playState(); $('#goBtn').focus({ preventScroll: true }); };
  function ask(panel) { V.load().catch(function () { /* told when the file is opened */ }); S.want = panel; $('#file').value = ''; $('#file').click(); }
  $('#openBtn').onclick = function () { ask('cut'); }; $('#otherBtn').onclick = function () { ask(''); }; $('#newBtn').onclick = function () { ask(''); }; all('.vc-tile').forEach(function (b) { b.onclick = function () { ask(b.dataset.do); }; });
  $('#file').addEventListener('change', function () { openFile(this.files[0], S.want); });
  $('#sampleBtn').onclick = async function () { var n = opening; startErr = null; startMsg(t('opening'), true); try { var f = await V.sample(); if (n === opening) await openFile(f, 'cut'); } catch (e) { if (n === opening) fail(e); } };
  if (typeof VideoEncoder === 'undefined') show($('#sampleBtn'), false);
  var over = 0; window.addEventListener('dragover', function (e) { if (S.work || !e.dataTransfer || [].indexOf.call(e.dataTransfer.types || [], 'Files') < 0) return; e.preventDefault(); document.body.classList.add('vc-drop'); clearTimeout(over); over = setTimeout(function () { document.body.classList.remove('vc-drop'); }, 250); });
  window.addEventListener('drop', function (e) { if (S.work || !e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); openFile(e.dataTransfer.files[0], S.i ? '' : 'cut'); });
  if (window.ResizeObserver) { var last = 0; new ResizeObserver(function () { var w = $('#stage').clientWidth; if (w && w !== last) { last = w; layout(); if (S.i) { marks(); film(); } } }).observe($('#stage')); }
  window.addEventListener('resize', function () { if (S.view === 'edit') { layout(); marks(); } });

  /* ---------------------------------------------------------------- texts */
  function render() {
    V.room().then(function (r) { text($('#limitTxt'), t('limit', { size: size(Math.floor(r.max / 1e8) * 1e8 || r.max) })); });
    all('#splitChips button').forEach(function (b) { if (+b.dataset.v) b.textContent = t('sec', { n: EDU.fmt(+b.dataset.v) }); });
    if (startErr) startMsg(errText(startErr)); if (S.err && S.oops) S.err = errText(S.oops);
    if (S.i) { fileRow(); pictureChips(); update(); playState(); if (S.work) { title(); progress(S.work.x || 0); } S.results.forEach(row); endText(); }
  }
  EDU.init({ slug: 'video-cutter', title: 'app_title', waKey: 'shell_wa_tool', music: false });
  fresh(); EDU.onLang(render); render();
  window.__appTest = { S: S, open: openFile, wish: function () { return wish(); }, update: update, go: go, move: move, seek: seek, parseTime: parseTime, clock: clock, live: function () { return live; } };
})();
