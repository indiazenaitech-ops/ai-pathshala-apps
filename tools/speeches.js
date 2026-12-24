/* The ready speeches of /speeches/<id>/ : 10 lines, a short and a longer speech on one page. Texts: tools/speech-strings.js; pages: tools/build_speeches.js;
 * PDF, Word and share pictures: node tools/letters_pdf.js --set speeches. After 26 January: set YEAR to the next year, then build_all.js. */
'use strict';
const S = require('./speech-strings'), LANGS = Object.keys(S), YEAR = 2027, NO = YEAR - 1949;
const PAGES = [{ id: 'republic-day-speech', icon: '🎤', color: '--c3', letters: [0, 1, 2], more: ['festival-poster-maker', 'read-aloud', 'speech-lab', 'text-to-handwriting'] }];
const IDS = PAGES.map(p => p.id), pathOf = (id, l) => (l === 'en' ? '' : l + '/') + 'speeches/' + id + '/';
const fill = s => s.replace('{y}', YEAR).replace('{n}', NO), T = Object.fromEntries(LANGS.map(l => [l, Object.assign({}, S[l], { intro: fill(S[l].intro) })]));
const name = (p, l) => T[l].crumb, ofApp = slug => PAGES.filter(p => p.more.includes(slug));
const lettersOf = (p, l) => [T[l].ten.map((x, i) => (i + 1) + '. ' + x).join('\n'), T[l].short.join('\n\n'), T[l].long.join('\n\n')].map((text, i) => ({ n: i + 1, title: T[l].names[i], text }));
module.exports = { PAGES, IDS, T, LANGS, YEAR, NO, pathOf, name, ofApp, lettersOf, ON_HUBS: ['for-students', 'for-teachers', 'for-home', 'teacher-tools', 'study-tools', 'all-tools'] };

/* for tools/forms_docx.py */
if (require.main === module && process.argv.includes('--json-word')) process.stdout.write(JSON.stringify(Object.fromEntries(LANGS.map(l => [l, Object.fromEntries(PAGES.map(p => ['letters:' + p.id, { title: name(p, l), letters: lettersOf(p, l).map(x => x.title + '\n\n' + x.text) }]))]))));
