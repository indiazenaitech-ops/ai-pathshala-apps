/* Secret Words (apps/secret-words): the pages. Rules, seeds and links are in engine.js. Everything stays on this device;
   what the captains need travels in their link, after the #, which browsers never send to a server. */
(function () {
  'use strict';
  const S = window.SECRET, t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), store = EDU.store('secret-words'), PICS = window.SECRET_PICS;
  EDU.init({ slug: 'secret-words', title: 'app_title', waKey: 'wa_game' });
  const MARK = ['▲', '●', '–', '✖'], pool = PICS.map((_, i) => i), picPool = pool.filter((i) => PICS[i]);
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), oneOf = (v, list, d) => (list.includes(v) ? v : d), word = (i) => window.APP_CONTENT[EDU.lang].words[i];
  const comma = () => (EDU.lang === 'ur' ? '، ' : ', ');
  const bdi = (s) => '\u2068' + s + '\u2069';   /* a typed name or a word keeps its own direction inside a sentence */

  /* ---------- what is kept ---------- */
  const p0 = obj(store.get('p', null));
  const P = { a: S.text(p0.a, S.NAME_MAX), b: S.text(p0.b, S.NAME_MAX), kind: oneOf(p0.kind, S.KINDS, 'words'), own: String(p0.own || '').slice(0, 8000), timer: oneOf(p0.timer, [0, 1, 2, 3], 0), rounds: oneOf(p0.rounds, [1, 3, 5], 3), way: oneOf(p0.way, ['link', 'room'], 'link') };
  const keep = () => store.set('p', P);
  /* the game is kept folded, so that a look at the saved data does not give the key away */
  function loadGame() {
    const g = obj(EDU.unpack(String(store.get('g', '') || '')));
    try {
      const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
      if (g.v !== 1 || !S.KINDS.includes(g.kind) || !int(g.round, 1, 999) || typeof g.key !== 'string' || typeof g.seed !== 'string' || !int(g.first, 0, 1) || !int(g.turn, 0, 1) || !int(g.rounds, 1, 999) || !int(g.timer, 0, 3)) return null;
      if (!Array.isArray(g.open) || !g.open.every((x) => int(x[0], 0, 24)) || !Array.isArray(g.log) || !Array.isArray(g.score) || !g.score.every((x) => int(x, 0, 999)) || !Array.isArray(g.names) || !Array.isArray(g.hist)) return null;
      if (g.kind === 'own' && !(Array.isArray(g.all) && g.all.length >= S.SIZE)) return null;
      return g;
    } catch (e) { return null; }
  }
  let G = loadGame(), K = null, cells = null;   /* the game, its key and its 25 places */
  const keepG = () => (G ? store.set('g', EDU.pack(G)) : store.remove('g'));
  const nameOf = (names, i) => names[i] || t(i ? 'team_b' : 'team_a'), team = (i) => nameOf(G.names, i), tag = (i) => MARK[i] + ' ' + bdi(team(i));
  /* places of a round: [{ i: number of the word } or { w: own word }] */
  const places = (g) => (g.kind === 'own' ? (g.list || S.board(g.all.length, g.seed, g.round).map((i) => g.all[i])).map((w) => ({ w })) : S.board(g.kind === 'pics' ? picPool.length : pool.length, g.seed, g.round).map((i) => ({ i: g.kind === 'pics' ? picPool[i] : i })));
  const label = (c) => (c.w !== undefined ? c.w : word(c.i));
  function deal() { K = G ? S.key(G.key, G.first) : null; cells = G ? places(G) : null; }
  deal();

  /* ---------- one tile, and words made to fit their tile ---------- */
  function tile(c, tagName, kind) {
    return el(tagName, tagName === 'button' ? { class: 'tile', type: 'button' } : { class: 'tile' }, kind === 'pics' ? el('span', { class: 'e', 'aria-hidden': 'true', text: PICS[c.i] }) : null, el('span', { class: 'w no-i18n', dir: 'auto', text: label(c) }));
  }
  function mark(b, o, late) { b.classList.add('o' + o); if (late) b.classList.add('late'); b.append(el('span', { class: 's', 'aria-hidden': 'true', text: MARK[o] })); }
  /* a word too long for a small tile goes on two or three lines with a hyphen, cut between letters: never inside a joined
     letter, and no line starts with a bare consonant. ways() gives every such cut into n parts. */
  const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null, SHY = '\u00ad';
  function ways(s, n) {
    if (!seg || /[\u0600-\u06ff ]/.test(s)) return [];
    const p = []; for (const x of seg.segment(s)) { const c = x.segment; if (p.length && (/[\u094d\u09cd\u0a4d\u0acd\u0b4d\u0c4d\u0ccd\u0d4d]\u200d?$/.test(p[p.length - 1]) || /^.\u0bcd$|^[\u0d7a-\u0d7f]$/.test(c) || (p.length === 1 && /^.\u0bcd$/.test(p[0])))) p[p.length - 1] += c; else p.push(c); }
    const out = [], lat = /^[\u0000-\u024f]+$/.test(s) ? 3 : 1, go = (from, parts) => { const last = parts.length === n - 1; for (let i = last ? p.length : from + lat; i <= p.length; i++) { if (i - from < lat) return; const q = parts.concat(p.slice(from, i).join('')); if (last) out.push(q.join(SHY)); else go(i, q); } };
    if (p.length <= 24) go(0, []); return out;
  }
  function fit(grid) {
    const tiles = [...grid.children]; if (!tiles.length || !tiles[0].clientWidth) return;
    const w = tiles[0].clientWidth, h = tiles[0].clientHeight, pic = !!grid.querySelector('.e'), row = pic && w > 170 && w > h * 2, icon = row ? Math.min(h * .62, w * .3) : Math.min(w * .5, h * .46);
    const top = Math.max(11, Math.min(pic && !row ? w * .17 : row ? w * .13 : w * .21, pic && !row ? h * .2 : h * .4, 46)), room = w - (w > 100 ? 14 : 5) - (row ? icon * 1.35 + 34 : 0), W = tiles.map((x) => x.querySelector('.w'));
    grid.querySelectorAll('.e').forEach((e) => { e.style.fontSize = icon + 'px'; }); grid.classList.toggle('wide', row);
    W.forEach((x) => { if (x.textContent.includes(SHY)) x.textContent = x.textContent.split(SHY).join(''); x.classList.remove('cut'); x.classList.add('fit'); x.style.fontSize = top + 'px'; });
    const size = (x) => top * room / x.offsetWidth, got = W.map(size);
    W.forEach((x, i) => {
      if (got[i] >= 10.8) return; let best = [got[i], x.textContent]; const raw = best[1];
      for (let n = 2; n < 4 && best[0] < 10.8; n++) ways(raw, n).forEach((c) => { x.textContent = c; const s = size(x); if (s > best[0] + .2) best = [s, c]; });
      got[i] = best[0]; x.textContent = best[1];
    });
    W.forEach((x, i) => { x.classList.remove('fit'); if (got[i] < top) x.style.fontSize = Math.max(9, Math.floor(got[i] * 10) / 10) + 'px'; if (got[i] < 9) x.classList.add('cut'); });
  }
  const refit = () => document.querySelectorAll('.board').forEach(fit);
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => requestAnimationFrame(refit)); ro.observe($('board')); ro.observe($('peek')); } else addEventListener('resize', refit);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refit);
  /* arrow keys walk over a board */
  document.addEventListener('keydown', (e) => {
    const b = e.target.closest && e.target.closest('.board > button'), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[e.key]; if (!b || !d) return;
    const all = [...b.parentNode.children], i = all.indexOf(b), n = i + d; if (n < 0 || n > 24 || (Math.abs(d) === 1 && Math.floor(n / 5) !== Math.floor(i / 5))) return; e.preventDefault(); all[n].focus();
  });
  const legend = (names) => [nameOf(names, 0), nameOf(names, 1), t('plain'), t('trap')].map((s, i) => el('li', {}, el('span', { class: 'dot o' + i, 'aria-hidden': 'true', text: MARK[i] }), el('span', { class: i < 2 ? 'no-i18n' : '', text: s })));

  /* ---------- the page behind a link: a captain's key, or the words only ---------- */
  function peek() {
    const h = location.hash, on = /^#[cb]=/.test(h); $('peek').hidden = !on; if (!on) return false;
    $('setup').hidden = true; $('play').hidden = true;
    const g = S.read(h), home = el('button', { class: 'btn', type: 'button', id: 'home', text: t('own_game') });
    home.onclick = () => { history.pushState(null, '', location.pathname + location.search); draw(); scrollTo(0, 0); };
    if (!g) { $('peek').replaceChildren(el('p', { class: 'callout warning', id: 'bad', text: t('bad_link') }), home); return true; }
    const id = S.hash(h).toString(36), all = obj(store.get('x', null)), gone = new Set((Array.isArray(all[id]) ? all[id] : []).filter((x) => x >= 0 && x < 25)), key = g.captain ? S.key(g.key, g.first) : null, at = places(g), grid = el('div', { class: 'board', role: 'group', 'aria-label': t('board_l') }), rest = el('p', { class: 'center', id: 'rest', 'aria-live': 'polite' });
    const count = () => { if (!key) return; const n = [0, 0]; key.forEach((o, i) => { if (o < 2 && !gone.has(i)) n[o]++; }); rest.textContent = [0, 1].map((i) => MARK[i] + ' ' + bdi(nameOf(g.names, i)) + ': ' + t('left', { n: n[i] })).join('  ·  '); };
    at.forEach((c, i) => {
      const b = tile(c, 'button', g.kind); if (key) { mark(b, key[i]); b.setAttribute('aria-label', label(c) + ', ' + (key[i] < 2 ? nameOf(g.names, key[i]) : t(key[i] === 2 ? 'plain' : 'trap'))); }
      const show = () => { b.classList.toggle('gone', gone.has(i)); b.setAttribute('aria-pressed', String(gone.has(i))); }; show();
      b.onclick = () => { if (gone.has(i)) gone.delete(i); else gone.add(i); show(); count(); const o = obj(store.get('x', null)), n = {}; delete o[id]; n[id] = [...gone]; Object.keys(o).slice(0, 5).forEach((k) => { n[k] = o[k]; }); store.set('x', n); };
      grid.append(b);
    });
    count();
    if (key) $('peek').replaceChildren(el('h2', {}, '🗝️ ' + t('c_h', { n: g.round })), el('p', { class: 'callout danger', id: 'secret', text: '⚠️ ' + t('c_warn') }), el('p', { text: MARK[g.first] + ' ' + t('c_start', { team: bdi(nameOf(g.names, g.first)) }) + ' ' + t('c_tip', { word: bdi(label(at[key.indexOf(3)])) }) }), el('ul', { class: 'legend' }, legend(g.names)), grid, rest, el('p', { class: 'muted small', text: t('c_tap') }), home);
    else $('peek').replaceChildren(el('h2', { text: t('b_h', { n: g.round }) }), el('p', { class: 'callout', id: 'note', text: t('b_note') }), grid, home);
    fit(grid); return true;
  }

  /* ---------- before the game ---------- */
  function err(k, v) { $('err').hidden = !k; $('err').textContent = k ? t(k, v) : ''; err.last = k ? [k, v] : null; }
  function drawSetup() {
    document.querySelectorAll('[data-set]').forEach((s) => { const k = s.dataset.set; s.querySelectorAll('button').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.v === String(P[k]))); if (k === 'timer' && b.dataset.v !== '0') b.textContent = t('min', { n: b.dataset.v }); }); });
    $('own').hidden = P.kind !== 'own'; $('own-n').textContent = t('own_n', { n: S.words(P.own).length }); $('na').placeholder = t('team_a'); $('nb').placeholder = t('team_b'); if (err.last) err(...err.last);
  }
  document.querySelectorAll('[data-set] button').forEach((b) => { b.onclick = () => { const k = b.parentNode.dataset.set; P[k] = k === 'timer' || k === 'rounds' ? Number(b.dataset.v) : b.dataset.v; keep(); err(); if (G) drawCap(); drawSetup(); }; });
  [['na', 'a'], ['nb', 'b']].forEach(([i, k]) => { $(i).value = P[k]; $(i).oninput = () => { P[k] = S.text($(i).value, S.NAME_MAX); keep(); err(); }; });
  $('list').value = P.own; $('list').oninput = () => { P.own = $('list').value; keep(); err(); drawSetup(); };
  $('setup').onsubmit = (e) => {
    e.preventDefault(); const names = [P.a, P.b], all = P.kind === 'own' ? S.words(P.own) : null;
    if (nameOf(names, 0).toLowerCase() === nameOf(names, 1).toLowerCase()) { err('e_same'); $('nb').focus(); return; }
    if (all && all.length < S.SIZE) { err('e_own', { n: all.length }); $('list').focus(); return; }
    err(); G = { v: 1, kind: P.kind, seed: S.newSeed(), all, names, timer: P.timer, rounds: P.rounds, score: [0, 0], round: 0 };
    nextRound(Math.random() < .5 ? 0 : 1); scrollTo(0, 0);
  };
  function nextRound(first) {
    G.round++; if (G.round > G.rounds) G.rounds = G.round;
    Object.assign(G, { key: S.newSeed(), first, turn: first, clue: null, used: 0, open: [], log: [], win: null, hist: [], cap: 1, tm: null }); G.tm = clockNew();
    sel = -1; say = null; edit = false; deal(); keepG(); $('cap').open = true; draw();
  }

  /* ---------- the clock of one turn ---------- */
  const clockNew = () => (G.timer ? { ms: G.timer * 60000, end: 0 } : null), msLeft = () => (G.tm.end ? Math.max(0, G.tm.end - Date.now()) : G.tm.ms);
  function run(on) { if (!G.tm) return; if (on) { if (G.tm.ms <= 0) G.tm.ms = G.timer * 60000; G.tm.end = Date.now() + G.tm.ms; } else { G.tm.ms = msLeft(); G.tm.end = 0; } }
  function drawClock() {
    if (!G || !G.tm) { $('clock').hidden = true; return; }
    $('clock').hidden = !!G.win; const s = Math.ceil(msLeft() / 1000), up = s <= 0;
    if (up && G.tm.end) { G.tm.ms = 0; G.tm.end = 0; keepG(); say = { k: 'time_p' }; drawSay(); }
    $('time').classList.toggle('up', up); $('time').textContent = up ? '⏰ ' + t('time_up') : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); $('tick').hidden = up; $('tick').textContent = G.tm.end ? '⏸ ' + t('pause') : '▶ ' + t(G.tm.ms < G.timer * 60000 ? 'resume' : 'start');
  }
  setInterval(() => { if (G && G.tm && G.tm.end && !$('play').hidden) drawClock(); }, 250);
  $('tick').onclick = () => { run(!G.tm.end); keepG(); drawClock(); };

  /* ---------- the game ---------- */
  let sel = -1, selAt = 0, say = null, edit = false, shown = '';
  const remember = () => { G.hist.push(JSON.stringify([G.open, G.turn, G.clue, G.used, G.log, G.win, G.score])); if (G.hist.length > 30) G.hist.shift(); };
  const closeCap = () => { if (G.cap) { G.cap = 0; $('cap').open = false; } };
  function tap(i) {
    if (G.win || G.open.some((x) => x[0] === i)) return;
    if (sel !== i) { sel = i; selAt = Date.now(); drawBoard(); $('board').children[i].focus(); return; }
    if (Date.now() - selAt < 300) return;   /* a double tap by accident does not open a word */
    const me = G.turn; remember(); const what = S.reveal(G, K, i); sel = -1; closeCap(); say = { k: 'r_' + what, i, o: K[i] };
    if (G.win) run(false); else if (G.turn !== me) { G.tm = clockNew(); edit = false; }
    keepG(); draw(i); const b = $('board').children[i]; if (b) b.focus({ preventScroll: true });
  }
  $('end').onclick = () => { remember(); S.pass(G); G.tm = clockNew(); sel = -1; say = null; edit = false; keepG(); draw(); };
  $('undo').onclick = () => { const h = G.hist.pop(); if (!h) return;[G.open, G.turn, G.clue, G.used, G.log, G.win, G.score] = JSON.parse(h); sel = -1; say = null; edit = false; if (G.tm && !G.tm.end) G.tm = G.tm.ms > 0 ? G.tm : clockNew(); keepG(); draw(); };
  function ask(title, yes, act) { const b = el('button', { class: 'btn btn-primary', type: 'button', id: 'm-yes', text: yes }), c = el('button', { class: 'btn', type: 'button', text: t('cancel') }), done = EDU.modal([el('p', { text: t('new_q') }), el('div', { class: 'acts' }, b, c)], { title }); b.onclick = () => { done(); act(); }; c.onclick = () => done(); b.focus(); }
  const over = () => { if (document.fullscreenElement) EDU.fullscreen(); G = null; deal(); keepG(); draw(); scrollTo(0, 0); };
  $('fresh').onclick = () => { if (G.win && G.round >= G.rounds) over(); else ask(t('new_g'), t('new_g'), over); };

  function drawSay() {
    const w = say && say.i !== undefined ? bdi(label(cells[say.i])) : ''; let s = '';
    if (say) s = say.k === 'r_win' ? '' : t(say.k, { word: w, team: say.o < 2 ? tag(say.o) : '' });
    $('say').textContent = s;
  }
  function drawBoard(flip) {
    const open = new Map(G.open), busy = document.activeElement && document.activeElement.closest('#board') ? [...$('board').children].indexOf(document.activeElement) : -1;
    $('board').replaceChildren(...cells.map((c, i) => {
      const seen = open.has(i), b = tile(c, 'button', G.kind);
      if (seen || G.win) { mark(b, K[i], !seen); b.setAttribute('aria-label', label(c) + ', ' + (K[i] < 2 ? team(K[i]) : t(K[i] === 2 ? 'plain' : 'trap'))); b.setAttribute('aria-disabled', 'true'); b.style.cursor = 'default'; }
      else if (sel === i) { b.classList.add('sel'); b.setAttribute('aria-pressed', 'true'); b.append(el('span', { class: 'again', text: t('tap_again') })); }
      if (flip === i) b.classList.add('flip'); b.onclick = () => tap(i); return b;
    }));
    fit($('board')); if (busy >= 0) $('board').children[busy].focus({ preventScroll: true });
  }
  function drawHead() {
    const box = $('head'); $('warn').hidden = true;
    if (G.win) {
      const w = G.win.t, last = G.round >= G.rounds, tie = G.score[0] === G.score[1], best = G.score[0] > G.score[1] ? 0 : 1, next = el('button', { class: 'btn btn-primary', type: 'button', id: 'next', text: t(last ? 'more_r' : 'next_r') }), res = el('button', { class: 'btn', type: 'button', id: 'copy-r', text: t('copy_r') });
      next.onclick = () => { if (document.fullscreenElement) EDU.fullscreen(); /* the new captain's link is not on the full screen */ nextRound(1 - G.first); scrollTo(0, 0); }; res.onclick = () => EDU.copy(t('res', { n: G.round, a: MARK[0] + ' ' + team(0), x: G.score[0], b: MARK[1] + ' ' + team(1), y: G.score[1] }));
      if (last) next.classList.remove('btn-primary');
      const again = last ? el('button', { class: 'btn btn-primary', type: 'button', id: 'again', text: t('new_g') }) : null; if (again) again.onclick = over;
      box.replaceChildren(el('div', { class: 'won ' + 'ab'[last && !tie ? best : w] }, el('h2', { text: last && !tie ? '🏆 ' + t('fin', { team: tag(best) }) : '🎉 ' + t('win', { team: tag(w) }) }), el('p', { text: (last && !tie ? t('win', { team: tag(w) }) + ' ' : '') + (G.win.why === 'trap' ? t('win_trap', { team: tag(1 - w) }) : t('win_all')) + ' ' + t('score') + ': ' + bdi(MARK[0] + '\u00a0' + G.score[0]) + ' · ' + bdi(MARK[1] + '\u00a0' + G.score[1]) }), el('div', { class: 'acts' }, again, next, res))); return;
    }
    if (G.clue && !edit) {
      const c = el('button', { class: 'btn btn-sm', type: 'button', id: 'change', text: t('change') }); c.onclick = () => { edit = true; drawHead(); $('cw').focus(); };
      box.replaceChildren(el('div', { class: 'clue' }, el('span', { class: 'said no-i18n', id: 'said', dir: 'auto', text: (G.clue.w || '…') + (G.clue.n ? ' · ' + G.clue.n : '') }), G.clue.n ? el('span', { id: 'guess', text: t('guess_left', { n: G.clue.n + 1 - G.used }) }) : null, c)); drawWarn(); return;
    }
    const w = el('input', { type: 'text', id: 'cw', maxlength: 24, autocomplete: 'off', placeholder: t('clue_p'), 'aria-label': t('clue_l') }), n = el('select', { id: 'cn', 'aria-label': t('num') }, el('option', { value: '0', text: t('num') })), f = el('form', {}, w, n, el('button', { class: 'btn', type: 'submit', id: 'cs', text: t('set') }));
    for (let i = 1; i <= 9; i++) n.append(el('option', { value: String(i), text: String(i) })); if (G.clue) { w.value = G.clue.w; n.value = String(G.clue.n); }
    f.onsubmit = (e) => { e.preventDefault(); const x = S.text(w.value, 24), k = Number(n.value); if (!x && !k) { w.focus(); return; } remember(); S.setClue(G, x, k); edit = false; closeCap(); if (G.tm && !G.tm.end && G.tm.ms > 0) run(true); if (k && G.used >= k + 1) { S.pass(G); G.tm = clockNew(); say = { k: 'r_last' }; } else say = null; keepG(); draw(); };
    box.replaceChildren(el('div', { class: 'clue' }, f));
  }
  function drawWarn() { const low = (s) => s.toLowerCase(), c = G.clue && low(G.clue.w), k = !c ? '' : cells.some((x, i) => low(label(x)) === c && !G.open.some((o) => o[0] === i)) ? 'w_on' : /\s/.test(c) ? 'w_one' : ''; $('warn').hidden = !k; $('warn').textContent = k ? t(k) : ''; }
  function drawCap() {
    const link = EDU.shareUrl() + S.link(Object.assign({}, G, { list: G.kind === 'own' ? cells.map((c) => c.w) : null }), true);
    $('cap-h').textContent = t('cap_h', { n: G.round }); $('by-link').hidden = P.way !== 'link'; $('by-room').hidden = P.way !== 'room'; $('long').hidden = link.length < 480;
    $('wa-c').href = EDU.waLink(t('wa_cap', { n: G.round, url: link })); $('copy-c').onclick = () => EDU.copy(link); $('copy-b').onclick = () => EDU.copy(EDU.shareUrl() + S.link(Object.assign({}, G, { list: G.kind === 'own' ? cells.map((c) => c.w) : null }), false));
  }
  /* one room: the key is on the screen only while a finger, the mouse button or the space key is held down */
  $('look').onclick = () => {
    const grid = el('div', { class: 'board' }), b = el('button', { class: 'btn btn-primary w100 hold', type: 'button', id: 'hold', text: t('hold') });
    const hide = () => { grid.replaceChildren(...cells.map(() => el('div', { class: 'tile', text: '?' }))); }, show = () => { grid.replaceChildren(...cells.map((c, i) => { const x = tile(c, 'div', G.kind); mark(x, K[i]); return x; })); fit(grid); };
    hide(); b.onpointerdown = (e) => { try { b.setPointerCapture(e.pointerId); } catch (x) { } show(); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = b.onblur = hide; b.oncontextmenu = (e) => e.preventDefault();
    b.onkeydown = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); show(); } }; b.onkeyup = hide;
    const away = () => { if (document.hidden) hide(); }; document.addEventListener('visibilitychange', away);
    EDU.modal([el('p', { class: 'mb0', text: MARK[G.first] + ' ' + t('c_start', { team: bdi(team(G.first)) }) + ' ' + t('hold_p') }), grid, el('ul', { class: 'legend' }, legend(G.names)), b], { title: t('cap_h', { n: G.round }), onClose: () => { hide(); document.removeEventListener('visibilitychange', away); } }); b.focus();
  };
  const canFull = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); $('full').hidden = !canFull;
  const fullText = () => { $('full-t').textContent = t(document.fullscreenElement || document.webkitFullscreenElement ? 'full_x' : 'fullscreen'); };
  $('full').onclick = () => EDU.fullscreen(); document.addEventListener('fullscreenchange', () => { fullText(); requestAnimationFrame(refit); });

  function draw(flip) {
    if (peek()) { shown = 'peek'; return; }
    $('setup').hidden = !!G; $('play').hidden = !G; $('rules').hidden = false; drawSetup(); drawEx(); if (!G) { shown = 'setup'; return; }
    if (shown !== 'play') $('cap').open = !!G.cap; shown = 'play';
    const n = S.left(K, G.open);
    [['ta', 0], ['tb', 1]].forEach(([id, i]) => { const x = $(id); x.classList.toggle('on', !G.win && G.turn === i); x.children[0].textContent = tag(i); x.children[1].textContent = n[i]; x.children[1].setAttribute('aria-hidden', 'true'); x.children[2].textContent = t('left', { n: n[i] }) + ' · ' + t('score') + ' ' + G.score[i]; });
    $('round').textContent = t('round_n', { n: G.round, m: G.rounds }); $('turn').hidden = !!G.win; $('turn').textContent = G.win ? '' : t('turn', { team: tag(G.turn) });
    $('end').disabled = !!G.win; $('undo').disabled = !G.hist.length; $('fresh').hidden = !!G.win && G.round >= G.rounds;
    drawHead(); drawBoard(flip); drawSay(); drawClock(); drawCap(); fullText(); $('legend').replaceChildren(...legend(G.names));
    const log = G.log.filter((x) => x.w || x.n || x.o.length); $('log').hidden = !log.length;
    $('log').querySelector('ol').replaceChildren(...log.map((x) => el('li', { class: 'no-i18n' }, el('b', { text: tag(x.t) + ': ' }), bdi((x.w || '…') + (x.n ? ' · ' + x.n : '')), x.o.length ? ' → ' + x.o.map((i) => bdi(label(cells[i])) + ' ' + MARK[K[i]]).join(comma()) : '')));
  }
  /* example clues use the words of the board in the reader's language */
  const EX = [['Umbrella', 'Cloud'], ['Spoon', 'Plate', 'Fridge'], ['Plane', 'Bird', 'Balloon'], ['Banana', 'Lemon'], ['Guitar', 'Flute', 'Drum'], ['Ice cream', 'Snow'], ['Suitcase', 'Ticket', 'Passport'], ['Tractor', 'Cow', 'Wheat']];
  function drawEx() { $('ex').replaceChildren(...EX.map((list, k) => el('li', {}, el('b', { text: t('ex' + (k + 1)) + comma() + list.length }), ': ' + list.map((w) => word(window.APP_CONTENT.en.words.indexOf(w))).join(comma())))); }

  const all = () => { sel = -1; draw(); }; EDU.onLang(all); addEventListener('hashchange', () => { all(); scrollTo(0, 0); }); addEventListener('popstate', all); all();
})();
