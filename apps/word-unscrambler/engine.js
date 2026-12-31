/* Word Unscrambler: the word list in memory and the search. No page here: tools/tests/word-unscrambler.test.js checks these rules against a slow, plain search.
   Words lie by length in plain number arrays (one byte per letter), not as 172,000 texts: small in memory and quick on a cheap phone. */
(function () {
  'use strict';
  var MAX_LETTERS = 15, MAX_WILD = 3, MIN = 2;
  var lists = [];        /* lists[len] = { n, bytes (n * len), mask (which letters it has), often (1 = everyday word) } */
  var SPECIAL = { '\u00e6': 'ae', '\u0153': 'oe', '\u00df': 'ss', '\u00f8': 'o', '\u0142': 'l', '\u0111': 'd', '\u00f0': 'd', '\u00fe': 'th', '\u0131': 'i' };

  function plain(s) {
    s = String(s == null ? '' : s).toLowerCase();
    if (s.normalize) s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    return s.replace(/[\u00e6\u0153\u00df\u00f8\u0142\u0111\u00f0\u00fe\u0131]/g, function (c) { return SPECIAL[c]; });
  }
  /* only a to z, for the small fields */
  function az(s, max) { return plain(s).replace(/[^a-z]/g, '').slice(0, max || 40); }
  /* what was typed into the big field: letters, how many wildcards, and what had to be left out */
  function clean(s) {
    s = plain(s);
    var letters = s.replace(/[^a-z]/g, ''), wild = (s.match(/[?*_\u061f]/g) || []).length;
    return {
      letters: letters.slice(0, MAX_LETTERS), wild: Math.min(wild, MAX_WILD),
      many: letters.length > MAX_LETTERS || wild > MAX_WILD,
      foreign: /[^a-z?*_\u061f\s.,;:'"!\u2018\u2019\u201c\u201d()\/|+\-\u2010-\u2015]/.test(s)
    };
  }

  /* packed list -> arrays. Reads it twice: first to count, then to fill. */
  function load(packed) {
    var i, c, n = packed.length, count = [], at = [], len = 0, L;
    function eachWord(fn) {
      var w = new Uint8Array(32), often = 0; len = 0;
      for (i = 0; i < n; i++) {
        c = packed.charCodeAt(i);
        if (c >= 97) w[len++] = c - 97;
        else { if (len) fn(w, len, often); often = c < 65 ? 1 : 0; len = c - (often ? 40 : 65); }
      }
      if (len) fn(w, len, often);
    }
    eachWord(function (w, l) { count[l] = (count[l] || 0) + 1; });
    lists = [];
    for (L = 0; L < count.length; L++) if (count[L]) { lists[L] = { n: count[L], bytes: new Uint8Array(count[L] * L), mask: new Uint32Array(count[L]), often: new Uint8Array(count[L]) }; at[L] = 0; }
    eachWord(function (w, l, often) {
      var t = lists[l], k = at[l]++, m = 0, j, o = k * l;
      for (j = 0; j < l; j++) { t.bytes[o + j] = w[j]; m |= 1 << w[j]; }
      t.mask[k] = m; t.often[k] = often;
    });
    return size();
  }
  function size() { return lists.reduce(function (a, t) { return a + (t ? t.n : 0); }, 0); }
  function word(len, k) { var t = lists[len], s = '', o = k * len; for (var j = 0; j < len; j++) s += String.fromCharCode(97 + t.bytes[o + j]); return s; }
  /* 0 = not in the list, 1 = in the list, 2 = everyday word */
  function has(w) {
    var L = w.length, t = lists[L], lo = 0, hi, mid, j, d; if (!t || !/^[a-z]+$/.test(w)) return 0; hi = t.n - 1;
    while (lo <= hi) { mid = (lo + hi) >> 1; d = 0; for (j = 0; j < L && !d; j++) d = t.bytes[mid * L + j] - (w.charCodeAt(j) - 97); if (!d) return t.often[mid] ? 2 : 1; if (d < 0) lo = mid + 1; else hi = mid - 1; }
    return 0;
  }
  function bits(m) { var n = 0; while (m) { m &= m - 1; n++; } return n; }
  function codes(s) { var a = []; for (var i = 0; i < s.length; i++) a.push(s.charCodeAt(i) - 97); return a; }
  function maskOf(a) { var m = 0; a.forEach(function (c) { m |= 1 << c; }); return m; }
  /* everyday words first, both parts by the alphabet */
  function order(t, hits) { var a = [], b = []; hits.forEach(function (k) { (t.often[k] ? a : b).push(k); }); return { ids: a.concat(b), often: a.length }; }

  /* q: { letters, wild, all, starts, ends, has, not, min }. Without letters the other fields alone decide.
     -> { total, often, groups: [{ len, ids, often }] }, longest first */
  function find(q) {
    var letters = q.letters || '', wild = q.wild || 0, room = letters.length + wild, S = codes(q.starts || ''), E = codes(q.ends || ''), H = codes(q.has || ''), N = maskOf(codes(q.not || '')), must = maskOf(S) | maskOf(E) | maskOf(H);
    var free = !letters && !wild, have = new Int8Array(26), haveMask = 0, out = { total: 0, often: 0, groups: [] };
    codes(letters).forEach(function (c) { have[c]++; haveMask |= 1 << c; });
    var top = free ? lists.length - 1 : Math.min(room, lists.length - 1), low = q.all && !free ? room : Math.max(MIN, q.min || 0, S.length, E.length, H.length);
    for (var L = top; L >= low; L--) {
      var t = lists[L]; if (!t) continue;
      var hits = [], B = t.bytes, M = t.mask;
      for (var k = 0, n = t.n; k < n; k++) {
        var m = M[k], miss = m & ~haveMask, o = k * L, j, i, ok = true;
        if ((m & N) || (m & must) !== must) continue;
        if (!free) {
          if (miss && (!wild || bits(miss) > wild)) continue;
          var over = 0; for (j = 0; j < L; j++) if (--have[B[o + j]] < 0 && ++over > wild) { j++; break; }
          for (i = 0; i < j; i++) have[B[o + i]]++;
          if (over > wild) continue;
        }
        for (j = 0; j < S.length && ok; j++) ok = B[o + j] === S[j];
        for (j = 0; j < E.length && ok; j++) ok = B[o + L - E.length + j] === E[j];
        if (ok && H.length) { ok = false; for (i = 0; i <= L - H.length && !ok; i++) { ok = true; for (j = 0; j < H.length && ok; j++) ok = B[o + i + j] === H[j]; } }
        if (ok) hits.push(k);
      }
      if (hits.length) { var g = order(t, hits); g.len = L; out.groups.push(g); out.total += hits.length; out.often += g.often; }
    }
    return out;
  }

  /* five boxes. here: ['', 'a', ...] letters whose place is known; other: ['st', '', ...] letters that are in the word but not in this place; out: letters that are not in the word.
     A letter in "out" that also stands in a box is there only as often as the boxes say (a puzzle marks the second copy of a letter as wrong). */
  function five(q) {
    var t = lists[5], res = { total: 0, often: 0, groups: [] }, here = [], other = [], need = {}, most = {}, no = 0, hits = [], c, p; if (!t) return res;
    for (p = 0; p < 5; p++) { here[p] = q.here[p] ? codes(q.here[p])[0] : -1; other[p] = codes(q.other[p] || ''); }
    var green = {}, yellow = {}; here.forEach(function (x) { if (x >= 0) green[x] = (green[x] || 0) + 1; });
    other.forEach(function (a) { a.filter(function (x, i) { return a.indexOf(x) === i; }).forEach(function (x) { yellow[x] = (yellow[x] || 0) + 1; }); });
    Object.keys(green).concat(Object.keys(yellow)).forEach(function (x) { need[x] = Math.max(green[x] || 0, yellow[x] ? 1 : 0); });
    codes(q.out || '').forEach(function (x) { if (need[x]) most[x] = (green[x] || 0) + (yellow[x] || 0); else no |= 1 << x; });
    var needs = Object.keys(need), tops = Object.keys(most);
    for (var k = 0; k < t.n; k++) {
      if (t.mask[k] & no) continue;
      var o = k * 5, ok = true, num = {};
      for (p = 0; p < 5 && ok; p++) { c = t.bytes[o + p]; num[c] = (num[c] || 0) + 1; if (here[p] >= 0 && here[p] !== c || other[p].indexOf(c) >= 0) ok = false; }
      if (!ok) continue;
      for (p = 0; p < needs.length && ok; p++) ok = (num[needs[p]] || 0) >= need[needs[p]];
      for (p = 0; p < tops.length && ok; p++) ok = (num[tops[p]] || 0) <= most[tops[p]];
      if (ok) hits.push(k);
    }
    if (hits.length) { var g = order(t, hits); g.len = 5; res.groups.push(g); res.total = hits.length; res.often = g.often; }
    return res;
  }

  /* which letters of a found word come from a wildcard: [false, true, ...] */
  function marks(w, letters) {
    var have = {}, i; for (i = 0; i < letters.length; i++) have[letters[i]] = (have[letters[i]] || 0) + 1;
    return w.split('').map(function (c) { if (have[c]) { have[c]--; return false; } return true; });
  }
  function fits(w, letters) { return marks(w, letters).indexOf(true) < 0; }

  /* letters for a practice round: taken from an everyday word of this length, with neither too few nor too many words in them, and mixed so that they do not spell a word */
  function mix(w, rnd) {
    var a, i, j, x, tries = 0;
    do { a = w.split(''); for (i = a.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); x = a[i]; a[i] = a[j]; a[j] = x; } } while (has(a.join('')) && ++tries < 60);
    return a.join('');
  }
  function round(len, rnd, not) {
    rnd = rnd || Math.random; var t = lists[len], ids = [], k, best = null, i; for (k = 0; k < t.n; k++) if (t.often[k]) ids.push(k);
    for (i = 0; i < 80; i++) {
      var w = word(len, ids[Math.floor(rnd() * ids.length)]), r = find({ letters: w, min: 3 }); if (not && fits(w, not)) continue;
      if (r.often >= 5 && r.total <= 70) return mix(w, rnd); if (!best && r.total <= 120) best = w;
    }
    return mix(best || word(len, ids[0]), rnd);
  }

  window.UNSCRAMBLE = { MAX_LETTERS: MAX_LETTERS, MAX_WILD: MAX_WILD, clean: clean, az: az, load: load, size: size, word: word, has: has, find: find, five: five, marks: marks, fits: fits, round: round, mix: mix };
})();
