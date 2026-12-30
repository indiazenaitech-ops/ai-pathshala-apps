/* Everything the home page, the AI assistant, shows and says in English and Hindi. The other ten languages: lang/<code>.js, plain
   data with the same texts plus the words people use when they ask; addLang() loads one. Tool names and descriptions come
   from the site's catalog. {n} is the number of tools, {about} the same rounded down to a five. After a change here:
   node tools/build_ai.js (it writes these words into the page's HTML as well). */
import { SITE } from './own.js';
export const SHELVES = ['learn-ai', 'everyday', 'business', 'marketing', 'teacher-tools', 'study-skills', 'math', 'science', 'coding', 'languages', 'data', 'digital-safety', 'games', 'team'];
const first = (d, stop = '.') => {      /* the first sentence; "incl." and the like do not end one */
  const re = /[.।۔:;](?=\s|$)/g; let m, out = d;
  while ((m = re.exec(d))) { const h = d.slice(0, m.index); if (/(^|[\s(])(incl|e\.g|i\.e|etc|vs|approx|no|rs)$/i.test(h)) continue; if (h.length > 23) out = h; break; }
  return out.replace(/[.।۔:;,]$/, '') + stop;
};

const end = (t, stop = '.') => /[.?!।۔؟]$/.test(t) ? t : t + stop;      /* a title may end with its own question mark */

/* the typeface of each language, and the short mark on its button at the top of the page */
export const FONTS = { en: 'Anek Latin', hi: 'Anek Devanagari', mr: 'Anek Devanagari', bn: 'Anek Bangla', gu: 'Anek Gujarati', pa: 'Anek Gurmukhi', or: 'Anek Odia', ta: 'Anek Tamil', te: 'Anek Telugu', kn: 'Anek Kannada', ml: 'Anek Malayalam', ur: 'Noto Nastaliq Urdu' };
export const MARK = { en: 'EN', hi: 'हिं', bn: 'বাং', mr: 'मरा', gu: 'ગુજ', pa: 'ਪੰ', or: 'ଓଡ଼ି', ta: 'தமி', te: 'తెలు', kn: 'ಕನ್ನ', ml: 'മല', ur: 'اردو' };

export const STR = {
  en: {
    rupees: 'rupees', times: 'times', og: 'Just say what you need',
    ui: {
      talk: 'Talk', explore: 'Explore', learn: 'Learn', more: 'More', speak: 'Speak', placeholder: 'Ask me, or tap the mic', send: 'Send', sound_on: 'Voice replies on', sound_off: 'Voice replies off',
      listening: 'Listening', thinking: 'Looking', heard: 'You', open: 'Open', open_x: n => 'Open ' + n, clear: 'Start again', prev: 'Previous card', next: 'Next card', hear: 'Hear this card', as_list: 'See as a list', groups: 'Categories', motion: 'Moving cards and pictures', motion_on: 'Turn on movement', as_cards: 'See as cards', back_more: 'Back to More', copied: 'Copied', page_fail: 'This page did not load. Check the internet and open it again.', list_h: n => 'All ' + n + ' tools', close: 'Close',
      up: 'Previous shelf', down: 'Next shelf', of: (a, b) => a + ' of ' + b, loc: 'Pick my language by location', loc_wait: 'Finding your place. We do not receive it.', loc_no: 'Your place could not be found. Choose a language here.', drag: 'Drag to spin. Swipe up or down for another shelf.', watch: 'Watch', new_tab: 'opens YouTube',
      learn_h: 'Learn how AI really works', follow: 'Follow us for new free lessons', learn_p: 'Full lessons in plain language, free on our YouTube channel.', course: 'Start the free AI course', course_p: 'Hands-on activities, step by step, with a certificate at the end.', all_videos: 'All videos', guides: 'Guides', min: n => n + ' min',
      more_h: 'AI Pathshala', more_p: '{n} free tools in 12 Indian languages. No sign-up, no ads. Your files stay on your device.', schools: 'For schools', business: 'For businesses', about: 'About us', contact: 'Contact', privacy: 'Privacy', signin: 'Sign in', all_tools: 'All tools as a list', classic: 'All topics on one page', my_tools: 'My tools', langs_h: 'This site in your language', visits: '{n} visitors so far',
      gate_h: 'Meet your AI assistant.', only: 'Talk only (for blind people)', only_touch: 'Touch and speak', only_x: 'Close', reader: 'I use a screen reader', reader_on: 'Screen reader mode is on. My own voice is off. Type your question in the box, or open “{explore}” for all the tools in a plain list.', start: 'Start', start_quiet: 'Start without sound', theme: 'Light / dark theme', again: 'Say it again', speak_in: 'Speak in English', skip: 'Skip', replay: 'Hear the introduction',
      voice_note: 'Speech is turned into text by your browser, which may use its maker’s online service. Everything else happens on this device. Your words are sent on only if you are asked first and say yes.', no3d: 'This browser cannot draw the 3D cards, so here they are as links.',
      app_name: 'AI Pathshala Assistant',
      page_desc: 'Say or type what you need in English or Hindi and get the right free tool: PDF, photo, GST bill, resume, EMI and more. No sign-up, no ads.', faq_h: 'About the assistant', load_fail: 'The tool list did not load. Check the internet and open the page again.'
    },
    faq: [
      ['What can I ask it?', 'Tell it the job in your own words, such as “make a rent receipt” or “make my PDF smaller”, and it brings the right tool from {n}. It also works out GST, EMI, percentages and age, and finds video lessons on AI and technology.'],
      ['Is this like ChatGPT?', 'No. It is a small helper that runs inside this page. It matches your words to our tools and lessons and does sums. It does not write essays or answer general questions.'],
      ['Which languages does it understand?', 'You can speak or type in English, Hindi or a mix of both. The tools themselves work in 12 Indian languages.'],
      ['Does it cost anything?', 'No. The assistant and all the tools are free, with no sign-up and no ads.'],
      ['Is my voice recorded?', 'We never receive or keep your voice. Your browser turns speech into text, and some browsers, such as Chrome, use their maker’s online service for that. You can always type instead.']
    ],
    greet: h => (h < 5 ? 'Up late?' : h < 12 ? 'Good morning.' : h < 17 ? 'Good afternoon.' : 'Good evening.') + ' What do you need to get done?',
    try: ['Make a GST bill', '18% GST on 4,500', 'Make my PDF smaller', 'How does UPI work?', 'Surprise me'],
    micBlocked: 'The microphone is blocked. Allow it from the icon in the address bar, or type to me instead.', micNone: 'This browser cannot listen. Chrome, Edge and Safari can. You can type to me here.', micNet: 'I could not reach the speech service. Check the internet, or type to me.', notHeard: 'I did not catch that. Tap the mic and try once more.',
    empty: 'Tell me the job, for example: make a rent receipt.', switched: 'Back to English. What do you need?', opening: 'Opening it now.', onlyN: n => 'There ' + (n === 1 ? 'is only 1 card' : 'are only ' + n + ' cards') + ' here. Which one?', more: 'Here are some others.', noMore: 'Those are all the good matches I have.',
    hello: 'Hello! Tell me what you need to get done, and I will bring you the right tool.', thanks: 'Happy to help. What is next?', who: 'I am the AI Pathshala assistant. I run inside this page. I find the right free tool, do quick sums, and point you to a lesson.',
    can: () => 'Tell me a job and I will find the right tool. I also work out GST, EMI, percentages and age, and I can show you lessons on AI.',
    time: d => 'It is ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) + '.', date: d => 'Today is ' + d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '.',
    surprise: (t, d) => 'Try ' + end(t) + ' ' + first(d), explore: n => 'Here is the whole library, all ' + n + ' tools. Spin it.', learn: 'Here are the lessons.', course: 'The free AI course is this way.', menu: 'Here is the menu.', category: (c, n) => c + ': ' + n + ' tools. Spin through them.',
    lesson: (t, m) => (m ? 'There is a ' + m + ' minute lesson on that: ' : 'There is a short video on that: ') + t.replace(/[?.!]?$/, m => m || '.'), nearly: 'I am not sure I got that. Did you mean one of these?', unknown: 'I do not have a tool for that yet. Tell me the job in a few words, like “rent receipt” or “resize a photo”.',
    best: (t, d, n) => end(t) + ' ' + first(d) + ' ' + (n === 1 ? 'One other fits too.' : n + ' others fit too.'), only: (t, d) => end(t) + ' ' + first(d),
    gstAdd: (r, a, x, t, g) => (g ? 'At 18%, the usual rate, GST on ' : r + '% GST on ') + a + ' is ' + x + '. The total is ' + t + '.', gstOut: (r, a, b, x, g) => a + ' with ' + r + '% GST inside' + (g ? ', the usual rate,' : '') + ' is ' + b + ' plus ' + x + ' tax.',
    emi: (p, r, n, e, i) => 'For ' + p + ' at ' + r + '% over ' + n + ' months, the EMI is ' + e + '. You pay ' + i + ' in interest.', outOf: (a, b, p) => a + ' out of ' + b + ' is ' + p + '%.', pctOf: (p, a, r) => p + '% of ' + a + ' is ' + r + '.',
    age: (y, m, d) => 'That makes the age ' + y + ' years, ' + m + ' months and ' + d + ' days today.', sum: (e, v) => e + ' = ' + v, divZero: 'That divides by zero, so there is no answer.',
    cats: { 'learn-ai': 'Learn AI', everyday: 'Everyday tools', business: 'Work & business', marketing: 'Marketing & creators', 'teacher-tools': 'Teacher tools', 'study-skills': 'Study skills', math: 'Maths', science: 'Science', coding: 'Coding', languages: 'Languages & reading', data: 'Data & analytics', 'digital-safety': 'Digital safety', games: 'Games & fun', team: 'Team games' }
  },
  hi: {
    rupees: 'रुपये', times: 'गुणा', og: 'बस काम बताइए',
    ui: {
      talk: 'बात करें', explore: 'देखें', learn: 'सीखें', more: 'मेन्यू', speak: 'बोलिए', placeholder: 'पूछिए, या माइक दबाइए', send: 'भेजें', sound_on: 'आवाज़ में जवाब चालू', sound_off: 'आवाज़ में जवाब बंद',
      listening: 'सुन रहा हूँ', thinking: 'ढूँढ रहा हूँ', heard: 'आप', open: 'खोलें', open_x: n => n + ' खोलें', clear: 'फिर से शुरू', prev: 'पिछला कार्ड', next: 'अगला कार्ड', hear: 'यह कार्ड सुनें', as_list: 'सूची में देखें', groups: 'श्रेणियाँ', motion: 'चलते हुए कार्ड और चित्र', motion_on: 'कार्ड चलते हुए दिखाइए', as_cards: 'कार्ड में देखें', back_more: 'मेन्यू पर वापस', copied: 'कॉपी हो गया', page_fail: 'यह पेज नहीं खुला। इंटरनेट देखकर फिर से खोलिए।', list_h: n => 'सभी ' + n + ' टूल', close: 'बंद करें',
      up: 'पिछली शेल्फ़', down: 'अगली शेल्फ़', of: (a, b) => b + ' में से ' + a, loc: 'मेरी जगह से भाषा चुनें', loc_wait: 'आपकी जगह देख रहा हूँ। यह हमें नहीं मिलती।', loc_no: 'जगह पता नहीं चली। भाषा यहाँ चुनिए।', drag: 'घुमाने के लिए खींचिए। दूसरी शेल्फ़ के लिए ऊपर या नीचे स्वाइप कीजिए।', watch: 'देखें', new_tab: 'YouTube पर खुलेगा',
      learn_h: 'AI असल में कैसे काम करता है', follow: 'नए मुफ़्त पाठों के लिए हमें फ़ॉलो करें', learn_p: 'आसान भाषा में पूरे पाठ, हमारे YouTube चैनल पर मुफ़्त।', course: 'मुफ़्त AI कोर्स शुरू करें', course_p: 'एक-एक कदम, खुद करके सीखिए। अंत में प्रमाणपत्र।', all_videos: 'सभी वीडियो', guides: 'गाइड', min: n => n + ' मिनट',
      more_h: 'AI की पाठशाला', more_p: '12 भारतीय भाषाओं में {n} मुफ़्त टूल। न साइन-अप, न विज्ञापन। फ़ाइलें आपके डिवाइस पर ही रहती हैं।', schools: 'स्कूलों के लिए', business: 'बिज़नेस के लिए', about: 'हमारे बारे में', contact: 'संपर्क', privacy: 'गोपनीयता', signin: 'साइन इन', all_tools: 'सभी टूल, सूची में', classic: 'सभी विषय एक पेज पर', my_tools: 'मेरे टूल', langs_h: 'यह साइट आपकी भाषा में', visits: 'अब तक {n} विज़िटर',
      gate_h: 'मिलिए अपने AI सहायक से।', only: 'सिर्फ़ बातचीत (नेत्रहीनों के लिए)', only_touch: 'छूकर बोलें', only_x: 'बंद करें', reader: 'मेरा स्क्रीन रीडर चालू है', reader_on: 'स्क्रीन रीडर मोड चालू है। मेरी अपनी आवाज़ बंद है। बॉक्स में अपना सवाल लिखिए, या सभी टूल की सादी सूची के लिए “{explore}” खोलिए।', start: 'शुरू करें', start_quiet: 'बिना आवाज़ के शुरू करें', theme: 'लाइट / डार्क थीम', again: 'फिर से बोलें', speak_in: 'हिंदी में बोलें', skip: 'आगे बढ़ें', replay: 'परिचय सुनें',
      voice_note: 'आपकी आवाज़ को ब्राउज़र लिखित रूप में बदलता है, और इसके लिए वह अपनी ऑनलाइन सेवा का इस्तेमाल कर सकता है। बाकी सब इसी डिवाइस पर होता है। आपके शब्द कहीं तभी भेजे जाते हैं जब आपसे पहले पूछा जाए और आप हाँ कहें।', no3d: 'यह ब्राउज़र 3D कार्ड नहीं दिखा सकता, इसलिए ये लिंक के रूप में हैं।',
      app_name: 'AI की पाठशाला सहायक',
      page_desc: 'हिंदी या अंग्रेज़ी में बोलिए या लिखिए और सही मुफ़्त टूल पाइए: PDF, फ़ोटो, GST बिल, रिज़्यूमे, EMI और बहुत कुछ। न साइन-अप, न विज्ञापन।', faq_h: 'सहायक के बारे में', load_fail: 'टूल की सूची नहीं खुली। इंटरनेट देखकर पेज फिर से खोलिए।'
    },
    faq: [
      ['इससे क्या पूछ सकते हैं?', 'अपना काम अपने शब्दों में बताइए, जैसे “किराए की रसीद बनानी है” या “PDF छोटी करनी है”। यह {n} टूल में से सही टूल सामने रख देता है। GST, EMI, प्रतिशत और उम्र का हिसाब भी करता है, और AI व तकनीक के वीडियो पाठ भी ढूँढता है।'],
      ['क्या यह ChatGPT जैसा है?', 'नहीं। यह इसी पेज के अंदर चलने वाला एक छोटा सहायक है। यह आपके शब्दों को हमारे टूल और पाठों से मिलाता है और हिसाब करता है। यह निबंध नहीं लिखता और सामान्य ज्ञान के सवालों के जवाब नहीं देता।'],
      ['यह कौन सी भाषाएँ समझता है?', 'आप हिंदी, अंग्रेज़ी या दोनों मिलाकर बोल या लिख सकते हैं। टूल 12 भारतीय भाषाओं में चलते हैं।'],
      ['क्या इसका कोई पैसा लगता है?', 'नहीं। सहायक और सभी टूल मुफ़्त हैं। न साइन-अप, न विज्ञापन।'],
      ['क्या मेरी आवाज़ रिकॉर्ड होती है?', 'आपकी आवाज़ हम तक कभी नहीं आती और हम उसे नहीं रखते। आवाज़ को लिखित रूप में आपका ब्राउज़र बदलता है, और Chrome जैसे कुछ ब्राउज़र इसके लिए अपनी ऑनलाइन सेवा का इस्तेमाल करते हैं। आप चाहें तो लिखकर भी पूछ सकते हैं।']
    ],
    greet: h => (h < 5 ? 'नमस्ते।' : h < 12 ? 'सुप्रभात।' : h < 17 ? 'नमस्ते।' : 'शुभ संध्या।') + ' आज क्या काम करना है?',
    try: ['GST बिल बनाना है', '4,500 पर 18% GST', 'PDF छोटी करनी है', 'UPI कैसे काम करता है?', 'कुछ भी दिखाओ'],
    micBlocked: 'माइक बंद है। ऐड्रेस बार के आइकन से अनुमति दीजिए, या यहाँ लिखिए।', micNone: 'यह ब्राउज़र सुन नहीं सकता। Chrome, Edge या Safari में बोल सकते हैं। यहाँ लिखकर पूछिए।', micNet: 'आवाज़ वाली सेवा तक नहीं पहुँच पाया। इंटरनेट देखिए, या लिखकर पूछिए।', notHeard: 'सुनाई नहीं दिया। माइक दबाकर एक बार फिर बोलिए।',
    empty: 'काम बताइए, जैसे: किराए की रसीद बनानी है।', switched: 'अब हिंदी में बात करते हैं। क्या काम है?', opening: 'अभी खोलता हूँ।', onlyN: n => 'यहाँ सिर्फ़ ' + n + ' कार्ड ' + (n === 1 ? 'है' : 'हैं') + '। कौन सा खोलूँ?', more: 'ये कुछ और हैं।', noMore: 'मेरे पास इतने ही सही टूल हैं।',
    hello: 'नमस्ते! बताइए क्या काम करना है, मैं सही टूल सामने रख दूँगा।', thanks: 'खुशी हुई। और क्या करना है?', who: 'मैं AI की पाठशाला का सहायक हूँ। मैं इसी पेज के अंदर चलता हूँ। सही मुफ़्त टूल ढूँढता हूँ, झटपट हिसाब करता हूँ और पाठ दिखाता हूँ।',
    can: () => 'काम बताइए, मैं सही टूल ढूँढ दूँगा। GST, EMI, प्रतिशत और उम्र का हिसाब भी करता हूँ, और AI के पाठ भी दिखाता हूँ।',
    time: d => { const h = d.getHours(); return 'अभी ' + (h < 4 || h > 19 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : 'शाम') + ' के ' + (h % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0') + ' बजे हैं।'; }, date: d => 'आज ' + d.toLocaleDateString('hi-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' है।',
    surprise: (t, d) => 'यह देखिए: ' + end(t, '।') + ' ' + first(d, '।'), explore: n => 'यह रही पूरी लाइब्रेरी, सभी ' + n + ' टूल। घुमाकर देखिए।', learn: 'ये रहे पाठ।', course: 'मुफ़्त AI कोर्स यहाँ है।', menu: 'यह रहा मेन्यू।', category: (c, n) => c + ': ' + n + ' टूल। घुमाकर देखिए।',
    lesson: (t, m) => (m ? 'इस पर ' + m + ' मिनट का एक पाठ है: ' : 'इस पर एक छोटा वीडियो है: ') + t, nearly: 'ठीक से समझ नहीं आया। क्या इनमें से कुछ चाहिए?', unknown: 'इसके लिए मेरे पास अभी कोई टूल नहीं है। काम दो-तीन शब्दों में बताइए, जैसे “किराए की रसीद” या “फ़ोटो छोटी करनी है”।',
    best: (t, d, n) => end(t, '।') + ' ' + first(d, '।') + ' ' + n + ' और टूल भी काम आ ' + (n === 1 ? 'सकता है।' : 'सकते हैं।'), only: (t, d) => end(t, '।') + ' ' + first(d, '।'),
    gstAdd: (r, a, x, t, g) => a + ' पर ' + r + '% GST' + (g ? ' (आम दर)' : '') + ' ' + x + ' है। कुल ' + t + '।', gstOut: (r, a, b, x, g) => a + ' में ' + r + '% GST' + (g ? ' (आम दर)' : '') + ' शामिल है: मूल रकम ' + b + ' और टैक्स ' + x + '।',
    emi: (p, r, n, e, i) => p + ' पर ' + r + '% ब्याज, ' + n + ' महीने: EMI ' + e + ' होगी। कुल ब्याज ' + i + '।', outOf: (a, b, p) => b + ' में से ' + a + ' यानी ' + p + '%।', pctOf: (p, a, r) => a + ' का ' + p + '% होता है ' + r + '।',
    age: (y, m, d) => 'आज उम्र हुई ' + y + ' साल, ' + m + ' महीने और ' + d + ' दिन।', sum: (e, v) => e + ' = ' + v, divZero: 'शून्य से भाग नहीं हो सकता।',
    cats: { 'learn-ai': 'AI सीखें', everyday: 'रोज़ के काम', business: 'काम और बिज़नेस', marketing: 'मार्केटिंग और क्रिएटर', 'teacher-tools': 'शिक्षकों के टूल', 'study-skills': 'पढ़ाई के तरीके', math: 'गणित', science: 'विज्ञान', coding: 'कोडिंग', languages: 'भाषा और पढ़ना', data: 'डेटा', 'digital-safety': 'डिजिटल सुरक्षा', games: 'खेल', team: 'टीम गेम' }
  }
};

/* a language file is plain data: "{n} tools" becomes a function of n */
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
/* Urdu: numbers keep their own order (18%, ₹4,500, 200 KB, A4, 3D) inside right-to-left text */
export const isolate = (t, l) => (l !== 'ur' || /\u2066/.test(t) ? t : String(t).replace(/(?:₹ ?)?[A-Za-z]*\d(?:[\d,.:/×-]*\d)?%?(?: (?:KB|MB|GB|px|mm|cm)\b|[A-Za-z]+)?/g, m => '\u2066' + m + '\u2069'));
export function fromData(D, l) {
  if (l === 'ur') { const all = (v, k) => (['words', 'ends', 'nums', 'faq', 'og', 'stop'].includes(k) ? v : typeof v === 'string' ? isolate(v, l) : Array.isArray(v) ? v.map(x => all(x)) : Object.fromEntries(Object.entries(v).map(([q, x]) => [q, all(x, q)]))); D = all(D); }
  const put = (t, v) => { const x = fill(t, v); return l === 'ur' ? isolate(x.replace(/[\u2066\u2069]/g, ''), l) : x; };
  const S = D.stop, pick = (a, n) => a[n === 1 ? 0 : 1], usual = g => (g ? D.usual : '');
  /* sums stay left to right inside Urdu */
  const ltr = t => (l === 'ur' && !/\u2066/.test(t) ? '\u2066' + t + '\u2069' : t);
  return Object.assign({}, D, {
    ui: Object.assign({}, D.ui, { open_x: x => put(D.ui.open_x, { x }), list_h: n => put(D.ui.list_h, { n }), of: (a, b) => put(D.ui.of, { a, b }), min: n => put(D.ui.min, { n }) }),
    greet: h => D.greet[h < 5 ? 0 : h < 12 ? 1 : h < 17 ? 2 : 3] + ' ' + D.ask,
    onlyN: n => put(pick(D.onlyN, n), { n }), can: () => D.can,
    time: d => put(D.time, { part: D.parts[d.getHours() < 4 || d.getHours() > 19 ? 0 : d.getHours() < 12 ? 1 : d.getHours() < 16 ? 2 : 3], time: ltr((d.getHours() % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0')) }),
    date: d => put(D.date, { day: D.days[d.getDay()], d: d.getDate(), month: D.months[d.getMonth()], y: d.getFullYear() }),
    surprise: (t, d) => put(D.surprise, { x: end(t, S) + ' ' + first(d, S) }), explore: n => put(D.explore, { n }), category: (c, n) => put(D.category, { c, n }),
    lesson: (t, m) => put(D.lesson[m ? 0 : 1], { t, m }), best: (t, d, n) => end(t, S) + ' ' + first(d, S) + ' ' + put(pick(D.best, n), { n }), only: (t, d) => end(t, S) + ' ' + first(d, S),
    gstAdd: (r, a, x, t, g) => put(D.gstAdd, { r, a, x, t, usual: usual(g) }), gstOut: (r, a, b, x, g) => put(D.gstOut, { r, a, b, x, usual: usual(g) }),
    emi: (p, r, n, e, i) => put(D.emi, { p, r, n, e, i }), outOf: (a, b, p) => put(D.outOf, { a, b, p }), pctOf: (p, a, r) => put(D.pctOf, { p, a, r }), age: (y, m, d) => put(D.age, { y, m, d }),
    sum: (e, v) => ltr(e + ' = ' + v)
  });
}
if (SITE) SITE.patch(STR.en);
export async function addLang(l) { if (!STR[l]) STR[l] = fromData((await import('./lang/' + l + '.js')).default, l); return STR[l]; }
