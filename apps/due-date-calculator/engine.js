/* Pregnancy Due Date Calculator: the counting (no page, no texts). A day is a whole number: days since 1 January 1970, made from the calendar day of the
   visitor's own clock. So a change of the clocks, a leap year or another time zone cannot move a date.
   280 days from the first day of the last period, 266 from conception, 263 or 261 from the transfer of a 3 or 5 day old embryo (ACOG, Committee Opinion 700). */
(function (root) {
  'use strict';
  const TERM = 280, CONC = 266, OLD = 44 * 7, WAYS = ['lmp', 'conc', 'ivf', 'doc'], CYC = [20, 45], T2 = 14 * 7, T3 = 28 * 7, LAST = 42;
  const num = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); if (!m) return null; const n = Date.UTC(+m[1], m[2] - 1, +m[3]) / 864e5; return iso === new Date(n * 864e5).toISOString().slice(0, 10) ? n : null; };
  const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10), now = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };

  /* the due date. x = days of the cycle (lmp) or age of the embryo in days (ivf) */
  const due = (way, n, x) => (way === 'lmp' ? n + TERM + ((x || 28) - 28) : way === 'conc' ? n + CONC : way === 'ivf' ? n + CONC - (x || 5) : n);
  /* what cannot be right: a day to come, a count of more than 44 weeks, a doctor's date more than 40 weeks away */
  function wrong(way, n, x, today) {
    const start = due(way, n, x) - TERM;
    if (way === 'doc') { if (start > today) return 'far'; } else if (n > today) return 'future';
    return today - start > OLD || (way === 'lmp' && today - n > OLD) ? 'old' : '';
  }
  /* where the day 'today' stands: whole weeks and days since the start of the count */
  function at(edd, today) { const start = edd - TERM, age = today - start; return { edd, start, age, week: Math.floor(age / 7), day: ((age % 7) + 7) % 7, left: edd - today, tri: tri(age) }; }
  const tri = (age) => (age < T2 ? 1 : age < T3 ? 2 : 3);
  /* the first day of every week, 0 to 42 */
  const weeks = (edd) => Array.from({ length: LAST + 1 }, (_, w) => ({ w, a: edd - TERM + w * 7, tri: tri(w * 7) }));

  /* ---------- the calendar file: whole days, no reminders ---------- */
  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function fold(l) { const e = new TextEncoder(); let out = '', n = 0; for (const ch of l) { const b = e.encode(ch).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; }
  /* events: [{ id, day, time '' or 'HH:MM', title }] */
  function calendar(name, events, stamp) {
    const z = (n) => iso(n).replace(/-/g, ''), s = (stamp || new Date()).toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//due-date-calculator//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + esc(name)];
    events.forEach((x) => L.push('BEGIN:VEVENT', 'UID:' + x.id + '@due-date-calculator', 'DTSTAMP:' + s, ...(x.time ? ['DTSTART:' + z(x.day) + 'T' + x.time.replace(':', '') + '00', 'DURATION:PT1H'] : ['DTSTART;VALUE=DATE:' + z(x.day), 'DTEND;VALUE=DATE:' + z(x.day + 1)]),
      'SUMMARY:' + esc(x.title), 'CLASS:PRIVATE', 'TRANSP:' + (x.time ? 'OPAQUE' : 'TRANSPARENT'), 'END:VEVENT'));
    return L.concat('END:VCALENDAR', '').map(fold).join('\r\n');
  }
  root.DUE = { TERM, CONC, WAYS, CYC, LAST, num, iso, now, due, wrong, at, weeks, calendar };
})(typeof window !== 'undefined' ? window : globalThis);
