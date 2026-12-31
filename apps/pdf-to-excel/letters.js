/* PDF to Excel: letters (the same as in PDF to Word). A PDF stores letters in the order in which they are painted, a text needs the order in which they are read.
   LETTERS.indic(units, visual)   Indian scripts: the short i painted before its consonant, the reph painted after the syllable
   LETTERS.bidi(units, rtl)       Urdu, Arabic: painted from left to right, read from right to left
   LETTERS.legacy(name)           old Hindi and other fonts that draw Indian letters on the places of English ones
   A unit is one painted letter: { s: text, ... }. The unit objects are kept, only their order (and sometimes their number) changes. */
(function () {
  'use strict';

  /* ---- Indian scripts: nine blocks of 128 places with the same plan (U+0900 to U+0D7F) */
  function ind(c) { return c >= 0x0900 && c <= 0x0D7F; }
  var PRE = {}; '\u093f\u094e\u09bf\u09c7\u09c8\u0a3f\u0abf\u0b47\u0b48\u0bc6\u0bc7\u0bc8\u0d46\u0d47\u0d48'.split('').forEach(function (c) { PRE[c] = 1; });
  function off(c) { return c & 0x7F; }
  function isC(c) {                                /* a letter that carries signs */
    if (!ind(c)) return c === 0x25CC;
    var o = off(c), b = c >> 7;
    return (o >= 0x15 && o <= 0x39) || (o >= 0x58 && o <= 0x5F) || (b === 0x13 && (o === 0x70 || o === 0x71)) || (b === 0x16 && o === 0x71) || (b === 0x12 && o >= 0x78) || (b === 0x14 && (o === 0x72 || o === 0x73));
  }
  function isV(c) { return ind(c) && off(c) === 0x4D; }
  function isN(c) { return ind(c) && off(c) === 0x3C; }
  function isMat(c) { if (!ind(c)) return false; var o = off(c); return (o >= 0x3E && o <= 0x4C) || (o >= 0x55 && o <= 0x57) || (c >= 0x093A && c <= 0x093B) || c === 0x094E || c === 0x094F; }
  function isSign(c) { if (!ind(c)) return false; var o = off(c); return (o >= 0x01 && o <= 0x03) || ((c >> 7) === 0x14 && (o === 0x70 || o === 0x71)); }
  function reph(s) { return s.length === 2 && isV(s.charCodeAt(1)) && off(s.charCodeAt(0)) === 0x30 && ((s.charCodeAt(0) >> 7) !== 0x18 && (s.charCodeAt(0) >> 7) !== 0x1A && (s.charCodeAt(0) >> 7) !== 0x17); }
  function preRa(s) { return s === '\u0d4d\u0d30'; }           /* Malayalam: the ra that is painted before its consonant */

  /* splits one painted letter into parts with one job each: [consonants + joins] [signs] [reph] */
  function split(s) {
    var out = [], cur = '', kind = '', i = 0;
    function push(k, t) { if (k === kind && k !== 'r' && k !== 'p') cur += t; else { if (cur) out.push([kind, cur]); kind = k; cur = t; } }
    while (i < s.length) {
      var c = s.charCodeAt(i);
      if (i > 0 && kind !== 'c' && off(c) === 0x30 && ind(c) && i + 1 < s.length && isV(s.charCodeAt(i + 1)) && (i + 2 >= s.length || !isC(s.charCodeAt(i + 2)))) { push('r', s.substr(i, 2)); i += 2; continue; }
      if (i === 0 && off(c) === 0x30 && ind(c) && s.length > 2 && isV(s.charCodeAt(1)) && !isC(s.charCodeAt(2)) && !isV(s.charCodeAt(2)) && s.charCodeAt(2) !== 0x200D && !isN(s.charCodeAt(2))) { push('r', s.substr(0, 2)); i += 2; continue; }
      if (PRE[s[i]]) push('p', s[i]);
      else if (isMat(c) || isSign(c)) push('m', s[i]);
      else push(kind === 'c' || isC(c) || isV(c) || isN(c) || (ind(c) && off(c) >= 5 && off(c) <= 0x14) ? 'c' : 'x', s[i]);
      i++;
    }
    if (cur) out.push([kind, cur]);
    return out;
  }
  function first(u) { return u ? u.s.charCodeAt(0) : 0; }
  function clone(u, s) { var o = {}; for (var k in u) o[k] = u[k]; o.s = s; return o; }

  /* one word: units in painted order -> units in reading order */
  function word(us, visual) {
    var t = [], i, whole = true;
    us.forEach(function (u) {
      if (u.at) { t.push({ u: u, k: 'a', s: u.s }); return; }
      whole = false;
      var ps = split(u.s);
      if (ps.length === 1) { var k = ps[0][0]; t.push({ u: u, k: k === 'c' && reph(u.s) ? 'r' : k, s: u.s }); }
      else ps.forEach(function (p, n) { t.push({ u: clone(u, p[1]), k: p[0], s: p[1], n: n, of: ps }); });
    });
    if (whole) return us;
    var out = []; i = 0;
    while (i < t.length) {
      if (t[i].k === 'a' || t[i].k === 'x') { out.push(t[i++].u); continue; }
      var pre = [], signs = [], re = [], j = i;
      if (visual) {
        while (j < t.length && (t[j].k === 'p' || (preRa(t[j].s) && j + 1 < t.length && (t[j + 1].k === 'c' || t[j + 1].k === 'r')))) {
          var from = t[j].of;
          pre.push(t[j++]);
          while (from && j < t.length && t[j].of === from && (t[j].k === 'm' || t[j].k === 'r')) (t[j].k === 'r' ? re : signs).push(t[j++]);     /* "short i with dot" painted as one */
        }
        if (pre.length && (j >= t.length || (t[j].k !== 'c' && t[j].k !== 'r'))) { while (i < j) out.push(t[i++].u); continue; }
      }
      i = j;
      if (t[i].k !== 'c' && t[i].k !== 'r') { out.push(t[i++].u); continue; }
      var cl = [], marks = [];
      while (i + 1 < t.length && (t[i].k === 'c' || t[i].k === 'r') && isV(t[i].s.charCodeAt(t[i].s.length - 1)) && t[i + 1].k === 'c' && isC(t[i + 1].s.charCodeAt(0))) cl.push(t[i++]);
      cl.push(t[i++]);
      while (i < t.length) {
        var x = t[i], c = x.s.charCodeAt(0);
        if (x.k === 'a') break;
        if (x.k === 'c' && (isV(c) || isN(c)) && !(visual && preRa(x.s))) {                 /* a letter hung below or behind: part of the cluster, even when painted after the sign */
          cl.push(x); i++;
          if (x.s.length === 1 && isV(c) && i < t.length && t[i].k === 'c' && isC(t[i].s.charCodeAt(0)) && !marks.length) cl.push(t[i++]);
          continue;
        }
        if (x.k === 'r' && visual) { re.push(x); i++; continue; }
        if (x.k === 'm' || (x.k === 'p' && !visual)) { marks.push(x); i++; continue; }
        break;
      }
      var ra = pre.filter(function (p) { return preRa(p.s); }), pr = pre.filter(function (p) { return !preRa(p.s); });
      marks = marks.concat(signs);
      var mat = marks.filter(function (m) { return isMat(m.s.charCodeAt(0)); }), sg = marks.filter(function (m) { return !isMat(m.s.charCodeAt(0)); });
      re.concat(cl, ra, pr, mat, sg).forEach(function (q) { out.push(q.u); });
    }
    return out;
  }
  function isIndic(s) { for (var i = 0; i < s.length; i++) if (ind(s.charCodeAt(i))) return true; return false; }
  /* a sign that can never begin a word: vowel signs, dots, joins */
  function hangs(s) { var c = s.charCodeAt(0); return isMat(c) || isSign(c) || isV(c) || isN(c); }
  function indic(units, visual) {
    var out = [], w = [];
    function flush() { if (w.length) out.push.apply(out, w.length > 1 ? word(w, visual) : w); w = []; }
    units.forEach(function (u) { if (isIndic(u.s) && u.s !== '\u0964' && u.s !== '\u0965') w.push(u); else { flush(); out.push(u); } });
    flush(); return out;
  }
  /* +1: painted order, -1: reading order.
     A short i stands behind a consonant in reading order and in front of one in painted order. Some programs (Word) give the shapes the letters in
     the order in which one reads them: then the "short i" is as wide as a consonant. */
  function hint(units) {
    var n = 0;
    for (var i = 0; i < units.length; i++) {
      var u = units[i]; if (u.at) continue;
      var before = units[i - 1], after = units[i + 1], behind = !!before && holds(before.s), front = !!after && isC(after.s.charCodeAt(0));
      if (PRE[u.s.charAt(0)] && u.s.length < 3) {
        if (!behind) n++;
        if (!front) n--;
        if (/[\u093f\u09bf\u0a3f\u0abf]/.test(u.s.charAt(0)) && u.x1 - u.x0 > 0.42 * u.sz) n -= 2;
      } else if (reph(u.s)) {
        if (!before || !isIndic(before.s)) n--;
        else if (after && isMat(after.s.charCodeAt(0)) && !PRE[after.s.charAt(0)]) n++;
      }
    }
    return n;
  }
  function holds(s) { var c = s.charCodeAt(s.length - 1); return isC(c) || isN(c) || isV(c); }        /* a short i can follow it */
  /* the same signs in the same order, however they were painted */
  function tidy(s) {
    if (!isIndic(s)) return s;
    return s.replace(/([\u0901-\u0903\u093E-\u094C\u0981-\u0983\u09BE-\u09CC\u09D7\u0A81-\u0A83\u0ABE-\u0ACC\u0B01-\u0B03\u0B3E-\u0B4C\u0B56\u0B57\u0C00-\u0C03\u0C3E-\u0C4C\u0C55\u0C56\u0C81-\u0C83\u0CBE-\u0CCC\u0CD5\u0CD6]+)((?:[\u094D\u09CD\u0ACD\u0B4D\u0C4D\u0CCD][\u0915-\u0939\u0995-\u09B9\u09DF\u0A95-\u0AB9\u0B15-\u0B39\u0B5F\u0C15-\u0C39\u0C95-\u0CB9]\u093C?)+)/g, '$2$1')
      .replace(/([\u0901-\u0903\u0981-\u0983\u0A81-\u0A83\u0B01-\u0B03\u0C01-\u0C03\u0C81-\u0C83])([\u093E-\u094C\u09BE-\u09CC\u0ABE-\u0ACC\u0B3E-\u0B4C\u0C3E-\u0C4C\u0CBE-\u0CCC]+)/g, '$2$1')
      .replace(/([\u093E-\u094C])(\u093C)/g, '$2$1');
  }

  /* ---- right to left */
  function arab(s) { return /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.test(s); }
  function kind(s) {
    if (/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED\u0591-\u05BD]/.test(s) && !/[\u0621-\u064A\u0671-\u06D5]/.test(s)) return 'M';
    if (/[0-9\u0660-\u0669\u06F0-\u06F9]/.test(s) && !/[A-Za-z]/.test(s) && !/[\u0621-\u064A\u0671-\u06D3]/.test(s)) return 'E';
    if (/[\u060C\u061B\u061F\u06D4]/.test(s) && s.length === 1) return 'P';                  /* their own comma, question mark, full stop */
    if (arab(s)) return 'R';
    if (/[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u0370-\u052F\u0900-\u0DFF\u4E00-\u9FFF]/.test(s)) return 'L';
    return 'N';
  }
  function sum(s) {
    var p = s.split('='), num = /^\s*[\d.,\u0660-\u0669\u06F0-\u06F9]+%?\s*$/, m;
    if (p.length > 1) return num.test(p[p.length - 1]) && /\d\s*[+\-\u2212\u2013\u00D7\u00F7*\/]\s*[(\d]/.test(p[0]);
    return !!(m = /^([\d.,]+)\s*[\u2212\u00F7]\s*([\d.,]+)$/.exec(s)) && parseFloat(m[1].replace(/,/g, '')) > parseFloat(m[2].replace(/,/g, ''));
  }
  var MIRROR = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '\u00AB': '\u00BB', '\u00BB': '\u00AB' };
  /* a whole line in painted order -> reading order */
  function bidi(us, rtl, all) {
    var n = us.length, k = us.map(function (u) { return kind(u.s); }), i, j;
    if (k.indexOf('R') < 0 && k.indexOf('P') < 0 && !all) return us;
    /* 12/03/2026, 1,250.50, 10%: the signs between digits belong to the number */
    for (i = 1; i < n - 1; i++) if (k[i] === 'N' && k[i - 1] === 'E' && k[i + 1] === 'E' && /^[.,:\/\-\u2013]$/.test(us[i].s)) k[i] = 'E';
    for (i = 0; i < n; i++) if (k[i] === 'N' && /^[%$\u20B9+\-]$/.test(us[i].s) && ((k[i - 1] === 'E') || (k[i + 1] === 'E'))) k[i] = 'E';
    /* each unit gets a direction; what stands between two like ones goes with them, else with the line */
    var d = k.map(function (x) { return x === 'R' || x === 'M' || x === 'P' ? 1 : x === 'L' ? 0 : x === 'E' ? 0 : -1; });
    if (all) us.forEach(function (u, m) { if (/^[()\[\]]$/.test(u.s)) d[m] = 1; });          /* "(a)" between lines to write on: the brackets go with the line */
    if (rtl) for (i = 0; i < n; i++) if (k[i] === 'E') {                                     /* "9 - 3 = 6" painted like this between Urdu words: the result stands at its end, so it is read from left to right */
      for (j = i; j + 1 < n && (k[j + 1] === 'E' || k[j + 1] === 'N'); j++); var e = j; while (k[e] !== 'E') e--;
      if (sum(us.slice(i, e + 1).map(function (u) { return u.s; }).join(''))) for (var c = i; c <= e; c++) d[c] = 0; i = j;
    }
    if (!rtl) for (i = 0; i < n; i++) if (k[i] === 'E') {                                    /* a number between Urdu words in an English line belongs to the Urdu part */
      for (j = i - 1; j >= 0 && k[j] !== 'R' && k[j] !== 'L'; j--); var a = j >= 0 && k[j] === 'R';
      for (j = i + 1; j < n && k[j] !== 'R' && k[j] !== 'L'; j++); if (a && j < n && k[j] === 'R') d[i] = 2;
    }
    for (i = 0; i < n; i++) if (d[i] === -1) {
      for (j = i; j < n && d[j] === -1; j++);
      var l = i ? d[i - 1] : -1, r = j < n ? d[j] : -1, v = l === r && l !== -1 ? l : (l > 0 && r > 0) ? 1 : rtl ? 1 : 0;
      if (rtl && v === 0 && k[i - 1] === 'E' && k[j] === 'E' && us.slice(i, j).some(function (u) { return !u.s.trim(); })) { for (var q = i - 1; q > 0 && k[q] !== 'R' && k[q] !== 'L'; q--); if (k[q] !== 'L') v = 1; }        /* "2. 1950": two numbers, not one */
      for (; i < j; i++) d[i] = v; i--;
    }
    /* "10 x (5 + y)" inside an Urdu line: both brackets go with what is between them */
    var st = []; for (i = 0; i < n; i++) if (/^[(\[]$/.test(us[i].s)) st.push(i); else if (/^[)\]]$/.test(us[i].s) && st.length) { var p = st.pop(); for (j = p + 1; j < i && d[j] === 0; j++); if (j === i && i > p + 1) d[p] = d[i] = 0; }
    /* which way each sign was painted: the Word file says so too. A plain number goes with the words around it */
    us.forEach(function (u, m) { u.way = d[m] > 0 ? 2 : 1; });
    for (i = 0; i < n; i = j + 1) { for (j = i; j < n && !(d[j] > 0); j++); if (rtl && j > i && /^[\d\u0660-\u0669\u06F0-\u06F9.,:\/]+$/.test(us.slice(i, j).map(function (u) { return u.s; }).join(''))) for (var w = i; w < j; w++) us[w].way = 2; }
    var out;
    if (rtl) out = flip(0, n);
    else { out = []; for (i = 0; i < n;) { if (!d[i]) { out.push(us[i++]); continue; } for (j = i; j < n && d[j]; j++); out.push.apply(out, flip(i, j)); i = j; } }
    return brackets(out);
    function flip(a, b) {                          /* runs from right to left, what is written from left to right stays as it is */
      var o = [];
      for (var e = b; e > a;) { var s = e - 1, z = d[s] === 1; while (s > a && (d[s - 1] === 1) === z) s--; if (z) for (var q = e - 1; q >= s; q--) o.push(us[q]); else for (q = s; q < e; q++) o.push(us[q]); e = s; }
      /* a sign above or below comes after its letter */
      for (var m = 0; m + 1 < o.length; m++) if (kind(o[m].s) === 'M' && kind(o[m + 1].s) === 'R' && (m === 0 || kind(o[m - 1].s) !== 'R')) { var h = o[m]; o[m] = o[m + 1]; o[m + 1] = h; m++; }
      return o;
    }
    function brackets(o) {
      for (var i = 0, open = 0, bad = 0; i < o.length; i++) { var c = o[i].s; if (c === '(' || c === '[') open++; if (c === ')' || c === ']') { if (open) open--; else bad++; } }
      if (bad && open) o = o.map(function (u) { return MIRROR[u.s] && '()[]{}'.indexOf(u.s) >= 0 ? clone(u, MIRROR[u.s]) : u; });
      return o;
    }
  }

  /* ---- fonts from before Unicode */
  function legacy(name) {
    var n = name.toLowerCase().replace(/[\s_-]+/g, '');
    if (/devlys|(^|[^a])kruti/.test(n)) return 'kruti';                                  /* not Akruti: other places for the letters */
    if (/chanakya|walkman|shusha|shivaji|dvttyogesh|dvtt|dvbttyogesh|apsdv|apscdv|shreedev|akruti|4cgandhi|bhaskar|sanskrit99|anmollipi|satluj|gurbani|asees|bamini|vanavil|senthamil|elango|tamiluni|sutonny|nudi|baraha|inpage|noorin\d|jogesh|yogesh|agrathin|richa|aarti\b|preeti|kantipur|himali|kokilafont|mithi|gopika|terafont|harikrishna|lmgarun|bharatvani|manorama|mlttrevathi|mltt|fmlttrevathi|priyaanka|tikkana|hemalatha|anuscript/.test(n)) return 'old';
    return '';
  }

  window.LETTERS = { indic: indic, isIndic: isIndic, hangs: hangs, pre: function (s) { return !!PRE[s.charAt(0)]; }, hint: hint, tidy: tidy, bidi: bidi, arab: arab, kind: kind, legacy: legacy };
})();
