/* To-Do List (apps/todo-list): tasks with a day, a person and a repeat (dates in engine.js).
   Everything stays on this device (EDU.store('todo-list')). */
(function () {
  'use strict';
  const E = window.TodoEngine, store = EDU.store('todo-list'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'todo-list', title: 'app_title', waKey: 'shell_wa_tool' });
  const REPEAT = { '': 'c_n', d: 'every_day', w: 'c_w', m: 'c_m', y: 'c_y' }, uid = () => 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const now = () => { const d = new Date(); return E.str(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }, plus = (n) => E.str(E.num(now()) + n);
  const str = (s, n) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  function clean(x) {
    const d = E.valid(x.d) ? x.d : '', r = d && REPEAT[x.r] ? x.r : '';
    return { id: x.id || uid(), x: str(x.x, 200), w: str(x.w, 40), d, r, a: r ? (E.valid(x.a) ? x.a : d) : '', s: !!x.s, done: E.valid(x.done) ? x.done : '', p: x.p || '', pd: E.valid(x.pd) ? x.pd : '' };
  }
  let L = (store.get('list', []) || []).filter((x) => x && str(x.x, 200)).map(clean), who = store.get('who', ''), before = null, said = '', day = now();
  const save = () => { const done = L.filter((x) => x.done); if (done.length > 200) { const old = new Set(done.sort((a, b) => a.done.localeCompare(b.done)).slice(0, done.length - 200)); L = L.filter((x) => !old.has(x)); } store.set('list', L); };
  const same = (a, b) => a.toLowerCase() === b.toLowerCase(), people = () => { const o = []; L.forEach((x) => { if (x.w && !o.some((n) => same(n, x.w))) o.push(x.w); }); return o.sort((a, b) => a.localeCompare(b)); };
  const mine = (x) => !who || same(x.w, who);
  /* every change goes through here, so that it can be undone */
  function change(f, text) { before = JSON.stringify(L); f(); said = text || ''; if (!said) before = null; save(); show(); }

  function dayName(d) {
    const n = E.num(d) - E.num(now()); if (n === 0) return t('today'); if (n === 1) return t('tomorrow'); if (n === -1) return t('yesterday');
    const o = { weekday: 'short', day: 'numeric', month: 'short', numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC' }; if (d.slice(0, 4) !== now().slice(0, 4)) o.year = 'numeric';
    return new Intl.DateTimeFormat(EDU.lang + '-IN', o).format(new Date(E.num(d) * 864e5));
  }

  /* ---------- the form: at the top for new tasks, in a window for changing one ---------- */
  function form(task, id, onSave, onDelete) {
    const what = el('textarea', { id: id + '-what', rows: task ? 2 : 1, maxlength: task ? 200 : 8000, enterkeyhint: 'done' }), person = el('input', { id: id + '-who', type: 'text', maxlength: 40, autocomplete: 'off', list: 'names' }), date = el('input', { id: id + '-date', type: 'date', min: '2000-01-01', max: '2099-12-31' });
    const rep = el('select', { id: id + '-rep' }, ...Object.keys(REPEAT).map((k) => el('option', { value: k, text: t(REPEAT[k]) }))), star = el('input', { id: id + '-star', type: 'checkbox' }), err = el('p', { class: 'err', id: id + '-err', role: 'alert' });
    const quick = el('div', { class: 'days', role: 'group', 'aria-label': t('when_l') });
    const DAYS = [['today', () => now()], ['tomorrow', () => plus(1)], ['some_day', () => '']];
    const field = (label, input, cls) => el('label', { class: 'field ' + (cls || '') }, el('span', { text: label }), input);
    what.value = task ? task.x : ''; person.value = task ? task.w : who; date.value = task ? task.d : now(); rep.value = task ? task.r : ''; star.checked = !!(task && task.s); err.hidden = true;
    const paint = () => { quick.replaceChildren(...DAYS.map(([k, f]) => { const b = el('button', { type: 'button', class: 'btn', 'data-k': k, 'aria-pressed': String(date.value === f()), text: t(k) }); b.onclick = () => { date.value = f(); if (!date.value) rep.value = ''; paint(); quick.querySelector('[data-k="' + k + '"]').focus(); }; return b; })); };
    date.onchange = paint; rep.onchange = () => { if (rep.value && !E.valid(date.value)) { date.value = now(); paint(); } };
    what.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } };
    what.oninput = () => { err.hidden = true; if (!task) what.rows = Math.min(8, Math.max(1, what.value.split('\n').length)); };
    const save_ = el('button', { type: 'submit', class: 'btn btn-primary', text: t(task ? 'save' : 'add') }), del = onDelete && el('button', { type: 'button', class: 'btn', text: t('delete') }); if (del) del.onclick = onDelete;
    const rest = el('div', { class: 'tform' }, field(t('on_date'), date), field(t('repeats'), rep), field(t('who_l'), person), el('label', { class: 'star', for: id + '-star' }, star, el('span', { text: '⭐ ' + t('star_l') })));
    const more = task ? el('div', { class: 'wide' }, rest) : el('details', { class: 'wide', id: 'more' }, el('summary', { text: t('more_l') }), rest);
    const f = el('form', { id: id + '-form', class: 'tform' }, field(t('what_l'), what, 'wide'), task ? null : el('p', { class: 'muted hint', text: t('many_l') }), el('div', { class: 'field wide' }, el('span', { text: t('when_l') }), quick), more, err, el('div', { class: 'row wide' }, save_, del));
    f.noValidate = true; paint();
    f.onsubmit = (e) => {
      e.preventDefault(); const all = task ? [str(what.value, 200)].filter(Boolean) : E.lines(what.value);
      if (!all.length) { err.textContent = t('err_what'); err.hidden = false; what.focus(); return; }
      onSave(all, { w: str(person.value, 40), d: E.valid(date.value) ? date.value : '', r: rep.value, s: star.checked });
      if (!task) { what.value = ''; what.rows = 1; star.checked = false; rep.value = ''; person.value = who; date.value = now(); paint(); what.focus(); }
    };
    return f;
  }
  function edit(x) {
    let shut; const f = form(x, 'e', ([text], o) => { change(() => { const i = L.findIndex((y) => y.id === x.id); if (i >= 0) L[i] = clean(Object.assign({}, L[i], o, { x: text, a: o.d === x.d && o.r === x.r ? x.a : o.d })); }); shut(); }, () => { shut(); drop([x], t('removed', { name: x.x })); });
    shut = EDU.modal(f, { title: t('edit_h') });
  }
  const drop = (list, text) => change(() => { const ids = new Set(list.map((x) => x.id)); L = L.filter((x) => !ids.has(x.id)); }, text);

  /* ---------- ticking: a repeating task leaves a ticked copy and moves on to its next day ---------- */
  function tick(x) {
    if (x.done) return change(() => {
      const home = x.p && L.find((y) => y.id === x.p);
      if (home && x.pd && home.r) { home.d = x.pd; L = L.filter((y) => y !== x); } else { x.done = ''; x.p = x.pd = ''; }
    });
    if (!x.r) return change(() => { x.done = now(); }, '✓ ' + x.x);
    const d = E.next(x, now());
    change(() => { L.push(clean({ x: x.x, w: x.w, d: x.d, s: x.s, done: now(), p: x.id, pd: x.d })); x.d = d; }, '✓ ' + x.x + ' · ' + t('next_time', { d: dayName(d) }));
  }

  /* ---------- the list ---------- */
  function row(x, g) {
    const box = el('input', { type: 'checkbox', id: 'c-' + x.id }); box.checked = !!x.done; box.onchange = () => { tick(x); };
    const bits = [g !== 'today' && g !== 'some' && dayName(x.done || x.d), x.r && '🔁 ' + t(REPEAT[x.r])].filter(Boolean).join(' · ');
    const b = el('button', { type: 'button', class: 'btn pen', text: '✎', 'aria-label': t('edit') + ': ' + x.x }); b.onclick = () => edit(x);
    return el('li', { class: x.done ? 'got' : '', 'data-id': x.id }, box, el('label', { for: 'c-' + x.id }, el('span', { class: 'no-i18n', text: (x.s ? '⭐ ' : '') + x.x }), bits || x.w ? el('small', {}, bits, x.w && !who ? el('span', { class: 'chip no-i18n', text: x.w }) : null) : null), b);
  }
  const SECTIONS = [['late', 'late_h'], ['today', 'today'], ['next', 'next_h'], ['some', 'some_day'], ['done', 'done_h']];
  const groups = () => { const o = { late: [], today: [], next: [], some: [], done: [] }; E.sort(L.filter(mine)).forEach((x) => o[E.group(x, now())].push(x)); o.done.sort((a, b) => b.done.localeCompare(a.done)); return o; };
  function show() {
    const names = people(); if (who && !names.some((n) => same(n, who))) { who = ''; store.set('who', ''); }
    const G = groups(), open = $('done') ? $('done').open : false, focus = document.activeElement && document.activeElement.id;
    $('names').replaceChildren(...names.map((n) => el('option', { value: n })));
    $('who').hidden = !names.length; $('who').replaceChildren(...[''].concat(names).map((n) => { const b = el('button', { type: 'button', class: 'btn' + (n ? ' no-i18n' : ''), 'aria-pressed': String(same(n, who)), text: (n || t('everyone')) + ' ' + L.filter((x) => !x.done && (!n || same(x.w, n))).length }); b.onclick = () => { who = n; store.set('who', n); if ($('n-who')) $('n-who').value = n; show(); }; return b; }));
    $('list').replaceChildren(...SECTIONS.filter(([g]) => G[g].length).map(([g, k]) => {
      const ul = el('ul', { class: 'tasks' }, ...G[g].map((x) => row(x, g)));
      if (g === 'done') { const c = el('button', { type: 'button', class: 'btn', id: 'btn-clear', text: t('clear_done') }); c.onclick = () => drop(G.done, t('clear_done') + ' ✓'); const d = el('details', { id: 'done' }, el('summary', { text: t(k) + ' (' + G.done.length + ')' }), ul, c); d.open = open; return d; }
      const m = g === 'late' ? el('button', { type: 'button', class: 'btn', id: 'btn-move', text: t('move_late') }) : null; if (m) m.onclick = () => change(() => { const ids = new Set(G.late.map((x) => x.id)); L.forEach((x) => { if (ids.has(x.id)) x.d = now(); }); }, t('move_late') + ' ✓');
      return el('section', { class: 'sec ' + g }, el('div', { class: 'row spread' }, el('h3', { text: t(k) + ' (' + G[g].length + ')' }), m), ul);
    }));
    const left = G.late.length + G.today.length + G.next.length + G.some.length;
    $('empty').hidden = L.length > 0; $('btn-ex').hidden = L.length > 0; $('clear-today').hidden = !(L.length && !G.late.length && !G.today.length && G.done.some((x) => x.done === now())); $('send').hidden = !left;
    $('undo').hidden = !before; $('undo-t').textContent = said; $('sheet').replaceChildren(el('h2', { text: t('app_title') + (who ? ': ' + who : '') }), ...paper());
    if (focus && $(focus) && document.activeElement.id !== focus) $(focus).focus({ preventScroll: true });
  }
  const line = (x, g) => x.x + [who ? '' : x.w, g === 'today' || g === 'some' ? '' : dayName(x.d)].filter(Boolean).map((s) => ' · ' + s).join('');
  const paper = () => { const G = groups(); return SECTIONS.filter(([g]) => g !== 'done' && G[g].length).map(([g, k]) => el('div', {}, el('h3', { text: t(k) }), ...G[g].map((x) => el('p', { text: '☐ ' + (x.s ? '⭐ ' : '') + line(x, g) })))); };
  const text = () => { const G = groups(); return ['*' + t('app_title') + (who ? ': ' + who : '') + '*'].concat(SECTIONS.filter(([g]) => g !== 'done' && G[g].length).map(([g, k]) => '\n*' + t(k) + '*\n' + G[g].map((x) => '☐ ' + (x.s ? '⭐ ' : '') + line(x, g)).join('\n'))).join('\n'); };

  $('btn-undo').onclick = () => { if (before) { L = JSON.parse(before).map(clean); before = null; save(); show(); } };
  $('btn-send').onclick = () => {
    const s = text(), pre = el('pre', { id: 'msg', class: 'no-i18n', text: s }), copy = el('button', { class: 'btn', type: 'button', id: 'btn-copy', text: t('copy') }); copy.onclick = () => EDU.copy(s);
    EDU.modal(el('div', {}, pre, el('div', { class: 'row' }, el('a', { class: 'btn btn-primary', id: 'btn-wa', href: EDU.waLink(s), target: '_blank', rel: 'noopener', text: t('shell_wa') }), copy)), { title: t('send') });
  };
  $('btn-print').onclick = () => window.print();
  $('btn-ex').onclick = () => change(() => { L.push(...[{ x: t('ex1'), d: now(), s: true }, { x: t('ex2'), d: now(), r: 'w', w: 'Imran' }, { x: t('ex3'), d: plus(1), w: 'Asha' }, { x: t('ex4') }].map(clean)); }, t('example') + ' ✓');

  function add(all, o) { change(() => { all.forEach((x) => L.push(clean(Object.assign({ x }, o)))); if (who && !same(o.w, who)) { who = ''; store.set('who', ''); } }); }
  const draw = () => { $('new').replaceChildren(form(null, 'n', add)); show(); };
  EDU.onLang(() => { before = null; draw(); }); draw();
  /* a page left open overnight: "today" moves on */
  const fresh = () => { if (now() !== day) { day = now(); if (!$('n-what').value) draw(); else show(); } }; document.addEventListener('visibilitychange', fresh); setInterval(fresh, 60000);
  window.__appTest = { list: () => L, text };
})();
