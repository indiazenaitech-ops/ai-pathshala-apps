/* Chowka Bara / Ashta Chamma: 5 x 5 board, four cowries, 2 to 4 seats (person, computer, or a person at another phone).
   The rules live in engine.js (pure functions); this file draws the board, animates, runs the turns and gives the shared part for
   separate phones what it needs (window.EDU_TABLE_GAME at the end). */
(function () {
  'use strict';
  var E = window.ChowkaEngine, SLUG = 'chowka-bara', store = EDU.store(SLUG), $ = EDU.$, t = EDU.t, el = EDU.el;
  var CVAR = ['var(--cb-red)', 'var(--cb-green)', 'var(--cb-yellow)', 'var(--cb-blue)'];
  var MEDALS = ['🥇', '🥈', '🥉', '4'], OPTS = ['off', 'human', 'cpu_easy', 'cpu_medium', 'cpu_hard'], VB = [-0.74, 6.48];

  EDU.init({ slug: SLUG, title: 'app_title', waKey: 'wa_game' });

  /* ---------------- settings + the person's own saved game ---------------- */
  var prefs = (function () { var p = store.get('prefs', null) || {}; return { sound: p.sound === true, auto: p.auto !== false, way: p.way !== false }; })();
  function savePrefs() { store.set('prefs', prefs); }
  function defaultSetup() {
    return { seats: [0, 1, 2, 3].map(function (c) { return { on: c === 0 || c === 2, type: c === 2 ? 'cpu' : 'human', level: 'medium', name: '' }; }), rules: E.normRules(null) };
  }
  function normSetup(s) {
    var d = defaultSetup();
    if (!s || !Array.isArray(s.seats) || s.seats.length !== 4) return d;
    d.seats = s.seats.map(function (x) { x = x || {}; return { on: !!x.on, type: x.type === 'cpu' ? 'cpu' : 'human', level: E.LEVELS.indexOf(x.level) >= 0 ? x.level : 'medium', name: String(x.name || '').slice(0, 20) }; });
    d.rules = E.normRules(s.rules);
    return d.seats.filter(function (x) { return x.on; }).length < 2 ? defaultSetup() : d;
  }
  var setup = normSetup(store.get('setup', null));
  function gameCfg(su) {
    var seats = [];
    su.seats.forEach(function (x, c) { if (x.on) seats.push({ c: c, name: x.name.trim(), type: x.type, level: x.level }); });
    return { seats: seats, rules: su.rules };
  }
  function ownGame() {      /* a saved game never has seats of other phones */
    var g = E.revive(store.get('game', null)); if (g) g.players.forEach(function (P) { if (P.type === 'away') P.type = 'human'; });
    return g || E.newGame(gameCfg(setup));
  }

  var S = ownGame(), table = false, own = null, names = [], who = [], view = 0;
  var busy = false, gen = 0, ticket = 0, acts = [], playing = null, flush = null, queue = [], fast = false, subFn = null, faces = null;
  var PLAY = null;      /* "How do you want to play?" (at the end) */
  function save() { if (!table) { store.set('game', S); if (PLAY) PLAY.draw(); } }

  /* ---------------- helpers ---------------- */
  function reduced() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function noAnim() { return fast || document.hidden || reduced(); }
  /* later(kind, fn): a short pause that a new game or position cancels. While the page is out of sight a turn runs through without pauses. */
  function later(kind, fn) {
    var my = gen, ms = { think: 620, more: 420, pick: 430, auto: 260, away: 380, results: 700 }[kind];
    function go() { if (my === gen) fn(); }
    if (document.hidden && kind !== 'think' && kind !== 'results') return go();
    setTimeout(go, fast ? 12 : reduced() ? Math.min(ms, 300) : ms);
  }
  function cur() { return S.players[S.turn]; }
  function pname(i) {
    var P = S.players[i], T = window.EDUTable; if (!P) return '';
    return (table && T && typeof T.name === 'function' && T.name(i)) || P.name || t('color_' + P.c);
  }
  function placeText(n) { return t('place_' + Math.min(4, Math.max(1, n))); }
  function put(node, text) { if (node.textContent !== text) node.textContent = text; }

  /* one throw: every shell falls on its own, open or closed, both equally likely (one random bit for each) */
  function chance() { try { var a = new Uint8Array(1); crypto.getRandomValues(a); return (a[0] & 1) / 2; } catch (e) { return Math.random(); } }
  function throwShells() {
    if (queue.length) return showing(queue.shift());
    return E.shells(table && typeof API.rnd === 'function' ? API.rnd : chance);
  }
  function showing(r) {      /* four shells that show the value r: which ones are open does not matter */
    var four = [0, 1, 2, 3].map(function (i) { return r < 5 && i < r; });
    return r < 4 ? EDU.shuffle(four) : four;
  }

  /* ---------------- sound (Web Audio, off until switched on) ---------------- */
  var actx = null;
  function beep(freq, delay, len, vol, type) {
    if (!prefs.sound || document.hidden) return;
    try {
      if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx = new AC(); }
      if (actx.state === 'suspended' && actx.resume) actx.resume();
      var t0 = actx.currentTime + (delay || 0), o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'triangle'; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + len + 0.03);
    } catch (e) { /* sound is optional */ }
  }
  function tune(list, step, len, vol) { list.forEach(function (f, i) { beep(f, i * step, len, vol); }); }
  var SFX = {
    toss: function () { for (var i = 0; i < 6; i++) beep(1500 + Math.random() * 1400, i * 0.06, 0.03, 0.05, 'square'); },
    step: function () { beep(760, 0, 0.045, 0.06); },
    capture: function () { beep(330, 0, 0.12, 0.12, 'sawtooth'); beep(196, 0.1, 0.22, 0.12, 'sawtooth'); },
    home: function () { tune([659.25, 880, 1174.66], 0.08, 0.16, 0.1); },
    big: function () { tune([1046.5, 1318.5], 0.08, 0.13, 0.08); },
    bad: function () { beep(220, 0, 0.25, 0.08, 'square'); },
    win: function () { tune([523.25, 659.25, 783.99, 1046.5], 0.11, 0.3, 0.12); }
  };
  function sfx(k) { if (prefs.sound) SFX[k](); }

  /* ---------------- board ---------------- */
  function N(n) { return String(Math.round(n * 1000) / 1000); }
  /* the board turned so that seat colour `view` sits at the bottom (a person at their own phone always plays from the bottom) */
  function turnXY(x, y) { var a = x - 2.5, b = y - 2.5, k, h; for (k = 0; k < view; k++) { h = a; a = b; b = -h; } return [a + 2.5, b + 2.5]; }
  function shape(c, x, y, s, cls) {
    function P(list) { return '<polygon class="' + cls + '" points="' + list.map(function (q) { return N(x + q[0] * s) + ',' + N(y + q[1] * s); }).join(' ') + '"/>'; }
    if (c === 0) return '<circle class="' + cls + '" cx="' + N(x) + '" cy="' + N(y) + '" r="' + N(s * 0.5) + '"/>';
    return P(c === 1 ? [[0, -0.62], [0.62, 0.45], [-0.62, 0.45]] : c === 2 ? [[-0.45, -0.45], [0.45, -0.45], [0.45, 0.45], [-0.45, 0.45]] : [[0, -0.66], [0.66, 0], [0, 0.66], [-0.66, 0]]);
  }
  function rect(x, y, w, h, cls, r) { return '<rect class="' + cls + '" x="' + N(x) + '" y="' + N(y) + '" width="' + N(w) + '" height="' + N(h) + '"' + (r ? ' rx="' + r + '"' : '') + '/>'; }
  function line(a, b, cls) { return '<line class="' + cls + '" x1="' + N(a[0]) + '" y1="' + N(a[1]) + '" x2="' + N(b[0]) + '" y2="' + N(b[1]) + '"/>'; }
  function drawBoard() {
    var h = [rect(-0.74, -0.74, 6.48, 6.48, 'b-mat', 0.22), rect(-0.62, -0.62, 6.24, 6.24, 'b-mat2', 0.16)], c, r, i;
    [[-0.37, -0.37], [5.37, -0.37], [5.37, 5.37], [-0.37, 5.37]].forEach(function (q) {      /* a small kolam in each corner */
      for (i = 0; i < 4; i++) h.push('<ellipse class="b-kolam" cx="' + N(q[0]) + '" cy="' + N(q[1] - 0.12) + '" rx=".055" ry=".11" transform="rotate(' + i * 90 + ' ' + N(q[0]) + ' ' + N(q[1]) + ')"/>');
      [[-0.17, -0.17], [0.17, -0.17], [0.17, 0.17], [-0.17, 0.17]].forEach(function (d) { h.push('<circle class="b-dot" cx="' + N(q[0] + d[0]) + '" cy="' + N(q[1] + d[1]) + '" r=".028"/>'); });
    });
    for (r = 0; r < 5; r++) for (c = 0; c < 5; c++) h.push(rect(c, r, 1, 1, c === 2 && r === 2 ? 'b-mid' : c > 0 && c < 4 && r > 0 && r < 4 ? 'b-in' : 'b-cell'));
    for (i = 0; i < 8; i++) h.push('<ellipse class="b-petal" cx="2.5" cy="2.24" rx=".095" ry=".2" transform="rotate(' + (i * 45 + 22.5) + ' 2.5 2.5)"/>');
    h.push(line([2.04, 2.04], [2.96, 2.96], 'b-x b-gold'), line([2.96, 2.04], [2.04, 2.96], 'b-x b-gold'));
    [0, 1, 2, 3].forEach(function (k) {
      var q = E.cellOf(k, 0), o = turnXY(q[0] + 0.5, q[1] + 0.5), x = o[0] - 0.5, y = o[1] - 0.5, seat = S.players.some(function (P) { return P.c === k; }), cl = 'b-x ' + (seat ? 'k' + k : 'b-x0');
      if (seat) h.push(rect(x, y, 1, 1, 'b-tint f' + k));
      h.push(line([x + 0.05, y + 0.05], [x + 0.95, y + 0.95], cl), line([x + 0.95, y + 0.05], [x + 0.05, y + 0.95], cl));
      if (seat) { var w = turnXY.apply(null, wait0(k)), flat = Math.abs(w[1] - 2.5) > Math.abs(w[0] - 2.5); h.push(rect(w[0] - (flat ? 1.24 : 0.29), w[1] - (flat ? 0.29 : 1.24), flat ? 2.48 : 0.58, flat ? 0.58 : 2.48, 'b-tray k' + k, 0.24)); }
    });
    for (i = 1; i < 5; i++) h.push(line([i, 0], [i, 5], 'b-line'), line([0, i], [5, i], 'b-line'));
    h.push(rect(0, 0, 5, 5, 'b-line2'), rect(1, 1, 3, 3, 'b-line2'));
    $('#bgLayer').innerHTML = h.join('').replace(/b-gold/g, 'b-petal');
  }
  /* the middle of the tray beside the board where the pawns of colour c wait */
  function wait0(c) { return [[2.5, 5.37], [-0.37, 2.5], [2.5, -0.37], [5.37, 2.5]][c]; }
  function slot(c, i, n) { var w = wait0(c), d = (i - (n - 1) / 2) * 0.59; return c % 2 ? turnXY(w[0], w[1] + d) : turnXY(w[0] + d, w[1]); }
  /* the way of the player on turn: once round the outer ring, then the inner ring the other way round, then the centre */
  function drawWay() {
    var P = cur(), h = [], pts = [], i, open = E.mayGoIn(S, S.turn);
    if (prefs.way && S.phase !== 'over') {
      for (i = 0; i <= E.HOME; i++) { var q = E.cellOf(P.c, i); pts.push(turnXY(q[0] + 0.5, q[1] + 0.5)); }
      var str = function (a) { return a.map(function (q) { return N(q[0]) + ',' + N(q[1]); }).join(' '); }, arrow = function (i) {
        var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
        h.push('<polyline class="way-a" points="' + str([[x - dx * 0.07 + dy * 0.1, y - dy * 0.07 - dx * 0.1], [x + dx * 0.05, y + dy * 0.05], [x - dx * 0.07 - dy * 0.1, y - dy * 0.07 + dx * 0.1]]) + '"/>');
      };
      h.push('<polyline class="way" points="' + str(pts.slice(0, E.LAST_OUT + 1)) + '"/><polyline class="way' + (open ? '' : ' shut') + '" points="' + str(pts.slice(E.LAST_OUT)) + '"/>');
      [0, 3, 6, 8, 11, 14].concat(open ? [15, 18, 20, 23] : []).forEach(arrow);
      if (!open) { var a = pts[E.LAST_OUT], b = pts[E.LAST_OUT + 1], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; h.push('<path class="way-lock2" d="M' + N(x - 0.065) + ' ' + N(y - 0.03) + 'v-.07a.065 .065 0 0 1 .13 0v.07"/>' + rect(x - 0.11, y - 0.04, 0.22, 0.17, 'way-lock', 0.03)); }
    }
    $('#wayLayer').innerHTML = h.join('');
  }
  function chip(c) {
    var s = el('span', { class: 'cb-chip', 'aria-hidden': 'true' });
    s.innerHTML = '<svg viewBox="-.5 -.5 1 1"><circle class="pw-out" r=".49"/><circle class="f' + c + '" r=".42"/>' + shape(c, 0, 0, 0.52, 'ink' + c) + '</svg>';
    return s;
  }

  /* ---------------- pawns ---------------- */
  function pawnEl(pl, k) { return document.getElementById('pw-' + pl + '-' + k); }
  function setP(g, x, y, s) { g._x = x; g._y = y; g._s = s; g.setAttribute('transform', 'translate(' + N(x) + ' ' + N(y) + ') scale(' + N(s) + ')'); }
  function buildPawns() {
    var h = [];
    S.players.forEach(function (P, i) {
      P.pawns.forEach(function (p, k) {
        h.push('<g class="pw" id="pw-' + i + '-' + k + '"><ellipse class="pw-sh" cx=".03" cy=".07" rx=".31" ry=".28"/><circle class="pw-out" r=".3"/><circle class="f' + P.c + '" r=".258"/><ellipse class="pw-hi" cx="-.03" cy="-.13" rx=".17" ry=".085"/>' + shape(P.c, 0, 0.01, 0.33, 'ink' + P.c) + '<g class="pw-ring"><circle r=".342"/><circle r=".342"/></g></g>');
      });
    });
    $('#pawnLayer').innerHTML = h.join('');
  }
  function centre(c, p) { var q = E.cellOf(c, p); return turnXY(q[0] + 0.5, q[1] + 0.5); }
  function placePawns() {
    var cells = {}, layer = $('#pawnLayer');
    S.players.forEach(function (P, i) {
      P.pawns.forEach(function (p, k) {
        var g = pawnEl(i, k); if (!g) return;
        if (p < 0) { var s = slot(P.c, k, P.pawns.length); setP(g, s[0], s[1], 0.84); } else { var a = E.absOf(P.c, p); (cells[a] = cells[a] || []).push([g, centre(P.c, p)]); }
      });
    });
    Object.keys(cells).forEach(function (a) {
      var l = cells[a], n = l.length, side = n < 2 ? 1 : n < 5 ? 2 : n < 10 ? 3 : 4, step = [0, 0, 0.46, 0.32, 0.245][side], sc = [0, 1.12, 0.74, 0.52, 0.39][side], rows = Math.ceil(n / side);
      l.forEach(function (it, j) { var r = Math.floor(j / side), inRow = r === rows - 1 ? n - r * side : side; setP(it[0], it[1][0] + (j % side - (inRow - 1) / 2) * step, it[1][1] + (r - (rows - 1) / 2) * step, sc); });
    });
    S.players[S.turn].pawns.forEach(function (p, k) { var g = pawnEl(S.turn, k); if (g) layer.appendChild(g); });
  }
  /* A pawn along the points, one square at a time with a small hop. Finishes at once when the page goes out of sight. */
  function animate(g, pts, ms, onStep, cb) {
    var my = gen, over = false, last = pts[pts.length - 1], from = [g._x, g._y], i = 0, t0 = null, s0 = g._s;
    function end() { if (over) return; over = true; if (flush === end) flush = null; if (my !== gen) return; setP(g, last[0], last[1], 1); cb(); }
    if (noAnim()) return end();
    flush = end;
    requestAnimationFrame(function frame(ts) {
      if (over || my !== gen) return;
      if (t0 === null) t0 = ts;
      var k = (ts - t0) / ms;
      while (k >= 1 && i < pts.length) { from = pts[i]; i++; t0 += ms; k = (ts - t0) / ms; s0 = 1; if (onStep) onStep(); }
      if (i >= pts.length) return end();
      var e = Math.max(0, k);
      setP(g, from[0] + (pts[i][0] - from[0]) * e, from[1] + (pts[i][1] - from[1]) * e - Math.sin(e * Math.PI) * 0.16, s0 + (1 - s0) * e + Math.sin(e * Math.PI) * 0.14);
      requestAnimationFrame(frame);
    });
  }

  /* ---------------- shells ---------------- */
  var shellEls = [0, 1, 2, 3].map(function () {
    var s = el('span', { class: 'cb-shell' });
    s.innerHTML = '<svg viewBox="0 0 60 80" focusable="false"><use class="c" href="#cb-closed"/><use class="o" href="#cb-open"/></svg>';
    $('#shells').appendChild(s); return s;
  });
  function showShells(four, tilt) { shellEls.forEach(function (s, i) { s.classList.toggle('open', !!four[i]); if (tilt) s.style.setProperty('--a', EDU.randInt(-16, 16) + 'deg'); }); }
  function shellAnim(four, cb) {
    var btn = $('#rollBtn'), my = gen, over = false, n = 0;
    function end() { if (over) return; over = true; if (flush === end) flush = null; btn.classList.remove('rolling'); if (my !== gen) return; faces = four; showShells(four, true); cb(); }
    if (noAnim()) return end();
    flush = end; btn.classList.add('rolling');
    (function spin() { if (over || my !== gen) return btn.classList.remove('rolling'); if (n++ > 6) return end(); showShells([0, 0, 0, 0].map(function () { return Math.random() < 0.5; })); setTimeout(spin, 78); })();
  }

  /* ---------------- turns ---------------- */
  function castNow(four, then) {
    var v = E.valueOf(four), my = gen; busy = true; subFn = null; render(); sfx('toss');
    shellAnim(four, function () {
      var pl = S.turn, res = E.cast(S, v);
      S = seated(res.state); if (S.phase !== 'move') acts.push([v, -1]);
      save(); busy = false; tell(res.events); if (my === gen) then(pl, res.events);
    });
  }
  function moveNow(k, then) {
    var m = S.moves.filter(function (x) { return x.t === k; })[0]; if (!m) return;
    var pl = S.turn, c = cur().c, r = S.dice, res = E.move(S, k), g = pawnEl(pl, k), way = E.pathOf(S, pl, m.from, r); busy = true; render();
    g.parentNode.appendChild(g);
    animate(g, way.map(function (p) { return centre(c, p); }), 165, function () { sfx('step'); }, function () {
      var caps = res.events.filter(function (e) { return e.k === 'capture'; });
      if (caps.length) sfx('capture');
      (function next() {      /* the pawns that were cut go back to their tray, one after the other */
        var e = caps.shift(); if (e) return animate(pawnEl(e.victim, e.t), [slot(S.players[e.victim].c, e.t, S.players[e.victim].pawns.length)], 340, null, next);
        S = seated(res.state); acts.push([r, k]); save(); busy = false; tell(res.events); then(pl, res.events);
      })();
    });
  }
  function ended(evs) { return evs.some(function (e) { return e.k === 'turn' || e.k === 'over'; }); }
  /* after a throw or a move of a seat on this device */
  function after(pl, evs) {
    render();
    if (ended(evs)) {
      var a = acts, my = gen; acts = [];
      if (table && S.players[pl].type !== 'away' && typeof API.onTurn === 'function') { API.onTurn(a, E.pack(S)); if (my !== gen || busy || playing) return; }      /* may set a new rnd, load a position or play the next turn */
    }
    if (S.phase === 'over') later('results', showResults); else schedule(ended(evs));
  }
  function doThrow() { if (!busy && S.phase === 'throw') castNow(throwShells(), after); }
  function doMove(k) { if (!busy && S.phase === 'move') moveNow(k, after); }
  function schedule(fresh) {
    var no = ++ticket;      /* only the newest one counts: the shared part may start the next turn while this one is still being told */
    if (S.phase === 'over' || busy || playing) return;
    var P = cur();
    if (P.type === 'cpu') later(S.phase === 'throw' ? (fresh === false ? 'more' : 'think') : 'pick', function () {
      if (busy || no !== ticket) return; if (S.phase === 'throw') return doThrow();
      var m = E.choose(S, cur().level); if (m) doMove(m.t);
    });
    else if (P.type === 'human' && S.phase === 'move' && prefs.auto) {
      var d = E.distinct(S.moves); if (d.length === 1) later('auto', function () { if (no === ticket) doMove(d[0].t); });
    }
  }
  function mine() { return cur().type === 'human' && S.phase !== 'over'; }
  function humanThrow() { if (mine()) doThrow(); }
  function humanPick(k) { if (mine()) doMove(k); }

  function tell(evs) {
    var parts = [];
    evs.forEach(function (e) {
      if (e.k === 'cast' && e.r > 3) { parts.push(function () { return t('nm_' + e.r) + '!'; }); sfx('big'); }
      else if (e.k === 'three') { parts.push(function () { return t('ev_three', { name: pname(e.pl) }); }); sfx('bad'); }
      else if (e.k === 'nomove') parts.push(function () { return t('ev_nomove', { name: pname(e.pl), r: e.r }); });
      else if (e.k === 'capture') parts.push(function () { return t('ev_capture', { name: pname(e.pl), victim: pname(e.victim) }); });
      else if (e.k === 'open') parts.push(function () { return t('ev_open', { name: pname(e.pl) }); });
      else if (e.k === 'lap') parts.push(function () { return t('ev_lap', { name: pname(e.pl) }); });
      else if (e.k === 'home') { parts.push(function () { return t('ev_home', { name: pname(e.pl) }); }); sfx('home'); }
      else if (e.k === 'finish') parts.push(function () { return t('ev_finish', { name: pname(e.pl), place: placeText(e.place) }); });
      else if (e.k === 'again') parts.push(function () { return t('ev_again'); });
      else if (e.k === 'over') sfx('win');
    });
    if (!parts.length && evs.some(function (e) { return e.k === 'move'; })) { var l = S.log[S.log.length - 1]; if (l) parts.push(function () { return logText(l); }); }
    subFn = parts.length ? function () { return parts.map(function (f) { return f(); }).join(' '); } : null;
  }

  /* ---------------- rendering ---------------- */
  var RULE_ORDER = ['cut', 'again', 'capBonus', 'three', 'safe', 'exact', 'pairs', 'first'];
  function ruleLines(R) {
    var out = [t('pawns_label') + ': ' + R.pawns, t('enter_label') + ': ' + t('en_' + R.enter)];
    RULE_ORDER.forEach(function (k) {
      if (k === 'three' && !R.again) return;
      if (R[k]) out.push(t('rk_' + k)); else if (k === 'cut' || k === 'exact' || k === 'first') out.push(t({ cut: 'r_nocut', exact: 'r_noexact', first: 'r_playon' }[k]));
    });
    return out;
  }
  function logText(e) { return t('log_' + e.k, { name: pname(e.pl), r: e.r, victim: pname(e.victim), place: e.place ? placeText(e.place) : '' }); }
  function typeText(i) {
    var P = S.players[i], x = table && window.EDUTable && typeof EDUTable.tag === 'function' && EDUTable.tag(i);
    return x || (P.type === 'cpu' ? t('type_cpu_' + P.level) : t('type_human'));
  }
  function render() {
    var game = $('#game'), P = cur(), over = S.phase === 'over', my = mine(), can = my && S.phase === 'throw' && !busy, pick = my && S.phase === 'move' && !busy;
    game.style.setProperty('--pc', CVAR[P.c]); game.setAttribute('data-phase', S.phase); game.setAttribute('data-turn', S.turn);
    var btn = $('#rollBtn'), had = document.activeElement === btn;
    btn.disabled = !can; btn.classList.toggle('ready', can); if (had && can) btn.focus();
    if (!busy && !faces) { faces = showing(S.dice || 4); showShells(faces); }
    var res = $('#res'); res.innerHTML = '';
    if (can) res.appendChild(el('em', { text: t('throw_btn') }));
    else if (!busy && S.dice) { res.appendChild(el('b', { text: S.dice })); if (S.dice > 3) res.appendChild(el('i', { text: t('nm_' + S.dice) })); }

    put($('#msgMain'), over ? t('msg_over', { name: pname(S.places[0]) }) : table && P.type !== 'human' ? (window.EDUTable ? EDUTable.tr('away', { name: pname(S.turn) }) : pname(S.turn))
      : P.type === 'cpu' ? t('msg_cpu', { name: pname(S.turn) })
        : pick ? t('msg_pick', { name: pname(S.turn), r: S.dice }) : t('msg_throw', { name: pname(S.turn) }));
    put($('#msgSub'), subFn ? subFn() : '');

    var ul = $('#players'); ul.innerHTML = ''; ul.style.setProperty('--n', S.players.length); ul.classList.toggle('many', S.players.length > 2);
    S.players.forEach(function (Q, i) {
      var n = { w: 0, o: 0, i: 0, h: 0 }, open = E.mayGoIn(S, i);
      Q.pawns.forEach(function (p) { n[p < 0 ? 'w' : p <= E.LAST_OUT ? 'o' : p < E.HOME ? 'i' : 'h']++; });
      var tip = t('pos_aria', { w: n.w, o: n.o, i: n.i, h: n.h }) + (Q.place ? '' : ' · ' + t(open ? 'in_yes' : 'in_no'));
      var li = el('li', { class: 'cb-p' + (i === S.turn && !over ? ' now' : ''), id: 'pl-' + i, style: { '--pc': CVAR[Q.c] }, title: tip },
        el('span', { class: 'cb-p1' }, chip(Q.c), el('span', { class: 'cb-pn no-i18n', dir: 'auto', text: pname(i) })),
        el('span', { class: 'cb-pt', text: typeText(i) }),
        el('span', { class: 'cb-ph', 'aria-hidden': 'true' }, el('span', null, chip(Q.c), Q.place ? [el('span', { class: Q.place < 4 ? 'cb-md' : 'cb-md cb-md4', text: Q.place < 4 ? MEDALS[Q.place - 1] : '4' }), ' ', el('span', { class: 'cb-plt', text: placeText(Q.place) })] : [el('span', { class: 'cb-hs', text: '🏠' }), n.h + '/' + Q.pawns.length]), Q.place ? null : el('span', { class: 'cb-lock', text: open ? '🔓' : '🔒' })),
        el('span', { class: 'cb-sr', text: (Q.place ? placeText(Q.place) + ' · ' : '') + tip }));
      if (i === S.turn && !over) li.setAttribute('aria-current', 'true');
      ul.appendChild(li);
    });

    /* where the pawns can go, and a button over each square with a pawn that can move */
    var picks = $('#picks'), hl = [], ok = {}, focus = picks.contains(document.activeElement); picks.innerHTML = '';
    if (pick) {
      S.moves.forEach(function (m) { ok[m.t] = 1; });
      E.distinct(S.moves).forEach(function (m, j) {
        var to = centre(P.c, m.to), at = m.from < 0 ? turnXY.apply(null, wait0(P.c)) : centre(P.c, m.from), wide = m.from < 0 ? 2.5 : 1, tall = m.from < 0 ? 0.72 : 1, h;
        if (m.from < 0 && Math.abs(at[0] - 2.5) > Math.abs(at[1] - 2.5)) { h = wide; wide = tall; tall = h; }
        hl.push('<rect class="dest' + (m.cap.length ? ' cut' : '') + '" id="dest-' + j + '" x="' + N(to[0] - 0.44) + '" y="' + N(to[1] - 0.44) + '" width=".88" height=".88" rx=".12"/>');
        var say = [t(m.from < 0 ? 'pick_in' : 'pick_aria', { n: m.t + 1, r: S.dice })].concat(m.home ? [t('pick_home')] : [], m.lap ? [t('pick_lap')] : [], m.cap.length ? [t('pick_cut', { victim: pname(m.cap[0].pl) })] : []);
        var b = el('button', { type: 'button', class: 'cb-pick', id: 'pick-' + m.t, 'aria-label': say.join(' · '), onclick: function () { humanPick(m.t); },
          style: { left: (at[0] - wide / 2 - VB[0]) / VB[1] * 100 + '%', top: (at[1] - tall / 2 - VB[0]) / VB[1] * 100 + '%', width: wide / VB[1] * 100 + '%', height: tall / VB[1] * 100 + '%' } });
        ['mouseenter', 'focus'].forEach(function (x) { b.addEventListener(x, function () { mark(j); }); }); ['mouseleave', 'blur'].forEach(function (x) { b.addEventListener(x, function () { mark(-1); }); });
        picks.appendChild(b);
      });
    }
    $('#hlLayer').innerHTML = hl.join('');
    if (focus || (pick && had)) { var f = picks.firstChild || btn; if (f && !f.disabled) f.focus(); }
    S.players.forEach(function (Q, i) { Q.pawns.forEach(function (p, k) { var g = pawnEl(i, k); if (g) g.classList.toggle('can', !!(pick && i === S.turn && ok[k])); }); });
    if (!busy) { placePawns(); drawWay(); }

    var rl = $('#rulesList'); rl.innerHTML = ''; ruleLines(S.rules).forEach(function (s) { rl.appendChild(el('li', { text: s })); });
    var lg = $('#log'), items = S.log.slice(-30).reverse(); lg.innerHTML = '';
    if (!items.length) lg.appendChild(el('li', { class: 'muted', text: t('log_empty') }));
    items.forEach(function (e) { lg.appendChild(el('li', null, S.players[e.pl] ? chip(S.players[e.pl].c) : null, el('span', { text: logText(e) }))); });
    drawBars($('#sideBars'), $('#sideStats'));
    $('#resultsBtn').hidden = !over;
    [['sound', '#soundBtn'], ['auto', '#autoBtn'], ['way', '#wayBtn']].forEach(function (x) { $(x[1]).setAttribute('aria-pressed', prefs[x[0]] ? 'true' : 'false'); });
    $('#soundIc').textContent = prefs.sound ? '🔊' : '🔇';
  }
  function mark(j) { EDU.$$('#hlLayer .dest').forEach(function (d, i) { d.classList.toggle('on', i === j); }); }
  function drawBars(box, txt) {
    var st = S.stats, total = st.reduce(function (a, b) { return a + b; }, 0), top = Math.max.apply(null, st.map(function (n, i) { return Math.max(n, total * E.WAYS[E.THROWS[i]] / 16); }).concat([1]));
    box.innerHTML = '';
    st.forEach(function (n, i) {
      var due = total * E.WAYS[E.THROWS[i]] / 16;
      box.appendChild(el('div', { class: 'cb-bar' }, el('b', { text: EDU.fmt(n) }), el('i', null, el('u', { style: { height: n / top * 100 + '%' } }), total ? el('s', { style: { bottom: due / top * 100 + '%' } }) : null), el('span', { text: String(E.THROWS[i]) })));
    });
    txt.textContent = total ? t('stats_text', { n: EDU.fmt(st[3] + st[4]), total: EDU.fmt(total) }) + ' ' + t('stats_line') : t('stats_none');
  }
  function drawWays() {      /* the 16 ways four shells can fall, sorted by their value */
    var box = $('#ways'); box.innerHTML = '';
    E.THROWS.forEach(function (v) {
      var list = el('div'), m, i;
      for (m = 0; m < 16; m++) {
        var four = [m & 1, m & 2, m & 4, m & 8].map(Boolean); if (E.valueOf(four) !== v) continue;
        var h = ''; for (i = 0; i < 4; i++) h += '<ellipse class="' + (four[i] ? 'w-o' : 'w-c') + '" cx="' + (6 + i * 12) + '" cy="8" rx="4.4" ry="6.4"/>' + (four[i] ? '<line class="w-s" x1="' + (6 + i * 12) + '" y1="4.5" x2="' + (6 + i * 12) + '" y2="11.500"/>' : '');
        var s = el('span', { style: { width: '100%', display: 'grid', placeItems: 'center' } }); s.innerHTML = '<svg viewBox="0 0 48 16">' + h + '</svg>'; list.appendChild(s);
      }
      box.appendChild(el('div', { class: 'cb-way' }, el('b', { text: String(v) }), list, el('small', { text: E.WAYS[v] + '/16' })));
    });
  }

  /* ---------------- dialogs ---------------- */
  function openDlg(d) { if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else { d.setAttribute('open', ''); d.classList.add('cb-fallback'); } }
  function closeDlg(d) { if (typeof d.close === 'function') { if (d.open) d.close(); } else d.removeAttribute('open'); }
  function closeAll() { ['#setupDlg', '#askDlg', '#resultsDlg'].forEach(function (x) { closeDlg($(x)); }); }
  var draft = null;
  function buildSetup() {
    var rows = $('#seatRows'); rows.innerHTML = '';
    draft.seats.forEach(function (x, c) {
      var sel = el('select', { id: 'seat-' + c, 'aria-label': t('seat_who', { color: t('color_' + c) }) }, OPTS.map(function (o) { return el('option', { value: o, text: t('opt_' + o) }); }));
      sel.value = !x.on ? 'off' : x.type === 'human' ? 'human' : 'cpu_' + x.level;
      var inp = el('input', { type: 'text', id: 'name-' + c, maxlength: '20', autocomplete: 'off', class: 'no-i18n', dir: 'auto', placeholder: t('color_' + c), 'aria-label': t('seat_name', { color: t('color_' + c) }) });
      inp.value = x.name; inp.disabled = !x.on;
      var row = el('div', { class: 'cb-seat' + (x.on ? '' : ' off') }, chip(c), sel, inp);
      sel.addEventListener('change', function () {
        var v = sel.value; x.on = v !== 'off';
        if (v === 'human') x.type = 'human'; else if (x.on) { x.type = 'cpu'; x.level = v.slice(4); }
        inp.disabled = !x.on; row.classList.toggle('off', !x.on); seatInfo();
      });
      inp.addEventListener('input', function () { x.name = inp.value.slice(0, 20); });
      rows.appendChild(row);
    });
    var en = $('#rule-enter'); en.innerHTML = ''; E.ENTER.forEach(function (k) { en.appendChild(el('option', { value: k, text: t('en_' + k) })); });
    en.value = draft.rules.enter; $('#rule-pawns').value = String(draft.rules.pawns);
    var rc = $('#ruleChecks'); rc.innerHTML = '';
    RULE_ORDER.forEach(function (k) {
      var cb = el('input', { type: 'checkbox', id: 'rule-' + k }); cb.checked = !!draft.rules[k];
      cb.addEventListener('change', function () { draft.rules[k] = cb.checked; });
      rc.appendChild(el('label', { class: 'check', for: 'rule-' + k }, cb, el('span', { text: t('rk_' + k) })));
    });
    EDU.$$('#presets [data-preset]').forEach(function (b) { var p = b.getAttribute('data-preset'); b.textContent = p === 'cpu' ? t('preset_cpu') : t('preset_n', { n: p }); });
    seatInfo();
  }
  function seatInfo() {
    var n = draft.seats.filter(function (x) { return x.on; }).length;
    put($('#seatInfo'), n < 2 ? t('need_two') : t('seat_count', { n: n })); $('#seatInfo').classList.toggle('bad', n < 2); $('#startBtn').disabled = n < 2;
  }
  function openSetup() { if (table) return; draft = JSON.parse(JSON.stringify(setup)); buildSetup(); openDlg($('#setupDlg')); }
  /* a new position on the board; whatever was moving stops */
  function show(state) {
    var p = playing; gen++; playing = null; flush = null; busy = false; acts = []; subFn = null; faces = null; S = state;
    $('#rollBtn').classList.remove('rolling');
    var me = table ? S.players.filter(function (P) { return P.type === 'human'; }) : []; if (me.length === 1) view = me[0].c; else if (!table) view = 0;      /* between two turns nobody may be 'me': the board stays as it is */
    drawBoard(); buildPawns(); render();
    if (p) p(false);
  }
  function startGame(su) {
    setup = normSetup(su); store.set('setup', setup);
    show(E.newGame(gameCfg(setup))); save(); schedule();
  }
  function inProgress() { return S.phase !== 'over' && S.log.length > 0; }
  function showResults() {
    if (S.phase !== 'over') return;
    put($('#resWin'), '🏆 ' + t('win_text', { name: pname(S.places[0]) }));
    var ol = $('#resPlaces'); ol.innerHTML = '';
    S.places.forEach(function (i, k) { ol.appendChild(el('li', null, el('span', { class: 'md', 'aria-hidden': 'true', text: MEDALS[k] }), chip(S.players[i].c), el('span', { class: 'nm no-i18n', dir: 'auto', text: pname(i) }), el('span', { class: 'pl', text: placeText(k + 1) }))); });
    drawBars($('#resBars'), $('#resStats')); openDlg($('#resultsDlg'));
  }

  /* ---------------- wiring ---------------- */
  $('#rollBtn').addEventListener('click', humanThrow);
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.querySelector('dialog[open], .edu-sheet.is-on') || document.body.classList.contains('table-lobby')) return;
    if (/^[1-4]$/.test(e.key) && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return humanPick(+e.key - 1);
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON|A|SUMMARY)$/.test(e.target.tagName || '')) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); humanThrow(); }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && flush) flush(); });
  $('#newBtn').addEventListener('click', function () { if (inProgress()) openDlg($('#askDlg')); else openSetup(); });
  $('#askYes').addEventListener('click', function () { closeDlg($('#askDlg')); openSetup(); });
  $('#askNo').addEventListener('click', function () { closeDlg($('#askDlg')); });
  ['#setupX', '#setupCancel'].forEach(function (x) { $(x).addEventListener('click', function () { closeDlg($('#setupDlg')); }); });
  $('#startBtn').addEventListener('click', function () { if (draft.seats.filter(function (x) { return x.on; }).length < 2) return; closeDlg($('#setupDlg')); startGame(draft); });
  $('#usualRules').addEventListener('click', function () { draft.rules = E.normRules(null); buildSetup(); });
  $('#rule-pawns').addEventListener('change', function () { draft.rules.pawns = +this.value; });
  $('#rule-enter').addEventListener('change', function () { draft.rules.enter = this.value; });
  $('#presets').addEventListener('click', function (e) {
    var b = e.target.closest('[data-preset]'); if (!b) return;
    var p = b.getAttribute('data-preset');
    draft.seats.forEach(function (x, c) { if (p === 'cpu') { x.on = c % 2 === 0; x.type = c === 0 ? 'human' : 'cpu'; } else { x.on = +p === 2 ? c % 2 === 0 : c < +p; x.type = 'human'; } });
    buildSetup();
  });
  $('#resultsBtn').addEventListener('click', showResults);
  $('#resX').addEventListener('click', function () { closeDlg($('#resultsDlg')); });
  $('#againBtn').addEventListener('click', function () { closeDlg($('#resultsDlg')); startGame(setup); });
  $('#resNew').addEventListener('click', function () { closeDlg($('#resultsDlg')); openSetup(); });
  $('#soundBtn').addEventListener('click', function () { prefs.sound = !prefs.sound; savePrefs(); render(); sfx('step'); });
  $('#autoBtn').addEventListener('click', function () { prefs.auto = !prefs.auto; savePrefs(); render(); if (prefs.auto && mine()) schedule(); });
  $('#wayBtn').addEventListener('click', function () { prefs.way = !prefs.way; savePrefs(); render(); });
  $('#fsBtn').addEventListener('click', function () { EDU.fullscreen($('#game')); });
  EDU.onLang(function () { render(); if ($('#setupDlg').open && draft) buildSetup(); if ($('#resultsDlg').open) showResults(); });

  /* ---------------- one game on several phones (the shared part comes from outside) ---------------- */
  var KINDS = { me: 'human', cpu: 'cpu', away: 'away' };
  /* who plays each seat, put onto a position (a position never carries it) */
  function seated(state) {
    if (table) state.players.forEach(function (P, i) { P.type = KINDS[who[i]] || 'away'; P.level = 'medium'; P.name = names[i] || ''; });
    return state;
  }
  function putTable(state, kinds) {
    if (!table) { own = S; table = true; view = 0; }
    who = kinds.slice(); ['#setupDlg', '#askDlg'].concat(state.phase === 'over' ? [] : ['#resultsDlg']).forEach(function (x) { closeDlg($(x)); });
    show(seated(state)); schedule();
  }
  var API = window.EDU_TABLE_GAME = {
    min: 2, max: 4, onTurn: null, rnd: null,
    /* seats = [{ name, kind }] in playing order, with the house rules set on this device; two players sit opposite each other */
    start: function (seats) {
      var cs = [[0, 2], [0, 1, 2], [0, 1, 2, 3]][seats.length - 2]; if (!cs) return false;
      names = seats.map(function (x) { return String(x.name || '').slice(0, 24); }); view = 0;
      putTable(E.newGame({ seats: cs.map(function (c) { return { c: c }; }), rules: setup.rules }), seats.map(function (x) { return x.kind; })); return true;
    },
    load: function (state, kinds) {
      var s = E.revive(state); if (!s || s.phase === 'move' || !Array.isArray(kinds) || kinds.length !== s.players.length) return false;
      if (names.length !== kinds.length) names = [];
      putTable(s, kinds); return true;
    },
    kinds: function (kinds) { if (table && kinds.length === S.players.length) { who = kinds.slice(); seated(S); if (!busy) render(); } },
    state: function () { return E.pack(S); },
    turn: function (state) { return state && state.phase !== 'over' && state.players && state.players[state.turn] ? state.turn : -1; },
    check: function (state, list, rnd) { return E.check(state, list, typeof rnd === 'function' ? rnd : null); },
    play: function (list, done) {
      done = typeof done === 'function' ? done : function () { };
      if (!table || busy || playing || S.phase !== 'throw' || cur().type !== 'away' || !E.check(E.pack(S), list)) return done(false);
      var i = 0; playing = done; list = list.map(function (a) { return a.slice(); });
      function step() {
        var a = list[i++];
        castNow(showing(a[0]), function (pl, evs) { render(); if (S.phase === 'move') later('away', function () { moveNow(a[1], next); }); else next(pl, evs); });
      }
      function next(pl, evs) {
        render(); if (!ended(evs)) return later('more', step);
        var my = gen; acts = []; playing = null; done(true); if (my !== gen || busy || playing) return;      /* a new position, or the next turn is already on its way */
        if (S.phase === 'over') later('results', showResults); else schedule();
      }
      step();
    },
    leave: function () {
      if (!table) return; table = false; names = []; who = []; closeAll();
      var g = own || ownGame(); own = null; show(g); schedule();
    }
  };

  /* Test hook (tools/tests/chowka-bara.test.js): the next throws, no pauses, a position. Normal play never uses it. */
  window.__gameTest = {
    setThrows: function (a) { queue = (a || []).filter(function (v) { return E.THROWS.indexOf(v) >= 0; }); },
    fast: function (on) { fast = on !== false; },
    state: function () { return JSON.parse(JSON.stringify(S)); },
    load: function (s) { var R = E.revive(s); if (!R) return false; show(R); save(); schedule(); return true; }
  };

  drawWays(); show(S); schedule();
  /* "How do you want to play?" (shared/play.js) */
  function preset(n) {      /* n people, or one person and the computer (0); names and house rules stay */
    var d = JSON.parse(JSON.stringify(setup));
    d.seats.forEach(function (x, c) { x.on = n === 0 || n === 2 ? (c === 0 || c === 2) : c < n; x.type = n === 0 && c === 2 ? 'cpu' : 'human'; });
    startGame(d);
  }
  function people() { return S.players.filter(function (P) { return P.type === 'human'; }).length; }
  PLAY = EDUPlay({
    before: $('#game'), ways: [{ id: 'one', n: [2, 4], counts: [2, 3, 4], pick: function (n) { preset(n || 2); } }, { id: 'cpu', pick: function () { preset(0); } }],
    now: function () { return people() > 1 ? 'one' : 'cpu'; }, count: function () { return people() === S.players.length ? people() : 0; },
    begun: function () { return S.stats.some(function (n) { return n > 0; }); }, over: function () { return S.phase === 'over'; }
  });
  EDULive.table({ slug: SLUG, game: API, play: PLAY, button: $('#tbDoor'), before: $('#game') });
})();
