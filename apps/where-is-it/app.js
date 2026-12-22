/* Where Did I Keep It? (apps/where-is-it): things, their places, and who has borrowed them.
   Everything stays on this device (EDU.store('where-is-it')). */
(function () {
  'use strict';
  const store = EDU.store('where-is-it'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), DAY = /^\d{4}-\d\d-\d\d$/;
  EDU.init({ slug: 'where-is-it', title: 'app_title', waKey: 'shell_wa_tool' });
  const str = (s, n) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clean = (x) => ({ id: x.id || uid(), name: str(x.name, 60), place: str(x.place, 80), note: str(x.note, 120), who: str(x.who, 60), since: DAY.test(x.since) ? x.since : '' });
  let L = (store.get('list', []) || []).filter((x) => x && x.name && x.place).map(clean), edit = null, before = null, gone = '', out = false;
  const save = () => store.set('list', L);
  const today = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  const nice = (s) => { const [y, m, d] = s.split('-').map(Number); try { return new Intl.DateTimeFormat(EDU.lang + '-IN', { numberingSystem: 'latn', calendar: 'gregory', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d)); } catch (e) { return s; } };
  /* same letters whatever the case; the words of a search may come in any order */
  const low = (s) => s.normalize('NFKC').toLowerCase(), byName = (a, b) => a.localeCompare(b, EDU.lang, { numeric: true, sensitivity: 'base' });
  function hits(q) {
    const w = low(q).split(/\s+/).filter(Boolean);
    return L.filter((x) => { const s = low([x.name, x.place, x.note, x.who].join(' ')); return (!out || x.who) && w.every((k) => s.includes(k)); });
  }
  function fail(box, msg, field) { box.textContent = msg; box.hidden = false; field.focus(); }

  /* ---------- add and edit ---------- */
  function heads() { $('form-h').textContent = t(edit ? 'edit_item' : 'add_item'); $('btn-cancel').hidden = !edit; }
  function clearForm() { edit = null; $('f-name').value = $('f-place').value = $('f-note').value = ''; $('err').hidden = true; heads(); }
  $('btn-cancel').onclick = clearForm;
  $('form').onsubmit = (e) => {
    e.preventDefault();
    const old = L.find((x) => x.id === edit), x = clean(Object.assign({}, old || {}, { name: $('f-name').value, place: $('f-place').value, note: $('f-note').value }));
    if (!x.name) return fail($('err'), t('err_name'), $('f-name'));
    if (!x.place) return fail($('err'), t('err_place'), $('f-place'));
    if (old) L[L.indexOf(old)] = x; else L.push(x);
    before = null; $('q').value = ''; out = false; clearForm(); save(); draw();
    if (!old) { $('f-place').value = x.place; $('f-name').focus(); }
  };

  /* ---------- given to someone ---------- */
  function give(x) {
    const who = el('input', { id: 'g-who', maxlength: 60, autocomplete: 'off', placeholder: t('who_ph') }), date = el('input', { id: 'g-date', type: 'date', value: today() }), err = el('p', { class: 'callout', role: 'alert' });
    const f = el('form', { class: 'stack', id: 'g-form' }, el('p', { class: 'no-i18n', text: x.name }), el('label', { class: 'field' }, el('span', { text: t('who') }), who), el('label', { class: 'field' }, el('span', { text: t('date') }), date), err, el('button', { class: 'btn btn-primary', text: t('save') }));
    err.hidden = true; f.noValidate = true;
    const close = EDU.modal(f, { title: t('give') }); who.focus();
    f.onsubmit = (e) => {
      e.preventDefault();
      if (!str(who.value, 60)) return fail(err, t('err_name'), who);
      if (!DAY.test(date.value)) return fail(err, t('err_date'), date);
      x.who = str(who.value, 60); x.since = date.value; before = null; close(); save(); draw();
    };
  }
  $('list').onclick = (e) => {
    const b = e.target.closest('[data-id]'), x = b && L.find((i) => i.id === b.dataset.id); if (!x) return;
    const act = b.dataset.act;
    if (act === 'del') { before = L; gone = x.name; L = L.filter((i) => i !== x); if (edit === x.id) clearForm(); save(); return draw(); }
    if (act === 'give') return give(x);
    if (act === 'back') { x.who = x.since = ''; before = null; save(); return draw(); }
    edit = x.id; heads(); $('err').hidden = true; $('f-name').value = x.name; $('f-place').value = x.place; $('f-note').value = x.note;
    $('form').scrollIntoView({ block: 'center' }); $('f-name').focus({ preventScroll: true });
  };
  $('btn-undo').onclick = () => { if (before) { L = before; before = null; save(); draw(); } };
  $('q').oninput = () => draw();
  $('tab-all').onclick = () => { out = false; draw(); };
  $('tab-out').onclick = () => { out = true; draw(); };
  $('btn-print').onclick = () => window.print();

  /* ---------- CSV out and in ---------- */
  $('btn-csv').onclick = () => EDU.download('where-is-it.csv', EDU.csv.stringify([['item', 'place', 'note', 'who', 'date'].map((k) => t(k))].concat(L.map((x) => [x.name, x.place, x.note, x.who, x.since]))), 'text/csv');
  /* first row = headings; a thing already on the list (same name and place) is not added again */
  function add(text) {
    let rows = []; try { rows = EDU.csv.parse(text).slice(1); } catch (e) { rows = []; }
    const key = (x) => low(x.name + '\n' + x.place), have = new Set(L.map(key));
    const good = rows.filter(Array.isArray).slice(0, 5000).map((r) => clean({ name: r[0], place: r[1], note: r[2], who: r[3], since: r[4] })).filter((x) => x.name && x.place);
    if (!good.length) return EDU.toast(t('bad_file'), 5000);
    const fresh = good.filter((x) => !have.has(key(x)) && have.add(key(x)));
    fresh.forEach((x) => { if (!x.who) x.since = ''; else if (!x.since) x.since = today(); });
    L = L.concat(fresh); before = null; save(); draw(); EDU.toast(t('added_n', { n: fresh.length }));
  }
  $('file').onchange = async () => { const f = $('file').files[0], text = f && f.size < 3e6 ? await f.text() : ''; $('file').value = ''; if (f) add(text.replace(/^\uFEFF/, '')); };

  /* ---------- page ---------- */
  function draw() {
    const R = hits($('q').value), groups = new Map();
    $('tab-all').textContent = t('n_items', { n: L.length }); $('tab-out').textContent = t('lent_n', { n: L.filter((x) => x.who).length });
    for (const [id, on] of [['tab-all', !out], ['tab-out', out]]) { $(id).setAttribute('aria-pressed', String(on)); $(id).classList.toggle('btn-primary', on); }
    $('find').hidden = $('btn-csv').disabled = $('btn-print').disabled = !L.length;
    $('empty').textContent = !L.length ? t('empty') : R.length ? '' : t('none'); $('empty').hidden = !!R.length;
    R.forEach((x) => { const k = low(x.place); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); });
    const btn = (x, act, key) => { const b = el('button', { class: 'btn', type: 'button', 'data-act': act, 'data-id': x.id, text: t(key) }); b.setAttribute('aria-label', t(key) + ': ' + x.name); return b; };
    const line = (x) => el('li', {}, el('div', {}, el('p', {}, el('b', { class: 'no-i18n', text: x.name })), x.note ? el('p', { class: 'muted no-i18n', text: x.note }) : '',
      x.who ? el('p', { class: 'out', text: t('since', { name: x.who, date: nice(x.since || today()) }) }) : ''),
      el('div', { class: 'acts' }, btn(x, x.who ? 'back' : 'give', x.who ? 'came_back' : 'give'), btn(x, 'edit', 'edit'), btn(x, 'del', 'delete')));
    $('list').replaceChildren(...[...groups.values()].sort((a, b) => byName(a[0].place, b[0].place)).map((g) => el('section', { class: 'card' },
      el('h2', { class: 'no-i18n', text: '📍 ' + g[0].place }), el('ul', {}, ...g.sort((a, b) => byName(a.name, b.name)).map(line)))));
    $('places').replaceChildren(...[...new Map(L.map((x) => [low(x.place), x.place])).values()].sort(byName).map((p) => el('option', { value: p })));
    $('undo').hidden = !before; if (before) $('undo-t').textContent = t('deleted', { name: gone });
  }
  EDU.onLang(() => { heads(); draw(); });
  heads(); draw();
  window.__appTest = { list: () => JSON.parse(JSON.stringify(L)) };
})();
