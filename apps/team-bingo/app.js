/* Team Bingo: the page. Host: set up, link, list, check, winners, paper cards. Player: name, card, ticks, claim line.
   There is no server: the card is worked out from the link and the name (engine.js), ticks stay on the device. */
(function () {
  'use strict';
  const { el, t, $ } = EDU, B = window.BINGO, S = EDU.store('team-bingo');
  EDU.init({ slug: 'team-bingo', title: 'app_title', waKey: 'wa_game' });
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
    const box = drawCard(g, c, { tap: tap, on: has, who: (i) => (typeof m.t[i] === 'string' ? m.t[i] : ''), mark: m.ids ? new Set(B.squares(g.z, m.ids)) : null, list: list });
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', t('pl_h')); box.id = 'mycard'; out.push(box);
    const near = !m.ids && B.missing(g, has) === 1;
    out.push(el('div', { class: 'row spread', style: { marginTop: '10px' }, 'aria-live': 'polite' }, el('b', { id: 'pn', text: t('ticked_n', { n: n }) }), near ? el('span', { class: 'badge accent', id: 'near', style: { whiteSpace: 'normal', fontSize: '.9rem' }, text: t('near') }) : null));
    out.push(el('div', { class: 'acts', style: { marginTop: '10px' } }, el('button', { class: 'btn', id: 'viewB', text: t(list ? 'as_card' : 'as_list'), onclick: () => { list = !list; S.set('list', list); drawPlayer(); } }), el('button', { class: 'btn', id: 'rename', text: t('rename'), onclick: rename }),
      n ? el('button', { class: 'btn', id: 'clearB', text: t('clear_b'), onclick: () => ask(t('clear_b'), t('clear_q'), t('clear_b'), () => { save({ t: {}, ids: null }); drawPlayer(); }) }) : null));
    $('#pcard').replaceChildren(...out); if (!list) fitLater(box);
    box.addEventListener('keydown', (e) => { const b = e.target.closest('.cell'); if (!b || list) return; const i = Number(b.dataset.i), z = g.z, r = Math.floor(i / z), k = i % z, d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key]; if (!d) return; e.preventDefault(); let y = r, x = k, to; do { y += d[0]; x += d[1]; if (y < 0 || x < 0 || y >= z || x >= z) return; to = box.children[y * z + x]; } while (to.tagName !== 'BUTTON'); to.focus(); });
  }
  function put(i, v) {
    const m = mine(), had = !!B.reached(game, (x) => m.t[x] !== undefined);
    if (v === null) delete m.t[i]; else m.t[i] = v;
    const has = (x) => m.t[x] !== undefined; if (!m.ids || !B.squares(game.z, m.ids).every(has)) m.ids = B.reached(game, has);
    save(m); drawPlayer(); const b = $('#mycard').querySelector('[data-i="' + i + '"]'); if (b) b.focus({ preventScroll: true });
    const w = $('#win'); if (w) { if (had) w.style.animation = 'none'; else w.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  }
  function tap(i) {
    const m = mine(); if (game.pack !== 'people') { put(i, m.t[i] === undefined ? 1 : null); return; }
    const used = {}; Object.keys(m.t).forEach((k) => { if (Number(k) !== i && typeof m.t[k] === 'string') { const x = B.key(m.t[k]); used[x] = used[x] || { c: 0, p: m.t[k] }; used[x].c++; } });
    const input = el('input', { class: 'no-i18n', id: 'whoIn', maxlength: 20, dir: 'auto', autocomplete: 'off', value: m.t[i] || '' }), err = el('p', { class: 'callout danger mb0', role: 'alert', id: 'whoErr' }); err.hidden = true;
    const say = (s) => { err.textContent = s; err.hidden = false; input.focus(); };
    const go = (e) => { if (e) e.preventDefault(); const v = B.clean(input.value.replace(/[/👥]/gu, ' '), 20), k = B.key(v); if (!k) return say(t('who_l')); if (k === B.key(me)) return say(t('who_self')); if (used[k] && used[k].c >= 2) return say(t('who_twice', { name: v })); close(); put(i, v); };
    const once = Object.values(used).filter((x) => x.c === 1);
    const close = EDU.modal(el('form', { class: 'stack', onsubmit: go }, el('p', { class: 'mb0' }, t('find_h') + ' ', el('b', { text: lineText(game, B.card(game, me)[i]) })), el('label', { class: 'field' }, el('span', { text: t('who_l') }), input), err,
      once.length ? el('div', { class: 'names' }, once.map((x) => el('button', { type: 'button', class: 'chip no-i18n', text: x.p, onclick: () => { input.value = x.p; go(); } }))) : null,
      el('div', { class: 'acts' }, el('button', { class: 'btn btn-primary', id: 'whoOk', text: '✓ ' + t('done') }), m.t[i] !== undefined ? el('button', { type: 'button', class: 'btn', text: t('clear'), onclick: () => { close(); put(i, null); } }) : null)), { title: '👥 ' + t('who_l') });
    input.style.minHeight = '46px'; input.focus();
  }
  function rename() { $('#pName').value = me; me = ''; drawPlayer(); $('#pName').focus(); $('#pName').select(); }
  $('#pform').addEventListener('submit', (e) => { e.preventDefault(); const n = B.cleanName($('#pName').value); if (!B.key(n)) { show('#pErr', true); $('#pName').focus(); return; } show('#pErr', false); me = n; save(null); drawPlayer(); document.activeElement.blur(); scrollTo(0, 0); });

  /* ---------- which page ---------- */
  function route() {
    const h = location.hash, m = /^#b=([\w-]+)/.exec(h), isLink = /^#b(=|$)/.test(h), g = m && m[1].length < 40000 ? B.check(EDU.unpack(m[1])) : null;
    document.querySelectorAll('.edu-modal-back').forEach((x) => x.remove());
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
    if (game) drawPlayer(); else if (!$('#host').hidden) drawHost(); else if (!$('#setup').hidden) drawSetup();
  }
  $('#mine').addEventListener('click', () => { history.pushState(null, '', location.pathname + location.search); route(); });
  addEventListener('hashchange', route); addEventListener('popstate', route);
  EDU.onLang(draw);
  route();
  window.__appTest = { engine: B, get game() { return game; }, get host() { return host; }, link: () => (host ? linkOf(host.g) : ''), sheets: buildSheets };
})();
