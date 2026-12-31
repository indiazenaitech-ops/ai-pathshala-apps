/* Outside India (EDU.abroad): languages for the card, an example, the card size and the paper of the country. Not used for visitors in India.
   LANGS: name, "scan to save my contact", "scan to chat on WhatsApp", and two lines of the example (owner; wiring, lights, repairs). */
window.CARD_WORLD = function (EDU) {
  'use strict';
  var C = EDU.region.c, among = function (s) { return (' ' + s + ' ').indexOf(' ' + C + ' ') >= 0; };
  /* the texts, changed only in memory: American spelling, and in the ten other languages of the page no Indian card size, no 10-digit rule and no "10 cards on a sheet" */
  var S = window.APP_STRINGS, T = window.APP_WORLD || {};
  if (C === 'US') Object.keys(S.en).forEach(function (k) { var v = T[k] || S.en[k], u = v.replace(/olour/g, 'olor'); if (u !== v) T[k] = u; });
  Object.keys(S).forEach(function (l) {
    if (l === 'en') return;
    S[l].wa_bad = S[l].wa_bad.replace(/10 (\S+ (का|ਦਾ|کا) |\S+ )/, '');
    S[l].bleed_hint = S[l].bleed_hint.replace(/^.*?8\S{0,3}?[।.۔]\s+/, '');
  });
  var LANGS = {
    es: ['Español', 'Escanea para guardar mi contacto', 'Escanea para chatear por WhatsApp', 'Propietaria', 'Instalaciones · Iluminación · Reparaciones'],
    fr: ['Français', 'Scannez pour enregistrer mon contact', 'Scannez pour discuter sur WhatsApp', 'Gérante', 'Installation · Éclairage · Dépannage'],
    de: ['Deutsch', 'Scannen und Kontakt speichern', 'Scannen und auf WhatsApp schreiben', 'Inhaberin', 'Installation · Beleuchtung · Reparaturen'],
    it: ['Italiano', 'Scansiona per salvare il mio contatto', 'Scansiona per scrivermi su WhatsApp', 'Titolare', 'Impianti · Illuminazione · Riparazioni'],
    pt: C === 'BR' ? ['Português', 'Escaneie para salvar meu contato', 'Escaneie para falar no WhatsApp', 'Proprietária', 'Instalações · Iluminação · Reparos'] : ['Português', 'Digitalize para guardar o meu contacto', 'Digitalize para falar no WhatsApp', 'Proprietária', 'Instalações · Iluminação · Reparações'],
    nl: ['Nederlands', 'Scan om mijn gegevens op te slaan', 'Scan om te chatten via WhatsApp', 'Eigenaar', 'Installatie · Verlichting · Reparatie'],
    pl: ['Polski', 'Zeskanuj, aby zapisać mój kontakt', 'Zeskanuj, aby napisać na WhatsApp', 'Właścicielka', 'Instalacje · Oświetlenie · Naprawy'],
    sv: ['Svenska', 'Skanna för att spara min kontakt', 'Skanna för att chatta på WhatsApp', 'Ägare', 'Installation · Belysning · Reparationer'],
    no: ['Norsk', 'Skann for å lagre kontakten min', 'Skann for å chatte på WhatsApp', 'Eier', 'Installasjon · Belysning · Reparasjoner'],
    da: ['Dansk', 'Scan for at gemme min kontakt', 'Scan for at chatte på WhatsApp', 'Ejer', 'Installation · Belysning · Reparationer'],
    fi: ['Suomi', 'Skannaa ja tallenna yhteystietoni', 'Skannaa ja keskustele WhatsAppissa', 'Omistaja', 'Asennus · Valaistus · Korjaukset'],
    cs: ['Čeština', 'Naskenujte a uložte si můj kontakt', 'Naskenujte a napište mi na WhatsApp', 'Majitelka', 'Instalace · Osvětlení · Opravy'],
    hu: ['Magyar', 'Olvassa be, és mentse el a névjegyemet', 'Olvassa be, és írjon WhatsAppon', 'Tulajdonos', 'Szerelés · Világítás · Javítás'],
    ro: ['Română', 'Scanați pentru a salva contactul meu', 'Scanați pentru a scrie pe WhatsApp', 'Proprietară', 'Instalații · Iluminat · Reparații'],
    el: ['Ελληνικά', 'Σαρώστε για να αποθηκεύσετε την επαφή μου', 'Σαρώστε για συνομιλία στο WhatsApp', 'Ιδιοκτήτρια', 'Εγκαταστάσεις · Φωτισμός · Επισκευές'],
    tr: ['Türkçe', 'Kişiyi kaydetmek için tarayın', 'WhatsApp\'ta yazmak için tarayın', 'İşletme sahibi', 'Tesisat · Aydınlatma · Onarım'],
    ru: ['Русский', 'Сканируйте, чтобы сохранить мой контакт', 'Сканируйте, чтобы написать в WhatsApp', 'Владелица', 'Монтаж · Освещение · Ремонт'],
    uk: ['Українська', 'Скануйте, щоб зберегти мій контакт', 'Скануйте, щоб написати у WhatsApp', 'Власниця', 'Монтаж · Освітлення · Ремонт'],
    ar: ['العربية', 'امسح الرمز لحفظ جهة الاتصال', 'امسح الرمز للمحادثة عبر واتساب', 'المالكة', 'تمديدات · إضاءة · إصلاحات'],
    he: ['עברית', 'סרקו כדי לשמור את איש הקשר', 'סרקו לשיחה ב-WhatsApp', 'בעלים', 'התקנות · תאורה · תיקונים'],
    id: ['Bahasa Indonesia', 'Pindai untuk menyimpan kontak saya', 'Pindai untuk chat di WhatsApp', 'Pemilik', 'Instalasi · Lampu · Perbaikan'],
    ms: ['Bahasa Melayu', 'Imbas untuk simpan kenalan saya', 'Imbas untuk sembang di WhatsApp', 'Pemilik', 'Pendawaian · Lampu · Pembaikan'],
    fil: ['Filipino', 'I-scan para i-save ang contact ko', 'I-scan para mag-chat sa WhatsApp', 'May-ari', 'Wiring · Ilaw · Kumpuni'],
    vi: ['Tiếng Việt', 'Quét để lưu danh bạ của tôi', 'Quét để nhắn tin qua WhatsApp', 'Chủ cửa hàng', 'Lắp đặt · Đèn điện · Sửa chữa'],
    th: ['ไทย', 'สแกนเพื่อบันทึกรายชื่อติดต่อ', 'สแกนเพื่อแชทผ่าน WhatsApp', 'เจ้าของร้าน', 'เดินสายไฟ · โคมไฟ · ซ่อม'],
    sw: ['Kiswahili', 'Changanua kuhifadhi mawasiliano yangu', 'Changanua kuzungumza kwenye WhatsApp', 'Mmiliki', 'Nyaya · Taa · Matengenezo'],
    zh: ['中文 (简体)', '扫码保存我的联系方式', '扫码用 WhatsApp 联系', '店主', '布线 · 照明 · 维修'],
    'zh-Hant': ['中文 (繁體)', '掃碼儲存我的聯絡方式', '掃碼用 WhatsApp 聯絡', '店主', '佈線 · 照明 · 維修'],
    ja: ['日本語', '読み取って連絡先を保存', '読み取って WhatsApp でチャット', '代表', '配線 · 照明 · 修理'],
    ko: ['한국어', '스캔하여 연락처 저장', '스캔하여 WhatsApp 채팅', '대표', '배선 · 조명 · 수리']
  };
  /* the language most wanted on the back of an English card */
  var BACK = { de: 'DE AT CH', fr: 'FR BE LU CA GB IE SN CI CM NG GH RW MU', it: 'IT', pt: 'PT BR MZ', nl: 'NL', pl: 'PL', sv: 'SE', no: 'NO', da: 'DK', fi: 'FI', cs: 'CZ SK', hu: 'HU', ro: 'RO MD', el: 'GR CY', tr: 'TR', ru: 'RU KZ UZ AM AZ', uk: 'UA', ar: 'AE SA QA KW OM BH JO LB EG MA TN DZ', he: 'IL', id: 'ID', ms: 'MY BN', fil: 'PH', vi: 'VN', th: 'TH', sw: 'KE TZ UG', zh: 'CN SG AU NZ LA KH', 'zh-Hant': 'HK TW', ja: 'JP', ko: 'KR', ur: 'PK', bn: 'BD', ta: 'LK' };
  var ADDR = { US: '120 Market Street, Denver, CO 80202', CA: '120 Market Street, Halifax, NS', GB: '12 Market Street, Leeds', IE: '12 Market Street, Cork', AU: '12 Market Street, Adelaide SA', NZ: '12 Market Street, Dunedin', ZA: '12 Market Street, Durban', DE: 'Marktstraße 12, 10115 Berlin', AT: 'Marktgasse 12, 8010 Graz', CH: 'Marktgasse 12, 3011 Bern',
    FR: '12 rue du Marché, 44000 Nantes', BE: 'Marktstraat 12, 9000 Gent', NL: 'Marktstraat 12, Utrecht', ES: 'Calle Mayor 12, 46001 Valencia', IT: 'Via Roma 12, 40121 Bologna', PT: 'Rua do Mercado 12, Porto', PL: 'ul. Rynkowa 12, Poznań', SE: 'Marknadsgatan 12, Uppsala', NO: 'Torggata 12, Bergen', DK: 'Torvegade 12, Aarhus', FI: 'Torikatu 12, Tampere', BR: 'Rua do Mercado, 12, Curitiba', MX: 'Calle Mercado 12, Puebla', JP: '1-2-3 Chuo, Aoba-ku, Sendai',
    SG: '12 Market Street, Singapore', AE: '12 Market Street, Sharjah', NG: '12 Market Street, Ibadan', KE: '12 Market Street, Nakuru', PH: '12 Market Street, Cebu City' };
  /* numbers that are kept free for examples (Ofcom, Bundesnetzagentur, 555-01xx in North America); other countries: 555 */
  var PHONE = { US: '(303) 555-0123', CA: '(902) 555-0123', GB: '07700 900123', DE: '030 23125 123' };
  var REG = { US: 'Lic. No. 123456', CA: 'Lic. No. 123456', GB: 'VAT No. / Company No.', IE: 'VAT No.', AU: 'ABN', NZ: 'NZBN', DE: 'USt-IdNr.', AT: 'UID-Nr.' };
  var phone = PHONE[C] || '+' + EDU.region.tel + ' 555 010 0123';
  if (T.team_ph) { T.team_ph = T.team_ph.replace(/(\+\d+ )?555 010 0123/, phone); Object.keys(S).forEach(function (l) { S[l].team_ph = T.team_ph; }); }      // the example list, in English in every language
  var back = 'es'; Object.keys(BACK).forEach(function (k) { if (among(BACK[k])) back = k; });
  return {
    langs: LANGS, back: back, letter: !!EDU.region.p, addr: ADDR[C] || '12 Market Street, ' + EDU.region.n, reg: REG[C] || 'Reg. No.',
    phone: phone,
    /* 3.5 x 2 in: North America and most countries with Letter paper; 90 x 55: Australia, New Zealand, the Nordic countries; 91 x 55: Japan; else 85 x 55 */
    size: EDU.region.p ? '89' : among('AU NZ SE NO DK FI JP') ? '90' : '85', third: C === 'JP' ? 91 : 90,
    /* the number as it is dialled from any country, '' when it cannot be one. A 0 in front is dropped, but stays in Italy */
    phoneIntl: function (raw) {
      var s = String(raw || '').replace(/\s*(ext|x|#).*$/i, ''), d = s.replace(/\D/g, '');
      if (!/^\s*(\+|00)/.test(s)) {
        if (C === 'IT' && d.charAt(0) === '0') return d.length >= 6 ? EDU.region.tel + d : '';
        if (among('RU KZ') && d.length === 11 && d.charAt(0) === '8') s = d.slice(1);
        if (C === 'HU' && d.slice(0, 2) === '06') s = d.slice(2);
      }
      return EDU.phoneAbroad(s.replace(/\(0\)/, ''));
    }
  };
};
