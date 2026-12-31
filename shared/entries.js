/* The small tools on the pages for one question (quick/<id>/, tools/entries/): days from today, hours between two times, stopwatch, wheel, coin, random number, ratio, HEIC to JPG, tip, SIP, two sides of a card on one page.
   The HTML stands in the page (tools/entries/widgets.js), the sums come from the engine file of the full tool, loaded before this file. Words: EDU_HUB.s (EDU.t), other values: EDU_HUB.c. Nothing is sent anywhere and nothing is kept. */
(function () {
  'use strict';
  var box = document.querySelector('[data-entry]'); if (!box || !window.EDU || !EDU.init) return;
  var t = EDU.t, el = EDU.el, C = (window.EDU_HUB || {}).c || {}, id = box.getAttribute('data-entry');
  var $ = function (i) { return document.getElementById('en-' + i); }, all = function (s, r) { return Array.prototype.slice.call((r || box).querySelectorAll(s)); };
  var iso = function (x) { return '\u2066' + x + '\u2069'; }, num = function (v, d) { return EDU.fmt(v, { maximumFractionDigits: d || 0 }); };
  function set(e, s) { if (typeof e === 'string') e = $(e); if (e.textContent !== s) e.textContent = s; }
  function msg(s) { set('msg', s || ''); }
  /* what people type: other digits, thousands signs -> a number; '' -> null, nonsense -> NaN */
  var ZERO = [0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0x660, 0x6f0];
  function latin(s) { return String(s).replace(/[\u0660-\u0d6f]/g, function (c) { var k = c.charCodeAt(0); for (var i = 0; i < ZERO.length; i++) if (k >= ZERO[i] && k <= ZERO[i] + 9) return String(k - ZERO[i]); return c; }); }
  /* where people write 12,50: one comma with one or two digits after it is the point (a sign for thousands always has three), and in 1.234,50 the points are the signs for thousands */
  function point(s) { s = latin(s).trim(); return /^\D*\d{1,3}(\.\d{3})+,\d{1,2}\D*$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/^([^.,]*\d),(\d{1,2}\D*)$/, '$1.$2'); }
  function read(i, dec) { var s = (dec ? point($(i).value) : latin($(i).value)).replace(/[\s,₹%]/g, ''); return s === '' ? null : /^(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN; }
  function whole(i, lo, hi, d) { var v = read(i); return v === null || isNaN(v) ? d : Math.min(hi, Math.max(lo, Math.round(v))); }
  /* what cannot be used does not stay in the box: when the visitor leaves it, the number that was used stands there */
  function fix(i, lo, hi, d) { $(i).addEventListener('change', function () { var r = read(i), v = whole(i, lo, hi, d); if (r !== null && r !== v) $(i).value = String(v); }); }
  /* a box with something that cannot be used gets a red line */
  function wrong(i, no) { $(i).setAttribute('aria-invalid', String(!!no)); return !!no; }
  /* a button that waits a moment: not disabled, or somebody who uses the keyboard would lose the place */
  function rest(v) { $('start').setAttribute('aria-disabled', String(v)); }
  function on(ids, f, ev) { ids.forEach(function (i) { $(i).addEventListener(ev || 'input', f); }); }
  /* a row of buttons, one of them pressed */
  function seg(i, f) { $(i).addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; all('button', $(i)).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); f(b.getAttribute('data-v')); }); }
  var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var RUN = {
    /* ---------------- days from today ---------------- */
    'days-from-today': function () {
      var D = window.ADC_DATES, date = $('date'), abroad = !C.months, F = {};
      function part(o, w) { var f = F[JSON.stringify(w)] || (F[JSON.stringify(w)] = new Intl.DateTimeFormat(EDU.tag, w)); return f.format(new Date(o.y, o.m - 1, o.d, 12)); }
      function day(o) { return abroad ? part(o, { day: 'numeric', month: 'long', year: 'numeric' }) : o.d + ' ' + C.months[o.m - 1] + ' ' + o.y; }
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
    /* ---------------- SIP (India) ---------------- */
    'sip-calculator': function () {
      var F = window.FINCALC, inr = function (v, d) { return new Intl.NumberFormat('en-IN', { maximumFractionDigits: d }).format(v); }, rs = function (v) { return '₹' + inr(Math.round(v), 0); };
      function short(v) { return v >= 1e7 ? '₹' + t('w_cr', { n: inr(v / 1e7, 2) }) : v >= 1e5 ? '₹' + t('w_l', { n: inr(v / 1e5, 2) }) : rs(v); }
      function go() {
        var a = read('amt'), r = read('ret', true), y = read('yrs'), bad = '';
        /* the same limits as in the full tool; no sum with a number that cannot be used */
        [['amt', a, 1, 1e8], ['ret', r, 0, 50], ['yrs', y, 1, 50]].forEach(function (f) { if (wrong(f[0], !(f[1] !== null && f[1] >= f[2] && f[1] <= f[3]) || (f[0] === 'yrs' && f[1] % 1))) bad = bad || t('err_range', { a: inr(f[2], 0), b: inr(f[3], 0) }); });
        msg(bad); if (bad) { ['value', 'inv', 'gain'].forEach(function (i) { set(i, ''); }); $('bar').style.inlineSize = '100%'; all('#en-years td').forEach(function (d) { set(d, ''); }); return; }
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
