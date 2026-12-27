/* Chowka Bara / Ashta Chamma: rules engine, pure functions, no DOM.  state + throw -> legal moves -> new state.
   Used by app.js in the browser (window.ChowkaEngine) and by node test scripts (module.exports).

   Board: 5 x 5 squares, [col, row] with row 0 = top. RING lists the 16 outer squares anti-clockwise, starting at the crossed
   square at the bottom; INNER lists the 8 squares around the centre clockwise. Seats sit clockwise around the board:
   red (bottom), green (left), yellow (top), blue (right). Each one starts on the crossed square of its own side.

   Pawn progress p: -1 = waiting beside the board, 0..15 = outer ring (0 = own crossed square), 16..23 = inner ring, 24 = centre.

   Throw: four cowries, the number of open shells = steps, all closed = 8. So 1, 2, 3, 4 or 8.

   Rules (the usual family rules; every house rule is a switch in state.rules):
     pawns     2, 3 or 4 pawns for each player
     enter     which throw brings a pawn in: 'any' (it walks on from its crossed square at once), '48' (only 4 or 8: the pawn is
               put on its crossed square), '148' (1, 4 or 8, the same way)
     cut       the inner ring opens for a player only after this player has cut a pawn; until then the pawns go round the outer ring again
     again     4 and 8 give another throw
     capBonus  cutting a pawn gives another throw
     three     the third 4 or 8 in a row is lost and the turn ends (moves already made stay)
     safe      no cutting on the crossed squares
     exact     the exact number is needed for the centre
     pairs     "gatti": two pawns of one colour on a normal square of the outer ring cannot be cut or passed by others
     first     the game stops when the first player has all pawns in the centre
   One move earns at most one more throw. */
(function (root) {
  'use strict';

  var LEVELS = ['easy', 'medium', 'hard'], ENTER = ['any', '48', '148'], THROWS = [1, 2, 3, 4, 8];
  var WAYS = { 1: 4, 2: 6, 3: 4, 4: 1, 8: 1 };          /* of the 16 ways four shells can fall */
  var START = [0, 12, 8, 4], INSTART = [0, 2, 4, 6];    /* red bottom, green left, yellow top, blue right */
  var LAST_OUT = 15, LAST_IN = 23, HOME = 24, OUT = 16, LOG_MAX = 40, LOG_PACK = 10;
  var RING = [[2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [3, 0], [2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4]];
  var INNER = [[1, 3], [1, 2], [1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [2, 3]];
  var DEFAULT_RULES = { pawns: 4, enter: 'any', cut: true, again: true, capBonus: true, three: true, safe: true, exact: true, pairs: false, first: false };
  var SWITCHES = ['cut', 'again', 'capBonus', 'three', 'safe', 'exact', 'pairs', 'first'];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function int(v, lo, hi) { return typeof v === 'number' && v === Math.floor(v) && v >= lo && v <= hi; }
  function normRules(r) {
    var o = {}; r = r || {};
    o.pawns = int(r.pawns, 2, 4) ? r.pawns : DEFAULT_RULES.pawns;
    o.enter = ENTER.indexOf(r.enter) >= 0 ? r.enter : DEFAULT_RULES.enter;
    SWITCHES.forEach(function (k) { o[k] = typeof r[k] === 'boolean' ? r[k] : DEFAULT_RULES[k]; });
    return o;
  }

  /* cfg = { seats: [{ c: 0..3, name, type: 'human'|'cpu'|'away', level }], rules }. Seats play in the order of their colours. */
  function newGame(cfg) {
    cfg = cfg || {};
    var used = {}, rules = normRules(cfg.rules), seats = (cfg.seats || []).filter(function (s) {
      var ok = s && int(s.c, 0, 3) && !used[s.c]; if (ok) used[s.c] = 1; return ok;
    }).sort(function (a, b) { return a.c - b.c; });
    if (seats.length < 2) seats = [{ c: 0 }, { c: 2 }];
    return {
      v: 1, rules: rules, turn: 0, phase: 'throw', dice: 0, run: 0, turnNo: 1, moves: [], places: [], stats: [0, 0, 0, 0, 0], log: [],
      players: seats.map(function (s) {
        var pawns = []; for (var i = 0; i < rules.pawns; i++) pawns.push(-1);
        return { c: s.c, name: String(s.name || '').slice(0, 24), type: s.type === 'cpu' || s.type === 'away' ? s.type : 'human',
          level: LEVELS.indexOf(s.level) >= 0 ? s.level : 'medium', pawns: pawns, cut: false, place: 0 };
      })
    };
  }

  /* A saved or received position -> a clean copy, or null when it is not a usable game. */
  function revive(s) {
    try {
      if (!s || s.v !== 1 || !Array.isArray(s.players) || s.players.length < 2 || s.players.length > 4) return null;
      if (['throw', 'move', 'over'].indexOf(s.phase) < 0 || !int(s.turn, 0, s.players.length - 1)) return null;
      var rules = normRules(s.rules), last = -1, i, k;
      var S = { v: 1, rules: rules, turn: s.turn, phase: s.phase, dice: THROWS.indexOf(s.dice) >= 0 ? s.dice : 0, run: int(s.run, 0, 9) ? s.run : 0,
        turnNo: int(s.turnNo, 1, 1e6) ? s.turnNo : 1, moves: [], places: [], stats: [0, 0, 0, 0, 0], log: [], players: [] };
      for (i = 0; i < s.players.length; i++) {
        var P = s.players[i];
        if (!P || !int(P.c, 0, 3) || P.c <= last || !Array.isArray(P.pawns) || P.pawns.length !== rules.pawns) return null;
        last = P.c;
        for (k = 0; k < P.pawns.length; k++) if (!int(P.pawns[k], -1, HOME)) return null;
        S.players.push({ c: P.c, name: String(P.name || '').slice(0, 24), type: P.type === 'cpu' || P.type === 'away' ? P.type : 'human',
          level: LEVELS.indexOf(P.level) >= 0 ? P.level : 'medium', pawns: P.pawns.slice(), cut: P.cut === true, place: int(P.place, 1, 4) ? P.place : 0 });
      }
      var done = S.players.filter(function (P) { return P.place; });
      if (S.phase !== 'over' && (S.players[S.turn].place || done.length > S.players.length - 2)) return null;
      if (Array.isArray(s.places)) s.places.forEach(function (x) { if (int(x, 0, S.players.length - 1) && S.places.indexOf(x) < 0 && S.players[x].place) S.places.push(x); });
      if (S.places.length !== done.length || (S.phase === 'over' && done.length !== S.players.length)) return null;
      if (Array.isArray(s.stats) && s.stats.length === 5) S.stats = s.stats.map(function (n) { return int(n, 0, 1e7) ? n : 0; });
      if (Array.isArray(s.log)) S.log = s.log.filter(function (e) { return e && LOGS.indexOf(e.k) >= 0 && (e.k === 'over' || S.players[e.pl]) && (e.k !== 'capture' || S.players[e.victim]); }).slice(-LOG_MAX).map(clone);
      if (S.phase === 'move') {
        if (!S.dice) return null;
        S.moves = legalMoves(S, S.turn, S.dice);
        if (!S.moves.length) S.phase = 'throw';
      }
      return S;
    } catch (e) { return null; }
  }
  var LOGS = ['in', 'move', 'capture', 'home', 'three', 'nomove', 'finish', 'over', 'lap'];

  /* The position as small plain JSON for the other phones: no names, no kinds of players, at most 10 log lines. Always the same order of keys. */
  function pack(S) {
    return { v: 1, rules: normRules(S.rules), turn: S.turn, phase: S.phase, dice: S.dice, run: S.run, turnNo: S.turnNo, places: S.places.slice(), stats: S.stats.slice(),
      log: S.log.slice(-LOG_PACK).map(function (e) { var o = { k: e.k }; ['pl', 'r', 'victim', 'place'].forEach(function (k) { if (e[k] !== undefined) o[k] = e[k]; }); return o; }),
      players: S.players.map(function (P) { return { c: P.c, pawns: P.pawns.slice(), cut: P.cut, place: P.place }; }) };
  }

  /* ---------------- board helpers ---------------- */
  function outer(p) { return p >= 0 && p <= LAST_OUT; }
  function inner(p) { return p > LAST_OUT && p <= LAST_IN; }
  /* number of the square on the board: 0..15 outer ring, 16..23 inner ring, 24 centre, -1 = not on the board */
  function absOf(c, p) { return p < 0 ? -1 : outer(p) ? (START[c] + p) % OUT : p < HOME ? OUT + (INSTART[c] + p - OUT) % 8 : HOME; }
  function cellOf(c, p) { var a = absOf(c, p); return a < 0 ? null : a < OUT ? RING[a] : a < HOME ? INNER[a - OUT] : [2, 2]; }
  function crossed(abs) { return abs === HOME || (abs >= 0 && abs < OUT && abs % 4 === 0); }
  function isSafe(S, abs) { return abs === HOME || (S.rules.safe && crossed(abs)); }
  function occupants(S, abs) {
    var out = [];
    S.players.forEach(function (P, i) { P.pawns.forEach(function (p, t) { if (p >= 0 && absOf(P.c, p) === abs) out.push({ pl: i, t: t, p: p }); }); });
    return out;
  }
  /* pair rule: two pawns of another player on a normal square of the outer ring */
  function pairAt(S, abs, me) {
    if (!S.rules.pairs || abs >= OUT || crossed(abs)) return false;
    var n = {}, occ = occupants(S, abs), i;
    for (i = 0; i < occ.length; i++) if (occ[i].pl !== me && (n[occ[i].pl] = (n[occ[i].pl] || 0) + 1) > 1) return true;
    return false;
  }
  function capturesAt(S, me, to) {
    var abs = absOf(S.players[me].c, to);
    return isSafe(S, abs) ? [] : occupants(S, abs).filter(function (o) { return o.pl !== me; });
  }
  function mayGoIn(S, pl) { return !S.rules.cut || S.players[pl].cut; }
  function canEnter(S, r) { return S.rules.enter === 'any' || r === 4 || r === 8 || (r === 1 && S.rules.enter === '148'); }

  /* The squares a pawn of player pl walks over with r steps from p, as a list of progress numbers; null = not possible. */
  function pathOf(S, pl, p, r) {
    var out = [], q = p, i, open = mayGoIn(S, pl), P = S.players[pl];
    if (p === HOME) return null;
    if (p < 0) {
      if (!canEnter(S, r)) return null;
      out.push(0); q = 0;
      if (S.rules.enter !== 'any') return pairAt(S, absOf(P.c, 0), pl) ? null : out;
    }
    for (i = 0; i < r; i++) {
      if (q === HOME) { if (S.rules.exact) return null; break; }
      q = q === LAST_OUT && !open ? 0 : q + 1;
      if (outer(q) && pairAt(S, absOf(P.c, q), pl)) return null;
      out.push(q);
    }
    return out;
  }

  /* All legal moves of player pl for throw r: [{ t, from, to, cap: [{pl,t,p}], home, lap }] */
  function legalMoves(S, pl, r) {
    var P = S.players[pl], out = [];
    if (!P || P.place) return out;
    P.pawns.forEach(function (p, t) {
      var w = pathOf(S, pl, p, r); if (!w) return;
      var to = w[w.length - 1];
      out.push({ t: t, from: p, to: to, cap: capturesAt(S, pl, to), home: to === HOME, lap: outer(p) && outer(to) && to < p });
    });
    return out;
  }
  /* Moves that do the same thing (two pawns on one square) count once. */
  function distinct(moves) {
    var seen = {}, out = [];
    (moves || []).forEach(function (m) { if (!seen[m.from]) { seen[m.from] = 1; out.push(m); } });
    return out;
  }

  function pushLog(S, e) { S.log.push(e); if (S.log.length > LOG_MAX) S.log.splice(0, S.log.length - LOG_MAX); }
  function nextTurn(S, ev) {
    S.run = 0; S.moves = [];
    for (var k = 1, n = S.players.length; k <= n; k++) { var i = (S.turn + k) % n; if (!S.players[i].place) { S.turn = i; break; } }
    S.phase = 'throw'; S.turnNo++;
    ev.push({ k: 'turn', pl: S.turn });
  }
  function progressSum(P) { return P.pawns.reduce(function (a, p) { return a + p + 1; }, 0); }
  function finishCheck(S, pl, ev) {
    var P = S.players[pl], left = [];
    if (!P.pawns.every(function (p) { return p === HOME; })) return false;
    S.places.push(pl); P.place = S.places.length;
    ev.push({ k: 'finish', pl: pl, place: P.place }); pushLog(S, { k: 'finish', pl: pl, place: P.place });
    S.players.forEach(function (Q, i) { if (!Q.place) left.push(i); });
    if (left.length > 1 && !S.rules.first) return false;
    left.sort(function (a, b) { return progressSum(S.players[b]) - progressSum(S.players[a]) || a - b; });
    left.forEach(function (i) { S.places.push(i); S.players[i].place = S.places.length; });
    S.phase = 'over'; S.moves = []; S.run = 0;
    ev.push({ k: 'over' }); pushLog(S, { k: 'over' });
    return true;
  }

  /* ---------------- the two transitions ---------------- */
  /* cast(state, r): the player on turn threw r (1, 2, 3, 4 or 8). Returns { state, events } (the input stays as it was). */
  function cast(state, r) {
    var S = clone(state), ev = [], pl = S.turn, big = r === 4 || r === 8;
    if (S.phase !== 'throw' || THROWS.indexOf(r) < 0) return { state: S, events: ev };
    S.dice = r; S.stats[THROWS.indexOf(r)]++;
    S.run = big ? S.run + 1 : 0;
    ev.push({ k: 'cast', pl: pl, r: r });
    if (big && S.rules.again && S.rules.three && S.run >= 3) {
      ev.push({ k: 'three', pl: pl }); pushLog(S, { k: 'three', pl: pl });
      nextTurn(S, ev);
      return { state: S, events: ev };
    }
    var moves = legalMoves(S, pl, r);
    if (!moves.length) {
      ev.push({ k: 'nomove', pl: pl, r: r }); pushLog(S, { k: 'nomove', pl: pl, r: r });
      if (big && S.rules.again) ev.push({ k: 'again', pl: pl, why: 'big' }); else nextTurn(S, ev);
      return { state: S, events: ev };
    }
    S.phase = 'move'; S.moves = moves;
    return { state: S, events: ev };
  }
  /* move(state, t): the player on turn moves pawn t by the number thrown. Returns { state, events }. */
  function move(state, t) {
    var S = clone(state), ev = [], pl = S.turn, P = S.players[pl], r = S.dice, why = '';
    var m = S.phase === 'move' ? S.moves.filter(function (x) { return x.t === t; })[0] : null;
    if (!m) return { state: S, events: ev };
    P.pawns[t] = m.to;
    ev.push({ k: 'move', pl: pl, t: t, from: m.from, to: m.to, r: r });
    pushLog(S, { k: m.from < 0 ? 'in' : 'move', pl: pl, r: r });
    if (m.lap) { ev.push({ k: 'lap', pl: pl, t: t }); pushLog(S, { k: 'lap', pl: pl }); }
    m.cap.forEach(function (o) {
      S.players[o.pl].pawns[o.t] = -1;
      ev.push({ k: 'capture', pl: pl, victim: o.pl, t: o.t, from: o.p });
      pushLog(S, { k: 'capture', pl: pl, victim: o.pl });
    });
    if (m.cap.length && !P.cut) { P.cut = true; if (S.rules.cut) ev.push({ k: 'open', pl: pl }); }
    if (m.home) { ev.push({ k: 'home', pl: pl, t: t }); pushLog(S, { k: 'home', pl: pl }); }
    S.moves = [];
    if (m.home && finishCheck(S, pl, ev)) return { state: S, events: ev };
    if ((r === 4 || r === 8) && S.rules.again) why = 'big';
    if (m.cap.length && S.rules.capBonus) why = 'capture';
    if (why && !P.place) { S.phase = 'throw'; ev.push({ k: 'again', pl: pl, why: why }); } else nextTurn(S, ev);
    return { state: S, events: ev };
  }

  /* ---------------- chance ---------------- */
  /* Four shells from a function 0 <= x < 1: always four calls, one per shell; true = open. */
  function shells(rnd) { return [rnd() < 0.5, rnd() < 0.5, rnd() < 0.5, rnd() < 0.5]; }
  function valueOf(four) { return four.filter(Boolean).length || 8; }

  /* ---------------- a whole turn at once ---------------- */
  /* check(state, acts, rnd): the packed state after the whole turn acts = [[throw, pawn or -1], ...], or null when one of them is not
     allowed, something is missing or something is too much. With rnd the throws must be the ones rnd gives. Changes nothing. */
  function check(state, acts, rnd) {
    var S = revive(state), i, no, res;
    if (!S || S.phase !== 'throw' || !Array.isArray(acts) || !acts.length || acts.length > 200) return null;
    no = S.turnNo;
    for (i = 0; i < acts.length; i++) {
      var a = acts[i];
      if (S.phase !== 'throw' || S.turnNo !== no || !Array.isArray(a) || a.length !== 2 || THROWS.indexOf(a[0]) < 0 || !int(a[1], -1, 3)) return null;
      if (rnd && valueOf(shells(rnd)) !== a[0]) return null;
      S = cast(S, a[0]).state;
      if (S.phase === 'move') { res = move(S, a[1]); if (!res.events.length) return null; S = res.state; } else if (a[1] !== -1) return null;
    }
    return S.phase === 'over' || S.turnNo !== no ? pack(S) : null;
  }

  /* ---------------- computer players ---------------- */
  /* Chance (0..1) that player `foe` lands on square abs in the next turn (first throw, or a 4 or 8 and one more throw). */
  function hits(S, foe, abs) {
    var P = S.players[foe], sum = 0;
    if (P.place) return 0;
    function lands(pawns, r) {
      return pawns.some(function (p) { var w = pathOf(S, foe, p, r); return !!w && absOf(P.c, w[w.length - 1]) === abs; });
    }
    THROWS.forEach(function (r) {
      var w = WAYS[r] / 16;
      if (lands(P.pawns, r)) { sum += w; return; }
      if (r < 4 || !S.rules.again) return;
      var next = P.pawns.slice(); P.pawns.forEach(function (p) { var q = pathOf(S, foe, p, r); if (q) next.push(q[q.length - 1]); });
      [1, 2, 3].forEach(function (r2) { if (lands(next, r2)) sum += w * WAYS[r2] / 16; });
    });
    return Math.min(1, sum);
  }
  function danger(S, pl, p) {
    if (p < 0 || p === HOME) return 0;
    var abs = absOf(S.players[pl].c, p), keep = 1;
    if (isSafe(S, abs)) return 0;
    if (S.rules.pairs && outer(p) && S.players[pl].pawns.filter(function (q) { return q === p; }).length > 1) return 0;
    S.players.forEach(function (Q, i) { if (i !== pl) keep *= 1 - hits(S, i, abs); });
    return 1 - keep;
  }
  function worth(S, pl, p) {      /* what a pawn at p is worth for its player */
    if (p < 0) return S.rules.enter === 'any' ? 0.5 : -4;
    if (p === HOME) return 34;
    var v = p + 1;
    if (!mayGoIn(S, pl)) v = Math.min(v, 10) * 0.6 + (p > 12 ? -1 : 0);      /* the inner ring is still closed: going far is worth little */
    if (inner(p)) v += 3;
    return v;
  }
  function judge(S, pl) {         /* how good the board is for player pl, just after their move */
    var P = S.players[pl], s = P.cut && S.rules.cut ? 14 : 0, others = 0;
    P.pawns.forEach(function (p) { var v = worth(S, pl, p); s += v; if (p >= 0 && p < HOME) s -= danger(S, pl, p) * (v + 2) * 1.05; });
    S.players.forEach(function (Q, i) {
      if (i === pl || Q.place) return;
      Q.pawns.forEach(function (q) {
        var v = worth(S, i, q); others += v;
        if (q >= 0 && q < HOME) { var a = absOf(Q.c, q); if (!isSafe(S, a) && !pairAt(S, a, pl)) s += hits(S, pl, a) * (Math.max(v, 1) * 0.35 + (mayGoIn(S, pl) ? 1 : 5)); }
      });
    });
    return s - others / Math.max(1, S.players.length - 1);
  }
  /* A move for a computer player. rnd: () => [0,1). Returns one of state.moves or null. */
  function choose(S, level, rnd) {
    rnd = rnd || Math.random;
    var moves = distinct(S.moves), best = null, top = -Infinity, pl = S.turn;
    if (moves.length < 2) return moves[0] || null;
    if (level === 'easy') {
      var caps = moves.filter(function (m) { return m.cap.length; });
      if (caps.length && rnd() < 0.5) return caps[Math.floor(rnd() * caps.length)];
      return moves[Math.floor(rnd() * moves.length)];
    }
    moves.forEach(function (m) {
      var s;
      if (level === 'hard') s = judge(move(S, m.t).state, pl) + rnd() * 0.3;
      else s = (m.cap.length ? 30 : 0) + (m.home ? 22 : 0) + (inner(m.to) && !inner(m.from) ? 12 : 0) + (isSafe(S, absOf(S.players[pl].c, m.to)) ? 7 : 0) - (m.lap ? 6 : 0) + m.to * 0.15 + rnd() * 8;
      if (s > top) { top = s; best = m; }
    });
    return best;
  }

  var API = {
    LEVELS: LEVELS, ENTER: ENTER, THROWS: THROWS, WAYS: WAYS, RING: RING, INNER: INNER, START: START, HOME: HOME, LAST_OUT: LAST_OUT, LAST_IN: LAST_IN,
    DEFAULT_RULES: DEFAULT_RULES, SWITCHES: SWITCHES, normRules: normRules, newGame: newGame, revive: revive, pack: pack, absOf: absOf, cellOf: cellOf,
    crossed: crossed, isSafe: isSafe, mayGoIn: mayGoIn, pathOf: pathOf, legalMoves: legalMoves, distinct: distinct, cast: cast, move: move, check: check,
    shells: shells, valueOf: valueOf, choose: choose, hits: hits, progressSum: progressSum
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.ChowkaEngine = API;
})(this);
