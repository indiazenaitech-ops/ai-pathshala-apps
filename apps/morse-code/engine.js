/* Morse code and UTF-8 (apps/morse-code): the pure part, without a page. window.MORSE.
   The table is the one of Recommendation ITU-R M.1677-1 (2009): letters, é, figures, punctuation and signs; a dash = 3 dots, 3 dots between
   letters, 7 between words. MORE holds signs that are often used but do not stand in it. */
(function () {
  'use strict';
  const LETTERS = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 'É': '..-..' };
  const FIGURES = { 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', 0: '-----' };
  const MARKS = { '.': '.-.-.-', ',': '--..--', ':': '---...', '?': '..--..', "'": '.----.', '-': '-....-', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '"': '.-..-.', '=': '-...-', '+': '.-.-.', '@': '.--.-.', '×': '-..-' };
  /* signs without a letter: written <SK> as radio people do, and read back the same way */
  const SIGNS = { '<KA>': '-.-.-', '<SN>': '...-.', '<SK>': '...-.-', '<HH>': '........' };
  const MORE = { '!': '-.-.--', ';': '-.-.-.', '&': '.-...', _: '..--.-', $: '...-..-', 'Ä': '.-.-', 'Ö': '---.', 'Ü': '..--', 'Ñ': '--.--' };
  const CODE = Object.assign({}, LETTERS, FIGURES, MARKS, SIGNS, MORE), CHAR = {};
  Object.keys(CODE).forEach((c) => { if (c !== '×') CHAR[CODE[c]] = c; }); CHAR['...---...'] = 'SOS';        /* the call for help is sent without pauses */
  /* figures first in Object.keys, so the order of a table is written down */
  const ORDER = { letters: Object.keys(LETTERS), figures: '1234567890'.split(''), marks: Object.keys(MARKS), more: Object.keys(MORE) };

  /* ---------------- what people type or paste as Morse ---------------- */
  const DOTS = /[.·•∙●⋅・․‧｡˙⦁◦○⚫⬤⏺▪▫◾◽⸱ꞏ。।۔*]/g, DASHES = /[-‐‑‒–—―−_ー─━▬➖⁃﹣－⸺⸻¯]/g, BARS = /[/|\\⁄∕／¦｜]/g;
  const NOTHING = /[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\ufe0e\ufe0f\u00ad]/g;
  function clean(s) {
    s = String(s).replace(NOTHING, '').replace(/\r\n?/g, '\n').replace(/\t/g, '   ').replace(/[\u00a0\u2000-\u200a\u202f\u3000]/g, ' ');
    /* "di-di-dit dah": the hyphens join, they are no dashes; only when every word of the text is one of these */
    const w = s.toLowerCase().match(/\p{L}+/gu); if (w && w.every((x) => /^(di|dit|dah|da)$/.test(x))) s = s.toLowerCase().replace(/(di|dit|dah|da)[-‐‑–]+(?=d)/g, '$1').replace(/dah?/g, '-').replace(/dit?/g, '.');
    /* phones and word processors turn "--" into one long dash: next to ordinary hyphens it stands for two ("—-" was "---"). A text with long dashes only is meant as it is. */
    if (/—/.test(s) && /-/.test(s)) s = s.replace(/—/g, '--');
    return s.replace(/…/g, '...').replace(/‥/g, '..').replace(DOTS, '.').replace(DASHES, '-').replace(BARS, '/');
  }
  /* only dots, dashes and what parts them: this is Morse, whichever box it was put into */
  const looksMorse = (s) => { const c = clean(s); return /^[.\-\s/]+$/.test(c) && (c.match(/[.-]/g) || []).length > 1; };
  /* far more letters than dots and dashes: this is text, also with a full stop at its end */
  const looksText = (s) => { const c = clean(s); return (c.match(/\p{L}/gu) || []).length > 2 * (c.match(/[.-]/g) || []).length; };

  /* Morse -> list of {ch, code} letters, {gap: 'w'} between words, {gap: 'l'} at the end of a line. A group that is not in the table keeps its place: {ch: '?', raw}. */
  function read(s) {
    const c = clean(s).replace(/^[\s/]+|[\s/]+$/g, ''), out = [], bad = []; if (!c) return { list: out, bad };
    const groups = c.split(/[\s/]+/), seps = c.match(/[\s/]+/g) || [], spaces = seps.filter((x) => /^ +$/.test(x)).map((x) => x.length), bars = seps.some((x) => x.includes('/'));
    /* scouts: one slash after a letter, two after a word. So it is when no letters are parted by spaces */
    const scouts = !spaces.length && seps.includes('/');
    /* two spaces are a word gap, unless other gaps are clearly wider */
    const min = spaces.length ? Math.min(...spaces) : 1, wide = bars || spaces.some((n) => n >= 3), stretched = !bars && min >= 2 && spaces.some((n) => n >= 2 * min);
    const kind = (x) => { if (x.includes('\n')) return 'l'; if (x.includes('/')) return scouts && x === '/' ? '' : 'w'; const n = x.length; if (stretched) return n >= 2 * min ? 'w' : ''; return n >= 3 || (n === 2 && !wide) ? 'w' : ''; };
    groups.forEach((g, i) => {
      const ch = CHAR[g]; if (ch) out.push({ ch, code: g }); else { out.push({ ch: '?', code: '', raw: g }); if (!bad.includes(g)) bad.push(g); }
      if (i < seps.length) { const k = kind(seps[i]); if (k) out.push({ gap: k }); }
    });
    return { list: out, bad };
  }
  const textOf = (list) => list.map((x) => (x.gap ? (x.gap === 'l' ? '\n' : ' ') : x.ch)).join('');

  /* ---------------- text -> Morse ---------------- */
  const SAME = { '’': "'", '‘': "'", '`': "'", '´': "'", '′': "'", '“': '"', '”': '"', '„': '"', '«': '"', '»': '"', '″': "''", '–': '-', '—': '-', '−': '-', '‐': '-', '‑': '-', '…': '...', '⁄': '/', '÷': ':', '*': '×', '[': '(', '{': '(', ']': ')', '}': ')', '।': '.', '۔': '.', '،': ',', '؟': '?', '؛': ';' };
  const FAR = { 'ß': 'SS', 'ẞ': 'SS', 'Æ': 'AE', 'Œ': 'OE', 'Ø': 'O', 'Ł': 'L', 'Đ': 'D', 'Ð': 'D', 'Þ': 'TH', 'İ': 'I', 'ı': 'I' };
  /* radio people write these signs too; they are the same as one of the table */
  const JOINED = { '<KA>': 0, '<SN>': 0, '<SK>': 0, '<HH>': 0, '<AS>': '&', '<AR>': '+', '<BT>': '=', '<KN>': '(', '<SOS>': 0 }, WAYS = Object.keys(JOINED);
  /* letters as a reader sees them: vowel signs, skin colours and joined emoji stay with what they belong to */
  function signs(s) {
    const out = []; let join = false, flag = 0;
    for (const c of s) {
      const f = /[\u{1f1e6}-\u{1f1ff}]/u.test(c), on = out.length && (join || /[\p{M}\u200c\u200d\ufe0e\ufe0f\u{1f3fb}-\u{1f3ff}]/u.test(c) || (f && flag % 2));
      if (on) out[out.length - 1] += c; else out.push(c); flag = f ? flag + 1 : 0; join = c === '\u200d';
    }
    return out;
  }
  function digit(c) { if (!/\p{Nd}/u.test(c)) return ''; let p = c.codePointAt(0), n = 0; while (n < 9 && /\p{Nd}/u.test(String.fromCodePoint(p - 1)) && (p - 1) % 16 !== 15) { p--; n++; } return String(n); }        /* १ ௧ १ -> 1: every script keeps its ten digits in a row */
  function write(text) {
    const s = String(text).replace(/\r\n?/g, '\n').replace(/<(ka|sn|sk|hh|as|ar|bt|kn|sos)>/gi, (m) => String.fromCharCode(0xe000 + WAYS.indexOf(m.toUpperCase()))), out = [], bad = [], swap = [];
    const put = (c) => out.push({ ch: c, code: CODE[c] }), gap = (k) => { const l = out[out.length - 1]; if (!l) return; if (l.gap) { if (k === 'l') l.gap = 'l'; } else out.push({ gap: k }); };
    const note = (a, b) => { if (!swap.some((x) => x[0] === a)) swap.push([a, b]); };
    signs(s).forEach((c) => {
      if (c === '\n') return gap('l'); if (/^\s+$/.test(c)) return gap('w'); if (!c.replace(NOTHING, '')) return;
      const w = WAYS[c.charCodeAt(0) - 0xe000]; if (w) return w === '<SOS>' ? out.push({ ch: 'SOS', code: '...---...' }) : put(JOINED[w] || w);
      const u = c.normalize('NFC').toUpperCase(); if (SAME[c]) return Array.from(SAME[c]).forEach(put); if (CODE[u]) return put(u);
      /* M.1677-1, 3.3 and 4.3: per cent goes as 0/0, per thousand as 0/00, a fraction as 1/2, each after a number with a hyphen */
      const part = c === '%' ? '0/0' : c === '‰' ? '0/00' : /^\d+⁄\d+$/.test(c.normalize('NFKD')) ? c.normalize('NFKD').replace('⁄', '/') : '';
      if (part) { const l = out[out.length - 1]; if (l && /^\d$/.test(l.ch || '')) put('-'); Array.from(part).forEach(put); return note(c, part); }
      const d = digit(c); if (d) return put(d);
      const far = FAR[c] || FAR[u] || u.normalize('NFKD').replace(/\p{M}/gu, '').toUpperCase(); if (/^[A-Z0-9]+$/.test(far)) { Array.from(far).forEach(put); if (far !== u) note(c, far); return; }
      if (!bad.includes(c)) bad.push(c); out.push({ ch: c, code: '', none: true });
    });
    if (out.length && out[out.length - 1].gap) out.pop(); return { list: out, bad, swap };
  }

  /* ---------------- five ways to write it; read() understands every one ---------------- */
  const STYLES = { plain: ['.', '-', '', ' ', ' / '], round: ['•', '–', '', ' ', ' / '], wide: ['.', '-', '', ' ', '   '], scout: ['.', '-', '', '/', '//'], say: ['di', 'dah', '-', ' ', ' / '] };
  function spell(list, style) {
    const [dot, dash, , between, word] = STYLES[style] || STYLES.plain;
    const one = (x) => { if (!x.code) return x.raw || '?'; if (style === 'say') return x.code.split('').map((c, i) => (c === '-' ? dash : i === x.code.length - 1 ? 'dit' : dot)).join('-'); return x.code.replace(/[.-]/g, (c) => (c === '.' ? dot : dash)); };
    let s = ''; list.forEach((x, i) => { if (x.gap) s += x.gap === 'l' ? '\n' : word; else s += (i && !list[i - 1].gap ? between : '') + one(x); }); return s;
  }

  /* ---------------- time: one unit = one dot = 1200 / words a minute, in ms ("PARIS" with its gap is 50 units) ---------------- */
  const unit = (wpm) => 1200 / wpm;
  /* marks = when the tone is on; spans[i] = from when to when sign i of the list sounds; wide = how many times longer the gaps between letters and words are */
  function plan(list, wpm, wide) {
    const u = unit(wpm), k = wide || 1, marks = [], spans = []; let at = 0, open = false;
    list.forEach((x, i) => {
      if (x.gap) { at += 7 * k * u; open = false; return; }
      if (open) at += 3 * k * u; const from = at;
      if (x.code) x.code.split('').forEach((c, j) => { if (j) at += u; const len = (c === '-' ? 3 : 1) * u; marks.push({ at, len, i }); at += len; }); else at += 3 * u;        /* a sign without a code: a rest */
      spans[i] = [from, at]; open = true;
    });
    return { marks, spans, end: at, unit: u };
  }
  /* the same as a WAV file: 16 bit, one channel; soft edges against clicks; REST ms of silence before and after, because some players cut the start */
  const RATE = 22050, REST = 200, EDGE = 5;
  function wav(p, hz) {
    const n = Math.round((p.end + 2 * REST) * RATE / 1000), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
    const edge = Math.round(EDGE * RATE / 1000), w = 2 * Math.PI * hz / RATE;
    p.marks.forEach((m) => { const a = Math.round((m.at + REST) * RATE / 1000), len = Math.round(m.len * RATE / 1000); for (let i = 0; i < len && a + i < n; i++) { const e = Math.min(1, (i + 1) / edge, (len - i) / edge); v.setInt16(44 + (a + i) * 2, Math.round(Math.sin(w * i) * 19000 * e), true); } });
    return buf;
  }

  /* ---------------- the light: never more than three flashes in any one second (WCAG 2.3.1), whatever the timers do ---------------- */
  const LIGHT_WPM = 6;        /* dots of 200 ms: at most two and a half flashes a second */
  function guard() { const on = []; return (now) => { if (on.length >= 3 && now - on[on.length - 3] < 1000) return false; on.push(now); if (on.length > 3) on.shift(); return true; }; }

  /* ---------------- tapping: [{at, len, s}] -> letters. s = '.' or '-' when it came from the two keys ---------------- */
  /* the pause after which a letter and a word are finished, and where dot turns into dash before there is anything to compare with */
  const PACE = { quick: { letter: 300, word: 850, cut: 130 }, mid: { letter: 700, word: 1900, cut: 240 }, slow: { letter: 1300, word: 3400, cut: 330 } };
  /* Every hand is different: when the lengths fall into a short and a long group, the border lies between the two; otherwise it stays where it was. */
  function border(lens, start) {
    const l = lens.map((x) => Math.log(Math.max(x, 1))).sort((a, b) => a - b), n = l.length; if (n < 2) return start; let best = null;
    const sum = [0], sq = [0]; l.forEach((x) => { sum.push(sum[sum.length - 1] + x); sq.push(sq[sq.length - 1] + x * x); }); const spread = (a, b) => sq[b] - sq[a] - (sum[b] - sum[a]) ** 2 / (b - a);
    for (let i = 1; i < n; i++) { const e = spread(0, i) + spread(i, n); if (!best || e < best.e - 1e-9) best = { e, i }; }
    const a = (sum[best.i]) / best.i, b = (sum[n] - sum[best.i]) / (n - best.i), cut = Math.exp((a + b) / 2);
    if (b - a < Math.log(1.9) || l[best.i] - l[best.i - 1] < Math.log(1.15) || cut < start / 3 || cut > start * 3) return start; return cut;
  }
  function tapped(taps, pace, now) {
    const P = PACE[pace] || PACE.mid, held = taps.filter((x) => !x.s), out = []; let cur = null, prev = null;
    taps.forEach((x) => {
      const rest = prev ? x.at - (prev.at + prev.len) : 0; if (prev && rest >= P.letter) { cur = null; if (rest >= P.word) out.push({ gap: 'w' }); }
      if (!cur) { cur = { code: '', from: out.length, n: 0 }; out.push(cur); }
      const j = held.indexOf(x), near = x.s ? null : held.slice(Math.max(0, j - 14), j + 15).map((y) => y.len); cur.code += x.s || (x.len >= border(near, P.cut) ? '-' : '.'); cur.n++; prev = x;
    });
    const rest = prev ? now - (prev.at + prev.len) : 0, open = !!cur && rest < P.letter; out.forEach((x) => { if (!x.gap) x.ch = CHAR[x.code] || '?'; });
    return { list: out, open, rest, word: !!prev && rest >= P.word };
  }

  /* ---------------- the course: two new signs in each lesson, short codes first ---------------- */
  const LESSONS = 'ET AN IM SO RK DU GW HV FL BP CY JQ XZ 12 34 56 78 90 .? ,/'.split(' ');
  const known = (n) => LESSONS.slice(0, n + 1).join('').split('');
  const bounded = (w) => (typeof w === 'number' && w >= .25 && w <= 8 ? w : 1);
  /* one round: the new signs several times, older ones by weight (what went wrong comes more often), never three times the same in a row */
  function round(n, weight, rnd) {
    const fresh = LESSONS[n].split(''), old = LESSONS.slice(0, n).join('').split(''), q = [];
    const from = () => { const w = old.map((c) => bounded(weight[c])), all = w.reduce((a, b) => a + b, 0); let r = rnd() * all; for (let i = 0; i < old.length; i++) { r -= w[i]; if (r < 0) return old[i]; } return old[old.length - 1]; };
    for (let i = 0; i < (old.length ? 3 : 5); i++) q.push(...fresh); if (old.length) for (let i = 0; i < 6; i++) q.push(from());
    for (let k = 0; k < 90; k++) { for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } if (!q.some((c, i) => i > 1 && c === q[i - 1] && c === q[i - 2])) break; }
    return q;
  }
  const learned = (w, right) => Math.max(.25, Math.min(8, right ? bounded(w) * .7 : bounded(w) * 1.6 + .8));

  /* ---------------- A to Z for Indian scripts: how a word is usually written in English letters. An approximation, for the reader to check ---------------- */
  const V = { 5: 'a', 6: 'a', 7: 'i', 8: 'i', 9: 'u', 10: 'u', 11: 'ri', 12: 'l', 13: 'e', 14: 'e', 15: 'e', 16: 'ai', 17: 'o', 18: 'o', 19: 'o', 20: 'au' }, K = 'k kh g gh ng ch chh j jh ny t th d dh n t th d dh n n p ph b bh m y r r l l zh v sh sh s h'.split(' ');
  const M = { 62: 'a', 63: 'i', 64: 'i', 65: 'u', 66: 'u', 67: 'ri', 68: 'ri', 69: 'e', 70: 'e', 71: 'e', 72: 'ai', 73: 'o', 74: 'o', 75: 'o', 76: 'au' }, N = { 88: 'k', 89: 'kh', 90: 'g', 91: 'z', 92: 'r', 93: 'rh', 94: 'f', 95: 'y' }, CHILLU = ['n', 'n', 'r', 'l', 'l', 'k'];
  const indic = (c) => { const p = c.codePointAt(0); return p >= 0x900 && p < 0xd80; };
  function latin(text) {
    return String(text).normalize('NFC').replace(/[\u200c\u200d]/g, '').replace(/[\u0900-\u0963\u0970-\u0d65\u0d70-\u0d7f]+/g, (w) => {
      const syl = [], S = Math.floor(w.codePointAt(0) / 128) - 18, last = () => syl[syl.length - 1];        /* S: 0 Devanagari 1 Bengali 2 Gurmukhi 3 Gujarati 4 Odia 5 Tamil 6 Telugu 7 Kannada 8 Malayalam */
      for (const c of w) {
        const o = c.codePointAt(0) % 128, l = last();
        if (S === 4 && o === 0x71) { if (l && l.dead) { l.c += 'w'; l.dead = false; l.v = 'a'; } else syl.push({ c: 'w', v: 'a' }); continue; }
        if (S === 1 && o === 0x4e) syl.push({ c: 't', v: '' }); else if (S === 8 && o >= 0x7a) syl.push({ c: CHILLU[o - 0x7a], v: '' });
        else if (o >= 21 && o <= 57 && !(S === 5 && o > 57)) { let k = K[o - 21]; if (S === 1 && o === 47) k = 'j'; if (S === 5 && o === 36) k = 't'; if (S === 5 && o === 33) k = 'd'; if (S === 5 && o === 31) k = 't'; if (l && l.dead) { l.c += k; l.dead = false; l.v = 'a'; l.own = true; l.two = true; } else syl.push({ c: k, v: 'a', own: true }); }
        else if (N[o] && S !== 6 && S !== 7) { if (l && l.dead) { l.c += N[o]; l.dead = false; l.v = 'a'; l.own = true; l.two = true; } else syl.push({ c: N[o], v: 'a', own: true }); }
        else if (V[o]) syl.push({ c: '', v: V[o] }); else if (M[o] && l) { l.v = M[o]; l.own = false; }
        else if (o === 77 && l) { l.dead = true; l.v = ''; l.own = false; } else if (o === 60 && l && l.c) l.c = { j: 'z', ph: 'f', d: 'r', dh: 'rh', y: 'y', s: 'sh' }[l.c] || l.c;
        else if ((o === 1 || o === 2 || (S === 2 && o === 0x70)) && l) l.n = o === 2 && S >= 5 ? 'm' : o === 2 && (S === 1 || S === 4) ? 'ng' : 'n'; else if (o === 3 && l) l.n = 'h';
      }
      /* the silent "a": at the end of a word, and between two spoken syllables (kamala -> kamla), in the languages that drop it */
      if (S <= 3) { const n = syl.length, e = syl[n - 1]; if (n > 1 && e.own && !e.n && !(e.two && /[yrv]$/.test(e.c))) e.v = ''; for (let i = n - 2; i > 0; i--) { const x = syl[i], y = syl[i + 1], z = syl[i - 1]; if (x.own && !x.two && !x.n && x.c && y.v && y.c && !y.two && z.v && !z.n) x.v = ''; } }
      return syl.map((x, i) => { const y = syl[i + 1]; let n = x.n || ''; if (S === 2 && y && y.c[0] === 'm') n = ''; else if (/^[nm]$/.test(n) && y) n = /^[pbm]/.test(y.c) ? 'm' : 'n'; return x.c + x.v + n; }).join('');
    }).replace(/[\u0964\u0965]/g, '.').replace(/[\u0966-\u096f\u09e6-\u09ef\u0a66-\u0a6f\u0ae6-\u0aef\u0b66-\u0b6f\u0be6-\u0bef\u0c66-\u0c6f\u0ce6-\u0cef\u0d66-\u0d6f]/g, digit);
  }

  /* ---------------- text <-> bytes (UTF-8, RFC 3629) ---------------- */
  function bytesOf(p) { return p < 0x80 ? [p] : p < 0x800 ? [0xc0 | p >> 6, 0x80 | p & 63] : p < 0x10000 ? [0xe0 | p >> 12, 0x80 | p >> 6 & 63, 0x80 | p & 63] : [0xf0 | p >> 18, 0x80 | p >> 12 & 63, 0x80 | p >> 6 & 63, 0x80 | p & 63]; }
  /* text -> [{ch, cp, bytes}]; half of a pair of units (a broken emoji) becomes U+FFFD, as every browser does */
  const chars = (s) => Array.from(String(s)).map((ch) => { let cp = ch.codePointAt(0); if (cp >= 0xd800 && cp < 0xe000) { cp = 0xfffd; ch = '\ufffd'; } return { ch, cp, bytes: bytesOf(cp) }; });
  /* bytes -> the same; what is no UTF-8 stays in its place: {ch: '\ufffd', cp: -1, bytes} */
  function fromBytes(b) {
    const out = []; let i = 0;
    while (i < b.length) {
      const a = b[i]; let n = a < 0x80 ? 0 : a >= 0xc2 && a < 0xe0 ? 1 : a >= 0xe0 && a < 0xf0 ? 2 : a >= 0xf0 && a < 0xf5 ? 3 : -1, cp = n === 0 ? a : a & (0x3f >> Math.max(n, 0)), k = 1;
      for (; k <= n; k++) { const x = b[i + k], lo = k > 1 ? 0x80 : a === 0xe0 ? 0xa0 : a === 0xf0 ? 0x90 : 0x80, hi = k > 1 ? 0xbf : a === 0xed ? 0x9f : a === 0xf4 ? 0x8f : 0xbf; if (x === undefined || x < lo || x > hi) break; cp = cp << 6 | x & 63; }
      if (n < 0 || k <= n) { const l = n < 0 ? 1 : k; out.push({ ch: '\ufffd', cp: -1, bytes: b.slice(i, i + l) }); i += l; continue; }
      out.push({ ch: String.fromCodePoint(cp), cp, bytes: b.slice(i, i + n + 1) }); i += n + 1;
    }
    return out;
  }
  const code = (bytes, base, sep) => bytes.map((x) => (base === 'hex' ? x.toString(16).toUpperCase().padStart(2, '0') : x.toString(2).padStart(8, '0'))).join(sep ? ' ' : '');
  /* 0 and 1, or hex, as people paste them -> {bytes, left: digits over at the end, bad: signs that do not belong, seven: read with 7 bits} */
  function digits(s, base) {
    let c = String(s).replace(NOTHING, '').replace(/[\p{Nd}]/gu, (d) => digit(d) || d); const hex = base === 'hex', size = hex ? 2 : 8;
    c = hex ? c.replace(/(^|[^0-9a-f])(0x|\\x|u\+|%|#)(?=[0-9a-f])/gi, '$1 ').replace(/(0x|\\x|%)(?=[0-9a-f])/gi, ' ') : c.replace(/(^|[^0-9a-z])0b(?=[01])/gi, '$1 ').replace(/[oO]/g, '0').replace(/[lI|]/g, '1');
    const bad = [], ok = hex ? /[0-9a-f]/i : /[01]/, groups = [];
    c.split(/[\s,;:._/\\-]+/).forEach((g) => { const l = Array.from(g).filter((x) => { if (ok.test(x)) return true; if (!bad.includes(x)) bad.push(x); return false; }).join(''); if (l) groups.push(l); });
    let bits = '', seven = false; const lens = groups.map((g) => g.length), last = lens[lens.length - 1], full = lens.length > 1 && last < size && lens.slice(0, -1).every((n) => n === size) && (hex || groups.some((g) => g.length === 8 && g[0] === '0')), few = lens.length > 1 && !full && lens.every((n) => n <= size) && !lens.every((n) => n === size / 2 || n === 1);
    /* groups with a zero missing in front ("1001000 1101001"): each is one byte. But only the last one short, and the others written with their zeros: that byte is not finished */
    if (few) bits = groups.map((g) => g.padStart(size, '0')).join(''); else bits = groups.join('');
    if (!hex && !few && bits.length % 8 && bits.length % 7 === 0) { const l = bits.match(/.{7}/g).map((x) => parseInt(x, 2)); if (l.every((x) => (x > 31 && x < 127) || x === 10)) { bits = l.map((x) => x.toString(2).padStart(8, '0')).join(''); seven = true; } }
    if (!hex && few && lens.every((n) => n === 7)) seven = true;
    const n = Math.floor(bits.length / size), bytes = []; for (let i = 0; i < n; i++) bytes.push(parseInt(bits.slice(i * size, (i + 1) * size), hex ? 16 : 2));
    return { bytes, left: bits.slice(n * size), bad, seven };
  }
  /* words in the box for the code: a sign that does not belong there, and more letters than digits of the code */
  const looksWords = (s, base) => { const hex = base === 'hex', c = String(s).replace(/0[xb]|\\x|u\+/gi, ' '), n = (r) => (c.match(r) || []).length; return n(hex ? /[g-z]|[^\x00-\x7f\P{L}]/giu : /[^oOlI\P{L}]/gu) > 0 && n(hex ? /[g-z]|[^\x00-\x7f\P{L}]/giu : /\p{L}/gu) > n(hex ? /[0-9a-f]/gi : /[01]/g); };
  /* a row of 0 and 1 that is long enough to be bytes */
  const looksBits = (s) => /^[01\s]+$/.test(String(s).trim()) && (String(s).match(/[01]/g) || []).length >= 8;
  /* what has no shape of its own gets a sign for the eye: space, end of line, control and joining characters */
  const face = (cp) => (cp === 32 ? '␣' : cp === 10 ? '↵' : cp < 32 ? String.fromCodePoint(0x2400 + cp) : cp === 127 ? '␡' : cp === 0xa0 || (cp >= 0x80 && cp < 0xa0) || (cp >= 0x200b && cp <= 0x200f) || (cp >= 0x2028 && cp <= 0x202e) || (cp >= 0x2060 && cp <= 0x206f) || cp === 0xfeff || (cp >= 0xfe00 && cp <= 0xfe0f) ? 'U+' + cp.toString(16).toUpperCase().padStart(4, '0') : /\p{M}/u.test(String.fromCodePoint(cp)) ? '◌' + String.fromCodePoint(cp) : String.fromCodePoint(cp));
  /* control characters would vanish in a text box: there they stand as their picture (␀ ␇) */
  const shown = (list) => list.map((x) => (x.cp >= 0 && ((x.cp < 32 && x.cp !== 10 && x.cp !== 9) || x.cp === 127) ? face(x.cp) : x.ch)).join('');

  window.MORSE = { LETTERS, FIGURES, MARKS, SIGNS, MORE, CODE, CHAR, ORDER, STYLES, PACE, LESSONS, LIGHT_WPM, RATE, REST, clean, looksMorse, looksText, looksWords, looksBits, read, write, textOf, spell, unit, plan, wav, guard, border, tapped, known, round, learned, indic, latin, signs, chars, fromBytes, code, digits, face, shown };
})();
