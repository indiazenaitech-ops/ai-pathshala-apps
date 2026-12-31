/* Offer & Experience Letter Maker: HR letters on the company letterhead, in 12 letter languages.
   Wording: window.APP_CONTENT (content.js). Amounts in words: window.HR_WORDS (words.js).
   Everything stays on this device (EDU.store). No network calls except the optional Google font for the
   letter's script, which edu.js also uses for the screen. */
(function () {
  'use strict';
  var SLUG = 'hr-letter-maker';
  var C = window.APP_CONTENT, W = window.HR_WORDS;
  var $ = EDU.$, $$ = EDU.$$, t = EDU.t, el = EDU.el, esc = EDU.esc;
  var store = EDU.store(SLUG);
  var BLANK = '__________';
  var CODES = EDU.LANGS.map(function (l) { return l.code; });

  EDU.init({ slug: SLUG, title: 'app_title', waKey: 'shell_wa_tool', wide: true, paper: true });

  /* ---------------- letter types ----------------
     g: group in the picker · to: letter addressed to the person (else a certificate "to whom it may concern")
     emp: which employee boxes are shown · f: detail boxes · opts: check boxes (with default) */
  var GROUPS = [
    ['g_hire', ['offer', 'appointment', 'joining']],
    ['g_during', ['confirm', 'increment', 'salary', 'verify', 'noc']],
    ['g_leave', ['experience', 'relieving']],
    ['g_intern', ['intern_offer', 'intern_done']]
  ];
  var BASE_EMP = ['empid', 'desig'];
  var TYPES = {
    offer: { to: 1, emp: ['desig', 'addr'], f: ['jdate', 'place', 'ctc', 'prob', 'acceptby'], opts: { accept: 1 } },
    appointment: { to: 1, emp: BASE_EMP.concat('addr'), f: ['jdate', 'place', 'ctc', 'monthly', 'prob', 'start', 'end', 'week', 'leave', 'notice'], terms: 1, opts: { accept: 1 } },
    joining: { to: 1, emp: ['desig', 'addr'], f: ['jdate', 'time', 'place', 'manager'], opts: { docs: 1 } },
    confirm: { to: 1, emp: BASE_EMP.concat('doj', 'addr'), f: ['eff'], opts: {} },
    increment: { to: 1, emp: BASE_EMP.concat('doj', 'addr'), f: ['eff', 'newdesig', 'oldctc', 'newctc'], opts: {} },
    salary: { emp: BASE_EMP.concat('doj'), f: ['basic', 'hra', 'allow', 'ded', 'spurpose'], opts: { table: 1 } },
    verify: { emp: BASE_EMP.concat('doj', 'addr'), f: ['purpose', 'purpose_other', 'monthly'], opts: { salary: 0 } },
    noc: { emp: BASE_EMP.concat('doj'), f: ['noc', 'detail', 'purpose_other'], opts: {} },
    experience: { emp: BASE_EMP.concat('doj', 'lwd'), f: [], opts: { conduct: 1 } },
    relieving: { to: 1, emp: BASE_EMP.concat('doj', 'lwd', 'addr'), f: ['resdate'], opts: { settle: 1 } },
    intern_offer: { to: 1, emp: ['addr'], f: ['from', 'to', 'stipend', 'place', 'mentor'], opts: { accept: 1 } },
    intern_done: { emp: [], f: ['from', 'to', 'project'], opts: { conduct: 1 } }
  };
  var TYPE_IDS = Object.keys(TYPES);
  var TERMS = ['salary', 'join', 'prob', 'hours', 'leave', 'notice', 'conf', 'rules', 'docs'];

  /* detail boxes: kind text | date | time | amt | num | select; opt = optional (no blank line when empty);
     per = value kept separately for each letter type (dates that mean different things) */
  var FD = {
    jdate: { kind: 'date', label: 'f_doj', half: 1 }, place: { kind: 'text', opt: 1 }, ctc: { kind: 'amt' },
    monthly: { kind: 'amt', opt: 1 }, prob: { kind: 'num', half: 1, max: 24 }, acceptby: { kind: 'date', half: 1 },
    time: { kind: 'time', half: 1 }, manager: { kind: 'text', opt: 1 }, eff: { kind: 'date', half: 1, per: 1 },
    newdesig: { kind: 'text', opt: 1 }, oldctc: { kind: 'amt', opt: 1 }, newctc: { kind: 'amt' },
    resdate: { kind: 'date', opt: 1, half: 1 }, basic: { kind: 'amt', half: 1 }, hra: { kind: 'amt', half: 1 },
    allow: { kind: 'amt', half: 1 }, ded: { kind: 'amt', half: 1 }, spurpose: { kind: 'text', opt: 1, label: 'f_purpose' },
    purpose: { kind: 'select', items: [['bank', 'p_bank'], ['visa', 'p_visa'], ['rental', 'p_rental'], ['other', 'p_other']] },
    purpose_other: { kind: 'text' },
    noc: { kind: 'select', items: [['studies', 'n_studies'], ['passport', 'n_passport'], ['course', 'n_course'], ['other', 'n_other']] },
    detail: { kind: 'text', opt: 1 }, from: { kind: 'date', half: 1, per: 1 }, to: { kind: 'date', half: 1, per: 1 },
    stipend: { kind: 'amt' }, mentor: { kind: 'text', opt: 1 }, project: { kind: 'text', opt: 1 },
    start: { kind: 'time', half: 1 }, end: { kind: 'time', half: 1 },
    week: { kind: 'select', items: [['6', 'wk6'], ['5', 'wk5']] }, leave: { kind: 'num', half: 1, max: 365 }, notice: { kind: 'num', half: 1, max: 365 }
  };

  /* ---------------- dates ---------------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseIso(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], 12);
    return (d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3]) ? d : null;
  }
  function days(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; }
  function firstOfMonth(add) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(1); d.setMonth(d.getMonth() + add); return d; }
  var OR_MONTHS = ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଅପ୍ରେଲ', 'ମେ', 'ଜୁନ', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'];
  function fmtDate(s, ll) {
    var d = parseIso(s);
    if (!d) return '';
    var out = '';
    try { out = new Intl.DateTimeFormat(ll + '-IN-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' }).format(d); } catch (e) { out = ''; }
    /* some browsers have no month names for a language (Odia in Chrome): write them ourselves */
    if (!out || (ll !== 'en' && /[A-Za-z]/.test(out))) {
      if (ll === 'or') return d.getDate() + ' ' + OR_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
      return pad(d.getDate()) + '-' + pad(d.getMonth() + 1) + '-' + d.getFullYear();
    }
    return out;
  }
  function fmtTime(s, ll) {
    var m = /^(\d{1,2}):(\d{2})/.exec(s || '');
    if (!m) return '';
    var h = +m[1], mi = m[2];
    if (ll === 'en') return (h % 12 || 12) + ':' + mi + (h < 12 ? ' AM' : ' PM');
    return h + ':' + mi;
  }
  /* dates typed in a CSV: 2026-11-28, 28-11-2026, 28/11/2026, 28.11.2026 */
  function csvDate(s) {
    s = latin(String(s || '').trim());
    if (!s) return '';
    var m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(s);
    if (m) { var a = m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]); return parseIso(a) ? a : null; }
    m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/.exec(s);
    if (m) { var b = m[3] + '-' + pad(+m[2]) + '-' + pad(+m[1]); return parseIso(b) ? b : null; }
    return null;
  }

  /* ---------------- numbers ---------------- */
  var ZEROS = [0x0660, 0x06F0, 0x0966, 0x09E6, 0x0A66, 0x0AE6, 0x0B66, 0x0BE6, 0x0C66, 0x0CE6, 0x0D66];
  function latin(s) {
    return String(s).replace(/[٠-٩۰-۹०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g, function (c) {
      var cp = c.charCodeAt(0);
      for (var i = 0; i < ZEROS.length; i++) if (cp >= ZEROS[i] && cp <= ZEROS[i] + 9) return String(cp - ZEROS[i]);
      return c;
    });
  }
  var MAXAMT = 999999999999;     // 99,999 crore: far above any salary, still written in words
  /* '' -> null (empty), bad -> NaN, else a whole number of rupees */
  function amt(v) {
    var s = latin(v == null ? '' : v).replace(/[₹,\s]|rs\.?|inr/gi, '');
    if (!s) return null;
    if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
    return Math.min(MAXAMT, Math.round(parseFloat(s)));
  }
  function fig(n) {
    try { return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n); } catch (e) { return String(n); }
  }
  function inWords(n, ll) { return fill(C[ll].c.rs, { w: W.say(n, W.langs.indexOf(ll) >= 0 ? ll : 'en') }); }
  function money(n, ll) { return '₹' + fig(n) + ' (' + inWords(n, ll) + ')'; }

  /* ---------------- state ---------------- */
  function sampleCo() {
    return { name: 'Sample Traders Pvt. Ltd.', addr: '12, Example Market, MG Road\nPune, Maharashtra 411001', phone: '+91 90000 00000',
      email: 'hr@example.com', web: 'www.example.com', cin: '', gstin: '27ABCDE1234F1Z5', udyam: '', logo: '',
      sname: 'Ravi Example', sdesig: 'Director', prefix: 'STPL/HR/' + new Date().getFullYear() + '/', next: 1,
      layout: 'simple', band: '#0b4f5c', top: 45 };
  }
  function sampleEmp() {
    return { title: 'f', name: 'Asha Example', id: 'EMP-014', desig: 'Accounts Assistant', dept: 'Accounts',
      doj: iso(firstOfMonth(-26)), lwd: iso(days(0)), addr: 'Flat 4, Sample Society, Kothrud\nPune 411038' };
  }
  function sampleV() {
    return { jdate: iso(firstOfMonth(1)), place: 'Head Office, Pune', ctc: '360000', monthly: '30000', prob: '6', acceptby: iso(days(7)),
      time: '10:00', manager: 'Meena Example, HR Manager', newdesig: '', oldctc: '320000', newctc: '360000', resdate: iso(days(-30)),
      basic: '15000', hra: '6000', allow: '9000', ded: '1800', spurpose: '', purpose: 'bank', purpose_other: '', noc: 'studies',
      detail: 'MBA, Sample University', stipend: '8000', mentor: 'Meena Example', project: 'GST invoice records and a stock report',
      start: '09:30', end: '18:30', week: '6', leave: '18', notice: '30',
      'eff@confirm': iso(firstOfMonth(0)), 'eff@increment': iso(firstOfMonth(1)),
      'from@intern_offer': iso(days(14)), 'to@intern_offer': iso(days(14 + 60)),
      'from@intern_done': iso(days(-75)), 'to@intern_done': iso(days(-15)),
      opts: {}, terms: {} };
  }
  function str(v, max) { return typeof v === 'string' ? v.slice(0, max || 300) : ''; }
  function clean(obj, def) {
    var o = {}; obj = obj && typeof obj === 'object' ? obj : {};
    Object.keys(def).forEach(function (k) {
      var d = def[k], v = obj[k];
      if (typeof d === 'number') o[k] = typeof v === 'number' && isFinite(v) ? v : d;
      else if (typeof d === 'object') o[k] = v && typeof v === 'object' && !Array.isArray(v) ? v : d;
      else o[k] = typeof v === 'string' ? v.slice(0, 400) : d;
    });
    return o;
  }
  var co = clean(store.get('co', null), sampleCo());
  if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(co.logo)) co.logo = '';
  if (['simple', 'band', 'pre'].indexOf(co.layout) < 0) co.layout = 'simple';
  if (!/^#[0-9a-f]{6}$/i.test(co.band)) co.band = '#0b4f5c';
  co.next = Math.max(1, Math.min(999999, Math.round(co.next) || 1));
  co.top = Math.max(10, Math.min(120, Math.round(co.top) || 45));
  var rawEmp = store.get('emp', null);
  var emp = clean(rawEmp, sampleEmp());
  if (['m', 'f', 'w', 'x'].indexOf(emp.title) < 0) emp.title = 'm';
  /* ttext: the title exactly as the office wants it written; null = the standard one for the choice and the letter language */
  emp.ttext = rawEmp && typeof rawEmp.ttext === 'string' ? rawEmp.ttext.slice(0, 30) : null;
  var TITLE_IDX = { m: 0, f: 1, w: 2, x: 3 };
  function defaultTitle(code, ll) { return (C[ll] || C.en).c.titles.split('|')[TITLE_IDX[code] || 0] || ''; }
  function titleText(E, ll) { return typeof E.ttext === 'string' ? E.ttext.replace(/\s+/g, ' ').trim() : defaultTitle(E.title, ll); }
  var v = (function (s) { var d = sampleV(); s = s && typeof s === 'object' ? s : {}; Object.keys(s).forEach(function (k) { if (typeof s[k] === 'string' && s[k].length < 400) d[k] = s[k]; }); d.opts = s.opts && typeof s.opts === 'object' ? s.opts : {}; d.terms = s.terms && typeof s.terms === 'object' ? s.terms : {}; return d; })(store.get('v', null));
  var ui = (function (u) { u = u && typeof u === 'object' ? u : {}; return { type: TYPES[u.type] ? u.type : 'offer', ll: C[u.ll] ? u.ll : 'en', date: parseIso(u.date) ? u.date : iso(days(0)), city: str(u.city, 60) || 'Pune' }; })(store.get('ui', null));
  var edits = (function (e) { var o = {}; if (e && typeof e === 'object') Object.keys(e).forEach(function (k) { if (typeof e[k] === 'string' && e[k].length < 60000) o[k] = e[k]; }); return o; })(store.get('edits', null));
  function save() { store.set('co', co); store.set('emp', emp); store.set('v', v); store.set('ui', ui); store.set('edits', edits); }

  function vkey(k, type) { return FD[k] && FD[k].per ? k + '@' + (type || ui.type) : k; }
  function getV(k, type, src) { src = src || v; var x = src[vkey(k, type)]; return typeof x === 'string' ? x : ''; }
  function opt(name, type) { var T = TYPES[type || ui.type]; var o = v.opts[(type || ui.type) + '.' + name]; return o === undefined ? !!T.opts[name] : !!o; }
  function term(name) { return v.terms[name] === undefined ? true : !!v.terms[name]; }
  function isSample() { return co.name === sampleCo().name || emp.name === sampleEmp().name; }
  function refText(n) { return (co.prefix || '') + (n < 100 ? ('00' + n).slice(-3) : String(n)); }

  /* ---------------- text assembly ---------------- */
  function fill(s, map) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; }); }
  /* <<key|text>> keeps text only when map[key] has a value; [[he|she|they]] picks the form for the title */
  function shape(s, map, g) {
    s = String(s).replace(/<<(\w+)\|([^<>]*?)>>/g, function (m, k, txt) { return map[k] ? txt : ''; });
    var gi = g === 'f' ? 1 : g === 'x' ? 2 : 0;
    s = s.replace(/\[\[([^\[\]]*?)\]\]/g, function (m, alts) { var a = alts.split('|'); return a[gi] !== undefined ? a[gi] : a[0]; });
    return fill(s, map).replace(/\s+([,.;:।۔،])/g, '$1').replace(/\.(⁩?)\.(?!\.)/g, '.$1').replace(/ {2,}/g, ' ').trim();
  }
  function oneLine(s) { return String(s || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).join(', '); }

  /* Build one letter. src = { emp, v } (a CSV row) or the form; returns html + plain text + checks */
  function build(opts) {
    opts = opts || {};
    var type = opts.type || ui.type, ll = opts.ll || ui.ll, T = TYPES[type];
    var L = C[ll], c = L.c, tt = L.t[type];
    var E = opts.emp || emp, V = opts.v || v;
    var rtl = EDU.langInfo(ll).dir === 'rtl';
    var warn = [];
    /* keep Latin names, numbers and codes in order inside an Urdu letter */
    function bidi(x) { return rtl && /[A-Za-z0-9]/.test(x) ? '⁨' + x + '⁩' : x; }
    function gv(k) { return getV(k, type, V).replace(/\s+/g, ' ').trim(); }
    var honor = titleText(E, ll);
    var fname = String(E.name || '').replace(/\s+/g, ' ').trim();
    var map = {};
    function setv(k, val, optional) { map[k] = val ? bidi(val) : (optional ? '' : BLANK); }
    setv('fname', fname);
    map.name = fname ? bidi((honor ? honor + ' ' : '') + fname) : BLANK;
    setv('co', String(co.name || '').replace(/\s+/g, ' ').trim());
    setv('desig', String(E.desig || '').replace(/\s+/g, ' ').trim());
    setv('dept', String(E.dept || '').replace(/\s+/g, ' ').trim(), true);
    setv('empid', String(E.id || '').trim(), true);
    map.lid = c.empid;
    map.doj = fmtDate(T.f.indexOf('jdate') >= 0 ? gv('jdate') : E.doj, ll) || BLANK;
    map.lwd = fmtDate(E.lwd, ll) || BLANK;
    setv('addr', oneLine(E.addr), true);
    ['place', 'manager', 'newdesig', 'detail', 'mentor', 'project'].forEach(function (k) { setv(k, gv(k), true); });
    ['eff', 'acceptby', 'from', 'to'].forEach(function (k) { map[k] = fmtDate(gv(k), ll) || BLANK; });
    map.resdate = fmtDate(gv('resdate'), ll);
    map.time = bidi(fmtTime(gv('time'), ll)) || BLANK;
    map.start = bidi(fmtTime(gv('start'), ll)) || BLANK;
    map.end = bidi(fmtTime(gv('end'), ll)) || BLANK;
    map.week = gv('week') === '5' ? c.wk5 : c.wk6;
    ['prob', 'leave', 'notice'].forEach(function (k) { var n = amt(gv(k)); map[k] = n === null || isNaN(n) ? BLANK : bidi(String(n)); });
    function moneyOf(k, optional) {
      var n = amt(gv(k));
      if (n === null || isNaN(n)) return optional ? '' : BLANK;
      return bidi(money(n, ll));
    }
    map.ctc = moneyOf('ctc'); map.newctc = moneyOf('newctc'); map.oldctc = moneyOf('oldctc', true);
    var monthlyN = amt(gv('monthly'));
    map.monthly = monthlyN ? bidi(money(monthlyN, ll)) : '';
    var stipN = amt(gv('stipend'));
    map.stipend = stipN ? bidi(money(stipN, ll)) : '';
    /* salary certificate: gross = basic + HRA + allowances */
    var sb = amt(gv('basic')) || 0, sh = amt(gv('hra')) || 0, sa = amt(gv('allow')) || 0, sd = amt(gv('ded')) || 0;
    var gross = sb + sh + sa, net = gross - sd;
    if (type === 'salary') {
      map.gross = gross ? bidi(money(gross, ll)) : BLANK;
      map.net = sd > 0 && net >= 0 ? bidi(money(net, ll)) : '';
    } else {
      map.gross = monthlyN ? bidi(money(monthlyN, ll)) : '';
      map.net = '';
    }
    var g = E.title === 'w' ? 'f' : E.title;      // Ms and Mrs share the feminine forms
    function S(s) { return shape(s, map, g); }

    /* warnings (in the screen language) */
    var dojIso = T.f.indexOf('jdate') >= 0 ? gv('jdate') : E.doj;
    if (T.emp.indexOf('lwd') >= 0 && parseIso(E.lwd) && parseIso(dojIso) && E.lwd < dojIso) warn.push('warn_lwd');
    if (T.f.indexOf('from') >= 0 && parseIso(gv('from')) && parseIso(gv('to')) && gv('to') < gv('from')) warn.push('warn_to');
    if (T.f.indexOf('eff') >= 0 && parseIso(gv('eff')) && parseIso(E.doj) && gv('eff') < E.doj) warn.push('warn_eff');
    if (type === 'increment') { var o1 = amt(gv('oldctc')), n1 = amt(gv('newctc')); if (o1 && n1 && n1 <= o1) warn.push('warn_ctc'); }

    /* body blocks: {k: class, h: html} */
    var body = [];
    function P(s, cls) { var x = S(s); if (x) body.push('<p' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(x) + '</p>'); }
    if (T.to) {
      var toLines = [c.to, map.name];
      if (map.empid && ['offer', 'intern_offer', 'joining'].indexOf(type) < 0) toLines.push(c.empid + ': ' + map.empid);
      if (E.addr) String(E.addr).split(/\n+/).forEach(function (x) { x = x.trim(); if (x) toLines.push(bidi(x)); });
      body.push('<p class="lt-to">' + toLines.map(esc).join('<br>') + '</p>');
      var subj = type === 'increment' && map.newdesig ? tt.subj2 : tt.subj;
      body.push('<p class="lt-subj">' + esc(c.subj + ': ' + S(subj)) + '</p>');
      P(c.dear);
    } else {
      body.push('<p class="lt-title">' + esc(S(tt.subj)) + '</p>');
      body.push('<p class="lt-twimc">' + esc(c.twimc) + '</p>');
    }
    var probN = amt(gv('prob'));
    switch (type) {
      case 'offer':
        P(tt.p1); P(tt.p2); P(tt.p3); if (probN > 0) P(tt.prob); P(tt.p4); P(tt.p5); break;
      case 'appointment':
        P(tt.p1);
        var items = TERMS.filter(function (k) { return term(k) && !(k === 'prob' && !(probN > 0)); }).map(function (k) {
          var s = S(L.terms[k]), i = s.indexOf(':');
          return '<li>' + (i > 0 && i < 60 ? '<b>' + esc(s.slice(0, i + 1)) + '</b>' + esc(s.slice(i + 1)) : esc(s)) + '</li>';
        });
        if (items.length) body.push('<ol class="lt-terms">' + items.join('') + '</ol>');
        P(tt.p2); P(tt.p3); break;
      case 'joining':
        P(tt.p1); P(tt.p2); if (map.manager) P(tt.manager); if (opt('docs', type)) P(tt.docs); P(tt.p3); break;
      case 'confirm':
        P(tt.p1); P(tt.p2); P(c.same); P(tt.p4); break;
      case 'increment':
        P(map.newdesig ? tt.promo : tt.p1); P(tt.p2); P(c.same); P(tt.p4); break;
      case 'salary':
        P(c.working); P(c.pay);
        if (opt('table', type) && gross > 0) {
          var rows = [[c.tb_basic, sb], [c.tb_hra, sh], [c.tb_allow, sa]].filter(function (r) { return r[1] > 0; });
          var h = '<table class="lt-table"><caption>' + esc(c.tb_head) + '</caption><thead><tr><th>' + esc(c.tb_comp) + '</th><th class="r">' + esc(c.tb_amt) + '</th></tr></thead><tbody>';
          rows.forEach(function (r) { h += '<tr><td>' + esc(r[0]) + '</td><td class="r">' + esc(fig(r[1])) + '</td></tr>'; });
          h += '<tr class="tot"><td>' + esc(c.tb_gross) + '</td><td class="r">' + esc(fig(gross)) + '</td></tr>';
          if (sd > 0) {
            h += '<tr><td>' + esc(c.tb_ded) + '</td><td class="r">' + esc('− ' + fig(sd)) + '</td></tr>';
            h += '<tr class="tot"><td>' + esc(c.tb_net) + '</td><td class="r">' + esc(fig(Math.max(0, net))) + '</td></tr>';
          }
          body.push(h + '</tbody></table>');
        }
        map.purpose = bidi(gv('spurpose'));
        P(map.purpose ? c.issued_for : c.issued); break;
      case 'verify':
        P(c.working); if (map.addr) P(L.t.verify.addr); if (opt('salary', type) && map.gross) P(c.pay);
        var pk = gv('purpose');
        map.purpose = pk === 'other' ? (bidi(gv('purpose_other')) || BLANK) : (L.pur[pk] || L.pur.bank);
        P(c.issued_for); break;
      case 'noc':
        P(c.working);
        var nk = gv('noc');
        if (nk === 'other') { map.purpose = bidi(gv('purpose_other')) || BLANK; P(L.noc.other); }
        else P(L.noc[nk] || L.noc.studies);
        P(c.issued); break;
      case 'experience':
        P(tt.p1); if (opt('conduct', type)) P(tt.conduct); P(c.wish3); break;
      case 'relieving':
        P(tt.p1); P(tt.p2); if (opt('settle', type)) P(tt.settle); P(tt.p3); break;
      case 'intern_offer':
        P(tt.p1); P(stipN > 0 ? tt.stipend : tt.unpaid); if (map.place || map.mentor) P(tt.where); P(tt.p2); P(tt.p3); break;
      case 'intern_done':
        P(tt.p1); if (map.project) P(tt.project); if (opt('conduct', type)) P(tt.conduct); P(c.wish3); break;
    }
    var editKey = type + '|' + ll;
    var edited = !opts.noEdits && edits[editKey] !== undefined;
    var bodyHtml = edited ? edits[editKey] : body.join('');

    /* letterhead */
    var lh = '';
    if (co.layout === 'pre') lh = '<div class="pre-space" style="height:' + Math.max(0, co.top - 14) + 'mm"></div>';
    else {
      var lines = [];
      var contact = [['phone', co.phone], ['email', co.email], ['web', co.web]].filter(function (x) { return x[1] && x[1].trim(); }).map(function (x) { return c[x[0]] + ': ' + bidi(x[1].trim()); });
      var ids = [['cin', co.cin], ['gstin', co.gstin], ['udyam', co.udyam]].filter(function (x) { return x[1] && x[1].trim(); }).map(function (x) { return c[x[0]] + ': ' + bidi(x[1].trim().toUpperCase()); });
      if (contact.length) lines.push('<div class="lh-line">' + esc(contact.join(' · ')) + '</div>');
      if (ids.length) lines.push('<div class="lh-line">' + esc(ids.join(' · ')) + '</div>');
      lh = '<header class="lh">' + (co.logo ? '<img class="lh-logo" src="' + esc(co.logo) + '" alt="">' : '') +
        '<div class="lh-txt"><div class="lh-name">' + esc(bidi(String(co.name || '').trim()) || BLANK) + '</div>' +
        (co.addr && co.addr.trim() ? '<div class="lh-addr">' + co.addr.trim().split(/\n+/).map(function (x) { return esc(bidi(x.trim())); }).join('<br>') + '</div>' : '') + lines.join('') + '</div></header>';
    }
    var refN = opts.refN || co.next;
    var dp = [c.date + ': ' + (fmtDate(ui.date, ll) || BLANK)];
    if (ui.city && ui.city.trim()) dp.push(c.place + ': ' + bidi(ui.city.trim()));
    var meta = '<div class="lt-meta"><div class="lt-ref">' + esc(c.ref + ': ' + bidi(refText(refN))) + '</div><div class="lt-dp">' + dp.map(esc).join('<br>') + '</div></div>';
    var sign = '<div class="lt-sign">' + (T.to ? '<p>' + esc(c.sincerely) + '</p>' : '') + '<p>' + esc(S(c.for_co)) + '</p><div class="lt-sp"></div>' +
      (co.sname && co.sname.trim() ? '<p class="lt-sname">' + esc(bidi(co.sname.trim())) + '</p>' : '') +
      '<p>' + esc(co.sdesig && co.sdesig.trim() ? bidi(co.sdesig.trim()) : c.auth) + '</p></div>';
    var accept = '';
    if (TYPES[type].opts.accept !== undefined && opt('accept', type)) {
      accept = '<div class="lt-accept"><p class="lt-acc-h">' + esc(c.accept_h) + '</p><p>' + esc(c.accept) + '</p>' +
        '<p class="lt-acc-lines"><span>' + esc(c.sig + ': ') + '<span class="lt-fill"></span></span> <span>' + esc(c.nm + ': ') + (map.fname ? esc(map.fname) : '<span class="lt-fill"></span>') + '</span> <span>' + esc(c.date + ': ') + '<span class="lt-fill"></span></span></p></div>';
    }
    var inner = lh + meta + '<div class="lt-edit">' + bodyHtml + '</div>' + sign + accept;
    var bandInk = inkFor(co.band);
    var attrs = 'class="paper lay-' + co.layout + '" lang="' + ll + '" dir="' + (rtl ? 'rtl' : 'ltr') + '" data-type="' + type + '" style="--band:' + co.band + ';--band-ink:' + bandInk + '"';
    return { type: type, lang: ll, html: '<article ' + attrs + '>' + inner + '</article>', bodyHtml: body.join(''), edited: edited,
      warn: warn, ref: refText(refN), blank: (inner.indexOf(BLANK) >= 0) };
  }
  /* readable ink on the colour band */
  function inkFor(hex) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
    if (!m) return '#ffffff';
    var r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 160 ? '#15181a' : '#ffffff';
  }
  /* plain text of a letter (for copy) */
  function textOf(node) {
    var out = [];
    (function walk(n) {
      if (n.nodeType === 3) { out.push(n.nodeValue.replace(/\s+/g, ' ')); return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName;
      if (tag === 'IMG' || tag === 'STYLE') return;
      if (tag === 'BR') { out.push('\n'); return; }
      if (n.classList && n.classList.contains('lt-fill')) { out.push('________'); return; }
      var block = /^(P|DIV|HEADER|LI|TR|CAPTION|TABLE|OL|UL|ARTICLE|H\d)$/.test(tag);
      if (block) out.push('\n');
      if (tag === 'LI') out.push((Array.prototype.indexOf.call(n.parentNode.children, n) + 1) + '. ');
      if (tag === 'TD' || tag === 'TH') out.push('\t');
      for (var i = 0; i < n.childNodes.length; i++) walk(n.childNodes[i]);
      if (block) out.push('\n');
    })(node);
    return out.join('').replace(/[⁦-⁩]/g, '').replace(/[ \t]*\n[ \t]*/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/^\t/gm, '').trim();
  }
  /* allow only simple formatting in hand-edited text */
  var OK_TAGS = { P: 1, BR: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, OL: 1, UL: 1, LI: 1, DIV: 1, SPAN: 1, TABLE: 1, CAPTION: 1, THEAD: 1, TBODY: 1, TR: 1, TD: 1, TH: 1 };
  function sanitize(html) {
    var box = document.createElement('div');
    var tpl = document.createElement('template');
    tpl.innerHTML = html;
    (function walk(src, dst) {
      Array.prototype.forEach.call(src.childNodes, function (n) {
        if (n.nodeType === 3) { dst.appendChild(document.createTextNode(n.nodeValue)); return; }
        if (n.nodeType !== 1) return;
        if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|LINK|META)$/.test(n.tagName)) return;
        if (!OK_TAGS[n.tagName]) { walk(n, dst); return; }
        var e = document.createElement(n.tagName.toLowerCase());
        var cls = (n.getAttribute('class') || '').split(/\s+/).filter(function (x) { return /^(lt-[a-z-]+|r|tot)$/.test(x); }).join(' ');
        if (cls) e.setAttribute('class', cls);
        walk(n, e); dst.appendChild(e);
      });
    })(tpl.content, box);
    return box.innerHTML;
  }

  /* ---------------- fonts for the letter's script ---------------- */
  var fontsAsked = {};
  function letterFont(ll) {
    var f = EDU.langInfo(ll).font;
    if (!f || fontsAsked[f] || (location.protocol === 'file:' && !navigator.onLine)) return;
    fontsAsked[f] = 1;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + f.replace(/ /g, '+') + ':wght@400;700&display=swap';
    document.head.appendChild(l);
  }

  /* ---------------- render ---------------- */
  var current = null;
  function renderLetter() {
    current = build();
    var box = $('#letter');
    box.innerHTML = current.html;
    var paper = box.firstElementChild;
    paper.classList.add('on-screen');
    var ed = paper.querySelector('.lt-edit');
    ed.setAttribute('contenteditable', 'true');
    ed.setAttribute('spellcheck', 'false');
    ed.id = 'letterEdit';
    ed.addEventListener('input', function () {
      edits[ui.type + '|' + ui.ll] = sanitize(ed.innerHTML);
      store.set('edits', edits);
      $('#editedBox').hidden = false;
      $('#resetWording').disabled = false;
    });
    ed.addEventListener('paste', function (e) {
      var txt = (e.clipboardData || window.clipboardData);
      if (!txt) return;
      e.preventDefault();
      var s = txt.getData('text/plain') || '';
      if (!document.execCommand('insertText', false, s)) ed.focus();
    });
    box.dataset.type = current.type;
    box.dataset.lang = current.lang;
    $('#editedBox').hidden = !current.edited;
    $('#resetWording').disabled = !current.edited;
    $('#sampleBanner').hidden = !isSample();
    $('#blankNote').hidden = !current.blank;
    var wb = $('#warnBox');
    wb.innerHTML = '';
    current.warn.forEach(function (k) { wb.appendChild(el('p', { style: { margin: 0 }, text: t(k) })); });
    wb.hidden = !current.warn.length;
    $('#refNow').textContent = t('ref_now', { ref: '⁦' + current.ref + '⁩' });
    var calc = $('#calcLine');
    if (ui.type === 'salary') {
      var b = amt(v.basic) || 0, h = amt(v.hra) || 0, a = amt(v.allow) || 0, d = amt(v.ded) || 0;
      calc.textContent = t('calc_line', { gross: '₹' + fig(b + h + a), ded: '₹' + fig(d), net: '₹' + fig(b + h + a - d) });
      calc.hidden = false;
    } else calc.hidden = true;
    /* amounts in words under each amount box */
    $$('.amt-words').forEach(function (w) {
      var n = amt(getV(w.dataset.k));
      w.textContent = n === null || isNaN(n) ? '' : inWords(n, ui.ll);
      w.setAttribute('lang', ui.ll);
      w.setAttribute('dir', EDU.langInfo(ui.ll).dir === 'rtl' ? 'rtl' : 'ltr');
    });
    letterFont(ui.ll);
  }

  function labelFor(k) {
    var F = FD[k], key = F.label || 'f_' + k;
    var lab = el('span', null, el('span', { i18n: key }));
    if (F.opt) { lab.appendChild(document.createTextNode(' ')); lab.appendChild(el('span', { class: 'opt', i18n: 'opt' })); }
    return lab;
  }
  function renderDetails() {
    var T = TYPES[ui.type], wrap = $('#details');
    wrap.innerHTML = '';
    T.f.forEach(function (k) {
      var F = FD[k], id = 'd_' + k, inp;
      if (k === 'purpose_other') {
        var sel = ui.type === 'noc' ? getV('noc') : getV('purpose');
        if (sel !== 'other') return;
      }
      if (F.kind === 'select') {
        inp = el('select', { id: id });
        F.items.forEach(function (it) { inp.appendChild(el('option', { value: it[0], i18n: it[1] })); });
        inp.value = getV(k) || F.items[0][0];
      } else {
        var type = F.kind === 'date' ? 'date' : F.kind === 'time' ? 'time' : F.kind === 'num' ? 'number' : 'text';
        inp = el('input', { id: id, type: type, class: 'no-i18n', autocomplete: 'off', dir: F.kind === 'text' ? 'auto' : 'ltr' });
        if (F.kind === 'amt') { inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('maxlength', '20'); }
        if (F.kind === 'num') { inp.setAttribute('min', '0'); inp.setAttribute('max', String(F.max || 999)); inp.setAttribute('step', '1'); inp.setAttribute('inputmode', 'numeric'); }
        if (F.kind === 'text') inp.setAttribute('maxlength', '160');
        inp.value = getV(k);
      }
      var onChange = function () {
        v[vkey(k)] = inp.value;
        save();
        if (k === 'purpose' || k === 'noc') { renderDetails(); }
        renderLetter();
      };
      inp.addEventListener('input', onChange);
      if (F.kind === 'select' || F.kind === 'date' || F.kind === 'time') inp.addEventListener('change', onChange);
      var lab = el('label', { class: 'field' + (F.half ? ' half' : ''), for: id }, labelFor(k), inp);
      if (F.kind === 'amt') lab.appendChild(el('span', { class: 'amt-words no-i18n', dataset: { k: k } }));
      wrap.appendChild(lab);
    });
    /* appointment terms */
    var tb = $('#termsBox'), tw = $('#terms');
    tb.hidden = !T.terms; tw.innerHTML = '';
    if (T.terms) TERMS.forEach(function (k) {
      var cb = el('input', { type: 'checkbox', id: 'term_' + k });
      cb.checked = term(k);
      cb.addEventListener('change', function () { v.terms[k] = cb.checked; save(); renderLetter(); });
      tw.appendChild(el('label', { for: 'term_' + k }, cb, el('span', { i18n: 'term_' + k })));
    });
    var ow = $('#opts');
    ow.innerHTML = '';
    Object.keys(T.opts).forEach(function (name) {
      var cb = el('input', { type: 'checkbox', id: 'opt_' + name });
      cb.checked = opt(name);
      cb.addEventListener('change', function () { v.opts[ui.type + '.' + name] = cb.checked; save(); renderLetter(); });
      ow.appendChild(el('label', { for: 'opt_' + name }, cb, el('span', { i18n: 'opt_' + name })));
    });
    ow.hidden = !Object.keys(T.opts).length;
    /* employee boxes for this type */
    $$('#empFields [data-show]').forEach(function (n) { n.hidden = T.emp.indexOf(n.dataset.show) < 0; });
  }
  function renderPickers() {
    var sel = $('#type');
    sel.innerHTML = '';
    GROUPS.forEach(function (g) {
      var og = el('optgroup', { label: t(g[0]) });
      g[1].forEach(function (id) { og.appendChild(el('option', { value: id, text: t('ty_' + id) })); });
      sel.appendChild(og);
    });
    sel.value = ui.type;
    $('#typeDesc').textContent = t('d_' + ui.type);
    var ls = $('#letterLang');
    ls.innerHTML = '';
    EDU.LANGS.forEach(function (l) { if (C[l.code]) ls.appendChild(el('option', { value: l.code, text: l.native + (l.code === 'en' ? '' : ' · ' + l.name) })); });
    ls.value = ui.ll;
  }
  function fillStatic() {
    $$('[data-c]').forEach(function (i) { i.value = co[i.dataset.c] || ''; });
    $$('[data-e]').forEach(function (i) { i.value = emp[i.dataset.e] || ''; });
    $('#eTitle').value = emp.title;
    showTitleText();
    $('#refPrefix').value = co.prefix; $('#refNo').value = co.next;
    $('#lDate').value = ui.date; $('#lCity').value = ui.city;
    $('#bandColor').value = co.band; $('#topMm').value = co.top;
    $$('#layoutSeg button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lay === co.layout ? 'true' : 'false'); });
    $('#bandRow').hidden = co.layout !== 'band';
    $('#topRow').hidden = co.layout !== 'pre';
    renderThumb();
  }
  function renderThumb() {
    var th = $('#logoThumb'); th.innerHTML = '';
    if (co.logo) th.appendChild(el('img', { src: co.logo, alt: '' }));
    $('#logoDel').hidden = !co.logo;
  }
  function renderAll() { renderPickers(); fillStatic(); renderDetails(); renderLetter(); if (batch.length) renderBatch(); }

  /* ---------------- events ---------------- */
  $('#type').addEventListener('change', function () {
    if (!TYPES[this.value]) return;
    ui.type = this.value; save();
    $('#typeDesc').textContent = t('d_' + ui.type);
    renderDetails(); renderLetter();
    if (batch.length) renderBatch();
  });
  $('#letterLang').addEventListener('change', function () {
    if (!C[this.value]) return;
    ui.ll = this.value; emp.ttext = null; save(); showTitleText(); renderLetter();
    if (batch.length) renderBatch();
  });
  $$('#layoutSeg button').forEach(function (b) {
    b.addEventListener('click', function () { co.layout = b.dataset.lay; save(); fillStatic(); renderLetter(); });
  });
  $('#bandColor').addEventListener('input', function () { if (/^#[0-9a-f]{6}$/i.test(this.value)) { co.band = this.value; save(); renderLetter(); } });
  $('#topMm').addEventListener('input', function () { var n = amt(this.value); if (n >= 10 && n <= 120) { co.top = n; save(); renderLetter(); } });
  $('#refPrefix').addEventListener('input', function () { co.prefix = this.value.slice(0, 40); save(); renderLetter(); });
  $('#refNo').addEventListener('input', function () { var n = amt(this.value); if (n >= 1 && n <= 999999) { co.next = n; save(); renderLetter(); } });
  $('#refNext').addEventListener('click', function () { bumpRef(1); });
  $('#lDate').addEventListener('change', function () { if (parseIso(this.value)) { ui.date = this.value; save(); renderLetter(); } });
  $('#lCity').addEventListener('input', function () { ui.city = this.value.slice(0, 60); save(); renderLetter(); });
  function showTitleText() {
    var i = $('#eTtext');
    if (document.activeElement !== i) i.value = typeof emp.ttext === 'string' ? emp.ttext : defaultTitle(emp.title, ui.ll);
  }
  $('#eTitle').addEventListener('change', function () { emp.title = this.value; emp.ttext = null; save(); showTitleText(); renderLetter(); });
  $('#eTtext').addEventListener('input', function () { emp.ttext = this.value.slice(0, 30); save(); renderLetter(); });
  $$('[data-e]').forEach(function (i) {
    i.addEventListener(i.type === 'date' ? 'change' : 'input', function () { emp[i.dataset.e] = i.value; save(); renderLetter(); });
    if (i.type === 'date') i.addEventListener('input', function () { emp[i.dataset.e] = i.value; save(); renderLetter(); });
  });
  $$('[data-c]').forEach(function (i) { i.addEventListener('input', function () { co[i.dataset.c] = i.value; save(); renderLetter(); if (batch.length) renderBatch(); }); });
  $('#clearEmp').addEventListener('click', function () {
    emp = { title: emp.title, ttext: null, name: '', id: '', desig: '', dept: '', doj: '', lwd: '', addr: '' };
    save(); fillStatic(); renderLetter();
  });
  function resetWording() { delete edits[ui.type + '|' + ui.ll]; save(); renderLetter(); }
  $('#resetWording').addEventListener('click', resetWording);
  $('#resetWording2').addEventListener('click', resetWording);
  $('#resetAll').addEventListener('click', function () {
    if (!confirm(t('confirm_reset'))) return;
    co = sampleCo(); emp = sampleEmp(); emp.ttext = null; v = sampleV(); edits = {};
    ui = { type: ui.type, ll: 'en', date: iso(days(0)), city: 'Pune' };
    batch = []; $('#csvText').value = ''; showBatchMsg(null);
    save(); renderAll();
  });

  /* logo: shrunk on the device and kept as a small picture */
  $('#logoPick').addEventListener('click', function () {
    EDU.pickFile('image/png,image/jpeg,image/webp').then(function (f) {
      if (!f) return;
      if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { EDU.toast(t('logo_bad')); return; }
      var img = new Image(), url = URL.createObjectURL(f);
      img.onload = function () {
        var s = Math.min(1, 360 / img.width, 180 / img.height), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * s)); cv.height = Math.max(1, Math.round(img.height * s));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        co.logo = cv.toDataURL('image/png'); URL.revokeObjectURL(url);
        save(); renderThumb(); renderLetter();
      };
      img.onerror = function () { URL.revokeObjectURL(url); EDU.toast(t('logo_bad')); };
      img.src = url;
    });
  });
  $('#logoDel').addEventListener('click', function () { co.logo = ''; save(); renderThumb(); renderLetter(); });

  /* ---------------- print, copy, PNG ---------------- */
  function bumpRef(n) {
    co.next = Math.min(999999, co.next + n);
    save(); $('#refNo').value = co.next; renderLetter();
    EDU.toast(t('ref_toast', { ref: refText(co.next) }));
  }
  function printPapers(html) {
    var root = $('#printRoot');
    root.innerHTML = html;
    $$('#printRoot [contenteditable]').forEach(function (n) { n.removeAttribute('contenteditable'); });
    $$('#printRoot .pre-space').forEach(function (n) { n.style.border = '0'; });
    window.print();
  }
  function currentPaperHtml() {
    var p = $('#letter .paper').cloneNode(true);
    p.classList.remove('on-screen');
    var e = p.querySelector('.lt-edit'); e.removeAttribute('contenteditable'); e.removeAttribute('id');
    return p.outerHTML;
  }
  $('#printBtn').addEventListener('click', function () { printPapers(currentPaperHtml()); bumpRef(1); });
  window.addEventListener('beforeprint', function () { if (!$('#printRoot').innerHTML) $('#printRoot').innerHTML = currentPaperHtml(); });
  window.addEventListener('afterprint', function () { $('#printRoot').innerHTML = ''; });
  $('#copyBtn').addEventListener('click', function () { EDU.copy(textOf($('#letter .paper'))); });
  $('#pngBtn').addEventListener('click', function () {
    var stage = $('#pngStage');
    stage.innerHTML = currentPaperHtml();
    var p = stage.firstElementChild;
    p.style.width = '794px'; p.style.maxWidth = '794px'; p.style.margin = '0';
    var w = 794, h = Math.max(1123, Math.ceil(p.getBoundingClientRect().height));
    var css = $('#paperCss').textContent;
    var xhtml = new XMLSerializer().serializeToString(p);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><foreignObject x="0" y="0" width="100%" height="100%">' +
      '<div xmlns="http://www.w3.org/1999/xhtml" style="background:#fff"><style>' + css.replace(/[<>&]/g, function (ch) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[ch]; }) + '</style>' + xhtml + '</div></foreignObject></svg>';
    stage.innerHTML = '';
    var img = new Image();
    var fail = function () { EDU.toast(t('png_fail'), 5000); };
    img.onload = function () {
      try {
        var cv = document.createElement('canvas'), sc = 2;
        cv.width = w * sc; cv.height = h * sc;
        var g = cv.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
        g.scale(sc, sc); g.drawImage(img, 0, 0);
        cv.toBlob(function (b) {
          if (!b) { fail(); return; }
          EDU.download(fileName('png'), b);
          bumpRef(1);
        }, 'image/png');
      } catch (e) { fail(); }
    };
    img.onerror = fail;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
  function fileName(ext) {
    var n = String(emp.name || 'letter').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'letter';
    return ui.type.replace(/_/g, '-') + '-' + n + '.' + ext;
  }

  /* ---------------- batch from CSV ---------------- */
  var batch = [];
  var COLS = {
    name: ['name', 'employee name', 'full name', 'employee'], title: ['title', 'gender', 'mr/ms/mrs/mx'], ttext: ['title_text', 'title as written'], id: ['employee_id', 'employee id', 'emp id', 'id', 'code'],
    desig: ['designation', 'desig', 'post', 'role'], dept: ['department', 'dept', 'team'], doj: ['date_of_joining', 'date of joining', 'doj', 'joining date'],
    lwd: ['last_working_day', 'last working day', 'lwd', 'relieving date'], addr: ['address'], ctc: ['ctc', 'annual_ctc', 'annual ctc'],
    monthly: ['monthly_salary', 'monthly salary', 'gross', 'monthly'], newdesig: ['new_designation', 'new designation'], oldctc: ['old_ctc', 'old ctc'],
    newctc: ['new_ctc', 'new ctc'], eff: ['effective_date', 'effective date', 'with effect from'], stipend: ['stipend'],
    from: ['from', 'start_date', 'start date'], to: ['to', 'end_date', 'end date'], basic: ['basic'], hra: ['hra'], allow: ['allowances', 'other allowances', 'allow'], ded: ['deductions', 'ded']
  };
  var DATE_COLS = { doj: 1, lwd: 1, eff: 1, from: 1, to: 1 }, AMT_COLS = { ctc: 1, monthly: 1, oldctc: 1, newctc: 1, stipend: 1, basic: 1, hra: 1, allow: 1, ded: 1 };
  function titleOf(s) {
    s = String(s || '').trim().toLowerCase().replace(/\./g, '');
    if (/^(mrs|w|married|smt|shrimati|srimati|श्रीमती|শ্রীমতী)$/.test(s)) return 'w';
    if (/^(ms|miss|f|female|woman|she|kumari|km|सुश्री|कुमारी)$/.test(s)) return 'f';
    if (/^(mx|x|they|other)$/.test(s)) return 'x';
    if (/^(mr|m|male|man|he|shri|sri|श्री)$/.test(s)) return 'm';
    return null;
  }
  function parseBatch(text) {
    var rows = EDU.csv.parse(String(text || '').replace(/^﻿/, ''));
    rows = rows.filter(function (r) { return r.some(function (c) { return String(c).trim(); }); });
    if (rows.length < 2) return { items: [], errors: [], bad: true };
    var head = rows[0].map(function (h) { return String(h).replace(/^﻿/, '').trim().toLowerCase(); }), idx = {}, label = {};
    Object.keys(COLS).forEach(function (k) { COLS[k].forEach(function (a) { var i = head.indexOf(a); if (i >= 0 && idx[k] === undefined) { idx[k] = i; label[k] = rows[0][i].trim(); } }); });
    if (idx.name === undefined) return { items: [], errors: [], bad: true };
    var items = [], errors = [];
    rows.slice(1).forEach(function (r, ri) {
      var rowNo = ri + 2, probs = [];
      var g = function (k) { return idx[k] === undefined ? '' : String(r[idx[k]] == null ? '' : r[idx[k]]).trim(); };
      var name = g('name').replace(/\s+/g, ' ').slice(0, 120);
      if (!name) probs.push(t('e_noname'));
      var rowTitle = titleOf(g('title'));
      var E = { title: rowTitle || emp.title, ttext: g('ttext') ? g('ttext').slice(0, 30) : (rowTitle ? null : emp.ttext), name: name, id: g('id').slice(0, 30), desig: g('desig').slice(0, 80) || emp.desig,
        dept: idx.dept !== undefined ? g('dept').slice(0, 80) : emp.dept, doj: emp.doj, lwd: emp.lwd, addr: idx.addr !== undefined ? g('addr').slice(0, 300) : '' };
      var V = JSON.parse(JSON.stringify(v));
      Object.keys(DATE_COLS).forEach(function (k) {
        var raw = g(k); if (!raw) return;
        var d = csvDate(raw);
        if (!d) { probs.push(t('e_date', { v: raw.slice(0, 30), col: label[k] })); return; }
        if (k === 'doj') { E.doj = d; V.jdate = d; } else if (k === 'lwd') E.lwd = d; else TYPE_IDS.forEach(function (ty) { V[k + '@' + ty] = d; });
      });
      Object.keys(AMT_COLS).forEach(function (k) {
        var raw = g(k); if (!raw) return;
        var n = amt(raw);
        if (n === null || isNaN(n)) probs.push(t('e_amt', { v: raw.slice(0, 30), col: label[k] })); else V[k] = String(n);
      });
      if (idx.newdesig !== undefined) V.newdesig = g('newdesig').slice(0, 80);
      var T = TYPES[ui.type];
      if (T.emp.indexOf('lwd') >= 0 && parseIso(E.lwd) && parseIso(E.doj) && E.lwd < E.doj) probs.push(t('e_lwd'));
      if (probs.length) errors.push(t('e_row', { n: rowNo, msg: probs.join('; ') }));
      else items.push({ emp: E, v: V });
    });
    return { items: items.slice(0, 500), errors: errors, bad: false };
  }
  function renderBatch() {
    var html = batch.map(function (b, i) { return build({ emp: b.emp, v: b.v, noEdits: true, refN: co.next + i }).html; }).join('');
    var pages = $('#batchPages');
    pages.innerHTML = html;
    pages.hidden = !batch.length;
    $('#batchPrint').hidden = !batch.length;
  }
  function showBatchMsg(r) {
    var m = $('#batchMsg'), eh = $('#batchErrHead'), el2 = $('#batchErrs');
    el2.innerHTML = '';
    if (!r) { m.textContent = ''; eh.hidden = true; el2.hidden = true; $('#batchPages').hidden = true; $('#batchPrint').hidden = true; return; }
    m.textContent = r.items.length ? t('batch_ok', { n: r.items.length }) : t('batch_empty');
    m.className = 'batch-msg' + (r.items.length ? '' : ' bad');
    eh.hidden = !r.errors.length; el2.hidden = !r.errors.length;
    if (r.errors.length) {
      eh.textContent = t('batch_err_rows', { n: r.errors.length });
      r.errors.slice(0, 30).forEach(function (e) { el2.appendChild(el('li', { text: e })); });
      if (r.errors.length > 30) el2.appendChild(el('li', { text: t('more_errors', { n: r.errors.length - 30 }) }));
    }
  }
  var lastBatch = null;
  $('#batchMake').addEventListener('click', function () {
    var r = parseBatch($('#csvText').value);
    lastBatch = r;
    batch = r.items;
    showBatchMsg(r);
    renderBatch();
  });
  $('#csvPick').addEventListener('click', function () {
    EDU.pickFile('.csv,text/csv,text/plain').then(function (f) {
      if (!f) return;
      EDU.readText(f).then(function (txt) {
        if (/[\x00-\x08\x0E-\x1F]/.test(txt.slice(0, 4000))) { EDU.toast(t('batch_bad_file')); return; }
        $('#csvText').value = txt; $('#batchMake').click();
      });
    });
  });
  $('#csvTemplate').addEventListener('click', function () {
    var rows = [['name', 'title', 'title_text', 'employee_id', 'designation', 'department', 'date_of_joining', 'last_working_day', 'address', 'ctc', 'monthly_salary', 'new_designation', 'old_ctc', 'new_ctc', 'effective_date', 'stipend', 'from', 'to'],
      ['Asha Example', 'Ms', '', 'EMP-014', 'Accounts Assistant', 'Accounts', '2024-06-03', '', 'Flat 4, Sample Society, Pune 411038', '360000', '30000', '', '320000', '360000', '2027-04-01', '', '', ''],
      ['Ravi Sample', 'Mr', '', 'EMP-021', 'Sales Executive', 'Sales', '2023-01-16', '', 'House 12, Example Nagar, Pune 411014', '300000', '25000', 'Senior Sales Executive', '300000', '345000', '2027-04-01', '', '', ''],
      ['Kiran Demo', 'Mx', '', 'EMP-030', 'Store Keeper', 'Stores', '2022-08-01', '', '', '240000', '20000', '', '240000', '264000', '2027-04-01', '', '', '']];
    EDU.download('hr-letters-template.csv', EDU.csv.stringify(rows), 'text/csv');
  });
  $('#batchPrint').addEventListener('click', function () {
    if (!batch.length) return;
    printPapers($('#batchPages').innerHTML);
    bumpRef(batch.length);
    renderBatch();
  });

  /* ---------------- boot ---------------- */
  EDU.onLang(renderAll);
  renderAll();

  /* for the interaction test and curious users in the console */
  window.HRL = {
    types: TYPE_IDS, build: build, amt: amt, money: money, inWords: inWords, parseBatch: parseBatch, csvDate: csvDate, textOf: textOf,
    text: function () { return textOf($('#letter .paper')); },
    preview: function (type, ll, title) {
      var keep = emp.title, keepT = emp.ttext; if (title) { emp.title = title; emp.ttext = null; }
      var b = build({ type: type, ll: ll, noEdits: true }); emp.title = keep; emp.ttext = keepT;
      var d = document.createElement('div'); d.innerHTML = b.html; return textOf(d);
    },
    lastBatch: function () { return lastBatch; }
  };
})();
