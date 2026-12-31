/* Amounts in words, 12 languages. Written by tools/number_words.js from tools/number-words/: change a word there, never here.
 *   BCM_WORDS.say(n, lang)         words for a whole number 0 .. 99,99,99,99,999 (999 crore)
 *   BCM_WORDS.before(words, lang)  the same words in front of a noun
 *   BCM_WORDS.day(d, lang), BCM_WORDS.year(y, lang)   the day and the year of a date in words
 * The sentence around the amount comes from the tool's own texts, so every language puts the currency where it belongs. */
(function (root) {
  'use strict';

  function list(s) { return s.split(' '); }

  /* ---------------- English ---------------- */
  var EN1 = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen',
    'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  var EN10 = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  function en99(n) { return n < 20 ? EN1[n] : EN10[Math.floor(n / 10)] + (n % 10 ? ' ' + EN1[n % 10] : ''); }

  /* ---------------- 0-99 tables (index = number) ---------------- */
  var N = {
    hi: list('शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस ' +
      'इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस ' +
      'इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ ' +
      'इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी अस्सी ' +
      'इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानबे बानबे तिरानबे चौरानबे पंचानबे छियानबे सत्तानबे अट्ठानबे निन्यानबे'),
    ur: list('صفر ایک دو تین چار پانچ چھ سات آٹھ نو دس گیارہ بارہ تیرہ چودہ پندرہ سولہ سترہ اٹھارہ انیس بیس ' +
      'اکیس بائیس تئیس چوبیس پچیس چھبیس ستائیس اٹھائیس انتیس تیس اکتیس بتیس تینتیس چونتیس پینتیس چھتیس سینتیس اڑتیس انتالیس چالیس ' +
      'اکتالیس بیالیس تینتالیس چوالیس پینتالیس چھیالیس سینتالیس اڑتالیس انچاس پچاس اکیاون باون ترپن چون پچپن چھپن ستاون اٹھاون انسٹھ ساٹھ ' +
      'اکسٹھ باسٹھ ترسٹھ چونسٹھ پینسٹھ چھیاسٹھ سڑسٹھ اڑسٹھ انہتر ستر اکہتر بہتر تہتر چوہتر پچہتر چھہتر ستتر اٹھہتر اناسی اسی ' +
      'اکیاسی بیاسی تراسی چوراسی پچاسی چھیاسی ستاسی اٹھاسی نواسی نوے اکانوے بانوے ترانوے چورانوے پچانوے چھیانوے ستانوے اٹھانوے ننانوے'),
    mr: list('शून्य एक दोन तीन चार पाच सहा सात आठ नऊ दहा अकरा बारा तेरा चौदा पंधरा सोळा सतरा अठरा एकोणीस वीस ' +
      'एकवीस बावीस तेवीस चोवीस पंचवीस सव्वीस सत्तावीस अठ्ठावीस एकोणतीस तीस एकतीस बत्तीस तेहतीस चौतीस पस्तीस छत्तीस सदतीस अडतीस एकोणचाळीस चाळीस ' +
      'एक्केचाळीस बेचाळीस त्रेचाळीस चव्वेचाळीस पंचेचाळीस सेहेचाळीस सत्तेचाळीस अठ्ठेचाळीस एकोणपन्नास पन्नास एक्कावन्न बावन्न त्रेपन्न चोपन्न पंचावन्न छप्पन्न सत्तावन्न अठ्ठावन्न एकोणसाठ साठ ' +
      'एकसष्ट बासष्ट त्रेसष्ट चौसष्ट पासष्ट सहासष्ट सदुसष्ट अडुसष्ट एकोणसत्तर सत्तर एक्काहत्तर बाहत्तर त्र्याहत्तर चौऱ्याहत्तर पंच्याहत्तर शहात्तर सत्त्याहत्तर अठ्ठ्याहत्तर एकोणऐंशी ऐंशी ' +
      'एक्क्याऐंशी ब्याऐंशी त्र्याऐंशी चौऱ्याऐंशी पंच्याऐंशी शहाऐंशी सत्त्याऐंशी अठ्ठ्याऐंशी एकोणनव्वद नव्वद एक्क्याण्णव ब्याण्णव त्र्याण्णव चौऱ्याण्णव पंच्याण्णव शहाण्णव सत्त्याण्णव अठ्ठ्याण्णव नव्व्याण्णव'),
    gu: list('શૂન્ય એક બે ત્રણ ચાર પાંચ છ સાત આઠ નવ દસ અગિયાર બાર તેર ચૌદ પંદર સોળ સત્તર અઢાર ઓગણીસ વીસ ' +
      'એકવીસ બાવીસ ત્રેવીસ ચોવીસ પચ્ચીસ છવ્વીસ સત્તાવીસ અઠ્ઠાવીસ ઓગણત્રીસ ત્રીસ એકત્રીસ બત્રીસ તેત્રીસ ચોત્રીસ પાંત્રીસ છત્રીસ સાડત્રીસ આડત્રીસ ઓગણચાલીસ ચાલીસ ' +
      'એકતાલીસ બેતાલીસ તેતાલીસ ચુંમાલીસ પિસ્તાલીસ છેતાલીસ સુડતાલીસ અડતાલીસ ઓગણપચાસ પચાસ એકાવન બાવન ત્રેપન ચોપન પંચાવન છપ્પન સત્તાવન અઠ્ઠાવન ઓગણસાઠ સાઠ ' +
      'એકસઠ બાસઠ ત્રેસઠ ચોસઠ પાંસઠ છાસઠ સડસઠ અડસઠ ઓગણોસિત્તેર સિત્તેર એકોતેર બોતેર તોતેર ચુમોતેર પંચોતેર છોતેર સિત્યોતેર ઇઠ્યોતેર ઓગણાએંસી એંસી ' +
      'એક્યાસી બ્યાસી ત્યાસી ચોર્યાસી પંચ્યાસી છ્યાસી સિત્યાસી ઇઠ્યાસી નેવ્યાસી નેવું એકાણું બાણું ત્રાણું ચોરાણું પંચાણું છન્નું સત્તાણું અઠ્ઠાણું નવ્વાણું'),
    pa: list('ਸਿਫ਼ਰ ਇੱਕ ਦੋ ਤਿੰਨ ਚਾਰ ਪੰਜ ਛੇ ਸੱਤ ਅੱਠ ਨੌਂ ਦਸ ਗਿਆਰਾਂ ਬਾਰਾਂ ਤੇਰਾਂ ਚੌਦਾਂ ਪੰਦਰਾਂ ਸੋਲਾਂ ਸਤਾਰਾਂ ਅਠਾਰਾਂ ਉੱਨੀ ਵੀਹ ' +
      'ਇੱਕੀ ਬਾਈ ਤੇਈ ਚੌਵੀ ਪੱਚੀ ਛੱਬੀ ਸਤਾਈ ਅਠਾਈ ਉਨੱਤੀ ਤੀਹ ਇਕੱਤੀ ਬੱਤੀ ਤੇਤੀ ਚੌਂਤੀ ਪੈਂਤੀ ਛੱਤੀ ਸੈਂਤੀ ਅਠੱਤੀ ਉਨਤਾਲੀ ਚਾਲੀ ' +
      'ਇਕਤਾਲੀ ਬਿਆਲੀ ਤਿਰਤਾਲੀ ਚੁਤਾਲੀ ਪੰਤਾਲੀ ਛਿਆਲੀ ਸੰਤਾਲੀ ਅਠਤਾਲੀ ਉਨੰਜਾ ਪੰਜਾਹ ਇਕਵੰਜਾ ਬਵੰਜਾ ਤਰਵੰਜਾ ਚਰਵੰਜਾ ਪਚਵੰਜਾ ਛਪੰਜਾ ਸਤਵੰਜਾ ਅਠਵੰਜਾ ਉਨਾਹਠ ਸੱਠ ' +
      'ਇਕਾਹਠ ਬਾਹਠ ਤਰੇਹਠ ਚੌਂਹਠ ਪੈਂਹਠ ਛਿਆਹਠ ਸਤਾਹਠ ਅਠਾਹਠ ਉਨੱਤਰ ਸੱਤਰ ਇਕਹੱਤਰ ਬਹੱਤਰ ਤਿਹੱਤਰ ਚੌਹੱਤਰ ਪਚੱਤਰ ਛਿਹੱਤਰ ਸਤੱਤਰ ਅਠੱਤਰ ਉਨਾਸੀ ਅੱਸੀ ' +
      'ਇਕਾਸੀ ਬਿਆਸੀ ਤਿਰਾਸੀ ਚੁਰਾਸੀ ਪਚਾਸੀ ਛਿਆਸੀ ਸਤਾਸੀ ਅਠਾਸੀ ਉਨਾਨਵੇਂ ਨੱਬੇ ਇਕਾਨਵੇਂ ਬਾਨਵੇਂ ਤਿਰਾਨਵੇਂ ਚੁਰਾਨਵੇਂ ਪਚਾਨਵੇਂ ਛਿਆਨਵੇਂ ਸਤਾਨਵੇਂ ਅਠਾਨਵੇਂ ਨੜਿੰਨਵੇਂ'),
    bn: list('শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চোদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ কুড়ি ' +
      'একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আঠাশ ঊনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ ঊনচল্লিশ চল্লিশ ' +
      'একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ ছেচল্লিশ সাতচল্লিশ আটচল্লিশ ঊনপঞ্চাশ পঞ্চাশ একান্ন বাহান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন আটান্ন ঊনষাট ষাট ' +
      'একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি ঊনসত্তর সত্তর একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর ঊনআশি আশি ' +
      'একাশি বিরাশি তিরাশি চুরাশি পঁচাশি ছিয়াশি সাতাশি অষ্টআশি ঊননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই'),
    or: list('ଶୂନ୍ୟ ଏକ ଦୁଇ ତିନି ଚାରି ପାଞ୍ଚ ଛଅ ସାତ ଆଠ ନଅ ଦଶ ଏଗାର ବାର ତେର ଚଉଦ ପନ୍ଦର ଷୋହଳ ସତର ଅଠର ଉଣେଇଶି କୋଡ଼ିଏ ' +
      'ଏକୋଇଶି ବାଇଶି ତେଇଶି ଚବିଶି ପଚିଶି ଛବିଶି ସତେଇଶି ଅଠେଇଶି ଅଣତିରିଶି ତିରିଶି ଏକତିରିଶି ବତିଶି ତେତିଶି ଚଉତିରିଶି ପଞ୍ଚତିରିଶି ଛତିଶି ସଇଁତିରିଶି ଅଠତିରିଶି ଅଣଚାଳିଶି ଚାଳିଶି ' +
      'ଏକଚାଳିଶି ବୟାଳିଶି ତେୟାଳିଶି ଚଉରାଳିଶି ପଞ୍ଚଚାଳିଶି ଛୟାଳିଶି ସତଚାଳିଶି ଅଠଚାଳିଶି ଅଣଚାଶ ପଚାଶ ଏକାବନ ବାଉନ ତେପନ ଚଉବନ ପଞ୍ଚାବନ ଛପନ ସତାବନ ଅଠାବନ ଅଣଷଠି ଷାଠିଏ ' +
      'ଏକଷଠି ବାଷଠି ତେଷଠି ଚଉଷଠି ପଞ୍ଚଷଠି ଛଅଷଠି ସତଷଠି ଅଠଷଠି ଅଣସ୍ତରୀ ସତୂରୀ ଏକସ୍ତରୀ ବାସ୍ତରୀ ତେସ୍ତରୀ ଚଉସ୍ତରୀ ପଞ୍ଚସ୍ତରୀ ଛଅସ୍ତରୀ ସତସ୍ତରୀ ଅଠସ୍ତରୀ ଅଣାଅଶୀ ଅଶୀ ' +
      'ଏକାଅଶୀ ବୟାଅଶୀ ତେୟାଅଶୀ ଚଉରାଅଶୀ ପଞ୍ଚାଅଶୀ ଛୟାଅଶୀ ସତାଅଶୀ ଅଠାଅଶୀ ଅଣାନବେ ନବେ ଏକାନବେ ବୟାନବେ ତେୟାନବେ ଚଉରାନବେ ପଞ୍ଚାନବେ ଛୟାନବେ ସତାନବେ ଅଠାନବେ ଅନେଶତ')
  };

  /* Dravidian 0-99 are built from units + tens with each language's joining (sandhi) rules. */
  function build(units, teens, tens, join) {
    var a = units.slice(0, 11).concat(teens);          // 0..19
    for (var t = 2; t <= 9; t++) {
      a[t * 10] = tens[t];
      for (var u = 1; u <= 9; u++) a[t * 10 + u] = join(tens[t], units[u], t);
    }
    return a;
  }
  /* Tamil: tens take the "-த்து" joining form; before a vowel the final ு drops and the vowel sign joins */
  var TA_V = { 'அ': '', 'ஆ': 'ா', 'இ': 'ி', 'ஈ': 'ீ', 'உ': 'ு', 'ஊ': 'ூ', 'எ': 'ெ', 'ஏ': 'ே', 'ஐ': 'ை', 'ஒ': 'ொ', 'ஓ': 'ோ' };
  var TA_TENS_J = ['', '', 'இருபத்து', 'முப்பத்து', 'நாற்பத்து', 'ஐம்பத்து', 'அறுபத்து', 'எழுபத்து', 'எண்பத்து', 'தொண்ணூற்று'];
  N.ta = build(
    list('பூஜ்ஜியம் ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பத்து'),
    list('பதினொன்று பன்னிரண்டு பதின்மூன்று பதினான்கு பதினைந்து பதினாறு பதினேழு பதினெட்டு பத்தொன்பது'),
    ['', '', 'இருபது', 'முப்பது', 'நாற்பது', 'ஐம்பது', 'அறுபது', 'எழுபது', 'எண்பது', 'தொண்ணூறு'],
    function (ten, unit, t) {
      var j = TA_TENS_J[t], v = TA_V[unit.charAt(0)];
      return v !== undefined ? j.slice(0, -1) + v + unit.slice(1) : j + unit;
    });
  /* Kannada: same idea, tens lose the final ು before the unit (ಇಪ್ಪತ್ತ + ಮೂರು, ಇಪ್ಪತ್ತ + ೊಂದು) */
  var KN_V = { 'ಅ': '', 'ಆ': 'ಾ', 'ಇ': 'ಿ', 'ಈ': 'ೀ', 'ಉ': 'ು', 'ಊ': 'ೂ', 'ಎ': 'ೆ', 'ಏ': 'ೇ', 'ಐ': 'ೈ', 'ಒ': 'ೊ', 'ಓ': 'ೋ' };
  N.kn = build(
    list('ಸೊನ್ನೆ ಒಂದು ಎರಡು ಮೂರು ನಾಲ್ಕು ಐದು ಆರು ಏಳು ಎಂಟು ಒಂಬತ್ತು ಹತ್ತು'),
    list('ಹನ್ನೊಂದು ಹನ್ನೆರಡು ಹದಿಮೂರು ಹದಿನಾಲ್ಕು ಹದಿನೈದು ಹದಿನಾರು ಹದಿನೇಳು ಹದಿನೆಂಟು ಹತ್ತೊಂಬತ್ತು'),
    ['', '', 'ಇಪ್ಪತ್ತು', 'ಮೂವತ್ತು', 'ನಲವತ್ತು', 'ಐವತ್ತು', 'ಅರವತ್ತು', 'ಎಪ್ಪತ್ತು', 'ಎಂಬತ್ತು', 'ತೊಂಬತ್ತು'],
    function (ten, unit) {
      var stem = ten.slice(0, -1), v = KN_V[unit.charAt(0)];
      return v !== undefined ? stem + v + unit.slice(1) : stem + unit;
    });
  /* Malayalam: tens take the "-ത്തി" joining form; a vowel-initial unit gets a യ glide (ഇരുപത്തിയൊന്ന്) */
  var ML_V = { 'അ': '', 'ആ': 'ാ', 'ഇ': 'ി', 'ഈ': 'ീ', 'ഉ': 'ു', 'ഊ': 'ൂ', 'എ': 'െ', 'ഏ': 'േ', 'ഐ': 'ൈ', 'ഒ': 'ൊ', 'ഓ': 'ോ' };
  var ML_TENS_J = ['', '', 'ഇരുപത്തി', 'മുപ്പത്തി', 'നാല്പത്തി', 'അമ്പത്തി', 'അറുപത്തി', 'എഴുപത്തി', 'എൺപത്തി', 'തൊണ്ണൂറ്റി'];
  N.ml = build(
    list('പൂജ്യം ഒന്ന് രണ്ട് മൂന്ന് നാല് അഞ്ച് ആറ് ഏഴ് എട്ട് ഒമ്പത് പത്ത്'),
    list('പതിനൊന്ന് പന്ത്രണ്ട് പതിമൂന്ന് പതിനാല് പതിനഞ്ച് പതിനാറ് പതിനേഴ് പതിനെട്ട് പത്തൊമ്പത്'),
    ['', '', 'ഇരുപത്', 'മുപ്പത്', 'നാല്പത്', 'അമ്പത്', 'അറുപത്', 'എഴുപത്', 'എൺപത്', 'തൊണ്ണൂറ്'],
    function (ten, unit, t) {
      var j = ML_TENS_J[t], v = ML_V[unit.charAt(0)];
      return v !== undefined ? j + 'യ' + v + unit.slice(1) : j + unit;
    });
  /* Telugu: written with a space (ఇరవై ఒకటి) */
  N.te = build(
    list('సున్నా ఒకటి రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది పది'),
    list('పదకొండు పన్నెండు పదమూడు పద్నాలుగు పదిహేను పదహారు పదిహేడు పద్దెనిమిది పందొమ్మిది'),
    ['', '', 'ఇరవై', 'ముప్పై', 'నలభై', 'యాభై', 'అరవై', 'డెబ్బై', 'ఎనభై', 'తొంభై'],
    function (ten, unit) { return ten + ' ' + unit; });

  /* ---------------- hundreds / thousand / lakh / crore per language ----------------
     Each function gets the multiplier (1-99, crore may be larger) and "more" = something follows. */
  function sp(a, b) { return a + ' ' + b; }
  /* Tamil counting adjective: பதினொன்று லட்சம் -> பதினோரு லட்சம், இருபத்தொன்றாயிரம் -> இருபத்தோராயிரம், நூற்று ஒன்று கோடி -> நூற்று ஒரு கோடி */
  function taAdj(w) { return w.replace(/ொன்று$/, 'ோரு').replace(/(^|\s)ஒன்று$/, '$1ஒரு'); }
  /* Telugu: ఇరవై ఒకటి వేలు -> ఇరవై ఒక్క వేలు */
  function teAdj(w) { return w === 'ఒకటి' ? 'ఒక' : w.replace(/ఒకటి$/, 'ఒక్క'); }
  function before(w, lang) { return lang === 'ta' ? taAdj(w) : lang === 'te' ? teAdj(w) : lang === 'ml' && w === 'ഒന്ന്' ? 'ഒരു' : w; }
  var RULES = {
    hi: { h: function (h) { return sp(N.hi[h], 'सौ'); }, th: 'हज़ार', lk: 'लाख', cr: 'करोड़' },
    ur: { h: function (h) { return sp(N.ur[h], 'سو'); }, th: 'ہزار', lk: 'لاکھ', cr: 'کروڑ' },
    pa: { h: function (h) { return sp(N.pa[h], 'ਸੌ'); }, th: 'ਹਜ਼ਾਰ', lk: 'ਲੱਖ', cr: 'ਕਰੋੜ' },
    mr: { h: function (h, more) { return h === 1 && !more ? 'शंभर' : ['', 'एकशे', 'दोनशे', 'तीनशे', 'चारशे', 'पाचशे', 'सहाशे', 'सातशे', 'आठशे', 'नऊशे'][h]; }, th: 'हजार', lk: 'लाख', cr: 'कोटी' },
    gu: { h: function (h) { return ['', 'એકસો', 'બસો', 'ત્રણસો', 'ચારસો', 'પાંચસો', 'છસો', 'સાતસો', 'આઠસો', 'નવસો'][h]; }, th: 'હજાર', lk: 'લાખ', cr: 'કરોડ' },
    bn: { h: function (h) { return ['', 'একশো', 'দুশো', 'তিনশো', 'চারশো', 'পাঁচশো', 'ছশো', 'সাতশো', 'আটশো', 'নশো'][h]; }, th: 'হাজার', lk: 'লক্ষ', cr: 'কোটি' },
    or: { h: function (h) { return sp(N.or[h], 'ଶହ'); }, th: 'ହଜାର', lk: 'ଲକ୍ଷ', cr: 'କୋଟି' },
    ta: {
      h: function (h, more) { return (more ? ['', 'நூற்று', 'இருநூற்று', 'முந்நூற்று', 'நானூற்று', 'ஐந்நூற்று', 'அறுநூற்று', 'எழுநூற்று', 'எண்ணூற்று', 'தொள்ளாயிரத்து'] : ['', 'நூறு', 'இருநூறு', 'முந்நூறு', 'நானூறு', 'ஐந்நூறு', 'அறுநூறு', 'எழுநூறு', 'எண்ணூறு', 'தொள்ளாயிரம்'])[h]; },
      thf: function (t, more) {
        var tail = more ? 'ாயிரத்து' : 'ாயிரம்';
        if (t === 1) return more ? 'ஆயிரத்து' : 'ஆயிரம்';
        var w = taAdj(N.ta[t]);
        return w.slice(-1) === 'ு' ? w.slice(0, -1) + tail : sp(w, more ? 'ஆயிரத்து' : 'ஆயிரம்');
      },
      lkf: function (l, more) { return sp(l === 1 ? 'ஒரு' : taAdj(N.ta[l]), more ? 'லட்சத்து' : 'லட்சம்'); },
      crf: function (c) { return sp(taAdj(say(c, 'ta')), 'கோடி'); }
    },
    ml: {
      h: function (h, more) { return (more ? ['', 'നൂറ്റി', 'ഇരുനൂറ്റി', 'മുന്നൂറ്റി', 'നാനൂറ്റി', 'അഞ്ഞൂറ്റി', 'അറുനൂറ്റി', 'എഴുനൂറ്റി', 'എണ്ണൂറ്റി', 'തൊള്ളായിരത്തി'] : ['', 'നൂറ്', 'ഇരുനൂറ്', 'മുന്നൂറ്', 'നാനൂറ്', 'അഞ്ഞൂറ്', 'അറുനൂറ്', 'എഴുനൂറ്', 'എണ്ണൂറ്', 'തൊള്ളായിരം'])[h]; },
      thf: function (t, more) {
        if (t === 1) return more ? 'ആയിരത്തി' : 'ആയിരം';
        var w = N.ml[t];
        return w.slice(-1) === '്' ? w.slice(0, -1) + (more ? 'ായിരത്തി' : 'ായിരം') : sp(w, more ? 'ആയിരത്തി' : 'ആയിരം');
      },
      lkf: function (l, more) { return sp(l === 1 ? 'ഒരു' : N.ml[l], more ? 'ലക്ഷത്തി' : 'ലക്ഷം'); },
      crf: function (c) { return sp(c === 1 ? 'ഒരു' : say(c, 'ml'), 'കോടി'); }
    },
    kn: {
      h: function (h, more) { var w = ['', 'ನೂರು', 'ಇನ್ನೂರು', 'ಮುನ್ನೂರು', 'ನಾನೂರು', 'ಐನೂರು', 'ಆರುನೂರು', 'ಏಳುನೂರು', 'ಎಂಟುನೂರು', 'ಒಂಬೈನೂರು'][h]; return more ? w.slice(0, -1) : w; },
      thf: function (t, more) { return sp(N.kn[t], more ? 'ಸಾವಿರದ' : 'ಸಾವಿರ'); },
      lkf: function (l, more) { return sp(N.kn[l], more ? 'ಲಕ್ಷದ' : 'ಲಕ್ಷ'); },
      crf: function (c) { return sp(say(c, 'kn'), 'ಕೋಟಿ'); }
    },
    te: {
      h: function (h, more) { return h === 1 ? (more ? 'నూట' : 'వంద') : sp(N.te[h], more ? 'వందల' : 'వందలు'); },
      thf: function (t, more) { return t === 1 ? 'వెయ్యి' : sp(teAdj(N.te[t]), more ? 'వేల' : 'వేలు'); },
      lkf: function (l, more) { return l === 1 ? 'ఒక లక్ష' : sp(teAdj(N.te[l]), more ? 'లక్షల' : 'లక్షలు'); },
      crf: function (c, more) { return c === 1 ? 'ఒక కోటి' : sp(teAdj(say(c, 'te')), more ? 'కోట్ల' : 'కోట్లు'); }
    }
  };

  function say(n, lang) {
    n = Math.floor(Math.abs(Number(n) || 0));
    if (!N[lang] && lang !== 'en') lang = 'en';
    if (n === 0) return lang === 'en' ? EN1[0] : N[lang][0];
    var cr = Math.floor(n / 1e7), r = n % 1e7;
    var lk = Math.floor(r / 1e5); r %= 1e5;
    var th = Math.floor(r / 1e3); r %= 1e3;
    var h = Math.floor(r / 100), u = r % 100;
    var out = [];
    if (lang === 'en') {
      if (cr) out.push(say(cr, 'en') + ' Crore');
      if (lk) out.push(en99(lk) + ' Lakh');
      if (th) out.push(en99(th) + ' Thousand');
      if (h) out.push(EN1[h] + ' Hundred');
      if (u) out.push(en99(u));
      return out.join(' ');
    }
    var R = RULES[lang], T = N[lang];
    if (R.crf) {                                   // Dravidian: joining forms depend on what follows
      if (cr) out.push(R.crf(cr, !!(lk || th || h || u)));
      if (lk) out.push(R.lkf(lk, !!(th || h || u)));
      if (th) out.push(R.thf(th, !!(h || u)));
    } else {
      if (cr) out.push(sp(cr > 99 ? say(cr, lang) : T[cr], R.cr));
      if (lk) out.push(sp(T[lk], R.lk));
      if (th) out.push(sp(T[th], R.th));
    }
    if (h) out.push(R.h(h, !!u));
    if (u) out.push(T[u]);
    return out.join(' ');
  }

  /* English ordinals for the day of a date: First .. Thirty-First */
  var EN_ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth',
    'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth'];
  function day(d, lang) {
    d = Math.floor(Number(d) || 0);
    if (d < 1 || d > 31) return '';
    if (lang === 'en' || !N[lang]) {
      if (d <= 20) return EN_ORD[d];
      if (d === 30) return 'Thirtieth';
      return EN10[Math.floor(d / 10)] + '-' + EN_ORD[d % 10];
    }
    return N[lang][d];
  }
  /* Years 1100-1999 are said as "nineteen hundred ..." in English and in the languages where that is the everyday
     way of saying a year in a date of birth; the Dravidian languages say the full number. */
  var CENT = { hi: ' सौ', ur: ' سو', pa: ' ਸੌ', mr: 'शे', gu: 'સો', bn: 'শো', or: ' ଶହ' };
  function year(y, lang) {
    y = Math.floor(Number(y) || 0);
    if (y <= 0) return '';
    if (!N[lang] && lang !== 'en') lang = 'en';
    if (y >= 1100 && y <= 1999) {
      var c = Math.floor(y / 100), r = y % 100;
      if (lang === 'en') return en99(c) + ' Hundred' + (r ? ' ' + en99(r).replace(' ', '-') : '');
      if (CENT[lang]) return N[lang][c] + CENT[lang] + (r ? ' ' + N[lang][r] : '');
    }
    var w = say(y, lang);
    return lang === 'en' ? w.replace(/(Twenty|Thirty|Forty|Fifty|Sixty|Seventy|Eighty|Ninety) (One|Two|Three|Four|Five|Six|Seven|Eight|Nine)$/, '$1-$2') : w;
  }

  root.BCM_WORDS = { say: say, before: before, day: day, year: year, langs: ['en'].concat(Object.keys(N)) };
})(typeof window !== 'undefined' ? window : this);
