/* node tools/tests/_ai_facts.check.mjs [codes] [--show] : the questions the assistant answers itself (ai/js/facts.js), in 12 languages.
   1. the texts and words of ai/js/facts/<code>.js: the same sentences with the same {places} everywhere, one meaning per wording, and what the talk-only screen tells people to say really works
   2. the questions: facts-questions/<code>.json (written without a look at the word lists) against facts-intents.json, as on 5 January 2027, 18:05. Not every way of saying it has to be
      known, the share must not fall; a WRONG answer is a fault whatever the share. --show lists what is not understood
   3. nothing is taken away from the tools: all their names, search words and test questions stay searches */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { factFile, loadFacts } from './_facts_load.mjs'; import { fold, toolWords } from '../../ai/js/brain.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..', '..'), J = f => JSON.parse(fs.readFileSync(path.join(here, f), 'utf8')), show = process.argv.includes('--show');
const ALL = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'], pick = process.argv.slice(2).filter(a => ALL.includes(a)), LANGS = pick.length ? pick : ALL, I = J('facts-intents.json'), now = new Date(2027, 0, 5, 18, 5), LEAST = .9;
const cat = l => { const w = {}; new Function('window', fs.readFileSync(path.join(root, 'catalog', l + '.js'), 'utf8'))(w); return w.EDU_CAT; };
const flat = o => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x, i) => [k + '.' + i, x]) : [[k, v]]))), places = t => [...t.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(' '), EN = flat((await factFile('en')).say), tidy = t => t.replace(/[\u2066-\u2069]/g, '');
const EN_APPS = cat('en').apps; let failed = 0, sum = 0, good = 0;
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
  /* nothing taken from the tools */
  let kept = 0; for (const a of own.apps) for (const q of [a.t, ...a.k.split(',')]) { kept++; const r = F.answer(q.trim(), l, { now, tool }); if (r) no(`the tool ${a.s}: "${q.trim()}" says ${tidy(r.say)}`); }
  console.log(`${l}: ${shares.join(' and ')} questions right, ${kept} names and search words of tools left alone${bad.length ? ', ' + bad.length + ' FAULTS' : ''}`); bad.forEach(b => console.log('   FAIL ' + b)); if (show) miss.forEach(m => console.log('   not understood: ' + m)); failed += bad.length;
}
console.log(failed ? '\n' + failed + ' PROBLEMS' : `\nall right: ${good} of ${sum}`); process.exit(failed ? 1 : 0);
