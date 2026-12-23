/* Mithai Match (apps/mithai-match): the page. Rules and levels are in engine.js and boards.js.
   A game is kept as its board number and the swaps made (two characters each), on this device only. */
(function () {
  'use strict';
  const E = window.MithaiEngine, W = E.W, H = E.H, store = EDU.store('mithai-match'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), bd = $('board'), layer = $('layer'), grid = $('grid');
  EDU.init({ slug: 'mithai-match', title: 'app_title', waKey: 'shell_wa_tool' });
  const S = Object.assign({ max: 1, best: {}, daily: {}, snd: true }, store.get('progress', {})), old = store.get('game', {}) || {}, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, wait = (ms) => new Promise((r) => setTimeout(r, calm() ? 0 : ms));
  const dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), today = () => dayKey(new Date()), ch = (i) => String.fromCharCode(48 + i), no = (c) => c.charCodeAt(0) - 48;
  let mode = 'level', G = { level: null, daily: null }, p = null, g = null, sel = -1, hint = null, note = '', busy = false, job = 0, els = [], see = null, drift = 0;
  const cur = () => G[mode], save = () => { store.set('progress', S); store.set('game', { mode, level: G.level, daily: G.daily }); }, over = () => E.won(g) || g.left <= 0, stars = () => (cur().x ? 1 : g.left >= p.moves / 4 ? 3 : 2);

  /* ---------- sound ---------- */
  let ac = null;
  function sound(list, gap) {
    if (!S.snd) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); list.forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), at = ac.currentTime + i * gap; o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(0.11, at); v.gain.exponentialRampToValueAtTime(0.0005, at + 0.18); o.connect(v).connect(ac.destination); o.start(at); o.stop(at + 0.2); }); } catch (e) { /* no sound on this device */ }
  }

  /* ---------- drawing ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  function pic(v, cls) { const s = document.createElementNS(NS, 'svg'), use = (id) => { const u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#' + id); s.append(u); }; s.setAttribute('viewBox', '0 0 40 40'); s.setAttribute('class', cls || 'pic'); s.setAttribute('aria-hidden', 'true'); use(v === 'foil' ? 'm-foil' : v === E.BOX ? 'm-box' : 'm-' + E.kind(v)); if (v !== 'foil' && v !== E.BOX && E.sp(v)) use('m-s' + E.sp(v)); return s; }
  const place = (n, x, y) => { n.style.transform = 'translate(' + x * 100 + '%,' + y * 100 + '%)'; };
  function piece(v, x, y) { const n = el('div', { class: 'pc' }); n.append(pic(v)); n.dataset.v = v; place(n, x, y); layer.append(n); return n; }
  function lay() { layer.replaceChildren(); els = g.c.map((v, i) => piece(v, i % W, (i / W) | 0)); see = { want: g.want.slice(), plates: new Set(g.plates), left: g.left }; }
  const word = (v) => (v === E.BOX ? t('gift') : t('k' + E.kind(v)) + (E.sp(v) ? ', ' + t('s' + E.sp(v)) : ''));
  if (!grid.children.length) for (let i = 0; i < E.N; i++) grid.append(el('button', { type: 'button', class: 'cell', 'data-i': i }));
  function cells() { [...grid.children].forEach((b, i) => { b.classList.toggle('foil', see.plates.has(i)); b.classList.toggle('on', sel === i); b.classList.toggle('hint', !!hint && hint.includes(i)); b.setAttribute('aria-label', word(g.c[i]) + (see.plates.has(i) ? ', ' + t('foil') : '')); b.setAttribute('aria-pressed', String(sel === i)); }); }
  function goals() { const l = []; p.want.forEach((n, k) => { if (n) l.push([k, Math.max(0, see.want[k]), t('k' + k)]); }); if (p.plates.length) l.push(['foil', see.plates.size, t('foil')]); $('goals').replaceChildren(...l.map(([v, n, name]) => el('span', { class: 'goal' + (n ? '' : ' ok'), role: 'img', 'aria-label': name + ': ' + n }, pic(v, 'gp'), el('b', { text: n ? String(n) : '✓' })))); $('left').textContent = see.left; }
  function streak() { let n = 0; const d = new Date(); if (!S.daily[dayKey(d)]) d.setDate(d.getDate() - 1); while (S.daily[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
  const starText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
  function labels() {
    const day = mode === 'daily', s = streak(), end = over() && !busy, win = E.won(g); $('where').textContent = day ? t('daily') : t('level_n', { n: cur().key }); $('best').textContent = day ? (s ? t('streak_n', { n: s }) : '') : S.best[cur().key] ? starText(S.best[cur().key]) : ''; bd.setAttribute('aria-label', t('board_aria'));
    $('btn-hint').disabled = over(); $('btn-daily').textContent = t(day ? 'back_levels' : 'daily'); $('btn-sound').textContent = (S.snd ? '🔊 ' : '🔇 ') + t(S.snd ? 'snd_on' : 'snd_off'); $('msg').textContent = note ? t(note) : ''; goals(); cells();
    $('done').hidden = !end; grid.inert = end; if (end) { $('done-h').textContent = t(win ? 'win_h' : 'lose_h'); $('done-s').textContent = win ? starText(stars()) : ''; $('done-s').hidden = !win; $('done-s').setAttribute('aria-label', t('stars_n', { n: win ? stars() : 0 })); $('done-p').textContent = win ? (day ? t('tomorrow') : '') : t('lose_p'); $('btn-next').hidden = !win; $('btn-next').textContent = t(day ? 'back_levels' : 'next_level'); $('btn-more').hidden = win; $('btn-again').textContent = t(win ? 'again' : 'restart'); }
  }
  const draw = () => { lay(); labels(); };

  /* ---------- the game ---------- */
  const make = (md, k) => (md === 'daily' ? E.daily(Math.round(Date.parse(k + 'T00:00:00Z') / 864e5)) : E.level(k));
  function open(md, key, kept) {
    job++; busy = false; mode = md; p = make(md, key); g = E.start(p); const same = kept && kept.key === key && typeof kept.m === 'string' && /^([0-g]{2})*$/.test(kept.m), c = { key, m: '', x: same && kept.x > 0 ? Math.min(99, kept.x | 0) : 0 }; g.left += 5 * c.x;
    if (same) for (let i = 0; i < Math.min(kept.m.length, 2000) && !over(); i += 2) { if (!E.play(g, no(kept.m[i]), no(kept.m[i + 1]))) break; c.m += kept.m.substr(i, 2); }
    G[md] = c; sel = -1; hint = null; note = ''; save(); draw();
  }
  const toLevel = () => { open('level', G.level ? G.level.key : S.max, G.level); if (E.won(g)) open('level', S.max); };
  async function go(a, b) {
    if (busy || over()) return; const me = ++job, A = els[a], B = els[b], at = (n, i) => place(n, i % W, (i / W) | 0); sel = -1; hint = null; note = ''; busy = true;
    if (!E.legal(g.c, a, b)) { if (E.near(a, b)) { at(A, b); at(B, a); sound([220], 0); await wait(170); if (me !== job) return; at(A, a); at(B, b); await wait(170); if (me !== job) return; note = 'no_swap'; } busy = false; labels(); return; }
    const steps = E.play(g, a, b); cur().m += ch(a) + ch(b);
    if (E.won(g)) { const s = stars(), k = cur().key; if (mode === 'daily') S.daily[k] = Math.max(S.daily[k] || 0, s); else { S.best[k] = Math.max(S.best[k] || 0, s); S.max = Math.max(S.max, k + 1); } } save();
    at(A, b); at(B, a); [els[a], els[b]] = [B, A]; see.left = g.left; labels(); await wait(170); if (me !== job) return;
    for (let q = 0; q < steps.length; q++) {
      const s = steps[q]; if (s.mix) { note = 'mixed'; lay(); labels(); await wait(500); if (me !== job) return; continue; }
      s.gone.forEach((i) => { const v = +els[i].dataset.v; if (v !== E.BOX) see.want[E.kind(v)]--; see.plates.delete(i); els[i].classList.add('go'); }); sound([[523, 587, 659, 784, 880, 1047][Math.min(5, q)]].concat(s.gone.length > 5 ? [1319] : []), 0.07); if (q > 0) { const c = el('div', { class: 'combo no-i18n', 'aria-hidden': 'true', text: '×' + (q + 1) }); bd.append(c); setTimeout(() => c.remove(), 700); }
      goals(); await wait(200); if (me !== job) return; s.gone.forEach((i) => { els[i].remove(); els[i] = null; }); s.made.forEach(([i, v]) => { els[i] = piece(v, i % W, (i / W) | 0); els[i].classList.add('born'); }); cells(); if (s.made.length) await wait(130); if (me !== job) return;
      let far = 0; const was = els.slice(), fresh = []; s.fall.forEach(([f, y, x]) => { if (f >= 0 && els[f * W + x] === was[f * W + x]) els[f * W + x] = null; const n = f >= 0 ? was[f * W + x] : piece(s.c[y * W + x], x, f); els[y * W + x] = n; far = Math.max(far, y - f); fresh.push([n, x, y, y - f]); }); void layer.offsetWidth; fresh.forEach(([n, x, y, d]) => { n.style.transitionDuration = 90 + 45 * d + 'ms'; place(n, x, y); }); await wait(110 + 45 * far); if (me !== job) return; fresh.forEach(([n]) => { n.style.transitionDuration = ''; });
    }
    /* what was moved on the page must now be the real tray; if not, it is drawn afresh (and the test hears of it) */
    if (els.some((n, i) => !n || +n.dataset.v !== g.c[i]) || layer.children.length !== E.N || see.want.join() !== g.want.join() || see.plates.size !== g.plates.size) { drift++; lay(); }
    busy = false; labels(); if (over()) { sound(E.won(g) ? [523, 659, 784, 1047] : [330, 262], 0.12); $(E.won(g) ? 'btn-next' : 'btn-more').focus({ preventScroll: true }); }
  }
  function tap(i) { if (busy || over()) return; note = ''; hint = null; if (sel === i) sel = -1; else if (sel >= 0 && E.near(sel, i)) return go(sel, i); else sel = i; labels(); }

  /* ---------- tap, slide and keys ---------- */
  let drag = null, quiet = 0;
  grid.addEventListener('pointerdown', (e) => { const c = e.target.closest('.cell'); if (c && !e.button && !drag) drag = { id: e.pointerId, i: +c.dataset.i, x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, side = Math.abs(dx) > Math.abs(dy); if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return; const i = drag.i, j = side ? i + Math.sign(dx) : i + W * Math.sign(dy); drag = null; quiet = Date.now(); if (j >= 0 && j < E.N && E.near(i, j)) go(i, j); });
  ['pointerup', 'pointercancel'].forEach((n) => window.addEventListener(n, () => { drag = null; }));
  grid.addEventListener('click', (e) => { const c = e.target.closest('.cell'); if (c && Date.now() - quiet > 350) tap(+c.dataset.i); });
  grid.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: W, ArrowUp: -W }[e.key], c = e.target.closest('.cell'); if (!d || !c) return; e.preventDefault(); const i = +c.dataset.i, j = i + d; if (j >= 0 && j < E.N && E.near(i, j)) grid.children[j].focus(); });

  /* ---------- buttons ---------- */
  $('btn-hint').onclick = () => { if (busy || over()) return; sel = -1; note = ''; hint = E.best(g); labels(); };
  $('btn-restart').onclick = $('btn-again').onclick = () => open(mode, cur().key); $('btn-next').onclick = () => { if (mode === 'daily') toLevel(); else open('level', cur().key + 1); };
  $('btn-more').onclick = () => { cur().x++; g.left += 5; save(); draw(); grid.children[0].focus({ preventScroll: true }); };
  $('btn-daily').onclick = () => { if (mode === 'daily') toLevel(); else open('daily', today(), G.daily); }; $('btn-sound').onclick = () => { S.snd = !S.snd; save(); labels(); };
  $('btn-levels').onclick = () => {
    const box = el('div', { class: 'lvgrid' }); let close = null; const now = mode === 'level' ? cur().key : 0;
    for (let n = 1; n <= Math.max(20, Math.ceil((S.max + 1) / 5) * 5); n++) { const c = el('button', { type: 'button', class: 'btn' + (n === now ? ' btn-primary' : ''), 'data-n': n }, String(n), el('small', { text: n > S.max ? '🔒' : S.best[n] ? starText(S.best[n]) : '·', 'aria-hidden': 'true' })); c.setAttribute('aria-label', t('level_n', { n }) + (n > S.max ? ', ' + t('locked') : S.best[n] ? ', ' + t('stars_n', { n: S.best[n] }) : '')); c.disabled = n > S.max; c.onclick = () => { close(); open('level', n); }; box.append(c); }
    close = EDU.modal(box, { title: t('levels') });
  };
  EDU.onLang(labels.bind(null)); const lv = old.level && Number.isInteger(old.level.key) && old.level.key >= 1 && old.level.key <= S.max ? old.level : { key: S.max, m: '' };
  open('level', lv.key, lv); if (E.won(g)) open('level', S.max); if (old.mode === 'daily' && old.daily && old.daily.key === today()) open('daily', today(), old.daily); else if (old.daily) { G.daily = old.daily; save(); }
  window.__gameTest = { g: () => g, p: () => p, busy: () => busy, over, cur, mode: () => mode, best: () => E.best(g), hint: () => hint, shown: () => els.map((n) => +n.dataset.v), drift: () => drift, stars };
})();
