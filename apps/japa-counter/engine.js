/* Japa & Tasbih Counter: the numbers, without the page (app.js draws them).
   One counter keeps this state:
     n = everything counted since the last "start again"      z = beads in a round when the last count was made
     R = rounds finished before count number b                b = where the run of rounds with z beads began
     day, c = the day of the last count and the counts of that day      q = what to add to the rounds so far to get the rounds of that day
     a = all counts ever, f = first day, t = moment of the last count   w = what was there before "start again" (for undo)
   Days that are over are in hist: { '2026-12-26': [counts, rounds] }. */
(function () {
  'use strict';
  const SIZES = [108, 100, 99, 54, 33, 27, 10], MAX = 10000, MAXN = 1e9, KEEP = 400;
  const int = (v, lo, hi, d) => { if (typeof v !== 'number' && typeof v !== 'string') return d; const n = Math.floor(Number(v)); return String(v).trim() !== '' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  const two = (n) => String(n).padStart(2, '0'), dayKey = (d) => d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()), isDay = (k) => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k), toDate = (k) => { const p = k.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); };

  const fresh = (size, day) => ({ n: 0, R: 0, b: 0, z: size, q: 0, day, c: 0, a: 0, f: '', t: 0, w: null });
  /* what was saved may be from an old version, half a file or nonsense: every number is checked */
  const cnt = (v) => { const n = int(v, 0, MAXN, 0); return n < MAXN ? n : 0; };        /* at the very top nothing could be counted any more */
  function clean(x, size, day) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) return fresh(size, day);
    const n = cnt(x.n), w = x.w && typeof x.w === 'object' ? { n: cnt(x.w.n), R: int(x.w.R, 0, MAXN, 0), b: int(x.w.b, 0, MAXN, 0), z: int(x.w.z, 1, MAX, size), q: int(x.w.q, -MAXN, MAXN, 0), day: isDay(x.w.day) ? x.w.day : day } : null;
    if (w) w.b = Math.min(w.b, w.n);
    const c = cnt(x.c); return { n, R: int(x.R, 0, MAXN, 0), b: int(x.b, 0, n, 0), z: int(x.z, 1, MAX, size), q: int(x.q, -MAXN, MAXN, 0), day: isDay(x.day) ? x.day : day, c, a: Math.max(c, cnt(x.a)), f: isDay(x.f) ? x.f : '', t: int(x.t, 0, 9e15, 0), w: w && w.n ? w : null };
  }
  function cleanHist(x) { const o = {}; if (x && typeof x === 'object' && !Array.isArray(x)) Object.keys(x).filter(isDay).sort().slice(-KEEP).forEach((k) => { const v = x[k]; if (Array.isArray(v) && cnt(v[0]) > 0) o[k] = [cnt(v[0]), cnt(v[1])]; }); return o; }

  /* rounds and beads as they look with this number of beads. Another number of beads changes only the view: going back shows the old picture again,
     until the next count is made. Finished rounds stay finished. */
  function base(s, size) { if (size === s.z) return [s.R, s.b]; const k = Math.floor((s.n - s.b) / s.z); return [s.R + k, s.b + k * s.z]; }
  function view(s, size) { const [R, b] = base(s, size), p = s.n - b, k = Math.floor(p / size), rest = p - k * size; return { rounds: R + k, pos: p > 0 && rest === 0 ? size : rest }; }
  const today = (s, hist, size, day) => (s.day === day ? { c: s.c, r: Math.max(0, view(s, size).rounds + s.q) } : { c: hist[day] ? hist[day][0] : 0, r: hist[day] ? hist[day][1] : 0 });

  /* a new day (also in the middle of a round, also when the clock of the device goes back): the old day is put away, the count goes on */
  function roll(s, hist, size, day) {
    if (s.day === day) return false; const was = today(s, hist, size, s.day), now = today(s, hist, size, day);
    if (was.c > 0) hist[s.day] = [was.c, was.r]; else delete hist[s.day];
    const keys = Object.keys(hist).sort(); keys.slice(0, Math.max(0, keys.length - KEEP)).forEach((k) => { delete hist[k]; });
    s.day = day; s.c = now.c; s.q = now.r - view(s, size).rounds; return true;
  }
  function add(s, hist, size, day, t) {
    const rolled = roll(s, hist, size, day); [s.R, s.b] = base(s, size); s.z = size; if (s.n >= MAXN) return { rolled, round: false };
    s.n++; s.c++; s.a++; s.t = t || 0; if (!s.f || day < s.f) s.f = day; if (s.w && s.n > 10) s.w = null; return { rolled, round: (s.n - s.b) % size === 0 };
  }
  function undo(s, hist, size, day) {
    if (s.n < 1) return false; roll(s, hist, size, day); const before = view(s, size).rounds; [s.R, s.b] = base(s, size); s.z = size; s.n--; s.a = Math.max(0, s.a - 1);
    if (s.n < s.b) { if (s.R > 0) { s.R--; s.b = Math.max(0, s.b - size); } else s.b = 0; } const lost = Math.max(0, before - view(s, size).rounds);
    if (s.c > 0) { s.c--; return true; }
    /* nothing counted today yet: the count belonged to an earlier day */
    s.q += lost; const k = Object.keys(hist).filter((d) => d !== s.day).sort().pop(); if (k) { hist[k] = [hist[k][0] - 1, Math.max(0, hist[k][1] - lost)]; if (hist[k][0] < 1) delete hist[k]; } return true;
  }
  function restart(s, hist, size, day) { if (s.n < 1) return false; roll(s, hist, size, day); const r = today(s, hist, size, day).r; s.w = { n: s.n, R: s.R, b: s.b, z: s.z, q: s.q, day }; s.n = s.R = s.b = 0; s.z = size; s.q = r; return true; }
  function unrestart(s, hist, size, day) { const w = s.w; if (!w) return false; roll(s, hist, size, day); const r = today(s, hist, size, day).r; s.n = Math.min(MAXN, w.n + s.n); s.R = w.R; s.b = w.b; s.z = w.z; s.q = w.day === day ? w.q : r - view(s, size).rounds; s.w = null; return true; }

  /* the ring: up to 130 beads are drawn one by one; a longer round shares its counts out over 60 to 120 beads (per = counts for one bead, 0 = not a whole number) */
  function beads(size) { if (size <= 130) return { b: size, per: 1 }; for (let d = 120; d >= 60; d--) if (size % d === 0) return { b: d, per: size / d }; return { b: 100, per: 0 }; }
  function lit(size, pos) { const { b } = beads(size), x = pos * b / size, full = Math.floor(x + 1e-9); return { full, part: x - full > 1e-6 ? x - full : 0 }; }

  /* the last days, oldest first */
  function days(s, hist, size, day, count) { const d = toDate(day), out = []; for (let i = count - 1; i >= 0; i--) { const k = dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - i, 12)); out.push(Object.assign({ k }, today(s, hist, size, k))); } return out; }

  window.JapaEngine = { SIZES, MAX, KEEP, int, dayKey, isDay, toDate, fresh, clean, cleanHist, view, today, roll, add, undo, restart, unrestart, beads, lit, days };
})();
