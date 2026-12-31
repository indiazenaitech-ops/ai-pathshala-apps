/* Colouring Book (apps/colouring-book): touch a part of a picture and it takes the colour. The pictures are plain data in pictures.js.
   Two books with the same pictures: "free" (any colour, dots, stripes, checks) and "num" (every part has a number, every number a colour).
   A fill is six hex digits, with a pattern a letter more: 'e5322d', 'e5322dd'; '' = still white paper.
   Everything stays on this device (EDU.store('colouring-book')). */
(function () {
  'use strict';
  const store = EDU.store('colouring-book'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), INK = '#1d1a26';
  EDU.init({ slug: 'colouring-book', title: 'app_title', waKey: 'wa_game', wide: true, paper: true });
  const COLOURS = [['red', 'e5322d'], ['maroon', '9b1c31'], ['rani', 'd6249f'], ['pink', 'ff6fa8'], ['lpink', 'ffc2d9'], ['peach', 'ffcf9f'], ['orange', 'ff8a1f'], ['yellow', 'ffd91f'],
    ['gold', 'e0a100'], ['lbrown', 'c98f56'], ['brown', '8a4f24'], ['black', '2b2b33'], ['lgreen', 'a8dc4b'], ['green', '2fa84f'], ['dgreen', '17683a'], ['teal', '1fc0b5'],
    ['sky', '9bd8ff'], ['blue', '2f7fe6'], ['dblue', '1f3c94'], ['purple', '8a3fc7'], ['lpurple', 'c9a7f5'], ['lgrey', 'd3d8de'], ['grey', '868e96'], ['white', 'ffffff']];
  const HEX = Object.fromEntries(COLOURS), NAME = Object.fromEntries(COLOURS.map(([n, h]) => [h, n])), PATS = [['', 'plain'], ['d', 'dots'], ['s', 'stripes'], ['c', 'checks']];
  /* every picture with its parts and, for "by number", the colour of each part and the list of its colours */
  const PICS = window.CB_PICTURES.map((p) => {
    const parts = p.items.filter((i) => i[0] === 'p').map((i) => ({ d: i[1], k: i[2], c: HEX[i[3]], x: i[4], y: i[5], r: i[6] })), used = COLOURS.map((c) => c[1]).filter((h) => parts.some((q) => q.c === h));
    return { id: p.id, level: p.level, items: p.items, clips: p.clips, parts, used, num: parts.map((q) => used.indexOf(q.c)) };
  }), byId = (id) => PICS.find((p) => p.id === id), called = (id) => t((id === 'diya' || id === 'lotus' ? 't_' : 'p_') + id);

  /* ---------- colours ---------- */
  const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const light = (h) => { const [r, g, b] = rgb(h); return (r * .299 + g * .587 + b * .114) / 255; };
  const okFill = (c) => typeof c === 'string' && /^([0-9a-f]{6}[dsc]?)?$/.test(c);
  const nameOf = (c) => { if (!c) return t('no_colour'); const h = c.slice(0, 6), p = PATS.find((q) => q[0] === c.slice(6)); return (NAME[h] ? t('col_' + NAME[h]) : t('own')) + (p[0] ? ' · ' + t('pat_' + p[1]) : ''); };
  const pattern = (id, c) => {
    const h = c.slice(0, 6), k = c[6], pale = light(h) > .72, a = '#' + (pale ? 'ffffff' : mix(h, 'ffffff', .66)), b = '#' + (light(h) > .97 ? 'cfd6de' : h), n = { d: 18, s: 12, c: 20 }[k];
    return `<pattern id="${id}" width="${n}" height="${n}" patternUnits="userSpaceOnUse"${k === 's' ? ' patternTransform="rotate(45)"' : ''}><rect width="${n}" height="${n}" fill="${a}"/>` +
      (k === 'd' ? `<circle cx="4.500" cy="4.500" r="3.800" fill="${b}"/><circle cx="13.500" cy="13.500" r="3.800" fill="${b}"/>` : k === 's' ? `<rect width="6" height="12" fill="${b}"/>` : `<path d="M0 0h10v10H0zM10 10h10v10H10z" fill="${b}"/>`) + '</pattern>';
  };
  const fillOf = (c, pre) => !c ? '#ffffff' : c.length === 6 ? '#' + c : `url(#${pre}${c})`;

  /* ---------- one drawing routine for the desk, the small pictures, paper and the PNG ---------- */
  let made = 0;
  const fontOf = (q) => Math.max(10.5, Math.min(23, q.r * 1.45));
  function markup(pic, fills, o) {
    o = o || {}; const pre = 'cb' + (++made) + '-'; let n = -1, s = '';
    const defs = pic.clips.map((d, i) => `<clipPath id="${pre}k${i}"><path d="${d}"/></clipPath>`).join('') + [...new Set(fills.filter((c) => c.length === 7))].map((c) => pattern(pre + c, c)).join('');
    for (const [kind, d, k, w] of pic.items) {
      const clip = k < 0 ? '' : ` clip-path="url(#${pre}k${k})"`;
      if (kind === 'p') { n++; s += `<path d="${d}" fill="${fillOf(fills[n], pre)}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"${clip}${o.live ? ` data-p="${n}" role="button" tabindex="-1"` : ''}/>`; }
      else s += kind === 'i' ? `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${clip} pointer-events="none"/>` : `<path d="${d}" fill="${kind === 'w' ? '#ffffff' : INK}"${clip} pointer-events="none"/>`;
    }
    if (o.nums) s += pic.parts.map((q, i) => `<text x="${q.x}" y="${q.y}" data-n="${i}" font-family="system-ui, sans-serif" font-weight="700" text-anchor="middle" dominant-baseline="central" fill="${INK}" pointer-events="none" style="font-size:${fontOf(q)}px"${fills[i] ? ' display="none"' : ''}>${pic.num[i] + 1}</text>`).join('');
    if (o.live) s += `<g class="cb-ring" fill="none" stroke-linejoin="round" pointer-events="none" display="none"><path stroke="#ffffff" stroke-width="12"/><path stroke="#0b57d0" stroke-width="6"/></g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.box || '0 0 400 400'}"${o.size ? ` width="${o.size}" height="${o.size}"` : ''}${o.live ? ' role="group"' : ' aria-hidden="true" focusable="false"'} data-pre="${pre}"><defs>${defs}</defs>${s}</svg>`;
  }

  /* ---------- what is kept ---------- */
  const blank = (p) => p.parts.map(() => ''), full = (f) => f.every(Boolean), begun = (f) => f.some(Boolean);
  const books = { free: {}, num: {} }, hist = {}, book = (m) => { const a = store.get(m, {}); return a && typeof a === 'object' && !Array.isArray(a) ? a : {}; };
  let pic = null, fills = [], H = null, erase = false, want = 0, svg = null, shapes = [], texts = [], ring = null, pre = '', focus = 0, view = { x: 0, y: 0, w: 400 }, note = null, lastPut = 0, told = false;
  /* also when the page is open twice and the other one has saved: the picture on this desk stays as it is */
  function load() {
    const a = book('free'), b = book('num');
    for (const p of PICS) {
      const x = typeof a[p.id] === 'string' ? a[p.id].split(',') : [], y = typeof b[p.id] === 'string' ? [...b[p.id]] : [];
      const now = { free: x.length === p.parts.length ? x.map((c) => okFill(c) ? c : '') : blank(p), num: y.length === p.parts.length ? y.map((c, i) => c === '1' ? p.parts[i].c : '') : blank(p) };
      for (const m of ['free', 'num']) { if (pic === p && ui.mode === m) continue; if (books[m][p.id] && books[m][p.id].join() !== now[m].join()) delete hist[m + ':' + p.id]; books[m][p.id] = now[m]; }
    }
  }
  const old = store.get('ui', {}) || {}, ui = { mode: old.mode === 'num' ? 'num' : 'free', open: byId(old.open) ? old.open : '', colour: okFill(old.colour) && old.colour ? old.colour.slice(0, 6) : 'e5322d', pat: 'dsc'.includes(old.pat || '-') ? old.pat : '', own: okFill(old.own) && old.own ? old.own.slice(0, 6) : '' };
  load();
  { const h = store.get('hist', {}) || {}, k = String(h.key || '').split(':'), p = byId(k[1]), okArr = (x) => Array.isArray(x) && x.length === p.parts.length && x.every(okFill);
    if (p && books[k[0]] && Array.isArray(h.undo)) hist[h.key] = { undo: h.undo.filter((e) => Array.isArray(e) && (e[0] === 'all' ? okArr(e[1]) && okArr(e[2]) : Number.isInteger(e[0]) && p.parts[e[0]] && okFill(e[1]) && okFill(e[2]))), redo: [] }; }
  const keepUi = () => store.set('ui', ui), keepSteps = () => store.set('hist', { key: ui.mode + ':' + pic.id, undo: H.undo.slice(-300) });
  function keep() {
    const o = book(ui.mode); if (!begun(fills)) delete o[pic.id]; else o[pic.id] = ui.mode === 'num' ? fills.map((c) => c ? 1 : 0).join('') : fills.join(',');
    if (!store.set(ui.mode, o) && !told) { told = true; EDU.toast(t('save_failed'), 5000); } keepUi(); keepSteps();
  }

  /* ---------- icons ---------- */
  const IC = { back: 'M20 12H5M11 5l-7 7 7 7', undo: 'M4 9h10a6 6 0 0 1 0 12h-4M8 4.500 3.500 9 8 13.500', redo: 'M20 9H10a6 6 0 0 0 0 12h4M16 4.500 20.500 9 16 13.500', bigger: 'M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM15.500 15.500 21 21M10.500 7.500v6M7.500 10.500h6', whole: 'M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM15.500 15.500 21 21M7.500 10.500h6',
    more: 'M12 3v11M7.500 10 12 14.500 16.500 10M4 15v5h16v-5', share: 'M12 15V3M7.500 7.500 12 3l4.500 4.500M5 12v8h14v-8', print: 'M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z', page: 'M6 3h8l4 4v14H6zM14 3v4h4', again: 'M4 12a8 8 0 1 0 2.500-5.800M4 4v5h5', next: 'M4 12h15M13 5l7 7-7 7' };
  const ic = (n, z) => `<svg viewBox="0 0 24 24" width="${z || 24}" height="${z || 24}" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${/back|undo|redo|next/.test(n) ? ' class="cb-turn"' : ''}><path d="${IC[n]}"/></svg>`;
  const icons = (b, name, key, words) => { b.innerHTML = ic(name); b.setAttribute('aria-label', t(key)); b.title = t(key); if (words) b.append(el('span', { text: t(key) })); };

  /* ---------- the pictures ---------- */
  const cards = {}, word = (s) => el('span', { class: s.split(' ').some((w) => w.length > 11) ? 'cb-long' : '', text: s });
  function shelf() {
    const g = $('gallery'); g.replaceChildren();
    for (const lv of [1, 2, 3]) g.append(el('h2', { class: 'cb-level', 'data-i18n': 'lv' + lv, text: t('lv' + lv) }), el('div', { class: 'cb-grid' }, PICS.filter((p) => p.level === lv).map((p) => {
      const b = cards[p.id] = el('button', { type: 'button', class: 'cb-card', 'data-id': p.id }); b.addEventListener('click', (e) => open(p.id, true, e.detail === 0)); return b;
    })));
    PICS.forEach((p) => card(p)); ways();
  }
  function card(p) {
    const f = books[ui.mode][p.id], name = called(p.id), b = cards[p.id], end = full(f);
    b.innerHTML = markup(p, f); b.append(word(name)); if (end) b.append(el('i', { 'aria-hidden': 'true', text: '🌼' }));
    b.setAttribute('aria-label', name + (end ? ' · ' + t('st_done') : begun(f) ? ' · ' + t('st_started') : ''));
  }
  const ways = () => { $('way-free').setAttribute('aria-pressed', ui.mode === 'free'); $('way-num').setAttribute('aria-pressed', ui.mode === 'num'); };
  const way = (m) => { if (ui.mode === m) return; ui.mode = m; keepUi(); ways(); PICS.forEach(card); };
  $('way-free').onclick = () => way('free'); $('way-num').onclick = () => way('num');

  /* ---------- from the pictures to the desk and back (the phone's back button too) ---------- */
  let from = 0, pushed = !!(history.state && history.state.cb), skipPop = false;
  function open(id, push, keys) {
    pic = byId(id); ui.open = id; fills = books[ui.mode][id]; const key = ui.mode + ':' + id; H = hist[key] = hist[key] || { undo: [], redo: [] };
    if ($('desk').hidden) from = window.scrollY; try { if (push) { history.pushState({ cb: id }, ''); pushed = true; } else if (pushed) history.replaceState({ cb: id }, ''); } catch (e) { }
    erase = false; focus = 0; note = ui.mode === 'free' ? [PICS.some((p) => begun(books.free[p.id])) ? '' : 'first'] : null; view = { x: 0, y: 0, w: 400 }; want = Math.max(0, pic.used.findIndex((c, i) => !doneNum(i)));
    $('shelf').hidden = true; $('desk').hidden = false; $('desk').classList.toggle('cb-by', ui.mode === 'num'); paper(); pens(); palette(); bar(); say(); keepUi(); keepSteps(); window.scrollTo(0, 0); if (keys) shapes[0].focus({ preventScroll: true });
  }
  function shut(keys) {
    const id = pic.id; card(pic); pic = null; svg = null; ui.open = ''; $('paper').replaceChildren(); $('desk').hidden = true; $('shelf').hidden = false; keepUi(); window.scrollTo(0, from); if (keys) cards[id].focus({ preventScroll: true });
  }
  $('btn-back').onclick = (e) => { shut(e.detail === 0); if (pushed) { pushed = false; skipPop = true; try { history.back(); } catch (x) { skipPop = false; } } };
  window.addEventListener('popstate', (e) => { if (skipPop) { skipPop = false; return; } const id = e.state && e.state.cb; pushed = !!byId(id); if (!pushed) { if (pic) shut(false); } else if (!pic || pic.id !== id) { if (pic) card(pic); open(id, false); } });

  /* ---------- the paper ---------- */
  const doneNum = (n) => pic.num.every((q, i) => q !== n || fills[i]);
  function paper() {
    $('paper').innerHTML = markup(pic, fills, { live: true, nums: ui.mode === 'num' }); svg = $('paper').firstChild; pre = svg.dataset.pre; shapes = [...svg.querySelectorAll('[data-p]')]; texts = [...svg.querySelectorAll('[data-n]')]; ring = svg.querySelector('.cb-ring');
    look(); paint(); labels();
  }
  function labels() { svg.setAttribute('aria-label', t('desk_aria', { name: called(pic.id) })); shapes.forEach((s, i) => { s.setAttribute('tabindex', i === focus ? 0 : -1); label(i); }); }
  const label = (i) => shapes[i].setAttribute('aria-label', t('part_aria', { n: i + 1, m: shapes.length, c: ui.mode === 'num' && !fills[i] ? t('num_is', { n: pic.num[i] + 1 }) : nameOf(fills[i]) }));
  /* by number: the parts that belong to the chosen number are lightly hatched */
  function hatch() {
    const h = pic.used[want], c = light(h) > .9 ? 'aab2bd' : mix(h, 'ffffff', .45), id = pre + 'todo'; const o = svg.getElementById ? svg.getElementById(id) : svg.querySelector('#' + id); if (o) o.remove();
    svg.querySelector('defs').insertAdjacentHTML('beforeend', `<pattern id="${id}" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="11" height="11" fill="#ffffff"/><rect width="3" height="11" fill="#${c}"/></pattern>`);
  }
  function paint(only) {
    if (ui.mode === 'num' && only === undefined) hatch();
    shapes.forEach((s, i) => { if (only !== undefined && i !== only) return; const c = fills[i];
      if (c.length === 7 && !svg.querySelector('#' + pre + c)) svg.querySelector('defs').insertAdjacentHTML('beforeend', pattern(pre + c, c));
      s.setAttribute('fill', ui.mode === 'num' && !c && pic.num[i] === want ? `url(#${pre}todo)` : fillOf(c, pre)); if (texts[i]) { if (c) texts[i].setAttribute('display', 'none'); else texts[i].removeAttribute('display'); } });
  }
  const twitch = (n, cls) => { n.classList.remove(cls); void n.getBoundingClientRect(); n.classList.add(cls); setTimeout(() => n.classList.remove(cls), 1600); };

  /* ---------- colouring ---------- */
  function put(i, c) {
    const was = full(fills), a = fills[i]; if (a === c) return false;
    H.undo.push([i, a, c]); if (H.undo.length > 5000) H.undo.shift(); H.redo.length = 0; fills[i] = c; lastPut = Date.now(); paint(i); label(i); if (c) twitch(shapes[i], 'cb-pop'); note = null; changed(!was && full(fills)); return true;
  }
  function changed(finished) {
    if (ui.mode === 'num' && !finished && doneNum(want) && !full(fills)) { const n = pic.used.length; for (let k = 1; k < n; k++) if (!doneNum((want + k) % n)) { want = (want + k) % n; break; } paint(); }
    if (finished) { note = ['finished']; party(); } palette(); bar(); say(); keep();
  }
  /* a finger beside a small part: if the touch would change nothing, the small neighbour is meant */
  function near(at, ok) {
    if (!at) return -1; let best = -1, d = 1e9; const z = scale();
    pic.parts.forEach((q, i) => { if (q.r * z > 17 || !ok(i)) return; const e = Math.hypot(q.x - at.x, q.y - at.y) * z - q.r * z; if (e < 13 && e < d) { d = e; best = i; } }); return best;
  }
  function touch(i, at) {
    if (i < 0 || !pic) return false;
    if (ui.mode === 'free') {
      const c = erase ? '' : ui.colour + ui.pat; if (fills[i] !== c) return put(i, c);
      const j = !erase && Date.now() - lastPut > 700 ? near(at, (k) => !fills[k]) : -1; return j >= 0 && put(j, c);
    }
    if (!fills[i] && pic.num[i] === want) return put(i, pic.used[want]);
    const j = near(at, (k) => !fills[k] && pic.num[k] === want); if (j >= 0) return put(j, pic.used[want]);
    if (fills[i] || full(fills)) return false;
    twitch(texts[i], 'cb-wig'); const b = $('pal').children[pic.num[i]]; if (b) twitch(b, 'cb-hey'); note = ['this_is', { n: pic.num[i] + 1 }]; say(); return false;
  }
  function step(back) {
    const a = back ? H.undo : H.redo, b = back ? H.redo : H.undo, e = a.pop(); if (!e) return; b.push(e); const v = back ? 1 : 2;
    if (e[0] === 'all') e[v].forEach((c, i) => { fills[i] = c; }); else { fills[e[0]] = e[v]; if (ui.mode === 'num' && back) want = pic.num[e[0]]; }
    paint(); labels(); note = null; palette(); bar(); say(); keep();
  }
  function restart() {
    if (!begun(fills)) return; const a = fills.slice(); H.undo.push(['all', a, blank(pic)]); H.redo.length = 0; fills.forEach((c, i) => { fills[i] = ''; }); want = 0; erase = false; paint(); labels(); note = ['cleared']; pens(); palette(); bar(); say(); keep();
  }
  function party() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = el('div', { class: 'cb-bits', 'aria-hidden': 'true' }); for (let i = 0; i < 26; i++) { const n = el('i'); n.style.cssText = `left:${Math.round(Math.random() * 100)}%;background:#${COLOURS[(i * 7) % 23][1]};--x:${Math.round(Math.random() * 120 - 60)}px;animation-delay:${Math.round(Math.random() * 450)}ms`; box.append(n); }
    $('paper').append(box); setTimeout(() => box.remove(), 2400);
  }

  /* ---------- the words, the buttons and the colours around it ---------- */
  function say() {
    const n = $('say'); if (!pic) return; if (note) { n.textContent = note[0] ? (note[0] === 'finished' ? '🌼 ' : '') + t(note[0], note[1]) : called(pic.id); return; }
    if (ui.mode === 'num') n.textContent = full(fills) ? '🌼 ' + t('finished') : t('touch_num', { n: want + 1 }); else n.textContent = erase ? t('tool_eraser') : nameOf(ui.colour + ui.pat);
  }
  function bar() {
    if (!pic) return; const big = view.w < 399, end = full(fills);
    icons($('btn-back'), 'back', 'pics', true); icons($('btn-zoom'), big ? 'whole' : 'bigger', big ? 'zoom_out' : 'zoom_in'); icons($('btn-undo'), 'undo', 'undo'); icons($('btn-redo'), 'redo', 'redo'); icons($('btn-more'), 'more', 'more_h');
    $('btn-undo').disabled = !H.undo.length; $('btn-redo').disabled = !H.redo.length; $('btn-back').classList.toggle('cb-glow', end && ui.mode === 'free'); $('btn-more').classList.toggle('cb-glow', end && ui.mode === 'free'); $('paper').classList.toggle('cb-big', big);
    acts.querySelector('#act-restart').disabled = !begun(fills);
  }
  const swatch = (c) => `<svg viewBox="0 0 34 34" width="34" height="34" aria-hidden="true"><defs>${c.length === 7 ? pattern('cbpen' + c[6], c) : ''}</defs><rect x="2" y="2" width="30" height="30" rx="9" fill="${c.length === 7 ? 'url(#cbpen' + c[6] + ')' : '#' + c}" stroke="currentColor" stroke-opacity=".4" stroke-width="1.500"/></svg>`;
  const ERASER = '<svg viewBox="0 0 34 34" width="34" height="34" aria-hidden="true"><g transform="rotate(-38 17 17)"><rect x="4" y="10" width="26" height="14" rx="4" fill="#ff8fb3" stroke="#1d1a26" stroke-width="1.600"/><path d="M13 10h13a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H13z" fill="#e8ecf2" stroke="#1d1a26" stroke-width="1.600"/></g></svg>';
  let own = null;
  function pens() {
    const box = $('pens'); box.hidden = ui.mode === 'num'; if (box.hidden) return;
    if (!own) {
      for (const [k, n] of PATS) box.append(el('button', { type: 'button', class: 'cb-pen', id: 'pen-' + n, 'data-k': k, onclick: () => { ui.pat = k; erase = false; note = null; pens(); palette(); say(); keepUi(); } }));
      box.append(el('button', { type: 'button', class: 'cb-pen', id: 'pen-eraser', html: ERASER, onclick: () => { erase = !erase; note = null; pens(); palette(); say(); } }));
      own = el('input', { type: 'color', id: 'pen-own' }); box.append(el('label', { class: 'cb-pen cb-own', id: 'own-box' }, el('span'), own));
      const take = (h) => { ui.own = h; ui.colour = h; erase = false; note = null; pens(); palette(); say(); keepUi(); };
      own.addEventListener('click', () => take(ui.own || own.value.slice(1))); own.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(own.value)) take(own.value.slice(1).toLowerCase()); });
    }
    PATS.forEach(([k, n]) => { const b = $('pen-' + n); b.innerHTML = swatch(ui.colour + k); b.setAttribute('aria-label', t('pat_' + n)); b.title = t('pat_' + n); b.setAttribute('aria-pressed', !erase && ui.pat === k); });
    const e = $('pen-eraser'); e.setAttribute('aria-label', t('tool_eraser')); e.title = t('tool_eraser'); e.setAttribute('aria-pressed', erase);
    if (own.value !== '#' + (ui.own || '7a5cff')) own.value = '#' + (ui.own || '7a5cff'); own.setAttribute('aria-label', t('own')); $('own-box').title = t('own'); $('own-box').classList.toggle('cb-on', !erase && !!ui.own && ui.colour === ui.own);
    $('own-box').firstChild.style.cssText = `width:32px;height:32px;border-radius:50%;background:radial-gradient(circle,${ui.own ? '#' + ui.own : '#fff'} 0 45%,transparent 47%),conic-gradient(#e5322d,#ffd91f,#2fa84f,#1fc0b5,#2f7fe6,#8a3fc7,#d6249f,#e5322d)`;
  }
  let palFor = '';
  function palette() {
    const box = $('pal'), num = ui.mode === 'num', end = num && full(fills), key = num ? pic.id : 'free'; box.hidden = end; $('end').hidden = !end; box.classList.toggle('cb-nums', num);
    if (end) { finish(); return; }
    if (palFor !== key) { palFor = key; box.replaceChildren(...(num ? pic.used : COLOURS.map((c) => c[1])).map((h, i) => { const b = el('button', { type: 'button', class: 'cb-c', 'data-c': h }, el('b'));
      b.style.setProperty('--c', '#' + h); b.style.setProperty('--i', light(h) > .55 ? INK : '#fff'); b.addEventListener('click', () => choose(num ? i : h)); return b; })); }
    [...box.children].forEach((b, i) => { const h = b.dataset.c, ok = num && doneNum(i), name = t('col_' + NAME[h]), said = num ? t('num_btn', { n: i + 1, c: name }) : name;
      b.setAttribute('aria-pressed', num ? i === want : !erase && ui.colour === h); b.setAttribute('aria-label', said + (ok ? ' · ' + t('st_done') : '')); b.title = said; if (num) b.firstChild.textContent = ok ? '✓' : String(i + 1); b.classList.toggle('cb-ok', ok); });
  }
  function choose(x) { note = null; if (ui.mode === 'num') { want = x; paint(); } else { ui.colour = x; erase = false; pens(); keepUi(); } palette(); say(); }
  const next = () => { const i = PICS.indexOf(pic), r = PICS.slice(i + 1).concat(PICS.slice(0, i)); card(pic); open((r.find((p) => !full(books[ui.mode][p.id])) || r[0]).id, false); };
  function finish() {
    $('end').replaceChildren(...[['end-next', 'next', 'next_pic', next, ' btn-primary'], ['end-save', 'more', 'save_pic', savePic, ''], ['end-again', 'again', 'again_pic', restart, '']].map(([id, i, k, f, c]) => el('button', { type: 'button', class: 'btn' + c, id, html: ic(i), onclick: f }, el('span', { text: t(k) }))));
  }
  $('btn-undo').onclick = () => step(true); $('btn-redo').onclick = () => step(false);

  /* ---------- bigger and smaller ---------- */
  const scale = () => { const r = svg.getBoundingClientRect(); return Math.min(r.width, r.height) / view.w || 1; };
  const spot = (cx, cy) => { const r = svg.getBoundingClientRect(), z = scale(); return { x: view.x + (cx - r.left - (r.width - view.w * z) / 2) / z, y: view.y + (cy - r.top - (r.height - view.w * z) / 2) / z }; };
  function look() { const m = 400 - view.w; view.x = Math.max(0, Math.min(m, view.x)); view.y = Math.max(0, Math.min(m, view.y)); svg.setAttribute('viewBox', [view.x, view.y, view.w, view.w].map((n) => Math.round(n * 100) / 100).join(' ')); }
  function zoom(w, p) { const big = view.w < 399; w = Math.max(100, Math.min(400, w)); const k = w / view.w; view = { x: p.x - (p.x - view.x) * k, y: p.y - (p.y - view.y) * k, w }; look(); if (big !== view.w < 399) bar(); }
  $('btn-zoom').onclick = () => { const q = svg.contains(document.activeElement) ? pic.parts[focus] : { x: 200, y: 200 }; if (view.w < 399) zoom(400, q); else { view = { x: q.x - 91, y: q.y - 91, w: 182 }; look(); bar(); } };

  /* ---------- fingers and mouse ---------- */
  const box = $('paper'), down = new Map(); let pinch = null, spread = 0;
  const gap = () => { const [a, b] = [...down.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, act = (p) => { p.done = true; if (touch(p.part, p.at)) p.put = H.undo[H.undo.length - 1]; };
  box.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || !svg) return; const q = e.target.closest && e.target.closest('[data-p]'), p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, part: q ? +q.dataset.p : -1, at: spot(e.clientX, e.clientY) };
    if (p.part >= 0) { shapes[focus].setAttribute('tabindex', -1); focus = p.part; shapes[focus].setAttribute('tabindex', 0); }
    down.set(e.pointerId, p); try { box.setPointerCapture(e.pointerId); } catch (x) { } if (down.size === 2) spread = gap();
    /* a small child presses and waits: the colour comes without letting go */
    p.timer = setTimeout(() => { if (down.size === 1 && !p.done && !p.dead && view.w > 399 && pic) act(p); }, 160);
  });
  box.addEventListener('pointermove', (e) => {
    const p = down.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (Math.hypot(p.x - p.x0, p.y - p.y0) > 9) p.moved = true;
    if (down.size === 2 && !pinch && Math.abs(gap() - spread) > 22) {
      const [a, b] = [...down.values()]; pinch = { d: gap(), w: view.w, at: spot((a.x + b.x) / 2, (a.y + b.y) / 2) };
      for (const q of down.values()) { q.dead = true; if (q.put && H.undo[H.undo.length - 1] === q.put) { step(true); H.redo.pop(); bar(); keep(); q.put = null; } }
    }
    if (pinch && down.size === 2) { const [a, b] = [...down.values()]; zoom(pinch.w * pinch.d / Math.max(20, gap()), pinch.at); const s = spot((a.x + b.x) / 2, (a.y + b.y) / 2); view.x += pinch.at.x - s.x; view.y += pinch.at.y - s.y; look(); }
    else if (down.size === 1 && p.moved && !p.dead && view.w < 399) { const z = scale(); view.x -= dx / z; view.y -= dy / z; look(); }
  });
  const lift = (e, ok) => { const p = down.get(e.pointerId); if (!p) return; clearTimeout(p.timer); down.delete(e.pointerId); if (down.size < 2) pinch = null; if (ok && pic && !p.done && !p.dead && !(p.moved && view.w < 399)) act(p); };
  box.addEventListener('pointerup', (e) => lift(e, true)); box.addEventListener('pointercancel', (e) => lift(e, false)); box.addEventListener('contextmenu', (e) => e.preventDefault());
  box.addEventListener('wheel', (e) => { if (!e.ctrlKey || !svg) return; e.preventDefault(); zoom(view.w * Math.exp(e.deltaY * .004), spot(e.clientX, e.clientY)); }, { passive: false });

  /* ---------- keyboard ---------- */
  const DIR = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
  function neighbour(p, i, key) {
    const v = DIR[key], a = p.parts[i]; let best = -1, d = 1e9; p.parts.forEach((b, j) => { if (j === i) return; const x = b.x - a.x, y = b.y - a.y, on = x * v[0] + y * v[1], off = Math.abs(x * v[1]) + Math.abs(y * v[0]); if (on < 3 || off > on * 1.5) return; const c = on + off * 1.7; if (c < d) { d = c; best = j; } });
    return best >= 0 ? best : (i + (v[0] + v[1] > 0 ? 1 : p.parts.length - 1)) % p.parts.length;
  }
  function go(i) {
    shapes[focus].setAttribute('tabindex', -1); focus = i; const s = shapes[i], q = pic.parts[i]; s.setAttribute('tabindex', 0);
    if (view.w < 399 && (q.x < view.x + 10 || q.x > view.x + view.w - 10 || q.y < view.y + 10 || q.y > view.y + view.w - 10)) { view.x = q.x - view.w / 2; view.y = q.y - view.w / 2; look(); } s.focus({ preventScroll: true });
  }
  box.addEventListener('focusin', (e) => { const i = e.target.dataset && e.target.dataset.p; if (i === undefined) return; let vis = false; try { vis = e.target.matches(':focus-visible'); } catch (x) { } if (!vis) return; for (const r of ring.children) { r.setAttribute('d', pic.parts[i].d); const k = e.target.getAttribute('clip-path'); if (k) r.setAttribute('clip-path', k); else r.removeAttribute('clip-path'); } ring.removeAttribute('display'); });
  box.addEventListener('focusout', () => { if (ring) ring.setAttribute('display', 'none'); });
  box.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !pic) return; const n = shapes.length;
    if (DIR[e.key]) { e.preventDefault(); go(neighbour(pic, focus, e.key)); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); go(e.key === 'Home' ? 0 : n - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) touch(focus); } else if ((e.key === 'Delete' || e.key === 'Backspace') && ui.mode === 'free') { e.preventDefault(); put(focus, ''); }
  });
  let typed = '', typedAt = 0;
  document.addEventListener('keydown', (e) => {
    if (!pic || document.querySelector('.edu-modal') || /^(TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey) { if (k === 'z' || k === 'y') { e.preventDefault(); step(k === 'z' && !e.shiftKey); } return; }
    if (ui.mode === 'num' && /^[0-9]$/.test(k) && !full(fills)) { typed = Date.now() - typedAt < 800 ? typed + k : k; typedAt = Date.now(); let n = +typed; if (n > pic.used.length) { typed = k; n = +k; } if (n >= 1 && n <= pic.used.length) choose(n - 1); }
    else if ((k === '+' || k === '=') && view.w > 101) zoom(view.w / 1.5, pic.parts[focus]); else if (k === '-' && view.w < 399) zoom(view.w * 1.5, pic.parts[focus]);
  });

  /* ---------- save, share, print ---------- */
  const file = () => 'colouring-book-' + pic.id + '.png';
  const png = () => new Promise((ok, no) => {
    const img = new Image(), s = markup(pic, fills, { size: 2000, box: '-5 -5 410 410' });
    img.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 2000; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 2000, 2000); g.drawImage(img, 0, 0, 2000, 2000); c.toBlob((b) => b ? ok(b) : no(Error('png')), 'image/png'); } catch (e) { no(e); } };
    img.onerror = no; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  });
  const savePic = () => png().then((b) => { EDU.download(file(), b); EDU.toast(t('saved')); }, () => EDU.toast(t('fail')));
  async function sharePic() {
    let b; const name = file(), title = called(pic.id); try { b = await png(); } catch (e) { EDU.toast(t('fail')); return; }
    try { const f = new File([b], name, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); EDU.toast(t('copied_pic'), 4000); return; } catch (e) { }
    EDU.download(name, b); EDU.toast(t('saved'));
  }
  let job = false;
  /* one A4 page for each picture: kind 'colour' = as it is now, 'free' = empty, 'num' = empty with numbers and the list of colours */
  function sheets(list, kind) {
    $('cb-print').replaceChildren(...list.map((p) => { const d = el('div', { class: 'cb-sheet' }), w = kind !== 'colour';
      if (w) d.append(el('p', { class: 'cb-who', text: t('name_line') + ': ______________________________' })); d.insertAdjacentHTML('beforeend', markup(p, w ? blank(p) : books[ui.mode][p.id], { nums: kind === 'num' })); d.append(el('p', { text: called(p.id) }));
      if (kind === 'num') d.append(el('p', { style: { fontSize: '12pt', marginTop: '4mm' }, text: p.used.map((h, i) => ((i + 1) + ' = ' + t('col_' + NAME[h])).replace(/ /g, '\u00a0')).join('  · ') })); return d; }));
    document.documentElement.classList.add('cb-out');
  }
  const print = (list, kind) => { sheets(list, kind); job = true; setTimeout(() => window.print(), 60); };
  window.addEventListener('beforeprint', () => { if (job) return; if (pic) sheets([pic], 'colour'); else document.documentElement.classList.remove('cb-out'); });
  window.addEventListener('afterprint', () => { job = false; });
  function pages() {
    const box = el('div', { class: 'cb-pages' }), go = el('button', { type: 'button', class: 'btn btn-primary', id: 'pages-go' }), chosen = () => [...box.querySelectorAll('input:checked')].map((i) => byId(i.value));
    const count = () => { const n = chosen().length; go.innerHTML = ic('print'); go.append(el('span', { text: t('print') + (n ? ' (' + n + ')' : '') })); go.disabled = !n; };
    for (const p of PICS) { const l = el('label', {}, el('input', { type: 'checkbox', value: p.id, onchange: count })); l.insertAdjacentHTML('beforeend', markup(p, blank(p))); l.append(word(called(p.id))); box.append(l); }
    const set = (v) => { box.querySelectorAll('input').forEach((i) => { i.checked = v; }); count(); };
    const close = EDU.modal(el('div', {}, el('p', { class: 'mb0', text: t('choose_pages') }), box, el('div', { class: 'cb-foot' }, el('button', { type: 'button', class: 'btn', id: 'pages-all', text: t('all'), onclick: () => set(true) }), el('button', { type: 'button', class: 'btn', id: 'pages-none', text: t('none'), onclick: () => set(false) }), go)), { title: t('print_pages') });
    go.onclick = () => { const l = chosen(); close(); print(l, ui.mode); }; count();
  }
  $('btn-pages').onclick = pages;
  const acts = el('div', { class: 'cb-acts' }); let shutMore = null;
  function actions() {
    acts.replaceChildren(...[['act-save', 'more', 'save_pic', savePic], ['act-share', 'share', 'share_pic', sharePic], ['act-print', 'print', 'print_col', () => print([pic], 'colour')], ['act-empty', 'page', 'print_empty', () => print([pic], ui.mode)], ['act-restart', 'again', 'restart', restart]]
      .map(([id, i, k, f]) => el('button', { type: 'button', class: 'btn', id, html: ic(i), onclick: () => { if (shutMore) shutMore(); f(); } }, el('span', { text: t(k) }))));
  }
  $('side').append(acts); $('btn-more').onclick = () => { shutMore = EDU.modal(acts, { title: t('more_h'), onClose: () => { shutMore = null; $('side').append(acts); } }); };

  /* ---------- start ---------- */
  actions(); shelf(); if (ui.open) open(ui.open, false);
  EDU.onLang(() => { actions(); shelf(); if (pic) { pens(); palette(); labels(); bar(); say(); } });
  const again = () => { load(); PICS.forEach(card); };
  window.addEventListener('storage', (e) => { if (e.key === null || /\.colouring-book\.(free|num)$/.test(e.key)) again(); }); window.addEventListener('pageshow', (e) => { if (e.persisted) again(); });
  window.__appTest = { pics: PICS, books, ui, neighbour, markup, pattern, get pic() { return pic; }, get fills() { return fills; }, get want() { return want; }, get view() { return view; }, get hist() { return H; }, get focus() { return focus; } };
})();
