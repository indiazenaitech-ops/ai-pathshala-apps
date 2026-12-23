/* Private Diary (apps/private-diary). Everything stays on this device (EDU.store('private-diary')): {v, e} without a lock, a DIARY box with one. */
(function () {
  'use strict';
  const D = window.DIARY, store = EDU.store('private-diary'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), FACE = ['✏️', '😢', '🙁', '😐', '🙂', '😄'];
  EDU.init({ slug: 'private-diary', title: 'app_title', waKey: 'shell_wa_tool' });
  let E = {}, K = null, box = null, top = D.now(), day = top, ym = null, idea = 0, timer = 0, dirty = false, fine = true, chain = Promise.resolve();
  const fmt = (n, o) => { try { return new Intl.DateTimeFormat(EDU.lang + '-IN', Object.assign({ numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC' }, o)).format(new Date(n * 864e5)); } catch (e) { return D.iso(n); } };
  const LONG = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, date = (k) => fmt(D.num(k), { day: 'numeric', month: 'long', year: 'numeric' }), cur = () => E[D.iso(day)] || { m: 0, t: '' };

  /* ---------- saving: one after the other, always the newest state ---------- */
  function note(ok) { fine = ok; $('kept').textContent = t(ok ? 'kept' : 'no_room'); $('kept').className = ok ? 'muted' : 'callout'; $('kept').hidden = ok && !E[D.iso(day)]; }
  function save() { clearTimeout(timer); timer = 0; dirty = true; chain = chain.then(async () => { if (!dirty || box) return; dirty = false; const k = K, e = E, x = k ? await D.seal(e, k) : { v: 1, e }; if (k !== K || e !== E) return; note(store.set('d', x)); }).catch(() => note(false)); return chain; }
  const later = () => { clearTimeout(timer); dirty = true; timer = setTimeout(save, 350); }, flush = () => (timer || dirty ? save() : chain);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else if (!box && D.now() !== top) { const was = day === top; top = D.now(); if (was) go(top); else draw(); } }); addEventListener('pagehide', flush);
  /* the diary was changed in another tab */
  addEventListener('storage', (ev) => { if (ev.key !== 'edu.private-diary.d' || dirty || timer) return; const x = store.get('d', null); if (D.isBox(x) || K) { K = null; box = D.isBox(x) ? x : null; E = {}; if (box) shut(); else begin(); } else { E = D.clean(x && x.e, D.now()); if (document.activeElement !== $('text')) go(day); else draw(); } });

  function put(v) { const k = D.iso(day), n = Object.assign({}, cur(), v); E = Object.assign({}, E); if (n.m || n.t.trim()) E[k] = n; else delete E[k]; }
  function go(n) { flush(); day = Math.max(D.num('1950-01-01'), Math.min(top, n)); const d = new Date(day * 864e5); ym = { y: d.getUTCFullYear(), m: d.getUTCMonth() }; $('text').value = cur().t; idea = ((day % 8) + 8) % 8; draw(); note(fine); }

  /* ---------- drawing ---------- */
  function moods() { const c = cur().m; [...$('moods').children].forEach((b, i) => { b.setAttribute('aria-pressed', String(c === i + 1)); b.setAttribute('aria-label', t('m' + (i + 1))); b.title = t('m' + (i + 1)); }); $('mood-w').textContent = c ? t('m' + c) : ''; }
  function month() {
    const a = Date.UTC(ym.y, ym.m, 1) / 864e5, b = Date.UTC(ym.y, ym.m + 1, 1) / 864e5, L = []; for (let d = a; d < b; d++) L.push(d); $('month').textContent = fmt(a, { month: 'long', year: 'numeric' }); $('next').disabled = b > top; $('prev').disabled = ym.y <= 1950 && ym.m === 0;
    $('stat').textContent = t('stat', { n: L.filter((d) => E[D.iso(d)]).length, s: D.streak(E, top) });
    $('grid').replaceChildren(...[3, 4, 5, 6, 7, 8, 9].map((d) => el('span', { class: 'wd', text: fmt(d, { weekday: EDU.lang === 'ml' ? 'narrow' : 'short' }) })), ...L.map((d) => { const x = E[D.iso(d)], c = el('button', { type: 'button', class: 'day' + (d === day ? ' on' : '') + (d === top ? ' now' : ''), 'data-d': D.iso(d), 'aria-label': fmt(d, LONG) + (x && x.m ? ': ' + t('m' + x.m) : '') }, el('small', { text: d - a + 1 }), el('span', { text: x ? FACE[x.m] : '' })); if (d === a) c.style.gridColumnStart = (((a + 4) % 7) + 7) % 7 + 1; c.disabled = d > top; if (d === day) c.setAttribute('aria-current', 'date'); c.onclick = () => { go(d); $('when').scrollIntoView({ block: 'center' }); $('text').focus({ preventScroll: true }); }; return c; }));
  }
  const line = (k) => { const x = E[k], s = x.t.replace(/\s+/g, ' ').trim(), b = el('button', { type: 'button', class: 'hit', 'data-k': k }, el('b', { text: date(k) + (x.m ? ' ' + FACE[x.m] : '') }), el('span', { class: 'no-i18n', dir: 'auto', text: s.length > 160 ? s.slice(0, 160) + '…' : s })); b.onclick = () => { go(D.num(k)); $('when').scrollIntoView({ block: 'center' }); $('text').focus({ preventScroll: true }); }; return b; };
  function hits() { const q = $('q').value.trim(), L = D.find(E, q); $('hits').replaceChildren(...L.slice(0, 50).map(line)); $('none').hidden = !q || !!L.length; }
  function draw() {
    if (box) return; $('when').textContent = (day === top ? t('today') + ' · ' : '') + fmt(day, LONG); $('d-next').disabled = day >= top; $('date').max = D.iso(top); $('date').value = D.iso(day); $('ask').textContent = t('q' + (idea + 1)); moods(); month(); hits();
    const P = D.past(E, D.iso(day)); $('past').hidden = !P.length; $('past-l').replaceChildren(...P.map(line)); $('b-lock').hidden = !K; $('l-set').hidden = !!K; $('l-is').hidden = !K; $('l-off').hidden = !K;
  }
  FACE.slice(1).forEach((f, i) => { const b = el('button', { type: 'button', class: 'mood', 'data-m': i + 1 }, el('span', { class: 'f', 'aria-hidden': 'true', text: f })); b.onclick = () => { put({ m: cur().m === i + 1 ? 0 : i + 1 }); save(); moods(); month(); }; $('moods').append(b); });
  $('text').oninput = () => { put({ t: $('text').value.slice(0, D.MAX) }); later(); month(); }; $('text').onblur = flush;
  $('b-idea').onclick = () => { idea = (idea + 1) % 8; $('ask').textContent = t('q' + (idea + 1)); }; $('d-prev').onclick = () => go(day - 1); $('d-next').onclick = () => go(day + 1); $('date').onchange = () => { const n = D.num($('date').value); if (n !== null) go(n); };
  const turn = (k) => { const d = new Date(Date.UTC(ym.y, ym.m + k, 1)); ym = { y: d.getUTCFullYear(), m: d.getUTCMonth() }; month(); }; $('prev').onclick = () => turn(-1); $('next').onclick = () => turn(1); $('q').oninput = hits;

  /* ---------- lock ---------- */
  document.querySelectorAll('.eye').forEach((b) => { b.onclick = () => { const f = b.closest('form'), show = f.querySelector('input').type === 'password'; f.querySelectorAll('.pw').forEach((i) => { i.type = show ? 'text' : 'password'; }); b.setAttribute('aria-pressed', String(show)); }; });
  const hide = (f) => { f.reset(); f.querySelectorAll('.pw').forEach((i) => { i.type = 'password'; }); }, err = (i, k) => { $(i).textContent = k ? t(k) : ''; $(i).hidden = !k; };
  function shut() { box = box || store.get('d', null); K = null; E = {}; day = top; $('text').value = $('q').value = ''; ['hits', 'past-l', 'grid', 'paper'].forEach((i) => $(i).replaceChildren()); $('book').hidden = true; $('shut').hidden = false; hide($('f-open')); err('e-open'); }
  function begin() { box = null; $('shut').hidden = true; $('book').hidden = false; top = D.now(); go(top); }
  $('f-open').onsubmit = async (e) => { e.preventDefault(); const p = $('p-open').value, b = box; if (!p) return $('p-open').focus(); $('b-open').disabled = true; const r = await D.open(b, p); $('b-open').disabled = false; if (box !== b) return; if (!r) { err('e-open', 'bad'); return $('p-open').select(); } hide($('f-open')); err('e-open'); E = D.clean(r.e, D.now()); K = r.K; begin(); $('text').focus({ preventScroll: true }); };
  $('b-lock').onclick = async () => { await flush(); if (!D.isBox(store.get('d', null))) return note(false); box = null; shut(); $('p-open').focus({ preventScroll: true }); scrollTo(0, 0); };
  $('l-set').onsubmit = async (e) => { e.preventDefault(); const a = $('p1').value, b = $('p2').value, k = [...a].length < 6 ? 'short' : a !== b ? 'diff' : ''; err('e-set', k); if (k) return $(k === 'short' ? 'p1' : 'p2').focus(); $('b-on').disabled = true; await flush(); K = await D.newKey(a); await save(); $('b-on').disabled = false; if (!D.isBox(store.get('d', null))) { K = null; return note(false); } hide($('l-set')); draw(); EDU.toast(t('on_ok'), 4000); $('b-off').focus({ preventScroll: true }); };
  /* asks for the password of a locked box, then calls use(result) */
  function ask(b, title, use) { const i = el('input', { type: 'password', class: 'pw', id: 'p-ask', autocomplete: 'current-password' }), m = el('p', { class: 'callout', role: 'alert' }), go = el('button', { class: 'btn btn-primary', text: title }), f = el('form', { class: 'stack' }, el('label', { class: 'field' }, el('span', { text: t('pw') }), i), m, go); m.hidden = true; const close = EDU.modal(f, { title }); f.onsubmit = async (e) => { e.preventDefault(); go.disabled = true; const r = await D.open(b, i.value); go.disabled = false; if (!r) { m.textContent = t('bad'); m.hidden = false; return i.select(); } close(); use(r); }; i.focus(); }
  $('b-off').onclick = async () => { await flush(); const b = store.get('d', null); if (!D.isBox(b)) return; ask(b, t('lock_off'), async () => { K = null; await save(); draw(); EDU.toast(t('off_ok'), 4000); }); };

  /* ---------- copies ---------- */
  $('b-backup').onclick = async () => { const x = K ? { box: await D.seal(E, K) } : { e: E }; EDU.download('diary-backup-' + D.iso(D.now()) + '.json', JSON.stringify(Object.assign({ app: 'private-diary', v: 1 }, x)), 'application/json'); };
  const take = (e) => { E = D.merge(E, D.clean(e, D.now())); save(); go(day); EDU.toast(t('back_ok'), 5000); };
  $('b-restore').onclick = () => $('file').click(); $('file').onchange = async () => { const f = $('file').files[0]; let x = null; try { x = f && f.size < 3e7 ? JSON.parse((await f.text()).replace(/^\uFEFF/, '')) : null; } catch (e) { x = null; } $('file').value = ''; if (!f) return; if (!x || x.app !== 'private-diary' || !(D.isBox(x.box) || (x.e && typeof x.e === 'object'))) return EDU.toast(t('restore_bad'), 5000); if (D.isBox(x.box)) ask(x.box, t('open'), (r) => take(r.e)); else take(x.e); };
  const words = (k) => fmt(D.num(k), LONG) + (E[k].m ? ' · ' + t('m' + E[k].m) : '');
  $('b-text').onclick = () => EDU.download('diary.txt', '\uFEFF' + Object.keys(E).sort().map((k) => words(k) + '\r\n' + E[k].t.trim().replace(/\r?\n/g, '\r\n')).join('\r\n\r\n') + '\r\n', 'text/plain');
  function paper() { if (box) return; const p = ym.y + '-' + String(ym.m + 1).padStart(2, '0'); $('paper').replaceChildren(el('h1', { text: $('month').textContent }), ...Object.keys(E).filter((k) => k.startsWith(p)).sort().map((k) => el('section', {}, el('h2', { text: words(k) + (E[k].m ? ' ' + FACE[E[k].m] : '') }), el('p', { dir: 'auto', text: E[k].t.trim() })))); }
  addEventListener('beforeprint', paper); $('b-print').onclick = () => { paper(); window.print(); };

  $('lock').hidden = !D.can(); const x = store.get('d', null); if (D.isBox(x)) { box = x; shut(); } else { E = D.clean(x && x.e, top); begin(); }
  EDU.onLang(() => { draw(); if (!box) note(fine); }); window.__appTest = { e: () => E, saved: () => flush(), locked: () => !!box };
})();
