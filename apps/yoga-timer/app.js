/* Yoga & Breathing Timer (apps/yoga-timer): the page. The plan of a practice and the figure are in engine.js. Settings and the diary stay on this device. */
(function () {
  'use strict';
  const E = window.YogaEngine, store = EDU.store('yoga-timer'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), NS = 'http://www.w3.org/2000/svg', calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  EDU.init({ slug: 'yoga-timer', title: 'app_title', waKey: 'shell_wa_tool' });
  const LIM = { rounds: [1, 108, 3], pace: [3, 20, 6], minutes: [1, 30, 2], work: [5, 600, 30], rest: [0, 300, 10], sets: [1, 50, 8] }, S = Object.assign({ mode: 'sun', pattern: 'equal', voice: true }, store.get('set', {})), LOG = store.get('log', {}) || {};
  const num = (k, v) => { const [a, b, d] = LIM[k], n = Math.round(Number(v)); return Number.isFinite(n) && String(v).trim() !== '' ? Math.min(b, Math.max(a, n)) : d; }; Object.keys(LIM).forEach((k) => { S[k] = num(k, S[k] === undefined ? '' : S[k]); }); if (!['sun', 'breath', 'int'].includes(S.mode)) S.mode = 'sun'; if (!E.PATTERNS[S.pattern]) S.pattern = 'equal';
  const saveSet = () => store.set('set', S), dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  /* run: p = plan, from = clock time at which it began, held = seconds done when paused, i = part now on */
  let run = null, state = 'idle', last = { r: 0, s: 0 }, ahead = 0, voiceOk = true, lock = null, fig = E.shape(1, ''), move = null;
  const now = () => performance.now() / 1000 + ahead, gone = () => (state === 'on' ? now() - run.from : run ? run.held : 0);

  /* ---------- sound: rising for in, falling for out, so it can be followed with closed eyes ---------- */
  let ac = null;
  function tone(list, len) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const o = ac.createOscillator(), v = ac.createGain(), at = ac.currentTime + 0.02; o.type = 'sine'; o.frequency.setValueAtTime(list[0], at); list.slice(1).forEach((f, i) => o.frequency.linearRampToValueAtTime(f, at + len * (i + 1) / (list.length - 1))); v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(0.16, at + 0.05); v.gain.linearRampToValueAtTime(0.0001, at + len); o.connect(v).connect(ac.destination); o.start(at); o.stop(at + len + 0.05); } catch (e) { /* no sound on this device */ } }
  const TONE = { in: [330, 495], out: [495, 330], free: [392, 392], work: [660, 880], rest: [440, 330], ready: [392, 392], end: [523, 659, 784] };
  function say(text) { if (S.voice) EDU.speak(text, { rate: 0.95 }).then((ok) => { if (voiceOk !== !!ok) { voiceOk = !!ok; $('no-voice').hidden = voiceOk || !S.voice; } }); }

  /* ---------- the figure ---------- */
  const line = (pts, cls) => { const n = document.createElementNS(NS, 'polyline'); n.setAttribute('points', pts.map((p) => p.map((v) => v.toFixed(1)).join()).join(' ')); n.setAttribute('class', cls); return n; };
  function drawFig(svg, s) { const b = E.bones(s), h = document.createElementNS(NS, 'circle'), floor = line([[8, 115], [152, 115]], 'floor'); h.setAttribute('cx', b.head[0]); h.setAttribute('cy', b.head[1]); h.setAttribute('r', 8); h.setAttribute('class', 'hd'); svg.replaceChildren(floor, line(b.l, 'lg-l'), line(b.neck, 'nk'), line(b.torso, 'to'), line(b.r, 'lg-r'), h, line(b.arm, 'ar')); }
  function goFig(s, secs) { if (calm()) { fig = s; move = null; drawFig($('fig'), fig); } else move = { a: fig, b: s, t0: now(), d: secs }; }
  function stepFig() { if (!move) return; const x = Math.min(1, (now() - move.t0) / move.d), e = x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x); fig = E.mix(move.a, move.b, e); drawFig($('fig'), fig); if (x >= 1) { fig = move.b; move = null; } }

  /* ---------- words ---------- */
  const breath = (b) => t('b_' + b), legText = (l) => (l ? t('leg_' + l) : ''), nose = (s) => t('n_' + s.side + s.breath);
  function words(s) {
    if (s.k === 'ready') { const n = run.p.segs[1]; return { big: t('ready'), sub: n.k === 'pose' ? t('p1') : '', small: '' }; }
    if (s.k === 'pose') return { big: breath(s.breath), sub: t('p' + s.pose), small: [legText(s.leg), t('d' + s.pose)].filter(Boolean).join('. ').replace('..', '.') };
    if (s.k === 'breath') return { big: breath(s.breath), sub: s.side ? nose(s) : '', small: '' };
    return { big: t(s.k === 'work' ? 'go_l' : 'rest_l'), sub: '', small: '' };
  }
  function speech(s) { if (s.k === 'pose') return s.d < 5 ? breath(s.breath) : [breath(s.breath), legText(s.leg) || t('p' + s.pose)].join('. '); if (s.k === 'breath') return s.side ? nose(s) : breath(s.breath); return words(s).big; }
  const where = (s) => (s.k === 'pose' ? t('round_n', { n: s.round, m: run.cfg.rounds }) + ' · ' + t('step_n', { n: s.step }) : s.set ? t('set_n', { n: s.set, m: run.cfg.sets }) : '');

  /* ---------- the practice ---------- */
  async function awake(on) { try { if (on && 'wakeLock' in navigator && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); if (state !== 'on' && lock) lock.release(); } else if (!on && lock) { await lock.release(); lock = null; } } catch (e) { lock = null; } }
  function enter(i, quiet) { run.i = i; const s = run.p.segs[i]; if (s.k === 'pose') goFig(E.shape(s.pose, s.back), Math.min(2.2, s.d * 0.6)); if (!quiet) { tone(TONE[s.breath || s.k], s.k === 'breath' ? Math.min(1.6, s.d * 0.4) : 0.45); say(speech(s)); } labels(); }
  function start() { last = { r: 0, s: 0 }; const cfg = { mode: S.mode, rounds: S.rounds, pace: S.pace, pattern: S.pattern, minutes: S.minutes, work: S.work, rest: S.rest, sets: S.sets }; run = { cfg, p: E.plan(cfg), from: now(), held: 0, i: -1 }; state = 'on'; fig = E.shape(1, ''); move = null; drawFig($('fig'), fig); awake(true); enter(0); tick(); const top = document.querySelector('header'); $('stage').style.scrollMarginTop = (top ? top.offsetHeight : 60) + 8 - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 'px'; $('stage').scrollIntoView({ block: 'start' }); $('btn-pause').focus({ preventScroll: true }); }
  function pause() { if (state === 'on') { run.held = gone(); state = 'held'; EDU.stopSpeaking(); awake(false); } else if (state === 'held') { run.from = now() - run.held; state = 'on'; awake(true); } labels(); tick(); }
  function finish(full) { const d = E.doneBy(run.p, full ? run.p.total : gone()); EDU.stopSpeaking(); awake(false); state = 'idle'; run = null; move = null; last = { r: d.r, s: Math.round(d.s), full }; if (d.s >= 10) { const k = dayKey(new Date()), o = LOG[k] || { r: 0, s: 0 }; LOG[k] = { r: o.r + d.r, s: o.s + Math.round(d.s) }; Object.keys(LOG).sort().slice(0, -400).forEach((x) => { delete LOG[x]; }); store.set('log', LOG); } if (full) { tone(TONE.end, 1.2); say(t('done_h')); } fig = E.shape(1, ''); drawFig($('fig'), fig); labels(); $('btn-start').focus({ preventScroll: true }); }
  function tick() {
    if (!run) return; const x = gone(); if (state === 'on') { const i = E.at(run.p, x); if (i < 0) return finish(true); if (i !== run.i) enter(i); stepFig(); }
    const s = run.p.segs[run.i], into = Math.min(s.d, Math.max(0, x - s.t)); $('count').textContent = Math.max(1, Math.ceil(s.d - into - 0.02)); $('left').textContent = t('left_n', { t: clock(Math.ceil(run.p.total - x)) }); $('bar').style.width = Math.min(100, x / run.p.total * 100) + '%';
    if (s.k !== 'pose') { const full = s.breath === 'in' ? into / s.d : s.breath === 'out' ? 1 - into / s.d : s.k === 'ready' ? 0 : 1 - into / s.d; $('ball').style.transform = 'scale(' + (calm() ? 0.8 : 0.42 + 0.58 * full).toFixed(3) + ')'; }
  }
  (function loop() { if (state === 'on' && !document.hidden) tick(); requestAnimationFrame(loop); })(); setInterval(() => { if (state === 'on' && document.hidden) tick(); }, 250);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state === 'on') awake(true); });

  /* ---------- drawing ---------- */
  function labels() {
    const s = run ? run.p.segs[run.i] : null, mode = run ? run.cfg.mode : S.mode, w = s ? words(s) : null, sun = mode === 'sun'; document.querySelectorAll('.md').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.m === S.mode)); b.disabled = !!run; }); document.querySelectorAll('[data-for]').forEach((n) => { n.hidden = n.dataset.for !== S.mode; });
    $('setup').hidden = $('mds').hidden = !!run; $('go').classList.toggle('run', !!run); $('stage').classList.toggle('sun', sun); $('stage').classList.toggle('run', !!run); $('fig').style.display = sun ? '' : 'none'; $('ballbox').hidden = sun || !run; $('fig').setAttribute('aria-label', t('fig_aria', { p: t('p' + (s && s.pose ? s.pose : 1)) })); $('ball').className = s ? s.breath || s.k : ''; $('stage').hidden = !run && !sun && !last.s;
    $('big').textContent = w ? w.big : last.s ? t(last.full ? 'done_h' : 'log_h') : ''; $('sub').textContent = w ? w.sub : last.s ? (last.r ? t('done_r', { r: last.r, t: clock(last.s) }) : clock(last.s)) : ''; $('small').textContent = w ? w.small : ''; $('where').textContent = s ? where(s) : ''; $('num').hidden = !run; $('prog').hidden = !run; $('left').hidden = !run;
    $('btn-start').hidden = !!run; $('btn-pause').hidden = $('btn-stop').hidden = !run; $('btn-pause').textContent = t(state === 'held' ? 'btn_resume' : 'btn_pause'); $('voice').checked = S.voice; $('no-voice').hidden = voiceOk || !S.voice; $('alt-how').hidden = S.pattern !== 'alt'; const tot = E.plan(Object.assign({}, S)).total; $('takes').textContent = '⏱ ' + clock(tot); diary(); if (run) tick();
  }
  function sheet() { $('steps').replaceChildren(...Array.from({ length: 12 }, (_, i) => { const s = E.step(1, i), v = document.createElementNS(NS, 'svg'); v.setAttribute('viewBox', '0 -16 160 136'); v.setAttribute('aria-hidden', 'true'); v.setAttribute('class', 'fg'); drawFig(v, E.shape(s.pose, s.back)); return el('li', {}, v, el('div', {}, el('b', { text: (i + 1) + '. ' + t('p' + s.pose) }), el('span', { class: 'br ' + s.breath, text: breath(s.breath) }), el('p', { text: [legText(s.leg), t('d' + s.pose)].filter(Boolean).join('. ').replace('..', '.') }))); })); }
  function diary() {
    const day = new Date(), k = dayKey(day), o = LOG[k], cols = [], f = new Intl.DateTimeFormat(EDU.lang + '-IN', { weekday: 'short', numberingSystem: 'latn', calendar: 'gregory' }); let n = 0; const d = new Date(); if (!LOG[dayKey(d)]) d.setDate(d.getDate() - 1); while (LOG[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    for (let i = 6; i >= 0; i--) { const x = new Date(day.getFullYear(), day.getMonth(), day.getDate() - i); cols.push([f.format(x), LOG[dayKey(x)] ? Math.max(1, Math.round(LOG[dayKey(x)].s / 60)) : 0]); } const top = Math.max(5, ...cols.map((c) => c[1]));
    $('today').textContent = o ? (o.r ? t('log_today', { r: o.r, m: Math.max(1, Math.round(o.s / 60)) }) : t('minutes') + ': ' + Math.max(1, Math.round(o.s / 60))) + (n > 1 ? ' · ' + t('streak_n', { n }) : '') : t('log_none'); $('week').replaceChildren(...cols.map(([name, m]) => el('div', { class: 'day', role: 'img', 'aria-label': name + ': ' + t('minutes') + ' ' + m }, el('b', { text: m || '' }), el('i', { style: 'height:' + (m ? 6 + 54 * m / top : 2) + 'px' }), el('span', { text: name }))));
  }

  /* ---------- buttons ---------- */
  document.querySelectorAll('.md').forEach((b) => { b.onclick = () => { S.mode = b.dataset.m; last = { r: 0, s: 0 }; saveSet(); labels(); }; });
  Object.keys(LIM).forEach((k) => { const n = $(k); n.value = S[k]; n.oninput = () => { S[k] = num(k, n.value); saveSet(); labels(); }; n.onchange = () => { n.value = S[k]; }; }); $('pattern').value = S.pattern; $('pattern').onchange = () => { S.pattern = $('pattern').value; saveSet(); labels(); };
  document.querySelectorAll('[data-step]').forEach((b) => { b.onclick = () => { const k = b.dataset.of; S[k] = num(k, S[k] + Number(b.dataset.step)); $(k).value = S[k]; saveSet(); labels(); }; });
  $('voice').onchange = () => { S.voice = $('voice').checked; if (!S.voice) EDU.stopSpeaking(); saveSet(); labels(); }; $('btn-start').onclick = start; $('btn-pause').onclick = pause; $('btn-stop').onclick = () => finish(false);
  drawFig($('fig'), fig); EDU.onLang(() => { sheet(); labels(); }); sheet(); labels();
  window.__appTest = { skip: (s) => { ahead += s; tick(); }, state: () => state, seg: () => (run ? run.p.segs[run.i] : null), log: () => LOG, S, fig: () => fig, ac: () => ac };
})();
