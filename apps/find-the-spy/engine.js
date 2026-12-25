/* Find the Spy: the part that every device works out for itself from the link. The same seed and the same round give the same pair of
   words, the same spies and the same speaking order on every phone, in every language. No page code and no words here. */
(function (root) {
  'use strict';
  const MIN = 3, MAX = 20, PACKS = 6, PER = 20, NAME = 24, OWN = 12, WORD = 20, MAXROUND = 99, ALL = (1 << PACKS) - 1;

  /* a small seeded generator: text to number (FNV-1a), number to a stream (mulberry32) */
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ (h >>> 16)) >>> 0; };
  const stream = (s) => { let a = hash(s); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const mix = (n, rnd) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* typed text: no control or direction marks, single spaces, cut after a whole letter or emoji */
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
  const cut = (s, max) => { const parts = seg ? Array.from(seg.segment(s), (x) => x.segment) : Array.from(s); let out = '', n = 0; for (const p of parts) { const k = Array.from(p).length; if (n + k > max) break; out += p; n += k; } return out || Array.from(s).slice(0, max).join(''); };
  const tidy = (s, max) => { const x = String(typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/[,;|،]/g, ' ').replace(/\s+/g, ' ').trim(); return /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(x) ? cut(x, max).trim() : ''; };
  const unique = (list) => { const seen = new Set(); return list.map((n) => { let x = n, k = 2; while (seen.has(x.toLowerCase())) x = cut(n, NAME - 3).trim() + ' ' + k++; seen.add(x.toLowerCase()); return x; }); };

  /* the names typed or pasted from a call: one a line or with commas; "1. Asha", "Ravi (Host, me)" are understood */
  function names(text) {
    return unique(String(text || '').slice(0, 8000).replace(/\((?:[^()\n]*\b(?:host|co-host|me|you|guest)\b[^()\n]*)\)/gi, ' ').split(/[\n\r\t,;،|]+/).map((s) => tidy(s.replace(/^\s*(?:\d{1,3}[.)]\s*|[-•*·]\s+)/, ''), NAME)).filter(Boolean));
  }
  /* own pairs, one a line: "word, other word"; returns the good pairs and the lines that could not be used */
  function pairs(text) {
    const ok = [], bad = []; String(text || '').slice(0, 4000).split(/[\n\r]+/).forEach((line) => { if (!line.trim()) return; const p = line.split(/\s*[,;،|/=\t]\s*|\s+-\s+/).map((x) => tidy(x, WORD)).filter(Boolean); if (p.length === 2 && p[0].toLowerCase() !== p[1].toLowerCase() && ok.length < OWN) ok.push([p[0], p[1]]); else bad.push(line.trim().slice(0, 40)); }); return { ok, bad };
  }
  const maxSpies = (n) => (n <= 6 ? 1 : n <= 12 ? 2 : 3), autoSpies = (n) => (n <= 8 ? 1 : n <= 14 ? 2 : 3);
  const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);

  /* a game: seed, packs (bits), none (the spy gets no word), spies, laps (hints from each person), names, own pairs */
  const encode = (g) => [1, g.seed, g.packs, g.none ? 1 : 0, g.spies, g.laps, g.names.join(',')].concat(g.own.length ? [g.own.map((p) => p.join(',')).join(';')] : []);
  function decode(a) {
    if (!Array.isArray(a) || a[0] !== 1 || a.length > 8 || typeof a[6] !== 'string' || a[6].length > 2400) return null;
    const list = a[6].split(','); if (list.length < MIN || list.length > MAX) return null; const people = list.map((n) => tidy(n, NAME)); if (people.some((n) => !n) || new Set(people.map((n) => n.toLowerCase())).size !== people.length) return null;
    const own = typeof a[7] === 'string' && a[7].length < 1200 ? a[7].split(';').slice(0, OWN).map((p) => p.split(',').map((w) => tidy(w, WORD))).filter((p) => p.length === 2 && p[0] && p[1] && p[0].toLowerCase() !== p[1].toLowerCase()) : [];
    const g = { seed: int(a[1], 0, 4294967295, -1), packs: int(a[2], 0, ALL, -1), none: a[3] === 1, spies: int(a[4], 1, maxSpies(people.length), 1), laps: int(a[5], 1, 3, 2), names: people, own };
    return g.seed < 0 || g.packs < 0 || (!g.packs && !own.length) ? null : g;
  }
  const id = (g) => hash(JSON.stringify(encode(g))).toString(36);

  /* every pair that can come up: [pack, number]; pack 6 = the host's own pairs */
  const pool = (g) => { const out = []; for (let p = 0; p < PACKS; p++) if (g.packs & (1 << p)) for (let i = 0; i < PER; i++) out.push([p, i]); g.own.forEach((_, i) => out.push([PACKS, i])); return out; };
  /* round r of the game: which pair, which of its two words is the team's, who the spies are, who speaks when */
  function round(g, r) {
    const all = pool(g), n = g.names.length, turn = Math.floor((r - 1) / all.length), at = mix(all.length, stream(g.seed + ':pairs:' + turn))[(r - 1) % all.length];
    return { pack: all[at][0], pair: all[at][1], team: stream(g.seed + ':side:' + r)() < 0.5 ? 0 : 1, spies: mix(n, stream(g.seed + ':spy:' + r)).slice(0, g.spies).sort((a, b) => a - b), order: mix(n, stream(g.seed + ':order:' + r)) };
  }
  /* points of the whole game: what[r] = 'T' the team won, 'F' the spy was not found, 'G' found but guessed the word */
  function points(g, what) { const p = g.names.map(() => 0); Object.keys(what).forEach((r) => { const s = round(g, Number(r)).spies; p.forEach((_, i) => { const spy = s.includes(i); if (what[r] === 'T' ? !spy : spy) p[i] += what[r] === 'T' ? 1 : 2; }); }); return p; }

  root.SPY = { MIN, MAX, PACKS, PER, OWN, WORD, NAME, ALL, MAXROUND, names, pairs, maxSpies, autoSpies, encode, decode, id, round, points, tidy };
})(typeof window === 'undefined' ? globalThis : window);
