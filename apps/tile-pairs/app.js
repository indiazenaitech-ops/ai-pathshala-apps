/* Tile Pairs (apps/tile-pairs): take away tiles two by two. Shapes, rules and solver are in engine.js, pictures in data.js.
   Progress stays on this device (EDU.store('tile-pairs')). */
(function () {
  'use strict';
  const E = window.TileEngine, PICS = window.TILE_PICS, store = EDU.store('tile-pairs'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), bd = $('board');
  EDU.init({ slug: 'tile-pairs', title: 'app_title', waKey: 'shell_wa_tool' });
  const S = Object.assign({ max: 1, done: {}, daily: {}, snd: true }, store.get('progress', {})), CODES = EDU.LANGS.map((l) => l.code);
  const dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const make = (m, k) => m === 'daily' ? E.daily(Math.round(Date.parse(k + 'T00:00:00Z') / 864e5), PICS.length) : E.level(k, PICS.length);
  /* st[i] = picture on place i, -1 = taken away */
  let mode = 'level', key = 1, P, K, st = [], hist = [], sel = -1, hint = null, note = null, over = false, order = [];
  const here = () => st.map((v) => v >= 0), name = (i) => PICS[st[i]][1].split('|')[CODES.indexOf(EDU.lang)];
  const save = () => { store.set('progress', S); const a = store.get('games', {}); a[mode] = { key, st, hist: hist.slice(-80) }; a.mode = mode; store.set('games', a); };
  const quiet = () => { sel = -1; hint = null; note = null; };

  function open(m, k, fresh) {
    const z = make(m, k), old = store.get('games', {})[m]; mode = m; key = k; P = z.P; K = z.K;
    /* a saved game is used only when it fits this board and every picture is there an even number of times */
    const good = (x) => { if (!Array.isArray(x) || x.length !== P.length || !x.every((v) => Number.isInteger(v) && v >= -1 && v < PICS.length)) return false; const c = {}; x.forEach((v) => { if (v >= 0) c[v] = (c[v] || 0) + 1; }); return Object.values(c).every((n) => n % 2 === 0); };
    const use = !fresh && old && old.key === k && good(old.st);
    st = use ? old.st.slice() : z.on.slice(); hist = use && Array.isArray(old.hist) ? old.hist.filter(good) : [];
    over = !here().some(Boolean); order = P.map((_, i) => i).sort((a, b) => P[a][1] - P[b][1] || P[a][0] - P[b][0] || P[a][2] - P[b][2]);
    quiet(); look(); save(); draw();
  }
  /* no pair left: say so at once */
  const look = () => { if (!over && !E.pairs(K, here(), st).length) note = 'no_pair'; };

  function draw(focus) {
    const x0 = Math.min(...P.map((p) => p[0])), y0 = Math.min(...P.map((p) => p[1])), w = Math.max(...P.map((p) => p[0])) - x0 + 2, h = Math.max(...P.map((p) => p[1])) - y0 + 2, H = here();
    bd.hidden = over; bd.setAttribute('aria-label', t('board_aria')); bd.style.setProperty('--w', w); bd.style.aspectRatio = w + ' / ' + h * 1.2; bd.style.maxWidth = w * 40 + 'px';
    bd.replaceChildren(...order.filter((i) => H[i]).map((i) => {
      const [x, y, z] = P[i], f = E.isFree(K, H, i), b = el('button', { type: 'button', class: 'tl no-i18n' + (f ? '' : ' off') + (i === sel ? ' sel' : '') + (hint && hint.includes(i) ? ' hint' : ''), 'data-i': i }, el('span', { text: PICS[st[i]][0], 'aria-hidden': 'true' }));
      b.style.cssText = `left:calc(${(x - x0) / w * 100}% - ${z * 4}px);top:calc(${(y - y0) / h * 100}% - ${z * 5}px);width:calc(${200 / w}% - 2px);height:calc(${200 / h}% - 2px);z-index:${z * 1000 + y * 20 + x}`;
      b.tabIndex = f ? 0 : -1; b.setAttribute('aria-label', name(i) + ', ' + t(f ? 's_free' : 's_block')); if (f) b.setAttribute('aria-pressed', String(i === sel)); else b.setAttribute('aria-disabled', 'true');
      return b;
    }));
    labels(); if (focus && !over) { const b = bd.querySelector(`[data-i="${focus}"]`) || bd.querySelector('.tl:not(.off)'); if (b) b.focus({ preventScroll: true }); }
  }
  function streak() { let n = 0; const d = new Date(); if (!S.daily[dayKey(d)]) d.setDate(d.getDate() - 1); while (S.daily[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
  function labels() {
    const H = here(), s = streak(); $('where').textContent = mode === 'daily' ? t('daily') : t('level_n', { n: key });
    $('left').textContent = over ? '' : t('left_n', { n: H.filter(Boolean).length }); $('pairs').textContent = over ? (mode === 'daily' && s ? t('streak_n', { n: s }) : '') : t('pairs_n', { n: E.pairs(K, H, st).length });
    $('btn-undo').disabled = !hist.length || over; $('btn-hint').disabled = $('btn-mix').disabled = over;
    $('btn-daily').textContent = t(mode === 'daily' ? 'back_levels' : 'daily'); $('btn-sound').textContent = (S.snd ? '🔊 ' : '🔇 ') + t(S.snd ? 'snd_on' : 'snd_off');
    $('msg').hidden = !note || over; $('msg').textContent = note ? t(note) : '';
    $('done').hidden = !over; $('done-p').hidden = mode !== 'daily'; $('done-p').textContent = mode === 'daily' ? t('tomorrow') : ''; $('btn-next').textContent = t(mode === 'daily' ? 'back_levels' : 'next_level');
  }

  let ac = null;
  function sound(list, len) {
    if (!S.snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      list.forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), s = ac.currentTime + i * .09; o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.09, s); v.gain.exponentialRampToValueAtTime(.0005, s + len); o.connect(v).connect(ac.destination); o.start(s); o.stop(s + len + .02); });
    } catch (e) { /* no sound on this device */ }
  }
  function tap(i, keys) {
    if (over) return; const H = here(), f = keys && String(i);
    if (!E.isFree(K, H, i)) { note = 'blocked'; labels(); const b = bd.querySelector(`[data-i="${i}"]`); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; }
    const a = sel; quiet();
    if (a >= 0 && a !== i && st[a] === st[i]) {
      hist.push(st.slice()); st[a] = st[i] = -1; over = !here().some(Boolean);
      if (over) { if (mode === 'daily') S.daily[key] = 1; else { S.done[key] = 1; S.max = Math.max(S.max, key + 1); } sound([523, 659, 784, 1047], .3); } else sound([520, 780], .12);
      look(); save();
    } else { if (a !== i) sel = i; sound([420], .06); look(); }
    draw(f); if (over) $('btn-next').focus({ preventScroll: true });
  }
  bd.addEventListener('click', (e) => { const b = e.target.closest('.tl'); if (b) tap(+b.dataset.i, e.detail === 0); });

  $('btn-hint').onclick = () => {
    const H = here(); quiet(); if (!E.pairs(K, H, st).length) { look(); return draw(); }
    const way = E.solve(K, H, st, 300);
    if (way) hint = way[0]; else if (E.open(K, H, st, 30000) === false) note = 'stuck'; else { const more = E.solve(K, H, st, 3000); if (more) hint = more[0]; else note = 'stuck'; }
    draw();
  };
  $('btn-mix').onclick = () => {
    const H = here(), c = {}; quiet(); st.forEach((v) => { if (v >= 0) c[v] = (c[v] || 0) + 1; });
    const list = Object.keys(c).flatMap((k) => Array(c[k] / 2).fill(+k)), on = E.deal(K, H, list, E.rng(Date.now() | 0));
    if (on) { hist.push(st.slice()); st = on; note = 'mixed'; save(); } else note = 'cannot';
    draw();
  };
  $('btn-undo').onclick = () => { if (hist.length && !over) { st = hist.pop(); quiet(); look(); save(); draw(); } };
  $('btn-restart').onclick = $('btn-again').onclick = () => open(mode, key, true);
  const back = () => { const o = store.get('games', {}).level; return o && o.key >= 1 && o.key <= S.max ? o.key : S.max; };
  $('btn-next').onclick = () => { if (mode === 'daily') open('level', back()); else open('level', key + 1); bd.scrollIntoView({ block: 'nearest' }); };
  $('btn-daily').onclick = () => mode === 'daily' ? open('level', back()) : open('daily', dayKey(new Date()));
  $('btn-sound').onclick = () => { S.snd = !S.snd; save(); labels(); };
  $('btn-levels').onclick = () => {
    const grid = el('div', { class: 'lvgrid' }); let close = null;
    for (let n = 1; n <= Math.max(20, Math.ceil((S.max + 1) / 5) * 5); n++) {
      const b = el('button', { class: 'btn' + (mode === 'level' && n === key ? ' btn-primary' : ''), 'data-n': n });
      b.append(String(n), el('small', { text: n > S.max ? '🔒' : S.done[n] ? '✓' : '·', 'aria-hidden': 'true' }));
      b.setAttribute('aria-label', t('level_n', { n }) + (n > S.max ? ', ' + t('locked') : '')); b.disabled = n > S.max; b.onclick = () => { close(); open('level', n, !!S.done[n]); }; grid.append(b);
    }
    close = EDU.modal(grid, { title: t('levels') });
  };
  EDU.onLang(() => draw());

  const old = store.get('games', {}), today = dayKey(new Date());
  if (old.mode === 'daily' && old.daily && old.daily.key === today) open('daily', today); else open('level', back());
  if (over && mode === 'level') open('level', S.max);
  window.__gameTest = { state: () => ({ mode, key, st: st.slice(), left: here().filter(Boolean).length, over, max: S.max, hist: hist.length, sel, note, hint }), plan: () => E.solve(K, here(), st), pairs: () => E.pairs(K, here(), st), blocked: () => order.find((i) => st[i] >= 0 && !E.isFree(K, here(), i)) };
})();
