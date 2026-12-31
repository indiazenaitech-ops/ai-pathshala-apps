/* The sums of the Time Calculator (no page, no words): window.TCX. A length of time is a whole number of milliseconds, so adding is exact.
   1 min = 60 s, 1 h = 60 min, 1 day = 24 h. */
(function (root) {
  'use strict';
  const SEC = 1000, MIN = 60000, HOUR = 3600000, DAY = 86400000, SIZE = { d: DAY, h: HOUR, m: MIN, s: SEC }, ORDER = 'dhms';
  const TOP = 1e7 * HOUR;        /* the longest single time: 200 of them still add up exactly */
  const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66];
  const HOME = { comma: false };        /* true where a comma is the decimal sign: 1,200 is then 1.2 */

  /* what people type: Hindi, Bengali, Urdu ... digits, long dashes, 1'30" -> plain signs */
  const HALF = { '\u00bc': '.25', '\u00bd': '.5', '\u00be': '.75' };        /* 1½ h */
  const plain = (s) => String(s == null ? '' : s).replace(/(?:(\d)\s*)?([\u00bc-\u00be])/g, (all, d, f) => (d || '0') + HALF[f]).normalize('NFKC').replace(/\d|\p{Nd}/gu, (c) => { const k = c.codePointAt(0), z = ZEROS.find((b) => k >= b && k <= b + 9); return z ? String(k - z) : c; })
    .replace(/[\u2212\u2010-\u2015]/g, '-').replace(/[\u060c\u066c\u3001]/g, ',').replace(/\u066b/g, '.').replace(/\u2236/g, ':').replace(/[\u200b-\u200f\u061c\u2060\u2066-\u2069\ufeff]/g, '')
    .replace(/(\d)\s*(?:''|\u2032\u2032|["\u201c\u201d])/g, '$1 s ').replace(/(\d)\s*['\u2032\u2018\u2019]/g, '$1 m ').replace(/\s+/g, ' ').trim().toLowerCase();

  /* the names of the units in the 12 languages, as people write them */
  const NAMES = {
    d: /^(d|days?|din|दिन|दिवस|দিন|দিবস|દિવસ|ਦਿਨ|ଦିନ|நாள்|நாட்கள்|రోజు.*|ದಿನ.*|ദിവസ.*|دن)$/u,
    h: /^(h|hr|hrs|hours?|std|ghant.*|taas|kalak|घं|घ|घंट.*|घण्ट.*|घन्ट.*|तास.*|ঘ|ঘণ্ট.*|ঘন্ট.*|ઘંટ.*|કલાક.*|ਘੰਟ.*|ଘଣ୍ଟ.*|மணி.*|గం|గంట.*|ಗಂಟೆ.*|മണിക്കൂ.*|گھنٹ.*)$/u,
    m: /^(m|min|mins|minutes?|minat|मि|मिन.*|मिं.*|মি|মিনি.*|મિ|મિનિ.*|ਮਿੰ.*|ਮਿ|ମିନି.*|நிமிட.*|నిమి.*|ನಿಮಿ.*|മിനി.*|منٹ.*)$/u,
    s: /^(s|sec|secs|seconds?|sekand|से|सेकं.*|सेकेंड.*|सेकण्ड.*|সে|সেকে.*|સેક.*|ਸਕਿੰ.*|ਸੈਕਿੰ.*|ସେକେ.*|விநாடி.*|வினாடி.*|సెక.*|ಸೆಕೆ.*|സെക്ക.*|سیکنڈ.*|سیکن.*)$/u
  };
  const FILL = /^(and|aur|और|व|आणि|ও|এবং|আর|અને|ਅਤੇ|ତଥା|ଓ|ଏବଂ|மற்றும்|நேரம்|మరియు|ಮತ್ತು|اور)$/u;
  const unit = (w) => ORDER.split('').find((u) => NAMES[u].test(w)) || '';

  /* one written number: 7.5 · 7,5 · 1,250 · .5 -> { v, int, dec } (the text before and after the point) */
  const number = (w) => {
    w = w.replace(/[.,]+$/, ''); const last = Math.max(w.lastIndexOf('.'), w.lastIndexOf(','));
    if (w.includes('.') && w.includes(',')) w = w.slice(0, last).replace(/[.,]/g, '') + '.' + w.slice(last + 1);
    else if (!HOME.comma && /^\d{1,3}(,\d{2,3})*,\d{3}$/.test(w)) w = w.replace(/,/g, '');
    else w = w.replace(',', '.');
    const m = /^(\d*)(?:\.(\d+))?$/.exec(w); if (!m || (!m[1] && !m[2])) return null; const int = m[1].replace(/^0+(?=\d)/, '') || '0'; return { v: Number(int + '.' + (m[2] || '0')), int, dec: m[2] || '' };
  };
  /* so many units -> ms. A decimal number of hours is rounded to the second (7.3333 h is 7:20:00), of minutes to 1/100 s, of seconds to 1/1000 s */
  const ms = (v, u) => (u === 'd' || u === 'h' ? Math.round(v * SIZE[u] / SEC) * SEC : u === 'm' ? Math.round(v * 6000) * 10 : Math.round(v * SEC));
  const long = (t) => t.replace(/^0+/, '').length > 7;

  /* a:b or a:b:c. two = what two parts are ('h' hours:minutes, 'm' minutes:seconds). A part may be 60 or more (0:75 = 1:15). A point after the last part means seconds. */
  const parts = (p, f, two) => {
    if (p.some(long)) return { bad: 'long' }; const n = p.map((x) => Number(x || 0)), h = p.length === 3 || (two === 'h' && !f), v = p.length === 3 ? n[0] * HOUR + n[1] * MIN + n[2] * SEC : h ? n[0] * HOUR + n[1] * MIN : n[0] * MIN + n[1] * SEC;
    return { ms: v + (f ? Math.round(Number('0.' + f) * SEC) : 0), kind: 'colon' };
  };

  /* what one box says. mode 'h' (1:45 = hours and minutes) or 'm' (minutes and seconds); bare 'm' = a whole number alone is minutes (for the break)
     -> { empty } | { bad: 'text' | 'long', guess } | { ms, minus, kind, guess: other readings to offer } */
  function read(text, mode, bare) {
    let s = plain(text), minus = false; if (!s) return { empty: true }; const g = /^([-+])\s*(.*)$/.exec(s); if (g) { minus = g[1] === '-'; s = g[2]; if (!s) return { empty: true, minus }; }
    const r = value(s, mode, bare); if (!r.guess) r.guess = []; if (!r.bad && r.ms > TOP) return { bad: 'long', guess: [] }; r.minus = minus; return r;
  }
  function value(s, mode, bare) {
    const no = { bad: 'text' }; let m;
    /* 1:45 · 1:45:30 · 1:02.35 · :45 · 1:45 hrs · 3:45 min */
    if ((m = /^(\d*)\s?:\s?(\d*)(?:\s?:\s?(\d*))?(?:[.,](\d{0,9}))?(?:\s?([\p{L}\p{M}]+)\.?)?$/u.exec(s))) {
      const p = [m[1], m[2]]; if (m[3] !== undefined) p.push(m[3]); if (!p.join('') || (m[3] !== undefined && !m[2])) return no; let two = mode; if (m[5]) { two = unit(m[5]); if (two !== 'h' && two !== 'm') return no; } return parts(p, m[4] || '', two);        /* 1::45 is a slip of the finger */
    }
    if ((m = /^(\d+)\.(\d{1,2})\.(\d{1,2})$/.exec(s))) return parts([m[1], m[2], m[3]], '', mode);        /* 1.45.30 */
    if ((m = /^(\d{1,4}) (\d{1,2})(?: (\d{1,2}))?$/.exec(s))) { const r = parts([m[1], m[2]].concat(m[3] ? [m[3]] : []), '', mode); if (!r.bad) r.kind = 'space'; return r; }        /* 1 45: number keyboards have no colon */
    if (/^[\d.,]+$/.test(s)) return alone(s, mode, bare);
    /* 1h 45m · 105 min · 1h45 · 1 घंटा 45 मिनट */
    s = s.replace(/([\p{L}\p{M}]\.?) ?, ?(?=\d)/gu, '$1 ');        /* "1 hour,30 minutes": this comma stands between two parts, it is not the point of ",30" */
    const tok = s.match(/\d[\d.,]*|[.,]\d+|[\p{L}\p{M}]+\.?|\S/gu); let at = -1, sum = 0, n = null, seen = 0;
    for (let w of tok) {
      if (/^[.,]?\d/.test(w)) { if (n) return no; n = number(w); if (!n) return no; if (long(n.int)) return { bad: 'long' }; continue; }
      w = w.replace(/\.$/, ''); if (!n) { if (seen && (FILL.test(w) || w === ',')) continue; return range(s, mode) || no; }
      const u = unit(w), k = ORDER.indexOf(u); if (!u || k <= at) return range(s, mode) || no; sum += ms(n.v, u); at = k; n = null; seen++;
    }
    if (n) { if (!seen || at > 2 || n.dec) return no; sum += ms(n.v, ORDER[at + 1]); }
    return seen ? { ms: sum, kind: 'unit' } : no;
  }
  /* a number without a unit: hours (or minutes where 1:45 means minutes and seconds). 1.45 is a decimal number: 1 hour 27 minutes. What else may be meant is offered beside it */
  function alone(s, mode, bare) {
    const n = number(s); if (!n) return { bad: 'text' }; if (long(n.int)) return { bad: 'long' }; const guess = [], small = mode === 'h' ? ' min' : ' s';
    if (bare && !n.dec) { if (n.v > 0 && n.v < 13) guess.push(n.int + ' h'); return { ms: ms(n.v, 'm'), kind: 'int', guess }; }
    if (n.dec) { if (n.dec.length === 2 && Number(n.dec) < 60) guess.push(n.int + ':' + n.dec); }
    else { if (/^\d{3,4}$/.test(n.int) && Number(n.int.slice(-2)) < 60) guess.push(n.int.slice(0, -2) + ':' + n.int.slice(-2)); if (n.v > (mode === 'h' ? 12 : 19)) guess.push(n.int + small); }
    return { ms: ms(n.v, mode === 'h' || bare ? 'h' : 'm'), kind: n.dec ? 'dec' : 'int', guess };
  }
  /* 9:00-17:30 is not a length: offer the time between the two */
  function range(s, mode) {
    const p = s.split(/\s?(?:-|\bto\b)\s?/); if (p.length !== 2) return null; const a = clock(p[0], 0, true), b = clock(p[1], 0, true); if (a.bad || b.bad || a.empty || b.empty) return null;
    let d = b.ms - a.ms; if (d < 0) d += !a.sure && !b.sure && d >= -DAY / 2 && b.ms < DAY / 2 ? DAY / 2 : DAY; return d > 0 ? { bad: 'text', guess: [mode === 'm' ? full(d) : show(d, 'h')] } : null;
  }

  /* a time of day: 9:30 · 9.30 · 930 · 21:30 · 9:30 pm. pm = the chosen half of the day (12-hour clock), h24 = 24-hour clock
     -> { ms since midnight, half: 0 or 1, forced: the text itself says which half } */
  function clock(text, pm, h24) {
    let s = plain(text), half = null, m; if (!s) return { empty: true }; if (/[\u00bc-\u00be]/.test(text)) return { bad: 'clock' }; if ((m = /^([\d:.,\s]*\d)\s*([ap])\.?\s?(?:m\.?)?$/.exec(s))) { half = m[2] === 'p' ? 1 : 0; s = m[1].trim(); }
    if ((m = /^(\d{1,2})$/.exec(s))) m = [0, m[1], 0, 0]; else if ((m = /^(\d{1,2})(\d{2})$/.exec(s))) m = [0, m[1], m[2], 0]; else if (!(m = /^(\d{1,2})[:.,\s]+(\d{1,2})(?:[:.,\s]+(\d{1,2}))?$/.exec(s)) && !(m = /^(\d{1,2})[:.]$/.exec(s))) return { bad: 'clock' };
    let h = Number(m[1]); const mi = Number(m[2] || 0), se = Number(m[3] || 0); if (h > 24 || mi > 59 || se > 59 || (h === 24 && mi + se > 0) || (half !== null && (h > 12 || h < 1))) return { bad: 'clock' };
    let sure = half !== null; if (h > 12 || h === 0) sure = true; else if (sure || !h24) h = (h % 12) + 12 * (sure ? half : pm ? 1 : 0); h %= 24;
    return { ms: h * HOUR + mi * MIN + se * SEC, half: h > 11 ? 1 : 0, forced: sure, sure };
  }
  /* a moment of the day as written on a clock; days = how many midnights lie between */
  const day = (v) => ({ ms: ((v % DAY) + DAY) % DAY, days: Math.floor(v / DAY) });
  const face = (v, h24) => { const p = split(day(v).ms), h = h24 ? p.h : p.h % 12 || 12; return h + ':' + two(p.m) + (p.s ? ':' + secs(p.s) : ''); };

  const two = (n) => String(n).padStart(2, '0'), secs = (s) => (s < 10 ? '0' : '') + s;
  const split = (v) => { const a = Math.abs(v); return { minus: v < 0, h: Math.floor(a / HOUR), m: Math.floor((a % HOUR) / MIN), s: (a % MIN) / SEC }; };
  const full = (v) => { const p = split(v); return (p.minus ? '\u2212' : '') + p.h + ':' + two(p.m) + ':' + secs(p.s); };
  /* 4:15 or 4:15:30 where hours are counted, 8:05 or 1:08:05 where minutes are */
  const show = (v, mode) => { const p = split(v); return (p.minus ? '\u2212' : '') + (mode === 'm' && !p.h ? p.m + ':' + secs(p.s) : p.h + ':' + two(p.m) + (p.s || mode === 'm' ? ':' + secs(p.s) : '')); };
  /* four places: enough to get every whole second back */
  const dec = (v, u) => Math.round((v / SIZE[u]) * 1e4) / 1e4 || 0;
  const near = (v, mode) => { const to = mode === 'm' ? 10 : SEC, r = Math.round(v / to) * to || 0; return { ms: r, about: Math.abs(r - v) > 1e-6 }; };

  /* adding and taking away in columns, as taught at school: carry or borrow 60 */
  const cols = (v) => { const p = split(v); return { h: p.h, m: p.m, s: Math.round(p.s * SEC) }; };
  function adding(list) {
    const rows = list.map(cols), raw = rows.reduce((a, r) => ({ h: a.h + r.h, m: a.m + r.m, s: a.s + r.s }), { h: 0, m: 0, s: 0 }), carry = []; let { h, m, s } = raw;
    if (s >= MIN) { const k = Math.floor(s / MIN); carry.push({ u: 's', n: s, up: k, left: s % MIN }); m += k; s %= MIN; }
    if (m >= 60) { const k = Math.floor(m / 60); carry.push({ u: 'm', n: m, up: k, left: m % 60 }); h += k; m %= 60; }
    return { rows, raw, carry, out: { h, m, s } };
  }
  function taking(a, b) {        /* a is not smaller than b */
    const A = cols(a), B = cols(b), borrow = []; let { h, m, s } = A;
    if (s < B.s) { if (m === 0) { h--; m = 60; borrow.push({ u: '0' }); } borrow.push({ u: 's', a: s, b: B.s, c: s + MIN }); m--; s += MIN; }
    if (m < B.m) { borrow.push({ u: 'm', a: m, b: B.m, c: m + 60 }); h--; m += 60; }
    return { a: A, b: B, borrow, mid: { h, m, s }, out: { h: h - B.h, m: m - B.m, s: s - B.s } };
  }

  /* a pasted column or a typed list, one time in a line, with or without a name: "Monday <tab> 7:45", "Intro 3:45", "3:45 Intro", "1:45, 2:30, 0:50"
     -> { items: [{ minus, t, n }], skipped: lines with words but no time } */
  const tidy = (w) => w.replace(/^[\s([{|;,:\u2013\u2014-]+|[\s)\]}|;,:\u2013\u2014-]+$/g, ''), good = (r) => !r.empty && !r.bad, bareKind = (r) => /^(int|dec|space)$/.test(r.kind);
  const strip = (t) => String(t).trim().replace(/^[-+\u2212\u2010-\u2015]\s*/, '').replace(/^\(|\)$/g, '').trim();
  function column(text, mode) {
    const items = []; let skipped = 0; const put = (t, r, n) => items.push({ minus: !!r.minus, t: strip(t).slice(0, 40), n: (n || '').replace(/\s+/g, ' ').trim().slice(0, 60) });
    for (const line of String(text == null ? '' : text).split(/\r\n|\r|\n/)) {
      const row = line.trim(); if (!row) continue; const one = row.replace(/^\((.*)\)$/, '$1'), r = read(one, mode); if (good(r)) { put(one, r, ''); continue; }
      const cells = row.includes('\t') ? row.split('\t') : /[;|]/.test(row) ? row.split(/[;|]/) : row.includes(',') ? row.split(',') : null;
      if (cells) {
        const c = cells.map((x) => x.trim().replace(/^"|"$/g, '')), rs = c.map((x) => read(x, mode)), full = c.map((x, i) => i).filter((i) => c[i]);
        if (full.length > 1 && full.every((i) => good(rs[i])) && !row.includes('\t')) { full.forEach((i) => put(c[i], rs[i], '')); continue; }
        let at = -1; full.forEach((i) => { if (good(rs[i]) && !bareKind(rs[i])) at = i; }); if (at < 0) full.forEach((i) => { if (good(rs[i])) at = i; });
        if (at >= 0 && (row.includes('\t') || !bareKind(rs[at]) || full.length === 2)) { put(c[at], rs[at], c.filter((x, i) => i !== at).join(' ')); continue; }
      }
      const w = row.split(/\s+/); let hit = null;
      /* several times in one line, with + and - between them */
      if (/^[\d:.,+\s\u2212-]+$/.test(row)) { const l = row.replace(/([-+\u2212])\s*/g, ' $1').split(/[\s,]+/).filter(Boolean), rs = l.map((x) => read(x, mode)); if (rs.every(good)) { l.forEach((x, i) => put(x, rs[i], '')); continue; } }
      for (let k = 1; k < w.length && !hit; k++) { const t = tail(w.slice(k).join(' ')), x = read(t, mode); if (good(x) && !bareKind(x)) hit = [t, x, tidy(w.slice(0, k).join(' '))]; }
      for (let k = w.length - 1; k > 0 && !hit; k--) { const t = tail(w.slice(0, k).join(' ')), x = read(t, mode); if (good(x) && !bareKind(x)) hit = [t, x, tidy(w.slice(k).join(' '))]; }
      if (hit) put(...hit); else skipped++;
    }
    return { items, skipped };
  }
  const tail = (t) => (/^[-\u2212\u2010-\u2015]\s/.test(t) ? '' : t.replace(/^[(\[]+|[)\],;]+$/g, ''));        /* "Intro - 3:45": this dash is not a minus (the next, shorter piece is the time) */

  root.TCX = { SEC, MIN, HOUR, DAY, HOME, plain, number: (x) => number(plain(x)), read, clock, day, face, split, show, full, dec, near, adding, taking, column, unit };
})(window);
