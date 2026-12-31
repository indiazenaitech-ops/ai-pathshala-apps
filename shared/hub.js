/* Topic pages (/free/<id>/ and /<lang>/free/<id>/, written by tools/build_hubs.js) and the printable charts
   (/charts/, tools/build_charts.js) and language pages (/learn/, tools/build_learn.js): EDU_HUB.dir = 'charts/', 'forms/', 'learn/' or 'quick/' (tools/build_entries.js),
   and their first page, with everything on it, has no id.
   The page is already complete as plain HTML in ONE language. This script only adds:
   - the site header and footer (EDU.init), the WhatsApp share text;
   - the language switch: every language has its own page, so choosing a language opens that page
     (on the live site shared/edu.js does it; here the same happens on a test server and in a downloaded copy);
   - "search in this list" on longer pages;
   - index.html at the end of links when the site is opened from a downloaded folder (file://).
   EDU_HUB.nav = 'world': the topic pages of toolsforeveryone.ai (tools/world/topic_page.js), English only. */
(function () {
  'use strict';
  var H = window.EDU_HUB || {}, pageLang = H.lang || 'en';
  var FILE = location.protocol === 'file:';
  var up = (pageLang === 'en' ? '../' : '../../') + (H.id ? '../' : '');
  var DIR = (H.dir || 'free/') + (H.id ? H.id + '/' : '');
  /* H.none: the one language this page does not exist in (a page that teaches Tamil has no Tamil version) */
  function pageIn(code) { return up + (code === 'en' ? '' : code + '/') + (code === H.none ? H.dir : DIR) + (FILE ? 'index.html' : ''); }

  var strings = {}; strings.en = H.s || {}; strings[pageLang] = H.s || {};
  EDU.init({ slug: 'hub-' + (H.id || (H.dir || 'charts/').slice(0, -1)), title: null, nav: H.nav || 'apps', strings: strings, waKey: 'wa_hub', sharePath: (pageLang === 'en' ? '' : pageLang + '/') + DIR });
  var $ = EDU.$, $$ = EDU.$$;
  /* the page's own <h1> is the heading: the shell's empty one goes */
  var shellH1 = document.getElementById('edu-title');
  if (shellH1 && !shellH1.textContent.trim()) shellH1.remove();

  /* another language was asked for (saved choice, ?lang=, or the picker): open that language's page */
  function follow(code) {
    if (code === pageLang || !H.lang) return false;
    try { location.replace(pageIn(code) + (code === 'en' ? '?lang=en' : '')); } catch (e) { return false; }
    return true;
  }
  if (follow(EDU.lang)) return;
  EDU.onLang(function (code) { follow(code); });

  var forced = false;
  try { forced = pageLang === 'en' && new URLSearchParams(location.search).get('lang') === 'en'; } catch (e) { }
  if (FILE || forced) $$('main a[href$="/"], main a[href*="/#"]').forEach(function (a) {
    var h = a.getAttribute('href').split('#'); if (/^[a-z]+:/i.test(h[0])) return;
    a.setAttribute('href', h[0] + (FILE ? 'index.html' : '') + (forced ? '?lang=en' : '') + (h[1] ? '#' + h[1] : ''));
  });
  /* on a test server or a downloaded copy the links to other languages are made local (the HTML has the public ones) */
  if (location.hostname !== 'apnipathshala.ai') $$('.site-langs a[hreflang]').forEach(function (a) { a.setAttribute('href', pageIn(a.getAttribute('hreflang'))); });

  /* ---- ready letters (/letters/): copy one, or print just that one ---- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('button[data-let]') : null, card = btn && btn.closest('.let-card'), root = document.documentElement;
    if (!card) return;
    if (btn.getAttribute('data-let') === 'copy') { EDU.copy(card.querySelector('.let-paper').textContent); return; }
    card.classList.add('is-print'); root.classList.add('let-print-one');
    window.addEventListener('afterprint', function done() { card.classList.remove('is-print'); root.classList.remove('let-print-one'); window.removeEventListener('afterprint', done); });
    window.print();
  });

  /* ---- every tool tile gets its own moving drawing, after the page is there (shared/tiles.js) ---- */
  if ($('.hub-app[data-art]')) (function () {
    function load() { var s = document.createElement('script'); s.src = up + 'shared/tiles.js'; s.async = true; document.head.appendChild(s); }
    if (document.readyState === 'complete') load(); else window.addEventListener('load', load);
  })();

  /* ---- search in this list ---- */
  var cards = $$('.hub-apps > li'), form = $('#hub-filter'), q = $('#hub-q'), nBox = $('#hub-n'), none = $('#hub-none');
  if (form && q && cards.length >= 10) {
    form.hidden = false;
    var index = cards.map(function (li) { var a = li.firstElementChild; return (a.textContent + ' ' + (a.getAttribute('data-k') || '')).toLowerCase(); });
    var run = function () {
      var words = q.value.toLowerCase().split(/\s+/).filter(Boolean), shown = 0;
      cards.forEach(function (li, i) {
        var ok = words.every(function (w) { return index[i].indexOf(w) >= 0; });
        li.hidden = !ok; if (ok) shown++;
      });
      $$('.hub-group').forEach(function (g) { g.hidden = !g.querySelector('.hub-apps > li:not([hidden])'); });
      if (none) none.hidden = shown > 0;
      if (nBox) nBox.textContent = words.length ? EDU.t('tools_n', { n: EDU.fmt(shown) }) : '';
    };
    q.addEventListener('input', run);
    q.addEventListener('keydown', function (e) { if (e.key === 'Escape' && q.value) { q.value = ''; run(); } });
    form.addEventListener('submit', function (e) { e.preventDefault(); q.blur(); });
    /* "/" jumps to the box, as on the home page */
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      var a = document.activeElement, tag = a && a.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
      e.preventDefault(); q.focus();
    });
    try { var pq = new URLSearchParams(location.search).get('q'); if (pq) { q.value = pq; run(); } } catch (e) { }
  }
})();
