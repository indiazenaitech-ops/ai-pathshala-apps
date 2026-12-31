/* Name, Place, Animal, Thing: the pages. Rules in engine.js, example words in content.js.
   Together on paper (letter, clock, points for 2 to 10 people), alone on this phone (typed, checked as far as a phone can), answer sheets to print,
   and with shared/live.js everyone on the own phone (the last part of this file). */
(function () {
  'use strict';
  var E = window.NpatEngine, WORDS = window.APP_CONTENT, SLUG = 'name-place-animal-thing', store = EDU.store(SLUG), t = EDU.t, el = EDU.el;
  var $ = function (id) { return document.getElementById(id); }, view = $('view'), fmt = function (n) { return EDU.fmt(n); };
  var COLS = ['name', 'place', 'animal', 'thing', 'food', 'fruit', 'flower', 'film', 'colour', 'sport', 'job', 'body', 'own1', 'own2'];
  var USUAL = { bn: ['name', 'place', 'flower', 'fruit'], mr: ['name', 'place', 'fruit', 'flower'] }, ROUNDS = [5, 8, 10, 15], SECS = [30, 60, 90, 120, 0], MIN = 2, MAX = 6, DRAW = 1500;
  EDU.init({ slug: SLUG, title: 'app_title', waKey: 'wa_game', paper: true });

  /* ================= what the person chose ================= */
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function txt(x, n) { return typeof x === 'string' ? x.replace(/\s+/g, ' ').slice(0, n) : ''; }
  var P = (function () {
    var p = obj(store.get('set', null)), cols = Array.isArray(p.cols) ? p.cols.filter(function (c, i, a) { return COLS.indexOf(c) >= 0 && a.indexOf(c) === i; }).slice(0, MAX) : [];
    return { mode: p.mode === 'solo' ? 'solo' : 'paper', n: p.n >= 2 && p.n <= 10 ? Math.floor(p.n) : 4, rounds: ROUNDS.indexOf(p.rounds) >= 0 ? p.rounds : 5, secs: SECS.indexOf(p.secs) >= 0 ? p.secs : 60,
      cols: cols.length >= MIN ? cols : null, own: [0, 1].map(function (i) { return txt(obj(p.own)[i] || (p.own || [])[i], 24); }), names: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return txt((Array.isArray(p.names) ? p.names : [])[i], 20); }), script: p.script === 'en' ? 'en' : 'own', sound: p.sound === true };
  })();
  function savePrefs() { store.set('set', P); }
  function cols() { return P.cols || USUAL[EDU.lang] || COLS.slice(0, 4); }
  function script() { return P.script === 'en' || !WORDS[EDU.lang] ? 'en' : EDU.lang; }
  function ownCol(c) { return /^own/.test(c) ? +c.slice(3) - 1 : -1; }
  function colName(c, own) { var i = ownCol(c); return i < 0 ? t('c_' + c) : (own || P.own)[i] || t('own_l', { n: i + 1 }); }
  function typed(c, own) { var i = ownCol(c); return i >= 0 && (own || P.own)[i] ? 'no-i18n' : ''; }

  /* ================= the game ================= */
  var G = E.clean(store.get('game', null)), forced = null, live = null, now = function () { return live ? window.EDUCloud.now() : Date.now(); };
  if (G) { G.own = [0, 1].map(function (i) { return txt((Array.isArray(G.own) ? G.own : [])[i], 24); }); G.script = WORDS[G.script] ? G.script : 'en'; if (G.cols.some(function (c) { return COLS.indexOf(c) < 0; })) G = null; }
  function save() { store.set('game', G); }
  function who(g, i) { return g.people[i] || t('player_n', { n: i + 1 }); }
  function calm() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  /* the letter for the next round; a test may choose it */
  function dice(letters, used) { return function (n) { if (!forced) return E.rnd(n); var left = letters.filter(function (l) { return used.indexOf(l) < 0; }), i = left.findIndex(function (l) { return E.shown(l) === forced; }); forced = null; return i < 0 ? E.rnd(n) : i; }; }
  function make() {
    var s = script(); G = E.create({ mode: P.mode, letters: E.letters(WORDS[s].letters), script: s, rounds: P.rounds, cols: cols(), people: P.names.slice(0, P.n), secs: P.secs }); G.own = P.own.slice();
  }
  function begin() { E.begin(G, now() + (calm() ? 0 : DRAW), dice(G.letters, G.used)); G.by = ''; save(); awake(true); render(true); }
  function start() { make(); begin(); }
  function halt(by) { if (!E.stop(G)) return; G.by = by; save(); awake(false); sfx(by === 'time' ? 'end' : 'stop'); render(true); say(t(by === 'time' ? 'time_up' : 'stopped')); }
  function next() { E.close(G); if (G.phase === 'over') { finish(); save(); render(true); sfx('win'); } else begin(); }
  function toSetup() { G = null; awake(false); save(); render(true); }
  function under() { return !!G && G.phase !== 'over' && (G.done.length > 0 || G.phase === 'score' || Object.keys(G.ans).some(function (c) { return G.ans[c]; })); }
  function leave() {
    if (!under()) return toSetup(); var yes = false;
    var shut = EDU.modal(el('div', { class: 'ask' }, el('p', { text: t('q_new_p') }), el('div', { class: 'row2' }, btn('btn-primary', t('q_keep'), function () { shut(); }, { id: 'q-keep' }), btn('btn-danger', t('q_end'), function () { yes = true; shut(); }, { id: 'q-end' }))), { title: t('q_new'), onClose: function () { if (yes) toSetup(); } });
    $('q-keep').focus();
  }
  /* highest result alone, kept for games of the same length, time and number of columns */
  function finish() {
    if (G.mode !== 'solo') return; var b = obj(store.get('best', null)), k = [G.rounds, G.secs, G.cols.length].join('x'), v = E.totals(G)[0], old = b[k] >= 0 ? b[k] : -1;
    G.best = Math.max(0, old); G.isBest = v > old && v > 0; if (v > old) { b[k] = v; store.set('best', b); }
  }

  /* ================= small things ================= */
  function say(s) { $('say').textContent = ''; setTimeout(function () { $('say').textContent = s; }, 60); }
  function btn(cls, text, fn, more) { return el('button', Object.assign({ class: 'btn ' + cls, type: 'button', text: text, onclick: fn }, more || {})); }
  function seg(label, list, value, set, id) {
    var box = el('div', { class: 'seg', role: 'group', 'aria-label': label, id: id });
    list.forEach(function (x) { box.append(el('button', { type: 'button', text: x[1], 'aria-label': x[2] || null, dataset: { v: String(x[0]) }, 'aria-pressed': String(x[0] === value), onclick: function () { Array.prototype.forEach.call(box.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(x[0]))); }); set(x[0]); } })); });
    return box;
  }
  function clockText(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function shape(token) { return /[\u0600-\u06ff]/.test(token || '') ? ' ur' : /[\u0b00-\u0d7f]/.test(token || '') ? ' wide' : ''; }        /* wide letters (Odia and the four southern scripts) a little smaller */
  function tile(token, cls) { return el('div', { class: 'tile no-i18n ' + (cls || '') + shape(token), text: E.shown(token) }); }
  /* what else counts: the other letters of a pair (अ, आ), or the row of a consonant (क: का, कि, कु, के, को) */
  function takes(token) {
    var a = Array.from(token || ''), c = a.length ? a[0].charCodeAt(0) : 0; if (a.length > 1) return a.slice(1).join(' · '); if (c < 0x900 || c >= 0xd80) return '';
    var base = c & ~127, off = c - base, south = base >= 0xb80; if (off < 0x15 || off > 0x39) return '';
    return [0x3e, 0x3f, 0x41, south ? 0x46 : 0x47, south ? 0x4a : 0x4b].map(function (s) { return a[0] + String.fromCharCode(base + s); }).join(' · ');
  }
  function takesLine(token) { var s = takes(token); return el('p', { class: 'takes', text: s ? t('takes', { l: s }) : '' }); }
  var lock = null;
  function awake(on) { try { if (on && navigator.wakeLock && !lock) navigator.wakeLock.request('screen').then(function (l) { lock = l; l.addEventListener('release', function () { lock = null; }); }, function () { }); else if (!on && lock) { lock.release(); lock = null; } } catch (e) { /* not on every phone */ } }

  /* sounds: off until switched on */
  var actx = null;
  function beep(freq, delay, len, vol, type) {
    if (!P.sound) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      var t0 = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .006); g.gain.exponentialRampToValueAtTime(.0001, t0 + len); o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + len + .03);
    } catch (e) { /* sound is optional */ }
  }
  var SFX = { flip: function () { beep(420, 0, .04, .05, 'square'); }, letter: function () { beep(660, 0, .12, .1); beep(990, .1, .22, .1); }, tick: function () { beep(880, 0, .05, .06); }, tap: function () { beep(520, 0, .04, .05); },
    end: function () { beep(300, 0, .35, .12, 'sawtooth'); beep(240, .3, .5, .12, 'sawtooth'); }, stop: function () { beep(740, 0, .14, .12); beep(494, .13, .3, .12); }, win: function () { [523, 659, 784, 1047].forEach(function (f, i) { beep(f, i * .12, i === 3 ? .6 : .2, .1); }); } };
  function sfx(k) { SFX[k](); }

  /* ================= the clock of the page ================= */
  var tick = null; setInterval(function () { if (tick) tick(); }, 100);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { if (tick) tick(); if (G && G.phase === 'play') awake(true); } });
  /* the letter tumbles until `from`, then the clock runs until end() (0 = no limit). on = { letter(), over() } */
  function run(box, letter, letters, from, secs, end, on) {
    var clock = box.querySelector('.clock'), bar = box.querySelector('.fill'), tl = box.querySelector('.tile'), shown = false, last = 0, lastS = -1;
    function f() {
      var n = now();
      if (n < from) { if (n - last < 60 + 200 * Math.pow(1 - Math.min(1, (from - n) / DRAW), 2)) return; last = n; tl.classList.add('wait'); if (calm()) { tl.textContent = '?'; return; } if (shape(letter)) tl.classList.add(shape(letter).trim()); var x = E.shown(letters[Math.floor(Math.random() * letters.length)]); tl.textContent = x; if (tl.animate && !calm()) tl.animate([{ transform: 'rotateX(-70deg)', opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 90 }); sfx('flip'); return; }
      if (!shown) { shown = true; tl.classList.remove('wait'); if (shape(letter)) tl.classList.add(shape(letter).trim()); tl.textContent = E.shown(letter); if (last && tl.animate && !calm()) tl.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); if (last) sfx('letter'); on.letter(); }
      var e = end(), left = e ? e - n : 0, low = !!e && left <= 5000, s = Math.ceil(left / 1000); if (e && left <= 0) { on.over(); return; }
      clock.textContent = clockText(e ? left : Math.floor((n - from) / 1000) * 1000); clock.classList.toggle('low', low); if (low && s !== lastS && s > 0) { sfx('tick'); } lastS = s;
      if (bar) { bar.classList.toggle('low', low); bar.firstChild.style.width = Math.max(0, Math.min(100, left / (secs * 10))) + '%'; }
    }
    f(); return f;
  }

  /* ================= before the game ================= */
  function setupPage() {
    var solo = P.mode === 'solo', timeL = el('b'), count = el('output', { id: 'n', class: 'no-i18n', text: fmt(P.n) });
    function timeText() { timeL.textContent = P.secs ? t('secs_n', { n: P.secs }) : t('no_limit'); } timeText();
    function people(d) { P.n = Math.max(2, Math.min(10, P.n + d)); savePrefs(); count.textContent = fmt(P.n); less.disabled = P.n <= 2; more.disabled = P.n >= 10; drawNames(); }
    var less = btn('', '−', function () { people(-1); }, { id: 'n-less', 'aria-label': t('fewer_p') }), more = btn('', '+', function () { people(1); }, { id: 'n-more', 'aria-label': t('more_p') }); less.disabled = P.n <= 2; more.disabled = P.n >= 10;
    var card = el('section', { class: 'card set-in' },
      PLAY.el,
      solo ? null : el('div', { class: 'side' }, el('p', null, el('b', { text: t('people_l') })), el('div', { class: 'step' }, less, count, more)),
      el('fieldset', { class: 'f' }, el('legend', { text: t('letters_n') }), seg(t('letters_n'), ROUNDS.map(function (n) { return [n, fmt(n)]; }), P.rounds, function (v) { P.rounds = v; savePrefs(); drawSheets(); }, 'rounds')),
      el('fieldset', { class: 'f' }, el('legend', null, t('time_l') + ': ', timeL), seg(t('time_l'), SECS.map(function (n) { return [n, n ? String(n) : '∞', n ? t('secs_n', { n: n }) : t('no_limit')]; }), P.secs, function (v) { P.secs = v; savePrefs(); timeText(); }, 'secs')),
      el('div', { class: 'side' }, el('p', { id: 'cols-now' }), btn('btn-sm', t('cols_b'), function () { EDU.pane.reveal($('set-cols')); $('set-cols').scrollIntoView({ block: 'nearest' }); $('chips').firstChild.focus(); }, { id: 'cols-b' })),
      btn('btn-primary btn-lg w100', t('go'), start, { id: 'go' }), el('div', { class: 'row2', style: { margin: 0 } }, btn('', '🖨 ' + t('print_b'), print, { id: 'print' })));
    view.replaceChildren(card); drawColsNow(); PLAY.draw();
  }
  /* "How do you want to play?" (shared/play.js) */
  function mode(v) { return function () { P.mode = v; savePrefs(); render(); var b = document.getElementById('wtp-' + v); if (b) b.focus({ preventScroll: true }); }; }
  var PLAY = EDUPlay({ ways: [{ id: 'paper', title: function () { return t('m_paper'); }, sub: function () { return t('m_paper_p', { a: 2, b: 10 }); }, pick: mode('paper') }, { id: 'solo', pick: mode('solo') },
    { id: 'room', dom: 'live', pick: function () { goLive(true); } }], now: function () { return P.mode; } });
  function drawColsNow() { var p = $('cols-now'); if (p) { p.replaceChildren(el('span', null, el('b', { text: t('cols_l') + ': ' }), cols().map(function (c, i) { return [i ? ' · ' : '', el('span', { class: typed(c), text: colName(c) })]; }))); } }

  /* ================= settings ================= */
  function drawChips() {
    var now1 = cols(), box = $('chips'), at = document.activeElement && document.activeElement.parentNode === box ? document.activeElement.dataset.c : null; box.setAttribute('aria-label', t('cols_l'));
    box.replaceChildren.apply(box, COLS.map(function (c) {
      var on = now1.indexOf(c) >= 0;
      return el('button', { type: 'button', class: typed(c), dataset: { c: c }, 'aria-pressed': String(on), disabled: (on ? now1.length <= MIN : now1.length >= MAX) ? true : null, text: colName(c), onclick: function () {
        var list = cols().slice(), i = list.indexOf(c); if (i >= 0) list.splice(i, 1); else list.push(c); if (list.length < MIN || list.length > MAX) return; P.cols = list; savePrefs(); drawChips(); drawColsNow(); drawSheets(); if (live && live.again) live.again(); } });
    }));
    if (at) { var b = box.querySelector('[data-c="' + at + '"]'); if (b) b.focus(); }
  }
  function drawOwns() {
    $('owns').replaceChildren.apply($('owns'), [0, 1].map(function (i) {
      return el('input', { type: 'text', id: 'own-' + (i + 1), class: 'no-i18n', maxlength: '24', autocomplete: 'off', value: P.own[i], placeholder: t('own_ph'), 'aria-label': t('own_l', { n: i + 1 }), oninput: function (e) {
        P.own[i] = txt(e.target.value, 24).trim(); var c = 'own' + (i + 1), list = cols().slice(); if (P.own[i] && list.indexOf(c) < 0 && list.length < MAX) { list.push(c); P.cols = list; } savePrefs(); drawChips(); drawColsNow(); drawSheets(); } });
    }));
  }
  function drawNames() {
    var box = $('names'), g = G && G.mode === 'paper' ? G.people.length : P.n;
    box.replaceChildren.apply(box, P.names.slice(0, g).map(function (n, i) {
      return el('input', { type: 'text', class: 'no-i18n', maxlength: '20', autocomplete: 'off', value: n, placeholder: t('player_n', { n: i + 1 }), 'aria-label': t('player_n', { n: i + 1 }), dataset: { p: String(i) }, oninput: function (e) {
        P.names[i] = txt(e.target.value, 20).trim(); savePrefs(); if (G && G.mode === 'paper' && i < G.people.length) { G.people[i] = P.names[i]; save(); EDU.$$('[data-who="' + i + '"]').forEach(function (x) { x.textContent = who(G, i); }); } } });
    }));
  }
  function drawSettings() {
    drawChips(); drawOwns(); drawNames(); $('sound').checked = P.sound; $('set-script').hidden = EDU.lang === 'en';
    $('script').replaceChildren(seg(t('script_l'), [['own', t('s_own')], ['en', t('s_en')]], P.script, function (v) { P.script = v; savePrefs(); }, 'script-seg'));
  }
  $('sound').addEventListener('change', function () { P.sound = $('sound').checked; savePrefs(); sfx('letter'); });

  /* ================= a round ================= */
  function topBar(right) { return el('div', { class: 'bar-top' }, el('p', { id: 'round-n', text: t('round_of', { a: fmt(G.done.length + 1), b: fmt(G.rounds) }) }), el('div', { class: 'row' }, right || null, btn('btn-sm', '✕', leave, { id: 'leave', 'aria-label': t('q_end'), title: t('q_end') }))); }
  function clockEl(secs) { return el('div', { class: 'clock no-i18n', id: 'clock', role: 'timer', 'aria-live': 'off', text: clockText(secs * 1000) }); }
  function fillEl(secs) { return secs ? el('div', { class: 'fill', 'aria-hidden': 'true' }, el('i', { style: { width: '100%' } })) : null; }
  function paperPage() {
    var more = el('p', { class: 'takes', text: t('draw_a') }), stop = btn('btn-primary stop', t('stop_b'), function () { if (now() >= G.start) halt('stop'); }, { id: 'stop', disabled: true });
    var card = el('section', { class: 'card round' }, topBar(btn('btn-sm', '⛶', function () { EDU.fullscreen(view); }, { id: 'full', 'aria-label': t('fullscreen'), title: t('fullscreen') })), tile('', 'wait'), more, clockEl(G.secs), fillEl(G.secs),
      el('ul', { class: 'cols' }, G.cols.map(function (c) { return el('li', { class: typed(c, G.own), text: colName(c, G.own) }); })), stop, el('p', { class: 'hint', text: t('stop_p') }));
    view.replaceChildren(card);
    tick = run(card, G.letter, G.letters, G.start, G.secs, function () { return G.end; }, { letter: function () { more.replaceWith(more = takesLine(G.letter)); stop.disabled = false; say(t('letter_a', { l: E.shown(G.letter) }) + ' ' + t('write_p')); }, over: function () { halt('time'); } });
  }
  /* the boxes to write in; Enter goes to the next one */
  function fields(list, own, get, set, done) {
    var boxes = list.map(function (c, i) {
      return el('input', { type: 'text', id: 'w-' + c, class: 'no-i18n', dir: 'auto', maxlength: '40', autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: i < list.length - 1 ? 'next' : 'done', value: get(c), disabled: true, oninput: function (e) { set(c, txt(e.target.value, 40)); },
        onkeydown: function (e) { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); var free = boxes.slice(i + 1).concat(boxes.slice(0, i)).filter(function (b) { return !b.value.trim(); })[0]; if (free) free.focus(); else done(); } });
    });
    return { boxes: boxes, box: list.map(function (c, i) { return el('label', null, el('span', { class: typed(c, own), text: colName(c, own) }), boxes[i]); }) };
  }
  function soloPage() {
    var more = el('p', { class: 'takes', text: t('draw_a') }), ok = btn('btn-primary btn-lg w100', t('done_b'), function () { if (now() >= G.start) halt('stop'); }, { id: 'done', disabled: true });
    var f = fields(G.cols, G.own, function (c) { return G.ans[c] || ''; }, function (c, v) { G.ans[c] = v; save(); }, function () { ok.focus(); });
    var card = el('section', { class: 'card' }, topBar(), el('div', { class: 'type-top' }, tile('', 'wait'), el('div', null, clockEl(G.secs), more), fillEl(G.secs)), el('form', { class: 'write', onsubmit: function (e) { e.preventDefault(); } }, f.box, ok));
    view.replaceChildren(card);
    tick = run(card, G.letter, G.letters, G.start, G.secs, function () { return G.end; }, { letter: function () { more.replaceWith(more = takesLine(G.letter)); ok.disabled = false; f.boxes.forEach(function (b) { b.disabled = false; }); (f.boxes.filter(function (b) { return !b.value; })[0] || ok).focus({ preventScroll: true }); say(t('letter_a', { l: E.shown(G.letter) }) + ' ' + t('write_p')); }, over: function () { halt('time'); } });
  }

  /* ================= points on paper ================= */
  function cell(v, label, set) {
    var b = el('button', { type: 'button', class: 'cell no-i18n', onclick: function () { put(E.next(v)); sfx('tap'); }, onkeydown: function (e) { var x = { 1: 10, 5: 5, 0: 0 }[e.key]; if (x !== undefined && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); put(x); } } });
    function put(x) { v = x; b.dataset.v = String(v); b.textContent = String(v); b.setAttribute('aria-label', label(v)); set(v); }
    b.dataset.v = String(v); b.textContent = String(v); b.setAttribute('aria-label', label(v)); return b;
  }
  function pointsGrid(cells, set, before) {
    var head = el('div', { class: 'g-head', 'aria-hidden': 'true' }, el('span', { class: 'x' }), G.cols.map(function (c) { return el('span', { class: typed(c, G.own), text: colName(c, G.own) }); }), el('span', { class: 'x', text: t('total') }));
    return el('div', { class: 'points' + (G.cols.length > 4 ? ' many' : ''), style: { '--n': String(G.cols.length) } }, head, G.people.map(function (_, p) {
      var plus = el('small', { class: 'no-i18n' }), sum = el('b', { class: 'no-i18n' });
      function add() { var s = E.sum(cells[p]); plus.textContent = '+' + fmt(s); sum.textContent = fmt(before[p] + s); } add();
      return el('div', { class: 'g-row', role: 'group', 'aria-label': who(G, p), dataset: { row: String(p) } }, el('div', { class: 'who' }, el('span', { class: 'nm' + (G.people[p] ? ' no-i18n' : ''), dataset: { who: String(p) }, text: who(G, p) }), el('span', { class: 'pt', dir: 'ltr', dataset: { sum: String(p) } }, plus, sum)),
        G.cols.map(function (c, i) { return cell(cells[p][i], function (v) { return t('cell_a', { name: who(G, p), col: colName(c, G.own), n: v }); }, function (v) { set(p, i, v); add(); }); }));
    }));
  }
  function allRounds(open) {
    if (!G.done.length) return null; var tot = E.totals(G);
    return el('details', { class: 'card all', id: 'all', open: open ? true : null }, el('summary', { text: t('all_h') }), el('div', { class: 'scroll' }, el('table', null,
      el('thead', null, el('tr', null, el('th', { text: t('sheet_letter') }), G.people.map(function (_, p) { return el('th', { scope: 'col', class: G.people[p] ? 'no-i18n' : '', dataset: { who: String(p) }, text: who(G, p) }); }))),
      el('tbody', null, G.done.map(function (d, r) { return el('tr', null, el('td', null, btn('btn-sm', '✎ ' + E.shown(d.letter), function () { fix(r); }, { 'aria-label': t('fix_a', { l: E.shown(d.letter) }), title: t('fix_a', { l: E.shown(d.letter) }), dataset: { fix: String(r) } })), G.people.map(function (_, p) { return el('td', { class: 'no-i18n', text: fmt(E.sum(d.cells[p])) }); })); })),
      el('tfoot', null, el('tr', null, el('th', { text: t('total') }), tot.map(function (n) { return el('td', { class: 'no-i18n', text: fmt(n) }); }))))));
  }
  function fix(r) {
    var d = G.done[r], shut, tot = E.totals(G).map(function (v, p) { return v - E.sum(d.cells[p]); });
    shut = EDU.modal(el('div', { id: 'fix-box' }, pointsGrid(d.cells, function (p, c, v) { E.fix(G, r, p, c, v); save(); }, tot), el('div', { class: 'acts' }, btn('btn-primary btn-lg', t('done'), function () { shut(); }, { id: 'fix-ok' }))), { title: t('fix_a', { l: E.shown(d.letter) }), onClose: function () { render(); } });
  }
  function scorePage() {
    var end = G.done.length + 1 >= G.rounds;
    var card = el('section', { class: 'card' }, topBar(), el('div', { class: 'sc-top', style: { marginTop: '8px' } }, tile(G.letter, 'small'), el('div', null, el('h2', { tabindex: '-1', id: 'sc-h', text: t(G.by === 'time' ? 'time_up' : 'stopped') }), el('p', { text: takes(G.letter) ? t('takes', { l: takes(G.letter) }) : '' }))),
      G.done.length ? null : el('p', { class: 'callout', style: { margin: '12px 0 0' }, id: 'give', text: t('give_p') }), pointsGrid(G.cells, function (p, c, v) { E.set(G, p, c, v); save(); }, E.totals(G)), el('div', { class: 'acts stick' }, btn('btn-primary btn-lg', t(end ? 'show_r' : 'next_l'), next, { id: 'next' })));
    view.replaceChildren(card, allRounds() || ''); 
  }

  /* ================= alone: what was right ================= */
  function examples(g, c) { var i = COLS.indexOf(c), list = i < 0 ? '' : obj(WORDS[g.script])[c]; if (!list) return []; var mine = E.norm(g.ans[c]); return EDU.shuffle(E.words(list, g.letter).filter(function (w) { return E.norm(w) !== mine; })).slice(0, 3); }
  function reviewPage() {
    var end = G.done.length + 1 >= G.rounds, sum = el('b', { class: 'no-i18n', dir: 'ltr', id: 'sum' }), l = E.shown(G.letter), all = el('span', { class: 'no-i18n' }); function add() { sum.textContent = '+' + fmt(E.sum(G.cells[0])); all.textContent = fmt(E.totals(G)[0] + E.sum(G.cells[0])); } add();
    if (!G.ex) { G.ex = {}; G.cols.forEach(function (c) { G.ex[c] = examples(G, c); }); save(); }
    var card = el('section', { class: 'card' }, topBar(), el('div', { class: 'sc-top', style: { margin: '8px 0 12px' } }, tile(G.letter, 'small'), el('div', null, el('h2', { tabindex: '-1', id: 'sc-h', text: t(G.by === 'time' ? 'time_up' : 'stopped') }), el('p', null, sum, ' · ' + t('total') + ' ', all)))
      , el('p', { class: 'muted', text: t('judge_p') }), el('ul', { class: 'rev' }, G.cols.map(function (c, i) {
        var y = G.why[c], w = (G.ans[c] || '').trim(), ex = (G.ex && G.ex[c]) || [];
        return el('li', { dataset: { col: c } }, el('div', { class: 'left' }, el('small', { class: typed(c, G.own), text: colName(c, G.own) }), w ? el('span', { class: 'w no-i18n', dir: 'auto', text: w }) : null, el('small', { class: y === 'ok' ? '' : 'no', text: y === 'empty' ? t('w_empty') : y === 'letter' ? t('w_letter', { l: l }) : y === 'twice' ? t('w_twice') : t('w_ok') })),
          y === 'ok' ? cell2(G.cells[0][i], colName(c, G.own), function (v) { E.set(G, 0, i, v); save(); add(); }) : el('b', { class: 'cell mid no-i18n', style: { display: 'grid', placeItems: 'center', cursor: 'default' }, dataset: { v: '0' }, text: '0' }),
          ex.length ? el('p', { class: 'more' }, el('small', { text: t('could') + ': ' }), el('span', { class: 'no-i18n', text: ex.join(' · ') })) : null);
      })), el('div', { class: 'acts stick' }, btn('btn-primary btn-lg', t(end ? 'show_r' : 'next_l'), function () { delete G.ex; next(); }, { id: 'next' })));
    view.replaceChildren(card);
  }
  /* right or wrong by one's own judgement: 10 or 0 */
  function cell2(v, name, set) { var b = el('button', { type: 'button', class: 'cell no-i18n', 'aria-pressed': String(!!v), onclick: function () { v = v ? 0 : 10; draw(); set(v); sfx('tap'); } }); function draw() { b.dataset.v = String(v); b.textContent = v ? '✓ 10' : '✕ 0'; b.setAttribute('aria-pressed', String(!!v)); b.setAttribute('aria-label', name + ': ' + t('l_on')); } draw(); return b; }

  /* ================= the end ================= */
  function summary() {
    if (G.mode === 'solo') return t('app_title') + ': ' + t('pts', { n: fmt(E.totals(G)[0]) }) + '\n' + EDU.shareUrl();
    var tot = E.totals(G), pl = E.places(tot); return t('app_title') + '\n' + G.people.map(function (_, i) { return i; }).sort(function (a, b) { return tot[b] - tot[a] || a - b; }).map(function (i) { return pl[i] + '. ' + who(G, i) + ' · ' + t('pts', { n: fmt(tot[i]) }); }).join('\n') + '\n' + EDU.shareUrl();
  }
  function endActs() {
    return [el('div', { class: 'acts' }, btn('btn-primary btn-lg', t('play_again'), function () { P.mode = G.mode; G.mode === 'paper' && (P.n = G.people.length); savePrefs(); start(); }, { id: 'again' })), el('div', { class: 'row2' }, btn('', t('new_game'), toSetup, { id: 'new' }), btn('', t('copy'), function () { EDU.copy(summary()); }, { id: 'copy' }), el('a', { class: 'btn', id: 'wa', target: '_blank', rel: 'noopener', href: EDU.waLink(summary()), text: 'WhatsApp' }))];
  }
  function ranks(rows) { var top = Math.max.apply(null, rows.map(function (r) { return r.pts; }).concat(1)); return el('ol', { class: 'ranks', id: 'ranks' }, rows.map(function (r) { return el('li', { class: r.place === 1 && r.pts ? 'first' : '' }, el('span', { class: 'no-i18n', text: fmt(r.place) }), el('span', { class: 'nm' + (r.typed ? ' no-i18n' : ''), text: r.name }), el('span', { text: t('pts', { n: fmt(r.pts) }) }), el('span', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: { width: Math.round(r.pts / top * 100) + '%' } }))); })); }
  function winLine(names) { return names.length > 1 ? t('tie', { names: names.join(', ') }) : t('winner', { name: names[0] }); }
  function overPage() {
    var tot = E.totals(G), pl = E.places(tot);
    if (G.mode === 'solo') {
      view.replaceChildren(el('section', { class: 'card' }, el('div', { class: 'win' }, el('h2', { text: t('l_over') }), el('div', { class: 'big-number no-i18n', dir: 'ltr', id: 'solo-pts', text: fmt(tot[0]) + ' / ' + fmt(G.rounds * G.cols.length * 10) }), el('p', { id: 'best', text: G.isBest ? '⭐ ' + t('best_new') : t('best_l', { n: fmt(G.best || 0) }) })), endActs()),
        el('section', { class: 'card' }, el('h2', { text: t('all_h') }), el('ul', { class: 'mywords' }, G.done.map(function (d) { return el('li', null, tile(d.letter), el('span', { class: 'no-i18n', dir: 'auto' }, G.cols.map(function (c, i) { var w = obj(d.ans)[c]; w = typeof w === 'string' ? w.trim() : ''; return [i ? ' · ' : '', el('span', { class: d.cells[0][i] ? '' : w ? 'no' : 'muted', text: w || '✕' })]; })), el('b', { class: 'no-i18n', text: fmt(E.sum(d.cells[0])) })); }))));
      return;
    }
    var order = G.people.map(function (_, i) { return i; }).sort(function (a, b) { return tot[b] - tot[a] || a - b; }), first = order.filter(function (i) { return pl[i] === 1; });
    view.replaceChildren(el('section', { class: 'card' }, el('div', { class: 'win', id: 'win' }, el('h2', { text: '🏆 ' + winLine(first.map(function (i) { return who(G, i); })) })), ranks(order.map(function (i) { return { place: pl[i], name: who(G, i), typed: !!G.people[i], pts: tot[i] }; })), endActs()), allRounds());
  }

  /* ================= answer sheets ================= */
  function drawSheets() {
    var c = cols(), n = Math.max(8, P.rounds), line = function (k) { return el('p', null, t(k) + ': ', el('i')); };
    function sheet() {
      return el('section', { class: 'sheet' }, el('div', { class: 'sh-top' }, el('h2', { text: t('app_title') }), line('c_name'), line('sheet_date')),
        el('table', { class: c.length > 4 ? 'many' : '' }, el('thead', null, el('tr', null, el('th', { class: 'l', text: t('sheet_letter') }), c.map(function (x) { return el('th', { class: typed(x), text: colName(x) }); }), el('th', { class: 'p', text: t('total') }))),
          el('tbody', null, Array.apply(null, Array(n)).map(function () { return el('tr', null, el('td'), c.map(function () { return el('td'); }), el('td')); })), el('tfoot', null, el('tr', null, el('th', { colspan: String(c.length + 1), text: t('total') }), el('td')))),
        el('p', { class: 'foot' }, el('span', { text: t('sheet_p') }), el('span', { class: 'no-i18n', text: 'apnipathshala.ai' })));
    }
    $('sheets').replaceChildren(sheet(), sheet());
  }
  function print() { drawSheets(); window.print(); }

  /* ================= which page ================= */
  function render(top) {
    if (live) return; tick = null; var p = G ? G.phase : 'setup'; $('room').hidden = true; view.hidden = false;
    document.body.classList.toggle('np-play', p === 'play'); $('later').hidden = !G || p === 'over';
    if (p === 'ready') { E.begin(G, now() + (calm() ? 0 : DRAW), dice(G.letters, G.used)); G.by = ''; save(); p = 'play'; document.body.classList.add('np-play'); }
    if (p === 'setup') setupPage(); else if (p === 'play') (G.mode === 'solo' ? soloPage : paperPage)(); else if (p === 'score') (G.mode === 'solo' ? reviewPage : scorePage)(); else overPage();
    if (top) { drawNames(); window.scrollTo(0, 0); var h = $('sc-h'); if (h) h.focus({ preventScroll: true }); }
  }

  /* ================= everyone on the own phone: a room (shared/live.js, off on the live site until the owner has tested it) =================
     The host's page is the referee: it draws the letter, ends the round, gives the points (E.score) and may strike out or allow a word for everybody who
     wrote it. Steps of a round n (counted through the whole room): a<n> = the words of a person, s<n> = "Stop!". What everybody may see is in pub;
     points are in it only while the host shows them to all. */
  var LEAD = 2600, GRACE = 5000, NAMES = 60;
  var H = (function () {
    var h = obj(store.get('host', null)), g = obj(h.g), ok = Array.isArray(g.cols) && g.cols.length && g.cols.every(function (c) { return COLS.indexOf(c) >= 0; }) && Array.isArray(g.letters) && Array.isArray(g.used) && Array.isArray(g.done) && WORDS[g.script] && g.rounds > 0;
    return { on: h.on === true, no: h.no > 0 ? Math.floor(h.no) : 0, play: h.play !== false, name: txt(h.name, 20), g: ok ? g : null };
  })();
  function keep() { store.set('host', H); }
  function limit(c) { return c.stop && c.end ? Math.min(c.stop, c.end) : c.stop || c.end || 0; }
  function phaseOf(g) { return !g ? 'lobby' : g.over ? 'over' : !g.cur ? 'lobby' : limit(g.cur) && now() >= limit(g.cur) ? 'check' : 'play'; }
  function hostName() { return H.name.trim() || t('l_host'); }
  function roomShow(on, guest) { var b = document.body.classList; b.toggle('np-guest', !!guest); b.remove('np-play', 'np-on'); view.hidden = on; $('room').hidden = !on; if (on) { view.replaceChildren(); tick = null; } }

  /* words of everybody: name, then one box per column; with tap() the host decides */
  function wordBoard(rows, list, own, points, tap) {
    return el('div', { class: 'wb', id: 'words' }, rows.map(function (r) {
      return el('section', { class: 'wb-p' }, el('div', { class: 'who' }, el('span', { class: 'nm no-i18n', dir: 'auto', text: r.name }), points ? el('b', { class: 'no-i18n', dir: 'ltr', text: '+' + fmt(r.sum) }) : null), el('div', { class: 'wb-c' }, list.map(function (c, i) {
        var x = r.cells[i], on = x.why === 'ok', name = colName(c, own), more = { class: 'wd' + (points && !on ? ' off' : ''), dataset: { v: points ? String(x.p) : '', k: r.name + '|' + c } }, kids = [el('small', { class: typed(c, own), text: name }), el('span', { class: 'no-i18n', dir: 'auto', text: x.w || '✕' }), points ? el('b', { class: 'no-i18n', text: String(x.p) }) : null];
        if (!tap || !x.w) return el('div', more, kids);
        return el('button', Object.assign(more, { type: 'button', 'aria-pressed': String(on), 'aria-label': r.name + ', ' + name + ': ' + x.w + '. ' + t(on ? 'l_on' : 'l_off'), onclick: function () { tap(c, x); } }), kids);
      })));
    }));
  }
  function winners(rows) { var top = Math.max.apply(null, rows.map(function (r) { return r.score; }).concat(0)); return top ? rows.filter(function (r) { return r.score === top; }).map(function (r) { return r.name; }) : []; }
  /* letter, clock and boxes of a round; the same on the host's page and on the phones */
  function roundCard(o) {
    var more = el('p', { class: 'takes', text: t('draw_a') }), told = el('p', { class: 'callout', id: 'stop-by', hidden: true }), ready = false, stop = o.write ? btn('btn-primary stop w100', t('stop_b'), function () { stop.disabled = true; o.stop(); }, { id: 'stop', disabled: true }) : null;
    function full() { return o.cols.every(function (c) { return (o.get(c) || '').trim(); }); }
    function look() { if (!stop) return; var c = o.now(); stop.disabled = !ready || !!c.stop || !full() || !!o.called(); hint.textContent = c.stop ? '' : full() ? '' : t('l_fill'); }
    var f = o.write ? fields(o.cols, o.own, o.get, function (c, v) { o.set(c, v); look(); }, function () { if (!stop.disabled) stop.focus(); }) : null, hint = el('p', { class: 'hint mid', style: { margin: 0 } });
    var card = el('section', { class: 'card', id: 'round' }, el('div', { class: 'bar-top' }, el('p', { id: 'round-n', text: t('round_of', { a: fmt(o.a), b: fmt(o.b) }) }), o.end || null),
      f ? [el('div', { class: 'type-top', style: { marginTop: '8px' } }, tile('', 'wait'), el('div', null, clockEl(o.secs), more), fillEl(o.secs)), told, el('form', { class: 'write', onsubmit: function (e) { e.preventDefault(); } }, f.box, stop, hint)]
        : el('div', { class: 'round' }, tile('', 'wait'), more, clockEl(o.secs), fillEl(o.secs), told, el('ul', { class: 'cols' }, o.cols.map(function (c) { return el('li', { class: typed(c, o.own), text: colName(c, o.own) }); }))));
    var go = null, lastBy = '';
    return { card: card, start: function () {
      go = run(card, o.letter, E.letters(WORDS[o.script].letters), o.from, o.secs, function () { return limit(o.now()); }, { letter: function () { more.replaceWith(more = takesLine(o.letter)); ready = true; if (f) { f.boxes.forEach(function (b) { b.disabled = false; }); (f.boxes.filter(function (b) { return !b.value; })[0] || f.boxes[0]).focus({ preventScroll: true }); } say(t('letter_a', { l: E.shown(o.letter) }) + ' ' + t('write_p')); look(); }, over: function () { } });
      return function () { var c = o.now(); if (c.stop && c.by && lastBy !== c.by) { lastBy = c.by; told.hidden = false; told.textContent = t('l_stop_by', { name: c.by }); say(told.textContent); sfx('stop'); look(); } go(); };
    }, look: look };
  }

  function liveHost() {
    var ui = window.EDURoomUI, place = el('div', { class: 'np-room' }), out = el('div'), score = el('div'), state = null, api = null, key = '', f = null, sent = '', sentAt = 0, shownWords = '', wordsBox = null, inP = null;
    function words(c) {                                                                                  /* what has arrived for this letter, with the host's own */
      var by = {}; state.people.forEach(function (p) { by[p.id] = p.name; });
      var sheets = state.sent.filter(function (x) { return x.k === 'a' + c.no && by[x.id] && Array.isArray(x.v); }).map(function (x) { var a = {}; H.g.cols.forEach(function (k, i) { a[k] = txt(x.v[i], 40); }); return { id: x.id, name: by[x.id], a: a }; });
      if (c.play) sheets.unshift({ id: 'host', name: hostName(), a: obj(c.mine) });
      var res = E.score(sheets, H.g.cols, c.letter, c.marks); return sheets.map(function (s) { return { id: s.id, name: s.name, cells: H.g.cols.map(function (k) { return res[s.id][k]; }), sum: E.rowSum(res[s.id], H.g.cols) }; });
    }
    function totals() {
      var g = H.g, sum = {}, c = g.cur; g.done.forEach(function (d) { Object.keys(obj(d.pts)).forEach(function (id) { sum[id] = (sum[id] || 0) + d.pts[id]; }); }); if (c && phaseOf(g) === 'check') words(c).forEach(function (r) { sum[r.id] = (sum[r.id] || 0) + r.sum; });
      var rows = state.people.map(function (p) { return { id: p.id, name: p.name, team: 0, score: sum[p.id] || 0 }; }); if (g.host) rows.unshift({ id: 'host', name: hostName(), team: 0, score: sum.host || 0 }); return rows;
    }
    /* what everybody in the room may know now. Points only while the host shows them to all */
    function pubNow() {
      var g = H.g, ph = phaseOf(g), all = state.room.show === 'all', c = g && g.cur, p = { no: H.no, phase: ph }; if (!g) return p;
      p.script = g.script; p.cols = g.cols; p.own = g.own; p.secs = g.secs; p.b = g.rounds; p.a = g.done.length + (c ? 1 : 0);
      if (c) { p.letter = c.letter; p.start = c.start; p.end = c.end; p.stop = c.stop; p.by = c.by; }
      if (ph === 'check') p.res = words(c).slice(0, NAMES).map(function (r) { return { n: r.name, w: r.cells.map(function (x) { return all ? [x.w, x.p, x.why] : [x.w]; }) }; });
      if (ph === 'over' && all) p.win = winners(totals()).slice(0, 10); return p;
    }
    function askNow() { var c = H.g && H.g.cur; return c ? ['a' + c.no, 's' + c.no] : []; }
    /* one step after the other, and again a little later when a step did not get through */
    function sync(at) {
      if (!state || !state.room.live) return; var x = { pub: pubNow(), ask: askNow() }, j = JSON.stringify(x), n = Date.now(); if (JSON.stringify({ pub: state.room.pub, ask: state.room.ask }) === j) { sent = j; return; }
      if (j === sent ? n - sentAt < 5000 : !at && n - sentAt < 900) return; sent = j; sentAt = n; api.set(x);
    }
    function setup(label, id) {
      var line = el('p', { id: 'live-cols' }, el('b', { text: t('cols_l') + ': ' }), cols().map(function (c, i) { return [i ? ' · ' : '', el('span', { class: typed(c), text: colName(c) })]; })), timeL = el('b'), name = el('input', { type: 'text', id: 'host-name', class: 'no-i18n', maxlength: '20', autocomplete: 'nickname', value: H.name, placeholder: t('l_host'), 'aria-label': t('l_name'), hidden: !H.play, oninput: function (e) { H.name = txt(e.target.value, 20); keep(); } });
      function timeText() { timeL.textContent = P.secs ? t('secs_n', { n: P.secs }) : t('no_limit'); } timeText();
      return el('div', { class: 'set-in', id: 'live-set' }, el('div', { class: 'side' }, el('label', { class: 'check' }, el('input', { type: 'checkbox', id: 'host-play', checked: H.play ? true : null, onchange: function (e) { H.play = e.target.checked; name.hidden = !H.play; keep(); } }), ' ', el('span', { text: t('l_play') })), name),
        el('fieldset', { class: 'f' }, el('legend', { text: t('letters_n') }), seg(t('letters_n'), ROUNDS.map(function (n) { return [n, fmt(n)]; }), P.rounds, function (v) { P.rounds = v; savePrefs(); }, 'rounds')),
        el('fieldset', { class: 'f' }, el('legend', null, t('time_l') + ': ', timeL), seg(t('time_l'), SECS.map(function (n) { return [n, n ? String(n) : '∞', n ? t('secs_n', { n: n }) : t('no_limit')]; }), P.secs, function (v) { P.secs = v; savePrefs(); timeText(); }, 'secs')),
        el('div', { class: 'side' }, line, btn('btn-sm', t('cols_b'), function () { EDU.pane.reveal($('set-cols')); $('set-cols').scrollIntoView({ block: 'nearest' }); $('chips').firstChild.focus(); }, { id: 'cols-b' })), btn('btn-primary btn-lg w100', label, function () { newGame(); }, { id: id }));
    }
    function newGame() { var s = script(); H.g = { script: s, letters: E.letters(WORDS[s].letters), used: [], rounds: Math.min(P.rounds, E.letters(WORDS[s].letters).length), cols: cols().slice(), own: P.own.slice(), secs: P.secs, host: H.play, done: [], cur: null, over: false }; draw1(); }
    function draw1() {
      var g = H.g, l = E.draw(g.letters, g.used, dice(g.letters, g.used)), at = now() + LEAD; if (!l) return; H.no++; g.used.push(l);
      g.cur = { no: H.no, letter: l, start: at, end: g.secs ? at + g.secs * 1000 : 0, stop: 0, by: '', marks: {}, mine: {}, play: H.play }; if (H.play) g.host = true; keep(); draw(); sync(true); window.scrollTo(0, 0);
    }
    function stopNow(by) { var c = H.g && H.g.cur; if (!c || c.stop || now() < c.start) return; c.stop = now() + GRACE; c.by = by; keep(); sync(true); }
    function nextLetter() {
      var g = H.g, c = g.cur, pts = {}; words(c).forEach(function (r) { pts[r.id] = r.sum; }); g.done.push({ no: c.no, letter: c.letter, pts: pts }); g.cur = null;
      if (g.done.length >= g.rounds) { g.over = true; keep(); draw(); sync(true); sfx('win'); window.scrollTo(0, 0); } else draw1();
    }
    function scores() { score.replaceChildren(!H.g || phaseOf(H.g) === 'play' ? '' : state.hidden ? el('p', { class: 'callout', id: 'live-hidden', text: ui.tr('hidden_mine') }) : ui.table(totals(), null, 'sum')); }
    function drawWords(c) {
      var rows = words(c), j = JSON.stringify([rows, state.hidden, EDU.lang]), n = state.people.length + (c.play ? 1 : 0); inP.textContent = t('l_in', { a: fmt(rows.length), b: fmt(n) }); if (j === shownWords) return; shownWords = j;
      var at = document.activeElement && wordsBox.contains(document.activeElement) ? document.activeElement.dataset.k : null;
      wordsBox.replaceChildren(wordBoard(rows, H.g.cols, H.g.own, !state.hidden, function (col, x) { c.marks[E.key(col, x.w)] = x.why === 'ok' ? 0 : 1; keep(); sfx('tap'); draw(); sync(true); }));
      if (at) EDU.$$('button.wd', wordsBox).some(function (b) { if (b.dataset.k !== at) return false; b.focus(); return true; });
    }
    function draw() {
      if (!state) return; var g = H.g, ph = phaseOf(g), c = g && g.cur, k = [ph, c ? c.no : 0, state.room.live, EDU.lang].join();
      if (c && ph === 'play') { var s = state.sent.filter(function (x) { return x.k === 's' + c.no; }).sort(function (a, b) { return a.at - b.at; })[0], p = s && state.people.filter(function (x) { return x.id === s.id; })[0]; if (p) stopNow(p.name); }
      if (k !== key) {
        var was = key; key = k; f = null; shownWords = ''; document.body.classList.toggle('np-play', ph === 'play'); document.body.classList.toggle('np-on', !!c); awake(ph === 'play'); $('later').hidden = !c;
        if (ph === 'play') {
          var r = roundCard({ write: c.play, a: g.done.length + 1, b: g.rounds, cols: g.cols, own: g.own, secs: g.secs, script: g.script, letter: c.letter, from: c.start, now: function () { return c; }, called: function () { return false; }, get: function (x) { return c.mine[x] || ''; }, set: function (x, v) { c.mine[x] = v; keep(); }, stop: function () { stopNow(hostName()); },
            end: btn('btn-sm', t('l_end'), function () { stopNow(''); }, { id: 'live-end' }) });
          out.replaceChildren(r.card); f = r.start();
        } else if (ph === 'check') {
          wordsBox = el('div'); inP = el('p', { class: 'muted', id: 'live-in', style: { margin: '10px 0' } }); var end = g.done.length + 1 >= g.rounds;
          out.replaceChildren(el('section', { class: 'card' }, el('div', { class: 'sc-top' }, tile(c.letter, 'small'), el('div', null, el('h2', { tabindex: '-1', id: 'sc-h', text: t(c.stop ? 'stopped' : 'time_up') }), el('p', { text: t('round_of', { a: fmt(g.done.length + 1), b: fmt(g.rounds) }) }))), inP, el('p', { class: 'callout', text: t('l_judge') }), wordsBox,
            state.room.live ? el('div', { class: 'acts stick' }, btn('btn-primary btn-lg', t(end ? 'show_r' : 'next_l'), nextLetter, { id: 'next' })) : null));
          if (was) { sfx(c.stop ? 'stop' : 'end'); window.scrollTo(0, 0); $('sc-h').focus({ preventScroll: true }); }
        } else if (ph === 'over') { var w = winners(totals()); out.replaceChildren(el('section', { class: 'card' }, el('div', { class: 'win', id: 'win' }, el('h2', { text: w.length && !state.hidden ? '🏆 ' + winLine(w) : t('l_over') })), state.room.live ? el('div', { style: { marginTop: '16px' } }, setup(t('l_new'), 'live-new')) : null)); }
        else out.replaceChildren(el('section', { class: 'card' }, el('p', { id: 'live-ready', style: { fontWeight: '700' }, text: t('l_ready') }), state.room.live ? setup(t('go'), 'live-go') : null));
      }
      if (ph === 'check') drawWords(c); if (g) api.publish(totals(), null, 'sum'); scores();
    }
    live = { again: function () { key = ''; } };
    $('room').replaceChildren(EDULive.head(function () { goLive(false); }, 'tb_h'), place);
    live.ui = ui.host(place, { slug: SLUG, title: function () { return t('app_title'); }, make: function () { H.g = null; keep(); return { pub: { no: H.no, phase: 'lobby' }, ask: [] }; }, onClose: function () { state = null; key = ''; H.g = null; keep(); document.body.classList.remove('np-play', 'np-on'); },
      onState: function (x, a, box) { state = x; api = a; if (!box.contains(out)) { box.replaceChildren(out, score); key = ''; } draw(); sync(); } });
    var n = 0; tick = function () { if (!state) return; var g = H.g, c = g && g.cur, k = [phaseOf(g), c ? c.no : 0, state.room.live, EDU.lang].join(); if (k !== key) draw(); else if (f) f(); if (++n % 5 === 0) sync(); };
  }

  function livePlayer() {
    var place = el('div'), out = el('div'), score = el('div'), state = null, api = null, key = null, f = null, busy = {}, D = obj(store.get('draft', null)), shown = '';
    function pub() { return obj(state.room.pub); }
    function good(p) { return Array.isArray(p.cols) && p.cols.length > 0 && p.cols.length <= MAX && p.cols.every(function (c) { return COLS.indexOf(c) >= 0; }) && !!WORDS[p.script] && typeof p.letter === 'string' && p.no > 0 && p.start > 0; }
    function phase(p) { if (p.phase === 'over') return 'over'; if (!good(p)) return 'lobby'; return p.phase === 'check' || (limit(p) && now() >= limit(p)) ? 'check' : 'play'; }
    function send(p) {                                                                                  /* the words go to the host once, when the round is over; again after a lost connection or a reload */
      var k = 'a' + p.no; if (!state.room.live || D.no !== p.no || !D.saw || k in state.sent || busy[k] || state.room.ask.indexOf(k) < 0) return;
      busy[k] = 1; api.send(k, p.cols.map(function (c) { return txt(obj(D.a)[c], 40).trim(); })).then(function () { }, function () { setTimeout(function () { delete busy[k]; }, 3000); });
    }
    function keyOf(p, ph) { return [ph, p.no, EDU.lang, ph === 'lobby' && !state.room.live].join(); }
    function draw() {
      if (!state || !state.me) return; var p = pub(), ph = phase(p), k = keyOf(p, ph);
      if (good(p) && (D.no !== p.no || D.code !== api.code)) { D = { code: api.code, no: p.no, a: {}, saw: false }; store.set('draft', D); }
      if (k !== key) {
        var was = key; key = k; f = null; shown = ''; document.body.classList.toggle('np-play', ph === 'play'); awake(ph === 'play');
        if (ph === 'play') {
          D.saw = true; store.set('draft', D);
          var r = roundCard({ write: true, a: p.a || 1, b: p.b || 1, cols: p.cols, own: Array.isArray(p.own) ? p.own.map(function (x) { return txt(x, 24); }) : ['', ''], secs: p.secs, script: p.script, letter: p.letter, from: p.start, now: pub, called: function () { return busy['s' + p.no] || ('s' + p.no) in state.sent; }, get: function (c) { return txt(obj(D.a)[c], 40); }, set: function (c, v) { D.a[c] = v; store.set('draft', D); },
            stop: function () { var s = 's' + p.no; busy[s] = 1; api.send(s, 1).then(function () { }, function (e) { delete busy[s]; r.look(); EDU.toast(window.EDURoomUI.errText(e)); }); } });
          out.replaceChildren(r.card); f = r.start();
        } else if (ph === 'lobby') out.replaceChildren(el('section', { class: 'card mid' }, el('p', { id: 'live-wait', style: { fontSize: '1.15rem', fontWeight: '700' }, text: state.room.live ? t('l_wait') : window.EDURoomUI.tr('ended') }), el('p', { class: 'muted mb0', text: t('tip1') })));
        else if (was && ph === 'check') { sfx(p.stop ? 'stop' : 'end'); say(t(p.stop ? 'stopped' : 'time_up')); }
        if (was !== null) window.scrollTo(0, 0);
      }
      if (ph === 'check') { send(p); result(p); }
      if (ph === 'over') { var w = Array.isArray(p.win) ? p.win.map(function (x) { return txt(x, 30); }).filter(Boolean) : [], j = JSON.stringify([w, EDU.lang]); if (j !== shown) { shown = j; out.replaceChildren(el('section', { class: 'card' }, el('div', { class: 'win', id: 'win' }, el('h2', { text: w.length ? '🏆 ' + winLine(w) : t('l_over') })))); } }
      var show = ph !== 'play' && (state.room.board || typeof state.own === 'number' || state.room.show === 'none') && ph !== 'lobby'; score.replaceChildren(show ? window.EDURoomUI.scores(state.room, state.me, state.own) : '');
    }
    /* the words of everybody as the host's page sends them, otherwise the own ones */
    function result(p) {
      var res = Array.isArray(p.res) ? p.res.filter(function (r) { return r && typeof r.n === 'string' && Array.isArray(r.w) && r.w.length === p.cols.length; }) : null, there = ('a' + p.no) in state.sent, j = JSON.stringify([p.no, res, there, p.a, EDU.lang, state.room.live]); if (j === shown) return; shown = j;
      var all = !!res && res.length > 0 && res[0].w[0].length > 1, own = Array.isArray(p.own) ? p.own.map(function (x) { return txt(x, 24); }) : ['', ''], me = state.me.name;
      var rows = (res || []).map(function (r) { var cells = r.w.map(function (x) { return { w: txt(x[0], 40), p: x[1] > 0 ? x[1] : 0, why: x[2] || '' }; }); return { name: txt(r.n, 30), cells: cells, sum: cells.reduce(function (a, x) { return a + x.p; }, 0) }; }).sort(function (a, b) { return (b.name === me) - (a.name === me); });
      if (!rows.length) rows = [{ name: me, cells: p.cols.map(function (c) { return { w: txt(obj(D.a)[c], 40).trim(), p: 0, why: '' }; }), sum: 0 }];
      out.replaceChildren(el('section', { class: 'card' }, el('div', { class: 'sc-top' }, tile(p.letter, 'small'), el('div', null, el('h2', { id: 'sc-h', text: t(p.stop ? 'stopped' : 'time_up') }), el('p', { text: t('round_of', { a: fmt(p.a || 1), b: fmt(p.b || 1) }) }))), el('p', { class: 'muted', id: 'live-sent', style: { margin: '10px 0' }, text: (there ? t('l_sent') + ' ' : '') + (state.room.live ? t('l_wait') : window.EDURoomUI.tr('ended')) }), wordBoard(rows, p.cols, own, all, null)));
    }
    live = { again: function () { key = null; shown = ''; } }; $('room').replaceChildren(place);
    live.ui = window.EDURoomUI.player(place, { alone: true, slug: SLUG, title: function () { return t('app_title'); }, onState: function (x, a, box) { state = x; api = a; if (!box.contains(out)) { box.replaceChildren(out, score); key = null; } draw(); } });
    tick = function () { if (!state || !state.me) return; var p = pub(); if (keyOf(p, phase(p)) !== key) draw(); else { if (f) f(); if (phase(p) === 'check') send(p); } };
  }

  function goLive(on) {
    var guest = EDULive.code(); if (live && live.ui) live.ui.stop(); live = null; tick = null; awake(false);
    if (!guest) { H.on = !!on; keep(); } if (!on) { roomShow(false); $('room').replaceChildren(); render(true); return; }
    roomShow(true, guest); window.scrollTo(0, 0); EDULive.open($('room'), function () { if (guest) livePlayer(); else if (H.on) liveHost(); }, guest ? null : function () { goLive(false); }, 'tb_h');
  }
  window.addEventListener('hashchange', function () { if (EDULive.code()) location.reload(); });

  $('tip-l').hidden = !EDULive.on;
  EDU.onLang(function () { drawSettings(); drawSheets(); if (live) { if (live.again) live.again(); } else render(); });
  drawSettings(); drawSheets(); if (EDULive.code() || (H.on && EDULive.on)) goLive(true); else render();
  window.__appTest = { state: function () { return G; }, letter: function (l) { forced = l; }, prefs: function () { return P; }, host: function () { return H; }, words: WORDS, takes: takes };
})();
