/* Score Sheet: totals, who is out, whose turn it is to deal, and who has won.
   A game is { ids: [player], low: bool, limit: 0 or points, rounds: [{id: points}] }.
   low = fewest points win, and a player who reaches the limit is out. Otherwise most points win, and the limit is the target. */
(function () {
  'use strict';
  function status(g) {
    const total = {}, outAt = {}; g.ids.forEach((id) => { total[id] = 0; }); let deal = 0;
    const isIn = (id) => outAt[id] === undefined, step = () => { for (let k = 1; k <= g.ids.length; k++) { const j = (deal + k) % g.ids.length; if (isIn(g.ids[j])) { deal = j; return; } } };
    let ended = -1;
    g.rounds.forEach((r, i) => {
      if (ended >= 0) return; const live = g.ids.filter(isIn); live.forEach((id) => { total[id] += Number.isFinite(r[id]) ? r[id] : 0; });
      if (g.low && g.limit) live.forEach((id) => { if (total[id] >= g.limit) outAt[id] = i; });
      const left = g.ids.filter(isIn);
      if (g.limit && g.low && left.length <= 1) ended = i;
      if (g.limit && !g.low) { const top = Math.max(...live.map((id) => total[id])); if (top >= g.limit && live.filter((id) => total[id] === top).length === 1) ended = i; }
      step();
    });
    const inn = g.ids.filter(isIn), best = (a) => { const v = (g.low ? Math.min : Math.max)(...a.map((id) => total[id])); return a.filter((id) => total[id] === v); };
    /* everybody went out in the same round: the fewest points of those who were still in */
    const lead = inn.length ? best(inn) : best(g.ids.filter((id) => outAt[id] === ended));
    const order = [...g.ids].sort((a, b) => (isIn(b) - isIn(a)) || (!isIn(a) && outAt[b] - outAt[a]) || (g.low ? total[a] - total[b] : total[b] - total[a]));
    return { total, outAt, inn, lead, order, dealer: ended >= 0 ? null : g.ids[deal], ended: ended >= 0 };
  }
  window.ScoreEngine = { status };
})();
