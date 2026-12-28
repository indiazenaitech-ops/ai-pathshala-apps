/* Tool tiles with their own moving drawing (topic pages, library, charts ...): <a class="hub-app art" data-cat="games" data-art="carrom">.
   The page is complete without this file: a tile shows its icon until its drawing is there. Drawings come from shared/art/<category>.js, asked
   for only when a tile of that category is on the screen. Only tiles in sight move, a few at a time, gently; the one under the pointer moves
   smoothly. Nothing moves when the device asks for less motion or saves data, or when the page is in the background. */
(function () {
  'use strict';
  if (window.EDU_TILES || !window.IntersectionObserver) return;
  var HERE = (document.currentScript && document.currentScript.src || '/shared/tiles.js').replace(/tiles\.js.*$/, ''), calm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var save = !!(navigator.connection && navigator.connection.saveData), seen = [], hot = null, raf = 0, last = 0, acted = 0, turn = 0, eng = null;
  function light() { return document.documentElement.getAttribute('data-theme') === 'light'; }
  function engine() {
    return eng || (eng = window.EDU_ART && EDU_ART.paint ? Promise.resolve() : new Promise(function (done, no) { var s = document.createElement('script'); s.src = HERE + 'art.js'; s.async = true; s.onload = done; s.onerror = function () { eng = null; no(); }; document.head.appendChild(s); }));
  }
  /* a person can choose for themselves on the home page (More > moving cards and pictures); without a choice the device decides */
  var own = null; try { own = localStorage.getItem('edu.motion'); } catch (e) { }
  function still() { return save || (own === 'on' ? false : own === 'off' || calm.matches); }
  function paint(o, t) { return EDU_ART.paint(o.canvas, o.slug, t, o.color, o.light); }
  function dress(o) { o.light = light(); o.color = getComputedStyle(o.a).getPropertyValue('--holo').trim() || '#ff9a4d'; }
  function ready(o) {
    if (o.canvas || !EDU_ART.has(o.slug)) return;
    var ic = o.a.querySelector('.ic'), size = Math.round(Math.min(ic.clientWidth, ic.clientHeight) * Math.min(window.devicePixelRatio || 1, 2)); if (size < 20) return;
    o.canvas = document.createElement('canvas'); o.canvas.width = o.canvas.height = Math.min(size, 280); dress(o); o.t0 = Math.random() * 6;
    if (!paint(o, EDU_ART.STILL)) { o.canvas = null; return; }
    ic.appendChild(o.canvas); o.a.classList.add('art-on');
  }
  function show(o) {
    engine().then(function () { return EDU_ART.load(o.cat); }).then(function () { ready(o); if (o.canvas && seen.indexOf(o) < 0 && o.vis) { seen.push(o); go(); } }).catch(function () { });
  }
  function frame(now) {
    raf = 0; if (document.hidden || still() || !seen.length || now - acted > 20000) return;      /* 20 s without a touch: they rest */
    raf = requestAnimationFrame(frame);
    if (hot && hot.canvas) paint(hot, hot.t0 + now / 1000);
    if (now - last < 66) return; last = now;
    var n = Math.min(4, seen.length);                                  /* four drawings each time, one after the other */
    for (var i = 0; i < n; i++) { turn = (turn + 1) % seen.length; var o = seen[turn]; if (o !== hot) paint(o, o.t0 + now / 1000); }
  }
  function act() { acted = performance.now(); go(); }
  ['scroll', 'pointermove', 'pointerdown', 'keydown'].forEach(function (ev) { window.addEventListener(ev, act, { passive: true }); });
  function go() { if (!raf && !still() && !document.hidden) raf = requestAnimationFrame(frame); }
  var all = new Map(), io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { var o = all.get(e.target); if (!o) return; o.vis = e.isIntersecting; if (o.vis) show(o); else { var i = seen.indexOf(o); if (i >= 0) seen.splice(i, 1); } });
  }, { rootMargin: '80px' });
  function scan(root) {
    (root || document).querySelectorAll('.hub-app[data-art]').forEach(function (a) { if (all.has(a)) return; all.set(a, { a: a, slug: a.getAttribute('data-art'), cat: a.getAttribute('data-cat') }); io.observe(a); });
  }
  function point(e) { var a = e.target && e.target.closest ? e.target.closest('.hub-app[data-art]') : null; hot = a ? all.get(a) || null : null; }
  document.addEventListener('pointerover', point); document.addEventListener('focusin', point);
  document.addEventListener('visibilitychange', go); if (calm.addEventListener) calm.addEventListener('change', go);
  new MutationObserver(function () { all.forEach(function (o) { if (o.canvas) { dress(o); paint(o, EDU_ART.STILL); } }); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.EDU_TILES = { scan: scan, get moving() { return seen.length; } };
  scan();
})();
