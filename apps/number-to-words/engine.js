/* Numbers in words, million and lakh, Roman numerals: the thinking, without the page (window.NTW; also runs in node).
   A number is kept as written: { neg, int: '125450', dec: '75' }. Nothing goes through floating point, so no digit is ever lost. */
(function (root) {
  'use strict';
  const W = root.NTW_WORDS, MAXD = 15, LIMIT = 9999999999;        /* 999 crore: as far as the words of all 12 languages go */

  /* ---- reading what somebody typed or pasted ---- */
  const ZERO = [0x660, 0x6F0, 0x7C0, 0x966, 0x9E6, 0xA66, 0xAE6, 0xB66, 0xBE6, 0xC66, 0xCE6, 0xD66, 0xE50, 0xED0, 0xF20, 0x1040, 0x17E0];
  /* digits of other scripts become 0 to 9 */
  const digits = (s) => String(s).normalize('NFKC').replace(/\p{Nd}/gu, (c) => { const n = c.codePointAt(0), z = ZERO.find((b) => n >= b && n < b + 10); return z === undefined ? c : String(n - z); });
  const trim0 = (s) => s.replace(/^0+(?=\d)/, ''), tail0 = (s) => s.replace(/0+$/, '');
  const make = (neg, int, dec) => { int = trim0(int || '0'); dec = tail0(dec || ''); return { neg: !!neg && /[1-9]/.test(int + dec), int, dec }; };
  const POW = { thousand: 3, lakh: 5, crore: 7, lakhcrore: 12, million: 6, billion: 9, trillion: 12 };
  const own = (o) => Object.assign(Object.create(null), o);        /* no inherited names: 'constructor' is not a unit */
  const WORD = own({ hundred: 2, hundreds: 2, k: 3, thousand: 3, thousands: 3, l: 5, lakh: 5, lakhs: 5, lac: 5, lacs: 5, crore: 7, crores: 7, cr: 7, million: 6, millions: 6, mn: 6, mio: 6, m: 6, billion: 9, billions: 9, bn: 9, b: 9, trillion: 12, trillions: 12, tn: 12,
    /* the same words as people type them in their own language, next to the ones in strings.js */
    'सौ': 2, 'ਸੌ': 2, 'سو': 2, 'સો': 2, 'শো': 2, 'শত': 2, 'ଶହ': 2, 'करोड': 7, 'লাখ': 5, 'ଲାଖ': 5, 'இலட்சம்': 5, 'వెయ్యి': 3, 'వేల': 3, 'లక్ష': 5, 'లక్షల': 5, 'కోటి': 7, 'కోట్ల': 7 });
  /* money words that may stand around a number: 500 rupees only, रु. 500 मात्र, 500 euros */
  const clean = (s) => digits(s).toLowerCase().replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').trim();
  function skipper(list) { const w = [...new Set(list.map((x) => clean(x || '')))].filter((x) => x && /\p{L}/u.test(x) && !WORD[x]).sort((a, b) => b.length - a.length).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); return new RegExp('(^|[^\\p{L}\\p{M}])(?:' + ['only', ...w].join('|') + ')(?![\\p{L}\\p{M}])\\.?', 'gu'); }
  const ONLY = skipper([]);

  /* the digits with their separators → { int, dec }, or null. comma = a country that writes 7,75; three digits after one comma are a thousand there too, because this page itself writes 125,450 */
  function plain(s, comma) {
    if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
    const d = (s.match(/\./g) || []).length, c = (s.match(/,/g) || []).length; let at = -1;
    if (d && c) { const last = Math.max(s.lastIndexOf('.'), s.lastIndexOf(',')), ch = s[last]; if ((ch === '.' ? d : c) === 1) at = last; else return null; if (s.slice(0, last).includes(ch)) return null; }
    else if (c === 1 && comma && !/^\d{1,3},\d{3}$/.test(s)) at = s.indexOf(',');
    else if (d > 1) { if (!/^\d{1,3}(\.\d{3})+$/.test(s)) return null; }
    else if (d) { if (!(comma && /^[1-9]\d{0,2}\.\d{3}$/.test(s))) at = s.indexOf('.'); }
    const strip = (x) => x.replace(/[.,]/g, ''); return at < 0 ? { int: strip(s), dec: '' } : { int: strip(s.slice(0, at)) || '0', dec: strip(s.slice(at + 1)) };
  }
  /* opt.comma, opt.units = { 'लाख': 5, ... } (the words of the page), opt.skip = skipper([money words])
     → { empty } | { bad: 'text' | 'long' } | { neg, int, dec, unit: true when words such as lakh were read, sign: the currency sign that was typed } */
  function parse(text, opt) {
    opt = opt || {}; let s = clean(text == null ? '' : text); if (!s) return { empty: true };
    const sign = (/\p{Sc}/u.exec(s) || [''])[0]; s = s.replace(/\p{Sc}/gu, '\u0001').replace(opt.skip || ONLY, '$1\u0001');
    if (/\d[.,\s]*\u0001[\s\u0001]*[.,]?\d/.test(s)) return { bad: 'text' };        /* 5 rupees 50 is not 550 */
    s = s.replace(/\u0001/g, ' ').trim().replace(/(\/\s*[-=]?|=)\s*$/, '').trim();
    let neg = false; const p = /^\((.*)\)$/.exec(s); if (p) { neg = true; s = p[1].trim(); } const m = /^([-\u2212\u2013\u2014+])\s*/.exec(s); if (m) { if (m[1] !== '+') neg = !neg; s = s.slice(m[0].length); }
    s = s.replace(/\u066b/g, '.').replace(/\u066c/g, ',').replace(/(\d)[\s_'\u2019\u02bc]+(?=\d)/g, '$1'); if (!s) return { empty: true };
    const parts = [], re = /([\d.,]+)\s*((?:[\p{L}\p{M}]+\s*)*)/gu; let pos = 0, x, unit = false;
    while ((x = re.exec(s))) {
      if (s.slice(pos, x.index).trim()) return { bad: 'text' }; pos = re.lastIndex; const n = plain(x[1].replace(/,$/, ''), opt.comma); if (!n) return { bad: 'text' };
      let pow = 0; for (const w of x[2].trim().split(/\s+/).filter(Boolean)) { const k = WORD[w] || (opt.units && Object.hasOwn(opt.units, w) && opt.units[w]); if (!k) return { bad: 'text' }; pow += k; unit = true; }
      if (pow > 24) return { bad: 'long' }; parts.push({ ...shift(n, pow), pow });
    }
    if (!parts.length || s.slice(pos).trim()) return { bad: 'text' };
    if (parts.length > 1 && parts.some((q, i) => i && q.pow >= parts[i - 1].pow)) return { bad: 'text' };        /* 1 crore 25 lakh is one number, 25 25 is not */
    const r = parts.reduce(plus), v = make(neg, r.int, r.dec), end = /[.,](\d+)$/.exec(s);        /* typed = the decimals as they were written, with their zeros: 1,234.50 */
    return v.int.length > MAXD ? { bad: 'long' } : Object.assign(v, { unit, sign, typed: !unit && v.dec && end && end[1].startsWith(v.dec) ? end[1] : v.dec });
  }
  function plus(a, b) { const n = Math.max(a.dec.length, b.dec.length), s = (BigInt(a.int + a.dec.padEnd(n, '0')) + BigInt(b.int + b.dec.padEnd(n, '0'))).toString().padStart(n + 1, '0'); return { int: s.slice(0, s.length - n), dec: n ? s.slice(-n) : '' }; }
  /* times 10 to the power p, exactly */
  function shift(v, p) {
    let int = v.int, dec = v.dec;
    if (p >= 0) { dec = dec.padEnd(p, '0'); int += dec.slice(0, p); dec = dec.slice(p); } else { int = int.padStart(1 - p, '0'); dec = int.slice(p) + dec; int = int.slice(0, p); }
    return make(v.neg, int, dec);
  }
  /* money: d places, half goes up → { neg, int, dec (always d places), rounded } */
  function money(v, d) {
    const cut = v.dec.padEnd(d, '0'), rounded = v.dec.length > d; let s = v.int + cut.slice(0, d); if (rounded && cut[d] >= '5') s = (BigInt(s) + BigInt(1)).toString();
    s = s.padStart(d + 1, '0'); const int = trim0(d ? s.slice(0, -d) : s), dec = d ? s.slice(-d) : ''; return { neg: v.neg && /[1-9]/.test(int + dec), int, dec, rounded };
  }

  /* ---- commas ---- */
  const groupIn = (s, sep) => (s.length <= 3 ? s : s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, sep || ',') + (sep || ',') + s.slice(-3));
  const groupIntl = (s, sep) => s.replace(/\B(?=(\d{3})+(?!\d))/g, sep || ',');
  /* f = { in: true for Indian commas, g: the sign between groups, p: the decimal sign, min: digits from which groups are written } */
  function fig(v, f) { f = f || {}; const int = f.min && v.int.length < f.min ? v.int : (f.in ? groupIn : groupIntl)(v.int, f.g); return (v.neg ? '\u2212' : '') + int + (v.dec ? (f.p || '.') + v.dec : ''); }

  /* ---- words ---- */
  const EN = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  const en99 = (n) => (n < 20 ? EN[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + EN[n % 10] : ''));
  /* English in thousands, millions, billions, trillions; and = 'one hundred and five', as in Britain */
  function intl(int, and) {
    let n = Number(int); if (!n) return EN[0]; const out = [];
    const small = (q, last) => { const h = Math.floor(q / 100), r = q % 100; return [h ? EN[h] + ' hundred' : '', r ? (and && (h || last) ? 'and ' : '') + en99(r) : ''].filter(Boolean).join(' '); };
    [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']].forEach(([k, w]) => { const q = Math.floor(n / k); if (q) { out.push(small(q) + ' ' + w); n -= q * k; } });
    if (n) out.push(small(n, out.length > 0)); return out.join(' ');
  }
  const over = (int) => int.length > 10 || Number(int) > LIMIT;
  /* the words in front of a noun, where a language changes them there */
  const before = (s, lang) => W.before(s, lang);
  /* the Indian way, any of the 12 languages; English gets its hyphens: twenty-five */
  function indian(int, lang) { if (over(int)) return null; const s = W.say(Number(int), lang); return lang === 'en' ? s.toLowerCase().replace(/(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety) (?=(one|two|three|four|five|six|seven|eight|nine)\b)/g, '$1-') : s; }
  /* English letters: 't' = One Lakh Only, 's' = One lakh only, 'u' = ONE LAKH ONLY */
  const letters = (s, how) => (how === 'u' ? s.toUpperCase() : how === 't' ? s.replace(/(^|[\s-])(?!and\s)([a-z])/g, (a, b, c) => b + c.toUpperCase()) : s.charAt(0).toUpperCase() + s.slice(1));

  /* ---- million and lakh ---- */
  const IN = ['lakhcrore', 'crore', 'lakh', 'thousand'], INTL = ['trillion', 'billion', 'million', 'thousand'];
  const size = (v) => (v.int === '0' ? 0 : v.int.length);        /* 1,00,000 has six digits: at least one lakh */
  const best = (v, list) => list.find((u) => size(v) > POW[u]) || list[list.length - 2];
  /* v = the whole number → every unit with its amount, in both systems */
  const units = (v) => ({ indian: IN.map((u) => ({ u, v: shift(v, -POW[u]) })), intl: INTL.map((u) => ({ u, v: shift(v, -POW[u]) })), bestIn: best(v, IN), bestIntl: best(v, INTL) });

  /* ---- Roman numerals ---- */
  const R = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']], VAL = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  const ONCE = 'VLD', PAIRS = ['IV', 'IX', 'XL', 'XC', 'CD', 'CM'], GOOD = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;
  function roman(n) { let s = ''; R.forEach(([v, r]) => { while (n >= v) { s += r; n -= v; } }); return s; }
  /* 44 → [{ v: 40, r: 'XL', how: '50 − 10' }, { v: 4, r: 'IV', how: '5 − 1' }], one part for each digit */
  function parts(n) {
    return [1000, 100, 10, 1].map((k) => (Math.floor(n / k) % 10) * k).filter(Boolean).map((v) => {
      const r = roman(v), a = [...r].map((c) => VAL[c]); return { v, r, how: r.length < 2 ? '' : a[0] < a[1] ? a[1] + ' \u2212 ' + a[0] : a.join(' + ') };
    });
  }
  /* letters → { n, r } when it is the usual form; otherwise { why, n, r } with n = what it most likely means (0 = nobody can tell).
     why: 'letter' (with ch), 'once' (VV), 'four' (IIII), 'two' (IIX), 'pair' (IC), 'order' (IVI), 'big' (MMMM) */
  function unroman(text) {
    const s = digits(text).toUpperCase().replace(/[\s.\u00b7]/g, ''); if (!s) return { empty: true };
    const odd = [...s].find((c) => !VAL[c]); if (odd) return { why: 'letter', ch: odd, n: 0, r: '' };
    let n = 0, top = 0; for (let i = s.length - 1; i >= 0; i--) { const v = VAL[s[i]]; if (v < top) n -= v; else { n += v; top = v; } }
    if (GOOD.test(s)) return { n, r: s, s };
    const four = /(.)\1{3}/.test(s), once = [...ONCE].find((c) => s.split(c).length > 2);
    let why = 'order'; if (once) why = 'once'; else if (four) why = 'four';
    else { for (let i = 0; i + 1 < s.length; i++) { const a = VAL[s[i]], b = VAL[s[i + 1]]; if (a >= b) continue; if (i && s[i - 1] === s[i]) { why = 'two'; break; } if (!PAIRS.includes(s[i] + s[i + 1])) { why = 'pair'; break; } } }
    if (n > 3999) return { why: 'big', n: 0, r: '', s }; return { why, n: n > 0 ? n : 0, r: n > 0 ? roman(n) : '', s, ch: why === 'once' ? once : why === 'four' ? /(.)\1{3}/.exec(s)[1] : '' };
  }

  /* ---- ten questions ---- */
  /* rnd() gives 0 to 1. Every second question goes the other way round; the three wrong answers are numbers people mix up */
  function quiz(max, count, rnd) {
    const used = new Set(), out = [], pick = (a) => a[Math.floor(rnd() * a.length)], mixed = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    while (out.length < count) {
      const n = 1 + Math.floor(rnd() * max); if (used.has(n) || (n < 4 && rnd() < 0.8)) continue; used.add(n);
      const k = n >= 1000 ? 100 : n >= 100 ? 10 : 1, near = [n - 2, n + 2, n - 1, n + 1, n - 10 * k, n + 10 * k, n + 5 * k, n - 5 * k, n + 20, n - 20, Number([...String(n)].reverse().join(''))].filter((x) => x > 0 && x <= Math.max(max, 20) && x <= 3999 && x !== n);
      const wrong = new Set(); while (wrong.size < 3) wrong.add(pick(near)); out.push({ n, to: out.length % 2 ? 'num' : 'roman', opts: mixed([n, ...wrong]) });
    }
    return out;
  }

  root.NTW = { MAXD, LIMIT, POW, VAL, digits, parse, skipper, before, make, shift, money, groupIn, groupIntl, fig, intl, indian, over, letters, units, roman, parts, unroman, quiz };
})(typeof window !== 'undefined' ? window : this);
