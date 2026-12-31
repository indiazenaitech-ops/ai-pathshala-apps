/* Grade & Final Exam Calculator (apps/grade-calculator): the sums, without the page. Every number is an exact fraction [top, bottom] of whole numbers,
   so 0.1 + 0.2 is 0.3 and the marks somebody needs are never one hundredth too few. Used by app.js as window.GRC and by the test in Node. */
(function (root) {
  'use strict';
  const B = BigInt, HOME = { comma: false };        /* comma: a country that writes 12,50 (then "12,500" is twelve and a half, else twelve thousand five hundred) */
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a < 0n ? -a : a; };
  const R = (n, d) => { n = B(n); d = B(d === undefined ? 1 : d); if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return [n / g, d / g]; };
  const add = (a, b) => R(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), sub = (a, b) => R(a[0] * b[1] - b[0] * a[1], a[1] * b[1]), mul = (a, b) => R(a[0] * b[0], a[1] * b[1]), div = (a, b) => R(a[0] * b[1], a[1] * b[0]);
  const cmp = (a, b) => { const x = a[0] * b[1] - b[0] * a[1]; return x < 0n ? -1 : x > 0n ? 1 : 0; }, max = (a, b) => (cmp(a, b) < 0 ? b : a), min = (a, b) => (cmp(a, b) > 0 ? b : a), sum = (l) => l.reduce(add, R(0));
  const ZERO = R(0), ONE = R(1), HUN = R(100), HALF = R(1, 2);

  /* ---- reading what somebody typed ---- */
  const ZEROS = [0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66, 0x06f0, 0x0660, 0xff10];
  const latin = (s) => String(s == null ? '' : s).replace(/[^\x00-\x7f]/g, (c) => { const k = c.codePointAt(0); for (const z of ZEROS) if (k >= z && k < z + 10) return String(k - z); return k === 0x066b ? '.' : k === 0xff05 || k === 0x066a ? '%' : k === 0x2044 || k === 0x2215 || k === 0xff0f ? '/' : k === 0x060c || k === 0x066c || k === 0xff0c ? ',' : /\s/.test(c) ? ' ' : /[\u200b-\u200f\u2066-\u2069\ufeff]/.test(c) ? '' : c; });
  /* one number: {v} the value, pct = it had a % sign; {bad:1} = no number; null = empty */
  function num(s) {
    s = latin(s).trim(); if (!s) return null; let pct = false; if (/%$/.test(s)) { pct = true; s = s.slice(0, -1).trim(); }
    if (!HOME.comma && /^\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) s = s.replace(/,/g, ''); else if (/^\d*,\d*$/.test(s)) s = s.replace(',', '.');
    const m = /^(\d{0,7})(?:\.(\d{0,6}))?$/.exec(s); if (!m || (!m[1] && !m[2])) return { bad: 1 };
    return { v: R(B((m[1] || '0') + (m[2] || '')), 10n ** B((m[2] || '').length)), pct };
  }
  /* the marks box of one part: "18", "85%", "18/20", or several with a space between: "8 9/10 70%". outOf = what a bare number is out of */
  function scores(s, outOf) {
    s = latin(s).replace(/\s*\/\s*/g, '/').replace(/\s+%/g, '%').trim(); const list = [];
    for (let tok of s.split(/[\s;+]+/)) {
      /* a comma: 1,000 is a thousand; "8,5" is eight and a half only where people write it so, elsewhere it stands between two marks */
      const many = (tok.match(/,/g) || []).length > (HOME.comma ? 1 : 0) && !tok.split('/').every((x) => !x.includes(',') || /^\d{1,3}(,\d{3})+(\.\d*)?%?$/.test(x));
      for (let p of many ? tok.split(',') : [tok]) {
        p = p.replace(/^[,.]+(?!\d)|[,.]+$/g, ''); if (!p) continue; const [a, b, c] = p.split('/'); if (c !== undefined) return { bad: 1, list };
        const x = num(a), y = b === undefined ? null : num(b); if (!x || x.bad || (y && (y.bad || y.pct || !y.v[0])) || (b === '') || (y && x.pct)) return { bad: 1, list };
        if (x.pct) list.push({ got: mul(div(x.v, HUN), outOf), max: outOf, p: div(x.v, HUN) }); else { const m = y ? y.v : outOf; list.push({ got: x.v, max: m, p: div(x.v, m) }); }
      }
    }
    return { list };
  }
  /* leaves out the k lowest (never all of them) */
  const drop = (list, k) => { k = Math.max(0, Math.min(k, list.length - 1)); if (!k) return list; const order = list.map((x, i) => [x, i]).sort((a, b) => cmp(a[0].p, b[0].p) || a[1] - b[1]).slice(0, k).map((x) => x[1]); return list.filter((x, i) => !order.includes(i)); };

  /* ---- writing a number: at most d places, without zeros at the end; how: 'up' (needed marks), 'down', else to the nearest ---- */
  function dec(v, d, how) {
    const u = 10n ** B(d), neg = v[0] < 0n, n = (neg ? -v[0] : v[0]) * u, q = v[1]; let w = n / q; const rest = n % q;
    if (rest && (how === 'up' ? !neg : how === 'down' ? neg : rest * 2n >= q)) w++;
    const s = String(w).padStart(d + 1, '0'), i = d ? s.slice(0, -d) : s, f = d ? s.slice(-d).replace(/0+$/, '') : ''; return (neg && w ? '-' : '') + i + (f ? '.' + f : '');
  }
  const ceil = (v) => R(v[0] > 0n ? (v[0] + v[1] - 1n) / v[1] : v[0] / v[1]), whole = (v) => v[1] === 1n;

  /* ---- grades ---- */
  /* the share (0 to 1, or more) from which a grade that starts at f percent is given; with rounding 89.5 is enough for 90 */
  const from = (f, rounds) => div(rounds && f[0] > 0n ? sub(ceil(f), HALF) : f, HUN);
  /* scale: [{l, f (percent, fraction), p (points, fraction)}] -> the grade of a share, or null */
  const gradeOf = (scale, share, rounds) => { let g = null; for (const x of scale) if (cmp(share, from(x.f, rounds)) >= 0 && (!g || cmp(x.f, g.f) > 0)) g = x; return g; };

  /* ---- what is needed. have = share of the whole that is safe already, rest = share still open, goal = share wanted, least = pass mark in the paper itself (share of the paper)
     -> state 'safe' (0 is enough), 'need', 'never'; need = share of the open part; best = the total with full marks; byLeast = the pass mark in the paper decides ---- */
  function need(have, rest, goal, least) {
    least = least || ZERO; const best = add(have, rest); if (!rest[0]) return { state: 'none', best, need: ZERO, met: cmp(have, goal) >= 0 };
    const x = div(sub(goal, have), rest), n = max(max(x, least), ZERO), byLeast = cmp(least, x) > 0 && least[0] > 0n;
    return { state: cmp(n, ONE) > 0 ? 'never' : n[0] > 0n ? 'need' : 'safe', need: n, best, byLeast };
  }

  /* ---- a course: rows [{n, m (marks), o (out of), w (weight), d (drop), x (extra)}], points = the weight of a part is what it is out of (then a part that has only a name is open, out of 100) ---- */
  function course(rows, points) {
    const out = rows.map((r) => {
      const o = num(r.o), w = num(r.w), res = { on: false, open: false, w: ZERO, bad: '' }; if (![r.m, r.o, points ? (r.x ? '' : r.n) : r.w].some((x) => String(x || '').trim())) return { ...res, empty: true };
      if (o && (o.bad || o.pct || !o.v[0])) return { ...res, bad: 'o' }; if (!points && w && w.bad) return { ...res, bad: 'w' };
      const outOf = o ? o.v : HUN, s = scores(r.m, outOf); if (s.bad) return { ...res, bad: 'm' };
      const kept = drop(s.list, Number(r.d) || 0), many = s.list.length; if (kept.some((x) => cmp(x.p, R(2)) > 0) && !(points && r.x)) return { ...res, bad: 'big' };
      if (points && r.x) return { ...res, on: many > 0, open: false, many, add: sum(kept.map((x) => x.got)), kept: kept.length };
      if (!points && !w) return { ...res, bad: 'now' };
      const p = !many ? null : points ? div(sum(kept.map((x) => x.got)), sum(kept.map((x) => x.max))) : div(sum(kept.map((x) => x.p)), R(kept.length));
      const wt = points ? (many ? sum(kept.map((x) => x.max)) : outOf) : w.v; if (r.x) return { ...res, on: many > 0, many, p, add: p ? mul(p, wt) : ZERO, kept: kept.length, wx: wt };
      return { ...res, on: many > 0, open: !many, many, p, w: wt, kept: kept.length };
    });
    const main = out.filter((x, i) => !rows[i].x && !x.empty && !x.bad), total = sum(main.map((x) => x.w)), done = sum(main.filter((x) => x.on).map((x) => x.w)), got = sum(main.filter((x) => x.on).map((x) => mul(x.p, x.w))), extra = sum(out.filter((x) => x.add).map((x) => x.add));
    const bad = out.find((x) => x.bad); return { rows: out, bad: bad ? bad.bad : '', badAt: out.indexOf(bad), total, done, got, extra, now: done[0] ? div(add(got, extra), done) : null, have: total[0] ? div(add(got, extra), total) : null, rest: total[0] ? div(sub(total, done), total) : null };
  }
  /* weights that add up to 100 again: two places at most, what is left over goes to the largest */
  function scaled(weights) {
    const total = sum(weights); if (!total[0]) return null; const l = weights.map((w) => R(B(dec(mul(div(mul(w, HUN), total), HUN), 0)), 100)), left = sub(HUN, sum(l)); let k = 0; l.forEach((x, i) => { if (cmp(x, l[k]) > 0) k = i; }); l[k] = add(l[k], left); return l;
  }

  /* ---- GPA. terms: [[{n, g (letter), c (credits, "" = 1), l (0 regular, 1 honors, 2 AP or IB)}]], bonus [honors, ap], rep 'all' | 'last' | 'best', prev {c, g, w} fractions or null ---- */
  const nameOf = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  function gpa(terms, scale, bonus, rep, prev) {
    const by = new Map(scale.map((x) => [x.l, x])), all = [], seen = new Map();
    const rows = terms.map((t) => t.map((r) => { const g = by.get(r.g), c = String(r.c || '').trim() ? num(r.c) : { v: ONE }, bad = c.bad || c.pct || cmp(c.v, R(999)) > 0, on = !!g && !bad && c.v[0] > 0n, x = { on, bad: !!bad, c: bad ? ZERO : c.v, p: g ? g.p : ZERO, wp: g ? (g.p[0] > 0n ? add(g.p, bonus[r.l] || ZERO) : g.p) : ZERO, again: false, out: false }; if (on) { all.push(x); const k = nameOf(r.n); if (k) { if (!seen.has(k)) seen.set(k, []); seen.get(k).push([x, String(r.n).trim()]); } } return x; }));
    const twice = []; for (const l of seen.values()) if (l.length > 1) { twice.push(l[0][1]); l.forEach(([x]) => { x.again = true; }); if (rep === 'last' || rep === 'best') { let k = l.length - 1; if (rep === 'best') l.forEach(([x], i) => { if (cmp(x.p, l[k][0].p) > 0) k = i; }); l.forEach(([x], i) => { if (i !== k) x.out = true; }); } }
    const tot = (list) => { const on = list.filter((x) => x.on && !x.out), c = sum(on.map((x) => x.c)), p = sum(on.map((x) => mul(x.p, x.c))), w = sum(on.map((x) => mul(x.wp, x.c))); return { n: on.length, c, p, w, gpa: c[0] ? div(p, c) : null, wgpa: c[0] ? div(w, c) : null }; };
    const T = tot(all); if (prev && prev.c && prev.c[0] > 0n && prev.g) { T.c = add(T.c, prev.c); T.p = add(T.p, mul(prev.g, prev.c)); T.w = add(T.w, mul(prev.w || prev.g, prev.c)); T.gpa = div(T.p, T.c); T.wgpa = div(T.w, T.c); }
    return { rows, terms: rows.map(tot), all: T, twice };
  }

  const PM = 'A 93 4|A- 90 3.7|B+ 87 3.3|B 83 3|B- 80 2.7|C+ 77 2.3|C 73 2|C- 70 1.7|D+ 67 1.3|D 63 1|D- 60 0.7|F 0 0', PLAIN = 'A 90 4|B 80 3|C 70 2|D 60 1|F 0 0', table = (s) => s.split('|').map((x) => { const [l, f, p] = x.split(' '); return { l, f, p }; });
  const API = { HOME, R, add, sub, mul, div, cmp, max, min, sum, num, scores, drop, dec, ceil, whole, from, gradeOf, need, course, scaled, gpa, latin, SCALES: { pm: () => table(PM), plain: () => table(PLAIN) } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; root.GRC = API;
})(typeof window !== 'undefined' ? window : globalThis);
