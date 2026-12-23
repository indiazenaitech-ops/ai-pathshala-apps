/* Private Diary: dates, cleaning, search, and the lock (AES-GCM with a key made from the password). No page code here. */
(function (root) {
  'use strict';
  const RE = /^(\d{4})-(\d{2})-(\d{2})$/, MAX = 20000, ROUNDS = 600000, enc = new TextEncoder(), dec = new TextDecoder();
  const num = (s) => { const m = RE.exec(String(s)); if (!m) return null; const n = Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5; return iso(n) === s && +m[1] >= 1950 && +m[1] <= 2200 ? n : null; };
  const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10), now = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
  /* {date: {m: 0..5, t: text}}: only real days up to today, only days with a mood or words */
  function clean(x, top) {
    const out = {}; Object.keys(x && typeof x === 'object' && !Array.isArray(x) ? x : {}).sort().forEach((k) => { const n = num(k), v = x[k]; if (n === null || (top !== undefined && n > top) || !v || typeof v !== 'object') return; const m = [1, 2, 3, 4, 5].includes(v.m) ? v.m : 0, t = typeof v.t === 'string' ? v.t.slice(0, MAX) : ''; if (m || t.trim()) out[k] = { m, t }; }); return out;
  }
  /* days in a row up to today; a day not yet written does not break the row until tomorrow */
  function streak(e, top) { let n = e[iso(top)] ? top : top - 1, c = 0; while (e[iso(n)]) { c++; n--; } return c; }
  const fold = (s) => s.normalize('NFKC').toLocaleLowerCase();
  function find(e, q) { const w = fold(q).split(/\s+/).filter(Boolean); return w.length ? Object.keys(e).filter((k) => { const t = fold(e[k].t); return w.every((x) => t.includes(x)); }).sort().reverse() : []; }
  /* the same day in earlier years */
  const past = (e, d) => Object.keys(e).filter((k) => k.slice(5) === d.slice(5) && k < d).sort().reverse();
  /* restoring: a day that is only in one of the two is kept; for the same day with other words, both texts are kept */
  function merge(a, b) { const out = Object.assign({}, a); Object.keys(b).forEach((k) => { const x = a[k], y = b[k]; out[k] = !x ? y : { m: x.m || y.m, t: x.t.includes(y.t) ? x.t : y.t.includes(x.t) ? y.t : (x.t + '\n\n' + y.t).slice(0, MAX) }; }); return out; }

  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }, un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const can = () => !!(root.crypto && root.crypto.subtle);
  async function key(pass, salt, rounds) { const S = root.crypto.subtle, k = await S.importKey('raw', enc.encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']); return S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  const isBox = (b) => !!b && typeof b === 'object' && b.lock === 1 && ['salt', 'iv', 'data'].every((x) => typeof b[x] === 'string') && Number.isInteger(b.rounds) && b.rounds >= 1000 && b.rounds <= 5e6;
  async function newKey(pass) { const salt = root.crypto.getRandomValues(new Uint8Array(16)); return { key: await key(pass, salt, ROUNDS), salt: b64(salt), rounds: ROUNDS }; }
  async function seal(e, K) { const iv = root.crypto.getRandomValues(new Uint8Array(12)); return { lock: 1, salt: K.salt, rounds: K.rounds, iv: b64(iv), data: b64(new Uint8Array(await root.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, K.key, enc.encode(JSON.stringify(e))))) }; }
  /* wrong password or damaged data: null */
  async function open(box, pass) { try { const K = { key: await key(pass, un(box.salt), box.rounds), salt: box.salt, rounds: box.rounds }, d = await root.crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(box.iv) }, K.key, un(box.data)); return { K, e: clean(JSON.parse(dec.decode(d))) }; } catch (x) { return null; } }
  root.DIARY = { MAX, num, iso, now, clean, streak, find, past, merge, can, isBox, newKey, seal, open };
})(typeof window === 'undefined' ? globalThis : window);
