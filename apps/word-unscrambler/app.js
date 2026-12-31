/* Word Unscrambler: the page. The search itself is in engine.js, the words are in words.js (loaded after the page is drawn). */
(function () {
  'use strict';
  var U = window.UNSCRAMBLE, HERE = ((document.currentScript && document.currentScript.src) || '').replace(/[^\/]*$/, '');
  var EXAMPLE = 'listen', FIRST = 40, STEP = 400, WHOLE = 3000, SIZES = [5, 6, 7, 8];
  var store = EDU.store('word-unscrambler'), ready = 'wait', shown = {}, now = null, tick = 0, S;
  function $(id) { return document.getElementById(id); }
  function show(e, on) { (typeof e === 'string' ? $(e) : e).hidden = !on; }

  /* ---- what is kept between visits, cleaned on reading ---- */
  function str(v, max) { return typeof v === 'string' ? v.slice(0, max) : ''; }
  function five(v, max) { v = Array.isArray(v) ? v : []; return [0, 1, 2, 3, 4].map(function (i) { return U.az(str(v[i], 20), max); }); }
  function clean(d) {
    d = d && typeof d === 'object' ? d : {}; var p = d.play && typeof d.play === 'object' ? d.play : {}, letters = U.az(str(p.letters, 20), 10);
    return {
      mode: ['find', 'five', 'play'].indexOf(d.mode) >= 0 ? d.mode : 'find', letters: str(d.letters, 60), all: d.all === true, len: d.len > 1 && d.len < 19 ? Math.round(d.len) : 0,
      starts: U.az(str(d.starts, 40), 15), ends: U.az(str(d.ends, 40), 15), has: U.az(str(d.has, 40), 15), not: U.az(str(d.not, 40), 26),
      here: five(d.here, 1), other: five(d.other, 5), out: U.az(str(d.out, 40), 26),
      play: { size: SIZES.indexOf(p.size) >= 0 ? p.size : 6, letters: letters.length > 2 ? letters : '', open: p.open === true, found: (Array.isArray(p.found) ? p.found : []).filter(function (w, i, a) { return typeof w === 'string' && /^[a-z]{3,10}$/.test(w) && a.indexOf(w) === i; }).slice(0, 2000) }
    };
  }
  function save() { store.set('state', S); }

  /* ---- the words ---- */
  function load() {
    ready = 'wait'; draw();
    var s = document.createElement('script'); s.src = HERE + 'words.js';
    s.onload = function () { try { U.load(window.WU_WORDS); window.WU_WORDS = null; ready = U.size() ? 'yes' : 'no'; } catch (e) { console.error(e); ready = 'no'; } draw(); };
    s.onerror = function () { s.remove(); ready = 'no'; draw(); };
    document.head.appendChild(s);
  }

  /* ---- one word: a button that says it aloud ---- */
  function say(w, b) {
    var old = document.querySelector('.wu-word.said'); if (old) old.classList.remove('said'); b.classList.add('said');
    EDU.speak(w, { lang: 'en', rate: .9 }).then(function (ok) { if (!ok) EDU.toast(EDU.t('no_voice'), 4000); });
  }
  function wordButton(w, often, letters, got) {
    var b = EDU.el('button', { type: 'button', class: 'wu-word' + (often ? ' often' : '') + (got ? ' got' : ''), lang: 'en' });
    if (letters == null) b.textContent = w;
    else { var m = U.marks(w, letters); w.split('').forEach(function (c, i) { b.appendChild(m[i] ? EDU.el('u', { text: c }) : document.createTextNode(c)); }); }
    b.onclick = function () { say(w, b); }; return EDU.el('li', null, b);
  }
  function wordList(kids) { var u = EDU.el('ul', { class: 'wu-words no-i18n' }); kids.forEach(function (k) { u.appendChild(k); }); return u; }

  /* ---- search and five boxes ---- */
  function filters() { return ['starts', 'ends', 'has', 'not'].filter(function (k) { return S[k]; }).length; }
  function ask() {
    if (S.mode === 'five') {
      if (!S.out && !S.here.join('') && !S.other.join('')) return { say: 'five_0' };
      return { r: U.five({ here: S.here, other: S.other, out: S.out }), none: 'five_none', head: 'five_n', letters: null };
    }
    var c = U.clean(S.letters), part = S.starts || S.ends || S.has, note = c.foreign ? 'n_az' : c.many ? 'n_max' : '';
    var q = { letters: c.letters, wild: c.wild, all: S.all, starts: S.starts, ends: S.ends, has: S.has, not: S.not };
    if (!c.letters && c.wild && !part) return { say: 'e_wild', note: note };
    if (c.letters.length + c.wild === 1 && !(c.wild && part)) return { say: 'e_one', note: note };
    if (!c.letters && !c.wild && !part) { if (note || S.not) return { say: 'e_one', note: note }; return { r: U.find({ letters: EXAMPLE }), example: true, letters: null }; }
    return { r: U.find(q), none: 'none', head: 'res_n', letters: c.wild && c.letters ? c.letters : null, from: c.letters + '???'.slice(0, c.wild), play: !c.wild && c.letters.length > 2 && c.letters.length < 11 ? c.letters : '', note: note };
  }
  function drawOut() {
    var a = now = ready === 'yes' ? ask() : { say: ready === 'no' ? 'load_bad' : 'loading' }, r = a.r, groups = $('groups'), lens = $('lens'), pick = 0;
    groups.textContent = ''; lens.textContent = '';
    if (r && !r.total) { a.say = a.none; r = a.r = null; }
    show('note', !!a.note); $('note').textContent = a.note ? EDU.t(a.note) : '';
    show('say', !!a.say); $('say').textContent = a.say ? EDU.t(a.say) : ''; show('again', ready === 'no'); show('hint', !!r); show('acts', !!r && !a.example); show(document.querySelector('.wu-top'), !!r); show('to-play', !!(r && a.play && r.groups[0].len > 2 && S.mode === 'find'));
    $('sum').textContent = !r ? '' : a.example ? EDU.t('ex_h', { w: EXAMPLE.toUpperCase() }) : EDU.t(a.head, { n: EDU.fmt(r.total) });
    show(lens, !!r && !a.example && r.groups.length > 1); if (!r) return;
    if (!lens.hidden) {
      pick = r.groups.some(function (g) { return g.len === S.len; }) ? S.len : 0;
      [0].concat(r.groups.map(function (g) { return g.len; })).forEach(function (n) {
        lens.appendChild(EDU.el('button', { type: 'button', class: 'chip', 'data-len': n, 'aria-pressed': String(n === pick), 'aria-label': n ? EDU.t('letters_n', { n: n }) : null, text: n ? String(n) : EDU.t('all_len'), onclick: function () { S.len = n; save(); drawOut(); var b = lens.querySelector('[data-len="' + n + '"]'); if (b) b.focus({ preventScroll: true }); } }));
      });
    }
    a.pick = pick;
    r.groups.forEach(function (g) {
      if (pick && g.len !== pick) return;
      var box = EDU.el('section', { class: 'wu-grp', 'data-len': g.len }), first = S.mode === 'five' || pick || r.groups.length === 1 ? FIRST * 3 : FIRST, at = 0, ul = wordList([]), more = EDU.el('button', { type: 'button', class: 'btn wu-more' });
      function add(n) {
        var from = at, end = Math.min(g.ids.length, at + n); for (; at < end; at++) ul.appendChild(wordButton(U.word(g.len, g.ids[at]), at < g.often, a.letters));
        shown[g.len] = at; more.hidden = at >= g.ids.length; more.textContent = EDU.t('more_n', { n: EDU.fmt(Math.min(STEP, g.ids.length - at)) }); return from;
      }
      more.onclick = function () { var from = add(STEP), b = ul.children[from]; if (b) b.firstChild.focus({ preventScroll: true }); };
      if (S.mode !== 'five') box.appendChild(EDU.el('h3', { text: EDU.t('letters_n', { n: g.len }) + (r.groups.length > 1 ? ' · ' + EDU.fmt(g.ids.length) : '') })); box.appendChild(ul); box.appendChild(more); add(first); groups.appendChild(box);
    });
  }
  /* the list for copying and for paper: every word, but of a very long list only what is open on the page (and then it says how many of how many) */
  function listed() {
    var a = now, r = a && a.r; if (!r || a.example) return null; var gs = r.groups.filter(function (g) { return !a.pick || g.len === a.pick; }), sum = gs.reduce(function (n, g) { return n + g.ids.length; }, 0);
    return {
      title: a.from ? EDU.t('p_head', { w: a.from.toUpperCase() }) : EDU.t('p_head0'), parts: gs.map(function (g) {
        var n = sum <= WHOLE ? g.ids.length : Math.min(shown[g.len] || 0, g.ids.length);
        return { head: EDU.t('letters_n', { n: g.len }) + ' · ' + (n < g.ids.length ? EDU.t('t_found', { n: EDU.fmt(n), m: EDU.fmt(g.ids.length) }) : EDU.fmt(n)), often: g.often, words: g.ids.slice(0, n).map(function (k) { return U.word(g.len, k); }) };
      })
    };
  }
  function copyText() { var l = listed(); return l ? l.title + '\n\n' + l.parts.map(function (p) { return p.head + '\n' + p.words.join(', '); }).join('\n\n') + '\n' : ''; }
  function paper() {
    var box = $('paper'), l = S.mode === 'play' ? null : listed(); box.textContent = ''; document.body.classList.toggle('wu-paper', !!l); if (!l) return;
    box.appendChild(EDU.el('h2', { text: l.title }));
    l.parts.forEach(function (p) { if (S.mode !== 'five') box.appendChild(EDU.el('h3', { text: p.head })); var o = p.words.slice(0, p.often), rest = p.words.slice(p.often), e = EDU.el('p', { class: 'no-i18n', dir: 'ltr' }); if (o.length) e.appendChild(EDU.el('b', { text: o.join(', ') + (rest.length ? ', ' : '') })); e.appendChild(document.createTextNode(rest.join(', '))); box.appendChild(e); });
  }

  /* ---- practice ---- */
  var goal = { letters: null, all: [], often: 0, set: {} };
  function newRound(letters) {
    S.play.letters = letters || U.round(S.play.size, Math.random, S.play.letters); S.play.found = []; S.play.open = false; $('play-w').value = ''; tell(''); save(); drawPlay();
  }
  function setGoal() {
    if (goal.letters === S.play.letters) return; goal = { letters: S.play.letters, all: [], often: 0, set: {} };
    U.find({ letters: S.play.letters, min: 3 }).groups.forEach(function (g) { g.ids.forEach(function (k, i) { var w = U.word(g.len, k); goal.all.push(w); goal.set[w] = i < g.often ? 2 : 1; if (i < g.often) goal.often++; }); });
    S.play.found = S.play.found.filter(function (w) { return goal.set[w]; });
  }
  function tell(key, vars, kind) { var p = $('play-say'); p.className = 'callout ' + (kind || ''); p.textContent = key ? EDU.t(key, vars) : ''; p._k = key ? [key, vars, kind] : null; }
  function used() { var w = U.az($('play-w').value), n = {}; w.split('').forEach(function (c) { n[c] = (n[c] || 0) + 1; }); [].forEach.call($('tiles').children, function (b) { var c = b.getAttribute('data-c'), on = n[c] > 0; if (on) n[c]--; b.setAttribute('aria-disabled', String(on)); }); }
  function drawPlay() {
    show('play-form', S.mode === 'play' && ready === 'yes');
    if (ready !== 'yes') { show('play-in', false); show('play-out', false); show(document.querySelector('.wu-next'), false); show('out', S.mode === 'play'); if (S.mode === 'play') drawOut(); return; }
    show('play-in', true); show('play-out', S.mode === 'play'); show(document.querySelector('.wu-next'), true); if (S.mode === 'play') show('out', false);
    if (S.mode !== 'play') return; if (!S.play.letters) return newRound(); setGoal(); if (!goal.all.length) return newRound();
    var p = S.play, tiles = $('tiles'), L = p.letters.split(''), found = p.found, often = found.filter(function (w) { return goal.set[w] === 2; }).length, by = {}, sort = function (a, b) { return b.length - a.length || (a < b ? -1 : 1); };
    tiles.textContent = ''; tiles.style.setProperty('--n', Math.min(L.length, 8));
    L.forEach(function (c) { tiles.appendChild(EDU.el('button', { type: 'button', class: 'wu-tile', 'data-c': c, text: c.toUpperCase(), onclick: function () { if (this.getAttribute('aria-disabled') === 'true' || S.play.open) return; $('play-w').value += c.toUpperCase(); used(); } })); });
    used(); show('play-make', !p.open); show('play-say', !p.open); show('open', !p.open); $('play-new').classList.toggle('btn-primary', p.open);
    $('sum-often').textContent = EDU.t('t_common', { n: EDU.fmt(often), m: EDU.fmt(goal.often) }); $('sum-all').textContent = EDU.t('t_found', { n: EDU.fmt(found.length), m: EDU.fmt(goal.all.length) }); show('sum-often', goal.often); show($('bar').parentNode, goal.often); $('bar').style.width = (goal.often ? often / goal.often * 100 : 0) + '%';
    goal.all.forEach(function (w) { by[w.length] = by[w.length] || [0, 0]; by[w.length][1]++; }); found.forEach(function (w) { by[w.length][0]++; });
    var ul = $('by-len'); ul.textContent = ''; Object.keys(by).sort(function (a, b) { return b - a; }).forEach(function (n) { ul.appendChild(EDU.el('li', { class: by[n][0] === by[n][1] ? 'full' : '' }, EDU.el('span', { text: EDU.t('letters_n', { n: n }) + ' · ' }), EDU.el('bdi', { class: 'no-i18n', dir: 'ltr', text: by[n][0] + ' / ' + by[n][1] }))); });
    var list = $('play-list'); list.textContent = '';
    if (found.length) list.appendChild(wordList(found.slice().sort(sort).map(function (w) { return wordButton(w, goal.set[w] === 2, null, true); })));
    if (p.open) { var rest = goal.all.filter(function (w) { return found.indexOf(w) < 0; }); if (rest.length) { list.appendChild(EDU.el('h3', { text: EDU.t('t_rest') })); list.appendChild(EDU.el('p', { class: 'wu-hint', style: { margin: '0 0 8px' }, text: EDU.t('hint') })); list.appendChild(wordList(rest.map(function (w) { return wordButton(w, goal.set[w] === 2); }))); } }
  }
  function check() {
    var w = U.az($('play-w').value), p = S.play; if (ready !== 'yes' || p.open) return;
    if (w.length < 3) return tell('t_short', null, 'warning');
    if (!U.fits(w, p.letters)) return tell('t_need', { w: w }, 'danger');
    if (!goal.set[w]) return tell('t_bad', { w: w }, 'danger');
    $('play-w').value = '';
    if (p.found.indexOf(w) >= 0) { used(); return tell('t_dup', { w: w }, 'warning'); }
    p.found.push(w); save(); drawPlay(); EDU.stopSpeaking();
    var left = goal.all.filter(function (x) { return goal.set[x] === 2 && p.found.indexOf(x) < 0; }).length;
    if (p.found.length === goal.all.length) tell('t_all', null, 'success'); else if (!left && goal.set[w] === 2) tell('t_done', null, 'success'); else { tell('correct', null, 'success'); $('play-say').appendChild(EDU.el('b', { class: 'no-i18n', dir: 'ltr', text: ' ' + w })); }
  }

  /* ---- the whole page ---- */
  function draw() {
    [].forEach.call(document.querySelectorAll('[data-for]'), function (e) { e.hidden = e.getAttribute('data-for').split(' ').indexOf(S.mode) < 0; });
    [].forEach.call($('modes').children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === S.mode)); });
    $('letters').placeholder = EDU.t('ph', { w: EXAMPLE.toUpperCase() }); show('btn-x', !!S.letters); var n = filters(); show('fil-n', !!n); $('fil-n').textContent = n; show('fil-x', !!n);
    [].forEach.call(document.querySelectorAll('.wu-five input'), function (e) { e.setAttribute('aria-label', EDU.t(e.parentNode.id === 'here' ? 'v_here' : 'v_else') + ' · ' + (+e.getAttribute('data-i') + 1)); });
    [].forEach.call($('play-n').options, function (o) { o.textContent = EDU.t('letters_n', { n: o.value }); });
    var k = $('play-say')._k; if (k) tell(k[0], k[1], k[2]);
    if (S.mode === 'play') drawPlay(); else drawOut();
  }
  function soon() { save(); show('btn-x', !!S.letters); clearTimeout(tick); tick = setTimeout(draw, 130); }
  function calm() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'; }

  /* a sign whose capital is two letters (ß becomes SS): written as two at once, because Chrome loses the next letter typed over it in a box that shows capitals */
  document.addEventListener('input', function (e) {
    var x = e.target, v = x.value, p; if (!x.classList || !x.classList.contains('wu-az') || e.isComposing) return;
    v = v.replace(/[^\x00-\x7f]/g, function (c) { var u = c.toUpperCase(); return u.length > 1 ? u : c; }); if (v === x.value) return;
    p = x.selectionStart + v.length - x.value.length; x.value = v; x.setSelectionRange(p, p);
  }, true);

  S = clean(store.get('state', null));
  $('letters').value = S.letters; $('all').checked = S.all; ['starts', 'ends', 'has', 'not'].forEach(function (k) { var e = $('f-' + k); e.value = S[k]; e.addEventListener('input', function () { S[k] = U.az(e.value, k === 'not' ? 26 : 15); soon(); }); }); $('more').open = !!filters();
  $('letters').addEventListener('input', function () { S.letters = this.value.slice(0, 60); soon(); });
  $('btn-x').onclick = function () { S.letters = $('letters').value = ''; save(); draw(); $('letters').focus(); };
  $('btn-wild').onclick = function () { var e = $('letters'); if (U.clean(e.value + '?').wild === U.clean(e.value).wild) { EDU.toast(EDU.t('n_max')); return; } e.value += '?'; S.letters = e.value; save(); draw(); };
  $('all').onchange = function () { S.all = this.checked; save(); draw(); };
  $('fil-x').onclick = function () { ['starts', 'ends', 'has', 'not'].forEach(function (k) { S[k] = $('f-' + k).value = ''; }); save(); draw(); $('f-starts').focus(); };
  $('find-form').onsubmit = function (e) { e.preventDefault(); clearTimeout(tick); draw(); if (now && now.example) { $('letters').focus(); return; } if (document.activeElement && document.activeElement.blur && document.activeElement.tagName === 'INPUT') document.activeElement.blur(); if (window.innerWidth < 900) $('out').scrollIntoView({ behavior: calm(), block: 'start' }); };

  ['here', 'other'].forEach(function (id) {
    for (var i = 0; i < 5; i++) (function (i) {
      var e = EDU.el('input', { class: 'wu-az', type: 'text', lang: 'en', dir: 'ltr', maxlength: id === 'here' ? 2 : 5, placeholder: ' ', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'characters', spellcheck: 'false', 'data-i': i }); e.value = S[id][i];
      e.addEventListener('input', function () {
        var v = U.az(e.value, 9), old = S[id][i]; if (id === 'here') { v = v.length > 1 ? v.replace(old, '').slice(-1) : v; e.value = v; } else e.value = v = v.split('').filter(function (c, j, a) { return a.indexOf(c) === j; }).join('').slice(0, 5);
        S[id][i] = v; soon(); if (id === 'here' && v && i < 4) { $(id).children[i + 1].focus(); $(id).children[i + 1].select(); }
      });
      e.addEventListener('keydown', function (k) { if (k.key === 'Backspace' && !e.value && i) { $(id).children[i - 1].focus(); } });
      $(id).appendChild(e);
    })(i);
  });
  $('five-out').value = S.out; $('five-out').addEventListener('input', function () { S.out = U.az(this.value, 26); soon(); });
  $('five-x').onclick = function () { S.here = five(); S.other = five(); S.out = ''; [].forEach.call(document.querySelectorAll('.wu-five input, #five-out'), function (e) { e.value = ''; }); save(); draw(); $('here').children[0].focus(); };
  $('five-form').onsubmit = function (e) { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); };

  $('btn-copy').onclick = function () { EDU.copy(copyText()); };
  $('btn-print').onclick = function () { paper(); window.print(); };
  window.addEventListener('beforeprint', paper);
  $('again').onclick = load;
  $('to-play').onclick = function () { S.mode = 'play'; newRound(now.play); draw(); window.scrollTo(0, 0); };

  SIZES.forEach(function (n) { $('play-n').appendChild(EDU.el('option', { value: n })); }); $('play-n').value = S.play.size;
  $('play-n').onchange = function () { S.play.size = +this.value; newRound(); };
  $('play-new').onclick = function () { newRound(); };
  $('play-w').addEventListener('input', used);
  $('play-back').onclick = function () { $('play-w').value = $('play-w').value.slice(0, -1); used(); };
  $('play-mix').onclick = function () { S.play.letters = U.mix(S.play.letters, Math.random); goal.letters = S.play.letters; save(); drawPlay(); };
  $('play-form').onsubmit = function (e) { e.preventDefault(); check(); };
  $('open').onclick = function () { S.play.open = true; tell(''); save(); drawPlay(); $('play-new').focus({ preventScroll: true }); };
  $('modes').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; S.mode = b.getAttribute('data-mode'); save(); draw(); };

  EDU.init({ slug: 'word-unscrambler', title: 'app_title', waKey: 'shell_wa_tool', onLang: draw });
  draw();
  window.__appTest = { state: function () { return S; }, clean: clean, ready: function () { return ready; }, copyText: copyText, paper: paper, now: function () { return now; }, goal: function () { return goal; }, load: load };
  requestAnimationFrame(function () { setTimeout(load, 0); });
})();
