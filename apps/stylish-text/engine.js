/* Stylish Text & Name Maker: the letters themselves (no page code here). window.STYLE = { styles, make, syllables, count, plain, frame, clean, FRAMES, SIGNS }.
   The fancy letters are ordinary Unicode characters. The runs of the mathematical alphabets have holes: letters that Unicode already had elsewhere stand in the block
   "Letterlike Symbols" (italic h, script B E F H I L M R e g o, old print C H I R Z, outline C H N P Q R Z), so each of these alphabets names its own exceptions below. */
(function () {
  'use strict';
  const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', LOW = 'abcdefghijklmnopqrstuvwxyz', NUM = '0123456789', cp = (n) => String.fromCodePoint(n);

  /* ---- tables: plain letter -> fancy letter ---- */
  const zip = (from, to) => { const o = {}, a = Array.from(to); Array.from(from).forEach((c, i) => { if (a[i] !== c) o[c] = a[i]; }); return o; };
  const run = (up, low, num, other) => { const o = {}; for (let i = 0; i < 26; i++) { if (up) o[UP[i]] = cp(up + i); if (low) o[LOW[i]] = cp(low + i); } if (num) for (let i = 0; i < 10; i++) o[NUM[i]] = cp(num + i); return Object.assign(o, other); };
  const both = (o) => { UP.split('').forEach((c, i) => { if (!o[c] && o[LOW[i]]) o[c] = o[LOW[i]]; else if (!o[LOW[i]] && o[c]) o[LOW[i]] = o[c]; }); return o; };
  const M = {
    bold: run(0x1D5D4, 0x1D5EE, 0x1D7EC), bookbold: run(0x1D400, 0x1D41A, 0x1D7CE), italic: run(0x1D608, 0x1D622), bookitalic: run(0x1D434, 0x1D44E, 0, { h: 'ℎ' }), bolditalic: run(0x1D63C, 0x1D656), bookbolditalic: run(0x1D468, 0x1D482),
    script: run(0x1D49C, 0x1D4B6, 0, { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' }), boldscript: run(0x1D4D0, 0x1D4EA),
    old: run(0x1D504, 0x1D51E, 0, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' }), boldold: run(0x1D56C, 0x1D586), outline: run(0x1D538, 0x1D552, 0x1D7D8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }), type: run(0x1D670, 0x1D68A, 0x1D7F6),
    bubble: Object.assign(run(0x24B6, 0x24D0), zip(NUM, '⓪①②③④⑤⑥⑦⑧⑨')), darkbubble: both(Object.assign(run(0x1F150), zip(NUM, '⓿❶❷❸❹❺❻❼❽❾'))),
    square: both(run(0x1F130)), darksquare: both(run(0x1F170, 0, 0, { A: '🅰\uFE0E', B: '🅱\uFE0E', O: '🅾\uFE0E', P: '🅿\uFE0E' })),        /* these four are also emoji: U+FE0E asks for the plain look, like their neighbours */
    caps: zip(LOW, 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ'), tiny: both(zip(LOW + NUM, 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖqʳˢᵗᵘᵛʷˣʸᶻ⁰¹²³⁴⁵⁶⁷⁸⁹')),
    greek: both(zip(LOW, 'αвcdєfgнιjкℓмησρqяѕтυνωχуz')), round: both(zip(UP, 'ᗩᗷᑕᗪEᖴGᕼIᒍKᒪᗰᑎOᑭᑫᖇᔕTᑌᐯᗯ᙭Yᘔ')), money: both(zip(UP, '₳฿₵ĐɆ₣₲ⱧłJ₭Ⱡ₥₦Ø₱QⱤ₴₮ɄV₩ӾɎⱫ')),
    down: zip(UP + LOW + NUM + '.,\'"!?&_()[]{}<>', '∀ᗺƆᗡƎℲ⅁HIſꓘ⅂WNOԀΌᴚS⊥∩ΛMX⅄Zɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz0ƖᄅƐㄣϛ9ㄥ86˙ʻ,„¡¿⅋‾)(][}{><')
  };
  /* tiny has only small letters, and Q and J of the look-alikes have no partner: a capital is written there instead of a small letter in between */
  UP.split('').forEach((c, i) => { if (!M.tiny[c]) M.tiny[c] = LOW[i]; ['round', 'money'].forEach((k) => { if (!M[k][LOW[i]]) M[k][LOW[i]] = c; }); if (!M.greek[c]) M.greek[c] = LOW[i]; });
  const WIDE = (c) => (c === ' ' ? '\u3000' : c >= '!' && c <= '~' ? cp(c.charCodeAt(0) + 0xFEE0) : null);

  /* ---- syllables: what the eye sees as one letter. Never cut between a consonant and its vowel sign, inside a conjunct (क्ष) or inside an emoji ---- */
  const VIRAMA = /[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0C4D\u0CCD\u0D4D]\u200D?$/, TAMIL = /(?:க்$)|(?:[ஸஶ]்$)/, block = (c) => c.charCodeAt(0) >> 7;
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
  const BY_HAND = /\r\n|\p{RI}\p{RI}|[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}[\p{M}\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}]*(?:\u200D\p{Extended_Pictographic}[\p{M}\u{1F3FB}-\u{1F3FF}]*)*|[^][\p{M}\u200C\u200D]*/gu;
  const seen = new Map();
  function syllables(s, byHand) {
    if (!byHand && seen.has(s)) return seen.get(s).slice();
    const raw = seg && !byHand ? Array.from(seg.segment(s), (x) => x.segment) : s.match(BY_HAND) || [], out = [];
    for (const c of raw) { const p = out[out.length - 1];
      if (p && /^\p{L}/u.test(c) && block(c) === block(p) && (VIRAMA.test(p) || (TAMIL.test(p) && (/க்$/.test(p) ? c[0] === 'ஷ' : c[0] === 'ர')))) out[out.length - 1] = p + c; else out.push(c); }
    if (!byHand) { if (seen.size > 60) seen.clear(); seen.set(s, out.slice()); }
    return out;
  }
  const count = (s) => syllables(s).length;
  /* signs that turn the direction of the text round do harm in a name: they are taken out, with all other invisible control signs and halves of an emoji */
  const clean = (s) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(/[\u200E\u200F\u061C\u202A-\u202E\u2066-\u2069\uFEFF\u0000-\u0009\u000B-\u001F\u007F]/g, '').replace(/\p{Cs}/gu, '');

  /* ---- letters ---- */
  /* one syllable through a table: the accent stays on its letter, a keycap emoji stays an emoji */
  const letter = (c, map) => { if (c.includes('\u20E3')) return c; const d = c.normalize('NFD'), f = map[d[0]]; return f && /^.\p{M}*$/su.test(d) ? f + d.slice(1) : c; };
  const through = (s, map) => syllables(s).map((c) => letter(c, map)).join('');
  const isAz = (c) => /^[A-Za-z0-9]/.test(c.normalize('NFD')) && !c.includes('\u20E3');

  /* fancy letters that somebody pastes become plain ones again, so that every style works on them. ① and ² stay: they are used as real numbers and signs */
  const BACK = new Map(); ['bold', 'bookbold', 'italic', 'bookitalic', 'bolditalic', 'bookbolditalic', 'script', 'boldscript', 'old', 'boldold', 'outline', 'type', 'bubble', 'darkbubble', 'square', 'darksquare', 'caps'].forEach((k) => { for (const c of Object.keys(M[k]).reverse()) { const f = M[k][c].replace('\uFE0E', ''); if (!/^[①-⑨⓪⓿❶-❾ǫ]$/.test(f)) BACK.set(f, c); } });
  for (const c of UP + LOW + NUM) BACK.set(WIDE(c), c);
  const glued = (c) => !!c && (BACK.has(c) || /\p{L}/u.test(c));
  /* 🅱 with U+FE0F behind it is the red emoji: alone it stays an emoji, inside a word it is a letter */
  const plain = (s) => { const L = Array.from(s); if (!L.some((c) => BACK.has(c))) return s; let was = false;
    return L.map((c, i) => { if (was && /[\uFE0E\uFE0F]/.test(c)) { was = false; return ''; } const b = BACK.get(c); was = !!b && !(L[i + 1] === '\uFE0F' && !glued(L[i + 2]) && !glued(L[i - 1] === '\uFE0F' ? L[i - 2] : L[i - 1])); return was ? b : c; }).join('').normalize('NFC'); };

  /* ---- marks on whole syllables; the line runs on under the spaces, emoji are left alone ---- */
  /* Letters of India, China ... : many browsers (Chrome on every system) draw boxes when a letter and its mark are not in one and the same font. The page sets STYLE.able, which tries
     it on this device; a letter that cannot carry a mark here is left alone, and a style that then changes nothing is not offered. */
  const EMOJI = /\p{Extended_Pictographic}|\p{RI}|\u20E3/u, EASY = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Arabic}\p{Script=Common}\p{Script=Inherited}]/u;
  const marked = (s, m, gaps) => { const L = syllables(s), ok = L.map((c) => !EMOJI.test(c) && !/^\s/.test(c) && (EASY.test(c) || !window.STYLE.able || window.STYLE.able(c))), next = (i, d) => { while (L[i] === ' ') i += d; return ok[i]; };
    return L.map((c, i) => (ok[i] || (gaps && c === ' ' && next(i, 1) && next(i, -1)) ? c + (typeof m === 'function' ? m(i) : m) : c)).join(''); };
  const range = (...a) => a.flatMap(([x, y]) => Array.from({ length: (y || x) - x + 1 }, (_, i) => cp(x + i)));
  const ABOVE = range([0x300, 0x314], [0x33D, 0x33F], [0x342], [0x346], [0x34A, 0x34C], [0x350, 0x352], [0x357], [0x35B], [0x363, 0x36F]), BELOW = range([0x316, 0x319], [0x31C, 0x320], [0x323, 0x326], [0x329, 0x333], [0x339, 0x33C], [0x347, 0x349], [0x34D, 0x34E], [0x353, 0x356], [0x359, 0x35A]), ACROSS = range([0x334, 0x338]);
  const rnd = (n) => { let x = Math.imul(n ^ 0x9E3779B9, 0x85EBCA6B); x ^= x >>> 13; x = Math.imul(x, 0xC2B2AE35); return (x ^ (x >>> 16)) >>> 0; };
  const MAX = 10, glitch = (s, power, mix) => marked(s, (i) => { let o = '', k = i * 97 + mix * 7919; const pick = (L) => L[rnd(k++) % L.length], up = Math.round(power * (.4 + (rnd(k++) % 100) / 130)), low = Math.round(power * (.3 + (rnd(k++) % 100) / 160)); for (let j = 0; j < Math.max(1, up); j++) o += pick(ABOVE); for (let j = 0; j < low; j++) o += pick(BELOW); if (rnd(k++) % 10 < power) o += pick(ACROSS); return o; }, false);

  /* ---- between the letters. Letters of a joined script (Urdu, Arabic) are not torn apart: there the word is the smallest piece ---- */
  const JOINED = /^[\p{Script=Arabic}\p{Script=Syriac}]/u;
  const pieces = (w) => syllables(w).reduce((a, c) => { if (a.length && JOINED.test(c) && JOINED.test(a[a.length - 1])) a[a.length - 1] += c; else a.push(c); return a; }, []);
  const lines = (s, f) => s.split('\n').map(f).join('\n');
  const between = (s, sep, gap) => lines(s, (l) => { const w = l.split(/( +)/).filter((x) => x && !/^ +$/.test(x)).map(pieces); if (w.length > 1 && w.every((p) => p.length === 1)) return w.map((p) => p[0]).join(sep === ' ' ? gap : ' ' + sep + ' '); return w.map((p) => p.join(sep)).join(gap); });
  const boxed = (s) => lines(s, (l) => l.split(/( +)/).map((w) => (/^ *$/.test(w) ? w : pieces(w).map((p) => '【' + p + '】').join(''))).join(''));

  /* ---- upside down: read from the end, but a word that cannot be turned stays readable ---- */
  const TURN = { '\u0300': '\u0316', '\u0301': '\u0317', '\u0302': '\u032C', '\u0303': '\u0330', '\u0304': '\u0331', '\u0306': '\u032F', '\u0307': '\u0323', '\u0308': '\u0324', '\u030A': '\u0325', '\u030C': '\u032D' }; Object.keys(TURN).forEach((m) => { TURN[TURN[m]] = m; });
  /* a letter that looks the same both ways (o, s, x, z ...) still has its dots on the other side afterwards */
  const turned = (c) => { if (c.includes('\u20E3')) return c; const d = c.normalize('NFD'); return /^.\p{M}*$/su.test(d) ? (M.down[d[0]] || d[0]) + d.slice(1).replace(/\p{M}/gu, (m) => TURN[m] || m) : c; };
  const down = (s) => s.split('\n').reverse().map((l) => syllables(l).reduce((a, c) => { const keep = /^\p{L}/u.test(c) && !isAz(c), last = a[a.length - 1]; if (keep && last && last.keep) last.t += c; else a.push({ keep, t: keep ? c : turned(c) }); return a; }, []).reverse().map((x) => x.t).join('')).join('\n');
  /* a letter that ends in its virama (స్) would melt into the letter that now follows it (వా): U+200C keeps the two apart */
  const DEAD = /[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D]$/, backwards = (s) => lines(s, (l) => syllables(l).reverse().map((c, i, L) => (DEAD.test(c) && /^\p{L}/u.test(L[i + 1] || '') ? c + '\u200C' : c)).join(''));
  const zigzag = (s) => { let n = 0; return syllables(s).map((c) => { const u = c.toUpperCase(), l = c.toLowerCase(); if (u === l || u.length !== c.length || l.length !== c.length) return c; return n++ % 2 ? u : l; }).join(''); };
  const caps = (s) => { const words = /[a-z]/.test(s.normalize('NFD')) ? s : s.toLowerCase(); return through(words, M.caps); };        /* a word typed in capitals only becomes small capitals altogether */
  const wide = (s) => syllables(s).map((c) => { const d = c.normalize('NFD'), f = WIDE(d[0]); return f && !c.includes('\u20E3') ? f + d.slice(1) : c; }).join('');

  /* ---- the list. az: works only with A to Z and numbers ---- */
  const T = (k) => (s) => through(s, M[k]), U = '\u0332', styles = [
    ['g_script', [['boldscript'], ['script'], ['boldold'], ['old'], ['scripthearts', (s) => between(through(s, M.boldscript), '♡', ' ')]]],
    ['g_bold', [['bold'], ['bookbold'], ['italic'], ['bookitalic'], ['bolditalic'], ['bookbolditalic'], ['outline'], ['type'], ['boldline', (s) => marked(through(s, M.bold), U, true)], ['boldspaced', (s) => between(through(s, M.bold), ' ', '   ')]]],
    ['g_shapes', [['caps', caps], ['capsspaced', (s) => between(caps(s), ' ', '   ')], ['bubble'], ['darkbubble'], ['square'], ['darksquare'], ['tiny'], ['wide', wide]]],
    ['g_fun', [['down', down], ['backwards', backwards, 1], ['zigzag', zigzag, 1], ['greek'], ['round'], ['money']]],
    ['g_lines', [['line', (s) => marked(s, U, true), 1], ['twolines', (s) => marked(s, '\u0333', true), 1], ['strike', (s) => marked(s, '\u0336', true), 1], ['slash', (s) => marked(s, '\u0338', false), 1], ['wave', (s) => marked(s, '\u0330', true), 1], ['glitch', (s, o) => glitch(s, o.power, o.mix), 1]]],
    ['g_between', [['spaced', (s) => between(s, ' ', '   '), 1], ['dots', (s) => between(s, '•', ' '), 1], ['hearts', (s) => between(s, '♡', ' '), 1], ['stars', (s) => between(s, '⋆', ' '), 1], ['boxes', boxed, 1]]]
  ].flatMap(([group, L]) => L.map(([id, f, every]) => ({ id, group, f: f || T(id), az: !every })));
  const BY = Object.fromEntries(styles.map((s) => [s.id, s]));
  const make = (id, text, o) => { const s = plain(clean(text)); return BY[id] ? BY[id].f(s, Object.assign({ power: 4, mix: 0 }, o)) : s; };

  /* ---- frames and signs. Left out on purpose: names and signs of games and companies, ticks that look like a "verified" badge, signs of a religion ---- */
  const FRAMES = ['꧁ {} ꧂', '꧁༺ {} ༻꧂', '★彡 {} 彡★', '♡ {} ♡', '✧ {} ✧', '【 {} 】', '『 {} 』', '⋆｡°✩ {} ✩°｡⋆', '•´¯`•. {} .•´¯`•', '༺ {} ༻', 'ღ {} ღ', '❀ {} ❀', '✿ {} ✿', '☆ {} ☆', '✦ {} ✦', '乂 {} 乂', '◤ {} ◢', '⫷ {} ⫸', '《 {} 》', '「 {} 」', '⟦ {} ⟧', '♪ {} ♪', '↫ {} ↬', '━━ {} ━━', '═══ {} ═══', '▂▃▅▇ {} ▇▅▃▂', '░▒▓ {} ▓▒░', '◈ {} ◈', '~ {} ~', '👑 {} 👑', '🔥 {} 🔥', '⚡ {} ⚡', '🌸 {} 🌸', '🦋 {} 🦋', '✨ {} ✨', '💖 {} 💖'];
  const SIGNS = [
    ['y_hearts', '♡ ♥ ❤ ❥ ❣ ღ 💕 💖 💘 💔 💙 💚 💛 💜 🖤 🤍'], ['y_stars', '★ ☆ ✦ ✧ ✩ ✫ ✬ ✭ ✮ ✯ ✰ ✶ ✸ ⋆ ✨ 🌟'], ['y_flowers', '❀ ✿ ❁ ✾ ❃ ❋ ☀ ☾ ☽ ☁ ☂ ❄ ⚡ 🌸 🌹 🌺 🌻 🌷 🍀 🌿 🦋 🌙 🌈 🔥'],
    ['y_arrows', '→ ← ↑ ↓ ↔ ⇒ ⇐ ➜ ➤ ➳ ➵ ↬ ↫ ⟶ ⟵ ↻'], ['y_shapes', '• ● ○ ◆ ◇ ◈ ■ □ ▲ △ ▼ ▽ ❖ ∞ ♪ ♫ ♬ ♛ ♕ ♚ ☺ 👑 💎 ツ'], ['y_brackets', '꧁ ꧂ ༺ ༻ 【 】 『 』 「 」 《 》 ⟦ ⟧ ⫷ ⫸']
  ].map(([k, s]) => [k, s.split(' ')]).concat([
    ['y_lines', ['━━━━━━━━━━', '─ ─ ─ ─ ─ ─', '══════════', '• • • • • • •', '⋆ ⋆ ⋆ ⋆ ⋆', '✦ ───── ✦', '♡ ───── ♡', '❀ ───── ❀', '◇──◆──◇──◆──◇', '★・・・・・・★', '▰▰▰▰▰▱▱▱', '┈┈┈┈┈┈┈┈┈┈']],
    ['y_faces', ['(◕‿◕)', '(^_^)', '(•‿•)', '(｡♥‿♥｡)', 'ʕ•ᴥ•ʔ', '(=^･ω･^=)', '\\(^o^)/', '¯\\_(ツ)_/¯', '(¬‿¬)', '(⌐■_■)', '(•_•)', '(-_-) zzz', '(>_<)', '(T_T)', '(╥﹏╥)', '(ノ◕ヮ◕)ノ*:･ﾟ✧']]
  ]);

  /* a frame: "★ {} ★"; every line that has words gets it */
  const frame = (f, s) => lines(s, (l) => (l.trim() ? f.replace('{}', () => l.trim()) : l));

  window.STYLE = { able: null, FRAMES, SIGNS, styles, BY, M, MAX, make, syllables, count, plain, frame, clean, hasAz: (s) => syllables(plain(s)).some(isAz), hasOther: (s) => syllables(plain(s)).some((c) => /^\p{L}/u.test(c) && !isAz(c)) };
})();
