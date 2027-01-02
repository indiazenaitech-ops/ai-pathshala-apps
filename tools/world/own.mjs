/* The talking start page of the second site (toolsforeveryone.ai): what is different there from our own home page. The page, its cards, menu and movement are the same files (ai/js, ai/app.css, tools/ai-page.html);
   each of them asks SITE (ai/js/own.js, null at apnipathshala.ai) where the two sites differ. tools/build_world_site.js writes this file there as ai/js/own.js, with the name, the address and the usual country.
   It also runs in Node, where the same texts are written into the page's HTML. Check: node tools/tests/_world_site.check.js --part start */
const KEPT = r => !!r && r.c !== 'IN' && /^[A-Z]{2}$/.test(r.c) && /^[A-Z]{3}$/.test(r.cur) && /^en-[A-Z]{2}$/.test(r.tag) && /^\d{1,4}$/.test(r.tel) && typeof r.n === 'string' && typeof r.s === 'string' && !!r.s && r.s.length < 6 && !/[<>&"\d]/.test(r.s);
/* kinds of English a browser can listen to */
const EARS = ['en-US', 'en-GB', 'en-AU', 'en-CA', 'en-NZ', 'en-IE', 'en-ZA', 'en-PH', 'en-NG', 'en-KE', 'en-GH', 'en-TZ', 'en-SG'];
/* one spelling for both kinds of English, so that "color" finds "colour" */
const SPELL = [[/\b(?:blank|empty|printable) (resumes?|cv)\b/g, '$1'], [/\b(resumes?|cv)( template)? (?:to print|to fill in|printable)$/, '$1$2'], [/\bcolor/g, 'colour'], [/\bfavorite/g, 'favourite'], [/\bgray/g, 'grey'], [/\bcenter/g, 'centre'], [/\b(organ|summar|real|recogn|minim|maxim|random)iz/g, '$1is'], [/\banalyz/g, 'analys'], [/\bjewelry\b/g, 'jewellery'], [/\btheater\b/g, 'theatre'], [/\bflier/g, 'flyer']];
/* what people abroad say when they want a tool, as in WAYS of ai/js/ways.js: "tool: a/b c/d -not with|..." */
const SAY = `
ai-around-us: speaker/alexa/siri/doorbell/vacuum/thermostat/gadget use/uses/using ai
ai-project-cycle: machine_learning/ai/ml project template/plan/steps/canvas/idea
attendance-calculator: absences/absence/absent/miss/skip how_many/can/allowed/percent -work/holiday
attendance-register: sign_in/roll_call/register sheet/students/class/take -bubble
bee-garden: minesweeper
brain-puzzles: brain teaser/teasers/game/games/training
bangle-sort: colour/water sort/sorting $gm/puzzle
call-break: card/spade/heart bid/trick/trump/partner/bots -magic/money/greeting/business/credit
certificate-maker: employee/student/player/teacher/award month/year/week/certificate -report/card
colouring-book: colour/colouring page/pages/online/in/sheet/sheets/book -palette/picker/code/hex/contrast/sort
csv-join-merge: match/compare/combine/join/merge list/lists/spreadsheet/spreadsheets/sheets/csv/excel two/files/2/together/by
data-cleaning-lab: duplicate row/rows/customer/customers/csv/spreadsheet remove/delete/clean/find|clean spreadsheet/csv/data/excel
decision-tree-builder: yes_no question/questions tree/chart
duty-roster: employee/staff/shift/work/team/rota/volunteer/volunteers schedule/rota/planner/roster/scheduler/schedule_maker -class/tournament/hours|rota
emergency-card: medical/emergency/ice/in_case_of_emergency/allergy card/contacts/contact/id/info/bracelet -invoice
emi-savings-calculator: mortgage/mortgages/amortization/amortisation/refinance/repayment/repayments|car/auto/student/home/house loan/payment/payments/finance -letter/photo
grade-calculator: !cgpa/gpa/sgpa/grade_point|degree class/classification -attendance/project
equation-solver: algebra solve*/calculator/equation/help/homework/problem
find-the-spy: spyfall/undercover/imposter/impostor
flowchart-maker: process/work_flow/workflow/org diagram/map/chart/steps
four-baskets: group/groups/grouping words/word/four/4 puzzle/game/four -team|connections game/type/like/puzzle
gift-draw: !white_elephant/kris_kringle/yankee_swap/gift_exchange/secret_santa|name_draw/draw_names
grocery-list: supermarket/groceries/shopping/food list/trip/app -price/prices/stall/truck/menu
gst-calculator: sales_tax/vat/tax calculator/add/remove/price/before/after/net/gross/including/excluding -income/invoice/mortgage/property
habit-tracker: 30_day/21_day/75_day/100_day/30_days challenge/streak/tracker
handwriting-practice-sheets: penmanship/cursive/tracing/letter_formation|name trace/tracing
health-calculators: body_fat/bmi/calorie/calories/tdee/bmr/ideal_weight/healthy_weight/overweight -app_for_dog
holiday-planner: pto/vacation/annual_leave/leave/days_off/time_off days/planner/plan/most/calendar/best/when -packing/pack/letter/email
id-card-maker: badge/badges/lanyard name/staff/employee/event/conference/$mk/visitor/volunteer
indian-board-games: nine_men/mancala/nine_mens|goats tigers
invitation-card-maker: party/birthday/wedding/shower/housewarming/barbecue/bbq/anniversary invite/invites/invitation/invitations
image-compressor: ^convert heic^|heic to/open/change/convert -pdf
invoice-maker: invoice/invoices -reminder/overdue/letter|receipt template/$mk/blank/customer/sale/cash -rent/scan
kitchen-measures: cooking/baking/recipe conversion/conversions/converter/convert/measurements/cups|cup/cups/tablespoon/tablespoons/teaspoon/teaspoons/stick grams/gram/ml/ounces/how_many/tablespoons
land-area-converter: square_feet/square_footage/acre/acres/hectare/hectares/sq_ft room/how_many/calculate/calculator/house/lot/convert/to/garden/in
ludo: parcheesi/parchisi/pachisi/sorry_game
medicine-chart: medication/medications/medicine/pill/pills/tablets/meds schedule/list/reminder/tracker/take/chart/log/track
memory-match: matching/match/concentration pair/pairs/card/cards/game -tile/csv/list
name-picker: pick/choose/draw/select winner/student/name/person/someone/volunteer -gift/santa/two_teams|raffle
name-place-animal-thing: scattergories|category/categories game/letter/letters|stop_the_bus
monthly-budget-planner: receipt/receipts/expenses add_up/adding_up/total/tally/sum/track/log -rent/scan/$mk/template/split/trip
neural-network-playground: perceptron/neural
noise-meter: decibel/decibels/noise/loud class/classroom/meter/room/kids/how
notice-circular-maker: memo/announcement/notice staff/$mk/write/parents/residents/letter/template/office/tenants/neighbours/neighbors/print -period
number-to-words: check/cheque write/writing/fill/written -grammar/split/spell/restaurant/list|super_bowl number/mean/roman|zero million/billion/trillion|number names -baby/list|1_to_100/1_to_20/1_to_10 words/names/spelling
omr-sheet-maker: scantron|bubble/answer sheet/sheets
packing-list: pack/packing/bring/take trip/vacation/holiday/list/camping/beach/travel/suitcase/cruise/weekend/hospital -days
party-games: heads_up|family/adult/adults/party/game game/games night/evening/dinner/family/party -office/team/sheet
passport-photo-sheet: visa/passport/green_card/2x2 photo/photos/picture/pictures -renew/expire
online-notepad: ^memo^|memo myself/quick/to_self|memo_pad/text_pad/post_it/post_its/sticky/scratch_paper|blank document/doc/note -scan*
pdf-to-excel: statement quickbooks/xero/sheets/ledger|statement/pdf transaction/transactions -page/pages
pdf-sign-fill: e_signature/esignature/e_sign/esign|signature/sign/initial document/contract/pdf/form/lease/agreement -$mk/sheet
period-calendar: ovulation/ovulate/fertile/fertility/menstrual/menstruation|period next/track/tracker/late/due/calendar/cycle
periodic-table: element/elements chemical/chemistry/symbol/atomic/table|atomic mass/number/weight
pen-paper-games: connect_four/connect_4/four_in_a_row/noughts_and_crosses/dots_and_boxes
photo-editor: $ph/screenshot annotat*/markup/mark_up/crooked/tilted/tilt/circular|^cropper^|image_cropper/photo_cropper/image_editor/picture_editor
plant-care: houseplant/houseplants/plant/plants water/watering/care/tracker/track/reminder/dying/fertilize
projectile-motion: ball/cannon/cannonball/throw/thrown fly/far/launch/angle/land -game/room
question-paper-maker: $mk test/exam/midterm/final_exam students/class/pupils/printable/paper/kids -typing/ab/study/schedule/ticket
quiz-maker: quiz/trivia printable/$mk/create/sections/my/pub -ai/phishing/scam/drill/cyber*/security
rangoli-blocks: woodoku/block_blast/blockudoku/tetris|block/blocks puzzle/fit/place/grid
rangoli-maker: symmetrical/symmetry/symmetric/kaleidoscope/mandala
ray-optics-lab: focal_length/refraction/convex/concave
read-aloud: article/book/text/email/story/page/paragraph read to_me/aloud/out_loud/loud -handwriting/time/write|read aloud/out_loud/to_me/loud
recommendation-lab: recommendation/recommendations/recommend work/works/movie/movies/system/netflix/engine/algorithm -letter
renewal-reminder: passport/insurance/subscription/subscriptions/licence/license/warranty/lease/contract/membership expire/expires/expiry/renew/renews/renewal/ends/end/runs_out -photo/letter/sign
rent-receipt-maker: rent receipt/receipts/paid/proof -split/letter
application-letter-writer: note landlord/neighbour/neighbor/teacher/boss|recommendation/reference/resignation/cover/complaint/formal/thank_you/apology letter/email|letter write/draft/landlord/boss/school/teacher/bank -handwriting/alphabet/sound/cursive/tracing/pdf/word/game/category
resume-builder: curriculum_vitae/resume/resumes/cv
same-wave: wavelength|think_alike/same_wavelength/mind_reading
sampling-lab: statistics/sampling simulator/simulation/distribution/demo
swp-retirement-income: 401k/ira/nest_egg/pension/pot/savings/saving/money last/withdraw*/withdrawal/drawdown/run_out/outlive -photo|retirement/retire calculator/withdraw*/withdrawal/income/drawdown/how_much/need|4%/4_percent rule
savings-growth: savings/investment/investments/401k/ira/nest_egg/college_fund grow/growth/calculator/interest/future/how_much -loan/last/withdraw*/withdrawal/retirement|retirement grow/growth/interest/future|retirement savings/fund/plan/pot/saving|month/monthly/week year/years become/grow*/have
score-sheet: scoreboard/scorekeeper/score_keeper/keep_score -cricket
secret-words: codenames/one_word_clue
sentiment-trainer: review/reviews/comment/comments/tweet/tweets positive/negative/happy/angry
shopping-calculator: price/cost/cheaper ounce/pound/lb/unit/litre/liter/oz/sheet/per/pack/packs -invoice/label/labels/tag|sale/discount/percent_off/off price/calculator/coupon -tax
smart-summarizer: shorten/shorter/condense/summarise/summary/tldr text/article/notes/email/paragraph/essay/this/of/long -url/link
solitaire: klondike/patience
split-bill: split airbnb/hotel/taxi/uber/cab/holiday/vacation/groceries/utilities/gas/petrol/house/apartment -pdf/video|who owes/owe money/me/us/whom/friend/friends -shop/customer/invoice|split check/tab/bill/rent/cheque/restaurant/dinner/expenses/cost/costs|tip/tips calculator/how_much/restaurant/leave/waiter
statistics-calculator: average/mean/median of/numbers/these/list -grade/speed/mileage/weight/gpa
stock-register: inventory/stock_list/stock_control -home/house/my_stuff|stock tracker/track/keep_track -market/share/price
sur-taal-trainer: ear/pitch/singing/vocal training/train/trainer/practice/practise/test/exercise/exercises|metronome
tailor-book: body/sewing/clothing/dress/clothes measurement/measurements
talk-and-fix: defuse/bomb/keep_talking|describe/describes/explains/tells/instructions fix/fixes/repair/builds/draws/other -letter/email
tambola-housie: bingo card/cards/caller/ticket/tickets/number/numbers/play/90/hall/online -team/office/meeting/human/icebreaker/people/ice/find_someone/zoom/call/remote
team-bingo: bingo zoom/remote/call/team/office/meeting/human/icebreaker/people/ice/find_someone/coworkers
team-race: buzzer/fastest/two_teams/team race/quiz/trivia/question/questions/answer -sheet
team-survival: moon/sea/island/desert/desert_island/stranded/lost/shipwreck/plane_crash/survival exercise/activity/ranking/team/landing/teams -letter
text-to-handwriting: handwriting/handwritten font/converter/generator/typed/typing/convert/look -practice/sheet/sheets
thumbnail-maker: video/youtube cover/thumbnail/thumbnails -letter/lesson|!video/youtube cover image/picture/photo/maker/art
time-calculator: hours/minutes/hours_and_minutes between/add/decimal/duration/from/calculator -work/worked/overtime/time_zone
timetable-maker: week/weekly/class/school/college/lesson/kids schedule/timetable/planner -shift/employee/staff/work/meal/study/exam/tournament/lesson_plan/bin
timezone-meeting-planner: best_time/what_time/good_time call/ring/phone/meet|time_difference/time_zone/time_zones/world_clock
todo-list: checklist -wedding/packing/travel/baby|task/tasks/chore/chores/errands list/today/track/my
trigonometry-lab: right_triangle/hypotenuse/sin/cos/unit_circle|triangle angle/angles/side/sides
truth-dare: dare/dares/never_have_i_ever
unit-converter: metric/imperial/fahrenheit/celsius
vedic-maths: mental/head math/maths/multiply/calculate trick/tricks/fast/quick/quickly/shortcut/shortcuts/in_my|multiply/multiplication trick/tricks/in_my_head/fast -table/tables/worksheet/practice
vehicle-log: mpg|business/work/car/tax miles/mileage track/log/record/deduction/tracker|mileage/fuel/gas_mileage log/track/tracker/calculator/book/record
letterhead-maker: letterhead/letterheads/headed_paper/headed_notepaper|company/business stationery|letter template logo
visiting-card-maker: business card/cards -game
voice-to-text: dictation/dictate/transcribe/transcription -spelling/test
wedding-planner: rsvp/rsvps|wedding guest/guests/budget/checklist/planner/list/plan/plus_one -invitation/invite
whiteboard: draw/drawing/sketch/write/doodle call/board/online/meeting/screen/together -number/name/names/gift/colour/code/pdf/game/letter/code_for
word-counter: reading/speaking time/how_long -zone/test|word/words/character/characters count/how_many/limit/counter/number_of -per_minute
word-puzzle-maker: crossword/vocabulary/word $mk/create/generator/puzzle/for_class/printable crossword/puzzle/search -hidden/find/play
work-hours: time_clock/timecard/time_card/timesheet/time_sheet/clock_in|overtime|hours worked/work track/this_week/log/my
workplace-scam-drill: employee/employees/staff/office/workplace/company/security_awareness phishing/scam/cyber*/security/training/awareness -month/certificate_of/schedule
math-practice: arithmetic/times_tables/multiplication/maths_facts/math_facts game/practice/drill/drills/fast/quick/quiz/games -sheet/worksheet/print/printable
logic-gates: logic circuit/gate/gates/diagram
sorting-visualizer: quicksort/mergesort/quick_sort/merge_sort/heap_sort/bubble_sort
alphabet-explorer: letters/letter/alphabet sounds/sound/learn/toddler/toddlers/preschool/kids -write/tracing/game/category|phonics
typing-tutor: words_per_minute/wpm
guitar-chords: chord/chords
mithai-match: match_3/match_three|candy/sweets/sweet match/matching/crush/swap/game
team-activities: ice_breaker/icebreaker/icebreakers/ice_breakers question/questions/meeting/zoom/team/work
probability-lab: chance/chances/odds/probability
kmeans-clustering: group/cluster points/customers/labels
printable-calendar-maker: calendar/calender/calander 2027/2028/printable/blank/monthly/month/year/yearly/$mk/template/print/photo/photos/wall/desk -period/prayer/ramadan/islamic/hijri
electricity-bill-calculator: electric/electricity/energy/power bill/cost/usage/use/consumption/estimate/run/running/appliance/heater/kettle -car/ev
`;

export function make({ name, url, usual }) {
  const here = typeof window !== 'undefined';
  const kept = () => { if (!here) return null; try { const r = JSON.parse(localStorage.getItem('edu.region')); return KEPT(r) ? r : null; } catch (e) { return null; } };
  const region = () => kept() || usual, tag = () => region().tag, R = () => (here ? window.EDU_REGION : null);
  /* the same rules as curOf() and money() in shared/edu.js */
  const curOf = r => r.s + (/[A-Za-z.]$/.test(r.s) && !/^(R|R\$)$/.test(r.s) ? '\u00a0' : '');
  const amount = (n, r) => { const d = r.d === undefined ? 2 : r.d, v = Math.round(n * 10 ** d) / 10 ** d; return curOf(r) + Math.abs(v).toLocaleString(r.tag, { minimumFractionDigits: Number.isInteger(v) ? 0 : d, maximumFractionDigits: d }); };
  const money = n => (n < 0 ? '-' : '') + amount(n, region());
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), day = d => d.toLocaleDateString(tag(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  /* what the money of the chosen country is called: "euros" */
  const spoken = () => { try { return new Intl.NumberFormat('en', { style: 'currency', currency: region().cur, currencyDisplay: 'name', maximumFractionDigits: 0 }).formatToParts(5).find(p => p.type === 'currency').value.replace(/^US /, ''); } catch (e) { return region().cur; } };
  const last = () => spoken().split(' ').pop().toLowerCase();
  if (here && !window.EDU) window.EDU = { own: { url }, get region() { return region(); } };

  return {
    name, url, tag, money,
    read: s => { s = s.toLowerCase(); for (const [a, b] of SPELL) s = s.replace(a, b); return s; },
    /* signs and words for money in a question; "pounds" stays a weight, except where people pay with it and a number of them is meant to be paid */
    cash(s, to) {
      s = String(s).replace(/(\d+)\s?(dollars?|euros?|pounds?|bucks)\s(?:and\s)?(\d\d)(?=\s*(?:cents?|pence|p)\b|\s*$|\s+(?:for|on|at|from|to)\b)(?:\s*(?:cents?|pence|p)\b)?/gi, '$1.$3 $2');        /* 8 dollars 50 */
      const w = last(), own = /^[a-z]{3,}$/.test(w) && !/^pounds?$/.test(w) ? '|' + esc(w.replace(/s$/, '')) + 's?' : '';
      return String(s).replace(new RegExp('[$€£¥₹₩₦₱₫₺₽₪]|(?:^|\\b)' + esc(region().s.trim()) + '(?=\\s?\\d)', 'g'), to).replace(new RegExp('\\b(?:dollars?|bucks|euros?|usd|eur|gbp|' + region().cur.toLowerCase() + own + ')\\b', 'gi'), to);
    },
    /* 3/4/2027: April or March, as the country writes it */
    mdy: () => { const p = new Intl.DateTimeFormat(tag(), { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(new Date(2027, 0, 25)).map(x => x.type); return p.indexOf('month') < p.indexOf('day') && p.indexOf('year') > p.indexOf('day'); },
    ear() { const t = tag(); if (EARS.includes(t) && kept()) return t; const l = here ? navigator.language || '' : ''; return EARS.includes(l) ? l : 'en-US'; },
    /* numbers and money the way a voice reads them: "€1.234,50" is "1234.50 euros" */
    aloud(text) {
      const f = new Intl.NumberFormat(tag()).formatToParts(12345678.9), g = (f.find(p => p.type === 'group') || {}).value || ',', d = (f.find(p => p.type === 'decimal') || {}).value || '.';
      const one = '\\d{1,3}(?:' + esc(g) + '\\d{2,3})+(?:' + esc(d) + '\\d+)?|\\d+(?:' + esc(d) + '\\d+)?', plain = n => n.split(g).join('').replace(d, '.');
      return text.replace(new RegExp(esc(region().s.trim()) + '\\s?(' + one + ')', 'g'), (m, n) => plain(n) + ' ' + spoken()).replace(new RegExp('(^|[^\\d.,])(' + one + ')(?![\\d])', 'g'), (m, a, n) => a + plain(n));
    },
    same: {},
    ways: '\n' + SAY,
    glyphs: ['A', 'b', '7', '&', 'G', '+', 'e', '?', 'R', '%', 'k', '3', 'S', '@', 'n', '='],
    thumb: id => '/shared/img/lessons/' + id + '.webp',
    /* where the assistant may lead besides the tools */
    pages: { about: 'about/', contact: 'about/', privacy: 'privacy/', terms: 'terms/' },
    english: 'This site speaks English only. What do you need to get done?',

    /* ---- the country: suggested from the clock of the device, kept only when somebody chooses ---- */
    offer() { const r = R(), g = r && r.guess(); if (!g || kept() || g.c === usual.c) return null; return { c: g.c, label: g.c === 'IN' ? 'I am in India' : 'Use ' + g.s.trim() + ' (' + g.n + ')' }; },
    choose(code) { const r = R(); if (!r) return ''; if (code === 'IN') { r.go('IN'); return ''; } return r.set(code) ? 'Saved. The tools now use ' + r.BY[code].n + ': ' + amount(1234.5, r.BY[code]) + '.' : 'This browser does not allow saving, so the choice cannot be kept.'; },
    fill(box) { const r = R(); if (!r) return; const g = r.guess(), k = kept(); r.fill(box, k ? k.c : g ? g.c : usual.c); },
    looks(code) {
      const r = R() && R().BY[code]; if (!r) return ''; if (code === 'IN') return 'India has a site of its own, with more tools and in 12 languages. The button takes you there.';
      return 'Amounts look like ' + amount(1234.5, r) + ', dates like ' + new Date().toLocaleDateString(r.tag, { day: 'numeric', month: 'long', year: 'numeric' }) + '. The choice stays on this device; we do not look up where you are.';
    },

    /* ---- the texts ---- */
    patch(en) {
      const tax = w => ({ tip: 'tip', gratuity: 'gratuity', tax: 'tax' })[w] || String(w || 'tax').toUpperCase();
      Object.assign(en.ui, {
        loc: 'Use this country', loc_wait: '', loc_no: '', langs_h: 'Your country', learn_p: 'Full lessons in plain language, free on the YouTube channel of AI Pathshala, the team behind this site.',
        course: 'Try AI with your own hands', course_p: 'Small labs that run in your browser: train a model, look inside a chatbot, find out how AI sees.', more_h: name, more_p: 'By AI Pathshala. The complete toolbox: {n} free tools for work, study, home and play. No sign-up, no ads. Your files stay on your device.',
        about: 'About and contact', terms: 'Terms', voice_note: 'Speech is turned into text by your browser, which may use its maker’s online service. Everything else happens on this device.', app_name: name + ' Assistant',
        page_desc: 'Say or type what you need and get the right free tool: PDF, photo, split a bill, loan, letters, games and more. No sign-up, no ads.'
      });
      en.faq = [
        ['What can I ask it?', 'Tell it the job in your own words, such as “split a bill” or “make my PDF smaller”, and it brings the right tool from {n}. It also works out percentages, tips, tax, loan payments and age, converts units, and finds video lessons on AI.'],
        ['Is this like ChatGPT?', 'No. It is a small helper that runs inside this page. It matches your words to our tools and lessons and does sums. It does not write essays or answer general questions.'],
        ['Which languages does it understand?', 'English. Some tools, such as the letter writer and the word games, also work with other languages.'],
        ['Does it cost anything?', 'No. The assistant and all the tools are free, with no sign-up and no ads.'],
        ['Is my voice recorded?', 'We never receive or keep your voice. Your browser turns speech into text, and some browsers, such as Chrome, use their maker’s online service for that. You can always type instead.'],
        ['Where do my files go?', 'Nowhere. The tools run in your browser, on your own device. Some fetch a free code library, a font or an AI model from the internet the first time; your files and texts are not sent.'],
        ['Do the tools know the tax and law of my country?', 'No. You type the tax rate yourself, and letters and papers are general examples. For anything legal, ask someone who knows the rules where you live.'],
        ['Who makes this?', 'The team of AI Pathshala, a free tool library from India in 12 languages. This is its edition for the rest of the world.']
      ];
      return Object.assign(en, {
        rupees: spoken(), try: ['Split a bill', '15% tip on 84', 'Make my PDF smaller', '5 miles in km', 'Surprise me'],
        empty: 'Tell me the job, for example: split a bill.', unknown: 'I do not have a tool for that yet. Tell me the job in a few words, like “split a bill” or “resize a photo”.',
        who: 'I am the assistant of ' + name + '. I run inside this page. I find the right free tool, do quick sums, and point you to a lesson.',
        can: () => 'Tell me a job and I will find the right tool. I also work out percentages, tips, tax, loan payments and age, and I can show you lessons on AI.', course: 'Here are the AI labs. Pick one and try it.',
        time: d => 'It is ' + d.toLocaleTimeString(tag(), { hour: 'numeric', minute: '2-digit' }) + '.', date: d => 'Today is ' + day(d) + '.',
        gstAdd: (r, a, x, t, g, w) => (/^(tip|gratuity)$/.test(w) ? 'A ' + r + '% ' + w : r + '% ' + tax(w)) + ' on ' + a + ' is ' + x + '. The total is ' + t + '.', gstOut: (r, a, b, x) => a + ' with ' + r + '% tax inside is ' + b + ' plus ' + x + ' tax.',
        emi: (p, r, n, e, i) => 'For ' + p + ' at ' + r + '% over ' + n + ' months, the monthly payment is ' + e + '. You pay ' + i + ' in interest.'
      });
    },
    /* the spoken answers (ai/js/facts/en.js): without India's holidays, helplines and land measures. `data`: ai/data/facts-en.json, already without them */
    facts(w, data) {
      const have = new Set(data.hol.map(x => x[0])), W = w.words;
      for (const k in W) if (/^h:/.test(k) || ['hol', 'fests', 'line', 'u:tola', 'u:cent', 'u:guntha'].includes(k) || (/^f:/.test(k) && !have.has(k.slice(2)))) delete W[k];
      W.rs = 'rs|money|bucks|dollar|dollars|euro|euros'; W['f:val'] = 'valentines day|valentine day|valentines|valentine'; W['f:hal'] = 'halloween'; W._ = W._.replace('|india|indian', ''); W['z:Asia/Kolkata'] = 'india|new delhi|delhi|mumbai|bangalore|bengaluru';
      /* the day before the month or after it, as the chosen country writes it */
      const mdy = this.mdy; for (const [k, a, b] of [['date', '{day}, {month} {d}, {y}', '{day}, {d} {month} {y}'], ['short', '{month} {d}, {y}', '{d} {month} {y}']]) Object.defineProperty(w.say, k, { get: () => (mdy() ? a : b), enumerable: true, configurable: true });
      w.say.help = 'You can ask: What day is it tomorrow? When is Easter? What is a 15% tip on 84? 5 kilometres in miles. The table of 7. You can also name a job, such as split a bill, and I tell you the tool for it. Say “repeat” to hear an answer again, “slower” or “faster” for my speed, and “close” to leave this mode.';
      return w;
    }
  };
}
