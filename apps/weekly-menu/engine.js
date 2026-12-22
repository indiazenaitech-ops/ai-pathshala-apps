/* Weekly Menu: which dish on which day, what to soak and what to buy, without the page (dishes in data.js) */
(function () {
  'use strict';
  const D = window.MENU.dishes, I = window.MENU.ing, has = (s, f) => (' ' + s + ' ').includes(' ' + f + ' ');
  /* in almost every dish, so not a reason to call two dishes alike */
  const COMMON = new Set(['onion', 'tomato', 'green_chilli', 'ginger', 'garlic', 'coriander', 'curry_leaves', 'mint', 'lemon', 'rice', 'curd', 'coconut']);
  const ROTI = ['roti', 'plain_paratha', 'missi_roti', 'jowar_bhakri', 'akki_roti'], RICE = ['plain_rice', 'jeera_rice'], KINDS = ['d', 's', 'p', 'r', 'o'];
  const allowed = (id, diet, vegDay) => {
    const d = D[id]; if (vegDay && d.y !== 'v') return false;
    if (diet === 'nonveg') return true; if (diet === 'egg') return d.y !== 'n'; if (d.y !== 'v') return false;
    if (diet === 'vegan') return !has(d.f, 'dairy'); if (diet === 'noog') return !has(d.f, 'og'); if (diet === 'jain') return !has(d.f, 'og') && !has(d.f, 'nj'); return true;
  };
  /* optional things that must stay out for this kind of food */
  const leave = (id, diet) => D[id].o.filter((i) => { const f = I[i].f; return ((diet === 'noog' || diet === 'jain') && has(f, 'og')) || (diet === 'jain' && has(f, 'nj')) || (diet === 'vegan' && (has(f, 'dairy') || has(f, 'nvg'))) || (diet !== 'nonveg' && has(f, 'meat')) || (!['nonveg', 'egg'].includes(diet) && has(f, 'egg')); });
  const inKind = (id, k) => k === 'o' ? ROTI.includes(id) : k === 'r' ? RICE.includes(id) : D[id].k.includes(k), pool = (k) => Object.keys(D).filter((id) => inKind(id, k));
  const main = (id) => D[id].i.filter((i) => !COMMON.has(i)), ids = (meal) => (meal || []).filter((x) => x.id && D[x.id]).map((x) => x.id), dayIds = (day) => day ? ['b', 't', 'l', 'd'].flatMap((m) => ids(day[m])) : [];

  /* smaller is better: no early repeats, no potato twice a day, dishes of the region, nothing to soak when there is no time */
  function cost(id, days, n, meal, opt) {
    const d = D[id]; let c = 0; const base = RICE.includes(id) || ROTI.includes(id);
    if (!base) days.forEach((day, k) => { const list = dayIds(day), far = Math.abs(k - n); if (list.includes(id)) c += far ? Math.max(30, 150 - 18 * far) : 1000; if (far < 2) { const m = main(id); list.forEach((x) => { if (x !== id && !RICE.includes(x) && !ROTI.includes(x)) c += main(x).filter((i) => m.includes(i)).length * (far ? 14 : 45); }); } });
    if (opt.reg && d.g !== opt.reg && d.g !== 'all') c += 45;
    if (!base && opt.last && opt.last.includes(id)) c += 40; /* on the menu before this one */
    if (d.h >= 4 && n === 0 && meal !== 'd') c += 500; if (d.h > 10 && n === 0) c += 500;
    if (d.h >= 6) c += [n - 1, n, n + 1].filter((k) => days[k] && dayIds(days[k]).some((x) => x !== id && D[x].h >= 6)).length * 12;
    if (d.y === 'n') c += dayIds(days[n]).some((x) => D[x].y === 'n') ? 90 : 0;
    if (id === 'pakhala' && opt.reg !== 'E') c += 150; /* fermented rice: at home in Odisha */
    /* dishes of one meal should come from the same kitchen */
    if (d.g !== 'all') c += ids(days[n][meal]).filter((x) => D[x].g !== 'all' && D[x].g !== d.g).length * 30;
    if (base) c += id === 'roti' || id === 'plain_rice' ? 0 : 22;
    return c;
  }
  function pick(kind, days, n, meal, opt, rnd, not) {
    const veg = opt.veg.includes(days[n].wd), list = pool(kind).filter((id) => allowed(id, opt.diet, veg) && !(not || []).includes(id)); if (!list.length) return null;
    return list.map((id) => [cost(id, days, n, meal, opt) + rnd() * 26, id]).sort((a, b) => a[0] - b[0])[0][1];
  }
  /* opt: { diet, reg, meals: ['b', 'l', 'd', 't'], veg: [week days without egg and meat] }; days: [{ wd, b, l, d, t }] holding only what should stay */
  function make(days, opt, rnd) {
    rnd = rnd || Math.random; const south = opt.reg === 'S' || opt.reg === 'E', rice = (day) => ids(day.l).some((x) => D[x].g === 'S' || D[x].g === 'E'), one = 2 + Math.floor(rnd() * 3);
    days.forEach((day, n) => opt.meals.forEach((m) => {
      const kept = day[m] || []; if (kept.some((x) => x.own || D[x.id].k.includes('p') && (m === 'l' || m === 'd'))) return;
      let want = m === 'b' ? ['b'] : m === 't' ? ['t'] : m === 'l' ? ['d', 's', south || n % 2 ? 'r' : 'o'] : n % 7 === one || n % 7 === (one + 3) % 7 ? ['p'] : ['s', 'o'];
      if (kept.length) want = m === 'b' || m === 't' ? [] : (want[0] === 'p' ? ['s', 'o'] : want);
      kept.forEach((x) => { const k = want.find((w) => inKind(x.id, w)); if (k) want.splice(want.indexOf(k), 1); });
      day[m] = kept.slice(); want.forEach((k) => { if (m === 'l' && k === 'o' && !opt.reg && rice(day)) k = 'r'; const id = pick(k, days, n, m, opt, rnd); if (id) day[m].push({ id }); });
      const order = (x) => x.id ? KINDS.findIndex((k) => inKind(x.id, k)) : 9; if (m === 'l' || m === 'd') day[m].sort((a, b) => order(a) - order(b));
    }));
    return days;
  }
  /* what must be started on day n: [{ id, when: 'today' (for tomorrow) or 'morning' (for this evening) }] */
  function soak(days, n) {
    const out = [], add = (id, when) => { if (!out.some((x) => x.id === id && x.when === when)) out.push({ id, when }); }, next = days[n + 1];
    if (days[n]) { ids(days[n].d).forEach((id) => { if (D[id].h >= 4 && D[id].h <= 10) add(id, 'morning'); }); }
    if (next) { ['b', 't', 'l'].forEach((m) => ids(next[m]).forEach((id) => { if (D[id].h >= 4) add(id, 'today'); })); ids(next.d).forEach((id) => { if (D[id].h > 10) add(id, 'today'); }); }
    return out;
  }
  const ORDER = ['veg', 'fruit', 'dairy', 'meat', 'dal', 'grain', 'other', 'basic'];
  function buy(days, diet) {
    const s = new Set(); days.forEach((day) => dayIds(day).forEach((id) => { const no = leave(id, diet); D[id].i.concat(D[id].o.filter((i) => !no.includes(i))).forEach((i) => { if (!has(I[i].f, 'basic') && !has(I[i].f, 'free') && I[i].c !== 'spice') s.add(i); }); }));
    return [...s].sort((a, b) => ORDER.indexOf(I[a].c) - ORDER.indexOf(I[b].c) || a.localeCompare(b));
  }
  window.MenuEngine = { allowed, leave, make, pick, soak, buy, pool, inKind, KINDS, dayIds };
})();
