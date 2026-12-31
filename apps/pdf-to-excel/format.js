/* Excel to PDF, step 1: a stored number and its number format -> what Excel shows.
   NUMFMT.text(value, format, { dot, comma, lakh, date1904, short, months }) -> { s, color } or null when the format is not understood
     dot / comma   the signs of the reader's country, lakh: 1,00,000 instead of 100,000 (as Excel does with the settings of that country)
     short         the short date of the country, for the built-in format 14
   NUMFMT.BUILT[id]    the formats that a file names only by number
   NUMFMT.isDate(format)
   Compared cell by cell with the Excel on a computer (see the test). */
(function () {
  'use strict';
  var BUILT = { 0: 'General', 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 5: '"$"#,##0;\\-"$"#,##0', 6: '"$"#,##0;[Red]\\-"$"#,##0', 7: '"$"#,##0.00;\\-"$"#,##0.00', 8: '"$"#,##0.00;[Red]\\-"$"#,##0.00', 9: '0%', 10: '0.00%', 11: '0.00E+00', 12: '# ?/?', 13: '# ??/??',
    14: 'SHORT', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 18: 'h:mm AM/PM', 19: 'h:mm:ss AM/PM', 20: 'h:mm', 21: 'h:mm:ss', 22: 'SHORT h:mm', 37: '#,##0;-#,##0', 38: '#,##0;[Red]-#,##0', 39: '#,##0.00;-#,##0.00', 40: '#,##0.00;[Red]-#,##0.00', 41: '_ * #,##0_ ;_ * -#,##0_ ;_ * "-"_ ;_ @_ ', 42: '_ "$"* #,##0_ ;_ "$"* -#,##0_ ;_ "$"* "-"_ ;_ @_ ',
    43: '_ * #,##0.00_ ;_ * -#,##0.00_ ;_ * "-"??_ ;_ @_ ', 44: '_ "$"* #,##0.00_ ;_ "$"* -#,##0.00_ ;_ "$"* "-"??_ ;_ @_ ', 45: 'mm:ss', 46: '[h]:mm:ss', 47: 'mm:ss.0', 48: '##0.0E+0', 49: '@' };
  var COLOR = { black: '#000000', white: '#FFFFFF', red: '#FF0000', green: '#00FF00', blue: '#0000FF', yellow: '#FFFF00', magenta: '#FF00FF', cyan: '#00FFFF' };
  var LANG = { 1033: 'en', 2057: 'en', 16393: 'en', 1081: 'hi', 1093: 'bn', 1102: 'mr', 1095: 'gu', 1094: 'pa', 1096: 'or', 1097: 'ta', 1098: 'te', 1099: 'kn', 1100: 'ml', 1056: 'ur', 1031: 'de', 1036: 'fr', 1034: 'es', 3082: 'es', 1040: 'it', 1043: 'nl', 1046: 'pt', 2070: 'pt', 1057: 'id' };

  /* ---------------------------------------------------------------- reading a format */
  var known = {};
  function parse(f) {
    if (known[f] !== undefined) return known[f];
    var secs = [], cur = section(), i = 0, m, ok = true;
    function section() { return { t: [], cond: null, color: '', lang: '', date: false, num: false, gen: false, text: false }; }
    function lit(s) { var l = cur.t[cur.t.length - 1]; if (l && l.k === 'l') l.s += s; else cur.t.push({ k: 'l', s: s }); }
    while (i < f.length) {
      var c = f[i], r = f.slice(i);
      if (c === ';') { secs.push(cur); cur = section(); i++; continue; }
      if (c === '"') { var e = f.indexOf('"', i + 1); if (e < 0) e = f.length; lit(f.slice(i + 1, e)); i = e + 1; continue; }
      if (c === '\\' || c === '!') { lit(f[i + 1] || ''); i += 2; continue; }
      if (c === '_') { lit(' '); i += 2; continue; }
      if (c === '*') { lit(' '); cur.star = true; i += 2; continue; }
      if (c === '[') {
        var z = f.indexOf(']', i); if (z < 0) { ok = false; break; } var q = f.slice(i + 1, z); i = z + 1;
        if (COLOR[q.toLowerCase()]) cur.color = COLOR[q.toLowerCase()];
        else if (/^color\s*\d+$/i.test(q)) cur.color = '';
        else if ((m = /^(<=|>=|<>|<|>|=)\s*(-?[\d.]+)$/.exec(q))) cur.cond = [m[1], parseFloat(m[2])];
        else if (q[0] === '$') { var p = q.slice(1).split('-'); if (p[0]) lit(p[0]); var id = parseInt(p[1], 16); if (id) cur.lang = LANG[id & 0xFFFF] || cur.lang; if (id > 0xFFFFFF) cur.numerals = id >>> 24; }
        else if (/^(h+|m+|s+)$/i.test(q)) { cur.t.push({ k: 'e', s: q[0].toLowerCase(), n: q.length }); cur.date = true; }
        else if (!/^(DBNum\d|natnum\d.*|-.*)$/i.test(q)) ok = false;
        continue;
      }
      if (/^general/i.test(r)) { cur.t.push({ k: 'G' }); cur.gen = true; i += 7; continue; }
      if ((m = /^(am\/pm|a\/p)/i.exec(r))) { cur.t.push({ k: 'a', s: m[1] }); cur.date = true; i += m[1].length; continue; }
      if (/^e[+\-]/i.test(r) && cur.num) { m = /^e([+\-])([0#?]+)/i.exec(r); if (!m) { ok = false; break; } cur.t.push({ k: 'E', s: m[1], n: m[2].length }); i += m[0].length; continue; }
      if (/[ymdhs]/i.test(c)) { m = /^(y+|m+|d+|h+|s+)/i.exec(r); cur.t.push({ k: 'D', s: c.toLowerCase(), n: m[1].length }); cur.date = true; i += m[1].length; if (/s/i.test(c) && (m = /^\.(0+)/.exec(f.slice(i)))) { cur.t.push({ k: 'f', n: m[1].length }); i += m[0].length; } continue; }
      if (c === '0' || c === '#' || c === '?') { cur.t.push({ k: 'd', s: c }); cur.num = true; i++; continue; }
      if (c === '.' || c === ',' || c === '%') { cur.t.push({ k: c }); if (c === '%') cur.num = true; i++; continue; }
      if (c === '/') { cur.t.push({ k: '/' }); i++; continue; }
      if (c === '@') { cur.t.push({ k: '@' }); cur.text = true; i++; continue; }
      if (/[a-zA-Z]/.test(c)) { ok = false; break; }
      lit(c); i++;
    }
    secs.push(cur); if (secs.length > 4 || secs.some(function (s) { return s.date && s.num && !s.t.some(function (t) { return t.k === 'f'; }); })) ok = false;
    return known[f] = ok ? secs : null;
  }
  function isDate(f) { if (/SHORT/.test(f)) return true; var s = parse(String(f)); return !!s && s[0].date; }

  /* ---------------------------------------------------------------- numbers */
  function fixed(v, n) {
    if (n > 20) n = 20; if (v >= 1e21) return BigInt(Math.round(v)).toString() + (n ? '.' + new Array(n + 1).join('0') : '');
    /* 1.005 is 1.00499999999999989 in the machine: round on the 15 digits that Excel knows */
    var p = parseFloat(v.toPrecision(15)), s = String(p), m = /^(\d+)(?:\.(\d+))?$/.exec(s); if (!m) return p.toFixed(n);
    var d = m[2] || ''; if (d.length <= n) return m[1] + (n ? '.' + d + new Array(n - d.length + 1).join('0') : '');
    var a = (m[1] + d.slice(0, n)).split(''), up = d.charCodeAt(n) >= 53, i = a.length - 1; while (up && i >= 0) { if (a[i] === '9') { a[i] = '0'; i--; } else { a[i] = String(+a[i] + 1); up = false; } } if (up) a.unshift('1');
    var z = a.join(''); return n ? z.slice(0, z.length - n) + '.' + z.slice(z.length - n) : z;
  }
  function general(v, o) {
    var a = Math.abs(v), s; if (a === 0) return '0';
    /* a small number is written out as long as it needs no more than 11 places: 0.000012345, but 1.23456E-05 */
    if (a >= 99999999999.5 || a < 1e-4 && 2 - Math.floor(Math.log10(a) + 1e-9) - 1 + String(parseFloat(a.toPrecision(15))).replace(/e.*$|^0\.0*|\./g, '').length > 11) { s = expo(a, 5, true); }
    else { var int = a >= 1 ? String(Math.floor(a)).length : 1; s = fixed(a, Math.max(0, a >= 1 ? 10 - int : 9)); if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, ''); if (/^0(\.0*)?$/.test(s)) s = expo(a, 5, true); }
    return (v < 0 ? '-' : '') + s.replace('.', o.dot);
  }
  function expo(a, dec, trim) { var p = a.toExponential(dec).split('e'), m = p[0]; if (trim && m.indexOf('.') >= 0) m = m.replace(/0+$/, '').replace(/\.$/, ''); var e = parseInt(p[1], 10); return m + 'E' + (e < 0 ? '-' : '+') + (Math.abs(e) < 10 ? '0' : '') + Math.abs(e); }
  function gap(p, lakh) { return p > 0 && (lakh ? p === 3 || p > 3 && (p - 3) % 2 === 0 : p % 3 === 0); }
  function numeric(S, v, o) {
    var t = S.t, first = -1, last = -1, dot = -1, i, pct = 0, thousand = 0, group = false, ex = null, slash = -1;
    for (i = 0; i < t.length; i++) { if (t[i].k === 'd') { if (first < 0) first = i; last = i; } if (t[i].k === '.' && dot < 0) dot = i; if (t[i].k === '%') pct++; if (t[i].k === 'E') ex = t[i]; if (t[i].k === '/') slash = i; }
    if (slash > 0) return fraction(S, v, o);
    var endInt = dot >= 0 ? dot : t.length, li = -1; for (i = 0; i < endInt; i++) if (t[i].k === 'd') li = i;
    for (i = 0; i < t.length; i++) if (t[i].k === ',') { if (i > first && i < li) group = true; else if (i > last - 1 && first >= 0 || i > li && i < endInt) thousand++; }
    v = v * Math.pow(100, pct) / Math.pow(1000, thousand);
    var ints = 0, decs = 0; for (i = 0; i < t.length; i++) if (t[i].k === 'd') { if (i < endInt) ints++; else decs++; }
    var e10 = 0; if (ex) { if (v) { e10 = Math.floor(Math.log10(v) + 1e-12); if (ints > 1) e10 = Math.floor(e10 / ints) * ints; v = v / Math.pow(10, e10); if (fixed(v, decs).split('.')[0].length > Math.max(1, ints)) { v /= Math.pow(10, Math.max(1, ints)); e10 += Math.max(1, ints); } } }
    var str = fixed(v, decs).split('.'), I = str[0] === '0' ? '' : str[0], D = str[1] || '', keep = D.replace(/0+$/, '').length, out = '', left = ints, at = 0;
    function digits(from, to) { /* the digits of I counted from the right: from ... to */ var s = ''; for (var p = from; p >= to; p--) { s += I[I.length - 1 - p]; if (group && gap(p, o.lakh)) s += o.comma; } return s; }
    for (i = 0; i < t.length; i++) {
      var k = t[i];
      if (k.k === 'l') out += k.s; else if (k.k === '%') out += '%'; else if (k.k === '.') { if (i === dot) out += o.dot; else out += '.'; }
      else if (k.k === 'E') out += 'E' + (e10 < 0 ? '-' : k.s === '+' ? '+' : '') + pad(Math.abs(e10), k.n);
      else if (k.k === 'd' && i < endInt) {
        var p = left - 1; if (left === ints && I.length > ints) out += digits(I.length - 1, p + 1);
        if (p < I.length) out += digits(p, p); else if (k.s === '0') out += '0' + (group && gap(p, o.lakh) ? o.comma : ''); else if (k.s === '?') out += '\u2007';
        left--;
      } else if (k.k === 'd') { if (at < keep || k.s === '0') out += D[at]; else if (k.s === '?') out += '\u2007'; at++; }
    }
    return out;
  }
  function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }
  function fraction(S, v, o) {
    var t = S.t, sl = t.findIndex(function (x) { return x.k === '/'; }), a = [], b = [], i = sl - 1, fix = '';
    for (; i >= 0 && t[i].k === 'd'; i--) a.unshift(t[i]); for (i = sl + 1; i < t.length && t[i].k === 'd'; i++) b.push(t[i]); if (!b.length && t[sl + 1] && t[sl + 1].k === 'l' && /^\d+/.test(t[sl + 1].s)) fix = parseInt(t[sl + 1].s, 10); if (!a.length || !b.length && !fix) return null;
    var whole = t.slice(0, sl - a.length).some(function (x) { return x.k === 'd'; }), n = whole ? Math.floor(v) : 0, r = v - n, num = 0, den = 1;
    if (fix) { den = fix; num = Math.round(r * den); } else { var max = Math.pow(10, b.length) - 1, best = 9; for (var d = 1; d <= max; d++) { var q = Math.round(r * d), er = Math.abs(r - q / d); if (er < best - 1e-12) { best = er; num = q; den = d; if (er < 1e-10) break; } } }
    if (whole && num === den) { n++; num = 0; }
    var pre = t.slice(0, sl - a.length).filter(function (x) { return x.k === 'l' && x.s.trim(); }).map(function (x) { return x.s; }).join(''), post = t.slice(sl + 1 + b.length).filter(function (x) { return x.k === 'l' && !(fix && /^\d+/.test(x.s)); }).map(function (x) { return x.s; }).join('');
    return pre + (whole ? (n || !num ? n : '') + (num ? (n ? ' ' : '') + num + '/' + den : '') : num + '/' + den) + post.replace(/\s+$/, '');
  }

  /* ---------------------------------------------------------------- dates */
  function parts(v, o) {
    var days = Math.floor(v + 1e-9), sec = Math.round((v - days) * 86400 * 1000) / 1000; if (sec >= 86400) { sec -= 86400; days++; } if (sec < 0) sec = 0;
    var bug = !o.date1904 && days === 60, base = o.date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, days < 60 ? 31 : 30), d = new Date(base + (bug ? 59 : days) * 864e5);
    if (!o.date1904 && days === 0) return { y: 1900, m: 1, d: 0, w: 6, h: Math.floor(sec / 3600), i: Math.floor(sec % 3600 / 60), s: sec % 60 };
    return { y: d.getUTCFullYear(), m: bug ? 2 : d.getUTCMonth() + 1, d: bug ? 29 : d.getUTCDate(), w: ((o.date1904 ? days + 5 : days - 1) % 7 + 7) % 7, h: Math.floor(sec / 3600), i: Math.floor(sec % 3600 / 60), s: sec % 60 };
  }
  var names = {};
  function name(kind, n, lang, long) {
    var k = kind + lang + long; if (!names[k]) { var f = {}; f[kind] = long ? 'long' : 'short'; f.timeZone = 'UTC'; f.numberingSystem = 'latn'; var F; try { F = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : lang, f); } catch (e) { F = new Intl.DateTimeFormat('en-US', f); } names[k] = []; for (var i = 0; i < (kind === 'month' ? 12 : 7); i++) names[k].push(F.format(kind === 'month' ? Date.UTC(2026, i, 15) : Date.UTC(2026, 1, 1 + i))); }
    return names[k][n];
  }
  function dates(S, v, o) {
    if (v < 0 || v >= 2958466) return null;
    var t = S.t, ap = t.some(function (x) { return x.k === 'a'; }), frac = t.filter(function (x) { return x.k === 'f'; })[0], step = frac ? Math.pow(10, frac.n) : 1, hasS = t.some(function (x) { return x.k === 'D' && x.s === 's' || x.k === 'e' && x.s === 's'; }), out = '';
    if (hasS || frac) v = Math.round(v * 86400 * step) / (86400 * step); var p = parts(v, o), L = S.lang || 'en';
    if (!hasS && !frac && p.s > 59.9995) p = parts(v + 1e-8, o);
    for (var i = 0; i < t.length; i++) {
      var k = t[i], n = k.n;
      if (k.k === 'l') out += k.s; else if (k.k === '/') out += o.slash || '/'; else if (k.k === '.') out += '.'; else if (k.k === ',') out += ','; else if (k.k === '%' || k.k === '@' || k.k === 'G' || k.k === 'E' || k.k === 'd') return null;
      else if (k.k === 'f') out += o.dot + pad(Math.round((p.s - Math.floor(p.s + 1e-6)) * step), n);
      else if (k.k === 'a') out += k.s.length > 3 ? (p.h < 12 ? 'AM' : 'PM') : (p.h < 12 ? k.s[0] : k.s[2]);
      else if (k.k === 'e') { var whole = Math.floor((k.s === 'h' ? v * 24 : k.s === 'm' ? v * 1440 : v * 86400) + 1e-6); out += pad(whole, n); }
      else if (k.s === 'y') out += n > 2 ? pad(p.y, 4) : pad(p.y % 100, 2);
      else if (k.s === 'd') out += n < 3 ? pad(p.d, n) : name('weekday', p.w, L, n > 3);
      else if (k.s === 'h') out += pad(ap ? p.h % 12 || 12 : p.h, Math.min(2, n));
      else if (k.s === 's') out += pad(Math.floor(p.s + 1e-6), Math.min(2, n));
      else if (k.s === 'm') {
        var b = i - 1, a = i + 1; while (b >= 0 && !/[Dea]/.test(t[b].k)) b--; while (a < t.length && !/[Dea]/.test(t[a].k)) a++;
        var min = n < 3 && (b >= 0 && t[b].s === 'h' || a < t.length && t[a].s === 's');
        out += min ? pad(p.i, n) : n < 3 ? pad(p.m, n) : n === 5 ? name('month', p.m - 1, L, true)[0] : name('month', p.m - 1, L, n > 3);
      }
    }
    return out;
  }

  /* the same format without its words: is anything left of a small minus number, or is it 0.00? */
  function only(S) { if (S.t.some(function (x) { return x.k === '/'; })) return S; return S.only = S.only || { t: S.t.filter(function (x) { return x.k !== 'l'; }) }; }
  function holds(c, v) { var x = c[1]; return c[0] === '<' ? v < x : c[0] === '>' ? v > x : c[0] === '<=' ? v <= x : c[0] === '>=' ? v >= x : c[0] === '=' ? v === x : v !== x; }
  function text(v, f, o) {
    o = o || {}; if (o.dot === undefined) o.dot = '.'; if (o.comma === undefined) o.comma = ',';
    f = f === undefined || f === null || f === '' ? 'General' : String(f); if (/SHORT/.test(f)) f = f.replace('SHORT', (o.short || 'dd/mm/yyyy').replace(/\./g, '\\.').replace(/-/g, '\\-'));
    if (/^\[\$-F800\]/i.test(f) && !o.us) f = 'dd mmmm yyyy'; if (/^\[\$-F400\]/i.test(f) && !o.us) f = 'hh:mm:ss';
    var secs = parse(f); if (!secs) return typeof v === 'string' ? { s: v, color: '' } : null; var S, i;
    if (typeof v === 'string') { S = secs.length === 4 ? secs[3] : secs[secs.length - 1].text ? secs[secs.length - 1] : null; if (!S) return { s: v, color: '' }; return { s: S.t.map(function (x) { return x.k === '@' ? v : x.k === 'l' ? x.s : ''; }).join('').replace(/^ +| +$/g, function (m) { return v === '' ? '' : v.indexOf(m) === 0 ? m : ''; }), color: S.color }; }
    var num = secs.length === 4 ? secs.slice(0, 3) : secs.slice(); if (num.length > 1 && num[num.length - 1].text && !num[num.length - 1].num && secs.length < 4) num.pop();
    if (!num.some(function (s) { return s.cond; })) S = num.length === 1 ? num[0] : num.length === 2 ? num[v < 0 ? 1 : 0] : num[v > 0 ? 0 : v < 0 ? 1 : 2];
    else { for (i = 0; i < num.length && !S; i++) { var c = num[i].cond; if (c ? holds(c, v) : i === num.length - 1 || (i === 1 && num.length === 3 ? v < 0 : i === 0 && v > 0)) S = num[i]; } if (!S) S = num[num.length - 1]; }
    var at = num.indexOf(S), covers = at > 0 && !num.some(function (s) { return s.cond; }) || S.cond && /^</.test(S.cond[0]) && S.cond[1] <= 0 && S.cond[0] !== '<>', minus = v < 0 && !covers ? '-' : '', s;
    if (S.date) s = dates(S, v, o);
    else if (S.gen) s = (minus && !/^-/.test(general(v, o)) ? '-' : '') + S.t.map(function (x) { return x.k === 'G' ? general(minus ? v : Math.abs(v), o) : x.k === 'l' ? x.s : x.k; }).join('');
    else if (S.num) { s = numeric(S, Math.abs(v), o); if (s !== null && (/[1-9]/.test(numeric(only(S), Math.abs(v), o)) || S.t.every(function (x) { return x.k !== 'd'; }))) s = minus + s; }
    else if (S.text) s = S.t.map(function (x) { return x.k === '@' ? general(v, o) : x.k === 'l' ? x.s : ''; }).join('');
    else s = minus + S.t.map(function (x) { return x.k === 'l' ? x.s : /^[.,\/]$/.test(x.k) ? x.k : ''; }).join('');
    return s === null ? null : { s: s.replace(/ {2,}/g, ' ').trim(), color: S.color };
  }

  window.NUMFMT = { text: text, BUILT: BUILT, isDate: isDate, parse: parse };
})();
