/* "AI for Everyone" course page (course.html). Strings: shared/course-strings.js (window.COURSE_STRINGS).
   The course is a guided path through tools that already exist: each activity is one app from catalog.js, so its name
   and one-line description come from the catalog in all 12 languages. To change the course, edit window.EDU_COURSE
   below (module id → app slugs) and the m<id>_t / m<id>_d strings; tools/build_catalog.js reads the same list for
   the static (crawlable) copy of the modules and for the numbers in the page's texts.
   Progress and the name on the certificate stay on this device (EDU.store('course')); nothing is sent anywhere. */
window.EDU_COURSE = [
  { id: 1, color: '--c1', apps: ['ai-around-us', 'ai-dictionary', 'ai-project-cycle'] },
  { id: 2, color: '--c2', apps: ['teachable-machine', 'linear-regression-lab', 'decision-tree-builder', 'kmeans-clustering'] },
  { id: 3, color: '--c3', apps: ['image-pixels-filters', 'neural-network-playground', 'confusion-matrix-lab'] },
  { id: 4, color: '--c7', apps: ['tokenizer-lab', 'next-word-predictor', 'sentiment-trainer', 'chatbot-builder'] },
  { id: 5, color: '--c4', apps: ['prompt-builder', 'smart-summarizer', 'ask-your-notes', 'voice-to-text'] },
  { id: 6, color: '--c5', apps: ['ai-ethics-dilemmas', 'fake-news-detective', 'phishing-spotter', 'recommendation-lab'] },
  { id: 7, color: '--c6', apps: ['ai-basics-quiz'] }
];
(function () {
  'use strict';
  if (!window.EDU || !document.getElementById('modules')) return;      /* (the build tool only reads the list above) */
  var BY = {};
  (window.EDU_CATALOG || []).forEach(function (a) { BY[a.slug] = a; });
  /* only activities whose app is published */
  var MODS = window.EDU_COURSE.map(function (m) { return { id: m.id, color: m.color, apps: m.apps.filter(function (s) { return BY[s]; }) }; }).filter(function (m) { return m.apps.length; });
  var ALL = []; MODS.forEach(function (m) { m.apps.forEach(function (s) { ALL.push(s); }); });

  EDU.init({ slug: 'course', title: 'page_title', nav: 'course', strings: window.COURSE_STRINGS, waKey: 'wa_course', sharePath: 'course.html' });
  var $ = EDU.$, el = EDU.el, t = EDU.t;
  var store = EDU.store('course');

  function loc(o) { return (o && (o[EDU.lang] || o.en)) || ''; }
  function doneList() { var a = store.get('done', []); return Array.isArray(a) ? a.filter(function (s) { return ALL.indexOf(s) >= 0; }) : []; }
  function isDone(s) { return doneList().indexOf(s) >= 0; }
  function setDone(s, on) {
    var a = doneList().filter(function (x) { return x !== s; });
    if (on) a.push(s);
    store.set('done', a);
  }
  function appHref(slug) {
    if (window.EDU_PAGE_LANG) return 'apps/' + slug + '/index.html';
    return EDU.ROOT + (EDU.lang === 'en' ? '' : EDU.lang + '/') + 'apps/' + slug + '/index.html' + (EDU.lang === 'en' ? '?lang=en' : '');
  }
  function setHref(sel, href) { var e = $(sel); if (e) e.href = href; }
  function setMeta(name, value) { var m = document.querySelector('meta[name="' + name + '"]'); if (m) m.setAttribute('content', value); }
  function nums(extra) { return Object.assign({ m: EDU.fmt(MODS.length), n: EDU.fmt(ALL.length) }, extra || {}); }

  function lesson(slug, nextSlug) {
    var a = BY[slug], done = isDone(slug);
    var check = el('button', { class: 'c-check', type: 'button', 'aria-pressed': String(done), 'aria-label': t(done ? 'mark_undone' : 'mark_done'), title: t(done ? 'mark_undone' : 'mark_done'), text: '✓' });
    check.addEventListener('click', function () { setDone(slug, !isDone(slug)); render(); });
    var open = el('a', { class: 'btn btn-sm' + (done ? '' : ' btn-primary'), href: appHref(slug), id: 'open-' + slug }, t(done ? 'lesson_again' : 'lesson_open'), el('span', { 'aria-hidden': 'true', class: 'arrow', text: ' →' }));
    /* opening an activity counts as doing it; the tick can be taken back */
    open.addEventListener('click', function () { setDone(slug, true); });
    return el('li', { class: 'c-lesson' + (done ? ' done' : '') + (slug === nextSlug ? ' next' : ''), id: 'lesson-' + slug },
      check,
      el('span', { class: 'ic', 'aria-hidden': 'true', text: a.icon }),
      el('div', { class: 'txt' }, el('b', { text: loc(a.title) }), el('span', { text: loc(a.desc) })),
      open);
  }

  function render() {
    var done = doneList(), next = null;
    for (var i = 0; i < ALL.length; i++) if (done.indexOf(ALL[i]) < 0) { next = ALL[i]; break; }
    var box = $('#modules'); box.textContent = '';
    MODS.forEach(function (m, idx) {
      var all = m.apps.every(function (s) { return done.indexOf(s) >= 0; });
      var ul = el('ol', { class: 'c-lessons' });
      m.apps.forEach(function (s) { ul.appendChild(lesson(s, next)); });
      box.appendChild(el('section', { class: 'card c-mod' + (all ? ' done' : ''), id: 'module-' + m.id, style: { '--mc': 'var(' + m.color + ')' } },
        el('div', { class: 'c-mod-head' },
          el('span', { class: 'c-num', 'aria-hidden': 'true', text: all ? '✓' : EDU.fmt(idx + 1) }),
          el('div', null, el('span', { class: 'tiny', text: t('module_n', { n: EDU.fmt(idx + 1) }) }), el('h3', { text: t('m' + m.id + '_t') }), el('p', { text: t('m' + m.id + '_d') }))),
        ul));
    });

    var pct = ALL.length ? Math.round(done.length * 100 / ALL.length) : 0, complete = ALL.length > 0 && done.length >= ALL.length;
    $('#bar-txt').textContent = complete ? t('progress_done') : t('progress', { done: EDU.fmt(done.length), total: EDU.fmt(ALL.length) });
    $('#bar-fill').style.width = pct + '%';
    $('#bar-p').setAttribute('aria-valuenow', String(pct));
    $('#reset').hidden = !done.length;

    $('#hero-lead').textContent = t('hero_lead', nums());
    $('#start-txt').textContent = !done.length ? t('start_btn') : complete ? t('cert_title') : t('continue_btn', { lesson: loc(BY[next].title) });
    setHref('#start', complete ? '#cert-sec' : next ? '#lesson-' + next : '#modules');
    setHref('#videos', EDU.ROOT + 'videos.html?lang=' + EDU.lang);

    /* certificate */
    var name = String(store.get('name', '') || '');
    var input = $('#cert-name');
    if (document.activeElement !== input) input.value = name;
    $('#cert').classList.toggle('locked', !complete);
    $('#cert-msg').textContent = complete ? t('cert_ready') : t('cert_locked', { left: EDU.fmt(ALL.length - done.length) });
    $('#cert-who').textContent = name || ' ';
    $('#cert-l3').textContent = t('cert_l3', nums());
    $('#cert-print').disabled = !complete || !name.trim();
    var d = Number(store.get('doneAt', 0)) || 0;
    if (complete && !d) { d = Date.now(); store.set('doneAt', d); }
    if (!complete && d) { store.remove('doneAt'); d = 0; }
    try { $('#cert-date').textContent = new Date(d || Date.now()).toLocaleDateString(EDU.langInfo(EDU.lang).tag, { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { $('#cert-date').textContent = new Date(d || Date.now()).toDateString(); }

    document.title = t('doc_title');
    setMeta('description', t('doc_desc', nums()));
  }

  $('#cert-name').addEventListener('input', function (e) {
    store.set('name', e.target.value.slice(0, 60));
    $('#cert-who').textContent = e.target.value.trim() || ' ';
    $('#cert-print').disabled = doneList().length < ALL.length || !e.target.value.trim();
  });
  $('#cert-print').addEventListener('click', function () {
    document.body.classList.add('print-cert');
    var off = function () { document.body.classList.remove('print-cert'); window.removeEventListener('afterprint', off); };
    window.addEventListener('afterprint', off);
    window.print();
  });
  $('#reset').addEventListener('click', function () {
    if (!window.confirm(t('reset_confirm'))) return;
    store.remove('done'); store.remove('doneAt'); render();
  });
  /* a signed-in person's name is offered for the certificate (it can be changed) */
  if (!store.get('name', '')) { var who = EDU.account.hint(); if (who && who.n) store.set('name', who.n.slice(0, 60)); }
  EDU.account.onChange(function (h) { if (h && h.n && !store.get('name', '')) { store.set('name', h.n.slice(0, 60)); render(); } });

  EDU.onLang(render);
  /* back from an activity (Back button): show the new tick */
  window.addEventListener('pageshow', function (e) { if (e.persisted) render(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) render(); });
  render();
})();
