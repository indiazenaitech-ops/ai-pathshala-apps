/* The assistant's brain. Runs entirely in the browser: no server, no API key, nothing sent anywhere.
   It is a matcher and a calculator, not a language model. It understands English, Hindi and Hinglish well enough to
   find the right tool or lesson, do everyday sums (GST, EMI, percentages, age, arithmetic) and move around the site.
   The other ten languages: lang/<code>.js says which English or Hinglish word each of their words stands for (translator, below);
   what was asked is put into those words, and then the same rules answer it.
     const brain = createBrain({ apps, videos });
     brain.ask('18% GST on 4500', { lang: 'en', last: [...] })  ->  { say, items, action, query }
   apps:   [{ slug, cat, title:{en,hi}, desc:{en,hi}, tags }]     videos: [{ id, title, lang, min, app }]
   items:  [{ type:'tool', slug } | { type:'video', id }]
   action: { go:'explore', cat } | { go:'learn' } | { go:'more' } | { open:item } | { lang:'hi' } | { href } | { stop:true } */

const STOP = new Set(('two three four five six seven eight nine ten fifteen twenty thirty a an the i me my we our you your it its is am are was be been do does did can could will would should shall may to of for on in at by from with into and or but so if then than that this these those there here ' +
  'want wants need needs please help show give get got find make makes making create creating build let lets tool tools app apps free online website site some any thing something one which who what whats how when where why just like about using use used ' +
  'have has had tell say start open go take out up down really very good best new hi hello hey ok okay day today now also under below over less more ' +
  'mujhe mera meri mere hum hame hamein aap apna apni apne ko ka ki ke se me mein par pe hai hain ho hoga kya kaise kaisa kaun kaunsa karna karo kare karein karu karna karni karne kar banana banao banani banane banaye bana chahiye chahie dikhao batao bataiye do dijiye dena wala wali ek aur ya bhi liye kuch koi ' +
  'मुझे मेरा मेरी मेरे हम हमें आप अपना अपनी अपने को का की के से में पर है हैं हो होगा क्या कैसे कैसा कौन कौनसा करना करो करें करूं करूँ करनी करने कर बनाना बनाओ बनानी बनाने बनाएं बनाएँ बना चाहिए दिखाओ दिखाइए बताओ बताइए दो दीजिए देना वाला वाली एक और या भी लिए कुछ कोई टूल ऐप मुफ्त मुफ़्त यह वह ये').split(/\s+/).map(fold));

/* One word -> what it also means here. Keys and values are searched in names and tags. */
const SYN = {
  cv: ['resume'], biodata: ['biodata'], bill: ['invoice'], invoice: ['bill'], bijli: ['electricity'], light: ['electricity'], shrink: ['compress', 'compressor'], reduce: ['compress', 'compressor'], smaller: ['compress', 'compressor'], small: ['compress', 'compressor'], chhota: ['compress', 'compressor'], chota: ['compress', 'compressor'], size: ['resizer'],
  chhoti: ['compress', 'compressor'], picture: ['photo', 'image'], pic: ['photo'], pics: ['photo'], image: ['photo'], images: ['photo'], loan: ['emi'], homeloan: ['emi'], karz: ['emi'], tax: ['tax'], shaadi: ['wedding', 'invitation', 'biodata'], shadi: ['wedding', 'invitation', 'biodata'],
  marriage: ['wedding', 'biodata'], join: ['merge'], combine: ['merge'], jodna: ['merge'], jodo: ['merge'], chitthi: ['letter'], patra: ['letter'], chutti: ['leave'], leave: ['leave', 'application'], holiday: ['leave'], ocr: ['ocr'], scan: ['scanner'],
  exam: ['exam'], test: ['quiz'], paper: ['question'], maths: ['math'], ganit: ['math'], padhai: ['study'], kharcha: ['budget', 'expense'], hisab: ['hisab', 'budget'], doodh: ['milk'], sona: ['gold'], chandi: ['silver'], zameen: ['land'], jameen: ['land'],
  type: ['typing'], translate: ['phrasebook'], translation: ['phrasebook'], scammer: ['scam'], fraud: ['scam'], fake: ['deepfake', 'scam'], cook: ['recipe'], khana: ['recipe'], cooking: ['recipe'], salary: ['salary'], tankhwah: ['salary'],
  dukaan: ['shop'], dukan: ['shop'], shopkeeper: ['shop'], khata: ['khata'], credit: ['udhaar'], naukri: ['resume', 'job'], job: ['resume'], bolkar: ['voice'], speak: ['voice', 'speech'], dictate: ['voice'], awaaz: ['voice'], khel: ['games'], game: ['games'],
  signature: ['signature'], sign: ['sign', 'signature'], background: ['background'], bg: ['background'], poster: ['poster'], card: ['card'], notes: ['notes'], summarise: ['summarizer'], summarize: ['summarizer'], summary: ['summarizer'], code: ['python', 'coding'], program: ['python', 'coding'],
  'बिल': ['invoice', 'bill'], 'बिजली': ['electricity'], 'फोटो': ['photo'], 'तस्वीर': ['photo'], 'छोटा': ['compress', 'compressor'], 'छोटी': ['compress', 'compressor'], 'कम': ['compress', 'compressor'], 'लोन': ['emi'], 'कर्ज': ['emi'], 'शादी': ['wedding', 'invitation', 'biodata'], 'चिट्ठी': ['letter'], 'छुट्टी': ['leave', 'application'],
  'पत्र': ['letter'], 'रिज्यूमे': ['resume'], 'नौकरी': ['resume'], 'गणित': ['math'], 'खर्च': ['budget', 'expense'], 'खर्चा': ['budget', 'expense'], 'हिसाब': ['hisab'], 'दूध': ['milk'], 'सोना': ['gold'], 'जमीन': ['land'], 'दुकान': ['shop'], 'खेल': ['games'], 'पीडीएफ': ['pdf'], 'जीएसटी': ['gst'],
  'किराए': ['rent'], 'किराया': ['rent'], 'किराये': ['rent'], kiraya: ['rent'], kiraye: ['rent'], 'क्विज': ['quiz'], 'परीक्षा': ['exam'], 'आवाज': ['voice'], 'बोलकर': ['voice'], 'टाइपिंग': ['typing'], 'ठगी': ['scam'], 'धोखा': ['scam'], 'उम्र': ['age'], 'पढ़ाई': ['study'], 'प्रतिशत': ['percentage']
};
const SYNF = {}; Object.keys(SYN).forEach(k => { SYNF[fold(k)] = SYN[k]; });

/* What people call each category. */
const CAT_WORDS = {
  'learn-ai': ['learn ai', 'ai labs', 'artificial intelligence', 'ai seekh', 'ai sikh', 'एआई सीख', 'ai सीख'], everyday: ['everyday', 'daily life', 'रोज'], business: ['business', 'work', 'office', 'shop', 'व्यापार', 'ऑफिस', 'दुकान'],
  marketing: ['marketing', 'creator', 'creators', 'मार्केटिंग'], 'teacher-tools': ['teacher', 'teachers', 'classroom', 'शिक्षक', 'टीचर'], math: ['maths', 'math', 'mathematics', 'गणित'], science: ['science', 'physics', 'chemistry', 'विज्ञान'],
  coding: ['coding', 'programming', 'कोडिंग'], languages: ['languages', 'language', 'reading', 'भाषा'], 'study-skills': ['study', 'studying', 'पढ़ाई'], 'digital-safety': ['safety', 'online safety', 'सुरक्षा'], data: ['data', 'analytics', 'डेटा'], games: ['games', 'game', 'fun', 'गेम', 'खेल', 'khel']
};

export function fold(s) {
  return String(s || '').toLowerCase().replace(/[\u200b-\u200f\u2060-\u2069\ufeff]/g, '').normalize('NFC')
    .replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯٠-٩۰-۹]/g, d => { const c = d.charCodeAt(0); return String(c < 0x670 ? c - 0x660 : c < 0x700 ? c - 0x6f0 : (c - 0x966) % 0x80); })
    .replace(/[\u0d7a-\u0d7f]/g, c => ({ 'ൺ': 'ണ്', 'ൻ': 'ന്', 'ർ': 'ര്', 'ൽ': 'ല്', 'ൾ': 'ള്', 'ൿ': 'ക്' })[c])      /* two ways to write the same Malayalam letter */
    .replace(/٪/g, '%').replace(/٫/g, '.').replace(/٬/g, ',').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[ۀہة]/g, 'ه').replace(/[\u064b-\u0652\u0670]/g, '')
    .normalize('NFD').replace(/[\u0300-\u036f\u093c]/g, '').normalize('NFC').replace(/\u093c/g, '');   /* accents and the Hindi nukta */
}
function words(s) { return fold(s).replace(/[^\p{L}\p{M}\p{N}%+.]+/gu, ' ').split(/\s+/).map(w => w.replace(/^\.+|\.+$/g, '')).filter(Boolean); }
function stem(w) { return /^[a-z]{3,}s$/.test(w) && !/(ss|us|is)$/.test(w) ? w.slice(0, -1) : w; }

/* ---------- the other ten languages ---------- */
/* W.words: { 'rent receipt': 'ভাড়ার রসিদ|...', _: 'words that carry no meaning here' }: what the rules below know, and the ways people say it.
   A star at the end of a word stands for any ending. W.ends: endings that may be taken off a word before looking it up.
   Gives the text in known words, and for each of them the words that were really said (they are looked for in the tools' own names). */
export function translator(W) {
  const list = [], ends = fold(W.ends || '').split('|').map(e => e.trim()).filter(Boolean).sort((a, b) => b.length - a.length);
  for (const [to, from] of Object.entries(W.words)) from.split('|').forEach(p => {
    const w = fold(p).replace(/[-\u2010-\u2015]/g, ' ').trim().split(/\s+/).filter(Boolean).map(x => ({ s: x.replace(/\*$/, ''), star: /\*$/.test(x) }));
    if (w.length) list.push({ to: to === '_' ? '' : to, w, size: w.length * 1000 + w.reduce((n, x) => n + x.s.length * 2 + (x.star ? 0 : 1), 0) });
  });
  list.sort((a, b) => b.size - a.size); const byFirst = new Map(); list.forEach(p => { const k = p.w[0].s[0]; byFirst.set(k, (byFirst.get(k) || []).concat(p)); });
  const bases = t => { const out = [t]; for (let i = 0, from = 0; i < 2; i++) { const upto = out.length; for (; from < upto; from++) ends.forEach(e => { const b = out[from]; if (b.length - e.length >= 2 && b.endsWith(e) && !out.includes(b.slice(0, -e.length))) out.push(b.slice(0, -e.length)); }); } return out; };
  const NUMS = new Map((W.nums || '').split('|').map((w, i) => [fold(w).trim().replace(/\s+/g, ' '), i + 1])), UNITS = /^(lakhs?|crores?|hazaa?r|thousand|sau|hundred|pratishat|percent|%|saal|years?|mahine|months?)$/;
  const TOKEN = /\s+|\d+[a-z][a-z0-9]*|[a-z][a-z0-9']*|(?:(?![a-z])[\p{L}\p{M}])+|\d[\d,.]*%?|./gu, isWord = t => /^(\d+[a-z]|[\p{L}\p{M}])/u.test(t);
  return text => {
    const T = (fold(text).replace(/([\p{L}\p{M}])[-\u2010-\u2015](?=[\p{L}\p{M}])/gu, '$1 ').replace(/([\d%])[-'’\u2010-\u2015](?=(?![a-z])\p{L})/gu, '$1 ').replace(/((?![a-z])[\p{L}\p{M}])[-\u2010-\u2015](?=\d)/gu, '$1 ').replace(/(^|\s)'(?=(?![a-z])\p{L})/gu, '$1').replace(/[?!।،؛۔؟"“”‘’]+/g, ' ').match(TOKEN) || []), at = T.map((t, i) => i).filter(i => T[i].trim()), said = new Map(), B = new Map(); let out = '';
    const base = t => B.get(t) || (B.set(t, bases(t)), B.get(t)), same = (w, t) => t !== undefined && (w.star ? t.startsWith(w.s) : base(t).includes(w.s));
    const find = k => (byFirst.get((T[at[k]] || ' ')[0]) || []).find(p => p.w.every((w, j) => same(w, T[at[k + j]])));
    /* a number in words ("fifteen", "twenty five") is one when a unit follows ("five lakh"), when "percent" stands before it, or in a sum of two numbers */
    const PCT = /(^| )(pratishat|percent|%)$/, number = k => { const t = T[at[k]], u = T[at[k + 1]]; if (t === undefined) return null; const two = u && NUMS.get(t + ' ' + u); return two ? [two, 2] : NUMS.has(t) ? [NUMS.get(t), 1] : null; };
    let few = 0, does = false; for (let k = 0; k < at.length; k++) { const n = number(k), p = find(k); if (n) { few++; k += n[1] - 1; } else { if (/^\d/.test(T[at[k]])) few++; if (p) { if (words(p.to).some(x => OPS.some(o => o[1].test(x)))) does = true; k += p.w.length - 1; } } }
    const count = k => { const n = number(k), p = n && find(k + n[1]); return n && ((p && UNITS.test(p.to)) || (PCT.test(out.trimEnd()) && !(p && /^(me se|mein se)$/.test(p.to))) || (does && few === 2)) ? n : null; };
    for (let k = 0; k < at.length; k++) {
      const t = T[at[k]], n = count(k); if (n) { out += ' ' + n[0] + ' '; k += n[1] - 1; continue; } if (!isWord(t)) { out += (at[k] && !T[at[k] - 1].trim() ? ' ' : '') + t; continue; }
      const p = find(k);
      if (!p) { out += ' ' + t + ' '; if (base(t).length > 1) said.set(stem(t), base(t).slice(1)); continue; }
      const own = p.w.flatMap((w, j) => base(T[at[k + j]])); out += ' ' + p.to + ' '; words(p.to).forEach(w => { const f = stem(w); said.set(f, (said.get(f) || []).concat(own)); }); k += p.w.length - 1;
    }
    return { text: out.replace(/\s+/g, ' ').trim(), said };
  };
}

/* ---------- numbers ---------- */
const UNIT = { lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, 'लाख': 1e5, crore: 1e7, crores: 1e7, cr: 1e7, 'करोड': 1e7, k: 1e3, thousand: 1e3, hazar: 1e3, hazaar: 1e3, 'हजार': 1e3, hundred: 100, sau: 100, 'सौ': 100, million: 1e6 };
const UNIT_RE = Object.keys(UNIT).sort((a, b) => b.length - a.length).join('|');
const NUM = '(\\d+(?:\\.\\d+)?)(?:\\s*(' + UNIT_RE + ')(?![\\p{L}\\p{M}]))?';
/* "sadhe 4 hazar" = 4,500; "dhai lakh" = 2,50,000; "5 lakh 50 hazar" = 5,50,000 */
const HALF = [[/(?:\bs[ae]?a[dr]h?e|साढे)\s+(\d+)(?![\d.])/g, .5], [/(?:\bsa[vw]+a|सवा)\s+(\d+)(?![\d.])/g, .25], [/(?:\bp(?:au|ou|o)ne|पौने)\s+(\d+)(?![\d.])/g, -.25]];
function spoken(s) {
  HALF.forEach(([re, x]) => { s = s.replace(re, (m, n) => String(+n + x)); });
  s = s.replace(new RegExp('(?:\\b(dhai|dhaai|adhai)|(ढाई)|\\b(?:dedh|derh)|डेढ)(?=\\s+(?:' + UNIT_RE + ')(?![\\p{L}\\p{M}]))', 'gu'), (m, a, b) => (a || b ? '2.5' : '1.5'));
  const two = new RegExp('(\\d+(?:\\.\\d+)?)\\s*(' + UNIT_RE + ')\\s+(\\d+(?:\\.\\d+)?)\\s*(' + UNIT_RE + ')(?![\\p{L}\\p{M}])', 'u');
  for (let i = 0, m; i < 3 && (m = two.exec(s)) && UNIT[m[2]] > UNIT[m[4]] * (+m[3] >= 100 ? 100 : 1); i++) { const v = +m[1] * UNIT[m[2]] + +m[3] * UNIT[m[4]]; s = s.replace(m[0], v % 1000 ? String(v) : v / 1000 + ' thousand'); }
  /* "4 hazar 500", "2 lakh 5000": a smaller number right after it belongs to it, unless it counts something else (years, %, KB) */
  return s.replace(new RegExp('(\\d+(?:\\.\\d+)?)\\s*(' + UNIT_RE + ')\\s+(\\d{3,5})(?![\\d.]|\\s*(?:%|[/x×*+-]|(?:' + UNIT_RE + '|per ?cent|percentage|pratishat|years?|yrs?|saal|sal|months?|mahine|days?|din|minutes?|kb|mb|km|kg|साल|महीने|दिन|प्रतिशत)(?![\\p{L}\\p{M}])))', 'gu'), (m, a, u, b) => (+b < UNIT[u] ? String(+a * UNIT[u] + +b) : m));
}
function plain(s) { return spoken(fold(s).replace(/(\d),(?=\d)/g, '$1')).replace(/(\d),(?=\d)/g, '$1').replace(/(?:₹|\brs\.?|\binr\b|\brupees?\b|\brupaye\b|रुपये|रुपए|रु\.?(?![\p{L}\p{M}]))\s*/gu, ' ').replace(/\bper\s?cent(age)?\b|प्रतिशत|फीसदी|\bpratishat\b/g, m => /age$/.test(m) ? ' percentage ' : '%').replace(/\s+/g, ' ').trim()
  .replace(/^(?!.*\d\s*%)(.*?)%\s*(\d+(?:\.\d+)?)(?![\d.]|\s*(?:\/|marks?\b|अंक|of\b|is\b|out\b|ka\b|ke\b|me\b|mein\b|का|के|में))/, '$1$2%'); }      /* "percent 15" is 15% */
function val(m, i) { return Number(m[i]) * (m[i + 1] ? UNIT[m[i + 1]] : 1); }
function amounts(s) { const out = [], re = new RegExp(NUM, 'gu'); let m; while ((m = re.exec(s))) out.push(val(m, 1)); return out; }
export function money(n) { const r = Math.round(n * 100) / 100; return '₹' + r.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(r) ? 0 : 2, maximumFractionDigits: 2 }); }
function num(n) { return (Math.round(n * 1e6) / 1e6).toLocaleString('en-IN', { maximumFractionDigits: 6 }); }

/* small arithmetic parser: + - * / ^ and brackets. No eval. */
export function arithmetic(src) {
  const tk = src.match(/\d+(?:\.\d+)?|\.\d+|[()+\-*/^]/g); if (!tk || tk.join('') !== src.replace(/\s+/g, '')) return null;
  let i = 0;
  const atom = () => { const x = tk[i++]; if (x === '(') { const v = sum(); if (tk[i++] !== ')') throw 0; return v; } if (x === '-') return -power(); if (x === '+') return power(); const n = Number(x); if (x === undefined || !isFinite(n)) throw 0; return n; };
  const power = () => { const b = atom(); if (tk[i] === '^') { i++; return Math.pow(b, power()); } return b; };
  const mul = () => { let v = power(); while (tk[i] === '*' || tk[i] === '/') { const o = tk[i++], r = power(); v = o === '*' ? v * r : v / r; } return v; };
  const sum = () => { let v = mul(); while (tk[i] === '+' || tk[i] === '-') { const o = tk[i++], r = mul(); v = o === '+' ? v + r : v - r; } return v; };
  try { const v = sum(); return i === tk.length ? v : null; } catch (e) { return null; }
}

const MONTHS = [['jan', 'जनवरी'], ['feb', 'फरवरी'], ['mar', 'मार्च'], ['apr', 'अप्रैल'], ['may', 'मई'], ['jun', 'जून'], ['jul', 'जुलाई'], ['aug', 'अगस्त'], ['sep', 'सितंबर', 'सितम्बर'], ['oct', 'अक्टूबर', 'अक्तूबर'], ['nov', 'नवंबर', 'नवम्बर'], ['dec', 'दिसंबर', 'दिसम्बर']].map(a => a.map(fold));
function findDate(s) {
  let m = /\b(\d{1,2})[\/\-. ](\d{1,2})[\/\-. ](\d{4})\b/.exec(s), d, mo, y;
  const iso = m ? null : /\b((?:19|20)\d\d)[\/\-. ](\d{1,2})[\/\-. ](\d{1,2})\b/.exec(s);
  if (m) { d = +m[1]; mo = +m[2]; y = +m[3]; } else if (iso) { y = +iso[1]; mo = +iso[2]; d = +iso[3]; }
  else {
    const mi = t => MONTHS.findIndex(a => a.some(x => t.indexOf(x) === 0));
    if ((m = /(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([\p{L}\p{M}]{3,})\s+(\d{4})/u.exec(s)) && mi(m[2]) >= 0) { d = +m[1]; mo = mi(m[2]) + 1; y = +m[3]; }
    else if ((m = /([\p{L}\p{M}]{3,})\s+(\d{1,2})(?:st|nd|rd|th)?\s+(\d{4})/u.exec(s)) && mi(m[1]) >= 0) { d = +m[2]; mo = mi(m[1]) + 1; y = +m[3]; }
    else return null;
  }
  return day(y, mo, d);
}
/* "2000 august 15", "15 august, 2000", "2000 ke 15 august": one year, one month's name and one day in any order */
function looseDate(s) {
  const y = s.match(/(?<![\d.])(?:19|20)\d\d(?![\d.])/g) || [], d = s.match(/(?<![\d.])[0-3]?\d(?![\d.])/g) || [];
  const mo = [...new Set(words(s).map(w => MONTHS.findIndex((a, i) => a.slice(1).includes(w) || (w.length >= 3 && FULL_MONTHS[i].indexOf(w) === 0))).filter(i => i >= 0))];
  return y.length === 1 && d.length === 1 && mo.length === 1 ? day(+y[0], mo[0] + 1, +d[0]) : null;
}
const FULL_MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
function day(y, mo, d) {
  const dt = new Date(y, mo - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d ? dt : null;
}
export function ageOn(b, now) {
  let t = (now.getFullYear() - b.getFullYear()) * 12 + now.getMonth() - b.getMonth();
  /* the same day of the month t months later, or that month's last day when it is shorter */
  const at = n => { const last = new Date(b.getFullYear(), b.getMonth() + n + 1, 0).getDate(); return new Date(b.getFullYear(), b.getMonth() + n, Math.min(b.getDate(), last)); };
  if (at(t) > now) t--;
  const y = Math.floor(t / 12), m = t % 12, d = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12) - at(t)) / 864e5);
  return { y, m, d };
}

/* two numbers and then what to do with them, as people say it in India: "125 aur 75 jodo", "12 ko 8 se guna karo", "100 me se 30 ghatao".
   Only when nothing else is said: "2 pdf aur 3 photo jodo" is a job for a tool. */
const OPS = [['+', /^(plus|jama|jod|jodo|jodna|jodne|jodkar|jode|add|added|adding|sum|जोड|जोडो|जोडना|जोडने|जोडकर|जोडें|जमा)$/], ['-', /^(minus|ghata|ghatao|ghatana|ghatane|ghatakar|subtract|घटा|घटाओ|घटाना|घटाने|घटाकर|घटाएं)$/], ['×', /^(times|guna|multiply|multiplied|multiplying|गुणा|गुना)$/], ['÷', /^(divide|divided|bhag|bhaag|भाग)$/]];
const FILLER = new Set(('ko ka ki ke se me mein par aur and of by with to from the is are kya kitna kitne kitni hota hote hoti hai hain ho hoga hoge honge karo kar kare karein karne karna karke kiya do de dein dijiye batao bataiye what whats how much calculator calculate answer number numbers please if i we you get when both dono ye yah this these then can solve ' +
  'को का की के से में पर और क्या कितना कितने कितनी होता होते होती है हैं हो होगा होंगे करो कर करें करने करना करके किया दो दें दीजिए बताओ बताइए दोनों तो').split(' ').map(fold));
function twoNumbers(s) {
  const am = amounts(s); if (am.length !== 2 || /%|percentage/.test(s)) return null;
  const w = words(s.replace(new RegExp(NUM, 'gu'), ' ').replace(/[+*/^=()-]/g, ' # ')), less = /\d\s*(?:me se|mein se|में से)(?![\p{L}\p{M}])|\bfrom \d/u.test(s) ? /^(take|reduce|hata|hatao|hatana|remove|subtracted|कम|हटा|हटाओ)$/ : /^$/, op = [...new Set(w.map(x => (OPS.find(o => o[1].test(x)) || [less.test(x) ? '-' : ''])[0]).filter(Boolean))]; if (op.length !== 1) return null;
  const left = w.filter(x => !FILLER.has(x) && !less.test(x) && !OPS.some(o => o[1].test(x))); if (left.length > 2 || left.some(x => /[a-z\u0900-\u097f]/.test(x))) return null;
  let [a, b] = am; if (op[0] === '-' && (/\d\s*from\b/.test(s) || /\d.*\D\d[\d.]*\s*(?:me se|mein se|में से)(?![\p{L}\p{M}])/u.test(s))) [a, b] = [b, a];
  const v = op[0] === '+' ? a + b : op[0] === '-' ? a - b : op[0] === '×' ? a * b : b ? a / b : null; return { a, b, o: op[0], v };
}

function sums(raw, L, now) {
  const s = plain(raw), tool = (...a) => a.map(slug => ({ type: 'tool', slug }));
  const pct = new RegExp('(\\d+(?:\\.\\d+)?)\\s*%').exec(s);

  if (/\bgst\b|जीएसटी/.test(s) && /\d/.test(s)) {
    const rest = pct ? s.replace(pct[0], ' ') : s, am = amounts(rest);
    if (am.length === 1 && am[0] > 0) {
      const rate = pct ? Number(pct[1]) : 18, a = am[0], incl = /\b(remove|inclusive|including|included|exclude|excluding|reverse|hata|hatao|hatana)\b|हटा|सहित|\d\s*(me se|mein se|में से)(?=\s)/.test(s);
      const items = tool('gst-calculator', 'gst-invoice-maker', 'quotation-maker');
      if (incl) { const base = a / (1 + rate / 100); return { say: L.gstOut(rate, money(a), money(base), money(a - base), !pct), items }; }
      const tax = a * rate / 100; return { say: L.gstAdd(rate, money(a), money(tax), money(a + tax), !pct), items };
    }
  }
  if (/\bemi\b|\bloan\b|ईएमआई|लोन/.test(s) && pct) {
    const t = new RegExp('(\\d+(?:\\.\\d+)?)\\s*-?\\s*(years?|yrs?|saal|sal|साल|वर्ष|months?|mahine|महीने|माह)').exec(s);
    const am = amounts(s.replace(pct[0], ' ').replace(t ? t[0] : '\u0000', ' '));
    if (t && am.length >= 1 && am[0] >= 100) {
      const n = Math.round(Number(t[1]) * (/^(month|mahin|मही|माह)/.test(t[2]) ? 1 : 12)), r = Number(pct[1]) / 1200, p = am[0];
      if (n > 0) { const emi = r ? p * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : p / n; return { say: L.emi(money(Math.round(p)), pct[1], n, money(Math.round(emi)), money(Math.round(emi * n - p))), items: tool('emi-savings-calculator', 'monthly-budget-planner') }; }
    }
  }
  let m;
  const after = twoNumbers(s); if (after) return after.v === null ? { say: L.divZero, items: [] } : { say: L.sum(num(after.a) + ' ' + after.o + ' ' + num(after.b), num(after.v)), items: tool('scientific-calculator') };
  const outOf = (a, b) => ({ say: L.outOf(num(a), num(b), num(Math.round(a / b * 10000) / 100)), items: tool('percentage-calculator', 'cgpa-percentage-calculator') });
  /* "2000 me se 15%" is 15% of 2000; "60 me se 45 ... percent?" is 45 out of 60 */
  if ((m = new RegExp(NUM + '\\s*(?:(?:me se|mein se|में से)\\s*(\\d+(?:\\.\\d+)?)\\s*%|(?:me|mein|में|ka|ke|का|के)\\s*(\\d+(?:\\.\\d+)?)\\s*(?:%|percentage))', 'u').exec(s)) || (m = new RegExp('^' + NUM + '\\s+(\\d+(?:\\.\\d+)?)\\s*%$', 'u').exec(s.replace(/\b(kitna|hai|hota|is|what)\b/g, ' ').trim()))) { const p = m[3] || m[4]; return { say: L.pctOf(p, num(val(m, 1)), num(val(m, 1) * Number(p) / 100)), items: tool('percentage-calculator') }; }
  if (!pct && /%|percentage/.test(s) && (m = /(\d+(?:\.\d+)?)\s*(?:marks?|अंक|अंकों|नंबर)?\s*(?:ka|ke|me|mein|का|के|में)\s*(\d+(?:\.\d+)?)(?![\d.])/.exec(s)) && amounts(s).length === 2 && Number(m[1]) > 0 && Number(m[2]) > 0) return outOf(Math.min(+m[1], +m[2]), Math.max(+m[1], +m[2]));
  if ((m = /%\s*(?:is\s*)?(\d+(?:\.\d+)?)\s*(?:is\s*)?(?:out )?of\s*(\d+(?:\.\d+)?)/.exec(s)) && Number(m[2]) > 0) return outOf(Number(m[1]), Number(m[2]));
  if ((m = /(\d+(?:\.\d+)?)\s*(?:marks?\s*)?(?:out of|\/|में से|mein se|me se)\s*(\d+(?:\.\d+)?)/.exec(s)) && (/out of|से| se/.test(m[0]) || /percent|%|marks|अंक|नंबर/.test(s)) && Number(m[2]) > 0) {
    let a = Number(m[1]), b = Number(m[2]); const se = /से/.test(m[0]) || / se/.test(m[0]); if (se) [a, b] = [Math.min(a, b), Math.max(a, b)];
    /* "40 se 60 pages" is a range, and house number 12/3 is not a mark */
    const bare = words(s.replace(m[0], ' ')).every(x => FILLER.has(x) || /^\d/.test(x));
    if (!(se && !bare && !/percent|%|marks|अंक|नंबर/.test(s)) && !(/\//.test(m[0]) && a > b)) return outOf(a, b);
  }
  if ((m = new RegExp('(\\d+(?:\\.\\d+)?)\\s*%\\s*(?:of|का|ka)\\s*' + NUM, 'u').exec(s))) return { say: L.pctOf(m[1], num(val(m, 2)), num(val(m, 2) * Number(m[1]) / 100)), items: tool('percentage-calculator') };
  if ((m = new RegExp(NUM + '\\s*(?:का|ka)\\s*(\\d+(?:\\.\\d+)?)\\s*%', 'u').exec(s))) return { say: L.pctOf(m[3], num(val(m, 1)), num(val(m, 1) * Number(m[3]) / 100)), items: tool('percentage-calculator') };
  /* "15% 2000 ka", "1000 par 18%", "2000 se 15% kitna": one percent, one number and nothing else that means something */
  if (pct && !/of what|\bis\s+\d+(\.\d+)?\s*%/.test(s)) { const rest = s.replace(pct[0], ' '), am = amounts(rest); if (am.length === 1 && !/[+*/^=-]/.test(rest) && words(rest.replace(new RegExp(NUM, 'gu'), ' ')).every(x => FILLER.has(x) || /^(hare?|dar|rate|at|on|out|off|discount|chh?[uo]+t|हर|दर|छूट)$/.test(x))) return { say: L.pctOf(pct[1], num(am[0]), num(am[0] * Number(pct[1]) / 100)), items: tool('percentage-calculator') }; }
  /* "percent kitna, 45 marks 60 me se" */
  if (!pct && /%|percentage/.test(s) && (m = /(\d+(?:\.\d+)?)\s*(?:marks?|अंक|नंबर)?\s+(\d+(?:\.\d+)?)\s*(?:me se|mein se|में से)/.exec(s)) && Math.min(+m[1], +m[2]) > 0) return outOf(Math.min(+m[1], +m[2]), Math.max(+m[1], +m[2]));
  if (/\b(born|birth|dob|age|umar|umr|janm)\b|जन्म|उम्र|पैदा/.test(s)) {
    const b = findDate(s) || looseDate(s);
    if (b && b <= now) { const a = ageOn(b, now); return { say: L.age(a.y, a.m, a.d), items: tool('age-date-calculator') }; }
  }
  const ex = s.replace(/^(what is|what's|whats|calculate|solve|how much is|kitna hota hai|kya hai)\s+/, '').replace(/\b(plus|jama)\b|जोड़?/g, '+').replace(/\bminus\b|घटा/g, '-').replace(/\b(times|multiplied by|into|guna)\b|गुणा/g, '*').replace(/\b(divided by|over)\b|भाग/g, '/').replace(/[x×]/g, '*').replace(/÷/g, '/')
    .replace(/\b(kitna hota hai|kitna hai|equals?|is)\b|कितना होता है|कितना है|क्या है|[=?]/g, ' ').trim();
  if (/\d\s*[+\-*/^]\s*[\d(.]/.test(ex)) { const v = arithmetic(ex); if (v !== null && isFinite(v)) return { say: L.sum(ex.replace(/\s*([+\-*/^])\s*/g, ' $1 ').replace(/\*/g, '×').replace(/\//g, '÷'), num(v)), items: tool('scientific-calculator') }; if (v !== null) return { say: L.divZero, items: [] }; }
  return null;
}

/* ---------- search ---------- */
function indexOf(docs) {
  const df = new Map();
  docs.forEach(d => { d.all = new Set([...d.title, ...d.tags, ...d.desc]); d.all.forEach(w => df.set(w, (df.get(w) || 0) + 1)); });
  const N = docs.length, idf = w => Math.log(1 + N / (df.get(w) || .5));
  function hit(d, w) {
    if (d.title.has(w)) return 4; if (d.tags.has(w)) return 2.4; if (d.desc.has(w)) return 1;
    if (w.length >= 4) { for (const t of d.title) if (t.indexOf(w) === 0 || (t.length >= 5 && w.indexOf(t) === 0)) return 2.6; for (const t of d.tags) if (t.indexOf(w) === 0) return 1.5; }
    return 0;
  }
  return function search(q, said) {
    const raw = words(fold(q).replace(/(\d)\s*(?:rupaye|rupees?|rs|रुपये|रुपए)(?![\p{L}\p{M}])/gu, '$1')).filter(w => !STOP.has(w) && !/^[\d.%+]+(kb|mb)?$/.test(w)).map(stem), uniq = [...new Set(raw)];
    if (!uniq.length) return [];
    const phrase = uniq.join(' ');
    return docs.map(d => {
      let sc = 0, got = 0; const used = new Set();      /* a word of the person's own counts once, also when it stands for two of ours */
      uniq.forEach(w => {
        let b = hit(d, w) * idf(w);
        let own = null; if (said && said.has(w)) said.get(w).forEach(x => { const v = hit(d, x) * idf(x); if (v > b && !used.has(x)) { b = v; own = x; } }); if (own) used.add(own);
        (SYNF[w] || []).forEach(x => { const f = stem(fold(x)); b = Math.max(b, hit(d, f) * idf(f) * .85); });
        if (b > 0) { got++; sc += b; }
      });
      if (!sc) return null;
      if (uniq.length > 1) { if (d.text.indexOf(phrase) >= 0) sc *= 1.6; else for (let i = 0; i < uniq.length - 1; i++) if (d.text.indexOf(uniq[i] + ' ' + uniq[i + 1]) >= 0) sc *= 1.2; }
      if (d.name && (' ' + phrase + ' ').indexOf(' ' + d.name + ' ') >= 0) sc *= 1.25;      /* the tool's whole name was said: "secret words game" */
      return { d, sc: sc * (.35 + .65 * got / uniq.length) * (d.boost || 1), cover: got / uniq.length };
    }).filter(Boolean).sort((a, b) => b.sc - a.sc);
  };
}

/* the languages of the site, by the names people use */
const NAMES = Object.fromEntries(Object.entries({ en: 'english|angrezi|angreji|अंग्रेजी|इंग्लिश', hi: 'hindi|हिंदी|हिन्दी', ta: 'tamil|तमिल', te: 'telugu|तेलुगु|तेलुगू', kn: 'kannada|कन्नड', ml: 'malayalam|मलयालम', mr: 'marathi|मराठी', bn: 'bengali|bangla|बांग्ला|बंगाली|बंगला', gu: 'gujarati|गुजराती', pa: 'punjabi|पंजाबी', or: 'odia|oriya|ओडिया|उडिया', ur: 'urdu|उर्दू' }).map(([k, v]) => [k, new RegExp('(^| )(' + v.split('|').map(fold).join('|') + ')( |$)')]));
const FULL = { en: 'english', hi: 'hindi', ta: 'tamil', te: 'telugu', kn: 'kannada', ml: 'malayalam', mr: 'marathi', bn: 'bengali', gu: 'gujarati', pa: 'punjabi', or: 'odia', ur: 'urdu' };

export function createBrain({ apps, videos, popular = [], strings }) {
  const bySlug = new Map(apps.map(a => [a.slug, a]));
  const mk = (ref, title, tags, desc, boost) => { const w = s => new Set(words(s).map(stem)); return { ref, title: w(title), tags: w(tags), desc: w(desc), text: words(title + ' ' + tags).map(stem).join(' '), boost }; };
  const tools = indexOf(apps.map(a => mk({ type: 'tool', slug: a.slug }, Object.values(a.title).join(' ') + ' ' + a.slug.replace(/-/g, ' '), a.tags, Object.values(a.desc).join(' '), popular.includes(a.slug) ? 1.15 : 1)).map((d, i) => Object.assign(d, { name: words(apps[i].slug.replace(/-/g, ' ')).filter(w => !STOP.has(w)).map(stem).join(' ') })));
  const vids = indexOf(videos.map(v => mk({ type: 'video', id: v.id }, v.title, '', '', v.min ? 1.5 : 1)));

  function pick(hits, max) { if (!hits.length) return []; const top = hits[0].sc; return hits.filter(h => h.sc >= top * .5).slice(0, max).map(h => h.d.ref); }

  const turn = {}; let said = null;
  const inWords = (text, L, lang) => { if (!L.words) return { text, said: null }; if (!turn[lang]) turn[lang] = translator(L); return turn[lang](text); };
  function ask(text, ctx) {
    const lang = strings[ctx.lang] ? ctx.lang : 'en', L = strings[lang], last = ctx.last || [], now = ctx.now || new Date(), max = ctx.max || 5;      /* max: how many cards fit on the screen */
    ({ text, said } = inWords(text, L, lang));
    let s = fold(text).replace(/[?!।,]+/g, ' ').replace(/\s+/g, ' ').trim(), W = s.split(' ');
    const is = re => re.test(s);
    if (!s) return { say: L.empty, items: [] };

    if (is(/^(stop|quiet|cancel|bas|chup|ruko|रुको|बस|चुप)( now| please)?$/)) return { say: '', items: [], action: { stop: true } };
    /* "can you speak in hindi" changes the language; "bank application in hindi" is a search: every other word must be about talking */
    const onlyTalk = s.split(' ').every(w => /^(in|to|speak|speaking|switch|change|talk|talking|reply|answer|continue|chat|say|hindi|english|tamil|telugu|kannada|malayalam|marathi|bengali|bangla|gujarati|punjabi|odia|urdu|me|mein|bolo|baat|karo|karein|language|the|it|me|with|you|u|we|i|can|could|will|would|want|like|let|lets|us|s|do|please|pls|now|only|this|site|website|page|everything|all|again|back|show|see|open|use|ok|okay|hey|hi|hello|from)$/.test(w));
    const named = Object.keys(NAMES).filter(k => NAMES[k].test(s)), aside = /typ|translat|convert|voice|letter|phrase|sentence|meaning|words?|vaky|वाक्य|khadi|varnamala|alphabet|number|counting|ginti|chart|names?\b|naam|fruit|vegetable|animal|bird|colou?r|months?\b|days?\b|नाम|बारहखडी|बाराखडी|वर्णमाला|गिनती|पहाडे|पहाडा|चार्ट/;
    if (named.length === 1 && W.length <= 6 && !is(aside) && (named[0] === 'en' || named[0] === 'hi' ? L.words : true)) {      /* "speak in Tamil", "தமிழில் பேசு" */
      const to = named[0]; if ((onlyTalk && (is(/\b(in|to|speak|switch|change|talk)\b.*\b[a-z]+$/) || is(/^[a-z]+ (me|mein)( baat)? (bolo|baat|karo|karein)/))) || is(/में (बोलो|बात)/) || (L.words && to !== lang && W.length === 1 && (to === 'en' || to === 'hi'))) return { say: strings[to] ? strings[to].switched : '', items: [], action: { lang: to } };
    }
    if ((onlyTalk && is(/\b(in|to|speak|switch|change|talk)\b.*\bhindi\b$/) || is(/^hindi$|^hindi (me|mein) (bolo|baat karo)|^हिंदी|^हिन्दी|हिंदी में (बोलो|बात)/)) && W.length <= 6 && named.length < 2 && !is(aside)) return { say: strings.hi.switched, items: [], action: { lang: 'hi' } };
    if ((onlyTalk && is(/\b(in|to|speak|switch|change|talk)\b.*\benglish\b$/) || is(/^english$|अंग्रेजी में (बोलो|बात)|^अंग्रेजी$/)) && W.length <= 6 && named.length < 2 && !is(aside)) return { say: strings.en.switched, items: [], action: { lang: 'en' } };

    /* following up on the cards on screen */
    if (last.length) {
      const nth = [/\b(first|1st|pehla|pahla)\b|पहला|पहली|पहले/, /\b(second|2nd|doosra|dusra)\b|दूसरा|दूसरी/, /\b(third|3rd|teesra|tisra)\b|तीसरा|तीसरी/, /\b(fourth|4th|chautha)\b|चौथा|चौथी/, /\b(fifth|5th)\b|पांचवा/].findIndex(r => r.test(s));
      if (nth >= 0 && W.length <= 5) return last[nth] ? { say: L.opening, items: last, action: { open: last[nth] } } : { say: L.onlyN(last.length), items: last };
      if (is(/^(yes|yeah|yep|ok|okay|sure|open|open it|open that|open this|launch it|start it|go|do it|haan|ha|kholo|ise kholo|हां|हाँ|खोलो|इसे खोलो|खोलिए)( please| open| open it| it| ise| kholo| खोलो)*$/)) return { say: L.opening, items: last, action: { open: last[0] } };
      if (is(/^(more|show more|others?|something else|next|aur|aur dikhao|और|और दिखाओ|दूसरे)( please| options?)?$/) && ctx.query) {
        const seen = new Set((ctx.shown || last).map(i => i.slug || i.id)), all = tools(ctx.query, ctx.said), more = all.filter(h => !seen.has(h.d.ref.slug) && h.sc >= all[0].sc * .3).slice(0, max).map(h => h.d.ref);
        return more.length ? { say: L.more, items: more, query: ctx.query, said: ctx.said } : { say: L.noMore, items: last, query: ctx.query, said: ctx.said };
      }
    }
    if (is(/^(hi|hello|hey|namaste|namaskar|good (morning|afternoon|evening)|नमस्ते|नमस्कार|हेलो|हैलो)( there| ji| जी| pathshala)?$/)) return { say: L.hello, items: [] };
    const THANKS = /\b(thanks|thank you|thankyou|dhanyavad|dhanyawad|shukriya)\b|धन्यवाद|शुक्रिया/g;
    if (is(new RegExp(THANKS.source))) {      /* "thanks, now make the PDF smaller" is about the PDF */
      const rest = s.replace(THANKS, ' ').replace(/\b(so|very|much|a lot|lots?|many|really|bahut|ji|bhai|sir|madam|for|your|help|aapka|aapki)\b|बहुत|जी|भाई|सर|आपका|आपकी/g, ' ').replace(/\s+/g, ' ').trim(), h = rest.split(' ').length > 1 ? tools(rest, said) : []; if ((!h.length || h[0].cover < .5 || h[0].sc < 6) && !(/\d/.test(rest) && sums(rest, L, now))) return { say: L.thanks, items: [] };
      text = fold(text).replace(THANKS, ' ').trim(); s = rest.replace(/\s+/g, ' '); W = s.split(' ');
    }
    if (L.words && !last.length && is(/^(ka|ke|ki|more|others?)$/)) return { say: L.empty, items: [] };
    if (!last.length && is(/^(yes|yeah|ok|okay|no|nope|haan|han|ha|nahi|nahin|theek hai|thik hai|accha|achha|हां|हाँ|नहीं|ठीक है|अच्छा)$/)) return { say: L.empty, items: [] };
    /* the questions about the assistant itself: answered with the words under "More" (L.faq) */
    const own = [[3, /^(is (it|this|everything|the site|this site) (really |all |completely )?free|(is it )?free of (cost|charge)|do i (have|need) to pay|does (it|this) cost( anything| money)?|(kya )?(ye|yah|yeh|sab|site)? ?(free|muft) hai( kya)?|(iske |iska |kya )*(paise|paisa) (lagta|lagte|lagega|lagenge|dena)( hai| hain| hoga)?( kya)?|(क्या )?(यह |ये |सब )?(फ्री|मुफ्त) है( क्या)?|(क्या )?(इसके|इसका)? ?(कोई )?(पैसे|पैसा) (लगता|लगते|लगेगा|लगेंगे|देना)( है| हैं| होगा)?( क्या)?)$/],
      [4, /^((do|are) you (record|recording)( me| my voice)?|is my voice (being )?(recorded|saved|stored)|(kya )?meri aa?wa+[jz] record (hoti|ho rahi) hai( kya)?|(क्या )?मेरी आवाज रिकॉर्ड (होती|हो रही) है( क्या)?)$/],
      [2, /^(which|what|how many) languages? (do|can|are)?.*(you|understand|speak|know|there)|^(aap |tum )?(kaun|kitni|konsi|kaunsi)( kaun| si)* (bhasha|language)(ye|yen|on|s)? (samajhte|samajh|bolte|aati|jaante)|(कौन सी|कितनी) भाषा(एं|एँ|ओं|यें)? (समझते|समझती|समझता|बोलते|आती)/], [1, /^(is (this|it)|are you) (like |the same as )?chat ?gpt$|^(kya )?(ye|yah|aap) chat ?gpt (jaisa|hai|ho)/]].find(x => x[1].test(s));
    if (own && L.faq) { const t = L.faq[own[0]][1].replace(/\{n\}/g, apps.length); return { say: own[0] === 3 && /\b(free|muft)\b|फ्री|मुफ्त/.test(s) ? t.replace(/^[^.।۔]{1,12}[.।۔]\s+/, '') : t, items: [] }; }      /* "is it free?" is not answered with "No." */
    if (is(/who are you|your name|are you (a |an )?(ai|robot|human|real|chatgpt|gemini|jarvis)|tum kaun|aap kaun|(तुम|आप) कौन/)) return { say: L.who, items: [] };
    if (is(/what (all )?can (you|i) do|what do you do|how (do|does) (you|this) work|^help( me)?$|kya kar sakte|क्या कर सकते|^मदद/)) return { say: L.can(apps.length), items: [], hint: true };
    if (is(/what('?s| is) the time|what time|kitne baje|time kya|कितने बजे|समय क्या/)) return { say: L.time(now), items: [] };
    if (is(/what('?s| is) (the |today'?s )?date|which day|aaj kya (tarikh|din)|आज (क्या|कौन)/)) return { say: L.date(now), items: [{ type: 'tool', slug: 'age-date-calculator' }] };
    if (is(/surprise|random|anything|kuch bhi|कुछ भी/) && W.length <= 5) { const a = apps[Math.floor((ctx.rand || Math.random)() * apps.length)]; return { cue: 'surprise', say: L.surprise(a.title[lang], a.desc[lang]), items: [{ type: 'tool', slug: a.slug }] }; }

    const calc = sums(text, L, now); if (calc) return calc;
    /* today's prices, news, an ache: no tool for that, so no card that only looks like it */
    if (is(/\b(petrol|diesel|tomato|onion|potato|vegetables?|share market|stock market|sensex|nifty|crude|bitcoin)\b.*\b(price|rate|bhav|daam|today)\b|\b(leg|head|back|stomach|tooth|chest|knee) ?(pain|ache)\b|\b(pet|sir|pair|kamar) (me |mein )?dard\b/) && !is(/\b(calculat\w*|poster|list|label|tag|chart)\b/)) return { say: L.unknown, items: [], hint: true };

    /* the pages behind More */
    const ps = s.replace(/^(please )?(show |see |open |go to |take me to )?(me )?(the )?/, '').replace(/ page$| (dikhao|kholo|दिखाओ|खोलो|पेज)$/, '').trim();
    const page = [['contact', /^(contact|contact us|contact you|support|email address)$|how (do|can) (i|we) (contact|reach|email|write to) (you|u)|^(संपर्क|संपर्क करना है)$|(आपसे|तुमसे) संपर्क/], ['about', /^(about|about us|about you)$|who (made|built|runs) (this|you)|हमारे बारे में|आपके बारे में|किसने बनाया/], ['privacy', /^privacy( policy)?$|is my data safe|^(गोपनीयता|प्राइवेसी)$/], ['terms', /^terms( of use| and conditions)?$/],
      ['signin', /^(sign ?in|log ?in|my account|साइन इन|लॉग ?इन)$/], ['schools', /^for (schools?|principals)$|^(स्कूलों|स्कूल) के लिए$/], ['business', /^for (business|businesses|teams)$|^(बिजनेस|व्यापार) के लिए$/]].find(p => p[1].test(ps));
    if (page) return { say: L.opening, items: [], action: { go: page[0] } };

    /* "English sentences with Hindi meaning", "tamil ke vakya": the page with 456 lines in that language (/learn/) */
    if (is(/\b(sentences?|vaky?a|phrases)\b|वाक्य/) && !is(/\b(quiz|game|maker?|write|correct|grammar)\b|बनाओ/)) {
      const mine = FULL[lang], x = named.map(k => FULL[k]), to = x.find(k => k !== mine && !(k === 'hindi' && x.includes('english')));
      if (to) return { say: L.opening, items: [], action: { href: 'learn/' + to + '/', label: 'learn' } };
      if (x.length > 1) return { say: L.opening, items: [], action: { href: 'learn/hindi/', label: 'learn' } };
    }
    /* "calendar 2027", "2027 ka calendar pdf", "holiday list 2027" */
    if (is(/\b(calend[ae]r|kalender|holidays? list|list of holidays|chutti(yon)? (ki )?list)\b|कैलेंडर|कैलेण्डर|छुट्टियों की (सूची|लिस्ट)/) && is(/2027|\bnew year\b|नया साल|नए साल/) && !is(/\b(make|maker|create|own|custom|leave|birthday)\b|बनाओ|बनाना/)) return { say: L.opening, items: [], action: { href: 'calendar-2027/', label: 'calendar' } };
    /* the blank forms (/forms/): "salary slip format pdf", "blank attendance sheet"; without such a word the tool that fills the form wins */
    if (is(/\b(blank|format|pdf|excel|xlsx?|word|docx?|printable|print|sample|template|khali)\b|फॉर्मेट|फार्मेट|खाली|नमूना|पीडीएफ|एक्सेल|वर्ड/)) {
      const form = [['attendance-sheet', /\b(attendance|hajiri|haziri|hajari|upasthiti)\b|हाजिरी|हाजरी|उपस्थिति/], ['fee-receipt', /\bfees? (receipt|rasid|raseed|slip)\b|फीस (की )?रसीद/], ['salary-slip', /\b(salary|pay|payment|vetan) ?slip\b|\bpayslip\b|सैलरी स्लिप|वेतन पर्ची/],
        ['rent-receipt', /\b(rent|house rent|hra|kiraya) (receipt|rasid|raseed|slip)\b|किराय[ाे] (की )?रसीद/], ['class-timetable', /\btime ?table\b|टाइम ?टेबल|समय सारणी/],
        ['question-paper', /^(?!.*\b(maker?|create|generat\w*|banao|bana[no]a?)\b).*(\b(question|exam|test|prash?a?n|sawal) ?(paper|patra)\b|प्रश्न ?पत्र)/],
        ['fresher-resume', /^(?!.*\b(maker?|builder|create|banao|bana[no]a?|convert|compress|merge|split|edit|my)\b).*(\b(resumes?|cv|curriculum vitae|bio ?data\b.*\b(job|naukri)|(job|naukri)\b.*\bbio ?data)\b|रिज्यूमे|रेज्यूमे|रिज्यूम|सीवी)/], ['marriage-biodata', /^(?!.*\b(maker?|builder|create|banao|bana[no]a?|convert|compress|merge|split|edit|my)\b).*(\bbio ?data\b|बायोडाटा|बायोडेटा)/]].find(x => x[1].test(s));
      if (form) return { say: L.opening, items: [], action: { href: 'forms/' + form[0] + '/', label: 'form' } };
      if (is(/\bblank forms?\b|खाली फॉर्म/)) return { say: L.opening, items: [], action: { href: 'forms/', label: 'form' } };
    }
    /* "26 january speech", "गणतंत्र दिवस पर भाषण" (/speeches/) */
    if (is(/\b(republic day|gan?tantra?(ta)? di(va|wa)s|26 (jan|january|janvari|janwari)|26th (jan|january))\b|गणतंत्र दिवस|26 जनवरी/) && is(/\b(speech|bhasha?n|lines?|essay|nibandh|paragraph|speak|say|about|par)\b|भाषण|लाइन|निबंध|पंक्ति|बोल/) && !is(/\b(poster|card|image|photo|holiday|quiz)\b|पोस्टर|कार्ड/)) return { say: L.opening, items: [], action: { href: 'speeches/republic-day-speech/', label: 'form' } };
    if (is(/\b(farewell|vida+i|bidaa?i)\b|विदाई|बिदाई/) && is(/\b(speech|bhasha?n|lines?|speak|say|script|anchoring)\b|भाषण|लाइन|बोल/)) return { say: L.opening, items: [], action: { href: 'speeches/farewell-speech/', label: 'form' } };
    /* the ready letters (/letters/): "bank application in hindi", "TC application", "resignation letter format"; "write / make" and leave letters stay with the tool */
    if (!is(/\b(maker?|writer?|create|generat\w*|banao|bana[no]a?|leave|chh?utti|loan|form|jobs?|naukri)\b|बनाओ|बनाना|बनानी|छुट्टी|अवकाश|लोन|नौकरी/) && is(/\b(applications?|letters?|format|sample|aa?vedan|prarth?na|patra|arzi|arji|request)\b|एप्लीकेशन|एप्लिकेशन|आवेदन|प्रार्थना|पत्र|अर्जी|लेटर|फॉर्मेट/)) {
      const letter = [['bank-application', /\b(bank|passbook|atm|branch manager)\b|बैंक|पासबुक|एटीएम|शाखा प्रबंधक/], ['school-application', /\b(tc|transfer certificate|bona ?fide|fees? (concession|maa?fi))\b|टीसी|स्थानांतरण|बोनाफाइड|फीस (माफी|में छूट)/],
        ['resignation-letter', /\b(resign(ation|ing)?|istifa|isteefa|tyag ?patra|experience certificate)\b|इस्तीफा|त्यागपत्र|त्याग पत्र|अनुभव प्रमाण/], ['complaint-letter', /\b(complaint|complain|shikayat|shikayati)\b|शिकायत/]].find(f => is(f[1]));
      if (letter) return { say: L.opening, items: [], action: { href: 'letters/' + letter[0] + '/', label: 'form' } };
    }
    if (is(/^(?!.*\b(maker?|writer?|create|generat\w*|banao|bana[no]a?)\b).*(\b(job|naukri) (application|ke liye (application|aa?vedan))\b.*\b(format|sample|pdf|word|letter|fresher)\b|\b(job|naukri) application letter\b|नौकरी के लिए (आवेदन|प्रार्थना) पत्र)/)) return { say: L.opening, items: [], action: { href: 'letters/job-application/', label: 'form' } };
    if (is(/^(show |open )?(ready|sample) (letters?|applications?)$|^तैयार पत्र$/)) return { say: L.opening, items: [], action: { href: 'letters/', label: 'form' } };
    /* the maths lessons (/vedic-maths/): "learn vedic maths", "vedic maths tricks pdf", "abacus"; "vedic maths" alone opens the tool */
    if (!is(/\b(maker?|quiz|game|worksheets?|calculators?|puzzle|receipt|rasid|invoice|bill|fees?|id cards?|certificates?|attendance|time ?table|poster|admission)\b|वर्कशीट|गेम|खेल|क्विज|पहेली|रसीद|फीस|प्रमाण ?पत्र|हाजिरी|टाइम ?टेबल|पोस्टर/)) {
      const lesson = [['learn-abacus/', /\babacus\b|अबेकस|एबेकस|अबैकस|गिनतारा/], ['magic-square/', /\bmagic squares?\b|जादुई वर्ग|मैजिक स्क्वेयर/], ['divisibility-rules/', /\bdivisibilit?y\b|विभाज्यता/], ['kaprekar-6174/', /^(the )?6174$|^(?=.*\b6174\b)(?=.*(\b(mystery|magic|secret|constant|trick|special)\b|रहस्य|जादू))|\bkaprekar\b|कापरेकर/], ['square-root-trick/', /\bsquare root (tricks?|shortcuts?|in (my |your )?(head|mind))\b|वर्गमूल (निकालने )?की ट्रिक/], ['cube-root-trick/', /\bcube root (tricks?|shortcuts?)\b|घनमूल (निकालने )?की ट्रिक/],
        ['', /^(?=.*(\b(vedic|vaidik)\b|वैदिक))(?=.*(\b(learn|lessons?|tricks?|pdf|book|course|class(es)?|teach|sikh\w*|seekh\w*|steps?)\b|सीख|ट्रिक|पाठ|सिखा|किताब|पीडीएफ))|\b(calculation|multiplication) tricks?\b|\bmaths? tricks?\b|(मैथ्स|गणित) (की |के )?ट्रिक/]].find(x => x[1].test(s));
      if (lesson) return { say: L.opening, items: [], action: { href: 'vedic-maths/' + lesson[0], label: 'learn' } };
    }
    /* the printable charts (/charts/): "7 ka pahada" opens the page at that table */
    if (!is(/practi[cs]e|quiz|game|play|test|worksheet|अभ्यास|खेल|क्विज/)) {
      const of = /(\d{1,2})\s*(?:ka|का)\s*(?:pahada|pahara|पहाडा)|\btables? of (\d{1,2})\b|\b(\d{1,2}) times table/.exec(s), n = of && +(of[1] || of[2] || of[3]);
      const chart = is(/\b(pahad[ae]|pahar[ae]|times tables?|multiplication (tables?|chart)|tables? (of )?\d+ (to|se) \d+|\d+ (to|se) \d+ (tak )?(ke |ki |ka )?tables?|tables? of \d{1,2}|tables chart)\b|पहाडे|पहाडा/) ? 'tables-1-to-20/' + (n >= 1 && n <= 20 ? '#t' + n : '')
        : is(/\b(bara?a?h?khadi|barakhari|kagunitha?|gunintham|guninthalu)\b|बारहखडी|बाराखडी/) ? 'barakhadi/'
        : is(/\b(varnamala|varnmala|(alphabets?|abcd?|a to z) chart|chart of (the )?(alphabets?|letters))\b|वर्णमाला/) ? 'alphabet/'
        : is(/\b(ginti|(number|counting) (names?|chart|spellings?)|(numbers?|counting) (from )?1 (to|se) 100|1 (to|se) 100( tak)?( ki| ke)?( hindi)? (numbers?|counting|spellings?|names?))\b|गिनती/) ? 'numbers-1-to-100/'
        : is(/^(show |open |see )?(me )?(the )?(printable )?(wall )?charts?$|^चार्ट( दिखाओ)?$/) ? ''
        /* "fruits name in hindi", "फलों के नाम", "body parts chart" */
        : is(/\b(names?|naam|chart|in (hindi|english)|with pictures?)\b|नाम|चार्ट/) && !is(/\b(make|maker|list|bill|price|picker|badge|slips?|domain|file|business|my|your|baby)\b|बनाओ|मेरा|आपका|तुम्हारा/) ? ([
          ['fruits/', /\b(fruits?|phal(on)?)\b|फल(ों)?( |$)/], ['vegetables/', /\b(vegetables?|veg|sab[jz]i(y[ao]n?|on)?)\b|सब्जि?यों|सब्जी|सब्जियां/], ['animals/', /\b(animals?|jaa?nwar(on)?)\b|जानवर(ों)?/], ['birds/', /\b(birds?|pakshi(yon)?|chidiya)\b|पक्षि?यों|पक्षी|चिडि?या/],
          ['body-parts/', /\bbody parts?\b|\bparts? of (the )?body\b|शरीर के (अंग|भाग)/], ['colours/', /\b(colou?rs?|rang(on)?)\b|रंग(ों)?( |$)/], ['days-and-months/', /\b(days|weekdays|months?|mahin[oae]n?)\b|महीनों|महीने|दिनों/]].find(x => x[1].test(s)) || [null])[0] : null;
      if (chart !== null) return { say: L.opening, items: [], action: { href: 'charts/' + chart, label: 'chart' } };
    }

    /* games for a team at work, on a call or in the office: the whole shelf (a game asked for by name is found further down) */
    if (!is(/\b(bingo|spy|race|secret|clue|quiz|poll|ludo|chess|carrom|sudoku|cricket|tambola|housie|score|charades|antakshari|drill|picker|names?)\b|बिंगो|जासूस|क्विज|लूडो|शतरंज|तंबोला|अंताक्षरी/)
      && is(/\b(team|office|corporate|employees?|colleagues?|staff|zoom|google meet|virtual|remote)\b.*\bgames?\b|\bgames?\b.*\b(team|office|corporate|employees?|colleagues?|staff|zoom|google meet|virtual|remote)\b|\bteam ?building\b|^ice ?breakers?$|(टीम|ऑफिस|दफ्तर|कर्मचारियों).*(गेम|खेल)|(गेम|खेल).*(टीम|ऑफिस|दफ्तर|कर्मचारियों)/)) {
      const n = apps.filter(a => a.cat === 'team').length; if (n) return { cue: 'shelf', say: L.category(L.cats.team, n), items: [], action: { go: 'explore', cat: 'team' } };
    }

    /* moving around the site */
    const nav = /\b(show|see|open|browse|go to|take me|all|list|explore|dikhao|kholo)\b|दिखाओ|खोलो|देखना|सभी/.test(s) || W.length <= 3;
    if (nav) {
      if (is(/\ball\b.*\b(tools|apps|cards)\b|^(browse|explore)( tools| the library)?$|\bsab\b.*(tool|app)|सभी (टूल|ऐप)/)) return { cue: 'explore', say: L.explore(apps.length), items: [], action: { go: 'explore' } };
      if (is(/^(show |see |open |go to |watch )?(me )?(the |all |your )?(videos?|lessons|वीडियो)( dikhao| दिखाओ)?$/)) return { say: L.learn, items: [], action: { go: 'learn' } };
      if (is(/\b(ai )?course\b|कोर्स/)) return { say: L.course, items: [], action: { href: 'course.html', label: 'course' } };
      if (is(/^(show |open |go to )?(me )?(the )?(menu)( page)?$/)) return { say: L.menu, items: [], action: { go: 'more' } };
      const bare = ' ' + s.replace(/\b(show|see|open|browse|go|to|take|me|all|the|list|explore|dikhao|kholo|tools?|apps?|cards?|for|section|please|and|&|wale|ke|ki)\b|दिखाओ|खोलो|टूल|ऐप|वाले|के|की|लिए|सभी/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
      if (is(/\b(tools?|apps?|cards?|section|games)\b|टूल|ऐप|गेम|खेल/) || W.length === 1) for (const c in CAT_WORDS) if (CAT_WORDS[c].some(w => bare === ' ' + fold(w) + ' ')) { const n = apps.filter(a => a.cat === c).length; return { cue: 'shelf', say: L.category(L.cats[c], n), items: [], action: { go: 'explore', cat: c } }; }
    }

    /* "how does UPI work?", "teach me ...", "video on ..." : a lesson is the better answer */
    const wantsLesson = is(/\bhow (do|does|did|is|are)\b.*\b(work|works|made|know|learn|think)\b|\b(video|videos|lesson|explain|teach me|learn about|what (is|are) (a |an |the )?(ai|upi|gps|deepfakes?|chatbots?|algorithms?|agents?|internet))\b|kaise kaam|समझाओ|सिखाओ|कैसे काम|वीडियो/);
    const strip = text.replace(/\b(video|videos|lesson|lessons|explain|teach|learn|works?|work|on|kaise|kaam|karta|karti)\b|समझाओ|सिखाओ|काम|करता|करती|वीडियो/gi, ' ');
    if (wantsLesson) {
      const v = vids(strip, said).filter(h => h.cover >= .5), t = tools(strip, said).filter(h => h.cover >= .5);
      const items = pick(v, 3).concat(pick(t, 2)).slice(0, max);
      if (v.length) { const vv = videos.find(x => x.id === items[0].id); return { cue: 'lesson', say: L.lesson(vv.title, vv.min), items, query: strip, said }; }
    }

    const hits = tools(wantsLesson && words(strip).some(w => !STOP.has(w)) ? strip : text, said);
    if (!hits.length || hits[0].cover < .34 || hits[0].sc < 6) {
      const v = vids(text, said); if (v.length && v[0].cover >= .6) { const vv = videos.find(x => x.id === v[0].d.ref.id); return { cue: 'lesson', say: L.lesson(vv.title, vv.min), items: pick(v, 3), query: text, said }; }
      return { say: L.unknown, items: [], hint: true };
    }
    const items = pick(hits, max), a = bySlug.get(items[0].slug);
    return { cue: items.length > 1 ? 'found' : 'one', say: items.length > 1 ? L.best(a.title[lang], a.desc[lang], items.length - 1) : L.only(a.title[lang], a.desc[lang]), items, query: text, said };
  }
  return { ask, tool: slug => bySlug.get(slug), inWords: (text, lang) => inWords(text, strings[lang], lang).text };
}
