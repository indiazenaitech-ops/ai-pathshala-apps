/* Hidden Picture (apps/picture-logic): nonogram puzzles. Pictures are in data.js, the rules and the solver in engine.js.
   Progress stays on this device (EDU.store('picture-logic')). */
(function () {
  'use strict';
  const E = window.PictureEngine, P = window.PICTURES, store = EDU.store('picture-logic'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), bd = $('board');
  EDU.init({ slug: 'picture-logic', title: 'app_title', waKey: 'shell_wa_tool' });
  const S = Object.assign({ max: 1, done: {}, daily: {}, snd: true }, store.get('progress', {})), CODES = EDU.LANGS.map((l) => l.code);
  const dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const picture = (m, k) => m === 'daily' ? E.pattern(100000 + Math.round(Date.parse(k + 'T00:00:00Z') / 864e5)) : k <= P.length ? P[k - 1][2].split('/').map((r) => [...r].map((c) => c === '#' ? 1 : 0)) : E.pattern(k);
  let mode = 'level', key = 1, pic, cl, g, hist = [], tool = E.FILL, over = false, marks = {}, line = null, note = null, at = [0, 0], cells = [], heads = [];
  const save = () => { store.set('progress', S); const a = store.get('games', {}); a[mode] = { key, g, hist: hist.slice(-300) }; a.mode = mode; store.set('games', a); };
  const copy = (x) => x.map((r) => r.slice());

  function open(m, k, fresh) {
    mode = m; key = k; pic = picture(m, k); cl = E.clues(pic); const old = store.get('games', {})[m], n = pic.length;
    const good = (x) => Array.isArray(x) && x.length === n && x.every((r) => Array.isArray(r) && r.length === n && r.every((c) => c === 0 || c === 1 || c === 2));
    const use = !fresh && old && old.key === k && good(old.g);
    g = use ? copy(old.g) : Array.from({ length: n }, () => Array(n).fill(0)); hist = use && Array.isArray(old.hist) ? old.hist.filter(good) : [];
    over = E.won(g, cl); at = [0, 0]; quiet(); build(); save(); draw();
  }
  const quiet = () => { marks = {}; line = null; note = null; };

  /* ---------- the board ---------- */
  function build() {
    const n = pic.length, most = Math.max(...cl.rows.map((r) => r.length)); bd.style.setProperty('--n', n); bd.style.setProperty('--cw', 14 + most * 14 + 'px'); bd.classList.toggle('small', n < 8);
    const head = (r, kind) => el('div', { class: 'cl no-i18n ' + kind }, ...r.map((v) => el('span', { text: String(v) })));
    heads = [cl.rows.map((r) => head(r, 'r')), cl.cols.map((r) => head(r, 'c'))];
    cells = pic.map((r, y) => r.map((_, x) => el('button', { type: 'button', class: 'x', 'data-y': y, 'data-x': x })));
    bd.replaceChildren(el('div'), ...heads[1], ...cells.flatMap((r, y) => [heads[0][y], ...r]));
  }
  const fits = (l, r) => JSON.stringify(E.runs(l.map((c) => c === E.FILL ? 1 : 0))) === JSON.stringify(r);
  function draw() {
    const n = pic.length; bd.classList.toggle('over', over); bd.setAttribute('aria-label', t('board_aria'));
    cells.forEach((r, y) => r.forEach((b, x) => {
      const c = g[y][x], m = marks[y + ',' + x];
      b.className = 'x' + (c === E.FILL ? ' f' : '') + (x % 5 === 0 ? ' l5' : '') + (y % 5 === 0 ? ' t5' : '') + (x === n - 1 ? ' e' : '') + (y === n - 1 ? ' b' : '') + (m ? ' ' + m : '');
      b.textContent = c === E.EMPTY && !over ? '✕' : ''; b.tabIndex = y === at[0] && x === at[1] ? 0 : -1;
      b.setAttribute('aria-label', t('row_n', { n: y + 1 }) + ', ' + t('col_n', { n: x + 1 }) + ': ' + t(c === E.FILL ? 's_fill' : c === E.EMPTY ? 's_cross' : 's_none'));
    }));
    heads[0].forEach((h, y) => { h.className = 'cl r no-i18n' + (fits(g[y], cl.rows[y]) ? ' ok' : '') + (line && line[0] === 'r' && line[1] === y ? ' now' : ''); h.setAttribute('aria-label', t('row_n', { n: y + 1 }) + ': ' + cl.rows[y].join(' ')); });
    heads[1].forEach((h, x) => { h.className = 'cl c no-i18n' + (fits(E.col(g, x), cl.cols[x]) ? ' ok' : '') + (line && line[0] === 'c' && line[1] === x ? ' now' : ''); h.setAttribute('aria-label', t('col_n', { n: x + 1 }) + ': ' + cl.cols[x].join(' ')); });
    labels();
  }
  function streak() { let n = 0; const d = new Date(); if (!S.daily[dayKey(d)]) d.setDate(d.getDate() - 1); while (S.daily[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
  function labels() {
    $('where').textContent = mode === 'daily' ? t('daily') : t('level_n', { n: key }); const s = streak(); $('streak').textContent = mode === 'daily' && s ? t('streak_n', { n: s }) : '';
    $('btn-fill').textContent = '■ ' + t('fill'); $('btn-cross').textContent = '✕ ' + t('cross'); $('btn-fill').setAttribute('aria-pressed', String(tool === E.FILL)); $('btn-cross').setAttribute('aria-pressed', String(tool === E.EMPTY));
    $('btn-undo').disabled = !hist.length || over; $('btn-hint').disabled = $('btn-check').disabled = over; $('tools').hidden = over;
    $('btn-daily').textContent = t(mode === 'daily' ? 'back_levels' : 'daily'); $('btn-sound').textContent = (S.snd ? '🔊 ' : '🔇 ') + t(S.snd ? 'snd_on' : 'snd_off');
    $('msg').hidden = !note || over; $('msg').textContent = note ? t(note[0], { n: note[1] }) : '';
    $('done').hidden = !over;
    if (over) {
      const p = mode === 'level' && P[key - 1]; $('done-pic').textContent = p ? p[0] + ' ' + p[1].split('|')[CODES.indexOf(EDU.lang)] : '✨ ' + t('pattern');
      $('done-p').textContent = mode === 'daily' ? t('tomorrow') : ''; $('done-p').hidden = mode !== 'daily'; $('btn-next').textContent = t(mode === 'daily' ? 'back_levels' : 'next_level');
    }
  }

  let ac = null;
  function sound(win) {
    if (!S.snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      (win ? [523, 659, 784, 1047] : [330]).forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), s = ac.currentTime + i * .12; o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(win ? .12 : .05, s); v.gain.exponentialRampToValueAtTime(.0005, s + (win ? .3 : .07)); o.connect(v).connect(ac.destination); o.start(s); o.stop(s + .32); });
    } catch (e) { /* no sound on this device */ }
  }
  function changed() {
    if (E.won(g, cl)) {
      over = true; quiet(); if (mode === 'daily') S.daily[key] = 1; else { S.done[key] = 1; S.max = Math.max(S.max, key + 1); }
      sound(true);
    }
    save(); draw(); if (over) $('btn-next').focus({ preventScroll: true });
  }

  /* ---------- filling: one stroke of the finger is one step for Undo, and it only changes cells of the kind it started on ---------- */
  let stroke = null;
  const cellAt = (e) => { const b = document.elementFromPoint(e.clientX, e.clientY); return b && b.classList.contains('x') && bd.contains(b) ? [+b.dataset.y, +b.dataset.x] : null; };
  function paint(y, x) { if (g[y][x] !== stroke.from) return; g[y][x] = stroke.to; stroke.n++; delete marks[y + ',' + x]; sound(); draw(); }
  function begin(y, x, want) { const c = g[y][x]; quiet(); stroke = { from: c, to: c === want ? 0 : want, n: 0, was: copy(g), first: [y, x], dir: '' }; at = [y, x]; paint(y, x); }
  function finish() { if (!stroke) return; const s = stroke; stroke = null; if (s.n) { hist.push(s.was); changed(); } }
  bd.addEventListener('pointerdown', (e) => { const c = cellAt(e); if (!c || over || e.button > 2) return; e.preventDefault(); begin(c[0], c[1], e.button === 2 ? E.EMPTY : tool); cells[c[0]][c[1]].focus({ preventScroll: true }); try { bd.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ } });
  bd.addEventListener('pointermove', (e) => {
    if (!stroke) return; const c = cellAt(e); if (!c) return; const [y, x] = c, [a, b] = stroke.first;
    if (!stroke.dir) { if (y === a && x === b) return; stroke.dir = y === a ? 'r' : x === b ? 'c' : ''; if (!stroke.dir) return; }
    /* a stroke stays in its row or column, and fast fingers skip no cell */
    if (stroke.dir === 'r') for (let i = Math.min(b, x); i <= Math.max(b, x); i++) paint(a, i); else for (let i = Math.min(a, y); i <= Math.max(a, y); i++) paint(i, b);
  });
  addEventListener('pointerup', finish); addEventListener('pointercancel', finish);
  bd.addEventListener('contextmenu', (e) => e.preventDefault());
  bd.addEventListener('keydown', (e) => {
    const m = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key], n = pic.length;
    if (m) { e.preventDefault(); at = [(at[0] + m[0] + n) % n, (at[1] + m[1] + n) % n]; draw(); cells[at[0]][at[1]].focus(); }
    else if (!over && (e.key === 'Enter' || e.key === ' ' || e.key === 'x' || e.key === 'X')) { e.preventDefault(); begin(at[0], at[1], e.key.toLowerCase() === 'x' ? E.EMPTY : E.FILL); finish(); }
  });
  /* a click that no pointer made (screen readers) */
  bd.addEventListener('click', (e) => { const b = e.target.closest('.x'); if (b && !over && e.detail === 0) { begin(+b.dataset.y, +b.dataset.x, tool); finish(); } });

  const wrong = () => { const w = []; g.forEach((r, y) => r.forEach((c, x) => { if (c && (c === E.FILL) !== !!pic[y][x]) w.push(y + ',' + x); })); return w; };
  function check() { const w = wrong(); quiet(); w.forEach((k) => { marks[k] = 'bad'; }); note = w.length ? ['wrong_n', w.length] : ['ok_so_far', 0]; return w.length; }
  $('btn-check').onclick = () => { check(); draw(); };
  $('btn-hint').onclick = () => {
    if (check()) return draw();
    const s = E.step(g, cl); if (!s) return; hist.push(copy(g)); quiet();
    s.cells.forEach(([y, x, v]) => { g[y][x] = v; marks[y + ',' + x] = 'new'; });
    line = s.row >= 0 ? ['r', s.row] : ['c', s.col]; note = s.row >= 0 ? ['sure_r', s.row + 1] : ['sure_c', s.col + 1]; changed();
  };
  $('btn-undo').onclick = () => { if (hist.length && !over) { g = hist.pop(); quiet(); save(); draw(); } };
  $('btn-fill').onclick = () => { tool = E.FILL; labels(); }; $('btn-cross').onclick = () => { tool = E.EMPTY; labels(); };
  $('btn-restart').onclick = () => open(mode, key, true);
  const back = () => { const o = store.get('games', {}).level; return o && o.key >= 1 && o.key <= S.max ? o.key : S.max; };
  $('btn-next').onclick = () => { if (mode === 'daily') open('level', back()); else open('level', key + 1); bd.scrollIntoView({ block: 'nearest' }); };
  $('btn-daily').onclick = () => mode === 'daily' ? open('level', back()) : open('daily', dayKey(new Date()));
  $('btn-sound').onclick = () => { S.snd = !S.snd; save(); labels(); };
  $('btn-levels').onclick = () => {
    const grid = el('div', { class: 'lvgrid' }); let close = null;
    for (let n = 1; n <= Math.max(P.length + 3, Math.ceil((S.max + 1) / 5) * 5); n++) {
      const b = el('button', { class: 'btn' + (mode === 'level' && n === key ? ' btn-primary' : ''), 'data-n': n });
      b.append(String(n), el('small', { text: n > S.max ? '🔒' : S.done[n] ? (P[n - 1] ? P[n - 1][0] : '✨') : '·', 'aria-hidden': 'true' }));
      b.setAttribute('aria-label', t('level_n', { n }) + (n > S.max ? ', ' + t('locked') : '')); b.disabled = n > S.max; b.onclick = () => { close(); open('level', n, !!S.done[n]); }; grid.append(b);
    }
    close = EDU.modal(grid, { title: t('levels') });
  };
  EDU.onLang(draw);

  const old = store.get('games', {}), today = dayKey(new Date());
  if (old.mode === 'daily' && old.daily && old.daily.key === today) open('daily', today); else open('level', back());
  if (over && mode === 'level') open('level', S.max);
  window.__gameTest = { state: () => ({ mode, key, g, over, max: S.max, hist: hist.length }), picture: () => pic };
})();
