/* Team Building Activities: what fits, what comes close, even teams, a ready plan. No page code here. */
(function () {
  'use strict';
  const ACTS = window.TEAM_ACTS, BY = Object.fromEntries(ACTS.map((a, i) => [a.id, a])), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  ACTS.forEach((a, i) => { a.i = i; });
  /* c = { n, t, at, k }: what does not fit, as a list of 'p' people, 'm' minutes, 'at' place, 'k' aim; and how far away it is */
  function diff(a, c) {
    const d = []; let far = 0;
    if (c.n < a.p[0] || c.n > a.p[1]) { d.push('p'); far += 1 + (c.n < a.p[0] ? a.p[0] / c.n - 1 : c.n / a.p[1] - 1) * 2; }
    if (c.t < a.m[0] || c.t > a.m[1]) { d.push('m'); far += 0.6 + (c.t < a.m[0] ? a.m[0] - c.t : c.t - a.m[1]) / 10; }
    if (!a.at.includes(c.at)) { d.push('at'); far += 3; }
    if (c.k && a.k !== c.k && a.k2 !== c.k) { d.push('k'); far += 1.5; }
    return { d, far };
  }
  function find(c, done) {
    const all = ACTS.map((a) => ({ a, ...diff(a, c) })), old = (x) => (done && done[x.a.id] ? 1 : 0), aim = (x) => (c.k && x.a.k !== c.k ? 1 : 0);
    const fit = all.filter((x) => !x.d.length).sort((x, y) => aim(x) - aim(y) || old(x) - old(y) || Math.abs(x.a.m[2] - c.t) - Math.abs(y.a.m[2] - c.t) || x.a.i - y.a.i);
    return { fit, near: all.filter((x) => x.d.length).sort((x, y) => x.far - y.far || x.a.i - y.a.i) };
  }
  const minutes = (a, t) => clamp(t, a.m[0], a.m[1]);
  /* the timers follow the chosen length, in half minutes; short ones (one person's turn) stay as they are */
  const secs = (a, min) => a.t.map((s) => (s > 90 ? Math.max(60, Math.round(s * min / a.m[2] / 30) * 30) : s));
  /* how many teams of about g people; nobody is left alone */
  const teams = (n, g) => (g ? Math.max(1, g === 2 ? Math.floor(n / 2) : Math.round(n / g)) : 2);
  /* even teams: the sizes differ by one at most */
  function split(list, k) { const out = Array.from({ length: k }, () => []); list.forEach((x, i) => out[i % k].push(x)); return out; }
  const LONG = {
    30: [['energy', 5], ['main', 15], ['thank', 10]],
    60: [['energy', 5], ['know', 10], ['main', 20], ['brk', 5], ['talk', 10], ['thank', 10]],
    90: [['energy', 5], ['know', 15], ['main', 20], ['brk', 10], ['more', 20], ['energy', 5], ['thank', 15]]
  };
  const fits = (a, c) => c.n >= a.p[0] && c.n <= a.p[1] && a.at.includes(c.at);
  function plan(len, c, done, rnd) {
    const used = {}, out = [];
    LONG[len].forEach(([want, m]) => {
      if (want === 'brk') { out.push({ brk: m }); return; }
      /* right for the group and the place, and not longer than its slot */
      const can = ACTS.filter((a) => !used[a.id] && a.m[0] <= m && fits(a, c)), exact = can.filter((a) => m <= a.m[1]), ok = exact.length ? exact : can;
      const aims = want === 'main' ? (c.k && c.k !== 'energy' ? [c.k] : ['solve', 'make']) : want === 'more' ? ['make', 'talk', 'solve'] : [want];
      const tries = [ok.filter((a) => aims.includes(a.k)), ok.filter((a) => aims.includes(a.k2)), ok];
      const first = tries.find((l) => l.length); if (!first) return;
      const fresh = first.filter((a) => !(done && done[a.id])), from = fresh.length ? fresh : first, a = from[Math.floor(rnd() * from.length)];
      used[a.id] = 1; out.push({ id: a.id, min: minutes(a, m) });
    });
    while (out.length && out[out.length - 1].brk) out.pop();
    /* few activities suit this group: give the chosen ones more time, then add another one before the last */
    let left = len - total(out);
    for (let again = true; left >= 5 && again;) { again = false; out.forEach((x) => { if (left >= 5 && x.id && x.min + 5 <= BY[x.id].m[1]) { x.min += 5; left -= 5; again = true; } }); }
    while (left >= 5) { const more = ACTS.filter((a) => !used[a.id] && a.m[0] <= left && fits(a, c)); if (!more.length) break; const a = more[Math.floor(rnd() * more.length)], min = minutes(a, left); used[a.id] = 1; out.splice(Math.max(0, out.length - 1), 0, { id: a.id, min }); left -= min; }
    return out;
  }
  const total = (items) => items.reduce((s, x) => s + (x.brk || x.min), 0);
  window.TeamEngine = { ACTS, BY, clamp, diff, find, minutes, secs, teams, split, plan, total };
})();
