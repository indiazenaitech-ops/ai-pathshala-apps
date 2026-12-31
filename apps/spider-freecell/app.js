/* Spider Solitaire & FreeCell: the page. Rules, deals and searches are in engine.js, the checked deals in deals.js, how each was won in proofs.js (loaded only when a hint needs it).
   A game is kept as its deal number and the list of moves. Everything stays on this device (EDU.store('spider-freecell')). */
(function () {
  'use strict';
  const E = window.CardEngine, DEALS = window.SF_DEALS, store = EDU.store('spider-freecell'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), felt = $('felt'), box = $('box'), HERE = (document.currentScript || {}).src || '';
  EDU.init({ slug: 'spider-freecell', title: 'app_title', waKey: 'shell_wa_tool' });
  const TV = '\uFE0E', SIGN = ['♠', '♥', '♣', '♦'].map((s) => s + TV), VAL = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- what is kept ---------- */
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const S = Object.assign({ big: false, four: false, left: false, moves: true, time: true, snd: true }, (() => { const o = obj(store.get('set', {})), r = {}; ['big', 'four', 'left', 'moves', 'time', 'snd'].forEach((k) => { if (typeof o[k] === 'boolean') r[k] = o[k]; }); return r; })());
  let wins = obj(store.get('wins', {})), games = obj(store.get('games', {})), last = obj(store.get('last', {})), kept = '', full = false; const known = obj(store.get('known', {})), many = (kind, n) => (kind === 'spider' ? DEALS.spider[n].length : DEALS.freecell);
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }, dayNo = (k) => Math.round(Date.parse(k + 'T00:00:00Z') / 864e5);
  let G = null, g = null, R = null, plan = [], hint = null, note = null, busy = 0, job = 0; /* G = { kind, n: suits, no: deal number, key: 'free' or the day, m: moves, won, s: seconds }, R = the rules (engine) */

  const slotOf = (x) => x.kind + (x.key === 'free' ? '' : '-day' + x.n);
  const table = (x) => { const r = E[x.kind]; return r.deal(x.n, x.kind === 'spider' ? DEALS.spider[x.n][x.no - 1] : x.no); };
  /* plays a saved game again from the deal; null when it does not fit the rules (an old, changed or half a file) */
  function replay(x) {
    try {
      if (!x || !(x.kind === 'freecell' ? x.n === 1 : x.kind === 'spider' && [1, 2, 4].includes(x.n)) || !Number.isInteger(x.no) || x.no < 1 || x.no > many(x.kind, x.n) || !Array.isArray(x.m) || !(x.key === 'free' || /^\d{4}-\d\d-\d\d$/.test(x.key))) return null;
      const r = E[x.kind], h = table(x); for (const s of x.m) { const m = E.unpack(s); if (!r.legal(h, m)) return null; r.play(h, m); } return h;
    } catch (e) { return null; }
  }
  /* The tool may be open in two tabs. So: read again before writing, write only when something changed here, and take over what was played in the other tab (catchUp).
     full = this device keeps nothing (no room, or not allowed): then the games live only in this page. */
  const again = () => { if (full) return; games = obj(store.get('games', games)); last = obj(store.get('last', last)); };
  const save = () => { const now = JSON.stringify(G); if (now === kept) return; again(); games[slotOf(G)] = G; last.kind = G.kind; last[G.kind] = slotOf(G); if (G.kind === 'spider') last.n = G.n; full = !store.set('games', games); store.set('last', last); kept = now; };
  const catchUp = () => { if (full) return; const x = obj(store.get('games', {}))[slotOf(G)]; if (x && JSON.stringify(x) !== kept) start(x); };
  const freshGame = (kind, n, no, key) => ({ kind, n: kind === 'spider' ? n : 1, no, key: key || 'free', m: [], won: 0, s: 0 });

  function start(x) {
    halt(); const h = replay(x); if (!h) return false; x.s = Number.isFinite(x.s) ? Math.floor(EDU.clamp(x.s, 0, 359999)) : 0; x.won = E[x.kind].won(h) ? 1 : 0; const other = !G || G.kind !== x.kind || G.n !== x.n; G = x; g = h; R = E[G.kind]; plan = []; hint = null; note = null; held = null; ending = null;
    if (other) dress(); save(); if (location.hash) address(); deal = true; measure(); later(); return true;
  }
  /* the address says which game: #spider or #freecell (kept when somebody changes the language) */
  const address = () => { try { if (location.hash !== '#' + G.kind) history.replaceState(null, '', '#' + G.kind); } catch (e) { /* a page without an address */ } };
  /* any deal that did not come up lately */
  function anyDeal(kind, n) { const id = kind + n, seen = obj(store.get('seen', {})), N = many(kind, n), old = Array.isArray(seen[id]) ? seen[id] : []; let no; do { no = EDU.randInt(1, N); } while (old.includes(no)); seen[id] = old.concat(no).slice(-Math.floor(N / 2)); store.set('seen', seen); return no; }
  const suits = () => ([1, 2, 4].includes(last.n) ? last.n : 1);
  function open(kind) { again(); const s = last[kind], x = typeof s === 'string' && games[s]; if (x && x.kind === kind && (x.key === 'free' || x.key === dayKey()) && start(x)) return; if (games[kind] && games[kind].kind === kind && start(games[kind])) return; start(freshGame(kind, suits(), anyDeal(kind, kind === 'spider' ? suits() : 1))); }
  function openDay(kind, n) { again(); const k = dayKey(), old = games[kind + '-day' + n]; if (old && old.key === k && old.kind === kind && start(old)) return; start(freshGame(kind, n, (dayNo(k) * 37) % many(kind, n) + 1, k)); }

  /* ---------- sound and spoken lines ---------- */
  let ac = null;
  function sound(list, len) {
    if (!S.snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      list.forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), s = ac.currentTime + i * .09; o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.06, s); v.gain.exponentialRampToValueAtTime(.0005, s + len); o.connect(v).connect(ac.destination); o.start(s); o.stop(s + len + .02); });
    } catch (e) { /* no sound on this device */ }
  }
  let said = [], sayT = 0; const say = (s) => { said.push(s); $('say').textContent = ''; clearTimeout(sayT); sayT = setTimeout(() => { $('say').textContent = said.join(' · '); said = []; }, 60); };
  const name = (c) => t('suit' + R.suit(g, c)) + ' ' + VAL[E.val(c)], num = (p) => +p.slice(1), size = (p) => p.d.length + p.u.length;
  const placeName = (p) => p === 'f' ? t('home') : t(p[0] === 'c' ? 'cell_n' : 'row_n', { n: num(p) + 1 });

  /* ---------- a move ---------- */
  function go(m) {
    if (!R.legal(g, m) || G.won) return false;
    const l = m.k ? g.s.slice(-10) : R.cardsOf(g, m), runs = R === E.spider ? g.f.length : 0, a = m.k ? null : g.t[num(m.from)], hid = m.k || m.from[0] === 'c' ? 0 : a.d.length;
    R.play(g, m); G.m.push(E.pack(m)); if (!known[G.kind]) { known[G.kind] = 1; store.set('known', known); } plan = plan.length && E.pack(plan[0]) === E.pack(m) ? plan.slice(1) : []; if (!busy) { hint = null; note = null; } raise(l, m.k);
    const done = R === E.spider && g.f.length > runs, words = m.k ? [t('say_deal')] : [name(l[0]) + ' · ' + placeName(m.to)]; if (!m.k && hid && a.d.length < hid) words.push(t('say_open', { c: name(a.u[a.u.length - 1]) })); if (done) words.push(t('say_run', { n: g.f.length }));
    if (R.won(g)) { G.won = 1; words.push(t('win_h')); wins = obj(store.get('wins', wins)); const w = G.kind + (G.kind === 'spider' ? G.n : ''), o = obj(wins[w]); wins[w] = { n: (Number.isInteger(o.n) ? o.n : 0) + 1, best: Number.isInteger(o.best) ? Math.min(o.best, G.m.length) : G.m.length }; if (G.key !== 'free') wins['day-' + G.kind + G.n] = G.key; store.set('wins', wins); ending = null; stop(); sound([523, 659, 784, 1047], .3); }
    else sound(done || m.to === 'f' ? [620, 830] : m.k ? [300] : [420], done ? .16 : .07);
    say(words.join(' · ')); save(); draw(); later(); if (G.won) $('btn-again').focus({ preventScroll: true }); return true;
  }
  /* nothing left to do: say so, do not let people look for a move that is not there */
  function check() {
    clearTimeout(laterT);
    if (G.won || busy) return; if (!R.moves(g).length) note = { k: 'no_moves', undo: 1 };
    else if (R === E.spider && !g.s.length) { const r = R.advise(g, 260); if (!r.m && r.all) note = { k: 'stuck', undo: 1 }; }
    if (note) say(t(note.k));
    let l = null; if (!note) { if (R === E.freecell) l = R.finish(g); else if (!g.s.length && !g.t.some((p) => p.d.length)) { const s = R.search(g, { end: 260 }); l = s.step(260) || null; } }
    ending = l && l.length > 1 ? l : null; labels();
  }
  /* looking through all moves takes a moment on a slow phone: only when the card lies in its place */
  let ending = null, laterT = 0; const later = () => { clearTimeout(laterT); laterT = setTimeout(check, 200); };
  function undo() { if (!G.m.length || G.won) return; halt(); G.m.pop(); g = replay(G); plan = []; hint = null; note = null; ending = null; save(); draw(); later(); say(t('undo') + ' · ' + t('moves_n', { n: G.m.length })); }

  /* ---------- the table: cards stay in the page and only change place ---------- */
  const spots = {}, spot = (id, cls) => { const e = el('div', { class: 'spot ' + cls, role: 'group', tabindex: '-1' }); e.dataset.p = id; felt.append(e); spots[id] = e; return e; };
  const stock = el('button', { type: 'button', class: 'stock', id: 'stock' }, el('b', { id: 'stock-n' })); felt.append(stock);
  for (let i = 0; i < 4; i++) { spot('c' + i, 'cell'); spot('f' + i, 'home').append(el('span', { text: SIGN[i], 'aria-hidden': 'true' })); } for (let i = 0; i < 8; i++) { const e = spot('r' + i, 'run'); e.removeAttribute('role'); e.removeAttribute('tabindex'); e.setAttribute('aria-hidden', 'true'); } for (let i = 0; i < 10; i++) spot('t' + i, 'pile');
  const cards = Array.from({ length: 104 }, (_, c) => { const e = el('button', { type: 'button', class: 'sc no-i18n', id: 'c' + c, tabindex: '-1' }, el('span', { class: 'v', text: VAL[c % 13] }), el('span', { class: 's' }), el('span', { class: 'mid' })); e.dataset.c = c; if (c % 13 === 9) e.classList.add('ten'); felt.append(e); return e; });
  function dress() {
    const one = G.kind === 'freecell'; R = E[G.kind]; cards.forEach((e, c) => { e.hidden = one && c > 51; if (e.hidden) return; const s = R.suit(g, c); e.children[1].textContent = e.children[2].textContent = SIGN[s]; for (let k = 0; k < 4; k++) e.classList.toggle('s' + k, k === s); e.classList.toggle('red', (s & 1) === 1); });
    for (const p in spots) spots[p].hidden = p[0] === 'c' || p[0] === 'f' ? !one : p[0] === 'r' ? one : one && num(p) > 7; stock.hidden = one;
  }

  /* sizes: ten rows must fit a small phone and long rows must stay readable, so everything is measured */
  let L = null, H0 = 0, deep = 0, deal = false, up = new Set(), upTimer = 0;
  const COLS = () => (G.kind === 'spider' ? 10 : 8);
  function measure() { const y = scrollY; felt.style.height = '0px'; H0 = Math.max(box.clientHeight, 200); layout(); draw(); if (scrollY !== y) scrollTo(0, y); /* a table that is short for a moment must not move the page */ }
  function layout() {
    const W = box.clientWidth, N = COLS(), RATIO = 1.45, flat = H0 < 330 && W > H0 * 1.7, sp = G.kind === 'spider', left = S.left, cap = S.big ? 150 : 124; let w, x0;
    const gap = Math.max(2, W * .008), side = sp ? 1 : 2, extra = flat ? (sp ? 1 : 4) : 0;
    w = (W - gap * (N + extra - 1) - (flat ? gap * 4 : 0)) / (N + extra); w = Math.min(w, cap, H0 / (flat ? (sp ? 2.6 : 2.7) : 4.5) / RATIO); w = Math.max(w, 24);
    const h = w * RATIO, room = (W - w * (N + extra)) / (N + extra - 1 + (flat ? 2 : 0)), gx = Math.min(Math.max(gap, w * .16), Math.max(room, 1.5)), step = w + gx, total = (N + extra) * w + (N + extra - 1) * gx + (flat ? (sp ? 1 : 2) * gx : 0), top = flat ? 0 : h + Math.max(8, h * .14); x0 = Math.max(0, (W - total) / 2);
    const f = w * (S.big ? EDU.clamp(.66 - (w - 44) * .002, .54, .66) : EDU.clamp(.52 - (w - 44) * .002, .4, .52)), col = [], place = {}; const cx = (k) => x0 + k * step;
    if (flat && sp) { const s = left ? 0 : 10; for (let k = 0; k < 10; k++) col.push(cx(k + (left ? 1 : 0)) + (left ? gx : 0)); place.s = [cx(s) + (left ? 0 : gx), 0]; for (let k = 0; k < 8; k++) place['r' + k] = [place.s[0], h * 1.12 + k * h * .09]; }
    else if (flat) { for (let k = 0; k < 8; k++) col.push(cx(k + 2) + gx); const a = left ? [cx(10) + 2 * gx, cx(11) + 2 * gx] : [cx(0), cx(1)], b = left ? [cx(0), cx(1)] : [cx(10) + 2 * gx, cx(11) + 2 * gx]; for (let k = 0; k < 4; k++) { place['c' + k] = [a[k % 2], (k >> 1) * (h + 6)]; place['f' + k] = [b[k % 2], (k >> 1) * (h + 6)]; } }
    else { for (let k = 0; k < N; k++) col.push(cx(k)); if (sp) { place.s = [cx(left ? 0 : 9), 0]; for (let k = 0; k < 8; k++) place['r' + k] = [cx(left ? 9 - k : k), 0]; } else for (let k = 0; k < 4; k++) { place['c' + k] = [cx(left ? 4 + k : k), 0]; place['f' + k] = [cx(left ? k : 4 + k), 0]; } }
    for (let k = 0; k < N; k++) place['t' + k] = [col[k], top];
    L = { w, h, f, top, side, place, flat, most: S.big ? f * 1.12 : f * 1.32, least: f * .87 + h * .03 + 1.5, dMost: h * .17, dLeast: Math.max(3, h * .055) };
    felt.style.setProperty('--w', w.toFixed(2) + 'px'); felt.style.setProperty('--h', h.toFixed(2) + 'px'); felt.style.setProperty('--f', f.toFixed(2) + 'px'); felt.style.setProperty('--s', (f * (S.big ? .76 : .95)).toFixed(2) + 'px');
    for (const p in place) { const e = p === 's' ? stock : spots[p]; move(e, place[p][0], place[p][1]); }
  }
  const move = (e, x, y) => { e.style.setProperty('--x', x.toFixed(1) + 'px'); e.style.setProperty('--y', y.toFixed(1) + 'px'); };
  /* moved cards fly above the others, then lie down in their place */
  function raise(l) { up = new Set(l); clearTimeout(upTimer); upTimer = setTimeout(() => { up = new Set(); draw(true); }, 260); }
  function put(c, x, y, z, face, can, label) {
    const e = cards[c]; move(e, x, y); if (!e.classList.contains('drag')) e.style.zIndex = up.has(c) ? 300 + z : z; e.classList.toggle('back', !face); e.classList.toggle('on', !!can); if (label) e.setAttribute('aria-label', label); else e.removeAttribute('aria-label'); if (face && label) e.removeAttribute('aria-hidden'); else e.setAttribute('aria-hidden', 'true'); e.classList.remove('hint', 'held', 'aim');
  }
  function draw(quiet) {
    if (!quiet) drop(); else if (D) D.to = null; if (!L) return; const { h, place, top } = L, sp = R === E.spider, live = !G.won; let low = 0; felt.classList.toggle('big', S.big); felt.classList.toggle('four', S.four);
    if (sp) { g.s.forEach((c, i) => put(c, place.s[0] + (S.left ? 1 : -1) * Math.floor(i / 10) * L.w * .045, place.s[1], i + 1, false)); g.f.forEach((l, k) => l.forEach((c, i) => put(c, place['r' + k][0], place['r' + k][1], 20 + k * 14 + 13 - i, true, false, i || k < g.f.length - 1 ? '' : t('say_run', { n: k + 1 })))); }
    else { g.c.forEach((c, k) => { if (c >= 0) put(c, place['c' + k][0], place['c' + k][1], 5, true, live, name(c) + ' · ' + t('cell_n', { n: k + 1 })); }); g.f.forEach((n, s) => { for (let v = 0; v < n; v++) put(s * 13 + v, place['f' + s][0], place['f' + s][1], v + 1, true, false, v === n - 1 ? name(s * 13 + v) + ' · ' + t('home') : ''); }); }
    g.t.forEach((p, k) => {
      const [x, y0] = place['t' + k], room = Math.max(H0, 200) - top - h, nd = p.d.length, nu = p.u.length; let d = L.dMost, u = L.most; if (nd * d + (nu - 1) * u > room) { d = Math.max(L.dLeast, Math.min(d, (room - (nu - 1) * u) / (nd || 1))); if (nd * d + (nu - 1) * u > room && nu > 1) u = Math.max(L.least, (room - nd * d) / (nu - 1)); }
      let y = y0; p.d.forEach((c, i) => { put(c, x, y, i + 1, false); y += d; }); const from = nu ? R.start(g, p.u) : 0; p.u.forEach((c, i) => { put(c, x, y, nd + i + 1, true, live && i >= from, name(c) + ' · ' + t('row_n', { n: k + 1 }) + ' · ' + (nd + i + 1) + '/' + (nd + nu)); y += u; }); low = Math.max(low, y - (nu ? u : 0) + h);
      const e = spots['t' + k]; e.setAttribute('aria-label', t('row_n', { n: k + 1 }) + ' · ' + (nu ? (nd ? t('down_n', { n: nd }) : size(p)) : t('empty'))); if (nu) e.setAttribute('aria-owns', p.u.map((c) => 'c' + c).join(' ')); else e.removeAttribute('aria-owns');
    });
    if (!sp) for (let k = 0; k < 4; k++) { const a = spots['c' + k], b = spots['f' + k]; a.setAttribute('aria-label', t('cell_n', { n: k + 1 }) + ' · ' + (g.c[k] < 0 ? t('empty') : name(g.c[k]))); b.setAttribute('aria-label', t('home') + ' · ' + t('suit' + k) + ' · ' + g.f[k] + '/13'); if (g.c[k] >= 0) a.setAttribute('aria-owns', 'c' + g.c[k]); else a.removeAttribute('aria-owns'); if (g.f[k]) b.setAttribute('aria-owns', 'c' + (k * 13 + g.f[k] - 1)); else b.removeAttribute('aria-owns'); }
    else { for (let k = 0; k < 8; k++) { spots['r' + k].style.visibility = L.flat && k > g.f.length ? 'hidden' : ''; } const n = g.s.length / 10; $('stock-n').textContent = n || ''; stock.classList.toggle('empty', !n); move(stock, place.s[0] + (S.left ? 1 : -1) * Math.max(0, n - 1) * L.w * .045, place.s[1]); stock.disabled = !n || !live; stock.setAttribute('aria-label', n ? t('stock_n', { n }) : t('stock_0')); }
    stock.classList.toggle('hint', !!(hint && hint.k)); if (hint && !hint.k) { R.cardsOf(g, hint).forEach((c) => cards[c].classList.add('hint')); mark(hint.to, 'hint'); } else mark(null, 'hint');
    deep = low; felt.style.height = Math.max(H0, low + 6).toFixed(0) + 'px';
    if (deal) { deal = false; felt.classList.add('still'); void felt.offsetWidth; requestAnimationFrame(() => requestAnimationFrame(() => felt.classList.remove('still'))); }
    if (held) R.cardsOf(g, held).forEach((c) => cards[c].classList.add('held')); rove(); labels();
  }
  /* shows a goal: the card that lies there, else the empty place */
  function mark(p, cls) {
    felt.querySelectorAll('.spot.' + cls).forEach((e) => e.classList.remove(cls)); if (cls === 'aim') felt.querySelectorAll('.sc.aim').forEach((e) => e.classList.remove(cls)); if (!p) return;
    if (p === 'f') { const s = hint && cls === 'hint' ? R.suit(g, R.cardsOf(g, hint)[0]) : D ? R.suit(g, D.l[0]) : 0; if (g.f[s]) cards[s * 13 + g.f[s] - 1].classList.add(cls); else spots['f' + s].classList.add(cls); return; }
    const u = p[0] === 't' ? g.t[num(p)].u : []; if (u.length) cards[u[u.length - 1]].classList.add(cls); else spots[p].classList.add(cls);
  }
  /* before somebody's very first move: what the game is about, on the free part of the table */
  function hello() {
    const e = $('hello'), goal = $('hello-goal'); e.hidden = !!(known[G.kind] || G.m.length || G.won || note || hint || busy); if (e.hidden) return; goal.hidden = false; goal.textContent = t(R === E.spider ? 's1' : 'f1');
    const room = felt.offsetHeight - deep - 8; if (e.offsetHeight > room) goal.hidden = true; if (e.offsetHeight > room) e.hidden = true;
  }
  const clock = (s) => (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0');
  function labels() {
    const sp = G.kind === 'spider', day = G.key !== 'free'; $('k-spider').setAttribute('aria-pressed', String(sp)); $('k-freecell').setAttribute('aria-pressed', String(!sp)); felt.setAttribute('aria-label', t('board_aria')); $('kinds').setAttribute('aria-label', t('kinds'));
    $('where').textContent = [sp ? t('suits' + G.n) : '', day ? t('daily') : t('deal_n', { n: G.no })].filter(Boolean).join(' · '); $('moves').hidden = !S.moves; $('moves').textContent = t('moves_n', { n: G.m.length }); $('time').hidden = !S.time; $('time').textContent = clock(G.s); $('time').setAttribute('aria-label', t('time_n', { t: clock(G.s) }));
    $('btn-undo').disabled = !G.m.length || !!G.won; $('btn-hint').disabled = !!G.won || busy === 2; $('sf').classList.toggle('left', S.left);
    const m = note && !G.won, end = !m && ending && !busy && !G.won && !hint; $('msg').hidden = !m && !end; $('msg-t').hidden = !m; $('msg-t').textContent = m ? t(note.k, note.v) : ''; $('msg-undo').hidden = !(m && note.undo); $('btn-end').hidden = !end;
    const w = obj(wins[G.kind + (sp ? G.n : '')]); $('done').hidden = !G.won; $('btn-again').textContent = t(day && waiting(G.kind) ? 'back_free' : 'new_h'); $('done-p').textContent = [t('moves_n', { n: G.m.length }), S.time ? t('time_n', { t: clock(G.s) }) : '', w.n ? t('wins_n', { n: w.n }) : '', day ? t('tomorrow') : ''].filter(Boolean).join(' · '); hello();
  }

  /* ---------- tap: the card finds its own place; drag: you choose ---------- */
  const where = (c) => { const k = R === E.freecell ? g.c.indexOf(c) : -1; if (k >= 0) return { from: 'c' + k, i: 0 }; for (let p = 0; p < g.t.length; p++) { const i = g.t[p].u.indexOf(c); if (i >= 0) return { from: 't' + p, i }; } return null; };
  const can = (a) => a && !G.won && (a.from[0] === 'c' || a.i >= R.start(g, g.t[num(a.from)].u));
  let tipT = 0;
  function tell(k, v, c) { const n = note = { k, v }; hint = null; clearTimeout(tipT); tipT = setTimeout(() => { if (note === n) { note = null; labels(); } }, 6000); say(t(k, v)); draw(); if (c !== undefined) { const e = cards[c]; e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); } }
  function tap(c) {
    if (busy === 2 || G.won) return; if (busy) halt(); if (held) putBack(); const a = where(c); if (!a) return; at.pile = a.from; at.i = a.i;
    if (!can(a)) return tell(R === E.spider ? 'm_suit' : 'm_order', null, c); const m = R.best(g, a.from, a.i); if (m) { go(m); at.pile = null; if (!G.won) cards[c].focus({ preventScroll: true }); return; }
    if (R === E.freecell && a.from[0] === 't') { const l = R.cardsOf(g, a); if (l.length > R.most(g) && g.t.some((p, b) => 't' + b !== a.from && p.u.length && E.val(p.u[p.u.length - 1]) === E.val(l[0]) + 1 && (R.suit(g, p.u[p.u.length - 1]) & 1) !== (R.suit(g, l[0]) & 1))) return tell('m_many', { n: R.most(g) }, c); }
    tell('no_place', null, c);
  }
  function newCards() { if (busy === 2 || G.won || !g.s.length) return; if (busy) halt(); if (held) putBack(); if (R.gap(g)) return tell('fill_first'); go({ k: 'deal' }); }
  let D = null, done = false, tapped = null, dealt = 0; /* the second press of a double click must not move one more card or deal again */
  /* the places where the held cards may lie, with their area on the table */
  function goals(a) {
    const l = [], { w, h, place, top } = L, bottom = Math.max(felt.clientHeight, top + h); g.t.forEach((p, k) => { const to = 't' + k; if (to !== a.from && R.legal(g, { from: a.from, i: a.i, to })) l.push({ to, r: [place[to][0], top, w, bottom - top] }); });
    if (R === E.freecell) { for (let k = 0; k < 4; k++) if (R.legal(g, { from: a.from, i: a.i, to: 'c' + k })) l.push({ to: 'c' + k, r: [...place['c' + k], w, h] }); if (R.legal(g, { from: a.from, i: a.i, to: 'f' })) for (let k = 0; k < 4; k++) l.push({ to: 'f', r: [...place['f' + k], w, h] }); }
    return l;
  }
  const far = (r, x, y) => Math.hypot(Math.max(r[0] - x, 0, x - r[0] - r[2]), Math.max(r[1] - y, 0, y - r[1] - r[3]) * .6);
  function aim() { const x = D.x0 + D.dx + L.w / 2, y = D.y0 + D.dy + L.h * .4; let best = null, most = L.w * .85; D.goals.forEach((q) => { const k = far(q.r, x, y); if (k < most) { most = k; best = q.to; } }); const [ox, oy] = D.home; if (Math.hypot(D.dx, D.dy) < L.w * .35 || (best && far([ox, oy, L.w, L.h], x, y) < most)) best = null; return best; }
  felt.addEventListener('pointerdown', (e) => {
    done = false; if (tapped && e.timeStamp - tapped.t < 260 && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 12) { done = true; return; } const b = e.target.closest('.sc'); if (!b || e.button || D || busy === 2 || G.won || b.classList.contains('back')) return; const c = +b.dataset.c, a = where(c); if (!a) return;
    const x0 = parseFloat(b.style.getPropertyValue('--x')), y0 = parseFloat(b.style.getPropertyValue('--y')); D = { c, a, x: e.clientX, y: e.clientY, dx: 0, dy: 0, x0, y0, home: [x0, y0], id: e.pointerId, moved: false, free: can(a), l: can(a) ? R.cardsOf(g, a) : [], goals: [] }; try { felt.setPointerCapture(e.pointerId); } catch (x) { /* the pointer is gone */ }
  });
  felt.addEventListener('pointermove', (e) => {
    if (!D || e.pointerId !== D.id) return; D.dx = e.clientX - D.x; D.dy = e.clientY - D.y; if (!D.moved) { if (Math.hypot(D.dx, D.dy) < 7) return; D.moved = true; if (busy) halt(); if (held) putBack(); if (D.free) D.goals = goals(D.a); } if (!D.free) return;
    D.l.forEach((c, i) => { const s = cards[c]; s.classList.add('drag'); s.style.setProperty('--dx', D.dx + 'px'); s.style.setProperty('--dy', D.dy + 'px'); s.style.zIndex = 500 + i; }); const to = aim(); if (to !== D.to) { D.to = to; mark(to, 'aim'); }
  });
  /* lets go of the cards in the hand; they lie where they were */
  function drop() { const d = D; D = null; if (d) { d.l.forEach((c) => { const s = cards[c]; s.classList.remove('drag'); s.style.removeProperty('--dx'); s.style.removeProperty('--dy'); }); mark(null, 'aim'); } return d; }
  felt.addEventListener('pointerup', (e) => {
    if (!D || e.pointerId !== D.id) return; const to = D.moved && D.free ? aim() : null, d = drop(); done = true; if (!d.moved) { const x = G, n = G.m.length; tap(d.c); if (G === x && G.m.length > n) tapped = { x: e.clientX, y: e.clientY, t: e.timeStamp }; return; }
    if (!d.free) return tell(R === E.spider ? 'm_suit' : 'm_order', null, d.c); if (!to || !go({ from: d.a.from, i: d.a.i, to })) draw(); else if (!G.won) { at.pile = null; cards[d.c].focus({ preventScroll: true }); }
  });
  const lost = (e) => { if (D && (!e || e.pointerId === D.id)) { drop(); draw(); } };
  felt.addEventListener('pointercancel', lost); addEventListener('blur', () => lost()); document.addEventListener('visibilitychange', () => { if (document.hidden) { lost(); save(); } else catchUp(); }); addEventListener('pageshow', (e) => { if (e.persisted) catchUp(); }); addEventListener('pagehide', () => save());
  /* the keyboard and screen readers send only a click */
  felt.addEventListener('click', (e) => { const b = e.target.closest('.sc'); if (b && !D && !(done && e.detail) && !b.classList.contains('back')) tap(+b.dataset.c); done = false; });
  stock.onclick = (e) => { if (e.timeStamp - dealt < 350) return; dealt = e.timeStamp; if (e.detail) tapped = { x: e.clientX, y: e.clientY, t: e.timeStamp }; newCards(); }; /* a card flies out right under the finger */

  /* ---------- keys: arrows go over the cards, Enter = best place, Space picks up and puts down ---------- */
  const at = { pile: null, i: 0 }; let held = null;
  const rows = () => { const n = COLS(), low = Array.from({ length: n }, (_, k) => 't' + k), top = R === E.spider ? ['s'] : ['c0', 'c1', 'c2', 'c3', 'f0', 'f1', 'f2', 'f3']; top.sort((a, b) => L.place[a][0] - L.place[b][0]); return { top, low }; };
  const spotEl = (p, i) => { if (p === 's') return stock; if (p[0] === 't') { const u = g.t[num(p)].u; return u.length ? cards[u[Math.min(Math.max(i, 0), u.length - 1)]] : spots[p]; } if (p[0] === 'c') return g.c[num(p)] >= 0 ? cards[g.c[num(p)]] : spots[p]; const n = g.f[num(p)]; return n ? cards[num(p) * 13 + n - 1] : spots[p]; };
  function rove() { felt.querySelectorAll('.sc[tabindex="0"]').forEach((e) => { e.tabIndex = -1; }); if (G.won) return; const seen = document.activeElement && felt.contains(document.activeElement) ? document.activeElement.dataset.c : undefined; let e = seen !== undefined && !cards[seen].classList.contains('back') ? cards[seen] : null; if (!e) { const k = g.t.findIndex((p) => p.u.length); if (k >= 0) e = cards[g.t[k].u[g.t[k].u.length - 1]]; } if (e) e.tabIndex = 0; }
  function here() { const a = document.activeElement; if (a === stock) return { p: 's', i: 0 }; if (a && a.dataset.p) return { p: a.dataset.p, i: 0 }; if (a && a.dataset.c !== undefined) { const c = +a.dataset.c, w = where(c); if (w) return { p: w.from, i: w.i }; if (R === E.freecell) return { p: 'f' + R.suit(g, c), i: 0 }; } return { p: 't0', i: 99 }; }
  const putBack = () => { held = null; felt.querySelectorAll('.held').forEach((e) => e.classList.remove('held')); };
  function walk(key) {
    const h = here(), { top, low } = rows(), up2 = h.p[0] !== 't', near = (list, x) => list.slice().sort((a, b) => Math.abs(L.place[a][0] - x) - Math.abs(L.place[b][0] - x))[0]; let p = h.p, i = h.i;
    if (key === 'ArrowLeft' || key === 'ArrowRight') { const list = up2 ? top : low, k = list.indexOf(p) + (key === 'ArrowRight' ? 1 : -1); if (k < 0 || k >= list.length) return; p = list[k]; i = 99; }
    else if (key === 'ArrowUp') { if (up2) return; const n = g.t[num(p)].u.length; if (n && i > 0) i = Math.min(i, n - 1) - 1; else { p = near(top, L.place[p][0]); i = 0; } }
    else { if (up2) { p = near(low, L.place[p][0]); i = 0; } else { if (i >= g.t[num(p)].u.length - 1) return; i++; } }
    const e = spotEl(p, i); if (e === stock && stock.disabled) return; felt.querySelectorAll('.sc[tabindex="0"]').forEach((x) => { x.tabIndex = -1; }); if (e.dataset.c !== undefined) e.tabIndex = 0; e.focus({ preventScroll: true });
  }
  function space() {
    const h = here(); if (held) { const m = { from: held.from, i: held.i, to: h.p[0] === 'f' ? 'f' : h.p }, c = R.cardsOf(g, held)[0]; if (h.p === held.from) { putBack(); say(name(c) + ' · ' + placeName(h.p)); return; } if (h.p !== 's' && R.legal(g, m)) { putBack(); go(m); if (!G.won) cards[c].focus({ preventScroll: true }); } else { say(t('no_place')); } return; }
    if (h.p === 's') return newCards(); if (h.p[0] === 'f') return; const a = { from: h.p, i: h.i }, l = R.cardsOf(g, a); if (!l.length) return; if (!can(a)) return tell(R === E.spider ? 'm_suit' : 'm_order', null, l[0]); if (busy) halt(); held = a; hint = null; note = null; draw(); say(t('say_held', { c: name(l[0]) }));
  }
  felt.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || busy === 2) return; const k = e.key; if (e.repeat && /^(Enter|n|h)$/i.test(k)) { e.preventDefault(); return; }
    if (/^Arrow/.test(k)) { e.preventDefault(); walk(k); } else if (k === ' ') { e.preventDefault(); if (!e.repeat) space(); } else if (k === 'Escape' && held) { e.preventDefault(); say(name(R.cardsOf(g, held)[0]) + ' · ' + placeName(held.from)); putBack(); }
    else if (k === 'u' || k === 'U' || k === 'Backspace') { e.preventDefault(); undo(); } else if (k === 'h' || k === 'H') { e.preventDefault(); help(); } else if ((k === 'n' || k === 'N') && R === E.spider) { e.preventDefault(); newCards(); }
  });
  felt.addEventListener('keyup', (e) => { if (e.key === ' ') e.preventDefault(); });

  /* ---------- help ---------- */
  const stop = () => { clearInterval(auto); busy = 0; }; let auto = 0;
  const halt = () => { job++; clearInterval(auto); busy = 0; if (note && note.k === 'think') note = null; };
  let proofs = null;
  /* how every deal was won before: 210 KB, asked for only when a hint needs it */
  const loadProofs = () => proofs || (proofs = new Promise((ok) => { const s = document.createElement('script'); s.src = HERE.replace(/app\.js.*$/, 'proofs.js') || 'proofs.js'; s.onload = () => ok(window.SF_PROOFS || null); s.onerror = () => { proofs = null; ok(null); }; document.head.append(s); }));
  /* the way to the end from here: a list of moves, false (it cannot be won any more) or null (none found) */
  async function way(mine) {
    const spider = R === E.spider, begin = performance.now(), stored = async () => { const p = await loadProofs(); if (mine !== job || !p) return null; const w = R.way(table(G), spider ? p.spider[G.n][G.no - 1] : p.freecell[G.no - 1]); return w && G.m.every((x, i) => w[i] && E.pack(w[i]) === x) ? w.slice(G.m.length) : null; };
    let asked = spider; if (spider) { const w = await stored(); if (w) return w; }
    for (const size of spider ? [null, { keep: 14, look: 260, end: 5000 }] : [.25, .6]) {
      const s = spider ? R.search(g, size) : R.search(g, 30000, size); for (;;) {
        const from = performance.now(); let r; do { r = s.step(12); } while (r === null && performance.now() - from < 14); if (r || r === false) return r; if (mine !== job || from - begin > 6000) return null;
        if (!asked && (r === undefined || from - begin > 1200)) { asked = true; const w = await stored(); if (w) return w; } if (r === undefined) break; await new Promise((ok) => setTimeout(ok, 0)); if (mine !== job) return null;
      }
    }
    return null;
  }
  async function help() {
    if (G.won || busy === 2) return; if (hint && !note) { const m = hint; return go(m); } if (hint && note && note.k === 'unsure') { return go(hint); }
    if (busy) return; if (held) putBack(); if (plan.length && R.legal(g, plan[0])) return show(plan[0]); const mine = ++job; busy = 1; const slow = setTimeout(() => { if (mine === job) { note = { k: 'think' }; labels(); } }, 220), r = await way(mine); clearTimeout(slow); if (mine !== job) return; busy = 0; note = null;
    if (r && r.length) { plan = r; return show(r[0]); } if (r === false) { hint = null; note = { k: 'lost', undo: 1 }; say(t('lost')); return draw(); }
    const q = R.hint(g, 900).m; hint = q ? q[0] : null; note = q ? { k: 'unsure', undo: 1 } : { k: 'stuck', undo: 1 }; say(t(note.k)); draw(); if (hint) tellHint(hint);
  }
  const tellHint = (m) => say(t('hint') + ' · ' + (m.k ? t('stock_n', { n: g.s.length / 10 }) : name(R.cardsOf(g, m)[0]) + ' → ' + placeName(m.to)));
  function show(m) { hint = m; note = null; draw(); tellHint(m); }
  function finish() { if (busy) return; check(); if (!ending) return; const l = ending.slice(); ending = null; halt(); busy = 2; auto = setInterval(() => { if (!l.length || !go(l.shift())) { stop(); draw(); check(); } }, calm.matches ? 20 : 95); labels(); }

  /* ---------- new game ---------- */
  function choose() {
    halt(); lost(); if (held) putBack(); again(); let kind = G.kind, n = kind === 'spider' ? G.n : 1, shut; const sp = kind === 'spider', mine = games[kind], running = waiting(kind);
    const no = el('input', { id: 'new-no', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '6' }), lab = el('label', { for: 'new-no' }), bad = el('p', { id: 'new-bad', class: 'sf-bad', role: 'alert' }), day = el('button', { type: 'button', class: 'btn', id: 'new-day' });
    const seg = el('div', { class: 'sf-suits', role: 'group', 'aria-label': t('suits_aria') }, ...(sp ? [1, 2, 4].map((k) => el('button', { type: 'button', id: 'new-s' + k, onclick: () => { n = k; paint(); } }, el('b', { text: t('suits' + k) }), el('small', { text: t(k === 1 ? 'lvl_easy' : k === 2 ? 'lvl_medium' : 'lvl_hard') }))) : []));
    const paint = () => { if (sp) [1, 2, 4].forEach((k, i) => seg.children[i].setAttribute('aria-pressed', String(k === n))); lab.textContent = t('no_label', { n: many(kind, n) }); bad.textContent = ''; day.textContent = t('daily') + (wins['day-' + kind + n] === dayKey() ? ' ✓' : ''); };
    const begin = () => { const v = west(no.value.trim()), N = many(kind, n), x = /^\d+$/.test(v) ? +v : 0; if (v && (x < 1 || x > N)) { bad.textContent = t('no_bad', { n: N }); no.focus(); return; } shut(); start(freshGame(kind, n, v ? x : anyDeal(kind, n))); focus(); };
    no.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); begin(); } }); day.onclick = () => { shut(); openDay(kind, n); focus(); };
    const go2 = el('button', { type: 'button', class: 'btn btn-primary', id: 'new-go', text: t('start'), onclick: begin }), same = el('button', { type: 'button', class: 'btn', id: 'new-same', text: t('same_again'), onclick: () => { shut(); start(freshGame(G.kind, G.n, G.no, G.key)); focus(); } }), back = G.key !== 'free' && running ? el('button', { type: 'button', class: 'btn', id: 'new-back', text: t('back_free'), onclick: () => { shut(); start(mine); focus(); } }) : null;
    const focus = () => $('btn-new').focus({ preventScroll: true }); shut = EDU.modal(el('div', { class: 'sf-new' }, sp ? seg : null, lab, no, bad, go2, running ? el('p', { class: 'muted small', id: 'new-warn', text: t('new_p') }) : null, el('div', { class: 'sf-more' }, day, same, back)), { title: t('new_h') }); paint(); close = shut; go2.focus({ preventScroll: true });
  }
  let close = null;
  /* १२ or ۱۲ are 12 too */
  const west = (s) => s.replace(/[٠-٩۰-۹०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g, (c) => { const n = c.charCodeAt(0); return (n & 15) - (n < 1792 ? 0 : 6); });
  /* an own game that is not finished stands behind the daily puzzle */
  const waiting = (kind) => { const x = games[kind]; return !!(x && x.kind === kind && x.key === 'free' && !x.won && Array.isArray(x.m) && x.m.length && replay(x)); };

  $('k-spider').onclick = () => { if (G.kind !== 'spider') { open('spider'); address(); } }; $('k-freecell').onclick = () => { if (G.kind !== 'freecell') { open('freecell'); address(); } };
  $('btn-undo').onclick = $('msg-undo').onclick = undo; $('btn-hint').onclick = help; $('btn-new').onclick = choose; $('btn-end').onclick = finish; $('btn-again').onclick = () => { const k = G.kind, n = G.n; if (G.key === 'free' || !waiting(k)) start(freshGame(k, n, anyDeal(k, n))); else start(games[k]); $('btn-new').focus({ preventScroll: true }); };
  ['big', 'four', 'left', 'moves', 'time', 'snd'].forEach((k) => { const e = $('o-' + k); e.checked = S[k]; e.onchange = () => { S[k] = e.checked; store.set('set', S); measure(); }; });
  setInterval(() => { if (!G || G.won || !G.m.length || document.hidden || document.querySelector('.edu-modal') || (EDU.pane && EDU.pane.now !== 'tool' && innerWidth < 900)) return; G.s++; $('time').textContent = clock(G.s); if (!(G.s % 10)) save(); }, 1000);

  const wish = () => (/^#(spider|freecell)$/.exec(location.hash) || [])[1]; open(wish() || (last.kind === 'freecell' ? 'freecell' : 'spider'));
  addEventListener('hashchange', () => { const w = wish(); if (w && w !== G.kind) open(w); });
  let was = ''; const watch = new ResizeObserver(() => { const k = [box.clientWidth, innerHeight, $('acts').offsetHeight, $('head').offsetHeight].join(); if (k !== was) { was = k; lost(); deal = true; measure(); } }); ['box', 'acts', 'head'].forEach((k) => watch.observe($(k)));
  EDU.onLang(() => { if (close) { close(); close = null; } lost(); measure(); });
  window.__appTest = { g: () => g, G: () => G, R: () => R, L: () => L, start, freshGame, go, check, hint: () => hint, note: () => note, plan: () => plan, ending: () => ending, busy: () => busy, held: () => held, settings: S, measure };
})();
