/* Hand Cricket (apps/hand-cricket): the page. Rules and the computer player are in engine.js.
   The match, the score book and the numbers shown so far are kept on this device only. */
(function () {
  'use strict';
  const E = window.HandCricket, store = EDU.store('hand-cricket'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'hand-cricket', title: 'app_title', waKey: 'shell_wa_tool' });
  const S = Object.assign({ opp: 'cpu', lvl: 'medium', wk: 1, ov: 0, snd: true, w: 0, l: 0, t: 0, best: 0, bat: '', bowl: '' }, store.get('book', {}));
  /* ph: setup, call (odd or even), toss (show a number), choose (bat or bowl), told (the computer chose), play, done */
  const G = Object.assign({ ph: 'setup', call: 'odd', m: null, last: null, tw: 0, x: '' }, store.get('game', {}));
  if (G.ph !== 'setup' && !G.m) G.ph = 'setup';
  let cpu = 0, first = 0, busy = false, job = 0;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, wait = (ms) => new Promise((r) => setTimeout(r, calm() ? 0 : ms));
  const save = () => { store.set('book', S); store.set('game', G); }, two = () => G.m && G.m.opp === 'two';
  const name = (i) => (two() ? t(i ? 'p2' : 'p1') : t(i ? 'computer' : 'you')), rnd6 = () => 1 + Math.floor(Math.random() * 6);

  /* ---------- sound ---------- */
  let ac = null;
  function sound(list, gap, type) {
    if (!S.snd) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); list.forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), at = ac.currentTime + i * gap; o.type = type || 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(0.12, at); v.gain.exponentialRampToValueAtTime(0.0005, at + 0.16); o.connect(v).connect(ac.destination); o.start(at); o.stop(at + 0.18); }); } catch (e) { /* no sound on this device */ }
  }

  /* ---------- a hand, drawn finger by finger: 0 is a fist, 6 is the thumb alone ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  function hand(n, side) {
    const s = document.createElementNS(NS, 'svg'), add = (tag, o) => { const k = document.createElementNS(NS, tag); for (const a in o) k.setAttribute(a, o[a]); s.append(k); }, up = n === 6 ? 0 : Math.min(n, 4), thumb = n >= 5;
    s.setAttribute('viewBox', '0 0 100 124'); s.setAttribute('class', 'hand s' + (side || 0)); s.setAttribute('aria-hidden', 'true');
    if (thumb) for (const c of ['fo', 'fi']) add('path', { d: n === 6 ? 'M38 72 Q34 54 25 34' : 'M36 84 L11 54', class: c + (n === 6 ? ' th' : '') });
    for (let i = 0; i < 4; i++) if (i < up) { const x = 34 + i * 13.5, d = 'M' + x + ' 70 L' + (x + (i - 1.5) * 3) + ' ' + [22, 13, 17, 29][i]; add('path', { d, class: 'fo' }); add('path', { d, class: 'fi' }); }
    add('rect', { x: 36, y: 94, width: 38, height: 30, rx: 4, class: 'slv' }); add('rect', { x: 27, y: 55, width: 55, height: 47, rx: 16, class: 'plm' });
    for (let i = up; i < 4; i++) add('rect', { x: 28 + i * 13.4, y: 50, width: 12.6, height: 25, rx: 6, class: 'kn' });
    if (!thumb) add('rect', { x: 29, y: 74, width: 34, height: 13, rx: 6.5, class: 'kn' });
    return s;
  }

  /* ---------- drawing ---------- */
  const btn = (label, fn, cls, id) => { const b = el('button', { class: 'btn ' + (cls || ''), type: 'button' }, label); if (id) b.id = id; b.onclick = fn; return b; };
  function show(a, b, state) { [[a, 'h0', 0], [b, 'h1', 1]].forEach(([n, id, s]) => { const h = $(id); h.replaceChildren(hand(n, s)); h.className = 'hd ' + (state || ''); h.setAttribute('aria-label', n ? name(s) + ': ' + t('hand_n', { n }) : name(s)); }); }
  const overs = (b) => Math.floor(b / 6) + '.' + b % 6;
  function board() {
    const m = G.m, play = G.ph === 'play' || G.ph === 'done', bt = play ? E.batter(m) : -1; $('board').hidden = false;
    for (const i of [0, 1]) {
      const inn = m.first === null ? null : m.s[m.first === i ? 0 : 1], c = $('c' + i); c.className = 'side' + (G.ph === 'play' && bt === i ? ' on' : '');
      const yet = !inn || (m.inn === 0 && m.first !== i);
      c.replaceChildren(el('b', { class: 'nm' }, name(i)), el('span', { class: 'sc', dir: 'ltr' }, yet ? '–' : inn.r + '/' + inn.w), el('small', { class: 'muted' }, G.ph === 'play' ? t(bt === i ? 'sum_top_bat' : 'sum_top_bowl') : yet ? '' : t('lbl_overs_word') + ': ' + overs(inn.b)));
    }
    const log = play ? E.innings(m).log : [], from = Math.max(0, log.length - 12);
    $('log').replaceChildren(...log.slice(from).map((x) => el('span', { class: 'bl' + (x === 'W' ? ' w' : x >= 5 ? ' big' : '') }, String(x)))); $('log').hidden = !log.length;
    const info = []; if (G.ph === 'play') { if (m.inn === 1) info.push(t('lbl_target') + ': ' + E.target(m), t('need_n', { n: E.need(m) })); if (m.balls) info.push(t('balls_n', { n: E.left(m) })); }
    $('info').textContent = info.join(' · '); $('info').hidden = !info.length;
  }
  function say(big, small, kind) { $('big').textContent = big; $('big').className = kind || ''; $('small').textContent = small; }
  function pad(on) { $('pad').hidden = !on; $('pad').querySelectorAll('button').forEach((b) => { b.disabled = busy; b.setAttribute('aria-label', t('hand_n', { n: b.dataset.n })); }); }
  function render() {
    const m = G.m, ph = G.ph; $('setup').hidden = ph !== 'setup'; $('field').hidden = ph === 'setup'; $('acts').replaceChildren(); $('btn-change').hidden = ph === 'setup' || ph === 'done';
    $('btn-snd').textContent = t(S.snd ? 'snd_on' : 'snd_off'); setup(); ai(); if (ph === 'setup') { pad(false); return; }
    board(); const L = G.last, turn = () => t('secret_p', { name: name(first ? 1 : 0) }), pass = first ? t('pass_p', { name: name(1) }) : '';
    if (!busy) show(first ? 0 : L ? L[0] : 0, first ? 0 : L ? L[1] : 0, first ? '' : 'open');
    if (ph === 'call') { say(t('toss_h'), two() ? name(0) : ''); $('acts').append(btn(t('odd'), () => call('odd'), 'btn-primary', 'b-odd'), btn(t('even'), () => call('even'), 'btn-primary', 'b-even')); pad(false); }
    if (ph === 'toss') { say(name(0) + ': ' + t(G.call), two() ? (first ? pass : t('toss_p') + ' ' + turn()) : t('toss_p')); pad(true); }
    if (ph === 'choose') { say(sum(), two() ? t('toss_w', { name: name(G.tw) }) : t('choose_p')); $('acts').append(btn(t('opt_bat'), () => begin(G.tw), 'btn-primary', 'b-bat'), btn(t('opt_bowl'), () => begin(1 - G.tw), 'btn-primary', 'b-bowl')); pad(false); }
    if (ph === 'told') { say(sum(), t('toss_w', { name: name(1) }) + ' · ' + t('cpu_chose', { x: t(G.x) })); $('acts').append(btn(t('start'), () => begin(G.x === 'opt_bat' ? 1 : 0), 'btn-primary', 'b-go')); pad(false); }
    if (ph === 'play') {
      const big = first || !L || L[2] === undefined ? '' : L[2] ? t('out_h') : '+' + L[3], bt = E.batter(m);
      say(big || (two() ? '' : t(bt === 0 ? 'sum_top_bat' : 'sum_top_bowl')), two() ? (first ? pass : turn()) : t(bt === 0 ? 'bat_p' : 'bowl_p'), big ? (L[2] ? 'out' : 'run') : ''); pad(true);
    }
    if (ph === 'done') {
      const w = E.winner(m); say(w < 0 ? t('res_tie') : two() ? t('win_n', { name: name(w) }) : t(w ? 'win_cpu' : 'win_you'), two() ? '' : t('rec_n', { w: S.w, l: S.l, t: S.t }) + (S.best ? ' · ' + t('best_l', { n: S.best }) : ''), w === 1 && !two() ? 'out' : 'run');
      $('acts').append(btn(t('again'), () => match(), 'btn-primary', 'b-again'), btn(t('change_l'), leave, '', 'b-change')); pad(false);
    }
  }
  const sum = () => '\u2066' + G.last[0] + ' + ' + G.last[1] + ' = ' + (G.last[0] + G.last[1]) + '\u2069 · ' + t((G.last[0] + G.last[1]) % 2 ? 'odd' : 'even');

  /* ---------- settings ---------- */
  function setup() {
    const row = (id, list, key, after) => { $(id).replaceChildren(...list.map(([v, label]) => { const b = btn(label, () => { S[key] = v; save(); render(); $(id).querySelector('[aria-pressed="true"]').focus(); }, S[key] === v ? 'btn-primary' : ''); b.dataset.v = v; b.setAttribute('aria-pressed', S[key] === v); return b; })); };
    row('r-lvl', [['easy', t('lvl_easy')], ['medium', t('lvl_medium')], ['hard', t('lvl_hard')]], 'lvl'); row('r-wk', [1, 2, 3, 5, 10].map((n) => [n, String(n)]), 'wk'); row('r-ov', [[0, t('no_limit')], [1, '1'], [2, '2'], [5, '5']], 'ov');
    $('f-lvl').hidden = S.opp !== 'cpu'; const n = S.w + S.l + S.t; $('rec').hidden = !n; $('rec').textContent = n ? t('rec_n', { w: S.w, l: S.l, t: S.t }) + (S.best ? ' · ' + t('best_l', { n: S.best }) : '') : '';
  }
  /* what the computer has counted, as bars and one or two sentences */
  function ai() {
    const show = G.m && G.ph !== 'setup' ? !two() : S.opp === 'cpu'; $('ai').hidden = !show; if (!show) return; const out = [];
    for (const k of ['bat', 'bowl']) {
      const h = E.habits(S[k]); if (!h) continue; const top = Math.max(...h.counts);
      out.push(el('h3', {}, t(k === 'bat' ? 'sum_top_bat' : 'sum_top_bowl')), el('div', { class: 'bars', dir: 'ltr', 'aria-hidden': 'true' }, E.N.map((n) => { const f = el('i'); f.style.height = Math.round(44 * h.counts[n] / top) + 'px'; return el('span', { class: n === h.n ? 'top' : '' }, [el('small', {}, String(h.counts[n])), f, el('b', {}, String(n))]); })), el('p', {}, t('ai_fav', { n: h.n, c: h.c, t: h.total }) + (h.after ? ' ' + t('ai_after', { a: h.after.a, b: h.after.b }) : '')));
    }
    $('ai-b').replaceChildren(...(out.length ? out : [el('p', {}, t('ai_none'))])); $('ai-x').hidden = !(S.bat || S.bowl);
  }

  /* ---------- playing ---------- */
  function match() { G.m = E.start({ opp: S.opp, lvl: S.lvl, wk: S.wk, balls: S.ov * 6 }); G.ph = 'call'; G.last = null; first = 0; job++; busy = false; save(); render(); up(); }
  function up() { const top = document.querySelector('header'), pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0; $('field').style.scrollMarginTop = (top ? top.offsetHeight : 60) + 8 - pad + 'px'; $('field').scrollIntoView({ block: 'start' }); }
  function leave() { job++; busy = false; first = 0; G.ph = 'setup'; G.m = null; G.last = null; save(); render(); }
  function call(x) { G.call = x; G.ph = 'toss'; cpu = rnd6(); save(); render(); }
  function begin(side) { G.m.first = side; G.ph = 'play'; G.last = null; next(); save(); render(); }
  /* the computer's number is fixed here, before the player taps */
  function next() { cpu = 0; if (G.ph === 'toss') cpu = rnd6(); if (G.ph === 'play' && !two()) { const you = E.batter(G.m) === 0; cpu = E.pick(G.m, you ? 'bowl' : 'bat', you ? S.bat : S.bowl); } }
  async function tap(n) {
    if (busy || (G.ph !== 'toss' && G.ph !== 'play')) return; if (document.activeElement) document.activeElement.blur();
    if (two() && !first) { first = n; sound([520], 0); render(); return; }
    const a = two() ? first : n, b = two() ? n : cpu, my = ++job, m = G.m; first = 0; let res = null;
    if (G.ph === 'toss') { G.last = [a, b]; G.tw = ((a + b) % 2 === 1) === (G.call === 'odd') ? 0 : 1; if (G.tw === 1 && !two()) { G.ph = 'told'; G.x = Math.random() < 0.5 ? 'opt_bat' : 'opt_bowl'; } else G.ph = 'choose'; }
    else {
      const bt = E.batter(m); res = bt === 0 ? E.ball(m, a, b) : E.ball(m, b, a); G.last = [a, b, res.out, res.runs];
      if (!two()) { const k = bt === 0 ? 'bat' : 'bowl'; S[k] = (S[k] + a).slice(-200); if (bt === 0) S.best = Math.max(S.best, m.s[m.first === 0 ? 0 : 1].r); }
      if (res.endMatch) { G.ph = 'done'; if (!two()) { const w = E.winner(m); S[w < 0 ? 't' : w ? 'l' : 'w']++; } }
    }
    next(); save(); busy = true; $('pad').querySelectorAll('button').forEach((x) => { x.disabled = true; }); $('big').textContent = '…'; $('big').className = ''; show(0, 0, 'shake'); sound([330, 330, 330], 0.2, 'sine');
    await wait(620); if (my !== job) return; busy = false; render();
    if (res) { if (res.endMatch) sound(E.winner(m) === 1 && !two() ? [392, 330, 262] : [523, 659, 784, 1047], 0.13); else if (res.out) sound([300, 220, 160], 0.12, 'square'); else sound(res.runs > 4 ? [660, 880, 1100] : [660], 0.08); }
  }

  const P = $('pad'); for (const n of E.N) { const b = el('button', { class: 'btn num', type: 'button' }, [hand(n, 0), el('b', {}, String(n))]); b.dataset.n = n; b.onclick = () => tap(n); P.append(b); }
  document.addEventListener('keydown', (e) => { if (e.key >= '1' && e.key <= '6' && e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey && !P.hidden && !document.querySelector('.edu-modal') && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); tap(+e.key); } });
  $('btn-play').onclick = match; $('btn-change').onclick = leave; $('btn-snd').onclick = () => { S.snd = !S.snd; save(); render(); if (S.snd) sound([660], 0); }; $('ai-x').onclick = () => { S.bat = ''; S.bowl = ''; next(); save(); render(); };
  if (G.m) next(); EDU.onLang(render); render();
  const way = (o) => () => { S.opp = o; save(); render(); };      /* shared/play.js: "How do you want to play?" */
  EDUPlay({ box: $('r-opp'), ways: [{ id: 'one', n: [2, 2], pick: way('two') }, { id: 'cpu', pick: way('cpu') }], now: () => (S.opp === 'two' ? 'one' : 'cpu') });
  window.__gameTest = { g: () => G, s: () => S, cpu: () => cpu, first: () => first, busy: () => busy, set: (n) => { cpu = n; } };
})();
