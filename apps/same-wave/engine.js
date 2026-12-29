/* Same Wave: the part that every device works out for itself from the link or the code. The same code and the same round give the same
   scale, the same giver and the same secret numbers on every phone, in every language. No page code and no words here. */
(function (root) {
  'use strict';
  const MIN = 2, MAX = 20, PACKS = 7, PER = 18, ALL = (1 << PACKS) - 1, NAME = 24, OWN = 12, END = 40, MAXROUND = 99, SEEDS = 1 << 20;
  /* rounds that can be chosen: "Guess" and "Line up" */
  const ROUNDS = { g: [4, 6, 8, 10], l: [1, 2, 3, 4] };

  /* a small seeded generator: text to number (FNV-1a), number to a stream (mulberry32) */
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ (h >>> 16)) >>> 0; };
  const stream = (s) => { let a = hash(s); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const mix = (n, rnd) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* typed text: no control or direction marks, single spaces, cut after a whole letter or emoji */
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
  const cut = (s, max) => { const parts = seg ? Array.from(seg.segment(s), (x) => x.segment) : Array.from(s); let out = '', n = 0; for (const p of parts) { const k = Array.from(p).length; if (n + k > max) break; out += p; n += k; } return out || Array.from(s).slice(0, max).join(''); };
  const tidy = (s, max) => { const x = String(typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/[,;|،]/g, ' ').replace(/\s+/g, ' ').trim(); return /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(x) ? cut(x, max).trim() : ''; };
  /* names, one a line or with commas; two equal names get a number */
  function names(text) {
    const seen = new Set();
    return String(text || '').slice(0, 8000).split(/[\n\r\t,;،|]+/).map((s) => tidy(s.replace(/^\s*(?:\d{1,3}[.)]\s*|[-•*·]\s+)/, ''), NAME)).filter(Boolean).slice(0, 200).map((n) => { let x = n, k = 2; while (seen.has(x.toLowerCase())) x = cut(n, NAME - 4).trim() + ' ' + k++; seen.add(x.toLowerCase()); return x; });
  }
  /* own scales, one a line: "one end, other end"; the good ones and the lines that could not be used */
  function scales(text) {
    const ok = [], bad = []; String(text || '').slice(0, 4000).split(/[\n\r]+/).forEach((line) => { if (!line.trim()) return; const p = line.split(/\s*[,;،|/=\t]\s*|\s+-\s+/).map((x) => tidy(x, END)).filter(Boolean); if (p.length === 2 && p[0].toLowerCase() !== p[1].toLowerCase() && ok.length < OWN) ok.push(p); else bad.push(line.trim().slice(0, 40)); }); return { ok, bad };
  }

  /* ---------- a game: { seed, mode 'g' or 'l', n, teams, packs (bits), ri (which number of rounds), names, own } ---------- */
  /* the code to read out: 45 bits in 9 letters and digits, without I, L, O and U; the last 8 bits notice a typing mistake */
  const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  function code(g) {
    let v = g.seed; const put = (x, size) => { v = v * size + x; }; put(g.n - MIN, 32); put(g.mode === 'l' ? 1 : 0, 2); put(g.teams ? 1 : 0, 2); put(g.packs, 128); put(g.ri, 4); put(g.own.length ? 1 : 0, 2); v = v * 256 + (hash('v1:' + v) & 255);
    let s = ''; for (let i = 0; i < 9; i++) { s = ABC[v % 32] + s; v = Math.floor(v / 32); } return s.slice(0, 3) + '-' + s.slice(3, 6) + '-' + s.slice(6);
  }
  function fromCode(text) {
    const s = String(text || '').toUpperCase().replace(/[\s\-‐-―_.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); if (s.length !== 9 || Array.from(s).some((c) => !ABC.includes(c))) return null;
    let v = 0; for (const c of s) v = v * 32 + ABC.indexOf(c); const check = v % 256; v = Math.floor(v / 256); if ((hash('v1:' + v) & 255) !== check) return null;
    const take = (size) => { const x = v % size; v = Math.floor(v / size); return x; }, own = take(2), ri = take(4), packs = take(128), teams = take(2) === 1, mode = take(2) ? 'l' : 'g', n = take(32) + MIN;
    if (n > MAX || v >= SEEDS || (!packs && !own) || (teams && (n < 4 || mode === 'l'))) return null; return { seed: v, mode, n, teams, packs, ri, names: [], own: [], needsOwn: own === 1 };
  }
  /* the link: the code, and the names and own scales when there are any */
  const encode = (g) => [1, code(g), g.names.join(','), g.own.map((p) => p.join(',')).join(';')];
  function decode(a) {
    if (!Array.isArray(a) || a[0] !== 1 || typeof a[1] !== 'string') return null; const g = fromCode(a[1]); if (!g) return null;
    if (typeof a[2] === 'string' && a[2] && a[2].length < 2400) { const l = a[2].split(',').map((x) => tidy(x, NAME)); if (l.length === g.n && l.some(Boolean)) g.names = l; }   /* an empty name = "Person 3" */
    if (typeof a[3] === 'string' && a[3] && a[3].length < 2400) g.own = a[3].split(';').slice(0, OWN).map((p) => p.split(',').map((w) => tidy(w, END))).filter((p) => p.length === 2 && p[0] && p[1]);
    if (g.needsOwn !== g.own.length > 0) return null; delete g.needsOwn; return g;
  }
  const rounds = (g) => ROUNDS[g.mode][g.ri];

  /* every scale that can come up: [pack, number]; pack 7 = the team's own */
  const pool = (g) => { const out = []; for (let p = 0; p < PACKS; p++) if (g.packs & (1 << p)) for (let i = 0; i < PER; i++) out.push([p, i]); g.own.forEach((_, i) => out.push([PACKS, i])); return out; };
  /* the scale of round r; k = how often "another scale" was asked for. It takes a scale that no planned round uses while there are any, goes through
     all of those once and then comes back to the first one, so that a player who tapped too often finds the right scale again */
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function scale(g, r, k) {
    const all = pool(g), n = all.length, R = rounds(g), spare = n - R, base = (r - 1) % n; let at = (base + (k || 0)) % n;
    if (spare > 0) { let step = R; while (gcd(step, spare) > 1) step++; const list = Array.from({ length: spare }, (_, i) => R + ((r - 1 + i * step) % spare)).filter((x) => x !== base), j = (k || 0) % (list.length + 1); at = j ? list[j - 1] : base; }
    return all[mix(n, stream(g.seed + ':scales'))[at]];
  }

  /* who gives in round r; j = how many people passed before. Two teams take turns: seats 1, 3, 5 ... and 2, 4, 6 ... */
  function giver(g, r, j) {
    if (!g.teams) return mix(g.n, stream(g.seed + ':givers'))[(r - 1 + (j || 0)) % g.n];
    const side = (r - 1) % 2, seats = []; for (let i = side; i < g.n; i += 2) seats.push(i); return seats[mix(seats.length, stream(g.seed + ':givers' + side))[(Math.floor((r - 1) / 2) + (j || 0)) % seats.length]];
  }
  /* the secret number 1 to 10 of a seat in round r. In every 20 rounds each number comes twice for the giver; the others hold their own in case the giver passes */
  function secret(g, r, seat) {
    const first = giver(g, r, 0), base = mix(20, stream(g.seed + ':n:' + Math.floor((r - 1) / 20)))[(r - 1) % 20] % 10, d = (seat - first + g.n) % g.n; if (!d) return base + 1;
    return (base + 1 + mix(9, stream(g.seed + ':m:' + r))[(d - 1) % 9]) % 10 + 1;
  }
  /* "Line up": a different number from 1 to 100 for every seat */
  const line = (g, r) => mix(100, stream(g.seed + ':line:' + r)).slice(0, g.n).map((x) => x + 1);
  const points = (num, guess) => [5, 3, 1][Math.abs(num - guess)] || 0;
  /* points of a line: every pair of neighbours in the right order */
  const pairs = (nums) => nums.reduce((a, x, i) => a + (i && x > nums[i - 1] ? 1 : 0), 0);

  root.WAVE = { MIN, MAX, PACKS, PER, ALL, OWN, END, NAME, SEEDS, MAXROUND, ROUNDS, names, scales, tidy, code, fromCode, encode, decode, rounds, scale, giver, secret, line, points, pairs };
})(typeof window === 'undefined' ? globalThis : window);
