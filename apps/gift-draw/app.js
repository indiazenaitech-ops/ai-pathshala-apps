/* Secret Santa Gift Draw (apps/gift-draw). Names and the draw stay on this device (EDU.store('gift-draw')); a person's own link carries
   only their name, the name they drew, budget, day and message, after the #, which browsers never send to a server. */
(function () {
  'use strict';
  const G = window.GIFT, store = EDU.store('gift-draw'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'gift-draw', title: 'app_title', waKey: 'shell_wa_tool' });
  const str = (s, n) => String(s === undefined || s === null || typeof s === 'object' ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n), day = (s) => (/^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) ? s : ''), obj = (x) => (x && typeof x === 'object' ? x : {});
  const p0 = obj(store.get('p', null)), P = { names: String(p0.names || '').slice(0, 5000), party: str(p0.party, 60), budget: str(p0.budget, 9).replace(/\D/g, ''), date: day(str(p0.date, 10)), note: str(p0.note, 200), way: p0.way === 'pass' ? 'pass' : 'link', apart: (Array.isArray(p0.apart) ? p0.apart : []).slice(0, 100).map((x) => (Array.isArray(x) ? [str(x[0], 40), str(x[1], 40)] : ['', ''])) };
  /* the draw: kept folded so that a look at the saved data does not give it away */
  function load() { const d = obj(EDU.unpack(String(store.get('d', '') || '')) || {}), n = Array.isArray(d.n) ? d.n.map((x) => str(x, 40)) : [], to = Array.isArray(d.to) ? d.to : []; if (n.length < 3 || to.length !== n.length || new Set(to).size !== n.length || !to.every((x, i) => Number.isInteger(x) && x >= 0 && x < n.length && x !== i)) return null; return { n, to, sent: n.map((_, i) => !!(d.sent || [])[i]), seen: n.map((_, i) => !!(d.seen || [])[i]) }; }
  let D = load(); const keep = () => store.set('p', P), keepD = () => (D ? store.set('d', EDU.pack(D)) : store.remove('d'));
  const date = (s) => new Intl.DateTimeFormat(EDU.lang + '-IN', { numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(s + 'T00:00:00Z')), money = (n) => '\u2066' + EDU.cur + new Intl.NumberFormat(EDU.tag).format(n) + '\u2069';

  /* ---------- the secret, on its own link or on the phone that goes round ---------- */
  const inside = (x) => el('div', { class: 'inside' }, el('p', { text: t('give', { name: x.f }) }), el('p', { class: 'who no-i18n', text: x.t }), ...[x.p, x.b ? t('bud', { a: money(x.b) }) : '', x.d ? t('day', { d: date(x.d) }) : '', x.m].filter(Boolean).map((s) => el('p', { class: 'more no-i18n', text: s })), el('p', { class: 'muted', text: '🤫 ' + t('secret') }));
  const card = (i) => ({ f: D.n[i], t: D.n[D.to[i]], b: Number(P.budget) || 0, d: P.date, p: P.party, m: P.note }), link = (i) => EDU.shareUrl() + '#g=' + EDU.pack(card(i));
  let open = false, mine = null;
  function guest() {
    const m = /^#g=([\w-]+)/.exec(location.hash), on = location.hash.startsWith('#g'); $('host').hidden = on; $('guest').hidden = !on; if (!on) return false; const x = obj(m && EDU.unpack(m[1])), g = { f: str(x.f, 40), t: str(x.t, 40), b: Math.min(1e8, Math.max(0, Math.floor(Number(x.b)) || 0)), d: day(str(x.d, 10)), p: str(x.p, 60), m: str(x.m, 200) }; if (mine !== location.hash) { mine = location.hash; open = false; }
    const own = el('button', { class: 'btn', type: 'button', id: 'own', text: t('own') }); own.onclick = () => { history.replaceState(null, '', location.pathname + location.search); guest(); draw(); scrollTo(0, 0); };
    if (!g.f || !g.t) { $('guest').replaceChildren(el('p', { class: 'callout', text: t('bad_link') }), own); return true; }
    if (open) { $('guest').replaceChildren(el('div', { class: 'box', 'aria-hidden': 'true', text: '🎉' }), inside(g), own); return true; }
    const b = el('button', { class: 'btn btn-primary big', type: 'button', id: 'open', text: t('show') }); b.onclick = () => { open = true; guest(); $('guest').focus({ preventScroll: true }); }; $('guest').replaceChildren(el('div', { class: 'box shake', 'aria-hidden': 'true', text: '🎁' }), el('h2', { text: t('ask_h', { name: g.f }) }), el('p', { text: t('ask_p') }), b); return true;
  }
  function look(i) {
    let shown = false; const body = el('div', { class: 'pass' }), done = EDU.modal(body, { title: t('ask_h', { name: D.n[i] }), onClose: () => { if (shown) { D.seen[i] = true; keepD(); draw(); } const b = $('people').querySelectorAll('button')[i]; if (b) b.focus({ preventScroll: true }); } });
    const b = el('button', { class: 'btn btn-primary big', type: 'button', id: 'm-open', text: t('show') }); b.onclick = () => { shown = true; const h = el('button', { class: 'btn btn-primary big', type: 'button', id: 'm-hide', text: t('hide') }); h.onclick = () => done(); body.replaceChildren(inside(card(i)), h); h.focus(); }; body.append(el('div', { class: 'box', 'aria-hidden': 'true', text: '🎁' }), el('p', { text: t('ask_p') }), b); b.focus();
  }

  /* ---------- the person who makes the draw ---------- */
  const typed = () => { const r = G.names(P.names); return r.names || []; };
  function pairs() {
    const list = [...new Set(typed())]; $('pairs').replaceChildren(...P.apart.map((x, k) => { const one = (i) => { const s = el('select', { class: 'no-i18n', 'aria-label': t('ban_h') + ' ' + (k + 1) + '.' + (i + 1) }, el('option', { value: '', text: '—' })); list.forEach((n) => s.append(el('option', { value: n, text: n }))); s.value = list.includes(x[i]) ? x[i] : ''; s.onchange = () => { x[i] = s.value; keep(); }; return s; }, b = el('button', { class: 'btn', type: 'button', 'aria-label': t('delete') + ' ' + (k + 1), text: '✕' }); b.onclick = () => { P.apart = P.apart.filter((y) => y !== x); keep(); pairs(); $('add').focus({ preventScroll: true }); }; return el('div', { class: 'pair' }, one(0), one(1), b); })); $('add').disabled = list.length < 3;
  }
  function err(key, vars) { $('err').hidden = !key; $('err').textContent = key ? t(key, vars) : ''; err.last = key ? [key, vars] : null; }
  function make() { const r = G.names(P.names); if (r.error) return err('e_' + r.error, { name: r.name || '' }); const n = r.names, ap = P.apart.map(([a, b]) => [n.indexOf(a), n.indexOf(b)]).filter(([a, b]) => a >= 0 && b >= 0 && a !== b), to = G.draw(n.length, ap); if (!to) return err('e_no'); err(); D = { n, to, sent: n.map(() => false), seen: n.map(() => false) }; keepD(); draw(); $('out').scrollIntoView({ block: 'start' }); $('out').focus({ preventScroll: true }); }
  function sure(title, text, yes, act) { const b = el('button', { class: 'btn btn-primary', type: 'button', id: 'm-yes', text: yes }), done = EDU.modal([el('p', { text }), b], { title }); b.onclick = () => { done(); act(); }; b.focus(); }
  $('form').onsubmit = (e) => { e.preventDefault(); if (D && (D.sent.some(Boolean) || D.seen.some(Boolean))) sure(t('again'), t('again_q'), t('again'), make); else make(); };
  function draw() {
    $('go').textContent = t(D ? 'again' : 'draw'); $('out').hidden = !D; pairs(); if (!D) return; document.querySelectorAll('[data-w]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === P.way))); $('way-p').textContent = t(P.way + '_p');
    $('people').replaceChildren(...D.n.map((n, i) => {
      const ok = P.way === 'link' ? D.sent[i] : D.seen[i], tag = el('span', { class: 'tag', text: ok ? '✓ ' + t(P.way === 'link' ? 'sent' : 'seen') : '' }), name = el('b', { class: 'no-i18n', text: n }); if (P.way === 'pass') { const b = el('button', { class: 'btn person', type: 'button' }, name, tag); b.onclick = () => look(i); return el('li', { class: ok ? 'ok' : '' }, b); }
      const mark = () => { D.sent[i] = true; keepD(); tag.textContent = '✓ ' + t('sent'); }, w = el('a', { class: 'btn btn-primary', target: '_blank', rel: 'noopener', href: EDU.waLink(t('wa_msg', { name: n }) + '\n' + link(i)), 'aria-label': 'WhatsApp: ' + n, text: 'WhatsApp' }), c = el('button', { class: 'btn', type: 'button', 'aria-label': t('copy') + ': ' + n, text: t('copy') }); w.onclick = mark; c.onclick = () => { EDU.copy(link(i)); mark(); }; return el('li', {}, el('div', { class: 'top' }, name, tag), el('div', { class: 'acts' }, w, c));
    }));
  }
  document.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => { P.way = b.dataset.w; keep(); draw(); }; });
  $('all').onclick = () => sure(t('all'), t('all_q'), t('show'), () => EDU.modal(el('ul', { class: 'full' }, ...D.n.map((n, i) => el('li', { class: 'no-i18n' }, el('span', { text: n }), el('span', { 'aria-hidden': 'true', text: '🎁' }), el('b', { text: D.n[D.to[i]] })))), { title: t('all') }));
  [['names', (v) => v.slice(0, 5000)], ['party', (v) => str(v, 60)], ['budget', (v) => v.replace(/\D/g, '').slice(0, 8)], ['date', day], ['note', (v) => str(v, 200)]].forEach(([k, f]) => { const i = $(k); i.value = P[k]; i.oninput = () => { P[k] = f(i.value); keep(); if (k === 'names') { err(); pairs(); } else if (D) draw(); }; });
  $('add').onclick = () => { P.apart.push(['', '']); keep(); pairs(); const s = $('pairs').querySelectorAll('.pair:last-child select')[0]; if (s) s.focus(); };
  const words = () => { if (err.last) err(...err.last); if (!guest()) draw(); }; EDU.onLang(words); addEventListener('hashchange', words); words(); window.__appTest = { d: () => D, link, p: () => P };
})();
