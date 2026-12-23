/* Fruit Merge (apps/fruit-merge): drop fruits, two equal ones become the next fruit. The falling is in engine.js.
   The game is saved on this device (EDU.store('fruit-merge')). */
(function () {
  'use strict';
  const E = window.FruitEngine, store = EDU.store('fruit-merge'), t = EDU.t, $ = (i) => document.getElementById(i), num = (n) => n.toLocaleString('en-IN'), rnd = Math.random;
  EDU.init({ slug: 'fruit-merge', title: 'app_title', waKey: 'shell_wa_tool' });
  const cv = $('box'), cx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const meta = Object.assign({ best: 0, top: 0, snd: true }, store.get('meta', {}));
  let S = E.unpack(store.get('game', null)) || E.create(rnd), prev = null, x = 50, held = false, wait = 0, chain = 0, pops = [], raf = 0, last = 0, acc = 0, quiet = 0, u = 3;
  const save = () => { meta.best = Math.max(meta.best, S.score); meta.top = Math.max(meta.top, S.top); store.set('meta', meta); store.set('game', E.pack(S)); };

  /* ---------- the eleven fruits, drawn in a circle of radius 1 ---------- */
  const F = ['#6b2d8f', '#f0799c', '#f7d731', '#a9d66b', '#ff9a1f', '#e33b35', '#b3173c', '#ffb52e', '#8a5a34', '#e9c98a', '#2f9e44'], P2 = Math.PI * 2;
  const dot = (c, a, b, r, col) => { c.beginPath(); c.arc(a, b, r, 0, P2); c.fillStyle = col; c.fill(); };
  const leaf = (c, a, b, ang, l, col) => { c.save(); c.translate(a, b); c.rotate(ang); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l / 2, -l / 2.4, l, 0); c.quadraticCurveTo(l / 2, l / 2.4, 0, 0); c.fillStyle = col; c.fill(); c.restore(); };
  const line = (c, w, col, f) => { c.beginPath(); f(); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(); };
  function fruit(c, k) {
    const g = c.createRadialGradient(-0.35, -0.4, 0.1, 0, 0, 1.05); g.addColorStop(0, '#fff8'); g.addColorStop(0.45, '#fff0'); g.addColorStop(1, '#0003');
    c.save(); c.beginPath(); c.arc(0, 0, 0.985, 0, P2); c.clip(); c.fillStyle = F[k]; c.fillRect(-1, -1, 2, 2);
    if (k === 1) for (let r = 0.3; r < 1; r += 0.24) for (let a = 0; a < P2 - 0.01; a += P2 / Math.round(r * 18)) dot(c, Math.cos(a + r) * r, Math.sin(a + r) * r, 0.055, '#c93f6b');
    if (k === 3 || k === 2) for (let i = 0; i < 14; i++) dot(c, Math.cos(i * 2.4) * Math.sqrt(i / 14) * 0.9, Math.sin(i * 2.4) * Math.sqrt(i / 14) * 0.9, 0.03, k === 2 ? '#d1ab0a' : '#6f9c37');
    if (k === 4) for (let i = 0; i < 26; i++) dot(c, Math.cos(i * 2.4) * Math.sqrt(i / 26) * 0.95, Math.sin(i * 2.4) * Math.sqrt(i / 26) * 0.95, 0.022, '#d66f00');
    if (k === 5) for (let i = 0; i < 9; i++) line(c, 0.04, '#f7a07a88', () => { const a = i * 0.7; c.moveTo(Math.cos(a) * 0.55, Math.sin(a) * 0.55); c.lineTo(Math.cos(a) * 0.85, Math.sin(a) * 0.85); });
    if (k === 7) { dot(c, 0.55, -0.5, 0.75, '#f0592f55'); dot(c, 0.7, -0.6, 0.45, '#e8402f55'); }
    if (k === 8) for (let i = 0; i < 40; i++) line(c, 0.025, i % 2 ? '#6d4220' : '#a87547', () => { const a = i * 2.4, r = Math.sqrt(i / 40) * 0.95; c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * r + 0.1, Math.sin(a) * r + 0.16); });
    if (k === 9) for (let i = -4; i <= 4; i++) { line(c, 0.03, '#c79f57', () => { c.moveTo(i * 0.28 - 0.5, -1); c.lineTo(i * 0.28 + 0.5, 1); }); line(c, 0.03, '#c79f57', () => { c.moveTo(i * 0.28 + 0.5, -1); c.lineTo(i * 0.28 - 0.5, 1); }); }
    if (k === 10) for (let i = -2; i <= 2; i++) line(c, 0.15, '#17662b', () => { c.moveTo(i * 0.12, -1); for (let y = -0.9; y <= 1; y += 0.2) c.lineTo(i * 0.46 * Math.sqrt(Math.max(0, 1 - y * y)) + (Math.round(y * 10) % 4 ? 0.04 : -0.04), y); });
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
    if (k === 6) { c.beginPath(); c.moveTo(-0.24, -0.86); c.lineTo(-0.3, -1.12); c.lineTo(-0.1, -0.98); c.lineTo(0, -1.16); c.lineTo(0.1, -0.98); c.lineTo(0.3, -1.12); c.lineTo(0.24, -0.86); c.closePath(); c.fillStyle = '#8f1230'; c.fill(); }
    if ([2, 4, 5, 7].includes(k)) { if (k !== 2) line(c, 0.08, '#6b4423', () => { c.moveTo(0, -0.88); c.lineTo(0.05, -1.08); }); leaf(c, 0.04, -0.95, -0.35, k === 2 ? 0.34 : 0.5, '#3c9a3a'); }
    /* a friendly face */
    const dark = k === 0 || k === 6 || k === 8 || k === 10 ? '#fff' : '#3a1d12'; dot(c, -0.27, -0.02, 0.085, dark); dot(c, 0.27, -0.02, 0.085, dark); line(c, 0.065, dark, () => c.arc(0, 0.1, 0.19, 0.25, Math.PI - 0.25)); dot(c, -0.46, 0.17, 0.09, '#ff5a6e66'); dot(c, 0.46, 0.17, 0.09, '#ff5a6e66');
  }
  const sprite = (k, px) => { const c = document.createElement('canvas'), n = Math.max(8, Math.ceil(px * 1.2)); c.width = c.height = n * 2; const g = c.getContext('2d'); g.translate(n, n); g.scale(px, px); fruit(g, k); return c; };
  let sp = [];
  const put = (k, a, b, r, ang) => { const s = sp[k], q = s.width / 2 / (E.R[k] * u) * r; cx.save(); cx.translate(a, b); cx.rotate(ang || 0); cx.drawImage(s, -q, -q, q * 2, q * 2); cx.restore(); };

  function size() { const w = cv.clientWidth, d = Math.min(3, window.devicePixelRatio || 1); if (!w) return; const n = Math.round(w * d); if (cv.width !== n || !sp.length) { cv.width = n; cv.height = Math.round(n * E.H / E.W); u = n / E.W; sp = E.R.map((r, k) => sprite(k, r * u)); } paint(); }
  function paint() {
    if (!sp.length) return; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.setTransform(u, 0, 0, u, 0, 0);
    const warn = S.b.some((o) => o.o > 0.2); cx.setLineDash([2.4, 2]); line(cx, 0.6, warn ? '#d11f1f' : '#b0733888', () => { cx.moveTo(1, E.LINE); cx.lineTo(E.W - 1, E.LINE); }); cx.setLineDash([]);
    if (!S.over && !wait) { const a = E.clampX(S.cur, x); line(cx, 0.5, '#b0733866', () => { cx.moveTo(a, E.TOP + E.R[S.cur]); cx.lineTo(a, E.H); }); put(S.cur, a, E.TOP, E.R[S.cur], 0); }
    for (const o of S.b) put(o.k, o.x, o.y, o.r, o.a);
    for (const p of pops) { cx.globalAlpha = 1 - p.t; for (let i = 0; i < 8; i++) dot(cx, p.x + Math.cos(i * P2 / 8) * p.r * (0.8 + p.t * 0.7), p.y + Math.sin(i * P2 / 8) * p.r * (0.8 + p.t * 0.7), p.r * 0.13 * (1 - p.t), p.c); cx.globalAlpha = 1; }
  }

  /* ---------- time ---------- */
  function tick() {
    if (wait) wait = Math.max(0, wait - E.DT); const was = S.over;
    for (const m of E.step(S)) { chain++; if (!calm.matches) pops.push({ x: m.x, y: m.y, r: E.R[Math.min(m.k, E.LAST)], c: F[Math.min(m.k, E.LAST)], t: 0 }); pop(m.k); if (chain > 2) shout(t('combo_n', { n: chain })); if (m.k > E.LAST) shout(t('two_big')); labels(); $('say').textContent = (m.k > E.LAST ? t('two_big') : t('f' + (m.k + 1))) + ' · ' + t('score') + ' ' + num(S.score); }
    pops.forEach((p) => { p.t += E.DT * 3; }); pops = pops.filter((p) => p.t < 1); if (S.over && !was) over();
  }
  function loop(now) {
    raf = 0; acc += Math.min(0.1, (now - last) / 1000); last = now; while (acc >= E.DT) { acc -= E.DT; tick(); if (S.over) { acc = 0; break; } } paint();
    quiet = E.still(S) && !pops.length && !wait ? quiet + 1 : 0; if (S.over || quiet > 20) return save(); raf = requestAnimationFrame(loop);
  }
  function wake() { quiet = 0; if (!raf && !S.over) { last = performance.now(); acc = 0; raf = requestAnimationFrame(loop); } }
  function over() { save(); labels(); $('over').hidden = false; $('btn-undo2').hidden = !prev; $('btn-again').focus({ preventScroll: true }); }

  let ac = null;
  function pop(k) {
    if (!meta.snd) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const n = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = 620 * Math.pow(0.88, k); o.frequency.setValueAtTime(f * 0.7, n); o.frequency.exponentialRampToValueAtTime(f * 1.3, n + 0.09); g.gain.setValueAtTime(0.22, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.2); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + 0.22); } catch (e) { /* no sound on this device */ }
  }
  let msgT = 0;
  function shout(s) { const m = $('msg'); m.textContent = s; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove('on'), 1100); }
  function labels() {
    const b = Math.max(meta.best, S.score); $('score').textContent = num(S.score); $('best').textContent = t('best_n', { n: num(b) }); $('btn-undo').disabled = !prev; $('btn-sound').textContent = (meta.snd ? '🔊 ' : '🔇 ') + t(meta.snd ? 'snd_on' : 'snd_off'); cv.setAttribute('aria-label', t('board_aria'));
    $('next').setAttribute('aria-label', t('next_f') + ': ' + t('f' + (S.next + 1))); if ($('next').dataset.k !== String(S.next)) { $('next').dataset.k = S.next; $('next').src = pic(S.next); }
    $('over-p').textContent = t('over_p', { n: num(S.score) }); $('over-best').textContent = S.score && S.score >= b ? t('best_new') : t('best_n', { n: num(b) }); const top = Math.max(S.top, S.cur);
    [...$('chain').children].forEach((li, k) => { li.lastElementChild.textContent = t('f' + (k + 1)); li.classList.toggle('far', k > Math.max(top, meta.top)); });
  }
  const pics = [], pic = (k) => pics[k] || (pics[k] = sprite(k, 40).toDataURL());

  /* ---------- playing ---------- */
  function drop() {
    if (S.over || wait) return false; prev = JSON.stringify(E.pack(S)); chain = 0; E.drop(S, x, rnd); wait = 0.45; labels(); save(); wake(); return true;
  }
  function undo() { if (!prev) return; S = E.unpack(JSON.parse(prev)); prev = null; reset(); }
  function reset() { pops = []; wait = 0; $('over').hidden = true; save(); labels(); paint(); wake(); if (S.over) over(); }
  const aim = (e) => { const r = cv.getBoundingClientRect(); x = E.clampX(S.cur, (e.clientX - r.left) / r.width * E.W); if (!raf) paint(); };
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; held = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* the finger has already left */ } aim(e); });
  cv.addEventListener('pointermove', (e) => { if (held || e.pointerType === 'mouse') aim(e); });
  cv.addEventListener('pointerup', (e) => { if (!held) return; held = false; aim(e); drop(); });
  cv.addEventListener('pointercancel', () => { held = false; });
  cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: -4, ArrowRight: 4 }[e.key]; if (d) { e.preventDefault(); x = E.clampX(S.cur, x + d); if (!raf) paint(); } else if (['ArrowDown', 'Enter', ' '].includes(e.key)) { e.preventDefault(); if (!e.repeat) drop(); } });
  $('btn-undo').onclick = $('btn-undo2').onclick = undo;
  $('btn-new').onclick = () => { if (!S.b.length && !S.score) return; const p = JSON.stringify(E.pack(S)); meta.best = Math.max(meta.best, S.score); S = E.create(rnd); prev = p; reset(); };
  $('btn-again').onclick = () => { S = E.create(rnd); prev = null; reset(); cv.focus({ preventScroll: true }); };
  $('btn-sound').onclick = () => { meta.snd = !meta.snd; save(); labels(); };
  $('chain').append(...E.R.map((r, k) => { const li = EDU.el('button', { type: 'button', 'data-k': k }, EDU.el('img', { src: pic(k), alt: '', width: 44, height: 44 }), EDU.el('span')); li.onclick = () => EDU.speak(t('f' + (k + 1))); return li; }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else last = performance.now(); });
  new ResizeObserver(size).observe(cv); EDU.onLang(labels); labels(); size(); if (S.over) over(); else wake();

  window.__gameTest = { load: (g) => { const n = E.unpack(g); if (!n) return false; S = n; prev = null; reset(); return true; }, state: () => E.pack(S), meta: () => Object.assign({}, meta), run: (n) => { while (n-- && !S.over) tick(); labels(); paint(); }, aim: () => x };
})();
