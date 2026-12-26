/* The sums of the maths lessons (/vedic-maths/<lesson>/). Runs in node (tools/build_maths.js writes the examples into the pages) and in the page.
   Each lesson: fields (own numbers), ex (three worked examples), gen(level) (practice), solve(p) -> { answer, steps: [{ k, v }] }, q(p) (values of the question).
   The ten tricks of the Vedic Maths tool come from that tool's own engine (window.VEDIC, first part of apps/vedic-maths/app.js). Texts: tools/maths/<lang>.json. */
(function () {
  'use strict';
  var V = window.VEDIC, L = {}, ri = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }, pick = function (a) { return a[ri(0, a.length - 1)]; };
  function dg(n) { return String(n).split('').map(Number); }
  function pad(n, k) { n = String(n); while (n.length < k) n = '0' + n; return n; }
  function sgn(n) { return n < 0 ? '− ' + (-n) : '+ ' + n; }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function out(answer, steps, vals) { steps.push({ k: 'ans', v: vals }); return { answer: answer, steps: steps }; }

  /* ---- the ten of the tool ---- */
  var PC = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 75, 80, 90];
  function near(v) {
    var best = 0, bd = Infinity; [10, 100, 1000, 10000].forEach(function (B) { var d = Math.abs(v.a - B) + Math.abs(v.b - B); if (d < bd) { bd = d; best = B; } });
    return Math.abs(v.a - best) > best * 0.3 || Math.abs(v.b - best) > best * 0.3 ? 'bad_near' : { a: v.a, b: v.b, base: best };
  }
  var OLD = {
    mul11: { fields: [['n', 'f_number', 10, 999999]], ex: [{ n: 52 }, { n: 87 }, { n: 3456 }] },
    mul9s: { fields: [['n', 'f_first', 2, 99999], ['k', 'f_second', [[1, '9'], [2, '99'], [3, '999']]]], ex: [{ n: 47, k: 2 }, { n: 996, k: 3 }, { n: 35, k: 1 }] },
    mul5: { fields: [['n', 'f_first', 2, 999999], ['m', 'f_second', [[5, '5'], [25, '25'], [50, '50']]]], ex: [{ n: 48, m: 5 }, { n: 36, m: 25 }, { n: 74, m: 50 }] },
    nikhilam: { fields: [['a', 'f_first', 5, 12999], ['b', 'f_second', 5, 12999]], ex: [{ a: 97, b: 96, base: 100 }, { a: 88, b: 85, base: 100 }, { a: 988, b: 1006, base: 1000 }], make: near },
    cross: { fields: [['a', 'f_first', 10, 9999], ['b', 'f_second', 10, 999]], ex: [{ a: 23, b: 14 }, { a: 68, b: 57 }, { a: 312, b: 214 }] },
    sq5: { fields: [['n', 'f_number', 5, 9995]], ex: [{ n: 65 }, { n: 35 }, { n: 115 }], make: function (v) { return v.n % 10 === 5 ? v : 'bad_five'; } },
    cuberoot: { fields: [['r', 'f_root', 10, 99]], ex: [{ n: 17576 }, { n: 5832 }, { n: 274625 }], make: function (v) { return { n: v.r * v.r * v.r }; }, from: function (p) { return { r: Math.round(Math.cbrt(p.n)) }; } },
    div9: { fields: [['n', 'f_number', 10, 9999999]], ex: [{ n: 2301 }, { n: 134 }, { n: 7856 }] },
    percent: { fields: [['p', 'f_percent', PC.map(function (x) { return [x, x + '%']; })], ['n', 'f_of', 20, 999980]], ex: [{ p: 15, n: 240 }, { p: 75, n: 480 }, { p: 90, n: 360 }], make: function (v) { return v.n % 20 ? 'bad_twenty' : v; } },
    digitsum: { fields: [['a', 'f_first', 2, 9999], ['b', 'f_second', 2, 9999]], ex: [{ mode: 'check', a: 47, b: 23, c: 1081 }, { mode: 'check', a: 58, b: 34, c: 1962 }, { mode: 'root', n: 7856 }], make: function (v) { return { mode: 'check', a: v.a, b: v.b, c: v.a * v.b }; } }
  };
  Object.keys(OLD).forEach(function (id) {
    var o = OLD[id]; L[id] = { fields: o.fields, ex: o.ex, make: o.make, from: o.from, solve: function (p) { return V.solve(id, p); }, gen: function (lv) { return V.gen(id, lv); }, q: function (p) { return V.questionVars(id, p); }, sum: function (p) { return V.questionMath(id, p); } };
  });

  /* ---- first steps ---- */
  L.add = { fields: [['a', 'f_first', 10, 99999], ['b', 'f_second', 10, 99999]], ex: [{ a: 478, b: 356 }, { a: 67, b: 85 }, { a: 2384, b: 1759 }],
    gen: function (l) { var m = [99, 999, 9999][l - 1]; return { a: ri((m + 1) / 10 + 1, m), b: ri((m + 1) / 10 + 1, m) }; },
    solve: function (p) {
      var k = Math.max(String(p.a).length, String(p.b).length), A = dg(pad(p.a, k)), B = dg(pad(p.b, k)), t = 0, st = [];
      A.forEach(function (d, i) { var u = Math.pow(10, k - 1 - i), x = d * u, y = B[i] * u, s = x + y; if (!s) return; st.push({ k: t ? 'next' : 'first', v: { x: x, y: y, s: s, t0: t, t: t + s } }); t += s; });
      return out(t, st, { a: p.a, b: p.b, ans: t });
    }, sum: function (p) { return p.a + ' + ' + p.b; } };
  L.subtract = { fields: [['n', 'f_number', 1, 9999], ['base', 'f_base', [[100, '100'], [1000, '1000'], [10000, '10000']]]], ex: [{ n: 364, base: 1000 }, { n: 58, base: 1000 }, { n: 2730, base: 10000 }],
    make: function (v) { return v.n < v.base ? v : 'bad_base'; }, gen: function (l) { var b = [100, 1000, 10000][l - 1]; return { n: ri(b / 10 + 1, b - 1), base: b }; },
    solve: function (p) {
      var k = String(p.base).length - 1, m = pad(p.n, k), last = m.length - 1, st = []; while (m[last] === '0') last--;
      if (m !== String(p.n)) st.push({ k: 'pad', v: { n: p.n, k: k, m: m } });
      for (var i = 0; i < last; i++) st.push({ k: 'nine', v: { d: +m[i], w: 9 - m[i] } });
      st.push({ k: 'ten', v: { d: +m[last], w: 10 - m[last] } }); if (last < k - 1) st.push({ k: 'zero', v: {} });
      return out(p.base - p.n, st, { base: p.base, n: p.n, ans: p.base - p.n });
    }, sum: function (p) { return p.base + ' − ' + p.n; } };
  L.fingers = { fields: [['n', 'f_number', 1, 10]], ex: [{ n: 4 }, { n: 7 }, { n: 9 }], gen: function () { return { n: ri(1, 10) }; },
    solve: function (p) { return out(9 * p.n, [{ k: 'fold', v: { n: p.n } }, { k: 'tens', v: { l: p.n - 1 } }, { k: 'ones', v: { r: 10 - p.n } }], { n: p.n, ans: 9 * p.n }); },
    pic: function (p) { return hands(function (i) { return i === p.n; }, true, (p.n - 1) + ' | ' + (10 - p.n)); }, sum: function (p) { return '9 × ' + p.n; } };
  L.fingers6 = { fields: [['a', 'f_first', 6, 10], ['b', 'f_second', 6, 10]], ex: [{ a: 7, b: 8 }, { a: 6, b: 9 }, { a: 6, b: 7 }], gen: function () { return { a: ri(6, 10), b: ri(6, 10) }; },
    solve: function (p) { var x = p.a - 5, y = p.b - 5, o = (5 - x) * (5 - y), t = x + y; return out(p.a * p.b, [{ k: 'fold', v: { a: p.a, b: p.b, x: x, y: y } }, { k: 'tens', v: { x: x, y: y, t: t, tt: t * 10 } }, { k: 'ones', v: { p: 5 - x, q: 5 - y, o: o } }, { k: 'sum', v: { tt: t * 10, o: o, ans: p.a * p.b } }], { a: p.a, b: p.b, ans: p.a * p.b }); },
    pic: function (p) { return hands(function (i) { return i <= 5 ? i <= p.a - 5 : i > 10 - (p.b - 5); }, false, p.a + ' × ' + p.b); }, sum: function (p) { return p.a + ' × ' + p.b; } };
  var RULES = [2, 3, 4, 5, 6, 8, 9, 10, 11];
  L.divis = { fields: [['n', 'f_number', 10, 9999999]], ex: [{ n: 7128 }, { n: 4350 }, { n: 1001 }], yesno: 1,
    gen: function (l) { var k = pick(RULES), m = [99, 999, 9999][l - 1], n = ri(Math.ceil((m + 1) / 10 / k), Math.floor(m / k)) * k; if (Math.random() < 0.5) { n += ri(1, k - 1); if (n > m) n -= k; } return { n: n, k: k }; },
    solve: function (p) {
      var n = p.n, d = dg(n), s = sum(d), st = [], x = 0, y = 0, yes = RULES.filter(function (r) { return n % r === 0; }), m = function (r) { return n % r ? '✗' : '✓'; };
      d.forEach(function (c, i) { if (i % 2) y += c; else x += c; });
      var tail = function (k) { return String(n).slice(-k); }, val = { r2: { d: tail(1) }, r3: { list: d.join(' + '), s: s }, r4: { d: tail(2) }, r5: { d: tail(1) }, r6: {}, r8: { d: tail(3) }, r9: { s: s }, r10: { d: tail(1) }, r11: { x: x, y: y, z: Math.abs(x - y) } };
      RULES.forEach(function (r) { if (p.k && p.k !== r && !(p.k === 6 && r < 4)) return; var v = val['r' + r]; v.m = m(r); if (p.k === 9) { st.push({ k: 'r9', v: v }); return; } st.push({ k: 'r' + r, v: v }); });
      if (p.k) return { answer: n % p.k === 0, steps: st };
      st.push(yes.length ? { k: 'ans', v: { n: n, list: yes.join(', ') } } : { k: 'none', v: { n: n } }); return { answer: yes, steps: st };
    }, sum: function (p) { return p.n + ' ÷ ' + (p.k || '2 … 11'); } };

  /* ---- squares and roots ---- */
  L.sq50 = { fields: [['n', 'f_number', 26, 74]], ex: [{ n: 47 }, { n: 54 }, { n: 63 }], gen: function (l) { var d = ri(1, [5, 9, 20][l - 1]); return { n: 50 + (Math.random() < 0.5 ? d : -d) }; },
    solve: function (p) {
      var d = p.n - 50, x = Math.abs(d), sq = d * d, left = 25 + d, pp = pad(sq % 100, 2), c = Math.floor(sq / 100), st = [{ k: 'diff', v: { n: p.n, d: sgn(d) } }, { k: 'left', v: { d: sgn(d), left: left } }];
      st.push(c ? { k: 'carry', v: { x: x, sq: sq, p: pp, c: c, left: left, l2: left + c } } : { k: 'right', v: { x: x, sq: sq, p: pp } });
      return out(p.n * p.n, st, { n: p.n, ans: p.n * p.n });
    }, sum: function (p) { return p.n + '²'; } };
  L.sqany = { fields: [['n', 'f_number', 11, 999]], ex: [{ n: 43 }, { n: 78 }, { n: 112 }], make: function (v) { return v.n % 10 ? v : 'bad_ten'; },
    gen: function (l) { var n; do n = ri([11, 21, 101][l - 1], [39, 99, 199][l - 1]); while (n % 10 === 0); return { n: n }; },
    solve: function (p) { var n = p.n, r = Math.round(n / 10) * 10, d = Math.abs(n - r), o = 2 * n - r; return out(n * n, [{ k: 'near', v: { r: r, d: d } }, { k: 'pair', v: { d: d, o: o } }, { k: 'mul', v: { r: r, o: o, prod: r * o } }, { k: 'add', v: { d: d, dd: d * d, prod: r * o, ans: n * n } }], { n: n, ans: n * n }); }, sum: function (p) { return p.n + '²'; } };
  L.sqrt = { fields: [['r', 'f_root', 10, 99]], ex: [{ n: 1764 }, { n: 5476 }, { n: 625 }], make: function (v) { return { n: v.r * v.r }; }, from: function (p) { return { r: Math.round(Math.sqrt(p.n)) }; },
    gen: function (l) { var r = ri([10, 21, 41][l - 1], [30, 70, 99][l - 1]); return { n: r * r }; },
    solve: function (p) {
      var n = p.n, left = Math.floor(n / 100), t = Math.floor(Math.sqrt(left)), last = n % 10, us = { 0: [0], 1: [1, 9], 4: [2, 8], 5: [5], 6: [4, 6], 9: [3, 7] }[last], m = t * (t + 1), hi = left >= m, u = us.length < 2 ? us[0] : us[hi ? 1 : 0], ans = 10 * t + u;
      var st = [{ k: 'tens', v: { left: left, t: t, t2: t * t } }];
      if (us.length < 2) st.push({ k: 'one', v: { n: n, last: last, u: u } }); else st.push({ k: 'two', v: { n: n, last: last, u1: us[0], u2: us[1] } }, { k: hi ? 'hi' : 'lo', v: { t: t, t1: t + 1, m: m, left: left, u: u } });
      return out(ans, st, { n: n, ans: ans });
    }, sum: function (p) { return '√' + p.n; } };

  L.percentswap = { fields: [['p', 'f_percent', 4, 2000], ['n', 'f_of', [[10, '10'], [20, '20'], [25, '25'], [50, '50'], [75, '75']]]], ex: [{ p: 16, n: 25 }, { p: 18, n: 50 }, { p: 24, n: 75 }], make: function (v) { return v; },
    gen: function () { var n = pick([10, 20, 25, 50, 75]), k = { 10: 10, 20: 5, 25: 4, 50: 2, 75: 4 }[n]; return { p: k * ri(2, Math.floor(96 / k)), n: n }; },
    solve: function (p) { var ans = p.p * p.n / 100; return out(ans, [{ k: 'swap', v: { p: p.p, n: p.n } }, { k: 'p' + p.n, v: { p: p.p, x: p.p / 4, ans: ans } }], { p: p.p, n: p.n, ans: ans }); }, sum: function (p) { return p.p + '% × ' + p.n; } };

  /* ---- other ways ---- */
  L.lines = { fields: [['a', 'f_first', 11, 99], ['b', 'f_second', 11, 99]], ex: [{ a: 21, b: 13 }, { a: 32, b: 24 }, { a: 14, b: 12 }], gen: function (l) { var m = [3, 4, 5][l - 1]; return { a: ri(1, m) * 10 + ri(1, m), b: ri(1, m) * 10 + ri(1, m) }; },
    solve: function (p) { var a = dg(p.a), b = dg(p.b), h = a[0] * b[0], m = a[0] * b[1] + a[1] * b[0], o = a[1] * b[1]; return out(p.a * p.b, [{ k: 'draw', v: { a: p.a, a1: a[0], a2: a[1], b: p.b, b1: b[0], b2: b[1] } }, { k: 'hund', v: { a1: a[0], b1: b[0], h: h } }, { k: 'mid', v: { a1: a[0], a2: a[1], b1: b[0], b2: b[1], m: m } }, { k: 'ones', v: { a2: a[1], b2: b[1], o: o } }, { k: 'sum', v: { hh: h * 100, mm: m * 10, o: o, ans: p.a * p.b } }], { a: p.a, b: p.b, ans: p.a * p.b }); },
    pic: linesPic, sum: function (p) { return p.a + ' × ' + p.b; } };
  L.lattice = { fields: [['a', 'f_first', 11, 999], ['b', 'f_second', 11, 999]], ex: [{ a: 58, b: 47 }, { a: 36, b: 24 }, { a: 245, b: 63 }], gen: function (l) { return { a: ri(l > 2 ? 111 : 12, l > 2 ? 999 : [49, 99][l - 1]), b: ri(12, [49, 99, 99][l - 1]) }; },
    solve: function (p) {
      var g = grid(p), st = [{ k: 'grid', v: { a: p.a, b: p.b } }, { k: 'box', v: { list: g.list.join(', ') } }];
      g.rows.forEach(function (r, i) { if (r.s || i < g.rows.length - 1) st.push({ k: r.c ? 'diag_out' : 'diag', v: { i: i + 1, terms: r.terms.join(' + '), s: r.s, w: r.w, c: r.c } }); }); return out(p.a * p.b, st, { a: p.a, b: p.b, ans: p.a * p.b });
    }, pic: latticePic, sum: function (p) { return p.a + ' × ' + p.b; } };
  L.doubling = { fields: [['a', 'f_first', 2, 999], ['b', 'f_second', 2, 9999]], ex: [{ a: 13, b: 24 }, { a: 22, b: 35 }, { a: 41, b: 16 }], gen: function (l) { return { a: ri(5, [16, 40, 99][l - 1]), b: ri(11, [30, 60, 99][l - 1]) }; },
    solve: function (p) { var st = [], keep = [], x = p.a, y = p.b; while (x >= 1) { if (x % 2) keep.push(y); st.push({ k: x % 2 ? 'odd' : 'even', v: { x: x, y: y } }); x = Math.floor(x / 2); y *= 2; } if (keep.length > 1) st.push({ k: 'sum', v: { list: keep.join(' + '), ans: p.a * p.b } }); return out(p.a * p.b, st, { a: p.a, b: p.b, ans: p.a * p.b }); },
    sum: function (p) { return p.a + ' × ' + p.b; } };
  L.abacus = { fields: [['n', 'f_number', 0, 9999999]], ex: [{ n: 7 }, { n: 386 }, { n: 12345 }], gen: function (l) { return { n: ri([10, 100, 1000][l - 1], [99, 999, 99999][l - 1]) }; },
    solve: function (p) { var d = dg(p.n), st = d.map(function (c, i) { return { k: 'rod', v: { p: Math.pow(10, d.length - 1 - i), d: c, u: c > 4 ? 1 : 0, l: c % 5 } }; }); return out(p.n, st, { n: p.n }); }, pic: function (p) { return abacus(p.n, Math.max(5, String(p.n).length)); }, asks: 1, sum: function () { return ''; } };

  /* ---- wonders ---- */
  var LO = [8, 1, 6, 3, 5, 7, 4, 9, 2];
  function magic(p) { return LO.map(function (x) { return x - 5 + p.T / 3; }); }
  L.magic = { fields: [['T', 'f_total', 15, 9999]], ex: [{ T: 15 }, { T: 30 }, { T: 72 }], make: function (v) { return v.T % 3 ? 'bad_three' : v; }, gen: function (l) { return { T: 3 * ri(5, [15, 40, 90][l - 1]), hide: ri(0, 8) }; },
    solve: function (p) { var c = magic(p), m = p.T / 3, st = [{ k: 'mid', v: { T: p.T, m: m } }, { k: 'shift', v: { m: m, s: m - 5 } }]; [0, 3, 6].forEach(function (i) { st.push({ k: 'row', v: { x: c[i], y: c[i + 1], z: c[i + 2], T: p.T } }); }); return out(p.hide === undefined ? p.T : c[p.hide], st, { T: p.T }); },
    pic: function (p, open) { var c = magic(p); return '<svg class="mx-pic mx-magic" viewBox="0 0 186 186" role="img" aria-label="' + [0, 3, 6].map(function (i) { return [0, 1, 2].map(function (j) { return open && i + j === p.hide ? '?' : c[i + j]; }).join(' '); }).join(' / ') + '">' + c.map(function (n, i) { var x = 3 + i % 3 * 60, y = 3 + Math.floor(i / 3) * 60, q = open && i === p.hide; return '<rect class="' + (i === 4 ? 'b2' : 'b') + '" x="' + x + '" y="' + y + '" width="60" height="60"/><text class="' + (q ? 'hot' : '') + '" x="' + (x + 30) + '" y="' + (y + 38) + '">' + (q ? '?' : n) + '</text>'; }).join('') + '</svg>'; }, asks: 1, sum: function (p) { return '3 × 3 → ' + p.T; } };
  function round(n) { var a = pad(n, 4).split('').sort(), s = a.join(''), b = a.reverse().join(''); return { big: b, small: s, d: b - s }; }
  L.kaprekar = { fields: [['n', 'f_number', 1000, 9999]], ex: [{ n: 3524 }, { n: 2027 }, { n: 1947 }], make: function (v) { return v.n % 1111 ? v : 'bad_same'; }, gen: function () { var n; do n = ri(1000, 9999); while (n % 1111 === 0); return { n: n, one: 1 }; },
    solve: function (p) { var n = p.n, st = [], k = 0; if (p.one) { var r1 = round(n); return { answer: r1.d, steps: [{ k: 'sub', v: { big: r1.big, small: r1.small, d: pad(r1.d, 4) } }] }; } do { var r = round(n); st.push({ k: 'sub', v: { big: r.big, small: r.small, d: pad(r.d, 4) } }); n = r.d; k++; } while (n !== 6174 && k < 9); return out(6174, st, { k: k }); }, sum: function (p) { return String(p.n); } };
  var MK = [0, 3, 3, 6, 1, 4, 6, 2, 5, 0, 3, 5], CK = { 18: 2, 19: 0, 20: 6, 21: 4 };
  L.weekday = { fields: [['date', 'f_date', 'date']], ex: [{ y: 1947, m: 8, d: 15 }, { y: 2027, m: 1, d: 26 }, { y: 2000, m: 2, d: 29 }],
    make: function (v) { var x = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v.date || ''); return x && +x[1] >= 1800 && +x[1] <= 2199 ? { y: +x[1], m: +x[2], d: +x[3] } : 'bad_date'; }, from: function (p) { return { date: p.y + '-' + pad(p.m, 2) + '-' + pad(p.d, 2) }; },
    gen: function (l) { var y = ri([2000, 1950, 1800][l - 1], [2030, 2050, 2199][l - 1]), m = ri(1, 12); return { y: y, m: m, d: ri(1, new Date(Date.UTC(y, m, 0)).getUTCDate()) }; },
    solve: function (p) {
      var yy = p.y % 100, q = Math.floor(yy / 4), s = yy + q, m = MK[p.m - 1], c = CK[Math.floor(p.y / 100)], t = s + p.d + m + c, leap = p.m < 3 && (p.y % 4 === 0 && (p.y % 100 !== 0 || p.y % 400 === 0)), st = [{ k: 'year', v: { yy: pad(yy, 2), q: q, s: s } }, { k: 'add', v: { d: p.d, m: m, c: c, s: s, t: t } }];
      if (leap) { st.push({ k: 'leap', v: { t: t, t2: t - 1 } }); t--; } st.push({ k: 'mod', v: { t: t, r: t % 7 } }); return out(t % 7, st, { date: p.d + '-' + p.m + '-' + p.y, day: { day: t % 7 } });
    }, q: function (p) { return { date: p.d + '-' + p.m + '-' + p.y }; }, days: 1, sum: function (p) { return p.d + '-' + p.m + '-' + p.y; } };

  /* ---------- pictures (SVG; colours in shared/maths.css) ---------- */
  function svg(cls, w, h, label, body) { return '<svg class="mx-pic ' + cls + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + label + '">' + body + '</svg>'; }
  /* two hands, palms to you: fingers 1 to 10 from the left; the thumbs (5 and 6) stand lower */
  function hands(down, colours, label) {
    var LEN = [62, 82, 90, 80, 46], b = '', cut = 0, n; for (n = 1; n <= 10; n++) if (down(n)) cut = n;
    for (var h = 0; h < 2; h++) for (var i = 0; i < 5; i++) {
      n = h * 5 + i + 1; var j = h ? 4 - i : i, len = LEN[j], x = (h ? 178 : 12) + i * 29, low = j === 4 ? 24 : 0, off = down(n), side = colours ? (n < cut ? ' t' : ' o') : (h ? ' o' : ' t');
      b += off ? '<rect class="f off" x="' + x + '" y="' + (86 + low) + '" width="23" height="24" rx="10"/>' : '<rect class="f' + side + '" x="' + x + '" y="' + (108 - len + low) + '" width="23" height="' + (len + 8) + '" rx="11"/>';
      b += '<text class="s" x="' + (x + 11.500) + '" y="' + (off ? 82 + low : 102 - len + low) + '">' + (colours ? n : '') + '</text>';
    }
    return svg('mx-hands', 334, 176, label, b + '<rect class="palm" x="10" y="104" width="145" height="66" rx="26"/><rect class="palm" x="176" y="104" width="145" height="66" rx="26"/>');
  }
  function linesPic(p) {
    var a = dg(p.a), b = dg(p.b), s = '', C = 150, g = 7;
    /* geometry in turned coordinates: u along one set, v along the other; corners at (±D, ±D) */
    var D = 48, R = 92, pt = function (u, v) { return [(C + (u + v) * 0.7071).toFixed(1), (112 + (u - v) * 0.7071).toFixed(1)]; }, dots = '';
    var U = [], W = []; [[a[0], -D], [a[1], D]].forEach(function (x, k) { for (var i = 0; i < x[0]; i++) U.push([x[1] + (i - (x[0] - 1) / 2) * g, k]); }); [[b[0], -D], [b[1], D]].forEach(function (x, k) { for (var i = 0; i < x[0]; i++) W.push([x[1] + (i - (x[0] - 1) / 2) * g, k]); });
    U.forEach(function (u) { var q = pt(u[0], -R), r = pt(u[0], R); s += '<line class="l1" x1="' + q[0] + '" y1="' + q[1] + '" x2="' + r[0] + '" y2="' + r[1] + '"/>'; });
    W.forEach(function (w) { var q = pt(-R, w[0]), r = pt(R, w[0]); s += '<line class="l2" x1="' + q[0] + '" y1="' + q[1] + '" x2="' + r[0] + '" y2="' + r[1] + '"/>'; });
    U.forEach(function (u) { W.forEach(function (w) { var q = pt(u[0], w[0]); dots += '<circle class="d' + (u[1] + w[1]) + '" cx="' + q[0] + '" cy="' + q[1] + '" r="2.600"/>'; }); });
    return svg('mx-lines', 300, 250, p.a + ' × ' + p.b, s + dots + '<text class="d0" x="24" y="118">' + a[0] * b[0] + '</text><text class="d1" x="150" y="244">' + (a[0] * b[1] + a[1] * b[0]) + '</text><text class="d2" x="276" y="118">' + a[1] * b[1] + '</text>');
  }
  function grid(p) {
    var A = dg(p.a), B = dg(p.b), n = A.length, m = B.length, sums = [], list = [], i, j;
    for (i = 0; i < n + m; i++) sums.push([]);
    for (j = 0; j < m; j++) for (i = 0; i < n; i++) { var v = A[i] * B[j], pos = (n - 1 - i) + (m - 1 - j); list.push(A[i] + '×' + B[j] + '=' + pad(v, 2)); sums[pos].push(v % 10); sums[pos + 1].push(Math.floor(v / 10)); }
    var c = 0, rows = sums.map(function (t) { var u = c ? t.concat(c) : t, s = sum(u), r = { terms: u, s: s, w: s % 10, c: Math.floor(s / 10) }; c = r.c; return r; });
    return { A: A, B: B, list: list, rows: rows };
  }
  function latticePic(p) {
    var g = grid(p), n = g.A.length, m = g.B.length, S = 60, x0 = 34, y0 = 30, b = '', W = x0 + n * S + 34, H = y0 + m * S + 34;
    g.A.forEach(function (d, i) { b += '<text class="t" x="' + (x0 + i * S + S / 2) + '" y="22">' + d + '</text>'; }); g.B.forEach(function (d, j) { b += '<text class="t" x="' + (x0 + n * S + 17) + '" y="' + (y0 + j * S + 37) + '">' + d + '</text>'; });
    g.B.forEach(function (y, j) { g.A.forEach(function (x, i) { var v = x * y, X = x0 + i * S, Y = y0 + j * S; b += '<rect class="b" x="' + X + '" y="' + Y + '" width="' + S + '" height="' + S + '"/><line class="g" x1="' + (X + S) + '" y1="' + Y + '" x2="' + X + '" y2="' + (Y + S) + '"/><text x="' + (X + 18) + '" y="' + (Y + 26) + '">' + Math.floor(v / 10) + '</text><text x="' + (X + 42) + '" y="' + (Y + 50) + '">' + v % 10 + '</text>'; }); });
    /* the answer: down the left side, then along the bottom */
    var w = g.rows.map(function (r) { return r.w; }).reverse(); w.forEach(function (d, i) { if (!i && !d) return; b += i < m ? '<text class="hot" x="17" y="' + (y0 + i * S + 37) + '">' + d + '</text>' : '<text class="hot" x="' + (x0 + (i - m) * S + S / 2) + '" y="' + (y0 + m * S + 25) + '">' + d + '</text>'; });
    return svg('mx-lattice', W, H, p.a + ' × ' + p.b, b);
  }
  /* rods of 1 upper and 4 lower beads; data-r / data-b let the page move them */
  function abacus(n, rods, touch) {
    var d = dg(pad(n, rods)), S = 44, W = rods * S + 24, b = '<rect class="fr" x="3" y="3" width="' + (W - 6) + '" height="226" rx="12"/>';
    d.forEach(function (c, i) {
      var x = 12 + i * S + S / 2, up = c > 4, lo = c % 5, r = function (y, on, k) { return '<g class="bd' + (on ? ' on' : '') + '"' + (touch ? ' data-r="' + i + '" data-b="' + k + '" tabindex="0" role="button" aria-pressed="' + on + '" aria-label="' + (k ? 1 : 5) + ' × ' + Math.pow(10, rods - 1 - i) + '"' : '') + '><path d="M' + (x - 19) + ' ' + (y + 12) + 'l8 -11h22l8 11l-8 11h-22z"/>' + (touch ? '<rect class="hit" x="' + (x - 21) + '" y="' + y + '" width="42" height="24"/>' : '') + '</g>'; };
      b += '<line class="rod" x1="' + x + '" y1="8" x2="' + x + '" y2="224"/>' + r(up ? 38 : 12, up, 0);
      for (var k = 1; k <= 4; k++) b += r(k <= lo ? 72 + (k - 1) * 25 : 122 + (k - 1) * 25, k <= lo, k);
    });
    return '<svg class="mx-pic mx-abacus" viewBox="0 0 ' + W + ' 232" role="' + (touch ? 'group' : 'img') + '" aria-label="' + (touch ? '' : n) + '">' + b + '<rect class="bar" x="6" y="63" width="' + (W - 12) + '" height="7" rx="2"/></svg>';
  }

  /* ---------- texts: values in braces, numbers and formulas always from left to right (Urdu) ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var ATOM = '(?:[∛√])?\\(?<bdi>[^<]*</bdi>\\)?[²³%]?|(?:[∛√])?\\d+[²³%]?', EXPR = new RegExp('(?:' + ATOM + ')(?:(?:\\s*(?:[×÷=+−≤≥≠→]|&lt;|&gt;)\\s*|\\s+(?=<bdi>[+−]))(?:' + ATOM + '))+([.,:;?।۔؟،](?!\\d))?', 'g');
  function tpl(s, v, days) { return esc(s || '').replace(/\{(\w+)\}/g, function (m, k) { return !(k in v) ? m : v[k] && typeof v[k] === 'object' ? esc(days[v[k].day]) : '<bdi>' + esc(v[k]) + '</bdi>'; }).replace(EXPR, function (m, dot) { return m.indexOf('<bdi>') < 0 ? m : keep(m, dot); }); }
  /* a sum runs from left to right and stays on one line with the mark that follows it; the mark belongs to the sentence */
  function keep(m, dot) { return '<span class="mx-e"><span>' + (dot ? m.slice(0, -1) : m) + '</span>' + (dot || '') + '</span>'; }
  var FORMULA = /[0-9a-z(∛√][0-9a-z()²³%∛√ .]*(?:\s*[×÷=+−]\s*[0-9a-z()²³%∛√ .]*[0-9a-z)²³%])+([.,:;?।۔؟،](?!\d))?/g;
  /* half of a formula with Urdu words in it (one bracket only) stays as it is: the browser sets such a line right by itself */
  function plain(s, rtl) { return rtl ? esc(s).replace(FORMULA, function (m, dot) { return m.split('(').length === m.split(')').length ? keep(m, dot) : m; }) : esc(s); }

  Object.keys(L).forEach(function (id) { if (!L[id].q) L[id].q = function (p) { return p; }; });
  window.MATHS = { L: L, tpl: tpl, plain: plain, esc: esc, abacus: abacus,
    steps: function (id, tx, p, days) { return L[id].solve(p).steps.map(function (s) { if (tx.steps[s.k] === undefined) throw new Error(id + ': no step ' + s.k); return { h: tpl(tx.steps[s.k], s.v, days), end: /^(ans|none|root|match|mismatch)$/.test(s.k) }; }); },
    question: function (id, tx, p, days) { return tpl(id === 'digitsum' && p.mode === 'check' ? tx.q_check : tx.q, L[id].q(p), days); } };
})();
