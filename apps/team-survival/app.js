/* Decide Together: the page. Host: choose a story, collect the orders made alone, one order together, the comparison. Player: the page behind the link.
   There is no server: a game is a story and a seed in the link, an order comes back as a short line in the chat (engine.js). */
(function () {
  'use strict';
  const { el, t, $ } = EDU, D = window.DECIDE, S = EDU.store('team-survival'), ID = Array.from({ length: D.N }, (_, i) => i);
  EDU.init({ slug: 'team-survival', title: 'app_title', waKey: 'wa_game', paper: true });
  const ICON = ['🏔️', '⛵', '🌲', '🌧️', '🔦', '🏜️', '🚀', '🍛'], PICS = [
    ['🚗', '🧥', '📱', '⛏️', '⛽', '🧣', '🔦', '💧', '🍪', '🗺️'], ['🦺', '📻', '📱', '⚓', '🚨', '💦', '💧', '✨', '⛱️', '🏊'], ['📱', '📣', '🧥', '⛺', '🔦', '💧', '🎒', '🩹', '🥜', '🧭'],
    ['📱', '🚪', '🔦', '🧣', '🩹', '💧', '📻', '🍪', '🧵', '👢'], ['💧', '💊', '🔦', '🍎', '🔋', '📻', '🏘️', '🧊', '🕯️', '⚙️'], ['💧', '⛱️', '📱', '⚠️', '👕', '🔦', '🛏️', '🥨', '🧰', '👟'],
    ['💨', '🩹', '🔋', '🌡️', '🚰', '📡', '🥫', '🧹', '🏋️', '🏏'], ['🔢', '📞', '📋', '🥜', '💧', '🙋', '🍲', '🍽️', '🍬', '💐']];
  /* where the advice comes from; opened and read on 29 December 2026 */
  const SRC = [
    [['National Weather Service (USA)', 'https://www.weather.gov/safety/winter-during'], ['Ready.gov (USA)', 'https://www.ready.gov/winter-weather']],
    [['Department of Transport, Western Australia', 'https://transport.wa.gov.au/marine/recreational-boating/boating-emergencies/types'], ['FAO, United Nations: Fishing safety', 'https://www.fao.org/fishing-safety/risk-management/communication/en']],
    [['National Park Service (USA): Emergency plan', 'https://www.nps.gov/articles/gtgemergencyplan.htm'], ['National Park Service (USA): Ten essentials', 'https://www.nps.gov/articles/10essentials.htm']],
    [['Department of Disaster Management, Jammu & Kashmir', 'https://dmrrr.jk.gov.in/DosAndDontFlood.html'], ['Ready.gov (USA)', 'https://www.ready.gov/floods']],
    [['CDC (USA)', 'https://www.cdc.gov/natural-disasters/response/what-to-do-protect-yourself-during-a-power-outage.html'], ['Ready.gov (USA)', 'https://www.ready.gov/power-outages']],
    [['National Park Service (USA): Death Valley', 'https://www.nps.gov/deva/planyourvisit/backcountryroads.htm'], ['National Park Service (USA): Mojave', 'https://www.nps.gov/moja/sand-and-mud-driving-tips.htm']],
    [['NASA: Moon facts', 'https://science.nasa.gov/moon/facts/'], ['NASA: Water on the space station', 'https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station/']], []];
  const FUN = 6, TIMES = [5, 10, 15, 0], MAXP = 60, NQ = 8;                  /* stories from number 6 on are only for fun */
  const show = (id, on) => { $(id).hidden = !on; }, setText = (id, s) => { $(id).textContent = s; };
  const part = (s, x) => t('s' + s + '_' + x).split(' | '), nameOf = (s, x) => part(s, x)[0], whyOf = (s, x) => part(s, x)[1], title = (s) => t('s' + s + '_t');
  const ask = (head, text, yesL, yes) => { const close = EDU.modal(el('div', { class: 'stack' }, el('p', { text: text }), el('div', { class: 'acts' }, el('button', { class: 'btn btn-primary', id: 'askYes', text: yesL, onclick: () => { close(); yes(); } }), el('button', { class: 'btn', text: t('cancel'), onclick: () => close() }))), { title: head }); };
  const same = (a, b) => a.join() === b.join();

  /* ---------- the list to put in order: drag at the number, or arrows ---------- */
  let stopDrag = null;
  function ranker(box, g, order, o) {
    o = o || {}; const list = order.slice(), say = el('p', { class: 'sr-only', 'aria-live': 'polite', style: { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', margin: 0 } });
    const ul = el('ol', { class: 'rank' + (o.fix ? ' fix' : '') }), rows = {};
    const numbers = () => { list.forEach((x, i) => { const r = rows[x]; r.querySelector('.grab b').textContent = i + 1; const b = r.querySelectorAll('button'); if (b.length) { b[0].disabled = i === 0; b[1].disabled = i === D.N - 1; } }); };
    const put = (x, to) => { const from = list.indexOf(x); list.splice(from, 1); list.splice(to, 0, x); numbers(); };
    const told = (x) => { say.textContent = t('moved', { x: nameOf(g.s, x), n: list.indexOf(x) + 1 }); o.on(list.slice()); };
    const step = (x, d, btn) => { const i = list.indexOf(x), j = i + d; if (j < 0 || j >= D.N) return; const r = rows[x], other = rows[list[j]]; if (d < 0) ul.insertBefore(other, r.nextSibling); else ul.insertBefore(other, r); put(x, j); told(x); if (btn.disabled) { const two = r.querySelectorAll('button'); (two[0] === btn ? two[1] : two[0]).focus(); } };
    list.forEach((x) => {
      const nm = nameOf(g.s, x), li = rows[x] = el('li', { dataset: { x: x } },
        el('span', { class: 'grab' }, el('b', { class: 'ltr' }), el('span', { class: 'em', 'aria-hidden': 'true', text: PICS[g.s][x] })),
        el('span', { class: 'nm' }, o.letters ? el('b', { class: 'lt ltr', text: D.letter(g, x) }) : null, nm),
        o.fix ? null : el('button', { type: 'button', class: 'up', 'aria-label': t('up', { x: nm }), text: '▲', onclick: (e) => step(x, -1, e.currentTarget) }), o.fix ? null : el('button', { type: 'button', class: 'dn', 'aria-label': t('down', { x: nm }), text: '▼', onclick: (e) => step(x, 1, e.currentTarget) }));
      if (!o.fix) li.querySelector('.grab').addEventListener('pointerdown', (e) => drag(e, x, li));
      ul.appendChild(li);
    });
    function drag(e, x, li) {
      if (e.button || stopDrag) return; e.preventDefault(); const h = e.currentTarget, before = list.slice(); let y = e.clientY, base = e.clientY + scrollY, raf = 0; try { h.setPointerCapture(e.pointerId); } catch (err) { }
      li.classList.add('drag');
      const place = () => {
        const gap = 5; let d = y + scrollY - base;
        for (;;) {
          const nx = li.nextElementSibling, pv = li.previousElementSibling, i = list.indexOf(x);
          if (d > 0 && nx && d > nx.offsetHeight / 2 + gap) { const w = nx.offsetHeight + gap; ul.insertBefore(nx, li); put(x, i + 1); base += w; d -= w; }
          else if (d < 0 && pv && -d > pv.offsetHeight / 2 + gap) { const w = pv.offsetHeight + gap; ul.insertBefore(pv, li.nextSibling); put(x, i - 1); base -= w; d += w; }
          else break;
        }
        li.style.transform = 'translateY(' + d + 'px)';
      };
      const edge = () => { const s = y < 90 ? -9 : y > innerHeight - 110 ? 9 : 0; if (s) { const was = scrollY; scrollBy(0, s); if (scrollY !== was) place(); } raf = requestAnimationFrame(edge); };
      const move = (ev) => { if (ev.pointerId !== e.pointerId) return; y = ev.clientY; place(); };
      const end = (ev) => { if (ev && ev.pointerId !== e.pointerId) return; cancelAnimationFrame(raf); h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', end); h.removeEventListener('pointercancel', end); li.classList.remove('drag'); li.style.transform = ''; stopDrag = null; if (!same(list, before)) told(x); };
      stopDrag = () => end(); h.addEventListener('pointermove', move); h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end); raf = requestAnimationFrame(edge);
    }
    numbers();
    box.replaceChildren(...[o.fix ? null : el('p', { class: 'muted small', style: { margin: '0 0 4px' }, text: t('how_sort') }), el('p', { class: 'ends' }, '▲ ', t('top')), ul, el('p', { class: 'ends' }, '▼ ', t('low')), say].filter(Boolean));
  }
  const sure = (g, o, yes) => { if (same(o, g.mix)) ask(t('your_h'), t('same_q'), t('same_y'), yes); else yes(); };

  /* ---------- the explained order ---------- */
  const whyList = (g, o, label, letters) => el('ol', { class: 'why' }, ID.map((x) => el('li', null, el('b', { class: 'ltr', text: x + 1 }), el('div', null,
    el('h3', null, el('span', { class: 'em', 'aria-hidden': 'true', text: PICS[g.s][x] + ' ' }), letters ? el('b', { class: 'lt ltr', text: D.letter(g, x) }) : null, nameOf(g.s, x)), el('p', { text: whyOf(g.s, x) }), o ? el('small', { text: label(o.indexOf(x) + 1) }) : null))));
  const whyCard = (g, o, label, letters) => el('section', { class: 'card' }, el('h2', { text: t('why_h') }), whyList(g, o, label, letters));
  const srcCard = (g) => el('section', { class: 'card sk', id: 'src' }, el('h2', { text: t('src_h') }), el('p', { text: t(g.s < FUN ? 'src_p' : 'src_fun') }),
    SRC[g.s].length ? el('ul', { class: 'srcs no-i18n' }, SRC[g.s].map(([n, u]) => el('li', null, el('a', { href: u, target: '_blank', rel: 'noopener', text: n })))) : null, g.s < FUN ? el('p', { class: 'callout danger', text: t('sos') }) : null);

  /* ---------- choosing ---------- */
  let pick = Number.isInteger(S.get('pick')) && S.get('pick') >= 0 && S.get('pick') < D.STORIES ? S.get('pick') : 0;
  function drawSetup() {
    const box = $('#stories'), choose = (s) => { pick = s; S.set('pick', s); drawSetup(); box.querySelector('[aria-checked="true"]').focus(); };
    box.replaceChildren(...ICON.map((ic, s) => el('button', { type: 'button', class: 'sto', role: 'radio', 'aria-checked': s === pick ? 'true' : 'false', tabindex: s === pick ? '0' : '-1', dataset: { s: s }, onclick: () => choose(s),
      onkeydown: (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); choose((s + d + D.STORIES) % D.STORIES); } } }, el('span', { class: 'em', 'aria-hidden': 'true', text: ic }), el('span', { text: title(s) }))));
    setText('#preview', t('s' + pick + '_p'));
  }
  $('#start').addEventListener('click', () => { const g = D.make(pick), was = S.get('time'); host = { g: g, way: [0, 1, 2].includes(S.get('way')) ? S.get('way') : 0, step: 0, people: [], team: g.mix.slice(), done: false, q: 0, limit: TIMES.includes(was) ? was : 10, acc: 0, t0: 0 }; save(); route(); scrollTo(0, 0); });

  /* ---------- the host's game ---------- */
  let host = null, passing = null;
  const save = () => { if (host) S.set('host', Object.assign({}, host, { g: D.link(host.g) })); };
  function load() {
    const h = S.get('host'), g = h && typeof h === 'object' && D.open(h.g); if (!g) return null;
    const num = (x) => (typeof x === 'number' && isFinite(x) && x >= 0 ? x : 0), team = D.isOrder(h.team) ? h.team : g.mix.slice(), done = h.done === true && D.isOrder(h.team);
    return { g: g, way: [0, 1, 2].includes(h.way) ? h.way : 0, step: done ? 2 : h.step === 1 ? 1 : 0, team: team, done: done, q: Number.isInteger(h.q) && h.q >= 0 ? h.q % NQ : 0, limit: TIMES.includes(h.limit) ? h.limit : 10, acc: num(h.acc), t0: num(h.t0),
      people: (Array.isArray(h.people) ? h.people : []).filter((p) => p && typeof p.name === 'string' && D.isOrder(p.o)).slice(0, MAXP).map((p) => ({ name: D.clean(p.name), n: num(p.n), o: p.o })) };
  }
  const label = (p) => p.name || t('person', { n: p.n || 1 });
  const orders = () => host.people.map((p) => p.o);
  const free = () => { let n = 1; while (host.people.some((p) => !p.name && p.n === n)) n++; return n; };
  /* replace: a line from the chat with a name that is there already is the same person who changed the order */
  function add(name, o, replace) {
    name = D.clean(name); const old = name ? host.people.find((p) => D.key(p.name) === D.key(name)) : null;
    if (old && replace) { const other = !same(old.o, o); old.o = o; return other; }
    if (host.people.length >= MAXP) return;
    if (old) { let k = 2; const base = Array.from(name).slice(0, 20).join(''); while (host.people.some((p) => D.key(p.name) === D.key(base + ' ' + k))) k++; name = base + ' ' + k; }
    host.people.push({ name: name, n: name ? 0 : free(), o: o });
  }
  const gameUrl = () => EDU.shareUrl() + '#t=' + D.link(host.g);

  function drawHost() {
    const g = host.g; if (stopDrag) stopDrag();
    $('#steps').replaceChildren(...[0, 1, 2].map((i) => el('button', { type: 'button', dataset: { step: i }, disabled: !!passing || (host.done ? i < 2 : i === 2), 'aria-current': host.step === i ? 'step' : null, text: (i + 1) + '. ' + t('st' + (i + 1)), onclick: () => go(i) })));
    [...$('#steps').children].forEach((b, i) => { if (host.step !== i) b.removeAttribute('aria-current'); });
    setText('#hTitle', ICON[g.s] + ' ' + title(g.s)); setText('#hText', t('s' + g.s + '_p'));
    show('#alone', host.step === 0); show('#team', host.step === 1); show('#result', host.step === 2);
    if (host.step === 0) drawAlone(); else if (host.step === 1) drawTeam(); else drawResult();
  }
  function go(i) { if (host.step === i) return; host.step = i; save(); $('#hStory').open = i === 0; drawHost(); scrollTo(0, 0); }

  function drawAlone() {
    const g = host.g;
    show('#passBox', !!passing); show('#aloneMain', !passing); if (passing) { drawPass(); return; }
    $('#ways').replaceChildren(...[0, 1, 2].map((w) => el('button', { type: 'button', 'aria-pressed': w === host.way ? 'true' : 'false', dataset: { w: w }, text: t('way' + w), onclick: () => { host.way = w; S.set('way', w); save(); show('#aErr', false); drawAlone(); $('#ways').children[w].focus(); } })));
    [0, 1, 2].forEach((w) => show('#w' + w, w === host.way));
    const url = gameUrl(); setText('#link', url); $('#linkWa').href = EDU.waLink(t('invite', { url: url })); $('#linkMe').href = location.href.split('#')[0] + '#t=' + D.link(g);
    drawWho();
  }
  function drawWho() {
    const p = host.people; setText('#inN', t('in_h', { n: p.length }));
    $('#who').replaceChildren(...(p.length ? p.map((x, i) => el('li', null, el('span', { class: x.name ? 'no-i18n' : '', dir: 'auto', text: label(x) }), el('button', { type: 'button', 'aria-label': t('delete') + ': ' + label(x), text: '✕', onclick: () => { ask(t('delete'), label(x), t('delete'), () => { host.people = host.people.filter((y) => y !== x); save(); drawWho(); }); } }))) : [el('li', { class: 'muted', style: { border: 0, background: 'none', padding: 0 }, text: t('in_0') })]));
    show('#goNote', p.length < 2); $('#goTeam').classList.toggle('btn-primary', p.length > 1);
  }
  const err = (s) => { setText('#aErr', s); show('#aErr', !!s); };
  $('#linkCopy').addEventListener('click', () => EDU.copy(t('invite', { url: gameUrl() })));
  $('#paste').addEventListener('submit', (e) => {
    e.preventDefault(); const r = D.read(host.g, $('#pasteIn').value); if (!r.good.length && !r.bad) { if ($('#pasteIn').value.trim()) r.bad = 1; else { $('#pasteIn').focus(); return; } }
    const twice = new Set(); r.good.forEach((p) => { if (add(p.name, p.o, true)) twice.add(p.name); }); err([r.bad ? t('bad_n', { n: r.bad }) : '', twice.size ? t('same_n', { name: [...twice].join(', ') }) : ''].filter(Boolean).join(' · ')); if (r.good.length) { EDU.toast(t('got_n', { n: new Set(r.good.map((p, i) => D.key(p.name) || i)).size })); $('#pasteIn').value = ''; save(); drawWho(); }
  });
  $('#paper').addEventListener('submit', (e) => {
    e.preventDefault(); const o = D.letters(host.g, $('#paLet').value); if (!o) { err(t('let_e')); $('#paLet').focus(); return; }
    add($('#paName').value, o); err(''); $('#paName').value = ''; $('#paLet').value = ''; save(); drawWho(); EDU.toast(t('got_n', { n: 1 })); $('#paName').focus();
  });
  $('#goTeam').addEventListener('click', () => go(1));

  /* one device, handed round */
  $('#passGo').addEventListener('click', () => { passing = { o: host.g.mix.slice() }; $('#psName').value = ''; drawHost(); scrollTo(0, 0); });
  function drawPass() { $('#psName').placeholder = t('person', { n: free() }); ranker($('#psRank'), host.g, passing.o, { on: (o) => { passing.o = o; } }); }
  const passEnd = () => { passing = null; drawHost(); scrollTo(0, 0); $('#passGo').focus({ preventScroll: true }); };
  $('#psDone').addEventListener('click', () => sure(host.g, passing.o, () => { add($('#psName').value, passing.o); save(); passEnd(); EDU.toast(t('got_n', { n: 1 })); }));
  $('#psSkip').addEventListener('click', passEnd);

  /* together */
  function drawTeam() {
    setText('#q', t('q' + host.q)); ranker($('#tmRank'), host.g, host.team, { letters: host.way === 2, on: (o) => { host.team = o; save(); } });
    const d = D.disagree(orders()); show('#diff', !!d); if (d) setText('#diff', '💬 ' + t('diff_p', { x: nameOf(host.g.s, d.x), a: d.a, b: d.b }));
    $('#ckTime').replaceChildren(...TIMES.map((m) => el('option', { value: m, selected: m === host.limit, text: m ? t('time_n', { n: m }) : t('time_0') }))); $('#ckTime').value = String(host.limit); drawClock();
  }
  $('#qNext').addEventListener('click', () => { host.q = (host.q + 1) % NQ; save(); setText('#q', t('q' + host.q)); });
  $('#agree').addEventListener('click', () => ask(t('agree_b'), t('agree_q'), t('agree_y'), () => { host.done = true; host.step = 2; host.acc = gone(); host.t0 = 0; save(); $('#hStory').open = false; drawHost(); scrollTo(0, 0); }));
  /* the clock counts by the wall clock, so a sleeping tab or a reload does not stop it */
  const gone = () => host.acc + (host.t0 ? Math.max(0, Date.now() - host.t0) : 0);
  function drawClock() {
    if (!host || host.step !== 1) return; const lim = host.limit * 60000; if (lim && host.t0 && gone() >= lim) { host.acc = lim; host.t0 = 0; save(); }
    const up = lim > 0 && !host.t0 && host.acc >= lim, s = lim ? Math.ceil((lim - Math.min(lim, gone())) / 1000) : 0; show('#clock', lim > 0); show('#ckGo', lim > 0); show('#tup', up);
    setText('#clock', Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); const lab = host.t0 ? '⏸ ' + t('pause') : '▶ ' + t(host.acc ? 'resume' : 'start'); if ($('#ckGo').textContent !== lab) setText('#ckGo', lab); $('#ckGo').disabled = up;
  }
  $('#ckGo').addEventListener('click', () => { if (host.t0) { host.acc = gone(); host.t0 = 0; } else host.t0 = Date.now(); save(); drawClock(); });
  $('#ckTime').addEventListener('change', () => { host.limit = Number($('#ckTime').value); host.acc = 0; host.t0 = 0; S.set('time', host.limit); save(); drawClock(); });
  setInterval(() => { if (host && host.t0) drawClock(); }, 250);

  /* the result */
  const barOf = (cls, name, n) => el('div', { class: 'bar ' + cls }, el('p', null, el('span', { text: name }), el('b', { class: 'ltr', text: n })), el('div', { 'aria-hidden': 'true' }, el('i', { style: { width: n / D.MAX * 100 + '%' } })));
  function drawResult() {
    const g = host.g, r = D.result(orders(), host.team), out = [];
    out.push(el('section', { class: 'card', id: 'sum' }, el('h2', { text: t('d_l') }), el('p', { class: 'muted', style: { margin: 0 }, text: t('d_how') }), r.avg === null ? null : barOf('a', t('avg'), r.avg), barOf('t', t('team'), r.team),
      el('p', { class: r.avg === null ? 'muted' : 'say', id: 'say', style: { marginTop: '14px' }, text: r.avg === null ? t('need2') : r.gain > 0 ? '👏 ' + t('won', { n: r.gain }) : r.gain < 0 ? t('lost', { n: -r.gain }) : t('even') }),
      r.n > 2 ? el('p', { id: 'closer', style: { margin: '8px 0 0' }, text: r.closer ? t('clo', { n: r.closer, m: r.n }) : t('clo0') }) : null,
      el('div', { class: 'acts', style: { marginTop: '14px' } }, host.people.length ? el('button', { class: 'btn', id: 'own', text: '🙈 ' + t('own_b'), onclick: ownOne }) : null, r.avg === null ? null : el('button', { class: 'btn', id: 'copyR', text: '📋 ' + t('copy_r'), onclick: () => EDU.copy(t('res_line', { title: title(g.s), a: r.avg, b: r.team })) }))));
    if (r.most) out.push(el('section', { class: 'card', id: 'most' }, el('h2', { text: t('most_h') }), el('p', { class: 'q' }, el('span', { class: 'em', 'aria-hidden': 'true', text: PICS[g.s][r.most.x] + ' ' }), nameOf(g.s, r.most.x)), el('p', { style: { margin: 0 }, text: t('most_p', { a: r.most.a, b: r.most.b }) })));
    const why = whyCard(g, host.team, (n) => t('at_team', { n: n })); why.id = 'why'; out.push(why);
    out.push(el('section', { class: 'card', id: 'talk' }, el('h2', { text: t('talk_h') }), el('ul', { class: 'talk' }, [1, 2, 3].map((i) => el('li', { text: t('talk' + i) })))), srcCard(g), el('button', { class: 'btn btn-primary btn-lg', id: 'again', style: { width: '100%' }, text: t('again'), onclick: () => ask(t('again'), t('again_q'), t('again'), () => { host = null; S.remove('host'); route(); scrollTo(0, 0); }) }));
    $('#result').replaceChildren(...out);
  }
  function ownOne() {
    const box = el('div', { class: 'stack' }), list = () => box.replaceChildren(el('p', { text: t('own_p') }), el('div', { class: 'acts' }, host.people.map((p) => el('button', { class: 'btn' + (p.name ? ' no-i18n' : ''), dir: 'auto', text: label(p), onclick: () => box.replaceChildren(el('p', { class: 'q', id: 'ownR', text: t('own_r', { name: label(p), n: D.steps(p.o) }) }), el('button', { class: 'btn btn-primary', text: t('close'), onclick: () => close() })) }))));
    list(); const close = EDU.modal(box, { title: t('own_b') });
  }

  /* ---------- paper ---------- */
  function sheet(answers) {
    const g = host.g, mix = g.mix, line = () => el('td', { class: 'w', text: '' });
    $('#sheet').replaceChildren(...(answers
      ? [el('h2', { text: ICON[g.s] + ' ' + title(g.s) + ': ' + t('why_h') }), el('table', null, ID.map((x) => el('tr', null, el('td', { class: 'n', text: x + 1 }), el('td', { class: 'n ltr', text: D.letter(g, x) }), el('td', null, el('b', { text: nameOf(g.s, x) }), el('br'), whyOf(g.s, x))))), el('p', { style: { marginTop: '4mm' }, text: t(g.s < FUN ? 'src_p' : 'src_fun') }), el('p', { class: 'no-i18n', text: SRC[g.s].map((x) => x[0]).join(' · ') }), g.s < FUN ? el('p', { text: t('sos') }) : null]
      : [el('h2', { text: ICON[g.s] + ' ' + title(g.s) }), el('p', { text: t('pr_name') + ': ' + '.'.repeat(50) }), el('p', { text: t('s' + g.s + '_p') }), el('p', { text: t('r1') }),
        el('table', null, mix.map((x, i) => el('tr', null, el('td', { class: 'n ltr', text: D.LET[i] }), el('td', { text: PICS[g.s][x] + ' ' + nameOf(g.s, x) })))),
        el('table', { style: { marginTop: '6mm' } }, el('tr', null, el('th', { class: 'n', text: '' }), el('th', { text: t('st1') + ' (A ... J)' }), el('th', { text: t('st2') + ' (A ... J)' })), ID.map((i) => el('tr', null, el('td', { class: 'n', text: i + 1 }), line(), line())))]).filter(Boolean));
  }
  async function print(answers) { sheet(answers); if (document.fonts) { try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) { } } document.body.classList.add('printing'); try { window.print(); } catch (e) { } }
  addEventListener('afterprint', () => document.body.classList.remove('printing'));
  $('#prSheet').addEventListener('click', () => print(false)); $('#prAns').addEventListener('click', () => print(true));

  /* ---------- the player's page behind the link ---------- */
  let game = null, my = null;                                       /* my: { id, name, o, done, seen } */
  const saved = () => { const a = S.get('mine'); return Array.isArray(a) ? a.filter((x) => x && typeof x.id === 'string' && D.isOrder(x.o)) : []; };
  const saveMine = () => { S.set('mine', [my, ...saved().filter((x) => x.id !== my.id)].slice(0, 8)); if (my.name) S.set('name', my.name); };
  function openMine() { const id = D.link(game), x = saved().find((y) => y.id === id), last = S.get('name'); my = { id: id, name: D.clean(x && typeof x.name === 'string' ? x.name : typeof last === 'string' ? last : ''), o: x ? x.o : game.mix.slice(), done: !!(x && x.done === true && D.clean(x.name)), seen: !!(x && x.seen === true) }; if (!my.done) my.seen = false; }
  function drawPlayer() {
    if (stopDrag) stopDrag(); const g = game, out = [];
    out.push(el('section', { class: 'card', style: { marginBottom: '12px' } }, el('h2', { text: ICON[g.s] + ' ' + title(g.s) }), el('p', { class: 'big-text', style: { margin: 0 }, text: t('s' + g.s + '_p') })));
    if (!my.done) {
      const rank = el('div', { id: 'myRank' }), name = el('input', { id: 'plName', class: 'no-i18n', maxlength: 24, dir: 'auto', autocomplete: 'off', value: my.name, oninput: (e) => { my.name = D.clean(e.target.value); saveMine(); } }), er = el('p', { class: 'callout warning', id: 'plErr', role: 'alert', text: t('pl_err') }); er.hidden = true;
      out.push(el('form', { class: 'card sk', id: 'plForm', onsubmit: (e) => { e.preventDefault(); if (!D.key(name.value)) { er.hidden = false; name.focus(); return; } er.hidden = true; sure(g, my.o, () => { my.name = D.clean(name.value); my.done = true; saveMine(); drawPlayer(); scrollTo(0, 0); }); } },
        el('p', { text: t('r1') }), rank, el('label', { class: 'field' }, el('span', { text: t('pl_name') }), name), el('p', { class: 'muted small', text: t('pl_hint') }), er, el('button', { class: 'btn btn-primary btn-lg', id: 'plDone', style: { width: '100%' }, text: t('done_b') })));
      ranker(rank, g, my.o, { on: (o) => { my.o = o; saveMine(); } });
    } else {
      const line = t('line_tpl', { name: my.name, code: D.code(g, my.o) }), rank = el('div');
      if (my.seen) out.push(el('section', { class: 'card', id: 'myRes', style: { marginBottom: '12px' } }, el('p', { class: 'say', style: { margin: 0 }, text: t('my_r', { n: D.steps(my.o) }) }), barOf('t', t('your_h'), D.steps(my.o)), el('p', { class: 'muted', style: { margin: '6px 0 0' }, text: t('d_how') + ' · ' + t('my_only') })), (() => { const c = whyCard(g, my.o, (n) => t('your_h') + ': ' + n); c.style.marginBottom = '12px'; return c; })(), srcCard(g));
      else {
        ranker(rank, g, my.o, { fix: true });
        out.push(el('section', { class: 'card sk', id: 'sent', style: { marginBottom: '12px' } }, el('h2', { text: '✓ ' + t('sent') }), el('div', { class: 'claim no-i18n', id: 'claim', dir: 'auto', text: line }), el('button', { class: 'btn btn-primary btn-lg', id: 'claimCopy', style: { width: '100%' }, text: '📋 ' + t('copy'), onclick: () => EDU.copy(line) }), el('p', { text: t('wait') })),
          el('section', { class: 'card sk' }, el('h2', { text: t('your_h') }), rank, el('div', { class: 'acts' }, el('button', { class: 'btn', id: 'plChange', text: t('change'), onclick: () => { my.done = false; saveMine(); drawPlayer(); scrollTo(0, 0); } }), el('button', { class: 'btn', id: 'plShow', text: t('show_b'), onclick: () => ask(t('my_only'), t('show_q'), t('agree_y'), () => { my.seen = true; saveMine(); drawPlayer(); scrollTo(0, 0); }) }))));
      }
    }
    $('#player').replaceChildren(...out);
  }

  /* ---------- which page ---------- */
  function route() {
    const m = /^#t(?:=(.*))?$/.exec(location.hash), g = m ? D.open(m[1]) : null; document.querySelectorAll('.edu-modal-back').forEach((x) => x.remove()); if (stopDrag) stopDrag();
    game = g; passing = null; if (g) openMine(); else if (!m) host = load() || host;   /* a browser that keeps nothing: go on with the game in memory */
    show('#bad', !!m && !g); show('#player', !!g); show('#host', !m && !!host); show('#setup', !m && !host);
    if (!m && host) $('#hStory').open = host.step === 0;
    draw();
  }
  function draw() {
    $('#hs').replaceChildren(...[1, 2, 3, 4].map((i) => el('li', { text: t('l' + i) }))); $('#tips').replaceChildren(...[1, 2, 3, 4].map((i) => el('li', { text: t('tp' + i) })));
    if (game) drawPlayer(); else if (!$('#host').hidden) drawHost(); else if (!$('#setup').hidden) drawSetup();
  }
  $('#mine').addEventListener('click', () => { history.pushState(null, '', location.pathname + location.search); route(); });
  addEventListener('hashchange', route); addEventListener('popstate', route);
  EDU.onLang(draw);
  /* "How do you want to play?" (shared/play.js): it can still be changed after Start */
  const WAY = ['own', 'one', 'paper'], way = (w) => () => { S.set('way', w); };
  EDUPlay({ box: $('#how-many'), ways: [{ id: 'own', n: [3, 12], pick: way(0) }, { id: 'one', n: [3, 12], pick: way(1) }, { id: 'paper', sub: () => t('print_b'), pick: way(2) }], now: () => WAY[S.get('way')] || 'own' });
  route();
  window.__appTest = { engine: D, get host() { return host; }, get my() { return my; }, get game() { return game; }, sheet: sheet, url: () => (host ? gameUrl() : '') };
})();
