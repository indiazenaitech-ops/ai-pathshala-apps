/* Emergency card outside India (AGENTS.md "Outside India"): window.EC_WORLD, only there. Loaded after strings.js and before data.js and app.js.
   No Indian helplines: the visitor's own list of numbers for the fridge, one emergency number on every card, three kinds of card (adult, child, older person), labels in 21 languages.
   The emergency number is filled in only where an official page naming it could be opened on CHECKED (START); everywhere else the visitor types it. Add a country only with such a page.
   The words of the nine languages in CARD were written by us and not yet read by native speakers.
   Example numbers: only numbers that never belong to anybody (US and Canada 555-01xx; Ofcom, Bundesnetzagentur and ACMA lists for films), elsewhere 555 010 0123.
   Kept apart from what was typed in India: EDU.store('emergency-card') 'w_book', 'w_opt', 'w_nums'. */
(function () {
  'use strict';
  if (!window.EDU || !EDU.abroad) return;
  const R = EDU.region, X = window.APP_WORLD, S = window.APP_STRINGS, in_ = (l) => l.split(' ').includes(R.c);

  /* ---------- texts: written for the United States; <key>_x = for the other countries ---------- */
  Object.assign(X, {
    f_blood_x: 'Blood group', med_x: 'Medicines', s_med_x: 'Insulin, before every meal',
    tip3_x: 'Look at the card again every six months, and whenever a medicine or a phone number changes.', tip5_x: "Copy conditions and medicines from the doctor's papers. This tool gives no medical advice.",
    w_kind: 'Who is the card for?', w_adult: 'Adult', w_child: 'Child', w_older: 'Older person',
    w_child_h: 'Put it inside the school bag, not on the outside, where strangers can read the name.', w_older_h: 'Good places: the wallet, the handbag and the fridge door.',
    w_lang_h: 'For a trip, choose the language of that country. What you type stays as you typed it.',
    w_num: 'Emergency number', w_num_h: '{n}: from {s}, read on {d}. Change it if another number is right where you are.', w_num_no: 'Write the emergency number of your country. It then stands on every card.',
    w_school: 'School and grade', w_school_x: 'School and class', w_fetch: 'Who may also pick up the child', w_key: 'Who has a key',
    w_paper: 'Paper', w_mail: 'Email', w_sms: 'Text message',
    w_list_h: 'Write the numbers once, print the page and put it on the fridge: for children, a babysitter or a visitor.', w_row: 'Whose number', w_del: 'Remove {n}', w_call: 'Call {n}',
    w_doctor: 'Doctor', w_poison: 'Poison control', w_poison_x: 'Poison centre', w_pharm: 'Pharmacy', w_sch: 'School', w_next: 'Next door',
    w_addr: 'Our address, to say on the phone', w_fam: 'Add the people from my cards with allergies and medications', w_fam_x: 'Add the people from my cards with allergies and medicines',
    w_sheet: 'Emergency phone numbers', w_say: 'Say where you are, what has happened and the number you are calling from.', w_home: 'People in this home', w_print: 'Print this page', w_blank: 'A line without a number is printed empty, to fill in by hand.'
  });
  Object.keys(X).forEach((k) => { if (/_x$/.test(k) && R.tag !== 'en-US' && R.c !== 'CA') X[k.slice(0, -2)] = X[k]; }); if (R.c === 'CA') X.w_poison = X.w_poison_x;

  /* ---------- the words on the card in other languages ---------- */
  const KEYS = 'name f_blood dob tab_age title_c call_c alg ill med doc lng addr school fetch key num up over cut'.split(' ');
  const CARD = {
    de: 'Name|Blutgruppe|Geburtsdatum|Alter|Notfallkarte|Bitte anrufen|Allergien|Erkrankungen|Medikamente|Arzt oder Klinik|Sprache|Adresse oder Ort|Schule|Abholen darf auch|Schlüssel hat|Notruf: {n}|Bitte die Nummern oben anrufen|Bitte die Nummern auf der anderen Seite anrufen|Außen an der Linie ausschneiden, dann in der Mitte falten.',
    es: 'Nombre|Grupo sanguíneo|Fecha de nacimiento|Edad|Tarjeta de emergencia|Por favor, llame a|Alergias|Enfermedades|Medicamentos|Médico u hospital|Idioma|Dirección o zona|Escuela|También puede recoger|Tiene llave|Emergencias: {n}|Por favor, llame a los números de arriba|Por favor, llame a los números del otro lado|Recorte por la línea exterior y doble por la mitad.',
    fr: 'Nom|Groupe sanguin|Date de naissance|Âge|Carte d’urgence|Merci d’appeler|Allergies|Maladies|Médicaments|Médecin ou hôpital|Langue parlée|Adresse ou quartier|École|Peut aussi venir chercher|A une clé|Urgences : {n}|Merci d’appeler les numéros ci-dessus|Merci d’appeler les numéros de l’autre côté|Découpez le long du trait extérieur, puis pliez au milieu.',
    it: 'Nome|Gruppo sanguigno|Data di nascita|Età|Tessera di emergenza|Si prega di chiamare|Allergie|Malattie|Farmaci|Medico o ospedale|Lingua parlata|Indirizzo o zona|Scuola|Può venire a prendere|Ha la chiave|Emergenze: {n}|Si prega di chiamare i numeri qui sopra|Si prega di chiamare i numeri sull’altro lato|Ritagliare lungo la linea esterna, poi piegare a metà.',
    pt: 'Nome|Grupo sanguíneo|Data de nascimento|Idade|Cartão de emergência|Por favor, ligue para|Alergias|Doenças|Medicamentos|Médico ou hospital|Idioma|Endereço ou zona|Escola|Também pode buscar|Tem a chave|Emergência: {n}|Por favor, ligue para os números acima|Por favor, ligue para os números do outro lado|Recorte pela linha de fora e dobre ao meio.',
    nl: 'Naam|Bloedgroep|Geboortedatum|Leeftijd|Noodkaart|Bel alstublieft|Allergieën|Aandoeningen|Medicijnen|Arts of ziekenhuis|Taal|Adres of buurt|School|Mag ook ophalen|Heeft een sleutel|Alarmnummer: {n}|Bel alstublieft de nummers hierboven|Bel alstublieft de nummers op de andere kant|Knip langs de buitenste lijn en vouw in het midden.',
    tr: 'Ad|Kan grubu|Doğum tarihi|Yaş|Acil durum kartı|Lütfen arayın|Alerjiler|Hastalıklar|İlaçlar|Doktor veya hastane|Konuştuğu dil|Adres veya semt|Okul|Çocuğu alabilecek kişi|Anahtarı olan kişi|Acil numara: {n}|Lütfen yukarıdaki numaraları arayın|Lütfen diğer yüzdeki numaraları arayın|Dış çizgiden kesin, sonra ortadan katlayın.',
    id: 'Nama|Golongan darah|Tanggal lahir|Usia|Kartu darurat|Tolong hubungi|Alergi|Penyakit|Obat|Dokter atau rumah sakit|Bahasa|Alamat atau daerah|Sekolah|Juga boleh menjemput|Pemegang kunci|Nomor darurat: {n}|Tolong hubungi nomor di atas|Tolong hubungi nomor di sisi lain|Gunting di garis luar, lalu lipat di tengah.',
    ar: 'الاسم|فصيلة الدم|تاريخ الميلاد|العمر|بطاقة الطوارئ|يرجى الاتصال|الحساسية|الأمراض|الأدوية|الطبيب أو المستشفى|اللغة|العنوان أو المنطقة|المدرسة|يمكنه أيضًا استلام الطفل|لديه مفتاح|رقم الطوارئ: {n}|يرجى الاتصال بالأرقام أعلاه|يرجى الاتصال بالأرقام على الوجه الآخر|قص على الخط الخارجي ثم اطوِ من المنتصف.'
  };
  const OF = {}; Object.keys(CARD).forEach((l) => { OF[l] = {}; CARD[l].split('|').forEach((w, i) => { OF[l][KEYS[i]] = w; }); });
  OF.en = { school: 'School', fetch: 'May also pick up', key: 'Has a key', num: 'Emergency number: {n}', up: 'Please call the numbers above', over: 'Please call the numbers on the other side' };
  /* the site's own languages have their words in strings.js, only the lines that name India or are new stand here: school | may pick up | has a key | number | above | other side */
  const HOME = {
    hi: 'स्कूल|बच्चे को ले जा सकते हैं|चाबी इनके पास है|इमरजेंसी नंबर: {n}|कृपया ऊपर के नंबरों पर फ़ोन करें|कृपया दूसरी तरफ़ के नंबरों पर फ़ोन करें',
    bn: 'স্কুল|বাচ্চাকে নিতে পারেন|চাবি আছে|ইমার্জেন্সি নম্বর: {n}|দয়া করে উপরের নম্বরে ফোন করুন|দয়া করে অন্য পাশের নম্বরে ফোন করুন',
    mr: 'शाळा|मुलाला घेऊन जाऊ शकतात|चावी यांच्याकडे आहे|इमर्जन्सी नंबर: {n}|कृपया वरच्या नंबरवर फोन करा|कृपया दुसऱ्या बाजूच्या नंबरवर फोन करा',
    gu: 'સ્કૂલ|બાળકને લઈ જઈ શકે છે|ચાવી આમની પાસે છે|ઇમરજન્સી નંબર: {n}|કૃપા કરીને ઉપરના નંબર પર ફોન કરો|કૃપા કરીને બીજી બાજુના નંબર પર ફોન કરો',
    pa: 'ਸਕੂਲ|ਬੱਚੇ ਨੂੰ ਲਿਜਾ ਸਕਦੇ ਹਨ|ਚਾਬੀ ਇਨ੍ਹਾਂ ਕੋਲ ਹੈ|ਐਮਰਜੈਂਸੀ ਨੰਬਰ: {n}|ਕਿਰਪਾ ਕਰਕੇ ਉੱਪਰਲੇ ਨੰਬਰਾਂ ’ਤੇ ਫ਼ੋਨ ਕਰੋ|ਕਿਰਪਾ ਕਰਕੇ ਦੂਜੇ ਪਾਸੇ ਦੇ ਨੰਬਰਾਂ ’ਤੇ ਫ਼ੋਨ ਕਰੋ',
    or: 'ସ୍କୁଲ|ପିଲାକୁ ନେଇପାରିବେ|ଚାବି ଏହାଙ୍କ ପାଖରେ ଅଛି|ଜରୁରୀ ନମ୍ବର: {n}|ଦୟାକରି ଉପର ନମ୍ବରରେ ଫୋନ୍ କରନ୍ତୁ|ଦୟାକରି ଅନ୍ୟ ପାଖର ନମ୍ବରରେ ଫୋନ୍ କରନ୍ତୁ',
    ta: 'பள்ளி|குழந்தையை அழைத்துச் செல்லலாம்|சாவி வைத்திருப்பவர்|அவசர எண்: {n}|மேலே உள்ள எண்களை அழையுங்கள்|மறுபக்கத்தில் உள்ள எண்களை அழையுங்கள்',
    te: 'స్కూల్|పిల్లలను తీసుకెళ్లవచ్చు|తాళం చెవి ఉన్నవారు|ఎమర్జెన్సీ నంబర్: {n}|దయచేసి పై నంబర్లకు ఫోన్ చేయండి|దయచేసి మరో వైపు ఉన్న నంబర్లకు ఫోన్ చేయండి',
    kn: 'ಶಾಲೆ|ಮಗುವನ್ನು ಕರೆದೊಯ್ಯಬಹುದು|ಕೀಲಿ ಇರುವವರು|ತುರ್ತು ಸಂಖ್ಯೆ: {n}|ದಯವಿಟ್ಟು ಮೇಲಿನ ಸಂಖ್ಯೆಗಳಿಗೆ ಫೋನ್ ಮಾಡಿ|ದಯವಿಟ್ಟು ಇನ್ನೊಂದು ಬದಿಯ ಸಂಖ್ಯೆಗಳಿಗೆ ಫೋನ್ ಮಾಡಿ',
    ml: 'സ്കൂൾ|കുട്ടിയെ കൊണ്ടുപോകാം|താക്കോൽ ഉള്ളയാൾ|എമർജൻസി നമ്പർ: {n}|ദയവായി മുകളിലെ നമ്പറുകളിൽ വിളിക്കുക|ദയവായി മറുവശത്തെ നമ്പറുകളിൽ വിളിക്കുക',
    ur: 'اسکول|بچے کو لے جا سکتے ہیں|چابی ان کے پاس ہے|ایمرجنسی نمبر: {n}|براہ کرم اوپر کے نمبروں پر فون کریں|براہ کرم دوسری طرف کے نمبروں پر فون کریں'
  };
  Object.keys(HOME).forEach((l) => { OF[l] = {}; HOME[l].split('|').forEach((w, i) => { OF[l][['school', 'fetch', 'key', 'num', 'up', 'over'][i]] = w; }); });
  /* what strings.js says in its own languages, before the English of this file goes over the rest of it */
  const OWN = ' f_blood ill med who_ph h_wa s_name s_alg s_ill s_med tip2 tip3 tip5 ', CARDKEYS = 'name f_blood dob tab_age title_c call_c alg ill med doc lng addr cut'.split(' ');
  Object.keys(S).forEach((L) => { if (L === 'en') return; Object.keys(X).forEach((k) => { if (!S[L][k] || !OWN.includes(' ' + k + ' ')) S[L][k] = X[k]; }); });

  /* ---------- languages of the labels ---------- */
  const NAMES = { es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano', pt: 'Português', nl: 'Nederlands', tr: 'Türkçe', id: 'Bahasa Indonesia', ar: 'العربية' };
  const LANGS = [['en', 'English']].concat(Object.keys(NAMES).map((l) => [l, NAMES[l]]), EDU.LANGS.slice(1).map((l) => [l.code, l.native]));
  const SPOKEN = { de: 'DE AT', fr: 'FR SN CI', es: 'ES MX AR CL CO PE EC UY PY BO VE CR PA GT DO SV HN NI', pt: 'PT BR MZ', it: 'IT', nl: 'NL', id: 'ID', tr: 'TR', ar: 'SA EG JO KW OM BH LB MA TN DZ' };
  let home = 'en'; Object.keys(SPOKEN).forEach((l) => { if (in_(SPOKEN[l])) home = l; });

  /* ---------- the example, one for each kind: names | allergy | condition | medicine | school | who may pick up | who has a key. Name of the adult, the child, the older person, then the same three contacts ---------- */
  const EX = {
    en: 'Daniel Miller|Lily Miller|Margaret Miller|Emma, sister|Emma, mother|Emma, daughter|Penicillin|Peanuts. The allergy pen is in the front pocket|Type 1 diabetes|High blood pressure|Insulin, before every meal|Metformin 500 mg, morning and evening|Oakwood School, class 3B|Grandma Margaret|Next door, number 14',
    de: 'Jonas Weber|Lena Weber|Ingrid Weber|Anna, Schwester|Anna, Mutter|Anna, Tochter|Penicillin|Erdnüsse. Der Notfallstift ist in der vorderen Tasche|Diabetes Typ 1|Bluthochdruck|Insulin, vor jeder Mahlzeit|Metformin 500 mg, morgens und abends|Lindenschule, Klasse 3b|Oma Ingrid|Nachbarn, Hausnummer 14',
    es: 'Daniel Ruiz|Lucía Ruiz|Carmen Ruiz|Ana, hermana|Ana, madre|Ana, hija|Penicilina|Cacahuetes. El inyector está en el bolsillo delantero|Diabetes tipo 1|Tensión alta|Insulina, antes de cada comida|Metformina 500 mg, mañana y noche|Escuela Los Pinos, 3.º B|Abuela Carmen|Los vecinos del número 14',
    fr: 'Hugo Petit|Léa Petit|Jeanne Petit|Anne, sœur|Anne, mère|Anne, fille|Pénicilline|Arachides. Le stylo est dans la poche avant|Diabète de type 1|Tension élevée|Insuline, avant chaque repas|Metformine 500 mg, matin et soir|École des Tilleuls, classe 3B|Mamie Jeanne|Les voisins du numéro 14',
    it: 'Luca Ricci|Giulia Ricci|Teresa Ricci|Anna, sorella|Anna, madre|Anna, figlia|Penicillina|Arachidi. La penna è nella tasca davanti|Diabete di tipo 1|Pressione alta|Insulina, prima di ogni pasto|Metformina 500 mg, mattina e sera|Scuola dei Tigli, classe 3B|Nonna Teresa|I vicini al numero 14',
    pt: 'Tiago Costa|Clara Costa|Maria Costa|Ana, irmã|Ana, mãe|Ana, filha|Penicilina|Amendoim. A caneta está no bolso da frente|Diabetes tipo 1|Pressão alta|Insulina, antes de cada refeição|Metformina 500 mg, de manhã e à noite|Escola das Flores, turma 3B|Avó Maria|Vizinhos do número 14',
    nl: 'Daan Visser|Sophie Visser|Ria Visser|Anna, zus|Anna, moeder|Anna, dochter|Penicilline|Pinda’s. De pen zit in het voorvak|Diabetes type 1|Hoge bloeddruk|Insuline, voor elke maaltijd|Metformine 500 mg, ochtend en avond|De Lindeschool, groep 5|Oma Ria|Buren op nummer 14',
    tr: 'Emre Kaya|Elif Kaya|Fatma Kaya|Zeynep, kız kardeşi|Zeynep, annesi|Zeynep, kızı|Penisilin|Yer fıstığı. İğne kalemi ön cepte|Tip 1 diyabet|Yüksek tansiyon|İnsülin, her öğünden önce|Metformin 500 mg, sabah ve akşam|Çınar İlkokulu, 3-B|Büyükannesi Fatma|14 numaradaki komşu',
    id: 'Budi Santoso|Putri Santoso|Siti Santoso|Dewi, kakak|Dewi, ibu|Dewi, anak|Penisilin|Kacang tanah. Pena alergi ada di saku depan|Diabetes tipe 1|Tekanan darah tinggi|Insulin, sebelum makan|Metformin 500 mg, pagi dan malam|SD Melati, kelas 3B|Nenek Siti|Tetangga nomor 14',
    ar: 'سامي حداد|ليلى حداد|مريم حداد|هدى، الأخت|هدى، الأم|هدى، الابنة|البنسلين|الفول السوداني. قلم الحساسية في الجيب الأمامي|السكري من النوع الأول|ارتفاع ضغط الدم|الأنسولين قبل كل وجبة|ميتفورمين 500 ملغ، صباحًا ومساءً|مدرسة الزيتون، الصف 3 ب|الجدة مريم|الجيران في رقم 14'
  };
  if (R.tag === 'en-US' || R.c === 'CA') EX.en = EX.en.replace('class 3B', 'grade 3');
  const TEL = { US: '(202) 555-0123', CA: '(613) 555-0123', GB: '07700 900123', DE: '0171 3920012', AU: '0491 570 006' }[R.c] || '555 010 0123';
  function sample(lang, kind) {
    const k = kind === 'child' ? 1 : kind === 'older' ? 2 : 0, own = !EX[lang], T = words(lang), x = (EX[lang] || EX.en).split('|'), child = k === 1;
    if (own && !child) return { name: T('s_name'), kind, blood: 'B+', age: k ? '76' : '42', year: +CHECKED.slice(0, 4), who: [{ n: T('who_ph'), p: TEL }], alg: T('s_alg'), ill: T('s_ill'), med: T('s_med') };
    return { name: x[k], kind, blood: ['A+', 'O+', 'B+'][k], age: ['42', '8', '76'][k], year: +CHECKED.slice(0, 4), who: [{ n: x[3 + k], p: TEL }], alg: x[child ? 7 : 6], ill: child ? '' : x[k ? 9 : 8], med: child ? '' : x[k ? 11 : 10], school: child ? x[12] : '', fetch: child ? x[13] : '', key: k === 2 ? x[14] : '' };
  }

  /* ---------- the emergency number of the country, from official pages opened on this day ----------
     US 911: medlineplus.gov/ency/article/001927.htm · CA 911: parks.canada.ca/voyage-travel/securite-safety/urgence-emergency · GB 999: gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers
     NZ 111: police.govt.nz/contact-us/calling-emergency-111 · AU 000: healthdirect.gov.au/calling-triple-zero · all EU countries 112: digital-strategy.ec.europa.eu/en/policies/112 */
  const CHECKED = '2026-12-31', EU = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE';
  const START = { US: ['911', 'MedlinePlus (US government)'], CA: ['911', 'Parks Canada'], GB: ['999', 'GOV.UK'], NZ: ['111', 'New Zealand Police'], AU: ['000', 'healthdirect (Australian Government)'] }[R.c] || (in_(EU) ? ['112', 'the European Commission'] : null);

  /* ---------- the words of a card: a function like t(); c112 = the strip on the back, c_lock on the picture, c_msg in the message ---------- */
  function words(lang) {
    const card = OF[lang] || {}, own = lang === 'en' ? X : S[lang] || {};
    return (k) => {
      if (k === 'c112' || k === 'c_lock' || k === 'c_msg') return W.now ? (card.num || OF.en.num).replace('{n}', W.now) : k === 'c_msg' ? '' : card[k === 'c_lock' ? 'up' : 'over'] || OF.en.over;
      return card[k] || own[k] || S.en[k] || k;
    };
  }
  /* 13 to 19 digits in a row (bank card, account), an IBAN, or a number like 123-45-6789 */
  const secret = (s, tel) => (s.match(/\+?\d(?:[ -]?\d){12,}/g) || []).some((m) => { const d = m.replace(/\D/g, ''); return m[0] !== '+' && d.slice(0, 2) !== '00' && d.length <= 19; }) || (!tel && (/\b[A-Z]{2}\d{2} ?(?:[A-Z0-9]{4} ?){3,}/.test(s) || /(?:^|\D)\d{3}-\d{2}-\d{4}(?!\d)/.test(s)));

  const W = window.EC_WORLD = {
    now: '', start: START, checked: CHECKED, kinds: ['adult', 'child', 'older'], langs: LANGS, home, words, sample, tel: TEL, secret,
    info: (l) => (NAMES[l] ? { dir: l === 'ar' ? 'rtl' : 'ltr', font: '' } : EDU.langInfo(l)),
    tag: (l) => (l === 'en' ? EDU.tag : NAMES[l] ? l : l + '-IN'),
    rows: ['w_doctor', 'w_poison', 'w_pharm', 'w_sch', 'w_next'],
    papers: { letter: [215.9, 279.4, 'letter', 'US Letter'], a4: [210, 297, 'A4', 'A4'] }, paper: R.p ? 'letter' : 'a4'
  };
})();
