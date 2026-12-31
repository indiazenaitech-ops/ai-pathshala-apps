/* Typing Tutor (apps/typing-tutor): the letters of a text, what is right and wrong, speed and accuracy, without any page: window.TYPE.
   Also used by the page "how fast do I type" (quick/typing-speed-test/, tools/entries/). Text is compared letter by letter as people see letters
   (grapheme clusters, Intl.Segmenter), so क्षि or கொ count as one character each. Tests: tools/tests/typing-tutor.test.js and tools/tests/_entries.check.js. */
(function (root) {
  'use strict';
  var segCache = {};
  function segmenter(lang) {
    if (typeof Intl === 'undefined' || !Intl.Segmenter) return null;
    var k = lang || 'und';
    if (!segCache[k]) {
      try { segCache[k] = new Intl.Segmenter(lang || undefined, { granularity: 'grapheme' }); }
      catch (e) { segCache[k] = new Intl.Segmenter(undefined, { granularity: 'grapheme' }); }
    }
    return segCache[k];
  }
  var MARK;
  try { MARK = new RegExp('^[\\p{M}]$', 'u'); } catch (e) { MARK = /^[̀-ͯऀ-ःऺ-ॏঁ-ঃ়-্ਁ-ਃ਼-੍ઁ-ઃ઼-્ଁ-ଃ଼-୍ஂா-்ఀ-ఄా-్ಁ-ಃ಼-್ഀ-ഃാ-്ً-ٟ]$/; }
  /* split into user-perceived characters (grapheme clusters) */
  function graphemes(s, lang) {
    if (!s) return [];
    var sg = segmenter(lang), out = [];
    if (sg) {
      var it = sg.segment(s)[Symbol.iterator](), r;
      while (!(r = it.next()).done) out.push(r.value.segment);
      return out;
    }
    Array.from(s).forEach(function (c) { if (out.length && MARK.test(c)) out[out.length - 1] += c; else out.push(c); });
    return out;
  }
  /* make text from any keyboard / IME comparable: one Unicode form, plain quotes and dashes,
     old Malayalam chillu sequences, Arabic → Urdu letters, no invisible joiners */
  function normCommon(s) {
    s = String(s == null ? '' : s);
    try { s = s.normalize('NFC'); } catch (e) { }
    return s
      .replace(/ന്‍/g, 'ൻ').replace(/ണ്‍/g, 'ൺ').replace(/ര്‍/g, 'ർ')
      .replace(/ല്‍/g, 'ൽ').replace(/ള്‍/g, 'ൾ').replace(/ക്‍/g, 'ൿ')
      .replace(/[​‌‍⁠﻿­]/g, '')
      .replace(/[‘’‚‛′]/g, '\'').replace(/[“”„‟″]/g, '"')
      .replace(/[‐-―−]/g, '-').replace(/…/g, '...')
      .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
      .replace(/[  -   　\t\r\n]/g, ' ');
  }
  function normTarget(s) { return normCommon(s).replace(/ {2,}/g, ' ').trim(); }
  function normTyped(s) { return normCommon(s); }
  /* Is the typed letter g the same as the target letter? Indian-language keyboards often have no key for
     the danda or the Urdu full stop / comma, so the plain keyboard sign is accepted too. */
  var EQUIV = { '।': '|.', '۔': '.', '،': ',', '؟': '?', '؛': ';' };
  function same(g, tg) { return g === tg || (g.length === 1 && EQUIV[tg] !== undefined && EQUIV[tg].indexOf(g) >= 0); }
  /* Is the typed letter g a half-built version of the target letter (the keyboard is still adding to it)?
     Compared in decomposed form, so two-part vowel signs typed in two steps (Tamil கெ + ா = கொ, Malayalam,
     Kannada, Bengali, Odia) and Malayalam chillu letters typed as letter + virama + ZWJ are not mistakes. */
  var CHILLU = { 'ൺ': 'ണ്', 'ൻ': 'ന്', 'ർ': 'ര്', 'ൽ': 'ല്', 'ൾ': 'ള്', 'ൿ': 'ക്' };
  function cmpKey(s) {
    try { s = s.normalize('NFD'); } catch (e) { }
    return s.replace(/[ൺൻർൽൾൿ]/g, function (c) { return CHILLU[c]; }).replace(/[يى]/g, 'ی');
  }
  function building(g, tg) {
    if (!g || g === tg) return false;
    var kg = cmpKey(g), kt = cmpKey(tg);
    return kt.length >= kg.length && kt.indexOf(kg) === 0;
  }

  /* ---- one run ----
     r: { text, lang, nat (typed in an own script: speed = letters a minute; else words a minute, five letters are a word), T (the letters to type),
          st (what each typed letter is now: ok, bad, pend = the keyboard is still building it), committed (what was counted), typedLen, strokes, errors } */
  function run(text, lang, nat) { return { text: text, lang: lang, nat: !!nat, T: graphemes(text, lang), st: [], committed: [], typedLen: 0, strokes: 0, errors: 0 }; }
  /* the typed letters G against the text T: a list of ok, bad and pend. any(letter of the text) = every key counts as right for it */
  function judge(G, T, any) {
    var n = Math.min(G.length, T.length), st = new Array(n);
    for (var i = 0; i < n; i++) {
      if (same(G[i], T[i])) st[i] = 'ok';
      else if (any && any(T[i])) st[i] = 'ok';
      else if (i === G.length - 1 && building(G[i], T[i])) st[i] = 'pend';   /* the keyboard is still building this letter */
      else st[i] = 'bad';
    }
    return st;
  }
  /* count a keystroke each time a position becomes right or wrong; a wrong one is a mistake */
  function commit(r, st) {
    var c = r.committed, len = Math.max(c.length, st.length);
    for (var i = 0; i < len; i++) {
      var ns = st[i];
      if (ns === 'ok' || ns === 'bad') {
        if (c[i] !== ns) { r.strokes++; if (ns === 'bad') r.errors++; c[i] = ns; }
      } else c[i] = undefined;
    }
    c.length = st.length;
  }
  function correct(r) { var n = 0; for (var i = 0; i < r.st.length; i++) if (r.st[i] === 'ok') n++; return n; }
  /* right letters a minute in an own script, else words a minute */
  function speed(r, ms) {
    var min = Math.max(ms, 1000) / 60000, c = correct(r);
    return r.nat ? c / min : c / 5 / min;
  }
  function accuracy(r) { return r.strokes ? (r.strokes - r.errors) / r.strokes * 100 : 100; }
  /* never 100 when there was a mistake */
  function shown(r, a) { var x = Math.round(a); if (x === 100 && r.errors > 0) x = 99; return x; }

  root.TYPE = { graphemes: graphemes, normTarget: normTarget, normTyped: normTyped, same: same, building: building, run: run, judge: judge, commit: commit, correct: correct, speed: speed, accuracy: accuracy, shown: shown };
})(typeof window === 'undefined' ? globalThis : window);
