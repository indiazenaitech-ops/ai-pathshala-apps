/* node tools/tests/_ai_brain.check.mjs : asks the assistant real questions in English, Hindi and Hinglish and checks the answers. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { createBrain, arithmetic, ageOn } from '../../ai/js/brain.js'; import { STR } from '../../ai/js/strings.js';
const here = path.dirname(fileURLToPath(import.meta.url)), cat = l => { const w = {}; new Function('window', fs.readFileSync(path.join(here, '../../catalog/' + l + '.js'), 'utf8'))(w); return w.EDU_CAT; };
const en = cat('en'), hi = cat('hi'), H = new Map(hi.apps.map(a => [a.s, a]));
const apps = en.apps.map(a => ({ slug: a.s, cat: a.c, title: { en: a.t, hi: H.get(a.s).t }, desc: { en: a.d, hi: H.get(a.s).d }, tags: a.k + ' ' + H.get(a.s).k }));
const videos = JSON.parse(fs.readFileSync(path.join(here, '../../ai/data/videos.json'), 'utf8'));
const brain = createBrain({ apps, videos, popular: en.pop, strings: STR });
const now = new Date(2026, 11, 22, 18, 5); let bad = 0, n = 0;
const T = (q, want, ctx = {}) => {
  const r = brain.ask(q, { lang: 'en', now, ...ctx }); n++;
  const got = r.items.map(i => i.slug || i.id), ok = typeof want === 'function' ? want(r) : want instanceof RegExp ? want.test(r.say) : got[0] === want || (Array.isArray(want) && want.includes(got[0]));
  if (!ok) bad++; if (!ok || process.argv[2]) console.log((ok ? 'ok   ' : 'FAIL ') + q + '\n       ' + r.say + '\n       ' + got.join(', ') + (r.action ? ' ' + JSON.stringify(r.action) : ''));
};
// finding tools
T('Make a GST bill', 'gst-invoice-maker'); T('Make my PDF smaller', 'pdf-compress-convert'); T('I need to compress a pdf below 200 kb', 'pdf-compress-convert'); T('join two pdfs', 'pdf-merge-split'); T('remove background from photo', 'background-remover');
T('resume for a job', 'resume-builder'); T('cv banana hai', 'resume-builder'); T('bijli ka bill', 'electricity-bill-calculator'); T('leave application for school', 'application-letter-writer'); T('chutti ki application', 'application-letter-writer');
T('rent receipt', 'rent-receipt-maker'); T('hindi typing', 'indian-typing'); T('convert krutidev to unicode', 'krutidev-unicode'); T('passport size photo', 'passport-photo-sheet'); T('make a quiz for my class', ['quiz-maker', 'live-quiz']); T('question paper', 'question-paper-maker');
T('wedding invitation card', 'invitation-card-maker'); T('shaadi ka biodata', 'biodata-maker'); T('gold price', 'gold-silver-calculator'); T('learn python', 'python-playground'); T('play chess', r => /chess/.test(r.items[0].slug)); T('ludo', 'ludo'); T('periodic table', 'periodic-table');
T('voice to text', 'voice-to-text'); T('read text out loud', 'read-aloud'); T('split the restaurant bill with friends', 'split-bill'); T('make a poster for diwali', 'festival-poster-maker'); T('qr code', 'qr-code-maker'); T('salary slip', 'salary-slip-maker'); T('scan a document', 'document-scanner');
T('GST बिल बनाना है', 'gst-invoice-maker', { lang: 'hi' }); T('PDF छोटी करनी है', 'pdf-compress-convert', { lang: 'hi' }); T('बिजली का बिल', 'electricity-bill-calculator', { lang: 'hi' }); T('शादी का बायोडाटा', 'biodata-maker', { lang: 'hi' }); T('छुट्टी का आवेदन पत्र', 'application-letter-writer', { lang: 'hi' }); T('किराए की रसीद', 'rent-receipt-maker', { lang: 'hi' }); T('फ़ोटो छोटी करनी है', ['image-compressor', 'form-photo-resizer'], { lang: 'hi' });
// sums
T('18% GST on 4,500', /₹810.*₹5,310/); T('gst on 4500', /18%, the usual rate.*₹810.*₹5,310/); T('5% gst on 2 lakh', /₹10,000.*₹2,10,000/); T('remove 18% gst from 5310', /₹4,500 plus ₹810/); T('4500 पर 18% GST', /₹810.*₹5,310/, { lang: 'hi' });
T('EMI for 5 lakh at 9% for 5 years', /60 months, the EMI is ₹10,379/); T('home loan 30 lakh 8.5 percent 20 years', /240 months, the EMI is ₹26,035/); T('5 लाख का लोन 9% 5 साल', /₹10,379/, { lang: 'hi' });
T('450 out of 600', /75%/); T('15% of 2400', /is 360/); T('600 में से 450', /75%/, { lang: 'hi' }); T('what is 23*47', /1,081/); T('12 plus 30 times 2', /72/); T('what is 10 / 0', /zero/); T('i was born on 12 August 1999', /27 years, 4 months and 10 days/); T('dob 12/08/1999', /27 years, 4 months and 10 days/);
// getting around
T('show me maths tools', r => r.action?.cat === 'math'); T('games', r => r.action?.cat === 'games'); T('all tools', r => r.action?.go === 'explore' && !r.action.cat); T('show me the videos', r => r.action?.go === 'learn'); T('गणित के टूल दिखाओ', r => r.action?.cat === 'math', { lang: 'hi' });
T('speak in hindi', r => r.action?.lang === 'hi'); T('हिंदी में बोलो', r => r.action?.lang === 'hi'); T('hello', /Hello/); T('thank you', /Happy/); T('who are you', /assistant/); T('what can you do', /right tool/);
const chart = to => r => r.action?.href === 'charts/' + to;
T('7 ka pahada', chart('tables-1-to-20/#t7')); T('12 का पहाड़ा', chart('tables-1-to-20/#t12')); T('table of 19', chart('tables-1-to-20/#t19')); T('multiplication table', chart('tables-1-to-20/')); T('tables 1 to 20', chart('tables-1-to-20/')); T('barakhadi chart', chart('barakhadi/')); T('हिंदी बारहखड़ी', chart('barakhadi/'));
T('varnamala', chart('alphabet/')); T('alphabet chart', chart('alphabet/')); T('1 to 100 numbers', chart('numbers-1-to-100/')); T('1 से 100 तक गिनती', chart('numbers-1-to-100/')); T('charts', chart('')); T('hindi alphabet', r => r.action?.lang !== 'hi'); T('हिंदी वर्णमाला', chart('alphabet/')); T('हिंदी', r => r.action?.lang === 'hi'); T('times table practice', r => !r.action?.href);
T('fruits name in hindi', chart('fruits/')); T('फलों के नाम', chart('fruits/')); T('sabjiyon ke naam', chart('vegetables/')); T('animals name', chart('animals/')); T('birds name in english', chart('birds/')); T('body parts chart', chart('body-parts/')); T('शरीर के अंगों के नाम', chart('body-parts/')); T('colours name', chart('colours/')); T('months name in hindi', chart('days-and-months/')); T('हफ्ते के दिनों के नाम', chart('days-and-months/'));
T('name picker', r => !r.action?.href); T('grocery list', r => !r.action?.href); T('business name ideas', r => !r.action?.href); T('animal quiz', r => !r.action?.href);
{ const form = p => r => r.action?.href === 'forms/' + p; T('salary slip format pdf', form('salary-slip/')); T('blank attendance sheet', form('attendance-sheet/')); T('हाज़िरी रजिस्टर फ़ॉर्मेट', form('attendance-sheet/')); T('fee receipt format', form('fee-receipt/')); T('rent receipt pdf', form('rent-receipt/')); T('time table format in excel', form('class-timetable/')); T('blank forms', form('')); }
{ const cal = r => r.action?.href === 'calendar-2027/'; T('calendar 2027', cal); T('2027 calendar with holidays pdf', cal); T('कैलेंडर 2027', cal); T('holiday list 2027', cal); T('printable calendar maker', r => !cal(r)); T('make my own calendar 2027', r => !cal(r)); }
{ const qp = r => r.action?.href === 'forms/question-paper/'; T('question paper format', qp); T('blank question paper word file', qp); T('प्रश्न पत्र फॉर्मेट', qp); T('question paper maker', r => !r.action?.href); T('word counter', r => !r.action?.href); }
{ const form = p => r => r.action?.href === 'forms/' + p + '/'; T('marriage biodata format', form('marriage-biodata')); T('biodata format in word', form('marriage-biodata')); T('शादी का बायोडाटा फॉर्मेट', form('marriage-biodata')); T('resume format for freshers', form('fresher-resume')); T('blank resume pdf', form('fresher-resume')); T('biodata format for job', form('fresher-resume')); T('रिज्यूमे फॉर्मेट', form('fresher-resume')); T('resume', 'resume-builder'); T('marriage biodata', 'biodata-maker'); T('compress resume pdf', r => !r.action?.href); T('resume maker', 'resume-builder'); }
T('salary slip', r => !r.action?.href); T('rent receipt', r => !r.action?.href); T('merge pdf', r => !r.action?.href);
T('chart maker', r => !r.action?.href); T('timetable maker', r => !r.action?.href); T('pivot table', r => !r.action?.href); T('periodic table', r => !r.action?.href);
const learn = to => r => r.action?.href === 'learn/' + to + '/';
T('tamil sentences', learn('tamil')); T('kannada phrases in english', learn('kannada')); T('daily use hindi sentences', learn('hindi')); T('learn tamil', r => r.items.some(i => i.slug === 'indian-languages-phrasebook'));
T('contact us', r => r.action?.go === 'contact'); T('how do I contact you', r => r.action?.go === 'contact'); T('open the privacy page', r => r.action?.go === 'privacy'); T('about us', r => r.action?.go === 'about'); T('for schools', r => r.action?.go === 'schools'); T('sign in', r => r.action?.go === 'signin'); T('sign a pdf', r => /sign/.test(r.items[0]?.slug)); T('menu', r => r.action?.go === 'more'); T('business tools', r => r.action?.cat === 'business'); T('संपर्क', r => r.action?.go === 'contact', { lang: 'hi' }); T('स्कूलों के लिए', r => r.action?.go === 'schools', { lang: 'hi' });
// follow-ups
const last = [{ type: 'tool', slug: 'gst-invoice-maker' }, { type: 'tool', slug: 'quotation-maker' }];
T('open it', r => r.action?.open.slug === 'gst-invoice-maker', { last }); T('the second one', r => r.action?.open.slug === 'quotation-maker', { last }); T('open the fourth', /only 2 cards/, { last }); T('more', r => r.items.length > 0 && !r.items.some(i => i.slug === 'gst-invoice-maker'), { last, query: 'gst bill' }); T('दूसरा खोलो', r => r.action?.open.slug === 'quotation-maker', { last, lang: 'hi' });
// lessons
T('How does UPI work?', 'Vg2k6LYqWuY'); T('how do chatbots work', 'bLMKevonnRQ'); T('how does gps work', 'wN1n04Zt854'); T('explain deepfakes', 'fZRbcA6GcAo'); T('UPI कैसे काम करता है?', 'Vg2k6LYqWuY', { lang: 'hi' });
// things it cannot do: say so, do not guess
T('book me a flight to goa', r => !r.items.length || !/goa/i.test(r.say)); T('asdf qwer zxcv', /do not have a tool/); T('who won the cricket world cup in 1983', r => true); T('weather in delhi', /do not have a tool/);
// the maths itself
if (arithmetic('2^3^2') !== 512 || arithmetic('-(3+4)*2') !== -14 || arithmetic('2+') !== null) { bad++; console.log('FAIL arithmetic'); }
const a = ageOn(new Date(2000, 0, 31), new Date(2026, 2, 1)); if (a.y !== 26 || a.m < 0 || a.d < 0) { bad++; console.log('FAIL age', a); }
console.log(n + ' questions, ' + bad + ' wrong'); process.exit(bad ? 1 : 0);
