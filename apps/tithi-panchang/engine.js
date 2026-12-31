/* Tithi & Panchang (apps/tithi-panchang): the sums, without any page. window.PAN
   Sun: Earth's place from the VSOP87 series (the larger terms), aberration. Moon: the 120 terms of Meeus, Astronomical Algorithms, chapter 47. Both within a few seconds of arc,
   so the end of a tithi is right to well under a minute; tested against published times of new and full moons and printed almanacs (tools/tests/tithi-panchang.test.js).
   Nutation is left out of the two longitudes: a tithi is their difference, and the starting point of the nakshatras (Lahiri) is counted from the mean equinox as well.
   Every time is an instant (milliseconds), so clock changes, a moonrise after midnight and a tithi that ends the day after tomorrow come out right. */
(function () {
  'use strict';
  const R = Math.PI / 180, MIN = 6e4, HOUR = 36e5, DAY = 864e5, DAWN = 96 * MIN;
  const sin = (d) => Math.sin(d * R), cos = (d) => Math.cos(d * R), mod = (a, n) => ((a % n) + n) % n, wrap = (a) => mod(a + 180, 360) - 180;

  /* ---------- time ---------- */
  /* Delta T in seconds: observed values, later years a gentle guess (one second moves nothing here) */
  const DT = [[1900, -2.7], [1910, 10.4], [1920, 21.1], [1930, 24], [1940, 24.3], [1950, 29.1], [1960, 33.1], [1970, 40.2], [1980, 50.5], [1990, 56.9], [2000, 63.8], [2005, 64.7], [2010, 66.1], [2015, 67.6], [2020, 69.4], [2026, 69.1], [2050, 76], [2110, 130]];
  function deltaT(y) { let i = 1; while (i < DT.length - 1 && y > DT[i][0]) i++; const a = DT[i - 1], b = DT[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); }
  /* centuries from J2000 in the even time of the planets */
  const cent = (ms) => { const T = (ms / DAY - 10957.5) / 36525; return T + deltaT(2000 + T * 100) / 3155760000; };

  /* ---------- sun ---------- */
  const L0 = [175347046, 0, 0, 3341656, 4.6692568, 6283.07585, 34894, 4.6261, 12566.1517, 3497, 2.7441, 5753.3849, 3418, 2.8289, 3.5231, 3136, 3.6277, 77713.7715, 2676, 4.4181, 7860.4194, 2343, 6.1352, 3930.2097, 1324, 0.7425, 11506.7698, 1273, 2.0371, 529.691, 1199, 1.1096, 1577.3435, 990, 5.233, 5884.927, 902, 2.045, 26.298, 857, 3.508, 398.149, 780, 1.179, 5223.694, 753, 2.533, 5507.553, 505, 4.583, 18849.228, 492, 4.205, 775.523, 357, 2.92, 0.067, 317, 5.849, 11790.629, 284, 1.899, 796.298, 271, 0.315, 10977.079, 243, 0.345, 5486.778, 206, 4.806, 2544.314, 205, 1.869, 5573.143, 202, 2.458, 6069.777, 156, 0.833, 213.299, 132, 3.411, 2942.463, 126, 1.083, 20.775, 115, 0.645, 0.98, 103, 0.636, 4694.003, 102, 0.976, 15720.839, 102, 4.267, 7.114, 99, 6.21, 2146.17, 98, 0.68, 155.42, 86, 5.98, 161000.69, 85, 1.3, 6275.96, 85, 3.67, 71430.7, 80, 1.81, 17260.15];
  const L1 = [628331966747, 0, 0, 206059, 2.678235, 6283.07585, 4303, 2.6351, 12566.1517, 425, 1.59, 3.523, 119, 5.796, 26.298, 109, 2.966, 1577.344, 93, 2.59, 18849.23, 72, 1.14, 529.69, 68, 1.87, 398.15, 67, 4.41, 5507.55, 59, 2.89, 5223.69, 56, 2.17, 155.42], L2 = [52919, 0, 0, 8720, 1.0721, 6283.0758, 309, 0.867, 12566.152];
  const sum = (l, t) => { let s = 0; for (let i = 0; i < l.length; i += 3) s += l[i] * Math.cos(l[i + 1] + l[i + 2] * t); return s; };
  /* longitude of the sun from the mean equinox of the day, degrees (not brought under 360) */
  function sunLon(T) { const t = T / 10, g = 357.52911 + 35999.05029 * T; return (sum(L0, t) + t * (sum(L1, t) + t * (sum(L2, t) + 289 * t * Math.cos(5.844 + 6283.076 * t)))) / 1e8 / R + 180 - 0.09033 / 3600 - 20.4898 / 3600 * (1 + 0.0167 * cos(g)); }

  /* ---------- moon ---------- */
  /* D, M, M', F, longitude (millionths of a degree), distance (metres) */
  const LR = [0, 0, 1, 0, 6288774, -20905355, 2, 0, -1, 0, 1274027, -3699111, 2, 0, 0, 0, 658314, -2955968, 0, 0, 2, 0, 213618, -569925, 0, 1, 0, 0, -185116, 48888, 0, 0, 0, 2, -114332, -3149, 2, 0, -2, 0, 58793, 246158, 2, -1, -1, 0, 57066, -152138, 2, 0, 1, 0, 53322, -170733, 2, -1, 0, 0, 45758, -204586,
    0, 1, -1, 0, -40923, -129620, 1, 0, 0, 0, -34720, 108743, 0, 1, 1, 0, -30383, 104755, 2, 0, 0, -2, 15327, 10321, 0, 0, 1, 2, -12528, 0, 0, 0, 1, -2, 10980, 79661, 4, 0, -1, 0, 10675, -34782, 0, 0, 3, 0, 10034, -23210, 4, 0, -2, 0, 8548, -21636, 2, 1, -1, 0, -7888, 24208,
    2, 1, 0, 0, -6766, 30824, 1, 0, -1, 0, -5163, -8379, 1, 1, 0, 0, 4987, -16675, 2, -1, 1, 0, 4036, -12831, 2, 0, 2, 0, 3994, -10445, 4, 0, 0, 0, 3861, -11650, 2, 0, -3, 0, 3665, 14403, 0, 1, -2, 0, -2689, -7003, 2, 0, -1, 2, -2602, 0, 2, -1, -2, 0, 2390, 10056,
    1, 0, 1, 0, -2348, 6322, 2, -2, 0, 0, 2236, -9884, 0, 1, 2, 0, -2120, 5751, 0, 2, 0, 0, -2069, 0, 2, -2, -1, 0, 2048, -4950, 2, 0, 1, -2, -1773, 4130, 2, 0, 0, 2, -1595, 0, 4, -1, -1, 0, 1215, -3958, 0, 0, 2, 2, -1110, 0, 3, 0, -1, 0, -892, 3258,
    2, 1, 1, 0, -810, 2616, 4, -1, -2, 0, 759, -1897, 0, 2, -1, 0, -713, -2117, 2, 2, -1, 0, -700, 2354, 2, 1, -2, 0, 691, 0, 2, -1, 0, -2, 596, 0, 4, 0, 1, 0, 549, -1423, 0, 0, 4, 0, 537, -1117, 4, -1, 0, 0, 520, -1571, 1, 0, -2, 0, -487, -1739,
    2, 1, 0, -2, -399, 0, 0, 0, 2, -2, -381, -4421, 1, 1, 1, 0, 351, 0, 3, 0, -2, 0, -340, 0, 4, 0, -3, 0, 330, 0, 2, -1, 2, 0, 327, 0, 0, 2, 1, 0, -323, 1165, 1, 1, -1, 0, 299, 0, 2, 0, 3, 0, 294, 0, 2, 0, -1, -2, 0, 8752];
  /* D, M, M', F, latitude (millionths of a degree) */
  const B = [0, 0, 0, 1, 5128122, 0, 0, 1, 1, 280602, 0, 0, 1, -1, 277693, 2, 0, 0, -1, 173237, 2, 0, -1, 1, 55413, 2, 0, -1, -1, 46271, 2, 0, 0, 1, 32573, 0, 0, 2, 1, 17198, 2, 0, 1, -1, 9266, 0, 0, 2, -1, 8822, 2, -1, 0, -1, 8216, 2, 0, -2, -1, 4324, 2, 0, 1, 1, 4200, 2, 1, 0, -1, -3359, 2, -1, -1, 1, 2463,
    2, -1, 0, 1, 2211, 2, -1, -1, -1, 2065, 0, 1, -1, -1, -1870, 4, 0, -1, -1, 1828, 0, 1, 0, 1, -1794, 0, 0, 0, 3, -1749, 0, 1, -1, 1, -1565, 1, 0, 0, 1, -1491, 0, 1, 1, 1, -1475, 0, 1, 1, -1, -1410, 0, 1, 0, -1, -1344, 1, 0, 0, -1, -1335, 0, 0, 3, 1, 1107, 4, 0, 0, -1, 1021, 4, 0, -1, 1, 833,
    0, 0, 1, -3, 777, 4, 0, -2, 1, 671, 2, 0, 0, -3, 607, 2, 0, 2, -1, 596, 2, -1, 1, -1, 491, 2, 0, -2, 1, -451, 0, 0, 3, -1, 439, 2, 0, 2, 1, 422, 2, 0, -3, -1, 421, 2, 1, -1, 1, -366, 2, 1, 0, 1, -351, 4, 0, 0, 1, 331, 2, -1, 1, 1, 315, 2, -2, 0, -1, 302, 0, 0, 1, 3, -283];
  const angles = (T) => ({ L: 218.3164477 + T * (481267.88123421 + T * (-0.0015786 + T / 538841)), D: 297.8501921 + T * (445267.1114034 + T * (-0.0018819 + T / 545868)), M: 357.5291092 + T * (35999.0502909 - T * 0.0001536), N: 134.9633964 + T * (477198.8675055 + T * (0.0087414 + T / 69699)), F: 93.272095 + T * (483202.0175233 - T * 0.0036539), E: 1 - T * (0.002516 + T * 0.0000074) });
  const pow = (E, m) => (m === 1 || m === -1 ? E : m === 2 || m === -2 ? E * E : 1);
  /* longitude of the moon from the mean equinox of the day, degrees (runs on, not brought under 360) */
  function moonLon(T, a) { a = a || angles(T); let s = 3958 * sin(119.75 + 131.849 * T) + 1962 * sin(a.L - a.F) + 318 * sin(53.09 + 479264.29 * T); for (let i = 0; i < LR.length; i += 6) if (LR[i + 4]) s += LR[i + 4] * pow(a.E, LR[i + 1]) * sin(LR[i] * a.D + LR[i + 1] * a.M + LR[i + 2] * a.N + LR[i + 3] * a.F); return a.L + s / 1e6; }
  function moon(T) {
    const a = angles(T), A1 = 119.75 + 131.849 * T; let b = -2235 * sin(a.L) + 382 * sin(313.45 + 481266.484 * T) + 175 * (sin(A1 - a.F) + sin(A1 + a.F)) + 127 * sin(a.L - a.N) - 115 * sin(a.L + a.N), r = 0;
    for (let i = 0; i < B.length; i += 5) b += B[i + 4] * pow(a.E, B[i + 1]) * sin(B[i] * a.D + B[i + 1] * a.M + B[i + 2] * a.N + B[i + 3] * a.F); for (let i = 0; i < LR.length; i += 6) if (LR[i + 5]) r += LR[i + 5] * pow(a.E, LR[i + 1]) * cos(LR[i] * a.D + LR[i + 1] * a.M + LR[i + 2] * a.N + LR[i + 3] * a.F);
    return { lon: moonLon(T, a), lat: b / 1e6, km: 385000.56 + r / 1000 };
  }

  /* ---------- tithi, nakshatra, sign of the sun: numbers that run on, so "the next one" is always plus one ---------- */
  /* how far the moon has moved away from the sun, counted on from the year 2000 without a break */
  const apart = (ms) => { const T = cent(ms), a = angles(T); return a.D + wrap(moonLon(T, a) - sunLon(T) - a.D); };
  /* Lahiri: 23 degrees 51 minutes 25.5 seconds on 1 January 2000, then with the precession */
  const lahiri = (T) => 23.857092 + T * (1.3969713 + T * 0.0003086), starMoon = (ms) => { const T = cent(ms); return moonLon(T) - lahiri(T); }, starSun = (ms) => { const T = cent(ms); return mod(sunLon(T) - lahiri(T), 360); };
  const tithiAt = (ms) => Math.floor(apart(ms) / 12), nakAt = (ms) => Math.floor(starMoon(ms) * 3 / 40);
  /* the instant at which f, growing by "rate" degrees a day, reaches "goal" */
  function meet(f, goal, t, rate) { for (let i = 0; i < 12; i++) { const s = (goal - f(t)) / rate * DAY; t += s; if (Math.abs(s) < 500) break; } return t; }
  const TS = new Map(), NS = new Map(), J2000 = 10957.5 * DAY;
  const keep = (m, k, f) => { let v = m.get(k); if (v === undefined) { if (m.size > 6000) m.clear(); v = f(); m.set(k, v); } return v; };
  const tithi = (n) => keep(TS, n, () => meet(apart, n * 12, J2000 + (n * 12 - 297.85) / 12.190749 * DAY, 12.19)), nak = (n) => keep(NS, n, () => meet(starMoon, n * 40 / 3, J2000 + (n * 40 / 3 - 194.4593) / 13.176358 * DAY, 13.18));
  /* k: 0 = Shukla 1 ... 14 = Purnima, 15 = Krishna 1 ... 29 = Amavasya; moon = number of the month since 2000 */
  const T = (n) => ({ n, k: mod(n, 30), moon: Math.floor(n / 30), from: tithi(n), to: tithi(n + 1) });

  /* ---------- the face of the moon ---------- */
  /* how it looks at an instant: a = degrees past the new moon (0 to 360), lit = the lit share (0 to 1), left = the light is on the left (seen from north of the equator: while it wanes; from the south the other way round),
     d = the lit part as a path in a circle of radius 40 around 0,0 with its light on the right: turned over (scale -1 1) when "left" is true */
  function face(ms, south) {
    const a = mod(apart(ms), 360), b = a > 180 ? 360 - a : a, rx = Math.abs(Math.cos(b * Math.PI / 180)) * 40;
    return { a, lit: (1 - cos(b)) / 2, left: (a > 180) !== !!south, d: 'M0 -40 A40 40 0 0 1 0 40 A' + rx.toFixed(2) + ' 40 0 0 ' + (b < 90 ? 0 : 1) + ' 0 -40 Z' };
  }
  /* its name: 0 new moon, 1 growing crescent, 2 first quarter, 3 growing, more than half, 4 full moon, 5 waning, more than half, 6 last quarter, 7 waning crescent.
     The four that are only a moment give their name to the twelve hours before and after it */
  function phase(ms) { const q = Math.round(apart(ms) / 90), at = tithi(q * 7.5), k = mod(q, 4); return Math.abs(ms - at) <= 12 * HOUR ? k * 2 : mod(Math.floor(apart(ms) / 90), 4) * 2 + 1; }
  /* the first new moon (full = false) or full moon after an instant */
  function nextMoon(ms, full) { let n = Math.floor(apart(ms) / 360) * 30 + (full ? 15 : 0); while (tithi(n) <= ms) n += 30; return tithi(n); }

  /* ---------- months and years ---------- */
  const MS = new Map();
  /* the month that begins at new moon number q: m 0 = Chaitra ... 11 = Phalguna; it takes the name of the sign the sun enters in it, and is an extra month when the sun enters none; two = the sun enters two signs, so the month stands for the next one as well (1963, 1983).
     The year begins with the ordinary Chaitra, not with an extra one before it (2029: 14 April) */
  function month(q) { return keep(MS, q, () => { const a = tithi(q * 30), b = tithi(q * 30 + 30), sign = (x) => Math.floor(starSun(x) / 30), s = sign(a), extra = s === sign(b), d = new Date(a), m = (s + 1) % 12, old = m ? m > 8 && d.getUTCMonth() < 9 : extra; return { q, m, extra, two: mod(sign(b) - s, 12) === 2, from: a, to: b, shaka: d.getUTCFullYear() - (old ? 79 : 78) }; }); }
  /* o: 'north' (month ends at full moon), 'south' (at new moon), 'gujarat' (at new moon, year from Kartik) */
  function named(t, way) { const a = month(t.moon), later = way === 'north' && t.k > 14 && !a.extra; return { m: later ? (a.m + 1) % 12 : a.m, extra: later ? false : a.extra, shaka: a.shaka, vikram: a.shaka + (way === 'gujarat' && a.m < 7 ? 134 : 135) }; }

  /* ---------- clock and calendar of a place ---------- */
  const F = {};
  const fmt = (tz) => F[tz] || (F[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', calendar: 'gregory', numberingSystem: 'latn', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
  function wall(tz, ms) { const p = {}; fmt(tz).formatToParts(new Date(ms)).forEach((x) => { p[x.type] = +x.value; }); return { y: p.year, m: p.month, d: p.day, h: p.hour % 24, i: p.minute }; }
  function offset(tz, ms) { const w = wall(tz, ms); return Math.round((Date.UTC(w.y, w.m - 1, w.d, w.h, w.i) - Math.floor(ms / MIN) * MIN) / MIN); }
  const zoneOK = (tz) => { try { return !!(typeof tz === 'string' && tz && fmt(tz)); } catch (e) { return false; } };
  const num = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY), parts = (n) => { const x = new Date(n * DAY); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), w: x.getUTCDay() }; };
  const today = (tz, ms) => { const w = wall(tz, ms); return num(w.y, w.m, w.d); };
  /* the instant of a clock time on day n (minutes after midnight) */
  function instant(n, min, tz) { const u = n * DAY + min * MIN; let t = u - offset(tz, u) * MIN; t = u - offset(tz, t) * MIN; return t; }

  /* ---------- rising and setting ---------- */
  /* right ascension and declination (degrees) of something at a longitude and latitude on the sky */
  function place(T, lon, lat) {
    const O = 125.04452 - 1934.136261 * T, L = 280.4665 + 36000.7698 * T, dp = (-17.2 * sin(O) - 1.32 * sin(2 * L) + 0.21 * sin(2 * O)) / 3600, e = 23.439291 - 0.0130042 * T + (9.2 * cos(O) + 0.57 * cos(2 * L)) / 3600, l = lon + dp, t = Math.tan(lat * R);
    return { ra: Math.atan2(sin(l) * cos(e) - t * sin(e), cos(l)) / R, d: Math.asin(sin(lat) * cos(e) + cos(lat) * sin(e) * sin(l)) / R, eq: dp * cos(e) };
  }
  const turn = (ms) => 280.46061837 + 360.98564736629 * (ms / DAY - 10957.5);
  function sunAt(ms) { const T = cent(ms), l = sunLon(T), q = place(T, l, 0); return { d: q.d, h: (lon) => wrap(turn(ms) + q.eq + lon - q.ra) }; }
  /* the sun is highest on day n (by the calendar of the place) */
  function noon(n, p) { let t = n * DAY + 12 * HOUR - p.lon / 15 * HOUR; t += (n - today(p.tz, t)) * DAY; for (let i = 0; i < 3; i++) t -= sunAt(t).h(p.lon) / 360.9856 * DAY; return t; }
  function reach(mid, p, side) { let t = mid + side * 6 * HOUR; for (let i = 0; i < 6; i++) { const s = sunAt(t), c = (sin(-0.8333) - sin(p.lat) * sin(s.d)) / (cos(p.lat) * cos(s.d)); if (!(c >= -1 && c <= 1)) return null; const step = (side * Math.acos(c) / R - s.h(p.lon)) / 360.9856 * DAY; t += step; if (Math.abs(step) < 500) break; } return t; }
  const SUN = new Map(), key = (n, p) => n + '|' + p.lat + '|' + p.lon + '|' + p.tz;
  /* sunrise and sunset. Where the sun does not rise, the day counts from noon, when it comes nearest to rising; where it does not set, from the lowest point before that noon */
  function sun(n, p) { return keep(SUN, key(n, p), () => { const mid = noon(n, p), a = reach(mid, p, -1), b = reach(mid, p, 1); if (a !== null && b !== null) return { rise: a, set: b, mid }; const down = Math.abs(p.lat - sunAt(mid).d) > 90; return { rise: down ? mid : mid - 12 * HOUR, set: down ? mid : mid + 12 * HOUR, mid, polar: down ? 'down' : 'up' }; }); }
  /* the first moonrise from a on, before b; null = none */
  function moonrise(a, b, p) {
    const S = 6 * HOUR, P = []; let ra0 = null; for (let i = 0; i * S <= b - a + S; i++) { const ms = a + i * S, T = cent(ms), m = moon(T), q = place(T, m.lon, m.lat); if (ra0 !== null) q.ra = ra0 + wrap(q.ra - ra0); ra0 = q.ra; P.push({ ra: q.ra - q.eq, d: q.d, h0: 0.7275 * Math.asin(6378.14 / m.km) / R - 0.5667 }); }
    /* between the six-hour positions: a curve through all of them */
    const at = (ms, f) => { const x = (ms - a) / S; let s = 0; for (let i = 0; i < P.length; i++) { let w = P[i][f]; for (let j = 0; j < P.length; j++) if (j !== i) w *= (x - j) / (i - j); s += w; } return s; };
    const high = (ms) => { const d = at(ms, 'd'); return Math.asin(sin(p.lat) * sin(d) + cos(p.lat) * cos(d) * cos(turn(ms) + p.lon - at(ms, 'ra'))) / R - at(ms, 'h0'); };
    let was = high(a); for (let t = a + 10 * MIN; ; t += 10 * MIN) { const e = Math.min(t, b), now = high(e); if (was < 0 && now >= 0) { let x = Math.max(a, e - 10 * MIN), y = e; while (y - x > 1000) { const c = (x + y) / 2; if (high(c) >= 0) y = c; else x = c; } return y < b ? y : null; } was = now; if (e >= b) return null; }
  }

  /* ---------- one day of the panchang ---------- */
  const DS = new Map(), RS = new Map();
  /* day n of the calendar at place p, from its sunrise to the next: the tithis that run in it (the first one gives the day its name) and the nakshatras */
  function day(n, p) { return keep(DS, key(n, p), () => { const s = sun(n, p), next = sun(n + 1, p).rise, list = (f, make) => { const o = []; for (let i = f(s.rise); ; i++) { const x = make(i); o.push(x); if (x.to >= next) return o; } }; return { n, rise: s.rise, set: s.set, mid: s.mid, polar: s.polar || '', next, tithis: list(tithiAt, T), naks: list(nakAt, (i) => ({ n: i, k: mod(i, 27), from: nak(i), to: nak(i + 1) })) }; }); }
  const moonUp = (n, p) => keep(RS, key(n, p), () => moonrise(sun(n, p).rise, sun(n + 1, p).rise, p));
  /* the day (sunrise to sunrise) in which an instant lies */
  function dayOf(ms, p) { let n = today(p.tz, ms); while (sun(n, p).rise > ms) n--; while (sun(n + 1, p).rise <= ms) n++; return n; }

  /* ---------- which day is kept ---------- */
  /* the days on which tithi n is running at sunrise: none, one or two; first = the day in which it begins */
  function sunrises(n, p) { const t = T(n), first = dayOf(t.from, p), at = []; for (let d = first; d <= first + 3; d++) { const r = sun(d, p).rise; if (r >= t.from && r < t.to) at.push(d); } return { t, first, at, d: at.length ? at[0] : first }; }
  const at = (d, p, share) => { const s = sun(d, p); return s.rise + share * (s.set - s.rise); };
  /* how long tithi t runs in a part of day d (0 = sunrise, 1 = sunset) */
  const share = (t, d, p, a, b) => Math.max(0, Math.min(t.to, at(d, p, b)) - Math.max(t.from, at(d, p, a)));
  /* the day on which most of the tithi runs in one fifth of the daylight: the third fifth is midday, the fourth the afternoon, the time for a shraddha */
  function most(n, p, fifth) { const s = sunrises(n, p); let best = s.first, long = 0; for (let d = s.first; d <= s.first + 2; d++) { const x = share(s.t, d, p, (fifth - 1) / 5, fifth / 5); if (x > long + MIN) { long = x; best = d; } } return long ? best : s.d; }
  /* Ekadashi: d = the day most families keep, v = the day of the Vaishnava groups, why = 'dashami' (the tenth still runs in the last 96 minutes before sunrise),
     'none' (it covers no sunrise), 'next' (the twelfth touches no sunrise, so families keep the day before), 'long' (the twelfth, or the full or new moon after it, covers two sunrises by more than a moment); covering two sunrises itself, everybody keeps the second */
  function ekadashi(n, p) {
    const s = sunrises(n, p), twelve = sunrises(n + 1, p), end = sunrises(n + 5 - n % 5 - 1, p); let d = s.d, v = s.d, why = '';
    if (!s.at.length) { v = s.first + 1; why = 'none'; }
    else if (s.at.length > 1) d = v = s.at[1];
    else { if (!twelve.at.length) { d = s.first; why = 'next'; } if (sun(v, p).rise - DAWN < s.t.from) { v++; why = 'dashami'; } else if (twelve.at.length > 1 || (end.at.length > 1 && end.t.to - sun(end.at[1], p).rise > 90e3)) { v++; why = 'long'; } }
    return { d, v: v === d ? null : v, why: v === d ? '' : why };
  }
  /* the day (d) of the tithis people look for, and a second day (v) with its reason */
  function kept(n, p) {
    const t = T(n), s = sunrises(n, p), k = t.k; if (k === 10 || k === 25) return Object.assign({ n, t }, ekadashi(n, p));
    /* the waning Chaturthi belongs to the evening on which the moon rises in it */
    if (k === 18) { let d = s.d; for (let i = s.first; i <= s.first + 2; i++) { const m = moonUp(i, p); if (m !== null && m >= t.from && m < t.to) { d = i; break; } } return { n, t, d, v: null, why: '', moon: moonUp(d, p) }; }
    /* the waxing one to the day on which it runs at midday */
    if (k === 3) return { n, t, d: most(n, p, 3), v: null, why: '' };
    /* full moon: the fast is a day earlier when the tithi has begun by the end of midday; new moon: the shraddha */
    if (k === 14) { const v = s.at.length === 1 && t.from < at(s.d - 1, p, 3 / 5) ? s.d - 1 : null; return { n, t, d: s.d, v, why: v === null ? '' : 'fast' }; }
    if (k === 29) { const v = most(n, p, 4); return { n, t, d: s.d, v: v === s.d ? null : v, why: v === s.d ? '' : 'shraddha' }; }
    return { n, t, d: s.d, v: null, why: '' };
  }
  const SPECIAL = [3, 10, 14, 18, 25, 29];
  /* every such tithi whose day (or second day) lies between day a and day b */
  function specials(a, b, p) { const o = [], to = tithiAt(sun(b, p).rise) + 3; for (let n = tithiAt(sun(a, p).rise) - 3; n <= to; n++) if (SPECIAL.includes(mod(n, 30))) { const x = kept(n, p); if ((x.d >= a && x.d <= b) || (x.v !== null && x.v >= a && x.v <= b)) o.push(x); } return o; }
  /* the same tithi year after year: from a tithi number, for the lunar years whose day falls on day a or later, "count" of them. after = a day of passing (the afternoon counts), else a birthday (sunrise).
     Born in an extra month: the extra month where the year has one, else the ordinary month of that name. The ordinary month right after the birth is not yet a year, also when the year turns between the two (Chaitra).
     noon = a day of passing whose tithi runs in the afternoon of no day */
  function yearly(n0, after, p, a, count) {
    const old = (x) => x.shaka + (x.extra && x.m === 0 ? 1 : 0), t0 = T(n0), b = month(t0.moon), o = [], seen = new Set([old(b)]); for (let q = Math.max(t0.moon + 1, tithiAt(sun(a, p).rise) / 30 - 14 | 0); o.length < count && q < t0.moon + 3000; q++) {
      const x = month(q); if (x.m !== b.m || seen.has(old(x)) || (x.extra && !b.extra)) continue; seen.add(old(x));
      const n = q * 30 + t0.k, s = sunrises(n, p), d = after ? most(n, p, 4) : s.d; if (d >= a) o.push({ n, d, years: old(x) - old(b), extra: x.extra, two: !after && s.at.length > 1 ? s.at[1] : null, none: !after && !s.at.length, noon: after && ![0, 1, 2].some((i) => share(s.t, s.first + i, p, 3 / 5, 4 / 5) > MIN) }); }
    return o;
  }
  window.PAN = { MIN, HOUR, DAY, DAWN, deltaT, cent, sunLon, moonLon, moon, starSun, lahiri, apart, tithiAt, nakAt, tithi, nak, T, face, phase, nextMoon, month, named, wall, offset, zoneOK, num, parts, today, instant, noon, sun, moonrise, moonUp, day, dayOf, sunrises, most, ekadashi, kept, specials, yearly, mod };
})();
