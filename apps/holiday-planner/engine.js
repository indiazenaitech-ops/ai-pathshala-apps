/* Holiday & Leave Planner 2027. Dates: Central Government list for 2027, DoPT office memorandum F.No. 12/2/2023-JCA of 16 July 2026,
   Annexure I (17 gazetted, Delhi) and Annexure II (32 restricted). Days are numbered from 0 = 1 January 2027. */
(function (root) {
  'use strict';
  /* make(year, days, last): the sums for a year. India: 2027 with its 365 days. Outside India (world.js) days may run on into the next January, so that a break
     over New Year is seen whole; leave is taken only on days before "last". */
  function make(YEAR, DAYS, LAST) {
  const T0 = Date.UTC(YEAR, 0, 1) / 864e5;
  const num = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); if (!m) return -1; const n = Date.UTC(+m[1], m[2] - 1, +m[3]) / 864e5 - T0; return n >= 0 && n < DAYS && iso === new Date((n + T0) * 864e5).toISOString().slice(0, 10) ? n : -1; };
  const iso = (n) => new Date((n + T0) * 864e5).toISOString().slice(0, 10), dow = (n) => new Date((n + T0) * 864e5).getUTCDay(), dom = (n) => new Date((n + T0) * 864e5).getUTCDate(), month = (n) => new Date((n + T0) * 864e5).getUTCMonth();
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 - T0; };
  /* weekly off: '1' Sunday, '2' Saturday + Sunday, '24' Sunday + second and fourth Saturday; or a list of weekdays, 0 = Sunday */
  const weekly = (n, w) => Array.isArray(w) ? w.includes(dow(n)) : dow(n) === 0 || (dow(n) === 6 && (w === '2' || (w === '24' && [2, 4].includes(Math.ceil(dom(n) / 7)))));
  const offDays = (hol, w) => { const h = new Set(hol); return Array.from({ length: DAYS }, (_, n) => (h.has(n) ? 2 : weekly(n, w) ? 1 : 0)); };

  /* breaks that need no leave: at least three days off in a row */
  function free(off, from) { const out = []; for (let a = Math.max(0, from); a < LAST; a++) if (off[a]) { let b = a; while (b + 1 < DAYS && off[b + 1]) b++; if (b - a >= 2) out.push({ a, b, leave: [] }); a = b; } return out; }
  /* the plan: separate breaks, each with a holiday on a working weekday, that together give the most days off for the leave in hand */
  function best(off, w, leave, min, from) {
    from = Math.max(0, from); const L = Math.max(0, Math.min(40, leave)), at = Array.from({ length: DAYS + 2 }, () => []);
    for (let a = from; a < LAST; a++) {
      if (a > from && off[a - 1]) continue; const lv = []; let real = false;
      for (let b = a; b < DAYS && b - a < 16; b++) { if (!off[b]) { if (b >= LAST) break; lv.push(b); } else if (off[b] === 2 && !weekly(b, w)) real = true; if (lv.length > L) break; if (!lv.length || !real || b - a + 1 < min || (b + 1 < DAYS && off[b + 1])) continue; if ((b - a + 1) / lv.length < 2) continue; at[a].push({ a, b, leave: lv.slice() }); }
    }
    /* f[d][l] = [days off, fewest leaves, fewest breaks] from day d with l leaves left */
    const better = (p, q) => p[0] - q[0] || q[1] - p[1] || q[2] - p[2], f = Array.from({ length: DAYS + 2 }, () => Array.from({ length: L + 1 }, () => [0, 0, 0, null]));
    for (let d = DAYS - 1; d >= from; d--) for (let l = 0; l <= L; l++) { let g = f[d + 1][l]; g = [g[0], g[1], g[2], null]; for (const c of at[d]) if (c.leave.length <= l) { const r = f[Math.min(DAYS, c.b + 2)][l - c.leave.length], n = [r[0] + c.b - c.a + 1, r[1] + c.leave.length, r[2] + 1, c]; if (better(n, g) > 0) g = n; } f[d][l] = g; }
    const out = []; let d = from, l = L; while (d < DAYS) { const c = f[d][l][3]; if (c) { out.push(c); l -= c.leave.length; d = c.b + 2; } else d++; } return out;
  }
  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function fold(l) { const e = new TextEncoder(); let out = '', n = 0; for (const ch of l) { const b = e.encode(ch).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; }
  function calendar(events, stamp, maker) {
    const z = (n) => iso(n).replace(/-/g, ''), O = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + (maker || 'AI Pathshala') + '//Holiday Planner//EN', 'CALSCALE:GREGORIAN'];
    events.forEach((x, i) => O.push('BEGIN:VEVENT', 'UID:' + z(x.a) + '-' + i + '@holiday-planner', 'DTSTAMP:' + (stamp || new Date()).toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + z(x.a), 'DTEND;VALUE=DATE:' + z(x.b + 1), 'SUMMARY:' + esc(x.title), 'TRANSP:TRANSPARENT', 'END:VEVENT'));
    O.push('END:VCALENDAR'); return O.map(fold).join('\r\n') + '\r\n';
  }
  return { YEAR, DAYS, num, iso, dow, dom, month, today, weekly, offDays, free, best, calendar };
  }
  const H = make(2027, 365, 365), { YEAR, num } = H;
  /* gazetted; moon = the date can move with the moon */
  const GAZ = [['rep', '01-26'], ['fitr', '03-10', 1], ['holi', '03-23'], ['gfri', '03-26'], ['ram', '04-15'], ['mahv', '04-19'], ['zuha', '05-17', 1], ['budh', '05-20'], ['muh', '06-16', 1], ['ind', '08-15'], ['milad', '08-15', 1], ['jan', '08-25'], ['gan', '10-02'], ['duss', '10-09'], ['diw', '10-29'], ['gnj', '11-14'], ['xmas', '12-25']];
  const RES = [['ny', '01-01'], ['sank', '01-14'], ['pong', '01-15'], ['bas', '02-11'], ['shiv', '02-19'], ['ravi', '02-20'], ['daya', '03-02'], ['jamat', '03-05', 1], ['mshi', '03-06'], ['hdah', '03-22'], ['east', '03-28'], ['ugadi', '04-07'], ['vais', '04-14'], ['bihu', '04-15'], ['tag', '05-09'], ['rath', '07-05'], ['nav', '08-15'], ['rakh', '08-17'], ['gane', '09-04'], ['onam', '09-12'], ['sap', '10-06'], ['ash', '10-07'], ['mnav', '10-08'], ['valm', '10-15'], ['karwa', '10-18'], ['nark', '10-28'], ['gov', '10-30'], ['bhai', '10-31'], ['chh', '11-04'], ['gtb', '11-24'], ['ali', '12-12'], ['xeve', '12-24']];
  const LIST = GAZ.map((x) => ({ id: x[0], d: num(YEAR + '-' + x[1]), moon: !!x[2], g: true })).concat(RES.map((x) => ({ id: x[0], d: num(YEAR + '-' + x[1]), moon: !!x[2], g: false })));
  root.HOLI = Object.assign({ make, LIST }, H);
})(typeof window !== 'undefined' ? window : globalThis);
