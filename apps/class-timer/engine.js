/* The stopwatch and the written times of the Classroom Timer (no page, no words): window.CTX. Also used by the page "online stopwatch" (tools/build_entries.js).
   Driven by the clock of the device, never by counting ticks, so it stays right in a background tab, with the screen off and after a reload. */
(function (root) {
  'use strict';
  function num(v, d) { if (v === '' || v === null || v === undefined) return d; v = Number(v); return isFinite(v) ? v : d; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hms(s) {
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return h ? h + ':' + pad(m) + ':' + pad(x) : pad(m) + ':' + pad(x);
  }
  /* countdowns round UP: "05:00" shows for the whole first second, "00:00" only when time is really up */
  function fmtDown(ms) { return hms(Math.max(0, Math.ceil(ms / 1000))); }
  function fmtUp(ms) { return hms(Math.max(0, Math.floor(ms / 1000))); }
  function fmtSw(ms) { ms = Math.max(0, ms); return fmtUp(ms) + '.' + pad(Math.floor(ms / 10) % 100); }

  /* a stopwatch, from what was kept of an earlier one (JSON of the same object). n = the moment, in ms */
  function stopwatch(s0) {
    s0 = s0 || {};
    var sw = {
      acc: Math.max(0, num(s0.acc, 0)), startAt: num(s0.startAt, 0), running: !!s0.running,
      laps: Array.isArray(s0.laps) ? s0.laps.filter(function (v) { return typeof v === 'number' && isFinite(v) && v >= 0; }).slice(0, 999) : []
    };
    if (sw.running && !(sw.startAt > 0)) sw.running = false;
    sw.elapsed = function (n) { return sw.acc + (sw.running ? Math.max(0, n - sw.startAt) : 0); };
    sw.toggle = function (n) { if (sw.running) { sw.acc = sw.elapsed(n); sw.running = false; } else { sw.startAt = n; sw.running = true; } };
    /* whole hundredths, so that the lap times shown (and in the CSV) add up exactly to the total */
    sw.lap = function (n) { if (!sw.running || sw.laps.length >= 999) return false; sw.laps.push(Math.floor(sw.elapsed(n) / 10) * 10); return true; };
    sw.reset = function () { sw.acc = 0; sw.startAt = 0; sw.running = false; sw.laps = []; };
    sw.splits = function () { return sw.laps.map(function (v, i) { return v - (i ? sw.laps[i - 1] : 0); }); };
    /* [the fastest lap, the slowest lap], from two laps on; else -1 */
    sw.ends = function () { var sp = sw.splits(), lo = sp.length > 1 ? 0 : -1, hi = lo; sp.forEach(function (v, i) { if (lo < 0) return; if (v < sp[lo]) lo = i; if (v > sp[hi]) hi = i; }); return [lo, hi]; };
    return sw;
  }
  root.CTX = { num: num, pad: pad, hms: hms, fmtDown: fmtDown, fmtUp: fmtUp, fmtSw: fmtSw, stopwatch: stopwatch };
})(typeof window === 'undefined' ? globalThis : window);
