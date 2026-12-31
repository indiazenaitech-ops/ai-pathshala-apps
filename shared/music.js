/* Background music for the games (and, for those who switch it on, for the other tools).
   Nothing is downloaded and nobody else's recording is used: the device plays the notes below on its own little instruments.
   A piece of about a minute is mixed once, in the background (Worker), then it goes round and round; that costs the phone next to nothing.
   Loaded by shared/edu.js ("music") only when music is really going to play. Check: node tools/tests/_music.check.js; to listen: node tools/music_wav.js

   A tune: key (Hz of Sa / do), step (seconds of one letter), bar (letters per bar), parts [{ inst, vol, pan, oct, notes }].
   Notes: S r R g G m M P d D n N as in sargam (S R G m P D N = do re mi fa so la ti); ' = octave up, , = octave down; - = hold on; . = rest. Bars are divided by |. */
(function (root) {
  'use strict';
  var RATE = 32000, SEMI = { S: 0, r: 1, R: 2, g: 3, G: 4, m: 5, M: 6, P: 7, d: 8, D: 9, n: 10, N: 11 };
  function times(s, n) { var a = []; while (n--) a.push(s); return a.join(' | '); }

  /* ---------------- the tunes: three for each site ---------------- */
  var CHORD = { C: 'S G P', Am: 'D, S G', F: 'm, D, S', G: 'P, N, R', Em: 'G, P, N,', Dm: 'R m D', G7: 'P, m R', C7: 'S G N', Am7: 'D, P G', F7: 'D, S G', Dm7: 'R m S\'', Em7: 'G, P, R' };
  var IN_CALM = [
    'G - R G P - - - | G P D P G - R - | G - R S D, - - - | S - - - - . . .',
    'G - R G P - - - | P D S\' - D - P - | G P G R S - R - | S - - - - . . .',
    'P - - D S\' - - - | S\' R\' G\' R\' S\' - D - | P - D P G - - - | R G P - G - R -',
    'G - - R S - - - | D, S R - G - - - | P - G R S - D, - | S - - - - - . .'];
  var IN_PLAY = [
    'S - G - P - G P | D - P - G - - - | m - G - R - S R | G - - - R - - .',
    'S - G - P - G P | D - S\' - D - P - | G - P m G - R - | S - - - - . . .',
    'P - - - D - S\' - | N - D - P - - - | m - - - P - D - | P - m - G - - .',
    'G - - - m - P - | D - P - m - G - | R - G - m - R - | S - - - - - . .'];
  var IN_BRISK = [
    'S - R G - m | P - - P m G | m - G R - G | S - - - - .', 'S - R G - m | P - D P m G | R - G m G R | S - - - - .',
    'S\' - - n - D | P - - D - P | m - P D - P | G - - - - .', 'm - - G - R | G - m P - m | G - R S - R | S - - - - .'];
  var W_CALM = [
    'G - P - D - - - | P - G - R - S - | m - D - S\' - D - | P - - - - . . .',
    'D - S\' - D - - - | P - N - P - G - | G - P - D - P - | m - G - R - - .',
    '. . G\' - - - R\' - | S\' - - - D - - . | . . D - - - S\' - | N - - - P - - .',
    '. . S\' - - - D - | P - - - G - - . | . . m - G - R - | S - - - - - . .'];
  var W_PLAY = [
    'G - P - S\' - P - | D - S\' - D - P - | D - m - D - S\' - | N - P - R - . .',
    'G - P - S\' - P - | D - S\' - R\' - S\' - | D - S\' - N - R\' - | S\' - - - . . . .',
    'D - - m - - D - | N - - P - - N - | P - - G - - P - | D - S\' - D - - .',
    'D - - m - - D - | N - R\' - N - P - | S\' - P - G - P - | S\' - - - . . . .'];
  var W_BRISK = [
    'G P S\' P G\' - S\' - | R P N P R\' - N - | G D S\' D G\' - S\' - | G P N P G\' - N -',
    'm D S\' D m\' - S\' - | G P S\' P G\' - S\' - | R m D m R\' - D - | R P N P R\' - - .',
    'G\' - - - S\' - - - | R\' - - - N - - - | S\' - - - D - - - | P - - - G - - .',
    'D - - - S\' - - - | P - - - S\' - - - | m - D - R\' - D - | P - - - N - . .'];
  function j() { return Array.prototype.join.call(arguments, ' | '); }
  function chords(list) { return list.split(' '); }

  var TUNES = {
    /* a quiet evening: tanpura, santoor, flute (Bhupali) */
    'in-calm': { key: 146.83, step: 0.45, bar: 8, swing: 0, room: 0.30, parts: [
      { inst: 'tanpura', vol: 0.12, pan: 0, notes: times('P, - S - S - S, -', 16) },
      { inst: 'santoor', vol: 0.66, pan: -0.25, oct: 1, notes: j(IN_CALM[0], IN_CALM[1], times('. . . . . . . .', 4), IN_CALM[3]) },
      { inst: 'flute', vol: 0.17, pan: 0.2, oct: 1, notes: j(times('. . . . . . . .', 8), IN_CALM[2], times('. . . . . . . .', 4)) },
      { inst: 'santoor', vol: 0.20, pan: 0.35, oct: 1, notes: j(times('. . . . . . . .', 8), times('S P S\' P G P S\' P', 1), times('S D S\' D P D S\' D', 1), times('S P S\' P G P S\' P', 1), times('R P D P R P D P', 1), times('. . . . . . . .', 4)) },
      { inst: 'santoor', vol: 0.17, pan: 0.45, oct: 2, late: 2, notes: j(IN_CALM[0], IN_CALM[1], times('. . . . . . . .', 4), IN_CALM[3]) }] },
    /* an afternoon with the family: santoor, flute, tabla (keherwa, eight beats) */
    'in-play': { key: 146.83, step: 0.29, bar: 8, swing: 0.04, room: 0.22, parts: [
      { inst: 'tanpura', vol: 0.10, pan: 0, notes: times('S - - - P, - - -', 28) },
      { inst: 'bass', vol: 0.33, pan: 0, oct: -1, notes: j(times(j('S - - - P - S -', 'S - - - D - P -', 'm - - - m - P -', 'P - - - P - R -', 'S - - - P - S -', 'm - - - m - D -', 'P - - - P - P -', 'S - - - S - . .'), 1),
        j('S - - - P - S -', 'P - - - P - R -', 'm - - - m - D -', 'S - - - P - S -', 'S - - - P - S -', 'm - - - m - D -', 'P - - - P - R -', 'S - - - S - . .'),
        j('S - - - P - S -', 'S - - - D - P -', 'm - - - m - P -', 'P - - - P - R -', 'S - - - P - S -', 'm - - - m - D -', 'P - - - P - P -', 'S - - - S - . .'), times('S - - - P - S -', 4)) },
      { inst: 'santoor', vol: 0.66, pan: -0.2, oct: 1, notes: j(IN_PLAY[0], IN_PLAY[1], times('. . G . . P . .', 1), times('. . R . . P . .', 1), times('. . D . . S\' . .', 1), times('. . G . . P . .', 1), times('. . G . . P . .', 1), times('. . D . . S\' . .', 1), times('. . R . . P . .', 1), times('. . G . . P . .', 1), IN_PLAY[0], IN_PLAY[1], 'S - P - G - P - | S\' - P - G - P - | S - P - G - P - | S\' - - - . . . .') },
      { inst: 'flute', vol: 0.22, pan: 0.22, oct: 1, notes: j(times('. . . . . . . .', 8), IN_PLAY[2], IN_PLAY[3], times('. . . . . . . .', 12)) },
      { inst: 'marimba', vol: 0.23, pan: 0.3, oct: 2, notes: j(times('. . . . . . . .', 16), IN_PLAY[0], IN_PLAY[1], times('. . . . . . . .', 4)) },
      { inst: 'tabla', vol: 0.35, pan: 0.05, notes: j(times('x k n t n k y n', 27), 'x k n t x . . .') }] },
    /* a fair: kalimba and dholak (dadra, six beats) */
    'in-brisk': { key: 174.61, step: 0.205, bar: 6, swing: 0, room: 0.18, parts: [
      { inst: 'bass', vol: 0.30, pan: 0, oct: -1, notes: times('S - - P - - | S - - P - - | m - - S\' - - | S - - P - - | S - - P - - | S - - P - - | P - - R - - | S - - S - . | S - - P - - | S - - P - - | m - - S\' - - | S - - P - - | m - - S\' - - | S - - P - - | P - - R - - | S - - S - .', 3) },
      { inst: 'kalimba', vol: 0.49, pan: -0.15, oct: 1, notes: j(IN_BRISK[0], IN_BRISK[1], IN_BRISK[2], IN_BRISK[3], IN_BRISK[0], IN_BRISK[1], times('. . . . . .', 8), IN_BRISK[0], IN_BRISK[1], IN_BRISK[2], IN_BRISK[3]) },
      { inst: 'flute', vol: 0.25, pan: 0.2, oct: 1, notes: j(times('. . . . . .', 24), IN_BRISK[2], IN_BRISK[3], times('. . . . . .', 16)) },
      { inst: 'santoor', vol: 0.24, pan: 0.35, oct: 1, notes: times('. . G . . P | . . G . . P | . . D . . S\' | . . G . . P | . . G . . P | . . G . . P | . . R . . P | . . G . . P | . . G . . P | . . G . . P | . . D . . S\' | . . G . . P | . . D . . S\' | . . G . . P | . . R . . P | . . G . . P', 3) },
      { inst: 'tabla', vol: 0.28, pan: 0.05, notes: j(times('x . n k t n', 47), 'x . n x . .') }] },

    /* rain on the window: soft keys and a kalimba */
    'w-calm': { key: 130.81, step: 0.40, bar: 8, swing: 0.10, room: 0.28, parts: [
      { inst: 'keys', vol: 0.15, pan: -0.1, chords: chords('C7 Am7 F7 G7 F7 Em7 Am7 Dm7 C7 Am7 F7 G7 F7 Am7 Dm7 C7'), beat: 'x - - x - - - .' },
      { inst: 'bass', vol: 0.42, pan: 0, oct: -1, notes: 'S - - - - - P - | D, - - - - - G - | m, - - - - - S - | P, - - - - - R - | m, - - - - - S - | G, - - - - - N, - | D, - - - - - G - | R - - - P, - - - | S - - - - - P - | D, - - - - - G - | m, - - - - - S - | P, - - - - - R - | m, - - - - - S - | D, - - - - - G - | R - - - P, - - - | S - - - - - . .' },
      { inst: 'kalimba', vol: 0.58, pan: 0.2, oct: 1, notes: j(W_CALM[0], W_CALM[1], W_CALM[2], W_CALM[3]) },
      { inst: 'brush', vol: 0.26, pan: 0.1, notes: j(times('o . h . s . h .', 15), 'o . h . s . . .') }] },
    /* a picnic: plucked strings and a marimba */
    'w-play': { key: 130.81, step: 0.28, bar: 8, swing: 0.05, room: 0.18, parts: [
      { inst: 'guitar', vol: 0.32, pan: -0.25, oct: 1, chords: chords('C Am F G C Am G C F G Em Am F G C C C Am F G C Am G C C Am F G'), pick: '0 . 1 2 . 1 2 1' },
      { inst: 'bass', vol: 0.32, pan: 0, oct: -1, notes: 'S - - - P - S - | D, - - - G - D, - | m, - - - S - m, - | P, - - - R - P, - | S - - - P - S - | D, - - - G - D, - | P, - - - R - P, - | S - - - S - . . | m, - - - S - m, - | P, - - - R - P, - | G, - - - N, - G, - | D, - - - G - D, - | m, - - - S - m, - | P, - - - R - P, - | S - - - P - S - | S - - - S - . . | S - - - P - S - | D, - - - G - D, - | m, - - - S - m, - | P, - - - R - P, - | S - - - P - S - | D, - - - G - D, - | P, - - - R - P, - | S - - - S - . . | S - - - P - S - | D, - - - G - D, - | m, - - - S - m, - | P, - - - R - P, -' },
      { inst: 'marimba', vol: 0.65, pan: 0.15, oct: 1, notes: j(W_PLAY[0], W_PLAY[1], times('. . . . . . . .', 8), W_PLAY[0], W_PLAY[1], times('. . . . . . . .', 4)) },
      { inst: 'keys', vol: 0.30, pan: 0.1, oct: 1, notes: j(times('. . . . . . . .', 8), W_PLAY[2], W_PLAY[3], times('. . . . . . . .', 12)) },
      { inst: 'brush', vol: 0.31, pan: 0.05, notes: j(times('o . h h s . h .', 27), 'o . h h s . s .') }] },
    /* a bicycle ride: kalimba in broken chords, plucked strings */
    'w-brisk': { key: 146.83, step: 0.25, bar: 8, swing: 0, room: 0.18, parts: [
      { inst: 'bass', vol: 0.32, pan: 0, oct: -1, notes: times('S - - S - - P, - | P, - - P, - - R - | D, - - D, - - G - | G, - - G, - - N, - | m, - - m, - - S - | S - - S - - G, - | R - - R - - D, - | P, - - P, - - P, -', 4) },
      { inst: 'kalimba', vol: 0.41, pan: -0.15, notes: j(W_BRISK[0], W_BRISK[1], W_BRISK[0], W_BRISK[1], times('. . . . . . . .', 8), W_BRISK[0], W_BRISK[1]) , oct: 1 },
      { inst: 'guitar', vol: 0.32, pan: 0.28, oct: 1, chords: chords('C G Am Em F C Dm G C G Am Em F C Dm G C G Am Em F C Dm G C G Am Em F C Dm G'), pick: '0 . 2 . 1 . 2 .' },
      { inst: 'marimba', vol: 0.73, pan: 0.1, notes: j(times('. . . . . . . .', 16), W_BRISK[2], W_BRISK[3], times('. . . . . . . .', 8)), oct: 1 },
      { inst: 'brush', vol: 0.31, pan: 0, notes: j(times('o h . h s h . h', 31), 'o h . h s . s s') }] }
  };

  /* which tune: calm for thinking, play for a round with family or friends, brisk for quick hands; every other tool: calm. The place in the list gives each game its own key and pace */
  var MOOD = { calm: 'chess sudoku solitaire word-search picture-logic brain-puzzles tile-pairs memory-match four-baskets pen-paper-games indian-board-games rangoli-blocks rangoli-maker colouring-book spider-freecell jigsaw-puzzle call-break',
    play: 'ludo snakes-ladders chowka-bara carrom party-games raja-mantri truth-dare name-place-animal-thing hand-cricket team-race team-bingo team-activities same-wave secret-words find-the-spy team-survival talk-and-fix flip-coin-roll-dice',
    brisk: 'fruit-merge bangle-sort bee-garden kirana-shelves kite-tangle mithai-match' };
  function choose(slug, abroad) { for (var k in MOOD) { var i = MOOD[k].split(' ').indexOf(slug); if (i >= 0) return { id: (abroad ? 'w-' : 'in-') + k, turn: i % 5 }; } return { id: (abroad ? 'w-' : 'in-') + 'calm', turn: 0 }; }

  /* ---------------- the instruments: each gives one note as numbers, -1 to 1 ---------------- */
  function noise(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 2147483648 - 1; }; }
  /* a plucked string (Karplus and Strong): a burst of noise that goes round a loop as long as one swing of the string */
  function string(f, sec, o) {
    var n = Math.round(sec * RATE), out = new Float32Array(n), period = RATE / f - o.damp, len = Math.floor(period - 0.3), frac = period - len, buf = new Float32Array(len), rnd = noise(Math.round(f * 7) + 11), i, k, last = 0, y = 0;
    for (i = 0; i < len; i++) { y += (rnd() - y) * o.bright; buf[i] = y; }
    var at = Math.max(1, Math.round(len * o.at)), copy = buf.slice();
    for (i = 0; i < len; i++) buf[i] = copy[i] - copy[(i + at) % len];        /* where the string is struck */
    var g = Math.pow(0.001, 1 / (f * o.ring)), ap = (1 - frac) / (1 + frac), x1 = 0, y1 = 0, p = 0;
    for (i = 0; i < n; i++) {
      k = buf[p]; var lp = k * (1 - o.damp) + last * o.damp; last = k;
      var a = ap * lp + x1 - ap * y1; x1 = lp; y1 = a; buf[p] = a * g; out[i] = k; p = p === len - 1 ? 0 : p + 1;
    }
    return out;
  }
  function partials(f, sec, list, attack) {        /* bars and tines: a few pure tones, each fading at its own pace */
    var n = Math.round(sec * RATE), out = new Float32Array(n);
    list.forEach(function (p) { var w = 2 * Math.PI * f * p[0] / RATE, a = p[1], d = Math.pow(0.001, 1 / (p[2] * RATE)); if (f * p[0] > RATE * 0.45) return; for (var i = 0; i < n; i++) { out[i] += Math.sin(w * i) * a; a *= d; } });
    var at = Math.round((attack || 0.002) * RATE); for (var i = 0; i < at; i++) out[i] *= i / at;
    return out;
  }
  function fade(b, sec) { var n = Math.min(b.length, Math.round(sec * RATE)); for (var i = 0; i < n; i++) b[b.length - 1 - i] *= i / n; return b; }
  var INST = {
    santoor: function (f) { var a = string(f, 2.2, { bright: 0.5, at: 0.13, ring: 1.7, damp: 0.16 }), b = string(f * 1.0015, 2.2, { bright: 0.42, at: 0.21, ring: 1.4, damp: 0.2 }); for (var i = 0; i < a.length; i++) a[i] = (a[i] + b[i]) * 0.7; return fade(a, 0.3); },
    guitar: function (f) { return fade(string(f, 1.5, { bright: 0.42, at: 0.2, ring: 1.0, damp: 0.42 }), 0.3); },
    tanpura: function (f) {        /* its long buzzing tone: the overtones bloom after the stroke */
      var n = Math.round(4.2 * RATE), out = new Float32Array(n);
      for (var h = 1; h <= 14 && f * h < 5200; h++) { var w = 2 * Math.PI * f * h * (1 + h * h * 0.00001) / RATE, peak = (0.03 + h * 0.035) * RATE, amp = Math.pow(h, -0.75) * (h === 1 ? 0.7 : 1), dec = (3.4 - h * 0.13) * RATE; for (var i = 0; i < n; i++) out[i] += Math.sin(w * i + h * 1.7) * amp * (i < peak ? i / peak : Math.exp(-(i - peak) / dec * 2.6)); }
      for (var k = 0; k < n; k++) out[k] *= 0.3; return fade(out, 0.8);
    },
    kalimba: function (f) { return fade(partials(f, 1.8, [[1, 0.8, 1.5], [2.0, 0.09, 0.9], [5.4, 0.12, 0.16], [8.9, 0.04, 0.07]], 0.0025), 0.3); },
    marimba: function (f) { return fade(partials(f, 1.1, [[1, 0.85, 0.85], [3.93, 0.17, 0.22], [9.6, 0.05, 0.07]], 0.0025), 0.2); },
    keys: function (f, sec) {        /* an electric piano: one tone bends another, less and less */
      var n = Math.round((sec + 0.5) * RATE), out = new Float32Array(n), w = 2 * Math.PI * f / RATE;
      for (var i = 0; i < n; i++) { var t = i / RATE, e = Math.exp(-t * 1.25), m = 0.9 * Math.exp(-t * 3.2) + 0.16; out[i] = (Math.sin(w * i + m * Math.sin(w * i)) * 0.7 + Math.sin(w * 14 * i) * 0.035 * Math.exp(-t * 22) * (f * 14 < 15000 ? 1 : 0)) * e * Math.min(1, t / 0.006); }
      return fade(out, 0.45);
    },
    bass: function (f, sec) { var n = Math.round(Math.min(1.6, sec + 0.15) * RATE), out = new Float32Array(n), w = 2 * Math.PI * f / RATE; for (var i = 0; i < n; i++) { var t = i / RATE; out[i] = (Math.sin(w * i) * 0.8 + Math.sin(2 * w * i) * 0.24 * Math.exp(-t * 4) + Math.sin(3 * w * i) * 0.09 * Math.exp(-t * 7)) * Math.exp(-t * 1.5) * Math.min(1, t / 0.009); } return fade(out, 0.12); }
  };
  /* the flute plays whole phrases: it slides from note to note (meend) and trembles a little on the long ones */
  function flute(notes, total) {
    var out = new Float32Array(total), rnd = noise(77), ph = 0, f = 0, env = 0, lp = 0, bp = 0;
    notes.forEach(function (nt, k) {
      var a = Math.round(nt.t * RATE), len = Math.round(nt.d * RATE), next = notes[k + 1], tied = next && Math.abs(next.t - nt.t - nt.d) < 0.03, before = notes[k - 1], tiedIn = before && Math.abs(nt.t - before.t - before.d) < 0.03, tail = tied ? 0 : Math.round(0.16 * RATE);
      if (!tiedIn) { f = nt.f * 0.985; env = 0; }
      for (var i = 0; i < len + tail; i++) {
        var p = a + i; if (p >= total) break;
        var t = i / RATE; f += (nt.f - f) * 0.0011;
        var vib = 1 + 0.0045 * Math.min(1, Math.max(0, (t - 0.28) * 3)) * Math.sin(2 * Math.PI * 5.1 * t);
        var to = i >= len ? 0 : tiedIn && t < 0.05 ? 0.72 : 1; env += (to - env) * (to ? 0.0009 : 0.0010);
        ph += 2 * Math.PI * f * vib / RATE; var air = rnd(); lp += (air - lp) * 0.22; bp += (lp - bp) * 0.05;
        out[p] += (Math.sin(ph) * 0.72 + Math.sin(2 * ph) * 0.13 + Math.sin(3 * ph) * 0.055 + (lp - bp) * 0.10) * env * 0.5;
      }
    });
    return out;
  }
  /* drums: x dha, n na, t tin, y dhin, k ke (tabla); o soft kick, s brush, h shaker */
  var DRUM = {};
  (function () {
    function low(f0, f1, sec, a) { var n = Math.round(sec * RATE), o = new Float32Array(n), ph = 0; for (var i = 0; i < n; i++) { var t = i / RATE; ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t * 18)) / RATE; o[i] = Math.sin(ph) * a * Math.exp(-t * 5.2 / sec) * Math.min(1, t / 0.003); } return fade(o, 0.03); }
    function add(a, b) { var o = new Float32Array(Math.max(a.length, b.length)); o.set(a); for (var i = 0; i < b.length; i++) o[i] += b[i]; return o; }
    function dust(sec, a, hp, lpf, seed) { var n = Math.round(sec * RATE), o = new Float32Array(n), r = noise(seed), l = 0, h = 0; for (var i = 0; i < n; i++) { var x = r(); l += (x - l) * lpf; h += (l - h) * hp; o[i] = (l - h) * a * Math.exp(-i / n * 5) * Math.min(1, i / (0.002 * RATE)); } return fade(o, 0.01); }
    DRUM.make = function (c) {
      var na = function () { return partials(392, 0.24, [[1, 0.42, 0.14], [2.0, 0.2, 0.18], [3.01, 0.12, 0.12], [4.05, 0.05, 0.08]], 0.0012); }, tin = function () { return partials(392, 0.42, [[1, 0.4, 0.4], [2.0, 0.12, 0.28], [3.01, 0.05, 0.14]], 0.002); }, ge = function (a) { return low(128, 84, 0.42, a); };
      return c === 'x' ? add(ge(0.85), na()) : c === 'n' ? na() : c === 't' ? tin() : c === 'y' ? add(ge(0.6), tin()) : c === 'k' ? dust(0.05, 0.6, 0.12, 0.35, 5) : c === 'o' ? low(110, 52, 0.24, 1) : c === 's' ? dust(0.2, 0.75, 0.25, 0.55, 9) : dust(0.06, 0.55, 0.5, 0.9, 13);
    };
  })();

  function even(b, soft) { var w = Math.round(0.05 * RATE), top = 0, e = 0, i, lp = 0; for (i = 0; i < b.length; i++) { lp += (b[i] - lp) * soft; b[i] = lp * Math.min(1, i / (0.003 * RATE)); } for (i = 0; i < b.length; i++) { e += b[i] * b[i]; if (i >= w) e -= b[i - w] * b[i - w]; if (e > top) top = e; } var g = 0.3 / Math.sqrt(top / w); for (i = 0; i < b.length; i++) b[i] *= g; return b; }
  var SOFT = { santoor: 0.38, guitar: 0.42, tanpura: 0.7, kalimba: 0.8, marimba: 0.8, keys: 0.8, bass: 0.9 };

  /* ---------------- mixing ---------------- */
  function hz(key, name) { var m = /^([SrRgGmMPdDnN])([',]*)$/.exec(name); if (!m) throw new Error('music: note ' + name); var o = 0; m[2].split('').forEach(function (c) { o += c === '\'' ? 1 : -1; }); return key * Math.pow(2, SEMI[m[1]] / 12 + o); }
  function plan(tune, key) {        /* the written notes as times and tones */
    var bars = 0, voices = tune.parts.map(function (p) {
      var list = [], pos = 0, mul = Math.pow(2, p.oct || 0), drum = p.inst === 'tabla' || p.inst === 'brush';
      if (p.chords) {
        p.chords.forEach(function (c, b) {
          var names = CHORD[c].split(' '), st = (p.pick || p.beat).split(' '); if (st.length !== tune.bar) throw new Error('music: pattern of ' + p.inst);
          st.forEach(function (x, i) { var d = 1; if (x === '.' || x === '-') return; while (st[i + d] === '-') d++; (p.pick ? [names[+x]] : names).forEach(function (nm, k) { list.push({ at: b * tune.bar + i, len: p.pick ? 2 : d, f: hz(key, nm) * mul, v: 1 - k * 0.12, off: p.pick ? 0 : k * 0.012 }); }); });
        });
        pos = p.chords.length * tune.bar;
      } else p.notes.split('|').forEach(function (bar) {
        var t = bar.trim().split(/\s+/); if (t.length !== tune.bar) throw new Error('music: a bar of ' + p.inst + ' has ' + t.length + ' letters: ' + bar);
        t.forEach(function (x) { if (x === '-') { if (list.length && !list[list.length - 1].shut) list[list.length - 1].len++; } else if (x === '.') { if (list.length) list[list.length - 1].shut = true; } else list.push(drum ? { at: pos, len: 1, drum: x, v: pos % tune.bar ? 0.8 : 1 } : { at: pos, len: 1, f: hz(key, x) * mul, v: pos % tune.bar === 0 ? 1 : pos % 2 ? 0.8 : 0.9 }); pos++; });
      });
      bars = Math.max(bars, pos / tune.bar); return { p: p, list: list, bars: pos / tune.bar };
    });
    voices.forEach(function (v) { if (v.bars !== bars) throw new Error('music: ' + v.p.inst + ' has ' + v.bars + ' bars, not ' + bars); });
    return { bars: bars, voices: voices };
  }
  /* steps(id, turn) -> { run: [functions], done: () => { left, right, rate, seconds } }: short jobs one after the other, so that a page without a Worker does not stand still */
  function steps(id, turn, only) {        /* only = the number of one part alone, for the check */
    var tune = TUNES[id]; if (!tune) throw new Error('music: no tune ' + id);
    turn = turn || 0; var key = tune.key * Math.pow(2, [0, 2, -1, 1, -2][turn % 5] / 12), step = tune.step * [1, 0.97, 1.03, 1.015, 0.985][turn % 5], pl = plan(tune, key), n = Math.round(pl.bars * tune.bar * step * RATE), L = new Float32Array(n), R = new Float32Array(n), wet = new Float32Array(n), rnd = noise(4321 + turn), run = [], cache = {};
    function lay(b, t, v, pan, room) {        /* what rings on past the end is heard again at the beginning: the ring has no seam */
      var at = Math.round(t * RATE), gl = v * Math.cos((pan + 1) * Math.PI / 4), gr = v * Math.sin((pan + 1) * Math.PI / 4), w = v * room, k = ((at % n) + n) % n;
      for (var i = 0; i < b.length; i++) { var x = b[i]; L[k] += x * gl; R[k] += x * gr; wet[k] += x * w; if (++k === n) k = 0; }
    }
    pl.voices.forEach(function (vc, no) {
      if (only !== undefined && no !== only) return;
      var p = vc.p, late = p.late ? 0.5 * step * p.late : 0, when = function (nt) { return (nt.at + (nt.at % 2 ? tune.swing : 0)) * step + (nt.off || 0) + late; };
      if (p.inst === 'flute') return run.push(function () { lay(flute(vc.list.map(function (nt) { return { t: when(nt), d: nt.len * step, f: nt.f }; }), n), 0, p.vol, p.pan, tune.room * 1.3); });
      for (var a = 0; a < vc.list.length; a += 60) (function (part) {
        run.push(function () { part.forEach(function (nt) {
          var c = nt.drum ? 'd' + nt.drum : Math.round(nt.f * 100) + (p.inst === 'keys' || p.inst === 'bass' ? '/' + nt.len : ''), b = cache[p.inst + c] || (cache[p.inst + c] = nt.drum ? DRUM.make(nt.drum) : even(INST[p.inst](nt.f, nt.len * step), SOFT[p.inst]));
          lay(b, when(nt) + rnd() * 0.005 + 0.005, p.vol * nt.v * (1 + rnd() * 0.09), p.pan, nt.drum ? tune.room * 0.45 : p.inst === 'bass' ? 0 : tune.room);
        }); });
      })(vc.list.slice(a, a + 60));
    });
    /* the room: eight echoes that feed on themselves, then two that blur them (Schroeder); twice round, so that the end flows into the beginning */
    [[L, [1187, 1361, 1523, 1709], [241, 83]], [R, [1213, 1327, 1571, 1667], [229, 89]]].forEach(function (side) {
      var sum = new Float32Array(n);
      side[1].forEach(function (d) { run.push(function () { var b = new Float32Array(d), p = 0, lp = 0, from = Math.max(0, n - RATE * 3), i, y; for (i = from; i < n; i++) { y = b[p]; lp += (y - lp) * 0.55; b[p] = wet[i] + lp * 0.86; if (++p === d) p = 0; } for (i = 0; i < n; i++) { y = b[p]; lp += (y - lp) * 0.55; b[p] = wet[i] + lp * 0.86; sum[i] += y; if (++p === d) p = 0; } }); });
      run.push(function () { side[2].forEach(function (d) { var b = new Float32Array(d), p = 0, from = n - RATE, i, y, x; for (i = from; i < n + n; i++) { var k = i < n ? i : i - n; x = i < n ? sum[k] : sum[k]; y = b[p]; b[p] = x + y * 0.5; if (i >= n) sum[k] = y - x * 0.5; if (++p === d) p = 0; } }); for (var i = 0; i < n; i++) side[0][i] += sum[i] * 0.42; });
    });
    /* the same loudness for every tune, the very top rounded off */
    if (only === undefined) run.push(function () { var e = 0, i, hl = 0, hr = 0; for (i = 0; i < n; i++) { hl += (L[i] - hl) * 0.006; hr += (R[i] - hr) * 0.006; L[i] -= hl; R[i] -= hr; e += L[i] * L[i] + R[i] * R[i]; } var g = 0.1 / Math.sqrt(e / (2 * n)); for (i = 0; i < n; i++) { L[i] = Math.tanh(L[i] * g * 1.1) / 1.1; R[i] = Math.tanh(R[i] * g * 1.1) / 1.1; } });
    return { run: run, done: function () { return { left: L, right: R, rate: RATE, seconds: n / RATE }; } };
  }
  function render(id, turn, only) { var s = steps(id, turn, only); s.run.forEach(function (f) { f(); }); return s.done(); }

  /* ---------------- in a Worker: mix and hand back ---------------- */
  if (typeof document === 'undefined' && typeof importScripts === 'function') {
    root.onmessage = function (e) { var r = render(e.data.id, e.data.turn); root.postMessage(r, [r.left.buffer, r.right.buffer]); };
    return;
  }
  if (typeof document === 'undefined') { module.exports = { TUNES: TUNES, render: render, RATE: RATE, INST: INST, MOOD: MOOD, choose: choose }; return; }

  /* ---------------- in the page: play ---------------- */
  var name = '', ctx = null, gain = null, src = null, want = false, making = false, level = 0.5, talk = 0, seen = 0, REST = 5 * 60 * 1000, url = (document.currentScript || {}).src;
  function mix(id, turn, then) {
    function here() { var s = steps(id, turn), i = 0; (function next() { if (!want) { making = false; return; } if (i < s.run.length) { s.run[i++](); setTimeout(next, 30); } else then(s.done()); })(); }
    var w; try { if (!url || location.protocol === 'file:') return here(); w = new Worker(url); } catch (e) { return here(); }
    w.onmessage = function (e) { w.terminate(); then(e.data); }; w.onerror = function () { w.terminate(); here(); }; w.postMessage({ id: id, turn: turn });
  }
  function loud() { return want && !document.hidden && Date.now() - seen < REST ? (talk ? 0.18 : 1) * level * level * 1.5 : 0; }
  function follow() { if (!ctx || !gain) return; var g = gain.gain, to = loud(), now = ctx.currentTime; if (g.to === to) return; g.to = to; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(to, now + (to ? (talk ? 0.25 : 1.6) : 0.35)); }
  function tick() {        /* a voice speaks: softer. Nobody there, or the page out of sight: silence, and the sound machine rests */
    if (!ctx) return; talk = 'speechSynthesis' in window && speechSynthesis.speaking ? 1 : 0; follow();
    var on = loud() > 0; if (!on && ctx.state === 'running') { if (!tick.off) tick.off = setTimeout(function () { tick.off = 0; if (!loud() && ctx.state === 'running') ctx.suspend(); }, 500); } else if (on && ctx.state !== 'running' && src) ctx.resume();
  }
  function start(o) {        /* o.ctx: made inside a touch or a key by edu.js: a browser gives no sound before one */
    want = true; seen = Date.now(); if (o.level !== undefined) level = o.level;
    if (!ctx) {
      ctx = o.ctx; if (!ctx) return false;
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { }        /* iPhone: the silent switch counts, and the person's own music plays on */
      gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination);
      ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown', 'pointermove'].forEach(function (ev) { document.addEventListener(ev, function () { var slept = Date.now() - seen >= REST; seen = Date.now(); if (slept || (want && src && ctx.state !== 'running')) tick(); }, { capture: true, passive: true }); });
      document.addEventListener('visibilitychange', function () { seen = Date.now(); tick(); }); window.addEventListener('pagehide', function () { if (ctx.state === 'running') ctx.suspend(); }); setInterval(tick, 700);
    }
    if (src || making) { tick(); return true; } making = true; var c = choose(o.slug, o.abroad); name = c.id + '/' + c.turn;
    mix(c.id, c.turn, function (r) {
      making = false; var b = ctx.createBuffer(2, r.left.length, r.rate); b.getChannelData(0).set(r.left); b.getChannelData(1).set(r.right);
      src = ctx.createBufferSource(); src.buffer = b; src.loop = true; src.connect(gain); src.start(); tick();
    });
    return true;
  }
  root.EDUMusic = { start: start, stop: function () { want = false; tick(); }, level: function (v) { level = v; tick(); }, state: function () { return { tune: name, want: want, making: making, ready: !!src, ctx: ctx ? ctx.state : 'none', to: gain ? gain.gain.to || 0 : 0, value: gain ? gain.gain.value : 0 }; } };
})(typeof self !== 'undefined' ? self : this);
