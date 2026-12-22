/* Bangle Sort (apps/bangle-sort): colour sort puzzle. Rules, levels and solver are in engine.js.
   Progress stays on this device (EDU.store('bangle-sort')). */
(function () {
  'use strict';
  const E = window.BangleEngine, store = EDU.store('bangle-sort'), t = EDU.t, $ = (i) => document.getElementById(i), bd = $('board');
  EDU.init({ slug: 'bangle-sort', title: 'app_title', waKey: 'shell_wa_tool' });
  const COL = ['#d6186a', '#1f6fe0', '#e8a100', '#15935a', '#8a3ffc', '#e2571c', '#0f9aa8', '#7a4a2a', '#5b6573'], SIGN = ['●', '▲', '■', '★', '♥', '◆', '✚', '♣', '☾'];
  const S = Object.assign({ max: 1, best: {}, snd: true, signs: false }, store.get('progress', {}));
  let level = 1, st = [], hist = [], up = -1, hint = null, over = false;
  const save = () => { store.set('progress', S); store.set('game', { level, st, hist: hist.slice(-200) }); };

  function start(n, g) { level = n; st = g ? g.st : E.level(n); hist = g ? g.hist : []; up = -1; hint = null; $('msg').hidden = true; over = E.won(st); save(); draw(); }
  let ac = null;
  function clink(n, win) {
    if (!S.snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      for (let i = 0; i < n; i++) for (const [f, v] of [[2100, .1], [3300, .05]]) {
        const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + i * (win ? .11 : .06);
        o.type = 'triangle'; o.frequency.value = f * (win ? 1 + i * .12 : 1 - i * .03); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0005, at + .22); o.connect(g).connect(ac.destination); o.start(at); o.stop(at + .24);
      }
    } catch (e) { /* no sound on this device */ }
  }
  function tap(i) {
    if (over) return;
    hint = null; $('msg').hidden = true;
    if (up < 0) { if (st[i].length && !E.full(st[i])) { up = i; clink(1); } return draw(); }
    const n = up === i ? 0 : E.can(st, up, i);
    if (n) {
      hist.push(st); st = E.move(st, up, i); up = -1; clink(n);
      if (E.won(st)) { over = true; S.best[level] = Math.min(S.best[level] || 1e9, hist.length); S.max = Math.max(S.max, level + 1); clink(6, true); }
      save();
    } else up = up !== i && st[i].length && !E.full(st[i]) ? i : -1;
    draw();
    if (over) $('btn-next').focus({ preventScroll: true });
  }
  function draw() {
    const had = bd.contains(document.activeElement) ? +document.activeElement.dataset.i : -1;
    bd.classList.toggle('signs', S.signs); bd.setAttribute('aria-label', t('board_aria'));
    bd.replaceChildren(...st.map((s, i) => {
      const r = i === up ? E.run(s) : 0, b = EDU.el('button', { class: 'st' + (E.full(s) ? ' done' : '') + (hint && hint.includes(i) ? ' hint' : ''), 'data-i': i });
      b.setAttribute('aria-label', t('stand_n', { n: i + 1 }) + ': ' + (s.map((c) => SIGN[c]).join(' ') || '0')); b.setAttribute('aria-pressed', i === up);
      s.forEach((c, k) => { const e = EDU.el('span', { class: 'b no-i18n' + (k >= s.length - r ? ' up' : ''), text: S.signs ? SIGN[c] : '', 'aria-hidden': 'true' }); e.style.setProperty('--k', COL[c]); b.append(e); });
      b.onclick = () => tap(i); return b;
    }));
    if (had >= 0 && bd.children[had]) bd.children[had].focus({ preventScroll: true });
    labels();
  }
  function labels() {
    $('where').textContent = t('level_n', { n: level }); $('moves').textContent = t('moves_n', { n: hist.length }); $('best').textContent = S.best[level] ? t('best_n', { n: S.best[level] }) : '';
    $('btn-undo').disabled = !hist.length || over; $('btn-hint').disabled = over; $('btn-signs').setAttribute('aria-pressed', S.signs); $('btn-signs').classList.toggle('btn-accent', S.signs);
    $('btn-sound').textContent = (S.snd ? '🔊 ' : '🔇 ') + t(S.snd ? 'snd_on' : 'snd_off');
    $('done').hidden = !over; $('done-p').textContent = t('moves_n', { n: hist.length });
  }
  bd.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = +(document.activeElement.dataset.i || 0); if (k) { e.preventDefault(); bd.children[(i + k + st.length) % st.length].focus(); } });
  $('btn-undo').onclick = () => { if (hist.length && !over) { st = hist.pop(); up = -1; hint = null; $('msg').hidden = true; save(); draw(); } };
  $('btn-restart').onclick = $('btn-again').onclick = () => start(level);
  $('btn-next').onclick = () => start(level + 1);
  $('btn-hint').onclick = () => { const p = E.solve(st, 120000); up = -1; hint = p && p[0] || null; $('msg').textContent = t('stuck'); $('msg').hidden = !!hint; draw(); };
  $('btn-signs').onclick = () => { S.signs = !S.signs; save(); draw(); };
  $('btn-sound').onclick = () => { S.snd = !S.snd; save(); labels(); };
  $('btn-levels').onclick = () => {
    const grid = EDU.el('div', { class: 'lvgrid' }); let close = null;
    for (let n = 1; n <= Math.max(20, Math.ceil((S.max + 1) / 5) * 5); n++) {
      const b = EDU.el('button', { class: 'btn' + (n === level ? ' btn-primary' : ''), 'data-n': n });
      b.append(String(n), EDU.el('small', { text: n > S.max ? '🔒' : S.best[n] ? '✓ ' + S.best[n] : '·', 'aria-hidden': 'true' }));
      b.setAttribute('aria-label', t('level_n', { n }) + (n > S.max ? ', ' + t('locked') : '')); b.disabled = n > S.max; b.onclick = () => { close(); start(n); }; grid.append(b);
    }
    close = EDU.modal(grid, { title: t('levels') });
  };
  EDU.onLang(() => { labels(); draw(); if (!$('msg').hidden) $('msg').textContent = t('stuck'); });

  /* a saved game is used only when it holds the same bangles as its level */
  const g = store.get('game', null), bag = (s) => s.map((x) => x.slice()).reduce((a, b) => a.concat(b), []).sort().join('');
  const good = (s, n) => Array.isArray(s) && s.every((x) => Array.isArray(x) && x.length <= E.CAP) && bag(s) === bag(E.level(n)) && s.length === E.level(n).length;
  if (g && g.level >= 1 && g.level <= S.max && Array.isArray(g.hist) && good(g.st, g.level) && g.hist.every((h) => Array.isArray(h) && h.length === g.st.length) && !E.won(g.st)) start(g.level, g); else start(S.max);
  window.__gameTest = { state: () => ({ level, st, moves: hist.length, over, max: S.max }), load: (x) => { st = x; hist = []; over = false; up = -1; draw(); }, plan: () => E.solve(st) };
})();
