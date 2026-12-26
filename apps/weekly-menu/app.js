/* Weekly Menu (apps/weekly-menu): plans seven days of home food (rules in engine.js, dishes in data.js).
   Everything stays on this device (EDU.store('weekly-menu')). */
(function () {
  'use strict';
  const E = window.MenuEngine, D = window.MENU.dishes, I = window.MENU.ing, store = EDU.store('weekly-menu'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), CODES = EDU.LANGS.map((l) => l.code);
  EDU.init({ slug: 'weekly-menu', title: 'app_title', waKey: 'shell_wa_tool' });
  const MEALS = { b: 'm_breakfast', t: 'm_tiffin', l: 'lunch', d: 'dinner' }, KEYS = Object.keys(MEALS), DIETS = ['veg', 'egg', 'nonveg', 'noog', 'jain', 'vegan'], REGIONS = ['', 'N', 'S', 'E', 'W'];
  const say = (lang, k, o) => { let s = (window.APP_STRINGS[lang] || {})[k] || t(k); Object.keys(o || {}).forEach((x) => { s = s.replace('{' + x + '}', o[x]); }); return s; };
  const names = (o) => { const p = o.n.split('|'), r = {}; CODES.forEach((c, i) => { r[c] = p[i]; }); return r; }, DN = {}, IN = {};
  Object.keys(D).forEach((k) => { DN[k] = names(D[k]); }); Object.keys(I).forEach((k) => { IN[k] = names(I[k]); });
  const str = (s) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 60), nameOf = (x, lang) => x.id ? DN[x.id][lang || EDU.lang] : x.own;

  /* ---------- days are kept as YYYY-MM-DD ---------- */
  const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10), num = (s) => Date.parse(s + 'T00:00:00Z') / 864e5, valid = (s) => /^20\d\d-\d\d-\d\d$/.test(s || '') && iso(num(s) || 0) === s;
  const now = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; }, wd = (n) => new Date(n * 864e5).getUTCDay();
  const fmt = (n, lang, o) => new Intl.DateTimeFormat((lang || EDU.lang) + '-IN', Object.assign({ numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC' }, o)).format(new Date(n * 864e5));
  const dayName = (n, lang) => fmt(n, lang, { weekday: 'long', day: 'numeric', month: 'short' });

  const cleanOpt = (o) => { o = o || {}; const m = KEYS.filter((k) => (o.meals || ['b', 'l', 'd']).includes(k)); return { diet: DIETS.includes(o.diet) ? o.diet : 'veg', reg: REGIONS.includes(o.reg) ? o.reg : '', meals: m.length ? m : ['b', 'l', 'd'], veg: (o.veg || []).filter((x) => x >= 0 && x < 7) }; };
  const cleanDish = (x) => x && D[x.id] ? { id: x.id, k: x.k ? 1 : 0 } : x && str(x.own) ? { own: str(x.own), k: 1 } : null;
  function cleanMenu(m) {
    if (!m || !valid(m.start) || !Array.isArray(m.days)) return null; const s = num(m.start);
    return { start: m.start, opt: cleanOpt(m.opt), got: (m.got || []).filter((i) => I[i]), days: m.days.slice(0, 7).map((d, n) => { const o = { wd: wd(s + n) }; KEYS.forEach((k) => { if (Array.isArray((d || {})[k])) o[k] = d[k].map(cleanDish).filter(Boolean); }); return o; }) };
  }
  let opt = cleanOpt(store.get('opt')), M = cleanMenu(store.get('menu')), to = store.get('to', ''), before = null, said = '', day = now(), open = new Set(), tried = {};
  const target = () => CODES.includes(to) ? to : EDU.lang, save = () => store.set('menu', M), first = () => num(M.start), openNear = () => { open = new Set(); if (!M) return; const n = Math.max(0, now() - first()); open.add(n); open.add(n + 1); };
  function change(f, text) { before = JSON.stringify(M); f(); said = text || ''; if (!said) before = null; save(); show(); }

  /* ---------- what kind of menu ---------- */
  const press = (list, on, label, tap) => list.map((k) => { const b = el('button', { type: 'button', class: 'btn', 'data-k': k, 'aria-pressed': String(on(k)), text: label(k) }); b.onclick = () => { tap(k); store.set('opt', opt); form(); }; return b; });
  function fill(box, buttons) { const f = document.activeElement, k = box.contains(f) ? f.dataset.k : null; box.replaceChildren(...buttons); if (k !== null) { const b = box.querySelector('[data-k="' + k + '"]'); if (b) b.focus(); } }
  const flip = (list, k) => list.includes(k) ? list.filter((x) => x !== k) : list.concat(k);
  function form() {
    $('diet').replaceChildren(...DIETS.map((k) => el('option', { value: k, text: t('d_' + k) }))); $('diet').value = opt.diet;
    $('reg').replaceChildren(...REGIONS.map((k) => el('option', { value: k, text: t(k ? 'r_' + k : 'f_all') }))); $('reg').value = opt.reg;
    fill($('meals'), press(KEYS, (k) => opt.meals.includes(k), (k) => t(MEALS[k]), (k) => { const m = flip(opt.meals, k); if (m.length) opt.meals = KEYS.filter((x) => m.includes(x)); }));
    $('veg-box').hidden = !['egg', 'nonveg'].includes(opt.diet); /* 4 January 1970 was a Sunday */
    fill($('veg'), press([1, 2, 3, 4, 5, 6, 0], (k) => opt.veg.includes(k), (k) => fmt(3 + k, null, { weekday: 'short' }), (k) => { opt.veg = flip(opt.veg, k); }));
    $('plan-s').hidden = !M; if (!M) $('plan').open = true;
  }
  $('diet').onchange = () => { opt.diet = $('diet').value; store.set('opt', opt); form(); }; $('reg').onchange = () => { opt.reg = $('reg').value; store.set('opt', opt); };
  $('btn-make').onclick = () => {
    const s = valid($('from').value) ? num($('from').value) : now(), old = M, o = cleanOpt(opt), days = [];
    for (let n = 0; n < 7; n++) {
      const d = { wd: wd(s + n) }, was = old && old.days[s + n - first()], veg = o.veg.includes(d.wd);
      if (was) KEYS.forEach((k) => { const kept = (was[k] || []).filter((x) => x.k && (x.own || E.allowed(x.id, o.diet, veg))); if (kept.length) d[k] = kept; });
      days.push(d);
    }
    const last = old ? old.days.flatMap(E.dayIds) : [];
    change(() => { M = cleanMenu({ start: iso(s), opt: o, got: [], days: E.make(days, Object.assign({ last }, o)) }); tried = {}; openNear(); }, old ? t('made') : ''); form(); $('plan').open = false;
    $('week-h').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  /* ---------- one dish: another one, choose, write, keep, take away ---------- */
  const kindOf = (x, m) => m === 'b' || m === 't' ? m : x && x.id ? E.KINDS.find((k) => E.inKind(x.id, k)) : 's';
  function another(n, m, i) {
    const x = M.days[n][m][i], kind = kindOf(x, m), slot = n + m + kind, seen = tried[slot] = (tried[slot] || []).concat(x.id || []); let id = null;
    const rest = M.days.map((d, k) => k === n ? Object.assign({}, d, { [m]: d[m].filter((y, j) => j !== i) }) : d), here = E.dayIds(rest[n]);
    id = E.pick(kind, rest, n, m, M.opt, Math.random, seen.concat(here)); if (!id) { tried[slot] = [x.id]; id = E.pick(kind, rest, n, m, M.opt, Math.random, [x.id].concat(here)); }
    if (!id) return EDU.toast(t('no_other')); change(() => { M.days[n][m][i] = { id, k: 0 }; });
  }
  function dish(n, m, i) {
    const x = i === undefined ? null : M.days[n][m][i]; let shut; const veg = M.opt.veg.includes(M.days[n].wd), put = (y) => { change(() => { const list = M.days[n][m] = M.days[n][m] || []; if (x) list[i] = y; else list.push(y); }); shut(); };
    const groups = m === 'b' ? [['m_breakfast', 'b']] : m === 't' ? [['m_tiffin', 't']] : [['m_dal', 'd'], ['m_sabzi', 's'], ['m_rice', 'pr'], ['m_roti', 'o']], sel = el('select', { id: 'd-pick' }, el('option', { value: '', text: '…' }));
    groups.forEach(([h, ks]) => { const ids = [...new Set([...ks].flatMap(E.pool))].filter((id) => E.allowed(id, M.opt.diet, veg)).sort((a, b) => DN[a][EDU.lang].localeCompare(DN[b][EDU.lang], EDU.lang)); sel.append(el('optgroup', { label: t(h) }, ...ids.map((id) => el('option', { value: id, text: DN[id][EDU.lang] })))); });
    sel.onchange = () => { if (sel.value) put({ id: sel.value, k: 1 }); };
    const own = el('input', { id: 'd-own', type: 'text', maxlength: 60, autocomplete: 'off' }), form = el('form', { class: 'ownf' }, el('label', { class: 'field' }, el('span', { text: t('own_l') }), own), el('button', { type: 'submit', class: 'btn', text: t('save') })); if (x && x.own) own.value = x.own;
    form.onsubmit = (e) => { e.preventDefault(); const s = str(own.value); if (s) put({ own: s, k: 1 }); else own.focus(); };
    const box = el('div', { class: 'dishbox' });
    if (x && x.id) {
      const no = E.leave(x.id, M.opt.diet), info = [D[x.id].i.concat(D[x.id].o.filter((y) => !no.includes(y))).map((y) => IN[y][EDU.lang]).join(', ')];
      box.append(el('p', { class: 'muted', text: info[0] })); if (no.length) box.append(el('p', { text: t('leave_out', { list: no.map((y) => IN[y][EDU.lang]).join(', ') }) }));
      box.append(el('a', { class: 'btn btn-primary', id: 'd-recipe', href: '../recipe-finder/' + (location.protocol === 'file:' ? 'index.html' : '') + '#r=' + EDU.pack({ r: x.id, s: 2 }), text: '📖 ' + t('recipe') }));
    }
    if (x) {
      const keep = el('input', { type: 'checkbox', id: 'd-keep' }); keep.checked = !!x.k; keep.onchange = () => { x.k = keep.checked ? 1 : 0; save(); show(); };
      if (x.id) box.append(el('label', { class: 'keep', for: 'd-keep' }, keep, el('span', { text: '📌 ' + t('keep') })));
    }
    box.append(el('label', { class: 'field' }, el('span', { text: t('choose_l') }), sel), form);
    if (x) { const del = el('button', { type: 'button', class: 'btn', id: 'd-del', text: t('delete') }); del.onclick = () => { change(() => { M.days[n][m].splice(i, 1); }, t('removed', { name: nameOf(x) })); shut(); }; box.append(del); }
    shut = EDU.modal(box, { title: x ? nameOf(x) : t(MEALS[m]) + ', ' + dayName(first() + n) });
  }

  /* ---------- the week ---------- */
  const soakLines = (n, lang) => { const s = E.soak(M.days, n), f = (when, k) => { const l = s.filter((x) => x.when === when).map((x) => DN[x.id][lang || EDU.lang]); return l.length ? '🫘 ' + say(lang || EDU.lang, k, { list: l.join(', ') }) : ''; }; return [f('morning', 'soak_morning'), f('today', 'soak_today')].filter(Boolean); };
  const mealsOf = (d) => KEYS.filter((k) => M.opt.meals.includes(k) || (d[k] || []).length);
  function dayBox(d, n) {
    const at = first() + n, off = at - now(), tag = off === 0 ? t('today') : off === 1 ? t('tomorrow') : '';
    const box = el('details', { class: 'day' + (off === 0 ? ' now' : off < 0 ? ' past' : ''), 'data-n': n }, el('summary', {}, el('b', { text: (tag ? tag + ' · ' : '') + dayName(at) }), el('small', { class: 'pre', text: mealsOf(d).flatMap((k) => (d[k] || []).slice(0, k === 'l' ? 2 : 1).map((x) => nameOf(x))).join(', ') })));
    box.open = open.has(n); box.ontoggle = () => { if (box.open) open.add(n); else open.delete(n); };
    soakLines(n).forEach((s) => box.append(el('p', { class: 'soak', text: s })));
    mealsOf(d).forEach((m) => {
      const add = el('button', { type: 'button', class: 'btn plus', id: 'a-' + n + m, text: '＋', 'aria-label': t('add') + ': ' + t(MEALS[m]) }); add.onclick = () => dish(n, m);
      box.append(el('div', { class: 'meal' }, el('div', { class: 'mh' }, el('span', { text: t(MEALS[m]) }), add), el('ul', {}, ...(d[m] || []).map((x, i) => {
        const b = el('button', { type: 'button', class: 'dish' + (x.id ? '' : ' no-i18n'), id: 'n-' + n + m + i, text: (x.k ? '📌 ' : '') + nameOf(x) }), s = x.id ? el('button', { type: 'button', class: 'btn swap', id: 's-' + n + m + i, text: '↻', 'aria-label': t('another') + ': ' + nameOf(x) }) : null; b.onclick = () => dish(n, m, i); if (s) s.onclick = () => another(n, m, i);
        return el('li', {}, b, s);
      }))));
    });
    return box;
  }
  const shopIds = () => E.buy(M.days.filter((d, n) => first() + n >= now()), M.opt.diet), CATS = ['veg', 'fruit', 'dairy', 'meat', 'dal', 'grain', 'other', 'basic'];
  function show() {
    const f = document.activeElement && document.activeElement.id; $('out').hidden = !M; document.querySelectorAll('#out > [data-edu-view]').forEach((e) => { e.hidden = !M; }); $('undo').hidden = !before; $('undo-t').textContent = said; if (!M) return;
    $('over').hidden = first() + 6 >= now(); $('week').replaceChildren(...M.days.map(dayBox));
    const ids = shopIds(); $('shop').hidden = !ids.length;
    $('shop-list').replaceChildren(...CATS.map((c) => { const l = ids.filter((i) => I[i].c === c); return l.length ? el('div', {}, el('h4', { text: t('cat_' + c) }), el('div', { class: 'items' }, ...l.map((i) => { const b = el('input', { type: 'checkbox', id: 'i-' + i }); b.checked = M.got.includes(i); b.onchange = () => { M.got = flip(M.got, i); save(); show(); }; return el('label', { for: 'i-' + i, class: b.checked ? 'got' : '' }, b, el('span', { text: IN[i][EDU.lang] })); }))) : null; }));
    sheet(); if (f && $(f) && document.activeElement.id !== f) $(f).focus({ preventScroll: true });
  }

  /* ---------- sending and printing, in any of the 12 languages ---------- */
  const mealText = (d, m, lang) => (d[m] || []).map((x) => nameOf(x, lang) + (x.id && E.leave(x.id, M.opt.diet).length ? ' (' + say(lang, 'leave_out', { list: E.leave(x.id, M.opt.diet).map((y) => IN[y][lang]).join(', ') }) + ')' : '')).join(' + ');
  const menuText = (which, lang) => ['*' + say(lang, 'app_title') + '*'].concat(M.days.map((d, n) => [d, n]).filter(([d, n]) => which === 'week' ? first() + n >= now() || first() + 6 < now() : first() + n === now() + (which === 'today' ? 0 : 1)).map(([d, n]) => ['\n*' + dayName(first() + n, lang) + '*'].concat(mealsOf(d).filter((m) => (d[m] || []).length).map((m) => say(lang, MEALS[m]) + ': ' + mealText(d, m, lang)), soakLines(n, lang)).join('\n'))).join('\n');
  const shopText = (lang) => ['*' + say(lang, 'h_shop') + '*'].concat(CATS.map((c) => { const l = shopIds().filter((i) => I[i].c === c && !M.got.includes(i)); return l.length ? '\n' + say(lang, 'cat_' + c) + ':\n' + l.map((i) => '☐ ' + IN[i][lang]).join('\n') : ''; }).filter(Boolean)).join('\n');
  function send(title, build, whole) {
    let which = 'week'; const has = (k) => { const n = now() + k - first(); return n >= 0 && n < 7; }, pre = el('pre', { id: 'msg', class: 'no-i18n' }), wa = el('a', { class: 'btn btn-primary', id: 'btn-wa', target: '_blank', rel: 'noopener', text: t('shell_wa') }), copy = el('button', { type: 'button', class: 'btn', id: 'btn-copy', text: t('copy') });
    const langs = el('select', { id: 'to', class: 'no-i18n' }, ...EDU.LANGS.map((l) => el('option', { value: l.code, text: l.native }))), seg = el('div', { class: 'chips', role: 'group' });
    const paint = () => { const lang = target(), s = build(which, lang), info = EDU.LANGS.find((l) => l.code === lang); pre.textContent = s; pre.lang = lang; pre.dir = info.dir || 'ltr'; wa.href = EDU.waLink(s); copy.onclick = () => EDU.copy(s); fill(seg, [['week', true], ['today', has(0)], ['tomorrow', has(1)]].filter((x) => x[1]).map(([k]) => { const b = el('button', { type: 'button', class: 'btn', 'data-k': k, 'aria-pressed': String(k === which), text: t(k === 'week' ? 'whole_week' : k) }); b.onclick = () => { which = k; paint(); }; return b; })); };
    langs.value = target(); langs.onchange = () => { to = langs.value; store.set('to', to); paint(); sheet(); }; paint();
    EDU.modal(el('div', { class: 'sendbox' }, whole ? seg : null, el('label', { class: 'field' }, el('span', { text: t('list_lang') }), langs), pre, el('div', { class: 'row' }, wa, copy)), { title });
  }
  $('btn-send').onclick = () => send(t('send_menu'), menuText, true); $('btn-shop').onclick = () => send(t('h_shop'), (w, lang) => shopText(lang), false); $('btn-print').onclick = () => window.print();
  function sheet() {
    const lang = target(), s = $('sheet'), ms = KEYS.filter((k) => M.days.some((d) => (d[k] || []).length)); s.lang = lang; s.dir = EDU.LANGS.find((l) => l.code === lang).dir || 'ltr';
    s.replaceChildren(el('h2', { text: say(lang, 'app_title') }), el('table', {}, el('thead', {}, el('tr', {}, el('th', {}), ...ms.map((m) => el('th', { text: say(lang, MEALS[m]) })))), el('tbody', {}, ...M.days.map((d, n) => el('tr', {}, el('th', { text: dayName(first() + n, lang) }), ...ms.map((m, j) => el('td', {}, mealText(d, m, lang), ...(j === ms.length - 1 ? soakLines(n, lang).map((x) => el('small', { text: x })) : []))))))));
  }
  $('btn-undo').onclick = () => { if (before) { M = cleanMenu(JSON.parse(before)); before = null; save(); show(); form(); } };

  const draw = () => { form(); if (!valid($('from').value)) $('from').value = iso(now()); show(); };
  $('plan').open = !M || first() + 6 < now(); openNear(); EDU.onLang(() => { before = null; draw(); }); draw();
  /* a page left open overnight: "today" moves on */
  const fresh = () => { if (now() !== day) { day = now(); $('from').value = iso(day); openNear(); show(); } }; document.addEventListener('visibilitychange', fresh); setInterval(fresh, 60000);
  window.__appTest = { menu: () => M, menuText, shopText, names: DN };
})();
