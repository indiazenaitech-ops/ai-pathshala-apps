/* Ready A4 sheets (PDF) at the top of a guide: people search for the sheet itself ("বাচ্চাদের হাতের লেখার খাতা pdf"), not for
 * a tool that makes it. SETS says which sheets a guide offers; T has the words in 12 languages.
 * The PDFs and their preview pictures are printed from the site's own apps by  node guides/_build/files_pdf.js  */
'use strict';
const LANGS = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'];
const OWN = { hi: 'deva_hi', mr: 'deva_mr', bn: 'beng', gu: 'gujr', pa: 'guru', or: 'orya', ta: 'taml', te: 'telu', kn: 'knda', ml: 'mlym', ur: 'arab' };

const SCRIPT = { hi: 'hindi', mr: 'marathi', bn: 'bengali', gu: 'gujarati', pa: 'punjabi', or: 'odia', ta: 'tamil', te: 'telugu', kn: 'kannada', ml: 'malayalam', ur: 'urdu' };

/* 16 short words without joined letters, from the word lists of the charts (tools/chart-words.js); the language's own numerals where schools teach them */
const WORDS = { en: 'cat dog hen cow fox pig bus sun cup bag pen hat bed box jar fan', hi: 'आम सेब केला अनार मोर गाय शेर बाघ हाथी ऊँट कान नाक हाथ पैर आलू मटर', bn: 'আম জাম কলা লিচু কাক বক গরু বাঘ হাতি সাপ কান নাক হাত পা আলু আতা',
  mr: 'आंबा केळे पेरू फणस मोर बदक गाय वाघ ससा साप कान नाक हात पाय कोबी मका', gu: 'કેરી દાડમ ફણસ મોર પોપટ બતક ગાય વાઘ હાથી સાપ કાન નાક હાથ પગ કોબી મકાઈ', pa: 'ਅੰਬ ਕੇਲਾ ਸੇਬ ਅਨਾਰ ਮੋਰ ਤੋਤਾ ਕਾਂ ਗਾਂ ਸ਼ੇਰ ਬਾਘ ਹਾਥੀ ਭੇਡ ਕੰਨ ਪੈਰ ਆਲੂ ਮਟਰ',
  or: 'କଦଳୀ ସେଓ ପଣସ ଆତ କାଉ ବଗ ପେଚା ଶୁଆ ଗାଈ ବାଘ ହାତୀ ସାପ କାନ ନାକ ହାତ ଆଳୁ', ta: 'பசு ஆடு நாய் பூனை யானை புலி நரி முயல் எலி ஆமை மயில் கிளி தலை காது கை கால்', te: 'ఆవు మేక పులి కోతి పాము జింక జామ కాకి కోడి బాతు హంస తల మెడ చెవి వేలు కాలు',
  kn: 'ಹಸು ಕುರಿ ನಾಯಿ ಆನೆ ಹುಲಿ ನರಿ ಮೊಲ ಇಲಿ ಹಾವು ಆಮೆ ಸೇಬು ಗಿಳಿ ಕಾಗೆ ತಲೆ ಕಿವಿ ಕೈ', ml: 'പശു ആട് നായ ആന കടുവ കരടി എലി ആമ മുതല മയിൽ ചെറി തല മുടി ചെവി കൈ ചീര', ur: 'آم سیب کیلا انار مور طوطا کوا گائے شیر بکری کان ناک ہاتھ پیٹ آلو مٹر' };
const DIGITS = { hi: '०१२३४५६७८९', mr: '०१२३४५६७८९', bn: '০১২৩৪৫৬৭৮৯', gu: '૦૧૨૩૪૫૬૭૮૯', pa: '੦੧੨੩੪੫੬੭੮੯', or: '୦୧୨୩୪୫୬୭୮୯', te: '౦౧౨౩౪౫౬౭౮౯', kn: '೦೧೨೩೪೫೬೭೮೯', ur: '۰۱۲۳۴۵۶۷۸۹' };
const column = s => s.split(' ').join('\n'), oneToTen = l => [...DIGITS[l]].slice(1).concat(DIGITS[l][1] + DIGITS[l][0]).join('\n');

/* guide id -> { app, files(L) }; a file: id (its name in T), name (of the PDF, says what is inside), lang + state (how the app
   prints it). Sheets that are the same for everyone (A to Z, numbers) are shared by all languages. */
const SETS = {
  hw: {
    app: 'handwriting-practice-sheets',
    files: L => {
      const o = L === 'en' ? 'hi' : L, own = { id: 'alphabet', name: `handwriting-${SCRIPT[o]}-alphabet`, lang: o, state: { script: OWN[o] } };
      const abc = [['abc-capital', 'handwriting-english-capital-letters', 'en_caps'], ['abc-small', 'handwriting-english-small-letters', 'en_small'], ['numbers', 'handwriting-numbers-0-to-9', 'nums']]
        .map(([id, name, script]) => ({ id, name, lang: 'en', state: { script } }));
      const sheet = (id, l, name, state) => ({ id, name: `handwriting-${name}`, lang: l, state: Object.assign({ title: T.hw[l].n[id] }, state) }), typed = text => ({ script: 'custom', custom: text });
      const words = sheet('words', o, SCRIPT[o] + '-first-words', Object.assign(typed(column(WORDS[o])), { size: ['or', 'ta', 'te', 'kn', 'ml'].includes(o) ? 'm' : 'l' }));
      const more = [sheet('en-words', 'en', 'english-first-words', Object.assign(typed(column(WORDS.en)), { size: 'l' })), sheet('four', 'en', 'english-four-line-page', typed(''))];
      if (L === 'en') return [abc[0], sheet('abc-big', 'en', 'english-capital-letters-big', { script: 'en_caps', size: 'xl' }), ...abc.slice(1), ...more, own, words];
      return [own, sheet('big', L, SCRIPT[L] + '-letters-big', { script: OWN[L], size: 'xl' }), words, ...(DIGITS[L] ? [sheet('digits', L, SCRIPT[L] + '-numbers', typed(oneToTen(L)))] : []), sheet('blank', L, SCRIPT[L] + '-blank-page', typed('')), ...abc, ...more];
    }
  }
};

/* h = heading, p = the line under it, see = the button at the top of the page, dl = download button, app = make your own,
   n = the name of each sheet */
const T = {
  hw: {
    en: { h: 'Ready handwriting sheets to print (PDF)', p: 'Download a sheet and print it on A4 paper. Each row has one solid letter, dotted letters to trace, and empty space to write alone.', see: 'See the ready PDFs', dl: 'Download PDF', app: 'Make a sheet with your child’s name',
      n: { alphabet: 'Hindi alphabet (अ to ज्ञ)', 'abc-capital': 'Capital letters A to Z', 'abc-small': 'Small letters a to z', numbers: 'Numbers 0 to 9' } },
    hi: { h: 'तैयार हैंडराइटिंग शीट (PDF): सीधे प्रिंट करें', p: 'शीट डाउनलोड करें और A4 काग़ज़ पर छापें। हर लाइन में एक पूरा अक्षर, ऊपर लिखने के लिए बिंदु वाले अक्षर और ख़ुद लिखने की खाली जगह है।', see: 'तैयार PDF देखें', dl: 'PDF डाउनलोड करें', app: 'बच्चे के नाम वाली शीट बनाएँ',
      n: { alphabet: 'हिंदी वर्णमाला (अ से ज्ञ)', 'abc-capital': 'अंग्रेज़ी के बड़े अक्षर A से Z', 'abc-small': 'अंग्रेज़ी के छोटे अक्षर a से z', numbers: 'गिनती के अंक 0 से 9' } },
    bn: { h: 'হাতের লেখার তৈরি শিট (PDF): সরাসরি প্রিন্ট করুন', p: 'শিট ডাউনলোড করে A4 কাগজে ছাপুন। প্রতি সারিতে একটি পুরো অক্ষর, বোলানোর জন্য ফুটকি দেওয়া অক্ষর আর নিজে লেখার ফাঁকা জায়গা আছে।', see: 'তৈরি PDF দেখুন', dl: 'PDF ডাউনলোড করুন', app: 'শিশুর নাম দিয়ে শিট বানান',
      n: { alphabet: 'বাংলা বর্ণমালা: স্বরবর্ণ ও ব্যঞ্জনবর্ণ', 'abc-capital': 'ইংরেজি বড় হাতের অক্ষর A থেকে Z', 'abc-small': 'ইংরেজি ছোট হাতের অক্ষর a থেকে z', numbers: 'সংখ্যা 0 থেকে 9' } },
    mr: { h: 'हस्ताक्षराच्या तयार शीट (PDF): थेट प्रिंट करा', p: 'शीट डाउनलोड करा आणि A4 कागदावर छापा. प्रत्येक ओळीत एक पूर्ण अक्षर, गिरवण्यासाठी ठिपक्यांची अक्षरे आणि स्वतः लिहिण्यासाठी मोकळी जागा आहे.', see: 'तयार PDF पाहा', dl: 'PDF डाउनलोड करा', app: 'मुलाच्या नावाची शीट बनवा',
      n: { alphabet: 'मराठी मुळाक्षरे (अ ते ज्ञ)', 'abc-capital': 'इंग्रजी मोठी अक्षरे A ते Z', 'abc-small': 'इंग्रजी लहान अक्षरे a ते z', numbers: 'अंक 0 ते 9' } },
    gu: { h: 'અક્ષરલેખનની તૈયાર શીટ (PDF): સીધી પ્રિન્ટ કરો', p: 'શીટ ડાઉનલોડ કરો અને A4 કાગળ પર છાપો. દરેક લીટીમાં એક આખો અક્ષર, ઘૂંટવા માટે ટપકાંવાળા અક્ષરો અને જાતે લખવાની ખાલી જગ્યા છે.', see: 'તૈયાર PDF જુઓ', dl: 'PDF ડાઉનલોડ કરો', app: 'બાળકના નામની શીટ બનાવો',
      n: { alphabet: 'ગુજરાતી મૂળાક્ષરો: સ્વર અને વ્યંજન', 'abc-capital': 'અંગ્રેજી મોટા અક્ષરો A થી Z', 'abc-small': 'અંગ્રેજી નાના અક્ષરો a થી z', numbers: 'આંકડા 0 થી 9' } },
    pa: { h: 'ਲਿਖਾਈ ਦੀਆਂ ਤਿਆਰ ਸ਼ੀਟਾਂ (PDF): ਸਿੱਧਾ ਪ੍ਰਿੰਟ ਕਰੋ', p: 'ਸ਼ੀਟ ਡਾਊਨਲੋਡ ਕਰੋ ਅਤੇ A4 ਕਾਗਜ਼ ਉੱਤੇ ਛਾਪੋ। ਹਰ ਲਾਈਨ ਵਿੱਚ ਇੱਕ ਪੂਰਾ ਅੱਖਰ, ਉੱਤੇ ਲਿਖਣ ਲਈ ਬਿੰਦੀਆਂ ਵਾਲੇ ਅੱਖਰ ਅਤੇ ਆਪ ਲਿਖਣ ਲਈ ਖਾਲੀ ਥਾਂ ਹੈ।', see: 'ਤਿਆਰ PDF ਵੇਖੋ', dl: 'PDF ਡਾਊਨਲੋਡ ਕਰੋ', app: 'ਬੱਚੇ ਦੇ ਨਾਂ ਵਾਲੀ ਸ਼ੀਟ ਬਣਾਓ',
      n: { alphabet: 'ਪੰਜਾਬੀ ਵਰਣਮਾਲਾ (ੳ ਅ ੲ)', 'abc-capital': 'ਅੰਗਰੇਜ਼ੀ ਦੇ ਵੱਡੇ ਅੱਖਰ A ਤੋਂ Z', 'abc-small': 'ਅੰਗਰੇਜ਼ੀ ਦੇ ਛੋਟੇ ਅੱਖਰ a ਤੋਂ z', numbers: 'ਅੰਕ 0 ਤੋਂ 9' } },
    or: { h: 'ହାତଲେଖାର ତିଆରି ସିଟ୍ (PDF): ସିଧା ପ୍ରିଣ୍ଟ କରନ୍ତୁ', p: 'ସିଟ୍ ଡାଉନଲୋଡ୍ କରି A4 କାଗଜରେ ଛାପନ୍ତୁ। ପ୍ରତି ଧାଡ଼ିରେ ଗୋଟିଏ ପୂରା ଅକ୍ଷର, ଉପରେ ଲେଖିବା ପାଇଁ ବିନ୍ଦୁ ଥିବା ଅକ୍ଷର ଓ ନିଜେ ଲେଖିବା ପାଇଁ ଖାଲି ଜାଗା ଅଛି।', see: 'ତିଆରି PDF ଦେଖନ୍ତୁ', dl: 'PDF ଡାଉନଲୋଡ୍ କରନ୍ତୁ', app: 'ପିଲାର ନାମ ଥିବା ସିଟ୍ ତିଆରି କରନ୍ତୁ',
      n: { alphabet: 'ଓଡ଼ିଆ ବର୍ଣ୍ଣମାଳା: ସ୍ୱରବର୍ଣ୍ଣ ଓ ବ୍ୟଞ୍ଜନବର୍ଣ୍ଣ', 'abc-capital': 'ଇଂରାଜୀ ବଡ଼ ଅକ୍ଷର A ରୁ Z', 'abc-small': 'ଇଂରାଜୀ ଛୋଟ ଅକ୍ଷର a ରୁ z', numbers: 'ସଂଖ୍ୟା 0 ରୁ 9' } },
    ta: { h: 'தயாரான கையெழுத்துப் பயிற்சித்தாள்கள் (PDF): நேராக அச்சிடுங்கள்', p: 'தாளைப் பதிவிறக்கி A4 தாளில் அச்சிடுங்கள். ஒவ்வொரு வரியிலும் ஒரு முழு எழுத்து, மேலே எழுதப் புள்ளி எழுத்துகள், தானே எழுத வெற்று இடம் உள்ளன.', see: 'தயாரான PDF பாருங்கள்', dl: 'PDF பதிவிறக்குங்கள்', app: 'குழந்தையின் பெயருடன் தாள் உருவாக்குங்கள்',
      n: { alphabet: 'தமிழ் எழுத்துகள்: உயிர் மற்றும் மெய் வரிசை', 'abc-capital': 'ஆங்கிலப் பெரிய எழுத்துகள் A முதல் Z', 'abc-small': 'ஆங்கிலச் சிறிய எழுத்துகள் a முதல் z', numbers: 'எண்கள் 0 முதல் 9' } },
    te: { h: 'సిద్ధంగా ఉన్న చేతిరాత షీట్లు (PDF): నేరుగా ప్రింట్ చేయండి', p: 'షీట్ డౌన్‌లోడ్ చేసి A4 కాగితంపై ప్రింట్ చేయండి. ప్రతి వరుసలో ఒక పూర్తి అక్షరం, దిద్దడానికి చుక్కల అక్షరాలు, సొంతంగా రాయడానికి ఖాళీ చోటు ఉంటాయి.', see: 'సిద్ధంగా ఉన్న PDF చూడండి', dl: 'PDF డౌన్‌లోడ్ చేయండి', app: 'పిల్లల పేరుతో షీట్ తయారు చేయండి',
      n: { alphabet: 'తెలుగు వర్ణమాల: అచ్చులు, హల్లులు', 'abc-capital': 'ఇంగ్లీష్ పెద్ద అక్షరాలు A నుండి Z', 'abc-small': 'ఇంగ్లీష్ చిన్న అక్షరాలు a నుండి z', numbers: 'అంకెలు 0 నుండి 9' } },
    kn: { h: 'ಸಿದ್ಧ ಕೈಬರಹ ಹಾಳೆಗಳು (PDF): ನೇರವಾಗಿ ಪ್ರಿಂಟ್ ಮಾಡಿ', p: 'ಹಾಳೆಯನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ A4 ಕಾಗದದಲ್ಲಿ ಪ್ರಿಂಟ್ ಮಾಡಿ. ಪ್ರತಿ ಸಾಲಿನಲ್ಲಿ ಒಂದು ಪೂರ್ಣ ಅಕ್ಷರ, ತಿದ್ದಲು ಚುಕ್ಕಿ ಅಕ್ಷರಗಳು ಮತ್ತು ತಾನೇ ಬರೆಯಲು ಖಾಲಿ ಜಾಗ ಇದೆ.', see: 'ಸಿದ್ಧ PDF ನೋಡಿ', dl: 'PDF ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ', app: 'ಮಗುವಿನ ಹೆಸರಿನ ಹಾಳೆ ಮಾಡಿ',
      n: { alphabet: 'ಕನ್ನಡ ವರ್ಣಮಾಲೆ: ಸ್ವರಗಳು ಮತ್ತು ವ್ಯಂಜನಗಳು', 'abc-capital': 'ಇಂಗ್ಲಿಷ್ ದೊಡ್ಡ ಅಕ್ಷರಗಳು A ಇಂದ Z', 'abc-small': 'ಇಂಗ್ಲಿಷ್ ಚಿಕ್ಕ ಅಕ್ಷರಗಳು a ಇಂದ z', numbers: 'ಅಂಕಿಗಳು 0 ರಿಂದ 9' } },
    ml: { h: 'തയ്യാറായ കൈയക്ഷര ഷീറ്റുകൾ (PDF): നേരിട്ട് പ്രിന്റ് ചെയ്യുക', p: 'ഷീറ്റ് ഡൗൺലോഡ് ചെയ്ത് A4 പേപ്പറിൽ പ്രിന്റ് ചെയ്യുക. ഓരോ വരിയിലും ഒരു മുഴുവൻ അക്ഷരം, മുകളിലൂടെ എഴുതാൻ കുത്തുകളുള്ള അക്ഷരങ്ങൾ, സ്വയം എഴുതാൻ ഒഴിഞ്ഞ ഇടം എന്നിവയുണ്ട്.', see: 'തയ്യാറായ PDF കാണുക', dl: 'PDF ഡൗൺലോഡ് ചെയ്യുക', app: 'കുട്ടിയുടെ പേരുള്ള ഷീറ്റ് ഉണ്ടാക്കുക',
      n: { alphabet: 'മലയാളം അക്ഷരമാല: സ്വരങ്ങളും വ്യഞ്ജനങ്ങളും', 'abc-capital': 'ഇംഗ്ലീഷ് വലിയ അക്ഷരങ്ങൾ A മുതൽ Z', 'abc-small': 'ഇംഗ്ലീഷ് ചെറിയ അക്ഷരങ്ങൾ a മുതൽ z', numbers: 'അക്കങ്ങൾ 0 മുതൽ 9' } },
    ur: { h: 'لکھائی کی تیار شیٹیں (PDF): سیدھا پرنٹ کریں', p: 'شیٹ ڈاؤن لوڈ کریں اور A4 کاغذ پر چھاپیں۔ ہر سطر میں ایک پورا حرف، اوپر لکھنے کے لیے نقطوں والے حروف اور خود لکھنے کی خالی جگہ ہے۔', see: 'تیار PDF دیکھیں', dl: 'PDF ڈاؤن لوڈ کریں', app: 'بچے کے نام والی شیٹ بنائیں',
      n: { alphabet: 'اردو حروف تہجی (ا سے ے)', 'abc-capital': 'انگریزی کے بڑے حروف A سے Z', 'abc-small': 'انگریزی کے چھوٹے حروف a سے z', numbers: 'گنتی کے ہندسے 0 سے 9' } }
  }
};
/* the sheets of 29 Dec 2026 (Search Console: the Bengali and Marathi sheets are opened by one searcher in ten) */
const MORE = {
  en: { 'abc-big': 'Capital letters A to Z, very big', words: 'First Hindi words (आम, सेब ...)', 'en-words': 'First English words (cat, dog ...)', four: 'Blank four-line page' },
  hi: { big: 'हिंदी वर्णमाला, बहुत बड़े अक्षर', words: 'पहले शब्द: आम, सेब, केला', digits: 'हिंदी गिनती १ से १०', blank: 'ख़ाली लाइन वाला पन्ना (हिंदी)', 'en-words': 'अंग्रेज़ी के पहले शब्द: cat, dog', four: 'चार लाइन वाला ख़ाली पन्ना (अंग्रेज़ी)' },
  bn: { big: 'বাংলা বর্ণমালা, খুব বড় অক্ষর', words: 'প্রথম শব্দ: আম, জাম, কলা', digits: 'বাংলা সংখ্যা ১ থেকে ১০', blank: 'ফাঁকা দাগ টানা পাতা (বাংলা)', 'en-words': 'ইংরেজি প্রথম শব্দ: cat, dog', four: 'চার লাইনের ফাঁকা পাতা (ইংরেজি)' },
  mr: { big: 'मराठी मुळाक्षरे, खूप मोठी अक्षरे', words: 'पहिले शब्द: आंबा, केळे, पेरू', digits: 'मराठी अंक १ ते १०', blank: 'रिकामे रेघांचे पान (मराठी)', 'en-words': 'इंग्रजी पहिले शब्द: cat, dog', four: 'चार रेघांचे रिकामे पान (इंग्रजी)' },
  gu: { big: 'ગુજરાતી મૂળાક્ષરો, ખૂબ મોટા અક્ષર', words: 'પહેલા શબ્દો: કેરી, દાડમ, મોર', digits: 'ગુજરાતી અંક ૧ થી ૧૦', blank: 'ખાલી લીટીવાળું પાનું (ગુજરાતી)', 'en-words': 'અંગ્રેજી પહેલા શબ્દો: cat, dog', four: 'ચાર લીટીનું ખાલી પાનું (અંગ્રેજી)' },
  pa: { big: 'ਪੰਜਾਬੀ ਵਰਣਮਾਲਾ, ਬਹੁਤ ਵੱਡੇ ਅੱਖਰ', words: 'ਪਹਿਲੇ ਸ਼ਬਦ: ਅੰਬ, ਕੇਲਾ, ਸੇਬ', digits: 'ਪੰਜਾਬੀ ਗਿਣਤੀ ੧ ਤੋਂ ੧੦', blank: 'ਖ਼ਾਲੀ ਲਾਈਨਾਂ ਵਾਲਾ ਪੰਨਾ (ਪੰਜਾਬੀ)', 'en-words': 'ਅੰਗਰੇਜ਼ੀ ਦੇ ਪਹਿਲੇ ਸ਼ਬਦ: cat, dog', four: 'ਚਾਰ ਲਾਈਨਾਂ ਵਾਲਾ ਖ਼ਾਲੀ ਪੰਨਾ (ਅੰਗਰੇਜ਼ੀ)' },
  or: { big: 'ଓଡ଼ିଆ ବର୍ଣ୍ଣମାଳା, ବହୁତ ବଡ଼ ଅକ୍ଷର', words: 'ପ୍ରଥମ ଶବ୍ଦ: କଦଳୀ, ସେଓ, ପଣସ', digits: 'ଓଡ଼ିଆ ସଂଖ୍ୟା ୧ ରୁ ୧୦', blank: 'ଖାଲି ଗାର ଟଣା ପୃଷ୍ଠା (ଓଡ଼ିଆ)', 'en-words': 'ଇଂରାଜୀ ପ୍ରଥମ ଶବ୍ଦ: cat, dog', four: 'ଚାରି ଗାର ଥିବା ଖାଲି ପୃଷ୍ଠା (ଇଂରାଜୀ)' },
  ta: { big: 'தமிழ் எழுத்துகள், மிகப் பெரிய அளவு', words: 'முதல் சொற்கள்: பசு, ஆடு, நாய்', blank: 'வெற்றுக் கோடிட்ட தாள் (தமிழ்)', 'en-words': 'ஆங்கில முதல் சொற்கள்: cat, dog', four: 'நான்கு கோடு வெற்றுத் தாள் (ஆங்கிலம்)' },
  te: { big: 'తెలుగు వర్ణమాల, చాలా పెద్ద అక్షరాలు', words: 'మొదటి పదాలు: ఆవు, మేక, పులి', digits: 'తెలుగు అంకెలు ౧ నుండి ౧౦', blank: 'ఖాళీ గీతల పేజీ (తెలుగు)', 'en-words': 'ఇంగ్లీష్ మొదటి పదాలు: cat, dog', four: 'నాలుగు గీతల ఖాళీ పేజీ (ఇంగ్లీష్)' },
  kn: { big: 'ಕನ್ನಡ ವರ್ಣಮಾಲೆ, ತುಂಬಾ ದೊಡ್ಡ ಅಕ್ಷರಗಳು', words: 'ಮೊದಲ ಪದಗಳು: ಹಸು, ಕುರಿ, ನಾಯಿ', digits: 'ಕನ್ನಡ ಅಂಕಿಗಳು ೧ ರಿಂದ ೧೦', blank: 'ಖಾಲಿ ಗೆರೆಗಳ ಹಾಳೆ (ಕನ್ನಡ)', 'en-words': 'ಇಂಗ್ಲಿಷ್ ಮೊದಲ ಪದಗಳು: cat, dog', four: 'ನಾಲ್ಕು ಗೆರೆಗಳ ಖಾಲಿ ಹಾಳೆ (ಇಂಗ್ಲಿಷ್)' },
  ml: { big: 'മലയാളം അക്ഷരമാല, വളരെ വലിയ അക്ഷരങ്ങൾ', words: 'ആദ്യ വാക്കുകൾ: പശു, ആട്, നായ', blank: 'വരയിട്ട ഒഴിഞ്ഞ പേജ് (മലയാളം)', 'en-words': 'ഇംഗ്ലീഷ് ആദ്യ വാക്കുകൾ: cat, dog', four: 'നാലുവര ഒഴിഞ്ഞ പേജ് (ഇംഗ്ലീഷ്)' },
  ur: { big: 'اردو حروف تہجی، بہت بڑے حروف', words: 'پہلے الفاظ: آم، سیب، کیلا', digits: 'اردو گنتی ۱ سے ۱۰', blank: 'خالی لکیروں والا صفحہ (اردو)', 'en-words': 'انگریزی کے پہلے الفاظ: cat, dog', four: 'چار لکیروں والا خالی صفحہ (انگریزی)' }
};
for (const l of LANGS) Object.assign(T.hw[l].n, MORE[l]);
module.exports = { LANGS, SETS, T };
