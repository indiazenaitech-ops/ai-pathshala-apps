/* Tournament Fixture Maker (apps/tournament-fixtures): knockout and league fixtures, results and points table. Kept on this device only. */
(function () {
  'use strict';
  const F = window.FIXTURE, store = EDU.store('tournament-fixtures'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'tournament-fixtures', title: 'app_title', waKey: 'shell_wa_tool' });
  const FIELDS = { name: '', teams: '', fmt: 'ko', fin: '0', date: '', time: '', per: '4', gap: '60', win: '2', draw: '1' };
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), o = obj(store.get('s', null)), S = { f: {}, mix: o.mix !== false, view: o.view === 't' ? 't' : 'm', cup: null };
  Object.keys(FIELDS).forEach((k) => { const v = obj(o.f)[k]; S.f[k] = typeof v === 'string' ? v.slice(0, 5000) : FIELDS[k]; });
  const c0 = obj(o.cup);
  if (Array.isArray(c0.teams) && c0.teams.length > 1 && c0.teams.length < 65 && c0.teams.every((x) => typeof x === 'string') && Array.isArray(c0.order) && c0.order.length === c0.teams.length && new Set(c0.order).size === c0.order.length && c0.order.every((i) => Number.isInteger(i) && i >= 0 && i < c0.teams.length)) S.cup = Object.assign({}, FIELDS, c0, { res: obj(c0.res) });
  let setup = !S.cup, P = null, rowsOf = [];
  const keep = () => store.set('s', S), int = (v, lo, hi, d) => { const n = parseInt(v, 10); return n >= lo && n <= hi ? n : d; }, iso = (x) => '\u2068' + x + '\u2069', team = (i) => iso(S.cup.teams[i]);

  /* everything that follows from the setup and the results written so far */
  function plan() {
    const c = S.cup, out = { lg: [], ko: [], champion: null, table: null };
    if (c.fmt === 'ko') { const k = F.knockout(c.order.length, (s) => c.order[s], c.res); out.ko = k.rounds; out.champion = k.champion; } else {
      out.lg = F.league(c.order, c.fmt === 'lg2'); out.table = F.table(c.order, out.lg, c.res, int(c.win, 0, 9, 2), int(c.draw, 0, 9, 1));
      const n = Math.min(int(c.fin, 0, 4, 0), c.order.length), done = !out.table.left;
      if (n > 1) { const k = F.knockout(n, (s) => (done ? out.table.rows[s].t : null), c.res); out.ko = k.rounds; out.champion = k.champion; } else if (done) out.champion = out.table.rows[0].t;
    }
    out.no = {}; let k = 0; out.lg.forEach((r) => r.ms.forEach((m) => { out.no[m.id] = ++k; })); out.ko.forEach((r) => r.forEach((m) => { if (!m.bye) out.no[m.id] = ++k; }));
    return out;
  }
  const roundName = (i, n) => (i === n - 1 ? t('r_final') : i === n - 2 ? t('r_semi') : i === n - 3 ? t('r_quarter') : t('r_n', { n: i + 1 }));
  const side = (m, s) => { const i = s ? m.y : m.x, z = s ? m.q : m.p; return i !== null ? team(i) : z.from ? t('won_of', { n: P.no[z.from] }) : t('place', { n: z.seed + 1 }); };
  function when(id) {
    const c = S.cup, tm = /^(\d\d):(\d\d)/.exec(c.time), z = F.slot(P.no[id] - 1, tm ? tm[1] * 60 + Number(tm[2]) : null, int(c.per, 1, 50, 4), int(c.gap, 5, 600, 60)), d = Date.parse(c.date + 'T00:00:00Z'), fmt = (ms, x) => iso(new Intl.DateTimeFormat(EDU.lang + '-IN', Object.assign({ timeZone: 'UTC', numberingSystem: 'latn', calendar: 'gregory' }, x)).format(ms));
    if (Number.isNaN(d)) return '';
    const at = d + z.day * 864e5 + (z.min || 0) * 6e4; return fmt(at, { weekday: 'short', day: 'numeric', month: 'short' }) + (z.min === null ? '' : ' · ' + fmt(at, { hour: 'numeric', minute: '2-digit' }));
  }

  /* the match cards are drawn once; writing a score only refreshes their words, so the keyboard stays open */
  function card(get, ko) {
    const m0 = get(), id = m0.id, d = when(id), who = el('select', {}), ask = el('label', { class: 'field ask' }, el('span', { text: t('level') }), who), lines = [0, 1].map((s) => {
      const nm = el('span', { class: 'nm no-i18n' }), inp = el('input', { type: 'text', inputmode: 'numeric', maxlength: '4', autocomplete: 'off' });
      inp.oninput = () => { const m = get(); if (m.x === null || m.y === null) return; let r = S.cup.res[id]; if (!r || r.x !== m.x || r.y !== m.y) r = S.cup.res[id] = { x: m.x, y: m.y, a: '', b: '' }; r[s ? 'b' : 'a'] = inp.value.trim(); delete r.w; keep(); refresh(); };
      return { nm, inp, row: el('div', { class: 'side' }, nm, inp) };
    });
    who.onchange = () => { const r = S.cup.res[id]; if (r) { if (who.value === '') delete r.w; else r.w = Number(who.value); keep(); refresh(); } };
    rowsOf.push(() => {
      const m = get(), known = m.x !== null && m.y !== null, r = S.cup.res[id], mine = known && r && r.x === m.x && r.y === m.y ? r : null, out = F.outcome(m, S.cup.res, ko);
      lines.forEach((l, s) => { const v = mine ? mine[s ? 'b' : 'a'] : '', name = side(m, s); l.nm.textContent = name; l.nm.classList.toggle('muted', (s ? m.y : m.x) === null); l.row.classList.toggle('won', !!out && out.side === s); l.inp.disabled = !known; if (l.inp.value.trim() !== v) l.inp.value = v; l.inp.setAttribute('aria-label', t('match', { n: P.no[id] }) + ': ' + name); });
      const level = ko && mine && /^\d+$/.test(mine.a) && /^\d+$/.test(mine.b) && Number(mine.a) === Number(mine.b); ask.hidden = !level;
      if (level) { who.replaceChildren(el('option', { value: '', text: '—' }), ...[0, 1].map((s) => el('option', { value: String(s), text: side(m, s) }))); who.value = mine.w === 0 || mine.w === 1 ? String(mine.w) : ''; }
    });
    return el('div', { class: 'match' }, el('p', { class: 'muted when', text: t('match', { n: P.no[id] }) + (d ? ' · ' + d : '') }), lines[0].row, lines[1].row, ask);
  }
  function build() {
    P = plan(); rowsOf = []; const out = [];
    P.lg.forEach((r, i) => out.push(el('section', {}, el('h3', { text: t('r_n', { n: i + 1 }) }), ...r.ms.map((m) => card(() => m, false)), r.rest === null ? '' : el('p', { class: 'muted', text: t('rest', { n: team(r.rest) }) }))));
    P.ko.forEach((r, i) => out.push(el('section', {}, el('h3', { text: roundName(i, P.ko.length) }), ...r.map((m, k) => (m.bye ? el('p', { class: 'muted', text: t('bye', { n: team(m.bye.t) }) }) : card(() => P.ko[i][k], true))))));
    $('matches').replaceChildren(...out); $('cup-h').textContent = S.cup.name || t('app_title'); $('cup-h').classList.toggle('no-i18n', !!S.cup.name); refresh();
  }
  function refresh() {
    P = plan(); rowsOf.forEach((f) => f()); $('champ').hidden = P.champion === null; if (P.champion !== null) $('champ').textContent = '🏆 ' + t('champ', { n: team(P.champion) });
    if (P.table) $('tbody').replaceChildren(...P.table.rows.map((r, i) => el('tr', {}, el('td', { text: String(i + 1) }), el('th', { scope: 'row', class: 'no-i18n', text: S.cup.teams[r.t] }), ...[r.pts, r.p, r.w, r.d, r.l, iso((r.f > r.g ? '+' : r.f < r.g ? '−' : '') + Math.abs(r.f - r.g))].map((v) => el('td', { text: String(v) })))));
    $('wa').href = EDU.waLink(text(20));
  }
  /* the message: matches still to play (all of them when copied), then the table */
  function text(max) {
    const L = [S.cup.name || t('app_title')], ms = [...P.lg.flatMap((r) => r.ms.map((m) => [m, false])), ...P.ko.flatMap((r) => r.filter((m) => !m.bye).map((m) => [m, true]))];
    const pair = (m) => (m.p ? [side(m, 0), side(m, 1)] : [team(m.x), team(m.y)]); if (P.champion !== null) L.push('🏆 ' + t('champ', { n: team(P.champion) }));
    ms.map(([m, ko]) => [m, F.outcome(m, S.cup.res, ko)]).filter((x) => !max || !x[1]).slice(0, max || ms.length).forEach(([m, r]) => { const [a, b] = pair(m), d = when(m.id); L.push(P.no[m.id] + '. ' + a + ' – ' + b + (r ? ' · ' + iso(r.a + '–' + r.b) : d ? ' · ' + d : '')); });
    if (P.table && P.table.rows.some((r) => r.p)) { L.push('', t('tab_t')); P.table.rows.forEach((r, i) => L.push((i + 1) + '. ' + team(r.t) + ' · ' + r.pts)); }
    return L.join('\n');
  }

  function draw() {
    $('setup').hidden = !setup; $('cup').hidden = setup; if (setup) { $('w-fin').hidden = $('w-win').hidden = $('w-draw').hidden = S.f.fmt === 'ko'; $('back').hidden = !S.cup; return; }
    const lg = S.cup.fmt !== 'ko'; $('views').hidden = !lg; const v = lg ? S.view : 'm'; $('matches').classList.toggle('off', v !== 'm'); $('table').classList.toggle('off', v !== 't'); $('table').hidden = !lg; document.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  }
  function make() {
    const list = S.f.teams.split('\n').map((x) => x.trim().slice(0, 40)).filter(Boolean), low = list.map((x) => x.toLowerCase()), twin = list.find((x, i) => low.indexOf(low[i]) !== i), max = S.f.fmt === 'ko' ? 64 : 16, err = list.length < 2 || list.length > max ? t('bad_n') : twin ? t('bad_same', { n: iso(twin) }) : '';
    $('bad').hidden = !err; $('bad').textContent = err; if (err) { $('f-teams').focus(); return; }
    const go = () => { const order = list.map((_, i) => i); S.cup = Object.assign({}, S.f, { name: S.f.name.trim(), teams: list, order: S.mix ? F.shuffle(order, Math.random) : order, res: {} }); S.view = 'm'; setup = false; keep(); build(); draw(); $('cup-h').focus({ preventScroll: true }); scrollTo(0, 0); };
    if (!S.cup || !Object.values(S.cup.res).some((r) => r && (r.a || r.b))) { go(); return; }
    let shut; const yes = el('button', { class: 'btn btn-primary', id: 'sure', type: 'button', text: t('yes') }), no = el('button', { class: 'btn', type: 'button', text: t('cancel') }); yes.onclick = () => { shut(); go(); }; no.onclick = () => shut(); shut = EDU.modal(el('div', {}, el('p', { text: t('again') }), el('div', { class: 'acts' }, yes, no)), { title: t('make') });
  }
  Object.keys(FIELDS).forEach((k) => { const f = $('f-' + k); f[f.tagName === 'SELECT' ? 'onchange' : 'oninput'] = () => { S.f[k] = f.value; keep(); draw(); }; });
  $('f-mix').checked = S.mix; $('f-mix').onchange = () => { S.mix = $('f-mix').checked; keep(); }; $('make').onclick = make; $('edit').onclick = () => { setup = true; draw(); scrollTo(0, 0); }; $('back').onclick = () => { setup = false; draw(); };
  document.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { S.view = b.dataset.v; keep(); draw(); }; }); $('copy').onclick = () => EDU.copy(text(0)); $('print').onclick = () => window.print();
  function words() {
    const fill = (id, list) => $(id).replaceChildren(...list.map(([v, s]) => el('option', { value: v, text: s }))); fill('f-fmt', [['ko', t('f_ko')], ['lg', t('f_lg')], ['lg2', t('f_lg2')]]); fill('f-fin', [['0', t('fin_0')], ['2', t('fin_2')], ['4', t('fin_4')]]);
    Object.keys(FIELDS).forEach((k) => { $('f-' + k).value = S.f[k]; }); if (S.cup) build(); draw();
  }
  EDU.onLang(words); words(); window.__appTest = { s: () => S, text };
})();
