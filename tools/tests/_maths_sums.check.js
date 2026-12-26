/* node tools/tests/_maths_sums.check.js [--lang hi,mr]: the maths lessons (/vedic-maths/), from disk, no browser: thousands of random questions of every lesson against ordinary
 * arithmetic, every step text with all its values, the same keys and values in all languages, and the texts in the right letters. */
const X = require('../maths'), { M, LESSONS, LANGS, T, text } = X; let bad = 0; const fail = m => { if (bad++ < 40) console.log('FAIL ' + m); };
const DAYS = [0, 1, 2, 3, 4, 5, 6].map(d => 'day' + d), root = n => n ? 1 + (n - 1) % 9 : 0;
const TRUTH = { add: p => p.a + p.b, subtract: p => p.base - p.n, fingers: p => 9 * p.n, fingers6: p => p.a * p.b, divis: p => p.k ? p.n % p.k === 0 : [2, 3, 4, 5, 6, 8, 9, 10, 11].filter(k => p.n % k === 0).join(), mul11: p => p.n * 11, mul9s: p => p.n * (10 ** p.k - 1), mul5: p => p.n * p.m, nikhilam: p => p.a * p.b, cross: p => p.a * p.b,
  sq5: p => p.n ** 2, sq50: p => p.n ** 2, sqany: p => p.n ** 2, sqrt: p => Math.sqrt(p.n), cuberoot: p => Math.round(Math.cbrt(p.n)), div9: p => Math.floor(p.n / 9) + ' r ' + p.n % 9, percent: p => p.n * p.p / 100, percentswap: p => p.n * p.p / 100, digitsum: p => p.mode === 'check' ? p.a * p.b % 9 === p.c % 9 : root(p.n),
  lines: p => p.a * p.b, lattice: p => p.a * p.b, doubling: p => p.a * p.b, abacus: p => p.n, magic: p => p.hide === undefined ? p.T : [8, 1, 6, 3, 5, 7, 4, 9, 2][p.hide] - 5 + p.T / 3, kaprekar: p => p.one ? (s => s.slice().reverse().join('') - s.join(''))(String(p.n).split('').sort()) : 6174, weekday: p => new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay() };
/* each step that is a plain sum must be true: "a × b = c", also in a row */
const val = s => { s = s.trim().replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/(\d+)²/g, '($1**2)').replace(/(\d+)³/g, '($1**3)').replace(/√(\d+)/g, 'Math.sqrt($1)').replace(/∛(\d+)/g, 'Math.cbrt($1)').replace(/\b0+(\d)/g, '$1'); return /^[\d\s.+\-*/()]+$|Math/.test(s) ? Number(new Function('return ' + s)()) : null; };
let sums = 0, qs = 0;
function look(id, p) {
  const L = M.L[id], r = L.solve(p), a = Array.isArray(r.answer) ? r.answer.join() : r.answer && typeof r.answer === 'object' ? r.answer.q + ' r ' + r.answer.r : r.answer, t = TRUTH[id](p); qs++;
  if (String(a) !== String(t) && !(typeof t === 'number' && Math.abs(a - t) < 1e-9)) fail(`${id} ${JSON.stringify(p)}: ${a}, should be ${t}`);
  for (const s of M.steps(id, text(id, 'en'), p, DAYS)) { const h = s.h.replace(/<[^>]+>/g, ''); if (/[{}]|undefined|NaN/.test(h)) fail(id + ' ' + JSON.stringify(p) + ': ' + h);
    for (const m of h.matchAll(/(?:^|[ :(])((?:[√∛]?\d[\d.]*[²³]?|\([+−] \d+\))(?: [+−×÷] (?:\d[\d.]*[²³]?|\([+−] \d+\)))*(?: = [√∛]?\d[\d.]*(?: [+−×÷] \d[\d.]*)*)+)(?=[.,: ;(]|$)/g)) { const v = m[1].replace(/\.$/, '').split('=').map(val); if (['digitsum', 'mul11', 'cross'].includes(id)) continue;        /* "+ carry 1 = 9": words inside the sum */ sums++; if (v.some(x => x === null || Math.abs(x - v[0]) > 1e-9)) fail(id + ' ' + JSON.stringify(p) + ': "' + m[1] + '" is not true'); } }
  if (!(id === 'divis' && !p.k) && /[{}]/.test(M.question(id, text(id, 'en'), p, DAYS))) fail(id + ': question ' + JSON.stringify(p)); if (L.pic && /NaN|undefined/.test(L.pic(p, true) + L.pic(p))) fail(id + ': picture ' + JSON.stringify(p));
}
if (LESSONS.length !== 26 || Object.keys(M.L).length !== 26) fail(LESSONS.length + ' lessons');
for (const { id } of LESSONS) { M.L[id].ex.forEach(p => look(id, p)); for (const lv of [1, 2, 3]) for (let i = 0; i < 700; i++) look(id, M.L[id].gen(lv)); }
for (let n = 11; n < 1000; n++) if (n % 10) look('sqany', { n }); for (let r = 10; r < 100; r++) look('sqrt', { n: r * r }); for (let n = 1; n < 10000; n++) { if (n > 999 && n % 1111) look('kaprekar', { n }); look('subtract', { n, base: 10000 }); if (n < 1000) look('subtract', { n, base: 1000 }); if (n > 9) look('divis', { n }); }
for (let d = Date.UTC(1800, 0, 1); d < Date.UTC(2200, 0, 1); d += 86400000 * 3) { const x = new Date(d); look('weekday', { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() }); }
console.log(`${qs} questions, ${sums} sums inside the steps`);
/* the languages: same keys, same values in braces, own letters */
const flat = (o, k = '') => typeof o === 'string' ? [[k, o]] : Object.entries(o).flatMap(([x, v]) => flat(v, k ? k + '.' + x : x)), vars = s => (s.match(/\{\w+\}/g) || []).sort().join(), EN = flat(T.en), RANGE = { hi: 'ऀ-ॿ', mr: 'ऀ-ॿ', bn: 'ঀ-৿', gu: '઀-૿', pa: '਀-੿', or: '଀-୿', ta: '஀-௿', te: 'ఀ-౿', kn: 'ಀ-೿', ml: 'ഀ-ൿ', ur: '؀-ۿ' };
const at = process.argv.indexOf('--lang'), ONLY = at > 0 ? process.argv[at + 1].split(',') : LANGS;      /* --lang hi,mr: the texts of these only */
for (const l of ONLY) { if (!T[l]) { fail(l + ': no texts'); continue; } const m = new Map(flat(T[l])); if (m.size !== EN.length) fail(`${l}: ${m.size} texts, English ${EN.length}`);
  for (const [k, e] of EN) { const s = m.get(k); if (!s || !s.trim()) { fail(l + ' ' + k + ': missing'); continue; } if (/^ui\.title|^ui\.crumb/.test(k) && s.length > 95) fail(l + ' ' + k + ': long'); if (vars(s) !== vars(e)) fail(`${l} ${k}: values ${vars(s)}, English ${vars(e)}`); if (/[—–]/.test(s)) fail(l + ' ' + k + ': dash');
    if (/[०-९০-৯૦-૯੦-੯୦-୯௦-௯౦-౯೦-೯൦-൯۰-۹٠-٩]/.test(s)) fail(l + ' ' + k + ': its own digits'); const plainE = e.replace(/\{\w+\}/g, ''), words = /[A-Za-z]{3}/.test(plainE.replace(/PDF/g, ''));
    if (l !== 'en' && words) { if (!new RegExp('[' + RANGE[l] + ']').test(s)) fail(l + ' ' + k + ': not translated: ' + s); for (const [o, r] of Object.entries(RANGE)) if (r !== RANGE[l] && new RegExp('[' + (r === 'ऀ-ॿ' ? 'ऀ-ॣ०-ॿ' : r) + ']').test(s)) fail(`${l} ${k}: letters of ${o}`); }
    const num = x => (x.replace(/\{\w+\}/g, '').match(/\d+/g) || []).sort().join(); if (/\.(sample|why|how\.\d+|steps\.\w+)$/.test(k) && num(s) !== num(e)) fail(`${l} ${k}: numbers ${num(s)} | ${num(e)}`); } }
console.log('=== maths sums: ' + (bad ? 'FAIL ' + bad : 'PASS') + ' ==='); process.exit(bad ? 1 : 0);
