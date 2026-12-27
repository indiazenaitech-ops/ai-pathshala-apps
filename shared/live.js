/* AI Pathshala Apps: window.EDULive, the small door to the live rooms. An app loads only this file; the rest (Firebase, sign-in, room code, QR,
 * words in 12 languages) is loaded when somebody presses "Play live" or opens a link with #room=<code>. Until then nothing goes online.
 *   EDULive.on      true when the button may be shown. LIVE below stays false until the owner has published firebase/firestore.rules with rooms/{code};
 *                   on localhost and with ?mock=1 it is always on, in Demo mode (tabs of one browser, nothing online).
 *   EDULive.button(fn)      the "Play live" button with one line about it, or null while live rooms are off
 *   EDULive.open(box, ready, back)   loads everything into the page ("One moment", or a message with "Try again"), then ready(); back() = the way out
 *   EDULive.head(back)      the line above the host's room: title and the way back
 *   EDULive.table(o)        a board game for several phones (shared/table.js): puts the button into o.button and the room above o.before. o = {slug, game, button, before}
 *   EDULive.word(key)       live_h, live_p, live_back, live_off, live_retry, tb_h, tb_p in the language of the page
 *   EDULive.code()  true when the address is that of a room · EDULive.load() → Promise (window.EDURoomUI is there) */
(function () {
  'use strict';
  var LIVE = false, TRIAL = /[?&]live=1(&|$)/.test(location.search);       /* ?live=1: real rooms for a test before the button is shown to everybody */
  var KEYS = ['live_h', 'live_p', 'live_back', 'live_off', 'live_retry', 'tb_h', 'tb_p'], more = [], WORDS = {
    en: ["Play live", "Everyone joins with a code. Answers and scores arrive by themselves, and you decide who sees what.", "Play without a room", "The live part did not load. Please check the internet connection.", "Try again", "Play from separate phones", "Everyone plays on their own phone, near or far. You open a room and send the link."],
    hi: ["लाइव खेलें", "सब लोग एक कोड से जुड़ते हैं। जवाब और अंक अपने आप आते हैं, और किसे क्या दिखे यह आप तय करते हैं।", "बिना रूम के खेलें", "लाइव वाला हिस्सा नहीं खुला। इंटरनेट जाँचें।", "दोबारा कोशिश करें", "अलग-अलग फ़ोन से खेलें", "हर कोई अपने फ़ोन पर खेलता है, चाहे पास हो या दूर। आप एक रूम खोलकर लिंक भेजते हैं।"],
    bn: ["লাইভ খেলুন", "সবাই একটি কোড দিয়ে যোগ দেয়। উত্তর ও পয়েন্ট নিজে থেকেই আসে, আর কে কী দেখবে তা আপনি ঠিক করেন।", "রুম ছাড়া খেলুন", "লাইভ অংশটি খোলেনি। ইন্টারনেট দেখে নিন।", "আবার চেষ্টা করুন", "আলাদা আলাদা ফোন থেকে খেলুন", "কাছে বা দূরে, সবাই নিজের ফোনে খেলে। আপনি একটি রুম খুলে লিংক পাঠান।"],
    mr: ["लाइव्ह खेळा", "सगळे एका कोडने सामील होतात. उत्तरे आणि गुण आपोआप येतात, आणि कोणाला काय दिसेल ते तुम्ही ठरवता.", "रूमशिवाय खेळा", "लाइव्ह भाग उघडला नाही. इंटरनेट तपासा.", "पुन्हा प्रयत्न करा", "वेगवेगळ्या फोनवरून खेळा", "जवळ असो वा दूर, प्रत्येकजण स्वतःच्या फोनवर खेळतो. तुम्ही रूम उघडून लिंक पाठवता."],
    gu: ["લાઇવ રમો", "બધા એક કોડથી જોડાય છે. જવાબો અને પોઇન્ટ આપમેળે આવે છે, અને કોને શું દેખાય તે તમે નક્કી કરો છો.", "રૂમ વગર રમો", "લાઇવ ભાગ ખૂલ્યો નહીં. ઇન્ટરનેટ તપાસો.", "ફરી પ્રયત્ન કરો", "અલગ અલગ ફોનથી રમો", "પાસે હોય કે દૂર, દરેક પોતાના ફોન પર રમે છે. તમે રૂમ ખોલીને લિંક મોકલો છો."],
    pa: ["ਲਾਈਵ ਖੇਡੋ", "ਸਾਰੇ ਇੱਕ ਕੋਡ ਨਾਲ ਜੁੜਦੇ ਹਨ। ਜਵਾਬ ਅਤੇ ਅੰਕ ਆਪਣੇ ਆਪ ਆਉਂਦੇ ਹਨ, ਅਤੇ ਕਿਸ ਨੂੰ ਕੀ ਦਿਖੇ ਇਹ ਤੁਸੀਂ ਤੈਅ ਕਰਦੇ ਹੋ।", "ਰੂਮ ਤੋਂ ਬਿਨਾਂ ਖੇਡੋ", "ਲਾਈਵ ਹਿੱਸਾ ਨਹੀਂ ਖੁੱਲ੍ਹਿਆ। ਇੰਟਰਨੈੱਟ ਦੇਖੋ।", "ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ", "ਵੱਖ-ਵੱਖ ਫ਼ੋਨਾਂ ਤੋਂ ਖੇਡੋ", "ਨੇੜੇ ਹੋਵੇ ਜਾਂ ਦੂਰ, ਹਰ ਕੋਈ ਆਪਣੇ ਫ਼ੋਨ ਉੱਤੇ ਖੇਡਦਾ ਹੈ। ਤੁਸੀਂ ਰੂਮ ਖੋਲ੍ਹ ਕੇ ਲਿੰਕ ਭੇਜਦੇ ਹੋ।"],
    or: ["ଲାଇଭ୍ ଖେଳନ୍ତୁ", "ସମସ୍ତେ ଗୋଟିଏ କୋଡ୍ ଦେଇ ଯୋଗ ଦିଅନ୍ତି। ଉତ୍ତର ଓ ପଏଣ୍ଟ ଆପେ ଆସେ, ଆଉ କିଏ କ'ଣ ଦେଖିବ ତାହା ଆପଣ ଠିକ୍ କରନ୍ତି।", "ରୁମ୍ ବିନା ଖେଳନ୍ତୁ", "ଲାଇଭ୍ ଅଂଶ ଖୋଲିଲା ନାହିଁ। ଇଣ୍ଟରନେଟ୍ ଯାଞ୍ଚ କରନ୍ତୁ।", "ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ", "ଅଲଗା ଅଲଗା ଫୋନରୁ ଖେଳନ୍ତୁ", "ପାଖରେ ହେଉ ବା ଦୂରରେ, ସମସ୍ତେ ନିଜ ଫୋନରେ ଖେଳନ୍ତି। ଆପଣ ଗୋଟିଏ ରୁମ୍ ଖୋଲି ଲିଙ୍କ୍ ପଠାନ୍ତି।"],
    ta: ["நேரலையில் விளையாடுங்கள்", "அனைவரும் ஒரு குறியீட்டால் சேர்கிறார்கள். பதில்களும் புள்ளிகளும் தானாக வரும், யார் எதைப் பார்க்கலாம் என்பதை நீங்கள் முடிவு செய்கிறீர்கள்.", "அறை இல்லாமல் விளையாடு", "நேரலைப் பகுதி திறக்கவில்லை. இணைய இணைப்பைச் சரிபார்க்கவும்.", "மீண்டும் முயல்க", "தனித்தனி போன்களில் விளையாடு", "அருகில் இருந்தாலும் தொலைவில் இருந்தாலும் ஒவ்வொருவரும் தங்கள் போனில் விளையாடலாம். நீங்கள் ஒரு அறையைத் திறந்து இணைப்பை அனுப்புங்கள்."],
    te: ["లైవ్‌గా ఆడండి", "అందరూ ఒక కోడ్‌తో చేరతారు. జవాబులు, పాయింట్లు తామే వస్తాయి, ఎవరికి ఏది కనిపించాలో మీరే నిర్ణయిస్తారు.", "రూమ్ లేకుండా ఆడండి", "లైవ్ భాగం తెరుచుకోలేదు. ఇంటర్నెట్ సరిచూడండి.", "మళ్లీ ప్రయత్నించండి", "వేర్వేరు ఫోన్ల నుండి ఆడండి", "దగ్గరున్నా దూరమున్నా ఎవరి ఫోన్‌లో వారు ఆడతారు. మీరు రూమ్ తెరిచి లింక్ పంపండి."],
    kn: ["ಲೈವ್ ಆಗಿ ಆಡಿ", "ಎಲ್ಲರೂ ಒಂದು ಕೋಡ್‌ನಿಂದ ಸೇರುತ್ತಾರೆ. ಉತ್ತರಗಳು ಮತ್ತು ಅಂಕಗಳು ತಾವಾಗಿಯೇ ಬರುತ್ತವೆ, ಯಾರಿಗೆ ಏನು ಕಾಣಬೇಕು ಎಂದು ನೀವು ನಿರ್ಧರಿಸುತ್ತೀರಿ.", "ರೂಮ್ ಇಲ್ಲದೆ ಆಡಿ", "ಲೈವ್ ಭಾಗ ತೆರೆಯಲಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ.", "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ", "ಬೇರೆ ಬೇರೆ ಫೋನ್‌ಗಳಿಂದ ಆಡಿ", "ಹತ್ತಿರವಿರಲಿ, ದೂರವಿರಲಿ, ಪ್ರತಿಯೊಬ್ಬರೂ ತಮ್ಮ ಫೋನ್‌ನಲ್ಲೇ ಆಡುತ್ತಾರೆ. ನೀವು ರೂಮ್ ತೆರೆದು ಲಿಂಕ್ ಕಳುಹಿಸಿ."],
    ml: ["ലൈവായി കളിക്കൂ", "എല്ലാവരും ഒരു കോഡ് ഉപയോഗിച്ച് ചേരുന്നു. ഉത്തരങ്ങളും പോയിന്റും തനിയെ വരും, ആർക്ക് എന്ത് കാണാം എന്ന് നിങ്ങൾ തീരുമാനിക്കും.", "റൂം ഇല്ലാതെ കളിക്കൂ", "ലൈവ് ഭാഗം തുറന്നില്ല. ഇന്റർനെറ്റ് പരിശോധിക്കുക.", "വീണ്ടും ശ്രമിക്കുക", "വെവ്വേറെ ഫോണുകളിൽ കളിക്കൂ", "അടുത്തായാലും അകലെയായാലും ഓരോരുത്തരും സ്വന്തം ഫോണിൽ കളിക്കുന്നു. നിങ്ങൾ ഒരു റൂം തുറന്ന് ലിങ്ക് അയയ്ക്കൂ."],
    ur: ["لائیو کھیلیں", "سب ایک کوڈ سے شامل ہوتے ہیں۔ جواب اور پوائنٹس خود آ جاتے ہیں، اور کسے کیا نظر آئے یہ آپ طے کرتے ہیں۔", "روم کے بغیر کھیلیں", "لائیو حصہ نہیں کھلا۔ انٹرنیٹ دیکھ لیں۔", "دوبارہ کوشش کریں", "الگ الگ فون سے کھیلیں", "پاس ہوں یا دور، ہر کوئی اپنے فون پر کھیلتا ہے۔ آپ ایک روم کھول کر لنک بھیجتے ہیں۔"]
  };
  var me = document.currentScript && document.currentScript.src, base = me ? me.replace(/live\.js.*$/, '') : '../../shared/', p = null;
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /[?&]mock=1/.test(location.search);
  function script(f) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = base + f + '.js'; s.onload = ok; s.onerror = function () { s.remove(); no(new Error('offline')); }; document.head.appendChild(s); }); }
  function word(k) { return (WORDS[window.EDU && EDU.lang] || WORDS.en)[KEYS.indexOf(k)] || ''; }
  function btn(id, k, cls, fn, pre) { return EDU.el('button', { type: 'button', class: 'btn ' + cls, id: id, text: (pre || '') + word(k), onclick: fn }); }
  window.EDU_ROOMS = LIVE || TRIAL;
  window.EDULive = {
    on: local || ((LIVE || TRIAL) && /^https?:$/.test(location.protocol)),
    word: word,
    button: function (fn) { return window.EDULive.on ? EDU.el('div', { class: 'edu-live', style: { marginTop: '14px' } }, btn('live', 'live_h', '', fn, '📡 '), EDU.el('p', { class: 'muted small', style: { margin: '8px auto 0', maxWidth: '46ch' }, text: word('live_p') })) : null; },
    open: function (box, ready, back) {
      box.replaceChildren(EDU.el('section', { class: 'card' }, EDU.el('p', { class: 'mb0', 'aria-live': 'polite', text: '…' })));
      return window.EDULive.load().then(ready, function () { box.replaceChildren(EDU.el('section', { class: 'card stack' }, EDU.el('p', { class: 'callout warning', id: 'live-off', text: word('live_off') }), EDU.el('div', { class: 'row' }, btn('live-retry', 'live_retry', 'btn-primary', function () { window.EDULive.open(box, ready, back); }), back ? btn('live-back', 'live_back', '', back, '← ') : null))); });
    },
    head: function (back, key) { return EDU.el('div', { class: 'room-head' }, EDU.el('h2', { text: '📡 ' + word(key || 'live_h') }), btn('live-back', 'live_back', 'btn-sm', back, '← ')); },
    table: function (o) {
      if (!window.EDULive.on) return;
      var store = EDU.store(o.slug), box = EDU.el('div', { id: 'table', hidden: true }), hole = o.button, b = document.body.classList; o.before.before(box); more = ['table-strings', 'table'];
      function button() { hole.replaceChildren(btn('tb-open', 'tb_h', '', open, '📡 ')); hole.firstChild.title = word('tb_p'); }
      function close() { store.set('table', false); window.EDUTable.close(); box.replaceChildren(); box.hidden = true; b.remove('table-lobby'); o.game.leave(); scrollTo(0, 0); }
      function open() {
        var person = window.EDULive.code(); if (!person) store.set('table', true); box.hidden = false; b.add('table-lobby'); scrollTo(0, 0);
        window.EDULive.open(box, function () { window.EDUTable.open(box, { slug: o.slug, game: o.game, title: function () { return EDU.t('app_title'); }, back: close }); }, person ? null : function () { store.set('table', false); box.replaceChildren(); box.hidden = true; b.remove('table-lobby'); });
      }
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
