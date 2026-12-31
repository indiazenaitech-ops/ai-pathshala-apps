/* Carrom: rules, scoring and the computer player (no DOM). Uses CRPHYS (physics.js).
   Simplified common Indian rules, close to the ICF / AICF laws:
   - The breaker plays white; players take turns to break, so colours swap every board.
   - Pocket your own coin: shoot again. Pocket the other side's coin: it stays pocketed and your turn ends.
   - The queen must be covered: pocket one of your own coins in the same shot or the next shot, else she goes back
     to the centre. House rule (on by default, as in the ICF laws): the queen counts only after your first own coin.
   - Striker in a pocket = foul: your turn ends and one of your pocketed coins comes back to the centre
     (owed until you have one). The queen pocketed in that shot also comes back.
   - A side cannot finish while the queen is still on the board: its last coin comes back to the centre.
   - Board: the side that pockets all its coins first wins 1 point per coin the other side still has on the board,
     plus the queen points if the winner covered the queen.
   - Four people are two pairs, as in the ICF laws for doubles: partners sit opposite each other and share a colour, the turn and
     the break go to the player on the right. Three people: one plays alone against a pair and has every second turn.
   CRRULES.MATCH, newMatch(mode, opts), newBoard(M), resolve(M, events), placeStriker(M, x), aiPlan / aiStep / aiPick
   A match M: seat[k] = the person at step k of a round (2 or 4 steps), sides[k] = where that person sits (physics.js); board.turn is
   a step; colors, scores and winners belong to the two parties (step % 2).
   For a game on several phones (app.js, "several phones"): pack(M) / unpack(s) the match as small plain JSON, strictly checked;
   play(M, [x, angle, power]) one whole stroke with the rules; check(s, acts) the same from JSON to JSON, or null when it is not allowed */
(function (root) {
  'use strict';
  var P = root.CRPHYS || (typeof require === 'function' ? require('./physics.js') : null);
  var B = P.B;

  var MATCH = {
    short: { boards: 3, target: 0, queen: 3, limit: 0 },     /* family: 3 boards, most points wins */
    icf: { boards: 8, target: 25, queen: 3, limit: 22 },     /* ICF / AICF: 25 points or 8 boards; no queen points at 22+ */
    club: { boards: 8, target: 29, queen: 5, limit: 24 }     /* older club rules: 29 points, queen 5; none at 24+ */
  };
  var MODES = ['pvp', 'cpu', 'practice'];

  /* player 1 at the bottom, player 2 at the top; more people: all four sides */
  function sideOf(turn, M) { return M && M.sides ? M.sides[turn] : turn === 0 ? 1 : -1; }
  function other(c) { return c === 'w' ? 'b' : 'w'; }

  /* who sits where. 4 people: mate = the partner of the first one (default 2, the third); 3 people: mate = the one who plays alone (default 0) */
  function seating(n, mate) {
    if (n === 4) { var m = [1, 2, 3].indexOf(mate) >= 0 ? mate : 2, r = [1, 2, 3].filter(function (i) { return i !== m; }); return [0, r[0], m, r[1]]; }
    if (n === 3) return mate === 1 ? [0, 1, 2, 1] : mate === 2 ? [0, 2, 1, 2] : [0, 1, 0, 2];
    return [0, 1];
  }
  function sidesOf(seat) {
    if (seat.length === 2) return [1, -1];
    var a = seat[0] === seat[2] ? 0 : seat[1] === seat[3] ? 1 : -1;      /* one person alone: at the bottom, the pair at the right and at the left */
    return a < 0 ? [1, 2, -1, -2] : a ? [2, 1, -2, 1] : [1, 2, 1, -2];
  }
  function okSeat(seat, n) {
    if (!Array.isArray(seat) || seat[0] !== 0 || seat.length !== (n === 2 ? 2 : 4)) return false;
    var seen = {}, same = 0, i;
    for (i = 0; i < seat.length; i++) {
      if (seat[i] !== (seat[i] | 0) || seat[i] < 0 || seat[i] >= n || seat[i] === seat[(i + 1) % seat.length]) return false;
      seen[seat[i]] = 1;
    }
    if (seat.length === 4) same = (seat[0] === seat[2] ? 1 : 0) + (seat[1] === seat[3] ? 1 : 0);
    return Object.keys(seen).length === n && same === (n === 3 ? 1 : 0);
  }

  function newMatch(mode, opts) {
    opts = opts || {};
    var M = {
      v: 1, mode: MODES.indexOf(mode) >= 0 ? mode : 'pvp',
      opts: { match: MATCH[opts.match] ? opts.match : 'short', queenFirst: opts.queenFirst !== false, level: opts.level || 'medium' },
      scores: [0, 0], boards: [], boardNo: 1, over: false, winner: null, board: null
    };
    M.n = M.mode === 'pvp' && (opts.n === 3 || opts.n === 4) ? opts.n : 2;
    M.seat = okSeat(opts.seat, M.n) ? opts.seat.slice() : seating(M.n);
    M.sides = sidesOf(M.seat);
    M.board = newBoard(M);
    return M;
  }

  function newBoard(M) {
    var breaker = M.mode === 'practice' ? 0 : (M.boardNo - 1) % M.seat.length, side = sideOf(breaker, M);
    var colors = breaker % 2 === 0 ? ['w', 'b'] : ['b', 'w'], zero = M.seat.map(function () { return 0; });
    var pieces = P.rack(side), at = P.spot(side, 0);
    pieces.push(P.piece('s', 's', at[0], at[1]));
    var b = {
      pieces: pieces, turn: breaker, breaker: breaker, colors: colors,
      queen: { st: 'on', by: null }, due: { w: 0, b: 0 }, shots: 0, shotsBy: zero.slice(), fouls: 0,
      breakDone: false, breakTries: 0, over: false, result: null, last: null, strikerX: zero.slice(), seq: 0
    };
    M.board = b;
    placeStriker(M, 0);
    return b;
  }

  function onBoard(b, k) { var n = 0; b.pieces.forEach(function (p) { if (p.on && p.k === k) n++; }); return n; }
  function offBoard(b, k) { var n = 0; b.pieces.forEach(function (p) { if (!p.on && p.k === k) n++; }); return n; }
  function striker(b) { return P.strikerOf({ p: b.pieces }); }

  /* nearest free spot to the centre (rings around it), for coins and the queen that come back */
  function placeFree(b, piece) {
    var others = b.pieces.filter(function (p) { return p.on && p !== piece && p.k !== 's'; });
    function free(x, y) {
      for (var i = 0; i < others.length; i++) {
        var o = others[i], dx = o.x - x, dy = o.y - y, rr = o.r + piece.r + 0.03;
        if (dx * dx + dy * dy < rr * rr) return false;
      }
      return Math.abs(x) <= B.HALF - piece.r && Math.abs(y) <= B.HALF - piece.r;
    }
    var spot = null;
    if (free(0, 0)) spot = [0, 0];
    for (var rad = 0.5; !spot && rad < 34; rad += 0.5) {
      var n = Math.max(6, Math.round(2 * Math.PI * rad / 0.6));
      for (var i = 0; i < n; i++) {
        var a = (i / n) * 2 * Math.PI, x = rad * Math.cos(a), y = rad * Math.sin(a);
        if (free(x, y)) { spot = [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]; break; }
      }
    }
    if (!spot) spot = [0, 0];
    piece.on = true; piece.pk = -1; piece.x = spot[0]; piece.y = spot[1]; piece.vx = 0; piece.vy = 0;
    return piece;
  }
  function bringBack(b, k, order) {
    /* the coin pocketed most recently comes back first */
    var cands = b.pieces.filter(function (p) { return !p.on && p.k === k; });
    if (!cands.length) return null;
    cands.sort(function (x, y) { return (order[y.id] || 0) - (order[x.id] || 0); });
    return placeFree(b, cands[0]);
  }

  function placeStriker(M, x) {
    var b = M.board, s = striker(b), side = sideOf(b.turn, M);
    s.on = true; s.pk = -1; s.vx = 0; s.vy = 0;
    var want = x === undefined ? b.strikerX[b.turn] : x;
    var fx = P.fitStriker(b.pieces, side, want), at = P.spot(side, fx === null ? 0 : fx);
    s.x = at[0]; s.y = at[1];
    return s;
  }

  /* After a shot comes to rest: apply the rules. events = world.ev of that shot. */
  function resolve(M, events) {
    var b = M.board, me = b.turn, practice = M.mode === 'practice';
    var c = b.colors[me % 2], o = other(c), cfg = MATCH[M.opts.match];
    var order = b.order || (b.order = {});
    var inIds = [], strikerIn = false, ownIn = 0, oppIn = 0, queenIn = false, touched = false;
    events.forEach(function (e) {
      if (e.type === 'pocket') {
        inIds.push(e.id); order[e.id] = ++b.seq;
        if (e.k === 's') strikerIn = true;
        else if (e.k === 'q') queenIn = true;
        else if (practice || e.k === c) ownIn++;
        else oppIn++;
      } else if (e.type === 'hit' && (e.ka === 's' || e.kb === 's')) touched = true;
    });
    var msgs = [], again = false, res = { player: me, color: c, pocketed: inIds, foul: strikerIn, ownIn: ownIn, oppIn: oppIn, queenIn: queenIn, msgs: msgs };
    b.shots++; b.shotsBy[me]++;
    if (strikerIn) b.fouls++;

    /* the break: it counts only when the striker touches a coin; up to 3 tries, then the other player breaks */
    if (!b.breakDone && !practice) {
      if (!touched && !inIds.length) {
        b.breakTries++;
        if (b.breakTries < 3) { msgs.push(['break_again', { n: 3 - b.breakTries }]); again = true; }
        else { msgs.push(['break_pass']); b.breakDone = true; }
        return finish(M, res, again);
      }
      b.breakDone = true;
    }

    if (practice) {
      if (queenIn) msgs.push(['p_queen']);
      if (ownIn) msgs.push(['p_in', { n: ownIn + (queenIn ? 1 : 0) }]);
      if (strikerIn) {
        b.due.w++;
        msgs.push(['foul_striker_p']);
      }
      while (b.due.w > 0) {
        var back = bringBack(b, 'w', order) || bringBack(b, 'b', order) || bringBack(b, 'q', order);
        if (!back) break;
        b.due.w--; msgs.push(['coin_back', { k: back.k }]);
      }
      if (onBoard(b, 'w') + onBoard(b, 'b') + onBoard(b, 'q') === 0) {
        b.over = true; M.over = true; M.winner = 0;
        b.result = { practice: true, shots: b.shots, fouls: b.fouls };
        M.boards.push(b.result);
      }
      return finish(M, res, true);
    }

    var hadOwn = offBoard(b, c) - ownIn > 0;
    var pendingMine = b.queen.st === 'pending' && b.queen.by === c;
    if (queenIn) {
      if (strikerIn) { placeFree(b, queenPiece(b)); b.queen = { st: 'on', by: null }; msgs.push(['queen_back_foul']); }
      else if (M.opts.queenFirst && !hadOwn && ownIn === 0) { placeFree(b, queenPiece(b)); b.queen = { st: 'on', by: null }; msgs.push(['queen_early']); }
      else if (ownIn > 0) { b.queen = { st: 'covered', by: c }; msgs.push(['queen_covered']); }
      else { b.queen = { st: 'pending', by: c }; msgs.push(['queen_cover_next']); again = true; }
    } else if (pendingMine) {
      if (ownIn > 0 && !strikerIn) { b.queen = { st: 'covered', by: c }; msgs.push(['queen_covered']); }
      else { placeFree(b, queenPiece(b)); b.queen = { st: 'on', by: null }; msgs.push(['queen_not_covered']); }
    }
    if (ownIn > 0) again = true;
    if (oppIn > 0) { again = false; msgs.push(['opp_coin', { n: oppIn }]); }
    if (strikerIn) { again = false; b.due[c]++; msgs.push(['foul_striker']); }
    else if (ownIn > 0 && again) msgs.push(['own_coin', { n: ownIn }]);
    /* dues are paid as soon as the player has a pocketed coin */
    [c, o].forEach(function (col) {
      while (b.due[col] > 0 && offBoard(b, col) > 0) { bringBack(b, col, order); b.due[col]--; msgs.push(['coin_back', { k: col }]); }
    });
    /* nobody can finish before the queen is covered */
    [c, o].forEach(function (col) {
      if (onBoard(b, col) === 0 && b.queen.st !== 'covered') { bringBack(b, col, order); msgs.push(['last_needs_queen', { k: col }]); }
    });
    var wOn = onBoard(b, 'w'), bOn = onBoard(b, 'b');
    if (wOn === 0 || bOn === 0) {
      var wc = wOn === 0 && bOn === 0 ? o : (wOn === 0 ? 'w' : 'b'), lc = other(wc), wi = b.colors.indexOf(wc);
      var coins = onBoard(b, lc), qp = 0;
      if (b.queen.by === wc && !(cfg.limit && M.scores[wi] >= cfg.limit)) qp = cfg.queen;
      b.over = true;
      b.result = { winner: wi, color: wc, coins: coins, queen: qp, pts: coins + qp, queenBy: b.queen.by, noQueenPts: b.queen.by === wc && qp === 0 };
      M.scores[wi] += b.result.pts;
      M.boards.push({ winner: wi, pts: b.result.pts, coins: coins, queen: qp, color: wc, noq: b.result.noQueenPts });
      var n = M.boards.length, hi = Math.max(M.scores[0], M.scores[1]);
      if ((cfg.target && hi >= cfg.target) || n >= cfg.boards) { M.over = true; M.winner = leader(M.scores); }
      again = false;
    }
    return finish(M, res, again);
  }
  function leader(s) { return s[0] === s[1] ? -1 : (s[0] > s[1] ? 0 : 1); }
  function queenPiece(b) { for (var i = 0; i < b.pieces.length; i++) if (b.pieces[i].k === 'q') return b.pieces[i]; return null; }
  function finish(M, res, again) {
    var b = M.board;
    res.again = again;
    if (!b.over) {
      if (!again) b.turn = (b.turn + 1) % M.seat.length;      /* the player on the right is next */
      if (M.mode === 'practice') b.turn = 0;
      placeStriker(M);
    } else { var s = striker(b); s.on = false; }
    res.next = b.turn; res.over = b.over;
    b.last = res;
    return res;
  }

  function nextBoard(M) {
    if (M.over || !M.board.over) return null;
    M.boardNo++;
    return newBoard(M);
  }

  /* ------------------------------------------------------------- a match as small plain JSON, for a game on several phones
     k = how many strokes were played in this match; p = the 19 pieces: [x, y] on the board, or [pocket, order, 0] in a pocket;
     l = [step, messages] of the last stroke; the result of a board that has just ended is the last entry of bs */
  var IDS = P.rack(1).map(function (p) { return p.id; }), COLS = ['w', 'b'], QST = ['on', 'pending', 'covered'];
  function r2(v) { return Math.round(v * 100) / 100; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function r4(v) { return Math.round(v * 1e4) / 1e4; }
  function pack(M) {
    var b = M.board, o = b.order || {}, by = {};
    b.pieces.forEach(function (p) { by[p.id] = p; });
    return {
      v: 1, k: M.k || 0, n: M.n, s: M.seat.slice(), m: M.opts.match, f: M.opts.queenFirst ? 1 : 0, b: M.boardNo, t: b.turn, e: M.over ? 1 : 0, sc: M.scores.slice(),
      bs: M.boards.map(function (r) { return [r.winner, r.pts, r.coins, r.queen, COLS.indexOf(r.color), r.noq ? 1 : 0]; }),
      p: IDS.map(function (id) { var p = by[id]; return p.on ? [r4(p.x), r4(p.y)] : [p.pk, o[id] || 0, 0]; }),
      q: [QST.indexOf(b.queen.st), COLS.indexOf(b.queen.by)], d: [b.due.w, b.due.b], c: [b.shots, b.fouls, b.breakDone ? 1 : 0, b.breakTries], x: b.strikerX.slice(),
      l: M.lastMsg ? [M.lastMsg.who, M.lastMsg.text] : null
    };
  }
  function unpack(s) {
    function int(v, lo, hi) { if (typeof v !== 'number' || v !== (v | 0) || v < lo || v > hi) throw 0; return v; }
    function num(v, lim) { if (typeof v !== 'number' || !isFinite(v) || Math.abs(v) > lim) throw 0; return v; }
    function list(v, n) { if (!Array.isArray(v) || (n !== undefined && v.length !== n)) throw 0; return v; }
    try {
      if (!s || s.v !== 1 || !okSeat(s.s, int(s.n, 2, 4)) || typeof s.m !== 'string' || !MATCH.hasOwnProperty(s.m)) return null;
      var M = newMatch('pvp', { match: s.m, queenFirst: s.f === 1, n: s.n, seat: s.s }), cfg = MATCH[s.m], n = M.seat.length, b, last;
      M.k = int(s.k, 0, 1e6); M.boardNo = int(s.b, 1, cfg.boards); newBoard(M); b = M.board;
      b.turn = int(s.t, 0, n - 1); M.scores = list(s.sc, 2).map(function (v) { return int(v, 0, 200); });
      M.boards = list(s.bs).map(function (r) { list(r, 6); return { winner: int(r[0], 0, 1), pts: int(r[1], 0, 20), coins: int(r[2], 0, 9), queen: int(r[3], 0, 5), color: COLS[int(r[4], 0, 1)], noq: r[5] === 1 }; });
      b.order = {};
      list(s.p, 19).forEach(function (q, i) {
        var p = b.pieces.filter(function (z) { return z.id === IDS[i]; })[0];
        if (list(q).length === 2) { p.x = num(q[0], B.HALF); p.y = num(q[1], B.HALF); return; }
        list(q, 3); p.on = false; p.pk = int(q[0], -1, 3); if (int(q[1], 0, 1e6)) b.order[p.id] = q[1]; b.seq = Math.max(b.seq, q[1]);
        var pk = P.POCKETS[Math.max(0, p.pk)]; p.x = pk[0]; p.y = pk[1];
      });
      b.queen = { st: QST[int(list(s.q, 2)[0], 0, 2)], by: COLS[int(s.q[1], -1, 1)] || null };
      b.due = { w: int(list(s.d, 2)[0], 0, 99), b: int(s.d[1], 0, 99) };
      b.shots = int(list(s.c, 4)[0], 0, 1e6); b.fouls = int(s.c[1], 0, 1e6); b.breakDone = s.c[2] === 1; b.breakTries = int(s.c[3], 0, 3);
      b.strikerX = list(s.x, n).map(function (v) { return num(v, B.BASE_X); });
      if (s.l) M.lastMsg = { who: int(list(s.l, 2)[0], 0, n - 1), text: list(s.l[1]).slice(0, 12).map(function (m) { list(m); return typeof m[1] === 'object' && m[1] ? [String(m[0]), m[1]] : [String(m[0])]; }) };
      if (s.e === 1) {
        last = M.boards[M.boards.length - 1]; if (!last) return null;
        M.over = b.over = true; M.winner = leader(M.scores); striker(b).on = false;
        b.result = { winner: last.winner, color: last.color, coins: last.coins, queen: last.queen, pts: last.pts, noQueenPts: last.noq };
      } else placeStriker(M);
      return M;
    } catch (e) { return null; }
  }
  /* one whole stroke; act = [place on the base line, angle, power]. After the end of a board the next one is laid out at once. */
  function play(M, act) {
    var b = M.board, d = P.dir(sideOf(b.turn, M), act[1]), w = P.world(b.pieces), me = M.seat[b.turn], res;
    M.seat.forEach(function (s, i) { if (s === me) b.strikerX[i] = act[0]; });
    placeStriker(M, act[0]); P.fire(w, d.x, d.y, act[2]); P.run(w);
    b.pieces.forEach(function (p) { if (p.on) { p.x = r4(p.x); p.y = r4(p.y); } });
    res = resolve(M, w.ev); M.k = (M.k || 0) + 1; M.lastMsg = { text: res.msgs, who: res.player };
    if (b.over && !M.over) nextBoard(M);
    return M;
  }
  function check(s, acts) {
    var M = unpack(s), a = Array.isArray(acts) && acts.length === 1 && acts[0], fit;
    if (!M || M.over || !Array.isArray(a) || a.length !== 3 || !a.every(function (v) { return typeof v === 'number' && isFinite(v); })) return null;
    if (a[0] !== r2(a[0]) || a[1] !== r2(a[1]) || a[2] !== r3(a[2]) || Math.abs(a[0]) > B.BASE_X || Math.abs(a[1]) > 88 || a[2] < 0.01 || a[2] > 1) return null;
    fit = P.fitStriker(M.board.pieces, sideOf(M.board.turn, M), a[0]);
    return fit === a[0] || (fit === null && a[0] === 0) ? pack(play(M, a)) : null;
  }

  /* ------------------------------------------------------------- computer player
     1) geometry: for each own coin (or the queen, when allowed) and each pocket, the "ghost" spot where the striker
        must touch it, striker spots along the base line with a clear path, cut angle under about 70°;
     2) the best of those (and a few plain shots) are tried in a copy of the board with the real physics;
     3) the best tried shot is played with aim noise for the chosen level. */
  var NOISE = { easy: [2.4, 0.1], medium: [1.1, 0.05], hard: [0.35, 0.02] };
  function segClear(ax, ay, bx, by, pieces, skip, rad) {
    var vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1e-9;
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (!p.on || p.k === 's' || skip.indexOf(p.id) >= 0) continue;
      var t = ((p.x - ax) * vx + (p.y - ay) * vy) / L2; t = Math.max(0, Math.min(1, t));
      var dx = ax + vx * t - p.x, dy = ay + vy * t - p.y, rr = rad + p.r - 0.05;
      if (dx * dx + dy * dy < rr * rr) return false;
    }
    return true;
  }
  /* the last own coin would only come back while the queen is on the board: then the queen comes first */
  function lastWaits(M) { var b = M.board; return M.mode !== 'practice' && b.queen.st === 'on' && onBoard(b, b.colors[b.turn % 2]) === 1; }
  function targetsFor(M) {
    var b = M.board, c = b.colors[b.turn % 2], practice = M.mode === 'practice';
    var q = b.queen, list = [];
    var queenOk = practice || (q.st === 'on' && (!M.opts.queenFirst || offBoard(b, c) > 0)), last = lastWaits(M);
    b.pieces.forEach(function (p) {
      if (!p.on || p.k === 's') return;
      if (practice || p.k === c) { if (!last) list.push(p); }
      else if (p.k === 'q' && queenOk && !(q.st === 'pending')) list.push(p);
    });
    return list;
  }
  /* from the right or the left side the computer plans on a board that is turned, as if it sat at the bottom */
  function seen(M) {
    var b = M.board, side = sideOf(b.turn, M), c = {}, k;
    if (side === 1 || side === -1) return M;
    for (k in b) c[k] = b[k];
    c.pieces = P.clone(b.pieces);
    c.pieces.forEach(function (p) { var x = p.x, y = p.y; p.x = side === 2 ? -y : y; p.y = side === 2 ? x : -x; });
    return { mode: M.mode, opts: M.opts, board: c, seat: M.seat, sides: [1, 1, 1, 1] };
  }
  function aiPlan(M) {
    M = seen(M);
    var b = M.board, side = sideOf(b.turn, M), pieces = b.pieces, cands = [];
    var e = P.K.E_STRIKER, ms = B.SM, mc = B.CM, xfer = (1 + e) * ms / (ms + mc);
    if (!b.breakDone && M.mode !== 'practice') {
      [0, -1.5, 1.5].forEach(function (x, i) { cands.push({ x: x, ang: i === 0 ? 0 : (x > 0 ? -2 : 2), power: 1, geo: 50 - i }); });
    } else {
      var tg = targetsFor(M), WL = B.HALF - B.SR;
      /* aim points: the ghost spot itself, or its mirror image in one of the 4 cushions (a bank shot) */
      var mirrors = [null, ['x', WL], ['x', -WL], ['y', WL], ['y', -WL]];
      function mir(m, x, y) { return !m ? [x, y] : m[0] === 'x' ? [2 * m[1] - x, y] : [x, 2 * m[1] - y]; }
      function addShots(T, gx, gy, ux, uy, d1, isPot) {
        var sy = side * B.BASE_Y;
        for (var x = -B.BASE_X; x <= B.BASE_X + 1e-9; x += B.BASE_X / 12) {
          if (!P.fits(pieces, x, sy)) continue;
          for (var mi = 0; mi < mirrors.length; mi++) {
            var m = mirrors[mi], ap = mir(m, gx, gy);
            var vx = ap[0] - x, vy = ap[1] - sy, dS = Math.sqrt(vx * vx + vy * vy); if (dS < 0.5) continue;
            var ang = P.angleOf(side, vx, vy);
            if (Math.abs(ang) > 88) continue;
            /* direction of the striker when it reaches the ghost spot (after the bounce for a bank shot) */
            var dx = vx / dS, dy = vy / dS, cut = isPot ? 0 : B.SR + T.r - 0.1;      /* only touching it: the way is clear up to where the two meet */
            if (m) {
              var hitT = m[0] === 'x' ? (m[1] - x) / (dx || 1e-9) : (m[1] - sy) / (dy || 1e-9);
              if (!(hitT > 0 && hitT < dS)) continue;
              var bx = x + dx * hitT, by = sy + dy * hitT;
              if (Math.abs(bx) > WL + 1e-6 || Math.abs(by) > WL + 1e-6) continue;
              if (m[0] === 'x') dx = -dx; else dy = -dy;
              if (!segClear(x, sy, bx, by, pieces, [], B.SR) || !segClear(bx, by, gx - dx * cut, gy - dy * cut, pieces, [T.id], B.SR)) continue;
            } else if (!segClear(x, sy, gx - dx * cut, gy - dy * cut, pieces, [T.id], B.SR)) continue;
            var cosc = isPot ? dx * ux + dy * uy : 1;
            if (cosc < 0.34) continue;
            var pw;
            if (isPot) {
              var vc = P.speedFor(Math.max(0.5, d1 - B.PR * 0.6), 28);
              pw = P.speedToPower(P.speedFor(dS, vc / (xfer * cosc)) * (m ? 1.3 : 1.06));
            } else pw = m ? 0.75 : 0.5;
            if (pw > 1) continue;
            cands.push({ x: x, ang: ang, power: Math.min(1, pw), target: T.id,
              geo: isPot ? cosc * cosc * 100 - dS * 0.25 - d1 * 0.35 - (m ? 25 : 0) : -60 - dS * 0.1 - (m ? 10 : 0) });
          }
        }
      }
      tg.forEach(function (T) {
        P.POCKETS.forEach(function (pk) {
          var ux = pk[0] - T.x, uy = pk[1] - T.y, d1 = Math.sqrt(ux * ux + uy * uy); ux /= d1; uy /= d1;
          if (!segClear(T.x, T.y, pk[0], pk[1], pieces, [T.id], B.CR)) return;
          addShots(T, T.x - ux * (B.SR + T.r), T.y - uy * (B.SR + T.r), ux, uy, d1, true);
        });
      });
      cands.sort(function (a, b2) { return b2.geo - a.geo; });
      var keep = [], per = {};
      cands.forEach(function (cd) { var k = cd.target; per[k] = (per[k] || 0) + 1; if (per[k] <= 2 && keep.length < 10) keep.push(cd); });
      cands = keep;
      if (cands.length < 4) {
        /* no good pot: just hit own coins (straight or off a cushion) to move them somewhere better */
        var more = [];
        var save = cands; cands = more;
        tg.forEach(function (T) { addShots(T, T.x, T.y, 0, 0, 0, false); });
        more.sort(function (a, b2) { return b2.geo - a.geo; });
        cands = save.concat(more.filter(function (cd, i) { return i % 3 === 0; }).slice(0, 8));
      }
      if (!cands.length) cands.push({ x: 0, ang: (b.shots * 37) % 81 - 40, power: 0.6, geo: -100 });      /* nothing can be reached: another way each time */
    }
    return { cands: cands, i: 0, best: null, M: M };
  }
  /* try one candidate in a copy of the board (each candidate three times: straight and nudged both ways, so the
     computer prefers shots that still work when the aim is a little off); returns false when all are tried */
  var TRIES = [0, 1, -1];
  function aiStep(M, plan) {
    M = plan.M || M;
    var nTry = TRIES.length;
    if (plan.i >= plan.cands.length * nTry) return false;
    var ci = Math.floor(plan.i / nTry), ti = plan.i % nTry, cd = plan.cands[ci], b = M.board, side = sideOf(b.turn, M), c = b.colors[b.turn % 2];
    plan.i++;
    var nz = NOISE[M.opts.level] || NOISE.medium, off = TRIES[ti] * Math.max(0.6, nz[0] * 0.8);
    var ps = P.clone(b.pieces), s = P.strikerOf({ p: ps });
    var fx = P.fitStriker(ps, side, cd.x);
    var sc = -40;
    if (fx !== null) {
      s.x = fx; s.y = side * B.BASE_Y; s.on = true;
      var w = P.world(ps), d = P.dir(side, cd.ang + off);
      P.fire(w, d.x, d.y, cd.power);
      P.run(w, 12);
      sc = 0;
      var practice = M.mode === 'practice', touched = false, last = lastWaits(M) && !w.ev.some(function (e) { return e.type === 'pocket' && e.k === 'q'; });
      w.ev.forEach(function (e) {
        if (e.type === 'hit' && (e.ka === 's' || e.kb === 's')) touched = true;
        if (e.type !== 'pocket') return;
        if (e.k === 's') sc -= 30;
        else if (e.k === 'q') sc += practice ? 10 : (b.queen.st === 'on' && (!M.opts.queenFirst || offBoard(b, c) > 0) ? 9 : -2);
        else if (practice || e.k === c) sc += last ? 0 : 10;
        else sc -= 9;
      });
      if (!touched) sc -= 5;
    }
    cd.sims = (cd.sims || 0) + sc * (ti === 0 ? 2 : 1);
    if (ti === nTry - 1) {
      cd.sim = cd.sims / (nTry + 1);
      if (!plan.best || cd.sim > plan.best.sim || (cd.sim === plan.best.sim && cd.geo > plan.best.geo)) plan.best = cd;
    }
    return plan.i < plan.cands.length * nTry;
  }
  function aiPick(M, plan, rnd) {
    rnd = rnd || Math.random;
    var cd = plan.best || plan.cands[0], nz = NOISE[M.opts.level] || NOISE.medium;
    function gauss() { return (rnd() + rnd() + rnd() - 1.5) / 0.5; }   /* roughly −3…3, standard deviation 1 */
    var ang = cd.ang + nz[0] * gauss(), pw = cd.power * (1 + nz[1] * gauss());
    return { x: cd.x, ang: Math.max(-88, Math.min(88, ang)), power: Math.max(0.05, Math.min(1, pw)), plan: cd };
  }

  var api = {
    MATCH: MATCH, MODES: MODES, seating: seating, sidesOf: sidesOf, okSeat: okSeat, pack: pack, unpack: unpack, play: play, check: check, r2: r2, r3: r3, sideOf: sideOf, other: other, newMatch: newMatch, newBoard: newBoard, nextBoard: nextBoard,
    resolve: resolve, placeStriker: placeStriker, placeFree: placeFree, onBoard: onBoard, offBoard: offBoard, striker: striker,
    aiPlan: aiPlan, aiStep: aiStep, aiPick: aiPick, NOISE: NOISE
  };
  root.CRRULES = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
