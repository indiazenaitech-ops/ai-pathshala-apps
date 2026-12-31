/* Truth or Dare (apps/truth-dare): three party card games for all ages. Names and own cards stay on this device. */
(function () {
  'use strict';
  const G = window.TRUTH, store = EDU.store('truth-dare'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'truth-dare', title: 'app_title', waKey: 'shell_wa_tool' });
  const s0 = store.get('s', null), o = s0 && typeof s0 === 'object' ? s0 : {}, arr = (v) => (Array.isArray(v) ? v : []), pick = (v, list, d) => (list.includes(v) ? v : d);
  const S = {
    mode: pick(o.mode, ['td', 'h', 'w'], 'td'), order: pick(o.order, ['turn', 'rnd'], 'turn'), at: Number.isInteger(o.at) ? o.at : 0,
    people: arr(o.people).filter((p) => p && typeof p.n === 'string' && p.n).slice(0, 20).map((p) => ({ n: p.n.slice(0, 20), p: Number.isInteger(p.p) ? p.p : 0 })),
    own: arr(o.own).filter((c) => c && typeof c.x === 'string' && c.x && (c.k === 't' || c.k === 'd')).slice(0, 100).map((c) => ({ k: c.k, x: c.x.slice(0, 140) })),
    used: {}, card: { td: '', h: '', w: '' }
  };
  ['t', 'd', 'h', 'w'].forEach((k) => { S.used[k] = arr(o.used && o.used[k]).filter((c) => G.deck(k, S.own).includes(c)); });
  Object.keys(S.card).forEach((m) => { const c = o.card && o.card[m]; if (typeof c === 'string' && (m === 'td' ? ['t', 'd'] : [m]).some((k) => G.deck(k, S.own).includes(c))) S.card[m] = c; });
  if (S.at < 0 || S.at >= S.people.length) S.at = 0;
  const keep = () => store.set('s', S), words = (c) => (c.startsWith('own:') ? c.slice(4) : t(c)), kind = (c) => (c.startsWith('own:') ? (S.own.find((x) => x.x === c.slice(4)) || { k: 't' }).k : c[0]);

  function take(k) { const r = G.draw(G.deck(k, S.own), S.used[k], Math.random); S.used[k] = r[1]; S.card[S.mode] = r[0]; EDU.stopSpeaking(); keep(); draw(); $('card').focus({ preventScroll: true }); }
  function move(point) { if (point && S.people[S.at]) S.people[S.at].p++; S.card.td = ''; S.at = G.next(S.people.length, S.at, S.order, Math.random); EDU.stopSpeaking(); keep(); draw(); $('truth').focus({ preventScroll: true }); }

  function draw() {
    const td = S.mode === 'td', c = S.card[S.mode], who = S.people[S.at];
    document.querySelectorAll('[data-j]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.j === S.mode)));
    $('head').textContent = td ? (who ? t('turn_of', { n: '\u2068' + who.n + '\u2069' }) : t('turn_any')) : t(S.mode === 'h' ? 'hand_h' : 'who_h');
    $('choose').hidden = !td || !!c; $('card').hidden = !c; $('play').hidden = !td || !c; $('more').hidden = td; $('extra').hidden = $('own-box').hidden = !td;
    if (c) { const k = kind(c); $('card').dataset.k = k; $('label').hidden = !td; $('label').textContent = td ? t(k === 't' ? 'truth' : 'dare') : ''; $('text').textContent = words(c); }
    $('people').replaceChildren(...S.people.map((p, i) => el('li', { class: td && i === S.at ? 'on' : '' }, el('span', { class: 'no-i18n', dir: 'auto', text: p.n }), el('b', { text: String(p.p) }), el('button', { type: 'button', 'aria-label': t('delete') + ': ' + p.n, text: '✕', onclick: () => { S.people.splice(i, 1); if (i < S.at) S.at--; if (S.at >= S.people.length) S.at = 0; keep(); draw(); $('f-name').focus({ preventScroll: true }); } }))));
    $('zero').hidden = !S.people.some((p) => p.p);
    $('own').replaceChildren(...S.own.map((x, i) => el('li', {}, el('span', {}, el('b', { text: t(x.k === 't' ? 'truth' : 'dare') + ': ' }), el('span', { class: 'no-i18n', dir: 'auto', text: x.x })), el('button', { type: 'button', 'aria-label': t('delete') + ': ' + x.x, text: '✕', onclick: () => { S.own.splice(i, 1); if (S.card.td === 'own:' + x.x) S.card.td = ''; keep(); draw(); $('f-own').focus({ preventScroll: true }); } }))));
  }
  document.querySelectorAll('[data-j]').forEach((b) => { b.onclick = () => { S.mode = b.dataset.j; EDU.stopSpeaking(); if (S.mode !== 'td' && !S.card[S.mode]) take(S.mode); else { keep(); draw(); } }; });
  $('truth').onclick = () => take('t'); $('dare').onclick = () => take('d'); $('any').onclick = () => take(Math.random() < 0.5 ? 't' : 'd');
  $('did').onclick = () => move(true); $('pass').onclick = () => move(false); $('another').onclick = () => take(kind(S.card.td)); $('next').onclick = () => take(S.mode);
  document.querySelectorAll('.say').forEach((b) => { b.onclick = () => EDU.speak((S.mode === 'h' ? t('hand_h') + ' ' : '') + words(S.card[S.mode]), { rate: 0.95 }).then((ok) => { if (!ok) EDU.toast(t('no_voice')); }); });
  $('add-name').onsubmit = (e) => { e.preventDefault(); const n = $('f-name').value.trim(); if (n && S.people.length < 20) { S.people.push({ n, p: 0 }); $('f-name').value = ''; keep(); draw(); } $('f-name').focus({ preventScroll: true }); };
  $('add-own').onsubmit = (e) => { e.preventDefault(); const x = $('f-own').value.trim(); if (x && S.own.length < 100 && !S.own.some((c) => c.x === x)) { S.own.push({ k: $('f-kind').value, x }); $('f-own').value = ''; keep(); draw(); } $('f-own').focus({ preventScroll: true }); };
  $('f-order').onchange = () => { S.order = $('f-order').value; keep(); }; $('zero').onclick = () => { S.people.forEach((p) => { p.p = 0; }); S.at = 0; S.card.td = ''; keep(); draw(); };
  function lang() { const a = $('f-order'), b = $('f-kind'), k = b.value || 't'; a.replaceChildren(el('option', { value: 'turn', text: t('order_turn') }), el('option', { value: 'rnd', text: t('order_rnd') })); a.value = S.order; b.replaceChildren(el('option', { value: 't', text: t('truth') }), el('option', { value: 'd', text: t('dare') })); b.value = k; draw(); }
  EDU.onLang(lang); lang(); window.__appTest = { s: () => S };
  EDUPlay({ box: $('how-many'), ways: [{ id: 'one', sub: () => EDUPlay.word('lead_p') }] });      /* "How do you want to play?" (shared/play.js): there is one way */
})();
