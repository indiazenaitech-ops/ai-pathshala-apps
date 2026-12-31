/* The chance behind Flip a Coin & Roll Dice: whole numbers from the device's own secure source, every value equally likely. No page here, so it can be tested alone. */
(function (root) {
  'use strict';
  const src = root.crypto, T32 = 4294967296, T53 = 9007199254740992, buf = new Uint32Array(2);
  /* 0 … n-1. A plain remainder would favour the small values a little: whatever lies above the largest multiple of n is drawn again. */
  function rnd(n) {
    if (!(n >= 1) || n > T53) throw new RangeError('rnd ' + n);
    if (n <= T32) { const top = T32 - (T32 % n), one = buf.subarray(0, 1); do src.getRandomValues(one); while (one[0] >= top); return one[0] % n; }
    const top = T53 - (T53 % n); let x; do { src.getRandomValues(buf); x = (buf[0] >>> 11) * T32 + buf[1]; } while (x >= top); return x % n;
  }
  const int = (a, b) => a + rnd(b - a + 1);
  function mix(list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  /* k different numbers from a to b, also from a very wide range: a shuffle that only writes down the places it has touched */
  function apart(a, b, k) { const n = b - a + 1, seen = new Map(), at = (i) => (seen.has(i) ? seen.get(i) : i), out = []; for (let i = 0; i < Math.min(k, n); i++) { const j = i + rnd(n - i); out.push(a + at(j)); seen.set(j, at(i)); } return out; }

  const LIMIT = 999999999999999;        /* 15 digits: still exact, also the distance between the two ends */
  /* a typed number: { v } or { bad: 'whole' | 'big' } */
  function read(text) { const s = String(text == null ? '' : text).trim().replace(/^\u2212/, '-'); if (!/^[+-]?\d+(\.0*)?$/.test(s)) return { bad: 'whole' }; const v = Number(s); return Math.abs(v) > LIMIT ? { bad: 'big' } : { v: v === 0 ? 0 : v }; }
  /* { from, to, count, once, sorted } -> { list, from, to, swapped, only } or { bad } */
  function numbers(o) {
    const x = read(o.from), y = read(o.to); if (x.bad || y.bad) return { bad: x.bad === 'whole' || y.bad === 'whole' ? 'whole' : 'big' };
    const swapped = x.v > y.v, a = Math.min(x.v, y.v), b = Math.max(x.v, y.v), there = b - a + 1, k = Math.max(1, Math.floor(o.count) || 1), once = !!o.once && k > 1;
    const list = once ? apart(a, b, k) : Array.from({ length: k }, () => int(a, b)); if (o.sorted && k > 1) list.sort((p, q) => p - q);
    return { list, from: a, to: b, swapped, only: once && k > there ? there : 0 };
  }
  /* n dice; the ones that are kept stay as they lie */
  const dice = (n, sides, old, keep) => Array.from({ length: n }, (_, i) => (old && keep && keep[i] && old[i] ? old[i] : int(1, sides)));
  /* one name on each line; all in one line with commas works too */
  function names(text) { const cut = (s, by) => String(s).split(by).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean), a = cut(text || '', /\r?\n/); return (a.length === 1 ? cut(a[0], /[,;\u060c\u061b\u3001]/) : a).map((s) => s.slice(0, 60).trim()); }
  root.CHANCE = { rnd, int, mix, apart, read, numbers, dice, names, LIMIT };
})(typeof window === 'undefined' ? globalThis : window);
