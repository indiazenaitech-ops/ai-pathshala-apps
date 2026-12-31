/* Call Break, Spades and Hearts: the rules, and nothing else. No screen, no clock, no chance except the numbers that come from the seed.
 *
 *   var S = CardRules.start('spades', seed, { beat: true, spade: true });      a new game, first round dealt
 *   CardRules.waiting(S)        the seats that must do something now ([] = the round or the game is over)
 *   CardRules.legal(S, seat)    what this seat may do: numbers to call, cards to give, or cards to play
 *   CardRules.act(S, 'c17')     the next state, or null when it is not allowed (S itself stays as it is)
 *   CardRules.step(S, 'c17')    the same, but changes S itself: true or false
 *   CardRules.view(S, seat)     what this seat may know: no hidden cards, no seed. The computer players and a room get only this.
 *
 * What a player does is a short text, so that a game can be saved or sent as a list of them:
 *   'b4' call 4 tricks · 'p2:5,17,40' seat 2 gives these three cards · 'c17' play card 17 (both by the seat on turn) · 'n11' next round
 *   'o10' other rules before the first card (the two digits: must beat, new deal without a spade)
 *
 * Seats 0 to 3 sit clockwise: 0 = you, 1 = on your left, 2 = opposite, 3 = on your right. Cards 0 to 51: suit * 13 + rank, suits ♠ ♥ ♣ ♦, rank 0 = 2 ... 12 = ace.
 * Call Break points are kept in whole tenths, so that 0.1 for an extra trick never becomes 0.30000000000000004.
 *
 * Followed here: Call Break as at catsatcards.com and in the variations at pagat.com (anticlockwise, must beat, a spade that wins must be played, five rounds);
 * Spades and Hearts as at pagat.com (clockwise), with Bicycle's rule that the first trick of Hearts carries no points. */
(function (root) {
  'use strict';
  var SPADE = 0, HEART = 1, CLUB2 = 26, QUEEN = 10;      /* 26 = the two of clubs, 10 = the queen of spades */
  var GAMES = { 'call-break': { dir: 3, low: 1, sides: 4, rounds: 5 }, spades: { dir: 1, low: 0, sides: 2, goal: 500 }, hearts: { dir: 1, low: 0, sides: 4, goal: 100 } };
  var GIVE = [1, 3, 2, 0];      /* Hearts: three cards go left, right, across, and in the fourth round nowhere */

  function suit(c) { return (c / 13) | 0; }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  /* numbers from a seed (mulberry32): the same on every device */
  function stream(a) {
    a = a >>> 0; a = Math.imul(a ^ (a >>> 16), 2246822507); a = Math.imul(a ^ (a >>> 13), 3266489909); a = (a ^ (a >>> 16)) >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function points(c) { return suit(c) === HEART ? 1 : c === QUEEN ? 13 : 0; }
  function side(game, seat) { return game === 'spades' ? seat % 2 : seat; }
  function seatOf(S, i) { return (S.lead + i * S.dir) % 4; }      /* who played the i-th card of the trick on the table */
  function beats(c, b) { return suit(c) === suit(b) ? c > b : false; }
  /* the place of the winning card in a trick */
  function winner(game, trick) {
    var w = 0, b = trick[0], i, c;
    for (i = 1; i < trick.length; i++) { c = trick[i]; if (beats(c, b) || (game !== 'hearts' && suit(c) === SPADE && suit(b) !== SPADE)) { b = c; w = i; } }
    return w;
  }

  /* ---------- dealing ---------- */
  function shuffled(seed, round, o, game) {
    var rnd = stream((seed ^ Math.imul(round + 1, 2654435761)) >>> 0), d = [], i, j, t, h, ok;
    for (;;) {
      for (i = 0; i < 52; i++) d[i] = i;
      for (i = 51; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = d[i]; d[i] = d[j]; d[j] = t; }
      h = [0, 1, 2, 3].map(function (s) { return d.slice(s * 13, s * 13 + 13).sort(function (a, b) { return a - b; }); });
      ok = game !== 'call-break' || !o.spade || h.every(function (l) { return l[0] < 13; });
      if (ok) return h;
    }
  }
  function deal(S) {
    S.hands = shuffled(S.seed, S.round, S.o, S.game); S.bids = [null, null, null, null]; S.gave = [null, null, null, null]; S.got = [null, null, null, null];
    S.won = [0, 0, 0, 0]; S.pts = [0, 0, 0, 0]; S.trick = []; S.past = []; S.open = false; S.lead = S.turn = (S.dealer + S.dir) % 4;
    S.give = S.game === 'hearts' ? GIVE[S.round % 4] : 0; S.phase = S.game !== 'hearts' ? 'bid' : S.give ? 'pass' : 'play'; if (S.phase === 'play') first(S); return S;
  }
  function first(S) { S.phase = 'play'; S.lead = S.turn = S.game === 'hearts' ? S.hands.findIndex(function (h) { return h.indexOf(CLUB2) >= 0; }) : (S.dealer + S.dir) % 4; }
  function start(game, seed, o) {
    if (!has(GAMES, game)) return null; var g = GAMES[game], z = g.sides === 2 ? [0, 0] : [0, 0, 0, 0]; o = o || {};
    var S = { v: 1, game: game, dir: g.dir, o: { beat: o.beat !== false, spade: o.spade !== false }, seed: seed >>> 0, luck: Math.floor(stream(seed ^ 0x5bd1e995)() * 4294967296), round: 0, dealer: 0, total: z, bags: [0, 0], rounds: [], best: [] };
    S.dealer = Math.floor(stream(seed ^ 0x2545f491)() * 4); return deal(S);
  }

  /* ---------- what is allowed ---------- */
  function waiting(S) { return S.phase === 'pass' ? [0, 1, 2, 3].filter(function (s) { return !S.gave[s]; }) : S.phase === 'bid' || S.phase === 'play' ? [S.turn] : []; }
  function only(h, s) { return h.filter(function (c) { return suit(c) === s; }); }
  function rest(h, s) { return h.filter(function (c) { return suit(c) !== s; }); }
  /* the cards a hand may play now, and why not the others: { l: cards, k: reason or '', s: suit, c: card to beat } */
  function rule(S, h) {
    var T = S.trick, G = S.game, l, up, b, led, start1 = !S.past.length;
    if (!T.length) {
      if (G === 'hearts' && start1 && h.indexOf(CLUB2) >= 0) return { l: [CLUB2], k: 'club2' };
      if (G !== 'call-break' && !S.open) { var x = G === 'spades' ? SPADE : HEART; l = rest(h, x); if (l.length && l.length < h.length) return { l: l, k: G === 'spades' ? 'nospade' : 'noheart', s: x }; }
      return { l: h.slice(), k: '' };
    }
    led = suit(T[0]); l = only(h, led); b = T[winner(G, T)];
    if (l.length) {
      if (G === 'call-break' && S.o.beat && suit(b) === led) { up = l.filter(function (c) { return c > b; }); if (up.length) return { l: up, k: up.length < h.length ? (up.length < l.length ? 'beat' : 'follow') : '', s: led, c: b }; }
      return { l: l, k: l.length < h.length ? 'follow' : '', s: led };
    }
    if (G === 'call-break') { l = only(h, SPADE); if (suit(b) === SPADE) l = l.filter(function (c) { return c > b; }); if (l.length) return { l: l, k: l.length < h.length ? (suit(b) === SPADE ? 'over' : 'cut') : '', s: led, c: b }; }
    if (G === 'hearts' && start1) { l = h.filter(function (c) { return !points(c); }); if (l.length) return { l: l, k: l.length < h.length ? 'clean' : '', s: led }; }
    return { l: h.slice(), k: '' };
  }
  function legal(S, seat) {
    if (S.phase === 'pass') return S.gave[seat] ? [] : S.hands[seat].slice();
    if (S.turn !== seat) return [];
    if (S.phase === 'bid') { var l = [], i; for (i = GAMES[S.game].low; i <= 13; i++) l.push(i); return l; }
    return S.phase === 'play' ? rule(S, S.hands[seat]).l : [];
  }

  /* ---------- what happens ---------- */
  /* a card that was checked before */
  function play(S, c) {
    var h = S.hands[S.turn], w, i; h.splice(h.indexOf(c), 1); S.trick.push(c); if (suit(c) === (S.game === 'hearts' ? HEART : SPADE)) S.open = true;
    if (S.trick.length < 4) { S.turn = (S.turn + S.dir) % 4; return; }
    w = seatOf(S, winner(S.game, S.trick)); S.won[w]++; if (S.game === 'hearts') for (i = 0; i < 4; i++) S.pts[w] += points(S.trick[i]);
    S.past.push({ l: S.lead, c: S.trick, w: w }); S.trick = []; S.lead = S.turn = w; if (S.past.length === 13) settle(S);
  }
  /* the points of one round. won = tricks of every seat, pts = penalty points of every seat (Hearts), bags = extra tricks kept from the rounds before (Spades) */
  function count(game, bids, won, pts, bags) {
    if (game === 'call-break') return { add: bids.map(function (b, s) { return won[s] >= b ? b * 10 + won[s] - b : -b * 10; }) };
    if (game === 'hearts') { var m = pts.indexOf(26); return m < 0 ? { add: pts.slice() } : { add: [0, 1, 2, 3].map(function (s) { return s === m ? 0 : 26; }), moon: m }; }
    var out = { add: [0, 0], bags: bags.slice(), fine: [0, 0] };
    [0, 1].forEach(function (x) {
      var call = 0, got = 0, extra = 0, a = 0;
      [x, x + 2].forEach(function (s) { if (bids[s]) { call += bids[s]; got += won[s]; } else { a += won[s] ? -100 : 100; extra += won[s]; } });      /* tricks after a failed 0 do not help the partner, they are extra tricks */
      if (call) { if (got >= call) { a += call * 10; extra += got - call; } else a -= call * 10; }
      a += extra; out.bags[x] += extra; while (out.bags[x] >= 10) { out.bags[x] -= 10; out.fine[x] += 100; } out.add[x] = a - out.fine[x];
    });
    return out;
  }
  function settle(S) {
    var g = GAMES[S.game], r = count(S.game, S.bids, S.won, S.pts, S.bags), top, l;
    r.add.forEach(function (a, i) { S.total[i] += a; }); if (r.bags) S.bags = r.bags;
    S.rounds.push({ b: S.bids.slice(), w: S.won.slice(), p: S.pts.slice(), a: r.add, m: r.moon === undefined ? -1 : r.moon, f: r.fine || [0, 0], g: S.bags.slice() });
    top = Math[S.game === 'hearts' ? 'min' : 'max'].apply(null, S.total); l = S.total.map(function (t, i) { return t === top ? i : -1; }).filter(function (i) { return i >= 0; });
    /* Call Break ends after five rounds, equal scores share the place. The others end at their goal; when the best are equal then, one more round is played. */
    var over = g.rounds ? S.rounds.length === g.rounds : S.total.some(function (t) { return t >= g.goal; }) && l.length === 1;
    S.phase = over ? 'over' : 'end'; S.turn = -1; if (over) S.best = l;
  }
  function opts(t) { return /^[01][01]$/.test(t) ? { beat: t[0] === '1', spade: t[1] === '1' } : null; }
  function step(S, a) {
    if (typeof a !== 'string') return false; var k = a[0], t = a.slice(1), o, n, m, s, l;
    if (k === 'c') { if (S.phase !== 'play' || !/^\d{1,2}$/.test(t)) return false; n = +t; if (rule(S, S.hands[S.turn]).l.indexOf(n) < 0) return false; play(S, n); return true; }
    if (k === 'b') { if (S.phase !== 'bid' || !/^\d{1,2}$/.test(t) || +t > 13 || +t < GAMES[S.game].low) return false; S.bids[S.turn] = +t; S.turn = (S.turn + S.dir) % 4; if (S.bids[S.turn] !== null) first(S); return true; }
    if (k === 'p') {
      m = /^([0-3]):(\d{1,2}),(\d{1,2}),(\d{1,2})$/.exec(t); if (S.phase !== 'pass' || !m) return false; s = +m[1]; l = [+m[2], +m[3], +m[4]]; if (S.gave[s] || l[0] === l[1] || l[0] === l[2] || l[1] === l[2] || l.some(function (c) { return S.hands[s].indexOf(c) < 0; })) return false;
      S.gave[s] = l.sort(function (x, y) { return x - y; }); if (S.gave.some(function (x) { return !x; })) return true;
      for (s = 0; s < 4; s++) S.hands[s] = S.hands[s].filter(function (c) { return S.gave[s].indexOf(c) < 0; });
      for (s = 0; s < 4; s++) { n = (s + S.give) % 4; S.got[n] = S.gave[s].slice(); S.hands[n] = S.hands[n].concat(S.gave[s]).sort(function (x, y) { return x - y; }); }
      first(S); return true;
    }
    if (k === 'n') { o = opts(t); if (S.phase !== 'end' || !o) return false; S.o = o; S.round++; S.dealer = (S.dealer + S.dir) % 4; deal(S); return true; }
    if (k === 'o') { o = opts(t); if (!o || !fresh(S)) return false; S.o = o; deal(S); return true; }
    return false;
  }
  /* no card of this round has been played yet */
  function fresh(S) { return (S.phase === 'bid' || S.phase === 'play') && !S.past.length && !S.trick.length; }
  function act(S, a) { var n = copy(S); return step(n, a) ? n : null; }
  /* a saved game: { game, seed, o, m: [everything that was done] } → the state, or null when it does not fit the rules */
  function replay(x) {
    if (!x || typeof x !== 'object' || !has(GAMES, x.game) || !Number.isInteger(x.seed) || x.seed < 0 || x.seed > 4294967295 || typeof x.o !== 'string' || !opts(x.o) || !Array.isArray(x.m) || x.m.length > 20000) return null;
    var S = start(x.game, x.seed, opts(x.o)), i; for (i = 0; i < x.m.length; i++) if (!step(S, x.m[i])) return null; return S;
  }

  function view(S, seat) {
    return copy({ game: S.game, dir: S.dir, o: S.o, luck: S.luck, round: S.round, dealer: S.dealer, phase: S.phase, seat: seat, hand: S.hands[seat], left: S.hands.map(function (h) { return h.length; }), bids: S.bids, give: S.give, gave: S.gave[seat], got: S.got[seat],
      turn: S.turn, lead: S.lead, trick: S.trick, open: S.open, won: S.won, pts: S.pts, past: S.past, total: S.total, bags: S.bags });
  }

  root.CardRules = { GAMES: GAMES, start: start, act: act, step: step, replay: replay, view: view, waiting: waiting, legal: legal, rule: rule, count: count, winner: winner, seatOf: seatOf, side: side, suit: suit, points: points, fresh: fresh, stream: stream, play: play, CLUB2: CLUB2, QUEEN: QUEEN };
})(typeof window === 'undefined' ? module.exports : window);
