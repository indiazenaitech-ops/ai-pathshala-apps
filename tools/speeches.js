/* The ready speeches of /speeches/<id>/ : three texts on one page. Texts: tools/speech-strings.js (Republic Day), tools/speech-farewell-strings.js, tools/speech-sankranti-strings.js, tools/speech-saraswati-strings.js, -shivaji-, -shivratri-, -holi- (new dates every year); pages: tools/build_speeches.js;
 * PDF, Word and share pictures: node tools/letters_pdf.js --set speeches. After 26 January: set YEAR to the next year, then build_all.js. */
'use strict';
const S = require('./speech-strings'), FW = require('./speech-farewell-strings'), MS = require('./speech-sankranti-strings'), SP = require('./speech-saraswati-strings'), SJ = require('./speech-shivaji-strings'), SR = require('./speech-shivratri-strings'), HO = require('./speech-holi-strings'), LANGS = Object.keys(S), YEAR = 2027, NO = YEAR - 1949;
const PAGES = [{ id: 'republic-day-speech', icon: '🎤', color: '--c3', letters: [0, 1, 2], more: ['festival-poster-maker', 'read-aloud', 'speech-lab', 'text-to-handwriting'] },
  { id: 'farewell-speech', icon: '👋', color: '--c2', letters: [0, 1, 2], more: ['certificate-maker', 'invitation-card-maker', 'read-aloud', 'speech-lab'] },
  /* wishes: short messages on the page only (not in the files); facts: the tips (here: which day) stand above the texts */
  { id: 'makar-sankranti-speech', icon: '🪁', color: '--c1', letters: [0, 1, 2], facts: true, more: ['festival-poster-maker', 'rangoli-maker', 'kite-tangle', 'recipe-finder'] },
  { id: 'basant-panchami-speech', icon: '📚', color: '--c5', letters: [0, 1, 2], facts: true, more: ['festival-poster-maker', 'invitation-card-maker', 'rangoli-maker', 'tithi-panchang'] },
  { id: 'shivaji-jayanti-speech', icon: '🏰', color: '--c1', letters: [0, 1, 2], facts: true, more: ['festival-poster-maker', 'certificate-maker', 'read-aloud', 'speech-lab'] },
  { id: 'maha-shivratri-speech', icon: '🔱', color: '--c2', letters: [0, 1, 2], facts: true, more: ['japa-counter', 'tithi-panchang', 'festival-poster-maker', 'rangoli-maker'] },
  { id: 'holi-speech', icon: '🎨', color: '--c4', letters: [0, 1, 2], facts: true, more: ['festival-poster-maker', 'invitation-card-maker', 'rangoli-maker', 'tithi-panchang'] }];
const IDS = PAGES.map(p => p.id), pathOf = (id, l) => (l === 'en' ? '' : l + '/') + 'speeches/' + id + '/';
const fill = s => s.replace('{y}', YEAR).replace('{n}', NO);
/* per page and language: crumb, title, intro, names, body (the three texts); how, th and tips are the same for every speech */
const TX = { 'republic-day-speech': l => Object.assign({}, S[l], { title: fill(S[l].title), intro: fill(S[l].intro), body: [S[l].ten.map((x, i) => (i + 1) + '. ' + x).join('\n'), S[l].short.join('\n\n'), S[l].long.join('\n\n')] }),
  'farewell-speech': l => Object.assign({ how: S[l].how, th: S[l].th, tips: S[l].tips }, FW[l], { body: [FW[l].a, FW[l].b, FW[l].c].map(x => x.join('\n\n')) }),
  'makar-sankranti-speech': l => festival(MS, l), 'basant-panchami-speech': l => festival(SP, l), 'shivaji-jayanti-speech': l => festival(SJ, l), 'maha-shivratri-speech': l => festival(SR, l), 'holi-speech': l => festival(HO, l) };
function festival(T, l) { const t = T[l]; return Object.assign({ how: S[l].how }, t, { body: [t.ten.map((x, i) => (i + 1) + '. ' + x).join('\n'), t.short.join('\n\n'), t.long.join('\n\n')] }); }
const texts = (p, l) => TX[p.id](l), name = (p, l) => texts(p, l).crumb, ofApp = slug => PAGES.filter(p => p.more.includes(slug));
const lettersOf = (p, l) => { const t = texts(p, l); return t.body.map((text, i) => ({ n: i + 1, title: t.names[i], text })); };
module.exports = { PAGES, IDS, texts, LANGS, YEAR, NO, pathOf, name, ofApp, lettersOf, ON_HUBS: ['for-students', 'for-teachers', 'for-home', 'teacher-tools', 'study-tools', 'all-tools'] };

/* for tools/forms_docx.py */
if (require.main === module && process.argv.includes('--json-word')) process.stdout.write(JSON.stringify(Object.fromEntries(LANGS.map(l => [l, Object.fromEntries(PAGES.map(p => ['letters:' + p.id, { title: name(p, l), letters: lettersOf(p, l).map(x => x.title + '\n\n' + x.text) }]))]))));
