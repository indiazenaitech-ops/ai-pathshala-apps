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
  let LV = null;                                 /* a live room is on: { kind: 'host' | 'guest', st, ... }, see the end */
  function loadGame(at) {
    const g = obj(EDU.unpack(String(store.get(at || 'g', '') || '')));
    try {
      const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
      if (g.v !== 1 || !S.KINDS.includes(g.kind) || !int(g.round, 1, 999) || typeof g.key !== 'string' || typeof g.seed !== 'string' || !int(g.first, 0, 1) || !int(g.turn, 0, 1) || !int(g.rounds, 1, 999) || !int(g.timer, 0, 3)) return null;
      if (!Array.isArray(g.open) || !g.open.every((x) => int(x[0], 0, 24)) || !Array.isArray(g.log) || !Array.isArray(g.score) || !g.score.every((x) => int(x, 0, 999)) || !Array.isArray(g.names) || !Array.isArray(g.hist)) return null;
      if (g.kind === 'own' && !(Array.isArray(g.all) && g.all.length >= S.SIZE)) return null;
      return g;
    } catch (e) { return null; }
  }
  let G = loadGame(), K = null, cells = null;   /* the game, its key and its 25 places */
  const keepG = () => { const at = LV ? 'lg' : 'g'; if (G) store.set(at, EDU.pack(G)); else store.remove(at); if (LV) LV.saved(); };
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
    home.onclick = () => { history.pushState(null, '', location.pathname + location.search); route(); scrollTo(0, 0); };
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
    err(); G = { v: 1, kind: P.kind, seed: S.newSeed(), all, names, timer: P.timer, rounds: LV ? 999 : P.rounds, score: [0, 0], round: 0 };
    nextRound(Math.random() < .5 ? 0 : 1); scrollTo(0, 0);
  };
  function nextRound(first) {
    if (LV) LV.bank();
    G.round++; if (G.round > G.rounds) G.rounds = G.round;
    Object.assign(G, { key: LV ? S.secret(first) : S.newSeed(), tn: 0, first, turn: first, clue: null, used: 0, open: [], log: [], win: null, hist: [], cap: 1, tm: null }); G.tm = clockNew(); if (LV) LV.begin();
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
  const remember = () => { G.hist.push(JSON.stringify([G.open, G.turn, G.clue, G.used, G.log, G.win, G.score, G.tn])); if (G.hist.length > 30) G.hist.shift(); };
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
  $('undo').onclick = () => { const h = G.hist.pop(); if (!h) return;[G.open, G.turn, G.clue, G.used, G.log, G.win, G.score, G.tn] = JSON.parse(h); if (LV) G.ck = LV.key(); sel = -1; say = null; edit = false; if (G.tm && !G.tm.end) G.tm = G.tm.ms > 0 ? G.tm : clockNew(); keepG(); draw(); };
  function ask(title, yes, act) { const b = el('button', { class: 'btn btn-primary', type: 'button', id: 'm-yes', text: yes }), c = el('button', { class: 'btn', type: 'button', text: t('cancel') }), done = EDU.modal([el('p', { text: t(LV ? 'live_new_q' : 'new_q') }), el('div', { class: 'acts' }, b, c)], { title }); b.onclick = () => { done(); act(); }; c.onclick = () => done(); b.focus(); }
  const over = () => { if (document.fullscreenElement) EDU.fullscreen(); if (LV) LV.bank(); G = null; deal(); keepG(); draw(); scrollTo(0, 0); };
  $('fresh').onclick = () => { if (G.win && (LV || G.round >= G.rounds)) over(); else ask(t('new_g'), t('new_g'), over); };

  function drawSay() {
    const w = say && say.i !== undefined ? bdi(label(cells[say.i])) : ''; let s = '';
    if (say) s = say.k === 'r_win' ? '' : t(say.k, { word: w, team: say.o < 2 ? tag(say.o) : '' });
    $('say').textContent = s;
  }
  function drawBoard(flip) {
    const votes = LV ? LV.votes() : null, open = new Map(G.open), busy = document.activeElement && document.activeElement.closest('#board') ? [...$('board').children].indexOf(document.activeElement) : -1;
    $('board').replaceChildren(...cells.map((c, i) => {
      const seen = open.has(i), b = tile(c, 'button', G.kind);
      if (seen || G.win) { mark(b, K[i], !seen); b.setAttribute('aria-label', label(c) + ', ' + (K[i] < 2 ? team(K[i]) : t(K[i] === 2 ? 'plain' : 'trap'))); b.setAttribute('aria-disabled', 'true'); b.style.cursor = 'default'; }
      else if (sel === i) { b.classList.add('sel'); b.setAttribute('aria-pressed', 'true'); b.append(el('span', { class: 'again', text: t('tap_again') })); }
      if (votes && votes.has(i)) { b.append(el('span', { class: 'v', 'aria-hidden': 'true', text: '💬 ' + votes.get(i).length })); b.setAttribute('aria-label', label(c) + ', ' + t('live_votes') + ' ' + votes.get(i).join(comma())); }
      if (flip === i) b.classList.add('flip'); b.onclick = () => tap(i); return b;
    }));
    fit($('board')); if (busy >= 0) $('board').children[busy].focus({ preventScroll: true });
  }
  function giveClue(x, k) { remember(); S.setClue(G, x, k); edit = false; closeCap(); if (G.tm && !G.tm.end && G.tm.ms > 0) run(true); if (k && G.used >= k + 1) { S.pass(G); G.tm = clockNew(); say = { k: 'r_last' }; } else say = null; keepG(); draw(); }
  function drawHead() {
    const box = $('head'); $('warn').hidden = true;
    if (G.win) {
      const w = G.win.t, last = !LV && G.round >= G.rounds, tie = G.score[0] === G.score[1], best = G.score[0] > G.score[1] ? 0 : 1, next = el('button', { class: 'btn btn-primary', type: 'button', id: 'next', text: t(last ? 'more_r' : 'next_r') }), res = el('button', { class: 'btn', type: 'button', id: 'copy-r', text: t('copy_r') });
      next.onclick = () => { if (document.fullscreenElement) EDU.fullscreen(); /* the new captain's link is not on the full screen */ nextRound(1 - G.first); scrollTo(0, 0); }; res.onclick = () => EDU.copy(t('res', { n: G.round, a: MARK[0] + ' ' + team(0), x: G.score[0], b: MARK[1] + ' ' + team(1), y: G.score[1] }));
      if (last) next.classList.remove('btn-primary');
      const again = last ? el('button', { class: 'btn btn-primary', type: 'button', id: 'again', text: t('new_g') }) : null; if (again) again.onclick = over;
      box.replaceChildren(el('div', { class: 'won ' + 'ab'[last && !tie ? best : w] }, el('h2', { text: last && !tie ? '🏆 ' + t('fin', { team: tag(best) }) : '🎉 ' + t('win', { team: tag(w) }) }), el('p', { text: (last && !tie ? t('win', { team: tag(w) }) + ' ' : '') + (G.win.why === 'trap' ? t('win_trap', { team: tag(1 - w) }) : t('win_all')) + (LV ? '' : ' ' + t('score') + ': ' + bdi(MARK[0] + '\u00a0' + G.score[0]) + ' · ' + bdi(MARK[1] + '\u00a0' + G.score[1])) }), el('div', { class: 'acts' }, again, next, LV ? null : res))); return;
    }
    if (G.clue && !edit) {
      const c = el('button', { class: 'btn btn-sm', type: 'button', id: 'change', text: t('change') }); c.onclick = () => { edit = true; drawHead(); $('cw').focus(); };
      box.replaceChildren(el('div', { class: 'clue' }, el('span', { class: 'said no-i18n', id: 'said', dir: 'auto', text: (G.clue.w || '…') + (G.clue.n ? ' · ' + G.clue.n : '') }), G.clue.n ? el('span', { id: 'guess', text: t('guess_left', { n: G.clue.n + 1 - G.used }) }) : null, c)); drawWarn(); return;
    }
    const w = el('input', { type: 'text', id: 'cw', maxlength: 24, autocomplete: 'off', placeholder: t('clue_p'), 'aria-label': t('clue_l') }), n = el('select', { id: 'cn', 'aria-label': t('num') }, el('option', { value: '0', text: t('num') })), f = el('form', {}, w, n, el('button', { class: 'btn', type: 'submit', id: 'cs', text: t('set') }));
    for (let i = 1; i <= 9; i++) n.append(el('option', { value: String(i), text: String(i) })); if (G.clue) { w.value = G.clue.w; n.value = String(G.clue.n); }
    f.onsubmit = (e) => { e.preventDefault(); const x = S.text(w.value, 24), k = Number(n.value); if (!x && !k) { w.focus(); return; } giveClue(x, k); };
    box.replaceChildren(...(LV ? [el('p', { class: 'center small', id: 'lwait', text: t('live_clue_wait', { team: tag(G.turn) }) + ' ' + t('live_clue_host') })] : []), el('div', { class: 'clue' }, f));
  }
  function drawWarn() { const low = (s) => s.toLowerCase(), c = G.clue && low(G.clue.w), k = !c ? '' : cells.some((x, i) => low(label(x)) === c && !G.open.some((o) => o[0] === i)) ? 'w_on' : /\s/.test(c) ? 'w_one' : ''; $('warn').hidden = !k; $('warn').textContent = k ? t(k) : ''; }
  function drawCap() {
    if (LV) return;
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
    EDU.modal([el('p', { class: 'mb0', text: MARK[G.first] + ' ' + t('c_start', { team: bdi(team(G.first)) }) + ' ' + t('hold_p') }), grid, el('ul', { class: 'legend' }, legend(G.names)), b], { title: t('cap_h', { n: LV ? G.no : G.round }), onClose: () => { hide(); document.removeEventListener('visibilitychange', away); } }); b.focus();
  };
  const canFull = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); $('full').hidden = !canFull;
  const fullText = () => { $('full-t').textContent = t(document.fullscreenElement || document.webkitFullscreenElement ? 'full_x' : 'fullscreen'); };
  $('full').onclick = () => EDU.fullscreen(); document.addEventListener('fullscreenchange', () => { fullText(); requestAnimationFrame(refit); });

  function draw(flip) {
    if (peek()) { shown = 'peek'; return; }
    const off = !!LV && !LV.st; $('setup').hidden = !!G || off || !!(LV && !LV.st.room.live); $('play').hidden = !G || off; $('rules').hidden = false; drawSetup(); drawEx(); if (LV && LV.st) LV.side(); if (!G || off) { shown = 'setup'; return; }
    if (shown !== 'play') $('cap').open = !!G.cap; shown = 'play';
    const n = S.left(K, G.open);
    [['ta', 0], ['tb', 1]].forEach(([id, i]) => { const x = $(id); x.classList.toggle('on', !G.win && G.turn === i); x.children[0].textContent = tag(i); x.children[1].textContent = n[i]; x.children[1].setAttribute('aria-hidden', 'true'); x.children[2].textContent = t('left', { n: n[i] }) + (LV ? '' : ' · ' + t('score') + ' ' + G.score[i]); });
    $('round').textContent = LV ? t('b_h', { n: G.no }) : t('round_n', { n: G.round, m: G.rounds }); $('turn').hidden = !!G.win; $('turn').textContent = G.win ? '' : t('turn', { team: tag(G.turn) });
    $('end').disabled = !!G.win; $('undo').disabled = !G.hist.length; $('fresh').hidden = !!G.win && G.round >= G.rounds;
    drawHead(); drawBoard(flip); drawSay(); drawClock(); drawCap(); fullText(); $('legend').replaceChildren(...legend(G.names));
    const log = G.log.filter((x) => x.w || x.n || x.o.length); $('log').hidden = !log.length;
    $('log').querySelector('ol').replaceChildren(...log.map((x) => el('li', { class: 'no-i18n' }, el('b', { text: tag(x.t) + ': ' }), bdi((x.w || '…') + (x.n ? ' · ' + x.n : '')), x.o.length ? ' → ' + x.o.map((i) => bdi(label(cells[i])) + ' ' + MARK[K[i]]).join(comma()) : '')));
  }
  /* example clues use the words of the board in the reader's language */
  const EX = [['Umbrella', 'Cloud'], ['Spoon', 'Plate', 'Fridge'], ['Plane', 'Bird', 'Balloon'], ['Banana', 'Lemon'], ['Guitar', 'Flute', 'Drum'], ['Ice cream', 'Snow'], ['Suitcase', 'Ticket', 'Passport'], ['Tractor', 'Cow', 'Wheat']];
  function drawEx() { $('ex').replaceChildren(...EX.map((list, k) => el('li', {}, el('b', { text: t('ex' + (k + 1)) + comma() + list.length }), ': ' + list.map((w) => word(window.APP_CONTENT.en.words.indexOf(w))).join(comma())))); }

  /* ================= live: one room. Everybody sees the board (pub), the two captains get the key as their card (api.deal), the host opens the words =================
     pub: { teams, n: [typed names], r: round in this room, kind, s: seed of the words, w: round of that seed, list: own words, f: first team, t: team on turn, tn: turn,
            c: clue, u: used tries, o: [[place, owner]], l: log, win, k: the key once the round is over, tm: { e: end } or { m: ms left } }
     steps: c<round>t<turn> = the captain's clue { w, n }, s<round>t<turn>n<0..2> = a word somebody suggests (its place).  card: { r: round, k: key } or { r, out: 1 } */
  const SUGG = 3, WON = 10, TEAMS = [0, 1], cnow = () => (window.EDUCloud ? window.EDUCloud.now() : Date.now()), rt = (k, v) => window.EDURoomUI.tr(k, v), json = (x) => JSON.stringify(x);
  const clueKey = (r, tn) => 'c' + r + 't' + tn, suggKey = (r, tn, i) => 's' + r + 't' + tn + 'n' + i, isInt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
  const scored = (b) => !!b && (Array.isArray(b.rows) || Array.isArray(b.teams));
  function readClue(v) { v = obj(v); const w = S.text(v.w, 24); return w && isInt(v.n, 1, 9) ? { w, n: v.n } : null; }
  const LIVE_BOX = ['lv', 'lcaps', 'lafter'];
  function stopLive() { if (!LV) return; const x = LV; LV = null; if (x.ui) x.ui.stop(); clearTimeout(x.wait); LIVE_BOX.forEach((i) => { $(i).replaceChildren(); $(i).hidden = true; }); document.body.classList.remove('sw-live'); G = loadGame(); sel = -1; say = null; edit = false; deal(); }
  function outOfLive() { store.set('live', false); stopLive(); shown = ''; route(); scrollTo(0, 0); }
  function startLive(kind) {
    const me = LV = { kind, st: null }; G = null; sel = -1; say = null; edit = false; deal(); $('lv').hidden = false; document.body.classList.add('sw-live');
    EDULive.open($('lv'), () => { if (LV === me) (kind === 'host' ? hostLive : guestLive)(me); }, kind === 'host' ? outOfLive : null);
  }
  /* "How do you want to play?" (shared/play.js): on a call the captains get a link, in one room they look at this screen; both can still be changed after Start */
  const wayTo = (w) => () => { P.way = w; keep(); drawSetup(); };
  EDUPlay({ box: $('ways'), ways: [{ id: 'call', pick: wayTo('link') }, { id: 'lead', pick: wayTo('room') }, { id: 'live', dom: 'live', pick: () => { store.set('live', true); route(); scrollTo(0, 0); } }], now: () => (P.way === 'room' ? 'lead' : 'call') });

  function hostLive(me) {
    const place = el('div'), score = el('div'); let api = null, box = null, gave = {}, sentJ = '', tries = 0, capsSig = '', seenSig = '', tmE = null, L;
    const blank = () => ({ no: 0, done: [], was: {}, pick: [null, null] }), keepL = () => store.set('lx', L);
    L = Object.assign(blank(), obj(store.get('lx', null))); if (!isInt(L.no, 0, 99999) || !Array.isArray(L.done) || !Array.isArray(L.pick)) L = blank(); L.was = obj(L.was);
    G = loadGame('lg'); if (G && (!/^[0-3]{25}$/.test(G.key) || !isInt(G.no, 1, 99999) || !Array.isArray(G.caps) || !Array.isArray(G.seen))) G = null; deal();
    const inTeam = (i) => me.st.people.filter((p) => p.team === i), capOf = (i) => (G && G.caps[i] && inTeam(i).find((p) => p.id === G.caps[i])) || null;
    /* the next captain: the one the host picked, else whoever has been captain least often, first come first */
    function pickOf(i) { const l = inTeam(i), x = L.pick[i]; if (x === '') return ''; if (x && l.some((p) => p.id === x)) return x; return l.length ? l.reduce((a, p) => ((L.was[p.id] || 0) < (L.was[a.id] || 0) ? p : a)).id : ''; }
    const typed = () => (G ? G.names : [P.a, P.b]);

    /* ---- what goes out: one write for one change of the board, quick taps together ---- */
    function clockPub() {
      if (!G.tm) return null; const old = obj(obj(me.st.room.pub).tm).e; if (!G.tm.end) return G.tm.ms <= 0 && (tmE || old) ? { e: tmE ? tmE.e : old } : { m: G.tm.ms };
      if (!tmE || tmE.src !== G.tm.end) { const e = Math.round(G.tm.end + cnow() - Date.now()); tmE = { src: G.tm.end, e: Math.abs(e - old) < 1500 ? old : e }; } return { e: tmE.e };
    }
    function news() {
      const n = typed(), pub = { teams: TEAMS.map((i) => MARK[i] + ' ' + nameOf(n, i)), n }; if (!G) return { pub, ask: [] };
      Object.assign(pub, { r: G.no, kind: G.kind, s: G.kind === 'own' ? '' : G.seed, w: G.round, list: G.kind === 'own' ? cells.map((c) => c.w) : null, f: G.first, t: G.turn, tn: G.tn, c: G.clue, u: G.used, o: G.open.map((x) => [x[0], K[x[0]]]), l: G.log.map((x) => ({ t: x.t, w: x.w, n: x.n, o: x.o })), win: G.win, k: G.win ? G.key : null, tm: G.win ? null : clockPub() });
      return { pub, ask: G.win ? [] : [clueKey(G.no, G.tn)].concat(Array.from({ length: SUGG }, (_, i) => suggKey(G.no, G.tn, i))) };
    }
    const there = () => json({ pub: me.st.room.pub, ask: me.st.room.ask });
    function push() {
      clearTimeout(me.wait); me.wait = setTimeout(() => {
        if (LV !== me || !me.st || !me.st.room.live) return; const x = news(), j = json(x); if (j === (sentJ || there())) return;
        sentJ = j; api.set(x).then(() => { setTimeout(() => { if (LV !== me || !me.st || sentJ !== j) return; if (there() === j) { tries = 0; const n = place.querySelector('.room-note.bad'); if (n) n.hidden = true; return; } sentJ = ''; tries++; push(); }, Math.min(60000, 6000 * Math.pow(2, tries))); });   /* it did not get through: once more */
      }, 350);
    }
    /* the key goes to the two captains only; whoever had it before gets a card without a key */
    function cards() {
      const map = {}; me.st.people.forEach((p) => {
        let v = null; if (G && capOf(p.team) && capOf(p.team).id === p.id) { v = { r: G.no, k: G.key }; if (!G.seen.includes(p.id)) { G.seen.push(p.id); L.was[p.id] = (L.was[p.id] || 0) + 1; store.set('lg', EDU.pack(G)); keepL(); } }
        else if (G && G.seen.includes(p.id)) v = { r: G.no, out: 1 }; else if (L.was[p.id]) v = { r: 0 };
        const j = json(v); if (j !== (gave[p.id] || 'null')) { gave[p.id] = j; map[p.id] = v; }
      });
      if (Object.keys(map).length) api.deal(map);
    }

    /* ---- what comes in ---- */
    me.key = () => clueKey(G.no, G.tn);
    function takeClue() {
      const c = G && !G.win && !G.clue && capOf(G.turn), k = c && me.key(); if (!c || G.ck === k) return false;
      const x = me.st.sent.find((s) => s.id === c.id && s.k === k), v = x && readClue(x.v); if (!v) return false; G.ck = k; giveClue(v.w, v.n); return true;
    }
    me.votes = () => {
      const m = new Map(); if (!G || G.win || !me.st) return m; const got = {}, open = new Set(G.open.map((x) => x[0]));
      me.st.sent.forEach((s) => { got[s.id + '|' + s.k] = s.v; });
      inTeam(G.turn).forEach((p) => { if (G.seen.includes(p.id)) return; for (let i = SUGG - 1; i >= 0; i--) { const v = got[p.id + '|' + suggKey(G.no, G.tn, i)]; if (!isInt(v, 0, 24)) continue; if (!open.has(v)) m.set(v, (m.get(v) || []).concat(p.name)); return; } });
      return m;
    };

    /* ---- the points: 1 for a word found, 10 for a round won; everybody in a team has the points of the team ---- */
    const result = () => { const n = S.left(K, G.open); return [G.win.t].concat(TEAMS.map((i) => (G.first === i ? 9 : 8) - n[i])); };
    const rounds = () => L.done.concat(G && G.win ? [result()] : []);
    me.bank = () => { if (G && G.win) { L.done.push(result()); keepL(); } };
    me.begin = () => { G.no = ++L.no; G.caps = me.st ? TEAMS.map(pickOf) : ['', '']; G.seen = []; G.ck = ''; L.pick = [null, null]; };
    me.saved = () => { keepL(); if (me.st) { push(); cards(); } };

    function drawCaps() {
      const st = me.st, run = !!G && !G.win, now = TEAMS.map((i) => (run ? (capOf(i) || { id: '' }).id : pickOf(i))), n = typed(), sig = json([EDU.lang, n, now, run, G && G.no, st.room.live, st.people.map((p) => [p.id, p.name, p.team])]); if (sig === capsSig) return; capsSig = sig;
      const look = $('lcaps').querySelector('details'), was = document.activeElement && document.activeElement.id, code = api.code, room = el('button', { class: 'btn', type: 'button', id: 'llook', text: t('room_b'), onclick: () => $('look').onclick() });
      const pickBox = (i) => el('label', { class: 'field' }, el('b', {}, el('span', { class: 'm m' + 'ab'[i], 'aria-hidden': 'true', text: MARK[i] + ' ' }), el('span', { class: 'no-i18n', dir: 'auto', text: nameOf(n, i) })), el('select', { id: 'lcap' + i, class: 'no-i18n', onchange: function () { choose(i, this); } }, el('option', { value: '', text: t('live_none') }), inTeam(i).map((p) => el('option', { value: p.id, selected: p.id === now[i], text: (run && p.id === now[i] ? '🗝️ ' : '') + p.name }))));
      $('lcaps').replaceChildren(el('div', { class: 'lhead' }, el('h2', { text: '🗝️ ' + t('live_caps') }), G && st.room.live ? el('span', { class: 'small' }, rt('code_l') + ' ', el('b', { class: 'no-i18n', dir: 'ltr', text: code.slice(0, 3) + ' ' + code.slice(3) })) : null), el('p', { class: 'small muted', text: t('live_caps_p') }), el('div', { class: 'two' }, TEAMS.map(pickBox)),
        ...(run ? TEAMS.filter((i) => !now[i]).map((i) => el('p', { class: 'callout warning lno', role: 'status', text: t('live_nocap', { team: MARK[i] + ' ' + bdi(nameOf(n, i)) }) })) : []), ...(run ? [el('details', { open: !!look && look.open }, el('summary', { text: t('w_room') }), el('p', { class: 'small', text: t('room_p') }), room)] : []));
      if (was && /^(lcap\d|llook)$/.test(was) && $(was)) $(was).focus();
    }
    function choose(i, s) {
      const id = s.value, p = inTeam(i).find((x) => x.id === id); if (!G || G.win) { L.pick[i] = id; keepL(); return; }
      if (p && !confirm(t('live_give_q', { name: bdi(p.name) }))) { capsSig = ''; drawCaps(); return; } G.caps[i] = id; keepG(); draw();
    }
    function drawScore() {
      const st = me.st, list = rounds(), nm = obj(st.room.pub).teams, names = Array.isArray(nm) ? nm : news().pub.teams, pts = [0, 0], won = [0, 0], found = [0, 0]; list.forEach((r) => { won[r[0]]++; TEAMS.forEach((i) => { found[i] += r[i + 1]; }); });
      TEAMS.forEach((i) => { pts[i] = found[i] + WON * won[i]; }); const rows = st.people.map((p) => ({ id: p.id, name: p.name, team: p.team === 1 ? 1 : 0, score: pts[p.team === 1 ? 1 : 0] }));
      if (list.length || scored(st.room.board)) api.publish(rows, names, 'avg');      /* once a round, not with every word */
      const tab = list.length && !st.hidden ? window.EDURoomUI.table(rows, names, 'avg') : null; if (tab) tab.append(el('div', { class: 'center' }, TEAMS.map((i) => el('p', { class: 'lsum', text: t('live_sum', { team: bdi(names[i]), w: won[i], n: found[i] }) })), el('p', { class: 'small muted mb0', text: t('live_pts') })));
      score.replaceChildren(tab || (list.length ? el('p', { class: 'callout', id: 'live-hidden', text: rt('hidden_mine') }) : ''));
    }
    function drawVotes(m) { const p = $('votes'); p.hidden = !m.size; p.replaceChildren(t('live_votes') + ' ', ...[...m].sort((a, b) => b[1].length - a[1].length).map((x, i) => el('span', { class: 'no-i18n' }, i ? ' · ' : '', el('b', { text: bdi(label(cells[x[0]])) }), ' ' + x[1].length + ' (' + x[1].map(bdi).join(comma()) + ')'))); }
    /* everything beside the board; draw() calls it too. While a round runs the board is on top and the room's panel below it */
    me.side = () => {
      const to = G ? $('lafter') : $('lv'); if (place.parentNode !== to) to.append(place); $('lcaps').hidden = false; $('lafter').hidden = false; drawCaps(); drawVotes(me.votes()); drawScore();
    };
    function reset() { G = null; L = blank(); gave = {}; sentJ = ''; capsSig = seenSig = ''; tmE = null; store.remove('lg'); keepL(); deal(); }
    function none() { me.st = null; box = null; $('lv').append(place); $('lcaps').hidden = $('lafter').hidden = true; draw(); }
    me.tick = () => { if (box && !box.isConnected) none(); };                /* the room is gone or the host signed out: no board without a room */
    $('lv').replaceChildren(EDULive.head(outOfLive), place); $('lafter').replaceChildren(score);
    me.ui = window.EDURoomUI.host(place, {
      slug: 'secret-words', title: () => t('app_title'), teams: () => { const x = me.st && obj(me.st.room.pub).teams; return Array.isArray(x) ? x : TEAMS.map((i) => MARK[i] + ' ' + nameOf(typed(), i)); },
      make: () => { reset(); return news(); }, onClose: () => { reset(); none(); },
      onState: (x, a, b) => {
        const fresh = !me.st; me.st = x; api = a; box = b; if (takeClue()) return; const m = me.votes(), sig = json([[...m], x.room.live, EDU.lang]);
        if (fresh) { shown = ''; draw(); push(); } else if (sig !== seenSig) { if (G) { if (!G.win) drawBoard(); } else draw(); me.side(); } else me.side(); seenSig = sig; cards();
      }
    });
  }

  /* what a phone reads is checked: anything strange is the same as no game */
  function readPub(p) {
    p = obj(p); const n = Array.isArray(p.n) ? p.n : [], g = { names: TEAMS.map((i) => S.text(n[i], S.NAME_MAX)), on: false }, two = (x) => x === 0 || x === 1, at = (x) => isInt(x, 0, 24);
    if (!isInt(p.r, 1, 99999) || !S.KINDS.includes(p.kind) || !isInt(p.w, 1, 999) || !two(p.f) || !two(p.t) || !isInt(p.tn, 0, 9999) || !Array.isArray(p.o)) return g;
    const list = p.kind === 'own' && Array.isArray(p.list) ? p.list.slice(0, 25).map((x) => S.text(x, S.WORD_MAX) || '…') : null; if (p.kind === 'own' ? !list || list.length !== 25 : !/^[a-z0-9]{1,16}$/.test(p.s)) return g;
    const tm = obj(p.tm), c = obj(p.c), w = obj(p.win), mk = (x) => ({ w: S.text(x.w, 24), n: isInt(x.n, 0, 9) ? x.n : 0 });
    return Object.assign(g, { on: true, no: p.r, kind: p.kind, first: p.f, turn: p.t, tn: p.tn, clue: p.c ? mk(c) : null, used: isInt(p.u, 0, 25) ? p.u : 0, open: p.o.filter((x) => Array.isArray(x) && at(x[0]) && isInt(x[1], 0, 3)), at: places({ kind: p.kind, seed: p.s, round: p.w, list }),
      log: (Array.isArray(p.l) ? p.l : []).slice(-60).map(obj).filter((x) => two(x.t)).map((x) => Object.assign(mk(x), { t: x.t, o: (Array.isArray(x.o) ? x.o : []).filter(at) })), win: two(w.t) ? { t: w.t, why: w.why } : null, key: p.win && /^[0-3]{25}$/.test(p.k) ? S.key(p.k) : null, end: Number.isFinite(tm.e) ? tm.e : 0, ms: isInt(tm.m, 0, 600000) ? tm.m : 0 });
  }
  function guestLive(me) {
    const place = el('div'), root = el('div'), page = el('section', { class: 'card', id: 'lp' }), score = el('div'), head = el('div'), state = el('div', { id: 'lp-state' }), form = el('div', { id: 'lp-form' }), grid = el('div', { class: 'board', role: 'group', id: 'lp-board' }), act = el('div', { id: 'lp-act', 'aria-live': 'polite' }), leg = el('ul', { class: 'legend' }), logBox = el('details', { class: 'log' }, el('summary'), el('ol')), clock = el('b', { id: 'lp-time', role: 'timer', class: 'no-i18n' });
    root.append(page, score); $('lv').replaceChildren(place);
    let x = null, api = null, g = null, pick = -1, pickAt = '', busy = false, note = '', formSig = '', wide = null;
    if (window.ResizeObserver) { wide = new ResizeObserver(() => requestAnimationFrame(refit)); wide.observe(root); }
    const nm = (i) => MARK[i] + ' ' + bdi(nameOf(g.names, i));
    function send(k, v) { busy = true; note = ''; draw(); return api.send(k, v).then(() => { busy = false; pick = -1; draw(); }, (e) => { busy = false; note = rt('not_sent') + (e && e.code && e.code !== 'unknown' ? ' ' + window.EDURoomUI.errText(e) : ''); draw(); }); }
    function drawClue(on) {
      const k = on ? clueKey(g.no, g.tn) : '', sig = on ? k + EDU.lang : ''; if (sig !== formSig) {
        const old = formSig.startsWith(k) && $('lw') ? [$('lw').value, $('ln').value] : null; formSig = sig; if (!on) { form.replaceChildren(); return; }
        const w = el('input', { type: 'text', id: 'lw', maxlength: 24, autocomplete: 'off', placeholder: t('clue_p'), 'aria-label': t('clue_p') }), n = el('select', { id: 'ln', 'aria-label': t('num') }, el('option', { value: '0', text: t('num') })), er = el('p', { class: 'callout warning', id: 'lerr', role: 'alert', hidden: true }), bad = (s) => { er.hidden = !s; er.textContent = s; };
        for (let i = 1; i <= 9; i++) n.append(el('option', { value: String(i), text: String(i) })); if (old) { w.value = old[0]; n.value = old[1]; }
        const f = el('form', {}, w, n, el('button', { class: 'btn btn-primary', type: 'submit', id: 'lsend', text: t('live_send') }));
        f.onsubmit = (e) => {
          e.preventDefault(); if (busy) return; const c = S.text(w.value, 24), low = c.toLowerCase(); bad(''); if (!c) { w.focus(); return; } if (n.value === '0') { n.focus(); return; }
          if (/\s/.test(c)) { bad(t('w_one')); w.focus(); return; } if (g.at.some((y, i) => label(y).toLowerCase() === low && !g.open.some((o) => o[0] === i))) { bad(t('w_on')); w.focus(); return; } send(k, { w: c, n: Number(n.value) });
        };
        form.replaceChildren(er, el('div', { class: 'clue' }, f));
      }
      if (on) { $('lsend').disabled = busy; $('lsend').textContent = busy ? rt('sending') : t('live_send'); if (note) { $('lerr').hidden = false; $('lerr').textContent = note; } }
    }
    function draw() {
      if (!x || !x.me || LV !== me) return; const mine = x.me.team === 1 ? 1 : 0, card = obj(x.card); g = readPub(x.room.pub); const seeS = scored(x.room.board) || typeof x.own === 'number' || (g.on && x.room.show === 'none'), sc = seeS ? window.EDURoomUI.scores(x.room, x.me, x.own) : ''; if (seeS && x.room.show !== 'none') sc.append(el('p', { class: 'small muted mb0', text: t('live_pts') })); score.replaceChildren(sc);
      if (!g.on) { formSig = ''; form.replaceChildren(); page.replaceChildren(el('p', { id: 'lp-me', text: t('live_you', { team: nm(mine) }) }), x.room.live ? el('p', { id: 'lp-wait', text: rt('wait') }) : ''); return; }
      const K1 = card.r === g.no && /^[0-3]{25}$/.test(card.k) && !g.win ? S.key(card.k) : null, out = card.r === g.no && card.out === 1 && !g.win, open = new Map(g.open), left = TEAMS.map((i) => (g.first === i ? 9 : 8) - g.open.filter((o) => o[1] === i).length), live = x.room.live, turnMine = g.turn === mine && !g.win;
      const sent = [0, 1, 2].filter((i) => suggKey(g.no, g.tn, i) in x.sent), last = sent.length ? x.sent[suggKey(g.no, g.tn, sent[sent.length - 1])] : -1, can = live && turnMine && !K1 && !out && !!g.clue && sent.length < SUGG && x.room.ask.includes(suggKey(g.no, g.tn, sent.length)), turnId = g.no + '.' + g.tn;
      if (pickAt !== turnId || !can || open.has(pick)) { if (!busy) pick = -1; pickAt = turnId; if (!busy) note = ''; }
      if (head.parentNode !== page) page.replaceChildren(head, state, form, grid, act, leg, logBox);

      const teamBox = (i) => el('div', { class: 'team ' + 'ab'[i] + (!g.win && g.turn === i ? ' on' : '') }, el('b', { class: 'no-i18n', text: nm(i) }), el('span', { class: 'n', 'aria-hidden': 'true', text: left[i] }), el('small', { text: t('left', { n: left[i] }) }));
      head.replaceChildren(el('p', { id: 'lp-me', text: (K1 ? '🗝️ ' : '') + t(K1 ? 'live_you_cap' : 'live_you', { team: nm(mine) }) }), ...(K1 ? [el('p', { class: 'callout danger', id: 'lp-secret', text: '⚠️ ' + t('c_warn') })] : []),
        el('div', { class: 'top' }, teamBox(0), el('div', { class: 'mid' }, el('p', { class: 'small muted', text: t('b_h', { n: g.no }) }), g.win ? null : el('p', { id: 'lp-turn', style: { fontWeight: 800 }, text: t('turn', { team: nm(g.turn) }) }), clock), teamBox(1)));
      const myClue = K1 && turnMine && !g.clue ? readClue(x.sent[clueKey(g.no, g.tn)]) : null, write = !!(K1 && turnMine && !g.clue && !myClue && live && x.room.ask.includes(clueKey(g.no, g.tn)));
      state.replaceChildren(...(g.win ? [el('div', { class: 'won ' + 'ab'[g.win.t], id: 'lp-won' }, el('h2', { text: '🎉 ' + t('win', { team: nm(g.win.t) }) }), el('p', { class: 'mb0', text: g.win.why === 'trap' ? t('win_trap', { team: nm(1 - g.win.t) }) : t('win_all') }))]
        : g.clue ? [el('div', { class: 'clue' }, el('span', { class: 'said no-i18n', id: 'lp-said', dir: 'auto', text: (g.clue.w || '…') + (g.clue.n ? ' · ' + g.clue.n : '') }), g.clue.n ? el('span', { text: t('guess_left', { n: Math.max(0, g.clue.n + 1 - g.used) }) }) : null)]
          : myClue ? [el('p', { id: 'lp-sent', text: '✓ ' + rt('sent') + ': ' + bdi(myClue.w + ' · ' + myClue.n) })] : write ? [el('p', { text: t('c_tip', { word: bdi(label(g.at[K1.indexOf(3)])) }) })] : [el('p', { text: t('live_clue_wait', { team: nm(g.turn) }) })]));
      drawClue(write);

      const had = document.activeElement && grid.contains(document.activeElement) ? [...grid.children].indexOf(document.activeElement) : -1, focus = document.activeElement && document.activeElement.id;
      grid.setAttribute('aria-label', t('board_l')); grid.replaceChildren(...g.at.map((c, i) => {
        const b = tile(c, 'button', g.kind), o = open.has(i) ? open.get(i) : g.key ? g.key[i] : K1 ? K1[i] : -1, seen = open.has(i), free = can && !seen && !busy; let say2 = label(c);
        if (o >= 0) { mark(b, o, !!g.win && !seen); say2 += ', ' + (o < 2 ? nameOf(g.names, o) : t(o === 2 ? 'plain' : 'trap')); if (K1 && seen) b.classList.add('gone'); }
        if (i === last && !seen && turnMine) b.append(el('span', { class: 'v', 'aria-hidden': 'true', text: '💬' })); if (i === pick) { b.classList.add('sel'); b.setAttribute('aria-pressed', 'true'); }
        b.setAttribute('aria-label', say2); if (free) b.onclick = () => { pick = pick === i ? -1 : i; note = ''; draw(); }; else b.setAttribute('aria-disabled', 'true'); return b;
      })); fit(grid); if (had >= 0) grid.children[had].focus({ preventScroll: true });
      const shownWord = isInt(last, 0, 24) && !open.has(last) && turnMine ? el('p', { id: 'lp-mine', text: t('live_mine', { word: bdi(label(g.at[last])) }) }) : null;
      act.replaceChildren(...(out ? [el('p', { class: 'callout', id: 'lp-out', text: t('live_out') })] : [can ? (pick >= 0 ? el('button', { class: 'btn btn-primary w100', type: 'button', id: 'lp-sugg', disabled: busy ? true : null, text: busy ? rt('sending') : t('live_sugg', { word: bdi(label(g.at[pick])) }), onclick: () => send(suggKey(g.no, g.tn, sent.length), pick) }) : el('p', { style: { fontWeight: 700 }, id: 'lp-tap', text: t('live_pick') })) : null, note && !write ? el('p', { class: 'callout warning', role: 'alert', text: note }) : null, shownWord, can ? el('p', { class: 'small muted', text: t('live_sugg_n', { n: SUGG - sent.length }) }) : null].filter(Boolean)));
      if (focus === 'lp-sugg' && $('lp-sugg')) $('lp-sugg').focus({ preventScroll: true });
      leg.replaceChildren(...legend(g.names)); const log = g.log.filter((y) => y.w || y.n || y.o.length); logBox.hidden = !log.length; logBox.children[0].textContent = t('log_h');
      logBox.children[1].replaceChildren(...log.map((y) => el('li', { class: 'no-i18n' }, el('b', { text: nm(y.t) + ': ' }), bdi((y.w || '…') + (y.n ? ' · ' + y.n : '')), y.o.length ? ' → ' + y.o.map((i) => bdi(label(g.at[i])) + ' ' + (MARK[open.get(i)] || '')).join(comma()) : ''))); me.tick();
    }
    me.tick = () => { if (!g || !g.on) return; const ms = g.end ? g.end - cnow() : g.ms, s = Math.ceil(ms / 1000), txt = g.win || (!g.end && !g.ms) ? '' : s <= 0 ? '⏰ ' + t('time_up') : (g.end ? '' : '⏸ ') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (clock.textContent !== txt) clock.textContent = txt; clock.hidden = !txt; };
    me.ui = window.EDURoomUI.player(place, { slug: 'secret-words', title: () => t('app_title'), onState: (s, a, box) => { x = s; api = a; if (!box.contains(root)) box.replaceChildren(root); draw(); } });
  }
  setInterval(() => { if (LV && LV.tick) LV.tick(); }, 250);

  /* ---------- which page ---------- */
  const route = () => {
    const h = location.hash, kind = EDULive.code() ? 'guest' : store.get('live', false) === true && EDULive.on && !/^#[cb]=/.test(h) ? 'host' : '';
    if ((LV ? LV.kind + LV.at : '') !== (kind && kind + (kind === 'guest' ? h : ''))) { stopLive(); shown = ''; if (kind) { startLive(kind); LV.at = kind === 'guest' ? h : ''; } }
    sel = -1; draw();
  };
  EDU.onLang(route); addEventListener('hashchange', () => { route(); scrollTo(0, 0); }); addEventListener('popstate', route); route();
})();
