/* node tools/tests/_ai_facts.check.mjs [codes] [--show] : the questions the assistant answers itself (ai/js/facts.js), in 12 languages.
   1. the texts and words of ai/js/facts/<code>.js: the same sentences with the same {places} everywhere, one meaning per wording, and what the talk-only screen tells people to say really works
   2. the questions: facts-questions/<code>.json (written without a look at the word lists) against facts-intents.json, as on 5 January 2027, 18:05. Not every way of saying it has to be
      known, the share must not fall; a WRONG answer is a fault whatever the share. --show lists what is not understood
   3. a festival: its date from the planner and the link to its place on calendar-<year>/festivals/ (the page's own list, tools/festivals.js); "festivals 2027" is that page
   4. nothing is taken away from the tools: all their names, search words and test questions stay searches */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { factFile, loadFacts } from './_facts_load.mjs'; import { fold, toolWords } from '../../ai/js/brain.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..', '..'), J = f => JSON.parse(fs.readFileSync(path.join(here, f), 'utf8')), show = process.argv.includes('--show');
const ALL = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'], pick = process.argv.slice(2).filter(a => ALL.includes(a)), LANGS = pick.length ? pick : ALL, I = J('facts-intents.json'), now = new Date(2027, 0, 5, 18, 5), LEAST = .9;
const cat = l => { const w = {}; new Function('window', fs.readFileSync(path.join(root, 'catalog', l + '.js'), 'utf8'))(w); return w.EDU_CAT; };
const flat = o => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x, i) => [k + '.' + i, x]) : [[k, v]]))), places = t => [...t.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(' '), EN = flat((await factFile('en')).say), tidy = t => t.replace(/[\u2066-\u2069]/g, '');
import { createRequire } from 'node:module'; const PAGE = createRequire(import.meta.url)('../festivals.js'), FEST = JSON.parse(`{
  "en":[["when is Holi 2027","holi"],["Raksha Bandhan date","raksha-bandhan"],["Diwali 2027","diwali"],["christmas kis din pad raha hai 2027","christmas"],["ganpati kab baithenge","ganesh-chaturthi"],["durga puja ashtami kab hai","durga-puja"],["dol yatra 2027","holika-dahan"],
  "festivals in 2027","list of festivals"],
  "hi":[["होली 2027 कब है","holi"],["रक्षाबंधन की तारीख","raksha-bandhan"],["दिवाली 2027","diwali"],
  "2027 के त्योहार","त्योहारों की सूची"],
  "bn":[["দুর্গাপুজো ২০২৭ কবে","durga-puja"],["কালীপুজো কবে","diwali"],["দীপাবলি 2027","diwali"],["ঈদ-এ-মিলাদ কবে","milad-un-nabi"],
  "2027 সালের উৎসব","উৎসবের তালিকা"],
  "mr":[["गणेश चतुर्थी 2027 कधी आहे","ganesh-chaturthi"],["गुढीपाडवा कधी आहे","ugadi-gudi-padwa"],["दिवाळी 2027","diwali"],["छोटी दिवाळी कधी आहे","naraka-chaturdashi"],
  "2027 चे सण","सणांची यादी"],
  "gu":[["રક્ષાબંધન 2027 ક્યારે છે","raksha-bandhan"],["હોળી ક્યારે છે","holi"],["દિવાળી 2027","diwali"],
  "2027 ના તહેવારો","તહેવારોની યાદી"],
  "pa":[["ਵਿਸਾਖੀ 2027 ਕਦੋਂ ਹੈ","baisakhi-vishu"],["ਹੋਲੀ ਕਦੋਂ ਹੈ","holi"],["ਦੀਵਾਲੀ 2027","diwali"],["ਰਕਸ਼ਾ ਬੰਧਨ ਕਦੋਂ ਹੈ","raksha-bandhan"],["ਈਦ-ਏ-ਮਿਲਾਦ ਕਦੋਂ ਹੈ","milad-un-nabi"],
  "2027 ਦੇ ਤਿਉਹਾਰ","ਤਿਉਹਾਰਾਂ ਦੀ ਸੂਚੀ"],
  "or":[["ରଥଯାତ୍ରା 2027 କେବେ","rath-yatra"],["ହୋଲି କେବେ","holi"],["ଦୀପାବଳି 2027","diwali"],["ଇଦ୍-ଏ-ମିଲାଦ୍ କେବେ","milad-un-nabi"],
  "2027 ର ପର୍ବ","ପର୍ବ ତାଲିକା"],
  "ta":[["பொங்கல் 2027 எப்போது","pongal"],["கிருஷ்ண ஜெயந்தி எப்போது","janmashtami"],["தீபாவளி 2027","diwali"],["ஆயுத பூஜை எப்போது","durga-puja"],
  "2027 பண்டிகைகள்","பண்டிகைகள் பட்டியல்"],
  "te":[["ఉగాది 2027 ఎప్పుడు","ugadi-gudi-padwa"],["వినాయక చవితి ఎప్పుడు","ganesh-chaturthi"],["దీపావళి 2027","diwali"],["దుర్గాష్టమి ఎప్పుడు","durga-puja"],
  "2027 పండుగలు","పండుగల జాబితా"],
  "kn":[["ಯುಗಾದಿ 2027 ಯಾವಾಗ","ugadi-gudi-padwa"],["ಗಣೇಶ ಚತುರ್ಥಿ ಯಾವಾಗ","ganesh-chaturthi"],["ದೀಪಾವಳಿ 2027","diwali"],["ಈದ್ ಮಿಲಾದ್ ಯಾವಾಗ","milad-un-nabi"],["ಆಯುಧ ಪೂಜೆ ಯಾವಾಗ","durga-puja"],
  "2027 ಹಬ್ಬಗಳು","ಹಬ್ಬಗಳ ಪಟ್ಟಿ"],
  "ml":[["ഓണം 2027 എപ്പോഴാണ്","onam"],["വിഷു എപ്പോഴാണ്","baisakhi-vishu"],["ദീപാവലി 2027","diwali"],["ദുർഗാപൂജ എപ്പോഴാണ്","durga-puja"],
  "2027 ആഘോഷങ്ങൾ","ആഘോഷങ്ങളുടെ ലിസ്റ്റ്"],
  "ur":[["عید 2027 کب ہے","eid-ul-fitr"],["بقرعید کب ہے","bakrid"],["دیوالی 2027","diwali"],["پونگل کب ہے","pongal"],["اگادی کب ہے","ugadi-gudi-padwa"],["بیساکھی کب ہے","baisakhi-vishu"],["بیہو کب ہے","bengali-new-year"],["محرم کب ہے","muharram"],
  "2027 کے تہوار","تہواروں کی فہرست"]}`);
const EN_APPS = cat('en').apps; const festivals = new Set(); let failed = 0, sum = 0, good = 0;
for (const l of LANGS) {
  const bad = [], miss = [], F = await loadFacts(l), D = await factFile(l), S = flat(D.say), no = m => bad.push(m), own = cat(l), about = toolWords([...EN_APPS, ...own.apps].flatMap(a => [a.t, a.k])), tool = w => about.has(w);
  /* texts */
  for (const k in EN) { if (l === 'en' && /^parts/.test(k)) continue; if (!S[k]) { no('say.' + k + ' is missing'); continue; } const a = places(EN[k]), b = places(S[k]); if (a !== b && !(k === 'city' && b === 'city day part time') && !(k === 'leave') && !(k === 'help')) no(`say.${k}: {${b}} instead of {${a}}`); }
  if (l !== 'en') { for (let i = 0; i < 4; i++) if (!S['parts.' + i]) no('say.parts.' + i + ' is missing'); for (const k in S) if (!(k in EN) && !/^parts/.test(k)) no('say.' + k + ' is not used'); }
  for (const k in S) if (/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯٠-٩۰-۹]|—|--|\ufffd/.test(S[k])) no('say.' + k + ': use 0-9 and no long dashes: ' + S[k]);
  const seen = new Map(); for (const k in D.words) for (const w of D.words[k].split('|')) { const f = fold(w).trim(); if (!f) no('words.' + k + ': an empty entry'); if (seen.has(f) && seen.get(f) !== k) no(`words: "${w}" stands under ${seen.get(f)} and ${k}`); seen.set(f, k); }
  /* "may I send this?": the quoted words are a yes and a no, a plain yes or no is one meaning, and no ordinary question counts as an answer to it */
  for (const k of ['ask_ai', 'ask_ai2', 'ask_save', 'notit']) { const q = (S[k].match(l === 'ur' ? /”([^”“]+)“/g : /“([^”“]+)”/g) || []).map(x => F.consent(x.slice(1, -1), l)).join(); if (q !== (k === 'notit' ? 'no' : 'yes,no')) no(`say.${k}: the quoted words mean ${q}`); }
  if (!D.yn) no('yn is missing'); else { const y = D.yn.yes.split('|'), n = D.yn.no.split('|'); y.filter(x => n.includes(x)).forEach(x => no('yn: both yes and no: ' + x)); y.forEach(x => F.consent(x, l) === 'yes' || no('yn.yes: ' + x)); n.forEach(x => F.consent(x, l) === 'no' || no('yn.no: ' + x)); if (F.consent(y[0] + ' ' + n[0], l) || F.consent(y[0] + ' GST', l)) no('yn: more than a yes counts as a yes'); }
  for (const a of own.apps) if (F.consent(a.t, l)) no('yn: the tool ' + a.t + ' counts as a yes or no');
  /* what the screen itself says a person can say */
  const quoted = t => [...t.matchAll(/[“”]([^“”]+)[“”]/g)].map(m => m[1].trim()).filter(x => x.length < 40), WANT = { hello: ['help', 'leave'], help: ['again', 'slow', 'fast', 'leave'], unknown: ['help'], 'offer.0': ['open'], 'offer.1': ['open', 'next'] };
  for (const k in WANT) { const q = (S[k].match(l === 'ur' ? /”([^”“]+)“/g : /“([^”“]+)”/g) || []).map(x => x.slice(1, -1)); if (q.map(x => F.command(x)).join() !== WANT[k].join()) no(`say.${k}: the quoted words mean ${q.map(x => x + ' = ' + F.command(x)).join(', ')}, not ${WANT[k].join(', ')}`); }
  { const parts = S.help.replace(/^[^:]*: /, '').split(/(?<=[?？؟])\s|(?<=[.।۔])\s/).slice(0, 6); parts.forEach(q => { if (!/GST|जीएसटी/.test(q) /* brain.js does that one */ && !F.answer(q, l, { now, tool, talk: true })) no('say.help: its own example is not answered: ' + q); }); }
  /* the questions */
  const shares = []; for (const set of ['', '-2']) { let n = 0, right = 0; const file = path.join(here, 'facts-questions', l + set + '.json');
  if (!fs.existsSync(file)) no('no facts-questions/' + l + set + '.json'); else { const Q = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const [id, want] of Object.entries(I)) { if (id === '_how') continue; if (!Q[id] || !Q[id].length) { no('no questions for ' + id); continue; }
      for (const q of Q[id]) {
        const r = F.answer(q, l, { now, tool, talk: !!want.talk, rand: () => .1 }), c = F.command(q);
        if (F.consent(q, l)) no(`${id}: "${q}" counts as a yes or no to sending`);
        if (want.no) { const t = r || F.answer(q, l, { now, tool, talk: true }); if (t) no(`${id}: "${q}" must stay a search, says: ${tidy(t.say || 'talk-only mode')}`); if (c) no(`${id}: "${q}" is taken for the command ${c}`); continue; }
        n++; if (want.cmd) { if (c === want.cmd) right++; else if (c) no(`${id}: "${q}" is taken for ${c}`); else miss.push(id + ' | ' + q); continue; }
        if (want.act) { if (r && r.action && r.action.go === want.act) right++; else if (r) no(`${id}: "${q}" says ${tidy(r.say)}`); else miss.push(id + ' | ' + q); continue; }
        if (!r) { miss.push(id + ' | ' + q + '   [' + ((F.read(q) || []).map(t => t.k === '?' ? '?' + t.src : t.k === 'n' ? t.v : t.k).join(' ')) + ']'); continue; }
        const text = tidy(r.say || ''), nums = new Set((text.match(/\d[\d,]*(?:[.:]\d+)?/g) || []).map(x => x.replace(/,/g, ''))); if (want.n.every(x => nums.has(String(x))) && text) right++; else no(`${id}: "${q}" says ${text}`);
      } } }
  sum += n; good += right; if (n && right / n < LEAST) no(`only ${right} of ${n} questions understood${set && ' (set 2)'}`); shares.push(`${right} of ${n}`); }
  /* a festival and the page with all of them */
  { const ask = q => F.answer(q, l, { now, tool }), at = 'calendar-' + PAGE.YEAR + '/festivals/', name = PAGE.T[l].name; if (D.page + ' ' + PAGE.YEAR !== name) no('page: the page is called ' + name);
    for (const q of FEST[l]) { const r = Array.isArray(q) ? ask(q[0]) : ask(q); if (Array.isArray(q) ? !r || !r.page || r.page.href !== at + '#' + q[1] || r.page.name !== name || !/\d/.test(r.say) : !r || !r.action || r.action.href !== at) no('festival: ' + q + ' gives ' + JSON.stringify(r && (r.page || r.action || r.say))); }
    const data = JSON.parse(fs.readFileSync(path.join(root, 'ai/data/facts-' + l + '.json'), 'utf8')), own = new Map(data.hol.map(h => [h[0], h])); if (data.year !== PAGE.YEAR) no('the page is for ' + PAGE.YEAR + ', the facts for ' + data.year);
    for (const [id, slug] of PAGE.DAYS) { const h = own.get(id); if (!h) { no('festival: not in the facts: ' + id); continue; } const r = ask(h[4].replace(/\s*[(:].*$/, '').split(/[,،] /)[0] + ' ' + PAGE.YEAR); if (r && r.page && r.page.href !== at + '#' + slug) no('festival: ' + h[4] + ' leads to ' + r.page.href); if (r && r.page) festivals.add(r.page.href.split('#')[1]); } }
  /* nothing taken from the tools */
  let kept = 0; for (const a of own.apps) for (const q of [a.t, ...a.k.split(',')]) { kept++; const r = F.answer(q.trim(), l, { now, tool }); if (r) no(`the tool ${a.s}: "${q.trim()}" says ${tidy(r.say)}`); }
  console.log(`${l}: ${shares.join(' and ')} questions right, ${kept} names and search words of tools left alone${bad.length ? ', ' + bad.length + ' FAULTS' : ''}`); bad.forEach(b => console.log('   FAIL ' + b)); if (show) miss.forEach(m => console.log('   not understood: ' + m)); failed += bad.length;
}
for (const [id, slug] of PAGE.DAYS) if (!pick.length && !festivals.has(slug)) { failed++; console.log('   FAIL no language leads to #' + slug + ' (' + id + ')'); }
for (const s of festivals) if (!PAGE.DAYS.some(d => d[1] === s)) { failed++; console.log('   FAIL no such place on the page: #' + s); }
console.log(failed ? '\n' + failed + ' PROBLEMS' : `\nall right: ${good} of ${sum}`); process.exit(failed ? 1 : 0);
