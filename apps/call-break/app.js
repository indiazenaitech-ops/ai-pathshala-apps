/* Call Break, Spades & Hearts: the page. The rules are in rules.js, the three computer players in brain.js.
   A game is kept as its seed and the list of everything that was done (rules.js, replay). Everything stays on this device (EDU.store('call-break')). */
(function () {
  'use strict';
  const R = window.CardRules, B = window.CardBrain, store = EDU.store('call-break'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), box = $('in'), hand = $('hand'), spot = $('spot'), ask = $('ask');
  EDU.init({ slug: 'call-break', title: 'app_title', waKey: 'shell_wa_tool' });
  const KINDS = { 'call-break': 'k_cb', spades: 'k_sp', hearts: 'k_he' }, TV = '\uFE0E', SIGN = ['♠', '♥', '♣', '♦'].map((s) => s + TV), VAL = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], RATIO = 1.4, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const PACE = { slow: { play: 1100, stay: 2300 }, mid: { play: 520, stay: 1250 }, fast: { play: 200, stay: 620 } }, LEVELS = ['easy', 'medium', 'hard'];

  /* ---------- what is kept ---------- */
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), one = (x, l, d) => (l.includes(x) ? x : d);
  const cfg = (() => { const o = obj(store.get('set', {})), yes = (k, d) => (typeof o[k] === 'boolean' ? o[k] : d); return { level: one(o.level, LEVELS, 'medium'), speed: one(o.speed, Object.keys(PACE), 'mid'), four: yes('four', false), snd: yes('snd', true), beat: yes('beat', true), spade: yes('spade', true) }; })();
  let games = obj(store.get('games', {})), wins = obj(store.get('wins', {})), full = false, kept = '';
  let G = null, S = null; /* G = { game, seed, o, m } as it is saved, S = the state it leads to */
  const flags = () => (cfg.beat ? '1' : '0') + (cfg.spade ? '1' : '0');
  const fresh = (game) => ({ game, seed: (window.crypto && crypto.getRandomValues ? crypto.getRandomValues(new Uint32Array(1))[0] : Math.floor(Math.random() * 4294967296)) >>> 0, o: flags(), m: [] });
  /* The tool may be open in two tabs: read again before writing, write only what changed here, and take over what was played in the other tab (catchUp). full = this device keeps nothing. */
  const save = () => { const now = JSON.stringify(G); if (now === kept) return; if (!full) games = obj(store.get('games', games)); games[G.game] = G; full = !store.set('games', games); store.set('last', G.game); kept = now; };
  const catchUp = () => { if (full || !G) return; const x = obj(store.get('games', {}))[G.game]; if (x && JSON.stringify(x) !== kept) load(x); };
  function load(x) { const s = R.replay(x); if (!s) return false; halt(); G = { game: x.game, seed: x.seed, o: x.o, m: x.m.slice() }; S = s; shown = null; peek = false; picked = []; hint = null; note = ''; got = []; log = []; save(); start(); return true; }
  function open(game) { if (!full) games = obj(store.get('games', games)); const x = games[game]; if (!(x && x.game === game && load(x))) load(fresh(game)); }

  /* ---------- sound and spoken lines ---------- */
  let ac = null;
  function sound(list, len) {
    if (!cfg.snd) return;
    try {
      if (!ac && navigator.userActivation && !navigator.userActivation.hasBeenActive) return; /* the computer players may call before the first touch */
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') { ac.resume(); if (!(navigator.userActivation && navigator.userActivation.hasBeenActive)) return; }
      list.forEach((f, i) => { const o = ac.createOscillator(), v = ac.createGain(), s = ac.currentTime + i * .09; o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.05, s); v.gain.exponentialRampToValueAtTime(.0005, s + len); o.connect(v).connect(ac.destination); o.start(s); o.stop(s + len + .02); });
    } catch (e) { /* no sound on this device */ }
  }
  /* what happened is collected and read out in one piece when it is the person's turn again */
  let log = [], sayT = 0; const say = (s) => { if (s) log.push(s); clearTimeout(sayT); const l = log.join(' · '); log = []; if (!l) return; $('say').textContent = ''; sayT = setTimeout(() => { $('say').textContent = l; }, 60); };
  /* a plus or minus stays in front of its number in Urdu too */
  const ltr = (s) => (EDU.lang === 'ur' ? '\u2066' + s + '\u2069' : s);
  const who = (s) => t(['me', 'p1', 'p2', 'p3'][s]), num = (n) => String(n).replace('-', '\u2212'), pts = (n, plus) => { const v = G.game === 'call-break' ? EDU.fmt(Math.abs(n) / 10, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : EDU.fmt(Math.abs(n)); return ltr((n < 0 ? '\u2212' : plus && n > 0 ? '+' : '') + v); };
  const sideName = (x) => (G.game === 'spades' ? who(x) + ' + ' + who(x + 2) : who(x)), face = (c) => VAL[c % 13] + SIGN[R.suit(c)], name = (c) => t('suit' + R.suit(c)) + ' ' + VAL[c % 13];

  /* ---------- the turn of things ---------- */
  let shown = null /* the full trick that still lies on the table */, timer = 0, job = 0, peek = false, picked = [], hint = null, note = '', got = [], tipT = 0;
  const halt = () => { job++; clearTimeout(timer); clearTimeout(tipT); };
  const mine = () => !shown && R.waiting(S)[0] === 0, over = () => S.phase === 'end' || S.phase === 'over', canHint = () => mine() && !(S.phase === 'play' && S.hands[0].length === 1); /* the last card plays itself: nothing to advise */
  /* does something and keeps it: false = the rules do not allow it */
  function act(a) {
    const was = S.phase, seat = S.turn, n = S.past.length; if (!R.step(S, a)) return false; G.m.push(a); hint = null; note = ''; clearTimeout(tipT);
    if (a[0] === 'b' && seat) log.push(t('say_call', { name: who(seat), n: a.slice(1) }));
    if (a[0] === 'c') { const c = +a.slice(1); if (seat) log.push(who(seat) + ': ' + name(c)); if (seat === 0) got = []; const l = S.past.length > n || (was === 'play' && over()) ? S.past[S.past.length - 1] : null; if (l) { shown = l; log.push(gets(l)); sound(l.w === 0 ? [560, 740] : [330], l.w === 0 ? .14 : .08); } else sound([seat ? 390 : 450], .05); }
    if (over() && was === 'play') { const x = obj(store.get('seen', {})); if (!x[G.game]) { x[G.game] = 1; store.set('seen', x); } }
    if (S.phase === 'over' && was !== 'over') { if (!full) wins = obj(store.get('wins', wins)); const o = obj(wins[G.game]), num1 = (x) => (Number.isInteger(x) && x >= 0 ? x : 0); wins[G.game] = { n: num1(o.n) + (won() ? 1 : 0), p: num1(o.p) + 1 }; store.set('wins', wins); }
    save(); return true;
  }
  const won = () => S.best.includes(R.side(S.game, 0)), gets = (l) => { const p = S.game === 'hearts' ? l.c.reduce((a, c) => a + R.points(c), 0) : 0; return (l.w ? t('gets_n', { name: who(l.w) }) : t('gets_me')) + (p ? ' · ' + ltr('+' + p) : ''); };
  function start() { dress(); layout(); draw(); run(); }
  /* what is read out when the person has to do something */
  const todo = () => (over() ? ending() : S.phase === 'pass' ? t('pass_q', { name: who(S.give) }) : S.phase === 'bid' ? question() : [t('turn_me'), why(true)].filter(Boolean).join(' · '));
  function run() {
    clearTimeout(timer); if (peek || document.hidden) return; const now = PACE[cfg.speed], w = R.waiting(S);
    if (shown) { timer = setTimeout(sweep, now.stay); return; }
    if (over() || S.phase === 'pass') { say(todo()); return; }
    if (w[0] !== 0) { think(w[0], now.play * (S.phase === 'bid' ? .8 : 1)); return; }
    if (S.phase === 'play' && S.hands[0].length === 1) { timer = setTimeout(() => put(S.hands[0][0]), now.play); return; } /* the last card plays itself */
    say(todo());
  }
  /* a computer player: the long way of the strong one goes in small bites, so that the page stays awake */
  function think(seat, wait, then) {
    clearTimeout(timer); const id = ++job, b = B.start(R.view(S, seat), then ? 'hard' : cfg.level), t0 = performance.now();
    const go = () => { if (id !== job) return; let a = null; const s = performance.now(); while (!a && performance.now() - s < 14) a = b.step(); if (!a) { timer = setTimeout(go, 0); return; } timer = setTimeout(() => { if (id !== job) return; if (then) then(a); else { act(a); draw(); run(); } }, Math.max(0, wait - (performance.now() - t0))); }; go();
  }
  /* the full trick goes to its winner */
  function sweep() {
    if (!shown || slots.some((e) => e.classList.contains('go'))) return; clearTimeout(timer); const w = shown.w, end = () => { shown = null; draw(); run(); }; if (calm.matches) return end();
    const d = [[0, 1], [-1, 0], [0, -1], [1, 0]][w]; slots.forEach((e) => { e.style.setProperty('--gx', d[0] * 90 + 'px'); e.style.setProperty('--gy', d[1] * 80 + 'px'); e.classList.add('go'); }); timer = setTimeout(end, cfg.speed === 'fast' ? 130 : 240);
  }
  function put(c) { if (S.phase !== 'play' || S.turn !== 0) return; const i = order().indexOf(c), f = document.activeElement === cards[c]; if (!act('c' + c)) return tell(c); draw(); if (f && S.hands[0].length) { const l = order(); focusCard(l[Math.min(i, l.length - 1)]); } run(); }
  /* a card that may not be played: it shakes, and the reason stands there anyway; it is read out again */
  function tell(c) { const e = cards[c]; e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); say(why(true) || t('not_ok')); }
  function tap(c) {
    if (peek) { peek = false; draw(); if (!mine()) return run(); }
    if (S.phase === 'pass') { const i = picked.indexOf(c); if (i >= 0) picked.splice(i, 1); else if (picked.length < 3) picked.push(c); else return tell(c); hint = null; draw(); log = [name(c) + ' · ' + picked.length + '/3']; say(); return; }
    if (S.phase !== 'play' || S.turn !== 0) return; if (shown) { clearTimeout(timer); shown = null; draw(); } if (S.hands[0].includes(c)) put(c);
  }
  function bid(n) { if (S.phase !== 'bid' || S.turn !== 0) return; act('b' + n); draw(); run(); }
  function pass() {
    if (S.phase !== 'pass' || picked.length !== 3) return; const from = (4 - S.give) % 4; [1, 2, 3].forEach((s) => act(B.choose(R.view(S, s), cfg.level))); act('p0:' + picked.join()); picked = []; got = S.got[0].slice();
    const was = got; note = () => t('got_n', { name: who(from), c: was.map(face).join(' ') }); log.push(t('got_n', { name: who(from), c: got.map(name).join(', ') })); draw(); clearTimeout(timer); timer = setTimeout(() => { note = ''; draw(); run(); }, PACE[cfg.speed].stay * 1.5); if (document.activeElement === document.body) focusCard(order()[0]);
  }
  function next() { if (S.phase === 'over') return load(fresh(G.game)); if (S.phase !== 'end') return; act('n' + flags()); picked = []; got = []; draw(); run(); refocus(); }

  /* ---------- words ---------- */
  const question = () => t(S.game === 'spades' ? 'call_q0' : 'call_q');
  /* why some cards may not be played now. spoken: names instead of the signs */
  function why(spoken) {
    if (S.phase !== 'play' || S.turn !== 0 || !S.hands[0].length) return ''; const r = R.rule(S, S.hands[0]); if (!r.k) return ''; const s = (x) => (spoken ? t('suit' + x) : SIGN[x]), c = (x) => (spoken ? name(x) : face(x));
    switch (r.k) { case 'club2': return t('r_club2', { c: c(R.CLUB2) }); case 'nospade': case 'noheart': return t('r_lead', { s: s(r.s) }); case 'follow': return t('r_follow', { s: s(r.s) }); case 'beat': return t('r_beat', { s: s(r.s), c: c(r.c) }); case 'cut': return t('r_cut', { s: s(r.s), t: s(0) }); case 'over': return t('r_over', { s: s(r.s), t: s(0), c: c(r.c) }); default: return t('r_clean', { s: s(1), c: c(R.QUEEN) }); }
  }
  function message() {
    if (peek) return t('last') + ' · ' + gets(S.past[S.past.length - 1]); if (note) return note(); if (shown) return gets(shown); if (over()) return ''; if (S.phase === 'pass') return t('pass_q', { name: who(S.give) }) + ' (' + picked.length + '/3)';
    if (S.turn) return t('turn_n', { name: who(S.turn) }); return S.phase === 'bid' ? question() : [t('turn_me'), why()].filter(Boolean).join(' · ');
  }
  /* the signs of the suits in a letter where ♠ and ♣ look like cards, never like small coloured pictures */
  const signs = (s) => s.split(/((?:10|[2-9JQKA])?[♠♥♣♦]\uFE0E?)/).filter(Boolean).map((x) => (/[♠♥♣♦]/.test(x) ? el('span', { class: 'su', text: x.replace(TV, '') + TV, dir: 'ltr' }) : x));
  function write(e, s) { if (e.dataset.s === s) return; e.dataset.s = s; e.replaceChildren(...signs(s)); e.classList.remove('sm'); if (e.scrollHeight > $('me').clientHeight + 1 || $('me').offsetHeight > L.mh + 1) e.classList.add('sm'); }

  /* ---------- the table ---------- */
  const paint = (e, c) => { const s = R.suit(c); e.replaceChildren(el('span', { class: 'v', text: VAL[c % 13], 'aria-hidden': 'true' }), el('span', { class: 's', text: SIGN[s], 'aria-hidden': 'true' }), el('span', { class: 'mid', text: SIGN[s], 'aria-hidden': 'true' })); e.classList.toggle('red', s % 2 === 1); [2, 3].forEach((k) => e.classList.toggle('s' + k, k === s)); e.classList.toggle('ten', c % 13 === 8); };
  const cards = Array.from({ length: 52 }, (_, c) => { const e = el('button', { type: 'button', class: 'pc hc no-i18n', id: 'c' + c, tabindex: '-1' }); paint(e, c); e.dataset.c = c; return e; });
  const slots = [0, 1, 2, 3].map((s) => { const e = el('div', { class: 'pc tc no-i18n', role: 'img', hidden: true }); e.dataset.seat = s; spot.append(e); return e; });
  const plates = [0, 1, 2, 3].map((s) => { const e = el('div', { class: 'seat' }, el('span', { class: 'nm', 'aria-hidden': 'true' }), el('span', { class: 'pt', 'aria-hidden': 'true' }), el('span', { class: 'pr', 'aria-hidden': 'true' }), el('span', { class: 'sr' })); e.dataset.s = s; if (s) $('seats').append(e); else $('me').prepend(e); return e; });
  const brk = el('span', { class: 'br', 'aria-hidden': 'true' });
  /* my cards as people hold them: suit by suit, the high ones first */
  const order = () => S.hands[0].slice().sort((a, b) => R.suit(a) - R.suit(b) || b - a);
  function dress() { Object.keys(KINDS).forEach((k) => $('k-' + k).setAttribute('aria-pressed', String(k === G.game))); ask.dataset.k = ''; hand.dataset.k = ''; }

  /* sizes: 13 cards in two rows must stay big enough for a finger on a small phone, and the page must not scroll */
  let L = { w: 46, tw: 46, area: 120, mh: 54, two: true };
  function layout() {
    if (!S) return; const cb = $('cb'), y = scrollY; cb.classList.remove('side', 'flat'); spot.style.height = '0px'; spot.style.minHeight = '0px'; hand.style.height = '0px'; hand.dataset.k = ''; $('msg').dataset.s = ''; $('msg').textContent = ''; line(); plate();
    const W = box.clientWidth, H = Math.max(box.clientHeight, box.clientWidth >= 500 ? 205 : 225), flat = W >= 500 && H < 330, side = !flat && W >= 640; cb.classList.toggle('flat', flat); cb.classList.toggle('side', side);
    const cw = flat ? (W - 12) / 2 : W, g = cw < 420 ? 4 : 6, ph = side ? Math.max(48, plates[2].offsetHeight) : $('seats').offsetHeight, mh = $('me').offsetHeight, gap = 6, two = (cw - 12 * g) / 13 < 50, n = two ? 7 : 13, rows = two ? 2 : 1, free = flat ? H - mh - gap : H - ph - mh - gap * 3, least = flat ? 0 : H < 320 ? 84 : seen() ? 106 : 120;
    let w = Math.min((cw - g * (n - 1) - 2) / n, side ? 92 : 74), h = w * RATIO; const tall = () => rows * h + (rows - 1) * 6 + (two ? 0 : 4);
    if (tall() > free - least) { h = Math.max(34 * RATIO, (free - least - (rows - 1) * 6 - 4) / rows); w = two ? Math.min(w, h / 1.18) : h / RATIO; } /* little height: shorter cards, but wide ones for the finger */
    const area = Math.max(least || 90, flat ? H - ph - gap : free - tall()), tw = Math.max(34, Math.min(area / (area < 190 ? 1.64 : 2.05) / RATIO, cw * (side ? .13 : .25), 104)), th = tw * RATIO, used = Math.min(area, th * 2 + 8), top = (area - used) / 2, dx = tw * (side ? 1.7 : cw < 300 ? 1.25 : 1.4);
    L = { w, tw, area, mh, two, H: box.clientHeight }; cb.style.setProperty('--w', w.toFixed(2) + 'px'); cb.style.setProperty('--h', h.toFixed(2) + 'px'); cb.style.setProperty('--g', g + 'px'); cb.style.setProperty('--tw', tw.toFixed(2) + 'px'); cb.style.setProperty('--ph', ph + 'px'); cb.style.setProperty('--area', area.toFixed(1) + 'px'); spot.style.height = area.toFixed(1) + 'px'; hand.style.height = Math.ceil(tall()) + 'px';
    [[0, top + used - th, 0, 70], [-dx, (area - th) / 2, -70, 0], [0, top, 0, -70], [dx, (area - th) / 2, 70, 0]].forEach((p, s) => { const e = slots[s]; e.style.setProperty('--x', p[0].toFixed(1) + 'px'); e.style.setProperty('--y', p[1].toFixed(1) + 'px'); e.style.setProperty('--fx', p[2] + 'px'); e.style.setProperty('--fy', p[3] + 'px'); e.style.zIndex = s ? 1 : 2; }); if (scrollY !== y) scrollTo(0, y);
  }
  /* the line above the table: which round, my points */
  function line() { const r = S.round + 1; $('where').textContent = [S.game === 'call-break' ? t('round_of', { n: r, m: 5 }) : t('round_n', { n: r }), S.game === 'spades' ? t('to_500') : S.game === 'hearts' ? t('to_100') : ''].filter(Boolean).join(' · '); $('mine').textContent = t('my_pts', { n: pts(S.total[0]) }); }
  function plate() {
    const h = S.game === 'hearts', done = over() && !shown; plates.forEach((e, s) => {
      const b = S.bids[s], w = S.won[s], p = S.pts[s], [nm, pt, pr, sr] = e.children; nm.textContent = who(s); pt.textContent = h ? ltr('+' + p) : b === null ? (S.phase === 'bid' ? '…' : '') : w + '/' + b; pr.textContent = S.game === 'spades' && s === 2 ? t('partner') : ''; pr.hidden = !pr.textContent;
      sr.textContent = (h ? t('seat_h', { name: who(s), n: p }) : b === null ? who(s) : t('seat_n', { name: who(s), b, w })) + (pr.textContent ? ' · ' + pr.textContent : ''); e.classList.toggle('on', !done && !shown && !peek && S.turn === s && S.phase !== 'pass'); e.classList.toggle('met', !h && b !== null && (b ? w >= b : !w && S.past.length === 13)); e.classList.toggle('pal', S.game === 'spades' && s % 2 === 0);
    });
  }
  function draw() {
    if (!S) return; const cb = $('cb'), ended = over() && !shown; cb.classList.toggle('four', cfg.four); line(); plate(); if (Math.abs(box.clientHeight - L.H) > 1) layout(); /* the line above has become longer or shorter */
    /* the trick */
    const T = peek ? S.past[S.past.length - 1] : shown || { l: S.lead, c: S.trick, w: -1 }, lie = [null, null, null, null]; T.c.forEach((c, i) => { lie[(T.l + i * S.dir) % 4] = c; });
    slots.forEach((e, s) => { const c = ended ? null : lie[s], k = c === null ? '' : c + (peek ? 'p' : ''); e.classList.remove('go'); e.hidden = c === null; e.classList.toggle('win', c !== null && T.w === s); if (e.dataset.c === k) return; e.dataset.c = k; if (c === null) { e.classList.remove('in'); return; } paint(e, c); e.setAttribute('aria-label', who(s) + ': ' + name(c)); if (!peek) { e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); } });
    asking(); cardsNow(); $('me').style.visibility = hand.style.visibility = ended ? 'hidden' : ''; write($('msg'), message());
    $('btn-hint').disabled = !(canHint() || S.phase === 'pass') || peek; $('btn-last').disabled = !peek && (ended || !S.past.length || !!shown); $('btn-last').setAttribute('aria-pressed', String(peek)); finish(ended);
  }
  const seen = () => !!obj(store.get('seen', {}))[S.game];
  /* the numbers to call, or the button that gives three cards away */
  function asking() {
    const b = S.phase === 'bid' && S.turn === 0 && !peek, p = S.phase === 'pass'; ask.hidden = !b && !p; if (ask.hidden) return; const k = EDU.lang + (b ? S.game : 'pass'); if (ask.dataset.k !== k) {
      ask.dataset.k = k; if (b) { const l = R.legal(S, 0); ask.replaceChildren(el('div', { class: 'nums no-i18n', role: 'group', 'aria-label': question() }, l.map((n) => { const e = el('button', { type: 'button', class: 'num', text: String(n), onclick: () => bid(n) }); e.dataset.n = n; return e; }))); }
      else ask.replaceChildren(el('button', { type: 'button', class: 'btn btn-primary', id: 'btn-pass', text: t('pass_go'), onclick: pass }));
    }
    /* until the first round of a game is over, the table says what it is about */
    let tip = ask.querySelector('.tip'); if (seen()) { if (tip) tip.remove(); } else if (!tip) { tip = el('p', { class: 'tip' }, signs(t(p ? 'tip_h' : 'tip'))); ask.append(tip); if (ask.scrollHeight > ask.clientHeight + 1) tip.hidden = true; /* no room for it */ }
    if (p) $('btn-pass').disabled = picked.length !== 3; else ask.querySelectorAll('.num').forEach((e) => e.classList.toggle('hint', hint !== null && hint === +e.dataset.n));
  }
  function cardsNow() {
    const l = order(), k = l.join(), n = l.length, half = L.two && n > 7 ? Math.ceil(n / 2) : 0; if (hand.dataset.k !== k) { hand.dataset.k = k; const f = document.activeElement, list = l.map((c) => cards[c]); if (half) list.splice(half, 0, brk); hand.replaceChildren(...list); if (f && f.dataset && f.dataset.c !== undefined && l.includes(+f.dataset.c)) f.focus({ preventScroll: true }); }
    const my = S.phase === 'play' && S.turn === 0 && !shown && !peek, can = my ? R.legal(S, 0) : [], give = S.phase === 'pass', dim = my && can.length < n;
    l.forEach((c) => { const e = cards[c], off = !give && !can.includes(c); e.classList.toggle('no', dim && off); e.classList.toggle('off', off); if (off) e.setAttribute('aria-disabled', 'true'); else e.removeAttribute('aria-disabled'); e.classList.toggle('up', give && picked.includes(c)); if (give) e.setAttribute('aria-pressed', String(picked.includes(c))); else e.removeAttribute('aria-pressed'); e.classList.toggle('new', got.includes(c)); e.classList.toggle('hint', Array.isArray(hint) && hint.includes(c)); e.setAttribute('aria-label', name(c) + (dim && off ? ' · ' + t('not_ok') : '')); });
    rove();
  }
  function rove(c) { const l = order(), f = document.activeElement, now = c !== undefined ? c : f && f.dataset && f.dataset.c !== undefined && l.includes(+f.dataset.c) ? +f.dataset.c : undefined; let k = now; if (k === undefined) { const can = R.legal(S, 0); k = l.find((x) => can.includes(x)); if (k === undefined) k = l[0]; } l.forEach((x) => { cards[x].tabIndex = x === k ? 0 : -1; }); }
  const focusCard = (c) => { if (c === undefined) return; rove(c); cards[c].focus({ preventScroll: true }); };
  /* somebody who works with keys never loses the place: when the button they pressed is gone, the next thing to do gets it */
  function refocus() { if (document.activeElement && document.activeElement !== document.body && document.activeElement.offsetParent) return; const e = !$('end').hidden ? $('btn-next') : !ask.hidden && S.phase === 'bid' ? ask.querySelector('.num') : null; if (e) e.focus({ preventScroll: true }); else if (S.hands[0].length) focusCard(cards.findIndex((x) => x.tabIndex === 0 && x.isConnected) >= 0 ? cards.findIndex((x) => x.tabIndex === 0 && x.isConnected) : order()[0]); }

  /* ---------- after a round ---------- */
  const th = (s, o) => el('th', Object.assign({ text: s, scope: 'col' }, o)), td = (s) => el('td', { text: s });
  function ending() { const r = S.rounds[S.rounds.length - 1], l = []; if (S.phase === 'over') l.push(result()); else l.push(t('round_over', { n: S.rounds.length })); if (r.m >= 0) l.push(r.m ? t('moon_n', { name: who(r.m) }) : t('moon_me')); r.a.forEach((a, x) => l.push(sideName(x) + ': ' + pts(a, true) + ', ' + t('total') + ' ' + pts(S.total[x]))); return l.join(' · '); }
  const result = () => { const l = S.best.map(sideName).join(', '); return S.best.length > 1 ? t('shared', { name: l }) : won() ? t('win_h') : t('winner', { name: l }); };
  function finish(on) {
    const box2 = $('end'); if (!on) { box2.hidden = true; box2.dataset.k = ''; return; } const k = EDU.lang + G.m.length + S.phase; if (box2.dataset.k === k && !box2.hidden) return; box2.dataset.k = k; const r = S.rounds[S.rounds.length - 1], h = S.game === 'hearts', sp = S.game === 'spades', end = S.phase === 'over', top = Math[h ? 'min' : 'max'](...S.total);
    $('end-h').textContent = end ? result() : t('round_over', { n: S.rounds.length }); const two = (a, x) => (sp ? a[x] + '\u00a0+\u00a0' + a[x + 2] : a[x]);
    $('end-t').replaceChildren(el('table', { class: 'pts res' }, el('thead', {}, el('tr', {}, el('td'), h ? null : th(t('c_call')), h ? null : th(t('c_won')), th(t('c_now')), th(t('total')))), el('tbody', {}, r.a.map((a, x) => el('tr', { class: S.total[x] === top ? 'lead' : '' }, th(sideName(x), { scope: 'row' }), h ? null : td(two(r.b, x)), h ? null : td(two(r.w, x)), td(pts(a, true)), td(pts(S.total[x])))))));
    const w = obj(wins[G.game]), say2 = [r.m > 0 ? t('moon_n', { name: who(r.m) }) : r.m === 0 ? t('moon_me') : '']; r.f.forEach((f, x) => { if (f) say2.push(t('fine_n', { name: sideName(x), n: f })); }); if (end && w.n) say2.push(t('wins_n', { n: w.n })); $('end-p').textContent = say2.filter(Boolean).join(' · ');
    $('btn-next').textContent = t(end ? 'new_h' : 'next_round'); box2.hidden = false; box2.scrollTop = 0; if (end && won()) sound([523, 659, 784, 1047], .3); else sound([440, 520], .14); $('btn-next').focus({ preventScroll: true });
  }
  function scores() {
    const l = S.rounds, sp = S.game === 'spades', h = S.game === 'hearts', X = S.total.map((_, x) => x), body = el('div', { class: 'cb-new' }); if (!l.length) body.append(el('p', { text: t('no_rounds') }));
    else body.append(el('div', { class: 'scroll-x', tabindex: '0', role: 'region', 'aria-label': t('scores') }, el('table', { class: 'pts' }, el('thead', {}, el('tr', {}, th(t('round')), X.map((x) => th(sideName(x))))), el('tbody', {}, l.map((r, i) => el('tr', {}, th(String(i + 1), { scope: 'row' }), X.map((x) => el('td', {}, pts(r.a[x], true), h ? null : el('small', { text: sp ? r.w[x] + '/' + r.b[x] + ' + ' + r.w[x + 2] + '/' + r.b[x + 2] : r.w[x] + '/' + r.b[x] })))))), el('tfoot', {}, el('tr', { class: 'sum' }, th(t('total'), { scope: 'row' }), X.map((x) => td(pts(S.total[x]))))))));
    if (sp) X.forEach((x) => body.append(el('p', { class: 'small', text: sideName(x) + ': ' + t('c_extra') + ' ' + S.bags[x] + '/10' }))); EDU.modal(body, { title: t('scores') });
  }

  /* ---------- buttons ---------- */
  function help() {
    if (S.phase === 'pass') { hint = B.give(S.hands[0]); picked = hint.slice(); draw(); log = [hint.map(name).join(', ')]; say(); return; }
    if (!canHint() || peek) return; if (note) { note = ''; draw(); } const n = G.m.length; think(0, 0, (a) => { if (G.m.length !== n) return; hint = a[0] === 'b' ? +a.slice(1) : [+a.slice(1)]; draw(); log = [t('hint') + ': ' + (a[0] === 'b' ? a.slice(1) : name(hint[0]))]; say(); if (document.activeElement === document.body && a[0] === 'c') focusCard(hint[0]); });
  }
  function back() { if (peek) { peek = false; draw(); run(); return; } if (over() && !shown || !S.past.length || shown) return; clearTimeout(timer); job++; peek = true; draw(); const l = S.past[S.past.length - 1]; log = [t('last') + ': ' + l.c.map((c, i) => who((l.l + i * S.dir) % 4) + ' ' + name(c)).join(', ') + ' · ' + gets(l)]; say(); timer = setTimeout(() => { if (peek) back(); }, 5000); }
  function anew() {
    const body = el('div', { class: 'cb-new' }); if (!over() && G.m.length) body.append(el('p', { text: t('new_note') })); let close = null;
    body.append(el('p', { id: 'cb-lq', text: t('level_q') }), el('div', { class: 'cb-lv', role: 'group', 'aria-labelledby': 'cb-lq' }, LEVELS.map((v) => { const b = el('button', { type: 'button', class: 'btn' + (v === cfg.level ? ' btn-primary' : ''), text: t('lvl_' + v), onclick: () => { cfg.level = v; keep(); close(); load(fresh(G.game)); refocus(); } }); b.dataset.v = v; return b; }))); close = EDU.modal(body, { title: t('new_h') });
  }
  $('btn-hint').onclick = help; $('btn-last').onclick = back; $('btn-scores').onclick = scores; $('btn-new').onclick = anew; $('btn-next').onclick = next;
  hand.addEventListener('click', (e) => { const b = e.target.closest('.hc'); if (b) tap(+b.dataset.c); });
  /* a touch on the table: no need to wait any longer */
  $('mat').addEventListener('click', (e) => { if (e.target.closest('button') || !shown || peek) return; sweep(); });
  Object.keys(KINDS).forEach((k) => { $('k-' + k).onclick = () => { if (k !== G.game) { part.leave(k); open(k); } }; });
  /* keys: arrows go from card to card, Enter plays, H = hint, L = last trick */
  $('cb').addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat && !/^Arrow/.test(e.key)) return; const k = e.key.toLowerCase(), f = document.activeElement; if (k === 'h') { help(); return; } if (k === 'l') { back(); return; }
    if (!/^arrow/.test(k)) return; const step = { arrowleft: -1, arrowright: 1 }[k] || 0, nums = f && f.classList.contains('num') ? [...ask.querySelectorAll('.num')] : null;
    if (nums) { const i = nums.indexOf(f) + (step || (k === 'arrowup' ? -7 : 7)); if (nums[i]) { e.preventDefault(); nums[i].focus(); } return; }
    if (!f || !f.classList.contains('hc')) return; e.preventDefault(); const l = order(), half = L.two && l.length > 7 ? Math.ceil(l.length / 2) : l.length, i = l.indexOf(+f.dataset.c) + (step || (k === 'arrowup' ? -half : half)); if (l[i] !== undefined) focusCard(l[i]);
  });

  /* ---------- settings ---------- */
  const keep = () => { store.set('set', cfg); options(); };
  function options() { [['o-level', 'level'], ['o-speed', 'speed']].forEach(([id, k]) => $(id).querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === cfg[k])))); ['four', 'snd', 'beat', 'spade'].forEach((k) => { $('o-' + k).checked = cfg[k]; }); }
  [['o-level', 'level'], ['o-speed', 'speed']].forEach(([id, k]) => { $(id).onclick = (e) => { const b = e.target.closest('button'); if (b) { cfg[k] = b.dataset.v; keep(); } }; });
  ['four', 'snd'].forEach((k) => { $('o-' + k).onchange = () => { cfg[k] = $('o-' + k).checked; keep(); draw(); }; });
  /* another rule: from the next round, or at once while no card of this round has been played */
  ['beat', 'spade'].forEach((k) => { $('o-' + k).onchange = () => { cfg[k] = $('o-' + k).checked; keep(); if (S.game === 'call-break' && R.fresh(S) && !shown) { halt(); act('o' + flags()); draw(); run(); } }; });

  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(timer); job++; } else { peek = false; note = ''; catchUp(); draw(); run(); } }); addEventListener('pageshow', (e) => { if (e.persisted) catchUp(); });
  let sizeT = 0, size = ''; const resized = () => { clearTimeout(sizeT); sizeT = setTimeout(() => { const k = innerWidth + 'x' + innerHeight + ' ' + $('mat').clientWidth; if (k === size) return; size = k; layout(); draw(); }, 60); }; addEventListener('resize', resized); if (window.ResizeObserver) new ResizeObserver(resized).observe($('cb'));
  const words = () => { if (!S) return; [hand, spot].forEach((e, i) => e.setAttribute('aria-label', t(i ? 'table_l' : 'hand_l'))); $('kinds').setAttribute('aria-label', t('kinds')); slots.forEach((e) => { e.dataset.c = '-'; }); $('end').dataset.k = ''; dress(); layout(); draw(); log = []; clearTimeout(sayT); $('say').textContent = ''; if (!shown && !peek && (over() || mine())) say(todo()); };
  /* the letters of the language arrive a moment later and may be higher */
  EDU.onLang(() => { words(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layout(); draw(); }); });

  if (EDU.abroad) $('kinds').append($('k-call-break')); options(); hand.setAttribute('aria-label', t('hand_l')); spot.setAttribute('aria-label', t('table_l')); $('kinds').setAttribute('aria-label', t('kinds'));
  const part = EDU.part({ 'call-break': 'call-break', spades: 'spades', hearts: 'hearts' }, (k) => { if (!G || G.game !== k) open(k); }); if (!G) { const l = store.get('last', ''); open(Object.keys(KINDS).includes(l) ? l : EDU.abroad ? 'spades' : 'call-break'); } if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layout(); draw(); });
  window.__appTest = { S: () => S, G: () => G, cfg, load, act, draw, run, halt, L: () => L, order, tap, bid, sweep, shown: () => shown, fresh };
})();
