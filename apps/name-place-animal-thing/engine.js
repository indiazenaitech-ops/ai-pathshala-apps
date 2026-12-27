/* Name, Place, Animal, Thing: the rules, without a page (tested in node).
 * A letter ("token") is written as the characters it accepts: the first one is shown. "अआ" is shown as अ and also takes words with आ;
 * a consonant of an Indian script stands for its whole row (क takes का, कि, के), because the vowel sign comes after it.
 * A game: { mode, letters, rounds, cols, people, secs, phase: 'ready' | 'play' | 'score' | 'over', used, letter, start, end, cells, done } */
(function (root) {
  'use strict';
  var E = {}, PTS = [10, 5, 0];

  /* ---- words ---- */
  /* the same word written twice: spaces, capitals, full stops, hyphens and invisible joiners do not matter; Devanagari and Gurmukhi also with or without
     the dot (ज़ / ज) and चाँद / चांद; Urdu with the Arabic or the Urdu shape of a letter. Everything else must be identical. */
  E.norm = function (s) {
    return String(s === undefined || s === null ? '' : s).toLowerCase().normalize('NFD')
      .replace(/[\u200b-\u200f\u2060\ufeff\u064b-\u0652\u0670]/g, '')
      .replace(/[़਼]/g, '').replace(/ँ/g, 'ं')
      .replace(/ي/g, 'ی').replace(/ك/g, 'ک')
      .replace(/[.,;:!?"'“”‘’()\[\]{}_/\\|।॥۔،؟*+=~`-]/g, ' ').replace(/\s+/g, ' ').trim().normalize('NFC');
  };
  E.letters = function (list) { return String(list || '').split(/\s+/).filter(Boolean); };
  E.shown = function (token) { return Array.from(String(token || ''))[0] || ''; };
  E.accepts = function (token) { return Array.from(String(token || '').toLowerCase()); };
  E.first = function (word) { return Array.from(E.norm(word).normalize('NFD'))[0] || ''; };
  E.starts = function (word, token) { var f = E.first(word); return !!f && E.accepts(token).some(function (c) { return Array.from(c.normalize('NFD'))[0] === f; }); };
  /* the answers of one person: column -> 'empty' | 'letter' (another first letter) | 'twice' (already written in an earlier column) | 'ok' */
  E.check = function (ans, cols, token) {
    var seen = {}, out = {};
    cols.forEach(function (c) { var w = E.norm(ans && ans[c]); out[c] = !w ? 'empty' : !E.starts(w, token) ? 'letter' : seen['$' + w] ? 'twice' : 'ok'; if (w) seen['$' + w] = 1; });
    return out;
  };
  /* words from a list ("a, b, c") that begin with the letter */
  E.words = function (list, token) { return String(list || '').split(',').map(function (w) { return w.trim(); }).filter(function (w) { return w && E.starts(w, token); }); };

  /* ---- the letter: every letter that was not used yet has the same chance ---- */
  E.rnd = function (n) {
    try { var c = root.crypto || root.msCrypto, a = new Uint32Array(1), max = Math.floor(4294967296 / n) * n; do c.getRandomValues(a); while (a[0] >= max); return a[0] % n; } catch (e) { return Math.floor(Math.random() * n); }
  };
  E.draw = function (letters, used, rnd) { var left = letters.filter(function (l) { return used.indexOf(l) < 0; }); return left.length ? left[(rnd || E.rnd)(left.length)] : ''; };

  /* ---- a game on paper or alone ---- */
  E.create = function (o) {
    var letters = o.letters.filter(function (l, i, a) { return a.indexOf(l) === i; });
    return { mode: o.mode === 'solo' ? 'solo' : 'paper', letters: letters, script: o.script || '', rounds: Math.max(1, Math.min(o.rounds || 5, letters.length)), cols: o.cols.slice(), people: o.mode === 'solo' ? [''] : o.people.slice(0, 10),
      secs: o.secs || 0, phase: 'ready', used: [], letter: '', start: 0, end: 0, cells: [], ans: {}, why: {}, done: [] };
  };
  E.begin = function (g, now, rnd) {
    if (g.phase !== 'ready') return false; var l = E.draw(g.letters, g.used, rnd); if (!l) return false;
    g.letter = l; g.used.push(l); g.start = now; g.end = g.secs ? now + g.secs * 1000 : 0; g.ans = {}; g.why = {}; g.cells = []; g.phase = 'play'; return true;
  };
  E.stop = function (g) {
    if (g.phase !== 'play') return false; g.phase = 'score';
    if (g.mode === 'solo') { g.why = E.check(g.ans, g.cols, g.letter); g.cells = [g.cols.map(function (c) { return g.why[c] === 'ok' ? 10 : 0; })]; }
    else g.cells = g.people.map(function () { return g.cols.map(function () { return 10; }); });
    return true;
  };
  E.next = function (v) { return PTS[(PTS.indexOf(v) + 1) % PTS.length]; };
  E.set = function (g, p, c, v) { if (g.phase !== 'score' || !g.cells[p] || c < 0 || c >= g.cols.length || PTS.indexOf(v) < 0) return false; g.cells[p][c] = v; return true; };
  E.close = function (g) {
    if (g.phase !== 'score') return false;
    g.done.push(g.mode === 'solo' ? { letter: g.letter, cells: g.cells, ans: g.ans } : { letter: g.letter, cells: g.cells });
    g.cells = []; g.letter = ''; g.ans = {}; g.why = {}; g.start = g.end = 0; g.phase = g.done.length >= g.rounds ? 'over' : 'ready'; return true;
  };
  /* a round that is over can be corrected */
  E.fix = function (g, r, p, c, v) { if (!g.done[r] || !g.done[r].cells[p] || c < 0 || c >= g.cols.length || PTS.indexOf(v) < 0) return false; g.done[r].cells[p][c] = v; return true; };
  E.sum = function (row) { return (row || []).reduce(function (a, b) { return a + b; }, 0); };
  E.totals = function (g) { return g.people.map(function (_, i) { return g.done.reduce(function (a, d) { return a + E.sum(d.cells[i]); }, 0); }); };
  /* places: the same total gives the same place (1, 1, 3) */
  E.places = function (totals) { return totals.map(function (t) { return 1 + totals.filter(function (x) { return x > t; }).length; }); };

  /* ---- everyone on the own phone: points by the rule ----
     sheets: [{ id, a: { column: word } }]; marks: { 'column|word': 1 | 0 } = what the host decided about a word (for everybody who wrote it).
     Result: { id: { column: { w, p, why } } }: 10 alone, 5 when two or more have it, 0 = empty, wrong or struck out ('struck'). */
  E.key = function (col, word) { return col + '|' + E.norm(word); };
  E.score = function (sheets, cols, token, marks) {
    var res = {}, count = {}; marks = marks || {};
    sheets.forEach(function (s) {
      var why = E.check(s.a, cols, token); res[s.id] = {};
      cols.forEach(function (c) { var w = String((s.a && s.a[c]) || '').replace(/\s+/g, ' ').trim(), k = E.key(c, w), y = why[c], m = marks[k]; if (y !== 'empty' && m === 1) y = 'ok'; else if (y === 'ok' && m === 0) y = 'struck'; res[s.id][c] = { w: w, p: 0, why: y }; if (y === 'ok') count[k] = (count[k] || 0) + 1; });
    });
    sheets.forEach(function (s) { cols.forEach(function (c) { var x = res[s.id][c]; if (x.why === 'ok') x.p = count[E.key(c, x.w)] > 1 ? 5 : 10; }); });
    return res;
  };
  E.rowSum = function (row, cols) { return cols.reduce(function (a, c) { return a + ((row && row[c] && row[c].p) || 0); }, 0); };

  /* what was kept on the device, checked before it is used */
  E.clean = function (g) {
    if (!g || typeof g !== 'object' || ['ready', 'play', 'score', 'over'].indexOf(g.phase) < 0 || ['paper', 'solo'].indexOf(g.mode) < 0) return null;
    var strs = function (a, max) { return Array.isArray(a) && a.length <= max && a.every(function (x) { return typeof x === 'string' && x.length < 60; }); }, n = g.people && g.people.length;
    if (!strs(g.letters, 60) || !g.letters.length || !strs(g.used, 60) || !strs(g.cols, 6) || !g.cols.length || !strs(g.people, 10) || !n || !Array.isArray(g.done) || !(g.rounds >= 1 && g.rounds <= g.letters.length) || g.done.length > g.rounds) return null;
    var grid = function (c) { return Array.isArray(c) && c.length === n && c.every(function (r) { return Array.isArray(r) && r.length === g.cols.length && r.every(function (v) { return PTS.indexOf(v) >= 0; }); }); };
    if (!g.done.every(function (d) { return d && typeof d.letter === 'string' && grid(d.cells); })) return null;
    if (g.phase === 'score' && !grid(g.cells)) return null;
    if ((g.phase === 'play' || g.phase === 'score') && g.letters.indexOf(g.letter) < 0) return null;
    if (!g.ans || typeof g.ans !== 'object') g.ans = {}; if (!g.why || typeof g.why !== 'object') g.why = {};
    if ((g.phase === 'over') !== (g.done.length === g.rounds)) return null;
    return g;
  };

  root.NpatEngine = E;
  if (typeof module !== 'undefined' && module.exports) module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
