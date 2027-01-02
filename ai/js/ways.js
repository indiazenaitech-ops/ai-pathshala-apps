/* How the assistant (brain.js) knows a tool by the words people really use. It comes a moment after the page with facts.js.
   Six tables, only for the search, nothing is sent anywhere:
     LEAD   rules for tools that are asked for by what they work on; the first one that fits counts
     WAYS   whole wishes in two or three words: "compress photo", "bill split", "attendance 75%"
     ABOUT  what else a tool is about, in single words: they count in the search, a little less than its tags
     NONE   wishes nobody can fulfil here (tickets, songs, the weather), said honestly
     PARTS  "tool#part: ways": the part of a tool its card opens (sip calculator -> .../emi-savings-calculator/#sip)
     LOANS  English words written in the letters of an Indian language, by their sound */
import { words, stem, fold } from './brain.js';
import { bones } from './sound.js';
import { SITE } from './own.js';

/* Tools asked for by what they work on, not by their name: "what time is Maghrib", "words that end with ing", "1 se 100 ke beech koi number". [tool, said with, but not with, tools shown next to it]:
   they go before the clock, the forms and the charts. The first match counts. */
const SUM_UP = /\b(probability|chances?|odds|experiments?|prayikta|prayog)\b|प्रायिकता|प्रोबेबिलिटी|संभावना|प्रयोग/;
const PRAYER = /\b(nama+[zj]h?|a+[zj]a+n|adha+n|s[ae]h[ae]?ri|suho+r|sahu+r|ift[ae]+r[iy]?|ramadh?a+n|ram[zj]a+n|roz[ae]|[qk]ib+la+h?|hijri|islamic (calendar|date|months?))\b|\bpray(ers?|ing)?\b.*\b(times?|timings?|time ?table|when|next|now|today|schedule|calendar|direction|muslim)\b|\b(times?|when|next|which (way|direction)|direction|muslim|islamic|friday|jum+ah?)\b.*\bpray(ers?|ing)?\b|\bbreak (my |the |our )?fast\b|\b(makk?ah?|mecca|kaa?ba)\b.*\b(direction|way|side|taraf|disha|where)\b|\b(direction|way|side)\b.*\b(makk?ah?|mecca|kaa?ba)\b|नमाज|नमाझ|अजान|अझान|से?हे?री|इफ्तार|रमजान|रमझान|(^| )रोज[ाे]( |$)|[कख]ि?बला|किब्ला|हिजरी|इस्लामी (कैलेंडर|तारीख)|\b(fa[jz]+[ae]?r|zuhu?r|zoha?r|dhuhr|johar|asr|magh?rib|isha|esha|salaa?[ht]|roj[ae])\b.*\b(times?|timings?|waqt|vaqt|samay|baje|kab|when|today|start\w*|ends?|left|app)\b|\b(times?|when|baje|kab|next|until|today|aaj)\b.*\b(fajr|zuhu?r|dhuhr|asr|magh?rib|isha|esha|salaa?[ht])\b|^(fajr|zuhr|dhuhr|asr|magh?rib|jummah)$|\bjum+[aeu]h?\b.*\b(times?|timings?|waqt|samay|baje)\b|\btime\b.*\bjum+ah?\b|\basar (ka|ki) (time|waqt|samay)\b|(फज्र|फजर|जुहर|जोहर|मगरिब|मगरीब|इशा|ईशा|जुम्मे|जुमे|जुम्मा).*(समय|टाइम|वक्त|बजे|कब|वेळ)|(कब|बजे).*(फज्र|फजर|जुहर|मगरिब)|असर (का|की) (समय|टाइम|वक्त)/;
/* the words of the last rules of LEAD */
const any = (...r) => new RegExp(r.map(x => x.source).join('|')), both = (...r) => new RegExp('^' + r.map(x => '(?=.*(?:' + x.source + '))').join(''));
const SPAN = /\d ?[hm]\b|(\d|\b(an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|half|ek|do|teen|cha+r|pa+nch|chh?eh?|saa?t|aa?th|nau|das|dhai|dedh)|एक|दो|तीन|चार|पांच|पाँच|छह|छः|सात|आठ|नौ|दस|ढाई|डेढ|आधा|आधे) ?((hours?|hrs?|ghan?t[aeo]n?|minutes?|mins?|min[ai]t|seconds?|secs?)\b|घंट|घण्ट|मिनट|मिनिट|सेकंड)/;        /* 2 hours, 45 min, dhai ghante */
const CLOCK = /\d[:.]\d\d|\d ?(a\.?m|p\.?m|baje|bje|o ?clock)\b|\d ?बजे|\b(noon|midnight)\b/, RANGE = /\d[^\d]{0,14}(\b(to|till|until|and|se|from)\b|-|\u2013|से|और)[^\d]{0,16}\d/, WHEN = /\bwhat time\b|\bkitn[ei] baj\w*|\bkya (time|samay|baj\w*)\b|\b(time|samay) kya\b|कितने बज|क्या (समय|टाइम|बज)|(समय|टाइम) क्या/;
const HOURS = /\b(how many|total|number of|kitn[aei]) (hours|hrs|minutes|mins|ghan?t\w*|minute?)\b|\bhours (between|from)\b|कितन[ाेी] (घंट|घण्ट|मिनट)/, LONG = /\bhow (long|much time)\b|\bkitn[aei] (time|samay|der|waqt)\b|\btime (between|from)\b|\b(difference|duration|antar|fark)\b|कितन[ाेी] (समय|टाइम|देर|वक्त)|अंतर|फर्क|\bwhat time\b/;
const BILL = /\b(bills?|invoic\w*|receipts?|rasee?ds?|rasid|parchi)\b|बिल(?!्)|इन्?व[ॉाो]इ?स|रसीद|पर्ची/, NO_GST = /\b(bina|bagair|without|no|non|not|minus)[ -](an?y? )?(g ?s ?t|tax)\b|\b(g ?s ?t|tax)( number| no| registration| registered)? (ke |k |ka )?(bina|nah?i+n?|free)\b|\b(un|not |without )(registered|registration)\b|(बिना|बगैर) (gst|जी ?एस ?टी|टैक्स)|(gst|जी ?एस ?टी|टैक्स)( नंबर| रजिस्ट्रेशन)?( के| का)? (बिना|बगैर|नहीं)/;
const OTHER_BILL = /\b(bijli|electric\w*|(light|current|power|water|pa+ni|gas|phone|mobile|internet|wifi|medical|credit card|(property|house|income|water) tax) (ka |ke |ki )?bill|recharge|split\w*|shar(e|ing)|divid\w*|ba+nt\w*|friends|dosto?n?|trip|rent\w*|kira[iy]\w*|hra|fees?|school|tuition|coaching|salary|donation|chanda|shagun|milk|doodh|reminders?|due|pay|paying|bharna|bharne|scan\w*|read|extract|compress\w*|merge|convert\w*|translat\w*|calculat\w*|quotations?|estimates?|letters?|applications?|passed|parliament|upi|qr|kitna|check)\b|बिजली|(पानी|गैस|फोन|मोबाइल|लाइट) का बिल|बांट|बाँट|दोस्त|किरा[एयई]|फीस|स्कूल|ट्यूशन|कोचिंग|सैलरी|दान|चंदा|शगुन|दूध|याद दिला|स्कैन|कोटेशन|कितना/;
const GST_BILL = SITE ? /(?!)/ : /\b(g ?s ?t\w*|cgst|sgst|igst|hsn|challan|e ?way|pakk[ae]|tax (invoice|bill)|bill of supply)\b|जी ?एस ?टी|पक्क[ाे]|टैक्स (इन|बिल)|चालान/;        /* abroad the invoice maker adds any tax */
const TEXT = /^(\S+ +){17}|\bpdf (to|into|in|ko|se|me|mein) (an? )?(excel|xlsx?|csv)\b/, BILLS = any(TEXT, OTHER_BILL);        /* no question about a bill */
const VIDEO = /\b(videos?|vedios?|vidios?|vidoes?|clips?|reels?|movies?|mp4|mov|mkv|webm|zoom recordings?)\b|वीडि?यो|विडि?यो|व्?ही?ि?डिओ|रील|क्लिप|एमपी ?(4|फोर)/;
/* the sound of a video, and the words that take it out */
const MP3 = /\b(mp3|m4a|wav)\b|एमपी ?(3|थ्री)/, SOUND = '(\\b(audio|sound\\w*|music|songs?|gaa?n[ae]|aa?wa+[jz]|voice)\\b|आवाज|ऑडियो|साउंड|गाना|गाने|म्यूजिक)', TAKE = '(\\b(extract|nika|separat|split|alag|grab|rip|only|just|sirf|keval|khali)\\w*|निकाल|अलग|सिर्फ|केवल)';
const EXAM = /\b(finals?|end ?-?sem\w*|sem|semesters?|externals?|internals?|mid ?-?terms?|theory|exams?|pariksha|paper|pass|paas|passing|1st division|first (class|division))\b|फाइनल|फायनल|सेमेस्टर|सेमिस्टर|एक्सटर्नल|इंटरनल|थ्योरी|परीक्षा|एग्जाम|पास |पासिंग|उत्तीर्ण|पेपर/;
const DUE = /\bdue dates?\b|ड्यू डेट/;
const LEAD = [
  ['fraction-calculator', any(both(/\b(fractions?|bhinn\w*)\b|भिन्न/, /\d[./]\d|क्रम|जोड|घटा|गुणा|भाग|हल|सरल|बदल|दशमलव|कैलकु|\b(calculat\w*|solv\w*|hal|add\w*|sums?|total|jod\w*|merge|plus|subtract\w*|minus|ghata\w*|multipl\w*|times|guna\w*|divi\w*|bha+g|simpl\w*|reduc\w*|lowest|saral|convert\w*|badal\w*|badl\w*|decimals?|dashaml\w*|percent\w*|small(er)?|improper|mixed|mishr\w*|steps?|working|order|ascending|descending|kram|bigger|bada|chh?ot\w*)\b/), /\d \d+\/\d+( cups?)? ?([-+*×÷]|plus|minus|times|divided|multiplied)|\d\/\d+ ?(of|ka|का|÷|divided by) ?\d|\bhalf of \d+\/\d|\d\/\d+ (vs|versus|or|ya|या) \d+\/\d|\d bata \d|\bek bata .*\bbata |बटा /, both(/\d\/\d.* \d+\/\d/, /\b(add|subtract|jod\w*|merge|ghata\w*)\b|\d (\w+ )?(plus|minus)(?! ?\d)/), both(/\d\/\d/, /\b(simplif\w*|reduce|compare|lowest|bigger|smaller|greater|larger|bada|decimals?|mixed|improper|steps?|working|saral|chh?ot\w*)\b|सरल|छोटा/)),
      /\b(what (is|are) (an? )?([a-z]+ )?fractions?|learn\w*|teach\w*|sikh\w*|seekh\w*|samajh\w*|understand|explain|pictures?|pizzas?|labs?|games?|worksheets?|equivalent|discount|scientific)\b|\bkya (hai|hot[aei])\b|\d\/\d+\/\d|क्या|सिखा|सीख|समझ/, ['fraction-lab']],
  ['pdf-to-word', /\b(pdfs?( files?| documents?)? (to|into|2|se|ko|in)( an?| ms| my)*( editable)? (word|docx?)|(word|docx?)( files?| documents?| docs?)? (to|into|2|se|ko|in|as)( an?)? pdf|docx)\b|पीडीएफ (से|को|टू|में) वर्ड|वर्ड (फाइल )?(से|को|टू|का) पीडीएफ/,
      /\b(count\w*|find\w*|search\w*|puzzles?|passwords?|sign\w*|merge|join|combine|compress\w*|reduce|games?|scan\w*|photos?|images?|jpe?g|png|each|every|read\w*|excel|size|kb|mb)\b|स्कैन/, ['pdf-compress-convert', 'image-to-text', 'pdf-merge-split', 'pdf-sign-fill']],
  ['number-to-words', any(/\b[ivx]{2,} (ka (matlab|meaning)|mean\w*|kaun|का मतलब|कौन)|\b(?!vi )[ivx]{2,} (kya|number)\b/, /\broman (num\w*|an[kc]\w*|digits?|sankhya|letters|date|ginti|counting)\b|\d.*\b(in|to|into) roman\b|\broman\b.*\d|\d.*\broman\b/, /\b(?!viii\b)(?=[mdclxvi]{4,}\b)m{0,3}(cm|cd|d?c{0,3})(xc|xl|l?x{0,3})(ix|iv|v?i{0,3})(?!\w)/, both(/\b(million|billion|trillion|(how many|kitn[ei]) zeroe?)s?\b/, /\b(lakhs?|lacs?|cr(ores?)?|karo[dr]|arab|kharab|thousands?|zero(e?s)?|(million|billion|trillion)s? .*(million|billion|trillion)s?)\b/)),
      /[%+*×÷]| - |\b(plus|minus|times|divided|urdu|typing|fonts?|dollars?|usd|exchange|class|std|grade|chapter|king)\b/],
  ['number-to-words', any(both(/\d|\b(numbers?|figures?|amou?n?ts?|rakam|rashi|che(que|ck)s?|rup(ee|ay|ai)\w*|money|currency|dollars?|total|marks|sankhya|digits?)\b|रकम|राशि|संख्या|रुप[एय]|चेक|हजार|लाख|करोड/, /\b(in|into|to|me|mein?) (english |hindi )?(words?|shabd\w*|aks?h?ar\w*|letters)\b|\b(words?|shabd\w*|aks?h?ar\w*) (me|mein?)\b|(शब्द|अक्षर)ों में|\bamount words?\b|\bspell\w*( out| of)? \d/), /(cheque|\bcheck (par|pe|mein?|kaise)|चेक (पर|पे|में)).*(likh|write|fill|bhar|लिख|भर)/, /\d (hazar|thousands?|lakhs?|crores?) (to|into|ko|in) (thousands?|hazar|lakhs?|crores?)|^trillion$/),
      /\b(charts?|1 (to|se|-) ?\d+|names?|counting|ginti|sheets?|learn|teach|sikh\w*|child\w*|kids?|bach\w*|essay|explain|simple|meaning|pdf|docx?|files?|minutes?|count\w*|games?|puzzles?|guess\w*|vocab\w*|\d+ (words?|shabd\w*)|book)\b|\d शब्द|निबंध|गिन|कितने शब्द|खोज|पहेली|सिखा|सीख|नाम|चार्ट|1 से/],
  /* the due date of a bill, of homework or a parcel is no pregnancy */
  /* "put today's date on the photo" does not ask which day it is */
  ['photo-date-stamp', both(/\b(photos?|pictures?|pics?|images?|selfies?)\b/, /\b(aaj kya tarikh|what is the date|aaj ki (tarikh|date)|today'?s date)\b/)],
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
  ['prayer-times', PRAYER, /\b(posters?|cards?|status|wish(es)?|mubarak|greetings?|shayari|quotes?|quiz|games?|recipes?|menu|holidays?|chh?utti|leave|songs?|captions?|invit\w*|videos?|speech|bhasha?n|essay|nibandh|letters?|applications?|messages?|budget|kharcha|birthday|exam|shopping|sale|offers?|dua|counter|meeting|assembly|church|temple|mandir|puja|aa?rti)\b|पोस्टर|कार्ड|स्टेटस|मुबारक|बधाई|शायरी|क्विज|रेसिपी|छुट्टी|भाषण|निबंध|पत्र|आवेदन|खर्च|जन्मदिन|दुआ|^(?!.*\b(calendar|time ?table|times?|timings?)\b).*\b(photos?|images?|pics?)\b/],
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
    /\b(un(?:scrambl|jumbl)\w*|scrambled?|anagrams?|jumbled?|wordle|scrabble)\b|(ऐ|अ|ए)नाग्राम|जंबल|जम्बल/,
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
  /* "puzzle" alone: the jigsaw first, others next to it ("puzzle games": Brain Puzzles) */
  ['jigsaw-puzzle', /^((i|we|to|want|play|solve|some|an?|good|best|nice|easy|hard|difficult|कठिन|आसान|fun|free|online|new|for|my|the|ek|koi|kids?|child|children|adults?|games?|khel\w*|bachch?\w*|ke|ki|ka|liye|wal[aie]|hai|chahiye|please|एक|कोई|बच्चों|के|लिए|वाल[ाी]|गेम|खेल\S*|है|चाहिए|puzzles?|paheli|पहेली|पजल|पझल)( |$))+$/, /games|^(?!.*(puzzle|paheli|पहेली|पजल|पझल))/, ['brain-puzzles', 'sudoku', 'word-search']],
  /* the sound of a video as MP3; some tables write "voice note to text" for a voice note */
  ['mp3-converter', any(both(VIDEO, MP3), both(VIDEO, new RegExp(TAKE + '.{0,16}' + SOUND + '|' + SOUND + '.{0,10}' + TAKE + '|' + SOUND + '( file| track)?( out)?( of| from) .*' + '\\b(video|clip|movie|film|mp4|mov|reel|zoom)')), both(VIDEO, new RegExp('(\\b(to|into|as|se|ka)|से|का) (an? )?' + SOUND + '|\\bko audio'))),
    /\b(clon\w*|deepfakes?|text|transcri\w*|subtitles?|captions?|hata\w*|remov\w*|delete|mut(e|ed|ing)|strip|without|bina|silent|band|off|stop|add\w*|put|laga\w*|da+l\w*|jod\w*|merg\w*|join\w*|background|noise|calls?|meeting|record|cut\w*|trim\w*|ka+t\w*|ringtones?|chang(er|e)|replac\w*|badal\w*|translat\w*|learn\w*|sikh\w*|kam|low\w*)\b|\b(audio|sound|aa?wa+[jz]) nahi|(nahi+n?|not) (aa|sun|work|com|play)|हटा|बंद|ऑफ|बिना|म्यूट|टेक्स्ट|जोड|लगा|डाल|काट|नहीं सुन|(^| )आ( |$)|नहीं आ|यू ?ट्यूब|इंस्टा|फेसबुक/],
  ['mp3-converter', /\bvoice (note )?to text\b.*\bmp3\b|(वॉ?इस नोट|रिकॉर्डिंग|ऑडियो|लेक्चर|गाना|गाने).*एमपी ?(3|थ्री)/, /\b(cut|trim|record)\b|काट|ट्रिम/],
  ['video-cutter', any(
    both(VIDEO, /\b(cut\w*|trim\w*|split\w*|crop\w*|shorten\w*|shorter|compres\w*|reduc\w*|shr[iu]nk\w*|small(er)?|resiz\w*|downsiz\w*|rotat\w*|sideways|upside|mut(e|ed|ing)|edit\w*|parts?|pieces|halves|vertical\w*|horizontal\w*|portrait|landscape|square|too (big|large|long|heavy)|size|\d* ?mb|9 ?[:x] ?16|16 ?[:x] ?9|ka+t(n[aei]|o|e|kar|iye|un?)?|chh?ot\w*|kam|tu[kr]+d\w*|hiss\w*|ghum\w*|ult[ai]|te[dr]+h[ai]|see?dh[ai]|ko \d+ ?(min\w*|sec\w*) (ka|ke|me))\b|काट|(^| )कट( |$)|कटर|कटिंग|ट्रिम|छोट|(^| )कम |सा[इई]ज|आकार|एमबी|टुकड|हिस्स|भाग|पार्ट|क्रॉप|घुमा|रोटेट|उल्टा|उलटा|टेढ|सीधा|म्यूट|कं?म?्?प्रे|एडिट|स्प्लिट|ट्रिमर/),
    both(VIDEO, /\b(remove|delete|without|no|turn off|strip|get rid of|hata\w*|bina|(dont|not) want)\b.{0,16}\b(sound\w*|audio|voice|noise|music|songs?|gaa?n[ae]|aa?wa+[jz])\b|\b(sounds?|audio|voice|music|songs?|gaa?n[ae]|aa?wa+[jz])\b.{0,12}\b(hata\w*|ghatao|band|stop|remove|off|delete|nahi+n? cha\w*)\b|\bsilent\b|(आवाज|साउंड|ऑडियो|म्यूजिक|गाना|गाने).{0,8}(हटा|बंद|ऑफ|नहीं चाह)|बिना (आवाज|साउंड)/),
    both(VIDEO, /\b(long|big|large|heavy|lamb[aei]|bada|badi|bade|bhari)\b|लंब|लम्ब|बड[ाीे]|भारी/, /\b(status|story|whatsapp|send\w*|share|sharing|upload\w*|e?-?mails?|bhej\w*|laga\w*)\b|स्टेटस|स्टोरी|व्?हाट्स|भेज|लगा|मेल/), both(VIDEO, /\b(won ?.?t|not|nahi+n?) (send\w*|upload\w*|ja|bhej\w*|ho)\b|(send|upload|bhej) nahi/)),
    any(/\b(gifs?|thumb ?nails?|background|bg|lessons?|courses?|learn\w*|teach\w*|sikh\w*|seekh\w*|tutorials?|download\w*|scripts?|ideas?|captions?|subtitles?|transcri\w*|text|calls?|conference|merg\w*|join\w*|combin\w*|jod\w*|photos?|images?|slide ?show|watermark|pdf|titles?|descriptions?|hair|paper|cakes?|vegetables?|sab[jz]i|fruits?|dress|cloth|fabric|blouse|nails?|mp3|ringtones?|extract\w*|deepfakes?|scams?|fake|games?|quiz|resume|views|earn\w*|tickets?|invitation|posters?|banners?)\b|\baudio (clips?|files?|cut\w*|trim\w*|record\w*)\b|\bvoice (notes?|clon\w*)\b|(^|[^m] )record|\b(add|put|dal\w*|daa?l\w*|laga\w*)\b.*\b(music|songs?|gaa?n[ae]|audio)\b|\b(music|songs?|gaa?n[ae]|audio)\b.*\b(laga\w*|daa?l\w*)\b|\bhow (do|does|did)\b.*\bwork|\bkaise kaa?m kar\w*\b/,
      /गिफ|थंबनेल|बैकग्राउंड|कोर्स|सीख|सिखा|डाउनलोड|स्क्रिप्ट|टेक्स्ट|कॉल|रिकॉर्ड|जोड|फोटो|(गाना|गाने|म्यूजिक) (लगा|डाल)|रिंगटोन|डीपफेक|कैसे काम कर/)],
  ['grade-calculator', any(
    both(EXAM, /\b(how (many|much)|what|which|minimum|kitn\w*|kam se kam)\b|कितन|कम से कम/, /\b(marks?|numbers?|scores?|grades?|percent\w*|points?|kitna|need)\b|\d ?%|अंक|नंबर|मार्क्स|स्कोर|प्रतिशत|परसेंट|कितना/, /\b(need\w*|requir\w*|cha+hi+\w*|la+n[aei]|lene|have to|must|should i (get|score)|karn[ai]|la+un|pad(e|n)\w*|passing marks)\b|चाहिए|चाहिये|चाहिएं|लाने|लाना|लेने|लाऊं|जरूरी|करना|पडेंगे|पडेगा/),
    both(EXAM, /\bkitn\w* (la+un|la+n[aei]|lene|cha+hi\w*|aane|score)\b|कितन[ाेी] (लाऊं|लाने|लाना|लेने|चाहि)/), /\bwhat do i need (to pass|on (my|the) (final|exam))|\b(pass|paas) hone ke liye kitn|\bcan i (still )?pass\b|पास होने के लिए कितन|\bmarks? (needed|required)\b/,
    both(/\b(finals?|semester|internal|pass)\b/, /\bkitne marks\b/), both(/\binternals?\b/, /\bexternals?\b/, /\d|\bkitn\w*|\bhow (many|much)\b/),
    /\b(final|course|class|weighted|semester|subject|overall|current|test|total) grades?( (calculat\w*|average|percentage|if|with|so far)\b|$)|\bgrades? (calculat\w*|nika\w*)|\btotal grades?\b|\bcalculate (my |the )?(final |course |overall |class |semester )*grades?\b|\bfinals? (exam )?(grades?|scores?|marks) calculat\w*|\bfinal exam calculat\w*|\bweighted (gpa|average|grades?|marks|percentage|scores?)\b|\bgpa\b.*\b(weighted|hono?u?rs|ap|ib|credits?|college|semester|cumulative)\b|\b(weighted|hono?u?rs|cumulative|college|credits? wala)\b.*\bgpa\b|\bdrop\w* (the |my |a )?lowest\b|\bextra credit\b|\bpass(ing)? marks? (calculat\w*|kaise|nika\w*)|\bgrades?\b.*\bweights?\b|\baverage of my\b.*\bgrades?\b/,
    /ग्रेड कैल्?कु|फाइनल ग्रेड|(वेटेड|भारित) (ग्रेड|जीपीए|gpa|औसत)|क्रेडिट.*(gpa|जीपीए)|(gpa|जीपीए).*क्रेडिट|पासिंग मार्क्स/),
    /\b(cgpa|sgpa|attendance|ha+jri|(how many|kitni) class(es)?|bunk|neet|jee|upsc|ssc|cut ?-?offs?|ranks?|percentile|age|fees?|documents?|syllabus|chapters?|stud(y|ying|ies)|padh\w*|hours|ghan?t\w*|days|timers?|time|photos?|photo|kb|forms?|typing|report ?cards?|mark ?sheets?|register|remarks|books?|maker|plan\w*|time ?tables?|leave|vocab\w*|words?|pdf|omr|questions?|driving|visa|passport)\b|सीजीपीए|एसजीपीए|हाजिरी|उपस्थिति|क्लास |कटऑफ|कट ऑफ|नीट|उम्र|दस्तावेज|फीस|घंट|दिन |टाइम|समय|फोटो|फॉर्म|टाइपिंग|रिपोर्ट कार्ड|मार्कशीट|प्लान|तैयारी|सवाल|पासपोर्ट|पासवर्ड/],
  /* "3x + 5 = 20", "x^2 - 5x + 6 = 0"; "H2 + O2 = H2O" */
  ['equation-solver', /(^|[^a-z])\d*x(\^?[23]|²)?\s*[-+]\s*[\dxy.]+.*=|=\s*\d*x\b/, /\by\s*=|graph|plot|ग्राफ/],
  ['equation-balancer', /\b\d?(h2|o2|n2|cl2|co2|ch4|fe|na|mg|nacl|hcl|naoh|h2so4)\b\s*\+.*(=|->|→)/]
];
/* less in the search when the tool's own rule says nothing */
const BACK = { 'prayer-times': .3, 'hcf-lcm-factors': .5, 'flip-coin-roll-dice': .7, 'word-unscrambler': .7, 'stylish-text': .7, 'time-calculator': .5, 'video-cutter': .6, 'mp3-converter': .5, 'grade-calculator': .4, 'due-date-calculator': -1, 'tithi-panchang': .5, 'morse-code': .3, 'pdf-to-excel': .7 };      /* below 0: only by its own rule */

/* WAYS: "slug: way | way". A way fits when every one of its words is in the question, in any order.
   a/b: one of them   word*: any ending   two_words: side by side   -word: must not be there   $name: the words of WITH
   !way: goes before everything else the assistant knows (forms, letters, charts, sums, team shelf)
   The way with the most and longest words wins. Words are written as the tables of the other languages (lang/) write them, English or Hinglish. */
const WITH = {
  one: 'alone/akela/akele/single/one_person/myself/memory/yaad*/concentration/flash/flip/match*/pair/same/ek_jaise/dhund*/spider/freecell/score/scorer/point/likh*/write/year',
  mk: 'make/making/maker/create/creating/creator/build/builder/generate/generator/design/designer/prepare/bana/banao/banana/banani/banane/banau/banaye/banwana/bnana/bnao/taiyar/need/want/chahiye',
  ph: 'photo/image/pic/picture/foto/imge/iamge/pohto/phto/jpg/jpeg/png/tasveer/tasvir/selfie', gm: 'game/khel*/play/playing/puzzle/kheln*', ln: 'learn/learning/sikh*/seekh*/understand/explain/samajh*/teach/teaching/study/padh*/know/basics/concept/demo/simulat*/visual*/experiment/lab/practice/practise/abhyas/example',
  tm: 'team/office/employee/staff/colleague/coworker/virtual/remote/zoom/workplace/corporate/company', cl: 'class/lecture/period/classe', hm: 'how_many/how_much/kitni/kitna/kitne/kitane/count/counter/counting/gin*/number_of', kid: 'kid/child/children/baby/bachche/bachchon/bachon/bacche/bachcha/bachchi/bacho/bache/toddler/student/little',
  ps: '$ph/screenshot/फोटो/तस्वीर/स्क्रीनशॉट', np: 'समय/तारीख/जगह/नाम/मजेदार/बैकग्राउंड/पासपोर्ट/वॉटरमार्क/kb/mb/size/resize/compress*/passport/visa/form/signature/sign/background/bg/date/tarikh/time/gps/location/face/meme/sticker/funny/cm/mm/inch/px/exam/whatsapp/facebook/youtube/pdf/word/video/collage/jigsaw/document/scan*/hd/blur*/name/naam/logo/watermark/copyright/person/hair/cartoon/card/poster/birthday/colour/color/id/convert', nw: 'count*/limit/search/find/merge/join/combine/compress*/password/sign*/scan*/dhund*/puzzle/cross/format/template/blank/sample/letter/application/slip/problem/meaning/list',
  few: 'reduce/compress*/compres*/shrink/smaller/small/chhota/chhoti/chota/choti/chhote/kam/less/under', off: 'remove/delete/hata*/erase/clear/without/mita*', txt: 'text/letter/word/writing/likha/likhawat/lekh', num: '1/2/3/4/5/6/7/8/9/10/11/12', nn: 'speech/quiz/map/flash*/voice/audio/bol*/speak*/dictat*/record*/mp3/hand/handwrit*/pdf/book/lecture/chapter/study/revision/youtube/video/short/summar*/translat*/from/read/padh*/listen/ask/question/answer/find/search/prompt/cash/coin/500/200/100/50/gin*/count/total/music/guitar/delivery/credit/debit/sick/thank/photo/customer/udhaar/pay/work/kaam/task/secret/private/password/lock/kharch*/expense/budget/loan', xl: 'excel/exel/xlsx/xls/csv/spreadsheet/google_sheet',
  two: '2/two/do/dono/both/several/multiple/many/different/alag', jn: 'join/joiner/merge/combine/jod*/mila*/together/ek_sath/ek_saath/side_by_side/one/single', bill: 'bill/kharch*/expense/cost/dinner/restaurant/trip/hotel/rent/party/money', pct: 'percent/percentage/pratishat/%', lang: 'hindi/tamil/telugu/bengali/bangla/marathi/gujarati/punjabi/kannada/malayalam/odia/urdu',
  fest: 'diwali/deepavali/holi/eid/christmas/navratri/onam/pongal/ganesh/ganpati/ganesha/rakhi/raksha_bandhan/durga/dussehra/dasara/janmashtami/lohri/baisakhi/vaisakhi/ugadi/new_year/naya_saal/independence_day/republic_day/makar_sankranti/sankranti/gudi_padwa/bihu/vishu/ramadan/easter/thanksgiving/valentine*/mothers_day/teachers_day/chhath/karwa_chauth/rath_yatra/rathyatra/nababarsha/festival/tyohar'
};
const WAYS = `
fraction-calculator: !half/halve/third/quarter/sixth/eighth/aadha/pauna/paune/chauthai/आधा/पौना/चौथाई > plus/minus/and/aur/और/times/from/me/में > half/halve/third/quarter/sixth/eighth/aadha/pauna/paune/chauthai/आधा/पौना/चौथाई -kg/kilo/litre/hour/cup/spoon/$ph/price/learn/teach/ghant*/fourth/sale/result|!half/aadha/pauna/paune/quarter/third/chauthai quarter/chauthai/half/pauna jod*/add/merge
photo-editor: !$ps crop*/edit/edit*/rotate/ghum*/straighten/sideways/upright/flip/tirch*/tedh*/ulti/ulta/उल्ट*/seedh*/सीध*/arrow/teer/tir/तीर/घुमा*/highlight/bright*/roshni/ujala/chamk*/warm*/contrast/draw_on/annotat*/landscape -$np/puzzle/instagram|!mirror > photo/selfie/picture/pic -lens/concave/convex/ray|!^mirror image^|!$ps cut/cutter/kaat*/kat/trim/काट* -$np/puzzle/piece/tukde/instagram/cut_out/out_of|!$ps cut/trim/$off edge/corner/border/middle/side/kinar*/किनार* -$np/side_by_side|!$ps circle/round/gol/gola/circular/oval/गोल/गोला -$np/game|!dp/profile_pic/insta*/whatsapp/facebook round/gol/circle -video/logo|!$ps split/splitter/divide/equal*/hiss*/baant*/baat*/half*/carousel -$np/bill/puzzle|!$ps 2/3/4/6/9 part*/tukde/टुकडे/भाग -$np/puzzle|!instagram/insta grid -collage|!$ps write/likh*/add/put/dal*/laga*/plus*/merge*/jod* text/something/kuch/sentence/quote/shayari/number* -$np/extract/copy/nikal*/from/se/about|!$ps hide*/cover*/chhup*/chup*/black_out/redact text/number*/address/name*/word*/detail*/part* -face/person/child/plate/puzzle|!text > on/over > $ps -$np/copy/extract|!$ps > par/pe/on > text -$np/se/copy|!add/put caption $ps -$np|!$ps on/over/upar/par/pe/पर write/likh*/लिख* -$np/se/about/hua/नाम/से/हुआ|!$ph black white -$np/puzzle
pdf-to-excel: !pdf $xl -scan*/$ph/merge/join/combine/format/form/template/blank/sample/slip/attendance/calendar/timetable/time_table/word|pdf > ko/to/into > sheet|bank/card statement -password/letter/application/loan/merge/join|!pdf2_excel/pdf2_csv/excel2_pdf/xls2_pdf|statement/passbook $xl -contact|table pdf -table_of/time/periodic/multiplication/pahada/word/$ph/scan*|list extract*/nikal* pdf|pdf data/table/statement extract*/nikal* -page
pdf-to-word: !pdf > word/wrod/docx/doc -$nw|!word/docx/doc/document > to/into/ko/se/as/in/file > pdf -$nw/$ph|!editable/edit*/change > pdf > word/docx/doc -$nw|!word/docx pdf convert*/badal*/badl* -$nw|!pdf text/word/mistake/spelling change/edit*/badal*/correct*/fix/replace -$ph/scan*/text_to/to_text/password|!pdf > me/mein/in > text/likha/kuch/naam/name/galti/spelling > badal*/theek/sudhar*/change|!modify pdf|!pdf editable -form/scan*
ai-basics-quiz: ai/artificial test/quiz/mcq/question/exam/sawal -youtube/face/teacher
ai-dictionary: ai/ml/artificial word/term/glossary/meaning/dictionary/matlab/shabd*/jargon/vocabulary/definition -next/guess/agla/generat*/essay|llm/genai/transformer/chatbot/algorithm/hallucination/deep_learning/machine_learning/generative_ai mean/meaning/matlab/what_is/kya/explain/definition/simple|!machine_learning/deep_learning explain/simple/meaning/mean -video/lesson|gpt/chatgpt/llm/agi/token/hallucination/chatbot/neural_network mean/meaning/stand_for/full_form/matlab
ai-ethics-dilemmas: ai/artificial ethic*/moral/right/wrong/sahi/galat/discussion/debate/good/bad/dilemma/bias/fair/discuss|ethic* card/dilemma/class|ai sahi/right galat/wrong|self_driving/driverless/autonomous kisko/who/save/bachaye/kill/decide/hit/right/wrong
ai-around-us: ai $gm daily/around/life/find/spot/sort*/kid/thing/not|which/what/kaun*/kis thing/cheez/item/use ai -tool/app/work/model|ai or not|thing/around ai -tool/app/remove/photo|gadget/device/appliance/machine ai/artificial_intelligence
ai-project-cycle: ai/artificial project -image/chatbot/background|project_cycle|ai project -topic|problem_scoping/data_acquisition
chatbot-builder: bot/chatbot $mk/own/reply/replies/answer/khud -poll|bot kaise ban*
kmeans-clustering: cluster/clustering/kmeans/k_means -cricket|customer/grahak group/similar/ek_jaise/samuh ml/ai/kaise/machine/make -whatsapp/message
decision-tree-builder: decision/gini/entropy tree/impurity/gain|yes_no/yes_or_no/yes_and_no/haan_ya_na/haan_na question/sawal tree/ped/computer/machine/decide/ai/sort
image-pixels-filters: computer $ph see/dekh*/look/read|pixel/grayscale/edge_detection -dead/stuck/test/error/fault/monitor/display/screen/face/cm/size/resize/kb/dpi/converter|convolution|image/photo filter class/learn/how/work|picture/image/photo/tasveer number/stored computer/numbers/pixels -add/write/phone/find|picture/image/photo/tasveer/computer stored/store/see/dekhta/look number/photo/image/picture -logic/add
confusion-matrix-lab: confusion matrix|precision/recall/f1/accuracy recall/score/calculator/ai/model/f1/precision
linear-regression-lab: regression|best_fit|line fit|points/dots line/lakeer beech/through/best/fit/sahi/closest -power/bank/meeting/game/join|size/area price/kimat/keemat/daam predict*/andaza/guess machine/computer/ai/line
neural-network-playground: neural
next-word-predictor: next/agla/predict/guess/aage word/shabd* ai/chatbot/chatgpt/predict*/kaise/model/batata/guess|bigram/ngram/language_model|autocomplete/auto_complete/predictive demo/text/keyboard/how/kaise/$gm|autocomplete
prompt-builder: prompt -mango/dressing/interview
recommendation-lab: youtube/netflix/instagram/reel/shop* why/kyu*/kyon/decide/choose/suggest*/recommend*/algorithm|recommendation/recommender|youtube/netflix/spotify/amazon/hotstar why/kyun/kyon/kyo/kaise/how/suggest*/recommend*/pasand video/movie/song/show/know/pata/dikhata/dikhaye -thumbnail/cut/download/upload
qlearning-robot: robot reward/treasure/trial/learn/seekh*/inam/prize|reinforcement/q_learning/qlearning
spam-classifier-lab: spam filter/classif*/detect*/ai/train/model/naive/email/message/sms -caller|junk/spam mail/email/filter/teach/train/find/works/kaise|!junk/spam mail/email/sms find/teach/train/filter/detect/pakad*/computer
speech-lab: pronunciation/ucharan/uchcharan/pronounce/speech_recognition/speech_ai|speech demo/class/lab|text_to_speech speech_to_text
teachable-machine: camera/webcam/photo/image/computer teach/train/sikha*/recogni*/classif*/pehch* -face/feeling/mood/voice/robot/spam/text|teachable|!camera/webcam ai/computer/machine/model sikh*/seekh*/teach/train/explain
tokenizer-lab: token/tokenizer/tokeniser/bpe -bus/metro/hospital/opd/queue|ai/llm/chatgpt words/text/shabd parts/tukde/pieces/chunks/token
sentiment-trainer: sentiment/mood/feeling/bhav/emotion/bhavna text/sentence/detect*/ai/computer/analysis/train/teach -diary/tracker/calendar/ring|happy/khush* sad/dukh* ai/computer/text
attendance-register: attendance/hajri/haziri/hajiri/hazri/upasthiti student/school/$kid/register/take/mark/laga*/lena/leni/daily/roll_call/sheet/teacher -75/bunk/skip/percent/%/percentage/calculator/maid/kaam/bai/worker/how_many/kitni/blank/pdf/format|attendance/hajri/haziri sheet/register month/monthly/class/teacher -blank/format/pdf/calculator/percentage_nikalna
bonafide-certificate-maker: bonafide/bonafied/bonafite/bona_fide/bonified/character_certificate/study_certificate -application/letter/request/write|student/chhatra/studying study/studies/studying/padh* certificate/pramaan_patra/praman_patra/letter/proof
certificate-maker: certificate/sertificate/pramaan_patra/praman_patra/pramanpatra/participation/merit $mk/competition/participation/winner/prize/award/sports/event/quiz/appreciation/best/topper/star -cyber*/security/phishing/bonafied/bonafite/bonafide/character/bona/experience/birth/income/caste/transfer/tc/gift/study/share|certificate/sertificate maker/design/template
noise-meter: class/classroom/$kid noise/noisy/shor/loud/quiet/chup -video/background/headphone/speaker|noise/shor/sound/decibel/voice meter/level/measure -generator/frequency/headphone/speaker|class noise|sound level
class-timer: timer/stopwatch/stop_watch/countdown minute/class/exam/test/hour/projector/second/ghant*/fullscreen/pomodoro/$num -yoga/breath*/exercise/plank/workout/gym/meditation/pranayam/new_year/birthday|stopwatch/stop_watch
whiteboard: white/black/smart/digital/online/likh*/write/padh*/teach board -exam/chess/game/carrom/ludo/notice/marks/key/result/snake/sign/score|smartboard/whiteboard/blackboard|teach write
fee-receipt-maker: fee receipt/rasid/raseed/slip/parchi $mk/tuition/coaching/school/format/print/template -blank/pdf|receipt/rasid/raseed tuition/coaching/class/student/parents
handwriting-practice-sheets: handwriting/hand_writing/tracing/writing/likhawat/likhna/sulekh/cursive practice/sheet/worksheet/improve/sudhar*/print/abhyas/$kid -assignment/text/type/typed/convert/like/paste/notebook/tiredness/essay|write practice -essay/letter|likhai/likhawat/handwriting/lettering achhi/sudhar*/neat/better/improve/clean/practice -text/typed/type/assignment|dotted/tracing/trace sheet/worksheet*/line|line/ruled/lined paper/page/copy print*/blank/banana/$mk -graph/question
id-card-maker: i_card/id_card/identity_card/icard/pehchan_patra -shaadi/shadi/rishta/aadhaar/voter/print_my/tiredness|pehchaan_patra/pehchan_patr/student_card/staff_card/id_cards/i_cards|identity card|!pehchan_patra/pehchaan_patra|parichay_patra -shaadi/shadi/rishta/dulha/dulhe/dulhan/wedding/marriage
quiz-join: join/joining/enter/jon/code quiz -make/host/maker/qr|code/pin quiz join/jana/enter/given/diya/teacher -make/banana/create
lesson-plan-maker: lesson/path/paath plan/planner/yojana
live-quiz: kahoot|live/realtime/real_time quiz -join|student phone quiz -join|host quiz
marks-report-card: report_card class/scores/marks/list/excel/grades/students -remark*/comment*/blank/likh*/write/format|report/progress/result card/sheet/book $mk/marks/school/student/print/percentage/grade/primary -remark/comment/likhe/write/blank/covid/lab/sentence|student/$kid marks/grade sheet/list/register -blank/graph/chart/percentage_calculator|marksheet/mark_sheet/markslist/marks_card $mk/school/class -photo/scan/find/omr
name-picker: pick/choose/select/draw/random/nikal*/chun* name/naam/student/$kid -baby/business/brand/domain/gift/santa/quiz/poll/housie|class/student/$kid group/team/divide divide/split/make/bana*/banao/into/bant*/random -bill/game/activity/share/chat|spin/wheel wheel/name/decide|class/student name answer/who|pick baby -name_meaning/list/unique/naming/vaccine|class/team/bachcho/student group/toli/tukdi/teams banao/make/bat*/divide/split/pahada/parts|who/kaun random*|choose/pick/select/decide random* -number/password/letter/word/colour/color/card/dice
qr-code-maker: wifi/google_form/link/text/number/website qr -scan/check/safe/payment/upi/paytm|qr/barcode_qr $mk/print -menu/upi/payment/shop/dukan/paise/paisa/bhim/scan/scanner/paytm/label|square code|website/link/url/address code/qr into/turn/make/convert/for|wifi/wi_fi password/network/guest scan/share/join/connect/jud*|google review/map/location qr
question-paper-maker: question/prashn/prashna/exam/test/sawal paper/patra $mk/class/unit/set/answer_key/half_yearly/annual/banana -previous/old/solved/solve/blank/format
quiz-maker: $mk quiz/mcq/online_test/true_false -live/ai/join/practice/hindi_typing|online/mcq/class test student/class/$mk|quiz class/science/math/history/geography/english/gk/grammar/school -live/play/join/game|multiple_choice test/quiz/question $mk
report-card-remarks: remark/comment/tippani/teacher_comment report/card/student/result/positive/good/teacher/likh* -photo/youtube/code|report_card kya/what likh*/write|result_card/report_card/progress_card/marksheet line/comment/achhi/good likh*/write/for/about -make/photo|quiet/shy/talkative/weak/naughty/good/bright student/child/kid/pupil report/remark*/comment*/say
seating-chart-maker: seating/seat/sitting/bitha*/baith*/sit plan/chart/arrangement/class/exam/student/$kid/kaha*/where/who -question/problem/puzzle/sawal/prashn/prashna/solution/solve/solved/wedding/shaadi/train/bus/flight/cover/guest|exam/room seat|exam seat -question/reasoning
timetable-maker: timetable/time_table/timetabel -tournament/league/knockout/match/matches/fixtures/tithi/study/exam/blank/print/pdf/format/game/revision/medicine/periodic/train/bus/flight/railway/multiplication/times/pahada/water|school/class/teacher/period/weekly timetable/time_table/timetabel $mk/school/teacher -study/exam/blank/print/pdf/format/game/revision/medicine|timetable/timetabel maker/generator/creator|period/class/school timetable/time_table/schedule|period which/kaunsa/kaun teacher/subject/class/day
word-puzzle-maker: $mk crossword/word_search/puzzle/vargpaheli/word_puzzle/paheli/wordsearch word/class/my/own/crossword/teacher/vargpaheli/student/print* -code|vargpaheli/crossword
mensuration-lab: area/volume/perimeter/surface/kshetrafal/aaytan/ayatan/paridhi/aayatan circle/rectangle/square/triangle/cylinder/cube/cuboid/cone/sphere/shape/formula/vritt/belan/ghan/gola/shanku/trapezium/figure -land/khet/farm/zameen/jameen/bigha/plot/acre/paint/tile/root/field/room|mensuration|tank/tanki/bucket/balti/cylinder/drum/pipe water/pani/litre*/liter*/capacity/hold*/aayega/aaega/volume -bill
equation-solver: solve/solver equation/quadratic/linear/x -chemical/ideal/graph/plot/plotter/draw|quadratic -graph/plot/draw/curve|x_+/x_=/2x/3x/5x/4x =/solve/find
fraction-lab: fraction/bhinn/bhinna -percentage/decimal|aadha/half/pauna chauthai/quarter samjh*/$ln
graph-plotter: graph/curve/plot $mk/draw/plot/equation/sine/function/parabola/sin/cos/x -bar/pie/motion/velocity/sales/data/time/speed/distance/land/house/survey|equation_solver graph
hcf-lcm-factors: lcm/hcf/gcd|^ratio^|^proportion^|ratio/proportion/anupat simplify/simplest/solve/calculator/calc/find/nikal*/question/sum/missing/equivalent -trig*/waist/hip/aspect/golden/$ph/video/screen|lasa/masa/laghuttam/mahattam/lasaa/masaa|common multiple/factor
worksheet-generator: math*/ganit/addition/subtraction/multiplication/division/jod/ghata*/plus/minus/guna sheet/worksheet print/practice/$mk/class/kid/sheet/worksheet -handwriting/result/marks|bodmas/bidmas/pemdas/order_of_operation|worksheet math*/ganit/algebra/integer/decimal
math-practice: table/pahad*/times_table $gm/practice/yaad/remember/learn/memori* -time/timetable/periodic/truth/chart/print/pdf/sheet|mental/speed/fast/quick/man math*/calculation/ganit/hisab/sum practice/practise/game/test/challenge/abhyas/improve/learn|mental_math*|times_table $gm/practice/learn/quiz/test/remember|math* timed/drill/timer|math* quiz $kid -make/maker/paper/print|jod*/ghata*/plus/addition/subtraction/add/sums/gunabhag practice/practise/abhyas/speed/jaldi/tez/fast -sheet/print/worksheet/page/time/hour|math*/ganit weak/poor/afraid/scared/scare/fear/dar/darr/darta/darti/kamzor/kamjor/struggl* -letter/speech|addition/subtraction/jod*/ghatana practice/$ln/sikhana -worksheet/make/fraction/matrix/print
probability-lab: probability/probabiltyscientific-calculator: log/sin/cos/tan/scientific/engineering/root/power/trig calculator/calculate/value -vehicle|^calculator$|^open calculator$|^calculator open$|^simple calculator$|^normal calculator$|^basic calculator$|^online calculator$|^calculator online$|^free calculator$|^free online calculator$|^calculator kholo$|^calculator khol do$|^calculator chahiye$|^kholo calculator$|^need calculator$|^use calculator$
statistics-calculator: mean/median/mode/standard_deviation/variance/quartile median/mode/calculator/find/calculate/data/mean/standard_deviation/nikal* -ad/ads/version/what_does/meaning/dark/light/matlab|standard_deviation/variance/quartile/manak_vichalan
time-calculator: hour/ghante/ghanta minute add/plus/jod*/subtract/minus/total|two time|time between
trigonometry-lab: trigonometry/unit_circle/trigonometric|sin/sine cos table/chart/value/ratio/tan|sin/sine cos/cosine/tan/tangent|height/unchai/oonchai/tall shadow/chhaya/chaya/parchhai/parchai/angle/kon|triangle solve*/angle/side/hypotenuse -area/perimeter/draw
unit-converter: cm/centimetre/centimeter/kg/kilo/feet/foot/metre/meter/km/litre/pound/gram/inch/mile inch/pound/convert/converter/feet/cm/mile/metre/meter/kg/lb/ounce/ml/yard -photo/signature/cup/form/pixel/tile|unit convert/converter/convertor/conversion/change
vedic-maths: vedic/vedik/vaidik|fast/quick/jaldi/speed/shortcut/trick guna/multiply/multiplication/multiplying tarika/trick/way/method/how/kaise/fast/shortcut -table/worksheet/game|guna trick/fast|fast/quick guna|nikhilam|multiply/multiplication/guna shortcut/trick -table/pahada
acid-base-ph-lab: ph lemon/scale/value/water/test/acid/chart/soap/exam/milk/lab/check/chemistry/indicator/shampoo|acid/amla/aml base/kshar/alkali/indicator/litmus/ph/neutral*|litmus
equation-balancer: chemical/balance/balancing/rasayanik/balanced equation/reaction/samikaran/h2o/o2/combustion|balance o2/h2/h2o/co2/fe/na/nacl/hcl|h2/o2/co2/nacl/h2o/ch4/fe balance/balanced/santulit
ray-optics-lab: lens/mirror/convex/concave ray/image/diagram/convex/concave/focal/light|lens/mirror formula|ray_diagram
motion-graphs-lab: velocity/distance/displacement/speed/motion/acceleration time/graph/chart graph/plotter -average/projectile|v u at/t/equation/solve|equations_of_motion/suvat
circuit-ohms-law: ohm/circuit/resistance/resistor/bulb -logic/gate/breaker/short/training
periodic-table: periodic/element/atomic/valency table/number/mass/quiz/chart/symbol/of/what -time/html
projectile-motion: projectile/prakshepya|throw/ball/launch angle/distance/longest/path/motion -cricket_score
sound-waves-lab: tone/frequency/sound_wave/hertz/hz/wave sound/hear/test/voice/listen/play/graph/physics/lab/experiment/generat* -team/same/guess|hearing test/range|sound/dhwani wave/tarang
flowchart-maker: flowchart/flow_chart/pseudocode/algorithm_and -table|diagram/draw/chart step/process/decision/yes_no -sleep/walk/dance
logic-gates: truth table|logic_gate/and_gate/or_gate/not_gate/nand/xor/half_adder/full_adder/boolean -circuit_breaker|truth table
pathfinding-visualizer: maze/bhul*/shortest/bfs/dfs/dijkstra/path_finding/pathfinding/astar algorithm/solve/solver/path/way/rasta/bhulaiya/find/visual*/bfs/dfs/demo
number-systems: binary/hexadecimal/hex/octal/base_2 -search/logic/tree/gate/colour/color/code_of|decimal binary/hex/hexadecimal/octal
python-playground: python/pythn/pyton -snake/game_online
sorting-visualizer: sort/sorting bubble/quick/merge/insertion/selection/algorithm/visual* -csv/bangle/colour|sorting flowchart/algorithm
sql-playground: sql -mysql_password|select queries/query/statement|database query/queries/practice/learn
turtle-coding: coding/code/programming $kid/beginner/start/turtle/block/easy/class/scratch -python/html/qr/pin/morse|turtle|logo programming/coding/program/language
html-playground: html/css/javascript/website/webpage/web_page $ln/$mk/code/own -cost/qr/utm/link/image/photo/logo/traffic|html
alphabet-explorer: letter/alphabet/abc/abcd/akshar/aksharalu/aksharmala/varnamala/aksharamala $lang/$kid/trace/$ln/listen/sikh* -formal/bank/chart/print/pdf/type/typing/typed/leave/write_a/jumbled/word_from|!varnamala/aksharmala/alphabet $ln/$kid -chart/print/pdf|a_b_c/abc/a_to_z learn/teach/$kid/sikh*/start/song
daily-english-words: english/angrezi word/vocabulary/shabd new/daily/every/day/improve/meaning/roz/naya/naye/learn/increase/badha* -count/letter/alphabet/scramble*/letters_to/spelling/jumble*/search|word_of_the_day/vocabulary
indian-languages-phrasebook: $lang speak/bol*/say/sikh*/$ln/kaise/phrase/how_do/how_to -typing/type/text/voice/letter/alphabet/akshar*/font/write/word/calendar/$gm/count*/application/essay/news/story/song/numbers|translate phrase|$lang word/vocabulary/sentence learn/learning/sikhna/sikhni -search/count*/game/type
read-aloud: text/pdf/book > mp3 -voice|!mp3/audio/voice > from > text/pdf/book|read/padh* aloud/loud/out_loud/suna*/voice/bolkar|text/notes/likha/pdf/book > voice/awaaz/speech/audio/aawaz/awaz -record/recording/type|listen text/notes/article|text_to_speech
spelling-bee: spelling practice/yaad/learn/test/game/bee/quiz/improve/remember/$kid/competition|dictation|spelling contest/competition/bee/pratiyogita|spelling practice/practise/listening/hard/difficult/tough -different/excel/customer
indian-typing: type/typing/likh*/keyboard/transliterat* $lang -test/speed/tutor/$ln/voice/bolkar/exam/meaning/chart/font/sikh*/letter/name|hinglish/roman/english_letters/english_se $lang type/typing/convert/likh* -voice
word-unscrambler: jumble*/unscramble/anagram/scrabble/wordle|letters/alphabet jodo/match/make/word > word|letters english word|^letters word^
ask-your-notes: note/pdf/document/book ask/answer/question/search/find/sawal/jawab/uttar/dhund*/chat/talk -paper/take/voice/currency/ncert/link/bank/make/maker/quiz/sign/key|ask/chat pdf/notes|notes answer find|notes answer/search/find/question/jawab/sawal/dhundh* -voice/typing/quiz_from
attendance-calculator: !attendance/hajri/haziri/hajiri/hazri/upasthiti 75/75%/%/percent/percentage/pratishat/bunk/skip/short/shortage/kitni_class/how_many_class/how_many_classe/miss/65/80/lecture/kitne_lecture|bunk/skip/miss/chhod*/remove class/lecture $hm/can/sakt*/if -video/photo|attendance calculator/$hm -register/sheet/salary|skip/bunk class|exam absent/bunk*/missed/attendance still/allowed/allow/sit/short/days/debar* -sheet/register/chart
cgpa-percentage-calculator: cgpa/sgpa/gpa -weighted/final
citation-maker: !cite/cited/citing/citation* -plagiarism/speeding/ticket|bibliogra*/bibtex/work_cited/footnote/endnote/referencing/reference_list/list_of_reference/literature_list/source_list/granthsuchi/granth_suchi/sandarbh_suchi -plagiarism|!apa/mla/ieee/harvard style/reference -letter|apa/mla/ieee/harvard/chicago/vancouver style/format/reference/book/list/page/website/$mk/mein/me/likh* -letter/hospital/university/map/job/time/flight|reference/refrence/referense/refference/sandarbh $mk/website/journal/article/style/thesis/dissertation/project/research/format/paper/assignment/essay/report/seminar/write/likh*/kaise/dena/dete/kitab -letter/resume/cv/job/character/friend/employee/tenant/landlord/number/map/photo/biodata/image/ncert/upsc/neet|रेफरेंस/संदर्भ/सन्दर्भ किताब/लिख*/बना*/शैली/सूची|source list/cite/mention/essay/homework/thesis -utm/campaign/income/code/water/power/link|project/thesis/assignment/dissertation book/kitab/website/source list/suchi -grocery/shopping|source format/order/style/assignment/dissertation/essay/report write/list/format/$mk/right/correct/style -code/income/power/energy/water/light|reference/refrence alphabetical/alphabet -number
word-counter: $hm/ginna word/character/shabd/letter essay/paragraph/text/there/in/count/counter/limit/article/hai/number -letters_from/tiles/pay/per_minute/english_word/jumble*|word_count/word_limit/character_count|count word while/type/typing
study-planner: study/padhai/exam/revision/syllabus/pariksha/datesheet/date_sheet plan/planner/schedule/taiyari/routine/complete/finish/time_table/timetable/days -seat/seating/sitting/room/duty/leave/lesson/blank/photo/form/hall/teacher|syllabus/portion/chapters finish/complete/cover/khatam/pura/poora/puri/poori
flashcards: flashcard/flash_card/flashcad/spaced_repetition/anki|yaad/memori*/remember card -memory_game|sawal/question/front jawab/answer/back card/side -id/visiting/report
grade-calculator: !final pass/need/required/chahiye/lana/lane marks/score/grade/number -attendance/exam_date
mind-map: mind_map/mindmap/spider_diagram/concept_map/brainstorm*/idea_map|idea/thoughts/vichar/topics branch/branches/connect/organise/organize/map/shaakh*/tree/arrange|family_tree|vanshavali|vansh_vriksh
omr-sheet-maker: omr/bubble_sheet
reasoning-practice: navodaya/nmms/sainik_school exam/question/sawal/test/practice/mental/class/mat/entrance -letter/application/form/$ph|next/agla/agli/missing number/term find/aayega/aayegi/aaega/kya/question/sawal/2/3 -week/month/day/bus/train/holiday/phone/mobile/period|mental ability|reasoning/resoning/reasonin/resonning/tarkshakti/tarkik -ai/model/essay/gate|aptitude/aptitud/apptitude/mental_ability/iq/psychometric/logical/logic/numerical/quantitative test/exam/quiz/question/problem/puzzle/sawal/prashn/prashna/practice/practise/prepar*/taiyari/placement/campus/exercise/thinking/$ln -game/gate/bee/circuit/picture/nonogram|blood/family/khoon/relation/rishta/rishte/rishton question/problem/puzzle/sawal/prashn/prashna/practice/practise/solve -public/friend/husband/wife/tips/ncert/database|blood relation -group|brother_of/sister_of/father_of/mother_of/son_of/daughter_of/uncle_of/related question/problem/puzzle/sawal -nation|coding decoding|कोडिंग डिकोडिंग|number/letter/alphabet/alphabetical/find_next/next_number/next series/sequence/pattern -game/crochet/circuit/knitting/worksheet|direction/disha/facing question/problem/puzzle/sawal/prashn/prashna/test/sense/gyan/practice -map/road/city|seating/sit/sitting/baith*/circular arrangement/next/whom/left/right/order question/problem/puzzle/sawal/prashn/prashna/solution/solve/solved/practice -class|ranking/rank order/question/problem/puzzle/sawal/prashn/prashna/row/practice -cgpa/college|mock/practice/online test negative/ssc/bank/railway/rrb/ibps/police/placement/bharti/recruitment -typing/mic/camera/english/driving|odd_one_out question/problem/puzzle/sawal/prashn/prashna/practice|age/umar/umr/clock/calendar/train/boat/time_and_work/profit_and_loss question/problem/puzzle/sawal/prashn/prashna -ticket/ncert/$gm/ai/model/computer|brother/sister/son/daughter/uncle mother/father/wife/husband/aunt question/sawal/prashn -ask/birthday/quiz/life|pipe cistern|coded as/then|kaam samay sawal/prashn/prashna/question|speed/chaal distance/doori question/sawal/prashn/prashna -table/game|friend/people/person sit/sitting/seated/baithe circle/row/around/circular -class/exam/game/plan/chart/party/wedding/dinner/photo|walk/walked/walking/turns north/south/east/west|rank/position top/bottom sum/question/sawal/prashn|labh_hani/लाभ_हानि/profit_loss sawal/question/prashn/prashna|average sum/question/sawal/prashn bank/ssc/railway/exam/competitive -marks/cgpa/paper/my
typing-tutor: typing/type $ln/speed/test/practice/fast/sikh*/tutor/wpm/exam -$lang/letter/text -voice|typing_speed|type/typing faster/fast/speed/without_looking/tez -hindi/tamil/marathi/bengali/script/voice/file/reply|typing/keyboard game
face-blur: face/chehra/chehre/muh blur*/hide/chhupa*/dhundh*/$off/cover/mask/pixelate -wash|$ph blur*/hide face/person/people/number_plate/child/part
fake-news-detective: news/khabar/forward/viral fake/true/real/sach*/jhuth*/jhooth*/false/check/verify/asli/nakli/rumour|fake_news/deepfake|fact_check
password-checker: password strong/strength/check/safe/$mk/generator/weak/majboot/hack/secure/good -pdf/diary/excel/wifi_qr/remove/forgot/unlock
phishing-spotter: message/sms/call/link/email/whatsapp asli/nakli/scam/fraud/fake/safe/thagi/dhokha/real/genuine/check -camera/mic/microphone/webcam/headset/speaker/voice/awaaz/fact/news/khabar/forward/link_safe_qr/staff/employee/job_offer_letter/qr|scam/fraud/thagi/phishing quiz/game/identify/pehch*/parents/grandparents/spot/test/learn -$tm
workplace-scam-drill: $tm/worker/karmchari scam/cyber/phishing/fraud/security/fishing training/quiz/drill/test/awareness/course/exercise/learn|cyber/phishing/cyber_security drill/training/awareness/certificate/course -aid
barcode-label-maker: barcode/bar_code $mk/label/print/sticker/product -scan/scanner/read|price/mrp/rate label/sticker/tag -emi
cash-counter: till/cash_drawer/cash_box/cash_register how_much/kitna/count/close/closing/total/balance|add/total/count coins/notes/coin_rolls -flip/toss/dice|note/cash/currency/coin/rokad/nakdi/galla count*/gin*/total/denomination/500/tally -voice/toss/flip/memo/book/text/flow|500/200/100/50 note -voice/photo
gst-calculator: gst calculator/nikal*/add/remove/18/12/5/28/inclusive/hata*/calculate/verify/check/gstin/minus/percent/%/without/hisab/kitna/amount -invoice/bill/quotation/challan/tds|gstin|^gst$|percent/% tax/gst inclusive/including/exclusive/add/remove -income
gst-invoice-maker: gst invoice/challan/tax_invoice -calculator/without/bina
image-to-text: $ph/screenshot/scanned text/likha/likhai/likhawat/writing/words extract/nikal*/copy/get/convert/to/se/read/from/me -hindi_text_on/add/write_on/lagana/translate/watermark/name/fancy/hand/meme|ocr|text_from|text extract|$ph text copy|^photo text^|^photo ka text^|!scan*/handwritten/handwriting > to/into/ko/se/in > word/docx/doc/text -font/qr|$ph/picture/image/page type_it/type_out/typed/retype/typing/type -like/handwriting/hand/make/file_type|pdf > text/txt -merge/join/combine/password/format/speech|!$ph/scan*/handwritten > $xl -contact/clean*|!pdf scan* $xl
invoice-maker: receipt/rasid payment/money/cash/paid received/$mk/for/simple -tuition/coaching/school/parents/student/fee/rent/hra|invoce/invoise/invoic -gst|bill/invoice simple/plain/sada/$mk/customer -gst/electricity/split/bijli/rent/medical
krutidev-unicode: kruti*/kritidev/krithidev
live-poll: live/audience/instant/online poll/vote/voting/survey|mentimeter/slido|poll/vote/voting meeting/class/student/people/everyone/all/opinion/$tm -election_result
notice-circular-maker: notice/circular/suchna -period/week/job/work/employer/quit/resign*/leaving/last_working/legal/rent/board_exam
letterhead-maker: letterhead/letterheads/headpaper/letterpad/letterpads -offer/experience/relieving/certificate/notice/circular/salary|letter head/pad/pads/heads -offer/experience/certificate/notice|headed/company/business/clinic/doctor/dukan paper/stationery/stationary headed/letter -question/exam/graph
hr-letter-maker: offer/experience/relieving/appointment/joining/internship letter/certificate $mk/employee/job/format/staff/company/for -apply/application/accept|reference/recommendation letter employee/staff/worker/ex_employee/maid/driver
pdf-merge-split: pdf merge/join/combine/split/separate/jod*/mila*/alag/pages/rotate/ek -compress/$ph/convert/text/watermark/sign/fill/question/ask -to_pdf|pdf together/one/ek/mila*/jod* -compress/photo/jpg/image/kb/mb
photo-date-stamp: $ph/camera date/dinank/tarikh/tareekh/tareek/timestamp/time/samay/gps/location/latitude/longitude/coordinate/jagah/geo*/address/place -remove/hata*/mita*/delete/erase add/put/on/par/pe/upar/stamp/print/write/likh*/dal*/daal*/lag*/with/aana/dikh*/show/chahiye/want/need/that/automatic/and -size/calendar/collage/birth/passport/$off/invitation/card/poster/find/sort/blur/background/video|$ph location/gps/geotag -$off/size/find/where/blur/background/video/invitation/card/passport|gps/geo_tag/geotag*/geo_tagged/geotagged/timestamp/time_stamp/date_stamp/latitude $ph/camera/app -$off|gps_map camera|$ph taken/khinchi/kheechi when/prove/proof/date -find/where
quotation-maker: quotation/quote/estimat*/kotation gst/$mk/construction/repair*/renovation/painting/plumbing/kitchen/bathroom/project/work/job/bill/client/format/price/kaam -love/motivation*/status/insurance
rent-receipt-maker: rent/kiraya/kiraye receipt/rasid/raseed/slip/parchi/hra -blank|hra proof/receipt/claim/slip/form
menu-card-maker: menu card/restaurant/hotel/cafe/dhaba/dukan/shop/qr/design/tiffin/stall/$mk/digital/food -week*/cook/dinner/site/today/aaj
salary-tax-calculator: in_hand/inhand/take_home/ctc salary/pay/calculator/ctc/tankhwah/kitna/how|income_tax/tax_regime/new_regime/old_regime/aaykar|haath salary/tankhwah/vetan|tax/income_tax salary/income/lakh/tankhwah/aamdani how_much/kitna/kitni/calculate/calculator/pay/on/lagega/dena
salary-slip-maker: salary/pay/wage/vetan/tankhwah/payment slip/parchi $mk/worker/employee/staff/maker/for/driver/format -blank/pdf/excel|payslip
screen-recorder: screen/computer/laptop/lecture/tutorial/desktop record*/capture video/screen/lecture/computer/laptop/tutorial/audio -voice_note/remove|computer/laptop/screen/mobile/phone dikh*/on_screen/whatever/desktop video/record* -remove/edit/make_a_video
mic-camera-test: mic/mike/microphone/webcam/web_cam/headset/headphone/earphone/earbud/speaker/touch_screen/touchscreen/touch test/tester/testing/check/chek/checker/checking/work/working/problem/issue/kharab/theek/thik/chal_raha/chal_rahi/chalta/chalti/chalu/nahi/not/sahi/jaanch*/janch*/kaam/left/right/dead/broken/sunai/baj/bajta -smart/alexa/teach/train/ai/machine/record/recording/noise/typing|camera/cam test/tester/testing/check/chek/checker/checking/work/working/problem/issue/kharab/theek/thik/chal_raha/chal_rahi/chalta/chalti/chalu/nahi/not/sahi/jaanch*/janch*/kaam -teach/train/ai/machine/qr/barcode/scan/scanner/photo/document/cctv/without/how_does/gps/geotag/geo_tag/timestamp|keyboard/keybord/kibord/keybard/keyboad test/tester/testing/check/chek/checker/checking/work/working/problem/issue/kharab/theek/thik/chal_raha/chal_rahi/chalta/chalti/chalu/nahi/not/sahi/jaanch*/janch*/kaam/broken/dead/stuck/stopped -typing/type/speed/wpm/practice/write/likh*/hindi/tamil/shortcut/guess|key/button/batan work/working/kharab/broken/dead/stuck/stopped -answer/house/car/room|dead/stuck/bad/broken pixel|pixel test/tester/error/fault/check -$ph|screen/monitor/display/lcd test/tester/testing/check/chek/checker/checking/dead/pixel -time/record/blood/size/door|awaaz/aawaz/awaz/sound/audio nahi/nahin aa/aati/aata/ja/jaati/rahi/raha/sunai -video/song/gaana|voice/awaaz/aawaz/awaz/sound/audio meeting/zoom/call/teams/google_meet/interview/headphone/laptop nahi/not/check/test/problem/sunai/working -noise/record/background/changer|camera/mic/microphone/webcam/headset/laptop meeting/zoom/call/interview/teams/google_meet before/pehle/pehla/ready/check/test|कैमर*/माइक*/स्पीकर*/हेडफोन*/कीबोर्ड* जांच*/जाँच*/आवाज/काम/नहीं/टेस्ट/खराब|left right sound/speaker/headphone/earphone/ear|screen/monitor/display/phone/mobile black/white/green/pink/red/kala/kaala dot/spot/line/dhabba -photo/draw/game/size|camera/webcam black/blank/dark/frozen/upside_down/ulta -white/photo/picture/background|hear/heard me meeting/meet/zoom/google_meet/teams/call/skype/interview -song|voice/awaaz/aawaz/awaz/audio meeting/zoom/call/teams/google_meet जा/पहुंच/पहुँच|headphone/headset/earphone/earbud/speaker/loudspeaker voice/words/sound/noise/audio/volume/awaaz/aawaz/awaz -wave/lab/party/text/record/recorder/noise_level|keyboard letter/key not/nahi/nahin -learn/practice/speed/tutor|my/meri/mera voice/awaaz/aawaz/awaz not/nahi/nahin coming/audible/reaching/clear/aati/aa/ja -record/text/note
pdf-sign-fill: pdf sign/signature/fill/bhar*/form/stamp/edit*/write/text_on/likhna/add_text/text_add -word/size/merge/compress/$jn/convert/to_text/blank
stock-register: stock/inventory/inventry/godown shop/register/manage*/dukan/list/hisab/app/maal/small/item/for/in -market/share/price/photo/solution|dukan/shop maal/saman/saamaan/goods hisab/record/list/khata
timezone-meeting-planner: time_zone/timezone/usa/uk/us/america/london/dubai/canada/australia/singapore/new_york/gulf/abroad meeting/call/samay/time_difference/planner -visa/size/cost/shoe/photo|meeting/call america/usa/us/uk/london/dubai/europe/abroad/foreign/videsh/client baje/time/when/samay|meet/talk/call team/client/family/office usa/uk/us/america/london/dubai/canada/australia/singapore/germany/europe time/when/kab/baje -letter/visa
udhaar-khata: udhaar/udhar/udhari/owe/credit/baki/khata/udharee shop/customer/dukan/hisab/khata/kiska/kisne/book/list/register/kitna -card/score/gst/split/friend/trip/bank/maid|shop/dukan loan/credit|udhaar/udhari/udhar|customer/grahak/grahako which/who/still/yet/kis/kisne/kaun owe/pay/paisa/paise/baki/baaki -invoice/upi/qr/gst/receipt|dukan/dukaan/shop/store hisab/hisaab/khata/khaata/account -bill/gst/stock/salary/maal/close/galla/cash
upi-qr-standee: upi/bhim/payment/scan_and_pay/scan_&_pay/paytm/gpay/phonepe qr/standee/stand/scanner/code/sticker/scan shop/print/counter/$mk/for/dukan/stand/standee/table/upi -check/safe/fake/refund/photo|pay stand/standee|qr paise/paisa/money/payment/dukan/shop/shopkeeper -menu/check/safe/fake/scam/wifi/link/website/review/instagram/google/label/refund
visiting-card-maker: visiting/business/bijness card -reader/credit|print card a4 -id/invitation/memory/playing/flash|dukan/shop/business/company/office/my/apna card name/naam/number/address/pata/contact/print -greeting/menu/report/id/$gm/wedding/shaadi/price/ration/aadhaar/pan/score/loyalty
background-remover: background/bg $off/white/change/transparent/badal*/safed/blur -sound/noise/music/video
colour-palette-tool: colour/color/rang match/matching/combination/palette/scheme/sath/saath/together/goes/go/suit*/achha/code/hex/contrast -$gm/sort/paint/wall/room/bottle/bangle/fill/book/game|rgb/hex_code/hex_colour/hex_color|which/kaun*/konsa/what colour/color/rang achha/suit*/match*/saath/sath/with/go/good/best -paint/wall/$gm/how_much
contact-list-vcf: excel/csv/sheet contact/phone_number/number/vcf phone/mobile/save/vcf/contact/import -merge/clean/invoice|vcf|excel phone/telephone save/contact/number|save number -whatsapp
festival-poster-maker: $fest poster/card/image/banner/wish/wishes/greeting/post/photo/status/mubarak/shubhkamna/offer/subhkamna -rangoli/kolam/speech/essay/holiday/bhashan/when/kab|festival/tyohar poster/greeting/wish/offer -rangoli/kolam|happy/hapy $fest -calendar/when/holiday/$gm|flyer/pamphlet/leaflet/parcha/brochure -print_size
gif-maker: gif/jif/giff|moving/animated/chalti/hilti picture/image/photo/tasveer
image-compressor: $ph/jpg $few/size/resize -form/signature/sign/passport/exam/pdf/instagram/whatsapp/dp/youtube/facebook/enlarge/bigger/badi/clear/upsc/ssc/neet/thumbnail/video/story/print/colla*/ibps/cm/gif/post|compres*/compress* jpg/jpeg/png/$ph -form/pdf/passport/sign/signature|png/jpg/jpeg/webp/heic/avif > to/into/in/se/convert* > png/jpg/jpeg/webp/avif -pdf
logo-maker: logo -programming/coding/turtle/remove/photo/watermark/qr/invoice/add
photo-watermark: watermark -screen/recorder/recorde*/recode*/remove/pdf/video/hata*|$ph name/naam/logo/copyright likh*/write/put/add/daal*/dal*/lagana/par/on/mine/my/apna -date/tarikh/samay/gps/place/animal/stylish/poster/invitation|stamp/seal $ph shop/dukan/logo/name/naam/company/brand -size|steal*/stolen/theft/chori/chura* photo*/picture*/pic/image*/foto/design*
social-post-resizer: instagram/insta/whatsapp/facebook/linkedin/twitter/dp/social/story/youtube/post size/resize/dimension/crop/fit/resizer/cut/square -kb/font/video/link/sticker/message/thumbnail/contact/compress -mb
sticker-meme-maker: sticker/meme/mim $mk/whatsapp/funny/photo/own -price/barcode/label/mrp/upi/video|meme|good_morning/good_night/shubh_ratri/suprabhat $ph/message/status/sticker $mk
stylish-text: !font instagram/insta|stylish/fancy name/text/font|letters/akshar/font/text/writing/likhai bio/username/nickname/naam/name different/alag/fancy/cool/unique/weird
utm-link-builder: utm|campaign/ad/advert*/marketing/instagram link track*/builder/click|utm
video-cutter: !mov/mkv/webm/3gp/m4v > mp4|video convert*/converter/format -to/audio/mp3/sound/text/gif/script|video/clip cut*/trim*/kaat*/kat*/compress*/shrink/shorten/$few/crop/rotate/mute -call/background/script/gif/idea/minute_talk/thumbnail/audio/song
whatsapp-business-kit: whatsapp without/bina number/save|whatsapp link/chat_link/click_to_chat/wa_me/bulk/ready_message -status/track/sticker/dp/group_name|!whatsapp unsaved/without_saving/bina_save/save_kiye_bina/number_save_kiye
thumbnail-maker: thumbnail/thumb_nail/youtube_cover/shorts_cover -remove/download|youtube/video cover/banner_image/cover_picture/front_picture -letter/cut/merge
age-date-calculator: !age/umar/umra/umr/aayu on/as_on/till/par/tak/calculator/kitni/find/eligib*/exact/how_old -average/gap_year/paging/limit_for/born/birth/janm*/janam/paida|days/din between/since/from/until/till/bet/beech/gin*/after/count -attendance/challenge/finish/syllabus/timetable/leave/holiday/period_c*|age/umar/umra/umr/aayu january/february/march/april/may/june/july/august/september/october/november/december/janvari/farvari/julai -group/average/calendar/story/for|!notice_period -letter/write/mail|working_days/last_working_day/kitne_din/how_many_days|retire/retiring/ritayar/sevanivrutt* -party/card/invitation/speech/gift/wish*/plan/planning/saving/save/sip/fund/letter/money/pension/fd/invest*/farewell/message/application/calculator_for_corpus/corpus/paisa/bachat/job/leave|retirement when/kab/date/age/year/how_long/left/countdown/umar -party/card/invitation/speech/gift/wish*/plan/planning/saving/save/sip/fund/letter/money/pension/fd/invest*/farewell/message/application/calculator_for_corpus/corpus/paisa/bachat/job/leave|how_old|janm/janam/born/birth din/days/months/weeks kitne/kitna/how_many/hue/ho_gaye/since|kitne/kitna/kitni saal/sal ka/ki/ke hu/hun/hoon/hai/ho/hoga/hogi -loan/warranty/course/experience/kaam/purana/purani/plan|!last/final day notice/notice_period/two_weeks/work/job when/what/calculate/calculator/count/find -$mk/letter/write/mail/email/party/gift/wish*
photo-enhancer: $ph/pic blur*/old/purani/purane/unclear/clear/saaf/saf/quality/enhance*/sharp*/hd/dhundhl*/low_quality/fix/restore/improve/upscale -face/background/size/kb/hide|blurry|$ph/pic enlarge/upscale/bigger -kb/mb/size/compress*
smart-summarizer: summar*/sumar*/saransh/key_points/short_notes -csv/excel/data/sales/month|long/lamb*/big/bada/badi text/article/chapter/essay/paragraph/notes/lekh/path short*/chhot*/reduce/chot*/small/brief
application-letter-writer: application/letter/aavedan/patra/chitthi/chithi/arzi/arji leave/chhutti/chutti/bank/school/principal/boss/fees/complaint/job/resign*/write/likh*/sick/tc -unscramble/offer/experience/alphabet/invitation/cover_photo/love/word/salary/noc/jumble*/paper/prashn|reference/recommendation letter -number/job_offer|leave/sick mail/email/message boss/office/hr/manager/school/teacher|letter/email/mail cancel*/membership/landlord/makan_malik/makaan_malik/society/neighbour/council|write/likh* to/ko landlord/makan_malik/makaan_malik/boss/principal/manager/employer/council|notice job/work/employer/boss/quit/resign*/leaving/week/month letter/email/mail/write/give/giving/hand|email/mail/letter/message last/farewell day/date work/job/office/company
jigsaw-puzzle: jigsaw|!$ph puzzle/paheli -hidden/chhup*/chup*/number/logic/slide/sliding/word/block/crossword/spelling|!tukde/tukda/tukdo/tukdon/piece/part/split jod*/mila*/merge/join/together/$gm $ph/$gm -word/text/token/csv/pdf/file/block/tile/chess/video|$ph jod*/join/merge $gm|tukde/tukdo/piece cut/kaat* $ph
mp3-converter: ^video audio^|^video sound^|^video audio banao^|^music converter^|^song converter^|song/gaana/music file/size $few|mp3/m4a/wav/ogg/opus/aac/flac -काट*/ट्रिम/रिकॉर्ड/टेक्स्ट/लिख*/जोड*/डाउनलोड/cut/cutter/trim/kaat*/ringtone/record/recorder/text/likh*/type/transcri*/subtitle*/player/$jn/add/put/laga*/daal*/read/aloud/speech/pdf/download/video|audio/sound/recording/voice_note/voice_memo/voice_message convert*/format -text/video/ringtone/cut|same/equal/even/level/barabar loud/loudness/volume loudness/recording/audio/file/song/gaana/track/lecture|loudness -meter|mp3/audio/wav/m4a/recording $few/size/compress* -photo/image/video/cut/trim/noise/background
audio-recorder-trimmer: record*/recorder voice/audio/awaaz/aawaz/song/sound/awaz/singing/podcast -screen/text/video/transcri*/computer|ringtone|recording/audio/mp3 louder|cut/trim/kaat*/काट* audio/song/mp3/gana/gaana/music
vaccine-dates: injection/sui/teeke $kid/newborn/month when/next/kab/date/due/list/agla/agli|vaccin*/tika/teeka/immuni*/polio/bcg/tikakaran $kid/date/schedule/chart/when/kab/newborn/list/age/next/months -corona/covid/dog/cat/pet
cricket-scorer: cricket/match score/scorer/scoring/scorecard/run_rate/likh*/overs -hand/live/today/ipl/matching/3/football/finger/haath|gully_cricket|cricket/match scoring/scorer|cricket score keep/my/our/apna/apne/gully/note
crochet-helper: crochet/knitting/knit/kroshia/cross_stitch/bunai/salai/sweater/row_counter/woollen/crosia|row count|crochet/croshia/krosia/kroshia/kroshiya count/ginti/row/counter
document-scanner: camscanner/cam_scanner|scan/scanner/scaner document/paper/marksheet/notes/page/phone/app/pdf/form/certificate/$ph -qr/barcode/bar/code/upi/text/pay|scanner_app|photo/camera/mobile/phone khich*/khinch*/kheech*/click pdf/scan/saaf|scanned page/paper/notes/document one/pdf/file/clean/together -text/word/edit*/copy
duty-roster: duty/shift/roster/nurse chart/roster/schedule/list/plan/maker/night/staff/roaster -calculator/hours/pay|guard/security/watchman/nurse/staff/worker day/night/din/raat/shift/duty/paari list/chart/plan/timetable/shift/roster
electricity-bill-calculator: bijli/electricity/light/current/power bill/unit/meter -split/application/complaint/logic/circuit|unit ac/fridge/fan/geyser/tv/appliance/cooler/heater -convert*|light/bijli bill high/zyada/jyada/calculated/how/kaise/kitna/month|ac/heater/fan/fridge/geyser/cooler/tv cost/running/run/chalane/chalana/kharcha/kharch -car/water
emergency-card: emergency/ambulance/helpline/blood_group/police/fire_brigade number/card/contact/medical/helpline/app -letter/fund
emi-savings-calculator: emi/loan/karz/karza kitna/calculator/calculate/interest/month*/kist/home/car/personal/for/kitni/installment/lakh -application/letter/paper/shop|sip/fd/rd calculator/year/month/return/interest/kitna -ppf/better/vs/compare/or/ya/sukanya|kist/instalment/installment loan/phone/kitni|month/monthly/mahin* year/saal become/grow*/milega/milenge/banega/banenge/ho_jayega/ho_jayenge -salary/baby/budget/plant|pay_off/payoff/paying_off/paid_off/chuk* loan/card/debt/mortgage/karz/karza -letter/bill
form-photo-resizer: $ph name date form/exam/ssc/upsc/neet/jee/bharti/admission/application/strip/patti|$ph/signature/sign/thumb form/exam/ssc/upsc/neet/jee/ibps/bank/pan/20kb/railway/govt size/kb/resize*/cm/pixel/20kb/50kb/upload/form/crop -passport|signature/sign size/kb/resize/20kb/cm/compress*|sign/signature $ph form/size/kb/resize|$ph kb -compress*/compres*/reduce/shrink/smaller/instagram/whatsapp/pdf
gold-silver-calculator: gold/silver/sona/sone/chandi/jewellery/jewelry/tola/zevar/gehna/gehne price/rate/daam/bhav/calculator/cost/making/hisab/value/bill/kitn*/tola/hallmark/gram -loan/medal
grocery-list: grocery/groceries/kirana/ration/sabji/shopping list/saman/items/suchi/parcha -$gm/shelf/sort/store/shop/bill/wedding/price/discount|ration/rashan likh*/list/month*/mahine/khareed* -card
guitar-chords: guitar/ukulele -tab_song/amp|finger major/minor/chord/guitar/string
habit-tracker: habit/aadat/aadatein/streak/21_days/21_day/75_hard/daily_goal/routine_tracker|roz/daily/everyday/every_day/each_day tick/nishan/mark/track/streak/kiya_ya/did_i -attendance/hajri/milk/maid/student|habit track/daily|smoking/smoke/cigarette/tobacco/gutka/sharab/alcohol/drinking quit*/stop*/chhod*/chod*/without/track* -poster/sign/speech/essay/nibandh/letter|potty/reward/behaviour/star chart -make/chart_maker
health-calculators: bmi/calorie/overweight/obese/ideal_weight|weight/wazan/vajan sahi/right/ideal/normal/height/hight/theek/ok/healthy/kitna -loss/gold/luggage/convert/parcel/baby|weight/wazan/vajan zyada/jyada/jada/kam/badh*/check/too_much -electric*/bill/gold/luggage/parcel/baby/loss/convert/ghatan*
holiday-planner: holiday/chhutti/chhuttiyan/long_weekend/chutti/leave 2027/plan/planner/list/weekend/long/bank/kab/next/best_days -application/letter/homework/notice/maid/packing/trip/essay/sick/application_for|long_weekend|long weekend|days/leave off/weekend/bridge take/plan/long/2027
byaj-calculator: interest/byaj/vyaj/sood/byaaz/biyaj -loan/fd/sip/emi/rd/bank_account/area
invitation-card-maker: invitation/invite/nimantran/amantran/wedding/shaadi/shadi/birthday/griha_pravesh/marriage card/invitation/nimantran/$mk/patrika/design -guest/list/gift/bio/budget/count/quiz/cake/return|invitation/nimantran|party/wedding/shaadi/shadi/function/birthday/puja/pooja bula*/invite -game/quiz/list
japa-counter: japa/jaap/jap/tasbih/tasbeeh/zikr/simran/naam_jap/mantra/mala/darood/108 count*/gin*/counter/108/app/bead/times/mala/tasbih -photo/essay|tasbih/tasbeeh|mala count/counter|mala calculator
kitchen-measures: cup/katori/spoon/tablespoon/teaspoon/tbsp/tsp gram/ml/g/kitna/kitne/how_many -world/cricket/bra/tea_cup/iron|recipe scale/people/person/double/half/serving/triple -find/idea/dinner
recipe-finder: recipe/recipie/cook/banau/pakau/dish/pakaun/make leftover/aloo/potato/paneer/rice/ghar/home/fridge/idea/what_can/kitchen/chawal/egg/ingredients/pyaz -week/today/menu/aaj/website/photo/card/game/video/plan|recipe -scale/box/menu|cook at home|recipe easy/quick/simple/dinner/lunch/breakfast/tiffin/healthy/veg -week*/hafte/plan/scale/people/website/photo/video/card|what_can_i/what_to/what_should_i cook/make with/from/using -money/wood/card
land-area-converter: bigha/katha/guntha/gunta/kanal/marla/hectare/cent/acre/gaj/dismil/decimal/dhur/zameen/jameen/zamin/plot/ground/khet/land/farm convert*/acre/kitna/kitne/sq*/feet/square/area/how/calculator/naap/nap/gaj/hectare/gunta -point/fraction/hour/minute/graph/binary/hexadecimal/hex/octal/per
biodata-maker: biodata/bio_data/bayodata marriage/shaadi/shadi/rishta/matrimon*/girl/ladki/ladka/vivah/boy/$mk/daughter/beti/beta/photo/son -job/resume/fresher/naukri|parichay/introduction/profile shaadi/shadi/rishta/marriage/dulha/dulhe/dulhan/vivah
medicine-chart: medicine/dawai/dava/tablet/pill/dose/goli/dawa/medication reminder/time/chart/yaad/schedule/list/track*/mummy/mother/maa/parents/remind -shop/store/stock/price|medicine/dawai/dawa/tablet/pill/goli take/taken/took/missed/forgot/bhool*/bhul* -recipe/photo
vehicle-log: mileage/average/petrol/diesel/fuel/tel bike/car/scooter/gaadi/hisab/log/vehicle/kitna/calculate/calculator/kilometre/km/track*/per -price_today/grade/marks/speed/number|bike mileage|oil_change|engine_oil|car/bike/scooter/gaadi/vehicle/scooty service/servicing/maintenance log/record/due/kab/reminder/track*/date/history
monthly-budget-planner: budget/kharcha/kharch/expense/expence/spending/kharche month*/home/ghar/mahin*/track*/plan*/salary/app/manage/family/daily/hisab -wedding/shaadi/split/trip/friend/roommate*/project/marriage/room/group/tour|budget|salary/money/paisa/paise manage/plan/spend/save_from/bachat*/bachan*/bachao/bachau/bachaye/bachta/bachte/too_much/khatam/spending -tax/slip/job/letter/split|^expense^|^expenses^|^kharcha^|^kharch^|expense/kharcha/kharch write/likh*/note/register -trip/shaadi/wedding/friend
monthly-hisab: milk/doodh/dudh/maid/bai/newspaper/akhbar/paper_wala/kaamwali/kaam_wali/cook/driver/dhobi/tiffin/servant/didi/naukrani hisab/bill/leave/chhutti/hajri/haziri/attendance/salary/timesheet/time_sheet/days/account/register/month*/absent/pay/paisa/entry/khata/holiday/payment/chutti -application/letter/recipe/baby/driver_license/screen/tax|dhobi/doodhwala/doodh_wala/dudhwala/dudh_wala/milkman/kaamwali/maid/bai/press_wala kitne/kitna/kitni/how_many/how_much/din/days/nahi/came/come/absent -salary_slip/recipe
packing-list: packing/luggage/samaan/saman/things/carry/bag trip/travel/train/list/trek/flight/hostel/le_jana/carry/tour/journey/safar/kya_kya/hospital -shop/name/where/kahan/rakha/grocery/school_list/gst/kirana/wedding/kitna/sort|bag carry|ghoomne/ghumne/trip/travel/safar/tour kya_kya/what_to/saath/sath rakh*/le/take/bring/carry/le_jau*/lekar
home-materials: paint/tile/cement/concrete/plaster/brick/sand/putty/rang room/wall/how_many/kitna/kitne/kitni/how_much/chahiye/floor/bathroom/house/slab/ghar/lagega/lagenge/calculator/need -same/match/$gm/pair/jod*/$ph/colour_match/saath/sath/picture|cost/kharch*/estimate build/building/construct*/banan*/banwan* house/home/ghar/makan/makaan -make/app/game/body
passport-photo-sheet: passport/stamp_size $ph/size/sheet/print -bank/book/renew/application|passpord/passpot/pasport/pasaport/passprt $ph/size/sheet/print -bank/book/renew
pdf-compress-convert: aadhaar/aadhar/adhar/pan/pan_card/id/id_card/licence/license/voter side/front/back/both/dono one/ek/page/pdf -photo_maker/app/make|pdf $few/kb/mb -merge/sign/text/word|$ph/jpg pdf $mk/to/convert/ko/me/badal*/into/se/from -text/watermark/pdf_to_text/pdf_par/scan/sign/camera|statement password/unlock|pdf_to_jpg/jpg_to_pdf/unlock_pdf
percentage-calculator: percentage/percent/pratishat difference/change/antar/increase/decrease/increased/decreased/more/less/farak -cgpa/sgpa/attendance/gst/interest/salary|percentage/percent/pratishat/percentege/persentage/percentile calculator/calculate/nikal*/marks/find/kaise/increase -cgpa/sgpa/attendance/discount/gst/error/interest/sip/loan/battery/student/report|^percentage$|^pratishat$|^percent$
photo-collage-maker: collage/kolaj|$two $ph $jn/chipk*/ek_me/ek_mein -pdf/compress*/video/date/time/samay/tarikh/location/gps|$ph side_by_side/ek_sath/ek_saath/in_one_frame -pdf|$ph $jn -date/time/samay/tarikh/location/gps/pdf/gif/csv/video/compress/text/song/slideshow
plant-care: plant/paudh*/gamle/garden/ped water*/pani/paani/care/diary/reminder/yaad/remind/kab -bee/science/animal/power/bill|water_my -intake/drink/bill/tank/bottle/body/glass/meter
printable-calendar-maker: calendar/calender/kalender $mk/print/custom/month/own/wall/desk/template/blank -2027/period/holiday/prayer/hijri/islamic/leave/vaccine/excel
online-notepad: !kuch_bhi/कुछ_भी likh*/लिख*|^blank_page^|^write_something^|^meeting_note^|^my_note^|^mere_note^|notepad/note_pad/notpad/word_pad/word_processor/note_to_self/scratchpad/scratch_pad/sticky_note/jot*|text_editor -$ph|type/typing something/kuch/kuchh/save* -$lang/bol*/sikh*/awa*/voice|type_and_print|^note^|नोट/नोट्स लिख* -फोटो/वॉइस/वाइस/वॉयस/आवाज/ऑडियो/बोल*/हाथ/पीडीएफ|txt/text_file file/open/khol*/edit*/save/likh*/write/banana/new -$xl/pdf/word/$nn|note take/taking/write/type/typing/likh*/quick*/jaldi/fast/save*/new/$mk/keep/print/open/where/kahan/dikh*/dekh*/without/online/app/rakh*/jagah -$nn|kuch/kuchh/something/idea/thought likh*/write/note/type save*/rakh*/keep/note/down/store -$nn|blank/empty/khali page/panna/paper type/typing/write/likh*/लिख*/note -worksheet/line/answer|phone_number likh*|number/phone_number/address write_down/note_down/note/likh_kar/likh_ke -word/$nn/$xl/contact
private-diary: thought/feeling write/likh*|diary/journal write/likh*/private/secret/personal/lock/password/online/mood/my/daily/$mk/app/khol* -plant/milk|^diary$|^journal$|mann/man/dil baat likh*/write -letter|diary -plant/garden/paudh*/milk/sugar/medicine/baby/homework/school/power/food/bp
period-calendar: period/menstrual/menstruation/mahwari/masik/ovulation date/calendar/tracker/next/cycle/kab/app/late/dharm -teacher/class/notice/timetable/school/free|mahwari/menstrual
qr-barcode-scanner: qr/barcode/bar_code scan*/read/check/safe/link/open/reader/khol* -make/print/create/generate/banana/for_google/shop/menu/payment/wifi/$mk/for/feedback|scan qr/barcode
renewal-reminder: insurance/subscription/warranty/guarantee/expiry/renewal/puc/licence/license/free_trial/bima/policy/premium remind*/track*/yaad/date/when/kab/expire/end/khatam/renew/list -photo/recharge/stock/calculator/article|subscription/insurance/licence/license/puc/warranty kab/when/khatam/end/last/expire*/yaad/finish|registration/passport/visa/road_tax/puc/rc/membership/domain/licence/license/cylinder/gas expire/expiry/expiring/renew*/due/khatam/date/kab -photo/size/letter/loan/leak/form/match/tournament/apply
resume-builder: resume/cv/resum/bayodata_job/risume -blank/format/fresher/scan/video/pdf|naukri/job biodata/bio_data|cv/resume interview/job/college/naukri/fresher -blank/format/pdf/questions
size-finder: ring/bangle/shoe/finger/chudi/anguthi/kada size/naap/nap/measure/chart/number -tone/$gm/doorbell/road/pdf
gift-draw: secret_santa/secrect_santa/kris_kringle|gift name/chit/draw/exchange/parchi/lottery/picker -register/shagun/list|santa
shagun-register: shagun/lifafa/lifafe/vyavhar/neota/nyota/chandla/moi/aaher/ahar/gift_register/gift_book/envelope/gifts shaadi/shadi/wedding/hisab/list/register/kisne/kitna/marriage/who/kitn*/record/book -card/draw/santa/poster|wedding/shaadi gift/shagun list/record/register/who/hisab/khata/kisne/book -ideas
shopping-calculator: discount/offer/sale/chhoot/chhut which/kaun*/cheaper/compare/sasta/saste/sasti/price/calculator/after/kitna/percent/kam/off/better/worth/actual/calculate/percentage -poster/letter/job/banner/quotation|cheaper/sasta/saste/better pack/packet/per_kg/size/which/kaun*/brand|buy_1_get_1/buy_2_get_1/mrp_after
signature-maker: signature/sign/dastkhat/hastakshar/dastakhat $mk/$ph/stylish/draw/png/name/online/transparent/digital/my/own/new -form/size/kb/resize/pdf/document/exam/upload/compress*/cm/language/board/zodiac/up/in/agreement|^signature$
split-bill: !$bill/hisab split*/divide*/share/sharing/baant*/bant*/batna/bat/vibhaj*|friend/roommate/dost*/flatmate/room_mate/yaar/group $bill/hisab/paisa/paise/owe/pay/paid -gift/letter/quiz/shop|splitwise|how_much/kitna/kitne each/everyone/everybody/per_person/of_us/har_ek/sabko/sab_ko pay/owe/dena/dega/denge -tax/salary/hour/work_hour/month/vote
swp-retirement-income: swp/systematic_withdrawal/cagr/lumpsum/lump_sum/lumpsump|retirement/pension/retire calculator/income/withdraw*/nikal*/kitna/how_much/need -card/party/letter/form/speech/status|money/paisa/paise/saving/savings/bachat/corpus last/chal*/khatam/run_out year/years/saal/long/how_long/when/kab -chalu/app/photo|withdraw*/nikal* month/monthly/mahin* saving/savings/bachat/year/saal/income|monthly income saving/savings/bachat/retirement
savings-growth: retirement/pension plan/planning/corpus/fund/money/paisa -card/party/invitation/speech/letter/form|!sukanya/ssy/samriddhi|daughter/girl/girl_child/beti/ladki/bachchi/bitiya saving/bachat/invest*/bachana/bachaye/save/fund -photo/water/video|ppf/rd/sip/fd better/vs/or/ya/compare/achha/kaun*/which/best/comparison ppf/rd/sip/fd|ppf|month/monthly/mahin* year/saal worth/save/saving/invest*|will_i_have/will_i_get/will_it_be save/saving/invest/deposit -exam/marks/file/photo/work
sur-taal-trainer: tanpura/metronome/sargam/riyaz/tabla/raga/harmonium/swar/sur_taal/taal|sa_re_ga_ma/sa_re_ga/singing/sur practice/riyaz/learn/ma/scale -video|tuner/tanpura/shruti -guitar_chord
tailor-book: tailor/silai/darzi/boutique/blouse/stitching/tailoring/kurti/suit measurement/naap/nap/hisab/book/register/order/customer/maap/size/list/record -design/video/machine_price
tambola-housie: tambola/housie/housey/tombola/hausi|bingo number/ticket/90/number_caller/caller/number_called
text-to-handwriting: text/type/typed/assignment/typing/likha/convert handwriting/handwritten/hand_written/likhawat/haath_se/hand_writing/hath -image/$ph/scan/ocr/practice/improve/font_name|assignment/homework handwritten/handwriting
text-tools: duplicate/extra/repeated/line line/space/remove/hata*/word -bank/draw/csv/excel/data/photo/fit/file|compare/difference two/2/text/do text/paragraph/files/lines/version -price/pack|uppercase/lowercase/find_and_replace/capital_letters/change_case/upper_case|two text compare|text/speech compare|duplicate line|duplicate/same line/lien remove/hatao/delete|sort list/name/word/line alphabetical/alphabet/a_to_z -reference/citation/bubble/algorithm/csv/excel
todo-list: to_do/todo/todolist/task/kaam list/app/reminder/daily/today/aaj/suchi/manage*/house/work/remind/maid_no|kaam/work/chore list/suchi/reminder -shop/grocery/worker/hour/maid|todolist|to_do_list|todo_list|things/kaam/work must/need_to/have_to/karne/karna do/hai today/aaj|kaam/work kal/aaj/tomorrow/today likh*/note/yaad/list -time/hour/maid/shop|to_dos/to_do_items|movie/film/book/wish/bucket/reading list save/keep/make/to_watch/to_read -poster/photo
tournament-fixtures: tournament/fixture/knockout/league/round_robin schedule/maker/draw/8/team/kabaddi/cricket/$mk/match/badminton/16/plan/chart/format/bracket -score/poster/certificate/trophy|$tm match draw/drow|match draw -game/draw_something
voice-to-text: ^voice_typing^|voice/audio/mp3/mp4/m4a/speech/recording/bol*/video/voice_note > text/type/likh*/transcri*/subtitle*/caption -record_my/typing_tutor/read/aloud/background|likh*/type/text > bolkar/voice_typing/dictat*|transcribe/dictat*/subtitles|speak type/write|bolkar likh*|write_down/type_out/type_up/likh* audio/recording/voice_note/voice_message -read
wedding-planner: wedding/shaadi/shadi/marriage/vivah/biyah guest*/mehman/budget/plan*/kharcha/checklist/list/headcount -card/biodata/gift/shagun/lifafa/invitation/vyavhar/speech/poster|guest_list
weekly-menu: week*/hafte/daily/tomorrow/today/aaj/kal/dinner/lunch menu/khana/cook/kya_banau/banau/meal/pakau/food -recipe/card/restaurant/kitchen/finder/ghar_me/aloo/leftover/paneer/game/hotel/potato|meal_plan*|week*/hafte/hafta kya/what bana*/pakana/pakau/khana/eat/cook -ghar_me/leftover|week*/hafte recipe -finder/kitchen|kya_banau/kya_pakau -ghar_me/aloo/leftover/pyaz/paneer/fridge|today cook
where-is-it: where/kahan/kaha/kidhar kept/keep/rakha/rakhi/put/rakh*/saman/key/chabi/things/samaan/chaabi/cheez/lost -sit/seat/meeting/buy/vote|yaad kahan/kaha rakh*/saman|lent/borrowed things/book/list|thing/item/list stored/location/almirah/cupboard/store_room -shop/inventory/stock|kahan/where rakha/rakhi/rakh_di/kept/put/left
work-hours: overtime/over_time/timesheet/time_sheet/timecard/work_hour/ot|hour/ghante work/worked/kaam/pay/shift/duty/wages/kaam_kiya -table/word -before/homework|worked hours/overtime|nine_to_six/9_to_6/9_se_6 kitne/how_many hours/ghante
yoga-timer: surya_namaskar/pranayama/pranayam/anulom_vilom/breathing/yoga/kapalbhati/plank/meditation/namaskar -essay/day_poster/speech/poster|asana*/pose timer/bell/ring*/gentle
ab-test-calculator: ab/a_b/split/b test -blood|version/ad/ads/banner/advert*/page/vigyapan better/performed/won/statistic*/significan*/winner/statistically -template|significance/p_value -sampling|ad better|two/2/both/which/dono ad/ads/advert*/banner*/version*/subject_line* better/best/won/winner/winning/behtar
chart-maker: pie/bar/line/donut/histogram/column chart/graph -code|chart/graph $mk/data/excel/survey -table/flow/seating/duty/medicine/height/periodic/alphabet/colour
data-cleaning-lab: date/number one/same/single/standard format/style csv/excel/sheet/list/column/spreadsheet|data/csv/excel/list clean*/messy/dirty/saaf/saf/gande/fix/theek/correct/trim -room/photo/shopping/grocery/contacts_from/json/scan|csv/data/messy repair/clean/fix -machine|excel/csv/data/sheet blank_row*/repeated/duplicate/error/mistake/galti*/empty_rows/khali_row*|same/duplicate/repeated customer*/name/rows/entries twice/three_times/many_times/spelling/differently
csv-data-explorer: csv/data open/view/analy*/khol*/dikha*/see/read/explore*/file/look -$jn/clean*/json/convert/messy/saaf/fix/two/vcf/contact|csv_viewer/csv_reader|excel/csv/sheet/spreadsheet dekh*/see/look/view/inside/explore/analy*/upload/kya_hai/what_is -$jn/clean/json/convert/attendance/photo
csv-join-merge: csv/excel/sheet/file $jn/vlookup/one -audio/mp3/format/date/pdf/photo/handwriting/omr/passport/answer/cheat/convert/json/text -music|vlookup
json-csv-converter: json -football
pivot-table-maker: pivot|sale/bikri/vikri month/region/city/product/mahin* total/sum/wise/summary/plus/jod* -bill/tax|csv/data/excel/sales summar* month/product/region/category/city/group|month_wise/monthly_wise/city_wise/monthly/har_city/city/category/area_wise sale/bikri/order total/sum/plus/add/kitni/kul/jod*
sampling-lab: sampling/sample random/experiment/survey/size/statistics/learn/mean/exam -format/letter/paper/resume/tone|confidence_interval/central_limit/standard_error/random_sampling/pratichayan|sampling|sample average/bigger/population/mean/size -clothes/perfume|sample/namuna training/experiment/exam/lab/taking/pariksha/prayog
bangle-sort: bangle/colour/color/rang/water/bottle/chudi/ball sort*/bottle/mila*/arrange/match*/jod*/saja* $gm -paint/kirana/goods/picture/fill/number -card|bangle/chudi $gm|colour_sort/color_sort/water_sort/ball_sort
bee-garden: bee/madhumakkhi $gm/garden/puzzle -spelling/word|minesweeper/mine_sweeper
brain-puzzles: slide/sliding/khiska* puzzle|2048/15_puzzle/lights_out/memory_sequence|brain/dimag/mind/buddhi/dimaag $gm/teaser/exercise/training -map/team|timepass/time_pass/bored/boring -$kid/rainy|alone/akela/akele/akeli game/khel*/play -chess/cricket/card/ludo
carrom: carrom/karrom/carom/kerom/carrem/karam_board
call-break: call_break/callbreak/call_brake/call_brek/call_bridge|spade/heart/lakdi/lakadi/hukum/hukam game/play/khel*/card/taash/tash/online/offline -rate/shape/photo/valentine/attack|!card/taash/tash/patte/patta game/play/khel*/taash/tash computer/4/four/char/चार/against/bot/offline -$one/$kid|card_game/play_card/playing_card -$one/$kid/$ln/quiz/trivia/report|taash/tash/card trick_taking/bid*/haath/hath/हाथ|taash/tash dost*/friend/4/four/char/chaar
chess: chess/shatranj/shatranja|king queen -card/ring/crown|play computer king/queen/pawn|against_computer/with_computer play/playing/khel*/game -cricket/carrom/ludo|chees/ches $gm
chowka-bara: chowka*/ashta*/kaudi/cowrie/cowry/chauka*|dots cowrie
colouring-book: colouring/coloring|colour/color/rang $ph/picture/book/bhar*/fill/page $kid/book/fill/print/$gm/bhar*/picture/pages/online -background/palette/wall|rang bhar*|colour fill|picture*/drawing*/page*/tasveer*/chitra colour/color/colour_in/rang/rangna kid*/child*/toddler/old/bachch*/bachh*/print -blind
flip-coin-roll-dice: coin/sikka/dice/pasa toss/flip/roll/uchhal*/phenk*/throw -probability/count|toss coin/karna/karo/kar
four-baskets: word/shabd* group/category/categories/16/sort -maker/whatsapp/$tm/search/number|connections game|connections $gm/like/puzzle/nyt/new_york
fruit-merge: fruit/watermelon/suika/tarbooj/phal $gm/merge -name/salad/chart/cut|fruit/phal milake/milke/mila*/merge/bigger/drop/join/jod* -salad/recipe/basket
hand-cricket: hand/finger/haath/hath/ungli* cricket|hand_cricket/odd_even_cricket
picture-logic: nonogram/picross/hidden_picture|hidden/chhupa/chhupi $ph/picture $gm/puzzle/find -word/object
indian-board-games: tiger/bagh/goat/bakri/aadu/puli/pallanguzhi/navakankari goat/bakri/game/khel/attam/puli/bagh|indian/old/traditional/purane/purana board $gm -ludo/snake/carrom|pallanguzhi/navakankari/aadu_puli/bagh_chal|indian/old whiteboard $gm
kirana-shelves: kirana/goods/shelf/shelves/grocery/dukan $gm/sort/sorting -list/colour/hisab|triple_match|goods_sort|shelf/shelves fruits/thing/match/merge/sort -book
kite-tangle: kite/patang $gm/tangle/untangle/puzzle/uda* -make/essay/festival/poster|untangle/untangling/detangle|tangled/knotted line/string/kite
ludo: ludo -old/purana/purane/cowrie/kaudi|four/4/char/chaar goti/goti_wala/token/dice $gm/khel*/play|goti/gotiyan pasa/paasa/dice|3/4/three/four/teen/char player/khiladi/log/people game/khel*/play -cricket/quiz/poll/carrom/card/chess/tournament/match/spy/team/office/tambola
memory-match: memory/concentration/pair/yaad* card/$gm -sequence/ram/tile/mahjong/phone/team/pahad*/table/spelling/poem|find_the_pairs/find_pairs/matching_cards/card_matching|same/ek_jaise/ek_jaisa/matching/two/do card/patta/patte/tasveer/picture find/dhund*/dhoond*/match/khoj*/turn/flip -sequence/tile/score
mithai-match: match_3/match_three/candy/mithai/sweet $gm/match/crush/merge/mila*/jod* -card/bill/shop/box|candy_crush|candy/kaindi crash/crush/game/match|match_3/match_three
name-place-animal-thing: !name/naam place/city/sheher/shahar/jagah/gaon/desh/gav animal/janwar/thing/cheez/phal/fruit/flower|stop_game/stop* letter/game -unscramble/sign/loss
party-games: antakshari/charades/dumsharas/dumb_sharas/pictionary|party/kitty $gm -poster/invitation/birthday_card|draw_and_guess/bollywood_game|film/movie/filmi naam/name/guess/ishara*/act/acting bina/without/bole/ishara*/silent/mime/$gm/guess -list/watch/ticket|draw/drawing guess/guessing game|relative/rishtedar/rishtedaar/family/parivaar/parivar/guest/mehman $gm -team/tree/quiz/budget/chit/paper/board/card/puzzle/number
raja-mantri: raja/king/chor mantri/minister/sipahi/police/chit -video/essay|king minister/thief/police
rangoli-maker: rangoli/kolam/muggulu/alpana -block
rangoli-blocks: block $gm/puzzle/jod*/mila*/blast -html/code/website|block_blast/blockudoku/tetris
score-sheet: rummy/card/patta/taash/uno/bridge score/points/likh*/hisab -alone/akela/akele/greeting/report/report_cards/class/student/credit/cricket|solitaire/playing_cards/taash/card score/marks/points/scorer/write/number -alone/akela/akele
snakes-ladders: snake*/saanp/saap/sanp ladder*/sidi/seedhi/sidhi/siri|saanp_seedhi/sanp_sidi
solitaire: solitaire/klondike/patience|taash/tash -computer/4/four/char/hukum/bid/dost*/friend|^online card^|patte game/play/khel* -score|taash/tash/card/patte/patta alone/akele/akela/one_person/single_player/1_player/myself|alone card/sheet/playing_cards
sudoku: sudoku/9x9|soduko/sudko/suduko/sudoko/soduku
pen-paper-games: tic_tac_toe/tictactoe/x_o/xo/noughts/dots_and_boxes/four_in_a_row/connect_4/bulls_and_cows/connect_four/zero_kata/zero_kaata/kata_zero|2/two/do player/khiladi game/khel* -carrom/ludo/chess/shatranj/snake/saanp/cricket/card/spy/quiz/poll|2_player/two_player/do_khiladi/2_log/do_log game/khel* -carrom/ludo/chess/shatranj/snake/cricket/card/quiz/team|^2 player^|^two player^
tile-pairs: mahjong/majong|tile match*/pair/same/jod*/$gm/ek_jaise/mila*/merge -floor/how_many/kitn*/bathroom/cost/room
truth-dare: truth dare|never_have_i_ever/most_likely_to
word-search: word_search/word_find/shabd_khoj/find_words|word/shabd hidden/chhupe/grid/find/search/khoj* -$mk/meaning/pdf/letters_from/count/my_own/jumble*/mean/secret/spy/next/with|chhupe/chupe/chhipe/chhupa*/hidden shabd/word|shabd/shabdo/words dhund*/khoj*/hidden game/khel/grid/puzzle/paheli
team-survival: $tm/group/together survival/decision/survivle/decide -tree/$fest|survival/survivle game/together|lost sea/desert/moon/jungle/island|desert/sea survival|jungle/desert/island/plane_crash/moon/stranded team/group/$gm|plane crash team/survive|island/desert/tapu/sea/moon stranded/lost/survive/survival/stuck/fas*/phans* -video/movie
find-the-spy: spy/undercover/imposter/impostor/jasoos/jasus/who_is_the_spy -camera/movie|different_word/another_word/alag_shabd/dusra_shabd/one_person_different|spy/jasoos/jaasoos/jasus game/party/khel/kaun/who/find -software/app/phone/camera/call
same-wave: wavelength/wave_length/same_wave|guess/pehchan*/bujh*/spot number/number_game team/my/mera/wave/between/clue $gm/number/team -phone/scam/random/caller/tambola|$tm guess number/marks|guess scale/slider/dial|mera/my/mere number guess/pehchan*/batao/dhundho/buj*/ohakh* -phone/mobile/roll/scam
secret-words: codename/code_name|secret/gupt word/shabd $gm/team/clue -spy
talk-and-fix: talk*/baat*/bol*/speak/manual/keep_talking/bomb machine/fix/explode*/defuse*/repair -washing/voice_note/learning|keep_talking|machine theek/thik/repair/fix $gm/bol*/baat/team/talk/do/two/voice|machine repair/fix voice/talk/speak/two/bolkar/voice_note|talk machine|machine repair -washing/learning/how
team-bingo: bingo -90/caller|bingo $tm/party/meeting/office/staff/employee/zoom/call
team-activities: ice_breaker/icebreaker/warm_up/warmup/energizer/energiser $tm/activity/activities/idea/new/meeting/employee/class/for|$tm/meeting/group activity/activities/fun_friday/masti/fun/enjoy* -quiz/bingo/poll/survival/game/building
team-race: team race/competition/fast/quick/contest/tez/jaldi/muqabla/speed game/quiz/round/contest/competition/race -relay/car/poster/certificate|team_race/quick_brain|$tm between fast/speed|team race|team/two_teams/do_team first/pehle/fastest/sabse_pehle answer/jawab/buzzer/question|buzzer $gm/quiz/round/team|!team pehle/first jawab/answer
due-date-calculator: pregnancy/pregnant/baby week/due/delivery/calculator/trimester/when/kab/how_far -injection/vaccin*/tika/teeka/sui/name/diet/yoga/food
spider-freecell: spider/makdi solitaire/card/taash/patience|freecell/free_cell -phone/tracker/mobile/number/battery/tower
tithi-panchang: tithi/panchang/ekadashi/purnima/amavasya/nakshatra today/aaj/kab/calendar/next/date/when/2027|full/new moon when/next/date/kab
morse-code: morse|text/name/word binary -decimal/number|dots dashes`;

/* what else people talk about when they mean a tool, for the search: "my recipe is in cups but I only have a scale" */
const ABOUT = `
number-to-words:amount cheque figure digit roman numeral million billion lakh crore zero tattoo
fraction-calculator:add subtract multiply divide simplify mixed improper numerator denominator decimal step plus minus order
photo-editor:turn straight bright mark draw edge
pdf-to-word:document change turn
ai-basics-quiz:marks beginner knowledge revise
ai-dictionary:confusing difficult buzzword look
ai-around-us:gadget home phone fridge fan smart sort difference
ai-ethics-dilemmas:unfair job blame
ai-project-cycle:goal stakeholder plan stage step school
chatbot-builder:customer question automatic assistant talk greet support jawab grahak
kmeans-clustering:divide sort automatic pattern segment alike
decision-tree-builder:no choose branch animal guess classify na janwar
image-pixels-filters:colour dot blur machine eye
confusion-matrix-lab:right wrong predict correct mistake percent sahi galat many
linear-regression-lab:predict straight trend future relation draw
neural-network-playground:brain layer learn train think dimag cell inside
next-word-predictor:suggest phone sentence complete typing shabd
prompt-builder:ask better answer instruction question write clear jawab puchu
recommendation-lab:suggest shop buy watch flipkart taste next feed kharid
qlearning-robot:punishment error goal walk mistake inaam
spam-classifier-lab:gmail inbox fake advert unwanted faltu
speech-lab:siri alexa understand hear machine speak accent sunta samajhta
teachable-machine:cat dog recognise picture object face example pehchan
tokenizer-lab:cut sentence split break count price input
sentiment-trainer:happy angry comment review customer feel bad positive negative opinion achha bura
attendance-register:kid name aaya upasthit
certificate-maker:diploma graduation race medal kindergarten jeet inaam puraskar
noise-meter:shout silence kid
fee-receipt-maker:paid month money proof bhara
class-timer:clock alarm ring period left bell
whiteboard:scribble big screen explain chalk
handwriting-practice-sheets:trace kid ugly pencil capital likhai sundar gandi
id-card-maker:volunteer employee lanyard
quiz-join:daalu
lesson-plan-maker:tomorrow goal activity teach chapter objective period week substitute
live-quiz:student play together question winner points khilana
marks-report-card:term parent subject final
name-picker:fair first turn winner lucky kid chit parchi
qr-code-maker:phone table sticker wedding
question-paper-maker:write half yearly science grade
quiz-maker:kid play general knowledge multiple choice khilana
report-card-remarks:nice weak quiet talkative
seating-chart-maker:bench friend room row arrange baith
timetable-maker:monday week
word-puzzle-maker:clue print hidden kid
mensuration-lab:tank box round floor space tanki bucket ball
equation-solver:unknown homework value
fraction-lab:half quarter third pizza slice part bigger share
graph-plotter:line axis
hcf-lcm-factors:common biggest smallest
worksheet-generator:sum grade homework second first sawal
math-practice:kid quick brain calculate
probability-lab:odds luck rolling twice win likely head
scientific-calculator:big sum decimal bracket
statistics-calculator:number spread middle marks
time-calculator:long finish film shift
trigonometry-lab:tower ladder right
unit-converter:tall long oven height fuel
vedic-maths:big head without calculator
acid-base-ph-lab:vinegar sour baking soda
equation-balancer:side equal both arrow
ray-optics-lab:magnifying glass big spectacle bend camera bigger
motion-graphs-lab:car slope fast journey
circuit-ohms-law:battery wire electric volt switch light
periodic-table:proton gold metal gas atom iron oxygen weight sodium
projectile-motion:far high stone arrow cannon jump kick
sound-waves-lab:note ear low high speaker whistle
flowchart-maker:stop box arrow diagram draw
logic-gates:output input switch true false
pathfinding-visualizer:map route robot google bhulbhulaiya
number-systems:zero
python-playground:program code run try install learn beginner small print
sorting-visualizer:order number arrange step watch compare
sql-playground:table select
turtle-coding:kid draw son daughter child shape learn picture
html-playground:tag practice learn
alphabet-explorer:kid toddler sound apple nursery child baby
daily-english-words:speak better sentence
indian-languages-phrasebook:visit talk bus stand hotel ask direction chennai rasta
krutidev-unicode:old convert readable
read-aloud:eye tired page listen blind speak ear
spelling-bee:spell daughter son school
indian-typing:laptop write computer
word-unscrambler:mix possible
ask-your-notes:chapter
word-counter:long tweet page
cgpa-percentage-calculator:pointer percent engineering convert
citation-maker:quote author publisher sandarbh
study-planner:left subject daily hours revise
flashcards:front question biology memorise
grade-calculator:midterm still percent worth
mind-map:think
omr-sheet-maker:circle fill student mcq
reasoning-practice:mock trick logic iq hint
typing-tutor:finger job learn look
face-blur:stranger post
fake-news-detective:sach jhooth
password-checker:guess account nobody remember
phishing-spotter:bank cheat
workplace-scam-drill:boss train email thagi karmachari
barcode-label-maker:scan shelf
cash-counter:drawer money bundle
gst-calculator:before include exclude
gst-invoice-maker:customer buyer gstin
image-to-text:written book
invoice-maker:client work shop small service
live-poll:hand phone choose result
notice-circular-maker:everyone board inform
letterhead-maker:stationery headed clinic brand
hr-letter-maker:join appoint
pdf-merge-split:several file order put
photo-date-stamp:site engineer map
quotation-maker:customer cost offer before
rent-receipt-maker:paid month
menu-card-maker:dish diner table
salary-tax-calculator:month deduct
salary-slip-maker:month
screen-recorder:game class teach save
pdf-sign-fill:lease email landlord dastakhat
stock-register:left many store product
timezone-meeting-planner:country hour night relative baat
udhaar-khata:borrow later money remind
upi-qr-standee:customer
visiting-card-maker:phone client
background-remover:behind person wall myself peeche
colour-palette-tool:shirt wall suit
contact-list-vcf:many spreadsheet together
festival-poster-maker:name rakhi gudi padwa
gif-maker:animate funny join several
image-compressor:too big upload small portal reject heavy
logo-maker:symbol company
photo-watermark:steal corner protect picture owner chori
social-post-resizer:cropped picture whole profile
sticker-meme-maker:joke friend laugh majedar
utm-link-builder:advertisement visitor came track facebook
video-cutter:part big send clip
whatsapp-business-kit:reply grahak
thumbnail-maker:front picture click
age-date-calculator:born old long janam retire
photo-enhancer:faded dark face
smart-summarizer:long short read quickly main
application-letter-writer:municipality road absence son request police station sarpanch
jigsaw-puzzle:picture family turn grandma
mp3-converter:car stereo sermon quiet convertor
audio-recorder-trimmer:silence recording part middle
cricket-scorer:wicket team street
crochet-helper:lose
document-scanner:camera letter khich
duty-roster:work next week turn bari
emergency-card:family phone accident doctor old parents
emi-savings-calculator:house borrow pay
form-photo-resizer:government portal
gold-silver-calculator:chain ring bangle haar necklace
byaj-calculator:borrow lend village moneylender gave udhaar mahajan
grocery-list:buy shop vegetable month home bring bazaar lana
guitar-chords:finger play put
habit-tracker:every gym walk month morning
health-calculators:fat thin food eat fit lose
holiday-planner:break office trip
invitation-card-maker:daughter son party guest friend
japa-counter:string chant
kitchen-measures:flour sugar butter
recipe-finder:left
land-area-converter:field big room house foot garden
biodata-maker:match
medicine-chart:father forget doctor morning night
vehicle-log:fill write
monthly-budget-planner:money finish save paycheck month end
monthly-hisab:milkman doodhwala
packing-list:suitcase forget
home-materials:gallon litre
passport-photo-sheet:visa white home
pdf-compress-convert:file big email upload small portal
percentage-calculator:total much score
photo-collage-maker:many birthday together memory
plant-care:forget leaf flower pot rose cactus ficus dry die
prayer-times:evening morning masjid
printable-calendar-maker:hang photo
online-notepad:scribble memo typing
pdf-to-excel:statement passbook row column rate
private-diary:feeling nobody read heart thought
period-calendar:month pregnant
qr-barcode-scanner:package written inside gallery product
renewal-reminder:bike forget remind pollution
resume-builder:application send experience first
size-finder:europe us buy fit
gift-draw:present whom buy
shagun-register:money cash relative much
shopping-calculator:cheap save final
signature-maker:scribble finger document
split-bill:ate dinner
swp-retirement-income:withdrawal withdraw last income retire pension
savings-growth:later grow rate child future
sur-taal-trainer:sing tune song voice raag singer
tailor-book:measure stitch length
tambola-housie:call family
text-to-handwriting:look written hand homework
text-tools:capital small letter difference
todo-list:remember pending finish
tournament-fixtures:play whom final group
voice-to-text:talk hands bolu
wedding-planner:cost hall food big expense sister brother track
weekly-menu:monday sunday decide week family
where-is-it:passport forget remember paper
work-hours:break week extra late
yoga-timer:breathe calm morning asana minute stress
ab-test-calculator:version email result button
chart-maker:number turn marks draw
data-cleaning-lab:wrong customer
csv-data-explorer:average understand chart big row column
csv-join-merge:add email id roll number common another match customer
json-csv-converter:readable file convert
pivot-table-maker:spreadsheet each
sampling-lab:people few whole
bangle-sort:ring stick stack same tube pour put
bee-garden:safe hidden square
brain-puzzles:block order think old people sharp
carrom:flick piece corner pocket coin
chess:horse against
chowka-bara:shell village dice
colouring-book:paint animal flower draw
flip-coin-roll-dice:luck
four-baskets:same kind connect
fruit-merge:touch same grow
hand-cricket:fist number
picture-logic:square clue fill drawing reveal grid
indian-board-games:village grandparents
kirana-shelves:same arrange
kite-tangle:rope knot cross untie
ludo:colour
memory-match:same remember
mithai-match:ladoo barfi row
name-place-animal-thing:column pen country object
party-games:movie speak friend house sing night
raja-mantri:guess
rangoli-maker:floor pattern colour
rangoli-blocks:shape row fill fit
score-sheet:player won
snakes-ladders:kid climb
solitaire:player
sudoku:square grid
pen-paper-games:cross circle line box
tile-pairs:identical remove click chinese
truth-dare:friend funny challenge spicy
word-search:letter box
team-survival:carry choose ship
find-the-spy:different person guess
same-wave:mind close
secret-words:hint several
talk-and-fix:see partner people
team-bingo:first people
team-activities:coworker colleague together joinees
team-race:buzz
vaccine-dates:doctor
due-date-calculator:born mother expecting ivf scan month
spider-freecell:alone suit deck pile cell
tithi-panchang:fast hindu lunar vrat festival
morse-code:dot dash secret signal beep sos translate letter message light`;
/* the same in Hinglish: added to every tool that has the first one */
const HINGLISH = 'water pani paani jal,tank tanki,round gol,market bazaar bajar bazar mandi,animal janwar janvar,prize inaam inam puraskar,win jeet jeetne jeeta jeetna,house makaan makan,wall deewar diwar,colour rang rangna,tree ped,plant paudha paudhe podhe ped,flower phool,milk doodh dudh,vegetable sabzi sabji,money paisa paise paisey rupaye,borrow udhar udhaar karz karza,credit udhar udhaar,interest byaj byaaj sood,weight vajan wajan,height lambai unchai kad,born janm janam paida,birthday janm janamdin janmdin,year saal sal,month mahina mahine,week hafta hafte,hour ghanta ghante,picture tasveer tasvir chitra,face chehra,hide chhupana chupana chhupa chupa,hidden chhupa chupa chhupi chupi,letter akshar chitthi,word shabd shabdon,sentence vaakya vakya,question sawal sawaal prashn,answer jawab jawaab uttar,write likh likhu likhun,read padhna padhne padh,study padhu padhun padhai padhna syllabus,language bhasha zubaan,speak bolun bolu bolna baat,listen sun suno sunna sunkar,voice aawaz awaaz awaz aavaz,song gana gaana gaane,sing gana gaana gaane riyaz,difference antar farak fark,right sahi,wrong galat,true sach sahi,false jhooth jhoot jhuth,fake nakli farzi farji jhootha,strong mazboot majboot,theft chori,steal chori chura churaye,key chaabi chabi,lost kho gum gumi,forget bhool bhul,remember yaad yad,medicine dawai dawa davai,pregnant garbh,yield fasal,field khet,land zameen jamin zamin,shop dukan dukaan,customer grahak,price daam bhav keemat kimat,expense kharcha kharche kharch,save bachat bachana bachane,salary tankhwah tankha pagar vetan,labour mazdoor majdoor,work kaam,holiday chhutti chutti,wedding shaadi shadi vivah,guest mehman mehmaan,relative rishtedar,brother bhai,friend dost doston dosto,kid bachcha bachche bachcho bacche baccho,teacher master masterji sir madam,old purana purani purane boodhe bujurg,clean saaf saf,big bada badi bade,half aadha adha,equal barabar,common same saman,lens chashma,ball gend,throw fek phek fenk,far door dur,fast tez tej jaldi,battery cell,bulb batti,acid tezab amla khatta,reaction abhikriya,machine mashin,brain dimag dimaag,group samuh,sort chhantna chantna lagana kram,order kram,path rasta raasta,shortest chhota sabse,floor farsh zameen,knot gaanth ganth uljhi,thief chor,police sipahi,king raja,queen rani,sweet mithai,shell kaudi kauri,kite patang,cooking khana pakana,recipe khana pakane sabzi,dinner khana,breakfast nashta,exam pariksha paper imtihan,result parinam natija,proof praman saboot,sign dastakhat dastkhat hastakshar,landlord makaan malik,rent kiraya kiraye,bangle chudi choodi,ring angoothi anguthi,blouse silai,stitch silai sil,doctor daktar,baby bachcha shishu,tax kar,electricity bijli,light batti bijli,fan pankha,blurry dhundhli dhundli dhundla,photo tasveer tasvir,video chalchitra,short chhota chota,long lamba lambi,list suchi soochi,buy kharid kharidna kharidne lana laana lane,pray prarthana dua,prayer namaz namaaz puja jaap,fast_food upvas roza,breath saans sans,quiet chup shant shaanti,noise shor,suggest sujhav salah,office daftar,employee karmchari karamchari,meeting baithak,team toli,game khel khelna khelne';

/* wishes nobody can fulfil here: said honestly instead of a card that only looks like it. Asked last, so a wish with a tool of its own wins */
const NONE = `
book/booking/reserve/order ticket/train/flight/hotel/bus/taxi/cab/movie/film/room/pizza/food/khana/biryani/burger/lunch -maker/design/form
play/sunao/suna_do/chalao/laga_do song/gaana/gana/gaane/gane/music/bhajan -guitar/keyboard
!teen_patti/3_patti/teenpatti/tin_patti/poker/holdem/blackjack/satta/casino/roulette/gambl*/jua/matka/andar_bahar -probability/chance/photo/invitation/name|!^bridge^|!magic card/taash trick|!rummy -score/scorer/score_sheet/point/mark/number/likh*/write/hisab/pad/keep|!taash/tash/patte/card_game/play_card money/paise/paisa/rupaye/cash/betting/bet|!uno/mendikot/court_piece/euchre/bhabhi/seep/judgement/kachuful/oh_hell/canasta/go_fish/patte_pe_patta card/taash/tash/online/$gm/play -score/scorer/point/likh*|!29/bridge card/taash/tash/online -score/point/likh*/call/word
weather/mausam/barish/temperature_today
horoscope/rashifal/rashiphal/kundli/kundali/zodiac/rashi
near me/nearby -$gm
best/top school/college/doctor/hospital/mobile/phone/laptop/bike/car/restaurant/bank in/under/near/for/to -chart/timer/size/loan
!download instagram/insta/youtube/facebook/reel/movie/music/song/gaana/gana/gaane/gane/bhajan/aadhaar/aadhar/adhar/app/game/status -qr/convert/no_download/call_break/ludo/chess/carrom
!ytmp3|mp3 player|^play mp3^|!mp3/audio/mp4 > to/into/ko/se > mp4/mov/mkv/avi/webm/video -mp4_to_mp3/$few/size|!video > from > mp3/song/audio|!avi/wma/amr mp3/mp4/file/format/convert*/audio/video|!youtube/yt/you_tube/spotify/instagram/insta/ig/facebook/fb/tiktok/saavn/jiosaavn/soundcloud/sound_cloud/netflix mp3/audio/song/gaana/gana/gaane/gane/music/sound/voice/awaaz -script/text/transcri*/subtitle*/channel/liye/for_my/for_youtube/for_instagram/for_a/suggest*/recommend*/why/kyu*/kyon/kyun/decide/choose/know/show/pata/dikha*/pasand/thumbnail/record/photo/size/cut/trim|!^youtube converter^|!^convert youtube video^|!youtube/yt video/link converter/convertor -to/size/text|!download mp3 -text/qr/convert*/to_mp3/se_mp3/record*/cutter/my/voice|!song/gaana/bhajan/aarti/chalisa/भजन/आरती/चालीसा mp3 -को/में/sirf/to/ko/ka/me/mein/in/as/from/convert*/cut/trim/my/ringtone|!link/url mp3/audio/song -qr/barcode/utm
!pan/pan_card/aadhaar/aadhar/adhar/ration_card/voter/voter_id/passport/driving_licence/driving_license/licence apply/status/download/correction/update/link/online/aavedan/renew -photo/size/kb/scan/pdf/letter/application_letter/remind*/expiry/watermark/hide/blur/mask/$ph
!loan/personal_loan apply/chahiye/turant/instant/urgent/dila*/milega -emi/calculator/application/letter/interest
bank balance/account check/open/khol* -letter/application
!facebook/instagram/gmail/insta/twitter/snapchat login/log_in/sign_in/account/follower/hack -phishing/fake/safe
!hack/hacking wifi/password/account/phone/whatsapp -protect/safe/prevent/bach*
!capital/president/population/currency/prime_minister of -states/quiz/flashcard/letter/raja/case -raja/letter
!job/naukri/vacancy chahiye/wanted/dila*/vacancy/near/apply/dhund*/khoj*/openings -resume/cv/letter/application/biodata/interview
!ladki/ladka/bride/groom/dulha/dulhan chahiye/wanted/find/dhund* -biodata/$ph/list
doctor/hospital appointment/booking/number/near -medicine/letter/visiting/card
bus/train/flight/metro timing/time/schedule/status/pnr/enquiry/kab
!live score/match/ipl/cricket/tv -scorer/scoring/scoreboard/quiz/poll/my/our/keep/likh*/apna/apne
washing_machine/fridge/mobile_screen/tv/laptop/cooler repair/fix/theek/kharab/service -game/bill
voice/awaaz/aawaz/awaz changer/change/badal* -text/language|$mk song/gaana/gana/music/beats -chord/background/ringtone/hata*/remove|add/put/laga*/daal*/replace music/song/gaana/gana/audio/sound video|phone/mobile storage/jagah/memory/space full/nahi/kam/bhar*/khatam/khali/low|interview question/tips/answer -$mk/flashcard/quiz
gaadi/gadi/vehicle/car number malik/maalik/owner|baby/bachch*/beti/beta name/naam idea/generator/suggest*/list/best/batao/meaning -card/sticker/picker/$gm/label
excel/xlsx/xls/csv > to/into/ko/se > csv/xlsx/xls/excel -json/pdf|!csv > to/into/ko > excel/xlsx -json|!xls > xlsx|!note/currency nakli/fake/counterfeit|heart rate/beat/attack|excel/ppt/powerpoint > to/into/ko/se/convert* > word -print*/$ph/scan|ppt/powerpoint > to/into/ko/se/convert* > pdf|excel learn/sikh*/seekh*/formula/shortcut/course/tutorial|!word/docx > to/into/ko/se > excel/ppt/powerpoint/jpg/jpeg/png|!doc/odt/txt > to > docx|!docx > to > txt/text|!merge/join/combine word/docx file/document/mail -pdf|!$ph border -$off/crop/cut/trim/collage
order/book/reserve table -$mk/multiplication/periodic/pivot/design/card/print/chart/letter|send/transfer/bhej* money/paise/paisa -letter/gift/qr/request/invoice
make friends|lose weight|earn money|paise kama*|!teach/learn/sikh* drive/driving/swim/swimming|sim/phone/mobile recharge|recharge phone/mobile/sim
buy/kharid* gold/car/bike/phone/mobile/laptop/house/online -calculator/price/emi/list/loan
!netflix/prime/hotstar free/account/password
lottery result/jeet*/number_today
open gallery/camera_app/settings/calculator_app/youtube/facebook/whatsapp
call mom/mummy/papa/dad/friend/bhai/didi/him/her -card/greeting
send message/sms/email/mail/money to/papa/mom/friend/bhai -letter/qr/link/bulk
gift idea -game/activity
!rubber/company/office/shop/dukan stamp/seal/mohar -pdf/paper/size/$ph/document|!date/time/timestamp/tarikh remove/hata*/mita*/erase/delete $ph/image
dog/cat/puppy food/price/training/trainer/breed
movie/film times/showtime/tonight/today/near -charades/game
!cancel my/a/the subscription/membership/order/ticket -letter/remind*/list/track
!write/do/finish my homework/essay/assignment/thesis for_me -letter/words/count
!good_morning/good_night/shubh_prabhat image/photo/wishes/status -make/maker/bana*/write/likh*
!invented/inventor/discovered who|!aavishkar/avishkar kisne/kaun|khoj kisne/kisney
!passport apply/application/aavedan/avedan/booking -photo/size/letter
upi/atm/bank pin change/forgot/reset/bhul* -safe/scam/letter/application
!bijli/light/electricity/power kab/cut/outage/gone/gayi -bill/meter/reading/unit*/letter/application/complaint/kharcha/save
pune/mumbai/delhi/kolkata/chennai/bengaluru/bangalore/hyderabad/jaipur/lucknow/indore/patna best/timing/school/bus/train/hotel/flight/near/rent/taxi/weather -time_zone/prayer/namaz/receipt
gas/lpg/cylinder booking/book/number
exchange_rate|!convert/conversion/change dollar/euro/usd/eur/gbp/aed to/into/in/rate -word
!translate/translator/translation french/spanish/german/chinese/japanese/arabic/russian/italian/korean/portuguese/dutch
news today/latest/live/aaj/world/headlines -fake/write/$mk/school
latest/today/live score
find/lost/dhundh*/kho_gaya my/mera phone/mobile -number/number_of/name
bus/train/metro timetable/time_table
open/check my email/inbox/mail/gmail -scam/safe/fake/phishing
tithi/panchang/choghadiya/muhurat/muhurta/rahu_kaal
!navratri/navaratri/dhanteras/lohri/नवरात्रि/नवरात्री/धनतेरस/लोहड़ी kab/when/date/tarikh/shuru/कब/तारीख -card/poster/wish*/greeting/photo/image/status/song/video/gold/offer/sale/holiday/leave/garba/speech/rangoli/मुबारक
christmas/easter/thank_you/get_well/greeting card $mk/print/send
flyer/pamphlet/leaflet/brochure $mk/print
dress/shirt/clothing/clothes/jeans/trouser/bra/hat/tire/tyre size -tailor/measure*/naap/photo/book
vin/chassis number/check/decoder|bill_of_lading|council/property/inheritance/road/capital_gains tax -receipt/remind*/letter/due
checkers/draughts/backgammon $gm|^checkers^|^backgammon^|^draughts^
rent/lease/house/sale/partnership/loan agreement/deed/contract -sign/pdf/fill/letter
song/gaane/gaana/gana/audio/mp3/music $jn -background/sing/practice
number/mobile/phone location/trace/locate -emergency
dream/sapna/sapne/khwab meaning/matlab/dekha/dekhna/dikha/aata/aana
kapde/kapda/kapdon/shoe_brand size -tailor/measure*/naap/photo/book
plagiarism|^news^
courier/parcel/package/order/delivery/amazon/flipkart/speed_post kab/track*/where/when/kaha/kahan/status/aayega/aayegi/pahuch* -calculator/letter/label/list/receipt/due/challan/note/bill/form/customer/stock
stock/share price/tips/market -my/shop/register/calculator/dukan
tax/itr return/filing/file/refund/bharna/bharni/bharne
ifsc|chatgpt/gemini/claude/copilot login/log_in/open/download/khol*|find/search/looking_for/dhund* job|who won/wins/is_winning|ai $ph/art/video $mk -train/background|social_security|visa apply/application/form -letter/photo/size|!pdf > ppt/powerpoint/slide|!dollar/usd > in/to > rupee -word
pint/quart ml/litre/liter/cup/ounce/gallon/convert|stone kg/kilo/kilograms/pound/lb/lbs -kidney/gall|paystub/pay_stub|meal plan*/prep* -chart/letter/buy
blood_pressure/bp/sugar/glucose chart/log/tracker/track/record/note/diary -medicine/dawai/recipe
irctc|login/log_in/signin -no/without/page/attendance/safe/scam|football/soccer/nba/nfl/premier_league score/result/live -$mk/tournament/sheet/keep/table/points/league|^parking^|route/journey/driving planner/directions/map|purchase_order -invoice/gst|german/french/spanish/italian/portuguese/arabic/chinese/japanese/russian/swahili > to/into > english
!birth/death/marriage/caste/income/domicile/janm/janam/aay/आय/jati/jaati/जाती/niwas/nivas > certificate/praman/pramaan -$mk/sample/format/school/letter/application/date/tithi
rent/hire car/bike/van/truck/scooter -receipt/agreement/calculator/loan/split/letter/log|^dating tips^|dating/relationship/beauty/makeup tips/advice` + (SITE ? '\n!when/date/dates diwali/deepavali/holi/navratri/chinese_new_year/lunar_new_year -card/cards/poster/invitation/photo/picture/game/games/party' : '');        /* abroad no festival of ours has its date here: say so */

/* LOANS: "as it sounds: the English word". Compared without the vowel a and without hard and soft t and d (bones, sound.js); Tamil writes k and g, t and d, p and b with one letter */
const LOANS = 'masin:machine mesin:machine larning:learning lerning:learning piksel:pixel piksal:pixel best:best fit:fit lain:line rinforsment:reinforcement tokanaijar:tokenizer tokanaisar:tokenizer tokanayjhar:tokenizer ' +
  'sain:sin piec:ph piech:ph kemikal:chemical kemikyal:chemical ikuesan:equation ikvesan:equation byalens:balance belans:balance belens:balance balans:balance truth:truth tebal:table tebil:table tebul:table ' +
  'probebiliti:probability probabiliti:probability probebilti:probability lyab:lab leb:lab lab:lab projektail:projectile prajektail:projectile mosan:motion esjipie:sgpa elsiem:lcm echsief:hcf echtiemel:html emsikyu:mcq emsikiu:mcq ' +
  'mainsvipar:minesweeper mainsuipar:minesweeper nonogram:nonogram nonogiram:nonogram nanogram:nonogram mahjang:mahjong mahjong:mahjong kodnems:codenames kodnemj:codenames kodneins:codenames kodnem:codename sarvaival:survival sarbhaibhal:survival sarvhayvhal:survival ' +
  'sem:same vev:wave vevh:wave oyebh:wave bingo:bingo duplikat:duplicate duplikeT:duplicate jesan:json jeson:json siesvi:csv siesvhi:csv siesbhi:csv test:test tests:test krasvard:crossword krosvard:crossword ' +
  'kanfyujan:confusion kanfiujan:confusion metriks:matrix presijan:precision rikol:recall sentiment:sentiment analisis:analysis anelisis:analysis frikvensi:frequency sabskripsan:subscription asainment:assignment yasainment:assignment kalaring:colouring buk:book ' +
  'blok:block blak:block paket:packet pakat:packet pyaket:packet peket:packet pipief:ppf esi:ac yunit:unit iunit:unit kebi:kb fising:phishing projekt:project prajekt:project saikal:cycle sampling:sampling syampling:sampling sarting:sort sart:sort babal:bubble ' +
  'miting:meeting res:race klastaring:clustering min:mean midian:median midyan:median mod:mode spich:speech sev:save bord:board shelf:shelf insurens:insurance laptap:laptop lyaptap:laptop maus:mouse algaridam:algorithm algaritham:algorithm kilo:kilo paund:pound farmetar:formatter farmyatar:formatter farmatar:formatter aktiviti:activity ' +
  'voltej:voltage karant:current karent:current rejistens:resistance resistens:resistance modal:model lektyar:lecture lekchar:lecture trening:training varjan:version varshan:version kaitegari:category pulis:police bordar:border stamp:stamp lotari:lottery homvark:homework intarvyu:interview kolej:college lens:lens sampal:sample farmula:formula formula:formula traiangal:triangle sarkal:circle silindar:cylinder staf:staff kaimara:camera kemera:camera kyamera:camera kyamara:camera lokesan:location refarens:reference refarans:reference rfarans:reference rijaning:reasoning rijhaning:reasoning risaning:reasoning risanin:reasoning rijang:reasoning maik:microphone maikrofon:microphone spikar:speaker jipies:gps sirij:series sirijh:series siris:series thisis:thesis tisis:thesis aptitiud:aptitude aptityud:aptitude eptitiud:aptitude eptityud:aptitude yaptitiud:aptitude aptitude:aptitude hedfon:headphone stemp:stamp styamp:stamp saitesan:citation syatesan:citation bibliografi:bibliography bibliokirafi:bibliography rityar:retire rityarment:retirement arenjment:arrangement yarenjment:arrangement arenchment:arrangement siting:seating vebkem:webcam vebkyam:webcam oyebkyam:webcam filtar:filter tikat:ticket tiket:ticket silebas:syllabus rivijan:revision chailenj:challenge riport:report risalt:result templet:template klaint:client ofis:office bajet:budget shoping:shopping shaping:shopping resipi:recipe kibord:keyboard vebsait:website obhebsait:website program:program betari:battery petrol:petrol dijal:diesel evarej:average averej:average maileg:mileage mailej:mileage sarvis:service laisens:license stikar:sticker stetas:status banar:banner benar:banner thambnel:thumbnail chainal:channel eksel:excel autput:output saiens:science invois:invoice invais:invoice kotesan:quotation lebal:label barkod:barcode skainar:scanner poster:poster postar:poster kelendar:calendar kaundaun:countdown rimaindar:reminder dairi:diary intrest:interest selari:salary diskaunt:discount kastamar:customer imel:email mesej:message masej:message fesbuk:facebook skorar:scorer tornament:tournament kolaj:collage frem:frame kompres:compress risaiz:resize baikgraund:background kalori:calorie daktar:doctor dokter:doctor vaksin:vaccine vaikshin:vaccine ekasarsaij:exercise sartifiket:certificate sartifikat:certificate atendans:attendance atendens:attendance pirijad:period piriyad:period sarkular:circular pazal:puzzle fraksan:fraction parsent:percent persent:percent rivard:reward nyural:neural netvark:network spem:spam prompt:prompt chaitbot:chatbot aimbulens:ambulance emarjensi:emergency log:log kailkuletar:calculator kalkuletar:calculator yutiem:utm mcq:mcq';

/* PARTS: a tool that opens at the part that was asked for: "tool#part: ways" (the parts a tool knows: EDU.part in its app.js). Only the link of the card changes.
   The first line that fits counts. This is also why no answer leads to the short pages in quick/: the tool opens at the same place and does more */
const PARTS = `
call-break#hearts: heart -call_break/callbreak/spade
call-break#spades: spade -call_break/callbreak/heart
photo-editor#text: write/likh*/text -highlight*
photo-editor#write: arrow/teer/tir/highlight*/draw/cover/hide/chhup*/chup*/black_out/annotat*
photo-editor#split: split/splitter/divide/part/hiss*/baant*/baat*/grid
photo-editor#circle: circle/round/gol/circular/oval -arrow/highlight*/mark
photo-editor#rotate: rotate/ghum*/sideways/straighten/seedh*/tirch*/tedh*/ulti/ulta/upright/flip/mirror
photo-editor#light: bright*/roshni/ujala/chamk*/warm*/contrast/black
fraction-calculator#practice: worksheet/practice/sawal
fraction-calculator#decimal: decimal/dashaml* > fraction/bhinn*
fraction-calculator#simplify: simpl*/lowest/reduce/saral
fraction-calculator#order: order/kram/ascending/descending/bigger/bada
number-to-words#chart: roman chart/table/list
number-to-words#roman: roman
number-to-words#million: million/billion/trillion
hcf-lcm-factors#ratio: ratio/proportion/anupat/अनुपात/गुणोत्तर
hcf-lcm-factors#factors: factor/prime/gunankhand -hcf/lcm/gcf/gcd/common/highest/greatest
image-compressor#heic: heic/heif
emi-savings-calculator#sip: sip/एसआईपी/एसआयपी -vs/or/ya/better/fd/rd/ppf/emi/loan
emi-savings-calculator#fd: fd/fixed_deposit/एफडी -vs/or/ya/better/sip/rd/ppf/emi/loan
emi-savings-calculator#ppf: ppf/पीपीएफ -vs/or/ya/better/sip/rd/fd/emi/loan
emi-savings-calculator#emi: emi/loan/mortgage/karz/ईएमआई/लोन -sip/fd/ppf/rd
pdf-compress-convert#id-card: aadhaar/aadhar/adhar/pan/id/licence/license/voter side/front/back/both/dono/ek/one
pdf-compress-convert#unlock: unlock/password
pdf-compress-convert#jpg-to-pdf: jpg/jpeg/png/photo/image/picture/pic > pdf
pdf-compress-convert#pdf-to-jpg: pdf > jpg/jpeg/png/photo/image/picture/pic
pdf-compress-convert#compress: pdf compress/reduce/small/smaller/kb/mb/size/chhota/kam
time-calculator#add: add/sum/total/jod*/plus
time-calculator#decimal: decimal
time-calculator#between: between/beech/from/till/until/tak/difference/antar
class-timer#stopwatch: stopwatch/stop_watch/स्टॉपवॉच
class-timer#pomodoro: pomodoro
class-timer#countdown: countdown/काउंटडाउन
age-date-calculator#notice: notice/notice_period
age-date-calculator#countdown: left/until/countdown/baki/baaki/bache
age-date-calculator#difference: between/difference/antar/beech
age-date-calculator#add: from_today/from_now/after/later/baad/add/subtract/plus/retire/retiring/retirement
age-date-calculator#age: age/old/umar/umr/born/birth/janam
name-picker#yesno: yes no|haan na
name-picker#food: food/eat/dinner/lunch/khana/khaye
name-picker#groups: group/team
name-picker#mine: wheel/spinner/spin
flip-coin-roll-dice#yes: yes no|haan na
flip-coin-roll-dice#dice: dice/die/pasa/paasa/d20/ludo
flip-coin-roll-dice#coin: coin/toss/sikka/heads/tails
flip-coin-roll-dice#number: number/random` + (SITE ? '\nsplit-bill#tip: tip\nsplit-bill#group: group/trip/flatmate/roommate/housemate' : '');

/* ---------- the code ---------- */
const apartNum = s => s.replace(/(\d)(?=[a-z%])/g, '$1 '), line = q => ' ' + apartNum(words(q).map(stem).join(' ')) + ' ';
/* one word of a way -> pieces of text to look for in the question (" word " or " beginning"), the longest first */
function token(t) {
  return t.split('/').flatMap(a => (a[0] === '$' ? token(WITH[a.slice(1)]) : [' ' + (/\*$/.test(a) ? a.slice(0, -1).replace(/_/g, ' ') : a.split('_').map(w => apartNum(stem(w))).join(' ') + ' ')]));
}
let list = null, no = null;
function way(w, slug) {
  w = w.trim(); const first = w[0] === '!'; if (first) w = w.slice(1); if (w[0] === '^') return { slug, first, whole: line(w) };
  const yes = [], not = [], order = w.includes(' > '); w.split(/\s+/).forEach(t => { if (t === '>') return; if (t[0] === '-') not.push(...token(t.slice(1))); else yes.push({ soft: t[0] === '$' && t !== '$lang' && t !== '$fest', any: token(t).sort((a, b) => b.length - a.length) }); }); return { slug, first, order, yes, no: not };
}
function read() {
  no = NONE.trim().split(/[\n|]+/).map(w => way(w)); list = (SITE && SITE.ways ? WAYS + SITE.ways : WAYS).trim().split('\n').flatMap(l => { const i = l.indexOf(':'); return l.slice(i + 1).split('|').map(w => way(w, l.slice(0, i).trim())); });
}
/* how well a way fits: every word of it has its own word in the question */
function fits(w, T) {
  if (w.whole) return T === w.whole ? 30 : 0; if (w.no.some(x => T.includes(x))) return 0; let sc = 0, last = -1; const at = [];
  for (const t of w.yes) {
    let len = 0; for (const x of t.any) { let p = T.indexOf(x, w.order ? last + 1 : 0); while (p >= 0 && at.includes(p)) p = T.indexOf(x, p + 1); if (p >= 0) { at.push(p); last = p; len = x.length; break; } }
    if (!len) return 0; sc += t.soft ? 3 : 4 + Math.min(len, 12);
  }
  return sc;
}
/* the wishes in a question: [{ slug, sc }], the best first. A long paragraph is not a wish */
function wish(q, has, first) {
  if (!list) read(); const T = line(q), out = new Map(); if (T.length > 140) return [];
  for (const w of list) if ((!first || w.first) && has(w.slug)) { const sc = fits(w, T); if (sc > (out.get(w.slug) || 0)) out.set(w.slug, sc); }
  return [...out].map(([slug, sc]) => ({ slug, sc })).sort((a, b) => b.sc - a.sc);
}
/* the part of a tool a question is about, or ''. qs: the question as it was typed and in known words */
let parts = null; const part = (slug, ...qs) => { if (!parts) parts = PARTS.trim().split('\n').flatMap(l => { const i = l.indexOf(':'); return l.slice(i + 1).split('|').map(w => way(w, l.slice(0, i))); }); const p = parts.find(w => w.slug.startsWith(slug + '#') && qs.some(q => fits(w, line(fold(q))))); return p ? p.slug.split('#')[1] : ''; };
/* tickets, songs, the weather: nothing here for that */
function none(q, first) { if (!no) read(); const T = line(q); return T.length <= 140 && no.some(w => (!first || w.first) && fits(w, T)); }
/* English words by their sound */
const hard = b => b.replace(/g/g, 'k').replace(/G/g, 'K').replace(/[dWY]/g, 't').replace(/[bBf]/g, 'p').replace(/[jcCJ]/g, 's'); let soft = null, tamil = null, own = null;
/* a word the ways use is not a mistake: it comes back as it is */
const mine = () => { if (!own) { own = new Set(); (Object.values(WITH).join(' ') + WAYS + (SITE && SITE.ways || '') + NONE).replace(/[a-z][a-z_]+\*?/g, x => { x[x.length - 1] === '*' ? own.add(x) : x.split('_').forEach(w => own.add(stem(w))); return x; }); } return own; };
const ours = t => { mine(); return own.has(stem(t)) || [4, 5, 6, 7].some(n => t.length - n <= (SITE ? 1 : 9) && own.has(t.slice(0, n) + '*')); };
function loan(t, bases) {
  if (/^[a-z0-9]/.test(t)) return ours(t) ? t : null; if (!soft) { soft = new Map(); tamil = new Map(); LOANS.split(' ').forEach(p => { const [a, w] = p.split(':'), b = bones(a), to = w.replace(/_/g, ' '); soft.set(b, to); tamil.set(hard(b), to); }); }
  const T = /[\u0b80-\u0bff]/.test(t), end = n => t + String.fromCharCode((t.charCodeAt(0) & 0xff80) + n), also = /[\u0900-\u0d7f]/.test(t) && (t.charCodeAt(t.length - 1) & 0x7f) === 2 ? [end(0x17), end(0x2e).slice(0, -2) + end(0x2e).slice(-1)] : T && /ங்$/.test(t) ? [end(0x15)] : [];      /* what a dot at the end stands for: -ing, -m */
  for (const x of bases.concat(also)) { const b = bones(x.replace(/റ്റ/g, 'ട').replace(/ന്റ/g, 'ന്ട')), w = T ? tamil.get(hard(b)) : soft.get(b); if (w && b.length > (T ? 3 : 2)) return w; } return null;
}
/* everything a tool is about: the words of its ways and of ABOUT */
let by = null; const about = (slug, own) => { if (!by) { by = new Map(); (ABOUT + WAYS + (SITE && SITE.ways || '')).split('\n').forEach(l => { const i = l.indexOf(':'), k = l.slice(0, i); if (i > 0) by.set(k, (by.get(k) || []).concat(l.slice(i + 1).replace(/ -\S+|\$\w+/g, '').split(/[ /|!^$>]+/).filter(w => /^[a-z]{2,}$/.test(w)))); }); } const w = by.get(slug) || [], all = new Set(w.concat(own)); return SITE ? w : w.concat(HINGLISH.split(',').flatMap(l => { const [en, ...hi] = l.split(' '); return all.has(en) ? hi : []; })); };
export const ways = { about, back: BACK, wish, part, none, loan, words: () => [...mine()].filter(w => w.length > 3 && w[w.length - 1] !== '*'), prayer: PRAYER, rule: (s, has) => LEAD.find(([slug, yes, no]) => has(slug) && yes.test(s) && !(no && no.test(s))) || [] };
