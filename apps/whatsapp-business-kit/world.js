/* WhatsApp link tool outside India (AGENTS.md "Outside India"): window.WA_WORLD, only there. Loaded after strings.js and content.js, before app.js.
   Another set of ready messages (no UPI, no festival, no rupees), in ten languages customers abroad speak; the language of the country comes first, the page itself stays English.
   Written by us, not yet read by native speakers. {amount} already carries the money sign there, written the way the language does ("1.250,00 €"), and {pay} = how to pay, in the person's own words.
   Kept apart from what was typed in India: EDU.store('whatsapp-business-kit') 'w_state'.
   Example numbers: only numbers that never belong to anybody (US and Canada 555-01xx; Ofcom, Bundesnetzagentur and ACMA lists for films, read on 31 Dec 2026), elsewhere 555 010 0123. */
(function () {
  'use strict';
  if (!window.EDU || !EDU.abroad) return;
  var R = EDU.region, X = window.APP_WORLD, S = window.APP_STRINGS, IND = window.APP_CONTENT || {}, NB = '\u00a0';
  var LANGS = [['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['nl', 'Nederlands'], ['tr', 'Türkçe'], ['id', 'Bahasa Indonesia'], ['ar', 'العربية']];
  /* the language most customers there write in; every other country starts with English */
  var HOME = { de: 'DE AT', fr: 'FR SN CI', es: 'ES MX AR CL CO PE EC UY PY BO VE CR PA GT DO SV HN NI', pt: 'PT BR MZ', it: 'IT', nl: 'NL', id: 'ID', tr: 'TR', ar: 'SA EG JO KW OM BH LB MA TN DZ' };
  var home = 'en';
  Object.keys(HOME).forEach(function (l) { if (HOME[l].split(' ').indexOf(R.c) >= 0) home = l; });

  var C = {
    en: { name: 'Emma', shop: 'My Flower Shop', btn_text: 'Chat with us', btn_greet: 'Hello! I saw your website and I have a question.', tpl: {
      order: 'Hi {name},\nYour order with *{shop}* is confirmed ✅\nTotal: *{amount}*\nExpected delivery: *{date}*\nThank you!',
      payment: 'Hi {name},\nA friendly reminder from *{shop}*: *{amount}* is due on *{date}*.\nHow to pay: {pay}\nIf you have already paid, please ignore this message. Thank you!',
      appt: 'Hi {name},\nThis is a reminder of your appointment at *{shop}* on *{date}*.\nPlease reply *YES* to confirm, or tell us if you need another time.',
      offer: '🏷️ *Special offer at {shop}*\nHi {name}, it is yours until *{date}*.\nHave a look: {link}',
      stock: 'Hi {name} 👋\nNew items have arrived at *{shop}*.\nPhotos and prices: {link}',
      delivery: 'Hi {name},\nYour order from *{shop}* is on its way 🚚\nExpected delivery: *{date}*\nTrack it here: {link}',
      review: 'Hi {name},\nThank you for choosing *{shop}*!\nCould you spare a minute to say how it was? It helps us a lot.\nWrite a review: {link}',
      thanks: 'Thank you, {name}!\nWe have received your payment of *{amount}*.\n*{shop}*' } },
    es: { name: 'Lucía', shop: 'Mi Floristería', btn_text: 'Escríbenos', btn_greet: 'Hola, vi su página web y tengo una pregunta.', tpl: {
      order: 'Hola, {name}:\nTu pedido en *{shop}* está confirmado ✅\nTotal: *{amount}*\nEntrega prevista: *{date}*\n¡Gracias por tu compra!',
      payment: 'Hola, {name}:\nUn recordatorio de *{shop}*: el pago de *{amount}* vence el *{date}*.\nCómo pagar: {pay}\nSi el pago ya está hecho, no tengas en cuenta este mensaje. ¡Gracias!',
      appt: 'Hola, {name}:\nTe recordamos tu cita en *{shop}* el *{date}*.\nResponde *SÍ* para confirmar o dinos si prefieres otro horario.',
      offer: '🏷️ *Oferta especial en {shop}*\nHola, {name}: es válida hasta el *{date}*.\nMírala aquí: {link}',
      stock: 'Hola, {name} 👋\nHan llegado novedades a *{shop}*.\nFotos y precios: {link}',
      delivery: 'Hola, {name}:\nTu pedido de *{shop}* está en camino 🚚\nEntrega prevista: *{date}*\nSeguimiento: {link}',
      review: 'Hola, {name}:\n¡Gracias por elegir *{shop}*!\n¿Tienes un minuto para contar cómo te fue? Nos ayuda mucho.\nEscribe una reseña: {link}',
      thanks: '¡Gracias, {name}!\nHemos recibido tu pago de *{amount}*.\n*{shop}*' } },
    pt: { name: 'Ana', shop: 'Minha Floricultura', btn_text: 'Envie uma mensagem', btn_greet: 'Olá! Vi o seu site e tenho uma pergunta.', tpl: {
      order: 'Olá, {name}!\nO seu pedido em *{shop}* está confirmado ✅\nTotal: *{amount}*\nEntrega prevista: *{date}*\nAgradecemos a sua compra!',
      payment: 'Olá, {name}!\nUm lembrete de *{shop}*: o pagamento de *{amount}* vence em *{date}*.\nComo pagar: {pay}\nSe já pagou, ignore esta mensagem. Obrigado!',
      appt: 'Olá, {name}!\nLembramos o seu horário em *{shop}* no dia *{date}*.\nResponda *SIM* para confirmar ou diga se prefere outro horário.',
      offer: '🏷️ *Oferta especial em {shop}*\nOlá, {name}! Aproveite até *{date}*.\nVeja aqui: {link}',
      stock: 'Olá, {name} 👋\nChegaram novidades em *{shop}*.\nFotos e preços: {link}',
      delivery: 'Olá, {name}!\nO seu pedido de *{shop}* está a caminho 🚚\nEntrega prevista: *{date}*\nAcompanhe aqui: {link}',
      review: 'Olá, {name}!\nObrigado por escolher *{shop}*!\nTem um minuto para contar como foi? Isso ajuda muito.\nDeixe a sua avaliação: {link}',
      thanks: 'Obrigado, {name}!\nRecebemos o seu pagamento de *{amount}*.\n*{shop}*' } },
    fr: { name: 'Camille', shop: 'Ma Boutique de Fleurs', btn_text: 'Écrivez-nous', btn_greet: 'Bonjour ! J’ai vu votre site et j’ai une question.', tpl: {
      order: 'Bonjour {name},\nVotre commande chez *{shop}* est confirmée ✅\nTotal : *{amount}*\nLivraison prévue : *{date}*\nMerci !',
      payment: 'Bonjour {name},\nPetit rappel de *{shop}* : *{amount}* à régler pour le *{date}*.\nPour payer : {pay}\nSi vous avez déjà réglé, ne tenez pas compte de ce message. Merci !',
      appt: 'Bonjour {name},\nNous vous rappelons votre rendez-vous chez *{shop}* le *{date}*.\nRépondez *OUI* pour confirmer, ou dites-nous si un autre horaire vous convient mieux.',
      offer: '🏷️ *Offre spéciale chez {shop}*\nBonjour {name}, profitez-en jusqu’au *{date}*.\nÀ découvrir ici : {link}',
      stock: 'Bonjour {name} 👋\nDes nouveautés sont arrivées chez *{shop}*.\nPhotos et prix : {link}',
      delivery: 'Bonjour {name},\nVotre commande de *{shop}* est en route 🚚\nLivraison prévue : *{date}*\nSuivi : {link}',
      review: 'Bonjour {name},\nMerci d’avoir choisi *{shop}* !\nAvez-vous une minute pour partager votre avis ? Cela nous aide beaucoup.\nDonner un avis : {link}',
      thanks: 'Merci {name} !\nNous avons bien reçu votre paiement de *{amount}*.\n*{shop}*' } },
    de: { name: 'Anna', shop: 'Mein Blumenladen', btn_text: 'Schreiben Sie uns', btn_greet: 'Hallo! Ich habe Ihre Website gesehen und habe eine Frage.', tpl: {
      order: 'Hallo {name},\nIhre Bestellung bei *{shop}* ist bestätigt ✅\nGesamtbetrag: *{amount}*\nVoraussichtliche Lieferung: *{date}*\nVielen Dank!',
      payment: 'Hallo {name},\neine freundliche Erinnerung von *{shop}*: Der Betrag von *{amount}* ist am *{date}* fällig.\nSo können Sie zahlen: {pay}\nFalls Sie schon bezahlt haben, ignorieren Sie bitte diese Nachricht. Vielen Dank!',
      appt: 'Hallo {name},\nwir erinnern Sie an Ihren Termin bei *{shop}* am *{date}*.\nBitte antworten Sie mit *JA* oder sagen Sie uns, wenn Sie einen anderen Termin brauchen.',
      offer: '🏷️ *Angebot bei {shop}*\nHallo {name}, es gilt bis zum *{date}*.\nHier ansehen: {link}',
      stock: 'Hallo {name} 👋\nbei *{shop}* ist neue Ware eingetroffen.\nFotos und Preise: {link}',
      delivery: 'Hallo {name},\nIhre Bestellung von *{shop}* ist unterwegs 🚚\nVoraussichtliche Lieferung: *{date}*\nSendung verfolgen: {link}',
      review: 'Hallo {name},\nvielen Dank für Ihren Einkauf bei *{shop}*!\nHaben Sie eine Minute, um anderen davon zu erzählen? Das hilft uns sehr.\nBewertung schreiben: {link}',
      thanks: 'Vielen Dank, {name}!\nIhre Zahlung von *{amount}* ist bei uns eingegangen.\n*{shop}*' } },
    it: { name: 'Giulia', shop: 'Il Mio Negozio di Fiori', btn_text: 'Scrivici', btn_greet: 'Ciao! Ho visto il vostro sito e ho una domanda.', tpl: {
      order: 'Ciao {name},\nil tuo ordine da *{shop}* è confermato ✅\nTotale: *{amount}*\nConsegna prevista: *{date}*\nGrazie!',
      payment: 'Ciao {name},\nun promemoria da *{shop}*: il pagamento di *{amount}* scade il *{date}*.\nCome pagare: {pay}\nSe hai già pagato, ignora questo messaggio. Grazie!',
      appt: 'Ciao {name},\nti ricordiamo l’appuntamento da *{shop}* il *{date}*.\nRispondi *SÌ* per confermare oppure dicci se preferisci un altro orario.',
      offer: '🏷️ *Offerta speciale da {shop}*\nCiao {name}, è valida fino al *{date}*.\nGuarda qui: {link}',
      stock: 'Ciao {name} 👋\nda *{shop}* sono arrivate delle novità.\nFoto e prezzi: {link}',
      delivery: 'Ciao {name},\nil tuo ordine da *{shop}* è in arrivo 🚚\nConsegna prevista: *{date}*\nSegui la spedizione: {link}',
      review: 'Ciao {name},\ngrazie per aver scelto *{shop}*!\nHai un minuto per raccontare com’è andata? Ci aiuta molto.\nScrivi una recensione: {link}',
      thanks: 'Grazie {name}!\nAbbiamo ricevuto il tuo pagamento di *{amount}*.\n*{shop}*' } },
    nl: { name: 'Sanne', shop: 'Mijn Bloemenwinkel', btn_text: 'Stuur ons een bericht', btn_greet: 'Hallo! Ik heb jullie website gezien en heb een vraag.', tpl: {
      order: 'Hallo {name},\nJe bestelling bij *{shop}* is bevestigd ✅\nTotaal: *{amount}*\nVerwachte levering: *{date}*\nBedankt!',
      payment: 'Hallo {name},\nEen vriendelijke herinnering van *{shop}*: graag *{amount}* betalen vóór *{date}*.\nZo kun je betalen: {pay}\nHeb je al betaald? Dan kun je dit bericht negeren. Bedankt!',
      appt: 'Hallo {name},\nEen herinnering aan je afspraak bij *{shop}* op *{date}*.\nAntwoord *JA* om te bevestigen, of laat weten of een ander moment beter past.',
      offer: '🏷️ *Aanbieding bij {shop}*\nHallo {name}, deze geldt tot en met *{date}*.\nBekijk het hier: {link}',
      stock: 'Hallo {name} 👋\nEr zijn nieuwe producten binnen bij *{shop}*.\nFoto’s en prijzen: {link}',
      delivery: 'Hallo {name},\nJe bestelling van *{shop}* is onderweg 🚚\nVerwachte levering: *{date}*\nVolg je pakket: {link}',
      review: 'Hallo {name},\nBedankt dat je voor *{shop}* hebt gekozen!\nHeb je een minuutje om te vertellen hoe het was? Daar help je ons enorm mee.\nSchrijf een review: {link}',
      thanks: 'Bedankt, {name}!\nWe hebben je betaling van *{amount}* ontvangen.\n*{shop}*' } },
    tr: { name: 'Elif', shop: 'Çiçek Dükkânım', btn_text: 'Bize yazın', btn_greet: 'Merhaba! Web sitenizi gördüm, bir sorum var.', tpl: {
      order: 'Merhaba {name},\n*{shop}* siparişiniz onaylandı ✅\nToplam: *{amount}*\nTahmini teslimat: *{date}*\nTeşekkür ederiz!',
      payment: 'Merhaba {name},\n*{shop}* ödeme hatırlatması\nTutar: *{amount}*\nSon ödeme tarihi: *{date}*\nÖdeme şekli: {pay}\nÖdemeyi yaptıysanız bu mesajı dikkate almayın. Teşekkür ederiz!',
      appt: 'Merhaba {name},\n*{shop}* randevunuzu hatırlatmak isteriz: *{date}*.\nOnaylamak için *EVET* yazın ya da başka bir saat isteyin.',
      offer: '🏷️ *{shop}: özel fırsat*\nMerhaba {name}, son gün: *{date}*.\nİncelemek için: {link}',
      stock: 'Merhaba {name} 👋\n*{shop}* yeni ürünlerle sizi bekliyor.\nFotoğraflar ve fiyatlar: {link}',
      delivery: 'Merhaba {name},\n*{shop}* siparişiniz yola çıktı 🚚\nTahmini teslimat: *{date}*\nKargo takibi: {link}',
      review: 'Merhaba {name},\nBizi tercih ettiğiniz için teşekkür ederiz!\nDeneyiminizi paylaşmak için bir dakikanız var mı? Bize çok yardımcı olur.\nYorum yazın: {link}\n*{shop}*',
      thanks: 'Teşekkürler {name}!\n*{amount}* tutarındaki ödemenizi aldık.\n*{shop}*' } },
    id: { name: 'Dewi', shop: 'Toko Bunga Saya', btn_text: 'Hubungi kami', btn_greet: 'Halo! Saya melihat situs web Anda dan ingin bertanya.', tpl: {
      order: 'Halo {name},\nPesanan Anda di *{shop}* sudah dikonfirmasi ✅\nTotal: *{amount}*\nPerkiraan tiba: *{date}*\nTerima kasih!',
      payment: 'Halo {name},\nPengingat dari *{shop}*: pembayaran *{amount}* jatuh tempo pada *{date}*.\nCara membayar: {pay}\nJika sudah membayar, abaikan pesan ini. Terima kasih!',
      appt: 'Halo {name},\nKami mengingatkan janji Anda di *{shop}* pada *{date}*.\nBalas *YA* untuk konfirmasi, atau beri tahu kami jika perlu waktu lain.',
      offer: '🏷️ *Penawaran khusus di {shop}*\nHalo {name}, berlaku sampai *{date}*.\nLihat di sini: {link}',
      stock: 'Halo {name} 👋\nProduk baru sudah tersedia di *{shop}*.\nFoto dan harga: {link}',
      delivery: 'Halo {name},\nPesanan Anda dari *{shop}* sedang dikirim 🚚\nPerkiraan tiba: *{date}*\nLacak di sini: {link}',
      review: 'Halo {name},\nTerima kasih telah memilih *{shop}*!\nPunya waktu satu menit untuk berbagi pengalaman Anda? Ini sangat membantu kami.\nTulis ulasan: {link}',
      thanks: 'Terima kasih, {name}!\nPembayaran Anda sebesar *{amount}* sudah kami terima.\n*{shop}*' } },
    ar: { name: 'سارة', shop: 'متجر الزهور', btn_text: 'راسلنا', btn_greet: 'مرحبًا! زرت موقعكم ولدي سؤال.', tpl: {
      order: 'مرحبًا {name}،\nتم تأكيد طلبك من *{shop}* ✅\nالإجمالي: *{amount}*\nموعد التسليم المتوقع: *{date}*\nشكرًا لك!',
      payment: 'مرحبًا {name}،\nتذكير من *{shop}*: المبلغ *{amount}* مستحق بتاريخ *{date}*.\nطريقة الدفع: {pay}\nإذا كنت قد دفعت بالفعل فتجاهل هذه الرسالة. شكرًا لك!',
      appt: 'مرحبًا {name}،\nنذكّرك بموعدك لدى *{shop}* بتاريخ *{date}*.\nللتأكيد أرسل *نعم*، أو أخبرنا إذا كنت تفضّل موعدًا آخر.',
      offer: '🏷️ *عرض خاص من {shop}*\nمرحبًا {name}، العرض سارٍ حتى *{date}*.\nشاهد العرض: {link}',
      stock: 'مرحبًا {name} 👋\nوصلت منتجات جديدة إلى *{shop}*.\nالصور والأسعار: {link}',
      delivery: 'مرحبًا {name}،\nطلبك من *{shop}* في الطريق إليك 🚚\nموعد التسليم المتوقع: *{date}*\nتتبّع الطلب: {link}',
      review: 'مرحبًا {name}،\nشكرًا لاختيارك *{shop}*!\nهل لديك دقيقة لمشاركة تجربتك؟ رأيك يساعدنا كثيرًا.\nاكتب تقييمك: {link}',
      thanks: 'شكرًا لك {name}!\nاستلمنا دفعتك بقيمة *{amount}*.\n*{shop}*' } }
  };
  /* French puts a no-break space before : ! ? */
  Object.keys(C.fr.tpl).forEach(function (k) { C.fr.tpl[k] = C.fr.tpl[k].replace(/ ([:!?])/g, NB + '$1'); }); C.fr.btn_greet = C.fr.btn_greet.replace(/ !/g, NB + '!');
  Object.keys(C).forEach(function (l) {
    C[l].sample = { name: C[l].name, shop: C[l].shop }; C[l].head = ['Name', 'Phone', 'Amount', 'Due date'];
    C[l].people = ({ en: 'Emma Baker|Daniel Fisher|Sofia Cook', es: 'Lucía Torres|Pablo Molina|Carmen Soler', pt: 'Ana Ribeiro|Tiago Moreira|Clara Pinto', fr: 'Camille Moreau|Hugo Lambert|Léa Girard', de: 'Anna Berger|Lukas Winter|Marie Vogel', it: 'Giulia Conti|Marco Ferri|Sara Monti', nl: 'Sanne Visser|Daan Mulder|Lotte Smit', tr: 'Elif Aydın|Emre Kaya|Zeynep Deniz', id: 'Dewi Lestari|Budi Santoso|Rina Wulandari', ar: 'سارة حداد|عمر خليل|ليلى نصر' })[l].split('|');
  });

  /* the app's own Indian languages, for people from India who live abroad: the same messages, the country's money, and any way to pay instead of UPI */
  function content(l) {
    if (C[l]) return C[l];
    var c = JSON.parse(JSON.stringify(IND[l] || {})); if (!c.tpl) return C.en;
    Object.keys(c.tpl).forEach(function (k) { c.tpl[k] = c.tpl[k].replace(/₹\s?(?=\{)/g, '').split('\n').map(function (x) { return x.indexOf('{upi}') >= 0 ? '{pay}' : x; }).join('\n'); });
    return (C[l] = c);
  }

  /* numbers nobody has */
  var PHONES = { US: '(202) 555-0123|202-555-0145|+1 202 555 0167', CA: '(613) 555-0123|613-555-0145|+1 613 555 0167', GB: '07700 900123|+44 7700 900145|07700900167', DE: '0171 3920012|+49 171 3920045|0171/3920067', AU: '0491 570 006|+61 491 570 156|0491570157' }[R.c] || '555 010 0123|555 010 0145|555 010 0167';

  /* "1.250,50 €", "$1,250.50", "1 250,50", "12,50" -> a number, null when it is none */
  function amount(raw) {
    var s = String(raw == null ? '' : raw).replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/^\s*[^\d\s-]{1,4}\s*(?=\d)|\s*[^\d\s]{1,4}\s*$/g, '').replace(/[\s\u00a0\u202f'’]/g, '');
    if (!/^\d[\d.,]*$/.test(s) || s.replace(/\D/g, '').length > 13) return null;
    var c = s.lastIndexOf(','), p = s.lastIndexOf('.');
    if (c >= 0 && p >= 0) s = c > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (c >= 0) s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
    else if (R.k && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');                     // 1.250 in Germany is one thousand two hundred and fifty
    var n = Number(s); return isFinite(n) ? n : null;
  }
  /* the sum as the message's language writes it: "$1,250", "1.250,00 €"; English like everywhere else in the tool */
  function money(n, l) {
    var d = n % 1 ? ({ KWD: 3, BHD: 3, OMR: 3, JOD: 3, TND: 3 }[R.cur] || R.d) : 0, o = { minimumFractionDigits: d, maximumFractionDigits: d };
    if (l === 'en') return EDU.cur + EDU.fmt(n, o);
    try { return new Intl.NumberFormat(tag(l), Object.assign({ style: 'currency', currency: R.cur, currencyDisplay: 'narrowSymbol', numberingSystem: 'latn' }, o)).format(n); } catch (e) { return EDU.cur + EDU.fmt(n, o); }
  }
  function tag(l) { return l === 'en' ? R.tag : l + '-' + R.c; }

  /* a number as people write it at home -> digits for wa.me. The code is the box "Country code".
     Zeros in front fall away ("0171..." -> 49 171...), except in Italy, where they belong to the number; Hungary writes 06 in front, Kazakhstan and Lithuania may write 8.
     FULL: where a number at home can itself begin with the digits of the code (Italy 392 123 4567, India 91234 56789), it has the code already only when it is this long. */
  var FULL = { 7: 11, 39: 12, 52: 12, 55: 12, 91: 12, 92: 12, 98: 12 };
  function hasCode(d, code) { return d.charAt(0) !== '0' && code !== '1' && d.indexOf(code) === 0 && d.length >= (code === '39' && d.charAt(2) === '0' ? 11 : FULL[code] || code.length + 8); }
  function phone(raw, cc) {
    var s = String(raw), d = s.replace(/\D/g, ''), code = String(cc || '').replace(/\D/g, '') || R.tel;
    if (!d) return { kind: 'bad', digits: '' };
    if (/^\s*\(?\+/.test(s)) d = d.replace(new RegExp('^(' + code + ')0(?=\\d{7})'), code === '39' ? '$10' : '$1');              // +44 (0)7700 900123
    else if (d.slice(0, 2) === '00') d = d.slice(2);
    else if (code === '1' && d.length === 11 && d.charAt(0) === '1') { /* 1 202 555 0123 */ }
    else if (hasCode(d, code)) { /* 44 7700 900123 */ }
    else if (d.charAt(0) === '8' && (code === '7' && d.length === 11 || code === '370' && d.length === 9)) d = code + d.slice(1);
    else d = code + (code === '39' ? d : code === '36' ? d.replace(/^06/, '') : d.replace(/^0+/, ''));
    if (d.charAt(0) === '1' && d.length !== 11) return { kind: 'len', digits: d, n: d.length - 1 };
    if (d.length < 8 || d.length > 15) return { kind: 'bad', digits: d };
    return { kind: 'intl', digits: d, code: d.indexOf(code) === 0 ? code : '' };
  }
  /* +1 202 555 0123, +44 7700 900123, +49 171 392 0012; a number of another country stays in one piece */
  function pretty(d, cc) {
    var code = String(cc || '').replace(/\D/g, '') || R.tel; if (!d) return ''; if (d.charAt(0) === '1' && d.length === 11) code = '1'; if (d.indexOf(code)) return '+' + d;
    var r = d.slice(code.length), out = [];
    if (code === '44' && r.length === 10) return '+44 ' + r.slice(0, 4) + ' ' + r.slice(4);
    while (r.length > 4) { out.push(r.slice(0, 3)); r = r.slice(3); }
    return '+' + code + ' ' + out.concat(r).join(' ');
  }

  window.WA_WORLD = {
    langs: LANGS, home: home, content: content, amount: amount, money: money, tag: tag, phone: phone, pretty: pretty, phones: PHONES.split('|'),
    rtl: function (l) { return l === 'ar' || l === 'ur'; },
    /* headings of a list in the ten languages, next to the ones the tool knows already */
    head: {
      phone: /tel[eéè]?f|t[eé]l[eé]|\btel\b|handy|m[oó]vil|celular|portable|cep\b|ponsel|nomor|هاتف|جوال|رقم/i,
      amount: /importe|monto|betrag|montant|importo|valor|bedrag|jumlah|tutar|total|saldo|المبلغ|مبلغ/i,
      date: /fecha|datum|\bdata\b|[eé]ch[eé]ance|f[aä]llig|scadenza|vencimi?ento|vence|tanggal|tarih|vervaldag|تاريخ/i,
      name: /nombre|\bnom\b|\bnome\b|naam|\bnama\b|\bisim\b|\bad\b|kunde|client|klant|pelanggan|m[uü]şteri|الاسم|اسم|عميل/i
    }
  };

  /* texts: the second version for countries that write the day first; then the ten other languages of the app get the English line where their own would name something Indian */
  if (R.tag !== 'en-US') Object.keys(X).forEach(function (k) { if (/_x$/.test(k)) X[k.slice(0, -2)] = X[k]; });
  X.cc_hint = X.w_cc_hint.replace('{country}', R.n).replace('{code}', R.tel);
  var OWN = 'app_title intro tpl_offer tpl_stock consent'.split(' ');
  Object.keys(S).forEach(function (l) { if (l !== 'en') Object.keys(X).forEach(function (k) { if (OWN.indexOf(k) < 0) S[l][k] = X[k]; }); });
  /* American spelling, in English only */
  if (R.tag === 'en-US') { X.btn_color = 'Color'; X.btn_ink = 'Icon and text color'; X.contrast_warn = 'The text may be hard to read on this color. Choose dark text or a darker color.'; X.f_link = 'Website, catalog or review link'; }
})();
