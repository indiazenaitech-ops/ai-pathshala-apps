/* AI Pathshala Apps: window.EDUTable, one board game on several phones (Ludo, Snakes & Ladders ...). It sits on a live room (shared/room.js, room-ui.js) and is
 * loaded only when somebody presses "Everyone on their own phone" or opens a link with #room=<code>: EDULive.table(o) in shared/live.js.
 *
 * The HOST's page runs the game: it checks every turn with the game's own rules, plays for the computer and writes the position into the room.
 * A turn is ONE message: the player's phone plays the whole turn (extra throws too) and sends what was done; the others see it played again on their board.
 * Chance: the host's page draws a new number (d) for every turn, all throws of that turn come from it. A page that is opened again gives the same throws, and
 * the host's page notices a throw that does not belong to the number.
 *
 *   rooms/{code}.pub = {v, g: game no, n: turn no, ph: 'lobby'|'play'|'over', seats: [{k, name, auto, b}], d, S: position, last: {s: seat, a: acts}}
 *     k = 'host', 'cpu' or a short hash of the person's id in this room (the id itself is not shown to the others); auto = the computer plays for this person
 *   sent/{uid}_t{n} = the acts of turn n · sent/{uid}_b{b}s{seat} = "I am back"
 *
 * What a game gives (window.EDU_TABLE_GAME in its app.js):
 *   min, max            how many can play
 *   start(seats)        a new game with seats = [{name, kind: 'me'|'cpu'|'away', level}]; it must not touch the person's own saved game
 *   load(state, kinds)  shows a position at once, without animation → false when it cannot be used
 *   state()             the position as plain JSON (a few KB)            turn(state)  seat on turn, -1 = the game is over
 *   check(state, acts, rnd)  the state after a whole turn, or null when something is not allowed; with rnd the throws must be those of rnd
 *   kinds(kinds)        (may be missing) who plays each seat from now on; the position and a turn that has begun stay as they are
 *   play(acts, done)    plays the turn of an 'away' seat on the screen, then done(true); done(false) = not allowed, nothing changed
 *   rnd                 set here: null, or a function 0 <= x < 1 that every throw on this device uses
 *   onTurn              set here: called with (acts, state) after every complete turn of a 'me' or 'cpu' seat, before the next one starts
 *   leave()             back to the person's own game
 *   pick(changed), choice(), told(c)  (may be missing, all three together) what the host chooses before the start, e.g. which of three boards and how big: a node with the
 *                       fields for the card with the Start button (they call changed()), the choice as small plain JSON (start() uses it), and a choice as one line in
 *                       the reader's language ('' = not known). It travels as pub.o, so everybody who waits reads which game it will be
 *   named               true when told() begins with the name of the game: the invitation then leaves out the name of the page ("Tic-Tac-Toe · 3 × 3", not "Tic-Tac-Toe & More: ...")
 * For its texts a game may use EDUTable.tr('away', {name}), EDUTable.name(seat) and EDUTable.tag(seat): "You", "On another phone", "Computer" ...
 * Check: tools/tests/_table.check.js. Words: shared/table-strings.js. Looks: the end of shared/room.css. */
(function () {
  'use strict';
  var EDU = window.EDU, R = window.EDURoom, UI = window.EDURoomUI;
  if (!EDU || !R || !UI || window.EDUTable) return;
  var el = EDU.el, now = null, WAIT = { late: 45000, lost: 6000, quiet: 10000 };      /* ms: "has not played for a while", "no connection", "waiting for the host's phone" */

  function tr(key, vars) {
    var S = window.TABLE_STRINGS || {}, v = (S[EDU.lang] && S[EDU.lang][key]) || (S.en && S.en[key]); if (!v) return UI.tr(key, vars);
    return vars ? v.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; }) : v;
  }
  function hash(s) { var a = 2166136261, b = 5381, i; for (i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 16777619); b = Math.imul(b, 33) ^ s.charCodeAt(i); } return ((a >>> 0).toString(36) + (b >>> 0).toString(36)); }
  function seed() { return window.crypto.getRandomValues(new Uint32Array(1))[0]; }
  /* the throws of one turn: a stream of numbers from the turn's number (mulberry32, after mixing the seed) */
  function stream(d) {
    var a = d >>> 0; a = Math.imul(a ^ (a >>> 16), 2246822507); a = Math.imul(a ^ (a >>> 13), 3266489909); a = (a ^ (a >>> 16)) >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function btn(id, key, cls, fn, vars) { return el('button', { type: 'button', class: 'btn ' + (cls || ''), id: id, text: tr(key, vars), onclick: fn }); }
  function body(c, on) { document.body.classList.toggle(c, !!on); }
  /* a position that came over the internet: only the right shape goes on, the game itself looks at the rest */
  function readPub(p) {
    if (!p || p.v !== 1 || !Array.isArray(p.seats) || ['lobby', 'play', 'over'].indexOf(p.ph) < 0) return null;
    return { v: 1, g: p.g | 0, n: p.n | 0, ph: p.ph, d: p.d >>> 0, S: p.S || null, last: p.last && Array.isArray(p.last.a) ? { s: p.last.s | 0, a: p.last.a } : null, o: p.o && typeof p.o === 'object' ? p.o : null,
      seats: p.seats.slice(0, 8).map(function (s) { s = s || {}; return { k: String(s.k || ''), name: String(s.name || '').slice(0, 24), auto: !!s.auto, b: s.b | 0, gone: !!s.gone }; }) };
  }

  /* what the host has chosen, in one line; it comes over the internet, so the game may not know it */
  function told(game, c) { try { return (c && game.told && String(game.told(c) || '')) || ''; } catch (e) { return ''; } }

  /* the screen stays on while a game is on (only where the browser can do it; nothing is asked) */
  var lock = null;
  function awake(on) {
    if (!on) { if (lock) { lock.release().catch(function () { }); lock = null; } return; }
    if (lock || document.hidden || !navigator.wakeLock) return;
    navigator.wakeLock.request('screen').then(function (l) { lock = l; l.addEventListener('release', function () { if (lock === l) lock = null; }); }, function () { });
  }
  var title = null;
  function call(on) {      /* it is this person's turn while they look at another tab: the page's title says so */
    if (on && document.hidden) { if (title === null) title = document.title; document.title = '● ' + tr('your'); } else if (title !== null) { document.title = title; title = null; }
  }

  /* ================================================================== the host */
  function host(mount, o) {
    var game = o.game, store = EDU.store(o.slug), G = null, st = null, api = null, dead = false, work = null, sentAt = 0, since = Date.now(), open = false, timer = null, was = '', drawn = '', cpus = 0, plays = store.get('tbPlay', true) !== false;
    var name = el('input', { id: 'tb-name', maxlength: '20', class: 'no-i18n', dir: 'auto', autocomplete: 'nickname', value: String(store.get('nick', '') || '') });
    var page = el('div', { class: 'tb' }), head = el('div'), place = el('div');
    function save() { store.set('tb', G); }
    function pub() { var x = { v: 1, g: G.g, n: G.n, ph: G.ph, seats: G.seats, d: G.d, S: G.S, last: G.last }; if (game.choice) x.o = game.choice(); return x; }
    function ask() { return G.ph !== 'play' ? [] : ['t' + G.n].concat(G.seats.map(function (s, i) { return s.auto && !s.gone && s.k !== 'host' ? 'b' + s.b + 's' + i : ''; }).filter(Boolean)); }
    function publish() { save(); sentAt = Date.now(); if (st.room.live) api.set({ pub: pub(), ask: ask() }); }
    function kinds() { return G.seats.map(function (s) { return s.k === 'cpu' || s.auto ? 'cpu' : s.k === 'host' ? 'me' : 'away'; }); }
    function seats() { if (game.kinds) game.kinds(kinds()); else game.load(copy(G.S), kinds()); }      /* who plays each seat, without touching the position */
    function onTurn(acts, S) { if (!dead && G && G.ph === 'play') commit(S, acts, game.turn(G.S)); }
    function commit(S, acts, seat) {
      G.S = copy(S); G.last = { s: seat, a: acts }; G.n++; G.d = seed(); since = Date.now(); game.rnd = stream(G.d);
      if (game.turn(G.S) < 0) { G.ph = 'over'; G.seats.forEach(function (s) { G.played[s.k] = (G.played[s.k] || 0) + 1; }); }
      publish(); draw();
    }
    function show() { game.rnd = stream(G.d); game.onTurn = onTurn; work = null; if (G.S && !game.load(copy(G.S), kinds())) { G.ph = 'lobby'; G.S = null; } }
    /* the answer of the person on turn: checked with the rules, then played on the board */
    function answers() {
      if (dead || G.ph !== 'play') return; var i = game.turn(G.S), s = G.seats[i];
      st.sent.forEach(function (x) { var m = /^b(\d+)s(\d)$/.exec(x.k), q = m && G.seats[+m[2]]; if (q && q.auto && q.b === +m[1] && hash(x.id) === q.k) auto(+m[2], false); });
      if (work || !s || kinds()[i] !== 'away') return;
      var x = st.sent.filter(function (y) { return y.k === 't' + G.n && hash(y.id) === s.k; })[0]; if (!x) return;
      var S = null; try { S = Array.isArray(x.v) && x.v.length < 60 ? game.check(copy(G.S), x.v, stream(G.d)) : null; } catch (e) { S = null; }
      if (!S) { G.n++; G.last = null; publish(); return; }      /* not allowed: the same turn again, under a new number */
      work = { acts: x.v, S: S, i: i }; status();
      game.play(x.v, function (ok) { if (!work || work.acts !== x.v) return; var w = work; work = null; commit(w.S, w.acts, w.i); if (ok && game.kinds) game.kinds(kinds()); else if (!ok) show(); answers(); });
    }
    function auto(i, on) {
      var s = G.seats[i]; if (!s || s.k === 'cpu' || s.auto === on) return; s.auto = on; if (on) s.b = Math.max(G.n, s.b + 1); else s.gone = false; since = Date.now();
      publish(); if (work) return draw(); if (game.turn(G.S) === i) show(); else seats(); draw(); answers();
    }
    /* somebody left the room: the computer goes on for them; they are back: they play again */
    function people() {
      if (G.ph !== 'play') return; var here = {}; st.people.forEach(function (p) { here[hash(p.id)] = 1; });
      G.seats.forEach(function (s, i) { if (s.k === 'host' || s.k === 'cpu') return; if (!here[s.k] && !s.gone) { s.gone = true; if (s.auto) publish(); else auto(i, true); } else if (here[s.k] && s.gone) auto(i, false); });
    }
    function wish() {      /* who would play now: the host, then the people (who has played least comes first), then the computer */
      var l = plays ? [{ k: 'host', name: name.value.trim() || tr('host_def') }] : [], pl = (G && G.played) || {}, seen = {};
      var ps = st.people.map(function (p, i) { var k = hash(p.id); return { k: k, name: p.name, i: i, t: pl[k] || 0 }; }).sort(function (a, b) { return a.t - b.t || a.i - b.i; });
      ps.forEach(function (p) { if (l.length < game.max) l.push({ k: p.k, name: p.name }); });
      var free = game.max - l.length, c = Math.min(cpus, free), i; for (i = 0; i < c; i++) l.push({ k: 'cpu', name: tr('cpu') + (c > 1 ? ' ' + EDU.fmt(i + 1) : '') });
      l.forEach(function (s) { var b = s.name.replace(/ \d+$/, '') || s.name, n = 2; while (seen[s.name.toLowerCase()]) s.name = Array.from(b).slice(0, 17).join('') + ' ' + n++; seen[s.name.toLowerCase()] = 1; });
      return { seats: l, watch: ps.filter(function (p) { return !l.some(function (s) { return s.k === p.k; }); }), free: free };
    }
    function start() {
      var w = wish(); if (G.ph !== 'lobby' || w.seats.length < game.min) return; store.set('nick', name.value.trim());
      G.g++; var r = (G.g - 1) % w.seats.length; G.seats = w.seats.slice(r).concat(w.seats.slice(0, r)).map(function (s) { return { k: s.k, name: s.name, auto: false, b: 0 }; });
      G.ph = 'play'; G.n++; G.d = seed(); G.last = null; work = null; open = false; since = Date.now(); game.rnd = stream(G.d); game.onTurn = onTurn; looks();
      game.start(G.seats.map(function (s, i) { return { name: s.name, kind: kinds()[i], level: 'medium' }; })); G.S = copy(game.state()); publish(); draw(); scrollTo(0, 0);
    }
    function lobby() { G.ph = 'lobby'; G.S = null; G.last = null; G.seats = []; G.n++; work = null; game.onTurn = game.rnd = null; game.leave(); was = ''; publish(); draw(); }

    var list = el('ol', { class: 'tb-seats', id: 'tb-seats' }), note = el('p', { class: 'small', id: 'tb-note', 'aria-live': 'polite' }), sel = el('select', { id: 'tb-cpus', onchange: function () { cpus = +this.value; draw(); } });
    var here = el('p', { class: 'tb-here-n', id: 'tb-count', role: 'status' }), title2 = el('div'), field = el('label', { class: 'field', for: 'tb-name' }, el('span'), name);
    var go = el('button', { type: 'button', class: 'btn btn-primary btn-lg', id: 'tb-start', 'aria-describedby': 'tb-note', onclick: start }), me = el('input', { type: 'checkbox', id: 'tb-play', checked: plays, onchange: function () { plays = this.checked; store.set('tbPlay', plays); draw(); } });
    var setup = el('section', { class: 'card stack tb-setup' }), bar = el('div', { class: 'tb-bar' }), say = el('div', { class: 'tb-say', role: 'status' }), ctl = el('div', { class: 'card stack tb-ctl' });
    var opts = el('div', { class: 'tb-opts' }, el('label', { class: 'field', for: 'tb-cpus' }, el('span'), sel), el('label', { class: 'check', for: 'tb-play' }, me, el('span'))), rules = el('p', { class: 'small muted', hidden: !!game.pick }), picks = el('div', { class: 'tb-opts', id: 'tb-pick', hidden: !game.pick });
    setup.append(title2, picks, here, list, el('div', { class: 'row' }, go), note, opts, rules);
    name.oninput = function () { list.replaceChildren(); drawn = ''; draw(); };
    function looks() { var on = G && G.ph !== 'lobby'; body('table-on', on); body('table-lobby', !on); place.classList.toggle('tb-slim', !!on && !open); head.hidden = !!on && !open; awake(on && G.ph === 'play'); }
    function draw() {
      if (dead || !st || !G) return; looks(); var on = G.ph !== 'lobby', w = wish(), k = JSON.stringify([EDU.lang, on, G.ph, open, G.seats, w, st.room.live, st.people.length, game.choice ? game.choice() : 0]); if (k === drawn) return status(); drawn = k;
      setup.hidden = on || !st.room.live; bar.hidden = !on; ctl.hidden = !on || !open;
      if (!on) {
        list.replaceChildren.apply(list, w.seats.map(function (s) { return el('li', {}, el('span', { 'aria-hidden': 'true', text: s.k === 'cpu' ? '🤖' : s.k === 'host' ? '⭐' : '📱' }), UI.user(s.name, 'b'), s.k === 'host' ? el('span', { class: 'muted small', text: tr('you') }) : null); }));
        sel.replaceChildren.apply(sel, Array.from({ length: w.free + 1 }, function (x, i) { return el('option', { value: i, selected: i === Math.min(cpus, w.free), text: EDU.fmt(i) }); }));
        go.textContent = tr('start'); go.disabled = w.seats.length < game.min || !st.room.live; note.textContent = w.seats.length < game.min ? tr('need2') : w.watch.length ? tr('watch', { names: w.watch.map(function (p) { return p.name; }).join(', ') }) : tr('open_note');
        var a = w.seats.length, line = (a === 1 ? tr('here_1', { b: EDU.fmt(game.max) }) : tr('here_n', { a: EDU.fmt(a), b: EDU.fmt(game.max) })) + (a < game.max ? ' · ' + tr('free_n', { n: EDU.fmt(game.max - a) }) : ''); if (here.textContent !== line) here.textContent = line;
        if (game.pick && picks.lang !== EDU.lang) { picks.lang = EDU.lang; picks.replaceChildren(game.pick(draw)); }
        title2.replaceChildren(EDULive.step(3, 'h2')); field.firstChild.textContent = tr('my_name');
        field.hidden = !plays; if (field.parentNode !== opts) opts.prepend(field);      /* the same boxes stay in place, so that nobody loses the field they are typing in */
        sel.previousSibling.textContent = tr('cpus'); me.nextSibling.textContent = tr('i_play'); rules.textContent = tr('rules');
        var names = JSON.stringify([w.seats, game.choice ? game.choice() : 0]); if (names !== was && st.room.live) { was = names; G.seats = copy(w.seats); publish(); }      /* those who wait see who is there, and which game it will be */
      } else {
        var code = api.code, room = el('button', { type: 'button', class: 'btn btn-sm', id: 'tb-room', 'aria-expanded': open ? 'true' : 'false', 'aria-label': tr('room_btn') + ' ' + code, onclick: function () { open = !open; draw(); } }, el('span', { 'aria-hidden': 'true', text: '📡 ' }), el('span', { class: 'no-i18n', dir: 'ltr', text: code.slice(0, 3) + ' ' + code.slice(3) }), el('span', { text: ' · 👥 ' + EDU.fmt(st.people.length + 1) }));
        var had = document.activeElement && document.activeElement.id; bar.replaceChildren(room, G.ph === 'over' ? btn('tb-again', 'again', 'btn-sm btn-primary', function () { lobby(); }) : ''); if (had === 'tb-room') room.focus();
        ctl.replaceChildren(el('h2', { text: tr('seats_h') }), el('ul', { class: 'tb-seats' }, G.seats.map(function (s, i) {
          return el('li', {}, el('span', { 'aria-hidden': 'true', text: s.k === 'cpu' || s.auto ? '🤖' : s.k === 'host' ? '⭐' : '📱' }), UI.user(s.name, 'b'), s.k === 'cpu' || s.gone || G.ph !== 'play' ? null : el('button', { type: 'button', class: 'btn btn-sm', id: 'tb-auto-' + i, text: tr(s.auto ? 'auto_back' : 'auto_do', { name: s.name }), onclick: function () { auto(i, !s.auto); } }));
        })), el('div', { class: 'row' }, G.ph === 'play' ? btn('tb-stop', 'stop', 'btn-sm', function () { if (confirm(tr('stop_q'))) lobby(); }) : null, btn('tb-close', 'close', 'btn-sm btn-primary', function () { open = false; draw(); var r = document.getElementById('tb-room'); if (r) r.focus(); })));
      }
      status();
    }

    var said = '';
    function status() {      /* only what needs somebody's attention; whose turn it is stands in the game itself */
      var i = G && G.ph === 'play' ? game.turn(G.S) : -1, s = G && G.seats[i], k = !st || !G ? '' : !st.room.live ? (G.ph === 'lobby' ? '' : 'ended') : lost ? 'lost' : s && !work && kinds()[i] === 'away' && Date.now() - since > WAIT.late ? 'late' + i : ''; k += EDU.lang; if (k === said) return; said = k;
      say.replaceChildren.apply(say, /^ended/.test(k) ? [el('p', { class: 'callout warning', text: UI.tr('ended') })] : /^lost/.test(k) ? [el('p', { class: 'callout warning', id: 'tb-lost', text: UI.tr('e_offline') })] : /^late/.test(k) ? [el('div', { class: 'callout', id: 'tb-late' }, el('p', { text: tr('late', { name: s.name }) }), btn('tb-late-do', 'auto_do', 'btn-sm', function () { auto(i, true); }, { name: s.name }))] : []);
    }
    /* a position that did not arrive is sent again; only when the second time fails too does the host hear about it */
    var lost = false, tries = 0;
    function arrived() { var p = readPub(st.room.pub); return !st.room.live || (p && p.n === G.n && p.ph === G.ph); }
    timer = setInterval(function () { if (dead || !st || !G) return; if (!arrived() && Date.now() - sentAt > WAIT.lost) { lost = ++tries > 1; publish(); } status(); awake(G.ph === 'play'); }, 2000);
    function seen() {
      call(false); if (!document.hidden || !G || G.ph !== 'play') return;      /* this page runs the game: what is moving now is finished at once, and the game goes on without pictures */
      if (work) { var w = work; work = null; game.load(copy(w.S), kinds()); commit(w.S, w.acts, w.i); answers(); } else if (kinds()[game.turn(G.S)] === 'cpu') show();
    }
    document.addEventListener('visibilitychange', seen);

    /* the same room in a second tab of this browser: only the newest one runs the game, or every turn would be played twice */
    var tab = String(seed()) + seed(); store.set('tbTab', tab);
    function twin(e) {
      if (dead || e.key !== 'edu.' + o.slug + '.tbTab' || !e.newValue || e.newValue === JSON.stringify(tab)) return;
      stop(); game.leave(); body('table-on', false); body('table-lobby', true);
      mount.replaceChildren(el('section', { class: 'card stack' }, el('p', { class: 'callout warning', id: 'tb-twin', text: tr('twin') }), el('div', { class: 'row' }, btn('tb-here', 'here', 'btn-primary', function () { window.EDUTable.open(mount, o); }))));
    }
    window.addEventListener('storage', twin);
    function stop() { dead = true; clearInterval(timer); document.removeEventListener('visibilitychange', seen); window.removeEventListener('storage', twin); ui.stop(); awake(false); call(false); game.onTurn = game.rnd = null; }

    setup.hidden = bar.hidden = ctl.hidden = true; page.append(bar, say, ctl, setup);
    var h = null;
    function heading() { h = EDULive.head(o.back, 'tb_h'); head.replaceChildren(h); }
    heading(); mount.replaceChildren(head, place); body('table-lobby', true);
    var ui = UI.host(place, {
      slug: o.slug, title: o.title, scores: false, lead: '', tuck: true, first: function () { field.firstChild.textContent = tr('my_name'); return field; }, make: function () { return { pub: { v: 1, g: 0, n: 0, ph: 'lobby', seats: [] }, ask: [], show: 'none' }; },
      onState: function (s, a, box) {
        var first = !api || !G || G.code !== a.code; st = s; api = a; if (!box.contains(page)) box.replaceChildren(page);
        if (first) {
          var mine = store.get('tb', null), there = readPub(s.room.pub); mine = mine && mine.code === a.code && readPub(mine) ? mine : null;
          G = mine && (!there || mine.n >= there.n) ? mine : Object.assign(there || { v: 1, g: 0, n: 0, ph: 'lobby', seats: [], d: 0, S: null, last: null }, { code: a.code }); G.played = G.played || {};
          G.v = 1; drawn = was = said = ''; since = Date.now(); looks(); if (G.ph !== 'lobby') show(); if (there && there.n !== G.n) publish();
        }
        if (arrived()) { tries = 0; lost = false; }
        draw(); people(); answers(); call(G.ph === 'play' && kinds()[game.turn(G.S)] === 'me');
      },
      onClose: function () { G = null; api = null; store.remove('tb'); game.onTurn = game.rnd = null; game.leave(); body('table-on', false); body('table-lobby', true); head.hidden = false; place.classList.remove('tb-slim'); awake(false); }
    });
    EDU.onLang(function () { if (!dead) { heading(); drawn = said = ''; draw(); } });
    return {
      stop: stop,
      tag: function (i) { var s = G && G.seats[i]; return !s ? '' : s.k === 'cpu' ? tr('cpu') : s.auto ? tr('auto') : s.k === 'host' ? tr('you') : tr('far'); },
      name: function (i) { return (G && G.seats[i] && G.seats[i].name) || ''; }
    };
  }

  /* ================================================================== a person with the link */
  function player(mount, o) {
    var game = o.game, L = null, P = null, st = null, api = null, dead = false, queue = [], busy = false, mine = -1, pend = null, timer = null, said = '', drawn = '', kept = null, asked = '', myK = '';
    R.who().then(function (id) { myK = hash(id); }, function () { });      /* somebody who left and opens the link again still has their place */
    var page = el('div', { class: 'tb' }), say = el('div', { class: 'tb-say', role: 'status' }), wait = el('section', { class: 'card stack tb-setup', id: 'tb-wait' }); page.append(say, wait); wait.hidden = true;
    function seatOf(p) { var k = st.me ? hash(st.me.id) : '', r = -1; p.seats.forEach(function (s, i) { if (s.k === k) r = i; }); return r; }
    function own(p) { var i = seatOf(p); return i + ':' + (i >= 0 && p.seats[i].auto) + (st.room.live ? '' : ':x'); }
    function kinds(p, none) { return p.seats.map(function (s, i) { return i === mine && !s.auto && !none && st.room.live ? 'me' : 'away'; }); }      /* in a closed room nobody is asked to play */
    function put(p) {      /* this position now, as it is */
      L = p; busy = false; mine = seatOf(p); pend = null; kept = own(p); game.rnd = stream(p.d); game.onTurn = onTurn;
      var a = st.sent['t' + p.n], S = null;      /* this turn was sent before the page was opened again */
      if (Array.isArray(a) && p.ph === 'play' && game.turn(p.S) === mine) { try { S = game.check(copy(p.S), a); } catch (e) { S = null; } }
      if (S) { pend = { n: p.n, acts: a, at: Date.now(), ok: true, asleep: true }; game.load(S, kinds(p, true)); } else if (!game.load(copy(p.S), kinds(p))) { L = null; }
      ring();
    }
    function ring() { var my = L && st.room.live && L.ph === 'play' && !pend && !busy && !queue.length && mine >= 0 && game.turn(L.S) === mine && !L.seats[mine].auto; call(my); if (my && !document.hidden && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) try { navigator.vibrate(60); } catch (e) { } }
    function onTurn(acts, S) {
      if (dead || !L || pend || L.ph !== 'play' || game.turn(L.S) !== mine) return; pend = { n: L.n, acts: acts, at: Date.now(), ok: false };
      if (game.turn(S) === mine) game.load(copy(S), kinds(L, true));      /* the same person again: first the host's page has to say yes */
      send();
    }
    function send() {
      var p = pend; if (!p) return; p.bad = false; p.at = Date.now(); status();
      api.send('t' + p.n, p.acts).then(function () { p.ok = true; status(); }, function (e) { if (pend !== p) return; if (e && e.code === 'permission-denied') p.ok = true; else p.bad = true; status(); });
    }
    function drain() {
      if (dead || busy || !queue.length) return status();
      if (queue.length > 2 || document.hidden) { var z = queue[queue.length - 1]; queue = []; put(z); return status(); }
      var p = queue.shift();
      if (!L || L.g !== p.g || p.n !== L.n + 1 || !p.last) { put(p); return drain(); }
      if (pend && pend.n === L.n && p.last.s === mine && same(pend.acts, p.last.a)) {      /* the own turn, already on the board */
        var asleep = pend.asleep; pend = null; L = p; game.rnd = stream(p.d); if (asleep || game.turn(p.S) === mine || !same(game.state(), p.S) || kept !== own(p)) put(p); else ring(); return drain();
      }
      var i = p.last.s; if (pend || i === mine || kept !== own(p)) { pend = null; mine = seatOf(p); kept = own(p); var k = kinds(p); k[i] = 'away'; game.load(copy(L.S), k); }
      busy = true; var from = p;
      game.play(p.last.a, function (ok) { if (dead || !busy || from !== p) return; busy = false; if (!ok || !same(game.state(), p.S) || i === mine) put(p); else { L = p; game.rnd = stream(p.d); ring(); } drain(); });
    }
    function status() {
      var p = P, me = p && mine >= 0 ? p.seats[mine] : null, k = !st || !p || !st.room.live ? '' : p.ph === 'over' && !busy && !queue.length ? 'over' : p.ph !== 'play' ? '' : pend && pend.bad ? 'bad' : pend && Date.now() - pend.at > WAIT.quiet ? 'host' : mine < 0 ? 'watch' : me && me.auto ? 'auto' : ''; k += '|' + EDU.lang; if (k === said) return; said = k; k = k.split('|')[0];
      say.replaceChildren.apply(say, k === 'bad' ? [el('div', { class: 'callout warning', id: 'tb-bad' }, el('p', { text: UI.tr('not_sent') }), btn('tb-retry', 'live_retry', 'btn-sm btn-primary', send))]
        : k === 'auto' ? [el('div', { class: 'callout', id: 'tb-auto' }, el('p', { text: tr('auto_me') }), btn('tb-back', 'back_me', 'btn-sm btn-primary', function () { var b = this; b.disabled = true; api.send('b' + me.b + 's' + mine, 1).catch(function () { b.disabled = false; }); }))]
          : k ? [el('p', { class: 'callout', id: 'tb-' + k, text: tr({ over: 'wait_again', host: 'host_wait', watch: 'watching' }[k]) })] : []);
    }
    function draw() {
      var p = P, on = p && p.ph !== 'lobby' && p.S; body('table-on', on); body('table-lobby', !on); awake(on && p.ph === 'play'); wait.hidden = !!on || !st.me; if (on || !st.me) return;
      var k = JSON.stringify([EDU.lang, p && p.seats, st.room.live, p && p.o]); if (k === drawn) return; drawn = k; var what = p ? told(game, p.o) : '';
      /* more people than places: who is not in the list reads before the start that they will watch */
      var over = p && st.room.live && seatOf(p) < 0 && p.seats.filter(function (s) { return s.k !== 'cpu'; }).length >= game.max;
      wait.replaceChildren(el('h2', { text: tr(st.room.live ? 'wait_h' : 'ended') }), over ? el('p', { class: 'callout', id: 'tb-over-full', text: tr('watching') }) : '', what ? el('p', { class: 'tb-here-n', id: 'tb-what', text: what }) : '', el('ol', { class: 'tb-seats', id: 'tb-seats' }, (p ? p.seats : []).map(function (s) { return el('li', {}, el('span', { 'aria-hidden': 'true', text: s.k === 'cpu' ? '🤖' : s.k === 'host' ? '⭐' : '📱' }), UI.user(s.name, 'b'), s.k === hash(st.me.id) ? el('span', { class: 'muted small', text: tr('you') }) : null); })), st.room.live ? el('p', { class: 'muted', text: tr('wait_p') }) : '');
    }
    timer = setInterval(function () { if (!dead && st) { status(); if (P) awake(P.ph === 'play'); } }, 2000);
    function seen() { if (!document.hidden) { call(false); drain(); } else if (busy && P && P.S) { queue = []; put(P); } }
    document.addEventListener('visibilitychange', seen); body('table-lobby', true);
    var ui = UI.player(mount, {
      slug: o.slug, title: function () { return asked && game.named ? asked : o.title() + (asked ? ': ' + asked : ''); }, nameNote: tr('name_p'), light: true, alone: true,
      from: function (room) { var p = readPub(room.pub); asked = p ? told(game, p.o) : ''; var s = p && p.seats.filter(function (x) { return x.k === 'host'; })[0], T = window.TABLE_STRINGS || {}; return s && !Object.keys(T).some(function (l) { return T[l].host_def === s.name; }) ? s.name : ''; },
      full: function (room) { var p = readPub(room.pub); return p && !p.seats.some(function (x) { return x.k === myK; }) && (p.ph === 'play' || p.seats.filter(function (x) { return x.k !== 'cpu'; }).length >= game.max) ? tr('full') : ''; },
      onState: function (s, a, box) {
        st = s; api = a; if (!box.contains(page)) box.replaceChildren(page); var p = readPub(s.room.pub), old = P; if (p) P = p;
        if (p && p.ph === 'lobby') { queue = []; busy = false; L = null; pend = null; mine = -1; if (old && old.ph !== 'lobby') game.leave(); }
        else if (p && p.S) {
          if (!old || !L || old.ph === 'lobby' || L.g !== p.g || p.n < L.n) { queue = []; busy = false; draw(); put(p); }
          else if (p.n > (queue.length ? queue[queue.length - 1].n : busy ? old.n : L.n)) { queue.push(p); drain(); }
          else if (!busy && !queue.length && p.n === L.n && (kept !== own(p) || (!pend && Array.isArray(s.sent['t' + p.n]) && game.turn(p.S) === mine))) put(p);
        }
        draw(); status();
      },
      onGone: function () { var on = P && P.ph !== 'lobby'; P = L = pend = st = null; queue = []; busy = false; mine = -1; awake(false); call(false); game.onTurn = game.rnd = null; if (on) game.leave(); body('table-on', false); body('table-lobby', true); }      /* no board on which nobody moves any more */
    });
    EDU.onLang(function () { if (!dead && st) { said = drawn = ''; draw(); status(); } });
    return { stop: function () { dead = true; clearInterval(timer); document.removeEventListener('visibilitychange', seen); ui.stop(); awake(false); call(false); game.onTurn = game.rnd = null; }, tag: function (i) { var s = P && P.seats[i]; return !s ? '' : s.k === 'cpu' ? tr('cpu') : s.auto ? tr('auto') : i === mine ? tr('you') : tr('far'); },
      name: function (i) { return (P && P.seats[i] && P.seats[i].name) || ''; } };
  }

  window.EDUTable = {
    tr: tr, stream: stream, hash: hash, wait: WAIT,
    tag: function (i) { return now ? now.tag(i) : ''; },
    name: function (i) { return now ? now.name(i) : ''; },
    /* o = {slug, game, title: () => text, back: () => leaves the room's page} */
    open: function (mount, o) { if (now) now.stop(); now = UI.code() ? player(mount, o) : host(mount, o); return now; },
    close: function () { if (now) now.stop(); now = null; ['table-on', 'table-lobby'].forEach(function (c) { body(c, false); }); }
  };
})();
