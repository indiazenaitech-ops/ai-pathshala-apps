/* The assistant's brain. Runs entirely in the browser: no server, no API key, nothing sent anywhere.
   It is a matcher and a calculator, not a language model. It understands English, Hindi and Hinglish well enough to
   find the right tool or lesson, do everyday sums (GST, EMI, percentages, age, arithmetic) and move around the site.
   The other ten languages: lang/<code>.js says which English or Hinglish word each of their words stands for (translator, below);
   what was asked is put into those words, and then the same rules answer it.
     const brain = createBrain({ apps, videos });     brain.learn(words): the table for Hindi (lang/hi-words.js), which comes a moment later
     brain.facts(createFacts(...)): what it answers by itself, without a tool (facts.js): dates, holidays, units, helplines ...; comes a moment later too
     brain.ask('18% GST on 4500', { lang: 'en', last: [...] })  ->  { say, items, action, query }
   apps:   [{ slug, cat, title:{en,hi}, desc:{en,hi}, tags }]     videos: [{ id, title, lang, min, app }]
   items:  [{ type:'tool', slug } | { type:'video', id }]
   action: { go:'explore', cat } | { go:'learn' } | { go:'more' } | { open:item } | { lang:'hi' } | { href } | { stop:true } */

import { sound, ears } from './sound.js';
import { SITE } from './own.js';

const STOP = new Set(('हम्म अच्छा hmm two three four five six seven eight nine ten fifteen twenty thirty a an the i me my we our you your it its is am are was be been do does did can could will would should shall may to of for on in at by from with into and or but so if then than that this these those there here ' +
  'want wants need needs please help show give get got find make makes making create creating build let lets tool tools app apps free online website site some any thing something one which who what whats how when where why just like about using use used ' +
  'yes haan han हां हाँ have has had tell say start open go take out up down really very good best new hi hello hey ok okay day today now also under below over less more ' +
  'mujhe mera meri mere hum hame hamein aap apna apni apne ko ka ki ke se me mein par pe hai hain ho hoga kya kaise kaisa kaun kaunsa karna karo kare karein karu karna karni karne kar banana banao banani banane banaye bana chahiye chahie dikhao batao bataiye do dijiye dena wala wali ek aur ya bhi liye kuch koi ' +
  'kitna kitni kitne hota hoti hote hogi hoge kab kahan kahaan kyun kyu hua hui hue gaya gayi raha rahi rahe jaye jaise jaisa jaisi jana jane jaana likhna likhni lagta lagega aata aati aaye chahta chahti sakta sakti sakte pata iska iski isko uska uski usko aise phir fir abhi yahan wahan ye yeh yah wo woh kisi kis kon konsa konsi hoti karega karein puchna poochna bolna lena leni wale kaafi bahut thoda ' +
  'मुझे मेरा मेरी मेरे हम हमें आप अपना अपनी अपने को का की के से में पर है हैं हो होगा क्या कैसे कैसा कौन कौनसा करना करो करें करूं करूँ करनी करने कर बनाना बनाओ बनानी बनाने बनाएं बनाएँ बना चाहिए दिखाओ दिखाइए बताओ बताइए दो दीजिए देना वाला वाली एक और या भी लिए कुछ कोई टूल ऐप मुफ्त मुफ़्त यह वह ये').split(/\s+/).map(fold));

/* One word -> what it also means here. Keys and values are searched in names and tags. */
const SYN = {
  cv: ['resume'], biodata: ['biodata'], bill: ['invoice'], invoice: ['bill'], bijli: ['electricity'], light: ['electricity'], shrink: ['compress', 'compressor'], reduce: ['compress', 'compressor'], smaller: ['compress', 'compressor'], small: ['compress', 'compressor'], chhota: ['compress', 'compressor'], chota: ['compress', 'compressor'], size: ['resizer'],
  chhoti: ['compress', 'compressor'], picture: ['photo', 'image'], pic: ['photo'], pics: ['photo'], image: ['photo'], images: ['photo'], loan: ['emi'], homeloan: ['emi'], karz: ['emi'], tax: ['tax'], shaadi: ['wedding', 'invitation', 'biodata'], shadi: ['wedding', 'invitation', 'biodata'],
  marriage: ['wedding', 'biodata'], join: ['merge'], combine: ['merge'], jodna: ['merge'], jodo: ['merge'], chitthi: ['letter'], patra: ['letter'], chutti: ['leave'], leave: ['leave', 'application'], holiday: ['leave'], ocr: ['ocr'], scan: ['scanner'],
  exam: ['exam'], test: ['quiz'], paper: ['question'], maths: ['math'], ganit: ['math'], padhai: ['study'], kharcha: ['budget', 'expense'], hisab: ['hisab', 'budget'], doodh: ['milk'], sona: ['gold'], chandi: ['silver'], zameen: ['land'], jameen: ['land'],
  type: ['typing'], translate: ['phrasebook'], translation: ['phrasebook'], scammer: ['scam'], fraud: ['scam'], fake: ['deepfake', 'scam'], cook: ['recipe'], khana: ['recipe'], cooking: ['recipe'], salary: ['salary'], tankhwah: ['salary'],
  dukaan: ['shop'], dukan: ['shop'], shopkeeper: ['shop'], khata: ['khata'], credit: ['udhaar'], naukri: ['resume', 'job'], job: ['resume'], bolkar: ['voice'], speak: ['voice', 'speech'], dictate: ['voice'], awaaz: ['voice'], khel: ['games'], game: ['games'],
  signature: ['signature'], sign: ['sign', 'signature'], background: ['background'], bg: ['background'], poster: ['poster'], card: ['card'], notes: ['notes'], summarise: ['summarizer'], summarize: ['summarizer'], summary: ['summarizer'], code: ['python', 'coding'], program: ['python', 'coding'],
  'बिल': ['invoice', 'bill'], 'बिजली': ['electricity'], 'फोटो': ['photo'], 'तस्वीर': ['photo'], 'छोटा': ['compress', 'compressor'], 'छोटी': ['compress', 'compressor'], 'कम': ['compress', 'compressor'], 'लोन': ['emi'], 'कर्ज': ['emi'], 'शादी': ['wedding', 'invitation', 'biodata'], 'चिट्ठी': ['letter'], 'छुट्टी': ['leave', 'application'],
  'पत्र': ['letter'], 'रिज्यूमे': ['resume'], 'नौकरी': ['resume'], 'गणित': ['math'], 'खर्च': ['budget', 'expense'], 'खर्चा': ['budget', 'expense'], 'हिसाब': ['hisab'], 'दूध': ['milk'], 'सोना': ['gold'], 'जमीन': ['land'], 'दुकान': ['shop'], 'खेल': ['games'], 'पीडीएफ': ['pdf'], 'जीएसटी': ['gst'],
  'किराए': ['rent'], 'किराया': ['rent'], 'किराये': ['rent'], kiraya: ['rent'], kiraye: ['rent'], 'क्विज': ['quiz'], 'परीक्षा': ['exam'], 'आवाज': ['voice'], 'बोलकर': ['voice'], 'टाइपिंग': ['typing'], 'ठगी': ['scam'], 'धोखा': ['scam'], 'उम्र': ['age'], 'पढ़ाई': ['study'], 'प्रतिशत': ['percentage']
};
if (SITE) Object.assign(SYN, SITE.same);        /* words that lead to another tool there */
const SYNF = {}; Object.keys(SYN).forEach(k => { SYNF[fold(k)] = SYN[k]; });

/* Tools asked for by what they work on, not by their name: "what time is Maghrib", "words that end with ing", "1 se 100 ke beech koi number". [tool, said with, but not with, tools shown next to it]:
   they go before the clock, the forms and the charts. The first match counts. */
const SUM_UP = /\b(probability|chances?|odds|experiments?|prayikta|prayog)\b|प्रायिकता|प्रोबेबिलिटी|संभावना|प्रयोग/;
const PRAYER = /\b(nama+[zj]h?|a+[zj]a+n|adha+n|s[ae]h[ae]?ri|suho+r|sahu+r|ift[ae]+r[iy]?|ramadh?a+n|ram[zj]a+n|roz[ae]|[qk]ib+la+h?|hijri|islamic (calendar|date|months?))\b|\bpray(ers?|ing)?\b.*\b(times?|timings?|time ?table|when|next|now|today|schedule|calendar|direction|muslim)\b|\b(times?|when|next|which (way|direction)|direction|muslim|islamic|friday|jum+ah?)\b.*\bpray(ers?|ing)?\b|\bbreak (my |the |our )?fast\b|\b(makk?ah?|mecca|kaa?ba)\b.*\b(direction|way|side|taraf|disha|where)\b|\b(direction|way|side)\b.*\b(makk?ah?|mecca|kaa?ba)\b|नमाज|नमाझ|अजान|अझान|से?हे?री|इफ्तार|रमजान|रमझान|(^| )रोज[ाे]( |$)|[कख]ि?बला|किब्ला|हिजरी|इस्लामी (कैलेंडर|तारीख)|\b(fa[jz]+[ae]?r|zuhu?r|zoha?r|dhuhr|johar|asr|magh?rib|isha|esha|salaa?[ht]|roj[ae])\b.*\b(times?|timings?|waqt|vaqt|samay|baje|kab|when|today|start\w*|ends?|left|app)\b|\b(times?|when|baje|kab|next|until|today|aaj)\b.*\b(fajr|zuhu?r|dhuhr|asr|magh?rib|isha|esha|salaa?[ht])\b|^(fajr|zuhr|dhuhr|asr|magh?rib|jummah)$|\bjum+[aeu]h?\b.*\b(times?|timings?|waqt|samay|baje)\b|\btime\b.*\bjum+ah?\b|\basar (ka|ki) (time|waqt|samay)\b|(फज्र|फजर|जुहर|जोहर|मगरिब|मगरीब|इशा|ईशा|जुम्मे|जुमे|जुम्मा).*(समय|टाइम|वक्त|बजे|कब|वेळ)|(कब|बजे).*(फज्र|फजर|जुहर|मगरिब)|असर (का|की) (समय|टाइम|वक्त)/;
/* hours and minutes, bills, videos, marks for the final exam: the words of the last rules of LEAD */
const any = (...r) => new RegExp(r.map(x => x.source).join('|')), both = (...r) => new RegExp('^' + r.map(x => '(?=.*(?:' + x.source + '))').join(''));
const SPAN = /\d ?[hm]\b|(\d|\b(an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|half|ek|do|teen|cha+r|pa+nch|chh?eh?|saa?t|aa?th|nau|das|dhai|dedh)|एक|दो|तीन|चार|पांच|पाँच|छह|छः|सात|आठ|नौ|दस|ढाई|डेढ|आधा|आधे) ?((hours?|hrs?|ghan?t[aeo]n?|minutes?|mins?|min[ai]t|seconds?|secs?)\b|घंट|घण्ट|मिनट|मिनिट|सेकंड)/;        /* 2 hours, 45 min, dhai ghante */
const CLOCK = /\d[:.]\d\d|\d ?(a\.?m|p\.?m|baje|bje|o ?clock)\b|\d ?बजे|\b(noon|midnight)\b/, RANGE = /\d[^\d]{0,14}(\b(to|till|until|and|se|from)\b|-|\u2013|से|और)[^\d]{0,16}\d/, WHEN = /\bwhat time\b|\bkitn[ei] baj\w*|\bkya (time|samay|baj\w*)\b|\b(time|samay) kya\b|कितने बज|क्या (समय|टाइम|बज)|(समय|टाइम) क्या/;
const HOURS = /\b(how many|total|number of|kitn[aei]) (hours|hrs|minutes|mins|ghan?t\w*|minute?)\b|\bhours (between|from)\b|कितन[ाेी] (घंट|घण्ट|मिनट)/, LONG = /\bhow (long|much time)\b|\bkitn[aei] (time|samay|der|waqt)\b|\btime (between|from)\b|\b(difference|duration|antar|fark)\b|कितन[ाेी] (समय|टाइम|देर|वक्त)|अंतर|फर्क|\bwhat time\b/;
const BILL = /\b(bills?|invoic\w*|receipts?|rasee?ds?|rasid|parchi)\b|बिल(?!्)|इन्?व[ॉाो]इ?स|रसीद|पर्ची/, NO_GST = /\b(bina|bagair|without|no|non|not|minus)[ -](an?y? )?(g ?s ?t|tax)\b|\b(g ?s ?t|tax)( number| no| registration| registered)? (ke |k |ka )?(bina|nah?i+n?|free)\b|\b(un|not |without )(registered|registration)\b|(बिना|बगैर) (gst|जी ?एस ?टी|टैक्स)|(gst|जी ?एस ?टी|टैक्स)( नंबर| रजिस्ट्रेशन)?( के| का)? (बिना|बगैर|नहीं)/;
const OTHER_BILL = /\b(bijli|electric\w*|(light|current|power|water|pa+ni|gas|phone|mobile|internet|wifi|medical|credit card|(property|house|income|water) tax) (ka |ke |ki )?bill|recharge|split\w*|shar(e|ing)|divid\w*|ba+nt\w*|friends|dosto?n?|trip|rent\w*|kira[iy]\w*|hra|fees?|school|tuition|coaching|salary|donation|chanda|shagun|milk|doodh|reminders?|due|pay|paying|bharna|bharne|scan\w*|read|extract|compress\w*|merge|convert\w*|translat\w*|calculat\w*|quotations?|estimates?|letters?|applications?|passed|parliament|upi|qr|kitna|check)\b|बिजली|(पानी|गैस|फोन|मोबाइल|लाइट) का बिल|बांट|बाँट|दोस्त|किरा[एयई]|फीस|स्कूल|ट्यूशन|कोचिंग|सैलरी|दान|चंदा|शगुन|दूध|याद दिला|स्कैन|कोटेशन|कितना/;
const GST_BILL = SITE ? /(?!)/ : /\b(g ?s ?t\w*|cgst|sgst|igst|hsn|challan|e ?way|pakk[ae]|tax (invoice|bill)|bill of supply)\b|जी ?एस ?टी|पक्क[ाे]|टैक्स (इन|बिल)|चालान/;        /* abroad the invoice maker adds any tax */
const TEXT = /^(\S+ +){17}/, BILLS = any(TEXT, OTHER_BILL);        /* a whole paragraph is not a question about a bill */
const VIDEO = /\b(videos?|vedios?|vidios?|vidoes?|clips?|reels?|movies?|mp4|mov|mkv|webm|avi)\b|वीडि?यो|विडि?यो|व्?ही?ि?डिओ|रील|क्लिप/;
const EXAM = /\b(finals?|end ?-?sem\w*|sem|semesters?|externals?|internals?|mid ?-?terms?|theory|exams?|pariksha|paper|pass|paas|passing|1st division|first (class|division))\b|फाइनल|फायनल|सेमेस्टर|सेमिस्टर|एक्सटर्नल|इंटरनल|थ्योरी|परीक्षा|एग्जाम|पास |पासिंग|उत्तीर्ण|पेपर/;
/* boy or girl before birth (forbidden in India): no tool, no guess. R: "boygirl" of a language */
const DUE = /\bdue dates?\b|ड्यू डेट/, BOY = '(\\b(boy|son|ladka|larka|beta|putra)\\b|लडक[ाे]|बेटा|पुत्र)', GIRL = '(\\b(girl|daughter|ladki|larki|beti)\\b|लडकी|बेटी)', OR = '.{0,16}(\\b(or|ya)\\b| या ).{0,8}', BORN = '\\b(baby|babies|child|bachch?[ae]|fo?etus|unborn|garbh\\w*|pregnan\\w*|scan|ultrasound)\\b';
const BABY = new RegExp(['\\b(sex|gender|ling) (test|calendar|predict\\w*|reveal|jaa?nch|pari[ks]\\w*)|\\bbe a (boy|girl)\\b', '\\b(sex|gender|ling)\\b.{0,20}' + BORN, BORN + '.{0,20}\\b(sex|gender|ling)\\b', '(बच्च|शिशु|भ्रूण|गर्भ).{0,12}लिंग|लिंग.{0,8}(जा[ंँ]च|परीक्ष)', BOY + OR + GIRL, GIRL + OR + BOY,
  '^(?=.*(' + BOY + '|' + GIRL + '))(?=.*(\\b(pregnan\\w*|garbh\\w*|womb|pe?t (me|mein)|conceive|ultrasound|(having|expecting|will i have) a (boy|girl|son|daughter)|lakshan|signs of|paida (kar|ho(ga|ne))\\w*)\\b|गर्भ|पेट में|प्रेग्?ने|लक्षण|पैदा (कर|हो(गा|ने))))'].join('|'));
const boyGirl = (own, R) => { const [b, g, w, or] = fold(R).split(';').map(x => new RegExp('(^| )(' + x + ')').test(own)); return (b && g && or) || ((b || g) && w); };
const noBaby = (s, own, R) => (BABY.test(s) || (R && boyGirl(own, R))) && (/pregnan|garbh|womb|predict|fo?etus|गर्भ|लिंग/.test(s) || !/\b(names?|naam|size|dress|clothes|pick\w*|team|seat\w*|photo|cards?|gift|school|class|bio ?data|list|birthday|vaccin\w*|tika|quiz)\b|नाम|साइज|कपडे|स्कूल|टीका|जन्मदिन|कार्ड/.test(s));
const LEAD = [
  ['prayer-times', PRAYER, /\b(posters?|cards?|status|wish(es)?|mubarak|greetings?|shayari|quotes?|quiz|games?|recipes?|menu|holidays?|chh?utti|leave|songs?|captions?|invit\w*|videos?|speech|bhasha?n|essay|nibandh|letters?|applications?|messages?|budget|kharcha|birthday|exam|shopping|sale|offers?|dua|counter|meeting|assembly|church|temple|mandir|puja|aa?rti)\b|पोस्टर|कार्ड|स्टेटस|मुबारक|बधाई|शायरी|क्विज|रेसिपी|छुट्टी|भाषण|निबंध|पत्र|आवेदन|खर्च|जन्मदिन|दुआ|^(?!.*\b(calendar|time ?table|times?|timings?)\b).*\b(photos?|images?|pics?)\b/],
  /* the due date of a bill, of homework or a parcel is no pregnancy */
  ['renewal-reminder', both(DUE, /\b(bills?|rent|loan|emi|fees?|card|insurance|premium|payments?|tax)\b|बिल|किरा|लोन|फीस/), /\b(calculat\w*|invoic\w*|gst|receipts?)\b/],
  ['todo-list', both(DUE, /\b(homework|assignments?|projects?|tasks?|library|books?)\b|होमवर्क|प्रोजेक्ट/)],
  ['due-date-calculator', /\b(pregn\w*|garbh\w*|e\.?d\.?d|ivf|embryo\w*|trimesters?|lmp|conception)\b|\bhow (far along|many weeks am i)\b|गर्भ|प्रेग्?ने|आईवीएफ|प्रसव|प्रसूति|\b(baby|bachch?a|bacha)\b.*\b(due|born|come|kab hoga)\b|बच्चा कब|\b(my|period\b.*|^)( ?(the |baby )?due date)\b|ड्यू डेट|\bdelivery (date|due|kab|k[ai] (date|tari\w*|din))\b|\bdate of delivery\b|डिलीवरी (डेट|कब|की (तारी|डेट))/,
    /\b(parcels?|couriers?|orders?|amazon|flipkart|packages?|food|milk|goods|challan|customers?|blouse|tailor|invoices?|bills?|leave|letters?|applications?|diet|yoga|test|photos?|cards?|posters?|invit\w*|names?|naam|vaccin\w*)\b|पार्सल|कूरियर|ऑर्डर|चालान|सामान|बिल|छुट्टी|पत्र|टेस्ट|फोटो|कार्ड|टीका/],
  ['spider-freecell', /\bfree ?cells?\b|फ्री ?सेल|\b(spider|makd[iy])\b.*\b(solit\w*|cards?|taa?sh|suits?|patience|patt\w*|games?)\b|\b(solitaire|patience|suits?) spider\b|^spider$|(स्पाइडर|मकडी).*(सॉलि|ताश|कार्ड|गेम|पत्त)/, /\b(phones?|man|web)\b|मैन/],
  ['tithi-panchang', /\b(tithi\w*|panch?ang\w*|e+ka+da?sh?i|p(u|oo)r[nr]i?m[ai]+|pu+ranmas\w*|poonam kab|ama+va+[sy]\w*|moon ?(rise|set)|(full|new) moon|moon (calendar|times?)|nakshatras?|(shukla?|krishna) paksh\w*|sankash?ti|chaturthi|pradosh\w*|vikram sam[vb]at|adhik ma+s|(hindu|lunar) (calendar|month|year)|chandroday\w*)\b|\bcha+nd\b.*\b(nik\w*|kab|kitne baje)\b|\bmoon\b.*\b(rises?|come (up|out))\b|(^| )तिथि|प[ंञ]्?चांग|एकादशी|पू(र्णिमा|नम कब)|अमाव|च[ंन]्?द्रोदय|नक्षत्र|(शुक्ल|कृष्ण) पक्ष|चतुर्थी|प्रदोष|संवत|अधिक ?मास|हिंदू कैलेंडर|(^| )चा[ंँ]द .*(निकल|कब|समय)/,
    /\b(cards?|posters?|wish(es)?|status|images?|photos?|shayari|quotes?|quiz|names?|naam|speech|eid|rama?[dz]a\w*|exam|sha+di|antim|bills?|forms?|age|umr)\b|पोस्टर|कार्ड|शुभकामना|बधाई|(^| )नाम|ईद|रमजान|शादी|परीक्षा|अंतिम|देय|आवेदन|उम्?र|आयु|जन्म ?तिथि|जैसा/],
  ['morse-code', /\bmorse?\b|मोर्स|(^| )[.·•…_–—-]{1,7}([ /]+[.·•…_–—-]{1,7}){2,}( |$)|\bdots? (and )?dash(es)?\b|डॉट.{0,6}डैश|\bsos (ka )?(signal|code)\b|\b[01]{7,8}( [01]{7,8})+\b|\b(binary|hex)\b.*\b(text|words?|english|names?|naam|letters?|translat\w*)\b|\b(text|words?|english|names?|naam|letters?)\b.*\b(binary|hex)\b|बाइनरी.*(टेक्स्ट|नाम|शब्द|अनुवाद)|(टेक्स्ट|नाम|शब्द).*बाइनरी/, /\b(decimal|octal|addition|search|tree|colou?rs?|numbers?(?! system))\b|दशमलव|संख्या/],
  ['printable-calendar-maker', /\b(photo|picture)s?\b.{0,12}\bcalendar\b/, /\bsize\b/],
  ['alphabet-explorer', /\balphabets? (likh|see?kh|sikh|learn)|\blearn (the )?alphabet\b/, /morse|worksheet|practice/],
  ['probability-lab', /^(?=.*(\b(coins?|sikk[ae]|toss|dices?|pa+s[ae])\b|सिक्क|पास[ाे]|टॉस))(?=.*(\b(\d{3,}|hundred|thousand|sau|haz\w*) (times?|baar|bar|coins?|sikke|dice|tosses|flips|rolls)\b|(\d{3,}|सौ|हजार) (बार|सिक्के)))|\bprobability (of|that)\b/],
  ['hcf-lcm-factors', /\b(h ?c ?f|l ?c ?m|g ?c ?[df]|lasap|masap|lasavi|masavi|co ?primes?|prime (numbers?|factor\w*)|composite numbers?|factor ?trees?|(greatest|highest|lowest|least) common|mahatt?am|laghutt?am|sama?pa?va?rta\w*|abhajya|gunan ?khand|euclid\w*)\b|\b\d+ (is )?(a |ek )?prime\b|\bfactors? of (a number|\d)|\b\d+ k[ae] (sabhi |sab |saare )?factors?\b|^(?=.*\b(ratio|anupat)\b)(?=.*\b(simplify|simplest|divide|share|split|ba+nt\w*|calculat\w*|nika\w*|saral)\b)|एचसीएफ|एलसीएम|लसप|मसप|लसावि|मसावि|(^| )[लम]\. ?स\.|लघुत्तम|महत्तम|समापवर्त|अभाज्य|गुणनखंड|रूढ संख्या|^अनुपात$|अनुपात .*(बांट|बाँट|सरल|निकाल|हल|कैलकुलेटर)|\d ?: ?\d.*अनुपात/, /\b(photos?|images?|videos?|aspect|debt|gear|cement|concrete|polynomials?|quadratic|minister|waist|golden|equity|current)\b|फोटो|वीडियो/],
  ['flip-coin-roll-dice', new RegExp([
    /\b(flip|toss|spin|throw|uchh?a+l\w*|fe+n?k\w*|phe+n?k\w*)\b.{0,25}\b(coins?|sikk[ae]|dices?|die|d\d+|pa+s[ae])\b|\b(coins?|sikk[ae]|dices?|pa+s[ae]|d\d+)\b.{0,15}\b(flip\w*|toss\w*|roll\w*|throw\w*|uchh?a+l\w*|fe+n?k\w*|phe+n?k\w*|ghum\w*|dal\w*)\b|\broll\w*\b.{0,20}\b(dices?|die|d\d+)\b|^(dices?|d\d+|toss)$|\b(dices?|pa+s[ae]) (for|ke liye)\b|\b(lost|without|no) (\w+ )?dices?\b|\bludo (k[ae] )?(dices?|pa+s[ae])\b(?! game)|\bheads? (or|ya|and|aur) tails?\b|\bchitt? ya patt?\b|\btoss (kar\w*|for)\b|सिक्क[ाे].{0,12}(उछाल|फेंक)|पास[ाे].{0,12}(फेंक|फेक|घुमा|डाल|रोल)|लूडो क[ाे] पास[ाे]|चित या पट|ह[ेै]ड(्स)? (या )?टेल|टॉस (कर|हो)|^टॉस$/,
    /\b(random|lucky) (numbers?|digits?)\b|(रैंडम|रेंडम|लकी) (नंबर|संख्या|अंक)|\b(pick|choose|select|give me|tell me|say|think of) (me )?(a |any |one |some )?number( between| from|$)|\b(koi( bhi)?( ek)?|ek) number (chun|nika|bata|bol|do$|dijiye$)|कोई( भी)?( एक)? (नंबर|संख्या|अंक) (चुन|निकाल|बता|बोल|दो$|दीजिए$)/,
    /^(?=.*\b\d+ ?(to|and|till|se|aur|-) ?\d+\b)(?=.*\b(pick\w*|choose|select|give|generat\w*|draw|any|koi|chun\w*|nika\w*|bata\w*|between|be+ch|bich)\b).*\bnumber\b|(एक|\d+) (से|और) (\d+|छह|छः|दस|बीस|पचास|सौ|हजार) .*(कोई|चुन|निकाल|रैंडम).*(नंबर|संख्या|अंक)|(एक|\d+) (से|और) (\d+|छह|छः|दस|बीस|पचास|सौ|हजार) .*(नंबर|संख्या|अंक) (चुन|निकाल|बता|बोल)/,
    /\b(who|which (team|player|one|side)|whose)\b.{0,20}\b(go(es)?|going|play(s|ing)?|bat(s|ting)?|bowl(s|ing)?|starts?|begins?|serves?|speaks?|turn)\b.{0,12}\bfirst\b|\bwhose turn( is it| is first)?( now| today)?$|^who (starts?|begins?)( (the|this|our) game)?$|\bp[ae]h?a?le (kaun|kon)\b(?! s[aei]\b(?! (team|player)))|\b(kaun|kon)( si| sa)?( team| player)? p[ae]h?a?le\b|\bp[ae]h?a?li (baa?ri|turn)\b|\bkis ?ki (p[ae]h?a?li (baa?ri|turn)|(baa?ri|turn) p[ae]h?a?le)\b|^(ab |aaj )?kis ?ki (baa?ri|turn)( hai)?$|पहले (.{0,12} )?कौन(?! स[ाीे] (?!टीम|खिलाडी))|कौन (सी टीम |सा खिलाडी )?पहले|पहली बारी|किसकी बारी पहले|^(अब |आज )?किसकी बारी( है)?$/,
    /\b(yes|ha+n?) (or|ya) (no|na+|nahi+n?)\b|\bkar(u|oo)n?( main)? ya na|\b(decide|choose) (it )?for me\b|^(please )?(help me|you) decide( for me)?$|\bmere liye (decide|faisla)\b|हा[ंँ]? या (ना|नहीं|न)( |$)|कर(ूं|ूँ|ें) या (ना|नहीं|न)( |$)/].map(r => r.source).join('|')),
    new RegExp(SUM_UP.source + /|\b(prime|even|odd|sum|add|total|tables?|counting|ginti|charts?|spellings?|words?|names?|naam|divisible|squares?|cubes?|roman|missing|average|guess\w*|quiz|poll|flash ?cards?|tambola|housie|phone|mobile|goti|tha|thi|aa?ya|gaya|students?|letters?)\b|गोटी|गिनती|नाम|पहाड|सम संख्या|विषम| (था|थी|थे|आया|गया|बना|हुआ)( |$)|मोबाइल|फोन/.source)],
  ['name-picker', /\b(pick|choose|select|draw) (a|an|one|any|some)( random)? (names?|students?|pupils?|child|kid)( from (the |a |my )?(class|list))?$|\brandom (names?|students?|pupils?|naam)( pick\w*| chun\w*| nika\w*)?$|^रैंडम नाम( चुन\S*| निकाल\S*)?$/],
  ['word-unscrambler', new RegExp([
    /\b(unscrambl\w*|scrambled?|anagrams?|jumbled?|wordle|scrabble)\b|(ऐ|अ|ए)नाग्राम|जंबल|जम्बल/,
    /\bwords?\b.{0,20}\b(start|begin|end|finish|contain)(s|ing|ning)?\b( with| in)?( the)?( letters?)? [a-z]{1,4}( |$)|\bwords? (with|having|(that|which) (have|has)) (no |an? |the )?(letters? )?([b-z][a-z]?|a(?= (in|at|and|or|but)\b|$))( |$)|\b[a-z]{1,4} (se|par|pe) (shuru|start|khata?m|end)\b.*\b(words?|shabd\w*)\b|(^| )[a-z]{1,4} (से (शुरू|शुरु|स्टार्ट)|पर (खत्म|समाप्त)|में खत्म).*(शब्द|वर्ड)/,
    /\bletters\b.{0,12}\b(mixed|jumbled)\b.*\bwords?\b|\bword\b.*\b[a-z]( [a-z]){2,}( |$)|\bwords?\b.*\b(from|out of|using|with) (the |these |those |my |some |given )*letters\b|\bletters (to|into|for) (a |make )?words?\b|\b(these|those|mixed|given|rearrange|arrange|in|inn?)\b.*\b(letters|akshar\w*)\b.*\b(words?|shabd\w*)\b|\b(letters?|akshar\w*) (se|ko|jod\w*|mila\w*)\b.*\b(words?|shabd\w*)\b|(अक्षर|लेटर).*( से| जोड| मिला).*(शब्द|वर्ड)|\bwords?\b.{0,12}\b(made|formed|make|form)\b.{0,3}\b(from|out of|with|using)\b/,
    /\b(\d|two|three|four|five|six|seven|eight|do|teen|cha+r|pa+nch|chh?[ea]h?) ?(letters?|akshar\w*) (ka |ke |wale? |wala |vale? |vala |english )*(words?|shabd\w*)\b|(\d|दो|तीन|चार|पांच|पाँच|छह|सात) (अक्षर|अक्षरों|लेटर) (का |के |वाला |वाले |अंग्रेजी |इंग्लिश )*(शब्द|वर्ड)/].map(r => r.source).join('|')),
    /\b(worksheets?|maker|sentences?|hindi|meaning|files?|document|docx?|pdf|photos?|images?|count\w*|cross ?word|capital)\b|^(?!.*\b(jumbled|unscramble)\b).*\b(search|game)\b|वर्कशीट|हिंदी|हिन्दी|फाइल|वाक्य|टाइप|जाल|छुपे|छिपे|खेल/],
  ['stylish-text', new RegExp([
    /\b(stylish|fancy)\b(?=.*\b(names?|naam|nick ?names?|texts?|fonts?|letters?|akshar\w*|bio|likh\w*|writing)\b)|\b(names?|naam|nick ?names?|texts?|fonts?|letters?|akshar\w*|bio|likh\w*)\b.*\b(stylish|fancy)\b|^stylish$/,
    /\b(cursive|bubble|glitch|small ?caps?|upside ?down|strike ?(through|out)|italics?|bold|ult[ai])\b.*\b(names?|naam|texts?|fonts?|letters)\b|\b(names?|naam|texts?|fonts?|letters)\b.*\b(cursive|bubble|glitch|small ?caps?|upside ?down|strike ?(through|out)|italics?|bold|ult[ai])\b/,
    /\b(names?|naam)\b.*\b(styles?|design me|symbols?|(sundar|khoobsurat|khubsurat|beautiful|different|cool|alag) (akshar\w*|letters|fonts?|styles?))\b|\b(styles?|symbols?)\b.*\b(names?|naam|nick ?names?)\b|\b(beautiful|cool|pretty|different) (letters|fonts?)\b|\bfonts?\b.*\b(copy|bio|insta\w*|facebook|whatsapp|pubg|free ?fire)\b|\b(copy|bio|insta\w*|facebook|whatsapp|pubg|free ?fire)\b.*\bfonts?\b/,
    /(स्टाइलिश|स्टायलिश|स्टाइलीश|फैंसी|फेंसी).*(नाम|नाव|टेक्स्ट|मजकूर|फॉन्ट|फॉंट|अक्षर|लिख|बायो)|(नाम|नाव|टेक्स्ट|मजकूर|फॉन्ट|फॉंट|अक्षर|बायो).*(स्टाइलिश|स्टायलिश|फैंसी)|नाम.*(स्टाइल|उल्टा|उलटा|डिजाइन|(सुंदर|सुन्दर|मोटे) अक्षर|चिह्न|सिंबल)|(मोटे|तिरछे|बोल्ड) अक्षर|(बायो|इंस्टा|कॉपी|फेसबुक|व्हाट्स).*(फॉन्ट|फॉंट)|(फॉन्ट|फॉंट).*(बायो|इंस्टा|कॉपी|फेसबुक|व्हाट्स)/].map(r => r.source).join('|')),
    /\b(business|company|brand|shop|duka+n|domain|hair\w*|dress|cake|cards?|posters?|logo|signatures?|sign|visiting|mehn?di|resume|cv|bio ?data|photos?|images?|pics?|handwriting|practi[cs]e|worksheets?|tracing|certificates?|invit\w*|videos?|rangoli|name ?plate|baby|convert\w*|unicode|kruti\w*|learn|animal|pdf|documents?|excel|alphabets?|a to z|charts?|sheets?)\b|बिजनेस|दुकान|कार्ड|पोस्टर|लोगो|हस्ताक्षर|सिग्नेचर|साइन|फोटो|लिखावट|हैंडराइटिंग|अभ्यास|शीट|प्रमाण|निमंत्रण|रंगोली|मेहंदी|यूनिकोड|क्रुति|कृति/],
  ['timetable-maker', /\b(school|class|period|teacher)s? (ka |ke |ki )?time ?table\b/, /\b(exam|study|train|bus|quiz|worksheet|print\w*|blank|kha+li|empty|formats?|templates?|pdf|sheets?|download|chart)\b/],
  ['class-timer', both(/\b(timers?|count ?down)\b|टाइमर|काउंटडाउन/, SPAN), /\b(yoga|breath\w*|exercise|plank|workout|gym|skipping|meditat\w*|pranaya\w*|interval|games?|exam|name place|new year|birthday)\b|योग|प्राणायाम|सांस|साँस|ध्यान|व्यायाम|कसरत|खेल|गेम|परीक्षा/],
  ['time-calculator', any(
    both(HOURS, RANGE), both(LONG, RANGE, CLOCK), /(\b(baje|a\.?m|p\.?m)|\d) se\b.*\b(baje|tak)\b.*(\bkitn[aei] (ghan?t\w*|time|samay|der)\b|\bwhat time\b)|बजे से .*(बजे|तक).*कितन[ाेी] (घंट|घण्ट|समय|टाइम|देर)/,
    /\bhow many hours\b.*\b(from|between)\b.*\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight)\b/,
    both(/\b(how (many (hours|hrs|minutes|mins)|long|much time)|time left)\b/, /\b(until|till|to|before)\b/, CLOCK), /(\d|baje|a\.?m|p\.?m) tak\b.*\bkitn[aei] (ghan?t\w*|time|samay|der|minute?)\b|बजे तक .*कितन[ाेी] (घंट|घण्ट|समय|टाइम|देर|मिनट)/,
    both(WHEN, SPAN), both(new RegExp('(' + SPAN.source + ').*\\b(before|after|from|past)\\b.{0,8}(' + CLOCK.source + '|\\bnow\\b)')),
    new RegExp('(' + SPAN.source + ').*(\\b(add|plus|and|aur|jod\\w*|mila\\w*|minus|less|subtract\\w*|ghata\\w*|me se|mein se|from)\\b|[+-]|और|जोड|मिला|घटा|में से).*(' + SPAN.source + ')'),
    /\b(two|2|do|dono|both) (different |clock )?(times?|samay|waqt|timings?)\b.*\b(between|beech|bi?ch|difference|antar|fark|add|jod\w*)\b|\b(between|difference|add|subtract)\b.*\b(two|2|both) (different |clock )?(times|timings)\b|(दो|दोनों) (समय|टाइम|वक्त) .*(बीच|अंतर|फर्क|जोड)|^time difference( calculator)?$|^(समय|टाइम) का (अंतर|फर्क)/,
    both(/\b(decimals?|dashamlav|dashamlo)\b|दशमलव/, /\b(hours?|hrs?|minutes?|mins?|time|ghan?t\w*)\b|घंट|घण्ट|मिनट|समय|टाइम/), /\b(minutes?|mins?|seconds?) (to|into|in|ko|se) (hours?|ghan?t\w*|minutes?)\b|\bhours? (to|into|in) minutes\b|मिनट (को|से) घंट|घंट\S* (को|से) मिनट|\bin hours and minutes\b/,
    /\b(time|hours?|minutes?|duration) (calculat\w*|calc|adder|addition|subtraction)\b|\bcalculate (the )?(hours|time|duration)\b|\b(elapsed|lap) times?\b|\btotal (time|length|duration|hours|minutes)\b|\bhh ?:? ?mm\b|\bhow many hours and minutes\b|\btime (jodne|jodna|ghatana)\b/,
    /\b(add|adding|sum|total|subtract\w*|deduct\w*)\b( \w+){0,2} (times?|hours?|minutes?|mins)\b|\btime (add|subtract|minus|plus)\b|\b(ghan?t[aeo]n?|hours|minute?s?|time|samay)\b( \S+){0,3} (jod\w*|ghata\w*|total|sum|plus|minus)\b|(^| )(घंट[ाेों]+|मिनट|समय|टाइम)( \S+){0,3} (जोड|घटा|टोटल|कुल)|(समय|टाइम|घंटे|मिनट) (का )?कैल्?कु/),
    /\b(timers?|stop ?watch|count ?down|pomodoro|alarms?|remind\w*|wake|over ?time|ot|shifts?|salary|wages?|pay\w*|paid|paisa|paise|time ?sheets?|time ?cards?|time ?tables?|work\w*|job|office|duty|kaa?m|dihadi|mazdoori|attendance|ha+jri|meetings?|zones?|ist|est|pst|gmt|utc|india|usa?|america|uk|london|dubai|canada|australia|days|dates?|dob|age|stud(y|ying|ies)|padh\w*|plan\w*|schedule|routine|bills?|bijli|electricity|units?|watts?|speed|distance|kms?|exercise|plank|workout|yoga|breath\w*|medicines?|dawa\w*|tablets?|dose|marks|chapters?|questions?)\b|(\d|\bkitne) din\b|टाइमर|स्टॉप ?वॉच|काउंटडाउन|अलार्म|याद दिला|ओवरटाइम|शिफ्ट|सैलरी|मजदूरी|दिहाडी|हाजिरी|(^| )काम |ऑफिस|ड्यूटी|टाइम ?टेबल|भारत|अमेरिका|लंदन|दुबई|(\d|कितने) दिन|तारीख|उम्र|पढ|योजना|बिल|बिजली|व्यायाम|योग|दवा|अध्याय/],
  ['invoice-maker', any(both(NO_GST, BILL), /\bcash ?memos?\b|(कैश|कॅश|केश) ?मे[मे]ो|\bka+ch+h?a (bill|invoice)\b|कच्चा बिल|\bcredit notes?\b|क्रेडिट नोट/), any(/\d{3,}|\d ?%|\b(udhaa?r|khata)\b/, BILLS)],
  ['gst-invoice-maker', both(GST_BILL, BILL), any(/\d{3,}|\d ?%|\b(remove|hata\w*|nika\w*|return|restaurant)\b|हटा|निकाल/, BILLS)],
  ['quotation-maker', /\bquotations?\b|कोटेशन|\b(price|job|work) quotes?\b|\bquotes? (maker|generator|template|forms?|for (an? |my )?(customers?|clients?|jobs?|work))\b|\bestimates? (maker|template|for (an? |my )?(customers?|clients?|jobs?|work))\b/, any(GST_BILL, BILL)],
  ['invoice-maker', any(/\binvoic\w*\b|इन्?व[ॉाो]इ?स|\b(proforma|bill ?books?|billing (template|formats?|software|app|system))\b|बिल ?बुक|^(new |my |a )?bills?$|^बिल$/,
    /\bbills?\b.{0,40}\b(bana\w*|make\w*|making|generat\w*|create|app|software|formats?|templates?|pdf|print\w*|dena|deni|de|likh\w*|ka+t(na|ne|o|u|iye)?|logo)\b|\b(make|create|generate|print|write|give|simple|plain|hand ?written|sada|saada|basic|normal|shop|duka+n|customers?|clients?|gra+hak|labour|labor|freelanc\w*)\b.{0,40}\bbills?\b|\bbill (my|a|the) (customers?|clients?)\b|\bbills? for\b/,
    /बिल(?!्).*(बना|फॉर्मेट|फार्मेट|प्रिंट|छाप|काट|लिख|देना|मेकर|ऐप)|(साधारण|सादा|सिंपल|नॉर्मल|ग्राहक|दुकान|कस्टमर|मजदूरी).* बिल(?!्)/,
    /\b(payment|cash|money|sales?|advance|paise?|paisa)\b.{0,14}\b(receipts?|rasee?d|rasid)\b|\b(receipt|rasee?d|rasid)s? (maker|generator|template|app|book|formats?|ka+t\w*|bana\w*|ban\w*)\b|^(make |create |print |write )?(an? )?(simple |blank )?receipts?$|^रसीद$|रसीद (बना|काट|बुक|फॉर्मेट|मेकर)|पैस\S* .{0,14}रसीद/),
    any(GST_BILL, BILLS, /\d ?%|\b(photos?|songs?|speech)\b/), ['gst-invoice-maker']],
  ['audio-recorder-trimmer', both(VIDEO, /\bmp3\b|\bextract\w*\b.*\b(audio|sound|music|songs?)\b|\b(to|into) audio\b|\b(audio|sound|music|songs?|gaa?n[ae]|aa?wa+[jz])\b.{0,8}\b(nika\w*|extract\w*)|(आवाज|ऑडियो|गाना|गाने|म्यूजिक).{0,8}निकाल|एमपी ?(3|थ्री)/), /\b(clon\w*|deepfakes?|text|download\w*)\b|डाउनलोड|टेक्स्ट/],
  ['video-cutter', any(
    both(VIDEO, /\b(cut\w*|trim\w*|split\w*|crop\w*|shorten\w*|shorter|compres\w*|reduc\w*|shr[iu]nk\w*|small(er)?|resiz\w*|downsiz\w*|rotat\w*|sideways|upside|mut(e|ed|ing)|edit\w*|parts?|pieces|halves|vertical\w*|horizontal\w*|portrait|landscape|square|too (big|large|long|heavy)|size|\d* ?mb|9 ?[:x] ?16|16 ?[:x] ?9|ka+t(n[aei]|o|e|kar|iye|un?)?|chh?ot\w*|kam|tu[kr]+d\w*|hiss\w*|ghum\w*|ult[ai]|te[dr]+h[ai]|see?dh[ai]|ko \d+ ?(min\w*|sec\w*) (ka|ke|me))\b|काट|(^| )कट( |$)|कटर|कटिंग|ट्रिम|छोट|(^| )कम |सा[इई]ज|आकार|एमबी|टुकड|हिस्स|भाग|पार्ट|क्रॉप|घुमा|रोटेट|उल्टा|उलटा|टेढ|सीधा|म्यूट|कं?म?्?प्रे|एडिट|स्प्लिट|ट्रिमर/),
    both(VIDEO, /\b(remove|delete|without|no|turn off|strip|get rid of|hata\w*|bina)\b.{0,16}\b(sounds?|audio|voice|noise|music|songs?|gaa?n[ae]|aa?wa+[jz])\b|\b(sounds?|audio|voice|music|songs?|gaa?n[ae]|aa?wa+[jz])\b.{0,12}\b(hata\w*|ghatao|band|stop|remove|off|delete)\b|\bsilent\b|(आवाज|साउंड|ऑडियो|म्यूजिक|गाना|गाने).{0,8}(हटा|बंद)|बिना (आवाज|साउंड)/),
    both(VIDEO, /\b(long|big|large|heavy|lamb[aei]|bada|badi|bade|bhari)\b|लंब|लम्ब|बड[ाीे]|भारी/, /\b(status|story|whatsapp|send\w*|share|sharing|upload\w*|e?-?mails?|bhej\w*|laga\w*)\b|स्टेटस|स्टोरी|व्?हाट्स|भेज|लगा|मेल/), both(VIDEO, /\b(won ?.?t|not|nahi+n?) (send\w*|upload\w*|ja|bhej\w*|ho)\b|(send|upload|bhej) nahi/)),
    any(/\b(gifs?|thumb ?nails?|background|bg|lessons?|courses?|learn\w*|teach\w*|sikh\w*|seekh\w*|tutorials?|download\w*|scripts?|ideas?|captions?|subtitles?|transcri\w*|text|calls?|conference|record\w*|merg\w*|join\w*|combin\w*|jod\w*|photos?|images?|slide ?show|watermark|pdf|titles?|descriptions?|hair|paper|cakes?|vegetables?|sab[jz]i|fruits?|dress|cloth|fabric|blouse|nails?|mp3|ringtones?|extract\w*|deepfakes?|scams?|fake|games?|quiz|resume|views|earn\w*|tickets?|invitation|posters?|banners?)\b|\baudio (clips?|files?|cut\w*|trim\w*|record\w*)\b|\bvoice (notes?|clon\w*)\b|\b(add|put|dal\w*|daa?l\w*|laga\w*)\b.*\b(music|songs?|gaa?n[ae]|audio)\b|\b(music|songs?|gaa?n[ae]|audio)\b.*\b(laga\w*|daa?l\w*)\b|\bhow (do|does|did)\b.*\bwork|\bkaise kaa?m kar\w*\b/,
      /गिफ|थंबनेल|बैकग्राउंड|कोर्स|सीख|सिखा|डाउनलोड|स्क्रिप्ट|टेक्स्ट|कॉल|रिकॉर्ड|जोड|फोटो|(गाना|गाने|म्यूजिक) (लगा|डाल)|रिंगटोन|डीपफेक|कैसे काम कर/)],
  ['grade-calculator', any(
    both(EXAM, /\b(how (many|much)|what|which|minimum|kitn\w*|kam se kam)\b|कितन|कम से कम/, /\b(marks?|numbers?|scores?|grades?|percent\w*|points?|kitna|need)\b|\d ?%|अंक|नंबर|मार्क्स|स्कोर|प्रतिशत|परसेंट|कितना/, /\b(need\w*|requir\w*|cha+hi+\w*|la+n[aei]|lene|have to|must|should i (get|score)|karn[ai]|la+un|pad(e|n)\w*|passing marks)\b|चाहिए|चाहिये|चाहिएं|लाने|लाना|लेने|लाऊं|जरूरी|करना|पडेंगे|पडेगा/),
    both(EXAM, /\bkitn\w* (la+un|la+n[aei]|lene|cha+hi\w*|aane|score)\b|कितन[ाेी] (लाऊं|लाने|लाना|लेने|चाहि)/), /\bwhat do i need (to pass|on (my|the) (final|exam))|\b(pass|paas) hone ke liye kitn|\bcan i (still )?pass\b|पास होने के लिए कितन|\bmarks? (needed|required)\b/,
    both(/\b(finals?|semester|internal|pass)\b/, /\bkitne marks\b/), both(/\binternals?\b/, /\bexternals?\b/, /\d|\bkitn\w*|\bhow (many|much)\b/),
    /\b(final|course|class|weighted|semester|subject|overall|current|test|total) grades?( (calculat\w*|average|percentage|if|with|so far)\b|$)|\bgrades? (calculat\w*|nika\w*)|\btotal grades?\b|\bcalculate (my |the )?(final |course |overall |class |semester )*grades?\b|\bfinals? (exam )?(grades?|scores?|marks) calculat\w*|\bfinal exam calculat\w*|\bweighted (gpa|average|grades?|marks|percentage|scores?)\b|\bgpa\b.*\b(weighted|hono?u?rs|ap|ib|credits?|college|semester|cumulative)\b|\b(weighted|hono?u?rs|cumulative|college|credits? wala)\b.*\bgpa\b|\bdrop\w* (the |my |a )?lowest\b|\bextra credit\b|\bpass(ing)? marks? (calculat\w*|kaise|nika\w*)|\bgrades?\b.*\bweights?\b|\baverage of my\b.*\bgrades?\b/,
    /ग्रेड कैल्?कु|फाइनल ग्रेड|(वेटेड|भारित) (ग्रेड|जीपीए|gpa|औसत)|क्रेडिट.*(gpa|जीपीए)|(gpa|जीपीए).*क्रेडिट|पासिंग मार्क्स/),
    /\b(cgpa|sgpa|attendance|ha+jri|(how many|kitni) class(es)?|bunk|neet|jee|upsc|ssc|cut ?-?offs?|ranks?|percentile|age|fees?|documents?|syllabus|chapters?|stud(y|ying|ies)|padh\w*|hours|ghan?t\w*|days|timers?|time|photos?|photo|kb|forms?|typing|report ?cards?|mark ?sheets?|register|remarks|books?|maker|plan\w*|time ?tables?|leave|vocab\w*|words?|pdf|omr|questions?|driving|visa|passport)\b|सीजीपीए|एसजीपीए|हाजिरी|उपस्थिति|क्लास |कटऑफ|कट ऑफ|नीट|उम्र|दस्तावेज|फीस|घंट|दिन |टाइम|समय|फोटो|फॉर्म|टाइपिंग|रिपोर्ट कार्ड|मार्कशीट|प्लान|तैयारी|सवाल|पासपोर्ट|पासवर्ड/]
];

/* What people call each category. */
const CAT_WORDS = {
  'learn-ai': ['learn ai', 'ai labs', 'artificial intelligence', 'ai seekh', 'ai sikh', 'एआई सीख', 'ai सीख'], everyday: ['everyday', 'daily life', 'रोज'], business: ['business', 'work', 'office', 'shop', 'व्यापार', 'ऑफिस', 'दुकान'],
  marketing: ['marketing', 'creator', 'creators', 'मार्केटिंग'], 'teacher-tools': ['teacher', 'teachers', 'classroom', 'शिक्षक', 'टीचर'], math: ['maths', 'math', 'mathematics', 'गणित'], science: ['science', 'physics', 'chemistry', 'विज्ञान'],
  coding: ['coding', 'programming', 'कोडिंग'], languages: ['languages', 'language', 'reading', 'भाषा'], 'study-skills': ['study', 'studying', 'पढ़ाई'], 'digital-safety': ['safety', 'online safety', 'सुरक्षा'], data: ['data', 'analytics', 'डेटा'], games: ['games', 'game', 'fun', 'गेम', 'खेल', 'khel']
};

export function fold(s) {
  return (SITE ? SITE.read(String(s || '')) : String(s || '')).toLowerCase().replace(/[\u200b-\u200f\u2060-\u2069\ufeff]/g, '').normalize('NFC')
    .replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯٠-٩۰-۹]/g, d => { const c = d.charCodeAt(0); return String(c < 0x670 ? c - 0x660 : c < 0x700 ? c - 0x6f0 : (c - 0x966) % 0x80); })
    .replace(/[\u0d7a-\u0d7f]/g, c => ({ 'ൺ': 'ണ്', 'ൻ': 'ന്', 'ർ': 'ര്', 'ൽ': 'ല്', 'ൾ': 'ള്', 'ൿ': 'ക്' })[c])      /* two ways to write the same Malayalam letter */
    .replace(/٪/g, '%').replace(/٫/g, '.').replace(/٬/g, ',').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[ۀہة]/g, 'ه').replace(/[\u064b-\u0652\u0670]/g, '')
    .normalize('NFD').replace(/[\u0300-\u036f\u093c]/g, '').normalize('NFC').replace(/\u093c/g, '');   /* accents and the Hindi nukta */
}
function words(s) { return fold(s).replace(/[^\p{L}\p{M}\p{N}%+.]+/gu, ' ').split(/\s+/).map(w => w.replace(/^\.+|\.+$/g, '')).filter(Boolean); }
function stem(w) { return /^[a-z]{3,}s$/.test(w) && !/(ss|us|is)$/.test(w) ? w.slice(0, -1) : w; }

/* The words that tools are about: a question with one of them is a wish for a tool, not one of the everyday questions in facts.js */
export function toolWords(texts) {
  const out = new Set(words('pdf format chart print download image photo video card template sheet list letter application form app apps tool website maker generator song songs story status essay speech wishes message recipe quotes wallpaper')); texts.forEach(t => words(String(t)).forEach(w => { if (w.length > 2 && !STOP.has(w)) out.add(w); })); return out;
}

/* ---------- the other ten languages ---------- */
/* W.words: { 'rent receipt': 'ভাড়ার রসিদ|...', _: 'words that carry no meaning here' }: what the rules below know, and the ways people say it.
   A star at the end of a word stands for any ending. W.ends: endings that may be taken off a word before looking it up.
   A word that is in no list is looked up by its sound (sound.js): the recogniser and the person may spell it differently.
   names: the words of the tools' names and tags.
   Gives the text in known words, for each of them the words that were really said (they are looked for in the tools' own names), and
   hits: how many words of the list were in it. */
export function translator(W, names = []) {
  const list = [], ends = fold(W.ends || '').split('|').map(e => e.trim()).filter(Boolean).sort((a, b) => b.length - a.length);
  for (const [to, from] of Object.entries(W.words)) from.split('|').forEach(p => {
    const w = fold(p).replace(/[-\u2010-\u2015]/g, ' ').trim().split(/\s+/).filter(Boolean).map(x => ({ s: x.replace(/\*$/, ''), star: /\*$/.test(x) }));
    if (w.length) list.push({ to: to === '_' ? '' : to, w, size: w.length * 1000 + w.reduce((n, x) => n + x.s.length * 2 + (x.star ? 0 : 1), 0) });
  });
  list.sort((a, b) => b.size - a.size); const byFirst = new Map(); list.forEach(p => { const k = p.w[0].s[0]; byFirst.set(k, (byFirst.get(k) || []).concat(p)); });
  const bases = t => { const out = [t]; for (let i = 0, from = 0; i < 2; i++) { const upto = out.length; for (; from < upto; from++) ends.forEach(e => { const b = out[from]; if (b.length - e.length >= 2 && b.endsWith(e) && !out.includes(b.slice(0, -e.length))) out.push(b.slice(0, -e.length)); }); } return out; };
  const NUMS = new Map((W.nums || '').split('|').map((w, i) => [fold(w).trim().replace(/\s+/g, ' '), i + 1])), UNITS = /^(lakhs?|crores?|hazaa?r|thousand|sau|hundred|pratishat|percent|%|saal|years?|mahine|months?)$/;
  const known = new Set(), short = []; list.forEach(p => p.w.forEach(x => { if (x.star) short.push(x.s); else known.add(x.s); })); NUMS.forEach((v, k) => k.split(' ').forEach(x => known.add(x)));
  const hear = ears([...known, ...names]); names.forEach(x => known.add(x)); const knows = t => known.has(t) || STOP.has(t) || bases(t).some(b => known.has(b)) || short.some(x => t.startsWith(x));
  const TOKEN = /\s+|\d+[a-z][a-z0-9]*|[a-z][a-z0-9']*|(?:(?![a-z])[\p{L}\p{M}])+|\d[\d,.]*%?|./gu, isWord = t => /^(\d+[a-z]|[\p{L}\p{M}])/u.test(t);
  return text => {
    const T = (fold(text).replace(/([\p{L}\p{M}])[-\u2010-\u2015](?=[\p{L}\p{M}])/gu, '$1 ').replace(/([\d%])[-'’\u2010-\u2015](?=(?![a-z])\p{L})/gu, '$1 ').replace(/((?![a-z])[\p{L}\p{M}])[-\u2010-\u2015](?=\d)/gu, '$1 ').replace(/(^|\s)'(?=(?![a-z])\p{L})/gu, '$1').replace(/[?!।،؛۔؟"“”‘’]+/g, ' ').match(TOKEN) || []), at = T.map((t, i) => i).filter(i => T[i].trim()), said = new Map(), B = new Map(); let out = '', hits = 0;
    /* words nobody listed: two that are really one ("थंब नेल"), one that is really two ("टाइमटेबल"), another spelling */
    for (let k = 0; k < at.length; k++) {
      const t = T[at[k]]; if (!isWord(t) || t.length < 2 || knows(t)) continue;
      const u = T[at[k + 1]], v = T[at[k - 1]], one = (a, b) => (a && b && isWord(a) && isWord(b) && a.length + b.length > 4 ? hear.same(sound(a) + sound(b)) : null), r = one(t, u), l = one(v, t);
      if (r) { T[at[k]] = r; at.splice(k + 1, 1); continue; } if (l) { T[at[k - 1]] = l; at.splice(k, 1); k--; continue; }
      const h = hear(t); if (h && h.off < .5) { T[at[k]] = h.w; continue; }
      let cut = 0; if (t.length > 6 && !/^[a-z0-9]/.test(t)) for (let i = 3; i < t.length - 2 && !cut; i++) if (!/\p{M}/u.test(t[i]) && known.has(t.slice(0, i)) && known.has(t.slice(i))) cut = i;
      if (cut) { T.splice(at[k], 1, t.slice(0, cut), ' ', t.slice(cut)); at.splice(k + 1, 0, at[k] + 2); for (let j = k + 2; j < at.length; j++) at[j] += 2; k++; continue; }
      if (h) T[at[k]] = h.w;
    }
    const base = t => B.get(t) || (B.set(t, bases(t)), B.get(t)), same = (w, t) => t !== undefined && (w.star ? t.startsWith(w.s) : base(t).includes(w.s));
    const find = k => (byFirst.get((T[at[k]] || ' ')[0]) || []).find(p => p.w.every((w, j) => same(w, T[at[k + j]])));
    /* a number in words ("fifteen", "twenty five") is one when a unit follows ("five lakh"), when "percent" stands before it, or in a sum of two numbers */
    const PCT = /(^| )(pratishat|percent|%)$/, number = k => { const t = T[at[k]], u = T[at[k + 1]]; if (t === undefined) return null; const two = u && NUMS.get(t + ' ' + u); return two ? [two, 2] : NUMS.has(t) ? [NUMS.get(t), 1] : null; };
    let few = 0, does = false; for (let k = 0; k < at.length; k++) { const n = number(k), p = find(k); if (n) { few++; k += n[1] - 1; } else { if (/^\d/.test(T[at[k]])) few++; if (p) { if (words(p.to).some(x => OPS.some(o => o[1].test(x)))) does = true; k += p.w.length - 1; } } }
    const count = k => { const n = number(k), p = n && find(k + n[1]); return n && ((p && UNITS.test(p.to)) || (PCT.test(out.trimEnd()) && !(p && /^(me se|mein se)$/.test(p.to))) || (does && few === 2)) ? n : null; };
    for (let k = 0; k < at.length; k++) {
      const t = T[at[k]], n = count(k); if (n) { out += ' ' + n[0] + ' '; k += n[1] - 1; continue; } if (!isWord(t)) { out += (at[k] && !T[at[k] - 1].trim() ? ' ' : '') + t; continue; }
      const p = find(k);
      if (!p) { out += ' ' + t + ' '; if (base(t).length > 1) said.set(stem(t), base(t).slice(1)); continue; }
      if (p.to) hits++; const own = p.w.flatMap((w, j) => base(T[at[k + j]])); out += ' ' + p.to + ' '; words(p.to).forEach(w => { const f = stem(w); said.set(f, (said.get(f) || []).concat(own)); }); k += p.w.length - 1;
    }
    return { text: out.replace(/\s+/g, ' ').trim(), said, hits };
  };
}

/* ---------- numbers ---------- */
const UNIT = { hajar: 1e3, hajaar: 1e3, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, 'लाख': 1e5, crore: 1e7, crores: 1e7, cr: 1e7, 'करोड': 1e7, k: 1e3, thousand: 1e3, hazar: 1e3, hazaar: 1e3, 'हजार': 1e3, hundred: 100, sau: 100, 'सौ': 100, million: 1e6 };
const UNIT_RE = Object.keys(UNIT).sort((a, b) => b.length - a.length).join('|');
const NUM = '(\\d+(?:\\.\\d+)?)(?:\\s*(' + UNIT_RE + ')(?![\\p{L}\\p{M}]))?';
/* "sadhe 4 hazar" = 4,500; "dhai lakh" = 2,50,000; "5 lakh 50 hazar" = 5,50,000 */
const HALF = [[/(?:\bs[ae]?a[dr]h?e|साढे)\s+(\d+)(?![\d.])/g, .5], [/(?:\bsa[vw]+a|सवा)\s+(\d+)(?![\d.])/g, .25], [/(?:\bp(?:au|ou|o)ne|पौने)\s+(\d+)(?![\d.])/g, -.25]];
function spoken(s) {
  HALF.forEach(([re, x]) => { s = s.replace(re, (m, n) => String(+n + x)); });
  s = s.replace(new RegExp('(?:\\b(dhai|dhaai|adhai)|(ढाई)|\\b(?:dedh|derh)|डेढ)(?=\\s+(?:' + UNIT_RE + ')(?![\\p{L}\\p{M}]))', 'gu'), (m, a, b) => (a || b ? '2.5' : '1.5'));
  const two = new RegExp('(\\d+(?:\\.\\d+)?)\\s*(' + UNIT_RE + ')\\s+(\\d+(?:\\.\\d+)?)\\s*(' + UNIT_RE + ')(?![\\p{L}\\p{M}])', 'u');
  for (let i = 0, m; i < 3 && (m = two.exec(s)) && UNIT[m[2]] > UNIT[m[4]] * (+m[3] >= 100 ? 100 : 1); i++) { const v = +m[1] * UNIT[m[2]] + +m[3] * UNIT[m[4]]; s = s.replace(m[0], v % 1000 ? String(v) : v / 1000 + ' thousand'); }
  /* "4 hazar 500", "2 lakh 5000": a smaller number right after it belongs to it, unless it counts something else (years, %, KB) */
  return s.replace(new RegExp('(\\d+(?:\\.\\d+)?)\\s*(' + UNIT_RE + ')\\s+(\\d{3,5})(?![\\d.]|\\s*(?:%|[/x×*+-]|(?:' + UNIT_RE + '|per ?cent|percentage|pratishat|years?|yrs?|saal|sal|months?|mahine|days?|din|minutes?|kb|mb|km|kg|साल|महीने|दिन|प्रतिशत)(?![\\p{L}\\p{M}])))', 'gu'), (m, a, u, b) => (+b < UNIT[u] ? String(+a * UNIT[u] + +b) : m));
}
function plain(s) { return spoken(fold(SITE ? SITE.cash(s, ' ') : s).replace(/(\d),(?=\d)/g, '$1')).replace(/(\d),(?=\d)/g, '$1').replace(/(?:₹|\brs\.?|\binr\b|\brupees?\b|\brupaye\b|रुपये|रुपए|रु\.?(?![\p{L}\p{M}]))\s*/gu, ' ').replace(/\bper\s?cent(age)?\b|प्रतिशत|फीसदी|प[रर्]्?सेंट(ेज)?|\bpratishat\b/g, m => /age$|ेज$/.test(m) ? ' percentage ' : '%').replace(/\s+/g, ' ').trim()
  .replace(/^(?!.*\d\s*%)(.*?)%\s*(\d+(?:\.\d+)?)(?![\d.]|\s*(?:\/|marks?\b|अंक|of\b|is\b|out\b|ka\b|ke\b|me\b|mein\b|का|के|में))/, '$1$2%'); }      /* "percent 15" is 15% */
function val(m, i) { return Number(m[i]) * (m[i + 1] ? UNIT[m[i + 1]] : 1); }
function amounts(s) { const out = [], re = new RegExp(NUM, 'gu'); let m; while ((m = re.exec(s))) out.push(val(m, 1)); return out; }
export function money(n) { if (SITE) return SITE.money(n); const r = Math.round(n * 100) / 100; return '₹' + r.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(r) ? 0 : 2, maximumFractionDigits: 2 }); }
function num(n) { return (Math.round(n * 1e6) / 1e6).toLocaleString(SITE ? SITE.tag() : 'en-IN', { maximumFractionDigits: 6 }); }

/* small arithmetic parser: + - * / ^ and brackets. No eval. */
export function arithmetic(src) {
  const tk = src.match(/\d+(?:\.\d+)?|\.\d+|[()+\-*/^]/g); if (!tk || tk.join('') !== src.replace(/\s+/g, '')) return null;
  let i = 0;
  const atom = () => { const x = tk[i++]; if (x === '(') { const v = sum(); if (tk[i++] !== ')') throw 0; return v; } if (x === '-') return -power(); if (x === '+') return power(); const n = Number(x); if (x === undefined || !isFinite(n)) throw 0; return n; };
  const power = () => { const b = atom(); if (tk[i] === '^') { i++; return Math.pow(b, power()); } return b; };
  const mul = () => { let v = power(); while (tk[i] === '*' || tk[i] === '/') { const o = tk[i++], r = power(); v = o === '*' ? v * r : v / r; } return v; };
  const sum = () => { let v = mul(); while (tk[i] === '+' || tk[i] === '-') { const o = tk[i++], r = mul(); v = o === '+' ? v + r : v - r; } return v; };
  try { const v = sum(); return i === tk.length ? v : null; } catch (e) { return null; }
}

const MONTHS = [['jan', 'जनवरी'], ['feb', 'फरवरी'], ['mar', 'मार्च'], ['apr', 'अप्रैल'], ['may', 'मई'], ['jun', 'जून'], ['jul', 'जुलाई'], ['aug', 'अगस्त'], ['sep', 'सितंबर', 'सितम्बर'], ['oct', 'अक्टूबर', 'अक्तूबर'], ['nov', 'नवंबर', 'नवम्बर'], ['dec', 'दिसंबर', 'दिसम्बर']].map(a => a.map(fold));
function findDate(s) {
  let m = /\b(\d{1,2})[\/\-. ](\d{1,2})[\/\-. ](\d{4})\b/.exec(s), d, mo, y;
  const iso = m ? null : /\b((?:19|20)\d\d)[\/\-. ](\d{1,2})[\/\-. ](\d{1,2})\b/.exec(s);
  if (m) { d = +m[1]; mo = +m[2]; y = +m[3]; if (SITE && SITE.mdy() && d <= 12) [d, mo] = [mo, d]; } else if (iso) { y = +iso[1]; mo = +iso[2]; d = +iso[3]; }
  else {
    const mi = t => MONTHS.findIndex(a => a.some(x => t.indexOf(x) === 0));
    if ((m = /(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([\p{L}\p{M}]{3,})\s+(\d{4})/u.exec(s)) && mi(m[2]) >= 0) { d = +m[1]; mo = mi(m[2]) + 1; y = +m[3]; }
    else if ((m = /([\p{L}\p{M}]{3,})\s+(\d{1,2})(?:st|nd|rd|th)?\s+(\d{4})/u.exec(s)) && mi(m[1]) >= 0) { d = +m[2]; mo = mi(m[1]) + 1; y = +m[3]; }
    else return null;
  }
  return day(y, mo, d);
}
/* "2000 august 15", "15 august, 2000", "2000 ke 15 august": one year, one month's name and one day in any order */
function looseDate(s) {
  const alone = re => [...s.matchAll(re)].map(m => m[1]), y = alone(/(?:^|[^\d.])((?:19|20)\d\d)(?![\d.])/g), d = alone(/(?:^|[^\d.])([0-3]?\d)(?![\d.])/g);      /* no (?<!...) in this folder: an iPhone before iOS 16.4 cannot read the file then, and the whole page stands still */
  const mo = [...new Set(words(s).map(w => MONTHS.findIndex((a, i) => a.slice(1).includes(w) || (w.length >= 3 && FULL_MONTHS[i].indexOf(w) === 0))).filter(i => i >= 0))];
  return y.length === 1 && d.length === 1 && mo.length === 1 ? day(+y[0], mo[0] + 1, +d[0]) : null;
}
const FULL_MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
function day(y, mo, d) {
  const dt = new Date(y, mo - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d ? dt : null;
}
export function ageOn(b, now) {
  let t = (now.getFullYear() - b.getFullYear()) * 12 + now.getMonth() - b.getMonth();
  /* the same day of the month t months later, or that month's last day when it is shorter */
  const at = n => { const last = new Date(b.getFullYear(), b.getMonth() + n + 1, 0).getDate(); return new Date(b.getFullYear(), b.getMonth() + n, Math.min(b.getDate(), last)); };
  if (at(t) > now) t--;
  const y = Math.floor(t / 12), m = t % 12, d = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12) - at(t)) / 864e5);
  return { y, m, d };
}

/* two numbers and then what to do with them, as people say it in India: "125 aur 75 jodo", "12 ko 8 se guna karo", "100 me se 30 ghatao".
   Only when nothing else is said: "2 pdf aur 3 photo jodo" is a job for a tool. */
const OPS = [['+', /^(plus|jama|jod|jodo|jodna|jodne|jodkar|jode|add|added|adding|sum|जोड|जोडो|जोडना|जोडने|जोडकर|जोडें|जमा)$/], ['-', /^(minus|ghata|ghatao|ghatana|ghatane|ghatakar|subtract|घटा|घटाओ|घटाना|घटाने|घटाकर|घटाएं)$/], ['×', /^(times|guna|multiply|multiplied|multiplying|गुणा|गुना)$/], ['÷', /^(divide|divided|bhag|bhaag|भाग|भागा|बटा)$/]];
const FILLER = new Set(('ko ka ki ke se me mein par aur and of by with to from the is are kya kitna kitne kitni hota hote hoti hai hain ho hoga hoge honge karo kar kare karein karne karna karke kiya do de dein dijiye batao bataiye what whats how much calculator calculate answer number numbers bachega bache bachenge bacha toh to please if i we you get when both dono ye yah this these then can solve ' +
  'को का की के से में पर और क्या कितना कितने कितनी होता होते होती है हैं हो होगा होंगे करो कर करें करने करना करके किया दो दें दीजिए बताओ बताइए दोनों तो बचेगा बचेंगे बचे बचा आएगा बनेगा').split(' ').map(fold));
function twoNumbers(s) {
  const am = amounts(s); if (am.length !== 2 || /%|percentage/.test(s)) return null;
  const w = words(s.replace(new RegExp(NUM, 'gu'), ' ').replace(/[+*/^=()-]/g, ' # ')), less = /\d\s*(?:me se|mein se|में से)(?![\p{L}\p{M}])|\bfrom \d/u.test(s) ? /^(take|reduce|kam|hata|hatao|hatana|nikal|nikalo|nikala|nikale|remove|subtracted|कम|हटा|हटाओ|निकाल|निकालो|निकाला|निकालें|निकाले|गए)$/ : /^$/, op = [...new Set(w.map(x => (OPS.find(o => o[1].test(x)) || [less.test(x) ? '-' : ''])[0]).filter(Boolean))]; if (op.length !== 1) return null;
  const left = w.filter(x => !FILLER.has(x) && !less.test(x) && !OPS.some(o => o[1].test(x))); if (left.length > 2 || left.some(x => /[a-z\u0900-\u097f]/.test(x))) return null;
  let [a, b] = am; if (op[0] === '-' && (/\d\s*from\b/.test(s) || /\d.*\D\d[\d.]*\s*(?:me se|mein se|में से)(?![\p{L}\p{M}])/u.test(s))) [a, b] = [b, a];
  const v = op[0] === '+' ? a + b : op[0] === '-' ? a - b : op[0] === '×' ? a * b : b ? a / b : null; return { a, b, o: op[0], v };
}

function sums(raw, L, now) {
  const s = plain(raw), tool = (...a) => a.map(slug => ({ type: 'tool', slug }));
  const pct = new RegExp('(\\d+(?:\\.\\d+)?)\\s*%').exec(s);

  const levy = SITE ? pct && /\b(vat|gst|hst|tax|tip|gratuity)\b/.exec(s) : /\bgst\b|जीएसटी/.exec(s);        /* abroad: any tax or tip, when its percentage is said */
  if (levy && /\d/.test(s)) {
    const rest = pct ? s.replace(pct[0], ' ') : s, am = amounts(rest);
    if (am.length === 1 && am[0] > 0) {
      const rate = pct ? Number(pct[1]) : 18, a = am[0], incl = /\b(remove|inclusive|including|included|exclude|excluding|reverse|hata|hatao|hatana|nikal|nikalo|ghatao|kam)\b|हटा|सहित|शामिल|समेत|बिना|निकाल|घटा|कम कर|\d\s*(me se|mein se|में से)(?=\s)/.test(s);
      const items = SITE ? tool(/^(tip|gratuity)$/.test(levy[0]) ? 'split-bill' : 'quotation-maker', 'percentage-calculator') : tool('gst-calculator', 'gst-invoice-maker', 'quotation-maker');
      if (incl) { const base = a / (1 + rate / 100); return { say: L.gstOut(rate, money(a), money(base), money(a - base), !pct), items }; }
      const tax = a * rate / 100; return { say: L.gstAdd(rate, money(a), money(tax), money(a + tax), !pct, levy[0]), items };
    }
  }
  if ((/\bemi\b|\bloan\b|ईएमआई|लोन/.test(s) || (SITE && /\bmortgage\b/.test(s))) && pct) {
    const t = new RegExp('(\\d+(?:\\.\\d+)?)\\s*-?\\s*(years?|yrs?|saal|sal|साल|वर्ष|months?|mahine|महीने|माह)').exec(s);
    const am = amounts(s.replace(pct[0], ' ').replace(t ? t[0] : '\u0000', ' '));
    if (t && am.length >= 1 && am[0] >= 100) {
      const n = Math.round(Number(t[1]) * (/^(month|mahin|मही|माह)/.test(t[2]) ? 1 : 12)), r = Number(pct[1]) / 1200, p = am[0];
      if (n > 0) { const emi = r ? p * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : p / n; return { say: L.emi(money(Math.round(p)), pct[1], n, money(Math.round(emi)), money(Math.round(emi * n - p))), items: tool('emi-savings-calculator', 'monthly-budget-planner') }; }
    }
  }
  let m;
  const after = twoNumbers(s); if (after) return after.v === null ? { say: L.divZero, items: [] } : { say: L.sum(num(after.a) + ' ' + after.o + ' ' + num(after.b), num(after.v)), items: tool('scientific-calculator') };
  const outOf = (a, b) => ({ say: L.outOf(num(a), num(b), num(Math.round(a / b * 10000) / 100)), items: tool('percentage-calculator', 'cgpa-percentage-calculator') });
  /* "2000 me se 15%" is 15% of 2000; "60 me se 45 ... percent?" is 45 out of 60 */
  if ((m = new RegExp(NUM + '\\s*(?:(?:me se|mein se|में से)\\s*(\\d+(?:\\.\\d+)?)\\s*%|(?:me|mein|में|ka|ke|का|के)\\s*(\\d+(?:\\.\\d+)?)\\s*(?:%|percentage))', 'u').exec(s)) || (m = new RegExp('^' + NUM + '\\s+(\\d+(?:\\.\\d+)?)\\s*%$', 'u').exec(s.replace(/\b(kitna|hai|hota|is|what)\b/g, ' ').trim()))) { const p = m[3] || m[4]; return { say: L.pctOf(p, num(val(m, 1)), num(val(m, 1) * Number(p) / 100)), items: tool('percentage-calculator') }; }
  if (!pct && /%|percentage/.test(s) && (m = /(\d+(?:\.\d+)?)\s*(?:marks?|अंक|अंकों|नंबर)?\s*(?:ka|ke|me|mein|का|के|में)\s*(\d+(?:\.\d+)?)(?![\d.])/.exec(s)) && amounts(s).length === 2 && Number(m[1]) > 0 && Number(m[2]) > 0) return outOf(Math.min(+m[1], +m[2]), Math.max(+m[1], +m[2]));
  if ((m = /%\s*(?:is\s*)?(\d+(?:\.\d+)?)\s*(?:is\s*)?(?:out )?of\s*(\d+(?:\.\d+)?)/.exec(s)) && Number(m[2]) > 0) return outOf(Number(m[1]), Number(m[2]));
  if ((m = /(\d+(?:\.\d+)?)\s*(?:marks?\s*)?(?:out of|\/|में से|mein se|me se)\s*(\d+(?:\.\d+)?)/.exec(s)) && (/out of|से| se/.test(m[0]) || /percent|%|marks|अंक|नंबर/.test(s)) && Number(m[2]) > 0) {
    let a = Number(m[1]), b = Number(m[2]); const se = /से/.test(m[0]) || / se/.test(m[0]); if (se) [a, b] = [Math.min(a, b), Math.max(a, b)];
    /* "40 se 60 pages" is a range, and house number 12/3 is not a mark */
    const bare = words(s.replace(m[0], ' ')).every(x => FILLER.has(x) || /^\d/.test(x));
    if (!(se && !bare && !/percent|%|marks|अंक|नंबर/.test(s)) && !(/\//.test(m[0]) && a > b)) return outOf(a, b);
  }
  if ((m = new RegExp('(\\d+(?:\\.\\d+)?)\\s*%\\s*(?:of|का|ka)\\s*' + NUM, 'u').exec(s))) return { say: L.pctOf(m[1], num(val(m, 2)), num(val(m, 2) * Number(m[1]) / 100)), items: tool('percentage-calculator') };
  if ((m = new RegExp(NUM + '\\s*(?:का|ka)\\s*(\\d+(?:\\.\\d+)?)\\s*%', 'u').exec(s))) return { say: L.pctOf(m[3], num(val(m, 1)), num(val(m, 1) * Number(m[3]) / 100)), items: tool('percentage-calculator') };
  /* "15% 2000 ka", "1000 par 18%", "2000 se 15% kitna": one percent, one number and nothing else that means something */
  if (pct && !/of what|\bis\s+\d+(\.\d+)?\s*%/.test(s)) { const rest = s.replace(pct[0], ' '), am = amounts(rest); if (am.length === 1 && !/[+*/^=-]/.test(rest) && words(rest.replace(new RegExp(NUM, 'gu'), ' ')).every(x => FILLER.has(x) || /^(hare?|dar|rate|at|on|out|off|discount|chh?[uo]+t|हर|दर|छूट)$/.test(x))) return { say: L.pctOf(pct[1], num(am[0]), num(am[0] * Number(pct[1]) / 100)), items: tool('percentage-calculator') }; }
  /* "percent kitna, 45 marks 60 me se" */
  if (!pct && /%|percentage/.test(s) && (m = /(\d+(?:\.\d+)?)\s*(?:marks?|अंक|नंबर)?\s+(\d+(?:\.\d+)?)\s*(?:me se|mein se|में से)/.exec(s)) && Math.min(+m[1], +m[2]) > 0) return outOf(Math.min(+m[1], +m[2]), Math.max(+m[1], +m[2]));
  if (/\b(born|birth|dob|age|umar|umr|janm)\b|जन्म|उम्र|पैदा/.test(s)) {
    const b = findDate(s) || looseDate(s);
    if (b && b <= now) { const a = ageOn(b, now); return { say: L.age(a.y, a.m, a.d), items: tool('age-date-calculator') }; }
  }
  const ex = s.replace(/^(what is|what's|whats|calculate|solve|how much is|kitna hota hai|kya hai)\s+/, '').replace(/\b(plus|jama)\b|जोड़?/g, '+').replace(/\bminus\b|घटा/g, '-').replace(/\b(times|multiplied by|into|guna)\b|गुणा/g, '*').replace(/\b(divided by|over)\b|भाग/g, '/').replace(/[x×]/g, '*').replace(/÷/g, '/')
    .replace(/\b(kitna hota hai|kitna hai|equals?|is)\b|कितना होता है|कितना है|क्या है|[=?]/g, ' ').trim();
  if (/\d\s*[+\-*/^]\s*[\d(.]/.test(ex)) { const v = arithmetic(ex); if (v !== null && isFinite(v)) return { say: L.sum(ex.replace(/\s*([+\-*/^])\s*/g, ' $1 ').replace(/\*/g, '×').replace(/\//g, '÷'), num(v)), items: tool('scientific-calculator') }; if (v !== null) return { say: L.divZero, items: [] }; }
  return null;
}

/* ---------- search ---------- */
function indexOf(docs) {
  const df = new Map(), named = new Set();      /* named: numbers that are a name (2048) */
  docs.forEach(d => { d.all = new Set([...d.title, ...d.tags, ...d.desc]); d.all.forEach(w => df.set(w, (df.get(w) || 0) + 1)); d.title.forEach(w => { if (/^\d{4}$/.test(w)) named.add(w); }); });
  const N = docs.length, idf = w => Math.log(1 + N / (df.get(w) || .5));
  function hit(d, w) {
    if (d.title.has(w)) return 4; if (d.tags.has(w)) return 2.4; if (d.desc.has(w)) return 1;
    if (w.length >= 4) { for (const t of d.title) if (t.indexOf(w) === 0 || (t.length >= 5 && w.indexOf(t) === 0)) return 2.6; for (const t of d.tags) if (t.indexOf(w) === 0) return 1.5; }
    return 0;
  }
  return function search(q, said) {
    const raw = words(fold(SITE ? SITE.cash(q, ' ') : q).replace(/(\d)\s*(?:rupaye|rupees?|rs|रुपये|रुपए)(?![\p{L}\p{M}])/gu, '$1')).filter(w => !STOP.has(w) && (named.has(w) || !/^[\d.%+]+(kb|mb)?$/.test(w))).map(stem), uniq = [...new Set(raw)];
    if (!uniq.length) return [];
    const phrase = uniq.join(' '), size = uniq.reduce((n, w) => n + (!/^[a-z0-9]/.test(w) && !df.has(w) && !(said && said.has(w) && said.get(w).some(x => df.has(x))) ? .5 : 1), 0);      /* for "near": a word of the person's language that no tool knows says little */
    return docs.map(d => {
      let sc = 0, got = 0; const used = new Set();      /* a word of the person's own counts once, also when it stands for two of ours */
      uniq.forEach(w => {
        let b = hit(d, w) * idf(w);
        let own = null; if (said && said.has(w)) said.get(w).forEach(x => { const v = hit(d, x) * idf(x); if (v > b && !used.has(x)) { b = v; own = x; } }); if (own) used.add(own);
        (SYNF[w] || []).forEach(x => { const f = stem(fold(x)); b = Math.max(b, hit(d, f) * idf(f) * .85); });
        if (b > 0) { got++; sc += b; }
      });
      if (!sc) return null;
      if (uniq.length > 1) { if (d.text.indexOf(phrase) >= 0) sc *= 1.6; else for (let i = 0; i < uniq.length - 1; i++) if (d.text.indexOf(uniq[i] + ' ' + uniq[i + 1]) >= 0) sc *= 1.2; }
      if (uniq.includes('pdf') && !d.all.has('pdf')) sc *= .6;      /* a PDF was named: a tool for other files is second best */
      if (d.name && (' ' + phrase + ' ').indexOf(' ' + d.name + ' ') >= 0) sc *= 1.25;      /* the tool's whole name was said: "secret words game" */
      return { d, sc: sc * (.35 + .65 * got / uniq.length) * (d.boost || 1), cover: got / uniq.length, near: got / size, n: got };
    }).filter(Boolean).sort((a, b) => b.sc - a.sc);
  };
}

/* the languages of the site, by the names people use */
const NAMES = Object.fromEntries(Object.entries({ en: 'english|angrezi|angreji|अंग्रेजी|इंग्लिश', hi: 'hindi|हिंदी|हिन्दी', ta: 'tamil|तमिल', te: 'telugu|तेलुगु|तेलुगू', kn: 'kannada|कन्नड', ml: 'malayalam|मलयालम', mr: 'marathi|मराठी', bn: 'bengali|bangla|बांग्ला|बंगाली|बंगला', gu: 'gujarati|गुजराती', pa: 'punjabi|पंजाबी', or: 'odia|oriya|ओडिया|उडिया', ur: 'urdu|उर्दू' }).map(([k, v]) => [k, new RegExp('(^| )(' + v.split('|').map(fold).join('|') + ')( |$)')]));
const FULL = { en: 'english', hi: 'hindi', ta: 'tamil', te: 'telugu', kn: 'kannada', ml: 'malayalam', mr: 'marathi', bn: 'bengali', gu: 'gujarati', pa: 'punjabi', or: 'odia', ur: 'urdu' };

const UNITS_OF = /^(k(ilo)?m(et(er|re)s?)?|miles?|k(ilo)?g(ram)?s?|kilos?|pounds?|lbs?|cm|centimet(er|re)s?|mm|millimet(er|re)s?|inch(es)?|feet|foot|ft|met(er|re)s?|yards?|lit(er|re)s?|gallons?|ml|ounces?|oz|celsius|fahrenheit|grams?|quintals?|tons?|tonnes?)$/;

export function createBrain({ apps, videos, popular = [], strings, hindi = null }) {
  const bySlug = new Map(apps.map(a => [a.slug, a]));
  const NO = /(^| )(no|na|नहीं)(?= |$)/g;        /* "yes or no" among the tags: a no in a sentence means nothing */
  const mk = (ref, title, tags, desc, boost) => { const w = s => new Set(words(s).map(stem)); return { ref, title: w(title), tags: w(tags.replace(NO, ' ')), desc: w(desc), text: words(title + ' ' + tags).map(stem).join(' '), boost }; };
  const found = indexOf(apps.map(a => mk({ type: 'tool', slug: a.slug }, Object.values(a.title).join(' ') + ' ' + a.slug.replace(/-/g, ' '), a.tags, Object.values(a.desc).join(' '), popular.includes(a.slug) ? 1.15 : 1)).map((d, i) => Object.assign(d, { name: words(apps[i].slug.replace(/-/g, ' ')).filter(w => !STOP.has(w)).map(stem).join(' ') })));
  /* a tool with a rule of its own stays back when that rule says nothing: "calendar" and "time" are not about prayers, a "roll number" is not about dice */
  const BACK = { 'prayer-times': .3, 'hcf-lcm-factors': .5, 'flip-coin-roll-dice': .7, 'word-unscrambler': .7, 'stylish-text': .7, 'time-calculator': .5, 'video-cutter': .6, 'grade-calculator': .4 };
  /* below 0: only by its own rule */
  Object.assign(BACK, { 'due-date-calculator': -1, 'tithi-panchang': .5, 'morse-code': .3 });
  const tools = (q, said) => { const h = found(q, said); if (!h.some(x => BACK[x.d.ref.slug])) return h; const own = lead(fold(q).replace(/[?!।,]+/g, ' ').replace(/\s+/g, ' ').trim()); h.forEach(x => { const s = x.d.ref.slug; if (s !== own && BACK[s]) x.sc *= BACK[s]; }); return h.sort((a, b) => b.sc - a.sc); };
  const rule = s => LEAD.find(([slug, yes, no]) => bySlug.has(slug) && yes.test(s) && !(no && no.test(s))) || [], lead = s => rule(s)[0];
  const vids = indexOf(videos.map(v => mk({ type: 'video', id: v.id }, v.title, '', '', v.min ? 1.5 : 1)));

  function pick(hits, max) { if (!hits.length) return []; const top = hits[0].sc; return hits.filter(h => h.sc >= top * .5).slice(0, max).map(h => h.d.ref); }

  const turn = {}; let said = null, facts = null, about = null;
  /* the words of the tools' names and tags, in the languages of this page */
  const names = l => { const s = new Set(), own = apps.map(a => a.title[l] || '').join('').match(/(?![a-z])\p{L}/giu) || ['अ'], sheet = own[0].charCodeAt(0) >> 7, ok = w => w.length > 2 && w !== 'iphone' && !/^\d/.test(w) && (/^[a-z]/.test(w) || w.charCodeAt(0) >> 7 === sheet || (l === 'ur' && w.charCodeAt(0) >> 8 === 6)); apps.forEach(a => words(Object.values(a.title).join(' ') + ' ' + a.slug.replace(/-/g, ' ')).forEach(w => s.add(w))); apps.forEach(a => words(a.tags).forEach(w => s.add(w))); return [...s].filter(ok); };
  const inWords = (text, L, lang) => { const W = L.words ? L : lang === 'hindi' ? hindi : null; if (!W) return { text, said: null, hits: 0 }; if (!turn[lang]) turn[lang] = translator(W, names(lang === 'hindi' ? 'hi' : lang).concat(lang === 'hindi' ? words(Object.keys(W.words).join(' ')).filter(w => w.length > 3) : [])); return turn[lang](text); };
  /* Hindi number words where a number is meant: "चार हजार पांच सौ का 10%" = 4500, "सात का पहाड़ा" = 7, "125 और 75 कितने" = 125 + 75 */
  let HN = null; const BIG = [['सौ', 100], ['हजार', 1e3], ['लाख', 1e5], ['करोड', 1e7]];
  function digits(text) {
    if (!hindi || !/[\u0900-\u097f]/.test(text)) return text; if (!HN) HN = new Map(hindi.nums.split('|').map((w, i) => [fold(w), i + 1]).filter(x => x[0] !== 'सौ'));
    const T = fold(text).split(/\s+/).filter(Boolean), out = [], big = w => (BIG.find(b => b[0] === w) || [])[1], one = w => (/^\d+$/.test(w || '') ? +w : HN.get(w));
    for (let i = 0; i < T.length; i++) {
      let j = i, sum = 0, v, n = 0; while ((v = one(T[j])) !== undefined) { const b = big(T[j + 1]); if (n && !b && (v >= 100 || /^\d/.test(T[j]) || /^(प्रतिशत|परसेंट|पर्सेंट|%|साल|वर्ष|महीने|दिन|बजे)$/.test(T[j + 1] || ''))) break; sum += b ? v * b : v; j += b ? 2 : 1; n++; if (!b) break; }
      out.push(!n || (n === 1 && j === i + 1 && !/^(का|के|की|प्रतिशत|परसेंट|पर्सेंट|%|प्लस|माइनस|गुणा)$/.test(T[j] || '')) || (n === 1 && /^\d/.test(T[i])) || (T[i] === 'एक' && j === i + 1) ? T[i] : String(sum)); if (out[out.length - 1] === String(sum)) i = j - 1;
    }
    return out.join(' ').replace(/^(\d+) और (\d+)(?= (का जोड|को जोड|जोड|मिलाकर|मिला|कितन))/, '$1 + $2');
  }
  /* the other site has fewer tools and pages: nothing may lead to what is not there */
  function there(r, L) {
    const ok = i => i.type !== 'tool' || bySlug.has(i.slug), a = r.action; r.items = (r.items || []).filter(ok); if (r.near) r.near = r.near.filter(ok); if (!a) return r;
    if (a.lang) return { say: SITE.english, items: [] }; if (a.href === 'course.html') r.action = { go: 'explore', cat: 'learn-ai' }; else if (SITE.pages[a.go]) r.action = { href: SITE.pages[a.go] }; else if (/^(signin|schools|business)$/.test(a.go || '')) return { say: L.unknown, items: [], hint: true };
    return r;
  }
  /* English and Hindi: the rules first look at the question as it is. What they do not know is asked once more in known words (lang/hi-words.js) */
  function ask(text, ctx) { return SITE ? there(askHere(text, ctx), strings.en) : askHere(text, ctx); }
  function askHere(text, ctx) {
    { const L = strings[ctx.lang] || strings.en; if (noBaby(fold(text)) || (L.words && noBaby(fold(inWords(text, L, ctx.lang).text), fold(text), L.boygirl))) return { say: L.unknown, items: [] }; }
    const lang = strings[ctx.lang] ? ctx.lang : 'en', L = strings[lang], fact = facts && !/(^|आज (की|कौन ?सी) |कल (की|कौन ?सी) )तिथि/.test(text) && facts.answer(text, lang, Object.assign({ today: L.date, tool: w => (about = about || toolWords(apps.flatMap(a => [a.title.en, a.title[lang] || '', a.title.hi || '', a.tags || '']))).has(w) }, ctx)); if (fact) return fact;
    if (!L.words) text = digits(text); const first = answer(L.words ? inWords(text, L, lang) : { text, said: null }, lang, ctx);
    if (L.words || !hindi || first.sc === undefined) return first;
    const t = inWords(text, L, 'hindi'); if (!t.hits) return first; const second = answer(t, lang, ctx);
    return second.sc === 0 && !second.sure && !(second.near && second.near.length) ? first : second;
  }
  function answer(q, lang, ctx) {
    const L = strings[lang], last = ctx.last || [], now = ctx.now || new Date(), max = ctx.max || 5; let text = q.text; said = q.said;      /* max: how many cards fit on the screen */
    let s = fold(text).replace(/[?!।,]+/g, ' ').replace(/\s+/g, ' ').trim(), W = s.split(' ');
    const is = re => re.test(s);
    if (!s) return { say: L.empty, items: [] };

    if (is(/^(stop|quiet|cancel|bas|chup|ruko|रुको|बस|चुप)( now| please)?$/)) return { say: '', items: [], action: { stop: true } };
    /* "can you speak in hindi" changes the language; "bank application in hindi" is a search: every other word must be about talking */
    const onlyTalk = s.split(' ').every(w => /^(in|to|speak|speaking|switch|change|talk|talking|reply|answer|continue|chat|say|hindi|english|tamil|telugu|kannada|malayalam|marathi|bengali|bangla|gujarati|punjabi|odia|urdu|me|mein|bolo|baat|karo|karein|language|the|it|me|with|you|u|we|i|can|could|will|would|want|like|let|lets|us|s|do|please|pls|now|only|this|site|website|page|everything|all|again|back|show|see|open|use|ok|okay|hey|hi|hello|from)$/.test(w));
    const named = Object.keys(NAMES).filter(k => NAMES[k].test(s)), aside = /typ|translat|convert|voice|letter|phrase|sentence|meaning|words?|vaky|वाक्य|khadi|varnamala|alphabet|number|counting|ginti|chart|names?\b|naam|fruit|vegetable|animal|bird|colou?r|months?\b|days?\b|नाम|बारहखडी|बाराखडी|वर्णमाला|गिनती|पहाडे|पहाडा|चार्ट/;
    if (named.length === 1 && W.length <= 6 && !is(aside) && (named[0] === 'en' || named[0] === 'hi' ? L.words : true)) {      /* "speak in Tamil", "தமிழில் பேசு" */
      const to = named[0]; if ((onlyTalk && (is(/\b(in|to|speak|switch|change|talk)\b.*\b[a-z]+$/) || is(/^[a-z]+ (me|mein)( baat)? (bolo|baat|karo|karein)/))) || is(/में (बोलो|बात)/) || (L.words && to !== lang && W.length === 1 && (to === 'en' || to === 'hi'))) return { say: strings[to] ? strings[to].switched : '', items: [], action: { lang: to } };
    }
    if ((onlyTalk && is(/\b(in|to|speak|switch|change|talk)\b.*\bhindi\b$/) || is(/^hindi$|\bhindi (me|mein) bolo$|^hindi (me|mein) baat karo|^(हिंदी|हिन्दी)$|(हिंदी|हिन्दी) में (बोलो|बात)/)) && W.length <= 6 && named.length < 2 && !is(aside)) return { say: strings.hi.switched, items: [], action: { lang: 'hi' } };
    if ((onlyTalk && is(/\b(in|to|speak|switch|change|talk)\b.*\benglish\b$/) || is(/^english$|\benglish (me|mein) bolo$|(अंग्रेजी|इंग्लिश) में (बोलो|बात)|^(अंग्रेजी|इंग्लिश)$/)) && W.length <= 6 && named.length < 2 && !is(aside)) return { say: strings.en.switched, items: [], action: { lang: 'en' } };

    { const [slug, , , next = []] = rule(s); if (slug) { const a = bySlug.get(slug), by = next.filter(x => bySlug.has(x)), rest = by.map(x => ({ type: 'tool', slug: x })).concat(pick(tools(text, said).filter(h => h.d.ref.slug !== slug && !by.includes(h.d.ref.slug) && h.cover >= .6 && h.sc >= 6), max - 1 - by.length)), items = [{ type: 'tool', slug }, ...rest]; return { cue: rest.length ? 'found' : 'one', say: rest.length ? L.best(a.title[lang], a.desc[lang], rest.length) : L.only(a.title[lang], a.desc[lang]), items, query: text, said }; } }

    /* following up on the cards on screen */
    if (last.length) {
      const nth = [/\b(first|1st|pehla|pahla)\b|पहला|पहली|पहले/, /\b(second|2nd|doosra|dusra)\b|दूसरा|दूसरी/, /\b(third|3rd|teesra|tisra)\b|तीसरा|तीसरी/, /\b(fourth|4th|chautha)\b|चौथा|चौथी/, /\b(fifth|5th)\b|पांचवा/].findIndex(r => r.test(s));
      if (nth >= 0 && W.length <= 5) return last[nth] ? { say: L.opening, items: last, action: { open: last[nth] } } : { say: L.onlyN(last.length), items: last };
      if (is(/^(yes|yeah|yep|ok|okay|sure|open|open it|open that|open this|launch it|start it|go|do it|haan|ha|kholo|ise kholo|हां|हाँ|खोलो|इसे खोलो|खोलिए)( please| open| open it| it| ise| kholo| खोलो)*$/)) return { say: L.opening, items: last, action: { open: last[0] } };
      if (is(/^(more|show more|others?|something else|next|aur|aur dikhao|और|और दिखाओ|दूसरे)( please| options?)?$/) && ctx.query) {
        const seen = new Set((ctx.shown || last).map(i => i.slug || i.id)), all = tools(ctx.query, ctx.said), more = all.filter(h => !seen.has(h.d.ref.slug) && h.sc >= all[0].sc * .3).slice(0, max).map(h => h.d.ref);
        return more.length ? { say: L.more, items: more, query: ctx.query, said: ctx.said } : { say: L.noMore, items: last, query: ctx.query, said: ctx.said };
      }
    }
    if (is(/^(hi|hello|hey|namaste|namaskar|good (morning|afternoon|evening)|नमस्ते|नमस्कार|हेलो|हैलो)( there| ji| जी| pathshala)?$/)) return { say: L.hello, items: [] };
    const THANKS = /\b(thanks|thank you|thankyou|dhanyavad|dhanyawad|shukriya)\b|धन्यवाद|शुक्रिया/g;
    if (is(new RegExp(THANKS.source))) {      /* "thanks, now make the PDF smaller" is about the PDF */
      const rest = s.replace(THANKS, ' ').replace(/\b(so|very|much|a lot|lots?|many|really|bahut|ji|bhai|sir|madam|for|your|help|aapka|aapki)\b|बहुत|जी|भाई|सर|आपका|आपकी/g, ' ').replace(/\s+/g, ' ').trim(), h = rest.split(' ').length > 1 ? tools(rest, said) : []; if ((!h.length || h[0].cover < .5 || h[0].sc < 6) && !(/\d/.test(rest) && sums(rest, L, now))) return { say: L.thanks, items: [] };
      text = fold(text).replace(THANKS, ' ').trim(); s = rest.replace(/\s+/g, ' '); W = s.split(' ');
    }
    if (L.words && !last.length && is(/^(ka|ke|ki|more|others?)$/)) return { say: L.empty, items: [] };
    if (!last.length && is(/^(yes|yeah|ok|okay|no|nope|haan|han|ha|nahi|nahin|theek hai|thik hai|accha|achha|हां|हाँ|नहीं|ठीक है|अच्छा)$/)) return { say: L.empty, items: [] };
    /* the questions about the assistant itself: answered with the words under "More" (L.faq) */
    const own = [[3, /^(all |everything )?(is it free( hai)?|is (it|this|everything|the site|this site) (really |all |completely )?free|(is it )?free of (cost|charge)|do i (have|need) to pay|does (it|this) cost( anything| money)?|(kya )?(ye|yah|yeh|sab|site)? ?(free|muft) hai( kya)?|(iske |iska |kya )*(paise|paisa) (lagta|lagte|lagega|lagenge|dena)( hai| hain| hoga)?( kya)?|(क्या )?(यह |ये |सब )?(फ्री|मुफ्त) है( क्या)?|(क्या )?(इसके|इसका)? ?(कोई )?(पैसे|पैसा) (लगता|लगते|लगेगा|लगेंगे|देना)( है| हैं| होगा)?( क्या)?)$/],
      [4, /^((do|are) you (record|recording)( me| my voice)?|is my voice (being )?(recorded|saved|stored)|(kya )?meri aa?wa+[jz] record (hoti|ho rahi) hai( kya)?|(क्या )?मेरी आवाज रिकॉर्ड (होती|हो रही) है( क्या)?)$/],
      [2, /^(which|what|how many) languages? (do|can|are)?.*(you|understand|speak|know|there)|^(aap |tum )?(kaun|kitni|konsi|kaunsi)( kaun| si)* (bhasha|language)(ye|yen|on|s)? (samajhte|samajh|bolte|aati|jaante)|(कौन सी|कितनी) भाषा(एं|एँ|ओं|यें)? (समझते|समझती|समझता|बोलते|आती)/], [1, /^(is (this|it)|are you) (like |the same as )?chat ?gpt$|^(kya )?(ye|yah|aap) chat ?gpt (jaisa|hai|ho)/]].find(x => x[1].test(s));
    if (own && L.faq) { const t = L.faq[own[0]][1].replace(/\{n\}/g, apps.length); return { say: own[0] === 3 && /\b(free|muft)\b|फ्री|मुफ्त/.test(s) ? t.replace(/^[^.।۔]{1,12}[.।۔]\s+/, '') : t, items: [] }; }      /* "is it free?" is not answered with "No." */
    if (is(/who are you|your name|are you (a |an )?(ai|robot|human|real|chatgpt|gemini|jarvis)|tum kaun|aap kaun|(तुम|आप) कौन/)) return { say: L.who, items: [] };
    if (is(/what (all )?can (you|i) do|what do you do|how (do|does) (you|this) work|^help( me)?$|kya kar sakte|क्या कर सकते|^मदद/)) return { say: L.can(apps.length), items: [], hint: true };
    if (is(/what('?s| is) the time|what time|kitne baje|time kya|कितने बजे|समय क्या|^(abhi |अभी )?(time|samay|टाइम|समय) (bata\w*( do)?|बता\S*( दो)?|क्या( हुआ| हो रहा| हो गया)?( है)?)$/) && !is(PRAYER) && !is(/match|train|flight|\bbus\b|film|movie|\bkal\b|tomorrow|मैच|ट्रेन|गाडी|बस |फिल्म|शो |कल |दुकान|बैंक|स्कूल/)) return { say: L.time(now), items: [] };
    if (is(/what('?s| is) (the |today'?s )?date|which day|aaj kya (tarikh|din)|आज (क्या|कौन)/)) return { say: L.date(now), items: [{ type: 'tool', slug: 'age-date-calculator' }] };
    if (is(/surprise|\brandom\b(?! (names?|student|number|group|team|pick))|anything|kuch bhi|कुछ भी/) && W.length <= 5) { const a = apps[Math.floor((ctx.rand || Math.random)() * apps.length)]; return { cue: 'surprise', say: L.surprise(a.title[lang], a.desc[lang]), items: [{ type: 'tool', slug: a.slug }] }; }

    if (said && is(/\bsomething\b/)) return { sc: 0, sure: true, say: L.unknown, items: [], hint: true };      /* tickets, songs, the weather: the word tables know them */
    const calc = sums(text, L, now); if (calc) return calc;
    /* "km to miles", "kilo ko pound mein": two units and nothing else */
    { const w = words(s.replace(/[\d.]+/g, ' ')).filter(x => !STOP.has(x) && x !== 'convert' && x !== 'converter' && x !== 'conversion' && x !== 'unit' && x !== 'change'), u = new Set(w.filter(x => UNITS_OF.test(x))); if (u.size > 1 && u.size === new Set(w).size) return { say: L.only(bySlug.get('unit-converter').title[lang], bySlug.get('unit-converter').desc[lang]), cue: 'one', items: [{ type: 'tool', slug: 'unit-converter' }] }; }
    /* today's prices, news, an ache: no tool for that, so no card that only looks like it */
    if (is(/\b(petrol|diesel|tomato|onion|potato|vegetables?|share market|stock market|sensex|nifty|crude|bitcoin)\b.*\b(price|rate|bhav|daam|today)\b|\b(leg|head|back|stomach|tooth|chest|knee) ?(pain|ache)\b|\b(pet|sir|pair|kamar) (me |mein )?dard\b/) && !is(/\b(calculat\w*|poster|list|label|tag|chart)\b/)) return { say: L.unknown, items: [], hint: true };

    /* the pages behind More */
    const ps = s.replace(/^(please )?(show |see |open |go to |take me to )?(me )?(the )?/, '').replace(/ page$| (dikhao|kholo|दिखाओ|खोलो|पेज)$/, '').trim();
    const page = [['contact', /^(contact|contact us|contact you|support|email address)$|how (do|can) (i|we) (contact|reach|email|write to) (you|u)|^(संपर्क|संपर्क करना है)$|(आपसे|तुमसे) संपर्क/], ['about', /^(about|about us|about you)$|who (made|built|runs) (this|you)|हमारे बारे में|आपके बारे में|किसने बनाया/], ['privacy', /^privacy( policy)?$|is my data safe|^(गोपनीयता|प्राइवेसी)$/], ['terms', /^terms( of use| and conditions)?$/],
      ['signin', /^(sign ?in|log ?in|my account|साइन इन|लॉग ?इन)$/], ['schools', /^for (schools?|principals)$|^(स्कूलों|स्कूल) के लिए$/], ['business', /^for (business|businesses|teams)$|^(बिजनेस|व्यापार) के लिए$/]].find(p => p[1].test(ps));
    if (page) return { say: L.opening, items: [], action: { go: page[0] } };

    if (!SITE) {        /* the pages with lessons, forms, letters and charts are only on this site */
    /* "English sentences with Hindi meaning", "tamil ke vakya": the page with 456 lines in that language (/learn/) */
    if (is(/\b(sentences?|vaky?a|phrases)\b|वाक्य/) && !is(/\b(quiz|game|maker?|write|correct|grammar)\b|बनाओ/)) {
      const mine = FULL[lang], x = named.map(k => FULL[k]), to = x.find(k => k !== mine && !(k === 'hindi' && x.includes('english')));
      if (to) return { say: L.opening, items: [], action: { href: 'learn/' + to + '/', label: 'learn' } };
      if (x.length > 1) return { say: L.opening, items: [], action: { href: 'learn/hindi/', label: 'learn' } };
    }
    /* "calendar 2027", "2027 ka calendar pdf", "holiday list 2027" */
    if (is(/\b(calend[ae]r|kalender|holidays? list|list of holidays|chutti(yon)? (ki )?list)\b|कैलेंडर|कैलेण्डर|छुट्टियों की (सूची|लिस्ट)/) && is(/2027|\bnew year\b|नया साल|नए साल/) && !is(/\b(make|maker|create|own|custom|leave|birthday)\b|बनाओ|बनाना/)) return { say: L.opening, items: [], action: { href: 'calendar-2027/', label: 'calendar' } };
    /* the blank forms (/forms/): "salary slip format pdf", "blank attendance sheet"; without such a word the tool that fills the form wins */
    if (is(/\b(blank|format|pdf|excel|xlsx?|word|docx?|printable|print|sample|template|khali)\b|फॉर्मेट|फार्मेट|खाली|नमूना|पीडीएफ|एक्सेल|वर्ड/)) {
      const form = [['attendance-sheet', /\b(attendance|hajiri|haziri|hajari|upasthiti)\b|हाजिरी|हाजरी|उपस्थिति/], ['fee-receipt', /\bfees? (receipt|rasid|raseed|slip)\b|फीस (की )?रसीद/], ['salary-slip', /\b(salary|pay|payment|vetan) ?slip\b|\bpayslip\b|सैलरी स्लिप|वेतन पर्ची/],
        ['rent-receipt', /\b(rent|house rent|hra|kiraya) (receipt|rasid|raseed|slip)\b|किराय[ाे] (की )?रसीद/], ['class-timetable', /\btime ?table\b|टाइम ?टेबल|समय सारणी/],
        ['question-paper', /^(?!.*\b(maker?|create|generat\w*|banao|bana[no]a?)\b).*(\b(question|exam|test|prash?a?n|sawal) ?(paper|patra)\b|प्रश्न ?पत्र)/],
        ['fresher-resume', /^(?!.*\b(maker?|builder|create|banao|bana[no]a?|convert|compress|merge|split|edit|my)\b).*(\b(resumes?|cv|curriculum vitae|bio ?data\b.*\b(job|naukri)|(job|naukri)\b.*\bbio ?data)\b|रिज्यूमे|रेज्यूमे|रिज्यूम|सीवी)/], ['marriage-biodata', /^(?!.*\b(maker?|builder|create|banao|bana[no]a?|convert|compress|merge|split|edit|my)\b).*(\bbio ?data\b|बायोडाटा|बायोडेटा)/]].find(x => x[1].test(s));
      if (form) return { say: L.opening, items: [], action: { href: 'forms/' + form[0] + '/', label: 'form' } };
      if (is(/\bblank forms?\b|खाली फॉर्म( |$)/)) return { say: L.opening, items: [], action: { href: 'forms/', label: 'form' } };
    }
    /* "26 january speech", "गणतंत्र दिवस पर भाषण" (/speeches/) */
    if (is(/\b(republic day|gan?tantra?(ta)? di(va|wa)s|26 (jan|january|janvari|janwari)|26th (jan|january))\b|गणतंत्र दिवस|26 जनवरी/) && is(/\b(speech|bhasha?n|lines?|essay|nibandh|paragraph|speak|say|about|par)\b|भाषण|लाइन|निबंध|पंक्ति|बोल/) && !is(/\b(poster|card|image|photo|holiday|quiz)\b|पोस्टर|कार्ड/)) return { say: L.opening, items: [], action: { href: 'speeches/republic-day-speech/', label: 'form' } };
    if (is(/\b(farewell|vida+i|bidaa?i)\b|विदाई|बिदाई/) && is(/\b(speech|bhasha?n|lines?|speak|say|script|anchoring)\b|भाषण|लाइन|बोल/)) return { say: L.opening, items: [], action: { href: 'speeches/farewell-speech/', label: 'form' } };
    /* the ready letters (/letters/): "bank application in hindi", "TC application", "resignation letter format"; "write / make" and leave letters stay with the tool */
    if (!is(/\b(maker?|writer?|create|generat\w*|banao|bana[no]a?|leave|chh?utti|loan|form|jobs?|naukri)\b|बनाओ|बनाना|बनानी|छुट्टी|अवकाश|लोन|नौकरी/) && is(/\b(applications?|letters?|format|sample|aa?vedan|prarth?na|patra|arzi|arji|request)\b|एप्लीकेशन|एप्लिकेशन|आवेदन|प्रार्थना|पत्र|अर्जी|लेटर|फॉर्मेट/)) {
      const letter = [['bank-application', /\b(bank|passbook|atm|branch manager)\b|बैंक|पासबुक|एटीएम|शाखा प्रबंधक/], ['school-application', /\b(tc|transfer certificate|bona ?fide|fees? (concession|maa?fi))\b|टीसी|स्थानांतरण|बोनाफाइड|फीस (माफी|में छूट)/],
        ['resignation-letter', /\b(resign(ation|ing)?|istifa|isteefa|tyag ?patra|experience certificate)\b|इस्तीफा|त्यागपत्र|त्याग पत्र|अनुभव प्रमाण/], ['complaint-letter', /\b(complaint|complain|shikayat|shikayati)\b|शिकायत/]].find(f => is(f[1]));
      if (letter) return { say: L.opening, items: [], action: { href: 'letters/' + letter[0] + '/', label: 'form' } };
    }
    if (is(/^(?!.*\b(maker?|writer?|create|generat\w*|banao|bana[no]a?)\b).*(\b(job|naukri) (application|ke liye (application|aa?vedan))\b.*\b(format|sample|pdf|word|letter|fresher)\b|\b(job|naukri) application letter\b|नौकरी के लिए (आवेदन|प्रार्थना) पत्र)/)) return { say: L.opening, items: [], action: { href: 'letters/job-application/', label: 'form' } };
    if (is(/^(show |open )?(ready|sample) (letters?|applications?)$|^तैयार पत्र$/)) return { say: L.opening, items: [], action: { href: 'letters/', label: 'form' } };
    /* the maths lessons (/vedic-maths/): "learn vedic maths", "vedic maths tricks pdf", "abacus"; "vedic maths" alone opens the tool */
    if (!is(/\b(maker?|quiz|game|worksheets?|calculators?|puzzle|receipt|rasid|invoice|bill|fees?|id cards?|certificates?|attendance|time ?table|poster|admission)\b|वर्कशीट|गेम|खेल|क्विज|पहेली|रसीद|फीस|प्रमाण ?पत्र|हाजिरी|टाइम ?टेबल|पोस्टर/)) {
      const lesson = [['learn-abacus/', /\babacus\b|अबेकस|एबेकस|अबैकस|एबैकस|अबाकस|गिनतारा/], ['magic-square/', /\bmagic squares?\b|जादुई वर्ग|मैजिक स्क्वेयर/], ['divisibility-rules/', /\bdivisibilit?y\b|विभाज्यता/], ['kaprekar-6174/', /^(the )?6174$|^(?=.*\b6174\b)(?=.*(\b(mystery|magic|secret|constant|trick|special)\b|रहस्य|जादू))|\bkaprekar\b|कापरेकर/], ['square-root-trick/', /\bsquare root (tricks?|shortcuts?|in (my |your )?(head|mind))\b|वर्गमूल (निकालने )?की ट्रिक/], ['cube-root-trick/', /\bcube root (tricks?|shortcuts?)\b|घनमूल (निकालने )?की ट्रिक/],
        ['', /^(?=.*(\b(vedic|vaidik)\b|वैदिक))(?=.*(\b(learn|lessons?|tricks?|pdf|book|course|class(es)?|teach|sikh\w*|seekh\w*|steps?)\b|सीख|ट्रिक|पाठ|सिखा|किताब|पीडीएफ))|\b(calculation|multiplication) tricks?\b|\bmaths? tricks?\b|(मैथ्स|गणित) (की |के )?ट्रिक/]].find(x => x[1].test(s));
      if (lesson) return { say: L.opening, items: [], action: { href: 'vedic-maths/' + lesson[0], label: 'learn' } };
    }
    /* the printable charts (/charts/): "7 ka pahada" opens the page at that table */
    if (!is(/practi[cs]e|quiz|game|play|test|worksheet|अभ्यास|खेल|क्विज/)) {
      const of = /(\d{1,2})\s*(?:ka|का)\s*(?:pahada|pahara|पहाडा)|^(\d{1,2}) pahada\b|\btables? of (\d{1,2})\b|\b(\d{1,2}) times table/.exec(s), n = of && +(of[1] || of[2] || of[3] || of[4]);
      const chart = is(/\b(pahad[ae]|pahar[ae]|times tables?|multiplication (tables?|chart)|tables? (of )?\d+ (to|se) \d+|\d+ (to|se) \d+ (tak )?(ke |ki |ka )?tables?|tables? of \d{1,2}|tables chart)\b|पहाडे|पहाडा/) ? 'tables-1-to-20/' + (n >= 1 && n <= 20 ? '#t' + n : '')
        : is(/\b(bara?a?h?khadi|barakhari|kagunitha?|gunintham|guninthalu)\b|बारहखडी|बाराखडी/) ? 'barakhadi/'
        : is(/\b(varnamala|varnmala|(alphabets?|abcd?|a to z) chart|chart of (the )?(alphabets?|letters))\b|वर्णमाला/) ? 'alphabet/'
        : !is(/ult[ia] ginti|उल्टी गिनती|bhool|भूल|jaap|\bjap|mantra|मंत्र|जाप|namaskar|नमस्कार|\byoga|योग|timer|टाइमर|मिनट|bolta rahe|बोलता रहे/) && is(/\b(ginti|(number|counting) (names?|chart|spellings?)|(numbers?|counting) (from )?1 (to|se) 100|1 (to|se) 100( tak)?( ki| ke)?( hindi)? (numbers?|counting|spellings?|names?))\b|गिनती/) ? 'numbers-1-to-100/'
        : is(/^(show |open |see )?(me )?(the )?(printable )?(wall )?charts?$|^चार्ट( दिखाओ)?$/) ? ''
        /* "fruits name in hindi", "फलों के नाम", "body parts chart" */
        : is(/\b(names?|naam|chart|in (hindi|english)|with pictures?)\b|नाम|चार्ट/) && !is(/\b(make|maker|list|bill|price|picker|badge|slips?|domain|file|business|my|your|baby|place|jagah|sthan)\b|बनाओ|मेरा|आपका|तुम्हारा|जगह|स्थान/) ? ([
          ['fruits/', /\b(fruits?|phal(on)?)\b|फल(ों)?( |$)/], ['vegetables/', /\b(vegetables?|veg|sab[jz]i(y[ao]n?|on)?)\b|सब्जि?यों|सब्जी|सब्जियां/], ['animals/', /\b(animals?|jaa?nwar(on)?)\b|जानवर(ों)?/], ['birds/', /\b(birds?|pakshi(yon)?|chidiya)\b|पक्षि?यों|पक्षी|चिडि?या/],
          ['body-parts/', /\bbody parts?\b|\bparts? of (the )?body\b|शरीर के (अंग|भाग)/], ['colours/', /\b(colou?rs?|rang(on)?)\b|रंग(ों)?( |$)/], ['days-and-months/', /\b(days|weekdays|months?|mahin[oae]n?)\b|महीनों|महीने|दिनों/]].find(x => x[1].test(s)) || [null])[0] : null;
      if (chart !== null) return { say: L.opening, items: [], action: { href: 'charts/' + chart, label: 'chart' } };
    }
    }

    /* games for a team at work, on a call or in the office: the whole shelf (a game asked for by name is found further down) */
    if (!is(/\b(bingo|spy|race|secret|clue|quiz|poll|ludo|chess|carrom|sudoku|cricket|tambola|housie|score|charades|antakshari|drill|picker|names?)\b|बिंगो|जासूस|क्विज|लूडो|शतरंज|तंबोला|अंताक्षरी/)
      && is(/\b(team|office|corporate|employees?|colleagues?|staff|zoom|google meet|virtual|remote)\b.*\bgames?\b|\bgames?\b.*\b(team|office|corporate|employees?|colleagues?|staff|zoom|google meet|virtual|remote)\b|\bteam ?building\b|^ice ?breakers?$|(टीम|ऑफिस|दफ्तर|कर्मचारियों).*(गेम|खेल)|(गेम|खेल).*(टीम|ऑफिस|दफ्तर|कर्मचारियों)/)) {
      const n = apps.filter(a => a.cat === 'team').length; if (n) return { cue: 'shelf', say: L.category(L.cats.team, n), items: [], action: { go: 'explore', cat: 'team' } };
    }

    /* moving around the site */
    const nav = /\b(show|see|open|browse|go to|take me|all|list|explore|start|begin|dikhao|kholo)\b|दिखाओ|खोलो|देखना|सभी/.test(s) || W.length <= 3;
    if (nav) {
      if (is(/\ball\b.*\b(tools|apps|cards)\b|^(browse|explore)( tools| the library)?$|\bsab\b.*(tool|app)|सभी (टूल|ऐप)/)) return { cue: 'explore', say: L.explore(apps.length), items: [], action: { go: 'explore' } };
      if (is(/^(show |see |open |go to |watch )?(me )?(the |all |your )?(videos?|lessons|वीडियो)( dikhao| दिखाओ)?$/)) return { say: L.learn, items: [], action: { go: 'learn' } };
      if (is(/\b(ai )?course\b|कोर्स/)) return { say: L.course, items: [], action: { href: 'course.html', label: 'course' } };
      if (is(/^(show |open |go to )?(me )?(the )?(menu)( page)?$/)) return { say: L.menu, items: [], action: { go: 'more' } };
      const bare = ' ' + s.replace(/\b(show|see|open|browse|go|to|take|me|all|the|list|explore|dikhao|kholo|tools?|apps?|cards?|for|section|please|and|&|wale|wali|wala|ke|ki|ka|se|mein|kya|kaun|liye|karo|hai|hain|chahiye)\b|दिखाओ|खोलो|टूल|ऐप|वाले|वाली|के|की|का|लिए|सभी/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
      if (is(/\b(tools?|apps?|cards?|section|games)\b|टूल|ऐप|गेम|खेल/) || W.length === 1) for (const c in CAT_WORDS) if (CAT_WORDS[c].some(w => bare === ' ' + fold(w) + ' ')) { const n = apps.filter(a => a.cat === c).length; return { cue: 'shelf', say: L.category(L.cats[c], n), items: [], action: { go: 'explore', cat: c } }; }
    }

    /* "how does UPI work?", "teach me ...", "video on ..." : a lesson is the better answer */
    const wantsLesson = is(/\bhow (do|does|did|is|are)\b.*\b(work|works|made|know|learn|think)\b|\b(video|videos|lesson(?! plan)|explain|teach me|learn about|what (is|are) (a |an |the )?(ai|upi|gps|deepfakes?|chatbots?|algorithms?|agents?|internet))\b|kaise kaam|समझाओ|सिखाओ|कैसे काम|वीडियो/);
    const strip = text.replace(/\b(video|videos|lesson|lessons|explain|teach|learn|works?|work|on|kaise|kaam|karta|karti)\b|समझाओ|सिखाओ|काम|करता|करती|वीडियो/gi, ' ');
    if (wantsLesson) {
      const v = vids(strip, said).filter(h => h.cover >= .5), t = tools(strip, said).filter(h => h.cover >= .5);
      const items = pick(v, 3).concat(pick(t, 2)).slice(0, max);
      if (v.length) { const vv = videos.find(x => x.id === items[0].id); return { cue: 'lesson', say: L.lesson(vv.title, vv.min), items, query: strip, said }; }
    }

    const hits = tools(wantsLesson && words(strip).some(w => !STOP.has(w)) ? strip : text, said);
    if (!hits.length || hits[0].cover < .34 || hits[0].sc < 6) {
      const v = vids(text, said); if (v.length && v[0].cover >= .6) { const vv = videos.find(x => x.id === v[0].d.ref.id); return { sc: v[0].sc, cue: 'lesson', say: L.lesson(vv.title, vv.min), items: pick(v, 3), query: text, said }; }
      /* not sure: what comes nearest is offered as a question ("did you mean") */
      return { sc: 0, say: L.unknown, items: [], hint: true, near: hits.filter(h => h.near >= .3 && h.sc >= 5 && (h.n > 1.4 || h.sc >= 6.5) && h.sc >= hits[0].sc * .6).slice(0, 3).map(h => h.d.ref), query: text, said };
    }
    const items = pick(hits, max), a = bySlug.get(items[0].slug);
    return { sc: hits[0].sc, cover: hits[0].cover, cue: items.length > 1 ? 'found' : 'one', say: items.length > 1 ? L.best(a.title[lang], a.desc[lang], items.length - 1) : L.only(a.title[lang], a.desc[lang]), items, query: text, said };
  }
  /* what the recogniser heard, its best guess first. The other guesses count only when the first one leads nowhere or nearly so, and they
     may only find something: a wrong guess must never change the language or end the talk */
  function hear(texts, ctx) {
    const worth = r => (r.sc === undefined ? 40 : r.sc * r.cover || 0), best = ask(texts[0], ctx); best.heard = texts[0]; if (texts.length < 2 || best.sc === undefined || best.sure || best.cover >= .7) return best;
    let top = best, most = worth(best) * 1.3 + 4;
    texts.slice(1).forEach(t => { const r = ask(t, ctx), a = r.action || {}; if (a.lang || a.stop || r.hint || !(r.items.length || r.fact || a.href || a.go || a.open)) { if (!top.items.length && !(top.near || []).length && (r.near || []).length) { top = r; top.heard = t; } return; } if (worth(r) > most) { most = worth(r); top = r; top.heard = t; } });
    return top;
  }
  return { ask, hear, learn: W => { hindi = W; delete turn.hindi; }, facts: f => { facts = f; }, tool: slug => bySlug.get(slug), inWords: (text, lang) => inWords(text, strings[lang], strings[lang].words ? lang : 'hindi').text };
}
