/* OMR Sheet Maker & Practice: make a printable A4 bubble sheet, practise on screen, check and score.
   Everything stays in this browser (EDU.store). Nothing is uploaded. */
(function () {
  'use strict';
  var SLUG = 'omr-sheet-maker';
  var st = EDU.store(SLUG);
  /* Outside India (AGENTS.md "Outside India"; world.js): sizes instead of the Indian entrance exams, one point and no penalty, Letter or A4, a store of its own */
  var W = window.OMR_WORLD || null;
  if (W) st = (function (S) { return { get: function (k, d) { return S.get('w_' + k, d); }, set: function (k, v) { return S.set('w_' + k, v); } }; })(st);
  EDU.init({ slug: SLUG, title: 'app_title', wide: true, paper: W ? 'own' : true });
  var t = EDU.t, $ = EDU.$, $$ = EDU.$$, esc = EDU.esc;
  function fmt(n, d) { return EDU.fmt(n, { maximumFractionDigits: d === undefined ? 2 : d }); }

  var MINQ = 5, MAXQ = 300, LET = 'ABCDE';
  /* Sheet geometry in millimetres (A4 = 210 x 297). */
  var G = { W: 210, H: 297, mx: 9, my: 9, myHalf: 6, d: 4.2, pitch: 5.3, qn: 7.6, rowH: 4.9, gap: 1.8, secH: 4.6, foot: 4.5, colGap: 2.2, mini: 8 };

  /* ------------------------------------------------------------ presets */
  var PRESETS = [
    { id: 'neet180', name: 'NEET 180', title: 't_neet', min: 180, pos: 4, neg: 1, digits: 10, secs: [['sub_phy', 45], ['sub_chem', 45], ['sub_bot', 45], ['sub_zoo', 45]] },
    { id: 'neet200', name: 'NEET 200', title: 't_neet', min: 200, pos: 4, neg: 1, digits: 10, secs: [['sub_phy', 50], ['sub_chem', 50], ['sub_bot', 50], ['sub_zoo', 50]] },
    { id: 'jee75', name: 'JEE Main 75', title: 't_jee', min: 180, pos: 4, neg: 1, digits: 12, secs: [['sub_phy', 25], ['sub_chem', 25], ['sub_math', 25]] },
    { id: 'jee90', name: 'JEE Main 90', title: 't_jee', min: 180, pos: 4, neg: 1, digits: 12, secs: [['sub_phy', 30], ['sub_chem', 30], ['sub_math', 30]] },
    { id: 'ssc100', name: 'SSC CGL 100', title: 't_ssc', min: 60, pos: 2, neg: 0.5, digits: 10, secs: [['sub_reason', 25], ['sub_ga', 25], ['sub_quant', 25], ['sub_eng', 25]] },
    { id: 'cuet50', name: 'CUET 50', title: 't_cuet', min: 60, pos: 5, neg: 1, digits: 10, n: 50 },
    { id: 'ct20', key: 'pre_class', n: 20, title: 't_class', min: 30, pos: 1, neg: 0, digits: 3 },
    { id: 'ct25', key: 'pre_class', n: 25, title: 't_class', min: 30, pos: 1, neg: 0, digits: 3 },
    { id: 'ct50', key: 'pre_class', n: 50, title: 't_class', min: 60, pos: 1, neg: 0, digits: 3 },
    { id: 'oly50', key: 'pre_oly', n: 50, title: 't_oly', min: 60, pos: 1, neg: 0, digits: 6 }
  ];

  if (W) PRESETS = W.presets;
  /* the paper (EDU.paper): the sheet is worked out for it; bubbles, columns and corner marks keep their size in mm */
  var pageRule = null;
  function setPaper() {
    var p = EDU.paper(), root = document.documentElement.style;
    if (!pageRule) { if (!p.letter) return; pageRule = document.head.appendChild(EDU.el('style')); }
    G.W = p.w; G.H = p.h;
    root.setProperty('--pw', p.w + 'mm'); root.setProperty('--ph', p.h + 'mm');
    pageRule.textContent = EDU.paper.page('0', 'portrait');
  }
  setPaper();
  EDU.paper.onChange(function () { setPaper(); renderMake(); renderPreview(); });

  function DEF() {
    if (W) return W.def();
    return { v: 1, n: 50, opts: 4, lab: 'abc', start: 1, secOn: false, secs: [], school: '', title: '', titleKey: 'def_title', instr: '',
      f: { name: true, roll: true, digits: 6, cls: true, subj: false, date: true, tid: false, sign: true, instr: true }, copies: 1, minutes: 60, preset: '' };
  }
  function DEFSCHEME() { if (W) return { same: true, pos: 1, neg: 0, per: [] }; return { same: true, pos: 4, neg: 1, per: [] }; }
  function clampInt(v, lo, hi, d) { v = parseInt(v, 10); if (!isFinite(v)) return d; return Math.max(lo, Math.min(hi, v)); }
  function num(v, lo, hi, d) { v = parseFloat(String(v).replace(',', '.')); if (!isFinite(v)) return d; return Math.max(lo, Math.min(hi, v)); }

  function sane(c) {
    var d = DEF();
    if (!c || typeof c !== 'object') return d;
    var o = {};
    Object.keys(d).forEach(function (k) { o[k] = c[k] !== undefined ? c[k] : d[k]; });
    o.f = Object.assign({}, d.f, c.f || {});
    o.n = clampInt(o.n, MINQ, MAXQ, 50);
    o.opts = o.opts === 5 ? 5 : 4;
    o.lab = o.lab === 'num' ? 'num' : 'abc';
    o.start = clampInt(o.start, 1, 700, 1);
    o.f.digits = clampInt(o.f.digits, 2, 12, 6);
    o.copies = o.copies === 2 ? 2 : 1;
    o.minutes = clampInt(o.minutes, 0, 600, 60);
    o.secs = Array.isArray(o.secs) ? o.secs.filter(function (s) { return s && typeof s === 'object'; }).slice(0, 12).map(function (s) {
      return { name: String(s.name || '').slice(0, 60), key: typeof s.key === 'string' ? s.key : '', count: clampInt(s.count, 1, MAXQ, 10) };
    }) : [];
    ['school', 'title', 'instr'].forEach(function (k) { o[k] = String(o[k] || '').slice(0, 160); });
    if (typeof o.titleKey !== 'string') o.titleKey = '';
    if (!o.secs.length) o.secOn = false;
    o.secOn = !!o.secOn;
    if (o.secOn) fixSecTotal(o);
    return o;
  }
  /* With sections on, the number of questions is the sum of the sections (never above 300). */
  function fixSecTotal(c) {
    var left = MAXQ;
    c.secs.forEach(function (s) { s.count = Math.max(1, Math.min(s.count, left)); left -= s.count; });
    c.secs = c.secs.filter(function (s) { return s.count > 0; });
    c.n = c.secs.reduce(function (a, s) { return a + s.count; }, 0);
    if (c.n < 1) { c.secOn = false; c.n = 50; }
  }

  var cfg = sane(st.get('cfg', null));
  var scheme = Object.assign(DEFSCHEME(), st.get('scheme', {}) || {});
  if (!Array.isArray(scheme.per)) scheme.per = [];
  var ck = Object.assign({ src: 'attempt', key: '', typed: '', who: '' }, st.get('check', {}) || {});
  var hist = st.get('hist', []);
  if (!Array.isArray(hist)) hist = [];
  var lastResult = null, resultStale = false;

  function saveCfg() { st.set('cfg', cfg); }
  function saveScheme() { st.set('scheme', scheme); }
  function saveCk() { st.set('check', ck); }
  function saveHist() { st.set('hist', hist); }

  /* ------------------------------------------------------------ names and labels */
  function secName(s, i) {
    if (s.name && s.name.trim()) return s.name.trim();
    if (s.key && s.key !== 'sec_n') return t(s.key);
    return t('sec_n', { n: i + 1 });
  }
  function sheetTitle(c) { return (c.title && c.title.trim()) || (c.titleKey ? t(c.titleKey) : ''); }
  function optLabel(lab, o) { return lab === 'num' ? String(o + 1) : LET[o]; }
  function qnum(sh, i) { return sh.start + i; }

  /* A snapshot of what a sheet looks like (for attempts and for scoring). */
  function snap(c) {
    return { n: c.n, opts: c.opts, lab: c.lab, start: c.start, title: c.title, titleKey: c.titleKey,
      secs: c.secOn ? c.secs.map(function (s) { return { name: s.name, key: s.key, count: s.count }; }) : [] };
  }
  function sigOf(sh) { return [sh.n, sh.opts, sh.start, sh.secs.map(function (s) { return s.count; }).join('.')].join('|'); }
  function segments(sh) {
    if (sh.secs && sh.secs.length) {
      var from = 0;
      return sh.secs.map(function (s, i) { var g = { i: i, name: secName(s, i), from: from, count: s.count }; from += s.count; return g; });
    }
    return [{ i: -1, name: '', from: 0, count: sh.n }];
  }
  function secOfQ(segs, q) { for (var i = 0; i < segs.length; i++) if (q >= segs[i].from && q < segs[i].from + segs[i].count) return i; return 0; }
  function rangeText(sh, g) { return t('range', { a: qnum(sh, g.from), b: qnum(sh, g.from + g.count - 1) }); }

  /* ------------------------------------------------------------ paper layout (mm) */
  function geo(c) {
    var colW = G.qn + c.opts * G.pitch + 0.6, CW = G.W - 2 * G.mx;
    var nCols = Math.max(1, Math.floor((CW + G.colGap) / (colW + G.colGap)));
    return { colW: colW, CW: CW, nCols: nCols, gap: nCols > 1 ? (CW - nCols * colW) / (nCols - 1) : 0 };
  }
  function hdrDims(c) {
    var f = c.f, CW = G.W - 2 * G.mx;
    var top = (c.school.trim() ? 7 : 0) + 6.5;
    var roll = f.roll ? { w: f.digits * 4.8 + 4, h: 3.8 + 5.2 + 10 * 4.3 + 2 } : null;
    var small = ['cls', 'subj', 'date', 'tid', 'score'].filter(function (k) { return f[k]; });
    var rows = (f.name ? 1 : 0) + Math.ceil(small.length / 2) + (f.sign ? 1 : 0);
    var leftH = rows ? rows * 9.5 + (rows - 1) * 1.5 : 0;
    var infoH = Math.max(leftH, roll ? roll.h : 0);
    var instrH = f.instr ? 8.6 : 0;
    return { top: top, roll: roll, small: small, rows: rows, infoH: infoH, instrH: instrH, leftW: roll ? CW - roll.w - 3 : CW,
      total: top + (infoH ? infoH + 2 : 0) + (instrH ? instrH + 1.5 : 0) + 2.5 };
  }
  function layout(c, half) {
    var sh = snap(c), g = geo(c), hd = hdrDims(c), fh = half ? G.H / 2 : G.H, my = half ? G.myHalf : G.my;
    var items = [];
    segments(sh).forEach(function (sg) {
      if (sg.i >= 0) items.push({ t: 's', sg: sg, h: G.secH });
      for (var q = 0; q < sg.count; q += 5) { var k = Math.min(5, sg.count - q); items.push({ t: 'b', from: sg.from + q, k: k, h: k * G.rowH + G.gap }); }
    });
    var pages = [], cols = [], col = [], used = 0, first = true;
    function avail() { return fh - 2 * my - G.foot - (first ? hd.total : G.mini); }
    var A = avail();
    for (var i = 0; i < items.length; i++) {
      var it = items[i], need = it.h + (it.t === 's' && items[i + 1] ? items[i + 1].h : 0);
      if (col.length && used + need > A + 0.01) {
        cols.push(col); col = []; used = 0;
        if (cols.length >= g.nCols) { pages.push({ cols: cols, first: first, A: A }); cols = []; first = false; A = avail(); }
      }
      col.push(it); used += it.h;
    }
    if (col.length) cols.push(col);
    if (cols.length) pages.push({ cols: cols, first: first, A: A });
    /* A short last page would leave most columns empty: spread its items evenly over all the columns. */
    var last = pages[pages.length - 1];
    if (last && last.cols.length) {
      var all = [].concat.apply([], last.cols);
      var flow = function (cap) {
        var out = [], c = [], u = 0;
        all.forEach(function (it, j) {
          var nd = it.h + (it.t === 's' && all[j + 1] ? all[j + 1].h : 0);
          if (c.length && u + nd > cap + 0.01) { out.push(c); c = []; u = 0; }
          c.push(it); u += it.h;
        });
        if (c.length) out.push(c);
        return out;
      };
      var lo = 0, hi = last.A;
      for (var k = 0; k < 30; k++) { var mid = (lo + hi) / 2; if (flow(mid).length <= g.nCols) hi = mid; else lo = mid; }
      var bal = flow(hi);
      if (bal.length <= g.nCols) last.cols = bal;
      /* A sheet that fits on one page with room to spare gets bigger circles (up to 1.6x), using fewer columns. */
      if (pages.length === 1) {
        var colH = function (cs) { return Math.max.apply(null, cs.map(function (cc) { return cc.reduce(function (a, it) { return a + it.h; }, 0); })); };
        var best = { z: 1, cols: last.cols, gap: g.gap };
        for (var kc = 1; kc <= g.nCols; kc++) {
          var l2 = 0, h2 = last.A;
          for (var it2 = 0; it2 < 30; it2++) { var m2 = (l2 + h2) / 2; if (flow(m2).length <= kc) h2 = m2; else l2 = m2; }
          var cs = flow(h2); if (cs.length > kc) continue;
          var gp = cs.length > 1 ? Math.max(g.gap, 4) : 0, w = cs.length * g.colW + (cs.length - 1) * gp;
          var z = Math.min(1.6, (last.A - 1) / colH(cs), g.CW / w);
          if (z > best.z + 0.04) best = { z: z, cols: cs, gap: gp };
        }
        if (best.z > 1.05) { last.cols = best.cols; last.zoom = Math.floor(best.z * 100) / 100; last.gap = best.gap; }
      }
    }
    return { sh: sh, pages: pages, g: g, hd: hd, fh: fh, my: my, half: half };
  }
  function fitsHalf(c) { return layout(c, true).pages.length === 1; }

  /* ------------------------------------------------------------ paper HTML */
  function bubbles(sh, q, key) {
    var on = key && key[q], h = '';
    for (var o = 0; o < sh.opts; o++) {
      var f = Array.isArray(on) && on.indexOf(o) >= 0;
      h += '<i class="ob' + (f ? ' on' : '') + '">' + optLabel(sh.lab, o) + '</i>';
    }
    return h;
  }
  function headerHtml(c, L, key) {
    var hd = L.hd, f = c.f, h = '<div class="h-top">';
    if (c.school.trim()) h += '<div class="h-school" dir="auto">' + esc(c.school.trim()) + '</div>';
    var ti = sheetTitle(c);
    h += '<div class="h-title"><span dir="auto">' + esc(ti ? ti + ' · ' + t('omr_sheet') : t('omr_sheet')) + '</span>' +
      (key ? '<b class="h-key">' + esc(t('answer_key')) + '</b>' : '') + '</div></div>';
    if (hd.infoH) {
      h += '<div class="h-info" style="height:' + hd.infoH + 'mm">';
      if (hd.rows) {
        h += '<div class="h-fields" style="width:' + hd.leftW + 'mm;grid-template-rows:repeat(' + hd.rows + ',9.5mm)">';
        if (f.name) h += '<div class="fb wide"><span>' + esc(t('lbl_name')) + '</span></div>';
        var lk = { cls: 'lbl_cls', subj: 'lbl_subj', date: 'lbl_date', tid: 'lbl_tid', score: 'w_score' };
        hd.small.forEach(function (k, i) {
          var lone = i === hd.small.length - 1 && hd.small.length % 2 === 1;
          h += '<div class="fb' + (lone ? ' wide' : '') + '"><span>' + esc(t(lk[k])) + '</span></div>';
        });
        if (f.sign) h += '<div class="fb"><span>' + esc(t('lbl_sign_c')) + '</span></div><div class="fb"><span>' + esc(t('lbl_sign_i')) + '</span></div>';
        h += '</div>';
      }
      if (hd.roll) {
        h += '<div class="h-roll" style="width:' + hd.roll.w + 'mm"><div class="rl">' + esc(t('lbl_roll')) + '</div><div class="rcols">';
        for (var d = 0; d < f.digits; d++) {
          h += '<div class="rc"><i class="rbox"></i>';
          for (var k = 0; k < 10; k++) h += '<i class="rb">' + k + '</i>';
          h += '</div>';
        }
        h += '</div></div>';
      }
      h += '</div>';
    }
    if (hd.instrH) {
      h += '<div class="h-instr"><div class="it" dir="auto"><b>' + esc(t('lbl_instr')) + ':</b> ' + esc((c.instr && c.instr.trim()) || t('instr_default')) + '</div>' +
        '<div class="iw"><span>' + esc(t('ok_way')) + '</span><i class="sb on"></i><span>' + esc(t('bad_way')) + '</span><i class="sb">✓</i><i class="sb">✗</i><i class="sb half"></i><i class="sb dot">•</i></div></div>';
    }
    return h + '<div class="h-rule"></div>';
  }
  function frameHtml(c, L, p, pi, np, key) {
    var g = L.g, sh = L.sh, h = '<div class="omr-frame" style="height:' + L.fh + 'mm;padding:' + L.my + 'mm ' + G.mx + 'mm">';
    h += '<i class="cm tl"></i><i class="cm tr"></i><i class="cm bl"></i><i class="cm br"></i>';
    if (p.first) h += headerHtml(c, L, key);
    else {
      var ti = sheetTitle(c);
      h += '<div class="h-mini"><span dir="auto">' + esc(ti || t('omr_sheet')) + (key ? ' · ' + esc(t('answer_key')) : '') + '</span><span class="fl">' + esc(t('lbl_roll')) + ':</span><i class="wl"></i></div>';
    }
    h += '<div class="q-area' + (p.zoom ? ' zoomed' : '') + '" style="height:' + p.A + 'mm">' +
      '<div class="q-in" style="column-gap:' + (p.zoom ? p.gap : g.gap) + 'mm' + (p.zoom ? ';zoom:' + p.zoom : '') + '">';
    p.cols.forEach(function (col) {
      h += '<div class="q-col" style="width:' + g.colW + 'mm">';
      col.forEach(function (it) {
        if (it.t === 's') { h += '<div class="q-sec"><b dir="auto">' + esc(it.sg.name) + '</b><span>' + esc(rangeText(sh, it.sg)) + '</span></div>'; return; }
        h += '<div class="q-blk">';
        for (var q = it.from; q < it.from + it.k; q++) {
          var bonus = key && key[q] === 'B';
          h += '<div class="q-row"><span class="qn' + (bonus ? ' bn' : '') + '">' + qnum(sh, q) + '</span>' + bubbles(sh, q, key) + '</div>';
        }
        h += '</div>';
      });
      h += '</div>';
    });
    h += '</div></div><div class="h-foot"><span>' + esc(np > 1 ? t('page_of', { a: pi + 1, b: np }) : '') + '</span><span class="no-i18n">' + (W ? EDU.WORLD.name : 'apnipathshala.ai') + '</span></div></div>';
    return h;
  }
  function pagesHtml(c, key) {
    var half = c.copies === 2 && fitsHalf(c), L = layout(c, half), out = '';
    if (half) {
      var fr = frameHtml(c, L, L.pages[0], 0, 1, key);
      out = '<div class="omr-page half">' + fr + '<div class="cut" aria-hidden="true">✂</div>' + fr + '</div>';
    } else {
      L.pages.forEach(function (p, i) { out += '<div class="omr-page">' + frameHtml(c, L, p, i, L.pages.length, key) + '</div>'; });
    }
    return { html: out, pages: half ? 1 : L.pages.length, half: half };
  }

  /* ------------------------------------------------------------ tabs */
  var TABS = ['make', 'practice', 'check'];
  var tab = TABS.indexOf(st.get('tab', 'make')) >= 0 ? st.get('tab', 'make') : 'make';
  function showTab(id, focus) {
    tab = id; st.set('tab', id);
    TABS.forEach(function (x) {
      var b = $('#tab-' + x), p = $('#pane-' + x), on = x === id;
      b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; p.hidden = !on;
    });
    if (focus) $('#tab-' + id).focus();
    if (id === 'make') fitPreview();
    if (id === 'practice') { syncAttempt(); renderPractice(); setHdr(); }
    if (id === 'check') renderCheck();
  }
  $$('#tabs [role="tab"]').forEach(function (b) {
    b.addEventListener('click', function () { showTab(b.dataset.tab); });
    b.addEventListener('keydown', function (e) {
      var i = TABS.indexOf(b.dataset.tab);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        var rtl = document.documentElement.dir === 'rtl', fwd = (e.key === 'ArrowRight') !== rtl;
        showTab(TABS[(i + (fwd ? 1 : TABS.length - 1)) % TABS.length], true); e.preventDefault();
      }
    });
  });

  /* ------------------------------------------------------------ MAKE tab */
  function renderPresets() {
    var box = $('#presets'); box.innerHTML = '';
    PRESETS.forEach(function (p) {
      var b = EDU.el('button', { type: 'button', class: 'chip' + (p.key ? '' : ' no-i18n'), 'data-preset': p.id, 'aria-pressed': cfg.preset === p.id ? 'true' : 'false',
        text: p.key ? t(p.key, { n: p.n }) : p.name });
      b.addEventListener('click', function () { applyPreset(p); });
      box.appendChild(b);
    });
  }
  function applyPreset(p) {
    var c = DEF();
    c.school = cfg.school; c.instr = cfg.instr; c.f = Object.assign({}, cfg.f); c.lab = cfg.lab; c.copies = cfg.copies;
    c.f.digits = p.digits || c.f.digits;
    c.preset = p.id; c.titleKey = p.title; c.title = ''; c.minutes = p.min;
    if (p.secs) { c.secOn = true; c.secs = p.secs.map(function (s) { return { name: '', key: s[0], count: s[1] }; }); fixSecTotal(c); }
    else c.n = p.n;
    cfg = c; saveCfg();
    scheme = { same: true, pos: p.pos, neg: p.neg, per: [] }; saveScheme();
    renderMake(); renderPreview();
    EDU.toast(t('preset_done', { name: p.key ? t(p.key, { n: p.n }) : p.name, n: cfg.n }));
  }

  function setSeg(sel, v) { $$(sel + ' button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); }); }
  function renderMake() {
    renderPresets();
    $('#fCount').value = cfg.n; $('#fCount').disabled = cfg.secOn;
    $('#fStart').value = cfg.start;
    setSeg('#segOpts', cfg.opts); setSeg('#segLab', cfg.lab); setSeg('#segCopies', cfg.copies);
    $('#labAbc').textContent = LET.slice(0, cfg.opts).split('').join(' ');
    $('#labNum').textContent = cfg.opts === 5 ? '1 2 3 4 5' : '1 2 3 4';
    $('#fSecOn').checked = cfg.secOn; $('#secBox').hidden = !cfg.secOn;
    $('#fSchool').value = cfg.school; $('#fTitle').value = cfg.title || (cfg.titleKey ? t(cfg.titleKey) : '');
    $('#fInstr').value = cfg.instr;
    Object.keys(cfg.f).forEach(function (k) { var e = $('#f_' + k); if (e) { if (e.type === 'checkbox') e.checked = !!cfg.f[k]; else e.value = cfg.f[k]; } });
    $('#f_digits').disabled = !cfg.f.roll;
    renderSecList();
    copiesNote();
    if (W) setSeg('#segPaper', EDU.paper().id);
  }
  function renderSecList() {
    var box = $('#secList'); box.innerHTML = '';
    if (!cfg.secOn) return;
    var sh = snap(cfg), segs = segments(sh);
    cfg.secs.forEach(function (s, i) {
      var row = EDU.el('div', { class: 'sec-row', 'data-i': i });
      var nm = EDU.el('input', { type: 'text', class: 'sec-name', maxlength: 60, 'aria-label': t('sec_name_aria', { n: i + 1 }), placeholder: t('sec_n', { n: i + 1 }) });
      nm.value = s.name || (s.key && s.key !== 'sec_n' ? t(s.key) : '');
      var cn = EDU.el('input', { type: 'number', class: 'sec-cnt', min: 1, max: MAXQ, inputmode: 'numeric', 'aria-label': t('sec_cnt_aria', { n: i + 1 }) });
      cn.value = s.count;
      var rg = EDU.el('span', { class: 'sec-rng small muted', text: rangeText(sh, segs[i]) });
      var del = EDU.el('button', { type: 'button', class: 'ib danger', 'aria-label': t('sec_del_aria', { n: i + 1 }), text: '✕' });
      nm.addEventListener('input', function () { s.name = nm.value; s.key = ''; changed(); });
      cn.addEventListener('input', function () { var v = parseInt(cn.value, 10); if (isFinite(v) && v >= 1) { s.count = Math.min(v, MAXQ); changed(true); } });
      cn.addEventListener('change', function () { s.count = clampInt(cn.value, 1, MAXQ, s.count); fixSecTotal(cfg); renderSecList(); changed(); });
      del.addEventListener('click', function () {
        cfg.secs.splice(i, 1);
        if (!cfg.secs.length) { cfg.secOn = false; }
        else fixSecTotal(cfg);
        renderMake(); changed();
      });
      row.appendChild(nm); row.appendChild(cn); row.appendChild(rg); row.appendChild(del);
      box.appendChild(row);
    });
    secSum();
  }
  function secSum() {
    var sum = cfg.secs.reduce(function (a, s) { return a + s.count; }, 0);
    var e = $('#secSum');
    e.textContent = sum > MAXQ ? t('sec_over', { n: sum, max: MAXQ }) : t('sec_sum', { n: sum });
    e.className = 'small ' + (sum > MAXQ ? 'bad' : 'muted');
  }
  /* soft = a section count is being typed: don't re-clamp until the field loses focus */
  function changed(soft) {
    cfg.preset = '';
    if (cfg.secOn) {
      var sum = cfg.secs.reduce(function (a, s) { return a + s.count; }, 0);
      secSum();
      if (soft && sum > MAXQ) return;
      if (sum <= MAXQ) cfg.n = sum; else fixSecTotal(cfg);
      $('#fCount').value = cfg.n;
      var sh = snap(cfg), segs = segments(sh);
      $$('#secList .sec-rng').forEach(function (e, i) { if (segs[i]) e.textContent = rangeText(sh, segs[i]); });
    }
    $$('#presets .chip').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    saveCfg(); copiesNote(); schedulePreview();
  }
  function copiesNote() {
    var fits = fitsHalf(cfg), e = $('#copiesNote');
    $('#segCopies button[data-v="2"]').disabled = !fits && cfg.copies !== 2;
    e.textContent = fits ? t('copies_ok') : t('copies_no_fit');
    e.className = 'small ' + (fits || cfg.copies === 1 ? 'muted' : 'bad');
  }

  $('#fCount').addEventListener('input', function () { var v = parseInt(this.value, 10); if (v >= MINQ && v <= MAXQ) { cfg.n = v; changed(); } });
  $('#fCount').addEventListener('change', function () { cfg.n = clampInt(this.value, MINQ, MAXQ, cfg.n); this.value = cfg.n; changed(); });
  $('#fStart').addEventListener('input', function () { var v = parseInt(this.value, 10); if (v >= 1 && v <= 700) { cfg.start = v; changed(); } });
  $('#fStart').addEventListener('change', function () { cfg.start = clampInt(this.value, 1, 700, cfg.start); this.value = cfg.start; changed(); if (cfg.secOn) renderSecList(); });
  $$('#segOpts button').forEach(function (b) { b.addEventListener('click', function () { cfg.opts = +b.dataset.v; renderMake(); changed(); }); });
  $$('#segLab button').forEach(function (b) { b.addEventListener('click', function () { cfg.lab = b.dataset.v; setSeg('#segLab', cfg.lab); changed(); }); });
  $$('#segCopies button').forEach(function (b) { b.addEventListener('click', function () { cfg.copies = +b.dataset.v; setSeg('#segCopies', cfg.copies); changed(); }); });
  $('#fSecOn').addEventListener('change', function () {
    cfg.secOn = this.checked;
    if (cfg.secOn && !cfg.secs.length) {
      var a = Math.ceil(cfg.n / 2);
      cfg.secs = [{ name: '', key: 'sec_n', count: a }, { name: '', key: 'sec_n', count: cfg.n - a }].filter(function (s) { return s.count > 0; });
    }
    if (cfg.secOn) fixSecTotal(cfg);
    renderMake(); changed();
  });
  $('#secAdd').addEventListener('click', function () {
    var sum = cfg.secs.reduce(function (a, s) { return a + s.count; }, 0);
    if (sum >= MAXQ || cfg.secs.length >= 12) { EDU.toast(t('sec_full')); return; }
    cfg.secs.push({ name: '', key: 'sec_n', count: Math.min(10, MAXQ - sum) });
    fixSecTotal(cfg); renderMake(); changed();
    var ins = $$('#secList .sec-name'); if (ins.length) ins[ins.length - 1].focus();
  });
  $('#fSchool').addEventListener('input', function () { cfg.school = this.value.slice(0, 160); changed(); });
  $('#fTitle').addEventListener('input', function () { cfg.title = this.value.slice(0, 160); cfg.titleKey = ''; changed(); });
  $('#fInstr').addEventListener('input', function () { cfg.instr = this.value.slice(0, 160); changed(); });
  if (W) $('#f_sign').parentNode.parentNode.insertBefore(EDU.el('label', { class: 'check' }, EDU.el('input', { type: 'checkbox', id: 'f_score' }), ' ', EDU.el('span', { i18n: 'w_score' })), $('#f_sign').parentNode);
  ['name', 'roll', 'cls', 'subj', 'date', 'tid', 'sign', 'instr'].concat(W ? ['score'] : []).forEach(function (k) {
    $('#f_' + k).addEventListener('change', function () { cfg.f[k] = this.checked; $('#f_digits').disabled = !cfg.f.roll; changed(); });
  });
  $('#f_digits').addEventListener('change', function () { cfg.f.digits = clampInt(this.value, 2, 12, cfg.f.digits); this.value = cfg.f.digits; changed(); });
  $('#f_digits').addEventListener('input', function () { var v = parseInt(this.value, 10); if (v >= 2 && v <= 12) { cfg.f.digits = v; changed(); } });

  if (W) (function () {
    var seg = EDU.el('div', { class: 'seg', role: 'group', 'aria-labelledby': 'lblPaper', id: 'segPaper' }, [['letter', 'US Letter'], ['a4', 'A4']].map(function (p) {
      return EDU.el('button', { type: 'button', class: 'no-i18n', 'data-v': p[0], text: p[1], onclick: function () { EDU.paper.set(p[0]); } });
    }));
    var box = $('#segCopies').parentNode; box.parentNode.insertBefore(EDU.el('div', { class: 'field' }, EDU.el('span', { id: 'lblPaper', i18n: 'w_paper' }), seg), box);
  })();

  var pvTimer = null;
  function schedulePreview() { clearTimeout(pvTimer); pvTimer = setTimeout(renderPreview, 140); }
  function renderPreview() {
    clearTimeout(pvTimer);
    var r = pagesHtml(cfg, null), pv = $('#preview');
    pv.innerHTML = '<div class="pv-in">' + r.html + '</div>';
    var nb = pv.querySelectorAll('.ob').length;
    pv.dataset.pages = r.pages; pv.dataset.bubbles = nb; pv.dataset.questions = cfg.n;
    $('#pvInfo').textContent = t('pv_info', { q: cfg.n, p: r.pages, b: nb });
    $('#printRoot').innerHTML = r.html; $('#printRoot').dataset.mode = 'sheet';
    fitPreview();
  }
  function fitPreview() {
    var pv = $('#preview'), inn = pv && pv.firstChild;
    if (!inn || !pv.clientWidth) return;
    var s = Math.min(1, (pv.clientWidth - 18) / (G.W * 96 / 25.4));
    inn.style.zoom = s.toFixed(4);
  }
  var rsz = null;
  window.addEventListener('resize', function () { clearTimeout(rsz); rsz = setTimeout(function () { fitPreview(); setHdr(); if (tab === 'check') drawChart(); }, 120); });

  function doPrint(key) {
    var pr = $('#printRoot');
    if (key) { pr.innerHTML = pagesHtml(cfg, key).html; pr.dataset.mode = 'key'; }
    else { pr.innerHTML = pagesHtml(cfg, null).html; pr.dataset.mode = 'sheet'; }
    window.print();
    if (key) {
      var back = function () { if (pr.dataset.mode === 'key') { pr.innerHTML = pagesHtml(cfg, null).html; pr.dataset.mode = 'sheet'; } window.removeEventListener('afterprint', back); };
      window.addEventListener('afterprint', back);
    }
  }
  $('#btnPrint').addEventListener('click', function () { doPrint(null); });
  $('#btnReset').addEventListener('click', function () {
    if (!confirm(t('confirm_reset'))) return;
    cfg = DEF(); saveCfg(); scheme = DEFSCHEME(); saveScheme();
    renderMake(); renderPreview();
  });

  /* ------------------------------------------------------------ PRACTISE tab */
  var att = st.get('attempt', null);
  function newAttempt() {
    att = { id: 'a' + Date.now().toString(36), sheet: snap(cfg), sig: sigOf(snap(cfg)), ans: {}, rev: {}, started: false, running: false,
      elapsed: 0, since: 0, minutes: cfg.minutes, pen: att ? !!att.pen : false, finished: false, timeUp: false, created: Date.now() };
    saveAtt();
  }
  function saveAtt() { if (!att) return; att.saved = Date.now(); st.set('attempt', att); }
  function used() { return att ? att.elapsed + (att.running ? Date.now() - att.since : 0) : 0; }
  function nAns() { return att ? Object.keys(att.ans).length : 0; }
  (function loadAttempt() {
    if (!att || typeof att !== 'object' || !att.sheet || !att.ans) { att = null; newAttempt(); return; }
    att.sheet.secs = Array.isArray(att.sheet.secs) ? att.sheet.secs : [];
    att.rev = att.rev || {};
    if (att.running) { att.elapsed += Math.max(0, (att.saved || att.since) - att.since); att.running = false; att.wasPaused = true; saveAtt(); }
  })();
  /* Follow the Make tab: an untouched attempt simply takes the new sheet; one with answers asks first. */
  function syncAttempt() {
    var s = snap(cfg);
    if (sigOf(s) === att.sig) { att.sheet = s; if (!att.started) att.minutes = cfg.minutes; saveAtt(); return; }
    if (!att.started && !nAns()) newAttempt();
  }
  function stateOf() { return att.finished ? 'done' : att.running ? 'run' : att.started ? 'paused' : 'new'; }

  function fmtTime(ms) {
    var s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
    var p = function (v) { return (v < 10 ? '0' : '') + v; };
    return (h ? h + ':' + p(m) : p(m)) + ':' + p(x);
  }
  function showTimer() {
    if (!att) return;
    var lim = att.minutes > 0 ? att.minutes * 60000 : 0, u = used(), e = $('#timer');
    if (lim) { var rem = lim - u; e.textContent = fmtTime(rem); $('#timerLbl').textContent = t('time_left'); e.classList.toggle('low', rem < 5 * 60000 && !att.finished); }
    else { e.textContent = fmtTime(u); $('#timerLbl').textContent = t('time_used'); e.classList.remove('low'); }
  }
  var tickN = 0;
  setInterval(function () {
    if (!att || !att.running) return;
    if (att.minutes > 0 && used() >= att.minutes * 60000) {
      att.elapsed = att.minutes * 60000; att.running = false; att.finished = true; att.timeUp = true; saveAtt();
      if (tab === 'practice') renderPractice();
      EDU.toast(t('time_up'));
      return;
    }
    if (tab === 'practice') showTimer();
    if (++tickN % 10 === 0) saveAtt();
  }, 500);

  function startRun() {
    if (att.finished) return;
    if (!att.started) { att.started = true; att.startedAt = Date.now(); }
    att.running = true; att.since = Date.now(); att.wasPaused = false; saveAtt();
  }
  function pauseRun() { if (!att.running) return; att.elapsed = used(); att.running = false; saveAtt(); }

  function renderPractice() {
    if (!att) return;
    var sh = att.sheet, segs = segments(sh), box = $('#prSheet'), h = '';
    segs.forEach(function (g) {
      h += '<div class="pr-sec">';
      if (g.i >= 0) h += '<h3 class="pr-sec-h" dir="auto">' + esc(g.name) + ' <span class="muted small">' + esc(rangeText(sh, g)) + '</span></h3>';
      h += '<div class="pr-grid">';
      for (var q0 = g.from; q0 < g.from + g.count; q0 += 5) {
        h += '<div class="pr-blk">';
        for (var q = q0; q < Math.min(q0 + 5, g.from + g.count); q++) {
          var n = qnum(sh, q), a = att.ans[q];
          h += '<div class="pr-row" id="pr-r-' + q + '" data-q="' + q + '"><span class="pr-qn">' + n + '</span>' +
            '<div class="pr-opts" role="radiogroup" aria-label="' + esc(t('q_n', { n: n })) + '">';
          for (var o = 0; o < sh.opts; o++) {
            var on = a === o, ti = (a === undefined ? o === 0 : on) ? 0 : -1;
            h += '<button type="button" class="pr-b" role="radio" data-o="' + o + '" aria-checked="' + on + '" tabindex="' + ti + '">' + optLabel(sh.lab, o) + '</button>';
          }
          h += '</div><button type="button" class="pr-flag" aria-pressed="' + !!att.rev[q] + '" aria-label="' + esc(t('rev_aria', { n: n })) + '" title="' + esc(t('mark_review')) + '">⚑</button></div>';
        }
        h += '</div>';
      }
      h += '</div></div>';
    });
    box.innerHTML = h;
    box.classList.toggle('locked', stateOf() === 'done' || stateOf() === 'paused');
    renderJump(); renderPrBar();
  }
  function renderPrBar() {
    var s = stateOf(), run = $('#btnRun');
    run.hidden = s === 'done';
    run.textContent = s === 'new' ? t('start_test') : s === 'run' ? t('pause') : t('resume');
    run.className = 'btn ' + (s === 'run' ? '' : 'btn-primary');
    $('#btnSubmit').hidden = s === 'done' || s === 'new';
    $('#fMinutes').value = att.minutes; $('#fMinutes').disabled = att.started;
    $('#fPen').checked = !!att.pen; $('#fPen').disabled = att.started;
    var n = $('#prNotice'), msg = '';
    if (sigOf(snap(cfg)) !== att.sig) msg = '<div class="callout warning row spread"><span>' + esc(t('sheet_changed', { tab: t('tab_make') })) + '</span><button type="button" class="btn btn-sm" id="btnUseNew">' + esc(t('use_new_sheet')) + '</button></div>';
    else if (s === 'done') msg = '<div class="callout ' + (att.timeUp ? 'danger' : 'success') + ' row spread"><span>' + esc(att.timeUp ? t('time_up') : t('submitted')) + '</span><button type="button" class="btn btn-sm btn-primary" id="btnGoCheck">' + esc(t('go_check')) + '</button></div>';
    else if (s === 'paused') msg = '<div class="callout">' + esc(t(att.wasPaused ? 'paused_reload' : 'paused_msg', { btn: t('resume') })) + '</div>';
    else if (s === 'new') msg = '<div class="callout">' + esc(t('start_hint', { btn: t('start_test') })) + '</div>';
    n.innerHTML = msg;
    var un = $('#btnUseNew'); if (un) un.addEventListener('click', function () { if (nAns() && !confirm(t('confirm_new'))) return; newAttempt(); renderPractice(); });
    var gc = $('#btnGoCheck'); if (gc) gc.addEventListener('click', function () { ck.src = 'attempt'; saveCk(); showTab('check'); });
    showTimer(); renderCounts();
  }
  function renderCounts() {
    var a = nAns(), r = Object.keys(att.rev).length, n = att.sheet.n;
    $('#prCounts').innerHTML = '<span class="pc a"><b>' + fmt(a) + '</b> ' + esc(t('c_answered')) + '</span><span class="pc b"><b>' + fmt(n - a) + '</b> ' + esc(t('c_blank')) + '</span><span class="pc r"><b>' + fmt(r) + '</b> ' + esc(t('c_review')) + '</span>';
    $('#prCounts').dataset.answered = a; $('#prCounts').dataset.review = r;
  }
  function renderJump() {
    var sh = att.sheet, h = '';
    for (var q = 0; q < sh.n; q++) h += '<button type="button" class="jp' + jpCls(q) + '" data-q="' + q + '" aria-label="' + esc(t('jump_aria', { n: qnum(sh, q) })) + '">' + qnum(sh, q) + '</button>';
    $('#jump').innerHTML = h;
  }
  function jpCls(q) { return (att.ans[q] !== undefined ? ' a' : '') + (att.rev[q] ? ' r' : ''); }
  function updateRow(q) {
    var row = $('#pr-r-' + q); if (!row) return;
    var a = att.ans[q];
    $$('.pr-b', row).forEach(function (b) { var o = +b.dataset.o; b.setAttribute('aria-checked', String(a === o)); });
    $('.pr-flag', row).setAttribute('aria-pressed', String(!!att.rev[q]));
    var jb = $('#jump .jp[data-q="' + q + '"]'); if (jb) jb.className = 'jp' + jpCls(q);
    renderCounts();
  }
  function fill(q, o) {
    var s = stateOf();
    if (sigOf(snap(cfg)) !== att.sig && s === 'new') { syncAttempt(); }
    if (s === 'done') { EDU.toast(t('locked_msg')); return false; }
    if (s === 'paused') { EDU.toast(t('paused_msg', { btn: t('resume') })); return false; }
    var cur = att.ans[q];
    if (cur !== undefined && att.pen) { EDU.toast(t('pen_blocked')); return false; }
    if (s === 'new') { startRun(); renderPractice(); }
    if (cur === o) delete att.ans[q]; else att.ans[q] = o;
    saveAtt(); updateRow(q);
    return true;
  }
  function clearQ(q) {
    if (stateOf() !== 'run' || att.ans[q] === undefined) return;
    if (att.pen) { EDU.toast(t('pen_blocked')); return; }
    delete att.ans[q]; saveAtt(); updateRow(q);
  }
  function toggleRev(q) {
    if (stateOf() === 'done') { EDU.toast(t('locked_msg')); return; }
    if (att.rev[q]) delete att.rev[q]; else att.rev[q] = 1;
    saveAtt(); updateRow(q);
  }
  function focusQ(q, o) {
    var row = $('#pr-r-' + q); if (!row) return false;
    var bs = $$('.pr-b', row), a = att.ans[q], i = o === undefined ? (a === undefined ? 0 : a) : Math.max(0, Math.min(bs.length - 1, o));
    bs.forEach(function (b, j) { b.tabIndex = j === i ? 0 : -1; });
    bs[i].focus(); return true;
  }
  $('#prSheet').addEventListener('click', function (e) {
    var b = e.target.closest('.pr-b'), f = e.target.closest('.pr-flag');
    if (b) { var q = +b.closest('.pr-row').dataset.q; fill(q, +b.dataset.o); focusQ(q, +b.dataset.o); }
    else if (f) toggleRev(+f.closest('.pr-row').dataset.q);
  });
  $('#prSheet').addEventListener('keydown', function (e) {
    var b = e.target.closest('.pr-b'); if (!b) return;
    var q = +b.closest('.pr-row').dataset.q, o = +b.dataset.o, n = att.sheet.opts, k = e.key, idx = -1;
    if (k === 'ArrowRight') focusQ(q, (o + 1) % n);
    else if (k === 'ArrowLeft') focusQ(q, (o + n - 1) % n);
    else if (k === 'ArrowDown') focusQ(Math.min(att.sheet.n - 1, q + 1), o);
    else if (k === 'ArrowUp') focusQ(Math.max(0, q - 1), o);
    else if (k === ' ' || k === 'Enter') fill(q, o);
    else if (k === 'Delete' || k === 'Backspace') clearQ(q);
    else if (k === 'm' || k === 'M') toggleRev(q);
    else if (/^[a-eA-E]$/.test(k)) idx = LET.indexOf(k.toUpperCase());
    else if (/^[1-5]$/.test(k)) idx = +k - 1;
    else return;
    e.preventDefault();
    if (idx >= 0 && idx < n) { if (fill(q, idx) && q + 1 < att.sheet.n) focusQ(q + 1); else focusQ(q, idx); }
  });
  $('#jump').addEventListener('click', function (e) {
    var b = e.target.closest('.jp'); if (!b) return;
    var q = +b.dataset.q, row = $('#pr-r-' + q);
    if (row) { row.scrollIntoView({ block: 'center', behavior: 'smooth' }); focusQ(q); row.classList.add('flash'); setTimeout(function () { row.classList.remove('flash'); }, 900); }
  });
  $('#btnRun').addEventListener('click', function () {
    var s = stateOf();
    if (s === 'run') pauseRun(); else { if (s === 'new') syncAttempt(); startRun(); }
    renderPractice();
  });
  $('#btnSubmit').addEventListener('click', function () {
    if (!confirm(t('confirm_submit', { n: att.sheet.n - nAns() }))) return;
    pauseRun(); att.finished = true; att.finishedAt = Date.now(); saveAtt();
    ck.src = 'attempt'; saveCk();
    renderPractice(); showTab('check');
  });
  $('#btnNewAttempt').addEventListener('click', function () {
    if ((nAns() || att.started) && !confirm(t('confirm_new'))) return;
    newAttempt(); renderPractice();
  });
  $('#fMinutes').addEventListener('change', function () {
    if (att.started) return;
    att.minutes = clampInt(this.value, 0, 600, att.minutes); this.value = att.minutes;
    cfg.minutes = att.minutes; saveCfg(); saveAtt(); showTimer();
  });
  $('#fPen').addEventListener('change', function () { if (att.started) { this.checked = !!att.pen; return; } att.pen = this.checked; saveAtt(); });
  function setHdr() { var top = $('.edu-top'); $('#pane-practice').style.setProperty('--hdr', (top ? top.offsetHeight : 0) + 'px'); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) saveAtt(); });
  window.addEventListener('pagehide', saveAtt);

  /* ------------------------------------------------------------ CHECK tab: parsing answers */
  /* Reads "1-A 2-C 3-AB 4-X" (pairs) or "ACBD..." (in order). X or * = bonus/cancelled (only in a key).
     Returns {map: {index: [options] | 'B'}, bad: [...], range: [...], count}. */
  function parseAns(text, sh, allowBonus) {
    var s = String(text || '').toUpperCase().replace(/[–—−]/g, '-').replace(/BONUS/g, '*');
    var res = { map: {}, bad: [], range: [], count: 0 }, n = sh.opts;
    function opt(tok) {
      if (tok === 'X' || tok === '*') return allowBonus ? 'B' : null;
      var out = [];
      tok.replace(/[\/,&+\s]/g, '').split('').forEach(function (ch) {
        var i = /[A-E]/.test(ch) ? LET.indexOf(ch) : /[1-5]/.test(ch) ? +ch - 1 : -1;
        if (i >= 0 && out.indexOf(i) < 0) out.push(i);
      });
      return out;
    }
    function put(qi, v, raw) {
      if (v === null) { res.bad.push(raw); return; }
      if (Array.isArray(v) && v.some(function (o) { return o >= n; })) { res.range.push(raw); return; }
      if (Array.isArray(v) && !v.length) return;
      res.map[qi] = v;
    }
    var pairMode = /\d\s*[-:.)=]\s*[A-E1-5X*]/.test(s) || /\d\s*[A-EX*]/.test(s);
    if (pairMode) {
      var re = /(\d{1,4})\s*[-:.)=]?\s*(\*|X(?![A-Z])|[A-E](?:\s*[\/&+]?\s*[A-E])*(?![A-Z])|[1-5](?:[\/&+][1-5])*(?!\d))/g, m, rest = s;
      while ((m = re.exec(s))) {
        rest = rest.slice(0, m.index) + ' '.repeat(m[0].length) + rest.slice(m.index + m[0].length);
        var qn = +m[1], qi = qn - sh.start;
        if (qi < 0 || qi >= sh.n) { res.range.push(m[0].replace(/\s+/g, '')); continue; }
        put(qi, opt(m[2].trim()), m[0].replace(/\s+/g, ''));
      }
      rest.split(/[\s,;]+/).forEach(function (x) { if (x && !/^(Q|Q\.|NO\.?|-|\.|:)$/.test(x)) res.bad.push(x); });
    } else {
      var chars = s.replace(/[\s,;|]+/g, '').split(''), qi2 = 0;
      chars.forEach(function (ch) {
        if (qi2 >= sh.n) { res.range.push(ch); qi2++; return; }
        if (/[-_.?0]/.test(ch)) { qi2++; return; }
        if (/[A-E1-5X*]/.test(ch)) put(qi2, opt(ch), ch);
        else res.bad.push(ch);
        qi2++;
      });
      if (qi2 > sh.n) res.range = [t('too_long', { n: qi2, max: sh.n })];
    }
    res.count = Object.keys(res.map).length;
    res.bad = res.bad.slice(0, 12); res.range = res.range.slice(0, 12);
    return res;
  }
  function keyText(map, sh) {
    var out = [];
    for (var q = 0; q < sh.n; q++) {
      var v = map[q]; if (v === undefined) continue;
      out.push(qnum(sh, q) + '-' + (v === 'B' ? 'X' : v.map(function (o) { return sh.lab === 'num' ? String(o + 1) : LET[o]; }).join('')));
    }
    return out.join(' ');
  }

  function target() { return ck.src === 'attempt' ? att.sheet : snap(cfg); }
  function attemptMap() { var m = {}; Object.keys(att.ans).forEach(function (q) { m[q] = [att.ans[q]]; }); return m; }

  /* ------------------------------------------------------------ scoring */
  function schemeFor(i) {
    if (scheme.same || i < 0) return { pos: +scheme.pos || 0, neg: +scheme.neg || 0 };
    var p = scheme.per[i] || {};
    return { pos: p.pos !== undefined ? +p.pos : +scheme.pos || 0, neg: p.neg !== undefined ? +p.neg : +scheme.neg || 0 };
  }
  function scoreIt(sh, key, ans) {
    var segs = segments(sh), R = { rows: [], c: 0, w: 0, b: 0, x: 0, nk: 0, score: 0, max: 0, secs: [] };
    segs.forEach(function (g) { R.secs.push({ name: g.name, range: rangeText(sh, g), c: 0, w: 0, b: 0, x: 0, score: 0, max: 0, has: g.i >= 0 }); });
    for (var q = 0; q < sh.n; q++) {
      var si = secOfQ(segs, q), sc = schemeFor(segs[si].i), S = R.secs[si], k = key[q], a = ans[q], stt;
      if (k === undefined) { stt = 'n'; R.nk++; }
      else if (k === 'B') { stt = 'x'; R.x++; S.x++; R.score += sc.pos; S.score += sc.pos; R.max += sc.pos; S.max += sc.pos; }
      else {
        R.max += sc.pos; S.max += sc.pos;
        if (!a || !a.length) { stt = 'b'; R.b++; S.b++; }
        else if (a.length === 1 && k.indexOf(a[0]) >= 0) { stt = 'c'; R.c++; S.c++; R.score += sc.pos; S.score += sc.pos; }
        else { stt = 'w'; R.w++; S.w++; R.score -= sc.neg; S.score -= sc.neg; }
      }
      R.rows.push({ q: q, n: qnum(sh, q), st: stt, a: a, k: k });
    }
    R.score = Math.round(R.score * 100) / 100;
    R.secs.forEach(function (S) { S.score = Math.round(S.score * 100) / 100; });
    R.pct = R.max ? Math.round(R.score / R.max * 1000) / 10 : 0;
    R.acc = R.c + R.w ? Math.round(R.c / (R.c + R.w) * 1000) / 10 : 0;
    return R;
  }
  function ansText(sh, a) { return a && a.length ? a.map(function (o) { return optLabel(sh.lab, o); }).join('+') : '–'; }

  /* ------------------------------------------------------------ CHECK tab: UI */
  function renderCheck() {
    setSeg('#segSrc', ck.src);
    $('#typedBox').hidden = ck.src !== 'typed';
    $('#fKey').value = ck.key; $('#fTyped').value = ck.typed; $('#fStudent').value = ck.who;
    srcInfo(); keyStatus(); renderMarking(); renderResult(); renderHist();
    if ($('#keyTapBox').open) renderKeyTap();
  }
  function srcInfo() {
    var e = $('#srcInfo');
    if (ck.src === 'attempt') {
      var s = stateOf();
      e.textContent = t('src_attempt_info', { title: sheetTitle(att.sheet) || t('omr_sheet'), a: nAns(), n: att.sheet.n }) + ' ' +
        t(s === 'done' ? 'st_done' : s === 'new' ? 'st_new' : 'st_running');
    } else {
      var p = parseAns(ck.typed, target(), false), te = $('#typedStatus');
      e.textContent = t('src_typed_info', { n: target().n });
      te.textContent = t('typed_read', { n: p.count, total: target().n }) + (p.bad.length ? ' ' + t('key_bad', { list: p.bad.join(' ') }) : '') + (p.range.length ? ' ' + t('key_range', { list: p.range.join(' ') }) : '');
      te.className = 'small ' + (p.bad.length || p.range.length ? 'bad' : 'muted');
    }
  }
  function keyStatus() {
    var sh = target(), p = parseAns(ck.key, sh, true), e = $('#keyStatus');
    var bonus = Object.keys(p.map).filter(function (q) { return p.map[q] === 'B'; }).length;
    var parts = [];
    if (!ck.key.trim()) { e.textContent = t('key_empty'); e.className = 'small muted'; e.dataset.count = 0; return p; }
    parts.push(t('key_read', { n: p.count, total: sh.n }) + (bonus ? ' ' + t('key_bonus', { n: bonus }) : ''));
    if (p.count < sh.n) parts.push(t('key_missing', { n: sh.n - p.count }));
    if (p.bad.length) parts.push(t('key_bad', { list: p.bad.join(' ') }));
    if (p.range.length) parts.push(t('key_range', { list: p.range.join(' ') }));
    e.textContent = parts.join(' ');
    e.className = 'small ' + (p.bad.length || p.range.length ? 'bad' : p.count < sh.n ? 'warn' : 'ok');
    e.dataset.count = p.count;
    return p;
  }
  function renderKeyTap() {
    var sh = target(), p = parseAns(ck.key, sh, true), h = '';
    for (var q = 0; q < sh.n; q++) {
      var v = p.map[q], n = qnum(sh, q);
      h += '<div class="kt-row" data-q="' + q + '"><span class="pr-qn">' + n + '</span><div class="kt-opts" role="group" aria-label="' + esc(t('key_q_aria', { n: n })) + '">';
      for (var o = 0; o < sh.opts; o++) h += '<button type="button" class="kt-b" data-o="' + o + '" aria-pressed="' + (Array.isArray(v) && v.indexOf(o) >= 0) + '">' + optLabel(sh.lab, o) + '</button>';
      h += '<button type="button" class="kt-b kt-x" data-o="x" aria-pressed="' + (v === 'B') + '" title="' + esc(t('bonus_title')) + '">' + esc(t('bonus_short')) + '</button></div></div>';
    }
    $('#keyTap').innerHTML = h;
  }
  $('#keyTapBox').addEventListener('toggle', function () { if (this.open) renderKeyTap(); });
  $('#keyTap').addEventListener('click', function (e) {
    var b = e.target.closest('.kt-b'); if (!b) return;
    var sh = target(), p = parseAns(ck.key, sh, true), q = +b.closest('.kt-row').dataset.q, o = b.dataset.o, v = p.map[q];
    if (o === 'x') p.map[q] = v === 'B' ? undefined : 'B';
    else {
      o = +o;
      if (!Array.isArray(v)) v = [];
      var i = v.indexOf(o);
      if (e.shiftKey || e.ctrlKey || e.metaKey) { if (i >= 0) v.splice(i, 1); else v.push(o); }
      else v = i >= 0 && v.length === 1 ? [] : [o];
      p.map[q] = v.length ? v.sort() : undefined;
    }
    if (p.map[q] === undefined) delete p.map[q];
    ck.key = keyText(p.map, sh); saveCk();
    $('#fKey').value = ck.key; keyStatus(); markStale();
    var row = b.closest('.kt-row'), nv = p.map[q];
    $$('.kt-b', row).forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.o === 'x' ? nv === 'B' : Array.isArray(nv) && nv.indexOf(+x.dataset.o) >= 0)); });
  });
  $('#fKey').addEventListener('input', function () { ck.key = this.value.slice(0, 6000); saveCk(); keyStatus(); markStale(); });
  $('#fKey').addEventListener('change', function () { if ($('#keyTapBox').open) renderKeyTap(); });
  $('#fTyped').addEventListener('input', function () { ck.typed = this.value.slice(0, 6000); saveCk(); srcInfo(); markStale(); });
  $('#fStudent').addEventListener('input', function () { ck.who = this.value.slice(0, 80); saveCk(); });
  $$('#segSrc button').forEach(function (b) { b.addEventListener('click', function () { ck.src = b.dataset.v; saveCk(); lastResult = null; renderCheck(); }); });
  $('#btnClearKey').addEventListener('click', function () { if (ck.key && !confirm(t('confirm_clear_key'))) return; ck.key = ''; saveCk(); renderCheck(); });
  $('#btnPrintKey').addEventListener('click', function () {
    var p = parseAns(ck.key, snap(cfg), true);
    if (!p.count) { EDU.toast(t('key_need')); $('#fKey').focus(); return; }
    doPrint(p.map);
  });

  function renderMarking() {
    var sh = target(), segs = segments(sh), box = $('#markBox'), hasSec = segs[0].i >= 0, h = '';
    if (hasSec) h += '<label class="check"><input type="checkbox" id="mSame"' + (scheme.same ? ' checked' : '') + '> <span>' + esc(t('m_same')) + '</span></label>';
    if (!hasSec || scheme.same) {
      h += '<div class="two"><label class="field"><span>' + esc(t('m_pos')) + '</span><input type="number" id="mPos" min="0" max="100" step="0.25" value="' + scheme.pos + '"></label>' +
        '<label class="field"><span>' + esc(t('m_neg')) + '</span><input type="number" id="mNeg" min="0" max="100" step="0.25" value="' + scheme.neg + '"></label></div>';
    } else {
      h += '<div class="scroll-x"><table class="table"><thead><tr><th>' + esc(t('h_section')) + '</th><th>' + esc(t('m_pos_s')) + '</th><th>' + esc(t('m_neg_s')) + '</th></tr></thead><tbody>';
      segs.forEach(function (g) {
        var sc = schemeFor(g.i);
        h += '<tr><td dir="auto">' + esc(g.name) + '</td><td><input type="number" class="mp" data-i="' + g.i + '" min="0" max="100" step="0.25" value="' + sc.pos + '" aria-label="' + esc(t('m_pos') + ': ' + g.name) + '"></td>' +
          '<td><input type="number" class="mn" data-i="' + g.i + '" min="0" max="100" step="0.25" value="' + sc.neg + '" aria-label="' + esc(t('m_neg') + ': ' + g.name) + '"></td></tr>';
      });
      h += '</tbody></table></div>';
    }
    h += '<p class="small muted">' + esc(t('m_note')) + '</p>';
    box.innerHTML = h;
    var ms = $('#mSame'); if (ms) ms.addEventListener('change', function () { scheme.same = this.checked; saveScheme(); renderMarking(); markStale(); });
    var mp = $('#mPos'); if (mp) mp.addEventListener('input', function () { scheme.pos = num(this.value, 0, 100, scheme.pos); saveScheme(); markStale(); });
    var mn = $('#mNeg'); if (mn) mn.addEventListener('input', function () { scheme.neg = num(this.value, 0, 100, scheme.neg); saveScheme(); markStale(); });
    $$('#markBox .mp, #markBox .mn').forEach(function (e) {
      e.addEventListener('input', function () {
        var i = +e.dataset.i, p = scheme.per[i] = scheme.per[i] || schemeFor(i);
        if (e.classList.contains('mp')) p.pos = num(e.value, 0, 100, p.pos); else p.neg = num(e.value, 0, 100, p.neg);
        saveScheme(); markStale();
      });
    });
  }
  function markStale() { if (lastResult) { resultStale = true; $('#resultCard').classList.add('stale'); $('#staleNote').hidden = false; } }

  $('#btnCheck').addEventListener('click', function () {
    var sh = target(), p = parseAns(ck.key, sh, true);
    if (!p.count) { EDU.toast(t('key_need')); $('#fKey').focus(); return; }
    var ans;
    if (ck.src === 'attempt') ans = attemptMap();
    else { var tp = parseAns(ck.typed, sh, false); if (!tp.count) { EDU.toast(t('typed_need')); $('#fTyped').focus(); return; } ans = tp.map; }
    var R = scoreIt(sh, p.map, ans);
    R.sh = sh; R.src = ck.src; R.ms = ck.src === 'attempt' ? used() : 0; R.title = sheetTitle(sh) || t('omr_sheet'); R.who = ck.src === 'typed' ? ck.who.trim() : '';
    lastResult = R; resultStale = false;
    var id = ck.src === 'attempt' ? att.id : 'p' + Date.now().toString(36);
    var entry = { id: id, at: Date.now(), title: R.title, who: R.who, src: R.src, c: R.c, w: R.w, b: R.b, x: R.x, score: R.score, max: R.max, pct: R.pct, ms: R.ms };
    var ix = -1; hist.forEach(function (h, i) { if (h.id === id) ix = i; });
    if (ix >= 0) hist[ix] = entry; else hist.push(entry);
    if (hist.length > 300) hist = hist.slice(-300);
    saveHist();
    renderResult(); renderHist();
    $('#resultCard').scrollIntoView({ block: 'start', behavior: 'smooth' });
    $('#resultCard').focus({ preventScroll: true });
  });

  function renderResult() {
    var box = $('#resultBody'), R = lastResult;
    $('#resultCard').classList.toggle('stale', !!(R && resultStale));
    $('#staleNote').hidden = !(R && resultStale);
    $('#staleNote').textContent = t('stale_note', { btn: t('check_btn') });
    if (!R) { box.innerHTML = '<p class="muted">' + esc(t('res_empty', { btn: t('check_btn') })) + '</p>'; box.dataset.score = ''; return; }
    var sh = R.sh, h = '';
    h += '<div class="res-top"><div><div class="muted small">' + esc(t('score')) + '</div><div class="big-number" id="resScore">' + fmt(R.score) + '<small> / ' + fmt(R.max) + '</small></div></div>' +
      '<div class="res-stats">' +
      stat(t('r_pct'), fmt(R.pct, 1) + '%', 'resPct') + stat(t('r_acc'), fmt(R.acc, 1) + '%', 'resAcc') +
      stat(t('r_correct'), fmt(R.c), 'resC', 'ok') + stat(t('r_wrong'), fmt(R.w), 'resW', 'bad') + stat(t('r_blank'), fmt(R.b), 'resB') +
      (R.x ? stat(t('r_bonus'), fmt(R.x), 'resX') : '') + (R.ms ? stat(t('r_time'), fmtTime(R.ms), 'resT') : '') + '</div></div>';
    if (R.nk) h += '<p class="small muted">' + esc(t('r_nokey', { n: R.nk })) + '</p>';
    if (R.secs.length > 1 || (R.secs[0] && R.secs[0].has)) {
      h += '<h3>' + esc(t('h_secwise')) + '</h3><div class="scroll-x"><table class="table" id="secTable"><thead><tr><th>' + esc(t('h_section')) + '</th><th>' + esc(t('r_correct')) + '</th><th>' + esc(t('r_wrong')) + '</th><th>' + esc(t('r_blank')) + '</th><th>' + esc(t('score')) + '</th></tr></thead><tbody>';
      R.secs.forEach(function (S) { if (!S.max && !S.c && !S.w) return; h += '<tr><td dir="auto">' + esc(S.name) + ' <span class="muted small">' + esc(S.range) + '</span></td><td>' + fmt(S.c) + '</td><td>' + fmt(S.w) + '</td><td>' + fmt(S.b) + '</td><td><b>' + fmt(S.score) + '</b> / ' + fmt(S.max) + '</td></tr>'; });
      h += '</tbody></table></div>';
    }
    h += '<h3>' + esc(t('h_strip')) + '</h3><div class="legend small"><span class="st c">✓</span> ' + esc(t('r_correct')) + ' <span class="st w">✗</span> ' + esc(t('r_wrong')) + ' <span class="st b">–</span> ' + esc(t('r_blank')) + (R.x ? ' <span class="st x">★</span> ' + esc(t('r_bonus')) : '') + '</div><div class="strip" id="strip">';
    var SL = { c: 'r_correct', w: 'r_wrong', b: 'r_blank', x: 'r_bonus', n: 'r_nokey_s' };
    R.rows.forEach(function (r) { h += '<span class="st ' + r.st + '" title="' + esc(t('q_n', { n: r.n }) + ': ' + t(SL[r.st])) + '">' + r.n + '</span>'; });
    h += '</div><h3>' + esc(t('h_revise')) + '</h3>';
    var wr = R.rows.filter(function (r) { return r.st === 'w'; });
    if (!wr.length) h += '<p class="ok">' + esc(R.c ? t('no_wrong') : t('no_wrong_none')) + '</p>';
    else {
      h += '<ul class="wrong-list" id="wrongList">';
      wr.forEach(function (r) { h += '<li><b>' + esc(t('q_n', { n: r.n })) + '</b> · ' + esc(t('w_yours', { a: ansText(sh, r.a) })) + ' · ' + esc(t('w_right', { a: ansText(sh, r.k) })) + '</li>'; });
      h += '</ul>';
    }
    var bl = R.rows.filter(function (r) { return r.st === 'b'; });
    if (bl.length) h += '<p class="small muted">' + esc(t('blank_list', { list: bl.slice(0, 60).map(function (r) { return r.n; }).join(', ') + (bl.length > 60 ? '…' : '') })) + '</p>';
    box.innerHTML = h;
    box.dataset.score = R.score; box.dataset.max = R.max; box.dataset.c = R.c; box.dataset.w = R.w; box.dataset.b = R.b;
  }
  function stat(label, value, id, cls) { return '<div class="stat"><div class="muted small">' + esc(label) + '</div><div class="sv ' + (cls || '') + '" id="' + id + '">' + esc(value) + '</div></div>'; }

  function dstr(ms) {
    var d = new Date(ms), p = function (v) { return (v < 10 ? '0' : '') + v; };
    if (W) return EDU.dayText(d.getFullYear(), d.getMonth() + 1, d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function renderHist() {
    var tb = $('#histBody'), h = '';
    $('#histEmpty').hidden = hist.length > 0; $('#histWrap').hidden = !hist.length;
    $('#btnCsv').disabled = !hist.length; $('#btnClearHist').disabled = !hist.length;
    hist.slice().reverse().forEach(function (e) {
      h += '<tr><td>' + esc(dstr(e.at)) + '</td><td dir="auto" class="no-i18n">' + esc(e.title) + (e.who ? ' · ' + esc(e.who) : '') + '</td><td>' + fmt(e.score) + ' / ' + fmt(e.max) + '</td><td>' + fmt(e.pct, 1) + '%</td><td>' + (e.ms ? fmtTime(e.ms) : '–') + '</td></tr>';
    });
    tb.innerHTML = h;
    $('#histTable').dataset.rows = hist.length;
    drawChart();
  }
  function drawChart() {
    var cv = $('#chart'); if (!cv) return;
    var w = cv.clientWidth; if (!w) return;
    var hgt = 200, dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(hgt * dpr); cv.style.height = hgt + 'px';
    var x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, hgt);
    var C = { text: EDU.css('--text'), muted: EDU.css('--muted'), border: EDU.css('--border'), pri: EDU.css('--primary'), acc: EDU.css('--accent') };
    var font = getComputedStyle(document.body).fontFamily;
    x.font = '12px ' + font;
    var data = hist.slice(-30);
    if (!data.length) { x.fillStyle = C.muted; x.textAlign = 'center'; x.fillText(t('chart_empty'), w / 2, hgt / 2); return; }
    var lo = Math.min(0, Math.floor(Math.min.apply(null, data.map(function (d) { return d.pct; })) / 25) * 25), hi = 100;
    var L = 40, R = 14, T = 12, B = 26, pw = w - L - R, ph = hgt - T - B;
    var Y = function (v) { return T + ph - (v - lo) / (hi - lo) * ph; };
    var X = function (i) { return L + (data.length === 1 ? pw / 2 : i / (data.length - 1) * pw); };
    x.strokeStyle = C.border; x.lineWidth = 1; x.fillStyle = C.muted; x.textAlign = 'end'; x.textBaseline = 'middle';
    for (var v = lo; v <= hi; v += 25) { x.beginPath(); x.moveTo(L, Y(v)); x.lineTo(w - R, Y(v)); x.stroke(); x.fillText(v + '%', L - 6, Y(v)); }
    x.textAlign = 'center'; x.textBaseline = 'top';
    var step = Math.ceil(data.length / 10);
    data.forEach(function (d, i) { if (i % step === 0 || i === data.length - 1) x.fillText(String(hist.length - data.length + i + 1), X(i), T + ph + 6); });
    x.strokeStyle = C.pri; x.lineWidth = 2.5; x.beginPath();
    data.forEach(function (d, i) { if (i) x.lineTo(X(i), Y(d.pct)); else x.moveTo(X(i), Y(d.pct)); });
    x.stroke();
    data.forEach(function (d, i) { x.fillStyle = i === data.length - 1 ? C.acc : C.pri; x.beginPath(); x.arc(X(i), Y(d.pct), i === data.length - 1 ? 5 : 3.5, 0, Math.PI * 2); x.fill(); });
    var last = data[data.length - 1]; x.fillStyle = C.text; x.textBaseline = 'bottom'; x.font = '600 12px ' + font;
    x.textAlign = data.length > 1 ? 'end' : 'center'; x.fillText(fmt(last.pct, 1) + '%', X(data.length - 1) - (data.length > 1 ? 4 : 0), Y(last.pct) - 7);
  }
  EDU.onTheme(function () { if (tab === 'check') drawChart(); });
  $('#btnCsv').addEventListener('click', function () {
    var rows = [[t('csv_date'), t('csv_test'), t('csv_who'), t('r_correct'), t('r_wrong'), t('r_blank'), t('r_bonus'), t('score'), t('csv_max'), t('r_pct'), t('r_time')]];
    hist.forEach(function (e) { rows.push([dstr(e.at), e.title, e.who || '', e.c, e.w, e.b, e.x || 0, e.score, e.max, e.pct, e.ms ? fmtTime(e.ms) : '']); });
    EDU.download(W ? 'scores.csv' : 'omr-scores.csv', EDU.csv.stringify(rows), 'text/csv');
  });
  $('#btnClearHist').addEventListener('click', function () { if (!confirm(t('confirm_clear_hist'))) return; hist = []; saveHist(); renderHist(); });

  /* ------------------------------------------------------------ demo */
  $('#btnDemo').addEventListener('click', function () {
    if ((nAns() || att.started) && !confirm(t('confirm_demo'))) return;
    var keep = cfg;
    cfg = DEF(); cfg.n = 10; cfg.titleKey = 'demo_title'; cfg.minutes = 5; cfg.school = keep.school; cfg.f.digits = 3;
    saveCfg();
    scheme = DEFSCHEME(); saveScheme();
    ck.src = 'attempt'; ck.key = '1-B 2-A 3-D 4-C 5-A 6-C 7-B 8-D 9-A 10-B'; saveCk();
    lastResult = null;
    newAttempt(); renderMake(); renderPreview();
    showTab('practice');
    EDU.toast(t('demo_ready', { btn: t('submit') }));
  });

  /* ------------------------------------------------------------ language + start */
  EDU.onLang(function () {
    if (lastResult) {
      var sh = lastResult.sh, p = parseAns(ck.key, sh, true), R = scoreIt(sh, p.map, lastResult.src === 'attempt' ? attemptMap() : parseAns(ck.typed, sh, false).map);
      R.sh = sh; R.src = lastResult.src; R.ms = lastResult.ms; R.title = lastResult.title; R.who = lastResult.who; lastResult = R;
    }
    renderMake(); renderPreview(); showTab(tab);
  });
  renderMake(); renderPreview(); showTab(tab);
  setHdr();
  window.OMR = { parseAns: parseAns, scoreIt: scoreIt, layout: layout };
})();
