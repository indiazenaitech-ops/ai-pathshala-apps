/* Talk & Fix (apps/talk-and-fix). One page, two sides: the person who repairs sees the machine, the helpers open the repair book with a code.
   Nothing is sent between the devices: the code alone (engine.js) gives the same book everywhere. The machine stays on the device of the one who repairs;
   the game under way and the settings are kept in EDU.store('talk-and-fix'). */
(function () {
  'use strict';
  const E = window.FIXIT, D = window.DRAW, store = EDU.store('talk-and-fix'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), view = $('view');
  EDU.init({ slug: 'talk-and-fix', title: 'app_title', waKey: 'wa_game' });
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d), num = (v, lo, hi, d) => (typeof v === 'number' && v >= lo && v <= hi ? v : d);
  const pretty = (c) => c.slice(0, 3) + ' ' + c.slice(3), mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, list = (n) => Array.from({ length: n }, (_, i) => i);
  const SIGN = ['ic_sun', 'ic_flower', 'ic_star', 'p_fish', 'ic_leaf', 'g_drop', 'ic_moon', 'p_kite', 'g_umb', 'ic_tree', 'g_spiral', 'g_waves'], COL = ['color_0', 'color_3', 'color_2', 'color_1', 'col_white', 'col_purple'], SHAPE = ['shape_circle', 'pic_square', 'shape_triangle', 'sh_tilt'], BELL = ['bell_0', 'bell_1', 'bell_2'];
  const DIR = [['act_up'], ['act_up', 'act_right'], ['act_right'], ['act_down', 'act_right'], ['act_down'], ['act_down', 'act_left'], ['act_left'], ['act_up', 'act_left']];
  const cName = (c) => t(COL[c]) + ' · ' + t('pt_' + c), sName = (i) => t(SIGN[i]), fName = (s, m) => t(SHAPE[s]) + ' · ' + t('mk_' + m), dName = (d) => DIR[d].map((k) => t(k)).join(' · ');

  let onPaper = false;      /* black and white: the name of a colour stands under its pattern, because the one who repairs may say only "red" */

  /* ---------- small builders ---------- */
  const btn = (id, key, cls, act, vars) => el('button', { type: 'button', class: 'btn ' + (cls || ''), id, text: t(key, vars), onclick: act });
  const icon = (id, key, path, act) => el('button', { type: 'button', class: 'btn icb', id, title: t(key), 'aria-label': t(key), html: '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + path + '</svg>', onclick: act });
  const pic = (html, cls, name) => el('span', name ? { class: cls, html, role: 'img', 'aria-label': name } : { class: cls, html, 'aria-hidden': 'true' });
  const swatch = (c) => (onPaper ? el('span', { class: 'chipn' }, pic(D.color(c), 'chipc', cName(c)), el('small', { 'aria-hidden': 'true', text: t(COL[c]) })) : pic(D.color(c), 'chipc', cName(c))), nn = (n, cls) => el('span', { class: 'nn no-i18n ' + (cls || ''), text: String(n) }), arr = () => el('span', { class: 'ar no-i18n', 'aria-hidden': 'true', text: '→' });
  const say = (m) => { $('sr').textContent = ''; setTimeout(() => { $('sr').textContent = m; }, 30); };

  /* ---------- what is kept ---------- */
  const c0 = obj(store.get('cfg', {})), cfg = { level: int(c0.level, 0, 2, 0), people: int(c0.people, 2, 8, 3), way: ['phone', 'paper', 'one'].includes(c0.way) ? c0.way : 'phone', sound: c0.sound === true };
  const keepCfg = () => store.set('cfg', cfg);
  function readGame(g) {
    g = obj(g); const c = typeof g.code === 'string' ? E.parse(g.code) : null, level = int(g.level, 0, 2, -1), id = int(g.id, 0, E.MACHINES - 1, -1); if (!c || level < 0 || id < 0 || g.over === true) return null;
    const n = E.partsFor(level, c.helpers); if (!Array.isArray(g.done) || g.done.length !== n) return null; const done = g.done.map((x) => (x === 1 ? 1 : 0)); if (done.every(Boolean)) return null;
    return { code: c.code, level, id, done, left: num(g.left, 1, E.LEVELS[level].time * 1000, E.LEVELS[level].time * 1000), spent: num(g.spent, 0, 864e5, 0), wrong: int(g.wrong, 0, 9999, 0), tries: int(g.tries, 1, 3, E.LEVELS[level].tries), calm: g.calm === true, over: false };
  }
  let G = readGame(store.get('game', null)), S = 'home', M = null, cur = 0, act = null, spin = 0, spinAt = 0, last = 0, saved = 0, book = null, qrOn = false, note = null, hint = false, lose = '', way1 = false;
  const keep = () => { if (G) store.set('game', { code: G.code, level: G.level, id: G.id, done: G.done, left: G.left, spent: G.spent, wrong: G.wrong, tries: G.tries, calm: G.calm, over: G.over }); else store.remove('game'); saved = Date.now(); };
  const info = () => E.parse(G.code), load = () => { const c = info(); M = E.machine(c.book, c.helpers, G.level, G.id); };
  if (G) load();
  /* the book may be open in a second tab beside the machine: what the other tab has saved since then is newer than what this one remembers */
  const reread = () => { G = readGame(store.get('game', null)); M = null; act = null; note = null; if (G) load(); }, mine = () => G && S !== 'home' && S !== 'take' && !(S === 'book' && !book.home);
  const newGame = (code) => { G = { code, level: cfg.level, id: EDU.randInt(0, E.MACHINES - 1), done: [], left: E.LEVELS[cfg.level].time * 1000, spent: 0, wrong: 0, tries: E.LEVELS[cfg.level].tries, calm: false, over: false }; load(); G.done = M.parts.map(() => 0); note = null; hint = false; lose = ''; act = null; cur = 0; keep(); };
  const newCode = () => E.code(EDU.randInt(0, E.BOOKS - 1), cfg.people - 1), link = (c) => EDU.shareUrl('en') + '#b=' + c;      /* the address without a language: it opens in the language of each phone */

  /* ---------- soft sounds, off until someone turns them on ---------- */
  let AC = null; const tone = (list) => { if (!cfg.sound) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); list.forEach(([f, at, len]) => { const o = AC.createOscillator(), g = AC.createGain(), s = AC.currentTime + at; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.09, s + .02); g.gain.exponentialRampToValueAtTime(.0005, s + len); o.connect(g).connect(AC.destination); o.start(s); o.stop(s + len + .05); }); } catch (e) { /* no sound here */ } };

  /* ---------- the first screen ---------- */
  function levelButtons(box) {
    box.replaceChildren(...list(3).map((i) => { const L = E.LEVELS[i], v = { n: E.partsFor(i, cfg.people - 1), m: L.time / 60, s: L.cost, k: L.tries }; return el('button', { type: 'button', class: 'opt', dataset: { lv: String(i) }, 'aria-pressed': String(cfg.level === i), onclick: () => { cfg.level = i; keepCfg(); box.querySelectorAll('.opt').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lv === String(i)))); } }, el('b', { text: t(['lv_0', 'sp_normal', 'lvl_hard'][i]) }), el('small', { text: t('lvp_' + i, v) })); }));
  }
  function home() {
    levelButtons($('levels'));
    $('people').replaceChildren(...list(7).map((i) => el('button', { type: 'button', class: 'opt no-i18n', dataset: { n: String(i + 2) }, 'aria-pressed': String(cfg.people === i + 2), text: String(i + 2), onclick: () => { cfg.people = i + 2; keepCfg(); $('people').querySelectorAll('.opt').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.n === String(i + 2)))); levelButtons($('levels')); } })));
    const a = $('again'); a.hidden = !(G && !G.over); a.replaceChildren(); if (!a.hidden) a.append(el('p', { class: 'lab', text: t('waits', { n: G.done.filter(Boolean).length, m: G.done.length }) }), btn('back', 'go_on', 'btn-primary', () => { note = null; go('pause'); }));
    $('sound').checked = cfg.sound;
  }

  /* ---------- screens ---------- */
  function go(s, quiet) { stopNeedle(); S = s; last = Date.now(); draw(); if (!quiet) { window.scrollTo(0, 0); const h = view.querySelector('h2, h3'); if (s !== 'home' && h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } }
  function draw() { $('home').hidden = S !== 'home'; view.hidden = S === 'home'; if (S === 'home') { view.replaceChildren(); home(); return; } view.replaceChildren(...{ give, take, play, pause, cover, end, book: bookView }[S]()); }
  const start = (code) => { newGame(code); go('give'); };
  const leave = () => { keep(); go('home'); $('go').focus({ preventScroll: true }); };

  /* handing out the book */
  function give() {
    const c = info(), ways = [['phone', '📱', 'w_phone'], ['paper', '🖨️', 'w_paper'], ['one', '🤲', 'way_pass']], box = el('div', { class: 'stackb', id: 'waybox' });
    if (cfg.way === 'phone') {
      box.append(el('p', { class: 'mb0', text: t('phone_p') }), el('div', { class: 'code no-i18n', id: 'thecode', text: pretty(c.code) }),
        el('div', { class: 'row2' }, btn('copy', 'btn_copy_link', '', () => EDU.copy(link(c.code))), el('a', { class: 'btn btn-wa', id: 'wa', target: '_blank', rel: 'noopener', href: 'https://wa.me/?text=' + encodeURIComponent(t('wa_book', { code: pretty(c.code), url: link(c.code) })), text: 'WhatsApp' }), btn('qrb', 'qr_b', '', () => { qrOn = !qrOn; draw(); $('qrb').focus(); if (qrOn && $('qr')) $('qr').scrollIntoView({ block: 'center' }); })));
      $q(box, '#qrb').setAttribute('aria-expanded', String(qrOn)); if (qrOn) box.append(qr(link(c.code)));
    } else if (cfg.way === 'paper') box.append(el('p', { class: 'mb0', text: t(c.helpers > 1 ? 'paper_p' : 'paper_1') }), btn('print', 'print_book', 'btn-accent', () => printBook(c)));
    else box.append(el('p', { class: 'mb0', text: t('one_p') }));
    return [el('section', { class: 'card stack' }, el('h2', { text: t('give_h') }), el('p', { class: 'mb0 muted', text: t('give_p') }),
      el('div', { class: 'ways', role: 'group', 'aria-label': t('give_h') }, ...ways.map(([w, i, k]) => el('button', { type: 'button', class: 'opt', dataset: { way: w }, 'aria-pressed': String(cfg.way === w), onclick: () => { cfg.way = w; keepCfg(); draw(); $q(view, '[data-way="' + w + '"]').focus(); } }, el('span', { 'aria-hidden': 'true', text: i }), t(k)))), box,
      btn('begin', 'begin', 'btn-primary big', () => { note = null; go('play'); })), el('div', { class: 'row' }, btn('quit', 'back', 'btn-ghost', () => { if (!G.spent) { G = null; keep(); } go('home'); }))];
  }
  /* someone else becomes the mechanic with a code that is already in use: choose a level, and nothing runs before the machine is asked for */
  let takes = '';
  function takeOver(c) { takes = c.code; cfg.people = c.helpers + 1; cfg.way = 'phone'; keepCfg(); go('take'); }
  function take() {
    const lv = el('div', { class: 'levels', id: 'levels3', role: 'group', 'aria-label': t('level') }); levelButtons(lv);
    return [el('section', { class: 'card stack' }, el('h2', { text: t('fix_code') }), el('div', { class: 'code no-i18n', text: pretty(takes) }), el('p', { class: 'mb0 muted', text: t('give_p') }), lv, btn('begin2', 'show_m', 'btn-primary big', () => { book = null; unmark(); newGame(takes); go('play'); })),
      el('div', { class: 'row' }, btn('quit2', 'back', 'btn-ghost', () => { if (book) go('book'); else go('home'); }))];
  }
  const $q = (box, q) => box.querySelector(q);
  function qr(text) { const q = window.QRGen ? QRGen.encode(text, 'M') : { ok: false }; if (!q.ok) return el('p', { text }); let d = ''; q.modules.forEach((r, y) => r.forEach((on, x) => { if (on) d += `M${x + 3} ${y + 3}h1v1h-1z`; })); return el('div', { class: 'qr', id: 'qr', role: 'img', 'aria-label': t('scan_qr'), html: `<svg viewBox="0 0 ${q.size + 6} ${q.size + 6}" shape-rendering="crispEdges" aria-hidden="true"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>` }); }

  /* ---------- the machine ---------- */
  const share = () => G.done.filter(Boolean).length / G.done.length, scene = (p, fin) => el('div', { class: fin ? 'won' : '', id: 'scene', html: D.scene(M.theme, p, fin) }), timed = () => E.LEVELS[G.level].time && !G.calm;
  function fresh(p) { return [() => ({ v: -1 }), () => ({ v: p.start.slice() }), () => ({ v: p.start }), () => ({ v: [] }), () => ({ v: [1, 1, 1] }), () => ({ v: 0, up: 1, on: false }), () => ({ v: [-1, -1, -1], from: 0 }), () => ({ v: [] })][p.k](); }
  function play() {
    if (G.done[cur] !== 0) cur = G.done.indexOf(0); const p = M.parts[cur], L = E.LEVELS[G.level]; if (!act || act.i !== cur) act = Object.assign({ i: cur }, fresh(p));
    const top = el('div', { class: 'ptop' }, el('h2', { text: t('th_' + M.theme) }), timed() ? el('span', { class: 'clock no-i18n', id: 'clock', role: 'timer', 'aria-label': t('left_t'), text: mmss(G.left) }) : el('span', { class: 'badge', text: t('no_clock') }), L.tries && !G.calm ? el('span', { class: 'no-i18n', id: 'tries', role: 'img', 'aria-label': t('tries_n', { n: G.tries }), title: t('tries_n', { n: G.tries }), text: '🔧 ' + G.tries }) : null,
      el('div', { class: 'tools' }, icon('pause', 'pause', '<path class="s" d="M14 10h6v28h-6zM28 10h6v28h-6z"/>', () => { keep(); go('pause'); }), icon('leave', 'close', '<path d="M12 12L36 36M36 12L12 36"/>', leave)));
    const chips = el('div', { class: 'chips', role: 'group', 'aria-label': t('parts_l') }, ...M.parts.map((q, i) => { const b = el('button', { type: 'button', class: 'pc' + (G.done[i] ? ' done' : ''), id: 'pc-' + i, html: D.kind(q.k), 'aria-label': t('k_' + q.k) + (G.done[i] ? ' · ' + t('works') : ''), onclick: () => { if (i === cur) return; stopNeedle(); cur = i; act = null; note = null; hint = false; draw(); $('pc-' + i).focus(); } }); if (i === cur) b.setAttribute('aria-current', 'true'); b.disabled = !!G.done[i] || (L.order && i !== cur); return b; }));
    const help = L.order || hint, panel = el('section', { class: 'card part', id: 'part', dataset: { kind: E.KINDS[p.k] } },
      el('div', { class: 'phead' }, pic(D.kind(p.k), 'pi'), el('h3', { text: t('k_' + p.k) }), help ? null : btn('hint', 'pane_help', 'btn-sm', () => { hint = true; draw(); $('say').tabIndex = -1; $('say').focus(); })),
      help ? el('p', { class: 'say callout accent', id: 'say', text: t('say_' + p.k) }) : null, PLATE[p.k](p), actions(p), el('p', { id: 'msg', class: 'callout ' + (note ? note[0] : ''), text: note ? note[1]() : '' }));
    return [top, scene(share()), chips, panel, cfg.way === 'one' ? btn('pass', 'to_book', 'btn-accent big', () => { way1 = true; keep(); go('cover'); }) : cfg.way === 'phone' ? el('p', { class: 'center muted mb0', id: 'remind' }, t('book_code') + ' ', el('b', { class: 'no-i18n', dir: 'ltr', text: pretty(G.code) })) : null].filter(Boolean);
  }
  const ready = (p) => (p.k === 0 ? act.v >= 0 : p.k === 3 || p.k === 7 ? act.v.length === 4 : p.k === 6 ? act.v.every((x) => x >= 0) : true);
  function actions(p) {
    const box = el('div', { class: 'acts' });
    if (p.k === 5) box.append(btn('needle', act.on ? 'ndl_stop' : 'ndl_go', 'btn-primary big', () => { if (act.on) { if (Date.now() - spinAt > 600) tryIt(p); /* a double tap is no answer */ } else { act.on = true; spinAt = Date.now(); note = null; draw(); $('needle').focus(); spin = setInterval(turn, G.calm ? 2400 : E.LEVELS[G.level].step); } }));
    else { const b = btn('try', 'try_b', 'btn-primary big', () => tryIt(p)); b.disabled = !ready(p); if ((p.k === 3 || p.k === 7) && act.v.length) box.append(btn('undo', 'clear', '', () => { act.v = []; redo('undo'); })); box.append(b); }
    return box;
  }
  /* the plate again after a touch, with the finger's (or the keyboard's) place kept */
  function redo(id) { note = null; draw(); const b = $(id); if (b && !b.disabled) b.focus({ preventScroll: true }); else { const f = view.querySelector('.plate button'); if (f) f.focus({ preventScroll: true }); } }
  function stopNeedle() { clearInterval(spin); spin = 0; if (act && act.on) act.on = false; }
  function turn() { const n = E.COLORS; act.v += act.up; if (act.v <= 0 || act.v >= n - 1) act.up = act.v <= 0 ? 1 : -1; const N = $('ndl'); if (!N) return stopNeedle(); N.style.transform = 'rotate(' + deg(act.v) + 'deg)'; view.querySelectorAll('.meter .lamp').forEach((l, i) => l.classList.toggle('at', i === act.v)); $('ndl-say').textContent = cName(M.parts[cur].zones[act.v]); }
  const deg = (i) => -75 + i * 30, P = (c) => el('div', { class: 'plate ' + (c || '') });
  const plate = (node) => { const x = P(); x.append(...[].concat(node)); return x; }, lampC = (c, key) => pic(D.color(c), 'lamp', (key ? t(key) + ': ' : '') + cName(c));
  const PLATE = [
    (p) => plate(el('div', { class: 'wires' }, ...p.w.map((c, i) => el('button', { type: 'button', class: 'wire', id: 'w-' + i, html: D.wire(c, i), 'aria-label': t('wire_a', { n: i + 1 }) + ': ' + cName(c), 'aria-pressed': String(act.v === i), onclick: () => { act.v = act.v === i ? -1 : i; redo('w-' + i); } })))),
    (p) => plate([pic(D.sign(p.sign), 'sign', sName(p.sign)), el('div', { class: 'sws' }, ...act.v.map((v, i) => el('button', { type: 'button', class: 'lever', id: 's-' + i, html: D.lever(v), 'aria-label': t('sw_a', { n: i + 1 }) + ': ' + t(v ? 'act_up' : 'act_down'), onclick: () => { act.v[i] = 1 - act.v[i]; tone([[320 + 80 * act.v[i], 0, .08]]); redo('s-' + i); } })))]),
    (p) => plate([el('div', { class: 'lamps' }, lampC(p.a, 'lamp_l'), lampC(p.b, 'lamp_r')), el('div', { class: 'dial' }, el('div', { class: 'hub', style: { transform: 'rotate(' + act.v * 60 + 'deg)' } }), ...p.ring.map((s, i) => el('button', { type: 'button', id: 'd-' + i, html: D.sign(s), 'aria-label': sName(s), 'aria-pressed': String(act.v === i), style: { left: 50 + 40 * Math.sin(i * Math.PI / 3) + '%', top: 50 - 40 * Math.cos(i * Math.PI / 3) + '%' }, onclick: () => { act.v = i; redo('d-' + i); } })))]),
    (p) => plate([el('div', { class: 'lamps' }, lampC(p.lamp, 'lamp')), el('div', { class: 'signs' }, ...p.s.map((s, i) => { const at = act.v.indexOf(i); return el('button', { type: 'button', id: 'g-' + i, class: at < 0 ? '' : 'on', html: D.sign(s), 'aria-label': sName(s) + (at < 0 ? '' : ': ' + (at + 1)), onclick: () => { if (at < 0) act.v.push(i); else act.v.splice(at, 1); redo('g-' + i); } }, at < 0 ? null : el('span', { class: 'no no-i18n', text: String(at + 1) })); }))]),
    (p) => plate(el('div', { class: 'figs' }, ...p.f.map(([s, m], i) => { const step = (d, id) => () => { act.v[i] = (act.v[i] + d + 10) % 10; redo(id); say(String(act.v[i])); }; return el('div', { role: 'group', 'aria-label': fName(s, m) }, pic(D.fig(s, m), 'fig'), el('button', { type: 'button', id: 'u-' + i, text: '+', 'aria-label': t('more_a'), class: 'no-i18n', onclick: step(1, 'u-' + i) }), el('output', { class: 'no-i18n', id: 'o-' + i, text: String(act.v[i]) }), el('button', { type: 'button', id: 'n-' + i, text: '−', 'aria-label': t('less_a'), class: 'no-i18n', onclick: step(-1, 'n-' + i) })); }))),
    (p) => plate([pic(D.arrow(p.dir), 'sign arrowp', t('arrow') + ': ' + dName(p.dir)), el('div', { class: 'meter' }, ...p.zones.map((c, i) => { const x = lampC(c); x.style.left = 50 + 41 * Math.sin(deg(i) * Math.PI / 180) + '%'; x.style.top = 88 - 71 * Math.cos(deg(i) * Math.PI / 180) + '%'; if (i === act.v) x.classList.add('at'); return x; }), el('div', { class: 'needle', id: 'ndl', style: { transform: 'rotate(' + deg(act.v) + 'deg)' } })), el('span', { class: 'sr', id: 'ndl-say', 'aria-live': 'polite' })]),
    (p) => { const y = (i, n) => (i + .5) * 100 / n, lines = act.v.map((o, i) => (o < 0 ? '' : `<path d="M0 ${y(i, 3)}C50 ${y(i, 3)} 50 ${y(o, 4)} 100 ${y(o, 4)}"/>`)).join('');
      return plate(el('div', { class: 'pipes' }, el('div', { class: 'ins' }, ...p.rings.map((n, i) => el('button', { type: 'button', id: 'i-' + i, html: D.pipe(n), 'aria-label': t('rings', { n }) + (act.v[i] < 0 ? '' : ' · ' + t('joined', { x: cName(p.out[act.v[i]]) })), 'aria-pressed': String(act.from === i), onclick: () => { act.from = i; redo('i-' + i); } }))), el('span', { style: { display: 'contents' }, html: `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${lines}</svg>` }),
        el('div', { class: 'outs' }, ...p.out.map((c, i) => el('button', { type: 'button', id: 'e-' + i, html: D.color(c), 'aria-label': t('join_to', { x: cName(c) }), onclick: () => { const f = act.from, was = act.v.indexOf(i); if (was >= 0) act.v[was] = -1; act.v[f] = i; const nx = act.v.indexOf(-1); if (nx >= 0) act.from = nx; redo('e-' + i); say(t('rings', { n: p.rings[f] }) + ' · ' + t('joined', { x: cName(c) })); } }))))); },
    (p) => plate([el('div', { class: 'lamps', role: 'img', 'aria-label': p.lamps.map((x) => t(x ? 'lit' : 'dark')).join(' · ') }, ...p.lamps.map((x) => pic(D.bulb(x), 'bulb'))), el('div', { class: 'seqs', role: 'img', 'aria-label': act.v.length ? act.v.map((b) => t(BELL[b])).join(' · ') : '0' }, ...list(4).map((i) => el('span', { class: 'slot' + (i < act.v.length ? ' on' : ''), html: i < act.v.length ? D.bell(act.v[i], .82) : '' }))), el('div', { class: 'bells' }, ...list(3).map((b) => el('button', { type: 'button', id: 'b-' + b, html: D.bell(b, 1.7), 'aria-label': t(BELL[b]), onclick: () => { if (act.v.length >= 4) return; act.v.push(b); tone([[[880, 660, 440][b], 0, .5]]); redo('b-' + b); } })))])
  ];
  function tryIt(p) {
    const right = E.check(info().book, p, act.v), L = E.LEVELS[G.level]; stopNeedle();
    if (right) { G.done[cur] = 1; act = null; hint = false; tone([[523, 0, .2], [659, .14, .3]]); if (G.done.every(Boolean)) { G.over = true; keep(); say(t('win_' + M.theme)); return go('end'); } note = ['success', () => t('ok_1')]; cur = G.done.indexOf(0); keep(); draw(); say(t('ok_1') + ' · ' + t('k_' + M.parts[cur].k)); const h = view.querySelector('#part h3'); h.tabIndex = -1; h.focus({ preventScroll: true }); return; }
    G.wrong++; tone([[330, 0, .16]]); act = Object.assign({ i: cur }, fresh(p), p.k === 3 || p.k === 7 ? {} : { v: act.v });
    let cost = ''; if (!G.calm && L.cost) { G.left = Math.max(1, G.left - L.cost * 1000); cost = 'cost_s'; } if (!G.calm && L.tries) { G.tries--; cost = 'tries_n'; }
    if (!G.calm && L.tries && G.tries <= 0) return lost('no_tries');
    const k = 'no_' + G.wrong % 2, n = G.tries; note = ['warning', () => t(k) + (cost ? ' · ' + t(cost, { n: cost === 'cost_s' ? L.cost : n }) : '')]; keep(); draw(); say(note[1]()); const b = $('needle') || $('try'); (b && !b.disabled ? b : view.querySelector('.plate button')).focus({ preventScroll: true });
  }
  const lost = (why) => { lose = why; G.tries = Math.max(1, G.tries); G.left = Math.max(1, G.left); G.calm = true; keep(); say(t(why)); go('end'); };

  /* covered: a pause, or the one phone on its way to the other side */
  function pause() { return [el('section', { class: 'card cover' }, el('div', { class: 'em', 'aria-hidden': 'true', text: '⏸️' }), el('h2', { text: t('paused') }), el('p', { class: 'mb0', text: t('book_code') + ' ' }, el('b', { class: 'no-i18n', dir: 'ltr', text: pretty(G.code) })), btn('resume', 'resume', 'btn-primary big', () => go('play')), btn('leave', 'close', '', leave))]; }
  function cover() { return [el('section', { class: 'card cover' }, el('div', { class: 'em', 'aria-hidden': 'true', text: way1 ? '📖' : '🧰' }), el('h2', { text: t(way1 ? 'to_book' : 'to_mach') }), timed() ? el('p', { class: 'mb0 muted', text: t('waiting') }) : null, btn('show', way1 ? 'open_book' : 'show_m', 'btn-primary big', () => { if (way1) { book = { c: info(), who: 0, k: M.parts[cur].k, home: true }; go('book'); } else go('play'); }))]; }

  /* the end, good or not yet */
  function end() {
    const ok = G.over, c = info(); cfg.people = c.helpers + 1; const lv = el('div', { class: 'levels', id: 'levels2', role: 'group', 'aria-label': t('level') }); levelButtons(lv);
    const next = () => { newGame(G.code); go(cfg.way === 'one' ? 'cover' : 'play'); }, same = el('section', { class: 'card stack' }, el('h2', { text: t('next_h') }), el('p', { class: 'mb0', text: cfg.way === 'phone' ? t('next_p') : t('next_o') }), cfg.way === 'phone' ? el('div', { class: 'code no-i18n', text: pretty(c.code) }) : null, cfg.way === 'phone' ? btn('openb', 'open_book', 'btn-accent', () => openBook(c, c.helpers > 1 ? null : 0)) : null, lv,
      btn('next', 'next_m', ok ? 'btn-primary big' : 'big', () => { way1 = false; next(); }), btn('newbook', 'new_b', '', () => { newGame(newCode()); go('give'); }), btn('home2', 'new_game', 'btn-ghost', () => { if (ok) { G = null; keep(); } go('home'); }));
    const talk = el('section', { class: 'card', id: 'talk' }, el('h2', { text: t('talk_h') }), el('ul', { class: 'steps' }, ...[1, 2, 3].map((i) => el('li', { text: t('q_' + i) }))));
    const head = el('section', { class: 'card stack center' }, scene(ok ? 1 : share(), ok), el('h2', { text: ok ? t('win_' + M.theme) : t(lose || 'time_up') }), ok ? el('p', { class: 'mb0', id: 'result', text: t('won_t', { t: mmss(G.spent), n: G.wrong }) }) : el('p', { class: 'mb0', text: t('lose_p') }), ok ? null : btn('calm', 'calm', 'btn-primary big', () => { note = null; act = null; go('play'); }));
    return [head, el('div', { class: 'two even' }, talk, same)];
  }

  /* ---------- the repair book ---------- */
  const tile = (...x) => el('div', { class: 'tile' }, ...x), tiles = (cls, x) => el('div', { class: 'tiles ' + cls }, ...x), txt = (...x) => el('span', { class: 'txt' }, ...x), pip = (html, name) => pic(html, 'pic', name);
  const numTo = (n, x) => tile(nn(n + 1), arr(), x);
  const PAGE = [
    [(b) => tiles('', b.num.map((n, c) => tile(swatch(c), arr(), nn(n + 1)))), (b) => tiles('t1', b.rule.map((r, n) => { if (r.last) return numTo(n, txt(t('r_last'))); if (r.col === undefined) return numTo(n, txt(t('r_pos', { n: r.at }))); const s = txt(); t('r_col', { n: r.at, c: '\u0001' }).split('\u0001').forEach((x, i) => s.append(...(i ? [swatch(r.col), x] : [x]))); return numTo(n, s); }))],
    [(b) => tiles('', b.sign.map((s, n) => tile(pip(D.sign(s), sName(s)), arr(), nn(n + 1)))), (b) => tiles('', b.pat.map((p, n) => numTo(n, el('span', { class: 'mini', role: 'img', 'aria-label': p.map((v) => t(v ? 'act_up' : 'act_down')).join(' · '), html: p.map((v) => D.lever(v)).join('') }))))],
    [(b) => el('div', { class: 'scroll-x', tabindex: '0', role: 'group', 'aria-label': t('h_2_1') }, el('table', { class: 'grid-t' }, el('thead', {}, el('tr', {}, el('td'), el('th', { colspan: '3', scope: 'colgroup', text: t('lamp_r') })), el('tr', {}, el('td', { style: { fontWeight: 700, fontSize: '.88rem' }, text: t('lamp_l') }), ...b.col.map((c) => el('th', { scope: 'col' }, swatch(c))))), el('tbody', {}, ...b.col.map((c, r) => el('tr', {}, el('th', { scope: 'row' }, swatch(c)), ...list(3).map((k) => el('td', {}, nn(b.num[r * 3 + k] + 1)))))))), (b) => tiles('', b.sign.map((s, n) => numTo(n, pip(D.sign(s), sName(s)))))],
    [(b) => tiles('t3', b.num.map((n, s) => tile(pip(D.sign(s), sName(s)), nn(n + 1)))), (b) => tiles('t1', b.col.map((c, i) => tile(swatch(c), arr(), txt(t('or_' + b.order[i])))))],
    [(b) => tiles('', b.val.map((n, s) => tile(pip(D.shape(s), t(SHAPE[s])), arr(), nn(n)))), (b) => tiles('', b.op.map((o, m) => tile(pip(D.mark(m), t('mk_' + m)), arr(), nn(E.OPS[o][0] + ' ' + E.OPS[o][1], 'op'))))],
    [(b) => tiles('', b.num.map((n, d) => tile(pip(D.arrow(d), dName(d)), arr(), nn(n + 1)))), (b) => tiles('', b.col.map((c, n) => numTo(n, swatch(c))))],
    [(b) => tiles('', b.num.map((n, i) => tile(pic(D.pipe(i + 1), 'pipepic', t('rings', { n: i + 1 })), arr(), nn(n + 1)))), (b) => tiles('', b.col.map((c, n) => numTo(n, swatch(c))))],
    [(b) => el('div', { class: 'scroll-x', tabindex: '0', role: 'group', 'aria-label': t('h_7_1') }, el('table', { class: 'grid-t' }, el('thead', {}, el('tr', {}, el('td'), el('th', { colspan: '4', scope: 'colgroup', text: t('how_lit') })), el('tr', {}, el('td'), ...list(4).map((i) => el('th', { scope: 'col', class: 'no-i18n', text: String(i + 1) })))), el('tbody', {}, ...[0, 1].map((r) => el('tr', {}, el('th', { scope: 'row', class: 'side', text: t(r ? 'first_no' : 'first_yes') }), ...list(4).map((i) => el('td', {}, nn(b.num[r * 4 + i] + 1)))))))), (b) => tiles('', b.seq.map((s, n) => numTo(n, el('span', { class: 'mini', role: 'img', 'aria-label': s.map((x) => t(BELL[x])).join(' · '), html: s.map((x) => D.bell(x, .72)).join('') }))))]
  ];
  const stepCard = (c, k, s, extra) => el('section', { class: 'card step', dataset: { step: k + '-' + s } }, el('p', { class: 'st', text: t('st_' + s) }), el('h3', { text: t('h_' + k + '_' + s) }), PAGE[k][s - 1](E.book(c.book)[E.KINDS[k]]), extra || null);
  function bookView() {
    const c = book.c, n = c.helpers, foot = book.home ? btn('passback', 'to_mach', 'btn-accent big', () => { way1 = false; go('cover'); }) : null;
    const head = el('div', { class: 'ptop' }, el('h2', { text: t('book_h') }), el('b', { class: 'no-i18n', id: 'bcode', dir: 'ltr', text: pretty(c.code) }), book.home && timed() ? el('span', { class: 'clock no-i18n', id: 'clock', role: 'timer', 'aria-label': t('left_t'), text: mmss(G.left) }) : null, book.who === null || n < 2 || book.home ? null : btn('rewho', 'rewho', 'btn-sm', () => { book.who = null; mark(); go('book'); }));
    if (book.who === null) return [head, el('section', { class: 'card stack' }, el('h2', { text: t('who_h') }), el('p', { class: 'mb0', text: t('who_p') }), el('div', { class: 'row2' }, ...list(n).map((i) => btn('who-' + (i + 1), 'who_n', 'btn-lg', () => { book.who = i + 1; book.k = -1; mark(); go('book'); }, { n: i + 1 }))), btn('who-0', 'whole', '', () => { book.who = 0; mark(); go('book'); })), away()];
    const mine = (k, s) => !book.who || E.owner(k, s, n) === book.who, ks = list(8).filter((k) => mine(k, 1) || mine(k, 2)); if (!ks.includes(book.k)) book.k = ks[0];
    const k = book.k, cards = [1, 2].map((s) => (mine(k, s) ? stepCard(c, k, s) : el('p', { class: 'callout accent mb0', dataset: { other: String(s) }, text: t('with_h', { s: t('st_' + s), n: E.owner(k, s, n) }) })));
    return [head, el('p', { class: 'mb0 muted', text: book.who ? t('who_n', { n: book.who }) + ' · ' + t('half_p') : t('book_p') }), el('div', { class: 'pages', role: 'group', 'aria-label': t('pages_l') }, ...ks.map((i) => { const b = el('button', { type: 'button', id: 'k-' + i, html: D.kind(i), onclick: () => { book.k = i; draw(); $('k-' + i).focus({ preventScroll: true }); } }, el('span', { text: t('k_' + i) })); if (i === k) b.setAttribute('aria-current', 'true'); return b; })),
      el('div', { class: 'two even', id: 'steps' }, ...cards), foot, book.home ? null : away()].filter(Boolean);
  }
  const away = () => el('div', { class: 'row' }, btn('printb', 'print_book', '', () => printBook(book.c)), btn('takeb', 'fix_code', '', () => takeOver(book.c)), btn('own', 'new_game', 'btn-ghost', () => { book = null; unmark(); reread(); go('home'); }));
  const unmark = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file */ } };
  const mark = () => { try { history.replaceState(null, '', location.pathname + location.search + '#b=' + book.c.code + (book.who === null ? '' : '-' + book.who)); } catch (e) { /* file */ } };

  /* the whole book on paper: black and white, one box for every step, to cut out and share */
  function paper(c) {
    onPaper = true;
    $('paper').replaceChildren(el('div', { class: 'top' }, el('div', {}, el('h1', { text: t('book_h') + ' · ' + t('app_title') }), el('p', { class: 'mb0', text: t('book_p') })), el('div', { class: 'code no-i18n', text: pretty(c.code) })),
      ...list(8).map((k) => el('div', { class: 'pair' }, ...[1, 2].map((s) => { const x = stepCard(c, k, s); x.prepend(el('div', { class: 'phead' }, pic(D.kind(k), 'pi'), el('h2', { text: t('k_' + k) }), c.helpers > 1 ? el('b', { text: t('who_n', { n: E.owner(k, s, c.helpers) }) }) : null)); return x; }))));
    onPaper = false;
  }
  function printBook(c) { paper(c); document.body.classList.add('tf-paper'); try { window.print(); } catch (e) { /* no printer here */ } }
  window.addEventListener('beforeprint', () => { const c = S === 'book' ? book.c : S === 'give' ? info() : null; if (c) { paper(c); document.body.classList.add('tf-paper'); } });
  window.addEventListener('afterprint', () => { document.body.classList.remove('tf-paper'); $('paper').replaceChildren(); });

  /* ---------- the clock ---------- */
  setInterval(() => {
    const now = Date.now(), dt = Math.min(1500, Math.max(0, now - last)); last = now; if (!G || G.over || !(S === 'play' || (S === 'book' && book.home))) return; G.spent += dt;      /* a phone that sleeps does not use up the time */
    if (timed()) { const was = G.left; G.left -= dt; if (G.left <= 0) { G.left = 1; if (S === 'book') book = null; return lost('time_up'); } const c = $('clock'), s = mmss(G.left); if (c && c.textContent !== s) { c.textContent = s; c.classList.toggle('low', G.left < 60000); } [60000, 30000].forEach((x) => { if (was > x && G.left <= x) say(t('left_t') + ': ' + mmss(x)); }); }
    if (now - saved > 4000) keep();
  }, 250);
  window.addEventListener('pagehide', () => { if (mine()) keep(); });

  /* ---------- the code, typed or in the link ---------- */
  const bad = (key) => { $('err').textContent = t(key); $('err').dataset.k = key; $('err').hidden = false; $('code').setAttribute('aria-invalid', 'true'); };
  const typed = () => { const c = E.parse($('code').value); if (!c) { bad('e_code'); $('code').focus(); return null; } return c; };
  $('code').addEventListener('input', () => { $('err').hidden = true; $('code').removeAttribute('aria-invalid'); });
  $('join').addEventListener('submit', (e) => { e.preventDefault(); const c = typed(); if (c) openBook(c, c.helpers > 1 ? null : 0); });
  $('fix').addEventListener('click', () => { const c = typed(); if (c) { book = null; takeOver(c); } });
  $('go').addEventListener('click', () => { qrOn = false; start(newCode()); });
  $('sound').addEventListener('change', () => { cfg.sound = $('sound').checked; keepCfg(); tone([[523, 0, .3]]); });
  function openBook(c, who) { book = { c, who, k: 0, home: false }; mark(); go('book'); }
  function route() { const m = /^#b=([^-]*)(?:-(\d))?$/.exec(location.hash); if (!m) return false; let s = m[1]; try { s = decodeURIComponent(s); } catch (e) { /* as it is */ } const c = E.parse(s); if (!c) { go('home', true); $('code').value = E.digits(s).slice(0, 12); bad('e_code'); return true; } if (mine()) keep(); const w = m[2] === undefined ? null : Number(m[2]); openBook(c, c.helpers < 2 ? 0 : w !== null && w <= c.helpers ? w : null); return true; }
  window.addEventListener('hashchange', route);
  EDU.onLang(() => { if (act && act.on) stopNeedle(); if (S === 'home') home(); else draw(); if (!$('err').hidden) $('err').textContent = t($('err').dataset.k); });
  /* "How do you want to play?" (shared/play.js): how the others get the repair book; it can still be changed after Start */
  const way = (w) => () => { cfg.way = w; keepCfg(); };
  EDUPlay({ box: $('ways'), ways: [{ id: 'own', n: [2, 8], pick: way('phone') }, { id: 'one', n: [2, 8], pick: way('one') }, { id: 'paper', sub: () => t('print_book'), pick: way('paper') }], now: () => (cfg.way === 'phone' ? 'own' : cfg.way) });
  if (!route()) home();
  window.__appTest = { s: () => ({ S, G: G && JSON.parse(JSON.stringify(G)), M, cur, act, book, cfg }), hurry: (ms) => { G.left = ms; }, begin: (code, level, id) => { cfg.level = level; newGame(code); G.id = id; load(); G.done = M.parts.map(() => 0); keep(); go('play'); }, solve: () => E.solve(info().book, M.parts[cur]), link: () => link(G.code) };
})();
