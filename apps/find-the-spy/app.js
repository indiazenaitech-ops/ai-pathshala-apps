/* Find the Spy (apps/find-the-spy). The host's page runs the talk; every player's page works out its own card from the link (engine.js).
   There is no server: names, settings and points stay in EDU.store('find-the-spy') and in the part of the link after the #.
   The host's page never holds the word or the spy before "Show the result"; a player's page only ever holds that player's own word. */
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
  const p0 = obj(store.get('p', null)), P = { names: String(typeof p0.names === 'string' ? p0.names : '').slice(0, 8000), packs: int(p0.packs, 0, E.ALL, E.ALL), none: p0.none === true, spies: int(p0.spies, 0, 3, 0), laps: int(p0.laps, 0, 3, 0), rounds: of(p0.rounds, [1, 3, 5, 10], 3), hint: of(p0.hint, [0, 15, 30], 30), talk: int(p0.talk, 1, 5, 2), own: String(typeof p0.own === 'string' ? p0.own : '').slice(0, 1500), way: of(p0.way, ['link', 'each', 'pass'], 'link') };
  const keepP = () => store.set('p', P), laps = (n) => P.laps || (n <= 8 ? 2 : 1), spies = (n) => (P.spies ? Math.min(P.spies, E.maxSpies(n)) : E.autoSpies(n));

  /* ---------- the game that is being played (host) ---------- */
  function loadS() {
    const s = obj(store.get('s', null)), g = E.decode(s.a); if (!g) return null; const n = g.names.length, what = {}; Object.keys(obj(s.what)).forEach((r) => { if (int(Number(r), 1, E.MAXROUND, 0) && 'TFG'.includes(s.what[r]) && s.what[r].length === 1) what[r] = s.what[r]; });
    const list = (x, f) => Array.from({ length: n }, (_, i) => f((Array.isArray(x) ? x : [])[i])), r = int(s.r, 1, E.MAXROUND, 1), tm = obj(s.tm), base = {}; Object.keys(obj(s.base)).forEach((k) => { if (g.names.includes(k)) base[k] = int(s.base[k], 0, 9999, 0); });
    return { g, a: s.a, r, ph: of(s.ph, PH, 'cards'), at: int(s.at, 0, g.laps * n - 1, 0), pass: int(s.pass, 0, n, 0), hints: list(s.hints, (h) => (Array.isArray(h) ? h : []).slice(0, 3).map((x) => E.tidy(x, 40))), votes: list(s.votes, (v) => int(v, 0, n, 0)), only: Array.isArray(s.only) ? s.only.filter((i) => int(i, 0, n - 1, -1) >= 0) : null, out: int(s.out, -1, n - 1, null), shown: s.shown === true, words: s.words === true, what, base, end: int(s.end, 1, E.MAXROUND, 3), sent: list(s.sent, (x) => x === true), tm: { left: Number(tm.left) >= 0 ? Number(tm.left) : 0, all: Number(tm.all) || 0, on: tm.on === true, t0: Number(tm.t0) || 0 } };
  }
  let S = loadS(), change = null; const keep = () => (S ? store.set('s', Object.assign({}, S, { g: undefined })) : store.remove('s'));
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
  setInterval(tick, 250);

  /* ---------- the secret card: only while it is held (or for 5 seconds) is the word on the page ---------- */
  function secret(g, r, i, seen) {
    const box = el('button', { type: 'button', class: 'hold', id: 'card', 'aria-live': 'polite' }), wrap = el('div', { class: 'me', style: { width: '100%', justifyItems: 'center' } }); let open = false, timeout = 0;
    const close = () => { clearTimeout(timeout); open = false; box.classList.remove('open'); box.replaceChildren(el('span', { class: 'face', 'aria-hidden': 'true', text: '🤫' }), el('span', { class: 'cover', text: t('hold') })); };
    const reveal = () => {
      if (open) return; open = true; const x = E.round(g, r), spy = x.spies.includes(i); box.classList.add('open');
      if (spy && g.none) box.replaceChildren(el('span', { class: 'face', 'aria-hidden': 'true', text: '🕵️' }), el('span', { class: 'w', text: t('you_spy') }), el('span', { class: 't2', text: t('you_spy_p') }), el('span', { class: 't', text: t('topic', { x: t(PACK[x.pack]) }) }));
      else { const side = spy ? 1 - x.team : x.team, en = inEn(x, side); box.replaceChildren(...[el('span', { class: 't', text: t('your_word') }), nm(word(g, x, side), 'span', 'w'), en ? nm(en, 'span', 't') : null, el('span', { class: 't', text: t('topic', { x: t(PACK[x.pack]) }) }), el('span', { class: 't2', text: t(g.none ? 'not_spy' : 'maybe') })].filter(Boolean)); }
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
    return el('div', { class: 'me presenting' }, el('section', { class: 'stage' }, el('div', { class: 'rbig', id: 'pround', text: t('round_n', { n: F(G.r) }) }), line('h2', 'card_for', { name: g.names[G.i] }, { tabindex: '-1', id: 'mine' }), secret(g, G.r, G.i), el('p', { class: 'muted small', text: t('secret') })),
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
      if (S.pass >= n) out.push(el('span', { class: 'face', 'aria-hidden': 'true', text: '✅' }), el('h2', { tabindex: '-1', text: t('pass_all') }), start); else if (cards.open === S.r + ':' + S.pass) { const next = btn('passon', 'pass_on', 'btn-primary btn-lg', () => { cards.open = ''; S.pass++; keep(); show(true); }); next.disabled = true; out.push(line('h2', 'card_for', { name: g.names[S.pass] }, { tabindex: '-1' }), secret(g, S.r, S.pass, () => { next.disabled = false; }), next); }
      else out.push(el('p', { class: 'kick', dir: 'ltr', text: F(S.pass + 1) + ' / ' + F(n) }), line('h2', 'pass_to', { name: g.names[S.pass] }, { tabindex: '-1' }), el('p', { text: t('pass_p') }), el('button', { type: 'button', class: 'btn btn-primary btn-lg', id: 'iam', onclick: () => { cards.open = S.r + ':' + S.pass; show(true); } }, line('span', 'i_am', { name: g.names[S.pass] })));
    }
    return out;
  }
  /* one phone: somebody has forgotten the word */
  function peek() { let done; const list = el('ul', { class: 'pick' }, ...S.g.names.map((n, i) => el('li', {}, el('button', { type: 'button', class: 'btn', onclick: () => box.replaceChildren(line('p', 'card_for', { name: n }), secret(S.g, S.r, i), btn('m-ok', 'close', 'btn-primary', () => done())) }, nm(n))))), box = el('div', { class: 'stack' }, list); done = EDU.modal(box, { title: t('see_again'), onClose: () => { if (secret.close) secret.close(); } }); }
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
  function setup() {
    const c = C[EDU.lang] || C.en, n = E.names(P.names).length, h = (k) => el('h3', { text: t(k) }), one = (id, on, text, act, off) => el('button', { type: 'button', class: 'opt', id, 'aria-pressed': String(on), disabled: off || null, text, onclick: () => { act(); keepP(); err(); setup(); } }), group = (k, ...b) => el('div', { class: 'opts', role: 'group', 'aria-label': t(k) }, ...b), old = document.activeElement && document.activeElement.id;
    $('deal').replaceChildren(...[0, 0, 1, 0].map((s, i) => el('div', { class: s ? 'odd' : '' }, el('span', { text: s ? '🕵️' : ['🙂', '😀', '', '😄'][i] }), c[0][0][s]))); $('count').textContent = n ? t('players_n', { n: F(n) }) : ''; const eg = { a: c[0][0][0], b: c[0][0][1] }, own = E.pairs(P.own), box = $('set');
    const mode = (id, on, k, v) => { const b = one(id, on, t(k), () => { P.none = v; }); b.append(el('small', { text: t(k + '_p', eg) })); return b; };
    const ta = el('textarea', { id: 'own', class: 'no-i18n', maxlength: '1500', spellcheck: 'false', dir: 'auto', placeholder: t('own_ph'), 'aria-label': t('own_h') }), bad = el('p', { class: 'small', id: 'own-n' }), check = () => { const x = E.pairs(P.own); bad.textContent = [x.ok.length ? t('own_n', { n: F(x.ok.length) }) : '', x.bad.length ? t('own_bad') + ' ' + x.bad.join(' | ') : ''].filter(Boolean).join(' '); }; ta.value = P.own; ta.oninput = () => { P.own = ta.value; keepP(); err(); check(); }; check();
    const wasOpen = $('own-d') ? $('own-d').open : own.ok.length > 0, d = el('details', { id: 'own-d', style: { marginTop: '14px' } }, el('summary', { style: { fontWeight: 700, cursor: 'pointer', minHeight: '30px' }, text: t('own_h') }), el('p', { class: 'muted small', text: t('own_p') }), ta, bad); d.open = wasOpen; const sp = spies(Math.max(3, n)), lp = laps(n), ms = n ? E.maxSpies(n) : 3;
    box.replaceChildren(h('mode_h'), el('div', { class: 'modes', role: 'group', 'aria-label': t('mode_h') }, mode('mode-close', !P.none, 'm_close', false), mode('mode-none', P.none, 'm_none', true)),
      h('topics_h'), group('topics_h', ...PACK.slice(0, 6).map((k, i) => one('pack-' + i, !!(P.packs & (1 << i)), ICON[i] + ' ' + t(k), () => { P.packs ^= 1 << i; }))), d,
      h('spies_h'), group('spies_h', ...[1, 2, 3].map((k) => one('spies-' + k, sp === k, F(k), () => { P.spies = k; }, k > ms))), h('laps_h'), group('laps_h', ...[1, 2, 3].map((k) => one('laps-' + k, lp === k, F(k), () => { P.laps = k; }))),
      h('rounds_h'), group('rounds_h', ...[1, 3, 5, 10].map((k) => one('rounds-' + k, P.rounds === k, F(k), () => { P.rounds = k; }))), h('hint_t'), group('hint_t', ...[0, 15, 30].map((k) => one('hint-' + k, P.hint === k, k ? t('sec_n', { n: F(k) }) : t('off'), () => { P.hint = k; }))), h('talk_t'), group('talk_t', ...[1, 2, 3, 4, 5].map((k) => one('talk-' + k, P.talk === k, t('min_n', { n: F(k) }), () => { P.talk = k; }))),
      el('p', { class: 'muted small', style: { marginTop: '16px' }, text: '🔒 ' + t('saved_local') }), btn('reset', 'reset', 'btn-sm btn-danger', () => { if (!confirm(t('confirm_reset'))) return; Object.assign(P, { names: '', packs: E.ALL, none: false, spies: 0, laps: 0, rounds: 3, hint: 30, talk: 2, own: '', way: 'link' }); change = null; store.remove('c'); store.remove('p'); $('names').value = ''; err(); setup(); }));
    if (old && old !== 'names' && $(old)) $(old).focus({ preventScroll: true });
  }
  $('names').value = P.names; $('names').oninput = () => { P.names = $('names').value; keepP(); err(); setup(); }; $('form').onsubmit = (e) => { e.preventDefault(); start(); }; $('sample').onclick = () => { $('names').value = P.names = t('sample_names').split(/[,،]\s*/).join('\n'); keepP(); err(); setup(); };

  /* ---------- draw the page; first = go to the heading of the new step ---------- */
  function show(first) {
    const old = document.activeElement && document.activeElement.id; if (secret.close) secret.close(); secret.close = null; G = read(); const on = !!G || !!S; $('home').hidden = on; $('view').hidden = !on; if (!G && !S) { $('view').replaceChildren(); setup(); return; }
    $('view').replaceChildren(G ? player() : host()); tick(); if (!first && !old) return; const keepIt = old && !first && $(old), head = $('view').querySelector('h2[tabindex]');
    if (hints.typed && $('hint')) $('hint').focus({ preventScroll: true }); else if (keepIt && !keepIt.disabled) keepIt.focus({ preventScroll: true }); else if (first && old === 'next' && $('next')) $('next').focus({ preventScroll: true }); else if (first && head) head.focus({ preventScroll: true }); hints.typed = false; if (first && $('view').getBoundingClientRect().top < -40) scrollTo(0, 0);
  }
  addEventListener('hashchange', () => show(true)); addEventListener('popstate', () => { if (!!read() !== !!G) show(true); }); EDU.onLang(() => { if (err.last) err(...err.last); show(); }); show();
  window.__appTest = { s: () => S, g: () => G, link, engine: E, p: P };
})();
