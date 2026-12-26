/* Grocery List (apps/grocery-list): tap things on the shelves (data.js), set how much, send the list in another language.
   Everything stays on this device (EDU.store('grocery-list')). */
(function () {
  'use strict';
  const store = EDU.store('grocery-list'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), CODES = EDU.LANGS.map((l) => l.code);
  EDU.init({ slug: 'grocery-list', title: 'app_title', waKey: 'shell_wa_tool' });
  const UNITS = { g: 'u_g', kg: 'unit_kg', ml: 'f_ml', l: 'unit_l', pc: 'u_pc', pkt: 'u_pkt', dz: 'u_dz' };
  /* what one usually buys: the first line of each shelf, then the exceptions */
  const SHELF = ['1 kg', '1 kg', '500 g', '1 kg', '100 g', '1 kg', '1 pkt', '1 pc'];
  const USUAL = { 'green-chilli': '100 g', 'coriander-leaves': '1 pc', ginger: '100 g', garlic: '100 g', lemon: '4 pc', spinach: '1 pc', cauliflower: '1 pc', cabbage: '1 pc', banana: '1 dz', papaya: '1 pc', coconut: '1 pc', rice: '5 kg', 'wheat-flour': '5 kg', vermicelli: '1 pkt', salt: '1 kg', 'cooking-oil': '1 l', 'mustard-oil': '1 l', ghee: '500 g', tea: '250 g', coffee: '100 g', milk: '1 l', curd: '500 g', paneer: '200 g', butter: '100 g', eggs: '1 dz', 'washing-powder': '1 kg', 'incense-sticks': '1 pkt' };

  /* small differences in typing do not matter: case, the dot under a letter, joiners */
  const low = (s) => String(s).normalize('NFKD').replace(/[\u093C\u09BC\u0A3C\u0ABC\u0B3C\u200B-\u200D]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const ALL = {}, names = (s) => { const p = s.split('|'), o = {}; CODES.forEach((c, i) => { o[c] = p[i]; }); return o; };
  const SHELVES = window.GROCERY.map((g, n) => ({ icon: g.icon, name: names(g.name), items: g.items.map(([id, all, also], i) => (ALL[id] = { id, name: names(all), find: all.split('|').map(low).concat(low(also).split(' ')).filter(Boolean), usual: USUAL[id] || SHELF[n], at: n * 100 + i })) }));

  const str = (s) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 50);
  const clean = (x) => ({ id: ALL[x.id] ? x.id : '', name: ALL[x.id] ? '' : str(x.name), q: +x.q > 0 ? String(x.q) : '', u: UNITS[x.u] ? x.u : 'pc', got: !!x.got });
  let L = (store.get('list', []) || []).filter((x) => x && (ALL[x.id] || str(x.name))).map(clean), to = store.get('to', ''), before = null, gone = '';
  const save = () => store.set('list', L), key = (x) => x.id || 'own:' + low(x.name);
  const label = (x, lang) => x.id ? ALL[x.id].name[lang || EDU.lang] : x.name;
  const say = (lang, k) => ((window.APP_STRINGS[lang] || {})[k]) || t(k), target = () => CODES.includes(to) ? to : EDU.lang;
  const much = (x, lang) => x.q ? x.q + ' ' + say(lang, UNITS[x.u]) : '';
  const place = (x) => (x.got ? 1e6 : 0) + (x.id ? ALL[x.id].at : 1e5), sorted = () => L.map((x, i) => [x, i]).sort((a, b) => place(a[0]) - place(b[0]) || a[1] - b[1]).map((p) => p[0]);

  function add(x) { L.push(clean(x)); before = null; save(); show(); }
  function drop(list, text) { before = L; gone = text; L = L.filter((x) => !list.includes(x)); save(); show(); }
  const pick = (id) => { const [q, u] = ALL[id].usual.split(' '); add({ id, q, u }); };
  $('btn-undo').onclick = () => { if (before) { L = before; before = null; save(); show(); } };

  /* ---------- the list ---------- */
  function row(x) {
    const id = 'c-' + key(x).replace(/[^\p{L}\p{N}]+/gu, '-'), name = label(x), box = el('input', { type: 'checkbox', id }), lab = el('label', { for: id, text: name, class: x.id ? '' : 'no-i18n' });
    const q = el('input', { type: 'number', min: 0, step: 'any', inputmode: 'decimal', value: x.q }), u = el('select', {}, ...Object.keys(UNITS).map((k) => el('option', { value: k, text: t(UNITS[k]) }))), del = el('button', { class: 'btn', type: 'button', text: '✕' });
    box.checked = x.got; u.value = x.u; q.setAttribute('aria-label', t('qty') + ': ' + name); u.setAttribute('aria-label', t('unit') + ': ' + name); del.setAttribute('aria-label', t('delete') + ': ' + name);
    box.onchange = () => { x.got = box.checked; save(); show(); const b = $(id); if (b) b.focus(); };
    q.oninput = () => { x.q = +q.value > 0 ? q.value : ''; save(); sheet(); }; u.onchange = () => { x.u = u.value; save(); sheet(); };
    del.onclick = () => drop([x], t('removed', { name }));
    return el('li', { class: x.got ? 'got' : '' }, box, lab, el('div', { class: 'amt' }, q, u, del));
  }
  function show() {
    const got = L.filter((x) => x.got).length, left = L.length - got;
    $('list').replaceChildren(...sorted().map(row)); $('empty').hidden = !!L.length; $('send').hidden = !left; $('more').hidden = !got;
    $('counts').textContent = L.length ? t('left_n', { n: left }) + ' · ' + t('bought_n', { n: got }) : '';
    $('undo').hidden = !before; $('undo-t').textContent = gone; sheet(); shelves();
  }
  const lines = (lang) => sorted().filter((x) => !x.got).map((x) => [label(x, lang), much(x, lang)]);
  /* the paper copy, in the language of the list that is sent */
  function sheet() {
    const lang = target(), info = EDU.LANGS.find((l) => l.code === lang), s = $('sheet'); s.lang = lang; s.dir = info.dir;
    s.replaceChildren(el('h2', { text: say(lang, 'app_title') }), ...lines(lang).map(([n, m]) => el('p', { text: '☐ ' + n + (m ? ' : ' + m : '') })));
  }
  const text = () => { const lang = target(); return [say(lang, 'app_title')].concat(lines(lang).map(([n, m], i) => (i + 1) + '. ' + n + (m ? ' - ' + m : ''))).join('\n'); };
  $('to').onchange = () => { to = $('to').value; store.set('to', to); sheet(); };
  $('btn-send').onclick = () => {
    const s = text(), info = EDU.LANGS.find((l) => l.code === target()), pre = el('pre', { id: 'msg', class: 'no-i18n', text: s, lang: info.code, dir: info.dir }), wa = el('a', { class: 'btn btn-primary', id: 'btn-wa', href: EDU.waLink(s), target: '_blank', rel: 'noopener', text: t('shell_wa') }), copy = el('button', { class: 'btn', id: 'btn-copy', type: 'button', text: t('copy') });
    copy.onclick = () => EDU.copy(s);
    EDU.modal(el('div', {}, pre, el('div', { class: 'row' }, wa, copy)), { title: t('my_list') });
  };
  $('btn-print').onclick = () => window.print();
  $('btn-clear').onclick = () => { const g = L.filter((x) => x.got); drop(g, g.length === 1 ? t('removed', { name: label(g[0]) }) : t('bought_n', { n: g.length }) + ' ✕'); };
  $('btn-untick').onclick = () => { L.forEach((x) => { x.got = false; }); before = null; save(); show(); };

  /* ---------- the shelves ---------- */
  const hits = (q) => Object.values(ALL).filter((x) => x.find.some((w) => w.includes(q))), exact = (q) => Object.values(ALL).find((x) => x.find.includes(q));
  const has = (id) => L.find((x) => x.id === id), ownName = () => str($('q').value);
  function shelves() {
    const q = low($('q').value), ok = q ? new Set(hits(q).map((x) => x.id)) : null, own = L.filter((x) => !x.id);
    $('shelves').replaceChildren(...SHELVES.map((g) => {
      const list = g.items.filter((x) => !ok || ok.has(x.id)); if (!list.length) return null;
      return el('div', { class: 'shelf' }, el('h3', { text: g.icon + ' ' + g.name[EDU.lang] }), el('div', { class: 'picks' }, ...list.map((x) => {
        const b = el('button', { class: 'btn', type: 'button', 'data-id': x.id, 'aria-pressed': String(!!has(x.id)), text: (has(x.id) ? '✓ ' : '') + x.name[EDU.lang] });
        b.onclick = () => { const h = has(x.id); if (h) drop([h], t('removed', { name: label(h) })); else pick(x.id); const n = document.querySelector('#shelves [data-id="' + x.id + '"]'); if (n) n.focus({ preventScroll: true }); };
        return b;
      })));
    }).filter(Boolean));
    const name = ownName(), there = own.some((x) => low(x.name) === q);
    $('btn-own').hidden = !q || !!exact(q) || there; $('btn-own').textContent = '+ ' + t('add_own', { name });
  }
  function done() { $('q').value = ''; shelves(); $('q').focus(); }
  function addOwn() { const name = ownName(); if (name && !L.some((x) => !x.id && low(x.name) === low(name))) add({ name, q: '1', u: 'pc' }); done(); }
  $('q').oninput = shelves; $('btn-own').onclick = addOwn;
  $('form').onsubmit = (e) => {
    e.preventDefault(); const q = low($('q').value); if (!q) return;
    const one = exact(q) || (q.length > 2 && hits(q).length === 1 ? hits(q)[0] : null);
    if (!one) return addOwn();
    if (!has(one.id)) pick(one.id); done();
  };

  function langs() { $('to').replaceChildren(...EDU.LANGS.map((l) => el('option', { value: l.code, text: l.native + (l.code === 'en' ? '' : ' (' + l.name + ')') }))); $('to').value = target(); }
  EDU.onLang(() => { gone = ''; before = null; langs(); show(); });
  langs(); show(); if (!L.length && EDU.pane) EDU.pane.view('pick_h');        /* nothing on the list yet: start at the shelves */
  window.__appTest = { list: () => L, text, count: Object.keys(ALL).length };
})();
