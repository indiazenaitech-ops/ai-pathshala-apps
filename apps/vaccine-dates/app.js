/* Child Vaccination Dates (apps/vaccine-dates). The list stays on this device (EDU.store('vaccine-dates')). */
(function () {
  'use strict';
  const V = window.VACC, store = EDU.store('vaccine-dates'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'vaccine-dates', title: 'app_title', waKey: 'shell_wa_tool' });
  const str = (s, n) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n), uid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  /* a date of birth up to 25 years back, or an expected one up to 300 days ahead */
  const good = (iso) => { const n = V.num(iso); return n !== null && n <= V.now() + 300 && n > V.months(V.now(), -300) ? n : null; };
  const clean = (x) => (Array.isArray(x) ? x : []).filter((k) => k && typeof k === 'object' && str(k.name, 40) && good(k.dob) !== null).slice(0, 60).map((k) => ({ id: /^[\w-]{1,30}$/.test(k.id) ? k.id : uid(), name: str(k.name, 40), dob: k.dob, got: V.CODES.filter((c) => Array.isArray(k.got) && k.got.includes(c)) }));
  let K = clean(store.get('kids', [])), cur = K.length ? K[0].id : null, edit = null, before = null, gone = '';
  const save = () => store.set('kids', K), kid = () => K.find((k) => k.id === cur) || K[0] || null, age = (k) => t('a_' + k);
  const fmt = (n) => { try { return new Intl.DateTimeFormat(EDU.lang + '-IN', { numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(n * 864e5)); } catch (e) { return V.iso(n); } };
  const when = (g) => (g.r ? t('s_rng', { a: fmt(g.a), b: fmt(g.b) }) : fmt(g.a)), planOf = (k) => V.plan(V.num(k.dob), k.got, V.now()), names = (g) => g.v.map((x) => x[1]).join(', ');

  /* ---------- children ---------- */
  function form(k) { edit = k ? k.id : null; $('name').value = k ? k.name : ''; $('dob').value = k ? k.dob : ''; $('form-h').textContent = t(k ? 'edit_c' : 'add_c'); $('btn-add').textContent = t(k ? 'save' : 'add'); $('btn-cancel').hidden = !k; $('err').hidden = true; }
  $('form').onsubmit = (e) => {
    e.preventDefault(); const name = str($('name').value, 40), d = good($('dob').value), bad = !name ? ['err_name', 'name'] : d === null ? ['err_date', 'dob'] : null;
    if (bad) { $('err').textContent = t(bad[0]); $('err').hidden = false; return $(bad[1]).focus(); }
    const k = K.find((x) => x.id === edit); if (k) { k.name = name; k.dob = V.iso(d); } else { const n = { id: uid(), name, dob: V.iso(d), got: [] }; K.push(n); cur = n.id; }
    before = null; save(); form(null); $('box').open = false; draw(); $('kid-h').focus({ preventScroll: true }); $('kid').scrollIntoView({ block: 'nearest' });
  };
  $('btn-cancel').onclick = () => { form(null); $('box').open = !K.length; };
  $('btn-edit').onclick = () => { form(kid()); $('box').open = true; $('box').scrollIntoView({ block: 'center' }); $('name').focus({ preventScroll: true }); };
  $('btn-del').onclick = () => { const k = kid(); before = JSON.stringify(K); gone = k; K = K.filter((x) => x !== k); cur = K.length ? K[0].id : null; form(null); save(); draw(); };
  $('btn-undo').onclick = () => { if (!before) return; K = clean(JSON.parse(before)); before = null; cur = gone.id; save(); draw(); };

  /* ---------- the chart ---------- */
  function visit(k, g) {
    const box = el('section', { class: 'card visit ' + g.st, 'data-g': g.k }, el('div', { class: 'row spread' }, el('div', {}, el('h2', { text: age(g.k) }), el('p', { class: 'muted', text: when(g) })), g.st && g.st !== 'soon' ? el('span', { class: 'pill', text: t('s_' + g.st) }) : ''));
    g.v.forEach((x) => {
      const c = el('input', { type: 'checkbox', 'data-c': x[0] }); c.checked = k.got.includes(x[0]);
      c.onchange = () => { k.got = V.CODES.filter((y) => (y === x[0] ? c.checked : k.got.includes(y))); save(); draw(); const n = $('chart').querySelector('[data-c="' + x[0] + '"]'); if (n) n.focus({ preventScroll: true }); };
      box.append(el('label', { class: 'vac' }, c, el('span', {}, el('b', { class: 'no-i18n', text: x[1] }), el('small', { text: t('v_' + x[2]) }))));
    });
    if (g.k === '14y') box.append(el('p', { class: 'muted', text: t('hpv_n') }));
    const rest = g.v.filter((x) => !x[3] && !k.got.includes(x[0]));
    if (rest.length > 1 && g.a <= V.now()) { const b = el('button', { class: 'btn', type: 'button', text: t('all_g'), 'data-all': g.k }), add = rest.map((x) => x[0]); b.setAttribute('aria-label', t('all_g') + ': ' + age(g.k)); b.onclick = () => { k.got = V.CODES.filter((y) => add.includes(y) || k.got.includes(y)); save(); draw(); const n = $('chart').querySelector('[data-c="' + add[0] + '"]'); if (n) n.focus({ preventScroll: true }); }; box.append(b); }
    return box;
  }
  function draw() {
    const k = kid(), top = V.now(); $('undo').hidden = !before; $('undo-t').textContent = before ? t('removed', { name: gone.name }) : ''; $('kid').hidden = $('chart').hidden = $('low').hidden = !k; $('none').hidden = !!k; if (!K.length) $('box').open = true;
    $('kids').hidden = K.length < 2; $('kids').replaceChildren(...K.map((x) => { const b = el('button', { class: 'btn no-i18n' + (x === k ? ' btn-primary' : ''), type: 'button', 'data-k': x.id, 'aria-pressed': String(x === k), text: x.name }); b.onclick = () => { cur = x.id; draw(); $('kids').querySelector('[data-k="' + x.id + '"]').focus(); }; return b; })); if (!k) return;
    const P = planOf(k), must = P.filter((g) => !g.opt), next = must.find((g) => g.st === 'now') || must.find((g) => g.st === 'soon'), late = P.some((g) => g.st === 'late');
    $('kid-h').textContent = k.name; $('kid-d').textContent = t('dob') + ': ' + fmt(V.num(k.dob)); $('late').hidden = !late; $('nx').hidden = !next && late;
    $('nx-l').hidden = !next; $('nx-a').textContent = next ? age(next.k) + ' · ' + when(next) : t('nx_done'); $('nx-v').textContent = next ? names(next) : ''; $('nx-n').textContent = !next ? '' : next.st === 'now' ? t('s_now') : next.a - top === 1 ? t('tomorrow') : t('in_n', { n: next.a - top });
    $('chart').replaceChildren(...P.map((g) => visit(k, g)));
    $('btn-wa').href = EDU.waLink([t('chart_t') + ': ' + k.name].concat(P.filter((g) => g.st !== 'done' && g.st).map((g) => '• ' + age(g.k) + ' · ' + when(g) + ': ' + names(g))).join('\n')); $('btn-ics').disabled = !P.some((g) => g.a >= top && g.st !== 'done');
  }

  /* ---------- print, calendar, backup ---------- */
  function paper() {
    const k = kid(); if (!k) return $('paper').replaceChildren(); const line = (g) => g.v.map((x, i) => el('tr', {}, ...(i ? [] : [el('td', { rowspan: g.v.length }, el('b', { text: age(g.k) }), el('br'), when(g))]), el('td', { text: (k.got.includes(x[0]) ? '☑ ' : '☐ ') + x[1] }), el('td', { text: t('v_' + x[2]) }), el('td')));
    $('paper').replaceChildren(el('h1', { text: t('chart_t') + ': ' + k.name }), el('p', { text: t('dob') + ': ' + fmt(V.num(k.dob)) }), el('table', {}, el('thead', {}, el('tr', {}, ...['', '', '', t('gv_on')].map((h) => el('th', { text: h })))), el('tbody', {}, ...planOf(k).flatMap(line))), el('p', { text: t('src') }));
  }
  addEventListener('beforeprint', paper); $('btn-print').onclick = () => { paper(); window.print(); };
  const ics = () => { const k = kid(), top = V.now(); return V.calendar(planOf(k).filter((g) => g.a >= top && g.st !== 'done').map((g) => ({ id: k.id + '-' + g.k, day: g.a, title: t('ev', { name: k.name, age: age(g.k) }), note: names(g) + '\n' + t('free') }))); };
  $('btn-ics').onclick = () => { EDU.download('vaccination-dates.ics', ics(), 'text/calendar'); EDU.toast(t('ics_ok'), 5000); };
  $('btn-backup').onclick = () => EDU.download('vaccination-backup.json', JSON.stringify({ app: 'vaccine-dates', v: 1, kids: K }), 'application/json');
  $('file').onchange = async () => {
    const f = $('file').files[0]; let x = null; try { x = f && f.size < 2e6 ? JSON.parse((await f.text()).replace(/^\uFEFF/, '')) : null; } catch (e) { x = null; } $('file').value = ''; if (!f) return; if (!x || x.app !== 'vaccine-dates' || !Array.isArray(x.kids)) return EDU.toast(t('restore_bad'), 5000);
    const use = () => { K = clean(x.kids); cur = K.length ? K[0].id : null; before = null; form(null); $('box').open = !K.length; save(); draw(); }; if (!K.length) return use();
    const yes = el('button', { class: 'btn btn-primary', type: 'button', id: 'yes', text: t('yes') }), no = el('button', { class: 'btn', type: 'button', text: t('cancel') }), close = EDU.modal(el('div', { class: 'stack' }, el('p', { text: t('confirm_restore') }), el('div', { class: 'row' }, yes, no)), { title: t('restore') }); yes.onclick = () => { close(); use(); }; no.onclick = () => close();
  };
  function words() { $('form-h').textContent = t(edit ? 'edit_c' : 'add_c'); $('btn-add').textContent = t(edit ? 'save' : 'add'); draw(); }
  form(null); $('box').open = !K.length; EDU.onLang(words); words(); window.__appTest = { kids: () => K, ics };
})();
