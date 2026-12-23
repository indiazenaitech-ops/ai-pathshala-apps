/* Words of the picture charts (/charts/fruits/, vegetables, animals, birds, body-parts, colours, days-and-months): one list per
 * chart, every word in 12 languages in the order en hi bn mr gu pa or ta te kn ml ur, then the Hindi word in English letters
 * (shown on the English page). A line with only an English name takes the word from the apps' own lists (word-search,
 * grocery-list), the colours come from the phrasebook tool, weekdays and months from the calendar maker: correct them there.
 * First field: the picture: an emoji, or a drawing in tools/word-pics.js (a name in small letters). Used by tools/charts.js. */
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.resolve(__dirname, '..');
const load = f => { const window = {}; new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(window); return window; };
const LANGS = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'];

const LISTS = {
  fruits: [
    ['🥭', 'Mango|आम|আম|आंबा|કેરી|ਅੰਬ|ଆମ୍ବ|மாம்பழம்|మామిడి పండు|ಮಾವಿನ ಹಣ್ಣು|മാമ്പഴം|آم', 'aam'],
    ['🍌', 'Banana|केला|কলা|केळे|કેળું|ਕੇਲਾ|କଦଳୀ|வாழைப்பழம்|అరటి పండు|ಬಾಳೆಹಣ್ಣು|വാഴപ്പഴം|کیلا', 'kela'],
    ['🍎', 'Apple', 'seb'],
    ['🍊', 'Orange|संतरा|কমলালেবু|संत्रे|સંતરું|ਸੰਤਰਾ|କମଳା|ஆரஞ்சு|నారింజ|ಕಿತ್ತಳೆ|ഓറഞ്ച്|سنترہ', 'santra'],
    ['🍇', 'Grapes', 'angoor'],
    ['guava', 'Guava', 'amrood'],
    ['papaya', 'Papaya', 'papita'],
    ['pomegranate', 'Pomegranate', 'anaar'],
    ['🍉', 'Watermelon|तरबूज़|তরমুজ|कलिंगड|તરબૂચ|ਤਰਬੂਜ਼|ତରଭୁଜ|தர்பூசணி|పుచ్చకాయ|ಕಲ್ಲಂಗಡಿ|തണ്ണിമത്തൻ|تربوز', 'tarbooz'],
    ['🍈', 'Muskmelon|खरबूज़ा|খরমুজ|खरबूज|શક્કરટેટી|ਖ਼ਰਬੂਜ਼ਾ|ଖରବୁଜା|முலாம்பழம்|ఖర్బూజ|ಕರಬೂಜ|ഷമാം|خربوزہ', 'kharbooza'],
    ['🍍', 'Pineapple|अनानास|আনারস|अननस|અનાનસ|ਅਨਾਨਾਸ|ସପୁରୀ|அன்னாசிப்பழம்|అనాస పండు|ಅನಾನಸ್|കൈതച്ചക്ക|انناس', 'ananas'],
    ['🥥', 'Coconut', 'nariyal'],
    ['jackfruit', 'Jackfruit|कटहल|কাঁঠাল|फणस|ફણસ|ਕਟਹਲ|ପଣସ|பலாப்பழம்|పనస పండు|ಹಲಸಿನ ಹಣ್ಣು|ചക്ക|کٹہل', 'kathal'],
    ['custardapple', 'Custard apple|शरीफ़ा|আতা|सीताफळ|સીતાફળ|ਸ਼ਰੀਫ਼ਾ|ଆତ|சீத்தாப்பழம்|సీతాఫలం|ಸೀತಾಫಲ|സീതപ്പഴം|شریفہ', 'sharifa'],
    ['jamun', 'Java plum|जामुन|জাম|जांभूळ|જાંબુ|ਜਾਮਣ|ଜାମୁକୋଳି|நாவற்பழம்|నేరేడు పండు|ನೇರಳೆ ಹಣ್ಣು|ഞാവൽപ്പഴം|جامن', 'jamun'],
    ['lychee', 'Lychee|लीची|লিচু|लिची|લીચી|ਲੀਚੀ|ଲିଚୁ|லிச்சி|లీచీ|ಲಿಚಿ|ലിച്ചി|لیچی', 'lychee'],
    ['🍓', 'Strawberry|स्ट्रॉबेरी|স্ট্রবেরি|स्ट्रॉबेरी|સ્ટ્રોબેરી|ਸਟ੍ਰਾਬੇਰੀ|ଷ୍ଟ୍ରବେରୀ|ஸ்ட்ராபெரி|స్ట్రాబెర్రీ|ಸ್ಟ್ರಾಬೆರಿ|സ്ട്രോബെറി|اسٹرابیری', 'strawberry'],
    ['🍒', 'Cherry|चेरी|চেরি|चेरी|ચેરી|ਚੈਰੀ|ଚେରି|செர்ரி|చెర్రీ|ಚೆರ್ರಿ|ചെറി|چیری', 'cherry'],
    ['🍐', 'Pear|नाशपाती|নাশপাতি|नासपती|નાસપતી|ਨਾਸ਼ਪਾਤੀ|ନାସପାତି|பேரிக்காய்|బేరి పండు|ಮರಸೇಬು|സബർജില്ലി|ناشپاتی', 'nashpati'],
    ['🥝', 'Kiwi|कीवी|কিউয়ি|किवी|કીવી|ਕੀਵੀ|କିୱି|கிவி|కివీ|ಕಿವಿ ಹಣ್ಣು|കിവി|کیوی', 'kiwi']
  ],
  vegetables: [
    ['🥔', 'Potato', 'aloo'], ['🧅', 'Onion', 'pyaaz'], ['🍅', 'Tomato', 'tamatar'], ['🍆', 'Brinjal', 'baingan'],
    ['okra', 'Okra', 'bhindi'], ['cauliflower', 'Cauliflower', 'phool gobhi'], ['cabbage', 'Cabbage', 'patta gobhi'], ['🥕', 'Carrot', 'gajar'],
    ['radish', 'Radish|मूली|মুলো|मुळा|મૂળો|ਮੂਲੀ|ମୂଳା|முள்ளங்கி|ముల్లంగి|ಮೂಲಂಗಿ|മുള്ളങ്കി|مولی', 'mooli'],
    ['🥒', 'Cucumber', 'kheera'], ['peas', 'Green peas', 'matar'], ['chilli', 'Green chilli', 'hari mirch'],
    ['🫑', 'Capsicum|शिमला मिर्च|ক্যাপসিকাম|ढोबळी मिरची|શિમલા મરચાં|ਸ਼ਿਮਲਾ ਮਿਰਚ|କ୍ୟାପସିକମ୍|குடைமிளகாய்|క్యాప్సికం|ದೊಣ್ಣೆ ಮೆಣಸಿನಕಾಯಿ|കാപ്സിക്കം|شملہ مرچ', 'shimla mirch'],
    ['ginger', 'Ginger', 'adrak'], ['🧄', 'Garlic', 'lahsun'], ['🍋', 'Lemon', 'nimbu'], ['spinach', 'Spinach', 'palak'],
    ['pumpkin', 'Pumpkin|कद्दू|কুমড়ো|भोपळा|કોળું|ਕੱਦੂ|କଖାରୁ|பூசணிக்காய்|గుమ్మడికాయ|ಕುಂಬಳಕಾಯಿ|മത്തങ്ങ|کدو', 'kaddu'],
    ['bottlegourd', 'Bottle gourd|लौकी|লাউ|दुधी भोपळा|દૂધી|ਲੌਕੀ|ଲାଉ|சுரைக்காய்|సొరకాయ|ಸೋರೆಕಾಯಿ|ചുരയ്ക്ക|لوکی', 'lauki'],
    ['bittergourd', 'Bitter gourd|करेला|করলা|कारले|કારેલું|ਕਰੇਲਾ|କଲରା|பாகற்காய்|కాకరకాయ|ಹಾಗಲಕಾಯಿ|പാവയ്ക്ക|کریلا', 'karela'],
    ['beetroot', 'Beetroot|चुकंदर|বিট|बीट|બીટ|ਚੁਕੰਦਰ|ବିଟ୍|பீட்ரூட்|బీట్‌రూట్|ಬೀಟ್‌ರೂಟ್|ബീറ്റ്റൂട്ട്|چقندر', 'chukandar'],
    ['🍠', 'Sweet potato|शकरकंद|মিষ্টি আলু|रताळे|શક્કરિયું|ਸ਼ਕਰਕੰਦੀ|କନ୍ଦମୂଳ|சர்க்கரைவள்ளிக் கிழங்கு|చిలగడదుంప|ಸಿಹಿ ಗೆಣಸು|മധുരക്കിഴങ്ങ്|شکرقندی', 'shakarkand'],
    ['🌽', 'Corn|मक्का|ভুট্টা|मका|મકાઈ|ਮੱਕੀ|ମକା|மக்காச்சோளம்|మొక్కజొన్న|ಮೆಕ್ಕೆಜೋಳ|ചോളം|مکئی', 'makka'],
    ['🌿', 'Coriander leaves', 'dhaniya patta']
  ],
  animals: [
    ['🐄', 'Cow|गाय|গরু|गाय|ગાય|ਗਾਂ|ଗାଈ|பசு|ఆవు|ಹಸು|പശു|گائے', 'gaay'],
    ['🐃', 'Buffalo|भैंस|মহিষ|म्हैस|ભેંસ|ਮੱਝ|ମଇଁଷି|எருமை|గేదె|ಎಮ್ಮೆ|എരുമ|بھینس', 'bhains'],
    ['🐐', 'Goat', 'bakri'],
    ['🐑', 'Sheep|भेड़|ভেড়া|मेंढी|ઘેટું|ਭੇਡ|ମେଣ୍ଢା|செம்மறி ஆடு|గొర్రె|ಕುರಿ|ചെമ്മരിയാട്|بھیڑ', 'bhed'],
    ['🐕', 'Dog|कुत्ता|কুকুর|कुत्रा|કૂતરો|ਕੁੱਤਾ|କୁକୁର|நாய்|కుక్క|ನಾಯಿ|നായ|کتا', 'kutta'],
    ['🐈', 'Cat|बिल्ली|বিড়াল|मांजर|બિલાડી|ਬਿੱਲੀ|ବିଲେଇ|பூனை|పిల్లి|ಬೆಕ್ಕು|പൂച്ച|بلی', 'billi'],
    ['🐎', 'Horse', 'ghoda'],
    ['donkey', 'Donkey|गधा|গাধা|गाढव|ગધેડો|ਗਧਾ|ଗଧ|கழுதை|గాడిద|ಕತ್ತೆ|കഴുത|گدھا', 'gadha'],
    ['🐫', 'Camel', 'oont'],
    ['🐘', 'Elephant', 'haathi'],
    ['🦁', 'Lion', 'sher'],
    ['🐅', 'Tiger|बाघ|বাঘ|वाघ|વાઘ|ਬਾਘ|ବାଘ|புலி|పులి|ಹುಲಿ|കടുവ|باگھ', 'baagh'],
    ['🐆', 'Leopard|तेंदुआ|চিতাবাঘ|बिबट्या|દીપડો|ਤੇਂਦੂਆ|ଚିତାବାଘ|சிறுத்தை|చిరుతపులి|ಚಿರತೆ|പുള്ളിപ്പുലി|تیندوا', 'tendua'],
    ['🐻', 'Bear|भालू|ভালুক|अस्वल|રીંછ|ਰਿੱਛ|ଭାଲୁ|கரடி|ఎలుగుబంటి|ಕರಡಿ|കരടി|ریچھ', 'bhalu'],
    ['🐒', 'Monkey', 'bandar'],
    ['🦌', 'Deer|हिरन|হরিণ|हरीण|હરણ|ਹਿਰਨ|ହରିଣ|மான்|జింక|ಜಿಂಕೆ|മാൻ|ہرن', 'hiran'],
    ['🦊', 'Fox|लोमड़ी|খেঁকশিয়াল|कोल्हा|લોંકડી|ਲੂੰਬੜੀ|କୋକିଶିଆଳି|நரி|నక్క|ನರಿ|കുറുക്കൻ|لومڑی', 'lomdi'],
    ['🐇', 'Rabbit|खरगोश|খরগোশ|ससा|સસલું|ਖ਼ਰਗੋਸ਼|ଠେକୁଆ|முயல்|కుందేలు|ಮೊಲ|മുയൽ|خرگوش', 'khargosh'],
    ['🐁', 'Mouse|चूहा|ইঁদুর|उंदीर|ઉંદર|ਚੂਹਾ|ମୂଷା|எலி|ఎలుక|ಇಲಿ|എലി|چوہا', 'chooha'],
    ['🐿️', 'Squirrel|गिलहरी|কাঠবিড়ালি|खार|ખિસકોલી|ਗਾਲ੍ਹੜ|ଗୁଣ୍ଡୁଚି ମୂଷା|அணில்|ఉడుత|ಅಳಿಲು|അണ്ണാൻ|گلہری', 'gilahri'],
    ['🦏', 'Rhinoceros|गैंडा|গণ্ডার|गेंडा|ગેંડો|ਗੈਂਡਾ|ଗଣ୍ଡା|காண்டாமிருகம்|ఖడ్గమృగం|ಘೇಂಡಾಮೃಗ|കാണ്ടാമൃഗം|گینڈا', 'gainda'],
    ['🐍', 'Snake|साँप|সাপ|साप|સાપ|ਸੱਪ|ସାପ|பாம்பு|పాము|ಹಾವು|പാമ്പ്|سانپ', 'saanp'],
    ['🐊', 'Crocodile|मगरमच्छ|কুমির|मगर|મગર|ਮਗਰਮੱਛ|କୁମ୍ଭୀର|முதலை|మొసలి|ಮೊಸಳೆ|മുതല|مگرمچھ', 'magarmachh'],
    ['🐢', 'Tortoise|कछुआ|কচ্ছপ|कासव|કાચબો|ਕੱਛੂ|କଇଁଛ|ஆமை|తాబేలు|ಆಮೆ|ആമ|کچھوا', 'kachhua']
  ],
  birds: [
    ['🦚', 'Peacock', 'mor'], ['🦜', 'Parrot', 'tota'], ['crow', 'Crow', 'kauwa'], ['sparrow', 'Sparrow', 'gauraiya'], ['pigeon', 'Pigeon', 'kabootar'],
    ['koel', 'Koel (cuckoo)|कोयल|কোকিল|कोकिळा|કોયલ|ਕੋਇਲ|କୋଇଲି|குயில்|కోకిల|ಕೋಗಿಲೆ|കുയിൽ|کوئل', 'koyal'],
    ['🦉', 'Owl', 'ullu'],
    ['🦅', 'Eagle|गरुड़|ঈগল|गरुड|ગરુડ|ਉਕਾਬ|ଈଗଲ|கழுகு|గద్ద|ಹದ್ದು|പരുന്ത്|عقاب', 'garud'],
    ['kingfisher', 'Kingfisher|किंगफ़िशर|মাছরাঙা|खंड्या|કલકલિયો|ਕਿਲਕਿਲਾ|ମାଛରଙ୍କା|மீன்கொத்தி|లకుముకి పిట్ట|ಮಿಂಚುಳ್ಳಿ|പൊന്മാൻ|رام چڑیا', 'kingfisher'],
    ['🐔', 'Hen|मुर्गी|মুরগি|कोंबडी|મરઘી|ਮੁਰਗੀ|କୁକୁଡ଼ା|கோழி|కోడి|ಕೋಳಿ|കോഴി|مرغی', 'murgi'],
    ['🐓', 'Rooster|मुर्गा|মোরগ|कोंबडा|મરઘો|ਮੁਰਗਾ|ଗଞ୍ଜା କୁକୁଡ଼ା|சேவல்|కోడిపుంజు|ಹುಂಜ|പൂവൻകോഴി|مرغا', 'murga'],
    ['🦆', 'Duck|बत्तख|হাঁস|बदक|બતક|ਬੱਤਖ਼|ବତକ|வாத்து|బాతు|ಬಾತುಕೋಳಿ|താറാവ്|بطخ', 'battakh'],
    ['🦢', 'Swan|हंस|রাজহাঁস|हंस|હંસ|ਹੰਸ|ହଂସ|அன்னம்|హంస|ಹಂಸ|അരയന്നം|ہنس', 'hans'],
    ['heron', 'Heron|बगुला|বক|बगळा|બગલો|ਬਗਲਾ|ବଗ|கொக்கு|కొంగ|ಕೊಕ್ಕರೆ|കൊക്ക്|بگلا', 'bagula'],
    ['🦩', 'Flamingo|फ़्लेमिंगो|ফ্লেমিঙ্গো|फ्लेमिंगो|ફ્લેમિંગો|ਫਲੇਮਿੰਗੋ|ଫ୍ଲେମିଙ୍ଗୋ|பூநாரை|ఫ్లెమింగో|ಫ್ಲೆಮಿಂಗೊ|ഫ്ലമിംഗോ|فلیمنگو', 'flamingo'],
    ['🐧', 'Penguin|पेंगुइन|পেঙ্গুইন|पेंग्विन|પેંગ્વિન|ਪੈਂਗੁਇਨ|ପେଙ୍ଗୁଇନ୍|பென்குயின்|పెంగ్విన్|ಪೆಂಗ್ವಿನ್|പെൻഗ്വിൻ|پینگوئن', 'penguin']
  ],
  'body-parts': [
    ['b-head', 'Head|सिर|মাথা|डोके|માથું|ਸਿਰ|ମୁଣ୍ଡ|தலை|తల|ತಲೆ|തല|سر', 'sir'],
    ['b-hair', 'Hair|बाल|চুল|केस|વાળ|ਵਾਲ|ବାଳ|முடி|జుట్టు|ಕೂದಲು|മുടി|بال', 'baal'],
    ['b-forehead', 'Forehead|माथा|কপাল|कपाळ|કપાળ|ਮੱਥਾ|କପାଳ|நெற்றி|నుదురు|ಹಣೆ|നെറ്റി|ماتھا', 'maatha'],
    ['👁️', 'Eye', 'aankh'], ['👂', 'Ear', 'kaan'], ['👃', 'Nose', 'naak'],
    ['👄', 'Mouth|मुँह|মুখ|तोंड|મોં|ਮੂੰਹ|ପାଟି|வாய்|నోరు|ಬಾಯಿ|വായ|منہ', 'munh'],
    ['🦷', 'Tooth|दाँत|দাঁত|दात|દાંત|ਦੰਦ|ଦାନ୍ତ|பல்|పన్ను|ಹಲ್ಲು|പല്ല്|دانت', 'daant'],
    ['👅', 'Tongue|जीभ|জিভ|जीभ|જીભ|ਜੀਭ|ଜିଭ|நாக்கு|నాలుక|ನಾಲಿಗೆ|നാവ്|زبان', 'jeebh'],
    ['b-cheek', 'Cheek|गाल|গাল|गाल|ગાલ|ਗੱਲ੍ਹ|ଗାଲ|கன்னம்|చెంప|ಕೆನ್ನೆ|കവിൾ|گال', 'gaal'],
    ['b-chin', 'Chin|ठुड्डी|থুতনি|हनुवटी|હડપચી|ਠੋਡੀ|ଥୋଡ଼ି|முகவாய்|గడ్డం|ಗದ್ದ|താടി|ٹھوڑی', 'thuddi'],
    ['b-neck', 'Neck|गर्दन|গলা|मान|ગરદન|ਗਰਦਨ|ବେକ|கழுத்து|మెడ|ಕುತ್ತಿಗೆ|കഴുത്ത്|گردن', 'gardan'],
    ['b-shoulder', 'Shoulder|कंधा|কাঁধ|खांदा|ખભો|ਮੋਢਾ|କାନ୍ଧ|தோள்|భుజం|ಭುಜ|തോൾ|کندھا', 'kandha'],
    ['b-chest', 'Chest|छाती|বুক|छाती|છાતી|ਛਾਤੀ|ଛାତି|மார்பு|ఛాతీ|ಎದೆ|നെഞ്ച്|سینہ', 'chhaati'],
    ['b-stomach', 'Stomach|पेट|পেট|पोट|પેટ|ਪੇਟ|ପେଟ|வயிறு|కడుపు|ಹೊಟ್ಟೆ|വയറ്|پیٹ', 'pet'],
    ['b-elbow', 'Elbow|कोहनी|কনুই|कोपर|કોણી|ਕੂਹਣੀ|କହୁଣି|முழங்கை|మోచేయి|ಮೊಣಕೈ|കൈമുട്ട്|کہنی', 'kohni'],
    ['✋', 'Hand', 'haath'], ['👆', 'Finger', 'ungli'],
    ['💅', 'Nail|नाख़ून|নখ|नख|નખ|ਨਹੁੰ|ନଖ|நகம்|గోరు|ಉಗುರು|നഖം|ناخن', 'nakhoon'],
    ['🦵', 'Leg|टाँग|পা|पाय|પગ|ਲੱਤ|ଗୋଡ଼|கால்|కాలు|ಕಾಲು|കാൽ|ٹانگ', 'taang'],
    ['b-knee', 'Knee', 'ghutna'],
    ['🦶', 'Foot|पैर|পায়ের পাতা|पाऊल|પગનો પંજો|ਪੈਰ|ପାଦ|பாதம்|పాదం|ಪಾದ|പാദം|پاؤں', 'pair'],
    ['🫀', 'Heart|दिल|হৃদয়|हृदय|હૃદય|ਦਿਲ|ହୃଦୟ|இதயம்|గుండె|ಹೃದಯ|ഹൃദയം|دل', 'dil'],
    ['🦴', 'Bone|हड्डी|হাড়|हाड|હાડકું|ਹੱਡੀ|ହାଡ଼|எலும்பு|ఎముక|ಮೂಳೆ|എല്ല്|ہڈی', 'haddi']
  ],
  /* picture = the colour itself */
  colours: [
    ['#dc2626', 'Red', 'laal'], ['#2563eb', 'Blue', 'neela'], ['#16a34a', 'Green', 'hara'], ['#facc15', 'Yellow', 'peela'], ['#ffffff', 'White', 'safed'], ['#111111', 'Black', 'kaala'],
    ['#f97316', 'Orange', 'narangi'], ['#ec4899', 'Pink', 'gulabi'], ['#78451b', 'Brown', 'bhoora'], ['#7e22ce', 'Purple', 'baingani'],
    ['#8b8f97', 'Grey|स्लेटी|ধূসর|राखाडी|રાખોડી|ਸਲੇਟੀ|ଧୂସର|சாம்பல்|బూడిద రంగు|ಬೂದು|ചാരനിറം|سرمئی', 'sleti'],
    ['#56c1f5', 'Sky blue|आसमानी|আকাশি|आकाशी|આસમાની|ਅਸਮਾਨੀ|ଆକାଶୀ|வான நீலம்|ఆకాశ నీలం|ಆಕಾಶ ನೀಲಿ|ആകാശനീല|آسمانی', 'aasmani']
  ]
};

/* the months of each language's own calendar, and about when they fall (Islamic months move, so they have no English month) */
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], when = first => i => M[(first + i) % 12] + '–' + M[(first + i + 1) % 12];
const OWN = {
  hi: ['चैत्र वैशाख ज्येष्ठ आषाढ़ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन', 2],
  bn: ['বৈশাখ জ্যৈষ্ঠ আষাঢ় শ্রাবণ ভাদ্র আশ্বিন কার্তিক অগ্রহায়ণ পৌষ মাঘ ফাল্গুন চৈত্র', 3],
  mr: ['चैत्र वैशाख ज्येष्ठ आषाढ श्रावण भाद्रपद आश्विन कार्तिक मार्गशीर्ष पौष माघ फाल्गुन', 2],
  gu: ['કારતક માગશર પોષ મહા ફાગણ ચૈત્ર વૈશાખ જેઠ અષાઢ શ્રાવણ ભાદરવો આસો', 9],
  pa: ['ਚੇਤ ਵੈਸਾਖ ਜੇਠ ਹਾੜ੍ਹ ਸਾਵਣ ਭਾਦੋਂ ਅੱਸੂ ਕੱਤਕ ਮੱਘਰ ਪੋਹ ਮਾਘ ਫੱਗਣ', 2],
  or: ['ବୈଶାଖ ଜ୍ୟେଷ୍ଠ ଆଷାଢ଼ ଶ୍ରାବଣ ଭାଦ୍ରବ ଆଶ୍ୱିନ କାର୍ତ୍ତିକ ମାର୍ଗଶିର ପୌଷ ମାଘ ଫାଲ୍ଗୁନ ଚୈତ୍ର', 3],
  ta: ['சித்திரை வைகாசி ஆனி ஆடி ஆவணி புரட்டாசி ஐப்பசி கார்த்திகை மார்கழி தை மாசி பங்குனி', 3],
  te: ['చైత్రం వైశాఖం జ్యేష్ఠం ఆషాఢం శ్రావణం భాద్రపదం ఆశ్వయుజం కార్తీకం మార్గశిరం పుష్యం మాఘం ఫాల్గుణం', 2],
  kn: ['ಚೈತ್ರ ವೈಶಾಖ ಜ್ಯೇಷ್ಠ ಆಷಾಢ ಶ್ರಾವಣ ಭಾದ್ರಪದ ಆಶ್ವಯುಜ ಕಾರ್ತಿಕ ಮಾರ್ಗಶಿರ ಪುಷ್ಯ ಮಾಘ ಫಾಲ್ಗುಣ', 2],
  ml: ['ചിങ്ങം കന്നി തുലാം വൃശ്ചികം ധനു മകരം കുംഭം മീനം മേടം ഇടവം മിഥുനം കർക്കടകം', 7],
  ur: ['محرم|صفر|ربیع الاول|ربیع الثانی|جمادی الاول|جمادی الثانی|رجب|شعبان|رمضان|شوال|ذوالقعدہ|ذوالحجہ', -1]
};
OWN.en = OWN.hi;
const OWN_EN = 'Chaitra Vaishakh Jyeshtha Ashadh Shravan Bhadrapad Ashwin Kartik Margashirsha Paush Magh Phalgun'.split(' ');
const DAY_R = ['ravivaar', 'somvaar', 'mangalvaar', 'budhvaar', 'guruvaar', 'shukravaar', 'shanivaar'], MON_R = ['janvari', 'farvari', 'march', 'aprail', 'mai', 'june', 'julai', 'agast', 'sitambar', 'aktoobar', 'navambar', 'disambar'];

const CAL = load('apps/printable-calendar-maker/strings.js').APP_STRINGS, PB = load('apps/indian-languages-phrasebook/content.js').APP_CONTENT;
const known = {};
for (const t of load('apps/grocery-list/data.js').GROCERY) for (const x of t.items) known[x[1].split('|')[0]] = x[1].split('|');
for (const t of load('apps/word-search/data.js').WORDS.themes) for (const x of t[2]) known[x.split('|')[0]] = x.split('|');
const colour = en => { const i = PB.en.topics.colours.items.findIndex(x => x[0] === en); return i < 0 ? null : LANGS.map(l => PB[l].topics.colours.items[i][0]); };

/* [{ h: heading or '', cal, items: [{ p: picture, k: number shown instead of a picture, w: the word, e: the word in English
   (on the English page: Hindi), r: how the Hindi word is said (English page), el: language of e }] }] */
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function words(id, l, heads) {
  const i = LANGS.indexOf(l), en = l === 'en', o = en ? 1 : 0;
  if (id === 'days-and-months') {
    const day = (x, d) => ({ k: d ? d : 7, w: CAL[l]['wd' + d], e: CAL[en ? 'hi' : 'en']['wd' + d], r: en ? DAY_R[d] : '', el: en ? 'hi' : 'en' });
    const [own, first] = OWN[l], list = own.split(own.includes('|') ? '|' : ' '), at = first < 0 ? () => '' : when(first);
    return [{ h: heads[0], items: [1, 2, 3, 4, 5, 6, 0].map(d => day(0, d)) },
      { h: heads[1], items: Array.from({ length: 12 }, (_, m) => ({ k: m + 1, w: CAL[l]['m' + (m + 1)], e: CAL[en ? 'hi' : 'en']['m' + (m + 1)], r: en ? MON_R[m] : '', el: en ? 'hi' : 'en' })) },
      { h: heads[2], items: list.map((w, m) => ({ k: m + 1, w: en ? OWN_EN[m] : w, e: en ? w : at(m), r: en ? at(m) : '', el: en ? 'hi' : 'en' })) }];
  }
  return [{ h: '', items: LISTS[id].map(([p, s, r]) => {
    const w = s.includes('|') ? s.split('|') : (id === 'colours' ? colour(s) : known[s]); if (!w || w.length !== 12 || w.some(x => !x)) throw new Error(`chart-words.js: ${id}, "${s}" is not in 12 languages`);
    return { p, w: w[i], e: w[o], r: en ? r : '', el: en ? 'hi' : 'en', en: w[0] };
  }) }];
}
module.exports = { LISTS, words, cap };
