/* The three computer players (and the Hint button). They get only CardRules.view(state, seat): their own cards and what lies open on the table, never the hidden cards.
 *
 *   easy     plays an allowed card without much thought
 *   medium   follows the habits of a careful player (pick, call, give below)
 *   hard     deals the unseen cards many times at random, in every way that still fits what was played, lets the round be played to its end with those habits, and takes what went best on average
 *
 *   CardBrain.choose(view, level)   → 'c17', 'b3', 'p1:4,20,51': what this seat does (the form of rules.js)
 *   CardBrain.start(view, level)    → { step() } the same in small bites, so that a slow phone stays awake: step() gives the answer or null = not ready
 * The same view and level always give the same answer. */
(function (root) {
  'use strict';
  var R = root.CardRules || require('./rules.js').CardRules, suit = R.suit;
  function rank(c) { return c % 13; }

  /* ---------- the round as it is played on in the head: same shape as the state of rules.js, plus the cards that are gone ---------- */
  function table(v, hands) {
    var g = new Uint8Array(52), i, j, p = v.past; for (i = 0; i < p.length; i++) for (j = 0; j < 4; j++) g[p[i].c[j]] = 1; for (i = 0; i < v.trick.length; i++) g[v.trick[i]] = 1;
    return { game: v.game, dir: v.dir, o: v.o, round: v.round, dealer: v.dealer, phase: 'play', hands: hands, bids: v.bids.slice(), turn: v.turn, lead: v.lead, trick: v.trick.slice(), open: v.open, won: v.won.slice(), pts: v.pts.slice(), past: p.slice(),
      total: v.total.slice(), bags: v.bags.slice(), rounds: [], best: [], gone: g, give: v.give };
  }
  function put(P, c) { P.gone[c] = 1; R.play(P, c); }
  function count(h, s) { var n = 0, i; for (i = 0; i < h.length; i++) if (suit(h[i]) === s) n++; return n; }
  /* cards of the same suit above c that other players may still hold */
  function above(P, h, c) { var n = 0, x, e = (suit(c) + 1) * 13; for (x = c + 1; x < e; x++) if (!P.gone[x] && h.indexOf(x) < 0) n++; return n; }
  /* how many cards of a suit the others still hold */
  function out(P, h, s) { var n = 0, x; for (x = s * 13; x < s * 13 + 13; x++) if (!P.gone[x]) n++; return n - count(h, s); }
  function best(l, f) { var b = l[0], m = -1e9, i, k; for (i = 0; i < l.length; i++) { k = f(l[i]); if (k > m) { m = k; b = l[i]; } } return b; }
  function low(l) { return best(l, function (c) { return -rank(c) - (suit(c) === 0 ? 20 : 0); }); }
  /* the card to throw away when it cannot win: small, and first from a suit that will soon be empty */
  function dump(P, h, l) { var sp = count(h, 0); return best(l, function (c) { var s = suit(c), n = count(h, s), k = -rank(c) * 2; if (s === 0) return k - 30; if (n === 1 && sp) k += 5; if (n === 2 && rank(c) >= 10) k -= 6; return k - n * .2; }); }

  /* ---------- one card, by habit ---------- */
  function pickBreak(P, me, l) {
    var h = P.hands[me], T = P.trick, sp = count(h, 0), b, w, top;
    if (!T.length) return best(l, function (c) {
      var s = suit(c), n = count(h, s), o = out(P, h, s), k = rank(c), a = above(P, h, c);
      if (s === 0) return a ? 2 - k : (o ? 32 + (sp > 4 ? 20 : 0) : 12);
      if (!a) return o > 6 ? 70 + o : o > 3 ? 46 + o : 14 + o;
      return 24 - k * 1.4 + (n === 1 && sp ? 7 : 0) - (k >= 9 && n > 1 ? 9 : 0) + (a === 1 && n > 2 ? 3 : 0);
    });
    b = T[R.winner(P.game, T)]; w = l.filter(function (c) { return suit(c) === suit(b) ? c > b : suit(c) === 0; });
    if (!w.length) return dump(P, h, l);
    if (T.length === 3) return w.reduce(function (x, y) { return x < y ? x : y; });
    top = w[w.length - 1]; return !above(P, h, top) && suit(top) !== 0 ? top : w[0];
  }
  function pickSpades(P, me, l) {
    var h = P.hands[me], T = P.trick, p = (me + 2) % 4, need, nil = !P.bids[me] && !P.won[me], pNil = P.bids[p] === 0 && !P.won[p], b, w, lose, ws, last, sp = count(h, 0), top;
    if (T.length) { b = T[R.winner(P.game, T)]; ws = R.seatOf(P, R.winner(P.game, T)); w = l.filter(function (c) { return suit(c) === suit(b) ? c > b : suit(c) === 0; }); lose = l.filter(function (c) { return w.indexOf(c) < 0; }); }
    if (nil) {
      if (!T.length) return best(l, function (c) { return above(P, h, c) * 2 - rank(c) - (suit(c) === 0 ? 6 : 0); });
      if (lose.length) return best(lose, function (c) { return rank(c) + (suit(c) === 0 ? 14 : 0) + (above(P, h, c) < 4 ? 4 : 0); }); return w[0];
    }
    need = (P.bids[me] || 0) + (P.bids[p] || 0) - (P.bids[me] ? P.won[me] : 0) - (P.bids[p] ? P.won[p] : 0);
    if (!T.length) {
      if (pNil) return best(l, function (c) { return (above(P, h, c) ? 0 : 30) + rank(c) - (suit(c) === 0 ? 20 : 0); });
      if (need > 0) return best(l, function (c) { var s = suit(c), n = count(h, s), o = out(P, h, s), a = above(P, h, c), k = rank(c); if (s === 0) return a ? 1 - k : 30 + (sp > 4 ? 22 : 0) - (o ? 0 : 20); if (!a) return o > 6 ? 70 + o : o > 3 ? 45 + o : 12 + o; return 24 - k * 1.4 + (n === 1 && sp ? 6 : 0) - (k >= 9 && n > 1 ? 9 : 0); });
      return best(l, function (c) { return above(P, h, c) * 2 - rank(c) - (suit(c) === 0 ? 8 : 0); });
    }
    last = T.length === 3;
    if (pNil && ws === p && w.length) return last ? w[0] : w[w.length - 1];
    if (!w.length) return need > 0 || pNil ? dump(P, h, lose) : best(lose, function (c) { return rank(c) + (suit(c) === 0 ? 4 : 0); });
    if (need > 0) {
      if (ws === p && (last || !above(P, h, b) || suit(w[0]) === 0) && lose.length) return dump(P, h, lose);
      if (last) return w[0]; top = w[w.length - 1]; if (suit(top) === 0 && suit(T[0]) !== 0) return w[0]; if (!above(P, h, top)) return top;
      if (T.length === 1 && lose.length) return low(lose); return T.length === 2 && ws !== p ? top : lose.length ? low(lose) : w[0];
    }
    if (lose.length) return best(lose, function (c) { return rank(c) + (suit(c) === 0 ? 4 : 0); }); return last ? w[w.length - 1] : w[0];
  }
  function pickHearts(P, me, l) {
    var h = P.hands[me], T = P.trick, Q = R.QUEEN, qOut = !P.gone[Q] && h.indexOf(Q) < 0, led, b, i, under, dirty = 0, last;
    if (!T.length) return best(l, function (c) {
      var s = suit(c), a = above(P, h, c), o = out(P, h, s), k = rank(c), z; if (c === Q) return -90; z = (o ? a / o : 0) * 20 - k * .5; if (s === 0 && qOut) z += k < 10 ? 9 : -25; if (!o) z -= 30; if (s === 1) z -= 3; if (o < 4 && k > 7) z -= 8; return z;
    });
    led = suit(T[0]); b = T[R.winner('hearts', T)]; last = T.length === 3; for (i = 0; i < T.length; i++) dirty += R.points(T[i]);
    if (suit(l[0]) === led) {
      under = l.filter(function (c) { return c < b; }); if (under.indexOf(Q) >= 0) return Q;
      if (under.length) return under[under.length - 1];
      if (last && !dirty) return best(l, function (c) { return c === Q ? -50 : rank(c); });
      if (!P.past.length) return best(l, rank);
      if (led === 0 && qOut) { under = l.filter(function (c) { return rank(c) < 10; }); if (under.length) return under[under.length - 1]; }
      return last ? best(l, function (c) { return c === Q ? -50 : rank(c); }) : best(l, function (c) { return c === Q ? -50 : -rank(c); });
    }
    return best(l, function (c) { var s = suit(c), k = rank(c); if (c === Q) return 99; if (s === 0 && qOut && k > 10) return 60 + k; if (s === 1) return 24 + k; return k * 1.6 + (count(h, s) === 1 ? 5 : 0); });
  }
  function pick(P, me, l) { return l.length === 1 ? l[0] : P.game === 'hearts' ? pickHearts(P, me, l) : P.game === 'spades' ? pickSpades(P, me, l) : pickBreak(P, me, l); }

  /* ---------- the call, by habit: about how many tricks a hand is worth ---------- */
  function worth(h, beat) {
    var n = [0, 1, 2, 3].map(function (s) { return count(h, s); }), e = 0, sp = n[0], ruff = 0, s, A, K, Q;
    if (h.indexOf(12) >= 0) e += 1; if (h.indexOf(11) >= 0) e += sp > 1 ? .95 : .7; if (h.indexOf(10) >= 0) e += sp > 2 ? .8 : .35; if (h.indexOf(9) >= 0) e += sp > 3 ? .6 : .2; if (h.indexOf(8) >= 0 && sp > 4) e += .4;
    if (sp > 4) e += (sp - 4) * .75;
    for (s = 1; s < 4; s++) { A = h.indexOf(s * 13 + 12) >= 0; K = h.indexOf(s * 13 + 11) >= 0; Q = h.indexOf(s * 13 + 10) >= 0; if (A) e += n[s] > 6 ? .6 : .9; if (K) e += n[s] < 2 ? .3 : n[s] > 5 ? .4 : A ? .75 : .6; if (Q) e += n[s] < 3 || n[s] > 5 ? .1 : A || K ? .35 : .2; ruff += n[s] === 0 ? 1.1 : n[s] === 1 ? .6 : n[s] === 2 ? .2 : 0; }
    return e + Math.min(ruff, Math.max(0, sp - (h.indexOf(12) >= 0) - (h.indexOf(11) >= 0) - (h.indexOf(10) >= 0)) * .7) - (beat ? .15 : 0);
  }
  function call(v, h) {
    var e = worth(h, v.game === 'call-break' && v.o.beat), sp = count(h, 0), nil;
    if (v.game === 'call-break') return Math.max(1, Math.min(13, Math.round(e)));
    nil = sp < 4 && h.every(function (c) { return suit(c) !== 0 || rank(c) < 9; }) && [1, 2, 3].every(function (s) { var l = h.filter(function (c) { return suit(c) === s; }); return !l.length || rank(l[0]) < 4 && (l.length < 2 || rank(l[1]) < 8); }) && e < 1.4;
    return nil ? 0 : Math.max(1, Math.min(13, Math.round(e + .1)));
  }

  /* ---------- three cards to give away (Hearts), by habit ---------- */
  function heavy(h, c) {
    var s = suit(c), k = rank(c), n = count(h, s), l; if (s === 0) { l = count(h.filter(function (x) { return x < 10; }), 0); return k >= 10 ? (l < 4 ? (c === R.QUEEN ? 60 : 45 + k) : -5) : -12 + k * .1; }
    if (s === 1) return k > 7 ? 18 + k : k * .8; return k * 1.7 + (n < 4 ? (4 - n) * 4 : 0) - (k < 4 ? 8 : 0);
  }
  function give(h) { var l = h.slice(), g = []; while (g.length < 3) { var c = best(l, function (x) { return heavy(l, x); }); g.push(c); l.splice(l.indexOf(c), 1); } return g.sort(function (a, b) { return a - b; }); }

  /* ---------- what the others cannot hold ---------- */
  /* Somebody who played c would not have been allowed to if they had held x: then they do not hold x. Tried with the rules themselves, so it is right for all three games. */
  function cannot(v) {
    var no = [0, 1, 2, 3].map(function () { return new Uint8Array(52); }), S = { game: v.game, o: v.o, trick: [], open: false, past: [] }, key = v.game === 'hearts' ? 1 : 0;
    v.past.concat(v.trick.length ? [{ l: v.lead, c: v.trick }] : []).forEach(function (t, i) {
      S.past.length = i; S.trick = []; t.c.forEach(function (c, j) { var s = (t.l + j * v.dir) % 4, x; if (s !== v.seat) for (x = 0; x < 52; x++) if (!no[s][x] && x !== c && R.rule(S, x < c ? [x, c] : [c, x]).l.indexOf(c) < 0) no[s][x] = 1; S.trick.push(c); if (suit(c) === key) S.open = true; });
    });
    return no;
  }
  /* deals the unseen cards at random so that everything above still fits; sure = cards given away in Hearts that were not played yet */
  function guess(v, no, rnd) {
    var seen = new Uint8Array(52), left = v.left.slice(), hands = [[], [], [], []], l = [], x, i, s, z, k, t, d, j, done;
    v.hand.forEach(function (c) { seen[c] = 1; }); v.past.forEach(function (p) { p.c.forEach(function (c) { seen[c] = 1; }); }); v.trick.forEach(function (c) { seen[c] = 1; }); left[v.seat] = 0;
    if (v.gave && v.phase === 'play') { t = (v.seat + v.give) % 4; v.gave.forEach(function (c) { if (!seen[c]) { seen[c] = 1; hands[t].push(c); left[t]--; } }); }
    for (x = 0; x < 52; x++) if (!seen[x]) l.push({ c: x, n: (no[0][x] ? 0 : 1) + (no[1][x] ? 0 : 1) + (no[2][x] ? 0 : 1) + (no[3][x] ? 0 : 1), r: rnd() });
    l.sort(function (a, b) { return a.n - b.n || a.r - b.r; });
    for (i = 0; i < l.length; i++) {
      x = l[i].c; z = 0; for (s = 0; s < 4; s++) if (s !== v.seat && !no[s][x]) z += left[s];
      if (z) { k = rnd() * z; for (s = 0; s < 4; s++) if (s !== v.seat && !no[s][x] && left[s]) { k -= left[s]; if (k < 0) break; } if (s > 3) for (s = 3; s === v.seat || no[s][x] || !left[s]; s--); }
      else { /* full where it fits: somebody there gives a card to a seat with room */
        done = false; for (s = 0; s < 4 && !done; s++) if (s !== v.seat && !no[s][x]) for (j = 0; j < hands[s].length && !done; j++) for (t = 0; t < 4; t++) if (left[t] > 0 && t !== v.seat && !no[t][hands[s][j]]) { d = hands[s].splice(j, 1)[0]; hands[t].push(d); left[t]--; left[s]++; done = true; break; }
        if (done) s--; else for (s = 0; left[s] <= 0; s++);
      }
      hands[s].push(x); left[s]--;
    }
    hands[v.seat] = v.hand.slice(); for (s = 0; s < 4; s++) if (s !== v.seat) hands[s].sort(function (a, b) { return a - b; }); return hands;
  }

  /* ---------- how good a finished round is for a seat ---------- */
  function value(P, me) {
    var r = P.rounds[0], a = r.a, o;
    if (P.game === 'call-break') return a[me] - (a[0] + a[1] + a[2] + a[3] - a[me]) / 9;
    if (P.game === 'hearts') return (a[0] + a[1] + a[2] + a[3] - a[me]) / 3 - a[me];
    o = me % 2; return a[o] + r.f[o] - 9 * (extra(r, o)) - (a[1 - o] + r.f[1 - o] - 9 * extra(r, 1 - o));
  }
  function extra(r, x) { var n = 0, c = 0, g = 0; [x, x + 2].forEach(function (s) { if (r.b[s]) { c += r.b[s]; g += r.w[s]; } else n += r.w[s]; }); return n + Math.max(0, c ? g - c : 0); }
  function finish(P) { while (P.phase === 'play') { var l = R.rule(P, P.hands[P.turn]).l; put(P, pick(P, P.turn, l)); } return P; }

  /* cards that are worth the same (nothing unseen between them) count as one */
  function different(v, l) {
    var P = { gone: new Uint8Array(52) }; v.past.forEach(function (p) { p.c.forEach(function (c) { P.gone[c] = 1; }); });
    return l.filter(function (c) { for (var x = c + 1; x < (suit(c) + 1) * 13; x++) { if (l.indexOf(x) >= 0) return v.game === 'hearts' && R.points(x) !== R.points(c); if (!P.gone[x] && v.hand.indexOf(x) < 0) return true; } return true; });
  }

  /* ---------- the three strengths ---------- */
  function luck(v) { return R.stream((v.luck ^ Math.imul(v.round * 64 + v.past.length * 4 + v.trick.length + 1, 2654435761) ^ Math.imul(v.seat + 1, 40503)) >>> 0); }
  function own(v) { return [0, 1, 2, 3].map(function (s) { return s === v.seat ? v.hand : []; }); }
  function start(v, level) {
    var rnd = luck(v), me = v.seat, l, P, no, n = 0, N, sum, answer = null;
    if (v.phase === 'pass') {
      if (level === 'easy') { l = v.hand.slice(); var g = [best(l, rank)]; while (g.length < 3) { var c = l[Math.floor(rnd() * l.length)]; if (g.indexOf(c) < 0) g.push(c); } answer = g; } else answer = give(v.hand);
      answer = 'p' + me + ':' + answer.join();
    } else if (v.phase === 'bid') {
      var b = call(v, v.hand), top = v.game === 'spades' ? 0 : 1;
      if (level === 'easy') { b = Math.max(1, Math.round(worth(v.hand) + rnd() * 3 - 1.2)); answer = 'b' + Math.min(13, b); }
      else if (level !== 'hard') answer = 'b' + b;
      else {      /* plays the round in the head: how often are 1, 2, 3 ... tricks made? */
        no = [0, 1, 2, 3].map(function () { return new Uint8Array(52); }); N = 80; sum = new Float64Array(14); var nil = v.game === 'spades' && b < 3 ? 0 : -1, nilOk = 0;
        return { step: function () {
          var h = guess(v, no, rnd), w = Object.assign({}, v, { phase: 'play', turn: (v.dealer + v.dir) % 4, lead: (v.dealer + v.dir) % 4 }), P, i, k, z, m;
          P = table(w, h.map(function (x) { return x.slice(); })); for (i = 0; i < 4; i++) if (P.bids[i] === null) P.bids[i] = i === me ? Math.max(b, 1) : call(v, h[i]); finish(P); sum[P.won[me]]++;
          if (nil === 0) { P = table(w, h); for (i = 0; i < 4; i++) if (P.bids[i] === null) P.bids[i] = i === me ? 0 : call(v, h[i]); finish(P); if (!P.won[me]) nilOk++; }
          if (++n < N) return null; m = -1e9; for (k = 1; k < 14; k++) { z = 0; for (i = 0; i < 14; i++) z += sum[i] * (i >= k ? k * 10 + (v.game === 'spades' ? -(i - k) * 4 : i - k) : v.game === 'spades' ? -k * 4 : -k * 10); if (z > m) { m = z; b = k; } }
          if (nil === 0 && nilOk / N > .97) b = 0; return 'b' + Math.max(top, b);
        } };
      }
    } else {
      P = table(v, own(v)); l = R.rule(P, v.hand).l;
      if (l.length === 1) answer = 'c' + l[0];
      else if (level === 'easy') answer = 'c' + (rnd() < .45 ? l[Math.floor(rnd() * l.length)] : pick(P, me, l));
      else if (level !== 'hard') answer = 'c' + pick(P, me, l);
      else {
        l = different(v, l); if (l.length === 1) return { step: function () { return 'c' + l[0]; } };
        var habit = pick(P, me, l); no = cannot(v); N = v.past.length < 3 ? 60 : 80; sum = new Float64Array(l.length);
        return { step: function () {
          var h = guess(v, no, rnd), i, Q, b = 0; for (i = 0; i < l.length; i++) { Q = table(v, h.map(function (x) { return x.slice(); })); put(Q, l[i]); finish(Q); sum[i] += value(Q, me); }
          if (++n < N) return null; for (i = 0; i < l.length; i++) { sum[i] += l[i] === habit ? N * .15 : 0; if (sum[i] > sum[b]) b = i; } return 'c' + l[b];
        } };
      }
    }
    return { step: function () { return answer; } };
  }
  function choose(v, level) { var s = start(v, level), a; while (!(a = s.step())); return a; }

  root.CardBrain = { choose: choose, start: start, cannot: cannot, guess: guess, worth: worth, call: call, give: give };
})(typeof window === 'undefined' ? module.exports : window);
