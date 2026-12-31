/* Calendar 2027 (/calendar-2027/): months, holidays and texts in 12 languages.
 * Dates and names of the holidays: apps/holiday-planner (Central Government list for 2027, DoPT order of 16 July 2026: 17 gazetted, 32 restricted);
 * names of months and days: tools/chart-words.js. Pages: tools/build_calendar.js. PDFs and pictures: node tools/calendar_pdf.js. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), W = require('./chart-words');
const YEAR = 2027, DIR = `calendar-${YEAR}/`;
const load = f => { const w = {}; new Function('window', 'globalThis', fs.readFileSync(path.join(ROOT, f), 'utf8'))(w, w); return w; };
const H = load('apps/holiday-planner/engine.js').HOLI, HS = load('apps/holiday-planner/strings.js').APP_STRINGS;
if (H.YEAR !== YEAR) throw new Error('holiday-planner is for ' + H.YEAR);
/* name (also on the home page), title, description, line under the title, whole year / month sheets, holiday list */
const T = {
  en: { name: 'Calendar 2027', title: 'Calendar 2027 with Holidays (India): Free PDF to Print', desc: 'Calendar 2027 for India with all government holidays and festivals: the whole year on one A4 page and 12 big month sheets. Free PDF, no sign-up.', intro: 'All 12 months with government holidays and festivals. Print the year on one page, or one sheet for each month.', year: 'Whole year on one page', months: '12 month sheets', hol: 'Government holidays 2027' },
  hi: { name: 'कैलेंडर 2027', title: 'कैलेंडर 2027 छुट्टियों के साथ: हिंदी में मुफ़्त PDF', desc: 'कैलेंडर 2027 हिंदी में, सभी सरकारी छुट्टियों और त्योहारों के साथ: पूरा साल एक A4 पेज पर और 12 बड़े महीने के पेज। मुफ़्त PDF, साइन-अप नहीं।', intro: 'सभी 12 महीने, सरकारी छुट्टियों और त्योहारों के साथ। पूरा साल एक पेज पर छापिए, या हर महीने का अलग पेज।', year: 'पूरा साल एक पेज पर', months: '12 महीनों के पेज', hol: 'सरकारी छुट्टियाँ 2027' },
  bn: { name: 'ক্যালেন্ডার 2027', title: 'ক্যালেন্ডার 2027 ছুটির তালিকা সহ: বাংলায় ফ্রি PDF', desc: 'ক্যালেন্ডার 2027 বাংলায়, সব সরকারি ছুটি ও উৎসব সহ: এক A4 পাতায় পুরো বছর আর 12টি বড় মাসের পাতা। বিনামূল্যে PDF, সাইন-আপ লাগে না।', intro: 'সব 12 মাস, সরকারি ছুটি ও উৎসব সহ। পুরো বছর এক পাতায় ছাপুন, বা প্রতি মাসের আলাদা পাতা।', year: 'এক পাতায় পুরো বছর', months: '12 মাসের পাতা', hol: 'সরকারি ছুটি 2027' },
  mr: { name: 'कॅलेंडर 2027', title: 'कॅलेंडर 2027 सुट्ट्यांसह: मराठीत मोफत PDF', desc: 'कॅलेंडर 2027 मराठीत, सर्व सरकारी सुट्ट्या आणि सणांसह: पूर्ण वर्ष एका A4 पानावर आणि 12 मोठी महिन्यांची पाने. मोफत PDF, साइन-अप नाही.', intro: 'सर्व 12 महिने, सरकारी सुट्ट्या आणि सणांसह. पूर्ण वर्ष एका पानावर छापा, किंवा प्रत्येक महिन्याचे वेगळे पान.', year: 'पूर्ण वर्ष एका पानावर', months: '12 महिन्यांची पाने', hol: 'सरकारी सुट्ट्या 2027' },
  gu: { name: 'કૅલેન્ડર 2027', title: 'કૅલેન્ડર 2027 રજાઓ સાથે: ગુજરાતીમાં મફત PDF', desc: 'કૅલેન્ડર 2027 ગુજરાતીમાં, બધી સરકારી રજાઓ અને તહેવારો સાથે: આખું વર્ષ એક A4 પાના પર અને 12 મોટાં મહિનાનાં પાનાં. મફત PDF, સાઇન-અપ નહીં.', intro: 'બધા 12 મહિના, સરકારી રજાઓ અને તહેવારો સાથે. આખું વર્ષ એક પાના પર છાપો, અથવા દરેક મહિનાનું અલગ પાનું.', year: 'આખું વર્ષ એક પાના પર', months: '12 મહિનાનાં પાનાં', hol: 'સરકારી રજાઓ 2027' },
  pa: { name: 'ਕੈਲੰਡਰ 2027', title: 'ਕੈਲੰਡਰ 2027 ਛੁੱਟੀਆਂ ਸਮੇਤ: ਪੰਜਾਬੀ ਵਿੱਚ ਮੁਫ਼ਤ PDF', desc: 'ਕੈਲੰਡਰ 2027 ਪੰਜਾਬੀ ਵਿੱਚ, ਸਾਰੀਆਂ ਸਰਕਾਰੀ ਛੁੱਟੀਆਂ ਅਤੇ ਤਿਉਹਾਰਾਂ ਸਮੇਤ: ਪੂਰਾ ਸਾਲ ਇੱਕ A4 ਪੰਨੇ ਉੱਤੇ ਅਤੇ 12 ਵੱਡੇ ਮਹੀਨੇ ਦੇ ਪੰਨੇ। ਮੁਫ਼ਤ PDF, ਸਾਈਨ-ਅੱਪ ਨਹੀਂ।', intro: 'ਸਾਰੇ 12 ਮਹੀਨੇ, ਸਰਕਾਰੀ ਛੁੱਟੀਆਂ ਅਤੇ ਤਿਉਹਾਰਾਂ ਸਮੇਤ। ਪੂਰਾ ਸਾਲ ਇੱਕ ਪੰਨੇ ਉੱਤੇ ਛਾਪੋ, ਜਾਂ ਹਰ ਮਹੀਨੇ ਦਾ ਵੱਖਰਾ ਪੰਨਾ।', year: 'ਪੂਰਾ ਸਾਲ ਇੱਕ ਪੰਨੇ ਉੱਤੇ', months: '12 ਮਹੀਨਿਆਂ ਦੇ ਪੰਨੇ', hol: 'ਸਰਕਾਰੀ ਛੁੱਟੀਆਂ 2027' },
  or: { name: 'କ୍ୟାଲେଣ୍ଡର 2027', title: 'କ୍ୟାଲେଣ୍ଡର 2027 ଛୁଟି ସହ: ଓଡ଼ିଆରେ ମାଗଣା PDF', desc: 'କ୍ୟାଲେଣ୍ଡର 2027 ଓଡ଼ିଆରେ, ସବୁ ସରକାରୀ ଛୁଟି ଓ ପର୍ବ ସହ: ଗୋଟିଏ A4 ପୃଷ୍ଠାରେ ପୂରା ବର୍ଷ ଓ 12ଟି ବଡ଼ ମାସର ପୃଷ୍ଠା। ମାଗଣା PDF, ସାଇନ୍-ଅପ୍ ନାହିଁ।', intro: 'ସବୁ 12 ମାସ, ସରକାରୀ ଛୁଟି ଓ ପର୍ବ ସହ। ପୂରା ବର୍ଷ ଗୋଟିଏ ପୃଷ୍ଠାରେ ଛାପନ୍ତୁ, କିମ୍ବା ପ୍ରତି ମାସର ଅଲଗା ପୃଷ୍ଠା।', year: 'ଗୋଟିଏ ପୃଷ୍ଠାରେ ପୂରା ବର୍ଷ', months: '12 ମାସର ପୃଷ୍ଠା', hol: 'ସରକାରୀ ଛୁଟି 2027' },
  ta: { name: 'காலண்டர் 2027', title: 'காலண்டர் 2027 விடுமுறைகளுடன்: தமிழில் இலவச PDF', desc: 'காலண்டர் 2027 தமிழில், அரசு விடுமுறைகள், பண்டிகைகளுடன்: முழு ஆண்டும் ஒரே A4 பக்கத்தில், 12 பெரிய மாதப் பக்கங்கள். இலவச PDF, பதிவு தேவையில்லை.', intro: '12 மாதங்களும், அரசு விடுமுறைகள், பண்டிகைகளுடன். முழு ஆண்டையும் ஒரே பக்கத்தில் அச்சிடுங்கள், அல்லது ஒவ்வொரு மாதத்துக்கும் ஒரு பக்கம்.', year: 'முழு ஆண்டும் ஒரே பக்கத்தில்', months: '12 மாதப் பக்கங்கள்', hol: 'அரசு விடுமுறைகள் 2027' },
  te: { name: 'క్యాలెండర్ 2027', title: 'క్యాలెండర్ 2027 సెలవులతో: తెలుగులో ఉచిత PDF', desc: 'క్యాలెండర్ 2027 తెలుగులో, ప్రభుత్వ సెలవులు, పండుగలతో: సంవత్సరం మొత్తం ఒకే A4 పేజీలో, 12 పెద్ద నెల పేజీలు. ఉచిత PDF, సైన్-అప్ లేదు.', intro: 'మొత్తం 12 నెలలు, ప్రభుత్వ సెలవులు, పండుగలతో. సంవత్సరం మొత్తం ఒకే పేజీలో ప్రింట్ చేయండి, లేదా ప్రతి నెలకు ఒక పేజీ.', year: 'సంవత్సరం మొత్తం ఒకే పేజీలో', months: '12 నెలల పేజీలు', hol: 'ప్రభుత్వ సెలవులు 2027' },
  kn: { name: 'ಕ್ಯಾಲೆಂಡರ್ 2027', title: 'ಕ್ಯಾಲೆಂಡರ್ 2027 ರಜೆಗಳೊಂದಿಗೆ: ಕನ್ನಡದಲ್ಲಿ ಉಚಿತ PDF', desc: 'ಕ್ಯಾಲೆಂಡರ್ 2027 ಕನ್ನಡದಲ್ಲಿ, ಸರ್ಕಾರಿ ರಜೆಗಳು ಮತ್ತು ಹಬ್ಬಗಳೊಂದಿಗೆ: ಇಡೀ ವರ್ಷ ಒಂದೇ A4 ಪುಟದಲ್ಲಿ, 12 ದೊಡ್ಡ ತಿಂಗಳ ಪುಟಗಳು. ಉಚಿತ PDF, ಸೈನ್-ಅಪ್ ಬೇಡ.', intro: 'ಎಲ್ಲಾ 12 ತಿಂಗಳು, ಸರ್ಕಾರಿ ರಜೆಗಳು ಮತ್ತು ಹಬ್ಬಗಳೊಂದಿಗೆ. ಇಡೀ ವರ್ಷವನ್ನು ಒಂದೇ ಪುಟದಲ್ಲಿ ಪ್ರಿಂಟ್ ಮಾಡಿ, ಅಥವಾ ಪ್ರತಿ ತಿಂಗಳಿಗೆ ಒಂದು ಪುಟ.', year: 'ಇಡೀ ವರ್ಷ ಒಂದೇ ಪುಟದಲ್ಲಿ', months: '12 ತಿಂಗಳ ಪುಟಗಳು', hol: 'ಸರ್ಕಾರಿ ರಜೆಗಳು 2027' },
  ml: { name: 'കലണ്ടർ 2027', title: 'കലണ്ടർ 2027 അവധികളോടെ: മലയാളത്തിൽ സൗജന്യ PDF', desc: 'കലണ്ടർ 2027 മലയാളത്തിൽ, സർക്കാർ അവധികളും ഉത്സവങ്ങളും സഹിതം: വർഷം മുഴുവൻ ഒരു A4 പേജിൽ, 12 വലിയ മാസ പേജുകൾ. സൗജന്യ PDF, സൈൻ-അപ്പ് വേണ്ട.', intro: 'എല്ലാ 12 മാസവും, സർക്കാർ അവധികളും ഉത്സവങ്ങളും സഹിതം. വർഷം മുഴുവൻ ഒരു പേജിൽ പ്രിന്റ് ചെയ്യൂ, അല്ലെങ്കിൽ ഓരോ മാസത്തിനും ഒരു പേജ്.', year: 'വർഷം മുഴുവൻ ഒരു പേജിൽ', months: '12 മാസ പേജുകൾ', hol: 'സർക്കാർ അവധികൾ 2027' },
  ur: { name: 'کیلنڈر 2027', title: 'کیلنڈر 2027 چھٹیوں کے ساتھ: اردو میں مفت PDF', desc: 'کیلنڈر 2027 اردو میں، تمام سرکاری چھٹیوں اور تہواروں کے ساتھ: پورا سال ایک A4 صفحے پر اور 12 بڑے مہینے کے صفحے۔ مفت PDF، سائن اپ نہیں۔', intro: 'تمام 12 مہینے، سرکاری چھٹیوں اور تہواروں کے ساتھ۔ پورا سال ایک صفحے پر چھاپیں، یا ہر مہینے کا الگ صفحہ۔', year: 'پورا سال ایک صفحے پر', months: '12 مہینوں کے صفحے', hol: 'سرکاری چھٹیاں 2027' }
};
const LANGS = Object.keys(T), APPS = ['holiday-planner', 'tithi-panchang', 'printable-calendar-maker', 'festival-poster-maker', 'age-date-calculator'];
const ON_HUBS = ['for-students', 'for-teachers', 'for-home', 'for-office', 'for-shops', 'printables', 'planners', 'everyday-tools', 'all-tools'];
const pathOf = l => (l === 'en' ? '' : l + '/') + DIR;

/* everything one language needs: days Sunday first; months with weeks of days (0 = not in this month); holidays by day and as a list */
function data(l) {
  const g = W.words('days-and-months', l, ['', '', '']), mon = g[0].items.map(x => x.w), days = [mon[6], ...mon.slice(0, 6)], names = HS[l].names.split('|');
  if (names.length !== H.LIST.length) throw new Error(l + ': holiday names');
  const list = H.LIST.map((x, i) => ({ id: x.id, d: x.d, day: H.dom(x.d), m: H.month(x.d), wd: days[H.dow(x.d)], name: names[i], g: x.g, moon: x.moon })).sort((a, b) => a.d - b.d || b.g - a.g);
  const months = g[1].items.map((x, m) => {
    const first = new Date(Date.UTC(YEAR, m, 1)).getUTCDay(), n = new Date(Date.UTC(YEAR, m + 1, 0)).getUTCDate(), cells = Array(first).fill(0).concat(Array.from({ length: n }, (_, i) => i + 1));
    while (cells.length % 7) cells.push(0);
    return { m, name: x.w, title: `${x.w} ${YEAR}`, weeks: Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7)), hol: list.filter(h => h.m === m) };
  });
  return { days, months, list, S: HS[l], T: T[l] };
}
/* short names of the days for small tables: the tool's own list (Sunday first) */
const short = l => HS[l].wd_min ? HS[l].wd_min.split(',') : load('apps/attendance-register/strings.js').APP_STRINGS[l].wd_min.split(',');
module.exports = { YEAR, DIR, T, LANGS, APPS, ON_HUBS, pathOf, data, short };
