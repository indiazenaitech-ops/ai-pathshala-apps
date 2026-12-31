/* Raja Mantri Chor Sipahi (apps/raja-mantri). The rules are in engine.js, the figures in figures.js, the words on the slips in content.js.
   One phone: S = {g: the game, look: the seat that holds its slip now, or -1}; it stays in EDU.store('raja-mantri') and survives a reload. A slip's role is on the
   page only while its owner holds it (or for 5 seconds), and after everyone has shown his slip.
   A room (shared/live.js, only after "Play live" or on a link with #room=<code>): the host's page deals; every person gets one card, nobody else can read it. */
(function () {
  'use strict';
  const E = window.RajaEngine, C = window.APP_CONTENT, FIG = window.RajaFigures, store = EDU.store('raja-mantri'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), F = EDU.fmt;
  EDU.init({ slug: 'raja-mantri', title: 'app_title', waKey: 'wa_game' });
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d), of = (v, list, d) => (list.includes(v) ? v : d);
  const L = () => C[EDU.lang] || C.en, word = (r) => L()[r] || '', words = (list) => list.map(word).join(' · ');
  const btn = (id, key, cls, act, vars) => el('button', { type: 'button', class: 'btn ' + (cls || ''), id, text: t(key, vars), onclick: act }), nm = (s) => el('bdi', { class: 'no-i18n', text: s });
  /* a sentence with a person's name in it: the name is user text, kept apart from the translation */
  const line = (tag, key, vars, props) => { const p = el(tag, props || {}); t(key).split(/(\{\w+\})/).forEach((x) => { const m = /^\{(\w+)\}$/.exec(x); p.append(m && vars[m[1]] !== undefined ? nm(String(vars[m[1]])) : x); }); return p; };
  const plain = (key, vars) => t(key).replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  function sure(title, text, yes, act) { const b = el('button', { class: 'btn btn-primary', type: 'button', id: 'm-yes', text: yes }), done = EDU.modal([el('p', { text }), b], { title }); b.onclick = () => { done(); act(); }; b.focus(); }

  /* ---------- what was chosen ---------- */
  function loadP() {
    const o = obj(store.get('p', null)), own = {}; Object.keys(E.SETS).forEach((k) => { own[k] = {}; const x = obj(obj(o.own)[k]); E.ALL.forEach((r) => { if (int(x[r], 0, E.TOP, -1) >= 0) own[k][r] = x[r]; }); });
    return { men: int(o.men, 1, E.MAX, 4), rounds: of(o.rounds, E.ROUNDS, 5), names: Array.from({ length: E.MAX }, (_, i) => (Array.isArray(o.names) && typeof o.names[i] === 'string' ? o.names[i].slice(0, 20) : '')), set: E.SETS[o.set] ? o.set : '', own, sound: o.sound === true, me: o.me !== false };
  }
  let P = loadP(); const keepP = () => store.set('p', P), set = () => P.set || L().set, size = () => Math.max(E.MIN, P.men), ptsNow = (n) => { const s = E.fit(set(), n); return E.points(s, n, P.own[s]); };

  /* ---------- sound: short, made here, off until somebody switches it on ---------- */
  let ac = null; const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } };
  function tone(f, at, len, vol, type) { const a = audio(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), s = a.currentTime + at; o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + len); o.connect(g).connect(a.destination); o.start(s); o.stop(s + len + .02); }
  function rustle(at, len, vol, f) { const a = audio(); if (!a) return; const n = Math.floor(a.sampleRate * len), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) * (.5 + .5 * Math.sin(i / 90)); const s = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f || 3200; q.Q.value = .7; g.gain.value = vol; s.connect(q).connect(g).connect(a.destination); s.start(a.currentTime + at); }
  const SFX = {
    fall: (n) => { for (let i = 0; i < n; i++) { rustle(i * .11 + .38, .09, .5, 1500); tone(150, i * .11 + .42, .07, .09); } }, open: () => rustle(0, .16, .45), shut: () => rustle(0, .1, .3, 2200), call: () => { [523, 659, 784].forEach((f, i) => tone(f, i * .12, .2, .09, 'triangle')); rustle(.35, .14, .35); },
    right: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, i * .09, .22, .1, 'triangle')), wrong: () => [392, 330, 262].forEach((f, i) => tone(f, i * .16, .26, .1, 'triangle')), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .13, i === 5 ? .7 : .2, .11, 'triangle'))
  };
  const sfx = (k, x) => { if (P.sound) try { SFX[k](x); } catch (e) { } };

  /* ---------- slips and seats: used on one phone and in a room ---------- */
  const mess = (i, k) => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };        /* the same mess for the same slip, so nothing jumps when the page is drawn again */
  const shut = (i) => el('span', { class: 'paper shut', 'aria-hidden': 'true', style: { '--r': (mess(i, 3) * 16 - 8).toFixed(1) + 'deg' } });
  const face = (role, i, cls, d) => el('span', { class: 'paper ' + (cls || ''), style: { '--r': (mess(i, 5) * 6 - 3).toFixed(1) + 'deg', '--d': (d || 0) + 's' }, html: FIG.draw(role) }, el('span', { class: 'w', text: word(role) }));
  const job = (role, set) => t(role === E.SETS[set].head ? 'job_head' : role === E.SETS[set].seek ? 'job_seek' : role === 'C' ? 'job_thief' : 'job_other');
  const inside = (role, set) => [el('span', { class: 'only-read', text: t('your_slip') + ':' }), el('span', { class: 'w', id: 'my-role', text: word(role) }), el('span', { class: 'job', text: job(role, set) })];
  const wide = (role, set) => { const p = el('span', { class: 'paper', html: FIG.draw(role) }); p.append(...inside(role, set)); return p; };
  /* the own slip: closed again as soon as the finger leaves. role() is asked only then */
  function hold(role, set, seen) {
    const box = el('button', { type: 'button', class: 'mine', id: 'slip', 'aria-live': 'polite' }); let open = false, timer = 0;
    const close = () => { clearTimeout(timer); if (open) sfx('shut'); open = false; box.replaceChildren(el('span', { class: 'paper shut' }, el('span', { class: 'cover' }, el('span', { 'aria-hidden': 'true', text: '👆' }), t('hold_slip')))); };
    const show = () => { if (open) return; open = true; sfx('open'); box.replaceChildren(wide(role(), set)); if (seen) seen(); };
    box.addEventListener('pointerdown', (e) => { if (e.button) return; try { box.setPointerCapture(e.pointerId); } catch (x) { } clearTimeout(timer); show(); }); ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((n) => box.addEventListener(n, close)); box.addEventListener('contextmenu', (e) => e.preventDefault());
    box.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); show(); } }); box.addEventListener('keyup', close); close(); hold.close = close;
    return { box, five: btn('five', 'show5', 'btn-ghost', () => { show(); clearTimeout(timer); timer = setTimeout(close, 5000); }) };
  }
  hold.close = null; const cover = () => { if (hold.close) hold.close(); }, forget = () => { cover(); hold.close = null; }; document.addEventListener('visibilitychange', () => { if (document.hidden) cover(); });
  const wideScreen = window.matchMedia ? matchMedia('(min-width: 900px)') : { matches: false }, grid = (n) => { const c = n <= 4 ? 2 : wideScreen.matches && n > 6 ? 4 : 3; return { '--cols': String(c), '--rows': String(Math.ceil(n / c)) }; };
  /* many people on a small phone: a long "Player 3" would lose its number, so it becomes 🧑3, as in the score sheet */
  const brief = (x, i, n) => (n > 4 && !wideScreen.matches && x.length > 9 && x === plain('p_n', { n: i + 1 }) ? '🧑' + (i + 1) : x);
  /* o: names, me (in a room: my seat), cpu [bool], role [role or ''], total, gain, sel (chosen seat), can [seats that can be pointed at], pick(i), turn {seat: delay} */
  function seats(o) {
    const n = o.names.length;
    return el('div', { class: 'seats', style: grid(n) }, ...o.names.map((name, i) => {
      const r = o.role[i], can = o.can && o.can.includes(i), fresh = o.turn && o.turn[i] !== undefined, tag = el('span', { class: 'nm' }, o.cpu[i] ? el('span', { 'aria-hidden': 'true', text: '💻' }) : null, nm(brief(name, i, n)), o.total && (n <= 4 || wideScreen.matches) ? el('i', { text: String(o.total[i]) }) : null, o.me === i ? el('i', { text: t('you') }) : null);
      const kids = [r ? face(r, i, fresh ? 'turn' : '', fresh ? o.turn[i] : 0) : shut(i), tag, o.gain ? el('span', { class: 'gain' + (o.gain[i] ? '' : ' nil'), text: (o.gain[i] ? '+' : '') + o.gain[i] }) : null].filter(Boolean);
      return el('div', {}, can ? el('button', { type: 'button', class: 'seat', id: 'seat-' + i, 'aria-pressed': String(o.sel === i), 'aria-label': name, onclick: () => o.pick(i) }, ...kids) : el('div', { class: 'seat' + (o.sel === i ? ' sel' : ''), id: 'seat-' + i }, ...kids));
    }));
  }
  /* the page of the notebook: a line for each round, a column for each player */
  function sheet(names, cpu, log, sums) {
    const n = names.length, top = E.best(sums), some = log.length > 0;
    return el('section', { class: 'sheet' + (n > 5 ? ' many' : ''), id: 'sheet', style: { '--at': n > 5 ? '40px' : '44px' } }, el('h2', { text: t('sheet') }), el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, el('span', { class: 'only-read', text: t('round') }), el('span', { 'aria-hidden': 'true', text: '#' })), ...names.map((x, i) => el('th', { scope: 'col', title: x, class: some && top.includes(i) ? 'top' : null }, nm(short(x, i, cpu, n)))))),
      el('tbody', {}, ...log.map((l, k) => el('tr', {}, el('th', { scope: 'row', text: String(k + 1) }), ...l.g.map((v) => el('td', { class: v ? null : 'nil', text: v === null ? '' : String(v) }))))), el('tfoot', {}, el('tr', {}, el('th', { scope: 'row' }, el('span', { class: 'only-read', text: t('total') }), el('span', { 'aria-hidden': 'true', text: '=' })), ...sums.map((v, i) => el('td', { class: some && top.includes(i) ? 'top' : null, text: String(v) }))))));
  }
  /* a narrow column: "Player 3" becomes 🧑3, a name stays a name */
  const short = (x, i, cpu, n) => { const k = cpu.slice(0, i).filter((c) => c === cpu[i]).length + 1; return cpu[i] ? '💻' + (cpu.filter(Boolean).length > 1 ? k : '') : n > 4 && x === plain('p_n', { n: k }) ? '🧑' + k : x; };
  const told = (names, k, s, set) => el('p', { class: 'who' }, word(E.SETS[set].head) + ': ', nm(names[k]), ' · ' + word(E.SETS[set].seek) + ': ', nm(names[s]));
  const verdict = (ok, names, s, c) => ({ h: ok ? el('span', { text: '✅ ' + t('right') }) : line('span', 'wrong', { name: names[c] }), p: ok ? el('p', { text: t('keep') }) : line('p', 'swap', { a: names[s], b: names[c] }) });
  /* two people with the same name: the second one gets a 2 */
  function apart(list) { const out = []; list.forEach((x) => { let y = x, k = 2; while (out.includes(y)) y = x + ' ' + k++; out.push(y); }); return out; }
  const label = (seats) => { let p = 0, c = 0; const cpus = seats.filter((s) => s.cpu).length; return apart(seats.map((s) => { if (s.cpu) { c++; return t('computer') + (cpus > 1 ? ' ' + c : ''); } p++; return s.n.trim() || plain('p_n', { n: p }); })); };

  /* ---------- the game on one phone ---------- */
  function loadS() { const o = obj(store.get('s', null)), g = E.clean(o.g); return g ? { g, look: int(o.look, 0, g.seats.length - 1, -1) } : null; }
  let S = loadS(), ui = { ready: false, sel: -1, fall: false, turn: null, bits: false }, live = null; const keep = () => (S ? store.set('s', S) : store.remove('s')), solo = () => S.g.seats.filter((s) => !s.cpu).length === 1;
  if (S && S.look >= 0 && (S.g.has[S.look] < 0 || S.g.seats[S.look].cpu || (S.g.ph !== 'take' && S.g.ph !== 'all'))) S.look = -1;
  function begin() {
    const n = size(), s = E.fit(set(), n); S = { g: E.start({ set: s, rounds: P.rounds, pts: P.own[s], seats: Array.from({ length: n }, (_, i) => ({ n: i < P.men ? P.names[i] : '', cpu: i >= P.men })) }), look: -1 }; E.deal(S.g); fresh(); show(true);
  }
  function fresh() { ui = { ready: false, sel: -1, fall: true, turn: null, bits: false }; sfx('fall', S.g.seats.length); robots(); keep(); }
  /* the computer players take what is left, after the people */
  function robots() { const g = S.g; while (S.look < 0 && E.turn(g) >= 0 && g.seats[E.turn(g)].cpu) { const l = E.left(g); E.take(g, l[E.chance(l.length)]); } }
  function step(f) { ui.fall = false; ui.turn = null; f(); keep(); show(true); }

  const views = {
    /* a slip is taken or looked at: seat i is on turn */
    take(g, names, i) {
      const own = S.look >= 0, one = solo(), last = !g.seats.some((s, k) => !s.cpu && g.has[k] < 0);
      const floor = (can) => el('div', { class: 'floor' + (ui.fall ? ' fall' : ''), style: grid(g.floor.length) }, ...g.floor.map((_, k) => el('span', {}, g.has.includes(k) ? null : el('button', { type: 'button', class: 'lies', id: 'lies-' + k, disabled: can ? null : true, 'aria-label': t('slip_n', { n: F(k + 1) }), style: { '--x': (mess(k, g.r) * 22 - 11).toFixed(0) + 'px', '--y': (mess(k, g.r + 40) * 18 - 9).toFixed(0) + 'px', '--s': (mess(k, 9) * 500 - 250).toFixed(0) + 'deg', '--d': (ui.fall ? k * .11 : k * .05).toFixed(2) + 's' }, onclick: () => step(() => { E.take(g, k); S.look = i; sfx('open'); }) }, shut(k + g.r)))));
      if (!one && !ui.ready) return { h: line('span', 'pass_to', { name: names[i] }), p: [el('p', { text: t('pass_p') })], mat: floor(false), acts: [line('button', 'i_am', { name: names[i] }, { type: 'button', class: 'btn btn-primary', id: 'iam', onclick: () => step(() => { ui.ready = true; }) })] };
      if (!own) return { h: one ? t('take_me') : line('span', 'take_one', { name: names[i] }), p: [el('p', { text: t(one ? 'fall' : 'pass_p') })], mat: floor(true), acts: [] };
      const fold = btn('fold', one || last ? 'fold' : 'fold_pass', 'btn-primary', () => step(() => { forget(); S.look = -1; ui.ready = false; sfx('shut'); robots(); })), role = () => E.roleOf(g, i);
      if (one) return { h: t('your_slip'), p: [], mat: el('div', { class: 'own' }, el('div', { class: 'mine', id: 'slip' }, wide(role(), g.set))), acts: [fold] };
      const h = hold(role, g.set, () => { fold.disabled = false; }); fold.disabled = true; return { h: nm(names[i]), p: [el('p', { text: t('pass_p') })], mat: el('div', { class: 'own' }, h.box), acts: [fold, h.five] };
    },
    all(g, names) {
      const me = solo() ? g.seats.findIndex((s) => !s.cpu) : -1, k = E.SETS[g.set].head;
      return { h: t('all_have'), p: g.seats.some((s) => s.cpu) ? [el('p', { text: t('cpu_took') })] : [], mat: seats({ names, cpu: g.seats.map((s) => s.cpu), role: names.map((_, i) => (i === me ? E.roleOf(g, i) : '')), total: E.totals(g) }), acts: [btn('call', 'who_is', 'btn-primary', () => step(() => { E.call(g); ui.sel = -1; ui.turn = { [E.head(g)]: .05, [E.seeker(g)]: .6 }; if (me >= 0) delete ui.turn[me]; sfx('call'); }), { role: word(k) }), me < 0 ? btn('peek', 'peek', 'btn-ghost', peek) : null] };
    },
    guess(g, names) {
      const k = E.head(g), s = E.seeker(g), cpu = g.seats[s].cpu, me = solo() ? g.seats.findIndex((x) => !x.cpu) : -1, can = E.hidden(g), people = can.some((i) => !g.seats[i].cpu);
      const point = (i) => step(() => { const role = E.all(g); E.guess(g, i); ui.sel = -1; ui.turn = {}; can.forEach((x, n) => { if (x !== me) ui.turn[x] = x === i ? .05 : .45 + n * .1; }); sfx(role[i] === 'C' ? 'right' : 'wrong'); });
      const go = ui.sel >= 0 ? line('button', 'this_one', { name: names[ui.sel] }, { type: 'button', class: 'btn btn-primary', id: 'point', onclick: () => point(ui.sel) }) : btn('point', 'pick_first', 'btn-primary'); go.disabled = ui.sel < 0;
      return { h: line('span', 'seek_q', { name: names[s] }), p: [told(names, k, s, g.set), cpu ? el('p', { text: t('by_chance') }) : people && g.r === 1 ? el('p', { text: t('seek_p') }) : null], mat: seats({ names, cpu: g.seats.map((x) => x.cpu), role: names.map((_, i) => (i === k || i === s || i === me ? E.roleOf(g, i) : '')), total: E.totals(g), can: cpu ? null : can, sel: ui.sel, pick: (i) => { ui.sel = i; ui.turn = null; show(); }, turn: ui.turn }), acts: [cpu ? btn('cpu-go', 'cpu_go', 'btn-primary', () => point(E.blind(g))) : go] };
    },
    end(g, names) {
      const l = g.log[g.log.length - 1], v = verdict(l.ok, names, E.seeker(g), E.thief(g));
      return { h: v.h, p: [v.p], mat: seats({ names, cpu: g.seats.map((s) => s.cpu), role: E.all(g), total: E.totals(g), gain: l.g, sel: g.pick, turn: ui.turn }), acts: [btn('next', E.last(g) ? 'see_end' : 'next_round', 'btn-primary', () => { E.next(g); if (g.ph === 'over') step(() => { ui.bits = true; sfx('win'); }); else { S.look = -1; fresh(); show(true); } })] };
    },
    over(g, names) {
      const sums = E.totals(g); return { h: ending(names, sums), p: [el('p', { text: t('over') })], mat: podium(names, sums, ui.bits), acts: [el('div', { class: 'row' }, btn('again', 'play_again', 'btn-primary', begin), btn('home-go', 'new_game', '', () => step(() => { S = null; })))] };
    }
  };
  const ending = (names, sums) => { const b = E.best(sums); return line('span', b.length > 1 ? 'tie' : 'winner', { name: b.map((i) => names[i]).join(', ') }); };
  function podium(names, sums, bits) {
    const C1 = ['#ffc93c', '#e0568a', '#7cc4b4', '#fff3d6', '#4f8fd9'];
    return el('div', {}, el('div', { class: 'won' }, el('span', { class: 'paper', 'aria-hidden': 'true', html: FIG.draw('R') }), el('ol', { class: 'places' + (names.length > 4 ? ' two' : '') }, ...E.table(sums).map((x) => el('li', {}, el('span', { text: x.p + '.' }), nm(brief(names[x.i], x.i, names.length)), el('span', { text: String(x.v) }))))), ...(bits ? Array.from({ length: 22 }, (_, i) => el('span', { class: 'bit', 'aria-hidden': 'true', style: { '--l': (mess(i, 1) * 98).toFixed(0) + '%', '--c': C1[i % 5], '--d': (mess(i, 2) * 1.1).toFixed(2) + 's', '--s': (mess(i, 4) * 900 - 450).toFixed(0) + 'deg' } })) : []));
  }
  /* somebody forgot what is on the slip: choose the name, then hold */
  function peek() {
    const g = S.g, names = label(g.seats), box = el('div', { class: 'stack' }); let done = null;
    const one = (i) => { const h = hold(() => E.roleOf(g, i), g.set); box.replaceChildren(el('p', {}, nm(names[i]), ' · ' + t('pass_p')), el('div', { class: 'mat', style: { height: '300px' } }, el('div', { class: 'own' }, h.box)), h.five, btn('m-ok', 'close', 'btn-primary', () => done())); h.box.focus({ preventScroll: true }); };
    box.append(el('p', { text: t('peek_who') }), el('div', { class: 'sets' }, ...names.map((x, i) => (g.seats[i].cpu ? null : el('button', { type: 'button', class: 'opt', id: 'peek-' + i, onclick: () => one(i) }, nm(x)))).filter(Boolean))); done = EDU.modal(box, { title: t('peek'), onClose: forget });
  }

  function game(first) {
    const g = S.g, v = $('view'), names = label(g.seats); let play = $('play');
    if (!play) { v.replaceChildren(el('div', { class: 'game', id: 'game' }, el('div', { class: 'play', id: 'play' }, el('div', { class: 'gtop' }, el('span', { class: 'rn', id: 'round' }), el('span', { id: 'top-btn' })), el('div', { class: 'talk', id: 'talk', 'aria-live': 'polite' }), el('div', { class: 'mat', id: 'mat' }), el('div', { class: 'acts', id: 'acts' })), el('div', { id: 'side' }))); play = $('play'); }
    const old = v.contains(document.activeElement) ? document.activeElement.id : '', i = S.look >= 0 ? S.look : E.turn(g), x = i >= 0 ? views.take(g, names, i) : views[g.ph](g, names);
    $('round').textContent = t('round_of', { n: F(g.r), m: F(g.rounds) }); $('top-btn').replaceChildren(btn('new', 'new_game', 'btn-sm', () => (g.ph === 'over' ? step(() => { S = null; }) : sure(t('new_game'), t('confirm_new'), t('yes'), () => step(() => { forget(); S = null; }))))); $('top-btn').hidden = g.ph === 'over';
    $('talk').replaceChildren(el('h2', { id: 'say' }, x.h), ...x.p.filter(Boolean)); $('mat').replaceChildren(x.mat); $('acts').replaceChildren(...x.acts.filter(Boolean)); $('side').replaceChildren(sheet(names, g.seats.map((s) => s.cpu), g.log, E.totals(g)));
    if (!first && !old) return; const same = old && $(old), main = $('acts').querySelector('.btn-primary:not(:disabled)') || $('mat').querySelector('button:not(:disabled)'); if (same && !same.disabled && v.contains(same)) same.focus({ preventScroll: true }); else if (main) main.focus({ preventScroll: true });
    if (first && v.getBoundingClientRect().top < 0) scrollTo(0, 0);
  }

  /* ---------- before the game ---------- */
  const men = (n) => { P.men = n; keepP(); setup(); settings(); };
  /* "How do you want to play?" (shared/play.js): alone, the computer plays the other three */
  const PLAY = EDUPlay({ box: $('ways'), ways: [{ id: 'one', n: [2, E.MAX], pick: () => men(4) }, { id: 'cpu', dom: 'men-1', pick: () => men(1) }, { id: 'room', dom: 'live', n: [2, E.MAX], pick: () => { store.set('live', true); show(true); } }], now: () => (P.men > 1 ? 'one' : 'cpu') });
  function setup() {
    const n = size(), s = E.fit(set(), n), r = E.roles(s, n), press = (id, on, text, act, name) => el('button', { type: 'button', class: 'opt', id, 'aria-pressed': String(on), 'aria-label': name || null, text, onclick: act }), old = document.activeElement && $('home').contains(document.activeElement) ? document.activeElement.id : '';
    $('hand').className = 'hand' + (n > 4 ? ' many' : ''); $('hand').replaceChildren(...r.map((k, i) => { const f = face(k, i); f.style.setProperty('--r', (n > 4 ? mess(i, 5) * 8 - 4 : (i - 1.5) * 5).toFixed(1) + 'deg'); return f; }));
    $('men-h').hidden = $('men').hidden = P.men < 2; PLAY.draw();
    $('men').replaceChildren(...Array.from({ length: E.MAX - 1 }, (_, i) => press('men-' + (i + 2), P.men === i + 2, F(i + 2), () => men(i + 2)))); $('fill').textContent = P.men < E.MIN ? '💻 ' + t('cpu_fill', { n: F(E.MIN - P.men) }) : '';
    $('rounds').replaceChildren(...E.ROUNDS.map((x) => press('rounds-' + x, P.rounds === x, F(x), () => { P.rounds = x; keepP(); setup(); })));
    if ($('name-list').children.length !== P.men || $('name-list').lang !== EDU.lang) { $('name-list').lang = EDU.lang; $('name-list').replaceChildren(...Array.from({ length: P.men }, (_, i) => el('input', { type: 'text', class: 'no-i18n', dir: 'auto', id: 'name-' + i, maxlength: '20', autocomplete: 'off', spellcheck: 'false', value: P.names[i], placeholder: plain('p_n', { n: i + 1 }), 'aria-label': plain('p_n', { n: i + 1 }), oninput: (e) => { P.names[i] = e.target.value; keepP(); } }))); }

    if (old && $(old)) $(old).focus({ preventScroll: true });
  }
  /* slips, points, sound: the Settings tab on a phone, below the game on a big screen */
  function settings() {
    const box = $('set'), n = size(), now = set(), s = E.fit(now, n), pts = ptsNow(n), use = E.usual(s, n), old = box.contains(document.activeElement) ? document.activeElement.id : '';
    const loud = el('label', { class: 'check' }, el('input', { type: 'checkbox', id: 'snd', checked: P.sound || null, onchange: (e) => { P.sound = e.target.checked; keepP(); sfx('right'); } }), '🔊 ' + t('sound'));
    /* on the phone of a person in a room only the sound is theirs to choose */
    if (EDULive.code()) { box.replaceChildren(el('h2', { text: '⚙️ ' + t('settings') }), loud); return; }
    const change = () => { keepP(); settings(); if (live) live.again(); else if (!S) setup(); }, more = E.SETS[now].more;
    box.replaceChildren(el('h2', { text: '⚙️ ' + t('settings') }), (live ? live.on : S) ? el('p', { class: 'callout', id: 'from-next', text: t('from_next') }) : '', el('h3', { id: 'set-h', text: t('set_h') }),
      el('div', { class: 'sets', role: 'group', 'aria-labelledby': 'set-h' }, ...Object.keys(E.SETS).map((k) => el('button', { type: 'button', class: 'opt', id: 'set-' + k, 'aria-pressed': String(k === now), onclick: () => { P.set = k; change(); } }, words(E.SETS[k].four), el('small', { text: t('seeks', { role: word(E.SETS[k].seek) }) })))),
      el('p', { class: 'muted small', id: 'extra', style: { marginTop: '8px' }, text: more ? t('extra', { roles: words(more) }) : t('only4', { roles: words(E.roles('rani', Math.max(5, n))) }) }), el('h3', { id: 'pts-h', text: t('pts_h') }),
      el('div', { class: 'pts', role: 'group', 'aria-labelledby': 'pts-h' }, ...E.roles(s, n).slice().sort((a, b) => use[b] - use[a]).map((r) => el('label', {}, word(r), el('input', { type: 'number', id: 'pts-' + r, min: '0', max: String(E.TOP), step: '1', inputmode: 'numeric', value: String(pts[r]), onchange: (e) => { const v = Number(e.target.value), ok = e.target.value.trim() !== '' && int(v, 0, E.TOP, -1) >= 0; if (ok && v !== use[r]) P.own[s][r] = v; else delete P.own[s][r]; if (!ok) e.target.value = String(use[r]); keepP(); $('pts-usual').disabled = !Object.keys(P.own[s]).length; } })))),
      el('p', { style: { margin: '10px 0 0' } }, btn('pts-usual', 'pts_usual', 'btn-sm', () => { P.own[s] = {}; change(); })), loud);
    $('pts-usual').disabled = !Object.keys(P.own[s]).length; if (old && $(old) && !$(old).disabled) $(old).focus({ preventScroll: true });
  }

  /* ================= a room: everybody on the own phone. The host's page deals; pub never holds a slip that is still closed, a card goes to one person only =================
     Steps of a round: look (everyone looks at the own slip; "s<round>" = has looked) → guess (Raja and seeker are known; "g<round>" = the seeker's answer) → end → over */
  const scene = (x) => el('div', { class: 'play' }, x.top || null, el('div', { class: 'talk' }, x.h ? el('h2', { id: 'say', tabindex: '-1' }, x.h) : null, ...x.p.filter(Boolean)), x.mat ? el('div', { class: 'mat' }, x.mat) : null, el('div', { class: 'acts' }, ...x.acts.filter(Boolean)), x.small ? el('div', { class: 'acts small' }, ...x.small.filter(Boolean)) : null);
  const ownSlip = (h) => el('div', { class: 'own' }, h.box), roundTop = (g, m) => el('div', { class: 'gtop' }, el('span', { class: 'rn', id: 'round', text: t('round_of', { n: F(g), m: F(m) }) }));
  const isCpu = (id) => /^:c\d$/.test(id), ME = ':me';
  function leaveLive() { if (!live) return; if (live.ui) live.ui.stop(); forget(); live = null; $('view').replaceChildren(); }
  function openLive() {
    const me = live = { tick() { }, again() { } }, person = EDULive.code(), v = $('view'), out = () => { store.set('live', false); leaveLive(); show(true); scrollTo(0, 0); };
    forget(); $('home').hidden = true; v.hidden = false; settings(); EDULive.open(v, () => { if (live === me) (person ? livePerson : liveHost)(v, out); }, person ? null : out, 'tb_h');
  }

  /* ---------- the host of a room. V = everything secret and the points; it stays in this browser (store 'lv') ---------- */
  function loadV() {
    const o = obj(store.get('lv', null)), nums = (x) => { const r = {}; Object.keys(obj(x)).forEach((k) => { r[k] = int(x[k], 0, 999999, 0); }); return r; }, strs = (x) => Array.isArray(x) && x.every((s) => typeof s === 'string'), c = obj(o.cur), n = strs(c.ids) ? c.ids.length : 0, names = {}; Object.keys(obj(o.names)).forEach((k) => { names[k] = String(o.names[k]).slice(0, 44); });
    const good = n >= E.MIN && n <= E.MAX && E.SETS[c.set] && E.fit(c.set, n) === c.set && strs(c.seat) && c.seat.slice().sort().join() === E.roles(c.set, n).sort().join() && ['look', 'guess', 'end', 'over'].includes(c.ph) && int(c.r, 1, 99999, 0) && int(c.pick, -1, n - 1, -2) > -2 && (c.pick >= 0) === (c.ph === 'end' || c.ph === 'over');
    return { r: int(o.r, 0, 99999, 0), g: int(o.g, 0, 15, 0), rounds: of(o.rounds, E.ROUNDS, 5), set: E.SETS[o.set] ? o.set : 'mantri', own: obj(o.own), base: nums(o.base), played: nums(o.played), names, cols: strs(o.cols) ? o.cols.slice(0, E.MAX) : [], log: Array.isArray(o.log) ? o.log.slice(0, 15).map(nums) : [], any: o.any === true, cur: good ? Object.assign({}, c, { pts: E.points(c.set, n, c.pts) }) : null };
  }
  function liveHost(view, out) {
    const ui = window.EDURoomUI, place = el('div'), top = el('div'), stage = el('section', { class: 'card', id: 'stage' }), side = el('div', { id: 'live-side' }), page = el('div', { class: 'room stack' }, stage, side);
    let V = loadV(), state = null, api = null, drawn = '', sel = -1, sentAt = Date.now(), lost = false; const save = () => store.set('lv', V), room = () => obj(state.room.pub), sign = (x) => [x.r, x.ph].join();
    const called = (ids) => label(ids.map((id) => ({ n: V.names[id] || '', cpu: isCpu(id) }))), king = (c) => c.seat.indexOf(E.SETS[c.set].head), seeker = (c) => c.seat.indexOf(E.SETS[c.set].seek), closed = (c) => c.seat.map((_, i) => i).filter((i) => i !== king(c) && i !== seeker(c));
    const here = (id) => state.people.some((p) => p.id === id), person = (id) => id !== ME && !isCpu(id), last = () => V.g >= V.rounds;
    function pub() {
      const c = V.cur; if (!c) return { v: 1, r: V.r, ph: 'off' }; const x = { v: 1, r: c.r, ph: c.ph, g: V.g, m: V.rounds, set: c.set, pts: c.pts, n: c.ids.map((id) => V.names[id] || ''), cpu: c.ids.map((id) => (isCpu(id) ? 1 : 0)) };
      if (c.ph !== 'look') Object.assign(x, { k: king(c), s: seeker(c) }); if (c.ph === 'end') Object.assign(x, { roles: c.seat, pick: c.pick }); return x;
    }
    /* one write for the room; at the start of a round (or on request) one card for each person before it */
    function send(cards) {
      const c = V.cur; sentAt = Date.now(); lost = false; if (cards && c) { const m = {}; c.n = (c.n || 0) + 1; c.ids.forEach((id, k) => { if (person(id)) m[id] = { r: c.r, k, n: c.n, role: c.seat[k] }; }); save(); api.deal(m); } save();
      api.set({ pub: pub(), ask: !c ? [] : c.ph === 'look' ? ['s' + c.r] : c.ph === 'guess' && person(c.ids[seeker(c)]) ? ['g' + c.r] : [] }); draw(true); if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView();
    }
    const clear = () => Object.assign(V, { g: 0, base: {}, log: [], cols: [], cur: null }), rows = () => { const ids = V.cols.concat(Object.keys(V.base).filter((id) => !V.cols.includes(id))), n = called(ids); return ids.map((id, i) => ({ id, name: n[i], team: 0, score: V.base[id] || 0 })); };
    function begin() {
      if (!state.people.length || !state.room.live) return; if (!V.g || last()) { clear(); V.rounds = P.rounds; V.set = set(); V.own = JSON.parse(JSON.stringify(P.own)); }
      /* more people than slips: those who have played least go first */
      const all = state.people, room1 = E.MAX - (P.me ? 1 : 0), team = all.map((p, i) => [V.played[p.id] || 0, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, room1).map((x) => x[1]).sort((a, b) => a - b).map((i) => all[i]), ids = (P.me ? [ME] : []).concat(team.map((p) => p.id)); for (let k = 1; ids.length < E.MIN; k++) ids.push(':c' + k);
      team.forEach((p) => { V.played[p.id] = (V.played[p.id] || 0) + 1; V.names[p.id] = p.name.slice(0, 40); }); V.names[ME] = P.names[0].trim();
      const n = ids.length, s = E.fit(V.set, n); V.r++; V.g++; V.cols = ids; V.cur = { r: V.r, ids, set: s, pts: E.points(s, n, V.own[s]), seat: E.mix(E.roles(s, n)), ph: 'look', pick: -1, luck: false }; sel = -1; sfx('fall', n); send(true);
    }
    function point(i, luck) {
      const c = V.cur, g = E.gains(c.seat, c.pts, E.SETS[c.set].seek, i), l = {}; c.pick = i; c.ph = 'end'; c.luck = luck; c.ids.forEach((id, k) => { l[id] = g[k]; V.base[id] = (V.base[id] || 0) + g[k]; }); V.log.push(l); V.any = true; sel = -1; sfx(c.seat[i] === 'C' ? 'right' : 'wrong'); send();
    }
    const blind = () => { const h = closed(V.cur); point(h[E.chance(h.length)], true); }, step = (f) => { f(V.cur); send(); };
    const stopBtn = () => btn('live-stop', 'l_stop', 'btn-ghost slim', () => sure(t('l_stop'), t('l_stop_q'), t('l_stop'), () => { V.cur = null; V.g--; send(); }));
    const go = (id, key, vars) => { const b = btn(id, key, 'btn-primary', begin, vars); b.disabled = !state.people.length || !state.room.live; return b; };
    const notes = () => [state.people.length ? null : el('p', { class: 'callout', id: 'live-need', text: t('l_need') }), state.people.length + (P.me ? 1 : 0) > E.MAX ? el('p', { class: 'callout', id: 'live-max', text: t('l_max') }) : null];
    const table = (c, names, o) => seats(Object.assign({ names, cpu: c.ids.map(isCpu), me: c.ids.indexOf(ME) }, o));
    const body = {
      off: () => {
        const list = E.roles(E.fit(set(), 4), 4), fresh1 = !V.g, me = el('input', { type: 'checkbox', id: 'live-me', checked: P.me || null, onchange: (e) => { P.me = e.target.checked; keepP(); draw(); } });
        return el('div', { class: 'stack' }, el('div', { class: 'hand', 'aria-hidden': 'true' }, ...list.map((k, i) => face(k, i))), fresh1 ? el('h2', { id: 'lr-h', text: t('rounds_q') }) : null, fresh1 ? el('div', { class: 'pick three', role: 'group', 'aria-labelledby': 'lr-h' }, ...E.ROUNDS.map((x) => el('button', { type: 'button', class: 'opt', id: 'lr-' + x, 'aria-pressed': String(P.rounds === x), text: F(x), onclick: () => { P.rounds = x; keepP(); draw(); } }))) : null,
          el('label', { class: 'check' }, me, t('l_me')), P.me ? el('input', { type: 'text', class: 'no-i18n', dir: 'auto', id: 'live-name', maxlength: '20', autocomplete: 'off', spellcheck: 'false', value: P.names[0], placeholder: plain('p_n', { n: 1 }), 'aria-label': t('names_opt'), oninput: (e) => { P.names[0] = e.target.value; keepP(); } }) : null,
          ...notes(), el('div', { class: 'acts' }, go('live-go', 'l_start', { n: F(V.g + 1) })), V.g ? el('div', { class: 'acts small' }, btn('live-new', 'new_game', 'btn-ghost slim', () => sure(t('new_game'), t('confirm_new'), t('yes'), () => { clear(); send(); }))) : null);
      },
      look(c, names) {
        const i = c.ids.indexOf(ME), h = i < 0 ? null : hold(() => c.seat[i], c.set);
        return scene({ top: roundTop(V.g, V.rounds), h: t('l_look'), p: [el('p', { id: 'seen', 'aria-live': 'polite' }), h ? el('p', { id: 'own-note', text: t('l_own') }) : null], mat: h ? ownSlip(h) : table(c, names, { role: names.map(() => '') }), acts: [btn('call', 'who_is', 'btn-primary', () => { sfx('call'); step((c) => { c.ph = 'guess'; }); }, { role: word(E.SETS[c.set].head) })], small: [h ? h.five : null, btn('live-cards', 'l_again', 'btn-ghost slim', () => send(true)), stopBtn()] });
      },
      guess(c, names) {
        const k = king(c), s = seeker(c), id = c.ids[s], mine = id === ME, cpu = isCpu(id), can = closed(c); let acts;
        if (mine) { const b = sel >= 0 ? line('button', 'this_one', { name: names[sel] }, { type: 'button', class: 'btn btn-primary', id: 'point', onclick: () => point(sel, false) }) : btn('point', 'pick_first', 'btn-primary'); b.disabled = sel < 0; acts = [b]; }
        else acts = cpu ? [btn('cpu-go', 'cpu_go', 'btn-primary', blind)] : [line('button', 'l_without', { name: names[s] }, { type: 'button', class: 'btn' + (here(id) ? '' : ' btn-primary'), id: 'live-without', onclick: blind }), el('p', { class: 'muted small', style: { margin: 0, textAlign: 'center' }, text: t('l_chance') })];
        return scene({ top: roundTop(V.g, V.rounds), h: line('span', mine || cpu ? 'seek_q' : 'l_seeks', { name: names[s] }), p: [told(names, k, s, c.set), cpu ? el('p', { text: t('by_chance') }) : mine ? el('p', { text: t('seek_p') }) : null], mat: table(c, names, { role: c.seat.map((r, i) => (i === k || i === s ? r : '')), can: mine ? can : null, sel, pick: (i) => { sel = i; draw(); } }), acts, small: [stopBtn()] });
      },
      end(c, names) {
        const v = verdict(c.seat[c.pick] === 'C', names, seeker(c), c.seat.indexOf('C')); return scene({ top: roundTop(V.g, V.rounds), h: v.h, p: [c.luck ? el('p', { text: t('by_chance') }) : null, v.p], mat: table(c, names, { role: c.seat, gain: state.hidden ? null : c.ids.map((id) => V.log[V.log.length - 1][id]), sel: c.pick }),
          acts: (last() ? [] : notes()).concat(last() ? btn('live-over', 'see_end', 'btn-primary', () => { sfx('win'); step((c) => { c.ph = 'over'; }); }) : go('live-next', 'next_round')) });
      },
      over() {
        const r = rows(), names = r.map((x) => x.name), sums = r.map((x) => x.score); return scene({ top: roundTop(V.g, V.rounds), h: state.hidden ? t('over') : ending(names, sums), p: state.hidden ? [] : [el('p', { text: t('over') })], mat: state.hidden ? null : podium(names, sums, true), acts: notes().concat(el('div', { class: 'row' }, go('live-again', 'play_again'), btn('live-new', 'new_game', '', () => { clear(); send(); }))) });
      }
    };
    function draw(first) {
      if (!state) return; const c = V.cur, ph = c ? c.ph : 'off', open = state.room.live;
      if (ph === 'guess') { const got = state.sent.find((x) => x.id === c.ids[seeker(c)] && x.k === 'g' + c.r); if (got && closed(c).includes(got.v)) return point(got.v, false); }
      const k = JSON.stringify([ph, V.r, V.g, EDU.lang, open, lost, sel, P.me, P.rounds, state.hidden, set(), ph === 'look' ? 0 : state.people.map((p) => p.id)]);
      if (live.on !== V.g > 0) { live.on = V.g > 0; settings(); }
      if (k !== drawn) {
        drawn = k; forget(); const old = stage.contains(document.activeElement) ? document.activeElement.id : ''; stage.replaceChildren(lost ? el('div', { class: 'callout danger', id: 'live-lost' }, ui.tr('not_sent') + ' ', el('button', { type: 'button', class: 'btn btn-sm', id: 'live-retry', text: EDULive.word('live_retry'), onclick: () => send(true) })) : '', body[ph](c, c ? called(c.ids) : null));
        const same = old && $(old), h2 = $('say'); if (same && !same.disabled && stage.contains(same)) same.focus({ preventScroll: true }); else if ((first || old) && h2 && stage.contains(h2)) h2.focus({ preventScroll: true });
      }
      if (ph === 'look' && $('seen')) { const men = c.ids.filter((id) => person(id) && here(id)), text = t('l_seen', { n: F(men.filter((id) => state.sent.some((x) => x.id === id && x.k === 's' + c.r)).length), m: F(men.length) }); if ($('seen').textContent !== text) $('seen').textContent = text; }
      stage.hidden = ph === 'off' && !open; if (!V.any) { side.replaceChildren(); return; } const list = rows(); api.publish(list, null, 'sum');
      side.replaceChildren(state.hidden ? el('p', { class: 'callout', id: 'live-hidden', text: ui.tr('hidden_mine') }) : V.cols.length ? sheet(called(V.cols), V.cols.map(isCpu), V.log.map((l) => ({ g: V.cols.map((id) => (l[id] === undefined ? null : l[id])) })), V.cols.map((id) => V.base[id] || 0)) : '', !state.hidden && list.length > V.cols.length ? ui.table(list, null, 'sum') : '');
    }
    live.tick = () => { if (!state) return; const no = Date.now() - sentAt > 6000 && sign(room()) !== sign(pub()); if (no !== lost) { lost = no; draw(); } };
    live.again = () => { drawn = ''; top.replaceChildren(EDULive.head(out, 'tb_h')); draw(); }; live.again(); view.replaceChildren(top, place);
    live.ui = ui.host(place, {
      slug: 'raja-mantri', title: () => t('app_title'), teams: () => null, make: () => { store.remove('lv'); V = loadV(); save(); return { pub: pub(), ask: [] }; }, onClose: () => { state = null; drawn = ''; store.remove('lv'); V = loadV(); },
      /* read again each time: the page may be open in two tabs */
      onState: (x, a, box) => { state = x; api = a; V = loadV(); V.r = Math.max(V.r, int(room().r, 0, 99999, 0)); if (!box.contains(page)) { drawn = ''; box.replaceChildren(page); } draw(); }
    });
  }

  /* ---------- a person in the room ---------- */
  function readPub(x) {
    x = obj(x); const r = int(x.r, 1, 99999, 0), n = Array.isArray(x.n) ? x.n.slice(0, E.MAX).map((s) => String(s).slice(0, 44)) : [], N = n.length, off = { r, ph: 'off' }; if (!r || N < E.MIN || !['look', 'guess', 'end', 'over'].includes(x.ph) || !E.SETS[x.set] || E.fit(x.set, N) !== x.set) return off;
    const p = { r, ph: x.ph, g: int(x.g, 1, 15, 1), m: of(x.m, E.ROUNDS, 5), set: x.set, cpu: n.map((_, i) => Array.isArray(x.cpu) && x.cpu[i] === 1), k: int(x.k, 0, N - 1, -1), s: int(x.s, 0, N - 1, -1), pick: int(x.pick, 0, N - 1, -1), roles: [] }; p.n = label(n.map((s, i) => ({ n: s, cpu: p.cpu[i] })));
    if (p.ph !== 'look' && (p.k < 0 || p.s < 0 || p.k === p.s)) return off; if (p.ph !== 'end') return p; if (!Array.isArray(x.roles) || x.roles.slice().sort().join() !== E.roles(p.set, N).sort().join() || p.pick < 0) return off;
    p.roles = x.roles; p.gain = E.gains(p.roles, E.points(p.set, N, x.pts), E.SETS[p.set].seek, p.pick); return p;
  }
  function readCard(x, p) { x = obj(x); return p.ph === 'off' || p.ph === 'over' || x.r !== p.r || int(x.k, 0, p.n.length - 1, -1) < 0 || !E.roles(p.set, p.n.length).includes(x.role) ? null : { k: x.k, role: x.role }; }
  function livePerson(view) {
    const ui = window.EDURoomUI, place = el('div'), body = el('section', { class: 'card', id: 'mine-room' }), score = el('div'), page = el('div', { class: 'room stack' }, body, score); let state = null, api = null, key = '', since = [0, 0], sel = -1, busy = false, bad = false, looked = 0;
    const lobby = (id, title, text) => el('div', { class: 'lobby' }, shut(3), el('h2', { id: 'say', tabindex: '-1' }, title), text ? el('p', { id, text }) : null);
    const has = (k) => state.sent[k] !== undefined && state.sent[k] !== null;
    /* the first look tells the host, once: not what is on the slip, only that it was seen */
    const seen = (p) => { if (looked === p.r) return; looked = p.r; if (!has('s' + p.r) && state.room.live) api.send('s' + p.r, 1).catch(() => { looked = 0; }); after(p); };
    const after = (p) => { const a = $('after'); if (a) a.textContent = looked === p.r || has('s' + p.r) ? '✅ ' + ui.tr('wait') : t('l_own'); };
    function again(p, c) { const h = hold(() => c.role, p.set); let done = null; const box = el('div', { class: 'stack' }, el('div', { class: 'mat', style: { height: '300px' } }, ownSlip(h)), h.five, btn('m-ok', 'close', 'btn-primary', () => done())); done = EDU.modal(box, { title: t('your_slip'), onClose: forget }); }
    const view1 = {
      off: () => (state.room.live ? lobby('live-wait', ui.tr('wait'), t('l_wait')) : lobby('', ui.tr('ended'))),
      look(p, c) { const h = hold(() => c.role, p.set, () => seen(p)); return scene({ top: roundTop(p.g, p.m), h: t('your_slip'), p: [el('p', { id: 'after', 'aria-live': 'polite' })], mat: ownSlip(h), acts: [], small: [h.five] }); },
      guess(p, c) {
        const mine = c && c.k === p.s, k = 'g' + p.r, sent = mine && has(k) ? int(state.sent[k], 0, p.n.length - 1, -1) : -1, can = p.n.map((_, i) => i).filter((i) => i !== p.k && i !== p.s), role = p.n.map((_, i) => (i === p.k ? E.SETS[p.set].head : i === p.s ? E.SETS[p.set].seek : '')); let acts = [];
        if (mine && sent < 0) {
          const b = sel >= 0 ? line('button', 'this_one', { name: p.n[sel] }, { type: 'button', class: 'btn btn-primary', id: 'point' }) : btn('point', 'pick_first', 'btn-primary'); b.disabled = sel < 0 || busy || !state.room.live; if (busy) b.textContent = ui.tr('sending');
          b.onclick = () => { if (busy || sel < 0) return; busy = true; bad = false; draw(); api.send(k, sel).then(() => { busy = false; draw(); }, () => { busy = false; bad = true; draw(); }); }; acts = [bad ? el('p', { class: 'callout danger', id: 'point-bad', role: 'alert', text: ui.tr('not_sent') }) : null, b];
        } else if (mine) acts = [el('p', { id: 'pointed', class: 'muted', style: { textAlign: 'center', margin: 0 }, text: '✅ ' + ui.tr('wait') })]; else if (c && c.k !== p.k) acts = [btn('peek', 'peek', 'btn-ghost', () => again(p, c))];
        return scene({ top: roundTop(p.g, p.m), h: line('span', mine ? 'seek_q' : 'l_seeks', { name: p.n[p.s] }), p: [told(p.n, p.k, p.s, p.set), mine ? el('p', { text: t('seek_p') }) : c ? null : el('p', { id: 'not-in', text: t('l_out') })], mat: seats({ names: p.n, cpu: p.cpu, me: c ? c.k : -1, role, can: mine && sent < 0 && !busy ? can : null, sel: sent >= 0 ? sent : sel, pick: (i) => { sel = i; draw(); } }), acts });
      },
      end(p, c) { const v = verdict(p.roles[p.pick] === 'C', p.n, p.s, p.roles.indexOf('C')); return scene({ top: roundTop(p.g, p.m), h: v.h, p: [v.p], mat: seats({ names: p.n, cpu: p.cpu, me: c ? c.k : -1, role: p.roles, gain: state.room.show === 'none' ? null : p.gain, sel: p.pick }), acts: [state.room.live ? el('p', { class: 'muted', id: 'live-wait', style: { textAlign: 'center', margin: 0 }, text: t('l_wait') }) : null] }); },
      over(p) { const r = boardRows(); return scene({ top: roundTop(p.g, p.m), h: r ? ending(r.map((x) => x.name), r.map((x) => x.score)) : t('over'), p: r ? [el('p', { text: t('over') })] : [], mat: r ? podium(r.map((x) => x.name), r.map((x) => x.score), true) : null, acts: [] }); }
    };
    function boardRows() { const b = obj(state.room.board); if (state.room.show !== 'all' || b.show !== 'all' || !Array.isArray(b.rows) || !b.rows.length || b.rows.length > 8) return null; return b.rows.map((x) => ({ name: String(obj(x).name || ''), score: Number(obj(x).score) || 0 })); }
    function draw() {
      if (!state || !state.me) return; const p = readPub(state.room.pub), c = readCard(state.card, p); if (since[0] !== p.r) { since = [p.r, Date.now()]; sel = -1; busy = bad = false; }
      /* the card and the room arrive one after the other: wait a moment before saying "you are not in this round" */
      const soon = p.ph === 'look' && !c && Date.now() - since[1] < 1500, k = JSON.stringify([soon, EDU.lang, p, c, state.room.live, state.room.show, busy, bad, sel, p.ph === 'guess' ? state.sent['g' + p.r] : 0, p.ph === 'over' ? state.room.board : 0]);
      if (k !== key) {
        const step = body.dataset.step, now = p.r + p.ph, old = body.contains(document.activeElement) ? document.activeElement.id : ''; key = k; body.dataset.step = now; forget(); live.soon = soon;
        body.replaceChildren(soon ? el('p', { text: '…' }) : p.ph === 'look' && !c ? lobby('not-in', ui.tr('wait'), t('l_out')) : view1[p.ph](p, c)); if (step && step !== now) { if (p.ph === 'end') sfx(p.roles[p.pick] === 'C' ? 'right' : 'wrong'); scrollTo(0, 0); }
        const same = old && $(old), h2 = $('say'); if (same && !same.disabled && body.contains(same)) same.focus({ preventScroll: true }); else if (old && h2) h2.focus({ preventScroll: true });
      }
      if (p.ph === 'look' && c) after(p); const r = state.room; score.replaceChildren(p.r && !(p.ph === 'over' && boardRows()) && (r.board || typeof state.own === 'number' || r.show === 'none') ? ui.scores(r, state.me, state.own) : '');
    }
    live.tick = () => { if (live.soon) draw(); }; live.again = () => { key = ''; draw(); }; view.replaceChildren(place);
    live.ui = ui.player(place, { alone: true, slug: 'raja-mantri', title: () => t('app_title'), onState: (x, a, box) => { state = x; api = a; if (!box.contains(page)) { key = ''; box.replaceChildren(page); } draw(); } });
  }

  /* ---------- draw the page; first = go to the button of the new step ---------- */
  function show(first) {
    if (EDULive.code() || (store.get('live', false) === true && EDULive.on)) { if (!live) openLive(); return; } leaveLive();
    forget(); const on = !!S; $('home').hidden = on; $('view').hidden = !on; settings(); if (on) { game(first); return; } $('view').replaceChildren(); setup(); if (first) { scrollTo(0, 0); $('go').focus({ preventScroll: true }); }
  }
  $('go').onclick = begin; $('names').open = P.names.some((x) => x.trim()); if (wideScreen.addEventListener) wideScreen.addEventListener('change', () => { if (S && !live) show(); });
  addEventListener('hashchange', () => { leaveLive(); show(true); }); setInterval(() => { if (live) live.tick(); }, 250);
  EDU.onLang(() => { if (live) { settings(); live.again(); } show(); }); show();
  window.__appTest = { s: () => S, p: P, engine: E, live: () => live };
})();
