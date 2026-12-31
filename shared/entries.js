/* The small tools on the pages for one question (quick/<id>/, tools/entries/): days from today, hours between two times, stopwatch, wheel, coin, random number, ratio, Roman numerals, height in feet and inches, Islamic date, moon phase, typing speed, photos to PDF, a PDF without its password, HEIC to JPG, tip, CD, FD, SIP, two sides of a card on one page.
   The HTML stands in the page (tools/entries/widgets.js), the sums come from the engine file of the full tool, loaded before this file. Words: EDU_HUB.s (EDU.t), other values: EDU_HUB.c. Nothing is sent anywhere, and nothing is kept.
   The two PDF pages fetch the libraries of the PDF tool from the same place as the tool does, when the first file is chosen; files and passwords stay in the browser
   (only the Islamic date: a day moved by hand is kept where the full tool keeps it, so that both say the same). */
(function () {
  'use strict';
  var box = document.querySelector('[data-entry]'); if (!box || !window.EDU || !EDU.init) return;
  var t = EDU.t, el = EDU.el, C = (window.EDU_HUB || {}).c || {}, id = box.getAttribute('data-entry');
  var $ = function (i) { return document.getElementById('en-' + i); }, all = function (s, r) { return Array.prototype.slice.call((r || box).querySelectorAll(s)); };
  var iso = function (x) { return '\u2066' + x + '\u2069'; }, num = function (v, d) { return EDU.fmt(v, { maximumFractionDigits: d || 0 }); };
  function set(e, s) { if (typeof e === 'string') e = $(e); if (e.textContent !== s) e.textContent = s; }
  /* a = b, each side in one piece; '' = nothing to say */
  function equals(i, a, b) { var e = $(i); if (e.textContent !== (a ? a + ' = ' + b : '')) e.replaceChildren.apply(e, a ? [el('span', { class: 'en-bit', text: a + ' =' }), ' ', el('span', { class: 'en-bit', text: b })] : []); }
  function msg(s) { set('msg', s || ''); }
  /* what people type: other digits, thousands signs -> a number; '' -> null, nonsense -> NaN */
  var ZERO = [0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0x660, 0x6f0];
  function latin(s) { return String(s).replace(/[\u0660-\u0d6f]/g, function (c) { var k = c.charCodeAt(0); for (var i = 0; i < ZERO.length; i++) if (k >= ZERO[i] && k <= ZERO[i] + 9) return String(k - ZERO[i]); return c; }); }
  /* where people write 12,50: one comma with one or two digits after it is the point (a sign for thousands always has three), and in 1.234,50 the points are the signs for thousands */
  function point(s) { s = latin(s).trim(); return /^\D*\d{1,3}(\.\d{3})+,\d{1,2}\D*$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/^([^.,]*\d),(\d{1,2}\D*)$/, '$1.$2'); }
  /* dec: true = the box takes a point; 'money' = also 10.000 for ten thousand, where people write it so, and the sign of the money; unit = what may stand behind the number (170 cm) */
  function read(i, dec, unit) { var s = $(i).value; if (unit) s = s.replace(unit, ''); s = dec ? point(s) : latin(s); if (dec === 'money') { s = s.split(EDU.region.s || '₹').join(''); if (EDU.region.k && /^\s*\d{1,3}(\.\d{3})+\s*$/.test(s)) s = s.replace(/\./g, ''); } s = s.replace(/[\s,₹%]/g, ''); return s === '' ? null : /^(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN; }
  function whole(i, lo, hi, d) { var v = read(i); return v === null || isNaN(v) ? d : Math.min(hi, Math.max(lo, Math.round(v))); }
  /* what cannot be used does not stay in the box: when the visitor leaves it, the number that was used stands there */
  function fix(i, lo, hi, d) { $(i).addEventListener('change', function () { var r = read(i), v = whole(i, lo, hi, d); if (r !== null && r !== v) $(i).value = String(v); }); }
  /* a box with something that cannot be used gets a red line */
  function wrong(i, no) { $(i).setAttribute('aria-invalid', String(!!no)); return !!no; }
  /* boxes with the smallest and the largest number they take: [[box, number, from, to, only whole numbers]] -> '' or what to say; a box with something else gets the red line */
  function limits(list, say) { var bad = ''; list.forEach(function (f) { if (wrong(f[0], !(f[1] !== null && f[1] >= f[2] && f[1] <= f[3]) || (f[4] && f[1] % 1))) bad = bad || t('err_range', { a: say(f[2]), b: say(f[3]) }); }); msg(bad); return bad; }
  /* a day in words: as the calendar of the site writes it (C.months, in all languages), abroad as in the visitor's country; o = { y, m, d } */
  var FMT = null;
  function dayIn(o) { if (C.months) return o.d + ' ' + C.months[o.m - 1] + ' ' + o.y; FMT = FMT || new Intl.DateTimeFormat(EDU.tag, { day: 'numeric', month: 'long', year: 'numeric' }); return FMT.format(new Date(o.y, o.m - 1, o.d, 12)); }
  /* rupees with Indian commas; short = in lakh and crore, for a table on a phone */
  function inr(v, d) { return new Intl.NumberFormat('en-IN', { maximumFractionDigits: d || 0 }).format(v); }
  function rs(v) { return '₹' + inr(Math.round(v)); }
  function short(v) { return v >= 1e7 ? '₹' + t('w_cr', { n: inr(v / 1e7, 2) }) : v >= 1e5 ? '₹' + t('w_l', { n: inr(v / 1e5, 2) }) : rs(v); }
  /* a button that waits a moment: not disabled, or somebody who uses the keyboard would lose the place */
  function rest(v) { $('start').setAttribute('aria-disabled', String(v)); }
  function on(ids, f, ev) { ids.forEach(function (i) { $(i).addEventListener(ev || 'input', f); }); }
  /* a row of buttons, one of them pressed */
  function seg(i, f) { $(i).addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; all('button', $(i)).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); f(b.getAttribute('data-v')); }); }
  /* a size as the PDF tool writes it */
  function size(b) { var x = window.PDFKIT.sizeOf(b); return iso(num(x.v, 2) + ' ' + x.u); }
  function pages(n) { return n === 1 ? t('one') : t('many', { n: num(n) }); }
  /* files by the button or dropped on the box */
  function files(f) { $('file').addEventListener('change', function () { var l = Array.prototype.slice.call(this.files); this.value = ''; if (l.length) f(l); }); ['dragover', 'drop'].forEach(function (k) { $('drop').addEventListener(k, function (e) { e.preventDefault(); var l = k === 'drop' && e.dataTransfer ? Array.prototype.slice.call(e.dataTransfer.files) : []; if (l.length) f(l); }); }); }
  var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var RUN = {
    /* ---------------- days from today ---------------- */
    'days-from-today': function () {
      var D = window.ADC_DATES, date = $('date'), day = dayIn;
      function week(o) { return t('wd' + D.weekday(o)); }
      function start() { return D.parseISO(date.value) || D.today(); }
      function table() {
        var s = start();
        all('.en-tab').forEach(function (tb) {
          var by = tb.id === 'en-weeks' ? 7 : 1;
          all('tr[data-n]', tb).forEach(function (r) { var n = +r.getAttribute('data-n'), o = D.addDays(s, n * by), c = r.lastElementChild; c.replaceChildren(el('b', { text: day(o) }), ' ', el('span', { class: 'muted', text: week(o) })); });
        });
        own();
      }
      function own() {
        var s = start(), v = read('n'), u = $('u').value, n, o; msg('');
        if (wrong('n', v !== null && !(v >= 0 && v % 1 === 0)) || v === null) { set('out', ''); if (v !== null) msg(t('err_num')); return; }
        n = Math.min(v, 1e7) * +$('op').value;
        try { o = u === 'months' ? D.addMonths(s, n) : u === 'years' ? D.addMonths(s, n * 12) : D.addDays(s, u === 'weeks' ? n * 7 : n); } catch (e) { }
        if (!o || !D.valid(o)) { set('out', ''); msg(t('err_range')); return; }
        set('out', day(o) + (EDU.lang === 'ur' ? '\u060c ' : ', ') + week(o));
      }
      /* the start date is today until the visitor chooses another one, also when the page stays open after midnight */
      var day0 = date.value = D.iso(D.today()); function today() { var n = D.iso(D.today()); if (n !== day0 && date.value === day0) { day0 = date.value = n; table(); } }
      setInterval(today, 30000); document.addEventListener('visibilitychange', today);
      on(['date'], table); on(['n', 'op', 'u'], own); on(['op', 'u'], own, 'change');
      seg('unit', function (v) { $('days').hidden = v !== 'days'; $('weeks').hidden = v !== 'weeks'; });
      table();
    },
    /* ---------------- hours between two times ---------------- */
    'hours-between-two-times': function () {
      var X = window.TCX;
      function some(n, u) { return t(u + (n === 1 ? '1' : 'n'), { n: num(n) }); }
      function go() {
        var a = X.clock($('from').value, 0, true), b = X.clock($('to').value, 0, true), brk = whole('brk', 0, 1440, 0) * X.MIN; msg('');
        if (!$('from').value || !$('to').value || a.bad || b.bad) { set('out', ''); set('dec', ''); set('min', ''); return; }
        var v = b.ms - a.ms, next = v < 0; if (next) v += X.DAY;
        if (brk > v) { msg(t('e_brk')); set('out', ''); set('dec', ''); set('min', ''); return; }
        v -= brk; var h = Math.floor(v / X.HOUR), m = Math.round((v % X.HOUR) / X.MIN);
        set('out', ([h && some(h, 'h'), m && some(m, 'm')].filter(Boolean).join(' ') || some(0, 'm')) + (next ? ' (' + t('next_day') + ')' : ''));
        set('dec', num(v / X.HOUR, 2)); set('min', num(v / X.MIN));
      }
      on(['from', 'to', 'brk'], go); fix('brk', 0, 1440, 0); go();
    },
    /* ---------------- stopwatch ---------------- */
    stopwatch: function () {
      var X = window.CTX, sw = X.stopwatch(), last = 0, ticking = false;
      function loop() { set('clock', X.fmtSw(sw.elapsed(Date.now()))); if (sw.running) requestAnimationFrame(loop); else ticking = false; }
      function draw() {
        set('start', t(sw.running ? 'pause' : sw.acc ? 'resume' : 'start')); $('lap').disabled = !sw.running; $('reset').disabled = sw.running || !sw.acc;
        var sp = sw.splits(), ends = sw.ends(), rows = sp.map(function (v, i) { var w = i === ends[0] ? 'fastest' : i === ends[1] ? 'slowest' : ''; return el('tr', { class: w }, el('th', { scope: 'row', text: t('lap_n', { n: num(i + 1) }) }), el('td', { class: 'no-i18n' }, X.fmtSw(v), w && ends[0] !== ends[1] ? el('small', { text: ' ' + t(w) }) : null), el('td', { class: 'no-i18n', text: X.fmtSw(sw.laps[i]) })); }).reverse();
        $('laps').hidden = !rows.length; $('laps').tBodies[0].replaceChildren.apply($('laps').tBodies[0], rows);
        if (sw.running && !ticking) { ticking = true; loop(); } else if (!sw.running) set('clock', X.fmtSw(sw.elapsed(Date.now())));
      }
      $('start').onclick = function () { last = Date.now(); sw.toggle(last); draw(); };
      $('lap').onclick = function () { if (sw.lap(Date.now())) draw(); };
      $('reset').onclick = function () { sw.reset(); draw(); $('start').focus(); };
      document.addEventListener('keydown', function (e) { if (e.key !== ' ' || e.ctrlKey || e.altKey || e.metaKey || (e.target.closest && e.target.closest('button, a, input, textarea, select, summary'))) return; e.preventDefault(); $('start').click(); });
      draw();
    },
    /* ---------------- the wheel ---------------- */
    'spin-the-wheel': function () {
      var K = window.WHEEL, cv = $('wheel'), kind = 'yesno', busy = false, W;
      $('names').value = t('sample').split('|').join('\n');
      function list() { return kind === 'yesno' ? [0, 1, 2].reduce(function (a) { return a.concat(t('w_yes'), t('w_no')); }, []) : kind === 'ten' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(String) : $('names').value.split(/\r?\n/).map(function (s) { return s.trim().slice(0, 60); }).filter(Boolean).slice(0, 100); }
      W = K.make(cv, { css: EDU.css, lang: function () { return EDU.lang; }, names: list, empty: function () { return t('wheel_empty'); }, part: function (i) { return kind === 'yesno' ? (i % 2 ? 4 : 3) : -1; }, dots: function () { return kind === 'ten'; } });
      function fresh() { W.items = list().map(function (x, i) { return i; }); W.rot = 0; W.highlight = []; set('out', ''); draw(); $('start').disabled = !W.items.length; }
      function draw() { W.size(cv.getBoundingClientRect().width || 320); W.draw(); cv.setAttribute('aria-label', t('w_aria', { n: num(W.items.length) })); }
      function lock(v) { busy = v; rest(v); $('names').disabled = v; all('#en-kind button').forEach(function (b) { b.disabled = v; }); }
      function go() { if (busy || !W.items.length) return; var names = list(), at = K.below(W.items.length); lock(true); W.highlight = []; set('out', ''); W.spin(at, function () { lock(false); W.highlight = [at]; W.draw(); set('out', names[at]); }); }
      $('start').onclick = go; cv.addEventListener('click', go);
      seg('kind', function (v) { kind = v; $('names-box').hidden = v !== 'mine'; fresh(); });
      on(['names'], fresh);
      window.addEventListener('resize', draw); EDU.onTheme(function () { W.fresh(); draw(); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { W.fresh(); draw(); });
      fresh();
    },
    /* ---------------- coin ---------------- */
    'coin-toss': function () {
      var X = window.CHANCE, n = [0, 0], turn = 0, busy = false, coin = $('coin').firstElementChild;
      set('out', t('or_q', { a: t('heads'), b: t('tails') })); set('heads', '0'); set('tails', '0');
      function go() {
        if (busy) return; busy = true; var tails = X.rnd(2), was = turn; rest(true); set('out', '\u00a0');
        turn += (calm ? 0 : 1440) + ((tails * 180 - was) % 360 + 360) % 360; coin.style.transform = 'rotateY(' + turn + 'deg)';
        setTimeout(function () { n[tails]++; set('out', t(tails ? 'tails' : 'heads')); set('heads', num(n[0])); set('tails', num(n[1])); busy = false; rest(false); }, calm ? 60 : 900);
      }
      $('start').onclick = go; $('coin').onclick = go;
    },
    /* ---------------- random numbers ---------------- */
    'random-number-generator': function () {
      var X = window.CHANCE;
      function go() {
        var r = X.numbers({ from: latin($('from').value).replace(/[\s,]/g, ''), to: latin($('to').value).replace(/[\s,]/g, ''), count: whole('count', 1, 100, 1), once: $('once').checked, sorted: $('sort').checked });
        if (r.bad) { set('out', ''); msg(t(r.bad === 'big' ? 'm_big' : 'm_whole')); return; }
        set('out', r.list.map(function (v) { return String(v).replace('-', '\u2212'); }).join('  ')); $('out').classList.toggle('many', r.list.length > 6);
        msg(r.only ? t('m_only', { n: num(r.only), a: iso(r.from), b: iso(r.to) }) : r.swapped ? t('m_swap') : '');
      }
      fix('count', 1, 100, 1); $('start').onclick = go; on(['from', 'to', 'count'], function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } }, 'keydown'); go();
    },
    /* ---------------- Roman numerals ---------------- */
    'roman-numerals': function () {
      var N = window.NTW, D = new Date(), full = '', day = '';
      /* read out letter by letter */
      function rom(r) { return el('span', { class: 'en-rom' }, el('span', { 'aria-hidden': 'true', text: r }), el('span', { class: 'edu-sr', text: r.split('').join(' ') })); }
      function go() {
        var s = N.digits($('n').value).trim(), isNum = /\d/.test(s), v = isNum ? read('n') : 0, u = isNum || !s ? null : N.unroman(s), say = '', n = 0;
        if (isNum) { if (v >= 1 && v <= 3999 && v % 1 === 0) n = v; else say = t('e_range'); }
        else if (u) { n = u.n || 0; if (u.why) say = (u.why === 'big' ? t('e_range') : t('e_' + u.why, { c: u.ch })) + (n ? ' ' + t('e_fix', { n: n, r: u.r }) : ''); }
        wrong('n', say); msg(say || (n === 4 ? t('n_clock') : '')); full = n ? isNum || say ? N.roman(n) : String(n) : ''; $('copy').disabled = !n;
        $('out').replaceChildren.apply($('out'), !n ? [] : isNum || say ? [n + ' = ', rom(N.roman(n))] : [rom(N.roman(n)), ' = ' + n]);
        $('parts').replaceChildren.apply($('parts'), !n ? [] : N.parts(n).map(function (p) { return el('li', {}, rom(p.r), ' = ' + (p.how ? p.how + ' = ' : '') + p.v); }));
      }
      function date() {
        var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec($('date').value), l = m && +m[1] > 0 && +m[1] < 4000 ? (EDU.mdy ? [m[2], m[3], m[1]] : [m[3], m[2], m[1]]).map(function (x) { return N.roman(+x); }) : null; wrong('date', !l); day = l ? l.join(' · ') : ''; $('copyday').disabled = !l;
        $('day').replaceChildren.apply($('day'), !l ? [] : [el('span', { class: 'en-rom' }, el('span', { 'aria-hidden': 'true', text: day }), el('span', { class: 'edu-sr', text: l.map(function (r) { return r.split('').join(' '); }).join(', ') }))]);
      }
      /* the first examples: this year and today */
      $('n').value = String(D.getFullYear()); $('date').value = D.getFullYear() + '-' + ('0' + (D.getMonth() + 1)).slice(-2) + '-' + ('0' + D.getDate()).slice(-2); set('order', t(EDU.mdy ? 'mdy' : 'dmy'));
      on(['n'], go); on(['date'], date); $('copy').onclick = function () { EDU.copy(full); }; $('copyday').onclick = function () { EDU.copy(day); }; go(); date();
    },
    /* ---------------- how tall: cm, feet and inches ---------------- */
    'cm-to-feet-and-inches': function () {
      var F = window.UC_FEET, chart = $('chart'), was = { cm: $('cm').value, ft: $('ft').value, 'in': $('in').value };
      function put(i, v) { $(i).value = was[i] = String(v); }
      /* people also write 170 cm, 5 ft, 6 in, and 5'6 in the first box; 5.5 feet is a whole height, so the inches of the last one do not count any more */
      var CM = /\s*cm\.?\s*$/i, FT = /\s*(?:ft|feet|foot|['\u2032\u2019])\.?\s*$/i, IN = /\s*(?:in|inch|inches|["\u2033\u201d]|['\u2032\u2019]{2})\.?\s*$/i, FTIN = /^\s*(\d+)\s*(?:ft|feet|foot|['\u2032\u2019])\.?\s*(\d+(?:[.,]\d+)?)\s*(?:in|inch|inches|["\u2033\u201d]|['\u2032\u2019]{2})?\.?\s*$/i;
      function feet(from) { var m = FTIN.exec(latin($('ft').value)), f = m ? +m[1] : read('ft', true, FT); if (m) put('in', m[2].replace(',', '.')); else if (from === 'ft' && f % 1) put('in', ''); return { ft: f, 'in': read('in', true, IN) }; }
      function both(x) { return t('both', { f: x.ft, i: x['in'] }); }
      /* m = metres; null = nothing typed yet or a number that cannot be a height */
      function show(m) {
        var cm = m === null ? 0 : Math.round(m * 1000) / 10, on1 = chart.querySelector('.is-on'), now = chart.querySelector('[data-cm="' + Math.round(cm) + '"]');
        equals('out', m === null ? '' : EDU.lang === 'ur' ? iso(num(cm, 1) + ' cm') : num(cm, 1) + ' cm', both(F.split(m || 0, 1))); set('form', m === null ? '' : both(F.split(m))); set('dec', m === null ? '' : num(m / F.join(1, 0), 2)); set('all', m === null ? '' : num(m / F.join(0, 1), 1));
        if (on1 && on1 !== now) { on1.classList.remove('is-on'); on1.removeAttribute('aria-current'); } if (now) { now.classList.add('is-on'); now.setAttribute('aria-current', 'true'); }
      }
      /* one side is written, the other follows; 1 to 300 cm */
      function go(from) {
        var left = from === 'cm', cm = read('cm', true, CM), x2 = left ? null : feet(from), f = left ? null : x2.ft, n = left ? null : x2['in'], none = left ? cm === null : f === null && n === null, m = left ? cm / 100 : F.join(f || 0, n || 0), odd = !left && (isNaN(f) || isNaN(n)), ok = !none && !odd && m >= 0.01 - 1e-9 && m <= 3 + 1e-9;        /* odd = letters in the box for feet or inches */
        wrong('cm', left && !none && !ok); wrong('ft', !left && !none && !ok && (odd ? isNaN(f) : f !== null)); wrong('in', !left && !none && !ok && (odd ? isNaN(n) : n !== null)); msg(none || ok ? '' : t('bad'));
        if (left) { var x = ok ? F.split(m, 1) : null; put('ft', x ? x.ft : ''); put('in', x ? x['in'] : ''); } else put('cm', ok ? Math.round(m * 1000) / 10 : '');
        show(ok ? m : null);
      }
      ['cm', 'ft', 'in'].forEach(function (i) { $(i).addEventListener('input', function () { if ($(i).value === was[i]) return; was[i] = $(i).value; go(i); }); });
      $('ft').addEventListener('blur', function () { var m = FTIN.exec(latin($('ft').value)); if (m) put('ft', m[1]); });
      /* 5.5 feet or 5 feet 14 inches: when the visitor leaves the boxes, feet and inches stand there as people say them */
      on(['ft', 'in'], function () { setTimeout(function () { if (document.activeElement === $('ft') || document.activeElement === $('in')) return; var y = feet(), f = y.ft, n = y['in']; if ((f === null && n === null) || !(f || 0) && !(n || 0) || !$('cm').value) return; var x = F.split(F.join(f || 0, n || 0), 1); put('ft', x.ft); put('in', x['in']); }, 0); }, 'blur');
      go('cm');
    },
    /* ---------------- the Islamic date ---------------- */
    'islamic-date-today': function () {
      var P = window.PRAY, store = EDU.store('prayer-times'), towns = P.towns(window.PLACES), names = t('hm').split('|'), date = $('date'), day0 = '', shift = 0, w = null;
      function kept() { var s = store.get('s', null); return s && typeof s === 'object' ? s : {}; }
      function hijri(n) { var h = P.hijri(n, shift); return h.d + ' ' + names[h.m - 1] + ' ' + h.y; }
      function other() { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date.value), ok = m && +m[1] >= 1900 && +m[1] < 2100, n = ok ? P.num(+m[1], +m[2], +m[3]) : 0; wrong('date', !ok); equals('out', ok ? dayIn(P.parts(n)) : '', ok ? hijri(n) : ''); }
      /* the same country, clock and moved days as in the full tool */
      function go() {
        w = P.where(towns, kept(), EDU.abroad ? EDU.region.c : ''); shift = P.usual(w.cc) + w.hand;
        var n = P.today(w.tz, Date.now()), o = P.parts(n), iso1 = o.y + '-' + ('0' + o.m).slice(-2) + '-' + ('0' + o.d).slice(-2);
        set('day', t('wd' + o.w) + (EDU.lang === 'ur' ? '\u060c ' : ', ') + dayIn(o)); set('until', hijri(n)); set('after', hijri(n + 1));
        msg(t(P.usual(w.cc) ? 'asia' : 'saudi') + (w.hand ? ' ' + t('moved', { n: iso((w.hand > 0 ? '+' : '\u2212') + Math.abs(w.hand)) }) : '')); $('less').setAttribute('aria-disabled', String(w.hand <= -2)); $('more').setAttribute('aria-disabled', String(w.hand >= 2));
        all('#en-months li', document).forEach(function (e, i) { var is = i === P.hijri(n, shift).m - 1; e.classList.toggle('is-on', is); if (is) e.setAttribute('aria-current', 'true'); else e.removeAttribute('aria-current'); });
        if (date.value === day0) day0 = date.value = iso1; other();
      }
      function move(d) { return function () { var h = P.byHand(w.hand + d), s = kept(), hs = {}, c; if (h === w.hand) return; for (c in s.hs || {}) hs[c] = s.hs[c]; if (h) hs[w.cc] = h; else delete hs[w.cc]; s.hs = hs; store.set('s', s); go(); }; }
      $('less').onclick = move(-1); $('more').onclick = move(1); on(['date'], other); go();
      /* midnight, or a change in the full tool in the meantime */
      setInterval(go, 30000); document.addEventListener('visibilitychange', go); window.addEventListener('pageshow', go);
    },
    /* ---------------- the moon now, by the clock of the device ---------------- */
    'moon-phase-today': function () {
      var P = window.PAN, names = t('names').split('|'), zone = '', south, half12 = true;
      /* the time zones south of the equator: from there the moon stands the other way round */
      var SOUTH = /^(Antarctica\/|Australia\/|Africa\/(Blantyre|Brazzaville|Bujumbura|Dar_es_Salaam|Gaborone|Harare|Johannesburg|Kigali|Kinshasa|Luanda|Lubumbashi|Lusaka|Maputo|Maseru|Mbabane|Nairobi|Windhoek)$|America\/(Araguaina|Argentina\/.*|Asuncion|Bahia|Belem|Buenos_Aires|Campo_Grande|Catamarca|Cordoba|Coyhaique|Cuiaba|Eirunepe|Fortaleza|Guayaquil|Jujuy|La_Paz|Lima|Maceio|Manaus|Mendoza|Montevideo|Noronha|Porto_Acre|Porto_Velho|Punta_Arenas|Recife|Rio_Branco|Rosario|Santarem|Santiago|Sao_Paulo)$|Asia\/(Dili|Jakarta|Jayapura|Makassar)$|Atlantic\/(South_Georgia|St_Helena|Stanley)$|Indian\/(Antananarivo|Chagos|Christmas|Cocos|Comoro|Kerguelen|Mahe|Mauritius|Mayotte|Reunion)$|Pacific\/(Apia|Auckland|Bougainville|Chatham|Easter|Efate|Enderbury|Fakaofo|Fiji|Funafuti|Galapagos|Gambier|Guadalcanal|Kanton|Marquesas|Nauru|Niue|Norfolk|Noumea|Pago_Pago|Pitcairn|Port_Moresby|Rarotonga|Tahiti|Tongatapu|Wallis)$)/;
      try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; half12 = !!new Intl.DateTimeFormat(EDU.tag || 'en-IN', { hour: 'numeric' }).resolvedOptions().hour12; } catch (e) { }
      south = SOUTH.test(zone); all('button', $('half')).forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-v') === 'south') === south)); });
      function on2(n) { return ('0' + n).slice(-2); }
      function clock(d) { var h = d.getHours(), m = on2(d.getMinutes()); return iso(half12 ? (h % 12 || 12) + ':' + m + (h < 12 ? '\u00a0am' : '\u00a0pm') : on2(h) + ':' + m); }
      function date(d) { return dayIn({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }); }
      /* a few short words stay on one line */
      function keep(s) { return s.length < 13 ? s.replace(/ /g, '\u00a0') : s.replace(/(\d) /, '$1\u00a0'); }
      function gap(d, now) { var n = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); return n < 1 ? t('today') : n === 1 ? t('tomorrow') : keep(t('days', { n: num(n) })); }
      /* a day in bold with the rest small below it; written only when it changes */
      function two(e, big, small) { if (e.textContent !== big + ' ' + small) e.replaceChildren(el('b', { text: big }), ' ', el('span', { class: 'muted', text: small })); }
      /* the nearest minute */
      function near(ms) { return new Date(ms + 30e3); }
      function go() {
        var ms = Date.now(), now = new Date(ms), f = P.face(ms, south), k = P.phase(ms), dark = P.nextMoon(ms, false), full = P.nextMoon(ms, true), comma = EDU.lang === 'ur' ? '\u060c ' : ', ', isFull;
        set('day', t('wd' + now.getDay()) + comma + date(now) + comma + clock(now));
        $('moon').setAttribute('d', f.d); $('moon').setAttribute('transform', f.left ? 'scale(-1 1)' : 'scale(1 1)');
        set('out', names[k]); set('way', t(k === 0 ? 'dark' : k === 4 ? 'whole' : k < 4 ? 'grow' : 'shrink')); set('lit', iso(num(f.lit * 100) + '%'));
        [['new', dark], ['full', full]].forEach(function (x) { var d = near(x[1]); two($(x[0]), date(d), clock(d) + ' · ' + gap(d, now)); });
        isFull = full < dark; all('#en-moons tbody tr', document).forEach(function (r) {
          var at = isFull ? full : dark, d = near(at), th = r.firstElementChild; set(th.lastElementChild, names[isFull ? 4 : 0]); th.firstElementChild.classList.toggle('is-full', isFull); two(r.lastElementChild, date(d), clock(d));
          if (isFull) full = P.nextMoon(at + 6e7, true); else dark = P.nextMoon(at + 6e7, false); isFull = !isFull;
        });
      }
      seg('half', function (v) { south = v === 'south'; go(); }); go();
      setInterval(go, 20000); document.addEventListener('visibilitychange', go); window.addEventListener('pageshow', go);
    },
    /* ---------------- one minute of typing: letters, speed and accuracy as in the typing tutor ---------------- */
    'typing-speed-test': function () {
      var Y = window.TYPE, LIMIT = 60000, ta = $('ta'), show = $('text'), first = Object.keys(C.texts)[0], lang = first, at = {}, r = null, spans = [], seen = [], cur = -1, begun = 0, ended = 0, done = false, making = false, tick = 0;
      function gone() { return begun ? (done ? ended : Date.now()) - begun : 0; }
      function stats() {
        var ms = Math.min(LIMIT, gone()), left = Math.ceil((LIMIT - ms) / 1000);
        set('time', Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2)); $('left').style.width = (1 - ms / LIMIT) * 100 + '%';
        set('speed', num(ms >= 2000 || done ? Math.round(Y.speed(r, ms)) : 0)); set('acc', num(Y.shown(r, Y.accuracy(r))) + '%'); set('err', num(r.errors));
      }
      function paint() {
        var st = r.st, T = r.T, now = done ? -1 : st.length && st[st.length - 1] === 'pend' ? st.length - 1 : r.typedLen < T.length ? r.typedLen : -1;
        T.forEach(function (g, i) { var c = (st[i] || '') + (i === now ? ' cur' : '') + (g === ' ' ? ' sp' : ''); if (seen[i] !== c) spans[i].className = seen[i] = c; });
        if (now >= 0 && now !== cur) { var y = spans[now].offsetTop, h = show.clientHeight; if (y < show.scrollTop + 4 || y > show.scrollTop + h * .6) show.scrollTop = Math.max(0, y - h * .3); } cur = now;
      }
      function begin() {
        var text = Y.normTarget(C.texts[lang][at[lang] || 0]), own = lang !== 'en', dir = lang === 'ur' ? 'rtl' : 'ltr'; clearInterval(tick); r = Y.run(text, lang, own); begun = ended = 0; done = making = false; seen = []; cur = -1;
        spans = r.T.map(function (g) { return el('span', { text: g }); }); show.replaceChildren.apply(show, spans); show.scrollTop = 0; [show, ta, $('read')].forEach(function (e) { e.lang = lang; e.dir = dir; }); set('read', text);
        /* no corrections by the phone. Indian scripts: many phone keyboards make the letters only in their row of suggestions, and "off" would take it away (the same in the typing tutor) */
        ['autocomplete', 'autocorrect'].forEach(function (a) { if (own) ta.removeAttribute(a); else ta.setAttribute(a, 'off'); }); if (own) ta.removeAttribute('spellcheck'); else ta.setAttribute('spellcheck', 'false');
        ta.value = ''; ta.readOnly = false; set('out', ''); msg(t('start_hint')); set($('speed').previousElementSibling, t(own ? 'speed_cpm' : 'speed_wpm')); paint(); stats();
      }
      function stop(why) { clearInterval(tick); done = true; ended = Math.min(Date.now(), begun + LIMIT); ta.readOnly = true; paint(); stats(); msg(t(why)); set('out', t(r.nat ? 'res_c' : 'res_w', { n: num(Math.round(Y.speed(r, gone()))) })); if (window.matchMedia && matchMedia('(pointer: coarse)').matches) ta.blur(); }
      function typed() {
        if (done) return; var G = Y.graphemes(Y.normTyped(ta.value), r.lang), n = r.T.length, st;
        if (G.length && !begun) { begun = Date.now(); msg(''); tick = setInterval(function () { if (gone() < LIMIT) return stats(); Y.commit(r, r.st); stop('res_time_up'); }, 200); }
        if (begun && gone() >= LIMIT) { Y.commit(r, r.st); return stop('res_time_up'); }
        st = r.st = Y.judge(G, r.T); r.typedLen = G.length; if (!making || !r.nat) Y.commit(r, st);
        if (G.length >= n && st[n - 1] !== 'pend' && !(making && r.nat)) { Y.commit(r, st); return stop('res_done'); } paint(); stats();
      }
      ta.addEventListener('input', typed); ta.addEventListener('compositionstart', function () { making = true; }); ta.addEventListener('compositionend', function () { making = false; typed(); });
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); if (e.key === 'Escape') { e.preventDefault(); begin(); } });
      ['paste', 'drop'].forEach(function (k) { ta.addEventListener(k, function (e) { e.preventDefault(); msg(t('no_paste')); }); });
      show.addEventListener('click', function () { ta.focus(); });
      $('again').onclick = function () { at[lang] = ((at[lang] || 0) + 1) % C.texts[lang].length; begin(); ta.focus(); };
      if ($('which')) seg('which', function (v) { lang = v; begin(); });
      begin();
    },
    /* ---------------- photos -> one PDF ---------------- */
    'jpg-to-pdf': function () {
      var K = window.PDFKIT, MAX = 60, SHARP = 250, GOOD = 0.85, list = $('files'), items = [], paper = EDU.paper().id, made = null, run = 0, wait = 0, want = false, reading = 0, chain = Promise.resolve();
      all('button', $('size')).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === paper)); });
      function places() { return K.pages(items, { size: paper, orient: 'auto', margin: paper === 'fit' ? 'none' : 'small', per: 1, card: false }); }
      function draw() {
        places().forEach(function (p, i) {
          var it = items[i], s = p.slots[0], k = 92 / Math.max(p.w, p.h), e = it.sheet; e.style.width = p.w * k + 'px'; e.style.height = p.h * k + 'px';
          if (it.shown !== it.rot) { e.replaceChildren(K.view(it, 'original')); it.shown = it.rot; }
          e.firstChild.style.cssText = 'left:' + s.x / p.w * 100 + '%;top:' + s.y / p.h * 100 + '%;width:' + s.w / p.w * 100 + '%;height:' + s.h / p.h * 100 + '%';
          set(it.no, t('page', { n: num(i + 1) })); it.up.setAttribute('aria-disabled', String(!i)); it.down.setAttribute('aria-disabled', String(i === items.length - 1));
        });
      }
      /* the PDF is made again after every change, so that its size is the real one; a picture that stays the same is used again. While chosen photos are still being read (reading) it waits, so that no photo is missing */
      function shot(it, side, look, q) { var k = it.rot + ' ' + Math.round(side), s; if (it.shot && it.shot.k === k) return it.shot.p; s = it.shot = { k: k, p: K.jpeg(it, side, look, q) }; s.p.catch(function () { if (it.shot === s) it.shot = null; }); return s.p; }
      function change() { var some = !!(items.length || reading); run++; made = null; clearTimeout(wait); draw(); $('save').setAttribute('aria-disabled', String(!some)); set('info', t(some ? 'busy_save' : 'empty')); if (!some) want = false; else if (!reading) wait = setTimeout(build, 250); }
      function build() {
        var me = run; function step() { if (me !== run) throw K.CANCEL; }
        K.load(true).then(function () { step(); return K.images(places(), SHARP, GOOD, 'original', step, shot); }).then(function (x) {
          if (me !== run) return; made = { blob: new Blob([x.bytes], { type: 'application/pdf' }), name: K.baseName(items[0].name) + '.pdf' }; set('info', pages(x.pages) + ' · ' + size(made.blob.size)); if (want) save();
        }, function (e) { if (me !== run) return; want = false; made = 0; set('info', ''); msg(t(e && e.engine ? 'engine_failed' : 'i_failed')); });
      }
      function save() { want = false; EDU.download(made.name, made.blob); }
      /* before it is ready: as soon as it is; after a failure: once more */
      $('save').onclick = function () { if (!items.length && !reading) return; if (made) return save(); want = true; if (made === 0) { made = null; msg(''); set('info', t('busy_save')); build(); } };
      function row(it) {
        function b(key, sign, f) { return el('button', { type: 'button', class: 'btn en-ib', title: t(key), 'aria-label': t(key) + ': ' + it.name, text: sign, onclick: f }); }
        function move(d) { return function () { var i = items.indexOf(it), j = i + d; if (j < 0 || j >= items.length) return; items.splice(i, 1); items.splice(j, 0, it); list.insertBefore(it.li, d < 0 ? items[j + 1].li : items[j - 1].li.nextSibling); this.focus(); msg(t('moved', { n: num(j + 1) })); change(); }; }
        it.sheet = el('span', { class: 'en-sheet', 'aria-hidden': 'true' }); it.no = el('b'); it.up = b('i_up', '\u2191', move(-1)); it.down = b('i_down', '\u2193', move(1));
        it.li = el('li', {}, el('span', { class: 'en-sheet-box' }, it.sheet), el('span', { class: 'en-ftx' }, it.no, el('span', { class: 'muted small no-i18n', dir: 'auto', text: it.name })), el('span', { class: 'en-ibs' }, it.up, it.down, b('i_rotate', '\u21bb', function () { it.rot = (it.rot + 90) % 360; msg(''); change(); }), b('remove', '\u2715', function () {
          var i = items.indexOf(it), next; items.splice(i, 1); it.li.remove(); next = items[Math.min(i, items.length - 1)]; (next ? next.li.querySelector('.en-ibs').lastElementChild : $('file')).focus(); msg(''); change();
        })));
        list.appendChild(it.li);
      }
      files(function (l) {
        var over = false; msg(''); $('heic').hidden = true; reading++; change();
        l.forEach(function (f) { chain = chain.then(function () { if (items.length >= MAX) { over = true; return; } return K.photo(f, 240).then(function (it) { it.name = f.name; items.push(it); row(it); draw(); }, function () { msg(t('bad', { name: iso(f.name) })); $('heic').hidden = false; }); }); });
        chain = chain.then(function () { reading--; if (over) msg(t('most')); change(); });
      });
      seg('size', function (v) { paper = v; msg(''); if (items.length) change(); });
    },
    /* ---------------- a PDF without its password ---------------- */
    'remove-password-from-pdf': function () {
      var K = window.PDFKIT, SHARP = 150, GOOD = 0.85, file = null, run = 0, answer = null, busy = 0, made = null;
      function wait(v) { $('save').setAttribute('aria-disabled', String(v)); $('stop').hidden = !v; }
      function clean() { run++; busy = 0; if (answer) { answer(null); answer = null; } if (file) { file.pdf.destroy(); file = null; } made = null; $('pw').value = ''; wrong('pw', false); $('lock').hidden = $('ready').hidden = $('card').hidden = true; $('thumb').hidden = true; $('thumb').removeAttribute('src'); set('info', ''); wait(false); }
      function card(name, more) { set('name', name); set('pages', more); $('card').hidden = false; }
      /* asked by pdf.js: the first time, and after every wrong password */
      function ask(bad) { return new Promise(function (ok) { answer = ok; msg(t(bad ? 'pw_wrong' : 'locked')); $('lock').hidden = false; $('open').setAttribute('aria-disabled', 'false'); wrong('pw', bad); $('pw').focus(); $('pw').select(); }); }
      files(function (l) {
        var f = l[0], me; clean(); me = run; card(f.name, ''); msg(t('engine_loading'));
        K.prepare(f, function (b) { return K.open(b, null, function (bad) { return me === run ? ask(bad) : Promise.resolve(null); }); }, true).then(function (x) {
          if (me !== run) { x.pdf.destroy(); return; } answer = null; $('pw').value = ''; card(x.name, pages(x.pages) + ' · ' + size(x.size)); if (x.thumbUrl) { $('thumb').src = x.thumbUrl; $('thumb').hidden = false; }
          if (!x.locked) { x.pdf.destroy(); msg(t('none')); return; }
          var was = $('lock').contains(document.activeElement); file = x; $('ready').hidden = false; $('lock').hidden = true; msg(t('open')); if (was) $('save').focus();
        }, function (e) { if (me !== run) return; answer = null; $('lock').hidden = $('card').hidden = true; msg(t(e && e.notPdf ? 'not_pdf' : e && e.engine ? 'engine_failed' : 'bad')); });
      });
      $('lock').addEventListener('submit', function (e) { e.preventDefault(); var v = $('pw').value, f = answer; if (!f) return; if (!v) { $('pw').focus(); return; } answer = null; $('open').setAttribute('aria-disabled', 'true'); f(v); });
      $('show').addEventListener('change', function () { $('pw').type = this.checked ? 'text' : 'password'; $('pw').focus(); });
      function give() { EDU.download(made.name, made.blob); msg(t('done', { name: iso(made.name), pages: pages(file.pages), s: size(made.blob.size) })); }
      $('save').onclick = function () {
        if (busy || !file) return; if (made) return give(); var me = run, turn = busy = Date.now() + Math.random(); wait(true); msg(t('busy_save'));
        K.raster(file.pdf, SHARP, GOOD, false, function (k, n) { if (me !== run || turn !== busy) throw K.CANCEL; set('info', k < n ? t('busy_page', { p: num(k + 1), total: num(n) }) : ''); }).then(function (x) {
          if (me !== run || turn !== busy) return; busy = 0; if (document.activeElement === $('stop')) $('save').focus(); wait(false); made = { blob: new Blob([x.bytes], { type: 'application/pdf' }), name: K.baseName(file.name) + '-unlocked.pdf' }; give();
        }, function (e) { if (me !== run || (e === K.CANCEL && turn !== busy)) return; busy = 0; wait(false); set('info', ''); msg(t('failed')); });
      };
      $('stop').onclick = function () { busy = 0; $('save').focus(); wait(false); set('info', ''); msg(t('stopped')); };
      /* what was opened does not stay in memory after the page is left for good */
      window.addEventListener('pagehide', function (e) { if (!e.persisted) clean(); });
    },
    /* ---------------- ratio ---------------- */
    'ratio-calculator': function () {
      var H = window.HLF, ids = ['a', 'b', 'c', 'd']; H.HOME.points = !!(EDU.abroad && EDU.region.k);        /* 1.000 is a thousand there, as in the full tool */
      function text(v) { var w = H.writeOf(v); return w.q ? (String(w.int) === '0' ? '' : w.int + ' ') + w.p + '/' + w.q : w.int + (w.dec ? '.' + w.dec : ''); }
      function go() {
        var raw = ids.map(function (i) { return $(i).value.trim(); });
        /* one number has points for thousands (1.000): then 2.500 beside it is a thousand too */
        if (H.HOME.points && raw.some(function (s) { return /^[1-9]\d{0,2}((\.\d{3})*\.000|(\.\d{3}){2,})$/.test(s); })) raw = raw.map(function (s) { return /^[1-9]\d{0,2}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s; });
        var P = raw.map(function (s) { return s ? H.part(s) : null; }), bad = ''; msg(''); set('low', ''); set('miss', '');
        P.forEach(function (p, i) { var no = p && p.bad; wrong(ids[i], no); if (no) bad = bad || (no === 'long' ? 'e_long' : 'e_ratio'); });
        if (bad) { msg(t(bad)); return; }
        var pair = P[0] && P[1] ? [P[0], P[1]] : P[2] && P[3] ? [P[2], P[3]] : null, n = P.filter(Boolean).length;
        if (n < 2 || (!pair && n < 3)) { msg(t('e_two')); return; }
        if (pair) set('low', iso(H.simplify(pair).out.join(' : ')));
        if (n === 3) set('miss', text(H.missing(P.map(function (p) { return p ? p.v : null; })).x));
        if (n === 4) { var x = H.mul(P[0].v, P[3].v), y = H.mul(P[1].v, P[2].v); msg(t(x[0] === y[0] && x[1] === y[1] ? 'r_eq' : 'r_ne')); }
      }
      on(ids, go); go();
    },
    /* ---------------- iPhone photo -> JPG ---------------- */
    'heic-to-jpg': function () {
      var H = window.HEIC, MAX = 20, made = [], chain = Promise.resolve(), drop = $('drop');
      function size(n) { return n < 1e6 ? num(n / 1000) + ' KB' : num(n / 1e6, 1) + ' MB'; }
      function save(m) { var a = el('a', { href: m.url, download: m.name }); document.body.appendChild(a); a.click(); a.remove(); }
      function add(files) {
        Array.prototype.slice.call(files, 0, MAX).forEach(function (f) {
          var note = el('span', { class: 'muted small', text: t('st_working') }), row = el('li', {}, el('span', { class: 'en-thumb', 'aria-hidden': 'true' }), el('span', { class: 'en-ftx' }, el('b', { class: 'no-i18n', dir: 'auto', text: f.name }), note)); $('files').appendChild(row);
          chain = chain.then(function () { return H.toJpg(f, 0.92, function () { msg(t('heic_loading')); }); }).then(function (r) {
            var m = { url: URL.createObjectURL(r.blob), name: f.name.replace(/\.[^.]*$/, '') + '.jpg' }; made.push(m); msg('');
            row.firstElementChild.appendChild(el('img', { src: m.url, alt: '' })); note.textContent = iso(num(r.w) + ' × ' + num(r.h)) + ' · ' + size(r.blob.size);
            row.appendChild(el('a', { class: 'btn btn-primary', href: m.url, download: m.name, text: t('download') + ' JPG' })); $('all').hidden = made.length < 2;
          }, function (e) { var net = /load|timeout|missing/.test(e && e.message); row.classList.add('bad'); note.textContent = t(net ? 'heic_failed' : 'err_open'); msg(''); });
        });
        if (files.length > MAX) chain = chain.then(function () { msg(t('most')); });
      }
      $('file').addEventListener('change', function () { add(this.files); this.value = ''; });
      ['dragover', 'drop'].forEach(function (k) { drop.addEventListener(k, function (e) { e.preventDefault(); if (k === 'drop' && e.dataTransfer) add(e.dataTransfer.files); }); });
      $('all').onclick = function () { made.forEach(function (m, i) { setTimeout(save, i * 250, m); }); };
    },
    /* ---------------- tip ---------------- */
    'tip-calculator': function () {
      var X = window.SPLIT, bill0 = X.rsNum(EDU.sample(1200) * 100).replace(/\.00$/, '');
      $('bill').value = bill0; $('pct').value = String(X.TIP0);
      function go() {
        var b = X.parseMoney(point($('bill').value)), p = X.parseNum(point($('pct').value)), n = whole('n', 1, 999, 1), up = $('up').checked, no1 = wrong('bill', b !== null && !(b >= 0 && b < 1e12)), no2 = wrong('pct', p !== null && !(p >= 0 && p <= 100)), bad = no1 || no2; msg(no1 ? t('err_amount') : no2 ? t('err_tax') : '');
        var r = X.tipCalc(bad ? 0 : b || 0, bad ? 0 : p || 0, n, up); set('each', X.rs(r.each)); set('tip', X.rs(r.tip)); set('total', X.rs(r.total));
        if (!bad && up && b > 0) msg(t('tp_real', { p: num(r.tip / b * 100, 1) }));
        var body = $('tips').tBodies[0]; body.replaceChildren.apply(body, X.TIPS.map(function (q) { var x = X.tipCalc(bad ? 0 : b || 0, q, n, up); return el('tr', { class: q === p ? 'is-on' : '' }, el('th', { scope: 'row', class: 'no-i18n', text: q + '%' }), el('td', { text: X.rs(x.tip) }), el('td', { text: X.rs(x.total) }), el('td', { text: X.rs(x.each) })); }));
      }
      on(['bill', 'pct', 'n'], go); fix('n', 1, 999, 1); on(['up'], go, 'change'); go();
    },
    /* ---------------- certificate of deposit: the yearly rate already includes the compounding (world) ---------------- */
    'cd-calculator': function () {
      var S = window.SAVE, D = EDU.region.d ? 2 : 0, most = { 1: 600, 12: 50 };
      function plain(v, d) { return new Intl.NumberFormat(EDU.tag, { minimumFractionDigits: d, maximumFractionDigits: d }).format(v); }
      function cash(v) { return EDU.cur + plain(v, v < 1e7 ? D : 0); }
      $('amt').value = plain(EDU.sample(200000), 0);
      function go() {
        var a = read('amt', 'money'), r = read('rate', true), n = read('time'), u = +$('u').value, body = $('years').tBodies[0];
        var bad = limits([['amt', a, 1, 1e12], ['rate', r, 0, 50], ['time', n, 1, most[u], true]], function (v) { return plain(v, 0); });
        function one(months) { return S.run('one', { amount: a, rate: r, years: months / 12 }); }
        var x = bad ? null : one(n * u); set('value', x ? cash(x.value) : ''); set('gain', x ? cash(x.gain) : ''); set('grow', x ? num(x.gain / a * 100, 2) + '%' : '');
        body.replaceChildren.apply(body, [1, 2, 3, 5].map(function (y) { var z = bad ? null : one(y * 12); return el('tr', { class: !bad && y * 12 === n * u ? 'is-on' : '' }, el('th', { scope: 'row', class: 'no-i18n', text: String(y) }), el('td', { text: z ? cash(z.gain) : '' }), el('td', { text: z ? cash(z.value) : '' })); }));
      }
      on(['amt', 'rate', 'time', 'u'], go); on(['u'], go, 'change'); go();
    },
    /* ---------------- fixed deposit (India) ---------------- */
    'fd-calculator': function () {
      var F = window.FINCALC, pay = 'cum';
      function go() {
        /* the same limits as in the full tool; one or two months are over before the first quarter ends, so the payment is never more than the whole interest */
        var a = read('amt'), r = read('rate', true), n = read('time'), u = +$('u').value, cum = pay === 'cum', body = $('years').tBodies[0];
        var bad = limits([['amt', a, 1, 1e10], ['rate', r, 0, 20], ['time', n, 1, 240 / u, true]], inr);
        function one(months) { return F.fd({ P: a, rate: r, months: months, payout: pay }); }
        var x = bad ? null : one(n * u); all('.en-facts dt').forEach(function (e, i) { if (i !== 1) set(e, t(i ? cum ? 'fd_yield' : 'fd_per_' + pay : cum ? 'fd_maturity' : 'fd_back')); }); set('value-h', t(cum ? 'fd_maturity' : 'fd_back'));
        set('value', x ? rs(x.maturity) : ''); set('gain', x ? rs(x.interest) : ''); set('third', !x ? '' : cum ? inr(x.yieldPct, 2) + '%' : rs(Math.min(pay === 'month' ? x.monthly : x.quarterly, x.interest)));
        body.replaceChildren.apply(body, [1, 2, 3, 5].map(function (y) { var z = bad ? null : one(y * 12); return el('tr', { class: !bad && y * 12 === n * u ? 'is-on' : '' }, el('th', { scope: 'row', class: 'no-i18n', text: String(y) }), el('td', { text: z ? (z.interest < 1e7 ? rs : short)(z.interest) : '' }), el('td', { text: z ? (z.maturity < 1e7 ? rs : short)(z.maturity) : '' })); }));
      }
      on(['amt', 'rate', 'time', 'u'], go); on(['u'], go, 'change'); seg('pay', function (v) { pay = v; go(); }); go();
    },
    /* ---------------- SIP (India) ---------------- */
    'sip-calculator': function () {
      var F = window.FINCALC;
      function go() {
        /* the same limits as in the full tool; no sum with a number that cannot be used */
        var a = read('amt'), r = read('ret', true), y = read('yrs');
        if (limits([['amt', a, 1, 1e8], ['ret', r, 0, 50], ['yrs', y, 1, 50, true]], inr)) { ['value', 'inv', 'gain'].forEach(function (i) { set(i, ''); }); $('bar').style.inlineSize = '100%'; all('#en-years td').forEach(function (d) { set(d, ''); }); return; }
        var one = function (n) { return F.sip({ amt: a, ret: r, yrs: n, step: 0, lump: 0, inf: 0 }); }, x = one(y);
        set('value', rs(x.value)); set('inv', rs(x.invested)); set('gain', rs(x.gain)); $('bar').style.inlineSize = (x.value > 0 ? x.invested / x.value * 100 : 100) + '%';
        var body = $('years').tBodies[0]; body.replaceChildren.apply(body, [5, 10, 15, 20, 25, 30].map(function (n) { var z = one(n); return el('tr', { class: n === y ? 'is-on' : '' }, el('th', { scope: 'row', class: 'no-i18n', text: String(n) }), el('td', { text: short(z.invested) }), el('td', { text: short(z.value) })); }));
      }
      on(['amt', 'ret', 'yrs'], go); go();
    },
    /* ---------------- both sides of a card on one page (India) ---------------- */
    'aadhaar-pan-front-back-one-page': function () {
      var L = window.PDFLAY, A4 = L.PAGE.a4, SIDES = ['front', 'back'], pic = {};
      /* the places on the sheet, in points: the same as in the full tool */
      function places() { return L.two(SIDES.map(function (k) { return pic[k] ? { w: pic[k].width, h: pic[k].height } : { w: 856, h: 540 }; }), A4, L.MARGIN.small, true, false); }
      function draw() {
        var p = places();
        SIDES.forEach(function (k, i) {
          var s = p.slots[i], e = $('slot-' + k), c = pic[k]; e.style.cssText = 'left:' + s.x / p.w * 100 + '%;top:' + s.y / p.h * 100 + '%;width:' + s.w / p.w * 100 + '%;height:' + s.h / p.h * 100 + '%';
          e.classList.toggle('full', !!c); if (c) e.replaceChildren(c); $(k + '-turn').disabled = !c;
        });
        $('print').disabled = $('save').disabled = !(pic.front || pic.back);
      }
      function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
      SIDES.forEach(function (k) {
        $(k).addEventListener('change', function () {
          var f = this.files[0], u = f && URL.createObjectURL(f), img = new Image(); this.value = ''; if (!f) return;
          img.onload = function () { var q = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight)), c = canvas(img.naturalWidth * q, img.naturalHeight * q), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); pic[k] = c; msg(''); draw(); };
          img.onerror = function () { URL.revokeObjectURL(u); msg(t('i_bad_img', { name: f.name })); }; img.src = u;
        });
        $(k + '-turn').onclick = function () { var a = pic[k], c = canvas(a.height, a.width), x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(Math.PI / 2); x.drawImage(a, -a.width / 2, -a.height / 2); pic[k] = c; draw(); };
      });
      /* the whole sheet as one picture, 200 dots per inch */
      function sheet() { var p = places(), q = 200 / 72, c = canvas(p.w * q, p.h * q), x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; SIDES.forEach(function (k, i) { var s = p.slots[i]; if (pic[k]) x.drawImage(pic[k], s.x * q, s.y * q, s.w * q, s.h * q); }); return c; }
      $('save').onclick = function () { sheet().toBlob(function (b) { EDU.download('card-a4.jpg', b); }, 'image/jpeg', 0.92); };
      /* on paper only the two sides, in millimetres, so that they come out in the real size of a card */
      $('print').onclick = function () {
        var p = places(), mm = function (v) { return (v / L.MM).toFixed(2) + 'mm'; }, old = document.getElementById('en-sheet'); if (old) old.remove();
        var st = el('style', { text: '@media print { @page { size: A4 portrait; margin: 0; } }' }), out = el('div', { id: 'en-sheet' }, st);
        SIDES.forEach(function (k, i) { var s = p.slots[i]; if (pic[k]) out.appendChild(el('img', { src: pic[k].toDataURL('image/jpeg', 0.92), alt: '', style: { left: mm(s.x), top: mm(s.y), width: mm(s.w), height: mm(s.h) } })); });
        document.body.appendChild(out); document.documentElement.classList.add('en-printing');
        window.addEventListener('afterprint', function done() { window.removeEventListener('afterprint', done); document.documentElement.classList.remove('en-printing'); out.remove(); });
        setTimeout(function () { window.print(); }, 150);
      };
      draw();
    }
  };
  if (RUN[id]) RUN[id]();
  box.setAttribute('data-ready', '');
})();
