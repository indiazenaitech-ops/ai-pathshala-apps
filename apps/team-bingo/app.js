/* Team Bingo: the page. Host: set up, link, list, check, winners, paper cards. Player: name, card, ticks, claim line.
   There is no server: the card is worked out from the link and the name (engine.js), ticks stay on the device.
   Live rooms (shared/live.js) are at the end: the card comes from the round's seed and the person's id, a bingo is sent and checked by itself. */
(function () {
  'use strict';
  const { el, t, $ } = EDU, B = window.BINGO, S = EDU.store('team-bingo');
  EDU.init({ slug: 'team-bingo', title: 'app_title', waKey: 'wa_game', paper: true });
  if (matchMedia('(max-width: 899px)').matches) document.getElementById('moreSet').open = false;   /* phone: size, goal and time are one tap away */
  const ICON = ['🤝', '💻', '🏢', '🎉', '✏️'], MEDAL = ['🥇', '🥈', '🥉'], TIMES = [10, 15, 30, 60, 0], MAX_PRINT = 60;
  const show = (id, on) => { $(id).hidden = !on; };
  const setText = (id, s) => { $(id).textContent = s; };
  const pageDir = () => document.documentElement.dir || 'ltr';

  /* ---------- words ---------- */
  const words = (g) => (g.own ? g.own : (APP_CONTENT[EDU.lang] || APP_CONTENT.en)[g.pack]);
  const lineText = (g, i) => words(g)[i] || '';
  const lineName = (g, id) => id === B.CORNERS ? t('corners') : id === B.FULL ? t('full') : id < g.z ? t('row_n', { n: id + 1 }) : id < 2 * g.z ? t('col_n', { n: id - g.z + 1 }) : t('dia_n', { n: id - 2 * g.z + 1 });
  const lineNames = (g, ids) => ids.map((id) => lineName(g, id)).join(' + ');
  const goalName = (g) => t('goal_is', { g: t('g' + g.g) });

  /* ---------- a card on the page ---------- */
  /* o: { button(cell, i) -> props or null, on(i), who(i), mark: Set, list } */
  function drawCard(g, cells, o) {
    o = o || {};
    const box = el('div', { class: o.list ? 'cardlist' : 'cardgrid', style: { '--z': g.z } });
    cells.forEach((n, i) => {
      if (n < 0 && o.list) return;
      const txt = n < 0 ? t('free') : lineText(g, n), on = o.on && o.on(i), who = o.who && o.who(i);
      const cls = 'cell' + (n < 0 ? ' free' : '') + (g.own && n >= 0 ? ' no-i18n' : '') + (on ? ' on' : '') + (o.mark && o.mark.has(i) ? ' mark' : '');
      const inner = [o.list ? el('span', { class: 'pos', text: t('cell_a', { r: Math.floor(i / g.z) + 1, c: i % g.z + 1 }) }) : null, n < 0 ? el('span', { class: 'em', text: '★' }) : null, el('span', { class: 'tx', dir: g.own && n >= 0 ? 'auto' : pageDir(), text: txt }), who ? el('span', { class: 'who no-i18n', dir: 'auto', text: who }) : null];
      const act = n >= 0 && o.tap;
      box.appendChild(act
        ? el('button', { type: 'button', class: cls, dir: pageDir(), 'aria-pressed': on ? 'true' : 'false', 'aria-label': t('cell_a', { r: Math.floor(i / g.z) + 1, c: i % g.z + 1 }) + ': ' + txt + (who ? ' (' + who + ')' : ''), dataset: { i: i }, onclick: () => o.tap(i) }, inner)
        : el('div', { class: cls, dir: pageDir(), dataset: { i: i } }, inner));
    });
    return box;
  }
  /* letters as big as the squares allow: one size for the whole card, smaller only where a long word needs it */
  function fit(box, max, min, fixed) {
    const cs = [...box.children]; if (!cs.length || !cs[0].clientWidth) return;
    cs.forEach((c) => { c.classList.remove('brk'); c.style.fontSize = ''; });
    const over = (c) => { const r = c.querySelector('.tx'); return r.scrollWidth > c.clientWidth - 4 || r.getBoundingClientRect().width > c.clientWidth - 2; };
    const tall = (c) => c.scrollHeight > c.clientHeight + 1 || (!fixed && c.clientHeight > c.clientWidth * 1.35);
    let size = max;
    const all = (px) => cs.forEach((c) => { c.style.fontSize = px + 'px'; });
    for (all(size); size > min && cs.some(tall); all(size)) size = Math.max(min, size - .5);
    cs.forEach((c) => {
      let s = size; while (s > min && over(c)) { s = Math.max(min, s - .5); c.style.fontSize = s + 'px'; }
      if (over(c)) c.classList.add('brk');
      while (fixed && s > 5 && tall(c)) { s -= .5; c.style.fontSize = s + 'px'; }
    });
  }
  const fitters = new Set();
  function fitLater(box) { const f = () => { if (!box.isConnected) { fitters.delete(f); return; } const z = Number(box.style.getPropertyValue('--z')) || 4, w = box.clientWidth / z; box.style.setProperty('--cw', Math.floor(w - 5) + 'px'); fit(box, Math.min(20, Math.max(11, w / 6.4)), 10); }; fitters.add(f); f(); }
  let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => fitters.forEach((f) => f())); });
  const refit = () => fitters.forEach((f) => f());
  if (document.fonts) { document.fonts.ready.then(refit); document.fonts.addEventListener('loadingdone', refit); }

  function seg(box, list, value, pick) {
    box.replaceChildren(...list.map(([v, label]) => el('button', { type: 'button', 'aria-pressed': v === value ? 'true' : 'false', dataset: { v: v }, text: label, onclick: () => { pick(v); const b = box.querySelector('[data-v="' + v + '"]'); if (b) b.focus(); } })));
  }
  const ask = (title, text, label, yes) => { const close = EDU.modal(el('div', { class: 'stack' }, el('p', { text: text }), el('div', { class: 'acts' }, el('button', { class: 'btn btn-primary', text: label, onclick: () => { close(); yes(); } }), el('button', { class: 'btn', text: t('cancel'), onclick: () => close() }))), { title: title }); };

  /* ---------- host: setting up ---------- */
  const okCfg = (c) => { c = c && typeof c === 'object' ? c : {}; return { pack: B.PACKS.includes(c.pack) ? c.pack : 'people', size: B.SIZES.includes(c.size) ? c.size : 4, goal: B.GOALS.includes(c.goal) ? c.goal : 'line', time: TIMES.includes(c.time) ? c.time : 15, own: typeof c.own === 'string' ? c.own : '' }; };
  let cfg = okCfg(S.get('cfg')), host = null;
  const saveCfg = () => S.set('cfg', cfg);
  $('#ownText').value = cfg.own;

  function drawSetup() {
    $('#facts').replaceChildren(...t('facts').split(' · ').map((x) => el('li', { text: x })));
    const packs = $('#packs'), choose = (p) => { cfg.pack = p; saveCfg(); drawSetup(); const b = packs.querySelector('[aria-checked="true"]'); if (b) b.focus(); };
    packs.replaceChildren(...B.PACKS.map((p, i) => el('button', { type: 'button', class: 'pk', role: 'radio', 'aria-checked': p === cfg.pack ? 'true' : 'false', tabindex: p === cfg.pack ? '0' : '-1', dataset: { p: p }, onclick: () => choose(p),
      onkeydown: (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); choose(B.PACKS[(i + d + 5) % 5]); } } }, el('span', { class: 'em', 'aria-hidden': 'true', text: ICON[i] }), el('span', { text: t('p' + i) }))));
    setText('#packD', t('p' + B.PACKS.indexOf(cfg.pack) + 'd'));
    show('#own', cfg.pack === 'own');
    seg($('#size'), B.SIZES.map((z) => [z, z + ' × ' + z]), cfg.size, (v) => { cfg.size = v; saveCfg(); drawSetup(); });
    seg($('#goal'), B.GOALS.map((x, i) => [x, t('g' + i)]), cfg.goal, (v) => { cfg.goal = v; saveCfg(); drawSetup(); });
    seg($('#time'), TIMES.map((x) => [x, x ? t('time_n', { n: x }) : t('time_0')]), cfg.time, (v) => { cfg.time = v; saveCfg(); drawSetup(); });
    setText('#need', cfg.pack === 'people' ? t('need_n', { n: B.players(cfg.size, cfg.goal) }) : '');
    drawOwn();
  }
  function drawOwn() {
    const own = B.ownLines(cfg.own), need = B.NEED[cfg.size];
    setText('#ownN', t('own_n', { n: own.length, m: need })); show('#setErr', false);
    /* the picture of a card: a fixed example, with a few ticks */
    const fill = own.length ? own.slice() : []; if (cfg.pack === 'own') { for (const x of (APP_CONTENT[EDU.lang] || APP_CONTENT.en).own) if (fill.length < need && !fill.includes(x)) fill.push(x); }
    const g = B.make(cfg.pack, cfg.size, cfg.goal, cfg.pack === 'own' ? fill : null, 'SMPL72') || B.make('people', cfg.size, cfg.goal, null, 'SMPL72');
    const box = drawCard(g, B.card(g, 'sample'), { on: (i) => i < cfg.size || i === cfg.size * 2 - 1 });
    $('#sample').replaceChildren(box); fitLater(box);
  }
  $('#ownText').addEventListener('input', () => { cfg.own = $('#ownText').value; saveCfg(); drawOwn(); });
  $('#ownEx').addEventListener('click', () => { const have = B.ownLines(cfg.own); cfg.own = have.concat((APP_CONTENT[EDU.lang] || APP_CONTENT.en).own.filter((x) => !have.includes(x))).slice(0, Math.max(have.length, Math.min(24, B.NEED[cfg.size] + 3))).join('\n'); $('#ownText').value = cfg.own; saveCfg(); drawOwn(); });

  function start(print) {
    const own = cfg.pack === 'own' ? B.ownLines(cfg.own) : null;
    if (own && own.length < B.NEED[cfg.size]) { const e = $('#setErr'); e.textContent = t('own_few', { m: B.NEED[cfg.size], n: own.length }); e.hidden = false; $('#ownText').focus(); return; }
    newGame(B.make(cfg.pack, cfg.size, cfg.goal, own), cfg.time); if (print) openPrint();
  }
  function newGame(g, time) { host = { g: g, ticks: [], line: -1, win: [], limit: time, acc: 0, t0: 0, up: false, talk: -1 }; saveHost(); $('#chkIn').value = ''; res = null; route(); scrollTo(0, 0); }
  $('#start').addEventListener('click', () => start(false));
  $('#startPrint').addEventListener('click', () => start(true));

  /* ---------- host: a game is on ---------- */
  const saveHost = () => { if (host) S.set('host', Object.assign({}, host, { g: B.bare(host.g) })); };
  function loadHost() {
    const h = S.get('host'), g = h && B.check(h.g); if (!g) return null;
    const num = (x) => (typeof x === 'number' && isFinite(x) && x >= 0 ? x : 0), line = (i) => Number.isInteger(i) && i >= 0 && i < g.count;
    return { g: g, ticks: Array.isArray(h.ticks) ? h.ticks.filter(line) : [], line: line(h.line) ? h.line : -1, talk: line(h.talk) ? h.talk : -1, limit: TIMES.includes(h.limit) ? h.limit : 0, acc: num(h.acc), t0: num(h.t0), up: !!h.up,
      win: Array.isArray(h.win) ? h.win.filter((w) => w && B.cleanName(w.name) && Array.isArray(w.ids) && w.ids.every((x) => Number.isInteger(x))).slice(0, 60).map((w) => ({ name: B.cleanName(w.name), ids: w.ids, at: num(w.at) })) : [] };
  }
  const linkOf = (g) => EDU.shareUrl() + '#b=' + EDU.pack(B.bare(g));
  let res = null;            /* the claim on show: { name, code, ids, bad, people } */

  function drawHost() {
    const g = host.g, url = linkOf(g);
    setText('#hTitle', ICON[g.p] + ' ' + t('p' + g.p)); setText('#hGoal', g.z + ' × ' + g.z + ' · ' + goalName(g));
    setText('#link', url); $('#linkWa').href = EDU.waLink(t('wa_invite', { url: url })); $('#linkMe').href = location.href.split('#')[0] + '#b=' + EDU.pack(B.bare(g));
    show('#linkLong', url.length > 2000); setText('#linkLong', t('link_long', { n: url.length }));
    setText('#listP', t(g.pack === 'people' ? 'list_ask' : g.pack === 'own' ? 'list_call' : 'list_happen'));
    show('#nextBox', g.pack === 'people' || g.pack === 'own'); show('#bigH', g.pack === 'people');
    drawLines(); drawClock(); drawRes(); drawWins(); drawTalk(); drawPrint();
  }
  function drawLines() {
    const g = host.g, on = new Set(host.ticks);
    $('#lines').replaceChildren(...words(g).slice(0, g.count).map((x, i) => el('button', { type: 'button', class: 'ln', 'aria-pressed': on.has(i) ? 'true' : 'false', dataset: { i: i }, onclick: () => { host.ticks = on.has(i) ? host.ticks.filter((y) => y !== i) : host.ticks.concat(i); saveHost(); drawLines(); drawRes(); const b = $('#lines').children[i]; if (b) b.focus({ preventScroll: true }); } },
      el('i', { 'aria-hidden': 'true', text: on.has(i) ? '✓' : '' }), el('span', { class: g.own ? 'no-i18n' : '', dir: 'auto', text: x }))));
    setText('#listN', t('count_n', { a: on.size, b: g.count }));
    show('#bigBox', host.line >= 0); if (host.line >= 0) setText('#bigLine', lineText(g, host.line)); $('#bigLine').classList.toggle('no-i18n', !!g.own);
  }
  $('#next').addEventListener('click', () => {
    const left = []; for (let i = 0; i < host.g.count; i++) if (!host.ticks.includes(i)) left.push(i);
    if (!left.length) { EDU.toast(t('all_shown')); return; }
    host.line = EDU.pick(left); host.ticks.push(host.line); saveHost(); drawLines(); drawRes();
  });

  /* the clock counts by the wall clock, so a sleeping tab or a reload does not stop it */
  const gone = () => host.acc + (host.t0 ? Math.max(0, Date.now() - host.t0) : 0);
  function drawClock() {
    if (!host || $('#host').hidden) return;
    const lim = host.limit * 60000;
    if (lim && host.t0 && gone() >= lim) { host.acc = lim; host.t0 = 0; host.up = true; saveHost(); }
    const ms = lim ? Math.max(0, lim - gone()) : gone(), s = lim ? Math.ceil(ms / 1000) : Math.floor(ms / 1000);
    setText('#clock', Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));
    setText('#ckGo', host.t0 ? '⏸ ' + t('pause') : '▶ ' + t(host.acc ? 'resume' : 'start')); $('#ckGo').disabled = host.up; show('#timeUp', host.up);
  }
  $('#ckGo').addEventListener('click', () => { if (host.t0) { host.acc = gone(); host.t0 = 0; } else host.t0 = Date.now(); saveHost(); drawClock(); });
  $('#ckReset').addEventListener('click', () => { host.acc = 0; host.t0 = 0; host.up = false; saveHost(); drawClock(); });
  setInterval(() => { if (host && host.t0) drawClock(); }, 250);
  $('#full').addEventListener('click', () => EDU.fullscreen());
  $('#linkCopy').addEventListener('click', () => EDU.copy(linkOf(host.g)));

  /* check a claim */
  $('#chk').addEventListener('submit', (e) => {
    e.preventDefault(); const r = B.read(host.g, $('#chkIn').value), one = B.claims(host.g);
    if (!r.name) { res = null; drawRes(); EDU.toast(t('chk_l')); $('#chkIn').focus(); return; }
    res = { name: r.name, code: r.code, ids: r.ids || (one.length === 1 ? one[0] : []), ok: !!r.ids, bad: !!r.code && !r.ids, people: r.people }; drawRes();
  });
  function drawRes() {
    const box = $('#res'); box.hidden = !res; if (!res) return;
    const g = host.g, cells = B.card(g, res.name), need = g.goal === 'two' ? 2 : 1, full = new Set(res.ids).size === need, sq = B.squares(g.z, res.ids), ticks = new Set(host.ticks), use = g.pack !== 'people' && ticks.size > 0, out = [];
    out.push(el('p', { class: 'mb0' }, el('b', { class: 'no-i18n', dir: 'auto', text: res.name }), full ? ' · ' + lineNames(g, res.ids) : ''));
    if (res.ok) out.push(el('p', { class: 'callout success mb0', dataset: { v: 'ok' }, text: '✓ ' + t('v_ok') }));
    else if (res.bad) out.push(el('p', { class: 'callout danger mb0', dataset: { v: 'bad' }, text: '✕ ' + t('v_bad') }));
    else if (g.goal === 'line' || g.goal === 'two') out.push(el('p', { class: 'callout mb0', dataset: { v: 'name' }, text: t('v_name') }));
    if (!res.ok && (g.goal === 'line' || g.goal === 'two')) for (let k = 0; k < need; k++) out.push(el('label', { class: 'field' }, el('span', { text: t('line_l') }), el('select', { class: 'pickline', onchange: (e) => { const v = e.target.value; res.ids = res.ids.slice(); if (v === '') res.ids.splice(k, 1); else res.ids[k] = Number(v); res.ids = res.ids.filter((x) => x !== undefined); drawRes(); const s = box.querySelectorAll('.pickline')[k]; if (s) s.focus(); } },
      el('option', { value: '', text: t('choose') }), Array.from({ length: 2 * g.z + 2 }, (_, i) => el('option', { value: i, selected: res.ids[k] === i, disabled: res.ids.includes(i) && res.ids[k] !== i, text: lineName(g, i) })))));
    const cardBox = drawCard(g, cells, { mark: new Set(sq), on: use ? (i) => ticks.has(cells[i]) : null }); out.push(cardBox);
    if (full) {
      if (use) { const a = sq.filter((i) => ticks.has(cells[i])).length; out.push(el('p', { class: 'callout mb0 ' + (a === sq.length ? 'success' : 'warning'), dataset: { v: 'ticks' }, text: a === sq.length ? '✓ ' + t('v_all') : t('v_some', { a: a, b: sq.length }) })); }
      const ppl = g.pack === 'people' ? res.people : [];
      if (g.pack === 'people') {
        out.push(el('p', { class: 'mb0', text: t('v_people') }), el('b', { text: t('find_h') }));
        const n = {}; ppl.forEach((p) => { const k = B.key(p); if (k) { n[k] = n[k] || { c: 0, p: p }; n[k].c++; } });
        Object.values(n).filter((x) => x.c > 2).forEach((x) => out.push(el('p', { class: 'callout danger mb0', dataset: { v: 'twice' }, text: t('v_twice', { name: x.p }) })));
        if (ppl.some((p) => B.key(p) === B.key(res.name))) out.push(el('p', { class: 'callout danger mb0', text: t('who_self') }));
      }
      out.push(el('ul', { class: 'sq' }, sq.map((i, k) => el('li', { dir: 'auto', class: g.own ? 'no-i18n' : '' }, use ? (ticks.has(cells[i]) ? '✓ ' : '○ ') : '', lineText(g, cells[i]), ppl[k] ? [': ', el('b', { class: 'no-i18n', dir: 'auto', text: ppl[k] })] : null))));
      out.push(el('button', { class: 'btn btn-primary', id: 'winB', text: '🏆 ' + t('win_b'), onclick: addWin }));
    }
    box.replaceChildren(...out); fitLater(cardBox);
  }
  function addWin() {
    if (host.win.some((w) => B.key(w.name) === B.key(res.name))) { EDU.toast(t('win_dup', { name: res.name })); return; }
    host.win.push({ name: res.name, ids: res.ids.slice(), at: gone() }); res = null; $('#chkIn').value = '';
    const w = host.win[host.win.length - 1], c = B.card(host.g, w.name); host.talk = c[EDU.pick(B.squares(host.g.z, w.ids))];
    saveHost(); drawRes(); drawWins(); drawTalk();
  }
  function drawWins() {
    const g = host.g, w = host.win;
    $('#wins').replaceChildren(w.length ? el('ol', { class: 'wins' }, w.map((x, i) => el('li', null, el('span', { class: i < 3 ? 'em' : 'ltr', 'aria-hidden': 'true', text: MEDAL[i] || '' }), el('b', { class: 'ltr', text: (i + 1) + '.' }), el('div', null, el('b', { class: 'no-i18n', dir: 'auto', text: x.name }), el('small', { text: lineNames(g, x.ids) })),
      el('button', { class: 'btn btn-ghost', style: { minWidth: '44px' }, 'aria-label': t('delete') + ': ' + x.name, text: '✕', onclick: () => { host.win.splice(i, 1); saveHost(); drawWins(); drawTalk(); } })))) : el('p', { class: 'muted mb0', text: t('win_0') }),
    ...(w.length >= 3 ? [el('p', { class: 'callout success mb0', text: '🎉 ' + t('win_3') })] : []));
  }
  /* a square of the winning card as a talk starter */
  function drawTalk() { const g = host.g, on = host.win.length > 0 && host.talk >= 0; show('#talk', on); if (!on) return; show('#talkH', g.pack === 'people'); setText('#talkLine', lineText(g, host.talk)); $('#talkLine').classList.toggle('no-i18n', !!g.own); setText('#talkQ', t('talk' + g.p)); }
  $('#talkB').addEventListener('click', () => { const g = host.g, w = host.win[host.win.length - 1], c = B.card(g, w.name), all = c.filter((n) => n >= 0 && n !== host.talk); host.talk = EDU.pick(all); saveHost(); drawTalk(); });

  $('#round').addEventListener('click', () => ask(t('round_b'), t('round_q'), t('round_b'), () => newGame(B.make(host.g.pack, host.g.z, host.g.goal, host.g.own), host.limit)));
  $('#end').addEventListener('click', () => ask(t('end_b'), t('end_q'), t('end_b'), () => { host = null; res = null; S.remove('host'); route(); scrollTo(0, 0); }));

  /* ---------- paper cards ---------- */
  let pr = { n: 12, per: 2 };
  { const p = S.get('print'); if (p && Number.isInteger(p.n) && p.n > 0 && p.n <= MAX_PRINT) pr.n = p.n; if (p && p.per === 4) pr.per = 4; } $('#prN').value = pr.n;
  function printNames() { const seen = new Set(), out = []; for (const x of $('#prNames').value.split(/\r?\n/)) { const n = B.cleanName(x), k = B.key(n); if (k && !seen.has(k) && out.length < MAX_PRINT) { seen.add(k); out.push(n); } } return out; }
  function drawPrint() {
    const names = printNames(), n = names.length || pr.n; $('#prN').disabled = names.length > 0;
    seg($('#prPer'), [[2, '2'], [4, '4']], pr.per, (v) => { pr.per = v; S.set('print', pr); drawPrint(); });
    setText('#prSum', t('pr_sum', { n: n, p: Math.ceil(n / pr.per) }));
  }
  $('#prNames').addEventListener('input', drawPrint);
  $('#prN').addEventListener('input', () => { const v = Math.floor(Number($('#prN').value)); if (v >= 1) { pr.n = Math.min(MAX_PRINT, v); S.set('print', pr); } drawPrint(); });
  $('#prN').addEventListener('change', () => { $('#prN').value = pr.n; });
  const openPrint = () => { $('#print').open = true; $('#print').scrollIntoView({ block: 'center' }); };
  function buildSheets() {
    const g = host.g, named = printNames(), list = named.length ? named : Array.from({ length: pr.n }, (_, i) => '#' + (i + 1)), box = $('#sheets'), pages = [];
    list.forEach((name, i) => {
      if (i % pr.per === 0) pages.push(el('div', { class: 'page' + (pr.per === 4 ? ' p4' : '') }));
      pages[pages.length - 1].appendChild(el('div', { class: 'pc' + (g.pack === 'people' ? ' ppl' : '') },
        el('h3', { text: '🎯 ' + t('p' + g.p) }),
        el('p', { class: 'nm no-i18n', dir: pageDir() }, named.length ? t('pr_name') + ': ' + name : name + '   ' + t('pr_name') + ': ' + '.'.repeat(pr.per === 4 ? 26 : 50)),
        el('p', { text: goalName(g) + ' · ' + (g.pack === 'people' ? t('find_h') : t('r2')) }),
        drawCard(g, B.card(g, name))));
    });
    box.replaceChildren(...pages); box.classList.add('measure');
    const max = pr.per === 4 ? [0, 0, 0, 15, 13, 12][g.z] : [0, 0, 0, 20, 17, 15][g.z];
    box.querySelectorAll('.cardgrid').forEach((c) => fit(c, max, 7, true)); box.classList.remove('measure');
    return list.length;
  }
  async function printCards() {
    buildSheets();                                                   /* once for the fonts to load, once to measure with them */
    if (document.fonts) { $('#sheets').classList.add('measure'); try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]); } catch (e) { } buildSheets(); }
    document.body.classList.add('printing'); try { window.print(); } catch (e) { }
  }
  addEventListener('afterprint', () => { document.body.classList.remove('printing'); $('#sheets').replaceChildren(); });
  $('#prB').addEventListener('click', printCards);

  /* ---------- player ---------- */
  let game = null, me = '', list = false;                            /* the game of the link, the player's name */
  const cardsOf = () => { const a = S.get('cards'); return Array.isArray(a) ? a.filter((x) => x && typeof x.id === 'string' && x.by && typeof x.by === 'object') : []; };
  function mine() { const e = cardsOf().find((x) => x.id === game.id), m = e && e.by[B.key(me)]; const n = game.z * game.z, out = { t: {}, ids: null }; if (m && m.t && typeof m.t === 'object') Object.keys(m.t).forEach((k) => { const i = Number(k), v = m.t[k]; if (i >= 0 && i < n && (v === 1 || typeof v === 'string')) out.t[i] = v === 1 ? 1 : B.clean(v, 20); }); if (m && Array.isArray(m.ids)) out.ids = m.ids; return out; }
  function save(m) { const all = cardsOf(), e = all.find((x) => x.id === game.id) || { id: game.id, by: {} }; e.name = me; if (m) e.by[B.key(me)] = m; S.set('cards', [e, ...all.filter((x) => x.id !== game.id)].slice(0, 8)); try { history.replaceState(Object.assign({}, history.state, { tbName: me, tbId: game.id }), ''); } catch (x) { } }

  function drawPlayer() {
    show('#pform', !me); show('#pcard', !!me);
    document.documentElement.classList.toggle('on-card', !!me);
    if (!me) { setText('#pInfo', ICON[game.p] + ' ' + t('p' + game.p) + ' · ' + game.z + ' × ' + game.z + ' · ' + goalName(game)); return; }
    const g = game, m = mine(), c = B.card(g, me), has = (i) => m.t[i] !== undefined;
    if (!m.ids || !B.squares(g.z, m.ids).every(has)) m.ids = B.reached(g, has);
    const n = Object.keys(m.t).length, out = [];
    out.push(el('div', { class: 'phead' }, el('h2', { class: 'no-i18n', dir: 'auto', text: me }), el('span', { class: 'badge primary', text: goalName(g) })));
    if (m.ids) {
      const sq = B.squares(g.z, m.ids); let line = t('bingo_tpl', { name: me, line: lineNames(g, m.ids), code: B.code(g, me, m.ids) });
      if (g.pack === 'people') line += ' 👥 ' + sq.map((i) => String(m.t[i]).replace(/\//g, ' ')).join(' / ');
      out.push(el('div', { class: 'win', id: 'win', role: 'status' }, el('div', { class: 'bang' }, el('span', { class: 'em', text: '🎯 ' }), 'BINGO!'), el('p', { class: 'mb0', text: t('bingo_p') }), el('div', { class: 'claim no-i18n', id: 'claim', dir: 'auto', text: line }), el('button', { class: 'btn btn-primary btn-lg', id: 'claimCopy', text: '📋 ' + t('bingo_copy'), onclick: () => EDU.copy(line) })));
    }
    out.push(el('p', { class: 'small mb0', style: { marginBottom: '8px' } }, g.pack === 'people' ? el('b', { text: t('find_h') + ' ' }) : null, t(g.pack === 'people' ? 'how_people' : g.pack === 'own' ? 'how_call' : 'how_happen')));
    const box = drawCard(g, c, { tap: (i) => tap(i), on: has, who: (i) => (typeof m.t[i] === 'string' ? m.t[i] : ''), mark: m.ids ? new Set(B.squares(g.z, m.ids)) : null, list: list });
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', t('pl_h')); box.id = 'mycard'; out.push(box);
    const near = !m.ids && B.missing(g, has) === 1;
    out.push(el('div', { class: 'row spread', style: { marginTop: '10px' }, 'aria-live': 'polite' }, el('b', { id: 'pn', text: t('ticked_n', { n: n }) }), near ? el('span', { class: 'badge accent', id: 'near', style: { whiteSpace: 'normal', fontSize: '.9rem' }, text: t('near') }) : null));
    out.push(el('div', { class: 'acts', style: { marginTop: '10px' } }, el('button', { class: 'btn', id: 'viewB', text: t(list ? 'as_card' : 'as_list'), onclick: () => { list = !list; S.set('list', list); drawPlayer(); } }), el('button', { class: 'btn', id: 'rename', text: t('rename'), onclick: rename }),
      n ? el('button', { class: 'btn', id: 'clearB', text: t('clear_b'), onclick: () => ask(t('clear_b'), t('clear_q'), t('clear_b'), () => { save({ t: {}, ids: null }); drawPlayer(); }) }) : null));
    $('#pcard').replaceChildren(...out); if (!list) fitLater(box);
    arrows(box, g);
  }
  function arrows(box, g) {
    box.addEventListener('keydown', (e) => { const b = e.target.closest('.cell'); if (!b || list) return; const i = Number(b.dataset.i), z = g.z, r = Math.floor(i / z), k = i % z, d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key]; if (!d) return; e.preventDefault(); let y = r, x = k, to; do { y += d[0]; x += d[1]; if (y < 0 || x < 0 || y >= z || x >= z) return; to = box.children[y * z + x]; } while (to.tagName !== 'BUTTON'); to.focus(); });
  }
  function putMine(i, v) {
    const m = mine(), had = !!B.reached(game, (x) => m.t[x] !== undefined);
    if (v === null) delete m.t[i]; else m.t[i] = v;
    const has = (x) => m.t[x] !== undefined; if (!m.ids || !B.squares(game.z, m.ids).every(has)) m.ids = B.reached(game, has);
    save(m); drawPlayer(); const b = $('#mycard').querySelector('[data-i="' + i + '"]'); if (b) b.focus({ preventScroll: true });
    const w = $('#win'); if (w) { if (had) w.style.animation = 'none'; else w.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  }
  /* x: another card than that of the link (live rooms) */
  function tap(i, x) {
    const { g, me: my, m, cells, put } = x || { g: game, me: me, m: mine(), cells: B.card(game, me), put: putMine }; if (g.pack !== 'people') { put(i, m.t[i] === undefined ? 1 : null); return; }
    const used = {}; Object.keys(m.t).forEach((k) => { if (Number(k) !== i && typeof m.t[k] === 'string') { const x = B.key(m.t[k]); used[x] = used[x] || { c: 0, p: m.t[k] }; used[x].c++; } });
    const input = el('input', { class: 'no-i18n', id: 'whoIn', maxlength: 20, dir: 'auto', autocomplete: 'off', value: m.t[i] || '' }), err = el('p', { class: 'callout danger mb0', role: 'alert', id: 'whoErr' }); err.hidden = true;
    const say = (s) => { err.textContent = s; err.hidden = false; input.focus(); };
    const go = (e) => { if (e) e.preventDefault(); const v = B.clean(input.value.replace(/[/👥]/gu, ' '), 20), k = B.key(v); if (!k) return say(t('who_l')); if (k === B.key(my)) return say(t('who_self')); if (used[k] && used[k].c >= 2) return say(t('who_twice', { name: v })); close(); put(i, v); };
    const once = Object.values(used).filter((x) => x.c === 1);
    const close = EDU.modal(el('form', { class: 'stack', onsubmit: go }, el('p', { class: 'mb0' }, t('find_h') + ' ', el('b', { text: lineText(g, cells[i]) })), el('label', { class: 'field' }, el('span', { text: t('who_l') }), input), err,
      once.length ? el('div', { class: 'names' }, once.map((x) => el('button', { type: 'button', class: 'chip no-i18n', text: x.p, onclick: () => { input.value = x.p; go(); } }))) : null,
      el('div', { class: 'acts' }, el('button', { class: 'btn btn-primary', id: 'whoOk', text: '✓ ' + t('done') }), m.t[i] !== undefined ? el('button', { type: 'button', class: 'btn', text: t('clear'), onclick: () => { close(); put(i, null); } }) : null)), { title: '👥 ' + t('who_l') });
    input.style.minHeight = '46px'; input.focus();
  }
  function rename() { $('#pName').value = me; me = ''; drawPlayer(); $('#pName').focus(); $('#pName').select(); }
  $('#pform').addEventListener('submit', (e) => { e.preventDefault(); const n = B.cleanName($('#pName').value); if (!B.key(n)) { show('#pErr', true); $('#pName').focus(); return; } show('#pErr', false); me = n; save(null); drawPlayer(); document.activeElement.blur(); scrollTo(0, 0); });

  /* ================= live: one room, cards on the phones, bingos arrive and are checked ================= */
  const TICON = ['🐯', '🦅', '🐬', '🐧'];
  let live = null;                                                  /* { key, again(), ui } while a room is on the page */
  const isLines = (a) => Array.isArray(a) && a.every((x) => Number.isInteger(x) && x >= 0 && x < 100);
  /* rounds: [{ g: bare game, calls: [lines called or ticked by the host], last: how many in the latest call, v: verdicts }]
     verdict: { id, name, k: step key, n: which bingo of this person in the round, at, ids: goal, ok, w: why not, x: lines that were not called } */
  function okLive(x) {
    x = x && typeof x === 'object' ? x : {};
    return { on: !!x.on, tn: [2, 3, 4].includes(x.tn) ? x.tn : 0, names: [0, 1, 2, 3].map((i) => B.clean(x.names && x.names[i], 20)), per: [1, 2, 3].includes(x.per) ? x.per : 0, by: x.by === 'sum' ? 'sum' : 'avg',
      rounds: (Array.isArray(x.rounds) ? x.rounds : []).filter((r) => r && B.check(r.g) && isLines(r.calls) && Array.isArray(r.v)).map((r) => ({ g: r.g, calls: r.calls, last: r.last | 0, v: r.v.filter((v) => v && typeof v.id === 'string' && typeof v.k === 'string' && Array.isArray(v.ids)) })) };
  }
  function leaveLive() { if (!live) return; if (live.ui) live.ui.stop(); live = null; $('#liveBox').replaceChildren(); document.body.classList.remove('tb-guest'); document.documentElement.classList.remove('on-card'); }
  function outOfLive() { S.set('live', Object.assign(okLive(S.get('live')), { on: false })); route(); scrollTo(0, 0); }
  function goLive() {
    const guest = EDULive.code(), key = guest ? location.hash : 'host', box = $('#liveBox'); if (live && live.key === key) return;
    leaveLive(); const me1 = live = { key: key, ui: null, again: () => { } }; game = null; me = '';
    ['#bad', '#player', '#host', '#setup', '#help'].forEach((x) => show(x, false)); show('#liveBox', true); document.body.classList.toggle('tb-guest', guest);
    EDULive.open(box, () => { if (live === me1) (guest ? livePlayer : liveHost)(box); }, guest ? null : outOfLive);
  }
  /* draws a part of the page only when what it shows has changed, and keeps the focus and the place in a list */
  function paint(node, what, kids) {
    const sig = EDU.lang + JSON.stringify(what); if (node._sig === sig) return false; node._sig = sig;
    const a = document.activeElement, id = a && node.contains(a) ? (a.id ? '#' + CSS.escape(a.id) : a.dataset.f ? '[data-f="' + a.dataset.f + '"]' : '') : '', old = node.querySelector('.lines'), y = old ? old.scrollTop : 0;
    node.replaceChildren(...kids().filter(Boolean)); const now = node.querySelector('.lines'); if (now) now.scrollTop = y;
    const f = id && node.querySelector(id); if (f) f.focus({ preventScroll: true }); return true;
  }
  const lineSpan = (g, n, tag) => el(tag || 'span', { class: g.own ? 'no-i18n' : '', dir: 'auto', text: lineText(g, n) });
  const why = (v) => t({ call: 'lv_w_call', seen: 'lv_w_seen', line: 'lv_w_line' }[v.w] || 'lv_w_host');
  const names1 = (s) => el('b', { class: 'no-i18n', dir: 'auto', text: s });
  /* the correct bingos of a round in the order in which they arrived, each person once */
  const winners = (r) => { const seen = {}; return r.v.filter((v) => v.ok).sort((a, b) => a.at - b.at).filter((v) => !seen[v.id] && (seen[v.id] = 1)); };

  function liveHost(root) {
    const UI = window.EDURoomUI, place = el('div'), top = el('div'), before = el('section', { class: 'card room-in', id: 'lvTeams', style: { marginBottom: '16px' } });
    const now = el('section', { class: 'card', id: 'lvNow' }), next = el('section', { class: 'card', id: 'lvNext' }), claimBox = el('section', { class: 'card', id: 'lvClaims' }), winBox = el('section', { class: 'card', id: 'lvWins' }), score = el('div');
    const grid = el('div', { class: 'two', id: 'lvGrid' }, el('div', { class: 'lvs' }, now, next), el('div', { class: 'lvs' }, claimBox, winBox, score));
    let st = null, api = null, sentPub = '', sentDeal = '', timer = 0;
    let L = okLive(S.get('live'));
    const save = () => S.set('live', L), load = () => { L = okLive(S.get('live')); }, cur = () => L.rounds[L.rounds.length - 1] || null, no = () => L.rounds.length;
    const names = () => (L.tn ? TICON.slice(0, L.tn).map((x, i) => x + ' ' + (L.names[i] || t('team_' + i))) : null);
    const teams = () => { const a = st && st.room.pub && st.room.pub.teams; return Array.isArray(a) ? a.map(String) : null; };
    const per = () => L.per || (st.people.length < 13 ? 1 : st.people.length < 31 ? 2 : 3);      /* a big room gets several lines in one call: each call is read by everybody */
    const keyOf = (n, i) => 'r' + n + 'c' + i;

    /* ----- what the room knows: one write for taps that follow each other quickly ----- */
    function wanted() {
      const r = cur(), pub = { teams: teams(), no: no(), g: r ? r.g : null, calls: r && r.g.p === 4 ? r.calls : [], last: r && r.g.p === 4 ? r.last : 0 }, ask = [];
      if (r) { const won = winners(r).map((v) => v.id), used = r.v.filter((v) => !won.includes(v.id)).map((v) => v.n + 2), n = Math.min(B.MAX_TRY, Math.max(3, ...used)); for (let i = 0; i < n; i++) ask.push(keyOf(no(), i)); }      /* a wrong bingo always leaves another one */
      return { pub: pub, ask: ask };
    }
    function sync(quick) {
      clearTimeout(timer); if (!st || !st.room.live) return; const w = wanted(), s = JSON.stringify(w); if (s === JSON.stringify({ pub: st.room.pub, ask: st.room.ask }) || s === sentPub) return;
      timer = setTimeout(() => { sentPub = s; const go = () => setTimeout(() => { if (sentPub === s) sentPub = ''; if (live && st) sync(); }, 5000); api.set(w).then(go, go); }, quick ? 0 : 900);
    }
    /* each person's own verdict goes only to that person; the place stays out of it when the host shows no scores of people */
    function tell() {
      const r = cur(); if (!r) return; const win = winners(r).map((v) => v.id), map = {}, open = st.room.show === 'all' || st.room.show === 'own';
      st.people.forEach((p) => { const mine = r.v.filter((v) => v.id === p.id).sort((a, b) => a.n - b.n), v = mine[mine.length - 1], i = win.indexOf(p.id); if (!v) return; map[p.id] = i >= 0 ? { r: no(), c: v.n, ok: 1 } : { r: no(), c: v.n, ok: 0, w: v.w, x: v.x || [] }; if (i >= 0 && open) map[p.id].p = i; });
      const s = JSON.stringify(map); if (s !== sentDeal && Object.keys(map).length) { sentDeal = s; api.deal(map); }
    }

    /* ----- bingos ----- */
    function arrived() {
      const r = cur(), out = []; if (!r) return out; const g = B.check(r.g), won = winners(r).map((v) => v.id);
      st.sent.forEach((x) => {
        const m = /^r(\d+)c(\d)$/.exec(x.k), p = st.people.find((y) => y.id === x.id); if (!m || Number(m[1]) !== no() || !p || won.includes(x.id) || r.v.some((v) => v.id === x.id && v.k === x.k)) return;
        const c = B.claim(g, x.v), cells = B.cardFor(g, x.id), b = B.best(g, cells, c.m, g.pack === 'people' ? null : r.calls);
        out.push({ id: x.id, name: p.name, k: x.k, n: Number(m[2]), at: Number(x.at) || 0, g: g, cells: cells, who: c.w, ids: b ? b.ids : [], miss: b ? b.miss : [], none: !b });
      });
      return out;
    }
    function put(c, ok, w) { cur().v.push({ id: c.id, name: c.name, k: c.k, n: c.n, at: c.at, ids: c.ids, ok: ok, w: ok ? '' : w, x: ok ? [] : c.miss }); }
    function judge() {      /* what needs no human: no full goal, called lines, and squares the host has already ticked */
      let n = 0; arrived().forEach((c) => { if (winners(cur()).some((v) => v.id === c.id)) return; if (c.none) put(c, false, 'line'); else if (c.g.pack === 'own') put(c, !c.miss.length, 'call'); else if (c.g.pack !== 'people' && !c.miss.length) put(c, true); else return; n++; }); if (n) save();
    }
    function decide(c, ok) { load(); const r = cur(); if (!r || r.v.some((v) => v.id === c.id && v.k === c.k)) return; put(c, ok, c.miss.length ? 'seen' : 'host'); if (ok) c.miss.forEach((x) => { if (!r.calls.includes(x)) r.calls.push(x); }); save(); draw(); }
    function turn(v, ok) { load(); cur().v.forEach((x) => { if (x.id !== v.id || (ok && x.k !== v.k)) return; if (!ok && !x.ok) return; x.ok = ok; x.w = ok ? '' : 'host'; x.x = []; }); save(); draw(); }
    function rows() { const sum = {}; L.rounds.forEach((r) => winners(r).forEach((v, i) => { sum[v.id] = (sum[v.id] || 0) + B.points(i); })); return st.people.map((p) => ({ id: p.id, name: p.name, team: p.team, score: sum[p.id] || 0 })); }

    /* ----- calling and ticking ----- */
    function callLines(list) { load(); const r = cur(); r.calls = r.calls.concat(list); r.last = list.length; save(); draw(); }
    function callNext() { const r = cur(), left = []; for (let i = 0; i < B.check(r.g).count; i++) if (!r.calls.includes(i)) left.push(i); if (!left.length) { EDU.toast(t('all_shown')); return; } callLines(EDU.shuffle(left).slice(0, per())); }
    function tapLine(i) { load(); const r = cur(); if (!r.calls.includes(i)) { callLines([i]); return; } const at = r.calls.indexOf(i); if (at >= r.calls.length - r.last) r.last = Math.max(0, r.last - 1); r.calls = r.calls.filter((x) => x !== i); if (!r.last && r.calls.length) r.last = 1; save(); draw(); }
    function drawNow() {
      const r = cur(); now.hidden = !r; if (!r) return; const g = B.check(r.g), own = g.pack === 'own', on = r.calls;
      paint(now, [no(), on, r.last, L.per, per(), st.room.live], () => {
        const seen = el('div', { class: 'seg', id: 'lvPer' }); if (own) seg(seen, [1, 2, 3].map((x) => [x, String(x)]), per(), (v) => { L.per = v; save(); draw(); });
        return [el('div', { class: 'row spread' }, el('div', null, el('h2', { text: ICON[g.p] + ' ' + t('lv_round', { n: no() }) }), el('p', { class: 'muted', text: t('p' + g.p) + ' · ' + g.z + ' × ' + g.z + ' · ' + goalName(g) })), el('button', { type: 'button', class: 'btn btn-sm', id: 'lvFull', 'aria-label': t('fullscreen'), title: t('fullscreen'), text: '⛶', onclick: () => EDU.fullscreen(now) })),
          own ? el('div', { class: 'big lvcall', id: 'lvLast', 'aria-live': 'polite' }, el('span', { class: 'muted small', text: on.length ? t('lv_last') : t('lv_nocall') }), on.length ? on.slice(-r.last).map((n) => lineSpan(g, n, 'b')) : null) : null,
          own ? el('button', { type: 'button', class: 'btn btn-primary btn-lg', id: 'lvCall', style: { width: '100%' }, text: '📣 ' + t('lv_call'), onclick: callNext }) : null,
          own ? el('fieldset', { style: { margin: '12px 0' } }, el('legend', { class: 'small', text: t('lv_per') }), seen) : null,
          g.pack === 'people' ? null : el('p', { class: 'muted small', text: t(own ? 'lv_call_p' : 'lv_seen_p') }),
          g.pack === 'people' ? null : el('div', { class: 'row spread' }, el('b', { text: t('list_h') }), el('span', { class: 'badge primary', id: 'lvN', text: t('count_n', { a: on.length, b: g.count }) })),
          g.pack === 'people' ? null : el('div', { class: 'lines' }, words(g).slice(0, g.count).map((x, i) => el('button', { type: 'button', class: 'ln', 'aria-pressed': on.includes(i) ? 'true' : 'false', dataset: { f: 'l' + i }, onclick: () => tapLine(i) }, el('i', { 'aria-hidden': 'true', text: on.includes(i) ? '✓' : '' }), lineSpan(g, i))))];
      });
    }

    /* ----- the bingos that came in ----- */
    function claimCard(c) {
      const g = c.g, sq = B.squares(g.z, c.ids), ppl = g.pack === 'people', out = [el('p', null, names1(c.name), ' · ' + lineNames(g, c.ids))];
      if (ppl) {
        const n = {}; sq.forEach((i) => { const k = B.key(c.who[i]); if (k) { n[k] = n[k] || { c: 0, p: c.who[i] }; n[k].c++; } }); out.push(el('p', { class: 'small', text: t('v_people') }));
        Object.values(n).filter((x) => x.c > 2).forEach((x) => out.push(el('p', { class: 'callout danger', text: t('v_twice', { name: x.p }) }))); if (n[B.key(c.name)]) out.push(el('p', { class: 'callout danger', text: t('who_self') }));
      } else out.push(el('p', { class: 'callout warning', text: t('v_some', { a: sq.length - c.miss.length, b: sq.length }) }));
      out.push(el('ul', { class: 'sq' }, sq.map((i) => el('li', null, ppl ? '' : c.miss.includes(c.cells[i]) ? '○ ' : '✓ ', lineSpan(g, c.cells[i]), ppl ? [': ', names1(c.who[i] || '?')] : null))));
      out.push(el('div', { class: 'acts' }, el('button', { type: 'button', class: 'btn btn-primary', dataset: { f: 'y' + c.id + c.k }, text: '✓ ' + t('lv_yes'), onclick: () => decide(c, true) }), el('button', { type: 'button', class: 'btn', dataset: { f: 'n' + c.id + c.k }, text: '✕ ' + t('lv_no'), onclick: () => decide(c, false) })));
      return el('div', { class: 'lvclaim', dataset: { id: c.id } }, out);
    }
    function drawClaims() {
      const r = cur(); claimBox.hidden = winBox.hidden = !r; if (!r) return; const g = B.check(r.g), wait = arrived(), win = winners(r), last = {};
      claimBox.hidden = g.pack === 'own';
      paint(claimBox, [no(), wait.map((c) => [c.id, c.k, c.name, c.miss])], () => [el('h2', { text: '🎯 ' + t('lv_claims') }), el('div', { class: 'lv', 'aria-live': 'polite' }, wait.length ? wait.map(claimCard) : [g.pack === 'people' ? el('p', { text: t('lv_ppl_p') }) : null, el('p', { class: 'muted mb0', id: 'lvNone', text: t('lv_claims_0') })])]);
      r.v.forEach((v) => { if (!v.ok && !win.some((w) => w.id === v.id)) last[v.id] = v; }); const bad = Object.values(last), nm = (v) => (st.people.find((p) => p.id === v.id) || v).name;
      paint(winBox, [no(), r.v, st.hidden, st.people.map((p) => p.name)], () => [el('h2', { text: '🏆 ' + t('win_h') }),
        ...(st.hidden ? [el('p', { class: 'callout mb0', text: UI.tr('hidden_mine') })] : [
          win.length ? el('ol', { class: 'wins', id: 'lvWin' }, win.map((v, i) => el('li', { dataset: { id: v.id } }, el('span', { class: 'em', 'aria-hidden': 'true', text: MEDAL[i] || '' }), el('b', { class: 'ltr', text: (i + 1) + '.' }), el('div', null, names1(nm(v)), el('small', { text: lineNames(g, v.ids) })), el('b', { class: 'ltr', text: '+' + B.points(i) }),
            el('button', { type: 'button', class: 'btn btn-ghost', style: { minWidth: '44px' }, 'aria-label': t('lv_no') + ': ' + nm(v), title: t('lv_no'), dataset: { f: 'w' + v.id }, text: '✕', onclick: () => turn(v, false) })))) : el('p', { class: 'muted', text: t('win_0') }),
          el('p', { class: 'muted small', text: t('lv_pts') }), win.length >= 3 ? el('p', { class: 'callout success mb0', text: '🎉 ' + t('win_3') }) : null,
          bad.length ? el('div', null, el('h3', { style: { marginTop: '14px' }, text: t('lv_bad_h') }), el('ul', { class: 'sq', id: 'lvBad' }, bad.map((v) => el('li', { dataset: { id: v.id } }, names1(nm(v)), ' · ' + why(v) + ' ', (v.x || []).map((n, i) => [i ? ' · ' : '', lineSpan(g, n)]), ' ', v.ids.length ? el('button', { type: 'button', class: 'btn btn-sm', dataset: { f: 'c' + v.id }, text: t('lv_yes'), onclick: () => turn(v, true) }) : null)))) : null])]);
    }

    /* ----- the next round ----- */
    function start() {
      const own = cfg.pack === 'own' ? B.ownLines(cfg.own) : null; if (own && own.length < B.NEED[cfg.size]) { const e = $('#lvErr'); e.textContent = t('own_few', { m: B.NEED[cfg.size], n: own.length }); e.hidden = false; $('#lvOwn').focus(); return; }
      const go = () => { let g, i = 0; do g = B.make(cfg.pack, cfg.size, cfg.goal, own); while (++i < 20 && new Set(st.people.map((p) => B.cardFor(g, p.id).join())).size < st.people.length); load(); L.rounds.push({ g: B.bare(g), calls: [], last: 0, v: [] }); save(); sync(true); draw(); $('#lvNow').scrollIntoView({ block: 'nearest' }); };
      if (cur()) ask(t('round_b'), t('lv_new_q'), t('round_b'), go); else go();
    }
    function drawNext() {
      next.hidden = !st.room.live; paint(next, [no(), cfg.pack, cfg.size, cfg.goal], () => {
        const pick = (k) => (v) => { cfg[k] = v; saveCfg(); drawNext(); }, size = el('div', { class: 'seg', id: 'lvSize' }), goal = el('div', { class: 'seg', id: 'lvGoal' });
        seg(size, B.SIZES.map((z) => [z, z + ' × ' + z]), cfg.size, pick('size')); seg(goal, B.GOALS.map((x, i) => [x, t('g' + i)]), cfg.goal, pick('goal'));
        const count = el('b', { class: 'small', text: '' }), tally = () => { count.textContent = t('own_n', { n: B.ownLines(cfg.own).length, m: B.NEED[cfg.size] }); }; tally();
        const err = el('p', { class: 'callout danger', id: 'lvErr', role: 'alert' }); err.hidden = true;
        const set = el('div', { class: 'lv' }, el('label', { class: 'field' }, el('span', { text: t('s_pack') }), el('select', { id: 'lvPack', onchange: (e) => pick('pack')(e.target.value) }, B.PACKS.map((p, i) => el('option', { value: p, selected: p === cfg.pack, text: ICON[i] + ' ' + t('p' + i) })))),
          cfg.pack === 'own' ? el('label', { class: 'field' }, el('span', { text: t('own_l') }), el('textarea', { id: 'lvOwn', class: 'no-i18n', dir: 'auto', rows: 7, maxlength: 4000, text: cfg.own, oninput: (e) => { cfg.own = e.target.value; saveCfg(); tally(); err.hidden = true; } })) : null, cfg.pack === 'own' ? count : null,
          el('fieldset', null, el('legend', { text: t('size_l') }), size), el('fieldset', null, el('legend', { text: t('goal_l') }), goal, cfg.pack === 'people' ? el('p', { class: 'muted small mb0', text: t('need_n', { n: B.players(cfg.size, cfg.goal) }) }) : null));
        return [el('h2', { text: t('lv_next') }), no() ? el('details', { open: next.dataset.open === '1', ontoggle: (e) => { next.dataset.open = e.target.open ? '1' : ''; } }, el('summary', { style: { cursor: 'pointer', minHeight: '40px' }, text: t('p' + B.PACKS.indexOf(cfg.pack)) + ' · ' + cfg.size + ' × ' + cfg.size + ' · ' + t('g' + B.GOALS.indexOf(cfg.goal)) }), set) : set, err,
          el('button', { type: 'button', class: 'btn btn-lg ' + (no() ? '' : 'btn-primary'), id: 'lvStart', style: { width: '100%', marginTop: '14px' }, text: '🎯 ' + t('lv_start', { n: no() + 1 }), onclick: start }), el('p', { class: 'muted small mb0', style: { marginTop: '8px' }, text: t('lv_start_p') })];
      });
    }
    function draw() {
      load(); judge(); const nm = teams(), list = rows(); api.publish(list, nm, L.by); tell(); sync(); drawNow(); drawClaims(); drawNext();
      const by = el('div', { class: 'seg', id: 'lvBy' }); if (nm) seg(by, [['avg', t('by_avg')], ['sum', t('by_sum')]], L.by, (v) => { L.by = v; save(); draw(); });
      paint(score, [list, nm, L.by, st.hidden], () => [st.hidden || !list.length ? null : UI.table(list, nm, L.by), nm && !st.hidden && list.length ? el('div', { class: 'row', style: { marginTop: '10px' } }, el('b', { class: 'small', text: t('by_l') }), by) : null]);
    }
    /* teams are chosen before the room opens: people pick theirs when they join */
    function drawBefore() {
      before.hidden = !!(st || S.get('room', null)); if (before.hidden) return;
      paint(before, [L.tn], () => { const tn = el('div', { class: 'seg', id: 'lvTn' }); seg(tn, [[0, t('who_s')], [2, '2'], [3, '3'], [4, '4']], L.tn, (v) => { L.tn = v; save(); drawBefore(); });
        return [el('fieldset', null, el('legend', { text: t('team_count') }), tn), L.tn ? el('div', { class: 'lvteams' }, TICON.slice(0, L.tn).map((x, i) => el('input', { type: 'text', class: 'no-i18n', dir: 'auto', maxlength: 20, id: 'lvT' + i, 'aria-label': t('name_of_team', { n: i + 1 }), placeholder: x + ' ' + t('team_' + i), value: L.names[i], oninput: (e) => { L.names[i] = B.clean(e.target.value, 20); save(); } }))) : null]; });
    }
    const frame = () => { top.replaceChildren(EDULive.head(outOfLive)); if (st) return; drawBefore(); };
    live.again = frame; root.replaceChildren(top, before, place); frame();
    live.ui = UI.host(place, {
      slug: 'team-bingo', title: () => t('app_title'), teams: () => (st ? teams() : names()),
      make: () => { L.rounds = []; save(); sentDeal = sentPub = ''; return { pub: { teams: names(), no: 0, g: null, calls: [], last: 0 }, ask: [] }; },
      onClose: () => { st = null; load(); L.rounds = []; save(); drawBefore(); },
      onState: (x, a, box) => { st = x; api = a; before.hidden = true; if (!box.contains(grid)) box.replaceChildren(grid); draw(); }
    });
  }

  function livePlayer(root) {
    const UI = window.EDURoomUI, place = el('div'), calls = el('section', { class: 'card', id: 'lvCalls', style: { marginBottom: '14px' } }), status = el('div', { class: 'lvst', id: 'lvStatus', 'aria-live': 'polite' }), cardBox = el('div'), score = el('div'), area = el('div', { class: 'lvguest' }, calls, status, cardBox, score);
    let st = null, api = null, g = null, no = 0, busy = false, err = '', used = {}, seenWin = null;
    list = S.get('list') === true;
    /* ticks and sent bingos of this person in this round stay on the phone, so a reload loses nothing */
    const slot = () => EDURoomUI.code() + '|' + st.me.id;
    function mem() { const a = S.get('lv'), e = (Array.isArray(a) ? a : []).find((x) => x && x.id === slot() && g && x.s === g.s), out = { t: {}, c: {} }; if (!e) return out; const n = g.z * g.z;
      if (e.t && typeof e.t === 'object') Object.keys(e.t).forEach((k) => { const i = Number(k); if (i >= 0 && i < n) out.t[i] = e.t[k] === 1 ? 1 : B.clean(e.t[k], 20); }); if (e.c && typeof e.c === 'object') Object.keys(e.c).forEach((k) => { if (/^\d$/.test(k)) out.c[k] = B.claim(g, e.c[k]).m; }); return out; }
    function keep(m) { const a = S.get('lv'), c = {}; Object.keys(m.c).forEach((k) => { c[k] = { m: m.c[k] }; }); S.set('lv', [{ id: slot(), s: g.s, t: m.t, c: c }].concat((Array.isArray(a) ? a : []).filter((x) => x && x.id !== slot())).slice(0, 12)); }
    /* the bingos this person has sent in this round: number → ticked squares */
    function sentNow(m) { const out = Object.assign({}, m.c); Object.keys(st.sent).forEach((k) => { const x = /^r(\d+)c(\d)$/.exec(k); if (x && Number(x[1]) === no) out[x[2]] = B.claim(g, st.sent[k]).m; }); return out; }
    function verdict() { const v = st.card; if (!v || typeof v !== 'object' || v.r !== no || !Number.isInteger(v.c)) return null; return { c: v.c, ok: !!v.ok, w: v.w, x: isLines(v.x) ? v.x.filter((n) => n < g.count) : [], p: Number.isInteger(v.p) && v.p >= 0 ? v.p : -1 }; }

    function send(n) {
      const m = mem(), i = Object.keys(m.t).map(Number), round = no, v = { m: i }; if (busy || !i.length) return; if (g.pack === 'people') v.w = i.map((k) => String(m.t[k]));
      busy = true; err = ''; draw();
      api.send('r' + no + 'c' + n, v).then(() => { busy = false; if (no === round) { const k = mem(); k.c[n] = i; keep(k); } draw(); }, (e) => { busy = false; err = UI.errText(e); if (e && e.code === 'permission-denied' && no === round) used[n] = 1; draw(); });
    }
    function drawStatus(m, v, called) {
      const sent = sentNow(m), last = Math.max(-1, v ? v.c : -1, ...Object.keys(sent).map(Number)), has = (i) => m.t[i] !== undefined, full = B.reached(g, has), wait = !(v && v.ok) && last >= 0 && (!v || v.c < last), bad = v && !v.ok && !wait;
      let n = last + 1; while (used[n]) n++;
      const same = bad && v.w === 'call' && sent[v.c] && sent[v.c].slice().sort().join() === Object.keys(m.t).map(Number).sort().join() && v.x.some((x) => !called.includes(x));      /* the same squares again would be wrong again */
      const can = full && !wait && !(v && v.ok) && !same && st.room.live, key = 'r' + no + 'c' + n;
      const fresh = paint(status, [no, v, last, !!full, wait, same, busy, err, can, n, st.room.ask.includes(key), st.room.show], () => {
        const out = [];
        if (v && v.ok) out.push(el('div', { class: 'win', id: 'lvOk' }, el('div', { class: 'bang', dir: 'ltr' }, el('span', { class: 'em', text: '🎯 ' }), 'BINGO!'), el('p', { class: 'mb0' }, el('b', { text: t('lv_ok') })), v.p >= 0 && (st.room.show === 'all' || st.room.show === 'own') ? el('p', { class: 'mb0', id: 'lvPlace', text: t('lv_place', { n: v.p + 1, p: B.points(v.p) }) }) : null));
        else if (wait) out.push(el('p', { class: 'callout mb0', id: 'lvWaiting', text: '⏳ ' + t('lv_check') }));
        else {
          if (bad) out.push(el('div', { class: 'callout warning', id: 'lvWrong' }, el('b', { text: t('lv_bad') }), el('p', { class: 'mb0', style: { marginTop: '6px' }, text: why(v) }), v.x.length ? el('ul', null, v.x.map((x) => el('li', null, lineSpan(g, x)))) : null));
          if (can && n >= B.MAX_TRY) out.push(el('p', { class: 'callout mb0', text: t('lv_max') }));
          else if (can) out.push(el('div', { class: 'win', style: { marginTop: bad ? '10px' : '0', animation: bad ? 'none' : null } }, el('p', null, el('b', { text: t('lv_full') })), el('button', { type: 'button', class: 'btn btn-primary btn-lg', id: 'lvSend', disabled: busy || !st.room.ask.includes(key) ? true : null, text: busy ? UI.tr('sending') : '🎯 ' + t('lv_send'), onclick: () => send(n) })));
          if (err) out.push(el('p', { class: 'callout danger mb0', id: 'lvErr', role: 'alert', style: { marginTop: '10px' }, text: err }));
        }
        return out;
      });
      const mark = v && v.ok ? 'ok' : wait ? 'w' + last : bad ? 'b' + v.c : can ? 'full' : ''; if (fresh && mark && seenWin !== null && seenWin !== mark) status.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); seenWin = mark;
    }
    function drawCalls(called, lastN) {
      calls.hidden = g.pack !== 'own'; if (calls.hidden) return;
      paint(calls, [no, called, lastN], () => { const open = calls.dataset.open === '1'; return [el('div', { class: 'big lvcall', id: 'lvLast', 'aria-live': 'polite', style: { marginBottom: '0' } }, el('span', { class: 'muted small', text: called.length ? '📣 ' + t('lv_last') : t('lv_nocall') }), called.length ? called.slice(-lastN).map((n) => lineSpan(g, n, 'b')) : null),
        called.length ? el('details', { open: open, ontoggle: (e) => { calls.dataset.open = e.target.open ? '1' : ''; } }, el('summary', { dataset: { f: 'all' }, text: t('lv_calls', { n: called.length }) }), el('ol', { class: 'calls', id: 'lvAll' }, called.map((n) => el('li', null, lineSpan(g, n))))) : null]; });
    }
    function drawMine(m, v) {
      const cells = B.cardFor(g, st.me.id), has = (i) => m.t[i] !== undefined, done = !!(v && v.ok), full = B.reached(g, has), near = !full && B.missing(g, has) === 1;
      paint(cardBox, [no, m.t, list, done, st.me.name, st.room.live], () => {
        const box = drawCard(g, cells, { tap: done || !st.room.live ? null : (i) => tap(i, { g: g, me: st.me.name, m: mem(), cells: cells, put: put }), on: has, who: (i) => (typeof m.t[i] === 'string' ? m.t[i] : ''), mark: full ? new Set(B.squares(g.z, full)) : null, list: list });
        [...box.children].forEach((c) => { c.dataset.f = 's' + c.dataset.i; }); box.setAttribute('role', 'group'); box.setAttribute('aria-label', t('pl_h')); box.id = 'mycard'; arrows(box, g); if (!list) requestAnimationFrame(() => { if (box.isConnected) fitLater(box); });
        return [el('div', { class: 'phead' }, el('h2', { text: ICON[g.p] + ' ' + t('lv_round', { n: no }) }), el('span', { class: 'badge primary', text: goalName(g) })),
          el('p', { class: 'small', style: { margin: '0 0 8px' } }, g.pack === 'people' ? el('b', { text: t('find_h') + ' ' }) : null, t(g.pack === 'people' ? 'how_people' : g.pack === 'own' ? 'how_call' : 'how_happen')), box,
          el('div', { class: 'row spread', style: { marginTop: '10px' } }, el('b', { id: 'pn', text: t('ticked_n', { n: Object.keys(m.t).length }) }), near ? el('span', { class: 'badge accent', id: 'near', style: { whiteSpace: 'normal', fontSize: '.9rem' }, text: t('near') }) : null, el('button', { type: 'button', class: 'btn', id: 'viewB', text: t(list ? 'as_card' : 'as_list'), onclick: () => { list = !list; S.set('list', list); draw(); } }))];
      });
    }
    function put(i, v) { const m = mem(); if (v === null) delete m.t[i]; else m.t[i] = v; keep(m); draw(); const b = cardBox.querySelector('[data-i="' + i + '"]'); if (b) b.focus({ preventScroll: true }); }
    function draw() {
      if (!st) return; const p = st.room.pub && typeof st.room.pub === 'object' ? st.room.pub : {}, x = B.check(p.g), n = Number.isInteger(p.no) ? p.no : 0;
      if (!x || !n) g = null; else if (!g || g.id !== x.id || no !== n) { g = x; no = n; used = {}; err = ''; busy = false; seenWin = null; document.querySelectorAll('.edu-modal-back').forEach((y) => y.remove()); if (status._sig) scrollTo(0, 0); }
      document.documentElement.classList.toggle('on-card', !!g);
      if (st.room.show === 'none' && !g) score.replaceChildren(); else if (st.room.board || typeof st.own === 'number' || st.room.show === 'none') score.replaceChildren(UI.scores(st.room, st.me, st.own)); else score.replaceChildren();
      if (!g) { calls.hidden = true; status._sig = ''; status.replaceChildren(); cardBox._sig = ''; cardBox.replaceChildren(el('section', { class: 'card', style: { textAlign: 'center' } }, el('p', { class: 'em', style: { fontSize: '3rem', margin: '0' }, 'aria-hidden': 'true', text: '🎯' }), el('p', { id: 'live-wait', style: { fontSize: '1.1rem', fontWeight: 700 }, text: st.room.live ? t('lv_wait') : UI.tr('ended') }), el('p', { class: 'muted mb0', text: t('r3') }))); return; }
      const called = isLines(p.calls) ? p.calls.filter((k) => k < g.count) : [], m = mem(), v = verdict(); drawCalls(called, Math.max(1, Math.min(9, p.last | 0))); drawStatus(m, v, called); drawMine(m, v);
    }
    root.replaceChildren(place);
    live.ui = UI.player(place, { slug: 'team-bingo', title: () => t('app_title'), onState: (x, a, box) => { st = x; api = a; if (!box.contains(area)) box.replaceChildren(area); draw(); } });
  }

  /* ---------- which page ---------- */
  function route() {
    const h = location.hash, m = /^#b=([\w-]+)/.exec(h), isLink = /^#b(=|$)/.test(h), g = m && m[1].length < 40000 ? B.check(EDU.unpack(m[1])) : null;
    document.querySelectorAll('.edu-modal-back').forEach((x) => x.remove());
    if (EDULive.code() || (!isLink && EDULive.on && okLive(S.get('live')).on)) { goLive(); return; }
    leaveLive();
    if (g) {
      const st = history.state || {}, last = cardsOf().find((x) => x.id === g.id); if (!game || game.id !== g.id) me = B.cleanName(st.tbId === g.id ? st.tbName : last ? last.name : '');
      game = g; list = S.get('list') === true;
    } else { game = null; me = ''; if (!isLink) host = loadHost(); }
    show('#bad', isLink && !g); show('#player', !!g); show('#host', !isLink && !!host); show('#setup', !isLink && !host); show('#help', !g);
    if (!g) { document.documentElement.classList.remove('on-card'); $('#helpHost').open = !isLink && !host; }
    draw();
  }
  function draw() {
    [['#hs', 'h', 5], ['#rs', 'r', 5], ['#ts', 't', 4]].forEach(([id, k, n]) => $(id).replaceChildren(...Array.from({ length: n }, (_, i) => el('li', { text: t(k + (i + 1)) }))));
    if (live) { live.again(); return; }
    if (game) drawPlayer(); else if (!$('#host').hidden) drawHost(); else if (!$('#setup').hidden) drawSetup();
  }
  $('#mine').addEventListener('click', () => { history.pushState(null, '', location.pathname + location.search); route(); });
  addEventListener('hashchange', route); addEventListener('popstate', route);
  EDU.onLang(draw);
  /* "How do you want to play?" (shared/play.js): link or paper decides which of the two buttons stands out */
  let paper = false; const way = (p) => () => { paper = p; $('#start').classList.toggle('btn-primary', !p); $('#startPrint').classList.toggle('btn-primary', p); $('#startPrint').style.order = p ? -1 : ''; };
  EDUPlay({ box: $('#ways'), ways: [{ id: 'own', n: [3, 100], pick: way(false) }, { id: 'paper', pick: way(true) }, { id: 'live', dom: 'live', pick: () => { S.set('live', Object.assign(okLive(S.get('live')), { on: true })); route(); scrollTo(0, 0); } }], now: () => (paper ? 'paper' : 'own') });
  route();
  window.__appTest = { engine: B, get game() { return game; }, get host() { return host; }, get live() { return live; }, link: () => (host ? linkOf(host.g) : ''), sheets: buildSheets };
})();
