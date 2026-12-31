/* The calendar maths of the Age & Date Calculator (no page, no words): window.ADC_DATES. Also used by the page "days from today" (tools/build_entries.js).
   Plain calendar numbers (year, month, day): no time zones, no UTC, no drift. */
(function (root) {
  'use strict';
  var D = {};
  D.isLeap = function (y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; };
  D.dim = function (y, m) { return [31, D.isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; };
  D.valid = function (o) {
    return !!o && Number.isInteger(o.y) && Number.isInteger(o.m) && Number.isInteger(o.d) &&
      o.y >= 1 && o.y <= 9999 && o.m >= 1 && o.m <= 12 && o.d >= 1 && o.d <= D.dim(o.y, o.m);
  };
  /* days since 1970-01-01 (proleptic Gregorian; Howard Hinnant's days_from_civil) */
  D.toDays = function (o) {
    var y = o.y, m = o.m, d = o.d;
    y -= m <= 2 ? 1 : 0;
    var era = Math.floor(y / 400), yoe = y - era * 400;
    var doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    var doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  };
  D.fromDays = function (z) {
    z += 719468;
    var era = Math.floor(z / 146097), doe = z - era * 146097;
    var yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    var y = yoe + era * 400, doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    var mp = Math.floor((5 * doy + 2) / 153), d = doy - Math.floor((153 * mp + 2) / 5) + 1, m = mp + (mp < 10 ? 3 : -9);
    return { y: y + (m <= 2 ? 1 : 0), m: m, d: d };
  };
  D.cmp = function (a, b) { return D.toDays(a) - D.toDays(b); };
  D.eq = function (a, b) { return a.y === b.y && a.m === b.m && a.d === b.d; };
  D.weekday = function (o) { var w = (D.toDays(o) + 4) % 7; return w < 0 ? w + 7 : w; };   /* 0 = Sunday */
  D.addDays = function (o, n) { return D.fromDays(D.toDays(o) + n); };
  /* add months; if that day does not exist, use the last day of the month (31 Jan + 1 month = 28/29 Feb) */
  D.addMonths = function (o, n) {
    var t0 = o.y * 12 + (o.m - 1) + n, y = Math.floor(t0 / 12), m = t0 - y * 12 + 1;
    return { y: y, m: m, d: Math.min(o.d, D.dim(y, m)) };
  };
  D.addYears = function (o, n) { return D.addMonths(o, n * 12); };
  D.today = function () { var n = new Date(); return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() }; };
  /* exact difference a -> b (a <= b) as whole years, months, days: step whole months from a, then count days */
  D.diffYMD = function (a, b) {
    if (D.cmp(a, b) > 0) { var x = a; a = b; b = x; }
    var months = (b.y - a.y) * 12 + (b.m - a.m);
    if (D.cmp(D.addMonths(a, months), b) > 0) months--;
    var anchor = D.addMonths(a, months);
    return { y: Math.floor(months / 12), m: months % 12, d: D.toDays(b) - D.toDays(anchor), months: months, days: D.toDays(b) - D.toDays(a) };
  };
  D.parseISO = function (s) {
    var m = /^(\d{1,6})-(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim());
    if (!m) return null;
    var o = { y: +m[1], m: +m[2], d: +m[3] };
    return D.valid(o) ? o : null;
  };
  /* accepts 26-01-2027, 26/01/2027, 26.01.2027, 2027-01-26, 26-1-27 is NOT accepted (year must be 4 digits) */
  D.parseLoose = function (s) {
    s = String(s || '').trim();
    var m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s), o;
    if (m) o = { y: +m[1], m: +m[2], d: +m[3] };
    else { m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s); if (m) o = { y: +m[3], m: +m[2], d: +m[1] }; }
    return o && D.valid(o) ? o : null;
  };
  D.iso = function (o) { return String(o.y).padStart(4, '0') + '-' + String(o.m).padStart(2, '0') + '-' + String(o.d).padStart(2, '0'); };
  D.fmt = function (o) { return String(o.d).padStart(2, '0') + '-' + String(o.m).padStart(2, '0') + '-' + String(o.y).padStart(4, '0'); };

  /* working days: off = { sat: bool, sun: bool, bank: bool (2nd & 4th Saturday only) }, hol = Set of ISO strings */
  D.isOff = function (o, off, hol) {
    var w = D.weekday(o);
    if (w === 0 && off.sun) return true;
    if (w === 6) {
      if (off.sat) return true;
      if (off.bank) { var k = Math.ceil(o.d / 7); if (k === 2 || k === 4) return true; }
    }
    return !!(hol && hol[D.iso(o)]);
  };
  /* working days in [a, b] inclusive (a <= b); 0 if b < a */
  D.workBetween = function (a, b, off, hol) {
    var n = D.toDays(b) - D.toDays(a);
    if (n < 0) return 0;
    if (n > 400000) return NaN;
    var c = 0, cur = D.toDays(a);
    for (var i = 0; i <= n; i++, cur++) if (!D.isOff(D.fromDays(cur), off, hol)) c++;
    return c;
  };
  /* move n working days forward (n > 0) or backward (n < 0); the start day itself is not counted */
  D.addWork = function (o, n, off, hol) {
    var step = n < 0 ? -1 : 1, left = Math.abs(n), cur = D.toDays(o), guard = 0;
    while (left > 0 && guard++ < 2000000) { cur += step; if (!D.isOff(D.fromDays(cur), off, hol)) left--; }
    return D.fromDays(cur);
  };
  /* previous working day on or before o */
  D.prevWork = function (o, off, hol) {
    var cur = D.toDays(o), guard = 0;
    while (D.isOff(D.fromDays(cur), off, hol) && guard++ < 1000) cur--;
    return D.fromDays(cur);
  };
  root.ADC_DATES = D;
})(typeof window === 'undefined' ? globalThis : window);
