/* AI Pathshala Apps: window.EDUPlay, the first thing in every game for more than one person: "How do you want to play?" One small row of choices that says
 * how the others join: together on this phone, against the computer, everyone on their own phone. The same words, place and look in every game.
 * Loaded only by those games (<script src="../../shared/play.js"> before app.js). Which game offers what, and how a new game takes part: AGENTS.md, "How do my friends join?".
 *
 *   var P = EDUPlay({
 *     box: node or before: node      where the row goes: into the empty box, or in front of this node (neither: the page puts P.el where it wants it, each time it draws)
 *     ways: [{id, n, counts, pick, title, sub, dom, off}]   in the order of the page. Only what works at this moment: a way with off() → true is left out, and so is 'room' while live rooms are off
 *         id      'one' one phone goes round · 'cpu' against the computer · 'solo' alone · 'own' own phones, by a link, without a room · 'room' own phones, a live room (shared/live.js)
 *                 · 'live' the same in a game that also has 'own' · 'paper' · 'call' a video call with a shared screen · 'lead' one screen for everybody
 *         n       [fewest, most] people     counts  [2, 3, 4]: the numbers offered after a tap on 'one'     title, sub  () => text, instead of the usual words     dom  id of the button
 *         pick    (count) => ...            starts it, or sets the start page. A row with one way only is a sentence, not a button.
 *     now: () => id of the way that is on now,   count: () => how many people play now,
 *     begun: () => true while a game is going on: then the row is away and the board has its place,   over: () => true when it has ended (an old ended game does not hide the row on the next visit)
 *   })
 *   While the row is there <body> has the class wtp-on and --wtp-h, its height: a board that is measured by the free height takes it off, so that the first button stays in sight.
 *   P.draw()  after a change that no tap, key or form caused · P.shown · P.el · P.add(way, fn)  one more way (EDULive.table does it), fn(shown) is told when the row comes and goes
 *   EDUPlay.word(key, vars) */
(function () {
  'use strict';
  if (window.EDUPlay) return;
  var KEYS = ['h', 'one', 'one_n', 'pc', 'pc_n', 'two', 'cpu', 'cpu_p', 'solo', 'solo_p', 'own', 'own_n', 'live', 'live_p', 'paper', 'paper_p', 'call', 'call_p', 'lead', 'lead_p', 'many', 'room_help'], WORDS = {
    en: ["How do you want to play?", "Together on this phone", "{a} to {b} people: pass it round", "Together on this computer", "{a} to {b} people take turns", "2 people take turns", "Against the computer", "You play alone", "Alone", "Just you", "Everyone on their own phone", "{a} to {b} people: send a link", "In a live room", "Join with a code, points arrive by themselves", "On paper", "Print it, nobody needs a phone", "On a video call", "You share your screen", "One screen for everyone", "The others need no phone", "How many people play?", "Everyone on their own phone: choose this before the game starts, sign in once with Google and send the link. Your friends need no account. They open the link, type a name and are in the game."],
    hi: ["कैसे खेलना है?", "साथ में, इसी फ़ोन पर", "{a} से {b} लोग, फ़ोन बारी-बारी से दें", "साथ में, इसी कंप्यूटर पर", "{a} से {b} लोग, बारी-बारी से", "2 लोग, बारी-बारी से", "कंप्यूटर के ख़िलाफ़", "आप अकेले खेलते हैं", "अकेले", "सिर्फ़ आप", "सब अपने-अपने फ़ोन पर", "{a} से {b} लोग: लिंक भेजें", "लाइव रूम में", "कोड से जुड़ें, अंक अपने आप आते हैं", "काग़ज़ पर", "प्रिंट करें, फ़ोन नहीं चाहिए", "वीडियो कॉल पर", "आप अपनी स्क्रीन शेयर करते हैं", "सबके लिए एक स्क्रीन", "बाक़ी लोगों को फ़ोन नहीं चाहिए", "कितने लोग खेलेंगे?", "सब अपने-अपने फ़ोन पर: खेल शुरू होने से पहले यह चुनें, एक बार Google से साइन इन करें और लिंक भेजें। दोस्तों को खाता नहीं चाहिए। वे लिंक खोलकर नाम लिखते हैं और खेल में आ जाते हैं।"],
    bn: ["কীভাবে খেলবেন?", "একসঙ্গে, এই ফোনেই", "{a} থেকে {b} জন, ফোন হাতে হাতে", "একসঙ্গে, এই কম্পিউটারেই", "{a} থেকে {b} জন, পালা করে", "2 জন, পালা করে", "কম্পিউটারের সঙ্গে", "আপনি একা খেলেন", "একা", "শুধু আপনি", "সবাই নিজের ফোনে", "{a} থেকে {b} জন: লিংক পাঠান", "লাইভ রুমে", "কোড দিয়ে যোগ দিন, পয়েন্ট নিজে থেকেই আসে", "কাগজে", "প্রিন্ট করুন, ফোন লাগবে না", "ভিডিও কলে", "আপনি স্ক্রিন শেয়ার করেন", "সবার জন্য একটি স্ক্রিন", "বাকিদের ফোন লাগে না", "কতজন খেলবেন?", "সবাই নিজের ফোনে: খেলা শুরুর আগে এটি বেছে নিন, একবার Google দিয়ে সাইন ইন করুন আর লিংক পাঠান। বন্ধুদের অ্যাকাউন্ট লাগে না। তাঁরা লিংক খুলে নাম লিখলেই খেলায় ঢুকে যান।"],
    mr: ["कसे खेळायचे?", "एकत्र, याच फोनवर", "{a} ते {b} जण, फोन हातोहाती द्या", "एकत्र, याच कॉम्प्युटरवर", "{a} ते {b} जण, आळीपाळीने", "2 जण, आळीपाळीने", "कॉम्प्युटरविरुद्ध", "तुम्ही एकटे खेळता", "एकटे", "फक्त तुम्ही", "प्रत्येकजण आपल्या फोनवर", "{a} ते {b} जण: लिंक पाठवा", "लाइव्ह रूममध्ये", "कोडने सामील व्हा, गुण आपोआप येतात", "कागदावर", "प्रिंट करा, फोन लागत नाही", "व्हिडिओ कॉलवर", "तुम्ही स्क्रीन शेअर करता", "सर्वांसाठी एक स्क्रीन", "इतरांना फोन लागत नाही", "किती जण खेळणार?", "प्रत्येकजण आपल्या फोनवर: खेळ सुरू होण्याआधी हे निवडा, एकदा Google ने साइन इन करा आणि लिंक पाठवा. मित्रांना खाते लागत नाही. ते लिंक उघडून नाव लिहितात आणि खेळात येतात."],
    gu: ["કેવી રીતે રમવું છે?", "સાથે, આ જ ફોન પર", "{a} થી {b} લોકો, ફોન વારાફરતી આપો", "સાથે, આ જ કમ્પ્યુટર પર", "{a} થી {b} લોકો, વારાફરતી", "2 લોકો, વારાફરતી", "કમ્પ્યુટર સામે", "તમે એકલા રમો છો", "એકલા", "ફક્ત તમે", "દરેક પોતાના ફોન પર", "{a} થી {b} લોકો: લિંક મોકલો", "લાઇવ રૂમમાં", "કોડથી જોડાઓ, પોઇન્ટ આપમેળે આવે છે", "કાગળ પર", "પ્રિન્ટ કરો, ફોન નથી જોઈતો", "વીડિયો કૉલ પર", "તમે સ્ક્રીન શેર કરો છો", "બધા માટે એક સ્ક્રીન", "બાકીનાને ફોન નથી જોઈતો", "કેટલા લોકો રમશે?", "દરેક પોતાના ફોન પર: રમત શરૂ થાય એ પહેલાં આ પસંદ કરો, એક વાર Google થી સાઇન ઇન કરો અને લિંક મોકલો. મિત્રોને ખાતાની જરૂર નથી. તેઓ લિંક ખોલી, નામ લખીને રમતમાં આવી જાય છે."],
    pa: ["ਕਿਵੇਂ ਖੇਡਣਾ ਹੈ?", "ਇਕੱਠੇ, ਇਸੇ ਫ਼ੋਨ 'ਤੇ", "{a} ਤੋਂ {b} ਜਣੇ, ਫ਼ੋਨ ਵਾਰੀ ਵਾਰੀ ਦਿਓ", "ਇਕੱਠੇ, ਇਸੇ ਕੰਪਿਊਟਰ 'ਤੇ", "{a} ਤੋਂ {b} ਜਣੇ, ਵਾਰੀ ਵਾਰੀ", "2 ਜਣੇ, ਵਾਰੀ ਵਾਰੀ", "ਕੰਪਿਊਟਰ ਦੇ ਖ਼ਿਲਾਫ਼", "ਤੁਸੀਂ ਇਕੱਲੇ ਖੇਡਦੇ ਹੋ", "ਇਕੱਲੇ", "ਸਿਰਫ਼ ਤੁਸੀਂ", "ਸਾਰੇ ਆਪਣੇ ਆਪਣੇ ਫ਼ੋਨ 'ਤੇ", "{a} ਤੋਂ {b} ਜਣੇ: ਲਿੰਕ ਭੇਜੋ", "ਲਾਈਵ ਰੂਮ ਵਿੱਚ", "ਕੋਡ ਨਾਲ ਜੁੜੋ, ਅੰਕ ਆਪਣੇ ਆਪ ਆਉਂਦੇ ਹਨ", "ਕਾਗ਼ਜ਼ 'ਤੇ", "ਪ੍ਰਿੰਟ ਕਰੋ, ਫ਼ੋਨ ਨਹੀਂ ਚਾਹੀਦਾ", "ਵੀਡੀਓ ਕਾਲ 'ਤੇ", "ਤੁਸੀਂ ਆਪਣੀ ਸਕ੍ਰੀਨ ਸਾਂਝੀ ਕਰਦੇ ਹੋ", "ਸਾਰਿਆਂ ਲਈ ਇੱਕ ਸਕ੍ਰੀਨ", "ਬਾਕੀਆਂ ਨੂੰ ਫ਼ੋਨ ਨਹੀਂ ਚਾਹੀਦਾ", "ਕਿੰਨੇ ਜਣੇ ਖੇਡਣਗੇ?", "ਸਾਰੇ ਆਪਣੇ ਆਪਣੇ ਫ਼ੋਨ 'ਤੇ: ਖੇਡ ਸ਼ੁਰੂ ਹੋਣ ਤੋਂ ਪਹਿਲਾਂ ਇਹ ਚੁਣੋ, ਇੱਕ ਵਾਰ Google ਨਾਲ ਸਾਈਨ ਇਨ ਕਰੋ ਅਤੇ ਲਿੰਕ ਭੇਜੋ। ਦੋਸਤਾਂ ਨੂੰ ਖਾਤਾ ਨਹੀਂ ਚਾਹੀਦਾ। ਉਹ ਲਿੰਕ ਖੋਲ੍ਹ ਕੇ ਨਾਮ ਲਿਖਦੇ ਹਨ ਅਤੇ ਖੇਡ ਵਿੱਚ ਆ ਜਾਂਦੇ ਹਨ।"],
    or: ["କିପରି ଖେଳିବେ?", "ଏକାଠି, ଏହି ଫୋନରେ", "{a} ରୁ {b} ଜଣ, ଫୋନ୍ ହାତକୁ ହାତ", "ଏକାଠି, ଏହି କମ୍ପ୍ୟୁଟରରେ", "{a} ରୁ {b} ଜଣ, ପାଳି କରି", "2 ଜଣ, ପାଳି କରି", "କମ୍ପ୍ୟୁଟର ସହ", "ଆପଣ ଏକା ଖେଳନ୍ତି", "ଏକା", "କେବଳ ଆପଣ", "ସମସ୍ତେ ନିଜ ନିଜ ଫୋନରେ", "{a} ରୁ {b} ଜଣ: ଲିଙ୍କ୍ ପଠାନ୍ତୁ", "ଲାଇଭ୍ ରୁମ୍‌ରେ", "କୋଡ୍ ଦେଇ ଯୋଗ ଦିଅନ୍ତୁ, ପଏଣ୍ଟ ଆପେ ଆସେ", "କାଗଜରେ", "ପ୍ରିଣ୍ଟ କରନ୍ତୁ, ଫୋନ୍ ଦରକାର ନାହିଁ", "ଭିଡିଓ କଲ୍‌ରେ", "ଆପଣ ସ୍କ୍ରିନ୍ ସେୟାର୍ କରନ୍ତି", "ସମସ୍ତଙ୍କ ପାଇଁ ଗୋଟିଏ ସ୍କ୍ରିନ୍", "ଅନ୍ୟମାନଙ୍କର ଫୋନ୍ ଦରକାର ନାହିଁ", "କେତେ ଜଣ ଖେଳିବେ?", "ସମସ୍ତେ ନିଜ ନିଜ ଫୋନରେ: ଖେଳ ଆରମ୍ଭ ହେବା ପୂର୍ବରୁ ଏହା ବାଛନ୍ତୁ, ଥରେ Google ରେ ସାଇନ୍ ଇନ୍ କରନ୍ତୁ ଓ ଲିଙ୍କ୍ ପଠାନ୍ତୁ। ସାଙ୍ଗମାନଙ୍କର ଆକାଉଣ୍ଟ ଦରକାର ନାହିଁ। ସେମାନେ ଲିଙ୍କ୍ ଖୋଲି ନାଁ ଲେଖିଲେ ଖେଳରେ ଆସିଯାଆନ୍ତି।"],
    ta: ["எப்படி விளையாடப் போகிறீர்கள்?", "சேர்ந்து, இதே போனில்", "{a} முதல் {b} பேர், போனைக் கை மாற்றி", "சேர்ந்து, இதே கணினியில்", "{a} முதல் {b} பேர், மாறி மாறி", "2 பேர், மாறி மாறி", "கணினிக்கு எதிராக", "நீங்கள் தனியாக", "தனியாக", "நீங்கள் மட்டும்", "அவரவர் போனில்", "{a} முதல் {b} பேர்: இணைப்பை அனுப்புங்கள்", "நேரலை அறையில்", "குறியீட்டால் சேரலாம், புள்ளிகள் தானாக வரும்", "தாளில்", "அச்சிடுங்கள், போன் வேண்டாம்", "வீடியோ அழைப்பில்", "நீங்கள் திரையைப் பகிர்கிறீர்கள்", "ஒரே திரை போதும்", "மற்றோருக்குப் போன் வேண்டாம்", "எத்தனை பேர் விளையாடுகிறீர்கள்?", "அவரவர் போனில்: ஆட்டம் தொடங்கும் முன் இதைத் தேர்ந்தெடுத்து, ஒருமுறை Google மூலம் உள்நுழைந்து, இணைப்பை அனுப்புங்கள். நண்பர்களுக்குக் கணக்கு தேவையில்லை. இணைப்பைத் திறந்து பெயரை எழுதினால் போதும், ஆட்டத்தில் சேர்ந்துவிடுவார்கள்."],
    te: ["ఎలా ఆడాలనుకుంటున్నారు?", "కలిసి, ఇదే ఫోన్‌లో", "{a} నుండి {b} మంది, ఫోన్ చేతులు మారుస్తూ", "కలిసి, ఇదే కంప్యూటర్‌లో", "{a} నుండి {b} మంది, వంతులవారీగా", "ఇద్దరు, వంతులవారీగా", "కంప్యూటర్‌తో", "మీరు ఒక్కరే ఆడతారు", "ఒక్కరే", "మీరు మాత్రమే", "ఎవరి ఫోన్‌లో వారు", "{a} నుండి {b} మంది: లింక్ పంపండి", "లైవ్ రూమ్‌లో", "కోడ్‌తో చేరండి, పాయింట్లు తామే వస్తాయి", "కాగితంపై", "ప్రింట్ చేయండి, ఫోన్ అక్కర్లేదు", "వీడియో కాల్‌లో", "మీరు స్క్రీన్ షేర్ చేస్తారు", "అందరికీ ఒకే స్క్రీన్", "మిగతావారికి ఫోన్ అక్కర్లేదు", "ఎంతమంది ఆడతారు?", "ఎవరి ఫోన్‌లో వారు: ఆట మొదలయ్యే ముందు దీన్ని ఎంచుకుని, ఒకసారి Google తో సైన్ ఇన్ చేసి, లింక్ పంపండి. స్నేహితులకు ఖాతా అక్కర్లేదు. వారు లింక్ తెరిచి పేరు రాస్తే చాలు, ఆటలో చేరతారు."],
    kn: ["ಹೇಗೆ ಆಡಬೇಕು?", "ಒಟ್ಟಿಗೆ, ಇದೇ ಫೋನ್‌ನಲ್ಲಿ", "{a} ರಿಂದ {b} ಜನ, ಫೋನ್ ಕೈಯಿಂದ ಕೈಗೆ", "ಒಟ್ಟಿಗೆ, ಇದೇ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿ", "{a} ರಿಂದ {b} ಜನ, ಸರದಿಯಂತೆ", "2 ಜನ, ಸರದಿಯಂತೆ", "ಕಂಪ್ಯೂಟರ್ ವಿರುದ್ಧ", "ನೀವು ಒಬ್ಬರೇ ಆಡುತ್ತೀರಿ", "ಒಬ್ಬರೇ", "ನೀವು ಮಾತ್ರ", "ಎಲ್ಲರೂ ತಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ", "{a} ರಿಂದ {b} ಜನ: ಲಿಂಕ್ ಕಳುಹಿಸಿ", "ಲೈವ್ ರೂಮ್‌ನಲ್ಲಿ", "ಕೋಡ್‌ನಿಂದ ಸೇರಿ, ಅಂಕಗಳು ತಾವಾಗಿಯೇ ಬರುತ್ತವೆ", "ಕಾಗದದಲ್ಲಿ", "ಮುದ್ರಿಸಿ, ಫೋನ್ ಬೇಡ", "ವೀಡಿಯೊ ಕರೆಯಲ್ಲಿ", "ನೀವು ಪರದೆ ಹಂಚಿಕೊಳ್ಳುತ್ತೀರಿ", "ಎಲ್ಲರಿಗೂ ಒಂದೇ ಪರದೆ", "ಉಳಿದವರಿಗೆ ಫೋನ್ ಬೇಡ", "ಎಷ್ಟು ಜನ ಆಡುತ್ತೀರಿ?", "ಎಲ್ಲರೂ ತಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ: ಆಟ ಶುರುವಾಗುವ ಮೊದಲು ಇದನ್ನು ಆರಿಸಿ, ಒಮ್ಮೆ Google ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿ, ಲಿಂಕ್ ಕಳುಹಿಸಿ. ಸ್ನೇಹಿತರಿಗೆ ಖಾತೆ ಬೇಡ. ಅವರು ಲಿಂಕ್ ತೆರೆದು ಹೆಸರು ಬರೆದರೆ ಸಾಕು, ಆಟಕ್ಕೆ ಸೇರುತ್ತಾರೆ."],
    ml: ["എങ്ങനെ കളിക്കണം?", "ഒരുമിച്ച്, ഈ ഫോണിൽ തന്നെ", "{a} മുതൽ {b} പേർ, ഫോൺ കൈമാറി", "ഒരുമിച്ച്, ഈ കമ്പ്യൂട്ടറിൽ തന്നെ", "{a} മുതൽ {b} പേർ, ഊഴമനുസരിച്ച്", "2 പേർ, ഊഴമനുസരിച്ച്", "കമ്പ്യൂട്ടറിനെതിരെ", "നിങ്ങൾ ഒറ്റയ്ക്ക്", "ഒറ്റയ്ക്ക്", "നിങ്ങൾ മാത്രം", "എല്ലാവരും സ്വന്തം ഫോണിൽ", "{a} മുതൽ {b} പേർ: ലിങ്ക് അയയ്ക്കൂ", "ലൈവ് റൂമിൽ", "കോഡ് ഉപയോഗിച്ച് ചേരാം, പോയിന്റ് തനിയെ വരും", "കടലാസിൽ", "പ്രിന്റ് ചെയ്യൂ, ഫോൺ വേണ്ട", "വീഡിയോ കോളിൽ", "നിങ്ങൾ സ്ക്രീൻ പങ്കിടുന്നു", "എല്ലാവർക്കും ഒരു സ്ക്രീൻ", "മറ്റുള്ളവർക്ക് ഫോൺ വേണ്ട", "എത്ര പേർ കളിക്കുന്നു?", "എല്ലാവരും സ്വന്തം ഫോണിൽ: കളി തുടങ്ങുന്നതിനു മുമ്പ് ഇത് തിരഞ്ഞെടുത്ത്, ഒരു തവണ Google ഉപയോഗിച്ച് സൈൻ ഇൻ ചെയ്ത്, ലിങ്ക് അയയ്ക്കൂ. കൂട്ടുകാർക്ക് അക്കൗണ്ട് വേണ്ട. അവർ ലിങ്ക് തുറന്ന് പേര് എഴുതിയാൽ മതി, കളിയിൽ ചേരും."],
    ur: ["کیسے کھیلنا ہے؟", "ساتھ میں، اسی فون پر", "{a} سے {b} لوگ، فون باری باری دیں", "ساتھ میں، اسی کمپیوٹر پر", "{a} سے {b} لوگ، باری باری", "2 لوگ، باری باری", "کمپیوٹر کے خلاف", "آپ اکیلے کھیلتے ہیں", "اکیلے", "صرف آپ", "سب اپنے اپنے فون پر", "{a} سے {b} لوگ: لنک بھیجیں", "لائیو روم میں", "کوڈ سے شامل ہوں، پوائنٹس خود آتے ہیں", "کاغذ پر", "پرنٹ کریں، فون نہیں چاہیے", "ویڈیو کال پر", "آپ اپنی اسکرین شیئر کرتے ہیں", "سب کے لیے ایک اسکرین", "باقی لوگوں کو فون نہیں چاہیے", "کتنے لوگ کھیلیں گے؟", "سب اپنے اپنے فون پر: کھیل شروع ہونے سے پہلے یہ چنیں، ایک بار Google سے سائن اِن کریں اور لنک بھیجیں۔ دوستوں کو اکاؤنٹ نہیں چاہیے۔ وہ لنک کھول کر نام لکھتے ہیں اور کھیل میں آ جاتے ہیں۔"]
  };
  var ICON = { one: '📱', cpu: '🤖', solo: '🙂', own: '🔗', room: '🔗', live: '📡', paper: '📝', call: '💻', lead: '🖥️' };
  var CSS = '.wtp{margin:0 0 10px}.wtp[hidden]{display:none}.wtp h2{font-size:1rem;margin:0 0 8px}.wtp-in{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.wtp-in:has(>:only-child){grid-template-columns:minmax(0,1fr)}p.wtp-b{min-height:0;padding:7px 10px;background:none;border-style:dashed}p.wtp-b .wtp-i{font-size:1.1rem}.join-help h2{font-size:1.1rem;margin:0 0 6px}.join-help p{margin:0;max-width:70ch}.join-help p+p{margin-top:8px}' +
    '.wtp-b{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 8px;align-items:center;text-align:start;margin:0;padding:7px 10px;min-height:52px;border:1.5px solid var(--glass-line,var(--border));border-radius:14px;background:var(--surface);color:var(--text);font:inherit}' +
    'button.wtp-b{cursor:pointer}button.wtp-b:hover{border-color:var(--primary)}.wtp-b[aria-pressed=true]{border-color:var(--primary);background:color-mix(in srgb,var(--primary) 14%,var(--surface))}' +
    '.wtp-i{font-size:1.25rem;line-height:1}.wtp-b b{display:block;font-size:.9rem;line-height:1.25}.wtp-b small{display:block;font-size:.78rem;line-height:1.3;color:var(--muted)}.wtp-b[aria-pressed=true] small{color:var(--text)}.wtp-b b,.wtp-b small{overflow-wrap:break-word;min-width:0}.wtp-b>:last-child{min-width:0}' +
    ':root:not([lang=en]) .wtp-b b{line-height:1.4}:root:not([lang=en]) .wtp-b small{line-height:1.45}:root[lang=ur] .wtp-b b,:root[lang=ur] .wtp-b small{line-height:1.8}' +
    '.wtp-in>:last-child:nth-child(odd){grid-column:1/-1}.wtp-c{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:8px 0 0;font-size:.9rem;font-weight:600}.wtp-c button{min-width:46px;min-height:40px;padding:4px 12px;border:1.5px solid var(--border);border-radius:12px;background:var(--surface);color:var(--text);font:inherit;font-weight:700;cursor:pointer}.wtp-c button[aria-pressed=true]{border-color:var(--primary);background:color-mix(in srgb,var(--primary) 14%,var(--surface))}' +
    '@media (max-width:699px){.wtp h2{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}@media (max-width:360px){.wtp-b{padding:6px 8px;gap:0 6px}.wtp-b b{font-size:.86rem}.wtp-b small{font-size:.75rem}}@media (max-width:420px){:root:is([lang=ta],[lang=ml]) .wtp-b b{font-size:.8rem}:root:is([lang=ta],[lang=ml]) .wtp-b small{font-size:.72rem}}' +
    '@media (min-width:700px){.wtp{margin-bottom:14px}.wtp-in{grid-template-columns:repeat(var(--n,2),minmax(0,1fr));gap:10px}.wtp-in>:last-child:nth-child(odd){grid-column:auto}.wtp-b{padding:9px 14px;gap:0 12px;min-height:58px}.wtp-i{font-size:1.5rem}.wtp-b b{font-size:1rem}.wtp-b small{font-size:.86rem}}';
  function word(k, v) {
    var s = (WORDS[window.EDU && EDU.lang] || WORDS.en)[KEYS.indexOf(k)] || ''; return v ? s.replace(/\{(\w)\}/g, function (m, x) { return v[x] !== undefined ? v[x] : m; }) : s;
  }
  function still() { return document.hidden || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  /* the last touch: when the row folds away the page moves up, and a quick second tap must not hit what has just come under the finger */
  var last = null, guard = null;
  document.addEventListener('pointerdown', function (e) { last = { x: e.clientX, y: e.clientY, el: e.target.closest && e.target.closest('button,a,[role=button]'), t: Date.now() }; }, true);
  document.addEventListener('click', function (e) {
    var g = guard; if (!g || !e.isTrusted || !e.clientY) return; if (Date.now() > g.until) { guard = null; return; }
    var b = e.target.closest && e.target.closest('button,a,[role=button]'); if (b && b !== g.el && Math.abs(e.clientX - g.x) < 40 && Math.abs(e.clientY - g.y) < 40) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  function EDUPlay(o) {
    var el = EDU.el, ways = o.ways.slice(), box = el('section', { class: 'wtp no-print no-table no-room', role: 'group', hidden: true }), was = '', hear = [], me, first = true, fold = null, old = !!(o.over && o.over());
    if (!document.getElementById('wtp-css')) { var c = el('style', { id: 'wtp-css' }); c.textContent = CSS; document.head.appendChild(c); }
    if (o.box) o.box.appendChild(box); else if (o.before) o.before.before(box);
    function here() { return ways.filter(function (w) { return !((w.id === 'room' || w.id === 'live') && !(window.EDULive && EDULive.on)) && !(w.off && w.off()); }); }
    function pc() { return window.matchMedia && matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)').matches; }
    function title(w) { return w.title ? w.title() : word(w.id === 'one' && pc() ? 'pc' : w.id === 'room' ? 'own' : w.id); }
    function sub(w) {
      if (w.sub) return w.sub(); var n = w.n && { a: EDU.fmt(w.n[0]), b: EDU.fmt(w.n[1]) };
      if (w.id === 'one') return !n ? '' : w.n[0] === w.n[1] ? word('two') : word(pc() ? 'pc_n' : 'one_n', n);
      if ((w.id === 'own' || w.id === 'room') && n && w.n[0] === w.n[1]) return word('own_n').replace(/\{a\}.*\{b\}/, n.b).replace(/^2 మంది/, 'ఇద్దరు');      /* two people, not "2 to 2" */
      return w.id === 'own' || w.id === 'room' ? (n ? word('own_n', n) : word('own_n').replace(/^[^:]*:\s*./, function (m) { return m.slice(-1).toUpperCase(); })) : word(w.id + '_p');      /* no numbers: "Send a link" */
    }
    function go(w, n) { w.pick(n); draw(); }
    function draw() {
      if (old && !o.over()) old = false;
      var on = old || !(o.begun && o.begun()), list = here(), now = o.now ? o.now() : '', n = o.count ? o.count() : 0, k = [EDU.lang, on, now, n, pc(), list.map(function (w) { return w.id + title(w) + sub(w); })].join('|');
      if (k === was) return; was = k;
      if (on) {
        var had = box.contains(document.activeElement) && document.activeElement.getAttribute('data-w'), one = list.filter(function (w) { return w.id === 'one' && now === 'one' && w.counts && w.counts.length > 1; })[0];
        box.setAttribute('aria-label', word('h'));
        box.replaceChildren(list.length > 1 ? el('h2', { text: word('h') }) : '', el('div', { class: 'wtp-in', style: { '--n': list.length } }, list.map(function (w) {
          var s = sub(w), kids = [el('span', { class: 'wtp-i', 'aria-hidden': 'true', text: ICON[w.id] || '👥' }), el('span', {}, el('b', { text: title(w) }), s ? el('small', { text: s }) : '')];
          return list.length > 1 && w.pick ? el('button', { type: 'button', class: 'wtp-b', id: w.dom || 'wtp-' + w.id, 'data-w': w.id, 'aria-pressed': w.id === 'room' || w.id === 'live' ? null : String(w.id === now), onclick: function () { if (w.id !== now || old) go(w); } }, kids) : el('p', { class: 'wtp-b', id: 'wtp-' + w.id }, kids);
        })), one ? el('div', { class: 'wtp-c', role: 'group', 'aria-label': word('many') }, el('span', { text: word('many') }), one.counts.map(function (c) { return el('button', { type: 'button', id: 'wtp-n' + c, 'data-w': 'n' + c, 'aria-pressed': String(c === n), text: EDU.fmt(c), onclick: function () { if (o.count() !== c || old) go(one, c); } }); })) : '');
        if (had) { var f = box.querySelector('[data-w="' + had + '"]'); if (f) f.focus({ preventScroll: true }); }
      }
      if (on !== me.shown) {
        me.shown = on; if (fold) { fold.cancel(); fold = null; }
        if (!on && !first && list.length > 1 && box.offsetHeight && last && Date.now() - last.t < 1500) guard = { x: last.x, y: last.y, el: last.el, until: last.t + 550 };
        if (on || first || still() || !box.animate || !box.offsetHeight) box.hidden = !on;
        else { box.style.overflow = 'hidden'; fold = box.animate([{ height: box.offsetHeight + 'px', opacity: 1 }, { height: 0, opacity: 0, marginBottom: 0 }], { duration: 200, easing: 'ease-out' }); var a = fold; a.onfinish = a.oncancel = function () { box.style.overflow = ''; if (fold === a) fold = null; if (!me.shown) box.hidden = true; }; }
        hear.forEach(function (f) { f(on); });
      }
      first = false; size();
    }
    /* wtp-on only while the row can really be seen: in a room it is out of sight, and a board must not grow under a finger later on */
    function size() { var b = document.body.style, on = !!(me.shown && box.offsetParent), v = (on ? box.offsetHeight + 10 : 0) + 'px'; document.body.classList.toggle('wtp-on', on); if (b.getPropertyValue('--wtp-h') !== v) b.setProperty('--wtp-h', v); }
    me = { shown: null, el: box, draw: draw, add: function (w, f) { ways.push(w); if (f) hear.push(f); was = ''; draw(); if (f) f(me.shown); help(); } };
    function help() {      /* "How do my friends join?" in the Help part ([data-join]): the words of this screen, and separate phones only while they are possible */
      var h = document.querySelector('[data-join]'), a = h && h.querySelector('[data-i18n=friends_a]'), r = here().filter(function (w) { return w.id === 'room' || w.id === 'live'; })[0]; if (!h) return;
      if (a && pc()) a.textContent = a.textContent.split(word('one')).join(word('pc'));
      if (r) (document.getElementById('join-room') || h.appendChild(el('p', { id: 'join-room' }))).textContent = word('room_help').replace(word('own'), title(r));
    }
    function soon() { setTimeout(draw, 0); setTimeout(draw, 450); }
    ['click', 'keyup', 'pointerup', 'change'].forEach(function (e) { document.addEventListener(e, soon); });
    draw(); help(); EDU.onLang(function () { draw(); help(); }); if (window.ResizeObserver) new ResizeObserver(size).observe(box); return me;
  }
  EDUPlay.word = word; window.EDUPlay = EDUPlay;
})();
