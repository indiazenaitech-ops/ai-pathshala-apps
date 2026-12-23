/* Tournament fixtures: draws, league rounds, points table and match times. No page code here.
   Teams are numbers (their place in the list). A result is {x, y, a, b, w}: the two teams, their scores, and the winner's side when a knockout score is level. */
(function () {
  'use strict';
  const num = (s) => (/^\d{1,4}$/.test(String(s)) ? Number(s) : null);
  /* league rounds by the circle method; with an odd number one team rests in each round */
  function league(order, twice) {
    const c = order.slice(), rounds = [];
    if (c.length % 2) c.push(null);
    const n = c.length;
    for (let r = 0; r < n - 1; r++) {
      const round = { ms: [], rest: null };
      for (let i = 0; i < n / 2; i++) {
        let x = c[i], y = c[n - 1 - i];
        if (x === null || y === null) { round.rest = x === null ? y : x; continue; }
        if (i === 0 ? r % 2 : i % 2) [x, y] = [y, x];
        round.ms.push({ x, y });
      }
      rounds.push(round);
      c.splice(1, 0, c.pop());
    }
    const all = twice ? rounds.concat(rounds.map((r) => ({ rest: r.rest, ms: r.ms.map((m) => ({ x: m.y, y: m.x })) }))) : rounds;
    all.forEach((r, i) => r.ms.forEach((m, k) => { m.id = 'L' + i + '-' + k; }));
    return all;
  }
  /* the score of a match, or null while it is not finished. Old scores do not count once other teams stand in the match */
  function outcome(m, res, knockout) {
    const r = res[m.id];
    if (!r || m.x === null || m.y === null || r.x !== m.x || r.y !== m.y) return null;
    const a = num(r.a), b = num(r.b);
    if (a === null || b === null) return null;
    const side = a > b ? 0 : b > a ? 1 : knockout ? (r.w === 0 || r.w === 1 ? r.w : null) : -1;
    return side === null ? null : { a, b, side };
  }
  /* a knockout for n seeds. teamOf(seed) gives the team, or null while it is not known. Seed 0 and 1 can only meet in the final */
  function knockout(n, teamOf, res) {
    let seats = [0];
    while (seats.length < n) { const size = seats.length * 2; seats = seats.flatMap((s) => [s, size - 1 - s]); }
    let slots = seats.map((s) => (s < n ? { t: teamOf(s), seed: s } : null));
    const rounds = [];
    while (slots.length > 1) {
      const ms = [], next = [];
      for (let i = 0; i < slots.length; i += 2) {
        const p = slots[i], q = slots[i + 1];
        if (!p || !q) { ms.push({ bye: p || q }); next.push(p || q); continue; }
        const m = { id: 'K' + rounds.length + '-' + i / 2, x: p.t, y: q.t, p, q }, o = outcome(m, res, true);
        ms.push(m);
        next.push({ t: o ? (o.side ? m.y : m.x) : null, from: m.id });
      }
      rounds.push(ms);
      slots = next;
    }
    return { rounds, champion: slots[0].t };
  }
  /* points, then score difference, then total scored, then the order of the list */
  function table(teams, rounds, res, win, draw) {
    const T = teams.map((t) => ({ t, p: 0, w: 0, d: 0, l: 0, f: 0, g: 0, pts: 0 })), by = new Map(T.map((r) => [r.t, r]));
    let left = 0;
    rounds.forEach((r) => r.ms.forEach((m) => {
      const o = outcome(m, res, false);
      if (!o) { left++; return; }
      [[m.x, o.a, o.b, 0], [m.y, o.b, o.a, 1]].forEach(([t, f, g, side]) => {
        const z = by.get(t);
        z.p++; z.f += f; z.g += g;
        if (o.side === -1) { z.d++; z.pts += draw; } else if (o.side === side) { z.w++; z.pts += win; } else z.l++;
      });
    }));
    T.sort((a, b) => b.pts - a.pts || (b.f - b.g) - (a.f - a.g) || b.f - a.f || a.t - b.t);
    return { rows: T, left };
  }
  /* the day (0, 1, ...) and minute of the day of match number k; a day never runs past midnight */
  function slot(k, start, perDay, gap) {
    const fit = start === null ? perDay : Math.max(1, Math.min(perDay, Math.floor((1439 - start) / gap) + 1));
    return { day: Math.floor(k / fit), min: start === null ? null : start + (k % fit) * gap };
  }
  function shuffle(list, rnd) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  window.FIXTURE = { league, knockout, table, outcome, slot, shuffle };
})();
