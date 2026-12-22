/* Score Sheet (apps/score-sheet): points for rummy and any other card or board game. Points only, never money.
   The sums are in engine.js. Everything stays on this device (EDU.store('score-sheet')). */
(function () {
  'use strict';
  const E = window.ScoreEngine, store = EDU.store('score-sheet'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'score-sheet', title: 'app_title', waKey: 'shell_wa_tool' });
  const KIND = { k101: { low: true, limit: 101, drop: [20, 40, 80] }, k201: { low: true, limit: 201, drop: [25, 50, 80] }, k_high: { low: false, limit: 0 }, k_low: { low: true, limit: 0 } }, MAXP = 12, BIG = 99999;
  const int = (v) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(-BIG, Math.min(BIG, n)) : 0; }, copyOf = (x) => JSON.parse(JSON.stringify(x)), uid = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function clean(x) {
    const o = x && typeof x === 'object' ? x : {}, P = (Array.isArray(o.people) ? o.people : []).filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.name.trim()).slice(0, MAXP).map((p) => ({ id: p.id, name: p.name.slice(0, 30), won: p.won > 0 ? Math.round(p.won) : 0 })), has = (id) => P.some((p) => p.id === id);
    const g = o.game, ok = g && Array.isArray(g.ids) && g.ids.length > 1 && g.ids.every(has) && Array.isArray(g.rounds);
    return { people: P, kind: KIND[o.kind] ? o.kind : 'k101', limit: o.limit > 0 ? int(o.limit) : 0, game: ok ? { ids: g.ids, low: !!g.low, limit: g.limit > 0 ? int(g.limit) : 0, drop: Array.isArray(g.drop) ? g.drop.map(int).slice(0, 3) : null, done: !!g.done, rounds: g.rounds.filter((r) => r && typeof r === 'object').map((r) => Object.fromEntries(g.ids.filter((id) => Number.isFinite(r[id])).map((id) => [id, int(r[id])]))) } : null,
      old: (Array.isArray(o.old) ? o.old : []).filter((h) => h && typeof h.d === 'string' && Array.isArray(h.w) && Array.isArray(h.s)).slice(0, 30).map((h) => ({ d: h.d.slice(0, 10), w: h.w.map(String), s: h.s.filter(Array.isArray).map((a) => [String(a[0]), int(a[1])]) })) };
  }
  let D = clean(store.get('data', null)), before = null, said = '', edit = -1;
  const save = () => store.set('data', D), name = (id) => (D.people.find((p) => p.id === id) || { name: '' }).name, keep = (m) => { before = copyOf(D); said = m; };
  const err = (id, k) => { $(id).textContent = k ? t(k) : ''; $(id).hidden = !k; };

  /* ---------- before the game ---------- */
  function setup() {
    $('people').replaceChildren(...D.people.map((p, i) => el('li', {}, el('span', { class: 'no-i18n nm', text: p.name }), ...[['↑', 'up', i > 0], ['✕', 'del', true]].map(([s, a, on]) => { const b = el('button', { type: 'button', class: 'btn', 'data-a': a, 'data-id': p.id, text: s, 'aria-label': t(a === 'up' ? 'move_up' : 'delete') + ': ' + p.name }); b.disabled = !on; return b; }))));
    $('kinds').replaceChildren(...Object.keys(KIND).map((k) => { const b = el('button', { type: 'button', class: 'btn', 'data-k': k, text: t(k) }); b.setAttribute('aria-pressed', String(k === D.kind)); return b; }));
    const k = KIND[D.kind]; $('limit-box').hidden = !!k.drop; $('limit-l').textContent = t(k.low ? 'limit_low' : 'limit_high'); $('f-limit').value = D.limit || ''; $('btn-ex').hidden = D.people.length > 0;
  }
  function add(text) {
    const a = text.split(/[,;\n،]+/).map((s) => s.replace(/\s+/g, ' ').trim().slice(0, 30)).filter(Boolean); if (!a.length) { err('p-err', 'err_name'); return $('f-names').focus(); }
    a.slice(0, MAXP - D.people.length).forEach((n) => D.people.push({ id: uid(), name: n, won: 0 })); before = null; err('p-err'); $('f-names').value = ''; save(); setup(); draw();
  }
  $('p-form').onsubmit = (e) => { e.preventDefault(); add($('f-names').value); }; $('btn-ex').onclick = () => add('Asha, Imran, John, Meena');
  $('people').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const i = D.people.findIndex((p) => p.id === b.dataset.id); if (b.dataset.a === 'up') { before = null; D.people.splice(i - 1, 0, D.people.splice(i, 1)[0]); } else { keep(t('deleted', { name: D.people[i].name })); D.people.splice(i, 1); } save(); setup(); draw(); };
  $('kinds').onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; D.kind = b.dataset.k; save(); setup(); $('kinds').querySelector(`[data-k="${D.kind}"]`).focus(); };
  $('f-limit').onchange = () => { D.limit = Math.max(0, int($('f-limit').value)); $('f-limit').value = D.limit || ''; save(); };
  function start() { const k = KIND[D.kind]; D.game = { ids: D.people.map((p) => p.id), low: k.low, limit: k.drop ? k.limit : D.limit, drop: k.drop || null, done: false, rounds: [] }; edit = -1; before = null; save(); draw(); scrollTo(0, 0); const i = $('entry').querySelector('input'); if (i) i.focus({ preventScroll: true }); }
  $('btn-start').onclick = () => { err('p-err'); if (D.people.length < 2) { err('p-err', 'err_two'); return $('f-names').focus(); } start(); };

  /* ---------- the game ---------- */
  function draw() {
    const g = D.game; $('setup').hidden = !!g; $('game').hidden = !g; $('undo').hidden = !before; $('undo-t').textContent = said; past(); if (!g) return;
    const s = E.status(g), over = s.ended || g.done; if (edit >= g.rounds.length) edit = -1;
    $('g-kind').textContent = g.drop ? t(g.limit === 201 ? 'k201' : 'k101') : t(g.low ? 'k_low' : 'k_high') + (g.limit ? ' · ' + t(g.low ? 'out_at' : 'first_to', { n: g.limit }) : '');
    $('win').hidden = !over; if (over) { $('win-h').textContent = s.lead.length > 1 ? '🤝 ' + t('tie', { names: s.lead.map(name).join(', ') }) : '🏆 ' + t('win_text', { name: name(s.lead[0]) }); }
    $('cards').replaceChildren(...(over ? s.order : g.ids).map((id) => { const lead = g.rounds.length > 0 && s.lead.includes(id), out = s.outAt[id] !== undefined && !(over && lead); return el('div', { class: 'pl' + (out ? ' out' : '') + (lead ? ' lead' : '') }, el('span', { class: 'nm no-i18n', text: (lead ? '⭐ ' : '') + name(id) }), el('b', { text: s.total[id] }), el('small', { text: out ? t('out_l') : !over && s.dealer === id ? t('dealer_l') : '\u00a0' })); }));
    $('entry').hidden = over && edit < 0; if (!$('entry').hidden) entry(g, s);
    $('btn-finish').hidden = over || !g.rounds.length; $('btn-quit').textContent = t(over ? 'new_people' : 'stop_g'); $('btn-again').hidden = !over; $('btn-share').hidden = !g.rounds.length;
    $('all').hidden = !g.rounds.length; if (g.rounds.length) table(g, s);
  }
  function entry(g, s) {
    const r = edit >= 0 ? g.rounds[edit] : {}, ids = edit >= 0 ? g.ids.filter((id) => s.outAt[id] === undefined || s.outAt[id] >= edit) : s.inn;
    $('entry-h').textContent = t('round_n', { n: (edit >= 0 ? edit : g.rounds.length) + 1 }); $('btn-cancel').hidden = $('btn-del').hidden = edit < 0; err('e-err');
    $('rows').replaceChildren(...ids.map((id) => {
      const i = el('input', { type: 'text', inputmode: 'numeric', maxlength: 6, autocomplete: 'off', placeholder: '0', 'data-id': id, 'aria-label': name(id) }), pm = el('button', { type: 'button', class: 'btn pm', text: '±', 'aria-label': t('neg') + ': ' + name(id) }); i.value = Number.isFinite(r[id]) ? r[id] : '';
      pm.onclick = () => { const v = i.value.trim(); i.value = v.startsWith('-') ? v.slice(1) : '-' + v; i.focus(); };
      const q = (g.drop || []).map((n, k) => { const b = el('button', { type: 'button', class: 'btn', text: n, 'aria-label': name(id) + ': ' + t(['drop1', 'drop2', 'full'][k]) + ', ' + n }); b.onclick = () => { i.value = n; }; return b; });
      return el('div', { class: 'er' }, el('label', { class: 'nm no-i18n', text: name(id), for: 'e-' + id }), el('div', { class: 'q' }, ...(q.length ? q : [pm]), i));
    })); [...$('rows').querySelectorAll('input')].forEach((i) => { i.id = 'e-' + i.dataset.id; }); $('drop-l').hidden = !g.drop; if (g.drop) $('drop-l').textContent = [['drop1', 0], ['drop2', 1], ['full', 2]].map(([k, n]) => t(k) + ' ' + g.drop[n]).join(' · ');
  }
  /* once a game has a winner it counts for the tally, and only once */
  function tally(sign) { const s = E.status(D.game), ids = s.lead; D.people.forEach((p) => { if (ids.includes(p.id)) p.won = Math.max(0, p.won + sign); }); if (sign > 0) { const d = new Date(), z = (n) => String(n).padStart(2, '0'); D.old.unshift({ d: z(d.getDate()) + '-' + z(d.getMonth() + 1) + '-' + d.getFullYear(), w: ids.map(name), s: s.order.map((id) => [name(id), s.total[id]]) }); D.old = D.old.slice(0, 30); } else D.old.shift(); }
  const isOver = () => !!D.game && (D.game.done || E.status(D.game).ended);
  function change(fn) { const was = isOver(); if (was) tally(-1); fn(); if (isOver()) tally(1); save(); }
  $('entry').onsubmit = (e) => {
    e.preventDefault(); const r = {}; let some = false, bad = null; $('rows').querySelectorAll('input').forEach((i) => { const v = i.value.trim().replace(/[−–]/, '-').replace(/^\+/, ''); if (v && !/^-?\d{1,5}$/.test(v)) bad = bad || i; if (v) some = true; r[i.dataset.id] = int(v || 0); });
    if (bad || !some) { err('e-err', 'err_pts'); return (bad || $('rows').querySelector('input')).focus(); }
    const at = edit; edit = -1; change(() => { if (at >= 0) D.game.rounds[at] = r; else D.game.rounds.push(r); }); before = null; draw(); if (isOver()) $('win').scrollIntoView({ block: 'center' }); else $('rows').querySelector('input').focus({ preventScroll: true });
  };
  $('btn-cancel').onclick = () => { edit = -1; draw(); }; $('btn-del').onclick = () => { keep(t('deleted', { name: t('round_n', { n: edit + 1 }) })); const at = edit; edit = -1; change(() => D.game.rounds.splice(at, 1)); draw(); };
  function table(g, s) {
    $('tb').replaceChildren(el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: '#' }), ...g.ids.map((id) => el('th', { scope: 'col', class: 'no-i18n', text: name(id) })))),
      el('tbody', {}, ...g.rounds.map((r, i) => { const b = el('button', { type: 'button', class: 'btn', 'data-r': i, text: (i + 1) + ' ✎', 'aria-label': t('edit') + ': ' + t('round_n', { n: i + 1 }) }); return el('tr', {}, el('th', { scope: 'row', class: 'ed' }, b), ...g.ids.map((id) => el('td', { text: s.outAt[id] !== undefined && s.outAt[id] < i ? '' : r[id] || 0 }))); })),
      el('tfoot', {}, el('tr', {}, el('th', { scope: 'row', text: t('total') }), ...g.ids.map((id) => el('td', { text: s.total[id] })))));
  }
  $('tb').onclick = (e) => { const b = e.target.closest('[data-r]'); if (!b) return; edit = +b.dataset.r; draw(); $('entry').scrollIntoView({ block: 'center' }); $('rows').querySelector('input').focus({ preventScroll: true }); };
  $('btn-finish').onclick = () => { keep(t('finish')); change(() => { D.game.done = true; }); draw(); $('win').scrollIntoView({ block: 'center' }); };
  $('btn-again').onclick = () => { D.people.push(D.people.shift()); /* the next person deals first */ start(); setup(); };
  $('btn-quit').onclick = () => { keep(t('stop_g')); if (isOver()) before = null; D.game = null; edit = -1; save(); setup(); draw(); };
  $('btn-undo').onclick = () => { if (!before) return; D = before; before = null; edit = -1; save(); setup(); draw(); };
  const result = () => { const g = D.game, s = E.status(g), over = isOver(); return ['*' + t('app_title') + '* · ' + $('g-kind').textContent, ...(over ? [$('win-h').textContent] : []), ...s.order.map((id, i) => (i + 1) + '. ' + name(id) + ': ' + s.total[id] + (s.outAt[id] !== undefined ? ' (' + t('out_l') + ')' : '')), t('round_n', { n: g.rounds.length })].join('\n'); };
  $('btn-share').onclick = () => EDU.copy(result());

  /* ---------- earlier games ---------- */
  function past() {
    $('past').hidden = !D.old.length; if (!D.old.length) return;
    $('won').replaceChildren(...[...D.people].filter((p) => p.won).sort((a, b) => b.won - a.won).map((p) => el('span', { class: 'chip' }, el('span', { class: 'no-i18n', text: p.name }), el('b', { text: ' ' + p.won }))));
    $('old').replaceChildren(...D.old.map((h) => el('li', {}, el('b', { class: 'no-i18n', text: '🏆 ' + h.w.join(', ') }), el('span', { class: 'muted no-i18n', text: ' · ' + h.d }), el('div', { class: 'no-i18n', text: h.s.map(([n, p]) => n + ' ' + p).join(' · ') }))));
  }
  $('btn-clear').onclick = () => { keep(t('cleared')); D.old = []; D.people.forEach((p) => { p.won = 0; }); save(); draw(); };
  EDU.onLang(() => { before = null; setup(); draw(); }); setup(); draw();
  window.__appTest = { state: () => copyOf(D), result };
})();
