/* What the recorded voice says. One key, one or more takes, so it does not repeat itself. The owner's PC turns these
   into ai/voice/<lang>/*.mp3 and clips.json (projects/apnipathshala_agent/record.py, ElevenLabs; only changed lines are recorded).
   Keys taken from strings.js are said word for word as shown. "found", "one", "lesson", "surprise" and "shelf" go with an
   answer whose tool name is on the screen. Sums, dates and names cannot be recorded in advance: the device's own voice reads them. */
import { STR } from '../ai/js/strings.js';
const E = STR.en, H = STR.hi;
const intro = hi => hi + ' Welcome to AI Pathshala. I’m your assistant. I have more than 170 free tools here, for bills, photos, PDFs, studies and a lot more. Just tell me what you need to get done.';
const introH = hi => hi + ' AI की पाठशाला में आपका स्वागत है। मैं आपका सहायक हूँ। मेरे पास 170 से ज़्यादा मुफ़्त टूल हैं, बिल, फ़ोटो, PDF, पढ़ाई और बहुत से कामों के लिए। बस बताइए, आज क्या काम करना है?';

export const LINES = {
  en: {
    intro_morning: [intro('Good morning!')], intro_afternoon: [intro('Good afternoon!')], intro_evening: [intro('Good evening!')], intro_late: [intro('Up late? So am I.')],
    back: ['Welcome back! What are we getting done today?', 'Good to see you again. What’s first?', 'Hello again! Tell me the job, and I’ll find the tool.', 'You’re back! What can I help with?'],
    home: ['What do you need to get done?', 'Alright. What’s next?', 'Ready when you are.'],
    found: ['Found it. This one should do the job, and there are others if you swipe.', 'Here you go. The best match is in front.', 'I’ve got a few for you. Start with the first one.', 'Yes, I have that. Take a look.'],
    one: ['Found it. This is the one you need.', 'Here you go. This one does exactly that.'],
    lesson: ['There’s a lesson on that. Here it is.', 'Good question. This video explains it.'],
    surprise: ['How about this one?', 'Try this. I think you’ll like it.', 'Here’s one people often miss.'],
    shelf: ['Here’s that shelf. Give it a spin.', 'All of these are free. Spin through them.'],
    explore: ['Here’s the whole library. Give it a spin.'], learn: [E.learn], course: [E.course], menu: [E.menu],
    hello: [E.hello, 'Hi there! What are we working on?'], thanks: [E.thanks, 'Any time. Anything else?', 'You’re welcome!'], who: [E.who], can: [E.can(179)],
    more: [E.more, 'Sure. Have a look at these.'], noMore: [E.noMore], opening: [E.opening, 'On it.', 'Right away.'],
    unknown: [E.unknown], nearly: [E.nearly], empty: [E.empty], notHeard: [E.notHeard, 'Sorry, I missed that. Tap the mic and say it again.'], micBlocked: [E.micBlocked], micNone: [E.micNone], micNet: [E.micNet], switched: [E.switched], divZero: [E.divZero]
  },
  hi: {
    intro_morning: [introH('सुप्रभात!')], intro_afternoon: [introH('नमस्ते!')], intro_evening: [introH('शुभ संध्या!')], intro_late: [introH('इतनी रात को भी काम? मैं भी जाग रहा हूँ।')],
    back: ['फिर से स्वागत है! आज क्या काम करना है?', 'आपको फिर देखकर अच्छा लगा। पहले क्या करें?', 'आप लौट आए! बताइए, क्या मदद करूँ?'],
    home: ['बताइए, क्या काम करना है?', 'ठीक है। अब क्या करें?', 'मैं तैयार हूँ। बोलिए।'],
    found: ['मिल गया। सबसे सही टूल सामने है, बाकी के लिए स्वाइप कीजिए।', 'यह लीजिए। पहले वाला सबसे सही रहेगा।', 'हाँ, यह मेरे पास है। देखिए।'],
    one: ['मिल गया। आपको यही चाहिए।', 'यह लीजिए। यह ठीक यही काम करता है।'],
    lesson: ['इस पर एक पाठ है। यह रहा।', 'अच्छा सवाल है। यह वीडियो इसे समझाता है।'],
    surprise: ['यह कैसा रहेगा?', 'इसे आज़माइए। आपको पसंद आएगा।'],
    shelf: ['यह रही वह शेल्फ़। घुमाकर देखिए।', 'ये सब मुफ़्त हैं। घुमाकर देखिए।'],
    explore: ['यह रही पूरी लाइब्रेरी। घुमाकर देखिए।'], learn: [H.learn], course: [H.course], menu: [H.menu],
    hello: [H.hello, 'नमस्ते! आज किस काम में मदद करूँ?'], thanks: [H.thanks, 'कोई बात नहीं। कुछ और?'], who: [H.who], can: [H.can(179)],
    more: [H.more, 'ज़रूर। इन्हें भी देखिए।'], noMore: [H.noMore], opening: [H.opening, 'जी, अभी।'],
    unknown: [H.unknown], nearly: [H.nearly], empty: [H.empty], notHeard: [H.notHeard, 'माफ़ कीजिए, समझ नहीं आया। माइक दबाकर फिर से बोलिए।'], micBlocked: [H.micBlocked], micNone: [H.micNone], micNet: [H.micNet], switched: [H.switched], divZero: [H.divZero]
  }
};

/* ---------- one line per tool: exactly the sentence on the screen ("Title. What it does."), made from the site's catalog ----------
   spoken() gives, for each word on the screen, how to say it, so "4 × 6" is heard as "4 by 6" and WHO is not read as "who".
   The number of entries always equals the number of words shown, which keeps the words in time with the voice. */
const WORDS = {
  en: { '×': 'by', '=': 'equals', 'f(x)': 'f of x', '↔': 'to', '₹': 'rupee', '/': 'or', '&': 'and', 'A*': 'A star', 'd–t': 'distance-time', 'v–t': 'velocity-time', 'a–t': 'acceleration-time', 'V–I': 'V I', '2×': 'two times', '4×': 'four times', '22K': '22 karat', DOB: 'date of birth', SD: 'standard deviation',
    px: 'pixels', cm: 'centimetres', KB: 'K B', sq: 'square', ft: 'feet', kg: 'kilos', vs: 'versus', '010': 'zero one zero', '2026-27': '2026 27', 'true/false': 'true or false', 'exam/job': 'exam or job', 'Govt/PSU': 'government or P S U', 'A/B': 'A B', GA4: 'G A 4', incl: 'including' },
  hi: { '×': 'बाय', '=': 'इक्वल्स', 'f(x)': 'एफ़ ऑफ़ एक्स', '↔': 'से', '₹': 'रुपये', '/': 'या', '&': 'और', '—': ',', 'A*': 'ए स्टार', 'd–t': 'दूरी-समय', 'v–t': 'वेग-समय', 'a–t': 'त्वरण-समय', 'V–I': 'V I', '2×': 'दो गुना', '4×': 'चार गुना', '22K': '22 कैरट', KB: 'K B', '30': 'तीस', '010': 'ज़ीरो वन ज़ीरो', '2026-27': 'दो हज़ार छब्बीस सत्ताईस',
    'सही/गलत': 'सही या गलत', 'परीक्षा/नौकरी': 'परीक्षा या नौकरी', 'सरकारी/PSU': 'सरकारी या P S U', 'A/B': 'A B', GA4: 'G A 4' }
};
const NUM_HI = 'शून्य एक दो तीन चार पाँच छह सात आठ नौ दस'.split(' ');
const LETTERS = new Set('WHO US UK SIP EMI UPI ESI LOP NOC BMI APR HRA CTC VCF OMR UTM PPF PSU TC PF RD FD HSN CGST SGST IGST JEE SSC HEX RGB HSL'.split(' ')); LETTERS.delete('HEX');
export function spoken(text, lang) {
  const spell = w => LETTERS.has(w) ? w.split('').join(' ') : w, W = WORDS[lang];
  return text.split(' ').map(tok => {
    const m = /^([(“"]*)(.*?)([)”".,:;!?।]*)$/u.exec(tok); let [, a, b, c] = m; if (b === 'f(x') { b = 'f(x)'; c = c.slice(1); } if (b === 'incl') c = '';
    if (lang === 'hi' && /^(\d|10)$/.test(b)) b = NUM_HI[b]; else if (lang === 'hi' && /^\d+%$/.test(b)) b = (NUM_HI[b.slice(0, -1)] || b.slice(0, -1)) + ' प्रतिशत';
    else if (W[b]) b = W[b]; else if (/^\d{1,3}[–-]\d{1,3}$/.test(b)) b = b.replace(/[–-]/, lang === 'hi' ? ' से ' : ' to '); else if (/^\d+×\d+$/.test(b)) b = b.split('×').map(n => (lang === 'hi' && NUM_HI[n]) || n).join(lang === 'hi' ? ' बाय ' : ' by ');
    else if (/^[A-Z]+(\/[A-Z]+)+$/.test(b)) b = b.split('/').map(spell).join(', '); else b = spell(b);
    return a + b + c;
  });
}
export const toolLine = (lang, title, desc) => STR[lang].only(title, desc);
