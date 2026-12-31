/* Ring, bangle and shoe sizes: only arithmetic, no page. Lengths are in millimetres.
   Ring:   India = inner circumference - 40 (the chart most jewellers print); EU = circumference (ISO 8653); US = (c - 36.5) / 2.55;
           UK = letters from C = 40 mm in steps of 1.25 mm (BS 6820). A few big jewellers number otherwise: about 39.05 + 1.279 x size.
   Bangle: "2.4" is 2 and 4/16 inch across the inside.
   Shoe:   ISO 19407: EU = 0.15 L + 2; UK and India = 3 L / 25.4 - 23 (adults), - 10 (children, up to 13 1/2, then from 1 again).
           US = UK + 1 (men), UK + 2 or, with many makers, + 2 1/2 (women), about UK + 1/2 (children). */
(function () {
  'use strict';
  const IN = 25.4, CARD = [85.6, 53.98], COIN = 27, MM = { mm: 1, cm: 10, inch: IN };
  const LIM = { ring: [41, 72], bangle: [90, 270], kids: [90, 245], men: [205, 330], women: [205, 300] };   /* lengths that make sense: round the finger, round the hand, the foot */
  const ON = { ring: [13, 23], bangle: [28.6, 82.5] };                                                    /* circles on the screen: inner diameter */
  const half = (n) => { const w = Math.floor(n), h = n - w >= 0.5; return (w || !h ? w : '') + (h ? '½' : ''); };

  /* "5.2", "5,2", "५.२", "2 1/4", "7½" -> number, or null */
  const ZERO = [0x0966, 0x09E6, 0x0A66, 0x0AE6, 0x0B66, 0x0BE6, 0x0C66, 0x0CE6, 0x0D66, 0x06F0, 0x0660];
  function parse(s) {
    s = String(s == null ? '' : s).replace(/[\u0660-\u0D6F]/g, (c) => { const n = c.charCodeAt(0), z = ZERO.find((a) => n >= a && n < a + 10); return z ? String(n - z) : c; }).replace(/[٫,]/g, '.').replace(/¼/g, ' 1/4').replace(/½/g, ' 1/2').replace(/¾/g, ' 3/4').trim();
    let m = /^(\d+)?\s*(?:(\d+)\s*\/\s*(\d+))$/.exec(s); if (m && +m[3]) return (m[1] ? +m[1] : 0) + m[2] / m[3];
    m = /^(\d+\.?\d*|\.\d+)$/.exec(s); return m ? +m[1] : null;
  }
  const one = (n) => String(Math.round(n * 10) / 10);

  /* between two sizes: [lower, upper, the one to take]; within a quarter step of a size it is that size */
  function near(x) { const lo = Math.floor(x + 1e-6), f = x - lo; return f < 0.27 ? { lo, hi: lo, take: lo, btw: false } : f > 0.73 ? { lo: lo + 1, hi: lo + 1, take: lo + 1, btw: false } : { lo, hi: lo + 1, take: lo + 1, btw: true }; }

  function uk(c) { const k = Math.round((c - 40) / 1.25 * 2) / 2, w = Math.floor(k); return w >= 24 ? 'Z+' + (w - 23) : String.fromCharCode(67 + w) + (k > w ? '½' : ''); }
  function ring(c) {
    if (!(c >= LIM.ring[0] - 0.05 && c <= LIM.ring[1] + 0.3)) return null;
    const r = near(c - 40), s = 40 + r.take; r.c = c; r.d = c / Math.PI; r.n = r.take;      /* s: the ring that is recommended; all systems name this one, as the chart does */
    r.us = half(Math.round((s - 36.5) / 2.55 * 2) / 2); r.uk = uk(s); r.eu = s; r.other = Math.round((s - 39.05) / 1.279); return r;
  }

  /* outside India: the sizes step as they do there (half US sizes, half UK letters, whole mm; Italy, Spain and Switzerland write the mm round - 40), so nothing is pressed into the steps of another country */
  const STEP = { us: [36.5, 1.275], uk: [40, 0.625], eu: [0, 1], it: [40, 1] };
  const named = (s) => ({ us: half(Math.round((s - 36.5) / 1.275) / 2), uk: uk(s), eu: Math.round(s), it: Math.round(s) - 40 });
  const ringRow = (k, sys) => { const s = STEP[sys][0] + k * STEP[sys][1]; return Object.assign(named(s), { k, s, d: s / Math.PI }); };
  function ringIn(c, sys) {
    if (!(c >= LIM.ring[0] - 0.05 && c <= LIM.ring[1] + 0.3)) return null;
    const x = (c - STEP[sys][0]) / STEP[sys][1], r = sys === 'uk' ? { take: Math.round(x), btw: false } : near(x), o = ringRow(r.take, sys); return Object.assign(o, { c, d: c / Math.PI, n: o[sys], btw: r.btw, a: r.btw ? ringRow(r.lo, sys)[sys] : o[sys], b: r.btw ? ringRow(r.hi, sys)[sys] : o[sys] });      /* half a UK letter is finer than a thread can measure: the nearest one, no word about "between" */
  }
  function ringRows(sys) { const L = [], [a, q] = STEP[sys]; for (let k = Math.ceil((LIM.ring[0] - a) / q - 1e-6); a + k * q <= LIM.ring[1] + 0.3; k++) L.push(ringRow(k, sys)); return L; }
  /* 53.9 mm -> "2 1/8" inches */
  function frac(mm, by) { const n = Math.round(mm / IN * (by || 16)), w = Math.floor(n / (by || 16)); let a = n % (by || 16), b = by || 16; while (a && a % 2 === 0) { a /= 2; b /= 2; } return (w || !a ? w : '') + (w && a ? ' ' : '') + (a ? a + '/' + b : ''); }

  const bname = (k) => Math.floor(k / 8) + '.' + (k % 8) * 2, bmm = (k) => k * IN / 8;      /* k = eighths of an inch */
  function bangle(d) { if (!(d >= ON.bangle[0] - 0.1 && d <= 86)) return null; const r = near(d / IN * 8); r.d = d; r.k = r.take; r.n = bname(r.take); r.a = bname(r.lo); r.b = bname(r.hi); return r; }

  const up = (x) => Math.ceil((x - 0.13) * 2) / 2;                                            /* shoes: to the next half size, a hair over stays */
  function shoe(L, who) {
    const l = LIM[who]; if (!l || !(L >= l[0] - 0.01 && L <= l[1] + 0.01)) return null;
    const eur = (l) => up(0.15 * l + 2);                                                   /* EU goes with the size that is recommended, so that the answer and the chart say the same */
    if (who !== 'kids') { const n = up(3 * L / IN - 23), eu = eur((n + 23) * IN / 3); return { who, L, k: n, n: half(n), us: half(n + (who === 'men' ? 1 : 2)), us2: who === 'men' ? '' : half(n + 2.5), eu: half(eu), eu2: half(eu + 1) }; }
    const k = up(3 * L / IN - 10), eu = eur((k + 10) * IN / 3), wrap = (x) => (x >= 14 ? x - 13 : x); return { who, L, k, n: half(wrap(k)), us: half(wrap(k + 0.5)), us2: '', eu: half(eu), eu2: '' };
  }

  /* the screen: css pixels in one millimetre, remembered for each state of the screen (sharpness, size, and on a phone the width of the page) */
  const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
  function cleanCal(a) { return (Array.isArray(a) ? a : []).filter((x) => x && typeof x === 'object' && num(x.p, 1, 20) && num(x.d, 0.1, 12) && num(x.a, 100, 20000) && num(x.b, 100, 20000) && num(x.w, 0, 20000)).slice(-8).map((x) => ({ p: x.p, d: x.d, a: x.a, b: x.b, w: x.w })); }
  const same = (x, y) => Math.abs(x.d - y.d) < 0.004 && Math.abs(x.a - y.a) < 2 && Math.abs(x.b - y.b) < 2 && Math.abs(x.w - y.w) <= 8;
  function findCal(list, now) { return list.slice().reverse().find((x) => same(x, now)) || null; }
  /* a good place to start: from the last setting (zooming a page changes d, not the glass), else what screens of this kind usually have */
  function guess(list, now, touch) { const l = list[list.length - 1]; if (l) return Math.min(18, Math.max(1.4, Math.abs(l.a - now.a) < 2 && Math.abs(l.d - now.d) > 0.004 ? l.p * l.d / now.d : !touch && l.w && now.w ? l.p * l.w / now.w : l.p)); return touch ? (now.a < 600 ? 5.9 : 5.2) : 4.1; }

  const WHO = ['men', 'women', 'kids'];
  function cleanPeople(a) {
    const seen = new Set(); return (Array.isArray(a) ? a : []).map((p) => {
      if (!p || typeof p !== 'object' || typeof p.n !== 'string' || !p.n.trim()) return null; const n = p.n.trim().slice(0, 40), k = n.toLowerCase(); if (seen.has(k)) return null; const o = { n };
      if (num(p.ring, 1, 500) && ring(p.ring)) o.ring = p.ring; if (num(p.bangle, 1, 500) && bangle(p.bangle)) o.bangle = p.bangle;
      if (p.shoe && WHO.includes(p.shoe.who) && num(p.shoe.L, 1, 999) && shoe(p.shoe.L, p.shoe.who)) o.shoe = { who: p.shoe.who, L: p.shoe.L };
      if (!o.ring && !o.bangle && !o.shoe) return null; seen.add(k); return o;
    }).filter(Boolean).slice(0, 300);
  }

  window.SIZES = { IN, CARD, COIN, MM, LIM, ON, WHO, half, parse, one, near, uk, ring, ringIn, ringRow, ringRows, STEP, frac, bangle, bname, bmm, shoe, cleanCal, findCal, guess, cleanPeople };
})();
