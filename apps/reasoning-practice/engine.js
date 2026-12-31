/* Reasoning and Aptitude Practice: the questions. No words in here, only numbers and signs (words.js writes the sentences).
   A question is { k: kind, t: topic, lv: 0..2, p: {its numbers}, o: [four choices], r: place of the right one }.
   The same kind, level and seed give the same question on every device: own generator, whole numbers only.
   Every kind that could have two sensible answers (series, codes, odd one out, seating, order) is solved a second time by a
   checker that knows many rules; if it finds another answer, the question is thrown away and the next one is tried. */
(function (root) {
  'use strict';
  const VERSION = 1;        /* part of every paper link: a change in this file that changes questions needs a new number */

  /* ---- chance, the same everywhere ---- */
  function Rng(seed) {
    let a = seed >>> 0;
    const f = () => { a = (a + 0x6D2B79F5) >>> 0; let x = Math.imul(a ^ (a >>> 15), a | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return (x ^ (x >>> 14)) >>> 0; };
    const r = { below: (n) => f() % n, int: (lo, hi) => lo + (f() % (hi - lo + 1)), pick: (l) => l[f() % l.length], yes: (k) => f() % (k || 2) === 0,
      shuffle: (l) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = f() % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; }, some: (l, n) => r.shuffle(l).slice(0, n) };
    return r;
  }
  const mix = (a, b) => { let x = (Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) + Math.imul(b + 1, 0xC2B2AE35)) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x2C1B3C6D) >>> 0; x ^= x >>> 12; x = Math.imul(x, 0x297A2D39) >>> 0; return (x ^ (x >>> 15)) >>> 0; };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; }, whole = Number.isInteger, sum = (l) => l.reduce((a, b) => a + b, 0), prime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
  const half = (x) => whole(x * 2);
  const PRIMES = []; for (let n = 2; PRIMES.length < 40; n++) if (prime(n)) PRIMES.push(n);

  /* ---- people: only letters whose names end in a vowel, so that every language can put its endings behind them ---- */
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'G', 'K', 'P', 'T', 'V'], some = (r, n) => r.some(LETTERS, n), sorted = (r, n) => (n === 5 ? LETTERS.slice(0, 5) : some(r, n).sort());

  /* ================= number series ================= */
  const steps = (s) => s.slice(1).map((x, i) => x - s[i]), same = (l) => l.length > 0 && l.every((x) => x === l[0]);
  /* every rule this checker knows that fits the numbers: the set of numbers that could come next */
  function nextOnes(s) {
    const n = s.length, last = s[n - 1], d = steps(s), dd = steps(d), ddd = steps(dd), out = new Set(), add = (x) => { if (whole(x)) out.add(x); };
    if (same(d)) add(last + d[0]);
    if (dd.length > 1 && same(dd)) add(last + d[d.length - 1] + dd[0]);
    if (ddd.length > 1 && same(ddd)) { const e = dd[dd.length - 1] + ddd[0]; add(last + d[d.length - 1] + e); }
    const ratio = (l) => l.length > 2 && l.every((x) => x !== 0) && l.slice(2).every((x, i) => x * l[i] === l[i + 1] * l[i + 1]);
    if (ratio(s)) add((last * last) / s[n - 2]);
    if (d.length > 3 && ratio(d) && !same(d)) add(last + (d[d.length - 1] * d[d.length - 1]) / d[d.length - 2]);
    if (d.length > 3 && d.slice(2).every((x, i) => x === d[i] + d[i + 1])) add(last + d[d.length - 1] + d[d.length - 2]);
    if (d[0] && whole(d[1] / d[0])) { const k = d[1] / d[0], c = s[1] - k * s[0]; if (s.slice(1).every((x, i) => x === k * s[i] + c)) add(k * last + c); }
    { const c = s[2] - s[1] - s[0]; if (s.slice(2).every((x, i) => x === s[i] + s[i + 1] + c)) add(last + s[n - 2] + c); }
    for (const q of [2, 3]) if (d.length >= q * 2 && d.slice(q).every((x, i) => x === d[i])) add(last + d[d.length - q]);
    { const side = s.filter((x, i) => i % 2 === n % 2), e = steps(side); if (side.length > 2) { if (same(e)) add(side[side.length - 1] + e[0]); if (ratio(side)) add((side[side.length - 1] * side[side.length - 1]) / side[side.length - 2]); const ee = steps(e); if (ee.length > 1 && same(ee)) add(side[side.length - 1] + e[e.length - 1] + ee[0]); } }
    { const q = s.slice(1).map((x, i) => x / s[i]); if (q.every(whole)) { const e = steps(q); if (e.length > 1 && same(e)) add(last * (q[q.length - 1] + e[0])); if (q.length > 3 && q.slice(2).every((x, i) => x === q[i])) add(last * q[q.length - 2]); } }
    for (const first of [0, 1]) {        /* times k and plus c take turns */
      let k = null, c = null, ok = true; for (let i = 0; i < n - 1 && ok; i++) { if (i % 2 === first) { const v = s[i + 1] / s[i]; if (k === null) k = v; ok = v === k; } else { const v = s[i + 1] - s[i]; if (c === null) c = v; ok = v === c; } }
      if (ok && n > 4 && k !== null && c !== null) add((n - 1) % 2 === first ? last * k : last + c);
    }
    { const at = PRIMES.indexOf(s[0]); if (at >= 0 && s.every((x, i) => x === PRIMES[at + i])) add(PRIMES[at + n]); }
    return out;
  }
  const SERIES = {
    add: (r) => { const d = r.int(3, 12), a = r.int(1, 30); return { s: [0, 1, 2, 3, 4, 5].map((i) => a + i * d), a: d }; },
    sub: (r) => { const d = r.int(3, 9), a = r.int(d * 5 + 4, d * 5 + 45); return { s: [0, 1, 2, 3, 4, 5].map((i) => a - i * d), a: d }; },
    mul: (r) => { const k = r.int(2, 3), a = r.int(1, k === 2 ? 9 : 5); return { s: [0, 1, 2, 3, 4, 5].map((i) => a * k ** i), a: k }; },
    div: (r) => { const k = r.int(2, 3), a = r.int(1, k === 2 ? 7 : 4); return { s: [5, 4, 3, 2, 1, 0].map((i) => a * k ** i), a: k }; },
    grow: (r) => { const e = r.int(1, 5), d = r.int(1, 7); let x = r.int(1, 15); const s = [x]; for (let i = 0; i < 5; i++) s.push((x += d + e * i)); return { s }; },
    turn: (r) => { const a = r.int(4, 12), b = r.yes() ? -r.int(1, a - 2) : r.int(1, 9); let x = r.int(2, 25); const s = [x]; for (let i = 0; i < 6; i++) s.push((x += i % 2 ? b : a)); return a === b ? null : { s }; },
    line: (r) => { const k = r.int(2, 3), c = r.pick([-3, -2, -1, 1, 2, 3, 4]); let x = r.int(c < 0 ? 4 : 1, 7); const s = [x]; for (let i = 0; i < 5; i++) s.push((x = x * k + c)); return { s, a: k, b: c }; },
    sq: (r) => { const m = r.int(1, 9), c = r.int(-1, 4); return { s: [0, 1, 2, 3, 4, 5].map((i) => (m + i) ** 2 + c), a: m, b: c }; },
    pair: (r) => { const a = r.int(2, 20), b = r.int(2, 30), d = r.int(2, 9), e = r.pick([-4, -3, -2, 2, 3, 4, 5, 6, 7]); if (b + 3 * e < 1 || d === e) return null; const s = []; for (let i = 0; i < 4; i++) s.push(a + i * d, b + i * e); return { s, a: e }; },
    cube: (r) => { const m = r.int(1, 4), c = r.int(-1, 3); return { s: [0, 1, 2, 3, 4, 5].map((i) => (m + i) ** 3 + c), a: m, b: c }; },
    fib: (r) => { const s = [r.int(1, 7), r.int(2, 9)]; while (s.length < 7) s.push(s[s.length - 1] + s[s.length - 2]); return { s }; },
    dbl: (r) => { let x = r.int(1, 12), d = r.int(1, 5); const k = r.int(2, 3), s = [x]; for (let i = 0; i < 5; i++) { s.push((x += d)); d *= k; } return { s }; },
    prim: (r) => { const at = r.int(0, 9); return { s: PRIMES.slice(at, at + 6) }; },
    fact: (r) => { const f = r.int(1, 2); let x = r.int(1, 5); const s = [x]; for (let i = 0; i < 5; i++) s.push((x *= f + i)); return { s }; }
  };
  function series(r, lv) {
    const rule = r.pick([['add', 'sub', 'mul', 'div', 'add'], ['grow', 'turn', 'line', 'sq', 'grow'], ['pair', 'cube', 'fib', 'dbl', 'prim', 'fact', 'line']][lv]), g = SERIES[rule](r); if (!g) return null;
    const ans = g.s[g.s.length - 1], s = g.s.slice(0, -1), n = s.length, last = s[n - 1], d = last - s[n - 2], can = nextOnes(s); if (can.size !== 1 || !can.has(ans) || ans < 1 || ans > 9999 || s.some((x) => x < 0) || new Set(s).size < n - 1) return null;
    return { p: { s, rule, a: g.a, b: g.b }, ans, wrong: r.shuffle([last + d, ans + (d > 0 ? 1 : -1), ans - 1, ans + Math.max(2, Math.round(Math.abs(ans - last) / 2)), 2 * last - s[n - 3], ans + 2, ans - 2, ans + 10]).filter((x) => x > 0 && x !== last) };
  }

  /* ================= letter coding ================= */
  const WORDS4 = 'BOOK LAMP TREE BIRD FISH MILK RICE SALT GOLD ROAD SHIP STAR RAIN WIND SNOW LEAF ROSE SEED DOOR WALL ROOF DESK BELL COIN KITE DRUM SONG GAME TEAM CITY FARM LAKE HILL SAND FIRE BOAT NEST WOOL PARK SOAP'.split(' ');
  const WORDS5 = 'PLANT TABLE CHAIR BREAD FRUIT MANGO LEMON GRAPE WATER RIVER OCEAN TRAIN TRUCK PLANE CLOCK WATCH PAPER CHALK BOARD CLASS HOUSE LIGHT STONE TIGER HORSE SHEEP MOUSE EAGLE CLOUD STORM EARTH WORLD MUSIC DANCE PAINT BRUSH SMILE HEART SUGAR SPOON PLATE'.split(' ');
  const WORDS3 = 'CAT DOG SUN CUP PEN BOX KEY MAP BUS HAT JAM EGG FAN NET BAG OWL TEA ICE COW ANT'.split(' ');
  const place = (c) => c.charCodeAt(0) - 64, letter = (n) => String.fromCharCode(65 + (((n - 1) % 26) + 26) % 26), back = (w) => [...w].reverse().join('');
  /* rule: { rev, opp, st: [step per place] } */
  const encode = (w, c) => [...(c.rev ? back(w) : w)].map((x, i) => letter((c.opp ? 27 - place(x) : place(x)) + (c.st ? c.st[i % c.st.length] : 0))).join('');
  const near = (x) => { const y = ((x % 26) + 26) % 26; return y > 13 ? y - 26 : y; };
  /* the checker: every simple way that turns word a into code b, used on word c */
  function codesOf(a, b, c) {
    const out = new Set(), n = a.length;
    for (const rev of [false, true]) for (const opp of [false, true]) { const base = encode(a, { rev, opp }), st = [...b].map((x, i) => near(place(x) - place(base[i]))); const e = steps(st).map(near);
      const plain = same(st), turn = st.every((x, i) => i < 2 || x === st[i - 2]), grow = same(e); if (plain || turn || grow || (!rev && !opp)) { const more = Array.from({ length: Math.max(n, c.length) }, (x, i) => (i < n ? st[i] : grow ? st[0] + e[0] * i : st[i % 2])); out.add(encode(c, { rev, opp, st: more })); } }
    return out;
  }
  const RULES = [
    (r) => ({ st: [r.int(1, 4)] }),
    (r) => r.pick([{ st: [-r.int(1, 4)] }, { opp: true }, { rev: true }, { st: [r.int(5, 7)] }]),
    (r) => { const a = r.int(1, 3), b = r.int(1, 3); return r.pick([{ st: [a, -b] }, { st: [1, 2, 3, 4, 5] }, { rev: true, st: [r.int(1, 3)] }, { st: [a, a + b] }, { st: [-1, -2, -3, -4, -5] }]); }
  ];
  function coding(r, lv) {
    const list = r.yes() ? WORDS4 : WORDS5, [a, c] = r.some(list, 2), rule = RULES[lv](r), b = encode(a, rule), ans = encode(c, rule), can = codesOf(a, b, c); if (can.size !== 1 || !can.has(ans) || ans === c || b === a) return null;
    const st = rule.st || [0], other = [{ rev: rule.rev, opp: rule.opp, st: st.map((x) => x + 1) }, { rev: rule.rev, opp: rule.opp, st: st.map((x) => x - 1) }, { rev: rule.rev, opp: rule.opp, st: st.map((x) => -x || 2) }, { rev: !rule.rev, opp: rule.opp, st }, { rev: rule.rev, st: st.map((x) => x + 2) }].map((x) => encode(c, x));
    const i = r.below(c.length), one = ans.slice(0, i) + letter(place(ans[i]) + (r.yes() ? 1 : -1)) + ans.slice(i + 1); return { p: { a, b, c, rule }, ans, wrong: [one, ...r.shuffle(other)].filter((w) => w !== c) };
  }
  const total = (w, from) => sum([...w].map((x) => (from ? 27 - place(x) : place(x))));
  function adding(r, lv) {
    const [a, b, c] = r.some(lv === 2 ? WORDS4 : WORDS3, 3), rev = lv === 2, f = (w) => total(w, rev), ans = f(c), out = new Set();
    /* other sums that fit both examples */
    const base = [(w) => total(w), (w) => total(w, true), (w) => place(w[0]) + place(w[w.length - 1]), (w) => place(w[0]) * w.length]; for (const g of base) for (const k of [1, 2]) for (const m of [-1, 0, 1]) { const h = (w) => g(w) * k + m * w.length; if (h(a) === f(a) && h(b) === f(b)) out.add(h(c)); }
    if (out.size !== 1 || !out.has(ans)) return null; const [x, y] = [...c]; return { p: { a, b, c, m: f(a), n: f(b), rev }, ans, wrong: r.shuffle([total(c, !rev), ans + c.length, ans - 1, ans + 1, ans - place(y), ans + place(x), ans + 10]) };
  }

  /* ================= directions: 0 north, 1 north-east, 2 east ... 7 north-west ================= */
  const DX = [0, 1, 1, 1, 0, -1, -1, -1], DY = [1, 1, 0, -1, -1, -1, 0, 1];
  const eight = (x, y) => { const sx = Math.sign(x), sy = Math.sign(y); return DX.findIndex((d, i) => d === sx && DY[i] === sy); };
  function facing(r) { const s = r.below(4) * 2, turns = Array.from({ length: r.int(3, 4) }, () => r.pick([2, 2, 2, -2, -2, 4])); if (turns.every((x) => x === 4)) return null; const ans = (((s + sum(turns)) % 8) + 8) % 8; return { p: { s, turns }, ans, wrong: r.shuffle([0, 2, 4, 6].filter((d) => d !== ans)) }; }
  function walk(r, lv) {
    const n = lv === 0 ? 2 : lv === 1 ? 3 : r.int(4, 5), s = r.below(4) * 2, legs = []; let d = s, x = 0, y = 0;
    for (let i = 0; i < n; i++) { const turn = i ? r.pick([2, -2]) : 0, m = r.int(1, lv === 0 ? 12 : 9) * 10; d = (d + turn + 8) % 8; x += DX[d] * m; y += DY[d] * m; legs.push([turn, m]); }
    return { s, legs, x, y };
  }
  function distance(r, lv) {
    const w = walk(r, lv), a = Math.abs(w.x), b = Math.abs(w.y), ans = Math.sqrt(a * a + b * b); if (!whole(ans) || ans < 10 || (lv === 0 && !(a && b))) return null; const all = sum(w.legs.map((l) => l[1])); if (ans === all) return null;
    return { p: { s: w.s, legs: w.legs, x: w.x, y: w.y }, ans, wrong: r.shuffle([a + b, all, Math.abs(a - b), Math.max(a, b), ans + 10, ans - 10, ans + 20]) };
  }
  function whereto(r, lv) { const w = walk(r, lv), ans = eight(w.x, w.y); if (ans < 0) return null; return { p: { s: w.s, legs: w.legs, x: w.x, y: w.y }, ans, wrong: r.shuffle([0, 1, 2, 3, 4, 5, 6, 7].filter((d) => d % 2 === ans % 2 && d !== ans)) }; }

  /* ================= family: f father, m mother, s son, d daughter, b brother, z sister, h husband, w wife =================
     A path is read from the person asked about: "mb" is the mother's brother. */
  const MALE = 'fsbh', JOIN = { fs: 'b', ms: 'b', fd: 'z', md: 'z', bf: 'f', zf: 'f', mh: 'f', bm: 'm', zm: 'm', fw: 'm', sb: 's', db: 's', ws: 's', hs: 's', sz: 'd', dz: 'd', wd: 'd', hd: 'd', bb: 'b', zb: 'b', bz: 'z', zz: 'z' };
  const KIN = ['f', 'm', 's', 'd', 'b', 'z', 'ff', 'fm', 'mf', 'mm', 'ss', 'sd', 'ds', 'dd', 'fb', 'fz', 'mb', 'mz', 'bs', 'bd', 'zs', 'zd', 'hf', 'hm', 'wf', 'wm', 'dh', 'sw'];
  const shorten = (p) => { for (let go = true; go;) { go = false; for (let i = 0; i < p.length - 1; i++) { const j = JOIN[p.slice(i, i + 2)]; if (j) { p = p.slice(0, i) + j + p.slice(i + 2); go = true; break; } } } return p; };
  const LONGER = {}; Object.entries(JOIN).forEach(([a, b]) => (LONGER[b] = LONGER[b] || []).push(a));
  /* wrong choices, the most tempting first: the other side of the family, the way back, man for woman. The page takes the first three whose words differ in its language */
  const BACK = { f: 's', m: 's', s: 'f', d: 'f', b: 'b', z: 'b', ff: 'ss', fm: 'ss', mf: 'ds', mm: 'ds', ss: 'ff', sd: 'ff', ds: 'mf', dd: 'mf', fb: 'bs', fz: 'bs', mb: 'zs', mz: 'zs', bs: 'fb', bd: 'fb', zs: 'mb', zd: 'mb', hf: 'sw', hm: 'sw', wf: 'dh', wm: 'dh', dh: 'wf', sw: 'hf' };
  const SWAP = { f: 'm', m: 'f', s: 'd', d: 's', b: 'z', z: 'b', h: 'w', w: 'h' }, SIDE = { ff: 'mf', mf: 'ff', fm: 'mm', mm: 'fm', ss: 'ds', ds: 'ss', sd: 'dd', dd: 'sd', fb: 'mb', mb: 'fb', fz: 'mz', mz: 'fz', bs: 'zs', zs: 'bs', bd: 'zd', zd: 'bd' };
  /* words that some languages use for both: never two of these in one question */
  const CLASH = [['fb', 'mb', 'hf', 'wf'], ['fz', 'mz', 'hm', 'wm'], ['bs', 'zs', 'dh'], ['bd', 'zd', 'sw']], INLAW = ['hf', 'hm', 'wf', 'wm', 'dh', 'sw'], clash = (a, b) => (INLAW.includes(a) !== INLAW.includes(b)) && CLASH.some((g) => g.includes(a) && g.includes(b));
  function kinWrong(r, k) { const last = k[k.length - 1], sw = k.slice(0, -1) + SWAP[last], first = [SIDE[k], BACK[k], KIN.includes(sw) ? sw : null, k.length === 1 ? BACK[SWAP[k]] : null].filter(Boolean), rest = r.shuffle(KIN.filter((x) => MALE.includes(x[x.length - 1]) === MALE.includes(last))).concat(r.shuffle(KIN)); const out = []; [...r.shuffle(first), ...rest].forEach((x) => { if (x !== k && !out.includes(x) && !clash(x, k) && !out.some((y) => clash(x, y))) out.push(x); }); return out; }
  function family(r, lv, coded) {
    let k = r.pick(KIN.filter((x) => (lv === 0 ? 'fmsd'.includes(x) ? false : !INLAW.includes(x) : x.length > 1 || lv === 1))), path = k; const want = coded ? r.int(2, 3) : lv + 2;
    for (let i = 0; path.length < want && i < 20; i++) { const at = r.below(path.length), l = LONGER[path[at]]; if (l) path = path.slice(0, at) + r.pick(l) + path.slice(at + 1); }
    if (path.length !== want || shorten(path) !== k || /(.)\1\1/.test(path)) return null;
    /* nobody may stand in the chain twice under two letters (the father, and later the father again): father, mother, husband, wife are one person each */
    if (/wh|hw|[sd][fm]/.test(path)) return null; const met = Array.from({ length: path.length }, (x, i) => shorten(path.slice(0, i + 1))).filter((x) => /^[fmhw]+$/.test(x)); if (new Set(met).size < met.length) return null;
    const who = some(r, path.length + 1), sex = [null, ...[...path].map((c) => MALE.includes(c))], st = [];
    [...path].forEach((c, i) => { const a = who[i + 1], b = who[i]; let s = [c, a, b];
      if (!coded && lv > 0 && r.yes()) { const me = sex[i], m = me === null ? r.yes() : me; const inv = { f: m ? 's' : 'd', m: m ? 's' : 'd', s: m ? 'f' : 'm', d: m ? 'f' : 'm', b: m ? 'b' : 'z', z: m ? 'b' : 'z', h: 'w', w: 'h' }[c]; s = [inv, b, a]; if ((c === 'h' && me === true) || (c === 'w' && me === false)) return st.push([c, a, b]); }
      st.push(s); });
    /* is it certain whether each person on the way is a man or a woman? */
    const known = {}; st.forEach(([c, a, b]) => { known[a] = MALE.includes(c); if (c === 'h' || c === 'w') known[b] = c === 'w'; }); for (let i = 1; i < who.length; i++) if (known[who[i]] !== sex[i]) return null;
    for (let i = 1; i < path.length; i++) if ((path[i] === 'w' && sex[i] !== true) || (path[i] === 'h' && sex[i] !== false)) return null;        /* a wife's wife ... */
    const p = { st: coded ? st : lv === 0 ? st : r.shuffle(st), x: who[path.length], y: who[0], who, path };
    if (coded) { const used = [...new Set(path)], more = r.shuffle([...'fmsdbzhw'].filter((c) => !used.includes(c))), four = r.shuffle([...used, ...more].slice(0, 4)); p.sign = ['+', '−', '×', '÷'].map((s, i) => [s, four[i]]); p.line = [...path].reduce((l, c, i) => who[i + 1] + ' ' + p.sign.find((x) => x[1] === c)[0] + ' ' + (l || who[0]), ''); if (four.length < 4) return null; }
    return { p, ans: k, wrong: kinWrong(r, k), many: true };
  }

  /* ================= order and ranking ================= */
  const orders = {}; const perms = (n) => { if (!orders[n]) { const out = [], go = (l, rest) => { if (!rest.length) return out.push(l); rest.forEach((x, i) => go([...l, x], [...rest.slice(0, i), ...rest.slice(i + 1)])); }; go([], Array.from({ length: n }, (x, i) => i)); orders[n] = out; } return orders[n]; };
  function rowAll(r) { const a = r.int(7, 28), b = r.int(7, 28); return { p: { x: some(r, 1)[0], a, b }, ans: a + b - 1, wrong: r.shuffle([a + b, a + b + 1, a + b - 2, a + b + 2]) }; }
  function rowSide(r) { const n = r.int(25, 60), a = r.int(7, n - 9), b = n - a + 1; if (b < 7 || a === b) return null; return { p: { x: some(r, 1)[0], n, a }, ans: b, wrong: r.shuffle([b - 1, b + 1, b - 2, b + 2, b + 3]).filter((x) => x > 6) }; }
  function rowGap(r) { const n = r.int(32, 70), a = r.int(7, 25), b = r.int(7, 25), g = n - a - b; if (g < 4) return null; const [x, y] = some(r, 2); return { p: { x, y, n, a, b }, ans: g, wrong: r.shuffle([g + 1, g - 1, g + 2, g - 2]) }; }
  function rowSwap(r) { const a = r.int(7, 20), b = r.int(7, 20), c = r.int(a + 4, a + 18), n = c + b - 1; const [x, y] = some(r, 2); return { p: { x, y, a, b, c }, ans: n, wrong: r.shuffle([n + 1, n - 1, a + b - 1, a + c - 1, a + b + c, n + 2]) }; }
  const solveOrder = (n, st) => perms(n).filter((o) => st.every(([a, b]) => o.indexOf(a) < o.indexOf(b)));
  function heights(r, lv) {
    const n = 5, names = sorted(r, n), o = r.shuffle([0, 1, 2, 3, 4]), ask = r.pick(lv === 1 ? [0, n - 1] : [2, 2, 0, n - 1]), pairs = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (j - i < 3) pairs.push([o[i], o[j]]);
    const st = []; for (const s of r.shuffle(pairs)) { if (new Set(solveOrder(n, st).map((x) => x[ask])).size === 1) break; st.push(s); }
    for (let i = st.length - 1; i >= 0; i--) { const less = st.filter((x, k) => k !== i); if (new Set(solveOrder(n, less).map((x) => x[ask])).size === 1) st.splice(i, 1); }
    const all = solveOrder(n, st), said = new Set(st.flat()); if (new Set(all.map((x) => x[ask])).size !== 1 || said.size < n || st.length < (lv === 1 ? 3 : 4)) return null;
    return { p: { names, st: r.shuffle(st).map(([a, b]) => (r.yes(3) ? [names[b], names[a], 1] : [names[a], names[b], 0])), ask, o: o.map((i) => names[i]), one: all.length === 1 ? 1 : 0 }, ans: names[o[ask]], wrong: r.shuffle(names.filter((x, i) => i !== o[ask])) };
  }

  /* ================= seating in a row ================= */
  const HOLDS = { L: (o, a) => o[0] === a, R: (o, a) => o[o.length - 1] === a, M: (o, a) => o[(o.length - 1) / 2] === a, E: (o, a) => o[0] !== a && o[o.length - 1] !== a, N: (o, a, b) => Math.abs(o.indexOf(a) - o.indexOf(b)) === 1, l: (o, a, b) => o.indexOf(a) + 1 === o.indexOf(b), r: (o, a, b) => o.indexOf(a) - 1 === o.indexOf(b), B: (o, a, b, n) => Math.abs(o.indexOf(a) - o.indexOf(b)) === n + 1, S: (o, a, b) => o.indexOf(a) < o.indexOf(b) };
  const solveSeats = (names, st, limit) => { const out = []; for (const x of perms(names.length)) { const o = x.map((i) => names[i]); if (st.every(([c, a, b, n]) => HOLDS[c](o, a, b, n))) { out.push(o); if (limit && out.length >= limit) break; } } return out; };
  function seats(r, lv) {
    const n = lv === 2 ? 6 : 5, names = sorted(r, n), o = r.shuffle(names), pool = [];
    if (lv < 2) { pool.push(['L', o[0]], ['R', o[n - 1]]); if (n % 2) pool.push(['M', o[(n - 1) / 2]]); } else pool.push(r.yes() ? ['L', o[0]] : ['R', o[n - 1]]);
    for (let i = 0; i < n; i++) { if (lv && i && i < n - 1) pool.push(['E', o[i]]); for (let j = i + 1; j < n; j++) { const [a, b] = r.yes() ? [o[i], o[j]] : [o[j], o[i]]; if (j === i + 1) { pool.push(lv === 0 || r.yes() ? (a === o[i] ? ['l', a, b] : ['r', a, b]) : ['N', a, b]); } else if (j - i < 5 && r.yes()) pool.push(['B', a, b, j - i - 1]); else if (lv) pool.push(['S', o[i], o[j]]); } }
    let st = [], left = solveSeats(names, []); for (const c of r.shuffle(pool)) { const now = left.filter((x) => HOLDS[c[0]](x, c[1], c[2], c[3])); if (now.length < left.length) { st.push(c); left = now; } if (left.length === 1) break; } if (left.length !== 1) return null;
    for (let i = st.length - 1; i >= 0; i--) { const less = st.filter((x, k) => k !== i); if (solveSeats(names, less, 2).length === 1) st = less; }
    if (st.length < 3 || st.length > (lv === 2 ? 6 : 5) || new Set(st.flatMap((c) => [c[1], c[2]])).size < n) return null; if (lv === 0 && !st.some((c) => 'LRM'.includes(c[0]))) return null;
    const asks = []; if (n % 2 && !st.some((c) => c[0] === 'M')) asks.push(['M', null, o[(n - 1) / 2]]); if (!st.some((c) => c[0] === 'L')) asks.push(['L', null, o[0]]); if (!st.some((c) => c[0] === 'R')) asks.push(['R', null, o[n - 1]]);
    for (let i = 0; i < n - 1; i++) if (!st.some((c) => 'lrN'.includes(c[0]) && c.includes(o[i]) && c.includes(o[i + 1]))) asks.push(['l', o[i + 1], o[i]], ['r', o[i], o[i + 1]]); if (!asks.length) return null;
    const [q, about, ans] = r.pick(asks); return { p: { names, st: r.shuffle(st), q, about, o }, ans, wrong: r.shuffle(names.filter((x) => x !== ans && x !== about)) };
  }

  /* ================= odd one out ================= */
  const sq = (n) => whole(Math.sqrt(n)), cube = (n) => Math.round(Math.cbrt(n)) ** 3 === n, digits = (n) => [...String(n)].map(Number);
  /* what three of four numbers may have in common: if any of these points to another number than ours, the question goes */
  const FEATURES = [sq, cube, prime, ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((d) => (n) => n % d === 0), (n) => sq(n + 1), (n) => sq(n - 1), (n) => String(n).length, (n) => n % 10, (n) => sum(digits(n)), (n) => sum(digits(n)) % 2, (n) => digits(n).reverse().join('') === String(n), (n) => n > 100, (n) => digits(n).reduce((a, b) => a * b, 1), (n) => sum(digits(n)) % 3, (n) => { const l = digits(n); return l.length === 2 ? l[1] - l[0] : null; }];
  const lonely = (l) => { const c = l.map((x) => l.filter((y) => y === x).length); return c.filter((x) => x === 1).length === 1 && c.filter((x) => x === 3).length === 3 ? c.indexOf(1) : -1; };
  function oddNumber(r, lv) {
    const how = r.pick(lv === 0 ? ['mul', 'mul', 'sq', 'pr'] : ['cu', 'sq', 'pr', 'mul']); let good, bad, d;
    if (how === 'mul') { d = lv ? r.pick([7, 8, 9, 11, 13]) : r.pick([3, 4, 5, 6, 7]); good = r.some(Array.from({ length: 14 }, (x, i) => (i + 2) * d), 3); bad = r.pick(good) + r.pick([1, 2, -1, -2, 3]); if (bad % d === 0) return null; }
    if (how === 'sq') { good = r.some([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((x) => x * x), 3); bad = r.pick(good) + r.pick([2, -2, 4, 6, -4]); }
    if (how === 'cu') { good = r.some([8, 27, 64, 125, 216, 343, 512, 729], 3); bad = r.pick([9, 16, 36, 81, 100, 121, 144, 196, 225, 324, 400, 484]); }
    if (how === 'pr') { good = r.some(PRIMES.slice(4, 24), 3); bad = r.pick([21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91]); }
    const set = [bad, ...good], test = { mul: (n) => n % d === 0, sq, cu: cube, pr: prime }[how]; if (new Set(set).size < 4 || test(bad) || !good.every(test)) return null;
    for (const f of FEATURES) { const i = lonely(set.map(f)); if (i > 0) return null; } return { p: { how, d, good }, ans: bad, wrong: good, exact: true };
  }
  const run = (from, st) => { let s = from; const out = [from]; st.forEach((x) => out.push((s += x))); return out; };
  function oddLetters(r, lv) {
    const st = lv === 1 ? [r.int(1, 4), r.int(1, 4)] : r.pick([[r.int(1, 4), r.int(1, 4), r.int(1, 4)], [r.int(2, 5), -r.int(1, 2), r.int(2, 5)]]), i = r.below(st.length), off = st.slice(); off[i] += r.pick([1, -1, 2]); if (!off[i]) return null;
    const reach = (s) => Math.max(...run(0, s)), room = r.shuffle(Array.from({ length: 26 - Math.max(reach(st), reach(off)) }, (x, k) => k + 1)).filter((k) => k + Math.min(...run(0, st), ...run(0, off)) > 0).slice(0, 4); if (room.length < 4) return null;
    const w = (from, s) => run(from, s).map(letter).join(''), bad = w(room[0], off), good = room.slice(1).map((k) => w(k, st)), set = [bad, ...good]; if (new Set(set).size < 4) return null;
    const vowel = (c) => 'AEIOU'.includes(c), F = [(x) => vowel(x[0]), (x) => vowel(x[x.length - 1]), (x) => [...x].filter(vowel).length, (x) => [...x].some(vowel), (x) => new Set(x).size, (x) => x.length, (x) => place(x[0]) % 2, (x) => place(x[0]) < 14]; for (const f of F) { const k = lonely(set.map(f)); if (k > 0) return null; }
    return { p: { how: 'let', st }, ans: bad, wrong: good, exact: true };
  }
  const PAIRS = [['n²', (n) => n * n], ['n² + 1', (n) => n * n + 1], ['n² − 1', (n) => n * n - 1], ['n³', (n) => n ** 3], ['n² + n', (n) => n * n + n], ['3 × n', (n) => 3 * n], ['4 × n', (n) => 4 * n], ['2 × n + 1', (n) => 2 * n + 1], ['3 × n + 2', (n) => 3 * n + 2], ['5 × n', (n) => 5 * n], ['2 × n − 1', (n) => 2 * n - 1], ['7 × n', (n) => 7 * n], ['n³ + 1', (n) => n ** 3 + 1]];
  function oddPair(r) {
    const [name, f] = r.pick(PAIRS), ns = r.some([3, 4, 5, 6, 7, 8, 9, 11, 12], 4), bad = [ns[0], f(ns[0]) + r.pick([1, 2, -1, -2, 3, 4])], good = ns.slice(1).map((n) => [n, f(n)]), all = [bad, ...good]; if (bad[1] < 2) return null;
    /* no other rule may join another three of the pairs, and nothing simple may set a good pair apart */
    for (const [, g] of PAIRS) { const i = lonely(all.map(([n, m]) => g(n) === m)); if (i > 0) return null; } for (const g of [([n, m]) => m % n === 0, ([n]) => n % 2, ([, m]) => m % 2, ([n, m]) => (n + m) % 2, ([n]) => prime(n), ([, m]) => prime(m), ([, m]) => sq(m)]) { const i = lonely(all.map(g)); if (i > 0) return null; }
    const t = ([n, m]) => n + ' : ' + m; return { p: { how: 'pair', name, good }, ans: t(bad), wrong: good.map(t), exact: true };
  }

  /* ================= clocks and calendars ================= */
  const hands = (h, m) => { const a = Math.abs(30 * (h % 12) + m / 2 - 6 * m); return Math.min(a, 360 - a); };
  function angle(r, lv) { const h = r.int(1, 12), m = lv === 0 ? r.pick([0, 0, 30]) : lv === 1 ? r.int(1, 5) * 10 : r.int(1, 11) * 5 + r.pick([0, 0, 1, -1]), a = hands(h, m); if (a < 5 || a > 178) return null; const lazy = Math.abs(30 * (h % 12) - 6 * m), z = Math.min(lazy, 360 - lazy); return { p: { h, m }, ans: a, wrong: r.shuffle([z, 360 - a, a + 5, a + 10, a - 5, a + 30, a - 30, a + 15]).filter((x) => x > 0 && x <= 360 && x !== 0) }; }
  function weekday(r, lv, ago) { const d = r.below(7), n = lv === 0 ? r.int(9, 34) : r.int(36, 200); if (n % 7 === 0) return null; const ans = (((d + (ago ? -n : n)) % 7) + 7) % 7, back = (((d + (ago ? n : -n)) % 7) + 7) % 7; return { p: { d, n }, ans, wrong: [(ans + 1) % 7, (ans + 6) % 7, back, (ans + 2) % 7, (ans + 5) % 7] }; }
  /* days since 1 March 0000, counted without the computer's calendar; day 0 of the week is Sunday */
  const dayNo = (y, m, d) => { const a = m < 3 ? 1 : 0, Y = y - a, M = m + 12 * a - 3; return d + Math.floor((153 * M + 2) / 5) + 365 * Y + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400); }, dow = (y, m, d) => (dayNo(y, m, d) + 2) % 7, leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0, mdays = (y, m) => [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  function dates(r) { const y = r.int(2024, 2034), m1 = r.int(1, 9), d1 = r.pick([1, 1, 5, 10, 15]), m2 = r.int(m1 + 1, Math.min(12, m1 + 4)), d2 = r.int(1, 28), n = dayNo(y, m2, d2) - dayNo(y, m1, d1); if (n % 7 === 0) return null; const ans = dow(y, m2, d2); return { p: { y, m1, d1, m2, d2, w: dow(y, m1, d1), n }, ans, wrong: r.shuffle([1, 6, 2]).map((x) => (ans + x) % 7) }; }
  function leapYear(r) { const good = r.pick([r.int(480, 520) * 4, 2000, 2400, 1600]), bad = [r.pick([1700, 1800, 1900, 2100, 2200, 2300]), ...r.some([1998, 2002, 2006, 2010, 2014, 2018, 2022, 2026, 2030, 2034, 1994, 2001, 2015, 2027, 2033], 2)]; if (!leap(good) || bad.some(leap)) return null; return { p: {}, ans: good, wrong: bad, exact: true }; }
  function mirror(r, lv) { const h = r.int(1, 10), m = r.int(1, 11) * 5 + (lv > 1 ? r.int(1, 4) : 0), now = (h % 12) * 60 + m, t = (720 - now) % 720; const T = (x) => { x = ((x % 720) + 720) % 720; return (Math.floor(x / 60) || 12) + ':' + String(x % 60).padStart(2, '0'); }; if (t === now) return null; return { p: { t: T(now), h, m }, ans: T(t), wrong: r.shuffle([T(t + 60), T(t - 60), T(now + 360), T(t + 30), T(now)]) }; }

  /* ================= ages ================= */
  const okAge = (...l) => l.every((x) => whole(x) && x > 0 && x < 90);
  function ageOlder(r) { const [x, y] = some(r, 2), b = r.int(5, 40), d = r.int(2, 24), a = b + d; return { p: { x, y, d, s: a + b }, ans: a, wrong: r.shuffle([b, a + d, (a + b) - d, a + 2, a - 2, a + 1]) }; }
  const pairRatio = (r, hi) => { const a = r.int(2, hi), b = r.int(2, hi); return a === b || gcd(a, b) > 1 ? null : [a, b]; };
  function ageRatio(r) { const q = pairRatio(r, 9); if (!q) return null; const [x, y] = some(r, 2), u = r.int(2, 9), [a, b] = q, A = a * u, B = b * u; if (!okAge(A, B) || Math.min(A, B) < 5 || Math.max(A, B) > 70) return null; return { p: { x, y, a, b, s: A + B }, ans: A, wrong: r.shuffle([B, (A + B) / 2, A + u, A - u, A + a]) }; }
  function ageTimes(r) { const k = r.int(3, 7), m = r.int(2, k - 1), n = r.int(3, 25), x = (n * (m - 1)) / (k - m); if (!okAge(x, k * x) || x < 3 || (k - 1) * x < 20 || (k - 1) * x > 40 || k * x > 62) return null; return { p: { k, m, n }, ans: x, wrong: r.shuffle([x + n, x + 2, x - 1, x * m, x + 1, x + 4]) }; }
  function ageAgo(r) { const k = r.int(3, 8), y = r.int(3, 14), n = r.int(3, 15); if ((k - 1) * y < 20 || (k - 1) * y > 40 || k * y + n > 75) return null; const f = k * y + n; return { p: { k, n, s: (k + 1) * y + 2 * n }, ans: f, wrong: r.shuffle([k * y, y + n, f + n, f - 2, f + 2, f + 5]) }; }
  function ageThen(r) { const q = pairRatio(r, 9); if (!q) return null; const [a, b] = q, u = r.int(2, 8), n = r.int(3, 15), A = a * u, B = b * u, g = gcd(A + n, B + n), c = (A + n) / g, d = (B + n) / g; if (g < 2 || c > 12 || d > 12 || Math.max(A, B) > 65 || Math.min(A, B) < 5) return null; const [x, y] = some(r, 2); return { p: { x, y, a, b, c, d, n }, ans: A, wrong: r.shuffle([B, A + n, A + a, A - a, c * u, A + 2]) }; }
  function ageDiff(r) { const k = r.int(2, 4), y = r.int(3, 15), n = r.int(3, 14), d = (k - 1) * y, a = k * y + n; if (d < 4 || a > 70) return null; const [x, z] = some(r, 2); return { p: { x, y: z, d, n, k }, ans: a, wrong: r.shuffle([y + n, k * y, a + n, a - 2, a + 2, d + n]) }; }

  /* ================= ratio and average ================= */
  function average(r) { const n = r.int(4, 5), l = Array.from({ length: n }, () => r.int(6, 60)), s = sum(l), a = s / n; if (!whole(a) || new Set(l).size < n) return null; const mid = l.slice().sort((x, y) => x - y)[Math.floor(n / 2)]; return { p: { l }, ans: a, wrong: r.shuffle([mid, a + 1, a - 1, Math.round(s / (n - 1)), (Math.min(...l) + Math.max(...l)) / 2, a + 2]).filter(whole) }; }
  function takeAway(r) { const n = r.int(5, 10), a = r.int(15, 50), b = a + r.pick([-4, -3, -2, -1, 1, 2, 3]), x = n * a - (n - 1) * b; if (x < 5 || x === a || x > 95) return null; return { p: { n, a, b }, ans: x, wrong: r.shuffle([b, a, n * Math.abs(a - b), x + 2, x - 2, a + Math.abs(a - b), x + n]) }; }
  function teacher(r, lv) { const n = lv === 2 ? r.int(18, 44) : r.pick([14, 19, 24, 29, 34]), a = r.int(9, 16), up = lv === 2 && n % 2 ? r.pick([0.5, 1]) : 1, b = a + up, x = (n + 1) * b - n * a; if (!whole(x) || x < 25 || x > 60) return null; return { p: { n, a, b }, ans: x, wrong: r.shuffle([x - 1, x - a, x + 1, n + 1, x + a, x + 5, x - 5]).filter((w) => w > 20) }; }
  function shareMoney(r) { const q = pairRatio(r, 7); if (!q) return null; const [a, b] = q, u = r.pick([20, 50, 60, 75, 80, 100, 120, 150, 200, 250, 300, 400, 500]), [x, y] = some(r, 2), n = (a + b) * u; return { p: { x, y, a, b, n }, ans: a * u, wrong: r.shuffle([b * u, n / 2, u, a * u + u, Math.round(n / a)]).filter(whole) }; }
  const low = (l) => { const g = l.reduce(gcd); return l.map((x) => x / g); };
  function threeRatio(r) { const p = pairRatio(r, 7), q = pairRatio(r, 7); if (!p || !q || p[1] === q[0]) return null; const [a, b] = p, [c, d] = q, T = (l) => low(l).join(' : '), ans = T([a * c, b * c, b * d]); return { p: { a, b, c, d }, ans, wrong: r.shuffle([T([a, b + c, d]), T([a * d, b * d, b * c]), T([a, b, d]), T([a * c, b * d, b * c]), T([a, c, d])]) }; }
  function mixture(r) { const a = r.int(2, 7), b = r.int(1, a - 1), u = r.int(3, 12); if (gcd(a, b) > 1) return null; const c = r.int(1, 6), d = r.int(1, 7), milk = a * u, water = b * u, w2 = (milk * d) / c, x = w2 - water; if (gcd(c, d) > 1 || !whole(w2) || x < 2 || x > 80 || d * a <= b * c) return null; return { p: { n: milk + water, a, b, c, d }, ans: x, wrong: r.shuffle([w2, water, x + u, x + 2, x - 1, x + 5]) }; }

  /* ================= percent, profit and loss ================= */
  function percentOf(r) { const p = r.pick([5, 10, 12, 15, 20, 25, 30, 35, 40, 45, 60, 75, 80]), n = r.int(4, 60) * 20, a = (p * n) / 100; if (!whole(a) || a < 5 || n === 100) return null; return { p: { p, n }, ans: a, wrong: r.shuffle([n - a, a * 10, a + p, a / 2, a * 2, a + 10, a - 5]).filter(whole) }; }
  function gain(r) { const c = r.int(4, 60) * 20, p = r.pick([5, 10, 12, 15, 20, 25, 30, 35, 40, 50]), up = r.yes(3) ? -1 : 1, d = (c * p) / 100, s = c + up * d; if (!whole(s)) return null; const other = Math.round((d / s) * 100); return { p: { c, s, d }, ans: up * p, wrong: r.shuffle([up * other, -up * p, up * (p + 5), up * (p + 10), p > 5 ? up * (p - 5) : up * (p + 3)]) }; }
  function discount(r) { const n = r.int(5, 80) * 50, p = r.pick([5, 10, 12, 15, 20, 25, 30, 40]), a = (n * (100 - p)) / 100; if (!whole(a)) return null; return { p: { n, p }, ans: a, wrong: r.shuffle([n - a, n - p, a + (n * p) / 200, (n * (100 - p - 5)) / 100, (n * (100 - p + 5)) / 100]).filter((x) => whole(x) && x > 0 && x < n) }; }
  function costPrice(r) { const c = r.int(3, 60) * 20, p = r.pick([5, 10, 15, 20, 25, 30, 40, 50]), s = (c * (100 + p)) / 100; if (!whole(s)) return null; return { p: { s, p }, ans: c, wrong: r.shuffle([(s * (100 - p)) / 100, s - p, c + 20, c - 20, c + 10, Math.round((s * (100 - p)) / 100)]).filter((x) => whole(x) && x < s && x > 0) }; }
  const after = (p, q) => p - q - (p * q) / 100;
  function upDown(r) { const p = r.int(1, 6) * 10, q = r.yes() ? p : r.int(1, 5) * 10, a = after(p, q); if (!whole(a)) return null; return { p: { p, q }, ans: a, wrong: r.shuffle([p - q, -a, a + 5, a - 5, a + 2, -(p - q)]) }; }
  function twoOff(r) { const p = r.int(1, 8) * 5, q = r.int(1, 6) * 5, a = p + q - (p * q) / 100; if (!whole(a) || p === q) return null; return { p: { p, q }, ans: a, wrong: r.shuffle([p + q, a - 1, a + 1, (p + q) / 2, a - 2, a + 2, a + 5]).filter(whole) }; }
  function markUp(r) { const p = r.int(4, 16) * 5, q = r.int(1, 8) * 5, a = after(p, q); if (!whole(a) || !a || q >= p) return null; return { p: { p, q }, ans: a, wrong: r.shuffle([p - q, -a, a + 5, a - 5, a + 2, p]).filter((x) => x) }; }
  function passMark(r) { const f = r.int(4, 20) * 50, p = r.pick([30, 33, 35, 36, 40, 45, 50]), need = (f * p) / 100; if (!whole(need)) return null; const b = r.int(5, 40), a = need - b; if (a < 20) return null; return { p: { p, a, b }, ans: f, wrong: r.shuffle([f + 50, f - 50, f + 100, need, f - 100, f + 25]).filter((x) => x > need || x === need) }; }

  /* ================= time and work ================= */
  function together(r, lv) { const x = r.int(4, 40), y = r.int(x + 1, 60), t = (x * y) / (x + y); if (lv === 2 ? !half(t) || whole(t) : !whole(t)) return null; const [a, b] = some(r, 2); return { p: { a, b, x, y }, ans: t, wrong: r.shuffle([(x + y) / 2, y - x, t + 1, t + 2, t - 1, x + y]).filter((w) => half(w) && w > 0) }; }
  function alone(r) { const x = r.int(5, 40), t = r.int(3, x - 1), y = (x * t) / (x - t); if (!whole(y) || y > 90 || y === x) return null; const [a, b] = some(r, 2); return { p: { a, b, x, t }, ans: y, wrong: r.shuffle([x - t, x + t, y + 2, y - 2, y + 5, 2 * t]) }; }
  function workers(r) { const m = r.int(4, 30), d = r.int(4, 30), n = r.int(3, 40), a = (m * d) / n; if (!whole(a) || a < 2 || a > 60 || n === m) return null; return { p: { m, d, n }, ans: a, wrong: r.shuffle([Math.round((d * n) / m), a + 2, a - 1, a + 3, d + m - n, a + 5]).filter((x) => x > 0) }; }
  function pipes(r) { const x = r.int(2, 15), y = r.int(x + 1, 40), t = (x * y) / (y - x); if (!whole(t) || t > 60) return null; return { p: { x, y }, ans: t, wrong: r.shuffle([y - x, Math.round((x * y) / (x + y)), t + 2, t - 2, x + y, t + 4]) }; }
  function leaves(r) { const x = r.int(5, 30), y = r.int(6, 40), n = r.int(2, 9), rest = y - n - (n * y) / x; if (!whole(rest) || rest < 2 || x === y) return null; const [a, b] = some(r, 2); return { p: { a, b, x, y, n }, ans: rest, wrong: r.shuffle([y - n, rest + n, rest + 1, rest + 2, rest - 1, x - n]) }; }

  /* ================= trains and speed ================= */
  const MS = 5 / 18, ms = (v) => (v * 5) / 18;
  function speed(r) { const t = r.int(2, 9), v = r.int(6, 24) * 5; return { p: { d: v * t, t }, ans: v, wrong: r.shuffle([v + 5, v - 5, v + 10, v - 10, v + 15]) }; }
  function howFar(r) { const v = r.int(8, 24) * 5, t = r.pick([2, 3, 4, 5, 6, 1.5, 2.5, 3.5]), d = v * t; if (!whole(d)) return null; return { p: { v, t }, ans: d, wrong: r.shuffle([d + v, d - v / 2, d + 20, d - 10, v * Math.floor(t), v * Math.ceil(t), d + 10]).filter((x) => whole(x) && x > 0) }; }
  function perSecond(r) { const v = r.int(2, 16) * 9, a = ms(v); return { p: { v }, ans: a, wrong: r.shuffle([a * 2, a + 5, a - 5, a + 10, a + 2, a + 3]) }; }
  function pole(r) { const v = r.int(2, 7) * 18, t = r.int(5, 20), l = ms(v) * t; if (l < 90 || l > 400) return null; return { p: { l, v }, ans: t, wrong: r.shuffle([Math.round(l / v), t + 2, t - 2, t + 3, t + 5, t * 2]) }; }
  function bridge(r) { const v = r.int(2, 7) * 18, t = r.int(12, 40), all = ms(v) * t, l = r.int(10, 40) * 10, b = all - l; if (b < 80 || b > 800 || b % 5) return null; return { p: { l, b, v }, ans: t, wrong: r.shuffle([Math.round(b / ms(v)), Math.round(l / ms(v)), t + 3, t - 3, t + 5, t + 6]) }; }
  function passing(r) { const s = r.int(4, 9) * 18, v = r.int(s / 4 + 3, s / 2 - 1) * 2, w = s - v; if (w < 24 || v === w) return null; const t = r.int(5, 18), all = ms(s) * t, a = r.int(10, 30) * 10, b = all - a; if (b < 90 || b > 350 || b % 5) return null; return { p: { a, b, v, w }, ans: t, wrong: r.shuffle([Math.round(all / ms(Math.abs(v - w))), t + 2, t - 2, t + 3, t + 4, t - 1]).filter((x) => x < 400) }; }
  function overtake(r) { const s = r.int(1, 3) * 18, w = r.int(15, 40) * 2, v = w + s; if (v > 130) return null; const t = r.int(12, 60), all = ms(s) * t, a = r.int(10, 30) * 10, b = all - a; if (b < 90 || b > 350 || b % 5) return null; return { p: { a, b, v, w }, ans: t, wrong: r.shuffle([Math.round(all / ms(v + w)), t + 4, t - 4, t + 6, t + 9]) }; }
  function bothWays(r) { const v = r.int(4, 24) * 5, w = r.int(4, 24) * 5, a = (2 * v * w) / (v + w); if (!whole(a) || v === w) return null; return { p: { v, w }, ans: a, wrong: r.shuffle([(v + w) / 2, a + 2, a - 2, a + 5, a - 4, (v + w) / 2 + 2]).filter((x) => half(x)) }; }

  /* kind: [topic, levels, maker] */
  const KINDS = {
    ser: ['ser', [0, 1, 2], series],
    cod: ['cod', [0, 1, 2], coding], cad: ['cod', [1, 2], adding],
    dfa: ['dir', [0], facing], ddi: ['dir', [0, 1, 2], distance], dwh: ['dir', [1, 2], whereto],
    rel: ['rel', [0, 1, 2], family], rec: ['rel', [2], (r, lv) => family(r, lv, true)],
    oal: ['ord', [0], rowAll], osi: ['ord', [0], rowSide], oga: ['ord', [1], rowGap], osw: ['ord', [2], rowSwap], ohe: ['ord', [1, 2], heights],
    sea: ['sea', [0, 1, 2], seats],
    odn: ['odd', [0, 1], oddNumber], odl: ['odd', [1, 2], oddLetters], odp: ['odd', [2], oddPair],
    can: ['clk', [0, 1, 2], angle], cda: ['clk', [0, 1], weekday], cdb: ['clk', [1], (r, lv) => weekday(r, lv, true)], cdt: ['clk', [2], dates], cle: ['clk', [0], leapYear], cmi: ['clk', [1, 2], mirror],
    aol: ['age', [0], ageOlder], ara: ['age', [0], ageRatio], ati: ['age', [1], ageTimes], adi: ['age', [1], ageDiff], aag: ['age', [2], ageAgo], ath: ['age', [2], ageThen],
    vav: ['avg', [0], average], vsh: ['avg', [0], shareMoney], vta: ['avg', [1], takeAway], vte: ['avg', [1, 2], teacher], vth: ['avg', [1], threeRatio], vmi: ['avg', [2], mixture],
    pof: ['pct', [0], percentOf], pga: ['pct', [0], gain], pdi: ['pct', [0], discount], pco: ['pct', [1], costPrice], pup: ['pct', [1], upDown], ptw: ['pct', [2], twoOff], pma: ['pct', [2], markUp], ppa: ['pct', [2], passMark],
    wto: ['wrk', [0, 2], together], wwo: ['wrk', [0], workers], wal: ['wrk', [1], alone], wpi: ['wrk', [1], pipes], wle: ['wrk', [2], leaves],
    ssp: ['spd', [0], speed], sfa: ['spd', [0], howFar], sse: ['spd', [0], perSecond], spo: ['spd', [1], pole], sbr: ['spd', [1], bridge], spa: ['spd', [2], passing], sov: ['spd', [2], overtake], sbo: ['spd', [2], bothWays]
  };
  const REASONING = ['ser', 'cod', 'dir', 'rel', 'ord', 'sea', 'odd', 'clk'], NUMBERS = ['age', 'avg', 'pct', 'wrk', 'spd'], TOPICS = [...REASONING, ...NUMBERS];
  const kindsOf = (topic, lv) => Object.keys(KINDS).filter((k) => KINDS[k][0] === topic && KINDS[k][1].includes(lv));

  /* one question; the three wrong choices come from typical slips, near numbers fill up */
  /* made-up letters may spell something ugly by chance: then another question is made */
  const UGLY = /ASS|SEX|CUM|FAG|JAP|KKK|HOMO|BHOS|TITS|PISS|SHIT|FUCK|DICK|COCK|CUNT|SLUT|RAPE|NAZI|GAND|CHUT|LUND/;
  function make(k, lv, seed) {
    const [t, , f] = KINDS[k], r = Rng(mix(seed, 77));
    for (let i = 0; i < 4000; i++) {
      const g = f(r, lv); if (!g) continue; const num = typeof g.ans === 'number', out = [];
      const signed = k === 'pga' || k === 'pup' || k === 'pma', fine = (x) => x !== undefined && x !== null && x === x && x !== g.ans && !out.includes(x) && (typeof x !== 'number' || ((signed || x > 0 || ['dfa', 'dwh', 'cda', 'cdb', 'cdt'].includes(k)) && (whole(x) || half(x)) && (!whole(g.ans) || whole(x) || k === 'can')));
      for (const x of g.wrong) if (fine(x) && (g.many || out.length < 3)) out.push(x);
      if (num && !g.exact) for (let j = 1; out.length < 3 && j < 40; j++) { const x = g.ans + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * (g.ans > 200 ? 10 : 1); if (fine(x)) out.push(x); }
      if (out.length < 3 || ((k === 'cod' || k === 'odl') && UGLY.test([g.ans, ...out, g.p.b].join(' ')))) continue; const at = r.below(4), q = { k, t, lv, p: g.p, r: at, seed };
      if (g.many) { q.ans = g.ans; q.wrong = out; } else { q.o = out.slice(0, 3); q.o.splice(at, 0, g.ans); } return q;
    }
    return null;
  }

  /* a whole paper: topics take turns, the kinds of a topic too, and no question comes twice */
  function paper(seed, count, topics, lv) {
    const r = Rng(mix(seed, 5)), order = r.shuffle(topics), pools = {}; order.forEach((t) => { pools[t] = r.shuffle(kindsOf(t, lv)); }); const out = [], seen = new Set();
    for (let i = 0; i < count; i++) { const t = order[i % order.length], pool = pools[t], k = pool[Math.floor(i / order.length) % pool.length]; for (let j = 0; j < 60; j++) { const q = make(k, lv, mix(seed, i * 64 + j + 100)); const key = k + JSON.stringify(q.p) + (t === 'odd' || k === 'cle' ? q.o : ''); if (seen.has(key) && j < 59) continue; seen.add(key); out.push(q); break; } }
    return out;
  }

  root.RSN = { VERSION, Rng, mix, KINDS, KIN, TOPICS, REASONING, NUMBERS, kindsOf, make, paper, encode, place, letter, hands, mdays, dayNo, after, nextOnes, codesOf, solveSeats, eight, DX, DY, MALE };
})(typeof window === 'undefined' ? globalThis : window);
