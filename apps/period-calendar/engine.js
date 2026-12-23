/* Private Period Calendar: dates only, no page. Days are whole numbers (days since 1 Jan 1970). */
(function (root) {
  'use strict';
  const num = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || ''); if (!m) return null; const n = Date.UTC(+m[1], m[2] - 1, +m[3]) / 864e5; return iso === new Date(n * 864e5).toISOString().slice(0, 10) ? n : null; };
  const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10), now = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  /* marked days become periods; one unmarked day in between does not split a period */
  function runs(days) { const L = []; [...new Set(days)].sort((a, b) => a - b).forEach((d) => { const r = L[L.length - 1]; if (r && d - r.e <= 2) r.e = d; else L.push({ s: d, e: d }); }); L.forEach((r, i) => { r.len = r.e - r.s + 1; r.cyc = L[i + 1] ? L[i + 1].s - r.s : 0; }); return L; }
  /* the last six cycles; a gap over 90 days is more likely a period that was not written down */
  const cycles = (R) => R.map((r) => r.cyc).filter((c) => c >= 15 && c <= 90).slice(-6);
  function forecast(R, today) {
    if (!R.length) return null; const c = cycles(R), s = R[R.length - 1].s; let lo = 21, hi = 35;
    if (c.length) { const m = Math.round(mean(c)), w = c.length < 3 ? 3 : 2; lo = Math.min(m - w, ...c); hi = Math.max(m + w, ...c); }
    return { a: s + lo, b: s + hi, late: Math.max(0, today - s - hi), guess: c.length < 3 };
  }
  function signs(R, today) { if (!R.length) return []; const last = R[R.length - 1], out = []; if (cycles(R).filter((c) => c < 21 || c > 35).length >= 2) out.push('s_len'); if (last.len > 7) out.push('s_long'); if (today - last.s >= 90) out.push('s_late'); return out; }
  root.CYCLE = { num, iso, now, mean, runs, cycles, forecast, signs };
})(typeof window !== 'undefined' ? window : globalThis);
