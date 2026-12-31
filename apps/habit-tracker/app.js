/* Habit Tracker (apps/habit-tracker): habits with one tick a day. Streak maths is in engine.js.
   Everything stays on this device (EDU.store('habit-tracker')); the backup is a file the person saves. */
(function () {
  'use strict';
  const E = window.HabitEngine, store = EDU.store('habit-tracker'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'habit-tracker', title: 'app_title', waKey: 'shell_wa_tool', paper: true });
  const ICONS = ['💧', '🚶', '📖', '😴', '💪', '✏️', '🍎', '📵', '🧘', '💊', '🦷', '🧹', '🙏', '🎵', '💰', '🌱', '🥗', '🚭', '☀️', '⭐'], IDEAS = [['i1', '💧', 7], ['i2', '🚶', 5], ['i3', '📖', 7], ['i4', '😴', 7], ['i5', '💪', 3], ['i6', '✏️', 6], ['i7', '🍎', 7], ['i8', '📵', 7]], DAY = /^\d{4}-\d\d-\d\d$/;
  /* takes any saved or loaded data and keeps only what is a proper habit */
  const clean = (a) => (Array.isArray(a) ? a : []).filter((h) => h && typeof h === 'object' && typeof h.name === 'string' && h.name.trim()).slice(0, 100).map((h, i) => {
    const log = {}; Object.keys(h.log && typeof h.log === 'object' ? h.log : {}).forEach((k) => { if (DAY.test(k) && E.str(E.num(k)) === k) log[k] = 1; });
    return { id: 'h' + Date.now().toString(36) + i, name: h.name.trim().slice(0, 60), icon: ICONS.includes(h.icon) ? h.icon : '⭐', goal: h.goal >= 1 && h.goal <= 7 ? Math.round(h.goal) : 7, log };
  });
  let H = clean(store.get('habits', [])), icon = ICONS[0], edit = null, before = null, gone = '';
  const now = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
  let today = now(), week = E.monday(today);
  const save = () => store.set('habits', H);
  const fmt = (n, o) => new Intl.DateTimeFormat(EDU.lang + '-IN', Object.assign({ numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC' }, o)).format(new Date(n * 864e5));

  /* ---------- the week ---------- */
  function draw(focus) {
    const cur = E.monday(today), done = H.filter((h) => h.log[E.str(today)]).length, all = H.length > 0 && done === H.length;
    const dm = { day: 'numeric', month: 'short' }, yr = E.str(week + 6).slice(0, 4);
    $('week').textContent = fmt(week, dm) + ' – ' + fmt(week + 6, dm) + (yr === E.str(today).slice(0, 4) ? '' : ' (' + yr + ')');
    $('btn-next').disabled = week >= cur; $('back-row').hidden = week === cur; $('empty').hidden = H.length > 0; $('today').hidden = !H.length; $('more').hidden = false; $('btn-print').disabled = $('btn-backup').disabled = !H.length;
    $('today').textContent = all ? '✓ ' + t('all_done') : t('today_n', { n: done, m: H.length }); $('today').className = all ? 'all' : '';
    $('list').replaceChildren(...H.map((h) => {
      const s = E.stats(h.log, h.goal, today), ed = el('button', { class: 'btn', type: 'button', 'data-edit': h.id, text: t('edit') }); ed.setAttribute('aria-label', t('edit') + ': ' + h.name);
      const days = Array.from({ length: 7 }, (_, i) => {
        const n = week + i, on = !!h.log[E.str(n)], b = el('button', { type: 'button', class: 'd' + (n === today ? ' now' : ''), 'data-h': h.id, 'data-n': n }, el('small', { text: fmt(n, { weekday: EDU.lang === 'ur' ? 'short' : 'narrow' }) }), el('span', { text: on ? '✓' : fmt(n, { day: 'numeric' }) }));
        b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', h.name + ', ' + fmt(n, { weekday: 'long', day: 'numeric', month: 'long' }) + ': ' + t(on ? 's_done' : 's_not')); b.disabled = n > today; return b;
      });
      return el('article', { class: 'card hb' }, el('header', {}, el('span', { class: 'em no-i18n', text: h.icon, 'aria-hidden': 'true' }), el('h3', { class: 'no-i18n', text: h.name }), ed), el('div', { class: 'days' }, ...days),
        el('p', { class: 'st' }, el('b', { text: t(h.goal === 7 ? 'row_d' : 'row_w', { n: s.streak }) + (s.streak > 2 ? ' 🔥' : '') }), el('span', { text: t('best_n', { n: s.best }) }), el('span', { text: t('week_n', { n: E.inWeek(h.log, week), m: h.goal }) }), el('span', { text: t('total_n', { n: s.total }) })));
    }));
    $('undo').hidden = !before; $('undo-t').textContent = gone;
    if (focus) { const b = $('list').querySelector(focus); if (b) b.focus({ preventScroll: true }); }
  }
  $('list').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.edit) return openEdit(b.dataset.edit);
    const h = H.find((x) => x.id === b.dataset.h), k = E.str(+b.dataset.n); if (h.log[k]) delete h.log[k]; else h.log[k] = 1;
    before = null; save(); draw(`[data-h="${h.id}"][data-n="${b.dataset.n}"]`);
  };
  $('btn-prev').onclick = () => { week -= 7; draw(); }; $('btn-next').onclick = () => { week += 7; draw(); }; $('btn-now').onclick = () => { week = E.monday(today); draw(); $('btn-prev').focus(); };
  /* the page may stay open over midnight */
  const fresh = () => { const n = now(); if (n !== today) { if (week === E.monday(today)) week = E.monday(n); today = n; draw(); } };
  document.addEventListener('visibilitychange', fresh); setInterval(fresh, 60000);

  /* ---------- add and change ---------- */
  function form() {
    const g = +$('f-goal').value || 7; $('f-goal').replaceChildren(...[7, 6, 5, 4, 3, 2, 1].map((n) => el('option', { value: n, text: n === 7 ? t('every_day') : t('times_w', { n }) }))); $('f-goal').value = g;
    $('form-h').textContent = t(edit ? 'edit_h' : 'add_h'); $('btn-save').textContent = t(edit ? 'save' : 'add'); $('btn-cancel').hidden = $('btn-del').hidden = !edit;
    const free = IDEAS.filter(([k]) => !H.some((h) => h.name === t(k))); $('ideas-box').hidden = !!edit || !free.length;
    $('ideas').replaceChildren(...free.map(([k, i, n]) => { const b = el('button', { type: 'button', class: 'btn', text: i + ' ' + t(k) }); b.onclick = () => put(t(k), i, n); return b; }));
    $('icons').replaceChildren(...ICONS.map((i) => { const b = el('button', { type: 'button', class: 'btn', text: i }); b.setAttribute('aria-pressed', String(i === icon)); b.onclick = () => { icon = i; [...$('icons').children].forEach((c) => c.setAttribute('aria-pressed', String(c === b))); }; return b; }));
  }
  const reset = () => { edit = null; icon = ICONS[0]; $('f-name').value = ''; $('f-goal').value = 7; $('err').hidden = true; form(); };
  function put(name, i, goal) {
    const h = H.find((x) => x.id === edit); if (h) Object.assign(h, { name, icon: i, goal }); else H.push({ id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, icon: i, goal, log: {} });
    before = null; save(); reset(); draw();
  }
  function openEdit(id) { const h = H.find((x) => x.id === id); edit = id; icon = h.icon; $('f-name').value = h.name; form(); $('f-goal').value = h.goal; $('err').hidden = true; $('form').scrollIntoView({ block: 'center' }); $('f-name').focus({ preventScroll: true }); }
  $('form').onsubmit = (e) => { e.preventDefault(); const name = $('f-name').value.replace(/\s+/g, ' ').trim(); if (!name) { $('err').textContent = t('err_name'); $('err').hidden = false; return $('f-name').focus(); } put(name, icon, +$('f-goal').value); };
  $('btn-cancel').onclick = reset;
  $('btn-del').onclick = () => { const h = H.find((x) => x.id === edit); before = H; gone = t('deleted', { name: h.name }); H = H.filter((x) => x !== h); save(); reset(); draw(); };
  $('btn-undo').onclick = () => { if (before) { H = before; before = null; save(); form(); draw(); } };

  /* ---------- month sheet and backup ---------- */
  function sheet() {
    const mid = week + 3, key = E.str(week === E.monday(today) ? today : mid).slice(0, 7), first = E.num(key + '-01'), [y, m] = key.split('-').map(Number), n = Date.UTC(y, m, 1) / 864e5 - first, days = Array.from({ length: n }, (_, i) => first + i), we = (d) => d - E.monday(d) > 5 ? 'we' : '';
    $('sheet').replaceChildren(el('h2', { text: t('app_title') + ' · ' + fmt(first, { month: 'long', year: 'numeric' }) }), el('table', {}, el('thead', {}, el('tr', {}, el('th', { class: 'n', text: t('h_name') }), ...days.map((d) => el('th', { class: we(d), text: fmt(d, { day: 'numeric' }) })))),
      el('tbody', {}, ...H.map((h) => el('tr', {}, el('th', { class: 'n no-i18n', text: h.icon + ' ' + h.name }), ...days.map((d) => el('td', { class: we(d), text: h.log[E.str(d)] ? '✓' : '' })))))));
  }
  $('btn-print').onclick = () => { sheet(); window.print(); }; addEventListener('beforeprint', sheet);
  $('btn-backup').onclick = () => EDU.download('habits-' + E.str(today) + '.json', JSON.stringify({ app: 'habit-tracker', habits: H.map(({ name, icon: i, goal, log }) => ({ name, icon: i, goal, log })) }), 'application/json');
  $('btn-restore').onclick = () => $('file').click();
  $('file').onchange = async () => {
    const f = $('file').files[0]; $('file').value = ''; if (!f) return; let a = [];
    try { const d = JSON.parse(await f.text()); if (d && d.app === 'habit-tracker') a = clean(d.habits); } catch (e) { /* told below */ }
    if (!a.length) return EDU.toast(t('bad_file'), 5000);
    /* the backup is added: a habit that is already here gets its ticks from both */
    before = JSON.parse(JSON.stringify(H)); a.forEach((x) => { const h = H.find((y) => y.name === x.name); if (h) Object.assign(h.log, x.log); else H.push(x); }); gone = t('restored', { n: a.length }); save(); reset(); draw();
  };
  EDU.onLang(() => { before = null; form(); draw(); });
  reset(); draw();
  window.__appTest = { state: () => JSON.parse(JSON.stringify({ H, today, week })) };
})();
