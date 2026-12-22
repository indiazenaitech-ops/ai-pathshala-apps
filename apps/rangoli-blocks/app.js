/* Rangoli Blocks (apps/rangoli-blocks): 8×8 block puzzle; every cleared line colours a petal. Rules live in engine.js.
   The game is saved on this device (EDU.store('rangoli-blocks')). */
(function () {
  'use strict';
  const { SH, fits, anyFit, lines, cellsOf, put, deal } = window.RangoliEngine, store = EDU.store('rangoli-blocks'), t = EDU.t;
  const $ = (i) => document.getElementById(i), bd = $('board'), num = (n) => n.toLocaleString('en-IN');
  EDU.init({ slug: 'rangoli-blocks', title: 'app_title', waKey: 'shell_wa_tool' });
  const COL = ['#e6166d', '#ff9a0d', '#0f9d8a', '#2b6fe0', '#8b3fd1', '#d9b400', '#4aa02c'];
  const PAL = [['#e6166d', '#ffc21a', '#0fb39d'], ['#ff7a0d', '#3f8cff', '#ffe14d'], ['#b05cff', '#ffc21a', '#ff5b8d'], ['#18b86b', '#ff4f3d', '#ffd23d']];
  const meta = Object.assign({ best: 0, done: 0, snd: true }, store.get('meta', {}));
  const hand = (b) => deal(b).map((s) => ({ s, k: 1 + Math.floor(Math.random() * 7) }));
  const fresh = () => { const b = Array(64).fill(0); return { b, tray: hand(b), score: 0, combo: 0, petals: 0, round: 0 }; };
  const valid = (x) => x && Array.isArray(x.b) && x.b.length === 64 && x.b.every((v) => v >= 0 && v <= 7) && Array.isArray(x.tray) && x.tray.length === 3 && x.tray.some(Boolean) && x.tray.every((p) => !p || (SH[p.s] && COL[p.k - 1]));
  let G = store.get('game', null), prev = null, sel = -1, pos = null, drag = null, busy = false;
  if (!valid(G)) G = fresh();
  const save = () => { store.set('meta', meta); store.set('game', G); };
  bd.innerHTML = '<i></i>'.repeat(64); const C = [...bd.children];

  function mandala() {
    const n = G.petals, p = PAL[G.round % 4], alt = G.round % 3, out = [];
    const leaf = (r0, r1, w) => alt === 1 ? `M0 ${-r0}L${w} ${-(r0 + r1) / 2}L0 ${-r1}L${-w} ${-(r0 + r1) / 2}z` : alt === 2 ? `M0 ${-r0}C${w * 1.6} ${-r0 - 8} ${w} ${-r1} 0 ${-r1}C${-w} ${-r1} ${-w * 1.6} ${-r0 - 8} 0 ${-r0}z` : `M0 ${-r0}Q${w * 1.7} ${-(r0 + r1) / 2} 0 ${-r1}Q${-w * 1.7} ${-(r0 + r1) / 2} 0 ${-r0}z`;
    for (let i = 0; i < 8; i++) out.push(`<path transform="rotate(${i * 45 + 22.5})" d="${leaf(46, 96, 17)}" fill="${n > i + 4 ? p[i % 2] : 'none'}"/><circle transform="rotate(${i * 45})" cy="-84" r="${n > i + 4 ? 6 : 3.5}" fill="${n > i + 4 ? p[2] : 'currentColor'}" stroke="none"/>`);
    for (let i = 0; i < 4; i++) out.push(`<path transform="rotate(${i * 90})" d="${leaf(14, 58, 17)}" fill="${n > i ? p[2] : 'none'}"/>`);
    $('man').innerHTML = `<g stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><circle r="101" fill="none" stroke-dasharray="1 9" stroke-linecap="round" stroke-width="5"/>${out.join('')}<circle r="12" fill="${p[1]}"/><circle r="4" fill="currentColor"/></g>`;
    $('man').setAttribute('aria-label', t('petals_n', { n }));
  }
  const dim = (s) => [Math.max(...s.map((c) => c[0])) + 1, Math.max(...s.map((c) => c[1])) + 1];
  function tiles(el, s, size, k) {
    const [w, h] = dim(s); el.style.gridTemplateColumns = `repeat(${w},${size}px)`; el.style.gridTemplateRows = `repeat(${h},${size}px)`;
    el.innerHTML = s.map(([x, y]) => `<span class="t" style="--k:${COL[k - 1]};grid-area:${y + 1}/${x + 1}"></span>`).join('');
  }
  function draw() {
    C.forEach((e, i) => { const v = G.b[i]; e.className = v ? 't' : ''; e.style.setProperty('--k', v ? COL[v - 1] : 'transparent'); });
    const tr = $('tray'), u = Math.min(tr.clientHeight / 5.4, tr.clientWidth / 3 / 5.6, 26);
    tr.innerHTML = G.tray.map((p, i) => p ? `<button class="pc" data-i="${i}"></button>` : '<span></span>').join('');
    tr.querySelectorAll('.pc').forEach((e) => { const i = +e.dataset.i, p = G.tray[i]; tiles(e, SH[p.s], u, p.k); e.setAttribute('aria-label', t('piece_n', { n: i + 1 })); e.classList.toggle('sel', sel === i); e.setAttribute('aria-pressed', sel === i); e.classList.toggle('no', !anyFit(G.b, SH[p.s])); });
    labels(); mandala(); ghost();
  }
  function labels() {
    $('score').textContent = num(G.score); $('best').textContent = t('best_n', { n: num(meta.best) }); $('petals').textContent = t('petals_n', { n: G.petals }); $('finished').textContent = t('done_n', { n: meta.done });
    $('btn-undo').disabled = !prev; $('btn-sound').textContent = (meta.snd ? '🔊 ' : '🔇 ') + t(meta.snd ? 'snd_on' : 'snd_off');
    bd.setAttribute('aria-label', t('board_aria')); $('tray').setAttribute('aria-label', t('tray_aria'));
    $('over-p').textContent = t('over_p', { n: num(G.score) }); $('over-best').textContent = G.score && G.score >= meta.best ? t('best_new') : t('best_n', { n: num(meta.best) });
  }
  function ghost() {
    C.forEach((e, i) => { if (!G.b[i]) e.className = ''; e.classList.remove('ln'); });
    const p = G.tray[sel]; if (!p || !pos) return false;
    const s = SH[p.s], [x, y] = pos; if (!fits(G.b, s, x, y)) return false;
    for (const [a, c] of s) { const e = C[(y + c) * 8 + x + a]; e.className = 'gh'; e.style.setProperty('--k', COL[p.k - 1]); }
    for (const k of cellsOf(lines(put(G.b, s, x, y, p.k)))) C[k].classList.add('ln');
    return true;
  }
  let ac = null;
  function thud(n) {
    if (!meta.snd) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const now = ac.currentTime;
      const hit = (f, at, v) => { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(f * 1.6, now + at); o.frequency.exponentialRampToValueAtTime(f, now + at + .05); a.gain.setValueAtTime(v, now + at); a.gain.exponentialRampToValueAtTime(.001, now + at + .22); o.connect(a).connect(ac.destination); o.start(now + at); o.stop(now + at + .25); };
      hit(110, 0, .4); for (let i = 0; i < n; i++) hit(190 + i * 45, .07 + i * .09, .35);
    } catch (e) { /* no sound on this device */ }
  }
  let msgT = 0;
  function shout(s) { const m = $('msg'); m.textContent = s; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); clearTimeout(msgT); msgT = setTimeout(() => m.classList.remove('on'), 1100); }

  function place(i, x, y) {
    const p = G.tray[i]; if (busy || !p || !fits(G.b, SH[p.s], x, y)) return false;
    prev = JSON.stringify({ G, done: meta.done }); G.b = put(G.b, SH[p.s], x, y, p.k); G.tray[i] = null; G.score += SH[p.s].length; sel = -1; pos = null;
    const L = lines(G.b), cl = cellsOf(L); let note = '';
    if (L.length) { G.combo++; G.score += 5 * L.length * (L.length + 1) * G.combo; G.petals += L.length; note = L.length > 1 ? t('lines_n', { n: L.length }) : G.combo > 1 ? t('combo_n', { n: G.combo }) : ''; } else G.combo = 0;
    if (G.petals >= 12) { G.petals -= 12; G.round++; G.score += 200; meta.done++; note = t('complete'); }
    meta.best = Math.max(meta.best, G.score); thud(L.length);
    const full = G.b, next = G.b.slice(); for (const k of cl) next[k] = 0;
    G.b = next; if (G.tray.every((q) => !q)) G.tray = hand(G.b); save();
    $('say').textContent = (note ? note + ' ' : '') + t('score') + ' ' + num(G.score);
    if (note) shout(note);
    if (!cl.length) { draw(); check(); return true; }
    busy = true; G.b = full; draw(); G.b = next; cl.forEach((k) => C[k].classList.add('pop'));
    setTimeout(() => { busy = false; draw(); check(); }, 340);
    return true;
  }
  function check() { const end = !G.tray.some((p) => p && anyFit(G.b, SH[p.s])); $('over').hidden = !end; if (end) { $('btn-undo2').hidden = !prev; $('btn-again').focus({ preventScroll: true }); } }
  function undo() { if (!prev || busy) return; const o = JSON.parse(prev); G = o.G; meta.done = o.done; prev = null; sel = -1; save(); draw(); check(); }
  function restart(keepUndo) { if (busy) return; const k = JSON.stringify({ G, done: meta.done }); G = fresh(); prev = keepUndo ? k : null; sel = -1; pos = null; save(); draw(); check(); }

  /* ---------- drag, tap and keys ---------- */
  function aim(e) {
    const r = C[0].getBoundingClientRect(), c = r.width, [w, h] = dim(SH[G.tray[drag.i].s]), X = e.clientX - w * c / 2, Y = e.clientY - h * c / 2 - (e.pointerType === 'touch' ? c * 1.6 + h * c / 2 : 0);
    $('fly').style.transform = `translate(${X}px,${Y}px)`; pos = [Math.round((X - r.left) / c), Math.round((Y - r.top) / c)]; ghost();
  }
  $('tray').addEventListener('pointerdown', (e) => { const b = e.target.closest('.pc'); if (!b || busy || drag) return; drag = { i: +b.dataset.i, id: e.pointerId, x: e.clientX, y: e.clientY, b, on: false, was: sel }; });
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 7) return;
      drag.on = true; sel = drag.i; drag.b.classList.add('drag'); const p = G.tray[drag.i];
      const f = EDU.el('div', { id: 'fly', dir: 'ltr' }); document.body.append(f); tiles(f, SH[p.s], C[0].getBoundingClientRect().width, p.k);
    }
    aim(e);
  });
  function drop(e, ok) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; if ($('fly')) $('fly').remove();
    if (d.on) { const q = pos; sel = -1; pos = null; if (!ok || !place(d.i, q[0], q[1])) draw(); }
    else if (ok) { sel = d.was === d.i ? -1 : d.i; pos = null; draw(); }
  }
  addEventListener('pointerup', (e) => drop(e, true)); addEventListener('pointercancel', (e) => drop(e, false));
  function hover(e) { const k = C.indexOf(e.target.closest('i')), p = G.tray[sel]; if (k < 0 || !p) return false; const [w, h] = dim(SH[p.s]), cl = (v, m) => Math.max(0, Math.min(v, 8 - m)); pos = [cl(k % 8 - ((w - 1) >> 1), w), cl((k >> 3) - ((h - 1) >> 1), h)]; return true; }
  bd.addEventListener('pointermove', (e) => { if (!drag && !busy && hover(e)) ghost(); });
  bd.addEventListener('click', (e) => { if (!drag && hover(e) && !place(sel, pos[0], pos[1])) ghost(); });
  function choose(i) { sel = i; const [w, h] = dim(SH[G.tray[i].s]), q = pos || [3, 3]; pos = [Math.min(q[0], 8 - w), Math.min(q[1], 8 - h)]; draw(); bd.focus({ preventScroll: true }); }
  bd.addEventListener('keydown', (e) => {
    if (busy) return;
    if (['1', '2', '3'].includes(e.key) && G.tray[e.key - 1]) return choose(e.key - 1);
    const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], p = G.tray[sel]; if (!p) return;
    if (m) { e.preventDefault(); const [w, h] = dim(SH[p.s]), q = pos || [3, 3]; pos = [EDU.clamp(q[0] + m[0], 0, 8 - w), EDU.clamp(q[1] + m[1], 0, 8 - h)]; ghost(); }
    else if (e.key === 'Enter' && pos) { e.preventDefault(); place(sel, pos[0], pos[1]); }
  });
  $('tray').addEventListener('keydown', (e) => { const b = e.target.closest('.pc'); if (b && !busy && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choose(+b.dataset.i); } });
  $('btn-undo').onclick = $('btn-undo2').onclick = undo; $('btn-new').onclick = () => restart(true); $('btn-again').onclick = () => restart(false);
  $('btn-sound').onclick = () => { meta.snd = !meta.snd; save(); labels(); };
  new ResizeObserver(() => { if (!drag && !busy) draw(); }).observe($('tray'));
  EDU.onLang(() => { if (!busy) draw(); });
  draw(); check();

  window.__gameTest = {
    load: (g) => { if (!valid(g)) return false; G = g; prev = null; sel = -1; draw(); check(); return true; },
    state: () => JSON.parse(JSON.stringify(G)), meta: () => Object.assign({}, meta), shape: (c) => SH.findIndex((s) => JSON.stringify(s) === JSON.stringify(c))
  };
})();
