/* Paint, Tile & Cement Calculator (apps/home-materials). Sizes, prices and the list stay on this device (EDU.store('home-materials')). */
(function () {
  'use strict';
  const H = window.HOMEMAT, store = EDU.store('home-materials'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), JOBS = ['paint', 'tiles', 'wall', 'plaster', 'slab'];
  EDU.init({ slug: 'home-materials', title: 'app_title', waKey: 'shell_wa_tool' });
  const str = (s, n) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n), ltr = (s) => '\u2066' + s + '\u2069', nf = (n, d) => new Intl.NumberFormat(EDU.tag, { maximumFractionDigits: d || 0 }).format(n), rs = (n) => ltr(EDU.cur + nf(n));
  const D0 = { job: 'paint', unit: 'ft', l: 12, w: 10, h: 10, doors: 1, wins: 1, ceil: false, cov: 130, size: '600x600', tl: 600, tw: 600, per: 4, extra: 10, brick: 'mod', full: false, wmix: 6, pt: 12, pmix: 6, both: false, st: 100, grade: '20' };
  const OPT = { size: ['300x300', '300x450', '300x600', '400x400', '600x600', '800x800', '600x1200', 'own'], wmix: [4, 5, 6], pmix: [3, 4, 5, 6], pt: [12, 15, 20], st: [100, 125, 150], grade: ['20', '15'], brick: ['mod', 'trad'], full: [false, true], unit: ['ft', 'm'] };
  const NUM = ['l', 'w', 'h', 'doors', 'wins', 'cov', 'tl', 'tw', 'per', 'extra'], BOOL = ['ceil', 'both'], num = (v) => { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) && n >= 0 && n < 1e6 ? n : 0; };
  /* a job that can be trusted, whatever was stored */
  function clean(x) { x = x && typeof x === 'object' ? x : {}; const p = {}; Object.keys(D0).forEach((k) => { p[k] = !(k in x) ? D0[k] : k === 'job' ? (JOBS.includes(x[k]) ? x[k] : 'paint') : NUM.includes(k) ? num(x[k]) : BOOL.includes(k) ? !!x[k] : OPT[k].includes(x[k]) ? x[k] : D0[k]; }); return p; }
  let P = clean(store.get('p', null)); const raw = store.get('prices', null) || {}, PR = {}; ['paint', 'tiles', 'boxes', 'bricks', 'cement', 'sand', 'chips'].forEach((k) => { PR[k] = num(raw[k]); });
  let L = (Array.isArray(store.get('list', null)) ? store.get('list', null) : []).slice(0, 100).filter((x) => x && typeof x === 'object').map((x) => ({ name: str(x.name, 40), p: clean(x.p) }));
  function work(p) {
    const f = p.unit === 'ft' ? H.FT : 1, z = p.size === 'own' ? [p.tl, p.tw] : p.size.split('x').map(Number), b = { l: p.l * f, w: p.w * f, h: p.h * f, doors: p.doors, wins: p.wins };
    return H.JOBS[p.job](Object.assign(b, { paint: { ceil: p.ceil, cov: p.cov }, tiles: { tl: z[0] / 1000, tw: z[1] / 1000, per: p.per, extra: p.extra }, wall: { brick: p.brick, full: p.full, mix: p.wmix, extra: 5 }, plaster: { t: p.pt / 1000, mix: p.pmix, both: p.both }, slab: { t: p.st / 1000, m15: p.grade === '15', extra: 5 } }[p.job]));
  }
  const Q = { paint: 'q_l', tiles: 'q_p', boxes: 'q_x', bricks: 'q_p', cement: 'q_b', sand: 'q_c', chips: 'q_c' }, amount = (i) => t(Q[i.k], { n: nf(i.n, 1) }) + (i.m3 ? ' ' + ltr('(' + nf(i.m3, 2) + '\u00a0m³)') : ''), label = (i) => t('i_' + i.k) + (i.v ? ' ' + ltr(i.v) : '');
  /* tiles are paid by the box when the box is known */
  const cost = (it) => it.reduce((s, i) => s + (i.k === 'tiles' && it.some((j) => j.k === 'boxes') ? 0 : i.n * PR[i.k]), 0);

  /* ---------- the form ---------- */
  const F = {}, sel = (k, key, list) => { const s = el('select', { id: 'f-' + k }); list.forEach(([v, x]) => s.append(el('option', { value: String(v), text: x }))); s.value = String(P[k]); s.onchange = () => { const v = OPT[k].find((o) => String(o) === s.value); if (k === 'unit') turn(v); P[k] = v; form(); draw(); }; return field(key, s); };
  const field = (key, i) => el('label', { class: 'field' + (i.id === 'f-brick' || i.id === 'f-full' ? ' long' : '') }, el('span', { text: t(key) }), i), box = (k, key) => { const i = el('input', { id: 'f-' + k, type: 'number', inputmode: 'decimal', min: '0', step: 'any' }); i.value = P[k] || (k === 'doors' || k === 'wins' ? 0 : ''); i.oninput = () => { P[k] = num(i.value); draw(); }; return field(key, i); }, tick = (k, key) => { const i = el('input', { id: 'f-' + k, type: 'checkbox' }); i.checked = P[k]; i.onchange = () => { P[k] = i.checked; draw(); }; return el('label', { class: 'tick' }, i, el('span', { text: t(key) })); };
  function turn(u) { if (u === P.unit) return; const f = u === 'm' ? H.FT : 1 / H.FT; ['l', 'w', 'h'].forEach((k) => { P[k] = Math.round(P[k] * f * 100) / 100; }); }
  const mix = (n) => [n, ltr('1 : ' + n)];
  Object.assign(F, {
    paint: () => [box('l', 'len'), box('w', 'wid'), box('h', 'hei'), box('doors', 'doors'), box('wins', 'wins'), box('cov', 'cov_l'), tick('ceil', 'ceil')],
    tiles: () => [box('l', 'len'), box('w', 'wid'), sel('size', 'tile_l', OPT.size.map((v) => [v, v === 'own' ? t('own') : ltr(v.replace('x', ' × ') + ' mm')]))].concat(P.size === 'own' ? [box('tl', 'tl_l'), box('tw', 'tw_l')] : [], [box('per', 'per_l'), box('extra', 'extra_l')]),
    wall: () => [box('l', 'len'), box('h', 'hei'), box('doors', 'doors'), box('wins', 'wins'), sel('brick', 'brick_l', [['mod', t('br_mod')], ['trad', t('br_trad')]]), sel('full', 'thick_l', [[false, t('half')], [true, t('full')]]), sel('wmix', 'mix_l', OPT.wmix.map(mix))],
    plaster: () => [box('l', 'len'), box('h', 'hei'), box('doors', 'doors'), box('wins', 'wins'), sel('pt', 'thick_l', OPT.pt.map((v) => [v, ltr(v + ' mm')])), sel('pmix', 'mix_l', OPT.pmix.map(mix)), tick('both', 'both')],
    slab: () => [box('l', 'len'), box('w', 'wid'), sel('st', 'thick_l', OPT.st.map((v) => [v, ltr(v + ' mm (' + v / 25 + '″)')])), sel('grade', 'mix_l', [['20', ltr('M20 (1 : 1.5 : 3)')], ['15', ltr('M15 (1 : 2 : 4)')]])]
  });
  function form() {
    const a = document.activeElement && document.activeElement.id; $('jobs').replaceChildren(...JOBS.map((j, i) => { const b = el('button', { type: 'button', class: 'job', 'data-j': j, 'aria-pressed': String(P.job === j) }, el('span', { 'aria-hidden': 'true', text: ['🎨', '🔲', '🧱', '🪣', '🏗️'][i] }), el('span', { text: t('j_' + j) })); b.onclick = () => { P.job = j; form(); draw(); $('jobs').querySelector('[data-j="' + j + '"]').focus({ preventScroll: true }); }; return b; }));
    $('fields').replaceChildren(sel('unit', 'unit_l', [['ft', t('ft')], ['m', t('m')]]), ...F[P.job]()); $('note').textContent = t('n_' + P.job); if (a && a.startsWith('f-') && $(a)) $(a).focus({ preventScroll: true });
  }

  /* ---------- the answer and the list ---------- */
  function sum() { const r = work(P), c = r ? cost(r.items) : 0; $('cost').textContent = c ? t('cost', { c: rs(c) }) : ''; $('cost').hidden = !c; list(); }
  function draw() {
    store.set('p', P); const r = work(P); $('bad').hidden = !!r; $('need').hidden = !r; if (!r) return; $('area').textContent = t('area', { a: nf(r.area / H.SQFT), b: nf(r.area, 1) }); const boxes = r.items.some((i) => i.k === 'boxes');
    $('rows').replaceChildren(...r.items.map((i) => { const pay = !(i.k === 'tiles' && boxes), p = el('input', { type: 'number', inputmode: 'decimal', min: '0', step: 'any', 'data-p': i.k, 'aria-label': t('i_' + i.k) + ': ' + t('price_l') }); p.value = PR[i.k] || ''; p.oninput = () => { PR[i.k] = num(p.value); store.set('prices', PR); sum(); }; return el('div', { class: 'need', 'data-k': i.k }, el('div', {}, el('span', { text: label(i) }), el('b', { text: amount(i) })), pay ? el('label', {}, el('small', { text: t('price_l') }), p) : ''); })); sum();
  }
  const title = (x) => (x.name ? x.name + ' · ' : '') + t('j_' + x.p.job), keep = () => store.set('list', L), lines = (it) => it.map((i) => label(i) + ': ' + amount(i));
  function all() { const R = L.map((x) => work(x.p)).filter(Boolean); return { it: H.total(R), c: L.reduce((s, x) => { const r = work(x.p); return s + (r ? r.items.filter((i) => i.k === 'boxes' || (i.k === 'tiles' && !r.items.some((j) => j.k === 'boxes'))).reduce((q, i) => q + i.n * PR[i.k], 0) : 0); }, 0) + H.total(R).filter((i) => i.k !== 'tiles').reduce((s, i) => s + i.n * PR[i.k], 0) }; }
  function list() {
    $('mine').hidden = !L.length; $('list').replaceChildren(...L.map((x) => { const r = work(x.p), b = el('button', { class: 'btn', type: 'button', 'aria-label': t('delete') + ': ' + title(x), text: '✕' }); b.onclick = () => { L = L.filter((y) => y !== x); keep(); list(); $(L.length ? 'btn-print' : 'name').focus({ preventScroll: true }); }; return el('li', {}, el('div', {}, el('b', { class: 'no-i18n', text: title(x) }), el('p', { class: 'muted', text: r ? lines(r.items).join(' · ') : '' })), b); }));
    const A = all(); $('all').replaceChildren(...A.it.map((i) => el('div', { class: 'sum' }, el('span', { text: label(i) }), el('b', { text: amount(i) })))); $('all-c').hidden = !A.c; $('all-c').textContent = A.c ? t('cost', { c: rs(A.c) }) : '';
    $('btn-wa').href = EDU.waLink([t('app_title'), ''].concat(L.flatMap((x) => { const r = work(x.p); return ['*' + title(x).replace(/\*/g, '') + '*'].concat(r ? lines(r.items).map((s) => '• ' + s) : [], ['']); }), [t('all_h') + ':'], lines(A.it).map((s) => '• ' + s), A.c ? [t('cost', { c: rs(A.c) })] : []).join('\n'));
  }
  $('add').onsubmit = (e) => { e.preventDefault(); if (!work(P)) return; if (L.length < 100) L.push({ name: str($('name').value, 40), p: clean(P) }); $('name').value = ''; keep(); list(); $('mine').scrollIntoView({ block: 'nearest' }); }; $('btn-print').onclick = () => window.print();
  const words = () => { form(); draw(); }; EDU.onLang(words); words(); window.__appTest = { p: () => P, r: () => work(P), all, list: () => L };
})();
