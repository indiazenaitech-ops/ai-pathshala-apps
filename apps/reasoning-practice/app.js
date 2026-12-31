/* Reasoning and Aptitude Practice (apps/reasoning-practice): the page. engine.js makes the questions, words.js writes them, draw.js draws them. Nothing leaves this device. */
(function () {
  'use strict';
  const R = window.RSN, W = window.RSN_TEXT, draw = window.RSN_DRAW, store = EDU.store('reasoning-practice'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), byId = (id, go) => { $(id).onclick = go; };
  EDU.init({ slug: 'reasoning-practice', title: 'app_title' });
  const LAST = 20, LEVELS = ['lvl_easy', 'lvl_medium', 'lvl_hard'], ABC = ['a', 'b', 'c', 'd'], COUNTS = [10, 20, 25, 50, 100], TIMES = [0, 5, 10, 15, 20, 30, 45, 60, 90, 120], PLUS = [1, 2, 3, 4, 5], MINUS = [[0, '0'], [0.25, '0.25'], [1 / 3, '1/3'], [0.5, '0.5'], [1, '1'], [2, '2']], SHEETS = [10, 20, 30, 40, 50];
  const GROUPS = { all: R.TOPICS, rea: R.REASONING, apt: R.NUMBERS };

  /* ---- what is remembered, cleaned when it is read; of a question only its kind, level and seed are kept, the engine makes the rest again ---- */
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), pick = (v, list, d) => (list.includes(v) ? v : d), int = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d), arr = (v) => (Array.isArray(v) ? v : []);
  const SEED = 2147483646, seedNow = () => 1 + Math.floor(Math.random() * SEED), CHOICE = ['all', 'weak', 'rea', 'apt', ...R.TOPICS], one = (k, lv, seed) => { if (!R.KINDS[k] || !R.KINDS[k][1].includes(lv) || !int(seed, 1, SEED, 0)) return null; try { return R.make(k, lv, seed); } catch (e) { return null; } };
  const topicsOf = (v) => { const l = arr(v).filter((x) => R.TOPICS.includes(x)); return l.length ? R.TOPICS.filter((x) => l.includes(x)) : R.TOPICS.slice(); };
  const code = (v) => { v = obj(v); return { seed: int(v.seed, 1, SEED, 0), n: pick(v.n, COUNTS, 20), min: pick(v.min, TIMES, 20), plus: pick(v.plus, PLUS, 1), minus: int(v.minus, 0, MINUS.length - 1, 1), lv: int(v.lv, 0, 2, 1), topics: topicsOf(v.topics) }; };
  const answers = (v, n) => Array.from({ length: n }, (_, i) => int(arr(v)[i], 0, 3, -1));
  const o = obj(store.get('s', null)), S = {
    view: pick(o.view, ['mode_practice', 'v_test', 'v_prog', 'v_print'], 'mode_practice'), topic: pick(o.topic, CHOICE, 'all'), lv: int(o.lv, 0, 2, 0), q: null, i: int(o.i, 0, 1e9, 0),
    hist: {}, redo: arr(o.redo).map(obj).filter((x) => R.KINDS[x.k] && R.KINDS[x.k][1].includes(x.lv) && Number.isInteger(x.due)).slice(0, 12).map((x) => ({ k: x.k, lv: x.lv, due: x.due })),
    set: null, run: null, res: null, tests: arr(o.tests).map(obj).filter((x) => x.at > 0 && x.at < 8e15 && Math.abs(x.score) <= 500 && int(x.n, 1, 100, 0) && int(x.plus, 1, 5, 0) && Number.isInteger(x.ok)).slice(-20).map((x) => ({ at: x.at, score: x.score, n: x.n, plus: x.plus, ok: x.ok, topics: topicsOf(x.topics) })), paper: null
  };
  const clean = (h) => { const out = {}; R.TOPICS.forEach((k) => { const l = arr(obj(h)[k]).filter((x) => x === 0 || x === 1).slice(-LAST); if (l.length) out[k] = l; }); return out; }; S.hist = clean(o.hist);
  { const q = obj(o.q); if (one(q.k, q.lv, q.seed)) S.q = { k: q.k, lv: q.lv, seed: q.seed, pick: int(q.pick, 0, 3, -1), hint: q.hint ? 1 : 0, shown: q.shown ? 1 : 0, again: q.again ? 1 : 0 }; }
  { const s = obj(o.set); S.set = Object.assign(code(s), { topic: pick(s.topic, [...CHOICE, 'own'], 'all') }); if (!S.set.seed) S.set.seed = seedNow(); }
  const testOf = (v) => { v = obj(v); const c = code(v); if (!c.seed || v.v !== R.VERSION || !Number.isFinite(v.start) || v.start <= 0) return null; return Object.assign(c, { v: R.VERSION, start: v.start, at: int(v.at, 0, c.n - 1, 0), ans: answers(v.ans, c.n), flag: Array.from({ length: c.n }, (_, i) => (arr(v.flag)[i] ? 1 : 0)), sec: int(v.sec, 0, 1e7, 0), up: v.up ? 1 : 0 }); };
  S.run = testOf(o.run); S.res = testOf(o.res); { const p = obj(o.paper); S.paper = { n: pick(p.n, SHEETS, 20), topic: pick(p.topic, CHOICE, 'all'), lv: int(p.lv, 0, 2, 0), no: int(p.no, 1, 99999, 0) || 1 + Math.floor(Math.random() * 9999), sol: p.sol ? 1 : 0 }; }
  const keep = () => store.set('s', S);

  /* ---- how things are written ---- */
  const iso = (x) => '\u2066' + x + '\u2069', US = EDU.abroad && EDU.region.c === 'US', tools = { num: (x) => W.minus(Math.round(x * 1000) / 1000), money: (x) => EDU.fmt(x), local: (s) => { s = EDU.local(s); return US ? s.replace(/\b([Mm]et|[Ll]it)res\b/g, '$1ers') : s; }, date: null };
  if (EDU.abroad) tools.date = (y, m, d) => { try { return new Intl.DateTimeFormat(EDU.region.tag, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d))); } catch (e) { return ''; } };
  const seen = new Map(), look = (q) => { const id = [EDU.lang, q.k, q.lv, q.seed].join(); if (!seen.has(id)) { if (seen.size > 400) seen.clear(); seen.set(id, W.view(q, EDU.lang, EDU.lang === 'en' ? tools : Object.assign({}, tools, { date: null }))); } return seen.get(id); };
  const name = (k) => t({ all: 'all_topics', weak: 'weak', rea: 'g_rea', apt: 'g_apt' }[k] || 't_' + k), names = (l) => (l.length === R.TOPICS.length ? t('all_topics') : l.join() === R.REASONING.join() ? t('g_rea') : l.join() === R.NUMBERS.join() ? t('g_apt') : l.map(name).join(EDU.lang === 'ur' ? '، ' : ', '));
  const level = (i) => t(LEVELS[i]), mark = (x) => { const v = Math.round(x * 100) / 100; return iso((v < 0 ? '−' : '') + EDU.fmt(Math.abs(v), { maximumFractionDigits: 2 })); }, clock = (s) => iso(Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));
  const say = (id, text, cls) => { const e = $(id); e.textContent = text; e.classList.toggle('good', cls === 'good'); }, options = (id, list, v) => { $(id).replaceChildren(...list.map((x) => (x.g ? el('optgroup', { label: x.g }, ...x.l.map(([k, w]) => el('option', { value: String(k), text: w }))) : el('option', { value: String(x[0]), text: x[1] })))); $(id).value = String(v); };
  const topicList = (own) => [...(own ? [['own', own]] : []), ['all', name('all')], ['weak', name('weak')], { g: t('g_rea'), l: [['rea', t('g_rea') + ' · ' + t('mode_mixed')], ...R.REASONING.map((k) => [k, name(k)])] }, { g: t('g_apt'), l: [['apt', t('g_apt') + ' · ' + t('mode_mixed')], ...R.NUMBERS.map((k) => [k, name(k)])] }];

  /* ---- weak topics: five answers or more, not all of them right, the three lowest ---- */
  const share = (k) => { const h = S.hist[k]; return h ? h.reduce((a, b) => a + b, 0) / h.length : 0; }, known = () => R.TOPICS.filter((k) => S.hist[k] && S.hist[k].length >= 5), weak = () => known().filter((k) => share(k) < 1).sort((a, b) => share(a) - share(b)).slice(0, 3);
  const pool = (c) => (c === 'weak' ? (weak().length ? weak() : R.TOPICS) : GROUPS[c] || [c]), note = (k, ok) => { const h = (S.hist[k] = S.hist[k] || []); h.push(ok ? 1 : 0); if (h.length > LAST) h.shift(); };

  /* ---- a question on the screen ---- */
  const partOf = (p) => (p.t === 'list' ? el('ul', { class: 'rp-list' }, ...p.l.map((s) => el('li', { text: s }))) : p.t === 'pic' ? draw(p.pic) : el('p', { class: p.t === 'num' ? 'rp-num' : p.t === 'ask' ? 'rp-ask' : '', text: p.s }));
  const answerText = (v, i) => '(' + ABC[i] + ')\u00a0' + (v.opts[i].ltr ? iso(v.opts[i].s.replace(/ /g, '\u00a0')) : v.opts[i].s);
  /* mode: { pick, done, choose } ; choose = a function makes buttons, without it the choices are only shown */
  function card(q, m) {
    const v = look(q), long = Math.max(...v.opts.map((x) => x.s.length)), box = el('div', { class: 'rp-opts' + (long <= 13 ? ' two' : long > 34 ? ' long' : ''), role: 'group', 'aria-label': t('your_answer') }); if (long <= 13) box.dataset.two = '1';
    v.opts.forEach((x, i) => {
      const ok = m.done && i === v.right, no = m.done && i === m.pick && !ok, inner = [el('i', { text: ABC[i], 'aria-hidden': 'true' }), el('span', {}, el('bdi', { class: x.ltr ? 'rp-lat' : '', text: x.s })), ok || no ? el('b', { text: ok ? '✓' : '✗', 'aria-hidden': 'true' }) : null].filter(Boolean), cls = 'rp-opt' + (ok ? ' rp-ok' : no ? ' rp-no' : '');
      box.append(m.choose ? el('button', Object.assign({ type: 'button', class: cls, 'data-i': i, onclick: () => m.choose(i) }, m.done ? { disabled: '' } : m.toggle ? { 'aria-pressed': String(i === m.pick) } : {}), ...inner) : el('div', { class: cls }, ...inner));
    });
    return el('div', { class: 'rp-q' }, ...v.parts.map(partOf), box);
  }
  /* two choices side by side only while every word fits into its button */
  const fit = (box) => { const b = box.querySelector('.rp-opts[data-two]'); if (!b || !b.offsetWidth) return; b.classList.add('two', 'rp-probe'); const cut = [...b.querySelectorAll('.rp-opt > span')].some((x) => x.scrollWidth > x.clientWidth + 1); b.classList.remove('rp-probe'); b.classList.toggle('two', !cut); };
  /* also when the part comes into sight later, the phone is turned or the letters of a language arrive */
  const refit = () => ['q-box', 't-box'].forEach((i) => fit($(i))), wide = {}; if (window.ResizeObserver) { const eye = new ResizeObserver((l) => l.forEach((e) => { const w = Math.round(e.contentRect.width), i = e.target.id; if (w && wide[i] !== w) fit(e.target); wide[i] = w; })); eye.observe($('q-box')); eye.observe($('t-box')); } if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refit);
  const steps = (v) => v.steps.map((s) => (s.pic ? draw(s.pic) : el('p', { class: s.m ? 'rp-m' : '', text: s.m || s.s })));
  const solution = (q) => { const v = look(q); return [el('h3', { text: t('solution') }), el('p', { text: v.hint }), ...steps(v)]; };

  /* ---- practice ---- */
  const now = { right: 0, all: 0 }, rnd = (l) => l[Math.floor(Math.random() * l.length)]; let before = '';
  function fresh() {
    const own = pool(S.topic); S.i++; let q = null, again = 0; const due = S.redo.findIndex((x) => x.due <= S.i && own.includes(R.KINDS[x.k][0]));
    if (due >= 0) { const [x] = S.redo.splice(due, 1); q = { k: x.k, lv: x.lv }; again = 1; }
    else { const last = S.q && R.KINDS[S.q.k][0], list = own.length > 1 ? own.filter((k) => k !== last) : own, kinds = R.kindsOf(rnd(list), S.lv); q = { k: rnd(kinds.length > 1 ? kinds.filter((k) => k !== before) : kinds), lv: S.lv }; }
    let seed = seedNow(); for (let i = 0; i < 40 && !one(q.k, q.lv, seed); i++) seed = seedNow(); before = q.k; S.q = { k: q.k, lv: q.lv, seed, pick: -1, hint: 0, shown: 0, again }; keep();
  }
  const done = () => S.q.pick >= 0 || !!S.q.shown;
  function question() {
    const q = one(S.q.k, S.q.lv, S.q.seed), v = look(q), end = done(), ok = S.q.pick === v.right && !S.q.shown;
    $('q-weak').hidden = !(S.topic === 'weak' && !weak().length); $('q-name').textContent = name(q.t); $('q-count').textContent = now.all ? t('right_of', { n: iso(now.right), k: iso(now.all) }) : ''; $('q-again').hidden = !S.q.again;
    $('q-box').replaceChildren(card(q, { pick: S.q.pick, done: end, choose: answer })); fit($('q-box')); $('q-help').hidden = end; $('q-hint').setAttribute('aria-expanded', String(!!S.q.hint)); $('q-tip').hidden = end || !S.q.hint; $('q-tip').textContent = v.hint;
    say('q-say', !end ? '' : ok ? t('correct') : (S.q.shown ? '' : t('wrong') + ' · ') + t('correct_was', { a: answerText(v, v.right) }), ok ? 'good' : ''); $('q-go').hidden = !end; $('q-sol').hidden = !end; if (end) $('q-sol').replaceChildren(...solution(q)); else $('q-sol').replaceChildren();
  }
  const after = () => { $('q-next').focus({ preventScroll: true }); $('q-go').scrollIntoView({ block: 'nearest' }); };
  function answer(i) { if (done()) return; const q = one(S.q.k, S.q.lv, S.q.seed), ok = i === q.r; S.q.pick = i; count(q, ok); }
  function count(q, ok) { note(q.t, ok); now.all++; if (ok) now.right++; else if (S.redo.length < 12) S.redo.push({ k: q.k, lv: q.lv, due: S.i + 3 }); keep(); question(); side(); after(); }
  const next = () => { fresh(); question(); const f = $('q-box').querySelector('.rp-opt'); if (f) f.focus({ preventScroll: true }); const top = $('q-name').getBoundingClientRect().top; if (top < 110 || top > window.innerHeight * 0.6) window.scrollTo({ top: Math.max(0, window.scrollY + top - 130) }); };
  byId('q-hint', () => { S.q.hint = S.q.hint ? 0 : 1; keep(); question(); }); byId('q-show', () => { if (done()) return; S.q.shown = 1; count(one(S.q.k, S.q.lv, S.q.seed), false); }); byId('q-next', next);
  const start = (topic) => { S.topic = topic; now.right = now.all = 0; if ($('q-topic').value !== topic) $('q-topic').value = topic; fresh(); question(); side(); levels(); };
  $('q-topic').onchange = () => start($('q-topic').value);
  const levels = () => $('q-lv').replaceChildren(...LEVELS.map((k, i) => el('button', { type: 'button', 'data-lv': i, 'aria-pressed': String(i === S.lv), text: t(k), onclick: () => { if (S.lv === i) return; S.lv = i; now.right = now.all = 0; fresh(); question(); levels(); $('q-lv').children[i].focus({ preventScroll: true }); } })));
  /* one line per topic: name, how many of the last 20 were right, a bar */
  const line = (k, right, all, more) => el(more ? 'button' : 'div', Object.assign({ class: 'rp-t', 'data-t': k }, more ? Object.assign({ type: 'button' }, more) : {}), el('span', { text: name(k) }), el('small', { text: all ? t('right_of', { n: iso(right), k: iso(all) }) : '' }), k === 'all' || k === 'weak' ? null : el('u', { 'aria-hidden': 'true' }, el('i', { style: { width: (all ? (100 * right) / all : 0) + '%' } })));
  const histLine = (k, go, on) => { const h = S.hist[k] || []; return line(k, h.reduce((a, b) => a + b, 0), h.length, Object.assign({ onclick: () => go(k) }, on === undefined ? {} : { 'aria-pressed': String(on) })); };
  function side() {
    const row = (k) => histLine(k, (x) => { start(x); const b = $('side').querySelector('[data-t="' + x + '"]'); if (b) b.focus({ preventScroll: true }); }, S.topic === k); $('side').replaceChildren(el('div', { class: 'rp-topics' }, row('all'), row('weak')), el('h2', { class: 'rp-sub', text: t('g_rea') }), el('div', { class: 'rp-topics' }, ...R.REASONING.map(row)), el('h2', { class: 'rp-sub', text: t('g_apt') }), el('div', { class: 'rp-topics' }, ...R.NUMBERS.map(row)));
  }

  /* ---- the timed test ---- */
  const T = { list: [], key: '', timer: 0, ms: 0, at: 0, wait: false, bad: false }, papers = (c) => { const key = [c.seed, c.n, c.lv, c.topics.join()].join('|'); if (T.key !== key) { T.key = key; T.list = R.paper(c.seed, c.n, c.topics, c.lv); } return T.list; };
  const own = () => (S.set.topic === 'own' ? S.set.topics : pool(S.set.topic)), sent = (c) => ({ seed: c.seed, n: c.n, min: c.min, plus: c.plus, minus: c.minus, lv: c.lv, topics: R.TOPICS.filter((k) => c.topics.includes(k)) });
  /* the link: version . seed . questions . minutes . marks . level . topics as one number */
  const link = (c) => EDU.shareUrl().split('#')[0] + '#p=' + [R.VERSION, c.seed.toString(36), c.n, c.min, c.plus, c.minus, c.lv, c.topics.reduce((a, k) => a + 2 ** R.TOPICS.indexOf(k), 0).toString(36)].join('.');
  function readLink() {
    const m = /[#&]p=([^&]*)/.exec(location.hash); if (!m) return false; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* a page from the disk may not allow it */ }
    const p = m[1].split('.'), seed = parseInt(p[1], 36), bits = parseInt(p[7], 36), num = p.map(Number), good = p.length === 8 && num[0] === R.VERSION && int(seed, 1, SEED, 0) && /^[0-9a-z]+$/.test(p[1] + p[7]) && COUNTS.includes(num[2]) && TIMES.includes(num[3]) && PLUS.includes(num[4]) && MINUS[num[5]] && LEVELS[num[6]] && bits > 0 && bits < 2 ** R.TOPICS.length;
    if (S.run && S.run.min && left() <= 0) record(true); /* an old test whose time ran out while the page was closed must not hide the test of the link */
    if (good) {
      const topics = R.TOPICS.filter((k, i) => Math.floor(bits / 2 ** i) % 2), same = Object.keys(GROUPS).find((g) => GROUPS[g].join() === topics.join()) || (topics.length === 1 ? topics[0] : 'own'), c = { seed, n: num[2], min: num[3], plus: num[4], minus: num[5], lv: num[6], topics };
      if (!S.run || link(sent(S.run)) !== link(c)) { S.set = Object.assign(c, { topic: same }); T.wait = !!S.run; }
    }
    T.bad = !good && !S.run; S.res = null; S.view = 'v_test'; keep(); return true;
  }
  function setup() {
    if (S.set.topic !== 'own') S.set.topics = own().slice(); options('s-topic', topicList(S.set.topic === 'own' ? names(S.set.topics) : ''), S.set.topic); options('s-n', COUNTS.map((n) => [n, String(n)]), S.set.n); options('s-min', TIMES.map((n) => [n, n ? t('s_min', { n: iso(n) }) : t('no_limit')]), S.set.min);
    options('s-r', PLUS.map((n) => [n, iso('+' + n)]), S.set.plus); options('s-w', MINUS.map(([v, s], i) => [i, v ? iso('−' + s) : '0']), S.set.minus); options('s-lv', LEVELS.map((k, i) => [i, t(k)]), S.set.lv); $('s-bad').hidden = !T.bad; $('s-bad').textContent = T.bad ? t('e_link') : '';
  }
  for (const [id, key] of [['s-n', 'n'], ['s-min', 'min'], ['s-r', 'plus'], ['s-w', 'minus'], ['s-lv', 'lv']]) $(id).onchange = () => { S.set[key] = Number($(id).value); keep(); };
  $('s-topic').onchange = () => { S.set.topic = $('s-topic').value; if (S.set.topic !== 'own') S.set.topics = own().slice(); keep(); };
  const give = (c) => EDU.share(link(sent(c)), t('app_title'));
  byId('s-share', () => { S.set.topics = own().slice(); keep(); give(S.set); }); byId('r-share', () => give(S.res));
  byId('s-go', () => { T.bad = T.wait = false; S.set.topics = own().slice(); const c = sent(S.set); S.run = Object.assign(c, { v: R.VERSION, start: Date.now(), at: 0, ans: Array(c.n).fill(-1), flag: Array(c.n).fill(0), sec: 0, up: 0 }); S.res = null; S.set.seed = seedNow(); if (S.set.topic === 'own') S.set.topic = 'all'; keep(); $('t-pal').open = false; test(); $('t-no-of').focus({ preventScroll: true }); window.scrollTo({ top: 0 }); });
  const left = () => Math.ceil((S.run.start + S.run.min * 60000 - Date.now()) / 1000), used = () => { const c = S.run, s = Math.max(0, Math.round((Date.now() - c.start) / 1000)); return c.min ? Math.min(s, c.min * 60) : c.sec; };
  /* without a time limit only the time with the page in sight counts, so a test can be finished on another day */
  function tick() { if (!S.run) return; const now = Date.now(), gone = now - T.at; T.at = now; if (!S.run.min && !document.hidden && gone > 0 && gone < 5000) { T.ms += gone; S.run.sec = Math.round(T.ms / 1000); } if (S.run.min) { const s = left(); if (s <= 0) return finish(true); $('t-time').textContent = clock(s); $('t-time').classList.toggle('low', s <= 60); } else $('t-time').textContent = clock(used()); }
  const nameOf = (i) => t('q_of', { n: iso(i + 1), total: iso(S.run.n) });
  function test() {
    clearInterval(T.timer); $('t-set').hidden = !!(S.run || S.res); $('t-run').hidden = !S.run; $('t-res').hidden = !!S.run || !S.res; $('t-ask').hidden = true; if (S.res && !S.run) return result(); if (!S.run) return setup();
    if (S.run.min && left() <= 0) return finish(true); $('t-wait').hidden = !T.wait; $('t-tl').textContent = t(S.run.min ? 'time_left' : 'no_limit'); T.ms = S.run.sec * 1000; T.at = Date.now(); T.timer = setInterval(tick, 500); tick(); paint();
  }
  function paint() {
    const c = S.run, list = papers(c), q = list[c.at]; $('t-no-of').textContent = nameOf(c.at); $('t-name').textContent = name(q.t); $('t-box').replaceChildren(card(q, { pick: c.ans[c.at], toggle: true, choose: (i) => { c.ans[c.at] = c.ans[c.at] === i ? -1 : i; keep(); paint(); const b = $('t-box').querySelector('[data-i="' + i + '"]'); if (b) b.focus({ preventScroll: true }); } }));
    fit($('t-box')); $('t-flag').setAttribute('aria-pressed', String(!!c.flag[c.at])); $('t-clear').disabled = c.ans[c.at] < 0; $('t-prev').disabled = c.at === 0; $('t-next').disabled = c.at === c.n - 1; grid();
  }
  function grid() { const c = S.run; $('t-grid').replaceChildren(...c.ans.map((a, i) => el('button', { type: 'button', class: (a >= 0 ? 'has' : '') + (c.flag[i] ? ' look' : ''), text: String(i + 1), 'aria-label': [nameOf(i), a >= 0 ? t('your_answer') + ' ' + ABC[a] : t('not_answered'), c.flag[i] ? t('flag') : ''].filter(Boolean).join(' · '), 'aria-current': String(i === c.at), onclick: () => go(i) }))); }
  const go = (i) => { S.run.at = Math.max(0, Math.min(S.run.n - 1, i)); $('t-ask').hidden = true; keep(); paint(); $('t-no-of').focus({ preventScroll: true }); $('t-no-of').scrollIntoView({ block: 'nearest' }); };
  byId('t-prev', () => go(S.run.at - 1)); byId('t-next', () => go(S.run.at + 1)); byId('t-flag', () => { S.run.flag[S.run.at] ^= 1; keep(); paint(); }); byId('t-clear', () => { S.run.ans[S.run.at] = -1; keep(); paint(); });
  byId('t-end', () => { const open = S.run.ans.filter((a) => a < 0).length, looks = S.run.flag.filter(Boolean).length; $('t-left').textContent = [t('n_skipped', { n: iso(open) }), looks ? t('flag') + ': ' + iso(looks) : ''].filter(Boolean).join(' · '); $('t-ask').hidden = false; $('t-ask').focus({ preventScroll: true }); $('t-ask').scrollIntoView({ block: 'nearest' }); });
  byId('t-no', () => { $('t-ask').hidden = true; $('t-end').focus({ preventScroll: true }); }); byId('t-yes', () => finish(false));
  const tally = (c) => { const list = papers(c), by = {}; let ok = 0, no = 0; list.forEach((q, i) => { const b = (by[q.t] = by[q.t] || [0, 0]); b[1]++; if (c.ans[i] < 0) return; if (c.ans[i] === q.r) { ok++; b[0]++; } else no++; }); return { ok, no, skip: c.n - ok - no, by, score: ok * c.plus - no * MINUS[c.minus][0], max: c.n * c.plus }; };
  function record(up) {
    clearInterval(T.timer); const c = S.run; c.sec = used(); c.up = up ? 1 : 0; papers(c).forEach((q, i) => { if (c.ans[i] >= 0) note(q.t, c.ans[i] === q.r); }); const r = tally(c); S.tests.push({ at: c.start, score: Math.round(r.score * 100) / 100, n: c.n, plus: c.plus, ok: r.ok, topics: c.topics }); if (S.tests.length > 20) S.tests.shift();
    S.res = c; S.run = null; keep();
  }
  function finish(up) {
    if (!up) tick(); if (!S.run) return; record(up); test(); side(); progress(); if (S.view === 'v_test') { $('r-score').focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }
  }
  function result() {
    const c = S.res, r = tally(c), list = papers(c); $('r-up').hidden = !c.up; $('r-score').textContent = t('marks_of', { n: mark(r.score), k: mark(r.max) }); $('r-stats').replaceChildren(...[t('n_correct', { n: iso(r.ok) }), t('n_wrong', { n: iso(r.no) }), t('n_skipped', { n: iso(r.skip) }), t('time_taken', { t: clock(c.sec) }), level(c.lv)].map((s) => el('li', { text: s })));
    $('r-topics').replaceChildren(...R.TOPICS.filter((k) => r.by[k]).map((k) => line(k, r.by[k][0], r.by[k][1]))); $('r-weak').hidden = !weak().length;
    $('r-all').replaceChildren(...list.map((q, i) => {
      const a = c.ans[i], ok = a === q.r, box = el('div', { class: 'in' }), d = el('details', { class: a < 0 ? '' : ok ? 'rp-ok' : 'rp-no' }, el('summary', {}, el('b', { text: a < 0 ? '–' : ok ? '✓' : '✗', 'aria-hidden': 'true' }), el('span', { text: iso(i + 1) + ' · ' + name(q.t) }), el('span', { class: 'rp-sr', text: a < 0 ? t('not_answered') : ok ? t('correct') : t('wrong') })), box);
      d.addEventListener('toggle', () => { if (!d.open || box.firstChild) return; const v = look(q); box.append(card(q, { pick: a, done: true }), el('p', { class: 'rp-say' + (ok ? ' good' : ''), text: (a < 0 ? t('not_answered') : t('your_answer') + ': ' + answerText(v, a)) + (ok ? '' : ' · ' + t('correct_was', { a: answerText(v, v.right) })) }), el('div', { class: 'rp-sol' }, ...solution(q))); fit(box); }); return d;
    }));
  }
  byId('r-new', () => { S.res = null; keep(); test(); $('s-go').focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }); byId('r-weak', () => { start('weak'); EDU.pane.view('mode_practice'); S.view = 'mode_practice'; keep(); });

  /* ---- progress ---- */
  function progress() {
    const any = Object.keys(S.hist).length > 0; $('p-note').textContent = t(any ? 'prog_note' : 'prog_none'); const go2 = (k) => { start(k); EDU.pane.view('mode_practice'); S.view = 'mode_practice'; keep(); }, part = (g, l) => [el('h3', { class: 'rp-sub', text: t(g) }), el('div', { class: 'rp-topics duo' }, ...l.map((k) => histLine(k, go2)))];
    $('p-list').replaceChildren(...part('g_rea', R.REASONING), ...part('g_apt', R.NUMBERS)); $('p-tests').hidden = !S.tests.length; $('p-reset').disabled = !any && !S.tests.length;
    $('p-last').replaceChildren(...S.tests.slice().reverse().map((x) => el('li', {}, el('span', {}, el('b', { text: t('marks_of', { n: mark(x.score), k: mark(x.n * x.plus) }) }), ' ', el('small', { text: names(x.topics) })), el('small', { text: new Date(x.at).toLocaleDateString((EDU.lang === 'en' ? EDU.region.tag : EDU.langInfo(EDU.lang).tag) + '-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' }) }))));
  }
  let old = null; byId('p-reset', () => { old = JSON.stringify({ hist: S.hist, tests: S.tests, redo: S.redo }); S.hist = {}; S.tests = []; S.redo = []; keep(); progress(); side(); question(); $('p-undo').hidden = false; $('p-gone').textContent = t('p_gone'); $('p-back').focus({ preventScroll: true }); });
  byId('p-back', () => { if (old) Object.assign(S, JSON.parse(old)); old = null; keep(); progress(); side(); question(); $('p-undo').hidden = true; $('p-reset').focus({ preventScroll: true }); });

  /* ---- the sheet to print: the same number gives the same paper ---- */
  function sheet() {
    const p = S.paper, topics = pool(p.topic), list = R.paper(p.no, p.n, R.TOPICS.filter((k) => topics.includes(k)), p.lv), head = (p.topic === 'weak' ? names(R.TOPICS.filter((k) => topics.includes(k))) : p.topic === 'all' ? t('all_topics') : name(p.topic)) + ' · ' + level(p.lv), no = t('pr_no') + ' ' + iso(p.no);
    const opts = (v) => { const n = Math.max(...v.opts.map((x) => x.s.length)); return el('div', { class: 'rp-os n' + (n <= 12 ? 4 : n <= 30 ? 2 : 1) }, ...v.opts.map((x, i) => el('span', { text: answerText(v, i) }))); };
    $('sheet').replaceChildren(el('h2', { text: t('app_title') }), el('p', { class: 'meta', text: head + ' · ' + no }), el('div', { class: 'who' }, el('span', { text: t('h_name') + ':' }), el('span', { text: t('h_date') + ':' })), el('ol', { class: 'rp-qs' }, ...list.map((q) => { const v = look(q); return el('li', {}, ...v.parts.map(partOf), opts(v)); })), el('p', { class: 'foot', text: t('app_title') + ' · ' + t('brand') }),
      el('div', { class: 'rp-key-page' }, el('h3', { text: t('key_title') + ' · ' + no }), el('ol', { class: 'rp-key' }, ...list.map((q) => el('li', { text: '(' + ABC[q.r] + ')' }))), p.sol ? el('h3', { text: t('solution') }) : null, p.sol ? el('ol', { class: 'rp-sols' }, ...list.map((q) => { const v = look(q); return el('li', {}, el('p', { text: answerText(v, v.right) }), el('p', { text: v.hint }), ...steps(v)); })) : null)); T.sheet = list;
  }
  const paper = () => { options('w-topic', topicList(''), S.paper.topic); options('w-n', SHEETS.map((n) => [n, String(n)]), S.paper.n); options('w-lv', LEVELS.map((k, i) => [i, t(k)]), S.paper.lv); $('w-no').value = String(S.paper.no); $('w-sol').checked = !!S.paper.sol; T.sheet = null; if (S.view === 'v_print' || $('v-print').offsetWidth) sheet(); };
  const again = () => { keep(); sheet(); }; $('w-topic').onchange = () => { S.paper.topic = $('w-topic').value; again(); }; $('w-n').onchange = () => { S.paper.n = Number($('w-n').value); again(); }; $('w-lv').onchange = () => { S.paper.lv = Number($('w-lv').value); again(); }; $('w-sol').onchange = () => { S.paper.sol = $('w-sol').checked ? 1 : 0; again(); };
  /* digits of an Indian or Urdu keyboard count too */
  const digits = (s) => s.replace(/\p{Nd}/gu, (c) => { const p = c.codePointAt(0); return p < 128 ? c : String((p >= 0x900 && p < 0xd80 ? p - 6 : p) & 15); }).replace(/[^0-9]/g, '');
  $('w-no').oninput = () => { const s = digits($('w-no').value), n = Number(s); if (s !== $('w-no').value) $('w-no').value = s; if (n >= 1 && n !== S.paper.no) { S.paper.no = n; again(); } }; $('w-no').onblur = () => { $('w-no').value = String(S.paper.no); };
  byId('w-new', () => { S.paper.no = 1 + Math.floor(Math.random() * 9999); $('w-no').value = String(S.paper.no); again(); }); byId('w-go', () => { sheet(); setTimeout(() => window.print(), 60); });

  /* ---- keys 1 to 4, views, language ---- */
  document.addEventListener('keydown', (e) => { if (e.ctrlKey || e.altKey || e.metaKey || !/^[1-4]$/.test(e.key) || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || document.querySelector('.edu-modal-back')) return; const box = S.view === 'mode_practice' ? $('q-box') : S.view === 'v_test' && S.run ? $('t-box') : null, b = box && box.offsetParent && box.querySelectorAll('button.rp-opt')[Number(e.key) - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } });
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.edu-views [data-view]'); if (!b) return; S.view = b.getAttribute('data-view'); keep(); if (S.view === 'v_prog') { $('p-undo').hidden = true; progress(); } if (S.view === 'v_test' && !S.run && !S.res) setup(); fit($(S.view === 'v_test' ? 't-box' : 'q-box')); });
  /* the sheet is put together when its part comes into sight, however that happens */
  const onSight = () => { if (!T.sheet && $('v-print').offsetWidth) sheet(); }; new MutationObserver(onSight).observe($('v-print'), { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', () => { tick(); if (document.hidden && S.run && !S.run.min) keep(); });
  function all() { options('q-topic', topicList(''), S.topic); levels(); question(); side(); test(); progress(); paper(); }
  if (!S.q) fresh(); const came = readLink(); EDU.onLang(all); all(); if (S.view !== 'mode_practice') EDU.pane.view(S.view);
  window.addEventListener('hashchange', () => { if (!readLink()) return; test(); side(); progress(); EDU.pane.view('v_test'); });
  window.__appTest = { S: () => S, T: () => T, view: (q) => look(q), make: one, link, came };
})();
