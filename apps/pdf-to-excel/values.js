/* PDF to Excel, step 4: what the words in a cell mean.
   VALUES.kind(s)               'a' an amount (1,250.00), 'd' a date, 'n' another number, 't' text, '' nothing
   VALUES.style(texts)          { dot: '.' or ',' (the decimal sign of this PDF; '' = 1.234 or 1,234 is all there is), odd, first, sure }
   VALUES.order(texts)          { mdy: true | false | null, sure }   01/02/2027: which one is the month?
   VALUES.column(cells, how)    cells of one column (texts) -> { vals: [value], kind, side, sum, ... }
     value: { t: 'n', v, f: number format, s: as written } | { t: 'd', v: { y, m, d, h, i, s }, f, s } | { t: 's', s }
   Rules: never guess in silence. A code stays text (0 in front, + in front, more than 15 digits), "500.00 Dr" becomes a number and Dr
   stands in a column beside it, a formula from a PDF is only text. */
(function () {
  'use strict';

  /* digits of other scripts: Arabic, Urdu and the nine Indian blocks */
  function ascii(s) {
    return String(s).replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) & 15); })
      .replace(/[\u0966-\u096F\u09E6-\u09EF\u0A66-\u0A6F\u0AE6-\u0AEF\u0B66-\u0B6F\u0BE6-\u0BEF\u0C66-\u0C6F\u0CE6-\u0CEF\u0D66-\u0D6F]/g, function (c) { return String((c.charCodeAt(0) & 127) - 0x66); })
      .replace(/\u066B/g, '.').replace(/\u066C/g, ',').replace(/[\u00A0\u202F\u2009\u2007]/g, ' ').replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '');
  }

  /* ---------------------------------------------------------------- numbers */
  var CUR = '\\u20B9|\\u20A8|Rs\\.?|INR|\\u0930\\u0941\\.?|\\u0930\\u0942\\.?|US\\$|CA\\$|AU\\$|A\\$|C\\$|NZ\\$|HK\\$|S\\$|R\\$|\\$|\\u20AC|\\u00A3|\\u00A5|\\u09F3|\\u20A6|\\u20B1|\\u20AB|\\u20A9|\\u20BA|\\u20AA|\\u0E3F|USD|EUR|GBP|AED|SAR|QAR|OMR|KWD|BHD|CHF|CAD|AUD|NZD|SGD|MYR|RM|ZAR|KES|NGN|PKR|LKR|NPR|BDT|JPY|CNY|THB|IDR|Rp|PHP|VND|BRL|MXN|SEK|NOK|DKK|kr\\.?|PLN|z\\u0142|CZK|HUF|TRY|EGP';
  var PRE = new RegExp('^(' + CUR + ')(?=[\\s\\d.,+(\\-\\u2212])\\s*', 'i'), POST = new RegExp('(\\d[.,]?|\\))\\s*(' + CUR + ')$', 'i');
  var FORM = {
    '.': [/^\d{1,3}(,\d{3})+(\.\d+)?$/, /^\d{1,2}(,\d{2})+,\d{3}(\.\d+)?$/, /^\d{1,3}(['\u2019]\d{3})+(\.\d+)?$/, /^\d{1,3}( \d{3})+\.\d+$/, /^\d+(\.\d+)?$/, /^\.\d+$/],
    ',': [/^\d{1,3}(\.\d{3})+(,\d+)?$/, null, /^\d{1,3}(['\u2019]\d{3})+(,\d+)?$/, /^\d{1,3}( \d{3})+,\d+$/, /^\d+(,\d+)?$/, /^,\d+$/]
  };
  function core(s, dot) {
    for (var i = 0; i < 6; i++) if (FORM[dot][i] && FORM[dot][i].test(s)) {
      var p = s.split(dot), dec = p.length > 1 ? p[p.length - 1] : '', whole = (p.length > 1 ? p.slice(0, -1).join('') : s).replace(/[^\d]/g, '');
      return { whole: whole, dec: dec, group: i < 4 };
    }
    return null;
  }
  function number(text, dot) {
    var s = ascii(text).trim(), r = { t: 'n', cur: '', pct: false, side: '', neg: false, plus: false, br: false }, m;
    if (!/\d/.test(s) || s.length > 48) return null;
    if ((m = /^(.*\d.*?)\s*[(\[]?\s*\b(dr|cr)\b\.?\s*[)\]]?$/i.exec(s)) || (m = /^(.*\d)(dr|cr)\.?$/i.exec(s))) { r.side = m[2]; s = m[1].trim(); }
    else if ((m = /^[(\[]?\s*(dr|cr)\b\.?\s*[)\]]?\s*[:\-]?\s*(\D{0,4}\d.*)$/i.exec(s))) { r.side = m[1]; s = m[2].trim(); }
    for (var k = 0; k < 4; k++) {
      var was = s;
      if (!r.neg && (m = /^\(\s*(.*\d.*?)\s*\)$/.exec(s))) { r.neg = r.br = true; s = m[1]; }
      if (!r.cur && (m = PRE.exec(s))) { r.cur = m[1]; r.at = 0; s = s.slice(m[0].length); }
      if (!r.cur && (m = POST.exec(s))) { r.cur = m[2]; r.at = 1; s = s.slice(0, m.index + m[1].length).trim(); }
      if (!r.neg && !r.plus && /^[\-\u2212\u2013]\s*[^\-\u2212\u2013]/.test(s)) { r.neg = true; s = s.slice(1).trim(); }
      if (!r.neg && !r.plus && /^\+/.test(s)) { r.plus = true; s = s.slice(1).trim(); }
      if (!r.pct && /%$/.test(s)) { r.pct = true; s = s.slice(0, -1).trim(); }
      if (!r.neg && !r.plus && /\d[\-\u2212]$/.test(s)) { r.neg = true; s = s.slice(0, -1).trim(); }
      if (!r.neg && !r.plus && /\d\+$/.test(s)) { r.plus = true; s = s.slice(0, -1).trim(); }
      if (/\d\s*\/[\-=]$/.test(s)) { r.cur = r.cur || ''; r.slash = true; s = s.replace(/\s*\/[\-=]$/, ''); }
      if (s === was) break;
    }
    var c = core(s, dot); if (!c) return null;
    r.group = c.group; r.dec = c.dec.length; r.plain = !c.group && !c.dec; r.digits = (c.whole.replace(/^0+/, '') + c.dec).length; r.whole = c.whole;
    r.zero = r.plain && /^0\d/.test(c.whole); r.bare = r.plain && !r.cur && !r.pct && !r.side && !r.br && !r.slash && !r.neg;
    r.v = parseFloat((c.whole || '0') + (c.dec ? '.' + c.dec : '')) * (r.neg ? -1 : 1); if (r.pct) { r.v = parseFloat((r.v / 100).toPrecision(15)); }
    if (r.v === 0) r.v = 0;
    return isFinite(r.v) ? r : null;
  }
  function style(texts) {
    var d = 0, c = 0, odd = {}, first = {};
    texts.forEach(function (x) {
      var s = ascii(x).replace(/[^\d.,'\u2019 ]/g, '').trim(), k; if (!/\d/.test(s) || date(x)) return;
      if (/^\d{1,3}([,'\u2019 ]\d{2,3})+\.\d+$/.test(s) || /^\d{1,2}(,\d{2})+,\d{3}$/.test(s) || /^\d{1,3}(,\d{3}){2,}$/.test(s)) k = 'd';
      else if (/^\d{1,3}(['\u2019. ]\d{3})+,\d+$/.test(s) || /^\d{1,3}(\.\d{3}){2,}$/.test(s)) k = 'c';
      else if (/^\d+\.\d+$/.test(s)) k = /^[1-9]\d{0,2}\.\d{3}$/.test(s) ? '.' : 'd';
      else if (/^\d+,\d+$/.test(s)) k = /^[1-9]\d{0,2},\d{3}$/.test(s) ? ',' : 'c';
      if (k === 'd') d++; else if (k === 'c') c++; else if (k) { odd[k] = (odd[k] || 0) + 1; first[k] = first[k] || s; }
    });
    if (d || c) return { dot: d >= c ? '.' : ',', sure: Math.min(d, c) < 0.05 * (d + c) || Math.min(d, c) === 0 };
    return { dot: '', odd: (odd['.'] || 0) >= (odd[','] || 0) && odd['.'] ? '.' : odd[','] ? ',' : '', first: first, sure: false };
  }

  /* ---------------------------------------------------------------- dates */
  var MON = null;
  function months() {
    if (MON) return MON; MON = {};
    function put(k, m) { k = clean(k); if (k.length > 1 && MON[k] === undefined) MON[k] = m; }
    var en = 'January February March April May June July August September October November December'.split(' ');
    en.forEach(function (n, i) { put(n, i + 1); put(n.slice(0, 3), i + 1); }); put('Sept', 9);
    ['hi', 'mr', 'gu', 'bn', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur', 'de', 'fr', 'es', 'pt', 'it', 'nl', 'id'].forEach(function (l) {
      ['long', 'short'].forEach(function (w) { try { var f = new Intl.DateTimeFormat(l, { month: w, day: 'numeric', timeZone: 'UTC' }); for (var i = 0; i < 12; i++) { var p = f.formatToParts(new Date(Date.UTC(2026, i, 15))).filter(function (q) { return q.type === 'month'; })[0]; if (p && !/\d/.test(ascii(p.value))) put(p.value, i + 1); } } catch (e) { } });
    });
    return MON;
  }
  function clean(s) { return s.toLowerCase().replace(/[.\s\u093C]/g, ''); }
  function valid(y, m, d) { if (m < 1 || m > 12 || d < 1 || y < 1901 || y > 2199) return false; return d <= new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function full(y) { return y > 99 ? y : y < 50 ? 2000 + y : 1900 + y; }
  /* -> { y, m, d } or { y, a, b } when only the order decides, with the pattern it was written in */
  function date(text) {
    var s = ascii(text).trim().replace(/\s+/g, ' '), m, t = null, r = null;
    if (s.length < 6 || s.length > 34 || !/\d/.test(s)) return null;
    if ((m = /^(.*\d)(?:[ ,T]+|\s*\|\s*)(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap])?\.?(?:m\.?)?$/i.exec(s))) {
      var h = +m[2]; if (h > 23 || +m[3] > 59 || +(m[4] || 0) > 59 || (m[5] && (h > 12 || !h))) return null;
      if (m[5]) h = h % 12 + (/p/i.test(m[5]) ? 12 : 0); t = { h: h, i: +m[3], s: +(m[4] || 0), sec: !!m[4], ap: !!m[5] }; s = m[1].replace(/[,|]\s*$/, '').trim();
    }
    if ((m = /^(\d{4})([\/.\-])(\d{1,2})\2(\d{1,2})$/.exec(s))) { if (valid(+m[1], +m[3], +m[4])) r = { y: +m[1], m: +m[3], d: +m[4], f: 'yyyy' + m[2] + 'mm' + m[2] + 'dd' }; }
    else if ((m = /^(\d{1,2})([\/.\-])(\d{1,2})\2(\d{4}|\d{2})$/.exec(s)) && (m[4].length === 4 || (m[1].length === 2 && m[3].length === 2) || m[2] === '/')) {
      var y = full(+m[4]), a = +m[1], b = +m[3], one = valid(y, b, a), two = valid(y, a, b); if (!one && !two) return null;
      r = { y: y, a: a, b: b, sep: m[2], yy: m[4].length === 4 ? 'yyyy' : 'yy', dd: m[1].length > 1 || m[3].length > 1 && a > 9 ? 2 : 1, only: one && !two ? 'dmy' : two && !one ? 'mdy' : a === b ? 'same' : '' };
    } else if ((m = /^(\d{1,2})(?:st|nd|rd|th)?([ \-\/.,]*)([^\d\s\-\/,]{2,})([ \-\/.,'\u2019]*)(\d{4}|\d{2})$/i.exec(s))) {
      var k = months()[clean(m[3])]; if (k && (m[5].length === 4 || m[4] || m[2] === '') && valid(full(+m[5]), k, +m[1])) { var sep = /[\-\/]/.exec(m[2]); r = { y: full(+m[5]), m: k, d: +m[1], f: (m[1].length > 1 ? 'dd' : 'd') + (sep ? sep[0] : ' ') + (m[3].length > 4 ? 'mmmm' : 'mmm') + (sep ? sep[0] : ' ') + (m[5].length === 4 ? 'yyyy' : 'yy') }; }
    } else if ((m = /^([^\d\s,]{2,})[ .\-]*(\d{1,2})(?:st|nd|rd|th)?[ ,\-]+(\d{4})$/i.exec(s))) {
      var q = months()[clean(m[1])]; if (q && valid(+m[3], q, +m[2])) r = { y: +m[3], m: q, d: +m[2], f: (m[1].length > 4 ? 'mmmm' : 'mmm') + ' d, yyyy' };
    }
    if (r && t) r.t = t; return r;
  }
  function order(texts) {
    var dm = 0, md = 0, open = 0, first = '';
    texts.forEach(function (x) { var d = date(x); if (!d || !d.sep) return; if (d.only === 'dmy') dm++; else if (d.only === 'mdy') md++; else if (!d.only) { open++; first = first || ascii(x).trim(); } });
    return { mdy: dm > md ? false : md > dm ? true : null, sure: dm !== md && (dm === 0 || md === 0), open: open, first: first };
  }
  function dated(d, mdy) {
    var r = { y: d.y, m: d.m, d: d.d, h: 0, i: 0, s: 0 }, f = d.f;
    if (d.sep) { var us = d.only === 'mdy' ? true : d.only === 'dmy' ? false : !!mdy; r.m = us ? d.a : d.b; r.d = us ? d.b : d.a; var D = d.dd > 1 ? 'dd' : 'd', M = d.dd > 1 ? 'mm' : 'm'; f = (us ? M + d.sep + D : D + d.sep + M) + d.sep + d.yy; }
    if (d.t) { r.h = d.t.h; r.i = d.t.i; r.s = d.t.s; f += ' ' + (d.t.ap ? 'h' : 'hh') + ':mm' + (d.t.sec ? ':ss' : '') + (d.t.ap ? ' AM/PM' : ''); }
    return { v: r, f: f };
  }
  function serial(v) { return Math.round(Date.UTC(v.y, v.m - 1, v.d) - Date.UTC(1899, 11, 30)) / 864e5 + (v.h * 3600 + v.i * 60 + v.s) / 86400; }

  function kind(s) {
    s = String(s || '').trim(); if (!s) return '';
    if (date(s)) return 'd'; var a = number(s, '.') || number(s, ',');
    return a ? a.dec || a.group || a.cur || a.side || a.pct ? 'a' : 'n' : 't';
  }

  /* ---------------------------------------------------------------- one column */
  var NONE = /^(-+|\u2013|\u2014|\.|\*|n\/?a\.?|nil|ab|abs|absent|null|--?)$/i;
  function column(cells, how) {
    var dot = how.dot || '.', nums = [], plain = [], texts = 0, filled = 0, sided = 0, letters = 0;
    var P = cells.map(function (c) {
      var s = String(c || '').trim(); if (!s) return null; filled++;
      var d = date(s); if (d) return { d: d, s: s };
      var n = number(s, dot); if (n && !(n.plus && n.plain && !n.cur)) { nums.push(n); if (n.bare) plain.push(n); if (n.side) sided++; return { n: n, s: s }; }
      if (n) plain.push(n);                                                    /* +91 98765 ...: a code */
      if (/^[\d.,]+ ?[DC]$/.test(ascii(s)) && number(s.slice(0, -1), dot)) letters++;
      if (!NONE.test(s)) texts++; return { s: s, code: !!n };
    });
    /* 500.00 D / 500.00 C, in the whole column */
    if (letters > 1 && letters === filled) { P = P.map(function (p) { if (!p) return p; var n = number(p.s.slice(0, -1), dot); n.side = p.s.slice(-1); nums.push(n); sided++; return { n: n, s: p.s }; }); texts = 0; }
    /* codes: once one number of the column is a code, all plain ones are */
    var len = plain.length ? plain[0].whole.length : 0;
    var code = plain.some(function (n) { return n.zero && n.whole.length > 1 || n.digits > 15 || n.plus; }) || plain.length > 1 && len >= 10 && plain.every(function (n) { return n.whole.length === len; }) || plain.some(function (n) { return n.whole.length > 11; }) || how.code && plain.some(function (n) { return n.whole.length > 5; });
    var mixed = texts > 0 && plain.length && plain.length === nums.length && plain.length < texts;            /* 7, 7A, 8B: a name, not an amount */
    /* (1) (2) (3): numbers of a list, not minus */
    var br = nums.filter(function (n) { return n.br; }), list = br.length && br.every(function (n) { return n.plain && !n.cur && n.whole.length < 3; }) && !nums.some(function (n) { return !n.br; });
    var group = nums.some(function (n) { return n.group; }), sum = 0, count = 0, most = 0, kinds = { n: 0, d: 0, s: 0 }, out = { side: null, brackets: 0, long: 0 };
    nums.forEach(function (n) { most = Math.max(most, n.dec); });
    var vals = P.map(function (p) {
      if (!p) return null;
      if (p.d) { kinds.d++; var q = dated(p.d, how.mdy); return { t: 'd', v: q.v, f: q.f, s: p.s }; }
      var n = p.n; if (!n || list || (n.bare && (code || mixed)) || n.digits > 15) { if (n && n.digits > 15) out.long++; kinds.s++; return { t: 's', s: p.s }; }
      kinds.n++; if (n.br) out.brackets++; count++; sum += n.v;
      var f = (group || n.group ? '#,##0' : '0') + (n.dec ? '.' + new Array(n.dec + 1).join('0') : ''); if (f === '0' && !n.cur) f = 'General'; if (n.pct) f = '0' + (n.dec ? '.' + new Array(n.dec + 1).join('0') : '') + '%';
      if (n.cur) { var sign = '"' + (n.at ? ' ' : '') + n.cur + (n.at || n.cur.length < 2 ? '' : ' ') + '"'; f = (n.at ? f + sign : sign + f); }
      return { t: 'n', v: n.v, f: f, s: p.s, side: n.side || '', dec: n.dec, pct: n.pct };
    });
    if (sided) out.side = P.map(function (p) { return p && p.n && p.n.side || ''; });
    out.vals = vals; out.kind = kinds.n > kinds.s && kinds.n >= kinds.d ? 'n' : kinds.d > kinds.s ? 'd' : 's'; out.filled = filled; out.mdy = how.mdy;
    /* the sum: not for numbers of a list (1, 2, 3 ...) and years */
    var row = nums.length > 2 && plain.length === nums.length && nums.every(function (n, i) { return !i || n.v === nums[i - 1].v + 1; }), years = plain.length === nums.length && nums.length > 0 && nums.every(function (n) { return n.v >= 1900 && n.v < 2100; }), pct = nums.length > 0 && nums.every(function (n) { return n.pct; });
    if (count && kinds.n >= kinds.s && !row && !years && !pct) { var k = Math.pow(10, Math.min(6, most)); sum = 0; vals.forEach(function (v) { if (v && v.t === 'n') sum += Math.round(v.v * k); }); out.sum = sum / k; out.count = count; out.dec = Math.min(6, most); }
    return out;
  }
  /* codes by the name of the column: telephone, account, reference ... */
  function codeName(h) { return /phone|mobile|contact|account|a\/c|acct|card|cheque|chq|check no|\bref|utr|txn|transaction (id|no)|pin ?code|\bzip|aadhaar|ifsc|barcode|\bean\b|isbn|\u092B\u093C?\u094B\u0928|\u092E\u094B\u092C\u093E\u0907\u0932|\u0916\u093E\u0924\u093E/i.test(h || ''); }

  window.VALUES = { ascii: ascii, number: number, date: date, dated: dated, serial: serial, kind: kind, style: style, order: order, column: column, codeName: codeName };
})();
