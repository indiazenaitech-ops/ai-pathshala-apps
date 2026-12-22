/* Child Vaccination Dates: the National Immunisation Schedule (Government of India, PIB document of 17 March 2026,
   static.pib.gov.in/WriteReadData/specificdocs/documents/2026/mar/doc2026320830601.pdf) and the date rules. Days are whole numbers since 1 Jan 1970. */
(function (root) {
  'use strict';
  const num = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); if (!m) return null; const n = Date.UTC(+m[1], m[2] - 1, +m[3]) / 864e5; return iso === new Date(n * 864e5).toISOString().slice(0, 10) ? n : null; };
  const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10), now = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
  /* the same day k months later; 31 January + 1 month = the last day of February */
  const months = (n, k) => { const d = new Date(n * 864e5), y = d.getUTCFullYear(), m = d.getUTCMonth() + k; return Date.UTC(y, m, Math.min(d.getUTCDate(), new Date(Date.UTC(y, m + 1, 0)).getUTCDate())) / 864e5; };
  const w = (k) => (b) => b + 7 * k, mo = (k) => (b) => months(b, k), week = (k) => (b) => b + 7 * k + 7;
  /* [code, name as on the card, meaning, only some children]; r = the schedule gives a range of ages */
  const PLAN = [
    { k: 'birth', from: w(0), to: week(0), v: [['bcg', 'BCG', 'bcg'], ['opv0', 'OPV-0', 'opv'], ['hepb', 'Hepatitis B', 'hep']] },
    { k: '6w', from: w(6), to: week(6), v: [['opv1', 'OPV-1', 'opv'], ['pen1', 'Pentavalent-1', 'pen'], ['rvv1', 'Rotavirus-1', 'rvv'], ['ipv1', 'fIPV-1', 'ipv'], ['pcv1', 'PCV-1', 'pcv']] },
    { k: '10w', from: w(10), to: week(10), v: [['opv2', 'OPV-2', 'opv'], ['pen2', 'Pentavalent-2', 'pen'], ['rvv2', 'Rotavirus-2', 'rvv']] },
    { k: '14w', from: w(14), to: week(14), v: [['opv3', 'OPV-3', 'opv'], ['pen3', 'Pentavalent-3', 'pen'], ['ipv2', 'fIPV-2', 'ipv'], ['rvv3', 'Rotavirus-3', 'rvv'], ['pcv2', 'PCV-2', 'pcv']] },
    { k: '9m', r: 1, from: mo(9), to: mo(12), v: [['mr1', 'MR-1', 'mr'], ['je1', 'JE-1', 'je', 1], ['pcvb', 'PCV Booster', 'pcv']] },
    { k: '16m', r: 1, from: mo(16), to: mo(24), v: [['mr2', 'MR-2', 'mr'], ['je2', 'JE-2', 'je', 1], ['dptb1', 'DPT Booster-1', 'dpt'], ['opvb', 'OPV Booster', 'opv']] },
    { k: '5y', r: 1, from: mo(60), to: mo(72), v: [['dptb2', 'DPT Booster-2', 'dpt']] },
    { k: '10y', from: mo(120), to: (b) => months(b, 132) - 1, v: [['td10', 'Td', 'td']] },
    { k: '14y', from: mo(168), to: (b) => months(b, 180) - 1, v: [['hpv', 'HPV', 'hpv', 1]] },
    { k: '16y', from: mo(192), to: (b) => months(b, 204) - 1, v: [['td16', 'Td', 'td']] }
  ];
  const CODES = PLAN.flatMap((g) => g.v.map((x) => x[0]));
  /* state of a visit: done, soon (not yet), now, late; '' = passed, but only some children need it */
  function plan(birth, got, today) {
    return PLAN.map((g) => {
      const a = g.from(birth), b = g.to(birth), must = g.v.filter((x) => !x[3]), left = must.filter((x) => !got.includes(x[0])), full = g.v.every((x) => got.includes(x[0]));
      const st = full || (must.length && !left.length) ? 'done' : today < a ? 'soon' : today <= b ? 'now' : left.length ? 'late' : '';
      return { k: g.k, a, b, r: !!g.r, v: g.v, st, opt: !must.length };
    });
  }
  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function fold(l) { const e = new TextEncoder(); let out = '', n = 0; for (const ch of l) { const b = e.encode(ch).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; }
  /* events: [{id, day, title, note}] -> calendar file with a reminder at 9 in the morning of the day before */
  function calendar(events, stamp) {
    const z = (n) => iso(n).replace(/-/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AI Pathshala//Child Vaccination Dates//EN', 'CALSCALE:GREGORIAN'];
    events.forEach((x) => L.push('BEGIN:VEVENT', 'UID:' + x.id + '@vaccine-dates', 'DTSTAMP:' + (stamp || new Date()).toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + z(x.day), 'DTEND;VALUE=DATE:' + z(x.day + 1), 'SUMMARY:' + esc(x.title), 'DESCRIPTION:' + esc(x.note), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(x.title), 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT'));
    L.push('END:VCALENDAR'); return L.map(fold).join('\r\n') + '\r\n';
  }
  root.VACC = { num, iso, now, months, PLAN, CODES, plan, calendar };
})(typeof window !== 'undefined' ? window : globalThis);
