/* Team Race (apps/team-race): the pages. The host makes a link (#r=...), every player's device works out the same questions from the
   seed in it (engine.js), and results come back as one line of text in the call chat. Nothing is sent anywhere.
   Live (shared/live.js, only after "Play live" or on a link with #room=<code>): the host starts the race for everybody, each phone sends the number of
   right answers after each round, and the host decides who sees the scores. */
(function () {
  'use strict';
  var R = window.RACE, store = EDU.store('team-race'), t = EDU.t, el = EDU.el, fmt = function (n) { return EDU.fmt(n); };
  var view = document.getElementById('view'), $ = function (id) { return document.getElementById(id); };
  var ICONS = ['🐯', '🦅', '🐬', '🐧', '🚀', '🐴'], MEDAL = ['🥇', '🥈', '🥉'], now = function () { return live ? window.EDUCloud.now() : Date.now(); }, live = null;
  EDU.init({ slug: 'team-race', title: 'app_title', waKey: 'wa_game' });

  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function emo(s) { return el('span', { class: 'em', 'aria-hidden': 'true', text: s }); }
  function num(s) { return el('span', { class: 'num no-i18n', text: s }); }
  function btn(cls, text, fn, more) { return el('button', Object.assign({ class: 'btn ' + cls, type: 'button', text: text, onclick: fn }, more || {})); }
  function teamName(g, i) { return g.teams[i] || t('team_' + i); }
  function teamTag(g, i) { return el('span', { class: g.teams[i] ? 'no-i18n' : '' }, emo(ICONS[i]), ' ' + teamName(g, i)); }
  function clockText(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function seg(label, list, value, set, id) {
    var box = el('div', { class: 'seg', role: 'group', 'aria-label': label, id: id });
    list.forEach(function (x) {
      box.append(el('button', { type: 'button', text: x[1], dataset: { v: String(x[0]) }, 'aria-pressed': String(x[0] === value), onclick: function () {
        Array.prototype.forEach.call(box.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(x[0]))); }); set(x[0]);
      } }));
    });
    return box;
  }
  function group(title) { return el('fieldset', null, el('legend', { text: title }), Array.prototype.slice.call(arguments, 1)); }

  /* ================= pictures ================= */
  function poly(n) { var p = []; for (var i = 0; i < n; i++) { var a = Math.PI * 2 * i / n - Math.PI / 2; p.push((20 + 17 * Math.cos(a)).toFixed(1) + ',' + (20 + 17 * Math.sin(a)).toFixed(1)); } return '<polygon points="' + p.join(' ') + '"/>'; }
  function dots(list) { return '<rect x="3" y="3" width="34" height="34" rx="7" fill="none" stroke="currentColor" stroke-width="3"/>' + list.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4"/>'; }).join(''); }
  var HOOK = '<path d="M13 5v23a4 4 0 0 0 4 4h14" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>', FLAG = '<path d="M9 4v33" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M11 5l22 8-22 9z"/>';
  var ART = {
    circle: ['--c7', '<circle cx="20" cy="20" r="16"/>'], square: ['--c2', '<rect x="5" y="5" width="30" height="30" rx="2"/>'], tri0: ['--c4', '<polygon points="20,4 37,35 3,35"/>'], tri180: ['--c4', '<polygon points="20,36 37,5 3,5"/>'],
    star: ['--c6', '<polygon points="20,2 25.3,13.6 38,15 28.6,23.6 31.2,36 20,29.7 8.8,36 11.4,23.6 2,15 14.7,13.6"/>'], diamond: ['--c5', '<polygon points="20,2 33,20 20,38 7,20"/>'], cross: ['--c3', '<path d="M14 4h12v10h10v12H26v10H14V26H4V14h10z"/>'],
    heart: ['--danger', '<path d="M20 36C6 26 3 19 3 13.500 3 8 7 5 11 5c4 0 7 2 9 6 2-4 5-6 9-6 4 0 8 3 8 8.500C37 19 34 26 20 36z"/>'], poly5: ['--c1', poly(5)], poly6: ['--c1', poly(6)],
    dots3: ['--text', dots([[11, 29], [20, 20], [29, 11]])], dots4: ['--text', dots([[12, 12], [28, 12], [12, 28], [28, 28]])], dots5: ['--text', dots([[12, 12], [28, 12], [20, 20], [12, 28], [28, 28]])],
    hook: ['--c1', HOOK], hookm: ['--c1', '<g transform="matrix(-1 0 0 1 40 0)">' + HOOK + '</g>'], flag: ['--c2', FLAG], flagm: ['--c2', '<g transform="matrix(-1 0 0 1 40 0)">' + FLAG + '</g>'],
    ring: ['--c3', '<circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" stroke-width="6"/>'], gap: ['--c3', '<path d="M27.500 8A14 14 0 1 0 33.700 17" fill="none" stroke="currentColor" stroke-width="6"/>']
  };
  function sym(s) {
    if (s.slice(0, 2) === 'e:') return el('span', { class: 'em no-i18n', text: s.slice(2) });
    var id = s.slice(2), m = /^(arrow|half)(\d+)$/.exec(id), art = ART[id];
    if (m) art = [m[1] === 'arrow' ? '--c1' : '--c3', '<g transform="rotate(' + m[2] + ' 20 20)">' + (m[1] === 'arrow' ? '<path d="M20 2l14 16h-9v20h-10V18H6z"/>' : '<circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" stroke-width="3"/><path d="M20 5a15 15 0 0 1 0 30z"/>') + '</g>'];
    return el('span', { html: '<svg viewBox="0 0 40 40" aria-hidden="true" fill="currentColor" style="color:var(' + art[0] + ')">' + art[1] + '</svg>' });
  }
  function blocks(c) {
    var w = 0, h = 0; c.forEach(function (p) { w = Math.max(w, p[0] + 1); h = Math.max(h, p[1] + 1); });
    var s = Math.max(w, h, 4), dx = (s - w) / 2, dy = (s - h) / 2;
    return el('span', { html: '<svg viewBox="-.1 -.1 ' + (s + .2) + ' ' + (s + .2) + '" aria-hidden="true" fill="var(--c1)" stroke="var(--surface)" stroke-width=".08">' + c.map(function (p) { return '<rect x="' + (p[0] + dx) + '" y="' + (p[1] + dy) + '" width="1" height="1" rx=".12"/>'; }).join('') + '</svg>' });
  }

  /* ================= one question on the screen =================
     onPick(right) is called at the tap, onNext() when the next question may come. Returns a function that stops it. */
  var byKeys = false;
  document.addEventListener('keydown', function () { byKeys = true; }, true); document.addEventListener('pointerdown', function () { byKeys = false; }, true);
  function show(box, q, onPick, onNext) {
    var dead = false, busy = false, timers = [], area = el('div', { class: 'q k' + q.k, dir: 'ltr' }), slow = el('p', { class: 'slow', 'aria-live': 'polite' }), buttons = [];
    function later(ms, fn) { timers.push(setTimeout(function () { if (!dead) fn(); }, ms)); }
    function lock(ms, fn) { busy = true; area.classList.add('wait-on'); slow.textContent = t('slow'); later(ms, function () { busy = false; area.classList.remove('wait-on'); slow.textContent = ''; fn(); }); }
    function choice(node, i) {
      var b = el('button', { type: 'button', dataset: { i: String(i) }, 'aria-label': node.nodeType ? String(i + 1) : null, onclick: function () { pick(i, b); } }, node); buttons[i] = b; return b;
    }
    function pick(i, b) {
      if (dead || busy) return;
      var right = i === q.a; buttons[q.a].classList.add('yes'); onPick(right);
      if (right) { busy = true; later(260, onNext); } else { b.classList.add('bad-pick'); lock(q.k === 6 ? 2500 : 2000, onNext); }
    }
    function grid(cols, size) { return el('div', { class: 'grid-q no-i18n', style: { gridTemplateColumns: 'repeat(' + cols + ', minmax(0, 1fr))', maxWidth: size + 'px' } }); }
    var say = el('p', { class: 'say', text: t('k' + q.k + '_h') }), g;

    if (q.k === 0) {
      g = grid(q.cols, q.cols * 84); g.style.fontSize = ['3.1rem', '2.5rem', '2rem'][q.cols - 3];
      q.cells.forEach(function (c, i) { g.append(choice(sym(c), i)); }); area.append(g);
    } else if (q.k === 1) {
      g = grid(q.cols, 420); g.classList.add('plain'); g.style.fontSize = ['2.4rem', '2rem', '1.7rem'][q.cols - 4];
      q.cells.forEach(function (c) { g.append(sym(c)); });
      area.append(el('div', { class: 'ask no-i18n', style: { margin: '0 0 8px', fontSize: '2.200rem' } }, sym(q.target), ' = ?'), g);
    } else if (q.k === 2) area.append(el('div', { class: 'ask num', text: q.text + ' = ?' }));
    else if (q.k === 3) {
      g = el('div', { class: 'row-q no-i18n' }); var pics = typeof q.seq[0] !== 'number';                    /* small numbers show which way to read, in every language */
      q.seq.concat('?').forEach(function (s, i) { g.append(el('span', { class: s === '?' ? 'hole' : '' }, s === '?' || !pics ? String(s) : sym(s), pics ? el('small', { text: String(i + 1) }) : null)); }); area.append(g);
    }
    if (q.k === 1 || q.k === 2 || q.k === 3) {
      g = el('div', { class: 'opts no-i18n' + (q.k === 3 && typeof q.opts[0] !== 'number' ? '' : ' nums') });
      q.opts.forEach(function (o, i) { g.append(choice(typeof o === 'number' ? String(o) : sym(o), i)); }); area.append(g);
    }
    if (q.k === 4) {
      var row = el('div', { class: 'row-q no-i18n' }), at = 0, opened = false;
      var fill = function (n) { row.replaceChildren.apply(row, q.row.map(function (s, i) { return el('span', { class: i < n ? '' : 'hole' }, i < n ? sym(s) : ' ', el('small', { text: String(i + 1) })); })); };
      fill(q.row.length); area.append(row); say.textContent = t('look');
      later(q.ms, function () {
        opened = true; say.textContent = t('k4_go'); fill(0); g = el('div', { class: 'opts no-i18n' });
        q.opts.forEach(function (o, i) {
          var b = el('button', { type: 'button', dataset: { i: String(i) }, 'aria-label': String(i + 1), onclick: function () {
            if (dead || busy || !opened || b.disabled) return;
            if (i !== q.a[at]) { b.classList.add('bad-pick'); fill(q.row.length); onPick(false); lock(1800, onNext); return; }
            at++; b.disabled = true; b.classList.add('used'); fill(at);
            if (at === q.a.length) { busy = true; onPick(true); later(300, onNext); }
          } }, sym(o)); buttons[i] = b; g.append(b);
        }); area.append(g); if (byKeys) buttons[0].focus();
      });
    } else if (q.k === 5) {
      var step = 0; g = grid(q.cols, q.cols * 92); g.style.fontSize = '1.7rem'; g.style.fontWeight = '800';
      q.nums.forEach(function (n, i) {
        var b = el('button', { type: 'button', dataset: { i: String(i) }, text: String(n), onclick: function () {
          if (dead || busy || b.dataset.ok) return;
          if (i !== q.a[step]) { b.classList.add('bad-pick'); lock(1200, function () { b.classList.remove('bad-pick'); }); return; }
          step++; b.dataset.ok = '1'; b.classList.add('used', 'yes');
          if (step === q.a.length) { busy = true; onPick(true); later(260, onNext); }
        } }); buttons[i] = b; g.append(b);
      }); area.append(g);
    } else if (q.k === 6) {
      var side = function (list) {
        if (q.mode === 'sum') return el('span', { class: 'v', text: list.join(' + ') });
        if (q.mode === 'scale') return el('span', { class: 'pans' }, el('span', { class: 'kg' }, list.map(function (n) { return el('span', { text: String(n) }); })), el('span', { class: 'pan' }));
        var d = el('span', { class: 'dots' }); list.forEach(function (c) { d.append(el('i', { style: { gridColumn: String(c % 5 + 1), gridRow: String(Math.floor(c / 5) + 1) } })); }); return d;
      };
      g = el('div', { class: 'ab no-i18n' });
      [['A', q.A], ['=', null], ['B', q.B]].forEach(function (x, i) {
        var b = el('button', { type: 'button', class: x[1] ? '' : 'eq', dataset: { i: String(i) }, 'aria-label': x[0], onclick: function () { pick(i, b); } }, x[1] ? [side(x[1]), el('span', { class: 'lt', text: x[0] })] : '='); buttons[i] = b; g.append(b);
      }); area.append(g);
    } else if (q.k === 7) {
      area.append(el('div', { class: 'ref' }, blocks(q.ref))); g = el('div', { class: 'shapes' });
      q.opts.forEach(function (o, i) { var b = choice(blocks(o), i); b.classList.add('shape'); g.append(b); }); area.append(g);
    }
    /* keyboard: 1 to 4 choose an answer, A = B for the sides, arrows move in a grid */
    function keys(e) {
      if (dead || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      var i = -1, k = e.key.toLowerCase();
      if (q.k === 6) i = 'a=b'.indexOf(k); else if (q.k !== 0 && q.k !== 4 && q.k !== 5) i = '1234'.indexOf(k);
      if (i >= 0 && k.length === 1 && buttons[i]) { e.preventDefault(); buttons[i].click(); return; }
      var cur = buttons.indexOf(document.activeElement), cols = q.k === 0 || q.k === 5 ? q.cols : q.k === 4 ? 4 : 1, d = { arrowright: 1, arrowleft: -1, arrowdown: cols, arrowup: -cols }[k];
      if (d && buttons.length) { e.preventDefault(); var to = cur < 0 ? 0 : cur + d; if (buttons[to]) buttons[to].focus(); }
    }
    document.addEventListener('keydown', keys);
    box.replaceChildren(say, area, slow); if (byKeys && buttons[0]) buttons[0].focus();
    return function () { dead = true; timers.forEach(clearTimeout); document.removeEventListener('keydown', keys); };
  }

  var stopShow = null, tick = null, tryNo = 0;
  function halt() { if (stopShow) stopShow(); stopShow = null; tick = null; }
  setInterval(function () { if (tick) tick(); }, 100);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && tick) tick(); });

  /* a question to try, never one of the race */
  function practise(g) {
    var box = el('div'), stop = null, close, note = el('p', { class: 'mid', style: { marginTop: '10px' }, 'aria-live': 'polite' }), again = btn('btn-primary btn-lg w100', t('try_more'), one, { id: 'try-more', hidden: true });
    function one() { if (stop) stop(); note.textContent = ''; again.hidden = true; var ok = false; stop = show(box, R.tryOut(g, tryNo++), function (r) { ok = r; }, function () { note.textContent = ok ? '✓ ' + t('correct') : '✕ ' + t('wrong'); again.hidden = false; if (byKeys) again.focus(); }); }
    close = EDU.modal(el('div', { class: 'tr', id: 'try-box' }, el('p', { class: 'muted small', text: t('try_note') }), box, note, again), { title: t('try_h'), onClose: function () { if (stop) stop(); } });
    one(); return close;
  }
  var shut = null; function openTry(g) { shut = practise(g); }

  /* ================= the host ================= */
  var s0 = obj(store.get('host', null)), set0 = obj(s0.set), H = { set: { n: R.ROUNDS.indexOf(set0.n) >= 0 ? set0.n : 5, lv: [0, 1, 2].indexOf(set0.lv) >= 0 ? set0.lv : 1, mask: set0.mask > 0 && set0.mask < 256 ? set0.mask | 0 : 255, tn: set0.tn >= 2 && set0.tn <= 6 ? set0.tn | 0 : 3, solo: set0.solo === true, names: [0, 1, 2, 3, 4, 5].map(function (i) { return R.clean((set0.names || [])[i], 20); }), at: [0, 2, 5].indexOf(set0.at) >= 0 ? set0.at : 0 },
    races: [], live: s0.page === 'live', chat: typeof s0.chat === 'string' ? s0.chat.slice(0, 400000) : '', by: ['avg', 'sum', 'three'].indexOf(s0.by) >= 0 ? s0.by : 'avg', all: s0.all === true, page: s0.page === 'race' ? 'race' : 'set' };
  (Array.isArray(s0.races) ? s0.races : []).slice(0, 40).forEach(function (r) {
    r = obj(r); var g = R.fromLink(String(r.g || '')); if (!g) return;
    H.races.push({ g: g, go: Number(r.go) || 0, over: obj(r.over), got: (Array.isArray(r.got) ? r.got : []).slice(0, 1000).map(function (x) { var e = Array.isArray(x) ? R.readCode(g, x[0], x[1]) : null; if (e) { e.name = R.clean(x[1], 24) || '?'; e.seed = g.seed; } return e; }).filter(Boolean) });
  });
  H.liveRaces = (Array.isArray(s0.liveRaces) ? s0.liveRaces : []).slice(0, 40).map(obj).filter(function (r) { return R.fromLink(String(r.g || '')); });
  if (!H.races.length) H.page = 'set';
  function save() { store.set('host', { set: H.set, liveRaces: H.liveRaces, chat: H.chat.slice(0, 200000), by: H.by, all: H.all, page: H.live ? 'live' : H.page, races: H.races.map(function (r) { return { g: R.toLink(r.g), go: r.go, over: r.over, got: r.got.map(function (e) { return [e.code, e.name]; }) }; }) }); }
  function last() { return H.races[H.races.length - 1]; }
  function link(g) { return EDU.shareUrl('en') + '#r=' + R.toLink(g); }   /* the address without a language: it opens in the language of each phone */
  function minutes(n) { return Math.ceil(n * (R.PLAY + R.BREAK) / 60000) + 3; }

  function kindBoxes(then) {
    var s = H.set; return el('div', { class: 'kinds' }, R.KINDS.map(function (k, i) {
      return el('label', null, el('input', { type: 'checkbox', checked: s.mask & (1 << i) ? true : null, dataset: { kind: String(i) }, onchange: function (e) { s.mask = e.target.checked ? s.mask | (1 << i) : s.mask & ~(1 << i); if (s.mask) save(); then(); } }), emo(k.icon), el('span', { text: t('k' + i + '_n') }));
    }));
  }
  function newSeed(used) { var seed; do { seed = window.crypto && crypto.getRandomValues ? crypto.getRandomValues(new Uint32Array(1))[0] : Math.floor(Math.random() * 4294967296); } while (used.some(function (g) { return R.raceId(g.seed) === R.raceId(seed); })); return seed; }

  var setOpen = false;
  /* "How do you want to play?" (shared/play.js): without a live room there is one way */
  var PLAY = EDUPlay({ ways: [{ id: 'own', n: [2, 100], pick: function () { } }, { id: 'live', dom: 'live', pick: function () { H.live = true; save(); render(true); } }], now: function () { return 'own'; } });
  function setPage() {
    var s = H.set, going = H.races.length > 0, old = going ? last().g : null;
    var facts = el('ul', { class: 'facts' }, el('li', { id: 'f-min' }));
    function mins() { facts.children[0].textContent = '⏱ ' + t('f_min', { n: fmt(minutes(s.n)) }); } mins();
    var err = el('p', { class: 'err', role: 'alert' });
    var hero = el('section', { class: 'card hero' }, PLAY.el, el('div', { class: 'strip em', 'aria-hidden': 'true' }, ['🍎', '7+8', '🔺', '🎁', '🔢', '🔄'].map(function (x) { return el('span', { style: x === '7+8' ? { fontSize: '1.2rem', fontWeight: '800', fontFamily: 'var(--font)' } : {}, text: x }); })),
      facts, btn('btn-primary btn-lg', going ? t('make_n', { n: fmt(H.races.length + 1) }) : t('make'), make, { id: 'make' }), err, el('p', { class: 'muted', text: t('make_p') }),
      btn('', t('try_one'), function () { openTry({ seed: 1, n: 8, lv: s.lv, mask: s.mask || 255, teams: [] }); }, { id: 'sample' }),

      going ? btn('', t('back_race', { n: fmt(H.races.length) }), function () { H.page = 'race'; save(); render(true); }, { id: 'back-race' }) : null);
    var names = el('div', { class: 'names' });
    function drawNames() {
      names.replaceChildren.apply(names, s.solo ? [] : H.set.names.slice(0, s.tn).map(function (n, i) {
        return el('label', null, emo(ICONS[i]), el('input', { type: 'text', class: 'no-i18n', maxlength: 20, value: n, placeholder: t('team_' + i), 'aria-label': t('name_of_team', { n: fmt(i + 1) }), dataset: { team: String(i) }, autocomplete: 'off', oninput: function (e) { s.names[i] = R.clean(e.target.value, 20); save(); } }));
      }));
      var c = $('tn'); if (c) c.hidden = s.solo;
    }
    drawNames();
    var teamPart = going ? group(t('who_l'), el('p', { class: 'mb0', id: 'locked' }, old.teams.length ? old.teams.map(function (_, i) { return [i ? ' · ' : '', teamTag(old, i)]; }) : t('who_s')), el('p', { class: 'muted small', style: { margin: '6px 0 0' }, text: t('team_same') }))
      : group(t('who_l'), seg(t('who_l'), [[0, t('who_t')], [1, t('who_s')]], s.solo ? 1 : 0, function (v) { s.solo = !!v; drawNames(); save(); }, 'solo'),
        el('div', { id: 'tn', hidden: s.solo, style: { marginTop: '10px' } }, seg(t('team_count'), [2, 3, 4, 5, 6].map(function (n) { return [n, fmt(n)]; }), s.tn, function (v) { s.tn = v; drawNames(); save(); }, 'team-n')), names);
    var kinds = kindBoxes(function () { err.textContent = ''; });
    var wide = matchMedia('(min-width: 900px)').matches;   /* on a phone the settings are one tap away, below the button that starts */
    var settings = el('details', { class: 'card set', id: 'settings', ontoggle: function (e) { if (!wide) setOpen = e.target.open; } }, el('summary', { text: t('settings') }), teamPart,
      group(t('len_l'), seg(t('len_l'), R.ROUNDS.map(function (n) { return [n, fmt(n)]; }), s.n, function (v) { s.n = v; mins(); save(); }, 'len')),
      group(t('lev_l'), seg(t('lev_l'), [0, 1, 2].map(function (n) { return [n, t('lev_' + n)]; }), s.lv, function (v) { s.lv = v; save(); }, 'lev')),
      group(t('start_l'), seg(t('start_l'), [[0, t('st_go')], [2, t('st_in', { n: fmt(2) })], [5, t('st_in', { n: fmt(5) })]], s.at, function (v) { s.at = v; note.hidden = !v; save(); }, 'at')), group(t('kinds_l'), kinds));
    var note = el('p', { class: 'muted small', style: { margin: '6px 0 0' }, hidden: !s.at, text: t('clock_note') }); settings.children[4].append(note);
    function make() {
      if (!s.mask) { err.textContent = t('kinds_need'); return; }
      var g = { seed: newSeed(H.races.map(function (r) { return r.g; })), n: s.n, lv: s.lv, mask: s.mask, teams: going ? old.teams.slice() : s.solo ? [] : s.names.slice(0, s.tn), at: s.at ? Math.floor(now() / 1000) + s.at * 60 : 0, no: H.races.length + 1 };
      H.races.push({ g: g, go: g.at * 1000, over: {}, got: [] }); H.chat = ''; H.all = false; H.page = 'race'; save(); render(true);
    }
    settings.open = wide || setOpen;
    view.replaceChildren(el('div', { class: 'two' }, hero, settings));
  }

  function racePage() {
    var r = last(), g = r.g, url = link(g), box = el('div', { class: 'two board-on' });
    var linkCard = el('section', { class: 'card' }, el('h2', { text: '1. ' + t('link_h') }), el('code', { class: 'link panel no-i18n', id: 'link', text: url }),
      btn('btn-primary btn-lg w100', t('copy_msg'), function () { EDU.copy(t(g.teams.length ? 'invite' : 'invite_solo', { url: url })); }, { id: 'copy-msg' }),
      el('div', { class: 'acts' }, btn('', t('copy_link'), function () { EDU.copy(url); }), btn('', t('qr_b'), function () { qr(url); }, { id: 'qr' }), el('a', { class: 'btn', id: 'play-too', href: '#r=' + R.toLink(g), target: '_blank', rel: 'noopener', text: t('play_too') })));
    var clock = el('div', { class: 'clock', id: 'clock', 'aria-live': 'off' });
    var goCard = el('section', { class: 'card' }, el('h2', { text: '2. ' + t(g.at ? 'go_h_at' : 'go_h') }), el('p', { text: t(g.at ? 'auto_p' : 'go_p') }), clock, el('p', { class: 'muted small mb0', text: t('go_note') + (g.at ? ' ' + t('clock_note') : '') }));
    var shown = '';
    function drawClock() {
      var p = r.go ? R.phase(g.n, r.go, now()) : { p: 'off' }, k = p.p + (p.r === undefined ? '' : p.r);
      if (k !== shown) {
        shown = k;
        if (p.p === 'off') clock.replaceChildren(btn('btn-accent btn-lg w100', t('go_b'), function () { r.go = now(); save(); drawClock(); }, { id: 'host-go' }));
        else if (p.p === 'done') clock.replaceChildren(el('p', { text: '🏁 ' + t('race_over') }), g.at ? '' : btn('btn-sm', t('go_again'), function () { r.go = 0; save(); drawClock(); }, { id: 'go-again' }));
        else { var kind = p.p === 'wait' ? -1 : R.plan(g)[p.r]; clock.replaceChildren(el('p', { text: p.p === 'wait' ? t('starts_in') : t('round_of', { a: fmt(p.r + 1), b: fmt(g.n) }) + (p.p === 'ready' ? ', ' + t('get_ready') : '') }), el('div', { class: 'big-number num no-i18n' }), kind < 0 ? '' : el('p', null, emo(R.KINDS[kind].icon), ' ' + t('k' + kind + '_n'))); }
      }
      var b = clock.querySelector('.big-number'); if (b) b.textContent = p.p === 'wait' ? clockText(p.left) : String(Math.ceil(p.left / 1000));
    }
    var chat = el('textarea', { id: 'chat', class: 'no-i18n', spellcheck: 'false', 'aria-label': t('paste_h'), placeholder: t('paste_ph') }), told = el('div', { id: 'told', 'aria-live': 'polite' }), wait = 0; chat.value = H.chat;
    chat.addEventListener('input', function () { clearTimeout(wait); wait = setTimeout(function () { H.chat = chat.value; read(); }, 200); });
    var paste = el('section', { class: 'card' }, el('h2', { text: '3. ' + t('paste_h') }), el('p', { text: t('paste_p') }), chat, told, el('p', { class: 'muted small', style: { margin: '10px 0 0' }, text: t('check_note') }));
    var board = el('section', { class: 'card', id: 'board' });
    function read() {
      var out = R.merge(H.races, R.readChat(H.chat, H.races.map(function (x) { return x.g; }))); save();
      told.replaceChildren(el('p', { class: 'callout success', style: { margin: '10px 0 0' }, id: 'found', text: '✓ ' + t('found', { n: fmt(r.got.length) }) + (out.again ? ' · ' + t('again_n', { n: fmt(out.again) }) : '') }));
      if (!H.chat.trim() && !r.got.length) told.replaceChildren();
      if (out.bad.length) told.append(el('details', { open: out.bad.length < 6 ? true : null, style: { marginTop: '10px' } }, el('summary', { text: t('not_n', { n: fmt(out.bad.length) }) }), el('ul', { class: 'no', id: 'bad' }, out.bad.slice(0, 200).map(function (b) {
        return el('li', null, el('code', { class: 'no-i18n', dir: 'auto', text: b.line.slice(0, 160) }), el('div', { class: 'row' }, el('span', { class: 'why small', text: t('why_' + b.why) }), b.id ? btn('btn-sm', t('count_it'), function () { var x = H.races.filter(function (y) { return y.g.seed === b.seed; })[0]; x.over[b.id] = 'in'; read(); }) : null));
      }))));
      drawBoard(board, r, read);
    }
    var foot = el('div', { class: 'acts' }, btn('btn-primary', '➜ ' + t('next_race'), function () { H.page = 'set'; save(); render(true); }, { id: 'next-race' }), btn('btn-danger', t('new_series'), function () { if (!confirm(t('new_series_q'))) return; H.races = []; H.chat = ''; H.all = false; H.page = 'set'; save(); render(true); }, { id: 'new-series' }));
    box.append(el('div', { class: 'stack' }, el('h2', { style: { margin: 0 }, text: t('race_n', { n: fmt(g.no) }) }), linkCard, goCard, paste), el('div', { class: 'stack' }, board, foot));
    view.replaceChildren(box); drawClock(); tick = drawClock; read();
  }
  function qr(url) {
    var q = window.QRGen && QRGen.encode(url, 'L', {}); if (!q || !q.ok) return;
    var c = el('canvas', { class: 'qr', width: (q.size + 8) * 8, height: (q.size + 8) * 8, role: 'img', 'aria-label': t('qr_b') }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
    q.modules.forEach(function (row, y) { row.forEach(function (on, i) { if (on) x.fillRect((i + 4) * 8, (y + 4) * 8, 8, 8); }); });
    EDU.modal(el('div', { class: 'mid' }, c, el('p', { class: 'mb0', text: t('qr_p') })), { title: t('race_n', { n: fmt(last().g.no) }) });
  }

  /* what the ranking shows: teams, or people when everyone plays for themselves */
  function result(r) {
    var g = r.g, list = H.all ? H.races : [r], solo = !g.teams.length, folk = R.people(list), rows;
    if (solo) rows = folk.map(function (p) { return { rank: p.rank, icon: '', name: p.name, own: true, score: p.total, sub: '' }; });
    else rows = R.teams(list, g.teams.length, H.by).map(function (x) { return { rank: x.rank || 0, icon: ICONS[x.team], name: teamName(g, x.team), own: !!g.teams[x.team], score: x.score, sub: t('people_n', { n: fmt(x.people) }), empty: !x.played }; });
    return { rows: rows, folk: folk, solo: solo, title: H.all ? t('all_races') : t('race_n', { n: fmt(g.no) }), best: H.all ? [] : R.bestPerRound(r).filter(function (b) { return b.top; }) };
  }
  function some(names, n) { var out = []; names.slice(0, n).forEach(function (x, i) { out.push(i ? ', ' : '', el('bdi', { text: x })); }); return out.concat(names.length > n ? ' ' + t('and_more', { n: fmt(names.length - n) }) : ''); }
  function drawBoard(box, r, again) {
    var x = result(r), full = x.rows.filter(function (y) { return !y.empty; }), max = full.length ? full[0].score : 0, redo = function () { save(); drawBoard(box, r, again); };
    var kids = [el('div', { class: 'top' }, el('h2', { text: t('result') + ': ' + x.title }), btn('btn-sm', '⛶ ' + t('fullscreen'), function () { EDU.fullscreen(box); }, { id: 'full' }))];
    if (H.races.length > 1) kids.push(el('div', { class: 'hide-full', style: { marginBottom: '10px' } }, seg(t('result'), [[0, t('this_race')], [1, t('all_races')]], H.all ? 1 : 0, function (v) { H.all = !!v; redo(); }, 'all')));
    if (!x.solo) kids.push(el('div', { class: 'hide-full' }, seg(t('by_l'), [['avg', t('by_avg')], ['sum', t('by_sum')], ['three', t('by_three')]], H.by, function (v) { H.by = v; redo(); }, 'by')), el('p', { class: 'muted small', style: { margin: '8px 0 12px' }, text: t('by_' + H.by + '_p') }));
    if (!x.folk.length) { kids.push(el('p', { class: 'callout', id: 'empty', text: t('none_yet') })); box.replaceChildren.apply(box, kids); return; }
    var pod = full.slice(0, 3), stage = el('div', { class: 'podium', id: 'podium' });
    if (pod.length < 3) stage.classList.add('duo'); (pod.length < 3 ? pod.length < 2 ? [0] : [1, 0] : [1, 0, 2]).forEach(function (i) { var p = pod[i]; stage.append(p ? el('div', null, el('div', { class: 'who' + (p.own ? ' no-i18n' : '') }, p.icon ? emo(p.icon) : '', p.name), el('div', { class: 'step s' + Math.min(3, p.rank) }, el('small', { class: 'em', text: MEDAL[p.rank - 1] }), num(fmt(p.score)))) : el('div')); });
    kids.push(stage);
    var row = function (y) { return el('li', null, el('span', { class: 'pl num', text: y.empty ? '' : fmt(y.rank) }), el('b', { class: y.own ? 'no-i18n' : '' }, y.icon ? [emo(y.icon), ' '] : '', y.name), el('span', { class: 'sc num no-i18n', text: y.empty ? '' : fmt(y.score) }), y.empty ? '' : el('span', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: { width: (max ? Math.max(2, y.score / max * 100) : 0) + '%' } })), y.sub ? el('span', { class: 'sub', text: y.sub }) : ''); };
    kids.push(el('ol', { class: 'ranks', id: 'ranks' }, x.rows.slice(0, x.solo ? 10 : 6).map(row)));
    if (!x.solo) kids.push(el('section', null, el('h3', { text: '⭐ ' + t('top_h') }), el('ol', { class: 'ranks', id: 'top' }, x.folk.slice(0, 3).map(function (p) { return el('li', null, el('span', { class: 'pl num', text: fmt(p.rank) }), el('span', null, el('b', { class: 'no-i18n' }, el('bdi', { text: p.name })), ' ', el('span', { class: 'muted small' }, teamTag(r.g, p.team))), el('span', { class: 'sc num no-i18n', text: fmt(p.total) })); }))));
    if (x.best.length) kids.push(el('section', null, el('h3', { text: t('best_h') }), el('div', { class: 'best', id: 'best' }, x.best.map(function (b) { return el('div', null, el('small', null, emo(R.KINDS[b.kind].icon), ' ' + t('k' + b.kind + '_n')), el('b', { class: 'no-i18n' }, some(b.names, 3)), ' ', num(fmt(b.top))); }))));
    if (!H.all) kids.push(el('details', { class: 'hide-full', id: 'everyone' }, el('summary', { text: t('all_h', { n: fmt(x.folk.length) }) }), el('ol', { class: 'ranks' }, r.got.slice().sort(function (a, b) { return b.total - a.total; }).map(function (e) {
      return el('li', null, btn('btn-sm out', '✕', function () { r.got = r.got.filter(function (y) { return y !== e; }); var id = e.code + R.nameKey(e.name); r.over[id] = 'out'; again(); }, { 'aria-label': t('take_out', { name: e.name }), title: t('take_out', { name: e.name }) }), el('span', null, el('b', { class: 'no-i18n' }, el('bdi', { text: e.name })), ' ', e.team === null ? '' : el('span', { class: 'muted small' }, teamTag(r.g, e.team))), el('span', { class: 'sc num no-i18n', text: fmt(e.total) }));
    }))));
    kids.push(el('div', { class: 'acts hide-full' }, btn('', '📋 ' + t('copy_res'), function () { EDU.copy(asText(x)); }, { id: 'copy-res' }), btn('', '🖼️ ' + t('save_pic'), function () { picture(x, function (c) { EDU.downloadCanvas(c, 'team-race.png'); }); }, { id: 'save-pic' }), btn('', '📊 ' + t('save_csv'), function () { EDU.download('team-race.csv', table(r), 'text/csv'); }, { id: 'save-csv' })));
    box.replaceChildren.apply(box, kids);
  }
  function asText(x) {
    var out = [t('app_title') + ', ' + x.title]; x.rows.filter(function (y) { return !y.empty; }).slice(0, 10).forEach(function (y) { out.push(y.rank + '. ' + (y.icon ? y.icon + ' ' : '') + y.name + ': ' + fmt(y.score)); });
    if (!x.solo) { out.push('', '⭐ ' + t('top_h')); x.folk.slice(0, 3).forEach(function (p) { out.push(p.rank + '. ' + p.name + ': ' + fmt(p.total)); }); }
    return out.join('\n');
  }
  function table(r) {
    var g = r.g, list = H.all ? H.races : [r], most = Math.max.apply(null, list.map(function (y) { return y.g.n; })), head = [t('col_race'), t('col_name'), t('col_team'), t('col_pts')], rows = [];
    for (var i = 1; i <= most; i++) head.push(t('col_round', { n: i }));
    var safe = function (s) { return /^[=+\-@\t]/.test(s) ? "'" + s : s; };
    list.forEach(function (y) { y.got.slice().sort(function (a, b) { return b.total - a.total; }).forEach(function (e) { rows.push([y.g.no, safe(e.name), e.team === null ? '' : safe(teamName(g, e.team)), e.total].concat(e.pts)); }); });
    return EDU.csv.stringify([head].concat(rows));
  }
  function picture(x, done) {
    var rows = x.rows.filter(function (y) { return !y.empty; }).slice(0, 8), W = 1200, H2 = 210 + rows.length * 84 + (x.solo ? 0 : 150) + 60, c = el('canvas', { width: W, height: H2 }), k = c.getContext('2d'), rtl = document.documentElement.dir === 'rtl', font = getComputedStyle(document.body).fontFamily;
    var X = function (v) { return rtl ? W - v : v; }, start = rtl ? 'right' : 'left', end = rtl ? 'left' : 'right', max = rows[0].score || 1;
    function put(s, px, y, size, weight, colour, align, room) { k.font = weight + ' ' + size + 'px ' + font; k.fillStyle = colour; k.textAlign = align; k.direction = rtl ? 'rtl' : 'ltr'; k.textBaseline = 'middle'; var u = String(s); if (room) while (u.length > 2 && k.measureText(u).width > room) u = u.slice(0, -2) + '…'; k.fillText(u, X(px), y); }
    k.fillStyle = '#ffffff'; k.fillRect(0, 0, W, H2); k.fillStyle = '#c2410c'; k.fillRect(0, 0, W, 14);
    put('🏁 ' + t('app_title'), 60, 76, 44, 800, '#121418', start, 1080); put(x.title + (x.solo ? '' : ' · ' + t('by_' + H.by)), 60, 138, 30, 600, '#5b5f67', start, 1080);
    rows.forEach(function (y, i) {
      var top = 190 + i * 84, w = Math.max(8, 1080 * y.score / max); k.fillStyle = '#ffeddc'; k.fillRect(rtl ? W - 60 - w : 60, top, w, 70); k.fillStyle = '#c2410c'; k.fillRect(rtl ? W - 68 : 60, top, 8, 70);
      put((y.rank < 4 ? MEDAL[y.rank - 1] : y.rank) + ' ' + (y.icon ? y.icon + ' ' : '') + y.name, 86, top + 36, 34, 700, '#121418', start, 800); put(fmt(y.score), 1120, top + 36, 38, 800, '#121418', end);
    });
    var y0 = 190 + rows.length * 84 + 34; if (!x.solo) { put('⭐ ' + t('top_h'), 60, y0, 28, 700, '#5b5f67', start); put(x.folk.slice(0, 3).map(function (p) { return p.name + ' (' + fmt(p.total) + ')'; }).join(',  '), 60, y0 + 52, 32, 700, '#121418', start, 1080); }
    put('apnipathshala.ai', 1140, H2 - 34, 22, 600, '#5b5f67', end); done(c);
  }

  /* ================= the player ================= */
  var G = null, me = obj(store.get('me', null)), A = {}, tries = {};
  function loadTries() { tries = obj(store.get('tries', null)); var x = obj(tries['s' + G.seed]); A = { a: fixTry(x.a), b: fixTry(x.b), show: x.show === 'b' && x.b ? 'b' : 'a' }; }
  function fixTry(x) {
    if (!x || typeof x !== 'object') return null; var n = R.clean(x.n, 24), arr = function (v, hi) { var o = []; for (var i = 0; i < G.n; i++) o.push(Math.max(0, Math.min(hi, Math.floor(Number((v || [])[i])) || 0))); return o; };
    var team = G.teams.length ? (x.t >= 0 && x.t < G.teams.length ? x.t | 0 : 0) : null; return n ? { n: n, t: team, t0: Number(x.t0) || 0, c: arr(x.c, R.MAXQ), q: arr(x.q, 9999) } : null;
  }
  function keepTries() {
    var id = 's' + G.seed, all = obj(store.get('tries', null)); delete all[id]; var ks = Object.keys(all); while (ks.length > 29) delete all[ks.shift()];
    if (A.a) all[id] = { a: A.a, b: A.b, show: A.show }; store.set('tries', all);
  }
  function blank(n, team, t0) { return { n: n, t: team, t0: t0, c: Array(G.n).fill(0), q: Array(G.n).fill(0) }; }
  function timed() { var d = G.at * 1000 - now(); return G.at && d > 0 && d < 1800000; }
  function card() { return el('section', { class: 'card narrow stack' }, Array.prototype.slice.call(arguments)); }
  function own() { return el('a', { class: 'btn w100', id: 'own', href: location.pathname + location.search, onclick: function (e) { e.preventDefault(); history.pushState(null, '', location.pathname + location.search); route(); }, text: t('own') }); }
  function run(x, b) { return !!x && x.t0 > 0 && (b || true); }

  function badPage() { view.replaceChildren(card(el('div', { class: 'mid huge em', style: { fontSize: '3rem' }, text: '🔗' }), el('p', { class: 'callout warning', id: 'bad-link', text: t('bad_link') }), own())); }
  function joinPage() {
    var team = Number.isInteger(me.t) && me.t < G.teams.length ? me.t : null, e1 = el('p', { class: 'err', role: 'alert', id: 'name-err' }), e2 = el('p', { class: 'err', role: 'alert', id: 'team-err' });
    var name = el('input', { id: 'name', type: 'text', class: 'no-i18n', maxlength: 60, autocomplete: 'nickname', value: R.clean(me.n, 24), placeholder: t('name_ph') });
    var list = el('div', { class: 'teams', role: 'group', 'aria-label': t('team_l') }, G.teams.map(function (_, i) {
      return el('button', { type: 'button', dataset: { team: String(i) }, 'aria-pressed': String(team === i), onclick: function () { team = i; e2.textContent = ''; Array.prototype.forEach.call(list.children, function (b, j) { b.setAttribute('aria-pressed', String(j === i)); }); } }, emo(ICONS[i]), el('span', { class: 'nm' + (G.teams[i] ? ' no-i18n' : ''), text: teamName(G, i) }));
    }));
    function ready(ev) {
      ev.preventDefault(); var n = R.clean(name.value, 24); e1.textContent = n ? '' : t('name_e'); e2.textContent = G.teams.length && team === null ? t('team_e') : '';
      if (!n) { name.focus(); return; } if (e2.textContent) return;
      me = { n: n, t: G.teams.length ? team : me.t }; store.set('me', me); loadTries(); if (!run(A.a)) { A.a = blank(n, G.teams.length ? team : null, timed() ? G.at * 1000 : 0); A.show = 'a'; keepTries(); } render(true);
    }
    view.replaceChildren(el('form', { class: 'card narrow stack', id: 'join', novalidate: true, onsubmit: ready }, el('h2', { text: '🏁 ' + t('join_h') + (G.no > 1 ? ' · ' + t('race_n', { n: fmt(G.no) }) : '') }), el('p', { text: t('join_p', { r: fmt(G.n), l: t('lev_' + G.lv) }) }),
      el('label', { class: 'field' }, el('b', { text: t('name_l') }), name, el('span', { text: t('name_tip') })), e1, G.teams.length ? el('div', null, el('b', { style: { display: 'block', marginBottom: '6px' }, text: t('team_l') }), list, e2) : null,
      el('button', { class: 'btn btn-primary btn-lg', id: 'ready', type: 'submit', text: t('ready') }), btn('w100', t('try_one'), function () { openTry(G); }, { id: 'try' }), el('p', { class: 'muted small mb0', text: t('private') })));
  }
  function who(T) { return el('p', { class: 'mid no-i18n', style: { fontWeight: 700, fontSize: '1.15rem' } }, el('bdi', { text: T.n }), T.t === null ? '' : [' · ', emo(ICONS[T.t]), ' ' + teamName(G, T.t)]); }
  function change() { return btn('w100', t('change'), function () { A.a = null; keepTries(); render(true); }, { id: 'change' }); }
  function goPage(T) {
    var late = G.at && !timed();
    view.replaceChildren(card(who(T), el('p', { class: 'mid', text: late ? t('late') : t('wait_p') }), el('button', { class: 'btn btn-primary w100 go', id: 'go', type: 'button', text: t('go'), onclick: function () {
      loadTries(); if (A.a && !A.a.t0) { A.a.t0 = now(); keepTries(); } render(true);
    } }), btn('w100', t('try_one'), function () { openTry(G); }, { id: 'try' }), change()));
  }
  function waitPage(T) {
    var big = el('div', { class: 'mid big-number num no-i18n', id: 'count' }); var f = function () { big.textContent = clockText(T.t0 - now()); }; f();
    view.replaceChildren(card(who(T), el('p', { class: 'mid', text: t('starts_in') }), big, el('p', { class: 'mid', text: t('auto_p') }), btn('w100', t('try_one'), function () { openTry(G); }, { id: 'try' }), change(), el('p', { class: 'muted small mb0', text: t('clock_note') }))); return f;
  }
  function readyPage(T, r) {
    var k = R.plan(G)[r], big = el('div', { class: 'mid big-number num no-i18n', id: 'count' }), pts = R.points(G, T.c), f = function () { big.textContent = String(Math.ceil(R.phase(G.n, T.t0, now()).left / 1000) || 0); }; f();
    view.replaceChildren(card(r && !hush() ? el('p', { class: 'mid callout success', text: '✓ ' + t('last_got', { n: fmt(pts[r - 1]) }) + ' ' + t('br_' + (r - 1) % 4) }) : who(T), el('p', { class: 'mid mb0', style: { fontWeight: 700 }, text: t('round_of', { a: fmt(r + 1), b: fmt(G.n) }) }), el('div', { class: 'mid huge em', 'aria-hidden': 'true', text: R.KINDS[k].icon }), el('h2', { class: 'mid', text: t('k' + k + '_n') }), el('p', { class: 'mid', style: { fontSize: '1.1rem' }, text: t('k' + k + '_h') }), el('p', { class: 'mid muted', text: t('pts_each', { n: fmt(R.KINDS[k].pts) }) }), big)); return f;
  }
  function playPage(T, r) {
    var plan = R.plan(G), sec = el('span', { class: 't num no-i18n', id: 'sec', role: 'timer' }), score = el('span', { id: 'score' }), fill = el('i'), box = el('div'), pts = function () { score.textContent = hush() ? '' : t('pts_n', { n: fmt(R.add(R.points(G, T.c))) }); };
    function live() { var p = R.phase(G.n, T.t0, now()); return p.p === 'play' && p.r === r ? p : null; }
    function f() { var p = live(); if (!p) return; sec.textContent = String(Math.ceil(p.left / 1000)); fill.style.width = p.left / R.PLAY * 100 + '%'; }
    function ask() {
      if (stopShow) stopShow(); stopShow = null; if (!live()) return;
      if (T.c[r] >= R.MAXQ) { box.replaceChildren(el('p', { class: 'say', text: '✓ ' + t('all_done') })); return; }
      stopShow = show(box, R.ask(G, r, T.q[r]), function (right) { if (!live()) return; T.q[r]++; if (right) T.c[r]++; keepTries(); pts(); }, ask);
    }
    pts(); f(); view.replaceChildren(el('section', { class: 'card narrow', id: 'play', dataset: { kind: String(plan[r]), round: String(r) } }, el('div', { class: 'hud' }, el('span', { text: t('round_of', { a: fmt(r + 1), b: fmt(G.n) }) }), sec, score), el('div', { class: 'tbar', 'aria-hidden': 'true' }, fill), box)); ask(); return f;
  }
  function endPage(T) {
    var practice = A.show === 'b', pts = R.points(G, T.c), plan = R.plan(G), text = R.line(G, T.n, T.t, T.t === null ? '' : teamName(G, T.t), T.c, practice, t('practice'));
    var out = el('code', { class: 'res no-i18n', id: 'line', dir: 'auto', style: { fontFamily: 'var(--font)' }, text: text });
    view.replaceChildren(card(el('h2', { class: 'mid', text: '🎉 ' + t('end_h', { name: T.n }) }), el('div', { class: 'mid big-number num no-i18n', id: 'total', text: fmt(R.add(pts)) }), practice ? el('p', { class: 'callout warning', id: 'prac', text: t('prac_end') }) : el('p', { class: 'mid', text: t('end_p') }), out,
      btn('btn-lg ' + (practice ? '' : 'btn-primary'), '📋 ' + t('copy_line'), function () { EDU.copy(text); }, { id: 'copy-line' }),
      el('div', { class: 'scroll-x' }, el('table', { class: 'table', id: 'rounds' }, el('tbody', null, plan.map(function (k, i) { return el('tr', null, el('td', { class: 'num', text: fmt(i + 1) }), el('td', null, emo(R.KINDS[k].icon), ' ' + t('k' + k + '_n')), el('td', { class: 'num' }, fmt(T.c[i]) + ' ✓'), el('td', { class: 'num' }, el('b', { text: fmt(pts[i]) }))); })))),
      practice ? btn('w100', t('see_first'), function () { A.show = 'a'; keepTries(); render(true); }, { id: 'see-first' }) : el('p', { class: 'muted small', text: t('first_counts') }),
      btn('w100', t('again'), function () { A.b = blank(A.a.n, A.a.t, now()); A.show = 'b'; keepTries(); render(true); }, { id: 'again' }), own()));
  }
  /* the page follows the clock: which step it is comes from the start time alone, so a reload lands in the same place */
  function playerPage() {
    var T = A[A.show], p = !T ? { p: 'join' } : !T.t0 ? { p: 'go' } : R.phase(G.n, T.t0, now()), at = p.p + (p.r === undefined ? '' : p.r), f = null;
    if (T && T.t0 > now() + 1800000) { T.t0 = 0; keepTries(); p = { p: 'go' }; at = 'go'; }            /* the clock of this device was changed */
    if ((p.p === 'ready' || p.p === 'play') && shut) { shut(); shut = null; }
    document.body.classList.toggle('tr-run', p.p === 'ready' || p.p === 'play');
    if (p.p === 'join') joinPage(); else if (p.p === 'go') goPage(T); else if (p.p === 'wait') f = waitPage(T); else if (p.p === 'ready') f = readyPage(T, p.r); else if (p.p === 'play') f = playPage(T, p.r); else endPage(T);
    var soon = timed();
    tick = function () {
      if (p.p === 'join') return; if (p.p === 'go') { if (soon && !timed()) render(); return; } if (p.p === 'done') return;
      var x = R.phase(G.n, T.t0, now()); if (x.p + (x.r === undefined ? '' : x.r) !== at) render(true, x.p !== 'play'); else if (f) f();
    };
  }

  /* ================= live: one room, the host starts, scores arrive by themselves ================= */
  function hush() { return !!live && live.show === 'none'; }                         /* only the host sees scores: the phone keeps quiet about them too */
  function step(g, r) { return 'r' + g.no + 'x' + r; }
  function leaveLive() { if (live) live.ui.stop(); live = null; }
  function outOfLive() { leaveLive(); H.live = false; save(); render(true); }
  function liveHost() {
    var place = el('div'), ui = window.EDURoomUI, s = H.set, state = null, api = null, drawn = '', clock = el('div', { class: 'clock', id: 'clock' }), score = el('div'), ctl = el('div'), by = H.by === 'sum' ? 'sum' : 'avg', all = true;
    function names() { return s.solo ? null : [0, 1, 2, 3, 4, 5].slice(0, s.tn).map(function (i) { return ICONS[i] + ' ' + (s.names[i] || t('team_' + i)); }); }
    function races() { return H.liveRaces.map(function (r) { return { g: R.fromLink(r.g), go: r.go }; }); }
    function cur() { var x = races(); return x[x.length - 1] || null; }
    function go() {
      if (!s.mask) return; var g = { seed: newSeed(races().map(function (r) { return r.g; })), n: s.n, lv: s.lv, mask: s.mask, teams: [], at: 0, no: races().length + 1 }, at = now() + 8000, pub = { teams: state.room.pub.teams, g: R.toLink(g), go: at }, ask = [];
      for (var i = 0; i < g.n; i++) ask.push(step(g, i));
      H.liveRaces.push({ g: pub.g, go: at }); save(); drawn = ''; api.set({ pub: pub, ask: ask }); draw();
    }
    function rows() {
      var list = all ? races() : races().slice(-1), got = {};
      state.sent.forEach(function (x) { got[x.id + '|' + x.k] = x.v; });
      return state.people.map(function (p) { var sum = 0; list.forEach(function (r) { var c = []; for (var i = 0; i < r.g.n; i++) { var v = got[p.id + '|' + step(r.g, i)]; c.push(Number.isInteger(v) && v > 0 ? Math.min(R.MAXQ, v) : 0); } sum += R.add(R.points(r.g, c)); }); return { id: p.id, name: p.name, team: p.team, score: sum }; });
    }
    function drawClock() {
      if (!state) return; var r = cur(), p = r ? R.phase(r.g.n, r.go, now()) : { p: 'off' }, k = p.p + (p.r === undefined ? '' : p.r) + state.room.live + (r ? r.g.no : 0);
      if (k !== drawn) {
        drawn = k; var idle = p.p === 'off' || p.p === 'done', kind = p.r === undefined ? -1 : R.plan(r.g)[p.r];
        clock.replaceChildren(idle ? el('p', { id: 'live-idle', text: r ? '🏁 ' + t('live_over') : t('live_ready') }) : el('p', { text: p.p === 'wait' ? t('starts_in') : t('round_of', { a: fmt(p.r + 1), b: fmt(r.g.n) }) + (p.p === 'ready' ? ', ' + t('get_ready') : '') }), idle ? '' : el('div', { class: 'big-number num no-i18n' }), kind < 0 ? '' : el('p', null, emo(R.KINDS[kind].icon), ' ' + t('k' + kind + '_n')));
        ctl.replaceChildren(); if (idle && state.room.live) ctl.append(el('div', { class: 'set', id: 'live-set' }, group(t('len_l'), seg(t('len_l'), R.ROUNDS.map(function (n) { return [n, fmt(n)]; }), s.n, function (v) { s.n = v; save(); }, 'len')), group(t('lev_l'), seg(t('lev_l'), [0, 1, 2].map(function (n) { return [n, t('lev_' + n)]; }), s.lv, function (v) { s.lv = v; save(); }, 'lev')), el('details', null, el('summary', { text: t('kinds_l') }), kindBoxes(function () { $('live-go').disabled = !s.mask; }))),
          btn('btn-accent btn-lg w100', t('live_go', { n: fmt((r ? r.g.no : 0) + 1) }), go, { id: 'live-go', disabled: s.mask ? null : true, style: { marginTop: '14px' } }));
      }
      var b = clock.querySelector('.big-number'); if (b) b.textContent = p.p === 'wait' ? clockText(p.left) : String(Math.ceil(p.left / 1000));
    }
    function draw() {
      var nm = state.room.pub.teams, list = rows(); api.publish(list, nm, by); drawClock();
      var top = []; if (races().length > 1) top.push(seg(t('result'), [[1, t('all_races')], [0, t('this_race')]], all ? 1 : 0, function (v) { all = !!v; draw(); }, 'all')); if (nm) top.push(seg(t('by_l'), [['avg', t('by_avg')], ['sum', t('by_sum')]], by, function (v) { by = H.by = v; save(); draw(); }, 'by'));
      score.replaceChildren(el('div', { class: 'row', style: { margin: '0 0 12px' } }, top, btn('btn-sm', '⛶ ' + t('fullscreen'), function () { EDU.fullscreen(score); }, { id: 'full' })), state.hidden ? el('p', { class: 'callout', id: 'live-hidden', text: ui.tr('hidden_mine') }) : list.length ? ui.table(list, nm, by) : el('p', { class: 'callout', text: ui.tr('none_yet') }));
    }
    live = { show: 'all', again: function () { drawn = ''; } };
    view.replaceChildren(EDULive.head(outOfLive), place);
    live.ui = ui.host(place, {
      slug: 'team-race', title: function () { return t('app_title'); }, teams: function () { return state ? state.room.pub.teams : names(); },
      make: function () { H.liveRaces = []; save(); return { pub: { teams: names() }, ask: [] }; }, onClose: function () { state = null; drawn = ''; H.liveRaces = []; save(); },
      onState: function (x, a, box) { state = x; api = a; if (!box.contains(clock)) box.replaceChildren(el('div', { class: 'two board-on' }, el('section', { class: 'card' }, clock, ctl), score)); draw(); }
    });
    tick = drawClock;
  }
  function livePlayer() {
    var place = el('div'), out = view, area = el('div'), score = el('div'), key = null, state = null, api = null, busy = {};
    live = { show: 'all', again: function () { key = null; } }; out.replaceChildren(place);
    /* one number per finished round; a round that did not get through is sent again a little later or after a reload */
    function send() {
      if (!G || !A.a || !state.room.live) return; var p = R.phase(G.n, A.a.t0, now());
      for (var i = 0; i < G.n; i++) (function (i) {
        var k = step(G, i), over = p.p === 'done' || (p.r !== undefined && p.r > i); if (!over || !A.a.q[i] || k in state.sent || busy[k] || state.room.ask.indexOf(k) < 0) return;
        busy[k] = 1; api.send(k, A.a.c[i]).then(function () { delete busy[k]; }, function () { setTimeout(function () { delete busy[k]; }, 3000); });
      })(i);
    }
    function waiting() { return state.room.live ? t('live_wait') : window.EDURoomUI.tr('ended'); }
    function lobby() { G = null; A = {}; area.replaceChildren(card(el('p', { class: 'mid huge em', 'aria-hidden': 'true', text: '🏁' }), el('p', { class: 'mid', id: 'live-wait', style: { fontSize: '1.15rem', fontWeight: 700 }, text: waiting() }), el('p', { class: 'mid muted', text: t('rule1') }), btn('w100', t('try_one'), function () { openTry({ seed: 1, n: 8, lv: 1, mask: 255, teams: [] }); }, { id: 'try' }))); }
    function over() { var pts = R.points(G, A.a.c); area.replaceChildren(card(el('h2', { class: 'mid', text: '🎉 ' + t('end_h', { name: state.me.name }) }), hush() ? '' : el('div', { class: 'mid big-number num no-i18n', id: 'total', text: fmt(R.add(pts)) }), el('p', { class: 'mid', id: 'live-wait', text: waiting() }))); }
    function draw(force) {
      if (!state) return; var pub = obj(state.room.pub), g = typeof pub.g === 'string' ? R.fromLink(pub.g) : null, p = g && pub.go > 0 ? R.phase(g.n, pub.go, now()) : null, k;
      if (g && (!G || G.seed !== g.seed)) { G = g; loadTries(); if (!A.a || A.a.t0 !== pub.go) { A.a = blank(state.me.name, null, pub.go); A.show = 'a'; keepTries(); } }
      k = (p ? G.seed + p.p + (p.r === undefined ? '' : p.r) : 'lobby') + ((!p || p.p === 'done') && !state.room.live ? ' closed' : '');
      if (k !== key || force) {
        key = k; if (stopShow) stopShow(); stopShow = null; live.f = null; if (shut && p && p.p !== 'done') { shut(); shut = null; }
        document.body.classList.toggle('tr-run', !!p && (p.p === 'ready' || p.p === 'play')); view = area;
        try { if (!p) lobby(); else if (p.p === 'wait') { live.f = waitLive(p); } else if (p.p === 'ready') live.f = readyPage(A.a, p.r); else if (p.p === 'play') live.f = playPage(A.a, p.r); else over(); } finally { view = out; }
        score.hidden = !!p && p.p === 'play'; window.scrollTo(0, 0);
      } else if (live.f) live.f();
    }
    function waitLive() { var big = el('div', { class: 'mid big-number num no-i18n', id: 'count' }), f = function () { big.textContent = clockText(A.a.t0 - now()); }; f(); area.replaceChildren(card(el('p', { class: 'mid', text: t('starts_in') }), big, el('p', { class: 'mid', text: t('auto_p') }))); return f; }
    live.ui = window.EDURoomUI.player(place, { slug: 'team-race', title: function () { return t('app_title'); }, onState: function (x, a, box) {
      var was = live.show; state = x; api = a; live.show = x.room.show; if (!box.contains(area)) { box.replaceChildren(area, score); key = null; }
      if (x.room.board || typeof x.own === 'number' || x.room.show === 'none') score.replaceChildren(window.EDURoomUI.scores(x.room, x.me, x.own)); else score.replaceChildren();
      draw(was !== live.show && key && !/play/.test(key)); send();
    } });
    tick = function () { if (!state || !state.me) return; draw(); send(); };
  }

  /* ================= which page ================= */
  var guest = false;
  function route() { var h = location.hash; guest = /^#r(?!oom)/.test(h); G = guest ? R.fromLink(h.slice(3)) : null; if (G) loadTries(); if (shut) { shut(); shut = null; } render(true); }
  function render(top) {
    if (EDULive.code() || (H.live && !guest && EDULive.on)) {
      if (live && top !== true) return; halt(); leaveLive(); document.body.classList.toggle('tr-guest', EDULive.code()); EDULive.open(view, function () { if (EDULive.code()) livePlayer(); else if (H.live) liveHost(); }, EDULive.code() ? null : outOfLive); if (top === true) window.scrollTo(0, 0); return;
    }
    leaveLive(); halt(); document.body.classList.toggle('tr-guest', guest); if (!guest) document.body.classList.remove('tr-run');
    if (guest) { if (G) playerPage(); else { document.body.classList.remove('tr-run'); badPage(); } } else if (H.page === 'race' && H.races.length) racePage(); else setPage();
    if (top === true) window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route); window.addEventListener('popstate', function () { if (/^#r=/.test(location.hash) !== guest) route(); });
  EDU.onLang(function () { if (shut) { shut(); shut = null; } if (live && live.again) live.again(); else render(); });      /* room-ui.js draws again after this */
  route();
})();
