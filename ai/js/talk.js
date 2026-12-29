/* The talk-only screen (#voice), for people who cannot see: the whole screen is one button. Touch, speak after the sound, hear the answer; touch while it speaks, and it is
   quiet and listens. It never listens by itself. Loaded by main.js the first time somebody opens it (More, the hidden button at the top, "I cannot see", or the address with #voice).
   Its sentences and commands ("repeat", "slower", "open", "close" ...): `say` and `words` in facts/<language>.js. It speaks with a recorded voice, joined word by word (clips.js), and
   whenever something in a sentence is not recorded or does not arrive in time, says that whole sentence with the device's own voice. Notes, letters, a recorder, games and more work in here
   without a screen: vapps.js. Checks: tools/tests/_ai_only.check.js (own voice),
   _ai_clips.check.js (recorded voice), _vapps.check.js (the apps) */
export function createTalk(o) {        /* o: { voice, keep, lang(), L(), facts(), think(text, guesses, last), name(item), about(item), line(item), open(item), way(action), tongue(code), leave(), data(lang) } */
  const $ = s => document.querySelector(s), box = $('#v-voice'), btn = $('#only'), text = $('#only-text'), you = $('#only-you'), { voice, keep } = o;
  let state = 'idle', job = 0, items = [], at = 0, way = null, last = null, sure = 0, fresh = true, S = null, warned = false, asked = null, lastQ = '', told = false, rate = Math.min(2, Math.max(.5, Number(keep.get('rate', '1')) || 1));

  /* ---------- what it feels and sounds like ---------- */
  const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { } };
  let ac = null; const wake = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } };
  /* two short notes: up = speak now, down = heard */
  function tone(...notes) { if (!ac) return; try { notes.forEach((f, i) => { const t = ac.currentTime + .02 + i * .09, a = ac.createOscillator(), g = ac.createGain(); a.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .015); g.gain.linearRampToValueAtTime(0, t + .085); a.connect(g); g.connect(ac.destination); a.start(t); a.stop(t + .1); }); } catch (e) { } }
  const SFX = { ok: [784, 1047], no: [330, 262], win: [660, 784, 1047], go: [880, 880], end: [440, 330] }, sfx = k => { if (SFX[k]) tone(...SFX[k]); };
  function set(s) { state = s; box.dataset.state = s; }
  function show(t) { text.textContent = t.replace(/(\d) × (\d+) = (\d)/g, '$1\u00a0×\u00a0$2\u00a0=\u00a0$3'); text.classList.toggle('long', t.length > 90); text.classList.toggle('longer', t.length > (document.documentElement.lang === 'ur' ? 215 : 260)); }

  /* ---------- speaking ---------- */
  let snd = null; const canSend = () => !!(snd && (snd.HELPER || snd.SAVE) && navigator.onLine !== false);
  const words = async () => { const [f, s] = await Promise.all([o.facts(), snd || import('./send.js').catch(() => null)]), l = o.lang(); snd = s; S = f ? f.say(l) : null; return f; };
  /* t: what is shown, aloud: how it is said where that is different (1 0 8). keepIt: "repeat" says it again. x: { own: with the device's own voice, sound: a Blob played after it } */
  function out(t, aloud, keepIt = true, then, line, x = {}) {
    const id = ++job, idle = () => { if (id !== job) return; set('idle'); if (then) then(); }, over = () => { if (id !== job) return; if (x.sound) voice.blob(x.sound, { done: idle }).then(ok => { if (!ok) idle(); }); else idle(); };
    if (keepIt) last = [t, aloud, true, null, line, x]; set('speaking'); text.removeAttribute('aria-live'); if (!t) return over(); show(t);
    /* neither a recording nor a voice for this language on the device: the text is all there is, so a screen reader is told about it */
    const none = () => { if (id !== job) return; const first = !warned; warned = true; text.setAttribute('aria-live', 'assertive'); show(first && S ? t + ' ' + S.novoice : t + '\u00a0'); return first ? voice.say('This device has no voice for this language. The answers are only written on the screen.', 'en', { rate, done: over }) : then || x.sound ? setTimeout(over, Math.min(15000, t.length * 70)) : over(); };        /* a screen reader needs a moment before the next thing comes */
    voice.tell(aloud || t, o.lang(), { rate, line, done: over, none, own: x.own });
  }
  async function hello() {
    const id = ++job; set('thinking'); await words(); if (id !== job) return; if (!S) return out(o.L().ui.only_touch, '', false); keep.set('only.' + o.lang(), '1'); fresh = false;
    let ask = true; try { ask = (await navigator.permissions.query({ name: 'microphone' })).state === 'prompt'; } catch (e) { } if (id === job) out(S.hello + (ask && voice.supported ? ' ' + S.allow : ''), '', true, () => (want ? enterApp() : hint()));
  }

  /* ---------- the apps that need no screen (vapps.js): while one is open, everything that is said goes to it ---------- */
  let apps = null, getting = null, want = '', ringing = 0;
  const getApps = () => getting || (getting = import('./vapps.js').then(m => apps = m.createApps({ voice, keep, lang: o.lang, facts: o.facts, data: o.data, put, tone: sfx, mute() { job++; voice.hush(); }, show(t, s) { set(s); show(t); }, blocked: () => o.L().micBlocked })).catch(() => { getting = null; return null; }));
  const loaded = async () => { const a = await getApps(); return a && (a.ready || await a.load()) ? a : null; }, soon = ms => Promise.race([loaded(), new Promise(r => setTimeout(r, ms, null))]);
  function app(r) { if (r.cmd) return command(r.cmd); items = []; way = null; asked = null; sfx(r.sfx); out(r.say, r.aloud, r.keep !== false, r.then, null, { own: true, sound: r.sound }); }
  /* the apps speak with the device's own voice: without one for this language, nobody is told about them */
  async function hint() { if (voice.way(o.lang()) === 'none') return; const id = job, a = await soon(4000); if (a && id === job && !a.on) app({ say: a.hint(), keep: false }); }
  async function enterApp() { const id = ++job, w = want; want = ''; set('thinking'); const a = await soon(12000); if (id !== job) return; if (a && a.has(w)) app(a.open(w)); else out(o.L().ui.load_fail || o.L().notHeard, '', false); }
  /* an app says something by itself: a recording is ready, the time is up. It waits until the person has finished speaking; a bell rings until somebody touches the screen */
  function put(r) {
    if (state === 'listening' || state === 'thinking') return setTimeout(put, 400, r); if (document.hidden && !r.ring) return document.addEventListener('visibilitychange', () => put(r), { once: true }); if (!r.ring) return app(r);
    ringing = r.ring; const once = () => { if (!ringing) return; ringing--; buzz([400, 200, 400]); const id = ++job; set('speaking'); show(r.say); last = [r.say, '', true, null, null, { own: true }]; const say = () => { if (id === job) voice.tell(r.say, o.lang(), { rate, own: true, done: () => { if (id === job) { set('idle'); if (ringing) setTimeout(() => { if (id === job) once(); }, 900); } }, none: () => { if (id === job) { set('idle'); if (ringing) setTimeout(() => { if (id === job) once(); }, 900); } } }); }; voice.blob(r.sound, { done: say }).then(ok => { if (!ok) say(); }); }; once();
  }

  /* ---------- the one button ---------- */
  function touch() {
    wake(); voice.prime(); voice.unlock(); buzz(15);
    if (ringing) { ringing = 0; job++; voice.hush(); set('idle'); return; }        /* the first touch only stops the bell */
    if (state === 'listening') return voice.finish(); if (apps && apps.on && apps.tap()) return;
    if (fresh && !keep.get('only.' + o.lang(), '')) return hello();        /* the first touch ever, in this language */
    fresh = false; if (want) return enterApp(); listen();
  }
  function listen() { job++; voice.hush(); you.textContent = ''; words(); voice.listen((apps && apps.on && apps.ear) || o.lang()); }
  /* what the recogniser reports: main.js passes it on while this screen is open */
  const heard = {
    state(s) { if (s === 'listening') { set('listening'); show(o.L().ui.listening + '…'); tone(660, 880); buzz(40); } else if (s === 'idle' && state === 'listening') set('idle'); },
    interim(t) { you.textContent = t; },
    final(t, more) { tone(620, 470); buzz(25); answer(t, more || []); },
    async problem(k) { const id = ++job; await words(); if (id !== job) return; out(k === 'blocked' ? o.L().micBlocked : k === 'none' ? o.L().micNone : k === 'net' ? o.L().micNet : S ? S.silence : o.L().notHeard, '', false); }
  };

  /* ---------- answering ---------- */
  const offer = (t, n, line) => out(t + ' ' + S.offer[n > 1 ? 1 : 0] + (canSend() ? ' ' + S.notit : ''), '', true, null, line);
  const tool = i => { at = i; const line = o.line(items[i]); offer(line ? line.t : o.about(items[i]), items.length - i, line); };
  /* ---------- what nobody here can answer: the AI helper, or a note for the makers. Nothing leaves the device before a clear yes to that one question (send.js) ---------- */
  function lost(q, more, skip) {
    const s = snd, w = s ? s.clean(q) : ''; if (!canSend() || w.split(' ').length < 2) return out(S.unknown, '', false);
    if (s.HELPER && !skip) { asked = { kind: 'ai', q: w, more, at: Date.now() }; const first = !told; told = true; return out(first ? S.ask_ai : S.ask_ai2); }
    if (s.SAVE) { asked = { kind: 'save', q: w, at: Date.now() }; return out(S.ask_save.replace('{q}', () => w)); }
    return out(S.unknown, '', false);
  }
  async function send(a) {
    const s = snd, id = ++job;
    if (a.kind === 'save') { set('thinking'); show('…'); let ok = true; try { await s.save(a.q, o.lang()); } catch (e) { ok = false; } if (id === job) out(ok ? S.saved : S.save_fail); return; }
    set('thinking'); show(S.asking); voice.tell(S.asking, o.lang(), { rate }); let r = null; try { r = await s.ask(a.q, o.lang(), a.more); } catch (e) { } if (id !== job) return; voice.hush();
    if (!r) return out(S.ai_fail, '', false, () => lost(a.q, a.more, true)); const t = S.ai[0].replace('{text}', () => r.answer) + (send.said ? '' : ' ' + S.ai[1]); send.said = true;
    out(t, '', true, r.known ? null : () => lost(a.q, a.more, true));
  }
  async function answer(t, more) {
    const id = ++job; you.textContent = t; show('…'); set('thinking'); const f = await words(); if (id !== job) return; if (!S) return out(o.L().ui.load_fail || o.L().notHeard, '', false);
    const A = await soon(5000); if (id !== job) return; if (A && A.on) return app(A.hear(t, more));
    let cmd = f.command(t); const yn = f.consent(t, o.lang()), a0 = asked && Date.now() - asked.at < 180000 ? asked : null; if (asked && !yn && ['again', 'slow', 'fast'].includes(cmd)) { asked.at = Date.now(); return command(cmd); }        /* the question is asked once more and still waits for its answer */
    if (asked) last = null; asked = null;        /* a question that is over is never repeated: a yes to it would count for nothing */
    if (a0 && yn === 'yes') return send(a0); if (a0 && (yn === 'no' || cmd === 'stop')) return out(S.notsent);
    if (yn === 'no' && (items.length || way) && lastQ && canSend()) { const q = lastQ; items = []; way = null; lastQ = ''; return lost(q, []); }        /* "no" to the tool that was offered */
    if (cmd) return command(cmd); lastQ = t; const start = A && A.start(t, more); if (start) return app(start);
    const r = await o.think(t, more, items); if (id !== job) return; if (!r) return out(o.L().ui.load_fail, '', false); if (r.heard) you.textContent = r.heard;
    const a = r.action || {};
    if (a.stop) return command('stop'); if (a.open) return leaveTo(() => o.open(a.open)); if (a.lang) { items = []; way = null; return o.tongue(a.lang); } if (a.go === 'voice') return hello();
    if (a.go || a.href) { items = []; way = a; return offer(S.page, 1); }
    if (r.fact || !(r.cue || r.near || r.hint)) { items = []; way = null; return out(r.say, r.speech); }        /* an answer (a sum, the time), not a tool to open */
    if (r.hint) { cmd = more.map(g => f.command(g)).find(Boolean); if (cmd) return command(cmd); if (!r.near || !r.near.length) { items = []; return lost(t, more); } items = r.near; } else items = r.items;
    way = null; if (items.length) return tool(0); out(r.say);
  }
  function command(c) {
    if (c === 'again') return last ? out(...last) : out(S.nothing, '', false);
    if (c === 'slow' || c === 'fast') { rate = Math.round(Math.min(2, Math.max(.5, rate * (c === 'slow' ? .8 : 1.25))) * 100) / 100; keep.set('rate', rate); return out(S[c], '', false, () => { if (last) out(...last); }); }
    if (c === 'help') return out(S.help, '', true, hint);
    if (c === 'next') return at + 1 < items.length ? tool(at + 1) : out(S.nomore, '', false);
    if (c === 'open') return items[at] ? leaveTo(() => o.open(items[at])) : way ? leaveTo(() => o.way(way)) : out(S.unknown, '', false);
    if (c === 'leave') return bye(); job++; voice.hush(); set('idle'); show(o.L().ui.only_touch); tone(470);        /* stop */
  }
  /* an ordinary page opens: say so first, and go when that is said (or after a while, if the voice does not come) */
  function leaveTo(go) { let gone = false; const id = job + 1, on = () => { if (!gone && id === job) { gone = true; go(); } }; out(S.opening, '', false, on); setTimeout(on, 9000); }
  function bye() { const t = S ? S.ended : ''; if (apps) apps.drop(); o.leave(); if (t) voice.tell(t, o.lang(), { rate }); }
  /* the small button to leave: a finger that only came by must not end it, so a touch counts the second time. Keys and screen readers press what they mean */
  async function exit(e) { wake(); voice.prime(); voice.unlock(); if (e.detail && Date.now() - sure > 9000) { sure = Date.now(); const id = ++job; voice.stopListening(); await words(); if (id === job && S) out(S.leave, '', false); return; } await words(); bye(); }

  btn.onclick = touch; $('.only-w').onclick = touch;        /* the words lie over the button; long ones can be scrolled */ $('#only-x').onclick = exit;
  document.addEventListener('visibilitychange', () => { if (document.hidden && !box.hidden) quiet(); });
  /* the sentences everybody hears are fetched before the first touch */
  const ready = async () => { const l = o.lang(); await words(); if (S) voice.warmTalk(l, [...(keep.get('only.' + l, '') ? [] : [S.hello + ' ' + S.allow]), S.silence, S.unknown, S.offer[0], S.notit]); loaded(); };
  function quiet() { if (apps) apps.quiet(); job++; voice.stopListening(); voice.hush(); if (state !== 'idle') set('idle'); }
  return {
    heard, quiet, hello,
    /* pressed: somebody has just touched the button that leads here, so the page may speak at once. id: the address names an app (#voice/notes): the first touch opens it */
    enter(pressed, id) { want = id || ''; ringing = 0; if (apps) apps.drop(); asked = null; items = []; way = null; sure = 0; you.textContent = ''; set('idle'); show(o.L().ui.only_touch); btn.focus({ preventScroll: true }); if (pressed) { wake(); hello(); } else { fresh = true; words(); } ready(); },
    want(id) { want = id; fresh = false; show(o.L().ui.only_touch); }, get rate() { return rate; }, get last() { return last; }, get app() { return apps ? apps.on : ''; }
  };
}
