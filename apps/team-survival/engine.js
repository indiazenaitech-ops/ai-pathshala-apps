/* Decide Together: the game without a page (no DOM), so tests can prove it.
   The 10 things of a story are the numbers 0 to 9 in the explained order: thing 0 belongs on place 1, thing 9 on place 10.
   An order is a list of these numbers from top to bottom. A game is a story and a seed; everything else follows from them on every device. */
(function (root) {
  'use strict';
  const N = 10, STORIES = 8, ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', LET = 'ABCDEFGHIJ';
  const isOrder = (o) => Array.isArray(o) && o.length === N && o.every((x) => Number.isInteger(x) && x >= 0 && x < N) && new Set(o).size === N;

  /* whole-number maths only: the same on every device */
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return (n) => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) % n; }; }

  /* steps: for every thing, how many places is it away from the explained order; all added up. 0 = the same, 50 = exactly reversed */
  const steps = (o) => o.reduce((s, x, i) => s + Math.abs(x - i), 0);
  const MAX = 50;

  /* the first order on the screen: mixed, and never close to the explained order or to its reverse */
  function mix(g) {
    for (let k = 0; ; k++) {
      const r = rng(hash(g.s + '.' + g.r + '.' + k)), o = Array.from({ length: N }, (_, i) => i);
      for (let i = N - 1; i > 0; i--) { const j = r(i + 1); [o[i], o[j]] = [o[j], o[i]]; }
      const d = steps(o); if (d >= 28 && d <= 38) return o;
    }
  }
  const letter = (g, x) => LET[g.mix.indexOf(x)];

  function make(s, r) { const g = { s: s, r: r || Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * 32)]).join('') }; g.mix = mix(g); return g; }
  /* the link: #t=1.<story>.<seed>, 1 = version. The numbers of the stories and things must never change */
  const link = (g) => '1.' + g.s + '.' + g.r;
  function open(str) { const m = /^1\.(\d)\.([2-9A-HJ-NP-Z]{5})$/.exec(String(str || '').trim().toUpperCase()); return m && Number(m[1]) < STORIES ? make(Number(m[1]), m[2]) : null; }

  /* an order as 5 signs and 2 signs that belong to this game, so a line from another game or with a typing mistake is noticed */
  function code(g, o) {
    let n = 0; const left = Array.from({ length: N }, (_, i) => i);
    for (const x of o) { const i = left.indexOf(x); n = n * left.length + i; left.splice(i, 1); }
    let c = ''; for (let i = 0, m = n; i < 5; i++) { c = ABC[m % 32] + c; m = Math.floor(m / 32); }
    const h = hash(link(g) + ':' + n); return c + '-' + ABC[h & 31] + ABC[(h >>> 5) & 31];
  }
  function decode(g, c) {
    const m = /^([2-9A-HJ-NP-Z]{5})-([2-9A-HJ-NP-Z]{2})$/.exec(String(c || '').toUpperCase()); if (!m) return null;
    let n = 0; for (const x of m[1]) n = n * 32 + ABC.indexOf(x);
    const d = []; let v = n; for (let k = 1; k <= N; k++) { d.unshift(v % k); v = Math.floor(v / k); } if (v) return null;
    const left = Array.from({ length: N }, (_, i) => i), o = d.map((i) => left.splice(i, 1)[0]);
    return code(g, o) === m[1] + '-' + m[2] ? o : null;
  }
  const clean = (s) => Array.from(String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/🧭/gu, ' ').replace(/\s+/g, ' ').trim()).slice(0, 24).join('').trim();
  const key = (s) => clean(s).toLowerCase();

  /* lines from the chat: "[10:42] Asha: 🧭 Asha: K7Q2M-4X" → { good: [{ name, o }], bad: how many lines with a code or the sign do not fit } */
  function read(g, text) {
    const good = []; let bad = 0;
    for (const raw of String(text || '').split(/\r?\n/)) {
      const m = /(?:^|[^0-9A-Z])([0-9A-Z]{5}-[0-9A-Z]{2})(?![0-9A-Z-])/i.exec(raw);
      if (!m) { if (/🧭/u.test(raw) && !/#t=1\.|https?:/i.test(raw)) bad++; continue; }   /* the invitation itself is often copied along with the chat */
      const o = decode(g, m[1]); if (!o) { bad++; continue; }
      let n = raw.slice(0, m.index + m[0].length - m[1].length); const at = n.lastIndexOf('🧭'); if (at >= 0) n = n.slice(at + 2);
      good.push({ name: clean(n.replace(/[\s:：،,]+$/u, '')), o: o });
    }
    return { good: good, bad: bad };
  }
  /* letters from paper: "C A D B ..." → an order, or null */
  function letters(g, text) { const s = String(text || '').toUpperCase().replace(/[^A-Z]/g, ''); if (s.length !== N || new Set(s).size !== N) return null; const o = Array.from(s, (c) => g.mix[LET.indexOf(c)]); return isOrder(o) ? o : null; }

  /* which thing got the most different places: the sum of the differences between every two people. null when all agree or fewer than two people */
  function disagree(list) {
    if (list.length < 2) return null; let best = null;
    for (let x = 0; x < N; x++) { const p = list.map((o) => o.indexOf(x) + 1); let s = 0; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) s += Math.abs(p[i] - p[j]); if (s > 0 && (!best || s > best.s)) best = { x: x, s: s, a: Math.min(...p), b: Math.max(...p) }; }
    return best;
  }
  /* the comparison. avg is null with fewer than two people: one person's result would be shown to all. gain > 0: closer together than alone */
  function result(list, team) {
    const d = list.map(steps), t = steps(team), avg = d.length < 2 ? null : Math.round(d.reduce((a, b) => a + b, 0) / d.length);
    return { team: t, avg: avg, gain: avg === null ? null : avg - t, n: d.length, closer: d.filter((x) => x < t).length, most: disagree(list) };
  }
  const API = { N: N, STORIES: STORIES, MAX: MAX, LET: LET, isOrder: isOrder, steps: steps, mix: mix, letter: letter, make: make, link: link, open: open, code: code, decode: decode, clean: clean, key: key, read: read, letters: letters, disagree: disagree, result: result };
  if (typeof module === 'object' && module.exports) module.exports = API; else root.DECIDE = API;
})(typeof self !== 'undefined' ? self : this);
