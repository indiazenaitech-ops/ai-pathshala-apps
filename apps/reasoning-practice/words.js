/* Reasoning and Aptitude Practice: from the numbers of a question (engine.js) to its sentences, choices, hint and solution.
   The sentences stand in content.js, whole, one table per language. Nothing here touches the page, so the tests can read every
   question in all 12 languages without a browser.
   view(q, lang, tools) -> { parts: [{ t: 'p' | 'list' | 'num' | 'pic' | 'ask', ... }], opts: [{ s, ltr }], hint, steps: [{ s } | { m } | { pic }] }
   s = a sentence in the language, m = a line of maths or letters (always written from left to right), pic = a small picture (draw.js). */
(function (root) {
  'use strict';
  const E = root.RSN, gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; }, lcm = (a, b) => (a * b) / gcd(a, b), sum = (l) => l.reduce((a, b) => a + b, 0);
  const plain = { num: (n) => String(n), money: (n) => String(n), local: (s) => s, date: null };
  const minus = (n) => (n < 0 ? '−' + Math.abs(n) : String(n)), step = (n) => (n < 0 ? '−' : '+') + Math.abs(n), signs = ['a', 'b', 'c', 'd'];
  /* how the hint of a kind is called, where several kinds share one */
  const HINT = { ddi: 'dir', dwh: 'dir', rec: 'rel', ara: 'par', vsh: 'par', vta: 'tot', vte: 'tot', pup: 'hun', ptw: 'hun', pma: 'hun', odn: 'odd', odl: 'odd', odp: 'odd' };

  function view(q, lang, tools) {
    const C = root.APP_CONTENT[lang], Q = C.q, I = C.i, R = C.r, h = Object.assign({}, plain, tools), p = q.p, k = q.k, rtl = lang === 'ur', arrow = rtl ? ' ← ' : ' → ', comma = rtl ? '، ' : ', ';
    const iso = (s) => (rtl ? '\u2066' + s + '\u2069' : s), n = (x) => h.num(x), latin = (s) => /[A-Za-z0-9+×÷−]/.test(s) && !/[\u0600-\u06FF]/.test(s);
    /* numbers and letters go into the sentence; what belongs to a number stays with it (₹120, 12%, 1/36: one piece from left to right, also in Urdu) */
    const fill = (s, v) => h.local(s.replace(/(₹|1\/|)\{(\w+)\}(%?)/g, (m, cur, key, pc) => { const x = v && key in v ? v[key] : p[key]; return typeof x === 'number' ? iso(cur + (cur === '₹' ? h.money(x) : n(x)) + pc) : pc ? iso(x + pc) : cur ? iso(cur + x) : latin(String(x)) ? iso(x) : String(x); }));
    const names = (l) => l.map(iso).join(comma), parts = [], steps = [], P = (s, v) => parts.push({ t: 'p', s: fill(s, v) }), ask = (s, v) => parts.push({ t: 'ask', s: fill(s, v) }), num = (s) => parts.push({ t: 'num', s }), list = (l) => parts.push({ t: 'list', l });
    const S = (s, v) => steps.push({ s: fill(s, v) }), M = (...l) => steps.push({ m: l.join(' ') }), say = (s) => steps.push({ s }), pic = (x) => steps.push({ pic: x });
    const ord = (x, name) => { const l = name ? C.ordn : C.ord; return lang === 'en' ? x + (x % 100 > 10 && x % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][x % 10] || 'th') : l[x >= 11 ? 1 : 0].replace('{n}', iso(n(x))); };
    const date = (y, m, d) => (h.date && h.date(y, m, d)) || C.dt.replace('{d}', d).replace('{m}', C.mo[m - 1]).replace('{y}', y), unit = (u, x) => C.u[u].replace('{n}', iso(n(x))), ratio = (a, b) => a + ' : ' + b;
    const wrap = (l, f, ltr) => l.map((x) => ({ s: f(x), ltr: !!ltr })), ans = q.o ? q.o[q.r] : null, hintKey = HINT[k] || k;
    let hint = {}, opts = null;
    /* 1/12 + 1/6 = 1/12 + 2/12 = 3/12 = 1/4 */
    const fractions = (a, x, op, b, y) => { const L = lcm(x, y), u = (a * L) / x, v = (b * L) / y, t = op === '+' ? u + v : u - v, g = gcd(t, L); return { text: `${a}/${x} ${op} ${b}/${y} = ${x === L && y === L ? '' : `${u}/${L} ${op} ${v}/${L} = `}${t}/${L}${g > 1 ? ` = ${t / g}/${L / g}` : ''}`, top: t / g, low: L / g }; };

    switch (k) {
      /* ---- series ---- */
      case 'ser': {
        ask(Q.ser); num(p.s.map(n).join(', ') + ', ?'); opts = wrap(q.o, n, true); const s = p.s, l = s[s.length - 1], d = s.slice(1).map((x, i) => x - s[i]), next = ans - l;
        const chain = (list, last) => iso(list.join(', ') + ' → ' + last);
        if (p.rule === 'add') { S(R.add, { n: p.a }); M(n(l), '+', p.a, '=', n(ans)); }
        else if (p.rule === 'sub') { S(R.sub, { n: p.a }); M(n(l), '−', p.a, '=', n(ans)); }
        else if (p.rule === 'mul') { S(R.mul, { n: p.a }); M(n(l), '×', p.a, '=', n(ans)); }
        else if (p.rule === 'div') { S(R.div, { n: p.a }); M(n(l), '÷', p.a, '=', n(ans)); }
        else if (p.rule === 'grow' || p.rule === 'turn' || p.rule === 'dbl') { S(R.steps, { l: chain(d.map(step), step(next)) }); M(n(l), next < 0 ? '−' : '+', Math.abs(next), '=', n(ans)); }
        else if (p.rule === 'fact') { const f = s.slice(1).map((x, i) => '×' + x / s[i]); S(R.steps, { l: chain(f, '×' + ans / l) }); M(n(l), '×', ans / l, '=', n(ans)); }
        else if (p.rule === 'line') { S(p.b < 0 ? R.linem : R.line, { a: p.a, b: Math.abs(p.b) }); M(n(l), '×', p.a, p.b < 0 ? '−' : '+', Math.abs(p.b), '=', n(ans)); }
        else if (p.rule === 'sq' || p.rule === 'cube') { const e = p.rule === 'sq' ? '²' : '³', one = (i) => p.a + i + e + (p.b ? (p.b < 0 ? ' − ' : ' + ') + Math.abs(p.b) : ''); if (p.rule === 'sq') { S(R.steps, { l: chain(d.map(step), step(next)) }); M(n(l), '+', next, '=', n(ans)); } S(R[p.rule]); M(s.map((x, i) => one(i)).join(', '), '→', one(s.length), '=', n(ans)); }
        else if (p.rule === 'pair') { const own = s.filter((x, i) => i % 2 === 1); S(R.two, { l: iso(own.map(n).join(', ') + ', ?') }); M(n(own[own.length - 1]), p.a < 0 ? '−' : '+', Math.abs(p.a), '=', n(ans)); }
        else if (p.rule === 'fib') { S(R.fib); M(n(s[s.length - 2]), '+', n(l), '=', n(ans)); }
        else if (p.rule === 'prim') { S(R.prim); const no = []; for (let x = l + 1; x < ans; x++) { let f = 2; while (x % f) f++; no.push(`${x} = ${f} × ${x / f}`); } M(no.join(', ')); }
        break;
      }
      /* ---- codes ---- */
      case 'cod': {
        ask(Q.cod); opts = wrap(q.o, String, true); const r = p.rule, turned = (w) => (r.rev ? [...w].reverse().join('') : w), st = r.st;
        if (r.rev) S(R.rev); if (r.opp) S(R.opp); if (st) S(R.let, { l: iso([...p.c].map((x, i) => step(st[i % st.length])).join(', ')) });
        const pairs = (w, c) => [...turned(w)].map((x, i) => x + '→' + c[i]).join('  '), show = (w, c) => w + ' → ' + (r.rev ? turned(w) + ' → ' : '') + c, just = r.rev && !st;
        M(show(p.a, p.b).replace(just ? / → \w+$/ : /$^/, '')); if (!just) M(pairs(p.a, p.b)); M(show(p.c, ans).replace(just ? / → \w+$/ : /$^/, '')); if (!just) M(pairs(p.c, ans));
        if (st && [p.a, p.c].some((w) => [...turned(w)].some((x, i) => { const y = E.place(x) + st[i % st.length]; return y > 26 || y < 1; }))) S(R.wrap);
        break;
      }
      case 'cad': { ask(Q.cad); opts = wrap(q.o, n, true); S(p.rev ? R.sumrev : R.sum); const v = (w) => [...w].map((x) => (p.rev ? 27 - E.place(x) : E.place(x))), line = (w) => M([...w].join(' + '), '=', v(w).join(' + '), '=', sum(v(w))); line(p.a); line(p.c); break; }
      /* ---- directions ---- */
      case 'dfa': {
        const D = C.dirs; hint = { l: [0, 2, 4, 6].map((d) => D[d]).join(arrow) }; parts.push({ t: 'p', s: [fill(Q.look, { to: C.to[p.s / 2] }), ...p.turns.map((x) => Q[x === 4 ? 'ta' : x > 0 ? 'tr' : 'tl'])].join(' ') }); ask(Q.dfa); opts = wrap(q.o, (d) => D[d]);
        let d = p.s; say([D[d], ...p.turns.map((x) => D[(d = (d + x + 8) % 8)])].join(arrow)); break;
      }
      case 'ddi': case 'dwh': {
        const D = C.dirs; parts.push({ t: 'p', s: p.legs.map(([turn, m], i) => (i ? fill(turn > 0 ? Q.gr : Q.gl, { n: m }) : fill(Q.go, { to: C.to[p.s / 2], n: m }))).join(' ') }); ask(Q[k]); opts = k === 'ddi' ? wrap(q.o, (x) => unit('m', x)) : wrap(q.o, (d) => D[d]);
        pic({ t: 'walk', s: p.s, legs: p.legs, D: [0, 2, 4, 6].map((i) => D[i]) });
        /* how far on each of the two lines: north and south, east and west */
        const on = { 0: [], 2: [], 4: [], 6: [] }; let d = p.s; p.legs.forEach(([turn, m]) => { d = (d + turn + 8) % 8; on[d].push(m); });
        const net = [[0, 4], [2, 6]].map(([a, b]) => { const x = sum(on[a]), y = sum(on[b]), big = x >= y ? a : b, small = x >= y ? b : a; if (!x && !y) return null; const calc = [on[big].map(n).join(' + '), ...on[small].map(n)].join(' − '), v = Math.abs(x - y), more = on[a].length + on[b].length > 1; say((v ? D[big] : D[a] + ' / ' + D[b]) + ': ' + C.u.m.replace('{n}', iso((more ? calc + ' = ' : '') + n(v)))); return v ? [big, v] : null; }).filter(Boolean);
        if (k === 'ddi' && net.length === 2) { const [[, a], [, b]] = net; M(`${a}² + ${b}² = ${a * a} + ${b * b} = ${a * a + b * b} = ${ans}²`); }
        if (k === 'dwh' && net.length === 2) say(D[net[0][0]] + ' + ' + D[net[1][0]] + arrow + D[ans]);
        break;
      }
      /* ---- family ---- */
      case 'rel': case 'rec': {
        const one = ([c, a, b]) => fill(C.st[c], { a, b }); if (k === 'rec') { list(p.sign.map(([s, c]) => iso('A ' + s + ' B') + ': ' + one([c, 'A', 'B']))); num(p.line); } else list(p.st.map(one)); ask(Q.rel, { a: p.x, b: p.y });
        if (k === 'rec') p.st.forEach((x) => say(one(x))); const me = p.who[0], sex = p.st.map(([c, a, b]) => (a === me ? 'fsbh'.includes(c) : b === me && 'hw'.includes(c) ? c === 'w' : null)).find((x) => x !== null); pic({ t: 'tree', who: p.who, path: p.path, x: p.x, y: p.y, man: sex === undefined ? null : sex });
        /* three wrong words that are really different words in this language */
        const right = C.kin[q.ans], used = [right], wrong = []; for (const w of q.wrong) { const word = C.kin[w]; if (used.some((u) => u === word || u.includes(word) || word.includes(u))) continue; used.push(word); wrong.push(word); if (wrong.length === 3) break; }
        wrong.splice(q.r, 0, right); opts = wrap(wrong, String); if (q.ans.length > 1) { const g = C.gl[q.ans]; say(g.toLowerCase() === right.toLowerCase() ? right : g + ' = ' + right); } else S(C.st[q.ans], { a: p.x, b: p.y }); break;
      }
      /* ---- order ---- */
      case 'oal': ask(Q.oal, { a: ord(p.a), b: ord(p.b) }); M(p.a, '+', p.b, '− 1 =', ans); break;
      case 'osi': ask(Q.osi, { a: ord(p.a) }); opts = wrap(q.o, (x) => ord(x, true)); M(p.n, '−', p.a, '+ 1 =', ans); break;
      case 'oga': ask(Q.oga, { a: ord(p.a), b: ord(p.b) }); M(p.n, '−', p.a, '−', p.b, '=', ans); break;
      case 'osw': ask(Q.osw, { a: ord(p.a), b: ord(p.b), c: ord(p.c) }); hint = { c: ord(p.c, lang !== 'en'), b: ord(p.b, lang !== 'en') }; M(p.c, '+', p.b, '− 1 =', ans); break;
      case 'ohe': P(Q.who, { n: p.names.length, l: names(p.names) }); list(p.st.map(([a, b, less]) => fill(less ? Q.shorter : Q.taller, { a, b }))); ask(Q[p.ask === 0 ? 'tall' : p.ask === 2 ? 'mid' : 'short']); S(R.fits); M(p.o.join(' > ')); if (!p.one) S(R.alt); break;
      case 'sea': {
        P(Q.sit, { n: p.names.length, l: names(p.names) }); parts.push({ t: 'pic', pic: { t: 'row', o: p.names.map(() => ''), left: C.left, right: C.right } }); list(p.st.map(([c, a, b, x]) => fill(C.cl[c === 'B' && x === 1 ? 'B1' : c], { a, b, n: x }))); ask(Q[{ M: 'sM', L: 'sL', R: 'sR', l: 'sl', r: 'sr' }[p.q]], { a: p.about });
        S(R.only); pic({ t: 'row', o: p.o, left: C.left, right: C.right, hit: p.o.indexOf(ans) }); break;
      }
      /* ---- odd one out ---- */
      case 'odn': {
        ask(Q.odd); opts = wrap(q.o, n, true); const b = ans;
        if (p.how === 'mul') { S(R.omul, { n: p.d }); M(p.good.map((x) => `${x} = ${p.d} × ${x / p.d}`).join(', ')); M(`${b} = ${p.d} × ${Math.floor(b / p.d)} + ${b % p.d}`); }
        if (p.how === 'sq') { S(R.osq); M(p.good.map((x) => `${x} = ${Math.sqrt(x)}²`).join(', ')); const f = Math.floor(Math.sqrt(b)); M(`${f}² = ${f * f}, ${f + 1}² = ${(f + 1) ** 2}`); }
        if (p.how === 'cu') { S(R.ocu); M(p.good.map((x) => `${x} = ${Math.round(Math.cbrt(x))}³`).join(', ')); const f = Math.floor(Math.cbrt(b)); M(`${f}³ = ${f ** 3}, ${f + 1}³ = ${(f + 1) ** 3}`); }
        if (p.how === 'pr') { S(R.opr); let f = 2; while (b % f) f++; M(`${b} = ${f} × ${b / f}`); }
        break;
      }
      case 'odl': { ask(Q.odd); opts = wrap(q.o, String, true); S(R.olet, { l: iso(p.st.map(step).join(', ')) }); const st = (w) => [...w].slice(1).map((x, i) => step(E.place(x) - E.place(w[i]))).join(', '); q.o.filter((w) => w !== ans).forEach((w) => M(w + ': ' + st(w))); M(ans + ': ' + st(ans)); break; }
      case 'odp': { ask(Q.odd); opts = wrap(q.o, String, true); S(R.opair, { r: p.name }); const line = (a) => p.name.replace(/n/g, a), f = (a) => { const m = /^(\d+) × n(?: ([+−]) (\d+))?$/.exec(p.name); let v = m ? m[1] * a : p.name[1] === '³' ? a ** 3 : a * a; const t = m ? m : /n[²³](?: ([+−]) (n|\d+))?$/.exec(p.name).concat(); const op = m ? m[2] : t[1], x = m ? m[3] : t[2]; if (op) v += (op === '−' ? -1 : 1) * (x === 'n' ? a : +x); return v; };
        p.good.forEach(([a, b]) => M(`${line(a)} = ${b}`)); const [a, b] = ans.split(' : ').map(Number); M(`${line(a)} = ${f(a)}, ${f(a)} ≠ ${b}`); break; }
      /* ---- clocks and calendars ---- */
      case 'can': {
        const t = p.h + ':' + String(p.m).padStart(2, '0'), H = p.h % 12, a = H * 30 + p.m / 2, b = p.m * 6, d = Math.abs(a - b); ask(Q.can, { t }); opts = wrap(q.o, (x) => n(x) + '°', true); pic({ t: 'clock', h: p.h, m: p.m });
        if (p.m) { M(`${H} × 30° + ${p.m} × 0.5° = ${n(a)}°`); M(`${p.m} × 6° = ${b}°`); M(`${n(Math.max(a, b))}° − ${n(Math.min(a, b))}° = ${n(d)}°`); } else M(`${H} × 30° = ${a}°`); if (d > 180) M(`360° − ${n(d)}° = ${n(360 - d)}°`); break;
      }
      case 'cda': case 'cdb': ask(Q[k], { d: C.wd[p.d] }); opts = wrap(q.o, (d) => C.wd[d]); M(`${p.n} = 7 × ${Math.floor(p.n / 7)} + ${p.n % 7}`); say(C.wd[p.d] + ' ' + iso((k === 'cda' ? '+ ' : '− ') + (p.n % 7)) + arrow + C.wd[ans]); break;
      case 'cdt': {
        ask(Q.cdt, { a: date(p.y, p.m1, p.d1), b: date(p.y, p.m2, p.d2), w: C.wd[p.w] }); opts = wrap(q.o, (d) => C.wd[d]); const l = [];
        for (let m = p.m1; m <= p.m2; m++) { const all = E.mdays(p.y, m), x = m === p.m1 ? all - p.d1 : m === p.m2 ? p.d2 : all; l.push(x); say(C.mo[m - 1] + ': ' + iso(m === p.m1 ? `${all} − ${p.d1} = ${x}` : String(x))); }
        M(l.join(' + '), '=', p.n); M(`${p.n} = 7 × ${Math.floor(p.n / 7)} + ${p.n % 7}`); say(C.wd[p.w] + ' ' + iso('+ ' + (p.n % 7)) + arrow + C.wd[ans]); break;
      }
      case 'cle': ask(Q.cle); opts = wrap(q.o, String, true); q.o.forEach((y) => { const by = y % 100 ? 4 : 400, r = y % by; M(`${y} = ${by} × ${Math.floor(y / by)}${r ? ' + ' + r : ''}`); }); break;
      case 'cmi': ask(Q.cmi); opts = wrap(q.o, String, true); pic({ t: 'mirror', h: p.h, m: p.m }); M(`12:00 − ${p.t} = ${ans}`); break;
      /* ---- ages ---- */
      case 'aol': ask(Q.aol); M(p.s, '−', p.d, '=', p.s - p.d); M(p.y + ':', p.s - p.d, '÷ 2 =', (p.s - p.d) / 2); M(p.x + ':', (p.s - p.d) / 2, '+', p.d, '=', ans); break;
      case 'ara': ask(Q.ara, { r: ratio(p.a, p.b) }); M(p.a, '+', p.b, '=', p.a + p.b); M(p.s, '÷', p.a + p.b, '=', p.s / (p.a + p.b)); M(p.x + ':', p.a, '×', p.s / (p.a + p.b), '=', ans); break;
      case 'ati': ask(lang === 'en' && p.m === 2 ? Q.ati.replace('{m} times as old', 'twice as old') : Q.ati); M(`${p.k} × x + ${p.n} = ${p.m} × (x + ${p.n})`); M(`${p.k} × x + ${p.n} = ${p.m} × x + ${p.m * p.n}`); if (p.k - p.m > 1) M(`${p.k - p.m} × x = ${p.m * p.n - p.n}`); M(`x = ${ans}`); break;
      case 'adi': { const y = p.d / (p.k - 1); ask(lang === 'en' && p.k === 2 ? Q.adi.replace('{k} times as old', 'twice as old') : Q.adi); M(`${p.k} × x − x = ${p.d}`); if (p.k > 2) M(`${p.k - 1} × x = ${p.d}`); M(`x = ${y}`); M(p.x + ':', `${p.k} × ${y} + ${p.n} = ${ans}`); break; }
      case 'aag': { const t = p.s - 2 * p.n, y = t / (p.k + 1); ask(Q.aag); M(`${p.s} − 2 × ${p.n} = ${t}`); M(`${p.k} × x + x = ${t}`); M(`x = ${t} ÷ ${p.k + 1} = ${y}`); M(`${p.k} × ${y} + ${p.n} = ${ans}`); break; }
      case 'ath': { ask(Q.ath, { r: ratio(p.a, p.b), t: ratio(p.c, p.d) }); const { a, b, c, d } = p, u = ans / a, l = Math.abs(d * a - c * b); M(`(${a} × x + ${p.n}) : (${b} × x + ${p.n}) = ${c} : ${d}`); M(`${d} × (${a} × x + ${p.n}) = ${c} × (${b} × x + ${p.n})`); M(`${d * a} × x + ${d * p.n} = ${c * b} × x + ${c * p.n}`); if (l > 1) M(`${l} × x = ${l * u}`); M(`x = ${u}`); M(p.x + ':', `${a} × ${u} = ${ans}`); break; }
      /* ---- ratio and average ---- */
      case 'vav': ask(Q.vav); num(p.l.join(', ')); M(p.l.join(' + '), '=', sum(p.l)); M(sum(p.l), '÷', p.l.length, '=', ans); break;
      case 'vsh': ask(Q.vsh, { r: ratio(p.a, p.b) }); M(p.a, '+', p.b, '=', p.a + p.b); M(h.money(p.n), '÷', p.a + p.b, '=', p.n / (p.a + p.b)); M(p.x + ':', p.a, '×', p.n / (p.a + p.b), '=', h.money(ans)); break;
      case 'vta': { const a = p.n * p.a, b = (p.n - 1) * p.b; ask(Q.vta); M(p.n, '×', p.a, '=', a); M(p.n - 1, '×', p.b, '=', b); M(a, '−', b, '=', ans); break; }
      case 'vte': { const a = p.n * p.a, b = (p.n + 1) * p.b; ask(Q.vte); M(p.n, '×', p.a, '=', a); M(p.n + 1, '×', n(p.b), '=', b); M(b, '−', a, '=', ans); break; }
      case 'vth': { num(`A : B = ${ratio(p.a, p.b)}`); num(`B : C = ${ratio(p.c, p.d)}`); ask(Q.vth, { t: 'A : B : C' }); const m = lcm(p.b, p.c), f = m / p.b, g = m / p.c; if (f > 1) M(`A : B = ${ratio(p.a, p.b)} = ${ratio(p.a * f, m)}`); if (g > 1) M(`B : C = ${ratio(p.c, p.d)} = ${ratio(m, p.d * g)}`); M(`A : B : C = ${ans}`); break; }
      case 'vmi': { ask(Q.vmi, { r: ratio(p.a, p.b), t: ratio(p.c, p.d) }); const u = p.n / (p.a + p.b), milk = p.a * u, w = p.b * u, W = C.w; M(p.n, '÷', p.a + p.b, '=', u); say(W.milk + ': ' + iso(`${p.a} × ${u} = ${milk}`)); say(W.water + ': ' + iso(`${p.b} × ${u} = ${w}`)); say(iso(ratio(p.c, p.d)) + arrow + W.water + ': ' + iso(p.c > 1 ? `${milk} ÷ ${p.c} × ${p.d} = ${w + ans}` : `${milk} × ${p.d} = ${w + ans}`)); M(w + ans, '−', w, '=', ans); break; }
      /* ---- percent ---- */
      case 'pof': ask(Q.pof); M(n(p.n), '÷ 100 =', n(p.n / 100)); M(n(p.n / 100), '×', p.p, '=', n(ans)); break;
      case 'pga': ask(Q.pga, { a: p.c, b: p.s }); M(n(Math.max(p.s, p.c)), '−', n(Math.min(p.s, p.c)), '=', n(p.d)); M(n(p.d), '÷', n(p.c), '× 100 =', Math.abs(ans)); break;
      case 'pdi': hint = { q: 100 - p.p }; ask(Q.pdi); M(`100% − ${p.p}% = ${100 - p.p}%`); M(n(p.n), '÷ 100 ×', 100 - p.p, '=', n(ans)); break;
      case 'pco': hint = { q: 100 + p.p }; ask(Q.pco); M(n(p.s), '÷', 100 + p.p, '× 100 =', n(ans)); break;
      case 'pup': case 'pma': { ask(Q[k]); const x = 100 + p.p, y = (x * p.q) / 100, z = x - y; M(`100 + ${p.p} = ${x}`); M(`${x} × ${p.q} ÷ 100 = ${n(y)}`); M(`${x} − ${n(y)} = ${n(z)}`); if (z !== 100) M(z > 100 ? `${n(z)} − 100 = ${n(z - 100)}` : `100 − ${n(z)} = ${n(100 - z)}`); break; }
      case 'ptw': { ask(Q.ptw); const x = 100 - p.p, y = (x * p.q) / 100, z = x - y; M(`100 − ${p.p} = ${x}`); M(`${x} × ${p.q} ÷ 100 = ${n(y)}`); M(`${x} − ${n(y)} = ${n(z)}`); M(`100 − ${n(z)} = ${n(ans)}`); break; }
      case 'ppa': ask(Q.ppa); M(p.a, '+', p.b, '=', p.a + p.b); M(p.a + p.b, '÷', p.p, '× 100 =', n(ans)); break;
      /* ---- work ---- */
      case 'wto': { ask(Q.wto); const f = fractions(1, p.x, '+', 1, p.y); M(f.text); M(`1 ÷ (${f.top}/${f.low}) = ${f.top > 1 ? `${f.low} ÷ ${f.top} = ` : ''}${n(ans)}`); break; }
      case 'wwo': ask(Q.wwo); M(p.m, '×', p.d, '=', p.m * p.d); M(p.m * p.d, '÷', p.n, '=', ans); break;
      case 'wal': { ask(Q.wal); const f = fractions(1, p.t, '−', 1, p.x); M(f.text); M(`1 ÷ (1/${f.low}) = ${ans}`); break; }
      case 'wpi': { ask(Q.wpi); const f = fractions(1, p.x, '−', 1, p.y); M(f.text); M(`1 ÷ (1/${f.low}) = ${ans}`); break; }
      case 'wle': { ask(Q.wle); const f = fractions(p.n, p.x, '+', p.n, p.y); M(f.text); M(`1 − ${f.top}/${f.low} = ${f.low - f.top}/${f.low}`); M(p.b + ':', `${f.low - f.top}/${f.low} × ${p.y} = ${ans}`); break; }
      /* ---- speed ---- */
      case 'ssp': ask(Q.ssp); opts = wrap(q.o, (x) => unit('kmh', x)); M(n(p.d), '÷', p.t, '=', ans); break;
      case 'sfa': ask(Q.sfa); opts = wrap(q.o, (x) => unit('km', x)); M(p.v, '×', n(p.t), '=', n(ans)); break;
      case 'sse': ask(Q.sse); M(p.v, '× 5 ÷ 18 =', ans); break;
      case 'spo': case 'sbr': case 'spa': case 'sov': {
        ask(Q[k]); const two = k === 'spa' || k === 'sov', len = k === 'spo' ? p.l : k === 'sbr' ? p.l + p.b : p.a + p.b, v = k === 'spa' ? p.v + p.w : k === 'sov' ? p.v - p.w : p.v;
        if (k === 'sbr') M(p.l, '+', p.b, '=', len); if (two) { M(p.a, '+', p.b, '=', len); M(p.v, k === 'spa' ? '+' : '−', p.w, '=', v); } M(v, '× 5 ÷ 18 =', (v * 5) / 18); M(len, '÷', (v * 5) / 18, '=', ans); break;
      }
      case 'sbo': { const d = lcm(p.v, p.w); hint = { d }; ask(Q.sbo); opts = wrap(q.o, (x) => unit('kmh', x)); M(d, '÷', p.v, '=', d / p.v); M(d, '÷', p.w, '=', d / p.w); M(`2 × ${d} ÷ (${d / p.v} + ${d / p.w}) = ${ans}`); break; }
    }
    if (!opts) {
      const money = (x) => ({ s: h.local('₹' + h.money(x)), ltr: true }), pct = (x) => ({ s: n(x) + '%', ltr: true });
      if (k === 'vsh' || k === 'pdi' || k === 'pco') opts = q.o.map(money);
      else if (k === 'ptw') opts = q.o.map(pct);
      else if (k === 'pga' || k === 'pma') opts = q.o.map((x) => ({ s: fill(x > 0 ? R.prof : R.loss, { p: Math.abs(x) }) }));
      else if (k === 'pup') opts = q.o.map((x) => ({ s: x ? fill(x > 0 ? R.up : R.down, { p: Math.abs(x) }) : R.same }));
      else if (q.t === 'age' || k === 'vte') opts = q.o.map((x) => ({ s: unit('y', x) }));
      else opts = q.o.map((x) => ({ s: typeof x === 'number' ? n(x) : x, ltr: true }));
    }
    return { parts, opts, right: q.r, hint: fill(I[hintKey], hint), steps };
  }
  /* the question as plain lines, for sharing and for the tests */
  const lines = (v) => v.parts.flatMap((x) => (x.t === 'list' ? x.l : x.t === 'pic' ? [] : [x.s])).concat(v.opts.map((o, i) => '(' + signs[i] + ') ' + o.s));
  root.RSN_TEXT = { view, lines, minus };
})(typeof window === 'undefined' ? globalThis : window);
