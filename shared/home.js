/* Library home (library-first layout, 2026-10-07; interactive version 2026-11): a search box with a category picker
   at the top, then shelves (My tools · New · Popular) and the whole catalog (window.EDU_CATALOG from catalog.js) as one
   grid of colour-coded cards. Audience tabs (Everyone · Schools & colleges · Work & business · Marketing & creators)
   narrow the categories.
   Link parameters: ?for=schools|business|marketing picks the audience, ?cat=<category id> a category, ?q= a search.
   The chosen audience is remembered on this device with EDU.store('home'). "My tools" (saved + recently used) comes
   from EDU.my and also lives only on this device. Motion: shared/home-fx.css (off with prefers-reduced-motion). */
(function () {
  'use strict';
  var SITE = Object.assign({ zip: '' }, window.EDU_SITE || {});
  /* Category ids: keep in sync with tools/verify.js, tools/build_catalog.js and cat_<id> in home-strings.js.
     This order is the order of the category picker and of the "by category" sort. */
  var CATS = ['learn-ai', 'data', 'everyday', 'games', 'business', 'marketing', 'teacher-tools', 'math', 'science', 'coding', 'languages', 'study-skills', 'digital-safety'];
  var SCHOOL_CATS = ['learn-ai', 'data', 'teacher-tools', 'math', 'science', 'coding', 'languages', 'study-skills', 'digital-safety'];
  var CAT_ICON = { 'learn-ai': '🤖', data: '📊', everyday: '🧰', games: '🎮', business: '💼', marketing: '📣', 'teacher-tools': '🧑‍🏫', math: '➗', science: '🔬', coding: '💻', languages: '🔤', 'study-skills': '📚', 'digital-safety': '🛡️' };
  var CAT_COLOR = { 'learn-ai': '--c3', data: '--c6', everyday: '--c4', games: '--c2', business: '--c1', marketing: '--c5', 'teacher-tools': '--c2', math: '--c7', science: '--c4', coding: '--c3', languages: '--c6', 'study-skills': '--c1', 'digital-safety': '--c5' };
  /* Audiences: which categories each one shows. An audience with no published apps is hidden. */
  var AUDS = [
    { id: 'all', icon: '🌐', cats: CATS },
    { id: 'schools', icon: '🏫', cats: SCHOOL_CATS },
    { id: 'business', icon: '💼', cats: ['business', 'data', 'learn-ai', 'digital-safety'] },
    { id: 'marketing', icon: '📣', cats: ['marketing', 'everyday'] }
  ];
  /* "Popular" shelf: the tools people look for most (search data, Nov 2026). Edit freely; unknown slugs are skipped. */
  var POPULAR = ['pdf-compress-convert', 'application-letter-writer', 'resume-builder', 'image-compressor', 'krutidev-unicode', 'background-remover',
    'quiz-maker', 'text-to-handwriting', 'gst-invoice-maker', 'form-photo-resizer', 'read-aloud', 'voice-to-text', 'image-to-text', 'salary-slip-maker'];
  /* Quick-search chips under the search box: [string key of the label, English term that the tags are searched for]. */
  var QUICK = [['pop_pdf', 'pdf'], ['pop_resume', 'resume'], ['pop_photo', 'photo'], ['pop_quiz', 'quiz'], ['pop_gst', 'gst'], ['pop_letter', 'letter'], ['pop_calc', 'calculator'], ['pop_typing', 'typing']];
  /* Floating icons around the hero on wide screens (colourful ones read best). */
  var ORBIT = ['background-remover', 'fraction-lab', 'quiz-maker', 'python-playground', 'colour-palette-tool', 'festival-poster-maker', 'neural-network-playground', 'cricket-scorer'];

  var APPS = (window.EDU_CATALOG || []).filter(function (a) { return CATS.indexOf(a.category) >= 0; });
  var COUNTS = {}, BY = {};
  APPS.forEach(function (a) { COUNTS[a.category] = (COUNTS[a.category] || 0) + 1; BY[a.slug] = a; });

  EDU.init({ slug: 'home', title: null, home: true, nav: 'apps', strings: window.HOME_STRINGS, waKey: 'wa_home' });
  var $ = EDU.$, el = EDU.el, t = EDU.t;
  var CONF = EDU.SITE || {};
  var store = EDU.store('home');
  var CALM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  /* The home page has no app title, so the shell's header <h1> stays empty; the hero heading is the page's h1. */
  var shellH1 = document.getElementById('edu-title');
  if (shellH1 && !shellH1.textContent.trim()) shellH1.remove();

  function audById(id) { for (var i = 0; i < AUDS.length; i++) if (AUDS[i].id === id) return AUDS[i]; return null; }
  function audCount(au) { return APPS.filter(function (a) { return au.cats.indexOf(a.category) >= 0; }).length; }
  function usable(id) { var au = audById(id); return !!au && (au.id === 'all' || audCount(au) > 0); }

  var aud = 'all', cat = 'all', query = '';
  (function initialState() {
    var p = null;
    try { p = new URLSearchParams(location.search); } catch (e) { }
    var pFor = p && p.get('for'), pCat = p && p.get('cat'), pQ = p && p.get('q');
    if (usable(pFor)) { aud = pFor; store.set('aud', aud); }
    else { var saved = store.get('aud', 'all'); if (usable(saved)) aud = saved; }
    if (pCat && COUNTS[pCat]) { cat = pCat; if (audById(aud).cats.indexOf(cat) < 0) aud = 'all'; }
    if (pQ) { query = pQ.trim(); $('#q').value = query; }
  })();
  function audCats() { return audById(aud).cats; }

  /* Keep ?for=, ?cat= and ?q= in the address bar (bookmarks, links); edu.js keeps ?lang= the same way. */
  function syncUrl() {
    try {
      var u = new URL(location.href);
      if (aud === 'all') u.searchParams.delete('for'); else u.searchParams.set('for', aud);
      if (cat === 'all') u.searchParams.delete('cat'); else u.searchParams.set('cat', cat);
      if (!query) u.searchParams.delete('q'); else u.searchParams.set('q', query);
      if (u.toString() !== location.href) history.replaceState(history.state, '', u.toString());
    } catch (e) { }
  }

  function loc(obj) { return (obj && (obj[EDU.lang] || obj.en)) || ''; }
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
  /* Search score: 0 = no match; title hits rank above description and tag hits. */
  function score(a, qs) {
    if (!query) return 1;
    var title = norm(loc(a.title) + ' ' + a.title.en), tags = null, rest = null, best = 0;
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i], s;
      if (title.indexOf(q) === 0) s = 4;
      else if (title.indexOf(q) >= 0) s = 3;
      else if ((tags || (tags = norm((a.tags || []).join(' ') + ' ' + a.slug))).indexOf(q) >= 0) s = 2;
      else s = (rest || (rest = norm(loc(a.desc) + ' ' + a.desc.en + ' ' + t('cat_' + a.category)))).indexOf(q) >= 0 ? 1 : 0;
      if (s > best) best = s;
    }
    return best;
  }
  function inView(a) {
    if (audCats().indexOf(a.category) < 0) return false;
    return cat === 'all' || a.category === cat;
  }
  function catVar(a) { return 'var(' + (CAT_COLOR[a.category] || '--c1') + ')'; }

  /* AIxploria-style card: number + audience on top, centred icon and name, short description, one tag, one button. */
  /* App links go to the app's page in the chosen language: apps/<slug>/ for English, <lang>/apps/<slug>/ otherwise
     (on a language home page, /<lang>/, the relative apps/<slug>/ already is that page). index.html keeps the ZIP working. */
  function appHref(slug) {
    if (window.EDU_PAGE_LANG) return 'apps/' + slug + '/index.html';
    return (EDU.lang === 'en' ? '' : EDU.lang + '/') + 'apps/' + slug + '/index.html' + (EDU.lang === 'en' ? '?lang=en' : '');
  }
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
  function card(a, i) {
    var needs = (a.needs || []).map(function (n) { return t('badge_' + n); }).join(' · ');
    var link = el('a', { class: 'app-card', href: appHref(a.slug), style: { '--cat': catVar(a) } },
      el('div', { class: 'app-top' },
        el('span', { class: 'app-n', 'aria-hidden': 'true', text: EDU.fmt(i + 1) }),
        el('span', { class: 'app-aud', text: gradesLabel(a) })),
      el('div', { class: 'app-name' },
        el('span', { class: 'ic', 'aria-hidden': 'true', text: a.icon }),
        el('h3', null, marked(loc(a.title)))),
      el('p', { text: loc(a.desc) }),
      el('span', { class: 'cat-tag', text: '# ' + t('cat_' + a.category) + (needs ? ' · ' + needs : '') }),
      el('span', { class: 'app-open' }, el('span', { 'aria-hidden': 'true', text: '↗ ' }), t('open')));
    return el('div', { class: 'app-cell', style: { '--cat': catVar(a) } }, link, favButton(a.slug));
  }
  /* small card for the shelves */
  function mini(a, isNew) {
    return el('a', { class: 'mini', href: appHref(a.slug), style: { '--cat': catVar(a) } },
      el('span', { class: 'm-ic', 'aria-hidden': 'true', text: a.icon }),
      el('span', { class: 'm-t', text: loc(a.title) }),
      isNew ? el('span', { class: 'm-new', text: t('new_badge') }) : null);
  }

  function rerender(animate) { syncUrl(); renderAud(); renderCats(); renderList(animate); }

  function renderAud() {
    var box = $('#aud'); if (!box) return;
    box.innerHTML = '';
    AUDS.forEach(function (au) {
      var n = au.id === 'all' ? APPS.length : audCount(au);
      if (au.id !== 'all' && !n) return;
      var b = el('button', { class: 'aud-btn', type: 'button', id: 'aud-' + au.id, 'aria-pressed': String(aud === au.id) },
        el('span', { class: 'aud-txt', text: t('aud_' + au.id) }),
        el('span', { class: 'aud-n', text: EDU.fmt(n) }));
      b.addEventListener('click', function () {
        if (aud === au.id) return;
        aud = au.id; cat = 'all';
        store.set('aud', aud);
        rerender(true);
      });
      box.appendChild(b);
    });
  }

  /* Category chips under the tabs and the category picker inside the search box show the same choice. */
  function renderCats() {
    var box = $('#cats'), sel = $('#cat-sel');
    box.innerHTML = ''; sel.innerHTML = '';
    var cats = audCats().filter(function (c) { return COUNTS[c]; });
    var total = cats.reduce(function (s, c) { return s + COUNTS[c]; }, 0);
    function mk(id, icon, label, n) {
      var b = el('button', { class: 'chip', type: 'button', 'aria-pressed': String(cat === id) },
        label, el('span', { class: 'tiny', text: EDU.fmt(n) }));
      b.addEventListener('click', function () { setCat(id); });
      box.appendChild(b);
      sel.appendChild(el('option', { value: id, text: (id === 'all' ? t('cat_all_opt') : label) + ' (' + EDU.fmt(n) + ')' }));
    }
    mk('all', '✨', t('all'), total);
    cats.forEach(function (c) { mk(c, CAT_ICON[c] || '•', t('cat_' + c), COUNTS[c]); });
    sel.value = cat;
  }
  function setCat(id) { cat = id; syncUrl(); renderCats(); renderList(true); }

  /* "Everyone" with no filter mixes the categories (one app from each in turn), so the first screen
     shows the whole range: AI, everyday tools, work, teaching, maths... A category or search lists in order. */
  function mixed(list) {
    var by = {}, order = [];
    list.forEach(function (a) { if (!by[a.category]) { by[a.category] = []; order.push(a.category); } by[a.category].push(a); });
    var out = [], i = 0, left = list.length;
    while (left) { order.forEach(function (c) { if (by[c][i]) { out.push(by[c][i]); left--; } }); i++; }
    return out;
  }

  /* Cards rise into place as they come on screen (first load, and when the audience or category changes; not while
     typing in the search box, where it would flicker). */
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
  function renderList(animate) {
    var list = $('#list'); list.innerHTML = '';
    var shown = APPS.filter(inView);
    var global = false;
    if (query) {
      var qs = terms();
      var scored = function (arr) { return arr.map(function (a) { return [score(a, qs), a]; }).filter(function (p) { return p[0] > 0; }); };
      var hits = scored(shown);
      /* A search that finds nothing for this audience or category looks in the whole library instead. */
      if (!hits.length) { hits = scored(APPS); global = hits.length > 0; }
      hits.sort(function (x, y) { return y[0] - x[0]; });
      shown = hits.map(function (p) { return p[1]; });
    } else if (cat === 'all') shown = mixed(shown);
    var cells = shown.map(card);
    cells.forEach(function (c) { list.appendChild(c); });
    if (animate) reveal(cells);
    $('#empty').hidden = shown.length > 0;
    $('#count').textContent = shown.length ? t(global ? 'count_all' : 'count_shown', { n: EDU.fmt(shown.length) }) : '';
    /* the shelves step aside while someone searches or looks at one category */
    var sh = $('#shelves'); if (sh) sh.hidden = !!query || cat !== 'all';
    QUICK.forEach(function (p) { var c = document.getElementById('quick-' + p[1]); if (c) c.setAttribute('aria-pressed', String(!!query && norm(t(p[0])) === norm(query))); });
  }

  /* ---------- shelves ---------- */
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
    var seen = {}, mine = [];
    EDU.my.favs().concat(EDU.my.recent()).forEach(function (s) { if (BY[s] && !seen[s]) { seen[s] = 1; mine.push(BY[s]); } });
    fillShelf('my', mine.slice(0, 14), false);
    fillShelf('new', newest(), true);
    fillShelf('pop', POPULAR.map(function (s) { return BY[s]; }).filter(Boolean), false);
  }

  /* ---------- hero extras ---------- */
  function renderQuick() {
    var box = $('#quick'); if (!box) return;
    box.innerHTML = '';
    box.appendChild(el('span', { class: 'q-label', text: t('quick_label') }));
    QUICK.forEach(function (p) {
      var b = el('button', { class: 'chip', type: 'button', id: 'quick-' + p[1], 'aria-pressed': 'false', text: t(p[0]) });
      b.addEventListener('click', function () {
        var same = norm(query) === norm(t(p[0]));
        query = same ? '' : t(p[0]);
        $('#q').value = query;
        syncUrl(); renderList(true);
      });
      box.appendChild(b);
    });
    var dice = el('button', { class: 'chip q-dice', type: 'button', id: 'surprise' }, el('span', { class: 'die', 'aria-hidden': 'true', text: '🎲' }), t('surprise'));
    dice.addEventListener('click', surprise);
    box.appendChild(dice);
  }
  function renderOrbit() {
    var box = $('#orbit'); if (!box) return;
    box.innerHTML = '';
    ORBIT.map(function (s) { return BY[s]; }).filter(Boolean).forEach(function (a) {
      box.appendChild(el('a', { class: 'orb', href: appHref(a.slug), tabindex: '-1', 'data-tip': loc(a.title), text: a.icon }));
    });
  }
  /* "Surprise me": a little slot machine that lands on one tool from the current audience */
  function surprise() {
    var pool = APPS.filter(inView); if (!pool.length) pool = APPS;
    if (!pool.length) return;
    var ic = el('div', { class: 'sp-ic', 'aria-hidden': 'true' });
    var name = el('h3'), desc = el('p');
    var open = el('a', { class: 'btn btn-primary btn-lg', id: 'sp-open' }, t('open'), el('span', { 'aria-hidden': 'true', text: ' ↗' }));
    var again = el('button', { class: 'btn btn-lg', type: 'button', id: 'sp-again' }, el('span', { 'aria-hidden': 'true', text: '🎲 ' }), t('surprise_again'));
    var body = el('div', { class: 'sp', 'aria-live': 'polite' }, ic, name, desc, el('div', { class: 'row' }, open, again));
    var timer = null;
    function land() {
      var a = EDU.pick(pool);
      ic.className = 'sp-ic landed'; ic.textContent = a.icon;
      name.textContent = loc(a.title); desc.textContent = loc(a.desc);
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
      var b = el('b', { text: EDU.fmt(APPS.length) });
      h1.appendChild(b); h1.appendChild(document.createTextNode(parts[1]));
      if (!counted) { counted = true; countUp(b, APPS.length, 800); }
    }
    setHref('#subscribe', CONF.subscribe || EDU.YOUTUBE);
    setHref('#schools-link', EDU.ROOT + 'schools.html?lang=' + EDU.lang);
    setHref('#biz-link', EDU.ROOT + 'business.html?lang=' + EDU.lang);
    setHref('#course-link', EDU.ROOT + 'course.html?lang=' + EDU.lang);
    setHref('#contact-link', EDU.ROOT + 'contact.html?lang=' + EDU.lang);
    var zip = $('#zip'), zipUrl = SITE.zip || CONF.zip;
    if (zip && zipUrl) { zip.hidden = false; zip.href = zipUrl; }
    var st = $('#stat-tools'); if (st && st.getAttribute('data-done')) st.textContent = EDU.fmt(APPS.length);
    var sv = $('#stat-visits'); if (sv && sv.getAttribute('data-n')) sv.textContent = EDU.fmt(Number(sv.getAttribute('data-n')));
    document.title = t('doc_title');
    setMeta('description', t('doc_desc'));
  }

  APPS.sort(function (a, b) { return CATS.indexOf(a.category) - CATS.indexOf(b.category) || (a.order || 999) - (b.order || 999) || a.title.en.localeCompare(b.title.en); });
  var typing = null, qEl = $('#q');
  qEl.addEventListener('input', function (e) {
    query = e.target.value.trim(); renderList(false);
    clearTimeout(typing); typing = setTimeout(syncUrl, 400);
  });
  qEl.addEventListener('focus', typeStop);
  qEl.addEventListener('blur', function () { setTimeout(typeStart, 1200); });
  qEl.addEventListener('keydown', function (e) { if (e.key === 'Escape' && qEl.value) { qEl.value = ''; query = ''; syncUrl(); renderList(false); } });
  $('#lib-search').addEventListener('submit', function (e) {
    e.preventDefault(); qEl.blur();
    var first = $('#list .app-card'); if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('#cat-sel').addEventListener('change', function (e) { setCat(e.target.value); });
  $('#share-lib').addEventListener('click', function () { EDU.share(EDU.shareUrl(), t('doc_title')); });
  /* "/" jumps to the search box from anywhere on the page */
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var a = document.activeElement, tag = a && a.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
    e.preventDefault(); window.scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' }); qEl.focus({ preventScroll: true });
  });

  /* cards lean a little towards the pointer, with a soft light under it (mouse only) */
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

  /* sections further down fade up when they come into view; the numbers strip counts up */
  (function rise() {
    var blocks = EDU.$$('.band, .stats, #updates');
    var stats = $('#stats');
    function numbers() {
      var st = $('#stat-tools'); if (st && !st.getAttribute('data-done')) { st.setAttribute('data-done', '1'); countUp(st, APPS.length, 1100); }
      var sl = $('#stat-langs'); if (sl && !sl.getAttribute('data-done')) { sl.setAttribute('data-done', '1'); countUp(sl, 12, 700); }
    }
    if (CALM || !('IntersectionObserver' in window)) { numbers(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in'); io.unobserve(e.target);
        if (e.target === stats) numbers();
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    blocks.forEach(function (b) { b.classList.add('fx-rise'); io.observe(b); });
  })();
  /* the visitor counter (shared/visits.js) also feeds the numbers strip */
  function showVisits(n) {
    var tile = $('#stat-visits-tile'), v = $('#stat-visits');
    if (!tile || !v || typeof n !== 'number' || n < 50) return;
    v.setAttribute('data-n', String(n)); tile.hidden = false; countUp(v, n, 1200);
  }
  if (typeof window.EDU_VISITS === 'number') showVisits(window.EDU_VISITS);
  document.addEventListener('edu:visits', function (e) { showVisits(e.detail); });

  /* "back to search" button after scrolling into the list */
  (function toTop() {
    var b = $('#to-top'); if (!b) return;
    var shown = false;
    function check() { var s = window.scrollY > 900; if (s !== shown) { shown = s; b.classList.toggle('show', s); } }
    window.addEventListener('scroll', check, { passive: true }); check();
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: CALM ? 'auto' : 'smooth' }); setTimeout(function () { qEl.focus({ preventScroll: true }); }, CALM ? 0 : 450); });
  })();

  function renderAll(first) { renderStatic(); renderQuick(); renderOrbit(); renderShelves(); renderAud(); renderCats(); renderList(first === true); renderWelcome(); typeStart(); }
  EDU.onLang(function () { renderAll(false); });
  EDU.my.onChange(renderShelves);
  /* coming back from a tool with the browser's Back button: show it under "My tools" straight away */
  window.addEventListener('pageshow', function (e) { if (e.persisted) renderShelves(); });
  welcomeInit();
  renderAll(true);
  syncUrl();
})();
