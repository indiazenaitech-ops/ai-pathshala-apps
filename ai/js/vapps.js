/* Apps for people who cannot see: no screen is needed, everything is said and heard, and "save" puts a real file into the downloads. They run inside the talk-only screen (talk.js):
   touch, speak, hear the answer. vapps/keep.js: notes, shopping list, money diary, phone book, reminder, letter, recorder, timer. vapps/games.js: eight games. vapps/files.js makes the files.
   What they say and the words they understand: vapps/words/<code>.js (12 languages, the same keys). Word lists and letters: ai/data/apps-<code>.json, collected by tools/build_ai.js from the site's own tools.
   What a person keeps in them stays on this device (localStorage aip.say.<app>). They speak with the device's own voice: names, notes and sums cannot be recorded in advance, and one app has one voice.
   An app: (h) => { start(text) -> what to say after its name, hear(text, more), tap(): a touch it wants for itself, doc() -> { name, file, after } for "save", read(), undo(), ... : the commands it knows
   (COMMANDS below, words in `w`), free: takes any words (the name of another app may be meant for this one, so it is asked), busy(): only now, expects(text): these words are certainly for this app, always: say how it works every time, leave(now): a sentence instead of closing, quiet_(): the page is hidden }
   Each gives a sentence, or { say, aloud (how it is said where that is different), sfx, sound (a Blob played after it), keep: false (not repeated by "again") }, or null: not understood.
   Checks: node tools/tests/_vapps.check.mjs (from disk, 12 languages), node tools/tests/_vapps.check.js (browser) */
import { fold, money } from './brain.js';
import { sound, apart } from './sound.js';
import { STR, isolate } from './strings.js';
import { SIGNS, wav } from './clips.js';
import * as files from './vapps/files.js';

export const KEEP = ['notes', 'list', 'money', 'phone', 'remind', 'letter', 'record', 'timer'], GAMES = ['sums', 'cricket', 'memory', 'odd', 'words', 'ttt', 'number', 'ear'];
const COMMANDS = ['save', 'read', 'undo', 'clear', 'new', 'skip', 'back', 'play', 'add', 'total', 'call', 'left', 'end', 'digits'], STOP = { hi: '।', bn: '।', pa: '।', or: '।', ur: '۔' };
export const plain = t => fold(t).replace(/['’`]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
/* the same word, perhaps written differently by the recogniser */
export const alike = (a, b) => { a = plain(a).replace(/ /g, ''); b = plain(b).replace(/ /g, ''); if (!a || !b) return false; if (a === b) return true; const x = sound(a), y = sound(b), n = Math.min(x.length, y.length); return n > 1 && apart(x, y, 2) <= (n < 4 ? .5 : n < 7 ? .95 : 1.4); };

/* the words of one language and the English ones, ready for comparing */
export function matcher(...lists) {
  const all = {}; for (const w of lists) for (const k in w) all[k] = [...new Set([...(all[k] || []), ...w[k].split('|').map(plain).filter(Boolean)])];
  for (const k in all) all[k].sort((a, b) => b.length - a.length); const polite = new Set((all.polite || []).filter(x => !x.includes(' '))), kinds = {}; for (const k in all) kinds[k] = new Set(all[k]);
  const bare = s => { const w = s.split(' '); while (w.length > 1 && polite.has(w[0])) w.shift(); while (w.length > 1 && polite.has(w[w.length - 1])) w.pop(); return w.join(' '); };
  const forms = t => { const s = plain(t); return s ? [s, bare(s)] : []; };
  const exact = (t, k) => forms(t).some(s => kinds[k] && kinds[k].has(s));
  /* one of the phrases somewhere in the text, as whole words: the longest one, or '' */
  const within = (t, k) => { const s = ' ' + plain(t) + ' '; return (all[k] || []).find(p => s.includes(' ' + p + ' ')) || ''; };
  /* the text without that phrase at its beginning or end; null: it is not there, or there is nothing else */
  const cut = (t, k) => { const w = String(t).trim().split(/\s+/), n = w.length; for (const p of all[k] || []) { const m = p.split(' ').length; if (m >= n) continue; if (plain(w.slice(0, m).join(' ')) === p) return w.slice(m).join(' '); if (plain(w.slice(n - m).join(' ')) === p) return w.slice(0, n - m).join(' '); } return null; };
  return { exact, within, cut, all, has: (w, k) => !!kinds[k] && kinds[k].has(w) };
}

/* o: { lang(), facts(): promise, data(lang): promise, voice, keep, put(r): says something by itself, show(text, state), mute(), tone(kind), blocked(): the sentence for "no microphone" } */
/* the ending a clock time takes: 5টায়, 5ଟାରେ, 5 மணிக்கு */
/* a number word with that ending: দুটোয়, ନଅଟାରେ */
const TA = { bn: /^(\S+?)(টায়|টার|টাতে|টা|টোয়|টোর|টো|টেয়|টের|টে)$/, or: /^(\S+?)(ଟାରେ|ଟାବେଳେ|ଟା)$/ }, BN = { 'দু': 2, 'ন': 9, 'ছ': 6, 'তিন': 3, 'চার': 4 };
const HALF = { mr: /^(साडे|सव्वा|पावणे)(\S+)$/, gu: /^(સાડા|સવા|પોણા)(\S+)$/, hi: /^(साढ़े|साढे|सवा|पौने)(\S+)$/, pa: /^(ਸਾਢੇ|ਸਵਾ|ਪੌਣੇ)(\S+)$/, bn: /^(সাড়ে|সওয়া|পৌনে)(\S+)$/, or: /^(ସାଢ଼େ|ସୱା|ପଉଣେ)(\S+)$/ };
/* "in the list": यादीत, লিস্টে */
const IN = /(त|ায়|য়|তে|ে|માં|ରେ|்டில்|ில்|ல|లో|್ಗೆ|ಗೆ|ನಲ್ಲಿ|್ನಲ್ಲಿ|ിൽ)$/;
/* an alarm, not a timer: its number is an hour */
const ALARM = /alarm|अलार्म|অ্যালার্ম|এলার্ম|গজর|गजर|એલાર્મ|અલાર્મ|ਅਲਾਰਮ|ଆଲାର୍ମ|அலாரம்|అలారం|ಅಲಾರಾಂ|ಅಲಾರಂ|ಅಲಾರ್ಮ್|അലാറം|الارم/i;
/* somebody is to be woken */
const WAKE = /\bwake\b|जगा|उठा (दो|देना)|उठाओ|জাগিয়ে|ঘুম থেকে|उठव|જગાડ|ઉઠાડ|ਜਗਾ|ਉਠਾ (ਦਿਓ|ਦੇਣਾ)|ଉଠାଇ ଦି|ଜଗାଇ|எழுப்ப|నిద్ర ?లేప|ಎಬ್ಬಿಸ|ഉണർത്ത|جگا|اٹھا (دو|دینا)/i;
/* words that do not make a sentence long */
const SMALL = /^(i|me|my|want|need|would|like|to|write|make|a|an|the|please|can|could|you|for)$/;
const CLOCK = /^(টা|ଟା|மணி|മണി|గంట|ಗಂಟೆ|वाज|વાગ|ਵਜ|ਵੱਜ|بج)/;
/* பாலும் பிரெட்டும், പാലും ബ്രെഡും: "and" stands at the end of every thing: taken off, and the word gets its own end back */
const CH = { 'ല': 'ൽ', 'ര': 'ർ', 'ന': 'ൻ', 'ള': 'ൾ', 'ണ': 'ൺ' };
function every(t, L) {
  const end = { ta: 'ும்', ml: 'ും' }[L], y = { ta: 'ய', ml: 'യ' }[L]; if (!end) return t; const w = t.split(/\s+/).map(x => x.replace(/[,،]$/, '')), is = x => x.length > end.length + 1 && x.endsWith(end); if (w.filter(is).length < 2) return t;
  const own = x => { const last = x.slice(-1); if (last === y && x.length > 2) return x.slice(0, -1); if (L === 'ml') return CH[last] ? x.slice(0, -1) + CH[last] : x + '്'; return x.endsWith('ட்ட') ? x.slice(0, -1) : /[லரனணளமழ]/.test(last) ? x + '்' : x + 'ு'; };
  return w.map(x => (is(x) ? own(x.slice(0, -end.length)) + ',' : x)).join(' ');
}
/* endings that say "of", "to" or the object, written as one word with the name: রমেশের, ரமேஷுக்கு, રમેશને */
const ENDS = {
  en: 's', bn: 'ের|য়ের|র|কে|রে', mr: 'ासाठी|ेसाठी|साठी|ंचा|ंची|ंचे|ंच्या|ंना|ंनी|ेला|ेचा|ेची|ेचे|ेच्या|ेने|ेत|ाला|ाचा|ाची|ाचे|ाच्या|ाने|चा|ची|चे|च्या|चं|ला|ना|ने|शी', gu: 'નો|ની|નું|ના|ને|એ', or: 'ଙ୍କର|ଙ୍କୁ|ଙ୍କ|ର|କୁ', ta: 'ின்|யின்|வின்|னின்|ுடைய|யுடைய|வுடைய|ோட|யோட|வோட|ுக்கு|க்கு|வுக்கு|விற்கு|ிற்கு|ை|யை|வை|ோடு|ை',
  te: 'ాన్ని|ం|కి|కు|ని|ను|గారి|గారికి', kn: 'ಿಗೆ|ಗೆ|ನಿಗೆ|ನ|ನನ್ನು|ನ್ನು|ಅನ್ನು|ವನ್ನು|ಯನ್ನು|ಿನ|ಯ|ರ|ರಿಗೆ|ವರ|ವರಿಗೆ|ಗೆ', ml: 'െ|ോട്|ിനോട്|ിന്റെ|ന്റെ|യുടെ|ുടെ|യ്ക്ക്|ക്ക്|ിന്|ന്|ിനെ|നെ|യെ|ിലേക്ക്|ലേക്ക്'
};
/* what is left when the last sign is taken off too: ரமேஷ் and ரமேஷுக்கு, పాలు and పాలని, കുമാർ and കുമാറിനെ */
const CHILLU = { 'ൽ': 'ല', 'ർ': 'റ', 'ൻ': 'ന', 'ൾ': 'ള', 'ൺ': 'ണ' }, root = (x, L) => { x = x.replace(/[\u094d\u09cd\u0a4d\u0acd\u0b4d\u0bcd\u0c4d\u0ccd\u0d4d]$/, ''); return L === 'te' || L === 'kn' || L === 'ta' ? x.replace(/[ుುு]$/, '') : L === 'ml' ? x.replace(/[ൽർൻൾൺ]$/, c => CHILLU[c]) : x; };
const forms = (w, L) => { w = plain(w).replace(/ /g, ''); const out = [w]; for (const e of (ENDS[L] || '').split('|')) if (e && w.endsWith(plain(e) || e) && [...w].length - [...e].length > ([...e].length > 1 ? 1 : 2)) out.push(w.slice(0, -e.length)); return [...new Set(out.map(x => root(x, L)))]; };
export function createApps(o) {
  const sets = {}, rnd = () => (window.AIP_RAND || Math.random)(); let cur = null, F = null, D = null, W = null, M = null, L = '', wait = null, listed = false;        /* listed: the names of the apps have just been said */
  async function load() {
    const l = o.lang(); if (!sets[l]) sets[l] = Promise.all([import('./vapps/words/en.js'), import('./vapps/words/' + l + '.js'), import('./vapps/keep.js'), import('./vapps/games.js'), o.facts(), o.data(l)]).then(([en, own, a, b, f, data]) => { if (!f || !data) throw new Error('not here'); const two = k => matcher(own.default[k], l === 'en' ? {} : en.default[k]); return { w: own.default, apps: { ...a.default, ...b.default }, m: two('w'), find: two('find'), f, data }; }).catch(() => { delete sets[l]; return null; });
    const s = await sets[l]; if (s && o.lang() === l) { if (L && L !== l) { drop(); } L = l; W = s; M = s.m; F = s.f; D = s.data; } return s;
  }
  const fill = (t, v) => String(t).replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? v[k] : m)).replace(/([.!?।۔؟])\s*[.।۔]+(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim(), T = (k, v) => fill(W.w.say[k], v), res = x => (typeof x === 'string' ? { say: x } : x);
  /* one sentence after the other: strings and results into one result */
  const join = (...a) => { const r = {}, say = [], loud = []; a.filter(Boolean).forEach(x => { x = res(x); Object.assign(r, x); say.push(x.say); loud.push(x.aloud || x.say); }); r.say = say.filter(Boolean).join(' '); r.aloud = loud.filter(Boolean).join(' '); if (r.aloud === r.say) delete r.aloud; return r; };

  /* "for" and "to" are what a recogniser makes of 4 and 2 */
  const SAID = { hi: 'जीरो वन टू थ्री फोर फाइव सिक्स सेवन एट नाइन टेन', bn: 'জিরো ওয়ান টু থ্রি ফোর ফাইভ সিক্স সেভেন এইট নাইন টেন', mr: 'झिरो वन टू थ्री फोर फाइव्ह सिक्स सेव्हन एट नाइन टेन', gu: 'ઝીરો વન ટુ થ્રી ફોર ફાઇવ સિક્સ સેવન એઇટ નાઇન ટેન', pa: 'ਜ਼ੀਰੋ ਵਨ ਟੂ ਥ੍ਰੀ ਫੋਰ ਫਾਈਵ ਸਿਕਸ ਸੈਵਨ ਏਟ ਨਾਈਨ ਟੈਨ', or: 'ଜିରୋ ୱାନ ଟୁ ଥ୍ରି ଫୋର ଫାଇଭ ସିକ୍ସ ସେଭେନ ଏଟ ନାଇନ ଟେନ', ta: 'ஜீரோ ஒன் டூ த்ரீ ஃபோர் ஃபைவ் சிக்ஸ் செவன் எயிட் நைன் டென்', te: 'జీరో వన్ టూ త్రీ ఫోర్ ఫైవ్ సిక్స్ సెవెన్ ఎయిట్ నైన్ టెన్', kn: 'ಝೀರೋ ಒನ್ ಟೂ ತ್ರೀ ಫೋರ್ ಫೈವ್ ಸಿಕ್ಸ್ ಸೆವೆನ್ ಏಟ್ ನೈನ್ ಟೆನ್', ml: 'സീറോ വൺ ടൂ ത്രീ ഫോർ ഫൈവ് സിക്സ് സെവൻ എയ്റ്റ് നൈൻ ടെൻ', ur: 'زیرو ون ٹو تھری فور فائیو سکس سیون ایٹ نائن ٹین' }, english = w => (SAID[L] || '').split(' ').findIndex(x => x && plain(x) === plain(w));
  const EAR = { to: 2, too: 2, two: 2, tu: 2, for: 4, fore: 4, four: 4, won: 1, one: 1, ate: 8, eight: 8, tree: 3, free: 3, three: 3, sex: 6, six: 6, sicks: 6, tan: 10, nein: 9 };
  /* ---------- what an app may use ---------- */
  function kit(id) {
    const key = 'aip.say.' + id, h = {
      id, W, D, F, lang: L, name: W.w.name[id], t: T, join, plain, alike, money, files, wakes: t => WAKE.test(t), alarm: t => (alarm(t) ? !W.find.within(t, 'timer') ? { t } : { t: h.without(t, [W.find.within(t, 'timer')]).replace(/^(for|at) (?=\d)/i, 'at '), name: h.big((t.match(ALARM) || [h.name])[0]) } : null), whole: (t, p) => { const w = t.split(/\s+/), n = p.split(' ').length; for (let i = 0; i + n <= w.length; i++) if (plain(w.slice(i, i + n).join(' ')) === p) return w.slice(i, i + n).join(' ').replace(/[.,।۔،]+$/, ''); return p; }, go: (i, t) => go(i, t), rnd, wav, put: r => o.put(res(r)), show: o.show, mute: o.mute, tone: o.tone, blocked: o.blocked, save: () => save(), after: t => { const x = W.find.cut(t, id); return x && (idle(plain(x)) || M.exact(x, 'new') || plain(x).split(' ').every(y => (M.all.new || []).includes(y))) ? null : x; }, mine: w => W.find.has(w, id), dial: n => (window.AIP_DIAL || (x => { location.href = x; }))('tel:' + n),
      get: d => { try { const x = JSON.parse(localStorage.getItem(key)); return x === null ? d : x; } catch (e) { return d; } }, set: x => { try { localStorage.setItem(key, JSON.stringify(x)); } catch (e) { } },
      pick: a => a[Math.floor(rnd() * a.length)], shuffle: a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
      is: (t, k) => M.exact(t, k), one: (w, k) => M.has(w, k), within: (t, k) => M.within(t, k), cut: (t, k) => M.cut(t, k), trim(t, k) { for (let x = t; x !== null;) { t = x; x = M.cut(t, k); } return t.trim(); },
      /* the text without these words: each one once, where it stands first */
      without(t, gone) { let w = String(t).trim().split(/\s+/); const flat = x => plain(x).replace(/ /g, ''); for (const g of gone) { const p = flat(g || ''); if (!p) continue; out: for (let i = 0; i < w.length; i++) for (let n = 1; n < 7 && i + n <= w.length; n++) if (flat(w.slice(i, i + n).join('')) === p) { w.splice(i, n); break out; } } return w.join(' '); },
      /* the same name with another ending? */
      kin: (a, b) => { const x = forms(a, L), y = forms(b, L); return x.some(v => v.length > 1 && y.includes(v)); }, forms: w => forms(w, L),
      /* "Ramesh's number": Ramesh. Only endings of two letters or more: a name may well end in the short ones */
      of(t) { const w = t.split(' '), n = w.length - 1, e = (ENDS[L] || '').split('|').sort((a, b) => b.length - a.length).find(x => ([...x].length > 1 || L === 'en') && new RegExp((L === 'en' ? "['’]" : '') + x + '$').test(w[n]) && [...w[n]].length - [...x].length > ([...x].length > 1 ? 1 : 2)); if (e) { w[n] = w[n].slice(0, -e.length).replace(/['’]$/, ''); if (/^(ta|ml|kn)$/.test(L) && /^\p{M}/u.test(e)) w[n] += { ta: '்', ml: '്', kn: '್' }[L]; else if (L === 'ml' && e === 'ന്റെ') w[n] += 'ൻ'; if (L === 'ml') w[n] = w[n].replace(/([ലറരനളണ])്$/, (m, c) => ({ 'ല': 'ൽ', 'റ': 'ർ', 'ര': 'ർ', 'ന': 'ൻ', 'ള': 'ൾ', 'ണ': 'ൺ' })[c]); } return w.join(' '); },
      /* "milk, bread and two soaps" */
      split(t) { const out = []; t = every(String(t), L); for (const part of String(t).replace(/(\d),(?=\d\d)/g, '$1').split(/[,،;؛\n]+/)) { const w = part.trim().split(/\s+/).filter(Boolean); let now = []; for (let i = 0; i < w.length; i++) { const p = (M.all.and || []).find(x => { const m = x.split(' ').length; return plain(w.slice(i, i + m).join(' ')) === x; }); if (p) { out.push(now); now = []; i += p.split(' ').length - 1; } else now.push(w[i]); } out.push(now); } return out.filter(x => x.length).map(x => x.join(' ')); },
      /* is this word (or these two, three words) in what was heard? */
      has(t, word) { const w = plain(t).split(' '); return w.some((x, i) => [1, 2, 3].some(n => i + n <= w.length && alike(w.slice(i, i + n).join(' '), word))); },
      /* without "to the list", "यादीत" */
      into(t) { let w = t.trim().split(/\s+/); const own = x => h.mine(x) || h.forms(x).some(h.mine) || (IN.test(plain(x)) && h.mine(plain(x).replace(IN, ''))), at = x => M.has(plain(x), 'when') || (L === 'en' && /^(to|on|my|shopping)$/i.test(x)); if (w.length > 1 && own(w[0])) { w = w.slice(1); while (w.length > 1 && at(w[0])) w.shift(); } else if (w.length > 1 && own(w[w.length - 1])) { w.pop(); while (w.length > 1 && at(w[w.length - 1])) w.pop(); } return w.join(' '); },
      big: t => (L === 'en' ? t.trim().replace(/^[a-z]/, c => c.toUpperCase()) : t.trim()), dot: STOP[L] || '.', end: t => (/[.!?।۔؟]$/.test(t) ? t : t + (STOP[L] || '.')),
      /* the numbers somebody may have said: of every guess of the recogniser, the likeliest first */
      nums(t, more = []) { const out = []; for (const g of [t, ...more]) { const s = plain(g), R = F.read(g); if (R) R.forEach(x => { if (x.k === 'n') out.push(x.v); }); else (fold(g).match(/\d+(?:\.\d+)?/g) || []).forEach(x => out.push(Number(x))); if (M.exact(s, 'zero')) out.push(0); else if (!out.length) s.split(' ').forEach(w => { const n = english(w); if (n > -1) out.push(n); }); if (EAR[s] !== undefined && (L === 'en' || h.ear === 'en')) out.push(EAR[s]); } return [...new Set(out)]; },
      /* a telephone number: digits, or their names one by one ("double five" too), and the words that are left over */
      numberIn(t) {
        let n = '', tens = 0, times = 1; const rest = [], put = d => { n += d.repeat(times); times = 1; }; for (const w of String(t).trim().split(/\s+/)) {
          const p = plain(w).replace(/ /g, ''); if (!p) continue; if (/^\d+$/.test(p)) { tens = 0; put(p); continue; } if (M.has(p, 'twice')) { times = 2; tens = 0; continue; } if (M.has(p, 'thrice')) { times = 3; tens = 0; continue; } if (M.has(p, 'zero')) { put('0'); tens = 0; continue; }
          const en = english(p); if (en > -1 && en < 10) { put(String(en)); tens = 0; continue; } const R = F.read(p), x = R && R.length === 1 && R[0].k === 'n' && R[0].word ? R[0].v : NaN; if (!(x >= 0 && x < 100 && x % 1 === 0)) { rest.push(w); tens = 0; continue; } if (tens && x < 10 && x > 0) { n = n.slice(0, -1) + x; tens = 0; } else { put(String(x)); tens = x > 19 && x % 10 === 0 ? x : 0; }
        } return { n, rest: rest.join(' ') };
      },
      /* a question of yes or no; must: it is asked until there is an answer */
      ask(yes, no, must) { wait = { yes, no, must }; }, yes: t => F.consent(t, L),
      date: n => F.written(n, L), short: n => F.written(n, L, true), today: () => F.today(),
      clock(min) { const x = Math.floor(min / 60) % 24, p = W.w.say.parts[x < 4 || x > 19 ? 0 : x < 12 ? 1 : x < 16 ? 2 : 3], m = min % 60; return T('clock', { time: (x % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : ''), part: L === 'bn' && (x === 16 || x === 17) ? 'বিকেল' : p }).replace(/:(\d\d)(টা|ଟା)/, '$2 $1'); },
      /* "5 in the evening", "half past four", 17:30 -> minutes after midnight, or NaN. strict: only when it is surely a time */
      time(t, strict) {
        t = h.apart(t); const R = F.read(t) || [], mark = R.findIndex((x, i) => x.k === 'n' && x.v >= 0 && x.v <= 24 && !(R[i + 1] && /^(u:|rs|dozen|people|day)/.test(R[i + 1].k) && !h.oclock(R[i + 1])) && ((R[i + 1] && (R[i + 1].k === 'time' || h.oclock(R[i + 1]))) || (R[i - 1] && R[i - 1].k === 'at'))), s = ' ' + fold(t).replace(/([ap])\.?\s?m\b\.?/g, '$1m') + ' ', c = /(\d{1,2})\s?[:.]\s?(\d\d)(?!\d)/.exec(s), ap = /(\d{1,2})\s?([ap])m\b/.exec(s), has = k => !!M.within(t, k), noon = has('noon'), night = has('night'), am = (ap && ap[2] === 'a') || / am /.test(s) || has('am'), pm = (ap && ap[2] === 'p') || / pm /.test(s) || has('pm');
        if (strict && mark < 0 && !c && !noon && !night && !am && !pm) return NaN; let v = c ? Number(c[1]) + Number(c[2]) / 60 : ap ? Number(ap[1]) : mark > -1 ? R[mark].v : NaN; if (isNaN(v)) { const n = h.nums(t).filter(x => x >= 0 && x <= 24); if (n.length) v = n[n.length - 1]; } if (isNaN(v)) return noon && !strict ? 720 : NaN; if (v < 0 || v > 24) return NaN;
        if (/half past/.test(s) && v % 1 === 0) v += .5; else if (/quarter past/.test(s)) v += .25; else if (/quarter to/.test(s)) v -= .25; const x = Math.floor(v); let add = 0; if (x < 12 && !am) { if (pm || (noon && x < 6) || (night && x > 5)) add = 12; else if (!night && !noon && x > 0 && x < 7) add = 12; } if (x === 12 && ((night && !noon) || (am && !noon))) add = -12; return Math.round((v + add) * 60) % 1440;
      },
      /* साडेआठ, સાડાઆઠ -> two words */
      halves: t => String(t).split(/(\s+)/).map(w => { const p = HALF[L] && w.match(HALF[L]), R = p && F.read(p[2]); return R && R.length && R[0].k === 'n' ? p[1] + ' ' + p[2] : w; }).join(''),
      /* 5টায় -> 5 টায় */
      apart: t => h.halves(t).replace(/(तास|मिनिट)ां(नंतर|नी)(?=\s|$)/g, (m, u) => (u === 'तास' ? 'तास' : 'मिनिटे') + ' नंतर').replace(/(\d)(?=\p{L})([\p{L}\p{M}]+)/gu, (m, d, e) => (M.has(plain(e), 'when') ? d + ' ' + e : m)).split(/(\s+)/).map(w => { const e = TA[L] && w.match(TA[L]); if (!e) return w; const n = BN[e[1]], R = n ? null : F.read(e[1]); return n ? n + ' ' + e[2] : R && R.length === 1 && R[0].k === 'n' && R[0].word && R[0].v < 13 ? R[0].v + ' ' + e[2] : w; }).join(''),
      /* "11 o'clock" where the word for it is a form of "hour": Telugu, Kannada */
      oclock: x => /^(u:h|\?|_)$/.test(x.k) && !!x.src && (x.k === 'u:h' || CLOCK.test(x.src)) && (M.all.when || []).includes(plain(x.src)),
      /* "in 2 hours", "10 minutes from now" -> how many seconds from now, or NaN */
      later(t) { t = h.apart(t); const R = F.read(t) || [], i = R.findIndex(x => /^u:(h|min)$/.test(x.k)); if (i < 0) return NaN; const after = R.slice(i + 1, i + 5).some(x => x.k === 'after'), into = R.slice(Math.max(0, i - 3), i).some(x => x.k === '_' && /^(in|within)$/.test(x.src)); const rest = i < 3 && /^(n|half)$/.test(R[0].k) ? (R[i + 1] || {}).src : ''; return after || into || (rest && L !== 'en' && M.has(plain(rest), 'when')) ? h.span(t) : NaN; },
      /* a length of time said in words -> seconds; a bare number means minutes */
      span(t) { const R = F.read(t); if (!R) return NaN; let sum = 0, got = false; R.forEach((x, i) => { const u = { 'u:h': 3600, 'u:min': 60, 'u:s': 1 }[x.k]; if (!u) return; const p = R.slice(0, i).reverse().find(y => y.k === 'n' || y.k === 'half' || /^u:/.test(y.k)); got = true; sum += u * (p && p.k === 'n' ? p.v : p && p.k === 'half' ? .5 : 1); }); if (!got) { const n = R.filter(x => x.k === 'n'); if (n.length === 1) sum = n[0].v * 60; } return sum > 0 ? Math.round(sum) : NaN; },
      len(sec) { sec = Math.round(sec); const p = [['hours', Math.floor(sec / 3600)], ['minutes', Math.floor(sec / 60) % 60], ['seconds', sec % 60]].filter(x => x[1]); return (p.length ? p : [['seconds', 0]]).map(([k, n]) => T(n === 1 ? k + '1' : k, { n })).join(' '); },
      /* the thing itself, without the day and the time that were said with it */
      undated(t, clock, soon) {
        const X = '\u0001'; if (clock || soon) t = h.apart(t); const c = !clock || soon ? null : /\d{1,2}\s?[:.]\s?\d\d(\s?[ap]\.?\s?m\b\.?)?|\d{1,2}\s?[ap]\.?\s?m\b\.?/i.exec(t); if (c) t = t.replace(c[0], ' ' + X + ' '); let w = t.trim().split(/\s+/); const flat = x => plain(x).replace(/ /g, '');
        const out = g => { const p = flat(g || ''); if (p) for (let i = 0; i < w.length; i++) for (let n = 1; n < 7 && i + n <= w.length; n++) if (!w.slice(i, i + n).includes(X) && flat(w.slice(i, i + n).join('')) === p) { w.splice(i, n, X); return; } };
        for (let n = 5; n; n--) for (let i = 0; i + n <= w.length; i++) { const p = w.slice(i, i + n); if (p.includes(X)) continue; const r = F.read(p.join(' ')); if (r && r.length === 1 && r[0].k === 'dt') w.splice(i, n, X); }        /* "5 January" */
        const R = F.read(w.filter(x => x !== X).join(' ')) || [], clockN = R.findIndex((x, i) => x.k === 'n' && ((R[i + 1] && (R[i + 1].k === 'time' || h.oclock(R[i + 1]))) || (R[i - 1] && R[i - 1].k === 'at')));
        if (soon) R.forEach(x => { if (/^(n|half|after|u:h|u:min)$/.test(x.k)) out(x.src); }); else if (clock) { if (!c) { const n = clockN > -1 ? R[clockN] : R.filter(x => x.k === 'n').pop(); if (n) out(n.src); if (clockN > -1 && R[clockN + 1] && /^(time|u:h)$/.test(R[clockN + 1].k)) out(R[clockN + 1].src); } ['am', 'noon', 'pm', 'night'].forEach(k => out(M.within(w.filter(x => x !== X).join(' '), k))); }
        R.forEach((x, i) => { if (/^(tom2?|kal|parso|today|w:\d)$/.test(x.k)) { if (R[i - 1] && R[i - 1].k === 'next') out(R[i - 1].src); out(x.src); } });
        for (let on = true; on;) { on = false; for (let i = 0; i < w.length && !on; i++) if (w[i] === X) for (const n of [3, 2, 1]) { const a = i - n < 0 ? [] : w.slice(i - n, i), b = w.slice(i + 1, i + 1 + n), fits = p => p.length === n && !p.includes(X) && (M.has(plain(p.join(' ')), 'when') || (L === 'en' && n === 1 && /^(this|an?)$/i.test(p[0])) || (!clock && ['am', 'noon', 'pm', 'night'].some(k => M.has(plain(p.join(' ')), k)))); if (fits(b)) { w.splice(i + 1, n); on = true; break; } if (L === 'en' && fits(a)) { w.splice(i - n, n); on = true; break; } } }
        return h.trim(w.filter(x => x !== X).join(' ').replace(/^[,،;:\s]+|[,،;:\s]+$/g, ''), 'polite').replace(/^(to|that|about|and) (?=\S)/i, '');
      },
      /* the part of the day that was named, or '' */
      part: t => ['am', 'noon', 'pm', 'night'].map(k => M.within(t, k)).find(Boolean) || '',
      /* "remind me" in the middle of a sentence */
      asked(t) { const p = W.find.within(t, id); return p && p.includes(' ') ? h.without(t, [p]) : t; },
      digits: n => String(n).split('').join(' '),
      /* a sum as it is said: 7 times 8 */
      sum: t => { const [, , , plus, minus, div] = SIGNS[L]; return t.replace(/\+/g, plus).replace(/−/g, minus).replace(/÷/g, div).replace(/×/g, STR[L].times); },
      /* the screen stays on: gives the function that lets it sleep again */
      awake() { let lock = null, done = false; const get = () => { if (!done && !document.hidden && navigator.wakeLock) navigator.wakeLock.request('screen').then(x => { if (done) x.release(); else lock = x; }).catch(() => { }); }; get(); document.addEventListener('visibilitychange', get); return () => { done = true; document.removeEventListener('visibilitychange', get); if (lock) lock.release().catch(() => { }); }; }
    }; return h;
  }

  const tools = { later: t => kit('timer').later(t), time: (t, s) => kit('timer').time(t, s) };
  /* ---------- opening, hearing, closing ---------- */
  const names = ids => ids.map(i => W.w.name[i]).join(', '), menu = k => T(k, { a: names(KEEP), b: names(GAMES) }), ALL = [...KEEP, ...GAMES];
  function open(id, text = '') {
    if (cur && cur.a.leave) cur.a.leave(true); wait = null; const h = kit(id), a = W.apps[id](h), first = !o.keep.get('app.' + id, ''); cur = { id, h, a }; o.keep.set('app.' + id, '1');
    const how = first || a.always; return join(h.name + (STOP[L] || '.'), how ? W.w.how[id] : '', a.start ? a.start(text) : '', how ? '' : T('helpme'));
  }
  function close() { const a = cur.a, name = cur.h.name, stay = a.leave && a.leave(false); if (stay) return res(stay); cur = null; wait = null; return { say: T('closed', { name }), keep: false }; }
  function drop() { if (cur && cur.a.leave) cur.a.leave(true); cur = null; wait = null; }
  /* which app somebody asks for; `loose`: its name may stand in a longer sentence */
  const few = new Set(['_', 'n', 'half', 'open', 'this', 'at', 'now']), idle = t => plain(t).split(' ').every(w => { if (!w || M.has(w, 'go') || M.has(w, 'polite') || M.has(w, 'add')) return true; const R = F.read(w); return !!R && R.every(x => few.has(x.k) || /^u:/.test(x.k)); });
  /* "set an alarm for 6 in the morning": the bell of the timer rings only while the page is open, so this is a reminder */
  const alarm = t => { if (WAKE.test(t) && !isNaN(tools.time(t, true))) return true; if (!W.find.within(t, 'timer')) return false; const R = F.read(t); return !(R || []).some(x => /^u:(min|s)$/.test(x.k)) && isNaN(tools.later(t)) && !isNaN(tools.time(t, !ALARM.test(t))); };
  function find(text, more = [], loose = true) {
    if (!W) return ''; for (const g of [text, ...more]) { if (M.exact(g, 'apps')) return 'menu'; if (M.exact(g, 'games')) return 'games'; const id = ALL.find(i => W.find.exact(g, i)); if (id) return id; } if (!loose) return '';
    const n = plain(text).split(' ').length; let best = '', len = 0; for (const i of ALL) { const p = W.find.within(text, i); if (!p || p.length <= len) continue; const m = p.split(' ').length, rest = (' ' + plain(text) + ' ').replace(' ' + p + ' ', ' ').trim(); if (m > 1 ? n <= m + 4 || (L === 'en' && rest.split(' ').filter(w => w && !SMALL.test(w)).length < 3) || ((i === 'remind' || i === 'notes') && W.find.cut(text, i) !== null) : idle(rest) || (i === 'remind' && W.find.cut(text, i) !== null && (!isNaN(F.day(text)) || (L !== 'en' && !alike(p, W.w.name.remind))))) { best = i; len = p.length; } } return best || alarm(text) ? (best === 'timer' || !best) && alarm(text) ? 'remind' : best : '';
  }
  const say = r => { if (!r) return r; r = res(r); if (r.say) r.say = isolate(L === 'ur' ? r.say.replace(/, /g, '، ') : r.say, L); return r; }, go = (id, text) => { listed = id === 'menu' || id === 'games'; return listed ? { say: menu(id) } : open(id, text); };
  /* "open the notes", from outside any app: what to say, or null */
  const start = (text, more) => { const id = find(text, more); return id ? say(go(id, text)) : null; };
  function heard(text, more = []) {
    const { a, id } = cur, words = plain(text).split(' ').length, all = [text, ...(words < 4 ? more : [])], own = W.find.cut(text, id); if (own) all.push(own);        /* "save the shopping list": "save the" */
    if (listed) { listed = false; const next = find(text, more, false); if (next) return go(next, text); }
    if (wait) { const w = wait, yn = all.map(g => F.consent(g, L)).find(Boolean); if (yn) { wait = null; return yn === 'yes' ? w.yes() : w.no(); } }
    const f = a.first && a.first(text); if (f) return f;
    const c = words < 8 && COMMANDS.find(k => (a[k] || (k === 'save' && a.doc)) && all.some(g => M.exact(g, k))); if (c && !(wait && wait.must && c !== 'back')) { wait = null; const r = c === 'save' ? save() : a[c](); if (r) return r; }
    if (!c && !wait && words < 5 && !a.play && a.read && id !== 'ttt' && all.some(g => M.exact(g, 'play'))) { const r = a.read(); if (r) return r; }
    const g = words < 6 ? all.map(x => F.command(x)).find(Boolean) : null; if (g === 'leave') return close(); if (g === 'help') return { say: W.w.how[id] }; if (['again', 'slow', 'fast', 'stop'].includes(g)) return { cmd: g }; if (g === 'next' && a.skip) { wait = null; const r = a.skip(); if (r) return r; }
    if (wait && wait.must) return { say: T('yn'), keep: false }; wait = null;
    if (W.find.exact(text, id)) { const r = a.new ? a.new() : open(id); if (r) return r; } const other = a.expects && a.expects(text) ? '' : find(text), listen = () => a.hear(text, more) || { say: T('lost'), keep: false, sfx: 'no' };
    if (other && other !== id) { if (a.free && !(['remind', 'list'].includes(id) && W.find.exact(text, other)) && (!a.busy || a.busy()) && other !== 'menu' && other !== 'games') { wait = { yes: () => go(other, text), no: listen }; return { say: T('switch', { name: W.w.name[other] }), keep: false }; } return go(other, text); }
    return listen();
  }
  /* the app's file goes into the downloads, and its name is said */
  function save() {
    const d = cur.a.doc && cur.a.doc(); if (!d) return { say: T('nosave'), keep: false }; const name = files.save(d.name + ' ' + F.written(d.day === undefined ? F.today() : d.day, L, true), d.file), ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /mac/i.test(navigator.platform || ''));
    return Object.assign(join(T(ios ? 'saved_ios' : 'saved', { name }), d.after), { sfx: 'ok' });
  }
  return { load, start, find, close, drop, open: (id, t) => say(open(id, t)), hear: (t, more) => say(heard(t, more)), menu: k => ({ say: menu(k) }), hint: () => T('hint'), has: id => ALL.includes(id), tap: () => !!(cur && cur.a.tap && cur.a.tap()), quiet: () => { if (cur && cur.a.quiet_) cur.a.quiet_(); }, get on() { return cur ? cur.id : ''; }, get ear() { return (cur && cur.h.ear) || ''; }, get ready() { return !!W && L === o.lang(); } };
}
