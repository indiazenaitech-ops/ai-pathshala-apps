/* Word Search (apps/word-search): find the words of the list in the letters. Words are in data.js, the grid maker in engine.js.
   Letters and word list can be in two different languages. Progress stays on this device (EDU.store('word-search')). */
(function () {
  'use strict';
  const E = window.SearchEngine, store = EDU.store('word-search'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), bd = $('board'), CODES = EDU.LANGS.map((l) => l.code);
  EDU.init({ slug: 'word-search', title: 'app_title', waKey: 'shell_wa_tool' });
  const S = Object.assign({ max: 1, stars: {}, daily: {}, snd: true, grid: '', list: '' }, store.get('progress', {}));
  const dayKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dirOf = (c) => EDU.LANGS.find((l) => l.code === c).dir || 'ltr', gridLang = () => CODES.includes(S.grid) ? S.grid : EDU.lang, listLang = () => CODES.includes(S.list) ? S.list : EDU.lang;
  let mode = 'level', key = 1, lang = 'en', g, found = {}, hints = 0, over = false, first = -1, sweep = null, mark = -1, note = null, at = 0, cells = [], svg = null;
  const save = () => { store.set('progress', S); const a = store.get('games', {}); a[mode] = { key, lang, found, hints }; a.mode = mode; store.set('games', a); };
  const stars = () => hints === 0 ? 3 : hints <= 2 ? 2 : 1, wordAt = (cs) => cs.map((c) => g.cells[c]).join(''), target = (w) => w.cells.map((c) => g.cells[c]).join('');

  function open(m, k, fresh) {
    mode = m; key = k; lang = gridLang(); g = m === 'daily' ? E.daily(lang, Math.round(Date.parse(k + 'T00:00:00Z') / 864e5)) : E.level(lang, k);
    const old = store.get('games', {})[m], use = !fresh && old && old.key === k && old.lang === lang && old.found; found = {}; hints = use ? +old.hints || 0 : 0;
    /* keep only finds that really spell the word */
    if (use) g.words.forEach((w, i) => { const c = old.found[i]; if (Array.isArray(c) && c.every((q) => Number.isInteger(q) && g.cells[q]) && (wordAt(c) === target(w) || wordAt(c.slice().reverse()) === target(w))) found[i] = c; });
    over = done(); at = 0; quiet(); build(); save(); draw();
  }
  const done = () => g.words.every((_, i) => found[i]), quiet = () => { first = -1; sweep = null; mark = -1; note = null; };

  /* ---------- the board ---------- */
  function build() {
    bd.style.setProperty('--n', g.size); bd.dir = dirOf(lang); bd.lang = lang;
    cells = g.cells.map((c, i) => el('button', { type: 'button', class: 'x', 'data-i': i }, el('span', { text: c })));
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 ' + g.size + ' ' + g.size); svg.setAttribute('aria-hidden', 'true'); bd.replaceChildren(svg, ...cells); fit();
  }
  /* some letters (Malayalam above all) are wider than a square on a small phone: make only those smaller */
  function fit() {
    const spans = cells.map((c) => c.firstChild), size = spans.map(() => 1), w = cells[0].getBoundingClientRect().width * .96; spans.forEach((x) => { x.style.fontSize = ''; });
    for (let k = 0; w && k < 2; k++) { const now = spans.map((x) => x.getBoundingClientRect().width); spans.forEach((x, i) => { if (now[i] > w) x.style.fontSize = (size[i] *= w / now[i]).toFixed(3) + 'em'; }); }
  }
  addEventListener('resize', fit); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (g) fit(); });
  function stroke(cs, color, cls) {
    const pt = (c) => { const x = c % g.size, y = (c - x) / g.size; return [(dirOf(lang) === 'rtl' ? g.size - 1 - x : x) + .5, y + .5]; }, [a, b] = pt(cs[0]), [c, d] = pt(cs[cs.length - 1]), l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    [['x1', a], ['y1', b], ['x2', c + (cs.length === 1 ? .001 : 0)], ['y2', d], ['class', cls]].forEach(([k, v]) => l.setAttribute(k, v)); l.style.stroke = color; return l;
  }
  const colour = (i) => 'var(--c' + (i % 8 + 1) + ')';
  function draw() {
    const now = sweep ? E.line(g.size, sweep[0], sweep[1]) : first >= 0 ? [first] : [], hit = new Set(Object.values(found).flat());
    bd.classList.toggle('over', over); bd.setAttribute('aria-label', t('board_aria')); svg.replaceChildren(...Object.keys(found).map((i) => stroke(found[i], colour(+i), 'f')), ...(now.length ? [stroke(now, 'var(--primary)', 'now')] : []));
    cells.forEach((c, i) => {
      c.className = 'x no-i18n' + (i === mark ? ' mark' : '') + (now.includes(i) ? ' on' : ''); c.tabIndex = i === at ? 0 : -1; c.setAttribute('aria-pressed', String(i === first));
      c.setAttribute('aria-label', g.cells[i] + ', ' + t('row_n', { n: Math.floor(i / g.size) + 1 }) + ', ' + t('col_n', { n: i % g.size + 1 }) + (hit.has(i) ? ', ' + t('s_found') : ''));
    });
    words(); labels();
  }
  function words() {
    const ll = listLang(); $('words').lang = ll; $('words').dir = dirOf(ll);
    $('words').replaceChildren(...g.words.map((w, i) => {
      const own = E.text(w.theme, w.i, ll), other = E.text(w.theme, w.i, lang), li = el('li', { class: 'no-i18n' + (found[i] ? ' got' : '') }, el('span', { text: own }));
      if (found[i]) { li.style.setProperty('--w', colour(i)); if (ll !== lang) li.append(el('bdi', { lang, text: other })); li.append(el('span', { class: 'ok', role: 'img', 'aria-label': t('s_found'), text: '✓' })); }
      return li;
    }));
  }
  function streak() { let n = 0; const d = new Date(); if (!S.daily[dayKey(d)]) d.setDate(d.getDate() - 1); while (S.daily[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
  function labels() {
    $('where').textContent = mode === 'daily' ? t('daily') : t('level_n', { n: key }); const s = streak(), ll = listLang(); $('streak').textContent = mode === 'daily' && s ? t('streak_n', { n: s }) : '';
    $('theme').textContent = g.themes.map((n) => E.icon(n) + ' ' + E.title(n, ll)).join('  +  '); $('theme').lang = ll; $('theme').dir = dirOf(ll);
    $('count').textContent = t('found_n', { n: Object.keys(found).length, m: g.words.length }); $('btn-hint').disabled = over;
    $('btn-daily').textContent = t(mode === 'daily' ? 'back_levels' : 'daily'); $('btn-sound').textContent = (S.snd ? '🔊 ' : '🔇 ') + t(S.snd ? 'snd_on' : 'snd_off');
    $('msg').hidden = !note || over; $('msg').textContent = note ? t(note[0], note[1]) : ''; $('done').hidden = !over;
    if (over) { $('done-s').textContent = '⭐'.repeat(stars()); $('done-p').textContent = (hints ? t('wait_n', { n: hints }) : t('no_hint')) + (mode === 'daily' ? ' ' + t('tomorrow') : ''); $('btn-next').textContent = t(mode === 'daily' ? 'back_levels' : 'next_level'); }
    ['grid', 'list'].forEach((k) => { $('sel-' + k).value = k === 'grid' ? lang : ll; });
  }

  let ac = null;
  function sound(win) {
    if (!S.snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      (win ? [523, 659, 784, 1047] : [523, 698]).forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), s = ac.currentTime + i * .11; o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.09, s); v.gain.exponentialRampToValueAtTime(.0005, s + .25); o.connect(v).connect(ac.destination); o.start(s); o.stop(s + .27); });
    } catch (e) { /* no sound on this device */ }
  }

  /* ---------- playing ---------- */
  function choose(a, b) {
    const cs = E.line(g.size, a, b), s = wordAt(cs), r = wordAt(cs.slice().reverse()), i = g.words.findIndex((w, k) => !found[k] && (target(w) === s || target(w) === r)); quiet();
    if (i >= 0 && cs.length > 1) {
      found[i] = cs; over = done();
      if (over) { if (mode === 'daily') S.daily[key] = 1; else { S.stars[key] = Math.max(S.stars[key] || 0, stars()); S.max = Math.max(S.max, key + 1); } }
      sound(over); save();
    }
    draw(); if (over) $('btn-next').focus({ preventScroll: true }); return i >= 0;
  }
  /* one tap chooses the first letter, the next tap the last one */
  function tap(i) {
    if (over) return; at = i; if (first < 0) { quiet(); first = i; note = ['last_l']; return draw(); }
    const a = first; if (a === i) { quiet(); return draw(); } if (!choose(a, i)) draw();
  }
  let down = -1, moved = false; const cellAt = (e) => { const c = document.elementFromPoint(e.clientX, e.clientY), b = c && c.closest && c.closest('.x'); return b && bd.contains(b) ? +b.dataset.i : -1; };
  bd.addEventListener('pointerdown', (e) => { const i = cellAt(e); if (over || i < 0 || e.button) return; e.preventDefault(); down = i; moved = false; cells[i].focus({ preventScroll: true }); try { bd.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ } });
  bd.addEventListener('pointermove', (e) => { if (down < 0) return; const i = cellAt(e); if (i < 0 || (i === down && !moved)) return; moved = true; first = -1; note = null; if (sweep && sweep[1] === i) return; sweep = [down, i]; draw(); });
  addEventListener('pointerup', () => { if (down < 0) return; const a = down; down = -1; if (moved && sweep) { const b = sweep[1]; at = b; if (a === b) { quiet(); draw(); } else choose(a, b); } else tap(a); });
  addEventListener('pointercancel', () => { if (down >= 0) { down = -1; quiet(); draw(); } });
  /* a click that no pointer made: the keyboard and screen readers */
  bd.addEventListener('click', (e) => { const b = e.target.closest('.x'); if (b && e.detail === 0) { tap(+b.dataset.i); if (!over) cells[at].focus({ preventScroll: true }); } });
  bd.addEventListener('keydown', (e) => {
    const n = g.size, x = at % n, y = (at - x) / n, side = dirOf(lang) === 'rtl' ? -1 : 1, m = { ArrowRight: [side, 0], ArrowLeft: [-side, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (!m) return;
    e.preventDefault(); at = (y + m[1] + n) % n * n + (x + m[0] + n) % n; if (first >= 0) { sweep = [first, at]; draw(); sweep = null; } else cells.forEach((c, i) => { c.tabIndex = i === at ? 0 : -1; }); cells[at].focus();
  });

  $('btn-hint').onclick = () => {
    const i = g.words.findIndex((_, k) => !found[k]); if (i < 0) return; const w = g.words[i]; quiet(); if (mark !== w.cells[0]) hints++;
    mark = w.cells[0]; note = ['hint_n', { w: E.text(w.theme, w.i, listLang()) }]; save(); draw();
  };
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
  ['grid', 'list'].forEach((k) => { $('sel-' + k).append(...EDU.LANGS.map((l) => el('option', { value: l.code, text: l.native + (l.code === 'en' ? '' : ' (' + l.name + ')') }))); });
  /* choosing the page's own language means "follow the page" */
  $('sel-grid').onchange = () => { const v = $('sel-grid').value; S.grid = v === EDU.lang ? '' : v; open(mode, key); }; $('sel-list').onchange = () => { const v = $('sel-list').value; S.list = v === EDU.lang ? '' : v; note = null; save(); draw(); };
  EDU.onLang(() => { if (gridLang() !== lang) open(mode, key); else { note = null; draw(); } });

  const old = store.get('games', {}), today = dayKey(new Date());
  if (old.mode === 'daily' && old.daily && old.daily.key === today) open('daily', today); else open('level', back());
  if (over && mode === 'level') open('level', S.max);
  window.__gameTest = { state: () => ({ mode, key, lang, over, max: S.max, found: Object.keys(found).length, hints, mark, first, stars: S.stars[key] || 0 }), grid: () => g };
})();
