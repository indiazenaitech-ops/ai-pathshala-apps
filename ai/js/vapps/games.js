/* Eight games that need no screen: mental maths, hand cricket, word memory, odd one out, English words, noughts and crosses, guess the number, sharp ears. How an app is made: ../vapps.js.
   "save" gives the score sheet. Check: node tools/tests/_vapps.check.mjs */

/* what happened, line by line, for the score sheet; and the best result so far, kept on the device */
function book(h) {
  const lines = []; return {
    add: (...a) => lines.push(a.filter(x => x !== '').join('  ')), doc: () => lines.length ? { name: h.name, file: h.files.txt(h.name + ': ' + h.t('sheet'), lines) } : null,
    best(n, less) { const b = h.get(null), up = typeof b !== 'number' || (less ? n < b : n > b); if (up) h.set(n); return up && typeof b === 'number' ? h.t('best') : ''; }
  };
}
const mark = ok => (ok ? '✓' : '✗');
/* after a game: "yes" is a new one, too */
const again = (h, t, begin) => (h.yes(t) === 'yes' ? begin() : h.t('after'));
/* ten questions one after the other. next(n) -> { q: result to say, note: for the sheet, answer: text (or tell: the whole sentence about it), test(text, more) -> true | false | null: not understood, lost: what to say then } */
function rounds(h, many, next, intro) {
  const b = book(h), T = h.t; let n = 0, good = 0, now = null, over = false;
  const ask = say => { if (n >= many) { over = true; now = null; b.add(good + '/' + many); return h.join(say, T('score', { n: good, m: many }), good ? b.best(good) : '', T('after')); } n++; now = next(n); return h.join(say, now.q); };
  const settle = (ok, gave) => { const x = now; b.add(n + '.', x.note, mark(ok)); if (ok) good++; if (x.then) x.then(ok); return Object.assign(ask(ok ? T('right') : x.tell || T(gave ? 'answer' : 'wrong', { t: x.answer })), { sfx: ok ? 'ok' : 'no' }); };
  const begin = () => { n = good = 0; over = false; b.add(h.short(h.today())); return ask(intro ? intro() : ''); };
  return { start: begin, new: begin, skip: () => (now ? settle(false, true) : T('after')), read: () => (now ? now.q : T('after')), hear(t, more) { if (over || !now) return again(h, t, begin); const r = now.test(t, more); return r === null ? { say: now.lost, keep: false } : settle(r); }, doc: () => b.doc() };
}

/* ---------- mental maths: harder after a right answer, easier after a wrong one ---------- */
function sums(h) {
  const r = (a, b) => a + Math.floor(h.rnd() * (b - a + 1)); let level = 1, last = '';
  const MAKE = [
    () => { const a = r(2, 9), b = r(2, 9); return [a + ' + ' + b, a + b]; }, () => { const a = r(11, 29), b = r(2, 9); return h.rnd() < .5 ? [a + ' + ' + b, a + b] : [a + ' − ' + b, a - b]; }, () => { const a = r(2, 9), b = r(2, 9); return [a + ' × ' + b, a * b]; }, () => { const a = r(23, 79), b = r(12, 39); return h.rnd() < .5 || a <= b ? [a + ' + ' + b, a + b] : [a + ' − ' + b, a - b]; },
    () => { const a = r(3, 12), b = r(3, 9); return [a * b + ' ÷ ' + b, a]; }, () => { const a = r(12, 19), b = r(3, 9); return [a + ' × ' + b, a * b]; }, () => { const a = r(115, 480), b = r(25, 95); return h.rnd() < .5 ? [a + ' + ' + b, a + b] : [a + ' − ' + b, a - b]; }, () => { const a = r(21, 49), b = r(3, 9); return [a + ' × ' + b, a * b]; }];
  return rounds(h, 10, n => { if (n === 1) level = 1; let q, v; do [q, v] = MAKE[level - 1](); while (q === last); last = q; return { q: { say: q + '?', aloud: h.sum(q) + '?' }, note: q + ' = ' + v, answer: String(v), lost: h.t('number'), then: ok => { level = Math.max(1, Math.min(MAKE.length, level + (ok ? 1 : -1))); }, test: (t, more) => { const N = h.nums(t, more); return N.length ? N.includes(v) : null; } }; });
}

/* ---------- hand cricket, one wicket each ---------- */
function cricket(h) {
  const T = h.t, b = book(h); let me = 0, you = 0, bat = true, over = false; const begin = () => { me = you = 0; bat = true; over = false; b.add(h.short(h.today())); return T('c_bat'); };
  const end = (k, n, sfx) => { over = true; b.add(you + ' : ' + me); return Object.assign(h.join(T(k, { n, t: me }), k === 'c_win' ? b.best(you) : '', T('after')), { sfx }); };
  return {
    start: begin, new: begin, read: () => (over ? T('after') : h.join(T('c_now', { a: you, b: me }), T('c_num'))), doc: () => b.doc(),
    hear(t, more) {
      if (over) return again(h, t, begin); const n = h.nums(t, more).find(x => x >= 1 && x <= 6 && x % 1 === 0); if (!n) return { say: T('c_num'), keep: false }; const m = 1 + Math.floor(h.rnd() * 6); b.add(n + ' - ' + m);
      if (bat) { if (n !== m) { you += n; return T('c_run', { n: m, t: you }); } bat = false; return Object.assign(T0(T('c_out', { n: m, t: you, g: you + 1 })), { sfx: 'no' }); }
      if (n === m) return me === you ? end('c_tie', m, 'ok') : end('c_win', m, 'win'); me += m; return me > you ? end('c_lose', m, 'no') : T('c_mine', { n: m, t: me, g: you + 1 - me });
    }
  };
}
const T0 = say => ({ say });

/* ---------- word memory: one word more every round, two mistakes end it ---------- */
function memory(h) {
  const T = h.t, b = book(h); let n = 3, miss = 0, now = [], top = 0, dig = false, over = false, seen = [];
  const say = x => x.join(', '), ask = pre => { if (dig) { now = Array.from({ length: n }, () => String(Math.floor(h.rnd() * 10))); } else { const free = h.D.words.filter(w => !seen.some(s => h.alike(s, w))), pool = h.shuffle(free.length > n + 4 ? free : (seen = [], h.D.words)); now = []; for (const w of pool) { if (now.length === n) break; if (!now.some(x => h.alike(x, w))) now.push(w); } seen.push(...now); } return h.join(pre, T('m_words', { t: say(now) })); };
  const begin = () => { n = dig ? 4 : 3; miss = top = 0; over = false; b.add(h.short(h.today())); return ask(''); };
  /* the words of the round that were said: each one is looked for among the words heard, one, two or three together */
  const heard = t => { const W = h.plain(t).split(' '), parts = W.flatMap((w, i) => [w, W.slice(i, i + 2).join(' '), W.slice(i, i + 3).join(' ')]); return now.filter(x => parts.some(p => h.alike(p, x))); };
  function settle(ok, gone) {
    b.add(say(now), mark(ok)); if (ok) { top = Math.max(top, n); const m = n++; return Object.assign(ask(T('m_ok', { n: m })), { sfx: 'ok' }); } miss++; const say1 = T('m_miss', { t: say(gone) });
    if (miss < 2) return Object.assign(ask(say1), { sfx: 'no' }); over = true; return Object.assign(h.join(say1, T('m_end', { n: top }), top ? b.best(top) : '', T('after')), { sfx: 'no' });
  }
  return {
    free: true, busy: () => !over && !dig, expects: t => !over && heard(t).length > 0,
    start: begin, new: begin, digits: () => { dig = !dig; return begin(); }, read: () => (over ? T('after') : T('m_words', { t: say(now) })), skip: () => (over ? T('after') : settle(false, now)), doc: () => b.doc(),
    hear(t, more) { if (over) return again(h, t, begin); if (dig) { const want = now.join(''), all = [t, ...more].map(x => h.numberIn(x).n).filter(Boolean); return all.length ? settle(all.includes(want), now) : { say: T('number'), keep: false }; } const best = [t, ...more].map(heard).sort((x, y) => y.length - x.length)[0]; return settle(best.length === now.length, now.filter(x => !best.includes(x))); }
  };
}

/* ---------- odd one out: three from one list, one from another. Lists that mix in life are never put together (fruit is food, a rose is a colour, too) ---------- */
const KINDS = ['animal', 'food', 'fruit', 'flower', 'colour', 'sport', 'job', 'body'], MIX = ['food fruit', 'flower colour', 'fruit colour', 'flower fruit', 'food colour', 'animal food'];
function odd(h) {
  const L = h.D.lists, used = new Set(), free = k => { const a = L[k].filter(w => !used.has(w)); return a.length > 3 ? a : L[k]; };
  function make() {
    for (; ;) { const a = h.pick(KINDS), b = h.pick(KINDS); if (a === b || MIX.includes(a + ' ' + b) || MIX.includes(b + ' ' + a)) continue; const three = h.shuffle(free(a)).filter((w, i, all) => !all.slice(0, i).some(x => h.alike(x, w))).slice(0, 3), one = h.pick(free(b)); if (three.length < 3 || L[a].some(w => h.alike(w, one)) || three.some(w => L[b].some(x => h.alike(x, w)))) continue; [...three, one].forEach(w => used.add(w)); return [h.shuffle([...three, one]), one]; }
  }
  let said4 = []; return Object.assign(rounds(h, 10, () => { const [four, one] = make(), at = four.indexOf(one) + 1; said4 = four; return { q: h.t('o_ask', { t: four.map((w, i) => (i + 1) + ', ' + w).join(h.dot + ' ') }), note: four.join(', ') + ' → ' + one, answer: one, lost: h.t('number'), test(t, more) { const said = [t, ...more].flatMap(x => four.filter(w => h.has(x, w))); if (said.length) return said.includes(one); const N = h.nums(t, more).filter(x => x >= 1 && x <= 4); return N.length ? N[0] === at : null; } }; }), { expects: t => said4.some(w => h.has(t, w)) });
}

/* ---------- English words: the meaning is said, the English word is wanted. The microphone listens for English (h.ear) ---------- */
function words(h) {
  h.ear = 'en'; let left = []; const W = Object.keys(h.D.vocab);
  let want = ''; return Object.assign(rounds(h, 10, n => { if (left.length < 1) left = h.shuffle(W.slice(0, 90)); const w = left.pop(), m = h.D.vocab[want = w]; return { q: h.end(h.big(m)), note: w + ': ' + m, answer: w, lost: '', test: (t, more) => [t, ...more].some(x => h.has(x, w)) }; }), { free: true, expects: t => h.has(t, want) });
}

/* ---------- noughts and crosses. It wins and blocks when it can, and now and then it is careless ---------- */
const LINES = ['123', '456', '789', '147', '258', '369', '159', '357'];
function ttt(h) {
  const T = h.t, b = book(h); let B = {}, over = false, mine = false; const free = () => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(i => !B[i]), won = p => LINES.some(l => [...l].every(i => B[i] === p)), gap = p => free().find(i => { B[i] = p; const w = won(p); delete B[i]; return w; });
  const all = p => Object.keys(B).filter(i => B[i] === p).join(', ') || T('x_none'), done = (say, res, sfx) => { over = true; b.add(res + ':', [1, 4, 7].map(r => [0, 1, 2].map(i => B[r + i] || '-').join(' ')).join(' / ')); return Object.assign(h.join(say, T('after')), { sfx }); };
  function me(pre) { const f = free(), n = gap('O') || gap('X') || (h.rnd() < .7 && !B[5] ? 5 : h.pick(f)); B[n] = 'O'; const say = h.join(pre, T('x_me', { n })); if (won('O')) return done(h.join(say, T('x_lose')), 'O', 'no'); if (!free().length) return done(h.join(say, T('x_tie')), '=', 'ok'); return h.join(say, T('x_you')); }
  const begin = () => { B = {}; over = false; mine = !mine; return mine ? T('x_you') : me(''); };
  return {
    start: begin, new: begin, read: () => T('x_board', { a: all('X'), b: all('O'), t: free().join(', ') || T('x_none') }), doc: () => b.doc(),
    hear(t, more) { if (over) return again(h, t, begin); const N = h.nums(t, more).filter(x => x >= 1 && x <= 9 && x % 1 === 0); if (!N.length) return { say: T('number'), keep: false }; const n = N[0]; if (B[n]) return { say: T('x_taken', { n }), keep: false, sfx: 'no' }; B[n] = 'X'; if (won('X')) return done(T('x_win'), 'X', 'win'); return free().length ? me('') : done(T('x_tie'), '=', 'ok'); }
  };
}

/* ---------- guess the number ---------- */
function number(h) {
  const T = h.t, b = book(h); let x = 0, tries = 0, over = false; const begin = () => { x = 1 + Math.floor(h.rnd() * 100); tries = 0; over = false; return T('g_go'); };
  return {
    start: begin, new: begin, skip: () => { if (over) return T('after'); over = true; return h.join(T('answer', { t: x }), T('after')); }, doc: () => b.doc(),
    hear(t, more) { if (over) return again(h, t, begin); const n = h.nums(t, more).find(v => v >= 1 && v <= 100 && v % 1 === 0); if (!n) return { say: T('number'), keep: false }; tries++; if (n !== x) return T(n < x ? 'g_up' : 'g_down', { n }); over = true; b.add(h.short(h.today()), x + ':', String(tries)); return Object.assign(h.join(T('g_yes', { n, t: tries }), b.best(tries, true), T('after')), { sfx: 'win' }); }
  };
}

/* ---------- sharp ears: notes and beats made here, played like a recording, so an iPhone's ring switch does not silence them ---------- */
const R = 16000;
function sound(h, notes) {        /* notes: [start in seconds, pitch (0: a drum), length] */
  const x = new Float32Array(Math.ceil(R * (Math.max(...notes.map(n => n[0] + n[2])) + .15)));
  for (const [at, f, len] of notes) for (let i = 0, o = Math.floor(at * R); i < len * R; i++) { const t = i / R, e = Math.min(1, i / 120) * Math.min(1, (len - t) * 40); x[o + i] += f ? .42 * e * Math.exp(-1.6 * t) * (Math.sin(2 * Math.PI * f * t) + .3 * Math.sin(4 * Math.PI * f * t)) : .75 * Math.exp(-22 * t) * Math.sin(2 * Math.PI * (70 + 110 * Math.exp(-30 * t)) * t); }
  return new Blob([h.wav(x, R)], { type: 'audio/wav' });
}
/* "the first one", "the second one" */
const FIRST = /^(first|पहल|पहिल|প্রথম|પહેલ|ਪਹਿਲ|ପ୍ରଥମ|முதல|మొదటి|ಮೊದಲ|ആദ്യ|ഒന്നാമ|پہل)/i, SECOND = /^(second|दूसर|दुसर|দ্বিতীয়|দ্বিতীয়|બીજ|ਦੂਜ|ଦ୍ୱିତୀୟ|ଦ୍ବିତୀୟ|இரண்டாவ|ரெண்டாவ|రెండో|రెండవ|ಎರಡನ|രണ്ടാമ|دوسر)/i;
function ear(h) {
  const T = h.t, two = (a, b) => sound(h, [[.1, a, .6], [.95, b, .6]]), up = (f, s) => f * Math.pow(2, s / 12); let apart = 7, kind = '';
  const game = rounds(h, 10, n => {
    if (n === 1) apart = 7; kind = ['high', 'same', 'beat'][(n - 1) % 3]; const f = 330 * Math.pow(2, Math.floor(h.rnd() * 9) / 12), then = ok => { apart = Math.max(1, Math.min(9, apart + (ok ? -1 : 2))); };
    if (kind === 'high') { const first = h.rnd() < .5, a = first ? up(f, apart) : f, b = first ? f : up(f, apart), v = first ? 1 : 2; return { q: { say: T('e_high'), sound: two(a, b) }, note: T('e_high') + ' ' + v, answer: String(v), lost: T('number'), then, test: (t, more) => { const N = h.nums(t, more).filter(x => x === 1 || x === 2); return N.length ? N[0] === v : null; } }; }
    if (kind === 'same') { const same = h.rnd() < .5; return { q: { say: T('e_same'), sound: two(f, same ? f : up(f, h.rnd() < .5 ? apart : -apart)) }, note: T('e_same') + ' ' + T(same ? 'e_equal' : 'e_other'), tell: T(same ? 'e_equal' : 'e_other'), lost: T('yn'), then, test: (t, more) => { const y = [t, ...more].map(h.yes).find(Boolean); return y ? (y === 'yes') === same : null; } }; }
    const v = 3 + Math.floor(h.rnd() * Math.min(6, 2 + n / 2)), beats = []; let at = .1; for (let i = 0; i < v; i++) { beats.push([at, 0, .22]); at += h.rnd() < .35 ? .24 : .42; } return { q: { say: T('e_beat'), sound: sound(h, beats) }, note: T('e_beat') + ' ' + v, answer: String(v), lost: T('number'), test: (t, more) => { const N = h.nums(t, more); return N.length ? N.includes(v) : null; } };
  });
  return Object.assign(game, { first(t) { if (kind !== 'high') return null; const w = t.trim().replace(/^the /i, '').split(/\s+/), n = w.length > 3 ? 0 : FIRST.test(w[0]) ? 1 : SECOND.test(w[0]) ? 2 : 0; return n ? game.hear(String(n), []) : null; } });
}

export default { sums, cricket, memory, odd, words, ttt, number, ear };
