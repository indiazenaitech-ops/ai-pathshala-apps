/* Same Wave (apps/same-wave). The page of the person who leads runs the game; with "everyone's own phone" each person's page works out its
   own secret number from the link or the code (engine.js). There is no server: names, scales and the game stay in EDU.store('same-wave') and in
   the part of the link after the #. The shared screen never holds a secret number before it is shown. */
(function () {
  'use strict';
  const E = window.WAVE, C = window.APP_CONTENT, store = EDU.store('same-wave'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), F = EDU.fmt;
  EDU.init({ slug: 'same-wave', title: 'app_title', waKey: 'wa_game' });
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d), of = (v, list, d) => (list.includes(v) ? v : d), str = (v, n) => (typeof v === 'string' ? v : '').slice(0, n);
  const PACK = ['🍛', '☀️', '💼', '🎬', '🚆', '🎒', '🤪'], PH = ['join', 'look', 'talk', 'sort', 'show', 'end'], WORD = 60;
  const plus = (p) => (p ? '+' : '') + F(p);
  const btn = (id, key, cls, act, vars) => el('button', { type: 'button', class: 'btn ' + (cls || ''), id, text: t(key, vars), onclick: act });
  const user = (s, tag, cls) => el(tag || 'span', { class: 'no-i18n ' + (cls || ''), dir: 'auto', text: s });
  /* a person: the typed name is user text, "Person 3" is ours */
  const who = (g, i) => (g.names[i] ? user(g.names[i], 'bdi') : document.createTextNode(t('person', { n: F(i + 1) }))), plain = (g, i) => g.names[i] || t('person', { n: F(i + 1) });
  /* a sentence with a person in it */
  const line = (tag, key, node, props) => { const p = el(tag, props || {}); t(key).split('{name}').forEach((x, i) => { if (i) p.append(node.cloneNode(true)); p.append(x); }); return p; };

  /* ---------- what was chosen on the first screen ---------- */
  const p0 = obj(store.get('p', null)), START = () => ({ mode: 'g', n: 6, way: 'pass', teams: false, rg: 2, rl: 2, packs: E.ALL, names: '', own: '' });
  const P = { mode: of(p0.mode, ['g', 'l'], 'g'), n: int(p0.n, E.MIN, E.MAX, 6), way: of(p0.way, ['pass', 'own'], 'pass'), teams: p0.teams === true, rg: int(p0.rg, 0, 3, 2), rl: int(p0.rl, 0, 3, 2), packs: int(p0.packs, 0, E.ALL, E.ALL), names: str(p0.names, 2000), own: str(p0.own, 1500) };
  const keepP = () => store.set('p', P);

  /* ---------- the game on this page ---------- */
  function loadS() {
    const s = obj(store.get('s', null)), g = E.decode(s.a); if (!g) return null; const n = g.n, l = g.mode === 'l', words = (x) => Array.from({ length: n }, (_, i) => str((Array.isArray(x) ? x : [])[i], WORD)), seats = (x) => (Array.isArray(x) ? x.filter((i, k) => int(i, 0, n - 1, -1) >= 0 && x.indexOf(i) === k) : []);
    const log = (Array.isArray(s.log) ? s.log : []).slice(0, E.MAXROUND).map(obj).filter((x) => int(x.r, 1, E.MAXROUND, 0) && (l ? seats(x.line).length > 1 : int(x.guess, 1, 10, 0))).map((x) => ({ r: x.r, k: int(x.k, 0, 999, 0), j: int(x.j, 0, 99, 0), w: str(x.w, WORD), guess: x.guess, line: seats(x.line), words: words(x.words) }));
    const S = { g, a: s.a, way: of(s.way, ['pass', 'own'], 'pass'), r: int(s.r, 1, E.MAXROUND, 1), end: int(s.end, 1, E.MAXROUND, E.rounds(g)), ph: of(s.ph, PH, 'look'), j: int(s.j, 0, 99, 0), k: int(s.k, 0, 999, 0), at: int(s.at, 0, n - 1, 0), w: str(s.w, WORD), guess: int(s.guess, 1, 10, 0), words: words(s.words), line: seats(s.line), up: int(s.up, 0, n, 0), log };
    if ((l && S.ph === 'talk') || (!l && S.ph === 'sort') || (S.ph === 'show' && !log.some((x) => x.r === S.r)) || (S.ph === 'join' && S.way === 'pass')) S.ph = 'look'; if (S.ph === 'end' && !log.length) S.ph = 'look'; return S;
  }
  let S = loadS(), G = null, opened = false; const keep = () => (S ? store.set('s', Object.assign({}, S, { g: undefined })) : store.remove('s'));
  const clean = () => { Object.assign(S, { j: 0, k: 0, at: 0, w: '', guess: 0, words: Array(S.g.n).fill(''), line: [], up: 0 }); opened = false; };
  const go = (ph) => { S.ph = ph; opened = false; keep(); show(true); };
  const link = () => EDU.shareUrl() + (S.g.names.length || S.g.own.length ? '#g=' + EDU.pack(S.a) : '#c=' + E.code(S.g).replace(/-/g, '')) + (S.r > 1 ? '.' + S.r : '');

  /* ---------- scales and steps ---------- */
  const ends = (g, r, k) => { const [p, i] = E.scale(g, r, k); return p === E.PACKS ? { a: g.own[i][0], b: g.own[i][1], own: true } : { a: (C[EDU.lang] || C.en)[p][i][0], b: (C[EDU.lang] || C.en)[p][i][1] }; };
  function endBox(e, max) { const s = (x) => (e.own ? user(x) : el('span', { text: x })); return el('div', { class: 'ends' }, el('div', {}, el('b', { text: F(1) }), s(e.a)), el('div', {}, el('b', { text: F(max || 10) }), s(e.b))); }
  /* ten steps, low to high. pick = they can be tapped; num = the secret number lights up, guess = where the team was */
  function scale(e, o) {
    o = o || {}; const row = el('div', { class: 'steps', role: o.pick ? 'group' : 'img', 'aria-label': t('scale_a', e) + (o.num ? ' · ' + t('sec_was', { n: F(o.num) }) + (o.guess ? ' · ' + t('you_said', { n: F(o.guess) }) : '') : '') });
    for (let i = 1; i <= 10; i++) {
      const mark = o.num && (i === o.num || i === o.guess) ? (i === o.num ? '📡' : '🤔') : '', c = 'step' + (o.num ? (i <= o.num ? ' on' : '') + (i === o.num ? ' sel' : '') : o.sel ? (i < o.sel ? ' on' : i === o.sel ? ' on sel' : '') : ''), kids = [mark ? el('small', { text: mark }) : null, F(i)];
      row.append(o.pick ? el('button', { type: 'button', class: c, id: 'n' + i, 'aria-pressed': String(o.sel === i), 'aria-label': t('num_n', { n: F(i) }), style: { '--k': i }, onclick: () => o.pick(i) }, F(i)) : el('span', { class: c, 'aria-hidden': 'true', style: { '--k': i } }, ...kids));
    }
    row.querySelectorAll('.step').forEach((x, i) => x.style.setProperty('--k', i + 1)); return el('div', { class: 'scale' + (o.anim ? ' reveal' : '') }, endBox(e, o.max), o.bare ? null : row);
  }

  /* ---------- a secret number: on the page only while it is held (or for 5 seconds) ---------- */
  function secret(num, max, seen) {
    const box = el('button', { type: 'button', class: 'hold', id: 'card', 'aria-live': 'polite' }); let open = false, timeout = 0;
    const close = () => { clearTimeout(timeout); open = false; box.classList.remove('open'); box.replaceChildren(el('span', { class: 'face', 'aria-hidden': 'true', text: '🤫' }), el('span', { class: 'cover', text: t('hold_n') })); };
    const reveal = () => { if (open) return; open = true; box.classList.add('open'); const n = num(); box.replaceChildren(el('span', { class: 'kick', text: t('your_num') }), el('span', { class: 'w', text: F(n) }), el('span', { class: 'bar100', 'aria-hidden': 'true' }, el('i', { style: { width: (100 * n) / max + '%' } })), el('span', { class: 'ends2', 'aria-hidden': 'true' }, el('span', { text: F(1) }), el('span', { text: F(max) }))); if (seen) seen(); };
    box.addEventListener('pointerdown', (e) => { if (e.button) return; try { box.setPointerCapture(e.pointerId); } catch (x) { } clearTimeout(timeout); reveal(); }); ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((n) => box.addEventListener(n, close)); box.addEventListener('contextmenu', (e) => e.preventDefault());
    box.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); reveal(); } }); box.addEventListener('keyup', close); secret.close = close;
    const five = btn('five', 'show5', 'btn-sm btn-ghost', () => { reveal(); clearTimeout(timeout); timeout = setTimeout(close, 5000); }); close(); return el('div', { class: 'secretbox' }, box, five);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && secret.close) secret.close(); });

  /* ---------- the shared screen ---------- */
  const giver = () => E.giver(S.g, S.r, S.j), now = () => ends(S.g, S.r, S.k), teamOf = (i) => t('team_n', { n: F((i % 2) + 1) });
  const written = (id, val, set, label) => { const b = el('input', { type: 'text', id, class: 'no-i18n', maxlength: String(WORD), autocomplete: 'off', dir: 'auto', 'aria-label': label || t('named_ph'), placeholder: t('named_ph') }); b.value = val; b.oninput = () => { set(b.value.slice(0, WORD)); keep(); }; return b; };
  const got = (x) => { if (S.g.mode === 'l') { const nums = E.line(S.g, x.r), l = x.line.map((i) => nums[i]); return [E.pairs(l), l.length - 1]; } return [E.points(E.secret(S.g, x.r, E.giver(S.g, x.r, x.j)), x.guess), 5]; };
  const total = (side) => S.log.filter((x) => side === undefined || (x.r - 1) % 2 === side).map(got).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]);
  const other = () => btn('other', 'other', 'btn-sm btn-ghost', () => { S.k++; keep(); show(); if (S.way === 'own') EDU.toast(t('other_p')); });
  function join() {
    const g = S.g, own = g.own.length > 0;
    return [el('h2', { tabindex: '-1', text: t('join_h') }), own ? null : el('div', { class: 'codebig no-i18n', id: 'code', text: E.code(g) }), el('p', { class: 'muted small no-i18n', dir: 'ltr', text: EDU.shareUrl().replace(/^\w+:\/+/, '') }),
      el('div', { class: 'acts' }, btn('copy', 'copy_link', 'btn-primary', () => EDU.copy(link())), el('a', { class: 'btn btn-wa', id: 'wa', target: '_blank', rel: 'noopener', href: EDU.waLink(t('wa_msg') + '\n' + link()), text: 'WhatsApp' })),
      el('p', { class: 'got', text: t('seat_h') }), el('ul', { class: 'seats' }, ...Array.from({ length: g.n }, (_, i) => el('li', { class: g.teams && i % 2 ? 'b' : '' }, g.names[i] ? F(i + 1) + ' · ' : '', who(g, i)))), g.teams ? el('p', { class: 'small', text: t('t_note') }) : null, el('p', { class: 'muted small', text: t('host_too') }), btn('in', 'all_in', 'btn-primary btn-lg', () => go('look'))];
  }
  const swap = () => { const seats = S.g.teams ? Math.ceil((S.g.n - ((S.r - 1) % 2)) / 2) : S.g.n; return seats > 1 ? btn('swap', 'skip', 'btn-sm btn-ghost', () => { S.j = (S.j + 1) % seats; opened = false; keep(); show(true); }) : null; };
  function look() {
    const g = S.g, l = g.mode === 'l';
    if (S.way === 'own') {
      if (l) return [scale(now(), { bare: true, max: 100 }), el('h2', { tabindex: '-1', text: t('line_look') }), el('p', { text: t('give_p') }), btn('ready', 'line_ready', 'btn-primary btn-lg', () => go('sort')), other()];
      const i = giver(); return [g.teams ? el('p', { class: 'kick', text: teamOf(i) }) : null, line('h2', 'gives', who(g, i), { tabindex: '-1' }), scale(now(), { bare: true }), line('p', 'own_look', who(g, i)), btn('ready', 'ready', 'btn-primary btn-lg', () => go('talk')), el('div', { class: 'acts' }, swap(), other())];
    }
    const i = l ? S.at : giver(), next = () => { if (!l) return go('talk'); S.at++; opened = false; if (S.at >= g.n) return go('sort'); keep(); show(true); };
    if (!opened) return [el('p', { class: 'kick' }, l ? el('span', { dir: 'ltr', text: F(S.at + 1) + ' / ' + F(g.n) }) : g.teams ? teamOf(i) : ''), el('span', { class: 'face', 'aria-hidden': 'true', text: '📱' }), line('h2', 'pass_to', who(g, i), { tabindex: '-1' }), el('p', { text: t('pass_p') }), el('button', { type: 'button', class: 'btn btn-primary btn-lg', id: 'iam', onclick: () => { opened = true; show(true); } }, line('span', 'i_am', who(g, i))),
      l ? btn('pass', 'pass', 'btn-ghost', next) : swap()];
    const num = l ? E.line(g, S.r)[i] : null, on = btn('seen', l && S.at < g.n - 1 ? 'pass_on' : 'seen', 'btn-primary btn-lg', next); on.disabled = true;
    return [scale(now(), { bare: true, max: l ? 100 : 10 }), secret(() => (l ? num : E.secret(g, S.r, i)), l ? 100 : 10, () => { on.disabled = false; }), el('p', { text: t('give_p') }), l ? written('word', S.words[i], (v) => { S.words[i] = v; }) : null, on, !l || !S.at ? other() : null];
  }
  function talk() {
    const g = S.g, i = giver(), pick = (n) => { S.guess = n; keep(); show(); const b = $('n' + n); if (b) b.focus({ preventScroll: true }); }, less = btn('less', 'lower', '', () => { pick(Math.max(1, S.guess - 1)); $('less').focus({ preventScroll: true }); }), more = btn('more1', 'higher', '', () => { pick(Math.min(10, S.guess + 1)); $('more1').focus({ preventScroll: true }); }), lock = btn('lock', 'lock', 'btn-primary btn-lg', () => { S.log = S.log.filter((x) => x.r !== S.r).concat({ r: S.r, k: S.k, j: S.j, w: S.w.trim(), guess: S.guess }); go('show'); });
    less.textContent = '−'; more.textContent = '+'; less.setAttribute('aria-label', t('lower')); more.setAttribute('aria-label', t('higher')); less.disabled = !S.guess || S.guess === 1; more.disabled = !S.guess || S.guess === 10; lock.disabled = !S.guess;
    return [line('h2', 'talk_h', who(g, i), { tabindex: '-1' }), written('word', S.w, (v) => { S.w = v; }), scale(now(), { pick, sel: S.guess }), el('div', { class: 'chosen' }, less, el('output', { id: 'chosen', 'aria-live': 'polite', text: S.guess ? t('num_n', { n: F(S.guess) }) : t('tap_num') }), more), el('p', { text: t('talk_p') }), el('div', { class: 'acts' }, btn('back', 'previous', '', () => go('look')), lock)];
  }
  /* put the people in order: a tap adds a person at the end, the arrows or the place number move them */
  function sort() {
    const g = S.g, n = S.line.length, rest = Array.from({ length: g.n }, (_, i) => i).filter((i) => !S.line.includes(i)), e = now(), cap = (x, k) => el('li', { class: 'cap', 'aria-hidden': 'true' }, el('span', {}, F(k) + ' · ', e.own ? user(x) : x));
    const move = (i, to, focus) => { S.line = S.line.filter((x) => x !== i); if (to >= 0) S.line.splice(to, 0, i); keep(); show(); const b = $(focus); if (b && !b.disabled) b.focus({ preventScroll: true }); };
    const row = (i, k) => {
      const place = el('select', { id: 'at' + i, 'aria-label': t('place_l', { name: plain(g, i) }) }, ...S.line.map((_, x) => el('option', { value: String(x), text: F(x + 1) })), el('option', { value: '-1', text: '✕ ' + t('take') })), up = btn('u' + i, 'up', '', () => move(i, k - 1, 'u' + i)), down = btn('d' + i, 'down', '', () => move(i, k + 1, 'd' + i));
      place.value = String(k); place.onchange = () => move(i, Number(place.value), 'at' + i); up.textContent = '▲'; down.textContent = '▼'; up.setAttribute('aria-label', t('up', { name: plain(g, i) })); down.setAttribute('aria-label', t('down', { name: plain(g, i) })); up.disabled = !k; down.disabled = k === n - 1;
      return el('li', {}, place, el('b', {}, who(g, i)), up, down, written('w' + i, S.words[i], (v) => { S.words[i] = v; }, plain(g, i) + ': ' + t('named_ph')));
    };
    const turn = btn('turn', 'turn', 'btn-primary btn-lg', () => { S.up = 0; S.log = S.log.filter((x) => x.r !== S.r).concat({ r: S.r, k: S.k, j: 0, line: S.line.slice(), words: S.words.slice() }); go('show'); }); turn.disabled = n < 2;
    return [el('h2', { tabindex: '-1', text: t('sort_h') }), el('p', { class: 'small', text: t('sort_p') }), rest.length ? el('p', { class: 'kick small', text: t('pool_h') }) : null, rest.length ? el('div', { class: 'pool', id: 'pool' }, ...rest.map((i) => el('button', { type: 'button', class: 'opt', id: 'p' + i, onclick: () => { S.line.push(i); keep(); show(); const p = $('pool'); (p ? p.firstChild : $('turn')).focus({ preventScroll: true }); } }, '+ ', who(g, i), S.words[i] ? user(' · ' + S.words[i]) : null))) : null,
      el('ol', { class: 'row1', id: 'row' }, cap(e.a, 1), ...S.line.map(row), cap(e.b, 100)), rest.length && n > 1 ? el('p', { class: 'muted small', id: 'left', text: t('left_out', { n: F(rest.length) }) }) : null, el('div', { class: 'acts' }, btn('back', 'previous', '', () => { S.at = 0; go('look'); }), turn)];
  }
  const ask = () => el('div', { class: 'ask', id: 'ask' }, el('span', { class: 'kick', text: '💬 ' + t('talk_q') }), el('span', { class: 'got', text: t('q' + (((S.g.seed % 8) + S.r) % 8 + 1)) }));
  const onward = () => (S.r >= S.end ? btn('fin', 'to_end', 'btn-primary btn-lg', () => go('end')) : btn('next', 'next_round', 'btn-primary btn-lg', () => { S.r++; clean(); go('look'); }));
  function reveal() {
    const x = S.log.find((q) => q.r === S.r), g = S.g, e = ends(g, S.r, x.k);
    if (g.mode === 'g') { const i = E.giver(g, S.r, x.j), num = E.secret(g, S.r, i), p = E.points(num, x.guess); return [el('h2', { tabindex: '-1', id: 'verdict', text: t('r' + p) }), scale(e, { num, guess: x.guess, anim: reveal.fresh !== S.r }), x.w ? user('“' + x.w + '”', 'p', 'got') : null, el('p', { id: 'sec' }, '📡 ' + t('sec_was', { n: F(num) }) + ' · 🤔 ' + t('you_said', { n: F(x.guess) })), el('p', { class: 'got', id: 'got', text: t('pts_n', { n: plus(p) }) }), line('p', 'why', who(g, i)), ask(), onward()]; }
    const nums = E.line(g, S.r), l = x.line, all = S.up >= l.length, [p, m] = got(x);
    const list = el('ol', { class: 'row1 turned', id: 'row' }, ...l.map((i, k) => { const open = k < S.up, ok = open && (!k || nums[i] > nums[l[k - 1]]); return el('li', { class: open ? (ok ? 'good' : 'off') + (k === S.up - 1 && !all ? ' new' : '') : '' }, el('span', { class: 'num', text: open ? F(nums[i]) : '?' }), el('b', {}, who(g, i), x.words[i] ? user(x.words[i], 'span', 'wd') : null), el('span', { text: open && k ? (ok ? '✓' : '↕') : '' })); }));
    return [el('h2', { tabindex: '-1', id: 'verdict', 'aria-live': 'polite', text: all ? t(p === m ? 'line_full' : 'line_res', { n: F(p), m: F(m) }) : t('sort_h') }), scale(e, { bare: true, max: 100 }), all ? null : el('div', { class: 'acts' }, btn('one', 'turn_next', 'btn-primary btn-lg', () => { S.up++; keep(); show(); if ($('one')) $('one').focus({ preventScroll: true }); else show(true); }), btn('all', 'turn_all', '', () => { S.up = l.length; keep(); show(true); })), list, all ? el('p', { class: 'got', id: 'got', text: t('pts_n', { n: plus(p) }) }) : null, all ? ask() : null, all ? onward() : null];
  }
  function finish() {
    const g = S.g, l = g.mode === 'l', [n, m] = total(), q = m ? n / m : 0, band = q >= (l ? 0.8 : 0.6) ? 'b3' : q >= (l ? 0.55 : 0.35) ? 'b2' : 'b1', sums = g.teams ? [0, 1].map((s) => t('team_n', { n: F(s + 1) }) + ': ' + F(total(s)[0])) : [];
    const items = S.log.slice().sort((a, b) => a.r - b.r).map((x) => { const e = ends(g, x.r, x.k), [p, mx] = got(x), num = l ? 0 : E.secret(g, x.r, E.giver(g, x.r, x.j)); return { x, e, p, mx, note: l ? t('line_res', { n: F(p), m: F(mx) }) : t('log_g', { n: F(num), m: F(x.guess) }) }; });
    const text = () => [t('app_title'), t(band), t('end_p', { n: F(n), m: F(m) })].concat(sums, items.map((o) => F(o.x.r) + '. ' + o.e.a + ' ↔ ' + o.e.b + (o.x.w ? ' · “' + o.x.w + '”' : '') + ' · ' + o.note), EDU.shareUrl()).join('\n');
    const again = () => { S.g.seed = newSeed(); S.a = E.encode(S.g); S.r = 1; S.end = E.rounds(S.g); S.log = []; clean(); go(S.way === 'own' ? 'join' : 'look'); }, last = Math.max(...S.log.map((x) => x.r)), more = () => { S.r = last + 1; S.end = Math.min(E.MAXROUND, S.r + (g.teams && S.r % 2 ? 1 : 0)); clean(); go('look'); };
    return [el('span', { class: 'face', 'aria-hidden': 'true', text: '📡' }), el('h2', { tabindex: '-1', id: 'verdict', text: t(band) }), el('p', { class: 'sum', id: 'sum', text: t('end_p', { n: F(n), m: F(m) }) }), sums.length ? el('ul', { class: 'seats', id: 'teams' }, ...sums.map((s, i) => el('li', { class: i ? 'b' : '', text: s }))) : null,
      el('div', { class: 'ask', id: 'ask' }, el('span', { class: 'kick', text: '💬 ' + t('qh') }), el('ol', {}, ...['e1', 'e2', 'e3'].map((k) => el('li', { text: t(k) })))), el('div', { class: 'acts' }, btn('again', 'again', 'btn-primary btn-lg', again), last < E.MAXROUND ? btn('more', 'one_more', '', more) : null, btn('copyr', 'copy_res', '', () => EDU.copy(text()))),
      el('h3', { text: t('log_h') }), el('ul', { class: 'log', id: 'log' }, ...items.map((o) => el('li', {}, el('div', {}, o.e.own ? user(o.e.a + ' ↔ ' + o.e.b) : o.e.a + ' ↔ ' + o.e.b, o.x.w ? user('“' + o.x.w + '”', 'small') : null, el('small', { text: o.note })), el('strong', { text: plus(o.p) }))))];
  }
  function sure(title, text, act) { const b = el('button', { class: 'btn btn-primary', type: 'button', id: 'm-yes', text: title }), done = EDU.modal([el('p', { text }), b], { title }); b.onclick = () => { done(); act(); }; b.focus(); }
  /* somebody comes later or lost the page: the link and the code once more */
  function invite() { EDU.modal([el('p', { text: t('join_h') }), S.g.own.length ? null : el('p', { class: 'codebig no-i18n', id: 'code2', style: { textAlign: 'center' }, text: E.code(S.g) }), btn('copy2', 'copy_link', 'btn-primary', () => EDU.copy(link()))].filter(Boolean), { title: t('w_own') }); }
  const leave = () => { S = null; keep(); show(); scrollTo(0, 0); };
  function host() {
    const ph = S.ph, last = S.log.find((x) => x.r === S.r), hide = ph === 'show' && S.g.mode === 'l' && last && S.up < last.line.length, body = { join, look, talk, sort, show: reveal, end: finish }[ph]().filter(Boolean), pts = total()[0] - (hide ? got(last)[0] : 0); if (ph === 'show') reveal.fresh = S.r;
    const change = btn('change', 'change', 'btn-sm btn-ghost', () => (S.log.length && ph !== 'end' ? sure(t('new_game'), t('stop_q'), leave) : leave()));
    return el('div', { class: 'game' + (ph === 'join' || ph === 'end' ? '' : ' presenting') }, ph === 'end' ? null : el('div', { class: 'gtop' }, el('span', { class: 'rn', id: 'round', text: t('round_of', { n: F(S.r), m: F(S.end) }) }), S.log.length ? el('span', { class: 'pt', id: 'pts', text: t('pts_n', { n: F(pts) }) }) : null, btn('full', 'fullscreen', 'btn-sm', () => EDU.fullscreen())), el('section', { class: 'stage', id: 'stage' }, ...body),
      el('div', { class: 'acts below' }, S.log.length && ph !== 'end' ? btn('stop', 'stop_b', 'btn-sm btn-ghost', () => go('end')) : null, S.way === 'own' && ph !== 'join' && ph !== 'end' ? btn('invite', 'invite', 'btn-sm btn-ghost', invite) : null, change));
  }

  /* ---------- one person's page (everyone's own phone) ---------- */
  const mine = () => { const m = obj(store.get('me', null)), out = {}; Object.keys(m).slice(-15).forEach((k) => { const x = obj(m[k]); if (/^[0-9A-Z-]{11}$/.test(k)) out[k] = { i: int(x.i, 0, E.MAX - 1, 0), r: int(x.r, 1, E.MAXROUND, 1) }; }); return out; };
  const remember = () => { const m = mine(); delete m[G.key]; if (G.i >= 0) m[G.key] = { i: G.i, r: G.r }; store.set('me', m); };
  const home = () => { history.pushState(null, '', location.pathname + location.search); G = null; show(); scrollTo(0, 0); };
  function read() {
    const h = location.hash; if (!/^#[gc]=/.test(h)) return null; if (G && G.hash === h) return G; const m = /^#([gc])=([\w-]{9,9000})(?:\.(\d{1,2}))?$/.exec(h); let g = null; if (m) { g = m[1] === 'c' ? E.fromCode(m[2]) : E.decode(EDU.unpack(m[2])); if (g && g.needsOwn) g = null; }
    if (!g) return { hash: h, bad: true }; const key = E.code(g), old = mine()[key], r = int(Number(m[3]), 1, E.MAXROUND, 1); return { hash: h, g, key, i: old && old.i < g.n ? old.i : -1, r: Math.max(old ? old.r : 1, r), k: 0, take: false };
  }
  function player() {
    if (G.bad) return el('div', { class: 'me' }, el('p', { class: 'callout warning', id: 'bad', text: t('bad_link') }), btn('own', 'own_game', 'btn-primary big', home)); const g = G.g, own = btn('own', 'own_game', 'btn-sm btn-ghost', home);
    if (G.i < 0) return el('div', { class: 'me' }, el('section', { class: 'stage' }, el('span', { class: 'face', 'aria-hidden': 'true', text: '📡' }), el('h2', { tabindex: '-1', text: t('who_h') }), el('p', { text: t('who_p') }), el('ul', { class: 'pick' }, ...Array.from({ length: g.n }, (_, i) => el('li', {}, el('button', { type: 'button', class: 'btn', id: 's' + i, onclick: () => { G.i = i; remember(); show(true); } }, g.names[i] ? F(i + 1) + ' · ' : '', who(g, i)))))), el('div', { class: 'acts' }, own));
    const l = g.mode === 'l', giv = l ? -1 : E.giver(g, G.r, 0), me = l || giv === G.i || G.take, turn = (d) => { G.r = Math.min(E.MAXROUND, Math.max(1, G.r + d)); G.k = 0; G.take = false; remember(); show(); }, arrow = (id, key, s, d) => { const b = btn(id, key, '', () => { turn(d); $(id).focus({ preventScroll: true }); }); b.replaceChildren(el('span', { 'aria-hidden': 'true', text: s })); b.setAttribute('aria-label', t(key)); return b; }, prev = arrow('prevr', 'previous', '◀', -1); prev.disabled = G.r < 2;
    return el('div', { class: 'me presenting' }, el('section', { class: 'stage' }, el('div', { class: 'turnr' }, prev, el('b', { id: 'pround', 'aria-live': 'polite', text: t('round_of', { n: F(G.r), m: F(Math.max(G.r, E.rounds(g))) }) }), arrow('nextr', 'next', '▶', 1)), el('p', { class: 'muted small', text: t('pl_round') }), scale(ends(g, G.r, G.k), { bare: true, max: l ? 100 : 10 }),
      me ? el('h2', { tabindex: '-1', id: 'role', text: t(l ? 'your_num' : 'pl_give') }) : line('h2', 'pl_other', who(g, giv), { tabindex: '-1', id: 'role' }), me ? secret(() => (l ? E.line(g, G.r)[G.i] : E.secret(g, G.r, G.i)), l ? 100 : 10) : null, me ? el('p', { text: t('give_p') }) : null, l ? el('p', { class: 'muted small', text: t('pl_wait') }) : null,
      me ? null : (() => { const b = btn('take', 'pl_me', '', () => { G.take = true; show(true); }); b.replaceChildren(...line('span', 'pl_me', who(g, giv)).childNodes); return !g.teams || giv % 2 === G.i % 2 ? b : null; })()),
      el('div', { class: 'card' }, el('p', { class: 'small', style: { margin: '0 0 8px' }, text: t('pl_scale') }), btn('other', 'other', 'btn-sm', () => { G.k++; show(); $('other').focus({ preventScroll: true }); })),
      el('div', { class: 'acts' }, el('span', { class: 'kick', id: 'mine' }, line('span', 'me', who(g, G.i))), btn('notme', 'not_mine', 'btn-sm btn-ghost', () => { G.i = -1; remember(); show(true); }), own));
  }

  /* ---------- the first screen ---------- */
  const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] % E.SEEDS, canTeams = () => P.mode === 'g' && P.n >= 4, minutes = () => Math.round(P.mode === 'g' ? E.ROUNDS.g[P.rg] * 1.6 + 2 : E.ROUNDS.l[P.rl] * (2.5 + P.n * 0.35));
  function begin() {
    const own = E.scales(P.own).ok; if (!P.packs && !own.length) { $('err').hidden = false; $('err').textContent = t('e_none'); return; }
    const list = E.names(P.names).slice(0, P.n), names = list.length ? Array.from({ length: P.n }, (_, i) => list[i] || '') : [], g = { seed: newSeed(), mode: P.mode, n: P.n, teams: canTeams() && P.teams, packs: P.packs, ri: P.mode === 'g' ? P.rg : P.rl, names, own };
    S = { g, a: E.encode(g), way: P.way, r: 1, end: E.rounds(g), ph: 'look', log: [] }; clean(); go(P.way === 'own' ? 'join' : 'look'); scrollTo(0, 0);
  }
  /* "How do you want to play?" (shared/play.js) */
  const way = (w) => () => { P.way = w; keepP(); }, PLAY = EDUPlay({ ways: [{ id: 'one', dom: 'w-pass', n: [E.MIN, E.MAX], pick: way('pass') }, { id: 'own', dom: 'w-own', n: [E.MIN, E.MAX], pick: way('own') }], now: () => (P.way === 'own' ? 'own' : 'one') });
  function setup() {
    const old = document.activeElement && document.activeElement.id, one = (id, on, kids, act, cls) => el('button', { type: 'button', class: 'opt ' + (cls || ''), id, 'aria-pressed': String(on), onclick: () => { act(); keepP(); setup(); } }, ...[].concat(kids)), h = (k) => el('h3', { text: t(k) }), group = (k, cls, ...b) => el('div', { class: cls, role: 'group', 'aria-label': t(k) }, ...b);
    const mini = (l) => { const m = el('span', { class: 'mini' + (l ? ' dots' : ''), 'aria-hidden': 'true' }); [1, 2, 3, 4, 5].forEach((x) => m.append(el('i', { class: l || x < 4 ? 'on' : '', style: l ? { width: 5 + x * 3 + 'px', height: 5 + x * 3 + 'px' } : { height: 6 + x * 4 + 'px' } }))); return m; };
    const less = btn('fewer', 'minus', '', () => { P.n = Math.max(E.MIN, P.n - 1); keepP(); setup(); }), more = btn('plus', 'plus', '', () => { P.n = Math.min(E.MAX, P.n + 1); keepP(); setup(); }); less.textContent = '−'; more.textContent = '+'; less.setAttribute('aria-label', t('minus')); more.setAttribute('aria-label', t('plus')); less.disabled = P.n <= E.MIN; more.disabled = P.n >= E.MAX;
    const code = el('input', { type: 'text', id: 'codein', class: 'no-i18n', maxlength: '16', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'ABC-123-XYZ' }), cerr = el('p', { class: 'callout danger', id: 'cerr', role: 'alert', hidden: true }), enter = () => { const g = E.fromCode(code.value); if (g && !g.needsOwn) { location.hash = '#c=' + E.code(g).replace(/-/g, ''); return; } cerr.hidden = false; cerr.textContent = t(g ? 'code_own' : 'code_bad'); };
    code.value = $('codein') ? $('codein').value : ''; code.oninput = () => { cerr.hidden = true; }; code.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); enter(); } };
    $('start').replaceChildren(PLAY.el, group('m_g', 'two modes', one('m-g', P.mode === 'g', [mini(false), t('m_g')], () => { P.mode = 'g'; }), one('m-l', P.mode === 'l', [mini(true), t('m_l')], () => { P.mode = 'l'; })), el('ol', { class: 'three' }, ...[1, 2, 3].map((i) => el('li', {}, el('span', { text: t(P.mode + i) })))),
      el('div', { class: 'line2' }, el('b', { text: t('how_many') }), el('div', { class: 'count' }, less, el('output', { id: 'n', 'aria-live': 'polite', text: F(P.n) }), more)),
      el('p', { class: 'callout danger', id: 'err', role: 'alert', hidden: true }), btn('go', 'start_game', 'btn-primary big', begin), el('p', { class: 'muted small', id: 'about', style: { margin: 0, textAlign: 'center' }, text: '👥 ' + t('f_people') + ' · ⏱️ ' + t('about', { n: F(minutes()) }) }), el('div', { class: 'codeline' }, el('label', { for: 'codein', text: t('code_l') }), code, btn('codego', 'code_b', '', enter), cerr));
    const own = E.scales(P.own), names = el('textarea', { id: 'names', class: 'no-i18n', spellcheck: 'false', autocomplete: 'off', dir: 'auto', maxlength: '2000', placeholder: t('names_ph'), 'aria-label': t('names_h') }), mineT = el('textarea', { id: 'ownin', class: 'no-i18n', spellcheck: 'false', autocomplete: 'off', dir: 'auto', maxlength: '1500', placeholder: t('own_ph'), 'aria-label': t('own_h') }), note = el('p', { class: 'small', id: 'own-n', 'aria-live': 'polite' }), over = el('p', { class: 'callout warning small', id: 'names-n', role: 'status' }), count = () => { const k = E.names(P.names).length - P.n; over.hidden = k < 1; over.textContent = k < 1 ? '' : t('left_names', { n: F(k) }); }, time = () => '👥 ' + t('f_people') + ' · ⏱️ ' + t('about', { n: F(minutes()) }), check = (x) => { note.textContent = [x.ok.length ? t('own_n', { n: F(x.ok.length) }) : '', x.bad.length ? t('own_bad') + ' ' + x.bad.join(' | ') : ''].filter(Boolean).join(' · '); };
    names.value = P.names; names.oninput = () => { P.names = names.value; const k = E.names(P.names).length; if (k >= E.MIN) { P.n = Math.min(E.MAX, k); $('n').textContent = F(P.n); less.disabled = P.n <= E.MIN; more.disabled = P.n >= E.MAX; $('t-2').disabled = !canTeams(); $('about').textContent = time(); } count(); keepP(); }; count(); mineT.value = P.own; mineT.oninput = () => { P.own = mineT.value; keepP(); check(E.scales(P.own)); $('err').hidden = true; }; check(own);
    const t2 = one('t-2', canTeams() && P.teams, t('t2'), () => { P.teams = true; }); t2.disabled = !canTeams(); const R = E.ROUNDS[P.mode];
    $('set').replaceChildren(...[el('h2', { text: t('settings') }), h('play_as'), group('play_as', 'opts', one('t-1', !(canTeams() && P.teams), t('t1'), () => { P.teams = false; }), t2), canTeams() && P.teams ? el('p', { class: 'muted small', text: t('t_note') }) : null, h('rounds_h'), group('rounds_h', 'opts', ...R.map((n, i) => one('r-' + i, (P.mode === 'g' ? P.rg : P.rl) === i, F(n), () => { if (P.mode === 'g') P.rg = i; else P.rl = i; }))),
      h('topics_h'), group('topics_h', 'opts', ...PACK.map((ic, i) => one('k-' + i, !!(P.packs & (1 << i)), ic + ' ' + t('pk' + i), () => { P.packs ^= 1 << i; }))), h('names_h'), el('p', { class: 'muted small', text: t('names_p') }), names, over, h('own_h'), el('p', { class: 'muted small', text: t('own_p') }), mineT, note,
      el('p', { class: 'muted small', style: { marginTop: '14px' }, text: '🔒 ' + t('saved_local') }), btn('reset', 'reset', 'btn-sm btn-danger', () => { if (!confirm(t('confirm_reset'))) return; Object.assign(P, START()); store.remove('p'); setup(); })].filter(Boolean));
    if (old && $(old) && !['names', 'ownin'].includes(old)) $(old).focus({ preventScroll: true });
  }

  function show(focus) {
    if (secret.close) { secret.close(); secret.close = null; } G = read(); const v = $('view'), on = G || S; $('home').hidden = !!on; v.hidden = !on; if (!on) { v.replaceChildren(); setup(); return; }
    /* the settings belong to the first screen only */
    $('start').replaceChildren(); $('set').replaceChildren(); v.replaceChildren(G ? player() : host()); if (focus) { const h = v.querySelector('h2'); if (h) h.focus({ preventScroll: true }); if (v.getBoundingClientRect().top < 0) v.scrollIntoView(); }
  }
  addEventListener('hashchange', () => show(true)); addEventListener('popstate', () => show()); EDU.onLang(() => show()); show();
  window.__appTest = { s: () => S, g: () => G, p: () => P, link, load: loadS, show };
})();
