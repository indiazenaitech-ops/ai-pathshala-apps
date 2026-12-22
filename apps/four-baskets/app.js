/* Four Baskets (apps/four-baskets): find the four groups of four words. Words are in data.js, rules in engine.js.
   Progress stays on this device (EDU.store('four-baskets')). */
(function () {
  'use strict';
  const E = window.BasketEngine, store = EDU.store('four-baskets'), t = EDU.t, $ = (i) => document.getElementById(i), bd = $('board');
  EDU.init({ slug: 'four-baskets', title: 'app_title', waKey: 'shell_wa_tool' });
  const S = Object.assign({ max: 1, done: {}, daily: {} }, store.get('progress', {})), MARK = ['🟩', '🟨', '🟦', '🟪'];
  const two = (n) => String(n).padStart(2, '0'), dayKey = (d) => d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  const puzzle = (m, k) => m === 'daily' ? E.daily(Math.round(Date.parse(k + 'T00:00:00Z') / 864e5)) : E.level(k);
  let mode = 'level', key = 1, p = null, tries = [], order = [], sel = [], note = null;
  const row = (g) => (window.BASKETS[EDU.lang] || window.BASKETS.en)[g].split('|');
  const word = (w) => row(E.basket(w))[w % E.PER + 1];
  const st = () => E.status(p, tries);

  function save() { store.set('progress', S); const g = store.get('games', {}) || {}; g.mode = mode; g[mode] = { key, tries }; store.set('games', g); }
  function open(m, k, fresh) {
    mode = m; key = k; p = puzzle(m, k); const g = (store.get('games', {}) || {})[m];
    tries = !fresh && g && g.key === k && E.valid(p, g.tries) ? g.tries : [];
    order = p.words; sel = []; note = null; $('shared').hidden = true; save(); draw();
  }
  function streak() { let n = 0; const d = new Date(); if (!(S.daily[dayKey(d)] >= 0)) d.setDate(d.getDate() - 1); while (S.daily[dayKey(d)] >= 0) { n++; d.setDate(d.getDate() - 1); } return n; }

  function pick(w) { note = null; if (sel.includes(w)) sel = sel.filter((x) => x !== w); else if (sel.length < 4) sel = sel.concat(w); draw(); }
  function check() {
    if (sel.length !== 4 || st().over) return;
    if (tries.some((x) => E.same(x, sel))) { note = 'repeat'; return draw(); }
    const f = E.fit(sel); tries = tries.concat([sel]); note = f === 4 ? null : f === 3 ? 'one_away' : 'wrong_g'; if (f === 4) sel = [];
    const s = st();
    if (s.over) {
      sel = []; note = null;
      if (mode === 'daily') S.daily[key] = s.won ? s.wrong : -1;
      else { S.max = Math.max(S.max, key + 1); if (s.won) S.done[key] = Math.min(S.done[key] === undefined ? 9 : S.done[key], s.wrong); }
    }
    save(); draw();
    if (f < 4 && !s.over) { bd.classList.remove('no'); void bd.offsetWidth; bd.classList.add('no'); }
    if (s.over) $('done-h').focus({ preventScroll: true }); else if (f === 4) bd.querySelector('.w').focus({ preventScroll: true });
  }

  /* largest letters that fit: four in a row, or two in a row when long words would get too small */
  function fitWords() {
    const all = [...bd.children]; if (!all.length || !bd.clientWidth) return;
    const c = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(all[0]);
    c.font = '700 100px ' + cs.fontFamily;
    const widest = Math.max(...all.map((b) => Math.max(...b.textContent.split(/[ -]/).map((x) => c.measureText(x).width)))) / 100;
    const size = (cols) => Math.min(18, Math.floor(((bd.clientWidth - 8 * (cols - 1)) / cols - 14) / widest * 2) / 2);
    const cols = size(4) >= 13 ? 4 : 2;
    bd.style.setProperty('--cols', cols); bd.classList.toggle('two', cols === 2); bd.style.fontSize = size(cols) + 'px';
  }
  function draw() {
    const s = st(), had = bd.contains(document.activeElement) ? document.activeElement.dataset.w : null;
    $('where').textContent = mode === 'daily' ? t('daily') : t('level_n', { n: key }); $('left').textContent = t('chances_n', { n: s.left });
    const show = s.over ? s.found.concat(p.g.filter((g) => !s.found.includes(g))) : s.found;
    $('full').replaceChildren(...show.map((g) => EDU.el('div', { class: 'bk no-i18n k' + p.g.indexOf(g) + (s.found.includes(g) ? '' : ' miss') },
      EDU.el('strong', { text: row(g)[0] }), EDU.el('span', { text: p.words.filter((w) => E.basket(w) === g).map(word).join(' · ') }))));
    bd.setAttribute('aria-label', t('board_aria'));
    bd.replaceChildren(...(s.over ? [] : order.filter((w) => !s.found.includes(E.basket(w)))).map((w) => {
      const b = EDU.el('button', { class: 'w no-i18n', type: 'button', 'data-w': w, text: word(w), 'aria-pressed': String(sel.includes(w)) }); b.onclick = () => pick(w); return b;
    }));
    fitWords();
    if (had !== null) { const b = bd.querySelector('[data-w="' + had + '"]'); if (b) b.focus({ preventScroll: true }); }
    $('msg').hidden = !note; $('msg').textContent = note ? t(note) : '';
    $('play').hidden = s.over; $('btn-check').disabled = sel.length !== 4; $('btn-clear').disabled = !sel.length;
    $('btn-daily').textContent = t(mode === 'daily' ? 'back_levels' : 'daily');
    $('done').hidden = !s.over; $('btn-next').hidden = mode === 'daily'; $('btn-next').textContent = t('next_level'); $('btn-again').hidden = mode === 'daily';
    if (s.over) {
      $('done-h').textContent = t(s.won ? 'win_h' : 'lose_h'); $('marks').textContent = marks();
      $('done-p').textContent = mode === 'daily' ? (s.won ? t('streak_n', { n: streak() }) + ' · ' : '') + t('tomorrow') : s.won ? t('score_r', { n: s.wrong }) : t('lose_p');
    }
  }
  const marks = () => tries.map((x) => x.map((w) => MARK[p.g.indexOf(E.basket(w))]).join('')).join('\n');
  function result() {
    return t('app_title') + ' · ' + (mode === 'daily' ? t('daily') + ' ' + key : t('level_n', { n: key })) + '\n' + marks() + '\n' + t('score_r', { n: st().wrong }) +
      '\nhttps://apnipathshala.ai/' + (EDU.lang === 'en' ? '' : EDU.lang + '/') + 'apps/four-baskets/';
  }

  $('btn-check').onclick = check;
  $('btn-clear').onclick = () => { sel = []; note = null; draw(); };
  $('btn-mix').onclick = () => { const a = order.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } order = a; draw(); };
  $('btn-daily').onclick = () => mode === 'daily' ? open('level', Math.min(S.max, (store.get('games', {}).level || { key: S.max }).key)) : open('daily', dayKey(new Date()));
  $('btn-next').onclick = () => open('level', key + 1);
  $('btn-again').onclick = () => open('level', key, true);
  $('btn-share').onclick = () => {
    const text = result();
    if (navigator.share && window.matchMedia && matchMedia('(pointer: coarse)').matches) return navigator.share({ text }).catch(() => { });
    return EDU.copy(text).then(() => { $('shared').hidden = false; });
  };
  $('btn-levels').onclick = () => {
    const grid = EDU.el('div', { class: 'lvgrid' }); let close = null;
    for (let n = 1; n <= Math.max(20, Math.ceil((S.max + 1) / 5) * 5); n++) {
      const b = EDU.el('button', { class: 'btn' + (mode === 'level' && n === key ? ' btn-primary' : ''), type: 'button', 'data-n': n });
      b.append(String(n), EDU.el('small', { text: n > S.max ? '🔒' : S.done[n] !== undefined ? '✓' : '·', 'aria-hidden': 'true' }));
      b.setAttribute('aria-label', t('level_n', { n }) + (S.done[n] !== undefined ? ' ✓' : '')); b.disabled = n > S.max; b.onclick = () => { close(); open('level', n); }; grid.append(b);
    }
    close = EDU.modal(grid, { title: t('levels') });
  };
  bd.addEventListener('keydown', (e) => {
    const c = +getComputedStyle(bd).getPropertyValue('--cols') || 4, rtl = document.documentElement.dir === 'rtl' ? -1 : 1, k = { ArrowRight: rtl, ArrowLeft: -rtl, ArrowDown: c, ArrowUp: -c }[e.key];
    if (!k || !bd.contains(document.activeElement)) return; e.preventDefault();
    const n = [...bd.children].indexOf(document.activeElement) + k; if (bd.children[n]) bd.children[n].focus();
  });
  let wide = 0; new ResizeObserver(() => { if (bd.clientWidth !== wide) { wide = bd.clientWidth; fitWords(); } }).observe(bd);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWords);
  EDU.onLang(draw);

  const g = store.get('games', {}) || {}, today = dayKey(new Date());
  if (g.mode === 'daily' && g.daily && g.daily.key === today) open('daily', today);
  else open('level', g.level && g.level.key >= 1 && g.level.key <= S.max && g.level.key % 1 === 0 ? g.level.key : S.max);
  window.__gameTest = { state: () => Object.assign({ mode, key, tries: tries.length, sel, max: S.max, words: p.words, g: p.g }, st()), result, font: () => [parseFloat(bd.style.fontSize), bd.classList.contains('two')] };
})();
