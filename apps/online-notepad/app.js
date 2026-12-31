/* Online Notepad (apps/online-notepad). Everything stays on this device (EDU.store('online-notepad')): one entry per note (n.<id>), their list (ids), choices (set).
   The words behind the page: engine.js. */
(function () {
  'use strict';
  const N = window.NOTEPAD, store = EDU.store('online-notepad'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), ta = $('text'), hl = $('hl');
  const PRE = 'edu.online-notepad.', SIZES = [16, 18, 21, 25, 30, 38], CAP = N.LIMIT + N.GRACE, phone = matchMedia('(max-width: 899px)'), mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const win = /Win/.test(navigator.platform || navigator.userAgent), fox = /Firefox/.test(navigator.userAgent), safari = /^((?!Chrome|Chromium|CriOS|FxiOS|EdgiOS|Android).)*Safari/.test(navigator.userAgent);
  EDU.init({ slug: 'online-notepad', title: 'app_title', waKey: 'shell_wa_tool', paper: true, wide: true });

  /* M: the notes as this page knows them. W: their size. B: the text each one had on the device when this page last read or wrote it. U: not on the device yet (no room) */
  const M = new Map(), W = new Map(), B = new Map(), U = new Set(), HS = new Map();
  let total = 0, C = { id: null, c: 0, p: 0, h: N.history() }, V = '', dirty = false, timer = 0, more = 0, blocked = false, bin = false, all = false, F = null, spare = null, say = 0, tip = {};
  const now = () => Date.now(), newId = () => now().toString(36) + Math.random().toString(36).slice(2, 7).padEnd(5, '0');
  const set = Object.assign({ cur: '', sort: 'm', size: 1, bk: 0, no: 0 }, (() => { const x = store.get('set', null); return x && typeof x === 'object' ? x : {}; })());
  const choose = (o) => { const x = store.get('set', null); Object.assign(set, x && typeof x === 'object' ? x : {}, o); store.set('set', set); };

  /* ---------- the notes on the device ---------- */
  const ID = /^[a-z0-9]{4,24}$/, index = () => { const x = store.get('ids', []); return Array.isArray(x) ? [...new Set(x.filter((i) => typeof i === 'string' && ID.test(i)))] : []; };
  /* a note that fell out of the list (a damaged entry, two tabs in the same moment) still lies on the device: it is found by its key */
  function lost(L) { const had = new Set(L), out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), id = k.startsWith(PRE + 'n.') ? k.slice(PRE.length + 2) : ''; if (ID.test(id) && !had.has(id) && stored(id)) out.push(id); } } catch (e) { } return out; }
  const stored = (id) => N.clean(store.get('n.' + id, null), now());
  function keep(id, r) { total -= W.get(id) || 0; if (r) { M.set(id, r); const s = N.size(r); W.set(id, s); total += s; } else { M.delete(id); W.delete(id); } }
  function put(id, listed) {        /* false = it has no place on the device; the page still knows it */
    const r = M.get(id), old = stored(id), was = old ? N.size(old) : 0; let ok = W.get(id) <= was || total <= CAP;
    if (ok && !listed) { const L = index(); if (!L.includes(id)) { L.push(id); ok = store.set('ids', L) !== false; } } if (ok) ok = store.set('n.' + id, r) !== false;
    if (ok) { U.delete(id); B.set(id, r.t); blocked = false; } else U.add(id); return ok;
  }
  function del(...ids) { const D = new Set(ids); ids.forEach((id) => { keep(id, null); U.delete(id); B.delete(id); store.remove('n.' + id); }); const L = index(), K = L.filter((x) => !D.has(x)); if (K.length < L.length) store.set('ids', K); }
  /* many at once: their list is written first, one time */
  function putAll(L) { const I = index(), had = new Set(I), ok = store.set('ids', I.concat(L.map((x) => x[0]).filter((id) => !had.has(id)))) !== false; L.forEach(([id, r]) => { keep(id, r); put(id, ok); }); }
  function read() {        /* everything again, as it is on the device now */
    let L = index(); const add = lost(L), old = [...M.keys()]; if (add.length) { L = L.concat(add); store.set('ids', L); } old.forEach((id) => { if (!U.has(id) && !(id === C.id && dirty) && !L.includes(id)) { keep(id, null); B.delete(id); } });
    L.forEach((id) => { if (U.has(id) || (id === C.id && dirty)) return; const r = stored(id); keep(id, r); if (r) B.set(id, r.t); else B.delete(id); });
    const gone = [...M].filter((x) => x[1].d && now() - x[1].d > N.KEEP); if (gone.length) del(...gone.map((x) => x[0]));
  }
  /* writes one note. Another tab may have changed it since this page read it: then no text is lost, both stay */
  function commit(id) {
    const r = M.get(id), s = stored(id), base = B.has(id) ? B.get(id) : null; if (s) r.p = s.p;
    if (s && s.t !== base && s.t !== r.t && !r.t.includes(s.t)) {
      if (!s.d && s.t.includes(r.t)) { keep(id, s); B.set(id, s.t); U.delete(id); if (id === C.id) show(s.t); return true; }
      const to = newId(); U.delete(id); keep(id, s); B.set(id, s.t); keep(to, Object.assign({}, r, { c: now(), p: 0 })); if (id === C.id) { HS.delete(id); C.id = to; C.p = 0; HS.set(to, C.h); choose({ cur: to }); } id = to; EDU.toast(t('both'), 7000);
    } return put(id);
  }

  /* ---------- saving: a moment after the first new letter, not after the last one ---------- */
  function soon() { dirty = true; if ($('paper').firstChild) $('paper').replaceChildren(); if (!timer) timer = setTimeout(save, V.length > 2e5 ? 850 : 400); }
  function save() {
    clearTimeout(timer); timer = 0; if (dirty) {
      dirty = false; let id = C.id;
      if (!V.trim()) { if (id) { const s = stored(id); HS.delete(id); C.id = null; if (s && !s.d && B.get(id) !== s.t) { keep(id, s); U.delete(id); } else del(id); } }
      else { const first = !id && !M.size; if (!id) { id = C.id = newId(); C.c = C.c || now(); HS.set(id, C.h); choose({ cur: id }); if (first) lasting(); } keep(id, { t: V, c: C.c, m: now(), p: C.p, d: 0 }); commit(id); }
    }
    U.forEach((id) => { if (M.has(id)) commit(id); else U.delete(id); }); state(); later(); clearTimeout(more); if (U.size) more = setTimeout(save, 4000);        /* there may be room again */
    return !U.size;
  }
  const flush = () => { if (dirty || U.size) save(); };
  /* asks the browser to keep the notes when the device needs room. Firefox shows a question for this: there only when somebody makes a backup */
  function lasting(asked) { const s = navigator.storage; if (s && s.persist && (asked || !fox)) s.persist().catch(() => { }); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else again(); }); addEventListener('pagehide', flush); addEventListener('blur', flush); ta.addEventListener('blur', flush);
  addEventListener('beforeunload', (e) => { flush(); if (U.size) { e.preventDefault(); e.returnValue = ''; } });
  function again() { flush(); read(); if (C.id && !dirty) { const r = M.get(C.id); if (!r || r.d) next(); else if (r.t !== V) show(r.t); } state(); later(); } addEventListener('pageshow', (e) => { if (e.persisted) again(); });
  addEventListener('storage', (e) => {
    if (e.key === null) return again(); if (!e.key.startsWith(PRE + 'n.')) { if (e.key === PRE + 'ids') later(); return; }
    const id = e.key.slice(PRE.length + 2), r = stored(id); if (!ID.test(id) || (id === C.id && dirty) || U.has(id)) return;
    keep(id, r); if (r) { B.set(id, r.t); const L = index(); if (!L.includes(id)) store.set('ids', L.concat(id)); } else B.delete(id);
    if (id === C.id) { if (!r || r.d) next(); else { C.p = r.p; if (r.t !== V) show(r.t); } } state(); later();
  });

  /* ---------- the page to write on ---------- */
  function set_(v, a, b) { const y = ta.scrollTop, f = document.activeElement === ta; ta.value = V = v; if (a !== undefined) ta.setSelectionRange(a, b === undefined ? a : b); ta.scrollTop = y; if (f || F) see(a); }
  function show(v) {        /* the text came from another tab: the place of the cursor stays */
    const s = N.diff(V, v), mv = (p) => (!s || p <= s.at ? p : p >= s.at + s.del.length ? p + s.ins.length - s.del.length : s.at), a = ta.selectionStart, b = ta.selectionEnd, y = ta.scrollTop;
    C.h.push(s, false, now()); ta.value = V = v; if (document.activeElement === ta) ta.setSelectionRange(mv(a), mv(b)); ta.scrollTop = y; after();
  }
  function change(v, a, b) { if (v === V) return; C.h.push(N.diff(V, v), false, now()); set_(v, a, b); soon(); after(); }
  function after() { const c = C.h.can; ta.spellcheck = V.length < 1e5; $('b-undo').disabled = !c[0]; $('b-redo').disabled = !c[1]; tally(); if (F) { F.old = true; clearTimeout(F.timer); F.timer = setTimeout(seek, 120); } }
  function open(id, focus) {
    flush(); C.h.end = V; if (tip.here) shut(); const r = id && M.get(id), h = r && HS.get(id);        /* the undo steps fit only the text they ended with: another tab may have changed it */
    C = r ? { id, c: r.c, p: r.p, h: h && h.end === r.t ? h : N.history() } : { id: null, c: 0, p: 0, h: N.history() }; if (r) HS.set(id, C.h); spare = null; say = 0; dirty = false;
    ta.value = V = r ? r.t : ''; ta.scrollTop = 0; choose({ cur: r ? id : '' }); if (F) seekOff(); after(); state(); later(); if (focus) ta.focus({ preventScroll: true });
  }
  const live = () => [...M].filter((x) => !x[1].d);
  function next() { const L = live().sort((a, b) => b[1].m - a[1].m)[0]; dirty = false; C.id = null; open(L ? L[0] : null); }
  function fresh() { front(); if (V.trim() || C.id) open(null, true); else ta.focus({ preventScroll: true }); }
  const front = () => { if (phone.matches) EDU.pane.show('tool'); EDU.pane.view('vw_write'); };

  /* ---------- typing ---------- */
  let ime = false, whole = false; ta.addEventListener('compositionstart', () => { ime = true; }); ta.addEventListener('compositionend', () => { ime = false; });
  ta.addEventListener('input', (e) => {
    const old = V, v = ta.value, s = N.diff(old, v), k = e.inputType || '', w = whole; whole = false; if (!s) return; V = v; C.h.push(s, /^(insertText|insertComposition|deleteContent)/.test(k) && s.ins.length < 40 && s.del.length < 40, now());
    if (old.length >= 40 && (w || s.del.length === old.length)) saveOld(old); soon(); after();
    if ((/^insert(LineBreak|Paragraph)$/.test(k) || (k === 'insertText' && s.ins === '\n')) && !ime && ta.selectionStart === ta.selectionEnd) { const x = N.enter(V, ta.selectionStart); if (x) change(x.t, x.a); }
  });
  /* the whole text was wiped out in one go, often by mistake: the old one lies in the bin */
  function saveOld(v) { const id = newId(); keep(id, { t: v, c: C.c || now(), m: now(), p: 0, d: now() }); if (total > CAP || !put(id)) { keep(id, null); U.delete(id); return; } spare = { id, t: v }; note('old_bin', () => to(v), 0, true); }
  function step(x) { if (!x) return; set_(x.t, x.a); soon(); after(); if (spare && spare.t === V) { del(spare.id); spare = null; shut(); later(); } }
  function to(v) { const x = C.h.to(V, v); if (x) step(x); else change(v, v.length); } function undo() { step(C.h.undo(V)); } function redo() { step(C.h.redo(V)); }
  ta.addEventListener('beforeinput', (e) => { whole = !!V && ta.selectionStart === 0 && ta.selectionEnd === V.length; if (e.inputType === 'historyUndo') { e.preventDefault(); undo(); } else if (e.inputType === 'historyRedo') { e.preventDefault(); redo(); } });
  const room = () => Math.max(0, N.LIMIT - total), big = () => EDU.toast(t('too_big', { n: EDU.fmt(room()) }), 8000);
  ta.addEventListener('paste', (e) => { const c = e.clipboardData, x = c ? c.getData('text/plain') : ''; if (x.length > 2000 && N.size(x) > room() + (ta.selectionEnd - ta.selectionStart)) { e.preventDefault(); big(); } });
  function box() { const x = N.box(V, ta.selectionStart, ta.selectionEnd); front(); change(x.t, x.a, x.b); ta.focus({ preventScroll: true }); }
  function put_(s) { front(); const a = ta.selectionStart, b = ta.selectionEnd; change(V.slice(0, a) + s + V.slice(b), a + s.length); ta.focus({ preventScroll: true }); }
  const F_ = {}, day = (k, o) => { const g = EDU.abroad ? EDU.tag : EDU.lang + '-IN', id = k + g; return F_[id] || (F_[id] = new Intl.DateTimeFormat(g, Object.assign({ numberingSystem: 'latn', calendar: 'gregory' }, o))); };
  const stamp = () => put_(day('s', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date()).replace(/\u202f/g, ' '));
  ta.addEventListener('click', () => { if (ta.selectionStart !== ta.selectionEnd || ime) return; const x = N.tap(V, ta.selectionStart); if (x) change(x.t, x.a); });

  /* ---------- the line below: saved or not, words, letters ---------- */
  let job = 0;
  function tally() { clearTimeout(job); const run = N.count(V), v = V; let n = null; const go = () => { const end = performance.now() + 9; let x; do { x = run.next(); if (!x.done) n = x.value; } while (!x.done && performance.now() < end); if (v !== V) return; if (x.done) { tally.n = n; words(); } else job = setTimeout(go, 12); }; job = setTimeout(go, V.length > 20000 ? 250 : 60); }
  const words = () => { const n = tally.n || { w: 0, c: 0 }; $('st-n').textContent = V ? t('unit_words') + ': ' + EDU.fmt(n.w) + ' · ' + t('unit_chars') + ': ' + EDU.fmt(n.c) : ''; };
  function state() {
    const bad = U.size > 0, full = !bad && total >= N.LIMIT, p = Math.min(100, Math.floor(total / N.LIMIT * 100)), k = bad || blocked ? 'bad' : full ? 'full' : '', s = $('st-save'), w = $('warn'); if (blocked) ta.placeholder = ''; else if (!ta.placeholder) ta.placeholder = t('ph');
    s.className = bad ? 'bad' : ''; s.textContent = bad ? t('ns_h') : (C.id ? t('saved_local') : '') + (p >= 80 ? (C.id ? ' · ' : '') + t('room', { p }) : ''); $('fill').hidden = p < 80; $('fill-b').value = p; $('fill-w').textContent = t('room', { p });
    const n = [...M.values()].some((r) => r.d), key = k + n + EDU.lang; if (w.dataset.k === key) return; w.dataset.k = key; w.hidden = !k; w.className = 'callout ' + (k === 'bad' ? 'danger' : 'warning'); if (!k) return w.replaceChildren();
    const b = (x, f) => el('button', { type: 'button', class: 'btn', text: t(x), onclick: f }); w.replaceChildren(el('strong', { text: k === 'bad' ? t('ns_h') : t('room', { p: 100 }) }), el('p', { text: t(k === 'bad' ? 'ns_p' : 'full') }), el('div', { class: 'low' }, b('save_txt', saveTxt), b('bk_t', backup), n ? b('bin_empty', emptyBin) : null));
  }
  /* for people who listen: once for every note, when the typing rests */
  let rest = 0; ta.addEventListener('input', () => { clearTimeout(rest); if (say) return; rest = setTimeout(() => { if (U.size || dirty || !C.id) return; say = 1; $('say').textContent = ''; setTimeout(() => { $('say').textContent = t('saved_local'); }, 60); }, 1500); });

  /* a short message with a way back */
  function shut() { clearTimeout(tip.t); tip = {}; $('bar').hidden = true; $('bar').replaceChildren(); }
  function tipOn() { const w = tip; $('bar').replaceChildren(el('span', { text: t(w.k, { n: EDU.fmt(w.n || 0) }) }), el('button', { type: 'button', class: 'btn', text: t('undo'), onclick: () => { shut(); w.back(); } })); $('bar').hidden = false; }
  function note(k, back, n, here) { shut(); tip = { k, back, n, here, t: setTimeout(shut, 9000) }; tipOn(); }        /* here: it is about the words on the page, so it goes when another note comes */

  /* ---------- my notes ---------- */
  let lt = 0; const later = () => { clearTimeout(lt); lt = setTimeout(draw, 120); }, gl = (i) => '<svg class="gl" aria-hidden="true"><use href="#i-' + i + '"/></svg>';
  const when = (m) => { const d = new Date(m), x = new Date(); return d.toDateString() === x.toDateString() ? day('h', { timeStyle: 'short' }).format(d).replace(/\u202f/g, ' ') : day(d.getFullYear() === x.getFullYear() ? 'd' : 'y', d.getFullYear() === x.getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }).format(d); };
  const icon = (k, i, f, on) => { const b = el('button', { type: 'button', class: 'btn', 'aria-label': t(k), title: t(k), html: gl(i), onclick: f }); if (on !== undefined) b.setAttribute('aria-pressed', String(on)); return b; };
  function draw() {
    clearTimeout(lt); const q = $('q').value.trim(), Q = N.words(q), az = set.sort === 'a' ? new Intl.Collator(EDU.lang, { numeric: true, sensitivity: 'base' }) : null, nb = [...M.values()].filter((r) => r.d).length; if (bin && !nb) bin = false;
    let L = [...M].filter(([, r]) => !!r.d === bin); const any = L.length; if (Q.length) L = L.filter(([, r]) => { const s = N.fold(r.t); return Q.every((w) => s.includes(w)); }); if (az) L.forEach((x) => { x.n = N.title(x[1].t); });
    L.sort((a, b) => { const x = a[1], y = b[1]; if (bin) return y.d - x.d; if (x.p !== y.p) return y.p - x.p; if (az) return (x.t && !a.n ? 1 : 0) - (y.t && !b.n ? 1 : 0) || az.compare(a.n, b.n) || y.m - x.m; return set.sort === 'c' ? y.c - x.c || y.m - x.m : y.m - x.m; });
    const at = document.activeElement, li = at && $('ul').contains(at) ? at.closest('li') : null, id0 = li && li.dataset.id, i0 = li ? [...li.querySelectorAll('button')].indexOf(at) : 0, y = $('rows').scrollTop;
    $('ul').replaceChildren(...L.slice(0, all ? Infinity : 200).map(([id, r]) => {
      const name = N.title(r.t), b = el('b', { class: 'no-i18n', dir: 'auto', text: name || t('untitled') }), sub = q ? N.around(r.t, q) : N.rest(r.t), s = el('span', { class: 'no-i18n', dir: 'auto', text: when(bin ? r.d : r.m) + (sub ? ' · ' + sub : '') });
      if (bin) return el('li', { class: 'n gone', 'data-id': id }, el('div', { class: 'go' }, b, s), el('button', { type: 'button', class: 'btn', text: t('back'), onclick: () => alive(id) }), el('button', { type: 'button', class: 'btn btn-danger', text: t('delete_forever'), onclick: () => wipe([id]) }));
      const go = el('button', { type: 'button', class: 'go', onclick: () => { open(id, mouse); front(); } }, b, s); if (id === C.id) go.setAttribute('aria-current', 'true');
      return el('li', { class: 'n', 'data-id': id }, go, icon('pin', 'pin', () => pin(id), !!r.p), icon('to_bin', 'bin', () => toBin(id)));
    }));
    if (id0) { const n = [...$('ul').children].find((x) => x.dataset.id === id0), b = n && n.querySelectorAll('button')[i0]; if (b) b.focus({ preventScroll: true }); } $('rows').scrollTop = y;
    $('none').textContent = L.length ? '' : t(any ? 'no_hit' : 'none'); $('none').hidden = !!L.length; $('more-n').hidden = all || L.length <= 200; $('bin-top').hidden = !bin; $('b-see').setAttribute('aria-pressed', String(bin)); $('b-see').hidden = !nb; $('see-w').textContent = t('bin') + ' · ' + EDU.fmt(nb); $('sort').disabled = bin;
    const A = live(), n = now(), last = Math.max(set.bk, set.no), old = A.length ? Math.min(...A.map((x) => x[1].c)) : n; $('remind').hidden = bin || !((A.length > 2 || total > 3000) && n - old > 3 * N.DAY && n - last > 30 * N.DAY && A.some((x) => x[1].m > set.bk));
    $('pin-w').textContent = t(C.p ? 'unpin' : 'pin'); draw.n = L.length;
  }
  function pin(id) { flush(); const r = M.get(id); if (!r) return; keep(id, Object.assign({}, r, { p: r.p ? 0 : 1 })); put(id); if (id === C.id) C.p = M.get(id).p; state(); draw(); }
  function toBin(id) { flush(); const r = M.get(id); if (!r) return; keep(id, Object.assign({}, r, { d: now(), p: 0 })); put(id); if (id === C.id) next(); state(); draw(); note('binned', () => { flush(); const x = M.get(id) || r; keep(id, Object.assign({}, x, { d: 0, p: r.p })); put(id); open(id); draw(); }); }
  function alive(id) { const r = M.get(id); if (!r) return draw(); keep(id, Object.assign({}, r, { d: 0 })); put(id); state(); draw(); if (!C.id && !V.trim()) open(id); }
  function wipe(ids) { const R = ids.map((id) => [id, M.get(id)]).filter((x) => x[1]); del(...R.map((x) => x[0])); flush(); state(); draw(); note('deleted', () => { putAll(R); state(); draw(); }); }
  const emptyBin = () => wipe([...M].filter((x) => x[1].d).map((x) => x[0]));
  $('b-see').onclick = () => { bin = !bin; draw(); }; $('b-empty').onclick = emptyBin; $('more-n').onclick = () => { all = true; draw(); }; $('sort').value = ['m', 'c', 'a'].includes(set.sort) ? set.sort : 'm'; $('sort').onchange = () => { choose({ sort: $('sort').value }); draw(); }; $('q').oninput = later;
  $('b-new').onclick = $('b-new2').onclick = fresh;

  /* ---------- find and replace; the marks lie on a second sheet under the text ---------- */
  function paint() { const L = F ? F.L.slice(0, 1500) : [], out = []; let a = 0; L.forEach((h, i) => { out.push(V.slice(a, h[0])); const m = document.createElement('mark'); if (i === F.i) m.className = 'on'; m.textContent = V.slice(h[0], h[1]); out.push(m); a = h[1]; }); if (L.length) out.push(V.slice(a) + '\n'); hl.style.width = ta.clientWidth + 'px'; hl.replaceChildren(...out); hl.scrollTop = ta.scrollTop; }
  /* where a letter stands: the same text on the second sheet, up to that letter */
  function place(p) { const s = document.createElement('span'); s.textContent = '\u200b'; hl.style.width = ta.clientWidth + 'px'; hl.replaceChildren(V.slice(0, p), s, V.slice(p, p + 200)); const r = [s.offsetTop, s.offsetHeight]; if (F) paint(); else hl.replaceChildren(); return r; }
  function see(p, mid) { if (p === undefined) return; const [y, h] = place(p), top = ta.scrollTop, H = ta.clientHeight; if (y - 6 < top || y + h + 6 > top + H) ta.scrollTop = mid ? y - H / 3 : y < top ? y - 14 : y + h + 14 - H; hl.scrollTop = ta.scrollTop; }
  ta.addEventListener('scroll', () => { hl.scrollTop = ta.scrollTop; }, { passive: true });
  function seek(jump) {
    if (!F) return; clearTimeout(F.timer); F.old = false; const q = $('f-q').value; F.L = N.find(V, q); const at = F.at; let i = F.L.findIndex((h) => h[0] >= at); if (i < 0) i = F.L.length ? 0 : -1; F.i = i; paint(); told(); if (jump === true && i >= 0) see(F.L[i][0], true);
  }
  function told() { const n = F.L.length, q = $('f-q').value; $('hit-n').textContent = !q ? '' : n ? t('fr_n', { i: EDU.fmt(F.i + 1), n: EDU.fmt(n) }) : t('fr_none'); $('f-one').disabled = $('f-all').disabled = $('f-next').disabled = $('f-prev').disabled = !n; }
  function hop(d) { if (F.old) seek(); if (!F.L.length) return; F.i = (F.i + d + F.L.length) % F.L.length; F.at = F.L[F.i][0]; paint(); told(); see(F.at, true); }
  function seekOn(second) { front(); menu(false); const s = V.slice(ta.selectionStart, ta.selectionEnd); if (!F) F = { L: [], i: -1, at: ta.selectionStart, timer: 0 }; if (s && s.length < 80 && !s.includes('\n')) $('f-q').value = s; $('seek').hidden = false; $('b-find').setAttribute('aria-expanded', 'true'); const i = $(second ? 'f-w' : 'f-q'); i.focus({ preventScroll: true }); i.select(); seek(true); }
  function seekOff(back) { if (!F) return; const h = !F.old && F.L[F.i]; clearTimeout(F.timer); F = null; $('seek').hidden = true; $('b-find').setAttribute('aria-expanded', 'false'); hl.replaceChildren(); if (back) { ta.focus({ preventScroll: true }); if (h) ta.setSelectionRange(h[0], h[1]); } }
  $('b-find').onclick = () => (F ? seekOff(true) : seekOn()); $('f-x').onclick = () => seekOff(true); $('f-next').onclick = () => hop(1); $('f-prev').onclick = () => hop(-1); $('f-q').oninput = () => { F.at = Math.min(F.at, V.length); seek(true); };
  $('f-one').onclick = () => { if (F.old) seek(); const h = F.L[F.i], w = $('f-w').value; if (!h) return; F.at = h[0] + w.length; change(V.slice(0, h[0]) + w + V.slice(h[1]), F.at); seek(true); };
  $('f-all').onclick = () => { const x = N.swap(V, $('f-q').value, $('f-w').value); if (!x.n) return; if (x.t.length - V.length > room()) return big(); const was = V; change(x.t, Math.min(ta.selectionStart, x.t.length)); seek(); note('fr_done', () => to(was), x.n, true); };
  $('seek').addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; e.preventDefault(); if (e.target.id === 'f-w') $('f-one').click(); else hop(e.shiftKey ? -1 : 1); });

  /* ---------- the menu ---------- */
  function menu(on, back) { if ($('menu').hidden === !on) return; $('menu').hidden = !on; $('b-more').setAttribute('aria-expanded', String(on)); if (on) $('pin-w').textContent = t(C.p ? 'unpin' : 'pin'); else if (back) $('b-more').focus({ preventScroll: true }); }
  $('b-more').onclick = () => menu($('menu').hidden); document.addEventListener('pointerdown', (e) => { if (!$('menu').hidden && !$('menu').contains(e.target) && !$('b-more').contains(e.target)) menu(false); });
  $('tools').addEventListener('focusout', (e) => { if (e.relatedTarget && !$('tools').contains(e.relatedTarget)) menu(false); });
  /* a press on a button leaves the cursor, and the keyboard of a phone, where they are */
  [$('tools'), $('f-one'), $('f-all'), $('f-next'), $('f-prev')].forEach((x) => x.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); }));
  const act = (id, f, stay) => { $(id).onclick = () => { if (!stay) menu(false, document.activeElement !== ta); f(); }; }, some = (f) => () => { flush(); if (!V.trim()) return EDU.toast(t('empty'), 4000); f(); };
  const saveTxt = some(() => EDU.download(N.file(N.title(V), '.txt'), N.encode(V, win), 'text/plain'));
  act('b-copy', some(() => EDU.copy(V))); act('b-copy2', some(() => EDU.copy(V))); act('b-txt', saveTxt); act('b-print', some(() => { sheet(); window.print(); })); act('b-open', () => $('file').click()); act('b-pin', () => { flush(); if (C.id) pin(C.id); else EDU.toast(t('empty'), 4000); }); act('b-bin', () => { flush(); if (C.id) toBin(C.id); else EDU.toast(t('empty'), 4000); });
  $('b-share').hidden = !navigator.share; act('b-share', some(() => { navigator.share({ text: V }).catch((e) => { if (!e || e.name !== 'AbortError') EDU.copy(V); }); }));
  const letters = (d) => { const n = Math.max(0, Math.min(SIZES.length - 1, (Number.isInteger(set.size) && SIZES[set.size] ? set.size : 1) + d)); if (d) choose({ size: n }); else set.size = n; $('ed').style.setProperty('--np-fs', SIZES[n] + 'px'); $('b-less').disabled = !n; $('b-big').disabled = n === SIZES.length - 1; if (F) paint(); };
  act('b-less', () => letters(-1), true); act('b-big', () => letters(1), true); act('b-box', box); act('b-time', stamp); act('b-undo', undo); act('b-redo', redo);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!$('menu').hidden) { e.preventDefault(); menu(false, true); } else if (F && $('edit').contains(document.activeElement)) { e.preventDefault(); seekOff(true); } return; }
    if (e.isComposing || (phone.matches && EDU.pane.now !== 'tool')) return; const k = /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : /^Key/.test(e.code || '') ? e.code.slice(3).toLowerCase() : '', ctrl = (e.ctrlKey || e.metaKey) && !e.altKey, alt = e.altKey && !e.ctrlKey && !e.metaKey, f = ctrl && !e.shiftKey ? { s: () => { const ok = save(); EDU.toast(t(ok ? 'saved_local' : 'ns_h')); }, f: () => seekOn(), h: e.metaKey ? null : () => seekOn(true) }[k] : alt && !e.shiftKey ? { n: fresh, x: box, i: stamp }[k] : null;
    if (f) { e.preventDefault(); return f(); } if (document.activeElement === ta && ctrl && (k === 'z' || k === 'y')) { e.preventDefault(); if (k === 'y' || e.shiftKey) redo(); else undo(); }
  });

  /* ---------- on paper ---------- */
  function sheet() { $('paper').replaceChildren(...V.replace(/\n+$/, '').split('\n').map((l) => el('p', { dir: 'auto', text: l || '\u00a0' }))); }
  addEventListener('beforeprint', () => { flush(); sheet(); });        /* the sheet stays until the next change: phones draw it after the page has been told that printing is over */

  /* ---------- files ---------- */
  const iso = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function backup() { flush(); if (!M.size) return EDU.toast(t('empty'), 4000); lasting(true); EDU.download('notes-backup-' + iso() + '.json', N.pack([...M], now()), 'application/json'); choose({ bk: now() }); draw(); }
  function restore(x) {
    flush(); read(); const L = N.merge(M, x, newId); if (!L.length) return EDU.toast(t('added_0'), 5000); const n = L.reduce((s, [id, r]) => s + N.size(r) - (W.get(id) || 0), 0); if (total + n > CAP) return big();
    putAll(L); state(); if (!V.trim()) next(); draw(); EDU.toast(t('added', { n: EDU.fmt(L.length) }), 5000);
  }
  async function take(files, only) {
    let last = null; for (const f of files) {
      if (f.size > N.LIMIT * 3 + 1000) { big(); continue; } let v = null; try { v = N.decode(new Uint8Array(await f.arrayBuffer())); } catch (e) { v = null; }
      if (v !== null && v.includes('"online-notepad"') && /^\s*\{/.test(v)) { let x = null; try { x = JSON.parse(v); } catch (e) { x = null; } if (N.isPack(x)) { restore(x); continue; } } if (only) { EDU.toast(t('restore_bad'), 6000); continue; }
      if (v === null) { EDU.toast(t('not_text', { name: f.name }), 7000); continue; } if (!v.trim()) { EDU.toast(t('empty'), 5000); continue; } flush();
      const same = live().find((x) => x[1].t === v); if (same) { last = [same[0], f.name]; continue; } const r = { t: v, c: now(), m: now(), p: 0, d: 0 }; if (N.size(r) > room()) { big(); continue; } const id = newId(); keep(id, r); put(id); last = [id, f.name];
    } if (last) { open(last[0], mouse); front(); EDU.toast(t('file_opened', { name: last[1] }), 4000); }
  }
  const pick = (i, only) => { $(i).onchange = () => { const L = [...$(i).files]; $(i).value = ''; if (L.length) take(L, only); }; }; pick('file', false); pick('bfile', true);
  $('b-back').onclick = $('r-save').onclick = backup; $('b-rest').onclick = () => $('bfile').click(); $('r-no').onclick = () => { choose({ no: now() }); draw(); };
  const holds = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files'); let over = 0;
  addEventListener('dragover', (e) => { if (!holds(e)) return; e.preventDefault(); $('ed').classList.add('drop'); clearTimeout(over); over = setTimeout(() => $('ed').classList.remove('drop'), 300); }); addEventListener('drop', (e) => { if (!holds(e)) return; e.preventDefault(); $('ed').classList.remove('drop'); take([...e.dataTransfer.files], false); });

  /* ---------- a phone's keyboard: the writing takes the room above it, the last line never lies under the keys ---------- */
  const vv = window.visualViewport;
  function keys() {
    const a = document.activeElement, on = !!vv && phone.matches && vv.scale < 1.05 && $('edit').contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName) && innerHeight - vv.height > 120, was = document.body.classList.contains('np-kb'), R = document.documentElement.style;
    if (on) { R.setProperty('--np-top', vv.offsetTop + 'px'); R.setProperty('--np-see', vv.height + 'px'); R.setProperty('--np-kb', Math.max(0, innerHeight - vv.height - 60) + 'px'); } else R.removeProperty('--np-kb');
    document.body.classList.toggle('np-kb', on); if (on && (!was || keys.h !== vv.height)) see(ta.selectionEnd); keys.h = vv ? vv.height : 0;
  }
  if (vv) { vv.addEventListener('resize', keys); vv.addEventListener('scroll', keys); } document.addEventListener('focusin', keys); document.addEventListener('focusout', () => setTimeout(keys, 60)); addEventListener('resize', () => { if (F) paint(); });

  /* ---------- start ---------- */
  blocked = store.set('try', 1) === false; store.remove('try'); $('saf').hidden = !safari; read(); letters(0);
  const c = M.get(set.cur), any = live(); if (c && !c.d) open(set.cur); else if (set.cur && any.length) next(); else open(null); draw(); if (mouse) ta.focus({ preventScroll: true });
  EDU.onLang(() => { state(); words(); draw(); if (F) told(); if (tip.k) tipOn(); });
  window.__appTest = { M, U, N, get cur() { return C.id; }, get total() { return total; }, get text() { return V; }, get dirty() { return dirty; }, get rows() { return draw.n; }, save, open, draw, fresh, read, take };
})();
