/* Name Picker & Groups: fair random picker (spinning wheel + card flip), daily attendance,
   saved class lists and a balanced group maker with "keep apart" pairs.
   Everything runs on this device; class lists are kept with EDU.store('name-picker'). */
(function () {
  'use strict';
  var SLUG = 'name-picker';
  var MAX_NAMES = 500, MAX_LEN = 60, MAX_PICK = 20, MAX_GROUP_VAL = 60, MAX_HISTORY = 1000;
  var t = EDU.t, $ = EDU.$, $$ = EDU.$$, el = EDU.el;
  var fmt = function (n) { return EDU.fmt(n); };
  var store = EDU.store(SLUG);
  var CONTENT = window.APP_CONTENT || {};

  EDU.init({ slug: SLUG, title: 'app_title' });

  /* ---------------- fair randomness (crypto.getRandomValues, no modulo bias) ---------------- */
  var randBelow = window.WHEEL.below, shuffle = window.WHEEL.shuffle;        /* wheel.js */
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  function clampInt(v, lo, hi, d) { v = parseInt(v, 10); if (isNaN(v)) v = d; return Math.max(lo, Math.min(hi, v)); }

  /* ---------------- content + data ---------------- */
  function content() { return CONTENT[EDU.lang] || CONTENT.en || {}; }
  function sampleNames() { return (content().names || []).slice(); }
  var SAMPLE_COUNT = ((CONTENT.en || {}).names || []).length;

  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function uid() { return 'c' + Date.now().toString(36) + randBelow(1679616).toString(36); }
  function blankClass(isSample, name, names) {
    return { id: uid(), name: name || '', sample: !!isSample, names: names || [], picked: [], absent: [], absentDay: today(), apart: [], groups: null, groupsOk: true };
  }
  function arr(a) { return Array.isArray(a) ? a : []; }
  function uniq(a) { var seen = {}, out = []; a.forEach(function (x) { if (!seen[x]) { seen[x] = 1; out.push(x); } }); return out; }
  function idxOk(n) { return function (i) { return typeof i === 'number' && i % 1 === 0 && i >= 0 && i < n; }; }

  function cleanClass(c) {
    if (!c || typeof c !== 'object') return null;
    var o = blankClass(!!c.sample, typeof c.name === 'string' ? c.name.slice(0, 60) : '',
      arr(c.names).filter(function (x) { return typeof x === 'string' && x.trim(); }).map(function (x) { return x.slice(0, MAX_LEN); }).slice(0, MAX_NAMES));
    if (typeof c.id === 'string' && c.id) o.id = c.id;
    var ok = idxOk(o.sample ? SAMPLE_COUNT : o.names.length);
    o.picked = arr(c.picked).filter(ok).slice(-MAX_HISTORY);
    o.absent = uniq(arr(c.absent).filter(ok));
    o.absentDay = typeof c.absentDay === 'string' ? c.absentDay : today();
    o.apart = arr(c.apart).filter(function (p) { return Array.isArray(p) && ok(p[0]) && ok(p[1]) && p[0] !== p[1]; });
    o.groups = Array.isArray(c.groups) && c.groups.length && c.groups.every(function (g) { return Array.isArray(g) && g.every(ok); }) ? c.groups : null;
    o.groupsOk = c.groupsOk !== false;
    return o;
  }

  var data = (function () {
    var d = store.get('data', null), classes = [];
    if (d && Array.isArray(d.classes)) classes = d.classes.map(cleanClass).filter(Boolean);
    if (!classes.length) classes = [blankClass(true)];
    var cur = d && classes.some(function (c) { return c.id === d.current; }) ? d.current : classes[0].id;
    return { classes: classes, current: cur };
  })();

  /* Three wheels that are ready to spin (wheel: 'yesno' | 'numbers' | 'food'); 'mine' is the list the visitor chose. They are only for picking: groups and lists always use cls(). */
  var READY = ['yesno', 'numbers', 'food'], readyCls = {};
  var DEFAULTS = { wheel: 'mine', readyN: 1, readyNoRepeat: false, mode: 'wheel', pickN: 1, noRepeat: true, sound: true, groupBy: 'count', groupCount: 4, groupSize: 4, theme: 'num', tab: 'pick' };
  var settings = (function () {
    var s = store.get('settings', null), o = {};
    Object.keys(DEFAULTS).forEach(function (k) { o[k] = s && typeof s[k] === typeof DEFAULTS[k] ? s[k] : DEFAULTS[k]; });
    if (READY.indexOf(o.wheel) < 0) o.wheel = 'mine';
    if (['wheel', 'cards'].indexOf(o.mode) < 0) o.mode = 'wheel';
    if (['count', 'size'].indexOf(o.groupBy) < 0) o.groupBy = 'count';
    if (['num', 'planets', 'rivers', 'birds'].indexOf(o.theme) < 0) o.theme = 'num';
    if (['pick', 'groups', 'list'].indexOf(o.tab) < 0) o.tab = 'pick';
    o.pickN = clampInt(o.pickN, 1, MAX_PICK, 1); o.readyN = clampInt(o.readyN, 1, 10, 1);
    o.groupCount = clampInt(o.groupCount, 2, MAX_GROUP_VAL, 4);
    o.groupSize = clampInt(o.groupSize, 2, MAX_GROUP_VAL, 4);
    return o;
  })();

  /* EDU.toast() puts its messages on <body>, which is not drawn while the picker or the groups are
     full screen; keep the toast box inside the full-screen element so "new round" etc. stay visible. */
  function placeToasts() {
    var w = $('.edu-toast-wrap'), host = document.fullscreenElement || document.body;
    if (w && w.parentNode !== host) host.appendChild(w);
  }
  function toast(msg) { EDU.toast(msg); placeToasts(); }
  document.addEventListener('fullscreenchange', placeToasts);

  function save() { store.set('data', data); }
  function saveSettings() { store.set('settings', settings); }

  function cls() {
    for (var i = 0; i < data.classes.length; i++) if (data.classes[i].id === data.current) return data.classes[i];
    data.current = data.classes[0].id;
    return data.classes[0];
  }
  function readyNames(w) {
    if (w === 'yesno') return [t('w_yes'), t('w_no'), t('w_yes'), t('w_no'), t('w_yes'), t('w_no')];        // six parts, half of them yes
    if (w === 'numbers') return range(10).map(function (i) { return String(i + 1); });
    return (content().food || []).slice();
  }
  /* what the wheel and the cards pick from now */
  function ready() { return settings.wheel !== 'mine'; }
  function src() {
    var w = settings.wheel;
    if (w === 'mine') return cls();
    if (!readyCls[w]) { readyCls[w] = blankClass(false, '', []); readyCls[w].ready = w; }
    return readyCls[w];
  }
  function noRep() { return ready() ? settings.readyNoRepeat && settings.wheel !== 'yesno' : settings.noRepeat; }
  function howMany() { return settings.wheel === 'yesno' ? 1 : ready() ? settings.readyN : settings.pickN; }
  function namesOf(c) { return c.ready ? readyNames(c.ready) : c.sample ? sampleNames() : c.names; }
  function className(c) {
    if (c.name) return c.name;
    return c.sample ? t('sample_class') : t('new_class_name', { n: fmt(data.classes.indexOf(c) + 1) });
  }
  function checkDay(c) { var d = today(); if (c.absentDay !== d) { c.absent = []; c.absentDay = d; } }
  function presentIdx(c) {
    checkDay(c);
    var n = namesOf(c).length, ab = {}, out = [];
    c.absent.forEach(function (i) { ab[i] = 1; });
    for (var i = 0; i < n; i++) if (!ab[i]) out.push(i);
    return out;
  }
  function pool(c) {
    var p = presentIdx(c);
    if (!noRep()) return p;
    var done = {};
    c.picked.forEach(function (i) { done[i] = 1; });
    return p.filter(function (i) { return !done[i]; });
  }
  /* What the idle wheel shows: the names that can come up next. Once everyone has had a turn the
     next spin starts a new round, so the wheel shows everybody who is present (not an empty wheel). */
  function wheelPool(c) { var p = pool(c); return p.length ? p : presentIdx(c); }

  /* ---------------- sound (WebAudio, no files) ---------------- */
  var actx = null;
  function audio() {
    if (!settings.sound) return null;
    try {
      if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; actx = new AC(); }
      if (actx.state === 'suspended' && actx.resume) actx.resume();
      return actx;
    } catch (e) { return null; }
  }
  function beep(freq, delay, len, vol, type) {
    var a = audio(); if (!a) return;
    try {
      var t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      o.connect(g); g.connect(a.destination);
      o.start(t0); o.stop(t0 + len + 0.03);
    } catch (e) { /* audio is optional */ }
  }
  function tick() { beep(1300, 0, 0.035, 0.07, 'square'); }
  function fanfare() { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { beep(f, i * 0.09, i === 3 ? 0.5 : 0.16, 0.12, 'triangle'); }); }

  /* ---------------- wheel drawing ---------------- */
  var canvas = $('#wheel');
  var wheel = window.WHEEL.make(canvas, {        /* wheel.js: drawing and turning */
    css: EDU.css, lang: function () { return EDU.lang; }, names: function () { return namesOf(src()); }, empty: function (any) { return t(any ? 'wheel_all_absent' : 'wheel_empty'); },
    part: function (i) { return settings.wheel === 'yesno' ? (i % 2 ? 4 : 3) : -1; },        // yes is green, no is pink
    dots: function () { return settings.wheel === 'numbers'; }, tick: tick
  });
  var busy = false, lastPick = [], token = 0, listDirty = false;
  function drawWheel() { wheel.draw(); canvas.setAttribute('aria-label', t(ready() ? 'w_aria' : 'wheel_aria', { n: fmt(wheel.items.length) })); }

  /* The centre "Spin!" label stays on one line: long words (e.g. Malayalam) get a smaller font. */
  function fitHub() {
    var hub = $('#hubBtn');
    hub.style.fontSize = '';
    var room = hub.clientWidth * 0.84;
    if (!room) return;
    var fs = parseFloat(getComputedStyle(hub).fontSize) || 16, rg = document.createRange();
    rg.selectNodeContents(hub);
    while (fs > 9 && rg.getBoundingClientRect().width > room) { fs -= 1; hub.style.fontSize = fs + 'px'; }
  }
  function sizeCanvas() {
    var wrap = $('#wheelWrap');
    /* phones: where the names of the wheels or of the parts need a second line, the wheel gives that height back, so that the Spin button stays on the first screen */
    var top = $('.topline');
    if (wrap.offsetParent && top.offsetParent && !document.fullscreenElement) {
      var more = Math.max(0, Math.round(wrap.getBoundingClientRect().top - top.getBoundingClientRect().top) - 200);
      wrap.style.setProperty('--more', more + 'px');
    }
    if (wrap.hidden) return;
    var w = Math.round(wrap.clientWidth);
    if (!w) return;
    wheel.size(w); drawWheel();
    fitHub();
  }
  function refreshWheel() {                     // show the current pool on the wheel (not during a spin)
    if (busy) return;
    wheel.items = wheelPool(src());
    wheel.highlight = [];
    drawWheel();
  }

  var reducedMotion = window.WHEEL.calm, spinTo = wheel.spin;

  /* ---------------- card flip mode ---------------- */
  function buildCards(count, names) {
    var wrap = $('#cardsWrap');
    wrap.innerHTML = '';
    wrap.className = 'cards ' + (count === 1 ? 'one' : count <= 4 ? 'few' : 'many');
    for (var i = 0; i < count; i++) {
      wrap.appendChild(el('div', { class: 'flip' + (names ? ' flipped' : '') },
        el('div', { class: 'flip-in' },
          el('div', { class: 'face back', 'aria-hidden': 'true' }, '?'),
          el('div', { class: 'face front no-i18n' }, names ? names[i] : ''))));
    }
  }
  function renderCardsIdle() {
    if (busy) return;
    var names = namesOf(src());
    if (lastPick.length) { buildCards(lastPick.length, lastPick.map(function (i) { return names[i] || ''; })); return; }
    var avail = pool(src()).length || presentIdx(src()).length;
    buildCards(Math.max(1, Math.min(howMany(), avail || 1)), null);
  }
  function flipCards(chosen, done) {
    var wrap = $('#cardsWrap'), red = reducedMotion();
    buildCards(chosen.length, null);
    wrap.classList.add('shuffling');
    var iv = setInterval(tick, 110);
    setTimeout(function () {
      clearInterval(iv);
      wrap.classList.remove('shuffling');
      var cards = $$('.flip', wrap), gap = red ? 0 : 140, names = namesOf(src());   // names in the current language
      cards.forEach(function (cd, i) {
        $('.front', cd).textContent = names[chosen[i]] || '';
        setTimeout(function () { cd.classList.add('flipped'); tick(); }, gap * i);
      });
      setTimeout(done, red ? 60 : gap * (cards.length - 1) + 650);
    }, red ? 200 : 950);
  }

  /* ---------------- picking ---------------- */
  function setBusy(b) {
    busy = b;
    ['#spinBtn', '#hubBtn', '#classSel', '#restoreBtn', '#editWheel'].forEach(function (s) { $(s).disabled = b; });
    $$('#modeSeg button, #wheels button').forEach(function (x) { x.disabled = b; });
    $('#pickCard').setAttribute('aria-busy', b ? 'true' : 'false');
  }

  /* On phones the wheel / cards sit above the Pick button: bring them into view so the result is seen. */
  function revealStage() {
    if (document.fullscreenElement) return;
    var r = $('.pick-stage').getBoundingClientRect(), top = $('.edu-top');
    var hb = top ? Math.max(0, top.getBoundingClientRect().bottom) : 0;
    if (r.top >= hb - 2 && r.bottom <= window.innerHeight + 2) return;
    try { window.scrollTo({ top: Math.max(0, window.pageYOffset + r.top - hb - 8), behavior: reducedMotion() ? 'auto' : 'smooth' }); }
    catch (e) { window.scrollTo(0, Math.max(0, window.pageYOffset + r.top - hb - 8)); }
  }

  function doPick() {
    if (busy) return;
    var c = src();
    if (!namesOf(c).length) { toast(t('empty_list')); return; }
    if (!presentIdx(c).length) { toast(t('no_present')); return; }
    var p = pool(c);
    if (!p.length) {                            // everyone had a turn → new round
      c.picked = []; save();
      p = pool(c);
      toast(t(ready() ? 'w_round' : 'new_round'));
      renderHistory();
    }
    var k = Math.min(howMany(), p.length);
    var chosen = shuffle(p).slice(0, k);
    var tok = token;
    lastPick = [];
    audio();                                    // unlock audio inside the click
    setBusy(true);
    var w = $('#winner');
    w.innerHTML = ''; w.classList.remove('multi', 'many', 'sr-only');
    w.appendChild(el('span', { class: 'winner-hint', text: '…' }));
    revealStage();
    if (settings.mode === 'wheel') {
      wheel.items = p.slice();
      wheel.highlight = [];
      spinTo(wheel.items.indexOf(chosen[0]), function () {
        wheel.highlight = chosen.slice();
        drawWheel();
        finish(chosen, tok);
      });
    } else {
      flipCards(chosen, function () { finish(chosen, tok); });
    }
  }

  function finish(chosen, tok) {
    setBusy(false);
    if (tok !== token) { refreshWheel(); renderPick(); return; }   // the list changed during the spin
    var c = src();
    c.picked = c.picked.concat(chosen);
    if (c.picked.length > MAX_HISTORY) c.picked = c.picked.slice(-MAX_HISTORY);
    lastPick = chosen;
    save();
    if (settings.mode === 'cards') renderCardsIdle();
    renderWinner(); renderRemaining(); renderHistory();
    fanfare();
  }

  /* ---------------- rendering: shared ---------------- */
  function renderClassBar() {
    var sel = $('#classSel');
    sel.innerHTML = '';
    data.classes.forEach(function (c) { sel.appendChild(el('option', { value: c.id, text: className(c) })); });
    sel.value = cls().id;
    var c = cls(), n = namesOf(c).length;
    checkDay(c);
    var a = c.absent.length;
    $('#classInfo').textContent = a ? t('class_info_absent', { n: fmt(n), a: fmt(a) }) : t('class_info', { n: fmt(n) });
  }

  function showTab(name, focus) {
    if (settings.tab === 'list' && name !== 'list') maybeAutosave();
    settings.tab = name; saveSettings();
    ['pick', 'groups', 'list'].forEach(function (k) {
      var b = $('#tab-' + k), on = k === name;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      $('#panel-' + k).hidden = !on;
    });
    if (focus) $('#tab-' + name).focus();
    if (name === 'pick') { sizeCanvas(); if (settings.mode === 'cards') renderCardsIdle(); }
    if (name === 'groups') renderGroupSettings();
    if (name === 'list') renderList();
  }

  /* ---------------- rendering: picker ---------------- */
  function renderWinner() {
    var w = $('#winner'), names = namesOf(src()), cards = settings.mode === 'cards';
    w.innerHTML = '';
    w.classList.toggle('multi', lastPick.length > 1);
    w.classList.toggle('many', lastPick.length > 3);
    w.classList.toggle('sr-only', cards && lastPick.length > 0);   // in card mode the cards themselves show the names
    if (!lastPick.length) { w.appendChild(el('span', { class: 'winner-hint', text: t(ready() ? 'w_hint' : cards ? 'cards_hint' : 'winner_hint') })); return; }
    lastPick.forEach(function (i) { w.appendChild(el('span', { class: 'winner-name no-i18n', text: names[i] || '' })); });
  }
  function renderRemaining() {
    var c = src(), present = presentIdx(c).length, left = pool(c).length, bar = $('#remainBar');
    if (noRep()) {
      $('#remaining').textContent = t(ready() ? 'w_left' : 'remaining', { n: fmt(left), total: fmt(present) });
      bar.hidden = false;
      $('span', bar).style.width = (present ? Math.round(left / present * 100) : 0) + '%';
    } else {
      $('#remaining').textContent = t(ready() ? 'w_again' : 'all_can_repeat');
      bar.hidden = true;
    }
    var lbl = $('#restoreLbl'), key = noRep() ? (ready() ? 'w_back' : 'restore') : 'clear_history';
    lbl.setAttribute('data-i18n', key); lbl.textContent = t(key);
    $('#restoreBtn').disabled = busy || !c.picked.length;
  }
  function renderHistory() {
    var c = src(), names = namesOf(c), h = $('#history');
    h.innerHTML = '';
    if (!c.picked.length) { h.appendChild(el('p', { class: 'muted small mb0', text: t(ready() ? 'w_none' : 'none_yet') })); return; }
    var start = Math.max(0, c.picked.length - 200);   // show the latest 200
    for (var k = start; k < c.picked.length; k++) {
      h.appendChild(el('span', { class: 'chip pchip' }, el('b', { text: fmt(k + 1) }), el('span', { class: 'no-i18n', text: names[c.picked[k]] || '?' })));
    }
  }
  function renderPick() {
    var wheelMode = settings.mode === 'wheel';
    $$('#modeSeg button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mode === settings.mode ? 'true' : 'false'); });
    $('#wheelWrap').hidden = !wheelMode;
    $('#cardsWrap').hidden = wheelMode;
    $('#wheelTip').hidden = !wheelMode;
    var lbl = $('#spinLbl'), key = wheelMode ? 'spin' : 'pick_btn';
    lbl.setAttribute('data-i18n', key); lbl.textContent = t(key);
    $('#spinIc').textContent = wheelMode ? '🎡' : '🃏';
    $$('#wheels button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.wheel === settings.wheel ? 'true' : 'false'); });
    $('#editWheel').hidden = !ready();
    $('#pickN').max = ready() ? 10 : MAX_PICK;
    $('#pickN').value = howMany();
    $('#noRepeat').checked = noRep();
    $('#pickNField').hidden = $('#noRepeat').parentNode.hidden = settings.wheel === 'yesno';
    var nl = $('#noRepeatLbl'), nk = ready() ? 'w_norep' : 'no_repeat';
    nl.setAttribute('data-i18n', nk); nl.textContent = t(nk);
    var sb = $('#soundBtn');
    sb.setAttribute('aria-pressed', settings.sound ? 'true' : 'false');
    $('.ic-on', sb).hidden = !settings.sound;
    $('.ic-off', sb).hidden = settings.sound;
    if (!wheelMode) renderCardsIdle();
    if (!busy) renderWinner();
    renderRemaining(); renderHistory();
    if (wheelMode) sizeCanvas();
  }

  /* ---------------- groups ---------------- */
  function groupName(i) {
    var list = settings.theme === 'num' ? null : content()[settings.theme];
    if (!list || !list.length) return t('group_n', { n: fmt(i + 1) });
    var round = Math.floor(i / list.length);
    return list[i % list.length] + (round ? ' ' + fmt(round + 1) : '');
  }

  /* Split ids into g balanced groups (sizes differ by at most 1). Pairs in `apart` are kept in
     different groups when possible: students with the most constraints are placed first, and we
     retry with fresh random orders until every pair is separated. */
  function partition(ids, g, apart) {
    var n = ids.length, base = Math.floor(n / g), extra = n % g;
    var conflicts = {};
    apart.forEach(function (p) {
      (conflicts[p[0]] = conflicts[p[0]] || []).push(p[1]);
      (conflicts[p[1]] = conflicts[p[1]] || []).push(p[0]);
    });
    var tries = apart.length ? 400 : 1, best = null, bestBad = Infinity;
    for (var attempt = 0; attempt < tries; attempt++) {
      var caps = shuffle(range(g).map(function (i) { return base + (i < extra ? 1 : 0); }));
      var order = shuffle(ids);
      if (apart.length) order.sort(function (a, b) { return (conflicts[b] || []).length - (conflicts[a] || []).length; });
      var groups = range(g).map(function () { return []; }), where = {}, bad = 0;
      order.forEach(function (s) {
        var free = [], clean = [];
        for (var i = 0; i < g; i++) {
          if (groups[i].length >= caps[i]) continue;
          free.push(i);
          if (!(conflicts[s] || []).some(function (o) { return where[o] === i; })) clean.push(i);
        }
        var choices = clean.length ? clean : free;
        if (!clean.length) bad++;
        var pick = choices[randBelow(choices.length)];
        groups[pick].push(s); where[s] = pick;
      });
      if (bad < bestBad) { bestBad = bad; best = groups; }
      if (!bad) break;
    }
    best.forEach(function (gr) { gr.sort(function (a, b) { return a - b; }); });   // roll-list order inside a group
    return { groups: best, ok: bestBad === 0 };
  }

  function makeGroups() {
    var c = cls(), present = presentIdx(c), n = present.length;
    if (n < 2) { toast(t('too_few')); return; }
    var g = settings.groupBy === 'count'
      ? Math.min(settings.groupCount, n)
      : Math.ceil(n / Math.min(settings.groupSize, n));
    var inClass = {};
    present.forEach(function (i) { inClass[i] = 1; });
    var res = partition(present, Math.max(1, g), c.apart.filter(function (p) { return inClass[p[0]] && inClass[p[1]]; }));
    c.groups = res.groups; c.groupsOk = res.ok;
    save();
    renderGroups();
    if (!res.ok) toast(t('apart_failed'));
  }

  function renderGroupSettings() {
    var by = settings.groupBy;
    $$('#groupBySeg button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.by === by ? 'true' : 'false'); });
    $('#groupValLabel').textContent = t(by === 'count' ? 'count_label' : 'size_label');
    $('#groupVal').value = by === 'count' ? settings.groupCount : settings.groupSize;
    var th = $('#groupTheme');
    th.innerHTML = '';
    [['num', 'names_num'], ['planets', 'names_planets'], ['rivers', 'names_rivers'], ['birds', 'names_birds']].forEach(function (o) {
      th.appendChild(el('option', { value: o[0], text: t(o[1]) }));
    });
    th.value = settings.theme;
    renderPairs();
  }

  function renderPairs() {
    var c = cls(), names = namesOf(c), A = $('#apartA'), B = $('#apartB');
    var va = A.value, vb = B.value;
    [A, B].forEach(function (s) {
      s.innerHTML = '';
      names.forEach(function (nm, i) { s.appendChild(el('option', { value: String(i), text: nm })); });
    });
    if (names.length) {
      A.value = va !== '' && +va < names.length ? va : '0';
      B.value = vb !== '' && +vb < names.length ? vb : String(Math.min(1, names.length - 1));
    }
    var ul = $('#pairs');
    ul.innerHTML = '';
    c.apart.forEach(function (p, k) {
      ul.appendChild(el('li', {},
        el('span', { class: 'no-i18n', text: (names[p[0]] || '?') + ' ↔ ' + (names[p[1]] || '?') }),
        el('button', { type: 'button', 'aria-label': t('remove_pair'), title: t('remove_pair'), text: '✕', onclick: function () {
          c.apart.splice(k, 1); save(); renderPairs();
        } })));
    });
  }

  function renderGroups() {
    var c = cls(), out = $('#groups'), has = !!(c.groups && c.groups.length);
    out.innerHTML = '';
    $('#groupsEmpty').hidden = has;
    $('#groupActions').hidden = !has;
    $('#apartWarn').hidden = !has || c.groupsOk !== false;
    $('#printTitle').textContent = t('print_title', { cls: className(c) });
    $('#printDate').textContent = dateStr();
    if (!has) { $('#groupsSummary').textContent = ''; return; }
    var names = namesOf(c), total = 0;
    c.groups.forEach(function (g, i) {
      total += g.length;
      var card = el('article', { class: 'gcard' },
        el('header', { class: 'ghead' }, el('h3', { text: groupName(i) }), el('span', { class: 'badge', text: fmt(g.length) })),
        el('ol', { class: 'gmembers no-i18n' }, g.map(function (ix) { return el('li', { text: names[ix] || '?' }); })));
      card.style.setProperty('--gc', 'var(--c' + (i % 8 + 1) + ')');
      card.style.animationDelay = Math.min(i * 40, 600) + 'ms';
      out.appendChild(card);
    });
    $('#groupsSummary').textContent = t('groups_summary', { n: fmt(total), g: fmt(c.groups.length) });
  }

  function groupsText() {
    var c = cls(), names = namesOf(c);
    var lines = [className(c) + ' · ' + $('#groupsSummary').textContent, ''];
    c.groups.forEach(function (g, i) {
      lines.push(groupName(i) + ' (' + fmt(g.length) + '): ' + g.map(function (ix) { return names[ix]; }).join(', '));
    });
    return lines.join('\n');
  }
  function dateStr() {
    try { return new Intl.DateTimeFormat(EDU.langInfo(EDU.lang).tag + '-u-nu-latn', { dateStyle: 'long' }).format(new Date()); }
    catch (e) { return new Date().toDateString(); }
  }

  /* ---------------- class list ---------------- */
  function cleanName(s) {
    s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(/^["']+|["']+$/g, '').trim();
    s = s.replace(/^\d{1,4}\s*[.)\]:-]+\s*(?=\S)/, '');     // "12. Aarav" / "3) Diya" → name only
    s = s.slice(0, MAX_LEN).trim();
    return HAS_WORD.test(s) ? s : '';                         // drop cells that are only punctuation
  }
  var HAS_WORD = (function () { try { return new RegExp('[\\p{L}\\p{N}]', 'u'); } catch (e) { return /[^\s.,;:'"()\[\]{}\-_|\/\\*#!?]/; } })();
  function parseNames(raw) {
    raw = String(raw || '');
    var parts = raw.split(/\r\n|\r|\n/);
    if (parts.filter(function (x) { return x.trim(); }).length <= 1 && /[,;،]/.test(raw)) parts = raw.split(/[,;،]/);
    return parts.map(cleanName).filter(Boolean);
  }
  function sameList(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }

  /* Keep picked / absent / keep-apart info for names that are still in the new list. */
  function remapper(oldNames, newNames) {
    var pos = {}, seen = {};
    newNames.forEach(function (nm, i) { (pos[nm] = pos[nm] || []).push(i); });
    var map = oldNames.map(function (nm) {
      var k = seen[nm] || 0; seen[nm] = k + 1;
      return pos[nm] && pos[nm][k] !== undefined ? pos[nm][k] : -1;
    });
    return function (i) { return map[i] === undefined ? -1 : map[i]; };
  }
  function setNames(c, names) {
    var m = remapper(namesOf(c), names);
    c.picked = c.picked.map(m).filter(function (i) { return i >= 0; });
    c.absent = uniq(c.absent.map(m).filter(function (i) { return i >= 0; }));
    c.apart = c.apart.map(function (p) { return [m(p[0]), m(p[1])]; }).filter(function (p) { return p[0] >= 0 && p[1] >= 0 && p[0] !== p[1]; });
    c.groups = null; c.groupsOk = true;
    c.sample = false;
    c.names = names;
  }
  function afterListChange() {
    token++; lastPick = []; listDirty = false;
    setWheel('mine');
    save();
    refreshWheel();
    renderAll();
  }

  function saveList(quiet) {
    var c = cls(), names = parseNames($('#namesInput').value);
    listDirty = false;
    var cut = names.length > MAX_NAMES;
    if (cut) names = names.slice(0, MAX_NAMES);
    if ((c.sample && sameList(names, sampleNames())) || (!c.sample && sameList(names, c.names))) { renderList(); return; }
    setNames(c, names);
    afterListChange();
    if (!quiet || cut) toast(cut ? t('too_many', { n: fmt(MAX_NAMES) }) : t('list_saved', { n: fmt(names.length) }));
  }
  function maybeAutosave() { if (listDirty) saveList(true); }

  /* Header cells that hold the student's name: "Name", "Student Name", "Name of the Student", "नाम",
     "छात्र का नाम", "மாணவர் பெயர்" … but not a parent's / teacher's / school's name. */
  var NAME_WORD = '(?:names?|naam|नाम|নাম|नाव|નામ|ਨਾਂ|ਨਾਮ|ନାମ|பெயர்|పేరు|ಹೆಸರು|പേര്|نام)';
  var NAME_END = new RegExp('(?:^|[\\s_\'’.:-])' + NAME_WORD + '\\s*[:.]?\\s*$', 'i');
  var NAME_START = new RegExp('^' + NAME_WORD + '(?:$|[\\s_:(.-])', 'i');
  var NOT_STUDENT = /father|mother|parent|guardian|teacher|school|village|city|town|pita|mata|पिता|माता|अभिभावक|पालक|वडील|आई|शिक्षक|गाँव|गांव|বাবা|মায়ের|পিতা|মাতা|অভিভাবক|પિતા|માતા|વાલી|ਪਿਤਾ|ਮਾਤਾ|ਮਾਪੇ|ପିତା|ମାତା|ଅଭିଭାବକ|தந்தை|தாய்|பெற்றோர்|తండ్రి|తల్లి|ತಂದೆ|ತಾಯಿ|ಪೋಷಕ|അച്ഛ|അമ്മ|രക്ഷിതാവ്|والد|سرپرست/i;
  var FIRST_HDR = /first|given|पहला/i, LAST_HDR = /last|sur\s*name|family|उपनाम|सरनेम/i;
  function isNameHeader(v) { v = String(v || '').trim(); return v.length <= 40 && (NAME_END.test(v) || NAME_START.test(v)) && !NOT_STUDENT.test(v); }

  function namesFromFile(text) {
    text = String(text || '').replace(/^\uFEFF/, '');
    var first = text.split(/\r\n|\r|\n/).filter(function (l) { return HAS_WORD.test(l); })[0] || '';
    var counts = { ',': (first.match(/,/g) || []).length, ';': (first.match(/;/g) || []).length, '\t': (first.match(/\t/g) || []).length };
    var delim = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    var rows = counts[delim] ? EDU.csv.parse(text, delim)          // quoted cells may contain the delimiter
      : text.split(/\r\n|\r|\n/).map(function (l) { return [l]; });
    rows = rows.filter(function (r) { return r.some(function (x) { return HAS_WORD.test(String(x)); }); });
    if (!rows.length) return [];
    var width = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    // the header may sit below a title line ("Class 7 B register"), so look at the first few rows
    var col = -1, col2 = -1, start = 0;
    for (var h = 0; h < Math.min(5, rows.length) && col < 0; h++) {
      var hdr = rows[h].map(function (x) { return String(x || '').trim(); });
      var named = [];
      hdr.forEach(function (v, i) { if (isNameHeader(v)) named.push(i); });
      if (!named.length) continue;
      start = h + 1;
      var fi = named.filter(function (i) { return FIRST_HDR.test(hdr[i]); })[0];
      var la = -1;
      hdr.forEach(function (v, i) { if (la < 0 && i !== fi && v.length <= 30 && LAST_HDR.test(v) && !NOT_STUDENT.test(v)) la = i; });
      if (fi !== undefined && la >= 0) { col = fi; col2 = la; }                        // First name + Last name / Surname
      else {
        var plain = named.filter(function (i) { return !LAST_HDR.test(hdr[i]); });
        col = plain.length ? plain[0] : named[0];
      }
    }
    if (col < 0) {                               // no header: take the column with the most "name-like" cells
      var bestScore = -1;
      for (var i = 0; i < width; i++) {
        var score = rows.filter(function (r) { var v = String(r[i] || '').trim(); return v && !/^[\d\s.\/:-]+$/.test(v); }).length;
        if (score > bestScore) { bestScore = score; col = i; }
      }
    }
    return rows.slice(start).map(function (r) {
      return cleanName(col2 >= 0 ? String(r[col] || '').trim() + ' ' + String(r[col2] || '').trim() : r[col]);
    }).filter(Boolean);
  }

  function importCsv() {
    EDU.pickFile('.csv,.txt,text/csv,text/plain').then(function (file) {
      if (!file) return null;
      return EDU.readText(file).then(function (text) {
        var names = namesFromFile(text);
        if (!names.length) { toast(t('import_failed')); return; }
        var c = cls();
        if (!c.sample && c.names.length && !confirm(t('confirm_replace'))) return;
        var cut = names.length > MAX_NAMES;
        names = names.slice(0, MAX_NAMES);
        var hadName = !!c.name;
        setNames(c, names);
        if (!hadName) c.name = String(file.name || '').replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim().slice(0, 40);
        afterListChange();
        toast(cut ? t('too_many', { n: fmt(MAX_NAMES) }) : t('imported_n', { n: fmt(names.length) }));
      });
    }).catch(function () { toast(t('import_failed')); });
  }

  function renderAttendance() {
    var c = cls(), names = namesOf(c), box = $('#attendance'), ab = {};
    checkDay(c);
    c.absent.forEach(function (i) { ab[i] = 1; });
    box.innerHTML = '';
    names.forEach(function (nm, i) {
      var present = !ab[i];
      box.appendChild(el('button', { type: 'button', class: 'chip att', 'aria-pressed': present ? 'true' : 'false', dataset: { i: String(i) } },
        el('span', { class: 'ic', 'aria-hidden': 'true', text: present ? '✓' : '✕' }),
        el('span', { class: 'no-i18n', text: nm })));
    });
    $('#allPresent').disabled = !c.absent.length;
  }
  function renderList() {
    var c = cls(), names = namesOf(c);
    var cn = $('#className');
    if (document.activeElement !== cn) cn.value = c.name || (c.sample ? t('sample_class') : '');
    if (!listDirty) $('#namesInput').value = names.join('\n');
    $('#listStatus').textContent = listDirty ? t('unsaved') : t('class_info', { n: fmt(names.length) });
    $('#sampleBtn').disabled = c.sample;
    renderAttendance();
  }

  function renderAll() {
    renderClassBar();
    renderPick();
    renderGroupSettings();
    renderGroups();
    renderList();
  }

  /* ---------------- events ---------------- */
  // tabs (click + arrow keys)
  $$('#tabs [role="tab"]').forEach(function (b) { b.addEventListener('click', function () { showTab(b.dataset.tab); }); });
  $('#tabs').addEventListener('keydown', function (e) {
    var order = ['pick', 'groups', 'list'], i = order.indexOf(settings.tab), rtl = document.documentElement.dir === 'rtl';
    var step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, Home: -9, End: 9 }[e.key];
    if (!step) return;
    e.preventDefault();
    i = step === -9 ? 0 : step === 9 ? 2 : (i + step + 3) % 3;
    showTab(order[i], true);
  });

  $('#classSel').addEventListener('change', function () {
    maybeAutosave();
    data.current = this.value; token++; lastPick = []; listDirty = false;
    setWheel('mine');
    save(); refreshWheel(); renderAll();
  });

  /* the ready wheels: a button above the wheel, or the address (#yesno, #numbers, #food; #mine = the visitor's own list, #groups, #list) */
  var part = null;
  function setWheel(w) {
    if (part) part.leave(w);
    if (settings.wheel === w) return;
    settings.wheel = w; saveSettings();
  }
  function chooseWheel(w) {
    if (busy || settings.wheel === w) return;
    setWheel(w); token++; lastPick = []; wheel.rot = 0;
    refreshWheel(); renderPick();
  }
  $$('#wheels button').forEach(function (b) { b.addEventListener('click', function () { chooseWheel(b.dataset.wheel); }); });
  /* a ready wheel becomes a list of the visitor's own, to change as they like */
  $('#editWheel').addEventListener('click', function () {
    if (busy || !ready()) return;
    var w = settings.wheel, c = blankClass(false, t({ yesno: 'w_yesno', numbers: 'w_ten', food: 'w_food' }[w]), w === 'yesno' ? [t('w_yes'), t('w_no')] : readyNames(w));
    data.classes.push(c); data.current = c.id;
    afterListChange();
    showTab('list');
    $('#namesInput').focus();
  });

  // picker
  $('#spinBtn').addEventListener('click', doPick);
  $('#hubBtn').addEventListener('click', doPick);
  canvas.addEventListener('click', doPick);
  $('#cardsWrap').addEventListener('click', doPick);
  document.addEventListener('keydown', function (e) {
    if (e.key !== ' ' || settings.tab !== 'pick' || e.ctrlKey || e.altKey || e.metaKey) return;
    var tg = e.target, tag = (tg && tg.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY)$/.test(tag) || (tg && tg.isContentEditable)) return;
    if (document.querySelector('.edu-modal-back')) return;
    e.preventDefault();
    doPick();
  });
  $$('#modeSeg button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (busy || settings.mode === b.dataset.mode) return;
      settings.mode = b.dataset.mode; saveSettings();
      refreshWheel();            // the wheel shows who can come up next, not a pick made in the other mode
      renderPick();
    });
  });
  function onPickN() {
    if (ready()) settings.readyN = clampInt($('#pickN').value, 1, 10, 1);
    else settings.pickN = clampInt($('#pickN').value, 1, MAX_PICK, 1);
    saveSettings();
    if (settings.mode === 'cards' && !lastPick.length) renderCardsIdle();
  }
  $('#pickN').addEventListener('input', onPickN);
  $('#pickN').addEventListener('change', function () { onPickN(); $('#pickN').value = howMany(); });
  $('#noRepeat').addEventListener('change', function () {
    settings[ready() ? 'readyNoRepeat' : 'noRepeat'] = this.checked; saveSettings();
    refreshWheel(); renderRemaining();
    if (settings.mode === 'cards' && !lastPick.length) renderCardsIdle();
  });
  $('#restoreBtn').addEventListener('click', function () {
    var c = src(); c.picked = []; save();
    refreshWheel(); renderRemaining(); renderHistory();
    if (settings.mode === 'cards' && !lastPick.length) renderCardsIdle();
  });
  $('#soundBtn').addEventListener('click', function () {
    settings.sound = !settings.sound; saveSettings();
    renderPick();
    if (settings.sound) tick();
  });
  $('#fsBtn').addEventListener('click', function () { EDU.fullscreen($('#pickCard')); });

  // steppers (−/+ buttons next to number inputs)
  $$('.stepper [data-step]').forEach(function (b) {
    b.addEventListener('click', function () {
      var inp = document.getElementById(b.dataset.for);
      var lo = +inp.min || 0, hi = +inp.max || 999;
      inp.value = clampInt((+inp.value || 0) + (+b.dataset.step), lo, hi, lo);
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });

  // groups
  $$('#groupBySeg button').forEach(function (b) {
    b.addEventListener('click', function () { settings.groupBy = b.dataset.by; saveSettings(); renderGroupSettings(); });
  });
  function onGroupVal() {
    var v = clampInt($('#groupVal').value, 2, MAX_GROUP_VAL, 4);
    if (settings.groupBy === 'count') settings.groupCount = v; else settings.groupSize = v;
    saveSettings();
  }
  $('#groupVal').addEventListener('input', onGroupVal);
  $('#groupVal').addEventListener('change', function () { onGroupVal(); $('#groupVal').value = settings.groupBy === 'count' ? settings.groupCount : settings.groupSize; });
  $('#groupTheme').addEventListener('change', function () { settings.theme = this.value; saveSettings(); renderGroups(); });
  $('#makeGroups').addEventListener('click', makeGroups);
  $('#reshuffleBtn').addEventListener('click', makeGroups);
  $('#copyGroups').addEventListener('click', function () { if (cls().groups) EDU.copy(groupsText()).then(placeToasts); });
  $('#printGroups').addEventListener('click', function () { window.print(); });
  $('#csvGroups').addEventListener('click', function () {
    var c = cls(); if (!c.groups) return;
    var names = namesOf(c), rows = [[t('csv_group'), t('csv_name')]];
    c.groups.forEach(function (g, i) { g.forEach(function (ix) { rows.push([groupName(i), names[ix]]); }); });
    EDU.download('groups.csv', EDU.csv.stringify(rows), 'text/csv');
  });
  $('#fsGroups').addEventListener('click', function () { EDU.fullscreen($('#groupsOut')); });
  $('#addPair').addEventListener('click', function () {
    var c = cls(), a = parseInt($('#apartA').value, 10), b = parseInt($('#apartB').value, 10);
    if (isNaN(a) || isNaN(b)) return;
    if (a === b) { toast(t('same_pair')); return; }
    var p = [Math.min(a, b), Math.max(a, b)];
    if (c.apart.some(function (q) { return q[0] === p[0] && q[1] === p[1]; })) { toast(t('pair_exists')); return; }
    c.apart.push(p); save(); renderPairs();
  });

  // class list
  $('#newClass').addEventListener('click', function () {
    maybeAutosave();
    // no stored name: the list shows "New class N" in the current language until the teacher types a name,
    // and a CSV import can still name the class after its file
    var c = blankClass(false, '', []);
    data.classes.push(c); data.current = c.id;
    afterListChange();
    showTab('list');
    $('#namesInput').focus();
  });
  $('#delClass').addEventListener('click', function () {
    var c = cls();
    if (!confirm(t('confirm_delete_class', { name: className(c) }))) return;
    data.classes = data.classes.filter(function (x) { return x !== c; });
    if (!data.classes.length) data.classes.push(blankClass(true));
    data.current = data.classes[0].id;
    afterListChange();
  });
  $('#className').addEventListener('input', function () {
    var c = cls(), v = this.value.trim().slice(0, 40);
    c.name = (c.sample && v === t('sample_class')) ? '' : v;
    save(); renderClassBar();
  });
  $('#className').addEventListener('change', function () { renderList(); });
  $('#namesInput').addEventListener('input', function () { listDirty = true; $('#listStatus').textContent = t('unsaved'); });
  $('#namesInput').addEventListener('change', function () { maybeAutosave(); });
  $('#saveList').addEventListener('click', function () { saveList(false); });
  $('#importBtn').addEventListener('click', importCsv);
  $('#sampleBtn').addEventListener('click', function () {
    var c = cls();
    if (c.sample) return;
    if (c.names.length && !confirm(t('confirm_sample'))) return;
    c.sample = true; c.names = []; c.picked = []; c.absent = []; c.apart = []; c.groups = null; c.groupsOk = true;
    afterListChange();
  });
  $('#rollFill').addEventListener('click', function () {
    var n = clampInt($('#rollN').value, 1, MAX_NAMES, 40), c = cls();
    if (!c.sample && c.names.length && !confirm(t('confirm_replace'))) return;
    setNames(c, range(n).map(function (i) { return String(i + 1); }));
    afterListChange();
    toast(t('list_saved', { n: fmt(n) }));
  });
  $('#attendance').addEventListener('click', function (e) {
    var b = e.target.closest('.att'); if (!b) return;
    var c = cls(), i = parseInt(b.dataset.i, 10), at = c.absent.indexOf(i);
    if (at >= 0) c.absent.splice(at, 1); else c.absent.push(i);
    c.absentDay = today();
    save();
    refreshWheel(); renderClassBar(); renderAttendance(); renderRemaining();
    if (settings.mode === 'cards' && !lastPick.length) renderCardsIdle();
  });
  $('#allPresent').addEventListener('click', function () {
    var c = cls(); c.absent = []; save();
    refreshWheel(); renderClassBar(); renderAttendance(); renderRemaining();
  });

  // keep the canvas sharp and sized
  if (window.ResizeObserver) (function () {
    var ro = new ResizeObserver(function () { requestAnimationFrame(sizeCanvas); });
    ['#wheelWrap', '#wheels', '.topline'].forEach(function (s) { ro.observe($(s)); });
  })();
  else window.addEventListener('resize', sizeCanvas);
  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener('loadingdone', function () { wheel.fresh(); drawWheel(); fitHub(); });
  }
  EDU.onTheme(function () { wheel.fresh(); drawWheel(); });
  EDU.onLang(function () { wheel.fresh(); renderAll(); });
  window.addEventListener('beforeunload', maybeAutosave);

  /* ---------------- start ---------------- */
  wheel.items = wheelPool(src());
  renderAll();
  showTab(settings.tab);
  part = EDU.part({ mine: 'mine', yesno: 'yesno', numbers: 'numbers', food: 'food', groups: 'groups', list: 'list' }, function (w) {
    if (w === 'groups' || w === 'list') { showTab(w); return; }
    chooseWheel(w); showTab('pick');
  });
})();
