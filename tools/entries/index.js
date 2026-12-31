/* Pages for one question each: quick/<id>/ on both sites, /<lang>/quick/<id>/ in the Indian languages, and quick/ = the list of them.
   A page answers the question by itself: a small tool that works on the page (HTML: widgets.js here, script: shared/entries.js, look: shared/entries.css), a worked example, own text, real questions, and a button into the full tool at the right part (EDU.part in shared/edu.js).
   The sums of the small tools and of the examples come from the engine files of the tools (apps/<tool>/engine.js ...): nothing is worked out twice.
   Texts: texts.json, all in one file: T[language][id]; T.world[id] = what is different on toolsforeveryone.ai (English, the rest comes from T.en). The four long texts per language of the typing test: typing.json.
   Used by tools/build_entries.js (Indian site), tools/build_world_site.js (world site), seo.js (link under a tool), build_hubs.js and world/topic_page.js (links on topic pages), build_catalog.js (sitemap), world/index.js (hreflang).
   A new page: a line in PAGES, a widget, its texts in all languages, then node tools/build_all.js and node tools/tests/_entries.check.js. No page that only repeats a tool, and no second page for another number of the same question. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '..', '..');
const DIR = 'quick/';
/* on: 'both', 'in' (India only: rupees, Indian papers) or 'world'; part = the part of the tool the button opens; topics = topic pages that link here (an id that only one of the two sites has counts only there); js = files in the page, after edu.js and hub.js */
/* hold: 'why' = finished, but not on the sites yet: the builds and checks leave it out. To see and check it on this PC: EDU_HELD=1 in front of the command (then build again without it); to publish it: take the hold away */
const PAGES = [
  { id: 'days-from-today', app: 'age-date-calculator', part: 'add', icon: '📅', color: '--c3', on: 'both', topics: ['calculators', 'planners', 'for-office', 'time-tools'], js: ['apps/age-date-calculator/engine.js'] },
  { id: 'hours-between-two-times', app: 'time-calculator', part: 'between', icon: '🕘', color: '--c2', on: 'both', topics: ['calculators', 'maths-tools', 'for-office', 'time-tools'], js: ['apps/time-calculator/engine.js'] },
  { id: 'stopwatch', app: 'class-timer', part: 'stopwatch', icon: '⏱️', color: '--c1', on: 'both', topics: ['teacher-tools', 'everyday-tools', 'for-students', 'time-tools'], js: ['apps/class-timer/engine.js'] },
  { id: 'spin-the-wheel', app: 'name-picker', part: 'mine', icon: '🎡', color: '--c5', on: 'both', topics: ['teacher-tools', 'games', 'team-games'], js: ['apps/name-picker/wheel.js'] },
  { id: 'coin-toss', app: 'flip-coin-roll-dice', part: 'coin', icon: '🪙', color: '--c4', on: 'both', topics: ['games', 'for-home'], js: ['apps/flip-coin-roll-dice/engine.js'] },
  { id: 'random-number-generator', app: 'flip-coin-roll-dice', part: 'number', icon: '🔢', color: '--c7', on: 'both', topics: ['games', 'maths-tools', 'teacher-tools'], js: ['apps/flip-coin-roll-dice/engine.js'] },
  { id: 'ratio-calculator', app: 'hcf-lcm-factors', part: 'ratio', icon: '➗', color: '--c3', on: 'both', topics: ['maths-tools', 'calculators', 'for-students'], js: ['apps/hcf-lcm-factors/engine.js'] },
  { id: 'roman-numerals', app: 'number-to-words', part: 'roman', icon: '🏛️', color: '--c5', on: 'both', topics: ['maths-tools', 'for-students', 'teacher-tools'], js: ['apps/number-to-words/engine.js'] },
  { id: 'cm-to-feet-and-inches', app: 'unit-converter', part: 'height', icon: '📏', color: '--c2', on: 'both', topics: ['calculators', 'everyday-tools', 'for-home'], js: ['apps/unit-converter/units.js'] },
  { id: 'islamic-date-today', hold: 'waits for a Muslim reader to look at the wording (1 Jan 2027)', app: 'prayer-times', part: 'today', icon: '🌙', color: '--c7', on: 'both', topics: ['everyday-tools', 'planners', 'for-home', 'time-tools'], js: ['apps/prayer-times/data.js', 'apps/prayer-times/engine.js'] },
  { id: 'moon-phase-today', app: 'tithi-panchang', part: 'today', icon: '🌔', color: '--c5', on: 'both', topics: ['planners', 'for-home', 'printables', 'everyday-tools'], js: ['apps/tithi-panchang/engine.js'] },
  { id: 'typing-speed-test', app: 'typing-tutor', part: 'practice', icon: '⌨️', color: '--c1', on: 'both', topics: ['typing-tools', 'for-students', 'for-office', 'exam-forms'], js: ['apps/typing-tutor/engine.js'] },
  { id: 'jpg-to-pdf', app: 'pdf-compress-convert', part: 'jpg-to-pdf', icon: '📄', color: '--c6', on: 'both', topics: ['pdf-tools', 'exam-forms', 'photo-tools', 'for-office'], js: ['apps/pdf-compress-convert/layout.js', 'apps/pdf-compress-convert/kit.js'] },
  { id: 'remove-password-from-pdf', app: 'pdf-compress-convert', part: 'unlock', icon: '🔓', color: '--c4', on: 'both', topics: ['pdf-tools', 'for-office', 'everyday-tools'], js: ['apps/pdf-compress-convert/layout.js', 'apps/pdf-compress-convert/kit.js'] },
  { id: 'heic-to-jpg', app: 'image-compressor', part: 'heic', icon: '🖼️', color: '--c6', on: 'both', topics: ['photo-tools', 'exam-forms'], js: ['apps/image-compressor/heic.js'] },
  { id: 'tip-calculator', app: 'split-bill', part: 'tip', icon: '🍽️', color: '--c4', on: 'world', topics: ['calculators', 'everyday-tools', 'money-calculators'], js: ['apps/split-bill/engine.js'] },
  { id: 'cd-calculator', app: 'savings-growth', part: 'cd', icon: '🏦', color: '--c2', on: 'world', topics: ['calculators', 'money-calculators'], js: ['apps/savings-growth/engine.js'] },
  { id: 'fd-calculator', app: 'emi-savings-calculator', part: 'fd', icon: '🏦', color: '--c2', on: 'in', topics: ['calculators', 'everyday-tools', 'for-home'], js: ['apps/emi-savings-calculator/engine.js'] },
  { id: 'sip-calculator', app: 'emi-savings-calculator', part: 'sip', icon: '🌱', color: '--c4', on: 'in', topics: ['calculators', 'everyday-tools', 'for-home'], js: ['apps/emi-savings-calculator/engine.js'] },
  { id: 'aadhaar-pan-front-back-one-page', app: 'pdf-compress-convert', part: 'id-card', icon: '🪪', color: '--c5', on: 'in', topics: ['pdf-tools', 'exam-forms', 'for-office'], js: ['apps/pdf-compress-convert/layout.js'] }
].filter(p => !p.hold || process.env.EDU_HELD);
const BY_ID = Object.fromEntries(PAGES.map(p => [p.id, p]));
const there = (p, world) => p.on === 'both' || p.on === (world ? 'world' : 'in');
const pagesOf = world => PAGES.filter(p => there(p, world));
const T = JSON.parse(fs.readFileSync(path.join(__dirname, 'texts.json'), 'utf8'));
/* the address of a page inside the site; id '' = the list */
const pathOf = (id, l) => (l && l !== 'en' ? l + '/' : '') + DIR + (id ? id + '/' : '');
/* the texts of a page (id 'ui' = the words all pages share, and the list page) */
const textOf = (id, l, world) => (world ? Object.assign({}, T.en[id], T.world[id]) : T[l][id]);
/* links under a tool and on a topic page */
const ofApp = (slug, world) => pagesOf(world).filter(p => p.app === slug);
const ofTopic = (topic, world) => pagesOf(world).filter(p => p.topics.includes(topic));

/* ---- the engines, for the worked examples (the same files the pages load) ---- */
const engines = {};
function engine(file, more) {
  const key = file + (more ? '|abroad' : ''); if (engines[key]) return engines[key];
  const c = Object.assign({ console, Uint32Array, navigator: { userAgent: '', platform: '' }, crypto: require('crypto').webcrypto }, more || {}); c.window = c; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), c, { filename: file }); return (engines[key] = c);
}
/* ---- the words of a tool, so that a small tool says things as the full one does ---- */
const words = {};
function wordsOf(slug, world) {
  if (!words[slug]) { const c = {}; c.window = c; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(ROOT, 'apps', slug, 'strings.js'), 'utf8'), c); words[slug] = c; }
  const w = words[slug]; return (k, l) => { const v = (world && w.APP_WORLD && w.APP_WORLD[k]) || (w.APP_STRINGS[l] || {})[k]; if (typeof v !== 'string' || !v) throw new Error('entries: apps/' + slug + '/strings.js has no "' + k + '" in ' + l); return v; };
}
module.exports = { ROOT, DIR, PAGES, BY_ID, T, there, pagesOf, pathOf, textOf, ofApp, ofTopic, engine, wordsOf };
