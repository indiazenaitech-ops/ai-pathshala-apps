/* The "hubs": the landing pages under /free/<id>/ (and /<lang>/free/<id>/) that the home page navigates to instead of
 * listing every tool. Three kinds, shown as three rows of tiles on the home page:
 *   who   "Who are you?"  a hand-picked short list for one kind of visitor + links to the topics that suit them
 *   task  "What do you want to do?"  tools from several categories that do one job (PDF, photos, calculators ...)
 *   cat   one page per catalog category (every published app is in exactly one)
 *   all   the complete list, grouped by category
 * This file is the single place that says which tools a hub shows. Used by tools/build_hubs.js (the pages),
 * tools/build_catalog.js (home tiles, sitemap, search index) and tools/seo.js (links from every app to its hubs).
 * Names and blurbs: hub_<id> / hubb_<id> in shared/home-strings.js (categories reuse cat_<category>);
 * page title, description and intro: tools/hub-strings.json. A slug that is not published is skipped, so a hub
 * never links to a missing app. Adding a hub = one entry here + its strings in all 12 languages. */
'use strict';
const C = { 'learn-ai': '--c3', data: '--c6', everyday: '--c4', games: '--c2', business: '--c1', marketing: '--c5', 'teacher-tools': '--c2', math: '--c7', science: '--c4', coding: '--c3', languages: '--c6', 'study-skills': '--c1', 'digital-safety': '--c5', team: '--c6' };

const HUBS = [
  /* ---- who are you? ---- */
  { id: 'for-students', kind: 'who', icon: '🎒', color: '--c3',
    pick: ['flashcards', 'study-planner', 'typing-tutor', 'percentage-calculator', 'cgpa-percentage-calculator', 'scientific-calculator', 'equation-solver', 'graph-plotter', 'periodic-table', 'python-playground',
      'ai-basics-quiz', 'prompt-builder', 'ask-your-notes', 'mind-map', 'text-to-handwriting', 'omr-sheet-maker', 'daily-english-words', 'resume-builder',
      'vedic-maths', 'trigonometry-lab', 'circuit-ohms-law', 'equation-balancer', 'sql-playground', 'chart-maker', 'ai-project-cycle', 'teachable-machine', 'hcf-lcm-factors', 'word-unscrambler', 'grade-calculator', 'time-calculator', 'fake-news-detective', 'morse-code', 'reasoning-practice', 'mic-camera-test', 'citation-maker', 'number-to-words', 'fraction-calculator', 'pdf-to-word'],
    more: ['learn-ai', 'maths-tools', 'science-labs', 'coding-practice', 'study-tools', 'exam-forms', 'language-learning', 'quiz-exam-tools', 'planners', 'games'] },
  { id: 'for-teachers', kind: 'who', icon: '🧑‍🏫', color: '--c2',
    pick: ['quiz-maker', 'live-quiz', 'question-paper-maker', 'worksheet-generator', 'lesson-plan-maker', 'marks-report-card', 'report-card-remarks', 'attendance-register', 'timetable-maker', 'seating-chart-maker',
      'certificate-maker', 'id-card-maker', 'class-timer', 'name-picker', 'whiteboard', 'omr-sheet-maker', 'handwriting-practice-sheets', 'colouring-book', 'name-place-animal-thing', 'team-activities', 'notice-circular-maker',
      'fraction-lab', 'ai-around-us', 'ai-ethics-dilemmas', 'team-race', 'flip-coin-roll-dice', 'video-cutter', 'fraction-calculator', 'mp3-converter'],
    more: ['teacher-tools', 'quiz-exam-tools', 'printables', 'planners', 'learn-ai', 'maths-tools', 'science-labs', 'document-makers'] },
  { id: 'for-office', kind: 'who', icon: '💼', color: '--c1',
    pick: ['resume-builder', 'application-letter-writer', 'pdf-compress-convert', 'pdf-merge-split', 'pdf-sign-fill', 'document-scanner', 'form-photo-resizer', 'passport-photo-sheet', 'krutidev-unicode', 'indian-typing',
      'typing-tutor', 'salary-tax-calculator', 'salary-slip-maker', 'hr-letter-maker', 'rent-receipt-maker', 'image-to-text', 'text-tools', 'workplace-scam-drill', 'password-checker', 'team-activities', 'team-bingo', 'secret-words', 'team-survival', 'talk-and-fix', 'same-wave', 'timezone-meeting-planner', 'pivot-table-maker', 'invoice-maker', 'time-calculator', 'video-cutter', 'mic-camera-test', 'photo-date-stamp', 'number-to-words', 'photo-editor', 'pdf-to-word', 'mp3-converter', 'online-notepad', 'pdf-to-excel', 'letterhead-maker'],
    more: ['exam-forms', 'pdf-tools', 'document-makers', 'typing-tools', 'calculators', 'planners', 'business-tools', 'data-tools', 'team-games', 'online-safety'] },
  { id: 'for-shops', kind: 'who', icon: '🏪', color: '--c7',
    pick: ['gst-invoice-maker', 'gst-calculator', 'quotation-maker', 'upi-qr-standee', 'udhaar-khata', 'stock-register', 'barcode-label-maker', 'cash-counter', 'menu-card-maker', 'visiting-card-maker',
      'whatsapp-business-kit', 'festival-poster-maker', 'salary-slip-maker', 'shopping-calculator', 'image-compressor', 'background-remover', 'qr-code-maker', 'logo-maker', 'contact-list-vcf', 'duty-roster', 'work-hours', 'tailor-book', 'invoice-maker', 'photo-date-stamp', 'pdf-to-excel', 'letterhead-maker'],
    more: ['business-tools', 'marketing-tools', 'calculators', 'poster-card-makers', 'document-makers', 'photo-tools'] },
  { id: 'for-creators', kind: 'who', icon: '🎬', color: '--c5',
    pick: ['thumbnail-maker', 'background-remover', 'image-compressor', 'social-post-resizer', 'festival-poster-maker', 'logo-maker', 'gif-maker', 'sticker-meme-maker', 'photo-watermark', 'colour-palette-tool',
      'photo-collage-maker', 'photo-enhancer', 'screen-recorder', 'audio-recorder-trimmer', 'voice-to-text', 'utm-link-builder', 'whatsapp-business-kit', 'smart-summarizer', 'stylish-text', 'video-cutter', 'photo-editor', 'mp3-converter'],
    more: ['marketing-tools', 'photo-tools', 'poster-card-makers', 'voice-audio-tools'] },
  { id: 'for-home', kind: 'who', icon: '🏠', color: '--c4',
    pick: ['monthly-hisab', 'monthly-budget-planner', 'grocery-list', 'weekly-menu', 'recipe-finder', 'todo-list', 'electricity-bill-calculator', 'gold-silver-calculator', 'emi-savings-calculator', 'medicine-chart', 'vaccine-dates', 'emergency-card',
      'holiday-planner', 'packing-list', 'renewal-reminder', 'where-is-it', 'wedding-planner', 'invitation-card-maker', 'biodata-maker', 'shagun-register', 'qr-barcode-scanner', 'phishing-spotter', 'ludo', 'raja-mantri', 'tambola-housie', 'japa-counter', 'prayer-times', 'flip-coin-roll-dice', 'yoga-timer', 'cricket-scorer', 'due-date-calculator', 'spider-freecell', 'tithi-panchang', 'jigsaw-puzzle', 'call-break'],
    more: ['everyday-tools', 'planners', 'calculators', 'printables', 'games', 'photo-tools', 'pdf-tools', 'online-safety'] },

  /* ---- what do you want to do? ---- */
  { id: 'pdf-tools', kind: 'task', icon: '📄', color: '--c5',
    pick: ['pdf-compress-convert', 'pdf-merge-split', 'pdf-sign-fill', 'document-scanner', 'image-to-text', 'signature-maker', 'pdf-to-word', 'pdf-to-excel'],
    more: ['photo-tools', 'exam-forms', 'document-makers', 'for-office'] },
  { id: 'photo-tools', kind: 'task', icon: '🖼️', color: '--c6',
    pick: ['form-photo-resizer', 'image-compressor', 'background-remover', 'passport-photo-sheet', 'photo-enhancer', 'photo-collage-maker', 'photo-watermark', 'face-blur', 'social-post-resizer', 'gif-maker',
      'sticker-meme-maker', 'signature-maker', 'document-scanner', 'image-to-text', 'colour-palette-tool', 'photo-date-stamp', 'photo-editor', 'jigsaw-puzzle'],
    more: ['exam-forms', 'pdf-tools', 'poster-card-makers', 'for-creators'] },
  { id: 'exam-forms', kind: 'task', icon: '📋', color: '--c2',
    pick: ['form-photo-resizer', 'signature-maker', 'passport-photo-sheet', 'image-compressor', 'background-remover', 'document-scanner', 'pdf-compress-convert', 'pdf-merge-split', 'age-date-calculator',
      'percentage-calculator', 'cgpa-percentage-calculator', 'application-letter-writer', 'resume-builder', 'krutidev-unicode', 'typing-tutor', 'omr-sheet-maker', 'reasoning-practice'],
    more: ['photo-tools', 'pdf-tools', 'typing-tools', 'document-makers', 'for-students', 'for-office'] },
  { id: 'calculators', kind: 'task', icon: '🧮', color: '--c7',
    pick: ['percentage-calculator', 'age-date-calculator', 'emi-savings-calculator', 'gst-calculator', 'salary-tax-calculator', 'cgpa-percentage-calculator', 'attendance-calculator', 'electricity-bill-calculator',
      'gold-silver-calculator', 'health-calculators', 'land-area-converter', 'shopping-calculator', 'unit-converter', 'size-finder', 'scientific-calculator', 'statistics-calculator', 'split-bill', 'cash-counter',
      'monthly-budget-planner', 'byaj-calculator', 'savings-growth', 'home-materials', 'kitchen-measures', 'work-hours', 'vehicle-log', 'mensuration-lab', 'number-systems', 'ab-test-calculator', 'hcf-lcm-factors', 'grade-calculator', 'time-calculator', 'due-date-calculator', 'number-to-words', 'fraction-calculator', 'swp-retirement-income'],
    more: ['maths-tools', 'planners', 'business-tools', 'for-home'] },
  /* "planners" and "printables" have a partner page on the world site (tools/world/topics.js): same id = the same topic for search engines */
  { id: 'planners', kind: 'task', icon: '🗓️', color: '--c3',
    pick: ['todo-list', 'study-planner', 'timetable-maker', 'holiday-planner', 'monthly-budget-planner', 'printable-calendar-maker', 'habit-tracker', 'weekly-menu', 'grocery-list', 'packing-list', 'wedding-planner',
      'medicine-chart', 'vaccine-dates', 'renewal-reminder', 'work-hours', 'duty-roster', 'timezone-meeting-planner', 'lesson-plan-maker', 'tournament-fixtures', 'vehicle-log', 'plant-care', 'period-calendar', 'where-is-it', 'private-diary', 'prayer-times', 'due-date-calculator', 'tithi-panchang', 'online-notepad'],
    more: ['everyday-tools', 'printables', 'calculators', 'for-home'] },
  { id: 'typing-tools', kind: 'task', icon: '⌨️', color: '--c3',
    pick: ['indian-typing', 'typing-tutor', 'krutidev-unicode', 'voice-to-text', 'text-to-handwriting', 'image-to-text', 'read-aloud', 'text-tools', 'word-counter', 'alphabet-explorer', 'handwriting-practice-sheets',
      'indian-languages-phrasebook', 'stylish-text', 'online-notepad'],
    more: ['language-learning', 'voice-audio-tools', 'exam-forms', 'document-makers'] },
  { id: 'document-makers', kind: 'task', icon: '📝', color: '--c1',
    pick: ['resume-builder', 'application-letter-writer', 'biodata-maker', 'hr-letter-maker', 'salary-slip-maker', 'rent-receipt-maker', 'fee-receipt-maker', 'notice-circular-maker', 'certificate-maker',
      'bonafide-certificate-maker', 'gst-invoice-maker', 'quotation-maker', 'id-card-maker', 'visiting-card-maker', 'invitation-card-maker', 'invoice-maker', 'citation-maker', 'letterhead-maker'],
    more: ['pdf-tools', 'exam-forms', 'poster-card-makers', 'for-office'] },
  { id: 'quiz-exam-tools', kind: 'task', icon: '✅', color: '--c2',
    pick: ['quiz-maker', 'live-quiz', 'question-paper-maker', 'omr-sheet-maker', 'worksheet-generator', 'word-puzzle-maker', 'flashcards', 'study-planner', 'marks-report-card', 'cgpa-percentage-calculator',
      'ai-basics-quiz', 'spelling-bee', 'math-practice', 'live-poll', 'quiz-join', 'grade-calculator', 'reasoning-practice'],
    more: ['teacher-tools', 'study-tools', 'printables', 'exam-forms', 'for-teachers'] },
  /* every tool here has its own print button */
  { id: 'printables', kind: 'task', icon: '🖨️', color: '--c6',
    pick: ['worksheet-generator', 'handwriting-practice-sheets', 'printable-calendar-maker', 'colouring-book', 'word-puzzle-maker', 'sudoku', 'alphabet-explorer', 'timetable-maker', 'question-paper-maker', 'omr-sheet-maker', 'flashcards',
      'attendance-register', 'certificate-maker', 'id-card-maker', 'seating-chart-maker', 'passport-photo-sheet', 'barcode-label-maker', 'rangoli-maker', 'tambola-housie', 'team-bingo', 'name-place-animal-thing', 'snakes-ladders',
      'habit-tracker', 'medicine-chart', 'packing-list', 'crochet-helper', 'prayer-times', 'hcf-lcm-factors', 'tithi-panchang', 'morse-code'],
    more: ['poster-card-makers', 'planners', 'quiz-exam-tools', 'for-teachers', 'for-home'] },
  { id: 'poster-card-makers', kind: 'task', icon: '🎨', color: '--c8',
    pick: ['festival-poster-maker', 'invitation-card-maker', 'visiting-card-maker', 'logo-maker', 'thumbnail-maker', 'menu-card-maker', 'certificate-maker', 'photo-collage-maker', 'sticker-meme-maker',
      'social-post-resizer', 'upi-qr-standee', 'printable-calendar-maker', 'id-card-maker', 'emergency-card', 'qr-code-maker', 'rangoli-maker'],
    more: ['photo-tools', 'printables', 'marketing-tools', 'for-creators'] },
  { id: 'voice-audio-tools', kind: 'task', icon: '🎙️', color: '--c4',
    pick: ['voice-to-text', 'read-aloud', 'audio-recorder-trimmer', 'screen-recorder', 'speech-lab', 'sur-taal-trainer', 'guitar-chords', 'noise-meter', 'morse-code', 'mic-camera-test', 'mp3-converter'],
    more: ['typing-tools', 'language-learning', 'for-creators'] },

  /* ---- one page per category (order = the order of the tiles on the home page) ---- */
  { id: 'everyday-tools', kind: 'cat', cat: 'everyday', icon: '🧰', more: ['planners', 'calculators', 'photo-tools', 'pdf-tools', 'for-home'] },
  { id: 'business-tools', kind: 'cat', cat: 'business', icon: '💼', more: ['document-makers', 'calculators', 'marketing-tools', 'for-shops'] },
  { id: 'marketing-tools', kind: 'cat', cat: 'marketing', icon: '📣', more: ['poster-card-makers', 'photo-tools', 'business-tools', 'for-creators'] },
  { id: 'teacher-tools', kind: 'cat', cat: 'teacher-tools', icon: '🧑‍🏫', more: ['quiz-exam-tools', 'printables', 'document-makers', 'study-tools', 'for-teachers'] },
  { id: 'learn-ai', kind: 'cat', cat: 'learn-ai', icon: '🤖', more: ['coding-practice', 'data-tools', 'online-safety', 'for-students'] },
  { id: 'maths-tools', kind: 'cat', cat: 'math', icon: '➗', more: ['calculators', 'science-labs', 'coding-practice', 'for-students'] },
  /* needs: the written texts of this page (tools/hub-strings.json) mention these tools (biology: cells, heredity). Until every
     one of them is published, tools/build_hubs.js uses plain texts made from the names of the tools the page does list. */
  { id: 'science-labs', kind: 'cat', cat: 'science', icon: '🔬', more: ['maths-tools', 'learn-ai', 'coding-practice', 'for-students'], needs: ['cell-explorer', 'heredity-lab'] },
  { id: 'coding-practice', kind: 'cat', cat: 'coding', icon: '💻', more: ['learn-ai', 'data-tools', 'maths-tools', 'for-students'] },
  { id: 'language-learning', kind: 'cat', cat: 'languages', icon: '🔤', more: ['typing-tools', 'voice-audio-tools', 'study-tools', 'for-students'] },
  { id: 'study-tools', kind: 'cat', cat: 'study-skills', icon: '📚', more: ['quiz-exam-tools', 'exam-forms', 'planners', 'language-learning', 'calculators', 'for-students'] },
  { id: 'data-tools', kind: 'cat', cat: 'data', icon: '📊', more: ['business-tools', 'coding-practice', 'calculators', 'for-office'] },
  { id: 'online-safety', kind: 'cat', cat: 'digital-safety', icon: '🛡️', more: ['learn-ai', 'everyday-tools', 'for-home', 'for-office'] },
  { id: 'games', kind: 'cat', cat: 'games', icon: '🎮', more: ['team-games', 'quiz-exam-tools', 'maths-tools', 'for-home', 'for-students'] },
  /* also: tools of other categories that are shown after the category's own. When live rooms are on (LIVE in shared/live.js): add 'raja-mantri', 'ludo', 'snakes-ladders', 'chowka-bara' to team-games */
  { id: 'team-games', kind: 'cat', cat: 'team', icon: '🤝', also: ['live-quiz', 'live-poll', 'name-place-animal-thing', 'party-games', 'tambola-housie', 'gift-draw', 'workplace-scam-drill', 'name-picker'], more: ['games', 'for-office', 'business-tools', 'quiz-exam-tools'], needs: ['secret-words', 'find-the-spy', 'team-bingo', 'team-race'] },

  /* ---- everything ---- */
  { id: 'all-tools', kind: 'all', icon: '🗂️', color: '--c1', more: [] }
];
HUBS.forEach(h => { if (h.kind === 'cat') h.color = C[h.cat] || '--c1'; });

/* The free how-to guides (guides/<slug>/, one page per language) that go with a topic page: each page links to its
   guides under the tools. A guide that does not exist is skipped. */
const GUIDES = {
 'for-students': ['cbse-class-10-ai-project', 'convert-text-to-handwriting', 'resume-format-for-freshers'],
 'for-teachers': ['ai-tools-for-teachers', 'quiz-maker-for-teachers', 'question-paper-format-for-teachers', 'handwriting-practice-worksheets', 'student-id-card-maker'],
 'for-office': ['resume-format-for-freshers', 'leave-application-format', 'in-hand-salary-calculator', 'merge-pdf-without-upload', 'kruti-dev-to-unicode'],
 'for-shops': ['upi-qr-code-for-shop', 'gst-invoice-format'],
 'for-creators': ['remove-background-from-photo'],
 'for-home': ['marriage-biodata-format'],
 'pdf-tools': ['compress-pdf-to-100kb', 'merge-pdf-without-upload'],
 'photo-tools': ['compress-image-to-20kb-50kb', 'photo-signature-resize-for-exam-forms', 'remove-background-from-photo', 'blur-faces-in-photo'],
 'exam-forms': ['photo-signature-resize-for-exam-forms', 'compress-image-to-20kb-50kb', 'compress-pdf-to-100kb', 'kruti-dev-to-unicode', 'resume-format-for-freshers'],
 'calculators': ['in-hand-salary-calculator'],
 'typing-tools': ['kruti-dev-to-unicode', 'hindi-voice-typing-speech-to-text', 'convert-text-to-handwriting'],
 'document-makers': ['leave-application-format', 'resume-format-for-freshers', 'marriage-biodata-format', 'fee-receipt-format', 'gst-invoice-format'],
 'quiz-exam-tools': ['quiz-maker-for-teachers', 'question-paper-format-for-teachers'],
 'printables': ['handwriting-practice-worksheets'],
 'voice-audio-tools': ['hindi-voice-typing-speech-to-text'],
 'everyday-tools': ['leave-application-format', 'marriage-biodata-format', 'compress-pdf-to-100kb', 'photo-signature-resize-for-exam-forms'],
 'business-tools': ['gst-invoice-format', 'upi-qr-code-for-shop', 'in-hand-salary-calculator'],
 'marketing-tools': ['remove-background-from-photo'],
 'teacher-tools': ['ai-tools-for-teachers', 'student-id-card-maker', 'handwriting-practice-worksheets', 'fee-receipt-format'],
 'learn-ai': ['cbse-class-10-ai-project'],
 'online-safety': ['blur-faces-in-photo']
};
HUBS.forEach(h => { h.guides = GUIDES[h.id] || []; });

const BY_ID = Object.fromEntries(HUBS.map(h => [h.id, h]));
const CAT_HUB = Object.fromEntries(HUBS.filter(h => h.kind === 'cat').map(h => [h.cat, h.id]));
/* the order of the categories on the "all tools" page and in the category row */
const CAT_ORDER = HUBS.filter(h => h.kind === 'cat').map(h => h.cat);

/* the published apps of a hub, in display order */
function appsOf(hub, apps) {
  const by = Object.fromEntries(apps.map(a => [a.slug, a]));
  if (hub.kind === 'cat') return apps.filter(a => a.category === hub.cat).sort((a, b) => (a.order || 999) - (b.order || 999) || a.title.en.localeCompare(b.title.en)).concat((hub.also || []).map(s => by[s]).filter(Boolean));
  if (hub.kind === 'all') return apps.slice().sort((a, b) => CAT_ORDER.indexOf(a.category) - CAT_ORDER.indexOf(b.category) || (a.order || 999) - (b.order || 999) || a.title.en.localeCompare(b.title.en));
  return (hub.pick || []).map(s => by[s]).filter(Boolean);
}
/* the hubs an app page links back to: its category first, then the task pages it is on (not the audience pages) */
function hubsOf(app) {
  const out = [];
  if (CAT_HUB[app.category]) out.push(BY_ID[CAT_HUB[app.category]]);
  for (const h of HUBS) if (h.kind === 'task' && (h.pick || []).includes(app.slug)) out.push(h);
  return out;
}
/* the string key of a hub's name: categories reuse the existing cat_<id> */
const nameKey = h => h.kind === 'cat' ? 'cat_' + h.cat : 'hub_' + h.id;
const blurbKey = h => 'hubb_' + h.id;
const path = (id, lang) => (lang && lang !== 'en' ? lang + '/' : '') + 'free/' + id + '/';

module.exports = { HUBS, BY_ID, CAT_HUB, CAT_ORDER, appsOf, hubsOf, nameKey, blurbKey, path };
