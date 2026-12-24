/* The assistant's brain. Runs entirely in the browser: no server, no API key, nothing sent anywhere.
   It is a matcher and a calculator, not a language model. It understands English, Hindi and Hinglish well enough to
   find the right tool or lesson, do everyday sums (GST, EMI, percentages, age, arithmetic) and move around the site.
     const brain = createBrain({ apps, videos });
     brain.ask('18% GST on 4500', { lang: 'en', last: [...] })  ->  { say, items, action, query }
   apps:   [{ slug, cat, title:{en,hi}, desc:{en,hi}, tags }]     videos: [{ id, title, lang, min, app }]
   items:  [{ type:'tool', slug } | { type:'video', id }]
   action: { go:'explore', cat } | { go:'learn' } | { go:'more' } | { open:item } | { lang:'hi' } | { href } | { stop:true } */

const STOP = new Set(('a an the i me my we our you your it its is am are was be been do does did can could will would should shall may to of for on in at by from with into and or but so if then than that this these those there here ' +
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
  return String(s || '').toLowerCase().normalize('NFC')
    .replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d)))
    .normalize('NFD').replace(/[\u0300-\u036f\u093c]/g, '').normalize('NFC').replace(/\u093c/g, '');   /* accents and the Hindi nukta */
}
function words(s) { return fold(s).replace(/[^\p{L}\p{M}\p{N}%+.]+/gu, ' ').split(/\s+/).map(w => w.replace(/^\.+|\.+$/g, '')).filter(Boolean); }
function stem(w) { return /^[a-z]{3,}s$/.test(w) && !/(ss|us|is)$/.test(w) ? w.slice(0, -1) : w; }

/* ---------- numbers ---------- */
const UNIT = { lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, 'लाख': 1e5, crore: 1e7, crores: 1e7, cr: 1e7, 'करोड': 1e7, k: 1e3, thousand: 1e3, hazar: 1e3, hazaar: 1e3, 'हजार': 1e3, hundred: 100, sau: 100, 'सौ': 100, million: 1e6 };
const UNIT_RE = Object.keys(UNIT).sort((a, b) => b.length - a.length).join('|');
const NUM = '(\\d+(?:\\.\\d+)?)(?:\\s*(' + UNIT_RE + ')(?![\\p{L}\\p{M}]))?';
function plain(s) { return fold(s).replace(/(\d),(?=\d)/g, '$1').replace(/(?:₹|\brs\.?|\binr\b|\brupees?\b|\brupaye\b|रुपये|रुपए|रु\.?(?![\p{L}\p{M}]))\s*/gu, ' ').replace(/\bper\s?cent(age)?\b|प्रतिशत|फीसदी|\bpratishat\b/g, m => /age$/.test(m) ? ' percentage ' : '%').replace(/\s+/g, ' ').trim(); }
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
  if (m) { d = +m[1]; mo = +m[2]; y = +m[3]; }
  else {
    const mi = t => MONTHS.findIndex(a => a.some(x => t.indexOf(x) === 0));
    if ((m = /(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([\p{L}\p{M}]{3,})\s+(\d{4})/u.exec(s)) && mi(m[2]) >= 0) { d = +m[1]; mo = mi(m[2]) + 1; y = +m[3]; }
    else if ((m = /([\p{L}\p{M}]{3,})\s+(\d{1,2})(?:st|nd|rd|th)?\s+(\d{4})/u.exec(s)) && mi(m[1]) >= 0) { d = +m[2]; mo = mi(m[1]) + 1; y = +m[3]; }
    else return null;
  }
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

function sums(raw, L, now) {
  const s = plain(raw), tool = (...a) => a.map(slug => ({ type: 'tool', slug }));
  const pct = new RegExp('(\\d+(?:\\.\\d+)?)\\s*%').exec(s);

  if (/\bgst\b|जीएसटी/.test(s) && /\d/.test(s)) {
    const rest = pct ? s.replace(pct[0], ' ') : s, am = amounts(rest);
    if (am.length === 1 && am[0] > 0) {
      const rate = pct ? Number(pct[1]) : 18, a = am[0], incl = /\b(remove|inclusive|including|included|exclude|excluding|reverse|hata|hatao|hatana)\b|हटा|सहित/.test(s);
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
  if ((m = /(\d+(?:\.\d+)?)\s*(?:out of|\/|में से|mein se|me se)\s*(\d+(?:\.\d+)?)/.exec(s)) && (/out of|से| se/.test(m[0]) || /percent|%|marks|अंक|नंबर/.test(s)) && Number(m[2]) > 0) {
    let a = Number(m[1]), b = Number(m[2]); if (/से/.test(m[0]) || / se/.test(m[0])) { [a, b] = [Math.min(a, b), Math.max(a, b)]; }
    return { say: L.outOf(num(a), num(b), num(Math.round(a / b * 10000) / 100)), items: tool('percentage-calculator', 'cgpa-percentage-calculator') };
  }
  if ((m = new RegExp('(\\d+(?:\\.\\d+)?)\\s*%\\s*(?:of|का|ka)\\s*' + NUM, 'u').exec(s))) return { say: L.pctOf(m[1], num(val(m, 2)), num(val(m, 2) * Number(m[1]) / 100)), items: tool('percentage-calculator') };
  if ((m = new RegExp(NUM + '\\s*(?:का|ka)\\s*(\\d+(?:\\.\\d+)?)\\s*%', 'u').exec(s))) return { say: L.pctOf(m[3], num(val(m, 1)), num(val(m, 1) * Number(m[3]) / 100)), items: tool('percentage-calculator') };
  if (/\b(born|birth|dob|age|umar|umr|janm)\b|जन्म|उम्र|पैदा/.test(s)) {
    const b = findDate(s);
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
  return function search(q) {
    const raw = words(q).filter(w => !STOP.has(w) && !/^[\d.%+]+(kb|mb)?$/.test(w)).map(stem), uniq = [...new Set(raw)];
    if (!uniq.length) return [];
    const phrase = uniq.join(' ');
    return docs.map(d => {
      let sc = 0, got = 0;
      uniq.forEach(w => {
        let b = hit(d, w) * idf(w);
        (SYNF[w] || []).forEach(x => { const f = stem(fold(x)); b = Math.max(b, hit(d, f) * idf(f) * .85); });
        if (b > 0) { got++; sc += b; }
      });
      if (!sc) return null;
      if (uniq.length > 1) { if (d.text.indexOf(phrase) >= 0) sc *= 1.6; else for (let i = 0; i < uniq.length - 1; i++) if (d.text.indexOf(uniq[i] + ' ' + uniq[i + 1]) >= 0) sc *= 1.2; }
      return { d, sc: sc * (.35 + .65 * got / uniq.length) * (d.boost || 1), cover: got / uniq.length };
    }).filter(Boolean).sort((a, b) => b.sc - a.sc);
  };
}

export function createBrain({ apps, videos, popular = [], strings }) {
  const bySlug = new Map(apps.map(a => [a.slug, a]));
  const mk = (ref, title, tags, desc, boost) => { const w = s => new Set(words(s).map(stem)); return { ref, title: w(title), tags: w(tags), desc: w(desc), text: words(title + ' ' + tags).map(stem).join(' '), boost }; };
  const tools = indexOf(apps.map(a => mk({ type: 'tool', slug: a.slug }, a.title.en + ' ' + a.title.hi + ' ' + a.slug.replace(/-/g, ' '), a.tags, a.desc.en + ' ' + a.desc.hi, popular.includes(a.slug) ? 1.15 : 1)));
  const vids = indexOf(videos.map(v => mk({ type: 'video', id: v.id }, v.title, '', '', v.min ? 1.5 : 1)));

  function pick(hits, max) { if (!hits.length) return []; const top = hits[0].sc; return hits.filter(h => h.sc >= top * .5).slice(0, max).map(h => h.d.ref); }

  function ask(text, ctx) {
    const lang = ctx.lang === 'hi' ? 'hi' : 'en', L = strings[lang], last = ctx.last || [], now = ctx.now || new Date(), max = ctx.max || 5;      /* max: how many cards fit on the screen */
    const s = fold(text).replace(/[?!।,]+/g, ' ').replace(/\s+/g, ' ').trim(), W = s.split(' ');
    const is = re => re.test(s);
    if (!s) return { say: L.empty, items: [] };

    if (is(/^(stop|quiet|cancel|bas|chup|ruko|रुको|बस|चुप)( now| please)?$/)) return { say: '', items: [], action: { stop: true } };
    /* "can you speak in hindi" changes the language; "bank application in hindi" is a search: every other word must be about talking */
    const onlyTalk = s.split(' ').every(w => /^(in|to|speak|speaking|switch|change|talk|talking|reply|answer|continue|chat|say|hindi|english|language|the|it|me|with|you|u|we|i|can|could|will|would|want|like|let|lets|us|s|do|please|pls|now|only|this|site|website|page|everything|all|again|back|show|see|open|use|ok|okay|hey|hi|hello|from)$/.test(w));
    if ((onlyTalk && is(/\b(in|to|speak|switch|change|talk)\b.*\bhindi\b$/) || is(/^hindi$|^hindi (me|mein) (bolo|baat karo)|^हिंदी|^हिन्दी|हिंदी में (बोलो|बात)/)) && W.length <= 6 && !is(/typ|translat|convert|voice|letter|phrase|sentence|meaning|words?|vaky|वाक्य|khadi|varnamala|alphabet|number|counting|ginti|chart|names?\b|naam|fruit|vegetable|animal|bird|colou?r|months?\b|days?\b|नाम|बारहखडी|बाराखडी|वर्णमाला|गिनती|पहाडे|पहाडा|चार्ट/)) return { say: strings.hi.switched, items: [], action: { lang: 'hi' } };
    if ((onlyTalk && is(/\b(in|to|speak|switch|change|talk)\b.*\benglish\b$/) || is(/^english$|अंग्रेजी में (बोलो|बात)|^अंग्रेजी$/)) && W.length <= 6 && !is(/typ|translat|convert|voice|letter|phrase|sentence|meaning|words?|vaky|वाक्य|khadi|varnamala|alphabet|number|counting|ginti|chart|names?\b|naam|fruit|vegetable|animal|bird|colou?r|months?\b|days?\b|नाम|बारहखडी|बाराखडी|वर्णमाला|गिनती|पहाडे|पहाडा|चार्ट/)) return { say: strings.en.switched, items: [], action: { lang: 'en' } };

    /* following up on the cards on screen */
    if (last.length) {
      const nth = [/\b(first|1st|pehla|pahla)\b|पहला|पहली|पहले/, /\b(second|2nd|doosra|dusra)\b|दूसरा|दूसरी/, /\b(third|3rd|teesra|tisra)\b|तीसरा|तीसरी/, /\b(fourth|4th|chautha)\b|चौथा|चौथी/, /\b(fifth|5th)\b|पांचवा/].findIndex(r => r.test(s));
      if (nth >= 0 && W.length <= 5) return last[nth] ? { say: L.opening, items: last, action: { open: last[nth] } } : { say: L.onlyN(last.length), items: last };
      if (is(/^(yes|yeah|yep|ok|okay|sure|open|open it|open that|open this|launch it|start it|go|do it|haan|ha|kholo|ise kholo|हां|हाँ|खोलो|इसे खोलो|खोलिए)( please)?$/)) return { say: L.opening, items: last, action: { open: last[0] } };
      if (is(/^(more|show more|others?|something else|next|aur|aur dikhao|और|और दिखाओ|दूसरे)( please| options?)?$/) && ctx.query) {
        const seen = new Set((ctx.shown || last).map(i => i.slug || i.id)), all = tools(ctx.query), more = all.filter(h => !seen.has(h.d.ref.slug) && h.sc >= all[0].sc * .3).slice(0, max).map(h => h.d.ref);
        return more.length ? { say: L.more, items: more, query: ctx.query } : { say: L.noMore, items: last, query: ctx.query };
      }
    }
    if (is(/^(hi|hello|hey|namaste|namaskar|good (morning|afternoon|evening)|नमस्ते|नमस्कार|हेलो|हैलो)( there| ji| जी| pathshala)?$/)) return { say: L.hello, items: [] };
    if (is(/\b(thanks|thank you|thankyou|dhanyavad|dhanyawad|shukriya)\b|धन्यवाद|शुक्रिया/)) return { say: L.thanks, items: [] };
    if (is(/who are you|your name|are you (a |an )?(ai|robot|human|real|chatgpt|gemini|jarvis)|tum kaun|aap kaun|(तुम|आप) कौन/)) return { say: L.who, items: [] };
    if (is(/what (all )?can (you|i) do|what do you do|how (do|does) (you|this) work|^help( me)?$|kya kar sakte|क्या कर सकते|^मदद/)) return { say: L.can(apps.length), items: [], hint: true };
    if (is(/what('?s| is) the time|what time|kitne baje|time kya|कितने बजे|समय क्या/)) return { say: L.time(now), items: [] };
    if (is(/what('?s| is) (the |today'?s )?date|which day|aaj kya (tarikh|din)|आज (क्या|कौन)/)) return { say: L.date(now), items: [{ type: 'tool', slug: 'age-date-calculator' }] };
    if (is(/surprise|random|anything|kuch bhi|कुछ भी/) && W.length <= 5) { const a = apps[Math.floor((ctx.rand || Math.random)() * apps.length)]; return { cue: 'surprise', say: L.surprise(a.title[lang], a.desc[lang]), items: [{ type: 'tool', slug: a.slug }] }; }

    const calc = sums(text, L, now); if (calc) return calc;

    /* the pages behind More */
    const ps = s.replace(/^(please )?(show |see |open |go to |take me to )?(me )?(the )?/, '').replace(/ page$| (dikhao|kholo|दिखाओ|खोलो|पेज)$/, '').trim();
    const page = [['contact', /^(contact|contact us|contact you|support|email address)$|how (do|can) (i|we) (contact|reach|email|write to) (you|u)|^(संपर्क|संपर्क करना है)$|(आपसे|तुमसे) संपर्क/], ['about', /^(about|about us|about you)$|who (made|built|runs) (this|you)|हमारे बारे में|आपके बारे में|किसने बनाया/], ['privacy', /^privacy( policy)?$|is my data safe|^(गोपनीयता|प्राइवेसी)$/], ['terms', /^terms( of use| and conditions)?$/],
      ['signin', /^(sign ?in|log ?in|my account|साइन इन|लॉग ?इन)$/], ['schools', /^for (schools?|principals)$|^(स्कूलों|स्कूल) के लिए$/], ['business', /^for (business|businesses|teams)$|^(बिजनेस|व्यापार) के लिए$/]].find(p => p[1].test(ps));
    if (page) return { say: L.opening, items: [], action: { go: page[0] } };

    /* "English sentences with Hindi meaning", "tamil ke vakya": the page with 456 lines in that language (/learn/) */
    if (is(/\b(sentences?|vaky?a|phrases)\b|वाक्य/) && !is(/\b(quiz|game|maker?|write|correct|grammar)\b|बनाओ/)) {
      const who = { english: 'english|angrezi|angreji|अंग्रेजी|इंग्लिश', hindi: 'hindi|हिंदी|हिन्दी', tamil: 'tamil|तमिल', telugu: 'telugu|तेलुगु|तेलुगू', kannada: 'kannada|कन्नड', malayalam: 'malayalam|मलयालम', marathi: 'marathi|मराठी', bengali: 'bengali|bangla|बांग्ला|बंगाली|बंगला', gujarati: 'gujarati|गुजराती', punjabi: 'punjabi|पंजाबी', odia: 'odia|oriya|ओडिया|उडिया', urdu: 'urdu|उर्दू' };
      const own = lang === 'hi' ? 'hindi' : 'english', x = Object.keys(who).filter(k => new RegExp('(^| )(' + who[k].split('|').map(fold).join('|') + ')( |$)').test(s)), to = x.find(k => k !== own && !(k === 'hindi' && x.includes('english')));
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
      const v = vids(strip).filter(h => h.cover >= .5), t = tools(strip).filter(h => h.cover >= .5);
      const items = pick(v, 3).concat(pick(t, 2)).slice(0, max);
      if (v.length) { const vv = videos.find(x => x.id === items[0].id); return { cue: 'lesson', say: L.lesson(vv.title, vv.min), items, query: strip }; }
    }

    const hits = tools(text);
    if (!hits.length || hits[0].cover < .34 || hits[0].sc < 6) {
      const v = vids(text); if (v.length && v[0].cover >= .6) { const vv = videos.find(x => x.id === v[0].d.ref.id); return { cue: 'lesson', say: L.lesson(vv.title, vv.min), items: pick(v, 3), query: text }; }
      return { say: L.unknown, items: [], hint: true };
    }
    const items = pick(hits, max), a = bySlug.get(items[0].slug);
    return { cue: items.length > 1 ? 'found' : 'one', say: items.length > 1 ? L.best(a.title[lang], a.desc[lang], items.length - 1) : L.only(a.title[lang], a.desc[lang]), items, query: text };
  }
  return { ask, tool: slug => bySlug.get(slug) };
}
