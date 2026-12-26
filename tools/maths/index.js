/* The maths lessons (/vedic-maths/ and /vedic-maths/<lesson>/, 12 languages): which lessons, in which group, and their texts.
 *   sums, pictures, examples: tools/maths/engine.js (also in the page, as part of shared/maths.js)
 *   texts: tools/maths/<lang>.json; the ten lessons of the Vedic Maths tool take theirs from apps/vedic-maths/content.js: correct them there
 *   pages: tools/build_maths.js (part of build_all.js); PDFs and share pictures: node tools/maths_pdf.js [--lang codes] after a change in the texts */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LANGS = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'], DIR = 'vedic-maths/', APP = 'vedic-maths';
/* the first part of the tool's script (the sums) without its screen part */
const VEDIC = (() => { const s = read('apps/vedic-maths/app.js').replace(/\r\n/g, '\n'), end = '  window.VEDIC = VEDIC;\n', i = s.indexOf(end); if (i < 0) throw new Error('apps/vedic-maths/app.js: the end of its first part was not found'); return s.slice(0, i + end.length) + '})();\n'; })();
const ENGINE = read('tools/maths/engine.js').replace(/\r\n/g, '\n'), win = {}; new Function('window', VEDIC)(win); new Function('window', ENGINE)(win); const M = win.MATHS;
const APPTX = {}; new Function('window', read('apps/vedic-maths/content.js'))(APPTX);
/* [id, address, icon, colour] */
const GROUPS = [
  ['g_first', '🌱', '--c4', [['add', 'add-left-to-right', '➕'], ['subtract', 'subtract-from-1000', '➖'], ['fingers', 'nine-times-table-on-fingers', '🖐️'], ['fingers6', 'tables-6-to-10-on-fingers', '🙌'], ['divis', 'divisibility-rules', '🔍']]],
  ['g_multiply', '✖️', '--c1', [['mul11', 'multiply-by-11'], ['mul9s', 'multiply-by-9-99-999'], ['mul5', 'multiply-by-5-25-50'], ['nikhilam', 'nikhilam-multiply-near-100'], ['cross', 'vertically-and-crosswise']]],
  ['g_squares', '🔢', '--c6', [['sq5', 'squares-ending-in-5'], ['sq50', 'squares-near-50', '📐'], ['sqany', 'square-any-number', '🟧'], ['sqrt', 'square-root-trick', '🌳'], ['cuberoot', 'cube-root-trick']]],
  ['g_divide', '➗', '--c3', [['div9', 'divide-by-9'], ['percent', 'percentage-tricks'], ['percentswap', 'swap-the-percent', '🔄'], ['digitsum', 'digit-sum-check']]],
  ['g_world', '🌏', '--c7', [['lines', 'multiply-with-lines', '🎋'], ['lattice', 'lattice-multiplication', '🪟'], ['doubling', 'halve-and-double', '🏺'], ['abacus', 'learn-abacus', '🧮']]],
  ['g_wonder', '✨', '--c5', [['magic', 'magic-square', '🪄'], ['kaprekar', 'kaprekar-6174', '🌀'], ['weekday', 'day-of-any-date', '🗓️']]]
];
const T = Object.fromEntries(LANGS.filter(l => fs.existsSync(path.join(__dirname, l + '.json'))).map(l => [l, JSON.parse(read('tools/maths/' + l + '.json'))]));
const text = (id, l) => T[l].lessons[id] || APPTX.APP_CONTENT[l].tricks[id];
const LESSONS = GROUPS.flatMap(([g, , color, list]) => list.map(([id, slug, icon]) => ({ id, slug, g, color, icon: icon || APPTX.APP_CONTENT.en.tricks[id].icon })));
const BY = Object.fromEntries(LESSONS.map(x => [x.id, x]));
const pathOf = (slug, l) => (l === 'en' ? '' : l + '/') + DIR + (slug ? slug + '/' : ''), name = (id, l) => text(id, l).name;
/* where the section is linked from: topic pages (tools/hubs.js ids) and tools */
const ALL_ON = ['maths-tools', 'math', 'study-tools', 'for-students'], ON_HUBS = [...ALL_ON, 'for-teachers', 'for-home', 'all-tools'];        /* every lesson on the first four, the most wanted ones on the others */
const TOP = ['mul11', 'nikhilam', 'sqrt', 'cuberoot', 'percentswap', 'divis', 'fingers', 'abacus', 'magic', 'weekday'];
const APPS = { 'vedic-maths': null, 'math-practice': ['mul11', 'cross', 'fingers'], 'worksheet-generator': ['add', 'subtract'], 'percentage-calculator': ['percent', 'percentswap'], 'scientific-calculator': ['sqrt', 'cuberoot'], 'age-date-calculator': ['weekday'], 'sudoku': ['magic'], 'cash-counter': ['subtract'] };
/* links for a tool's page: the section and the lessons that fit */
const ofApp = slug => !(slug in APPS) ? [] : ['', ...(APPS[slug] || LESSONS.filter(x => APPTX.APP_CONTENT.en.tricks[x.id]).map(x => x.id))];
const link = (id, l) => id ? { path: DIR + BY[id].slug + '/', icon: BY[id].icon, name: name(id, l) } : { path: DIR, icon: '🧮', name: T[l].ui.h1 };
module.exports = { ALL_ON, TOP, ofApp, link, LANGS, DIR, APP, VEDIC, ENGINE, M, GROUPS, T, text, LESSONS, BY, pathOf, name, ON_HUBS, APPS };
