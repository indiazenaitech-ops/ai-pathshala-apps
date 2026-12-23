/* Kitchen Cups to Grams (apps/kitchen-measures): one ingredient, a whole recipe for more or fewer people, and oven heat. Kept on this device only. */
(function () {
  'use strict';
  const K = window.KITCHEN, store = EDU.store('kitchen-measures'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'kitchen-measures', title: 'app_title', waKey: 'shell_wa_tool' });
  const s0 = store.get('s', null), o = s0 && typeof s0 === 'object' ? s0 : {}, str = (v, n, d) => (typeof v === 'string' ? v.slice(0, n) : d), pick = (v, list, d) => (list.includes(v) ? v : d), RU = [...K.UNITS, 'pc'];
  const row = (r) => ({ i: pick(r && r.i, [...K.ING, 'other'], 'maida'), a: str(r && r.a, 10, ''), u: pick(r && r.u, RU, 'cup'), n: str(r && r.n, 40, '') });
  const S = { mode: pick(o.mode, ['one', 'rec', 'oven'], 'one'), i: pick(o.i, K.ING, 'maida'), a: str(o.a, 10, '1'), u: pick(o.u, K.UNITS, 'cup'), cup: pick(o.cup, K.CUPS, 240), from: str(o.from, 6, '4'), to: str(o.to, 6, '6'), rows: (Array.isArray(o.rows) ? o.rows : [{ i: 'maida', a: '2', u: 'cup' }, { i: 'sugar', a: '1', u: 'cup' }, { i: 'butter', a: '100', u: 'g' }]).slice(0, 60).map(row), h: str(o.h, 6, '180'), hu: pick(o.hu, ['c', 'f', 'gas'], 'c') };
  const keep = () => store.set('s', S), iso = (x) => '\u2066' + x + '\u2069', uname = (u) => (u === 'kat' ? t('u_kat') + ' (' + iso(K.KATORI + ' ml') + ')' : t('u_' + u)), weight = (g) => (g >= 1000 ? iso(Math.round(g / 10) / 100) + ' ' + t('u_kg') : iso(K.grams(g)) + ' ' + t('u_g'));
  const options = (sel, list, v) => { sel.replaceChildren(...list.map(([k, s]) => el('option', { value: k, text: s }))); sel.value = v; };
  const frac = (n) => iso(K.nice(n).replace(' ', '\u2002')), many = (n, u) => frac(n) + ' ' + t(u === 'cup' && !['1', '1/8', '1/4', '1/3', '1/2', '2/3', '3/4'].includes(K.nice(n)) ? 'u_cups' : 'u_' + u);

  function one() {
    const n = K.parse(S.a), r = n && K.weigh(S.i, n, S.u, S.cup); $('one-bad').hidden = !!r; $('one-out').hidden = !r; if (!r) return;
    const L = [['cup', S.cup], ['kat', K.KATORI], ['tbsp', 15], ['tsp', 5]].filter(([u, ml]) => u !== S.u && r.ml / ml >= 0.115 && (u !== 'tsp' || r.ml <= 60) && (u !== 'tbsp' || r.ml <= 300)).map(([u, ml]) => [uname(u), frac(r.ml / ml)]); if (S.u !== 'ml') L.push([t('u_ml'), iso(K.grams(r.ml))]);
    const byWeight = S.u === 'g' || S.u === 'kg', big = byWeight ? many(r.ml / S.cup >= 0.115 ? r.ml / S.cup : K.spoon(r.ml, S.cup)[1], r.ml / S.cup >= 0.115 ? 'cup' : K.spoon(r.ml, S.cup)[0]) : weight(r.g); $('one-name').textContent = t('i_' + S.i); $('one-big').textContent = t('about', { a: big }); $('one-list').replaceChildren(...L.map(([a, b]) => el('div', {}, el('dt', { text: a }), el('dd', { text: b }))));
  }
  /* one line of the recipe in its new size: [name, amount, weight] */
  function scaled(x, f) {
    const n = K.parse(x.a), name = x.i === 'other' ? x.n.trim() : t('i_' + x.i); if (!n || !name) return null; if (x.i === 'other') { const g = x.u === 'g' || x.u === 'ml'; return [name, g ? iso(K.grams(n * f)) + ' ' + t('u_' + x.u) : many(n * f, x.u), '']; }
    if (x.u === 'pc') return [name, many(n * f, 'pc'), '']; const r = K.weigh(x.i, n * f, x.u, S.cup), [u, q] = K.spoon(r.ml, S.cup); return [name, many(q, u), weight(r.g)];
  }
  const result = () => { const a = K.parse(S.from), b = K.parse(S.to); return a && b ? S.rows.map((x) => scaled(x, b / a)).filter(Boolean) : null; };
  function rec() { const R = result(), ok = R && R.length > 0; $('rec-bad').hidden = !!ok; $('rec-out').hidden = !ok; $('acts').hidden = !ok; if (!ok) return; $('rec-h').textContent = t('new_h', { n: iso(S.to.trim()) }); $('rec-list').replaceChildren(...R.map(([n, a, w]) => el('li', {}, el('span', { class: 'no-i18n', text: n }), el('span', {}, el('b', { text: a }), w ? el('span', { class: 'muted', text: ' · ' + w }) : '')))); $('wa').href = EDU.waLink(text(R)); }
  const text = (R) => t('new_h', { n: iso(S.to.trim()) }) + '\n' + R.map(([n, a, w]) => n + ': ' + a + (w ? ' (' + w + ')' : '')).join('\n');
  function rows() {
    $('rows').replaceChildren(...S.rows.map((x, k) => {
      const i = el('select', { 'aria-label': t('ing') + ' ' + (k + 1) }), a = el('input', { type: 'text', maxlength: '10', autocomplete: 'off', placeholder: '1 1/2', 'aria-label': t('amt') + ' ' + (k + 1) }), u = el('select', { 'aria-label': t('unit') + ' ' + (k + 1) }), n = el('input', { type: 'text', class: 'nm', maxlength: '40', autocomplete: 'off', placeholder: t('oname'), 'aria-label': t('oname') + ' ' + (k + 1) }), b = el('button', { class: 'btn', type: 'button', 'aria-label': t('delete') + ' ' + (k + 1), text: '✕' });
      options(i, names(true), x.i); options(u, RU.map((c) => [c, uname(c)]), x.u); a.value = x.a; n.value = x.n; n.hidden = x.i !== 'other'; const go = () => { keep(); rec(); };
      i.onchange = () => { x.i = i.value; n.hidden = x.i !== 'other'; go(); if (!n.hidden) n.focus(); }; u.onchange = () => { x.u = u.value; go(); }; a.oninput = () => { x.a = a.value; go(); }; n.oninput = () => { x.n = n.value; go(); }; b.onclick = () => { S.rows.splice(k, 1); go(); rows(); $('add').focus({ preventScroll: true }); }; return el('div', { class: 'line' }, i, b, n, a, u);
    }));
  }
  function names(other) { const L = K.ING.map((i) => [i, t('i_' + i)]).sort((a, b) => a[1].localeCompare(b[1], EDU.lang)); return other ? [...L, ['other', t('other')]] : L; }
  function oven() {
    const n = K.parse(S.h), r = n && K.oven(n, S.hu); $('oven-bad').hidden = !!r; $('oven-out').hidden = !r; if (!r) return; $('oven-level').textContent = t('o_' + r.level);
    $('oven-list').replaceChildren(...[['°C', r.c], ['°F', r.f], [t('u_gas'), r.gas || '—'], [t('fan'), r.fan + ' °C']].map(([a, b]) => el('div', {}, el('dt', { text: a }), el('dd', { text: iso(b) }))));
  }
  function draw() { document.querySelectorAll('[data-j]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.j === S.mode))); ['one', 'rec', 'oven'].forEach((m) => { $('s-' + m).hidden = m !== S.mode; }); $('w-cup').hidden = $('note').hidden = S.mode === 'oven'; ({ one, rec, oven })[S.mode](); }
  document.querySelectorAll('[data-j]').forEach((b) => { b.onclick = () => { S.mode = b.dataset.j; keep(); draw(); }; });
  [['f-i', 'i'], ['f-a', 'a'], ['f-u', 'u'], ['f-from', 'from'], ['f-to', 'to'], ['f-h', 'h'], ['f-hu', 'hu'], ['f-cup', 'cup']].forEach(([id, k]) => { const f = $(id); f.value = S[k]; f[f.tagName === 'SELECT' ? 'onchange' : 'oninput'] = () => { S[k] = k === 'cup' ? Number(f.value) : f.value; keep(); draw(); }; });
  $('add').onclick = () => { if (S.rows.length >= 60) return; S.rows.push(row({ i: 'maida', u: 'cup' })); keep(); rows(); const l = $('rows').lastChild; if (l) l.querySelector('select').focus(); }; $('copy').onclick = () => EDU.copy(text(result() || [])); $('print').onclick = () => window.print();
  function words() { options($('f-i'), names(), S.i); options($('f-u'), K.UNITS.map((u) => [u, uname(u)]), S.u); options($('f-cup'), K.CUPS.map((n) => [n, iso(n + ' ml')]), S.cup); options($('f-hu'), [['c', '°C'], ['f', '°F'], ['gas', t('u_gas')]], S.hu); rows(); draw(); }
  EDU.onLang(words); words(); window.__appTest = { s: () => S };
})();
