/* Kite Tangle (apps/kite-tangle): tap a kite, it flies off if nothing is in its way. Boards come from engine.js.
   Progress stays on this device (EDU.store('kite-tangle')). */
(function () {
  'use strict';
  const E = window.KiteEngine, DIRS = E.DIRS, store = EDU.store('kite-tangle'), t = EDU.t;
  const $ = (i) => document.getElementById(i), cv = $('board'), g = cv.getContext('2d');
  EDU.init({ slug: 'kite-tangle', title: 'app_title', waKey: 'shell_wa_tool' });

  const S = Object.assign({ max: 1, stars: {}, daily: {}, snd: true }, store.get('progress', {}));
  const save = () => store.set('progress', S);
  const COL = [['#e3175c', '#ff5c92'], ['#f07c00', '#ffa53d'], ['#0a8c81', '#2fd1c0'], ['#7333b8', '#b98bff'], ['#c92a1d', '#ff7a66'], ['#1763c6', '#6cb0ff']];
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const dayKey = (d) => d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate();
  let mode = 'level', level = 1, day = dayKey(new Date()), B = null, gone = new Set(), hearts = 3, over = false, timer = 0;
  let anim = new Map(), flash = null, hint = -1, cur = -1, cell = 40, raf = 0, dark = false, last = 0, ink = '#000', bg = '#fff', dot = '#ccc';
  const pad = 12;
  const heart = (on) => `<svg viewBox="0 0 24 24" class="${on ? '' : 'off'}"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg>`;
  const star = (on) => `<svg viewBox="0 0 40 40"><path d="M20 2 36 17 20 34 4 17z" fill="${on ? '#f07c00' : 'none'}" stroke="#f07c00" stroke-width="2.5" stroke-linejoin="round"/><path d="M20 2v32M4 17q16-13 32 0" fill="none" stroke="${on ? '#fff' : '#f07c00'}" stroke-width="1.6"/><path d="m20 32 5 6H15z" fill="#e3175c" opacity="${on ? 1 : .3}"/></svg>`;
  const left = () => B.P.length - gone.size;
  const say = (s) => { $('say').textContent = s; };

  function lift(i) { gone.add(i); for (let k = 0; k < B.occ.length; k++) if (B.occ[k] === i) B.occ[k] = -1; }
  function start(m, n, st) {
    clearTimeout(timer);                                   /* a finish that was still waiting belongs to the old board */
    mode = m; level = n; day = st && st.day || dayKey(new Date());
    B = E.generate(m === 'daily' ? E.daily(day) : E.config(n));
    gone = new Set(); hearts = st ? st.hearts : 3; anim.clear(); flash = null; hint = cur = -1; over = false; $('done').hidden = true;
    for (const i of st ? st.gone : []) if (B.P[i]) lift(i);
    keep(); hud(); size();
    if (!left() || hearts < 1) finish();
  }
  function keep() { store.set('game', { mode, level, day, hearts, gone: [...gone] }); }

  function hud() {
    $('where').textContent = mode === 'daily' ? t('daily') : t('level_n', { n: level });
    $('left').textContent = t('left_n', { n: left() });
    $('hearts').innerHTML = [1, 2, 3].map((i) => heart(i <= hearts)).join('');
    $('hearts').setAttribute('aria-label', t('hearts_n', { n: hearts }));
    $('btn-sound').textContent = (S.snd ? '🔊 ' : '🔇 ') + t(S.snd ? 'snd_on' : 'snd_off');
    $('btn-daily').textContent = t(mode === 'daily' ? 'back_levels' : 'daily');
    cv.setAttribute('aria-label', t('board_aria'));
  }

  let ac = null;
  function flutter(ok) {
    if (!S.snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      const now = ac.currentTime, len = ok ? .32 : .12, b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), a = b.getChannelData(0);
      for (let i = 0; i < a.length; i++) { const q = i / a.length; a[i] = (Math.random() * 2 - 1) * (1 - q) * (ok ? .5 + .5 * Math.sign(Math.sin(q * 70)) : 1); }
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
      s.buffer = b; f.type = 'bandpass'; f.frequency.setValueAtTime(ok ? 1400 : 260, now); if (ok) f.frequency.linearRampToValueAtTime(2900, now + len);
      v.gain.value = ok ? .22 : .7; s.connect(f).connect(v).connect(ac.destination); s.start();
    } catch (e) { /* no sound on this device */ }
  }

  function tap(i) {
    if (over || i < 0 || gone.has(i) || anim.has(i)) return;
    hint = -1;
    const b = E.blocker(B, i);
    if (!b) {
      lift(i); anim.set(i, { t: 0, fly: true }); flutter(true); hud(); say(t('left_n', { n: left() }));
      if (!left()) { over = true; timer = setTimeout(finish, calm.matches ? 50 : 950); }
    } else {
      hearts--; anim.set(i, { t: 0, far: b.dist - .55 }); flash = { id: b.id, t: 0 }; flutter(false); hud(); say(t('blocked') + ' ' + t('hearts_n', { n: hearts }));
      if (hearts < 1) { over = true; timer = setTimeout(finish, calm.matches ? 50 : 650); }
    }
    keep(); kick();
  }
  function streak() { let n = 0; const d = new Date(); if (!S.daily[dayKey(d)]) d.setDate(d.getDate() - 1); while (S.daily[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
  function finish() {
    over = true;
    if (!left()) {
      if (mode === 'daily') S.daily[day] = Math.max(S.daily[day] || 0, hearts);
      else { S.stars[level] = Math.max(S.stars[level] || 0, hearts); S.max = Math.max(S.max, level + 1); }
      save();
    }
    result(); $('done').hidden = false; $(left() ? 'btn-replay' : 'btn-next').focus({ preventScroll: true });
  }
  function result() {
    const won = !left();
    $('done-h').textContent = t(won ? 'win_h' : 'lose_h');
    $('stars').innerHTML = won ? [1, 2, 3].map((i) => star(i <= hearts)).join('') : '';
    $('done-p').textContent = !won ? t('lose_p') : mode === 'daily' ? t('streak_n', { n: streak() }) + ' · ' + t('tomorrow') : t('hearts_n', { n: hearts });
    $('btn-next').hidden = !won; $('btn-next').textContent = t(mode === 'daily' ? 'back_levels' : 'next_level');
    $('btn-replay').classList.toggle('btn-primary', !won);
  }

  /* ---------- drawing ---------- */
  function size() {
    const W = $('sky').clientWidth, H = Math.max(300, innerHeight * .68);
    cell = Math.max(15, Math.min((W - 2 * pad) / B.w, (H - 2 * pad) / B.h, 60));
    const w = B.w * cell + 2 * pad, h = B.h * cell + 2 * pad, q = Math.min(devicePixelRatio || 1, 3);
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = w * q; cv.height = h * q; g.setTransform(q, 0, 0, q, 0, 0);
    colours(); draw();
  }
  function colours() { dark = EDU.theme() === 'dark'; ink = EDU.css('--text'); bg = EDU.css('--surface'); dot = EDU.css('--border'); }
  const px = (v) => pad + (v + .5) * cell;
  function pt(p, s) {
    const L = p.cells.length - 1;
    if (s <= L) { const a = p.cells[Math.floor(s)], b = p.cells[Math.min(L, Math.floor(s) + 1)], f = s % 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
    const e = p.cells[L], d = DIRS[p.d]; return [e[0] + d[0] * (s - L), e[1] + d[1] * (s - L)];
  }
  function path(a) { g.beginPath(); a.forEach((q, i) => i ? g.lineTo(px(q[0]), px(q[1])) : g.moveTo(px(q[0]), px(q[1]))); }
  function piece(i, off) {
    const p = B.P[i], L = p.cells.length - 1, c = COL[p.col][dark ? 1 : 0], pts = [pt(p, off)];
    for (let s = Math.floor(off) + 1; s < off + L; s++) pts.push(pt(p, s));
    const H = pt(p, off + L); pts.push(H);
    g.lineCap = g.lineJoin = 'round';
    if (i === hint || i === cur) { g.globalAlpha = .22; g.strokeStyle = ink; g.lineWidth = cell * .74; path(pts); g.stroke(); g.globalAlpha = 1; }
    g.strokeStyle = flash && flash.id === i && flash.t % .2 < .1 ? ink : c; g.lineWidth = Math.max(3, cell * .15); path(pts); g.stroke();
    const T = pts[0]; g.fillStyle = c; g.beginPath(); g.arc(px(T[0]), px(T[1]), cell * .15, 0, 7); g.fill();
    g.save(); g.translate(px(H[0]), px(H[1])); g.rotate(p.d * Math.PI / 2);
    const k = cell * (i === hint ? .54 + .05 * Math.sin(last / 130) : .5);
    g.fillStyle = c; g.strokeStyle = bg; g.lineWidth = Math.max(1.5, cell * .05);
    g.beginPath(); g.moveTo(-k * .34, k * 1.02); g.lineTo(0, k * .55); g.lineTo(k * .34, k * 1.02); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(0, -k); g.lineTo(k * .92, -k * .02); g.lineTo(0, k * .78); g.lineTo(-k * .92, -k * .02); g.closePath(); g.stroke(); g.fill();
    g.fillStyle = '#ffffff55'; g.beginPath(); g.moveTo(0, -k); g.lineTo(-k * .92, -k * .02); g.lineTo(0, k * .78); g.closePath(); g.fill();
    g.strokeStyle = dark ? '#111317' : '#fff'; g.lineWidth = Math.max(2, cell * .08);
    g.beginPath(); g.moveTo(-k * .34, -k * .02); g.lineTo(0, -k * .42); g.lineTo(k * .34, -k * .02); g.moveTo(0, -k * .42); g.lineTo(0, k * .38); g.stroke();
    g.restore();
  }
  function draw() {
    g.clearRect(0, 0, B.w * cell + 2 * pad, B.h * cell + 2 * pad); g.fillStyle = dot;
    for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) if (B.occ[y * B.w + x] !== -2) { g.beginPath(); g.arc(px(x), px(y), Math.max(1.5, cell * .05), 0, 7); g.fill(); }
    B.P.forEach((p, i) => { if (!gone.has(i) && !anim.has(i)) piece(i, 0); });
    for (const [i, a] of anim) piece(i, a.fly ? a.t : a.far * Math.sin(Math.min(1, a.t) * Math.PI));
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now) {
    const dt = Math.max(0, Math.min(.2, (now - last) / 1000)); last = now;   /* a frame can be stamped just before the tap that asked for it */
    for (const [i, a] of anim) {
      if (calm.matches) { anim.delete(i); continue; }
      if (a.fly) { a.v = (a.v || 9) + dt * 46; a.t += a.v * dt; if (a.t > B.P[i].cells.length + Math.max(B.w, B.h) + 2) anim.delete(i); }
      else { a.t += dt * 3.2; if (a.t >= 1) anim.delete(i); }
    }
    if (flash && (flash.t += dt) > .6) flash = null;
    draw(); raf = anim.size || flash || (hint >= 0 && !calm.matches) ? requestAnimationFrame(tick) : 0;
  }

  /* ---------- input ---------- */
  cv.addEventListener('click', (e) => {
    const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left - pad) / cell), y = Math.floor((e.clientY - r.top - pad) / cell);
    cur = -1;
    if (x >= 0 && y >= 0 && x < B.w && y < B.h) tap(B.occ[y * B.w + x]);
  });
  cv.addEventListener('keydown', (e) => {
    const s = B.P.map((_, i) => i).filter((i) => !gone.has(i)); if (!s.length || over) return;
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (k) { e.preventDefault(); cur = s.includes(cur) ? s[(s.indexOf(cur) + k + s.length) % s.length] : s[0]; draw(); }
    else if ((e.key === 'Enter' || e.key === ' ') && cur >= 0) { e.preventDefault(); tap(cur); }
  });
  $('btn-hint').onclick = () => { if (over) return; hint = B.P.findIndex((_, i) => !gone.has(i) && !E.blocker(B, i)); kick(); };
  $('btn-restart').onclick = $('btn-replay').onclick = () => start(mode, level, mode === 'daily' ? { day, hearts: 3, gone: [] } : null);
  $('btn-next').onclick = () => mode === 'daily' ? start('level', S.max) : start('level', level + 1);
  $('btn-daily').onclick = () => mode === 'daily' ? start('level', S.max) : start('daily', level);
  $('btn-sound').onclick = () => { S.snd = !S.snd; save(); hud(); };
  $('btn-levels').onclick = () => {
    const grid = EDU.el('div', { class: 'lvgrid' });
    let close = null;
    for (let n = 1; n <= Math.max(20, Math.ceil((S.max + 1) / 5) * 5); n++) {
      const b = EDU.el('button', { class: 'btn' + (mode === 'level' && n === level ? ' btn-primary' : ''), 'data-n': n });
      b.append(String(n), EDU.el('small', { text: n > S.max ? '🔒' : S.stars[n] ? '★'.repeat(S.stars[n]) : '·', 'aria-hidden': 'true' }));
      b.setAttribute('aria-label', t('level_n', { n }) + (n > S.max ? ', ' + t('locked') : ''));
      b.disabled = n > S.max; b.onclick = () => { close(); start('level', n); }; grid.appendChild(b);
    }
    close = EDU.modal(grid, { title: t('levels') });
  };
  new ResizeObserver(() => { if (B) size(); }).observe($('sky'));
  addEventListener('resize', () => { if (B) size(); });
  EDU.onTheme(() => { colours(); draw(); });
  EDU.onLang(() => { hud(); if (!$('done').hidden) result(); });

  const g0 = store.get('game', null), ok = g0 && Array.isArray(g0.gone) && g0.hearts >= 0 && g0.hearts <= 3 && g0.level >= 1 && (g0.mode === 'level' || g0.day === dayKey(new Date()));
  if (ok) start(g0.mode, g0.level, g0); else start('level', S.max);

  window.__gameTest = {
    order: () => B.P.map((_, i) => i).filter((i) => !gone.has(i)),
    free: (i) => !E.blocker(B, i),
    point: (i) => { const p = B.P[i].cells, h = p[p.length - 1], r = cv.getBoundingClientRect(); return [r.left + px(h[0]), r.top + px(h[1])]; },
    state: () => ({ mode, level, hearts, left: left(), over, max: S.max })
  };
})();
