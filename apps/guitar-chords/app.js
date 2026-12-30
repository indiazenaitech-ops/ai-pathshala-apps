/* Guitar & Ukulele Chords (apps/guitar-chords): the page. Shapes and the string sound are in engine.js. All sound is made on the device; nothing is recorded. */
(function () {
  'use strict';
  const E = window.ChordEngine, store = EDU.store('guitar-chords'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), KINDS = ['M', 'm', '7'], ROWS = ['C G Am F', 'G D Em C', 'Am F C G', 'D A Bm G', 'A D E', 'C F G7'], BEATS = [2, 4, 8];
  EDU.init({ slug: 'guitar-chords', music: false, title: 'app_title', waKey: 'shell_wa_tool' });
  const S = Object.assign({ inst: 'guitar', c: 'C', row: 'C G Am F', bpm: 60, beats: 4, me: true }, store.get('set', {})), save = () => store.set('set', S);
  if (!E.OPEN[S.inst]) S.inst = 'guitar'; if (!E.parse(S.c)) S.c = 'C'; if (!BEATS.includes(S.beats)) S.beats = 4; S.bpm = Math.min(160, Math.max(40, Math.round(+S.bpm) || 60)); const clean = (r) => String(r || '').split(' ').filter((x) => E.parse(x)).slice(0, 12); S.row = clean(S.row).join(' ');
  const row = () => clean(S.row), cur = () => E.parse(S.c);

  /* ---------- the picture of a chord ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  function picture(inst, chord, small) {
    const s = E.shape(inst, chord), n = s.f.length, on = s.f.filter((x) => x > 0), top = Math.max(...on), base = top > 4 ? Math.min(...on) : 1, W = 30 + (n - 1) * 24, X = (i) => 26 + i * 24, Y = (k) => 30 + k * 30, g = document.createElementNS(NS, 'svg'), add = (tag, o, text) => { const e = document.createElementNS(NS, tag); Object.keys(o).forEach((k) => e.setAttribute(k, o[k])); if (text !== undefined) e.textContent = text; g.append(e); return e; };
    g.setAttribute('viewBox', '0 0 ' + (W + 16) + ' 158'); g.setAttribute('class', 'dia no-i18n' + (small ? ' small' : '')); g.setAttribute('role', 'img'); g.setAttribute('aria-label', E.name(chord) + ': ' + s.f.map((x) => (x < 0 ? 'x' : x)).join(' '));
    for (let k = 0; k <= 4; k++) add('line', { x1: X(0), x2: X(n - 1), y1: Y(k), y2: Y(k), class: k === 0 && base === 1 ? 'nut' : 'fret' }); for (let i = 0; i < n; i++) add('line', { x1: X(i), x2: X(i), y1: Y(0), y2: Y(4), class: 'str', 'stroke-width': S.inst === 'guitar' ? 2.6 - i * .3 : 1.6 });
    if (base > 1) add('text', { x: 8, y: Y(.5) + 5, class: 'num' }, base); s.f.forEach((x, i) => { if (x <= 0) add('text', { x: X(i), y: 20, class: 'top' }, x < 0 ? '×' : '○'); });
    for (let q = 1; q <= 4; q++) { const at = s.g.map((v, i) => (v === q ? i : -1)).filter((i) => i >= 0); if (at.length > 1 && at.every((i) => s.f[i] === s.f[at[0]])) add('line', { x1: X(at[0]), x2: X(at[at.length - 1]), y1: Y(s.f[at[0]] - base + .5), y2: Y(s.f[at[0]] - base + .5), class: 'bar' }); }
    s.f.forEach((x, i) => { if (x > 0) { add('circle', { cx: X(i), cy: Y(x - base + .5), r: 10.5, class: 'dot' }); add('text', { x: X(i), y: Y(x - base + .5) + 5, class: 'fin' }, s.g[i]); } }); return g;
  }

  /* ---------- sound ---------- */
  let ac = null, out = null; const made = new Map(), live = new Set();
  function audio() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); return ac; }
  function string(m, at, vol) { if (!made.has(m)) { const x = E.pluck(E.hz(m), 44100, 2.2), b = ac.createBuffer(1, x.length, 44100); b.copyToChannel(x, 0); made.set(m, b); } const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = made.get(m); v.gain.value = vol; s.connect(v).connect(out); s.start(at); live.add([s, v]); s.onended = () => live.forEach((l) => { if (l[0] === s) live.delete(l); }); }
  function hush(at) { live.forEach(([, v]) => { v.gain.setTargetAtTime(0, at, .03); }); live.clear(); }
  function strum(chord, at, vol) { hush(at); E.sound(S.inst, E.shape(S.inst, chord)).forEach((m, i) => string(m, at + i * .022, vol)); }
  function click(at, first) { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = first ? 1600 : 1000; v.gain.setValueAtTime(first ? .3 : .16, at); v.gain.exponentialRampToValueAtTime(.0005, at + .05); o.connect(v).connect(out); o.start(at); o.stop(at + .06); }
  const safe = (f) => { try { audio(); f(ac.currentTime + .04); } catch (e) { EDU.toast(t('no_sound')); } };

  /* ---------- practice: chords change on the beat ---------- */
  let run = null, lock = null;
  function start() {
    if (!row().length) return; try { audio(); } catch (e) { EDU.toast(t('no_sound')); return; }
    run = { n: -4, at: ac.currentTime + .15, timer: 0, show: [] }; const tick = () => {
      if (!run) return; const l = row(); if (!l.length) return stop();
      while (run.at < ac.currentTime + .25) { const n = run.n, first = n < 0 ? n === -4 : n % S.beats === 0, k = n < 0 ? 0 : Math.floor(n / S.beats) % l.length; click(run.at, first); if (n >= 0 && S.me) strum(E.parse(l[k]), run.at, first ? .5 : .26); run.show.push({ at: run.at, n, k }); run.at += 60 / S.bpm; run.n++; }
      let s = null; while (run.show.length && run.show[0].at <= ac.currentTime) s = run.show.shift(); if (s) { run.k = s.k; run.b = s.n; stage(); }
    }; run.timer = setInterval(tick, 40); tick(); run.k = 0; run.b = -4; stage(); if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { if (run) lock = w; else w.release(); }).catch(() => {});
  }
  function stop() { if (!run) return; clearInterval(run.timer); run = null; if (ac) hush(ac.currentTime); if (lock) { lock.release().catch(() => {}); lock = null; } stage(); }
  function stage() {
    const l = row(), on = !!run, k = on ? run.k % l.length : 0; $('btn-go').textContent = (on ? '■ ' : '▶ ') + t(on ? 'stop' : 'start'); $('btn-go').disabled = !l.length; $('stage').hidden = !l.length; $('none').hidden = !!l.length; $('btn-print').disabled = !l.length; if (!l.length) return;
    const now = E.parse(l[k]), nx = E.parse(l[(k + 1) % l.length]), key = S.inst + l[k] + l[(k + 1) % l.length] + EDU.lang; if ($('stage').dataset.key !== key) { $('stage').dataset.key = key; $('now').replaceChildren(el('small', { text: t('now') }), el('b', { class: 'no-i18n', text: E.name(now) }), picture(S.inst, now)); $('next').replaceChildren(el('small', { text: t('next_c') }), el('b', { class: 'no-i18n', text: E.name(nx) }), picture(S.inst, nx, true)); }
    const count = on && run.b < 0; $('dots').replaceChildren(...Array.from({ length: count ? 4 : S.beats }, (_, i) => el('i', { class: on && i === (count ? run.b + 4 : run.b % S.beats) ? 'on' + (count ? ' wait' : '') : '' }))); $('ready').textContent = count ? t('get_ready') : ''; $('row').querySelectorAll('button').forEach((b, i) => b.classList.toggle('btn-primary', on && !count && i === k));
  }

  /* ---------- drawing ---------- */
  const chip = (text, on, f, o) => { const b = el('button', Object.assign({ type: 'button', class: 'btn chip' + (on ? ' btn-primary' : ''), text }, o)); if (on !== null) b.setAttribute('aria-pressed', String(!!on)); b.onclick = f; return b; };
  function pickChord(c, play) { S.c = E.name(c); save(); draw(); if (play) safe((at) => strum(c, at, .5)); }
  function draw() {
    const c = cur(), had = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.f : ''; const f = (k) => ({ 'data-f': k });
    $('inst').replaceChildren(...['guitar', 'ukulele'].map((i) => chip((i === 'guitar' ? '🎸 ' : '🪕 ') + t('inst_' + i), S.inst === i, () => { S.inst = i; save(); draw(); }, f('i' + i))));
    $('roots').replaceChildren(...E.NOTES.map((n, r) => chip(n, c.r === r, () => pickChord({ r, k: c.k }, true), Object.assign(f('r' + r), { class: 'btn chip no-i18n' + (c.r === r ? ' btn-primary' : '') })))); $('kinds').replaceChildren(...KINDS.map((k) => chip(t('k_' + k), c.k === k, () => pickChord({ r: c.r, k }, true), f('k' + k))));
    $('name').textContent = E.name(c); $('dia').replaceChildren(picture(S.inst, c));
    $('sets').replaceChildren(...ROWS.map((r) => chip(r.split(' ').join(' – '), S.row === r, () => { S.row = r; save(); draw(); }, Object.assign(f('s' + r), { class: 'btn chip no-i18n' + (S.row === r ? ' btn-primary' : ''), dir: 'ltr' }))));
    $('row').replaceChildren(...row().map((n, i) => chip(n, null, () => { const l = row(); l.splice(i, 1); S.row = l.join(' '); save(); draw(); }, Object.assign(f('c' + i), { class: 'btn chip no-i18n', 'aria-label': t('delete') + ': ' + n }))));
    $('tempo').value = S.bpm; $('bpm').textContent = t('bpm_n', { n: S.bpm }); $('me').checked = S.me; $('beats').replaceChildren(...BEATS.map((n) => chip(String(n), S.beats === n, () => { S.beats = n; save(); draw(); }, f('b' + n)))); $('btn-down').disabled = $('btn-up').disabled = !row().length;
    $('strings').replaceChildren(...E.OPEN[S.inst].map((m, i) => chip(E.NOTES[m % 12], null, () => safe((at) => { hush(at); string(m, at, .7); }), Object.assign(f('t' + i), { class: 'btn chip no-i18n' })))); $('tuner').href = '../sur-taal-trainer/' + (location.protocol === 'file:' ? 'index.html' : '');
    $('sheet').replaceChildren(el('h2', { text: t('inst_' + S.inst) + ': ' + row().join(' – ') }), el('div', { class: 'prints' }, ...[...new Set(row())].map((n) => el('div', {}, el('b', { text: n }), picture(S.inst, E.parse(n)))))); stage(); if (had) { const b = document.querySelector('[data-f="' + had + '"]'); if (b) b.focus({ preventScroll: true }); }
  }
  $('btn-hear').onclick = () => safe((at) => strum(cur(), at, .5)); $('btn-add').onclick = () => { const l = row(); if (l.length >= 12) { EDU.toast(t('full')); return; } l.push(S.c); S.row = l.join(' '); save(); draw(); EDU.toast(S.c + ' ✓'); };
  const shift = (n) => { S.row = row().map((x) => E.name(E.move(E.parse(x), n))).join(' '); save(); draw(); }; $('btn-down').onclick = () => shift(-1); $('btn-up').onclick = () => shift(1);
  $('tempo').oninput = () => { S.bpm = +$('tempo').value; $('bpm').textContent = t('bpm_n', { n: S.bpm }); save(); }; $('me').onchange = () => { S.me = $('me').checked; save(); if (!S.me && ac) hush(ac.currentTime); };
  $('btn-go').onclick = () => (run ? stop() : start()); $('btn-print').onclick = () => window.print(); window.addEventListener('pagehide', stop); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  EDU.onLang(draw); draw(); window.__appTest = { S, run: () => run, ac: () => ac, row };
})();
