/* AI Pathshala Apps: window.EDULive, the small door to the live rooms. An app loads only this file; the rest (Firebase, sign-in, room code, QR,
 * words in 12 languages) is loaded when somebody presses "Play live" or opens a link with #room=<code>. Until then nothing goes online.
 *   EDULive.on      true when the button may be shown. LIVE below stays false until the owner has published firebase/firestore.rules with rooms/{code};
 *                   on localhost and with ?mock=1 it is always on, in Demo mode (tabs of one browser, nothing online).
 *   EDULive.button(fn)      the "Play live" button with one line about it, or null while live rooms are off
 *   EDULive.open(box, ready, back, key)   loads everything into the page, then ready(); back() = the way out. The host (back is given) sees at once what happens:
 *                           the heading (key as in head) and the three steps; a guest "One moment…"; without internet a message with "Try again"
 *   EDULive.steps(n, nodes) the three steps of a host, "sign in, send the link, start": step n is the one to do now, with nodes in it · EDULive.step(n, tag) one of them as a heading
 *   EDULive.head(back)      the line above the host's room: title and the way back
 *   EDULive.table(o)        a board game for several phones (shared/table.js): puts the button into o.button and the room above o.before. o = {slug, game, play, button, before}
 *                           play = what EDUPlay() gave (shared/play.js): the row of choices at the start gets "Everyone on their own phone" by itself
 *   EDULive.word(key)       live_h, live_p, live_back, live_off, live_retry, tb_h, tb_p, s1, s1p, s2, s3, moment in the language of the page
 *   EDULive.code()  true when the address is that of a room · EDULive.load() → Promise (window.EDURoomUI is there) */
(function () {
  'use strict';
  var LIVE = false, TRIAL = /[?&]live=1(&|$)/.test(location.search);       /* ?live=1: real rooms for a test before the button is shown to everybody */
  var KEYS = ['live_h', 'live_p', 'live_back', 'live_off', 'live_retry', 'tb_h', 'tb_p', 's1', 's1p', 's2', 's3', 'moment'], more = [], WORDS = {
    en: ["Play live", "Everyone joins with a code. Answers and scores arrive by themselves, and you decide who sees what.", "Play without a room", "The live part did not load. Please check the internet connection.", "Try again", "Everyone on their own phone", "Everyone plays on their own phone, near or far. You open a room and send the link.", "Sign in once with Google", "So that only you can run the room. The others need no account.", "Send the link", "Start when everyone is in the list", "One moment…"],
    hi: ["लाइव खेलें", "सब लोग एक कोड से जुड़ते हैं। जवाब और अंक अपने आप आते हैं, और किसे क्या दिखे यह आप तय करते हैं।", "बिना रूम के खेलें", "लाइव वाला हिस्सा नहीं खुला। इंटरनेट जाँचें।", "दोबारा कोशिश करें", "सब अपने-अपने फ़ोन पर", "हर कोई अपने फ़ोन पर खेलता है, चाहे पास हो या दूर। आप एक रूम खोलकर लिंक भेजते हैं।", "एक बार Google से साइन इन करें", "ताकि रूम सिर्फ़ आप चला सकें। बाक़ी लोगों को खाता नहीं चाहिए।", "लिंक भेजें", "सब लोग सूची में आ जाएँ, तब शुरू करें", "एक पल…"],
    bn: ["লাইভ খেলুন", "সবাই একটি কোড দিয়ে যোগ দেয়। উত্তর ও পয়েন্ট নিজে থেকেই আসে, আর কে কী দেখবে তা আপনি ঠিক করেন।", "রুম ছাড়া খেলুন", "লাইভ অংশটি খোলেনি। ইন্টারনেট দেখে নিন।", "আবার চেষ্টা করুন", "সবাই নিজের ফোনে", "কাছে বা দূরে, সবাই নিজের ফোনে খেলে। আপনি একটি রুম খুলে লিংক পাঠান।", "একবার Google দিয়ে সাইন ইন করুন", "যাতে রুমটি শুধু আপনিই চালাতে পারেন। বাকিদের অ্যাকাউন্ট লাগে না।", "লিংক পাঠান", "সবাই তালিকায় এলে শুরু করুন", "একটু অপেক্ষা করুন…"],
    mr: ["लाइव्ह खेळा", "सगळे एका कोडने सामील होतात. उत्तरे आणि गुण आपोआप येतात, आणि कोणाला काय दिसेल ते तुम्ही ठरवता.", "रूमशिवाय खेळा", "लाइव्ह भाग उघडला नाही. इंटरनेट तपासा.", "पुन्हा प्रयत्न करा", "प्रत्येकजण आपल्या फोनवर", "जवळ असो वा दूर, प्रत्येकजण स्वतःच्या फोनवर खेळतो. तुम्ही रूम उघडून लिंक पाठवता.", "एकदा Google ने साइन इन करा", "म्हणजे रूम फक्त तुम्हीच चालवू शकता. इतरांना खाते लागत नाही.", "लिंक पाठवा", "सगळे यादीत आले की सुरू करा", "एक क्षण…"],
    gu: ["લાઇવ રમો", "બધા એક કોડથી જોડાય છે. જવાબો અને પોઇન્ટ આપમેળે આવે છે, અને કોને શું દેખાય તે તમે નક્કી કરો છો.", "રૂમ વગર રમો", "લાઇવ ભાગ ખૂલ્યો નહીં. ઇન્ટરનેટ તપાસો.", "ફરી પ્રયત્ન કરો", "દરેક પોતાના ફોન પર", "પાસે હોય કે દૂર, દરેક પોતાના ફોન પર રમે છે. તમે રૂમ ખોલીને લિંક મોકલો છો.", "એક વાર Google થી સાઇન ઇન કરો", "જેથી રૂમ ફક્ત તમે જ ચલાવી શકો. બીજાઓને ખાતાની જરૂર નથી.", "લિંક મોકલો", "બધા યાદીમાં આવી જાય ત્યારે શરૂ કરો", "એક ક્ષણ…"],
    pa: ["ਲਾਈਵ ਖੇਡੋ", "ਸਾਰੇ ਇੱਕ ਕੋਡ ਨਾਲ ਜੁੜਦੇ ਹਨ। ਜਵਾਬ ਅਤੇ ਅੰਕ ਆਪਣੇ ਆਪ ਆਉਂਦੇ ਹਨ, ਅਤੇ ਕਿਸ ਨੂੰ ਕੀ ਦਿਖੇ ਇਹ ਤੁਸੀਂ ਤੈਅ ਕਰਦੇ ਹੋ।", "ਰੂਮ ਤੋਂ ਬਿਨਾਂ ਖੇਡੋ", "ਲਾਈਵ ਹਿੱਸਾ ਨਹੀਂ ਖੁੱਲ੍ਹਿਆ। ਇੰਟਰਨੈੱਟ ਦੇਖੋ।", "ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ", "ਸਾਰੇ ਆਪਣੇ ਆਪਣੇ ਫ਼ੋਨ 'ਤੇ", "ਨੇੜੇ ਹੋਵੇ ਜਾਂ ਦੂਰ, ਹਰ ਕੋਈ ਆਪਣੇ ਫ਼ੋਨ ਉੱਤੇ ਖੇਡਦਾ ਹੈ। ਤੁਸੀਂ ਰੂਮ ਖੋਲ੍ਹ ਕੇ ਲਿੰਕ ਭੇਜਦੇ ਹੋ।", "ਇੱਕ ਵਾਰ Google ਨਾਲ ਸਾਈਨ ਇਨ ਕਰੋ", "ਤਾਂ ਜੋ ਰੂਮ ਸਿਰਫ਼ ਤੁਸੀਂ ਚਲਾ ਸਕੋ। ਬਾਕੀਆਂ ਨੂੰ ਖਾਤੇ ਦੀ ਲੋੜ ਨਹੀਂ।", "ਲਿੰਕ ਭੇਜੋ", "ਸਾਰੇ ਸੂਚੀ ਵਿੱਚ ਆ ਜਾਣ, ਤਾਂ ਸ਼ੁਰੂ ਕਰੋ", "ਇੱਕ ਪਲ…"],
    or: ["ଲାଇଭ୍ ଖେଳନ୍ତୁ", "ସମସ୍ତେ ଗୋଟିଏ କୋଡ୍ ଦେଇ ଯୋଗ ଦିଅନ୍ତି। ଉତ୍ତର ଓ ପଏଣ୍ଟ ଆପେ ଆସେ, ଆଉ କିଏ କ'ଣ ଦେଖିବ ତାହା ଆପଣ ଠିକ୍ କରନ୍ତି।", "ରୁମ୍ ବିନା ଖେଳନ୍ତୁ", "ଲାଇଭ୍ ଅଂଶ ଖୋଲିଲା ନାହିଁ। ଇଣ୍ଟରନେଟ୍ ଯାଞ୍ଚ କରନ୍ତୁ।", "ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ", "ସମସ୍ତେ ନିଜ ନିଜ ଫୋନରେ", "ପାଖରେ ହେଉ ବା ଦୂରରେ, ସମସ୍ତେ ନିଜ ଫୋନରେ ଖେଳନ୍ତି। ଆପଣ ଗୋଟିଏ ରୁମ୍ ଖୋଲି ଲିଙ୍କ୍ ପଠାନ୍ତି।", "ଥରେ Google ରେ ସାଇନ୍ ଇନ୍ କରନ୍ତୁ", "ତାହେଲେ ରୁମ୍‌ଟି କେବଳ ଆପଣ ଚଲାଇପାରିବେ। ଅନ୍ୟମାନଙ୍କୁ ଆକାଉଣ୍ଟ ଦରକାର ନାହିଁ।", "ଲିଙ୍କ୍ ପଠାନ୍ତୁ", "ସମସ୍ତେ ତାଲିକାକୁ ଆସିଗଲେ ଆରମ୍ଭ କରନ୍ତୁ", "ଟିକିଏ ଅପେକ୍ଷା କରନ୍ତୁ…"],
    ta: ["நேரலையில் விளையாடுங்கள்", "அனைவரும் ஒரு குறியீட்டால் சேர்கிறார்கள். பதில்களும் புள்ளிகளும் தானாக வரும், யார் எதைப் பார்க்கலாம் என்பதை நீங்கள் முடிவு செய்கிறீர்கள்.", "அறை இல்லாமல் விளையாடு", "நேரலைப் பகுதி திறக்கவில்லை. இணைய இணைப்பைச் சரிபார்க்கவும்.", "மீண்டும் முயல்க", "அவரவர் போனில்", "அருகில் இருந்தாலும் தொலைவில் இருந்தாலும் ஒவ்வொருவரும் தங்கள் போனில் விளையாடலாம். நீங்கள் ஒரு அறையைத் திறந்து இணைப்பை அனுப்புங்கள்.", "ஒருமுறை Google மூலம் உள்நுழையவும்", "அப்போது அறையை நீங்கள் மட்டுமே நடத்த முடியும். மற்றவர்களுக்குக் கணக்கு வேண்டாம்.", "இணைப்பை அனுப்புங்கள்", "அனைவரும் பட்டியலில் வந்ததும் தொடங்குங்கள்", "ஒரு நிமிடம்…"],
    te: ["లైవ్‌గా ఆడండి", "అందరూ ఒక కోడ్‌తో చేరతారు. జవాబులు, పాయింట్లు తామే వస్తాయి, ఎవరికి ఏది కనిపించాలో మీరే నిర్ణయిస్తారు.", "రూమ్ లేకుండా ఆడండి", "లైవ్ భాగం తెరుచుకోలేదు. ఇంటర్నెట్ సరిచూడండి.", "మళ్లీ ప్రయత్నించండి", "ఎవరి ఫోన్‌లో వారు", "దగ్గరున్నా దూరమున్నా ఎవరి ఫోన్‌లో వారు ఆడతారు. మీరు రూమ్ తెరిచి లింక్ పంపండి.", "ఒకసారి Google తో సైన్ ఇన్ చేయండి", "అప్పుడు రూమ్‌ను మీరు మాత్రమే నడపగలరు. మిగతావారికి ఖాతా అవసరం లేదు.", "లింక్ పంపండి", "అందరూ జాబితాలోకి వచ్చాక మొదలుపెట్టండి", "ఒక్క క్షణం…"],
    kn: ["ಲೈವ್ ಆಗಿ ಆಡಿ", "ಎಲ್ಲರೂ ಒಂದು ಕೋಡ್‌ನಿಂದ ಸೇರುತ್ತಾರೆ. ಉತ್ತರಗಳು ಮತ್ತು ಅಂಕಗಳು ತಾವಾಗಿಯೇ ಬರುತ್ತವೆ, ಯಾರಿಗೆ ಏನು ಕಾಣಬೇಕು ಎಂದು ನೀವು ನಿರ್ಧರಿಸುತ್ತೀರಿ.", "ರೂಮ್ ಇಲ್ಲದೆ ಆಡಿ", "ಲೈವ್ ಭಾಗ ತೆರೆಯಲಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ.", "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ", "ಎಲ್ಲರೂ ತಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ", "ಹತ್ತಿರವಿರಲಿ, ದೂರವಿರಲಿ, ಪ್ರತಿಯೊಬ್ಬರೂ ತಮ್ಮ ಫೋನ್‌ನಲ್ಲೇ ಆಡುತ್ತಾರೆ. ನೀವು ರೂಮ್ ತೆರೆದು ಲಿಂಕ್ ಕಳುಹಿಸಿ.", "ಒಮ್ಮೆ Google ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿ", "ಆಗ ರೂಮ್ ಅನ್ನು ನೀವು ಮಾತ್ರ ನಡೆಸಬಹುದು. ಉಳಿದವರಿಗೆ ಖಾತೆ ಬೇಡ.", "ಲಿಂಕ್ ಕಳುಹಿಸಿ", "ಎಲ್ಲರೂ ಪಟ್ಟಿಗೆ ಬಂದ ಮೇಲೆ ಆರಂಭಿಸಿ", "ಒಂದು ಕ್ಷಣ…"],
    ml: ["ലൈവായി കളിക്കൂ", "എല്ലാവരും ഒരു കോഡ് ഉപയോഗിച്ച് ചേരുന്നു. ഉത്തരങ്ങളും പോയിന്റും തനിയെ വരും, ആർക്ക് എന്ത് കാണാം എന്ന് നിങ്ങൾ തീരുമാനിക്കും.", "റൂം ഇല്ലാതെ കളിക്കൂ", "ലൈവ് ഭാഗം തുറന്നില്ല. ഇന്റർനെറ്റ് പരിശോധിക്കുക.", "വീണ്ടും ശ്രമിക്കുക", "എല്ലാവരും സ്വന്തം ഫോണിൽ", "അടുത്തായാലും അകലെയായാലും ഓരോരുത്തരും സ്വന്തം ഫോണിൽ കളിക്കുന്നു. നിങ്ങൾ ഒരു റൂം തുറന്ന് ലിങ്ക് അയയ്ക്കൂ.", "ഒരു തവണ Google ഉപയോഗിച്ച് സൈൻ ഇൻ ചെയ്യുക", "അപ്പോൾ റൂം നിങ്ങൾക്ക് മാത്രമേ നടത്താനാകൂ. മറ്റുള്ളവർക്ക് അക്കൗണ്ട് വേണ്ട.", "ലിങ്ക് അയയ്ക്കൂ", "എല്ലാവരും പട്ടികയിൽ എത്തിയാൽ തുടങ്ങൂ", "ഒരു നിമിഷം…"],
    ur: ["لائیو کھیلیں", "سب ایک کوڈ سے شامل ہوتے ہیں۔ جواب اور پوائنٹس خود آ جاتے ہیں، اور کسے کیا نظر آئے یہ آپ طے کرتے ہیں۔", "روم کے بغیر کھیلیں", "لائیو حصہ نہیں کھلا۔ انٹرنیٹ دیکھ لیں۔", "دوبارہ کوشش کریں", "سب اپنے اپنے فون پر", "پاس ہوں یا دور، ہر کوئی اپنے فون پر کھیلتا ہے۔ آپ ایک روم کھول کر لنک بھیجتے ہیں۔", "ایک بار Google سے سائن اِن کریں", "تاکہ روم صرف آپ چلا سکیں۔ باقی لوگوں کو اکاؤنٹ کی ضرورت نہیں۔", "لنک بھیجیں", "سب لوگ فہرست میں آ جائیں تو شروع کریں", "ایک لمحہ…"]
  };
  var me = document.currentScript && document.currentScript.src, base = me ? me.replace(/live\.js.*$/, '') : '../../shared/', p = null;
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /[?&]mock=1/.test(location.search);
  function script(f) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = base + f + '.js'; s.onload = ok; s.onerror = function () { s.remove(); no(new Error('offline')); }; document.head.appendChild(s); }); }
  function word(k) { return (WORDS[window.EDU && EDU.lang] || WORDS.en)[KEYS.indexOf(k)] || ''; }
  function btn(id, k, cls, fn, pre) { return EDU.el('button', { type: 'button', class: 'btn ' + cls, id: id, text: (pre || '') + word(k), onclick: fn }); }
  /* the look of what stands there before room.css has arrived */
  function style() {
    if (document.getElementById('live-css')) return;
    document.head.appendChild(EDU.el('style', { id: 'live-css', text: '.room-head{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:0 0 12px}.room-head h2{margin:0;font-size:1.25rem}' +
      '.live-steps{list-style:none;margin:0;padding:0;display:grid;gap:14px}.live-steps>li{color:var(--muted)}.live-steps>.now{color:var(--text)}.ls-h{display:flex;gap:10px;align-items:center;margin:0;font-size:1.05rem;font-weight:700;line-height:1.3}' +
      '.ls-n{flex:none;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;border:2px solid var(--border);font-weight:800}.now .ls-n,h2 .ls-n{border-color:var(--primary);color:var(--text)}' +
      '.ls-b{margin:8px 0 0;margin-inline-start:42px;display:grid;gap:10px}.ls-b>*{margin:0}.ls-b .btn{max-width:100%}[dir=rtl] .ls-h{line-height:1.9}@media (max-width:480px){.ls-b{margin-inline-start:0}}' }));
  }
  function step(n, tag, done) { style(); return EDU.el(tag || 'p', { class: 'ls-h' }, EDU.el('span', { class: 'ls-n', 'aria-hidden': 'true', text: done ? '✓' : String(n) }), EDU.el('span', { text: word('s' + n) })); }
  function steps(n, nodes) { return EDU.el('ol', { class: 'live-steps' }, [1, 2, 3].map(function (i) { return EDU.el('li', { class: i === n ? 'now' : i < n ? 'done' : '', 'aria-current': i === n ? 'step' : null }, step(i, 'p', i < n), i === n ? EDU.el('div', { class: 'ls-b' }, nodes) : null); })); }
  /* step 1 while the page is still finding out whether this person is signed in */
  function moment() { return EDU.el('p', { class: 'muted', id: 'live-moment', role: 'status', text: word('moment') }); }
  /* A button that is pressed goes away with its screen. The focus then goes on to the beginning of the next screen, or back to the button that opened the room: a screen
   * reader reads it, and the Tab key carries on there. Only between the screens of the room itself: what happens inside the game (#room-game) is the game's own */
  var was = null, spot = null, tap = null, due = 0;
  function there(x) { return !!(x && x.isConnected && x.getClientRects().length); }
  function mine(e) { var x = e.target; was = spot && spot.contains(x) && !(x.closest && x.closest('.room-game')) ? x : null; if (e.type === 'click') tap = { el: x, at: Date.now() }; }
  function land(last) {
    due = 0; var a = document.activeElement; if (!was || there(was) || (a && a !== document.body && there(a))) return;
    var x = ['.live-steps .now .ls-h', '#room-panel', '#room-invite', '.room-bar', '#room-msg', '.room-head h2'].map(function (s) { return spot.querySelector(s); }).concat(document.getElementById('tb-open'), document.getElementById('live')).filter(there)[0];
    if (!x) { if (last !== true) setTimeout(function () { land(true); }, 500); return; }
    was = null; if (x.id !== 'tb-open' && x.id !== 'live') { x.setAttribute('tabindex', '-1'); x.style.outline = 'none'; } x.focus({ preventScroll: true });
  }
  function follow(box) {
    if (tap && Date.now() - tap.at < 1500) was = tap.el;
    if (spot === box) return; if (!spot) { document.addEventListener('click', mine, true); document.addEventListener('focusin', mine); } spot = box;
    if (window.MutationObserver) new MutationObserver(function () { if (was && !due) due = setTimeout(land, 250); }).observe(box, { childList: true, subtree: true });
  }
  document.addEventListener('click', function (e) { if (!spot) tap = { el: e.target, at: Date.now() }; }, true);
  window.EDU_ROOMS = LIVE || TRIAL;
  window.EDULive = {
    on: local || ((LIVE || TRIAL) && /^https?:$/.test(location.protocol)),
    word: word, step: step, steps: steps, moment: moment,
    button: function (fn) { return window.EDULive.on ? EDU.el('div', { class: 'edu-live', style: { marginTop: '14px' } }, btn('live', 'live_h', '', fn, '📡 '), EDU.el('p', { class: 'muted small', style: { margin: '8px auto 0', maxWidth: '46ch' }, text: word('live_p') })) : null; },
    open: function (box, ready, back, key) {
      follow(box);
      if (back) box.replaceChildren(window.EDULive.head(back, key), EDU.el('section', { class: 'card stack room-in' }, steps(1, [EDU.el('p', { text: word('s1p') }), moment()])));
      else { style(); box.replaceChildren(EDU.el('section', { class: 'card room-in' }, moment())); }
      return window.EDULive.load().then(ready, function () { box.replaceChildren(EDU.el('section', { class: 'card stack' }, EDU.el('p', { class: 'callout warning', id: 'live-off', text: word('live_off') }), EDU.el('div', { class: 'row' }, btn('live-retry', 'live_retry', 'btn-primary', function () { window.EDULive.open(box, ready, back, key); }), back ? btn('live-back', 'live_back', '', back, '← ') : null))); });
    },
    head: function (back, key) { style(); return EDU.el('div', { class: 'room-head' }, EDU.el('h2', { text: '📡 ' + word(key || 'live_h') }), btn('live-back', 'live_back', 'btn-sm', back, '← ')); },
    table: function (o) {
      if (!window.EDULive.on) return;
      var store = EDU.store(o.slug), box = EDU.el('div', { id: 'table', hidden: true }), hole = o.button, b = document.body.classList; o.before.before(box); more = ['table-strings', 'table'];
      /* with the row of choices (shared/play.js) the way in stands there; the button is for a game that is going on, when the row is away */
      function button() { if (!hole) return; hole.replaceChildren(o.play && o.play.shown ? '' : btn('tb-open', 'tb_h', '', open, '📡 ')); if (hole.firstChild && hole.firstChild.title === '') hole.firstChild.title = word('tb_p'); }
      function close() { store.set('table', false); window.EDUTable.close(); box.replaceChildren(); box.hidden = true; b.remove('table-lobby'); o.game.leave(); scrollTo(0, 0); }
      function open() {
        var person = window.EDULive.code(); if (!person) store.set('table', true); box.hidden = false; b.add('table-lobby'); scrollTo(0, 0);
        window.EDULive.open(box, function () { window.EDUTable.open(box, { slug: o.slug, game: o.game, title: function () { return EDU.t('app_title'); }, back: close }); }, person ? null : function () { store.set('table', false); box.replaceChildren(); box.hidden = true; b.remove('table-lobby'); }, 'tb_h');
      }
      if (o.play) o.play.add({ id: 'room', dom: 'tb-open', n: [o.game.min, o.game.max], pick: open }, button);
      /* a finger that presses Start twice: the button has gone and the board stands there now. The second press was not meant for it, so it makes no turn (the same on the way out of the room) */
      var tap = null; document.addEventListener('click', function (e) {
        if (!e.isTrusted || !e.detail) return; var wait = b.contains('table-lobby');
        if (tap && tap.wait && !wait && e.timeStamp - tap.at < 500 && Math.abs(e.clientX - tap.x) < 40 && Math.abs(e.clientY - tap.y) < 40 && !tap.el.getClientRects().length) { e.preventDefault(); e.stopImmediatePropagation(); return; }
        tap = { at: e.timeStamp, x: e.clientX, y: e.clientY, el: e.target, wait: wait };
      }, true);
      button(); EDU.onLang(button); addEventListener('hashchange', function () { if (window.EDULive.code()) location.reload(); });
      if (window.EDULive.code() || store.get('table', false) === true) open();
    },
    code: function () { return /^#room=/.test(location.hash); },
    load: function () {
      if (p) return p;
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = base + 'room.css'; document.head.appendChild(css);
      p = ['firebase-config', 'cloud-mock', 'cloud', window.QRGen ? null : 'qr', 'room', 'room-strings', 'room-ui'].concat(more).reduce(function (a, f) { return f ? a.then(function () { return script(f); }) : a; }, Promise.resolve());
      p.catch(function () { p = null; css.remove(); });
      return p;
    }
  };
})();
