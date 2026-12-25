/* Secret Words: rules, seeds and links. No page code here. The same seed gives the same board and the same key on every
   device and in every language, because links carry word numbers (through the seed), never the words. The board seed and
   the key seed are separate: a board link can never give away the key. */
(function () {
  'use strict';
  var SIZE = 25, VERSION = 1, WORD_MAX = 24, NAME_MAX = 20;

  /* ---------- seeded random ---------- */
  function hash(s) { var h = 2166136261, i; for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; }
  function rng(seed) { var a = hash(seed); return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function mix(list, seed) { var a = list.slice(), r = rng(seed), i, j, x; for (i = a.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function newSeed() { var b = new Uint32Array(2); try { crypto.getRandomValues(b); } catch (e) { b[0] = Math.random() * 4294967296; b[1] = Math.random() * 4294967296; } return (b[0].toString(36) + b[1].toString(36)).slice(0, 10); }

  /* 25 numbers out of 0..count-1. Rounds of one game take the next 25 of the same mixed pile, so no word comes back until the pile is used up. */
  function board(count, seed, round) {
    var all = [], i, per = Math.floor(count / SIZE), at = (round - 1) % per, turn = Math.floor((round - 1) / per);
    for (i = 0; i < count; i++) all.push(i);
    return mix(all, 'b' + seed + '.' + turn).slice(at * SIZE, at * SIZE + SIZE);
  }
  /* owner of each place: 0 and 1 the teams, 2 plain, 3 trap; the team that starts has 9 words, the other 8 */
  function key(seed, first) { if (/^[0-3]{25}$/.test(seed)) return seed.split('').map(Number); var a = [], i; for (i = 0; i < SIZE; i++) a.push(i < 9 ? first : i < 17 ? 1 - first : i < 24 ? 2 : 3); return mix(a, 'k' + seed); }

  /* for a live room: the whole key as 25 digits, mixed with the browser's real random numbers. Nothing the room can see (the seed of the words,
     the opened places) leads to it. */
  function secret(first) { var a = key('x', first), r = crypto.getRandomValues(new Uint32Array(SIZE)), i, j, x; for (i = SIZE - 1; i > 0; i--) { j = Math.floor(r[i] / 4294967296 * (i + 1)); x = a[i]; a[i] = a[j]; a[j] = x; } return a.join(''); }

  /* ---------- a round ---------- */
  function left(K, open) { var n = [0, 0]; K.forEach(function (o, i) { if (o < 2 && !open.some(function (x) { return x[0] === i; })) n[o]++; }); return n; }
  function entry(g) { var e = g.log[g.log.length - 1]; if (!e || e.done) { e = { t: g.turn, w: '', n: 0, o: [] }; g.log.push(e); } return e; }
  function pass(g) { if (g.log.length) g.log[g.log.length - 1].done = 1; g.turn = 1 - g.turn; g.clue = null; g.used = 0; g.tn = (g.tn || 0) + 1; }
  /* g: { first, turn, clue: {w, n}|null, used, open: [[place, team]], log, win: null|{t, why}, score }. Returns what happened. */
  function reveal(g, K, i) {
    if (g.win || !(i >= 0 && i < SIZE) || g.open.some(function (x) { return x[0] === i; })) return null;
    var me = g.turn, o = K[i], n;
    entry(g).o.push(i); g.open.push([i, me]); n = left(K, g.open);
    if (o === 3) { g.win = { t: 1 - me, why: 'trap' }; }
    else if (o < 2 && n[o] === 0) { g.win = { t: o, why: 'all' }; }
    if (g.win) { g.score[g.win.t]++; return o === 3 ? 'trap' : 'win'; }
    if (o !== me) { pass(g); return o === 2 ? 'plain' : 'other'; }
    g.used++;
    if (g.clue && g.clue.n && g.used >= g.clue.n + 1) { pass(g); return 'last'; }
    return 'hit';
  }
  function setClue(g, w, n) { g.clue = { w: w, n: n }; var e = entry(g); e.w = w; e.n = n; }

  /* ---------- text typed by people ---------- */
  function text(s, max) { return Array.from(String(s === undefined || s === null || typeof s === 'object' ? '' : s).slice(0, 400).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, max).join('').trim(); }
  function words(s) {
    var seen = {}, out = [];
    String(s || '').slice(0, 20000).split(/[\n\r\t,;،]+/).forEach(function (x) { x = text(x, WORD_MAX); var k = x.toLowerCase(); if (x && !Object.prototype.hasOwnProperty.call(seen, k) && out.length < 300) { seen[k] = 1; out.push(x); } });
    return out;
  }

  /* ---------- links: #c= for captains (with the key), #b= for the words only ---------- */
  function b64(bytes) { var s = '', i; for (i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { try { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Array.from(atob(s), function (c) { return c.charCodeAt(0); }); } catch (e) { return null; } }
  /* own words: one byte a letter when they use English letters plus one other script, so that the link stays short */
  function squeeze(list) {
    var s = list.join('\n'), page = -1, ok = true, i, c, out;
    for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); if (c < 3) ok = false; if (c < 128 || c === 0x200c || c === 0x200d) continue; if (page < 0) page = c >> 7; if (c >> 7 !== page) ok = false; }
    if (!ok) return b64([0].concat(Array.from(new TextEncoder().encode(s))));
    if (page < 0) page = 1;
    out = [1, page >> 8, page & 255];
    for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); out.push(c === 0x200c ? 1 : c === 0x200d ? 2 : c < 128 ? c : 128 | (c & 127)); }
    return b64(out);
  }
  function unsqueeze(str) {
    var a = unb64(String(str).slice(0, 6000)), s, page;
    if (!a || !a.length) return null;
    if (a[0] === 0) s = new TextDecoder().decode(new Uint8Array(a.slice(1)));
    else if (a[0] === 1) { page = (a[1] << 8 | a[2]) << 7; s = a.slice(3).map(function (c) { return String.fromCharCode(c === 1 ? 0x200c : c === 2 ? 0x200d : c < 128 ? c : page | (c & 127)); }).join(''); }
    else return null;
    s = s.split('\n').map(function (x) { return text(x, WORD_MAX); });
    return s.length === SIZE && s.every(Boolean) ? s : null;
  }
  var KINDS = ['words', 'pics', 'own'];
  /* g: { kind, seed, round, key, first, names, list (own words of this round) } */
  function link(g, captain) {
    var a = [VERSION, KINDS.indexOf(g.kind), g.kind === 'own' ? 0 : g.seed, g.round];
    if (captain) a.push(g.key, g.first, g.names[0], g.names[1]);
    return (captain ? '#c=' : '#b=') + EDU.pack(a) + (g.kind === 'own' ? '.' + squeeze(g.list) : '');
  }
  function read(h) {
    var m = /^#([cb])=([\w-]{4,600})(?:\.([\w-]{4,6000}))?[.,)>\]]*$/.exec(h), a, g, seed = /^[a-z0-9]{1,16}$/;
    if (!m) return null;
    a = EDU.unpack(m[2]);
    if (!Array.isArray(a) || a[0] !== VERSION || !KINDS[a[1]] || !Number.isInteger(a[3]) || a[3] < 1 || a[3] > 999) return null;
    g = { captain: m[1] === 'c', kind: KINDS[a[1]], round: a[3], seed: a[2] };
    if (g.kind === 'own') { g.list = m[3] ? unsqueeze(m[3]) : null; if (!g.list) return null; }
    else if (typeof g.seed !== 'string' || !seed.test(g.seed)) return null;
    if (g.captain) { if (typeof a[4] !== 'string' || !seed.test(a[4]) || (a[5] !== 0 && a[5] !== 1)) return null; g.key = a[4]; g.first = a[5]; g.names = [text(a[6], NAME_MAX), text(a[7], NAME_MAX)]; }
    return g;
  }

  window.SECRET = { SIZE: SIZE, NAME_MAX: NAME_MAX, WORD_MAX: WORD_MAX, KINDS: KINDS, hash: hash, newSeed: newSeed, board: board, key: key, secret: secret, left: left, pass: pass, reveal: reveal, setClue: setClue, text: text, words: words, link: link, read: read };
})();
