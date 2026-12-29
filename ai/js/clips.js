/* Answers in a recorded human-like voice, for the talk-only screen. Nobody can record every answer in advance ("That is 304 days from now"), so it works like a speaking clock:
   whole natural sentences are recorded that together contain every word the answers need (tools/talk-lines.mjs chooses them, tools/talk-record.py records them); here an answer is put together
   from the longest pieces of them, cut between two words. A fixed sentence is simply one piece. One word that was never recorded, and the whole answer is said by the device's own voice instead:
   the two voices are never mixed within one answer.
     speakable(text, lang, w)   the answer as words to be said (numbers, dates, signs written out), or null when there is something in it that nobody recorded a way of saying
     cover(words, index)        the pieces: [{ r, a, b }] = recording r, words a to b (both included), or null
     createClips(folder)        the player: load(lang), make(text, lang) -> address of the finished sound or null
   Checks: node tools/tests/_talk_voice.check.mjs (from disk), node tools/tests/_ai_clips.check.js (browser) */
/* percent, point (3.5), equals (7 × 2 = 14), plus, minus, divided by */
export const SIGNS = {
  en: ['percent', 'point', 'is', 'plus', 'minus', 'divided by'], hi: ['प्रतिशत', 'दशमलव', 'बराबर', 'प्लस', 'माइनस', 'बटा'], bn: ['শতাংশ', 'দশমিক', 'সমান', 'যোগ', 'বিয়োগ', 'ভাগ'], mr: ['टक्के', 'दशांश', 'बरोबर', 'अधिक', 'वजा', 'भागिले'], gu: ['ટકા', 'દશાંશ', 'બરાબર', 'વત્તા', 'ઓછા', 'ભાગ્યા'], pa: ['ਫ਼ੀਸਦੀ', 'ਦਸ਼ਮਲਵ', 'ਬਰਾਬਰ', 'ਜਮ੍ਹਾਂ', 'ਮਨਫ਼ੀ', 'ਤਕਸੀਮ'],
  or: ['ପ୍ରତିଶତ', 'ଦଶମିକ', 'ସମାନ', 'ଯୋଗ', 'ବିୟୋଗ', 'ଭାଗ'], ta: ['சதவீதம்', 'புள்ளி', 'சமம்', 'கூட்டல்', 'கழித்தல்', 'வகுத்தல்'], te: ['శాతం', 'పాయింట్', 'సమానం', 'ప్లస్', 'మైనస్', 'బై'], kn: ['ಪ್ರತಿಶತ', 'ಪಾಯಿಂಟ್', 'ಸಮ', 'ಪ್ಲಸ್', 'ಮೈನಸ್', 'ಬೈ'], ml: ['ശതമാനം', 'പോയിന്റ്', 'സമം', 'പ്ലസ്', 'മൈനസ്', 'ഹരണം'], ur: ['فیصد', 'اعشاریہ', 'برابر', 'جمع', 'منفی', 'تقسیم'] };
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
const ORD = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth', twenty: 'twentieth', thirty: 'thirtieth' };
const END = /[.!?।۔؟]/, MID = /[,;:،؛–]/;

/* w: { say(n, lang): a whole number in words (apps/cash-counter/words.js), rupees, times } */
export function speakable(text, lang, w) {
  const [pct, point, eq, plus, minus, div] = SIGNS[lang], n = x => w.say(x, lang).toLowerCase().trim();
  const one = t => t.replace(/ /g, ' \u0001');        /* the words of one number belong together */
  const number = t => { const [a, b] = t.replace(/,/g, '').split('.'); if (a.length > 9 || (b && b.length > 4)) return ' # '; return ' ' + one(n(Number(a)) + (b ? ' ' + point + ' ' + [...b].map(d => n(Number(d))).join(' ') : '')) + ' '; };
  if (/[()]/.test(text) && / [+×÷-] /.test(text)) return null;        /* brackets in a sum cannot be heard */
  let s = String(text).normalize('NFC').replace(/[\u2066-\u2069\u200e\u200f]/g, '').replace(/’/g, "'").replace(/["‘«»()]/g, '').replace(/(\d)[-–](?=\d)/g, '$1, ')
    /* 8:35 am: eight thirty-five A M; 8:05: eight oh five */
    .replace(/(\d{1,2}):(\d\d)(?:\s*([ap])\.?m\b\.?)?/gi, (m, h, k, a) => one(n(Number(h)) + (Number(k) ? (lang === 'en' && k < 10 ? ' oh' : '') + ' ' + n(Number(k)) : '')) + (a && lang === 'en' ? ' ' + a.toUpperCase() + '-M' : ''));
  if (lang === 'en') {        /* 29 October 2027: the twenty-ninth of October twenty twenty-seven */
    const year = y => (y % 100 > 9 && (y < 2000 || y > 2009) ? ' ' + one(n(Math.floor(y / 100)) + ' ' + n(y % 100)) + ' ' : ' ' + one(n(y)) + ' '), ord = d => { const a = n(d).split(' '), z = a.pop(); return one([...a, ORD[z] || z + 'th'].join(' ')); };
    s = s.replace(new RegExp('\\b(\\d{1,2}) (?=(?:' + MONTHS + ')\\b)', 'g'), (m, d) => 'the ' + ord(Number(d)) + ' of ').replace(/(^|[^\d,.])((?:19|20)\d\d)(?![\d,]*\d|\.\d)/g, (m, a, y) => a + year(Number(y)));
  }
  s = s.replace(/₹\s?(\d[\d,]*(?:\.\d+)?)/g, '$1 ' + w.rupees + ' ').replace(/(\d)\s?%/g, '$1 ' + pct + ' ').replace(/×/g, ' ' + w.times + ' ').replace(/(^|[\s=])[-−](?=\d)/g, '$1' + minus + ' ').replace(/ \+ (?=\d)/g, ' ' + plus + ' ').replace(/ [-−] (?=\S*\d)/g, ' ' + minus + ' ').replace(/ ?÷ ?/g, ' ' + div + ' ').replace(/(\d,?)\s*=\s*(?=\S)/g, '$1 ' + eq + ' ').replace(/\d+(?:,\d+)*(?:\.\d+)?/g, number)
    .replace(/\s+([.,:;!?।۔؟،])/g, '$1').replace(/\s+/g, ' ').trim();
  if (/[^\p{L}\p{M}\s.,:;!?।۔؟،؛'“”–\u0001\u200c\u200d-]/u.test(s)) return null;
  const words = []; for (const x of s.split(' ')) { const c = x.replace(/[“”]/g, ''), v = c.replace(/[^\p{L}\p{M}'\u200c\u200d-]/gu, '').toLowerCase(), p = END.test(c.slice(-1)) ? 3 : MID.test(c.slice(-1)) ? 2 : 0; if (v && v !== '-') words.push(c[0] === '\u0001' ? { w: v, p, c: 1 } : { w: v, p }); else if (words.length) words[words.length - 1].p = Math.max(words[words.length - 1].p, p, 2); }
  if (!words.length) return null; words[words.length - 1].p = 3; return { text: s.replace(/\u0001/g, ''), words };
}

/* the recordings, ready for looking up: list = [[file, 'the words as recorded', ...]] with the words read by speakable() once and kept as "word/pause" */
export function indexOf(list) { const at = new Map(); list.forEach((r, k) => r.words.forEach((x, i) => { if (!at.has(x.w)) at.set(x.w, []); at.get(x.w).push([k, i]); }));
  /* a word spoken much shorter than elsewhere ("five hundred" at the start of a hurried sentence) is hard to make out as the edge of a piece, a much longer one holds a part of its neighbour */
  const len = (k, i) => list[k].t[2 * i + 1] - list[k].t[2 * i];
  for (const occ of at.values()) { if (occ.length < 2 || !list[occ[0][0]].t) continue; const m = occ.map(([k, i]) => len(k, i)).sort((a, b) => a - b)[occ.length >> 1]; for (const [k, i] of occ) { const q = len(k, i) / m, bad = q < .85 ? (.85 - q) * 4 : q > 1.7 && !list[k].words[i].p ? q - 1.7 : 0; if (bad) (list[k].odd || (list[k].odd = {}))[i] = Math.min(2.5, bad); } }
  return { list, at };
}
/* how well a word's melody fits: the end of a sentence (3), a comma (2), in the middle (0): [wanted][recorded] */
const FIT = { 3: { 3: 0, 2: 1.2, 0: 2.6 }, 2: { 3: .9, 2: 0, 0: 1 }, 0: { 3: 2.2, 2: 1, 0: 0 } };
export function cover(words, { list, at }) {
  let prev = null, best = null; const steps = [];
  for (let t = 0; t < words.length; t++) {
    const x = words[t], occ = at.get(x.w); if (!occ) return null; const next = words[t + 1], was = words[t - 1], now = [];
    for (const [r, i] of occ) {
      const R = list[r].words, odd = (list[r].odd && list[r].odd[i]) || 0, fit = FIT[x.p][R[i].p], same = prev && prev.find(q => q.r === r && q.i === i - 1);
      /* a new piece starts here: the pause before it, the sound before it */
      const p0 = was ? was.p : 3, r0 = i ? R[i - 1].p : 3, open = i && list[r].t && list[r].t[2 * i - 1] === list[r].t[2 * i] ? (p0 ? 1.8 : .8) : 0, lead = open + (p0 === r0 ? 0 : p0 && r0 ? .3 : r0 ? .4 : 1) + (p0 === 0 && r0 === 0 && was.w.slice(-1) !== R[i - 1].w.slice(-1) ? .3 : 0), fresh = (best ? best.total + (p0 ? .3 : x.c ? 1.5 : 1) : 0) + lead + (was || i ? odd : 0);
      let cost = fresh, from = best && best.q; if (same && same.cost <= fresh) { cost = same.cost; from = same; }
      now.push({ r, i, cost: cost + fit, from, run: from === same && same ? 1 : 0, out: odd + (next && R[i + 1] && list[r].t && list[r].t[2 * i + 1] === list[r].t[2 * i + 2] ? (x.p ? 1.4 : R[i + 1].w[0] === next.w[0] ? .3 : .8) : 0) });
    }
    best = null; for (const q of now) if (!best || q.cost + q.out < best.total) best = { total: q.cost + q.out, q }; prev = now; steps.push(now);
  }
  let q = prev.reduce((a, b) => (b.cost < a.cost ? b : a)); const cost = q.cost, out = []; for (; q; q = q.from) { const h = out[0]; if (h && h.r === q.r && h.a === q.i + 1 && h.open) { h.a = q.i; h.open = q.run; } else out.unshift({ r: q.r, a: q.i, b: q.i, open: q.run }); }
  return Object.assign(out.map(({ r, a, b }) => ({ r, a, b })), { cost });
}

/* ---- sound ---- */
/* where the sound of a file starts: players put more or less silence in front of an mp3. The same as onset() in tools/talk-record.py */
export function onset(x) { let top = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > top) top = v; } top *= .08; let i = 0; while (i < x.length && Math.abs(x[i]) <= top) i++; return i; }
const PAUSE = { 0: .02, 2: .16, 3: .36 };
/* the pieces one after the other: cuts inside flowing speech overlap by a few milliseconds, pauses are those of the sentence that is said now */
export function assemble(words, pieces, list, sounds, rate) {
  const fade = 2 * Math.round(rate * .004), parts = []; let end = 0;
  pieces.forEach((q, k) => {
    const x = sounds[q.r], t = list[q.r].t, o = x.start === undefined ? (x.start = onset(x)) : x.start, ms = v => o + Math.round(v * rate / 1000);
    const open0 = q.a > 0 && t[2 * q.a - 1] === t[2 * q.a], open1 = q.b < list[q.r].words.length - 1 && t[2 * q.b + 1] === t[2 * q.b + 2];
    const a = Math.max(0, ms(t[2 * q.a]) - (open0 ? fade / 2 : 0)), b = Math.min(x.length, ms(t[2 * q.b + 1]) + (open1 ? fade / 2 : 0)), last = k ? parts[k - 1] : null, p = k ? words[last.to].p : 0;
    const at = !k ? 0 : p ? end + Math.round(PAUSE[p] * rate) : last.open && open0 ? end - fade : end + (last.open || open0 ? 0 : Math.round(PAUSE[0] * rate));
    parts.push({ x, a, b, at, open: open1, to: (k ? last.to : -1) + q.b - q.a + 1 }); end = at + b - a;
  });
  const out = new Float32Array(end + Math.round(rate * .05));
  for (const { x, a, b, at } of parts) { const n = b - a, f = Math.min(fade, n >> 1); for (let i = 0; i < n; i++) out[at + i] += x[a + i] * (i < f ? i / f : i >= n - f ? (n - 1 - i) / f : 1); }
  return out;
}
/* 16-bit WAV: goes into an ordinary player, which an iPhone does not silence with its ring switch (Web Audio it does) */
export function wav(x, rate) {
  const d = new DataView(new ArrayBuffer(44 + x.length * 2)), s = (at, t) => { for (let i = 0; i < t.length; i++) d.setUint8(at + i, t.charCodeAt(i)); };
  s(0, 'RIFF'); d.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true); return d.buffer;
}
/* what tools/talk-record.py wrote, ready for cover() */
export const readList = (data, lang, w) => indexOf(data.list.map(([f, text, t]) => ({ f, t, words: speakable(text, lang, w).words })));

/* ---- the player's side: which recordings an answer needs, fetching and joining them. `words`: async (lang) => { rupees, times } ---- */
export function createClips(words) {
  const HERE = new URL('../voice/talk/', import.meta.url), OLD = new URL('../voice/', import.meta.url), RATE = 44100, KEEP = 40, index = {}, sounds = new Map(), coming = new Map(); let say = null;
  const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); return r; };
  const load = lang => index[lang] || (index[lang] = (async () => {
    if (!Off || !SIGNS[lang]) return null; const [data, T] = await Promise.all([get(new URL(lang + '.json', HERE)).then(r => r.json()), words(lang), say || (say = import('../../apps/cash-counter/words.js'))]), w = { say: window.CASH_WORDS.say, rupees: T.rupees, times: T.times };
    return { w, ...readList(data, lang, w) };
  })().catch(e => { delete index[lang]; say = null; return null; }));
  /* a sound, decoded once and kept for a while */
  const sound = u => { const k = String(u); if (sounds.has(k)) { const x = sounds.get(k); sounds.delete(k); sounds.set(k, x); return Promise.resolve(x); } if (!coming.has(k)) coming.set(k, (async () => {
    const b = await get(u).then(r => r.arrayBuffer()), c = new Off(1, 1, RATE), a = await new Promise((yes, no) => { const p = c.decodeAudioData(b, yes, no); if (p && p.catch) p.catch(no); }), x = a.getChannelData(0); sounds.set(k, x); while (sounds.size > KEEP) sounds.delete(sounds.keys().next().value); return x;
  })().finally(() => coming.delete(k))); return coming.get(k); };
  const file = (I, lang, r) => new URL(lang + '/' + I.list[r].f + '.mp3', HERE);
  const loud = x => { let q = 0, n = 0; for (let i = 0; i < x.length; i += 3) if (Math.abs(x[i]) > .02) { q += x[i] * x[i]; n++; } return Math.sqrt(q / (n || 1)) || .1; };
  /* line: { f, t } a tool's line that was recorded as a whole: the text may begin with it */
  async function make(text, lang, line) {
    const I = await load(lang); if (!I) return null; let head = null, rest = text; if (line && text.startsWith(line.t)) { head = sound(new URL(line.f, OLD)); rest = text.slice(line.t.length).trim(); }
    const s = rest ? speakable(rest, lang, I.w) : null, c = s && cover(s.words, I); if (rest && !c) return null;
    const need = c ? [...new Set(c.map(q => q.r))] : [], got = {}, [first] = await Promise.all([head, ...need.map(async r => { got[r] = await sound(file(I, lang, r)); })]), parts = [];
    if (c) parts.push(assemble(s.words, c, I.list, got, RATE));
    if (first) { const g = c ? Math.min(2, loud(parts[0]) / loud(first)) : 1, a = onset(first); let b = first.length; while (b > a && Math.abs(first[b - 1]) < .01) b--; parts.unshift(first.subarray(a, b).map(v => v * g), new Float32Array(Math.round(PAUSE[3] * RATE))); }
    const out = new Float32Array(parts.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of parts) { out.set(x, at); at += x.length; } return new Blob([wav(out, RATE)], { type: 'audio/wav' });
  }
  /* fetched before they are needed: the sentences everybody hears */
  const warm = async (lang, texts) => { const I = await load(lang); if (I) for (const t of texts) { const s = speakable(t, lang, I.w), c = s && cover(s.words, I); if (c) await Promise.all(c.map(q => sound(file(I, lang, q.r)).catch(() => null))); } };
  return { load, make, warm };
}
