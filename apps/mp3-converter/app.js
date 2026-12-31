/* MP3 Converter: the page. The work on the sound itself is in engine.js (window.VCONV).
   Files wait in one list (S.rows). A row knows its choices (start, end, title, artist, sound track) and its finished file; the settings above count for all rows.
   What a finished file was made with is kept as one text (sig): when a choice changes, the row is due again, and when it changes back, the file is still there. */
(function () {
  'use strict';
  var V = window.VCONV || { MB: 1e6, open: function () { return Promise.reject({ code: 'old' }); }, load: function () { return Promise.reject({ code: 'old' }); }, loadMp3: function () { return Promise.reject({ code: 'old' }); } };
  var t = EDU.t, store = EDU.store('mp3-converter'), $ = function (s) { return document.getElementById(s); };
  var MAX = 50, KB = [64, 128, 192, 320], FMT = ['mp3', 'm4a', 'wav'], MIN = 0.1;
  var S = { rows: [], set: settings(store.get('set')), work: null, gone: null, note: null, change: false }, ids = 0;
  function settings(o) { o = o && typeof o === 'object' ? o : {}; return { fmt: FMT.indexOf(o.fmt) < 0 ? 'mp3' : o.fmt, kbps: KB.indexOf(o.kbps) < 0 ? 192 : o.kbps, mono: o.mono === true, loud: o.loud === true, auto: o.auto === true }; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ---------------------------------------------------------------- times, sizes and names as text */
  function clock(s, dec) {
    var k = dec || 0, p = Math.pow(10, k), n = Math.round(Math.max(0, s) * p) / p, h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), r = (n % 60).toFixed(k); if (n % 60 < 10) r = '0' + r;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + r;
  }
  function iso(s) { return '\u2066' + s + '\u2069'; }
  function T(s) { return iso(clock(s, s < 10 && Math.abs(s - Math.round(s)) > 0.05 ? 1 : 0)); }
  function parseTime(x) {
    x = String(x).trim().replace(/[٫,]/g, '.').replace(/[٠-٩۰-۹]/g, function (c) { return c.charCodeAt(0) & 15; }).replace(/[०-൯]/g, function (c) { var d = (c.charCodeAt(0) - 0x966) % 128; return d < 10 ? d : c; });        /* the scripts of India stand 128 places apart */
    if (!/^(\d{1,3}:){0,2}\d+(\.\d*)?$/.test(x)) return NaN;
    return x.split(':').reduce(function (n, p) { return n * 60 + parseFloat(p); }, 0);
  }
  function size(b) {
    var mb = b / V.MB;
    return iso(mb < 0.95 ? EDU.fmt(Math.max(1, Math.round(b / 1000))) + ' KB' : mb < 1000 ? EDU.fmt(mb, { maximumFractionDigits: mb < 100 ? 1 : 0 }) + ' MB' : EDU.fmt(mb / 1000, { maximumFractionDigits: 1 }) + ' GB');
  }
  /* the name without its ending and without the signs a file name may not have; letters of every script stay. Phones allow 255 bytes, and an Indian letter is three */
  function stem(name) {
    var s = String(name).replace(/\.[^.\s]{1,5}$/, '').replace(/[\\/:*?"<>|\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.]+|[\s.]+$/g, ''), b = new TextEncoder();
    while (b.encode(s).length > 200) s = s.slice(0, -1).replace(/[\ud800-\udbff]$/, ''); return s.trim() || 'sound';
  }
  function nameFor(r, ext) {
    var s = stem(r.file.name), n = 1, name, used = {}; S.rows.forEach(function (q) { if (q !== r && q.out) used[q.out.name.toLowerCase()] = 1; });
    do { name = s + (n > 1 ? ' (' + n + ')' : '') + '.' + ext; n++; } while (used[name.toLowerCase()]); return name;
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function button(cls, text, on) { var b = el('button', 'btn ' + cls, text); b.type = 'button'; b.onclick = on; return b; }
  function show(e, on) { if (e.hidden === !!on) e.hidden = !on; }
  function text(e, s) { if (e.textContent !== s) e.textContent = s; }

  /* ---------------------------------------------------------------- which rows have something to do */
  function sig(r) { var s = S.set, w = s.fmt === 'wav'; return [s.fmt, w ? 0 : s.kbps, s.mono, s.loud, r.from, r.to, r.track, r.title, r.artist].join('\u0001'); }
  function ready(r) { return r.out && r.out.sig === sig(r); }
  function due(r) { return r.state === 'ok' && !ready(r) && r.failed !== sig(r); }
  function pending() { return S.rows.filter(due); }
  function turns() { return pending().filter(function (r) { return r.box.hidden; }); }        /* somebody is writing in the others: they wait until the panel is closed */
  function results() { return S.rows.filter(ready); }
  function job(r) { var s = S.set; return { from: r.from, to: r.to, fmt: s.fmt, kbps: s.kbps, mono: s.mono, loud: s.loud, title: r.title, artist: r.artist }; }
  function errText(e) {
    var c = e && e.code; if (c === 'storage') return t('e_storage', { need: size(e.need), free: size(e.free) }); if (c === 'big') return t('e_big', { size: size(e.max) }); if (c === 'codec') return t('e_codec', { kind: iso(e.kind) });
    return t({ offline: 'e_offline', old: 'e_old', unreadable: 'e_open', nosound: 'e_nosound', locked: 'e_locked', empty: 'e_empty', broken: 'e_broken', long: 'e_long' }[c] || 'e_failed');
  }

  /* ---------------------------------------------------------------- one row of the list: made once, then only its texts change */
  function build(r) {
    var li = r.li = el('li', 'mc-item'), top = el('div', 'mc-top'), x = el('span'); r.name = el('bdi', 'no-i18n'); r.info = el('small'); x.appendChild(r.name); x.appendChild(r.info); top.appendChild(x);
    r.editB = button('btn-sm', '', function () { edit(r); }); r.editB.setAttribute('aria-expanded', 'false'); top.appendChild(r.editB);
    r.x = button('btn-sm btn-ghost mc-x', '', function () { remove(r); }); r.x.innerHTML = '<span aria-hidden="true">✕</span>'; top.appendChild(r.x); li.appendChild(top);
    r.bar = el('div', 'progress'); r.barIn = el('span'); r.bar.setAttribute('role', 'progressbar'); r.bar.setAttribute('aria-valuemin', '0'); r.bar.setAttribute('aria-valuemax', '100'); r.bar.appendChild(r.barIn); li.appendChild(r.bar);
    r.err = el('p', 'callout warning small mc-err'); r.errT = el('span'); r.err.appendChild(r.errT); r.again = button('btn-sm', '', function () { retry(r); }); r.err.appendChild(r.again); li.appendChild(r.err);
    r.acts = el('div', 'mc-acts'); r.playB = button('', '', function () { play(r); }); r.saveA = el('a', 'btn'); r.saveA.addEventListener('click', function () { var o = r.out; if (o) setTimeout(function () { o.saved = true; paint(r); bottom(); }, 50); }); r.shareB = button('', '', function () { share(r); });
    [r.playB, r.saveA, r.shareB].forEach(function (b) { r.acts.appendChild(b); }); li.appendChild(r.acts); r.box = el('div'); r.box.hidden = true; li.appendChild(r.box); $('list').appendChild(li);
  }
  function icon(b, sign, word) { b.textContent = ''; var i = el('span', '', sign); i.setAttribute('aria-hidden', 'true'); b.appendChild(i); b.appendChild(document.createTextNode(' ' + word)); }
  function paint(r) {
    var ok = ready(r), busy = S.work && S.work.row === r, o = r.out, e = r.state === 'bad' ? r.why : r.failed && r.failed === sig(r) ? r.why : null, line = [];
    text(r.name, ok ? o.name : r.file.name); r.li.classList.toggle('done', !!ok); r.li.classList.toggle('busy', !!busy);
    if (r.state === 'wait' || r.state === 'read') line = [size(r.file.size), r.state === 'wait' ? t('st_queued') : t('loading')];
    else if (busy) line = [t('working', { a: EDU.fmt(S.work.k), b: EDU.fmt(S.work.n) })];
    else if (ok) line = [T(o.len), size(o.size)].concat(o.saved ? ['✓ ' + t('saved_mark')] : []);
    else if (r.state === 'ok') line = [T(r.i.dur)].concat(part(r) ? [iso(clock(r.from, 1) + ' → ' + clock(r.to, 1))] : [], [size(r.file.size)], S.work && due(r) ? [t('st_queued')] : []);
    else line = [size(r.file.size)];
    text(r.info, line.join(' · ')); show(r.bar, busy); if (busy) bar(r.bar, r.barIn, S.work.x);
    show(r.err, !!e || (ok && !!(o.cut || o.gap))); text(r.errT, e ? errText(e) : ok && o.cut ? t('cut_at', { t: T(o.cut) }) : ok && o.gap ? t('gap') : ''); show(r.again, !!e && !busy && ['failed', 'storage', 'big'].indexOf(e.code) >= 0); text(r.again, t('try_again'));
    show(r.editB, r.state === 'ok' && !busy); icon(r.editB, '✏️', t('edit')); r.editB.setAttribute('aria-label', t('edit') + ' · ' + r.file.name); show(r.x, !busy); r.x.setAttribute('aria-label', t('remove_photo', { name: r.file.name })); r.x.title = t('remove_photo', { name: r.file.name });
    show(r.acts, ok); if (ok) { icon(r.playB, r.sound && !r.sound.paused ? '⏸' : '▶', t(r.sound && !r.sound.paused ? 'pause' : 'play')); r.playB.setAttribute('aria-label', t(r.sound && !r.sound.paused ? 'pause' : 'play') + ' · ' + o.name); r.saveA.href = o.url; r.saveA.download = o.name; icon(r.saveA, '💾', t('save')); r.saveA.setAttribute('aria-label', t('save') + ' · ' + o.name); icon(r.shareB, '📤', t('share')); show(r.shareB, canShare(o.file)); }
    if (!ok) hush(r); if (busy) shut(r);
  }
  function part(r) { return r.from > 0.02 || r.to < r.i.dur - 0.02; }
  function bar(b, inner, x) { var p = Math.min(99, Math.floor(x * 100)); inner.style.width = p + '%'; b.setAttribute('aria-valuenow', p); }

  /* ---------------------------------------------------------------- the page as a whole */
  function update() {
    var some = S.rows.length > 0; show($('start'), !some); ['head', 'goCard'].forEach(function (n) { show($(n), some); }); show($('desk'), some || !!S.gone); S.rows.forEach(paint); text($('count'), t('count', { n: EDU.fmt(S.rows.length) })); show($('clearBtn'), S.rows.length > 1 && !S.work); show($('undo'), !!S.gone); if (S.gone) text($('undoT'), t('removed') + ' · ' + S.gone.what);
    var s = S.set, wav = s.fmt === 'wav'; [].forEach.call($('fmtSeg').children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === s.fmt)); }); [].forEach.call($('qChips').children, function (b) { b.setAttribute('aria-pressed', String(+b.dataset.v === s.kbps)); });
    show($('qBox'), !wav); show($('wavNote'), wav); $('mono').checked = s.mono; $('loud').checked = s.loud; show($('set'), some && !S.work); message(); bottom();
  }
  function message() {
    var n = S.note, e = $('msg'); show(e, !!n); if (!n) return; text($('msgT'), n.err ? errText(n.err) : t(n.key, n.v)); show($('msgBtn'), !!n.go);
  }
  function tell(n) { S.note = n; message(); if (n) $('msg').scrollIntoView({ block: 'nearest' }); }
  /* the card with the button: before, while and after */
  function bottom() {
    var p = pending(), d = results(), w = S.work, held = !!(S.note && S.note.load), reading = !held && S.rows.some(function (r) { return r.state === 'wait' || r.state === 'read'; }), done = !w && !p.length && !reading && !held && d.length > 0;
    $('desk').classList.toggle('done', done); $('desk').classList.toggle('change', S.change); show($('goBusy'), !!w); show($('goReady'), !w && !done); show($('goDone'), done);
    if (w) { text($('busyT'), t('working', { a: EDU.fmt(Math.max(1, w.k)), b: EDU.fmt(w.n) }) + (w.left ? ' · ' + w.left : '')); bar($('bar'), $('barIn'), w.all); }
    else if (done) {
      var one = d.length === 1; text($('doneT'), d.length < S.rows.length ? t('some', { a: EDU.fmt(d.length), b: EDU.fmt(S.rows.length) }) : one ? t('ready') : t('ready_n', { n: EDU.fmt(d.length) })); text($('allT'), one ? t('save') : t('save_all')); show($('zipBtn'), !one); show($('chgBtn'), true);
      text($('zipBtn'), S.zipping ? t('zipping') : t('dl_zip')); $('zipBtn').disabled = !!S.zipping;
    } else {
      var len = 0, est = 0; p.forEach(function (r) { len += r.to - r.from; est += V.plan(r.i, job(r)).est; });
      text($('sum'), p.length ? [t('count', { n: EDU.fmt(p.length) }), T(len), t('about', { size: size(est) })].join(' · ') : reading ? t('loading') : ''); show($('sum'), p.length > 0 || reading);
      show($('halt'), !!S.halt); text($('goT'), p.length > 1 ? t('go_n', { n: EDU.fmt(p.length) }) : t('go')); $('goBtn').disabled = !p.length || reading || held; $('goCard').classList.toggle('idle', !p.length && !reading);
    }
  }
  function changed() { show($('each'), false); store.set('set', S.set); S.halt = false; S.note = S.note && S.note.go ? S.note : null; update(); }

  /* ---------------------------------------------------------------- files come in: one after the other is looked at */
  function add(list) {
    list = [].slice.call(list || []).filter(function (f) { return f && typeof f.size === 'number'; }); if (!list.length) return; forget(); S.halt = S.change = false; show($('each'), false);
    var room = MAX - S.rows.length, over = list.length > room; if (over) list = list.slice(0, Math.max(0, room));
    list.forEach(function (f) { var r = { id: ++ids, file: f, state: 'wait', track: -1, from: 0, to: 0, title: '', artist: '' }; S.rows.push(r); build(r); });
    S.note = over ? { key: 'too_many', v: { n: EDU.fmt(MAX) } } : S.note && S.note.go ? S.note : null; update(); if (over) $('msg').scrollIntoView({ block: 'nearest' }); look();
  }
  var looking = null;
  function look() { return looking || (looking = lookAll().then(function () { looking = null; }, function (e) { looking = null; console.warn(e); })); }
  async function lookAll() {
    for (;;) {
      var r = S.rows.filter(function (q) { return q.state === 'wait'; })[0]; if (!r) return; r.state = 'read'; paint(r); bottom();
      try {
        var i = await V.open(r.file, r.track); r.i = i; r.track = i.track; r.from = 0; r.to = i.dur; r.title = (i.tags.title || stem(r.file.name)).slice(0, 200); r.artist = (i.tags.artist || '').slice(0, 200); r.state = 'ok';
        if (S.note && S.note.load) S.note = null;
      } catch (e) {
        /* without the library no file can be looked at: they all wait, and one button tries again */
        if (e.code === 'offline' || e.code === 'old') { r.state = 'wait'; paint(r); tell({ err: e, load: true, go: e.code === 'offline' ? function () { tell(null); look(); } : null }); bottom(); return; }
        if (!e.code) console.warn(e); r.state = 'bad'; r.why = e;
      }
      paint(r); message(); bottom();
    }
  }
  async function otherTrack(r, n) {
    var old = r.i; r.state = 'read'; paint(r); bottom();
    try { r.i = await V.open(r.file, n); r.track = n; r.from = Math.min(r.from, Math.max(0, r.i.dur - MIN)); r.to = r.to > old.dur - 0.05 ? r.i.dur : Math.min(r.to, r.i.dur); r.state = 'ok'; } catch (e) { r.state = 'ok'; r.i = old; EDU.toast(errText(e), 5000); }
    shut(r); update(); edit(r);
  }
  function retry(r) { r.failed = null; r.why = null; paint(r); go(); }
  function drop(r) { hush(r); shut(r); if (r.out) { URL.revokeObjectURL(r.out.url); r.out.drop(); r.out = null; } }
  function forget() { if (S.gone) { S.gone.rows.forEach(drop); S.gone = null; } }
  function remove(r) { var at = S.rows.indexOf(r); if (at < 0) return; forget(); take([r], r.file.name); var next = S.rows[Math.min(at, S.rows.length - 1)]; (next && !next.x.hidden ? next.x : $('undoBtn')).focus({ preventScroll: true }); }
  function take(list, what) {
    var all = S.rows.slice(); list.forEach(function (r) { hush(r); shut(r); r.li.remove(); }); S.rows = S.rows.filter(function (r) { return list.indexOf(r) < 0; }); S.gone = { rows: list, all: all, what: what }; if (!S.rows.length) S.note = null; update();
  }
  function undo() {
    var g = S.gone; if (!g) return; S.gone = null; S.rows = g.all.filter(function (r) { return g.rows.indexOf(r) >= 0 || S.rows.indexOf(r) >= 0; }).concat(S.rows.filter(function (r) { return g.all.indexOf(r) < 0; }));
    S.rows.forEach(function (r) { $('list').appendChild(r.li); }); update(); look(); (g.rows[0].x || $('addBtn')).focus({ preventScroll: true });
  }

  /* ---------------------------------------------------------------- start, end, title, artist of one file */
  function shut(r) { if (r.box.hidden) return; r.box.hidden = true; r.box.className = ''; r.box.textContent = ''; if (r.url) { URL.revokeObjectURL(r.url); r.url = ''; } r.editB.setAttribute('aria-expanded', 'false'); $('desk').classList.remove('edit'); }
  function edit(r) {
    if (!r.box.hidden) { shut(r); return r.editB.focus({ preventScroll: true }); } S.rows.forEach(shut); if (r.state !== 'ok') return;
    var b = r.box, k = 'e' + r.id; b.className = 'mc-edit'; b.hidden = false; $('desk').classList.add('edit'); r.editB.setAttribute('aria-expanded', 'true');
    var a = el('audio'); a.controls = true; a.preload = 'metadata'; a.setAttribute('aria-label', r.file.name); var no = el('p', 'muted small', t('no_play')); no.hidden = true; r.url = URL.createObjectURL(r.file); b.appendChild(a); b.appendChild(no);
    var two = el('div', 'mc-two'), fields = {};
    [['from', 'here_a'], ['to', 'here_b']].forEach(function (q) {
      var d = el('div'), l = el('label', '', t(q[0])), i = el('input', 'mc-t no-i18n'), h = button('', t(q[1]), function () { set(q[0], a.currentTime); }); l.htmlFor = i.id = k + q[0]; i.type = 'text'; i.inputMode = 'text'; i.autocomplete = 'off'; i.maxLength = 12; i.value = clock(r[q[0]], 1);
      i.addEventListener('focus', function () { i.select(); }); i.addEventListener('blur', function () { var v = parseTime(i.value); if (!isNaN(v) && Math.abs(v - r[q[0]]) > 0.049) set(q[0], v); i.value = clock(r[q[0]], 1); }); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') i.blur(); });
      fields[q[0]] = i; d.appendChild(l); d.appendChild(i); d.appendChild(h); h.dataset.here = q[0]; two.appendChild(d);
    });
    function set(w, v) {
      var d = r.i.dur; if (w === 'from') { r.from = clamp(v, 0, Math.max(0, d - MIN)); if (r.from > r.to - MIN) r.to = d; } else { r.to = clamp(v, Math.min(MIN, d), d); if (r.to < r.from + MIN) r.from = 0; }
      if (r.from < 0.02) r.from = 0; if (r.to > d - 0.06) r.to = d; fields.from.value = clock(r.from, 1); fields.to.value = clock(r.to, 1); paint(r); bottom();
    }
    a.onerror = function () { if (a.hidden) return; show(a, false); show(no, true); [].forEach.call(two.querySelectorAll('button'), function (x) { x.hidden = true; }); }; a.src = r.url; b.appendChild(two);
    if (r.i.tracks.length > 1) {
      var sel = el('select'), box = el('div'), lb = el('label', '', t('f_track')); lb.htmlFor = sel.id = k + 'track'; r.i.tracks.forEach(function (q, n) { var o = el('option', '', [t('track_n', { n: EDU.fmt(n + 1) })].concat(q.name ? [q.name] : [], q.lang && q.lang !== 'und' ? [language(q.lang)] : []).join(' · ')); o.value = n; sel.appendChild(o); }); sel.value = r.track; sel.onchange = function () { otherTrack(r, +sel.value); }; box.appendChild(lb); box.appendChild(sel); b.appendChild(box);
    }
    var tags = el('div', 'mc-two'); [['title', 'f_title'], ['artist', 'f_artist']].forEach(function (q) {
      var d = el('div'), l = el('label', '', t(q[1])), i = el('input', 'no-i18n'); l.htmlFor = i.id = k + q[0]; i.type = 'text'; i.maxLength = 200; i.dir = 'auto'; i.autocomplete = 'off'; i.value = r[q[0]]; i.addEventListener('input', function () { r[q[0]] = i.value.replace(/[\u0000-\u001f]/g, ' ').trim(); paint(r); bottom(); same(); }); d.appendChild(l); d.appendChild(i); tags.appendChild(d);
    }); b.appendChild(tags); b.appendChild(el('p', 'muted small', t('tag_hint')));
    var row = el('div', 'row'), all = button('', t('artist_all'), function () { S.rows.forEach(function (q) { if (q.state === 'ok') q.artist = r.artist; }); update(); same(); $(k + 'done').focus({ preventScroll: true }); }), fin = button('btn-primary', t('done'), function () { shut(r); r.editB.focus({ preventScroll: true }); }); fin.id = k + 'done'; row.appendChild(fin); row.appendChild(all); b.appendChild(row);
    function same() { show(all, !!r.artist && S.rows.some(function (q) { return q !== r && q.state === 'ok' && q.artist !== r.artist; })); } same(); r.li.scrollIntoView({ block: 'nearest' });
  }
  function language(c) { try { return new Intl.DisplayNames([EDU.lang || 'en'], { type: 'language' }).of(c) || c; } catch (e) { return c; } }

  /* ---------------------------------------------------------------- converting, one file after the other */
  var lock = null, hid = false;
  async function awake() {
    if (!navigator.wakeLock || document.visibilityState !== 'visible' || (lock && !lock.released)) return;
    try { var l = await navigator.wakeLock.request('screen'); if (!S.work || (lock && !lock.released)) l.release(); else lock = l; } catch (e) { /* not allowed: the work goes on all the same */ }        /* granted too late or twice: given back at once */
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') hid = true; else if (S.work) awake(); });
  function seen() { return new Promise(function (ok) { if (document.visibilityState === 'visible') return ok(); document.addEventListener('visibilitychange', function f() { if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', f); ok(); } }); }); }
  window.addEventListener('beforeunload', function (e) { if (S.work || results().some(function (r) { return !r.out.saved && !r.file.sample; })) {        /* finished files live only as long as the page */ e.preventDefault(); e.returnValue = ''; } });
  function weight(r) { return r.to - r.from + 1; }
  async function go() {
    if (S.work || !pending().length) return; forget(); S.note = null; S.halt = S.change = false; S.rows.forEach(function (r) { shut(r); hush(r); });
    var w = S.work = { sig: { stop: false }, k: 0, n: 0, x: 0, all: 0, gone: 0, t0: performance.now(), row: null, left: '' }, stop = null; hid = false; awake(); update(); $('stopBtn').focus({ preventScroll: true });
    while (!w.sig.stop) {
      var p = turns(); if (!p.length) { if (looking) { await looking; continue; } break; }
      var r = p[0]; w.k++; w.n = w.k - 1 + p.length; w.x = 0; w.row = r; update(); see(r); var s = sig(r), j = job(r), tried = 0;
      for (;;) {
        try {
          hid = document.visibilityState === 'hidden';
          var out = await V.make(r.file, r.i, j, { signal: w.sig, progress: function (x) { moved(w, r, x); } }); keep(r, out, s, j.fmt); break;
        } catch (e) {
          if (e === V.CANCEL) break; if (e.code === 'offline' || e.code === 'old') { stop = e; break; }
          if (e.code === 'failed' && hid && tried < 2) { tried++; await seen(); if (w.sig.stop) break; awake(); continue; }        /* phones stop a page that is out of sight */
          if (!e.code) console.warn(e); r.failed = s; r.why = e; break;
        }
      }
      w.gone += weight(r); w.row = null; paint(r); if (stop) break;
    }
    var stopped = w.sig.stop; S.work = null; S.halt = stopped; unlock(); if (stop) S.note = { err: stop, go: stop.code === 'offline' ? function () { tell(null); go(); } : null }; update(); if (stopped) text($('say'), t('stopped'));
    var a = document.activeElement; if (!stop && a && a.closest && a.closest('.mc-edit')) { if (!stopped && results().length) text($('say'), t('some', { a: EDU.fmt(results().length), b: EDU.fmt(S.rows.length) })); return; }        /* somebody is still writing: the place stays */
    if (!$('goDone').hidden) { text($('say'), $('doneT').textContent); $('doneT').focus({ preventScroll: true }); if (window.innerWidth < 900) $('desk').scrollIntoView({ block: 'start' }); else $('head').scrollIntoView({ block: 'nearest' }); } else { if (!stopped && results().length) text($('say'), t('some', { a: EDU.fmt(results().length), b: EDU.fmt(S.rows.length) })); (stop ? $('msgBtn') : $('goBtn')).focus({ preventScroll: true }); if (stop) $('msg').scrollIntoView({ block: 'nearest' }); }
  }
  /* follow the work down a long list, but only while the person has not gone elsewhere */
  function see(r) { var a = document.activeElement; if (!a || a === document.body || a === $('stopBtn')) r.li.scrollIntoView({ block: 'nearest' }); }
  function unlock() { if (lock) { try { lock.release(); } catch (e) { /* gone already */ } lock = null; } }
  function moved(w, r, x) {
    if (S.work !== w || x - w.x < 0.004 && x < 1 && x > 0) return; w.x = x; var rest = 0; turns().forEach(function (q) { rest += weight(q); }); var here = weight(r) * x, total = w.gone + rest; w.all = Math.max(w.all, clamp((w.gone + here) / total, 0, 1));
    var s = (performance.now() - w.t0) / 1000, left = s > 2 && w.all > 0.01 ? s / w.all * (1 - w.all) : 0; w.left = left > 90 ? t('left_m', { n: EDU.fmt(Math.round(left / 60)) }) : left > 3 ? t('left_s', { n: EDU.fmt(Math.ceil(left / 5) * 5) }) : ''; bar(r.bar, r.barIn, x); bottom();
  }
  function keep(r, out, s, fmt) {
    var old = r.out; r.out = null; if (old) { URL.revokeObjectURL(old.url); old.drop(); } var name = nameFor(r, fmt);
    r.out = { sig: s, name: name, blob: out.blob, size: out.blob.size, len: out.len, copy: out.copy, cut: out.cut, gap: out.gap, drop: out.drop, url: URL.createObjectURL(out.blob), file: new File([out.blob], name, { type: out.blob.type }), saved: false }; r.failed = null; r.why = null;
  }

  /* ---------------------------------------------------------------- listening, saving, sharing */
  function hush(r) { if (r.sound) { r.sound.pause(); r.sound.removeAttribute('src'); r.sound.load(); r.sound.remove(); r.sound = null; } }
  function play(r) {
    if (r.sound) { if (r.sound.paused) r.sound.play().catch(function () { }); else r.sound.pause(); return; } S.rows.forEach(function (q) { if (q !== r && q.sound) { hush(q); paint(q); } });
    var a = r.sound = el('audio'); a.controls = true; a.setAttribute('aria-label', r.out.name); ['play', 'pause', 'ended'].forEach(function (n) { a.addEventListener(n, function () { if (r.sound === a) paint(r); }); }); a.src = r.out.url; r.li.insertBefore(a, r.box); var p = a.play(); if (p) p.catch(function () { /* the next press tries again */ });
  }
  function canShare(f) { try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } }
  function share(r) { var o = r.out; navigator.share({ files: [o.file] }).then(function () { o.saved = true; paint(r); }).catch(function (e) { if (e && e.name !== 'AbortError') EDU.toast(t('no_share'), 4000); }); }
  var saving = false;
  async function saveAll() { if (saving) return; saving = true; var d = results(); show($('each'), d.length > 1); for (var k = 0; k < d.length; k++) { d[k].saveA.click(); if (k < d.length - 1) await new Promise(function (ok) { setTimeout(ok, 700); }); } saving = false; }
  var zipUrl = '';
  async function saveZip() {
    if (S.zipping) return; var d = results(); S.zipping = true; bottom();
    try {
      var z = await V.zip(d.map(function (r) { return { name: r.out.name, blob: r.out.blob }; })), a = el('a'); if (zipUrl) URL.revokeObjectURL(zipUrl); zipUrl = URL.createObjectURL(z); S.zip = z; a.href = zipUrl; a.download = 'audio-' + d.length + '.zip'; document.body.appendChild(a); a.click(); a.remove(); d.forEach(function (r) { if (r.out) r.out.saved = true; }); S.note = null;
    } catch (e) { if (!e.code) console.warn(e); S.note = { key: e.code === 'big' ? 'zip_big' : 'e_failed' }; }
    S.zipping = false; update();
  }

  /* ---------------------------------------------------------------- hands */
  function ask() { V.load().then(V.loadMp3).catch(function () { /* told when the files are looked at */ }); $('file').value = ''; $('file').click(); }
  $('openBtn').onclick = ask; $('addBtn').onclick = ask; $('file').addEventListener('change', function () { add(this.files); });
  $('sampleBtn').onclick = function () { var f = V.sample(); f.sample = true; add([f]); };
  $('clearBtn').onclick = function () { if (S.work || !S.rows.length) return; forget(); take(S.rows.slice(), t('count', { n: EDU.fmt(S.rows.length) })); $('undoBtn').focus({ preventScroll: true }); };
  $('undoBtn').onclick = undo; $('msgBtn').onclick = function () { if (S.note && S.note.go) S.note.go(); };
  $('fmtSeg').onclick = function (e) { var b = e.target.closest('button'); if (b) { S.set.fmt = b.dataset.v; changed(); } };
  $('qChips').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return; var s = S.set; s.kbps = +b.dataset.v;
    /* speech at 64 sounds better on one channel; whoever takes another quality afterwards gets back both sides */
    if (s.kbps === 64) { if (!s.mono) { s.mono = true; s.auto = true; } } else if (s.auto) { s.mono = false; s.auto = false; } changed();
  };
  $('mono').onchange = function () { S.set.mono = this.checked; S.set.auto = false; changed(); }; $('loud').onchange = function () { S.set.loud = this.checked; changed(); };
  $('goBtn').onclick = go; $('stopBtn').onclick = function () { if (S.work) S.work.sig.stop = true; };
  $('allBtn').onclick = saveAll; $('zipBtn').onclick = saveZip; $('chgBtn').onclick = function () { S.change = !S.change; bottom(); if (S.change) $('set').scrollIntoView({ block: 'nearest' }); };
  function files(e) { return e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; }
  var over = 0; window.addEventListener('dragover', function (e) { if (!files(e)) return; e.preventDefault(); document.body.classList.add('mc-drop'); clearTimeout(over); over = setTimeout(function () { document.body.classList.remove('mc-drop'); }, 250); });
  window.addEventListener('drop', function (e) { if (!files(e)) return; e.preventDefault(); document.body.classList.remove('mc-drop'); add(e.dataTransfer.files); });

  /* ---------------------------------------------------------------- texts */
  function render() { var open = S.rows.filter(function (r) { return !r.box.hidden; })[0]; if (open) { shut(open); } update(); if (open && open.state === 'ok') edit(open); }
  EDU.init({ slug: 'mp3-converter', title: 'app_title', waKey: 'shell_wa_tool', music: false });
  EDU.onLang(render); render();
  window.__appTest = { S: S, add: add, go: go, look: look, pending: pending, results: results, edit: edit, stem: stem, parseTime: parseTime, clock: clock, settings: settings, saveZip: saveZip };
})();
