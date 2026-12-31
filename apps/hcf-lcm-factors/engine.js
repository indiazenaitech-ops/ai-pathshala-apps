/* The sums of HCF, LCM & Factors (no page, no words): window.HLF. Whole numbers up to 12 digits are plain numbers (exact far beyond that), products are BigInt, ratios are exact fractions of BigInt. */
(function (root) {
  'use strict';
  const MAX = 999999999999, DIGITS = 12, B = BigInt, ZERO = B(0), ONE = B(1);
  const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66];
  /* what people type: Hindi, Bengali, Urdu ... digits, long dashes, the Arabic comma and point -> plain signs */
  const plain = (s) => String(s == null ? '' : s).normalize('NFC').replace(/([\u00bc-\u00be\u2150-\u215e])/g, ' $1').normalize('NFKC').replace(/\d|\p{Nd}/gu, (c) => { const k = c.codePointAt(0), z = ZEROS.find((b) => k >= b && k <= b + 9); return z ? String(k - z) : c; })
    .replace(/[\u2212\u2010-\u2015]/g, '-').replace(/\u2044|\u00f7/g, '/').replace(/[\u060c\u066c\u3001]/g, ',').replace(/\u066b/g, '.').replace(/[\u200e\u200f\u061c\u2066-\u2069]/g, '').replace(/(\d)['\u2019](?=\d{3}(\D|$))/g, '$1').trim();
  /* the page says so when its visitor comes from a country where a point parts the thousands and a comma is the decimal sign: 1.200 = 1,200 */
  const HOME = { points: false }, dots = (s, all) => (HOME.points && (all ? /^[-+]?[1-9]\d{0,2}(\.\d{3})+$/ : /^\+?[1-9]\d{0,2}((\.\d{3})*\.000|(\.\d{3}){2,})$/).test(s) ? s.replace(/\./g, '') : s);
  /* several numbers in one box ("12, 18 30"). Commas may also be inside a number: 1,050 and 250,000 can only be one; 1,200 and 12,34,567 are one when other numbers stand beside them
     (alone = nothing else is written, then it is a list); 120,180 stays two. The page writes down how the box was read. */
  const GROUPS = /^[-+]?(\d{1,3}(,\d{3})+|\d{1,2}(,\d{2})+,\d{3})(\.0*)?$/;
  const pieces = (s, alone) => { const l = plain(s); if (HOME.points && !alone && /^[-+]?[1-9]\d{0,2}(\s\d{3})+$/.test(l)) return [l.replace(/\s/g, '')]; const w = l.split(/[\s;:+&]+/).map((x) => x.replace(/^,+|,+$/g, '')).filter(Boolean);
    return w.flatMap((x) => (GROUPS.test(x) && (/,0/.test(x) || (!(alone && w.length === 1) && !/^-?\d{3}/.test(x))) ? [x.replace(/,/g, '')] : x.split(/,+/))); };
  /* one whole number: { n, minus } or { bad: 'whole' | 'zero' | 'long' } */
  const whole = (piece) => { let s = dots(piece, true), minus = false; if (/^[-+]/.test(s)) { minus = s[0] === '-'; s = s.slice(1); } s = s.replace(/\.0*$/, ''); if (!/^\d+$/.test(s)) return { bad: 'whole' }; s = s.replace(/^0+(?=\d)/, ''); if (s === '0') return { bad: 'zero' }; if (s.length > DIGITS) return { bad: 'long' }; return { n: Number(s), minus }; };
  /* a single number in its own box: 12,34,567 and 1,234,567 are one number */
  const ungroup = (s) => { s = plain(s).replace(/\s+(?=\d{3}(\D|$))/g, (m, x, at, all) => (/^\d{1,3}(\s\d{3})+$/.test(all) ? '' : m)); return /^[-+]?\d{1,3}(,\d{2,3})*,\d{3}(\.\d*)?$/.test(s) ? s.replace(/,/g, '') : s.replace(/^([-+]?\d+),(\d{1,2})$/, '$1.$2'); };

  const gcd = (a, b) => { while (b) { const r = a % b; a = b; b = r; } return a; };
  const gcdB = (a, b) => { while (b !== ZERO) { const r = a % b; a = b; b = r; } return a; };
  const lcmB = (a, b) => (a / gcdB(a, b)) * b;
  const hcf = (list) => list.reduce(gcd), lcm = (list) => list.map(B).reduce(lcmB), times = (list) => list.reduce((p, x) => p * B(x), ONE);

  /* prime factors [[p, k], ...], smallest first. 12 digits: at most about 333,000 divisions, a few milliseconds; a number is worked out once and remembered */
  const known = new Map();
  const factor = (n) => { let f = known.get(n); if (!f) { f = split(n); if (known.size > 400) known.clear(); known.set(n, f); } return f; };
  const split = (n) => { const out = [], put = (p) => { let k = 0; while (n % p === 0) { n /= p; k++; } if (k) out.push([p, k]); }; put(2); put(3); for (let p = 5, d = 2; p * p <= n; p += d, d = 6 - d) put(p); if (n > 1) out.push([n, 1]); return out; };
  const isPrime = (n) => { if (n < 2) return false; const f = factor(n); return f[0][0] === n; };
  const spread = (f) => f.flatMap(([p, k]) => Array(k).fill(p));
  const divisors = (n) => { let d = [1]; for (const [p, k] of factor(n)) { const more = []; for (const x of d) { let q = x; for (let i = 0; i <= k; i++) { more.push(q); q *= p; } } d = more; } return d.sort((a, b) => a - b); };
  const pairs = (n) => divisors(n).filter((d) => d * d <= n).map((d) => [d, n / d]);
  /* the factor tree, one split per line: 360 = 2 x 180, 180 = 2 x 90 ... until the last part is prime */
  const tree = (n) => { const p = spread(factor(n)), out = []; for (let i = 0; i < p.length - 1; i++) { out.push([n, p[i], n / p[i]]); n /= p[i]; } return out; };
  const primesTo = (n) => { const no = new Uint8Array(n + 1), out = []; for (let i = 2; i <= n; i++) { if (no[i]) continue; out.push(i); for (let j = i * i; j <= n; j += i) no[j] = 1; } return out; };
  const nextPrime = (n) => { do n++; while (!isPrime(n)); return n; };
  /* why a number is prime: the last prime worth trying and the first that is too large */
  const tried = (n) => { let p = Math.floor(Math.sqrt(n)); while (p > 1 && !isPrime(p)) p--; return [p, nextPrime(Math.max(p, 1))]; };

  /* ---- four ways to HCF and LCM, each with everything that is written down ---- */
  const byPrimes = (list) => { const rows = list.map((n) => ({ n, f: factor(n) })), all = [...new Set(rows.flatMap((r) => r.f.map((x) => x[0])))].sort((a, b) => a - b), pow = (r, p) => (r.f.find((x) => x[0] === p) || [p, 0])[1];
    const h = [], l = []; for (const p of all) { const k = rows.map((r) => pow(r, p)), lo = Math.min(...k), hi = Math.max(...k); if (lo) h.push([p, lo]); l.push([p, hi]); } return { rows, h, l, hcf: times(spread(h)), lcm: times(spread(l)) }; };
  /* the division ladder: the smallest prime that divides at least one number, again and again; all = it divided every number */
  const ladder = (list) => { const rows = []; let now = list.slice(); for (const [p, k] of byPrimes(list).l) for (let i = 0; i < k; i++) { rows.push({ p, nums: now, all: now.every((n) => n % p === 0) }); now = now.map((n) => (n % p === 0 ? n / p : n)); }
    return { rows, last: now, hcf: times(rows.filter((r) => r.all).map((r) => r.p)), lcm: times(rows.map((r) => r.p)) }; };
  const divide = (a, b) => { a = B(a); b = B(b); if (a < b) [a, b] = [b, a]; const lines = []; for (;;) { const q = a / b, r = a % b; lines.push([a, b, q, r]); if (r === ZERO) return { lines, g: b }; a = b; b = r; } };
  const euclid = (list) => { let g = B(list[0]), l = B(list[0]); const h = [], m = []; list.slice(1).forEach((n, i) => { const d = divide(g, n); h.push({ a: g, b: B(n), lines: d.lines, g: d.g }); g = d.g; const e = i ? divide(l, n) : d; m.push({ a: l, b: B(n), lines: i ? e.lines : null, g: e.g, l: (l * B(n)) / e.g }); l = (l * B(n)) / e.g; }); return { h, m, hcf: g, lcm: l }; };
  const SHOW = 12, LONG = 36;
  const cut = (list) => (list.length > LONG ? { head: list.slice(0, SHOW), tail: list.slice(-SHOW), count: list.length } : { head: list, tail: [], count: list.length });
  const lists = (list) => { const G = hcf(list), L = lcm(list); return { factors: list.map((n) => ({ n, ...cut(divisors(n)) })), common: cut(divisors(G)), multiples: list.map((n) => { const k = L / B(n), few = k <= B(LONG), m = []; for (let i = 1; B(i) <= (few ? k : B(6)); i++) m.push(B(n) * B(i)); return { n, k, head: m, tail: few ? [] : [L] }; }), hcf: B(G), lcm: L }; };

  /* ---- ratios: exact fractions [p, q] ---- */
  const low = ([p, q]) => { const g = gcdB(p, q); return [p / g, q / g]; }, mul = (a, b) => low([a[0] * b[0], a[1] * b[1]]), over = (a, b) => low([a[0] * b[1], a[1] * b[0]]), plus = (a, b) => low([a[0] * b[1] + b[0] * a[1], a[1] * b[1]]);
  /* "3", "1.5", "3/4", "1 1/2" (money = an amount: never three places behind the point) -> { v: [p, q], kind } or { bad: 'pos' | 'long' } */
  const part = (text, money) => { const s = dots(ungroup(text), money); let m, v, kind = 'int';
    if ((m = /^\+?(\d*)\.(\d+)$/.exec(s)) || (m = /^\+?(\d+)\.?$/.exec(s))) { const d = (m[2] || '').replace(/0+$/, ''), i = (m[1] || '0').replace(/^0+(?=\d)/, ''); if (i.length + d.length > DIGITS + (i === '0' ? 1 : 0)) return { bad: 'long' }; v = [B(i + d), B(10) ** B(d.length)]; if (d) kind = 'dec'; v = [v[0], v[1]]; const w = { v: low(v[0] === ZERO ? [ZERO, ONE] : v), kind, places: d.length }; return v[0] === ZERO ? { bad: 'pos' } : w; }
    if ((m = /^\+?(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(s))) { if ([m[1] || '', m[2], m[3]].some((x) => x.length > DIGITS)) return { bad: 'long' }; const q = B(m[3]), p = B(m[1] || 0) * q + B(m[2]); if (q === ZERO || p === ZERO) return { bad: 'pos' }; v = low([p, q]); return { v, kind: v[1] === ONE ? 'int' : 'frac', places: 0 }; }
    return { bad: 'pos' }; };
  /* to the simplest form: times m (whole numbers), then divided by g */
  const simplify = (parts) => { const dec = parts.every((p) => p.kind !== 'frac'), m = dec ? B(10) ** B(Math.max(...parts.map((p) => p.places || 0))) : parts.reduce((l, p) => lcmB(l, p.v[1]), ONE), ints = parts.map((p) => (p.v[0] * m) / p.v[1]), g = ints.reduce(gcdB); return { m, ints, g, out: ints.map((n) => n / g) }; };
  /* a : b = c : d with one of the four left empty (null): the two known on one side, divided by its partner */
  const missing = (four) => { const at = four.indexOf(null), pair = at === 0 || at === 3 ? [1, 2] : [0, 3], mate = 3 - at, prod = mul(four[pair[0]], four[pair[1]]); return { at, mate, pair, prod, x: over(prod, four[mate]) }; };
  /* an amount in a ratio: exact parts, and parts rounded to `places` that together are exactly the amount (what is left after rounding down goes to the largest remainders) */
  const shareOut = (amount, places, parts) => { const S = simplify(parts), sum = S.ints.reduce((a, b) => a + b), d = Math.max(2, places), U = B(10) ** B(d), one = over(amount, [sum, ONE]), exact = S.ints.map((n) => mul(one, [n, ONE])), even = exact.every((x) => U % x[1] === ZERO);
    const units = (amount[0] * U) / amount[1], raw = S.ints.map((n) => units * n), floor = raw.map((r) => r / sum); let left = units - floor.reduce((a, b) => a + b, ZERO);
    raw.map((r, i) => [r % sum, i]).sort((a, b) => (b[0] > a[0] ? 1 : b[0] < a[0] ? -1 : a[1] - b[1])).forEach(([, i]) => { if (left > ZERO) { floor[i] += ONE; left -= ONE; } }); return { S, sum, one, exact, even, d, rounded: floor.map((n) => low([n, U])) }; };
  /* how a fraction is written: whole, a short decimal, or a mixed number { w, p, q } */
  const writeOf = ([p, q], max) => { if (q === ONE) return { int: p }; let u = ONE, d = 0; while (d <= (max === undefined ? 6 : max)) { if (u % q === ZERO) return { int: p / q, dec: String((p % q) * (u / q)).padStart(d, '0') }; u *= B(10); d++; } return { int: p / q, p: p % q, q }; };
  /* rounded to d places, half up */
  const near = ([p, q], d) => { const U = B(10) ** B(d); return low([(p * U * B(2) + q) / (q * B(2)), U]); };

  /* ---- practice: one question as numbers; the words come from the page. R(a, b) = a whole number from a to b ---- */
  const KINDS = { hl: ['hcf', 'lcm'], word: ['bell', 'track', 'sweets', 'tile', 'rope', 'pack', 'money', 'paint'], fac: ['count', 'big', 'after'], ratio: ['term', 'money', 'paint'] };
  KINDS.mix = ['hcf', 'lcm', 'bell', 'tile', 'count', 'term', 'track', 'rope', 'big', 'sweets', 'pack', 'after', 'money', 'paint'];
  const okPair = (a, b) => a !== b && a % b && b % a;
  const make = (kind, level, R) => { const L = Math.max(0, Math.min(2, level)), pick = (x) => x[R(0, x.length - 1)]; let a, b, c, g, t = 0;
    const hcfPair = (gs, m) => { do { g = R(gs[0], gs[1]); a = g * R(2, m); b = g * R(2, m); } while ((!okPair(a, b) || gcd(a, b) < 2) && t++ < 500); return [a, b]; };
    const lcmPair = (lo, hi, max) => { do { a = R(lo, hi); b = R(lo, hi); } while ((!okPair(a, b) || Number(lcm([a, b])) > max || (L < 2 && gcd(a, b) === 1)) && t++ < 900); return [a, b]; };
    if (kind === 'hcf') { if (L === 2) { do { g = R(4, 18); a = g * R(2, 9); b = g * R(2, 9); c = g * R(2, 9); } while ((!okPair(a, b) || !okPair(b, c) || !okPair(a, c)) && t++ < 500); return { kind, nums: [a, b, c], ans: B(hcf([a, b, c])) }; }
      if (L === 1 && R(1, 8) === 1) { do { a = R(8, 45); b = R(8, 45); } while (a === b || gcd(a, b) !== 1); return { kind, nums: [a, b], ans: ONE }; } const n = hcfPair(L ? [4, 16] : [2, 8], L ? 9 : 6); return { kind, nums: n, ans: B(hcf(n)) }; }
    if (kind === 'lcm') { if (L === 2) { do { a = R(6, 36); b = R(6, 36); c = R(6, 36); } while ((!okPair(a, b) || !okPair(b, c) || !okPair(a, c) || Number(lcm([a, b, c])) > 1000) && t++ < 4000); if (Number(lcm([a, b, c])) > 1000) [a, b, c] = [12, 18, 40]; return { kind, nums: [a, b, c], ans: lcm([a, b, c]) }; } const n = L ? lcmPair(8, 40, 400) : lcmPair(4, 15, 60); return { kind, nums: n, ans: lcm(n) }; }
    if (kind === 'bell') { const n = [lcmPair(4, 15, 60), lcmPair(8, 30, 180), lcmPair(12, 50, 400)][L]; return { kind, nums: n, ans: lcm(n) }; }
    if (kind === 'track') { const n = [lcmPair(4, 12, 36), lcmPair(4, 18, 90), lcmPair(6, 28, 200)][L]; return { kind, nums: n, ans: lcm(n) }; }
    if (kind === 'sweets') { const n = [lcmPair(4, 12, 40), lcmPair(6, 25, 150), lcmPair(12, 45, 400)][L]; return { kind, nums: n, ans: lcm(n) }; }
    if (kind === 'tile') { let n; do n = [hcfPair([2, 5], 9).map((x) => x * 10), hcfPair([20, 60], 11), hcfPair([24, 75], 13)][L]; while (Math.min(...n) < 100 && t++ < 2000); n.sort((x, y) => y - x); return { kind, nums: n, ans: B(hcf(n)) }; }
    if (kind === 'rope') { const n = [hcfPair([3, 9], 6), hcfPair([4, 15], 9), hcfPair([7, 24], 12)][L]; return { kind, nums: n, ans: B(hcf(n)) }; }
    if (kind === 'pack') { const n = [hcfPair([3, 9], 6), hcfPair([4, 15], 9), hcfPair([7, 24], 12)][L]; return { kind, nums: n, ans: B(hcf(n)) }; }
    if (kind === 'count') { do a = [R(6, 40), R(24, 150), R(100, 600)][L]; while ((isPrime(a) || divisors(a).length > [10, 16, 24][L] || (L && divisors(a).length < 6)) && t++ < 500); return { kind, nums: [a], ans: B(divisors(a).length) }; }
    if (kind === 'big') { do { a = [R(10, 60), R(40, 200), R(150, 990)][L]; b = factor(a); } while ((b.length < 2 || b[b.length - 1][0] > [13, 23, 43][L]) && t++ < 900); return { kind, nums: [a], ans: B(b[b.length - 1][0]) }; }
    if (kind === 'after') { do a = [R(8, 40), R(30, 100), R(90, 250)][L]; while (nextPrime(a) - a < 2 && t++ < 100); return { kind, nums: [a], ans: B(nextPrime(a)) }; }
    const ratio = (hi) => { do { a = R(1, hi); b = R(1, hi); } while (a === b || gcd(a, b) !== 1); return [a, b]; };
    if (kind === 'term') { const [p, q] = ratio([5, 9, 15][L]), m = R(2, [5, 9, 14][L]), k = L ? R(2, 4) : 1, four = L === 2 ? [p * k, q * k, p * m, q * m] : [p, q, p * m, q * m], at = L ? R(0, 3) : pick([2, 3]); return { kind, nums: four, at, ans: B(four[at]) }; }
    if (kind === 'money') { const [p, q] = ratio([5, 7, 11][L]), k = [10, 20, 50, 100][R(0, L ? 3 : 1)] * R(1, L ? 9 : 5); return { kind, nums: [(p + q) * k, p, q], ans: B(q * k) }; }
    const [p, q] = ratio([4, 7, 9][L]), m = R(2, [4, 7, 12][L]); return { kind: 'paint', nums: [p, q, p * m], ans: B(q * m) }; };
  /* n questions of a topic, no two the same; mixed: one HCF, one LCM, then the other kinds in a new order each time */
  const makeSet = (topic, level, n, R) => { let ks = KINDS[topic] || KINDS.mix, from = R(0, ks.length - 1); const out = [], seen = new Set(); if (ks === KINDS.mix) { from = 0; ks = ks.slice(); for (let i = ks.length - 1; i > 2; i--) { const j = R(2, i); [ks[i], ks[j]] = [ks[j], ks[i]]; } } for (let i = 0, t = 0; out.length < n && t < n * 60; t++) { const q = make(ks[(from + i) % ks.length], level, R), id = q.kind + q.nums.join() + q.at; if (seen.has(id) && t < n * 50) continue; seen.add(id); out.push(q); i++; } return out; };

  root.HLF = { MAX, DIGITS, KINDS, HOME, plain, pieces, whole, ungroup, gcd, hcf, lcm, times, factor, isPrime, spread, divisors, pairs, tree, primesTo, nextPrime, tried, byPrimes, ladder, euclid, lists, low, mul, over, plus, part, simplify, missing, shareOut, writeOf, near, make, makeSet };
})(typeof window === 'undefined' ? globalThis : window);
