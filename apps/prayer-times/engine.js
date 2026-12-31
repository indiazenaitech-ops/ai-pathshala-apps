/* Prayer Times (apps/prayer-times): the sums, without any page. Sun position after Meeus (low precision, about 0.01 degree), prayer times from the angle of the sun,
   clock times of a place from the browser's own time zone tables, Hijri date from the browser's Umm al-Qura calendar, Qibla as the great-circle direction.
   Every time is an instant (milliseconds), so a day on which the clock changes, or an Isha after midnight, comes out right. window.PRAY */
(function () {
  'use strict';
  const R = Math.PI / 180, MIN = 6e4, HOUR = 36e5, DAY = 864e5, KAABA = [21.4225, 39.8262], EDGE = 48;
  const sin = (d) => Math.sin(d * R), cos = (d) => Math.cos(d * R), tan = (d) => Math.tan(d * R), asin = (x) => Math.asin(x) / R, acos = (x) => Math.acos(x) / R, mod = (a, n) => ((a % n) + n) % n;

  /* f, i = degrees of the sun under the horizon at Fajr and Isha; m = Isha so many minutes after Maghrib (r = in Ramadan); g = Maghrib only when the sun is so many degrees down (Iran), else at sunset; add = minutes the authority itself adds: Fajr, sunrise, Zuhr, Asr, Maghrib, Isha */
  const METHODS = {
    karachi: { f: 18, i: 18 }, mwl: { f: 18, i: 17 }, isna: { f: 15, i: 15 }, makkah: { f: 18.5, m: 90, r: 120 }, egypt: { f: 19.5, i: 17.5 },
    turkey: { f: 18, i: 17, add: [0, -7, 5, 4, 7, 0] }, singapore: { f: 20, i: 18 }, uae: { f: 18.2, i: 18.2, add: [0, -3, 3, 3, 3, 0] }, tehran: { f: 17.7, g: 4.5, i: 14 }, own: {}
  };

  /* the sun at an instant: declination in degrees, equation of time in hours */
  function sun(ms) {
    const T = (ms / DAY + 2440587.5 - 2451545) / 36525, L = mod(280.46646 + 36000.76983 * T, 360), M = 357.52911 + 35999.05029 * T, O = 125.04 - 1934.136 * T;
    const C = (1.914602 - 0.004817 * T) * sin(M) + 0.019993 * sin(2 * M) + 0.000289 * sin(3 * M), lam = L + C - 0.00569 - 0.00478 * sin(O), eps = 23.439291 - 0.0130042 * T + 0.00256 * cos(O);
    const ra = Math.atan2(cos(eps) * sin(lam), cos(lam)) / R; return { d: asin(sin(eps) * sin(lam)), e: (mod(L - 0.0057183 - ra + 180, 360) - 180) / 15 };
  }

  /* ---------- clock and calendar of a place ---------- */
  const F = {};
  const fmt = (tz) => F[tz] || (F[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', calendar: 'gregory', numberingSystem: 'latn', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
  function wall(tz, ms) { const p = {}; fmt(tz).formatToParts(new Date(ms)).forEach((x) => { p[x.type] = +x.value; }); return { y: p.year, m: p.month, d: p.day, h: p.hour % 24, i: p.minute }; }
  function offset(tz, ms) { const w = wall(tz, ms); return Math.round((Date.UTC(w.y, w.m - 1, w.d, w.h, w.i) - Math.floor(ms / MIN) * MIN) / MIN); }
  const zoneOK = (tz) => { try { return !!(typeof tz === 'string' && tz && fmt(tz)); } catch (e) { return false; } };
  const num = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY), parts = (n) => { const x = new Date(n * DAY); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), w: x.getUTCDay() }; };
  const today = (tz, ms) => { const w = wall(tz, ms); return num(w.y, w.m, w.d); };

  /* ---------- the times of one day ---------- */
  /* the instant at which the sun is highest on day n (days since 1970) by the calendar of the place */
  function noon(n, p) {
    let t = n * DAY + 12 * HOUR - p.lon / 15 * HOUR; const w = today(p.tz, t); t += (n - w) * DAY;      /* places whose clock runs far ahead of or behind their sun */
    const mid = t; for (let k = 0; k < 3; k++) t = mid - sun(t).e * HOUR; return { t, mid };
  }
  /* the sun reaches the height alt before (-1) or after (1) noon; null = it never does on this day */
  function reach(no, lat, alt, side) {
    let t = no.t; for (let k = 0; k < 6; k++) { const s = sun(t), a = typeof alt === 'function' ? alt(s.d) : alt, c = (sin(a) - sin(lat) * sin(s.d)) / (cos(lat) * cos(s.d)); if (!(c >= -1 && c <= 1)) return null; t = no.mid - s.e * HOUR + side * acos(c) / 15 * HOUR; } return t;
  }
  const up = (n, p, lat) => { const no = noon(n, p); return [reach(no, lat, -0.833, -1), reach(no, lat, -0.833, 1)]; };

  /* o: f, i or m, g, asr (1 or 2), high ('angle' | 'seventh' | 'middle'), add [6 minutes]. Gives t [Fajr, sunrise, Zuhr, Asr, Maghrib, Isha] as instants on whole minutes,
     rule = the night rule was needed for Fajr or Isha, polar = 'down' (the sun does not rise) or 'up' (it does not set), lat = the latitude used then */
  function day(n, p, o) {
    let lat = p.lat, polar = null; const no = noon(n, p);
    if (![n - 1, n, n + 1].every((k) => up(k, p, lat).every((x) => x !== null))) { polar = Math.abs(lat - sun(no.t).d) > 90 ? 'down' : 'up'; const s = Math.sign(lat);
      /* the nearest latitude where it does, less a quarter of a degree: found without steps, so that the times glide from day to day */
      let a = 0, b = Math.abs(lat); for (let i = 0; i < 16; i++) { const c = (a + b) / 2; if ([n - 1, n, n + 1].every((k) => up(k, p, s * c).every((x) => x !== null))) a = c; else b = c; } lat = s * (a - 0.25); }
    const [rise, set] = up(n, p, lat), before = rise - up(n - 1, p, lat)[1], after = up(n + 1, p, lat)[0] - set, part = (a) => (o.high === 'middle' ? 1 / 2 : o.high === 'seventh' ? 1 / 7 : a / 60), hi = Math.abs(lat) >= EDGE; let rule = false;
    let fajr = reach(no, lat, -o.f, -1), isha = o.m ? set + o.m * MIN : reach(no, lat, -o.i, 1);
    if (fajr === null || (hi && rise - fajr > part(o.f) * before)) { fajr = rise - part(o.f) * before; rule = true; }
    if (!o.m && (isha === null || (hi && isha - set > part(o.i) * after))) { isha = set + part(o.i) * after; rule = true; }
    let eve = o.g ? reach(no, lat, -o.g, 1) : set; if (eve === null || (o.g && hi && eve - set > part(o.g) * after)) { eve = set + part(o.g) * after; rule = true; }
    const asr = reach(no, lat, (d) => Math.atan(1 / ((o.asr || 1) + tan(Math.abs(lat - d)))) / R, 1);
    /* whole minutes, as printed timetables do; Zuhr and Maghrib never before the sun is really there */
    const near = (x) => Math.round(x / MIN) * MIN, later = (x) => Math.ceil(x / MIN - 0.05) * MIN, raw = [near(fajr), near(rise), later(no.t), near(asr), later(eve), near(isha)], more = o.add || [];
    return { t: raw.map((x, k) => x + (more[k] || 0) * MIN), rule, polar, lat };
  }

  /* ---------- Hijri ---------- */
  let H = null; try { H = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' }); if (!/umalqura/.test(H.resolvedOptions().calendar)) H = null; } catch (e) { H = null; }
  /* a browser without that calendar: the table calendar, which can be a day off */
  function table(n) { const j = n + 2440588 - 1948440 + 10632, k = Math.floor((j - 1) / 10631); let l = j - 10631 * k + 354; const q = Math.floor((10985 - l) / 5316) * Math.floor(50 * l / 17719) + Math.floor(l / 5670) * Math.floor(43 * l / 15238); l = l - Math.floor((30 - q) / 15) * Math.floor(17719 * q / 50) - Math.floor(q / 16) * Math.floor(15238 * q / 43) + 29; const m = Math.floor(24 * l / 709); return { y: 30 * k + q - 30, m, d: l - Math.floor(709 * m / 24) }; }
  function hijri(n, shift) { n += shift || 0; if (!H) return table(n); const p = {}; H.formatToParts(new Date(n * DAY)).forEach((x) => { p[x.type] = parseInt(x.value, 10); }); return { y: p.year || p.relatedYear, m: p.month, d: p.day }; }
  /* ---- which country, which clock, how many days: used by the tool and by the page quick/islamic-date-today/ ---- */
  /* in South Asia the months mostly begin a day later than in the Saudi calendar */
  const SOUTH_ASIA = ['IN', 'PK', 'BD', 'NP', 'LK'], usual = (cc) => (SOUTH_ASIA.includes(cc) ? -1 : 0);
  /* the days a person added or took away by hand: a whole number from -2 to 2 */
  const byHand = (v) => { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? Math.round(Math.max(-2, Math.min(2, n))) : 0; };
  /* the towns of data.js (window.PLACES) */
  const towns = (W) => W.list.map((x, i) => ({ id: x[0], lat: x[1], lon: x[2], tz: W.zones[x[3]], cc: x[4], i }));
  const near = (list, p) => list.reduce((a, x) => { const d = km(p, x); return !a || d < a.d ? { x, d } : a; }, null), land = (a) => (a.d < 600 ? a.x.cc : '');
  const same = (a, b) => { try { const f = (z) => new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone; return a === b || f(a) === f(b); } catch (e) { return false; } };
  const deviceZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };
  /* the first town of somebody who has not chosen one: by the country chosen on the site ('' = none) and the clock of the device */
  const first = (list, cc, z) => { const here = list.filter((x) => (!cc || x.cc === cc) && same(x.tz, z)); return here[0] || list.find((x) => cc && x.cc === cc) || list.find((x) => same(x.tz, z)) || list[0]; };
  const okPlace = (p) => !!p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 && zoneOK(p.tz);
  /* kept = what the tool keeps ('s' in its store) -> { cc, tz, hand }: the country and the clock the tool works with, and the days moved by hand there */
  function where(list, kept, cc) {
    kept = kept && typeof kept === 'object' ? kept : {}; const h = kept.here, x = kept.town === 'here' && okPlace(h) ? { cc: land(near(list, h)), tz: h.tz } : list.find((y) => y.id === kept.town) || first(list, cc, deviceZone());
    return { cc: x.cc, tz: x.tz, hand: byHand((kept.hs || {})[x.cc]) };
  }
  /* the first day of the Ramadan that is running or comes next */
  function ramadan(n, shift) { let k = n; const h = hijri(k, shift); if (h.m === 9) k -= h.d - 1; else { k += Math.max(0, ((9 - h.m + 12) % 12) * 29 - h.d); while (hijri(k, shift).m !== 9 || hijri(k, shift).d !== 1) k++; } return { from: k, y: hijri(k, shift).y }; }

  /* ---------- Qibla ---------- */
  function qibla(lat, lon) { const d = KAABA[1] - lon; return mod(Math.atan2(sin(d), cos(lat) * tan(KAABA[0]) - sin(lat) * cos(d)) / R, 360); }
  function km(a, b) { const h = Math.pow(sin((b.lat - a.lat) / 2), 2) + cos(a.lat) * cos(b.lat) * Math.pow(sin((b.lon - a.lon) / 2), 2); return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); }
  /* where the sun stands: direction from true north and height, in degrees */
  function sky(ms, p) { const s = sun(ms), h = mod((ms % DAY) / HOUR + p.lon / 15 + s.e, 24) * 15 - 180, a = asin(sin(p.lat) * sin(s.d) + cos(p.lat) * cos(s.d) * cos(h)); return { az: mod(Math.atan2(sin(h), cos(h) * sin(p.lat) - tan(s.d) * cos(p.lat)) / R + 180, 360), alt: a }; }
  /* the minute of day n at which the sun stands exactly over the Qibla direction, not too low and not too high to aim at; null = not on this day */
  function sunAt(n, p) { const q = qibla(p.lat, p.lon), no = noon(n, p).t, gap = (x) => mod(sky(x, p).az - q + 180, 360) - 180; let was = null; for (let t = no - 12 * HOUR; t < no + 12 * HOUR; t += 5 * MIN) { const g = gap(t); if (was !== null && Math.abs(g) < 60 && Math.abs(was) < 60 && (g >= 0) !== (was >= 0)) { let a = t - 5 * MIN, b = t; while (b - a > 5000) { const c = (a + b) / 2; if ((gap(c) >= 0) === (was >= 0)) a = c; else b = c; } const alt = sky(b, p).alt; if (alt > 5 && alt < 75) return b; } was = g; } return null; }

  /* ---------- calendar file ---------- */
  function calendar(list, name) {
    const two = (x) => String(x).padStart(2, '0'), z = (ms) => { const d = new Date(ms); return d.getUTCFullYear() + two(d.getUTCMonth() + 1) + two(d.getUTCDate()) + 'T' + two(d.getUTCHours()) + two(d.getUTCMinutes()) + '00Z'; }, esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/[;,]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n');
    const fold = (s) => { const out = []; let line = '', n = 0; for (const c of s) { const b = c.codePointAt(0) > 0xffff ? 4 : c.codePointAt(0) > 0x7ff ? 3 : c.codePointAt(0) > 0x7f ? 2 : 1; if (n + b > 73) { out.push(line); line = ' '; n = 1; } line += c; n += b; } out.push(line); return out.join('\r\n'); };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//prayer-times//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + esc(name)].concat(...list.map((e) => ['BEGIN:VEVENT', 'UID:prayer-' + z(e.at) + '-' + e.k + '@tools', 'DTSTAMP:' + z(e.at), 'DTSTART:' + z(e.at), 'DTEND:' + z(e.at + 10 * MIN), 'SUMMARY:' + esc(e.title), 'LOCATION:' + esc(e.place), 'DESCRIPTION:' + esc(e.note), 'TRANSP:TRANSPARENT', 'END:VEVENT']), ['END:VCALENDAR', '']).map(fold).join('\r\n');
  }

  window.PRAY = { METHODS, MIN, DAY, day, wall, offset, zoneOK, num, parts, today, hijri, ramadan, qibla, km, sky, sunAt, sun, calendar, usual, byHand, towns, near, land, same, deviceZone, first, okPlace, where };
})();
