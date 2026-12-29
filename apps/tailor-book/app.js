/* Tailor Measurement Book (apps/tailor-book). Customers, measurements and orders stay on this device (EDU.store('tailor-book')). */
(function () {
  'use strict';
  const B = window.TAILOR, store = EDU.store('tailor-book'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'tailor-book', title: 'app_title', waKey: 'shell_wa_tool' });
  let D = B.clean(store.get('book', null)) || { people: [], orders: [] }, tab = store.get('tab', 'o') === 'c' ? 'c' : 'o', before = null, note = null;
  let C = null, O = null;                                            /* the customer and the order in the open form */
  const save = () => store.set('book', D), uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7), copy = (x) => JSON.parse(JSON.stringify(x));
  const person = (id) => D.people.find((p) => p.id === id), rs = (n) => '\u2066' + EDU.cur + new Intl.NumberFormat(EDU.tag).format(n) + '\u2069', tel = (p) => (p.tel ? '\u2066' + p.tel + '\u2069' : ''), unit = (p) => t(p.unit === 'cm' ? 'cm' : 'inch');
  const nice = (s) => new Intl.DateTimeFormat(EDU.lang + '-IN', { numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(s + 'T00:00:00Z'));
  const when = (g) => (g === 0 ? t('today') : g === 1 ? t('tomorrow') : g === -1 ? t('yesterday') : g > 0 ? t('in_n', { n: g }) : t('ago_n', { n: -g }));
  const btn = (text, fn, cls, more) => { const b = el('button', Object.assign({ class: 'btn' + (cls ? ' ' + cls : ''), type: 'button', text }, more)); b.onclick = fn; return b; };
  const options = (sel, list, v) => { sel.replaceChildren(...list.map(([k, s]) => el('option', { value: k, text: s }))); sel.value = v; };
  const undoable = (msg, fn) => { const old = copy(D); fn(); before = old; note = msg; save(); draw(); };
  $('btn-undo').onclick = () => { if (before) { D = before; before = null; save(); draw(); } };
  const lines = (p, g) => { const a = p.m[g] || {}; return B.FIELDS[g].filter((k) => a[k]).map((k) => [t('m_' + k), a[k]]).concat(a.more ? [[t('more'), a.more]] : []); };
  function wa(p, text) { const n = B.phone(p.tel); return el('a', { class: 'btn', target: '_blank', rel: 'noopener', href: 'https://wa.me/' + n + '?text=' + encodeURIComponent(text), 'aria-label': 'WhatsApp: ' + p.name, text: 'WhatsApp' }); }

  /* ---------- customer form ---------- */
  function fields() {
    const a = C.m[C.g] = C.m[C.g] || {}; $('f-more').value = a.more || '';
    $('sizes').replaceChildren(...B.FIELDS[C.g].map((k) => { const i = el('input', { type: 'text', inputmode: 'decimal', maxlength: '10', autocomplete: 'off', 'data-m': k }); i.value = a[k] || ''; i.oninput = () => { a[k] = i.value; }; return el('label', { class: 'size' }, el('span', { text: t('m_' + k) }), i); }));
  }
  function garments() { options($('f-g'), B.KINDS.map((g) => [g, (Object.values(C.m[g] || {}).some((v) => v.trim()) ? '✓ ' : '') + t('g_' + g)]), C.g); }
  function customer(p) {
    O = null; C = p ? copy(p) : { id: '', name: '', tel: '', unit: store.get('unit', 'in') === 'cm' ? 'cm' : 'in', m: {} }; C.g = Object.keys(C.m)[0] || 'blouse'; forms(); $('f-name').value = C.name; $('f-tel').value = C.tel; $('cform').scrollIntoView({ block: 'start' }); $('f-name').focus({ preventScroll: true });
  }
  $('f-name').oninput = () => { C.name = $('f-name').value; }; $('f-tel').oninput = () => { C.tel = $('f-tel').value; }; $('f-more').oninput = () => { C.m[C.g].more = $('f-more').value; };
  $('f-unit').onchange = () => { C.unit = $('f-unit').value; store.set('unit', C.unit); }; $('f-g').onchange = () => { C.g = $('f-g').value; garments(); fields(); };
  $('cform').onsubmit = (e) => {
    e.preventDefault(); if (!C.name.trim()) { fail('c-err', 'err_name'); return $('f-name').focus(); } const fresh = !C.id, p = C; if (fresh) p.id = 'c' + uid(); delete p.g;
    const next = B.clean({ people: fresh ? [...D.people, p] : D.people.map((x) => (x.id === p.id ? p : x)), orders: D.orders }); D = next; before = null; save(); C = null; tab = 'c'; store.set('tab', tab); $('q').value = ''; forms(); draw(); const b = document.querySelector('[data-c="' + p.id + '"] button'); if (b) b.focus();
  };

  /* ---------- order form ---------- */
  function order(o, who) {
    if (!D.people.length) { customer(); return EDU.toast(t('e_who'), 4000); }
    const d = new Date(); d.setDate(d.getDate() + 7); C = null; const first = person(who) || D.people[D.people.length - 1]; O = o ? copy(o) : { id: '', who: first.id, g: Object.keys(first.m)[0] || 'blouse', n: 1, due: B.iso(d), price: 0, paid: 0, st: 'new' }; forms();
    $('o-n').value = O.n; $('o-due').value = O.due; $('o-price').value = O.price || ''; $('o-paid').value = O.paid || ''; $('oform').scrollIntoView({ block: 'start' }); $('o-who').focus({ preventScroll: true });
  }
  $('o-who').onchange = () => { O.who = $('o-who').value; }; $('o-g').onchange = () => { O.g = $('o-g').value; };
  $('oform').onsubmit = (e) => {
    e.preventDefault(); const n = (i) => Math.round(Number($(i).value) || 0), o = Object.assign({}, O, { who: $('o-who').value, g: $('o-g').value, n: n('o-n'), due: $('o-due').value, price: n('o-price'), paid: n('o-paid') });
    if (!/^\d{4}-\d\d-\d\d$/.test(o.due)) { fail('o-err', 'err_date'); return $('o-due').focus(); } if (o.price < 0 || o.paid < 0 || o.paid > o.price) { fail('o-err', 'e_paid'); return $('o-paid').focus(); }
    const fresh = !o.id; if (fresh) o.id = 'o' + uid(); D = B.clean({ people: D.people, orders: fresh ? [...D.orders, o] : D.orders.map((x) => (x.id === o.id ? o : x)) }); before = null; save(); O = null; tab = 'o'; store.set('tab', tab); $('q').value = ''; if (o.st !== 'given') $('show').value = 'open'; forms(); draw(); const b = document.querySelector('[data-o="' + o.id + '"] button'); if (b) b.focus();
  };
  function fail(id, key) { fail.last = key ? [id, key] : null; ['c-err', 'o-err'].forEach((i) => { $(i).hidden = i !== id || !key; }); if (key) $(id).textContent = t(key); }
  function forms() {
    $('cform').hidden = !C; $('oform').hidden = !O; $('undo').hidden = !before || !!C || !!O; if (!C && !O) fail(); else if (fail.last) fail(...fail.last);
    if (C) { $('c-h').textContent = C.id ? C.name : t('new_c'); options($('f-unit'), [['in', t('inch')], ['cm', t('cm')]], C.unit); garments(); fields(); }
    if (O) { $('o-h').textContent = t(O.id ? 'edit' : 'new_o'); options($('o-who'), D.people.map((p) => [p.id, p.name + (p.tel ? ' · ' + tel(p) : '')]), O.who); options($('o-g'), B.KINDS.map((g) => [g, t('g_' + g)]), O.g); }
  }
  document.querySelectorAll('[data-cancel]').forEach((b) => { b.onclick = () => { C = O = null; fail(); forms(); }; });
  $('new-c').onclick = () => { fail(); customer(); }; $('new-o').onclick = () => { fail(); order(); };

  /* ---------- lists ---------- */
  function slip(p, g, o) {
    $('slip').replaceChildren(el('h2', { text: p.name }), el('p', { text: [tel(p), t('g_' + g) + (o ? ' × ' + o.n : ''), o ? t('due') + ': ' + nice(o.due) : ''].filter(Boolean).join(' · ') }), el('table', {}, ...lines(p, g).map(([a, b]) => el('tr', {}, el('th', { text: a }), el('td', { text: b })))), el('p', { text: t('unit') + ': ' + unit(p) })); window.print();
  }
  function orderCard(o) {
    const p = person(o.who), g = B.gap(o.due), bal = o.price - o.paid, open = o.st !== 'given', set = (v) => () => undoable(p.name + ': ' + t(v.st ? 's_' + v.st : 'full'), () => { D.orders = D.orders.map((x) => (x.id === o.id ? Object.assign({}, x, v) : x)); });
    const acts = [o.st === 'new' ? btn('✓ ' + t('s_ready'), set({ st: 'ready' }), 'btn-primary', { 'data-a': 'ready' }) : o.st === 'ready' ? btn('✓ ' + t('s_given'), set({ st: 'given' }), 'btn-primary', { 'data-a': 'given' }) : '', bal ? btn(t('full'), set({ paid: o.price }), '', { 'data-a': 'full' }) : '',
      o.st === 'ready' ? wa(p, t('wa_ready', { name: p.name, g: t('g_' + o.g) + ' × ' + o.n }) + (bal ? '\n' + t('bal') + ': ' + rs(bal) : '')) : '', lines(p, o.g).length ? btn(t('print'), () => slip(p, o.g, o)) : '', btn(t('edit'), () => { fail(); order(o); }, '', { 'data-a': 'edit' }), btn(t('delete'), () => undoable(t('deleted', { name: p.name }), () => { D.orders = D.orders.filter((x) => x.id !== o.id); }), '', { 'data-a': 'del' })];
    return el('li', { class: 'card' + (open && g <= 1 ? ' hot' : ''), 'data-o': o.id }, el('div', { class: 'head' }, el('h3', { class: 'no-i18n', text: p.name }), el('b', { class: 'when', text: open ? when(g) : '✓ ' + t('s_given') })),
      el('p', { text: t('g_' + o.g) + ' × ' + o.n + (o.st === 'ready' ? ' · ✓ ' + t('s_ready') : '') }), el('p', { class: 'muted', text: t('due') + ': ' + nice(o.due) }), o.price ? el('p', { class: bal ? 'bal' : 'muted', text: t('price') + ': ' + rs(o.price) + ' · ' + t('bal') + ': ' + rs(bal) }) : '', el('div', { class: 'acts' }, ...acts.filter(Boolean)));
  }
  function personCard(p) {
    const has = B.KINDS.filter((g) => p.m[g]);
    return el('li', { class: 'card', 'data-c': p.id }, el('div', { class: 'head' }, el('h3', { class: 'no-i18n', text: p.name }), p.tel ? el('span', { class: 'muted no-i18n', dir: 'ltr', text: p.tel }) : ''),
      ...has.map((g) => el('details', {}, el('summary', { text: t('g_' + g) }), el('dl', {}, ...lines(p, g).map(([a, b]) => el('div', {}, el('dt', { text: a }), el('dd', { class: 'no-i18n', text: b })))), el('p', { class: 'muted', text: t('unit') + ': ' + unit(p) }), el('div', { class: 'acts' }, btn(t('print'), () => slip(p, g)), wa(p, p.name + ' · ' + t('g_' + g) + ' (' + unit(p) + ')\n' + lines(p, g).map((x) => x.join(': ')).join('\n'))))),
      el('div', { class: 'acts' }, btn(t('new_o'), () => { fail(); order(null, p.id); }, 'btn-primary'), btn(t('edit'), () => { fail(); customer(p); }, '', { 'data-a': 'edit' }), btn(t('delete'), () => undoable(t('deleted', { name: p.name }), () => { D = { people: D.people.filter((x) => x.id !== p.id), orders: D.orders.filter((x) => x.who !== p.id) }; }), '', { 'data-a': 'del' })));
  }
  function draw() {
    document.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === tab))); const open = D.orders.filter((o) => o.st !== 'given'), due = B.owed(D.orders);
    $('n-o').textContent = open.length; $('n-c').textContent = D.people.length; $('sum').hidden = !due; $('sum').textContent = t('all_bal') + ': ' + rs(due); $('show').hidden = tab !== 'o'; $('undo').hidden = !before || !!C || !!O; $('undo-t').textContent = note || ''; $('btn-bak').disabled = !D.people.length;
    const q = $('q').value.trim().toLowerCase(), hit = (p) => !q || (p.name + ' ' + p.tel).toLowerCase().includes(q), f = $('show').value || 'open';
    const list = tab === 'c' ? D.people.filter(hit).sort((a, b) => a.name.localeCompare(b.name)).map(personCard) : B.sorted(D.orders.filter((o) => (f === 'open' ? o.st !== 'given' : f === 'bal' ? o.price > o.paid : o.st === f) && hit(person(o.who)))).map(orderCard);
    $('list').replaceChildren(...list); $('none').hidden = list.length > 0; $('none').textContent = t(tab === 'c' ? 'none_c' : 'none_o');
  }
  document.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; store.set('tab', tab); draw(); }; });
  $('q').oninput = $('show').onchange = draw;

  /* ---------- backup ---------- */
  $('btn-bak').onclick = () => EDU.download('tailor-book-' + B.iso(new Date()) + '.json', JSON.stringify(Object.assign({ app: 'tailor-book' }, D), null, 1), 'application/json');
  $('btn-res').onclick = () => $('file').click();
  $('file').onchange = async () => {
    const f = $('file').files[0]; $('file').value = ''; if (!f) return; let x = null; try { x = B.clean(JSON.parse(await f.text())); } catch (e) { x = null; } if (!x) return EDU.toast(t('bak_bad'), 5000);
    const go = () => { C = O = null; forms(); undoable(t('restore'), () => { D = x; }); }; if (!D.people.length) return go(); const yes = btn(t('restore'), () => { done(); go(); }, 'btn-primary', { id: 'm-yes' }), done = EDU.modal([el('p', { text: t('bak_q') }), yes], { title: t('restore') }); yes.focus();
  };
  function words() { options($('show'), [['open', t('s_new') + ' + ' + t('s_ready')], ['new', t('s_new')], ['ready', t('s_ready')], ['given', t('s_given')], ['bal', t('all_bal')]], $('show').value || 'open'); forms(); draw(); }
  EDU.onLang(words); words(); window.__appTest = { d: () => copy(D) };
})();
