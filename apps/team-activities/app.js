/* Team Building Activities (apps/team-activities): choose, run on the big screen, put a session together. Everything stays on this device. */
(function () {
  'use strict';
  const E = window.TeamEngine, t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), store = EDU.store('team-activities'), main = $('app');
  EDU.init({ slug: 'team-activities', title: 'app_title', waKey: 'wa_game' });
  const TIMES = [5, 10, 15, 30, 45], AT = ['r', 'c', 'o'], ATI = { r: '🏠', c: '💻', o: '🌳' }, AIMS = ['know', 'talk', 'solve', 'make', 'thank', 'energy'], LENS = [30, 60, 90], MAXPLAN = 14, COL = [1, 2, 3, 4, 5, 6, 7, 8];
  const C = () => window.APP_CONTENT[EDU.lang] || window.APP_CONTENT.en, W = (a) => { const x = C().acts[a.i]; return { name: x[0], why: x[1], steps: x[2], tip: x[3], alt: Object.fromEntries([...a.alt].map((k, i) => [k, x[4][i]])) }; };
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), arr = (v) => (Array.isArray(v) ? v : []), int = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d), one = (v, l, d) => (l.includes(v) ? v : d);
  const real = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(E.BY, id);
  const cleanPlan = (v) => arr(v).map((x) => { x = obj(x); if (x.brk) return { brk: int(x.brk, 5, 30, 5) }; return real(x.id) ? { id: x.id, min: int(x.min, E.BY[x.id].m[0], E.BY[x.id].m[1], E.BY[x.id].m[2]) } : null; }).filter(Boolean).slice(0, MAXPLAN);

  /* ---------- what is kept ---------- */
  const o = obj(store.get('s', null)), S = {
    n: int(o.n, 2, 100, 10), t: one(o.t, TIMES, 15), at: one(o.at, AT, 'r'), k: one(o.k, AIMS, ''), len: one(o.len, LENS, 60),
    fav: [...new Set(arr(o.fav).filter(real))], done: {}, plan: cleanPlan(o.plan), names: typeof o.names === 'string' ? o.names.slice(0, 4000) : '', snd: o.snd !== false, run: null
  };
  Object.entries(obj(o.done)).forEach(([id, d]) => { if (real(id) && /^\d{4}-\d\d-\d\d$/.test(d)) S.done[id] = d; });
  const r0 = obj(o.run), i0 = cleanPlan(r0.items); if (i0.length && i0.length === arr(r0.items).length && Date.now() - r0.at < 4 * 36e5) S.run = { items: i0, i: int(r0.i, 0, i0.length - 1, 0), s: int(r0.s, 0, 9, 0), pts: arr(r0.pts).slice(0, 12).map((p) => int(p, -99, 999, 0)), show: !!r0.show, k: int(r0.k, 0, 50, 0), at: r0.at };
  const sep = () => (EDU.lang === 'ur' ? '، ' : ', ');
  const keep = () => store.set('s', S);
  let view = 'find', open = null, only = '', all = false, last = '', R = null, onlyNew = false;
  const today = () => { const d = new Date(), p = (x) => String(x).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  const day = (s) => { const [y, m, d] = s.split('-').map(Number); try { return new Date(y, m - 1, d).toLocaleDateString(EDU.langInfo(EDU.lang).tag + '-u-nu-latn', { day: 'numeric', month: 'long' }); } catch (e) { return s; } };
  const cond = () => ({ n: S.n, t: S.t, at: S.at, k: S.k });

  /* ---------- words for the facts ---------- */
  const mins = (n) => t('time_n', { n: EDU.fmt(n) }), people = (a) => t('p_range', { a: a.p[0], b: a.p[1] }), time = (a) => (a.m[0] === a.m[1] ? mins(a.m[0]) : t('m_range', { a: a.m[0], b: a.m[1] })), places = (a) => AT.filter((x) => a.at.includes(x)).map((x) => t('at_' + x)).join(sep());
  const things = (a) => (a.need.length ? a.need.map((i) => C().things[i]).join(sep()) : t('need_0')), size = (a) => (a.g ? (a.g === 2 ? t('pairs') : t('team_of', { n: a.g })) : t('together'));
  const fact = { p: people, m: time, at: places, k: (a) => t('k_' + a.k) };

  /* ---------- undo ---------- */
  let undoFn = null, undoT = 0;
  function undo(text, fn) { $('undo-t').textContent = text; undoFn = fn; $('undo').hidden = false; clearTimeout(undoT); undoT = setTimeout(() => { $('undo').hidden = true; }, 9000); }
  $('undo-b').onclick = () => { $('undo').hidden = true; if (undoFn) undoFn(); undoFn = null; keep(); draw(); };

  /* ---------- choose ---------- */
  function pressed(box, list, now, text, set) { box.replaceChildren(...list.map((v) => el('button', { type: 'button', 'aria-pressed': String(v === now), dataset: { v: String(v) }, onclick: (e) => { set(v); all = false; only = ''; keep(); box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); drawList(); } }, text(v)))); }
  function drawChoose() {
    if (document.activeElement !== $('f-n')) $('f-n').value = S.n;
    pressed($('f-m'), TIMES, S.t, (v) => EDU.fmt(v), (v) => { S.t = v; });
    pressed($('f-at'), AT, S.at, (v) => ATI[v] + ' ' + t('at_' + v), (v) => { S.at = v; });
    $('f-k').replaceChildren(el('option', { value: '', text: t('k_any') }), ...AIMS.map((k) => el('option', { value: k, text: t('k_' + k) }))); $('f-k').value = S.k;
  }
  function card(x) {
    const a = x.a, w = W(a), marks = (S.fav.includes(a.id) ? ' ★' : '') + (S.done[a.id] ? ' ✓' : '');
    return el('li', {}, el('button', { type: 'button', class: 'act', dataset: { k: a.k, id: a.id }, onclick: () => show(a.id) }, el('span', { class: 'ic', 'aria-hidden': 'true', text: a.icon }),
      el('b', {}, w.name, marks ? el('span', { 'aria-hidden': 'true', text: marks }) : null, S.done[a.id] ? el('span', { class: 'edu-sr', text: ' (' + t('did') + ')' }) : null), el('span', { class: 'why', text: w.why }), el('span', { class: 'fa', text: people(a) + ' · ' + time(a) + (a.need.length ? ' · ' + things(a) : '') }),
      x.d.length ? el('span', { class: 'df', text: t('differs') + ': ' + x.d.map((k) => fact[k](a)).join(' · ') }) : null));
  }
  function drawList() {
    const f = E.find(cond(), S.done), box = $('list'), kids = [], chip = (id, text, on, fn) => el('button', { type: 'button', class: 'chip', id, 'aria-pressed': String(on), onclick: () => { fn(); drawList(); $(id) && $(id).focus({ preventScroll: true }); } }, text);
    if (only && !S.fav.length) only = ''; const anyDone = Object.keys(S.done).length; if (!anyDone) onlyNew = false; const ok = (x) => !onlyNew || !S.done[x.a.id];
    const chips = [S.fav.length ? chip('c-fav', '★ ' + t('favs') + ' (' + S.fav.length + ')', only === 'fav', () => { only = only ? '' : 'fav'; }) : null, anyDone ? chip('c-new', t('hide_done'), onlyNew, () => { onlyNew = !onlyNew; }) : null].filter(Boolean);
    const head = (text) => el('h2', { text }), list = (l) => el('ul', { class: 'acts' }, ...l.map(card));
    if (only) { kids.push(el('div', { class: 'list-h' }, head(t('favs')), ...chips), list(f.fit.concat(f.near).filter((x) => S.fav.includes(x.a.id) && ok(x)))); }
    else {
      const fit = f.fit.filter(ok), near = f.near.filter(ok);
      kids.push(el('div', { class: 'list-h', role: 'status' }, head(fit.length ? t('fit_n', { n: fit.length }) : t('fit_0'))), chips.length ? el('div', { class: 'list-h' }, ...chips) : null);
      if (fit.length) kids.push(list(fit));
      const close = all ? near : fit.length < 3 ? near.slice(0, 4) : [];
      if (close.length) { if (fit.length) kids.push(el('div', { class: 'list-h' }, head(all ? t('others_h') : t('near_h')))); kids.push(list(close)); }
      if (!all && near.length > close.length) kids.push(el('button', { type: 'button', class: 'btn w100', id: 'all', text: t('all_b', { n: E.ACTS.length }), onclick: () => { all = true; drawList(); } }));
    }
    box.replaceChildren(...kids.filter(Boolean));
  }
  function setN(v, field) { S.n = E.clamp(Math.round(v) || 2, 2, 100); all = false; keep(); if (!field) $('f-n').value = S.n; drawList(); }
  $('n-less').onclick = () => setN(S.n - (S.n > 30 ? 5 : 1)); $('n-more').onclick = () => setN(S.n + (S.n >= 30 ? 5 : 1));
  $('f-n').oninput = () => { const v = Number($('f-n').value); if (v >= 2 && v <= 100) setN(v, true); }; $('f-n').onblur = () => { const v = Number($('f-n').value); if (v) { const n = E.clamp(Math.round(v), 2, 100); if (n !== S.n) { setTimeout(() => setN(n), 0); } } $('f-n').value = v ? E.clamp(Math.round(v), 2, 100) : S.n; };
  $('f-k').onchange = () => { S.k = $('f-k').value; all = false; only = ''; keep(); drawList(); };
  function surprise() { const f = E.find(cond(), S.done), from0 = f.fit.length ? f.fit : f.near.slice(0, 3), fresh = from0.filter((x) => !S.done[x.a.id] && x.a.id !== last), from = fresh.length ? fresh : from0.filter((x) => x.a.id !== last), x = EDU.pick(from.length ? from : from0); last = x.a.id; show(x.a.id, true); }
  $('surprise').onclick = surprise;

  /* ---------- one activity ---------- */
  const layer = () => { try { return obj(history.state).ta || ''; } catch (e) { return ''; } }, push = (n, id, same) => { try { history[same ? 'replaceState' : 'pushState']({ ta: n, id }, ''); } catch (e) { /* the page works without it */ } };
  function show(id, lucky) { const again = open; open = { id, lucky: !!lucky || (again && again.lucky && lucky), y: again ? again.y : scrollY }; push('one', id, !!again); draw(); scrollTo(0, 0); const h = $('one').querySelector('h2'); h.focus({ preventScroll: true }); }
  function hideOne() { if (!open) return; const id = open.id, y = open.y; open = null; draw(); scrollTo(0, y); const b = document.querySelector('#screen [data-id="' + id + '"]'); if (b) b.focus({ preventScroll: true }); }
  const back = () => { if (layer()) history.back(); else hideOne(); };
  /* back closes one layer at a time (teams, run, activity); forward opens it again */
  addEventListener('popstate', (e) => {
    const s = obj(e.state).ta, id = obj(e.state).id;
    if (R && s !== 'run' && !$('teams').hidden) { hideTeams(); push('run'); return; }
    if (s === 'run') { if (!R) { if (S.run) start(S.run.items, S.run, true); else history.back(); } return; }
    closeRun(); if (!s) hideOne(); else if (!open && real(id)) { open = { id, lucky: false, y: scrollY }; draw(); scrollTo(0, 0); }
  });
  function drawOne() {
    const box = $('one'); if (!open) { box.replaceChildren(); return; }
    const a = E.BY[open.id], w = W(a), d = view === 'plan' ? [] : E.diff(a, cond()).d, min = E.minutes(a, S.t), sec = E.secs(a, min), fav = S.fav.includes(a.id), li = (k, text) => el('li', { class: d.includes(k) ? 'df' : '', text });
    box.dataset.k = a.k;
    const pin = (id, text, on, fn) => el('button', { type: 'button', class: 'btn', id, 'aria-pressed': String(on), text, onclick: () => { fn(); keep(); drawOne(); $(id).focus({ preventScroll: true }); } });
    box.replaceChildren(...[
      el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn', id: 'back', text: t('back'), onclick: back }), open.lucky ? el('button', { type: 'button', class: 'btn', id: 'again', onclick: surprise }, el('span', { 'aria-hidden': 'true', text: '🎁' }), t('surprise2')) : null),
      el('div', { class: 'one-h' }, el('span', { class: 'ic', 'aria-hidden': 'true', text: a.icon }), el('h2', { tabindex: '-1', text: w.name }), el('p', { text: w.why })),
      d.length ? el('p', { class: 'callout warning', id: 'one-df', text: t('differs') + ': ' + d.map((k) => fact[k](a)).join(' · ') }) : null,
      el('ul', { class: 'facts' }, li('p', people(a)), li('m', time(a)), li('at', places(a)), li('g', size(a)), li('k', t('k_' + a.k))),
      el('div', { class: 'do' }, el('button', { type: 'button', class: 'btn btn-primary btn-lg', id: 'go', onclick: () => start([{ id: a.id, min }]) }, t('go') + ' · ' + mins(min)), el('button', { type: 'button', class: 'btn', id: 'to-plan', text: t('add_plan'), onclick: () => addPlan(a.id) }),
        pin('fav', (fav ? '★ ' : '☆ ') + t('fav'), fav, () => { S.fav = fav ? S.fav.filter((x) => x !== a.id) : S.fav.concat(a.id); })),
      ...a.safe.length ? [el('div', { class: 'callout danger' }, el('strong', { text: t('safe_h') }), ...a.safe.map((i) => el('p', { text: C().safe[i] })))] : [],
      el('h3', { text: t('need_h') }), el('p', { text: things(a) }),
      el('h3', { text: t('steps_h') }), el('ol', { class: 'steps' }, ...w.steps.map((s, i) => el('li', {}, s + ' ', sec[i] ? el('small', { text: '⏱ ' + clock(sec[i]) }) : null))),
      el('div', { class: 'callout accent' }, el('strong', { text: t('tip_h') }), el('p', { text: w.tip })),
      ...['c', 's'].filter((k) => w.alt[k]).flatMap((k) => [el('h3', { text: t('alt_' + k) }), el('p', { text: w.alt[k] })]),
      el('h3', { text: t('ask_h') }), el('ul', { class: 'q' }, ...a.q.map((i) => el('li', { text: C().ask[i] }))),
      el('div', { class: 'row', style: { marginTop: '16px' } }, pin('did', (S.done[a.id] ? '✓ ' : '') + t('did') + (S.done[a.id] ? ' · ' + day(S.done[a.id]) : ''), !!S.done[a.id], () => { if (S.done[a.id]) delete S.done[a.id]; else S.done[a.id] = today(); }), el('button', { type: 'button', class: 'btn', id: 'pr-one', text: t('print'), onclick: printIt }))
    ].filter(Boolean));
  }

  /* ---------- the plan ---------- */
  function addPlan(id) { if (S.plan.length >= MAXPLAN) { EDU.toast(t('plan_full')); return; } S.plan.push({ id, min: E.minutes(E.BY[id], S.t) }); keep(); drawNav(); EDU.toast(t('added')); }
  function makePlan() { const old = S.plan; S.plan = E.plan(S.len, cond(), S.done, Math.random); keep(); draw(); if (old.length) undo(t('new_plan'), () => { S.plan = old; }); }
  function planList(focus) { draw(); if (focus) { const b = document.querySelector(focus); if (b && !b.disabled) b.focus({ preventScroll: true }); } }
  function drawPlan() {
    const box = $('plan'), p = S.plan, sum = E.total(p), btn = (id, text, fn, cls) => el('button', { type: 'button', class: 'btn ' + (cls || ''), id, text, onclick: fn });
    const seg = el('div', { class: 'opts', id: 'f-len', role: 'group', 'aria-label': t('len_l') }, ...LENS.map((v) => el('button', { type: 'button', dataset: { v: String(v) }, 'aria-pressed': String(v === S.len), text: mins(v), onclick: () => { S.len = v; keep(); planList('#f-len [data-v="' + v + '"]'); } })));
    const small = (cls, label, text, off, fn) => el('button', { type: 'button', class: cls, 'aria-label': label, title: label, disabled: off, text, onclick: () => { fn(); keep(); } });
    const rows = p.map((x, i) => { const a = x.id && E.BY[x.id], off = a ? E.diff(a, cond()).d.filter((k) => k === 'p' || k === 'at') : [], name = a ? W(a).name : t('brk'), lo = a ? a.m[0] : 5, hi = a ? a.m[1] : 30, now = x.brk || x.min, set = (v, c) => { if (a) x.min = E.clamp(v, lo, hi); else x.brk = E.clamp(v, lo, hi); keep(); planList('#it' + i + ' .' + c); };
      const move = (to, c) => { p.splice(to, 0, p.splice(i, 1)[0]); keep(); planList('#it' + to + ' .' + c); };
      return el('li', { id: 'it' + i }, el('span', { class: 'ic', 'aria-hidden': 'true', text: a ? a.icon : '☕' }), a ? el('button', { type: 'button', class: 'nm', dataset: { id: a.id }, text: name, onclick: () => show(a.id) }) : el('span', { class: 'nm', text: name }),
        el('div', { class: 'mv' }, small('up', t('move_earlier') + ': ' + name, '↑', !i, () => move(i - 1, 'up')), small('dn', t('move_later') + ': ' + name, '↓', i === p.length - 1, () => move(i + 1, 'dn')), small('rm', t('delete') + ': ' + name, '✕', false, () => { const old = p.slice(); p.splice(i, 1); planList('#it' + Math.min(i, p.length - 1) + ' .rm'); undo(t('removed', { name }), () => { S.plan = old; }); })),
        el('div', { class: 'mi' }, small('lo', t('less_m') + ': ' + name, '−', now <= lo, () => set(now - 5, 'lo')), el('span', { text: mins(now) }), small('hi', t('more_m') + ': ' + name, '+', now >= hi, () => set(now + 5, 'hi'))), off.length ? el('p', { class: 'pw', text: t('differs') + ': ' + off.map((k) => fact[k](a)).join(' · ') }) : null); });
    const left = S.len - sum;
    box.replaceChildren(...[el('h2', { text: t('len_l') }), seg,
      p.length ? el('div', { class: 'sum', id: 'sum' }, el('span', { text: t('sum_n', { a: sum, b: S.len }) }), left ? el('span', { class: left < 0 ? 'bad' : 'muted', text: left < 0 ? t('over_n', { n: -left }) : t('left_n', { n: left }) }) : null) : el('p', { class: 'muted', style: { margin: '12px 0' }, id: 'plan-0', text: t('plan_0') }),
      p.length ? el('div', { class: 'progress' + (left < 0 ? ' over' : ''), 'aria-hidden': 'true' }, el('span', { style: { width: Math.min(100, sum / S.len * 100) + '%' } })) : null,
      p.length ? el('ol', { class: 'items' }, ...rows) : null,
      el('div', { class: 'do' }, p.length ? btn('run-plan', t('run_plan'), () => start(p.map((x) => ({ ...x }))), 'btn-primary btn-lg') : null, btn('make', t(p.length ? 'make_new' : 'make_plan'), makePlan, p.length ? '' : 'btn-primary btn-lg'),
        p.length < MAXPLAN ? btn('more', t('add_act'), () => { setView('find'); }) : null, p.length && p.length < MAXPLAN ? btn('add-brk', t('add_brk'), () => { p.push({ brk: 5 }); keep(); planList('#add-brk'); }) : null,
        p.length ? btn('send', t('share_t'), sendPlan) : null, p.length ? btn('pr-plan', t('print'), printIt) : null, p.length ? btn('clear', t('clear'), () => { const old = S.plan; S.plan = []; keep(); planList('#make'); undo(t('cleared'), () => { S.plan = old; }); }, 'btn-danger') : null),
      p.length ? null : el('p', { class: 'small muted', text: t('plan_for', { n: S.n, at: t('at_' + S.at) }) })].filter(Boolean));
  }
  const bring = (items) => [...new Set(items.filter((x) => x.id).flatMap((x) => E.BY[x.id].need))].sort().map((i) => C().things[i]).join(sep());
  function planText() { const b = bring(S.plan); return [t('share_h', { n: S.n, m: E.total(S.plan) }), ''].concat(S.plan.map((x, i) => (i + 1) + '. ' + (x.brk ? '☕ ' + t('brk') + ' · ' + mins(x.brk) : E.BY[x.id].icon + ' ' + W(E.BY[x.id]).name + ' · ' + mins(x.min))), b ? ['', t('need_h') + ': ' + b] : [], ['', t('app_title') + ': ' + EDU.shareUrl()]).join('\n'); }
  function sendPlan() { const text = planText(); if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ text }).catch((e) => { if (e && e.name !== 'AbortError') EDU.copy(text); }); else EDU.copy(text); }

  /* ---------- paper ---------- */
  function paper() {
    const items = open ? [{ id: open.id, min: E.minutes(E.BY[open.id], S.t) }] : S.plan.length && view === 'plan' ? S.plan : E.find(cond(), S.done).fit.map((x) => ({ id: x.a.id, min: E.minutes(x.a, S.t) })), session = !open && view === 'plan', b = bring(items);
    $('paper').replaceChildren(...[el('h2', { text: session ? t('share_h', { n: S.n, m: E.total(items) }) : t('app_title') }), session ? el('table', {}, el('tbody', {}, ...items.map((x, i) => el('tr', {}, el('td', { text: (i + 1) + '. ' + (x.brk ? t('brk') : W(E.BY[x.id]).name) }), el('td', { text: mins(x.brk || x.min) }))))) : null, session && b ? el('p', {}, el('strong', { text: t('need_h') + ': ' }), b) : null,
      ...items.filter((x) => x.id).map((x) => { const a = E.BY[x.id], w = W(a), s = E.secs(a, x.min), row = (h, v) => el('p', {}, el('strong', { text: h + ': ' }), v); return el('section', {}, el('h3', { text: w.name + ' · ' + mins(x.min) }), el('p', { text: w.why }), el('p', { text: people(a) + ' · ' + size(a) }), row(t('need_h'), things(a)), ...a.safe.length ? [row(t('safe_h'), a.safe.map((i) => C().safe[i]).join(' '))] : [], el('ol', {}, ...w.steps.map((z, i) => el('li', { text: z + (s[i] ? ' (' + clock(s[i]) + ')' : '') }))), row(t('tip_h'), w.tip), ...['c', 's'].filter((k) => w.alt[k]).map((k) => row(t('alt_' + k), w.alt[k])), row(t('ask_h'), a.q.map((i) => C().ask[i]).join(' '))); })].filter(Boolean));
  }
  function printIt() { paper(); window.print(); } addEventListener('beforeprint', paper);

  /* ---------- run: one step at a time ---------- */
  const clock = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), T = { len: 0, left: 0, end: 0 }; let tick = 0, wake = null, cameFrom = null;
  const item = () => R.items[R.i], act = () => E.BY[item().id];
  function slides(x) { if (x.brk) return ['brk']; return ['ready'].concat(E.BY[x.id].t.map((_, i) => i), ['ask']); }
  function start(items, saved, there) {
    cameFrom = document.activeElement; R = saved || { items, i: 0, s: 0, pts: [], show: false, k: 0, at: 0 }; R.at = Date.now(); if (R.end) delete R.end; R.s = Math.min(R.s, slides(item()).length - 1); if (!there) push('run');
    $('run').hidden = false; document.documentElement.classList.add('t-lock'); quiet(true); $('teams').hidden = true;
    awake(); slide();
  }
  /* the screen stays on; the phone drops this whenever another app comes to the front, so ask again on return */
  function awake() { if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { if (!R) { w.release(); return; } if (wake) wake.release().catch(() => {}); wake = w; }).catch(() => {}); }
  document.addEventListener('visibilitychange', () => { if (R && document.visibilityState === 'visible') awake(); });
  function quiet(on) { [...document.body.children].forEach((e) => { if (!e.contains($('run')) && !/^(SCRIPT|STYLE)$/.test(e.tagName) && !e.classList.contains('edu-toast-wrap')) e.inert = on; }); [...main.children].forEach((e) => { if (e !== $('run') && !e.classList.contains('edu-sheet')) e.inert = on; }); }
  function closeRun() {
    if (!R) return; stopClock(); S.run = R.end ? null : { ...R, at: Date.now() }; R = null; keep(); $('run').hidden = true; document.documentElement.classList.remove('t-lock'); quiet(false);
    if (wake) { wake.release().catch(() => {}); wake = null; } if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); draw(); const f = cameFrom && cameFrom.id && $(cameFrom.id); if (f) f.focus({ preventScroll: true });
  }
  const leave = () => { if (layer() === 'run') history.back(); else closeRun(); };
  function stopClock() { clearInterval(tick); tick = 0; if (T.end) { T.left = Math.max(0, Math.ceil((T.end - Date.now()) / 1000)); T.end = 0; } }
  function drawClock() {
    const left = T.end ? Math.max(0, Math.ceil((T.end - Date.now()) / 1000)) : T.left, up = T.len > 0 && left === 0; if (T.end && up) { stopClock(); T.left = 0; beep(); }
    $('r-clock').textContent = clock(left); $('r-time').classList.toggle('up', up); const said = up ? t('times_up') : ''; if ($('r-up').textContent !== said) $('r-up').textContent = said;
    $('r-go').textContent = T.end ? t('btn_pause') : up ? t('again_t') : T.left < T.len ? t('btn_resume') : t('go_t'); $('r-go').classList.toggle('btn-accent', !up);
  }
  function goClock() { if (T.end) stopClock(); else { if (!T.left) T.left = T.len; T.end = Date.now() + T.left * 1000; clearInterval(tick); tick = setInterval(drawClock, 250); sound(); } drawClock(); }
  $('r-go').onclick = goClock; $('r-plus').onclick = () => { if (T.end) T.end += 60000; else T.left += 60; T.len = Math.max(T.len, T.left); drawClock(); };
  let ac = null; function sound() { if (!S.snd) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } return ac; }
  function beep() { const c = sound(); if (!c) return; [0, 0.35, 0.7].forEach((d) => { const g = c.createGain(), q = c.createOscillator(); q.type = 'triangle'; q.frequency.value = 660; g.gain.setValueAtTime(0.0001, c.currentTime + d); g.gain.exponentialRampToValueAtTime(0.25, c.currentTime + d + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d + 0.3); q.connect(g); g.connect(c.destination); q.start(c.currentTime + d); q.stop(c.currentTime + d + 0.32); }); }
  /* words = false: only the language changed, the clock goes on */
  function slide(keepClock) {
    const x = item(), list = slides(x), kind = R.end ? 'end' : list[R.s], a = x.id && act(), w = a && W(a), txt = $('r-text'), sub = $('r-sub'), many = R.items.length > 1; let secs = 0;
    if (!keepClock) { stopClock(); if (!R.end) { S.run = { ...R, at: Date.now() }; keep(); } }
    $('r-name').textContent = (a ? a.icon + ' ' + w.name : '☕ ' + t('brk')); $('r-lab').textContent = many && !R.end ? t('count_n', { a: R.i + 1, b: R.items.length }) : ''; sub.replaceChildren(); const p = (h, v) => el('p', {}, h ? el('b', { text: h + ': ' }) : null, v);
    if (kind === 'end') { txt.replaceChildren(el('p', { text: '🎉' }), el('p', { text: t('well_done') })); sub.append(p('', t('end_p'))); }
    else if (kind === 'brk') { txt.textContent = t('brk'); secs = x.brk * 60; }
    else if (kind === 'ready') { txt.textContent = w.why; sub.append(p(t('need_h'), things(a)), p('', size(a)), ...(a.safe.length ? [p(t('safe_h'), a.safe.map((i) => C().safe[i]).join(' '))] : []), ...(S.at === 'c' && w.alt.c ? [p(t('alt_c'), w.alt.c)] : []), ...(S.at !== 'c' && w.alt.s ? [p(t('alt_s'), w.alt.s)] : []), p('', t('may_pass'))); }
    else if (kind === 'ask') { $('r-lab').textContent = t('ask_h'); txt.replaceChildren(...a.q.map((i) => el('p', { text: C().ask[i] }))); sub.append(p('', t('ask_p'))); }
    else { $('r-lab').textContent = t('step_n', { a: kind + 1, b: w.steps.length }); txt.textContent = w.steps[kind]; if (S.at === 'c' && w.alt.c) sub.append(p(t('alt_c'), w.alt.c)); secs = E.secs(a, x.min)[kind]; }
    txt.classList.toggle('long', txt.textContent.length > 120); $('r-time').hidden = !secs; if (!keepClock) { T.len = T.left = secs; $('r-mid').scrollTop = 0; } $('r-plus').textContent = '+' + mins(1); if (secs) drawClock();
    const nx = R.items[R.i + 1]; $('r-prev').disabled = !R.end && !R.i && !R.s; $('r-next').textContent = R.end ? t('close') : R.s < list.length - 1 ? t('next') : nx ? t('then', { name: nx.brk ? t('brk') : W(E.BY[nx.id]).name }) : t('end_l');
    $('r-snd').setAttribute('aria-pressed', String(S.snd)); $('r-snd').firstElementChild.textContent = S.snd ? '🔔' : '🔕'; drawPts(); if (!keepClock) txt.focus({ preventScroll: true });
  }
  function next() {
    if (R.end) { leave(); return; } const n = slides(item()).length; if (R.s < n - 1) { R.s++; slide(); return; }
    if (item().id) S.done[item().id] = today(); if (R.i < R.items.length - 1) { R.i++; R.s = 0; R.k = 0; slide(); } else { R.end = true; S.run = null; keep(); slide(); }
  }
  function prev() { if (R.end) { delete R.end; slide(); return; } if (R.s) R.s--; else if (R.i) { R.i--; R.s = slides(item()).length - 1; R.k = 0; } else return; slide(); }
  $('r-next').onclick = next; $('r-prev').onclick = prev; $('r-x').onclick = leave; $('r-fs').onclick = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if ($('run').requestFullscreen) $('run').requestFullscreen().catch(() => {}); else $('r-fs').hidden = true; }; if (!$('run').requestFullscreen) $('r-fs').hidden = true;
  $('r-snd').onclick = () => { S.snd = !S.snd; keep(); slide(true); };
  document.addEventListener('keydown', (e) => {
    if (!R || e.altKey || e.ctrlKey || e.metaKey) return; const tm = !$('teams').hidden;
    if (e.key === 'Tab') { const box = tm ? $('teams') : $('run'), f = [...box.querySelectorAll('button:not(:disabled), input, textarea, #r-mid')].filter((q) => q.getClientRects().length && (tm || !q.closest('#teams'))), a = document.activeElement; if (f.length) { if (e.shiftKey && (a === f[0] || !box.contains(a))) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (a === f[f.length - 1] || !box.contains(a))) { e.preventDefault(); f[0].focus(); } } return; }
    if (e.key === 'Escape') { e.preventDefault(); if (tm) hideTeams(); else leave(); return; } if (tm || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const rtl = document.documentElement.dir === 'rtl';
    if (e.key === 'PageDown' || e.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) { e.preventDefault(); next(); } else if (e.key === 'PageUp' || e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) { e.preventDefault(); prev(); } else if (e.key === ' ' && e.target.tagName !== 'BUTTON' && !$('r-time').hidden) { e.preventDefault(); goClock(); }
  });

  /* ---------- teams and points ---------- */
  const names = () => S.names.split(/[\n,;]+/).map((x) => x.trim().slice(0, 40)).filter(Boolean).slice(0, 100); let order = [];
  const head = () => { const n = names().length; return n > 1 ? n : S.n; }, count = () => { const g = item().id ? act().g : 0, n = head(); return E.clamp(R.k || E.teams(n, g), 1, Math.max(1, Math.floor(n / 2))); };
  function drawTeams() {
    const list = names(), n = head(), k = count(); if (document.activeElement !== $('tm-k')) $('tm-k').value = k; $('tm-k').max = Math.max(1, Math.floor(n / 2)); $('tm-mix').hidden = list.length < 2; if (order.slice().sort().join('\n') !== list.slice().sort().join('\n')) order = EDU.shuffle(list.slice());
    const ppl = (c) => t('people_n', { n: c }); $('tm-note').textContent = list.length > 1 ? ppl(n) : ppl(n) + ' · ' + t('count_off', { k });
    $('tm-out').replaceChildren(...E.split(list.length > 1 ? order : Array.from({ length: n }), k).map((x, i) => el('li', {}, el('b', { text: t('team_n', { n: i + 1 }) }), list.length > 1 ? el('span', { class: 'no-i18n', dir: 'auto', text: x.join(', ') }) : el('span', { text: ppl(x.length) }))));
    $('tm-out').querySelectorAll('li').forEach((li, i) => li.style.setProperty('--gc', 'var(--c' + COL[i % 8] + ')'));
  }
  const setK = (v) => { R.k = E.clamp(Math.round(v) || 1, 1, Math.max(1, Math.floor(head() / 2))); drawTeams(); fitPts(); };
  function hideTeams() { S.names = $('tm-names').value.slice(0, 4000); $('teams').hidden = true; keep(); drawPts(); $('r-teams').focus({ preventScroll: true }); }
  $('r-teams').onclick = () => { stopHere(); $('tm-names').value = S.names; $('teams').hidden = false; drawTeams(); $('tm-x').focus({ preventScroll: true }); }; const stopHere = () => { if (T.end) drawClock(); };
  $('tm-x').onclick = hideTeams; $('tm-names').oninput = () => { S.names = $('tm-names').value.slice(0, 4000); keep(); drawTeams(); }; $('tm-mix').onclick = () => { order = EDU.shuffle(names()); drawTeams(); };
  $('tm-less').onclick = () => { setK(count() - 1); $('tm-k').value = count(); }; $('tm-more').onclick = () => { setK(count() + 1); $('tm-k').value = count(); }; $('tm-k').oninput = () => { if (Number($('tm-k').value) >= 1) setK(Number($('tm-k').value)); }; $('tm-k').onblur = () => { if (R) $('tm-k').value = count(); };
  function fitPts() { const k = E.clamp(count(), 2, 12); while (R.pts.length < k) R.pts.push(0); if (R.pts.length > k && !R.pts.slice(k).some(Boolean)) R.pts.length = k; }
  function drawPts() {
    const box = $('pts'); $('r-pts').setAttribute('aria-pressed', String(!!R.show)); box.hidden = !R.show; if (!R.show) { box.replaceChildren(); return; } fitPts();
    box.replaceChildren(...R.pts.map((v, i) => { const name = t('team_n', { n: i + 1 }), out = el('b', { 'aria-live': 'polite', text: String(v) }), add = (d) => () => { R.pts[i] = E.clamp(R.pts[i] + d, -99, 999); out.textContent = R.pts[i]; if (!R.end) { S.run = { ...R, at: Date.now() }; keep(); } }; return el('div', { class: 'pt' }, el('span', { text: name }), el('button', { type: 'button', 'aria-label': t('minus_point', { name }), text: '−', onclick: add(-1) }), out, el('button', { type: 'button', 'aria-label': t('plus_point', { name }), text: '+', onclick: add(1) })); }));
  }
  $('r-pts').onclick = () => { R.show = !R.show; drawPts(); if (!R.end) { S.run = { ...R, at: Date.now() }; keep(); } if (R.show) $('pts').scrollIntoView({ block: 'nearest' }); };

  /* ---------- the page ---------- */
  function setView(v) { view = v; draw(); scrollTo(0, 0); }
  $('nav-find').onclick = () => { if (open) { open.y = 0; view = 'find'; back(); } else setView('find'); }; $('nav-plan').onclick = () => { if (open) { open.y = 0; view = 'plan'; back(); } else setView('plan'); };
  $('cont').onclick = () => { const r = S.run; if (r) start(r.items, r); };
  function drawNav() { $('nav-find').setAttribute('aria-pressed', String(view === 'find')); $('nav-plan').setAttribute('aria-pressed', String(view === 'plan')); $('nav-plan').textContent = t('tab_plan') + (S.plan.length ? ' (' + S.plan.length + ')' : ''); const r = S.run, x = r && r.items[r.i]; $('cont').hidden = !r || !!open; if (r) $('cont').textContent = '▶ ' + t('carry_on', { name: x.brk ? t('brk') : W(E.BY[x.id]).name }); }
  function draw() { $('find').hidden = view !== 'find' || !!open; $('plan').hidden = view !== 'plan' || !!open; $('one').hidden = !open; drawNav(); drawOne(); if (!open && view === 'find') { drawChoose(); drawList(); } if (!open && view === 'plan') drawPlan(); }
  EDU.onLang(() => { draw(); if (R) { slide(true); if (!$('teams').hidden) drawTeams(); } if (!$('undo').hidden) $('undo').hidden = true; });
  if (layer()) { try { history.replaceState(null, ''); } catch (e) { /* fine */ } }
  draw(); EDUPlay({ before: $('find'), ways: [{ id: 'lead' }], begun: () => $('find').hidden });      /* "How do you want to play?" (shared/play.js): there is one way */
  window.__appTest = { s: () => S, r: () => R, clock: () => T, planText, names: () => order };
})();
