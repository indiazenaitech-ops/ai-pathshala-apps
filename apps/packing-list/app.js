/* Packing List (apps/packing-list): choose the kind of trip and the days, tick what is in the bag. The things are in data.js.
   Everything stays on this device (EDU.store('packing-list')). */
(function () {
  'use strict';
  const store = EDU.store('packing-list'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), CODES = EDU.LANGS.map((l) => l.code);
  EDU.init({ slug: 'packing-list', title: 'app_title', waKey: 'shell_wa_tool' });
  const KINDS = { train: '🚆', flight: '✈️', abroad: '🌍', cold: '⛄', rain: '🌧️', beach: '🏖️', wedding: '🎊', child: '🧸', hostel: '🏠', hospital: '🏥', exam: '📝' };
  /* cold, rain and a child only add things; a hospital stay or an exam alone does not need the whole travel list */
  const AWAY = ['train', 'flight', 'abroad', 'beach', 'wedding', 'hostel'];
  const names = (s) => { const p = s.split('|'), o = {}; CODES.forEach((c, i) => { o[c] = p[i]; }); return o; };
  const GROUPS = window.PACKING.map((g) => ({ icon: g.icon, name: names(g.name), items: g.items.map(([id, all, kinds, count]) => ({ id, name: names(all), kinds: kinds.split(' '), count })) }));

  const str = (s) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 60), low = (s) => str(s).toLowerCase();
  const day = (n) => Math.min(60, Math.max(1, Math.round(+n) || 1)), arr = (x) => Array.isArray(x) ? x : [];
  const old = store.get('trip', null) || {};
  const S = { kinds: arr(old.kinds).filter((k) => KINDS[k]), days: day(old.days || 3), got: arr(old.got).map(String), off: arr(old.off).map(String), own: arr(old.own).map(str).filter(Boolean).slice(0, 100) };
  let left = false, before = null, gone = '';
  const save = () => store.set('trip', S), has = (k) => S.kinds.includes(k), copyOf = () => JSON.parse(JSON.stringify(S));
  const remember = (text) => { before = copyOf(); gone = text; }, forget = () => { before = null; };

  const wanted = () => { const w = S.kinds.slice(); if (!(has('exam') || has('hospital')) || AWAY.some(has)) w.push('trip'); return w; };
  /* clothes are washed on a long stay: never more than for a week */
  const pieces = (c) => { const d = Math.min(S.days, 7); return !c ? 0 : c === 1 ? d : c === 2 ? Math.ceil(d / 2) : d + 1; };
  const all = () => { const w = wanted(); return GROUPS.map((g) => ({ icon: g.icon, name: g.name, items: g.items.filter((x) => x.kinds.some((k) => w.includes(k))) })); };
  const lists = () => all().map((g) => ({ icon: g.icon, title: g.name[EDU.lang], items: g.items.filter((x) => !S.off.includes(x.id)).map((x) => ({ id: x.id, name: x.name[EDU.lang], n: pieces(x.count) })) }))
    .concat({ icon: '✏️', title: t('own'), items: S.own.map((n) => ({ id: 'own:' + low(n), name: n, n: 0, own: true })) }).filter((g) => g.items.length);
  const removed = () => all().flatMap((g) => g.items).filter((x) => S.off.includes(x.id)).length;
  const label = (x) => x.name + (x.n > 1 ? ' × ' + x.n : '');

  function drop(x) {
    remember(t('removed', { name: x.name }));
    if (x.own) S.own = S.own.filter((n) => 'own:' + low(n) !== x.id); else S.off.push(x.id);
    S.got = S.got.filter((i) => i !== x.id); save(); show();
  }
  function row(x) {
    const id = 'c-' + x.id.replace(/[^\p{L}\p{N}]+/gu, '-'), box = el('input', { type: 'checkbox', id, 'data-id': x.id }), del = el('button', { class: 'btn no-print', type: 'button', text: '✕' });
    const lab = el('label', { for: id }, el('span', { class: x.own ? 'no-i18n' : '', text: x.name }), x.n > 1 ? el('bdi', { class: 'n', text: '× ' + x.n }) : null);
    box.checked = S.got.includes(x.id); del.setAttribute('aria-label', t('remove_l', { name: x.name }));
    box.onchange = () => { S.got = S.got.filter((i) => i !== x.id); if (box.checked) S.got.push(x.id); forget(); save(); show(); const b = $(id); if (b) b.focus({ preventScroll: true }); };
    del.onclick = () => drop(x);
    return el('li', { class: box.checked ? 'got' : '' }, box, lab, del);
  }
  function show() {
    document.querySelectorAll('#kinds button').forEach((b) => b.setAttribute('aria-pressed', String(has(b.dataset.kind))));
    $('days').value = S.days; $('days-n').textContent = S.days; $('less').disabled = S.days <= 1; $('plus').disabled = S.days >= 60;
    $('days-row').hidden = !wanted().includes('trip') && !has('hospital') && !has('child');
    const L = lists(), items = L.flatMap((g) => g.items), n = items.filter((x) => S.got.includes(x.id)).length, m = items.length, done = m > 0 && n === m;
    $('count').textContent = t('packed_n', { n, m }); $('bar').style.width = (m ? n / m * 100 : 0) + '%'; $('done').hidden = !done;
    $('btn-left').textContent = t(left ? 'show_all' : 'only_left'); $('btn-left').setAttribute('aria-pressed', String(left)); $('btn-left').hidden = !n; if (!n) left = false;
    $('list').replaceChildren(...L.map((g) => {
      const rows = g.items.filter((x) => !left || !S.got.includes(x.id)), k = g.items.filter((x) => S.got.includes(x.id)).length;
      return rows.length ? el('section', { class: 'group' }, el('h3', {}, el('span', { text: g.icon + ' ' + g.title }), el('bdi', { class: 'muted', text: k + '/' + g.items.length })), el('ul', {}, ...rows.map(row))) : null;
    }).filter(Boolean));
    const r = removed(); $('gone').hidden = !r; $('gone-t').textContent = t('gone_n', { n: r }); $('btn-untick').hidden = !n;
    $('undo').hidden = !before; $('undo-t').textContent = gone;
  }

  $('kinds').replaceChildren(...Object.keys(KINDS).map((k) => {
    const b = el('button', { class: 'btn', type: 'button', 'data-kind': k }, el('span', { 'aria-hidden': 'true', text: KINDS[k] }), el('span', { 'data-i18n': 'k_' + k, text: t('k_' + k) }));
    b.onclick = () => { if (has(k)) S.kinds = S.kinds.filter((x) => x !== k); else S.kinds.push(k); forget(); save(); show(); };
    return b;
  }));
  const setDays = (n) => { S.days = day(n); forget(); save(); show(); };
  $('days').oninput = () => setDays($('days').value); $('less').onclick = () => setDays(S.days - 1); $('plus').onclick = () => setDays(S.days + 1);
  $('btn-left').onclick = () => { left = !left; show(); };
  $('btn-back').onclick = () => { remember(t('show_all')); const here = all().flatMap((g) => g.items).map((x) => x.id); S.off = S.off.filter((i) => !here.includes(i)); before = null; save(); show(); };
  $('btn-untick').onclick = () => { remember(t('untick')); S.got = []; left = false; save(); show(); };
  $('btn-undo').onclick = () => { if (before) { Object.assign(S, before); before = null; save(); show(); } };
  $('form').onsubmit = (e) => {
    e.preventDefault(); const name = str($('own').value); if (!name) return $('own').focus();
    if (!S.own.some((n) => low(n) === low(name))) S.own.push(name);
    forget(); $('own').value = ''; save(); show(); $('own').focus();
  };
  const text = () => [t('app_title')].concat(...lists().map((g) => ['', g.icon + ' ' + g.title].concat(g.items.map((x) => (S.got.includes(x.id) ? '☑ ' : '☐ ') + label(x))))).join('\n');
  $('btn-copy').onclick = () => EDU.copy(text()); $('btn-print').onclick = () => window.print();
  EDU.onLang(() => { forget(); show(); });
  show(); if (S.got.length && EDU.pane) EDU.pane.view('app_title');        /* packing has begun: open the list itself */
  window.__appTest = { state: () => copyOf(), ids: () => lists().flatMap((g) => g.items.map((x) => x.id)), text };
})();
