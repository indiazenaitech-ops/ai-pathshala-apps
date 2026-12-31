/* The printable charts (/charts/<id>/ and /<lang>/charts/<id>/): what is on each one, in every language.
 *   n  numbers-1-to-100   t  tables-1-to-20   a  alphabet   b  barakhadi (letters with vowel signs)
 *   w  words with pictures (fruits, animals, days and months ...): words tools/chart-words.js, texts tools/chart-word-strings.js,
 *      pictures tools/word-pics.js.  home = has its own tile on the navigation home
 * The letters, example words and vowel signs come from apps/alphabet-explorer/data.js, the number words from
 * apps/fee-receipt-maker/words.js, so a correction there reaches the charts too. Texts: tools/chart-strings.js.
 * Used by tools/build_charts.js (the pages), tools/charts_pdf.js (the PDFs and pictures), tools/build_catalog.js
 * (sitemap), tools/build_hubs.js and tools/seo.js (links from topic pages and tools). */
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.resolve(__dirname, '..');
const load = f => { const window = {}; new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(window); return window; };
const AE = load('apps/alphabet-explorer/data.js').AE_DATA, WORDS = load('apps/fee-receipt-maker/words.js').FEE_WORDS, AS = load('apps/alphabet-explorer/strings.js').APP_STRINGS;
const T = require('./chart-strings'), WD = require('./chart-words'), WS = require('./chart-word-strings');
const LANGS = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'];
const SCRIPT = { en: 'latn', hi: 'deva', mr: 'deva', bn: 'beng', gu: 'gujr', pa: 'guru', or: 'orya', ta: 'taml', te: 'telu', kn: 'knda', ml: 'mlym', ur: 'arab' };

const CHARTS = [
  { id: 'numbers-1-to-100', k: 'n', icon: '🔢', pic: 'math-practice', color: '--c1', tools: ['math-practice', 'worksheet-generator', 'handwriting-practice-sheets', 'cash-counter'] },
  { id: 'tables-1-to-20', k: 't', icon: '✖️', pic: 'worksheet-generator', color: '--c7', tools: ['math-practice', 'worksheet-generator', 'flashcards', 'percentage-calculator'] },
  { id: 'alphabet', k: 'a', icon: '🔤', pic: 'alphabet-explorer', color: '--c6', tools: ['alphabet-explorer', 'handwriting-practice-sheets', 'word-search', 'memory-match'] },
  { id: 'barakhadi', k: 'b', icon: '📝', pic: 'handwriting-practice-sheets', color: '--c2', tools: ['alphabet-explorer', 'handwriting-practice-sheets', 'indian-typing', 'read-aloud'] }
].map(c => Object.assign(c, { home: 1, body: c.k }));
for (const [id, icon, pic, color, tools] of [
  ['fruits', '🥭', 'grocery-list', '--c3', ['grocery-list', 'kirana-shelves', 'word-search', 'memory-match']],
  ['vegetables', '🥕', 'kirana-shelves', '--c4', ['grocery-list', 'kirana-shelves', 'word-search', 'four-baskets']],
  ['animals', '🐘', 'tile-pairs', '--c5', ['tile-pairs', 'memory-match', 'word-search', 'four-baskets']],
  ['birds', '🦚', 'memory-match', '--c7', ['memory-match', 'word-search', 'four-baskets', 'tile-pairs']],
  ['body-parts', '👂', 'word-search', '--c2', ['word-search', 'four-baskets', 'flashcards', 'indian-languages-phrasebook']],
  ['colours', '🎨', 'colour-palette-tool', '--c6', ['colour-palette-tool', 'rangoli-maker', 'word-search', 'indian-languages-phrasebook']],
  ['days-and-months', '🗓️', 'printable-calendar-maker', '--c1', ['printable-calendar-maker', 'age-date-calculator', 'indian-languages-phrasebook', 'flashcards']]
]) CHARTS.push({ id, k: id, body: 'w', icon, pic, color, tools });
const BY_ID = Object.fromEntries(CHARTS.map(c => [c.id, c]));
/* where the charts are linked from: topic pages (tools/hubs.js ids) and tools */
const ON_HUBS = ['for-students', 'for-teachers', 'for-home', 'printables', 'maths-tools', 'language-learning', 'teacher-tools', 'study-tools', 'everyday-tools', 'all-tools'];
const ofApp = slug => CHARTS.filter(c => c.tools.includes(slug));
const pathOf = (id, l) => (l === 'en' ? '' : l + '/') + 'charts/' + (id ? id + '/' : '');
const name = (c, l) => T[l][c.k][0];

/* ---------- words with pictures ---------- */
const words = (id, l) => WD.words(id, l, WS.S[l].m), wordCount = id => words(id, 'en').reduce((n, g) => n + g.items.length, 0);
for (const id of WS.IDS) for (const l of LANGS) T[l][id] = WS.texts(id, l, wordCount(id));

/* ---------- numbers ---------- */
const DIGITS = { hi: '०१२३४५६७८९', mr: '०१२३४५६७८९', bn: '০১২৩৪৫৬৭৮৯', gu: '૦૧૨૩૪૫૬૭૮૯', pa: '੦੧੨੩੪੫੬੭੮੯', or: '୦୧୨୩୪୫୬୭୮୯', te: '౦౧౨౩౪౫౬౭౮౯', kn: '೦೧೨೩೪೫೬೭೮೯', ur: '۰۱۲۳۴۵۶۷۸۹' };
/* the usual word on a counting chart where the receipt uses another form */
const FIX = { hi: { 100: 'सौ' }, gu: { 88: 'ઇઠ્યાસી', 100: 'સો' }, pa: { 100: 'ਸੌ' }, or: { 100: 'ଶହେ' }, ur: { 100: 'سو' }, bn: { 88: 'আটাশি' }, en: { 100: 'One hundred' } };
function numWord(n, l) {
  if (FIX[l] && FIX[l][n]) return FIX[l][n];
  const w = WORDS.say(n, l);
  return l === 'en' ? w.charAt(0) + w.slice(1).toLowerCase().replace(' ', '-') : w;
}
const native = (n, l) => DIGITS[l] ? String(n).replace(/\d/g, d => Array.from(DIGITS[l])[d]) : '';
/* [{ n, d: the language's own digits, w: word, e: the word in English (Hindi on the English chart), el }] */
function numbers(l) { return Array.from({ length: 100 }, (_, i) => ({ n: i + 1, d: native(i + 1, l), w: numWord(i + 1, l), e: numWord(i + 1, l === 'en' ? 'hi' : 'en'), el: l === 'en' ? 'hi' : 'en' })); }

/* ---------- alphabet ---------- */
/* Marathi has its own example words (the app's Devanagari words are Hindi ones) */
const MR = { 'अ': 'अननस|🍍', 'आ': 'आंबा|🥭', 'इ': 'इमारत|🏢', 'ई': 'ईडलिंबू|🍋', 'उ': 'उंदीर|🐭', 'ऊ': 'ऊन|☀️', 'ऋ': 'ऋषी|🧘', 'ए': 'एडका|🐏', 'ऐ': 'ऐरावत|🐘', 'ओ': 'ओठ|👄', 'औ': 'औषध|💊', 'अं': 'अंगठी|💍', 'अः': 'प्रातःकाल|🌅',
  'ॲ': 'ॲपल|🍎', 'ऑ': 'ऑफिस|🏢', 'क': 'कमळ|🪷', 'ख': 'खुर्ची|🪑', 'ग': 'गाय|🐄', 'घ': 'घर|🏠', 'ङ': '|', 'च': 'चमचा|🥄', 'छ': 'छत्री|☂️', 'ज': 'जहाज|🚢', 'झ': 'झाड|🌳', 'ञ': '|', 'ट': 'टोमॅटो|🍅', 'ठ': 'ठसा|🐾', 'ड': 'डबा|📦', 'ढ': 'ढग|☁️', 'ण': 'बाण|🏹',
  'त': 'तबला|🪘', 'थ': 'थंडी|❄️', 'द': 'दरवाजा|🚪', 'ध': 'धनुष्य|🏹', 'न': 'नळ|🚰', 'प': 'पतंग|🪁', 'फ': 'फूल|🌺', 'ब': 'बदक|🦆', 'भ': 'भोपळा|🎃', 'म': 'मका|🌽', 'य': 'यंत्र|⚙️', 'र': 'रताळे|🍠', 'ल': 'लसूण|🧄', 'व': 'वाघ|🐅', 'श': 'शंख|🐚', 'ष': 'षटकोन|⬡', 'स': 'ससा|🐰', 'ह': 'हत्ती|🐘', 'ळ': 'बाळ|👶', 'क्ष': 'क्षितिज|🌅', 'ज्ञ': 'ज्ञान|📚' };
const ROWS = {
  hi: [['vowels', 'अ आ इ ई उ ऊ ऋ ए ऐ ओ औ अं अः'], ['consonants', null], ['extra', 'क्ष त्र ज्ञ श्र ड़ ढ़']],
  mr: [['vowels', 'अ आ इ ई उ ऊ ऋ ए ऐ ओ औ अं अः ॲ ऑ'], ['consonants', 'क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह ळ क्ष ज्ञ']],
  en: [[null, 'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z']],
  ur: [[null, null]]
};
/* [{ h: heading or '', items: [{ c: letter, w: word, e: emoji, r: sound in English letters, s: what to say }] }] */
function alphabet(l) {
  const S = AE.scripts[SCRIPT[l]], g = Object.fromEntries(S.groups.map(x => [x.id, x.rows.join(' ').split(' ')]));
  let rows = ROWS[l];
  if (!rows) {
    const first = g.vowels[0], join = g.extra.filter(c => c !== first && c.startsWith(first));      /* aṃ and aḥ stand with the vowels */
    rows = [['vowels', g.vowels.concat(join).join(' ')], ['consonants', g.consonants.join(' ')], ['extra', g.extra.filter(c => !join.includes(c)).join(' ')]];
    if (l === 'pa') rows = [rows[1], rows[0], rows[2]];
    rows = rows.filter(r => r[1]);
  }
  return rows.map(([id, list]) => ({ h: id ? AS[l]['g_' + id] : '', items: (list || (id ? g[id] : g.letters).join(' ')).split(' ').map(c => {
    const p = (S.L[c] || '').split('|'), o = l === 'mr' ? MR[c].split('|') : [p[1] || '', p[2] || ''];
    return { c: l === 'en' ? c + ' ' + c.toLowerCase() : c, w: o[0], e: o[1], r: p[0] || '', s: (p[5] || c) + (o[0] ? ', ' + o[0] : '') };
  }) }));
}

/* ---------- letters with vowel signs ---------- */
const NO_MARK = { deva: 'ृ', gujr: 'ૃ', telu: 'ౄ' };      /* the 12 forms of the barakhadi do not count ऋ; ౄ is not in use */
const BASES = { te: 'క ఖ గ ఘ ఙ చ ఛ జ ఝ ఞ ట ఠ డ ఢ ణ త థ ద ధ న ప ఫ బ భ మ య ర ల వ శ ష స హ ళ క్ష',
  hi: 'क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह क्ष त्र ज्ञ', mr: 'क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह ळ क्ष ज्ञ',
  gu: 'ક ખ ગ ઘ ચ છ જ ઝ ટ ઠ ડ ઢ ણ ત થ દ ધ ન પ ફ બ ભ મ ય ર લ વ શ ષ સ હ ળ ક્ષ જ્ઞ' };
const EN_V = ['a', 'aa', 'i', 'ee', 'u', 'oo', 'e', 'ai', 'o', 'au', 'an', 'ah'];
const EN_C = { 'ङ': 'ng', 'ञ': 'ny', 'ट': 'T', 'ठ': 'Th', 'ड': 'D', 'ढ': 'Dh', 'ण': 'N', 'ष': 'sh', 'क्ष': 'ksh', 'ज्ञ': 'gy' };
/* { head: vowels, rows: [{ c, cells: [{ t: syllable, r: English spelling (English page only) }] }], dl: language of the letters } */
function signs(l) {
  const dl = l === 'en' ? 'hi' : l, k = SCRIPT[dl], S = AE.scripts[k], g = Object.fromEntries(S.groups.map(x => [x.id, x.rows.join(' ').split(' ')]));
  const all = S.signs.marks.split(' '), keep = all.map((m, i) => m === NO_MARK[k] ? -1 : i).filter(i => i >= 0), head = S.signs.head.split(' ');
  const bases = (BASES[dl] || S.signs.bases || g.consonants.filter(c => !((S.L[c] || '').split('|')[4] || '').includes('c')).join(' ')).split(' ');
  const cons = c => EN_C[c] || (S.L[c] || '').split('|')[0].replace(/a$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return { dl, head: keep.map(i => head[i]), rows: bases.map(c => ({ c, cells: keep.map((i, j) => ({ t: all[i] === '-' ? c : c + all[i], r: l === 'en' ? cons(c) + EN_V[j] : '' })) })) };
}
const NOTE = { en: { b: 'In the English spelling, a capital T, D or N is said with the tongue curled back: ट Ta, त ta.' } };
module.exports = { CHARTS, BY_ID, ON_HUBS, ofApp, pathOf, name, T, LANGS, NOTE, numbers, alphabet, signs, words, SCRIPT };
