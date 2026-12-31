/* The sums of the Fraction Calculator (no page, no words): window.FRC. Every number is an exact fraction [top, bottom] of BigInt, bottom > 0.
   A line of the working is a list of pieces: '+' '−' '×' '÷' '(' ')' '<' '>' '=' and numbers:
     { k: 'int', neg, w }  { k: 'frac', neg, n, d }  { k: 'mix', neg, w, n, d }  { k: 'dec', neg, i, f, r } (r = the digits that repeat)
     { k: 'big', neg, top: [pieces], bot: [pieces] } (sums above and below the line)  { k: 'cut', neg, n, d, n2, d2 } (crossed out, the new numbers beside it)  { k: 'x' }
   A step is { k: key of its sentence, v: what goes into the sentence, lines: [{ eq: [list, list ...], go }] }; go = the line goes on from the line above ("= ..."). */
(function (root) {
  'use strict';
  const DIGITS = 40, MANY = 6, SHOW = 12, abs = (a) => (a < 0n ? -a : a);
  const gcd = (a, b) => { a = abs(a); b = abs(b); while (b) { const r = a % b; a = b; b = r; } return a; }, lcm = (a, b) => (a / gcd(a, b)) * b;
  const low = ([n, d]) => { const g = gcd(n, d) || 1n; return [n / g, d / g]; }, ten = (k) => 10n ** BigInt(k);
  const cmp = (a, b) => { const x = a[0] * b[1], y = b[0] * a[1]; return x < y ? -1 : x > y ? 1 : 0; };
  const add = (a, b) => low([a[0] * b[1] + b[0] * a[1], a[1] * b[1]]), mul = (a, b) => low([a[0] * b[0], a[1] * b[1]]), over = (a, b) => { const s = b[0] < 0n ? -1n : 1n; return low([a[0] * b[1] * s, a[1] * b[0] * s]); };

  /* ---- numbers as they are written ---- */
  const INT = (w, neg) => ({ k: 'int', neg: !!neg && w !== 0n, w }), FR = (n, d, neg) => ({ k: 'frac', neg: !!neg, n, d }), MIX = (w, n, d, neg) => ({ k: 'mix', neg: !!neg, w, n, d });
  /* a fraction, or a whole number where nothing stands below the line but 1 */
  const atom = (n, d, neg) => { if (n < 0n) { n = -n; neg = !neg; } return d === 1n ? INT(n, neg) : FR(n, d, neg && n !== 0n); };
  const mixed = ([n, d]) => { const neg = n < 0n, a = abs(n), w = a / d, r = a % d; return r === 0n ? INT(w, neg) : w === 0n ? FR(r, d, neg) : MIX(w, r, d, neg); };
  const decRaw = (a) => { const all = BigInt(a.i + a.f + a.r), base = BigInt(a.i + a.f); return a.r ? [all - base, (ten(a.r.length) - 1n) * ten(a.f.length)] : [base, ten(a.f.length)]; };
  /* top and bottom without the sign, not simplified */
  const parts = (a) => (a.k === 'int' ? [a.w, 1n] : a.k === 'mix' ? [a.w * a.d + a.n, a.d] : a.k === 'dec' ? decRaw(a) : [a.n, a.d]);
  const value = (a) => { const [n, d] = parts(a); return low([a.neg ? -n : n, d]); };

  /* ---- as plain text: 2 1/3, 0.1(6), (7 × 5)/(3 × 4) ---- */
  const one = (a) => { const s = a.neg ? '−' : ''; if (a.k === 'x') return 'x'; if (a.k === 'int') return s + a.w; if (a.k === 'frac') return s + a.n + '/' + a.d; if (a.k === 'cut') return s + a.n2 + '/' + a.d2; if (a.k === 'mix') return s + a.w + ' ' + a.n + '/' + a.d;
    if (a.k === 'dec') return s + a.i + (a.f || a.r ? '.' + a.f : '') + (a.r ? '(' + a.r + ')' : ''); const side = (l) => (l.length > 1 ? '(' + text(l) + ')' : text(l)); return s + side(a.top) + '/' + side(a.bot); };
  const text = (list) => list.map((p) => (typeof p === 'string' ? p : one(p))).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/(^|\()− (?=\()/g, '$1−');

  /* ---- reading what people type ---- */
  const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66];
  /* Hindi, Bengali, Urdu ... digits, ½, all kinds of dashes, dots and crosses -> plain signs */
  const plain = (s) => String(s == null ? '' : s).normalize('NFC').replace(/([\u00bc-\u00be\u2150-\u215e])/g, ' $1').replace(/\u2026/g, '...').replace(/(\d) of (?=\d)/gi, '$1 × ').normalize('NFKC').replace(/\p{Nd}/gu, (c) => { const k = c.codePointAt(0), z = ZEROS.find((b) => k >= b && k <= b + 9); return z ? String(k - z) : c; })
    .replace(/[\u2212\u2010-\u2015]/g, '−').replace(/-/g, '−').replace(/[\u2044\u2215]/g, '/').replace(/[xX*\u00b7\u22c5\u2219\u2715\u2716]/g, '×').replace(/[:\u2797]/g, '÷').replace(/\u066b/g, '.').replace(/[\u060c\u066c]/g, ',').replace(/[\u200e\u200f\u061c\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  /* the page says so for visitors from countries where people write 1,125 for one and an eighth */
  const HOME = { comma: false };
  const commas = (s) => { if (!s.includes(',')) return s; const p = s.split(','); if (p.length === 2 && (p[1].length !== 3 || p[0] === '0' || HOME.comma)) return p.join('.'); return /^\d{1,3}(,\d{2,3})*,\d{3}$/.test(s) ? p.join('') : null; };
  /* 0.333... : the shortest group of digits at the end that stands there at least twice; else the last digit */
  const tail = (f) => { for (let p = 1; p * 2 <= f.length; p++) { const r = f.slice(-p); if (f.slice(-2 * p, -p) === r) { let x = f.slice(0, -2 * p); while (x.endsWith(r)) x = x.slice(0, -p); return [x, r]; } } return f ? [f.slice(0, -1), f.slice(-1)] : [f, '']; };
  const dec = (i, f, r, neg) => { i = i.replace(/^0+(?=\d)/, '') || '0'; if (/^0*$/.test(r)) r = ''; if (r) { for (let p = 1; p <= r.length / 2; p++) if (r.length % p === 0 && r === r.slice(0, p).repeat(r.length / p)) { r = r.slice(0, p); break; } while (f && f.endsWith(r[r.length - 1])) { r = r[r.length - 1] + r.slice(0, -1); f = f.slice(0, -1); } }
    return { k: 'dec', neg: !!neg && /[1-9]/.test(i + f + r), i, f, r }; };
  const fail = (bad, at, soft) => { throw { bad, at: at || '', soft: !!soft }; };
  const NUM = /(\d+(?:,\d+)*)?(?:\.(\d*)(?:\((\d*)\)?|(\.{2,3}))?)?/y;
  function tokens(src) {
    const out = [], s = src.replace(/\s*=\s*\??$/, '').replace(/(^|[^\d.,])(\d+),(\d*)(?=\(\d+\)|\.\.)/g, (m, b, w, f) => (HOME.comma || w === '0' ? b + w + '.' + f : m)); let i = 0, sp = false;
    while (i < s.length) { const c = s[i]; if (c === ' ') { sp = true; i++; continue; }
      NUM.lastIndex = i; const m = NUM.exec(s);
      if (m && m[0] && /\d/.test(m[0])) {
        let [all, a = '', f, r, more] = m; const point = f !== undefined; if (a.includes(',')) { const v = point ? a.replace(/,/g, '') : commas(a); if (v === null) fail('read', all); if (v.includes('.')) { [a, f] = v.split('.'); } else a = v; }
        if (more) [f, r] = tail(f); if ((a + (f || '') + (r || '')).length > DIGITS) fail('long'); i += all.length; out.push({ t: 'n', s: all, sp, a: f || r ? dec(a || '0', f || '', r || '') : INT(BigInt(a || '0')), whole: !point && f === undefined }); sp = false; continue; }
      if (!'+−×÷/()'.includes(c)) { const w = /^[^\d+−×÷/() ]+/.exec(s.slice(i))[0]; fail('read', w.length > 24 ? w.slice(0, 24) + '…' : w); }
      out.push({ t: c, s: c, sp, wide: sp && s[i + 1] === ' ' }); sp = false; i++; }
    /* 1/2 / 3/4: with a space on both sides, beside fractions written without, the stroke is a sign between two fractions */
    if (out.some((x) => x.t === '/' && !x.wide)) out.forEach((x) => { if (x.t === '/' && x.wide) x.t = '÷'; }); return out;
  }

  /* ---- the tree of a sum: { k: 'sum', items: [{ s: 1 | -1, e: prod }] }, { k: 'prod', items: [{ o: '×' | '÷', e: num | grp }] }, { k: 'num', a }, { k: 'grp', neg, e: sum } ---- */
  /* read(text) -> { tree, count, notes } or { bad: 'empty' | 'read' | 'miss' | 'gap' | 'both' | 'zero' | 'bracket' | 'long' | 'many', at, soft } (soft = the person is still typing) */
  function read(src) {
    try {
      const T = tokens(plain(src)); let p = 0, count = 0; const notes = []; if (!T.length) return { bad: 'empty', at: '', soft: true };
      const is = (c, k) => T[p + (k || 0)] && T[p + (k || 0)].t === c, int = (k) => is('n', k) && T[p + k].whole, big = (k) => T[p + k].a.w;
      const num = (single) => { let a = T[p].a; if (single) p++; else if (int(0) && int(1) && is('/', 2)) { if (!T[p + 3]) fail('both', '', true); if (!int(3)) fail('read', T[p].s + ' ' + T[p + 1].s + '/' + T[p + 3].s); a = MIX(big(0), big(1), big(3)); p += 4; } else if (int(0) && is('/', 1) && !T[p + 2]) fail('both', '', true); else if (int(0) && is('/', 1) && int(2)) { a = FR(big(0), big(2)); p += 3; } else p++;
        if (a.d === 0n) fail('zero'); if (a.k === 'mix' && a.w === 0n) a = FR(a.n, a.d); if (++count > MANY) fail('many'); return { k: 'num', a, lit: a.k === 'frac' || a.k === 'mix' }; };
      /* single: after a stroke comes one number only, so that 1/2/3/4 goes from left to right like 1/2/3 */
      const unary = (single) => { let neg = false; while (is('−') || is('+')) { if (is('−')) neg = !neg; p++; } if (!T[p]) fail('miss', T[p - 1] ? T[p - 1].s : '', true); if (is('(')) { p++; if (is(')')) fail('miss', '( )'); const e = sum(); if (T[p] && !is(')')) fail('bracket'); p++; return { k: 'grp', neg, e }; }
        if (!is('n')) fail(is(')') ? 'miss' : 'miss', (T[p - 1] ? T[p - 1].s + ' ' : '') + T[p].s); const n = num(single); if (neg) n.a = Object.assign({}, n.a, { neg: parts(n.a)[0] !== 0n }); return n; };
      const prod = () => { const items = [{ o: '×', e: unary() }]; let run = items[0].e.lit;
        for (;;) { if (is('×') || is('÷')) { const o = T[p++].t; const e = unary(); items.push({ o, e }); run = e.lit; } else if (is('/')) { p++; const was = text(flat({ k: 'sum', items: [{ s: 1, e: { k: 'prod', items: items.slice() } }] })), e = unary(true); if (run) notes.push('(' + was + ') ÷ ' + text(flat(e))); items.push({ o: '÷', e }); run = true; }
          else if (is('(') || (is('n') && T[p - 1].t === ')')) { const e = unary(); items.push({ o: '×', e }); run = e.lit; } else if (is('n')) fail('gap', T[p - 1].s + ' ' + T[p].s); else return { k: 'prod', items }; } };
      function sum() { const items = [{ s: 1, e: prod() }]; while (is('+') || is('−')) { const s = T[p++].t === '+' ? 1 : -1; items.push({ s, e: prod() }); } return { k: 'sum', items }; }
      const tree = sum(); if (T[p]) fail('bracket'); return { tree, count, notes: notes.slice(-1) };
    } catch (e) { if (e && e.bad) return e; throw e; }
  }
  const alone = (sum) => (sum.items.length === 1 && sum.items[0].e.items.length === 1 ? sum.items[0].e.items[0].e : null);
  /* tree -> pieces. A minus number after a sign stands in brackets; brackets around a single number are left out */
  function flat(x, inner) {
    if (x.k === 'num') return x.a.neg && inner ? ['(', x.a, ')'] : [x.a];
    if (x.k === 'grp') { const n = alone(x.e); if (n && n.k === 'num') { const a = x.neg ? Object.assign({}, n.a, { neg: !n.a.neg && !(n.a.k === 'int' && n.a.w === 0n) }) : n.a; return flat({ k: 'num', a }, inner); } const b = ['(', ...flat(x.e), ')']; return !x.neg ? b : inner ? ['(', '−', ...b, ')'] : ['−', ...b]; }
    if (x.k === 'prod') return x.items.flatMap((it, i) => (i ? [it.o] : []).concat(flat(it.e, inner || i > 0)));
    return x.items.flatMap((it, i) => (i ? [it.s > 0 ? '+' : '−'] : []).concat(flat(it.e, i > 0)));
  }
  /* the answer in one go, without a working (fractions already read) */
  function calc(x) { if (x.k === 'num') return value(x.a); if (x.k === 'grp') { const v = calc(x.e); return x.neg ? [-v[0], v[1]] : v; }
    if (x.k === 'prod') return x.items.reduce((v, it, i) => { const w = calc(it.e); if (!i) return w; if (it.o === '×') return mul(v, w); if (w[0] === 0n) fail('div0', text(flat(it.e))); return over(v, w); }, null); return x.items.reduce((v, it) => { const w = calc(it.e); return add(v, it.s > 0 ? w : [-w[0], w[1]]); }, [0n, 1n]); }

  /* ---- the working ---- */
  const many = (g) => { const a = alone(g.e); return !a || (a.k === 'grp' && many(a)); }, same = (list) => list.every((x) => x === list[0]), uniq = (l) => [...new Set(l.map(String))].join(', '), join = (l, o) => l.flatMap((x, i) => (i ? [o, INT(x)] : [INT(x)]));
  /* the tree that comes in stays as it is: the steps are worked on a copy */
  const twin = (x) => (x.k === 'num' ? { k: 'num', a: x.a } : x.k === 'grp' ? { k: 'grp', neg: x.neg, e: twin(x.e) } : { k: x.k, items: x.items.map((it) => Object.assign({}, it, { e: twin(it.e) })) });
  function solve(tree) {
    try { calc(tree); } catch (e) { if (e && e.bad) return e; throw e; }
    const steps = [], root = twin(tree), line = () => ({ eq: [flat(root)], go: true }), put = (k, v, lines) => steps.push({ k, v: v || {}, lines: lines || [line()] });
    const nums = (x, out) => { if (x.k === 'num') out.push(x); else if (x.k === 'grp') nums(x.e, out); else x.items.forEach((it) => nums(it.e, out)); return out; }, N = nums(root, []);
    const given = { eq: [flat(root)] };
    { const F = given.eq[0], hi = F.some((x) => x === '×' || x === '÷'), lo = F.some((x, i) => (x === '+' || x === '−') && i && F[i - 1] !== '('), br = root.items.some((it) => it.e.items.some((q) => q.e.k === 'grp' && many(q.e))); if ((hi && lo) || br) put('s_order', {}, []); }
    /* 1. decimals and mixed numbers become fractions; how, stands on a line of its own for each */
    { const D = N.filter((x) => x.a.k === 'dec'); if (D.length) { const how = D.map((x) => { const was = x.a, [n, d] = parts(was), l = low([n, d]), eq = [[was], [FR(n, d, was.neg)]]; x.a = atom(l[0], l[1], was.neg); if (l[1] !== d) eq.push([x.a]); return { eq }; }); put('s_dec', {}, N.length > 1 ? [...how, line()] : how); } }
    { const M = N.filter((x) => x.a.k === 'mix'); if (M.length) { const how = M.map((x) => { const { w, n, d, neg } = x.a, was = x.a; x.a = FR(w * d + n, d, neg); return { eq: [[was], [{ k: 'big', neg, top: [INT(w), '×', INT(d), '+', INT(n)], bot: [INT(d)] }], [x.a]] }; }); put('s_imp', {}, N.length > 1 ? [...how, line()] : how); } }
    const whole = (list) => { let any = false; list.forEach((x) => { if (x.a.k === 'int') { any = true; x.a = FR(x.a.w, 1n, x.a.neg); } }); if (any) put('s_one'); };
    /* times and divided: only numbers are left in it */
    const product = (P) => {
      const X = P.items.map((it) => it.e); if (X.length < 2) return; const set = (a) => { P.items = [{ o: '×', e: { k: 'num', a } }]; };
      if (X.every((x) => x.a.k === 'int')) { let v = X[0].a.neg ? -X[0].a.w : X[0].a.w, ok = true; P.items.forEach((it, i) => { if (!i || !ok) return; const w = it.e.a.neg ? -it.e.a.w : it.e.a.w; if (it.o === '×') v *= w; else if (v % w === 0n) v /= w; else ok = false; }); if (ok) { set(atom(v, 1n)); return put('s_int'); } }
      whole(X); const turned = P.items.map((it, i) => (i && it.o === '÷' ? it.e : null)).filter(Boolean);
      if (turned.length) { const m = turned.map((x) => { const was = x.a; x.a = FR(was.d, was.n, was.neg); return one(was) + ' → ' + one(x.a); }); P.items.forEach((it) => { it.o = '×'; }); put('s_turn', { m: m.join(', ') }); }
      const minus = X.filter((x) => x.a.neg).length, neg = minus % 2 === 1; if (minus && !(minus === 1 && X[0].a.neg)) { X.forEach((x, i) => { x.a = Object.assign({}, x.a, { neg: neg && !i }); }); put('s_sign'); }
      const t = X.map((x) => x.a.n), b = X.map((x) => x.a.d), g = []; if (t.every(Boolean)) for (let i = 0; i < t.length; i++) for (let j = 0; j < b.length; j++) { const k = gcd(t[i], b[j]); if (k > 1n) { t[i] /= k; b[j] /= k; g.push(k); } }
      if (g.length) { X.forEach((x, i) => { x.a = { k: 'cut', neg: x.a.neg, n: x.a.n, d: x.a.d, n2: t[i], d2: b[i] }; }); put('s_cancel', { m: uniq(g) }); }
      const n = t.reduce((p, x) => p * x), d = b.reduce((p, x) => p * x); set({ k: 'big', neg, top: join(t, '×'), bot: join(b, '×') }); const l = line(); set(n === 0n ? FR(n, d) : atom(n, d, neg)); put('s_mul', {}, [l, line()]); if (n === 0n) { set(INT(0n)); put('s_zero'); }
    };
    /* plus and minus */
    const total = (S) => {
      if (S.items.length < 2) return; const X = S.items.map((it) => it.e.items[0].e), set = (a) => { S.items = [{ s: 1, e: { k: 'prod', items: [{ o: '×', e: { k: 'num', a } }] } }]; };
      if (X.some((x, i) => i && x.a.neg)) { X.forEach((x, i) => { if (i && x.a.neg) { S.items[i].s *= -1; x.a = Object.assign({}, x.a, { neg: false }); } }); put('s_minus'); }
      const sign = (i) => (i ? BigInt(S.items[i].s) : X[0].a.neg ? -1n : 1n); if (X.every((x) => x.a.k === 'int')) { set(atom(X.reduce((v, x, i) => v + sign(i) * x.a.w, 0n), 1n)); return put('s_int'); }
      whole(X); const L = X.reduce((l, x) => lcm(l, x.a.d), 1n);
      if (!same(X.map((x) => x.a.d))) { const a = uniq(X.map((x) => x.a.d)), was = X.map((x) => x.a); X.forEach((x) => { const m = L / x.a.d; if (m > 1n) x.a = { k: 'big', neg: x.a.neg, top: [INT(x.a.n), '×', INT(m)], bot: [INT(x.a.d), '×', INT(m)] }; }); const l = line(); X.forEach((x, i) => { x.a = FR(was[i].n * (L / was[i].d), L, was[i].neg); }); put('s_lcm', { a, l: String(L) }, [l, line()]); }
      const r = X.reduce((v, x, i) => v + sign(i) * x.a.n, 0n), top = X.flatMap((x, i) => (i ? [S.items[i].s > 0 ? '+' : '−', INT(x.a.n)] : [INT(x.a.n, x.a.neg)])); set({ k: 'big', neg: false, top, bot: [INT(L)] }); const l = line(); set(r === 0n ? FR(0n, L) : atom(r, L)); put('s_add', {}, [l, line()]);
      if (r === 0n) { set(INT(0n)); return put('s_zero'); } const g = gcd(r, L); if (g > 1n && L > 1n) { set(atom(r / g, L / g)); put('simp_div', { g: String(g) }); }
    };
    const work = (S) => { S.items.forEach((it) => it.e.items.forEach((q) => { if (q.e.k !== 'grp') return; work(q.e.e); const a = flat(q.e)[0]; q.e = { k: 'num', a }; })); S.items.forEach((it) => product(it.e)); total(S); };
    work(root);
    /* 3. the last touches: simplest form, mixed number */
    const end = root.items[0].e.items[0].e; let a = end.a; if (a.k === 'frac' && a.n === 0n) { end.a = a = INT(0n); put('s_zero'); }
    if (a.k === 'frac') { const g = gcd(a.n, a.d); if (g > 1n || a.d === 1n) { end.a = atom(a.n / g, a.d / g, a.neg); if (g > 1n) put('simp_div', { g: String(g) }); else put('s_one'); a = end.a; } }
    if (!steps.length && a.k === 'frac') put('simp_already', { n: String(a.n), d: String(a.d) }, []);
    const v = value(a); if (a.k === 'frac' && a.n > a.d) { end.a = mixed(v); put('mixed_how', { n: String(a.n), d: String(a.d), w: String(a.n / a.d), r: String(a.n % a.d) }); }
    return { given, steps, v };
  }

  /* ---- as a decimal, as percent ---- */
  /* exact with the repeating digits, or { approx } when that would be too long; most = the longest exact form */
  function decimal(v, most, places) {
    const neg = v[0] < 0n, [n, d] = low([abs(v[0]), v[1]]), i = n / d, rest = n % d, M = most === undefined ? SHOW : most; let q = d, a = 0, b = 0; while (q % 2n === 0n && a <= M) { q /= 2n; a++; } while (q % 5n === 0n && b <= M) { q /= 5n; b++; }
    const pre = Math.max(a, b); if (pre <= M && q === 1n) return { k: 'dec', neg, i: String(i), f: pre ? String((rest * ten(pre)) / d).padStart(pre, '0') : '', r: '' };
    if (pre < M && places === undefined && q > 1n && gcd(q, 10n) === 1n) for (let p = 1; pre + p <= M; p++) if ((ten(p) - 1n) % q === 0n) { const s = String((rest * ten(pre + p)) / d).padStart(pre + p, '0'); return { k: 'dec', neg, i: String(i), f: s.slice(0, pre), r: s.slice(pre) }; }
    let z = 0; if (i === 0n) while (rest * ten(z + 1) < d) z++; const k = z + (places === undefined ? 8 : places), N = (2n * n * ten(k) + d) / (2n * d), s = String(N).padStart(k + 1, '0'); return { k: 'dec', neg, i: s.slice(0, -k), f: s.slice(-k).replace(/0+$/, ''), r: '', approx: true };
  }
  const percent = (v) => decimal([v[0] * 100n, v[1]], 4, 2);

  /* ---- a decimal number -> a fraction, step by step ---- */
  /* one number in the box: { a } or { bad } */
  const readDec = (src) => { const r = read(src); if (r.bad) return r; const a = r.count === 1 && alone(r.tree); if (!a || a.k !== 'num') return { bad: 'read', at: plain(src).slice(0, 24) }; return a.a.k === 'dec' || a.a.k === 'int' ? { a: a.a } : { bad: 'dec', at: '' }; };
  function fromDecimal(a) {
    if (a.k === 'int') return { given: { eq: [[a]] }, steps: [], v: value(a) }; const [n, d] = parts(a), steps = [], go = (x) => ({ eq: [[x]], go: true }), X = { k: 'x' }; let frac;
    if (!a.r) { frac = FR(n, d, a.neg); steps.push({ k: 'd_places', v: { n: String(a.f.length), m: String(d) }, lines: [go(frac)] }); }
    else { const big = ten(a.f.length + a.r.length), small = ten(a.f.length), move = (k) => { const s = a.i + a.f + a.r + a.r; return Object.assign(dec(s.slice(0, a.i.length + k), '', a.r), { neg: a.neg }); }, times = (m) => [INT(m), '×', X], all = move(a.f.length + a.r.length), pre = a.f ? move(a.f.length) : a;
      steps.push({ k: 'd_x', v: {}, lines: [{ eq: [[X], [a]] }] }); steps.push({ k: 'd_shift', v: {}, lines: [...(a.f ? [{ eq: [times(small), [pre]] }] : []), { eq: [times(big), [all]] }] });
      steps.push({ k: 'd_minus', v: {}, lines: [{ eq: [[...times(big), '−', ...(a.f ? times(small) : [X])], [all, '−', ...(a.neg ? ['(', pre, ')'] : [pre])]] }, { eq: [times(big - small), [INT(n, a.neg)]] }] }); frac = FR(n, d, a.neg); steps.push({ k: 'd_div', v: { n: String(d) }, lines: [{ eq: [[X], [frac]] }] }); }
    if (n === 0n) steps.push({ k: 's_zero', v: {}, lines: [go(INT(0n))] }); const g = gcd(n, d), l = atom(n / g, d / g, a.neg); if (g > 1n && n) steps.push({ k: 'simp_div', v: { g: String(g) }, lines: [go(l)] });
    if (l.k === 'frac' && l.n > l.d) steps.push({ k: 'mixed_how', v: { n: String(l.n), d: String(l.d), w: String(l.n / l.d), r: String(l.n % l.d) }, lines: [go(mixed(value(l)))] }); return { given: { eq: [[a]] }, steps, v: value(l) };
  }
  /* 0.333 is 333/1000. But a number that stops may be a repeating one that was cut off or rounded: 0.333 -> 1/3, 0.667 -> 2/3. Two places: only thirds and sixths. -> [n, d] or null */
  function guess(a) {
    if (a.k !== 'dec' || a.r || a.f.length < 2 || a.f.length > 12) return null; const [n, d] = parts(a), two = a.f.length === 2;
    for (const q of two ? [3n, 6n] : [3n, 6n, 9n, 7n, 11n, 12n]) { const p = (2n * n * q + d) / (2n * d); if (gcd(p, q) !== 1n) continue; const cut = (p * d) / q, near = (2n * p * d + q) / (2n * q); if (near === n || (cut === n && (!two || q === 3n))) return [a.neg ? -p : p, q]; } return null;
  }

  /* ---- in order of size ---- */
  function order(atoms, down) {
    const V = atoms.map(value), idx = atoms.map((a, i) => i).sort((i, j) => (down ? -1 : 1) * cmp(V[i], V[j]) || i - j), steps = [], sign = (i) => (cmp(V[idx[i - 1]], V[idx[i]]) ? (down ? '>' : '<') : '='), chain = (f) => idx.flatMap((k, i) => (i ? [sign(i), f(k)] : [f(k)]));
    const F = atoms.map((a) => { const [n, d] = parts(a), l = a.k === 'dec' ? low([n, d]) : [n, d]; return FR(l[0], l[1], a.neg); }), L = F.reduce((l, x) => lcm(l, x.d), 1n), other = atoms.map((a, i) => i).filter((i) => atoms[i].k !== 'frac'), twice = (i, list) => list.findIndex((j) => one(atoms[j]) === one(atoms[i])) === list.indexOf(i);
    if (L > 1n) { if (other.length) steps.push({ k: 'o_frac', v: {}, lines: other.filter((i) => twice(i, other)).map((i) => ({ eq: [[atoms[i]], [F[i]]] })) }); const all = atoms.map((a, i) => i).filter((i) => F[i].d !== L); if (all.length) steps.push({ k: 's_lcm', v: { a: uniq(F.map((x) => x.d)), l: String(L) }, lines: all.filter((i) => twice(i, all)).map((i) => ({ eq: [[F[i]], [FR(F[i].n * (L / F[i].d), L, F[i].neg)]] })) }); }
    steps.push({ k: L > 1n ? 'o_cmp' : 'o_int', v: {}, lines: [{ eq: [chain((i) => INT(F[i].n * (L / F[i].d), F[i].neg))] }] }); return { idx, steps, line: chain((i) => atoms[i]) };
  }

  /* ---- the practice sheet: the same number gives the same sheet ---- */
  const KINDS = ['mul', 'div', 'madd', 'mmul'];
  const dice = (seed) => { let a = seed >>> 0; return (lo, hi) => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return lo + Math.floor(((t ^ (t >>> 14)) >>> 0) / 4294967296 * (hi - lo + 1)); }; };
  function sum1(kind, lv, R) {
    const fr = (max, min) => { let n, d; do { d = R(min || 2, max); n = R(1, d - 1); } while (gcd(BigInt(n), BigInt(d)) !== 1n); return n + '/' + d; }, D = [6, 9, 12][lv], mix = (w, max) => R(1, w) + ' ' + fr(max);
    if (kind === 'mul') return lv === 2 ? [fr(D, 3), fr(D, 3), fr(9)].join(' × ') : lv && R(1, 3) === 1 ? R(2, 12) + ' × ' + fr(D, 3) : fr(D) + ' × ' + fr(D);
    if (kind === 'div') return lv && R(1, 3) === 1 ? (R(0, 1) ? R(2, 9) + ' ÷ ' + fr(D) : fr(D, 3) + ' ÷ ' + R(2, 9)) : fr(D, lv === 2 ? 5 : 2) + ' ÷ ' + fr(D, lv === 2 ? 5 : 2);
    if (kind === 'madd') { const o = R(0, 1) ? ' + ' : ' − '; if (!lv) { const d = R(3, 8), n = () => { let x; do x = R(1, d - 1); while (gcd(BigInt(x), BigInt(d)) !== 1n); return x; }, e = R(0, 1) || d > 4 ? d : d * 2; let m; do m = R(1, e - 1); while (gcd(BigInt(m), BigInt(e)) !== 1n); return R(1, 6) + ' ' + n() + '/' + d + o + R(1, 4) + ' ' + m + '/' + e; } return mix([0, 7, 12][lv], D) + o + mix([0, 5, 9][lv], D) + (lv === 2 && R(0, 1) ? (R(0, 1) ? ' + ' : ' − ') + fr(6) : ''); }
    const w = [3, 4, 7][lv], o = R(0, 1) ? ' × ' : ' ÷ '; return !lv ? mix(w, 5) + o + (R(0, 1) ? fr(5) : R(2, 5)) : mix(w, lv === 2 ? 9 : 6) + o + mix(w, lv === 2 ? 9 : 6);
  }
  function sheet(kind, lv, seed, count) {
    const R = dice(seed * 13 + lv * 7919 + (KINDS.indexOf(kind) + 1) * 104729), out = [], seen = new Set(); let t = 0;
    while (out.length < count && t++ < 6000) { const k = KINDS.includes(kind) ? kind : KINDS[out.length % KINDS.length], q = sum1(k, lv, R), r = read(q), v = calc(r.tree); if (seen.has(q) || v[0] <= 0n || v[1] > [30n, 72n, 180n][lv] || v[0] / v[1] > 99n || (k !== 'madd' && v[0] === v[1])) continue; seen.add(q); out.push({ q, v }); } return out;
  }

  root.FRC = { DIGITS, MANY, KINDS, HOME, plain, read, readDec, flat, text, one, calc, solve, decimal, percent, fromDecimal, guess, order, sheet, value, parts, mixed, atom, low, gcd, cmp, alone, INT, FR, MIX, dec };
})(typeof window === 'undefined' ? globalThis : window);
