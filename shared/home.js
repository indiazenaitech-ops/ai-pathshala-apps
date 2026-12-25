/* Library home (navigation-first layout, 2026-12). The page no longer lists every tool: its first screens are a search
   box, "Who are you?", "What do you want to do?" and the categories, as tiles that open topic pages (/free/<id>/,
   written by tools/build_hubs.js). Between them sit short rows: My tools · Popular · New. The tool cards only appear
   as search results.
   The tiles and rows are already in the HTML (tools/build_catalog.js writes them, in the page's language), so the page
   works before this script and without it. This script re-labels them when the language changes, runs the search and
   fills "My tools".
   Data: catalog/<lang>.js (window.EDU_CAT: names, descriptions and search tags in ONE language) is fetched after the
   page is drawn, or at once when someone searches. catalog.js (all 12 languages, about ten times bigger) is not loaded here.
   Link parameters: ?q= a search (kept in the address bar). Old links: ?cat=<category> and ?for=<audience> open the
   matching topic page. "My tools" (saved + recently used) comes from EDU.my and lives only on this device.
   Motion: shared/home-fx.css (off with prefers-reduced-motion). */
(function () {
  'use strict';
  var SITE = Object.assign({ zip: '' }, window.EDU_SITE || {});
  var TOTAL = Number(window.EDU_TOOLS) || 0;
  /* category -> topic page; keep in sync with tools/hubs.js (the build writes window.EDU_CAT_HUB from it) */
  var CAT_HUB = window.EDU_CAT_HUB || {};
  var FOR_HUB = { schools: 'for-teachers', business: 'business-tools', marketing: 'marketing-tools' };
  var SCHOOL_CATS = ['learn-ai', 'data', 'teacher-tools', 'math', 'science', 'coding', 'languages', 'study-skills', 'digital-safety'];
  var CAT_COLOR = { 'learn-ai': '--c3', data: '--c6', everyday: '--c4', games: '--c2', business: '--c1', marketing: '--c5', 'teacher-tools': '--c2', math: '--c7', science: '--c4', coding: '--c3', languages: '--c6', 'study-skills': '--c1', 'digital-safety': '--c5', team: '--c6' };
  /* Quick-search chips under the search box: [string key of the label, English term that the tags are searched for]. */
  var QUICK = [['pop_pdf', 'pdf'], ['pop_resume', 'resume'], ['pop_photo', 'photo'], ['pop_quiz', 'quiz'], ['pop_gst', 'gst'], ['pop_letter', 'letter'], ['pop_calc', 'calculator'], ['pop_typing', 'typing']];
  /* Floating icons around the hero on wide screens (colourful ones read best). */
  var ORBIT = ['background-remover', 'fraction-lab', 'quiz-maker', 'python-playground', 'colour-palette-tool', 'festival-poster-maker', 'neural-network-playground', 'cricket-scorer'];

  EDU.init({ slug: 'home', title: null, home: true, nav: 'apps', strings: window.HOME_STRINGS, waKey: 'wa_home' });
  var $ = EDU.$, $$ = EDU.$$, el = EDU.el, t = EDU.t;
  var CONF = EDU.SITE || {};
  var store = EDU.store('home');
  var CALM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var FILE = location.protocol === 'file:';
  /* the talking assistant, in the language on screen (?lang=en stops the home page from sending
     a phone in another language back here); added by script, so search engines see one address.
     It needs a web server: not offered in a downloaded copy of the site */
  (function () { var a = document.getElementById('ask-ai'); if (!a) return; if (FILE) a.hidden = true; else a.href = EDU.ROOT + (EDU.lang === 'en' ? '?lang=en' : EDU.lang + '/'); })();
  /* the language the HTML was written in: /<lang>/ pages are fixed to theirs, index.html is English */
  var STATIC_LANG = window.EDU_PAGE_LANG || 'en';
  /* The home page has no app title, so the shell's header <h1> stays empty; the hero heading is the page's h1. */
  var shellH1 = document.getElementById('edu-title');
  if (shellH1 && !shellH1.textContent.trim()) shellH1.remove();

  /* ---------- links ----------
     Tools and topic pages have one address per language: apps/<slug>/ and free/<id>/ for English, <lang>/apps/<slug>/
     and <lang>/free/<id>/ otherwise (on a language home page, /<lang>/, the relative address already is that page).
     A downloaded copy (file://) needs index.html at the end; a link that forced the language (?lang=) passes it on. */
  var FORCED = (function () { try { return !window.EDU_PAGE_LANG && !!new URLSearchParams(location.search).get('lang'); } catch (e) { return false; } })();
  function base() {
    var page = window.EDU_PAGE_LANG, to = EDU.lang === 'en' ? '' : EDU.lang + '/';
    /* on /<lang>/ the links are relative to that folder; another language chosen there (test server, downloaded copy) is one level up */
    return page ? (EDU.lang === page ? '' : '../' + to) : to;
  }
  function tail() { return (FILE ? 'index.html' : '') + (FORCED && EDU.lang === 'en' ? '?lang=en' : ''); }
  function appHref(slug) { return base() + 'apps/' + slug + '/' + tail(); }
  function hubHref(id) { return base() + 'free/' + id + '/' + tail(); }
  /* schools.html, business.html, course.html ... also exist per language (/<lang>/course.html) */
  function pageHref(file) { return base() + file + (FORCED && EDU.lang === 'en' ? '?lang=en' : ''); }

  var query = '';
  (function initialState() {
    var p = null;
    try { p = new URLSearchParams(location.search); } catch (e) { return; }
    var pQ = p.get('q'), old = CAT_HUB[p.get('cat')] || FOR_HUB[p.get('for')];
    if (pQ) { query = pQ.trim(); $('#q').value = query; }
    else if (old) { try { location.replace(hubHref(old)); } catch (e) { } }
  })();

  /* Keep ?q= in the address bar (bookmarks, links); edu.js keeps ?lang= the same way. */
  function syncUrl() {
    try {
      var u = new URL(location.href);
      u.searchParams.delete('for'); u.searchParams.delete('cat');
      if (!query) u.searchParams.delete('q'); else u.searchParams.set('q', query);
      if (u.toString() !== location.href) history.replaceState(history.state, '', u.toString());
    } catch (e) { }
  }

  /* ---------- data: catalog/<lang>.js, one language at a time ---------- */
  var APPS = [], BY = {}, POPULAR = [], dataLang = null, loadingLang = null, waiting = [];
  function adopt(d) {
    APPS = (d.apps || []).map(function (r) {
      return { slug: r.s, icon: r.i, category: r.c, grades: r.g, needs: r.n || [], title: r.t, desc: r.d, en: r.e || r.t, tags: r.k || '', added: r.a, order: r.o };
    });
    BY = {}; APPS.forEach(function (a) { BY[a.slug] = a; });
    POPULAR = d.pop || [];
    dataLang = d.lang;
    if (APPS.length) TOTAL = APPS.length;
  }
  function loadData(then) {
    var want = EDU.lang;
    if (dataLang === want) { if (then) then(); return; }
    if (then) waiting.push(then);
    if (loadingLang === want) return;
    loadingLang = want;
    var s = document.createElement('script');
    s.src = EDU.ROOT + 'catalog/' + want + '.js';
    s.async = true;
    s.onload = function () {
      loadingLang = null;
      var d = window.EDU_CAT;
      if (d && d.lang === want) adopt(d);
      if (EDU.lang !== dataLang) { loadData(); return; }     /* the language changed while it was loading */
      dataReady();
      var w = waiting; waiting = []; w.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    };
    s.onerror = function () { loadingLang = null; waiting = []; if (query) { $('#count').textContent = t('needs_internet'); } };
    document.head.appendChild(s);
  }
  function ready() { return dataLang === EDU.lang; }
  function dataReady() { renderStatic(); renderShelves(); renderOrbit(); if (query) renderList(false); }

  function gradesLabel(a) {
    if (SCHOOL_CATS.indexOf(a.category) < 0) return t('grades_any');
    var g = a.grades;
    if (!g || g === 'all') return t('grades_all');
    if (g === 'UG' || g === 'PG') return t('grades_ug');
    return t('grades', { g: g });
  }
  function norm(s) { return String(s || '').toLowerCase(); }
  /* A quick-search chip puts its label (in the page's language) in the box; its English term is searched as well. */
  function terms() {
    var q = norm(query), out = [q];
    QUICK.forEach(function (p) { if (norm(t(p[0])) === q && out.indexOf(p[1]) < 0) out.push(p[1]); });
    return out;
  }
  /* Search score: 0 = no match; title hits rank above tag hits and description hits. */
  function score(a, qs) {
    var title = norm(a.title + ' ' + a.en), tags = null, rest = null, best = 0;
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i], s;
      if (title.indexOf(q) === 0) s = 4;
      else if (title.indexOf(q) >= 0) s = 3;
      else if ((tags || (tags = a.tags + ' ' + a.slug)).indexOf(q) >= 0) s = 2;
      else s = (rest || (rest = norm(a.desc + ' ' + t('cat_' + a.category)))).indexOf(q) >= 0 ? 1 : 0;
      if (s > best) best = s;
    }
    return best;
  }
  function catVar(a) { return 'var(' + (CAT_COLOR[a.category] || '--c1') + ')'; }

  /* the searched words, marked inside a title */
  function marked(text) {
    var q = norm(query), i = q ? norm(text).indexOf(q) : -1;
    if (i < 0 || q.length < 2) return [text];
    return [text.slice(0, i), el('mark', { class: 'hit', text: text.slice(i, i + q.length) }), text.slice(i + q.length)];
  }
  function favButton(slug) {
    var on = EDU.my.isFav(slug);
    var b = el('button', { class: 'app-fav no-print', type: 'button', 'aria-pressed': String(on), 'aria-label': t(on ? 'fav_on' : 'fav_add'), title: t(on ? 'fav_on' : 'fav_add'), text: on ? '★' : '☆' });
    b.addEventListener('click', function () {
      var now = EDU.my.toggle(slug);
      b.textContent = now ? '★' : '☆';
      b.setAttribute('aria-pressed', String(now));
      b.setAttribute('aria-label', t(now ? 'fav_on' : 'fav_add')); b.title = t(now ? 'fav_on' : 'fav_add');
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
      EDU.toast(t(now ? 'fav_on' : 'fav_off'), 1600);
    });
    return b;
  }
  /* A search result: number + audience on top, centred icon and name, short description, one tag, one button. */
  function card(a, i) {
    var needs = (a.needs || []).map(function (n) { return t('badge_' + n); }).join(' · ');
    var link = el('a', { class: 'app-card', href: appHref(a.slug), style: { '--cat': catVar(a) } },
      el('div', { class: 'app-top' },
        el('span', { class: 'app-n', 'aria-hidden': 'true', text: EDU.fmt(i + 1) }),
        el('span', { class: 'app-aud', text: gradesLabel(a) })),
      el('div', { class: 'app-name' },
        EDU.ic3d(a.slug, a.icon, 'ic'),
        el('h3', null, marked(a.title))),
      el('p', { text: a.desc }),
      el('span', { class: 'cat-tag', text: '# ' + t('cat_' + a.category) + (needs ? ' · ' + needs : '') }),
      el('span', { class: 'app-open' }, el('span', { 'aria-hidden': 'true', text: '↗ ' }), t('open')));
    return el('div', { class: 'app-cell', style: { '--cat': catVar(a) } }, link, favButton(a.slug));
  }
  /* small card for the rows */
  function mini(a, isNew) {
    return el('a', { class: 'mini', href: appHref(a.slug), 'data-app': a.slug, style: { '--cat': catVar(a) } },
      EDU.ic3d(a.slug, a.icon, 'm-ic'),
      el('span', { class: 'm-t', text: a.title }),
      isNew ? el('span', { class: 'm-new', text: t('new_badge') }) : null);
  }

  /* ---------- search ---------- */
  /* Cards rise into place as they come on screen (not while typing in the search box, where it would flicker). */
  var revealIO = null;
  function reveal(cells) {
    if (CALM || !('IntersectionObserver' in window)) return;
    if (revealIO) revealIO.disconnect();
    revealIO = new IntersectionObserver(function (entries) {
      var k = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty('--d', Math.min(k++, 8) * 45 + 'ms');
        e.target.classList.add('in');
        revealIO.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    cells.forEach(function (c) { c.classList.add('rv'); revealIO.observe(c); });
  }
  /* topic pages whose name fits the search, as chips above the results */
  function hubHits(qs) {
    var seen = {}, out = [], S = (window.HOME_STRINGS || {}).en || {};
    $$('#browse .nav-tile[data-hub]').forEach(function (a) {
      var id = a.getAttribute('data-hub'); if (seen[id]) return; seen[id] = 1;
      var b = a.querySelector('.nt-tx b'), sp = a.querySelector('.nt-tx span'), ic = a.querySelector('.nt-ic');
      var hay = norm((b ? b.textContent : '') + ' ' + (sp ? sp.textContent : '') + ' ' + (b ? S[b.getAttribute('data-i18n')] || '' : '') + ' ' + id.replace(/-/g, ' '));
      if (qs.some(function (q) { return q.length >= 2 && hay.indexOf(q) >= 0; })) out.push({ id: id, name: b ? b.textContent : id, icon: ic ? (ic.getAttribute('data-emoji') || ic.textContent) : '' });
    });
    return out.slice(0, 4);
  }
  function renderList(animate) {
    var res = $('#results'), browse = $('#browse'), list = $('#list'), hubsBox = $('#res-hubs');
    var on = !!query;
    res.hidden = !on; browse.hidden = on;
    QUICK.forEach(function (p) { var c = document.getElementById('quick-' + p[1]); if (c) c.setAttribute('aria-pressed', String(on && norm(t(p[0])) === norm(query))); });
    list.innerHTML = ''; hubsBox.innerHTML = '';
    if (!on) { $('#empty').hidden = true; $('#count').textContent = ''; return; }
    var qs = terms();
    var hubs = hubHits(qs);
    if (hubs.length) {
      hubsBox.appendChild(el('span', { class: 'r-label', text: t('topics_label') }));
      hubs.forEach(function (h) { hubsBox.appendChild(el('a', { class: 'chip', href: hubHref(h.id) }, el('span', { 'aria-hidden': 'true', text: h.icon + ' ' }), h.name)); });
    }
    if (!ready()) { $('#empty').hidden = true; $('#count').textContent = t('loading'); loadData(); return; }
    var hits = APPS.map(function (a) { return [score(a, qs), a]; }).filter(function (p) { return p[0] > 0; });
    /* December 2026: nothing matches the whole phrase (a typing mistake, or the words of an old address from the
       404 page, e.g. "gst bil maker")? Then score each word on its own and add up: tools that match more words come first. */
    if (!hits.length) {
      var ws = norm(query).split(/[\s,.\-_/]+/).filter(function (w) { return w.length >= 2; });
      if (ws.length > 1) hits = APPS.map(function (a) { var s = 0; ws.forEach(function (w) { s += score(a, [w]); }); return [s, a]; }).filter(function (p) { return p[0] > 0; });
    }
    hits.sort(function (x, y) { return y[0] - x[0]; });
    var cells = hits.map(function (p, i) { return card(p[1], i); });
    cells.forEach(function (c) { list.appendChild(c); });
    if (animate) reveal(cells);
    $('#empty').hidden = hits.length > 0;
    $('#count').textContent = hits.length ? t('count_shown', { n: EDU.fmt(hits.length) }) : '';
  }
  function setQuery(q, animate) { query = q; $('#q').value = q; syncUrl(); renderList(animate); }

  /* ---------- rows: My tools · Popular · New ---------- */
  function newest() {
    var dated = APPS.filter(function (a) { return a.added; }).sort(function (a, b) { return a.added < b.added ? 1 : a.added > b.added ? -1 : 0; });
    if (!dated.length) return [];
    var top = Date.parse(dated[0].added) || 0;
    var fresh = dated.filter(function (a) { return top - (Date.parse(a.added) || 0) <= 21 * 86400000; });
    return (fresh.length >= 6 ? fresh : dated).slice(0, 14);
  }
  function fillShelf(id, apps, isNew) {
    var sec = document.getElementById('shelf-' + id), row = document.getElementById('row-' + id);
    if (!sec || !row) return;
    row.innerHTML = '';
    apps.forEach(function (a) { row.appendChild(mini(a, isNew)); });
    sec.hidden = !apps.length;
  }
  function renderShelves() {
    if (!ready()) return;      /* until the data is here the rows written into the HTML stay as they are */
    var seen = {}, mine = [];
    EDU.my.favs().concat(EDU.my.recent()).forEach(function (s) { if (BY[s] && !seen[s]) { seen[s] = 1; mine.push(BY[s]); } });
    fillShelf('my', mine.slice(0, 14), false);
    fillShelf('pop', POPULAR.map(function (s) { return BY[s]; }).filter(Boolean), false);
    fillShelf('new', newest(), true);
  }

  /* ---------- hero extras ---------- */
  function renderQuick() {
    var box = $('#quick'); if (!box) return;
    box.innerHTML = '';
    box.appendChild(el('span', { class: 'q-label', text: t('quick_label') }));
    QUICK.forEach(function (p) {
      var b = el('button', { class: 'chip', type: 'button', id: 'quick-' + p[1], 'aria-pressed': 'false', text: t(p[0]) });
      b.addEventListener('click', function () { setQuery(norm(query) === norm(t(p[0])) ? '' : t(p[0]), true); });
      box.appendChild(b);
    });
    var dice = el('button', { class: 'chip q-dice', type: 'button', id: 'surprise' }, el('span', { class: 'die', 'aria-hidden': 'true', text: '🎲' }), t('surprise'));
    dice.addEventListener('click', function () { loadData(surprise); });
    box.appendChild(dice);
  }
  function renderOrbit() {
    var box = $('#orbit'); if (!box || !ready()) return;
    box.innerHTML = '';
    ORBIT.map(function (s) { return BY[s]; }).filter(Boolean).forEach(function (a) {
      box.appendChild(el('a', { class: 'orb', href: appHref(a.slug), tabindex: '-1', 'data-tip': a.title }, EDU.ic3d(a.slug, a.icon)));
    });
  }
  /* "Surprise me": a little slot machine that lands on one tool */
  function surprise() {
    var pool = APPS;
    if (!pool.length) return;
    var ic = el('div', { class: 'sp-ic', 'aria-hidden': 'true' });
    var name = el('h3'), desc = el('p');
    var open = el('a', { class: 'btn btn-primary btn-lg', id: 'sp-open' }, t('open'), el('span', { 'aria-hidden': 'true', text: ' ↗' }));
    var again = el('button', { class: 'btn btn-lg', type: 'button', id: 'sp-again' }, el('span', { 'aria-hidden': 'true', text: '🎲 ' }), t('surprise_again'));
    var body = el('div', { class: 'sp', 'aria-live': 'polite' }, ic, name, desc, el('div', { class: 'row' }, open, again));
    var timer = null;
    function land() {
      var a = EDU.pick(pool);
      ic.className = 'sp-ic landed'; ic.textContent = ''; ic.appendChild(EDU.ic3d(a.slug, a.icon));
      name.textContent = a.title; desc.textContent = a.desc;
      open.href = appHref(a.slug); open.removeAttribute('aria-disabled'); again.disabled = false;
    }
    function spin() {
      clearInterval(timer);
      if (CALM) return land();
      var n = 0;
      ic.className = 'sp-ic rolling'; name.textContent = '…'; desc.textContent = '';
      open.setAttribute('aria-disabled', 'true'); again.disabled = true;
      timer = setInterval(function () { ic.textContent = EDU.pick(pool).icon; if (++n >= 11) { clearInterval(timer); land(); } }, 80);
    }
    again.addEventListener('click', spin);
    EDU.modal(body, { title: t('surprise_title'), onClose: function () { clearInterval(timer); } });
    spin();
  }
  /* the search box "types" example searches until someone uses it */
  var typer = { timer: null, on: false };
  function typeStop() { clearTimeout(typer.timer); typer.on = false; var q = $('#q'); if (q) q.placeholder = t('search_hint'); }
  function typeStart() {
    var q = $('#q');
    clearTimeout(typer.timer);
    if (CALM || !q || q.value || document.activeElement === q) { if (q) q.placeholder = t('search_hint'); return; }
    var words = ['type_1', 'type_2', 'type_3', 'type_4', 'type_5'].map(function (k) { return t(k); });
    var w = 0, n = 0, dir = 1;
    typer.on = true;
    (function step() {
      if (!typer.on) return;
      var chars = Array.from(words[w]);
      n += dir;
      q.placeholder = t('type_prefix') + ' ' + chars.slice(0, n).join('') + (dir > 0 && n < chars.length ? '▏' : '');
      var wait = dir > 0 ? 70 : 28;
      if (dir > 0 && n >= chars.length) { dir = -1; wait = 1500; }
      else if (dir < 0 && n <= 0) { dir = 1; w = (w + 1) % words.length; wait = 350; }
      typer.timer = setTimeout(step, wait);
    })();
  }
  /* numbers that count up (the tool count in the heading, the numbers strip) */
  function countUp(node, to, ms) {
    if (CALM || !window.requestAnimationFrame || to < 2) { node.textContent = EDU.fmt(to); return; }
    var t0 = null, from = Math.max(0, to - Math.min(to, 120));
    node.textContent = EDU.fmt(from);
    requestAnimationFrame(function tick(now) {
      if (t0 === null) t0 = now;
      var p = Math.min(1, (now - t0) / (ms || 900)), e = 1 - Math.pow(1 - p, 3);
      node.textContent = EDU.fmt(Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(tick);
    });
  }

  /* ---------- welcome / sign-in bar ---------- */
  var DAY = 86400000, proof = null;
  function renderWelcome() {
    var bar = $('#welcome'); if (!bar) return;
    if (!EDU.account.online()) { bar.hidden = true; return; }
    var who = EDU.account.hint(), txt = $('#w-txt'), btn = $('#w-btn');
    txt.textContent = '';
    if (who) {
      var first = who.n.trim().split(/\s+/)[0];
      if (store.get('wHello', '') === new Date().toDateString()) { bar.hidden = true; return; }
      txt.appendChild(document.createTextNode(first ? t('welcome_in', { name: first }) : t('welcome_in0')));
      btn.textContent = t('acct_me'); btn.className = 'btn btn-sm';
    } else {
      if ((Number(store.get('wOff', 0)) || 0) > Date.now()) { bar.hidden = true; return; }
      txt.appendChild(document.createTextNode(t('welcome_out')));
      if (proof) txt.appendChild(el('span', { class: 'w-proof', text: t('welcome_proof', { n: EDU.fmt(proof) }) }));
      btn.textContent = t('acct_signin'); btn.className = 'btn btn-primary btn-sm';
    }
    $('#w-x').setAttribute('aria-label', t('close'));
    bar.hidden = false;
  }
  function welcomeInit() {
    var bar = $('#welcome'); if (!bar) return;
    $('#w-btn').addEventListener('click', function () { EDU.account.open({ updates: !EDU.account.hint() }); });
    $('#w-x').addEventListener('click', function () {
      if (EDU.account.hint()) store.set('wHello', new Date().toDateString()); else store.set('wOff', Date.now() + 14 * DAY);
      bar.hidden = true;
    });
    EDU.account.onChange(renderWelcome);
    /* "1,200+ people have joined": the public sign-up counter. This page never asks for it by itself (the "Stay
       updated" form does, once, when it comes near the screen: shared/signup.js); the bar only shows the number when
       this tab already knows it (the cloud layer keeps it in sessionStorage for 10 minutes). */
    try {
      var c = JSON.parse(window.sessionStorage.getItem('edu.cloud.signups') || 'null');
      if (c && typeof c.n === 'number' && c.n >= 25) proof = Math.floor(c.n / 5) * 5;
    } catch (e) { }
  }

  function setHref(sel, href) { var e = $(sel); if (e) e.href = href; }
  function setMeta(name, value) { var m = document.querySelector('meta[name="' + name + '"]'); if (m) m.setAttribute('content', value); }

  var counted = false;
  function renderStatic() {
    var h1 = $('#home-title'), parts = t('lib_title', { n: '\u0000' }).split('\u0000');
    h1.textContent = '';
    h1.appendChild(document.createTextNode(parts[0]));
    if (parts.length > 1) {
      var b = el('b', { text: EDU.fmt(TOTAL) });
      h1.appendChild(b); h1.appendChild(document.createTextNode(parts[1]));
      if (!counted) { counted = true; countUp(b, TOTAL, 800); }
    }
    /* the tiles and rows written into the HTML: point them at the pages of the language on screen */
    $$('[data-hub]').forEach(function (a) { a.setAttribute('href', hubHref(a.getAttribute('data-hub'))); });
    $$('[data-learn]').forEach(function (a) { a.setAttribute('href', base() + 'learn/' + (a.getAttribute('data-learn') ? (EDU.lang === 'en' ? 'hindi/' : 'english/') : '') + tail()); });
    $$('[data-chart]').forEach(function (a) { var id = a.getAttribute('data-chart'); a.setAttribute('href', base() + 'charts/' + (id ? id + '/' : '') + tail()); });
    $$('[data-dir]').forEach(function (a) { a.setAttribute('href', base() + a.getAttribute('data-dir') + tail()); });
    $$('#browse [data-app]').forEach(function (a) { a.setAttribute('href', appHref(a.getAttribute('data-app'))); });
    var all = $('#all-link-txt'); if (all) all.textContent = t('all_tools_btn', { n: EDU.fmt(TOTAL) });
    $$('#site-langs a[hreflang]').forEach(function (a) { if (a.getAttribute('hreflang') === EDU.lang) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    setHref('#subscribe', CONF.subscribe || EDU.YOUTUBE);
    setHref('#schools-link', pageHref('schools.html'));
    setHref('#biz-link', pageHref('business.html'));
    setHref('#course-link', pageHref('course.html'));
    setHref('#contact-link', pageHref('contact.html'));
    setHref('#vid-more', pageHref('videos.html'));
    setHref('#about-link', pageHref('about.html'));
    setHref('#guides-link', EDU.ROOT + 'guides/' + (EDU.lang === 'en' ? '' : EDU.lang + '/') + (FILE ? 'index.html' : ''));
    var zip = $('#zip'), zipUrl = SITE.zip || CONF.zip;
    if (zip && zipUrl) { zip.hidden = false; zip.href = zipUrl; }
    var st = $('#stat-tools'); if (st && st.getAttribute('data-done')) st.textContent = EDU.fmt(TOTAL);
    var sv = $('#stat-visits'); if (sv && sv.getAttribute('data-n')) sv.textContent = EDU.fmt(Number(sv.getAttribute('data-n')));
    /* "175+" in the title: the count rounded down to a five, as the build writes it */
    var round = { n: EDU.fmt(Math.floor(TOTAL / 5) * 5) };
    document.title = t('doc_title', round);
    setMeta('description', t('doc_desc', round));
  }

  var typing = null, qEl = $('#q');
  qEl.addEventListener('input', function (e) {
    query = e.target.value.trim(); renderList(false);
    clearTimeout(typing); typing = setTimeout(syncUrl, 400);
  });
  qEl.addEventListener('focus', function () { typeStop(); loadData(); });
  qEl.addEventListener('blur', function () { setTimeout(typeStart, 1200); });
  qEl.addEventListener('keydown', function (e) { if (e.key === 'Escape' && qEl.value) setQuery('', false); });
  $('#lib-search').addEventListener('submit', function (e) {
    e.preventDefault(); qEl.blur();
    var first = $('#list .app-card'); if (first) first.scrollIntoView({ behavior: CALM ? 'auto' : 'smooth', block: 'center' });
  });
  $('#clear-q').addEventListener('click', function () { setQuery('', false); qEl.focus(); });
  $('#share-lib').addEventListener('click', function () { EDU.share(EDU.shareUrl(), t('doc_title', { n: EDU.fmt(Math.floor(TOTAL / 5) * 5) })); });
  /* the language links at the bottom are real links (for search engines); a click switches the language like the picker */
  $$('#site-langs a[hreflang]').forEach(function (a) {
    a.addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); EDU.setLang(a.getAttribute('hreflang')); window.scrollTo(0, 0); });
  });
  /* "/" jumps to the search box from anywhere on the page */
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var a = document.activeElement, tag = a && a.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
    e.preventDefault(); window.scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' }); qEl.focus({ preventScroll: true });
  });

  /* the floating hero icons drift with the mouse, near ones more than far ones (home-fx.css: --d per icon) */
  (function heroDepth() {
    var hero = $('.lib-hero'), orbit = $('#orbit');
    if (!hero || !orbit || CALM) return;
    var raf = 0, px = 0, py = 0;
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = hero.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width - .5) * 2; py = ((e.clientY - r.top) / r.height - .5) * 2;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; orbit.style.setProperty('--px', px.toFixed(3)); orbit.style.setProperty('--py', py.toFixed(3)); });
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { orbit.style.setProperty('--px', 0); orbit.style.setProperty('--py', 0); });
  })();  /* cards lean a little towards the pointer, with a soft light under it (mouse only) */
  (function tilt() {
    var list = $('#list');
    if (CALM || !list || !window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var raf = 0, last = null, cur = null;
    function clear(c) { if (!c) return; c.classList.remove('tilt'); c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); }
    list.addEventListener('pointermove', function (e) {
      last = e;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var c = last.target.closest ? last.target.closest('.app-cell') : null;
        if (c !== cur) { clear(cur); cur = c; }
        if (!c) return;
        var r = c.getBoundingClientRect(), x = (last.clientX - r.left) / r.width, y = (last.clientY - r.top) / r.height;
        c.classList.add('tilt');
        c.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg');
        c.style.setProperty('--rx', ((.5 - y) * 6).toFixed(2) + 'deg');
        var k = c.firstElementChild;
        if (k) { k.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); k.style.setProperty('--my', (y * 100).toFixed(1) + '%'); }
      });
    });
    list.addEventListener('pointerleave', function () { clear(cur); cur = null; });
  })();

  /* New look (19 Dec 2026): the numbers in the strip are drawn as glowing LED dots on a 5x7 grid. The real number
     stays in the <b> for screen readers and search engines (visually hidden once a canvas draws it); the canvas
     follows the <b> as it counts up, and is redrawn when the theme changes. Digits, ₹, %, + and , only. */
  (function leds() {
    var F = { '0': '01110100011001110101110011000101110', '1': '00100011000010000100001000010001110', '2': '01110100010000100010001000100011111',
      '3': '11111000100010000010000011000101110', '4': '00010001100101010010111110001000010', '5': '11111100001111000001000011000101110',
      '6': '00110010001000011110100011000101110', '7': '11111000010001000100010000100001000', '8': '01110100011000101110100011000101110',
      '9': '01110100011000101111000010001001100', '%': '11000110010001000100010001001100011', '₹': '11111000101111100010111000011000011',
      ',': '00000000000000000000001100010001000', '+': '00000001000010011111001000010000000' };
    var list = [];
    function draw(o) {
      var cv = o.cv, txt = (o.b.textContent || '').trim(), W = cv.clientWidth, H = cv.clientHeight;
      if (!W || !H || !txt) return;
      /* ₹ does not read at 5x7 dots: it is drawn as a glowing letter in the same place */
      for (var i = 0; i < txt.length; i++) if (!F[txt[i]] && txt[i] !== '₹') { o.st.classList.remove('has-led'); return; }
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      var css = getComputedStyle(document.documentElement), col = css.getPropertyValue('--primary').trim() || '#c2410c', dot = css.getPropertyValue('--dot').trim() || 'rgba(128,128,128,.15)';
      var n = Math.max(3, txt.length), cell = Math.min(H / 7, W / (n * 6 + 1)), ox = (W - (txt.length * 6 - 1) * cell) / 2, oy = (H - 7 * cell) / 2;
      /* the unlit panel: dots around the number only, two cells either side */
      g.fillStyle = dot;
      var x0 = ox - 2 * cell, x1 = ox + (txt.length * 6 + 1) * cell;
      for (var y = oy; y < oy + 7 * cell - 1; y += cell) for (var x = x0; x < x1; x += cell) { g.beginPath(); g.arc(x + cell / 2, y + cell / 2, cell * .13, 0, 7); g.fill(); }
      g.shadowColor = col; g.shadowBlur = cell * .8; g.fillStyle = col;
      for (var c = 0; c < txt.length; c++) {
        if (txt[c] === '₹') { g.font = '600 ' + Math.round(cell * 7.4) + 'px system-ui, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₹', ox + (c * 6 + 2.5) * cell, oy + 3.6 * cell); continue; }
        var f = F[txt[c]]; for (var k = 0; k < 35; k++) if (f[k] === '1') {
        g.beginPath(); g.arc(ox + (c * 6 + k % 5) * cell + cell / 2, oy + Math.floor(k / 5) * cell + cell / 2, cell * .36, 0, 7); g.fill(); } }
      g.shadowBlur = 0;
      o.st.classList.add('has-led');
    }
    $$('.stat').forEach(function (st) {
      var b = st.querySelector('b'); if (!b) return;
      var cv = document.createElement('canvas'); cv.className = 'led'; cv.setAttribute('aria-hidden', 'true');
      st.insertBefore(cv, st.firstChild);
      var o = { st: st, b: b, cv: cv }; list.push(o);
      if ('MutationObserver' in window) new MutationObserver(function () { draw(o); }).observe(b, { childList: true, characterData: true, subtree: true });
    });
    function all() { list.forEach(draw); }
    all();
    window.addEventListener('resize', function () { list.forEach(function (o) { o.cv.width = 0; }); all(); });
    if ('MutationObserver' in window) new MutationObserver(all).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (window.matchMedia) { var m = matchMedia('(prefers-color-scheme: dark)'); if (m.addEventListener) m.addEventListener('change', all); }
  })();
  /* sections further down fade up when they come into view; the numbers strip counts up.
     Only blocks that start below the first screen: what is visible at once must not wait for an animation. */
  (function rise() {
    var blocks = $$('.band, .stats, #updates, #tasks, #cats, #shelf-new');
    var stats = $('#stats');
    function numbers() {
      var st = $('#stat-tools'); if (st && !st.getAttribute('data-done')) { st.setAttribute('data-done', '1'); countUp(st, TOTAL, 1100); }
      var sl = $('#stat-langs'); if (sl && !sl.getAttribute('data-done')) { sl.setAttribute('data-done', '1'); countUp(sl, 12, 700); }
    }
    if (CALM || !('IntersectionObserver' in window)) { numbers(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in'); io.unobserve(e.target);
        if (e.target === stats) numbers();
      });
    /* December 2026: start the rise just BEFORE a block scrolls in (was 8% after), so a quick scroll never shows
       a half-faded block on screen */
    }, { rootMargin: '0px 0px 12% 0px' });
    var fold = window.innerHeight || 800;
    blocks.forEach(function (b) {
      var below = b.getBoundingClientRect().top > fold;
      if (below) b.classList.add('fx-rise');
      if (below || b === stats) io.observe(b);
    });
  })();
  /* the visitor counter (shared/visits.js) also feeds the numbers strip */
  function showVisits(n) {
    var tile = $('#stat-visits-tile'), v = $('#stat-visits');
    if (!tile || !v || typeof n !== 'number' || n < 50) return;
    v.setAttribute('data-n', String(n)); tile.hidden = false; countUp(v, n, 1200);
  }
  if (typeof window.EDU_VISITS === 'number') showVisits(window.EDU_VISITS);
  document.addEventListener('edu:visits', function (e) { showVisits(e.detail); });

  /* "back to search" button after scrolling down the page */
  (function toTop() {
    var b = $('#to-top'); if (!b) return;
    var shown = false;
    function check() { var s = window.scrollY > 900; if (s !== shown) { shown = s; b.classList.toggle('show', s); } }
    window.addEventListener('scroll', check, { passive: true }); check();
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' }); setTimeout(function () { qEl.focus({ preventScroll: true }); }, CALM ? 0 : 450); });
  })();

  function renderAll(first) { renderStatic(); renderQuick(); renderOrbit(); renderShelves(); renderList(first === true); renderWelcome(); typeStart(); }
  EDU.onLang(function () { renderAll(false); loadData(); });
  EDU.my.onChange(renderShelves);
  /* coming back from a tool with the browser's Back button: show it under "My tools" straight away */
  window.addEventListener('pageshow', function (e) { if (e.persisted) renderShelves(); });
  welcomeInit();
  renderAll(true);
  syncUrl();
  /* The search data: at once when it is needed now (a search in the link, a language other than the one the HTML was
     written in, tools saved on this device), otherwise when the browser has a quiet moment after the page is shown. */
  (function fetchData() {
    var soon = !!query || EDU.lang !== STATIC_LANG || EDU.my.favs().length > 0 || EDU.my.recent().length > 0;
    if (soon) { loadData(); return; }
    var go = function () { if (window.requestIdleCallback) requestIdleCallback(function () { loadData(); }, { timeout: 2500 }); else setTimeout(loadData, 600); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  })();
})();
