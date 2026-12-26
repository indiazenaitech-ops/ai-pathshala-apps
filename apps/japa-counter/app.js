/* Japa & Tasbih Counter (apps/japa-counter): the page. The numbers are in engine.js. Everything stays on the device.
   Every count is written at once ("now.<id>"), so a closed tab loses nothing; days that are over are in "hist.<id>". */
(function () {
  'use strict';
  /* the frame of edu.js makes its tabs only when the related-links block is there; tools/seo.js writes the real one when the tool is published */
  if (!document.querySelector('.edu-related')) { const n = document.createElement('nav'); n.className = 'edu-related no-print'; n.hidden = true; document.body.append(n); }
  EDU.init({ slug: 'japa-counter', title: 'app_title', waKey: 'shell_wa_tool' });
  const E = window.JapaEngine, store = EDU.store('japa-counter'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), root = document.documentElement, zone = $('zone'), tap = $('tap'), MANY = 30, GOAL = 1000000;
  let shift = 0;        /* only the tests move the clock */
  const now = () => Date.now() + shift, today = () => E.dayKey(new Date(now())), num = (n) => EDU.fmt(n);

  /* ---------- what is kept ---------- */
  const first = (no) => ({ id: 'c1', name: '', no: no || 1, size: 108, goal: 0, unit: 'r' });
  function cleanList(x) { const seen = {}; return (Array.isArray(x) ? x : []).filter((c) => c && typeof c === 'object' && typeof c.id === 'string' && /^[a-z0-9]{1,24}$/.test(c.id) && !seen[c.id] && (seen[c.id] = true)).slice(0, MANY).map((c) => ({ id: c.id, name: typeof c.name === 'string' ? c.name.slice(0, 40) : '', no: E.int(c.no, 1, 9999, 1), size: E.int(c.size, 1, E.MAX, 108), goal: E.int(c.goal, 0, GOAL, 0), unit: c.unit === 'c' ? 'c' : 'r' })); }
  function readSet() { const s = store.get('set', null), o = s && typeof s === 'object' ? s : {}; return { vib: o.vib !== false, vibr: o.vibr !== false, snd: o.snd === true }; }
  const readNow = (c) => E.clean(store.get('now.' + c.id, null), c.size, today()), readHist = (c) => E.cleanHist(store.get('hist.' + c.id, null));
  let list = cleanList(store.get('list', null)), cur, st, hist, set = readSet(), bad = false, sel = '';
  if (!list.length) list = [first()];
  const pickCur = (id) => { cur = list.find((c) => c.id === id) || list[0]; st = readNow(cur); hist = readHist(cur); sel = ''; };
  pickCur(store.get('cur', ''));
  function put(k, v) {
    const ok = store.set(k, v) !== false; if (ok && bad) { bad = false; store.set('list', list); store.set('hist.' + cur.id, hist); store.set('now.' + cur.id, st); }
    if (!ok) bad = true; return ok;
  }
  const keepList = () => put('list', list), keep = (withDays) => { if (withDays) put('hist.' + cur.id, hist); put('now.' + cur.id, st); };
  /* another tab may have counted meanwhile: what is saved is the truth, as long as saving works */
  function pull() { if (bad || store.get('now.' + cur.id, null) === null) return; const s = readNow(cur); if (s.day !== st.day) hist = readHist(cur); st = s; }
  const nameOf = (c) => c.name || t('counter_n', { n: c.no });

  /* ---------- the ring ---------- */
  const NS = 'http://www.w3.org/2000/svg', svg = (n, a) => { const e = document.createElementNS(NS, n); Object.keys(a).forEach((k) => e.setAttribute(k, a[k])); return e; }, R = 174;
  let ring = [], part = null, last = null, rad = 0, built = 0;
  const spot = (i, n, r) => { const a = -Math.PI / 2 + 2 * Math.PI * i / n; return [+(r * Math.cos(a)).toFixed(2), +(r * Math.sin(a)).toFixed(2)]; };
  function build(n) {
    if (built === n) return; built = n; rad = +Math.min(21, Math.PI * R / n * .86).toFixed(2); const g = $('ring'); g.replaceChildren(svg('circle', { class: 'cord', r: R }));
    ring = []; for (let i = 0; i < n; i++) { const [cx, cy] = spot(i, n, R), b = svg('circle', { class: 'bead', cx, cy, r: rad }); g.append(b); ring.push(b); }
    part = svg('circle', { class: 'part', r: 0 }); last = svg('circle', { class: 'bead on now', r: 0 }); g.append(part, last);        /* the bead of the last count lies on top of its neighbours */
    if (n <= 54) for (let i = 0; i < n; i++) { const [cx, cy] = spot(i, n, R); g.append(svg('circle', { class: 'shine', cx: +(cx - rad * .3).toFixed(2), cy: +(cy - rad * .34).toFixed(2), r: +(rad * .26).toFixed(2) })); }
  }
  function drawRing(pos) {
    const n = E.beads(cur.size).b, l = E.lit(cur.size, pos), at = (c, i, r) => { const [cx, cy] = spot(i, n, R); c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', r.toFixed(2)); }; build(n);
    ring.forEach((b, i) => { const c = i < l.full ? 'bead on' : 'bead'; if (b.getAttribute('class') !== c) b.setAttribute('class', c); });
    at(part, l.full % n, l.part ? rad * Math.sqrt(l.part) : 0); at(last, Math.max(0, l.full - 1), l.full ? rad * (n > 60 ? 1.75 : 1.18) : 0);
  }
  let size = 0; function fit() { const w = tap.clientWidth, h = tap.clientHeight; if (!w || !h) return; const s = Math.max(150, Math.min(680, Math.floor(Math.min(w, h) - 18))); if (s !== size) { size = s; $('ringbox').style.setProperty('--ring', s + 'px'); } }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(tap); else window.addEventListener('resize', fit);

  /* ---------- the page ---------- */
  const met = (T) => cur.goal > 0 && (cur.unit === 'r' ? T.r : T.c) >= cur.goal, canUndoAgain = () => !!st.w && st.n <= 10;
  const dayText = (k, o) => new Intl.DateTimeFormat(EDU.lang + '-IN', Object.assign({ day: 'numeric', month: 'short', numberingSystem: 'latn', calendar: 'gregory' }, k.slice(0, 4) === today().slice(0, 4) ? {} : { year: 'numeric' }, o)).format(E.toDate(k));
  function draw() {
    const d = today(), v = E.view(st, cur.size), T = E.today(st, hist, cur.size, d), s = String(v.pos); drawRing(v.pos);
    $('num').textContent = s; $('num').style.setProperty('--d', [.4, .4, .4, .31, .24, .195][s.length] || .19); $('rnd').textContent = st.n ? t('rounds_n', { n: num(v.rounds) }) : t('tap_here');
    tap.setAttribute('aria-label', t('tap_aria', { n: num(v.pos), m: num(cur.size), r: num(v.rounds) }));
    const done = met(T), tw = t('today_n', { n: num(T.c) }), old = st.n > 0 && st.day !== d && now() - st.t > 3 * 3600e3;
    $('say').textContent = bad ? t('not_saved') : canUndoAgain() && !st.n ? t('again_t') : old ? t('old_n', { d: dayText(st.day, { month: 'long' }) }) : done ? '✓ ' + t('goal_ok') + ' · ' + tw : cur.goal ? (cur.unit === 'r' ? t('goal_r', { r: num(T.r), g: num(cur.goal) }) : t('goal_c', { c: num(T.c), g: num(cur.goal) })) : tw;
    $('btn-back').hidden = !canUndoAgain(); $('btn-back').textContent = t('btn_undo') + (st.n ? ': ' + t('again') : '');
    $('gbar').hidden = !cur.goal; if (cur.goal) { const x = cur.unit === 'r' ? T.r + (T.c && v.pos < cur.size ? v.pos / cur.size : 0) : T.c; $('gfill').style.width = Math.min(100, x / cur.goal * 100) + '%'; }
    $('btn-less').disabled = $('btn-again').disabled = !st.n; $('who').textContent = nameOf(cur); $('size-now').textContent = t('beads_n', { n: num(cur.size) });
  }
  function fill() {        /* the fields; not while counting */
    $('name').value = cur.name; nameDir(); $('name').placeholder = t('counter_n', { n: cur.no }); ownField(); $('goal').value = cur.goal || ''; $('unit').value = cur.unit; sizes(); $('vib').checked = set.vib; $('vibr').checked = set.vibr; $('snd').checked = set.snd;
    const no = !canVib(); $('vib-no').hidden = !no; $('vib').disabled = $('vibr').disabled = no; if (no) $('vib').checked = $('vibr').checked = false;
  }
  const nameDir = () => { if ($('name').value) $('name').dir = 'auto'; else $('name').removeAttribute('dir'); };        /* a name in English letters stays in order on the Urdu page */
  const ownField = () => { $('own').value = E.SIZES.includes(cur.size) ? '' : cur.size; };
  function sizes() { $('sizes').querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.n === cur.size))); const p = E.beads(cur.size).per; $('per').hidden = p < 2; if (p > 1) $('per').textContent = t('per_n', { n: p }); }
  function days() {
    const d = today(), ds = E.days(st, hist, cur.size, d, 30), sum = (k) => ds.reduce((a, x) => a + x[k], 0), max = Math.max(...ds.map((x) => x.c)), T = ds[29], line = (x) => dayText(x.k, { month: 'long' }) + ' · ' + t('v_count') + ': ' + num(x.c) + ' · ' + t('rounds_n', { n: num(x.r) });
    $('who-h').textContent = nameOf(cur); $('none').hidden = st.a > 0; $('some').hidden = !(st.a > 0); if (!st.a) return; if (!ds.some((x) => x.k === sel)) sel = d;
    $('s-day').textContent = num(T.c); $('s-day-r').textContent = t('rounds_n', { n: num(T.r) }); $('s-30').textContent = num(sum('c')); $('s-30-r').textContent = t('rounds_n', { n: num(sum('r')) }); $('s-all').textContent = num(Math.max(st.a, sum('c'))); $('s-since').textContent = st.f ? t('since_n', { d: dayText(st.f) }) : '';
    $('max').textContent = max ? num(max) : ''; $('d-from').textContent = dayText(ds[0].k); $('d-to').textContent = t('ason_today'); $('bars').setAttribute('aria-label', t('d30') + ': ' + num(sum('c')));
    if ($('bars').children.length !== 30) $('bars').replaceChildren(...ds.map(() => el('i')));
    [...$('bars').children].forEach((b, i) => { b.dataset.k = ds[i].k; b.classList.toggle('on', ds[i].k === sel); b.style.setProperty('--v', ds[i].c ? Math.max(3, Math.round(ds[i].c / max * 100)) + '%' : '0'); });
    $('pick').textContent = line(ds.find((x) => x.k === sel)); $('days').replaceChildren(...ds.filter((x) => x.c > 0).reverse().map((x) => el('li', {}, el('span', { text: x.k === d ? t('ason_today') : dayText(x.k, { month: 'long' }) }), el('span', { text: num(x.c) }), el('span', { text: t('rounds_n', { n: num(x.r) }) }))));
  }
  let soon = 0; const daysSoon = () => { if (!soon) soon = setTimeout(() => { soon = 0; days(); }, 350); };
  function render() { draw(); fill(); days(); }

  /* ---------- feeling and hearing ---------- */
  /* a computer often knows the command but has nothing that could vibrate, also a laptop with a touch screen: there the mouse is the main thing */
  const canVib = () => typeof navigator.vibrate === 'function' && navigator.maxTouchPoints > 0 && (matchMedia('(pointer: coarse)').matches || /Android|Mobile/.test(navigator.userAgent)), awake = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;
  let longTill = 0, owed = null, ac = null;
  function feel(round) {
    if (!awake()) { owed = round; return; }        /* before the very first touch is over, a browser allows neither */
    if (canVib()) { const n = Date.now(), long = round && set.vibr; if (long) longTill = n + 420; if (long || (set.vib && n >= longTill)) try { navigator.vibrate(long ? 400 : 35); } catch (e) { } }
    if (set.snd) sound(round);
  }
  function audio() { const A = window.AudioContext || window.webkitAudioContext; if (!ac && A) try { ac = new A(); } catch (e) { } if (ac && ac.state !== 'running' && ac.resume) { const p = ac.resume(); if (p && p.catch) p.catch(() => { }); } return ac; }
  function tone(at, f, len, vol) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * .62, at + len); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .005); g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g).connect(ac.destination); o.start(at); o.stop(at + len + .02); }
  function sound(round) { if (!audio()) return; const a = ac.currentTime + .01; if (round) { tone(a, 440, .2, .2); tone(a + .22, 330, .34, .2); } else tone(a, 540, .07, .16); }

  /* ---------- counting ---------- */
  let glow = 0; const tell = (x) => { $('sr').textContent = x; };
  function count() {
    pull(); const d = today(), was = met(E.today(st, hist, cur.size, d)), r = E.add(st, hist, cur.size, d, now()); keep(r.rolled); feel(r.round); draw(); daysSoon(); hold();
    const T = E.today(st, hist, cur.size, d); if (r.round) { tell(t('rounds_n', { n: num(E.view(st, cur.size).rounds) }) + (!was && met(T) ? '. ' + t('goal_ok') : '')); const b = $('ringbox'); b.classList.remove('done'); void b.offsetWidth; b.classList.add('done'); clearTimeout(glow); glow = setTimeout(() => b.classList.remove('done'), 950); } else if (!was && met(T)) tell(t('goal_ok'));
    if (quiet) { left--; if (left < 1) $('q-hint').classList.add('off'); if (!lock && Date.now() - tried > 20000) stay(); }
  }
  let asked = false; function hold() { if (asked) return; asked = true; try { const s = navigator.storage; if (s && s.persist && !/Firefox/.test(navigator.userAgent)) s.persist().catch(() => { }); } catch (e) { } }        /* the browser is asked not to throw the counts away when it needs room; Firefox would put a question on the screen */
  const change = (f) => { pull(); f(); keep(true); draw(); days(); };
  const clock = () => performance.now(), down = new Set(); let lastDown = -1e9, lastUp = -1e9, lastKey = -1e9;
  tap.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; const n = clock(); down.add(e.pointerId); if (n - lastDown < 70) return; lastDown = n; count(); });        /* 70 ms: one finger that touches twice */
  ['pointerup', 'pointercancel'].forEach((ev) => window.addEventListener(ev, (e) => { if (down.delete(e.pointerId)) lastUp = clock(); if (ev !== 'pointerup') return; if (owed !== null) { const r = owed; owed = null; setTimeout(() => feel(r), 0); } if (ac && set.snd) audio(); if (quiet && lost) { lost = false; full(); } }, true));
  /* a click without a touch before it comes from a screen reader or a switch */
  tap.addEventListener('click', () => { const n = clock(); if (down.size || n - lastUp < 400 || n - lastKey < 400) return; count(); });
  tap.addEventListener('contextmenu', (e) => e.preventDefault()); tap.addEventListener('dragstart', (e) => e.preventDefault());
  const key = (e) => (e.key === ' ' || e.key === 'Enter') && !e.ctrlKey && !e.altKey && !e.metaKey;
  document.addEventListener('keydown', (e) => {
    if (quiet && e.key === 'Escape') { e.preventDefault(); leave(); return; }
    if (quiet && e.key === 'Tab') { e.preventDefault(); (document.activeElement === tap ? $('q-x') : tap).focus(); return; }
    if (!key(e) || e.defaultPrevented) return; const a = e.target; if (a !== tap && a.closest && a.closest('a, button, input, select, textarea, summary, [contenteditable], .edu-sheet, .edu-modal-back')) return; if (!tap.offsetParent || document.querySelector('.edu-modal-back')) return;
    e.preventDefault(); if (e.repeat) return; lastKey = clock(); count();
  });
  tap.addEventListener('keyup', (e) => { if (e.key === ' ') { e.preventDefault(); lastKey = clock(); } });
  /* after a press with the finger or the mouse the space bar counts again */
  const back = (e) => { if (e && e.detail > 0 || document.activeElement === document.body || (document.activeElement && document.activeElement.disabled)) tap.focus({ preventScroll: true }); };
  /* a wide screen shows the settings beside the ring: after a press there the space bar counts too, and does not press the same thing again */
  let pressed = -1e9; window.addEventListener('pointerdown', () => { pressed = clock(); }, true);
  const free = () => { if (clock() - pressed < 1500 && window.innerWidth >= 900 && tap.offsetParent) tap.focus({ preventScroll: true }); };
  $('btn-less').onclick = (e) => { change(() => E.undo(st, hist, cur.size, today())); back(e); };
  $('btn-again').onclick = (e) => { change(() => E.restart(st, hist, cur.size, today())); tell(t('again_t')); if (e.detail > 0) back(e); else $('btn-back').focus(); };
  $('btn-back').onclick = (e) => { change(() => E.unrestart(st, hist, cur.size, today())); tell(tap.getAttribute('aria-label')); back(e); };

  /* ---------- quiet mode ---------- */
  let quiet = false, lost = false, wasFull = false, left = 0, hintT = 0, lock = null, asking = false, tried = 0, hidAt = -1e9, shownAt = -1e9, y0 = 0;
  const isFull = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  function full() { const f = zone.requestFullscreen || zone.webkitRequestFullscreen; if (!f || isFull()) { wasFull = !!isFull(); return; } try { const p = f.call(zone, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
  function hint(more) { $('q-hint').textContent = t('quiet_t') + (more ? ' ' + more : ''); $('q-hint').classList.remove('off'); left = 3; clearTimeout(hintT); hintT = setTimeout(() => $('q-hint').classList.add('off'), more ? 7000 : 4500); }
  async function stay() {        /* the screen stays on, where the device allows it */
    if (!quiet || lock || asking || document.hidden) return; tried = Date.now(); if (!navigator.wakeLock || !navigator.wakeLock.request) return noStay();
    asking = true; try { const l = await navigator.wakeLock.request('screen'); if (!quiet) l.release().catch(() => { }); else { lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } } catch (e) { noStay(); } asking = false;
  }
  let told = false; const noStay = () => { if (quiet && !told && !document.hidden) { told = true; hint(t('awake_no')); } };
  function enter() { if (quiet) return; quiet = true; told = false; y0 = window.pageYOffset; zone.classList.add('quiet', 'present'); root.classList.add('in-quiet'); hint(); full(); stay(); fit(); tap.focus({ preventScroll: true }); }
  function leave() {
    if (!quiet) return; quiet = lost = false; zone.classList.remove('quiet', 'present'); root.classList.remove('in-quiet'); clearTimeout(hintT); if (lock) { const l = lock; lock = null; try { l.release().catch(() => { }); } catch (e) { } }
    if (isFull() === zone) { const f = document.exitFullscreen || document.webkitExitFullscreen, p = f && f.call(document); if (p && p.catch) p.catch(() => { }); } wasFull = false; fit(); window.scrollTo(0, y0); $('btn-quiet').focus({ preventScroll: true });
  }
  $('btn-quiet').onclick = enter; $('q-x').onclick = leave;
  /* full screen can end because the person wants out (back button, Escape) or because another app came to the front: then quiet mode goes on */
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => { if (isFull() === zone) { wasFull = true; return; } if (!quiet || !wasFull) return; wasFull = false; setTimeout(() => { if (!quiet || isFull() === zone) return; if (document.hidden || Date.now() - hidAt < 3000 || Date.now() - shownAt < 3000) lost = true; else leave(); }, 250); }));

  /* ---------- settings ---------- */
  function setSize(n) { if (n === cur.size) return; cur.size = n; keepList(); sizes(); draw(); daysSoon(); }
  $('sizes').onclick = (e) => { const b = e.target.closest('.chip'); if (!b) return; setSize(+b.dataset.n); ownField(); free(); };
  const whole = (i, max) => { const v = i.value.trim(), n = Number(v); return v !== '' && Number.isInteger(n) && n >= 1 && n <= max ? n : 0; };
  $('own').oninput = () => { const n = whole($('own'), E.MAX); if (n) setSize(n); }; $('own').onchange = ownField;
  $('goal').oninput = () => { const v = $('goal').value.trim(), n = whole($('goal'), GOAL); if (n || (v === '' && !$('goal').validity.badInput)) { cur.goal = n; keepList(); draw(); } }; $('goal').onchange = () => { $('goal').value = cur.goal || ''; };
  $('unit').onchange = () => { cur.unit = $('unit').value; keepList(); draw(); };
  $('name').oninput = () => { nameDir(); cur.name = $('name').value.trim().slice(0, 40); keepList(); draw(); $('who-h').textContent = nameOf(cur); };
  const tick = (k) => { $(k).onchange = () => { set[k] = $(k).checked; put('set', set); if (set[k]) { if (k === 'snd') sound(false); else if (canVib()) try { navigator.vibrate(k === 'vibr' ? 400 : 35); } catch (e) { } } if (bad) draw(); free(); }; }; ['vib', 'vibr', 'snd'].forEach(tick);
  const settings = () => { if (!EDU.pane.reveal('#sizes')) { const b = $('sizes').querySelector('[aria-pressed="true"]') || $('own'); b.focus(); } };
  $('btn-size').onclick = settings;

  /* ---------- several counters ---------- */
  function choose(id) { pickCur(id); put('cur', cur.id); render(); }
  function add() { let no = 1; while (list.some((c) => c.no === no)) no++; const c = Object.assign(first(no), { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }); list.push(c); keepList(); choose(c.id); }
  $('btn-who').onclick = () => {
    /* a row keeps its place in this window: deleted, it offers the way back */
    const ul = el('ul', { class: 'cts' }), rows = list.map((c) => ({ c })), b = (cls, props, f) => { const x = el('button', Object.assign({ type: 'button', class: 'btn' + cls }, props)); x.onclick = f; return x; }; let shut, spare = null;
    const order = () => { list = rows.filter((r) => !r.gone).map((r) => r.c); keepList(); };
    function drop(r) {
      const was = r.c.id === cur.id, at = list.indexOf(r.c); r.gone = { was, now: was ? st : readNow(r.c), hist: was ? hist : readHist(r.c) }; order(); store.remove('now.' + r.c.id); store.remove('hist.' + r.c.id);
      if (!list.length) { add(); spare = { c: list[0] }; rows.push(spare); } else if (was) choose(list[Math.min(at, list.length - 1)].id); paint(); const u = ul.children[rows.indexOf(r)]; if (u) u.lastChild.focus();
    }
    function bring(r) {
      const g = r.gone; r.gone = null; if (spare && !spare.gone && !readNow(spare.c).a && !spare.c.name) { rows.splice(rows.indexOf(spare), 1); g.was = true; } spare = null;        /* the empty counter that stood in for the last one */
      store.set('hist.' + r.c.id, g.hist); store.set('now.' + r.c.id, g.now); order(); choose(g.was ? r.c.id : cur.id); paint(); const u = ul.children[rows.indexOf(r)]; if (u) u.firstChild.focus();
    }
    function paint() {
      ul.replaceChildren(...rows.map((r) => {
        const c = r.c; if (r.gone) return el('li', {}, el('span', { class: 'gone', text: t('del_t', { name: '\u2068' + nameOf(c) + '\u2069' }) }), b('', { text: t('btn_undo') }, () => bring(r)));
        const mine = c.id === cur.id, n = E.today(mine ? st : readNow(c), mine ? hist : readHist(c), c.size, today()).c, go = b(' go', mine ? { 'aria-current': 'true' } : {}, () => { choose(c.id); shut(); });
        go.append(el('b', { class: 'no-i18n', dir: 'auto', text: nameOf(c) }), el('small', { text: t('beads_n', { n: num(c.size) }) + ' · ' + t('today_n', { n: num(n) }) })); return el('li', {}, go, b(' del', { text: '🗑', 'aria-label': t('delete') + ': ' + nameOf(c), title: t('delete') }, () => drop(r)));
      })); more.disabled = list.length >= MANY; many.hidden = list.length < MANY;
    }
    const more = b(' btn-primary w100', { id: 'btn-new', text: '+ ' + t('new_c') }, () => { add(); shut(); settings(); $('name').focus(); }), many = el('p', { class: 'muted', text: t('many') }); more.style.minHeight = '48px';
    paint(); shut = EDU.modal(el('div', {}, ul, more, many), { title: t('counters_h') });
  };

  /* ---------- the past days ---------- */
  const choice = (e) => { const b = e.target.closest('#bars i'); if (b && b.dataset.k !== sel) { sel = b.dataset.k; days(); } };
  $('bars').addEventListener('pointerover', choice); $('bars').addEventListener('click', choice);

  /* ---------- time passes, other tabs, coming back ---------- */
  function again() { if (bad) return draw(); const l = cleanList(store.get('list', null)); if (l.length) { list = l; const k = sel; pickCur(cur.id); sel = k; } set = readSet(); render(); }
  window.addEventListener('storage', (e) => { if (!e.key || e.key.startsWith('edu.japa-counter.')) again(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { hidAt = Date.now(); down.clear(); } else { shownAt = Date.now(); again(); stay(); } });
  window.addEventListener('pageshow', (e) => { if (e.persisted) again(); });
  let day = today(); setInterval(() => { if (!document.hidden && today() !== day) { day = today(); sel = ''; draw(); days(); } }, 20000);
  EDU.onLang(() => { render(); if (quiet) hint(); });

  keepList(); fit(); render();
  window.__appTest = { state: () => ({ st, hist, cur, list, set, bad, quiet, locked: !!lock }), clock: (ms) => { shift = ms; }, tick: () => { day = today(); sel = ''; draw(); days(); }, today };
})();
