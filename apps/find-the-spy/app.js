/* Find the Spy (apps/find-the-spy). The host's page runs the talk; every player's page works out its own card from the link (engine.js).
   There is no server: names, settings and points stay in EDU.store('find-the-spy') and in the part of the link after the #.
   The host's page never holds the word or the spy before "Show the result"; a player's page only ever holds that player's own word.
   Live (shared/live.js, only after "Play live" or on a link with #room=<code>): the host's page draws the words and the spies and sends each person one card. */
(function () {
  'use strict';
  const E = window.SPY, C = window.APP_CONTENT, store = EDU.store('find-the-spy'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), F = EDU.fmt;
  EDU.init({ slug: 'find-the-spy', title: 'app_title', waKey: 'wa_game' });
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d), of = (v, list, d) => (list.includes(v) ? v : d);
  const PACK = ['p_food', 'p_place', 'p_work', 'p_home', 'p_nature', 'p_travel', 'p_own'], ICON = ['🍛', '🏙️', '💼', '🏠', '🌿', '🎉', '✍️'], PH = ['cards', 'hints', 'talk', 'vote', 'result'];
  const btn = (id, key, cls, act, vars) => el('button', { type: 'button', class: 'btn ' + (cls || ''), id, text: t(key, vars), onclick: act }), nm = (s, tag, cls) => el(tag || 'b', { class: 'no-i18n ' + (cls || ''), dir: 'auto', text: s });
  /* a sentence with a person's name in it: the name is user text, kept apart from the translation */
  const line = (tag, key, vars, props) => { const p = el(tag, props || {}); t(key).split(/(\{\w+\})/).forEach((x) => { const m = /^\{(\w+)\}$/.exec(x); p.append(m && vars[m[1]] !== undefined ? nm(String(vars[m[1]]), 'bdi') : x); }); return p; };

  /* ---------- what the host has chosen ---------- */
  const p0 = obj(store.get('p', null)), P = { names: String(typeof p0.names === 'string' ? p0.names : '').slice(0, 8000), packs: int(p0.packs, 0, E.ALL, E.ALL), none: p0.none === true, spies: int(p0.spies, 0, 3, 0), laps: int(p0.laps, 0, 3, 0), rounds: of(p0.rounds, [1, 3, 5, 10], 3), hint: of(p0.hint, [0, 15, 30], 30), talk: int(p0.talk, 1, 5, 2), mins: of(p0.mins, [0, 3, 5, 8, 10, 15], 5), own: String(typeof p0.own === 'string' ? p0.own : '').slice(0, 1500), way: of(p0.way, ['link', 'each', 'pass'], 'link') };
  const keepP = () => store.set('p', P), laps = (n) => P.laps || (n <= 8 ? 2 : 1), spies = (n) => (P.spies ? Math.min(P.spies, E.maxSpies(n)) : E.autoSpies(n));

  /* ---------- the game that is being played (host) ---------- */
  function loadS() {
    const s = obj(store.get('s', null)), g = E.decode(s.a); if (!g) return null; const n = g.names.length, what = {}; Object.keys(obj(s.what)).forEach((r) => { if (int(Number(r), 1, E.MAXROUND, 0) && 'TFG'.includes(s.what[r]) && s.what[r].length === 1) what[r] = s.what[r]; });
    const list = (x, f) => Array.from({ length: n }, (_, i) => f((Array.isArray(x) ? x : [])[i])), r = int(s.r, 1, E.MAXROUND, 1), tm = obj(s.tm), base = {}; Object.keys(obj(s.base)).forEach((k) => { if (g.names.includes(k)) base[k] = int(s.base[k], 0, 9999, 0); });
    return { g, a: s.a, r, ph: of(s.ph, PH, 'cards'), at: int(s.at, 0, g.laps * n - 1, 0), pass: int(s.pass, 0, n, 0), hints: list(s.hints, (h) => (Array.isArray(h) ? h : []).slice(0, 3).map((x) => E.tidy(x, 40))), votes: list(s.votes, (v) => int(v, 0, n, 0)), only: Array.isArray(s.only) ? s.only.filter((i) => int(i, 0, n - 1, -1) >= 0) : null, out: int(s.out, -1, n - 1, null), shown: s.shown === true, words: s.words === true, what, base, end: int(s.end, 1, E.MAXROUND, 3), sent: list(s.sent, (x) => x === true), tm: { left: Number(tm.left) >= 0 ? Number(tm.left) : 0, all: Number(tm.all) || 0, on: tm.on === true, t0: Number(tm.t0) || 0 } };
  }
  let S = loadS(), change = null, live = null; const keep = () => (S ? store.set('s', Object.assign({}, S, { g: undefined })) : store.remove('s'));
  const round = () => E.round(S.g, S.r), word = (g, x, side) => (x.pack === E.PACKS ? g.own[x.pair][side] : (C[EDU.lang] || C.en)[x.pack][x.pair][side]), inEn = (x, side) => (x.pack === E.PACKS || EDU.lang === 'en' ? '' : C.en[x.pack][x.pair][side]);
  const link = (i) => EDU.shareUrl() + (i === undefined ? '#g=' + EDU.pack(S.a) : '#p=' + EDU.pack([S.a, i])) + (S.r > 1 ? '.' + S.r : '');
  const total = () => { const p = E.points(S.g, S.what); return S.g.names.map((n, i) => p[i] + (S.base[n] || 0)); };
  function clean() { const n = S.g.names.length; S.at = 0; S.pass = 0; S.hints = Array.from({ length: n }, () => []); S.votes = Array(n).fill(0); S.only = null; S.out = null; S.shown = false; S.words = false; S.tm = { left: 0, all: 0, on: false, t0: 0 }; }

  /* ---------- timers: by the clock, so a sleeping tab or a reload does not stop them ---------- */
  const leftMs = () => Math.max(0, S.tm.on ? S.tm.left - (Date.now() - S.tm.t0) : S.tm.left); function setTimer(sec) { S.tm = { left: sec * 1000, all: sec * 1000, on: sec > 0, t0: Date.now() }; }
  function tick() {
    const c = $('clock'); if (!c || !S || !S.tm.all) return; const ms = leftMs(), s = Math.ceil(ms / 1000), end = ms <= 0; c.textContent = end ? t('time_up') : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); c.classList.toggle('end', end); $('bar').style.width = (100 * ms) / S.tm.all + '%'; $('say').textContent = end ? t('time_up') : ''; $('hold-t').hidden = end;
  }
  function timer() {
    const pause = btn('hold-t', S.tm.on ? 'pause' : 'resume', 'btn-sm', () => { S.tm.left = leftMs(); S.tm.on = !S.tm.on; S.tm.t0 = Date.now(); keep(); show(); }), again = btn('again-t', 'reset', 'btn-sm', () => { setTimer(S.tm.all / 1000); keep(); show(); });
    return el('div', { class: 'timer' }, el('div', { class: 'clock', id: 'clock', role: 'timer' }), el('div', { class: 'progress' }, el('span', { id: 'bar' })), el('span', { class: 'only-read', id: 'say', 'aria-live': 'polite' }), el('div', { class: 'acts' }, pause, again));
  }
  setInterval(() => (live ? live.tick() : tick()), 250);

  /* ---------- the secret card: only while it is held (or for 5 seconds) is the word on the page ---------- */
  const topic = (p) => el('span', { class: 't', text: t('topic', { x: t(PACK[p]) }) });
  const noWord = (p) => [el('span', { class: 'face', 'aria-hidden': 'true', text: '🕵️' }), el('span', { class: 'w', text: t('you_spy') }), el('span', { class: 't2', text: t('you_spy_p') }), topic(p)];
  const aWord = (w, en, p, none) => [el('span', { class: 't', text: t('your_word') }), nm(w, 'span', 'w'), en ? nm(en, 'span', 't') : null, topic(p), el('span', { class: 't2', text: t(none ? 'not_spy' : 'maybe') })].filter(Boolean);
  const cardOf = (g, r, i) => () => { const x = E.round(g, r), spy = x.spies.includes(i), side = spy ? 1 - x.team : x.team; return spy && g.none ? noWord(x.pack) : aWord(word(g, x, side), inEn(x, side), x.pack, g.none); };
  function secret(face, seen) {
    const box = el('button', { type: 'button', class: 'hold', id: 'card', 'aria-live': 'polite' }), wrap = el('div', { class: 'me', style: { width: '100%', justifyItems: 'center' } }); let open = false, timeout = 0;
    const close = () => { clearTimeout(timeout); open = false; box.classList.remove('open'); box.replaceChildren(el('span', { class: 'face', 'aria-hidden': 'true', text: '🤫' }), el('span', { class: 'cover', text: t('hold') })); };
    const reveal = () => {
      if (open) return; open = true; box.classList.add('open'); box.replaceChildren(...face());
      if (seen) seen();
    };
    box.addEventListener('pointerdown', (e) => { if (e.button) return; try { box.setPointerCapture(e.pointerId); } catch (x) { } clearTimeout(timeout); reveal(); }); ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((n) => box.addEventListener(n, close)); box.addEventListener('contextmenu', (e) => e.preventDefault());
    box.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); reveal(); } }); box.addEventListener('keyup', close); secret.close = close;
    const five = btn('five', 'show5', 'btn-sm btn-ghost', () => { reveal(); clearTimeout(timeout); timeout = setTimeout(close, 5000); }); close(); wrap.append(box, five); return wrap;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && secret.close) secret.close(); });

  /* ---------- a player's page ---------- */
  const mine = () => { const m = obj(store.get('me', null)), out = {}; Object.keys(m).slice(-15).forEach((k) => { const x = obj(m[k]); if (/^[a-z0-9]{1,8}$/.test(k)) out[k] = { i: int(x.i, 0, 19, 0), r: int(x.r, 1, E.MAXROUND, 1) }; }); return out; };
  const remember = (k, v) => { const m = mine(); delete m[k]; if (v) m[k] = v; store.set('me', m); };
  const home = () => { history.pushState(null, '', location.pathname + location.search); G = null; show(); scrollTo(0, 0); };
  let G = null;   /* { g, only: number or -1, i: who I am or -1, ask: number or -1, r, key, hash } */
  function read() {
    const h = location.hash; if (!/^#[gp]=/.test(h)) return null; if (G && G.hash === h) return G; const m = /^#([gp])=([\w-]{8,9000})(?:\.(\d{1,2}))?$/.exec(h), raw = m && EDU.unpack(m[2]), only = m && m[1] === 'p' ? (Array.isArray(raw) ? int(raw[1], 0, 19, -1) : -1) : -1, g = m && E.decode(m[1] === 'p' ? (Array.isArray(raw) ? raw[0] : null) : raw);
    if (!g || (m[1] === 'p' && (only < 0 || only >= g.names.length))) return { hash: h, bad: true }; const key = E.id(g), old = mine()[key], i = only >= 0 ? only : old && old.i < g.names.length ? old.i : -1; return { hash: h, g, only, key, ask: -1, i, r: Math.max(old ? old.r : 1, int(Number(m[3]), 1, E.MAXROUND, 1)) };
  }
  function player() {
    const g = G.g, own = btn('own', 'own_game', 'btn-ghost', home); if (G.bad) return el('div', { class: 'me' }, el('p', { class: 'callout warning', id: 'bad', text: t('bad_link') }), btn('own', 'own_game', 'btn-primary big', home));
    if (G.i < 0 && G.ask < 0) return el('div', { class: 'me presenting' }, el('section', { class: 'stage' }, el('span', { class: 'face', 'aria-hidden': 'true', text: '🕵️' }), el('h2', { tabindex: '-1', text: t('who_h') }), el('p', { text: t('who_p') }), el('ul', { class: 'pick' }, ...g.names.map((n, i) => el('li', {}, el('button', { type: 'button', class: 'btn', onclick: () => { G.ask = i; show(true); } }, nm(n))))), el('p', { class: 'muted small', text: t('who_no') })), own);
    if (G.i < 0) return el('div', { class: 'me presenting' }, el('section', { class: 'stage' }, el('p', { class: 'kick', text: t('sure_h') }), el('h2', { tabindex: '-1', class: 'who' }, nm(g.names[G.ask], 'span')), el('div', { class: 'acts' }, btn('yes', 'yes_me', 'btn-primary', () => { G.i = G.ask; remember(G.key, { i: G.i, r: G.r }); show(true); }), btn('no', 'not_me', '', () => { G.ask = -1; show(true); }))), own);
    const x = E.round(g, G.r), at = x.order.indexOf(G.i), go = (d) => { G.r = Math.min(E.MAXROUND, Math.max(1, G.r + d)); remember(G.key, { i: G.i, r: G.r }); show(true); };
    return el('div', { class: 'me presenting' }, el('section', { class: 'stage' }, el('div', { class: 'rbig', id: 'pround', text: t('round_n', { n: F(G.r) }) }), line('h2', 'card_for', { name: g.names[G.i] }, { tabindex: '-1', id: 'mine' }), secret(cardOf(g, G.r, G.i)), el('p', { class: 'muted small', text: t('secret') })),
      el('section', { class: 'card stack' }, el('h2', { text: t('order_h') }), el('p', { id: 'turn', text: t('turn_at', { n: F(at + 1), m: F(g.names.length) }) }), el('ol', { class: 'order' }, ...x.order.map((k, j) => el('li', { class: k === G.i ? 'now' : '' }, el('span', { class: 'n', text: F(j + 1) }), nm(g.names[k]), k === G.i ? el('span', { class: 'small', text: t('you') }) : null))), el('p', { class: 'muted small', text: t('laps_l', { n: F(g.laps) }) })),
      el('section', { class: 'card stack' }, el('p', { text: t('match', { n: F(G.r) }) }), btn('nextr', 'next_round', 'btn-primary big', () => go(1)), G.r > 1 ? btn('prevr', 'prev_round', '', () => go(-1)) : null), el('div', { class: 'acts' }, G.only < 0 ? btn('other', 'not_mine', 'btn-ghost', () => { remember(G.key, null); G.i = -1; G.ask = -1; show(true); }) : null, own));
  }

  /* ---------- the host's screen ---------- */
  const go = (ph) => { S.ph = ph; if (ph === 'hints') setTimer(P.hint); if (ph === 'talk') setTimer(P.talk * 60); keep(); show(true); };
  function sure(title, text, yes, act) { const b = el('button', { class: 'btn btn-primary', type: 'button', id: 'm-yes', text: yes }), done = EDU.modal([el('p', { text }), b], { title }); b.onclick = () => { done(); act(); }; b.focus(); }
  const waBtn = (i, after) => el('a', { class: 'btn btn-sm btn-wa', target: '_blank', rel: 'noopener', href: EDU.waLink(t('wa_msg', { name: S.g.names[i] }) + '\n' + link(i)), 'aria-label': 'WhatsApp: ' + S.g.names[i], onclick: after, text: 'WhatsApp' });
  const said = (i) => S.hints[i].filter(Boolean).join(' · ');
  function cards() {
    const g = S.g, n = g.names.length, start = btn('begin', 'begin', 'btn-primary btn-lg', () => { S.at = 0; go('hints'); }), out = [el('div', { class: 'ways', role: 'group' }, ...[['link', '🔗'], ['each', '✉️'], ['pass', '📱']].map(([w, ic]) => el('button', { type: 'button', class: 'opt', id: 'w-' + w, 'aria-pressed': String(P.way === w), text: ic + ' ' + t('way_' + w), onclick: () => { P.way = w; keepP(); show(); } })))];
    if (P.way !== 'pass' && S.r > 1) out.push(el('p', { class: 'callout accent', id: 'same', text: t('same_link', { n: F(S.r) }) }));
    if (P.way === 'link') out.push(el('h2', { tabindex: '-1', text: t('link_h') }), el('p', { text: t('link_p') }), el('div', { class: 'linkbox no-i18n', id: 'url', text: link() }), btn('copy', 'copy_link', (S.r > 1 ? '' : 'btn-primary ') + 'btn-lg', () => EDU.copy(link())), el('p', { class: 'muted', text: '🤝 ' + t('trust') }), el('p', { class: 'muted small', text: t('host_too') }), start);
    if (P.way === 'each') out.push(el('h2', { tabindex: '-1', text: t('each_h') }), el('p', { text: t('each_p') }), el('ul', { class: 'each' }, ...g.names.map((x, i) => { const ok = el('span', { class: 'ok', text: S.sent[i] ? '✓ ' + t('sent') : '' }), mark = () => { S.sent[i] = true; keep(); ok.textContent = '✓ ' + t('sent'); }; return el('li', {}, nm(x), ok, waBtn(i, mark), el('button', { type: 'button', class: 'btn btn-sm', 'aria-label': t('copy') + ': ' + x, text: t('copy'), onclick: () => { EDU.copy(link(i)); mark(); } })); })), el('p', { class: 'muted small', text: t('host_too') }), start);
    if (P.way === 'pass') {
      if (S.pass >= n) out.push(el('span', { class: 'face', 'aria-hidden': 'true', text: '✅' }), el('h2', { tabindex: '-1', text: t('pass_all') }), start); else if (cards.open === S.r + ':' + S.pass) { const next = btn('passon', 'pass_on', 'btn-primary btn-lg', () => { cards.open = ''; S.pass++; keep(); show(true); }); next.disabled = true; out.push(line('h2', 'card_for', { name: g.names[S.pass] }, { tabindex: '-1' }), secret(cardOf(g, S.r, S.pass), () => { next.disabled = false; }), next); }
      else out.push(el('p', { class: 'kick', dir: 'ltr', text: F(S.pass + 1) + ' / ' + F(n) }), line('h2', 'pass_to', { name: g.names[S.pass] }, { tabindex: '-1' }), el('p', { text: t('pass_p') }), el('button', { type: 'button', class: 'btn btn-primary btn-lg', id: 'iam', onclick: () => { cards.open = S.r + ':' + S.pass; show(true); } }, line('span', 'i_am', { name: g.names[S.pass] })));
    }
    return out;
  }
  /* one phone: somebody has forgotten the word */
  function peek() { let done; const list = el('ul', { class: 'pick' }, ...S.g.names.map((n, i) => el('li', {}, el('button', { type: 'button', class: 'btn', onclick: () => box.replaceChildren(line('p', 'card_for', { name: n }), secret(cardOf(S.g, S.r, i)), btn('m-ok', 'close', 'btn-primary', () => done())) }, nm(n))))), box = el('div', { class: 'stack' }, list); done = EDU.modal(box, { title: t('see_again'), onClose: () => { if (secret.close) secret.close(); } }); }
  function orderList(x, now) { return el('ol', { class: 'order' }, ...x.order.map((k, j) => el('li', { class: j === now ? 'now' : '', 'aria-current': j === now ? 'true' : null }, el('span', { class: 'n', text: F(j + 1) }), nm(S.g.names[k]), said(k) ? el('i', { class: 'no-i18n', dir: 'auto', text: said(k) }) : null))); }
  function hints() {
    const x = round(), n = S.g.names.length, lap = Math.floor(S.at / n), j = S.at % n, who = x.order[j], last = S.at === n * S.g.laps - 1, nxt = last ? -1 : x.order[(j + 1) % n], box = el('input', { type: 'text', id: 'hint', class: 'no-i18n', maxlength: '40', autocomplete: 'off', dir: 'auto', 'aria-label': t('hint_ph'), placeholder: t('hint_ph') }); box.value = S.hints[who][lap] || '';
    box.oninput = () => { const h = S.hints[who]; while (h.length < lap) h.push(''); h[lap] = box.value.slice(0, 40); keep(); }; const on = () => { if (last) go('talk'); else { S.at++; setTimer(P.hint); keep(); show(true); } }; box.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); hints.typed = true; on(); } };
    return [el('div', { class: 'cols two' + (n > 8 ? ' many' : '') }, el('div', {}, el('p', { class: 'kick', text: t('lap_of', { n: F(lap + 1), m: F(S.g.laps) }) + ' · ' + t('now') }), el('h2', { tabindex: '-1', class: 'who', id: 'speaker', 'aria-live': 'polite' }, nm(S.g.names[who], 'span')), S.tm.all ? timer() : null, box, el('div', { class: 'acts' }, btn('back', 'previous', '', () => { if (S.at) { S.at--; setTimer(P.hint); keep(); show(true); } else go('cards'); }), btn('next', last ? 'go_talk' : 'next_p', 'btn-primary btn-lg', on)), nxt >= 0 ? line('p', 'then', { name: S.g.names[nxt] }, { class: 'kick' }) : null, el('p', { class: 'muted small', text: t('hint_rule') }), P.way === 'pass' ? btn('peek', 'see_again', 'btn-sm btn-ghost', peek) : null), el('div', {}, orderList(x, j)))];
  }
  function talk() { return [el('h2', { tabindex: '-1', text: '🕵️ ' + t('talk_h') }), el('p', { text: t('talk_p') }), timer(), orderList(round(), -1), el('div', { class: 'acts bar' }, btn('back', 'previous', '', () => { S.at = S.g.names.length * S.g.laps - 1; go('hints'); }), btn('next', 'go_vote', 'btn-primary btn-lg', () => go('vote')))]; }
  function vote() {
    const n = S.g.names.length, sum = S.votes.reduce((a, b) => a + b, 0), max = Math.max(...S.votes), top = max ? S.votes.map((v, i) => (v === max ? i : -1)).filter((i) => i >= 0) : [], who = S.only || S.g.names.map((_, i) => i), add = (i, d) => { S.votes[i] = Math.max(0, S.votes[i] + d); keep(); show(); }, out = (i) => { S.out = i; S.shown = false; S.words = false; go('result'); };
    const end = !sum ? [el('p', { class: 'muted', text: t('e_vote') })] : top.length === 1 ? [btn('next', 'to_result', 'btn-primary btn-lg', () => out(top[0]))] : [el('p', { class: 'callout warning', id: 'tie' }, t('tie') + ' ', nm(top.map((i) => S.g.names[i]).join(', '), 'bdi')), btn('revote', 'revote', '', () => { S.only = top; S.votes = S.votes.map(() => 0); keep(); show(true); }), btn('nobody', 'nobody', '', () => out(-1))];
    return [el('h2', { tabindex: '-1', text: '🗳️ ' + t('vote_h') }), el('p', { text: t('vote_p') }), el('ul', { class: 'votes' }, ...who.map((i) => { const minus = btn('m' + i, 'minus', '', () => add(i, -1)), plus = btn('v' + i, 'plus', 'btn-primary', () => add(i, 1)); minus.textContent = '−'; plus.textContent = '+'; minus.setAttribute('aria-label', t('minus') + ': ' + S.g.names[i]); plus.setAttribute('aria-label', t('plus') + ': ' + S.g.names[i]); minus.disabled = !S.votes[i]; plus.disabled = sum >= n; return el('li', { class: S.votes[i] && S.votes[i] === max ? 'top' : '' }, el('div', {}, nm(S.g.names[i]), said(i) ? nm(said(i), 'span', 'hs') : null), minus, el('output', { text: F(S.votes[i]) }), plus); })), el('p', { class: 'kick', id: 'sum', 'aria-live': 'polite', text: t('votes_n', { n: F(sum), m: F(n) }) }), el('div', { class: 'acts bar' }, btn('back', 'previous', '', () => { if (S.only) { S.only = null; keep(); show(true); } else go('talk'); }), ...end)];
  }
  function board() { const p = total(), top = p.filter((v) => v === Math.max(...p)).length > 3 ? -1 : Math.max(...p); return el('ol', { class: 'points', id: 'points' }, ...p.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(([v, i]) => el('li', { class: v && v === top ? 'top' : '' }, nm(S.g.names[i]), el('span', { text: F(v) })))); }
  function result() {
    const name = S.out >= 0 ? S.g.names[S.out] : '', first = S.out >= 0 ? line('p', 'voted', { name }, { class: 'kick' }) : el('p', { class: 'kick', text: t('none_out') });
    if (!S.shown) return [el('span', { class: 'face', 'aria-hidden': 'true', text: '🥁' }), first, S.out >= 0 ? line('h2', 'is_spy', { name }, { tabindex: '-1' }) : el('h2', { tabindex: '-1', text: t('talk_h') }), el('div', { class: 'acts' }, btn('back', 'previous', '', () => go('vote')), btn('reveal', 'reveal', 'btn-primary btn-lg', () => { S.shown = true; if (S.out < 0 || !round().spies.includes(S.out)) S.what[S.r] = 'F'; keep(); show(true); }))];
    /* from here on the spy may be known */
    const x = round(), got = x.spies.includes(S.out), what = S.what[S.r], team = word(S.g, x, x.team), other = S.g.none ? '' : word(S.g, x, 1 - x.team), en = (side) => { const w = inEn(x, side); return w ? nm(w, 'small') : null; };
    const pair = () => el('div', { class: 'words' }, el('div', {}, el('small', { text: t('team_w') }), nm(team), en(x.team)), el('div', { class: 'sp' }, el('small', { text: t('spy_w') }), other ? nm(other) : el('b', { text: t('no_w') }), other ? en(1 - x.team) : null));
    if (got && !what) { const say = (v) => { S.what[S.r] = v; keep(); show(true); }; if (!S.words) return [el('span', { class: 'face in', 'aria-hidden': 'true', text: '🕵️' }), line('h2', 'yes_spy', { name }, { tabindex: '-1', id: 'found' }), line('p', 'guess_p', { name }), btn('words', 'show_w', 'btn-primary btn-lg', () => { S.words = true; keep(); show(true); })]; return [pair(), line('h2', 'guess_q', { name }, { tabindex: '-1' }), el('div', { class: 'acts' }, btn('g-yes', 'yes', 'btn-lg', () => say('G')), btn('g-no', 'no', 'btn-lg', () => say('T')))]; }
    const last = S.r >= S.end, p = total(), best = Math.max(...p), names = x.spies.map((i) => S.g.names[i]).join(', '), win = t(what === 'T' ? 'team_wins' : 'spy_wins'), why = t(what === 'T' ? 'w_t' : what === 'G' ? 'w_g' : 'w_f'), champs = S.g.names.filter((_, i) => p[i] === best).join(', ');
    const text = () => [t('round_n', { n: F(S.r) }) + ': ' + win, t('spy_l') + ': ' + names, t('team_w') + ': ' + team + ' · ' + t('spy_w') + ': ' + (other || t('no_w')), t('points_h') + ': ' + S.g.names.map((n, i) => n + ' ' + F(p[i])).join(', ')].join('\n');
    const next = () => { if (S.r >= E.MAXROUND) return; S.r++; S.end = Math.max(S.end, S.r); clean(); go('cards'); };
    return [el('span', { class: 'face in', 'aria-hidden': 'true', text: what === 'T' ? '🎉' : '🕵️' }), el('h2', { tabindex: '-1', id: 'win', text: win }), el('p', { text: why }), el('p', { id: 'spies' }, el('span', { class: 'kick', text: t('spy_l') + ': ' }), nm(names)), pair(), last ? el('p', { class: 'callout success', id: 'over' }, '🏁 ' + t('over') + ' ' + t('best') + ' ', nm(champs)) : null, el('h3', { class: 'mb0', text: t('points_h') }), board(), el('p', { class: 'muted small', text: t('points_p') }),
      el('div', { class: 'acts bar' }, last ? btn('newg', 'new_game', 'btn-primary btn-lg', newGame) : btn('nextr', 'next_round', 'btn-primary btn-lg', next), last && S.r < E.MAXROUND ? btn('more', 'one_more', '', next) : null, btn('copyr', 'copy_res', '', () => EDU.copy(text())), got ? btn('undo', 'previous', 'btn-ghost', () => { delete S.what[S.r]; S.words = true; keep(); show(true); }) : null)].filter(Boolean);
  }
  function newGame() { S = null; change = null; keep(); show(); scrollTo(0, 0); }
  function host() {
    const body = { cards, hints, talk, vote, result }[S.ph](), now = PH.indexOf(S.ph);
    return el('div', { class: 'game presenting' }, el('div', { class: 'gtop' }, el('span', { class: 'rn', id: 'round', text: t(S.end > 1 ? 'round_of' : 'round_n', { n: F(S.r), m: F(S.end) }) }), el('ol', { class: 'path' }, ...PH.map((p, i) => el('li', { 'aria-current': i === now ? 'step' : null }, F(i + 1) + ' ', el('span', { text: t('st_' + p) })))), btn('full', 'fullscreen', 'btn-sm', () => EDU.fullscreen())), el('section', { class: 'stage' + (S.g.names.length > 10 ? ' tight' : ''), id: 'stage' }, ...body),
      el('div', { class: 'acts below' }, btn('change', 'change', 'btn-sm', () => sure(t('change'), t('change_q'), t('change'), () => { const p = total(); change = {}; S.g.names.forEach((n, i) => { change[n] = p[i]; }); store.set('c', change); S = null; keep(); show(); scrollTo(0, 0); })), btn('stop', 'new_game', 'btn-sm', () => sure(t('new_game'), t('new_q'), t('new_game'), newGame))));
  }

  /* ---------- before the game: names and settings ---------- */
  change = store.get('c', null); change = change && typeof change === 'object' && !Array.isArray(change) ? change : null;
  function err(key, vars) { $('err').hidden = !key; $('err').textContent = key ? t(key, vars) : ''; err.last = key ? [key, vars] : null; }
  function start() {
    const names = E.names(P.names), own = E.pairs(P.own).ok, n = names.length; if (n < E.MIN) { err('e_few'); $('names').focus(); return; } if (n > E.MAX) { err('e_many', { n: F(n) }); $('names').focus(); return; } if (!P.packs && !own.length) { err('e_words'); return; } err();
    const g = { seed: crypto.getRandomValues(new Uint32Array(1))[0], packs: P.packs, none: P.none, spies: spies(n), laps: laps(n), names, own }, a = E.encode(g), base = {}; if (change) names.forEach((x) => { const v = int(change[x], 0, 9999, 0); if (v) base[x] = v; }); S = { g, a, r: 1, ph: 'cards', what: {}, base, end: P.rounds, sent: names.map(() => false) }; clean(); change = null; store.remove('c'); cards.open = ''; keep(); show(true); scrollTo(0, 0);
  }
  const h = (k) => el('h3', { text: t(k) }), group = (k, ...b) => el('div', { class: 'opts', role: 'group', 'aria-label': t(k) }, ...b);
  const picker = (then) => (id, on, text, act, off) => el('button', { type: 'button', class: 'opt', id, 'aria-pressed': String(on), disabled: off || null, text, onclick: () => { act(); keepP(); then(); } });
  /* the settings with and without a room: what the spy gets, topics, own words; how many spies, how many hints */
  function wordSet(one, typed) {
    const c = C[EDU.lang] || C.en, eg = { a: c[0][0][0], b: c[0][0][1] }, own = E.pairs(P.own);
    const mode = (id, on, k, v) => { const b = one(id, on, t(k), () => { P.none = v; }); b.append(el('small', { text: t(k + '_p', eg) })); return b; };
    const ta = el('textarea', { id: 'own', class: 'no-i18n', maxlength: '1500', spellcheck: 'false', dir: 'auto', placeholder: t('own_ph'), 'aria-label': t('own_h') }), bad = el('p', { class: 'small', id: 'own-n' }), check = () => { const x = E.pairs(P.own); bad.textContent = [x.ok.length ? t('own_n', { n: F(x.ok.length) }) : '', x.bad.length ? t('own_bad') + ' ' + x.bad.join(' | ') : ''].filter(Boolean).join(' '); }; ta.value = P.own; ta.oninput = () => { P.own = ta.value; keepP(); typed(); check(); }; check();
    const wasOpen = $('own-d') ? $('own-d').open : own.ok.length > 0, d = el('details', { id: 'own-d', style: { marginTop: '14px' } }, el('summary', { style: { fontWeight: 700, cursor: 'pointer', minHeight: '30px' }, text: t('own_h') }), el('p', { class: 'muted small', text: t('own_p') }), ta, bad); d.open = wasOpen;
    return [h('mode_h'), el('div', { class: 'modes', role: 'group', 'aria-label': t('mode_h') }, mode('mode-close', !P.none, 'm_close', false), mode('mode-none', P.none, 'm_none', true)),
      h('topics_h'), group('topics_h', ...PACK.slice(0, 6).map((k, i) => one('pack-' + i, !!(P.packs & (1 << i)), ICON[i] + ' ' + t(k), () => { P.packs ^= 1 << i; }))), d];
  }
  function countSet(one, n) {
    const sp = spies(Math.max(3, n)), lp = laps(n), ms = n ? E.maxSpies(n) : 3;
    return [h('spies_h'), group('spies_h', ...[1, 2, 3].map((k) => one('spies-' + k, sp === k, F(k), () => { P.spies = k; }, k > ms))), h('laps_h'), group('laps_h', ...[1, 2, 3].map((k) => one('laps-' + k, lp === k, F(k), () => { P.laps = k; })))];
  }
  function setup() {
    const c = C[EDU.lang] || C.en, n = E.names(P.names).length, one = picker(() => { err(); setup(); }), box = $('set'), old = document.activeElement && document.activeElement.id;

    $('deal').replaceChildren(...[0, 0, 1, 0].map((s, i) => el('div', { class: s ? 'odd' : '' }, el('span', { text: s ? '🕵️' : ['🙂', '😀', '', '😄'][i] }), c[0][0][s]))); $('count').textContent = n ? t('players_n', { n: F(n) }) : '';
    box.replaceChildren(...wordSet(one, err), ...countSet(one, n),
      h('rounds_h'), group('rounds_h', ...[1, 3, 5, 10].map((k) => one('rounds-' + k, P.rounds === k, F(k), () => { P.rounds = k; }))), h('hint_t'), group('hint_t', ...[0, 15, 30].map((k) => one('hint-' + k, P.hint === k, k ? t('sec_n', { n: F(k) }) : t('off'), () => { P.hint = k; }))), h('talk_t'), group('talk_t', ...[1, 2, 3, 4, 5].map((k) => one('talk-' + k, P.talk === k, t('min_n', { n: F(k) }), () => { P.talk = k; }))),
      el('p', { class: 'muted small', style: { marginTop: '16px' }, text: '🔒 ' + t('saved_local') }), btn('reset', 'reset', 'btn-sm btn-danger', () => { if (!confirm(t('confirm_reset'))) return; Object.assign(P, { names: '', packs: E.ALL, none: false, spies: 0, laps: 0, rounds: 3, hint: 30, talk: 2, own: '', way: 'link' }); change = null; store.remove('c'); store.remove('p'); $('names').value = ''; err(); setup(); }));
    if (old && old !== 'names' && $(old)) $(old).focus({ preventScroll: true });
  }
  /* "How do you want to play?" (shared/play.js): the link and the one phone are chosen here and can still be changed after Start */
  const way = (w) => () => { P.way = w; keepP(); };
  EDUPlay({ box: $('ways'), ways: [{ id: 'own', n: [E.MIN, E.MAX], pick: way('link') }, { id: 'one', n: [E.MIN, E.MAX], pick: way('pass') }, { id: 'live', dom: 'live', pick: () => { store.set('live', true); show(true); scrollTo(0, 0); } }], now: () => (P.way === 'pass' ? 'one' : 'own') });
  $('names').value = P.names; $('names').oninput = () => { P.names = $('names').value; keepP(); err(); setup(); }; $('form').onsubmit = (e) => { e.preventDefault(); start(); }; $('sample').onclick = () => { $('names').value = P.names = t('sample_names').split(/[,،]\s*/).join('\n'); keepP(); err(); setup(); };

  /* ================= live: one room. The host's page draws words, spies and order; pub never holds a word or a spy before the result ================= */
  const vkey = (c) => 'v' + c.r + (c.t > 1 ? 't' + c.t : ''), ints = (x, n, max) => (Array.isArray(x) ? x.slice(0, max || n).filter((i, k, a) => int(i, 0, n - 1, -1) >= 0 && a.indexOf(i) === k) : []);
  /* a word as numbers, so that each phone shows it in its own language; the host's own words travel as they are */
  const refOk = (x) => { x = obj(x); if (x.p === E.PACKS) { const w = E.tidy(x.w, E.WORD); return w ? { p: x.p, w } : null; } return int(x.p, 0, E.PACKS - 1, -1) >= 0 && int(x.i, 0, E.PER - 1, -1) >= 0 && int(x.s, 0, 1, -1) >= 0 ? { p: x.p, i: x.i, s: x.s } : null; };
  const refWord = (x) => (x.p === E.PACKS ? x.w : (C[EDU.lang] || C.en)[x.p][x.i][x.s]), refEn = (x) => (x.p === E.PACKS || EDU.lang === 'en' ? '' : C.en[x.p][x.i][x.s]);
  const wordBox = (key, x, cls) => el('div', { class: cls || '' }, el('small', { text: t(key) }), x ? nm(refWord(x)) : el('b', { text: t('no_w') }), x && refEn(x) ? nm(refEn(x), 'small') : null);
  const turns = (names, order, at, me) => el('ol', { class: 'order' }, ...order.map((k, j) => el('li', { class: j === at || k === me ? 'now' : '', 'aria-current': j === at ? 'true' : null }, el('span', { class: 'n', text: F(j + 1) }), nm(names[k]), k === me ? el('span', { class: 'small', text: t('you') }) : null)));
  const clockBox = () => el('div', { class: 'clock', id: 'live-clock', role: 'timer' });
  function runClock(end) { const c = $('live-clock'); if (!c) return; const s = end ? Math.ceil((end - EDUCloud.now()) / 1000) : 0; c.hidden = !end; c.textContent = s > 0 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : t('time_up'); c.classList.toggle('end', s <= 0); }
  /* the end of a round, the same on the host's page and on the phones */
  function ending(x, first) {
    const by = x.n.map((_, i) => x.votes.filter((v) => v[1] === i).map((v) => x.n[v[0]])), list = by.map((v, i) => [v, i]).filter((v) => v[0].length).sort((a, b) => b[0].length - a[0].length || a[1] - b[1]);
    return [el('span', { class: 'face in', 'aria-hidden': 'true', text: x.w === 'T' ? '🎉' : '🕵️' }), el('h2', { tabindex: '-1', id: 'win', text: t(x.w === 'T' ? 'team_wins' : 'spy_wins') }), el('p', { text: t(x.w === 'T' ? 'w_t' : x.w === 'G' ? 'w_g' : 'w_f') }), x.out >= 0 ? line('p', 'voted', { name: x.n[x.out] }, { class: 'kick' }) : el('p', { class: 'kick', text: t('none_out') }),
      el('p', { id: 'spies' }, el('span', { class: 'kick', text: t('spy_l') + ': ' }), nm(x.spies.map((i) => x.n[i]).join(', '))), el('div', { class: 'words' }, wordBox('team_w', x.a), wordBox('spy_w', x.b, 'sp')),
      ...(first || []), list.length ? el('h3', { class: 'mb0', text: t('l_votes') }) : null, list.length ? el('ol', { class: 'order', id: 'who-whom' }, ...list.map(([v, i]) => el('li', {}, el('span', { class: 'n', text: F(v.length) }), nm(x.n[i]), el('i', { class: 'no-i18n', dir: 'auto', text: v.join(', ') })))) : null].filter(Boolean);
  }
  function leaveLive() { if (!live) return; if (live.ui) live.ui.stop(); if (secret.close) secret.close(); live = null; }
  function openLive() {
    const me = live = { tick() { }, again() { } }, out = () => { store.set('live', false); leaveLive(); show(true); scrollTo(0, 0); }, v = $('view'), person = EDULive.code(); G = null; if (secret.close) secret.close(); secret.close = null;
    $('home').hidden = true; $('set').replaceChildren(); v.hidden = false; EDULive.open(v, () => { if (live === me) (person ? livePerson : liveHost)(v, out); }, person ? null : out);
  }

  /* ---------- the host of a room. V = everything secret and the points; it stays in this browser (store 'lv') ---------- */
  function loadV() {
    const o = obj(store.get('lv', null)), nums = (x) => { const r = {}; Object.keys(obj(x)).forEach((k) => { r[k] = int(x[k], 0, 99999, 0); }); return r; }, c = obj(o.cur), n = Array.isArray(c.names) ? c.names.length : 0, a = refOk(c.a);
    const good = n >= E.MIN && n <= E.MAX && c.names.every((x) => typeof x === 'string') && Array.isArray(c.ids) && c.ids.length === n && ints(c.order, n).length === n && ints(c.spies, n).length && a && (c.b === null || refOk(c.b)) && ['talk', 'vote', 'guess', 'end'].includes(c.ph) && int(c.r, 1, 99999, 0);
    return { r: int(o.r, 0, 99999, 0), base: nums(o.base), played: nums(o.played), used: Array.isArray(o.used) ? o.used.slice(-200) : [], shown: o.shown === true, cur: good ? c : null };
  }
  function liveHost(view, out) {
    const ui = window.EDURoomUI, place = el('div'), head = el('div'), stage = el('section', { class: 'stage presenting', id: 'stage' }), score = el('div'), words = el('div'), counts = el('div'), set = el('details', { class: 'card', id: 'live-set', open: true }, el('summary'), el('div', { class: 'set-in' }, words, counts));
    let V = loadV(), state = null, api = null, drawn = '', drawnSet = '', sentAt = Date.now(), lost = false; const save = () => store.set('lv', V), people = () => Math.min(E.MAX, state ? state.people.length : 0), ready = () => P.packs || E.pairs(P.own).ok.length;
    const pub = () => {
      const c = V.cur; if (!c) return { v: 1, r: V.r, ph: 'off' }; const x = { v: 1, r: c.r, ph: c.ph, t: c.t, n: c.names, o: c.order, none: c.b === null, s: c.spies.length, laps: c.laps, end: c.end, only: c.only };
      if (c.ph === 'guess' || c.ph === 'end') x.out = c.out; if (c.ph === 'end') Object.assign(x, { w: c.what, spies: c.spies, a: c.a, b: c.b, votes: c.votes }); return x;
    };
    const sign = (x) => [x.r, x.ph, x.t || 0, x.w || ''].join(), room = () => obj(state.room.pub);
    /* one write for the room; at the start of a round (or on request) one card for each person before it */
    function send(cards) {
      const c = V.cur; if (c && c.what) V.shown = true; save(); sentAt = Date.now(); lost = false; if (cards && c) { const m = {}; c.n = (c.n || 0) + 1; save(); c.ids.forEach((id, k) => { const spy = c.spies.includes(k); m[id] = Object.assign({ r: c.r, k, n: c.n }, spy && c.b === null ? { spy: 1, p: c.a.p } : { c: spy ? c.b : c.a }); }); api.deal(m); }
      api.set({ pub: pub(), ask: c && c.ph === 'vote' ? [vkey(c)] : [] }); draw(true);
    }
    const gain = (c, i) => { const spy = c.spies.includes(i); return !c.what ? 0 : c.what === 'T' ? (spy ? 0 : 1) : spy ? 2 : 0; };
    const rows = () => state.people.map((p) => { const c = V.cur, i = c ? c.ids.indexOf(p.id) : -1; return { id: p.id, name: p.name, team: 0, score: (V.base[p.id] || 0) + (i < 0 ? 0 : gain(c, i)) }; });
    function close() { const c = V.cur; if (c) c.ids.forEach((id, i) => { const g = gain(c, i); if (g) V.base[id] = (V.base[id] || 0) + g; }); V.cur = null; }
    function begin() {
      const all = state.people, own = E.pairs(P.own).ok; if (all.length < E.MIN || !ready()) return; close();
      /* more than 20 in the room: those who have played least go first */
      const team = all.map((p, i) => [V.played[p.id] || 0, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, E.MAX).map((x) => all[x[1]]).sort((a, b) => all.indexOf(a) - all.indexOf(b)), n = team.length, names = [];
      team.forEach((p) => { let x = p.name.slice(0, 40), k = 2; while (names.includes(x)) x = p.name.slice(0, 40) + ' ' + k++; names.push(x); });
      /* two separate draws: the order is public, so the spies must not follow from it */
      const draw1 = () => E.round({ seed: crypto.getRandomValues(new Uint32Array(1))[0], packs: P.packs, spies: spies(n), names, own }, 1), tag = (x) => (x.pack === E.PACKS ? 'o' + own[x.pair].join() : x.pack + ':' + x.pair); let x = draw1(), k = 0; while (V.used.includes(tag(x)) && k++ < 400) x = draw1(); if (k > 400) V.used = []; V.used.push(tag(x));
      const ref = (s) => (x.pack === E.PACKS ? { p: x.pack, w: own[x.pair][s] } : { p: x.pack, i: x.pair, s }); V.r++; team.forEach((p) => { V.played[p.id] = (V.played[p.id] || 0) + 1; });
      V.cur = { r: V.r, ids: team.map((p) => p.id), names, order: draw1().order, spies: x.spies, a: ref(x.team), b: P.none ? null : ref(1 - x.team), laps: laps(n), end: P.mins ? EDUCloud.now() + P.mins * 60000 : 0, ph: 'talk', t: 1, only: null, out: -1, votes: [], what: null, at: 0, shut: false, words: false }; set.open = false; send(true); scrollTop();
    }
    const scrollTop = () => { if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView(); };
    function tally(c) { const got = {}; state.sent.forEach((x) => { const i = c.ids.indexOf(x.id); if (x.k === vkey(c) && i >= 0 && int(x.v, 0, c.names.length - 1, -1) >= 0 && x.v !== i && (!c.only || c.only.includes(x.v))) got[i] = x.v; }); return Object.keys(got).map((i) => [Number(i), got[i]]); }
    const step = (f) => { f(V.cur); send(); scrollTop(); }, local = (f) => { f(V.cur); save(); draw(true); }, stopBtn = () => btn('live-stop', 'l_stop', 'btn-sm btn-ghost', () => sure(t('l_stop'), t('l_stop_q'), t('l_stop'), () => { V.cur = null; send(); }));
    const startBtn = () => { const b = btn('live-go', 'l_start', 'btn-primary btn-lg', begin, { n: F(V.r + 1) }); b.disabled = state.people.length < E.MIN || !ready(); return b; };
    const notes = () => (!state.room.live ? [] : [state.people.length < E.MIN ? el('p', { class: 'callout', id: 'live-few', text: t('l_few', { n: F(state.people.length) }) }) : state.people.length > E.MAX ? el('p', { class: 'callout', id: 'live-many', text: t('l_many', { n: F(state.people.length) }) }) : null, ready() ? null : el('p', { class: 'callout danger', text: t('e_words') }), startBtn(), el('p', { class: 'muted small', id: 'live-names', text: '👥 ' + t('l_names') }), el('p', { class: 'muted small', text: '📱 ' + t('l_host') })].filter(Boolean));
    const body = {
      off: () => [el('span', { class: 'face', 'aria-hidden': 'true', text: '🕵️' }), ...notes()],
      talk(c) {
        const n = c.names.length, on = c.at < n * c.laps, j = c.at % n, nxt = c.at + 1 < n * c.laps ? c.order[(j + 1) % n] : -1, back = btn('back', 'previous', '', () => local((c) => { c.at--; })), next = on ? btn('next', nxt < 0 ? 'go_talk' : 'next_p', '', () => local((c) => { c.at++; })) : null; back.disabled = !c.at;
        return [...(on ? [el('p', { class: 'kick', text: t('lap_of', { n: F(Math.floor(c.at / n) + 1), m: F(c.laps) }) + ' · ' + t('now') }), el('h2', { tabindex: '-1', class: 'who', id: 'speaker' }, nm(c.names[c.order[j]], 'span')), nxt >= 0 ? line('p', 'then', { name: c.names[nxt] }, { class: 'kick' }) : null] : [el('h2', { tabindex: '-1', text: '🕵️ ' + t('talk_h') }), el('p', { text: t('talk_p') })]), el('div', { class: 'acts' }, back, next), turns(c.names, c.order, on ? j : -1, -1),
          el('div', { class: 'acts' }, btn('live-vote', 'go_vote', 'btn-primary btn-lg', () => step((c) => { c.ph = 'vote'; }))), el('div', { class: 'acts' }, btn('live-cards', 'l_cards', 'btn-sm btn-ghost', () => send(true)), stopBtn())];
      },
      vote(c) {
        const v = tally(c), here = c.ids.map((id, i) => i).filter((i) => state.people.some((p) => p.id === c.ids[i])), miss = here.filter((i) => !v.some((x) => x[0] === i)), m = v.length + miss.length, sum = c.names.map((_, i) => v.filter((x) => x[1] === i).length), max = Math.max(...sum), top = sum.map((x, i) => (x === max ? i : -1)).filter((i) => i >= 0);
        const over = (i) => step((c) => { c.votes = v; c.out = i; c.words = false; if (i >= 0 && c.spies.includes(i)) c.ph = 'guess'; else { c.what = 'F'; c.ph = 'end'; } }), back = btn('back', 'previous', '', () => local((c) => { c.shut = false; }));
        if (c.shut && v.length) return top.length === 1 ? [el('span', { class: 'face', 'aria-hidden': 'true', text: '🥁' }), line('p', 'voted', { name: c.names[top[0]] }, { class: 'kick' }), line('h2', 'is_spy', { name: c.names[top[0]] }, { tabindex: '-1' }), el('div', { class: 'acts' }, back, btn('reveal', 'reveal', 'btn-primary btn-lg', () => over(top[0])))]
          : [el('h2', { tabindex: '-1', text: '🗳️ ' + t('vote_h') }), el('p', { class: 'callout warning', id: 'tie' }, t('tie') + ' ', nm(top.map((i) => c.names[i]).join(', '), 'bdi')), el('div', { class: 'acts' }, back, btn('revote', 'revote', 'btn-primary', () => step((c) => { c.t++; c.only = top; c.shut = false; })), btn('nobody', 'nobody', '', () => over(-1)))];
        const b = btn('live-shut', 'l_close', 'btn-primary btn-lg', () => local((c) => { c.shut = true; })); b.disabled = !v.length;
        return [el('h2', { tabindex: '-1', text: '🗳️ ' + t('vote_h') }), c.only ? el('p', { class: 'callout warning' }, t('revote') + ': ', nm(c.only.map((i) => c.names[i]).join(', '), 'bdi')) : null, el('p', { class: 'lv-num', id: 'sum', 'aria-live': 'polite', text: t('votes_n', { n: F(v.length), m: F(m) }) }), miss.length ? line('p', 'l_miss', { names: miss.map((i) => c.names[i]).join(', ') }, { class: 'kick', id: 'miss' }) : null, b, el('p', { class: 'muted small', text: t('l_show') }), el('div', { class: 'acts' }, stopBtn())];
      },
      guess(c) {
        const name = c.names[c.out], say = (w) => step((c) => { c.what = w; c.ph = 'end'; });
        if (!c.words) return [el('span', { class: 'face in', 'aria-hidden': 'true', text: '🕵️' }), line('h2', 'yes_spy', { name }, { tabindex: '-1', id: 'found' }), line('p', 'guess_p', { name }), btn('words', 'show_w', 'btn-primary btn-lg', () => local((c) => { c.words = true; }))];
        return [el('div', { class: 'words' }, wordBox('team_w', c.a), wordBox('spy_w', c.b, 'sp')), line('h2', 'guess_q', { name }, { tabindex: '-1' }), el('div', { class: 'acts' }, btn('g-yes', 'yes', 'btn-lg', () => say('G')), btn('g-no', 'no', 'btn-lg', () => say('T')))];
      },
      end: (c) => ending({ n: c.names, out: c.out, w: c.what, spies: c.spies, a: c.a, b: c.b, votes: c.votes }).concat(c.what !== 'F' ? btn('undo', 'previous', 'btn-sm btn-ghost', () => step((c) => { c.what = null; c.words = true; c.ph = 'guess'; })) : [], notes())
    };
    function settings() {
      const one = picker(() => { drawnSet = ''; draw(); }), n = people(), k = EDU.lang + '|' + E.maxSpies(n) + spies(Math.max(3, n)) + laps(n), id = document.activeElement && set.contains(document.activeElement) ? document.activeElement.id : ''; if (k === drawnSet) return;
      set.firstChild.textContent = '⚙️ ' + t('settings'); if (!drawnSet || drawnSet.slice(0, 2) !== k.slice(0, 2)) words.replaceChildren(...wordSet(one, () => draw())); drawnSet = k;
      counts.replaceChildren(...countSet(one, n), h('l_min'), group('l_min', ...[0, 3, 5, 8, 10, 15].map((m) => one('mins-' + m, P.mins === m, m ? t('min_n', { n: F(m) }) : t('off'), () => { P.mins = m; })))); if (id && id !== 'own' && $(id)) $(id).focus({ preventScroll: true });
    }
    function draw(first) {
      if (!state) return; const c = V.cur, ph = c ? c.ph : 'off', open = state.room.live, idle = ph === 'off' || ph === 'end', k = JSON.stringify([ph, V.r, EDU.lang, open, lost, c && [c.t, c.at, c.shut, c.words, c.what], idle ? [state.people.length, !!ready()] : ph === 'vote' ? [state.sent.filter((x) => x.k === vkey(c)).map((x) => x.id), state.people.map((p) => p.id)] : 0]);
      if (k !== drawn) {
        drawn = k; const old = stage.contains(document.activeElement) ? document.activeElement.id : '', full = btn('full', 'fullscreen', 'btn-sm', () => EDU.fullscreen()); stage.classList.toggle('tight', !!c && c.names.length > 10);
        stage.replaceChildren(el('div', { class: 'lv-top' }, el('span', { class: 'rn', id: 'round', text: t('round_n', { n: F(c ? c.r : V.r + 1) }) }), ph === 'talk' || ph === 'vote' ? clockBox() : '', full), lost ? el('div', { class: 'callout danger', id: 'live-lost' }, ui.tr('not_sent') + ' ', el('button', { type: 'button', class: 'btn btn-sm', id: 'live-retry', text: EDULive.word('live_retry'), onclick: () => send(true) })) : '', ...body[ph](c).filter(Boolean));
        const same = old && stage.querySelector('#' + old), h2 = stage.querySelector('h2[tabindex]'); if (same && !same.disabled) same.focus({ preventScroll: true }); else if ((first || old) && h2) h2.focus({ preventScroll: true });
      }
      stage.hidden = ph === 'off' && !open; set.hidden = !idle || !open; if (!set.hidden) settings(); live.tick();
      if (V.shown) { const list = rows(); api.publish(list, null, 'sum'); score.replaceChildren(state.hidden ? el('p', { class: 'callout', id: 'live-hidden', text: ui.tr('hidden_mine') }) : list.length ? ui.table(list, null, 'sum') : '', el('p', { class: 'muted small', style: { marginTop: '8px' }, text: t('points_p') })); } else score.replaceChildren();
    }
    live.tick = () => { if (!state) return; const c = V.cur; if (c && (c.ph === 'talk' || c.ph === 'vote')) runClock(c.end); const no = Date.now() - sentAt > 6000 && sign(room()) !== sign(pub()); if (no !== lost) { lost = no; draw(); } };
    live.again = () => { drawn = drawnSet = ''; head.replaceChildren(EDULive.head(out)); }; live.again(); view.replaceChildren(head, place);
    live.ui = ui.host(place, {
      slug: 'find-the-spy', title: () => t('app_title'), teams: () => null, make: () => { V = { r: 0, base: {}, played: {}, used: [], shown: false, cur: null }; save(); return { pub: pub(), ask: [] }; }, onClose: () => { state = null; drawn = drawnSet = ''; store.remove('lv'); V = loadV(); },
      /* read again each time: the page may be open in two tabs */
      onState: (x, a, box) => { state = x; api = a; V = loadV(); V.r = Math.max(V.r, int(room().r, 0, 99999, 0)); if (!box.contains(stage)) { drawn = drawnSet = ''; set.open = !V.r; box.replaceChildren(el('div', { class: 'game' }, stage, score, set)); } draw(); }
    });
  }

  /* ---------- a person in the room ---------- */
  function readPub(x) {
    x = obj(x); const n = Array.isArray(x.n) ? x.n.slice(0, E.MAX).map((s) => String(s).slice(0, 44)) : [], N = n.length, r = int(x.r, 1, 99999, 0); if (!r || N < E.MIN || !['talk', 'vote', 'guess', 'end'].includes(x.ph)) return { r, ph: 'off' };
    const o = ints(x.o, N), p = { r, ph: x.ph, t: int(x.t, 1, 99, 1), n, o: o.length === N ? o : n.map((_, i) => i), none: x.none === true, s: int(x.s, 1, 3, 1), laps: int(x.laps, 1, 3, 1), end: Number(x.end) > 0 ? Number(x.end) : 0, only: Array.isArray(x.only) ? ints(x.only, N) : null, out: int(x.out, 0, N - 1, -1) };
    if (p.ph === 'guess' && p.out < 0) return { r, ph: 'off' }; if (p.ph === 'end') { Object.assign(p, { w: of(x.w, ['T', 'F', 'G'], 'F'), spies: ints(x.spies, N), a: refOk(x.a), b: refOk(x.b), votes: (Array.isArray(x.votes) ? x.votes : []).filter((v) => Array.isArray(v) && ints(v, N).length === 2) }); if (!p.a) return { r, ph: 'off' }; } return p;
  }
  function readCard(x, p) { x = obj(x); if (p.ph === 'off' || x.r !== p.r || int(x.k, 0, p.n.length - 1, -1) < 0) return null; const c = refOk(x.c); return x.spy === 1 && int(x.p, 0, E.PACKS, -1) >= 0 ? { k: x.k, spy: true, p: x.p } : c ? { k: x.k, c } : null; }
  function livePerson(view) {
    const ui = window.EDURoomUI, place = el('div'), top = el('div'), body = el('div'), score = el('div'), page = el('div', { class: 'me' }, top, body); let state = null, api = null, key = '', cardKey = '', since = [0, 0], pick = { key: '', i: -1 }, busy = false, bad = false;
    const face = (e) => el('span', { class: 'face', 'aria-hidden': 'true', text: e }), info = (...x) => el('section', { class: 'stage' }, ...x.filter(Boolean)), wait = () => (state.room.live ? el('p', { class: 'kick', id: 'live-wait', text: t('l_wait') }) : null);
    const titled = (p, clock) => el('div', { class: 'lv-top' }, el('span', { class: 'rn', id: 'pround', text: t('round_n', { n: F(p.r) }) }), clock ? clockBox() : '');
    function vote(p, c) {
      const k = vkey(p), mine = int(state.sent[k], 0, p.n.length - 1, -1); if (mine >= 0) return info(titled(p, true), face('✅'), el('h2', { tabindex: '-1', id: 'voted' }, line('span', 'l_voted', { name: p.n[mine] })), el('p', { class: 'kick', text: ui.tr('wait') }));
      const go = btn('send-vote', 'l_send', 'btn-primary big', () => { if (busy || pick.i < 0) return; busy = true; bad = false; draw(); api.send(k, pick.i).then(() => { busy = false; draw(); }, () => { busy = false; bad = true; draw(); }); }); go.disabled = busy || pick.i < 0 || !state.room.live; if (busy) go.textContent = ui.tr('sending');
      return info(titled(p, true), el('h2', { tabindex: '-1', text: '🗳️ ' + t('vote_h') }), p.only ? el('p', { class: 'callout warning', text: '⚖️ ' + t('revote') }) : null, el('p', { text: t('l_pick') }),
        el('ul', { class: 'pick', id: 'pick' }, ...(p.only || p.n.map((_, i) => i)).filter((i) => i !== c.k).map((i) => el('li', {}, el('button', { type: 'button', class: 'opt', id: 'p' + i, disabled: busy || null, 'aria-pressed': String(pick.i === i), onclick: () => { pick.i = i; draw(); } }, nm(p.n[i], 'span'))))), bad ? el('p', { class: 'callout danger', id: 'vote-bad', role: 'alert', text: ui.tr('not_sent') }) : null, go, el('p', { class: 'muted small', text: t('l_show') }));
    }
    const order = (p, c) => el('section', { class: 'card stack' }, el('h2', { text: t('order_h') }), c ? el('p', { id: 'turn', text: t('turn_at', { n: F(p.o.indexOf(c.k) + 1), m: F(p.n.length) }) }) : null, turns(p.n, p.o, -1, c ? c.k : -1), el('p', { class: 'muted small', text: t('laps_l', { n: F(p.laps) }) + ' · ' + t('spies_h') + ': ' + F(p.s) }));
    function draw() {
      if (!state || !state.me) return; const p = readPub(state.room.pub), c = readCard(state.card, p); if (since[0] !== p.r) since = [p.r, Date.now()]; if (p.ph === 'vote' && pick.key !== vkey(p)) { pick = { key: vkey(p), i: -1 }; bad = false; }
      const soon = p.ph !== 'off' && !c && Date.now() - since[1] < 1500, playing = c && p.ph !== 'end', ck = playing ? [p.r, EDU.lang, JSON.stringify(c)].join() : '', k = [EDU.lang, p.r, p.ph, p.t, !!c, soon, state.room.live, busy, bad, pick.i, p.ph === 'vote' ? state.sent[vkey(p)] : ''].join();
      if (ck !== cardKey) { cardKey = ck; if (secret.close) secret.close(); secret.close = null; top.replaceChildren(playing ? el('section', { class: 'stage', id: 'my-card' }, line('h2', 'card_for', { name: p.n[c.k] }, { id: 'mine' }), secret(() => (c.spy ? noWord(c.p) : aWord(refWord(c.c), refEn(c.c), c.c.p, p.none))), el('p', { class: 'muted small', text: t('secret') })) : ''); }
      if (k !== key) {
        const was = key.split(',').slice(0, 4).join(), old = body.contains(document.activeElement) ? document.activeElement.id : '', fresh = was !== k.split(',').slice(0, 4).join(); key = k; page.classList.toggle('voting', p.ph === 'vote'); page.classList.toggle('tight', p.ph !== 'off' && p.n.length > 10);
        body.replaceChildren(...(p.ph === 'off' ? [info(face('🕵️'), el('h2', { tabindex: '-1', id: 'lobby', text: ui.tr(state.room.live ? 'wait' : 'ended') }), wait(), state.room.live ? el('p', { class: 'muted small', text: '👥 ' + t('l_names') }) : null)] : p.ph === 'end' ? [info(titled(p), ...ending(p), wait())] : p.ph === 'guess' ? [info(titled(p), face('🕵️'), line('h2', 'yes_spy', { name: p.n[p.out] }, { tabindex: '-1', id: 'found' }), line('p', 'guess_p', { name: p.n[p.out] }))]
          : soon ? [info(el('p', { text: '…' }))] : !c ? [info(titled(p, true), face('👀'), el('h2', { tabindex: '-1', id: 'not-in', text: t('l_out') })), order(p, null)] : p.ph === 'vote' ? [vote(p, c)] : [el('div', { class: 'stack' }, info(titled(p, true), el('p', { text: t('hint_rule') })), order(p, c))]));
        const same = old && body.querySelector('#' + old), h2 = body.querySelector('h2[tabindex]'); if (same && !same.disabled) same.focus({ preventScroll: true }); else if (old && h2) h2.focus({ preventScroll: true }); if (fresh && was) scrollTo(0, 0);
      }
      runClock(p.end); const r = state.room; score.replaceChildren(p.r && (r.board || typeof state.own === 'number' || r.show === 'none') ? ui.scores(r, state.me, state.own) : '', p.ph === 'end' && r.show !== 'none' ? el('p', { class: 'muted small', style: { marginTop: '8px' }, text: t('points_p') }) : '');
    }
    live.tick = () => { if (!state) return; const p = obj(state.room.pub); runClock(Number(p.end) > 0 ? Number(p.end) : 0); if (/true/.test(key.split(',')[5])) draw(); }; live.again = () => { key = cardKey = ''; }; view.replaceChildren(place);
    live.ui = ui.player(place, { slug: 'find-the-spy', title: () => t('app_title'), onState: (x, a, box) => { state = x; api = a; if (!box.contains(page)) { key = cardKey = ''; box.replaceChildren(page, score); } draw(); } });
  }


  /* ---------- draw the page; first = go to the heading of the new step ---------- */
  function show(first) {
    if (EDULive.code() || (store.get('live', false) === true && EDULive.on && !/^#[gp]=/.test(location.hash))) { if (!live) openLive(); return; } leaveLive();
    const old = document.activeElement && document.activeElement.id; if (secret.close) secret.close(); secret.close = null; G = read(); const on = !!G || !!S; $('home').hidden = on; $('view').hidden = !on; if (!G && !S) { $('view').replaceChildren(); setup(); return; }
    $('view').replaceChildren(G ? player() : host()); tick(); if (!first && !old) return; const keepIt = old && !first && $(old), head = $('view').querySelector('h2[tabindex]');
    if (hints.typed && $('hint')) $('hint').focus({ preventScroll: true }); else if (keepIt && !keepIt.disabled) keepIt.focus({ preventScroll: true }); else if (first && old === 'next' && $('next')) $('next').focus({ preventScroll: true }); else if (first && head) head.focus({ preventScroll: true }); hints.typed = false; if (first && $('view').getBoundingClientRect().top < -40) scrollTo(0, 0);
  }
  addEventListener('hashchange', () => { leaveLive(); show(true); }); addEventListener('popstate', () => { if (!!read() !== !!G) show(true); }); EDU.onLang(() => { if (err.last) err(...err.last); if (live) live.again(); show(); }); show();
  window.__appTest = { s: () => S, g: () => G, link, engine: E, p: P, live: () => live };
})();
