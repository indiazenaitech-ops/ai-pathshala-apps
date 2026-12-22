/* Solitaire (apps/solitaire): the page. Rules, solver and deals are in engine.js.
   A game is kept as its deal number and the list of moves. Everything stays on this device (EDU.store('solitaire')). */
(function () {
  'use strict';
  const E = window.SolitaireEngine, store = EDU.store('solitaire'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), felt = $('felt');
  EDU.init({ slug: 'solitaire', title: 'app_title', waKey: 'shell_wa_tool' });
  const S = Object.assign({ snd: true, won: 0, best: 0, daily: {} }, store.get('progress', {})), SIGN = ['♠', '♥', '♣', '♦'], VAL = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), dayNo = (k) => Math.round(Date.parse(k + 'T00:00:00Z') / 864e5);
  let mode = 'free', G = null, g = null, plan = [], hint = null, note = '', busy = 0; /* G = { key, seed, n, m: moves, won } */
  const name = (c) => t('suit' + E.suit(c)) + ' ' + VAL[E.val(c)], pack = (m) => m.k ? 'd' : m.from + '.' + (m.i || 0) + '.' + m.to, unpack = (s) => { if (s === 'd') return { k: 'draw' }; const [from, i, to] = String(s).split('.'); return { from, i: +i, to }; };
  const save = () => { store.set('progress', S); const a = store.get('games', {}); a[mode] = G; a.mode = mode; store.set('games', a); };
  /* plays a saved game again from the deal; null when it does not fit the rules */
  function replay(x) { try { const h = E.deal(x.seed, x.n); for (const s of x.m) { const m = unpack(s); if (!/^(w|[ft]\d)$/.test(m.from || 'w') || !E.legal(h, m)) return null; E.play(h, m); } return h; } catch (e) { return null; } }

  function start(m, x) { clearInterval(busy); busy = 0; mode = m; G = x; g = replay(x); plan = []; hint = null; note = ''; save(); draw(); }
  const fresh = (n) => start('free', { key: 'free', seed: E.find(Math.floor(Math.random() * 4e9), n), n, m: [], won: 0 });
  function openDaily() { const k = dayKey(new Date()), old = store.get('games', {}).daily; if (old && old.key === k && replay(old)) return start('daily', old); start('daily', { key: k, seed: E.daily(dayNo(k)), n: 1, m: [], won: 0 }); }
  function openFree() { const old = store.get('games', {}).free; if (old && Array.isArray(old.m) && replay(old)) start('free', old); else fresh(1); }

  let ac = null;
  function sound(list, len) {
    if (!S.snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      list.forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), s = ac.currentTime + i * .09; o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.07, s); v.gain.exponentialRampToValueAtTime(.0005, s + len); o.connect(v).connect(ac.destination); o.start(s); o.stop(s + len + .02); });
    } catch (e) { /* no sound on this device */ }
  }
  function go(m) {
    if (!E.legal(g, m) || G.won) return false; E.play(g, m); G.m.push(pack(m)); plan = plan.length && pack(plan[0]) === pack(m) ? plan.slice(1) : []; hint = null; note = '';
    if (E.won(g)) { G.won = 1; S.won++; S.best = S.best ? Math.min(S.best, G.m.length) : G.m.length; if (mode === 'daily') S.daily[G.key] = 1; clearInterval(busy); busy = 0; sound([523, 659, 784, 1047], .3); }
    else { sound(m.k ? [300] : m.to === 'f' ? [620, 830] : [420], .07); if (!m.k && !busy && !E.steps(g).length) note = 'lost'; }
    save(); draw(); return true;
  }

  /* ---------- the table: 52 cards that stay in the page and only change place ---------- */
  const spot = (cls, x, id) => { const e = el(id ? 'button' : 'div', { class: 'spot ' + cls, id }); if (id) e.type = 'button'; e.style.setProperty('--x', x); e.style.setProperty('--y', 0); felt.append(e); return e; };
  const stock = spot('stock', 0, 'stock'); [0, 1, 2, 3].forEach((s) => { spot('home', 3 + s).textContent = SIGN[s]; }); [0, 1, 2, 3, 4, 5, 6].forEach((p) => { spot('pile', p).style.setProperty('--y', 1.14); });
  const cards = Array.from({ length: 52 }, (_, c) => {
    const e = el('button', { type: 'button', class: 'sc no-i18n' + (E.red(c) ? ' red' : ''), 'data-c': c }, el('span', { class: 'v', text: VAL[E.val(c)] }), el('span', { class: 's', text: SIGN[E.suit(c)] }), el('span', { class: 'mid', text: SIGN[E.suit(c)] })); felt.append(e); return e;
  });
  const DOWN = .17, UP = .4, TOP = 1.14, at = {}; /* at[card] = { from, i } while it can be taken */
  function put(c, x, y, z, face, from, i) {
    const e = cards[c]; e.style.setProperty('--x', x); e.style.setProperty('--y', y); e.style.zIndex = z; e.classList.toggle('back', !face); const on = face && from && !G.won; at[c] = on ? { from, i } : null;
    e.tabIndex = on ? 0 : -1; e.classList.toggle('on', !!on); e.setAttribute('aria-label', face ? name(c) : ''); if (face) e.removeAttribute('aria-hidden'); else e.setAttribute('aria-hidden', 'true'); e.classList.remove('hint');
  }
  function draw() {
    let low = 2.6; g.s.forEach((c, i) => put(c, 0, 0, i + 1, false)); const w = g.w.length, fan = Math.min(g.n, 3);
    g.w.forEach((c, i) => { const k = Math.max(0, i - Math.max(0, w - fan)); put(c, 1 + k * .42, 0, i + 1, true, i === w - 1 ? 'w' : null, 0); });
    g.f.forEach((n, s) => { for (let v = 0; v < 13; v++) if (v < n) put(s * 13 + v, 3 + s, 0, v + 1, true, v === n - 1 ? 'f' + s : null, 0); });
    g.t.forEach((p, x) => { let y = TOP; p.d.forEach((c, i) => { put(c, x, y, i + 1, false); y += DOWN; }); p.u.forEach((c, i) => { put(c, x, y, p.d.length + i + 1, true, 't' + x, i); y += UP; }); if (p.u.length) low = Math.max(low, y - UP + 1); });
    felt.style.setProperty('--rows', Math.max(low, 3.4)); stock.classList.toggle('empty', !g.s.length); stock.textContent = g.s.length ? '' : w ? '↻' : ''; stock.disabled = !g.s.length && !w; stock.setAttribute('aria-label', t('stock_n', { n: g.s.length })); stock.classList.toggle('hint', !!(hint && hint.k));
    if (hint && !hint.k) { const l = E.cardsOf(g, hint); l.forEach((c) => cards[c].classList.add('hint')); if (hint.to === 'f') { const n = g.f[E.suit(l[0])]; if (n) cards[E.suit(l[0]) * 13 + n - 1].classList.add('hint'); } else { const u = g.t[+hint.to[1]].u; if (u.length) cards[u[u.length - 1]].classList.add('hint'); } }
    labels();
  }
  function streak() { let n = 0; const d = new Date(); if (!S.daily[dayKey(d)]) d.setDate(d.getDate() - 1); while (S.daily[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
  function labels() {
    const s = streak(); $('where').textContent = t(mode === 'daily' ? 'daily' : G.n === 3 ? 'turn3' : 'turn1'); $('moves').textContent = t('moves_n', { n: G.m.length }); $('wins').textContent = mode === 'daily' ? (s ? t('streak_n', { n: s }) : '') : S.won ? t('wins_n', { n: S.won }) : '';
    felt.setAttribute('aria-label', t('board_aria')); $('btn-undo').disabled = !G.m.length || !!G.won || !!busy; $('btn-hint').disabled = !!G.won || !!busy; $('btn-end').hidden = !E.clear(g) || !!busy; $('btn-daily').textContent = t(mode === 'daily' ? 'back_free' : 'daily');
    $('btn-sound').textContent = (S.snd ? '🔊 ' : '🔇 ') + t(S.snd ? 'snd_on' : 'snd_off'); $('msg').hidden = !note; $('msg').textContent = note ? t(note) : ''; $('done').hidden = !G.won; $('done-p').textContent = t('moves_n', { n: G.m.length }) + (S.best ? ' · ' + t('best_n', { n: S.best }) : '') + (mode === 'daily' ? ' · ' + t('tomorrow') : '');
  }

  /* ---------- tap: the card finds its own place; drag: you choose ---------- */
  function tap(c) {
    const a = at[c]; if (!a || busy) return; const m = E.best(g, a.from, a.i); if (m) { go(m); cards[c].focus({ preventScroll: true }); if (G.won) $('btn-again').focus({ preventScroll: true }); return; }
    note = 'no_place'; hint = null; draw(); const e = cards[c]; e.classList.remove('no'); void e.offsetWidth; e.classList.add('no');
  }
  let D = null, done = false;
  felt.addEventListener('pointerdown', (e) => { done = false; const b = e.target.closest('.sc'); if (!b || e.button || D || busy || !at[+b.dataset.c]) return; const c = +b.dataset.c, a = at[c]; D = { c, a, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, l: E.cardsOf(g, { from: a.from, i: a.i }) }; try { felt.setPointerCapture(e.pointerId); } catch (x) { /* the pointer is gone */ } });
  felt.addEventListener('pointermove', (e) => { if (!D || e.pointerId !== D.id) return; const x = e.clientX - D.x, y = e.clientY - D.y; if (!D.moved && Math.hypot(x, y) < 7) return; D.moved = true; D.l.forEach((c, i) => { const s = cards[c]; s.classList.add('drag'); s.style.setProperty('--dx', x + 'px'); s.style.setProperty('--dy', y + 'px'); s.style.zIndex = 200 + i; }); });
  const letGo = () => { const d = D; D = null; if (d) d.l.forEach((c) => { cards[c].classList.remove('drag'); cards[c].style.removeProperty('--dx'); cards[c].style.removeProperty('--dy'); }); return d; };
  felt.addEventListener('pointerup', (e) => {
    if (!D || e.pointerId !== D.id) return; const r = cards[D.c].getBoundingClientRect(), f = felt.getBoundingClientRect(), d = letGo(); done = true; if (!d.moved) return tap(d.c);
    const w = f.width / 7, mid = r.left + r.width / 2 - f.left, high = r.top + r.height / 2 - f.top < r.height * 1.1, col = Math.max(0, Math.min(6, Math.floor(mid / w))), near = [col, mid / w - col > .5 ? col + 1 : col - 1].filter((q) => q >= 0 && q < 7);
    const m = (high && mid > w * 2.6 ? ['f'] : near.map((q) => 't' + q)).map((to) => ({ from: d.a.from, i: d.a.i, to })).find((x) => E.legal(g, x)); if (!m || !go(m)) draw(); if (G.won) $('btn-again').focus({ preventScroll: true });
  });
  felt.addEventListener('pointercancel', () => { if (letGo()) draw(); });
  /* the keyboard and screen readers send only a click */
  felt.addEventListener('click', (e) => { const b = e.target.closest('.sc'); if (b && !done) tap(+b.dataset.c); done = false; });
  stock.onclick = () => { if (!busy) go({ k: 'draw' }); };

  /* ---------- help ---------- */
  function way() { if (plan.length) return plan; for (let k = 0; k < 4; k++) { const r = E.solve(E.copy(g), k ? 6000 : 12000, k ? E.rng(k * 77) : null); if (r === false) return false; if (r) return (plan = r); } return null; }
  $('btn-hint').onclick = () => { const r = way(); note = ''; hint = r ? r[0] : r === false ? null : E.useful(g); if (r === false) note = 'lost'; else if (!r) note = 'unsure'; draw(); };
  $('btn-end').onclick = () => { const r = way(); if (!r) { note = r === false ? 'lost' : 'unsure'; return draw(); } const l = r.slice(); busy = setInterval(() => { if (!l.length || !go(l.shift())) { clearInterval(busy); busy = 0; draw(); } }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 15 : 90); draw(); };
  $('btn-undo').onclick = () => { if (!G.m.length || G.won || busy) return; G.m.pop(); g = replay(G); plan = []; hint = null; note = ''; save(); draw(); };
  $('btn-restart').onclick = () => { const x = Object.assign({}, G, { m: [], won: 0 }); start(mode, x); };
  const choose = () => { let shut; const b = (n) => { const e = el('button', { type: 'button', class: 'btn' + (n === 1 ? ' btn-primary' : ''), id: 'new-' + n, text: t(n === 1 ? 'turn1' : 'turn3') }); e.onclick = () => { shut(); fresh(n); }; return e; }; shut = EDU.modal(el('div', {}, el('p', { text: t('new_p') }), el('div', { class: 'row' }, b(1), b(3))), { title: t('new_h') }); };
  $('btn-new').onclick = choose; $('btn-again').onclick = () => mode === 'daily' ? openFree() : fresh(G.n); $('btn-daily').onclick = () => mode === 'daily' ? openFree() : openDaily();
  $('btn-sound').onclick = () => { S.snd = !S.snd; save(); labels(); };

  if (store.get('games', {}).mode === 'daily' && (store.get('games', {}).daily || {}).key === dayKey(new Date())) openDaily(); else openFree();
  EDU.onLang(() => draw());
  window.__gameTest = { g: () => g, G: () => G, mode: () => mode, start, way, hint: () => hint, note: () => note };
})();
