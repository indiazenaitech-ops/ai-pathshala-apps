/* CSV Data Cleaner outside India (AGENTS.md "Outside India"): window.DCL_WORLD, only there. Phone numbers by the rule of the chosen country, any currency sign, decimal point or comma,
   day first or month first (asked, with what the column itself shows), dates written the way the country writes them, and a messy sample from that country.
   Loaded after strings.js and content.js, before clean.js and app.js. No browser parts here but Intl: clean.js uses these functions for every cell. */
(function () {
  'use strict';
  if (!window.EDU || !EDU.abroad) return;
  var R = EDU.region, X = window.APP_WORLD, US = R.tag === 'en-US', NANP = R.tel === '1';
  /* texts: APP_WORLD is written for the United States; <key>_x = everywhere else ("Standardise", "full stop") */
  Object.keys(X).forEach(function (k) { if (/_x$/.test(k) && !US) X[k.slice(0, -2)] = X[k]; });
  /* another language abroad: its own words where they are right here too, the rest in English */
  var OWN = ' st_date sep_dot r_changed r_removed r_added r_deleted tip2 tip4 w_dataset ';
  Object.keys(window.APP_STRINGS).forEach(function (L) {
    Object.keys(X).forEach(function (k) { if (L === 'en' || !window.APP_STRINGS[L][k] || OWN.indexOf(' ' + k + ' ') < 0) window.APP_STRINGS[L][k] = X[k]; });
  });

  /* ---------------- how the country writes a date (the browser knows): order, separator, names of the months ---------------- */
  var lang = 'en', order = US ? 'mdy' : 'dmys', MONTH = {}, EN_MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  try {
    lang = new Intl.Locale('und-' + R.c).maximize().language || 'en';
    var parts = new Intl.DateTimeFormat(lang + '-' + R.c + '-u-ca-gregory-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(2026, 2, 5));
    var first = parts.filter(function (p) { return p.type !== 'literal'; })[0].type, sep = (parts.filter(function (p) { return p.type === 'literal' && /[.\/-]/.test(p.value); })[0] || { value: '/' }).value;
    if (!US) order = first === 'year' ? 'ymd' : sep.indexOf('.') >= 0 ? 'dmyp' : sep.indexOf('-') >= 0 ? 'dmy' : 'dmys';
    ['long', 'short'].forEach(function (w) {
      ['', 'en-'].forEach(function (pre) {
        for (var i = 0; i < 12; i++) {
          var f = new Intl.DateTimeFormat((pre ? 'en' : lang) + '-u-ca-gregory-nu-latn', { month: w, day: 'numeric' }).formatToParts(new Date(2026, i, 5));
          f.forEach(function (p) { if (p.type === 'month') { var n = p.value.toLowerCase().replace(/\./g, ''); if (/^\p{L}{3,}$/u.test(n) && !MONTH[n]) MONTH[n] = EN_MONTHS[i]; } });
        }
      });
    });
  } catch (e) { }
  /* "12. März 2026", "5 de marzo de 2026" -> English month names, which the date reader knows; "2026. 3. 9.", "5. 3. 2026" and "2026年3月9日" -> without the spaces and signs */
  function englishDate(t) {
    t = t.replace(/^(\d{4})(?:\. ?|[年년] ?)(\d{1,2})(?:\. ?|[月월] ?)(\d{1,2})[.日일]?$/, '$1-$2-$3').replace(/^(\d{1,2})\. ?(\d{1,2})\. ?(\d{4}|\d{2})\.?$/, '$1.$2.$3');
    if (!/\p{L}/u.test(t)) return t;
    if (lang === 'es' || lang === 'pt') t = t.replace(/ (?:de|del|do) (?=\S)/gi, ' ');
    return t.replace(/^1er\b/, '1').replace(/\p{L}{3,}/gu, function (w) { return MONTH[w.toLowerCase()] || w; });
  }
  /* what a column of dates can tell: how many can only be day first, only month first, both */
  function dateEvidence(values) {
    var o = { d: 0, m: 0, both: 0 };
    values.forEach(function (v) {
      var m = /^\s*(\d{1,2})[-\/.] ?(\d{1,2})[-\/.] ?(\d{4}|\d{2})(?!\d)/.exec(v == null ? '' : v); if (!m) return;
      var a = +m[1], b = +m[2]; if (a > 12 && b > 12 || !a || !b || a > 31 || b > 31) return;
      if (a > 12) o.d++; else if (b > 12) o.m++; else if (a !== b) o.both++;
    });
    return o;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var DATE = {
    ymd: { re: /^(\d{4})-(\d{2})-(\d{2})$/, at: [1, 2, 3], out: function (o) { return o.y + '-' + pad(o.m) + '-' + pad(o.d); } },
    mdy: { re: /^(\d{2})\/(\d{2})\/(\d{4})$/, at: [3, 1, 2], out: function (o) { return pad(o.m) + '/' + pad(o.d) + '/' + o.y; } },
    dmys: { re: /^(\d{2})\/(\d{2})\/(\d{4})$/, at: [3, 2, 1], out: function (o) { return pad(o.d) + '/' + pad(o.m) + '/' + o.y; } },
    dmyp: { re: /^(\d{2})\.(\d{2})\.(\d{4})$/, at: [3, 2, 1], out: function (o) { return pad(o.d) + '.' + pad(o.m) + '.' + o.y; } },
    dmy: { re: /^(\d{2})-(\d{2})-(\d{4})$/, at: [3, 2, 1], out: function (o) { return pad(o.d) + '-' + pad(o.m) + '-' + o.y; } }
  };

  /* ---------------- numbers: only a really ambiguous one (1.234 or 1,234) needs to know which sign is the decimal sign ---------------- */
  function plainNumber(t, dec) {
    t = t.replace(/[\s'’]/g, '');
    if (!/^\d*[\d.,]*$/.test(t) || !/\d/.test(t)) return null;
    var dot = t.lastIndexOf('.'), com = t.lastIndexOf(','), whole = t, frac = '';
    function groups(s, g) { return s.indexOf(g) < 0 ? /^\d*$/.test(s) : (g === ',' ? /^\d{1,3}(,\d{3})+$|^\d{1,2}(,\d{2})*,\d{3}$/ : /^\d{1,3}(\.\d{3})+$/).test(s); }
    if (dot >= 0 && com >= 0) {
      var last = Math.max(dot, com), g = dot > com ? ',' : '.'; whole = t.slice(0, last); frac = t.slice(last + 1);
      if (!/^\d*$/.test(frac) || !groups(whole, g)) return null;
    } else if (dot >= 0 || com >= 0) {
      var s = dot >= 0 ? '.' : ',', p = t.split(s);
      if (p.length > 2) { if (!groups(t, s)) return null; }
      else if (!(p[1].length === 3 && p[0].length >= 1 && p[0].length <= 3 && p[0].charAt(0) !== '0' && s !== (dec === 'comma' ? ',' : '.'))) { whole = p[0]; frac = p[1]; }
    }
    var n = parseFloat((whole.replace(/[.,]/g, '') || '0') + '.' + (frac || '0'));
    return isFinite(n) ? n : null;
  }
  var UNITS = [[/(?:\d|\s)(k|thousand|tsd|tys)\.?$/i, 1e3], [/(?:\d|\s)(m|mn|mio|mill|millions?|millionen|millones)\.?$/i, 1e6], [/(?:\d|\s)(bn|billions?|mrd|milliarden)\.?$/i, 1e9], [/(?:\d|\s)([万萬만])$/, 1e4], [/(?:\d|\s)([億亿억])$/, 1e8]];
  if (/^(BD|NP|PK|LK|BT)$/.test(R.c)) UNITS.push([/(?:\d|\s)(lakhs?|lacs?)$/i, 1e5], [/(?:\d|\s)(crores?)$/i, 1e7]);        /* these countries count this way too */
  var SIGNS = [R.s, R.cur, 'kr', 'Kč', 'zł', 'Ft', 'lei', 'Fr', 'CHF', 'SFr', 'RM', 'Rp', 'KSh', 'TSh', 'USh', 'Rs', 'лв', 'дин', 'ден', 'руб', 'TL', 'Dhs', 'Dh', 'DH', 'SR', 'QR', 'KD', 'BD', 'JD', 'Bs', 'Gs', 'Lek', 'AED', 'ARS', 'AUD', 'BRL', 'CAD', 'CLP', 'CNY', 'COP', 'CZK', 'DKK', 'EGP', 'EUR', 'GBP', 'HKD', 'HUF', 'IDR', 'ILS', 'INR', 'JPY', 'KES', 'KRW', 'MXN', 'MYR', 'NGN', 'NOK', 'NZD', 'PEN', 'PHP', 'PKR', 'PLN', 'QAR', 'RON', 'RUB', 'SAR', 'SEK', 'SGD', 'THB', 'TRY', 'TWD', 'UAH', 'USD', 'VND', 'ZAR', '円', '元', '원'].concat({ NG: ['N'], EG: ['LE', 'L.E'], BD: ['Tk'], PH: ['P', 'Php'], GH: ['GHC'] }[R.c] || []);
  var SAID = 'dollars?|euros?|pounds?|yen|naira|rand|cedis?|pesos?|francs?|shillings?|rupees?|taka|dirhams?|riyals?|ringgit|baht|won|yuan|kron(?:a|or|e|er)|reais|zloty';
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  var KWACHA = R.s === 'K';                /* "K 5,000" and "5,000 K" are money there, "5k" is five thousand */
  if (KWACHA) UNITS[0][0] = /(?:\d|\s)(k|thousand)$/;
  var WORDS = SIGNS.filter(function (s, i, a) { return s && s !== 'K' && a.indexOf(s) === i; }).sort(function (a, b) { return b.length - a.length; }).map(esc).join('|');
  /* a currency in front of the number or behind it: "$1,200", "US$ 5", "EUR 450", "3.200 kr.", "R 99" */
  var FRONT = new RegExp('^(?:(?:[A-Z]{1,3})?\\p{Sc}|(?:' + WORDS + ')(?![\\p{L}])\\.?|R(?=[\\s\\d]))\\s*', 'iu'), BACK = new RegExp('(?:\\p{Sc}|(^|[^\\p{L}])(?:' + WORDS + '|' + SAID + ')\\.?)$', 'iu');        /* no look-behind: older iPhones do not know it */
  function parseNumber(t, dec) {
    var neg = false, mult = 1;
    t = t.replace(/[−–—]/g, '-');
    if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1).trim(); }
    if (/^-/.test(t)) { neg = !neg; t = t.slice(1).trim(); }
    if (KWACHA) t = t.replace(/^K\s*(?=\d)|(\d)\s*K$/, '$1');
    t = t.replace(FRONT, '').replace(BACK, function (m, a) { return a || ''; }).trim();
    if (!neg && /^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1).trim(); }        /* "$ (1,200.50)": how accounts show a minus */
    if (/^[+-]/.test(t)) { if (t.charAt(0) === '-') neg = !neg; t = t.slice(1).trim(); }
    t = t.replace(/[.,:]-{1,2}$|\/[-=]$/, '');                           /* "15,-", "15.--", "200:-" and "4500/=" are whole amounts */
    if (/^[\d.,\s]+-$/.test(t)) { neg = !neg; t = t.slice(0, -1).trim(); }        /* "500-" in lists from bookkeeping programs */
    for (var i = 0; i < UNITS.length; i++) { var m = t.match(UNITS[i][0]); if (m) { mult = UNITS[i][1]; t = t.slice(0, t.lastIndexOf(m[1])).trim(); break; } }
    if (/^(\d+\.?\d*)e[-+]?\d+$/i.test(t)) return (neg ? -1 : 1) * parseFloat(t);
    var n = plainNumber(t, dec || (R.k ? 'comma' : 'dot'));
    return n === null ? null : (neg ? -1 : 1) * n * mult;
  }
  /* what a column of numbers can tell about its decimal sign */
  function decimalOf(values) {
    var dot = 0, com = 0;
    values.forEach(function (v) {
      var m = /(\d)([.,])(\d{1,2})(?!\d)[^\d]*$/.exec(v == null ? '' : v); if (m) { if (m[2] === '.') dot++; else com++; return; }
      if (/\d\.\d{3},/.test(v)) com++; else if (/\d,\d{3}\./.test(v)) dot++;
    });
    return dot === com ? (R.k ? 'comma' : 'dot') : com > dot ? 'comma' : 'dot';
  }
  function number(n, out) { var s = String(Math.round(n * 1e6) / 1e6); if (/e/i.test(s)) s = String(n); return out === 'comma' ? s.replace('.', ',') : s; }

  /* ---------------- phone numbers ---------------- */
  /* these countries keep the 0 of a number behind the dialling code (Italy, Ivory Coast, Congo) */
  var KEEP0 = { 39: 1, 225: 1, 242: 1 };
  /* how many digits the country's usual numbers have at most, without the 0: a longer one that starts with the dialling code has the code in it, "65 9123 4567" (read on 31 Dec 2026 in the table of
     Google's phone number library, github.com/google/libphonenumber, resources/PhoneNumberMetadata.xml; a country that is not here has no fixed length) */
  var LONGEST = 0, MOST = {
    7: 'BN BZ FJ GY MV', 8: 'AM BH BO BT BW CR CY DK EE GT HK HN KW LB LT LV MD MK MN MT MU NI NO OM PA PG QA SG SI SL SV TN UY',
    9: 'AE AF AL AU AZ BA BE BG CH CL CM CZ DZ EC ES ET FR GE GH HR HU IE IL IS JO KE KH LK LR LU MA MW MZ NA PE PL PT PY RO RW SA SE SK SN TH TW TZ UA UG UZ ZA ZM ZW',
    10: 'BD CI CO EG FI GB GR JP KR KZ LA MM MX MY NG NP PH PK RU TR VE VN', 11: 'AR BR CN'
  };
  Object.keys(MOST).forEach(function (n) { if (MOST[n].split(' ').indexOf(R.c) >= 0) LONGEST = +n; });
  /* any way of writing -> digits with the dialling code, '' when it cannot be a phone number */
  function phone(s) {
    if (/\p{L}/u.test(s) || !/^[\s+(0-9][\d\s().+\-\/]*$/.test(s)) return '';
    if (NANP) s = s.replace(/^\s*011[\s.-]*(?=[2-9][\d\s().\-]{8,})/, '+');        /* how people there dial another country */
    s = s.replace(/^(\s*(?:\+|00)\s*\d{1,3}\s*)\(0\)/, '$1');                    /* +44 (0)20 ... */
    var d = s.replace(/\D/g, ''), all = /^\s*(\+|00|\(\+)/.test(s), T = R.tel;
    if (all) d = d.replace(/^00/, '');
    else if (d.indexOf(T) === 0 && (LONGEST ? d.length > LONGEST : d.length - T.length >= (T.length === 1 ? 10 : 9))) all = true;        /* the dialling code without its plus */
    if (!all) d = T + (KEEP0[T] ? d : T === '36' ? d.replace(/^(06|0+)/, '') : T === '7' && d.length === 11 ? d.replace(/^[08]/, '') : T === '370' && d.length === 9 ? d.replace(/^[08]/, '') : d.replace(/^0+/, ''));
    else if (d.indexOf(T) === 0 && !KEEP0[T]) d = T + d.slice(T.length).replace(/^0+/, '');
    if (d.indexOf(T) === 0) { var home = d.length - T.length; if (NANP ? home !== 10 || !/^1[2-9]/.test(d) : home < 6) return ''; }
    return d.length >= 8 && d.length <= 15 ? d : '';
  }
  var PHONE = { intl: /^\+\d{8,15}$/, us: /^\(\d{3}\) \d{3}-\d{4}$/, home: /^\d{6,14}$/ };
  function phoneOut(d, fmt, zero) {
    if (d.indexOf(R.tel) !== 0 || fmt === 'intl') return '+' + d;                 /* a number from another country keeps its code */
    var h = d.slice(R.tel.length);
    if (fmt === 'us') return '(' + h.slice(0, 3) + ') ' + h.slice(3, 6) + '-' + h.slice(6);
    return (zero ? R.tel === '36' ? '06' : '0' : '') + h;
  }
  /* does this list write its home numbers with a 0 in front? */
  function hasZero(values) {
    if (NANP || KEEP0[R.tel]) return false; var z = 0, n = 0;
    values.forEach(function (v) { v = String(v == null ? '' : v).trim(); if (!phone(v) || /^(\+|00)/.test(v)) return; if (/^\(?0/.test(v)) z++; else n++; });
    return z > 0 && z >= n;
  }

  /* ---------------- the messy sample: invented people, example addresses, numbers nobody has ---------------- */
  var NAMES = ['Emma Baker', 'Noah Fisher', 'Sofia Reyes', 'Omar Haddad', 'Olivia Brooks', 'Ethan Cole', 'Mia Turner', 'Lucas Meyer', 'Grace Kim', 'Daniel Novak', 'Hannah Weiss', 'Leo Rossi', 'Chloe Martin', 'Peter Lund', 'Isla Grant', 'Victor Stone', 'Ava Morris', 'Nina Petrova'];
  var CITIES = {
    US: 'New York|Chicago|Houston|Denver|Seattle|Boston|Atlanta|Phoenix', CA: 'Toronto|Calgary|Ottawa|Halifax|Winnipeg|Regina|Vancouver|Hamilton', GB: 'London|Leeds|Bristol|Cardiff|Glasgow|Belfast|York|Norwich',
    AU: 'Sydney|Perth|Hobart|Brisbane|Adelaide|Darwin|Newcastle|Cairns', NZ: 'Auckland|Wellington|Dunedin|Hamilton|Napier|Nelson|Tauranga|Queenstown', IE: 'Dublin|Cork|Galway|Limerick|Sligo|Waterford|Kilkenny|Ennis',
    DE: 'Berlin|Hamburg|München|Köln|Leipzig|Bremen|Dresden|Essen', AT: 'Wien|Graz|Linz|Salzburg|Innsbruck|Villach|Wels|Bregenz', CH: 'Zürich|Bern|Basel|Luzern|Genf|Chur|Aarau|Lugano', FR: 'Paris|Lyon|Lille|Nantes|Rennes|Nice|Dijon|Metz',
    ES: 'Madrid|Sevilla|Bilbao|Valencia|Granada|Murcia|Oviedo|Málaga', IT: 'Roma|Milano|Torino|Bari|Genova|Verona|Trieste|Palermo', NL: 'Amsterdam|Utrecht|Breda|Zwolle|Arnhem|Leiden|Delft|Haarlem', ZA: 'Cape Town|Durban|Pretoria|Bloemfontein|Polokwane|Kimberley|George|Knysna'
  }[R.c] || 'Riverside|Lakeview|Hillcrest|Oakwood|Northfield|Springdale|Westport|Greenville';
  CITIES = CITIES.split('|');
  function phones() {
    /* numbers kept free for examples and films where we know them (555-01.. in North America, 020 7946 0... in the United Kingdom), else 555 010 ... */
    if (NANP) return ['+1 212 555 0147', '1-312-555-0181', '(212) 555-0110', '+1-415-555-0122', '1 646 555 0133', '6175550168', '12345', '', '+1 (303) 555-0155', '206.555.0119', '40 4555 0171', 'N/A', '3055550102', '001 602 555 0190', '646 555-0126', '7135 550 138', '555-0142', '+1 5125550187'];
    var c = '+' + R.tel, z = KEEP0[R.tel] ? '' : { 36: '06', 7: '8' }[R.tel] || '0', a = R.c === 'GB' ? '20' : '555', b = R.c === 'GB' ? '7946' : '010', n = function (i) { return '0' + (100 + i * 37); };
    return [c + ' ' + a + ' ' + b + ' ' + n(1), z + a + b + n(2), z + a + '-' + b + '-' + n(3), c + '-' + a + b + n(4), R.tel + a + b + n(5), z + a + b + n(6), '12345', '', c + ' (0)' + a + ' ' + b + ' ' + n(7), '(' + z + a + ') ' + b + n(8), z + a + ' ' + b + ' ' + n(9), 'N/A',
      z + a + b + n(10), '00' + R.tel + ' ' + a + ' ' + b + n(11), z + a + '/' + b + n(12), z + ' ' + a + ' ' + b + ' ' + n(13), '0155', c + a + b + n(14)];
  }
  function dates() {
    var a = US ? ['3/5/2026', '2026-01-14', 'Jan 12, 2026', '02.07.26', '11/18/2025', '2025-12-01', 'March 9, 2026', '08/23/25', '1/1/2026', '', '05 Oct 2025', '2026-02-28', '02/31/2026', '06-15-2025', '2025-07-04', 'Sept 9, 2025', '9/30/25', '46000']
      : ['5/3/2026', '2026-01-14', '12 Jan 2026', '07.02.26', '18/11/2025', '2025-12-01', 'March 9, 2026', '23.08.25', '1/1/2026', '', '05 Oct 2025', '2026-02-28', '31/02/2026', '15-06-2025', '2025-07-04', '9 Sept 2025', '30.09.25', '46000'];
    try { if (lang !== 'en') { var f = new Intl.DateTimeFormat(lang + '-' + R.c + '-u-ca-gregory-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(2026, 2, 9)); if (/\p{L}{3}/u.test(f) && /^\p{Script=Latin}|^\d/u.test(f) && !/[^\p{Script=Latin}\d\s.,]/u.test(f) && window.DCL && window.DCL.parseDate(f, 'dmy')) a[6] = f; } } catch (e) { }
    return a;
  }
  function amounts() {
    var s = R.s, c = R.cur, a = ['@1,200', '1.2k', c + ' 450', '4,500', '2,500.00 @', 'N/A', '@ 75,000.50', '15000', '2.5k', '', '3,200 ' + c, '@999', '12,500.00', '1 million', '(500)', '@ 8,000', c + ' 650.50', 'five hundred'];
    if (!R.d) a = a.map(function (x) { return x.replace(/\.(00|50)\b/, ''); });
    if (R.k) a = a.map(function (x) { return x.replace(/^@ ?(.*)$/, '$1 @').replace(/[.,]/g, function (p) { return p === '.' ? ',' : '.'; }); });
    return a.map(function (x) { return x.replace('@', s); });
  }
  var HOSTS = ['example.com', 'example.org', 'example.net', 'mail.example.com'];
  function sample() {
    var P = phones(), D = dates(), A = amounts(), rows = [];
    for (var i = 0; i < 18; i++) {
      var name = NAMES[i], mail = NAMES[i].toLowerCase().replace(' ', '.') + '@' + HOSTS[i % 4], city = CITIES[i % 8];
      name = i % 5 === 0 ? '  ' + name + '  ' : i % 5 === 1 ? name.toLowerCase() : i % 5 === 2 ? name.toUpperCase() : i % 5 === 3 ? name.replace(' ', '   ') : name;
      if (i === 9) city = ''; else if (i === 14) city = 'N/A'; else if (i % 3 === 1) city += ' ';
      if (i % 4 === 1) mail = mail.charAt(0).toUpperCase() + mail.slice(1).replace('@e', '@E'); else if (i % 4 === 3) mail = mail.toUpperCase();
      if (i === 6) mail = 'mia.turner@example'; else if (i === 15) mail = ''; else if (i === 10) mail = ' ' + mail;
      rows.push(['C' + (101 + i), name, P[i], city, D[i], A[i], mail]);
    }
    rows.push(rows[2].slice(), rows[7].slice(), rows[11].slice());            /* three exact copies and one with other spaces and capitals */
    var near = rows[4].slice(); near[1] = ' ' + near[1].replace(' ', '  '); near[6] = near[6].toUpperCase(); rows.push(near);
    return { headers: ['Customer ID', 'Name', 'Phone', 'City', 'Joined on', 'Amount paid', 'Email'], rows: rows };
  }

  window.DCL_WORLD = {
    sample: sample, order: order, from: EDU.mdy || order === 'ymd' && /^(ja|zh|ko|hu|mn)$/.test(lang) ? 'mdy' : 'dmy', DATE: DATE, dateTo: ['ymd', 'mdy', 'dmys', 'dmyp', 'dmy'], englishDate: englishDate, dateEvidence: dateEvidence,
    parseNumber: parseNumber, decimalOf: decimalOf, number: number, dec: R.k ? 'comma' : 'dot',
    phone: phone, phoneOut: phoneOut, hasZero: hasZero, PHONE: PHONE, phoneFmt: NANP ? 'us' : 'intl', phoneFmts: NANP ? ['us', 'intl', 'home'] : ['intl', 'home'],
    delim: R.k ? ';' : ','
  };
})();
