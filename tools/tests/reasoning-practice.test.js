/* Interaction test for Reasoning and Aptitude Practice (run by tools/verify.js in en and hi), with a second solver for every kind of question.
   From disk, without a browser: node -e "require('./tools/tests/reasoning-practice.test.js').disk(5000)" makes 5,000 questions per topic, solves each one again and compares the 12 languages. */
'use strict';
/* ------------------------------------------------------------------------------------------------------------------
   The second solver. It knows nothing of the engine: it reads the ENGLISH question as a person does and tries every
   choice. solve(lines, options) -> the places of the choices that fit. One and only one may fit.
   ------------------------------------------------------------------------------------------------------------------ */
const nums = (s) => (String(s).replace(/(\d),(?=\d{3}\b)/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number), near = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)), DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], DIRS = ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'];
const same = (l) => l.every((x) => near(x, l[0])), diff = (l) => l.slice(1).map((x, i) => x - l[i]), prime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; }, whole = (x) => Number.isInteger(x) && x > 0;
/* every sensible way to go on with a series; each rule must be seen at work at least twice */
function goesOn(s) {
  const out = [], d = diff(s), n = s.length, l = s[n - 1], add = (x) => { if (Number.isFinite(x) && !out.some((y) => near(x, y))) out.push(x); };
  for (let k = 1, row = s, ends = [l]; k <= 3; k++) { row = diff(row); if (row.length >= (k === 1 ? 2 : k === 2 ? 2 : 2) && same(row)) { add(ends.reduce((a, b) => a + b, 0) + row[row.length - 1]); break; } ends.push(row[row.length - 1]); }
  if (s.every((x) => x)) { const r = s.slice(1).map((x, i) => x / s[i]); if (same(r)) add(l * r[0]); const dr = diff(r); if (dr.length >= 2 && same(dr)) add(l * (r[r.length - 1] + dr[0])); if (r.length >= 4 && r.every((x, i) => i < 2 || near(x, r[i - 2]))) add(l * r[r.length - 2]); }
  if (n >= 4 && d[0]) { const a = d[1] / d[0], b = s[1] - a * s[0]; if (s.slice(1).every((x, i) => near(x, a * s[i] + b))) add(a * l + b); }
  if (n >= 4 && s.every((x, i) => i < 2 || x === s[i - 1] + s[i - 2])) add(l + s[n - 2]);
  if (n >= 5 && s.every((x, i) => i < 3 || x === s[i - 1] + s[i - 2] + s[i - 3])) add(l + s[n - 2] + s[n - 3]);
  if (n >= 6) { const own = s.filter((x, i) => (n - i) % 2 === 0), other = s.filter((x, i) => (n - i) % 2 === 1), good = (q) => q.length >= 3 && (same(diff(q)) || (q.every((x) => x) && same(q.slice(1).map((x, i) => x / q[i])))); if (good(own) && good(other)) { const o = own[own.length - 1]; if (same(diff(own))) add(o + diff(own)[0]); else add((o * own[1]) / own[0]); } }
  if (d.length >= 4 && d.every((x, i) => i < 2 || x === d[i - 2])) add(l + d[d.length - 2]);
  if (d.length >= 3 && d.every((x) => x)) { const r = d.slice(1).map((x, i) => x / d[i]); if (same(r)) add(l + d[d.length - 1] * r[0]); }
  if (d.length >= 3 && d.every((x, i) => prime(x) && (!i || (x > d[i - 1] && ![...Array(x - d[i - 1] - 1)].some((_, k) => prime(d[i - 1] + k + 1)))))) { let x = d[d.length - 1] + 1; while (!prime(x)) x++; add(l + x); }
  if (s.every((x, i) => prime(x) && (!i || (x > s[i - 1] && ![...Array(x - s[i - 1] - 1)].some((_, k) => prime(s[i - 1] + k + 1)))))) { let x = l + 1; while (!prime(x)) x++; add(x); }
  return out;
}
/* words in code: plain or backwards, each letter as it is or its partner from the other end, then steps that are equal, take turns or grow */
const at = (c) => c.charCodeAt(0) - 64, chr = (n) => String.fromCharCode(((((n - 1) % 26) + 26) % 26) + 65);
function codes(word, code, ask) {
  const out = new Set(); if (word.length !== code.length || ask.length !== word.length) return out;
  for (const rev of [0, 1]) for (const opp of [0, 1]) {
    const read = (w) => (rev ? [...w].reverse() : [...w]).map((c) => (opp ? 27 - at(c) : at(c))), a = read(word), st = [...code].map((c, i) => (((at(c) - a[i]) % 26) + 26) % 26).map((x) => (x > 13 ? x - 26 : x));
    const steady = st.every((x) => x === st[0]), turns = st.length > 3 && st.every((x, i) => i < 2 || x === st[i - 2]), grows = st.every((x, i) => i < 2 || x - st[i - 1] === st[1] - st[0]); if (steady || turns || grows) out.add(read(ask).map((x, i) => chr(x + st[i])).join(''));
  }
  return out;
}
/* a family from its sentences: parents, brothers and sisters, couples, men and women, until nothing new follows */
function family(facts) {
  const par = new Set(), sib = new Set(), sp = new Set(), sex = {}, k = (a, b) => a + b; let bad = false; const is = (p, g) => { if (sex[p] && sex[p] !== g) bad = true; sex[p] = g; };
  for (const [a, w, b] of facts) { if (w === 'father' || w === 'mother') par.add(k(a, b)); if (w === 'son' || w === 'daughter') par.add(k(b, a)); if (w === 'brother' || w === 'sister') { sib.add(k(a, b)); sib.add(k(b, a)); } if (w === 'husband' || w === 'wife') { sp.add(k(a, b)); sp.add(k(b, a)); } is(a, ['father', 'son', 'brother', 'husband'].includes(w) ? 'M' : 'F'); }
  const all = [...new Set(facts.flatMap(([a, , b]) => [a, b]))];
  for (let size = -1; size !== par.size + sib.size + sp.size + Object.keys(sex).length;) {
    size = par.size + sib.size + sp.size + Object.keys(sex).length;
    for (const [a, b] of [...sib]) { for (const p of all) if (par.has(k(p, a))) par.add(k(p, b)); for (const c of all) if (c !== a && sib.has(k(b, c))) sib.add(k(a, c)); }
    for (const [a, b] of [...sp]) { for (const c of all) if (par.has(k(a, c))) par.add(k(b, c)); if (sex[a]) is(b, sex[a] === 'M' ? 'F' : 'M'); }
    for (const p of all) for (const a of all) if (par.has(k(p, a))) for (const b of all) { if (a !== b && par.has(k(p, b))) { sib.add(k(a, b)); sib.add(k(b, a)); } if (p !== b && par.has(k(b, a))) { sp.add(k(p, b)); sp.add(k(b, p)); } }
  }
  if (all.some((a) => par.has(k(a, a)) || sib.has(k(a, a)) || sp.has(k(a, a)))) bad = true;
  const P = (a, b) => par.has(k(a, b)), S = (a, b) => sib.has(k(a, b)), C = (a, b) => sp.has(k(a, b)), some = (f) => all.some(f), M = (a) => sex[a] === 'M', F = (a) => sex[a] === 'F';
  const uncle = (a, b) => some((p) => P(p, b) && (S(a, p) || some((q) => C(a, q) && S(q, p)))), nephew = (a, b) => some((p) => P(p, a) && (S(p, b) || some((q) => C(q, b) && S(p, q)))), grand = (a, b) => some((p) => P(a, p) && P(p, b)), law = (a, b) => some((q) => C(q, b) && P(a, q)), child = (a, b) => some((q) => P(b, q) && C(a, q));
  const MEANS = { Father: [P, M], Mother: [P, F], Son: [(a, b) => P(b, a), M], Daughter: [(a, b) => P(b, a), F], Brother: [S, M], Sister: [S, F], Husband: [C, M], Wife: [C, F], Grandfather: [grand, M], Grandmother: [grand, F], Grandson: [(a, b) => grand(b, a), M], Granddaughter: [(a, b) => grand(b, a), F], Uncle: [uncle, M], Aunt: [uncle, F], Nephew: [nephew, M], Niece: [nephew, F], 'Father-in-law': [law, M], 'Mother-in-law': [law, F], 'Son-in-law': [child, M], 'Daughter-in-law': [child, F] };
  return { bad, sex, holds: (word, a, b) => { const m = MEANS[word]; if (!m) throw new Error('unknown family word: ' + word); return m[0](a, b) && m[1](a); } };
}
const orders = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])));
/* the place of the one that differs, when the other three are the same; share: only when the three HAVE the property (that a formula fits one pair alone says nothing) */
const lonely = (v, share) => { const one = v.map((x) => v.filter((y) => y === x).length); return one.filter((c) => c === 1).length === 1 && one.filter((c) => c === 3).length === 3 && (!share || v.filter((x) => x === 'true').length === 3) ? one.indexOf(1) : -1; };

function solve(lines, options) {
  const text = lines.join(' '), last = lines[lines.length - 1], N = nums(text), fits = (f) => options.map((o, i) => (f(o, nums(o)[0]) ? i : -1)).filter((i) => i >= 0); let m;
  const times = (s) => (s.includes('twice') ? 2 : +/(\d+) times as old/.exec(s)[1]);
  /* series, codes */
  if (/Which number comes next/.test(text)) { const s = nums(last), next = goesOn(s); return fits((o, x) => next.some((y) => near(x, y))); }
  if ((m = /In a secret code, ([A-Z]+) is written as ([A-Z]+)\. How is ([A-Z]+) written/.exec(text))) { const c = codes(m[1], m[2], m[3]); return fits((o) => c.has(o)); }
  if ((m = /In a secret code, ([A-Z]+) is (\d+) and ([A-Z]+) is (\d+)\. What is ([A-Z]+)/.exec(text))) { const f = [(c) => at(c), (c) => 27 - at(c)].map((g) => (w) => [...w].reduce((a, c) => a + g(c), 0)).filter((g) => g(m[1]) === +m[2] && g(m[3]) === +m[4]).map((g) => g(m[5])); return fits((o, x) => f.includes(x)); }
  /* directions: walk the way */
  if (/^You are looking|^Walk/.test(text)) {
    let d = 0, x = 0, y = 0; const parts = text.split('. ');
    for (const p of parts) { if ((m = /towards the (\w+)/.exec(p))) d = ['north', 'east', 'south', 'west'].indexOf(m[1]); if (/^Turn right/.test(p)) d = (d + 1) % 4; if (/^Turn left/.test(p)) d = (d + 3) % 4; if (/^Turn around/.test(p)) d = (d + 2) % 4; if (/alk /.test(p)) { const w = nums(p)[0]; x += [0, 1, 0, -1][d] * w; y += [1, 0, -1, 0][d] * w; } }
    if (/are you looking now/.test(text)) return fits((o) => o === DIRS[d * 2]); if (/How far/.test(text)) return fits((o, v) => near(v, Math.hypot(x, y)));
    if (!x && !y) return []; const deg = (Math.atan2(x, y) * 180) / Math.PI, where = DIRS[(x && y ? (x > 0 ? (y > 0 ? 1 : 3) : y > 0 ? 7 : 5) : x ? (x > 0 ? 2 : 6) : y > 0 ? 0 : 4)]; if (x && y && (Math.abs(((deg % 90) + 90) % 90) < 1e-9)) return []; return fits((o) => o === where);
  }
  /* family */
  if ((m = /How is (\w) related to (\w)\?/.exec(last))) {
    const facts = []; if (/^A . B: /.test(lines[0])) { const sign = {}; for (const l of lines) { const q = /^A (.) B: A is the (\w+) of B\.$/.exec(l); if (q) sign[q[1]] = q[2]; } const chain = lines[lines.length - 2].split(' '); for (let i = 0; i + 2 < chain.length; i += 2) facts.push([chain[i], sign[chain[i + 1]], chain[i + 2]]); }
    else for (const l of lines) { const q = /^(\w) is the (\w+) of (\w)\.$/.exec(l); if (q) facts.push([q[1], q[2], q[3]]); }
    const f = family(facts); if (f.bad || !facts.length) return []; return fits((o) => f.holds(o, m[1], m[2]));
  }
  /* a row of people: build it and count */
  if (/^In a row, .*change places/.test(text)) { const [, b, c] = N; return fits((o, n) => { const row = [...Array(n).keys()], place = n - b; return place >= 0 && N[0] <= n && N[0] - 1 !== place && row[place] === c - 1; }); }
  if (/^In a row, /.test(text)) return fits((o, n) => [...Array(n).keys()].filter((i) => i + 1 === N[0] && n - i === N[1]).length === 1);
  if (/How many people are between them/.test(text)) { const [n, a, b] = N, i = a - 1, j = n - b; if (!(i < j)) return []; return fits((o, x) => [...Array(n).keys()].filter((p) => p > i && p < j).length === x); }
  if (/What is the place of/.test(text)) { const [n, a] = N; return fits((o, x) => [...Array(n).keys()].reverse().indexOf(a - 1) + 1 === x); }
  if ((m = /^These \d+ people have different heights: (.+)\.$/.exec(lines[0]))) {
    const who = m[1].split(', '), rules = lines.slice(1, -1).map((l) => { const q = /^(\w) is (taller|shorter) than (\w)\.$/.exec(l); return q[2] === 'taller' ? [q[1], q[3]] : [q[3], q[1]]; }), ok = orders(who).filter((o) => rules.every(([a, b]) => o.indexOf(a) < o.indexOf(b)));
    const place = /tallest/.test(last) ? 0 : /shortest/.test(last) ? who.length - 1 : (who.length - 1) / 2, can = new Set(ok.map((o) => o[place])); return can.size === 1 ? fits((o) => can.has(o)) : [];
  }
  if ((m = /^\d+ people sit in a row: (.+)\. Left and right/.exec(lines[0]))) {
    const who = m[1].split(', '), n = who.length, rules = lines.slice(1, -1).map((l) => {
      let q; if ((q = /^(\w) sits at the (left|right) end\.$/.exec(l))) return (o) => o[q[2] === 'left' ? 0 : n - 1] === q[1]; if ((q = /^(\w) sits exactly in the middle\.$/.exec(l))) return (o) => o[(n - 1) / 2] === q[1]; if ((q = /^(\w) does not sit at an end\.$/.exec(l))) return (o) => o[0] !== q[1] && o[n - 1] !== q[1];
      if ((q = /^(\w) and (\w) sit next to each other\.$/.exec(l))) return (o) => Math.abs(o.indexOf(q[1]) - o.indexOf(q[2])) === 1; if ((q = /^(\w) sits directly to the (left|right) of (\w)\.$/.exec(l))) return (o) => o.indexOf(q[1]) - o.indexOf(q[3]) === (q[2] === 'left' ? -1 : 1);
      if ((q = /^Exactly (one person sits|\d+ people sit) between (\w) and (\w)\.$/.exec(l))) return (o) => Math.abs(o.indexOf(q[2]) - o.indexOf(q[3])) - 1 === (/one/.test(q[1]) ? 1 : parseInt(q[1], 10)); if ((q = /^(\w) sits somewhere to the left of (\w)\.$/.exec(l))) return (o) => o.indexOf(q[1]) < o.indexOf(q[2]); throw new Error('unknown sentence: ' + l);
    }), ok = orders(who).filter((o) => rules.every((r) => r(o))); if (ok.length !== 1) return []; const o = ok[0];
    const r = /exactly in the middle/.test(last) ? o[(n - 1) / 2] : /left end/.test(last) ? o[0] : /right end/.test(last) ? o[n - 1] : (m = /directly to the (left|right) of (\w)/.exec(last)) && o[o.indexOf(m[2]) + (m[1] === 'left' ? -1 : 1)]; return fits((x) => x === r);
  }
  /* odd one out: whatever three of the four share, the fourth must always be the same one */
  if (/Three of these belong together/.test(text)) {
    let F, G = []; if (options.every((o) => /^\d+$/.test(o))) { G = [...Array(12).keys()].map((k) => (o) => +o % (k + 13) === 0); F = [...Array(11).keys()].map((k) => (o) => +o % (k + 2) === 0).concat([(o) => Number.isInteger(Math.sqrt(+o)), (o) => near(Math.cbrt(+o), Math.round(Math.cbrt(+o))), (o) => prime(+o)]); }
    else if (options.every((o) => /^[A-Z]+$/.test(o))) F = [(o) => diff([...o].map(at)).join(), (o) => o.length, (o) => /[AEIOU]/.test(o), (o) => o.replace(/[^AEIOU]/g, '').length];
    else { const rule = []; for (let c = -6; c <= 6; c++) { for (let k = 1; k <= 12; k++) rule.push((n) => k * n + c); rule.push((n) => n * n + c, (n) => n ** 3 + c); } rule.push((n) => n * n + n, (n) => n * n - n, (n) => n ** 3 + n, (n) => n ** 3 - n); F = []; G = rule.map((r) => (o) => { const [a, b] = o.split(' : ').map(Number); return r(a) === b; }); }
    const hit = new Set([...F.map((f) => lonely(options.map((o) => String(f(o))))), ...G.map((f) => lonely(options.map((o) => String(f(o))), true))].filter((i) => i >= 0)); return [...hit];
  }
  /* clocks and calendars */
  if ((m = /two hands of a clock at (\d+):(\d+)/.exec(text))) { const min = (m[1] % 12) * 60 + +m[2], big = (min * 6) % 360, small = min / 2, d = Math.abs(big - small); return fits((o, x) => near(x, Math.min(d, 360 - d))); }
  if ((m = /Today is (\w+)\. Which day (will it be in|was it) (\d+) days/.exec(text))) { const d = new Date(Date.UTC(2023, 0, 1 + DAYS.indexOf(m[1]) + (m[2] === 'was it' ? -m[3] : +m[3]))); return fits((o) => o === DAYS[d.getUTCDay()]); }
  if ((m = /^(.+) is a (\w+)\. Which day of the week is (.+)\?/.exec(text))) { const day = (s) => new Date(s.replace(/(\d+)(?:st|nd|rd|th)/, '$1') + ' UTC').getUTCDay(); if (DAYS[day(m[1])] !== m[2]) return []; return fits((o) => o === DAYS[day(m[3])]); }
  if (/leap year/.test(text)) return fits((o, y) => new Date(Date.UTC(y, 1, 29)).getUTCMonth() === 1);
  if ((m = /seems to show (\d+):(\d+)/.exec(text))) { const hands = (h, mi) => [(h % 12) * 30 + mi / 2, mi * 6], turn = ([a, b]) => [(360 - a) % 360, (360 - b) % 360], see = hands(+m[1], +m[2]); return fits((o) => { const [h, mi] = o.split(':').map(Number), r = turn(hands(h, mi)); return near(r[0], see[0]) && near(r[1], see[1]); }); }
  /* ages: put every choice in, all ages must be whole years above 0 */
  const ages = (...l) => l.every(whole);
  if (/The ages of \w and \w are in the ratio/.test(text)) { const [a, b, s] = N; return fits((o, x) => ages(x, s - x) && x * b === (s - x) * a); }
  if (/Today a father is/.test(text)) { const [p, q] = text.split('In '), k = times(p), j = times('In ' + q), n = nums(q)[0]; return fits((o, x) => ages(x, k * x) && k * x + n === j * (x + n)); }
  if (/years ago a father was/.test(text)) { const n = N[0], k = times(text.split('. ')[0]), s = N[N.length - 1]; return fits((o, x) => ages(x, s - x, s - x - n) && x - n === k * (s - x - n)); }
  if (/^Today the ages of/.test(text)) { const [a, b, n, c, d] = N; return fits((o, x) => ages(x, (x * b) / a) && near((x + n) * d, ((x * b) / a + n) * c)); }
  if (/older than .* years ago/.test(text)) { const [d, n] = N, k = times(text.split('. ')[1]); return fits((o, x) => ages(x, x - d, x - d - n) && x - n === k * (x - d - n)); }
  if (/older than .*add up to/.test(text)) { const [d, s] = N; return fits((o, x) => ages(x, x - d) && x + (x - d) === s); }
  /* ratio and average */
  if (/What is the average of these/.test(text)) { const l = nums(last); return fits((o, x) => near(l.reduce((a, b) => a + b - x, 0), 0)); }
  if (/ share .* in the ratio/.test(text)) { const [n, a, b] = N; return fits((o, x) => near(x * b, (n - x) * a)); }
  if (/One number is taken out/.test(text)) { const [n, a, b] = N; return fits((o, x) => near((n * a - x) / (n - 1), b)); }
  if (/When the teacher is counted/.test(text)) { const [n, a, b] = N; return fits((o, x) => whole(x) && x > 20 && x < 80 && near((n * a + x) / (n + 1), b)); }
  if (/What is A : B : C/.test(text)) { const [a, b, c, d] = N; return fits((o) => { const [x, y, z] = nums(o); return x * b === y * a && y * d === z * c; }); }
  if (/litres of a mixture|liters of a mixture/.test(text)) { const [n, a, b, c, d] = N, milk = (n * a) / (a + b), w = n - milk; return fits((o, x) => x > 0 && near(milk * d, (w + x) * c)); }
  /* percent */
  const pct = (o, x) => (/loss|lower/.test(o) ? -x : /same/i.test(o) ? 0 : x) / 100;
  if (/^What is \d+(\.\d+)?% of/.test(text)) { const [p, n] = N; return fits((o, x) => near(x, (n / 100) * p)); }
  if (/is bought for/.test(text)) { const [a, b] = N; return fits((o, x) => near(a + a * pct(o, x), b)); }
  if (/There is a discount of .* How much do you pay/.test(text)) { const [n, p] = N; return fits((o, x) => near(x + (n * p) / 100, n)); }
  if (/makes a profit of/.test(text)) { const [s, p] = N; return fits((o, x) => near(x + (x * p) / 100, s)); }
  if (/A price goes up by/.test(text)) { const [p, q] = N, up = 250 + 2.5 * p, end = up - (up * q) / 100; return fits((o, x) => near(250 + 250 * pct(o, x), end)); }
  if (/Two discounts/.test(text)) { const [p, q] = N, a = 250 - 2.5 * p, end = a - (a * q) / 100; return fits((o, x) => near(250 - 2.5 * x, end)); }
  if (/more than it cost/.test(text)) { const [p, q] = N, a = 250 + 2.5 * p, end = a - (a * q) / 100; return fits((o, x) => near(250 + 250 * pct(o, x), end)); }
  if (/fails by/.test(text)) { const [p, a, b] = N; return fits((o, x) => whole(x) && near((x * p) / 100, a + b)); }
  /* work: how much of the job is done after x days */
  if (/^One pipe fills/.test(text)) { const [x, y] = N; return fits((o, t) => near(t / x - t / y, 1)); }
  if (/They start together/.test(text)) { const [x, y, n] = N; return fits((o, t) => t > 0 && near(n / x + (n + t) / y, 1)); }
  if (/How many days do they need together/.test(text)) { const [x, y] = N; return fits((o, t) => near(t / x + t / y, 1)); }
  if (/workers need/.test(text)) { const [k, d, n] = N; return fits((o, t) => near(k * d, n * t)); }
  if (/together need/.test(text)) { const [t, x] = N; return fits((o, y) => y > 0 && near(t / x + t / y, 1)); }
  /* speed: metres and seconds */
  const ms = (v) => v / 3.6;
  if (/How fast is it on average/.test(text)) { const [d, t] = N; return fits((o, v) => near(v * t, d)); }
  if (/How far does it go/.test(text)) { const [v, t] = N; return fits((o, d) => near(d / v, t)); }
  if (/in one second/.test(text)) return fits((o, x) => near(x * 3.6, N[0]));
  if (/to pass a pole/.test(text)) return fits((o, s) => near(ms(N[1]) * s, N[0]));
  if (/cross a bridge/.test(text)) return fits((o, s) => near(ms(N[1]) * s, N[0] + N[2]));
  if (/towards each other/.test(text)) return fits((o, s) => near(ms(N[2]) * s + ms(N[3]) * s, N[0] + N[1]));
  if (/overtake the slower one/.test(text)) return fits((o, s) => N[1] > N[3] && near(ms(N[1]) * s - ms(N[3]) * s, N[0] + N[2]));
  if (/average speed for the whole trip/.test(text)) return fits((o, v) => near(1000 / N[0] + 1000 / N[1], 2000 / v));
  throw new Error('a question nobody can read: ' + text);
}

const DIR = require('path').join(__dirname, '../../apps/reasoning-practice/'), LANGS = 'en hi bn mr gu pa or ta te kn ml ur'.split(' '), clean = (s) => String(s || '').replace(/[\u2066\u2069]/g, '').replace(/\s+/g, ' ').trim();
/* the engine and the texts, loaded from disk into a room of their own */
function load() { const w = { }; w.window = w; const ctx = require('vm').createContext(w); for (const f of ['engine.js', 'content.js', 'words.js']) require('vm').runInContext(require('fs').readFileSync(DIR + f, 'utf8'), ctx); return ctx; }
const digitsOf = (l) => (clean(l.join(' ')).replace(/\btwice\b/g, '2').match(/\d+(?:[.:]\d+)?/g) || []).sort().join(' ');
/* many questions per topic: [how many, faults]; every eighth question also in the other eleven languages */
function disk(many = 5000, seed = 1, quiet) {
  const { RSN: R, RSN_TEXT: W } = load(), faults = []; let made = 0, words = 0;
  for (const topic of R.TOPICS) {
    const jobs = Object.keys(R.KINDS).filter((k) => R.KINDS[k][0] === topic).flatMap((k) => R.KINDS[k][1].map((l) => [k, l])); let good = 0, tries = 0;
    for (let i = 0; good < many && tries < many * 3; i++, tries++) {
      const [k, lv] = jobs[i % jobs.length], s = 1 + ((seed * 7919 + i * 104729 + topic.charCodeAt(0) * 31 + topic.charCodeAt(1)) % 2147483645), q = R.make(k, lv, s); if (!q) continue; good++; made++;
      const v = W.view(q, 'en'), lines = W.lines(v).slice(0, -4), opts = v.opts.map((o) => o.s), id = k + ' ' + lv + ' ' + s; let r; try { r = solve(lines, opts); } catch (e) { r = [e.message]; }
      if (v.opts.length !== 4 || new Set(opts).size !== 4) faults.push('four different choices: ' + id + ' ' + opts); if (r.length !== 1 || r[0] !== v.right) faults.push('one right answer: ' + id + ' | ' + lines.join(' ') + ' | ' + opts + ' | says ' + v.right + ', solver ' + r);
      if (/[-−]\d/.test(opts.join(' ')) && topic !== 'ser') faults.push('a negative choice: ' + id + ' ' + opts); if (JSON.stringify(R.make(k, lv, s)) !== JSON.stringify(q)) faults.push('the same seed: ' + id);
      if (i % 8 === 0) for (const l of LANGS) { const x = W.view(q, l), all = [...W.lines(x), x.hint, ...x.steps.map((y) => y.s || y.m || '')], text = all.join(' '); words++; if (/[{}]|undefined|NaN|null|\[object/.test(text) || all.some((y, n) => !y && n < all.length - x.steps.length)) faults.push('text ' + l + ': ' + id + ' ' + text.slice(0, 200)); if (new Set(x.opts.map((o) => o.s)).size !== 4 || x.right !== v.right) faults.push('choices ' + l + ': ' + id + ' ' + x.opts.map((o) => o.s)); if (!['cdt', 'cdb'].includes(k) && digitsOf(W.lines(x).slice(0, -4)) !== digitsOf(lines)) faults.push('numbers ' + l + ': ' + id + ' ' + digitsOf(W.lines(x).slice(0, -4)) + ' <> ' + digitsOf(lines)); }
    }
    if (good < many) faults.push('too few questions: ' + topic + ' ' + good); if (!quiet) console.log(topic, good, faults.length ? faults.length + ' faults so far' : 'fine');
  }
  if (!quiet) { console.log(made + ' questions solved a second time, ' + words + ' texts in 12 languages, ' + faults.length + ' faults'); faults.slice(0, 20).forEach((f) => console.log('  ' + f)); }
  return { made, words, faults };
}

module.exports = async function ({ page, expect, t, log }) {
  const $t = async (s) => clean(await page.textContent(s)), all = async (s) => (await page.$$eval(s, (l) => l.map((e) => e.textContent))).map(clean), n = async (s) => (await page.$$(s)).length, shown = (s) => page.isVisible(s), w = (k, v) => clean(t(k, v)), S = () => page.evaluate(() => window.__appTest.S()), view = (k) => page.click('.edu-views [data-view="' + k + '"]'), ready = () => page.waitForFunction(() => window.__appTest), pick = (s, v) => page.selectOption(s, String(v)), ABC = 'abcd';
  /* ---- the questions themselves, from disk (the long run of 5,000 per topic is done by hand, see above) ---- */
  { const d = disk(300, 5, true); expect(!d.faults.length && d.made === 13 * 300, 'every question has one right answer: ' + d.faults.slice(0, 3).join(' || ')); log(d.made + ' questions solved a second time, ' + d.words + ' texts read in 12 languages'); }
  /* ---- wording that was once wrong ---- */
  { const X = load(), W = X.RSN_TEXT, U = (() => { const o = {}; o.window = o; require('vm').runInContext(require('fs').readFileSync(DIR + 'strings.js', 'utf8'), require('vm').createContext(o)); return o.APP_STRINGS; })(), some = (k, lv, many, f) => { let n = 0; for (let s = 1; n < many && s < 4000; s++) { const q = X.RSN.make(k, lv, s); if (q && f(q) !== false) n++; } expect(n === many, 'enough questions of ' + k + ': ' + n); };
    for (const l of LANGS) expect(U[l].solution && U[l].solution !== U[l].mode_practice && U[l].e_run && U[l].e_run.includes(U[l].res_new), 'the solution has its own word, and the button is named as it is written: ' + l);
    /* a place in a row: “the 5th place” and “at the 5th place” are two forms in Hindi, Marathi, Gujarati and Punjabi */
    some('osw', 2, 20, (q) => { const h = (l) => W.view(q, l).hint; expect(/स्थान बाएँ से \S+वाँ|स्थान बाएँ से (पहला|दूसरा|तीसरा|चौथा|छठा)/.test(h('hi')) && !/जगह/.test(h('hi')) && !/ਥਾਂ ਖੱਬੇ/.test(h('pa')) && !/جگہ/.test(h('ur').split('۔').slice(-2)[0]), 'the ordinal fits its word: ' + h('hi') + ' | ' + h('pa') + ' | ' + h('ur')); });
    /* Punjabi: on = ’ਤੇ, and = ਤੇ */
    for (const [k, lv] of [['osw', 2], ['ohe', 1], ['sea', 1]]) some(k, lv, 10, (q) => { const v = W.view(q, 'pa'), s = [...W.lines(v), v.hint].join(' '); expect(!/ਸਥਾਨ ਤੇ/.test(s), 'on, not and: ' + s); });
    /* the mirror clock: medium with steps of five minutes, hard with every minute */
    for (const [lv, five] of [[1, true], [2, false]]) some('cmi', lv, 15, (q) => expect((q.p.m % 5 === 0) === five, 'mirror clock, level ' + lv + ': ' + q.p.t));
    /* the family picture: the person at the start is a man or a woman as soon as the sentences say so */
    some('rel', 1, 40, (q) => { const v = W.view(q, 'en'), me = q.p.y, pic = v.steps.find((x) => x.pic).pic, all = W.lines(v).join(' '), says = new RegExp('\\b' + me + ' is the (\\w+) of').exec(all), other = new RegExp('is the (husband|wife) of ' + me + '\\b').exec(all), man = says ? /father|son|brother|husband/.test(says[1]) : other ? other[1] === 'wife' : null; expect(pic.man === man, 'man or woman: ' + pic.man + ' ' + all); });
    /* square numbers in a series: the way with the steps is shown too, and its sum is true */
    some('ser', 1, 12, (q) => { if (!q.p || q.p.rule !== 'sq') return false; const v = W.view(q, 'en'), m = v.steps.map((x) => x.m || '').map((x) => /^(\d+) \+ (\d+) = (\d+)$/.exec(x)).find(Boolean); expect(m && +m[1] + +m[2] === +m[3] && String(v.opts[v.right].s) === m[3], 'the steps of a series of squares: ' + JSON.stringify(v.steps)); }); }
  const R = load(), lang = await page.evaluate(() => EDU.lang); /* amounts on the page have their comma: ₹1,050 */
  const see = (q, l) => R.RSN_TEXT.view(q, l, { num: (x) => String(x).replace('-', '−'), money: (x) => Number(x).toLocaleString('en-IN'), local: (s) => s, date: null });
  /* what stands on the screen = what the engine made, in this language */
  const now = async () => { const q = (await S()).q; return R.RSN.make(q.k, q.lv, q.seed); }, wrongOf = (q) => (q.r + 1) % 4, opt = (i) => '#q-box .rp-opt[data-i="' + i + '"]';

  const wide = page.viewportSize(); await page.setViewportSize({ width: 390, height: 844 });
  /* ---- practice: first look, hint, right, wrong ---- */
  expect(await shown('#q-box .rp-opt') && (await n('#q-box .rp-opt')) === 4 && (await $t('#q-box .rp-ask')).length > 5 && !await shown('#q-go') && !await shown('#q-sol') && !await shown('#q-weak'), 'the first question stands there at once');
  expect((await n('#q-topic option')) === 17 && (await all('#q-topic option')).every(Boolean) && (await n('#q-lv button')) === 3, 'topics and levels');
  let q = await now(), v = see(q, lang); expect((await all('#q-box .rp-opt bdi')).join('|') === v.opts.map((o) => clean(o.s)).join('|'), 'the four choices as the engine made them');
  await page.click('#q-hint'); expect(await $t('#q-tip') === clean(v.hint) && await page.getAttribute('#q-hint', 'aria-expanded') === 'true', 'the hint'); await page.click('#q-hint'); expect(!await shown('#q-tip'), 'and away again');
  await page.click(opt(q.r)); expect(await $t('#q-say') === w('correct') && await shown('#q-go') && await shown('#q-sol') && (await n('#q-sol p')) >= 2 && (await n('#q-box .rp-ok')) === 1 && !(await n('#q-box .rp-no')) && !await shown('#q-help'), 'right: said, with the solution');
  expect(await $t('#q-count') === w('right_of', { n: 1, k: 1 }) && await page.evaluate(() => document.activeElement.id === 'q-next'), 'counted, and the cursor is on Next'); await page.evaluate(() => document.querySelector('#q-box .rp-opt').click()); expect((await S()).hist[q.t].length === 1, 'an answered question cannot be answered again');
  await page.keyboard.press('Enter'); expect(!await shown('#q-sol') && (await n('#q-box .rp-opt:disabled')) === 0, 'Enter brings the next one'); q = await now(); v = see(q, lang);
  await page.keyboard.press(String(wrongOf(q) + 1)); expect((await $t('#q-say')).startsWith(w('wrong')) && (await $t('#q-say')).includes(w('correct_was', { a: '(' + ABC[q.r] + ') ' + v.opts[q.r].s })) && (await n('#q-box .rp-no')) === 1 && (await n('#q-box .rp-ok')) === 1, 'the keys 1 to 4; wrong: the right answer is said');
  { const kind = q.k; let back = 0; for (let i = 1; i <= 4 && !back; i++) { await page.click('#q-next'); const x = await now(), again = await shown('#q-again'); if (again) { back = i; expect(x.k === kind && await $t('#q-again') === w('again'), 'one of the same kind comes back'); } await page.click(opt(x.r)); } expect(back === 3, 'three questions later: ' + back); }
  await page.click('#q-next'); q = await now(); await page.click('#q-show'); expect(await $t('#q-say') === w('correct_was', { a: '(' + ABC[q.r] + ') ' + see(q, lang).opts[q.r].s }) && await shown('#q-sol') && (await S()).hist[q.t].slice(-1)[0] === 0, 'show the answer counts as not known');

  /* every topic, every level: a picture or lines in the solution, and nothing is left unwritten */
  for (const topic of R.RSN.TOPICS) { await page.evaluate(() => { window.__appTest.S().redo.length = 0; }); /* a missed question of before would come back here */ await pick('#q-topic', topic); for (let lv = 0; lv < 3; lv++) { await page.click('#q-lv button:nth-child(' + (lv + 1) + ')'); q = await now(); expect(q.t === topic && q.lv === lv, 'topic ' + topic + ', level ' + lv + ': ' + q.t + q.lv); await page.click('#q-show'); const s = await $t('#v-prac .rp-main'); expect(!/[{}]|undefined|NaN/.test(s) && (await n('#q-sol p, #q-sol svg')) >= 2, 'written out: ' + topic + ' ' + s.slice(0, 200)); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no wider than the screen: ' + topic + lv); } }
  /* all five pictures can be drawn */
  { const seen = new Set(); for (const [k, lv] of [['sea', 1], ['ddi', 1], ['rel', 2], ['can', 1], ['cmi', 1], ['oga', 1]]) for (let s = 1; s <= 25; s++) { const p = await page.evaluate(([a, b, c]) => { const x = window.__appTest.make(a, b, c); if (!x) return []; return window.__appTest.view(x).steps.filter((y) => y.pic).map((y) => { const e = window.RSN_DRAW(y.pic); return [y.pic.t, /NaN|undefined/.test(e.outerHTML) || e.childElementCount < 3 ? e.outerHTML.slice(0, 200) : '']; }); }, [k, lv, s]); for (const [a, bad] of p) { seen.add(a); expect(!bad, 'picture ' + a + ': ' + bad); } } expect(seen.size === 5, 'pictures: ' + [...seen]); }

  /* the words left and right under the row of seats are inside the picture, left on the left side, also in Urdu */
  { await page.evaluate(() => EDU.setLang('ur')); await pick('#q-topic', 'sea'); const box = await page.evaluate(() => { const s = document.querySelector('#q-box svg.rp-pic'), o = s.getBoundingClientRect(), [a, b] = [...s.querySelectorAll('text.side')].map((e) => e.getBoundingClientRect()); return { in: a.left >= o.left - 1 && b.right <= o.right + 1 && a.left < b.left && a.right < b.left, a: s.querySelectorAll('text.side')[0].textContent }; }); expect(box.in && /بائیں/.test(box.a), 'left and right under the seats in Urdu: ' + JSON.stringify(box)); await page.evaluate((l) => EDU.setLang(l), lang); }

  /* on a computer the topics stand in a list beside the question */
  await page.setViewportSize({ width: 1280, height: 900 }); expect(await shown('#side') && !await shown('#q-topic') && (await n('#side .rp-t')) === 15, 'the list of topics beside the question'); await page.click('#side [data-t="clk"]'); expect((await now()).t === 'clk' && await page.getAttribute('#side [data-t="clk"]', 'aria-pressed') === 'true' && await page.inputValue('#q-topic') === 'clk', 'a topic from the list'); await page.setViewportSize({ width: 390, height: 844 });
  /* a reload brings the same question back */
  await pick('#q-topic', 'sea'); { const a = await S(); await page.reload(); await ready(); const b = await S(); expect(JSON.stringify(a.q) === JSON.stringify(b.q) && b.topic === 'sea' && await page.inputValue('#q-topic') === 'sea' && (await n('#q-box .rp-list li')) >= 2, 'the same question after a reload'); }

  /* ---- timed test ---- */
  await view('v_test'); expect(await page.inputValue('#s-n') === '20' && await page.inputValue('#s-min') === '20' && await page.inputValue('#s-r') === '1' && await page.inputValue('#s-w') === '1', 'defaults: 20 questions, 20 minutes, +1, −0.25');
  await pick('#s-topic', 'rea'); await pick('#s-n', 10); await pick('#s-min', 5); await pick('#s-r', 2); await pick('#s-w', 3); await pick('#s-lv', 1);
  const link1 = await page.evaluate(() => { const s = window.__appTest.S().set; s.topics = window.RSN.REASONING.slice(); return window.__appTest.link(s); }); await page.click('#s-go'); let run = (await S()).run; const paper = R.RSN.paper(run.seed, 10, R.RSN.REASONING, 1);
  expect(run.n === 10 && run.lv === 1 && run.topics.length === 8 && (await n('#t-grid button')) === 10 && /^[45]:\d\d$/.test(await $t('#t-time')) && await page.isDisabled('#t-prev') && await page.isDisabled('#t-clear'), 'the test runs: ' + await $t('#t-time')); expect((await all('#t-box .rp-opt bdi')).join('|') === see(paper[0], lang).opts.map((o) => clean(o.s)).join('|'), 'the paper of this number');
  const tick = (i) => page.click('#t-box .rp-opt[data-i="' + i + '"]');
  /* 6 right, 2 wrong, 2 left out, one flag: 6 x 2 - 2 x 0.5 = 11 of 20 */
  for (let i = 0; i < 10; i++) { if (i < 6) await tick(paper[i].r); else if (i < 8) await tick(wrongOf(paper[i])); if (i === 2) { await tick(paper[2].r); expect((await S()).run.ans[2] === -1, 'a second touch takes the answer away'); await tick(paper[2].r); await page.click('#t-clear'); expect((await S()).run.ans[2] === -1 && await page.isDisabled('#t-clear'), 'remove my answer'); await page.keyboard.press(String(paper[2].r + 1)); } if (i === 8) await page.click('#t-flag'); expect(!(await n('#t-box .rp-ok, #t-box .rp-no')), 'nothing is given away during the test'); if (i < 9) await page.click('#t-next'); }
  expect(await page.isDisabled('#t-next') && await $t('#t-no-of') === w('q_of', { n: 10, total: 10 }), 'the last question'); { await page.reload(); await ready(); run = (await S()).run; expect(await shown('#t-run') && run.ans.filter((a) => a >= 0).length === 8 && run.at === 9 && run.flag[8] === 1, 'a reload loses nothing'); }
  await page.click('#t-pal summary'); expect((await n('#t-grid .has')) === 8 && (await n('#t-grid .look')) === 1 && (await page.getAttribute('#t-grid button:nth-child(9)', 'aria-label')).includes(t('flag')), 'the list of all questions'); await page.click('#t-grid button:nth-child(9)'); expect((await S()).run.at === 8 && await page.getAttribute('#t-flag', 'aria-pressed') === 'true', 'jumps to question 9');
  await page.click('#t-end'); expect(await shown('#t-ask') && (await $t('#t-left')).includes(w('n_skipped', { n: 2 })), 'asks before the end and says what is open'); await page.click('#t-no'); expect(!await shown('#t-ask') && !!(await S()).run, 'go on'); await page.click('#t-end'); await page.click('#t-yes');
  expect(await $t('#r-score') === w('marks_of', { n: '11', k: '20' }), 'marks with minus: ' + await $t('#r-score')); { const st = (await all('#r-stats li')).join('|'); expect([['n_correct', 6], ['n_wrong', 2], ['n_skipped', 2]].every(([k, x]) => st.includes(w(k, { n: x }))) && !await shown('#r-up'), 'right, wrong, left out: ' + st); }
  expect((await n('#r-all details')) === 10 && (await n('#r-all details.rp-ok')) === 6 && (await n('#r-topics .rp-t')) === 8, 'every question in the result'); await page.click('#r-all details:nth-child(7) summary'); await page.waitForSelector('#r-all details:nth-child(7) .rp-sol'); { const s = await $t('#r-all details:nth-child(7)'); expect(s.includes(w('correct_was', { a: '(' + ABC[paper[6].r] + ') ' + see(paper[6], lang).opts[paper[6].r].s })) && !/[{}]|undefined/.test(s), 'the wrong one with its solution: ' + s.slice(0, 160)); }
  await page.reload(); await ready(); expect(await shown('#t-res') && await $t('#r-score') === w('marks_of', { n: '11', k: '20' }), 'the result is still there after a reload');
  /* below zero, and time up while the page was closed */
  await page.click('#r-new'); expect(await shown('#t-set') && await page.inputValue('#s-topic') === 'rea', 'back to the settings, as before'); await pick('#s-w', 4); await pick('#s-r', 1); await page.click('#s-go'); run = (await S()).run; const p2 = R.RSN.paper(run.seed, 10, R.RSN.REASONING, 1); expect(JSON.stringify(p2) !== JSON.stringify(paper), 'a new test has new questions'); for (let i = 0; i < 3; i++) { await tick(wrongOf(p2[i])); await page.click('#t-next'); }
  await page.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.includes('reasoning-practice') && localStorage.getItem(x).includes('"run"')), o = JSON.parse(localStorage.getItem(k)), s = o.run ? o : o.v || o; s.run.start -= 6 * 60000; localStorage.setItem(k, JSON.stringify(o)); }); await page.reload(); await ready(); expect(await shown('#t-res') && await shown('#r-up') && await $t('#r-score') === w('marks_of', { n: '−3', k: '10' }) && (await all('#r-stats li')).join('|').includes('5:00'), 'the clock went on while the page was closed: ' + await $t('#r-score'));

  /* no word of a choice is broken on a small phone, also right after a reload in the test and after the phone was turned */
  { await page.click('#r-new'); await page.setViewportSize({ width: 360, height: 640 }); await pick('#s-topic', 'clk'); await pick('#s-n', 25); await page.click('#s-go'); const at = await page.evaluate(() => { const T = window.__appTest.T(); return T.list.findIndex((x) => /^cd/.test(x.k)); }); expect(at >= 0, 'a question about weekdays'); for (let i = 0; i < at; i++) await page.click('#t-next');
    const broken = () => page.$$eval('#t-box .rp-opt bdi', (l) => l.filter((e) => !/\s/.test(e.textContent.trim()) && new Set([...e.getClientRects()].map((x) => Math.round(x.top))).size > 1).map((e) => e.textContent)); expect(!(await broken()).length, 'a broken word: ' + await broken()); await page.reload(); await ready(); expect(await shown('#t-run') && !(await broken()).length, 'a broken word after a reload: ' + await broken());
    await page.setViewportSize({ width: 800, height: 360 }); await page.waitForTimeout(150); expect((await n('#t-box .rp-opts.two')) === 1, 'turned: two side by side'); await page.setViewportSize({ width: 300, height: 640 }); await page.waitForTimeout(150); expect(!(await broken()).length, 'a very small screen: ' + await broken()); await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#t-end'); await page.click('#t-yes'); await page.evaluate(() => window.__appTest.S().tests.pop()); await page.click('#r-new'); await pick('#s-topic', 'rea'); await pick('#s-n', 10); }

  /* ---- the shared link: the same questions for everybody; a damaged one says so ---- */
  const hash = async (h) => { const u = page.url().split('#')[0]; await page.goto('about:blank'); await page.goto(u + h); await ready(); }; const h1 = '#' + link1.split('#')[1]; await hash(h1); expect(!page.url().includes('#p=') && await shown('#t-set') && !await shown('#s-bad') && await page.inputValue('#s-topic') === 'rea' && await page.inputValue('#s-n') === '10' && await page.inputValue('#s-min') === '5' && await page.inputValue('#s-r') === '2' && await page.inputValue('#s-w') === '3' && await page.inputValue('#s-lv') === '1', 'the link brings the settings: ' + link1);
  await page.click('#s-go'); run = (await S()).run; expect(JSON.stringify(R.RSN.paper(run.seed, run.n, run.topics, run.lv)) === JSON.stringify(paper), 'and the same questions'); await page.click('#t-end'); await page.click('#t-yes'); expect(await $t('#r-score') === w('marks_of', { n: '0', k: '20' }) && (await S()).tests.length === 3, 'an empty test: 0 marks');
  for (const bad of ['#p=', '#p=1.zz', '#p=9.1a.10.5.2.3.1.6v', '#p=1.1a.11.5.2.3.1.6v', '#p=1.<b>.10.5.2.3.1.6v', '#p=1.1a.10.5.2.3.1.zzzzzz', '#p=1.1a.10.5.2.3.7.6v']) { await hash(bad); expect(await shown('#s-bad') && await $t('#s-bad') === w('e_link'), 'a damaged link: ' + bad); }
  await page.evaluate((h) => { location.hash = h; }, h1); await page.waitForFunction(() => window.__appTest.S().set.n === 10 && !window.__appTest.S().res); expect(await shown('#t-set') && !await shown('#s-bad'), 'a link opened in the open page');

  /* a link that comes while a test is open here: that test goes on, the page says so, and the test of the link waits */
  { const saved = async (f) => { await page.evaluate((src) => { const k = Object.keys(localStorage).find((x) => x.includes('reasoning-practice') && localStorage.getItem(x).includes('"run"')), o = JSON.parse(localStorage.getItem(k)), s = o.run ? o : o.v || o; (0, eval)('(' + src + ')')(s); localStorage.setItem(k, JSON.stringify(o)); }, String(f)); }, other = '#p=1.zz.25.0.4.0.2.6v', tests0 = (await S()).tests.length, hist0 = JSON.stringify((await S()).hist);
    expect(!await shown('#t-wait'), 'no word about another test when there is none'); await page.click('#s-go'); await tick(0); const was = (await S()).run; await hash(other); let s = await S();
    expect(await shown('#t-run') && await shown('#t-wait') && await $t('#t-wait') === w('e_run') && s.run.seed === was.seed && s.run.ans[0] === 0 && s.set.n === 25 && s.set.min === 0 && s.set.lv === 2, 'an open test and a link: ' + JSON.stringify(s.set)); await hash(await page.evaluate(() => '#' + window.__appTest.link(window.__appTest.S().run).split('#')[1])); expect(!await shown('#t-wait') && await shown('#t-run') && (await S()).set.n === 25, 'the link of the open test itself changes nothing');
    /* its time ran out while the page was closed: counted, and the test of the link stands there */
    await saved((x) => { x.run.start -= 9e6; }); await hash(other); s = await S(); expect(await shown('#t-set') && !s.run && !s.res && s.tests.length === tests0 + 1 && await page.inputValue('#s-n') === '25' && await page.inputValue('#s-min') === '0' && !await shown('#t-wait') && !await shown('#s-bad'), 'an old test that ran out does not hide the test of the link');
    /* no time limit: only the time with the page open counts, also when the test is finished three days later */
    await page.click('#s-go'); expect(await $t('#t-tl') === w('no_limit'), 'no time limit'); await page.waitForTimeout(1300); await page.evaluate(() => { window.__appTest.S().run.start -= 3 * 864e5; }); await tick(1); await page.reload(); await ready(); expect(/^0:\d\d$/.test(await $t('#t-time')), 'the clock without a limit: ' + await $t('#t-time')); await page.click('#t-end'); await page.click('#t-yes'); s = await S(); expect(s.res.sec >= 1 && s.res.sec < 60 && s.tests.length === tests0 + 2, 'finished another day: ' + s.res.sec + ' s');
    await page.evaluate(([l, h]) => { const x = window.__appTest.S(); x.tests.length = l; x.hist = JSON.parse(h); }, [tests0, hist0]); await page.click('#r-new'); await pick('#s-topic', 'rea'); }

  /* ---- progress, weak topics, reset and undo ---- */
  await view('v_prog'); const h = (await S()).hist, sum = (l) => l.reduce((a, b) => a + b, 0); expect((await n('#p-list .rp-t')) === 13 && (await n('#p-last li')) === 3 && await $t('#p-last li:last-child b') === w('marks_of', { n: '11', k: '20' }), 'topics and last tests'); expect((await $t('#p-list [data-t="sea"] small')) === (h.sea ? w('right_of', { n: sum(h.sea), k: h.sea.length }) : ''), 'the share of a topic');
  await page.click('#p-reset'); expect(await shown('#p-undo') && !(await n('#p-last li')) && await $t('#p-note') === w('prog_none') && !Object.keys((await S()).hist).length, 'reset'); await page.click('#p-back'); expect((await n('#p-last li')) === 3 && JSON.stringify((await S()).hist) === JSON.stringify(h) && !await shown('#p-undo'), 'undo');
  await page.click('#p-reset'); await page.click('.edu-views [data-view="mode_practice"]'); await pick('#q-topic', 'weak'); expect(await shown('#q-weak') && await $t('#q-weak') === w('w_none'), 'no weak topics yet: said, and mixed questions');
  await pick('#q-topic', 'age'); for (let i = 0; i < 5; i++) { await page.click(opt(wrongOf(await now()))); await page.click('#q-next'); } await pick('#q-topic', 'weak'); expect(!await shown('#q-weak') && (await now()).t === 'age', 'the weak topic comes: ' + (await now()).t);

  /* ---- the sheet ---- */
  await page.reload(); await ready(); await page.evaluate(() => EDU.pane.view('v_print')); await page.waitForFunction(() => document.querySelectorAll('#sheet .rp-qs > li').length === 20); /* also when the part is opened by another way than its button */
  await view('v_print'); const sheet = async () => ({ q: await all('#sheet .rp-qs > li'), key: await all('#sheet .rp-key li') }); await pick('#w-topic', 'all'); await pick('#w-n', 30); await pick('#w-lv', 2); await page.fill('#w-no', '4711'); const a = await sheet(), P = R.RSN.paper(4711, 30, R.RSN.TOPICS, 2); expect(a.q.length === 30 && a.key.every((k, i) => k === '(' + ABC[P[i].r] + ')') && new Set(a.q).size === 30, 'thirty questions and their key');
  await page.fill('#w-no', '12'); expect((await sheet()).q[0] !== a.q[0], 'another number, other questions'); await page.fill('#w-no', '4711'); expect(JSON.stringify(await sheet()) === JSON.stringify(a), 'the same number, the same paper'); await page.fill('#w-no', '47x11'); expect(await page.inputValue('#w-no') === '4711', 'only digits'); for (const s of ['१२३४', '১২৩৪', '௧௨௩௪', '۱۲۳۴', '١٢٣٤', '൧൨൩൪']) { await page.fill('#w-no', ''); await page.fill('#w-no', s); expect(await page.inputValue('#w-no') === '1234' && (await S()).paper.no === 1234, 'digits of another keyboard: ' + s + ' ' + await page.inputValue('#w-no')); } await page.fill('#w-no', '4711'); await page.fill('#w-no', ''); await page.locator('#w-no').blur(); expect(await page.inputValue('#w-no') === '4711', 'an empty number: the old one stays');
  await page.check('#w-sol'); expect((await n('#sheet .rp-sols > li')) === 30, 'with the solutions'); await page.uncheck('#w-sol'); await page.evaluate(() => { window.__p = 0; window.print = () => { window.__p++; }; }); await page.click('#w-go'); await page.waitForFunction(() => window.__p === 1); await page.emulateMedia({ media: 'print' }); expect(await shown('#sheet .rp-qs') && await shown('#sheet .rp-key') && !await shown('#w-go') && !await shown('#q-box') && !await shown('.help') && await page.evaluate(() => getComputedStyle(document.querySelector('.rp-key-page')).breakBefore) === 'page', 'on paper: only the sheet, the key on its own page'); await page.emulateMedia({ media: 'screen' });

  /* ---- another language, a broken memory ---- */
  await page.evaluate((l) => EDU.setLang(l), lang === 'en' ? 'ta' : 'ur'); expect((await sheet()).q.length === 30 && JSON.stringify((await sheet()).key) === JSON.stringify(a.key) && (await sheet()).q[0] !== a.q[0], 'the same paper in another language'); await page.evaluate((l) => EDU.setLang(l), lang);
  for (const junk of ['{"s":7}', '{"view":"x","topic":"<b>","lv":9,"q":{"k":"zz"},"hist":{"ser":[5,"a"],"zz":[1]},"redo":[{"k":"nope"}],"run":{"v":1,"seed":5,"start":"x"},"res":{"v":1},"tests":[{"at":"<i>"}],"set":{"topics":["zz"]},"paper":[]}', 'xx']) { await page.evaluate((j) => { for (const k of Object.keys(localStorage)) if (k.includes('reasoning-practice')) localStorage.setItem(k, j); }, junk); await page.reload(); await ready(); const s = await S(); expect((await n('#q-box .rp-opt')) === 4 && !s.run && !s.res && s.topic === 'all' && !s.hist.zz, 'starts afresh with a broken memory: ' + junk.slice(0, 20)); }
  if (wide) await page.setViewportSize(wide);
  /* the picture of this test: a question with its solution */
  await page.evaluate(() => { const e = document.getElementById('q-topic'); e.value = 'sea'; e.onchange(); }); await page.click('#q-lv button:nth-child(2)'); await page.click(opt(wrongOf(await now())));
};
module.exports.seconds = 300;
module.exports.disk = disk; module.exports.solve = solve;
