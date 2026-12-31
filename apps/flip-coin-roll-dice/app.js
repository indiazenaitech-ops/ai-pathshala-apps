/* Flip a Coin & Roll Dice (apps/flip-coin-roll-dice): one tap, one big answer. Coin, dice, number, yes or no, who goes first.
   The address may name the part: #coin #dice #number #yes #who, and #d20 (or d4 ... d100) for one kind of die. The chance itself: engine.js. */
(function () {
  'use strict';
  const C = window.CHANCE, store = EDU.store('flip-coin-roll-dice'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), $$ = (q) => Array.from(document.querySelectorAll(q));
  /* no music here: people flip a coin in the middle of a talk, a lesson or a meeting */
  EDU.init({ slug: 'flip-coin-roll-dice', title: 'app_title', waKey: 'shell_wa_tool', music: false });
  const PARTS = ['coin', 'dice', 'number', 'yes', 'who'], SIDES = [4, 6, 8, 10, 12, 20, 100], KEEP = 20, SHOWN = 12;
  const RANGE = { coins: [1, 10], dice: [1, 6], mod: [-50, 50], nums: [1, 100] };

  /* ---------------- what is remembered on this device ---------------- */
  const o = (() => { const x = store.get('s', null); return x && typeof x === 'object' ? x : {}; })(), str = (v, n, d) => (typeof v === 'string' ? v.slice(0, n) : d), whole = (v, r, d) => (Number.isInteger(v) && v >= r[0] && v <= r[1] ? v : d);
  const S = {
    part: PARTS.includes(o.part) ? o.part : 'coin', coins: whole(o.coins, RANGE.coins, 1), words: Array.isArray(o.words) ? [str(o.words[0], 24, ''), str(o.words[1], 24, '')] : ['', ''],
    dice: whole(o.dice, RANGE.dice, 1), sides: SIDES.includes(o.sides) ? o.sides : 6, mod: whole(o.mod, RANGE.mod, 0),
    from: str(o.from, 24, '1'), to: str(o.to, 24, '100'), nums: whole(o.nums, RANGE.nums, 1), once: o.once !== false, sorted: o.sorted === true,
    names: str(o.names, 4000, null), sound: o.sound === true, shake: o.shake === true, hist: (Array.isArray(o.hist) ? o.hist : []).filter(good).slice(0, KEEP)
  };
  /* an old or half saved result must never break the page */
  function good(r) {
    if (!r || typeof r !== 'object' || !Number.isFinite(r.t) || Math.abs(r.t) > 8e15) return false; const v = r.v, list = Array.isArray(v) && v.length > 0;
    if (r.p === 'coin') return list && v.length <= 10 && v.every((x) => x === 0 || x === 1) && (!r.w || (Array.isArray(r.w) && r.w.length === 2 && r.w.every((x) => typeof x === 'string')));
    if (r.p === 'dice') return list && v.length <= 6 && SIDES.includes(r.s) && v.every((x) => Number.isInteger(x) && x >= 1 && x <= r.s) && Number.isInteger(r.m);
    if (r.p === 'number') return list && v.length <= 100 && v.every(Number.isSafeInteger); if (r.p === 'yes') return v === 0 || v === 1;
    return r.p === 'who' && list && v.length <= SHOWN && v.every((x) => typeof x === 'string') && Number.isInteger(r.n);
  }
  const save = () => store.set('s', S), last = {}, hold = [];        /* last[part] = the result that is on the screen; hold[i] = this die is kept */
  let busy = null, quiet = 0, cleared = null, big = false;

  /* ---------------- words and numbers ---------------- */
  const num = (n) => EDU.fmt(n, Math.abs(n) < 10000 ? { useGrouping: false } : {}).replace('-', '\u2212'), iso = (s) => '\u2068' + s + '\u2069', side = (r, i) => (r && r.w ? r.w[i] : S.words[i].trim() ? S.words[i].trim() : '') || t(i ? 'tails' : 'heads');
  const total = (r) => r.v.reduce((a, b) => a + b, r.m), sum = (r) => r.v.join(' + ') + (r.m ? (r.m < 0 ? ' \u2212 ' : ' + ') + Math.abs(r.m) : ''), plainDie = (r) => r.v.length === 1 && !r.m, count = (r, i) => r.v.filter((x) => x === i).length;
  const DOT = '\u00a0\u00b7 ';        /* a line may end after the dot, never begin with it */
  /* the result in one line: the same for the list and for screen readers */
  function line(r) {
    if (r.p === 'coin') return r.v.length === 1 ? side(r, r.v[0]) : iso(side(r, 0)) + ' ' + count(r, 0) + DOT + iso(side(r, 1)) + ' ' + count(r, 1);
    if (r.p === 'dice') return plainDie(r) ? String(r.v[0]) : sum(r) + ' = ' + num(total(r));
    if (r.p === 'number') return r.v.map(num).join(DOT); if (r.p === 'yes') return t(r.v ? 'yes' : 'no');
    return r.v.map((x, i) => i + 1 + '.\u00a0' + iso(x)).join(DOT) + (r.n > r.v.length ? ' \u2026' : '');
  }
  const digits = (r) => r.p === 'dice' || r.p === 'number', sample = () => [1, 2, 3, 4].map((n) => t('player', { n })).join('\n'), nameList = () => C.names(S.names === null ? sample() : S.names);
  function clock(ms) { const d = new Date(ms), n = new Date(), same = d.toDateString() === n.toDateString(), f = Object.assign({ hour: 'numeric', minute: '2-digit', numberingSystem: 'latn' }, same ? {} : { day: 'numeric', month: 'short' }); try { return new Intl.DateTimeFormat(EDU.langInfo(EDU.lang).tag, f).format(d); } catch (e) { return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); } }

  /* ---------------- drawings ---------------- */
  const svg = (inside, cls) => `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"${cls ? ` class="${cls}"` : ''}>${inside}</svg>`, dig = (s, y, size) => `<text class="dig" x="50" y="${y}" font-size="${size}">${s}</text>`;
  const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };        /* places on a 3 x 3 field */
  const SOLID = {
    4: ['50,5 97,90 3,90', '', 78, 40], 8: ['50,2 95,60 50,98 5,60', 'M5 60 95 60', 50, 34], 10: ['50,2 97,44 97,58 50,98 3,58 3,44', 'M50 2 78 60 50 74 22 60ZM78 60 97 51M22 60 3 51M50 74V98', 58, 32],
    12: ['50,2 79,11 97,36 97,64 79,89 50,98 21,89 3,64 3,36 21,11', 'M50 20 79 41 68 75H32L21 41ZM50 20V2M79 41 97 36M68 75 79 89M32 75 21 89M21 41 3 36', 63, 34], 20: ['50,2 93,26 93,74 50,98 7,74 7,26', 'M50 20 79 69H21ZM50 20V2M50 20 93 26M50 20 7 26M79 69 93 26M79 69 93 74M21 69 7 26M21 69 7 74M79 69 50 98M21 69 50 98', 62, 27]
  };
  function die(sides, n) {
    if (sides === 6) return svg('<rect class="body" x="4" y="4" width="92" height="92" rx="20"/>' + (PIPS[n] ? PIPS[n].map((p) => `<circle class="pip" cx="${27 + (p % 3) * 23}" cy="${27 + Math.floor(p / 3) * 23}" r="9"/>`).join('') : dig(n, 69, 54)));
    if (sides === 100) return svg('<circle class="body" cx="50" cy="50" r="47"/><circle class="fold" cx="50" cy="50" r="39"/>' + dig(n, 63, String(n).length > 2 ? 32 : 38)); const p = SOLID[sides]; return svg(`<polygon class="body" points="${p[0]}"/>` + (p[1] ? `<path class="fold" d="${p[1]}"/>` : '') + dig(n, p[2], p[3]));
  }
  const disc = (m, inside) => svg('<circle class="disc" cx="50" cy="50" r="48"/>' + inside, 'm' + m), rim = '<circle class="ring" cx="50" cy="50" r="41" stroke-width="2.500"/>';
  const FACE = [        /* a head, a flower, yes, no, not known yet */
    disc(0, rim + '<circle class="mark" cx="50" cy="38" r="13.500"/><path class="mark" d="M25 73a25 20 0 0 1 50 0Z"/>'), disc(1, rim + [0, 60, 120, 180, 240, 300].map((a) => `<ellipse class="mark" cx="50" cy="31" rx="8.500" ry="12.500" transform="rotate(${a} 50 50)"/>`).join('') + '<circle class="disc" cx="50" cy="50" r="7"/>'),
    disc(2, '<path class="ring" d="M27 52 43 68 74 34" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>'), disc(3, '<path class="ring" d="M33 33 67 67M67 33 33 67" stroke-width="12" stroke-linecap="round"/>'), disc(4, dig('?', 72, 62))];
  const LOCK = '<span class="lock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>';
  const CORNER = { on: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', off: 'M6 6l12 12M18 6 6 18' };
  function icon(p) { const b = document.querySelector(`[data-p="${p}"] svg`).cloneNode(true); return b; }

  /* ---------------- the stage ---------------- */
  const stage = $('stage'), pic = $('pic'), ans = $('ans'), play = $('play'), still = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coinBox = (a, b, at) => el('div', { class: 'coin', html: FACE[a] + FACE[b], style: { '--at': at ? '180deg' : '0deg' } });
  function dieBox(sides, n, i, hand) {
    if (!hand) return el('div', { class: 'die', html: die(sides, n) });
    const b = el('button', { type: 'button', class: 'die' + (hold[i] ? ' kept' : ''), 'aria-pressed': String(!!hold[i]), 'aria-label': t('die_n', { i: i + 1, n }), html: die(sides, n) + LOCK });
    b.onclick = () => { if (busy) return; hold[i] = !hold[i]; b.setAttribute('aria-pressed', String(hold[i])); b.classList.toggle('kept', hold[i]); under(); }; return b;
  }
  const word = (x, cls) => el('span', { class: cls || '', dir: 'auto', text: x });
  /* everything the stage shows: r = a result, or nothing yet */
  function draw(r) {
    const p = S.part, idle = !r; stage.classList.toggle('idle', idle); stage.classList.toggle('tap', p === 'coin' || p === 'yes'); stage.classList.remove('pop'); ans.className = ''; $('calc').textContent = $('label').textContent = ''; pic.replaceChildren(); ans.replaceChildren(); $('order').replaceChildren(); ans.removeAttribute('dir'); pic.setAttribute('aria-hidden', String(!(p === 'dice' && r && r.v.length > 1)));
    if (p === 'coin') {
      const v = r ? r.v : Array(S.coins).fill(0); pic.append(...v.map((x) => coinBox(0, 1, x)));
      if (idle) ans.append(word(t('or_q', { a: iso(side(null, 0)), b: iso(side(null, 1)) }))); else if (v.length === 1) ans.append(word(side(r, v[0]), S.words[v[0]] ? 'no-i18n' : ''));
      else { ans.className = 'both'; [0, 1].forEach((i) => ans.append(el('span', {}, el('b', { class: 'num', text: String(count(r, i)) }), el('i', { class: r.w && r.w[i] ? 'no-i18n' : '', dir: 'auto', text: side(r, i) })))); }
    } else if (p === 'dice') {
      const v = r ? r.v : Array(S.dice).fill('?'); pic.append(...v.map((x, i) => dieBox(r ? r.s : S.sides, x, i, r && v.length > 1))); ans.className = 'num'; ans.dir = 'ltr';
      ans.append(word(r ? num(total(r)) : num(S.dice + S.mod) + ' \u2013 ' + num(S.dice * S.sides + S.mod))); if (r && !plainDie(r)) { $('calc').textContent = sum(r); $('calc').dir = 'ltr'; }
    } else if (p === 'number') {
      ans.className = 'num' + (r && r.v.length > 1 ? ' many' : ''); ans.dir = 'ltr'; if (r) { const s = r.v.map(num); ans.append(...s.map((x) => word(x))); ans.style.setProperty('--n', Math.max(...s.map((x) => x.replace(/\D/g, '').length * 0.62 + x.replace(/\d/g, '').length * 0.34)).toFixed(2) + 'em'); } else { const a = C.read(S.from), b = C.read(S.to); pic.append(el('div', { class: 'q', text: '?' })); if (!a.bad && !b.bad) ans.append(word(num(Math.min(a.v, b.v)) + ' \u2013 ' + num(Math.max(a.v, b.v)))); }
    } else if (p === 'yes') {
      pic.append(r ? coinBox(2, 3, r.v ? 0 : 1) : coinBox(4, 4, 0)); ans.append(word(t(r ? (r.v ? 'yes' : 'no') : 'p_yes')));
    } else {
      const v = r ? r.all || r.v : nameList(); if (r) { $('label').textContent = t('first'); ans.append(word(v[0], 'no-i18n')); } else pic.append(el('div', { class: 'q', text: '?' }));
      $('order').append(...v.slice(r ? 1 : 0).map((x, i) => el('li', {}, r ? el('b', { class: 'num', text: String(i + 2) }) : null, el('span', { class: S.names === null ? '' : 'no-i18n', dir: 'auto', text: x }))));
    }
    lay();
  }
  /* sizes (a wide and low field, a phone held sideways, has the picture beside the answer): the picture takes the upper half, the answer grows until it fills the rest. One line first; more lines when that would be small; breaking inside a word only when nothing else is left. wing: the long strokes of Urdu letters reach out of their box */
  function grow(H, top, how) { ans.style.whiteSpace = how ? 'normal' : 'nowrap'; ans.style.overflowWrap = how === 2 ? 'anywhere' : 'normal'; const W = ans.clientWidth, wing = !ans.dir && /[\u0600-\u06ff]/.test(ans.textContent) ? 0.6 : 0, ok = (s) => { ans.style.fontSize = s + 'px'; return (how ? ans.scrollWidth <= W : ans.firstChild.offsetWidth <= W - 28 - wing * s) && ans.offsetHeight <= H; }; let a = 16, b = Math.max(17, Math.floor(Math.min(H, top))); if (!ok(a)) return 0; while (b - a > 1) { const m = (a + b) >> 1; if (ok(m)) a = m; else b = m; } ok(a); return a; }
  function fit(H, top) { if (/many|both/.test(ans.className)) return grow(H, top, 1); const one = grow(H, top, 0); if (one >= 34 || (one && ans.dir)) return one; const more = grow(H, Math.min(top, 60), 1); if (more >= 20 && more > one) return more; return grow(H, 26, 2) || (ans.style.fontSize = '20px', 0); }
  const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  /* strip = the line of the two corner buttons stays free: only when something would lie under them */
  function lay(strip) {
    strip = strip === true; stage.classList.remove('long'); stage.classList.toggle('strip', strip); const n = pic.children.length, idle = stage.classList.contains('idle'), q = !!pic.querySelector('.q'), low = stage.clientWidth > 2.4 * (stage.clientHeight - (strip ? 32 : 0)), row = low && n > 0 && !q; stage.classList.toggle('low', low); stage.classList.toggle('row', row);
    const W = row ? (stage.clientWidth - 58) * (n === 1 ? 0.4 : 0.5) : stage.clientWidth - 28, H = stage.clientHeight - (row ? 14 : strip ? 56 : 24); if (W < 40 || H < 40) return;
    const extra = [$('calc'), $('label'), $('order')].reduce((s, e) => s + (e.childNodes.length ? e.offsetHeight + 8 : 0), 0); let used = 0;
    if (n) {
      const P = row ? H : Math.max(60, H - extra) * (q ? 0.5 : n === 1 ? (idle ? 0.62 : 0.54) : n > 4 ? 0.64 : 0.58), g = n > 4 ? 8 : 12; let d = 0, cols = 1; for (let c = 1; c <= n; c++) { const rows = Math.ceil(n / c), s = Math.min((W - g * (c - 1)) / c, (P - g * (rows - 1)) / rows); if (s > d + 0.5) { d = s; cols = c; } }
      d = Math.max(30, Math.floor(d)); pic.style.setProperty('--d', d + 'px'); pic.style.setProperty('--w', cols * d + (cols - 1) * g + 1 + 'px'); pic.style.setProperty('--g', g + 'px'); used = row ? 0 : pic.offsetHeight + 8;
    }
    const room = H - used - extra, fits = !ans.childNodes.length || fit(Math.max(room, S.part === 'who' && !idle ? Math.min(72, H * 0.4) : 24), idle ? (big ? 90 : 40) : S.part === 'who' ? Math.max(60, H * 0.4) : big ? 700 : 240); stage.classList.toggle('long', !fits || used + extra + ans.offsetHeight > H + 2);
    if (strip || row) return; const own = [$('full'), $('copy')].filter((b) => !b.hidden && b.offsetWidth).map((b) => { const x = b.getBoundingClientRect(); return { left: x.left + 8, right: x.right - 8, top: x.top, bottom: x.bottom - 8 }; });
    if ([...pic.children, ...(/many|both/.test(ans.className) ? ans.children : ans.childNodes.length ? [ans.firstChild] : []), ...$('order').children].some((e) => { const x = e.getBoundingClientRect(); return own.some((b) => meets(x, b)); })) lay(true);
  }

  /* ---------------- below the button ---------------- */
  function under() {
    const p = S.part, r = last[p], kept = hold.some(Boolean), all = p === 'dice' && r && S.dice > 0 && r.v.length === S.dice && r.v.every((x, i) => hold[i]);
    $('hint').hidden = !(p === 'dice' && S.dice > 1 && r && !kept); $('free').hidden = !(p === 'dice' && kept); $('copy').hidden = !((p === 'number' || p === 'who') && r); $('under').hidden = !(p === 'dice' && S.dice > 1); $('go').disabled = !!all;
    /* with one die the stage is as much taller as this line needs: plus and minus stay under the finger that taps them */
    stage.classList.toggle('single', p === 'dice' && S.dice === 1);
  }
  function message(key, vars, soft) { const m = $('msg'); m.hidden = !key; m.className = 'callout' + (soft ? '' : ' warning'); m.textContent = key ? t(key, vars) : ''; message.now = key ? [key, vars, soft] : null; }

  /* ---------------- one throw ---------------- */
  function make() {
    const p = S.part, now = Date.now(); message();
    if (p === 'coin') { const w = S.words.map((x) => x.trim()); return { p, t: now, v: Array.from({ length: S.coins }, () => C.rnd(2)), w: w[0] || w[1] ? w : 0 }; }
    if (p === 'dice') { const old = last.dice; return { p, t: now, s: S.sides, v: C.dice(S.dice, S.sides, old && old.v, hold), m: S.mod }; }
    if (p === 'yes') return { p, t: now, v: C.rnd(2) };
    if (p === 'number') {
      const r = C.numbers({ from: S.from, to: S.to, count: S.nums, once: S.once, sorted: S.sorted }); if (r.bad) { message(r.bad === 'big' ? 'm_big' : 'm_whole'); $(C.read(S.from).bad ? 'from' : 'to').focus(); return null; }
      if (r.swapped) { S.from = String(r.from); S.to = String(r.to); $('from').value = S.from; $('to').value = S.to; message('m_swap', null, true); } if (r.only) message('m_only', { n: num(r.only), a: num(r.from), b: num(r.to) }, true); return { p, t: now, v: r.list };
    }
    const all = C.mix(nameList()); if (all.length < 2) { message('m_names'); $('names').focus(); return null; } return { p, t: now, v: all.slice(0, SHOWN), n: all.length, all };
  }
  function go() {
    if (busy || Date.now() < quiet || $('go').disabled) return false; const r = make(); if (!r) return false;
    const ms = still() ? 0 : { coin: 850, dice: 650, number: 550, yes: 850, who: 750 }[r.p]; busy = { r, timer: 0, tick: 0 }; $('say').textContent = ''; last[r.p] = r;
    if (!ms) { sfx('land'); finish(); return true; }
    draw(r); stage.classList.add('hush', 'go'); sfx(r.p === 'coin' || r.p === 'yes' ? 'ring' : 'rattle');
    if (r.p === 'coin' || r.p === 'yes') $$('#pic .coin').forEach((c, i) => { const back = c.style.getPropertyValue('--at') === '180deg'; c.style.setProperty('--to', (r.p === 'yes' || i % 2 ? 1080 : 1440) + (back ? 180 : 0) + 'deg'); c.style.setProperty('--ms', ms - 60 - (i % 4) * 45 + 'ms'); c.style.setProperty('--wait', (i % 4) * 40 + 'ms'); });
    /* while they roll, dice and numbers show passing values; the answer itself is settled already */
    else if (r.p === 'dice') { const f = $$('#pic .die'); busy.tick = setInterval(() => f.forEach((d, i) => { if (!hold[i]) d.querySelector('svg').outerHTML = die(r.s, 1 + Math.floor(Math.random() * r.s)); }), 85); }
    else if (r.p === 'number') { stage.classList.remove('hush'); const a = Number(S.from), b = Number(S.to), f = Array.from(ans.children), turn = () => f.forEach((x) => { x.textContent = num(a + Math.floor(Math.random() * (b - a + 1))); }); ans.style.color = 'var(--muted)'; turn(); busy.tick = setInterval(turn, 70); }
    else { stage.classList.remove('hush'); $('order').style.opacity = $('label').style.opacity = '0'; const f = ans.firstChild; ans.style.color = 'var(--muted)'; let i = 0; const turn = () => { f.textContent = r.all[i++ % r.all.length]; }; turn(); busy.tick = setInterval(turn, 80); }
    busy.timer = setTimeout(() => { sfx('land'); finish(); }, ms); return true;
  }
  /* without the movement nobody would see that the same answer has come again: the field is empty for a moment */
  let empty = 0;
  function blink() { clearTimeout(empty); stage.classList.add('blank'); empty = setTimeout(() => stage.classList.remove('blank'), 140); }
  function finish() {
    const b = busy; if (!b) return; clearTimeout(b.timer); clearInterval(b.tick); busy = null; quiet = Date.now() + 300; stage.classList.remove('hush', 'go'); ans.style.color = $('order').style.opacity = $('label').style.opacity = '';
    const keep = Object.assign({}, b.r); delete keep.all; S.hist.unshift(keep); S.hist.length = Math.min(S.hist.length, KEEP); cleared = null; save();
    under(); if (S.part === b.r.p) { draw(b.r); if (!still()) stage.classList.add('pop'); else blink(); } list(); setTimeout(() => { if (!busy) $('say').textContent = line(b.r); }, 60);
  }

  /* ---------------- the list ---------------- */
  function when(ms) { const s = clock(ms); return el('time', { datetime: new Date(ms).toISOString(), dir: /[\u0600-\u06ff]/.test(s) ? 'rtl' : 'ltr', text: s }); }
  function mini(r) { return r.p === 'dice' && r.s !== 6 ? el('span', { html: die(r.s, r.s) }) : icon(r.p); }
  function list() {
    $('list').replaceChildren(...S.hist.map((r) => el('li', {}, mini(r), el('span', {}, el('span', { class: 'sr', text: t({ coin: 'p_coin', dice: 'p_dice', number: 'p_num', yes: 'p_yes', who: 'p_who' }[r.p]) + ': ' }), el('b', { class: r.p === 'who' || r.w ? 'no-i18n' : '', dir: digits(r) ? 'ltr' : Array.isArray(r.v) && r.v.length > 1 ? document.documentElement.dir : 'auto', text: line(r) })), when(r.t))));
    $('none').hidden = !!S.hist.length; $('clear').hidden = !S.hist.length; $('undo').hidden = !cleared;
  }
  $('clear').onclick = () => { cleared = S.hist; S.hist = []; save(); list(); $('undo').focus({ preventScroll: true }); };
  $('undo').onclick = () => { if (cleared) S.hist = cleared.concat(S.hist).slice(0, KEEP); cleared = null; save(); list(); $('clear').focus({ preventScroll: true }); };

  /* ---------------- the parts and their settings ---------------- */
  function show(p, say) {
    if (busy) finish(); S.part = p; $$('.way').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === p))); $$('[data-for]').forEach((d) => { d.hidden = d.dataset.for !== p; }); $('set').hidden = p === 'yes';
    const g = $('go'), k = { coin: 'go_coin', dice: 'go_dice', number: 'go_num', yes: 'go_yes', who: 'go_who' }[p]; g.setAttribute('data-i18n', k); g.textContent = t(k); message(); under(); draw(last[p]); save();
    if (say) { try { history.replaceState(null, '', '#' + p); } catch (e) { /* a page inside another page may not */ } }
  }
  $$('.way').forEach((b) => { b.onclick = () => show(b.dataset.p, true); });
  function fresh(p) { if (busy) finish(); last[p] = null; if (p === 'dice') hold.length = 0; message(); under(); if (S.part === p) draw(null); save(); }
  function steps() {
    $$('.step').forEach((box) => { const k = box.dataset.n, [lo, hi] = RANGE[k], out = box.querySelector('output'); out.textContent = k === 'mod' && S.mod > 0 ? '+' + S.mod : num(S[k]); const b = box.querySelectorAll('button'); b[0].disabled = S[k] <= lo; b[1].disabled = S[k] >= hi; });
    $('more-nums').hidden = S.nums < 2;
  }
  $$('.step').forEach((box) => {
    const k = box.dataset.n, part = { coins: 'coin', dice: 'dice', mod: 'dice', nums: 'number' }[k];
    const move = (d) => { const [lo, hi] = RANGE[k], v = EDU.clamp(S[k] + d, lo, hi); if (v === S[k]) return; S[k] = v; fresh(part); steps(); };
    box.append(el('button', { type: 'button', 'data-i18n-aria-label': 'minus1', 'aria-label': t('minus1'), text: '\u2212', onclick: () => move(-1) }), el('output', { 'aria-live': 'polite', dir: 'ltr' }), el('button', { type: 'button', 'data-i18n-aria-label': 'plus1', 'aria-label': t('plus1'), text: '+', onclick: () => move(1) }));
    /* a finger that stays on plus or minus counts on: nobody taps forty times */
    box.querySelectorAll('button').forEach((b, i) => { let w = 0, on = 0; const end = () => { clearTimeout(w); clearInterval(on); }; b.addEventListener('pointerdown', () => { end(); w = setTimeout(() => { on = setInterval(() => { if (b.disabled) end(); else move(i ? 1 : -1); }, 90); }, 450); }); ['pointerup', 'pointerleave', 'pointercancel', 'contextmenu'].forEach((x) => b.addEventListener(x, end)); });
  });
  function kinds() { $('sides').replaceChildren(...SIDES.map((n) => el('button', { type: 'button', class: 'kind rest', 'data-s': n, 'aria-pressed': String(n === S.sides), 'aria-label': t('sides_n', { n }), html: die(n, n === 6 ? 6 : n), onclick: () => { if (n === S.sides) return; S.sides = n; fresh('dice'); $$('.kind').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.s) === n))); } }))); }
  [0, 1].forEach((i) => { $('w' + i).value = S.words[i]; $('w' + i).oninput = () => { S.words[i] = $('w' + i).value.slice(0, 24); fresh('coin'); }; });
  ['from', 'to'].forEach((k) => { $(k).value = S[k]; $(k).oninput = () => { S[k] = $(k).value.slice(0, 24); fresh('number'); }; });
  ['once', 'sorted'].forEach((k) => { $(k).checked = S[k]; $(k).onchange = () => { S[k] = $(k).checked; fresh('number'); }; });
  $('names').oninput = () => { S.names = $('names').value; fresh('who'); };
  /* the example goes with the first letter somebody types */
  $('names').onfocus = () => { if (S.names === null) setTimeout(() => { if (S.names === null && document.activeElement === $('names')) $('names').select(); }, 0); };
  ['w0', 'w1', 'from', 'to'].forEach((k) => $(k).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $(k).blur(); go(); } }));
  $('free').onclick = () => { hold.length = 0; $$('#pic .die').forEach((d) => { d.classList.remove('kept'); if (d.tagName === 'BUTTON') d.setAttribute('aria-pressed', 'false'); }); under(); $('go').focus({ preventScroll: true }); };
  $('copy').onclick = () => { const r = last[S.part]; if (r) EDU.copy(r.p === 'number' ? r.v.join(', ') : (r.all || r.v).map((x, i) => i + 1 + '. ' + x).join('\n')); };

  /* ---------------- tap, keys ---------------- */
  $('go').onclick = go;
  stage.onclick = (e) => { if (!stage.classList.contains('tap') || e.target.closest('button') || String(window.getSelection && getSelection())) return; go(); };
  /* after a click with the mouse the button lets go of the keyboard, so that Space throws and does not press it again */
  let mouse = false; $('app').addEventListener('pointerdown', (e) => { mouse = e.pointerType === 'mouse'; }, true);
  $('app').addEventListener('click', (e) => { const b = mouse && e.detail && e.target.closest && e.target.closest('.way, .step button, .kind, .die, #go, #full, input[type="checkbox"]'); if (b) b.blur(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && big && !document.fullscreenElement) { leave(); return; }
    if ((e.code !== 'Space' && e.key !== ' ') || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented || play.closest('[inert]')) return; if (document.querySelector('.edu-modal, dialog[open]') || (e.target.closest && e.target.closest('button, a, input, textarea, select, summary, [contenteditable], .edu-sheet'))) return;
    e.preventDefault(); go();
  });

  /* ---------------- the answer alone on the whole screen ---------------- */
  let real = false, wake = null;
  function awake() { try { if (big && document.visibilityState === 'visible' && !wake && navigator.wakeLock) { wake = 'soon'; navigator.wakeLock.request('screen').then((w) => { wake = w; w.addEventListener('release', () => { if (wake === w) wake = null; }); if (!big) w.release(); }, () => { wake = null; }); } else if (!big && wake && wake.release) wake.release(); } catch (e) { wake = null; } }
  function corner() { const b = $('full'), n = t(big ? 'close' : 'fullscreen'); b.setAttribute('aria-label', n); b.title = n; b.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${CORNER[big ? 'off' : 'on']}"/></svg>`; }
  function size(on) { big = on; play.classList.toggle('presenting', on); [$('ways'), document.querySelector('.side'), document.querySelector('.edu-top')].forEach((e) => { if (e) e.inert = on; }); corner(); lay(); awake(); }
  function enter() { size(true); if (play.requestFullscreen || play.webkitRequestFullscreen) EDU.fullscreen(play); }
  function leave() { const d = document; size(false); if ((d.fullscreenElement || d.webkitFullscreenElement) === play) EDU.fullscreen(play); real = false; }
  $('full').onclick = () => { if (big) leave(); else enter(); };
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((n) => document.addEventListener(n, () => { const on = (document.fullscreenElement || document.webkitFullscreenElement) === play; if (on) real = true; else if (real) { real = false; if (big) size(false); } setTimeout(() => lay(), 60); }));
  document.addEventListener('visibilitychange', awake);

  /* ---------------- sound: off until somebody wants it ---------------- */
  let ac = null;
  function tone(f, at, len, vol, type) { const x = ac.currentTime + at, q = ac.createOscillator(), g = ac.createGain(); q.type = type || 'sine'; q.frequency.value = f; g.gain.setValueAtTime(0.0001, x); g.gain.exponentialRampToValueAtTime(vol, x + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, x + len); q.connect(g); g.connect(ac.destination); q.start(x); q.stop(x + len + 0.03); }
  function sfx(k) {
    if (!S.sound) return; try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
      if (k === 'ring') { tone(2093, 0, 0.7, 0.09); tone(3136, 0, 0.45, 0.05); } else if (k === 'rattle') for (let i = 0; i < 7; i++) tone(170 + Math.random() * 260, i * 0.075, 0.045, 0.1, 'triangle'); else { tone(330, 0, 0.1, 0.16, 'triangle'); tone(495, 0.05, 0.16, 0.1, 'triangle'); }
    } catch (e) { /* no sound on this device: the answer is what counts */ }
  }
  $('sound').checked = S.sound; $('sound').onchange = () => { S.sound = $('sound').checked; save(); sfx('land'); };

  /* ---------------- shaking the phone: only after it was switched on ---------------- */
  const M = window.DeviceMotionEvent, asks = () => typeof M.requestPermission === 'function', hand = window.matchMedia && matchMedia('(pointer: coarse)').matches; let heard = false, peaks = [], rest = 0, wait = 0;
  function moved(e) {
    const a = e.acceleration, g = e.accelerationIncludingGravity; let f = null; if (a && a.x !== null && a.x !== undefined) f = Math.hypot(a.x, a.y, a.z); else if (g && g.x !== null && g.x !== undefined) f = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81); if (f === null) return; heard = true;
    const now = Date.now(); if (f < 13 || now < rest) return; peaks = peaks.filter((x) => now - x < 900); if (!peaks.length || now - peaks[peaks.length - 1] > 90) peaks.push(now);
    if (peaks.length < 3) return; peaks = []; rest = now + 1300; if (document.hidden) return; if (EDU.pane && EDU.pane.now !== 'tool') EDU.pane.show('tool'); go();
  }
  function shaking(on, why) { clearTimeout(wait); window.removeEventListener('devicemotion', moved); S.shake = on; $('shake').checked = on; $('shake-no').hidden = !why; save(); if (!on) return; heard = false; peaks = []; window.addEventListener('devicemotion', moved); wait = setTimeout(() => { if (!heard && !document.hidden) shaking(false, true); }, 3000); }
  $('shake').onclick = () => { if (!$('shake').checked) return shaking(false); if (!asks()) return shaking(true); let p; try { p = Promise.resolve(M.requestPermission()); } catch (e) { p = Promise.reject(e); } p.then((x) => shaking(x === 'granted', x !== 'granted'), () => shaking(false, true)); };
  if (M && hand) { $('shake-row').hidden = false; if (S.shake && !asks()) shaking(true); else if (S.shake) { S.shake = false; /* chosen on an earlier visit: a phone that still remembers its yes says so at once, without asking again */ try { Promise.resolve(M.requestPermission()).then((x) => { if (x === 'granted') shaking(true); }, () => {}); } catch (e) { /* it wants to be asked with a tap */ } } } else S.shake = false;

  /* ---------------- start ---------------- */
  function address() { const h = location.hash.slice(1).toLowerCase(), d = /^d(\d+)$/.exec(h); if (d && SIDES.includes(Number(d[1]))) { if (S.sides !== Number(d[1])) { S.sides = Number(d[1]); last.dice = null; hold.length = 0; } return 'dice'; } return PARTS.includes(h) ? h : ''; }
  function words() {
    if (S.names === null) $('names').value = sample(); $$('.links a').forEach((a, i) => { a.href = EDU.pageHref('apps/' + ['probability-lab', 'name-picker'][i] + '/'); }); kinds(); steps(); corner(); if (message.now) message(...message.now);
    if (busy) finish(); under(); draw(last[S.part]); list();
  }
  if (S.names !== null) $('names').value = S.names; show(address() || S.part); EDU.onLang(words); words();
  window.addEventListener('hashchange', () => { const p = address(); if (p) { show(p); kinds(); } });
  let wide = 0; window.addEventListener('resize', () => lay()); if (window.ResizeObserver) new ResizeObserver(() => { if (stage.clientWidth !== wide) { wide = stage.clientWidth; lay(); } }).observe(stage); if (document.fonts) { document.fonts.ready.then(() => lay()); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => lay()); }
  window.__appTest = { s: () => S, last: () => last[S.part], line, ready: () => !busy && Date.now() >= quiet, go, big: () => big };
})();
