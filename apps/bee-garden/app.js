/* Bee Garden (apps/bee-garden): open every square without a bee. The rules, the solver and the board maker are in engine.js.
   Progress stays on this device (EDU.store('bee-garden')). */
(function () {
  'use strict';
  const E = window.BeeEngine, store = EDU.store('bee-garden'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), bd = $('board');
  EDU.init({ slug: 'bee-garden', title: 'app_title', waKey: 'shell_wa_tool' });
  const S = Object.assign({ max: 1, stars: {}, daily: {}, snd: true }, store.get('progress', {}));
  const dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  let mode = 'level', key = 1, b, N, total, opened = new Set(), marks = new Set(), woke = new Set(), marking = false, over = false, shown = null, note = null, at = 0, cells = [];
  const save = () => { store.set('progress', S); const a = store.get('games', {}); a[mode] = { key, o: [...opened], m: [...marks], w: [...woke] }; a.mode = mode; store.set('games', a); };
  const stars = () => woke.size === 0 ? 3 : woke.size === 1 ? 2 : 1, won = () => opened.size === b.bee.length - total;

  function open(m, k, fresh) {
    mode = m; key = k; b = m === 'daily' ? E.daily(Math.round(Date.parse(k + 'T00:00:00Z') / 864e5)) : E.level(k); N = E.around(b.w, b.h); total = b.bee.reduce((s, v) => s + v, 0);
    const old = store.get('games', {})[m], use = !fresh && old && old.key === k, set = (a, ok) => new Set((use && Array.isArray(a) ? a : []).filter((i) => Number.isInteger(i) && i >= 0 && i < b.bee.length && ok(i)));
    opened = set(old && old.o, (i) => !b.bee[i]); woke = set(old && old.w, (i) => b.bee[i]); marks = set(old && old.m, (i) => !opened.has(i) && !woke.has(i));
    E.spread(b, opened, b.start, marks); over = won(); at = b.start; quiet(); build(); save(); draw();
  }
  const quiet = () => { shown = null; note = null; };

  /* ---------- the board ---------- */
  function build() {
    bd.style.setProperty('--n', b.w); bd.classList.toggle('small', b.w < 7);
    cells = b.bee.map((_, i) => el('button', { type: 'button', class: 'x no-i18n', 'data-i': i })); bd.replaceChildren(...cells);
  }
  function draw() {
    bd.classList.toggle('over', over); bd.setAttribute('aria-label', t('board_aria'));
    cells.forEach((c, i) => {
      const o = opened.has(i), w = woke.has(i), m = marks.has(i), n = b.num[i], bee = w || (over && b.bee[i]);
      c.className = 'x no-i18n' + (o ? ' o n' + n : '') + (w ? ' w' : '') + (m && !over ? ' m' : '') + (over && b.bee[i] ? ' z' : '') + (shown && shown.why.includes(i) ? ' why' : '') + (shown && shown.cells.includes(i) ? shown.safe === null ? ' bad' : shown.safe ? ' safe' : ' bee' : '');
      c.textContent = bee ? '🐝' : o ? (n ? String(n) : over ? '🌼' : '') : m ? '🚩' : ''; c.tabIndex = i === at ? 0 : -1;
      c.setAttribute('aria-label', t('row_n', { n: Math.floor(i / b.w) + 1 }) + ', ' + t('col_n', { n: i % b.w + 1 }) + ': ' + (bee ? t('s_bee') : o ? t('s_near', { n }) : t(m ? 's_mark' : 's_closed')));
    });
    labels();
  }
  function streak() { let n = 0; const d = new Date(); if (!S.daily[dayKey(d)]) d.setDate(d.getDate() - 1); while (S.daily[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
  function labels() {
    $('where').textContent = mode === 'daily' ? t('daily') : t('level_n', { n: key }); const s = streak(); $('streak').textContent = mode === 'daily' && s ? t('streak_n', { n: s }) : '';
    $('left').textContent = '🐝 ' + t('bees_n', { n: Math.max(0, total - marks.size - woke.size) }); $('woke').textContent = woke.size ? t('woke_n', { n: woke.size }) : ''; $('left').hidden = over;
    $('btn-open').textContent = '👆 ' + t('open'); $('btn-mark').textContent = '🚩 ' + t('mark'); $('btn-open').setAttribute('aria-pressed', String(!marking)); $('btn-mark').setAttribute('aria-pressed', String(marking));
    $('btn-hint').disabled = over; $('tools').hidden = over; $('btn-daily').textContent = t(mode === 'daily' ? 'back_levels' : 'daily'); $('btn-sound').textContent = (S.snd ? '🔊 ' : '🔇 ') + t(S.snd ? 'snd_on' : 'snd_off');
    $('msg').hidden = !note || over; $('msg').textContent = note ? t(note[0], note[1]) : ''; $('done').hidden = !over;
    if (over) {
      $('done-s').textContent = '⭐'.repeat(stars()); $('done-p').textContent = (woke.size ? t('woke_n', { n: woke.size }) + '.' : t('clean')) + (mode === 'daily' ? ' ' + t('tomorrow') : '');
      $('btn-next').textContent = t(mode === 'daily' ? 'back_levels' : 'next_level');
    }
  }

  let ac = null;
  function sound(kind) {
    if (!S.snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      ({ win: [523, 659, 784, 1047], bee: [196, 185, 196], mark: [440], open: [330] })[kind].forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), s = ac.currentTime + i * .12, long = kind === 'win' ? .3 : kind === 'bee' ? .14 : .07; o.type = kind === 'bee' ? 'sawtooth' : 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(kind === 'win' ? .12 : .05, s); v.gain.exponentialRampToValueAtTime(.0005, s + long); o.connect(v).connect(ac.destination); o.start(s); o.stop(s + long + .02); });
    } catch (e) { /* no sound on this device */ }
  }

  /* ---------- playing ---------- */
  function finish(kind) {
    if (won()) {
      over = true; quiet(); marks.clear(); kind = 'win'; if (mode === 'daily') S.daily[key] = 1; else { S.stars[key] = Math.max(S.stars[key] || 0, stars()); S.max = Math.max(S.max, key + 1); }
    }
    sound(kind); save(); draw(); if (over) $('btn-next').focus({ preventScroll: true });
  }
  function reveal(list) {
    let bee = false; quiet();
    list.forEach((i) => { if (opened.has(i) || marks.has(i) || woke.has(i)) return; if (b.bee[i]) { woke.add(i); bee = true; } else E.spread(b, opened, i, marks); });
    if (bee) note = ['w_bee']; finish(bee ? 'bee' : 'open');
  }
  function mark(i) {
    if (over || opened.has(i) || woke.has(i)) return; quiet(); at = i; if (marks.has(i)) marks.delete(i); else marks.add(i); finish('mark');
  }
  function tap(i) {
    if (over) return; at = i;
    if (opened.has(i)) {
      /* a number whose bees are all marked opens the rest of its squares */
      const found = N[i].filter((c) => marks.has(c) || woke.has(c)).length, rest = N[i].filter((c) => !opened.has(c) && !marks.has(c) && !woke.has(c));
      if (b.num[i] && found === b.num[i] && rest.length) reveal(rest); return;
    }
    if (marking) mark(i); else if (!marks.has(i) && !woke.has(i)) reveal([i]);
  }
  function hint() {
    const bad = [...marks].filter((i) => !b.bee[i]);
    if (bad.length) { shown = { cells: [bad[0]], why: [], safe: null }; note = ['h_wrong']; return draw(); }
    const news = (s) => s.cells.some((c) => s.safe ? !opened.has(c) : !marks.has(c)), s = E.deduce(b, opened, woke, news).find(news); if (!s) return;
    shown = { cells: s.cells.filter((c) => s.safe || !marks.has(c)), why: s.why, safe: s.safe }; const [p, q] = s.why.map((i) => b.num[i]);
    note = s.kind === 'one' ? [s.safe ? 'h_safe' : 'h_bees', { n: p }] : s.kind === 'two' ? [s.safe ? 'h_two_safe' : 'h_two_bees', { a: p, b: q }] : [s.safe ? 'h_all_safe' : 'h_all_bees'];
    draw();
  }

  /* a long press marks; the click that may follow it is not a tap */
  let timer = 0, long = false; const cellOf = (e) => { const c = e.target.closest('.x'); return c ? +c.dataset.i : -1; }, calm = () => { clearTimeout(timer); timer = 0; };
  bd.addEventListener('pointerdown', (e) => { calm(); long = false; const i = cellOf(e); if (i < 0 || e.button) return; timer = setTimeout(() => { timer = 0; if (!opened.has(i)) { long = true; mark(i); if (navigator.vibrate) navigator.vibrate(20); } }, 420); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => bd.addEventListener(n, calm));
  bd.addEventListener('contextmenu', (e) => { e.preventDefault(); const i = cellOf(e); if (i < 0 || long) return; calm(); long = true; mark(i); });
  bd.addEventListener('click', (e) => { calm(); const i = cellOf(e); if (long && e.detail) { long = false; return; } long = false; if (i >= 0) tap(i); });
  bd.addEventListener('keydown', (e) => {
    const x = at % b.w, y = (at - x) / b.w, m = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (m) { e.preventDefault(); at = (y + m[1] + b.h) % b.h * b.w + (x + m[0] + b.w) % b.w; cells.forEach((c, i) => { c.tabIndex = i === at ? 0 : -1; }); cells[at].focus(); }
    else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); mark(at); }
  });

  $('btn-hint').onclick = hint; $('btn-open').onclick = () => { marking = false; labels(); }; $('btn-mark').onclick = () => { marking = true; labels(); };
  $('btn-restart').onclick = () => open(mode, key, true);
  const back = () => { const o = store.get('games', {}).level; return o && o.key >= 1 && o.key <= S.max ? o.key : S.max; };
  $('btn-next').onclick = () => { if (mode === 'daily') open('level', back()); else open('level', key + 1); bd.scrollIntoView({ block: 'nearest' }); };
  $('btn-daily').onclick = () => mode === 'daily' ? open('level', back()) : open('daily', dayKey(new Date()));
  $('btn-sound').onclick = () => { S.snd = !S.snd; save(); labels(); };
  $('btn-levels').onclick = () => {
    const grid = el('div', { class: 'lvgrid' }); let close = null;
    for (let n = 1; n <= Math.max(20, Math.ceil((S.max + 1) / 5) * 5); n++) {
      const c = el('button', { class: 'btn' + (mode === 'level' && n === key ? ' btn-primary' : ''), 'data-n': n });
      c.append(String(n), el('small', { text: n > S.max ? '🔒' : '★'.repeat(S.stars[n] || 0) || '·', 'aria-hidden': 'true' }));
      c.setAttribute('aria-label', t('level_n', { n }) + (n > S.max ? ', ' + t('locked') : '')); c.disabled = n > S.max; c.onclick = () => { close(); open('level', n, !!S.stars[n]); }; grid.append(c);
    }
    close = EDU.modal(grid, { title: t('levels') });
  };
  EDU.onLang(draw);

  const old = store.get('games', {}), today = dayKey(new Date());
  if (old.mode === 'daily' && old.daily && old.daily.key === today) open('daily', today); else open('level', back());
  if (over && mode === 'level') open('level', S.max);
  window.__gameTest = { state: () => ({ mode, key, over, max: S.max, opened: [...opened], marks: [...marks], woke: [...woke], shown, marking, stars: S.stars[key] || 0 }), board: () => b };
})();
