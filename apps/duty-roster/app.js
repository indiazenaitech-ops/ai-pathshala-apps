/* Duty Roster Maker (apps/duty-roster): people, duties and dates in; a fair roster out. The sharing is in engine.js.
   Everything stays on this device (EDU.store('duty-roster')). */
(function () {
  'use strict';
  const E = window.RosterEngine, store = EDU.store('duty-roster'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), DAY = /^\d{4}-\d\d-\d\d$/;
  EDU.init({ slug: 'duty-roster', title: 'app_title', waKey: 'shell_wa_tool' });
  const MAXP = 40, MAXS = 6, MAXD = 56, SETS = { three: ['s0', 's2', 's3'], two: ['s_day', 's3'], home: ['h1', 'h2', 'h3', 'h4'] }, LEN = [7, 14, 28];
  const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), copyOf = (x) => JSON.parse(JSON.stringify(x));
  const num = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; }, str = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
  const now = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
  /* Chrome has no Punjabi or Odia names of days and months: ours are used when the browser answers in English or with 'M12' */
  const OWN = {
    pa: ['ਐਤਵਾਰ ਸੋਮਵਾਰ ਮੰਗਲਵਾਰ ਬੁੱਧਵਾਰ ਵੀਰਵਾਰ ਸ਼ੁੱਕਰਵਾਰ ਸ਼ਨਿੱਚਰਵਾਰ', 'ਐਤ ਸੋਮ ਮੰਗਲ ਬੁੱਧ ਵੀਰ ਸ਼ੁੱਕਰ ਸ਼ਨੀ', 'ਜਨਵਰੀ ਫ਼ਰਵਰੀ ਮਾਰਚ ਅਪ੍ਰੈਲ ਮਈ ਜੂਨ ਜੁਲਾਈ ਅਗਸਤ ਸਤੰਬਰ ਅਕਤੂਬਰ ਨਵੰਬਰ ਦਸੰਬਰ'],
    or: ['ରବିବାର ସୋମବାର ମଙ୍ଗଳବାର ବୁଧବାର ଗୁରୁବାର ଶୁକ୍ରବାର ଶନିବାର', 'ରବି ସୋମ ମଙ୍ଗଳ ବୁଧ ଗୁରୁ ଶୁକ୍ର ଶନି', 'ଜାନୁଆରୀ ଫେବୃଆରୀ ମାର୍ଚ୍ଚ ଅପ୍ରେଲ ମଇ ଜୁନ ଜୁଲାଇ ଅଗଷ୍ଟ ସେପ୍ଟେମ୍ବର ଅକ୍ଟୋବର ନଭେମ୍ବର ଡିସେମ୍ବର']
  };
  const ownNames = () => OWN[EDU.lang] && /[A-Za-z]/.test(new Intl.DateTimeFormat(EDU.lang + '-IN', { weekday: 'long', month: 'long' }).format(0)) ? OWN[EDU.lang].map((x) => x.split(' ')) : null;
  function ownFmt(N, n, o) { const d = new Date(n * 864e5), rest = [o.day && d.getUTCDate(), o.month && N[2][d.getUTCMonth()], o.year && d.getUTCFullYear()].filter(Boolean).join(' '); return [o.weekday && N[o.weekday === 'long' ? 0 : 1][d.getUTCDay()], rest].filter(Boolean).join(', '); }
  const fmt = (n, o) => { const N = ownNames(); return N ? ownFmt(N, n, o) : intl(n, o); };
  const intl = (n, o) => new Intl.DateTimeFormat(EDU.lang + '-IN', Object.assign({ numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC' }, o)).format(new Date(n * 864e5));
  const wd = (w, o = 'long') => fmt(3 + w, { weekday: o }); /* day 3 = Sunday 4 January 1970 */

  /* ---------- what is saved ---------- */
  function clean(x) {
    const o = x && typeof x === 'object' ? x : {}, P = (Array.isArray(o.people) ? o.people : []).filter((p) => p && typeof p.name === 'string' && p.name.trim() && typeof p.id === 'string').slice(0, MAXP).map((p) => ({ id: p.id, name: p.name.slice(0, 40), off: Number.isInteger(p.off) && p.off >= -2 && p.off < 7 ? p.off : -2 }));
    /* a duty has a name of its own, or k = a name from our lists, which follows the language */
    const S = (Array.isArray(o.duties) ? o.duties : []).filter((s) => s && (typeof s.name === 'string' || Object.values(SETS).flat().includes(s.k))).slice(0, MAXS).map((s) => ({ k: s.name ? '' : s.k || '', name: (s.name || '').slice(0, 30), need: s.need >= 1 && s.need <= 20 ? Math.round(s.need) : 1 }));
    const r = o.roster; let R = null;
    if (r && DAY.test(r.start) && r.n > 0 && r.n <= MAXD && r.grid && P.every((p) => Array.isArray(r.grid[p.id]) && r.grid[p.id].length === r.n && r.grid[p.id].every((c) => typeof c === 'string' && /^([WL]|[0-5]{0,6})$/.test(c)))) { R = { start: r.start, n: r.n, dow: (num(r.start) + 4) % 7, off: {}, grid: {} }; P.forEach((p) => { R.grid[p.id] = r.grid[p.id]; R.off[p.id] = r.off && Number.isInteger(r.off[p.id]) ? r.off[p.id] : -1; }); }
    return { people: P, duties: S.length ? S : SETS.three.map((k) => ({ k, name: '', need: 1 })), rest: o.rest !== false, multi: o.multi === true, week: o.week !== false, len: LEN.includes(o.len) ? o.len : 14, seed: o.seed > 0 ? o.seed : 1, roster: R };
  }
  let D = clean(store.get('data', null)), before = null, said = '', who = '', fillNo = false;
  const save = () => store.set('data', D), ids = () => D.people.map((p) => p.id), rules = () => ({ need: D.duties.map((s) => s.need), rest: D.rest && !D.multi, multi: D.multi, week: D.week });
  const dn = (s) => (s.name.trim() || (s.k ? t(s.k) : '')), day0 = () => num(D.roster.start);
  const keep = (msg) => { before = copyOf(D); said = msg; }, drop = () => { before = null; };
  /* one or two letters that stand for a duty in the table */
  function codes() {
    const seg = (s) => (window.Intl && Intl.Segmenter ? [...new Intl.Segmenter(EDU.lang, { granularity: 'grapheme' }).segment(s)].map((x) => x.segment) : [...s]), a = D.duties.map((s) => seg(dn(s).replace(/\s/g, ''))), out = a.map((g) => (g[0] || '?').toUpperCase());
    return new Set(out).size === out.length ? out : out.map((c, i) => String(i + 1));
  }

  /* ---------- set-up ---------- */
  function setup() {
    $('people').replaceChildren(...D.people.map((p) => {
      const n = el('input', { value: p.name, maxlength: 40, autocomplete: 'off', class: 'no-i18n', 'aria-label': t('name'), 'data-p': p.id }), s = el('select', { 'aria-label': t('off_l') + ': ' + p.name, 'data-off': p.id }, el('option', { value: -2, text: t('off_auto') }), el('option', { value: -1, text: t('off_no') }), ...[0, 1, 2, 3, 4, 5, 6].map((w) => el('option', { value: w, text: wd(w) }))), x = el('button', { type: 'button', class: 'btn x', text: '✕', 'aria-label': t('delete') + ': ' + p.name, 'data-del': p.id });
      n.value = p.name; s.value = p.off; return el('li', {}, n, s, x);
    }));
    $('p-head').hidden = !D.people.length; $('btn-ex').hidden = D.people.length > 0;
    $('duties').replaceChildren(...D.duties.map((d, i) => {
      const n = el('input', { maxlength: 30, autocomplete: 'off', 'aria-label': t('d_name'), 'data-d': i, class: 'no-i18n' }), k = el('input', { type: 'number', min: 1, max: 20, inputmode: 'numeric', 'aria-label': t('d_need') + ': ' + dn(d), 'data-need': i }), x = el('button', { type: 'button', class: 'btn x', text: '✕', 'aria-label': t('delete') + ': ' + dn(d), 'data-rm': i });
      n.value = dn(d); k.value = d.need; x.disabled = D.duties.length < 2; return el('li', {}, n, k, x);
    }));
    $('btn-duty').disabled = D.duties.length >= MAXS; words();
    $('f-len').replaceChildren(...LEN.map((n) => el('option', { value: n, text: t('days_n', { n }) }))); $('f-len').value = D.len;
    $('f-turn').replaceChildren(el('option', { value: 'week', text: t('turn_w') }), el('option', { value: 'day', text: t('turn_d') })); $('f-turn').value = D.week ? 'week' : 'day';
  }
  function words() {
    const S = D.duties; $('rest-box').hidden = S.length < 2 || D.multi; $('rest-t').textContent = S.length > 1 ? t('rest', { a: dn(S[0]), b: dn(S[S.length - 1]) }) : ''; $('f-rest').checked = D.rest; $('f-multi').checked = D.multi;
  }
  const err = (id, k) => { $(id).textContent = k ? t(k) : ''; $(id).hidden = !k; };
  function addNames(text) {
    const a = text.split(/[,;\n،]+/).map((s) => s.replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean); if (!a.length) { err('p-err', 'err_name'); return $('f-names').focus(); }
    a.slice(0, MAXP - D.people.length).forEach((name) => { const p = { id: uid(), name, off: -2 }; D.people.push(p); if (D.roster) { D.roster.grid[p.id] = Array(D.roster.n).fill(''); D.roster.off[p.id] = -1; } });
    err('p-err'); drop(); $('f-names').value = ''; save(); setup(); draw();
  }
  $('p-form').onsubmit = (e) => { e.preventDefault(); addNames($('f-names').value); };
  $('btn-ex').onclick = () => addNames('Asha, Imran, John, Meena, Ravi');
  $('people').onchange = (e) => { const a = e.target, p = D.people.find((x) => x.id === (a.dataset.p || a.dataset.off)); if (!p) return; if (a.dataset.p) { p.name = a.value.replace(/\s+/g, ' ').trim() || p.name; a.value = p.name; } else p.off = +a.value; drop(); save(); draw(); };
  $('people').onclick = (e) => { const b = e.target.closest('[data-del]'); if (!b) return; const p = D.people.find((x) => x.id === b.dataset.del); keep(t('deleted', { name: p.name })); D.people = D.people.filter((x) => x !== p); if (D.roster) { delete D.roster.grid[p.id]; if (!D.people.length) D.roster = null; } save(); setup(); draw(); $('f-names').focus({ preventScroll: true }); };
  $('duties').onchange = (e) => {
    const a = e.target, d = D.duties[a.dataset.d || a.dataset.need]; if (!d) return;
    if (a.dataset.d) { const v = a.value.replace(/\s+/g, ' ').trim(); if (v && v !== dn(d)) { d.name = v; d.k = ''; } a.value = dn(d); } else { d.need = Math.min(20, Math.max(1, Math.round(+a.value) || 1)); a.value = d.need; }
    drop(); save(); words(); draw();
  };
  $('duties').onclick = (e) => {
    const b = e.target.closest('[data-rm]'); if (!b) return; const i = +b.dataset.rm; keep(t('deleted', { name: dn(D.duties[i]) || t('d_name') })); D.duties.splice(i, 1);
    if (D.roster) ids().forEach((id) => { D.roster.grid[id] = D.roster.grid[id].map((c) => (E.isDuty(c) ? [...c].filter((s) => +s !== i).map((s) => (+s > i ? +s - 1 : +s)).join('') : c)); }); save(); setup(); draw();
  };
  $('btn-duty').onclick = () => { D.duties.push({ k: '', name: '', need: 1 }); drop(); save(); setup(); draw(); $('duties').lastChild.firstChild.focus(); };
  $('sets').onclick = (e) => { const b = e.target.closest('[data-set]'); if (!b) return; keep(b.textContent); D.duties = SETS[b.dataset.set].map((k) => ({ k, name: '', need: 1 })); D.multi = b.dataset.set === 'home'; D.week = !D.multi; D.rest = true; D.roster = null; save(); setup(); draw(); };
  $('f-rest').onchange = () => { D.rest = $('f-rest').checked; save(); draw(); }; $('f-multi').onchange = () => { D.multi = $('f-multi').checked; if (!D.multi && D.roster) { keep(t('one_only')); ids().forEach((id) => { D.roster.grid[id] = D.roster.grid[id].map((c) => (E.isDuty(c) ? c[0] : c)); }); } save(); words(); draw(); };
  $('f-turn').onchange = () => { D.week = $('f-turn').value === 'week'; save(); }; $('f-len').onchange = () => { D.len = +$('f-len').value; save(); };
  $('btn-make').onclick = () => {
    const from = $('f-from').value; err('m-err'); if (!D.people.length) { err('m-err', 'err_people'); return $('f-names').focus(); } if (D.duties.some((s) => !dn(s))) return err('m-err', 'err_duty'); if (!DAY.test(from)) return err('m-err', 'err_date');
    const start = num(from), leave = {}, old = D.roster; if (old) ids().forEach((id) => { leave[id] = old.grid[id].map((c, d) => (c === 'L' ? num(old.start) + d - start : -1)).filter((d) => d >= 0 && d < D.len); });
    if (old) keep(t('made')); else drop(); D.seed = D.seed % 9999 + 1; D.roster = Object.assign(E.make(D.people, rules(), D.len, (start + 4) % 7, leave, D.seed), { start: from }); fillNo = false; save(); draw(); $('result').scrollIntoView({ block: 'start' }); $('r-h').focus({ preventScroll: true });
  };

  /* ---------- the roster ---------- */
  const names = (d, s) => D.people.filter((p) => E.has(D.roster.grid[p.id][d], s)).map((p) => p.name), SHORT = { day: 'numeric', month: 'short' }, LONG = { weekday: 'long', day: 'numeric', month: 'long' };
  const range = () => { if (ownNames()) return fmt(day0(), SHORT) + ' – ' + fmt(day0() + D.roster.n - 1, { day: 'numeric', month: 'short', year: 'numeric' }); const f = new Intl.DateTimeFormat(EDU.lang + '-IN', { numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }), a = new Date(day0() * 864e5), b = new Date((day0() + D.roster.n - 1) * 864e5); return f.formatRange ? f.formatRange(a, b) : f.format(a) + ' – ' + f.format(b); };
  const NARROW = ['ta', 'ml', 'te', 'kn', 'bn']; /* the short day names are too wide for a phone here */
  function table(from, to, C, live) {
    const R = D.roster, td = now(), days = Array.from({ length: to - from }, (_, i) => from + i);
    return el('table', { class: 'ros' }, el('thead', {}, el('tr', {}, el('th', { class: 'n', scope: 'col', text: t('name') }), ...days.map((d) => el('th', { scope: 'col', class: (R.dow + d) % 7 === 0 ? 'sun' : '' }, el('small', { text: wd((R.dow + d) % 7, live && NARROW.includes(EDU.lang) ? 'narrow' : 'short') }), el('span', { class: live && day0() + d === td ? 'now' : '', text: fmt(day0() + d, { day: 'numeric' }) }))))),
      el('tbody', {}, ...D.people.map((p) => el('tr', {}, el('th', { class: 'n no-i18n', scope: 'row', text: p.name }), ...days.map((d) => {
        const c = R.grid[p.id][d], du = E.isDuty(c), txt = du ? [...c].map((s) => C[s]).join(' ') : c === 'W' ? '–' : c === 'L' ? '✕' : '', cls = 'c ' + (du ? 'k' + (c.length > 1 ? 'm' : c) : c === 'L' ? 'lv' : 'fr');
        if (!live) return el('td', { class: cls, text: txt }); const b = el('button', { type: 'button', class: cls, 'data-p': p.id, 'data-day': d, text: txt }); b.setAttribute('aria-label', p.name + ', ' + fmt(day0() + d, LONG) + ': ' + state(c)); return el('td', {}, b);
      })))));
  }
  const state = (c) => (E.isDuty(c) ? [...c].map((s) => dn(D.duties[s])).join(', ') : t(c === 'W' ? 'lg_off' : c === 'L' ? 'lg_leave' : 'lg_free'));
  const weeks = (C, live) => { const a = []; for (let d = 0; d < D.roster.n; d += 7) a.push(table(d, Math.min(D.roster.n, d + 7), C, live)); return a; };
  function totals() {
    const R = D.roster, S = D.duties; return el('table', { class: 'tot' }, el('thead', {}, el('tr', {}, el('th', { class: 'n', scope: 'col', text: t('name') }), el('th', { scope: 'col', text: t('total') }), ...S.map((s) => el('th', { scope: 'col', class: 'no-i18n', text: dn(s) })), el('th', { scope: 'col', text: wd(0, 'short') }))),
      el('tbody', {}, ...D.people.map((p) => { const c = E.count(R, p.id, S.length); return el('tr', {}, el('th', { class: 'n no-i18n', scope: 'row', text: p.name }), el('td', {}, el('b', { text: c.all })), ...c.by.map((n) => el('td', { text: n })), el('td', { text: c.sun })); })));
  }
  const legend = (C) => [...D.duties.map((s, i) => el('span', {}, el('b', { class: 'c k' + i, text: C[i] }), el('span', { class: 'no-i18n', text: dn(s) }))), el('span', {}, el('b', { class: 'c fr', text: '–' }), t('lg_off')), el('span', {}, el('b', { class: 'c lv', text: '✕' }), t('lg_leave'))];
  function draw(focus) {
    const R = D.roster; $('result').hidden = !R; $('undo').hidden = !before; $('undo-t').textContent = said; if (!R) return;
    const C = codes(), g = E.gaps(R, ids(), rules().need), cl = E.clashes(R, ids(), rules()), short = g.reduce((a, x) => a + x.n, 0), td = now() - day0();
    $('r-range').textContent = range(); $('legend').replaceChildren(...legend(C)); $('weeks').replaceChildren(...weeks(C, true)); $('totals').replaceChildren(totals());
    $('gap').hidden = !short; $('gap-t').textContent = t('gap_n', { n: short }); $('gap-l').replaceChildren(...g.slice(0, 6).map((x) => el('li', { text: fmt(day0() + x.d, LONG) + ': ' + dn(D.duties[x.s]) + (x.n > 1 ? ' × ' + x.n : '') })), ...(g.length > 6 ? [el('li', { text: '…' })] : [])); $('gap-no').hidden = !fillNo;
    $('clash').hidden = !cl.length; $('clash').replaceChildren(...cl.slice(0, 5).map((x) => el('p', { text: '⚠ ' + t('clash', { name: D.people.find((p) => p.id === x.id).name, date: fmt(day0() + x.d, LONG), a: dn(D.duties[0]), b: dn(D.duties[D.duties.length - 1]) }) })));
    $('today').hidden = td < 0 || td >= R.n; if (!$('today').hidden) $('today').replaceChildren(el('h3', { text: t('on_now') }), ...D.duties.map((s, i) => el('p', {}, el('b', { text: dn(s) + ': ' }), el('span', { class: 'no-i18n', text: names(td, i).join(', ') || '…' }))));
    if (!ids().includes(who)) who = ''; $('f-who').replaceChildren(el('option', { value: '', text: t('all_p') }), ...D.people.map((p) => el('option', { value: p.id, class: 'no-i18n', text: p.name }))); $('f-who').value = who;
    if (focus) { const b = $('weeks').querySelector(focus); if (b) b.focus({ preventScroll: true }); }
  }
  $('weeks').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; const id = b.dataset.p, d = +b.dataset.day, p = D.people.find((x) => x.id === id), sel = `[data-p="${id}"][data-day="${d}"]`; let shut;
    const put = (c) => { drop(); fillNo = false; D.roster.grid[id][d] = c; save(); draw(); }, cur = () => D.roster.grid[id][d], end = () => shut();
    const box = el('div', { class: 'pick' }), show = () => {
      const b1 = (txt, on, fn) => { const x = el('button', { type: 'button', class: 'btn' + (on ? ' btn-primary' : ''), text: txt }); x.setAttribute('aria-pressed', String(on)); x.onclick = fn; return x; };
      box.replaceChildren(...D.duties.map((s, i) => b1(dn(s), E.has(cur(), i), () => { const c = cur(); if (D.multi) { const a = E.isDuty(c) ? [...c] : []; put((a.includes(String(i)) ? a.filter((q) => +q !== i) : [...a, String(i)]).sort().join('')); show(); } else { put(String(i)); end(); } })), b1(t('lg_free'), cur() === '', () => { put(''); end(); }), b1(t('lg_off'), cur() === 'W', () => { put('W'); end(); }), b1(t('lg_leave'), cur() === 'L', () => { put('L'); end(); }));
    }; show(); shut = EDU.modal(box, { title: p.name + ' · ' + fmt(day0() + d, Object.assign({ weekday: 'short' }, SHORT)), onClose: () => draw(sel) });
  };
  $('btn-fill').onclick = () => { const n = E.gaps(D.roster, ids(), rules().need).reduce((a, x) => a + x.n, 0); keep(t('fill')); E.fill(D.roster, D.people, rules(), D.seed); const m = E.gaps(D.roster, ids(), rules().need).reduce((a, x) => a + x.n, 0); if (m === n) drop(); fillNo = m > 0; save(); draw(); };
  $('btn-more').onclick = () => { keep(t('more7')); const R = D.roster; if (R.n + 7 > MAXD) { ids().forEach((id) => { R.grid[id].splice(0, 7); }); R.n -= 7; R.start = str(num(R.start) + 7); } E.extend(R, D.people, rules(), 7, ++D.seed); fillNo = false; save(); draw(); $('weeks').lastChild.scrollIntoView({ block: 'center' }); };
  $('btn-undo').onclick = () => { if (!before) return; D = before; before = null; fillNo = false; save(); setup(); draw(); };
  $('f-who').onchange = () => { who = $('f-who').value; };
  function message() {
    const R = D.roster, p = D.people.find((x) => x.id === who), L = ['*' + (p ? p.name + ': ' : '') + t('roster') + '* ' + range()], ds = Object.assign({ weekday: 'short' }, SHORT);
    for (let d = 0; d < R.n; d++) L.push(p ? fmt(day0() + d, ds) + ': ' + state(R.grid[p.id][d]) : (d % 7 ? '' : '\n') + '*' + fmt(day0() + d, ds) + '*\n' + D.duties.map((s, i) => dn(s) + ': ' + (names(d, i).join(', ') || '…')).join('\n')); return L.join('\n');
  }
  $('btn-copy').onclick = () => EDU.copy(message());
  $('btn-csv').onclick = () => EDU.download('duty-roster-' + D.roster.start + '.csv', EDU.csv.stringify([[t('name'), ...Array.from({ length: D.roster.n }, (_, d) => str(day0() + d))], ...D.people.map((p) => [p.name, ...D.roster.grid[p.id].map(state)])]), 'text/csv');
  function sheet() { if (!D.roster) return $('sheet').replaceChildren(); const C = codes(), S = []; for (let d = 0; d < D.roster.n; d += 14) S.push(table(d, Math.min(D.roster.n, d + 14), C, false)); $('sheet').replaceChildren(el('h2', { text: t('roster') + ' · ' + range() }), el('p', { class: 'lg' }, ...legend(C)), ...S); }
  $('btn-print').onclick = () => { sheet(); window.print(); }; addEventListener('beforeprint', sheet);

  $('f-from').value = str(now()); EDU.onLang(() => { drop(); setup(); draw(); }); setup(); draw();
  window.__appTest = { state: () => copyOf(D), message };
})();
