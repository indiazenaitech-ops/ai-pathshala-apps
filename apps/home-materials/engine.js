/* Paint, Tile & Cement Calculator: how much to buy. All lengths in metres inside; no page code here.
   Usual Indian site rules: 50 kg cement bag, 1440 kg per cubic metre of cement, dry mortar = 1.33 x wet, dry concrete = 1.54 x wet,
   10 mm mortar joints, 20% more plaster for joints and uneven walls. */
(function (root) {
  'use strict';
  const FT = 0.3048, SQFT = FT * FT, CFT = FT * FT * FT, BAG = 50 / 1440, J = 0.01, DOOR = 3 * 7 * SQFT, WIN = 4 * 4 * SQFT;
  const BRICK = { mod: [0.19, 0.09, 0.09], trad: [0.23, 0.11, 0.07] };          /* length, width, height */
  const up = (x) => Math.ceil(Math.round(x * 1e6) / 1e6 - 1e-9), half = (x) => up(x * 2) / 2;
  const mix = (dry, parts) => { const s = parts.reduce((a, b) => a + b, 0); return parts.map((p) => dry * p / s); };
  const cement = (v) => ({ k: 'cement', x: v / BAG, n: up(v / BAG) }), loose = (k, v) => ({ k, x: v / CFT, n: up(v / CFT), m3: v });
  const pos = (...a) => a.every((x) => Number.isFinite(x) && x > 0), nn = (x) => (Number.isFinite(x) && x > 0 ? x : 0);

  const JOBS = {
    /* one room: four walls, ceiling if wanted, less doors (3x7 ft) and windows (4x4 ft); cov = sq ft per litre for all coats */
    paint(p) { if (!pos(p.l, p.w, p.h, p.cov)) return null; const gross = 2 * (p.l + p.w) * p.h + (p.ceil ? p.l * p.w : 0), a = gross - nn(p.doors) * DOOR - nn(p.wins) * WIN; if (a <= 0) return null; const x = a / SQFT / p.cov; return { area: a, items: [{ k: 'paint', x, n: half(x) }] }; },
    /* tile sizes in metres; extra in % for cutting and breaking; per = tiles in a box, 0 = not known */
    tiles(p) { if (!pos(p.l, p.w, p.tl, p.tw)) return null; const a = p.l * p.w, x = a * (1 + nn(p.extra) / 100) / (p.tl * p.tw), n = up(x), it = [{ k: 'tiles', x, n, v: [p.tl, p.tw].map((z) => Math.round(z * 1000)).join(' × ') + ' mm' }]; if (p.per >= 1) it.push({ k: 'boxes', x: x / p.per, n: up(n / p.per) }); return { area: a, items: it }; },
    /* full = wall as thick as a brick is long, else as thick as a brick is wide */
    wall(p) { if (!pos(p.l, p.h, p.mix)) return null; const a = p.l * p.h - nn(p.doors) * DOOR - nn(p.wins) * WIN; if (a <= 0) return null; const b = BRICK[p.brick] || BRICK.mod, rows = p.full ? 2 : 1, t = (p.full ? b[0] : b[1]) + J, c = rows * a / ((b[0] + J) * (b[2] + J)), wet = a * t - c * b[0] * b[1] * b[2], m = mix(wet * 1.33, [1, p.mix]), x = c * (1 + nn(p.extra) / 100); return { area: a, wet: a * t, items: [{ k: 'bricks', x, n: up(x), v: b.map((z) => Math.round(z * 100)).join(' × ') + ' cm' }, cement(m[0]), loose('sand', m[1])] }; },
    plaster(p) { if (!pos(p.l, p.h, p.t, p.mix)) return null; const a = (p.l * p.h - nn(p.doors) * DOOR - nn(p.wins) * WIN) * (p.both ? 2 : 1); if (a <= 0) return null; const m = mix(a * p.t * 1.2 * 1.33, [1, p.mix]); return { area: a, items: [cement(m[0]), loose('sand', m[1])] }; },
    slab(p) { if (!pos(p.l, p.w, p.t)) return null; const v = p.l * p.w * p.t, m = mix(v * (1 + nn(p.extra) / 100) * 1.54, p.m15 ? [1, 2, 4] : [1, 1.5, 3]); return { area: p.l * p.w, wet: v, items: [cement(m[0]), loose('sand', m[1]), loose('chips', m[2])] }; }
  };
  /* what to buy for several jobs together: the exact amounts are added first, then rounded up once.
     Tiles and bricks of different sizes stay apart (v). */
  const ORDER = ['paint', 'tiles', 'bricks', 'cement', 'sand', 'chips'];
  function total(list) { const t = {}; list.forEach((r) => r.items.forEach((i) => { if (!ORDER.includes(i.k)) return; const id = i.k + (i.v || ''), y = t[id] = t[id] || { k: i.k, v: i.v, x: 0, m3: 0 }; y.x += i.x; if (i.m3) y.m3 += i.m3; })); return Object.values(t).sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k)).map((y) => Object.assign(y, { n: y.k === 'paint' ? half(y.x) : up(y.x) })); }
  root.HOMEMAT = { FT, SQFT, CFT, JOBS, total };
})(typeof window === 'undefined' ? globalThis : window);
