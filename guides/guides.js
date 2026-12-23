/* Guide pages (every guides/.../index.html page, written by guides/_build/build.js).
 * Each page is complete plain HTML in ONE language. This script only adds the site header and footer, the WhatsApp text,
 * the copy and print buttons of the ready letters, and opens another language's page when someone picks a language
 * (on the live site shared/edu.js does that; here the same happens on a test server and in a downloaded copy). */
(function () {
  'use strict';
  var G = window.GUIDE || {}, main = document.getElementById('app');
  if (!window.EDU || !main) return;
  var PAGE_LANG = window.EDU_PAGE_LANG || 'en', FILE = location.protocol === 'file:';
  var strings = {};
  EDU.LANGS.forEach(function (l) { strings[l.code] = G.s || {}; });
  EDU.init({ slug: 'guides', title: 'g_title', strings: strings, waKey: 'g_wa',
    sharePath: 'guides/' + (PAGE_LANG === 'en' ? '' : PAGE_LANG + '/') + (G.slug ? G.slug + '/' : '') });

  function pageIn(code) { return EDU.ROOT + 'guides/' + (code === 'en' ? '' : code + '/') + (G.slug ? G.slug + '/' : '') + (FILE ? 'index.html' : ''); }
  EDU.onLang(function (code) { if (code !== PAGE_LANG) location.href = pageIn(code); });

  /* a downloaded copy needs the file name at the end of links to folders */
  if (FILE) EDU.$$('main a[href]').forEach(function (a) {
    var h = a.getAttribute('href');
    if (!/^([a-z]+:|#)/i.test(h)) a.setAttribute('href', h.replace(/\/(?=[?#]|$)/, '/index.html'));
  });

  /* ---------- ready letters: copy, or print just that one ---------- */
  main.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('button[data-let]') : null;
    if (!btn) return;
    var card = btn.closest('.g-letter');
    if (btn.getAttribute('data-let') === 'copy') { EDU.copy(card.querySelector('.g-paper').textContent); return; }
    var root = document.documentElement;
    card.classList.add('is-print'); root.classList.add('g-print-one');
    window.addEventListener('afterprint', function done() {
      card.classList.remove('is-print'); root.classList.remove('g-print-one'); window.removeEventListener('afterprint', done);
    });
    window.print();
  });
})();
