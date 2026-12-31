/* Everyday questions the assistant answers itself, instead of bringing a tool: tomorrow's date, when Diwali is, the next holiday, 5 km in miles, 10% off 850,
   the ambulance number, the time in Dubai, the table of 7. Made for people who cannot see the screen (talk.js), but everybody gets them.
   How it works: every word of the question must be known (facts/<language>.js: which word means what). One word it does not know, and it says nothing: then the
   rules and the search in brain.js answer as before. So "diwali poster" stays a job for a tool. Only where the rest leaves no doubt (a helpline's number, 10% off 850) may there
   be words it does not know, and even then none that a tool is about (ctx.tool: the words of the tools' names, from brain.js).
   The facts are the site's own, collected by tools/build_ai.js in ai/data/facts-<language>.json: holidays (apps/holiday-planner), names of units (apps/unit-converter),
   cities (apps/timezone-meeting-planner), helplines (apps/emergency-card), days and months (tools/chart-words.js).
     const facts = createFacts({ en: { words, say, data }, hi: {...} });   facts.answer('when is diwali', 'en', { now })  ->  { say, speech, items } or null
     facts.command('say it again')  ->  'again' | 'slow' | 'fast' | 'help' | 'next' | 'open' | 'leave' | 'stop' | null */
import { fold, money } from './brain.js';
import { sound } from './sound.js';
import { isolate } from './strings.js';
import { SITE } from './own.js';
import { ways } from './ways.js';

/* kind, how many of the first one of its kind it is */
export const UNITS = { mm: ['len', .001], cm: ['len', .01], m: ['len', 1], km: ['len', 1e3], in: ['len', .0254], ft: ['len', .3048], yd: ['len', .9144], mi: ['len', 1609.344],
  mg: ['mass', 1e-6], g: ['mass', .001], kg: ['mass', 1], q: ['mass', 100], t: ['mass', 1e3], tola: ['mass', .0116638038], oz: ['mass', .028349523125], lb: ['mass', .45359237],
  s: ['time', 1], min: ['time', 60], h: ['time', 3600], d: ['time', 86400], wk: ['time', 604800], mon: ['year', 1], yr: ['year', 12], c: ['temp', 1], f: ['temp', 1],
  cm2: ['area', 1e-4], m2: ['area', 1], km2: ['area', 1e6], ha: ['area', 1e4], acre: ['area', 4046.8564224], cent: ['area', 40.468564224], guntha: ['area', 101.17141056], ft2: ['area', .09290304], yd2: ['area', .83612736],
  ml: ['vol', .001], l: ['vol', 1], kmh: ['speed', 1 / 3.6], mps: ['speed', 1], mph: ['speed', .44704], kb: ['data', 1e3], mb: ['data', 1e6], gb: ['data', 1e9], tb: ['data', 1e12] };
const PLACE = { day: 'd', week: 'wk', month: 'mon', year: 'yr' };        /* words that are a unit too */
const SHORT = { m: 'u:m', g: 'u:g', l: 'u:l', c: 'u:c', f: 'u:f', h: 'u:h' };        /* one letter counts only right after a number: 5 m, 37 c */
const DAY = 864e5, midnight = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY, back = n => { const d = new Date(n * DAY); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() }; }, dayOf = (y, m, d) => { const n = Date.UTC(y, m, d) / DAY, b = back(n); return b.m === m && b.d === d ? n : NaN; };
const put = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)), bare = t => t.replace(/\s*\([^)]*\)/g, '');
const num = n => n.toLocaleString(SITE ? SITE.tag() : 'en-IN', { maximumFractionDigits: 6 }), clean = n => Math.round(n * 1e9) / 1e9;
/* a result as people say it: 3.11, not 3.106856 */
const near = n => { const a = Math.abs(n); if (Math.abs(n - Math.round(n * 100) / 100) < 1e-9) return [num(clean(n)), true]; return [num(a >= 1 ? Math.round(n * 100) / 100 : Number(n.toPrecision(3))), false]; };
/* English puts an s on what is more than one */
const many = (t, n) => { if (n === 1) return t; const [head, ...per] = t.split(' per '), w = head.replace(/^degree\b/, 'degrees'); return [w !== head ? w : /foot$/.test(w) ? w.replace(/foot$/, 'feet') : /inch$/.test(w) ? w + 'es' : /s$/.test(w) ? w : w + 's', ...per].join(' per '); };
const EN_NUMS = (() => { const a = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), t = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' '); return Array.from({ length: 99 }, (x, i) => (i < 19 ? a[i] : t[Math.floor((i + 1) / 10)] + ((i + 1) % 10 ? ' ' + a[(i + 1) % 10 - 1] : ''))); })();

/* what the words of a language file (lang/<code>.js) add to facts/<code>.js: its numbers and endings, the words without a meaning, and the words of other sums (GST, loans), which brain.js does */
export const fromWords = s => (s && s.words ? { nums: s.nums, ends: s.ends, more: s.words._, not: ['gst', 'emi', 'loan', 'tax', 'sip', 'home loan emi', 'loan emi', 'mahine emi'].map(k => s.words[k]).filter(Boolean).join('|') } : {});
export function createFacts(langs) {
  /* ---------- the words of all languages of this page, in one list ---------- */
  const byWord = new Map(), bySound = new Map(), ends = [];
  const split = p => fold(p).replace(/['’]s\b/g, '').replace(/[^\p{L}\p{M}\p{N}*]+/gu, ' ').trim().split(' ').filter(Boolean);
  const tone = w => { if (/[a-z0-9]/.test(w) || w.length < 4) return ''; const k = sound(w); return k.length > 2 ? k : ''; };
  function add(k, phrase, own) {
    const w = split(phrase); if (!w.length) return; const p = { k, w: w.map(x => ({ s: x.replace(/\*$/, ''), star: /\*$/.test(x), t: tone(x.replace(/\*$/, '')) })), size: w.length * 100 + w.join('').length + (own ? .5 : 0) }, f = p.w[0], at = f.star ? '*' + f.s[0] : f.s;
    byWord.set(at, (byWord.get(at) || []).concat(p)); if (f.t && !f.star) bySound.set(f.t, (bySound.get(f.t) || []).concat(p));
  }
  for (const l in langs) {
    const { words, data, nums, say, ends: e, tails, more, not } = langs[l]; data.units.mon = say.month; ((e || '') + '|' + (tails || '')).split('|').map(x => fold(x).trim()).filter(Boolean).forEach(x => ends.push(x));
    for (const k in words) words[k].split('|').forEach(p => add(k, p, true));
    (nums || (l === 'en' ? EN_NUMS.join('|') : '')).split('|').forEach((w, i) => w && add('n:' + (i + 1), w));
    /* names of festivals, units, cities, days and months, as the site's own tools write them */
    const alias = t => [...new Set([bare(t).split(/[,،:]/).join(' '), ...bare(t).split(/[,،] | \/ /), ...[...t.matchAll(/\(([^)]+)\)/g)].map(x => x[1])].map(x => x.trim()).filter(Boolean))];
    data.hol.forEach(([id, , , , name]) => alias(name.replace(':', '')).forEach(n => add('f:' + id, n)));
    for (const u in data.units) { add('u:' + u, bare(data.units[u])); if (l === 'en') add('u:' + u, many(bare(data.units[u]), 2)); }
    const lands = Object.values(data.cities).map(c => c.split(', ')[1]); for (const z in data.cities) { const [c, land] = data.cities[z].split(', '); c.split(' / ').forEach(x => add('z:' + z, x)); if (land && lands.indexOf(land) === lands.lastIndexOf(land)) add('z:' + z, land); }
    data.months.forEach((x, i) => add('m:' + i, x)); data.days.concat(data.short).forEach((x, i) => add('w:' + i % 7, x));
    if (not) not.split('|').forEach(p => add('no', p));
    if (more) more.split('|').forEach(p => add('_', p));        /* words that carry no meaning in lang/<code>.js */
  }
  ends.sort((a, b) => b.length - a.length); const stems = new Map();
  const bases = w => { if (stems.has(w)) return stems.get(w); const out = [w]; if (!/[a-z0-9]/.test(w)) for (let i = 0, from = 0; i < 2; i++) { const upto = out.length; for (; from < upto; from++) ends.forEach(e => { const b = out[from]; if (b.length - e.length >= 2 && b.endsWith(e) && !out.includes(b.slice(0, -e.length))) out.push(b.slice(0, -e.length)); }); } stems.set(w, out); return out; };
  /* 0: not the same word, 3: the very word, 2: with an ending, 1: another spelling */
  const same = (v, w) => { if (!w) return 0; if (v.s === w) return 3; if (v.star && w.startsWith(v.s)) return 2; const b = bases(w); if (b.includes(v.s)) return 2; return v.t && (v.t === tone(w) || b.some(x => tone(x) === v.t)) ? 1 : 0; };

  /* ---------- a question as a list of what its words mean ---------- */
  function read(text) {
    let s = fold(SITE ? SITE.cash(text, ' rs ') : text).replace(/(\d),(?=\d)/g, '$1').replace(/₹|\brs\b\.?|\binr\b/g, ' rs ').replace(/%/g, ' pct ').replace(/°/g, ' ')
      .replace(/(^|[^\d])(\d{1,2})[/.-](\d{1,2})[/.-]((?:19|20)\d\d)(?!\d)/g, (m, a, d, mo, y) => { if (SITE && SITE.mdy() && d <= 12) [d, mo] = [mo, d]; return a + ' @' + y + '-' + mo + '-' + d + ' '; }).replace(/(^|[^\d@])((?:19|20)\d\d)-(\d{1,2})-(\d{1,2})(?!\d)/g, '$1 @$2-$3-$4 ').replace(/(\d)(?:st|nd|rd|th)\b/g, '$1').replace(/['’]s\b/g, ' ').replace(/['’`]/g, '');
    if (/[+×*÷=<>/^]|\d\s*-\s*\d*\.?\d/.test(s.replace(/@[\d-]+/g, ''))) return null;        /* a sum: brain.js does it */
    s = s.replace(/([a-z])([\u0600-\u06ff\u0900-\u0d7f]+)/g, '$1 ');        /* GSTతో */
    s = s.replace(/(\d)([\u0600-\u06ff\u0900-\u0d7f]+)/g, (m, d, x) => (bases(x).some(b => byWord.has(b)) ? d + ' ' + x : d + ' '));        /* an ending written onto a number: 31க்கு, 750ನ್ನು */
    const W = s.match(/@[\d-]+|\d+(?:\.\d+)?|[\p{L}\p{M}]+/gu) || [], T = []; if (!W.length || W.length > 24) return null;
    for (let i = 0; i < W.length; i++) {
      const w = W[i], prev = T[T.length - 1]; if (w[0] === '@') { const [y, m, d] = w.slice(1).split('-').map(Number), n = dayOf(y, m - 1, d); if (isNaN(n)) return null; T.push({ k: 'dt', n, y }); continue; } if (/^\d/.test(w)) { T.push({ k: 'n', v: Number(w), src: w }); continue; }
      if (SHORT[w] && prev && (prev.k === 'n' || T.some(t => /^u:/.test(t.k)))) { T.push({ k: SHORT[w], src: w }); continue; }
      let best = null, score = 0; const seen = new Set(); for (const at of [...bases(w), '*' + w[0]]) for (const p of byWord.get(at) || []) seen.add(p); const t = tone(w); if (t) for (const b of bases(w)) for (const p of bySound.get(tone(b)) || []) seen.add(p);
      for (const p of seen) { let q = 3; for (let j = 0; j < p.w.length && q; j++) q = Math.min(q, same(p.w[j], W[i + j])); if (q && p.w.length * 1000 + q * 100 + p.size % 100 > score) { score = p.w.length * 1000 + q * 100 + p.size % 100; best = p; } }
      if (!best) { T.push({ k: '?', src: w }); continue; } const src = W.slice(i, i + best.w.length).join(' '); i += best.w.length - 1; for (const k of best.k.split('+')) if (k[0] === 'n' && k[1] === ':') T.push({ k: 'n', v: Number(k.slice(2)), src, word: true }); else T.push({ k, src });        /* howmany+day: one word for both */
    }
    return dates(numbers(T));
  }
  /* "2 lakh 50 thousand", "four thousand five hundred", "साढ़े चार" */
  function numbers(T) {
    const out = [], give = T.length - 1; if (give > 0 && T[give].word && /^(do|दो|ਦੋ|دو)$/.test(T[give].src) && T[give - 1].k !== 'table') T[give].k = '_';        /* "नंबर दो": give, not two */
    for (let i = 0; i < T.length; i++) {
      let t = T[i], add = 0; if (t.k[0] === 'p' && t.k[1] === ':' && T[i + 1] && T[i + 1].k === 'n') { add = Number(t.k.slice(2)); const p0 = t.src; t = T[++i]; t = { ...t, src: (p0 + ' ' + (t.src || '')).trim() }; if (t.word && t.v >= 100 && t.v % 100 === 0) add *= t.v % 1000 ? 100 : 1000; }
      const lone = /^x:/.test(t.k); if (lone) { t = { k: 'n', v: 1, src: '' }; i--; } if (t.k !== 'n') { out.push(t); continue; }
      let v = t.v + add, src = t.src, j = i + 1, low = Infinity, sum = 0, times = false;
      const mult = k => (T[k] && /^x:/.test(T[k].k) ? Number(T[k].k.slice(2)) : 0);
      if (t.word && v >= 100 && v % 100 === 0 && T[j] && T[j].word && T[j].v < 100) { v += T[j].v; src += ' ' + T[j].src; j++; }        /* seven-hundred fifty, where 700 is one word */
      while (mult(j)) { v *= mult(j); low = Math.min(low, mult(j)); src += ' ' + T[j].src; j++; times = true; } sum = v;
      if (T[j + 1] && times && T[j].src === 'and' && T[j + 1].word) j++; while (times && T[j] && T[j].k === 'n') { const m = mult(j + 1), v2 = T[j].v * (m || 1), after = T[j + (m ? 2 : 1)]; if (v2 >= low || (!m && (!(T[j].v >= 100 || T[j].word) || (after && /^(u:|day|week|month|year|pct|people)/.test(after.k))))) break; sum += v2; src += ' ' + T[j].src + (m ? ' ' + T[j + 1].src : ''); low = m || 1; j += m ? 2 : 1; }
      { let h = j; while (T[h] && T[h].k === '_' && h < j + 2) h++; if (!times && Number.isInteger(sum) && T[h] && T[h].k === 'half' && T[h + 1] && /^u:/.test(T[h + 1].k)) { sum += .5; j = h + 1; } }        /* two and a half kilos */
      out.push({ k: 'n', v: clean(sum), src: src.trim(), lone, word: !!t.word }); i = j - 1;
    }
    return out;
  }
  /* "15 august 2027", "august 15", "february 2028" */
  function dates(T) {
    const out = [], isDay = t => t && t.k === 'n' && Number.isInteger(t.v) && t.v >= 1 && t.v <= 31, isYear = t => t && t.k === 'n' && t.v >= 1900 && t.v <= 2100, skip = i => { while (T[i] && (T[i].k === '_' || T[i].k === 'date')) i++; return i; };
    for (let i = 0; i < T.length; i++) {
      const t = T[i]; if (!/^m:/.test(t.k)) { out.push(t); continue; } const m = Number(t.k.slice(2)); let d = 0, y = 0, j = i + 1; const p = out[out.length - 1], pp = out[out.length - 2];
      if (isDay(p)) { d = p.v; out.pop(); } else if (p && p.k === '_' && isDay(pp)) { d = pp.v; out.pop(); out.pop(); } else if (p && p.k === 'date' && isDay(pp)) { d = pp.v; out.pop(); out.pop(); } else if (isDay(T[skip(j)]) && T[skip(j) + 1] && T[skip(j) + 1].k === 'date') { j = skip(j); d = T[j].v; j += 2; } else if (isDay(T[j]) && !(T[j + 1] && /^(u:|day|week|month|people)/.test(T[j + 1].k))) { d = T[j].v; j++; }
      if (isYear(T[skip(j)])) { j = skip(j); y = T[j].v; j++; } else if (isYear(out[out.length - 1]) && d) { y = out.pop().v; } else if (isYear(p) && !d) { y = p.v; out.pop(); }
      out.push({ k: d ? 'dt' : 'mon', d, m, y }); i = j - 1;
    }
    return out;
  }

  /* where a festival stands on the page calendar-<year>/festivals/ (tools/festivals.js; only the addresses, _ai_facts.check.mjs compares them). The dates come from the planner, as on that page */
  const LIST = /^(list|suchi|soochi|calend[ae]r|kalender|pdf|(hindu|indian|sab|sabhi|saa?re|all)$|सूची|लिस्ट|कै?लेंडर|हिंदू|सारे|सभी|यादी|सगळे|तालिका|তালিকা|লিস্ট|ক্যালেন্ডার|সব|યાદી|લિસ્ટ|કૅ?ે?લેન્ડર|બધા|ਸੂਚੀ|ਲਿਸਟ|ਕੈਲੰਡਰ|ਸਾਰੇ|ତାଲିକା|ଲିଷ୍ଟ|କ୍ୟାଲେଣ୍ଡର|ସବୁ|பட்டியல்|லிஸ்ட்|காலண்டர்|நாட்காட்டி|எல்லா|அனைத்து|జాబితా|లిస్ట్|క్యాలెండర్|అన్ని|ಪಟ್ಟಿ|ಲಿಸ್ಟ್|ಕ್ಯಾಲೆಂಡರ್|ಎಲ್ಲ|ലിസ്റ്റ|പട്ടിക|കലണ്ട|എല്ലാ|فهرست|لسٹ|کیلنڈر|سارے|تمام|سب)/;        /* with a word for festivals: all of them */
  const FEST = new Map('sank:makar-sankranti pong:pongal rep:republic-day bas:basant-panchami mshi:maha-shivratri fitr:eid-ul-fitr hdah:holika-dahan holi gfri:good-friday east:easter ugadi:ugadi-gudi-padwa vais:baisakhi-vishu bihu:bengali-new-year ram:ram-navami mahv:mahavir-jayanti zuha:bakrid budh:buddha-purnima muh:muharram rath:rath-yatra ind:independence-day milad:milad-un-nabi rakh:raksha-bandhan jan:janmashtami gane:ganesh-chaturthi onam gan:gandhi-jayanti sap:durga-puja duss:dussehra karwa:karwa-chauth nark:naraka-chaturdashi diw:diwali gov:govardhan-puja bhai:bhai-dooj chh:chhath-puja gnj:guru-nanak-jayanti xmas:christmas ash:durga-puja mnav:durga-puja'.split(' ').map(x => [x.split(':')[0], x.split(':').pop()]));

  /* ---------- answers ---------- */
  function answer(text, lang, ctx = {}) {
    const F = langs[lang] || langs.en, S = F.say, D = F.data, H = D.hol, now = ctx.now || new Date(), today = midnight(now), talk = !!ctx.talk, T = read(text); if (!T) return null;
    const fests = !SITE && T.some(t => t.k === 'fests'); T.forEach(t => { if (t.k === 'fests') t.k = 'hol'; else if (fests && t.k === '?' && LIST.test(t.src)) t.k = 'list'; });        /* a festival is a holiday, only the page with all of them is another */
    /* words it does not know */
    const odd = T.filter(t => t.k === '?'), loose = odd.length; let known = T.filter(t => t.k !== '_' && t.k !== '?');
    if (known.length > 1 && !known.some(t => t.k === 'talkonly')) known = known.filter(t => !['stop', 'mode', 'speed', 'open', 'again'].includes(t.k));        /* "is it a holiday or not" */
    if (known.some(t => /^(f:|dt|mon)/.test(t.k)) && !known.some(t => /^(n|next|ago|after)$/.test(t.k))) known = known.filter(t => t.k !== 'year');        /* "this year": it is meant anyway */
    if (known.some(t => t.k === 'dt') && known.some(t => t.k.startsWith('f:'))) known = known.filter(t => !t.k.startsWith('f:'));        /* "Independence Day, 15 August" */
    const K = known.map(t => t.k), has = (...k) => k.some(x => K.includes(x)), kind = c => known.filter(t => t.k.startsWith(c)), N = known.filter(t => t.k === 'n').map(t => t.v), dt = known.filter(t => t.k === 'dt'), mon = known.filter(t => t.k === 'mon')[0];
    const only = (...ok) => K.every(k => ok.some(o => (o.endsWith(':') ? k.startsWith(o) : k === o)) || k === 'which' || k === 'at' || k === 'this');
    const done = (say, items = [], more = {}) => Object.assign({ fact: true, say: isolate(say.replace(/([.।۔])\s*\1/g, '$1'), lang), items: items.map(slug => ({ type: 'tool', slug })) }, more);
    const dv = n => { const b = back(n); return { day: D.days[b.wd], d: b.d, month: D.months[b.m], y: b.y }; }, date = n => put(S.date, dv(n)), short = n => put(S.short, dv(n)), PLAN = ['holiday-planner', 'printable-calendar-maker'], DATES = ['age-date-calculator', 'printable-calendar-maker'];
    /* a date without a year is the next one to come */
    const at = t => { if (t.n !== undefined) return t.n; if (t.y) return dayOf(t.y, t.m, t.d); let y = back(today).y; for (let i = 0; i < 9; i++, y++) { const n = dayOf(y, t.m, t.d); if (n >= today) return n; } return NaN; };
    const inDays = (list, n, v = {}) => put(list[Math.min(n - today, 2)], { date: date(n), n: num(n - today), ...v });

    if (!K.length || has('no')) return null;        /* GST, a loan: another sum */
    if (has('talkonly') && !loose && only('talkonly', 'open', 'help', 'mode', 'speed', 'people', 'stop', 'convert', 'next', 'num')) return { fact: true, say: '', items: [], action: { go: 'voice' } };
    /* the letters of an English word */
    if (has('spell')) { if (N.length || T.some(t => /^(yaad|karn[ai]|sikh\w*|seekh\w*|improve|trace|weak|kamzor|words)$/.test(t.src)) || T.some((t, i) => /^spellings?$/.test(t.src) && T[i + 1] && /^(bee|test|quiz|games?|check|checker|list|book|rules|practice|correction)$/.test(T[i + 1].src)) || (!T.some(t => t.k === '_' || t.k === 'which' || t.k === 'howmany') && T.some(t => /^(bee|test|quiz|game|games|check|checker|list|book|rules|practice|correction)$/.test(t.src)))) return null; const w = T.filter(t => /^[a-z]+$/.test(t.src || '') && (t.k === '?' || !['spell', '_', 'which', 'howmany'].includes(t.k))).map(t => t.src); if (w.length && w.length < 4 && !T.some(t => !/^[a-z]+$/.test(t.src || '') && !['spell', '_', 'which', 'howmany'].includes(t.k))) return done(w.map(x => x[0].toUpperCase() + x.slice(1) + ': ' + [...x.toUpperCase()].join(', ') + '.').join(' '), ['daily-english-words'], { spell: true }); return null; }
    if (loose && (loose > 4 || loose >= known.length + 1 || !ctx.tool || odd.some(t => ctx.tool(t.src)) || T.some((t, i) => t.k === '?' && T[i + 1] && /^(rs|pct|year|month|week|day|people|dozen|u:)/.test(T[i + 1].k)))) return null;        /* an unknown word in front of a measure may be a number */

    /* helplines: the numbers and what they are for, word for word as in the Emergency Card */
    const line = kind('h:').map(t => t.k.slice(2)); const called = ns => { const one = ns.length === 1, say = ns.map(n => bare(D.help[n][0]) + ': ' + n + '.' + (one ? ' ' + D.help[n][1] : '')).join(' '); return done(say, ['emergency-card'], { speech: say.replace(/\b\d{3,5}\b/g, m => [...m].join(' ')) }); };
    const asked = has('num', 'line') || known.some(t => t.k === 'howmany' && /number/.test(t.src));
    const spot = /\b(recogni[sz]\w*|identif\w*|spot|avoid|pa?h?e?hcha*n\w*|tell if|real or fake)\b|पहचान|ओळख|চিনব|চেনা|ઓળખ|ਪਛਾਣ|ଚିହ୍ନ|கண்டறி|கண்டுபிடி|గుర్తి|ಗುರುತಿಸ|തിരിച്ചറിയ|پہچان/i.test(text);        /* "how do I spot a fraud call" is not a call for help */
    if (line.length && !spot && only('h:', 'num', 'line', 'now', 'open', 'people', 'help', 'fast', 'total', 'again', 'next', 'convert', 'thing', 'when', 'was', 'split', 'rs', 'off', 'today', ...(asked ? ['howmany', 'left'] : [])) && (asked || (talk && !loose)) && (!loose || has('line') || !line.some(x => x === '1098' || x === '181'))) return called([...new Set(line)].filter((x, k, a) => x !== '112' || a.length === 1));
    if (talk && has('line') && !loose && only('num', 'line')) return called(['112']);

    /* the time somewhere else */
    const z = kind('z:')[0]; if (z && !loose && (has('time') || has('now')) && only('z:', 'time', 'now', 'howmany', 'day', 'date', 'today', 'people')) {
      const zone = z.k.slice(2), f = {}; new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: 'numeric', minute: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(now).forEach(p => { f[p.type] = p.value; }); const h = Number(f.hour), wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(f.weekday), clock = (h % 12 || 12) + ':' + f.minute;
      return done(put(S.city, { city: D.cities[zone].split(/, | \/ /)[0], time: S.parts ? clock : clock + (h < 12 ? ' am' : ' pm'), part: S.parts ? S.parts[h < 4 || h > 19 ? 0 : h < 12 ? 1 : h < 16 ? 2 : 3] : '', day: D.days[wd] }), ['timezone-meeting-planner']);
    }

    /* a table, said aloud. With the screen it is the chart (brain.js) */
    if ((talk || SITE) && has('table') && !loose && N.length === 1 && Number.isInteger(N[0]) && N[0] > 0 && N[0] < 1000 && only('table', 'n')) { const n = N[0]; return done(Array.from({ length: 10 }, (x, i) => n + ' × ' + (i + 1) + ' = ' + num(n * (i + 1))).join('. ') + '.', []); }

    /* festivals and holidays. The list is for one year (H.year); days that never move are known for every year */
    const YEAR = D.year, FIXED = D.fixed || ['rep', 'ind', 'gan', 'xmas', 'ny'], hol = ([id, d]) => dayOf(YEAR, Number(d.slice(0, 2)) - 1, Number(d.slice(3))), nm = x => bare(x[4]), FESTS = 'calendar-' + YEAR + '/festivals/', page = id => (SITE || (id && !FEST.has(id)) ? {} : { page: { href: FESTS + (id ? '#' + FEST.get(id) : ''), name: F.page + ' ' + YEAR } });
    const same = t => FEST.get(t.k.slice(2)) || t.k, fest = kind('f:').pop(), asks = has('when', 'date', 'day', 'left', 'howmany', 'hol', 'which', 'next', 'month', 'after', 'tom', 'kal');
    if (fest && (!loose || (talk && loose < 2 && has('when', 'left'))) && kind('f:').every(f => same(f) === same(fest)) && (asks || talk || (N.length && !/\bhap+y\b|\bshubh\b|शुभ|हैप्पी/i.test(text))) && only('f:', 'when', 'day', 'date', 'left', 'howmany', 'hol', 'next', 'month', 'year', 'after', 'was', 'time', 'today', 'tom', 'kal', 'now', 'n', 'week') && (!N.length || (N.length === 1 && (N[0] === YEAR || (N[0] > 2019 && N[0] < 2100))))) {
      const id = fest.k.slice(2), all = H.filter(x => (id === 'eid' ? x[0] === 'fitr' || x[0] === 'zuha' : x[0] === id)).map(x => [hol(x), x]).sort((a, b) => a[0] - b[0]), next = all.find(x => x[0] >= today); let n = next ? next[0] : NaN; const x = (next || all[all.length - 1])[1];
      if (N.length && N[0] !== YEAR && !FIXED.includes(id)) return done(put(S.only, { y: YEAR }), ['holiday-planner'], page(x[0]));
      if (has('next') && has('year')) { const y = back(today).y + 1; if (y !== YEAR && !FIXED.includes(id)) return done(put(S.only, { y: YEAR }), ['holiday-planner']); if (y !== YEAR) n = dayOf(y, Number(x[1].slice(0, 2)) - 1, Number(x[1].slice(3))); }
      else if (FIXED.includes(id)) { n = at({ m: Number(x[1].slice(0, 2)) - 1, d: Number(x[1].slice(3)) }); if (N.length) n = dayOf(N[0], Number(x[1].slice(0, 2)) - 1, Number(x[1].slice(3))); else if (has('was') && n > today) { const b = back(n); n = dayOf(b.y - 1, b.m, b.d); } }
      const items = ['holiday-planner', 'festival-poster-maker'], gone = isNaN(n); if (gone) n = hol(x); if (n < today) return done(put(S.festwas, { name: nm(x), date: date(n) }) + (gone ? ' ' + S.nonext : ''), items, page(x[0]));
      if (has('hol') && x[3] && !has('when', 'date', 'day', 'left', 'howmany', 'next')) return done(put(S.holyes, { date: date(n), name: nm(x) }), items, page(x[0]));
      return done(inDays(S.fest, n, { name: nm(x) }) + (x[2] ? ' ' + S.moon : ''), items, page(x[0]));
    }
    if (loose && !(N.length > 1 && has('pct', 'split', 'rs', 'total', 'saikda'))) return null;
    const near1 = () => { if (has('tom2')) return today + 2; if (has('tom', 'kal') && has('next', 'after') && !has('was')) return today + 2; if (has('tom')) return today + 1; if (has('yest')) return today - 1; if (has('yest2')) return today - 2; if (has('kal')) return today + (has('was') ? -1 : 1); if (has('parso')) return today + (has('was') ? -2 : 2); if (has('today')) return today; const w = kind('w:'); if (w.length === 1) { const d = Number(w[0].k.slice(2)); return today + ((d - back(today).wd + 7) % 7 || 7); } return NaN; };
    const NEAR = ['tom', 'tom2', 'yest', 'yest2', 'kal', 'parso', 'today', 'w:'];
    if (has('hol')) {
      const list = H.filter(x => x[3]).map(x => [hol(x), x]).sort((a, b) => a[0] - b[0]), n = dt.length === 1 ? at(dt[0]) : near1();
      /* "festivals 2027", "list of festivals", "festival dates": the page. "next festival": its date */
      if (fests && only('hol', 'list', 'n', 'year', 'date', 'when', 'day', 'howmany', 'month') && (!N.length || (N.length === 1 && N[0] === YEAR)) && (N.length || has('date', 'when', 'list'))) return { fact: true, say: '', items: [], action: { href: FESTS, label: 'calendar' } };
      if (fests && has('next') && only('hol', 'next', 'when', 'day', 'date', 'left', 'howmany', 'now', 'after')) { const x = H.filter(y => FEST.has(y[0])).map(y => [hol(y), y]).sort((a, b) => a[0] - b[0]).find(y => y[0] > today); if (x) return done(inDays(S.fest, x[0], { name: nm(x[1]) }) + (x[1][2] ? ' ' + S.moon : ''), PLAN, page(x[1][0])); }
      if (mon || (has('month') && only('hol', 'month', 'next', 'when', 'now', 'howmany', 'day', 'date'))) {
        if (!only('hol', 'mon', 'month', 'next', 'when', 'howmany', 'day', 'date', 'now')) return null; const b = back(today), m = mon ? mon.m : (b.m + (has('next') ? 1 : 0)) % 12, y = mon && mon.y ? mon.y : mon ? b.y + (m < b.m ? 1 : 0) : b.y + (b.m + (has('next') ? 1 : 0) > 11 ? 1 : 0), v = { month: D.months[m], y };
        if (y !== YEAR) return done(put(S.only, { y: YEAR }), PLAN); const mine = list.filter(x => back(x[0]).m === m); return done(mine.length ? put(S.inmonth, { ...v, list: mine.map(x => nm(x[1]) + ' ' + back(x[0]).d).join(', ') }) : put(S.nomonth, v), PLAN, fests ? page() : {});
      }
      if (!isNaN(n) && only('hol', 'dt', 'day', 'date', 'was', ...NEAR)) {
        const x = list.find(y => y[0] === n), sun = back(n).wd === 0; if (x) return done(put(S.holyes, { date: date(n), name: nm(x[1]) }), PLAN); const f = fests && H.find(y => FEST.has(y[0]) && hol(y) === n); if (f) return done(n < today ? put(S.festwas, { name: nm(f), date: date(n) }) : inDays(S.fest, n, { name: nm(f) }), PLAN, page(f[0])); if (sun) return done(put(S.holsun, { date: short(n) }), PLAN);
        const fixed = FIXED.slice(0, 4).map(id => H.find(y => y[0] === id)).find(y => { const b = back(n); return Number(y[1].slice(0, 2)) - 1 === b.m && Number(y[1].slice(3)) === b.d; }); if (fixed) return done(put(S.holyes, { date: date(n), name: nm(fixed) }), PLAN);
        return done(back(n).y === YEAR ? put(S.holno, { date: date(n) }) : date(n) + '. ' + put(S.only, { y: YEAR }), PLAN);
      }
      if (has('next', 'when', 'left', 'howmany') && only('hol', 'next', 'when', 'day', 'date', 'left', 'howmany', 'now', 'after')) { const x = list.find(y => y[0] > today); return x ? done(put(S.next, { name: nm(x[1]), date: date(x[0]), n: num(x[0] - today) }), PLAN) : done(put(S.only, { y: YEAR }), PLAN); }
      return null;
    }

    /* days and dates */
    { const n = near1(), k = NEAR.find(x => (x.endsWith(':') ? kind(x).length : has(x)));
      if (!isNaN(n) && !dt.length && !N.length && k !== 'today' && has('day', 'date', 'which', 'when') && !(has('week') && has('next')) && only('day', 'date', 'when', 'was', 'month', 'next', 'week', ...(has('tom', 'kal') ? ['after'] : []), ...(has('date') ? ['howmany'] : []), ...NEAR)) { if (k === 'w:') return done(inDays(S.in, n), DATES); return done(put(S[{ '-2': 'yest2', '-1': 'yest', 1: 'tom', 2: 'tom2' }[n - today]], { date: date(n) }), DATES); } }
    if (dt.length === 1 && !N.length) {
      const n = at(dt[0]); if (isNaN(n)) return null; const count = has('howmany', 'left', 'after');
      if (count && only('dt', 'howmany', 'left', 'day', 'today', 'between', 'now', 'after', 'was', 'ago')) return done(n >= today ? inDays(S.in, n) : put(S.was, { date: date(n), n: num(today - n) }), DATES);
      if ((has('day', 'which', 'when') || talk) && only('dt', 'day', 'when', 'date', 'was', 'week')) return done(put(S.falls, { date: short(n), day: D.days[back(n).wd] }), DATES);
    }
    if (dt.length === 2 && !N.length && only('dt', 'howmany', 'day', 'between', 'left', 'after')) { const a = at(dt[0]); let b = at(dt[1]); if (isNaN(a) || isNaN(b)) return null; if (b < a && !dt[1].y && dt[1].n === undefined) b = dayOf(back(a).y + (dt[1].m < back(a).m || (dt[1].m === back(a).m && dt[1].d < back(a).d) ? 1 : 0), dt[1].m, dt[1].d); if (b < a) return done(put(S.between, { a: short(b), b: short(a), n: num(a - b) }), DATES); return done(put(S.between, { a: short(a), b: short(b), n: num(b - a) }), DATES); }
    if (mon && !N.length && has('day', 'howmany') && has('howmany') && only('mon', 'day', 'howmany', 'left', 'month', 'total')) { const b = back(today), y = mon.y || b.y + (mon.m < b.m ? 1 : 0); if (has('left')) { const n = dayOf(y, mon.m, 1); return n >= today ? done(inDays(S.in, n), DATES) : null; } return done(put(S.days, { month: D.months[mon.m], y, n: back(Date.UTC(y, mon.m + 1, 0) / DAY).d }), DATES); }
    if (N.length === 1 && dt.length < 2 && !mon && (has('after', 'ago') || (has('date') && has('which', 'howmany', 'today', 'left', 'next'))) && has('day', 'week', 'month', 'year') && only('n', 'dt', 'day', 'week', 'month', 'year', 'after', 'ago', 'date', 'when', 'today', 'was', 'now', 'next', 'left', ...(has('date') ? ['howmany'] : []))) {
      const from = !dt.length ? today : dt[0].y || dt[0].n !== undefined ? at(dt[0]) : dayOf(back(today).y, dt[0].m, dt[0].d), v = N[0], u = known[K.indexOf('n') + 1], b = back(from), s = has('ago') && !has('after') ? -1 : 1; if (!Number.isInteger(v) || v < 1 || v > 40000 || !u || isNaN(from)) return null; let n = NaN; if (u.k === 'day') n = from + s * v; else if (u.k === 'week') n = from + s * v * 7; else if (u.k === 'month' || u.k === 'year') { const m = b.m + s * v * (u.k === 'year' ? 12 : 1), last = back(Date.UTC(b.y, m + 1, 0) / DAY).d; n = Date.UTC(b.y, m, Math.min(b.d, last)) / DAY; }
      if (!isNaN(n)) return done(dt.length ? date(n) + '.' : n === today + 1 || n === today - 1 ? put(S[n > today ? 'tom' : 'yest'], { date: date(n) }) : n > today ? inDays(S.in, n) : put(S.was, { date: date(n), n: num(today - n) }), DATES);
    }
    /* days of this month or the next one */
    if (!N.length && !dt.length && !mon && has('howmany') && has('day') && has('month') && only('howmany', 'day', 'month', 'next', 'now')) { const b = back(today), m = b.m + (has('next') ? 1 : 0), e = back(Date.UTC(b.y, m + 1, 0) / DAY); return done(put(S.days, { month: D.months[e.m], y: e.y, n: e.d }), DATES); }
    if (!N.length && !dt.length && !mon && ((has('today') && has('day', 'date', 'which') && only('today', 'day', 'date', 'now', 'month', 'year', 'w:')) || (has('month', 'year') && has('now', 'which') && only('month', 'year', 'now')))) return done(ctx.today ? ctx.today(now) : date(today), DATES);

    /* one unit in another: "5 km in miles", "how many grams in a tola", "5 feet 6 inches in cm" */
    const unit = t => (t.k.startsWith('u:') ? t.k.slice(2) : t.k === 'dozen' ? '' : PLACE[t.k] || ''), un = (u, n) => (lang === 'en' ? many(bare(D.units[u]), n) : (n !== 1 && F.many && F.many[u]) || bare(D.units[u])), own = t => (lang === 'hi' ? t.replace('करोड', 'करोड़').replace('हजार', 'हज़ार') : t);        /* the letters that fold() took off */
    { const Q = known.filter(t => t.k !== 'thing' && t.k !== 'date' && t.k !== 'total' && (t.k !== 'rate' || has('rs'))), us = Q.filter(t => unit(t));
      if (us.length > 1 && us.length < 4 && Q.every(t => t.k === 'n' || t.k === 'howmany' || t.k === 'which' || t.k === 'convert' || t.k === 'at' || t.k === 'this' || unit(t))) {
        const parts = [], rest = []; Q.forEach((t, i) => { if (!unit(t)) return; const p = Q[i - 1]; if (p && p.k === 'n') parts.push([p.v, unit(t)]); else rest.push([unit(t), !!p && p.k === 'howmany']); });
        if (!parts.length && rest.length === 2 && has('howmany')) { const i = Math.max(rest.findIndex(r => r[1]), known[known.length - 1].k === 'howmany' ? 1 : -1); if (i >= 0) { parts.push([1, rest[1 - i][0]]); rest.splice(1 - i, 1); } }
        if (parts.length && rest.length === 1 && parts.length === N.length + (N.length ? 0 : 1)) { const to = rest[0][0], yearly = [to, ...parts.map(p => p[1])].some(u => /^(d|wk)$/.test(u)), size = u => (u === 'yr' && yearly ? ['time', 365 * 86400] : UNITS[u]), [g, f] = size(to); if (parts.every(p => size(p[1])[0] === g && (p[1] !== to || parts.length > 1)) && (parts.length === 1 || g !== 'temp')) {
          const v = g === 'temp' ? (to === 'f' ? parts[0][0] * 9 / 5 + 32 : (parts[0][0] - 32) * 5 / 9) : parts.reduce((n, p) => n + p[0] * size(p[1])[1], 0) / f, [r, exact] = near(v), b = r + ' ' + un(to, v);
          return done(put(S.is, { a: parts.map(p => num(p[0]) + ' ' + un(p[1], p[0])).join(' '), b: exact ? b : put(S.about, { b }) }), g === 'area' ? ['land-area-converter', 'unit-converter'] : ['unit-converter']); } }
      } }
    if (has('dozen') && (has('howmany', 'half') || N.length) && N.length < 2 && only('dozen', 'howmany', 'n', 'half', 'thing')) { const n = N.length ? N[0] : has('half') ? .5 : 1; return done(num(n) + ' × 12 = ' + num(n * 12) + '.', []); }

    /* money and shopping. "One kilo is 45, what are 3 kilos", "what does each one pay": that one is not a number to count with */
    const ones = known.filter(t => t.k === 'n' && t.v === 1), B = N.length === 3 && ones.length === 1 ? known.filter(t => t !== ones[0]) : known, M = B.filter(t => t.k === 'n').map(t => t.v);
    if (M.length === 2 && !has('interest')) {
      const [a, b] = M, i = B.findIndex(t => t.k === 'pct'), p = i > 0 && B[i - 1].k === 'n' ? B[i - 1].v : i >= 0 && B[i + 1] && B[i + 1].k === 'n' ? B[i + 1].v : NaN, o = p === a ? b : a;
      if (!isNaN(p) && o > 0) {
        if (has('off') && only('n', 'pct', 'off', 'rs', 'howmany', 'rate', 'total', 'after', 'left', 'thing')) { const x = o * p / 100; return p <= 100 ? done(put(S.off, { p: num(p), a: money(o), x: money(x), t: money(o - x) }), ['shopping-calculator', 'percentage-calculator']) : null; }
        if (has('more') && only('n', 'pct', 'more', 'rs', 'howmany', 'total', 'rate')) return done(put(S.more, { p: num(p), a: num(o), t: num(clean(o * (1 + p / 100))) }), ['percentage-calculator']);
      }
      if ((has('split') ? has('people', 'rs') : has('people') && has('rate')) && !has('pct') && only('n', 'split', 'people', 'rs', 'howmany', 'rate', 'total', 'between', 'convert', 'left')) { const j = B.findIndex(t => t.k === 'people'), q = j > 0 && B[j - 1].k === 'n' ? B[j - 1].v : Math.min(a, b), all = q === a ? b : a; if (q >= 2 && Number.isInteger(q) && all > 0) return done(put(S.split, { a: has('rs') ? money(all) : num(all), n: num(q), r: has('rs') ? money(all / q) : near(all / q)[0] }), ['split-bill']); }
      /* "3 kg at 45 rupees a kilo", "250 grams at 400 rupees a kilo" */
      const us = B.filter(t => unit(t) || t.k === 'dozen'); if (has('rs', 'total', 'rate') && us.length && us.length < 3 && (us.length === 2 || has('rate', 'at')) && B.every(t => unit(t) || ['n', 'rs', 'rate', 'at', 'howmany', 'which', 'thing', 'total', 'dozen', 'this', 'convert'].includes(t.k))) {
        const q = B.findIndex((t, k) => t.k === 'n' && B[k + 1] && (unit(B[k + 1]) || B[k + 1].k === 'dozen')), r = B.findIndex((t, k) => t.k === 'n' && k !== q); if (q >= 0 && r >= 0 && (has('rs') || !B[r + 1] || !unit(B[r + 1]))) { const u1 = B[q + 1], u2 = us.find(t => t !== u1) || u1, f = t => (t.k === 'dozen' ? ['count', 1] : UNITS[unit(t)]); if (f(u1)[0] === f(u2)[0] && f(u1)[0] !== 'temp' && f(u1)[0] !== 'time') { const nm1 = (t, n) => (t.k === 'dozen' ? S.dozen : un(unit(t), n)); return done(put(S.cost, { q: num(B[q].v) + ' ' + nm1(u1, B[q].v), r: money(B[r].v), u: nm1(u2, 1), t: money(B[q].v * f(u1)[1] / f(u2)[1] * B[r].v) }), ['shop-billing']); } }
      }
    }
    if (has('interest') && has('pct', 'saikda') && N.length > 1 && N.length < 4 && only('interest', 'pct', 'saikda', 'n', 'rs', 'year', 'month', 'howmany', 'rate', 'simple', 'total', 'after', 'time', 'thing', 'left', 'convert')) {
      const i = known.findIndex(t => t.k === 'pct' || t.k === 'saikda'), p = i > 0 && known[i - 1].k === 'n' ? known[i - 1] : known[i + 1] && known[i + 1].k === 'n' && !(known[i + 2] && /^(year|month)$/.test(known[i + 2].k)) ? known[i + 1] : known.slice(0, i).reverse().find(t => t.k === 'n'), q = known.findIndex((t, k) => t !== p && t.k === 'n' && known[k + 1] && /^(year|month)$/.test(known[k + 1].k)), len = q >= 0 ? known[q] : null, rest = known.filter(t => t.k === 'n' && t !== p && t !== len); if (!p || rest.length !== 1 || p.v > 100) return null;
      const each = has('saikda') || known.some((t, k) => t.k === 'month' && known[k - 1] !== len), months = len ? known[q + 1].k === 'month' : false, v = len ? len.v : 1, a = rest[0].v, x = a * p.v / 100 * (each ? (months ? v : v * 12) : months ? v / 12 : v);
      return done(put(S.interest, { a: money(a), rate: put(each ? S.amonth : S.ayear, { p: num(p.v) }), n: put(months ? S.nmonths : S.nyears, { n: num(v) }).replace(lang === 'en' && v === 1 ? /s$/ : /^$/, ''), i: money(x), t: money(a + x) }), ['byaj-calculator']);
    }

    if (loose) return null;

    /* "1 crore me kitne lakh" */
    if (N.length === 2 && has('howmany') && only('n', 'howmany')) { const h = known.findIndex(t => t.k === 'howmany'), to = known.slice(h).find(t => t.k === 'n'), a = known.find(t => t.k === 'n' && t !== to); if (to && to.lone && a && a.v >= to.v) return done(put(S.is, { a: own((a.lone ? '1 ' : '') + a.src), b: num(a.v / to.v) + ' ' + own(to.src) }), []); }

    /* small sums that have a name */
    if (N.length === 1 && only('n', 'half', 'double', 'triple', 'quarter', 'square', 'cube', 'root', 'howmany', 'rs', 'convert', 'total')) {
      const a = N[0], r = has('rs') ? money : num, sum = (e, v) => done(e + ' = ' + r(clean(v)) + '.', ['scientific-calculator']);
      if (has('root') && !has('cube')) { const [b, exact] = near(Math.sqrt(a)); return done(put(S.root, { a: num(a), b: exact ? b : put(S.about, { b }) }), ['scientific-calculator']); }
      if (has('square') && !has('root')) return sum(num(a) + ' × ' + num(a), a * a); if (has('cube') && !has('root')) return sum([a, a, a].map(num).join(' × '), a ** 3);
      if (has('half')) return sum(r(a) + ' ÷ 2', a / 2); if (has('quarter')) return sum(r(a) + ' ÷ 4', a / 4); if (has('double')) return sum(r(a) + ' × 2', a * 2); if (has('triple')) return sum(r(a) + ' × 3', a * 3);
    }
    const rnd = ctx.rand || Math.random, once = !N.some(x => x > 1);        /* "a thousand times" is for the probability lab */
    if (once && only('coin', 'toss', 'cointoss', 'n', 'howmany', 'num') && (has('cointoss') || (has('coin') && has('toss')))) return done(S.coin[rnd() < .5 ? 0 : 1], ['flip-coin-roll-dice', 'probability-lab']); if (once && has('dice') && has('toss') && only('dice', 'toss', 'n', 'howmany', 'num')) return done(put(S.dice, { n: 1 + Math.floor(rnd() * 6) }), ['flip-coin-roll-dice', 'ludo', 'probability-lab']);
    return null;
  }
  /* what a person says to the talk-only screen itself: nothing else may be in the sentence */
  function command(text) {
    const T = read(text); if (!T) return null; const K = [...new Set(T.filter(t => t.k !== '_' && !(t.k === 'n' && t.v === 1 && t.word)).map(t => t.k))].filter(k => !['this', 'at', 'more', 'which', 'speed', 'mode'].includes(k)); if (!K.length) return null;
    if (K.includes('left') && (K.includes('slow') || K.includes('fast'))) K.splice(K.indexOf('left'), 1);        /* "still slower" */
    if (K.length === 1 && ['again', 'slow', 'fast', 'help', 'next', 'open', 'leave', 'stop'].includes(K[0])) return K[0]; if (K.length === 2 && K.includes('again') && K.includes('slow')) return 'slow'; if (K.includes('talkonly') && K.includes('leave') && K.length === 2) return 'leave'; return null;
  }
  /* 'yes' | 'no' | null: the answer to "may I send this?". Only a sentence that is nothing but a yes counts (`yn` in the language's file, English in every language); anything else is not a yes */
  const flatYn = t => ' ' + String(t || '').normalize('NFC').toLowerCase().replace(/[’']/g, '').replace(/[\s.,!?।॥۔؟،“”"-]+/g, ' ').trim() + ' ', saidIn = (list, t) => ('|' + (list || '') + '|').split('|').some(w => w && flatYn(w) === t);
  function consent(text, lang) { const t = flatYn(text), l = [langs[lang], langs.en].filter(x => x && x.yn); return l.some(x => saidIn(x.yn.no, t)) ? 'no' : l.some(x => saidIn(x.yn.yes, t)) ? 'yes' : null; }
  /* ---------- for the apps without a screen (vapps.js) ---------- */
  /* the day somebody names ("tomorrow", "Friday", "5 January", "in 3 days"), as a day number; NaN: none. past: a day that is over ("since Monday"). lone: a number alone is the day of the month */
  function day(text, { past = false, lone = false, now = new Date() } = {}) {
    const T = read(text), today = midnight(now); if (!T) return NaN; const has = (...k) => T.some(t => k.includes(t.k)), dt = T.find(t => t.k === 'dt'), mon = T.find(t => t.k === 'mon'), w = T.find(t => /^w:/.test(t.k)), N = T.filter(t => t.k === 'n' && Number.isInteger(t.v)), b = back(today), ago = past || has('ago', 'was');
    const near = (m, d) => { for (let i = 0; i < 9; i++) { const n = dayOf(b.y + (past ? -i : i), m, d); if (past ? n <= today : n >= today) return n; } return NaN; };
    if (dt) return dt.n !== undefined ? dt.n : dt.y ? dayOf(dt.y, dt.m, dt.d) : near(dt.m, dt.d); if (mon) return mon.y ? dayOf(mon.y, mon.m, 1) : near(mon.m, 1);
    if (N.length === 1 && has('month') && !has('date')) { const m = b.m + (ago ? -1 : 1) * N[0].v, last = back(Date.UTC(b.y, m + 1, 0) / DAY).d; return Date.UTC(b.y, m, Math.min(b.d, last)) / DAY; }
    if (N.length === 1 && has('day', 'week') && !has('date')) return today + (ago ? -1 : 1) * N[0].v * (has('week') ? 7 : 1);
    if (has('tom2')) return today + 2; if (has('tom')) return today + 1; if (has('yest2')) return today - 2; if (has('yest')) return today - 1; if (has('kal')) return today + (ago ? -1 : 1); if (has('parso')) return today + (ago ? -2 : 2); if (has('today')) return today;
    if (w) { const d = Number(w.k.slice(2)); return ago ? today - ((b.wd - d + 7) % 7 || 7) : today + ((d - b.wd + 7) % 7 || 7); } if (has('week') && has('next')) return today + 7;
    if (N.length === 1 && (lone || has('date')) && N[0].v >= 1 && N[0].v <= 31) { for (let i = 0; i < 3; i++) { const m = b.m + (past ? -i : i), n = dayOf(b.y + Math.floor(m / 12), (m + 12) % 12, N[0].v); if (past ? n <= today : n >= today) return n; } } return NaN;
  }
  /* a day number in words: Tuesday, 5 January 2027; short: 5 January 2027 */
  function written(n, lang, short) { const F = langs[lang] || langs.en, b = back(n); return put(short ? F.say.short : F.say.date, { day: F.data.days[b.wd], d: b.d, month: F.data.months[b.m], y: b.y }); }
  return { answer, command, consent, read, day, written, today: () => midnight(new Date()), parts: back, langs: Object.keys(langs), say: l => (langs[l] || langs.en).say, ways };
}
