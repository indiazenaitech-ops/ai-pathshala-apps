/* Listening with what the browser has. Speaking: recorded lines (voice/, made by record.py) where there is one, and the
   device's own voice for what cannot be recorded in advance, such as the answer to a sum, and for the ten languages without
   recordings. The talk-only screen has its own recordings in all 12 languages, joined word by word: clips.js. */
import { STR } from './strings.js';
import { SITE } from './own.js';
/* the languages with recorded lines in ai/voice/ */
export const RECORDED = ['en', 'hi'];
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis, FILES = new URL('../voice/', import.meta.url);

/* a computer listens until the person has finished (a short pause in the middle is not the end); phones end by themselves */
const PHONE = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /mac/i.test(navigator.platform || '')), PAUSE = 1500;
/* everything the recogniser thinks it may have been, the likeliest first */
export function guesses(results) {
  const parts = [...results].map(r => [...r].map(a => a.transcript.trim()).filter(Boolean)), join = f => parts.map((p, i) => f(p, i) || '').join(' ').replace(/\s+/g, ' ').trim(), out = [join(p => p[0])];
  parts.forEach((p, i) => p.slice(1).forEach(a => out.push(join((q, k) => (k === i ? a : q[0]))))); return [...new Set(out)].filter(Boolean).slice(0, 8);
}

/* The scripts of India are laid out alike in Unicode: a Hindi voice can read the others where the device has no voice for them (often Odia). The same letter, moved to Devanagari */
const BLOCK = { bn: 0x980, pa: 0xa00, gu: 0xa80, or: 0xb00, ta: 0xb80, te: 0xc00, kn: 0xc80, ml: 0xd00 };
const ODD = { '\u09ce': 'त्', '\u09f0': 'र', '\u09f1': 'व', '\u0a70': 'ं', '\u0a71': '', '\u0a72': '', '\u0a73': '', '\u0b71': 'व', '\u0b83': '', '\u0d7a': 'ण्', '\u0d7b': 'न्', '\u0d7c': 'र्', '\u0d7d': 'ल्', '\u0d7e': 'ळ्', '\u0d7f': 'क्', '\u200c': '', '\u200d': '' };
export function inDevanagari(text, lang) {
  const b = BLOCK[lang]; if (!b) return text;
  return [...text.replace(/\u0b83\u0baa/g, 'फ')].map(c => { if (c in ODD) return ODD[c]; const n = c.codePointAt(0) - b; return n >= 0 && n < 128 ? String.fromCodePoint(0x900 + n) : c; }).join('').replace(/[ऎऒॆॊऩऱऴ]/g, c => ({ 'ऎ': 'ए', 'ऒ': 'ओ', 'ॆ': 'े', 'ॊ': 'ो', 'ऩ': 'न', 'ऱ': 'र', 'ऴ': 'ळ' })[c]).replace(/य़/g, 'य');
}

export function createVoice(on) {   /* on: { interim(text), final(text, other guesses), state('listening'|'idle'), problem(kind), beat(), said(), level(0..1 or null) } */
  let rec = null, voices = [], turn = 0;
  const load = () => { voices = synth ? synth.getVoices() : []; }; load(); if (synth) synth.addEventListener && synth.addEventListener('voiceschanged', load);

  /* ---- recorded lines ---- */
  const el = new Audio(), ready = new Map(), lastTake = {}; let clips = {}, playing = null, unlocked = false; el.preload = 'auto';
  const SILENT = (() => { const n = 800, b = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 16000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, n * 2, true); return URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' })); })();
  let asked = null; const loadClips = () => asked || (asked = getClips()); async function getClips() { try { clips = await (await fetch(new URL('clips.json', FILES))).json(); } catch (e) { clips = {}; } }
  /* the line for each tool, one file per language, fetched when that language is first used */
  const tools = {}; function loadTools(lang) { if (!RECORDED.includes(lang)) return Promise.resolve(); return tools[lang] || (tools[lang] = fetch(new URL('tools-' + lang + '.json', FILES)).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(t => { tools[lang].all = t; })); }
  const tool = (lang, slug) => { const t = tools[lang] && tools[lang].all && tools[lang].all[slug]; return t ? Object.assign({ key: 't_' + slug }, t[0]) : null; };
  function fetchTake(c) { if (c && !ready.has(c.f)) { ready.set(c.f, ''); fetch(new URL(c.f, FILES)).then(r => r.ok ? r.blob() : null).then(b => { if (b) ready.set(c.f, URL.createObjectURL(b)); else ready.delete(c.f); }).catch(() => ready.delete(c.f)); } }
  function warm(lang, keys) { const b = clips[lang] || {}; keys.forEach(k => (b[k] || []).forEach(fetchTake)); }
  /* a take for a key, or for a sentence that was recorded word for word; never the same take twice running */
  function take(lang, what) {
    const b = clips[lang] || {}, key = b[what] ? what : Object.keys(b).find(k => b[k].some(c => c.t === what)); if (!key) return null;
    const all = b[key], id = lang + key; let i = Math.floor(Math.random() * all.length); if (all.length > 1 && i === lastTake[id]) i = (i + 1) % all.length; lastTake[id] = i; return Object.assign({ key }, all[i]);
  }
  /* phones only let a page make sound after a touch; this uses the first touch to open that door */
  function unlock() { if (unlocked || playing) return; unlocked = true; el.src = SILENT; const p = el.play(); if (p) p.catch(() => { unlocked = false; }); }
  function play(c, o = {}) {           /* resolves true once it is really sounding, false if the browser refused */
    hush(); const id = ++turn, me = playing = { c }; let w = -1;
    const over = () => { if (id !== turn) return; turn++; playing = null; on.level(null); if (o.word) o.word(c.w ? c.w.length : 1e3); on.said(); if (o.done) o.done(); };
    const tick = () => {
      if (playing !== me) return; const t = el.currentTime; on.level(Number(c.e[Math.floor(t * 20)] || 0) / 9);
      if (o.word) { let k = w; while (c.w && k + 1 < c.w.length && c.w[k + 1] <= t * 1000 + 60) k++; if (!c.w) k = 1e3; if (k !== w) o.word(w = k); } requestAnimationFrame(tick);
    };
    el.onended = over; el.onerror = over; el.src = ready.get(c.f) || new URL(c.f, FILES); el.defaultPlaybackRate = el.playbackRate = 1;
    return Promise.resolve(el.play()).then(() => { unlocked = true; tick(); return true; }, e => { if (id === turn) { turn++; playing = null; on.level(null); } return false; });
  }

  function listen(lang, quiet, again) {
    if (!SR) { on.problem('none'); return; }
    stopListening(); hush();
    const r = rec = new SR(); let all = [], failed = false, wait = 0; const most = r => setTimeout(() => { if (rec === r) finish(); }, 25000);
    r.lang = SITE ? SITE.ear() : lang === 'pa' ? 'pa-Guru-IN' : lang + '-IN'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = !PHONE;
    let end = 0; r.onstart = () => { on.state('listening'); end = most(r); };      /* other people talking must not keep the microphone open for ever */
    r.onresult = e => { if (rec !== r) return; all = guesses(e.results); on.interim(all[0] || ''); on.beat(); clearTimeout(wait); if (r.continuous && all.length) wait = setTimeout(() => { if (rec === r) finish(); }, e.results[e.results.length - 1].isFinal ? PAUSE : PAUSE * 1.7); };
    r.onspeechstart = () => on.beat();
    r.onerror = e => {
      if (rec !== r) return; if (e.error === 'network' && !again && !all.length) { rec = null; setTimeout(() => { if (!rec) listen(lang, quiet, true); }, 500); return; }      /* a short break in the connection: once more, without a word */
      failed = true; if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') on.problem('blocked'); else if (e.error === 'network') on.problem('net'); else if (e.error === 'language-not-supported') on.problem('none'); else if (e.error === 'no-speech' && !quiet) on.problem('silence');
    };
    r.onend = () => { clearTimeout(wait); clearTimeout(end); if (rec !== r) return; rec = null; if (all.length) on.final(all[0], all.slice(1)); else { on.state('idle'); if (!failed && !quiet) on.problem('silence'); } };
    try { r.start(); } catch (e) { rec = null; on.state('idle'); }
  }
  function stopListening() { if (rec) { const r = rec; rec = null; try { r.abort(); } catch (e) { } } }
  function finish() { if (rec) try { rec.stop(); } catch (e) { } }

  function pickVoice(lang) {
    const want = SITE ? [SITE.ear().toLowerCase(), 'en-us', 'en-gb', 'en'] : lang === 'en' ? ['en-us', 'en-gb', 'en-in', 'en'] : [lang + '-in', lang + '-', lang === 'pa' ? 'pa-guru' : lang + '_'], n = v => v.lang.toLowerCase().replace('_', '-');
    for (const w of want) { const m = voices.filter(v => n(v).indexOf(w) === 0 || n(v) === lang); if (m.length) return m.find(v => /natural|online|google/i.test(v.name)) || m[0]; }
    return null;
  }
  /* signs and numbers the way a voice should read them */
  const aloud = (text, lang) => (SITE ? SITE.aloud(text) : text).replace(/₹\s?([\d,.]*\d)/g, '$1 ' + STR[lang].rupees).replace(/(\d),(?=\d)/g, '$1').replace(/×/g, ' ' + STR[lang].times + ' ').replace(/[\u2066-\u2069]/g, '').replace(/÷/g, ' / ');
  /* ---- the talk-only screen (talk.js) ---- */
  /* the recorded voice (clips.js) when everything in the text is recorded and there within `wait`; else the whole text in the device's own voice. o: { rate, line: a tool's recorded line, own: never the recorded voice where the device has one, done, none: nothing on this device can say it } */
  let joined = null, url = ''; const clips12 = () => joined || (joined = SITE ? Promise.resolve(null) : import('./clips.js').then(m => m.createClips(async l => { const s = await import('./strings.js'); return STR[l] || s.addLang(l); })).catch(() => { joined = null; return null; }));
  const thrifty = () => !!(navigator.connection && navigator.connection.saveData);        /* data saver: only where the device has no voice of its own */
  async function tell(text, lang, o = {}) {
    hush(); const id = ++turn, w = way(lang), b = w === 'own' && (o.own || thrifty()) ? null : await Promise.race([clips12().then(c => c && c.make(text, lang, o.line)).catch(() => null), new Promise(r => setTimeout(r, w === 'own' ? 2600 : 9000, null))]); if (id !== turn) return;
    if (b && await sounds(b, id, o)) return; if (id !== turn) return; if (w === 'none' && o.none) return o.none(); say(text, lang, o);
  }
  function sounds(b, id, o) {        /* an ordinary player: an iPhone's ring switch does not silence it */
    const me = playing = { c: null }, over = () => { if (id !== turn || playing !== me) return; turn++; playing = null; on.said(); if (o.done) o.done(); }; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b);
    el.onended = over; el.onerror = over; el.src = url; el.defaultPlaybackRate = el.playbackRate = o.rate || 1; return Promise.resolve(el.play()).then(() => { unlocked = true; return true; }, () => { if (playing === me) playing = null; return id !== turn; });
  }
  /* a sound made on the page (a recording, the notes of a game), after whatever is being said */
  const blob = (b, o = {}) => { hush(); return sounds(b, ++turn, o); };
  const warmTalk = (lang, texts) => { if (!(way(lang) === 'own' && thrifty())) clips12().then(c => c && c.warm(lang, texts)).catch(() => { }); };
  /* the device's own voice, at the person's own speed, a sentence at a time (some voices stop in the middle of a long text) */
  const way = lang => !synth ? 'none' : lang === 'en' || !voices.length || pickVoice(lang) ? 'own' : lang !== 'ur' && pickVoice('hi') ? 'hindi' : 'none';
  let line = [];        /* kept: a browser may throw a sentence away that nobody holds, and never say that it is over */
  function say(text, lang, o = {}) {
    hush(); const id = ++turn, w = way(lang), v = synth && pickVoice(w === 'hindi' ? 'hi' : lang), end = () => { if (id === turn) { turn++; on.said(); if (o.done) o.done(); } };
    const t = aloud(text, lang), parts = (w === 'hindi' ? inDevanagari(t, lang) : t).match(/.+?(?:[.!?।۔؟]+(?=\s|$)|$)/g) || []; if (w === 'none' || !parts.length) { setTimeout(end, 0); return; }
    line = parts.map(p => { const u = new SpeechSynthesisUtterance(p.trim()); if (v) u.voice = v; u.lang = v ? v.lang : lang === 'en' ? 'en-US' : lang + '-IN'; u.rate = o.rate || 1; return u; }); const z = line[line.length - 1]; z.onend = end; z.onerror = end; line.forEach(u => synth.speak(u));
    let idle = 0; const look = setInterval(() => { if (id !== turn) return clearInterval(look); idle = synth.speaking || synth.pending ? 0 : idle + 1; if (idle > 2) { clearInterval(look); end(); } }, 700);      /* some browsers drop the request without a word */
  }
  /* an iPhone speaks only after it has spoken once in answer to a touch: one silent word does */
  let primed = false; function prime() { if (primed || !synth) return; primed = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch (e) { } }
  function speak(text, lang, done) {
    hush(); const id = ++turn, v = synth && pickVoice(lang), end = () => { if (id === turn) { turn++; on.said(); if (done) done(); } };
    if (!synth || (!v && lang !== 'en') || !text) { end(); return; }          /* no voice for this language on the device: the words on screen are enough */
    const u = new SpeechSynthesisUtterance(aloud(text, lang));
    if (v) u.voice = v; u.lang = v ? v.lang : 'en-US'; u.rate = 1.04;
    u.onboundary = () => on.beat(); u.onend = end; u.onerror = end;
    synth.speak(u);
    setTimeout(() => { if (id === turn && !synth.speaking && !synth.pending) end(); }, 1500);      /* some browsers drop the request without a word */
  }
  function hush() { turn++; if (synth) synth.cancel(); if (playing) { playing = null; el.pause(); on.level(null); } }
  return { has: lang => !!pickVoice(lang), loadClips, loadTools, tool, fetchTake, warm, take, play, unlock, listen, stopListening, finish, speak, say, tell, blob, warmTalk, way, prime, hush, get listening() { return !!rec; }, supported: !!SR };
}
