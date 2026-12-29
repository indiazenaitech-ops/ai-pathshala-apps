/* Talk & Fix: the part that every device works out for itself from the code. The same six digits give the same repair book on every phone and on
   paper, in every language: only numbers here, no words. A machine is worked out from the book, so that each part has exactly one right repair.
   Code: 4 digits = the book, 1 digit = number of helpers (1 to 7), 1 check digit (Damm), so that a mistyped digit or two swapped digits are noticed.
   Numbers from 0 inside; what people see as "1" to "6" is stored as 0 to 5. */
(function (root) {
  'use strict';
  const KINDS = ['wires', 'switches', 'dial', 'signs', 'code', 'gauge', 'pipes', 'bells'], COLORS = 6, SIGNS = 12, SHAPES = 4, MARKS = 4, BOOKS = 10000, MACHINES = 100000;
  const OPS = [['+', 1], ['+', 2], ['+', 3], ['+', 4], ['+', 5], ['×', 2]];
  const LEVELS = [
    { parts: 3, time: 0, cost: 0, tries: 0, step: 2400, from: [0, 1, 2, 5, 6, 7], order: true },      /* gentle: easy kinds, one after the other, no clock */
    { parts: 4, time: 360, cost: 20, tries: 0, step: 1700, from: [0, 1, 2, 3, 4, 5, 6, 7], order: false },
    { parts: 6, time: 420, cost: 0, tries: 3, step: 1300, from: [0, 1, 2, 3, 4, 5, 6, 7], order: false }
  ];

  /* a small seeded generator: text to number (FNV-1a), number to a stream (mulberry32); whole numbers only */
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ (h >>> 16)) >>> 0; };
  const stream = (s) => { let a = hash(s); return (n) => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }; };
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const mix = (list, r) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* n numbers from 0 to m-1 in which each number comes up at least once */
  const cover = (n, m, r) => mix(range(m).concat(range(n - m).map(() => r(m))), r);

  /* ---------- the code ---------- */
  const DAMM = ['0317598642', '7092154863', '4206871359', '1750983426', '6123045978', '3674209581', '5869720134', '8945362017', '9438617205', '2581436790'];
  const damm = (s) => { let c = 0; for (const d of s) c = Number(DAMM[c][Number(d)]); return c; };
  const code = (book, helpers) => { const s = String(book).padStart(4, '0') + helpers; return s + damm(s); };
  /* digits in any script, with spaces or dashes between them */
  const ZERO = [0x660, 0x6F0, 0x966, 0x9E6, 0xA66, 0xAE6, 0xB66, 0xBE6, 0xC66, 0xCE6, 0xD66, 0xFF10];
  const digits = (s) => Array.from(String(s == null ? '' : s).slice(0, 60), (c) => { const p = c.codePointAt(0), z = ZERO.find((q) => p >= q && p < q + 10); return z ? String(p - z) : c; }).join('').replace(/[^0-9]/g, '');
  function parse(text) { const s = digits(text); return /^\d{4}[1-7]\d$/.test(s) && damm(s) === 0 ? { code: s, book: Number(s.slice(0, 4)), helpers: Number(s[4]) } : null; }

  /* which helper (1 to n) holds step 1 or 2 of a kind */
  const owner = (kind, step, n) => (n < 2 ? 1 : ((step === 1 ? kind : kind + Math.max(1, Math.floor(n / 2))) % n) + 1);

  /* ---------- the repair book ---------- */
  const ORDERS = [(a, b) => a - b, (a, b) => b - a, (a, b) => (a % 2) - (b % 2) || a - b, (a, b) => (b % 2) - (a % 2) || a - b];      /* on the numbers people see: up, down, even first, odd first */
  const books = new Map();
  function book(no) {
    if (books.has(no)) return books.get(no);
    const r = (x) => stream('tf1:' + no + ':' + x), b = {}; let q;
    q = r('wires'); { const num = mix(range(6), q), lead = range(6).map((n) => num.indexOf(n)), what = mix(['p', 'p', 'l', 'c', 'c', 'c'], q), at = mix([2, 3, 4], q); let k = 0;
      b.wires = { num, rule: what.map((w, n) => { if (w === 'l') return { last: 1 }; if (w === 'p') return { at: at[k++] }; let c; do c = q(6); while (c === lead[n]); return { col: c, at: 2 + q(3) }; }) }; }
    q = r('switches'); b.switches = { sign: mix(range(SIGNS), q).slice(0, 6), pat: mix(range(14), q).slice(0, 6).map((n) => [3, 2, 1, 0].map((s) => ((n + 1) >> s) & 1)) };
    q = r('dial'); b.dial = { col: mix(range(COLORS), q).slice(0, 3), num: cover(9, 6, q), sign: mix(range(SIGNS), q).slice(0, 6) };
    q = r('signs'); b.signs = { num: mix(range(SIGNS), q), col: mix(range(COLORS), q).slice(0, 4), order: mix(range(4), q) };
    q = r('code'); b.code = { val: mix([1, 2, 3, 4], q), op: mix(range(OPS.length), q).slice(0, MARKS) };
    q = r('gauge'); b.gauge = { num: cover(8, 6, q), col: mix(range(COLORS), q) };
    q = r('pipes'); b.pipes = { num: mix(range(5), q), col: mix(range(COLORS), q).slice(0, 5) };
    q = r('bells'); { const seq = [], seen = new Set(); while (seq.length < 6) { const s = [q(3), q(3), q(3), q(3)], key = s.join(''); if (new Set(s).size < 2 || seen.has(key)) continue; seen.add(key); seq.push(s); } b.bells = { num: cover(8, 6, q), seq }; }
    if (books.size > 300) books.clear(); books.set(no, b); return b;
  }

  /* what the book says for one part of a machine; the answer in the same form as the mechanic's own action */
  const FIX = {
    wires: (b, p) => { const r = b.rule[b.num[p.w[0]]]; if (r.last) return p.w.length - 1; if (r.col !== undefined && p.w.includes(r.col)) return p.w.indexOf(r.col); return r.at - 1; },
    switches: (b, p) => b.pat[b.sign.indexOf(p.sign)],
    dial: (b, p) => p.ring.indexOf(b.sign[b.num[b.col.indexOf(p.a) * 3 + b.col.indexOf(p.b)]]),
    signs: (b, p) => { const f = ORDERS[b.order[b.col.indexOf(p.lamp)]]; return range(4).sort((x, y) => f(b.num[p.s[x]] + 1, b.num[p.s[y]] + 1)); },
    code: (b, p) => p.f.map(([s, m]) => { const o = OPS[b.op[m]]; return o[0] === '+' ? b.val[s] + o[1] : b.val[s] * o[1]; }),
    gauge: (b, p) => p.zones.indexOf(b.col[b.num[p.dir]]),
    pipes: (b, p) => p.rings.map((n) => p.out.indexOf(b.col[b.num[n - 1]])),
    bells: (b, p) => b.seq[b.num[(p.lamps[0] ? 0 : 4) + p.lamps.reduce((x, y) => x + y, 0) - 1]]
  };
  const solve = (no, part) => FIX[KINDS[part.k]](book(no)[KINDS[part.k]], part);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), check = (no, part, action) => same(solve(no, part), action);

  /* one part of a machine: only what the mechanic can see */
  const MAKE = {
    wires: (b, r, lv) => ({ w: mix(range(COLORS), r).slice(0, lv === 0 ? 4 : lv === 1 ? 4 + r(2) : 5) }),
    switches: (b, r) => ({ sign: b.sign[r(6)], start: range(4).map(() => r(2)) }),
    dial: (b, r) => ({ a: b.col[r(3)], b: b.col[r(3)], ring: mix(b.sign, r), start: r(6) }),
    signs: (b, r) => ({ s: mix(range(SIGNS), r).slice(0, 4), lamp: b.col[r(4)] }),
    code: (b, r) => ({ f: range(3).map(() => [r(SHAPES), r(MARKS)]) }),
    gauge: (b, r) => ({ dir: r(8), zones: mix(range(COLORS), r) }),
    pipes: (b, r) => { const rings = mix([1, 2, 3, 4, 5], r).slice(0, 3), need = rings.map((n) => b.col[b.num[n - 1]]), rest = range(COLORS).filter((c) => !need.includes(c)); return { rings, out: mix(need.concat(rest[r(rest.length)]), r) }; },
    bells: (b, r) => { const n = 1 + r(4), first = r(2), more = mix([1, 2, 3, 4], r).slice(0, first ? n - 1 : n); return { lamps: range(5).map((i) => (i === 0 ? first : more.includes(i) ? 1 : 0)) }; }
  };
  /* two pictures of a code never repeat; a machine never starts repaired */
  const fair = (no, p) => (p.k === 1 || p.k === 2 ? !same(solve(no, p), p.start) : p.k === 4 ? new Set(p.f.map(String)).size === 3 : true);
  const partsFor = (level, helpers) => Math.max(LEVELS[level].parts, Math.ceil(helpers / 2));
  /* machine number `id` for this book: its kinds are chosen so that every helper holds at least one step that is needed */
  function machine(no, helpers, level, id) {
    const L = LEVELS[level], r = stream('tfm1:' + no + ':' + helpers + ':' + level + ':' + id), n = partsFor(level, helpers); let kinds, go = 0;
    const all = (ks) => { const s = new Set(); ks.forEach((k) => { s.add(owner(k, 1, helpers)); s.add(owner(k, 2, helpers)); }); return s.size === Math.max(1, helpers); };
    do kinds = mix(L.from, r).slice(0, n); while (!all(kinds) && ++go < 500);
    if (L.order) kinds.sort((a, b) => [0, 1, 6, 2, 7, 5].indexOf(a) - [0, 1, 6, 2, 7, 5].indexOf(b));
    return { theme: id % 4, parts: kinds.map((k) => { let p; do p = Object.assign({ k }, MAKE[KINDS[k]](book(no)[KINDS[k]], r, level)); while (!fair(no, p)); return p; }) };
  }

  root.FIXIT = { KINDS, COLORS, SIGNS, OPS, LEVELS, BOOKS, MACHINES, code, parse, digits, owner, book, machine, solve, check, partsFor };
})(typeof window === 'undefined' ? globalThis : window);
