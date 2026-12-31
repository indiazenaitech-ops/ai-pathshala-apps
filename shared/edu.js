/* AI Pathshala Apps — shared runtime (i18n + app shell + helpers).
 * Classic script (no modules) so apps also work when opened from a downloaded
 * folder via file://.  Load order in every app:
 *   <link rel="stylesheet" href="../../shared/edu.css">
 *   ... <main id="app"></main> ...
 *   <script src="../../shared/edu.js"></script>
 *   <script src="strings.js"></script>      (defines window.APP_STRINGS)
 *   <script src="app.js"></script>          (calls EDU.init({...}))
 */
(function () {
  'use strict';

  /* Dates in Punjabi and Odia. Chrome has no day and month names for these two languages: it prints "2026 M12 24, Thu" or
     English. Every app formats dates with Intl, so the names are put in here, once, and only where the browser lacks them
     (Firefox, Safari and newer browsers that know them are left alone). Dates in numbers only and times are not changed. */
  (function () {
    if (!window.Intl || !Intl.DateTimeFormat || !Intl.DateTimeFormat.prototype.formatToParts) return;
    var Native = Intl.DateTimeFormat, DP = Date.prototype, lacking = {};
    var NAMES = {
      pa: { month: 'ਜਨਵਰੀ ਫ਼ਰਵਰੀ ਮਾਰਚ ਅਪ੍ਰੈਲ ਮਈ ਜੂਨ ਜੁਲਾਈ ਅਗਸਤ ਸਤੰਬਰ ਅਕਤੂਬਰ ਨਵੰਬਰ ਦਸੰਬਰ', long: 'ਐਤਵਾਰ ਸੋਮਵਾਰ ਮੰਗਲਵਾਰ ਬੁੱਧਵਾਰ ਵੀਰਵਾਰ ਸ਼ੁੱਕਰਵਾਰ ਸ਼ਨੀਵਾਰ', short: 'ਐਤ ਸੋਮ ਮੰਗਲ ਬੁੱਧ ਵੀਰ ਸ਼ੁੱਕਰ ਸ਼ਨੀ' },
      or: { month: 'ଜାନୁଆରୀ ଫେବୃଆରୀ ମାର୍ଚ୍ଚ ଅପ୍ରେଲ ମଇ ଜୁନ ଜୁଲାଇ ଅଗଷ୍ଟ ସେପ୍ଟେମ୍ବର ଅକ୍ଟୋବର ନଭେମ୍ବର ଡିସେମ୍ବର', long: 'ରବିବାର ସୋମବାର ମଙ୍ଗଳବାର ବୁଧବାର ଗୁରୁବାର ଶୁକ୍ରବାର ଶନିବାର', short: 'ରବି ସୋମ ମଙ୍ଗଳ ବୁଧ ଗୁରୁ ଶୁକ୍ର ଶନି' }
    };
    function name(code, kind, i) { return NAMES[code][kind].split(' ')[i]; }
    /* 'pa' or 'or' when this date needs our names, otherwise null */
    function ours(loc, o) {
      var m = /^(pa|or)(?:-(?!Arab)|$)/i.exec(String((Array.isArray(loc) ? loc[0] : loc) || ''));
      if (!m || !o || !(o.weekday || /long|short|narrow/.test(o.month) || /full|long|medium/.test(o.dateStyle))) return null;
      var code = m[1].toLowerCase();
      if (!(code in lacking)) lacking[code] = /[A-Za-z]/.test(new Native(code + '-IN', { weekday: 'long', month: 'long' }).format(0));
      return lacking[code] ? code : null;
    }
    /* an Indian English formatter whose words are swapped for ours */
    function make(code, o) {
      var f = new Native('en-IN-u-nu-latn-ca-gregory', o), zone = f.resolvedOptions().timeZone;
      var month = new Native('en-US', { timeZone: zone, month: 'numeric' }), week = new Native('en-US', { timeZone: zone, weekday: 'short' });
      var parts = f.formatToParts.bind(f), range = f.formatRangeToParts && f.formatRangeToParts.bind(f);
      function swap(p, d) {
        var v = p.value;
        if (p.type === 'month' && /[A-Za-z]/.test(v)) v = name(code, 'month', +month.format(d) - 1);
        else if (p.type === 'weekday') v = name(code, v.length > 4 ? 'long' : 'short', ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(week.format(d)));
        else if (p.type === 'dayPeriod') v = v.toUpperCase();
        else if (p.type === 'literal') v = v.replace(/\s+at\s+/, ', ');
        var q = { type: p.type, value: v }; if (p.source) q.source = p.source; return q;
      }
      function toParts(d) { if (d === undefined) d = Date.now(); return parts(d).map(function (p) { return swap(p, d); }); }
      function toRange(a, b) { return range(a, b).map(function (p) { return swap(p, p.source === 'endRange' ? b : a); }); }
      function text(list) { return list.map(function (p) { return p.value; }).join(''); }
      var own = { formatToParts: { value: toParts }, format: { value: function (d) { return text(toParts(d)); } } };
      if (range) { own.formatRangeToParts = { value: toRange }; own.formatRange = { value: function (a, b) { return text(toRange(a, b)); } }; }
      return Object.defineProperties(f, own);
    }
    function DateTimeFormat(loc, o) { var code = ours(loc, o); return code ? make(code, o) : new Native(loc, o); }
    DateTimeFormat.prototype = Native.prototype;
    DateTimeFormat.supportedLocalesOf = Native.supportedLocalesOf.bind(Native);
    Intl.DateTimeFormat = DateTimeFormat;
    ['toLocaleDateString', 'toLocaleString'].forEach(function (k) {
      var native = DP[k];
      DP[k] = function (loc, o) { var code = isNaN(this) ? null : ours(loc, o); return code ? make(code, o).format(this) : native.call(this, loc, o); };
    });
  })();

  var LANGS = [
    { code: 'en', name: 'English', native: 'English', tag: 'en-IN', font: null, dir: 'ltr' },
    { code: 'hi', name: 'Hindi', native: 'हिन्दी', tag: 'hi-IN', font: 'Noto Sans Devanagari', dir: 'ltr' },
    { code: 'bn', name: 'Bengali', native: 'বাংলা', tag: 'bn-IN', font: 'Noto Sans Bengali', dir: 'ltr' },
    { code: 'mr', name: 'Marathi', native: 'मराठी', tag: 'mr-IN', font: 'Noto Sans Devanagari', dir: 'ltr' },
    { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', tag: 'gu-IN', font: 'Noto Sans Gujarati', dir: 'ltr' },
    { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', tag: 'pa-IN', font: 'Noto Sans Gurmukhi', dir: 'ltr' },
    { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', tag: 'or-IN', font: 'Noto Sans Oriya', dir: 'ltr' },
    { code: 'ta', name: 'Tamil', native: 'தமிழ்', tag: 'ta-IN', font: 'Noto Sans Tamil', dir: 'ltr' },
    { code: 'te', name: 'Telugu', native: 'తెలుగు', tag: 'te-IN', font: 'Noto Sans Telugu', dir: 'ltr' },
    { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', tag: 'kn-IN', font: 'Noto Sans Kannada', dir: 'ltr' },
    { code: 'ml', name: 'Malayalam', native: 'മലയാളം', tag: 'ml-IN', font: 'Noto Sans Malayalam', dir: 'ltr' },
    { code: 'ur', name: 'Urdu', native: 'اردو', tag: 'ur-IN', font: 'Noto Nastaliq Urdu', dir: 'rtl' }
  ];
  var CODES = LANGS.map(function (l) { return l.code; });

  /* ---------------- the visitor's country (the world version, 29 Dec 2026) ----------------
     India is the home country, and nothing here changes anything until a person has chosen another one: on the world page, or in the bar regionAsk() shows under a tool that writes amounts.
     The choice is a small record in this browser (edu.region, written by shared/region.js, which also has the table of countries). Tools write money with EDU.cur (the sign "₹") and numbers with
     EDU.tag ("en-IN"); texts with ₹ in them get the country's sign in t(), texts that are different abroad stand in window.APP_WORLD (strings.js), and an element with data-in shows only in India.
     Only the tools and the world page follow the choice; the tools in WORLD.india (their rules or rates exist only in India) and all other pages stay as they are.
     WORLD is the one place for the name of the world version and for this list (tools/world/index.js reads it here). */
  /* open: false = a preview: only who opens world/ and chooses a country sees anything of it. true = tools also ask visitors abroad (the bar, the button in the More tab). The owner decides when. */
  var WORLD = { name: 'Tools for Everyone', dir: 'world/', open: false, india: 'ai-ethics-dilemmas biodata-maker bonafide-certificate-maker byaj-calculator cgpa-percentage-calculator fake-news-detective fee-receipt-maker festival-poster-maker form-photo-resizer gold-silver-calculator gst-invoice-maker hr-letter-maker krutidev-unicode monthly-hisab recipe-finder salary-slip-maker salary-tax-calculator shagun-register udhaar-khata upi-qr-standee vaccine-dates weekly-menu' };
  /* OWN: the world version at an address of its own. tools/build_world_site.js writes that site from these same files and puts its address here; in this repository it is always null.
     There: English only, no sign-in, and amounts in US dollars until a person chooses a country. */
  var OWN = null;
  var OWNMENU = [['talk', '', 'Talk'], ['explore', '#explore', 'Explore'], ['learn', '#learn', 'Learn'], ['more', '#more', 'More']];
  if (OWN) { WORLD.dir = ''; WORLD.open = true; window.EDU_PAGE_LANG = 'en'; window.EDU_LANG_URLS = null; }
  var REGION = { c: 'IN', n: 'India', cur: 'INR', s: '₹', d: 2, tag: 'en-IN', tel: '91', k: 0, p: 0 };
  try {
    var rec = OWN ? OWN.usual : null; try { rec = JSON.parse(window.localStorage.getItem('edu.region') || 'null') || rec; } catch (x) { }
    if (rec && rec.c !== 'IN' && /^[A-Z]{2}$/.test(rec.c) && /^[A-Z]{3}$/.test(rec.cur) && /^en-[A-Z]{2}$/.test(rec.tag) && /^\d{1,4}$/.test(rec.tel) && typeof rec.n === 'string' && typeof rec.s === 'string' && rec.s && rec.s.length < 6 && !/[<>&"\d]/.test(rec.s)) REGION = rec;
  } catch (e) { }
  var ONAPP = (/\/apps\/([^\/]+)\//.exec((window.location || {}).pathname || '') || [])[1], WORLDPAGE = !!window.EDU_WORLD;
  function onlyIndia(slug) { return (' ' + WORLD.india + ' ').indexOf(' ' + slug + ' ') >= 0; }
  /* ---------------- the paper: A4 or Letter (31 Dec 2026) ----------------
     In the United States, Canada, Mexico, the Philippines and some other countries printers hold Letter (216 x 279 mm: 6 mm wider and 18 mm shorter than A4). The country a person chose says which
     one ("p": the flag L in tools/world/regions.js); at the address of the world version, as long as nothing is chosen, the clock of the device; what the person chose by hand (edu.paper, in the
     More tab) comes first. In India nobody sees a choice and everything is A4, as before. How a tool takes part: "Paper" in AGENTS.md. Check: tools/tests/_paper.check.js. */
  var PAPERS = { a4: { id: 'a4', letter: false, name: 'A4', css: 'A4', w: 210, h: 297, half: { name: 'A5', css: 'A5', w: 148, h: 210 } },
    letter: { id: 'letter', letter: true, name: 'Letter', css: 'letter', w: 215.9, h: 279.4, half: { name: '5.5 × 8.5 in', css: '5.5in 8.5in', w: 139.7, h: 215.9 } } };        /* half: the page cut in two, A5 or half Letter */
  /* America without the places that print on A4 (the check compares this with the table of countries) */
  var A4AMERICA = /^America\/(Argentina|Buenos_Aires|Catamarca|Cordoba|Jujuy|Mendoza|Rosario|Araguaina|Bahia$|Belem|Boa_Vista|Campo_Grande|Cuiaba|Eirunepe|Fortaleza|Maceio|Manaus|Noronha|Porto_|Recife|Rio_Branco|Santarem|Sao_Paulo|Lima|Guayaquil|Montevideo|Asuncion|La_Paz|Guyana|Cayenne|Paramaribo|Aruba|Curacao|Kralendijk|Lower_Princes|Marigot|Martinique|Guadeloupe|St_(?!Johns|Thomas)|Miquelon|Godthab|Nuuk|Danmarkshavn|Scoresbysund|Thule|Anguilla|Antigua|Dominica|Grenada|Montserrat|Tortola|Havana|Port-au-Prince|Cayman|Grand_Turk)/;
  var CLOCK = ''; try { CLOCK = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { }
  function clockPaper(z) { return (/^(America|US|Canada|Mexico)\//.test(z) && !A4AMERICA.test(z)) || /^(Asia\/Manila|Pacific\/(Honolulu|Easter)|Chile\/.*)$/.test(z) ? 'letter' : 'a4'; }
  var paperChosen = REGION.c !== 'IN'; if (OWN) try { paperChosen = !!window.localStorage.getItem('edu.region'); } catch (e) { paperChosen = false; }
  var paperAsk = !!OWN || paperChosen || !atHome(), paperUsual = paperChosen ? (REGION.p ? 'letter' : 'a4') : OWN ? clockPaper(CLOCK) : 'a4', paperOn = '', paperFns = [], paperNow = PAPERS.a4;
  function paperKept() { var id = ''; try { id = window.localStorage.getItem('edu.paper'); } catch (e) { } return PAPERS[id === 'a4' || id === 'letter' ? id : paperUsual]; }
  if (paperAsk) paperNow = paperKept();
  function paper() { return paperNow; }
  /* n lines of this height (mm) fit on A4: how many on this paper? (portrait; landscape: Letter is 6 mm higher, so the same number) */
  paper.rows = function (n, mm, land) { return !paperNow.letter || land ? n : Math.max(1, n - Math.ceil((PAPERS.a4.h - PAPERS.letter.h) / mm - .001)); };
  /* the @page rule of this paper: EDU.paper.page('10mm'), EDU.paper.page('8mm', 'landscape') */
  paper.page = function (margin, way) { return '@page { size: ' + paperNow.css + (way ? ' ' + way : '') + '; margin: ' + margin + '; }'; };
  /* a text that names A4 or A5, on Letter: "an A4 page" is "a Letter page", A5 is 5.5 × 8.5 in (never where both are named) */
  paper.text = function (s) {
    if (!paperNow.letter || typeof s !== 'string' || !/\bA[45]\b/.test(s) || /\bLetter\b/.test(s)) return s; var half = document.documentElement.dir === 'rtl' ? '\u2066' + paperNow.half.name + '\u2069' : paperNow.half.name;
    return s.replace(/\b([Aa])n A([45])\b/g, '$1 A$2').replace(/\bA4\b/g, 'Letter').replace(/\bA5\b/g, half);
  };
  paper.onChange = function (fn) { paperFns.push(fn); };
  /* a tool with its own paper field: what stands in it at the start. Where people can choose the paper it is one choice for all tools; in India it stays the tool's own */
  paper.pick = function (own) { return paperAsk ? paperNow.id : own === 'letter' ? 'letter' : 'a4'; };
  /* the person chooses: kept for all tools, and the tool draws itself again (its onLang functions, then its onChange functions) */
  paper.set = function (id) {
    if (!paperAsk || !PAPERS[id]) return; if (id === paperUsual) lsDel('edu.paper'); else lsSet('edu.paper', id); paperTake(PAPERS[id]);
  };
  function paperTake(p) {
    paperNow = p; paperWear(); apply(document); state.listeners.concat(paperFns).forEach(function (fn) { try { fn(state.lang); } catch (e) { console.error(e); } });
    var s = document.getElementById('edu-paper-sel'); if (s) s.value = p.id;
  }
  /* chosen meanwhile in another tool: the page a person comes back to with the Back button, and a tool open in a second tab, follow */
  function paperAgain() { if (paperKept() !== paperNow) paperTake(paperKept()); }
  function paperWatch() { window.addEventListener('pageshow', function (e) { if (e.persisted) paperAgain(); }); window.addEventListener('storage', function (e) { if (e.key === 'edu.paper') paperAgain(); }); }
  /* what the page's own style sheet says about A4 is said once more for Letter (a <style> with an id is the tool's: it writes its page itself, with EDU.paper); --paper-w and --paper-h (edu.css) follow data-edu-paper */
  function paperWear() {
    if (!paperOn) return; var on = paperNow.letter, st = document.getElementById('edu-paper-page'), out = '';
    if (on) document.documentElement.setAttribute('data-edu-paper', 'letter'); else document.documentElement.removeAttribute('data-edu-paper');
    if (on) Array.prototype.forEach.call(document.querySelectorAll('style'), function (s) { if (!s.id) s.textContent.replace(/@page\s*([\w:-]*)\s*\{[^}]*?\bsize:\s*A4\b\s*(portrait|landscape)?/gi, function (m, name, way) { out += '@page ' + (name ? name + ' ' : '') + '{ size: letter' + (way ? ' ' + way : '') + '; } '; }); });
    if (!st) { if (!out) return; st = document.createElement('style'); st.id = 'edu-paper-page'; document.head.appendChild(st); } st.textContent = out;
  }
  if (OWN && REGION.c === 'IN') REGION = OWN.usual;
  if (!OWN && !WORLDPAGE && (!ONAPP || onlyIndia(ONAPP))) REGION = { c: 'IN', n: 'India', cur: 'INR', s: '₹', d: 2, tag: 'en-IN', tel: '91', k: 0, p: 0 };
  /* FRAME: the page wears the name of the world version */
  var ABROAD = REGION.c !== 'IN', FRAME = ABROAD || WORLDPAGE || !!OWN, usedMoney = false;
  /* in front of a number: "$1,250", but "AED 1,250" */
  function curOf(r) { return r.s + (/[A-Za-z.]$/.test(r.s) && !/^(R|R\$)$/.test(r.s) ? '\u00a0' : ''); }
  var CUR = curOf(REGION);
  if (ABROAD) { LANGS[0].tag = REGION.tag; document.documentElement.setAttribute('data-region', REGION.c); }
  /* a written text for another country: its sign for ₹, and 1,18,000 becomes 118,000 */
  function local(v) {
    if (!ABROAD || !v) return v;
    if (Array.isArray(v)) return v.map(local);
    if (typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) { var o = {}; Object.keys(v).forEach(function (k) { o[k] = local(v[k]); }); return o; }
    if (typeof v !== 'string') return v;
    if (REGION.tag !== 'en-IN') v = v.replace(/(^|[^\d,.])(\d{1,2}(?:,\d{2})+,\d{3})(?![\d,])/g, function (m, a, n) { return a + n.replace(/,/g, '').replace(/\B(?=(\d{3})+$)/g, ','); });
    v = v.replace(/(\+91 ?)?\b(0?98765[ -]?43210)\b/g, function (m, cc) { return (cc ? '+' + REGION.tel + ' ' : '') + '555 010 0123'; });
    return v.indexOf('₹') < 0 ? v : v.replace(/₹\s?(?=[\d{*@])/g, function () { return CUR; }).replace(/₹/g, function () { return REGION.s; });
  }
  /* an example amount written in rupees -> one that sounds right in the country's money, rounded ("a dish for ₹220" is $11 or ¥1,100). Only for examples, never to convert somebody's money. */
  var SCALE = '0.02 KWD BHD OMR JOD|0.05 USD EUR GBP CAD AUD NZD SGD BND CHF BSD BBD BZD FJD|0.1 TND|0.2 AED SAR QAR BRL PLN MYR ILS RON GEL AZN PEN BAM GTQ TTD CNY PGK MAD GHS BOB|0.5 HKD SEK NOK DKK BWP NAD ZAR SLE|2 PKR KES BDT NPR ETB JMD LRD ZMW DZD RSD ALL VES|4 LKR ISK JPY AMD|10 HUF NGN CRC KZT XOF XAF MWK RWF GYD ARS|30 CLP KRW TZS|100 COP UGX MMK MNT KHR PYG|300 UZS IDR LAK VND LBP';
  function sample(n) {
    if (!ABROAD) return n; var m = SCALE.split('|').filter(function (g) { return (g + ' ').indexOf(' ' + REGION.cur + ' ') > 0; })[0], x = n * (m ? parseFloat(m) : 1);
    var step = x < 10 ? (REGION.d ? 0.5 : 1) : Math.pow(10, Math.floor(Math.log(x) / Math.LN10 + 1e-9) - 1); return n ? Math.max(step, Math.round(x / step) * step) : 0;
  }
  /* English texts abroad: our name there, "Grade 7" for "Class 7", first names and shops everybody knows in the examples */
  var NAMES = { Aarav: 'Liam', Ananya: 'Sofia', Priya: 'Emma', Rohan: 'Noah', Arjun: 'Lucas', Ramesh: 'Daniel', Suresh: 'Peter', Kumar: 'Fisher', Sharma: 'Baker', Gupta: 'Cook', Verma: 'Miller', Mehta: 'Carter', Patel: 'Porter', Iyer: 'Hughes', Nair: 'Turner', Rahul: 'Oliver', Meera: 'Clara', Sneha: 'Hannah', Kavya: 'Alice', Vikram: 'Victor' }, NAMERX = new RegExp('\\b(' + Object.keys(NAMES).join('|') + ')\\b(?! Samvat)', 'g');
  function plainAbroad(v) {
    return v.replace(/AI Pathshala/g, WORLD.name).replace(/\bClass(es)? (?=\d)/g, function (m, many) { return many ? 'Grades ' : 'Grade '; }).replace(NAMERX, function (n) { return NAMES[n]; });
  }
  /* a date that nobody can read the wrong way round (03-04-2027 is March or April): "3 Apr 2027", "Apr 3, 2027" */
  function dayText(y, m, d) { return new Intl.DateTimeFormat(REGION.tag, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(+y, m - 1, +d)); }
  /* what stands written in the page itself */
  function localPage(root) {
    if (!ABROAD) return; var w = document.createTreeWalker(root, 4, null), n;
    while ((n = w.nextNode())) if (n.nodeValue.indexOf('₹') >= 0 && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) n.nodeValue = local(n.nodeValue);
    ['placeholder', 'title', 'aria-label'].forEach(function (a) { Array.prototype.forEach.call(root.querySelectorAll('[' + a + '*="₹"]'), function (e) { e.setAttribute(a, local(e.getAttribute(a))); }); });
  }
  /* a phone number as people write it at home -> digits with the country's dialling code, '' when it cannot be one (India: each tool has its own rule) */
  function phoneAbroad(raw) {
    var s = String(raw || ''), d = s.replace(/\D/g, ''), all = /^\s*(\+|00)/.test(s); if (all) d = d.replace(/^00/, ''); else if (d.length > 10 && d.indexOf(REGION.tel) === 0) all = true;
    if (!all) d = REGION.tel + d.replace(/^0+/, ''); return d.length >= 8 && d.length <= 15 ? d : '';
  }
  /* where people write 12,50: the comma they type is the point of an English number (every tool takes commas out, so 12,50 would become 1250) */
  if (ABROAD && REGION.k) document.addEventListener('input', function (e) {
    var i = e.target; if (!i || i.nodeName !== 'INPUT' || i.type !== 'text' || !/^(decimal|numeric)$/.test(i.inputMode || i.getAttribute('inputmode') || '')) return;
    var at = i.selectionStart, v = i.value;
    if (e.data === ',' && v.indexOf('.') < 0) i.value = v.slice(0, at - 1).replace(/,/g, '') + '.' + v.slice(at).replace(/,/g, '');
    else if (e.data === ',' && /^\D*\d{1,3}(\.\d{3})+,\d{0,2}\D*$/.test(v)) { i.value = v.replace(/\./g, '').replace(',', '.'); at = i.value.indexOf('.') + 1; }        /* 1.234, */
    else if (e.inputType === 'insertFromPaste' && /^\D*\d{1,3}(\.?\d{3})*,\d{1,2}\D*$/.test(v)) i.value = v.replace(/\./g, '').replace(',', '.');
    else return; try { i.setSelectionRange(at, at); } catch (x) { }
  }, true);
  var YOUTUBE = 'https://www.youtube.com/@Apni_Pathshala_AI';
  var FACEBOOK = 'https://www.facebook.com/profile.php?id=61595329859117', INSTAGRAM = 'https://www.instagram.com/apnipathshala_ai/';
  /* Site-wide settings: ONE place for the domain, links and the contact address.
     CONTACT_EMAIL is joined at run time so the address never sits in plain text in any page or file. */
  var CONTACT_EMAIL = ['support', 'apnipathshala.ai'].join('@');
  var SITE = {
    url: OWN ? OWN.url : 'https://apnipathshala.ai/',
    youtube: YOUTUBE,
    facebook: FACEBOOK,
    instagram: INSTAGRAM,
    subscribe: YOUTUBE + '?sub_confirmation=1',
    repo: 'https://github.com/indiazenaitech-ops/ai-pathshala-apps',
    zip: 'https://github.com/indiazenaitech-ops/ai-pathshala-apps/archive/refs/heads/main.zip',
    contact: CONTACT_EMAIL
  };
  var WA_ICON = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2.2a9.8 9.8 0 0 0-8.5 14.7L2.2 21.8l5-1.3A9.8 9.8 0 1 0 12 2.2zm0 1.8a8 8 0 1 1-4.1 14.9l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 0 1 12 4z"/><path fill="currentColor" d="M8.7 7.3c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-.9.9-.9 2.2s1 2.6 1.1 2.8c.1.2 1.9 3 4.7 4.1 2.3.9 2.8.7 3.3.7.5-.1 1.6-.7 1.8-1.3.2-.6.2-1.2.2-1.3-.1-.1-.3-.2-.6-.3l-1.9-.9c-.3-.1-.5-.1-.7.1-.2.3-.7.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.2-1.4-.8-.7-1.4-1.6-1.5-1.9-.2-.3 0-.4.1-.6l.4-.5.3-.5c.1-.2 0-.4 0-.5l-.9-2.2z"/></svg>';

  /* Strings used by the shell and shared by every app (apps may override any key). */
  var COMMON = {
    en: { bgm: 'Background music', bgm_level: 'Music volume', bgm_hint: 'Soft music is playing. Press ♪ at the top to turn it off.', follow_line: 'Follow us for new free lessons', pane_help: 'Help', pane_home: 'Home', pane_tool: 'Tool', pane_more: 'More', pane_label: 'Parts of this page', library: 'All apps', brand: 'AI Pathshala', foot_press: 'Press kit', foot_col_popular: 'Popular topics', vid_c_how: 'How it works', vid_c_safe: 'Stay safe online', vid_c_study: 'Free tools for study and class', vid_c_work: 'Free tools for work, shop and home', vid_long: 'Full lessons', vid_shorts: 'Shorts', vid_tool: 'Open this tool', vid_n: '{n} videos', language: 'Language', theme: 'Light / dark theme', print: 'Print', reset: 'Reset', start: 'Start', stop: 'Stop', pause: 'Pause', resume: 'Resume', next: 'Next', previous: 'Previous', save: 'Save', download: 'Download', upload: 'Upload', copy: 'Copy', copied: 'Copied!', clear: 'Clear', add: 'Add', delete: 'Delete', edit: 'Edit', close: 'Close', cancel: 'Cancel', done: 'Done', yes: 'Yes', no: 'No', help: 'How to use', score: 'Score', correct: 'Correct!', wrong: 'Not quite', try_again: 'Try again', share: 'Share', fullscreen: 'Full screen', import: 'Import', export: 'Export', loading: 'Loading…', settings: 'Settings', search: 'Search', example: 'Example', result: 'Result', total: 'Total', footer_free: "Free for everyone · No sign-up for students · No ads · Your data stays on your device (except the optional Live Quiz)", footer_channel: 'Learn AI in Hindi on YouTube', saved_local: 'Saved only on this device', needs_internet: 'Needs internet the first time', needs_camera: 'Uses the camera', needs_mic: 'Uses the microphone', no_voice: 'No voice for this language on this device. Try Chrome on Android, or add a voice in your device settings.', confirm_reset: 'Clear everything and start again?', offline_ready: 'Ready to work offline', shell_wa: "Share on WhatsApp", shell_wa_msg: "{title}: a free learning app for school students. No sign-up, no ads, works in 12 Indian languages. Open it here: {url}", shell_schools: "For schools & principals", shell_privacy: "Privacy", shell_business: "For business & teams", shell_wa_tool: "{title}: a free tool from AI Pathshala. No sign-up, no ads, your files stay on your device, in 12 Indian languages. Open it here: {url}", shell_cta: "New free apps every week: get updates", shell_cta_hide: "Hide this tip", nav_schools: "Schools", nav_business: "Business", nav_guides: "Guides", nav_videos: "Videos", nav_about: "About us", nav_contact: "Contact", shell_terms: "Terms", foot_tagline: "Free AI tools and AI lessons for everyone, in 12 Indian languages.", foot_col_explore: "Explore", foot_col_follow: "Learn & follow", foot_source: "Source code (GitHub)", foot_zip: "Download all apps (ZIP)", vid_title: "Learn AI with free videos", vid_sub: "Step-by-step lessons on a real screen, in Hindi and English. Play them right here.", vid_all: "All", vid_hi: "Hindi", vid_en: "English", vid_more: "See all videos", vid_yt: "Watch on YouTube", vid_min: "{n} min", vid_play: "Play video: {title}", vid_note: "Videos play from YouTube (privacy-enhanced mode) only when you press play." },
    hi: { bgm: 'बैकग्राउंड म्यूज़िक', bgm_level: 'म्यूज़िक की आवाज़', bgm_hint: 'हल्का संगीत चल रहा है। बंद करने के लिए ऊपर ♪ दबाएँ।', follow_line: 'नए मुफ़्त पाठों के लिए हमें फ़ॉलो करें', pane_help: 'मदद', pane_home: 'होम', pane_tool: 'टूल', pane_more: 'और', pane_label: 'इस पेज के हिस्से', library: 'सभी ऐप्स', brand: 'AI की पाठशाला', foot_press: 'प्रेस किट', foot_col_popular: 'लोकप्रिय विषय', vid_c_how: 'ये कैसे काम करता है', vid_c_safe: 'ऑनलाइन सुरक्षित रहें', vid_c_study: 'पढ़ाई और क्लास के मुफ़्त टूल', vid_c_work: 'काम, दुकान और घर के मुफ़्त टूल', vid_long: 'पूरे पाठ', vid_shorts: 'Shorts', vid_tool: 'यह टूल खोलें', vid_n: '{n} वीडियो', language: 'भाषा', theme: 'लाइट / डार्क थीम', print: 'प्रिंट करें', reset: 'रीसेट', start: 'शुरू करें', stop: 'रोकें', pause: 'विराम', resume: 'फिर से शुरू', next: 'आगे', previous: 'पीछे', save: 'सेव करें', download: 'डाउनलोड', upload: 'अपलोड', copy: 'कॉपी करें', copied: 'कॉपी हो गया!', clear: 'साफ़ करें', add: 'जोड़ें', delete: 'हटाएँ', edit: 'बदलें', close: 'बंद करें', cancel: 'रद्द करें', done: 'हो गया', yes: 'हाँ', no: 'नहीं', help: 'कैसे इस्तेमाल करें', score: 'अंक', correct: 'सही!', wrong: 'थोड़ा सा चूक गए', try_again: 'फिर कोशिश करें', share: 'शेयर करें', fullscreen: 'पूरी स्क्रीन', import: 'इम्पोर्ट', export: 'एक्सपोर्ट', loading: 'लोड हो रहा है…', settings: 'सेटिंग्स', search: 'खोजें', example: 'उदाहरण', result: 'परिणाम', total: 'कुल', footer_free: "सबके लिए मुफ़्त · विद्यार्थियों के लिए कोई साइन-अप नहीं · कोई विज्ञापन नहीं · आपका डेटा आपके डिवाइस पर ही रहता है (वैकल्पिक लाइव क्विज़ को छोड़कर)", footer_channel: 'YouTube पर हिंदी में AI सीखें', saved_local: 'सिर्फ़ इसी डिवाइस पर सेव होता है', needs_internet: 'पहली बार खोलने पर इंटरनेट चाहिए', needs_camera: 'कैमरा इस्तेमाल करता है', needs_mic: 'माइक्रोफ़ोन इस्तेमाल करता है', no_voice: 'इस डिवाइस पर इस भाषा की आवाज़ नहीं है। Android पर Chrome आज़माएँ या डिवाइस सेटिंग में आवाज़ जोड़ें।', confirm_reset: 'सब कुछ मिटाकर फिर से शुरू करें?', offline_ready: 'ऑफ़लाइन चलने के लिए तैयार', shell_wa: "WhatsApp पर शेयर करें", shell_wa_msg: "{title}: स्कूल के विद्यार्थियों के लिए मुफ़्त ऐप। न साइन-अप, न विज्ञापन, 12 भारतीय भाषाओं में। यहाँ खोलें: {url}", shell_schools: "स्कूलों और प्रिंसिपलों के लिए", shell_privacy: "गोपनीयता", shell_business: "बिज़नेस और टीमों के लिए", shell_wa_tool: "{title}: AI की पाठशाला का मुफ़्त टूल। न साइन-अप, न विज्ञापन, आपकी फ़ाइलें आपके डिवाइस पर ही रहती हैं, 12 भारतीय भाषाओं में। यहाँ खोलें: {url}", shell_cta: "हर हफ़्ते नए मुफ़्त ऐप्स: अपडेट पाएँ", shell_cta_hide: "यह सुझाव छिपाएँ", nav_schools: "स्कूल", nav_business: "बिज़नेस", nav_guides: "गाइड", nav_videos: "वीडियो", nav_about: "हमारे बारे में", nav_contact: "संपर्क", shell_terms: "शर्तें", foot_tagline: "सबके लिए मुफ़्त AI टूल और AI की पढ़ाई, 12 भारतीय भाषाओं में।", foot_col_explore: "देखें", foot_col_follow: "सीखें और जुड़ें", foot_source: "सोर्स कोड (GitHub)", foot_zip: "सभी ऐप्स डाउनलोड करें (ZIP)", vid_title: "मुफ़्त वीडियो से AI सीखें", vid_sub: "असली स्क्रीन पर स्टेप-बाय-स्टेप पाठ, हिंदी और English में। यहीं चलाकर देखें।", vid_all: "सभी", vid_hi: "हिंदी", vid_en: "अंग्रेज़ी", vid_more: "सभी वीडियो देखें", vid_yt: "YouTube पर देखें", vid_min: "{n} मिनट", vid_play: "वीडियो चलाएँ: {title}", vid_note: "वीडियो YouTube (प्राइवेसी मोड) से तभी चलते हैं जब आप प्ले दबाते हैं।" },
    bn: { bgm: 'ব্যাকগ্রাউন্ড মিউজিক', bgm_level: 'মিউজিকের আওয়াজ', bgm_hint: 'হালকা সুর বাজছে। বন্ধ করতে উপরে ♪ চাপুন।', follow_line: 'নতুন ফ্রি পাঠের জন্য আমাদের ফলো করুন', pane_help: 'সাহায্য', pane_home: 'হোম', pane_tool: 'টুল', pane_more: 'আরও', pane_label: 'এই পাতার অংশ', library: 'সব অ্যাপ', brand: 'AI পাঠশালা', foot_press: 'প্রেস কিট', foot_col_popular: 'জনপ্রিয় বিষয়', vid_c_how: 'কীভাবে কাজ করে', vid_c_safe: 'অনলাইনে নিরাপদ থাকুন', vid_c_study: 'পড়াশোনা ও ক্লাসের বিনামূল্যের টুল', vid_c_work: 'কাজ, দোকান ও বাড়ির বিনামূল্যের টুল', vid_long: 'পুরো পাঠ', vid_shorts: 'Shorts', vid_tool: 'এই টুলটি খুলুন', vid_n: '{n}টি ভিডিও', language: 'ভাষা', theme: 'লাইট / ডার্ক থিম', print: 'প্রিন্ট', reset: 'রিসেট', start: 'শুরু করুন', stop: 'থামান', pause: 'বিরতি', resume: 'আবার শুরু', next: 'পরের', previous: 'আগের', save: 'সেভ করুন', download: 'ডাউনলোড', upload: 'আপলোড', copy: 'কপি করুন', copied: 'কপি হয়েছে!', clear: 'মুছুন', add: 'যোগ করুন', delete: 'মুছে ফেলুন', edit: 'সম্পাদনা', close: 'বন্ধ করুন', cancel: 'বাতিল', done: 'সম্পন্ন', yes: 'হ্যাঁ', no: 'না', help: 'কীভাবে ব্যবহার করবেন', score: 'স্কোর', correct: 'সঠিক!', wrong: 'একটু ভুল হয়েছে', try_again: 'আবার চেষ্টা করুন', share: 'শেয়ার করুন', fullscreen: 'পূর্ণ পর্দা', import: 'ইমপোর্ট', export: 'এক্সপোর্ট', loading: 'লোড হচ্ছে…', settings: 'সেটিংস', search: 'খুঁজুন', example: 'উদাহরণ', result: 'ফলাফল', total: 'মোট', footer_free: "সবার জন্য বিনামূল্যে · শিক্ষার্থীদের সাইন-আপ লাগে না · বিজ্ঞাপন নেই · আপনার ডেটা আপনার ডিভাইসেই থাকে (ঐচ্ছিক লাইভ কুইজ ছাড়া)", footer_channel: 'YouTube-এ হিন্দিতে AI শিখুন', saved_local: 'শুধু এই ডিভাইসেই সেভ হয়', needs_internet: 'প্রথমবার খুলতে ইন্টারনেট লাগে', needs_camera: 'ক্যামেরা ব্যবহার করে', needs_mic: 'মাইক্রোফোন ব্যবহার করে', no_voice: 'এই ডিভাইসে এই ভাষার কণ্ঠস্বর নেই। Android-এ Chrome ব্যবহার করে দেখুন বা সেটিংসে ভয়েস যোগ করুন।', confirm_reset: 'সব মুছে আবার শুরু করবেন?', offline_ready: 'অফলাইনে চলার জন্য প্রস্তুত', shell_wa: "WhatsApp-এ শেয়ার করুন", shell_wa_msg: "{title}: স্কুলের শিক্ষার্থীদের জন্য বিনামূল্যের অ্যাপ। সাইন-আপ নেই, বিজ্ঞাপন নেই, 12টি ভারতীয় ভাষায় চলে। এখানে খুলুন: {url}", shell_schools: "স্কুল ও প্রধান শিক্ষকদের জন্য", shell_privacy: "গোপনীয়তা", shell_business: "ব্যবসা ও টিমের জন্য", shell_wa_tool: "{title}: AI পাঠশালার বিনামূল্যের টুল। সাইন-আপ নেই, বিজ্ঞাপন নেই, আপনার ফাইল আপনার ডিভাইসেই থাকে, 12টি ভারতীয় ভাষায়। এখানে খুলুন: {url}", shell_cta: "প্রতি সপ্তাহে নতুন বিনামূল্যের অ্যাপ: আপডেট পান", shell_cta_hide: "এই বার্তাটি লুকান", nav_schools: "স্কুল", nav_business: "ব্যবসা", nav_guides: "গাইড", nav_videos: "ভিডিও", nav_about: "আমাদের কথা", nav_contact: "যোগাযোগ", shell_terms: "শর্তাবলি", foot_tagline: "সবার জন্য বিনামূল্যে AI টুল আর AI শেখা, 12টি ভারতীয় ভাষায়।", foot_col_explore: "ঘুরে দেখুন", foot_col_follow: "শিখুন ও যুক্ত থাকুন", foot_source: "সোর্স কোড (GitHub)", foot_zip: "সব অ্যাপ ডাউনলোড করুন (ZIP)", vid_title: "বিনামূল্যে ভিডিও দেখে AI শিখুন", vid_sub: "আসল স্ক্রিনে ধাপে ধাপে পাঠ, হিন্দি ও ইংরেজিতে। এখানেই চালিয়ে দেখুন।", vid_all: "সব", vid_hi: "হিন্দি", vid_en: "ইংরেজি", vid_more: "সব ভিডিও দেখুন", vid_yt: "YouTube-এ দেখুন", vid_min: "{n} মিনিট", vid_play: "ভিডিও চালান: {title}", vid_note: "আপনি প্লে টিপলে তবেই ভিডিও YouTube (প্রাইভেসি মোড) থেকে চলে।" },
    mr: { bgm: 'पार्श्वसंगीत', bgm_level: 'संगीताचा आवाज', bgm_hint: 'हलके संगीत सुरू आहे. बंद करण्यासाठी वर ♪ दाबा.', follow_line: 'नवीन मोफत धड्यांसाठी आम्हाला फॉलो करा', pane_help: 'मदत', pane_home: 'होम', pane_tool: 'टूल', pane_more: 'आणखी', pane_label: 'या पानाचे भाग', library: 'सर्व ॲप्स', brand: 'AI की पाठशाला', foot_press: 'प्रेस किट', foot_col_popular: 'लोकप्रिय विषय', vid_c_how: 'हे कसे काम करते', vid_c_safe: 'ऑनलाइन सुरक्षित राहा', vid_c_study: 'अभ्यास आणि वर्गासाठी मोफत टूल्स', vid_c_work: 'काम, दुकान आणि घरासाठी मोफत टूल्स', vid_long: 'पूर्ण धडे', vid_shorts: 'Shorts', vid_tool: 'हे टूल उघडा', vid_n: '{n} व्हिडिओ', language: 'भाषा', theme: 'लाइट / डार्क थीम', print: 'प्रिंट करा', reset: 'रीसेट', start: 'सुरू करा', stop: 'थांबवा', pause: 'विराम', resume: 'पुन्हा सुरू करा', next: 'पुढे', previous: 'मागे', save: 'सेव्ह करा', download: 'डाउनलोड', upload: 'अपलोड', copy: 'कॉपी करा', copied: 'कॉपी झाले!', clear: 'साफ करा', add: 'जोडा', delete: 'काढून टाका', edit: 'बदला', close: 'बंद करा', cancel: 'रद्द करा', done: 'झाले', yes: 'हो', no: 'नाही', help: 'कसे वापरायचे', score: 'गुण', correct: 'बरोबर!', wrong: 'थोडक्यात चुकले', try_again: 'पुन्हा प्रयत्न करा', share: 'शेअर करा', fullscreen: 'पूर्ण स्क्रीन', import: 'इम्पोर्ट', export: 'एक्सपोर्ट', loading: 'लोड होत आहे…', settings: 'सेटिंग्ज', search: 'शोधा', example: 'उदाहरण', result: 'निकाल', total: 'एकूण', footer_free: "सर्वांसाठी मोफत · विद्यार्थ्यांना साइन-अप नाही · जाहिराती नाहीत · तुमचा डेटा तुमच्याच डिव्हाइसवर राहतो (ऐच्छिक लाइव्ह क्विझ सोडून)", footer_channel: 'YouTube वर हिंदीत AI शिका', saved_local: 'फक्त याच डिव्हाइसवर सेव्ह होते', needs_internet: 'पहिल्यांदा उघडताना इंटरनेट लागते', needs_camera: 'कॅमेरा वापरते', needs_mic: 'मायक्रोफोन वापरते', no_voice: 'या डिव्हाइसवर या भाषेचा आवाज नाही. Android वर Chrome वापरून पाहा किंवा सेटिंग्जमध्ये आवाज जोडा.', confirm_reset: 'सर्व काही पुसून पुन्हा सुरू करायचे?', offline_ready: 'ऑफलाइन वापरासाठी तयार', shell_wa: "WhatsApp वर शेअर करा", shell_wa_msg: "{title}: शाळेतील विद्यार्थ्यांसाठी मोफत ॲप. साइन-अप नाही, जाहिराती नाहीत, 12 भारतीय भाषांमध्ये चालते. इथे उघडा: {url}", shell_schools: "शाळा आणि मुख्याध्यापकांसाठी", shell_privacy: "गोपनीयता", shell_business: "व्यवसाय आणि टीमसाठी", shell_wa_tool: "{title}: AI की पाठशाला कडून मोफत साधन. साइन-अप नाही, जाहिराती नाहीत, तुमच्या फाइल्स तुमच्याच डिव्हाइसवर राहतात, 12 भारतीय भाषांमध्ये. इथे उघडा: {url}", shell_cta: "दर आठवड्याला नवीन मोफत ॲप्स: अपडेट मिळवा", shell_cta_hide: "हा संदेश लपवा", nav_schools: "शाळा", nav_business: "व्यवसाय", nav_guides: "मार्गदर्शक", nav_videos: "व्हिडिओ", nav_about: "आमच्याबद्दल", nav_contact: "संपर्क", shell_terms: "अटी", foot_tagline: "सर्वांसाठी मोफत AI टूल्स आणि AI शिक्षण, 12 भारतीय भाषांमध्ये.", foot_col_explore: "पाहा", foot_col_follow: "शिका आणि जोडलेले राहा", foot_source: "सोर्स कोड (GitHub)", foot_zip: "सर्व ॲप्स डाउनलोड करा (ZIP)", vid_title: "मोफत व्हिडिओंमधून AI शिका", vid_sub: "खऱ्या स्क्रीनवर टप्प्याटप्प्याने धडे, हिंदी आणि इंग्रजीत. इथेच चालवून पाहा.", vid_all: "सर्व", vid_hi: "हिंदी", vid_en: "इंग्रजी", vid_more: "सर्व व्हिडिओ पाहा", vid_yt: "YouTube वर पाहा", vid_min: "{n} मिनिटे", vid_play: "व्हिडिओ चालवा: {title}", vid_note: "तुम्ही प्ले दाबल्यावरच व्हिडिओ YouTube (प्रायव्हसी मोड) वरून चालतात." },
    gu: { bgm: 'બેકગ્રાઉન્ડ મ્યુઝિક', bgm_level: 'મ્યુઝિકનો અવાજ', bgm_hint: 'હળવું સંગીત વાગે છે. બંધ કરવા ઉપર ♪ દબાવો.', follow_line: 'નવા મફત પાઠ માટે અમને ફૉલો કરો', pane_help: 'મદદ', pane_home: 'હોમ', pane_tool: 'ટૂલ', pane_more: 'વધુ', pane_label: 'આ પેજના ભાગ', library: 'બધી ઍપ્સ', brand: 'AI પાઠશાળા', foot_press: 'પ્રેસ કિટ', foot_col_popular: 'લોકપ્રિય વિષયો', vid_c_how: 'આ કેવી રીતે કામ કરે છે', vid_c_safe: 'ઓનલાઇન સુરક્ષિત રહો', vid_c_study: 'અભ્યાસ અને વર્ગ માટે મફત ટૂલ્સ', vid_c_work: 'કામ, દુકાન અને ઘર માટે મફત ટૂલ્સ', vid_long: 'પૂરા પાઠ', vid_shorts: 'Shorts', vid_tool: 'આ ટૂલ ખોલો', vid_n: '{n} વીડિયો', language: 'ભાષા', theme: 'લાઇટ / ડાર્ક થીમ', print: 'પ્રિન્ટ કરો', reset: 'રીસેટ', start: 'શરૂ કરો', stop: 'રોકો', pause: 'વિરામ', resume: 'ફરી શરૂ કરો', next: 'આગળ', previous: 'પાછળ', save: 'સેવ કરો', download: 'ડાઉનલોડ', upload: 'અપલોડ', copy: 'કૉપિ કરો', copied: 'કૉપિ થયું!', clear: 'સાફ કરો', add: 'ઉમેરો', delete: 'કાઢી નાખો', edit: 'ફેરફાર કરો', close: 'બંધ કરો', cancel: 'રદ કરો', done: 'થઈ ગયું', yes: 'હા', no: 'ના', help: 'કેવી રીતે વાપરવું', score: 'સ્કોર', correct: 'સાચું!', wrong: 'થોડું ચૂકી ગયા', try_again: 'ફરી પ્રયાસ કરો', share: 'શેર કરો', fullscreen: 'પૂર્ણ સ્ક્રીન', import: 'ઇમ્પોર્ટ', export: 'એક્સપોર્ટ', loading: 'લોડ થઈ રહ્યું છે…', settings: 'સેટિંગ્સ', search: 'શોધો', example: 'ઉદાહરણ', result: 'પરિણામ', total: 'કુલ', footer_free: "સૌના માટે મફત · વિદ્યાર્થીઓ માટે સાઇન-અપ નહીં · જાહેરાત નહીં · તમારો ડેટા તમારા ડિવાઇસ પર જ રહે છે (વૈકલ્પિક લાઇવ ક્વિઝ સિવાય)", footer_channel: 'YouTube પર હિન્દીમાં AI શીખો', saved_local: 'ફક્ત આ ડિવાઇસ પર જ સેવ થાય છે', needs_internet: 'પહેલી વાર ખોલવા ઇન્ટરનેટ જોઈએ', needs_camera: 'કૅમેરા વાપરે છે', needs_mic: 'માઇક્રોફોન વાપરે છે', no_voice: 'આ ડિવાઇસ પર આ ભાષાનો અવાજ નથી. Android પર Chrome અજમાવો અથવા સેટિંગ્સમાં અવાજ ઉમેરો.', confirm_reset: 'બધું ભૂંસીને ફરી શરૂ કરવું છે?', offline_ready: 'ઑફલાઇન ચલાવવા તૈયાર', shell_wa: "WhatsApp પર શેર કરો", shell_wa_msg: "{title}: શાળાના વિદ્યાર્થીઓ માટે મફત ઍપ. સાઇન-અપ નહીં, જાહેરાત નહીં, 12 ભારતીય ભાષાઓમાં ચાલે છે. અહીં ખોલો: {url}", shell_schools: "શાળાઓ અને આચાર્યો માટે", shell_privacy: "ગોપનીયતા", shell_business: "વ્યવસાય અને ટીમો માટે", shell_wa_tool: "{title}: AI પાઠશાળાનું મફત ટૂલ. સાઇન-અપ નહીં, જાહેરાત નહીં, તમારી ફાઇલો તમારા ડિવાઇસ પર જ રહે છે, 12 ભારતીય ભાષાઓમાં. અહીં ખોલો: {url}", shell_cta: "દર અઠવાડિયે નવી મફત ઍપ્સ: અપડેટ મેળવો", shell_cta_hide: "આ સંદેશ છુપાવો", nav_schools: "શાળાઓ", nav_business: "વ્યવસાય", nav_guides: "માર્ગદર્શિકા", nav_videos: "વીડિયો", nav_about: "અમારા વિશે", nav_contact: "સંપર્ક", shell_terms: "શરતો", foot_tagline: "સૌ માટે મફત AI ટૂલ્સ અને AI શિક્ષણ, 12 ભારતીય ભાષાઓમાં.", foot_col_explore: "જુઓ", foot_col_follow: "શીખો અને જોડાઓ", foot_source: "સોર્સ કોડ (GitHub)", foot_zip: "બધી ઍપ્સ ડાઉનલોડ કરો (ZIP)", vid_title: "મફત વીડિયોથી AI શીખો", vid_sub: "સાચી સ્ક્રીન પર સ્ટેપ-બાય-સ્ટેપ પાઠ, હિન્દી અને અંગ્રેજીમાં. અહીં જ ચલાવીને જુઓ.", vid_all: "બધા", vid_hi: "હિન્દી", vid_en: "અંગ્રેજી", vid_more: "બધા વીડિયો જુઓ", vid_yt: "YouTube પર જુઓ", vid_min: "{n} મિનિટ", vid_play: "વીડિયો ચલાવો: {title}", vid_note: "તમે પ્લે દબાવો ત્યારે જ વીડિયો YouTube (પ્રાઇવસી મોડ) પરથી ચાલે છે." },
    pa: { bgm: 'ਬੈਕਗ੍ਰਾਊਂਡ ਸੰਗੀਤ', bgm_level: 'ਸੰਗੀਤ ਦੀ ਆਵਾਜ਼', bgm_hint: 'ਹਲਕਾ ਸੰਗੀਤ ਚੱਲ ਰਿਹਾ ਹੈ। ਬੰਦ ਕਰਨ ਲਈ ਉੱਪਰ ♪ ਦਬਾਓ।', follow_line: 'ਨਵੇਂ ਮੁਫ਼ਤ ਪਾਠਾਂ ਲਈ ਸਾਨੂੰ ਫਾਲੋ ਕਰੋ', pane_help: 'ਮਦਦ', pane_home: 'ਹੋਮ', pane_tool: 'ਟੂਲ', pane_more: 'ਹੋਰ', pane_label: 'ਇਸ ਪੰਨੇ ਦੇ ਹਿੱਸੇ', library: 'ਸਾਰੀਆਂ ਐਪਾਂ', brand: 'AI ਪਾਠਸ਼ਾਲਾ', foot_press: 'ਪ੍ਰੈੱਸ ਕਿੱਟ', foot_col_popular: 'ਪ੍ਰਸਿੱਧ ਵਿਸ਼ੇ', vid_c_how: 'ਇਹ ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹੈ', vid_c_safe: 'ਆਨਲਾਈਨ ਸੁਰੱਖਿਅਤ ਰਹੋ', vid_c_study: 'ਪੜ੍ਹਾਈ ਅਤੇ ਕਲਾਸ ਲਈ ਮੁਫ਼ਤ ਟੂਲ', vid_c_work: 'ਕੰਮ, ਦੁਕਾਨ ਅਤੇ ਘਰ ਲਈ ਮੁਫ਼ਤ ਟੂਲ', vid_long: 'ਪੂਰੇ ਪਾਠ', vid_shorts: 'Shorts', vid_tool: 'ਇਹ ਟੂਲ ਖੋਲ੍ਹੋ', vid_n: '{n} ਵੀਡੀਓ', language: 'ਭਾਸ਼ਾ', theme: 'ਲਾਈਟ / ਡਾਰਕ ਥੀਮ', print: 'ਪ੍ਰਿੰਟ ਕਰੋ', reset: 'ਰੀਸੈੱਟ', start: 'ਸ਼ੁਰੂ ਕਰੋ', stop: 'ਰੋਕੋ', pause: 'ਵਿਰਾਮ', resume: 'ਮੁੜ ਸ਼ੁਰੂ ਕਰੋ', next: 'ਅੱਗੇ', previous: 'ਪਿੱਛੇ', save: 'ਸੇਵ ਕਰੋ', download: 'ਡਾਊਨਲੋਡ', upload: 'ਅੱਪਲੋਡ', copy: 'ਕਾਪੀ ਕਰੋ', copied: 'ਕਾਪੀ ਹੋ ਗਿਆ!', clear: 'ਸਾਫ਼ ਕਰੋ', add: 'ਜੋੜੋ', delete: 'ਮਿਟਾਓ', edit: 'ਬਦਲੋ', close: 'ਬੰਦ ਕਰੋ', cancel: 'ਰੱਦ ਕਰੋ', done: 'ਹੋ ਗਿਆ', yes: 'ਹਾਂ', no: 'ਨਹੀਂ', help: 'ਕਿਵੇਂ ਵਰਤਣਾ ਹੈ', score: 'ਅੰਕ', correct: 'ਸਹੀ!', wrong: 'ਥੋੜ੍ਹਾ ਜਿਹਾ ਖੁੰਝ ਗਏ', try_again: 'ਫਿਰ ਕੋਸ਼ਿਸ਼ ਕਰੋ', share: 'ਸਾਂਝਾ ਕਰੋ', fullscreen: 'ਪੂਰੀ ਸਕ੍ਰੀਨ', import: 'ਇੰਪੋਰਟ', export: 'ਐਕਸਪੋਰਟ', loading: 'ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ…', settings: 'ਸੈਟਿੰਗਾਂ', search: 'ਖੋਜੋ', example: 'ਉਦਾਹਰਨ', result: 'ਨਤੀਜਾ', total: 'ਕੁੱਲ', footer_free: "ਸਭ ਲਈ ਮੁਫ਼ਤ · ਵਿਦਿਆਰਥੀਆਂ ਲਈ ਕੋਈ ਸਾਈਨ-ਅੱਪ ਨਹੀਂ · ਕੋਈ ਇਸ਼ਤਿਹਾਰ ਨਹੀਂ · ਤੁਹਾਡਾ ਡਾਟਾ ਤੁਹਾਡੇ ਡਿਵਾਈਸ 'ਤੇ ਹੀ ਰਹਿੰਦਾ ਹੈ (ਚੋਣਵੇਂ ਲਾਈਵ ਕੁਇਜ਼ ਤੋਂ ਸਿਵਾ)", footer_channel: 'YouTube \'ਤੇ ਹਿੰਦੀ ਵਿੱਚ AI ਸਿੱਖੋ', saved_local: 'ਸਿਰਫ਼ ਇਸੇ ਡਿਵਾਈਸ \'ਤੇ ਸੇਵ ਹੁੰਦਾ ਹੈ', needs_internet: 'ਪਹਿਲੀ ਵਾਰ ਖੋਲ੍ਹਣ ਲਈ ਇੰਟਰਨੈੱਟ ਚਾਹੀਦਾ ਹੈ', needs_camera: 'ਕੈਮਰਾ ਵਰਤਦੀ ਹੈ', needs_mic: 'ਮਾਈਕ੍ਰੋਫ਼ੋਨ ਵਰਤਦੀ ਹੈ', no_voice: 'ਇਸ ਡਿਵਾਈਸ \'ਤੇ ਇਸ ਭਾਸ਼ਾ ਦੀ ਆਵਾਜ਼ ਨਹੀਂ ਹੈ। Android \'ਤੇ Chrome ਵਰਤ ਕੇ ਦੇਖੋ ਜਾਂ ਸੈਟਿੰਗਾਂ ਵਿੱਚ ਆਵਾਜ਼ ਜੋੜੋ।', confirm_reset: 'ਸਭ ਕੁਝ ਮਿਟਾ ਕੇ ਮੁੜ ਸ਼ੁਰੂ ਕਰੀਏ?', offline_ready: 'ਆਫ਼ਲਾਈਨ ਚੱਲਣ ਲਈ ਤਿਆਰ', shell_wa: "WhatsApp 'ਤੇ ਸਾਂਝਾ ਕਰੋ", shell_wa_msg: "{title}: ਸਕੂਲ ਦੇ ਵਿਦਿਆਰਥੀਆਂ ਲਈ ਮੁਫ਼ਤ ਐਪ। ਨਾ ਸਾਈਨ-ਅੱਪ, ਨਾ ਇਸ਼ਤਿਹਾਰ, 12 ਭਾਰਤੀ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ ਚੱਲਦੀ ਹੈ। ਇੱਥੇ ਖੋਲ੍ਹੋ: {url}", shell_schools: "ਸਕੂਲਾਂ ਅਤੇ ਪ੍ਰਿੰਸੀਪਲਾਂ ਲਈ", shell_privacy: "ਪਰਦੇਦਾਰੀ", shell_business: "ਕਾਰੋਬਾਰ ਅਤੇ ਟੀਮਾਂ ਲਈ", shell_wa_tool: "{title}: AI ਪਾਠਸ਼ਾਲਾ ਦਾ ਮੁਫ਼ਤ ਟੂਲ। ਨਾ ਸਾਈਨ-ਅੱਪ, ਨਾ ਇਸ਼ਤਿਹਾਰ, ਤੁਹਾਡੀਆਂ ਫ਼ਾਈਲਾਂ ਤੁਹਾਡੇ ਡਿਵਾਈਸ 'ਤੇ ਹੀ ਰਹਿੰਦੀਆਂ ਹਨ, 12 ਭਾਰਤੀ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ। ਇੱਥੇ ਖੋਲ੍ਹੋ: {url}", shell_cta: "ਹਰ ਹਫ਼ਤੇ ਨਵੀਆਂ ਮੁਫ਼ਤ ਐਪਾਂ: ਅੱਪਡੇਟ ਲਓ", shell_cta_hide: "ਇਹ ਸੁਨੇਹਾ ਲੁਕਾਓ", nav_schools: "ਸਕੂਲ", nav_business: "ਕਾਰੋਬਾਰ", nav_guides: "ਗਾਈਡ", nav_videos: "ਵੀਡੀਓ", nav_about: "ਸਾਡੇ ਬਾਰੇ", nav_contact: "ਸੰਪਰਕ", shell_terms: "ਸ਼ਰਤਾਂ", foot_tagline: "ਸਭ ਲਈ ਮੁਫ਼ਤ AI ਟੂਲ ਅਤੇ AI ਦੀ ਪੜ੍ਹਾਈ, 12 ਭਾਰਤੀ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ।", foot_col_explore: "ਵੇਖੋ", foot_col_follow: "ਸਿੱਖੋ ਅਤੇ ਜੁੜੋ", foot_source: "ਸੋਰਸ ਕੋਡ (GitHub)", foot_zip: "ਸਾਰੀਆਂ ਐਪਾਂ ਡਾਊਨਲੋਡ ਕਰੋ (ZIP)", vid_title: "ਮੁਫ਼ਤ ਵੀਡੀਓ ਨਾਲ AI ਸਿੱਖੋ", vid_sub: "ਅਸਲ ਸਕ੍ਰੀਨ 'ਤੇ ਕਦਮ-ਦਰ-ਕਦਮ ਪਾਠ, ਹਿੰਦੀ ਅਤੇ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ। ਇੱਥੇ ਹੀ ਚਲਾ ਕੇ ਵੇਖੋ।", vid_all: "ਸਾਰੇ", vid_hi: "ਹਿੰਦੀ", vid_en: "ਅੰਗਰੇਜ਼ੀ", vid_more: "ਸਾਰੇ ਵੀਡੀਓ ਵੇਖੋ", vid_yt: "YouTube 'ਤੇ ਵੇਖੋ", vid_min: "{n} ਮਿੰਟ", vid_play: "ਵੀਡੀਓ ਚਲਾਓ: {title}", vid_note: "ਤੁਹਾਡੇ ਪਲੇ ਦਬਾਉਣ 'ਤੇ ਹੀ ਵੀਡੀਓ YouTube (ਪ੍ਰਾਈਵੇਸੀ ਮੋਡ) ਤੋਂ ਚੱਲਦੇ ਹਨ।" },
    or: { bgm: 'ପୃଷ୍ଠଭୂମି ସଙ୍ଗୀତ', bgm_level: 'ସଙ୍ଗୀତର ଆୱାଜ', bgm_hint: 'ହାଲୁକା ସଙ୍ଗୀତ ବାଜୁଛି। ବନ୍ଦ କରିବାକୁ ଉପରେ ♪ ଦବାନ୍ତୁ।', follow_line: 'ନୂଆ ମାଗଣା ପାଠ ପାଇଁ ଆମକୁ ଫଲୋ କରନ୍ତୁ', pane_help: 'ସାହାଯ୍ୟ', pane_home: 'ହୋମ୍', pane_tool: 'ଟୁଲ୍', pane_more: 'ଅଧିକ', pane_label: 'ଏହି ପୃଷ୍ଠାର ଭାଗ', library: 'ସମସ୍ତ ଆପ୍', brand: 'AI ପାଠଶାଳା', foot_press: 'ପ୍ରେସ୍ କିଟ୍', foot_col_popular: 'ଲୋକପ୍ରିୟ ବିଷୟ', vid_c_how: 'ଏହା କିପରି କାମ କରେ', vid_c_safe: 'ଅନଲାଇନରେ ସୁରକ୍ଷିତ ରୁହନ୍ତୁ', vid_c_study: 'ପଢ଼ା ଓ କ୍ଲାସ ପାଇଁ ମାଗଣା ଟୁଲ', vid_c_work: 'କାମ, ଦୋକାନ ଓ ଘର ପାଇଁ ମାଗଣା ଟୁଲ', vid_long: 'ପୂରା ପାଠ', vid_shorts: 'Shorts', vid_tool: 'ଏହି ଟୁଲ ଖୋଲନ୍ତୁ', vid_n: '{n}ଟି ଭିଡିଓ', language: 'ଭାଷା', theme: 'ଲାଇଟ୍ / ଡାର୍କ ଥିମ୍', print: 'ପ୍ରିଣ୍ଟ କରନ୍ତୁ', reset: 'ରିସେଟ୍', start: 'ଆରମ୍ଭ କରନ୍ତୁ', stop: 'ବନ୍ଦ କରନ୍ତୁ', pause: 'ବିରତି', resume: 'ପୁଣି ଆରମ୍ଭ', next: 'ପରବର୍ତ୍ତୀ', previous: 'ପୂର୍ବବର୍ତ୍ତୀ', save: 'ସେଭ୍ କରନ୍ତୁ', download: 'ଡାଉନଲୋଡ୍', upload: 'ଅପଲୋଡ୍', copy: 'କପି କରନ୍ତୁ', copied: 'କପି ହେଲା!', clear: 'ସଫା କରନ୍ତୁ', add: 'ଯୋଡ଼ନ୍ତୁ', delete: 'ବିଲୋପ କରନ୍ତୁ', edit: 'ସମ୍ପାଦନ', close: 'ବନ୍ଦ କରନ୍ତୁ', cancel: 'ବାତିଲ୍', done: 'ହୋଇଗଲା', yes: 'ହଁ', no: 'ନା', help: 'କିପରି ବ୍ୟବହାର କରିବେ', score: 'ସ୍କୋର୍', correct: 'ଠିକ୍!', wrong: 'ଟିକିଏ ଭୁଲ୍ ହେଲା', try_again: 'ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ', share: 'ସେୟାର୍ କରନ୍ତୁ', fullscreen: 'ପୂର୍ଣ୍ଣ ସ୍କ୍ରିନ୍', import: 'ଇମ୍ପୋର୍ଟ', export: 'ଏକ୍ସପୋର୍ଟ', loading: 'ଲୋଡ୍ ହେଉଛି…', settings: 'ସେଟିଂସ୍', search: 'ଖୋଜନ୍ତୁ', example: 'ଉଦାହରଣ', result: 'ଫଳାଫଳ', total: 'ମୋଟ', footer_free: "ସମସ୍ତଙ୍କ ପାଇଁ ମାଗଣା · ଛାତ୍ରଛାତ୍ରୀଙ୍କ ପାଇଁ ସାଇନ୍-ଅପ୍ ନାହିଁ · ବିଜ୍ଞାପନ ନାହିଁ · ଆପଣଙ୍କ ଡାଟା ଆପଣଙ୍କ ଡିଭାଇସରେ ହିଁ ରହେ (ଇଚ୍ଛାଧୀନ ଲାଇଭ୍ କୁଇଜ୍ ଛଡ଼ା)", footer_channel: 'YouTube ରେ ହିନ୍ଦୀରେ AI ଶିଖନ୍ତୁ', saved_local: 'କେବଳ ଏହି ଡିଭାଇସରେ ସେଭ୍ ହୁଏ', needs_internet: 'ପ୍ରଥମ ଥର ଖୋଲିବାକୁ ଇଣ୍ଟରନେଟ୍ ଦରକାର', needs_camera: 'କ୍ୟାମେରା ବ୍ୟବହାର କରେ', needs_mic: 'ମାଇକ୍ରୋଫୋନ୍ ବ୍ୟବହାର କରେ', no_voice: 'ଏହି ଡିଭାଇସରେ ଏହି ଭାଷାର ସ୍ୱର ନାହିଁ। Android ରେ Chrome ଚେଷ୍ଟା କରନ୍ତୁ କିମ୍ବା ସେଟିଂସରେ ସ୍ୱର ଯୋଡ଼ନ୍ତୁ।', confirm_reset: 'ସବୁକିଛି ଲିଭାଇ ପୁଣି ଆରମ୍ଭ କରିବେ?', offline_ready: 'ଅଫଲାଇନ୍ ଚାଲିବାକୁ ପ୍ରସ୍ତୁତ', shell_wa: "WhatsApp ରେ ସେୟାର୍ କରନ୍ତୁ", shell_wa_msg: "{title}: ବିଦ୍ୟାଳୟ ଛାତ୍ରଛାତ୍ରୀଙ୍କ ପାଇଁ ମାଗଣା ଆପ୍। ସାଇନ୍-ଅପ୍ ନାହିଁ, ବିଜ୍ଞାପନ ନାହିଁ, 12ଟି ଭାରତୀୟ ଭାଷାରେ ଚାଲେ। ଏଠାରେ ଖୋଲନ୍ତୁ: {url}", shell_schools: "ବିଦ୍ୟାଳୟ ଓ ପ୍ରଧାନ ଶିକ୍ଷକଙ୍କ ପାଇଁ", shell_privacy: "ଗୋପନୀୟତା", shell_business: "ବ୍ୟବସାୟ ଓ ଟିମ୍ ପାଇଁ", shell_wa_tool: "{title}: AI ପାଠଶାଳାର ମାଗଣା ଟୁଲ୍। ସାଇନ୍-ଅପ୍ ନାହିଁ, ବିଜ୍ଞାପନ ନାହିଁ, ଆପଣଙ୍କ ଫାଇଲ୍ ଆପଣଙ୍କ ଡିଭାଇସରେ ହିଁ ରହେ, 12ଟି ଭାରତୀୟ ଭାଷାରେ। ଏଠାରେ ଖୋଲନ୍ତୁ: {url}", shell_cta: "ପ୍ରତି ସପ୍ତାହରେ ନୂଆ ମାଗଣା ଆପ୍: ଅପଡେଟ୍ ପାଆନ୍ତୁ", shell_cta_hide: "ଏହି ବାର୍ତ୍ତା ଲୁଚାନ୍ତୁ", nav_schools: "ବିଦ୍ୟାଳୟ", nav_business: "ବ୍ୟବସାୟ", nav_guides: "ଗାଇଡ୍", nav_videos: "ଭିଡିଓ", nav_about: "ଆମ ବିଷୟରେ", nav_contact: "ଯୋଗାଯୋଗ", shell_terms: "ସର୍ତ୍ତାବଳୀ", foot_tagline: "ସମସ୍ତଙ୍କ ପାଇଁ ମାଗଣା AI ଟୁଲ୍ ଓ AI ଶିକ୍ଷା, 12ଟି ଭାରତୀୟ ଭାଷାରେ।", foot_col_explore: "ଦେଖନ୍ତୁ", foot_col_follow: "ଶିଖନ୍ତୁ ଓ ଯୋଡ଼ି ହୁଅନ୍ତୁ", foot_source: "ସୋର୍ସ କୋଡ୍ (GitHub)", foot_zip: "ସମସ୍ତ ଆପ୍ ଡାଉନଲୋଡ୍ କରନ୍ତୁ (ZIP)", vid_title: "ମାଗଣା ଭିଡିଓରୁ AI ଶିଖନ୍ତୁ", vid_sub: "ଅସଲି ସ୍କ୍ରିନରେ ପାହାଚ ପାହାଚ ପାଠ, ହିନ୍ଦୀ ଓ ଇଂରାଜୀରେ। ଏଠାରେ ହିଁ ଚଲାଇ ଦେଖନ୍ତୁ।", vid_all: "ସବୁ", vid_hi: "ହିନ୍ଦୀ", vid_en: "ଇଂରାଜୀ", vid_more: "ସବୁ ଭିଡିଓ ଦେଖନ୍ତୁ", vid_yt: "YouTube ରେ ଦେଖନ୍ତୁ", vid_min: "{n} ମିନିଟ୍", vid_play: "ଭିଡିଓ ଚଲାନ୍ତୁ: {title}", vid_note: "ଆପଣ ପ୍ଲେ ଦବାଇଲେ ହିଁ ଭିଡିଓ YouTube (ପ୍ରାଇଭେସି ମୋଡ୍) ରୁ ଚାଲେ।" },
    ta: { bgm: 'பின்னணி இசை', bgm_level: 'இசையின் ஒலி அளவு', bgm_hint: 'மென்மையான இசை ஒலிக்கிறது. நிறுத்த மேலே உள்ள ♪ ஐ அழுத்துங்கள்.', follow_line: 'புதிய இலவசப் பாடங்களுக்கு எங்களைப் பின்தொடருங்கள்', pane_help: 'உதவி', pane_home: 'முகப்பு', pane_tool: 'கருவி', pane_more: 'மேலும்', pane_label: 'இந்தப் பக்கத்தின் பகுதிகள்', library: 'அனைத்து செயலிகள்', brand: 'AI பாடசாலை', foot_press: 'பத்திரிகைத் தொகுப்பு', foot_col_popular: 'பிரபலமான தலைப்புகள்', vid_c_how: 'இது எப்படி வேலை செய்கிறது', vid_c_safe: 'ஆன்லைனில் பாதுகாப்பாக இருங்கள்', vid_c_study: 'படிப்பு மற்றும் வகுப்புக்கான இலவச கருவிகள்', vid_c_work: 'வேலை, கடை, வீட்டுக்கான இலவச கருவிகள்', vid_long: 'முழு பாடங்கள்', vid_shorts: 'Shorts', vid_tool: 'இந்தக் கருவியைத் திறக்கவும்', vid_n: '{n} வீடியோக்கள்', language: 'மொழி', theme: 'வெளிர் / இருண்ட தீம்', print: 'அச்சிடு', reset: 'மீட்டமை', start: 'தொடங்கு', stop: 'நிறுத்து', pause: 'இடைநிறுத்து', resume: 'தொடர்', next: 'அடுத்து', previous: 'முந்தைய', save: 'சேமி', download: 'பதிவிறக்கு', upload: 'பதிவேற்று', copy: 'நகலெடு', copied: 'நகலெடுக்கப்பட்டது!', clear: 'அழி', add: 'சேர்', delete: 'நீக்கு', edit: 'திருத்து', close: 'மூடு', cancel: 'ரத்து செய்', done: 'முடிந்தது', yes: 'ஆம்', no: 'இல்லை', help: 'பயன்படுத்துவது எப்படி', score: 'மதிப்பெண்', correct: 'சரி!', wrong: 'சற்று தவறு', try_again: 'மீண்டும் முயற்சி செய்', share: 'பகிர்', fullscreen: 'முழுத் திரை', import: 'இறக்குமதி', export: 'ஏற்றுமதி', loading: 'ஏற்றுகிறது…', settings: 'அமைப்புகள்', search: 'தேடு', example: 'எடுத்துக்காட்டு', result: 'முடிவு', total: 'மொத்தம்', footer_free: "அனைவருக்கும் இலவசம் · மாணவர்களுக்குப் பதிவு தேவையில்லை · விளம்பரங்கள் இல்லை · உங்கள் தரவு உங்கள் சாதனத்திலேயே இருக்கும் (விருப்ப நேரலை வினாடி வினா தவிர)", footer_channel: 'YouTube-இல் இந்தியில் AI கற்றுக்கொள்ளுங்கள்', saved_local: 'இந்த சாதனத்தில் மட்டுமே சேமிக்கப்படும்', needs_internet: 'முதல் முறை திறக்க இணையம் தேவை', needs_camera: 'கேமராவைப் பயன்படுத்துகிறது', needs_mic: 'மைக்ரோஃபோனைப் பயன்படுத்துகிறது', no_voice: 'இந்த சாதனத்தில் இந்த மொழிக்கான குரல் இல்லை. Android-இல் Chrome-ஐ முயற்சிக்கவும் அல்லது அமைப்புகளில் குரலைச் சேர்க்கவும்.', confirm_reset: 'அனைத்தையும் அழித்து மீண்டும் தொடங்கவா?', offline_ready: 'ஆஃப்லைனில் இயங்கத் தயார்', shell_wa: "WhatsApp-இல் பகிர்", shell_wa_msg: "{title}: பள்ளி மாணவர்களுக்கான இலவசச் செயலி. பதிவு இல்லை, விளம்பரம் இல்லை, 12 இந்திய மொழிகளில் இயங்கும். இங்கே திறக்கவும்: {url}", shell_schools: "பள்ளிகள் மற்றும் தலைமை ஆசிரியர்களுக்கு", shell_privacy: "தனியுரிமை", shell_business: "வணிகங்கள், குழுக்களுக்கு", shell_wa_tool: "{title}: AI பாடசாலையின் இலவசக் கருவி. பதிவு இல்லை, விளம்பரம் இல்லை, உங்கள் கோப்புகள் உங்கள் சாதனத்திலேயே இருக்கும், 12 இந்திய மொழிகளில். இங்கே திறக்கவும்: {url}", shell_cta: "ஒவ்வொரு வாரமும் புதிய இலவசச் செயலிகள்: தகவல் பெறுங்கள்", shell_cta_hide: "இந்தச் செய்தியை மறை", nav_schools: "பள்ளிகள்", nav_business: "வணிகம்", nav_guides: "வழிகாட்டிகள்", nav_videos: "வீடியோக்கள்", nav_about: "எங்களைப் பற்றி", nav_contact: "தொடர்பு", shell_terms: "விதிமுறைகள்", foot_tagline: "அனைவருக்கும் இலவச AI கருவிகளும் AI பாடங்களும், 12 இந்திய மொழிகளில்.", foot_col_explore: "ஆராயுங்கள்", foot_col_follow: "கற்றுக்கொள்ளுங்கள், இணைந்திருங்கள்", foot_source: "மூலக் குறியீடு (GitHub)", foot_zip: "அனைத்து செயலிகளையும் பதிவிறக்கு (ZIP)", vid_title: "இலவச வீடியோக்களில் AI கற்றுக்கொள்ளுங்கள்", vid_sub: "உண்மையான திரையில் படிப்படியான பாடங்கள், இந்தி மற்றும் ஆங்கிலத்தில். இங்கேயே இயக்கிப் பாருங்கள்.", vid_all: "அனைத்தும்", vid_hi: "இந்தி", vid_en: "ஆங்கிலம்", vid_more: "அனைத்து வீடியோக்களையும் பாருங்கள்", vid_yt: "YouTube-இல் பாருங்கள்", vid_min: "{n} நிமிடம்", vid_play: "வீடியோவை இயக்கு: {title}", vid_note: "நீங்கள் இயக்கு பொத்தானை அழுத்தும்போது மட்டுமே வீடியோ YouTube (தனியுரிமை முறை) மூலம் இயங்கும்." },
    te: { bgm: 'నేపథ్య సంగీతం', bgm_level: 'సంగీతం శబ్దం', bgm_hint: 'మెల్లని సంగీతం వస్తోంది. ఆపడానికి పైన ♪ నొక్కండి.', follow_line: 'కొత్త ఉచిత పాఠాల కోసం మమ్మల్ని ఫాలో అవ్వండి', pane_help: 'సహాయం', pane_home: 'హోమ్', pane_tool: 'టూల్', pane_more: 'మరిన్ని', pane_label: 'ఈ పేజీలోని భాగాలు', library: 'అన్ని యాప్‌లు', brand: 'AI పాఠశాల', foot_press: 'ప్రెస్ కిట్', foot_col_popular: 'ప్రముఖ అంశాలు', vid_c_how: 'ఇది ఎలా పనిచేస్తుంది', vid_c_safe: 'ఆన్‌లైన్‌లో సురక్షితంగా ఉండండి', vid_c_study: 'చదువు, క్లాస్ కోసం ఉచిత టూల్స్', vid_c_work: 'పని, దుకాణం, ఇంటి కోసం ఉచిత టూల్స్', vid_long: 'పూర్తి పాఠాలు', vid_shorts: 'Shorts', vid_tool: 'ఈ టూల్ తెరవండి', vid_n: '{n} వీడియోలు', language: 'భాష', theme: 'లైట్ / డార్క్ థీమ్', print: 'ప్రింట్ చేయండి', reset: 'రీసెట్', start: 'ప్రారంభించండి', stop: 'ఆపండి', pause: 'విరామం', resume: 'కొనసాగించండి', next: 'తదుపరి', previous: 'మునుపటి', save: 'సేవ్ చేయండి', download: 'డౌన్‌లోడ్', upload: 'అప్‌లోడ్', copy: 'కాపీ చేయండి', copied: 'కాపీ అయింది!', clear: 'తుడిచివేయండి', add: 'జోడించండి', delete: 'తొలగించండి', edit: 'మార్చండి', close: 'మూసివేయండి', cancel: 'రద్దు చేయండి', done: 'పూర్తయింది', yes: 'అవును', no: 'కాదు', help: 'ఎలా ఉపయోగించాలి', score: 'స్కోరు', correct: 'సరైనది!', wrong: 'కొంచెం తప్పింది', try_again: 'మళ్ళీ ప్రయత్నించండి', share: 'షేర్ చేయండి', fullscreen: 'పూర్తి స్క్రీన్', import: 'ఇంపోర్ట్', export: 'ఎక్స్‌పోర్ట్', loading: 'లోడ్ అవుతోంది…', settings: 'సెట్టింగ్‌లు', search: 'వెతకండి', example: 'ఉదాహరణ', result: 'ఫలితం', total: 'మొత్తం', footer_free: "అందరికీ ఉచితం · విద్యార్థులకు సైన్-అప్ అవసరం లేదు · ప్రకటనలు లేవు · మీ డేటా మీ పరికరంలోనే ఉంటుంది (ఐచ్ఛిక లైవ్ క్విజ్ తప్ప)", footer_channel: 'YouTubeలో హిందీలో AI నేర్చుకోండి', saved_local: 'ఈ పరికరంలో మాత్రమే సేవ్ అవుతుంది', needs_internet: 'మొదటిసారి తెరవడానికి ఇంటర్నెట్ అవసరం', needs_camera: 'కెమెరాను ఉపయోగిస్తుంది', needs_mic: 'మైక్రోఫోన్‌ను ఉపయోగిస్తుంది', no_voice: 'ఈ పరికరంలో ఈ భాష వాయిస్ లేదు. Androidలో Chrome ప్రయత్నించండి లేదా సెట్టింగ్‌లలో వాయిస్ జోడించండి.', confirm_reset: 'అన్నీ తుడిచివేసి మళ్ళీ ప్రారంభించాలా?', offline_ready: 'ఆఫ్‌లైన్‌లో పని చేయడానికి సిద్ధం', shell_wa: "WhatsAppలో షేర్ చేయండి", shell_wa_msg: "{title}: పాఠశాల విద్యార్థుల కోసం ఉచిత యాప్. సైన్-అప్ లేదు, ప్రకటనలు లేవు, 12 భారతీయ భాషల్లో పనిచేస్తుంది. ఇక్కడ తెరవండి: {url}", shell_schools: "పాఠశాలలు, ప్రధానోపాధ్యాయుల కోసం", shell_privacy: "గోప్యత", shell_business: "వ్యాపారాలు, బృందాల కోసం", shell_wa_tool: "{title}: AI పాఠశాల ఉచిత టూల్. సైన్-అప్ లేదు, ప్రకటనలు లేవు, మీ ఫైళ్లు మీ పరికరంలోనే ఉంటాయి, 12 భారతీయ భాషల్లో. ఇక్కడ తెరవండి: {url}", shell_cta: "ప్రతి వారం కొత్త ఉచిత యాప్‌లు: అప్‌డేట్‌లు పొందండి", shell_cta_hide: "ఈ సందేశాన్ని దాచండి", nav_schools: "పాఠశాలలు", nav_business: "వ్యాపారం", nav_guides: "గైడ్‌లు", nav_videos: "వీడియోలు", nav_about: "మా గురించి", nav_contact: "సంప్రదించండి", shell_terms: "నిబంధనలు", foot_tagline: "అందరికీ ఉచిత AI టూల్స్, AI పాఠాలు, 12 భారతీయ భాషల్లో.", foot_col_explore: "చూడండి", foot_col_follow: "నేర్చుకోండి, కలిసి ఉండండి", foot_source: "సోర్స్ కోడ్ (GitHub)", foot_zip: "అన్ని యాప్‌లు డౌన్‌లోడ్ చేయండి (ZIP)", vid_title: "ఉచిత వీడియోలతో AI నేర్చుకోండి", vid_sub: "నిజమైన స్క్రీన్‌పై దశలవారీ పాఠాలు, హిందీ మరియు ఇంగ్లీషులో. ఇక్కడే ప్లే చేసి చూడండి.", vid_all: "అన్నీ", vid_hi: "హిందీ", vid_en: "ఇంగ్లీష్", vid_more: "అన్ని వీడియోలు చూడండి", vid_yt: "YouTubeలో చూడండి", vid_min: "{n} నిమిషాలు", vid_play: "వీడియో ప్లే చేయండి: {title}", vid_note: "మీరు ప్లే నొక్కినప్పుడే వీడియోలు YouTube (ప్రైవసీ మోడ్) నుండి ప్లే అవుతాయి." },
    kn: { bgm: 'ಹಿನ್ನೆಲೆ ಸಂಗೀತ', bgm_level: 'ಸಂಗೀತದ ಧ್ವನಿ ಮಟ್ಟ', bgm_hint: 'ಮೆಲುವಾದ ಸಂಗೀತ ಕೇಳುತ್ತಿದೆ. ನಿಲ್ಲಿಸಲು ಮೇಲಿನ ♪ ಒತ್ತಿ.', follow_line: 'ಹೊಸ ಉಚಿತ ಪಾಠಗಳಿಗಾಗಿ ನಮ್ಮನ್ನು ಫಾಲೋ ಮಾಡಿ', pane_help: 'ಸಹಾಯ', pane_home: 'ಹೋಮ್', pane_tool: 'ಟೂಲ್', pane_more: 'ಇನ್ನಷ್ಟು', pane_label: 'ಈ ಪುಟದ ಭಾಗಗಳು', library: 'ಎಲ್ಲಾ ಆ್ಯಪ್‌ಗಳು', brand: 'AI ಪಾಠಶಾಲೆ', foot_press: 'ಪ್ರೆಸ್ ಕಿಟ್', foot_col_popular: 'ಜನಪ್ರಿಯ ವಿಷಯಗಳು', vid_c_how: 'ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ', vid_c_safe: 'ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿರಿ', vid_c_study: 'ಓದು ಮತ್ತು ತರಗತಿಗೆ ಉಚಿತ ಟೂಲ್‌ಗಳು', vid_c_work: 'ಕೆಲಸ, ಅಂಗಡಿ ಮತ್ತು ಮನೆಗೆ ಉಚಿತ ಟೂಲ್‌ಗಳು', vid_long: 'ಪೂರ್ಣ ಪಾಠಗಳು', vid_shorts: 'Shorts', vid_tool: 'ಈ ಟೂಲ್ ತೆರೆಯಿರಿ', vid_n: '{n} ವಿಡಿಯೋಗಳು', language: 'ಭಾಷೆ', theme: 'ಲೈಟ್ / ಡಾರ್ಕ್ ಥೀಮ್', print: 'ಮುದ್ರಿಸಿ', reset: 'ಮರುಹೊಂದಿಸಿ', start: 'ಪ್ರಾರಂಭಿಸಿ', stop: 'ನಿಲ್ಲಿಸಿ', pause: 'ವಿರಾಮ', resume: 'ಮುಂದುವರಿಸಿ', next: 'ಮುಂದೆ', previous: 'ಹಿಂದೆ', save: 'ಉಳಿಸಿ', download: 'ಡೌನ್‌ಲೋಡ್', upload: 'ಅಪ್‌ಲೋಡ್', copy: 'ನಕಲಿಸಿ', copied: 'ನಕಲಿಸಲಾಗಿದೆ!', clear: 'ಅಳಿಸಿ', add: 'ಸೇರಿಸಿ', delete: 'ತೆಗೆದುಹಾಕಿ', edit: 'ಬದಲಿಸಿ', close: 'ಮುಚ್ಚಿ', cancel: 'ರದ್ದುಮಾಡಿ', done: 'ಮುಗಿಯಿತು', yes: 'ಹೌದು', no: 'ಇಲ್ಲ', help: 'ಬಳಸುವುದು ಹೇಗೆ', score: 'ಅಂಕ', correct: 'ಸರಿ!', wrong: 'ಸ್ವಲ್ಪ ತಪ್ಪಾಯಿತು', try_again: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ', share: 'ಹಂಚಿಕೊಳ್ಳಿ', fullscreen: 'ಪೂರ್ಣ ಪರದೆ', import: 'ಆಮದು', export: 'ರಫ್ತು', loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ…', settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', search: 'ಹುಡುಕಿ', example: 'ಉದಾಹರಣೆ', result: 'ಫಲಿತಾಂಶ', total: 'ಒಟ್ಟು', footer_free: "ಎಲ್ಲರಿಗೂ ಉಚಿತ · ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಸೈನ್-ಅಪ್ ಇಲ್ಲ · ಜಾಹೀರಾತುಗಳಿಲ್ಲ · ನಿಮ್ಮ ಡೇಟಾ ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತದೆ (ಐಚ್ಛಿಕ ಲೈವ್ ಕ್ವಿಜ್ ಹೊರತುಪಡಿಸಿ)", footer_channel: 'YouTube ನಲ್ಲಿ ಹಿಂದಿಯಲ್ಲಿ AI ಕಲಿಯಿರಿ', saved_local: 'ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗುತ್ತದೆ', needs_internet: 'ಮೊದಲ ಬಾರಿ ತೆರೆಯಲು ಇಂಟರ್ನೆಟ್ ಬೇಕು', needs_camera: 'ಕ್ಯಾಮೆರಾ ಬಳಸುತ್ತದೆ', needs_mic: 'ಮೈಕ್ರೊಫೋನ್ ಬಳಸುತ್ತದೆ', no_voice: 'ಈ ಸಾಧನದಲ್ಲಿ ಈ ಭಾಷೆಯ ಧ್ವನಿ ಇಲ್ಲ. Android ನಲ್ಲಿ Chrome ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಧ್ವನಿ ಸೇರಿಸಿ.', confirm_reset: 'ಎಲ್ಲವನ್ನೂ ಅಳಿಸಿ ಮತ್ತೆ ಪ್ರಾರಂಭಿಸುವುದೇ?', offline_ready: 'ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಕೆಲಸ ಮಾಡಲು ಸಿದ್ಧ', shell_wa: "WhatsApp ನಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳಿ", shell_wa_msg: "{title}: ಶಾಲಾ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಉಚಿತ ಆ್ಯಪ್. ಸೈನ್-ಅಪ್ ಇಲ್ಲ, ಜಾಹೀರಾತು ಇಲ್ಲ, 12 ಭಾರತೀಯ ಭಾಷೆಗಳಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ. ಇಲ್ಲಿ ತೆರೆಯಿರಿ: {url}", shell_schools: "ಶಾಲೆಗಳು ಮತ್ತು ಮುಖ್ಯ ಶಿಕ್ಷಕರಿಗಾಗಿ", shell_privacy: "ಗೌಪ್ಯತೆ", shell_business: "ವ್ಯಾಪಾರ ಮತ್ತು ತಂಡಗಳಿಗಾಗಿ", shell_wa_tool: "{title}: AI ಪಾಠಶಾಲೆಯ ಉಚಿತ ಟೂಲ್. ಸೈನ್-ಅಪ್ ಇಲ್ಲ, ಜಾಹೀರಾತು ಇಲ್ಲ, ನಿಮ್ಮ ಫೈಲ್‌ಗಳು ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತವೆ, 12 ಭಾರತೀಯ ಭಾಷೆಗಳಲ್ಲಿ. ಇಲ್ಲಿ ತೆರೆಯಿರಿ: {url}", shell_cta: "ಪ್ರತಿ ವಾರ ಹೊಸ ಉಚಿತ ಆ್ಯಪ್‌ಗಳು: ಅಪ್‌ಡೇಟ್ ಪಡೆಯಿರಿ", shell_cta_hide: "ಈ ಸಂದೇಶವನ್ನು ಮರೆಮಾಡಿ", nav_schools: "ಶಾಲೆಗಳು", nav_business: "ವ್ಯಾಪಾರ", nav_guides: "ಮಾರ್ಗದರ್ಶಿಗಳು", nav_videos: "ವೀಡಿಯೊಗಳು", nav_about: "ನಮ್ಮ ಬಗ್ಗೆ", nav_contact: "ಸಂಪರ್ಕಿಸಿ", shell_terms: "ನಿಯಮಗಳು", foot_tagline: "ಎಲ್ಲರಿಗೂ ಉಚಿತ AI ಉಪಕರಣಗಳು ಮತ್ತು AI ಪಾಠಗಳು, 12 ಭಾರತೀಯ ಭಾಷೆಗಳಲ್ಲಿ.", foot_col_explore: "ಅನ್ವೇಷಿಸಿ", foot_col_follow: "ಕಲಿಯಿರಿ, ಜೊತೆಗಿರಿ", foot_source: "ಸೋರ್ಸ್ ಕೋಡ್ (GitHub)", foot_zip: "ಎಲ್ಲಾ ಆ್ಯಪ್‌ಗಳನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ (ZIP)", vid_title: "ಉಚಿತ ವೀಡಿಯೊಗಳಿಂದ AI ಕಲಿಯಿರಿ", vid_sub: "ನಿಜವಾದ ಪರದೆಯ ಮೇಲೆ ಹಂತ ಹಂತದ ಪಾಠಗಳು, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ. ಇಲ್ಲೇ ಪ್ಲೇ ಮಾಡಿ ನೋಡಿ.", vid_all: "ಎಲ್ಲಾ", vid_hi: "ಹಿಂದಿ", vid_en: "ಇಂಗ್ಲಿಷ್", vid_more: "ಎಲ್ಲಾ ವೀಡಿಯೊಗಳನ್ನು ನೋಡಿ", vid_yt: "YouTube ನಲ್ಲಿ ನೋಡಿ", vid_min: "{n} ನಿಮಿಷ", vid_play: "ವೀಡಿಯೊ ಪ್ಲೇ ಮಾಡಿ: {title}", vid_note: "ನೀವು ಪ್ಲೇ ಒತ್ತಿದಾಗ ಮಾತ್ರ ವೀಡಿಯೊಗಳು YouTube (ಪ್ರೈವಸಿ ಮೋಡ್) ನಿಂದ ಪ್ಲೇ ಆಗುತ್ತವೆ." },
    ml: { bgm: 'പശ്ചാത്തല സംഗീതം', bgm_level: 'സംഗീതത്തിന്റെ ശബ്ദം', bgm_hint: 'നേരിയ സംഗീതം കേൾക്കുന്നു. നിർത്താൻ മുകളിലെ ♪ അമർത്തുക.', follow_line: 'പുതിയ സൗജന്യ പാഠങ്ങൾക്കായി ഞങ്ങളെ ഫോളോ ചെയ്യൂ', pane_help: 'സഹായം', pane_home: 'ഹോം', pane_tool: 'ടൂൾ', pane_more: 'കൂടുതൽ', pane_label: 'ഈ പേജിന്റെ ഭാഗങ്ങൾ', library: 'എല്ലാ ആപ്പുകളും', brand: 'AI പാഠശാല', foot_press: 'പ്രസ് കിറ്റ്', foot_col_popular: 'ജനപ്രിയ വിഷയങ്ങൾ', vid_c_how: 'ഇത് എങ്ങനെ പ്രവർത്തിക്കുന്നു', vid_c_safe: 'ഓൺലൈനിൽ സുരക്ഷിതരായിരിക്കുക', vid_c_study: 'പഠനത്തിനും ക്ലാസിനും സൗജന്യ ടൂളുകൾ', vid_c_work: 'ജോലി, കട, വീട് എന്നിവയ്ക്ക് സൗജന്യ ടൂളുകൾ', vid_long: 'മുഴുവൻ പാഠങ്ങൾ', vid_shorts: 'Shorts', vid_tool: 'ഈ ടൂൾ തുറക്കുക', vid_n: '{n} വീഡിയോകൾ', language: 'ഭാഷ', theme: 'ലൈറ്റ് / ഡാർക്ക് തീം', print: 'പ്രിന്റ് ചെയ്യുക', reset: 'റീസെറ്റ്', start: 'ആരംഭിക്കുക', stop: 'നിർത്തുക', pause: 'താൽക്കാലികമായി നിർത്തുക', resume: 'തുടരുക', next: 'അടുത്തത്', previous: 'മുമ്പത്തേത്', save: 'സേവ് ചെയ്യുക', download: 'ഡൗൺലോഡ്', upload: 'അപ്‌ലോഡ്', copy: 'പകർത്തുക', copied: 'പകർത്തി!', clear: 'മായ്ക്കുക', add: 'ചേർക്കുക', delete: 'ഇല്ലാതാക്കുക', edit: 'തിരുത്തുക', close: 'അടയ്ക്കുക', cancel: 'റദ്ദാക്കുക', done: 'പൂർത്തിയായി', yes: 'അതെ', no: 'ഇല്ല', help: 'എങ്ങനെ ഉപയോഗിക്കാം', score: 'സ്കോർ', correct: 'ശരി!', wrong: 'അൽപ്പം പിഴച്ചു', try_again: 'വീണ്ടും ശ്രമിക്കുക', share: 'പങ്കിടുക', fullscreen: 'പൂർണ്ണ സ്ക്രീൻ', import: 'ഇമ്പോർട്ട്', export: 'എക്സ്പോർട്ട്', loading: 'ലോഡ് ചെയ്യുന്നു…', settings: 'ക്രമീകരണങ്ങൾ', search: 'തിരയുക', example: 'ഉദാഹരണം', result: 'ഫലം', total: 'ആകെ', footer_free: "എല്ലാവർക്കും സൗജന്യം · വിദ്യാർത്ഥികൾക്ക് സൈൻ-അപ്പ് വേണ്ട · പരസ്യങ്ങളില്ല · നിങ്ങളുടെ ഡാറ്റ നിങ്ങളുടെ ഉപകരണത്തിൽ മാത്രം (ഐച്ഛിക ലൈവ് ക്വിസ് ഒഴികെ)", footer_channel: 'YouTube-ൽ ഹിന്ദിയിൽ AI പഠിക്കൂ', saved_local: 'ഈ ഉപകരണത്തിൽ മാത്രം സേവ് ചെയ്യപ്പെടുന്നു', needs_internet: 'ആദ്യമായി തുറക്കാൻ ഇന്റർനെറ്റ് വേണം', needs_camera: 'ക്യാമറ ഉപയോഗിക്കുന്നു', needs_mic: 'മൈക്രോഫോൺ ഉപയോഗിക്കുന്നു', no_voice: 'ഈ ഉപകരണത്തിൽ ഈ ഭാഷയുടെ ശബ്ദമില്ല. Android-ൽ Chrome ഉപയോഗിച്ചു നോക്കുക അല്ലെങ്കിൽ ക്രമീകരണങ്ങളിൽ ശബ്ദം ചേർക്കുക.', confirm_reset: 'എല്ലാം മായ്ച്ച് വീണ്ടും തുടങ്ങണോ?', offline_ready: 'ഓഫ്‌ലൈനായി പ്രവർത്തിക്കാൻ തയ്യാർ', shell_wa: "WhatsApp-ൽ പങ്കിടുക", shell_wa_msg: "{title}: സ്കൂൾ വിദ്യാർത്ഥികൾക്കുള്ള സൗജന്യ ആപ്പ്. സൈൻ-അപ്പ് ഇല്ല, പരസ്യമില്ല, 12 ഇന്ത്യൻ ഭാഷകളിൽ പ്രവർത്തിക്കും. ഇവിടെ തുറക്കൂ: {url}", shell_schools: "സ്കൂളുകൾക്കും പ്രധാനാധ്യാപകർക്കും", shell_privacy: "സ്വകാര്യത", shell_business: "ബിസിനസുകൾക്കും ടീമുകൾക്കും", shell_wa_tool: "{title}: AI പാഠശാലയുടെ സൗജന്യ ടൂൾ. സൈൻ-അപ്പ് ഇല്ല, പരസ്യമില്ല, നിങ്ങളുടെ ഫയലുകൾ നിങ്ങളുടെ ഉപകരണത്തിൽത്തന്നെ ഇരിക്കും, 12 ഇന്ത്യൻ ഭാഷകളിൽ. ഇവിടെ തുറക്കൂ: {url}", shell_cta: "എല്ലാ ആഴ്ചയും പുതിയ സൗജന്യ ആപ്പുകൾ: അപ്ഡേറ്റുകൾ നേടൂ", shell_cta_hide: "ഈ സന്ദേശം മറയ്ക്കുക", nav_schools: "സ്കൂളുകൾ", nav_business: "ബിസിനസ്", nav_guides: "ഗൈഡുകൾ", nav_videos: "വീഡിയോകൾ", nav_about: "ഞങ്ങളെക്കുറിച്ച്", nav_contact: "ബന്ധപ്പെടുക", shell_terms: "നിബന്ധനകൾ", foot_tagline: "എല്ലാവർക്കും സൗജന്യ AI ടൂളുകളും AI പാഠങ്ങളും, 12 ഇന്ത്യൻ ഭാഷകളിൽ.", foot_col_explore: "കാണുക", foot_col_follow: "പഠിക്കൂ, ഒപ്പം ചേരൂ", foot_source: "സോഴ്സ് കോഡ് (GitHub)", foot_zip: "എല്ലാ ആപ്പുകളും ഡൗൺലോഡ് ചെയ്യുക (ZIP)", vid_title: "സൗജന്യ വീഡിയോകളിലൂടെ AI പഠിക്കൂ", vid_sub: "യഥാർത്ഥ സ്ക്രീനിൽ ഘട്ടം ഘട്ടമായ പാഠങ്ങൾ, ഹിന്ദിയിലും ഇംഗ്ലീഷിലും. ഇവിടെത്തന്നെ പ്ലേ ചെയ്ത് കാണൂ.", vid_all: "എല്ലാം", vid_hi: "ഹിന്ദി", vid_en: "ഇംഗ്ലീഷ്", vid_more: "എല്ലാ വീഡിയോകളും കാണുക", vid_yt: "YouTube-ൽ കാണുക", vid_min: "{n} മിനിറ്റ്", vid_play: "വീഡിയോ പ്ലേ ചെയ്യുക: {title}", vid_note: "നിങ്ങൾ പ്ലേ അമർത്തുമ്പോൾ മാത്രമേ വീഡിയോകൾ YouTube (പ്രൈവസി മോഡ്) വഴി പ്ലേ ആകൂ." },
    ur: { bgm: 'پس منظر کی موسیقی', bgm_level: 'موسیقی کی آواز', bgm_hint: 'ہلکی موسیقی چل رہی ہے۔ بند کرنے کے لیے اوپر ♪ دبائیں۔', follow_line: 'نئے مفت اسباق کے لیے ہمیں فالو کریں', pane_help: 'مدد', pane_home: 'ہوم', pane_tool: 'ٹول', pane_more: 'مزید', pane_label: 'اس صفحے کے حصے', library: 'تمام ایپس', brand: 'AI پاٹھ شالہ', foot_press: 'پریس کٹ', foot_col_popular: 'مقبول موضوعات', vid_c_how: 'یہ کیسے کام کرتا ہے', vid_c_safe: 'آن لائن محفوظ رہیں', vid_c_study: 'پڑھائی اور کلاس کے مفت ٹول', vid_c_work: 'کام، دکان اور گھر کے مفت ٹول', vid_long: 'پورے سبق', vid_shorts: 'Shorts', vid_tool: 'یہ ٹول کھولیں', vid_n: '{n} ویڈیوز', language: 'زبان', theme: 'لائٹ / ڈارک تھیم', print: 'پرنٹ کریں', reset: 'ری سیٹ', start: 'شروع کریں', stop: 'روکیں', pause: 'وقفہ', resume: 'دوبارہ شروع کریں', next: 'آگے', previous: 'پیچھے', save: 'محفوظ کریں', download: 'ڈاؤن لوڈ', upload: 'اپ لوڈ', copy: 'کاپی کریں', copied: 'کاپی ہو گیا!', clear: 'صاف کریں', add: 'شامل کریں', delete: 'حذف کریں', edit: 'ترمیم کریں', close: 'بند کریں', cancel: 'منسوخ کریں', done: 'ہو گیا', yes: 'ہاں', no: 'نہیں', help: 'استعمال کیسے کریں', score: 'اسکور', correct: 'درست!', wrong: 'تھوڑا سا چوک گئے', try_again: 'دوبارہ کوشش کریں', share: 'شیئر کریں', fullscreen: 'پوری اسکرین', import: 'امپورٹ', export: 'ایکسپورٹ', loading: 'لوڈ ہو رہا ہے…', settings: 'ترتیبات', search: 'تلاش کریں', example: 'مثال', result: 'نتیجہ', total: 'کل', footer_free: "سب کے لیے مفت · طلبہ کے لیے کوئی سائن اپ نہیں · کوئی اشتہار نہیں · آپ کا ڈیٹا آپ کے آلے پر ہی رہتا ہے (اختیاری لائیو کوئز کے سوا)", footer_channel: 'YouTube پر ہندی میں AI سیکھیں', saved_local: 'صرف اسی آلے پر محفوظ ہوتا ہے', needs_internet: 'پہلی بار کھولنے کے لیے انٹرنیٹ درکار ہے', needs_camera: 'کیمرا استعمال کرتی ہے', needs_mic: 'مائیکروفون استعمال کرتی ہے', no_voice: 'اس آلے پر اس زبان کی آواز موجود نہیں۔ Android پر Chrome آزمائیں یا ترتیبات میں آواز شامل کریں۔', confirm_reset: 'سب کچھ مٹا کر دوبارہ شروع کریں؟', offline_ready: 'آف لائن چلنے کے لیے تیار', shell_wa: "WhatsApp پر شیئر کریں", shell_wa_msg: "{title}: اسکول کے طلبہ کے لیے مفت ایپ۔ نہ سائن اپ، نہ اشتہار، 12 ہندوستانی زبانوں میں چلتی ہے۔ یہاں کھولیں: {url}", shell_schools: "اسکولوں اور پرنسپلوں کے لیے", shell_privacy: "رازداری", shell_business: "کاروبار اور ٹیموں کے لیے", shell_wa_tool: "{title}: AI پاٹھ شالہ کا مفت ٹول۔ نہ سائن اپ، نہ اشتہار، آپ کی فائلیں آپ کے آلے پر ہی رہتی ہیں، 12 ہندوستانی زبانوں میں۔ یہاں کھولیں: {url}", shell_cta: "ہر ہفتے نئی مفت ایپس: اپ ڈیٹس پائیں", shell_cta_hide: "یہ پیغام چھپائیں", nav_schools: "اسکول", nav_business: "کاروبار", nav_guides: "رہنما", nav_videos: "ویڈیوز", nav_about: "ہمارے بارے میں", nav_contact: "رابطہ", shell_terms: "شرائط", foot_tagline: "سب کے لیے مفت AI ٹولز اور AI کی تعلیم، 12 ہندوستانی زبانوں میں۔", foot_col_explore: "دیکھیں", foot_col_follow: "سیکھیں اور جڑے رہیں", foot_source: "سورس کوڈ (GitHub)", foot_zip: "تمام ایپس ڈاؤن لوڈ کریں (ZIP)", vid_title: "مفت ویڈیوز سے AI سیکھیں", vid_sub: "اصلی اسکرین پر قدم بہ قدم سبق، ہندی اور انگریزی میں۔ یہیں چلا کر دیکھیں۔", vid_all: "سب", vid_hi: "ہندی", vid_en: "انگریزی", vid_more: "تمام ویڈیوز دیکھیں", vid_yt: "YouTube پر دیکھیں", vid_min: "{n} منٹ", vid_play: "ویڈیو چلائیں: {title}", vid_note: "ویڈیو صرف تب YouTube (پرائیویسی موڈ) سے چلتی ہیں جب آپ پلے دبائیں۔" }
  };

  /* More shell strings (2026-11): the account button, "My tools" (saved + recently used tools, kept on this device)
     and the "more tools like this" links under every app. Merged into COMMON, so apps can use them too. */
  var COMMON_MORE = {
    en: { acct_signin: 'Sign in', acct_me: 'My account', my_tools: 'My tools', fav_add: 'Save to My tools', fav_on: 'Saved to My tools', fav_off: 'Removed from My tools', rel_title: 'More free tools like this', rel_all: 'See all free tools', nav_course: 'AI course', footer_free: 'Free for everyone · No sign-up needed · No ads · Your files stay on your device (only the optional Live Quiz, live rooms and sign-in go online)' },
    hi: { acct_signin: 'साइन इन', acct_me: 'मेरा अकाउंट', my_tools: 'मेरे टूल', fav_add: 'मेरे टूल में सेव करें', fav_on: 'मेरे टूल में सेव हो गया', fav_off: 'मेरे टूल से हटा दिया', rel_title: 'ऐसे और मुफ़्त टूल', rel_all: 'सभी मुफ़्त टूल देखें', nav_course: 'AI कोर्स', footer_free: 'सबके लिए मुफ़्त · साइन-अप ज़रूरी नहीं · कोई विज्ञापन नहीं · आपकी फ़ाइलें आपके डिवाइस पर ही रहती हैं (सिर्फ़ वैकल्पिक लाइव क्विज़, लाइव रूम और साइन इन ऑनलाइन होते हैं)' },
    bn: { acct_signin: 'সাইন ইন', acct_me: 'আমার অ্যাকাউন্ট', my_tools: 'আমার টুল', fav_add: 'আমার টুলে সেভ করুন', fav_on: 'আমার টুলে সেভ হয়েছে', fav_off: 'আমার টুল থেকে সরানো হয়েছে', rel_title: 'এরকম আরও ফ্রি টুল', rel_all: 'সব ফ্রি টুল দেখুন', nav_course: 'AI কোর্স', footer_free: 'সবার জন্য বিনামূল্যে · সাইন-আপ লাগে না · বিজ্ঞাপন নেই · আপনার ফাইল আপনার ডিভাইসেই থাকে (শুধু ঐচ্ছিক লাইভ কুইজ, লাইভ রুম ও সাইন ইন অনলাইনে যায়)' },
    mr: { acct_signin: 'साइन इन', acct_me: 'माझे अकाउंट', my_tools: 'माझी टूल्स', fav_add: 'माझ्या टूल्समध्ये सेव्ह करा', fav_on: 'माझ्या टूल्समध्ये सेव्ह झाले', fav_off: 'माझ्या टूल्समधून काढले', rel_title: 'अशी आणखी मोफत टूल्स', rel_all: 'सर्व मोफत टूल्स पाहा', nav_course: 'AI कोर्स', footer_free: 'सर्वांसाठी मोफत · साइन-अपची गरज नाही · जाहिराती नाहीत · तुमच्या फायली तुमच्याच डिव्हाइसवर राहतात (फक्त ऐच्छिक लाइव्ह क्विझ, लाइव्ह रूम आणि साइन इन ऑनलाइन जातात)' },
    gu: { acct_signin: 'સાઇન ઇન', acct_me: 'મારું એકાઉન્ટ', my_tools: 'મારાં ટૂલ્સ', fav_add: 'મારાં ટૂલ્સમાં સેવ કરો', fav_on: 'મારાં ટૂલ્સમાં સેવ થયું', fav_off: 'મારાં ટૂલ્સમાંથી કાઢી નાખ્યું', rel_title: 'આવાં વધુ મફત ટૂલ્સ', rel_all: 'બધાં મફત ટૂલ્સ જુઓ', nav_course: 'AI કોર્સ', footer_free: 'સૌના માટે મફત · સાઇન-અપની જરૂર નહીં · જાહેરાત નહીં · તમારી ફાઇલો તમારા ડિવાઇસ પર જ રહે છે (ફક્ત વૈકલ્પિક લાઇવ ક્વિઝ, લાઇવ રૂમ અને સાઇન ઇન ઓનલાઇન જાય છે)' },
    pa: { acct_signin: 'ਸਾਈਨ ਇਨ', acct_me: 'ਮੇਰਾ ਖਾਤਾ', my_tools: 'ਮੇਰੇ ਟੂਲ', fav_add: 'ਮੇਰੇ ਟੂਲਾਂ ਵਿੱਚ ਸੇਵ ਕਰੋ', fav_on: 'ਮੇਰੇ ਟੂਲਾਂ ਵਿੱਚ ਸੇਵ ਹੋ ਗਿਆ', fav_off: 'ਮੇਰੇ ਟੂਲਾਂ ਵਿੱਚੋਂ ਹਟਾ ਦਿੱਤਾ', rel_title: 'ਅਜਿਹੇ ਹੋਰ ਮੁਫ਼ਤ ਟੂਲ', rel_all: 'ਸਾਰੇ ਮੁਫ਼ਤ ਟੂਲ ਦੇਖੋ', nav_course: 'AI ਕੋਰਸ', footer_free: 'ਸਭ ਲਈ ਮੁਫ਼ਤ · ਸਾਈਨ-ਅੱਪ ਦੀ ਲੋੜ ਨਹੀਂ · ਕੋਈ ਇਸ਼ਤਿਹਾਰ ਨਹੀਂ · ਤੁਹਾਡੀਆਂ ਫ਼ਾਈਲਾਂ ਤੁਹਾਡੇ ਡਿਵਾਈਸ \'ਤੇ ਹੀ ਰਹਿੰਦੀਆਂ ਹਨ (ਸਿਰਫ਼ ਚੋਣਵਾਂ ਲਾਈਵ ਕੁਇਜ਼, ਲਾਈਵ ਰੂਮ ਅਤੇ ਸਾਈਨ ਇਨ ਆਨਲਾਈਨ ਜਾਂਦੇ ਹਨ)' },
    or: { acct_signin: 'ସାଇନ୍ ଇନ୍', acct_me: 'ମୋ ଆକାଉଣ୍ଟ', my_tools: 'ମୋ ଟୁଲ୍', fav_add: 'ମୋ ଟୁଲ୍‌ରେ ସେଭ୍ କରନ୍ତୁ', fav_on: 'ମୋ ଟୁଲ୍‌ରେ ସେଭ୍ ହେଲା', fav_off: 'ମୋ ଟୁଲ୍‌ରୁ ହଟାଗଲା', rel_title: 'ଏହିପରି ଅଧିକ ମାଗଣା ଟୁଲ୍', rel_all: 'ସବୁ ମାଗଣା ଟୁଲ୍ ଦେଖନ୍ତୁ', nav_course: 'AI କୋର୍ସ', footer_free: 'ସମସ୍ତଙ୍କ ପାଇଁ ମାଗଣା · ସାଇନ୍-ଅପ୍ ଦରକାର ନାହିଁ · ବିଜ୍ଞାପନ ନାହିଁ · ଆପଣଙ୍କ ଫାଇଲ୍ ଆପଣଙ୍କ ଡିଭାଇସରେ ହିଁ ରହେ (କେବଳ ଇଚ୍ଛାଧୀନ ଲାଇଭ୍ କୁଇଜ୍, ଲାଇଭ୍ ରୁମ୍ ଓ ସାଇନ୍ ଇନ୍ ଅନଲାଇନ୍ ଯାଏ)' },
    ta: { acct_signin: 'உள்நுழைக', acct_me: 'என் கணக்கு', my_tools: 'என் கருவிகள்', fav_add: 'என் கருவிகளில் சேமி', fav_on: 'என் கருவிகளில் சேமிக்கப்பட்டது', fav_off: 'என் கருவிகளிலிருந்து நீக்கப்பட்டது', rel_title: 'இதுபோன்ற மேலும் இலவச கருவிகள்', rel_all: 'அனைத்து இலவச கருவிகளையும் பார்', nav_course: 'AI பாடநெறி', footer_free: 'அனைவருக்கும் இலவசம் · பதிவு தேவையில்லை · விளம்பரங்கள் இல்லை · உங்கள் கோப்புகள் உங்கள் சாதனத்திலேயே இருக்கும் (விருப்ப நேரலை வினாடி வினாவும் நேரலை அறைகளும் உள்நுழைவும் மட்டுமே ஆன்லைனில்)' },
    te: { acct_signin: 'సైన్ ఇన్', acct_me: 'నా ఖాతా', my_tools: 'నా టూల్స్', fav_add: 'నా టూల్స్‌లో సేవ్ చేయండి', fav_on: 'నా టూల్స్‌లో సేవ్ అయింది', fav_off: 'నా టూల్స్ నుండి తీసివేయబడింది', rel_title: 'ఇలాంటి మరిన్ని ఉచిత టూల్స్', rel_all: 'అన్ని ఉచిత టూల్స్ చూడండి', nav_course: 'AI కోర్సు', footer_free: 'అందరికీ ఉచితం · సైన్-అప్ అవసరం లేదు · ప్రకటనలు లేవు · మీ ఫైల్‌లు మీ పరికరంలోనే ఉంటాయి (ఐచ్ఛిక లైవ్ క్విజ్, లైవ్ రూమ్‌లు, సైన్ ఇన్ మాత్రమే ఆన్‌లైన్‌కు వెళ్తాయి)' },
    kn: { acct_signin: 'ಸೈನ್ ಇನ್', acct_me: 'ನನ್ನ ಖಾತೆ', my_tools: 'ನನ್ನ ಟೂಲ್‌ಗಳು', fav_add: 'ನನ್ನ ಟೂಲ್‌ಗಳಲ್ಲಿ ಉಳಿಸಿ', fav_on: 'ನನ್ನ ಟೂಲ್‌ಗಳಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ', fav_off: 'ನನ್ನ ಟೂಲ್‌ಗಳಿಂದ ತೆಗೆದುಹಾಕಲಾಗಿದೆ', rel_title: 'ಇಂತಹ ಇನ್ನಷ್ಟು ಉಚಿತ ಟೂಲ್‌ಗಳು', rel_all: 'ಎಲ್ಲಾ ಉಚಿತ ಟೂಲ್‌ಗಳನ್ನು ನೋಡಿ', nav_course: 'AI ಕೋರ್ಸ್', footer_free: 'ಎಲ್ಲರಿಗೂ ಉಚಿತ · ಸೈನ್-ಅಪ್ ಬೇಕಿಲ್ಲ · ಜಾಹೀರಾತುಗಳಿಲ್ಲ · ನಿಮ್ಮ ಫೈಲ್‌ಗಳು ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತವೆ (ಐಚ್ಛಿಕ ಲೈವ್ ಕ್ವಿಜ್, ಲೈವ್ ರೂಮ್‌ಗಳು ಮತ್ತು ಸೈನ್ ಇನ್ ಮಾತ್ರ ಆನ್‌ಲೈನ್‌ಗೆ ಹೋಗುತ್ತವೆ)' },
    ml: { acct_signin: 'സൈൻ ഇൻ', acct_me: 'എന്റെ അക്കൗണ്ട്', my_tools: 'എന്റെ ടൂളുകൾ', fav_add: 'എന്റെ ടൂളുകളിൽ സേവ് ചെയ്യുക', fav_on: 'എന്റെ ടൂളുകളിൽ സേവ് ചെയ്തു', fav_off: 'എന്റെ ടൂളുകളിൽ നിന്ന് നീക്കി', rel_title: 'ഇതുപോലുള്ള കൂടുതൽ സൗജന്യ ടൂളുകൾ', rel_all: 'എല്ലാ സൗജന്യ ടൂളുകളും കാണുക', nav_course: 'AI കോഴ്സ്', footer_free: 'എല്ലാവർക്കും സൗജന്യം · സൈൻ-അപ്പ് വേണ്ട · പരസ്യങ്ങളില്ല · നിങ്ങളുടെ ഫയലുകൾ നിങ്ങളുടെ ഉപകരണത്തിൽ മാത്രം (ഐച്ഛിക ലൈവ് ക്വിസും ലൈവ് റൂമുകളും സൈൻ ഇന്നും മാത്രം ഓൺലൈനിൽ)' },
    ur: { acct_signin: 'سائن ان', acct_me: 'میرا اکاؤنٹ', my_tools: 'میرے ٹولز', fav_add: 'میرے ٹولز میں محفوظ کریں', fav_on: 'میرے ٹولز میں محفوظ ہو گیا', fav_off: 'میرے ٹولز سے ہٹا دیا گیا', rel_title: 'ایسے مزید مفت ٹولز', rel_all: 'تمام مفت ٹولز دیکھیں', nav_course: 'AI کورس', footer_free: 'سب کے لیے مفت · سائن اپ ضروری نہیں · کوئی اشتہار نہیں · آپ کی فائلیں آپ کے آلے پر ہی رہتی ہیں (صرف اختیاری لائیو کوئز، لائیو روم اور سائن اِن آن لائن جاتے ہیں)' }
  };
  Object.keys(COMMON_MORE).forEach(function (c) { if (COMMON[c]) Object.keys(COMMON_MORE[c]).forEach(function (k) { COMMON[c][k] = COMMON_MORE[c][k]; }); });

  var COMMON_REGION = {
    en: { edu_paper: 'Paper size', country: 'Country', region_h: 'Country and money', region_note: 'Amounts, numbers and dates follow the country you choose. The choice stays on this device.', region_ask: 'Show amounts in {cur} ({country})?' },
    hi: { edu_paper: 'काग़ज़ का साइज़', country: 'देश', region_h: 'देश और रुपये-पैसे', region_note: 'रकम, संख्या और तारीख आपके चुने हुए देश के हिसाब से दिखती हैं। यह चुनाव इसी डिवाइस पर रहता है।', region_ask: 'रकम {cur} ({country}) में दिखाएँ?' },
    bn: { edu_paper: 'কাগজের মাপ', country: 'দেশ', region_h: 'দেশ ও টাকা', region_note: 'টাকার অঙ্ক, সংখ্যা আর তারিখ আপনার বেছে নেওয়া দেশ অনুযায়ী দেখায়। এই পছন্দ এই ডিভাইসেই থাকে।', region_ask: 'টাকার অঙ্ক {cur} ({country})-এ দেখাব?' },
    mr: { edu_paper: 'कागदाचा आकार', country: 'देश', region_h: 'देश आणि पैसे', region_note: 'रक्कम, संख्या आणि तारखा तुम्ही निवडलेल्या देशाप्रमाणे दिसतात. ही निवड याच डिव्हाइसवर राहते.', region_ask: 'रक्कम {cur} ({country}) मध्ये दाखवायची का?' },
    gu: { edu_paper: 'કાગળનું માપ', country: 'દેશ', region_h: 'દેશ અને પૈસા', region_note: 'રકમ, સંખ્યા અને તારીખ તમે પસંદ કરેલા દેશ પ્રમાણે દેખાય છે. આ પસંદગી આ ડિવાઇસ પર જ રહે છે.', region_ask: 'રકમ {cur} ({country}) માં બતાવું?' },
    pa: { edu_paper: 'ਕਾਗਜ਼ ਦਾ ਆਕਾਰ', country: 'ਦੇਸ਼', region_h: 'ਦੇਸ਼ ਅਤੇ ਪੈਸੇ', region_note: 'ਰਕਮ, ਗਿਣਤੀ ਅਤੇ ਤਾਰੀਖ਼ ਤੁਹਾਡੇ ਚੁਣੇ ਦੇਸ਼ ਮੁਤਾਬਕ ਦਿਸਦੀਆਂ ਹਨ। ਇਹ ਚੋਣ ਇਸੇ ਡਿਵਾਈਸ ਉੱਤੇ ਰਹਿੰਦੀ ਹੈ।', region_ask: 'ਰਕਮ {cur} ({country}) ਵਿੱਚ ਦਿਖਾਈਏ?' },
    or: { edu_paper: 'କାଗଜର ଆକାର', country: 'ଦେଶ', region_h: 'ଦେଶ ଓ ଟଙ୍କା', region_note: 'ଟଙ୍କା ପରିମାଣ, ସଂଖ୍ୟା ଓ ତାରିଖ ଆପଣ ବାଛିଥିବା ଦେଶ ଅନୁସାରେ ଦେଖାଯାଏ। ଏହି ପସନ୍ଦ ଏହି ଡିଭାଇସରେ ରହେ।', region_ask: 'ଟଙ୍କା ପରିମାଣ {cur} ({country})ରେ ଦେଖାଇବୁ କି?' },
    ta: { edu_paper: 'தாள் அளவு', country: 'நாடு', region_h: 'நாடும் பணமும்', region_note: 'தொகை, எண்கள், தேதிகள் நீங்கள் தேர்ந்தெடுக்கும் நாட்டின்படி காட்டப்படும். இந்தத் தேர்வு இந்தச் சாதனத்திலேயே இருக்கும்.', region_ask: 'தொகையை {cur} ({country}) இல் காட்டவா?' },
    te: { edu_paper: 'కాగితం పరిమాణం', country: 'దేశం', region_h: 'దేశం, డబ్బు', region_note: 'మొత్తాలు, సంఖ్యలు, తేదీలు మీరు ఎంచుకున్న దేశం ప్రకారం కనిపిస్తాయి. ఈ ఎంపిక ఈ పరికరంలోనే ఉంటుంది.', region_ask: 'మొత్తాలను {cur} ({country})లో చూపించాలా?' },
    kn: { edu_paper: 'ಕಾಗದದ ಗಾತ್ರ', country: 'ದೇಶ', region_h: 'ದೇಶ ಮತ್ತು ಹಣ', region_note: 'ಮೊತ್ತ, ಸಂಖ್ಯೆ ಮತ್ತು ದಿನಾಂಕಗಳು ನೀವು ಆರಿಸಿದ ದೇಶದಂತೆ ಕಾಣುತ್ತವೆ. ಈ ಆಯ್ಕೆ ಈ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತದೆ.', region_ask: 'ಮೊತ್ತವನ್ನು {cur} ({country}) ನಲ್ಲಿ ತೋರಿಸಬೇಕೆ?' },
    ml: { edu_paper: 'പേപ്പറിന്റെ വലുപ്പം', country: 'രാജ്യം', region_h: 'രാജ്യവും പണവും', region_note: 'തുകയും സംഖ്യയും തീയതിയും നിങ്ങൾ തിരഞ്ഞെടുക്കുന്ന രാജ്യത്തിന് അനുസരിച്ച് കാണിക്കും. ഈ തിരഞ്ഞെടുപ്പ് ഈ ഉപകരണത്തിൽ തന്നെ ഇരിക്കും.', region_ask: 'തുക {cur} ({country}) ൽ കാണിക്കട്ടെ?' },
    ur: { edu_paper: 'کاغذ کا سائز', country: 'ملک', region_h: 'ملک اور رقم', region_note: 'رقم، اعداد اور تاریخ آپ کے چنے ہوئے ملک کے مطابق دکھتے ہیں۔ یہ انتخاب اسی ڈیوائس پر رہتا ہے۔', region_ask: 'رقم {cur} ({country}) میں دکھائیں؟' }
  };
  /* only said at the world version's own address, which is English: nothing there goes online, and a visitor in India is offered our Indian site */
  if (OWN) { COMMON.en.footer_free = 'Free for everyone · No sign-up · No ads · Your files stay on your device'; COMMON.en.region_india = 'In India? Our Indian site has rupees, GST and UPI tools, and 12 languages. Open it?'; }
  Object.keys(COMMON_REGION).forEach(function (c) { Object.keys(COMMON_REGION[c]).forEach(function (k) { if (COMMON[c][k] === undefined) COMMON[c][k] = COMMON_REGION[c][k]; }); });
  if (FRAME) (function (E) {        /* the frame in the world version; every other text is the same for everybody */
    E.brand = WORLD.name; E.shell_wa_msg = E.shell_wa_tool = '{title}: a free tool from ' + WORLD.name + '. No sign-up, no ads, your files stay on your device. Open it here: {url}'; E.foot_tagline = 'Free tools for work, study, home and play, for everyone.'; 
  })(COMMON.en);

  /* ---------------- paths ---------------- */
  var ROOT = (function () {
    var s = document.currentScript && document.currentScript.src;
    if (!s) return '../../';
    return s.replace(/shared\/edu\.js(\?.*)?$/, '');
  })();

  /* ---------------- safe storage ---------------- */
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; /* private mode or quota full */ } }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) { } }

  function store(ns) {
    var p = 'edu.' + ns + '.';
    return {
      get: function (k, d) { var v = lsGet(p + k); if (v === null) return d; try { return JSON.parse(v); } catch (e) { return d; } },
      set: function (k, v) { return lsSet(p + k, JSON.stringify(v)); },   /* false = not saved (quota full / private mode) */
      remove: function (k) { lsDel(p + k); }
    };
  }

  /* ---------------- language ---------------- */
  function langInfo(code) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === code) return LANGS[i]; return LANGS[0]; }

  /* Language pages (apnipathshala.ai/<lang>/...): window.EDU_PAGE_LANG fixes the page's language, and
     window.EDU_LANG_URLS = {code: url} sends the language picker to the matching page (only on the live site). */
  var PAGE_LANG = CODES.indexOf(window.EDU_PAGE_LANG) >= 0 ? window.EDU_PAGE_LANG : null;
  function langUrl(code) {
    var m = window.EDU_LANG_URLS;
    if (!m || !m[code] || location.hostname !== 'apnipathshala.ai') return null;
    return m[code] + (location.hash || '');
  }
  function detectLang() {
    if (PAGE_LANG) return PAGE_LANG;
    try {
      var q = new URLSearchParams(location.search).get('lang');
      if (q && CODES.indexOf(q) >= 0) return q;
    } catch (e) { }
    return usualLang();
  }
  /* the language a page opens in when its address does not name one */
  function usualLang() {
    if (OWN) return 'en';
    var saved = lsGet('edu.lang');
    if (saved && CODES.indexOf(saved) >= 0) return saved;
    var navs = (navigator.languages || [navigator.language || 'en']);
    for (var i = 0; i < navs.length; i++) {
      var c = String(navs[i] || '').toLowerCase().split('-')[0];
      if (CODES.indexOf(c) >= 0) return c;
    }
    return 'en';
  }

  /* ---------- one clean address per page and language ----------
     Online every page has its own address in each language (/hi/schools.html, /hi/apps/x/, /hi/free/x/, /guides/hi/x/), so
     links never say index.html or ?lang= there: search engines counted every such link as one more copy of the page.
     A downloaded copy (file://) needs the file name, and keeps ?lang=. The legal pages have one address for all languages. */
  var LANG_DIR = new RegExp('^(' + CODES.filter(function (c) { return c !== 'en'; }).join('|') + ')/');
  function ownPath(file, lang) {
    var f = file.replace(/(^|\/)index\.html$/, '$1').replace(LANG_DIR, ''), to = lang === 'en' ? '' : lang + '/';
    if (/^guides\//.test(f)) return 'guides/' + to + f.slice(7).replace(LANG_DIR, '');
    return f === '' || /^(schools|business|about|contact|videos|course|login)\.html$|^(apps|free|charts|forms|letters|speeches|calendar-2027|vedic-maths|learn|quick)\//.test(f) ? to + f : null;
  }
  function pageHref(file, hash) {
    var lang = state.lang; if (FRAME && lang === 'en' && file === 'index.html') { file = WORLD.dir; if (!OWN) hash = ''; }
    if (location.protocol === 'file:') return ROOT + file + (/\/$/.test(file) ? 'index.html' : '') + '?lang=' + lang + (hash || '');
    var own = ownPath(file, lang);
    /* English pages have no language in their address: say it only for someone whose phone would show another one */
    var ask = lang === 'en' ? usualLang() !== 'en' : own === null;
    return ROOT + (own === null ? file : own) + (ask ? '?lang=' + lang : '') + (hash || '');
  }

  var state = { lang: detectLang(), strings: null, listeners: [], titleKey: 'app_title', slug: '', warned: {} };

  function lookup(table, lang, key) {
    return table && table[lang] && Object.prototype.hasOwnProperty.call(table[lang], key) ? table[lang][key] : undefined;
  }

  function t(key, vars) {
    var L = state.lang, S = state.strings || window.APP_STRINGS || {};
    /* APP_WORLD (in a tool's strings.js, English): the texts that are different outside India */
    var v = ABROAD && L === 'en' && window.APP_WORLD && window.APP_WORLD[key] !== undefined ? window.APP_WORLD[key] : lookup(S, L, key);
    if (v === undefined) v = lookup(COMMON, L, key);
    if (v === undefined) {
      if (L !== 'en' && !state.warned[L + ':' + key]) {
        state.warned[L + ':' + key] = 1;
        console.warn('[i18n-missing]', L, key);
      }
      v = lookup(S, 'en', key);
      if (v === undefined) v = lookup(COMMON, 'en', key);
      if (v === undefined) {
        if (!state.warned['en:' + key]) { state.warned['en:' + key] = 1; console.warn('[i18n-missing]', 'en', key); }
        v = key;
      }
    }
    if (ABROAD) { v = local(v); if (L === 'en' && typeof v === 'string') v = plainAbroad(v); }
    if (paperOn && paperOn !== 'print' && paperNow.letter) v = paper.text(v);
    if (vars) v = String(v).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
    return v;
  }

  /* Does a key exist (in app or common strings)? */
  function has(key) { var S = state.strings || window.APP_STRINGS || {}; return lookup(S, 'en', key) !== undefined || lookup(COMMON, 'en', key) !== undefined; }

  function apply(root) {
    root = root || document;
    var q = function (sel) { return root.querySelectorAll ? root.querySelectorAll(sel) : []; };
    Array.prototype.forEach.call(q('[data-i18n]'), function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    Array.prototype.forEach.call(q('[data-i18n-html]'), function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    ['placeholder', 'title', 'aria-label', 'alt', 'value'].forEach(function (attr) {
      Array.prototype.forEach.call(q('[data-i18n-' + attr + ']'), function (el) { el.setAttribute(attr, t(el.getAttribute('data-i18n-' + attr))); });
    });
  }

  /* Letters. The page is written in the device's own font: phones and Windows have good ones for our scripts, and a font that arrives late would make every line
     jump (Google counts that). Two exceptions: a tool that draws or prints with a Noto font names it itself, so its style sheet is there; and Urdu is read in
     Nastaliq: that font is fetched, the page waits for it a moment (pageShow), and if it comes too late it is used from the next page on. */
  var loadedFonts = {}, fontReady = null, shown = false;
  function loadFont(info, byUser) {
    if (!info.font) return;
    var urdu = info.code === 'ur', use = function () { document.documentElement.style.setProperty('--font-script', '"' + info.font + '"'); };
    if (loadedFonts[info.font]) { if (urdu && loadedFonts[info.font] === 2) use(); return; }
    if (!urdu && !document.documentElement.hasAttribute('data-app')) return;
    loadedFonts[info.font] = 1;
    if (location.protocol === 'file:' && !navigator.onLine) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + info.font.replace(/ /g, '+') + ':wght@400;600;700&display=swap';
    if (urdu && document.fonts && document.fonts.load) fontReady = new Promise(function (done) {
      l.onerror = done;
      l.onload = function () {
        Promise.all([400, 600, 700].map(function (w) { return document.fonts.load(w + ' 16px "' + info.font + '"', info.native + ' Aa 09'); })).then(function () {
          loadedFonts[info.font] = 2; if ((!shown || byUser) && state.lang === 'ur') use(); done();
        }, done);
      };
    });
    document.head.appendChild(l);
  }

  function applyLangAttrs(byUser) {
    var info = langInfo(state.lang);
    var html = document.documentElement;
    html.lang = info.code;
    html.dir = info.dir;
    html.style.setProperty('--font-script', '"Noto Sans"');
    loadFont(info, byUser);
  }

  function setLang(code) {
    if (CODES.indexOf(code) < 0) code = 'en';
    if (state.lang && code !== state.lang && langUrl(code)) { lsSet('edu.lang', code); location.href = langUrl(code); return; }
    var before = state.lang; state.lang = code;
    lsSet('edu.lang', code);
    applyLangAttrs(!!before);
    try {
      var u = new URL(location.href);
      if (!PAGE_LANG && u.searchParams.get('lang') !== code) {
        if (code === 'en' && usualLang() === 'en') u.searchParams.delete('lang'); else u.searchParams.set('lang', code);
        if (u.toString() !== location.href) history.replaceState(history.state, '', u.toString());
      }
    } catch (e) { }
    apply(document);
    refreshShell();
    state.listeners.slice().forEach(function (fn) { try { fn(code); } catch (e) { console.error(e); } });
  }

  function onLang(fn) { state.listeners.push(fn); }

  /* ---------------- DOM helpers ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  /* el('button', {class:'btn', i18n:'start', onclick: fn}, child, 'text') */
  function el(tag, props) {
    var e = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v === undefined || v === null || v === false) return;
      if (k === 'class' || k === 'className') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'i18n') { e.setAttribute('data-i18n', v); e.textContent = t(v); }
      else if (k === 'style' && typeof v === 'object') Object.keys(v).forEach(function (s) { if (s.slice(0, 2) === '--') e.style.setProperty(s, v[s]); else e.style[s] = v[s]; });
      else if (k === 'dataset') Object.keys(v).forEach(function (d) { e.dataset[d] = v[d]; });
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v === true) e.setAttribute(k, '');
      else e.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) append(e, arguments[i]);
    return e;
  }
  function append(parent, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { append(parent, x); }); return; }
    parent.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------------- feedback ---------------- */
  var toastWrap;
  function toast(msg, ms) {
    if (!toastWrap) { toastWrap = el('div', { class: 'edu-toast-wrap', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(toastWrap); }
    var n = el('div', { class: 'edu-toast', text: msg });
    toastWrap.appendChild(n);
    setTimeout(function () { n.remove(); }, ms || 2600);
  }

  function modal(content, opts) {
    opts = opts || {};
    var back = el('div', { class: 'edu-modal-back' });
    var box = el('div', { class: 'edu-modal', role: 'dialog', 'aria-modal': 'true' });
    if (opts && opts.title) box.setAttribute('aria-label', opts.title);
    var head = el('div', { class: 'row spread', style: { marginBottom: '10px' } },
      el('h2', { class: 'mb0', text: opts.title || '' }),
      el('button', { class: 'edu-iconbtn', 'aria-label': t('close'), text: '✕', onclick: close }));
    box.appendChild(head);
    if (typeof content === 'string') box.appendChild(el('div', { html: content })); else append(box, content);
    back.appendChild(box);
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    document.body.appendChild(back);
    function close() { document.removeEventListener('keydown', onKey); back.remove(); if (opts.onClose) opts.onClose(); }
    return close;
  }

  /* ---------------- files / clipboard / share ---------------- */
  function download(name, content, mime) {
    var blob = content instanceof Blob ? content : new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var a = el('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function downloadCanvas(canvas, name) {
    canvas.toBlob(function (b) { if (b) download(name || 'image.png', b); }, 'image/png');
  }
  function pickFile(accept) {
    return new Promise(function (resolve) {
      var i = el('input', { type: 'file', accept: accept || '*/*', style: { display: 'none' } });
      i.addEventListener('change', function () { resolve(i.files && i.files[0] ? i.files[0] : null); i.remove(); });
      i.addEventListener('cancel', function () { resolve(null); i.remove(); });
      document.body.appendChild(i); i.click();
    });
  }
  function readText(file) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(file); }); }

  function copy(text) {
    function fallback() {
      var ta = el('textarea', { style: { position: 'fixed', top: '-1000px' } }); ta.value = text;
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) { }
      ta.remove();
    }
    var p = (navigator.clipboard && window.isSecureContext) ? navigator.clipboard.writeText(text).catch(fallback) : Promise.resolve(fallback());
    return p.then(function () { toast(t('copied')); });
  }
  function share(url, title) {
    url = url || location.href;
    var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (navigator.share && touch) return navigator.share({ title: title || document.title, url: url }).catch(function () { });
    return copy(url);
  }

  /* Pack an object into a URL-safe string (for share links) and back. */
  function pack(obj) {
    var bytes = new TextEncoder().encode(JSON.stringify(obj)), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unpack(str) {
    try {
      var b = str.replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
      var bin = atob(b), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) { return null; }
  }

  /* ---------------- CSV ---------------- */
  var csv = {
    /* parse(text, delimiter?) — delimiter auto-detected from the first line: tab (Excel/Sheets paste), ';' or ',' */
    parse: function (text, delim) {
      var rows = [], row = [], cur = '', q = false, i = 0, c;
      text = String(text).replace(/^\uFEFF/, '');
      if (!delim) {
        var first = text.split(/\r?\n/)[0] || '';
        var cnt = function (ch) { return first.split(ch).length - 1; };
        delim = cnt('\t') > 0 && cnt('\t') >= cnt(',') ? '\t' : (cnt(';') > cnt(',') ? ';' : ',');
      }
      for (; i < text.length; i++) {
        c = text[i];
        if (q) {
          if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
          else cur += c;
        } else if (c === '"') q = true;
        else if (c === delim) { row.push(cur); cur = ''; }
        else if (c === '\n' || c === '\r') {
          if (c === '\r' && text[i + 1] === '\n') i++;
          row.push(cur); rows.push(row); row = []; cur = '';
        } else cur += c;
      }
      if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
      return rows.filter(function (r) { return r.length > 1 || (r[0] || '').trim() !== ''; });
    },
    stringify: function (rows) {
      return '﻿' + rows.map(function (r) {
        return r.map(function (v) { v = v == null ? '' : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',');
      }).join('\r\n');
    }
  };

  /* ---------------- numbers / random ---------------- */
  function fmt(n, opts) {
    try { return new Intl.NumberFormat(langInfo(state.lang).tag, Object.assign({ numberingSystem: 'latn' }, opts || {})).format(n); }
    catch (e) { return String(n); }
  }
  function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  /* A tool's 3D icon (Microsoft Fluent Emoji 3D, MIT: shared/img/app3d/<slug>.webp). If the picture cannot load,
     the emoji is put back in its place (see the "error" listener below). */
  function ic3d(slug, emoji, cls) {
    var span = document.createElement('span');
    span.className = (cls ? cls + ' ' : '') + 'i3d';
    span.setAttribute('aria-hidden', 'true');
    span.setAttribute('data-emoji', emoji || '');
    var img = document.createElement('img');
    img.src = ROOT + 'shared/img/app3d/' + slug + '.webp';
    img.alt = ''; img.width = 96; img.height = 96; img.decoding = 'async'; img.setAttribute('loading', 'lazy');
    span.appendChild(img);
    return span;
  }
  /* Tiles (.nav-tile, .hub-app) tilt a little towards a mouse pointer, with a sheen where the pointer is (hub.css).
     Mouse only, and not at all with "reduce motion". */
  if (typeof document.addEventListener === 'function' && typeof window.addEventListener === 'function') (function () {
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null, cur = null;
    function clear() { if (!cur) return; cur.classList.remove('t3d'); ['--rx', '--ry'].forEach(function (p) { cur.style.removeProperty(p); }); cur = null; }
    var gridRaf = 0, gx = 0, gy = 0;
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || (mq && mq.matches)) return;
      /* new look: the dot grid behind site pages is brightest at the pointer; a card glows where the pointer is */
      gx = e.clientX; gy = e.clientY;
      if (!gridRaf) gridRaf = requestAnimationFrame(function () { gridRaf = 0; var b = document.body; if (b) { b.style.setProperty('--gx', gx + 'px'); b.style.setProperty('--gy', gy + 'px'); } });
      var card = e.target && e.target.closest ? e.target.closest('.card') : null;
      if (card) { var cr = card.getBoundingClientRect(); card.style.setProperty('--mx', (e.clientX - cr.left) + 'px'); card.style.setProperty('--my', (e.clientY - cr.top) + 'px'); }
      var c = e.target && e.target.closest ? e.target.closest('.nav-tile, .hub-app') : null;
      if (c !== cur) clear();
      if (!c) return;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      cur = c; c.classList.add('t3d');
      c.style.setProperty('--rx', ((.5 - y) * 10).toFixed(2) + 'deg');
      c.style.setProperty('--ry', ((x - .5) * 12).toFixed(2) + 'deg');
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    }, { passive: true });
    document.addEventListener('pointerleave', clear);
    window.addEventListener('blur', clear);
  })();
  if (typeof document.addEventListener === 'function') document.addEventListener('error', function (e) {
    var img = e.target, box = img && img.parentNode;
    if (img && img.tagName === 'IMG' && box && box.classList && box.classList.contains('i3d')) {
      box.classList.remove('i3d'); box.textContent = box.getAttribute('data-emoji') || '';
    }
  }, true);
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* ---------------- background music ----------------
     A game plays softly from the first touch (no browser allows a sound before one) until somebody presses the note in the header. Every other tool is silent until its
     switch under More is on; so are the team games: everybody is on a call, and the microphones would pass the music on. The choice is kept for each of the three kinds, the
     volume for all. A tool that listens, records or plays sounds that must be heard says EDU.init({ music: false }). Tunes and player: shared/music.js, fetched when it is needed. */
  var music = { kind: '', on: false, ctx: null, code: null };
  function musicInit(yes) {
    var AC = window.AudioContext || window.webkitAudioContext, cat = document.documentElement.getAttribute('data-cat'); if (yes === false || !AC || !pane.sheets.more) return;
    music.kind = (cat === 'games' && state.slug !== 'score-sheet') || state.slug === 'hand-cricket' || state.slug === 'mithai-match' ? 'games' : cat === 'team' ? 'team' : 'tools';
    var key = 'edu.music.' + music.kind, kept = lsGet(key), level = parseInt(lsGet('edu.music.level'), 10) || 4;
    music.on = kept === null ? music.kind === 'games' && lsGet('aip.agent.reader') !== '1' : kept === '1';        /* who uses a screen reader needs the quiet */
    function button(cls, id) { return el('button', { type: 'button', class: cls, id: id, onclick: function () { music.on = !music.on; lsSet(key, music.on ? '1' : '0'); if (music.on) go(); else if (window.EDUMusic) window.EDUMusic.stop(); look(); } }); }
    var btn = button('edu-iconbtn edu-note no-print', 'edu-music'), sw = button('btn', 'edu-music-switch'), bar = el('input', { type: 'range', id: 'edu-music-level', min: '1', max: '10', step: '1', 'data-i18n-aria-label': 'bgm_level', 'aria-label': t('bgm_level'), oninput: function () { level = +bar.value; lsSet('edu.music.level', String(level)); if (window.EDUMusic) window.EDUMusic.level(level / 10); } });
    btn.innerHTML = icon('music'); btn.setAttribute('data-i18n-aria-label', 'bgm'); btn.setAttribute('data-i18n-title', 'bgm'); btn.title = t('bgm'); btn.setAttribute('aria-label', t('bgm')); sw.innerHTML = icon('music'); sw.appendChild(el('span', { 'data-i18n': 'bgm', text: t('bgm') })); bar.value = level;
    var more = pane.sheets.more.body; more.insertBefore(el('div', { class: 'edu-music no-print' }, sw, bar), more.children[1] || null);
    var right = shell.top.querySelector('.edu-tools'); right.insertBefore(btn, right.firstChild);
    /* a small phone has no room for one more button beside a game's name: the star goes to the other buttons under More */
    var fav = shell.top.querySelector('.edu-fav'), small = window.matchMedia ? matchMedia('(max-width: 480px)') : null;
    function star() { if (small.matches) more.querySelector('.edu-sheet-tools').appendChild(fav); else right.parentNode.insertBefore(fav, right); }
    if (fav && small && music.kind === 'games') { star(); if (small.addEventListener) small.addEventListener('change', star); }
    function look() { btn.setAttribute('aria-pressed', String(music.on)); sw.setAttribute('aria-pressed', String(music.on)); btn.hidden = !music.on && music.kind !== 'games'; bar.disabled = !music.on; }
    function go() {        /* inside the touch itself: only there an iPhone lets a sound begin; the tune follows when it is ready */
      if (!music.ctx) try { music.ctx = new AC(); } catch (e) { return; } if (music.ctx.state !== 'running') music.ctx.resume();
      (music.code = music.code || loadScript(ROOT + 'shared/music.js')).then(function () {
        if (!music.on) return; window.EDUMusic.start({ ctx: music.ctx, slug: state.slug, abroad: !!OWN || ABROAD, level: level / 10 });
        if (music.kind === 'games' && kept === null && !lsGet('edu.music.told')) { lsSet('edu.music.told', '1'); toast(t('bgm_hint'), 5500); }
      }, function () { music.code = null; });
    }
    var TOUCH = ['pointerup', 'touchend', 'click', 'keydown'];        /* which of them opens the sound differs from browser to browser: all are tried until one did */
    function first(e) { if (!e.isTrusted || (e.type === 'keydown' && /^(Escape|Tab|Shift|Control|Alt|Meta)$/.test(e.key))) return; if (music.ctx && music.ctx.state === 'running') { TOUCH.forEach(function (x) { document.removeEventListener(x, first, true); }); return; } if (music.on && !btn.contains(e.target) && !sw.contains(e.target)) go(); }
    if (music.on) TOUCH.forEach(function (x) { document.addEventListener(x, first, true); });
    look();
  }

  /* ---------------- speech ---------------- */
  function getVoices() {
    return new Promise(function (resolve) {
      if (!('speechSynthesis' in window)) return resolve([]);
      var v = speechSynthesis.getVoices();
      if (v && v.length) return resolve(v);
      var done = false;
      speechSynthesis.addEventListener('voiceschanged', function () { if (!done) { done = true; resolve(speechSynthesis.getVoices()); } });
      setTimeout(function () { if (!done) { done = true; resolve(speechSynthesis.getVoices() || []); } }, 1200);
    });
  }
  function voiceFor(voices, code) {
    var tag = langInfo(code).tag.toLowerCase(), base = code.toLowerCase();
    var norm = function (v) { return String(v.lang || '').toLowerCase().replace('_', '-'); };
    return voices.filter(function (v) { return norm(v) === tag; })[0] ||
      voices.filter(function (v) { return norm(v).split('-')[0] === base; })[0] ||
      (base === 'ur' ? voices.filter(function (v) { return norm(v) === 'ur-pk'; })[0] : null) || null;
  }
  /* speak(text, {lang, rate, pitch, onend, onboundary}) → Promise<boolean> (false = no voice) */
  function speak(text, opts) {
    opts = opts || {};
    var code = opts.lang || state.lang;
    return getVoices().then(function (voices) {
      if (!('speechSynthesis' in window)) return false;
      var voice = voiceFor(voices, code);
      if (!voice && code !== 'en' && !opts.allowNoVoice) return false;
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = voice ? voice.lang : langInfo(code).tag;
      if (voice) u.voice = voice;
      u.rate = opts.rate || 1; u.pitch = opts.pitch || 1;
      if (opts.onend) u.onend = opts.onend;
      if (opts.onboundary) u.onboundary = opts.onboundary;
      speechSynthesis.speak(u);
      return true;
    });
  }
  function stopSpeaking() { if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  /* Returns a configured SpeechRecognition or null if the browser has none. */
  function recognizer(opts) {
    opts = opts || {};
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    var r = new SR();
    r.lang = langInfo(opts.lang || state.lang).tag;
    r.interimResults = !!opts.interim;
    r.continuous = !!opts.continuous;
    r.maxAlternatives = opts.alternatives || 1;
    return r;
  }

  /* ---------------- fullscreen ---------------- */
  /* On a phone the whole page can take the screen (the browser's own bar goes away). A browser allows that only after a touch, so a tool opened from one of our
     pages does it at the first touch (phoneFull), and the button in the header does it at any time. A tool's own full screen (a board, a projector view) works
     on top of it: while only the page fills the screen, document.fullscreenElement says null, so a tool sees no difference. */
  var whole = { on: false, app: false, real: null, out: null };
  function fsReal() { return whole.real ? whole.real.call(document) : document.fullscreenElement || document.webkitFullscreenElement || null; }
  function fsTell() { setTimeout(function () { document.dispatchEvent(new Event('fullscreenchange')); }, 0); }
  function wholeOn() {
    var d = document, root = d.documentElement, g = Object.getOwnPropertyDescriptor(Document.prototype, 'fullscreenElement');
    if (!g || !g.get || !root.requestFullscreen) { fullscreen(); return; }
    if (!whole.real) {
      whole.real = g.get; whole.out = d.exitFullscreen;
      var seen = { configurable: true, get: function () { var e = fsReal(); return whole.on && !whole.app && e === root ? null : e; } };
      Object.defineProperty(d, 'fullscreenElement', seen); Object.defineProperty(d, 'webkitFullscreenElement', seen);
      d.exitFullscreen = d.webkitExitFullscreen = function () { if (whole.on && whole.app && fsReal() === root) { whole.app = false; fsTell(); return Promise.resolve(); } return whole.out.call(d); };
    }
    whole.on = true; whole.app = false; root.classList.add('edu-fs-page');
    var p = root.requestFullscreen({ navigationUI: 'hide' }); if (p && p.catch) p.catch(function () { if (!fsReal()) whole.on = false; });
  }
  function wholeOff() { whole.on = whole.app = false; if (fsReal()) { var p = (whole.out || document.exitFullscreen).call(document); if (p && p.catch) p.catch(function () { }); } }
  function isPhone() { return !!(document.fullscreenEnabled && window.matchMedia && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 600); }
  /* 'edu.full': '1' = pressed the button once (every tool does it), '0' = does not want it, nothing yet = only tools opened from our own pages */
  function phoneFull(btn) {
    function look() { var on = !!fsReal(); btn.setAttribute('aria-pressed', String(on)); btn.innerHTML = icon(on ? 'fullx' : 'full'); }
    btn.onclick = function () { if (fsReal()) { lsSet('edu.full', '0'); wholeOff(); } else { lsSet('edu.full', '1'); wholeOn(); } armed = false; };
    var want = lsGet('edu.full'), armed = want === '1' || (want !== '0' && !!document.referrer && document.referrer.indexOf(location.origin + '/') === 0);
    try { if (matchMedia('(display-mode: standalone)').matches) armed = false; } catch (e) { }        /* the installed app has no browser bar */
    /* a question box, the file picker or another app also ends the full screen, but nobody asked for that: the next touch brings it back */
    var asked = 0, last = null, ask = window.confirm; window.confirm = function (m) { var r = ask.call(window, m); asked = Date.now(); return r; };
    document.addEventListener('click', function (e) { if (e.target.matches && e.target.matches('input[type="file"]')) asked = Date.now(); }, true);
    document.addEventListener('visibilitychange', function () { asked = Date.now(); });
    document.addEventListener('fullscreenchange', function () {
      var now = fsReal(), was = last; last = now; look(); if (now) { armed = false; return; } if (!whole.on) return;
      whole.on = whole.app = false; if (document.hidden || Date.now() - asked < 3000) { armed = true; return; }
      /* left with the phone's own Back or a swipe: who stays on the page wanted the bar back; who goes on to another page, or only closed a tool's own view, did not mean it */
      if (was !== document.documentElement) return; var from = Date.now(); setTimeout(function () { if (asked < from && !document.hidden && !fsReal()) lsSet('edu.full', '0'); }, 6000);
    });
    window.addEventListener('click', function (e) {
      var x = e.target; if (!armed || !e.isTrusted || !x.closest || btn.contains(x) || x.closest('a[href], input, select, textarea, label, [contenteditable], [id*="share" i], .btn-wa')) return;
      /* a button may need the touch itself (choose a file, share, a new window): it goes first, and takes it */
      setTimeout(function () {
        var a = document.activeElement, u = navigator.userActivation;
        if (armed && !fsReal() && !document.hidden && (!u || u.isActive) && !(a && a.matches && a.matches('input, textarea, [contenteditable]'))) wholeOn();
      }, x.closest('button, summary, [role="button"]') ? 700 : 0);
    }, true);
  }
  function fullscreen(target) {
    var d = document; d.documentElement.classList.toggle('edu-fs-page', !target);        /* the whole page: its header stays */
    if (whole.on && !target && fsReal() === d.documentElement) { whole.app = !whole.app; fsTell(); return; }        /* the page has the screen already */
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      var ex = (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      if (ex && ex.catch) ex.catch(function () { });
      return;
    }
    target = target || d.documentElement;
    var req = target.requestFullscreen || target.webkitRequestFullscreen;
    if (req) { var pr = req.call(target); if (pr && pr.catch) pr.catch(function () { }); }
  }
  document.addEventListener('fullscreenchange', function () {
    document.documentElement.classList.toggle('edu-fullscreen-on', !!document.fullscreenElement);
  });

  /* ---------------- theme ---------------- */
  function effectiveTheme() {
    var th = document.documentElement.getAttribute('data-theme');
    if (th) return th;
    return 'dark';
  }
  function setTheme(th) {
    if (th) { document.documentElement.setAttribute('data-theme', th); lsSet('edu.theme', th); }
    else { document.documentElement.setAttribute('data-theme', 'dark'); lsDel('edu.theme'); }
    if (shell.updateThemeIcon) shell.updateThemeIcon();
    themeListeners.forEach(function (fn) { try { fn(effectiveTheme()); } catch (e) { console.error(e); } });
  }
  var themeListeners = [];
  (function () { var th = lsGet('edu.theme'); document.documentElement.setAttribute('data-theme', th === 'light' ? 'light' : 'dark'); })();       /* dark glass is the standard look (26 Dec 2026); light for those who picked it */
  /* paper is white: while the page prints it wears its light look (drawings on canvas too), then goes back */
  (function () {
    var was = '';
    function wear(th) { document.documentElement.setAttribute('data-theme', th); themeListeners.forEach(function (fn) { try { fn(th); } catch (e) { console.error(e); } }); }
    function on() { if (!was && effectiveTheme() === 'dark') { was = 'dark'; wear('light'); } }
    function off() { if (was) { was = ''; wear('dark'); } }
    if (!window.addEventListener) return;
    window.addEventListener('beforeprint', on); window.addEventListener('afterprint', off);
    try { matchMedia('print').addEventListener('change', function (e) { if (e.matches) on(); else off(); }); } catch (e) { }
  })();
  /* Read a CSS variable (e.g. for canvas drawing): EDU.css('--primary') */
  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  /* ---------------- My tools: saved + recently used tools (this device only) ----------------
     EDU.my.favs() → [slug] · EDU.my.recent() → [slug], newest first · EDU.my.toggle(slug) → true when it is now saved ·
     EDU.my.onChange(fn). Kept with EDU.store('my'); nothing is sent anywhere. Opening an app adds it to "recent". */
  var my = (function () {
    var st = store('my'), ls = [];
    function list(k) { var a = st.get(k, []); return Array.isArray(a) ? a.filter(function (s) { return typeof s === 'string' && /^[a-z0-9-]{1,60}$/.test(s); }) : []; }
    function fire() { ls.slice().forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } }); }
    return {
      favs: function () { return list('fav'); },
      recent: function () { return list('recent'); },
      isFav: function (slug) { return list('fav').indexOf(slug) >= 0; },
      toggle: function (slug) {
        var a = list('fav'), i = a.indexOf(slug);
        if (i >= 0) a.splice(i, 1); else a.unshift(slug);
        st.set('fav', a.slice(0, 60)); fire();
        return i < 0;
      },
      touch: function (slug) {
        var a = list('recent').filter(function (s) { return s !== slug; });
        a.unshift(slug); st.set('recent', a.slice(0, 12));
      },
      onChange: function (fn) { ls.push(fn); }
    };
  })();

  /* ---------------- account (optional sign-in) ----------------
     A "Sign in" button in the header of every online page. The panel itself (shared/account.js, its strings and the
     cloud layer) loads only when someone opens it, so pages stay light and nothing goes online before that.
     EDU.store('acct') keeps a small hint on this device ({n: first name}) so the header can greet a signed-in person
     without loading anything. Never on file:// (a downloaded ZIP) and never on the student join page. */
  var ACCT_SKIP = ['quiz-join'];
  var PERSON_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="8.2" r="3.9" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M4.6 20c.7-3.6 3.6-5.6 7.4-5.6s6.700 2 7.4 5.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
  function acctOnline() { return /^https?:$/.test(location.protocol) && ACCT_SKIP.indexOf(state.slug) < 0; }
  function acctHint() { var h = store('acct').get('who', null); return h && typeof h.n === 'string' ? h : null; }
  var acctListeners = [];
  function setAcctHint(who) {
    var st = store('acct');
    if (who && typeof who.n === 'string') st.set('who', { n: who.n.slice(0, 40) }); else st.remove('who');
    refreshAcct();
    acctListeners.slice().forEach(function (fn) { try { fn(acctHint()); } catch (e) { console.error(e); } });
  }
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = function () { res(); };
      s.onerror = function () { s.remove(); rej(new Error('could not load ' + src)); };
      document.head.appendChild(s);
    });
  }
  var acctP = null;
  function acctLoad() {
    if (window.EDUAccount) return Promise.resolve(window.EDUAccount);
    if (!acctP) {
      var seq = [];
      if (window.EDU_FIREBASE === undefined) seq.push('shared/firebase-config.js');
      if (!window.EDUCloudMock) seq.push('shared/cloud-mock.js');
      if (!window.EDUCloud) seq.push('shared/cloud.js');
      if (!window.ACCOUNT_STRINGS) seq.push('shared/account-strings.js');
      seq.push('shared/account.js');
      acctP = seq.reduce(function (p, f) { return p.then(function () { return loadScript(ROOT + f); }); }, Promise.resolve())
        .then(function () { return window.EDUAccount; }, function (e) { acctP = null; throw e; });
    }
    return acctP;
  }
  /* EDU.account.open({ updates: true }) opens the sign-in / account panel (updates: tick "email me new tools"). */
  function openAccount(opts) {
    if (!acctOnline()) return Promise.resolve(null);
    return acctLoad().then(function (A) { return A.open(opts || {}); }, function () { toast(t('needs_internet')); return null; });
  }
  function refreshAcct() {
    var b = shell.acctBtn; if (!b) return;
    var h = acctHint(), first = h ? (Array.from(h.n.trim())[0] || '') : '';
    b.textContent = '';
    if (h) b.appendChild(el('span', { class: 'edu-acct-av', 'aria-hidden': 'true', text: first.toUpperCase() || '✓' }));
    else b.insertAdjacentHTML('beforeend', PERSON_ICON);
    b.appendChild(el('span', { class: 'edu-acct-txt', text: h ? (h.n.trim().split(/\s+/)[0] || t('acct_me')) : t('acct_signin') }));
    b.classList.toggle('is-in', !!h);
    b.setAttribute('aria-label', t(h ? 'acct_me' : 'acct_signin'));
    b.title = t(h ? 'acct_me' : 'acct_signin');
  }
  function refreshFav() {
    var b = shell.favBtn; if (!b) return;
    var on = my.isFav(state.slug);
    b.textContent = on ? '★' : '☆';
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', t(on ? 'fav_on' : 'fav_add'));
    b.title = t(on ? 'fav_on' : 'fav_add');
  }
  /* "More free tools like this": static links that tools/inject_og.js and tools/build_lang_pages.js write under every
     app (good for search engines and for people). The block is written in ONE language (data-lang), so it is hidden
     when the page is shown in another one; opened from a downloaded folder, its links get index.html added. */
  function refreshRelated() {
    /* "About <tool>" (tools/seo.js aboutBlock) is written in the same one language as the links below it */
    var about = document.querySelector('.edu-about');
    if (about) about.hidden = (about.getAttribute('data-lang') || 'en') !== state.lang;
    var rel = document.querySelector('.edu-related');
    if (!rel) return;
    rel.hidden = (rel.getAttribute('data-lang') || 'en') !== state.lang;
    if (location.protocol === 'file:' && !rel.getAttribute('data-filed')) {
      rel.setAttribute('data-filed', '1');
      Array.prototype.forEach.call(rel.querySelectorAll('a[href$="/"]'), function (a) { a.setAttribute('href', a.getAttribute('href') + 'index.html'); });
    }
  }

  /* the tool comes into sight when its script has put it together (edu.css: html.edu-shown), not piece by piece */
  function pageShow() {
    /* a hidden box cannot take the cursor: a focus() asked for while the tool is still hidden is repeated once it is in sight */
    var want = null, foc = HTMLElement.prototype.focus;
    HTMLElement.prototype.focus = function () { if (!shown) want = [this, arguments]; return foc.apply(this, arguments); };
    var show = function () {
      if (shown) return;
      shown = true; document.documentElement.classList.add('edu-shown');
      var a = document.activeElement;
      if (want && want[0].isConnected && (!a || a === document.body)) foc.apply(want[0], want[1]);
      want = null;
    };
    var draw = function () { requestAnimationFrame(show); setTimeout(show, 120); };        /* a page in a background tab gets no frames */
    var soon = function () { if (!fontReady) return draw(); fontReady.then(draw); setTimeout(show, 1200); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', soon); else soon();
  }

  /* ---------------- shell ---------------- */
  var shell = {};
  function buildShell(opts) {
    /* the static <h1> written for search engines (tools/seo.js withStaticTitle): the header's own <h1> takes over */
    var staticH1 = document.getElementById('edu-static-title');
    if (staticH1 && staticH1.parentNode) staticH1.parentNode.removeChild(staticH1);
    if (state.slug && !opts.nav && !opts.home && !state.sharePath) document.body.classList.add('edu-app');
    var langSel = el('select', { class: 'edu-lang', id: 'edu-lang', 'aria-label': t('language') });
    /* On phones the picker shows only native names (हिन्दी, தமிழ்) so the header stays on one line. */
    var narrow = window.matchMedia ? matchMedia('(max-width: 560px)') : null;
    function optLabel(l) { return l.native + (l.code === 'en' || (narrow && narrow.matches) ? '' : ' · ' + l.name); }
    LANGS.forEach(function (l) { langSel.appendChild(el('option', { value: l.code, text: optLabel(l) })); });
    if (narrow && narrow.addEventListener) narrow.addEventListener('change', function () { Array.prototype.forEach.call(langSel.options, function (o) { o.textContent = optLabel(langInfo(o.value)); }); });
    langSel.value = state.lang;
    langSel.addEventListener('change', function () { setLang(langSel.value); });

    var themeBtn = el('button', { class: 'edu-iconbtn', id: 'edu-theme', type: 'button', onclick: function () { setTheme(effectiveTheme() === 'dark' ? 'light' : 'dark'); updateThemeIcon(); } });
    function updateThemeIcon() { themeBtn.textContent = effectiveTheme() === 'dark' ? '☀' : '☾'; }
    updateThemeIcon();

    var isHome = !!opts.home;
    var brand = el('a', { class: 'edu-brand', href: pageHref('index.html'), 'data-i18n-aria-label': 'brand', 'aria-label': t('brand') },        /* named here: on a phone its words are not shown */
      el('img', { src: ROOT + 'shared/img/icon-96.png', alt: '' }),
      el('span', { class: 'edu-brand-txt', 'data-i18n': 'brand', text: t('brand') }));
    var back = isHome || opts.nav ? null : el('a', { class: 'edu-back', href: pageHref('index.html'), id: 'edu-back' }, el('span', { class: 'edu-back-arrow', 'aria-hidden': 'true', text: '← ' }), el('span', { 'data-i18n': 'library', text: t('library') }));
    var title = el(opts.nav === 'world' ? 'span' : 'h1', { class: 'edu-title', id: 'edu-title' });        /* the pages of the world version have their own h1 */

    /* "Share on WhatsApp": a plain wa.me link (works on file:// and without JS share APIs); the
       message always carries the public https://apnipathshala.ai/... address of this page. */
    var waBtn = el('a', { class: 'edu-iconbtn edu-wa no-print', id: 'edu-wa', target: '_blank', rel: 'noopener', html: WA_ICON });

    /* Site pages (home, schools, business, about, contact) get the site menu; apps keep the compact header.
       Links that carry ?lang= are listed in shell.langLinks and refreshed on every language switch. */
    var langLinks = [];
    function pageLink(file, key, props) {
      var a = el('a', Object.assign({ href: ROOT + file }, props || {}), el('span', { 'data-i18n': key, text: t(key) }));
      if (!/^https?:/.test(file)) langLinks.push([a, file]);
      return a;
    }
    var nav = null;
    if (opts.nav === 'world') { document.body.classList.add('edu-site'); title.classList.add('edu-sr');        /* the start page of the world version: no menu, English only */
      /* the site of its own: the written pages have the menu of its start page */
      if (OWN) nav = el('nav', { class: 'edu-nav no-print', id: 'edu-nav', 'aria-label': 'Main' }, OWNMENU.map(function (x) { return el('a', { class: 'edu-nav-a', href: pageHref('index.html', x[1]), text: x[2] }); }));
    }
    else if (opts.nav) {
      var here = opts.nav === true ? '' : opts.nav;
      var item = function (id, file, key) {
        var a = pageLink(file, key, { class: 'edu-nav-a', id: 'edu-nav-' + id });
        if (id === here) a.setAttribute('aria-current', 'page');
        return a;
      };
      nav = el('nav', { class: 'edu-nav no-print', id: 'edu-nav', 'aria-label': t('brand') },
        item('apps', 'index.html', 'library'),
        item('schools', 'schools.html', 'nav_schools'),
        item('business', 'business.html', 'nav_business'),
        item('course', 'course.html', 'nav_course'),
        item('guides', 'guides/index.html', 'nav_guides'),
        item('videos', 'videos.html', 'nav_videos'),
        item('about', 'about.html', 'nav_about'),
        item('contact', 'contact.html', 'nav_contact'));
      document.body.classList.add('edu-site');
      title.classList.add('edu-sr');
    }

    /* Apps only: "</> Source code (GitHub)" in the footer opens this app's folder on GitHub. */
    var isApp = !!state.slug && !opts.nav && !opts.home && !state.sharePath;
    var srcBtn = isApp ? el('a', { class: 'edu-src no-print', id: 'edu-src', href: SITE.repo + '/tree/main/apps/' + state.slug, target: '_blank', rel: 'noopener' },
      el('span', { class: 'edu-src-ic', 'aria-hidden': 'true', text: '</> ' }), el('span', { 'data-i18n': 'foot_source', text: t('foot_source') })) : null;
    /* Apps only: ☆ saves this tool to "My tools" on this device. Online pages: the account button (see above). */
    var favBtn = isApp && ACCT_SKIP.indexOf(state.slug) < 0 ? el('button', { class: 'edu-iconbtn edu-fav no-print', id: 'edu-fav', type: 'button', onclick: function () {
      var on = my.toggle(state.slug); refreshFav(); toast(t(on ? 'fav_on' : 'fav_off'));
    } }) : null;
    var acctBtn = acctOnline() && !OWN ? el('button', { class: 'edu-acct no-print', id: 'edu-acct', type: 'button', onclick: function () { openAccount(); } }) : null;
    var top = el('header', { class: 'edu-top' + (favBtn ? ' edu-has-fav' : '') },
      /* site pages: the account button sits with the other header tools; apps: next to the star (on phones both share the title row) */
      el('div', { class: 'edu-top-in' }, brand, back, title, favBtn, opts.nav ? null : acctBtn, nav,
        el('div', { class: 'edu-tools' }, WORLDPAGE || OWN ? null : langSel, waBtn, themeBtn, opts.nav && !WORLDPAGE ? acctBtn : null)));
    document.body.insertBefore(top, document.body.firstChild); document.documentElement.classList.add('edu-ready');

    var schoolsLink = el('a', { href: ROOT + 'schools.html', id: 'edu-foot-schools' }, '🏫 ', el('span', { 'data-i18n': 'shell_schools', text: t('shell_schools') }));
    var businessLink = el('a', { href: ROOT + 'business.html', id: 'edu-foot-business' }, '💼 ', el('span', { 'data-i18n': 'shell_business', text: t('shell_business') }));
    var privacyLink = el('a', { href: ROOT + 'legal/privacy.html', id: 'edu-foot-privacy' }, '🔒 ', el('span', { 'data-i18n': 'shell_privacy', text: t('shell_privacy') }));
    var ytLink = el('a', { href: YOUTUBE, target: '_blank', rel: 'noopener' }, '▶ ', el('span', { 'data-i18n': 'footer_channel', text: t('footer_channel') }));
    var fbLink = function () { return el('a', { href: FACEBOOK, target: '_blank', rel: 'noopener', id: 'edu-foot-facebook' }, 'Facebook'); };
    var igLink = function () { return el('a', { href: INSTAGRAM, target: '_blank', rel: 'noopener', id: 'edu-foot-instagram' }, 'Instagram'); };
    var foot;
    /* "Popular topics" (December 2026): links to the busiest topic pages. Their names live in shared/home-strings.js,
       so the column is only drawn on pages that load it (the home pages); refreshShell() keeps names and links current. */
    var POP_HUBS = [['pdf-tools', '📄'], ['photo-tools', '🖼️'], ['calculators', '🧮'], ['typing-tools', '⌨️'], ['document-makers', '📝'], ['learn-ai', '🤖', 'cat_learn-ai']];
    var popLinks = [];
    function popularCol() {
      if (!window.HOME_STRINGS || !window.HOME_STRINGS.en) return null;
      var ul = el('ul');
      POP_HUBS.forEach(function (h) {
        var name = el('span'), a = el('a', { 'data-hub': h[0] }, el('span', { 'aria-hidden': 'true', text: h[1] + ' ' }), name);
        popLinks.push([a, name, h[0], h[2] || 'hub_' + h[0]]); ul.appendChild(el('li', null, a));
      });
      return el('div', { class: 'edu-foot-col edu-foot-pop' }, el('h2', { 'data-i18n': 'foot_col_popular', text: t('foot_col_popular') }), ul);
    }
    if (FRAME && state.lang === 'en') {        /* world version: a short footer; who makes it is said plainly */
      foot = el('footer', { class: 'edu-foot' }, el('div', { class: 'edu-foot-in' }, el('span', { 'data-i18n': 'footer_free', text: t('footer_free') }),
        el('span', { class: 'edu-foot-links' }, OWN ? [['free/all-tools/', 'All tools'], ['privacy/', 'Privacy'], ['terms/', 'Terms'], ['about/', 'About and contact']].map(function (x) { return el('a', { href: ROOT + x[0] + (location.protocol === 'file:' ? 'index.html' : ''), text: x[1] }); })
          : [privacyLink, pageLink('legal/terms.html', 'shell_terms'), pageLink('contact.html', 'nav_contact', { id: 'edu-foot-contact' })],
          el('a', { href: OWN ? 'https://apnipathshala.ai/' : ROOT + 'about.html', id: 'edu-foot-about', text: 'Made by AI Pathshala, India' }), srcBtn)));
    } else if (opts.nav) {
      var col = function (key) { var ul = el('ul'); Array.prototype.slice.call(arguments, 1).forEach(function (a) { ul.appendChild(el('li', null, a)); }); return el('div', { class: 'edu-foot-col' }, el('h2', { 'data-i18n': key, text: t(key) }), ul); };
      var footBrand = el('a', { class: 'edu-brand', href: pageHref('index.html') }, el('img', { src: ROOT + 'shared/img/icon-96.png', alt: '' }), el('span', { 'data-i18n': 'brand', text: t('brand') }));
      langLinks.push([footBrand, 'index.html']);
      foot = el('footer', { class: 'edu-foot edu-foot-site' },
        el('div', { class: 'edu-foot-in' },
          el('div', { class: 'edu-foot-col edu-foot-about' },
            footBrand,
            el('p', { 'data-i18n': 'foot_tagline', text: t('foot_tagline') }),
            el('p', { class: 'edu-foot-free', 'data-i18n': 'footer_free', text: t('footer_free') })),
          col('foot_col_explore', pageLink('index.html', 'library'), pageLink('schools.html', 'shell_schools', { id: 'edu-foot-schools' }),
            pageLink('business.html', 'shell_business', { id: 'edu-foot-business' }), pageLink('guides/index.html', 'nav_guides')),
          popularCol(),
          col('brand', pageLink('about.html', 'nav_about', { id: 'edu-foot-about' }), pageLink('contact.html', 'nav_contact', { id: 'edu-foot-contact' }),
            pageLink('login.html', 'acct_signin', { id: 'edu-foot-login' }),
            el('a', { href: ROOT + 'press/', id: 'edu-foot-press' }, el('span', { 'data-i18n': 'foot_press', text: t('foot_press') })),
            pageLink('legal/privacy.html', 'shell_privacy', { id: 'edu-foot-privacy' }), pageLink('legal/terms.html', 'shell_terms')),
          col('foot_col_follow', el('a', { href: YOUTUBE, target: '_blank', rel: 'noopener' }, el('span', { 'data-i18n': 'footer_channel', text: t('footer_channel') })),
            igLink(), fbLink(), el('a', { href: SITE.zip, rel: 'noopener' }, el('span', { 'data-i18n': 'foot_zip', text: t('foot_zip') })))));
    } else {
      foot = el('footer', { class: 'edu-foot' },
        el('div', { class: 'edu-foot-in' },
          el('span', { 'data-i18n': 'footer_free', text: t('footer_free') }),
          el('span', { class: 'edu-foot-links' }, schoolsLink, businessLink, privacyLink,
            pageLink('about.html', 'nav_about', { id: 'edu-foot-about' }), pageLink('contact.html', 'nav_contact', { id: 'edu-foot-contact' }), ytLink, igLink(), fbLink(), srcBtn)));
    }
    document.body.appendChild(foot);

    /* The site's own pages on a phone: the same bar at the bottom as the home page has (apps have their own tabs, see paneInit). */
    if (OWN && opts.nav === 'world') {
      document.body.appendChild(el('nav', { class: 'edu-dockbar no-print', id: 'edu-dockbar', 'aria-label': 'Main' }, OWNMENU.map(function (x) { return el('a', { class: 'edu-tab', href: pageHref('index.html', x[1]), html: icon(x[0]) }, el('span', { text: x[2] })); }))); document.body.classList.add('edu-docked');
    } else if (opts.nav !== 'world' && (opts.nav || /\/(guides|legal|press)\//.test(location.pathname))) {
      var dock = el('nav', { class: 'edu-dockbar no-print', id: 'edu-dockbar', 'aria-label': t('brand') });
      [['home', 'index.html', 'pane_home'], ['explore', 'index.html', 'library', '#explore', 'apps'], ['course', 'course.html', 'nav_course'], ['learn', 'videos.html', 'nav_videos', '', 'videos'], ['more', 'index.html', 'pane_more', '#more']].forEach(function (d) {
        var a = el('a', { class: 'edu-tab', href: pageHref(d[1], d[3]), html: icon(d[0]) }, el('span', { 'data-i18n': d[2], text: t(d[2]) }));
        if (opts.nav === (d[4] || d[0])) a.setAttribute('aria-current', d[4] === 'apps' ? 'true' : 'page');
        langLinks.push([a, d[1], d[3]]); dock.appendChild(a);
      });
      document.body.appendChild(dock); document.body.classList.add('edu-docked');
    }

    shell = { popLinks: popLinks, top: top, title: title, langSel: langSel, themeBtn: themeBtn, waBtn: waBtn, srcBtn: srcBtn, schoolsLink: schoolsLink, businessLink: businessLink, brand: brand, back: back, nav: nav, langLinks: langLinks, updateThemeIcon: updateThemeIcon, favBtn: favBtn, acctBtn: acctBtn };
  }

  /* Public address of the current page (for sharing), also when opened from a downloaded ZIP (file://)
     or a local test server: the path below the library root is appended to SITE.url. */
  function shareUrl(lang) {
    var here = location.href.split('#')[0].split('?')[0], rel = null;
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(ROOT) && here.indexOf(ROOT) === 0) rel = here.slice(ROOT.length);
    if (rel === null) rel = state.home ? '' : (state.sharePath || (state.slug ? 'apps/' + state.slug + '/' : ''));
    rel = rel.replace(/(^|\/)index\.html$/, '$1');
    lang = (lang === undefined ? state.lang : lang) || 'en';
    var own = ownPath(rel, lang);
    return SITE.url + (own === null ? rel + (lang !== 'en' ? '?lang=' + lang : '') : own);
  }
  function waLink(text) { return 'https://wa.me/?text=' + encodeURIComponent(text); }
  function refreshWa() {
    if (!shell.waBtn) return;
    var title = state.titleKey ? t(state.titleKey) : t('brand');
    var url = shareUrl(), msg = t(state.waKey || 'shell_wa_msg', { title: title, url: url });
    if (msg.indexOf(url) < 0) msg += ' ' + url;   /* an app string with the same key must never drop the link */
    shell.waBtn.href = waLink(msg);
    shell.waBtn.setAttribute('aria-label', t('shell_wa'));
    shell.waBtn.title = t('shell_wa');
  }
  /* what stands in the tab: the title written for search results in its own language, else the tool's name. A tool that shows something of its own there (a running timer) goes back to EDU.pageTitle() */
  function pageTitle(name) { return state.seoTitle && state.seoLang === state.lang && (!ABROAD || OWN || state.lang !== 'en' || WORLDPAGE) ? state.seoTitle : (name ? name + ' · ' : '') + t('brand'); }
  function refreshShell() {
    if (!shell.top) return;
    shell.langSel.value = state.lang;
    shell.langSel.setAttribute('aria-label', t('language'));
    shell.themeBtn.setAttribute('aria-label', t('theme'));
    shell.themeBtn.title = t('theme');
    var titleText = state.titleKey ? t(state.titleKey) : '';
    shell.title.textContent = titleText;
    var homeHref = pageHref('index.html');
    shell.brand.href = homeHref;
    if (shell.back) shell.back.href = homeHref;
    if (shell.schoolsLink) shell.schoolsLink.href = pageHref('schools.html');
    if (shell.businessLink) shell.businessLink.href = pageHref('business.html');
    (shell.langLinks || []).forEach(function (p) { p[0].href = pageHref(p[1], p[2]); });
    /* topic pages exist per language at <lang>/free/<id>/ (tools/build_hubs.js), also on a local copy */
    (shell.popLinks || []).forEach(function (p) {
      var HS = window.HOME_STRINGS || {}, S = HS[state.lang] || HS.en || {};
      p[1].textContent = S[p[3]] || (HS.en && HS.en[p[3]]) || p[2];
      p[0].href = ROOT + (state.lang === 'en' ? '' : state.lang + '/') + 'free/' + p[2] + '/' + (location.protocol === 'file:' ? 'index.html' : '');
    });
    if (shell.nav) shell.nav.setAttribute('aria-label', t('brand'));
    refreshWa();
    ctaRefresh();
    refreshAcct();
    refreshFav();
    refreshRelated();
    var relAll = document.querySelector('.edu-related-all');
    /* the home page is the assistant: open it at its list of all tools */
    if (relAll) relAll.href = homeHref + (location.protocol !== 'file:' && !(FRAME && state.lang === 'en') ? '#list' : '');
    if (ABROAD) $$('.edu-related li').forEach(function (li) { var a = li.querySelector('a[href*="../"]'), m = a && /\.\.\/([^\/]+)\/(index\.html)?/.exec(a.getAttribute('href')); if (m && onlyIndia(m[1])) li.hidden = true; var w = li.querySelector('span[data-w]'); if (w) w.textContent = w.getAttribute('data-w'); });
    /* A page whose static <title> was written for search engines in this language (<meta name="edu-title-lang">)
       keeps it; in any other language the title is "<app title> · <brand>" as before. */
    document.title = pageTitle(titleText);
  }

  function registerSW() {
    if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
    try {
      /* First visit (e.g. straight from a WhatsApp link): this page and its files loaded before the
         service worker existed, so they are not in its cache yet. Ask it to cache them now, so the
         app really does work offline after being opened once. Same-origin files only (all small). */
      var firstVisit = !navigator.serviceWorker.controller;
      navigator.serviceWorker.register(ROOT + 'sw.js').then(function () {
        if (!firstVisit) return;
        return navigator.serviceWorker.ready.then(function (reg) {
          var urls = [location.href.split('#')[0]];
          try {
            performance.getEntriesByType('resource').forEach(function (e) {
              if (e.name.indexOf(location.origin + '/') === 0 && urls.indexOf(e.name) < 0) urls.push(e.name);
            });
          } catch (e) { }
          if (reg.active) reg.active.postMessage({ type: 'edu-cache', urls: urls });
        });
      }).catch(function () { });
    } catch (e) { }
  }

  /* ---------------- "get updates" reminder ----------------
     A small, dismissible link to the home page's "Stay updated" form (#updates), on APP pages only (apps/<slug>/),
     online (http/https) only, never on pages that have the form themselves, never in the Live Class Quiz screens.
     When: on the 2nd page view of this browser (a few seconds after the page opened, never on first paint), or after
     45 s of real use on the first one. Never in full screen or projector/present mode (edu.css hides it there too).
     Where: in the "More" tab on every screen size, so it never covers the tool nor takes room from its name. ✕ hides it for 30 days; following the link for 7 days;
     a sign-up on this browser (shared/signup.js) for good. Everything is remembered with EDU.store('cta') on this
     device only: a page-view count and dates. Nothing is sent anywhere. */
  var CTA_SKIP = ['live-quiz', 'quiz-join'];
  var CTA_DAY = 86400000;
  var cta = { el: null, row: null, shown: false };
  function ctaPresenting() {
    var d = document;
    if (d.fullscreenElement || d.webkitFullscreenElement || d.documentElement.classList.contains('edu-fullscreen-on')) return true;
    if (d.querySelector('.present:not([hidden]), .presenting')) return true;
    try { if (window.matchMedia && ((matchMedia('(display-mode: fullscreen)').matches && !(whole.on && !whole.app)) || matchMedia('print').matches)) return true; } catch (e) { }
    return false;
  }
  function ctaBlocked(st) {
    if (st.get('joined', 0)) return true;
    var off = Number(st.get('off', 0)) || 0;
    return off > Date.now();
  }
  function ctaPlace() {
    if (!cta.el) return;
    if (cta.el.parentNode !== cta.row) cta.row.appendChild(cta.el);
    /* first thing in the "More" tab (above "More tools like this"); a page without tabs has it above its footer */
    var foot = document.querySelector('.edu-related') || document.querySelector('.edu-foot');
    if (foot && foot.parentNode && cta.row.nextSibling !== foot) foot.parentNode.insertBefore(cta.row, foot);
    else if (!foot && !cta.row.parentNode) document.body.appendChild(cta.row);
  }
  function ctaRefresh() {
    if (!cta.el) return;
    var a = cta.el.querySelector('.edu-cta-link');
    if (a) { a.href = pageHref('index.html', '#updates'); a.title = t('shell_cta'); }
  }
  function ctaHide(days) {
    var st = store('cta');
    if (days) st.set('off', Date.now() + days * CTA_DAY);
    if (cta.el && cta.el.parentNode) cta.el.parentNode.removeChild(cta.el);
    if (cta.row && cta.row.parentNode) cta.row.parentNode.removeChild(cta.row);
    cta.el = null;
  }
  function ctaShow() {
    if (cta.shown) return;
    cta.shown = true;
    var link = el('a', { class: 'edu-cta-link', id: 'edu-cta-link' },
      el('span', { class: 'edu-cta-ic', 'aria-hidden': 'true', text: '📩' }),
      el('span', { class: 'edu-cta-txt', 'data-i18n': 'shell_cta', text: t('shell_cta') }));
    link.addEventListener('click', function () { store('cta').set('off', Date.now() + 7 * CTA_DAY); });
    var x = el('button', { type: 'button', class: 'edu-cta-x', id: 'edu-cta-x', 'data-i18n-aria-label': 'shell_cta_hide', 'data-i18n-title': 'shell_cta_hide', 'aria-label': t('shell_cta_hide'), title: t('shell_cta_hide'), text: '✕' });
    x.addEventListener('click', function () { ctaHide(30); });
    cta.el = el('div', { class: 'edu-cta no-print', id: 'edu-cta' }, link, x);
    cta.row = el('div', { class: 'edu-cta-row no-print', id: 'edu-cta-row' });
    ctaRefresh();
    ctaPlace();
  }
  function ctaInit() {
    if (!/^https?:$/.test(location.protocol)) return;
    var st = store('cta');
    var views = (Number(st.get('views', 0)) || 0) + 1;
    st.set('views', views);
    if (state.home || FRAME || !state.slug || CTA_SKIP.indexOf(state.slug) >= 0) return;
    if (!/\/apps\/[^\/]+\/(index\.html)?$/.test(location.pathname)) return;
    if (document.querySelector('[data-signup]')) return;
    try { if (window.self !== window.top) return; } catch (e) { return; }
    if (ctaBlocked(st)) return;
    var engaged = 0, waited = 0, lastAct = 0, timer = null, EVS = ['pointerdown', 'keydown', 'wheel', 'scroll', 'input'];
    function act() { lastAct = Date.now(); }
    function stop() { clearInterval(timer); EVS.forEach(function (ev) { window.removeEventListener(ev, act, true); }); }
    EVS.forEach(function (ev) { window.addEventListener(ev, act, { capture: true, passive: true }); });
    timer = setInterval(function () {
      if (document.hidden) return;
      waited += 3;
      if (Date.now() - lastAct < 15000) engaged += 3;
      if (!(views >= 2 ? waited >= 6 : engaged >= 45)) return;
      if (ctaBlocked(store('cta'))) { stop(); return; }   /* hidden or joined in another tab meanwhile */
      if (ctaPresenting()) return;                       /* wait until full screen / projector mode ends */
      stop();
      ctaShow();
    }, 3000);
  }

  /* ---------------- choosing the country (see "The visitor's country" at the top) ----------------
     A line in the "More" tab of every tool: only for people whose device clock is not set to India, or who have chosen a country before. And a small bar that asks once, under a tool that writes
     amounts. In India nobody sees either. shared/region.js (the table of countries) loads only when it is needed. */
  function atHome() { try { return /^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch (e) { return true; } }
  function regionTable() { return window.EDU_REGION ? Promise.resolve(window.EDU_REGION) : loadScript(ROOT + 'shared/region.js').then(function () { return window.EDU_REGION; }); }
  /* the paper: a line in the More tab of a tool that prints full pages, for the same people */
  function paperSelect(id) { var s = el('select', { id: id, class: 'no-i18n', autocomplete: 'off' }, el('option', { value: 'a4', text: 'A4' }), el('option', { value: 'letter', text: 'US Letter' })); s.value = paperNow.id; return s; }
  function paperRow() {
    if (!paperOn || paperOn === 'own' || !paperAsk) return; var foot = document.querySelector('.edu-related') || document.querySelector('.edu-foot'), s = paperSelect('edu-paper-sel'); if (!foot || !foot.parentNode) return;
    s.addEventListener('change', function () { paper.set(s.value); });
    foot.parentNode.insertBefore(el('p', { class: 'edu-region edu-paper no-print' }, el('label', null, el('span', { 'aria-hidden': 'true', text: '🖨 ' }), el('span', { 'data-i18n': 'edu_paper', text: t('edu_paper') }), ' ', s)), foot);
  }
  function regionPick() {
    regionTable().then(function (R) {
      var sel = el('select', { id: 'edu-region-sel', class: 'no-i18n', 'aria-label': t('country') }), near = R.guess(); R.fill(sel, ABROAD ? REGION.c : near ? near.c : 'IN');
      var pap = paperSelect('edu-region-paper'), usual = function () { return sel.value !== 'IN' && R.BY[sel.value].p ? 'letter' : 'a4'; }; pap.value = ABROAD || lsGet('edu.paper') ? paperNow.id : usual(); sel.addEventListener('change', function () { pap.value = usual(); });
      var m = modal([el('p', { class: 'mt0', text: t('region_note') }), el('label', { class: 'field' }, el('span', { text: t('country') }), sel), el('label', { class: 'field', style: { marginTop: '12px' } }, el('span', { text: t('edu_paper') }), pap),
        el('p', { class: 'mb0', style: { marginTop: '16px' } }, el('button', { type: 'button', class: 'btn btn-primary', id: 'edu-region-ok', text: t('save'), onclick: function () { if (!R.set(sel.value)) return; if (pap.value === usual()) lsDel('edu.paper'); else lsSet('edu.paper', pap.value); R.go(sel.value); } }))], { title: t('region_h') });
      sel.focus(); return m;
    }, function () { });
  }
  function regionRow() {
    if (!/\/apps\/[^\/]+\/(index\.html)?$/.test(location.pathname) || (!OWN && (onlyIndia(ONAPP) || (!ABROAD && (!WORLD.open || atHome()))))) return;
    var foot = document.querySelector('.edu-related') || document.querySelector('.edu-foot'); if (!foot || !foot.parentNode) return;
    foot.parentNode.insertBefore(el('p', { class: 'edu-region no-print' }, el('button', { type: 'button', class: 'btn', id: 'edu-region', onclick: regionPick }, el('span', { 'aria-hidden': 'true', text: '🌍 ' }), el('span', { 'data-i18n': 'country', text: t('country') }), ': ' + REGION.n + ' (' + REGION.s + ')')), foot);
    if ((OWN ? lsGet('edu.region') : ABROAD) || !/^https?:$/.test(location.protocol) || lsGet('edu.region.no')) return;
    try { if (window.self !== window.top) return; } catch (e) { return; }
    var done = false; function ask() {
      if (done || !usedMoney || ctaPresenting()) return; done = true;
      regionTable().then(function (R) {
        var g = R.guess(); if (!g || g.c === (OWN ? REGION.c : 'IN')) return;
        var bar = el('div', { class: 'edu-region-ask no-print', id: 'edu-region-ask', role: 'region', 'aria-label': t('region_h') }, el('span', { text: t(OWN && g.c === 'IN' ? 'region_india' : 'region_ask', { cur: g.s, country: g.n }) }),
          el('span', { class: 'row' }, el('button', { type: 'button', class: 'btn btn-primary', id: 'edu-region-yes', text: t('yes'), onclick: function () { if (R.set(g.c)) R.go(g.c); } }),
            el('button', { type: 'button', class: 'btn', id: 'edu-region-no', text: t('no'), onclick: function () { if (OWN) lsSet('edu.region.no', '1'); else R.set('IN'); bar.remove(); } })));
        document.body.appendChild(bar);
      }, function () { });
    }
    setTimeout(ask, 2500); ['input', 'click'].forEach(function (ev) { document.addEventListener(ev, function () { if (!done) setTimeout(ask, 600); }, { passive: true }); });
  }

  /* ---------------- app pages: the tool fills the screen, everything else is a tab (26 December 2026) ----------------
     The text stays in the page, where search engines read it; this only gives it a place of its own. "How to use" = the intro and the app's
     own help (every <details> right under <main> whose name says so, or anything marked data-edu-pane="how"); "Settings" = anything marked
     data-edu-pane="settings", on narrow screens only (on wide ones it stays beside the tool); "More" = related tools, about, page links.
     On a phone a tab covers the tool, which stays as it is underneath; on a wide screen it opens beside it. */
  var ICONS = { talk: 'M4 5.5h16v10.5h-9L6.5 20v-4H4z', home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', tool: 'M5 5h14v14H5zM5 9.500h14M9.500 9.500V19', how: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.500 9.500a2.500 2.500 0 1 1 3.600 2.200c-.8.400-1.100.9-1.100 1.800M12 16.800v.1',
    settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 7m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M9 17m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0', more: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', full: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', fullx: 'M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5', close: 'M6 6l12 12M18 6 6 18', music: 'M9 17.500V6l10-2v11.500M9 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 15.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
    learn: 'M3 5h18v14H3zM10 9l5 3-5 3z', course: 'M12 4 2 9l10 5 10-5zM6 11.500V16c0 1.500 3 3 6 3s6-1.500 6-3v-4.500', explore: 'M8 4h8v16H8zM5 6.500v11M2.500 8.500v7M19 6.500v11M21.500 8.500v7' };
  function icon(name) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICONS[name] + '"/></svg>'; }
  var HELP = /(^|[ _-])(help|how|howto|guide|tips?|rules?|learn|inside|teacher|about)/i;
  var pane = { now: 'tool', sheets: {}, tabs: {} };
  /* Where to follow us: one row of three, in a tool's More tab and part-way down the long pages people reach from a search
     (the home page has the same row: FOLLOW in tools/site_blocks.js). Plain links: nothing is loaded from those sites. */
  var FOLLOW = [
    ['YouTube', SITE.subscribe, 'M12 4.500c-3.300 0-6 .1-7.500.4C3 5.200 2.200 6 1.900 7.500 1.600 9 1.500 10.400 1.500 12s.1 3 .4 4.500c.3 1.500 1.100 2.300 2.600 2.600 1.500.3 4.200.4 7.500.4s6-.1 7.500-.4c1.500-.3 2.300-1.100 2.600-2.600.3-1.500.4-2.900.4-4.500s-.1-3-.4-4.500C21.800 6 21 5.200 19.500 4.900 18 4.600 15.300 4.500 12 4.500zM9.800 8.700l5.700 3.300-5.700 3.300z'],
    ['Instagram', INSTAGRAM, 'M7.500 2.500h9a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-9a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3v-9a3 3 0 0 0-3-3zM12 7.300a4.700 4.700 0 1 1 0 9.400 4.700 4.700 0 0 1 0-9.400zm0 1.900a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600zM17 5.900a1.100 1.100 0 1 1 0 2.200 1.100 1.100 0 0 1 0-2.200z'],
    ['Facebook', FACEBOOK, 'M13.700 21.500v-8.300h2.800l.5-3.300h-3.300V7.800c0-1 .4-1.700 1.800-1.700h1.600V3.200a19 19 0 0 0-2.500-.2c-2.600 0-4.300 1.600-4.300 4.400v2.500H7.500v3.300h2.800v8.300z']
  ];
  function followBox() {
    var ul = el('ul');
    FOLLOW.forEach(function (x) { ul.appendChild(el('li', null, el('a', { class: 'f-' + x[0].toLowerCase(), href: x[1], target: '_blank', rel: 'noopener', html: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' + x[2] + '"/></svg>' }, el('span', { class: 'no-i18n', text: x[0] })))); });
    return el('div', { class: 'edu-follow no-print', id: 'edu-follow' }, el('p', { 'data-i18n': 'follow_line', text: t('follow_line') }), ul);
  }
  /* Guides, letters, charts, topic pages: after the first letter, or after the first part. Never where somebody is looking
     (nothing may jump while a page loads): then it goes to the end of the page. */
  function followInit(main) {
    if (OWN || WORLDPAGE || !(main.classList.contains('g-page') || document.body.classList.contains('hub-page'))) return;
    var list = main.querySelector('.let-grid, .ln-topics'), box = followBox(), at = null, n;
    if (list) { n = list.classList.contains('let-grid') ? getComputedStyle(list).gridTemplateColumns.split(' ').length : 1; at = list.children[n]; }
    if (!at) at = main.querySelector('[data-follow]');        /* a page may say itself where: before this part */
    if (!at) { var kids = Array.prototype.slice.call(main.children), from = kids.findIndex(function (e) { return e.tagName === 'HEADER'; }); at = kids[kids.findIndex(function (e, i) { return i > from && /^(SECTION|DIV|UL|FIGURE)$/.test(e.tagName); }) + 1]; }
    if (!at || at.getBoundingClientRect().top < window.innerHeight) at = main.querySelector('.site-langs, .g-langs');
    if (at) at.parentNode.insertBefore(box, at); else main.appendChild(box);
  }
  function paneInit(main) {
    if (!state.slug || !document.body.classList.contains('edu-app') || !document.querySelector('.edu-related')) return;
    var narrow = pane.narrow = window.matchMedia ? matchMedia('(max-width: 899px)') : { matches: false }; pane.main = main;
    function sheet(name, key) {
      var body = el('div', { class: 'edu-sheet-in' }), s = el('section', { class: 'edu-sheet no-print', id: 'edu-sheet-' + name, 'aria-labelledby': 'edu-sheet-h-' + name },
        el('div', { class: 'edu-sheet-top' }, el('h2', { id: 'edu-sheet-h-' + name, tabindex: '-1', 'data-i18n': key, text: t(key) }),
          el('button', { type: 'button', class: 'edu-iconbtn edu-sheet-x', 'data-i18n-aria-label': 'close', 'aria-label': t('close'), html: icon('close'), onclick: function () { paneShow('tool', true); } })), body);
      s.inert = true; main.appendChild(s); pane.sheets[name] = { el: s, body: body }; return body;
    }
    /* how to use */
    var how = $$('[data-edu-pane="how"]', main), kids = Array.prototype.slice.call(main.children);
    kids.forEach(function (d) { if (d.tagName !== 'DETAILS' || d.getAttribute('data-edu-pane') || how.indexOf(d) >= 0) return; var k = d.querySelector('summary [data-i18n], summary[data-i18n]'); if (HELP.test(d.id) || HELP.test(d.className) || (k && HELP.test(k.getAttribute('data-i18n')))) how.push(d); });
    var intro = main.querySelector('.edu-intro'), h = sheet('how', 'help');
    if (intro) h.appendChild(intro);
    var paper = how.filter(function (d) { return !d.closest('.no-print') && (d.tagName !== 'DETAILS' || d.open || d.hasAttribute('data-edu-print')); }).map(function (d) { var m = document.createComment('how'); d.parentNode.insertBefore(m, d); return [d, m, null]; });
    how.forEach(function (d, i) { if (d.tagName === 'DETAILS' && !i) { d.open = true; var k = d.querySelector('summary [data-i18n], summary[data-i18n]'); if (k && /^h?_?(help|how)/.test(k.getAttribute('data-i18n'))) d.classList.add('edu-lone'); } h.appendChild(d); });      /* the tab's own heading says "How to use" already */
    if (!h.children.length) { pane.sheets.how.el.remove(); delete pane.sheets.how; }
    /* on paper a help block that was in sight stands where it was written, not in its (never printed) tab */
    if (paper.length && window.addEventListener) {
      window.addEventListener('beforeprint', function () { paper.forEach(function (x) { if (x[2]) return; x[2] = document.createComment('print'); x[0].parentNode.insertBefore(x[2], x[0]); x[1].parentNode.insertBefore(x[0], x[1]); }); });
      window.addEventListener('afterprint', function () { paper.forEach(function (x) { if (!x[2]) return; x[2].parentNode.insertBefore(x[0], x[2]); x[2].parentNode.removeChild(x[2]); x[2] = null; }); });
    }
    /* settings: into their tab on a narrow screen, back to their place on a wide one */
    var sets = $$('[data-edu-pane="settings"]', main).map(function (e) { return [e, document.createComment('settings')]; });
    if (sets.length) sheet('settings', 'settings');
    /* more: the page's own buttons (phones), related tools, about, links */
    var more = sheet('more', 'pane_more'), tools = el('div', { class: 'edu-sheet-tools' }); more.appendChild(tools); if (!OWN && !WORLDPAGE) more.appendChild(followBox());
    ['.edu-related', '.edu-about', '.edu-foot'].forEach(function (q) { var e = document.querySelector(q); if (e) more.appendChild(e); });
    /* the bar */
    var home = el('a', { class: 'edu-tab edu-tab-home', href: pageHref('index.html'), html: icon('home') }, el('span', { 'data-i18n': 'pane_home', text: t('pane_home') }));
    shell.langLinks.push([home, 'index.html']);
    var bar = el('nav', { class: 'edu-tabs no-print', id: 'edu-tabs', 'data-i18n-aria-label': 'pane_label', 'aria-label': t('pane_label') }, home);
    [['tool', 'pane_tool'], ['how', 'help'], ['settings', 'settings'], ['more', 'pane_more']].forEach(function (x) {
      if (x[0] !== 'tool' && !pane.sheets[x[0]]) return;
      var b = pane.tabs[x[0]] = el('button', { type: 'button', class: 'edu-tab edu-tab-' + x[0], id: 'edu-tab-' + x[0], html: icon(x[0]), onclick: function () { paneShow(pane.now === x[0] ? 'tool' : x[0], true); } }, el('span', { 'data-i18n': x[1], text: t(x[1]) }));
      if (x[0] !== 'tool') b.setAttribute('aria-controls', 'edu-sheet-' + x[0]); bar.appendChild(b);
    });
    var full = document.fullscreenEnabled || document.webkitFullscreenEnabled ? el('button', { type: 'button', class: 'edu-iconbtn edu-full', id: 'edu-full', 'data-i18n-aria-label': 'fullscreen', 'data-i18n-title': 'fullscreen', 'aria-label': t('fullscreen'), title: t('fullscreen'), html: icon('full'), onclick: function () { fullscreen(); } }) : null, phone = full && isPhone(); if (phone) phoneFull(full);
    var head = shell.top.querySelector('.edu-top-in'), right = shell.top.querySelector('.edu-tools');
    function place() {
      var n = narrow.matches; if (n) document.body.appendChild(bar); else head.insertBefore(bar, shell.title.nextSibling);
      [shell.waBtn, shell.themeBtn, full, shell.acctBtn].forEach(function (b) { if (b) (n && !(phone && b === full) ? tools : b === shell.acctBtn ? head : right).appendChild(b); });
      sets.forEach(function (x) { var e = x[0], mark = x[1]; if (n && !mark.parentNode) { e.parentNode.insertBefore(mark, e); pane.sheets.settings.body.appendChild(e); } else if (!n && mark.parentNode) { mark.parentNode.insertBefore(e, mark); mark.parentNode.removeChild(mark); } });
      if (pane.tabs.how) { var w = pane.tabs.how.lastChild; w.setAttribute('data-i18n', n ? 'pane_help' : 'help'); w.textContent = t(n ? 'pane_help' : 'help'); }
      if (pane.tabs.settings) pane.tabs.settings.hidden = !n; if (!n && pane.now === 'settings') paneShow('tool'); paneCover();
    }
    place(); if (narrow.addEventListener) narrow.addEventListener('change', place);
    paneShow('tool');
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pane.now !== 'tool' && !e.defaultPrevented && !document.querySelector('.edu-modal, dialog[open]')) paneShow('tool', true); });
    /* a link or a script that opens the help brings its tab to the front */
    ['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { touched = Date.now(); }, true); });
    /* a tool's own keys rest while a tab lies over it (Escape still closes the tab) */
    document.body.addEventListener('keydown', function (e) { if (pane.now !== 'tool' && e.key !== 'Escape' && (window.innerWidth < 900 || (e.target.closest && e.target.closest('.edu-sheet')))) e.stopPropagation(); });
    document.addEventListener('toggle', function (e) { if (e.target.open && Date.now() - touched < 500 && (pane.now !== 'tool' || e.target.closest('.edu-sheet'))) paneReveal(e.target); }, true);        /* a box a script opens elsewhere in the tool changes nothing */
    document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'), to = a && a.getAttribute('href').length > 1 && document.getElementById(a.getAttribute('href').slice(1)); if (to) paneReveal(to); });
    document.documentElement.classList.add('edu-panes');
  }
  /* ---- parts of a long tool, one at a time on a phone: data-edu-view="string key" on two or more blocks (blocks with the same key belong together; no key =
     the block's own heading). A row of buttons stays at the top. On a wide screen nothing changes: everything is in sight. A block the script un-hides comes to
     the front by itself, and so does one it scrolls to. By hand: EDU.pane.reveal(element). */
  var views = { list: [], now: '', bar: null, box: null }, touched = 0;
  function viewKey(e) { var k = e.getAttribute('data-edu-view'), h = !k && e.querySelector('h2[data-i18n], h3[data-i18n], h2 [data-i18n], h3 [data-i18n]'); return k || (h && h.getAttribute('data-i18n')) || ''; }
  function viewThere(e) { for (var p = e; p && p !== views.box; p = p.parentElement) if (p.hidden || p.style.display === 'none') return false; return true; }        /* a part inside a hidden block is not there either */
  function viewTop() { var b = views.bar, y; b.style.position = 'static'; y = b.getBoundingClientRect().top; b.style.position = ''; return y; }        /* where the row stands when it does not stick */
  function viewShow(k, by) {
    if (!views.bar) return; var was = views.now, seen = 0; views.now = k;
    views.list.forEach(function (v) { v.el.classList.toggle('edu-view-off', v.key !== k); });
    $$('button', views.bar).forEach(function (b) {
      var bk = b.getAttribute('data-view'), on = bk === k; b.setAttribute('aria-pressed', String(on));
      b.hidden = !views.list.some(function (v) { return v.key === bk && viewThere(v.el); });
      if (!b.hidden) seen++;
      if (on && by && b.offsetParent) views.bar.scrollLeft += b.getBoundingClientRect().left - views.bar.getBoundingClientRect().left - 40;
    });
    views.bar.hidden = seen < 2;        /* one part alone needs no row of parts */
    if (was === k || !by) return;
    var top = viewTop(), head = shell.top ? shell.top.offsetHeight : 0;
    if (views.bar.offsetParent && top < head) window.scrollTo(0, window.pageYOffset + top - head);
    try { window.dispatchEvent(new Event('resize')); } catch (e) { }        /* drawings measure their place again */
  }
  function viewReveal(e) { for (var i = 0; i < views.list.length; i++) if (views.list[i].el.contains(e)) { if (views.list[i].key !== views.now) viewShow(views.list[i].key, true); return; } }
  function viewsInit(main) {
    var list = $$('[data-edu-view]', main).filter(function (e) { return !e.closest('.edu-sheet'); }).map(function (e) { return { el: e, key: viewKey(e), on: true }; }).filter(function (v) { return v.key; }), keys = [];
    list.forEach(function (v) { if (keys.indexOf(v.key) < 0) keys.push(v.key); });
    if (keys.length < 2) return;
    var at = list[0].el, box = at.parentNode;
    while (box !== main && !list.every(function (v) { return box.contains(v.el); })) { at = box; box = box.parentNode; }
    views.box = box; list.forEach(function (v) { v.on = viewThere(v.el); });
    views.list = list; views.mark = el('i', { class: 'edu-views-mark', 'aria-hidden': 'true' });
    views.bar = el('div', { class: 'edu-views no-print', role: 'group', 'data-i18n-aria-label': 'pane_label', 'aria-label': t('pane_label') });
    keys.forEach(function (k) { views.bar.appendChild(el('button', { type: 'button', 'data-view': k, onclick: function () { viewShow(k, true); } }, el('span', { 'data-i18n': k, text: t(k) }))); });
    box.insertBefore(views.mark, at); box.insertBefore(views.bar, at);
    if (main.getAttribute('data-edu-views') === 'wide') document.documentElement.classList.add('edu-views-wide');        /* parts one at a time on a wide screen too */
    function first() { var v = list.filter(function (x) { return viewThere(x.el); })[0]; return v ? v.key : keys[0]; }
    viewShow(first());
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () {
        var come = null; list.forEach(function (v) { var on = viewThere(v.el); if (on && !v.on) come = come || v; v.on = on; });
        if (come) viewShow(come.key, true); else viewShow(list.some(function (v) { return v.key === views.now && v.on; }) ? views.now : first());
      });
      var eyed = []; list.forEach(function (v) { for (var p = v.el; p && p !== box; p = p.parentElement) if (eyed.indexOf(p) < 0) { eyed.push(p); mo.observe(p, { attributes: true, attributeFilter: ['hidden', 'style'] }); } });
    }
    var foc = HTMLElement.prototype.focus; HTMLElement.prototype.focus = function () { if (Date.now() - touched < 1500) viewReveal(this); return foc.apply(this, arguments); };        /* "this field is missing": bring its part to the front first */
    var into = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function () { viewReveal(this); return into.apply(this, arguments); };
  }
  /* on a phone an open tab covers the tool: what lies under it is out of reach for the Tab key and for a screen reader too, until the tab closes */
  function paneCover() {
    var on = pane.now !== 'tool' && pane.narrow && pane.narrow.matches;
    Array.prototype.forEach.call(pane.main ? pane.main.children : [], function (e) {
      if (e.classList.contains('edu-sheet')) return;
      if (on && !e.inert) { e.inert = true; e.setAttribute('data-edu-under', ''); } else if (!on && e.hasAttribute('data-edu-under')) { e.inert = false; e.removeAttribute('data-edu-under'); }
    });
  }
  function paneShow(name, moveFocus) {
    if (name !== 'tool' && !pane.sheets[name]) return;
    var was = pane.now; pane.now = name; document.body.setAttribute('data-edu-tab', name);
    Object.keys(pane.sheets).forEach(function (k) { var on = k === name, s = pane.sheets[k].el; s.classList.toggle('is-on', on); s.inert = !on; }); paneCover();
    Object.keys(pane.tabs).forEach(function (k) { var b = pane.tabs[k]; if (k === 'tool') { if (name === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); } else b.setAttribute('aria-expanded', String(k === name)); });
    if (moveFocus && name !== 'tool') { pane.sheets[name].body.parentNode.querySelector('h2').focus({ preventScroll: true }); }
    else if (moveFocus && was !== 'tool' && pane.tabs[was]) pane.tabs[was].focus({ preventScroll: true });
  }
  /* bring the tab that holds this element to the front (nothing happens for a part of the tool itself, but an open tab closes) */
  function paneReveal(e) {
    if (typeof e === 'string') e = document.querySelector(e); if (!e || !pane.tabs.tool) return false;
    for (var k in pane.sheets) if (pane.sheets[k].el.contains(e)) { if (pane.now !== k) paneShow(k); return true; }
    if (pane.now !== 'tool' && !(shell.top && shell.top.contains(e)) && !e.closest('.edu-tabs')) paneShow('tool'); viewReveal(e); return false;
  }

  /* ---- a part of a tool by its address: apps/<tool>/#<name> opens that part, also when the page is open already.
     var part = EDU.part({ stopwatch: 'stopwatch', ratio: 'col_ratio' }, function (what, name, again) { open it });   after EDU.init and after the tool has drawn itself
     Without a function the values are data-edu-view keys. Without a known name in the address nothing happens and nothing is changed.
     part.name = the name the page was opened with ('' = none). part.leave(what): the visitor goes to a part by hand; an address that names another one loses its name, so that a reload stays where the visitor is. */
  function part(parts, open) {
    function name() { var h = ''; try { h = decodeURIComponent((location.hash || '').slice(1)).toLowerCase(); } catch (e) { } return Object.prototype.hasOwnProperty.call(parts, h) ? h : ''; }
    function view(k) { viewShow(k, true); var e = $$('[data-edu-view]').filter(function (x) { return viewKey(x) === k && viewThere(x); })[0], r = e && e.getBoundingClientRect(); if (r && window.innerWidth >= 900 && (r.top < 0 || r.top > window.innerHeight / 2)) e.scrollIntoView({ block: 'start' }); }
    function go(again) { var n = name(); if (!n) return ''; if (again && pane.now !== 'tool') paneShow('tool'); (open || view)(parts[n], n, !!again); return n; }
    window.addEventListener('hashchange', function () { go(true); });
    return { name: go(false), leave: function (what) { var n = name(); if (n && parts[n] !== what) try { history.replaceState(history.state, '', location.href.split('#')[0]); } catch (e) { } } };
  }

  /* EDU.init({ slug, title:'app_title', wide:false, home:false, onLang: fn, waKey: 'shell_wa_msg', sharePath: '' })
     waKey: string key of the header "Share on WhatsApp" message ({title} and {url} are filled in).
     Apps for work, marketing and everyday use pass waKey: 'shell_wa_tool' ("a free tool" instead of "a learning app"). */
  function init(opts) {
    opts = opts || {};
    state.slug = opts.slug || '';
    state.home = !!opts.home;
    state.waKey = opts.waKey || 'shell_wa_msg';
    state.sharePath = opts.sharePath || '';
    state.titleKey = opts.title === undefined ? 'app_title' : opts.title;
    state.strings = opts.strings || window.APP_STRINGS || {};
    if (opts.paper) { paperOn = opts.paper === 'own' || opts.paper === 'print' ? opts.paper : 'row'; paperWear(); if (paperAsk) paperWatch(); }        /* the tool prints full pages; 'own' = it has a paper field itself; 'print' = its texts keep "A4", which is the shape of a picture there */
    var seoMeta = document.querySelector('meta[name="edu-title-lang"]');
    if (seoMeta && seoMeta.getAttribute('content') === state.lang && document.title) { state.seoTitle = document.title; state.seoLang = state.lang; }
    applyLangAttrs();
    var main = document.getElementById('app') || document.querySelector('main');
    if (!main) { main = el('main', { id: 'app' }); document.body.appendChild(main); }
    main.classList.add('edu-main');
    if (opts.wide) { main.classList.add('edu-wide'); document.body.classList.add('edu-wide-page'); }
    buildShell(opts);
    setTimeout(function () { $$('[role="tablist"]', main).forEach(function (l) { var b = l.querySelector('[aria-selected="true"]'); if (b && l.scrollWidth > l.clientWidth + 4 && l.offsetParent) l.scrollLeft += b.getBoundingClientRect().left - l.getBoundingClientRect().left - 40; }); }, 400);        /* a tool that opens on a remembered tab: that tab is in sight */
    try { paneInit(main); viewsInit(main); followInit(main); } catch (e) { console.error(e); }
    apply(document);
    localPage(document.body);
    refreshShell();
    if (opts.onLang) onLang(opts.onLang);
    registerSW();
    try { ctaInit(); } catch (e) { }
    /* an app page was opened: remember it under "recently used" (My tools on the home page), on this device only */
    try { if (state.slug && !opts.home && !opts.nav && /\/apps\/[^\/]+\/(index\.html)?$/.test(location.pathname)) my.touch(state.slug); } catch (e) { }
    /* the Live Quiz host page signs in by itself (its own buttons): keep the header's account button in step with it */
    try {
      if (state.slug === 'live-quiz' && window.EDUCloud && typeof window.EDUCloud.onTeacher === 'function' && acctOnline()) {
        window.EDUCloud.onTeacher(function (u) { setAcctHint(u ? { n: u.name || String(u.email || '').split('@')[0] } : null); });
      }
    } catch (e) { }
    /* back from a full-page Google sign-in (popup was blocked): load the account code so the header shows the name */
    try { if (acctOnline() && window.sessionStorage.getItem('edu.acct.pending')) acctLoad().then(function (A) { if (A && A.sync) A.sync(); }, function () { }); } catch (e) { }
    try { regionRow(); paperRow(); } catch (e) { }
    try { musicInit(opts.music); } catch (e) { console.error(e); }
    window.EDU_READY = true;
    pageShow();
    return main;
  }

  window.EDU = {
    pageTitle: function () { return pageTitle(state.titleKey ? t(state.titleKey) : ''); }, WORLD: WORLD, region: REGION, abroad: ABROAD, local: local, curOf: curOf, sample: sample, dayText: dayText, mdy: ABROAD && REGION.tag === 'en-US', phoneAbroad: phoneAbroad, get cur() { usedMoney = true; return CUR; }, tag: REGION.tag, own: OWN, paper: paper,
    LANGS: LANGS, COMMON: COMMON, ROOT: ROOT, ic3d: ic3d, YOUTUBE: YOUTUBE, SITE: SITE, shareUrl: shareUrl, pageHref: pageHref, waLink: waLink,
    init: init, t: t, has: has, apply: apply, setLang: setLang, onLang: onLang,
    get lang() { return state.lang; },
    langInfo: langInfo,
    store: store, el: el, $: $, $$: $$, esc: esc,
    pane: { show: paneShow, reveal: paneReveal, get now() { return pane.now; }, view: function (k) { viewShow(k, true); }, get views() { return views.bar ? $$('button:not([hidden])', views.bar).map(function (b) { return b.getAttribute('data-view'); }) : []; } },
    part: part, toast: toast, modal: modal,
    download: download, downloadCanvas: downloadCanvas, pickFile: pickFile, readText: readText,
    copy: copy, share: share, pack: pack, unpack: unpack, csv: csv,
    fmt: fmt, randInt: randInt, shuffle: shuffle, pick: pick, clamp: clamp,
    getVoices: getVoices, voiceFor: voiceFor, speak: speak, stopSpeaking: stopSpeaking, recognizer: recognizer,
    fullscreen: fullscreen, setTheme: setTheme, theme: effectiveTheme, onTheme: function (fn) { themeListeners.push(fn); }, css: cssVar,
    my: my, loadScript: loadScript,
    account: { open: openAccount, load: acctLoad, hint: acctHint, setHint: setAcctHint, online: acctOnline, onChange: function (fn) { acctListeners.push(fn); } }
  };
})();
