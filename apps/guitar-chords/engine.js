/* Guitar & Ukulele Chords: which strings and frets make a chord, without the page.
   A chord is { r: root 0..11 (C = 0), k: 'M' major | 'm' minor | '7' }. A shape is { f: frets from the thick string (guitar) or from G (ukulele), -1 = do not play; g: fingers 0..4 }. */
(function () {
  'use strict';
  const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], TONES = { M: [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10] }, OPEN = { guitar: [40, 45, 50, 55, 59, 64], ukulele: [67, 60, 64, 69] };
  /* the usual first shapes: frets, fingers */
  const FIRST = {
    guitar: { C: 'x32010 032010', D: 'xx0232 000132', E: '022100 023100', F: 'xx3211 003211', G: '320003 210003', A: 'x02220 001230', Am: 'x02210 002310', Dm: 'xx0231 000231', Em: '022000 023000', C7: 'x32310 032410', D7: 'xx0212 000213', E7: '020100 020100', G7: '320001 320001', A7: 'x02020 002030', B7: 'x21202 021304' },
    ukulele: { C: '0003 0003', D: '2220 1230', 'D#': '0331 0231', E: '4442 2341', 'F#': '3121 3121', 'C#m': '1104 1104', Cm: '0333 0111', 'D#m': '3321 3421', 'F#m': '2120 2130', 'F#7': '3424 2314', F: '2010 2010', G: '0232 0132', A: '2100 2100', Dm: '2210 2310', Em: '0432 0321', Fm: '1013 1024', Gm: '0231 0231', Am: '2000 2000', C7: '0001 0001', D7: '2223 1112', E7: '1202 1203', F7: '2313 2314', G7: '0212 0213', A7: '0100 0100' }
  };
  /* shapes that slide: note of the open form (as a root), frets above the bar, fingers */
  const SLIDE = {
    guitar: { M: [[4, '022100', '134211'], [9, 'x02220', '012341']], m: [[4, '022000', '134111'], [9, 'x02210', '013421']], 7: [[4, '020100', '131211'], [9, 'x02020', '013141']] },
    ukulele: { M: [[0, '0003', '1114'], [9, '2100', '3211'], [7, '0232', '1243']], m: [[9, '2000', '3111'], [7, '0231', '1342']], 7: [[0, '0001', '1112'], [9, '0100', '1211'], [7, '0212', '1324']] }
  };
  const nums = (s) => [...s].map((c) => (c === 'x' ? -1 : +c)), name = (c) => NOTES[c.r] + (c.k === 'M' ? '' : c.k);
  function parse(s) { const m = /^([A-G]#?)(m|7)?$/.exec(s || ''); return m && NOTES.includes(m[1]) ? { r: NOTES.indexOf(m[1]), k: m[2] || 'M' } : null; }
  function shape(inst, c) {
    const f = FIRST[inst][name(c)]; if (f) { const [a, b] = f.split(' '); return { f: nums(a), g: nums(b) }; }
    let best = null; SLIDE[inst][c.k].forEach(([root, a, b]) => { const up = (c.r - root + 12) % 12 || 12, l = nums(a).map((x) => (x < 0 ? x : x + up)), top = Math.max(...l); if (!best || top < best.top) best = { f: l, g: nums(b), top }; }); return { f: best.f, g: best.g };
  }
  /* the notes that sound (midi numbers), thick string first */
  const sound = (inst, s) => s.f.map((x, i) => (x < 0 ? -1 : OPEN[inst][i] + x)).filter((x) => x >= 0), move = (c, n) => ({ r: (c.r + n + 120) % 12, k: c.k }), hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  /* one plucked string as samples (Karplus-Strong): a short noise that goes round and round and gets softer */
  function pluck(f, rate, sec) {
    const out = new Float32Array(Math.floor(rate * sec)), P = rate / f - .5, n = Math.floor(P), fr = P - n, d = new Float32Array(n + 2); let seed = 12345, prev = 0; for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; const w = seed / 1073741823.5 - 1; prev = d[i] = (w + prev) / 2; }
    const loss = Math.pow(.001, 1 / (f * (f < 120 ? 3.4 : f < 300 ? 2.8 : 2))); for (let i = 0; i < out.length; i++) { const a = i - n, x = i < d.length ? d[i] : 0; const g = (k) => (k < 0 ? 0 : out[k]); out[i] = (i < n + 1 ? x : 0) + loss * .5 * ((1 - fr) * (g(a) + g(a - 1)) + fr * (g(a - 1) + g(a - 2))); }
    let m = 0; for (const v of out) m = Math.max(m, Math.abs(v)); const tail = Math.floor(rate * .05); for (let i = 0; i < out.length; i++) out[i] = out[i] / m * Math.min(1, (out.length - i) / tail); return out;
  }
  window.ChordEngine = { NOTES, TONES, OPEN, name, parse, shape, sound, move, hz, pluck };
})();
