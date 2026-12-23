/* Kirana Shelves (apps/kirana-shelves): the page. Rules, levels and the solver are in engine.js, the goods in data.js.
   A game is kept as its board number and the moves made (four characters each: shelf, place, shelf, place), on this device only. */
(function () {
  'use strict';
  const E = window.ShelfEngine, store = EDU.store('kirana-shelves'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), bd = $('board'), CODES = EDU.LANGS.map((l) => l.code), GOODS = window.GOODS.map(([icon, n]) => ({ icon, n: n.split('|') }));
  EDU.init({ slug: 'kirana-shelves', title: 'app_title', waKey: 'shell_wa_tool' });
  const S = Object.assign({ max: 1, best: {}, daily: {}, snd: true }, store.get('progress', {})), old = store.get('game', {}) || {}, name = (x) => GOODS[x - 1].n[CODES.indexOf(EDU.lang)], calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), today = () => dayKey(new Date()), read = (s) => { const [a, i, b, j] = [...s].map((c) => parseInt(c, 36)); return { a, i, b, j }; }, code = (m) => [m.a, m.i, m.b, m.j].map((n) => n.toString(36)).join('');
  let mode = 'level', G = { level: null, daily: null }, start = null, b = null, over = false, sel = null, plan = null, hint = null, note = '';
  const g = () => G[mode], save = () => { store.set('progress', S); store.set('game', { mode, level: G.level, daily: G.daily }); };

  /* ---------- sound ---------- */
  let ac = null;
  function sound(list, gap) {
    if (!S.snd) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); list.forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), at = ac.currentTime + i * gap; o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.12, at); v.gain.exponentialRampToValueAtTime(.0005, at + .2); o.connect(v).connect(ac.destination); o.start(at); o.stop(at + .22); }); } catch (e) { /* no sound on this device */ }
  }

  /* ---------- the game ---------- */
  const make = (md, k) => md === 'daily' ? E.daily(Math.round(Date.parse(k + 'T00:00:00Z') / 864e5)) : E.level(k);
  /* plays the kept moves again; what does not fit is dropped */
  function replay() { b = E.copy(start); const l = g().m; for (let k = 0; k < l.length; k++) if (E.move(b, read(l[k])) < 0) { l.length = k; break; } over = E.won(b); }
  function open(md, key, kept) { mode = md; start = make(md, key); G[md] = kept && kept.key === key && Array.isArray(kept.m) ? { key, m: kept.m.filter((x) => /^[0-9a-c][0-2][0-9a-c][0-2]$/.test(x)).slice(0, 2000) } : { key, m: [] }; sel = plan = hint = null; note = ''; replay(); save(); draw(); }
  const toLevel = () => { open('level', G.level ? G.level.key : S.max, G.level); if (over) open('level', S.max); };
  function go(m) {
    if (over || !E.can(b, m)) return false; const kind = E.front(b[m.a])[m.i], follow = plan && plan[0] && plan[0].a === m.a && plan[0].b === m.b && E.front(b[plan[0].a])[plan[0].i] === kind && E.front(b[m.b]).filter((x) => !x).length === 1;
    const sold = E.move(b, m); g().m.push(code(m)); sel = hint = null; note = ''; plan = follow ? plan.slice(1) : null; over = E.won(b);
    if (over) { if (mode === 'daily') S.daily[g().key] = 1; else { const k = g().key; S.best[k] = Math.min(S.best[k] || 1e9, g().m.length); S.max = Math.max(S.max, k + 1); } sound([523, 659, 784, 1047], .12); } else if (sold) sound([880, 1319], .09); else sound([330], 0);
    if (!over && !E.moves(b).length) note = 'stuck'; save(); draw();
    if (sold > 0 && !calm()) { const s = bd.children[m.b], pop = el('div', { class: 'pop', 'aria-hidden': 'true', text: GOODS[kind - 1].icon.repeat(3) }); if (s) { s.append(pop); setTimeout(() => pop.remove(), 650); } }
    if (over) $('btn-next').focus({ preventScroll: true }); return true;
  }
  const free = (k, j) => { const f = E.front(b[k]); return j >= 0 && !f[j] ? j : f.indexOf(0); };
  /* a tap on place j of shelf k (j = -1: somewhere else on the shelf) */
  function tap(k, j) {
    if (over) return; const f = E.front(b[k]), x = j >= 0 ? f[j] : 0; hint = null; note = '';
    if (sel && sel.a !== k) { const kind = E.front(b[sel.a])[sel.i], to = free(k, j); if (!x || x === kind) { if (to >= 0) return go({ a: sel.a, i: sel.i, b: k, j: to }); if (!x) { note = 'no_room'; return draw(); } } }
    sel = x && !(sel && sel.a === k && sel.i === j) ? { a: k, i: j } : null; draw();
  }

  /* ---------- drawing ---------- */
  function draw() {
    const at = bd.contains(document.activeElement) ? [document.activeElement.dataset.k, document.activeElement.dataset.j] : null;
    bd.setAttribute('aria-label', t('board_aria')); bd.dataset.n = b.length;
    bd.replaceChildren(...b.map((s, k) => {
      const f = E.front(s), back = s.length > 1 ? s[s.length - 2] : null, d = el('div', { class: 'sh' + (hint && hint.b === k ? ' to' : '') + (sel && sel.a !== k && f.includes(0) ? ' can' : ''), role: 'group', 'data-k': k, 'aria-label': t('shelf_n', { n: k + 1 }) + (s.length > 1 ? ', ' + t('behind_n', { n: s.length - 1 }) : '') });
      if (back) d.append(el('div', { class: 'back', 'aria-hidden': 'true' }, ...back.map((x) => el('span', { text: x ? GOODS[x - 1].icon : '' }))), el('small', { class: 'more', 'aria-hidden': 'true', text: '+' + (s.length - 1) }));
      d.append(el('div', { class: 'front' }, ...f.map((x, j) => { const on = sel && sel.a === k && sel.i === j, c = el('button', { type: 'button', class: 'it' + (x ? '' : ' none') + (on ? ' on' : '') + (hint && hint.a === k && hint.i === j ? ' hint' : ''), 'data-k': k, 'data-j': j, 'aria-label': x ? name(x) : t('empty') }, el('span', { 'aria-hidden': 'true', text: x ? GOODS[x - 1].icon : '' })); if (x) c.setAttribute('aria-pressed', String(!!on)); return c; }))); return d;
    }));
    if (at) { const c = bd.querySelector('.it[data-k="' + at[0] + '"][data-j="' + at[1] + '"]'); if (c) c.focus({ preventScroll: true }); }
    labels();
  }
  function streak() { let n = 0; const d = new Date(); if (!S.daily[dayKey(d)]) d.setDate(d.getDate() - 1); while (S.daily[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
  function labels() {
    const G1 = g(), day = mode === 'daily', s = streak(); $('where').textContent = day ? t('daily') : t('level_n', { n: G1.key }); $('moves').textContent = t('moves_n', { n: G1.m.length }); $('best').textContent = day ? (s ? t('streak_n', { n: s }) : '') : S.best[G1.key] ? t('best_n', { n: S.best[G1.key] }) : '';
    $('btn-undo').disabled = !G1.m.length || over; $('btn-hint').disabled = over; $('btn-daily').textContent = t(day ? 'back_levels' : 'daily'); $('btn-sound').textContent = (S.snd ? '🔊 ' : '🔇 ') + t(S.snd ? 'snd_on' : 'snd_off');
    $('msg').hidden = !note; $('msg').textContent = note ? t(note) : ''; bd.hidden = over; $('done').hidden = !over; $('done-p').textContent = t('moves_n', { n: G1.m.length }) + (day ? ' · ' + t('tomorrow') : ''); $('btn-next').textContent = t(day ? 'back_levels' : 'next_level');
  }

  /* ---------- tap, drag and keys ---------- */
  let drag = null, quiet = 0;
  bd.addEventListener('pointerdown', (e) => { const c = e.target.closest('.it:not(.none)'); if (!c || over || e.button > 0 || drag) return; drag = { id: e.pointerId, k: +c.dataset.k, i: +c.dataset.j, x: e.clientX, y: e.clientY, c, ghost: null }; });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.ghost) { if (Math.hypot(dx, dy) < 8) return; const r = drag.c.getBoundingClientRect(); drag.ghost = el('div', { class: 'ghost', 'aria-hidden': 'true', text: drag.c.textContent }); Object.assign(drag.ghost.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', fontSize: getComputedStyle(drag.c).fontSize }); document.body.append(drag.ghost); drag.c.classList.add('gone'); }
    drag.ghost.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.15)'; const s = shelfAt(e.clientX, e.clientY); bd.querySelectorAll('.over').forEach((x) => x.classList.remove('over')); if (s && +s.dataset.k !== drag.k && free(+s.dataset.k, -1) >= 0) s.classList.add('over');
  });
  const shelfAt = (x, y) => { const h = document.elementFromPoint(x, y); return h && h.closest('.sh'); };
  function drop(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.ghost) return; d.ghost.remove(); quiet = Date.now(); const s = cancel ? null : shelfAt(e.clientX, e.clientY), h = document.elementFromPoint(e.clientX, e.clientY), c = h && h.closest('.it'); let ok = false; sel = hint = null; note = '';
    if (s && +s.dataset.k !== d.k) { const k = +s.dataset.k, j = free(k, c ? +c.dataset.j : -1); if (j >= 0) ok = go({ a: d.k, i: d.i, b: k, j }); else note = 'no_room'; } if (!ok) draw();
  }
  window.addEventListener('pointerup', (e) => drop(e)); window.addEventListener('pointercancel', (e) => drop(e, true));
  bd.addEventListener('click', (e) => { if (Date.now() - quiet < 350) return; const s = e.target.closest('.sh'), c = e.target.closest('.it'); if (s) tap(+s.dataset.k, c ? +c.dataset.j : -1); });
  bd.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowDown: 3, ArrowLeft: -1, ArrowUp: -3 }[e.key]; if (!k) return; e.preventDefault(); const l = [...bd.querySelectorAll('.it')], i = l.indexOf(document.activeElement); l[(i + k + l.length) % l.length].focus(); });

  /* ---------- buttons ---------- */
  $('btn-undo').onclick = () => { if (over || !g().m.length) return; g().m.pop(); sel = plan = hint = null; note = ''; replay(); save(); draw(); };
  $('btn-restart').onclick = $('btn-again').onclick = () => open(mode, g().key);
  $('btn-next').onclick = () => { if (mode === 'daily') toLevel(); else open('level', g().key + 1); };
  $('btn-daily').onclick = () => { if (mode === 'daily') toLevel(); else open('daily', today(), G.daily); };
  $('btn-sound').onclick = () => { S.snd = !S.snd; save(); labels(); };
  $('btn-hint').onclick = () => { sel = null; note = ''; if (!plan || !plan.length) plan = E.solve(b, 2500); if (plan === false) { note = 'stuck'; hint = null; } else if (!plan) { hint = E.moves(b)[0] || null; note = hint ? 'unsure' : 'stuck'; } else hint = plan[0]; draw(); };
  $('btn-levels').onclick = () => {
    const grid = el('div', { class: 'lvgrid' }); let close = null; const now = mode === 'level' ? g().key : 0;
    for (let n = 1; n <= Math.max(20, Math.ceil((S.max + 1) / 5) * 5); n++) { const c = el('button', { type: 'button', class: 'btn' + (n === now ? ' btn-primary' : ''), 'data-n': n }, String(n), el('small', { text: n > S.max ? '🔒' : S.best[n] ? '✓ ' + S.best[n] : '·', 'aria-hidden': 'true' })); c.setAttribute('aria-label', t('level_n', { n }) + (n > S.max ? ', ' + t('locked') : '')); c.disabled = n > S.max; c.onclick = () => { close(); open('level', n); }; grid.append(c); }
    close = EDU.modal(grid, { title: t('levels') });
  };
  EDU.onLang(draw);
  const lv = old.level && Number.isInteger(old.level.key) && old.level.key >= 1 && old.level.key <= S.max ? old.level : { key: S.max, m: [] };
  open('level', lv.key, lv); if (over) open('level', S.max); if (old.mode === 'daily' && old.daily && old.daily.key === today()) { open('daily', today(), old.daily); } else if (old.daily) { G.daily = old.daily; save(); }
  window.__gameTest = { b: () => b, over: () => over, g, mode: () => mode, way: () => E.solve(b, 6000), hint: () => hint };
})();
