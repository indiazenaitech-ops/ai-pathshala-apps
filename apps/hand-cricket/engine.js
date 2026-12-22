/* Hand Cricket (apps/hand-cricket): rules and the computer player. No page code here.
   Both sides show 1 to 6. Different numbers: the batter scores their own number. Same number: out. */
(function (root) {
  'use strict';
  const N = [1, 2, 3, 4, 5, 6];

  /* a match: side 0 = you / player 1, side 1 = computer / player 2; balls 0 = no limit */
  function start(o) { return { opp: o.opp, lvl: o.lvl, wk: o.wk, balls: o.balls, first: null, inn: 0, s: [blank(), blank()], over: false }; }
  function blank() { return { r: 0, w: 0, b: 0, log: [] }; }
  const batter = (m) => (m.inn === 0 ? m.first : 1 - m.first), innings = (m) => m.s[m.inn], target = (m) => m.s[0].r + 1;
  const need = (m) => (m.inn === 1 ? Math.max(0, target(m) - m.s[1].r) : null), left = (m) => (m.balls ? m.balls - innings(m).b : null);

  /* one ball; returns what happened: {out, runs, endInn, endMatch} */
  function ball(m, bat, bowl) {
    if (m.over) return null;
    const i = innings(m), out = bat === bowl; i.b++;
    if (out) { i.w++; i.log.push('W'); } else { i.r += bat; i.log.push(bat); }
    const done = i.w >= m.wk || (m.balls && i.b >= m.balls) || (m.inn === 1 && i.r >= target(m)), res = { out, runs: out ? 0 : bat, endInn: false, endMatch: false };
    if (done) { if (m.inn === 0) { m.inn = 1; res.endInn = true; } else { m.over = true; res.endMatch = true; } }
    return res;
  }
  /* the side that won, or -1 for a tie */
  function winner(m) { const a = m.s[0].r, b = m.s[1].r; return a === b ? -1 : a > b ? m.first : 1 - m.first; }

  /* ---------- the computer: it counts the other player's earlier picks ----------
     seen: a string of digits, oldest first. Three clues are added up: how often each number came (newer picks count more),
     what came after the last number, and what came after the last two numbers. */
  function guess(seen) {
    const p = [0, 1, 1, 1, 1, 1, 1], n = seen.length; let w = 1;
    for (let i = n - 1; i >= 0 && w > 0.05; i--) { p[+seen[i]] += w; w *= 0.93; }
    for (const [len, add] of [[1, 1.5], [2, 3]]) { if (n <= len) continue; const tail = seen.slice(-len); let v = add; for (let i = n - 1; i >= len && v > 0.1; i--) if (seen.slice(i - len, i) === tail) { p[+seen[i]] += v; v *= 0.85; } }
    const sum = p.reduce((a, b) => a + b); return p.map((x) => x / sum);
  }
  const SKILL = { easy: 0.2, medium: 0.5, hard: 1 };
  function draw(weights, rnd) { let x = rnd() * weights.reduce((a, b) => a + b); for (const n of N) { x -= weights[n]; if (x < 0) return n; } return 6; }
  /* the computer's number, chosen before the player taps: role 'bat' or 'bowl' */
  function pick(m, role, seen, rnd) {
    rnd = rnd || Math.random; const k = SKILL[m.lvl] || 0;
    if (rnd() >= k) return 1 + Math.floor(rnd() * 6);
    const p = guess(seen), w = [0];
    if (role === 'bowl') for (const n of N) w.push(Math.pow(p[n], 3));
    else { const nd = need(m) || 99, cost = 9 / Math.max(1, m.wk - innings(m).w); for (const n of N) w.push(Math.exp(1.1 * (Math.min(n, nd) * (1 - p[n]) - cost * p[n]))); }
    return draw(w, rnd);
  }

  /* what it noticed, for the panel: the favourite number and the most usual follower */
  function habits(seen) {
    if (seen.length < 6) return null;
    const c = [0, 0, 0, 0, 0, 0, 0], f = {}; for (const d of seen) c[+d]++;
    for (let i = 1; i < seen.length; i++) { const k = seen[i - 1] + seen[i]; f[k] = (f[k] || 0) + 1; }
    const top = N.reduce((a, b) => (c[b] > c[a] ? b : a)), pair = Object.keys(f).sort((a, b) => f[b] - f[a] || (a < b ? -1 : 1))[0];
    return { n: top, c: c[top], total: seen.length, counts: c, after: f[pair] >= 3 ? { a: +pair[0], b: +pair[1], c: f[pair] } : null };
  }
  const api = { N, start, ball, batter, innings, target, need, left, winner, guess, pick, habits };
  if (typeof module !== 'undefined') module.exports = api; root.HandCricket = api;
})(typeof window !== 'undefined' ? window : globalThis);
