/* Bonafide Certificate Maker: bonafide, character, study, conduct, date of birth, fee, medium of instruction,
   attendance and no-objection certificates on the school's letterhead, in 12 languages.
   The wording comes from window.APP_CONTENT (content.js), numbers and dates in words from window.BCM_WORDS (words.js).
   The certificate language is chosen separately from the screen language.
   Nothing is sent anywhere: the school profile, the form and the list of issued certificates stay in EDU.store. */
(function () {
  'use strict';
  var SLUG = 'bonafide-certificate-maker';
  var $ = EDU.$, $$ = EDU.$$, t = EDU.t, el = EDU.el, esc = EDU.esc;
  var C = window.APP_CONTENT, W = window.BCM_WORDS;
  var store = EDU.store(SLUG);
  var BLANK = '__________';
  var LCODES = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'];
  var TYPES = ['bonafide', 'character', 'study', 'conduct', 'dob', 'fee', 'medium', 'attendance', 'noc'];
  var PURPOSES = ['bank', 'scholarship', 'passport', 'pass', 'caste', 'income', 'domicile', 'competition', 'hostel', 'other'];
  var FEE_KEYS = ['tuition', 'admission', 'exam', 'transport', 'hostel', 'other'];
  var MAX_FEES = 10, MAX_ROWS = 300, MAX_REG = 1000;
  var MM = 96 / 25.4;                                    // CSS px per mm

  /* on a wide screen the paper stays beside every part of the form, so it is no part of its own there */
  if (window.matchMedia && matchMedia('(min-width: 900px)').matches) document.getElementById('previewCol').removeAttribute('data-edu-view');
  EDU.init({ slug: SLUG, title: 'app_title', wide: true, waKey: 'shell_wa_tool', paper: true });

  /* ---------------- small helpers ---------------- */
  function pad(n, len) { n = String(n); while (n.length < (len || 2)) n = '0' + n; return n; }
  function str(v, max) { return typeof v === 'string' ? v.slice(0, max || 200) : (typeof v === 'number' ? String(v) : ''); }
  function clean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3], dt = new Date(y, mo - 1, d);
    return (dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d) ? { y: y, m: mo, d: d } : null;
  }
  var ZEROS = [0x0660, 0x06F0, 0x0966, 0x09E6, 0x0A66, 0x0AE6, 0x0B66, 0x0BE6, 0x0C66, 0x0CE6, 0x0D66];
  function latinDigits(s) {
    return String(s).replace(/[٠-٩۰-۹०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g, function (c) {
      var cp = c.charCodeAt(0);
      for (var i = 0; i < ZEROS.length; i++) if (cp >= ZEROS[i] && cp <= ZEROS[i] + 9) return String(cp - ZEROS[i]);
      return c;
    });
  }
  function int(v) { var s = latinDigits(clean(v)).replace(/[,\s₹]/g, ''); if (!/^\d+(\.\d+)?$/.test(s)) return null; return Math.round(parseFloat(s)); }
  var NF = (function () { try { return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }); } catch (e) { return null; } })();
  function money(n) { return NF ? NF.format(n) : String(n); }
  function academicYear(d) {
    d = d || new Date();
    var y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
    return y + '-' + pad((y + 1) % 100);
  }
  /* "BC/2026-27/007" -> "BC/2026-27/008", "99" -> "100" */
  function incNo(s, by) {
    s = String(s || '').trim(); by = by || 1;
    var m = /^(.*?)(\d+)(\D*)$/.exec(s);
    if (!m) return (s ? s + '-' : 'BC/') + by;
    if (m[2].length > 12) return s + '-' + by;
    return m[1] + pad(String(Number(m[2]) + by), m[2].length) + m[3];
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function isRtl(L) { return L === 'ur'; }

  /* ---------------- state ---------------- */
  function defSchool() { return { kind: 'school', name: '', addr: '', board: '', aff: '', udise: '', phone: '', email: '', logo: '', signer: '', desig: 'principal', desigOther: '', place: '' }; }
  function defDoc() { return { type: 'bonafide', ll: 'en', ref: 'BC/' + academicYear() + '/001', date: todayISO(), twimc: true, photo: false, layout: 'classic', paper: 'a4', topmm: 45, hon: true }; }
  function defStudent() { return { name: '', gender: 'f', status: 'cur', father: '', mother: '', guardian: '', cls: '', sec: '', adm: '', roll: '', dob: '', year: academicYear(), addr: '' }; }
  function defX() {
    var y = Number(academicYear().slice(0, 4));
    return { purpose: 'bank', purposeOther: '', rating: 'good', fc: '1', fy: (y - 7) + '-' + pad((y - 6) % 100), tc: '8', ty: academicYear(), table: true,
      feeKind: 'paid', fees: [{ k: 'tuition', label: '', amt: '24000' }, { k: 'exam', label: '', amt: '1500' }, { k: 'transport', label: '', amt: '9600' }],
      medium: 'en', mediumOther: '', afrom: y + '-04-01', ato: todayISO(), work: '', att: '', nocKind: 'event', event: '', org: '', efrom: '', eto: '', dues: true };
  }
  function merge(def, o, rules) {
    var out = def;
    if (!o || typeof o !== 'object') return out;
    Object.keys(def).forEach(function (k) {
      var v = o[k], d = def[k];
      if (v === undefined || v === null) return;
      if (typeof d === 'boolean') out[k] = !!v;
      else if (typeof d === 'number') { var n = Number(v); if (isFinite(n)) out[k] = n; }
      else if (typeof d === 'string') out[k] = str(v, k === 'logo' ? 400000 : 200);
      else if (Array.isArray(d) && Array.isArray(v)) out[k] = v;
    });
    if (rules) rules(out);
    return out;
  }
  var school = merge(defSchool(), store.get('school', null), function (s) {
    if (['school', 'college'].indexOf(s.kind) < 0) s.kind = 'school';
    if (['principal', 'headmaster', 'headmistress', 'registrar', 'other'].indexOf(s.desig) < 0) s.desig = 'principal';
    if (!/^data:image\//.test(s.logo)) s.logo = '';
  });
  var doc = merge(defDoc(), store.get('doc', null), function (d) {
    if (TYPES.indexOf(d.type) < 0) d.type = 'bonafide';
    if (LCODES.indexOf(d.ll) < 0) d.ll = 'en';
    if (['classic', 'plain', 'pre'].indexOf(d.layout) < 0) d.layout = 'classic';
    if (['a4', 'a5'].indexOf(d.paper) < 0) d.paper = 'a4';
    d.topmm = Math.min(120, Math.max(10, Math.round(d.topmm) || 45));
    if (!parseISO(d.date)) d.date = todayISO();
  });
  var st = merge(defStudent(), store.get('st', null), cleanStudent);
  function cleanStudent(s) {
    if (['m', 'f', 'o'].indexOf(s.gender) < 0) s.gender = 'f';
    if (['cur', 'past'].indexOf(s.status) < 0) s.status = 'cur';
    if (s.dob && !parseISO(s.dob)) s.dob = '';
  }
  var x = merge(defX(), store.get('x', null), function (o) {
    if (PURPOSES.indexOf(o.purpose) < 0) o.purpose = 'bank';
    if (['good', 'vgood', 'excellent'].indexOf(o.rating) < 0) o.rating = 'good';
    if (['paid', 'struct'].indexOf(o.feeKind) < 0) o.feeKind = 'paid';
    if (LCODES.indexOf(o.medium) < 0 && o.medium !== 'other') o.medium = 'en';
    if (['event', 'tc'].indexOf(o.nocKind) < 0) o.nocKind = 'event';
    o.fees = (Array.isArray(o.fees) ? o.fees : []).slice(0, MAX_FEES).filter(function (f) { return f && typeof f === 'object'; })
      .map(function (f) { return { k: FEE_KEYS.indexOf(f.k) >= 0 ? f.k : 'other', label: str(f.label, 60), amt: str(f.amt, 12) }; });
    if (!o.fees.length) o.fees = [{ k: 'tuition', label: '', amt: '' }];
  });
  var reg = (function () { var r = store.get('reg', []); return (Array.isArray(r) ? r : []).filter(function (e) { return e && typeof e === 'object' && e.ref; }).slice(0, MAX_REG); })();
  var csvText = str(store.get('csv', ''), 200000);
  function save() { store.set('school', school); store.set('doc', doc); store.set('st', st); store.set('x', x); }

  /* ---------------- wording engine ---------------- */
  /* <<current|past>> and [[boy|girl|not stated]]: split on the "|" that is not inside a nested [[ ]] */
  function splitTop(s) {
    var parts = [], depth = 0, cur = '';
    for (var i = 0; i < s.length; i++) {
      if (s.substr(i, 2) === '[[') { depth++; cur += '[['; i++; continue; }
      if (s.substr(i, 2) === ']]') { depth--; cur += ']]'; i++; continue; }
      if (s[i] === '|' && depth === 0) { parts.push(cur); cur = ''; continue; }
      cur += s[i];
    }
    parts.push(cur);
    return parts;
  }
  function choose(tpl, g, cur) {
    var out = '', i = 0;
    while (i < tpl.length) {
      var a = tpl.indexOf('<<', i);
      if (a < 0) { out += tpl.slice(i); break; }
      var b = tpl.indexOf('>>', a + 2);
      if (b < 0) { out += tpl.slice(i); break; }
      var p = splitTop(tpl.slice(a + 2, b));
      out += tpl.slice(i, a) + (cur ? p[0] : (p[1] !== undefined ? p[1] : p[0]));
      i = b + 2;
    }
    var gi = g === 'm' ? 0 : g === 'f' ? 1 : 2;
    return out.replace(/\[\[([^\]]*)\]\]/g, function (m, inner) { var q = inner.split('|'); return q[Math.min(gi, q.length - 1)]; });
  }
  function expand(tpl, snip) {
    for (var n = 0; n < 4; n++) {
      var next = tpl.replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(snip, k) ? snip[k] : m; });
      if (next === tpl) break;
      tpl = next;
    }
    return tpl;
  }
  function tidy(s) {
    return s.replace(/\s+/g, ' ').replace(/\s+([,.;:!?।॥۔،)])/g, '$1').replace(/\(\s+/g, '(').replace(/([,،])\1+/g, '$1').trim();
  }
  /* final step: user values go in; text is escaped for HTML; values are marked (bold) and isolated for right-to-left */
  function fillOut(tpl, vals) {
    var text = '', html = '', re = /\{(\w+)\}/g, last = 0, m;
    tpl = tidy(tpl);
    while ((m = re.exec(tpl))) {
      var before = tpl.slice(last, m.index);
      text += before; html += esc(before);
      if (Object.prototype.hasOwnProperty.call(vals, m[1])) {
        var v = vals[m[1]];
        var blank = v === BLANK;
        text += v;
        var nb = !blank && !/\s/.test(v) && v.length <= 24;     // keep "2019-20", "8-B", "15/08/2013" on one line
        html += '<bdi class="v' + (blank ? ' bl' : '') + (nb ? ' nb' : '') + '" data-k="' + m[1] + '">' + esc(v) + '</bdi>';
      } else { text += m[0]; html += esc(m[0]); }
      last = re.lastIndex;
    }
    text += tpl.slice(last); html += esc(tpl.slice(last));
    return { text: text, html: html };
  }

  /* dates in the certificate language, always Western digits */
  function dFig(iso) { var d = parseISO(iso); return d ? pad(d.d) + '/' + pad(d.m) + '/' + d.y : ''; }
  function dLong(iso, L) { var d = parseISO(iso); return d ? d.d + ' ' + C[L].months[d.m - 1] + ' ' + d.y : ''; }
  function dWords(iso, L) { var d = parseISO(iso); return d ? W.day(d.d, L) + ' ' + C[L].months[d.m - 1] + ' ' + W.year(d.y, L) : ''; }
  var TITLE_RE = /^(shri|shree|sri|smt|mr|mrs|ms|miss|dr|late|prof|श्रीमती|श्री|स्व|स्व\.|डॉ|শ্রীমতী|শ্রী|ਸ੍ਰੀਮਤੀ|ਸ਼੍ਰੀਮਤੀ|ਸ੍ਰੀ|ਸ਼੍ਰੀ|શ્રીમતી|શ્રી|ଶ୍ରୀମତୀ|ଶ୍ରୀ|திருமதி|திரு|శ్రీమతి|శ్రీ|ಶ್ರೀಮತಿ|ಶ್ರೀ|ശ്രീമതി|ശ്രീ|جناب|محترمہ|مسز|ڈاکٹر)(?=[\s.:]|$)/i;

  /* ---------------- build one certificate ---------------- */
  function sampleMode() { return { school: !clean(school.name), student: !clean(st.name) }; }

  /* data = { school, doc, st, x, sample:{school,student} } -> { lang, html, text, blank } */
  function buildCert(data) {
    var L = data.doc.ll, Lc = C[L], S = data.school, D = data.doc, P = data.st, X = data.x;
    var sm = data.sample || { school: false, student: false };
    var g = P.gender, cur = P.status !== 'past', kind = S.kind === 'college' ? 'college' : 'school';
    var hasBlank = false;
    function sv(v, sampleVal) { v = clean(v); return v || (sampleVal !== undefined ? sampleVal : ''); }
    /* school */
    var sch = {
      name: sm.school ? Lc.x_school : clean(S.name), addr: sm.school ? Lc.x_addr : clean(S.addr), board: sm.school ? Lc.x_board : clean(S.board),
      aff: sm.school ? '0000000' : clean(S.aff), udise: sm.school ? '00000000000' : clean(S.udise), phone: sm.school ? '00000 00000' : clean(S.phone),
      email: sm.school ? 'office@example.com' : clean(S.email), signer: sm.school ? Lc.x_signer : clean(S.signer), place: sm.school ? Lc.x_place : clean(S.place)
    };
    var desig = S.desig === 'other' ? (clean(S.desigOther) || Lc.d_principal) : Lc['d_' + S.desig];
    /* student */
    var ss = sm.student;
    var V = {
      name: sv(P.name, ss ? Lc.x_name : ''), father: sv(P.father, ss ? Lc.x_father : ''), mother: sv(P.mother, ss ? Lc.x_mother : ''),
      guardian: sv(P.guardian), addr: sv(P.addr, ss ? Lc.x_addr_st : ''),
      cls: sv(P.cls, ss ? '8' : ''), sec: sv(P.sec, ss ? 'B' : ''), adm: sv(P.adm, ss ? '1234' : ''), roll: sv(P.roll),
      dobIso: parseISO(P.dob) ? P.dob : (ss ? (Number(academicYear().slice(0, 4)) - 13) + '-08-15' : ''), year: sv(P.year, ss ? academicYear() : '')
    };
    var vals = {};
    function need(k, v) { if (v) { vals[k] = v; return true; } vals[k] = BLANK; hasBlank = true; return false; }
    need('name', V.name);
    if (V.father) vals.father = V.father;
    if (V.mother) vals.mother = V.mother;
    if (V.guardian) vals.guardian = V.guardian;
    if (V.addr) vals.addr = V.addr;
    function ord(c) { return /^\d{1,2}$/.test(c) ? c + Lc.c_ord : c; }
    need('cls', V.cls ? (V.sec ? V.cls + '-' + V.sec : ord(V.cls)) : '');
    need('year', V.year);
    if (V.adm) vals.adm = V.adm;
    if (V.roll) vals.roll = V.roll;
    if (V.dobIso) { vals.dob = dFig(V.dobIso); vals.dobw = dWords(V.dobIso, L); }

    /* the language's own pieces */
    var hon = D.hon !== false;
    function hf(v) { return hon && !TITLE_RE.test(v) ? Lc.hon_f : ''; }
    function hm(v) { return hon && !TITLE_RE.test(v) ? Lc.hon_m : ''; }
    var fPart = V.father ? hf(V.father) + '{father}' : '', mPart = V.mother ? hm(V.mother) + '{mother}' : '';
    var snip = {
      of_inst: Lc['i_' + kind + '_of'], in_inst: Lc['i_' + kind + '_in'], inst_n: Lc['i_' + kind + '_n'], inst_g: Lc['i_' + kind + '_g'],
      clsin: Lc['c_' + kind + '_in'].replace('{c}', '{cls}'), clsn: Lc['c_' + kind + '_n'].replace('{c}', '{cls}')
    };
    if (fPart || mPart) {
      snip.parents = fPart && mPart ? Lc.parents.replace('{f}', fPart).replace('{m}', mPart) : (fPart || mPart);
      snip.parents_l = fPart && mPart ? Lc.parents_l2.replace('{f}', fPart).replace('{m}', mPart) : (fPart ? Lc.parents_lf.replace('{f}', fPart) : Lc.parents_lm.replace('{m}', mPart));
      snip.who = V.addr ? Lc.w_pr : Lc.w_p;
    } else if (V.guardian) snip.who = V.addr ? Lc.w_gr : Lc.w_g;
    else snip.who = V.addr ? Lc.w_nr : Lc.w_n;

    var T = D.type;
    /* type-specific values */
    if (T === 'bonafide') {
      if (X.purpose === 'other') { if (clean(X.purposeOther)) vals.purpose = clean(X.purposeOther); }
      else snip.purpose = Lc['p_' + X.purpose];
    }
    if (T === 'character' || T === 'conduct') snip.rating = Lc['r_' + X.rating];
    var studyRows = null;
    if (T === 'study') {
      need('fc', ord(clean(X.fc))); need('fy', clean(X.fy)); need('tc', ord(clean(X.tc))); need('ty', clean(X.ty));
      ['fcls', 'tcls'].forEach(function (k) { snip[k] = Lc['c_' + kind + '_n'].replace('{c}', '{' + k.slice(0, 2) + '}'); });
      ['fclsin', 'tclsin'].forEach(function (k) { snip[k] = Lc['c_' + kind + '_in'].replace('{c}', '{' + k.slice(0, 2) + '}'); });
      if (X.table) studyRows = studyTable(X);
    }
    if (T === 'medium') {
      if (X.medium === 'other') need('medium', clean(X.mediumOther));
      else snip.medium = Lc['m_' + X.medium];
    }
    var attOk = true;
    if (T === 'attendance') {
      need('afrom', dLong(X.afrom, L)); need('ato', dLong(X.ato, L));
      var a = int(X.att), w = int(X.work);
      if (ss && a === null && w === null) { a = 185; w = 200; }
      need('att', a !== null ? String(a) : ''); need('work', w !== null && w > 0 ? String(w) : '');
      if (a !== null && w) { attOk = a <= w; vals.pct = pctStr(a, w); } else { vals.pct = BLANK; }
    }
    var nocEvent = T === 'noc' && X.nocKind === 'event';
    if (nocEvent) {
      need('event', clean(X.event) || (ss ? Lc.x_event : ''));
      var org = clean(X.org) || (ss ? Lc.x_org : ''), parts = [];
      if (org) { vals.org = org; parts.push(Lc.noc_org); }
      var ef = parseISO(X.efrom) ? X.efrom : '', et = parseISO(X.eto) ? X.eto : '';
      if (ef && et && et < ef) { var tmp = ef; ef = et; et = tmp; }
      if (ef && et && ef !== et) { vals.efrom = dLong(ef, L); vals.eto = dLong(et, L); parts.push(Lc.noc_from); }
      else if (ef || et) { vals.edate = dLong(ef || et, L); parts.push(Lc.noc_on); }
      snip.info = parts.length ? ' (' + parts.join(Lc.comma + ' ') + ')' : '';
    }
    var fee = null;
    if (T === 'fee') fee = feeCalc(X, L);

    /* sentences and blocks */
    function S1(key) { return fillOut(choose(expand(Lc['s_' + key], snip), g, cur), vals); }
    function para(keys, cls) {
      var parts = keys.filter(Boolean).map(S1);
      return { k: 'p', cls: cls, text: parts.map(function (p) { return p.text; }).join(' '), html: parts.map(function (p) { return p.html; }).join(' ') };
    }
    var idKey = V.adm && V.roll ? 'adm_roll' : V.adm ? 'adm' : V.roll ? 'roll' : null;
    var dobKey = V.dobIso ? 'dob' : null;
    var reqKey = 'request';
    var blocks = [];
    if (T === 'bonafide') {
      blocks.push(para(['bona', idKey, dobKey]));
      blocks.push(para([X.purpose === 'other' && !vals.purpose ? 'request' : 'purpose']));
    } else if (T === 'character') {
      blocks.push(para(['std', idKey])); blocks.push(para(['char1', 'char2'])); blocks.push(para(['wish']));
    } else if (T === 'conduct') {
      blocks.push(para(['std', idKey])); blocks.push(para(['cond1', 'cond2'])); blocks.push(para(['wish']));
    } else if (T === 'study') {
      blocks.push(para(['study']));
      if (studyRows) { blocks.push(para(['study_tbl'], 'ni')); blocks.push({ k: 'study', rows: studyRows }); }
      if (idKey || dobKey) blocks.push(para([idKey, dobKey]));
      blocks.push(para([reqKey]));
    } else if (T === 'dob') {
      blocks.push(para(['std']));
      if (!V.dobIso) { vals.dob = BLANK; vals.dobw = BLANK; hasBlank = true; }
      blocks.push(para([V.adm ? 'dob_reg_adm' : 'dob_reg']));
      blocks.push(para([reqKey]));
    } else if (T === 'fee') {
      blocks.push(para(['std', idKey]));
      blocks.push(para([X.feeKind === 'struct' ? 'fee_struct' : 'fee_paid'], 'ni'));
      blocks.push({ k: 'fee', fee: fee });
      blocks.push(para([reqKey]));
    } else if (T === 'medium') {
      blocks.push(para(['std', idKey])); blocks.push(para(['med'])); blocks.push(para([reqKey]));
    } else if (T === 'attendance') {
      blocks.push(para(['std', idKey])); blocks.push(para(['att'])); blocks.push(para([reqKey]));
    } else if (T === 'noc') {
      blocks.push(para(['std', idKey]));
      blocks.push(para([nocEvent ? 'noc_event' : 'noc_tc', X.dues ? 'noc_dues' : null]));
      blocks.push(para(['wish']));
    }
    if (blocks.some(function (b) { return b.text && b.text.indexOf(BLANK) >= 0; })) hasBlank = true;

    var title = T === 'fee' ? Lc[X.feeKind === 'struct' ? 't_fee_struct' : 't_fee_paid'] : Lc['t_' + T];
    var out = paper({ L: L, Lc: Lc, sch: sch, desig: desig, logo: sm.school ? '' : S.logo, D: D, title: title, blocks: blocks, ref: clean(D.ref), date: dFig(D.date) });
    out.blank = hasBlank; out.attOk = attOk; out.type = T; out.name = vals.name; out.cls = vals.cls;
    return out;
  }
  function pctStr(a, w) {
    var p = Math.round(a / w * 1000) / 10;
    return String(p % 1 === 0 ? p.toFixed(0) : p.toFixed(1));
  }
  function studyTable(X) {
    var f = int(X.fc), to = int(X.tc), m = /^(\d{4})/.exec(latinDigits(clean(X.fy)));
    if (f === null || to === null || !m || to < f || to - f > 14 || f < 0 || to > 20) return null;
    var y = Number(m[1]), rows = [];
    for (var i = 0; i <= to - f; i++) rows.push([String(f + i), (y + i) + '-' + pad((y + i + 1) % 100)]);
    return rows;
  }
  function feeCalc(X, L) {
    var rows = [], total = 0;
    X.fees.forEach(function (r) {
      var amt = int(r.amt);
      var label = clean(r.label) || C[L]['f_' + r.k];
      if (amt === null && !clean(r.label)) return;
      amt = amt || 0; total += amt;
      rows.push({ label: label, amt: amt });
    });
    return { rows: rows, total: total, words: C[L].words_rs.replace('{w}', W.say(total, L)) };
  }

  /* the paper itself */
  function paper(o) {
    var L = o.L, Lc = o.Lc, D = o.D, sch = o.sch, h = [], text = [];
    function lbl(k) { return esc(Lc['l_' + k]); }
    function bd(v) { return '<bdi>' + esc(v) + '</bdi>'; }
    var cls = 'cert ' + (D.paper === 'a5' ? 'a5' : 'a4') + ' lay-' + D.layout;
    h.push('<div class="' + cls + '" lang="' + L + '" dir="' + (isRtl(L) ? 'rtl' : 'ltr') + '" style="--top:' + (D.layout === 'pre' ? D.topmm : 0) + 'mm"><div class="in">');
    if (D.layout !== 'pre') {
      var meta1 = [], meta2 = [];
      if (sch.board) meta1.push(esc(Lc.board).replace('{board}', bd(sch.board)));
      if (sch.aff) meta1.push(lbl('aff') + ': ' + bd(sch.aff));
      if (sch.udise) meta1.push(lbl('udise') + ': ' + bd(sch.udise));
      if (sch.phone) meta2.push(lbl('ph') + ': <bdi dir="ltr">' + esc(sch.phone) + '</bdi>');
      if (sch.email) meta2.push(lbl('em') + ': <bdi dir="ltr">' + esc(sch.email) + '</bdi>');
      h.push('<div class="lh">' + (o.logo ? '<img alt="" src="' + esc(o.logo) + '">' : '') + '<div class="lh-t">' +
        '<div class="lh-name">' + (sch.name ? bd(sch.name) : '&#160;') + '</div>' +
        (sch.addr ? '<div class="lh-addr">' + bd(sch.addr) + '</div>' : '') +
        (meta1.length ? '<div class="lh-meta">' + meta1.join(' · ') + '</div>' : '') +
        (meta2.length ? '<div class="lh-meta">' + meta2.join(' · ') + '</div>' : '') + '</div>' +
        (o.logo ? '<div style="width:' + (D.paper === 'a5' ? 15 : 22) + 'mm;flex:0 0 auto"></div>' : '') + '</div>');
      text.push(sch.name, sch.addr);
      text.push(meta1.concat(meta2).map(function (s) { return s.replace(/<[^>]+>/g, ''); }).join(' · ').replace(/&amp;/g, '&'));
      text.push('');
    }
    h.push('<div class="meta"><div>' + lbl('ref') + ': ' + (o.ref ? '<bdi class="ref">' + esc(o.ref) + '</bdi>' : BLANK) + '</div><div>' + lbl('date') + ': <bdi dir="ltr">' + esc(o.date || BLANK) + '</bdi></div></div>');
    text.push(Lc.l_ref + ': ' + (o.ref || BLANK) + '    ' + Lc.l_date + ': ' + (o.date || BLANK), '');
    /* title row: [space as wide as the photo] [title + heading, centred] [photo box] keeps the title centred on the page */
    h.push('<div class="ttl' + (D.photo ? ' has-photo' : '') + '">' + (D.photo ? '<div class="ph-sp"></div>' : '') +
      '<div class="tt"><h1>' + esc(o.title) + '</h1>' + (D.twimc ? '<div class="twimc">' + esc(Lc.twimc) + '</div>' : '') + '</div>' +
      (D.photo ? '<div class="photo">' + lbl('photo') + '</div>' : '') + '</div>');
    text.push(o.title.toUpperCase());
    if (D.twimc) text.push(Lc.twimc);
    text.push('');
    h.push('<div class="body">');
    o.blocks.forEach(function (b) {
      if (b.k === 'p') { if (!b.text) return; h.push('<p' + (b.cls ? ' class="' + b.cls + '"' : '') + '>' + b.html + '</p>'); text.push(b.text, ''); }
      else if (b.k === 'study') {
        h.push('<table><thead><tr><th class="c">' + lbl('sno') + '</th><th>' + lbl('cls') + '</th><th>' + lbl('year') + '</th></tr></thead><tbody>' +
          b.rows.map(function (r, i) { return '<tr><td class="c">' + (i + 1) + '</td><td>' + bd(r[0]) + '</td><td><bdi dir="ltr">' + esc(r[1]) + '</bdi></td></tr>'; }).join('') + '</tbody></table>');
        b.rows.forEach(function (r, i) { text.push((i + 1) + '. ' + Lc.l_cls + ' ' + r[0] + ' - ' + r[1]); });
        text.push('');
      } else if (b.k === 'fee') {
        var f = b.fee;
        h.push('<table class="fee"><thead><tr><th class="c">' + lbl('sno') + '</th><th>' + lbl('head') + '</th><th class="n">' + lbl('amt') + '</th></tr></thead><tbody>' +
          f.rows.map(function (r, i) { return '<tr><td class="c">' + (i + 1) + '</td><td>' + bd(r.label) + '</td><td class="n"><bdi dir="ltr">' + money(r.amt) + '</bdi></td></tr>'; }).join('') +
          '<tr class="tot"><td></td><td>' + lbl('total') + '</td><td class="n"><bdi dir="ltr" class="fee-total">₹ ' + money(f.total) + '</bdi></td></tr></tbody></table>' +
          '<div class="wds">' + lbl('words') + ': <b class="fee-words">' + esc(f.words) + '</b></div>');
        f.rows.forEach(function (r, i) { text.push((i + 1) + '. ' + r.label + ': ₹ ' + money(r.amt)); });
        text.push(Lc.l_total + ': ₹ ' + money(f.total), Lc.l_words + ': ' + f.words, '');
      }
    });
    h.push('</div>');
    h.push('<div class="ft"><div class="pl">' + lbl('place') + ': ' + (sch.place ? bd(sch.place) : BLANK) + '<br>' + lbl('date') + ': <bdi dir="ltr">' + esc(o.date || BLANK) + '</bdi></div>' +
      '<div class="seal">' + lbl('seal') + '</div>' +
      '<div class="sg"><div class="ln"></div>' + (sch.signer ? '<div class="sn">' + bd(sch.signer) + '</div>' : '') + '<div class="sd">' + esc(o.desig) + '</div>' +
      (sch.name ? '<div class="ss">' + bd(sch.name) + '</div>' : '') + '</div></div>');
    h.push('</div></div>');
    text.push(Lc.l_place + ': ' + (sch.place || BLANK), Lc.l_date + ': ' + (o.date || BLANK), '', '', sch.signer, o.desig, sch.name);
    return { lang: L, html: h.join(''), text: text.filter(function (s, i, a) { return s !== undefined && s !== null && !(s === '' && a[i - 1] === ''); }).join('\n').replace(/\n{3,}/g, '\n\n').trim() };
  }

  /* ---------------- fitting the text on the page ---------------- */
  function fit(certEl) {
    var a5 = certEl.classList.contains('a5'), max = a5 ? 11 : 14, min = a5 ? 6.5 : 8, inner = certEl.firstElementChild, fs = max;
    var limit = a5 ? 9 : 11;
    for (fs = max; fs >= min; fs -= 0.25) {
      certEl.style.setProperty('--fs', fs + 'pt');
      if (inner.scrollHeight <= inner.clientHeight + 1) break;
    }
    var over = fs < min;
    if (over) { fs = min; certEl.style.setProperty('--fs', fs + 'pt'); }
    return { fs: fs, shrunk: fs < limit - 0.01, over: over };
  }

  /* ---------------- preview ---------------- */
  var current = null, lastFit = null;
  function curData() { return { school: school, doc: doc, st: st, x: x, sample: sampleMode() }; }
  function scaleInto(wrap, sheet, certPxW, certPxH) {
    var w = wrap.clientWidth || 300, s = w / certPxW;
    sheet.style.transform = 'scale(' + s + ')';
    wrap.style.height = Math.ceil(certPxH * s) + 'px';
  }
  function renderPreview() {
    current = buildCert(curData());
    var sheet = $('#pvSheet'), wrap = $('#pvWrap');
    sheet.innerHTML = current.html;
    var c = sheet.firstElementChild;
    lastFit = fit(c);
    scaleInto(wrap, sheet, 210 * MM, (doc.paper === 'a5' ? 148.5 : 297) * MM);
    var sm = sampleMode();
    wrap.dataset.lang = current.lang; wrap.dataset.type = doc.type; wrap.dataset.sample = (sm.student || sm.school) ? '1' : '0';
    $('#sampleBanner').hidden = !(sm.student || sm.school);
    $('#blankNote').hidden = !current.blank;
    $('#fitNote').hidden = !lastFit.shrunk || lastFit.over;
    $('#overNote').hidden = !lastFit.over;
    renderSide();
  }
  var rq = 0;
  function schedule() { if (rq) return; rq = requestAnimationFrame(function () { rq = 0; renderPreview(); }); }

  /* bits of the form that depend on values */
  function renderSide() {
    var L = doc.ll;
    var f = feeCalc(x, L);
    $('#feeSum').textContent = t('fee_total', { amt: '₹ ' + money(f.total) });
    var a = int(x.att), w = int(x.work), out = $('#attOut');
    if (a !== null && w) {
      out.textContent = a > w ? t('att_warn') : t('att_pct', { pct: pctStr(a, w) });
      out.className = 'full mt0 ' + (a > w ? 'ok-no' : 'muted');
      out.style.color = a > w ? 'var(--danger)' : '';
    } else { out.textContent = ''; }
    $('#tableNote').hidden = !(x.table && !studyTable(x));
  }

  /* ---------------- form ---------------- */
  var ROOTS = { school: function () { return school; }, doc: function () { return doc; }, st: function () { return st; }, x: function () { return x; } };
  function bindGet(path) { var p = path.split('.'); return ROOTS[p[0]]()[p[1]]; }
  function bindSet(path, v) { var p = path.split('.'); ROOTS[p[0]]()[p[1]] = v; }
  function fillForm() {
    $$('[data-b]').forEach(function (inp) {
      var v = bindGet(inp.dataset.b);
      if (inp.type === 'checkbox') inp.checked = !!v; else inp.value = v == null ? '' : v;
    });
    renderLogo(); renderFees(); syncVisibility(); placeholders();
  }
  function placeholders() {
    var Lc = C[doc.ll];
    var ph = { st_name: Lc.x_name, st_father: Lc.x_father, st_mother: Lc.x_mother, st_guardian: Lc.x_guardian, st_cls: '8', st_sec: 'B', st_adm: '1234', st_roll: '27',
      st_year: academicYear(), st_addr: Lc.x_addr_st, sc_name: Lc.x_school, sc_addr: Lc.x_addr, sc_board: Lc.x_board, sc_place: Lc.x_place, sc_signer: Lc.x_signer,
      sc_aff: '0000000', sc_udise: '00000000000', sc_phone: '00000 00000', sc_email: 'office@example.com', x_event: Lc.x_event, x_org: Lc.x_org,
      x_work: '200', x_att: '185', x_fc: '1', x_tc: '8', x_fy: '2019-20', x_ty: academicYear(), d_ref: 'BC/' + academicYear() + '/001' };
    Object.keys(ph).forEach(function (id) { var e = $('#' + id); if (e) e.placeholder = ph[id]; });
  }
  function syncVisibility() {
    $$('[data-show]').forEach(function (n) { n.hidden = n.dataset.show.split(' ').indexOf(doc.type) < 0; });
    var cond = { purpose: x.purpose === 'other', medium: x.medium === 'other', event: x.nocKind === 'event', desig: school.desig === 'other', pre: doc.layout === 'pre' };
    $$('[data-show-if]').forEach(function (n) { n.hidden = !cond[n.dataset.showIf]; });
  }
  function renderPickers() {
    var ls = $('#certLang'), keep = doc.ll;
    ls.innerHTML = '';
    EDU.LANGS.forEach(function (l) { if (C[l.code]) ls.appendChild(el('option', { value: l.code, text: l.native + (l.code !== 'en' ? ' (' + l.name + ')' : '') })); });
    ls.value = keep;
    var ms = $('#x_medium');
    ms.innerHTML = '';
    EDU.LANGS.forEach(function (l) { ms.appendChild(el('option', { value: l.code, text: C[EDU.lang] ? C[EDU.lang]['m_' + l.code] : l.native })); });
    ms.appendChild(el('option', { value: 'other', text: t('me_other') }));
    ms.value = x.medium;
  }
  function renderLogo() {
    var img = $('#logoImg');
    img.hidden = !school.logo; $('#logoRemove').hidden = !school.logo;
    if (school.logo) img.src = school.logo; else img.removeAttribute('src');
  }
  function renderFees() {
    var box = $('#feeRows'), L = doc.ll;
    box.innerHTML = '';
    x.fees.forEach(function (r, i) {
      var name = el('input', { type: 'text', class: 'no-i18n fee-name', maxlength: 60, autocomplete: 'off', 'aria-label': t('fee_head') });
      name.value = r.label; name.placeholder = C[L]['f_' + r.k];
      name.addEventListener('input', function () { r.label = name.value.slice(0, 60); save(); schedule(); });
      var amt = el('input', { type: 'text', inputmode: 'numeric', class: 'no-i18n fee-amt', maxlength: 9, autocomplete: 'off', 'aria-label': t('fee_amt'), placeholder: '0' });
      amt.value = r.amt;
      amt.addEventListener('input', function () { r.amt = amt.value.slice(0, 12); save(); schedule(); });
      var del = el('button', { type: 'button', class: 'btn btn-ghost fee-del', 'aria-label': t('del_fee'), title: t('del_fee'), text: '✕' });
      del.disabled = x.fees.length <= 1;
      del.addEventListener('click', function () { x.fees.splice(i, 1); save(); renderFees(); schedule(); });
      box.appendChild(el('div', { class: 'fee-row' }, name, amt, del));
    });
    $('#addFee').disabled = x.fees.length >= MAX_FEES;
  }

  $('#app').addEventListener('input', onField);
  $('#app').addEventListener('change', onField);
  function onField(e) {
    var inp = e.target;
    if (!inp.dataset || !inp.dataset.b) return;
    var path = inp.dataset.b, v;
    if (inp.type === 'checkbox') v = inp.checked;
    else if (path === 'doc.topmm') { v = Math.min(120, Math.max(10, Math.round(Number(inp.value)) || 45)); if (e.type === 'change') inp.value = v; }
    else v = inp.value;
    bindSet(path, v);
    save();
    if (path === 'doc.ll') { placeholders(); renderFees(); renderBatch(); }
    if (path === 'doc.type' || path === 'doc.layout' || /purpose|medium|nocKind|desig$/.test(path)) syncVisibility();
    if (path === 'doc.type' || path === 'doc.paper' || path === 'doc.layout' || path === 'doc.ll') renderBatch();
    schedule();
  }
  $('#addFee').addEventListener('click', function () {
    if (x.fees.length >= MAX_FEES) return;
    var used = x.fees.map(function (f) { return f.k; }), k = FEE_KEYS.filter(function (q) { return used.indexOf(q) < 0; })[0] || 'other';
    x.fees.push({ k: k, label: '', amt: '' }); save(); renderFees(); schedule();
    var rows = $$('#feeRows .fee-amt'); rows[rows.length - 1].focus();
  });
  $('#clearStudent').addEventListener('click', function () {
    var keep = { year: st.year, status: st.status };
    st = defStudent(); st.year = keep.year || st.year; st.status = keep.status;
    save(); fillForm(); schedule(); $('#st_name').focus();
  });
  $('#logoFile').addEventListener('change', function () {
    var file = this.files && this.files[0];
    this.value = '';
    if (!file) return;
    if (!/^image\//.test(file.type)) { EDU.toast(t('msg_logo_bad')); return; }
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var m = 260, s = Math.min(1, m / Math.max(img.naturalWidth, img.naturalHeight));
      var cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * s)); cv.height = Math.max(1, Math.round(img.naturalHeight * s));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      try { school.logo = cv.toDataURL('image/png'); } catch (e) { school.logo = ''; EDU.toast(t('msg_logo_bad')); }
      save(); renderLogo(); schedule();
    };
    img.onerror = function () { URL.revokeObjectURL(url); EDU.toast(t('msg_logo_bad')); };
    img.src = url;
  });
  $('#logoRemove').addEventListener('click', function () { school.logo = ''; save(); renderLogo(); schedule(); });
  $('#resetAll').addEventListener('click', function () {
    if (!confirm(t('confirm_reset'))) return;
    school = defSchool(); doc = defDoc(); st = defStudent(); x = defX(); csvText = '';
    save(); store.set('csv', ''); $('#csvText').value = '';
    renderPickers(); fillForm(); renderBatch(); schedule();
  });

  /* ---------------- print, PNG, copy ---------------- */
  var printMode = null;   // null | 'single' | 'batch'
  function sheetsFor(certs) {
    var root = $('#printRoot'), per = doc.paper === 'a5' ? 2 : 1, html = [];
    for (var i = 0; i < certs.length; i += per) html.push('<div class="sheet">' + certs.slice(i, i + per).join('') + '</div>');
    root.innerHTML = html.join('');
    var shrunk = 0, over = 0;
    $$('.cert', root).forEach(function (c) { var f = fit(c); if (f.shrunk) shrunk++; if (f.over) over++; });
    return { sheets: $$('.sheet', root).length, certs: $$('.cert', root).length, shrunk: shrunk, over: over };
  }
  function fillSingle() {
    var c = buildCert(curData());
    return sheetsFor(doc.paper === 'a5' ? [c.html, c.html] : [c.html]);
  }
  function addToReg(entries) {
    entries.forEach(function (e) { reg.unshift(e); });
    reg = reg.slice(0, MAX_REG);
    store.set('reg', reg);
    renderReg();
  }
  function issueSingle() {
    var sm = sampleMode();
    if (sm.student || sm.school) return false;
    addToReg([{ ref: clean(doc.ref) || '-', date: doc.date, type: doc.type, name: clean(st.name), cls: clean(st.cls) + (clean(st.sec) ? '-' + clean(st.sec) : ''), ll: doc.ll }]);
    doc.ref = incNo(doc.ref); save(); $('#d_ref').value = doc.ref;
    EDU.toast(t('msg_issued'));
    return true;
  }
  /* A print job prepared by a button stays until the print dialog closes: on phones window.print() does not wait,
     so "beforeprint" can come after it returns and must not replace a batch with the single certificate.
     Ctrl+P on its own (nothing prepared) prints the certificate on screen. */
  var prepared = 0;
  function startPrint(mode) { printMode = mode; prepared = Date.now(); try { window.print(); } finally { printMode = null; } }
  $('#printBtn').addEventListener('click', function () {
    fillSingle();
    startPrint('single');
    issueSingle();
    schedule();
  });
  window.addEventListener('beforeprint', function () { if (!printMode && (!prepared || Date.now() - prepared > 120000)) fillSingle(); });
  window.addEventListener('afterprint', function () { prepared = 0; });

  $('#copyBtn').addEventListener('click', function () { EDU.copy(current.text); });

  function cssText() { return $('#certCss').textContent.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function certToBlob(certEl) {
    return new Promise(function (resolve, reject) {
      var w = Math.round(certEl.offsetWidth), h = Math.round(certEl.offsetHeight), k = 2;
      var node = certEl.cloneNode(true);
      var xhtml = new XMLSerializer().serializeToString(node);
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + (w * k) + '" height="' + (h * k) + '" viewBox="0 0 ' + w + ' ' + h + '">' +
        '<foreignObject x="0" y="0" width="' + w + '" height="' + h + '"><div xmlns="http://www.w3.org/1999/xhtml" style="width:' + w + 'px;height:' + h + 'px;background:#fff">' +
        '<style>' + cssText() + '</style>' + xhtml + '</div></foreignObject></svg>';
      var img = new Image();
      img.onload = function () {
        try {
          var cv = document.createElement('canvas');
          cv.width = w * k; cv.height = h * k;
          var g = cv.getContext('2d');
          g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
          g.drawImage(img, 0, 0, cv.width, cv.height);
          cv.toBlob(function (b) { if (b) resolve(b); else reject(new Error('png')); }, 'image/png');
        } catch (e) { reject(e); }
      };
      img.onerror = function () { reject(new Error('svg')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  function fileName(ext) {
    var n = clean(st.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return doc.type + '-certificate' + (n ? '-' + n : '') + '.' + ext;
  }
  $('#pngBtn').addEventListener('click', function () {
    var c = $('#pvSheet .cert');
    if (!c) return;
    certToBlob(c).then(function (b) { EDU.download(fileName('png'), b); }).catch(function () { EDU.toast(t('msg_png_fail')); });
  });

  /* ---------------- batch from a class list (CSV) ---------------- */
  var COLS = ['name', 'gender', 'father', 'mother', 'guardian', 'class', 'section', 'admission_no', 'roll_no', 'date_of_birth', 'academic_year', 'address', 'status'];
  var COL_KEY = { name: 'name', gender: 'gender', father: 'father', mother: 'mother', guardian: 'guardian', 'class': 'cls', section: 'sec',
    admission_no: 'adm', roll_no: 'roll', date_of_birth: 'dob', academic_year: 'year', address: 'addr', status: 'status' };
  var ALIAS = {
    name: ['name', 'studentname', 'student', 'nameofstudent', 'fullname'], gender: ['gender', 'sex', 'boygirl'],
    father: ['father', 'fathername', 'fathersname', 'nameoffather'], mother: ['mother', 'mothername', 'mothersname', 'nameofmother'],
    guardian: ['guardian', 'guardianname', 'guardiansname'], 'class': ['class', 'std', 'standard', 'grade', 'course', 'classname'],
    section: ['section', 'sec', 'div', 'division'], admission_no: ['admissionno', 'admno', 'admissionnumber', 'admission', 'grno', 'srno', 'scholarno', 'regno', 'registrationno'],
    roll_no: ['rollno', 'roll', 'rollnumber'], date_of_birth: ['dateofbirth', 'dob', 'birthdate', 'dateofbirthddmmyyyy'],
    academic_year: ['academicyear', 'year', 'session'], address: ['address', 'addr', 'residence'], status: ['status', 'current', 'studentstatus']
  };
  var FORM_LABEL = { name: 'f_name', gender: 'f_gender', father: 'f_father', mother: 'f_mother', guardian: 'f_guardian', 'class': 'f_cls', section: 'f_sec',
    admission_no: 'f_adm', roll_no: 'f_roll', date_of_birth: 'f_dob', academic_year: 'f_year', address: 'f_addr', status: 'f_status' };
  function norm(s) { return String(s || '').toLowerCase().replace(/[\s_.\-/()'’:]+/g, ''); }
  function headerMap(row) {
    var map = {}, found = 0;
    row.forEach(function (cell, i) {
      var n = norm(cell);
      if (!n) return;
      COLS.forEach(function (c) {
        if (map[c] !== undefined) return;
        if (ALIAS[c].indexOf(n) >= 0 || norm(t(FORM_LABEL[c])) === n) { map[c] = i; found++; }
      });
    });
    return found >= 1 && map.name !== undefined ? map : null;
  }
  var G_WORDS = { m: ['m', 'male', 'boy', 'b', 'son', 's', 'man', 'लड़का', 'लडका', 'पुरुष', 'छात्र', 'पुत्र', 'मुलगा'], f: ['f', 'female', 'girl', 'g', 'daughter', 'd', 'woman', 'लड़की', 'लडकी', 'महिला', 'छात्रा', 'पुत्री', 'मुलगी'], o: ['o', 'other', 'x', 'na', 'notstated', 'prefernottosay', 'they'] };
  function parseGender(v) {
    var n = norm(v);
    if (!n) return null;
    var keys = ['m', 'f', 'o'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (G_WORDS[k].indexOf(n) >= 0 || norm(t('g_' + k)) === n) return k;
      if (C[doc.ll] && LCODES.some(function (L) { return norm((window.APP_STRINGS[L] || {})['g_' + k]) === n; })) return k;
    }
    return null;
  }
  function parseDob(v) {
    var s = latinDigits(clean(v)), m;
    if (!s) return '';
    if ((m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(s))) s = m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
    else if ((m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/.exec(s))) s = m[3] + '-' + pad(m[2]) + '-' + pad(m[1]);
    else return null;
    return parseISO(s) ? s : null;
  }
  function parseStatus(v) {
    var n = norm(v);
    if (!n || ['cur', 'current', 'studying', 'present', 'yes', 'y', '1', 'c', norm(t('st_cur'))].indexOf(n) >= 0) return 'cur';
    if (['past', 'left', 'old', 'former', 'passedout', 'alumni', 'ex', 'no', 'n', '0', 'p', norm(t('st_past'))].indexOf(n) >= 0) return 'past';
    return null;
  }
  var batch = { students: [], errors: [], total: 0 };
  function parseBatch(text) {
    var res = { students: [], errors: [], total: 0, cut: 0 };
    var rows = EDU.csv.parse(text || '');
    if (!rows.length) return res;
    var map = headerMap(rows[0]), start = 1;
    if (!map) { map = {}; COLS.forEach(function (c, i) { map[c] = i; }); start = 0; if (norm(rows[0][0]) === 'name') start = 1; }
    var body = rows.slice(start);
    if (body.length > MAX_ROWS) { res.cut = body.length - MAX_ROWS; body = body.slice(0, MAX_ROWS); }
    body.forEach(function (r, i) {
      var rowNo = i + start + 1;
      function cell(c) { return map[c] !== undefined ? clean(r[map[c]]) : ''; }
      if (!r.some(function (v) { return clean(v); })) return;
      res.total++;
      var s = defStudent(), probs = [];
      s.name = cell('name').slice(0, 80);
      if (!s.name) probs.push(t('err_name', { r: rowNo }));
      var g = cell('gender');
      var gk = parseGender(g);
      if (!gk) probs.push(g ? t('err_gender', { r: rowNo, v: g }) : t('err_gender_empty', { r: rowNo }));
      else s.gender = gk;
      var dv = cell('date_of_birth'), dob = parseDob(dv);
      if (dob === null) probs.push(t('err_dob', { r: rowNo, v: dv }));
      else s.dob = dob;
      if (doc.type === 'dob' && !dob && dob !== null) probs.push(t('err_dob_need', { r: rowNo }));
      var sv = cell('status'), stt = parseStatus(sv);
      if (!stt) probs.push(t('err_status', { r: rowNo, v: sv })); else s.status = stt;
      s.father = cell('father').slice(0, 80); s.mother = cell('mother').slice(0, 80); s.guardian = cell('guardian').slice(0, 80);
      s.cls = cell('class').slice(0, 30); s.sec = cell('section').slice(0, 10); s.adm = cell('admission_no').slice(0, 30); s.roll = cell('roll_no').slice(0, 20);
      s.year = cell('academic_year').slice(0, 20) || st.year || academicYear(); s.addr = cell('address').slice(0, 160);
      if (!s.cls) probs.push(t('err_cls', { r: rowNo }));
      if (probs.length) res.errors = res.errors.concat(probs);
      else res.students.push(s);
    });
    return res;
  }
  function batchData(s, i) {
    var d = clone(doc); d.ref = i ? incNo(doc.ref, i) : doc.ref;
    return { school: school, doc: d, st: s, x: x, sample: { school: !clean(school.name), student: false } };
  }
  function renderBatch() {
    batch = parseBatch(csvText);
    var n = batch.students.length, sum = $('#batchSum'), errs = $('#batchErr');
    sum.dataset.count = String(n);
    sum.dataset.errors = String(batch.errors.length);
    if (!batch.total) sum.textContent = t('batch_none');
    else sum.textContent = t('batch_ready', { n: EDU.fmt(n) }) + (batch.errors.length ? ' ' + t('batch_bad', { n: EDU.fmt(batch.errors.length) }) : '');
    errs.innerHTML = '';
    var list = batch.errors.slice(0, 30);
    if (batch.cut) list.unshift(t('err_many', { n: EDU.fmt(MAX_ROWS) }));
    list.forEach(function (m) { errs.appendChild(el('li', { text: m })); });
    if (batch.errors.length > 30) errs.appendChild(el('li', { text: t('err_more', { n: EDU.fmt(batch.errors.length - 30) }) }));
    errs.hidden = !list.length;
    var pv = $('#batchPrev');
    pv.innerHTML = '';
    batch.students.slice(0, 3).forEach(function (s, i) {
      var c = buildCert(batchData(s, i));
      var sheet = el('div', { class: 'pv-sheet', html: c.html }), wrap = el('div', { class: 'pv-wrap', dir: 'ltr' }, sheet);
      pv.appendChild(wrap);
    });
    $('#batchPrevWrap').hidden = !n;
    requestAnimationFrame(function () {
      $$('#batchPrev .pv-wrap').forEach(function (w) {
        var sh = w.firstElementChild; fit(sh.firstElementChild);
        scaleInto(w, sh, 210 * MM, (doc.paper === 'a5' ? 148.5 : 297) * MM);
      });
    });
    $('#batchPrint').disabled = !n;
    $('#batchPrintLbl').textContent = t('btn_batch_print', { n: EDU.fmt(n) });
  }
  var bt = 0;
  $('#csvText').value = csvText;
  $('#csvText').addEventListener('input', function () {
    csvText = this.value.slice(0, 200000);
    clearTimeout(bt);
    bt = setTimeout(function () { store.set('csv', csvText); renderBatch(); }, 250);
  });
  $('#csvClear').addEventListener('click', function () { csvText = ''; $('#csvText').value = ''; store.set('csv', ''); renderBatch(); });
  $('#csvTpl').addEventListener('click', function () {
    var y = academicYear();
    EDU.download('bonafide-class-list-template.csv', EDU.csv.stringify([COLS,
      ['Asha Sample', 'F', 'Ramesh Sample', 'Sunita Sample', '', '8', 'B', '1234', '27', '15/08/2013', y, '12 Sample Colony, Sample Nagar', 'current'],
      ['Ravi Example', 'M', 'Suresh Example', 'Kavita Example', '', '8', 'B', '1235', '28', '01/01/2014', y, '', 'current'],
      ['Meera Test', 'F', '', '', 'Mohan Test', '10', 'A', '0987', '', '29/02/2012', '2024-25', '', 'past']]), 'text/csv');
  });
  $('#csvImport').addEventListener('click', function () {
    EDU.pickFile('.csv,.txt,text/csv,text/plain').then(function (f) {
      if (!f) return;
      if (f.size > 2 * 1024 * 1024) { EDU.toast(t('err_file')); return; }
      return EDU.readText(f).then(function (txt) {
        csvText = txt.slice(0, 200000); $('#csvText').value = csvText; store.set('csv', csvText); renderBatch();
      });
    }).catch(function () { EDU.toast(t('err_file')); });
  });
  $('#batchPrint').addEventListener('click', function () {
    if (!batch.students.length) return;
    var certs = batch.students.map(function (s, i) { return buildCert(batchData(s, i)).html; });
    var info = sheetsFor(certs);
    $('#printRoot').dataset.certs = String(info.certs);
    if (info.over) EDU.toast(t('batch_over', { n: EDU.fmt(info.over) }), 6000);
    startPrint('batch');
    if (!clean(school.name)) return;      // sample school: practice only, nothing is issued
    var n = batch.students.length, base = doc.ref;
    addToReg(batch.students.map(function (s, i) {
      return { ref: incNo(base, i), date: doc.date, type: doc.type, name: s.name, cls: s.cls + (s.sec ? '-' + s.sec : ''), ll: doc.ll };
    }).reverse());
    doc.ref = incNo(base, n); save(); $('#d_ref').value = doc.ref;
    renderBatch();
  });

  /* ---------------- register of issued certificates ---------------- */
  function renderReg() {
    $('#regCount').textContent = EDU.fmt(reg.length);
    var wrap = $('#regWrap');
    wrap.innerHTML = '';
    $('#regCsv').disabled = !reg.length; $('#regClear').disabled = !reg.length;
    if (!reg.length) { wrap.appendChild(el('p', { class: 'muted small mt0', text: t('reg_empty') })); return; }
    var tb = el('tbody');
    reg.slice(0, 200).forEach(function (r) {
      tb.appendChild(el('tr', {},
        el('td', { class: 'no-i18n', text: r.ref }), el('td', { class: 'no-i18n', text: dFig(r.date) }), el('td', { text: t('ty_' + r.type) }),
        el('td', { class: 'no-i18n', text: r.name }), el('td', { class: 'no-i18n', text: r.cls })));
    });
    wrap.appendChild(el('table', { class: 'table', id: 'regTable' },
      el('thead', {}, el('tr', {}, el('th', { text: t('r_ref') }), el('th', { text: t('r_date') }), el('th', { text: t('r_type') }), el('th', { text: t('r_name') }), el('th', { text: t('r_cls') }))), tb));
  }
  function csvSafe(v) { v = String(v == null ? '' : v); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
  $('#regCsv').addEventListener('click', function () {
    if (!reg.length) return;
    var rows = [[t('r_ref'), t('r_date'), t('r_type'), t('r_name'), t('r_cls')]].concat(reg.map(function (r) {
      return [csvSafe(r.ref), dFig(r.date), t('ty_' + r.type), csvSafe(r.name), csvSafe(r.cls)];
    }));
    EDU.download('issued-certificates-' + todayISO() + '.csv', EDU.csv.stringify(rows), 'text/csv');
  });
  $('#regClear').addEventListener('click', function () {
    if (!reg.length || !confirm(t('confirm_reg_clear'))) return;
    reg = []; store.set('reg', reg); renderReg();
  });

  /* ---------------- start ---------------- */
  window.addEventListener('resize', function () { schedule(); renderBatchScale(); });
  function renderBatchScale() {
    $$('#batchPrev .pv-wrap').forEach(function (w) { scaleInto(w, w.firstElementChild, 210 * MM, (doc.paper === 'a5' ? 148.5 : 297) * MM); });
  }
  EDU.onLang(function () { renderPickers(); fillForm(); renderReg(); renderBatch(); schedule(); });
  renderPickers(); fillForm(); renderReg(); renderBatch(); renderPreview();
  $('#schoolCard').addEventListener('toggle', schedule);

  /* for the interaction test and for checking the wording from the console */
  window.BCM = {
    types: TYPES, langs: LCODES,
    text: function () { return current.text; },
    get current() { return current; }, get doc() { return doc; }, get batch() { return batch; }, get reg() { return reg; },
    fit: function () { return lastFit; },
    /* any type x language x student, without touching the form */
    preview: function (over) {
      over = over || {};
      var d = clone(doc), s = clone(st), xx = clone(x), sc = clone(school);
      Object.keys(over.doc || {}).forEach(function (k) { d[k] = over.doc[k]; });
      Object.keys(over.st || {}).forEach(function (k) { s[k] = over.st[k]; });
      Object.keys(over.x || {}).forEach(function (k) { xx[k] = over.x[k]; });
      Object.keys(over.school || {}).forEach(function (k) { sc[k] = over.school[k]; });
      return buildCert({ school: sc, doc: d, st: s, x: xx, sample: { school: !clean(sc.name), student: !clean(s.name) } });
    },
    incNo: incNo, dWords: dWords, parseBatch: parseBatch
  };
})();
