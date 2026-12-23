/* "Learn a language" pages: /learn/<language>/ in English, /<lang>/learn/<language>/ for people who speak <lang>.
   The 456 words and sentences come from the phrasebook tool (apps/indian-languages-phrasebook/content.js), so there is one place to
   correct a phrase. Pages: tools/build_learn.js   PDFs: tools/learn_pdf.js   words: tools/learn-strings.js */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const load = (rel, name) => { const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, rel), 'utf8'))(w); return w[name]; };
const T = require('./learn-strings');
const PB = load('apps/indian-languages-phrasebook/content.js', 'APP_CONTENT'), TOPICS = load('apps/indian-languages-phrasebook/content.js', 'PB_TOPICS');
const NAMES = load('apps/indian-languages-phrasebook/strings.js', 'APP_STRINGS');
const LANGS = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'];
const SLUG = { en: 'english', hi: 'hindi', bn: 'bengali', mr: 'marathi', gu: 'gujarati', pa: 'punjabi', or: 'odia', ta: 'tamil', te: 'telugu', kn: 'kannada', ml: 'malayalam', ur: 'urdu' };
const N = TOPICS.reduce((n, t) => n + PB.en.topics[t.id].items.length, 0);

const name = (l, x) => NAMES[l]['ln_' + x];                                      /* name of language x, said in language l */
const fill = (s, l, x) => s.replace(/\{x\}/g, x ? name(l, x) : '').replace(/\{n\}/g, N);
/* languages a speaker of l can learn, the ones asked for most first: English, Hindi, then the rest */
const targets = l => ['en', 'hi', 'ta', 'te', 'kn', 'ml', 'mr', 'bn', 'gu', 'pa', 'or', 'ur'].filter(x => x !== l);
const pathOf = (l, x) => (l === 'en' ? '' : l + '/') + 'learn/' + (x ? SLUG[x] + '/' : '');
const card = (l, x) => fill(T[l].card, l, x);
const text = (l, x) => (x ? (x === 'en' ? T[l].e : T[l].t) : T[l].idx).map(s => fill(s, l, x));
/* [{ id, icon, h, rows: [{ m: meaning in l, t: the words in x, r: how to say it (English letters) }] }] */
const topics = (l, x) => TOPICS.map(t => ({ id: t.id, icon: t.icon, h: PB[l].topics[t.id].name, rows: PB[x].topics[t.id].items.map((it, i) => ({ m: PB[l].topics[t.id].items[i][0], t: it[0], r: it[1] })) }));

/* topic pages and tools that link here */
const ON_HUBS = ['language-learning', 'for-students', 'for-home', 'for-office', 'study-tools', 'typing-tools'];
const APPS = ['indian-languages-phrasebook', 'daily-english-words', 'alphabet-explorer', 'spelling-bee'];

module.exports = { T, LANGS, SLUG, N, TOPICS, PB, name, fill, targets, pathOf, card, text, topics, ON_HUBS, APPS };
