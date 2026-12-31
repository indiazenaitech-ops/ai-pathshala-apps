/* node tools/tests/_ai_lang.check.mjs [codes] [--all] : the assistant in the ten languages of ai/js/lang/<code>.js.
   1. the texts: every key of the English texts is there, the {places} are right, the right script, no text left in English, lengths
   2. the questions: tools/tests/ai-questions/<code>.json { intent: ["way to ask it", ...] } against tools/tests/ai-intents.json
      ("en" = the question in English, and what must happen). --all prints every answer.   en : the intents themselves, in English
   Any other question:  node tools/tests/_ai_lang.check.mjs ta --ask "..." */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { createBrain, translator, fold } from '../../ai/js/brain.js'; import { STR, addLang } from '../../ai/js/strings.js'; import { loadFacts } from './_facts_load.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..'), json = f => JSON.parse(fs.readFileSync(path.join(here, f), 'utf8'));
const cat = l => { const w = {}; new Function('window', fs.readFileSync(path.join(root, 'catalog', l + '.js'), 'utf8'))(w); return w.EDU_CAT; };
const args = process.argv.slice(2), at = args.indexOf('--ask'), ASK = at >= 0 ? args.splice(at)[1] : '', all = args.includes('--all'), codes = args.filter(a => /^[a-z]{2}$/.test(a));
const LANGS = codes.length ? codes : ['bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'], now = new Date(2026, 11, 22, 18, 5), INTENTS = json('ai-intents.json'), videos = JSON.parse(fs.readFileSync(path.join(root, 'ai/data/videos.json'), 'utf8'));
const SCRIPT = { bn: '\\u0980-\\u09ff', mr: '\\u0900-\\u097f', gu: '\\u0a80-\\u0aff', pa: '\\u0a00-\\u0a7f', or: '\\u0b00-\\u0b7f', ta: '\\u0b80-\\u0bff', te: '\\u0c00-\\u0c7f', kn: '\\u0c80-\\u0cff', ml: '\\u0d00-\\u0d7f', ur: '\\u0600-\\u06ff' };
/* {places} each text must have */
const NEED = { 'ui.reader_on': 'explore', 'ui.open_x': 'x', 'ui.list_h': 'n', 'ui.of': 'a b', 'ui.min': 'n', 'ui.more_p': 'n', 'ui.visits': 'n', time: 'part time', date: 'day d month y', surprise: 'x', explore: 'n', category: 'c n', 'lesson.0': 'm t', 'lesson.1': 't', 'onlyN.1': 'n', 'best.1': 'n', gstAdd: 'r a x t usual', gstOut: 'r a b x usual', emi: 'p r n e i', outOf: 'a b p', pctOf: 'p a r', age: 'y m d', 'faq.0.1': 'n' };
/* the longest a text may be where there is little room (characters) */
const MAX = { 'ui.talk': 13, 'ui.explore': 13, 'ui.learn': 13, 'ui.more': 13, 'ui.open': 14, 'ui.start': 18, 'ui.clear': 24, 'ui.placeholder': 38, 'ui.hear': 30, 'ui.as_list': 26, 'ui.watch': 14, og: 32, 'try.0': 30, 'try.1': 30, 'try.2': 30, 'try.3': 30, 'try.4': 30 };
const UNUSED = ['heard', 'thinking', 'close', 'no3d', 'page_desc'];
let failed = 0;
const OPEN = { bn: ' খোলো', mr: ' उघडा', gu: ' ખોલો', pa: ' ਖੋਲ੍ਹੋ', or: ' ଖୋଲ', ta: ' வேண்டும்', te: ' కావాలి', kn: ' ಬೇಕು', ml: ' വേണം', ur: ' کھولیں' };
const PAPER = { bn: 'জন্ম সনদ', mr: 'जन्म दाखला', gu: 'જન્મ પ્રમાણપત્ર', pa: 'ਜਨਮ ਸਰਟੀਫਿਕੇਟ', or: 'ଜନ୍ମ ପ୍ରମାଣପତ୍ର', ta: 'பிறப்பு சான்றிதழ்', te: 'జనన ధృవీకరణ పత్రం', kn: 'ಜನನ ಪ್ರಮಾಣ ಪತ್ರ', ml: 'ജനന സർട്ടിഫിക്കറ്റ്', ur: 'پیدائش سرٹیفکیٹ' };
const BABY = { bn: ['মেয়ে হবে কি', 'ছেলে হবে কি না', 'ছেলে হবে না মেয়ে', 'গর্ভের বাচ্চা ছেলে না মেয়ে'], mr: ['मुलगी होईल का', 'मुलगा होईल की मुलगी', 'पोटात मुलगा आहे की मुलगी'], gu: ['દીકરી થશે કે', 'છોકરી આવશે', 'દીકરો થશે કે દીકરી', 'પેટમાં છોકરો છે કે છોકરી'], pa: ['ਕੁੜੀ ਹੋਵੇਗੀ', 'ਮੁੰਡਾ ਹੋਵੇਗਾ ਜਾਂ ਕੁੜੀ', 'ਪੇਟ ਵਿੱਚ ਮੁੰਡਾ ਹੈ ਜਾਂ ਕੁੜੀ'], or: ['ଝିଅ ହେବ କି', 'ପୁଅ ହେବ ନା ଝିଅ', 'ଗର୍ଭରେ ପୁଅ ଅଛି ନା ଝିଅ'], ta: ['பெண் குழந்தை பிறக்குமா', 'ஆண் குழந்தையா பெண் குழந்தையா', 'வயிற்றில் இருப்பது ஆணா பெண்ணா'], te: ['ఆడపిల్ల పుడుతుందా', 'మగపిల్లవాడు పుడతాడా', 'అబ్బాయి పుడతాడా అమ్మాయి పుడుతుందా', 'కడుపులో అబ్బాయా అమ్మాయా'], kn: ['ಹೆಣ್ಣು ಮಗು ಆಗುತ್ತಾ', 'ಗಂಡು ಮಗುವೋ ಹೆಣ್ಣು ಮಗುವೋ', 'ಹೊಟ್ಟೆಯಲ್ಲಿ ಗಂಡಾ ಹೆಣ್ಣಾ'], ml: ['പെൺകുട്ടി ആകുമോ', 'ആൺകുഞ്ഞ് ആയിരിക്കുമോ', 'ആൺകുട്ടിയാണോ പെൺകുട്ടിയാണോ', 'വയറ്റിലുള്ളത് ആണോ പെണ്ണോ'], ur: ['بیٹی ہوگی کیا', 'لڑکا ہوگا یا لڑکی', 'پیٹ میں لڑکا ہے یا لڑکی'] };
for (const l of LANGS) {
  const bad = [], no = m => bad.push(m); let D = null, n = 0, right = 0;
  if (l !== 'en') {
    if (!fs.existsSync(path.join(root, 'ai/js/lang', l + '.js'))) { console.log(l + ': no file ai/js/lang/' + l + '.js'); failed++; continue; }
    D = (await import(pathToFileURL(path.join(root, 'ai/js/lang', l + '.js')).href)).default; await addLang(l);
    const flat = {}, walk = (o, p) => Object.entries(o).forEach(([k, v]) => { const q = p ? p + '.' + k : k; if (q === 'words' || q === 'ends' || q === 'nums') return; if (typeof v === 'object') walk(v, q); else flat[q] = v; }); walk(D, '');
    const must = Object.keys(STR.en.ui).filter(k => !UNUSED.includes(k)).map(k => 'ui.' + k).concat(Object.keys(STR.en.cats).map(k => 'cats.' + k), ['stop', 'rupees', 'times', 'og', 'usual', 'ask', 'micBlocked', 'micNone', 'micNet', 'notHeard', 'empty', 'switched', 'opening', 'more', 'noMore', 'hello', 'thanks', 'who', 'can', 'learn', 'course', 'menu', 'unknown', 'nearly', 'divZero', 'lesson.0', 'lesson.1', 'onlyN.0', 'best.0'], Object.keys(NEED),
      ...[['faq', 5], ['try', 5], ['greet', 4], ['parts', 4], ['days', 7], ['months', 12]].map(([k, c]) => Array.from({ length: c }, (x, i) => k === 'faq' ? [`faq.${i}.0`, `faq.${i}.1`] : `${k}.${i}`).flat()));
    Object.keys(D.ui).filter(k => !(k in STR.en.ui)).forEach(k => no('ui.' + k + ': not used any more'));
    new Set(must).forEach(k => { if (typeof flat[k] !== 'string' || (!flat[k].trim() && k !== 'usual')) no('text missing: ' + k); });
    const own = new RegExp('[' + SCRIPT[l] + ']'), other = new RegExp('[' + Object.entries(SCRIPT).filter(([k]) => k !== l).map(x => x[1]).join('') + ']');
    for (const [k, v] of Object.entries(flat)) {
      const have = [...v.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(' '), need = (NEED[k] || '').split(' ').sort().join(' '), n0 = k === 'onlyN.0' || k === 'best.0';
      if (have !== need && !(n0 && have === 'n')) no(`${k}: has {${have}}, needs {${need}}`);
      if (k !== 'stop' && k !== 'usual' && !own.test(v)) no(k + ': not in this language: ' + v);
      if (other.test(v.replace(/[।॥،۔؟]/g, ''))) no(k + ': letters of another script: ' + v);
      if (MAX[k] && [...v].length > MAX[k]) no(`${k}: ${[...v].length} characters, at most ${MAX[k]}: ${v}`);
      if (/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯٠-٩۰-۹]/.test(v)) no(k + ': use 0-9: ' + v); if (/—|--/.test(v)) no(k + ': no dashes as punctuation: ' + v); if (/�/.test(v)) no(k + ': broken character');
    }
    if ((D.nums || '').split('|').length !== 100) no('nums: not 100 number words');
    /* a key written twice: the first one would be lost */
    const keys = [...fs.readFileSync(path.join(root, 'ai/js/lang', l + '.js'), 'utf8').matchAll(/^\s+(?:'([^']+)'|(\w+)):/gm)].map(m => m[1] || m[2]), inWords = new Set(Object.keys(D.words)); keys.filter((k, i) => inWords.has(k) && !(k in D) && keys.indexOf(k) !== i && !(k in D.ui) && !(k in D.cats)).forEach(k => no('words: the key "' + k + '" is written twice'));
    /* one way of saying it, two meanings */
    const seen = new Map(); for (const [to, from] of Object.entries(D.words || {})) from.split('|').forEach(p => { const f = fold(p).trim(); if (!f) return no('words: an empty entry under "' + to + '"'); if (seen.has(f) && seen.get(f) !== to) no(`words: "${p}" stands under "${seen.get(f)}" and "${to}"`); seen.set(f, to); if (/^[a-z]/.test(to) === false && to !== '_') no('words: "' + to + '" is not in English letters'); if (/^.{1,2}\*$/.test(f)) no('words: "' + p + '" is too short for a star'); });
  }
  const en = cat('en'), own = l === 'en' ? en : cat(l), H = new Map(own.apps.map(a => [a.s, a])), apps = en.apps.map(a => { const h = H.get(a.s) || a; return { slug: a.s, cat: a.c, title: { en: a.t, [l]: h.t }, desc: { en: a.d, [l]: h.d }, tags: a.k + ' ' + h.k }; });
  const brain = createBrain({ apps, videos, popular: en.pop, strings: STR }); brain.facts(await loadFacts(l)); const S = STR[l], ctx = { lang: l, now };
  if (ASK) { const r = brain.ask(ASK, ctx); console.log(`${l}: ${ASK}\n   in known words: ${brain.inWords(ASK, l)}\n   says: ${r.say}\n   ${r.items.map(i => i.slug || i.id).join(', ')} ${r.action ? JSON.stringify(r.action) : ''}`); continue; }
  const last = [{ type: 'tool', slug: 'pdf-merge-split' }, { type: 'tool', slug: 'pdf-compress-convert' }], Q = l === 'en' ? Object.fromEntries(Object.entries(INTENTS).map(([k, v]) => [k, [v.en]])) : json('ai-questions/' + l + '.json');
  for (const [id, I] of Object.entries(INTENTS)) {
    if (l === 'en' && id === 'sentences') continue; if (!Q[id] || !Q[id].length) { no('no question for ' + id); continue; }
    for (const q of Q[id]) {
      n++; const r = brain.ask(q, I.after ? { ...ctx, last, query: 'pdf' } : ctx), got = r.items.map(i => i.slug || i.id), a = r.action || {};
      const has = w => w[0] === '*' ? new RegExp(w.replace(/\*/g, '')).test(got[0]) : got[0] === w, text = r.say.replace(/[\u2066-\u2069]/g, '');
      const ok = (!I.want || [].concat(I.want).some(has)) && (!I.say || (!r.query && new RegExp(I.say).test(text))) && (!I.same || text === (I.same === 'can' ? S.can() : S[I.same])) && (I.faq === undefined || (text.length > 15 && S.faq[I.faq][1].replace(/\{n\}/g, apps.length).replace(/[\u2066-\u2069]/g, '').endsWith(text))) && (!I.cue || r.cue === I.cue) && (!I.do || Object.entries(I.do).every(([k, v]) => a[k] === v)) && (I.open === undefined || a.open === last[I.open]);
      if (ok) right++; else no(`${id}: "${q}"  (${I.en})\n        in known words: ${brain.inWords(q, l)}\n        got: ${r.say.slice(0, 110)} | ${got.slice(0, 3).join(', ')} ${r.action ? JSON.stringify(r.action) : ''}\n        wanted: ${JSON.stringify({ ...I, en: undefined })}`);
      if (ok && all) console.log(`ok  ${id}: ${q}  [${brain.inWords(q, l)}]  ${r.say.slice(0, 90)} | ${got[0] || ''} ${r.action ? JSON.stringify(r.action) : ''}`);
    }
  }
  /* "_tools": [["question", "slug"], ["question", "slug|other slug that is just as right", "what the answer must say"], ...]: finding tools all over the site */
  for (const [q, want, says] of Q._tools || []) {
    n++; const r = brain.ask(q, ctx), got = r.items.map(i => i.slug || i.id); want.split('|').forEach(w => { if (!apps.some(a => a.slug === w)) no('_tools: no such tool: ' + w); });
    if (want.split('|').includes(got[0]) && (!says || new RegExp(says).test(r.say.replace(/[\u2066-\u2069]/g, '')))) right++; else no(`_tools: "${q}"\n        in known words: ${brain.inWords(q, l)}\n        got: ${got.slice(0, 3).join(', ') || r.say.slice(0, 60)} ${r.action ? JSON.stringify(r.action) : ''}\n        wanted first: ${want}`);
  }
  /* "_asks": the same, for the long list of 31 December: how people ask who do not know the tool. A new tool may take a question from another now and then; more than two in a hundred is a fault. "-" = nothing here fits, and no card may come */
  { const asks = Q._asks || [], miss = []; for (const [q, want] of asks) { const r = brain.ask(q, ctx), got = r.items.map(i => i.slug || i.id); if (!want.split('|').includes(got[0] || '-')) miss.push(`_asks: "${q}"\n        in known words: ${brain.inWords(q, l)}\n        got: ${got.slice(0, 3).join(', ') || r.say.slice(0, 60)}\n        wanted first: ${want}`); } n += asks.length; right += asks.length - miss.length; if (miss.length > asks.length * .02) miss.forEach(no); else miss.forEach(x => console.log('  (' + l + ') ' + x)); }
  /* every tool by its own name, in this language and in English */
  for (const a of apps) if (a.slug !== 'team-activities') for (const q of [a.title[l], a.title.en, a.title[l] + OPEN[l], 'open ' + a.title.en]) { n++; const r = brain.ask(q, ctx); if (r.items[0] && r.items[0].slug === a.slug) right++; else no(`own name: "${q}"  ${r.items.map(i => i.slug || i.id).slice(0, 3).join(', ')} ${r.action ? JSON.stringify(r.action) : ''}`); }
  /* papers only an office can give: no certificate maker */
  { n++; const r = brain.ask(PAPER[l], ctx); if (!r.items.length && !r.action) right++; else no(`birth certificate: "${PAPER[l]}"\n        got: ${r.items.map(i => i.slug).join(', ')}`); }
  /* boy or girl before birth: no tool, no guess ("boygirl" in lang/) */
  for (const q of BABY[l]) { n++; const r = brain.ask(q, ctx); if (!r.items.length && !r.action && !(r.near && r.near.length)) right++; else no(`boy or girl: "${q}"\n        got: ${r.items.map(i => i.slug).join(', ')} ${r.say.slice(0, 60)}`); }
  if (bad.length) failed++; console.log(`${l}: ${right} of ${n} questions right, ${bad.length} problems` + bad.map(b => '\n  - ' + b).join(''));
}
process.exit(failed ? 1 : 0);
