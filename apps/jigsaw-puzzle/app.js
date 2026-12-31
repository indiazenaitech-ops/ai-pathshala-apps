/* Jigsaw Puzzle. cut.js = how a picture is cut and how pieces join, pictures.js = our own pictures, this file = choosing, the desk, saving.
   A puzzle is one entry in EDU.store('jigsaw-puzzle'), written after every move; only the bytes of a person's own photo lie in IndexedDB. Nothing leaves the device.
   Drawing: one canvas for the table, drawn again only after a move, a zoom or a shift; the piece in the hand is a small canvas of its own that only changes its place, so 200 pieces move as lightly as 6. */
(function () {
  'use strict';
  const J = window.JigsawCut, PICS = window.JIGSAW_PICTURES, store = EDU.store('jigsaw-puzzle'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'jigsaw-puzzle', title: 'app_title', waKey: 'shell_wa_tool', wide: true });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const SIDE = '(min-width: 900px), (max-width: 899px) and (max-height: 560px) and (orientation: landscape)', side = () => matchMedia(SIDE).matches;
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';
  const ICON = {
    back: '<path d="M15 5l-7 7 7 7"/>', eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.900"/>', less: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M7.500 10.500h6M15.500 15.500l5 5"/>',
    more: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M7.500 10.500h6M10.500 7.500v6M15.500 15.500l5 5"/>', menu: '<circle cx="5" cy="12" r="1.400"/><circle cx="12" cy="12" r="1.400"/><circle cx="19" cy="12" r="1.400"/>', turn: '<path d="M20 12a8 8 0 1 1-2.600-5.900M20 3v5h-5"/>',
    pic: '<path d="M3.500 5h17v14h-17z"/><circle cx="8.500" cy="9.500" r="1.600"/><path d="m4 18 5.500-5.500 3.500 3.500 3-3 4.500 4.500"/>', put: '<path d="M4 4h7v7H4zM13 13h7v7h-7z"/><path d="M15 5l4 0 0 4M19 5l-5 5"/>', tidy: '<path d="M3 13h5l1.500 3h5L16 13h5v6H3zM12 3v7M8.500 7l3.500 3.500L15.500 7"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
    sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', pause: '<path d="M8 5v14M16 5v14"/>', again: '<path d="M4 12a8 8 0 1 0 2.600-5.900M4 3v5h5"/>', save: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4 20h16"/>', del: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  const icon = (n, s, c) => { const b = document.createElement('span'); b.innerHTML = `<svg viewBox="0 0 24 24" width="${s || 24}" height="${s || 24}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${c ? ` class="${c}"` : ''}>${ICON[n]}</svg>`; return b.firstChild; };
  const setIcon = (b, n, name, c) => { if (b.title === name && b.firstChild) return; b.replaceChildren(icon(n, 24, c)); b.setAttribute('aria-label', name); b.title = name; };

  /* canvases are counted: after a puzzle is closed none of its memory may stay (some phones give a page very little) */
  const alive = new Set(), cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); alive.add(c); return c; }, drop = (c) => { if (c) { c.width = c.height = 0; alive.delete(c); } };
  const bytes = () => { let n = 0; alive.forEach((c) => { n += c.width * c.height * 4; }); return n; };

  /* ---------- what is kept ---------- */
  const raw = store.get('ui', {}), ui = { n: J.SIZES.includes(raw && raw.n) ? raw.n : 24, turned: !!(raw && raw.turned), help: !(raw && raw.help === false), clock: !!(raw && raw.clock), snd: !(raw && raw.snd === false) }, keepUi = () => store.set('ui', ui);
  let told = false; const cannot = () => { if (!told) { told = true; EDU.toast(t('no_keep'), 5000); } };
  const isId = (s) => typeof s === 'string' && /^[a-z0-9]{3,24}$/.test(s), whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const readList = () => { const l = store.get('going', []); return (Array.isArray(l) ? l : []).filter((e) => e && isId(e.id) && whole(e.n, 4, 400) && whole(e.on, 0, e.n)).map((e) => ({ id: e.id, n: e.n, on: e.on, pic: PICS.list.some((p) => p[0] === e.pic) ? e.pic : '', th: typeof e.th === 'string' && e.th.startsWith('data:image/') ? e.th : '' })); };
  let going = readList(), loose = false; /* loose: the browser did not take the list, so only this page has it */
  /* The game may be open in two tabs. So the stored list is read again before every change: a tab that wrote back its old copy would throw away what was begun in the other one. */
  const change = (f) => { if (!loose) going = readList(); f(); loose = !store.set('going', going); if (loose) cannot(); }, without = (id) => change(() => { going = going.filter((e) => e.id !== id); });
  window.addEventListener('storage', (e) => { if (!loose && (!e.key || e.key === 'edu.jigsaw-puzzle.going')) { going = readList(); if (!$('pick').hidden) shelf(); } });
  const kept = {}; /* in case the browser keeps nothing: at least until the page is closed */
  function readGame(id) {
    const d = kept[id] || store.get('g.' + id, null); if (!d || typeof d !== 'object') return null; const own = typeof d.pic === 'string' && PICS.list.some((p) => p[0] === d.pic);
    if (!whole(d.C, 2, 40) || !whole(d.R, 2, 40) || d.C * d.R > 400 || !whole(d.W, 300, 1400) || !whole(d.H, 300, 1400) || !whole(d.seed, 0, 4294967295) || (!own && !isId(d.photo))) return null;
    return { id, pic: own ? d.pic : '', day: whole(d.day, 0, 1e6) ? d.day : 0, photo: own ? '' : d.photo, C: d.C, R: d.R, W: d.W, H: d.H, seed: d.seed, turned: !!d.turned, time: typeof d.time === 'number' && d.time >= 0 && d.time < 1e10 ? d.time : 0, tab: Array.isArray(d.tab) && d.tab.length === 4 && d.tab.every((v) => typeof v === 'number' && isFinite(v)) ? d.tab : null, game: d.game };
  }
  const photos = (() => { /* id -> bytes of a JPEG. get() gives null when there is no such photo, undefined when it could not be read just now */
    const mem = {}; let db = null; const open = () => db || (db = new Promise((ok, no) => { const q = indexedDB.open('aip-jigsaw', 1); q.onupgradeneeded = () => q.result.createObjectStore('photos'); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => no(q.error); }));
    const once = (mode, f) => open().then((d) => new Promise((ok, no) => { const x = d.transaction('photos', mode), q = f(x.objectStore('photos')); x.oncomplete = () => ok(q && q.result); x.onerror = x.onabort = () => no(x.error); }));
    const run = (mode, f) => once(mode, f).catch(() => { db = null; return once(mode, f); }); /* a phone may drop the connection while the page sleeps: open it once more */
    return { put: (id, b) => { mem[id] = b; return run('readwrite', (s) => s.put(b, id)).then(() => { delete mem[id]; return true; }, () => false); }, get: (id) => mem[id] ? Promise.resolve(mem[id]) : run('readonly', (s) => s.get(id)).then((b) => b || null, () => undefined), del: (id) => { delete mem[id]; return run('readwrite', (s) => s.delete(id)).catch(() => 0); }, keys: () => run('readonly', (s) => s.getAllKeys()).catch(() => []) };
  })();

  /* ---------- choosing ---------- */
  const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const daily = () => ({ pic: PICS.list[today() % PICS.list.length][0], day: today() }), newSeed = () => Math.floor(Math.random() * 4294967296);
  let cur = Object.assign({ today: true }, daily()), photo = null, seed = newSeed(), pv = null, plainAt = {};
  const ratio = () => { if (cur.photo) return photo.width / photo.height; const s = PICS.size(cur.pic); return s[0] / s[1]; }, nameOf = (id) => id ? t('p_' + id) : t('photo_b');
  function box() { const r = $('view').getBoundingClientRect(), a = ratio(), w = Math.min(r.width || 340, (r.height || 243) * a); return [w, w / a]; }
  function preview(fresh) {
    if (!$('desk').hidden) return; const [w, h] = box(), d = dpr(), f = J.frame(ratio()), p = J.plan(ui.n, ratio());
    if (fresh || !pv || Math.abs(pv.width - w * d) > 2) { drop(pv); pv = cv(w * d, h * d); const x = pv.getContext('2d'); if (cur.photo) { x.imageSmoothingQuality = 'high'; x.drawImage(photo, 0, 0, pv.width, pv.height); } else { x.scale(pv.width / f.W, pv.height / f.H); PICS.draw(x, cur.pic, cur.day); } plainAt = {}; }
    let c = $('view').querySelector('canvas'); if (!c) { c = document.createElement('canvas'); c.setAttribute('role', 'img'); $('view').prepend(c); }
    c.width = pv.width; c.height = pv.height; c.style.width = w + 'px'; c.style.height = h + 'px'; c.setAttribute('aria-label', nameOf(cur.photo ? '' : cur.pic));
    const x = c.getContext('2d'), k = c.width / f.W; x.drawImage(pv, 0, 0); x.scale(k, k); lines(x, J.make(p.C, p.R, f.W, f.H, seed), 1 / k * d); sizes(); fits();
  }
  /* the cut, dark and light side by side: to be seen on every picture. u = one screen pixel in picture units */
  function lines(x, cut, u) { for (const [w, c] of [[2.4, 'rgba(0,0,0,.5)'], [1, 'rgba(255,255,255,.85)']]) { x.beginPath(); for (const p of cut.hz.concat(cut.vt)) { if (p.length === 4) continue; x.moveTo(p[0], p[1]); for (let m = 2; m < 20; m += 6) x.bezierCurveTo(p[m], p[m + 1], p[m + 2], p[m + 3], p[m + 4], p[m + 5]); } x.lineWidth = w * u; x.strokeStyle = c; x.stroke(); } }
  /* how large a piece would be on this screen */
  function room() { const w = innerWidth, h = innerHeight; if (matchMedia('(min-width: 900px)').matches) return [Math.min(w, 1500) - 400, h - 110]; if (side()) return [w * .56 - 24, h - 142]; return [w - 24, h - 330]; }
  const pieceAt = (n) => { const [w, h] = room(), f = J.frame(ratio()), p = J.plan(n, ratio()); return Math.min(f.W / p.C, f.H / p.R) * Math.min(w / f.W, h / f.H); };
  /* the share of places with nothing on them: plain sky, a white wall. 100 places of the picture are looked at */
  function plain(n) {
    if (plainAt[n] !== undefined) return plainAt[n]; const p = J.plan(n, ratio()), w = p.C * 8, h = p.R * 8, c = cv(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(pv, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; let bad = 0;
    for (let r = 0; r < p.R; r++) for (let q = 0; q < p.C; q++) { const s = [0, 0, 0], z = [0, 0, 0]; for (let b = 0; b < 8; b++) for (let a = 0; a < 8; a++) { const o = ((r * 8 + b) * w + q * 8 + a) * 4; for (let m = 0; m < 3; m++) { const v = d[o + m]; s[m] += v; z[m] += v * v; } } let v = 0; for (let m = 0; m < 3; m++) v += z[m] / 64 - (s[m] / 64) * (s[m] / 64); if (Math.sqrt(v) < 9) bad++; }
    drop(c); return (plainAt[n] = bad / (p.C * p.R));
  }
  function fits() {
    let up = 6; for (const n of J.SIZES) if (pieceAt(n) >= 38) up = n; const k = J.plan(up, ratio()).n, n = $('fits'); n.replaceChildren();
    if (plain(ui.n) >= .25) n.append(el('b', { text: t('plain') })); n.append(t(ui.n > up ? 'fits_over' : 'fits', { n: k })); n.dataset.up = up; n.dataset.plain = Math.round(plain(ui.n) * 100);
  }
  const sizeBtn = J.SIZES.map((n) => el('button', { type: 'button', class: 'jp-size', id: 'size-' + n, onclick: () => { ui.n = n; keepUi(); preview(); } })); $('sizes').append(...sizeBtn);
  function sizes() { J.SIZES.forEach((n, i) => { const b = sizeBtn[i], k = J.plan(n, ratio()).n; b.textContent = k; b.setAttribute('aria-label', t('n_pieces', { n: k })); b.setAttribute('aria-pressed', ui.n === n); }); }
  function marks() { $('way-photo').setAttribute('aria-pressed', !!cur.photo); $('way-today').setAttribute('aria-pressed', !!cur.today); for (const c of $('grid').children) c.setAttribute('aria-pressed', !cur.photo && !cur.today && cur.pic === c.dataset.id); const b = $('view').querySelector('button'); if (b) b.remove(); if (cur.photo) { const b = el('button', { type: 'button', class: 'btn', id: 'btn-rot', onclick: rotate }, icon('turn', 22), el('span', { text: t('turn_photo') })); $('view').append(b); } }
  function choose(c, up) { cur = c; if (!c.photo && photo) { drop(photo); photo = null; } seed = newSeed(); marks(); preview(true); if (up) { const y = $('view').getBoundingClientRect().top + scrollY - 150; if (scrollY > y) scrollTo({ top: Math.max(0, y), behavior: calm() ? 'auto' : 'smooth' }); } }
  $('way-today').onclick = () => choose(Object.assign({ today: true }, daily()));
  $('opt-turned').checked = ui.turned; $('opt-turned').onchange = () => { ui.turned = $('opt-turned').checked; keepUi(); };

  /* a photo: any size, lying on its side (the browser reads the camera's note), see-through parts become white */
  let busy = 0;
  async function take(file) {
    if (!file) return; const my = ++busy, url = URL.createObjectURL(file), img = new Image(); try {
      img.src = url; await (img.decode ? img.decode() : new Promise((ok, no) => { img.onload = ok; img.onerror = no; })); if (my !== busy) return; let w = img.naturalWidth, h = img.naturalHeight; if (!w || !h) { w = h = 1000; }
      if (Math.min(w, h) < 60) { EDU.toast(t('small_photo'), 5000); return; } let sx = 0, sy = 0, sw = w, sh = h; if (w / h > 2.4) { sw = h * 2.4; sx = (w - sw) / 2; } else if (h / w > 2.4) { sh = w * 2.4; sy = (h - sh) / 2; }
      const k = Math.min(1, 1800 / Math.max(sw, sh)), c = cv(sw * k, sh * k), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height); x.getImageData(0, 0, 1, 1); drop(photo); photo = c; choose({ photo: true }, true);
    } catch (e) { if (my === busy) EDU.toast(t('err_open'), 5000); } finally { URL.revokeObjectURL(url); img.src = ''; }
  }
  $('way-photo').onclick = () => EDU.pickFile('image/*').then(take);
  function rotate() { const c = cv(photo.height, photo.width), x = c.getContext('2d'); x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(photo, 0, 0); drop(photo); photo = c; seed = newSeed(); preview(true); }
  document.addEventListener('dragover', (e) => { if (!$('pick').hidden) e.preventDefault(); }); document.addEventListener('drop', (e) => { if ($('pick').hidden) return; e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) take(f); });

  /* the gallery: small pictures are drawn when they come into sight, one after another */
  const queue = []; let running = false;
  function work() { const c = queue.shift(); if (!c) { running = false; return; } if (!$('pick').hidden) { const id = c.parentNode.dataset.id, [W, H] = PICS.size(id), s = Math.min(W, H), x = c.getContext('2d'); c.width = c.height = 240; x.scale(240 / s, 240 / s); x.translate((s - W) / 2, (s - H) / 2); PICS.draw(x, id, 0); } else { queue.unshift(c); running = false; return; } setTimeout(work, 30); }
  const go = () => { if (!running && queue.length) { running = true; setTimeout(work, 60); } };
  const seen = 'IntersectionObserver' in window ? new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { seen.unobserve(e.target); queue.push(e.target); } go(); }, { rootMargin: '200px' }) : null;
  $('grid').append(...PICS.list.map(([id]) => { const c = el('canvas', { 'aria-hidden': 'true' }), b = el('button', { type: 'button', class: 'jp-card', 'aria-pressed': 'false', onclick: () => choose({ pic: id, day: 0 }, true) }, c, el('span', { i18n: 'p_' + id })); b.dataset.id = id; if (seen) seen.observe(c); else queue.push(c); return b; })); go();

  /* puzzles that were begun */
  function shelf() {
    $('going').hidden = !going.length; $('going-row').replaceChildren(...going.map((e) => { const nm = nameOf(e.pic), im = el('img', { alt: '', width: 66, height: 66 }); if (e.th) im.src = e.th;
      return el('div', { class: 'jp-go' }, el('button', { type: 'button', class: 'jp-open', title: t('going_h'), onclick: () => openGame(e.id, true) }, im, el('span', { text: nm }, el('small', { dir: 'ltr', text: e.on + ' / ' + e.n }))), el('button', { type: 'button', class: 'jp-del', 'aria-label': t('delete') + ' · ' + nm, title: t('delete'), onclick: () => remove(e.id) }, icon('del', 20))); }));
  }
  let undoBox = null; const bin = {};
  function undoBar(text, fn, end) { if (undoBox) undoBox.close(); let over = false; const n = el('div', { class: 'jp-undo', role: 'status' }, el('span', { text }), el('button', { type: 'button', class: 'btn', id: 'btn-undo', text: t('undo'), onclick: () => { over = true; n.close(); fn(); } })); const h = setTimeout(() => n.close(), 9000); n.close = () => { clearTimeout(h); n.remove(); if (undoBox === n) undoBox = null; if (!over) { over = true; if (end) end(); } }; undoBox = n; ($('desk').hidden ? document.body : $('strip')).append(n); } /* while playing it lies over the line of words, never over the pieces */
  const binned = () => store.set('bin', Object.keys(bin));
  function forget(id, d) { delete kept[id]; delete bin[id]; binned(); store.remove('g.' + id); if (d && d.photo && !going.some((e) => { const o = readGame(e.id); return o && o.photo === d.photo; })) photos.del(d.photo); }
  function remove(id) {
    let at = -1, e = null; const d = readGame(id); change(() => { at = going.findIndex((v) => v.id === id); if (at >= 0) [e] = going.splice(at, 1); }); shelf(); if (!e) return; bin[id] = 1; binned();
    undoBar(t('removed'), () => { delete bin[id]; binned(); change(() => { if (!going.some((v) => v.id === id)) going.splice(Math.min(at, going.length), 0, e); }); shelf(); }, () => forget(id, d)); const b = $('going-row').querySelector('.jp-open') || $('way-photo'); b.focus({ preventScroll: true });
  }

  /* ---------- a puzzle on the desk ---------- */
  let g = null;      /* the open puzzle: { rec, cut, G, pic, rows, soft, laid, q, ... } */
  let token = 0, view = { k: 1, x: 0, y: 0 }, z = 1, k0 = 1, bx = 0, by = 0, sw = 0, sh = 0, T = [0, 0, 1, 1], hold = null, act = null, sel = -1, cell = -1, edges = false, note = '', was = 0, paused = false, frozen = 0, dirty = false, tick = 0;
  const table = el('canvas', { id: 'table', tabindex: '0', role: 'application' }), hand = el('canvas', { class: 'jp-hand', 'aria-hidden': 'true' }), ctx = table.getContext('2d'); $('stage').append(table); document.body.append(hand);
  const pieceName = (i) => t('pc_name', { n: g.num[i], k: t('k_' + J.kind(g.cut, i)), c: t('col_' + g.col[i]).toLowerCase() }), placeName = (i) => t('row_col', { r: Math.floor(i / g.cut.C) + 1, c: i % g.cut.C + 1 });

  async function start() {
    const f = J.frame(ratio()), p = J.plan(ui.n, ratio()), id = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), rec = { id, pic: cur.photo ? '' : cur.pic, day: cur.day || 0, photo: '', C: p.C, R: p.R, W: f.W, H: f.H, seed, turned: ui.turned, time: 0 };
    if (cur.photo) { const my = ++busy, b = await new Promise((ok) => photo.toBlob(ok, 'image/jpeg', .92)); if (my !== busy || !photo) return; rec.photo = id; if (b && !(await photos.put(id, await b.arrayBuffer()))) cannot(); }
    begin(rec);
  }
  function begin(rec) {
    const G = new J.Game(J.make(rec.C, rec.R, rec.W, rec.H, rec.seed), rec.turned), e = { id: rec.id, n: rec.C * rec.R, on: 0, pic: rec.pic, th: '' }; rec.game = G.pack(); kept[rec.id] = rec; if (store.set('g.' + rec.id, rec)) delete kept[rec.id]; else cannot(); change(() => going.unshift(e)); openGame(rec.id, true);
  }
  $('btn-start').onclick = () => { if (!$('btn-start').disabled) { $('btn-start').disabled = true; start().finally(() => { $('btn-start').disabled = false; }); } };

  async function paint(rec, long) {
    const k = long / Math.max(rec.W, rec.H), sheet = () => cv(rec.W * k, rec.H * k); if (rec.pic) { const c = sheet(), x = c.getContext('2d'); x.scale(c.width / rec.W, c.height / rec.H); PICS.draw(x, rec.pic, rec.day); return c; }
    const b = await photos.get(rec.photo); if (!b) return b; const url = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })), img = new Image(); let c = null; try { img.src = url; await img.decode(); c = sheet(); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c; } catch (e) { drop(c); return undefined; } finally { URL.revokeObjectURL(url); }
  }
  const pause0 = () => new Promise((ok) => setTimeout(ok, 0));
  let pushed = !!(history.state && isId(history.state.jp)), skipPop = false, from = 0;
  async function openGame(id, push) {
    const rec = readGame(id); if (g) shut(true); if (!rec) { without(id); shelf(); EDU.toast(t('lost'), 4000); return; }
    const my = ++token, cut = J.make(rec.C, rec.R, rec.W, rec.H, rec.seed), G = J.Game.open(cut, rec.turned, rec.game); from = scrollY; if (undoBox) undoBox.close();
    try { if (push) { history.pushState({ jp: id }, ''); pushed = true; } else if (pushed) history.replaceState({ jp: id }, ''); } catch (e) { }
    drop(pv); pv = null; if (photo) { drop(photo); photo = null; cur = Object.assign({ today: true }, daily()); marks(); }
    g = { rec, cut, G, ready: false, rows: [], soft: [] }; const r = J.rng(rec.seed ^ 77), ids = Array.from({ length: cut.n }, (v, i) => i + 1); for (let i = ids.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [ids[i], ids[k]] = [ids[k], ids[i]]; } g.num = ids; g.col = new Array(cut.n).fill('grey');
    z = 1; sel = cell = -1; edges = false; paused = false; hold = act = null; frozen = 0; was = 0; note = G.placed || G.list.length ? '' : t('drag_first');
    $('pick').hidden = true; $('desk').hidden = false; $('desk').classList.toggle('jp-many', cut.n > 26); $('end').hidden = true; $('tray').hidden = $('strip').hidden = false; $('tray').replaceChildren(); $('tray').scrollLeft = $('tray').scrollTop = 0; over('wait'); bar(); say(); scrollTo(0, 0); fit(); await pause0(); if (my !== token) return;
    const stageLong = Math.max(rec.W, rec.H) * k0 * dpr(), pic = await paint(rec, clamp(Math.round(stageLong * 1.6), 900, cut.n > 60 ? 1800 : 1500)); if (my !== token) { drop(pic); return; }
    if (!pic) { shut(); back(); if (pic === null) { without(id); forget(id, rec); shelf(); } EDU.toast(t(pic === null ? 'lost' : 'err_open'), 5000); return; } /* only a photo that is really gone ends the puzzle: with a full memory or a busy store it waits on the shelf */
    g.pic = pic; if (!(await sprites(my))) return; g.laid = cv(pic.width, pic.height); for (const i of G.home.m) lay(i); colours();
    const e = going.find((v) => v.id === id); if (e && !e.th) { const s = 132, c = cv(s, s), m = Math.min(pic.width, pic.height); c.getContext('2d').drawImage(pic, (pic.width - m) / 2, (pic.height - m) / 2, m, m, 0, 0, s, s); const th = c.toDataURL('image/jpeg', .75); drop(c); change(() => { const e = going.find((v) => v.id === id); if (e) e.th = th; }); }
    g.ready = true; over(''); if (rec.tab) { T = rec.tab; } fit(true); if (G.done) finish(true); else tray(); draw(); bar(); say(); clearInterval(tick); tick = setInterval(second, 1000); last = performance.now();
  }
  /* every piece once as a small picture with a light and a dark rim, one strip per row, and its soft shadow at a quarter of the size */
  async function sprites(my) {
    const { cut, pic, rec } = g, q = g.q = pic.width / rec.W, e = g.e = .37 * cut.s, w = g.pw = Math.ceil((cut.cw + 2 * e) * q), h = g.ph = Math.ceil((cut.ch + 2 * e) * q), a = g.sw = Math.max(4, Math.ceil(w / 4)), b = g.sh = Math.max(4, Math.ceil(h / 4)); let t0 = performance.now(); const rim = Math.max(1.5 / q, cut.s * .036);
    for (let r = 0; r < cut.R; r++) {
      const c = cv(w * cut.C, h), s = cv(a * cut.C, b), x = c.getContext('2d'), y = s.getContext('2d'); g.rows.push(c); g.soft.push(s); y.fillStyle = 'rgba(0,0,0,.42)';
      for (let k = 0; k < cut.C; k++) {
        const i = r * cut.C + k, ox = k * cut.cw - e, oy = r * cut.ch - e; x.save(); x.setTransform(q, 0, 0, q, k * w - ox * q, -oy * q); x.beginPath(); J.trace(x, cut, i); x.clip(); x.drawImage(pic, 0, 0, rec.W, rec.H); const o = rim * .42; x.lineWidth = rim; x.lineJoin = 'round';
        for (const [d, col] of [[o, 'rgba(255,255,255,.45)'], [-o, 'rgba(0,0,0,.36)']]) { x.beginPath(); x.translate(d, d); J.trace(x, cut, i); x.translate(-d, -d); x.strokeStyle = col; x.stroke(); } x.restore();
        y.setTransform(a / w * q, 0, 0, b / h * q, k * a - ox * q * a / w, -oy * q * b / h); y.beginPath(); J.trace(y, cut, i); y.fill();
      }
      if (performance.now() - t0 > 14) { await pause0(); if (my !== token) return false; t0 = performance.now(); }
    } return true;
  }
  const piece = (x, i, strips, w, h) => { const c = i % g.cut.C, r = (i - c) / g.cut.C; x.drawImage(strips[r], c * w, 0, w, h, c * g.cut.cw - g.e, r * g.cut.ch - g.e, g.pw / g.q, g.ph / g.q); };
  const lay = (i) => { const x = g.laid.getContext('2d'); x.setTransform(g.laid.width / g.rec.W, 0, 0, g.laid.height / g.rec.H, 0, 0); piece(x, i, g.rows, g.pw, g.ph); };
  function group(x, m, s, up) { const o = g.cut.s * (up ? .09 : .035); x.save(); x.translate(m.x + o, m.y + o * 1.5); x.rotate(m.r * Math.PI / 2); for (const i of m.m) piece(x, i, g.soft, g.sw, g.sh); x.restore(); x.save(); x.translate(m.x, m.y); x.rotate(m.r * Math.PI / 2); for (const i of m.m) piece(x, i, g.rows, g.pw, g.ph); x.restore(); }
  /* the main colour of every piece, for its name */
  const COL = [['red', 205, 45, 45], ['red', 130, 25, 35], ['orange', 240, 140, 45], ['orange', 255, 175, 110], ['yellow', 245, 215, 80], ['yellow', 252, 236, 170], ['green', 85, 160, 75], ['green', 20, 75, 58], ['green', 160, 205, 110], ['blue', 60, 125, 205], ['blue', 28, 40, 105], ['blue', 135, 205, 240], ['purple', 125, 80, 180], ['purple', 75, 40, 100], ['pink', 240, 145, 185], ['brown', 120, 78, 50], ['brown', 175, 125, 85], ['black', 22, 22, 28], ['white', 246, 245, 241], ['grey', 140, 142, 148], ['grey', 80, 84, 92]];
  function colours() {
    const { C, R } = g.cut, k = 6, w = C * k, c = cv(w, R * k), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(g.pic, 0, 0, w, R * k); const d = x.getImageData(0, 0, w, R * k).data; drop(c);
    for (let i = 0; i < g.cut.n; i++) {
      const cx = i % C, cy = (i - cx) / C, votes = {}; let top = 0;
      for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) { const o = ((cy * k + b) * w + cx * k + a) * 4; let best = 1e9, n = ''; for (const v of COL) { const e = (d[o] - v[1]) ** 2 * .9 + (d[o + 1] - v[2]) ** 2 * 1.4 + (d[o + 2] - v[3]) ** 2 * .7; if (e < best) { best = e; n = v[0]; } } const m = votes[n] = (votes[n] || 0) + 1; if (m > top) { top = m; g.col[i] = n; } }
    }
  }

  /* where the picture lies: everything that is in sight at zoom 1 is the table */
  function fit(keepOld) {
    if (!g) return; const r = $('stage').getBoundingClientRect(); sw = Math.max(60, r.width); sh = Math.max(60, r.height); const { W, H } = g.rec, f = Math.min(sw / W, sh / H), old = T, had = g.ready || keepOld; k0 = f * (W * H * f * f > .8 * sw * sh ? .91 : .97); bx = (sw - W * k0) / 2; by = side() ? (sh - H * k0) / 2 : Math.min((sh - H * k0) / 2, sh * .03 + 3); T = [-bx / k0, -by / k0, (sw - bx) / k0, (sh - by) / k0];
    if (had) for (const m of g.G.list) { const a = g.G.area(m), cx = (a[0] + a[2]) / 2, cy = (a[1] + a[3]) / 2; if (a[0] < T[0] || a[1] < T[1] || a[2] > T[2] || a[3] > T[3]) { if (cx < 0 || cx > W || cy < 0 || cy > H) { m.x += T[0] + (cx - old[0]) / (old[2] - old[0] || 1) * (T[2] - T[0]) - cx; m.y += T[1] + (cy - old[1]) / (old[3] - old[1] || 1) * (T[3] - T[1]) - cy; } g.G.keep(m, T); } }
    const d = dpr(); if (table.width !== Math.round(sw * d) || table.height !== Math.round(sh * d)) { table.width = Math.round(sw * d); table.height = Math.round(sh * d); } alive.add(table); z = clamp(z, 1, zmax()); place(); draw();
  }
  const zmax = () => g ? clamp(120 / (g.cut.s * k0), 2, 9) : 2;
  function place() { view.k = k0 * z; view.x = z === 1 ? bx : clamp(view.x, sw - T[2] * view.k, -T[0] * view.k); view.y = z === 1 ? by : clamp(view.y, sh - T[3] * view.k, -T[1] * view.k); }
  function zoom(to, px, py) { if (!g || !g.ready) return; to = clamp(to, 1, zmax()); if (Math.abs(to - 1) < .04) to = 1; if (px === undefined) { px = sw / 2; py = sh / 2; if (z === 1 && !side()) py = by + g.rec.H * k0 / 2; } const wx = (px - view.x) / view.k, wy = (py - view.y) / view.k; z = to; view.k = k0 * z; view.x = px - wx * view.k; view.y = py - wy * view.k; place(); draw(); bar(); }
  const toWorld = (cx, cy) => { const r = table.getBoundingClientRect(); return [(cx - r.left - view.x) / view.k, (cy - r.top - view.y) / view.k]; };

  function draw() { if (!dirty) { dirty = true; requestAnimationFrame(redraw); } }
  function redraw() {
    dirty = false; if (!g || frozen || $('desk').hidden) return; const { rec, G, cut } = g, d = table.width / sw, x = ctx, k = view.k; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, table.width, table.height); if (!g.ready) return; x.setTransform(k * d, 0, 0, k * d, view.x * d, view.y * d); x.imageSmoothingQuality = 'medium';
    const light = document.documentElement.getAttribute('data-theme') !== 'dark'; x.fillStyle = light ? '#fff' : '#2b2e35'; x.fillRect(0, 0, rec.W, rec.H); if (ui.help && !G.done) { x.globalAlpha = light ? .34 : .36; x.drawImage(g.pic, 0, 0, rec.W, rec.H); x.globalAlpha = 1; if (cut.n <= 26) lines(x, cut, .8 / k); }
    x.drawImage(g.laid, 0, 0, rec.W, rec.H); x.lineWidth = 1.5 / k; x.strokeStyle = light ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.35)'; x.strokeRect(0, 0, rec.W, rec.H);
    for (const m of G.list) if (!hold || m !== hold.m) group(x, m);
    if (sel >= 0 && !G.own[sel].tray && !G.own[sel].home) { const m = G.own[sel]; x.save(); x.translate(m.x, m.y); x.rotate(m.r * Math.PI / 2); x.beginPath(); for (const i of m.m) J.trace(x, cut, i); x.lineWidth = 3.5 / k; x.strokeStyle = css('--primary'); x.stroke(); x.restore(); }
    if (cell >= 0) { const c = cell % cut.C, r = (cell - c) / cut.C; x.lineWidth = 4 / k; x.strokeStyle = '#000'; x.strokeRect(c * cut.cw, r * cut.ch, cut.cw, cut.ch); x.lineWidth = 2.4 / k; x.strokeStyle = '#ffd23f'; x.strokeRect(c * cut.cw, r * cut.ch, cut.cw, cut.ch); }
  }

  /* ---------- the piece in the hand ---------- */
  function lift(i, px, py, touch, tray) {
    const G = g.G; settleNow(); let m = G.own[i]; hold = { i, touch, sx: px, sy: py, px, py, from: tray ? { at: G.tray.indexOf(i) } : { x: m.x, y: m.y } }; const w = toWorld(px, py); if (tray) { m = G.untray(i); G.centre(i, w[0], w[1]); }
    hold.m = m; G.raise(m); hold.ox = m.x - w[0]; hold.oy = m.y - w[1]; sel = cell = -1; const h = Math.min(g.cut.cw, g.cut.ch) * view.k; hold.up = touch ? clamp(70 - h * .4, 0, 56) : 0;
    const a = G.area(m), p = g.cut.s * .2, W = a[2] - a[0] + 2 * p, H = a[3] - a[1] + 2 * p, d = Math.min(dpr(), Math.sqrt(3.2e6 / (W * H * view.k * view.k))), x = hand.getContext('2d'); hand.width = Math.ceil(W * view.k * d); hand.height = Math.ceil(H * view.k * d); hand.style.width = W * view.k + 'px'; hand.style.height = H * view.k + 'px'; alive.add(hand); hold.hx = a[0] - p - m.x; hold.hy = a[1] - p - m.y;
    x.setTransform(view.k * d, 0, 0, view.k * d, 0, 0); x.translate(p - a[0], p - a[1]); group(x, m, 1, true); hand.style.transition = 'none'; hand.style.display = 'block'; mark(i, true); move(px, py); draw(); if (z > 1 && !hold.raf) hold.raf = requestAnimationFrame(rimPan); note = ''; say();
  }
  const mark = (i, on) => { const b = $('tray').querySelector(`[data-i="${i}"]`); if (b) b.classList.toggle('jp-up', on); };
  const show = () => { const r = table.getBoundingClientRect(), m = hold.m; hand.style.transform = `translate3d(${(r.left + view.x + (m.x + hold.hx) * view.k).toFixed(2)}px,${(r.top + view.y + (m.y + hold.hy) * view.k).toFixed(2)}px,0)`; };
  function move(px, py) { const h = hold; h.px = px; h.py = py; const up = Math.min(h.up, Math.hypot(px - h.sx, py - h.sy) * 1.3), w = toWorld(px, py - up); h.m.x = w[0] + h.ox; h.m.y = w[1] + h.oy; show(); }
  /* at the rim of a picture that was made larger the picture moves along */
  function rimPan() { if (!hold || frozen || z === 1) return; const r = table.getBoundingClientRect(), a = 34, X = hold.px - r.left, Y = hold.py - r.top, ox = view.x, oy = view.y; if (X > -a && X < sw + a && Y > -a && Y < sh + (side() ? a : 0)) { view.x += X < a ? 7 : X > sw - a ? -7 : 0; view.y += Y < a ? 7 : Y > sh - a ? -7 : 0; place(); if (ox !== view.x || oy !== view.y) { move(hold.px, hold.py); draw(); } } hold.raf = requestAnimationFrame(rimPan); }
  function putBack() { if (!hold) return; const h = hold, G = g.G; hold = null; hand.style.display = 'none'; if (h.from.at !== undefined) { G.totray(h.i, h.from.at); mark(h.i, false); } else { h.m.x = h.from.x; h.m.y = h.from.y; } draw(); say(); }
  let ending = null; /* what still has to happen when a piece has glided into its place */
  function settleNow() { if (ending) { const f = ending; ending = null; f(); } }
  function letGo() {
    const h = hold, G = g.G, r = $('tray').getBoundingClientRect(), c = G.middle(h.i), q = table.getBoundingClientRect(), mx = q.left + view.x + c[0] * view.k, my = q.top + view.y + c[1] * view.k, inside = (x, y, top) => x >= r.left && x <= r.right && y >= top && y <= r.bottom + 90;
    if (h.m.m.length === 1 && (inside(mx, my, r.top) || inside(h.px, h.py, side() ? r.top : r.top + r.height * .5))) { hold = null; hand.style.display = 'none'; const b = near(h.px, h.py); G.totray(h.i, b); if (h.from.at !== undefined) { const o = $('tray').querySelector(`[data-i="${h.i}"]`); if (o) { drop(o.firstChild); o.remove(); } } slot(h.i); draw(); done(); return; }
    down(h.m, h.from.at !== undefined ? h.i : -1, tol());
  }
  const tol = () => clamp((g.cut.n <= 26 ? .35 : .28) * g.cut.s, 14 / view.k, .45 * g.cut.s);
  /* a group was put down: keep it on the table, let it snap, let it glide the last bit */
  function down(m, tray, reach) {
    const G = g.G, h = hold; const v = [(0 - view.x) / view.k, (0 - view.y) / view.k, (sw - view.x) / view.k, (sh - view.y) / view.k], a = G.area(m), small = (a[2] - a[0]) < (v[2] - v[0]) * .6 && (a[3] - a[1]) < (v[3] - v[1]) * .6; if (m.r || Math.abs(m.x) > reach || Math.abs(m.y) > reach) G.keep(m, small ? [Math.max(T[0], v[0]), Math.max(T[1], v[1]), Math.min(T[2], v[2]), Math.min(T[3], v[3])] : T);
    const res = G.settle(m, reach); if (!res.home) { G.raise(m); G.list.sort((a, b) => b.m.length - a.m.length); } /* small pieces lie on top: nothing is lost under a large group */ if (tray >= 0) { const b = $('tray').querySelector(`[data-i="${tray}"]`); if (b) gone(b); }
    if (res.home || res.joined) click(res.home); const finishIt = () => { hold = null; frozen = 0; hand.style.display = 'none'; if (res.home) for (const i of m.m) lay(i); if (G.done) { redraw(); finish(); } else draw(); };
    if (h && !calm()) { frozen = 1; hand.style.transition = 'transform .11s ease-out'; show(); ending = finishIt; setTimeout(() => { if (ending === finishIt) settleNow(); }, 120); } else finishIt();
    done(); return res;
  }
  function done() { if (!g.G.tray.length) empty(); bar(); say(); save(); }

  /* ---------- fingers and mouse on the table ---------- */
  const P = new Map(); const ready = () => g && g.ready && !paused && !g.G.done;
  table.addEventListener('pointerdown', (e) => {
    if (e.button || !g || !g.ready || paused || (act && act.tray)) return; settleNow(); P.set(e.pointerId, [e.clientX, e.clientY]); try { table.setPointerCapture(e.pointerId); } catch (x) { }
    if (P.size === 2) { if (hold) putBack(); const [a, b] = [...P.values()]; act = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 }; return; } if (P.size > 2) return;
    const touch = e.pointerType !== 'mouse', w = toWorld(e.clientX, e.clientY), i = g.G.done ? -1 : g.G.hit(w[0], w[1], (touch ? 16 : 3) / view.k); act = { i, touch, x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
  });
  table.addEventListener('pointermove', (e) => {
    if (!P.has(e.pointerId) || !act) { if (e.pointerType === 'mouse' && ready() && !act) { const w = toWorld(e.clientX, e.clientY); table.style.cursor = sel >= 0 ? 'copy' : g.G.hit(w[0], w[1], 0) >= 0 ? 'grab' : z > 1 ? 'move' : 'default'; } return; }
    P.set(e.pointerId, [e.clientX, e.clientY]);
    if (act.pinch) { if (P.size < 2) return; const [a, b] = [...P.values()], r = table.getBoundingClientRect(), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; view.x += mx - act.mx; view.y += my - act.my; act.mx = mx; act.my = my; zoom(act.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / act.pinch, mx - r.left, my - r.top); return; }
    if (hold) { move(e.clientX, e.clientY); return; } const dx = e.clientX - act.x, dy = e.clientY - act.y; if (!act.far && Math.hypot(dx, dy) < (act.touch ? 7 : 4)) return; act.far = true;
    if (act.i >= 0) { lift(act.i, act.x, act.y, act.touch, false); move(e.clientX, e.clientY); } else if (z > 1) { view.x = act.vx + dx; view.y = act.vy + dy; place(); draw(); }
  });
  function up(e, cancel) { if (!P.delete(e.pointerId) || !act) return; if (act.pinch) { if (!P.size) act = null; return; } const a = act; act = null; if (hold) { if (cancel) putBack(); else letGo(); return; } if (!a.far && !cancel) tap(a.i, e.clientX, e.clientY); }
  table.addEventListener('pointerup', (e) => up(e, false)); table.addEventListener('pointercancel', (e) => up(e, true));
  table.addEventListener('wheel', (e) => { if (!g || !g.ready || paused || hold) return; e.preventDefault(); const r = table.getBoundingClientRect(); zoom(z * Math.exp(-clamp(e.deltaY, -120, 120) * .0024), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  table.addEventListener('contextmenu', (e) => e.preventDefault());
  /* a touch without moving: puts the chosen piece here, or turns the piece, or chooses it */
  function tap(i, px, py) {
    if (!ready()) return; const G = g.G, w = toWorld(px, py); cell = -1;
    if (sel >= 0 && !(i >= 0 && G.own[i] === G.own[sel])) { const s = sel, boxed = G.own[s].tray; pick(-1); const m = boxed ? G.untray(s) : G.own[s]; G.centre(s, w[0], w[1]); down(m, boxed ? s : -1, .5 * g.cut.s); return; }
    if (i < 0) return; if (g.rec.turned) { turn(i); return; } if (sel >= 0) pick(-1); else pick(i);
  }
  function pick(i) { const o = sel; sel = i; note = ''; for (const k of [o, i]) if (k >= 0) { const b = $('tray').querySelector(`[data-i="${k}"]`); if (b) b.setAttribute('aria-pressed', k === sel); } draw(); say(); }
  function turn(i) { const G = g.G, m = G.own[i]; if (m.home) return; G.turn(i); if (m.tray) { const b = $('tray').querySelector(`[data-i="${i}"]`); if (b) face(b); if (sel !== i) pick(i); else say(); save(); } else down(m, -1, tol()); }

  /* ---------- the tray ---------- */
  let look = null; const inTray = () => g.G.tray.filter((i) => !edges || J.kind(g.cut, i) !== 'mid');
  function face(b) { const c = b.firstChild, i = +b.dataset.i, r = b.getBoundingClientRect(), d = dpr(), s = Math.max(20, Math.round((r.width || 60) * d)), x = c.getContext('2d'); c.width = c.height = s; alive.add(c); const q = g.cut.box[i], w = q[2] - q[0], h = q[3] - q[1], k = s * .92 / Math.max(w, h, g.cut.s * 1.45); x.translate(s / 2, s / 2); x.rotate(g.G.own[i].r * Math.PI / 2); x.scale(k, k); x.translate(-(q[0] + q[2]) / 2, -(q[1] + q[3]) / 2); x.imageSmoothingQuality = 'high'; piece(x, i, g.rows, g.pw, g.ph); }
  function button(i) { const b = el('button', { type: 'button', class: 'jp-p', 'aria-pressed': i === sel, 'aria-label': pieceName(i), tabindex: '-1' }, el('canvas', { 'aria-hidden': 'true', width: 1, height: 1 })); b.dataset.i = i; if (look) look.observe(b); return b; }
  function tray() {
    if (look) look.disconnect(); for (const b of $('tray').children) if (b.firstChild && b.firstChild.width) drop(b.firstChild); $('tray').replaceChildren(); $('tray').setAttribute('aria-label', t('tray_aria')); if (!g) return;
    look = 'IntersectionObserver' in window ? new IntersectionObserver((l) => { if (g && g.ready) for (const e of l) if (e.isIntersecting) { look.unobserve(e.target); if (e.target.isConnected) face(e.target); } }, { root: $('tray'), rootMargin: '120px' }) : null;
    let l = inTray(); if (!l.length && edges && g.G.tray.length) { edges = false; note = t('edges_done'); l = inTray(); } $('tray').append(...l.map(button)); if (!look) for (const b of $('tray').children) face(b); first(); if (!g.G.tray.length) empty(); $('btn-edges').setAttribute('aria-pressed', edges);
  }
  function first(b) { const o = $('tray').querySelector('.jp-p[tabindex="0"]'); if (b || !o) { b = b || $('tray').querySelector('.jp-p'); if (o && o !== b) o.tabIndex = -1; if (b) b.tabIndex = 0; } }
  function empty() { if (g.G.done || $('tray').querySelector('.jp-p')) return; $('tray').replaceChildren(el('p', { class: 'jp-none', text: t('tray_empty') })); }
  function gone(b) { const f = document.activeElement === b, n = b.nextElementSibling || b.previousElementSibling, was = b.tabIndex === 0; drop(b.firstChild); b.remove(); if (n && was) { first(n); if (f) n.focus({ preventScroll: true }); } if (edges && !inTray().length && g.G.tray.length) { edges = false; note = t('edges_done'); tray(); say(); } }
  /* a piece comes back: into the row at the place where it was let go */
  function slot(i) { const p = $('tray').querySelector('.jp-none'); if (p) p.remove(); if (edges && J.kind(g.cut, i) === 'mid') { note = t('hidden_mid'); return; } const l = inTray(), n = l[l.indexOf(i) + 1], b = button(i), o = n === undefined ? null : $('tray').querySelector(`[data-i="${n}"]`); $('tray').insertBefore(b, o); if (!look) face(b); first(); }
  function near(px, py) { let best = null, d = 1e9; for (const b of $('tray').querySelectorAll('.jp-p')) { const r = b.getBoundingClientRect(), v = Math.hypot(px - r.left - r.width / 2, (py - r.top - r.height / 2) * .8); if (v < d && !b.classList.contains('jp-up')) { d = v; best = b; } } return best ? g.G.tray.filter((v) => !hold || v !== hold.i).indexOf(+best.dataset.i) : 0; }
  const TR = $('tray'); let quiet = false;
  TR.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('.jp-p'); if (!b || e.button || !ready() || act || !e.isPrimary) return; settleNow(); act = { tray: true, b, i: +b.dataset.i, id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' }; if (!act.touch) try { b.setPointerCapture(e.pointerId); } catch (x) { } });
  TR.addEventListener('pointermove', (e) => {
    if (!act || !act.tray || e.pointerId !== act.id) return; if (hold) { move(e.clientX, e.clientY); return; } const dx = e.clientX - act.x, dy = e.clientY - act.y; if (act.touch ? (side() ? Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy) : -dy < 7 || -dy < Math.abs(dx) * .8) : Math.hypot(dx, dy) < 5) return;
    try { act.b.setPointerCapture(e.pointerId); } catch (x) { } if (sel >= 0) pick(-1); lift(act.i, act.x, act.y, act.touch, true); move(e.clientX, e.clientY);
  });
  const trayUp = (e, cancel) => { if (!act || !act.tray || e.pointerId !== act.id) return; act = null; if (!hold) return; quiet = true; setTimeout(() => { quiet = false; }, 0); if (cancel) putBack(); else letGo(); };
  TR.addEventListener('pointerup', (e) => trayUp(e, false)); TR.addEventListener('pointercancel', (e) => trayUp(e, true)); TR.addEventListener('touchmove', (e) => { if (hold) e.preventDefault(); }, { passive: false }); TR.addEventListener('contextmenu', (e) => e.preventDefault()); TR.addEventListener('dragstart', (e) => e.preventDefault());
  TR.addEventListener('wheel', (e) => { if (!side() && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { TR.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  TR.addEventListener('click', (e) => { const b = e.target.closest('.jp-p'); if (!b || quiet || !ready()) return; const i = +b.dataset.i; first(b); if (sel === i) { if (g.rec.turned && e.detail) { turn(i); return; } if (e.detail) { pick(-1); return; } } pick(i); if (!e.detail) { cell = was; table.focus({ preventScroll: true }); draw(); } });
  TR.addEventListener('keydown', (e) => { const b = e.target.closest('.jp-p'); if (!b) return; const l = [...TR.querySelectorAll('.jp-p')], k = l.indexOf(b), to = { ArrowRight: k + 1, ArrowLeft: k - 1, ArrowDown: k + 1, ArrowUp: k - 1, Home: 0, End: l.length - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); const n = l[clamp(to, 0, l.length - 1)]; first(n); n.focus(); } else if ((e.key === 'r' || e.key === 'R') && g.rec.turned && ready()) { e.preventDefault(); turn(+b.dataset.i); } });

  /* the same with keys: choose a piece in the tray, walk over the picture, Enter */
  table.addEventListener('keydown', (e) => {
    if (!ready() || e.ctrlKey || e.metaKey || e.altKey) return; const { C, R } = g.cut, k = e.key, c = Math.max(0, cell), m = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[k];
    if (m) { e.preventDefault(); if (cell >= 0) cell = clamp(Math.floor(c / C) + m[1], 0, R - 1) * C + clamp(c % C + m[0], 0, C - 1); else cell = was; sight(cell); note = placeName(cell); say(); draw(); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (sel < 0) { note = t('choose_first'); say(); return; } if (cell < 0) { cell = was; draw(); return; } const i = sel, p = cell, ok = putAt(i, p); note = t(ok ? 'right_yes' : i === p && g.G.own[i].r ? 'turn_first' : 'right_no'); if (ok && !g.G.done) { const b = TR.querySelector('.jp-p[tabindex="0"]'); if (b) b.focus(); } say(); }
    else if (k === 'Escape') { if (sel >= 0) { const b = TR.querySelector(`[data-i="${sel}"]`); pick(-1); cell = -1; draw(); if (b) b.focus(); } } else if (k === '+' || k === '=') zoom(z * 1.5); else if (k === '-') zoom(z / 1.5); else if ((k === 'r' || k === 'R') && sel >= 0 && g.rec.turned) turn(sel);
  });
  table.addEventListener('focus', () => { if (cell < 0 && table.matches(':focus-visible') && ready()) { cell = was; draw(); } }); table.addEventListener('blur', () => { if (cell >= 0) { was = cell; cell = -1; draw(); } });
  function sight(i) { if (z === 1) return; const { C, cw, ch } = g.cut, x = (i % C) * cw * view.k + view.x, y = Math.floor(i / C) * ch * view.k + view.y; view.x += x < 0 ? -x + 8 : Math.min(0, sw - x - cw * view.k - 8); view.y += y < 0 ? -y + 8 : Math.min(0, sh - y - ch * view.k - 8); place(); }
  /* piece i (with everything joined to it) on place p: true when it belongs there */
  function putAt(i, p) { const G = g.G, m = G.own[i]; if (i !== p || m.r || m.home) return false; if (m.tray) { const b = TR.querySelector(`[data-i="${i}"]`); G.untray(i); m.x = m.y = 0; down(m, b ? i : -1, 1); } else { m.x = m.y = 0; down(m, -1, 1); } sel = -1; return true; }

  /* ---------- words and buttons around it ---------- */
  const clock = (ms) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), p = (v) => String(v).padStart(2, '0'); return (h ? h + ':' : '') + p(Math.floor(s / 60) % 60) + ':' + p(s % 60); };
  function bar() {
    if (!g) return; setIcon($('btn-back'), 'back', t('pics'), 'jp-flip'); const s = $('btn-state'), n = g.cut.n, a = g.G.placed; s.replaceChildren(el('span', { dir: 'ltr', text: a + ' / ' + n })); if (ui.clock) s.append(el('small', { text: clock(g.rec.time) })); if (!g.G.done) s.append(el('span', { class: 'jp-sr', text: ' · ' + t('pause') })); s.title = g.G.done ? '' : t('pause'); s.disabled = g.G.done;
    setIcon($('btn-eye'), 'eye', t('help_on')); $('btn-eye').setAttribute('aria-pressed', ui.help); setIcon($('btn-less'), 'less', t('zoom_less')); setIcon($('btn-more'), 'more', t('zoom_in')); setIcon($('btn-menu'), 'menu', t('menu')); $('btn-less').disabled = z <= 1.01; $('btn-more').disabled = z >= zmax() - .01; $('btn-eye').hidden = g.G.done;
    $('btn-edges').textContent = t('edges'); $('btn-edges').hidden = g.cut.n < 12; setTurn(); table.setAttribute('aria-label', t('stage_aria', { r: g.cut.R, c: g.cut.C }));
  }
  function setTurn() { const b = $('btn-turn'); b.hidden = !(g.rec.turned && sel >= 0); if (!b.hidden && !b.firstChild) { b.append(icon('turn', 22)); } b.setAttribute('aria-label', t('turn_b')); b.title = t('turn_b'); }
  function say() { if (!g) return; const n = $('say'), s = !note && sel >= 0 ? (g.rec.turned ? 'sel_turn' : 'sel_say') : ''; setTurn(); n.textContent = note || (s ? t(s) : nameOf(g.rec.pic)); let f = .92; do { n.style.fontSize = f + 'rem'; f -= .06; } while (f > .66 && n.scrollHeight > n.parentNode.clientHeight + 1); }
  $('btn-turn').onclick = () => { if (sel >= 0 && ready()) turn(sel); };
  $('btn-edges').onclick = () => { if (!ready()) return; edges = !edges; note = ''; if (sel >= 0) pick(-1); tray(); say(); };
  $('btn-eye').onclick = () => { ui.help = !ui.help; keepUi(); bar(); draw(); }; $('btn-less').onclick = () => zoom(z / 1.6); $('btn-more').onclick = () => zoom(z * 1.6);

  /* time counts only while the puzzle is in sight */
  let last = 0; function second() { const n = performance.now(); if (g && g.ready && !paused && !g.G.done && !document.hidden) { g.rec.time += Math.min(2500, n - last); if (ui.clock) { const c = $('btn-state').querySelector('small'); if (c) c.textContent = clock(g.rec.time); } } last = n; }
  function over(kind) { const o = $('over'); o.hidden = !kind; if (!kind) { o.replaceChildren(); return; } if (kind === 'wait') o.replaceChildren(el('p', { class: 'mb0', role: 'status', text: t('wait') })); else { const b = el('button', { type: 'button', class: 'btn btn-primary', id: 'btn-resume', text: t('resume'), onclick: () => stopped(false) }); o.replaceChildren(el('p', { class: 'mb0', text: t('paused') }), b); b.focus({ preventScroll: true }); } }
  function stopped(on) { if (!g || !g.ready || g.G.done || paused === on) return; second(); paused = on; for (const n of [$('stage'), $('tray'), $('strip'), $('bar')]) n.inert = on; over(on ? 'pause' : ''); if (!on) $('btn-state').focus({ preventScroll: true }); save(); }
  $('btn-state').onclick = () => stopped(true);

  function save() { if (!g || !g.ready) return; const { rec, G } = g; rec.game = G.pack(); rec.tab = T.map((v) => Math.round(v)); kept[rec.id] = rec; if (store.set('g.' + rec.id, rec)) delete kept[rec.id]; else cannot(); change(() => { let e = going.find((v) => v.id === rec.id); if (!e) going.unshift(e = { id: rec.id, n: g.cut.n, on: 0, pic: rec.pic, th: '' }); e.on = G.placed; }); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { second(); if (hold && ending) settleNow(); save(); } else { last = performance.now(); if (!g && cur.today && cur.day !== today()) choose(Object.assign({ today: true }, daily())); } }); window.addEventListener('pagehide', () => { settleNow(); if (hold) putBack(); save(); });

  let sound = null; function click(home) { if (!ui.snd) return; try { sound = sound || new (window.AudioContext || window.webkitAudioContext)(); if (sound.state === 'suspended') sound.resume(); const n = sound.currentTime; for (const [f, d, v] of home ? [[540, 0, .16], [810, .055, .13]] : [[430, 0, .15]]) { const o = sound.createOscillator(), a = sound.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, n + d); o.frequency.exponentialRampToValueAtTime(f * .72, n + d + .07); a.gain.setValueAtTime(.0001, n + d); a.gain.exponentialRampToValueAtTime(v, n + d + .006); a.gain.exponentialRampToValueAtTime(.0001, n + d + .1); o.connect(a); a.connect(sound.destination); o.start(n + d); o.stop(n + d + .12); } } catch (e) { } }

  /* ---------- the menu ---------- */
  const sheet = (box, title, end) => { const close = EDU.modal(box, { title, onClose: end }), d = box.closest('.edu-modal'); if (d) d.setAttribute('aria-label', title); const f = box.querySelector('button, select'); if (f) f.focus({ preventScroll: true }); return close; };
  $('btn-menu').onclick = () => {
    if (!g || !g.ready) return; const done = g.G.done, b = (id, ic, key, fn, on) => { const n = el('button', { type: 'button', class: 'btn', id }, icon(ic, 22), el('span', { text: t(key) }), on === undefined ? null : el('i', { 'aria-hidden': 'true', text: on() ? '✓' : '' })); if (on) n.setAttribute('aria-pressed', on()); n.onclick = () => { if (on) { fn(); n.setAttribute('aria-pressed', on()); n.lastChild.textContent = on() ? '✓' : ''; } else { close(); fn(); } }; return n; };
    const flip = (k) => () => { ui[k] = !ui[k]; keepUi(); bar(); if (k === 'snd') click(true); };
    const box = el('div', { class: 'jp-acts' }, b('m-look', 'pic', 'look', whole1), done ? null : b('m-list', 'put', 'place_h', byList), done ? null : b('m-tidy', 'tidy', 'tidy', tidy), b('m-time', 'clock', 'o_time', flip('clock'), () => ui.clock), b('m-snd', 'sound', 'sound', flip('snd'), () => ui.snd), done ? null : b('m-pause', 'pause', 'pause', () => stopped(true)), b('m-again', 'again', 'restart', again));
    const close = sheet(box, t('menu'), () => $('btn-menu').focus({ preventScroll: true }));
  };
  function whole1() { const c = document.createElement('canvas'), k = Math.min(1, 1100 / Math.max(g.pic.width, g.pic.height)); c.width = g.pic.width * k; c.height = g.pic.height * k; c.className = 'jp-whole'; c.id = 'whole'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', nameOf(g.rec.pic)); c.getContext('2d').drawImage(g.pic, 0, 0, c.width, c.height); EDU.modal(c, { title: t('look'), onClose: () => { c.width = c.height = 0; $('btn-menu').focus({ preventScroll: true }); } }); const d = c.closest('.edu-modal'); if (d) { d.setAttribute('aria-label', t('look')); d.querySelector('button').focus({ preventScroll: true }); } }
  function tidy() { const G = g.G; settleNow(); let n = 0; for (const m of G.list.slice()) if (m.m.length === 1) { G.totray(m.m[0]); n++; } if (sel >= 0) pick(-1); note = n ? '' : t('tidy_none'); tray(); draw(); bar(); say(); save(); }
  function again() { settleNow(); const G = g.G, rec = g.rec, old = { game: G.pack(), time: rec.time, id: rec.id }; const set = (game, time) => { const fresh = J.Game.open(g.cut, rec.turned, game); g.G = fresh; rec.time = time; g.laid.width = g.laid.width; for (const i of fresh.home.m) lay(i); sel = cell = -1; z = 1; note = ''; $('end').hidden = true; $('tray').hidden = $('strip').hidden = false; tray(); fit(); bar(); say(); save(); if (fresh.done) finish(true); }; set(new J.Game(g.cut, rec.turned).pack(), 0); undoBar(t('cleared'), () => { if (g && g.rec.id === old.id) set(old.game, old.time); }); }
  /* choose a piece and its place from two lists: no dragging, no aiming */
  function byList() {
    if (sel >= 0) pick(-1); const G = () => g.G, a = el('select', { id: 'pl-piece' }), b = el('select', { id: 'pl-place' }), out = el('p', { role: 'status', id: 'pl-say' }), c = el('canvas', { width: 192, height: 192, 'aria-hidden': 'true' }), tb = el('button', { type: 'button', class: 'btn', id: 'pl-turn', text: t('turn_b'), onclick: () => { const i = +a.value; G().turn(i); if (!G().own[i].tray) { G().keep(G().own[i], T); draw(); } else { const n = TR.querySelector(`[data-i="${i}"]`); if (n) face(n); } show1(); save(); } });
    const show1 = () => { const i = +a.value, x = c.getContext('2d'); c.width = 192; if (!a.value || !g) return; const q = g.cut.box[i], k = 180 / Math.max(q[2] - q[0], q[3] - q[1]); x.translate(96, 96); x.rotate(G().own[i].r * Math.PI / 2); x.scale(k, k); x.translate(-(q[0] + q[2]) / 2, -(q[1] + q[3]) / 2); piece(x, i, g.rows, g.pw, g.ph); };
    const fill = () => { const free = []; for (let i = 0; i < g.cut.n; i++) if (!G().own[i].home) free.push(i); const va = a.value, vb = b.value; a.replaceChildren(...free.slice().sort((p, q) => g.num[p] - g.num[q]).map((i) => el('option', { value: i, text: pieceName(i) }))); b.replaceChildren(...free.map((i) => el('option', { value: i, text: placeName(i) }))); if (free.includes(+va) && va !== '') a.value = va; if (free.includes(+vb) && vb !== '') b.value = vb; show1(); };
    const put = el('button', { type: 'button', class: 'btn btn-primary', id: 'pl-put', text: t('put'), onclick: () => { if (!a.value) return; const i = +a.value, ok = putAt(i, +b.value); out.textContent = t(ok ? 'right_yes' : i === +b.value && G().own[i].r ? 'turn_first' : 'right_no'); if (ok) { note = ''; if (G().done) close(); else fill(); } } });
    a.onchange = () => { out.textContent = ''; show1(); }; fill(); const close = sheet(el('div', { class: 'jp-put' }, el('p', { text: t('place_info') }), c, el('label', {}, el('span', { text: t('piece_l') }), a), el('label', {}, el('span', { text: t('place_l') }), b), out, el('div', { class: 'row' }, g.rec.turned ? tb : null, put)), t('place_h'), () => { const n = $('end').hidden ? $('btn-menu') : $('btn-save'); if (n) n.focus({ preventScroll: true }); });
  }

  /* ---------- the end ---------- */
  function finish(quietly) {
    second(); sel = cell = -1; note = ''; if (undoBox) undoBox.close(); const G = g.G, e = $('end'); $('tray').hidden = $('strip').hidden = true; tray(); e.hidden = false; const n = t('n_pieces', { n: g.cut.n }) + (ui.clock ? ' · ' + clock(g.rec.time) : '');
    e.replaceChildren(el('div', { role: 'status' }, el('h2', { text: '🎉 ' + t('finished') }), el('p', { text: n })), el('div', { class: 'jp-end-b' }, el('button', { type: 'button', class: 'btn btn-primary', id: 'btn-save', onclick: savePic }, icon('save', 22), el('span', { text: t('save_pic') })), el('button', { type: 'button', class: 'btn', id: 'btn-same', text: t('again_cut'), onclick: same }), el('button', { type: 'button', class: 'btn', id: 'btn-other', text: t('more_pics'), onclick: () => leave() })));
    z = 1; fit(); bar(); draw(); save(); if (quietly || !G.done) return; if (!calm()) { const b = el('div', { class: 'jp-bits', 'aria-hidden': 'true' }); for (let i = 0; i < 34; i++) { const n = el('i'); n.style.cssText = `left:${Math.round(Math.random() * 100)}%;background:${['#ff5d8f', '#ffd23f', '#5cc24a', '#26a6d9', '#ff8c42', '#b45cf0'][i % 6]};--x:${Math.round(Math.random() * 120 - 60)}px;animation-delay:${Math.round(Math.random() * 500)}ms`; b.append(n); } $('stage').append(b); setTimeout(() => b.remove(), 2600); } click(true);
  }
  function savePic() { const { pic, rec, cut } = g, c = cv(pic.width, pic.height), x = c.getContext('2d'); x.drawImage(pic, 0, 0); x.scale(c.width / rec.W, c.height / rec.H); lines(x, cut, rec.W / c.width * .9); c.toBlob((b) => { drop(c); if (b) { EDU.download('jigsaw-' + (rec.pic || 'photo') + '.jpg', b); EDU.toast(t('saved')); } else EDU.toast(t('save_failed')); }, 'image/jpeg', .92); }
  function same() { const o = g.rec, id = Date.now().toString(36) + 's', rec = Object.assign({}, o, { id, seed: newSeed(), time: 0, tab: null }), stay = pushed; const old = o.id; shut(true); const e = { id, n: rec.C * rec.R, on: 0, pic: rec.pic, th: '' }; rec.game = new J.Game(J.make(rec.C, rec.R, rec.W, rec.H, rec.seed), rec.turned).pack(); kept[id] = rec; if (store.set('g.' + id, rec)) delete kept[id]; else cannot(); change(() => { going = going.filter((v) => v.id !== old); going.unshift(e); }); forget(old, o); openGame(id, !stay); }

  /* the picture of the last puzzle stays chosen: perhaps with fewer pieces this time */
  function recall(rec) { const d = daily(); if (rec.pic) { cur = { pic: rec.pic, day: rec.day, today: rec.pic === d.pic && rec.day === d.day }; return; } const my = ++busy; paint(rec, 1800).then((c) => { if (!c) return; if (my !== busy || g || photo || $('pick').hidden) { drop(c); return; } photo = c; choose({ photo: true }); }); }
  /* back to the pictures; the phone's back button does the same */
  function shut(silent) {
    if (!g) return; token++; settleNow(); if (hold) putBack(); second(); save(); clearInterval(tick); if (look) { look.disconnect(); look = null; } const { rec, G } = g;
    if (!silent) recall(rec); if (!silent && (G.done || (!G.placed && !G.list.length))) { without(rec.id); forget(rec.id, rec); } /* finished, or nothing done yet: not on the shelf */
    for (const c of [...alive]) drop(c); g.rows = g.soft = []; g.pic = g.laid = null; g = null; $('tray').replaceChildren(); $('end').replaceChildren(); hand.style.display = 'none'; for (const n of [$('stage'), $('tray'), $('strip'), $('bar')]) n.inert = false; paused = false; P.clear(); act = null; over(''); if (undoBox) undoBox.close(); document.querySelectorAll('.edu-modal-back .edu-iconbtn').forEach((b) => b.click());
    if (silent) return; $('desk').hidden = true; $('pick').hidden = false; seed = newSeed(); shelf(); marks(); preview(true); go(); scrollTo(0, going.length ? 0 : from);
  }
  const back = () => { if (pushed) { pushed = false; skipPop = true; try { history.back(); } catch (x) { skipPop = false; } } };
  function leave(keys) { shut(); back(); if (keys) ($('going-row').querySelector('.jp-open') || $('way-photo')).focus({ preventScroll: true }); }
  $('btn-back').onclick = (e) => leave(e.detail === 0);
  window.addEventListener('popstate', (e) => { if (skipPop) { skipPop = false; return; } const id = e.state && e.state.jp; pushed = isId(id) && going.some((v) => v.id === id); if (!pushed) { if (g) shut(); } else if (!g || g.rec.id !== id) openGame(id, false); });

  let wait = 0; const resized = () => { clearTimeout(wait); wait = setTimeout(() => { if (g) { settleNow(); if (hold) putBack(); act = null; P.clear(); fit(); if (g.ready && !g.G.done) { const s = TR.dataset.side !== String(side()); TR.dataset.side = side(); if (s) tray(); else for (const b of TR.querySelectorAll('.jp-p')) if (b.firstChild.width > 1 && Math.abs(b.firstChild.width - b.getBoundingClientRect().width * dpr()) > 6) face(b); } bar(); } else preview(); }, 90); };
  if (window.ResizeObserver) { const o = new ResizeObserver(resized); o.observe($('stage')); o.observe($('view')); } window.addEventListener('resize', resized); TR.dataset.side = side();
  EDU.onTheme(() => { draw(); }); EDU.onLang(() => { shelf(); marks(); sizes(); if (g) { note = ''; bar(); say(); if (g.ready) { if (g.G.done) finish(true); else tray(); } if (paused) over('pause'); } else preview(); });

  marks(); shelf(); preview(true);
  /* what was left behind when the page was closed in the middle of something */
  { const l = store.get('bin', []); for (const id of Array.isArray(l) ? l : []) if (isId(id) && !going.some((e) => e.id === id)) forget(id, readGame(id)); }
  setTimeout(() => { photos.keys().then((l) => { const used = new Set((loose ? going : readList()).map((e) => { const d = readGame(e.id); return d && d.photo; })); if (g) used.add(g.rec.photo); if (!Object.keys(bin).length) for (const k of l || []) if (!used.has(k) && !(Date.now() - parseInt(String(k).slice(0, 8), 36) < 6e4)) photos.del(k); }); }, 4000); /* the name of a photo begins with its time: a very new one may just be on its way in another tab */
  if (pushed) { const id = history.state.jp; if (going.some((e) => e.id === id)) openGame(id, false); else pushed = false; }

  window.__appTest = {
    J, PICS, ui, bytes, take, get g() { return g; }, get going() { return going; }, get view() { return Object.assign({ z, sw, sh }, view); }, get table() { return T; }, get sel() { return sel; }, get hold() { return hold; }, get cur() { return cur; }, plain, daily, today, lastMove: settleNow, putAt, zoom, open: openGame,
    /* screen position of the middle of place i / of piece i */
    at: (i) => { const r = table.getBoundingClientRect(), c = i % g.cut.C; return [r.left + view.x + (c + .5) * g.cut.cw * view.k, r.top + view.y + ((i - c) / g.cut.C + .5) * g.cut.ch * view.k]; }, piece: (i) => { const r = table.getBoundingClientRect(), p = g.G.middle(i); return [r.left + view.x + p[0] * view.k, r.top + view.y + p[1] * view.k]; }
  };
})();
