/* Invoice & Bill Maker: invoice, bill, cash memo, receipt, quote and credit note, in any currency.
   Money is kept in whole smallest units of the chosen currency (cents, paise, fils; whole yen), unit prices in ten-thousandths, quantities in thousandths and tax rates in
   thousandths of a percent, so every sum is exact. The paper, the list and the CSV file all ask the same function: calc(). Everything stays on the device (EDU.store).
   Sellers registered for GST in India use apps/gst-invoice-maker; words.js (rupees in words) is the same file as there. */
(function () {
  'use strict';
  var SLUG = 'invoice-maker';
  var $ = EDU.$, $$ = EDU.$$, t = EDU.t, el = EDU.el, esc = EDU.esc, store = EDU.store(SLUG);
  EDU.init({ slug: SLUG, title: 'app_title', waKey: 'shell_wa_tool', paper: 'own' });
  var ABROAD = EDU.abroad, REG = EDU.region || {}, MAX_LINES = 200, MAX_MINOR = 1e14, MAX_DOCS = 3000;

  /* ================================================================ small helpers */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function str(v, max) { return (typeof v === 'string' || typeof v === 'number' ? String(v) : '').replace(/\r\n?/g, '\n').slice(0, max); }
  function obj(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
  function arr(v) { return Array.isArray(v) ? v.filter(function (x) { return x && typeof x === 'object'; }) : []; }
  function low(s) { return String(s || '').trim().toLowerCase(); }
  function iso(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function today() { return iso(new Date()); }
  function isDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return false; var d = new Date(+m[1], m[2] - 1, +m[3]); return iso(d) === s; }
  function addDays(s, n) { var m = s.split('-'), d = new Date(+m[0], m[1] - 1, +m[2] + n); return iso(d); }
  function daysBetween(a, b) { var x = a.split('-'), y = b.split('-'); return Math.round((Date.UTC(+y[0], y[1] - 1, +y[2]) - Date.UTC(+x[0], x[1] - 1, +x[2])) / 864e5); }

  /* ================================================================ currencies (three-letter codes and decimals of ISO 4217; whole amounts also where nobody uses smaller coins) */
  var CODES = ('AED AFN ALL AMD AOA ARS AUD AWG AZN BAM BBD BDT BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GNF GTQ ' +
    'GYD HKD HNL HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN ' +
    'PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VED VES VND VUV WST XAF XCD XCG XOF XPF YER ZAR ZMW ZWG').split(' ');
  var SIGNS = {}, D0 = ' BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX VND VUV XAF XOF XPF IDR HUF COP LBP MMK LAK KHR MNT TWD TZS AMD UZS CRC GYD ', D3 = ' BHD IQD JOD KWD LYD OMR TND ';
  ('INR₹ USD$ GBP£ CAD$ AUD$ NZD$ EUR€ ZARR KWDKD BHDBD JODJD ILS₪ TRY₺ EGPE£ PKRRs BDT৳ NPRRs LKRRs MVRRf BTNNu. AFNAf SGD$ MYRRM IDRRp PHP₱ THB฿ VND₫ MMKK KHR៛ LAK₭ BND$ CNY¥ HKD$ TWD$ JPY¥ KRW₩ MNT₮ KESKSh NGN₦ GHSGH₵ ' +
    'TZSTSh UGXUSh RWFFRw ETBBr ZMWK BWPP NAD$ MURRs MWKMK MZNMT XOFCFA XAFFCFA MADDH TNDDT DZDDA SLELe GMDD LRD$ SEKkr NOKkr DKKkr ISKkr PLNzł CZKKč HUFFt RONlei RSDdin. UAH₴ RUB₽ GEL₾ AMD֏ AZN₼ KZT₸ UZSso\'m ALLL MKDden. ' +
    'BAMKM MDLL BRLR$ MXN$ ARS$ CLP$ COP$ PENS/ UYU$ PYG₲ BOBBs VESBs CRC₡ GTQQ DOP$ HNLL NIOC$ JMD$ TTD$ BBD$ BSD$ BZD$ GYD$ FJD$ PGKK').split(' ').forEach(function (x) { SIGNS[x.slice(0, 3)] = x.slice(3); });
  var FIRST = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'AUD', 'CAD', 'SGD', 'JPY'];
  function isCur(c) { return CODES.indexOf(c) >= 0; }
  function curOf(c) {
    if (!isCur(c)) c = homeCur();
    var s = SIGNS[c] || c;
    return { c: c, s: /[A-Za-zčł.']$/.test(s) ? s + '\u00a0' : s, d: D0.indexOf(' ' + c + ' ') >= 0 ? 0 : D3.indexOf(' ' + c + ' ') >= 0 ? 3 : 2, ind: /^(INR|BDT|NPR|BTN)$/.test(c) };
  }
  function homeCur() { return ABROAD && isCur(REG.cur) ? REG.cur : ABROAD ? 'USD' : 'INR'; }
  var names = null, namesFor = '';
  function curName(c) {
    if (namesFor !== EDU.lang) { namesFor = EDU.lang; names = null; try { names = new Intl.DisplayNames([EDU.langInfo(EDU.lang).tag, 'en'], { type: 'currency' }); } catch (e) { } }
    var n = ''; try { n = names ? names.of(c) : ''; } catch (e) { }
    return n && n !== c ? n : '';
  }
  function pow(n) { return n === 0 ? 1 : n === 2 ? 100 : 1000; }

  /* ================================================================ numbers */
  var BASES = [0x966, 0x9E6, 0xA66, 0xAE6, 0xB66, 0xBE6, 0xC66, 0xCE6, 0xD66, 0x660, 0x6F0];
  function ascii(s) {
    return String(s == null ? '' : s).replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯٠-٩۰-۹]/g, function (c) {
      var k = c.charCodeAt(0); for (var i = 0; i < BASES.length; i++) if (k >= BASES[i] && k <= BASES[i] + 9) return String(k - BASES[i]); return c;
    }).replace(/٫/g, '.').replace(/[٬،]/g, ',');
  }
  /* what people type or paste: "1,234.50", "1,18,000", "12,50", "1.234,50", "$ 40", "Rs. 500", "5 hrs". '' = empty, null = not a number */
  function plain(s) {
    s = ascii(s).replace(/[\s'’_]/g, ''); if (!s) return '';
    s = s.replace(/^\u2212/, '-').replace(/^(-?)(?:[^\d.,\-+]+\.(?=\d)|[^\d.,\-+]+)/, function (m, sign) { return /^-?[^\w]\.$/.test(m) ? sign + '.' : sign; }).replace(/[^\d.,]+$/, '');
    var neg = s.charAt(0) === '-'; if (neg || s.charAt(0) === '+') s = s.slice(1);
    var c = s.split(',').length - 1, p = s.split('.').length - 1;
    if (c && p) { if (s.lastIndexOf(',') > s.lastIndexOf('.')) { if (c > 1 || !/^\d{1,3}(\.\d{3})+,\d*$/.test(s)) return null; s = s.replace(/\./g, '').replace(',', '.'); } else { if (p > 1 || !/^\d{1,3}(,\d{2,3})*,\d{3}\.\d*$/.test(s)) return null; s = s.replace(/,/g, ''); } }
    else if (c === 1 && /^(\d*,\d{1,2}|0+,\d+)$/.test(s)) s = s.replace(',', '.');         // 12,50 and 0,125: no thousands start with a nought
    else if (c) { if (!/^\d{1,3}(,\d{2,3})*,\d{3}$/.test(s)) return null; s = s.replace(/,/g, ''); }
    else if (p > 1) { if (!/^\d{1,3}(\.\d{3})+$/.test(s)) return null; s = s.replace(/\./g, ''); }
    return /^(\d+\.?\d*|\.\d+)$/.test(s) ? (neg ? '-' : '') + s : null;
  }
  /* where people write 12,50 with a comma, 1.234 is more than a thousand. The page turns a comma they type into a point (edu.js), so we remember which of the two it was.
     It is kept as a text that means the same in every country, and the field shows that text as soon as it is left */
  function here(x, f, e) {
    var v = x.value; if (!ABROAD || !REG.k) return v; var s = ascii(v), three = f !== 'qty' && curOf(S.draft.cur).d === 3;
    if (e.data === ',') x._pt = true; else if (s.indexOf('.') < 0) x._pt = false;
    if (!x._pt && !three && /^\D*[1-9]\d{0,2}\.\d{3}\D*$/.test(s)) v = s.replace(/\.(?=\d{3})/, '');
    else if ((three || f === 'qty') && /^\D*[1-9]\d{0,2},\d{3}\D*$/.test(s)) v = s.replace(/,(\d{3})/, function (m, y) { return '.' + y + '0'; });      // 1,234 kg, pasted: four places are read the same way everywhere
    return (x._v = v);
  }
  document.addEventListener('focusin', function (e) { e.target._pt = /\./.test(e.target.value || ''); });
  document.addEventListener('focusout', function (e) { var x = e.target; if (typeof x._v === 'string') { x.value = x._v; x._v = null; } });
  /* -> whole number of value x scale (half up); null = empty, NaN = not a number */
  function num(raw, scale) {
    var s = plain(raw); if (s === '') return null; if (s === null) return NaN;
    var neg = s.charAt(0) === '-'; if (neg) s = s.slice(1);
    var a = s.split('.'), ip = (a[0] || '0').replace(/^0+(?=\d)/, ''), fp = a[1] || '', places = String(scale).length - 1;
    if (ip.length > 11) return NaN;
    var v = Number(ip) * scale + Number((fp + '0000').slice(0, places) || 0);
    if (fp.length > places && +fp.charAt(places) >= 5) v += 1;
    return neg && v ? -v : v;
  }
  /* round(a x b / d), half away from zero, exact */
  function mulDiv(a, b, d) {
    if (!a || !b) return 0;
    var neg = (a < 0) !== (b < 0), x = Math.abs(a), y = Math.abs(b), n = 2 * x * y + d, r;
    if (n <= 9007199254740991) r = (n - n % (2 * d)) / (2 * d);
    else if (typeof BigInt === 'function') r = Number((BigInt(2) * BigInt(x) * BigInt(y) + BigInt(d)) / (BigInt(2) * BigInt(d)));
    else r = Math.round(x * y / d);
    return neg && r ? -r : r;
  }
  function group(s, ind) { if (!ind) return s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); var last = s.slice(-3), rest = s.slice(0, -3); return rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last : last; }
  function money(v, C) { var u = pow(C.d), a = Math.abs(v), w = Math.floor(a / u); return (v < 0 ? '-' : '') + group(String(w), C.ind) + (C.d ? '.' + String(u + a % u).slice(1) : ''); }   // 1,234.50
  function cash(v, C) { return (v < 0 ? '-' : '') + C.s + money(Math.abs(v), C); }                                                                                                       // $1,234.50
  function bare(v, C) { return money(v, { d: C.d, ind: false }).replace(/,/g, ''); }                                                                                                      // 1234.50 (fields, CSV)
  function price(p, C) {                                                                                                                                                                    // unit prices keep up to four decimals: 0.0125
    var step = 10000 / pow(C.d); if (p % step === 0) return money(p / step, C);
    var a = Math.abs(p); return (p < 0 ? '-' : '') + group(String(Math.floor(a / 10000)), C.ind) + '.' + String(10000 + a % 10000).slice(1).replace(/0+$/, '');
  }
  function trim(v, scale) { var a = Math.abs(v), f = a % scale; return (v < 0 ? '-' : '') + group(String(Math.floor(a / scale)), false) + (f ? '.' + String(scale + f).slice(1).replace(/0+$/, '') : ''); }

  /* ================================================================ kinds of paper */
  var KEY = { inv: 'ty_inv', bill: 'l_bill', cash: 'ty_cash', rcpt: 'sec_receipt', quote: 'dt_qtn', cn: 'ty_cn' }, PRE = { inv: 'INV-001', bill: 'BILL-001', cash: 'CM-001', rcpt: 'RCT-001', quote: 'Q-001', cn: 'CN-001' };
  var TYPES = ABROAD ? ['inv', 'rcpt', 'quote', 'cn'] : ['bill', 'cash', 'inv', 'rcpt', 'quote', 'cn'], HOME = ABROAD ? 'inv' : 'bill', DUE = ['0', '7', '14', '15', '30', '45', '60', '90'];
  function owes(type) { return type === 'inv' || type === 'bill'; }                    // somebody still has to pay this one
  function hasDue(type) { return owes(type) || type === 'quote'; }
  function isType(x) { return Object.prototype.hasOwnProperty.call(KEY, x); }
  /* the name of the tax in countries whose own offices call it that; a second VAT rate is an alternative (one or the other), a second GST (PST) comes on top */
  var EU = ' AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE GB ';
  function taxName(k) { var c = ABROAD ? REG.c : ''; if (EU.indexOf(' ' + c + ' ') >= 0) return 'VAT'; if (c === 'US') return k ? '' : 'Sales tax'; if (c === 'CA') return k ? 'PST' : 'GST'; if (c === 'JP') return 'Consumption tax'; return /^(AU|NZ|SG)$/.test(c) ? (k ? '' : 'GST') : ''; }

  /* ================================================================ data: cleaned whenever it is read back */
  var BIZ = [['name', 90], ['addr', 300], ['contact', 120], ['taxno', 80], ['pay', 400]], CUST = [['name', 90], ['addr', 300], ['contact', 120]];
  function fields(x, defs) { x = obj(x); var o = {}; defs.forEach(function (f) { o[f[0]] = str(x[f[0]], f[1]); }); return o; }
  function two(v) { v = Array.isArray(v) ? v : []; return [v[0] === 0 ? 0 : 1, v[1] === 0 ? 0 : 1]; }
  function newLine(x) { x = obj(x); return { desc: str(x.desc, 240), qty: str(x.qty, 16), unit: str(x.unit, 14), price: str(x.price, 18), disc: str(x.disc, 18), dt: x.dt === 'a' ? 'a' : '%', tx: two(x.tx) }; }
  function normTaxes(v) { return arr(v).slice(0, 2).map(function (x) { return { name: str(x.name, 24), rate: str(x.rate, 10) }; }); }
  function normDoc(x) {
    x = obj(x);
    var d = { id: str(x.id, 24) || uid(), type: isType(x.type) ? x.type : HOME, no: str(x.no, 30), auto: str(x.auto, 30), date: isDate(x.date) ? x.date : today(), dueSel: DUE.indexOf(x.dueSel) >= 0 || x.dueSel === 'own' ? x.dueSel : '', dueOwn: isDate(x.dueOwn) ? x.dueOwn : '',
      by: str(x.by, 40), ref: str(x.ref, 40), head: str(x.head, 40), cur: isCur(x.cur) ? x.cur : homeCur(), biz: fields(x.biz, BIZ), cust: fields(x.cust, CUST), lines: arr(x.lines).slice(0, MAX_LINES).map(newLine), taxes: normTaxes(x.taxes),
      incl: x.incl === true, mode: x.mode === 'line' ? 'line' : 'total', ship: str(x.ship, 18), shipTx: two(x.shipTx), paid: str(x.paid, 18), was: typeof x.was === 'string' ? str(x.was, 18) : null, notes: str(x.notes, 1000) };        // was: what had been paid before "Mark as paid"
    if (d.dueSel === 'own' && !d.dueOwn) d.dueSel = '';
    if (!d.lines.length) d.lines = [newLine()];
    return d;
  }
  function normMe(x) {
    x = obj(x); var s = obj(x.set), due = obj(s.due), o = { biz: fields(x.biz, BIZ), logo: '', set: {} };
    if (typeof x.logo === 'string' && x.logo.length < 400000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(x.logo)) o.logo = x.logo;
    o.set = { color: /^#[0-9a-f]{6}$/i.test(s.color) ? s.color : '#1d4f5c', paper: s.paper === 'letter' ? 'letter' : 'a4', words: typeof s.words === 'boolean' ? s.words : !ABROAD, sign: typeof s.sign === 'boolean' ? s.sign : !ABROAD,
      en: s.en === true, mode: s.mode === 'line' ? 'line' : 'total', incl: s.incl === true, taxes: normTaxes(s.taxes), cur: isCur(s.cur) ? s.cur : homeCur(), type: isType(s.type) && TYPES.indexOf(s.type) >= 0 ? s.type : HOME, due: {} };
    ['inv', 'bill', 'quote'].forEach(function (k) { o.set.due[k] = due[k] === '' || DUE.indexOf(due[k]) >= 0 ? due[k] : k === 'bill' ? '' : '30'; });
    return o;
  }
  function normNames(x) {
    x = obj(x);
    return { people: arr(x.people).slice(0, 1000).map(function (p) { return fields(p, CUST); }).filter(function (p) { return p.name.trim(); }),
      items: arr(x.items).slice(0, 1000).map(function (i) { return { desc: str(i.desc, 240), unit: str(i.unit, 14), price: str(i.price, 18), cur: isCur(i.cur) ? i.cur : homeCur() }; }).filter(function (i) { return i.desc.trim(); }) };
  }
  function normDocs(v) { var seen = {}; return arr(v).slice(0, MAX_DOCS).map(normDoc).filter(function (d) { if (seen[d.id]) d.id = uid(); seen[d.id] = 1; return true; }); }

  var S = { me: normMe(store.get('me', null)), names: normNames(store.get('names', null)), docs: normDocs(store.get('docs', null)), draft: null };
  var raw = store.get('draft', null);
  S.draft = raw && typeof raw === 'object' ? normDoc(raw) : blank(S.me.set.type);

  var stuck = false, warned = false, timer = 0;                                      // stuck: the last saving failed, so the screen is newer than what is kept
  function saveAll() { var a = store.set('docs', S.docs), b = store.set('me', S.me), c = store.set('names', S.names), d = store.set('draft', S.draft); stuck = a === false || b === false || c === false || d === false; return !stuck; }
  function keep() {                                                                  // the draft, a moment after the last key
    clearTimeout(timer); timer = setTimeout(keepNow, 250);
  }
  function keepNow() { clearTimeout(timer); timer = 0; var a = store.set('draft', S.draft), b = store.set('me', S.me); if (b === false) stuck = true; if ((a === false || b === false) && !warned) { warned = true; EDU.toast(t('full'), 6000); } }
  window.addEventListener('pagehide', function () { if (timer) keepNow(); });
  /* the same tool in a second window: what was saved there is taken over here, so that no window writes over the papers of the other */
  function pull() {
    var a = store.get('docs', null), b = store.get('names', null), c = store.get('me', null), J = JSON.stringify, id = S.draft.id, has = function (x) { return x.id === id; }; if (stuck || !Array.isArray(a)) return;
    var docs = normDocs(a), names = b ? normNames(b) : S.names, me = c && !timer ? normMe(c) : S.me; if (J(docs) === J(S.docs) && J(names) === J(S.names) && J(me) === J(S.me)) return;
    var clean = dirty() === false, knew = S.docs.some(has), now = docs.filter(has)[0]; S.docs = docs; S.names = names; S.me = me; forget();
    if (now && clean) S.draft = clone(now); else if (now && !knew && dirty()) S.draft.id = uid();                                                                 // both windows had started with the same empty paper
    if (dirty() === null && S.draft.no === S.draft.auto && taken(S.draft.no, S.draft.type, S.draft.id)) S.draft.no = S.draft.auto = nextNo(S.draft.type, S.draft.id);
    var o = $('#bizBox').open; fillForm(); $('#bizBox').open = o; pageRule(); refresh(); renderDocs();
  }
  window.addEventListener('storage', function (e) { if (e.key === null || /^edu\.invoice-maker\.(docs|names|me)$/.test(e.key)) pull(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) pull(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) pull(); else if (timer) keepNow(); });

  /* the next free number of a kind: the last saved one counts on, with the same beginning and width */
  function plusOne(no) {
    var y = /^(.*?\d{1,6})([\/\-. ]+(20\d\d|\d\d(?=[\/\-]\d\d$))(?:[\/\-](?:20)?(\d\d))?)$/.exec(no), now = new Date().getFullYear() % 100, tail = '';       // 12/2026-27, 5-2026: the number stands before the year
    if (y && Math.abs(+y[3].slice(-2) - now) < 2 && (!y[4] || +y[4] === (+y[3].slice(-2) + 1) % 100)) { no = y[1]; tail = y[2]; }
    var m = /^(.*?)(\d+)(\D*)$/.exec(no); if (!m) return (no || 'X') + '-2';
    var s = m[2].split(''), i = s.length - 1; while (i >= 0 && s[i] === '9') { s[i] = '0'; i--; }
    if (i >= 0) s[i] = String(+s[i] + 1); else s.unshift('1');
    return m[1] + s.join('') + m[3] + tail;
  }
  /* a bill and an invoice share their numbers: a receipt names only the number, so it must belong to one of them */
  function taken(no, type, id) { no = low(no); return S.docs.some(function (d) { return (d.type === type || (owes(d.type) && owes(type))) && d.id !== id && low(d.no) === no; }); }
  function nextNo(type, id) {
    var last = ''; S.docs.forEach(function (d) { if (d.type === type && d.id !== id && d.no.trim()) last = d.no.trim(); });
    var no = last ? plusOne(last) : PRE[type], n = 0; while (taken(no, type, id) && n++ < 5000) no = plusOne(no);
    return no;
  }
  function blank(type) {
    var s = S.me.set, d = normDoc({ type: type, date: today(), dueSel: hasDue(type) ? s.due[type] : '', cur: s.cur, biz: S.me.biz, taxes: s.taxes, incl: s.incl, mode: s.mode });
    d.no = d.auto = nextNo(type, d.id); return d;
  }
  function lineBlank(l) { return !l.desc.trim() && !l.price.trim(); }
  function untouched(d) { return !BIZ.some(function (f) { return d.biz[f[0]].trim(); }) && !CUST.some(function (f) { return d.cust[f[0]].trim(); }) && d.lines.every(lineBlank) && !S.me.logo && !d.notes.trim(); }

  /* ================================================================ the sums */
  function calc(d) {
    var C = curOf(d.cur), U = pow(C.d), R = { C: C, lines: [], errs: [], taxes: [], sub: 0, ship: 0, tax: 0, total: 0, disc: 0, paid: 0, links: [], count: 0, hasDisc: false, hasUnit: false };
    function err(text, sel, i, f) { R.errs.push({ text: text, sel: sel, i: i, f: f }); }
    var T = d.taxes.map(function (x, k) {
      var r = num(String(x.rate).replace(/%/g, '').replace(/^(\D*\d+),(\d+\D*)$/, '$1.$2'), 1000);
      if (r !== r || r < 0 || r > 100000) { err(t('err_rate'), '#rate' + k); r = null; }
      return { name: x.name.trim() || t('tax'), r: r, sum: 0, amt: 0, used: false };
    }), alt = T.length === 2 && low(T[0].name) === low(T[1].name);
    R.alt = alt;
    function mask(tx) { var a = !!T[0] && T[0].r !== null && !!tx[0], b = !!T[1] && T[1].r !== null && !!tx[1]; if (alt && a) b = false; return [a, b]; }
    var groups = {};
    function put(v, m, id) {
      if (!m[0] && !m[1]) return;
      m.forEach(function (on, k) { if (on) T[k].used = true; });
      if (d.incl) {                                                                  // the tax inside: per line, or per group of lines with the same taxes
        var key = (d.mode === 'line' ? id : '') + (m[0] ? 'a' : '') + (m[1] ? 'b' : ''); (groups[key] = groups[key] || { v: 0, m: m }).v += v;
      } else m.forEach(function (on, k) { if (!on) return; if (d.mode === 'line') T[k].amt += mulDiv(v, T[k].r, 100000); else T[k].sum += v; });
    }
    d.lines.forEach(function (ln, i) {
      var n = i + 1, o = { ok: false, i: i, bad: {}, m: [false, false] }; R.lines.push(o);
      if (lineBlank(ln)) { o.empty = true; if (ln.qty.trim() || ln.disc.trim()) o.empty = true; return; }
      var q = num(ln.qty, 1000), p = num(ln.price, 10000), v = 0, disc = 0, dv, before = R.errs.length;
      o.text = p === null;                                                          // only words, no price: an explanation between the lines
      if (q === null) q = 1000; if (p === null) p = 0;
      if (q !== q) { err(t('err_num', { n: n, v: ln.qty }), '', i, 'qty'); o.bad.qty = 1; } else if (q <= 0) { err(t('err_qty', { n: n }), '', i, 'qty'); o.bad.qty = 1; }
      if (p !== p) { err(t('err_num', { n: n, v: ln.price }), '', i, 'price'); o.bad.price = 1; }
      if (R.errs.length === before) {
        if (Math.abs(q * p) / 1e7 * U > MAX_MINOR) { err(t('err_big', { n: n }), '', i, 'price'); o.bad.price = 1; }
        else {
          v = mulDiv(q, p, 1e7 / U);
          if (ln.disc.trim()) {
            var pct = ln.dt !== 'a'; dv = num(ln.disc.replace(/%/g, ''), pct ? 1000 : U);
            if (dv !== dv || dv < 0) { err(t('err_num', { n: n, v: ln.disc }), '', i, 'disc'); o.bad.disc = 1; }
            else { disc = pct ? mulDiv(v, dv, 100000) : dv || 0; if (dv && ((pct && dv > 100000) || v < 0 || disc > v)) { err(t('err_disc', { n: n }), '', i, 'disc'); o.bad.disc = 1; } else if (dv) o.discText = pct ? trim(dv, 1000) + '%' : money(disc, C); }
          }
        }
      }
      if (R.errs.length > before) return;
      o.ok = true; o.q = q; o.p = p; o.v = v - disc; o.disc = disc; o.m = mask(ln.tx);
      if (disc) { R.hasDisc = true; R.disc += disc; } if (ln.unit.trim()) R.hasUnit = true; if (!o.text) R.count++;
      R.sub += o.v; put(o.v, o.m, i);
    });
    var sh = num(d.ship, U); if (sh !== sh || sh < 0) { err(t('err_val', { name: t('ship'), v: d.ship }), '#ship'); sh = 0; }
    R.ship = sh || 0; if (R.ship) put(R.ship, mask(d.shipTx), 'ship');
    if (d.incl) Object.keys(groups).forEach(function (k) {
      var g = groups[k], r = (g.m[0] ? T[0].r : 0) + (g.m[1] ? T[1].r : 0), inside = g.v - mulDiv(g.v, 100000, 100000 + r);
      if (g.m[0] && g.m[1]) { var a = r ? mulDiv(inside, T[0].r, r) : 0; T[0].amt += a; T[1].amt += inside - a; } else T[g.m[0] ? 0 : 1].amt += inside;
    }); else if (d.mode !== 'line') T.forEach(function (x) { if (x.used) x.amt = mulDiv(x.sum, x.r, 100000); });
    R.taxes = T.filter(function (x) { return x.used; }).map(function (x) { R.tax += x.amt; return { name: x.name, rate: trim(x.r, 1000) + '%', label: x.name + ' ' + trim(x.r, 1000) + '%', amt: x.amt }; });
    R.T = T;
    R.total = R.sub + R.ship + (d.incl ? 0 : R.tax); R.net = R.total - R.tax;
    var clean = !R.errs.length;                                                        // follow-on messages only when the lines themselves are right
    if (R.total < 0 && clean) err(t('err_neg'), '', 0, 'price');
    else if (R.total > MAX_MINOR) err(t('err_big', { n: 1 }), '', 0, 'price');
    if (owes(d.type)) {
      var pd = num(d.paid, U); if (pd !== pd || pd < 0) { err(t('err_val', { name: t('paid_l'), v: d.paid }), '#paid'); pd = 0; }
      R.paid = pd || 0; if (R.paid > R.total && clean && R.total >= 0) err(t('err_paid'), '#paid');
      R.links = linked(d); R.balance = R.total - R.paid - R.links.reduce(function (a, x) { return a + x.v; }, 0);
    } else R.balance = 0;
    R.due = dueOf(d); if (R.due && R.due < d.date) err(t('err_date'), '#dueOwn');
    return R;
  }
  function dueOf(d) { return !hasDue(d.type) || !d.dueSel ? '' : d.dueSel === 'own' ? d.dueOwn : addDays(d.date, +d.dueSel); }
  /* receipts and credit notes that name this invoice */
  var refs = null;                                                                   // while the whole list is worked out: papers by the number they name
  function linked(d) {
    var no = low(d.no); if (!no) return [];
    return (refs ? refs['#' + no] || [] : S.docs).filter(function (x) { return (x.type === 'rcpt' || x.type === 'cn') && x.cur === d.cur && low(x.ref) === no; }).map(function (x) { return { type: x.type, no: x.no, v: calc(x).total }; });
  }
  function status(d, R) {
    if (!owes(d.type)) return '';
    if (R.balance <= 0) return 'paid';
    return R.due && R.due < today() ? 'over' : R.balance < R.total ? 'part' : 'open';
  }
  /* what is still missing before it can be saved or printed */
  function missing(d, R) {
    var m = [];
    if (!d.biz.name.trim()) m.push({ text: t('need_name'), sel: '#bName' });
    if (!d.no.trim()) m.push({ text: t('need_no'), sel: '#no' });
    else if (taken(d.no, d.type, d.id)) m.push({ text: t('dup_number', { no: d.no.trim() }), sel: '#no' });
    if (!R.count && !R.errs.length) m.push({ text: t('need_line'), sel: '', i: 0, f: 'desc' });
    d.taxes.forEach(function (x, k) { if (!String(x.rate).trim()) m.push({ text: t('err_rate'), sel: '#rate' + k }); });
    return m;
  }

  /* ================================================================ the paper */
  function docLang() { return S.me.set.en ? 'en' : EDU.lang; }
  function tl(key, vars) {
    if (docLang() !== 'en' || EDU.lang === 'en') return t(key, vars);
    var v = (window.APP_STRINGS.en || {})[key]; if (v == null) return t(key, vars);
    return String(v).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] !== undefined ? vars[k] : m; });
  }
  function showDate(s, lang) {
    var m = s.split('-'); if (ABROAD) return EDU.dayText(m[0], m[1], m[2]);
    return new Date(+m[0], m[1] - 1, +m[2]).toLocaleDateString(EDU.langInfo(lang || docLang()).tag + '-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function bdi(s) { return '<bdi>' + esc(s) + '</bdi>'; }
  function mny(s) { return '<span class="m">' + esc(s) + '</span>'; }
  function box(s, max) {                                                             // an address of forty lines must not push everything off the paper
    var a = String(s).split('\n').map(function (x) { return x.trim(); }).filter(Boolean); if (a.length > max) a = a.slice(0, max - 1).concat(a.slice(max - 1).join(', '));
    return a.map(bdi).join('\n');
  }
  function inkOn(hex) { var v = [1, 3, 5].map(function (i) { var c = parseInt(hex.substr(i, 2), 16) / 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }), L = .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; return { on: L > .36 ? '#15181b' : '#ffffff', title: L > .3 ? '#15181b' : hex }; }
  function sampleDoc() {
    var d = blank(S.draft.type), f = function (n) { return String(EDU.sample(n)); };
    d.no = S.draft.no; d.cur = S.draft.cur; d.date = S.draft.date; d.dueSel = S.draft.dueSel; d.dueOwn = S.draft.dueOwn;
    d.biz = { name: tl('s_biz'), addr: tl('s_biz_addr'), contact: '', taxno: '', pay: tl('s_pay') }; d.cust = { name: tl('s_cust'), addr: tl('s_cust_addr'), contact: '' };
    var hours = tl('s_u1') === 'hours';                                              // the English sample abroad: work by the hour
    d.lines = [newLine({ desc: tl('s_i1'), qty: hours ? '12' : '450', unit: tl('s_u1'), price: f(hours ? 900 : 18), disc: '5' }), newLine({ desc: tl('s_i2'), qty: '3', unit: tl('s_u2'), price: f(hours ? 900 : 2350) }), newLine({ desc: tl('s_i3'), qty: '1', unit: tl('s_u3'), price: f(2500) })];
    d.taxes = []; return d;
  }
  function words(R) { var r = Math.floor(R.total / 100), p = R.total % 100, L = docLang(); return tl(p ? 'words_rs_paise' : 'words_rs').replace('{w}', window.GST_WORDS.say(r, L)).replace('{p}', window.GST_WORDS.before(window.GST_WORDS.say(p, L), L)); }
  /* -> the parts of the paper; paginate() puts them on pages */
  function parts(d, mark) {
    var R = calc(d), C = R.C, P = { rows: [], blocks: [] }, h = [], meta = [], set = S.me.set, title = d.head.trim() ? bdi(d.head.trim()) : esc(tl(KEY[d.type])), name = d.biz.name.trim() || tl('d_your_biz');
    P.wm = mark ? '<div class="s-wm"><span' + (tl(mark).length > 10 ? ' class="long"' : '') + '>' + esc(tl(mark)) + '</span></div>' : '';
    h.push('<div class="s-top"><div class="s-biz">' + (S.me.logo && mark !== 'sample_mark' ? '<img src="' + esc(S.me.logo) + '" alt="">' : '') + '<div><div class="s-name">' + bdi(name) + '</div>' +
      (d.biz.addr.trim() ? '<div class="s-sm">' + box(d.biz.addr, 6) + '</div>' : '') + (d.biz.contact.trim() ? '<div class="s-sm">' + bdi(d.biz.contact.trim()) + '</div>' : '') + (d.biz.taxno.trim() ? '<div class="s-sm">' + bdi(d.biz.taxno.trim()) + '</div>' : '') +
      '</div></div><div class="s-t"><div class="s-h">' + title + '</div>' + (d.no.trim() ? '<div class="s-n">' + bdi(d.no.trim()) + '</div>' : '') + '</div></div>');
    meta.push([tl('doc_date'), showDate(d.date)]);
    if (R.due) meta.push([tl(d.type === 'quote' ? 'valid_till' : 'due_date'), showDate(R.due)]);
    if (d.ref.trim()) meta.push([tl(d.type === 'rcpt' || d.type === 'cn' ? 'ref_inv' : 'ref_l'), d.ref.trim()]);
    if ((d.type === 'rcpt' || d.type === 'cash') && d.by.trim()) meta.push([tl('rc_mode'), d.by.trim()]);
    h.push('<div class="s-mid">' + (d.cust.name.trim() || d.cust.addr.trim() || d.cust.contact.trim() ? '<div class="s-to"><div class="s-l">' + esc(tl(owes(d.type) ? 'bill_to' : 'col_customer')) + '</div>' + (d.cust.name.trim() ? '<div class="s-cn">' + bdi(d.cust.name.trim()) + '</div>' : '') +
      (d.cust.addr.trim() ? '<div class="s-sm">' + box(d.cust.addr, 7) + '</div>' : '') + (d.cust.contact.trim() ? '<div class="s-sm">' + bdi(d.cust.contact.trim()) + '</div>' : '') + '</div>' : '') +
      '<table class="s-meta"><tbody>' + meta.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + bdi(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>');
    P.full = h.join('');
    P.mini = '<div class="s-mid s-mini"><div class="s-to"><b>' + bdi(name) + '</b></div><div class="s-to e"><b>' + title + ' ' + bdi(d.no.trim()) + '</b></div></div>';
    var showTax = R.taxes.length > 0;
    P.cols = '<tr><th>' + esc(tl('d_no')) + '</th><th class="d">' + esc(tl('col_desc')) + '</th><th class="r">' + esc(tl('col_qty')) + '</th>' + (R.hasUnit ? '<th>' + esc(tl('col_unit')) + '</th>' : '') + '<th class="r">' + esc(tl('un_price')) + '</th>' +
      (R.hasDisc ? '<th class="r">' + esc(tl('col_disc')) + '</th>' : '') + (showTax ? '<th class="r">' + esc(tl('tax')) + '</th>' : '') + '<th class="r">' + esc(tl('col_amount')) + '</th></tr>';
    var k = 0;
    R.lines.forEach(function (o, i) {
      if (!o.ok) return; var ln = d.lines[i], tx = o.m.map(function (on, j) { return on ? trim(R.T[j].r, 1000) + '%' : ''; }).filter(Boolean).join(' + ');
      P.rows.push('<tr><td>' + (++k) + '</td><td class="d">' + bdi(ln.desc.trim()) + '</td>' + (o.text ? '<td></td>' + (R.hasUnit ? '<td></td>' : '') + '<td></td>' : '<td class="r">' + mny(trim(o.q, 1000)) + '</td>' + (R.hasUnit ? '<td class="u">' + bdi(ln.unit.trim()) + '</td>' : '') + '<td class="r">' + mny(price(o.p, C)) + '</td>') +
        (R.hasDisc ? '<td class="r">' + (o.discText ? mny(o.discText) : '') + '</td>' : '') + (showTax ? '<td class="r">' + (o.text ? '' : mny(tx)) + '</td>' : '') + '<td class="r">' + (o.text ? '' : mny(money(o.v, C))) + '</td></tr>');
    });
    if (!k) P.rows.push('<tr><td>&nbsp;</td><td class="d"></td><td></td><td></td><td></td></tr>');
    /* totals, with how to pay and the words on the other side */
    var s = [], row = function (a, b, c) { s.push('<div' + (c ? ' class="' + c + '"' : '') + '><span>' + a + '</span><span class="m">' + esc(b) + '</span></div>'); };
    if (R.ship || R.taxes.length) row(esc(tl('subtotal')), money(R.sub, C));
    if (R.ship) row(esc(tl('ship')), money(R.ship, C));
    if (!d.incl) R.taxes.forEach(function (x) { row(bdi(x.label), money(x.amt, C)); });
    row(esc(tl(d.type === 'rcpt' ? 'got' : 'd_total')) + (ABROAD || C.c !== 'INR' ? ' (' + C.c + ')' : ''), cash(R.total, C), 'g');
    if (d.incl && R.taxes.length) { row(esc(tl('net')), money(R.net, C), 'q'); R.taxes.forEach(function (x) { row(esc(tl('tax_in', { name: '@@' })).replace('@@', function () { return bdi(x.label); }), money(x.amt, C), 'q'); }); }
    if (R.paid) row(esc(tl('paid_l')), money(-R.paid, C));
    R.links.forEach(function (x) { row(esc(tl(KEY[x.type])) + ' ' + bdi(x.no), money(-x.v, C)); });
    if (owes(d.type) && (R.paid || R.links.length)) row(esc(tl('bal')), cash(R.balance, C), 'b');
    var left = '';
    if (d.biz.pay.trim() && (owes(d.type) || d.type === 'quote')) left += '<div><div class="s-l">' + esc(tl('pay_l')) + '</div><div class="s-sm">' + box(d.biz.pay, 10) + '</div></div>';
    if (set.words && C.c === 'INR' && R.total > 0 && window.GST_WORDS) left += '<div><div class="s-l">' + esc(tl('amount_words')) + '</div><div>' + esc(words(R)) + '</div></div>';
    P.blocks.push('<div class="s-tot"><div class="s-left">' + left + '</div><div class="s-sum">' + s.join('') + '</div></div>');
    d.notes.trim().split('\n').forEach(function (x, i, a) { if (d.notes.trim()) P.blocks.push('<div class="' + (i ? '' : 's-nt') + '">' + (i ? '' : '<div class="s-l">' + esc(tl('notes')) + '</div>') + '<div class="s-nl">' + bdi(x) + '</div></div>'); });
    if (set.sign) P.blocks.push('<div class="s-sg"><div><div>' + esc(tl('d_for', { name: name })) + '</div><div class="sp"></div><div>' + esc(tl('d_sign')) + '</div></div></div>');
    P.foot = bdi([d.no.trim(), d.biz.name.trim()].filter(Boolean).join(' · ')); P.R = R;
    return P;
  }
  var measureEl = null;
  function sheetOpen(n, tight) {
    var L = docLang(), c = inkOn(S.me.set.color);
    return '<div class="sheet' + (pap() === 'letter' ? ' letter' : '') + (tight ? ' tight' : '') + '" lang="' + L + '" dir="' + (L === 'ur' ? 'rtl' : 'ltr') + '" style="--ac:' + S.me.set.color + ';--ai:' + c.on + ';--act:' + c.title + '"' + (n ? ' data-page="' + n + '"' : '') + '>';
  }
  function pageHtml(P, g, N) {
    var h = sheetOpen(g.n, P.tight) + P.wm + '<div class="pg-b">' + (g.first ? P.full : P.mini);
    if (g.rows.length) h += '<table class="s-tab' + (g.col ? ' fix' : '') + (P.slim ? ' slim' : '') + '">' + g.col + '<thead>' + P.cols + '</thead><tbody>' + g.rows.join('') + '</tbody></table>';
    return h + g.blocks.join('') + '</div><div class="pg-f"><span>' + P.foot + (g.n < N ? ' · ' + esc(tl('d_continued')) : '') + '</span><span>' + (N > 1 ? esc(tl('d_page', { n: g.n, total: N })) : '') + '</span></div></div>';
  }
  /* measures every row at its printed width and fills page after page: headings again on each page, never the totals alone */
  function paginate(P) {
    var a = flow(P); if (a.length < 2) return a;
    P.tight = true; var b = flow(P); return b.length < a.length ? b : a;              // a little closer together when that saves a page
  }
  function flow(P) {
    if (!measureEl) { measureEl = el('div', { class: 'measure', 'aria-hidden': 'true' }); document.body.appendChild(measureEl); }
    var one = { n: 1, first: true, rows: P.rows, blocks: P.blocks, col: '' };
    measureEl.innerHTML = sheetOpen(0, P.tight) + '<div class="pg-b"><div class="x-full">' + P.full + '</div><div class="x-mini">' + P.mini + '</div><table class="s-tab"><thead>' + P.cols + '</thead><tbody>' + P.rows.join('') + '</tbody></table><div>' +
      P.blocks.map(function (b) { return '<div class="x-b" style="display:flow-root">' + b + '</div>'; }).join('') + '</div></div><div class="pg-f"><span>' + P.foot + ' · ' + esc(tl('d_continued')) + '</span><span>1</span></div></div>';
    var H = function (e) { return e.getBoundingClientRect().height; }, M = measureEl.firstChild, tab = M.querySelector('.s-tab');
    P.slim = tab.getBoundingClientRect().width > tab.parentNode.clientWidth + 1; if (P.slim) tab.classList.add('slim');              // very long units and sums together: smaller letters in the table
    var full = H(M), cs = getComputedStyle(M), wide = tab.getBoundingClientRect().width;
    if (wide < 50) { measureEl.innerHTML = ''; return [pageHtml(P, one, 1)]; }          // could not be measured: one flowing page
    var cap = (pap() === 'letter' ? 96 * 11 : 96 * 297 / 25.4) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - H(M.querySelector('.pg-f')) - 20;
    var hf = H(M.querySelector('.x-full')), hm = H(M.querySelector('.x-mini')) + 10, hh = H(tab.tHead), rh = Array.prototype.map.call(tab.tBodies[0].rows, H), bh = Array.prototype.map.call(M.querySelectorAll('.x-b'), H);
    var col = '<colgroup>' + Array.prototype.map.call(tab.tHead.rows[0].cells, function (c) { return '<col style="width:' + (c.getBoundingClientRect().width / wide * 100).toFixed(3) + '%">'; }).join('') + '</colgroup>';
    measureEl.innerHTML = '';
    var pages = [], cur;
    function open(first) { cur = { first: first, rows: [], hs: [], blocks: [], used: first ? hf : hm, col: col }; pages.push(cur); }
    function add(i, html, h) { if (!cur.rows.length) cur.used += hh; cur.rows.push(html); cur.hs.push(h); cur.used += h; }
    open(true);
    P.rows.forEach(function (r, i) { if (cur.rows.length ? cur.used + rh[i] > cap : cur.first && cur.used + hh + rh[i] > cap) open(false); add(i, r, rh[i]); });
    var all = bh.reduce(function (a, x) { return a + x; }, 0), first = all <= cap * .7 ? all : bh[0];      // totals, notes and signature stay together when they are not very long
    P.blocks.forEach(function (b, i) {
      if (cur.used + (i ? bh[i] : first) > cap && (cur.rows.length || cur.blocks.length)) {
        var old = cur; open(false);
        if (!i) { var take = [], th = hh; while (old.rows.length > 1 && take.length < 3 && cur.used + th + old.hs[old.hs.length - 1] + first <= cap) { var x = old.hs.pop(); th += x; take.unshift([old.rows.pop(), x]); } take.forEach(function (y) { add(0, y[0], y[1]); }); }   // the totals take the last lines along
      }
      cur.blocks.push(b); cur.used += bh[i];
    });
    return pages.map(function (g, i) { g.n = i + 1; return pageHtml(P, g, pages.length); });
  }
  function current() { var d = S.draft; if (untouched(d)) return { d: sampleDoc(), mark: 'sample_mark' }; var R = calc(d); return { d: d, mark: R.errs.length || missing(d, R).length ? 'not_ready' : '' }; }
  function sheets() { var x = current(); return paginate(parts(x.d, x.mark)).join(''); }

  var big = false;
  function preview() { $('#sheet').innerHTML = sheets(); fit(); }
  function fit() {
    var w = $('#prevWrap'), p = $('#sheet'), s = p.firstChild; if (!s) return;
    p.style.transform = ''; p.style.width = s.offsetWidth + 'px'; w.style.height = ''; w.classList.toggle('full', big);
    $('#zoomBtn').textContent = t(big ? 'zoom_fit' : 'zoom_full'); var avail = w.clientWidth; if (!avail) return;
    var k = big ? 1 : Math.min(1, avail / s.offsetWidth); if (k < 1) p.style.transform = 'scale(' + k + ')';
    w.style.height = big ? '' : Math.ceil(p.offsetHeight * k) + 'px';
    $('#zoomBtn').hidden = !big && avail >= s.offsetWidth;
  }
  $('#zoomBtn').addEventListener('click', function () { big = !big; fit(); });
  var pt = 0; function later() { clearTimeout(pt); pt = setTimeout(preview, 110); }
  /* a part of the tool comes to the front, or the window changes. On a wide screen the page always stands beside the form, so "Preview" is no part of its own there */
  function wide() { return !!window.matchMedia && window.matchMedia('(min-width: 1180px)').matches; }
  window.addEventListener('resize', function () { if (wide() && $('.edu-views button[data-view="preview"][aria-pressed="true"]')) { EDU.pane.view('tab_details'); return; } fit(); });
  if (window.ResizeObserver) (function () { var was = -1; new ResizeObserver(function () { var n = $('#prevWrap').clientWidth; if (n !== was) { was = n; if (n) fit(); } }).observe($('#prevWrap')); })();        /* help or settings opened beside it: the column becomes narrower without a resize of the window */

  /* ================================================================ the form */
  var BIND = { no: ['', 'no'], date: ['', 'date'], dueSel: ['', 'dueSel'], dueOwn: ['', 'dueOwn'], by: ['', 'by'], ref: ['', 'ref'], head: ['', 'head'], ship: ['', 'ship'], paid: ['', 'paid'], notes: ['', 'notes'],
    bName: ['biz', 'name'], bAddr: ['biz', 'addr'], bContact: ['biz', 'contact'], bTaxno: ['biz', 'taxno'], bPay: ['biz', 'pay'], cName: ['cust', 'name'], cAddr: ['cust', 'addr'], cContact: ['cust', 'contact'] };
  function opt(v, text) { return el('option', { value: v, text: text }); }
  function options(sel, list, v) { sel.textContent = ''; list.forEach(function (x) { sel.appendChild(opt(x[0], x[1])); }); sel.value = v; }
  function fillForm() {
    var d = S.draft, types = TYPES.slice(); if (types.indexOf(d.type) < 0) types.push(d.type);
    options($('#type'), types.map(function (k) { return [k, t(KEY[k])]; }), d.type);
    options($('#dueSel'), [['', t('due_none')]].concat(DUE.map(function (n) { return [n, n === '0' ? t('due_same') : t('day_n', { n: n })]; }), [['own', t('due_own')]]), d.dueSel);
    var first = [S.me.set.cur, homeCur()].concat(FIRST).filter(function (c, i, a) { return a.indexOf(c) === i; }), rest = CODES.filter(function (c) { return first.indexOf(c) < 0; }), cs = $('#cur');
    options(cs, first.concat(rest).map(function (c) { var n = curName(c); return [c, c + (n ? ' · ' + n : '')]; }), d.cur);
    Object.keys(BIND).forEach(function (id) { var b = BIND[id]; $('#' + id).value = b[0] ? d[b[0]][b[1]] : d[b[1]]; });
    $('#incl').value = d.incl ? '1' : '0';
    var box = $('#bizBox'); box.open = !d.biz.name.trim();
    var th = $('#logoThumb'); th.hidden = !S.me.logo; if (S.me.logo) th.src = S.me.logo; else th.removeAttribute('src'); $('#logoDel').hidden = !S.me.logo;
    $('#moreBox').open = !!(d.head.trim() || d.ref.trim() || d.type === 'rcpt' || d.type === 'cn');
    options($('#byList'), [['mode_cash'], ['mode_card'], ['mode_bank'], ['mode_cheque']].concat(ABROAD ? [] : [['mode_upi']]).map(function (k) { return [t(k[0]), '']; }));
    options($('#headList'), t('head_opts').split('|').map(function (x) { return [x.trim(), '']; }));
    $('#noHint').hidden = S.docs.some(function (x) { return x.type === d.type; });
    settingsForm(); byType(); renderLines(); renderTaxes(); lists();
  }
  function byType() {
    var d = S.draft, ty = d.type;
    $('#dueBox').hidden = !hasDue(ty); $('#ownBox').hidden = !hasDue(ty) || d.dueSel !== 'own'; $('#byBox').hidden = ty !== 'rcpt' && ty !== 'cash'; $('#paidRow').hidden = !owes(ty);
    $('#dueLbl').textContent = $('#ownLbl').textContent = t(ty === 'quote' ? 'valid_till' : 'due_date');
    $('#refLbl').textContent = t(ty === 'rcpt' || ty === 'cn' ? 'ref_inv' : 'ref_l'); $('#tTotalL').textContent = t(ty === 'rcpt' ? 'got' : 'd_total');
    $('#head').placeholder = t(KEY[ty]);
    /* India: this tool is for sellers without GST registration, so there are no tax fields (unless an opened paper has some) */
    $('#taxCard').classList.toggle('off', !ABROAD && !d.taxes.length);
  }
  function lists() {
    options($('#custList'), S.names.people.slice().reverse().map(function (p) { return [p.name, '']; }));
    options($('#itemList'), S.names.items.slice().reverse().map(function (i) { return [i.desc, i.price ? i.cur + ' ' + i.price : '']; }));
    options($('#refList'), S.docs.filter(function (d) { return owes(d.type); }).reverse().map(function (d) { return [d.no, d.cust.name]; }));
    var c = $('#memCust'), m = $('#memItem'), li = function (text, sub, kind, i) { return el('li', {}, el('span', { class: 'no-i18n', dir: 'auto', text: text + (sub ? ' · ' + sub : '') }), el('button', { type: 'button', class: 'btn btn-sm btn-danger', text: '✕', 'data-kind': kind, 'data-i': String(i), 'aria-label': t('delete') + ': ' + text, title: t('delete') })); };
    c.textContent = m.textContent = '';
    S.names.people.forEach(function (p, i) { c.appendChild(li(p.name, '', 'people', i)); }); S.names.items.forEach(function (p, i) { m.appendChild(li(p.desc, p.price ? p.cur + ' ' + p.price : '', 'items', i)); });
    $('#memNone').hidden = S.names.people.length + S.names.items.length > 0;
  }
  function field(cls, key, f, v, extra) { var a = { type: 'text', class: 'no-i18n', autocomplete: 'off', value: v, 'data-f': f }; Object.keys(extra || {}).forEach(function (k) { a[k] = extra[k]; }); return el('label', { class: cls }, el('span', { text: t(key) }), el('input', a)); }
  var NUM = { inputmode: 'decimal', dir: 'ltr', class: 'num-in no-i18n' };
  function lineRow(ln, i) {
    var d = S.draft, C = curOf(d.cur), row = el('div', { class: 'ln', 'data-i': String(i) }), n = i + 1, showDisc = ln.disc.trim() || ln.open;
    row.appendChild(field('c-desc', 'col_desc', 'desc', ln.desc, { maxlength: '240', dir: 'auto', list: 'itemList' }));
    row.appendChild(field('c-qty', 'col_qty', 'qty', ln.qty, Object.assign({ maxlength: '16', placeholder: '1' }, NUM)));
    row.appendChild(field('c-unit', 'col_unit', 'unit', ln.unit, { maxlength: '14', dir: 'auto' }));
    row.appendChild(field('c-price', 'un_price', 'price', ln.price, Object.assign({ maxlength: '18' }, NUM)));
    if (showDisc) { var s = el('select', { 'data-f': 'dt', 'aria-label': t('col_disc') }, opt('%', '%'), opt('a', C.s.trim())); s.value = ln.dt; row.appendChild(el('div', { class: 'c-disc' }, field('', 'col_disc', 'disc', ln.disc, Object.assign({ maxlength: '18' }, NUM)), s)); }
    if (d.taxes.length) { var bx = el('div', { class: 'c-tax' }); d.taxes.forEach(function (x, k) { bx.appendChild(el('button', { type: 'button', class: 'chip tx-chip', 'data-tx': String(k) })); }); row.appendChild(bx); }
    row.appendChild(el('div', { class: 'c-foot' }, el('span', { class: 'c-no', text: String(n) }), showDisc ? '' : el('button', { type: 'button', class: 'btn btn-sm', 'data-act': 'disc', text: '% ' + t('col_disc') }), el('span', { class: 'amt no-i18n' }),
      el('button', { type: 'button', class: 'btn btn-sm btn-danger', 'data-act': 'del', text: '✕', 'aria-label': t('del_line', { n: n }), title: t('del_line', { n: n }) })));
    return row;
  }
  function renderLines() { var b = $('#lines'); b.textContent = ''; S.draft.lines.forEach(function (l, i) { b.appendChild(lineRow(l, i)); }); $('#addLine').disabled = S.draft.lines.length >= MAX_LINES; }
  function renderTaxes() {
    var d = S.draft, b = $('#taxes'); b.textContent = '';
    d.taxes.forEach(function (x, k) {
      b.appendChild(el('div', { class: 'tx-row', 'data-k': String(k) }, el('label', {}, el('span', { text: t('tax_name') }), el('input', { type: 'text', id: 'tname' + k, class: 'no-i18n', maxlength: '24', autocomplete: 'off', dir: 'auto', value: x.name })),
        el('label', {}, el('span', { text: t('rate') }), el('input', { type: 'text', id: 'rate' + k, class: 'num-in no-i18n', inputmode: 'decimal', maxlength: '10', autocomplete: 'off', dir: 'ltr', value: x.rate })),
        el('button', { type: 'button', class: 'btn btn-danger', 'data-act': 'deltax', text: '✕', 'aria-label': t('remove') + ': ' + (x.name || t('tax')), title: t('remove') })));
    });
    b.hidden = !d.taxes.length; $('#addTax').parentNode.hidden = d.taxes.length > 1; $('#addTaxTxt').textContent = t(d.taxes.length ? 'tax_add2' : 'tax_add'); $('#inclBox').hidden = !d.taxes.length;
  }
  function chip(b, x, on, name) { b.setAttribute('aria-pressed', String(!!on)); b.textContent = (on ? '✓ ' : '') + (x.name.trim() || t('tax')) + (String(x.rate).trim() ? ' ' + String(x.rate).replace(/%/g, '').trim() + '%' : ''); if (name) b.setAttribute('aria-label', name + ': ' + b.textContent.replace('✓ ', '')); }
  /* taxes with the same name are alternatives: a line has one of them */
  function toggle(tx, k) { var d = S.draft, alt = d.taxes.length === 2 && low(d.taxes[0].name) === low(d.taxes[1].name); if (alt) { var on = k === 0 ? tx[0] : !tx[0] && tx[1]; tx[0] = tx[1] = 0; tx[k] = on ? 0 : 1; } else tx[k] = tx[k] ? 0 : 1; }
  function shown(tx) { var d = S.draft, alt = d.taxes.length === 2 && low(d.taxes[0].name) === low(d.taxes[1].name); return [tx[0], alt && tx[0] ? 0 : tx[1]]; }

  function errorBox(sel, list) {
    var b = $(sel), sig = list.map(function (e) { return e.text + e.sel + e.i + e.f; }).join('|'); if (b.dataset.sig === sig) return;      // the same message is not read out again with every key
    b.dataset.sig = sig; b.textContent = '';
    list.forEach(function (e) { b.appendChild(el('button', { type: 'button', text: e.text, onclick: function () { goTo(e); } })); });
  }
  function fieldOf(e) { return e.sel ? $(e.sel) : $('#lines .ln[data-i="' + (e.i || 0) + '"] input[data-f="' + e.f + '"]'); }
  function goTo(e) { var f = fieldOf(e); if (!f) return; if (e.sel === '#bName') $('#bizBox').open = true; EDU.pane.reveal(f); f.focus(); f.scrollIntoView({ block: 'center' }); }
  var tried = false;
  function dirty() { var o = S.docs.filter(function (x) { return x.id === S.draft.id; })[0]; return o ? JSON.stringify(normDoc(S.draft)) !== JSON.stringify(o) : null; }   // null = never saved
  function refresh() {
    var d = S.draft, R = calc(d), C = R.C, miss = missing(d, R), sample = untouched(d);
    $$('#lines .ln').forEach(function (row, i) {
      var o = R.lines[i] || {}, ln = d.lines[i]; $('.amt', row).textContent = o.ok && !o.text ? cash(o.v, C) : '';
      $$('input[data-f]', row).forEach(function (x) { var bad = !!(o.bad && o.bad[x.dataset.f]); x.classList.toggle('bad', bad); if (bad) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); });
      var on = shown(ln.tx); $$('button[data-tx]', row).forEach(function (b, k) { chip(b, d.taxes[k], on[k], String(i + 1)); });
    });
    ['ship', 'paid', 'rate0', 'rate1', 'dueOwn'].forEach(function (id) { var x = $('#' + id); if (x) x.classList.toggle('bad', R.errs.some(function (e) { return e.sel === '#' + id; })); });
    $('#no').classList.toggle('bad', miss.some(function (m) { return m.sel === '#no'; }));
    var dup = $('#dupBox'), next; dup.textContent = '';
    if (d.no.trim() && taken(d.no, d.type, d.id)) { next = nextNo(d.type, d.id); dup.appendChild(el('span', { text: t('dup_number', { no: d.no.trim() }) + ' ' })); dup.appendChild(el('button', { type: 'button', class: 'btn btn-sm', id: 'useNo', text: t('use_no', { no: next }), onclick: function () { d.no = next; $('#no').value = next; changed(); } })); }
    $('#tSub').textContent = cash(R.sub, C); $('#tTotal').textContent = cash(R.total, C); $('#tBal').textContent = cash(R.balance, C); $('#balRow').hidden = !owes(d.type) || !(R.paid || R.links.length);
    var st = $('#shipTx'), son = shown(d.shipTx); if (st.childNodes.length !== (R.ship ? d.taxes.length : 0)) { st.textContent = ''; if (R.ship) d.taxes.forEach(function (x, k) { st.appendChild(el('button', { type: 'button', class: 'chip tx-chip', 'data-tx': String(k) })); }); }
    $$('button', st).forEach(function (b, k) { chip(b, d.taxes[k], son[k], t('ship')); });
    var tt = $('#tTaxes'), tk = $('#tLinks'), line = function (a, b) { return el('div', { style: 'display:flex;justify-content:space-between;gap:14px' }, el('span', { class: 'no-i18n', dir: 'auto', text: a }), el('span', { class: 'mny no-i18n', text: b })); };
    tt.textContent = tk.textContent = ''; R.taxes.forEach(function (x) { tt.appendChild(line(d.incl ? t('tax_in', { name: x.label }) : x.label, cash(x.amt, C))); }); tt.hidden = !R.taxes.length;
    if (owes(d.type)) R.links.forEach(function (x) { tk.appendChild(line(t(KEY[x.type]) + ' ' + x.no, cash(-x.v, C))); }); tk.hidden = !tk.childNodes.length;
    errorBox('#errs', R.errs.filter(function (e) { return e.sel !== '#dueOwn'; })); errorBox('#errs2', sample ? [] : R.errs.concat(tried ? miss : []));
    if (!R.errs.length && !miss.length) tried = false;
    $('#bizSum').textContent = d.biz.name.trim() ? '· ' + d.biz.name.trim() : '';
    var ch = dirty(), stt = $('#state'); stt.textContent = sample ? '' : ch === null ? t('st_new') : ch ? t('st_chg') : t('st_saved') + ' · ' + d.no;
    $('#sampleNote').hidden = !sample; $('#saveBtn').disabled = ch === false;
    nextActs(ch, d, R); later();
    return R;
  }
  function nextActs(ch, d, R) {
    var a = []; if (ch !== null) {
      a.push(['new', 'b_new']); if (d.type !== 'cn' && d.type !== 'rcpt') a.push(['copy', 'b_copy']);
      if (d.type === 'quote') a.push(['inv', 'to_invoice']);
      if (owes(d.type)) { if (R.balance > 0) a.push(['rcpt', 'b_rcpt']); a.push(['cn', 'b_cn']); }
    } else if (!untouched(d)) a.push(['new', 'b_new']);
    var b = $('#nextActs'), sig = EDU.lang + JSON.stringify(a); if (b.dataset.sig === sig) return; b.dataset.sig = sig; b.textContent = '';
    a.forEach(function (x) { b.appendChild(el('button', { type: 'button', class: 'btn btn-sm', 'data-next': x[0], text: t(x[1]) })); });
  }
  function changed() { worked(); keep(); return refresh(); }

  document.addEventListener('input', function (e) {
    var x = e.target, b = BIND[x.id], d = S.draft; if (!b || !x.closest('#app')) return;
    if (x.id === 'ship' || x.id === 'paid') { d[x.id] = here(x, x.id, e); if (x.id === 'paid') d.was = null; } else if (b[0]) d[b[0]][b[1]] = x.value; else if (x.id !== 'date' && x.id !== 'dueOwn') d[b[1]] = x.value; else if (isDate(x.value)) d[b[1]] = x.value;
    if (b[0] === 'biz') S.me.biz[b[1]] = x.value;                                    // the next invoice starts with these details
    if (x.id === 'dueSel') { if (x.value === 'own' && !d.dueOwn) { d.dueOwn = addDays(d.date, 30); $('#dueOwn').value = d.dueOwn; } byType(); }
    changed();
  });
  $('#date').addEventListener('blur', function () { this.value = S.draft.date; }); $('#dueOwn').addEventListener('blur', function () { this.value = S.draft.dueOwn; });
  /* a remembered customer fills in what is still empty. As long as somebody is typing, the name can become a longer one ("Ravi", then "Ravi Kumar"): what was filled in goes again.
     These run before the listener above, which writes the field itself into the draft and works everything out */
  var guess = null, item = null, byRef = null;
  $('#cName').addEventListener('input', function () {
    var n = low(this.value), c = S.draft.cust, g = guess, p = S.names.people.filter(function (x) { return low(x.name) === n; })[0], set = false; guess = null;
    if (g && g.c === c && c.addr === g.addr && c.contact === g.contact) { c.addr = c.contact = ''; set = true; }
    if (p && !c.addr.trim() && !c.contact.trim()) { c.addr = p.addr; c.contact = p.contact; guess = { c: c, addr: c.addr, contact: c.contact }; set = true; }
    if (set) { $('#cAddr').value = c.addr; $('#cContact').value = c.contact; }
  });
  $('#cName').addEventListener('change', function () { guess = null; });
  $('#ref').addEventListener('input', function () {                                   // a receipt or credit note for a saved invoice: its customer and currency
    var d = S.draft, n = low(this.value), g = byRef; byRef = null; d.ref = this.value; if (d.type !== 'rcpt' && d.type !== 'cn') return;
    if (g && g.d === d) { d.cust = g.cust; d.cur = g.cur; d.lines = g.lines; }
    var v = S.docs.filter(function (x) { return owes(x.type) && low(x.no) === n; })[0];
    if (v && !d.cust.name.trim()) {
      byRef = { d: d, cust: d.cust, cur: d.cur, lines: d.lines }; d.cust = clone(v.cust); d.cur = v.cur;
      if (d.type === 'rcpt' && d.lines.every(lineBlank)) d.lines = [newLine({ desc: tl('pay_for', { no: v.no }), price: bare(calc(v).balance, curOf(v.cur)) })];
    }
    if (g || byRef) fillForm();
  });
  $('#ref').addEventListener('change', function () { byRef = null; });
  $('#type').addEventListener('change', function () {
    var d = S.draft, ty = this.value; if (!isType(ty) || ty === d.type) return;
    if (dirty() !== null) { undoable(t('made', { new: t(KEY[ty]), no: d.no }), function () { S.draft = from(d, ty); }); return; }     // a saved paper stays as it is
    var own = d.no !== d.auto && d.no.trim(); d.type = ty; if (!own) d.no = nextNo(ty, d.id); d.auto = nextNo(ty, d.id); d.dueSel = hasDue(ty) ? S.me.set.due[ty] : ''; if (!owes(ty)) { d.paid = ''; d.was = null; } fillForm(); changed();
  });
  $('#cur').addEventListener('change', function () { S.draft.cur = this.value; renderLines(); changed(); });
  $('#incl').addEventListener('change', function () { S.draft.incl = this.value === '1'; changed(); });

  $('#lines').addEventListener('input', function (e) {
    var x = e.target, row = x.closest('.ln'), f = x.dataset.f; if (!row || !f) return;
    var ln = S.draft.lines[+row.dataset.i], g = item; ln[f] = f === 'qty' || f === 'price' || (f === 'disc' && ln.dt === 'a') ? here(x, f, e) : x.value;
    if (f === 'disc' && /%/.test(x.value) && ln.dt !== '%') { ln.dt = '%'; $('select', row).value = '%'; }
    if (f === 'desc') {                                                              // a remembered item brings its price
      var set = false; item = null; if (g && g.ln === ln && ln.price === g.price) { ln.price = ''; if (g.unit && ln.unit === g.unit) ln.unit = ''; set = true; }
      var it = ln.price.trim() ? null : S.names.items.filter(function (y) { return low(y.desc) === low(x.value) && y.cur === S.draft.cur; })[0];
      if (it) { item = { ln: ln, price: it.price, unit: ln.unit.trim() ? '' : it.unit }; ln.price = it.price; if (item.unit) ln.unit = item.unit; set = true; }
      if (set) { $('input[data-f="price"]', row).value = ln.price; $('input[data-f="unit"]', row).value = ln.unit; }
    }
    changed();
  });
  $('#lines').addEventListener('click', function (e) {
    var b = e.target.closest('button'), row = e.target.closest('.ln'); if (!b || !row) return; var i = +row.dataset.i, ln = S.draft.lines[i];
    if (b.dataset.tx) { toggle(ln.tx, +b.dataset.tx); changed(); }
    else if (b.dataset.act === 'disc') { ln.open = true; var r = lineRow(ln, i); row.replaceWith(r); refresh(); $('input[data-f="disc"]', r).focus(); }
    else if (b.dataset.act === 'del') {
      var go = function () { S.draft.lines.splice(i, 1); if (!S.draft.lines.length) S.draft.lines.push(newLine()); };
      if (lineBlank(ln)) { go(); renderLines(); changed(); } else undoable(t('deleted') + ': ' + (ln.desc.trim() || i + 1), go);
    }
  });
  $('#lines').addEventListener('change', function (e) { if (e.target.dataset.f === 'desc') item = null; });
  $('#lines').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.dataset.f === 'price') { e.preventDefault(); addLine(); } });
  function addLine() { if (S.draft.lines.length >= MAX_LINES) return; var last = S.draft.lines[S.draft.lines.length - 1]; S.draft.lines.push(newLine({ tx: last ? shown(last.tx).map(Number) : [1, 1] })); renderLines(); changed(); $$('#lines input[data-f="desc"]').pop().focus(); }
  $('#addLine').addEventListener('click', addLine);
  $('#shipTx').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { toggle(S.draft.shipTx, +b.dataset.tx); changed(); } });

  $('#addTax').addEventListener('click', function () { var d = S.draft, k = d.taxes.length; if (k > 1) return; d.taxes.push({ name: taxName(k), rate: '' }); byType(); renderTaxes(); renderLines(); changed(); $('#' + (d.taxes[k].name ? 'rate' : 'tname') + k).focus(); });
  $('#taxes').addEventListener('input', function (e) { var x = e.target, k = +x.closest('.tx-row').dataset.k; S.draft.taxes[k][/^rate/.test(x.id) ? 'rate' : 'name'] = x.value; changed(); });
  $('#taxes').addEventListener('click', function (e) {
    var b = e.target.closest('button'), d = S.draft, k; if (!b) return; k = +b.closest('.tx-row').dataset.k; d.taxes.splice(k, 1); if (!k) d.lines.concat([{ tx: d.shipTx }]).forEach(function (l) { l.tx[0] = l.tx[1]; l.tx[1] = 1; });
    renderTaxes(); renderLines(); $('#shipTx').textContent = ''; changed();
  });

  /* logo: made smaller, kept only on this device */
  $('#logoPick').addEventListener('click', function () {
    EDU.pickFile('image/png,image/jpeg,image/webp').then(function (f) {
      if (!f) return; var rd = new FileReader(), bad = function () { EDU.toast(t('img_bad')); };
      rd.onload = function () {
        var img = new Image(); img.onerror = bad;
        img.onload = function () {
          var k = Math.min(1, 420 / img.width, 210 / img.height), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k)), c = document.createElement('canvas'); c.width = w; c.height = h;
          var g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h); var data = c.toDataURL('image/png');
          if (data.length > 160000) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); data = c.toDataURL('image/jpeg', .85); }
          var old = S.me.logo; S.me.logo = data; if (store.set('me', S.me) === false) { S.me.logo = old; store.set('me', S.me); EDU.toast(t('full'), 6000); }
          var open = $('#bizBox').open; fillForm(); $('#bizBox').open = open; changed();
        };
        img.src = String(rd.result);
      };
      rd.onerror = bad; rd.readAsDataURL(f);
    });
  });
  $('#logoDel').addEventListener('click', function () { undoable(t('deleted') + ': ' + t('logo'), function () { S.me.logo = ''; }); $('#bizBox').open = true; });

  /* ================================================================ undo: a copy of everything from before. What was typed since is never lost: a change of the
     list (list = true) goes back alone; otherwise the two copies change places and a second touch brings the typed text back */
  var before = null;
  function undoable(msg, fn, list) { before = { S: clone(S), list: !!list, typed: false, at: Date.now() }; fn(); $('#undoT').textContent = msg; $('#undo').hidden = false; var ok = saveAll(); fillForm(); refresh(); renderDocs(); if (!ok) EDU.toast(t('full'), 6000); }
  $('#undoBtn').addEventListener('click', function () {
    var b = before; if (!b) return; forget();
    if (b.typed && b.list) { S.docs = b.S.docs; if (S.draft.id === b.S.draft.id) { S.draft.paid = b.S.draft.paid; S.draft.was = b.S.draft.was; } }
    else { if (b.typed) { before = { S: clone(S), list: false, typed: false, at: Date.now() }; $('#undo').hidden = false; } S = b.S; }
    saveAll(); fillForm(); refresh(); renderDocs();
  });
  function worked() { if (!before) return; before.typed = true; if (Date.now() - before.at > 20000) forget(); }      // somebody goes on writing: the bar goes out of the way
  function forget() { before = null; $('#undo').hidden = true; }

  /* ================================================================ save, print, make a new one */
  function remember(d) {
    if (d.cust.name.trim()) { S.names.people = S.names.people.filter(function (p) { return low(p.name) !== low(d.cust.name); }); S.names.people.push(clone(d.cust)); if (S.names.people.length > 1000) S.names.people.shift(); }
    if (d.type !== 'rcpt') d.lines.forEach(function (l) { if (!l.desc.trim() || !l.price.trim() || l.desc.length > 160) return; S.names.items = S.names.items.filter(function (i) { return low(i.desc) !== low(l.desc) || i.cur !== d.cur; }); S.names.items.push({ desc: l.desc.trim(), unit: l.unit.trim(), price: plain(l.price) || l.price.trim(), cur: d.cur }); if (S.names.items.length > 1000) S.names.items.shift(); });
    var s = S.me.set; s.cur = d.cur; if (d.type !== 'rcpt' && d.type !== 'cn') { if (TYPES.indexOf(d.type) >= 0) s.type = d.type; s.taxes = clone(d.taxes); s.incl = d.incl; } if (hasDue(d.type) && d.dueSel !== 'own') s.due[d.type] = d.dueSel;
  }
  /* true = saved, false = something is missing or wrong, null = the device has no more room (printing still works) */
  function saveDoc() {
    var d = S.draft, R = calc(d), all = R.errs.concat(missing(d, R)); tried = true;
    if (all.length) { refresh(); EDU.toast(untouched(d) ? t('need_name') + ' · ' + t('need_line') : all[0].text, 5000); goTo(all[0]); return false; }
    d.no = d.no.trim(); $('#no').value = d.no;
    var old = clone({ docs: S.docs, names: S.names, me: S.me }), i = S.docs.findIndex(function (x) { return x.id === d.id; }), c = normDoc(d);
    if (i >= 0) { var was = S.docs[i]; if (owes(d.type) && low(was.no) !== low(d.no)) S.docs.forEach(function (x) { if ((x.type === 'rcpt' || x.type === 'cn') && low(x.ref) === low(was.no)) x.ref = d.no; }); S.docs[i] = c; } else S.docs.push(c);
    remember(d); forget();
    if (!saveAll()) { S.docs = old.docs; S.names = old.names; S.me = old.me; saveAll(); refresh(); renderDocs(); EDU.toast(t('full'), 8000); return null; }
    lists(); $('#noHint').hidden = true; refresh(); renderDocs(); return true;
  }
  $('#saveBtn').addEventListener('click', function () { if (saveDoc()) EDU.toast(t('saved_as', { no: S.draft.no })); });
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && !e.altKey && low(e.key) === 's') { e.preventDefault(); if (saveDoc()) EDU.toast(t('saved_as', { no: S.draft.no })); } });

  var rule = el('style', { id: 'pageRule' }), oldTitle = ''; document.head.appendChild(rule);
  /* the paper: abroad one choice for all tools (EDU.paper), in India the one of this tool */
  function pap() { return EDU.paper.pick(S.me.set.paper); }
  function pageRule() { rule.textContent = '@page { size: ' + (pap() === 'letter' ? '8.5in 11in' : 'A4') + '; margin: 12mm; }'; }
  function buildPrint() {
    pageRule(); $('#printRoot').innerHTML = sheets(); var d = S.draft, name = (untouched(d) ? t('sample_mark') : [d.no.trim(), d.cust.name.trim()].filter(Boolean).join(' ')).replace(/[\/\\:*?"<>|\n]+/g, '-');
    if (!oldTitle) oldTitle = document.title; if (name) document.title = name;                                        // the browser offers it as the name of the PDF
  }
  window.addEventListener('beforeprint', buildPrint);
  window.addEventListener('afterprint', function () { if (oldTitle) document.title = oldTitle; oldTitle = ''; });                 // the pages stay where they are: some phones say "afterprint" while they are still being drawn
  $('#printBtn').addEventListener('click', function () { if (saveDoc() === false) return; buildPrint(); window.print(); });

  /* a new paper from another one. type = the same: the next one for the same customer */
  function from(src, type) {
    var d = normDoc(clone(src)), same = type === src.type, gap = src.dueSel === 'own' && src.dueOwn ? Math.max(0, daysBetween(src.date, src.dueOwn)) : 0; d.id = uid(); d.type = type; d.date = today(); d.paid = ''; d.was = null; d.biz = clone(S.me.biz); if (!same) d.head = '';
    d.dueSel = !hasDue(type) ? '' : same ? src.dueSel : S.me.set.due[type]; d.dueOwn = d.dueSel === 'own' ? addDays(d.date, gap) : ''; d.ref = same ? '' : src.no;
    if (type === 'rcpt') { d.lines = [newLine({ desc: tl('pay_for', { no: src.no }), price: bare(owes(src.type) ? calc(src).balance : calc(src).total, curOf(src.cur)) })]; d.taxes = []; d.ship = ''; d.notes = ''; d.incl = false; }
    d.no = d.auto = nextNo(type, d.id); return d;
  }
  function start(what, src) {
    tried = false; var d = src || S.draft;
    if (what === 'new') undoable(t('started'), function () { S.draft = blank(S.me.set.type); });
    else { var ty = what === 'copy' ? d.type : what === 'inv' ? (S.me.set.type === 'bill' || S.me.set.type === 'inv' ? S.me.set.type : HOME) : what, n = from(d, ty); undoable(t('made', { new: t(KEY[ty]) + ' ' + n.no, no: d.no }), function () { S.draft = n; }); }
    EDU.pane.reveal('#type'); $('#type').focus({ preventScroll: true }); window.scrollTo(0, 0);
  }
  $('#nextActs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) start(b.dataset.next); });
  $('#toItems').addEventListener('click', function () { EDU.pane.reveal('#lines'); window.scrollTo(0, 0); }); $('#toPrev').addEventListener('click', function () { EDU.pane.reveal('#side'); window.scrollTo(0, 0); fit(); });

  /* ================================================================ the list */
  var show = 'all', whole = false;
  function found() {
    refs = {}; S.docs.forEach(function (x) { if (x.type === 'rcpt' || x.type === 'cn') { var k = '#' + low(x.ref); (refs[k] = refs[k] || []).push(x); } });
    var q = low($('#find').value), r = S.docs.slice().reverse().map(function (d) { var R = calc(d); return { d: d, R: R, st: status(d, R) }; }).filter(function (x) { return (show === 'all' || (show === 'open' ? x.st === 'open' || x.st === 'part' || x.st === 'over' : x.st === show)) && (!q || low(x.d.no + ' ' + x.d.cust.name + ' ' + x.d.ref).indexOf(q) >= 0); });
    refs = null; return r;
  }
  var STK = { paid: ['paid', 'success'], over: ['f_overdue', 'danger'], part: ['part', 'accent'], open: ['f_open', ''] };
  function renderDocs() {
    var f = $('#filters'), box = $('#docs'), all = S.docs.length, list = found(); f.textContent = box.textContent = '';
    f.hidden = !S.docs.some(function (d) { return owes(d.type); }); $('#find').hidden = all < 6; $('#csvBtn').hidden = !list.length;
    [['all', 'filter_all'], ['open', 'f_open'], ['over', 'f_overdue'], ['paid', 'paid']].forEach(function (x) { f.appendChild(el('button', { type: 'button', class: 'chip', 'aria-pressed': String(show === x[0]), text: t(x[1]), onclick: function () { show = x[0]; renderDocs(); } })); });
    var sums = {}; list.forEach(function (x) { if (x.st && x.R.balance > 0) sums[x.d.cur] = (sums[x.d.cur] || 0) + x.R.balance; });
    var keys = Object.keys(sums).sort(), g = $('#toGet'); g.hidden = !keys.length; g.textContent = ''; if (keys.length) { g.appendChild(el('span', { text: t('to_get') + ': ' })); keys.forEach(function (c, i) { g.appendChild(el('strong', { class: 'mny no-i18n', text: cash(sums[c], curOf(c)) + (keys.length > 1 && SIGNS[c] ? ' ' + c : '') })); if (i < keys.length - 1) g.appendChild(document.createTextNode(' · ')); }); }
    $('#noDocs').textContent = all ? list.length ? '' : t('none_f') : t('none_yet');
    if (!whole && list.length > 100) { box.appendChild(el('div', { id: 'restDocs' }, el('button', { type: 'button', class: 'btn', text: t('filter_all') + ' (' + list.length + ')', onclick: function () { whole = true; renderDocs(); } }))); }
    list.slice(0, whole ? list.length : 100).forEach(function (x) {
      var d = x.d, R = x.R, s = STK[x.st], b = function (act, key, cls) { return el('button', { type: 'button', class: 'btn btn-sm' + (cls || ''), 'data-act': act, text: t(key) }); };
      box.insertBefore(el('div', { class: 'doc', 'data-id': d.id },
        el('button', { type: 'button', class: 'doc-main', 'data-act': 'open' }, el('b', { class: 'no-i18n', dir: 'auto', text: d.no }), el('b', { class: 'r mny no-i18n', text: cash(R.total, R.C) }),
          el('span', { class: 'who no-i18n', dir: 'auto', text: d.cust.name.trim() }), el('span', { class: 'r' }, s ? el('span', { class: 'badge ' + s[1], text: t(s[0]) }) : ''),
          el('span', { class: 'small muted' }, t(KEY[d.type]) + ' · ' + showDate(d.date, EDU.lang)), el('span', { class: 'r small muted' }, x.st === 'part' || (x.st === 'over' && R.balance < R.total) ? t('bal') + ' ' : '', x.st === 'part' || (x.st === 'over' && R.balance < R.total) ? el('span', { class: 'mny no-i18n', text: cash(R.balance, R.C) }) : '')),
        el('div', { class: 'doc-acts' }, b('open', 'open'), owes(d.type) ? R.balance > 0 ? b('pay', 'mark_paid') : R.paid && (d.was !== null || !R.links.length) ? b('unpay', 'mark_open') : '' : d.type === 'quote' ? b('inv', 'to_invoice') : '', d.type === 'rcpt' || d.type === 'cn' ? '' : b('copy', 'b_copy'),
          el('button', { type: 'button', class: 'btn btn-sm btn-danger', 'data-act': 'del', text: '✕', 'aria-label': t('delete') + ' ' + d.no, title: t('delete') }))), $('#restDocs'));
    });
  }
  $('#find').addEventListener('input', renderDocs);
  $('#docs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]'); if (!b) return; var id = b.closest('.doc').dataset.id, i = S.docs.findIndex(function (x) { return x.id === id; }), d = S.docs[i], act = b.dataset.act; if (!d) return;
    if (act === 'open') { var o = S.draft, lost = dirty() !== false && (!o.lines.every(lineBlank) || !!o.notes.trim() || CUST.some(function (f) { return o.cust[f[0]].trim(); })); if (lost) undoable(t('st_open', { no: d.no }), function () { S.draft = clone(d); }); else { forget(); S.draft = clone(d); keepNow(); fillForm(); refresh(); } tried = false; EDU.pane.reveal(wide() ? '#type' : '#side'); window.scrollTo(0, 0); preview(); }
    else if (act === 'pay' || act === 'unpay') undoable(d.no + ': ' + t(act === 'pay' ? 'paid' : 'f_open'), function () { var R = calc(d), rest = R.total - R.links.reduce(function (a, x) { return a + x.v; }, 0), same = S.draft.id === id && dirty() === false; if (act === 'pay') { d.was = d.paid; d.paid = bare(rest, R.C); } else { d.paid = d.was || ''; d.was = null; } if (same) S.draft = clone(d); else if (S.draft.id === id) { S.draft.paid = d.paid; S.draft.was = d.was; } }, true);
    else if (act === 'del') undoable(t('deleted') + ': ' + d.no, function () { S.docs.splice(i, 1); if (S.draft.id === id) S.draft = blank(S.me.set.type); }, true);
    else start(act, d);
  });
  function cell(v) { v = String(v); return /^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v) ? "'" + v : v; }
  function csvRows() {
    var rows = [['doc_type', 'doc_no', 'doc_date', 'due_date', 'col_customer', 'ref_l', 'currency', 'subtotal', 'ship', 'tax', 'd_total', 'paid_l', 'bal', 'col_status'].map(function (k) { return t(k); })];
    found().forEach(function (x) { var d = x.d, R = x.R, C = R.C, w = owes(d.type); rows.push([d.head.trim() || t(KEY[d.type]), d.no, d.date, R.due, d.cust.name.trim(), d.ref.trim(), d.cur, bare(R.sub, C), bare(R.ship, C), bare(R.tax, C), bare(R.total, C), w ? bare(R.total - R.balance, C) : '', w ? bare(R.balance, C) : '', x.st ? t(STK[x.st][0]) : ''].map(cell)); });
    return rows;
  }
  $('#csvBtn').addEventListener('click', function () { EDU.download('invoices-' + today() + '.csv', EDU.csv.stringify(csvRows()), 'text/csv'); });

  /* ================================================================ settings, remembered names, backup */
  var SW = ['#1d4f5c', '#1f3a8a', '#0f766e', '#166534', '#7c2d12', '#9d174d', '#5b21b6', '#15181b'];
  function settingsForm() {
    var s = S.me.set, b = $('#sw'), own = SW.indexOf(s.color) < 0; b.textContent = '';
    SW.forEach(function (c, i) { b.appendChild(el('button', { type: 'button', style: 'background:' + c, 'aria-pressed': String(c === s.color), 'aria-label': t('theme_label') + ' ' + (i + 1), 'data-c': c })); });
    b.appendChild(el('input', { type: 'color', id: 'ownCol', value: s.color, 'aria-label': t('own'), title: t('own'), class: own ? 'on' : '' }));
    $('#paper').value = pap(); $('#mode').value = S.draft.mode; $('#sign').checked = s.sign; $('#words').checked = s.words; $('#enLabels').checked = s.en;
    $('#enBox').hidden = EDU.lang === 'en'; $('#wordsBox').hidden = ABROAD && S.draft.cur !== 'INR'; $('#rndBox').hidden = !ABROAD && !S.draft.taxes.length;
  }
  function setDone(k) { if (before) before.S.me.set[k] = S.me.set[k]; store.set('me', S.me); settingsForm(); pageRule(); refresh(); }           // taking back something older leaves this setting alone
  $('#sw').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { S.me.set.color = b.dataset.c; setDone('color'); } });
  $('#sw').addEventListener('input', function (e) { if (e.target.id === 'ownCol') { S.me.set.color = e.target.value; if (before) before.S.me.set.color = e.target.value; store.set('me', S.me); $$('#sw button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); refresh(); } });
  $('#paper').addEventListener('change', function () { var v = this.value === 'letter' ? 'letter' : 'a4'; EDU.paper.set(v); if (pap() !== v) S.me.set.paper = v; setDone('paper'); });
  EDU.paper.onChange(function () { if ($('#paper').value !== pap()) setDone('paper'); });        // chosen in another tool
  $('#mode').addEventListener('change', function () { S.draft.mode = S.me.set.mode = this.value === 'line' ? 'line' : 'total'; keep(); setDone('mode'); });
  $('#sign').addEventListener('change', function () { S.me.set.sign = this.checked; setDone('sign'); }); $('#words').addEventListener('change', function () { S.me.set.words = this.checked; setDone('words'); }); $('#enLabels').addEventListener('change', function () { S.me.set.en = this.checked; setDone('en'); });
  $('.mem').addEventListener('click', function (e) { var b = e.target.closest('button[data-kind]'); if (!b) return; var k = b.dataset.kind, x = S.names[k][+b.dataset.i]; if (x) undoable(t('deleted') + ': ' + (x.name || x.desc), function () { S.names[k].splice(+b.dataset.i, 1); }); });

  function backupText() { return JSON.stringify({ app: SLUG, version: 1, saved: new Date().toISOString(), me: S.me, names: S.names, docs: S.docs, draft: S.draft }, null, 1); }
  $('#bkSave').addEventListener('click', function () { EDU.download('invoice-backup-' + today() + '.json', backupText(), 'application/json'); });
  $('#bkOpen').addEventListener('click', function () {
    EDU.pickFile('.json,application/json').then(function (f) {
      if (!f) return null;
      return EDU.readText(f).then(function (txt) {
        var x = null; try { x = JSON.parse(txt); } catch (e) { }
        if (!x || x.app !== SLUG || !Array.isArray(x.docs)) { EDU.toast(t('restore_bad'), 5000); return; }
        undoable(t('restore_ok', { n: x.docs.length }), function () { S = { me: normMe(x.me), names: normNames(x.names), docs: normDocs(x.docs), draft: null }; S.draft = x.draft && typeof x.draft === 'object' ? normDoc(x.draft) : blank(S.me.set.type); });
      });
    }).catch(function () { EDU.toast(t('restore_bad'), 5000); });
  });

  /* ================================================================ first picture, language */
  function links() {
    var g = $('#gstLine'), c = $('#calcLink'); g.textContent = c.textContent = '';
    if (!ABROAD) g.appendChild(el('a', { href: EDU.pageHref('apps/gst-invoice-maker/'), text: t('gst_line') })); else c.appendChild(el('a', { href: EDU.pageHref('apps/gst-calculator/'), text: t('tax_calc') }));
    g.hidden = ABROAD; c.hidden = !ABROAD;
  }
  /* a draft left untouched yesterday gets today's date and the next free number */
  (function () { var d = S.draft; if (dirty() === null && d.lines.every(lineBlank) && d.date < today()) { d.date = today(); if (d.no === d.auto) d.no = d.auto = nextNo(d.type, d.id); } })();
  links(); pageRule(); fillForm(); refresh(); renderDocs(); preview();
  EDU.onLang(function () { links(); $('#nextActs').dataset.sig = ''; var o = $('#bizBox').open; fillForm(); $('#bizBox').open = o; refresh(); renderDocs(); preview(); });

  window.__appTest = { state: function () { return S; }, calc: calc, norm: normDoc, plain: plain, num: num, money: money, cash: cash, curOf: curOf, plusOne: plusOne, nextNo: nextNo, status: status, csv: csvRows, sheets: sheets, buildPrint: buildPrint, backup: backupText,
    put: function (d) { S.draft = normDoc(d); fillForm(); refresh(); preview(); }, codes: CODES };
})();
