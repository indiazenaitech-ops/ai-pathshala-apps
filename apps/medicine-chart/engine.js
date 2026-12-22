/* Medicine chart rules: which dose is due on which day, how long the stock lasts, and the calendar file. No page code, no medical advice.
   A medicine: { id, name, who, qty, form, food, slots: [0..3], days: [] = every day or [0..6] (0 = Sunday), from, until: '' or date, stock: null or number, note }. */
(function () {
  'use strict';
  const p2 = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const day = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
  const due = (m, date) => date >= m.from && (!m.until || date <= m.until) && (!m.days.length || m.days.includes(day(date).getDay()));
  /* every dose of a day, in the order of the day: [{ m, slot, key }] */
  const doses = (list, date) => [0, 1, 2, 3].flatMap((slot) => list.filter((m) => m.slots.includes(slot) && due(m, date)).map((m) => ({ m, slot, key: m.id + ':' + slot })));
  const score = (list, ticks, date) => { const all = doses(list, date), t = ticks[date] || []; return [all.filter((d) => t.includes(d.key)).length, all.length]; };
  /* whole days the stock lasts at the usual rate (null = no stock written) */
  function daysLeft(m) { if (m.stock === null) return null; const perDay = m.qty * m.slots.length * (m.days.length || 7) / 7; return perDay > 0 ? Math.max(0, Math.floor(m.stock / perDay + 1e-9)) : null; }

  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function fold(line) { const enc = new TextEncoder(), out = []; let cur = '', n = 0; for (const ch of line) { const b = enc.encode(ch).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } out.push(cur); return out.join('\r\n'); }
  /* one repeating event for all medicines that share the time, the days and the last day. text(m) and slotName(i) come from the page */
  function calendar(list, times, today, text, slotName, stamp) {
    const G = new Map(), BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AI Pathshala//Medicine Chart//EN', 'CALSCALE:GREGORIAN'];
    list.forEach((m) => m.slots.forEach((s) => {
      let first = m.from > today ? m.from : today; for (let i = 0; i < 7 && !due(m, first); i++) first = plus(first, 1);
      if (!due(m, first)) return;
      const k = [s, m.days.join(''), m.until, first, m.who].join('|'); if (!G.has(k)) G.set(k, { s, m, first, all: [] }); G.get(k).all.push(m);
    }));
    let n = 0;
    G.forEach(({ s, m, first, all }) => {
      const at = first.replace(/-/g, '') + 'T' + times[s].replace(':', '') + '00';
      out.push('BEGIN:VEVENT', 'UID:med-' + stamp + '-' + (n++) + '@apnipathshala.ai', 'DTSTAMP:' + stamp, 'DTSTART:' + at, 'DURATION:PT10M',
        'RRULE:FREQ=' + (m.days.length ? 'WEEKLY;BYDAY=' + m.days.map((d) => BY[d]).join(',') : 'DAILY') + (m.until ? ';UNTIL=' + m.until.replace(/-/g, '') + 'T235959' : ''),
        fold('SUMMARY:' + esc((m.who ? m.who + ', ' : '') + slotName(s) + ': ' + all.map((x) => x.name).join(', '))), fold('DESCRIPTION:' + esc(all.map(text).join('\n'))),
        'BEGIN:VALARM', 'ACTION:DISPLAY', fold('DESCRIPTION:' + esc(all.map((x) => x.name).join(', '))), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    });
    return out.concat('END:VCALENDAR', '').join('\r\n');
  }
  window.MedEngine = { iso, day, plus, due, doses, score, daysLeft, calendar };
})();
