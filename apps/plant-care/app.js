/* Plant Care Diary (apps/plant-care): the page. When to look at a plant is worked out in engine.js.
   Everything, photos too, stays on this device (EDU.store('plant-care')). */
(function () {
  'use strict';
  const E = window.PlantEngine, store = EDU.store('plant-care'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), CODES = EDU.LANGS.map((l) => l.code);
  EDU.init({ slug: 'plant-care', title: 'app_title', waKey: 'shell_wa_tool' });
  const KINDS = ['t', 'm', 'd'], FEEDS = [0, 15, 30, 60], KNOWN = window.PLANTS.map(([k, icon, names]) => ({ k, icon, n: names.split('|') })), here = (p) => p.n[CODES.indexOf(EDU.lang)];
  const now = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; }, iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10), num = (s) => /^20\d\d-\d\d-\d\d$/.test(s || '') ? Date.parse(s + 'T00:00:00Z') / 864e5 : NaN;
  const str = (s, n) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n), day_ = (x, d) => Number.isInteger(x) && x > 18000 && x < 48000 ? x : d, low = (s) => String(s).normalize('NFKD').toLowerCase().trim();
  const say = (lang, k, o) => { let s = (window.APP_STRINGS[lang] || {})[k] || t(k); Object.keys(o || {}).forEach((x) => { s = s.replace('{' + x + '}', o[x]); }); return s; };
  function clean(p) {
    const last = day_(p.last, now()), q = { id: p.id || 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), x: str(p.x, 60), k: KINDS.includes(p.k) ? p.k : 'm', o: p.o ? 1 : 0, own: p.own >= 1 && p.own <= 90 ? Math.round(p.own) : 0, f: p.f >= .3 && p.f <= 4 ? p.f : 1, last, feed: FEEDS.includes(p.feed) ? p.feed : 0, fed: day_(p.fed, now()), note: str(p.note, 200), pic: /^data:image\/(jpeg|webp|png);base64,/.test(p.pic || '') ? p.pic : '', log: (Array.isArray(p.log) ? p.log : []).filter((x) => Array.isArray(x) && day_(x[0], 0)).slice(-40) };
    q.next = day_(p.next, last + E.every(q, last)); return q;
  }
  let L = (store.get('plants', []) || []).filter((p) => p && str(p.x, 60)).map(clean), before = null, said = '', day = now(), to = store.get('to', '');
  const target = () => CODES.includes(to) ? to : EDU.lang, icon = (p) => { const k = KNOWN.find((x) => x.n.some((n) => low(p.x).includes(low(n)))); return k ? k.icon : { t: '🌿', m: '🪴', d: '🌵' }[p.k]; };
  function change(f, text) { before = JSON.stringify(L); f(); if (store.set('plants', L) === false) EDU.toast(t('full')); said = (typeof text === 'function' ? text() : text) || ''; if (!said) before = null; show(); }
  function dayName(n, lang) {
    const k = n - now(), c = lang || EDU.lang; if (k === 0) return say(c, 'today'); if (k === 1) return say(c, 'tomorrow'); if (k === -1) return say(c, 'yesterday');
    return new Intl.DateTimeFormat(c + '-IN', { weekday: 'short', day: 'numeric', month: 'short', numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC' }).format(new Date(n * 864e5));
  }

  /* ---------- the form: for a new plant and, in a window, for changing one ---------- */
  function shrink(file, then) {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const s = Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = 200; c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 200, 200); URL.revokeObjectURL(url); then(c.toDataURL('image/jpeg', .72)); };
    im.onerror = () => { URL.revokeObjectURL(url); EDU.toast(t('err_pic')); }; im.src = url;
  }
  function form(p, id, onSave, extra) {
    const inp = (n, o) => el('input', Object.assign({ id: id + '-' + n, autocomplete: 'off' }, o)), pick = (n, list) => el('select', { id: id + '-' + n }, ...list.map(([v, s]) => el('option', { value: v, text: s }))), field = (k, x, c) => el('label', { class: 'field ' + (c || '') }, el('span', { text: t(k) }), x);
    const x = inp('name', { type: 'text', maxlength: 60, list: 'known' }), k = pick('kind', KINDS.map((v) => [v, t('k_' + v)])), o = pick('place', [[0, t('p_in')], [1, t('p_out')]]), last = inp('last', { type: 'date', min: '2020-01-01', max: iso(now()) }), own = inp('own', { type: 'number', min: 1, max: 90, inputmode: 'numeric' }), feed = pick('feed', FEEDS.map((v) => [v, v ? t('every_n', { n: v }) : t('f_0')])), note = inp('note', { type: 'text', maxlength: 200 }), file = inp('pic', { type: 'file', accept: 'image/*', hidden: '' }), pickB = el('button', { type: 'button', class: 'btn', text: t('choose_photo') }), offB = el('button', { type: 'button', class: 'btn', id: id + '-off', text: t('delete'), 'aria-label': t('delete') + ': ' + t('photo') }), err = el('p', { class: 'err', role: 'alert' });
    let pic = p ? p.pic : '', touched = !!p; const thumb = el('img', { class: 'thumb', alt: '' }), paint = () => { thumb.hidden = offB.hidden = !pic; if (pic) thumb.src = pic; }; paint(); err.hidden = true;
    x.value = p ? p.x : ''; k.value = p ? p.k : 'm'; o.value = p ? p.o : store.get('place', 1) ? 1 : 0; last.value = iso(p ? p.last : now()); own.value = p && p.own ? p.own : ''; feed.value = p ? p.feed : 0; note.value = p ? p.note : '';
    pickB.onclick = () => file.click(); offB.onclick = () => { pic = file.value = ''; paint(); pickB.focus(); }; k.onchange = () => { touched = true; }; x.oninput = () => { err.hidden = true; const q = low(x.value), f = q && KNOWN.find((y) => y.n.some((n) => low(n) === q)); if (f && !touched) k.value = f.k; }; file.onchange = () => { if (file.files[0]) shrink(file.files[0], (s) => { pic = s; paint(); }); };
    const rest = el('div', { class: 'grid' }, field('last_l', last), field('own_l', own), field('feed_l', feed), el('div', { class: 'field', role: 'group', 'aria-label': t('photo') }, el('span', { text: t('photo') }), el('div', { class: 'row' }, thumb, pickB, offB, file)), field('note_l', note, 'wide'));
    const f = el('form', { id: id + '-form', class: 'pform' }, el('div', { class: 'grid' }, field('name_l', x), field('kind_l', k), field('place_l', o)), p ? rest : el('details', { id: 'more' }, el('summary', { text: t('more_l') }), rest), err, el('div', { class: 'row' }, el('button', { type: 'submit', class: 'btn btn-primary', text: t(p ? 'save' : 'add') }), extra)); f.noValidate = true;
    f.onsubmit = (e) => {
      e.preventDefault(); if (!str(x.value, 60)) { err.textContent = t('err_name'); err.hidden = false; x.focus(); return; }
      const l = num(last.value); onSave({ x: x.value, k: k.value, o: +o.value, last: l <= now() ? l : now(), own: +own.value || 0, feed: +feed.value, note: note.value, pic });
      if (!p) { store.set('place', +o.value); x.value = own.value = note.value = file.value = ''; pic = ''; touched = false; k.value = 'm'; feed.value = 0; last.value = iso(now()); paint(); x.focus(); }
    };
    return f;
  }
  const put = (id, q) => { const i = L.findIndex((p) => p.id === id); if (i >= 0) L[i] = clean(Object.assign({}, L[i], q)); };
  const add = (v) => change(() => { const p = clean(Object.assign({ fed: now() }, v)); p.next = Math.max(now(), p.next); L.push(p); });
  function edit(p) {
    let shut; const del = el('button', { type: 'button', class: 'btn', id: 'e-del', text: t('delete') }); del.onclick = () => { shut(); change(() => { L = L.filter((x) => x.id !== p.id); }, t('removed', { name: p.x })); };
    const f = form(p, 'e', (v) => { change(() => { const again = v.k !== p.k || v.o !== p.o; const q = Object.assign({}, p, v, again ? { f: 1 } : {}); if (v.feed && !p.feed) q.fed = now(); if (again || v.last !== p.last || v.own !== p.own) q.next = Math.max(now(), q.last + E.every(q, q.last)); put(p.id, q); }); shut(); }, del);
    const log = p.log.slice().reverse().slice(0, 12); shut = EDU.modal(el('div', {}, f, log.length ? el('div', { class: 'log' }, el('h4', { text: t('log_h') }), el('ul', {}, ...log.map(([d, w]) => el('li', { text: dayName(d) + ': ' + t('l_' + w) })))) : null), { title: icon(p) + ' ' + p.x });
  }

  /* ---------- today ---------- */
  function answer(list, what) { change(() => { list.forEach((p) => { const w = what === 'rain' ? 'water' : what, q = what === 'food' ? Object.assign({}, p, { fed: now() }) : E.answer(p, w, now()); q.log = p.log.concat([[now(), what]]); put(p.id, q); }); }, () => list.length === 1 ? list[0].x + ': ' + t('l_' + what) + (what === 'food' ? '' : ' · ' + t('next_n', { d: dayName(L.find((x) => x.id === list[0].id).next) })) : t('l_rain') + ' ✓'); }
  const face = (p) => p.pic ? el('img', { class: 'face', src: p.pic, alt: '' }) : el('span', { class: 'face', 'aria-hidden': 'true', text: icon(p) }), act = (p, k, s) => { const b = el('button', { type: 'button', class: 'btn' + (k === 'water' ? ' btn-primary' : ''), 'data-a': k, text: t(s), 'aria-label': t(s) + ': ' + p.x }); b.onclick = () => answer([p], k); return b; };
  const info = (p) => t(p.o ? 'p_out' : 'p_in') + ' · ' + t('last_n', { d: dayName(p.last) });
  function show() {
    const n = now(); L = L.map((p) => E.settle(p, n)); const due = L.filter((p) => E.due(p, n)).sort((a, b) => a.next - b.next || a.o - b.o), food = L.filter((p) => E.hungry(p, n)), rest = L.slice().sort((a, b) => a.next - b.next || a.x.localeCompare(b.x));
    $('known').replaceChildren(...KNOWN.map((p) => el('option', { value: here(p) }))); $('today').hidden = $('all').hidden = !L.length; $('empty').hidden = !!L.length;
    $('today-h').textContent = t('check_h') + (due.length ? ' (' + due.length + ')' : ''); $('rule').hidden = !due.length; $('none').hidden = !!(due.length || food.length); $('btn-rain').hidden = due.filter((p) => p.o).length < 1;
    $('due').replaceChildren(...due.map((p) => el('li', { 'data-id': p.id }, face(p), el('div', { class: 'who' }, el('b', { class: 'no-i18n', text: p.x }), el('small', { text: info(p) }), p.note ? el('small', { class: 'no-i18n', text: '📝 ' + p.note }) : null), el('div', { class: 'acts' }, act(p, 'water', 'b_water'), act(p, 'wet', 'b_wet'), act(p, 'dry', 'b_dry')))), ...food.map((p) => el('li', { 'data-id': p.id, class: 'food' }, face(p), el('div', { class: 'who' }, el('b', { class: 'no-i18n', text: p.x }), el('small', { text: t('feed_due') })), el('div', { class: 'acts' }, act(p, 'food', 'b_food')))));
    $('list').replaceChildren(...rest.map((p) => { const b = el('button', { type: 'button', class: 'plant', 'data-id': p.id }, face(p), el('span', { class: 'who' }, el('b', { class: 'no-i18n', text: p.x }), el('small', { text: t('next_n', { d: dayName(Math.max(p.next, n)) }) + ' · ' + t('about_n', { n: E.every(p, n) }) }))); b.onclick = () => edit(p); return el('li', {}, b); }));
    $('undo').hidden = !before; $('undo-t').textContent = said; sheet();
  }
  $('btn-rain').onclick = () => answer(L.filter((p) => p.o && E.due(p, now())), 'rain');
  $('btn-undo').onclick = () => { if (before) { L = JSON.parse(before).map(clean); before = null; store.set('plants', L); show(); } };

  /* ---------- for the person who looks after them ---------- */
  const lines = (lang) => L.slice().sort((a, b) => a.o - b.o || a.x.localeCompare(b.x)).map((p) => [p.x, say(lang, p.o ? 'p_out' : 'p_in'), say(lang, 'about_n', { n: E.every(p, now()) }), say(lang, 'next_n', { d: dayName(Math.max(p.next, now()), lang) }), p.note]);
  const text = (lang) => ['*' + say(lang, 'sitter_t') + '*', say(lang, 'rule'), ''].concat(lines(lang).map((l) => '🌱 *' + l[0] + '* (' + l[1] + '): ' + l.slice(2).filter(Boolean).join(' · '))).join('\n');
  function sheet() { const lang = target(), s = $('sheet'); s.lang = lang; s.dir = EDU.LANGS.find((l) => l.code === lang).dir; s.replaceChildren(el('h2', { text: say(lang, 'sitter_t') }), el('p', { text: say(lang, 'rule') }), ...lines(lang).map((l) => el('p', { class: 'ln' }, el('b', { text: l[0] + ' (' + l[1] + ')' }), el('br'), l.slice(2).filter(Boolean).join(' · ')))); }
  $('btn-send').onclick = () => {
    const pre = el('pre', { id: 'msg', class: 'no-i18n' }), wa = el('a', { class: 'btn btn-primary', id: 'btn-wa', target: '_blank', rel: 'noopener', text: t('shell_wa') }), copy = el('button', { type: 'button', class: 'btn', text: t('copy') }), langs = el('select', { id: 'to', class: 'no-i18n' }, ...EDU.LANGS.map((l) => el('option', { value: l.code, text: l.native })));
    const paint = () => { const lang = target(), s = text(lang); pre.textContent = s; pre.lang = lang; pre.dir = EDU.LANGS.find((l) => l.code === lang).dir; wa.href = EDU.waLink(s); copy.onclick = () => EDU.copy(s); }; langs.value = target(); langs.onchange = () => { to = langs.value; store.set('to', to); paint(); sheet(); }; paint();
    EDU.modal(el('div', { class: 'sendbox' }, el('label', { class: 'field' }, el('span', { text: t('list_lang') }), langs), pre, el('div', { class: 'row' }, wa, copy)), { title: t('sitter_h') });
  };
  $('btn-print').onclick = () => window.print();
  $('btn-ex').onclick = () => change(() => { const n = now(); [['t', 0, 1, 2], ['m', 1, 0, 9], ['d', 2, 0, 3], ['m', 3, 1, 1]].forEach(([, i, o, ago]) => { const k = KNOWN[i]; L.push(clean({ x: here(k), k: k.k, o, last: n - ago, fed: n })); }); }, t('example') + ' ✓');

  const draw = () => { $('new').replaceChildren(form(null, 'n', add)); show(); };
  EDU.onLang(() => { before = null; draw(); }); draw();
  /* a page left open overnight: "today" moves on */
  const fresh = () => { if (now() !== day) { day = now(); show(); } }; document.addEventListener('visibilitychange', fresh); setInterval(fresh, 60000);
  window.__appTest = { list: () => L, text, today: now };
})();
