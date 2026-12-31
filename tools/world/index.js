/* The world version of the site: which tools it shows, their names there, and its texts. Its name and the list of tools that make sense only in India stand in ONE place: WORLD in shared/edu.js (read here).
   A tool belongs in that list when its rules, rates or forms exist only in India (GST, UPI, HRA, Indian helplines ...). Every other tool must work in any country: money with EDU.cur, numbers with EDU.tag,
   a text that is different abroad in window.APP_WORLD of its strings.js (check: tools/tests/_world.check.js). */
'use strict';
const fs = require('fs'), path = require('path');
const m = /var WORLD = \{ name: '([^']+)', dir: '([^']+)', open: (?:true|false), india: '([^']+)' \}/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'shared', 'edu.js'), 'utf8'));
/* the short name stands at the top of every page; the full one (the owner's choice, 30 Dec 2026: other sites use the short name too) in the tab of the start page and the written pages, in shared links, on the About page and in search results */
const NAME = m[1], DIR = m[2], FULL = NAME + ' by AI Pathshala', LINE = 'The complete toolbox: {n} free tools, no sign-up';
const INDIA = new Set(m[3].split(' '));
/* a line under the name of a tool, where the one in the catalogue speaks only of India (names: APP_WORLD.app_title in the tool's strings.js) */
const DESC = {
  'id-card-maker': 'Make student, staff and visitor ID cards with photo, logo and QR code. Print a whole list on US Letter or A4 with cut marks.',
  'passport-photo-sheet': 'One photo to a print-ready sheet of passport-size photos on 4 × 6, 5 × 7, US Letter or A4 at true size. Nothing is uploaded.',
  'question-paper-maker': 'Build an exam paper with sections, six question types, auto numbering and a marks check. PDF or print, US Letter or A4, with an answer key.',
  'seating-chart-maker': 'Plan class and exam seating: drag to swap, keep students apart, mixed ability, A/B paper sets, desk slips. Print on US Letter or A4.',
  'sudoku': 'Ad-free Sudoku in 9×9, 6×6 and 4×4: a daily puzzle, notes, hints that explain each step, and puzzles to print on US Letter or A4.',
  'team-bingo': 'Bingo and icebreaker cards for online calls, offices and families. One link, a different card for everyone, or print the cards on US Letter or A4.',
  'ai-basics-quiz': '30 questions on AI, ML, the project cycle, evaluation, ethics and generative AI: practice, timed test, projector quiz and certificates.',
  'ai-project-cycle': 'Plan an AI project step by step: 4Ws problem canvas, data, modelling, evaluation and ethics. 3 samples, autosave, print.',
  'confusion-matrix-lab': 'Move a threshold, fill the confusion matrix and see Accuracy, Precision, Recall and F1 change live.',
  'speech-lab': 'Speak and see your words, hear any text read aloud and practise pronunciation with speech AI.',
  'tokenizer-lab': 'See how AI models cut text into tokens, train a tokenizer live, and find out why some languages need more tokens.',
  'certificate-maker': 'Print merit, participation and other certificates for a whole class at once, on US Letter or A4. 5 designs, PNG too.',
  'handwriting-practice-sheets': "Print tracing sheets with guide lines on US Letter or A4: English letters, numbers, 10 Indian scripts or a child's name.",
  'report-card-remarks': "Kind, ready remarks for report cards. Add the student's name, join 2 or 3 remarks, save favourites. Works offline.",
  'word-puzzle-maker': 'Make printable word search, crossword and word scramble sheets from your own words, with an answer key, on US Letter or A4.',
  'resume-builder': 'Make a job-ready resume or CV with a live preview and 4 templates, on US Letter or A4 paper. Free PDF, and your details stay on your device.',
  'equation-solver': 'Solve linear, pair of linear and quadratic equations with every step, graphs, word problems, practice and a printable worksheet.',
  'worksheet-generator': 'Printable maths worksheets with answer keys for ages 6 to 14: 19 topics, word problems, practice on screen with instant marks. US Letter or A4.',
  'statistics-calculator': 'Mean, median, mode, quartiles, variance and SD with step-by-step working, plus histograms and ogives.',
  'number-to-words': 'Write any number or money amount in words, for a check, a contract or a form, and read or write Roman numerals with a chart and a quiz.',
  'unit-converter': 'Convert length, mass, temperature, area, speed, data and more, with the factor and every step.',
  'equation-balancer': 'Balance any chemical equation with steps and an atom table, then practise 15 common reactions.',
  'ray-optics-lab': 'Ray diagrams for concave and convex mirrors and lenses: drag the object, see the image, signs and formulas.',
  'sound-waves-lab': 'Make tones, see waves on an oscilloscope, hear beats and echoes, test your hearing range and take a quiz.',
  'logic-gates': 'Play with AND, OR, NOT, NAND, NOR, XOR gates, turn Boolean expressions into truth tables and circuits, and build adders.',
  'python-playground': 'Write and run real Python in the browser: ready examples, input(), pandas and charts. No install.',
  'sql-playground': 'Run real SQL on a ready school database: examples, friendly error hints and practice questions.',
  'read-aloud': 'Paste any text and hear it read aloud, with each word highlighted, echo reading and adjustable speed. Free, no sign-up.',
  'word-counter': 'Live word, character and sentence counts, with exam word-limit bars, long-sentence checks and format guides.',
  'typing-tutor': 'Learn touch typing with colour-coded fingers, live speed and accuracy, and stars for every lesson.',
  'barcode-label-maker': 'Price labels with EAN-13 or Code 128 barcodes, price and batch. US Letter (30 or 10 labels) or A4 sheets, rolls, CSV batch, PNG. Offline.',
  'image-to-text': 'Turn photos, screenshots and scanned PDFs into editable text. Runs on your device: nothing is uploaded.',
  'notice-circular-maker': 'Make a clean notice for a school, society or office: ready formats, print on US Letter or A4, PDF and a picture for WhatsApp.',
  'pdf-merge-split': 'Merge PDFs and photos, split by page ranges, reorder, rotate, add page numbers or watermarks. Files never leave your device.',
  'quotation-maker': 'Make a quotation or estimate with items, discount, tax, round-off and amount in words. PDF on US Letter or A4, works offline, data stays with you.',
  'menu-card-maker': 'Printed menu cards, status menu images and Scan-for-menu posters with vegetarian marks. Nothing is uploaded.',
  'timezone-meeting-planner': 'Find a meeting time that works for everyone: local times, best slots, invite text and a calendar file.',
  'thumbnail-maker': 'Click-worthy YouTube thumbnails and Shorts covers with a big headline, stickers and your photo, all on your device.',
  'application-letter-writer': 'Ready formats for leave, bank, complaint, job and resignation letters. Fill, copy, print. Stays on your device.',
  'cricket-scorer': 'Score street, school and office cricket ball by ball: live score, run rate, target and full scorecard. Offline.',
  'emi-savings-calculator': 'Loan payments with a full schedule, extra payments and the true cost of fees, plus monthly investing and deposits. Private, works offline.',
  'grocery-list': 'Make a shopping list by tapping. Send it, tick it off, use it again next week. Works offline, no sign-up.',
  'invitation-card-maker': 'Wedding, birthday, housewarming and shop invitations to send, or to print on half a US Letter page or A5. Details stay on your device.',
  'home-materials': 'How much paint, tiles, bricks, cement and sand for your room, wall or slab, with cost and a shopping list.',
  'printable-calendar-maker': 'Print a month, a whole year on one page or 12 monthly pages on US Letter or A4, with your own events, holidays and birthdays.',
  'private-diary': 'Daily diary with mood calendar and a real password lock. Stays on your device: no account, search, backup, print.',
  'split-bill': 'Work out the tip and what each person pays, split a restaurant bill dish by dish, or share the costs of a trip.',
  'four-baskets': 'Daily word game: sort 16 words into 4 groups of 4. A new puzzle every day and many levels. No ads, works offline.',
  'fruit-merge': 'Drop fruits, join two equal ones and grow from a berry to a watermelon. No ads, works offline.',
  'ludo': 'Classic Ludo for 2 to 4 players: pass-and-play with family or play the computer. No ads, works offline.',
  'party-games': 'Charades, Draw & Guess and icebreakers for a party, a class or a family evening, with a timer and team scores. No sign-up, works offline.',
  'tile-pairs': 'Mahjong-style tile matching with big pictures: clear the board pair by pair. No ads, no timer, new daily puzzle, works offline.',
  'word-search': 'Word search in many languages: read the list in one language and find the words in another. New daily puzzle, works offline.',
  'kitchen-measures': 'Cups, tablespoons and teaspoons to grams for flour, sugar, butter and more. Change a recipe for more people and convert oven heat.',
  'periodic-table': 'All 118 elements with shells, valency and Bohr models, colour filters and quizzes. Touch an element to see its details.',
  'acid-base-ph-lab': 'Explore the pH of 24 everyday things, test indicators, neutralise an acid drop by drop, learn salts and take a quiz.',
  'circuit-ohms-law': 'Circuit simulator with live meters, glowing bulbs, series and parallel maths, a V–I graph experiment and practice questions.',
  'projectile-motion': 'Launch a cricket ball on Earth, Moon, Mars or Jupiter; compare paths and check range and height with the formulas.',
  'spelling-bee': 'Hear English words and spell them: 125 words from easy to hard, with hints, a class spelling bee and printable tests.',
  'fraction-lab': 'See fractions as pies and bars: compare, find equal fractions, add and subtract step by step, play on the number line.',
  'packing-list': 'Packing list for a flight, a train, a wedding, hospital or exam day. Counts clothes by days; add your own things, print or copy.',
  'tournament-fixtures': 'Free fixture maker for football, cricket, badminton or any other game: knockout draw or league, dates, scores and points table.',
  'percentage-calculator': 'Percentages with step-by-step working: increase and decrease, discounts, marks, profit and loss. Works offline.',
  'attendance-calculator': 'Your attendance %, classes you must attend to reach your target, classes you can still miss, subject-wise tracking and a term planner.',
  'document-scanner': 'Phone photos of papers, notes and forms to a clean scanned PDF or JPG. Fixes tilt and shadows, no watermark, nothing uploaded.',
  'pdf-sign-fill': 'Sign, fill and stamp PDFs: drawn or typed signature, text, date, tick, stamp, form fields. Files never leave your device.',
  'stock-register': 'Stock list for small shops and stores: items, stock in and out, low-stock and expiry alerts, barcode scanner, reports, CSV and backup.',
  'snakes-ladders': 'Play Snakes and Ladders with 2 to 4 players or the computer, also on the old Moksha Patam values board. Free, offline, no ads.',
  'electricity-bill-calculator': 'See what any appliance costs to run: type your price per kWh and get the cost by the hour, day, month and year. Compare your whole home.',
  'gst-calculator': 'Add tax to a price or take it out, with your own rate and its name. Also a quick invoice and a selling price with your profit.',
  'flashcards': 'Make flashcard decks and learn them with spaced repetition, a typing quiz and a match game. A deck of 30 countries and capitals is ready.',
  'holiday-planner': 'Find the best days to take off in 2027 and 2028: public holidays by country, long weekends, a year calendar and a calendar file.',
  'json-csv-converter': 'Format and check JSON and see where the mistake is, or turn JSON into CSV and CSV into JSON. Files stay on your device.',
  'land-area-converter': 'Square footage of rooms and land of any shape, in feet and inches, yards or meters. Acres, hectares and the price per square foot.',
  'name-picker': 'Spin a wheel of names, yes or no, 1 to 10 or what to eat. Type your own entries, and make random teams from the same list.',
  'omr-sheet-maker': 'Print bubble answer sheets with a student ID and your own sections, on Letter or A4. Print the key to check them, or practice on screen.',
  'password-checker': 'Make strong random passwords or passphrases, and see how fast a password could be guessed. Nothing leaves your device.',
  'prompt-builder': 'Write better prompts for any AI chat: emails, resumes, study plans, posts, code. Pick a template, fill in the form, copy.',
  'rent-receipt-maker': 'Rent receipts for a whole year in one go, monthly or weekly, with late fees, part payments and the balance. Three on a page, or as PDF.',
  'savings-growth': 'See savings grow with a starting amount, monthly deposits and daily, monthly or yearly compounding. Compare up to three interest rates.',
  'size-finder': 'Ring and shoe sizes in US, UK and EU from a finger or a foot, on a screen set to real size, plus a chart to print and an online ruler.',
  'visiting-card-maker': 'Design a business card with a logo and a QR code, front and back, and print ten on a Letter or A4 sheet or save it as a picture.',
  'ai-dictionary': '120 words about AI in plain English, each with an everyday example. Look one up, learn with flashcards, take the quiz, print the list.',
  'cash-counter': 'Count bills, coins and coin rolls. See the total, take off the starting cash, plan the bank deposit and print the count sheet.',
  'data-cleaning-lab': 'Fix a messy CSV list: spaces, duplicates, mixed dates, phone numbers and amounts. Save the steps and run them again next month.',
  'emergency-card': 'Print a wallet card for adults, children and older people, with a lock screen picture and a phone list for the fridge. Letter or A4.',
  'lesson-plan-maker': 'Write a lesson plan in a standard, 5E or weekly format with your own standards, then print it on one page, Letter or A4.',
  'marks-report-card': 'Enter scores once and print a report card for every student, with your own grade scale, terms and comments. Letter or A4.',
  'phishing-spotter': '24 texts, emails and chats: real, or a scam? Every answer shows the warning signs. Play alone or as a group, and print the safety rules.',
  'whatsapp-business-kit': 'Make a chat link with your message inside, ready texts in 10 languages, reminders for a list and a chat button for your website.',
  'workplace-scam-drill': '24 office situations, real or scam: fake boss, new bank details, cloned voice, sign-in requests. With team quiz, posters and certificate.',
};
/* the categories in the order of the start page */
const CATS = ['everyday', 'business', 'games', 'team', 'study-skills', 'learn-ai', 'math', 'science', 'coding', 'data', 'languages', 'teacher-tools', 'marketing', 'digital-safety'];
const T = {
  title: '{full}: {n} free online tools', h1: '{name}',
  desc: 'The complete toolbox: {n} free tools for work, study, home and play. No sign-up, no ads, and your files never leave your device. Money and dates follow your country.',
  intro: '{n} free tools for work, study, home and play. No sign-up, no ads, and your files and data stay on your own device.',
  c_h: 'Your country', c_p: 'Money, numbers and dates in the tools follow your country. The choice stays on this device; we do not look up where you are.',
  c_btn: 'Use this country', c_look: 'Amounts look like {money}, dates like {date}.', c_ok: 'Saved. The tools now use {country}.', c_guess: 'Your device’s clock suggests {country}.', c_fail: 'This browser does not allow saving, so the choice cannot be kept.',
  q: 'Search {n} tools…', none: 'No tool matches your search. Try another word.', found: '{n} tools',
  voice_h: 'For people who cannot see', voice_p: '16 apps that need no screen: notes, reminders, a timer, games and more. You touch, speak and listen.', voice_a: 'Open the voice apps',
  faq_h: 'Questions',
  faq: [['Is it really free?', 'Yes. Every tool here is free to use, with no sign-up and no ads today. If that ever changes, the terms page will say so first.'],
    ['Where do my files go?', 'Nowhere. The tools run in your browser, on your own device. Only live games and quizzes use the internet while you play.'],
    ['Which countries does it know?', '{c} countries with their money. If yours is missing, choose one with the same currency.'],
    ['Do the tools know the tax and law of my country?', 'No. You type the tax rate yourself, and letters and papers are general examples. For anything legal, ask someone who knows the rules where you live.'],
    ['Who makes this?', 'It is the world edition of AI Pathshala, a free tool library from India in 12 languages.']]
};
/* ---- the site at its own address (tools/build_world_site.js) ----
   OPEN: false = search engines are asked to stay away and our Indian pages do not mention it yet. true = both sites tell search engines which page is meant for whom (hreflang). The owner decides: open since 30 Dec 2026. */
const URL = 'https://toolsforeveryone.ai/', OPEN = process.env.WORLD_OPEN !== '0';        /* WORLD_OPEN=0: hidden again, only to try it out; to hide the site for good write false here */
/* tools that need our own server and a sign-in: not on the world site, which asks nobody for anything */
const LESS = ['live-quiz', 'live-poll', 'quiz-join'];
/* titles for search results: titles.js; topic pages: topics.js */
const TITLES = require('./titles'), { TOPICS } = require('./topics'), HUBS = require('../hubs');
/* questions on the start page with another answer there */
const FAQ = { 1: ['Where do my files go?', 'Nowhere. The tools run in your browser, on your own device. Some fetch a free code library, a font or an AI model from the internet the first time; your files and texts are not sent.'],
  4: ['Who makes this?', 'The team of AI Pathshala, a free tool library from India in 12 languages. This is its edition for the rest of the world.'] };
/* the same page on the world site, or null: the start page, the tools that are there, the topic pages both sites have, and the pages for one question that are on both (tools/entries/) */
const twin = p => { if (!OPEN) return null; if (p === '') return URL; const q = /^quick\/(?:([a-z0-9-]+)\/)?$/.exec(p), E = q && require('../entries'); if (q) return !q[1] || (E.BY_ID[q[1]] || {}).on === 'both' ? URL + p : null; const m = /^(apps|free)\/([a-z0-9-]+)\/$/.exec(p); return m && (m[1] === 'apps' ? !INDIA.has(m[2]) && !LESS.includes(m[2]) : HUBS.BY_ID[m[2]] && TOPICS.some(t => t.id === m[2])) ? URL + p : null; };
/* the hreflang links of one of our pages: ours is the English page for India when the world site has the same page; that one is then the English page for everybody else */
const alternates = (p, langs, url) => { const t = twin(p); return (t ? [['en', t], ['en-IN', url('en')], ...langs.filter(l => l !== 'en').map(l => [l, url(l)]), ['x-default', t]] : [...langs.map(l => [l, url(l)]), ['x-default', url('en')]]).map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${u}">`); };
/* search words abroad for tools whose own words (meta.json) are about India: used on the second site and on world/ instead of them */
const TAGS = {
  'gst-calculator': 'vat calculator|sales tax calculator|add vat|remove vat|reverse sales tax|price before tax|price including tax|tax calculator|gst calculator australia new zealand canada|margin calculator|markup|selling price|quick invoice',
  'flashcards': 'flashcards|flash cards|flashcard maker|spaced repetition|leitner|memory|revision|vocabulary|quiz|match game|study|exam prep|countries and capitals|capital cities|csv|quizlet|anki',
  'holiday-planner': 'pto planner|vacation planner|annual leave planner|public holidays 2027|bank holidays 2027|federal holidays 2027|statutory holidays 2027|long weekends 2027|days off|time off|paid leave|year calendar 2027',
  'savings-growth': 'compound interest calculator|savings calculator|interest calculator|investment calculator|monthly deposit|apy|daily compounding|inflation|savings growth|future value',
  'electricity-bill-calculator': 'electricity cost calculator|energy cost calculator|kwh calculator|watts to kwh|appliance running cost|electric bill calculator|power bill|ev charging cost|how much electricity does it use',
  'land-area-converter': 'square footage calculator|acreage calculator|square feet calculator|sq ft to sq m|acres to hectares|lot size|room size|floor area|l-shape area|area converter|price per square foot',
  'omr-sheet-maker': 'bubble sheet|bubble sheet maker|bubble answer sheet|answer sheet template|multiple choice answer sheet|test answer sheet|printable answer sheet|answer key|student id',
  'rent-receipt-maker': 'rent receipt|rent receipt template|rental receipt|landlord receipt|tenant|proof of rent|late fee|security deposit receipt|printable rent receipt',
  'size-finder': 'ring size|ring sizer|ring size chart|shoe size|shoe size chart|shoe size converter|us to eu shoe size|uk shoe size|online ruler|actual size ruler|bangle size',
  'visiting-card-maker': 'business card|business card maker|business card template|printable business cards|qr code business card|vcard|contact card|avery 8371',
  'prompt-builder': 'ai prompt generator|prompt generator|prompt builder|chatgpt prompts|gemini prompts|claude prompts|prompt template|email prompt|resume prompt|write a better prompt',
  'ai-dictionary': 'ai glossary|ai terms|ai dictionary|ai vocabulary|ai definitions|ai terminology|machine learning terms|generative ai terms|what is an llm|ai flashcards|ai for beginners|ai buzzwords|llm meaning|what does llm mean|meaning of ai words',
  'cash-counter': 'cash drawer counter|cash register count|till count sheet|money counter|bill counter|coin counter|coin roll calculator|end of day cash count|cash up|opening float|bank deposit|petty cash|add up coins|coin rolls',
  'data-cleaning-lab': 'clean csv|data cleaning|remove duplicates|fix dates|phone number format|csv cleaner|trim spaces|messy data|spreadsheet|mailing list|decimal comma|data quality|phone number format|format phone numbers|same format',
  'emergency-card': 'emergency contact card|medical id card|wallet card|ice card|allergy card|emergency phone list|babysitter emergency sheet|school bag card|senior emergency card|lock screen medical info|blood type card|travel emergency card',
  'lesson-plan-maker': 'lesson plan|lesson plan template|5e lesson plan|weekly lesson plan|teacher planner|learning objectives|bloom\'s taxonomy|standards|printable|elementary|substitute teacher',
  'marks-report-card': 'report card|report card template|homeschool report card|progress report|grade book|letter grades|grading scale|report card comments|standards based grading|printable|teacher|class average',
  'phishing-spotter': 'scam quiz|phishing quiz|phishing test|scam or not|fake text message|phishing examples|scam awareness|online safety quiz|hi mum scam|parcel scam|fraud quiz|internet safety for seniors',
  'whatsapp-business-kit': 'whatsapp link generator|wa.me link|click to chat link|whatsapp link with message|chat button for website|payment reminder message|appointment reminder text|order confirmation message|message templates|link in bio|customer messages',
  'workplace-scam-drill': 'phishing quiz for employees|phishing training|security awareness training|cyber security quiz|phishing examples|ceo fraud|invoice fraud|business email compromise|gift card scam|team quiz|certificate|security posters',
};
/* the search words of a tool outside India: its own list, or the English ones of meta.json */
const tagsOf = a => (TAGS[a.slug] ? TAGS[a.slug].split('|') : (a.tags || []).filter(t => /^[\x20-\x7e]+$/.test(t)));
module.exports = { TAGS, tagsOf, twin, alternates, NAME, FULL, LINE, DIR, INDIA, DESC, CATS, T, URL, OPEN, LESS, TITLES, TOPICS, FAQ };
