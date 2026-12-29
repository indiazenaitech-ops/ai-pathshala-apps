/* Wedding Guest List & Budget (apps/wedding-planner). Everything stays on this device (EDU.store('wedding-planner')). */
(function () {
  'use strict';
  const store = EDU.store('wedding-planner'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), DAY = /^\d{4}-\d\d-\d\d$/;
  EDU.init({ slug: 'wedding-planner', title: 'app_title', waKey: 'shell_wa_tool' });
  const FN = { eng: 'k_engage', hal: 'f_hal', meh: 'f_meh', san: 'f_san', wed: 'k_wedding', rec: 'f_rec' }, HEADS = ['ven', 'food', 'jew', 'clo', 'dec', 'pho', 'mus', 'card', 'tra', 'cer', 'mak', 'gif', 'oth'];
  const str = (s, n) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n), uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  /* digits of any Indian script or Urdu become 0-9 */
  const west = (s) => String(s).replace(/\p{Nd}/gu, (c) => { let z = c.codePointAt(0); while (/\p{Nd}/u.test(String.fromCodePoint(z - 1)) && z > 48 && c.codePointAt(0) - z < 9) z--; return String(c.codePointAt(0) - z); });
  const count = (v) => Math.min(999, Math.max(1, Math.round(Number(west(v))) || 1));
  /* money is kept in paise; an empty box stays empty */
  const money = (v) => { const s = west(v === undefined || v === null ? '' : v).replace(/[,\s₹$€£¥₩₦₱₫฿₺₽₴₪৳₵₸₾]/g, ''); return s === '' || !/^\d{0,11}(\.\d*)?$/.test(s) || s === '.' ? '' : Math.round(Number(s) * 100); };
  const paise = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : ''), plain = (v) => (v === '' ? '' : String(v / 100)), rs = (p) => { const s = EDU.cur + (p / 100).toLocaleString(EDU.tag, { maximumFractionDigits: 2 }); return EDU.lang === 'ur' ? '\u2066' + s + '\u2069' : s; };

  /* ---------- the plan ---------- */
  function clean(x) {
    x = x && typeof x === 'object' ? x : {}; const arr = (a) => (Array.isArray(a) ? a.filter((i) => i && typeof i === 'object') : []);
    const seen = arr(x.fn), fn = Object.keys(FN).map((id) => { const f = seen.find((i) => i.id === id) || { on: id === 'wed' }; return { id, on: !!f.on, name: '', date: DAY.test(f.date) ? f.date : '', place: str(f.place, 80) }; });
    seen.filter((f) => !FN[f.id] && str(f.name, 40)).slice(0, 12).forEach((f) => fn.push({ id: str(f.id, 30) || uid(), on: !!f.on, name: str(f.name, 40), date: DAY.test(f.date) ? f.date : '', place: str(f.place, 80) }));
    const ids = new Set(fn.map((f) => f.id)), guests = arr(x.guests).filter((g) => str(g.name, 60)).slice(0, 5000).map((g) => ({ id: str(g.id, 30) || uid(), name: str(g.name, 60), n: count(g.n), side: g.side === 'b' || g.side === 'g' ? g.side : '', to: (Array.isArray(g.to) ? g.to : []).filter((i) => ids.has(i)), r: g.r === 1 || g.r === 2 ? g.r : 0 }));
    let items = arr(x.items).filter((i) => HEADS.includes(i.h) || str(i.name, 50)).slice(0, 200).map((i) => ({ id: str(i.id, 30) || uid(), h: HEADS.includes(i.h) ? i.h : '', name: HEADS.includes(i.h) ? '' : str(i.name, 50), plan: paise(i.plan), cost: paise(i.cost), paid: paise(i.paid) }));
    if (!Array.isArray(x.items)) items = HEADS.map((h) => ({ id: h, h, name: '', plan: '', cost: '', paid: '' }));
    return { who: str(x.who, 80), total: paise(x.total), fn, guests, items };
  }
  let W = clean(store.get('plan', null)), tab = 'g', edit = null, before = null, gone = '', sel = new Set(W.fn.filter((f) => f.on).map((f) => f.id));
  const save = () => store.set('plan', W), on = () => W.fn.filter((f) => f.on), fname = (f) => f.name || t(FN[f.id]), iname = (i) => i.name || t('h_' + i.h), R = ['r0', 'r1', 'r2'], side = (s) => t(s === 'b' ? 'side_bride' : s === 'g' ? 'side_groom' : 'side_none');
  const nice = (s) => { const [y, m, d] = s.split('-').map(Number); try { return new Intl.DateTimeFormat(EDU.lang + '-IN', { numberingSystem: 'latn', calendar: 'gregory', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m - 1, d)); } catch (e) { return s; } };
  const low = (s) => s.normalize('NFKC').toLowerCase(), byName = (a, b) => a.name.localeCompare(b.name, EDU.lang, { numeric: true, sensitivity: 'base' });
  const people = (list, r) => list.reduce((a, g) => a + (r === undefined || g.r === r ? g.n : 0), 0), chosen = (f) => W.guests.filter((g) => g.to.includes(f));

  /* ---------- functions ---------- */
  function drawFn() {
    $('fns').replaceChildren(...W.fn.map((f) => { const b = el('button', { class: 'btn' + (f.on ? ' btn-primary' : '') + (f.name ? ' no-i18n' : ''), type: 'button', 'data-f': f.id, 'aria-pressed': String(f.on), text: fname(f) }); b.onclick = () => { f.on = !f.on; sel[f.on ? 'add' : 'delete'](f.id); save(); draw(); $('fns').querySelector('[data-f="' + f.id + '"]').focus(); }; return b; }));
    $('fn-rows').replaceChildren(...on().map((f) => {
      const d = el('input', { type: 'date', value: f.date, 'data-d': f.id }), p = el('input', { type: 'text', maxlength: 80, value: f.place, 'data-p': f.id, autocomplete: 'off' }); d.onchange = () => { f.date = DAY.test(d.value) ? d.value : ''; save(); links(); }; p.oninput = () => { f.place = str(p.value, 80); save(); links(); };
      const row = el('div', { class: 'fnr' }, el('b', { class: f.name ? 'no-i18n' : '', text: fname(f) }), el('label', { class: 'field' }, el('span', { text: t('f_date') }), d), el('label', { class: 'field' }, el('span', { text: t('f_place') }), p));
      if (f.name) { const x = el('button', { class: 'btn', type: 'button', text: t('delete'), 'data-x': f.id }); x.setAttribute('aria-label', t('delete') + ': ' + f.name); x.onclick = () => { keep(f.name); W.fn = W.fn.filter((i) => i !== f); W.guests.forEach((g) => { g.to = g.to.filter((i) => i !== f.id); }); sel.delete(f.id); save(); draw(); }; row.append(x); }
      return row;
    }));
    const now = $('f-pick').value; $('f-pick').replaceChildren(el('option', { value: '', text: t('all_events') }), ...on().map((f) => el('option', { value: f.id, text: fname(f) }))); $('f-pick').value = on().some((f) => f.id === now) ? now : '';
    chips();
  }
  function chips() { $('to').replaceChildren(...on().map((f) => { const c = el('input', { type: 'checkbox', value: f.id }); c.checked = sel.has(f.id); c.onchange = () => sel[c.checked ? 'add' : 'delete'](f.id); return el('label', { class: 'chk' }, c, el('span', { class: f.name ? 'no-i18n' : '', text: fname(f) })); })); $('to-box').hidden = on().length < 2 && (!on().length || sel.has(on()[0].id)); }
  $('fn-form').onsubmit = (e) => { e.preventDefault(); const name = str($('fn-new').value, 40); if (!name) return $('fn-new').focus(); const f = { id: uid(), on: true, name, date: '', place: '' }; W.fn.push(f); sel.add(f.id); $('fn-new').value = ''; save(); draw(); };
  $('who').oninput = () => { W.who = str($('who').value, 80); save(); links(); };
  /* only the links change: drawing the list again while a finger is on it would lose the tap */
  function links() { const m = new Map(W.guests.map((g) => [g.id, g])); $('list').querySelectorAll('[data-i]').forEach((a) => { a.href = EDU.waLink(message(m.get(a.dataset.i))); }); }

  /* ---------- guests ---------- */
  const keep = (name) => { before = JSON.stringify(W); gone = name; };
  function form(g) { edit = g ? g.id : null; $('g-name').value = g ? g.name : ''; $('g-n').value = g ? g.n : 2; if (g) { $('g-side').value = g.side; sel = new Set(g.to); } $('form-h').textContent = t(g ? 'edit_g' : 'add_g'); $('btn-add').textContent = t(g ? 'save' : 'add'); $('btn-cancel').hidden = !g; $('err').hidden = true; chips(); }
  $('btn-cancel').onclick = () => { sel = new Set(on().map((f) => f.id)); form(null); };
  $('g-form').onsubmit = (e) => {
    e.preventDefault(); const name = str($('g-name').value, 60); if (!name) { $('err').textContent = t('err_name'); $('err').hidden = false; return $('g-name').focus(); }
    const g = W.guests.find((x) => x.id === edit), data = { name, n: count($('g-n').value), side: $('g-side').value, to: W.fn.filter((f) => sel.has(f.id)).map((f) => f.id) };
    if (g) { Object.assign(g, data); sel = new Set(on().map((f) => f.id)); } else W.guests.push(Object.assign({ id: uid(), r: 0 }, data)); before = null; $('q').value = ''; save(); form(null); draw(); if (!g) $('g-name').focus();
  };
  /* "Sharma family 4" or "Sharma family, 4": one entry per line */
  function many(text) { return text.split(/\r?\n/).map((l) => { const w = west(l).trim(), e = w.match(/^(.*?)[\s,;:\-–|]*(\d*)$/), m = /^\d{1,3}$/.test(e[2]) ? e : w.match(/^(.*?)[\s,;:\-–|]*$/), name = str(l.trim().slice(0, m[1].length), 60); return name ? { name, n: m[2] ? count(m[2]) : 1 } : null; }).filter(Boolean).slice(0, 2000); }
  $('btn-many').onclick = () => { const L = many($('many').value); if (!L.length) return $('many').focus(); keep(''); const to = W.fn.filter((f) => sel.has(f.id)).map((f) => f.id); L.forEach((x) => W.guests.push({ id: uid(), name: x.name, n: x.n, side: $('g-side').value, to: to.slice(), r: 0 })); before = null; $('many').value = ''; $('many-box').open = false; save(); draw(); EDU.toast(t('add') + ': ' + L.length); };
  function message(g) { return [t('msg', { name: g.name, who: W.who }), ...on().filter((f) => g.to.includes(f.id)).map((f) => '• ' + fname(f) + (f.date || f.place ? ': ' + [f.date && nice(f.date), f.place].filter(Boolean).join(', ') : ''))].join('\n'); }
  function found() { const w = low($('q').value).split(/\s+/).filter(Boolean), f = $('f-pick').value, r = $('r-pick').value; return W.guests.filter((g) => (!f || g.to.includes(f)) && (r === '' || g.r === +r) && w.every((k) => low(g.name).includes(k))).sort(byName); }
  function drawGuests() {
    const L = found(), F = on(); $('tools').hidden = !W.guests.length; $('empty').textContent = t(W.guests.length ? 'no_match' : 'no_g'); $('empty').hidden = !!L.length;
    const row = (name, list, own) => el('tr', {}, el('th', { scope: 'row', class: own ? 'no-i18n' : '', text: name }), ...[people(list, 1), people(list, 0), people(list)].map((n, i) => el('td', { class: i ? '' : 'big', text: String(n) })));
    $('sum').hidden = !W.guests.length; $('sum').replaceChildren(el('thead', {}, el('tr', {}, el('td'), el('th', { scope: 'col', text: t('r1') }), el('th', { scope: 'col', text: t('r0') }), el('th', { scope: 'col', text: t('total') }))), el('tbody', {}, row(t('all_events'), W.guests), ...F.map((f) => row(fname(f), chosen(f.id), f.name))));
    $('shown').textContent = L.length ? t('tab_g') + ': ' + L.length + ' · ' + t('tot_p') + ': ' + people(L) : '';
    $('list').replaceChildren(...L.map((g) => {
      const s = el('select', { 'data-r': g.id }, ...R.map((k, i) => el('option', { value: i, text: t(k) }))); s.value = g.r; s.className = 'r' + g.r; s.setAttribute('aria-label', g.name); s.onchange = () => { g.r = +s.value; save(); drawGuests(); const n = $('list').querySelector('[data-r="' + g.id + '"]'); if (n) n.focus(); };
      const go = el('a', { class: 'btn', target: '_blank', rel: 'noopener', href: EDU.waLink(message(g)), text: t('invite'), 'data-i': g.id }); go.onclick = (e) => { if (W.who) return; e.preventDefault(); EDU.toast(t('who_l')); $('who').focus(); };
      const ed = el('button', { class: 'btn', type: 'button', text: t('edit'), 'data-e': g.id }), rm = el('button', { class: 'btn', type: 'button', text: t('delete'), 'data-x': g.id }); [[go, 'invite'], [ed, 'edit'], [rm, 'delete']].forEach(([b, k]) => b.setAttribute('aria-label', t(k) + ': ' + g.name));
      ed.onclick = () => { form(g); $('g-form').scrollIntoView({ block: 'center' }); $('g-name').focus({ preventScroll: true }); }; rm.onclick = () => { keep(g.name); W.guests = W.guests.filter((x) => x !== g); if (edit === g.id) form(null); save(); draw(); };
      const to = F.filter((f) => g.to.includes(f.id)).map(fname).join(', ');
      return el('li', {}, el('div', { class: 'gi' }, el('p', {}, el('b', { class: 'no-i18n', text: g.name }), ' ', el('span', { class: 'n', text: '× ' + g.n })), el('p', { class: 'muted', text: [g.side && side(g.side), F.length > 1 && to].filter(Boolean).join(' · ') })), s, el('div', { class: 'acts' }, go, ed, rm));
    }));
  }
  ['q', 'f-pick', 'r-pick'].forEach((i) => { $(i).oninput = drawGuests; });

  /* ---------- budget: a price that is not fixed yet counts as planned; more paid than the price counts as paid ---------- */
  const price = (i) => Math.max(i.cost === '' ? i.plan || 0 : i.cost, i.paid || 0), sum = (f) => W.items.reduce((a, i) => a + f(i), 0);
  function totals() {
    const all = sum(price), paid = sum((i) => i.paid || 0), box = (k, v, cls) => el('div', { class: cls || '' }, el('span', { class: 'muted', text: t(k) }), el('b', { text: rs(v) }));
    $('b-sum').replaceChildren(box('total', all), box('paid', paid), box('due', all - paid, 'due'));
    const T = W.total || 0, left = T - all; $('b-left').hidden = !T; $('b-left').textContent = left < 0 ? t('over_n', { amt: rs(-left) }) : t('left_n', { amt: rs(left) }); $('b-left').className = 'left' + (left < 0 ? ' over' : '');
    $('bar').hidden = !T; const m = Math.max(T, all) || 1; $('bar-p').style.width = 100 * paid / m + '%'; $('bar-d').style.width = 100 * (all - paid) / m + '%';
    W.items.forEach((i) => { const d = $('items').querySelector('[data-due="' + i.id + '"]'); if (d) d.textContent = price(i) ? t('due') + ': ' + rs(price(i) - (i.paid || 0)) : ''; });
  }
  function box(i, k) { const n = el('input', { type: 'text', inputmode: 'decimal', maxlength: 16, value: plain(i[k]), autocomplete: 'off', 'data-m': i.id + '-' + k }); n.oninput = () => { i[k] = money(n.value); save(); totals(); }; n.onchange = () => { n.value = plain(i[k]); }; return el('label', { class: 'field' }, el('span', { text: t(k) }), n); }
  function drawBudget() {
    $('items').replaceChildren(...W.items.map((i) => { const x = el('button', { class: 'btn', type: 'button', text: t('delete'), 'data-bx': i.id }); x.setAttribute('aria-label', t('delete') + ': ' + iname(i)); x.onclick = () => { keep(iname(i)); W.items = W.items.filter((y) => y !== i); save(); draw(); }; return el('li', {}, el('div', { class: 'row spread' }, el('b', { class: i.name ? 'no-i18n' : '', text: iname(i) }), x), el('div', { class: 'three' }, box(i, 'plan'), box(i, 'cost'), box(i, 'paid')), el('p', { class: 'muted', 'data-due': i.id })); }));
    $('b-total').value = plain(W.total); totals();
  }
  $('b-total').oninput = () => { W.total = money($('b-total').value); save(); totals(); }; $('b-total').onchange = () => { $('b-total').value = plain(W.total); };
  $('i-form').onsubmit = (e) => { e.preventDefault(); const name = str($('i-new').value, 50); if (!name) return $('i-new').focus(); const id = uid(); W.items.push({ id, h: '', name, plan: '', cost: '', paid: '' }); $('i-new').value = ''; save(); drawBudget(); $('items').querySelector('[data-m="' + id + '-plan"]').focus(); };

  /* ---------- print, CSV, backup ---------- */
  function paper() {
    const f = W.fn.find((x) => x.id === $('f-pick').value), table = (head, rows, foot) => el('table', { class: 'pt' }, el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { text: h })))), el('tbody', {}, ...rows.map((r) => el('tr', {}, ...r.map((c) => el('td', { text: c }))))), el('tfoot', {}, el('tr', {}, ...foot.map((c) => el('td', { text: c })))));
    const h = el('h1', { text: [W.who || t('app_title'), tab === 'g' ? (f ? fname(f) : t('tab_g')) : t('tab_b')].join(' · ') }), L = found();
    if (tab === 'g') $('paper').replaceChildren(h, el('p', { text: f ? [f.date && nice(f.date), f.place].filter(Boolean).join(', ') : '' }), table(['☐', t('g_name'), t('tot_p'), t('side_l'), ''], L.map((g) => ['☐', g.name, String(g.n), g.side ? side(g.side) : '', t(R[g.r])]), ['', t('total'), String(people(L)), '', t('r1') + ': ' + people(L, 1)]));
    else { const rows = W.items.filter((i) => price(i)); $('paper').replaceChildren(h, table(['', t('plan'), t('cost'), t('paid'), t('due')], rows.map((i) => [iname(i), i.plan === '' ? '' : rs(i.plan), i.cost === '' ? '' : rs(i.cost), i.paid === '' ? '' : rs(i.paid), rs(price(i) - (i.paid || 0))]), [t('total'), '', rs(sum(price)), rs(sum((i) => i.paid || 0)), rs(sum(price) - sum((i) => i.paid || 0))])); }
  }
  addEventListener('beforeprint', paper); $('btn-print').onclick = () => { paper(); window.print(); };
  $('btn-csv').onclick = () => { const F = on(); EDU.download('wedding-guests.csv', EDU.csv.stringify([[t('g_name'), t('tot_p'), t('side_l'), '', ...F.map(fname)]].concat(found().map((g) => [g.name, g.n, g.side ? side(g.side) : '', t(R[g.r]), ...F.map((f) => (g.to.includes(f.id) ? g.n : ''))]))), 'text/csv'); };
  $('btn-backup').onclick = () => EDU.download('wedding-backup.json', JSON.stringify({ app: 'wedding-planner', v: 1, plan: W }), 'application/json');
  $('file').onchange = async () => {
    const f = $('file').files[0]; let x = null; try { x = f && f.size < 5e6 ? JSON.parse((await f.text()).replace(/^\uFEFF/, '')) : null; } catch (e) { x = null; } $('file').value = ''; if (!f) return; if (!x || x.app !== 'wedding-planner' || !x.plan) return EDU.toast(t('restore_bad'), 5000);
    const use = () => { before = null; W = clean(x.plan); sel = new Set(on().map((i) => i.id)); save(); form(null); $('who').value = W.who; draw(); }; if (!W.guests.length && !sum(price)) return use();
    const yes = el('button', { class: 'btn btn-primary', type: 'button', id: 'yes', text: t('yes') }), no = el('button', { class: 'btn', type: 'button', text: t('cancel') }), close = EDU.modal(el('div', { class: 'stack' }, el('p', { text: t('confirm_restore') }), el('div', { class: 'row' }, yes, no)), { title: t('restore') }); yes.onclick = () => { close(); use(); }; no.onclick = () => close();
  };

  /* ---------- page ---------- */
  $('btn-undo').onclick = () => { if (!before) return; W = clean(JSON.parse(before)); before = null; sel = new Set(on().map((f) => f.id)); save(); form(null); draw(); };
  document.querySelectorAll('.md').forEach((b) => { b.onclick = () => { tab = b.dataset.t; draw(); }; });
  function draw() {
    document.querySelectorAll('.md').forEach((b) => { const y = b.dataset.t === tab; b.setAttribute('aria-pressed', String(y)); b.classList.toggle('btn-primary', y); }); $('p-g').hidden = tab !== 'g'; $('p-b').hidden = tab !== 'b'; $('btn-csv').hidden = tab !== 'g';
    $('undo').hidden = !before; $('undo-t').textContent = before ? t('removed', { name: gone }) : ''; drawFn(); drawGuests(); drawBudget();
  }
  function words() { const s = $('g-side').value, r = $('r-pick').value; $('g-side').replaceChildren(...['', 'b', 'g'].map((v) => el('option', { value: v, text: side(v) }))); $('g-side').value = s; $('r-pick').replaceChildren(el('option', { value: '', text: t('all') }), ...R.map((k, i) => el('option', { value: i, text: t(k) }))); $('r-pick').value = r; $('who').placeholder = t('who_ph'); $('form-h').textContent = t(edit ? 'edit_g' : 'add_g'); $('btn-add').textContent = t(edit ? 'save' : 'add'); draw(); }
  $('who').value = W.who; $('g-n').value = 2; EDU.onLang(words); words(); $('g-side').value = ''; $('r-pick').value = '';
  window.__appTest = { w: () => W, many, message, money, west };
})();
