/* Private Period Calendar (apps/period-calendar). Everything stays on this device (EDU.store('period-calendar')). */
(function () {
  'use strict';
  const C = window.CYCLE, store = EDU.store('period-calendar'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'period-calendar', title: 'app_title', waKey: 'shell_wa_tool' });
  const str = (s) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').slice(0, 200);
  function clean(x) {
    x = x && typeof x === 'object' ? x : {}; const top = C.now(), days = [...new Set((Array.isArray(x.days) ? x.days : []).map(C.num).filter((n) => n !== null && n > 0 && n <= top))].sort((a, b) => a - b).slice(-6000), notes = {}, R = C.runs(days);
    Object.entries(x.notes && typeof x.notes === 'object' ? x.notes : {}).forEach(([k, v]) => { const n = C.num(k); if (str(v).trim() && R.some((r) => n >= r.s && n <= r.e)) notes[k] = str(v); });
    const o = C.num(x.open); return { days, notes, open: days.includes(o) ? o : 0 };
  }
  const pack = () => ({ days: P.days.map(C.iso), notes: P.notes, open: P.open ? C.iso(P.open) : '' }), save = () => store.set('data', pack());
  let P = clean(store.get('data', null)), before = null, gone = '', ym = null;
  const fmt = (n, o) => { try { return new Intl.DateTimeFormat(EDU.lang + '-IN', Object.assign({ numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC' }, o)).format(new Date(n * 864e5)); } catch (e) { return C.iso(n); } };
  const LONG = { day: 'numeric', month: 'long', year: 'numeric' }, SHORT = { day: 'numeric', month: 'long' }, nd = (n) => (n === 1 ? t('day_1') : t('day_n', { n })), runOf = (d) => C.runs(P.days).find((r) => d >= r.s && d <= r.e);
  const setDays = (a) => { P.days = [...new Set(a)].sort((x, y) => x - y); if (!P.days.includes(P.open)) P.open = 0; }, range = (a, b) => { const L = []; for (let d = a; d <= b; d++) L.push(d); return L; };
  const usual = () => { const L = C.runs(P.days).filter((r) => r.e !== P.open).map((r) => r.len); return L.length ? Math.min(10, Math.max(1, Math.round(C.mean(L)))) : 5; };

  /* a period that has begun and has no last day yet grows by itself, up to day 10; then the page asks */
  function grow() { if (!P.open) return; const r = runOf(P.open), top = C.now(); if (!r) { P.open = 0; return; } if (top - r.s < 10 && P.open < top) { setDays(P.days.concat(range(P.open + 1, top))); P.open = top; save(); } }
  $('form').onsubmit = (e) => {
    e.preventDefault(); const top = C.now(), d = C.num($('date').value); if (d === null || d > top) return $('date').focus();
    if (P.open) { const r = runOf(P.open); if (d < r.s || d > r.s + 45) return $('date').focus(); setDays(P.days.filter((x) => x < r.s || x > r.e).concat(range(r.s, d))); P.open = 0; }
    else { const last = top - d < 10 ? top : d + usual() - 1; before = null; setDays(P.days.concat(range(d, last))); P.open = last; }
    before = null; ym = null; save(); draw(); $('state').focus({ preventScroll: true });
  };

  /* ---------- calendar ---------- */
  function month() {
    const top = C.now(), now = new Date(top * 864e5); if (!ym) ym = { y: now.getUTCFullYear(), m: now.getUTCMonth() };
    const a = Date.UTC(ym.y, ym.m, 1) / 864e5, b = Date.UTC(ym.y, ym.m + 1, 1) / 864e5, F = C.forecast(C.runs(P.days), top), on = new Set(P.days); $('month').textContent = fmt(a, { month: 'long', year: 'numeric' }); $('next').disabled = a > top + 60;
    $('grid').replaceChildren(...range(3, 9).map((d) => el('span', { class: 'wd', text: fmt(d, { weekday: EDU.lang === 'ml' ? 'narrow' : 'short' }) })), ...range(a, b - 1).map((d) => {
      const per = on.has(d), exp = !per && F && !F.late && d >= Math.max(F.a, top) && d <= F.b, c = el('button', { type: 'button', class: 'day' + (per ? ' per' : '') + (exp ? ' exp' : '') + (d === top ? ' now' : ''), 'data-d': C.iso(d), 'aria-pressed': String(per), text: String(d - a + 1) });
      c.setAttribute('aria-label', fmt(d, LONG) + (per ? ': ' + t('per') : exp ? ': ' + t('exp') : '')); if (d === a) c.style.gridColumnStart = (((a + 4) % 7) + 7) % 7 + 1; c.disabled = d > top;
      c.onclick = () => { setDays(per ? P.days.filter((x) => x !== d) : P.days.concat(d)); before = null; save(); draw(); const n = $('grid').querySelector('[data-d="' + C.iso(d) + '"]'); if (n) n.focus({ preventScroll: true }); }; return c;
    }));
  }
  const turn = (k) => { const d = new Date(Date.UTC(ym.y, ym.m + k, 1)); ym = { y: d.getUTCFullYear(), m: d.getUTCMonth() }; month(); }; $('prev').onclick = () => turn(-1); $('next').onclick = () => turn(1);

  /* ---------- what comes next, numbers, list ---------- */
  const noteOf = (r) => { const k = Object.keys(P.notes).find((i) => C.num(i) >= r.s && C.num(i) <= r.e); return k ? P.notes[k] : ''; };
  function setNote(r, v) { Object.keys(P.notes).forEach((i) => { if (C.num(i) >= r.s && C.num(i) <= r.e) delete P.notes[i]; }); if (v.trim()) P.notes[C.iso(r.s)] = str(v); save(); }
  function draw() {
    grow(); const top = C.now(), R = C.runs(P.days), F = C.forecast(R, top), r = P.open ? runOf(P.open) : null, S = C.signs(R, top);
    $('state').textContent = r ? t('on_day', { n: top - r.s < 10 ? top - r.s + 1 : r.len }) : ''; $('state').hidden = !r; $('ask').hidden = !(r && top - r.s >= 7);
    $('date-l').textContent = t(r ? 'l_last' : 'l_first'); $('btn').textContent = t(r ? 'b_end' : 'b_start'); $('date').max = C.iso(r ? Math.min(top, r.s + 45) : top); $('date').min = r ? C.iso(r.s) : ''; $('date').value = C.iso(r ? r.e : top);
    $('begin').hidden = !!F; $('nx').hidden = !F; if (F) { $('nx-r').textContent = F.late ? t('late_n', { n: F.late }) : t('next_r', { a: fmt(F.a, SHORT), b: fmt(F.b, SHORT) }); const k = F.a - top; $('nx-n').textContent = F.late || k < 0 ? '' : k === 0 ? t('today') : k === 1 ? t('tomorrow') : t('in_n', { n: k }); $('nx-g').hidden = !F.guess; }
    $('signs').hidden = !S.length; $('signs').replaceChildren(...S.map((k) => el('p', { text: t(k) })), el('p', {}, el('b', { text: t('s_read') })));
    const c = C.cycles(R), L = R.filter((x) => x !== R[R.length - 1] || !P.open).map((x) => x.len), box = (k, v) => el('div', {}, el('span', { class: 'muted', text: t(k) }), el('b', { text: v })); $('nums').hidden = !c.length; $('nums').replaceChildren(...(c.length ? [box('avg_c', nd(Math.round(C.mean(c)))), box('rng', Math.min(...c) + ' – ' + nd(Math.max(...c))), L.length ? box('avg_d', nd(Math.round(C.mean(L)))) : ''].filter(Boolean) : []));
    $('hist').hidden = !R.length; $('list').replaceChildren(...R.slice().reverse().map((x) => {
      const n = el('input', { type: 'text', maxlength: 200, value: noteOf(x), placeholder: t('note_l'), autocomplete: 'off', 'data-n': C.iso(x.s) }), d = el('button', { class: 'btn', type: 'button', text: t('delete'), 'data-x': C.iso(x.s) }), name = fmt(x.s, LONG); n.setAttribute('aria-label', t('note_l') + ' · ' + name); d.setAttribute('aria-label', t('delete') + ': ' + name); n.oninput = () => setNote(x, n.value);
      d.onclick = () => { before = JSON.stringify(pack()); gone = name; setNote(x, ''); setDays(P.days.filter((i) => i < x.s || i > x.e)); save(); draw(); }; return el('li', {}, el('div', { class: 'row spread' }, el('div', {}, el('b', { text: name }), el('p', { class: 'muted', text: [nd(x.len), x.cyc && t('cyc', { d: nd(x.cyc) })].filter(Boolean).join(' · ') })), d), n);
    }));
    $('undo').hidden = !before; $('undo-t').textContent = before ? t('removed', { name: gone }) : ''; month();
  }
  $('btn-undo').onclick = () => { if (!before) return; P = clean(JSON.parse(before)); before = null; save(); draw(); };
  const text = () => [t('hist_h')].concat(C.runs(P.days).reverse().map((x) => [fmt(x.s, LONG), nd(x.len), x.cyc && t('cyc', { d: nd(x.cyc) }), noteOf(x)].filter(Boolean).join(' · '))).join('\n'); $('btn-copy').onclick = () => EDU.copy(text());

  /* ---------- backup, restore, delete ---------- */
  function ask(title, q, go) { const yes = el('button', { class: 'btn btn-primary', type: 'button', id: 'yes', text: t('yes') }), no = el('button', { class: 'btn', type: 'button', text: t('cancel') }), close = EDU.modal(el('div', { class: 'stack' }, el('p', { text: q }), el('div', { class: 'row' }, yes, no)), { title }); yes.onclick = () => { close(); go(); }; no.onclick = () => close(); }
  $('btn-backup').onclick = () => EDU.download('calendar-backup.json', JSON.stringify({ app: 'period-calendar', v: 1, data: pack() }), 'application/json');
  $('file').onchange = async () => { const f = $('file').files[0]; let x = null; try { x = f && f.size < 2e6 ? JSON.parse((await f.text()).replace(/^\uFEFF/, '')) : null; } catch (e) { x = null; } $('file').value = ''; if (!f) return; if (!x || x.app !== 'period-calendar' || !x.data) return EDU.toast(t('restore_bad'), 5000); const use = () => { P = clean(x.data); before = null; ym = null; save(); draw(); }; if (P.days.length) ask(t('restore'), t('confirm_restore'), use); else use(); };
  $('btn-wipe').onclick = () => ask(t('wipe'), t('wipe_q'), () => { P = clean(null); before = null; ym = null; save(); draw(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.activeElement.matches('input')) draw(); });
  EDU.onLang(draw); draw(); window.__appTest = { p: () => P, text };
})();
