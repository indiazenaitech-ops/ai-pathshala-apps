/* Grade & Final Exam Calculator (apps/grade-calculator): the page. The sums are in engine.js (window.GRC). Nothing leaves this device. */
(function () {
  'use strict';
  const G = window.GRC, R = G.R, B = BigInt, store = EDU.store('grade-calculator'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const OUT = !!EDU.abroad;        /* abroad a total also has a letter (A, A-, B+ ...); in India the goals are the pass mark and full tens */
  G.HOME.comma = !!(OUT && EDU.region.k);
  const dash = '\u2013', PARTS = 30, TERMS = 16, COURSES = 20, SCALE = 20, ZERO = R(0), HUN = R(100);

  /* ---- what is remembered, cleaned when it is read ---- */
  const s0 = store.get('s', null), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), o = obj(s0), list = (v) => (Array.isArray(v) ? v : []);
  const str = (v, d, n) => (typeof v === 'string' ? v.slice(0, n || 60) : typeof v === 'number' && isFinite(v) ? String(v) : d), pick = (v, l, d) => (l.includes(v) ? v : d), yes = (v, d) => (typeof v === 'boolean' ? v : d);
  const part = (r) => { r = obj(r); return { n: str(r.n, ''), m: str(r.m, '', 200), o: str(r.o, '', 14), w: str(r.w, '', 14), d: Math.max(0, Math.min(20, Math.floor(Number(r.d)) || 0)), x: r.x === true }; };
  const crs = (r) => { r = obj(r); return { n: str(r.n, ''), g: str(r.g, '', 6), c: str(r.c, '', 14), l: pick(r.l, [0, 1, 2], 0) }; };
  const EX = {
    parts: () => { const w = OUT ? [20, 30, 20, 30] : [10, 20, 10, 60]; return [[t('a_homework'), '9 8 10', '10'], [t('tests'), '43', '50'], [t('project_label'), '85', ''], [t('wt_final'), '', '']].map(([n, m, of], i) => part({ n, m, o: of, w: String(w[i]), d: i ? 0 : 1 })); },
    terms: () => [[crs({ n: t('sub_english'), g: 'A', c: '3' }), crs({ n: t('sub_maths'), g: 'B+', c: '4' }), crs({ n: t('sub_science'), g: 'A-', c: '4', l: 2 })]]
  };
  let S = null;
  function build(v) {
    const f = obj(v.f), c = obj(v.c), g = obj(v.g), x = obj(v.x), sc = list(v.scale).slice(0, SCALE).map((r) => { r = obj(r); return { l: str(r.l, '', 4), f: str(r.f, '', 8), p: str(r.p, '', 8) }; });
    return {
      f: { mode: pick(f.mode, ['marks', 'pct'], OUT ? 'pct' : 'marks'), now: str(f.now, '88', 14), w: str(f.w, '30', 14), got: str(f.got, OUT ? '170' : '28', 14), of: str(f.of, OUT ? '200' : '40', 14), max: str(f.max, OUT ? '100' : '60', 14), goal: str(f.goal, OUT ? 'A-' : '60', 6), own: str(f.own, '75', 14), pp: str(f.pp, '40', 14), po: str(f.po, '40', 14) },
      c: { mode: pick(c.mode, ['w', 'p'], 'w'), rows: Array.isArray(c.rows) ? c.rows.slice(0, PARTS).map(part) : EX.parts(), goal: str(c.goal, OUT ? 'A-' : '80', 6), own: str(c.own, '75', 14) },
      g: { wt: yes(g.wt, false), terms: Array.isArray(g.terms) && g.terms.length ? g.terms.slice(0, TERMS).map((r) => list(r).slice(0, COURSES).map(crs)) : EX.terms(), pc: str(g.pc, '', 14), pg: str(g.pg, '', 14), pw: str(g.pw, '', 14), rep: pick(g.rep, ['all', 'last', 'best'], 'all') },
      scale: sc.length ? sc : G.SCALES.pm(), bon: [str(list(v.bon)[0], '0.5', 6), str(list(v.bon)[1], '1', 6)], rnd: yes(v.rnd, false), paper: EDU.paper().id, ex: { f: yes(x.f, true), c: yes(x.c, true), g: yes(x.g, true) }
    };
  }
  EDU.init({ slug: 'grade-calculator', title: 'app_title', paper: OUT ? 'own' : true });
  { const w = obj(s0); S = build({ ...w, x: w.ex }); if (S.ex.c) S.c.rows = EX.parts(); if (S.ex.g) S.g.terms = EX.terms(); }
  document.body.classList.toggle('gr-in-only', !OUT);

  /* ---- removing something can be taken back until the next change ---- */
  let before = null;
  const keep = () => { store.set('s', S); before = null; $('undo').hidden = true; };
  function undoable(msg, fn) { const old = JSON.stringify(S); fn(); drawAll(); keep(); before = old; $('undo').firstElementChild.textContent = msg; $('undo').hidden = false; }
  $('btn-undo').onclick = () => { if (!before) return; S = JSON.parse(before); drawAll(); keep(); };
  const mine = (k) => { if (S.ex[k]) { S.ex[k] = false; $(k + '-ex').hidden = true; } };

  /* ---- how numbers are written ---- */
  const iso = (x) => '\u2066' + x + '\u2069', cut = (s, n) => String(s).replace(/[\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n || 60);
  const num = (s) => { const r = G.num(s); return r && !r.bad ? r.v : null; };
  const scale = () => { const seen = new Set(); return S.scale.map((x) => ({ l: x.l.trim(), f: num(x.f) || (OUT ? null : ZERO), p: num(x.p) })).filter((x) => x.l && x.f && x.p && !seen.has(x.l) && seen.add(x.l)); };
  const bonus = () => [ZERO, num(S.bon[0]) || ZERO, num(S.bon[1]) || ZERO];
  /* the totals somebody can wish for, each from its share (0 to 1) */
  function goals() {
    const l = OUT ? scale().filter((x) => x.f[0] > 0n).sort((a, b) => G.cmp(b.f, a.f)).map((x) => ({ id: x.l, name: x.l, pct: G.dec(x.f, 2) + '%', min: x.f })) : (() => { const po = num(S.f.po) || ZERO; return [...(po[0] > 0n ? [{ id: 'pass', name: t('pass'), pct: G.dec(po, 2) + '%', min: po }] : []), ...[50, 60, 70, 80, 90].filter((n) => G.cmp(R(n), po) > 0).map((n) => ({ id: String(n), name: '', pct: n + '%', min: R(n) }))]; })();
    return l.map((x) => ({ ...x, at: G.from(x.min, S.rnd) }));
  }
  const goalText = (g) => (g.name ? cut(g.name) + ' · ' : '') + iso(g.pct);
  const goalOf = (v) => { const l = goals(); if (v.goal === 'own') { const n = num(v.own); return n && G.cmp(n, R(200)) <= 0 ? { id: 'own', name: '', pct: G.dec(n, 2) + '%', min: n, at: G.from(n, S.rnd) } : null; } return l.find((x) => x.id === v.goal) || (!OUT && (v.goal === 'pass' || (num(v.goal) && G.cmp(num(v.goal), num(S.f.po) || ZERO) <= 0)) ? l[0] : l[OUT ? 1 : 2]) || l[0] || null; };
  /* a share as a percentage with two places; never rounded up over the border of a grade it does not reach */
  function pct(v) { const h = R(B(G.dec(G.mul(v, R(10000)), 0)), 10000); return G.dec(G.mul(v, HUN), 2, G.cmp(h, v) > 0 && goals().some((g) => G.cmp(v, g.at) < 0 && G.cmp(h, g.at) >= 0) ? 'down' : '') + '%'; }
  const letter = (v) => { const g = OUT ? G.gradeOf(scale(), v, S.rnd) : null; return g ? cut(g.l) : ''; };
  const total = (v) => { const l = letter(v); return iso(pct(v) + (l ? ' (' + l + ')' : '')); };
  /* a share of the open part as marks ("33 / 60", rounded up to a whole mark) or as percent; v = the share that is really shown */
  function amount(share, full) {
    if (!full) { const s = G.dec(G.mul(share, HUN), 2, 'up'); return { text: s + '%', v: G.div(num(s), HUN), small: '' }; }
    const m = G.mul(share, full); let up = G.ceil(m); if (G.cmp(up, full) > 0 && G.cmp(m, full) <= 0) up = num(G.dec(m, 2, 'up')); const v = G.div(up, full);
    return { text: G.dec(up, 2) + ' / ' + G.dec(full, 2), v, small: G.dec(G.mul(v, HUN), 1) + '%', exact: G.cmp(up, m) ? G.dec(m, 2, 'up') : '' };
  }
  const p = (cls, text) => el('p', { class: 'gr-sub' + (cls ? ' ' + cls : ''), text }), say = (box, msg) => { box.hidden = !msg; if (box.textContent !== msg) box.textContent = msg; };
  const flag = (i, bad) => { if (bad) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); };
  const big = (text, small) => el('p', { class: 'gr-big no-i18n' }, el('bdi', { dir: 'ltr', text }), small ? el('small', { class: /%/.test(small) ? '' : 'l' }, '\u00a0 ', el('bdi', { dir: 'ltr', text: small })) : null), word = (key) => el('p', { class: 'gr-big word', text: t(key) });

  /* the answer in one line, and what belongs to it. k: {have, rest, full, least} */
  function answer(k, goal, head) {
    const r = G.need(k.have, k.rest, goal.at, k.least), a = amount(r.need, k.full), L = [el('p', { class: 'gr-lab', text: head })], T = [];
    if (r.state === 'need') { L.push(big(a.text, a.small)); T.push(head + ': ' + iso(a.text)); if (r.byLeast) L.push(p('', t('r_paper', { n: iso(a.text) }))); L.push(p('', t('r_then', { p: total(G.add(k.have, G.mul(k.rest, a.v))) }))); if (a.exact) L.push(p('quiet', t('r_exact', { n: iso(a.exact) }))); }
    if (r.state === 'safe') L.push(word('safe'), p('', t('r_safe', { p: total(k.have) })));
    if (r.state === 'never') { const top = goals().filter((g) => G.need(k.have, k.rest, g.at, k.least).state !== 'never').sort((x, y) => G.cmp(y.at, x.at))[0]; L.push(word('never'), p('', t('r_never', { p: total(r.best) })), p('', t('r_would', { n: iso(a.text) }))); if (top) L.push(p('', t('r_best', { g: iso(goalText(top)) }))); }
    return { r, a, nodes: L, text: L.slice(1).map((e) => e.textContent) };
  }
  function goalRows(k) { return goals().map((g) => { const r = G.need(k.have, k.rest, g.at, k.least), a = amount(r.need, k.full); return { id: g.id, goal: goalText(g), need: r.state === 'need' ? a.text : t(r.state === 'safe' ? 'safe' : 'never'), num: r.state === 'need', off: r.state === 'never' }; }); }
  function goalTable(tab, rows, on) {
    tab.replaceChildren(el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: t('wish') }), el('th', { scope: 'col', text: t('need_c') }))), el('tbody', {}, ...rows.map((r) => el('tr', { class: r.id === on ? 'on' : '' }, el('th', { scope: 'row' }, el('bdi', { text: r.goal })), el('td', { class: r.num ? 'gr-num' : r.off ? 'off' : '' }, el('bdi', r.num ? { dir: 'ltr', text: r.need } : { text: r.need }))))));
  }
  function goalSelect(sel, v) { const l = goals(), now = goalOf(v), id = v.goal === 'own' ? 'own' : now ? now.id : 'own'; sel.replaceChildren(...l.map((g) => el('option', { value: g.id, text: goalText(g) })), el('option', { value: 'own', text: t('own') })); sel.value = id; }

  /* ---- 1: the final exam ---- */
  const FIN = { k: null, tried: false }, IN = ['now', 'w', 'got', 'of', 'max', 'own', 'pp', 'po'], SPLITS = [[20, 80], [30, 70], [40, 60], [50, 50]];
  function readFinal() {
    const v = S.f, bad = {}, m = v.mode === 'marks', msg = [], err = (k, key, a) => { bad[k] = true; msg.push(t(key, a)); }, need = (k) => { const s = v[k].trim(); if (!s) { bad[k] = 'empty'; return null; } const x = k === 'now' || k === 'got' ? G.scores(s, k === 'got' ? num(v.of) || HUN : HUN) : null; if (x && s.includes('/')) { if (x.bad || x.list.length !== 1) { err(k, 'e_num'); return null; } return G.mul(x.list[0].p, k === 'got' ? num(v.of) || HUN : HUN); } const n = G.num(s); if (!n || n.bad) { err(k, 'e_num'); return null; } return n.pct && k === 'got' ? G.mul(G.div(n.v, HUN), num(v.of) || HUN) : n.v; };
    let k = null; const goal = goalOf(v); if (v.goal === 'own' && !goal) { if (v.own.trim()) err('own', 'e_num'); else bad.own = 'empty'; }
    const share = (key) => { if (OUT || !v[key].trim()) return ZERO; const n = need(key); if (n && G.cmp(n, HUN) > 0) { err(key, 'e_w'); return ZERO; } return n ? G.div(n, HUN) : ZERO; };
    if (!m) { const now = need('now'), w = need('w'), least = share('pp'); share('po'); if (w && G.cmp(w, HUN) > 0) err('w', 'e_w'); if (now && G.cmp(now, R(200)) > 0) err('now', 'e_over', { n: iso('200') }); if (now && w && !msg.length) { const rest = G.div(w, HUN); k = { have: G.mul(G.div(now, HUN), G.sub(R(1), rest)), rest, full: null, least }; } }
    else { const got = need('got'), of = need('of'), max = need('max'), least = share('pp'); share('po'); if (got && of && G.cmp(got, OUT ? G.mul(of, R(2)) : of) > 0) err('got', 'e_over', { n: iso(G.dec(of, 2)) });
      if (got && of && max && !msg.length) { const all = G.add(of, max); if (!all[0]) err('max', 'e_num'); else k = { have: G.div(got, all), rest: G.div(max, all), full: max, least }; } }
    return { k: Object.keys(bad).length ? null : k, goal, bad, msg: msg[0] || '' };
  }
  function final() {
    const x = readFinal(), v = S.f, k = x.k; FIN.k = k; $$('[data-f]', $('s-fin')).forEach((e) => { e.hidden = e.dataset.f !== v.mode; }); $('f-split').hidden = v.mode !== 'marks'; $('f-own-l').hidden = $('f-goal').value !== 'own'; $$('#f-mode button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === v.mode)));
    $$('#f-split button').forEach((b, i) => b.setAttribute('aria-pressed', String(SPLITS[i][0] === Number(v.of) && SPLITS[i][1] === Number(v.max)))); IN.forEach((i) => flag($('f-' + i), x.bad[i] === true));
    say($('f-msg'), k ? '' : x.msg || t('e_fill')); $('f-out').hidden = $('f-res').hidden = !k; { const own = (i) => iso(num(v[i]) && x.bad[i] !== true ? G.dec(num(v[i]), 2) + '%' : dash); $('f-pass-s').textContent = t('p_sum', { a: own('pp'), b: own('po') }); if (x.bad.pp || x.bad.po) $('f-pass').open = true; } if (!k) return;
    if (!k.rest[0]) { $('f-res').replaceChildren(big(pct(k.have), letter(k.have)), p('', t('r_zero', { p: total(k.have) }))); $('f-try').hidden = $('f-tab').hidden = $('f-tab-h').hidden = true; FIN.text = [t('r_zero', { p: total(k.have) })]; FIN.rows = []; return; }
    const A = answer(k, x.goal, t('need_h')); FIN.text = [t('need_h') + ': ' + (A.text[0] || '').replace(/\u00a0 /, ' · '), ...A.text.slice(1)]; $('f-res').replaceChildren(...A.nodes); FIN.rows = goalRows(k); goalTable($('f-tab'), FIN.rows, x.goal.id); $('f-tab').hidden = $('f-tab-h').hidden = false;
    const top = k.full ? Math.floor(Number(G.dec(k.full, 2, 'down'))) : 100, r = $('f-range'); $('f-try').hidden = top < 1; r.max = String(top); if (!FIN.tried) r.value = String(Math.min(top, Math.max(0, Math.ceil(Number(k.full ? A.a.text.split(' / ')[0] : A.a.text.replace('%', '')))))); tryIt();
  }
  function tryIt() { const k = FIN.k; if (!k || !k.rest[0]) return; const n = R(B($('f-range').value)), share = G.div(n, k.full || HUN), m = k.full ? G.dec(n, 0) + ' / ' + G.dec(k.full, 2) : G.dec(n, 0) + '%', low = G.cmp(share, k.least) < 0 ? ' ' + t('r_paper', { n: iso(amount(k.least, k.full).text) }) : '', s = t('try_say', { m: iso(m), p: total(G.add(k.have, G.mul(k.rest, share))) }) + low; $('f-say').textContent = s; $('f-range').setAttribute('aria-valuetext', cut(s, 300)); }
  $('f-range').oninput = () => { FIN.tried = true; tryIt(); };
  IN.forEach((i) => { $('f-' + i).oninput = () => { S.f[i] = $('f-' + i).value; mine('f'); keep(); FIN.tried = false; if (i === 'po') { goalSelect($('f-goal'), S.f); goalSelect($('c-goal'), S.c); course(); } final(); }; });
  $('f-goal').onchange = () => { S.f.goal = $('f-goal').value; keep(); FIN.tried = false; final(); if (S.f.goal === 'own') $('f-own').focus(); };
  $$('#f-mode button').forEach((b) => { b.onclick = () => { S.f.mode = b.dataset.m; keep(); FIN.tried = false; final(); }; });
  $('f-split').replaceChildren(...SPLITS.map(([a, b]) => el('button', { type: 'button', class: 'no-i18n', dir: 'ltr', text: a + ' + ' + b, onclick: () => { S.f.of = $('f-of').value = String(a); S.f.max = $('f-max').value = String(b); const g = num(S.f.got); if (S.ex.f && g && G.cmp(g, R(a)) > 0) S.f.got = $('f-got').value = String(Math.round(a * 0.7)); keep(); FIN.tried = false; final(); } })));

  /* ---- 2: a course from its parts ---- */
  const CR = { rows: [], c: null };
  const field = (label, input, cls) => el('label', { class: 'field' + (cls ? ' ' + cls : '') }, el('span', { text: label }), input), entry = (v, max, ph, fn) => { const i = el('input', { class: 'gr-in no-i18n', type: 'text', dir: 'ltr', inputmode: 'decimal', autocomplete: 'off', maxlength: String(max), placeholder: ph || null }); i.value = v; i.oninput = () => fn(i.value); return i; };
  const nameBox = (r, ph, label, k) => { const i = el('input', { class: 'gr-name no-i18n', type: 'text', maxlength: '60', autocomplete: 'off', placeholder: ph, 'aria-label': label }); i.value = r.n; const way = () => { if (i.value) i.dir = 'auto'; else i.removeAttribute('dir'); }; way(); i.oninput = () => { r.n = i.value; way(); mine(k); keep(); if (k === 'c') course(); else gpa(); }; return i; };
  const cross = (label, fn) => el('button', { type: 'button', class: 'btn btn-ghost gr-x', 'aria-label': label, onclick: fn }, el('span', { 'aria-hidden': 'true', text: '✕' }));
  const partName = (r, i) => cut(r.n.trim()) || t('part') + ' ' + iso(i + 1);
  function parts() {
    const pts = S.c.mode === 'p'; CR.rows = [];
    $('c-rows').replaceChildren(...S.c.rows.map((r, i) => {
      const go = (k) => (v) => { r[k] = v; mine('c'); keep(); course(); }, m = entry(r.m, 200, '', go('m')), ot = entry(r.o, 14, '100', go('o')), w = entry(r.w, 14, '', go('w')), no = t('part') + ' ' + iso(i + 1);
      const plus = el('button', { type: 'button', 'aria-label': t('more_m'), title: t('more_m'), text: '+' }); plus.onpointerdown = (e) => e.preventDefault();
      /* number keyboards of phones have no space bar: this key makes room for the next mark, and the keyboard stays open */
      plus.onclick = () => { m.focus(); m.value = m.value.trim() ? m.value.replace(/\s*$/, ' ') : ''; m.setSelectionRange(m.value.length, m.value.length); r.m = m.value; };
      const low = el('select', { onchange: () => { r.d = Number(low.value); mine('c'); keep(); course(); } }), lowL = el('label', {}, el('span', { text: t('low') }), low), st = el('span'), one = pts && r.x;
      m.setAttribute('aria-describedby', 'c-st' + i); st.id = 'c-st' + i; CR.rows.push({ m, o: ot, w, low, lowL, st });
      return el('div', { class: 'gr-part', role: 'group', 'aria-label': no }, el('div', { class: 'gr-head' }, nameBox(r, no, no, 'c'), cross(t('delete') + ': ' + partName(r, i), () => { undoable(t('deleted'), () => { S.ex.c = false; S.c.rows.splice(i, 1); }); $('c-add').focus({ preventScroll: true }); })),
        el('div', { class: 'gr-3' + (one ? ' one' : pts ? ' two' : '') }, field(t('marks'), el('span', { class: 'gr-mk' }, m, plus)), one ? null : field(t('c_max'), ot), pts ? null : field(t('weight'), w)), el('p', { class: 'gr-read' }, r.x ? el('span', { class: 'gr-tag', text: t('x_tag') }) : null, st, lowL));
    }));
    $('c-add').hidden = $('c-addx').hidden = S.c.rows.length >= PARTS; $$('#c-mode button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === S.c.mode)));
  }
  function course() {
    const pts = S.c.mode === 'p', rows = S.c.rows, c = G.course(rows, pts), C = CR; C.c = c; C.text = []; C.table = [];
    c.rows.forEach((x, i) => {
      const u = C.rows[i], many = x.many || 0; flag(u.m, x.bad === 'm' || x.bad === 'big'); flag(u.o, x.bad === 'o'); flag(u.w, x.bad === 'w' || x.bad === 'now'); if (u.lowL.hidden !== many < 2) u.lowL.hidden = many < 2;
      if (many > 1 && u.low.options.length !== many) { u.low.replaceChildren(...Array.from({ length: many }, (_, k) => el('option', { value: String(k), text: String(k) }))); } if (many > 1) u.low.value = String(Math.min(rows[i].d, many - 1));
      const val = pts && rows[i].x ? '+' + G.dec(x.add || ZERO, 2) : x.p ? (rows[i].x ? '+' + G.dec(x.add, 2) + '%' : pct(x.p)) : ''; x.say = x.bad || x.empty ? '' : !x.on ? (rows[i].x ? '' : t('not_yet')) : many > 1 && x.p ? t('n_marks', { n: iso(x.kept), p: iso(pct(x.p)) }) + (rows[i].x ? ' · ' + iso(val) : '') : iso(val); if (u.st.textContent !== x.say) u.st.textContent = x.say;
    });
    const none = !c.bad && !c.now, sum = G.dec(c.total, 2), off = !pts && !c.bad && c.total[0] > 0n && G.cmp(c.total, HUN) !== 0; $('c-sum').hidden = !off; if (off) say($('c-sum-t'), t('w_sum', { n: iso(sum) }));
    say($('c-msg'), c.bad ? t(c.bad === 'now' ? 'e_wt' : 'e_box') : none ? t(c.rows.some((x) => x.on) ? 'e_wt' : 'e_now') : ''); $('c-out').hidden = !!c.bad || none; $('c-own-l').hidden = $('c-goal').value !== 'own'; if (c.bad || none) return;
    const open = c.rest[0] > 0n, L = letter(c.now), res = [el('p', { class: 'gr-lab', text: t(open ? 'c_now' : 'c_end') }), big(pct(c.now), L), pts ? p('quiet', iso(G.dec(G.add(c.got, c.extra), 2) + ' / ' + G.dec(c.done, 2))) : null];
    if (open) res.push(p('', t('c_done', { p: iso(G.dec(G.mul(G.div(c.done, c.total), HUN), 1) + '%') })), p('', t('c_range', { a: total(c.have), b: total(G.add(c.have, c.rest)) })));
    if (OUT && !S.rnd) { const n = R(B(G.dec(G.mul(c.now, HUN), 0)), 100), l = letter(n); if (G.cmp(n, c.now) > 0 && l !== L) res.push(p('quiet', t('rnd_note', { p: iso(G.dec(G.mul(n, HUN), 0) + '%'), g: iso(l) }))); }
    $('c-res').replaceChildren(...res.filter(Boolean)); C.text = res.filter(Boolean).slice(1).map((e) => e.textContent); C.text[0] = t(open ? 'c_now' : 'c_end') + ': ' + C.text[0].replace(/\u00a0 /, ' · ');
    $('c-more').hidden = !open; if (!open) return; const goal = goalOf(S.c), own = S.c.goal === 'own' && !goal; flag($('c-own'), own); $('c-need').hidden = own; $('c-tab').hidden = $('c-tab-h').hidden = false;
    const k = { have: c.have, rest: c.rest, full: pts ? G.sub(c.total, c.done) : null, least: ZERO }, names = c.rows.map((x, i) => (x.open && x.w[0] > 0n ? partName(rows[i], i) : '')).filter(Boolean); C.table = goalRows(k); goalTable($('c-tab'), C.table, S.c.goal === 'own' ? 'own' : goal && goal.id);
    if (goal) { const A = answer(k, goal, names.length === 1 ? t('need_c') + ' · ' + names[0] : t('need_r')); $('c-need').replaceChildren(...A.nodes); C.text.push(A.nodes[0].textContent + ': ' + A.text[0].replace(/\u00a0 /, ' · '), ...A.text.slice(1)); }
  }
  $('c-goal').onchange = () => { S.c.goal = $('c-goal').value; keep(); course(); if (S.c.goal === 'own') $('c-own').focus(); }; $('c-own').oninput = () => { S.c.own = $('c-own').value; keep(); course(); };
  $$('#c-mode button').forEach((b) => { b.onclick = () => { S.c.mode = b.dataset.m; keep(); parts(); course(); }; });
  const addPart = (x) => { S.c.rows.push(part({ x })); mine('c'); keep(); parts(); course(); $$('.gr-name', $('c-rows')).pop().focus(); }; $('c-add').onclick = () => addPart(false); $('c-addx').onclick = () => addPart(true);
  $('c-clear').onclick = () => { undoable(t('deleted'), () => { S.ex.c = false; S.c.rows = [part({}), part({}), part({})]; }); $$('.gr-name', $('c-rows'))[0].focus(); };
  $('c-scale').onclick = () => { const rows = S.c.rows, at = rows.map((r, i) => i).filter((i) => !rows[i].x && num(rows[i].w)), old = at.map((i) => num(rows[i].w)), l = G.scaled(old), f = G.div(HUN, G.sum(old)); undoable(t('w_done'), () => { at.forEach((i, k) => { rows[i].w = G.dec(l[k], 2); }); rows.forEach((r) => { const w = r.x && num(r.w); if (w) r.w = G.dec(G.mul(w, f), 2); }); S.ex.c = false; }); };

  /* ---- 3: GPA ---- */
  const GP = { rows: [], heads: [], g: null };
  const levels = () => [t('lv0'), t('lv1'), t('lv2')];
  function terms() {
    const sc = scale(); GP.rows = []; GP.heads = [];
    $('g-terms').replaceChildren(...S.g.terms.map((T, ti) => {
      const h = el('span', { class: 'gr-gpa no-i18n' }), name = t('sem_n', { n: iso(ti + 1) }); GP.heads.push(h);
      const lines = T.map((r, i) => {
        const no = t('col_subject') + ' ' + iso(i + 1), g = el('select', { class: 'no-i18n', 'aria-label': t('col_grade') }, el('option', { value: '', text: dash }), ...sc.map((x) => el('option', { value: x.l, text: iso(cut(x.l)) })), el('optgroup', { label: t('g_p') }, el('option', { value: '*p', text: 'P' }))), lv = el('select', { class: 'gr-lv', 'aria-label': t('lv') }, ...levels().map((x, k) => el('option', { value: String(k), text: x })));
        g.value = r.g === '*p' || sc.some((x) => x.l === r.g) ? r.g : ''; lv.value = String(r.l); g.onchange = () => { r.g = g.value; mine('g'); keep(); gpa(); }; lv.onchange = () => { r.l = Number(lv.value); mine('g'); keep(); gpa(); };
        const c = entry(r.c, 14, '1', (v) => { r.c = v; mine('g'); keep(); gpa(); }), note = el('p', { class: 'gr-outs', hidden: true, text: t('not_c') }); c.setAttribute('aria-label', t('col_credits'));
        const row = el('div', { class: 'gr-c', role: 'group', 'aria-label': no }, nameBox(r, no, no, 'g'), g, c, cross(t('delete') + ': ' + (cut(r.n.trim()) || no), () => { undoable(t('deleted'), () => { S.ex.g = false; T.splice(i, 1); }); $$('.gr-term', $('g-terms'))[ti].querySelector('.gr-addc').focus({ preventScroll: true }); }), lv, note); GP.rows.push({ row, c, note, at: [ti, i] }); return row;
      });
      const add = el('button', { type: 'button', class: 'btn btn-sm gr-addc', style: { minHeight: '40px' }, hidden: T.length >= COURSES, onclick: () => { T.push(crs({ c: T.length ? T[T.length - 1].c : '' })); mine('g'); keep(); terms(); gpa(); $$('.gr-term', $('g-terms'))[ti].querySelectorAll('.gr-name')[T.length - 1].focus(); } }, el('span', { 'aria-hidden': 'true', text: '+' }), el('span', { text: t('un_add_subject') }));
      return el('section', { class: 'gr-term' }, el('div', { class: 'gr-th' }, el('h3', { text: name }), h, S.g.terms.length > 1 ? cross(t('delete') + ': ' + name, () => { undoable(t('deleted'), () => { S.ex.g = false; S.g.terms.splice(ti, 1); }); $('g-addt').focus({ preventScroll: true }); }) : null), T.length ? el('div', { class: 'gr-c top', 'aria-hidden': 'true' }, el('span', { text: t('col_subject') }), el('span', { text: t('col_grade') }), el('span', { text: t('col_credits') })) : null, ...lines, add);
    })); $('g-addt').hidden = S.g.terms.length >= TERMS;
  }
  const two = (v) => { const [a, b] = G.dec(v, 2).split('.'); return a + '.' + (b || '').padEnd(2, '0'); };
  function gpa() {
    const v = S.g, has = [v.pc, v.pg].map((x) => !!x.trim()), n = [num(v.pc), num(v.pg), num(v.pw)], bad = [has[0] !== has[1] && !has[0] || (has[0] && (!n[0] || !n[0][0])), has[0] !== has[1] && !has[1] || (has[1] && (!n[1] || G.cmp(n[1], R(20)) > 0)), !!v.pw.trim() && v.wt && (!n[2] || G.cmp(n[2], R(20)) > 0)];
    ['pc', 'pg', 'pw'].forEach((i, k) => flag($('g-' + i), bad[k])); $('s-gpa').classList.toggle('gr-wt', v.wt); $('g-pw-l').hidden = !v.wt; $('g-pw').placeholder = n[1] ? G.dec(n[1], 3) : '';
    const g = G.gpa(v.terms, scale(), bonus(), v.rep, has[0] && has[1] && !bad[0] && !bad[1] ? { c: n[0], g: n[1], w: v.wt ? n[2] : null } : null); GP.g = g; let wrong = false;
    GP.rows.forEach((u) => { const [ti, i] = u.at, x = g.rows[ti][i], r = v.terms[ti][i], out = x.out || r.g === '*p' || (!!r.g && !x.on && !x.bad); flag(u.c, x.bad); wrong = wrong || x.bad; u.row.classList.toggle('out', x.out); if (u.note.hidden === out) u.note.hidden = !out; }); GP.heads.forEach((h, i) => { const T = g.terms[i]; h.textContent = T.gpa ? 'GPA ' + two(T.gpa) + (v.wt ? ' · ' + two(T.wgpa) : '') : ''; });
    const err = wrong || bad.some(Boolean); say($('g-msg'), err ? t('e_box') : g.all.gpa ? '' : t('e_gpa')); $('g-out').hidden = err || !g.all.gpa; if (err || !g.all.gpa) return;
    const line = (pt, q) => t('g_sum', { p: iso(G.dec(pt, 3)), c: iso(G.dec(g.all.c, 3)), g: iso(G.dec(q, 3)) }).replace(' = ', ' =\u00a0'); $('g-v').textContent = two(g.all.gpa); $('g-vw').textContent = two(g.all.wgpa); $('g-sum').textContent = line(g.all.p, g.all.gpa); $('g-sumw').hidden = !v.wt; $('g-sumw').textContent = line(g.all.w, g.all.wgpa);
    $('g-rep').hidden = !g.twice.length; if (g.twice.length) { $('g-rep-t').textContent = t('rep', { n: g.twice.slice(0, 4).map((x) => cut(x, 40)).join(', ') }); $$('#g-rep-p button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === v.rep))); }
  }
  $('g-wt').onchange = () => { S.g.wt = $('g-wt').checked; keep(); gpa(); }; $$('#g-rep-p button').forEach((b) => { b.onclick = () => { S.g.rep = b.dataset.m; keep(); gpa(); }; }); ['pc', 'pg', 'pw'].forEach((i) => { $('g-' + i).oninput = () => { S.g[i] = $('g-' + i).value; keep(); gpa(); }; });
  $('g-addt').onclick = () => { const T = S.g.terms[S.g.terms.length - 1]; S.g.terms.push([crs({ c: T.length ? T[0].c : '' })]); mine('g'); keep(); terms(); gpa(); $$('.gr-term', $('g-terms')).pop().querySelector('.gr-name').focus(); };
  $('g-clear').onclick = () => { undoable(t('deleted'), () => { S.ex.g = false; S.g.terms = [[crs({}), crs({}), crs({})]]; S.g.pc = S.g.pg = S.g.pw = ''; }); $$('.gr-name', $('g-terms'))[0].focus(); };

  /* ---- settings: rounding, the grade scale, extra points, paper ---- */
  const all = () => { goalSelect($('f-goal'), S.f); goalSelect($('c-goal'), S.c); final(); course(); gpa(); };
  function scaleTable() {
    const mini = (r, k, max, label, dec) => { const i = el('input', { class: 'no-i18n' + (dec ? ' gr-in' : ''), type: 'text', dir: 'ltr', inputmode: dec ? 'decimal' : null, autocomplete: 'off', maxlength: String(max), 'aria-label': label }); i.value = r[k]; return i; };
    const rows = S.scale.map((r, n) => { const l = mini(r, 'l', 4, t('col_grade_letter')), f = mini(r, 'f', 8, t('from_c'), true), pt = mini(r, 'p', 8, t('col_gp'), true); let was = r.l.trim();
      l.oninput = () => { r.l = l.value; const to = r.l.trim(); if (to && was && to !== was && S.scale.filter((x) => x.l.trim() === to).length === 1) { S.g.terms.forEach((T) => T.forEach((c) => { if (c.g === was) c.g = to; })); if (S.f.goal === was) S.f.goal = to; if (S.c.goal === was) S.c.goal = to; } if (to) was = to; keep(); scaleCheck(); terms(); all(); }; f.oninput = () => { r.f = f.value; keep(); scaleCheck(); terms(); all(); }; pt.oninput = () => { r.p = pt.value; keep(); scaleCheck(); terms(); all(); };
      return el('tr', {}, el('td', {}, l), el('td', { class: 'gr-from' }, f), el('td', {}, pt), el('td', { style: { width: '46px' } }, S.scale.length > 2 ? cross(t('delete') + ': ' + (cut(r.l) || n + 1), () => { undoable(t('deleted'), () => { S.scale.splice(n, 1); }); $('x-add').focus({ preventScroll: true }); }) : null)); });
    $('x-scale').replaceChildren(el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: t('col_grade_letter') }), el('th', { scope: 'col', class: 'gr-from', text: t('from_c') }), el('th', { scope: 'col', text: t('col_gp') }), el('td', {}))), el('tbody', {}, ...rows)); $('x-add').hidden = S.scale.length >= SCALE; scaleCheck();
  }
  function scaleCheck() {
    const seen = {}; let two = false, bad = false; S.scale.forEach((r) => { const l = r.l.trim(); if (l) seen[l] = (seen[l] || 0) + 1; }); $$('#x-scale tbody tr').forEach((tr, i) => { const r = S.scale[i], [l, f, q] = $$('input', tr), d = !r.l.trim() || seen[r.l.trim()] > 1; flag(l, d); flag(f, !num(r.f)); flag(q, !num(r.p)); two = two || d; bad = bad || !num(r.p) || (OUT && !num(r.f)); });
    say($('x-msg'), two ? t('e_let') : bad ? t('e_num') : ''); const same = (a) => JSON.stringify(a) === JSON.stringify(S.scale); $$('#x-pre button').forEach((b) => b.setAttribute('aria-pressed', String(same(G.SCALES[b.dataset.m]()))));
  }
  $$('#x-pre button').forEach((b) => { b.onclick = () => undoable(t('un_scale_title') + ': ' + b.textContent, () => { S.scale = G.SCALES[b.dataset.m](); const has = new Set(S.scale.map((x) => x.l)), fit = (l) => (has.has(l) ? l : has.has(l.replace(/[+-]$/, '')) ? l.replace(/[+-]$/, '') : ''); S.g.terms.forEach((T) => T.forEach((c) => { if (c.g !== '*p') c.g = fit(c.g); })); if (OUT) [S.f, S.c].forEach((v) => { if (v.goal !== 'own') v.goal = fit(v.goal) || 'A'; }); }); });
  $('x-add').onclick = () => { S.scale.push({ l: '', f: '', p: '' }); keep(); scaleTable(); $$('#x-scale tbody tr').pop().querySelector('input').focus(); };
  $('x-rnd').onchange = () => { S.rnd = $('x-rnd').checked; keep(); all(); }; [0, 1].forEach((i) => { const b = $('x-b' + (i + 1)); b.oninput = () => { S.bon[i] = b.value; flag(b, !num(b.value)); keep(); gpa(); }; });
  function paper() { let n = $('pageRule'); if (!n) { n = el('style', { id: 'pageRule' }); document.head.appendChild(n); } n.textContent = '@page { size: ' + (S.paper === 'letter' ? '8.5in 11in' : 'A4') + '; margin: 14mm; }'; $('x-paper').value = S.paper; } $('x-paper').onchange = () => { S.paper = $('x-paper').value; keep(); EDU.paper.set(S.paper); paper(); }; EDU.paper.onChange(() => { S.paper = EDU.paper().id; paper(); }); $('x-paper').closest('.field').hidden = !OUT;

  /* ---- on paper, as a table, as text ---- */
  const tab = (head, rows, cutRow) => el('table', {}, el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { text: h })))), el('tbody', {}, ...rows.map((r, i) => el('tr', { class: cutRow && cutRow(i) ? 'cut' : '' }, ...r.map((c) => el('td', {}, el('bdi', { text: c }))))))), needTab = (rows) => (rows && rows.length ? [el('h3', { text: t('tab_h') }), tab([t('wish'), t('need_c')], rows.map((r) => [r.goal, r.need]))] : []);
  const given = () => { const v = S.f, L = [], put = (key, val) => { if (val.trim()) L.push([t(key), cut(val)]); }, g = goalOf(v); if (v.mode === 'pct') { put('f_now', v.now); put('f_w', v.w); } else { L.push([t('f_int'), /[/\u2044\u2215\uff0f%]/.test(v.got) ? cut(v.got) : cut(v.got) + ' / ' + cut(v.of)]); put('f_max', v.max); } if (!OUT) { put('p_paper', v.pp); put('p_all', v.po); } if (g) L.push([t('wish'), goalText(g)]); return L; };
  const cHead = () => [t('part'), t('marks'), t('c_max'), ...(S.c.mode === 'p' ? [] : [t('weight')]), '%'], cRows = () => S.c.rows.map((r, i) => [r, CR.c.rows[i], i]).filter(([r, x]) => r.n.trim() || !x.empty).map(([r, x, i]) => [partName(r, i).replace(/[\u2066\u2069]/g, '') + (r.x ? ' (' + t('x_tag') + ')' : ''), cut(r.m, 200), x.empty || (S.c.mode === 'p' && r.x) ? '' : cut(r.o.trim() || '100'), ...(S.c.mode === 'p' ? [] : [cut(r.w)]), x.on ? (x.p ? G.dec(G.mul(x.p, HUN), 2) : '') : x.empty || r.x ? '' : t('not_yet')]);
  const gHead = () => [t('col_subject'), t('col_grade'), t('col_credits'), ...(S.g.wt ? [t('lv')] : []), t('col_gp')], gRows = (ti) => S.g.terms[ti].map((r, i) => [r, GP.g.rows[ti][i], i]).filter(([r]) => r.n.trim() || r.g).map(([r, x, i]) => [cut(r.n.trim()) || t('col_subject') + ' ' + (i + 1), r.g === '*p' ? 'P' : cut(r.g) || dash, cut(r.c.trim() || '1'), ...(S.g.wt ? [levels()[r.l]] : []), x.on && !x.out ? G.dec(S.g.wt ? x.wp : x.p, 3) : t('not_c')]);
  const now = () => { const s = ['s-fin', 's-crs', 's-gpa'].find((i) => !$(i).classList.contains('edu-view-off')); return s || 's-fin'; };
  function sheet() {
    const v = now(), L = []; if (v === 's-fin') L.push(el('h2', { text: t('wt_final') }), tab([t('m_' + S.f.mode), ''], given()), ...(FIN.k ? FIN.text.map((x, i) => el('p', { class: i ? '' : 'end', text: x })) : []), ...(FIN.k ? needTab(FIN.rows) : []));
    if (v === 's-crs') L.push(el('h2', { text: t('v_crs') }), tab(cHead(), cRows()), ...CR.text.map((x, i) => el('p', { class: i ? '' : 'end', text: x })), ...needTab(CR.table), !OUT && CR.table.length ? el('p', { text: t('c_note') }) : '');
    if (v === 's-gpa') { const g = GP.g; L.push(el('h2', { text: 'GPA' })); S.g.terms.forEach((T, i) => { const rows = gRows(i); if (!rows.length) return; L.push(el('h3', { text: t('sem_n', { n: iso(i + 1) }) + (GP.heads[i].textContent ? ' · ' + GP.heads[i].textContent : '') }), tab(gHead(), rows)); }); if (S.g.pc.trim() && S.g.pg.trim()) L.push(el('p', { text: t('prev_c') + ': ' + iso(cut(S.g.pc)) + ' · ' + t('prev_g') + ': ' + iso(cut(S.g.pg)) })); if (g.all.gpa) { L.push(el('p', { class: 'end', text: t('g_all') + ': ' + iso(two(g.all.gpa)) }), el('p', { text: $('g-sum').textContent })); if (S.g.wt) L.push(el('p', { class: 'end', text: t('g_w') + ': ' + iso(two(g.all.wgpa)) }), el('p', { text: $('g-sumw').textContent })); } }
    $('sheet').replaceChildren(...L);
  }
  window.addEventListener('beforeprint', sheet); ['f', 'c', 'g'].forEach((k) => { $(k + '-print').onclick = () => { sheet(); window.print(); }; });
  $('f-copy').onclick = () => EDU.copy([...given().map(([a, b]) => a + ': ' + b), '', ...FIN.text, '', ...FIN.rows.map((r) => r.goal + ': ' + r.need)].join('\n').replace(/[\u2066\u2069]/g, ''));
  /* a name that begins like a formula stays a name in a spreadsheet */
  const csv = (name, rows) => EDU.download(name, EDU.csv.stringify(rows.map((r) => r.map((c) => { const s = String(c).replace(/[\u2066\u2069]/g, ''); return /^[=+\-@\t]/.test(s) && !/^[-+]?[\d.]+%?$/.test(s) ? "'" + s : s; }))), 'text/csv');
  $('c-csv').onclick = () => { const c = CR.c; csv('course-grade.csv', [cHead(), ...cRows(), [], [t(c.rest[0] ? 'c_now' : 'c_end'), G.dec(G.mul(c.now, HUN), 2) + '%', letter(c.now)]]); };
  $('g-csv').onclick = () => { const g = GP.g.all, L = [[t('sem_n', { n: '' }).trim(), ...gHead()]]; S.g.terms.forEach((T, i) => gRows(i).forEach((r) => L.push([String(i + 1), ...r]))); L.push([]); if (S.g.pc.trim() && S.g.pg.trim()) L.push([t('prev_c'), cut(S.g.pc)], [t('prev_g'), cut(S.g.pg)]); L.push([t('g_all'), two(g.gpa)]); if (S.g.wt) L.push([t('g_w'), two(g.wgpa)]); csv('gpa.csv', L); };

  /* ---- everything on the page from S ---- */
  function drawAll() {
    IN.forEach((i) => { $('f-' + i).value = S.f[i]; }); $('c-own').value = S.c.own; $('g-wt').checked = S.g.wt; ['pc', 'pg', 'pw'].forEach((i) => { $('g-' + i).value = S.g[i]; }); if (S.g.pc || S.g.pg) $('g-prev').open = true; $('x-rnd').checked = S.rnd; [0, 1].forEach((i) => { $('x-b' + (i + 1)).value = S.bon[i]; flag($('x-b' + (i + 1)), !num(S.bon[i])); }); ['f', 'c', 'g'].forEach((k) => { $(k + '-ex').hidden = !S.ex[k]; });
    parts(); terms(); scaleTable(); paper(); all();
  }
  /* a touch on a box marks what is in it, so that the new number replaces it (not where several marks stand); Enter goes to the next box */
  $('app').addEventListener('focusin', (e) => { const i = e.target; if (i.matches && i.matches('input.gr-in') && !/\S\s/.test(i.value)) i.select(); });
  $('app').addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing || !e.target.matches('input[type="text"]')) return; const box = e.target.closest('section'), a = $$('input[type="text"]', e.target.closest('#c-rows, #g-terms') || box).filter((x) => x.offsetParent && !x.closest('details:not([open])')), n = a[a.indexOf(e.target) + 1]; if (n) n.focus(); else e.target.blur(); });
  drawAll(); EDU.onLang(() => { if (S.ex.c) S.c.rows = EX.parts(); if (S.ex.g) S.g.terms = EX.terms(); drawAll(); });
  window.__appTest = { get S() { return JSON.parse(JSON.stringify(S)); }, load: (v) => { S = build(obj(v)); drawAll(); keep(); }, G, FIN, CR, GP };
})();
