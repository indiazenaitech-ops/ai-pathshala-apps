/* Land Area Converter & Calculator: UI. Unit values: data.js (LAND_DATA). Maths: calc.js (LAC). State: EDU.store. */
(function () {
  'use strict';
  var SLUG = 'land-area-converter';
  var store = EDU.store(SLUG);
  var D = window.LAND_DATA, C = window.LAC;
  var el = EDU.el, $ = EDU.$, $$ = EDU.$$;
  var W = window.LAND_WORLD || null;                    // outside India (world.js): other units, more shapes, the visitor's money, a store of its own
  var KEY = W ? W.key : 'state';
  var TABS = W ? ['plot', 'convert', 'price'] : ['convert', 'plot', 'price'];
  var SHAPES = W ? W.shapes : ['rect', 'tri', 'quad', 'many'];
  var LENS = ['ft', 'm', 'yd'];
  var LEN_F = { ft: 1, m: 1 / 0.3048, yd: 3 };          // feet in one length unit
  var LEN_SQ = { ft: 'sqft', m: 'sqm', yd: 'sqyd' };
  var PLOT_DEF = { len: '30', br: '40', ta: '30', tb: '40', tc: '50', ab: '40', bc: '30', cd: '42', da: '32', ac: '50' };
  var MANY_DEF = [['30', '40', '50'], ['50', '45', '40']];
  var PRICE_DEF = { area: '1200', au: 'sqft', rate: '1200', ru: 'sqft', aA: '1200', uA: 'sqft', pA: '3600000', aB: '150', uB: 'sqyd', pB: '4000000' };

  if (W) {
    PLOT_DEF = W.plot; MANY_DEF = W.many; PRICE_DEF = W.price;
    TABS.forEach(function (k) { $('#tabs').appendChild($('#tab-' + k)); });
    SHAPES.forEach(function (s) { $('#shape').appendChild($('#shape [data-s="' + s + '"]') || el('button', { type: 'button', dataset: { s: s }, i18n: 'w_sh_' + s })); });
    if (!W.feet) $('#lenu').insertBefore($('#lenu [data-l="m"]'), $('#lenu').firstChild);
  }

  EDU.init({ slug: SLUG, title: 'app_title', waKey: 'shell_wa_tool' });

  /* ---------------- text + number helpers ---------------- */
  function t(k, v) { return EDU.t(k, v); }
  function num(txt) { return el('bdi', { class: 'num', text: String(txt) }); }
  function tn(key, vars) {                         // template → fragment; node values are inserted as they are
    var frag = document.createDocumentFragment();
    EDU.t(key).split(/(\{\w+\})/).forEach(function (part) {
      var m = /^\{(\w+)\}$/.exec(part);
      if (!m) { if (part) frag.appendChild(document.createTextNode(part)); return; }
      var v = vars ? vars[m[1]] : undefined;
      if (v === undefined) v = part;
      if (v && v.nodeType) frag.appendChild(v.parentNode ? v.cloneNode(true) : v);   // a value used twice is copied
      else frag.appendChild(document.createTextNode(String(v)));
    });
    return frag;
  }
  function uname(id) { return t('u_' + id); }
  function many(id, n) { return W && n !== 1 && window.APP_WORLD['w_n_' + id] && EDU.lang === 'en' ? t('w_n_' + id) : uname(id); }       // 2 acres
  function sname(id) { return t('st_' + id); }
  var SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  function nf(v, max) { return EDU.fmt(v, { maximumFractionDigits: max }); }
  function sci(v, more) {
    var e = Math.floor(Math.log10(Math.abs(v))), m = v / Math.pow(10, e);
    if (Math.abs(Math.round(m * 1000) / 1000) >= 10) { m /= 10; e += 1; }
    return nf(m, more ? 6 : 3) + ' × 10' + String(e).split('').map(function (c) { return SUP[c]; }).join('');
  }
  function show(v, more) {
    if (v === null || v === undefined || !isFinite(v)) return '–';
    if (v === 0) return '0';
    if (W) v = Number(v.toPrecision(14));                                          // 3.5 × 2.25 m = 7.875, not 7.874999… (everything goes through square feet)
    var a = Math.abs(v);
    if (a >= 1e15 || a < 1e-6) return sci(v, more);
    if (a >= 1) return nf(v, more ? 6 : 2);
    return EDU.fmt(v, { maximumSignificantDigits: more ? 8 : 4 });
  }
  function fx(v) { return v >= 1 ? nf(v, 4) : EDU.fmt(v, { maximumSignificantDigits: 4 }); }
  function rs(v) { if (v === null || !isFinite(v)) return '–'; if (W) return W.money(v, nf, sci); return '₹' + (Math.abs(v) >= 1e15 ? sci(v) : nf(v, 2)); }
  function inWords(v) {
    if (W) return v >= 1e6 && v < 1e15 ? t(v >= 1e9 ? 'w_billion' : 'w_million', { c: EDU.cur, n: nf(v / (v >= 1e9 ? 1e9 : 1e6), 2) }) : '';
    if (!(v >= 1000) || v >= 1e15) return '';
    if (v >= 1e7) return t('amt_crore', { n: nf(v / 1e7, 2) });
    if (v >= 1e5) return t('amt_lakh', { n: nf(v / 1e5, 2) });
    return t('amt_th', { n: nf(v / 1e3, 2) });
  }
  function small(n) { if (n >= 100) return nf(n, 0); if (n >= 10) return nf(n, 1); return EDU.fmt(n, { maximumSignificantDigits: 2 }); }
  function plain(v) { return String(Math.round(v * 10000) / 10000); }

  /* ---------------- state ---------------- */
  function defState() { return W ? 'other' : D.LANG_STATE[EDU.lang] || 'up'; }
  function str(v, d) { return typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, 40) : d; }
  function cleanMap(o, fn) { var r = {}; if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (C.ST_BY[k]) { var x = fn(o[k]); if (x) r[k] = x; } }); return r; }
  var st = (function () {
    var s = store.get(KEY, null) || {};
    var p = s.plot || {}, pr = s.price || {};
    var v = {}; Object.keys(PLOT_DEF).forEach(function (k) { v[k] = str(p.v && p.v[k], PLOT_DEF[k]); });
    var many = Array.isArray(p.many) && p.many.length ? p.many.slice(0, 20).map(function (r) { r = Array.isArray(r) ? r : []; return [str(r[0], ''), str(r[1], ''), str(r[2], '')]; }) : MANY_DEF.map(function (r) { return r.slice(); });
    var price = {}; Object.keys(PRICE_DEF).forEach(function (k) { price[k] = str(pr[k], PRICE_DEF[k]); });
    return {
      tab: TABS.indexOf(s.tab) >= 0 ? s.tab : TABS[0],
      stateId: C.ST_BY[s.stateId] ? s.stateId : defState(),
      picked: !!(s.picked && C.ST_BY[s.stateId]),
      pick: cleanMap(s.pick, function (x) { return typeof x === 'string' ? x.slice(0, 20) : null; }),
      custom: cleanMap(s.custom, function (x) { return x && typeof x === 'object' ? { v: str(x.v, ''), u: ['sqft', 'sqyd', 'sqm'].indexOf(x.u) >= 0 ? x.u : 'sqft' } : null; }),
      val: str(s.val, '1'),
      unit: str(s.unit, ''),
      more: !!s.more,
      hist: Array.isArray(s.hist) ? s.hist.filter(function (h) { return h && C.ST_BY[h.s] && typeof h.v === 'string' && typeof h.u === 'string'; }).slice(0, 8) : [],
      plot: { shape: SHAPES.indexOf(p.shape) >= 0 ? p.shape : 'rect', lu: LENS.indexOf(p.lu) >= 0 ? p.lu : W ? W.lu : 'ft', v: v, many: many },
      price: price
    };
  })();
  if (W) W.load(st, store.get(KEY, null) || {}, str);
  /* a shared link: #s=up&v=1&u=bigha&p=pucca(&c=20000&cu=sqft) */
  (function readHash() {
    try {
      var q = new URLSearchParams((location.hash || '').slice(1));
      var sid = W && q.get('v') !== null ? 'other' : q.get('s');
      if (!sid || !C.ST_BY[sid]) return;
      st.stateId = sid; st.picked = true; st.tab = 'convert';
      if (q.get('v') !== null) st.val = String(q.get('v')).slice(0, 40);
      if (q.get('u')) st.unit = String(q.get('u')).slice(0, 20);
      if (q.get('p')) st.pick[sid] = String(q.get('p')).slice(0, 20);
      if (q.get('c')) st.custom[sid] = { v: String(q.get('c')).slice(0, 40), u: ['sqft', 'sqyd', 'sqm'].indexOf(q.get('cu')) >= 0 ? q.get('cu') : 'sqft' };
    } catch (e) { }
  })();
  function save() { store.set(KEY, st); }

  function curPick(sid) {
    sid = sid || st.stateId;
    var s = C.state(sid), p = st.pick[sid];
    if (p === 'custom') return p;
    if (s.main) return s.variants.some(function (v) { return v.id === p; }) ? p : s.variants[0].id;
    return s.units.some(function (u) { return u.id === C.customUnit(s); }) ? 'std' : 'none';
  }
  function info() { return C.units(st.stateId, { pick: curPick(), custom: st.custom[st.stateId] }); }
  function grpLabel(g, inf) {
    if (g === 'std') return t('grp_std');
    return inf.st.id === 'other' ? t('grp_common') : t('grp_local', { state: sname(inf.st.id) });
  }
  function unameTag(r, n) {
    if (!r) return '';
    if (W) return many(r.id, n);
    if (r.own && r.kind !== 'part') return uname(r.id) + ' (' + t('f_yours') + ')';
    if (r.kind === 'main' && r.variant && r.variant !== 'std') return uname(r.id) + ' (' + t('v_' + r.variant) + ')';
    return uname(r.id);
  }

  /* ---------------- tabs ---------------- */
  function showTab(tab, focus) {
    st.tab = tab; save();
    TABS.forEach(function (k) {
      var b = $('#tab-' + k), p = $('#p-' + k);
      b.setAttribute('aria-selected', k === tab ? 'true' : 'false');
      b.tabIndex = k === tab ? 0 : -1;
      p.hidden = k !== tab;
    });
    if (focus) $('#tab-' + tab).focus();
    if (tab === 'plot') drawPlot();
  }
  $('#tabs').addEventListener('click', function (e) { var b = e.target.closest('button[data-tab]'); if (b) showTab(b.dataset.tab); });
  $('#tabs').addEventListener('keydown', function (e) {
    var fb = e.target.closest('button[data-tab]'), i = TABS.indexOf(fb ? fb.dataset.tab : st.tab), rtl = document.documentElement.dir === 'rtl', n = null;
    if (e.key === 'ArrowRight') n = rtl ? i - 1 : i + 1;
    else if (e.key === 'ArrowLeft') n = rtl ? i + 1 : i - 1;
    else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = TABS.length - 1;
    if (n === null) return;
    e.preventDefault(); showTab(TABS[(n + TABS.length) % TABS.length], true);
  });

  /* ---------------- shared: unit selects + the big table ---------------- */
  function fillUnitSelect(sel, inf, cur, fallback) {
    sel.innerHTML = '';
    ['local', 'std'].forEach(function (g) {
      var rows = inf.rows.filter(function (r) { return r.grp === g; });
      if (!rows.length) return;
      var og = el('optgroup', { label: grpLabel(g, inf) });
      rows.forEach(function (r) { og.appendChild(el('option', { value: r.id, text: uname(r.id) })); });
      sel.appendChild(og);
    });
    sel.value = inf.by[cur] ? cur : (inf.by[fallback] ? fallback : 'sqft');
    return sel.value;
  }
  function factorLine(r, inf) {
    if (W) { var base = inf.by[r.id === W.base ? W.base2 : W.base]; return tn('f_eq', { u: uname(r.id), v: num(fx(r.f / base.f)), base: uname(base.id) }); }
    if (r.id === 'sqft') return tn('f_eq', { u: uname('sqft'), v: num(fx(D.SQM)), base: uname('sqm') });
    var frag = tn('f_eq', { u: unameTag(r), v: num(fx(r.f)), base: uname('sqft') });
    if (r.kind === 'part') { frag.appendChild(document.createTextNode(' · ')); frag.appendChild(tn('f_part', { n: num('1/' + r.of[1]), u: uname(r.of[0]) })); }
    return frag;
  }
  /* rate = true: sq is "₹ per sq ft" and each row shows ₹ per unit */
  function buildTable(tbl, sq, inf, from, rate) {
    tbl.innerHTML = '';
    tbl.appendChild(el('colgroup', null, el('col', { class: 'c1' }), el('col', { class: 'c2' })));
    tbl.appendChild(el('thead', null, el('tr', null, el('th', { scope: 'col', text: t('col_unit') }), el('th', { scope: 'col', class: 'v', style: { textAlign: 'end' }, text: t(rate ? 'col_rate' : 'col_value') }))));
    ['local', 'std'].forEach(function (g) {
      var rows = inf.rows.filter(function (r) { return r.grp === g; });
      if (!rows.length) return;
      var tb = el('tbody');
      tb.appendChild(el('tr', { class: 'grp' }, el('th', { colspan: '2', scope: 'colgroup', text: grpLabel(g, inf) })));
      rows.forEach(function (r) {
        var v = sq === null ? null : (rate ? sq * r.f : sq / r.f);
        tb.appendChild(el('tr', { dataset: { u: r.id, v: v === null ? '' : String(v) }, class: r.id === from ? 'from' : null },
          el('th', { scope: 'row' }, el('span', { class: 'un', text: uname(r.id) }),
            r.varies ? el('span', { class: 'badge accent', text: t('varies') }) : null,
            r.own ? el('span', { class: 'badge primary', text: t('f_yours') }) : null,
            el('span', { class: 'fx' }, factorLine(r, inf))),
          el('td', { class: 'v' }, num(v === null ? '–' : (rate ? rs(v) : show(v, st.more))))));
      });
      tbl.appendChild(tb);
    });
  }
  function wordsFor(sq, inf) {
    var parts = C.compound(sq, inf.st.chain, inf.by);
    if (!parts || parts.length < 2) return null;
    var frag = document.createDocumentFragment();
    parts.forEach(function (p, i) { if (i) frag.appendChild(document.createTextNode(' ')); frag.appendChild(num(nf(p[1], 2))); frag.appendChild(document.createTextNode(' ' + uname(p[0]))); });
    var txt = parts.map(function (p) { return nf(p[1], 2) + ' ' + uname(p[0]); }).join(' ');
    return { node: tn('words', { txt: frag }), text: t('words', { txt: txt }) };
  }

  /* ---------------- 1. convert ---------------- */
  function fillStates() {
    var sel = $('#state'), tag = EDU.langInfo(EDU.lang).tag;
    sel.innerHTML = '';
    var list = D.STATES.filter(function (s) { return s.id !== 'other'; }).map(function (s) { return { id: s.id, n: sname(s.id) }; });
    try { list.sort(function (a, b) { return a.n.localeCompare(b.n, tag); }); } catch (e) { }
    list.push({ id: 'other', n: sname('other') });
    list.forEach(function (s) { sel.appendChild(el('option', { value: s.id, text: s.n })); });
    sel.value = st.stateId;
  }
  function renderVariants() {
    var s = C.state(st.stateId), cu = C.customUnit(s), box = $('#variants'), cur = curPick();
    $('#variant-lbl').textContent = t('local_pick', { u: uname(cu) });
    box.innerHTML = '';
    var fixed = !s.main && s.units.filter(function (u) { return u.id === cu; })[0];
    var opts = s.main ? s.variants.map(function (v) { return { id: v.id, f: v.f }; }) : [fixed ? { id: 'std', f: fixed.f } : { id: 'none' }];
    opts.push({ id: 'custom' });
    opts.forEach(function (o) {
      box.appendChild(el('button', { type: 'button', dataset: { v: o.id }, 'aria-pressed': cur === o.id ? 'true' : 'false', onclick: function () {
        st.pick[st.stateId] = o.id; save(); renderVariants(); refreshOut(); queueHist(0);
        if (o.id === 'custom') $('#custom-f').focus();
      } }, el('span', { text: t('v_' + o.id) }), o.f ? el('small', null, num(nf(o.f, 2)), ' ' + uname('sqft')) : null));
    });
    var c = st.custom[st.stateId] || { v: '', u: 'sqft' };
    $('#custom-row').hidden = cur !== 'custom';
    $('#custom-lbl').textContent = t('custom_label', { u: uname(cu) });
    if (document.activeElement !== $('#custom-f')) $('#custom-f').value = c.v || '';
    var cs = $('#custom-u'); cs.innerHTML = '';
    ['sqft', 'sqyd', 'sqm'].forEach(function (id) { cs.appendChild(el('option', { value: id, text: uname(id) })); });
    cs.value = c.u || 'sqft';
  }
  var convSig = '', cur = null;
  function renderConvert() {
    var inf = info();
    var sig = EDU.lang + '|' + st.stateId + '|' + inf.rows.map(function (r) { return r.id; }).join(',');
    if (sig !== convSig) { convSig = sig; st.unit = fillUnitSelect($('#unit'), inf, st.unit, inf.st.def); }
    if (!inf.by[st.unit]) st.unit = fillUnitSelect($('#unit'), inf, inf.st.def, 'sqft');
    if (document.activeElement !== $('#val')) $('#val').value = st.val;
    var p = C.parseNum(st.val);
    $('#err').textContent = p.ok || p.err === 'empty' ? '' : t('err_' + p.err);
    $('#val').setAttribute('aria-invalid', p.ok ? 'false' : 'true');
    var hint = $('#custom-hint');
    hint.textContent = inf.ownBad ? t('custom_bad', { u: uname(inf.cu) }) : t('custom_hint');
    hint.className = inf.ownBad ? 'la-err' : 'la-note';
    var fromR = inf.by[st.unit], sq = p.ok ? p.v * fromR.f : null;
    cur = { sq: sq, v: p.ok ? p.v : null, r: fromR, inf: inf };
    buildTable($('#conv-table'), sq, inf, st.unit, false);

    /* headline */
    var hf = $('#headline-from'); hf.innerHTML = '';
    hf.appendChild(tn('hl_from', { v: num(p.ok ? show(p.v, st.more) : '–'), u: unameTag(fromR, p.v) }));
    var target = W ? (st.unit === W.base ? W.base2 : W.base) : st.unit === 'sqft' ? 'sqyd' : 'sqft';
    var hl = $('#headline'); hl.innerHTML = ''; hl.dataset.sqft = sq === null ? '' : String(sq);
    hl.appendChild(num(sq === null ? '–' : show(sq / inf.by[target].f, st.more)));
    hl.appendChild(document.createTextNode(' ')); hl.appendChild(el('small', { text: uname(target) }));
    var also = $('#headline-also'); also.innerHTML = '';
    if (sq !== null) {
      var ids = [];
      if (W) W.also.forEach(function (id) { if (id !== st.unit && id !== target && ids.length < 3) ids.push(id); });
      else {
      var loc = inf.st.main || (inf.st.units[0] && inf.st.units[0].id) || inf.st.pri[0];
      [loc, 'acre', 'sqm', 'hectare'].forEach(function (id) { if (id && inf.by[id] && id !== st.unit && id !== target && ids.indexOf(id) < 0 && ids.length < 3) ids.push(id); });
      }
      ids.forEach(function (id, i) { also.appendChild(document.createTextNode(i ? ' · ' : '= ')); also.appendChild(num(show(sq / inf.by[id].f, st.more))); also.appendChild(document.createTextNode(' ' + many(id, sq / inf.by[id].f))); });
    }
    var w = sq === null ? null : wordsFor(sq, inf);
    var wb = $('#words'); wb.innerHTML = ''; if (w) wb.appendChild(w.node);
    var how = $('#how'); how.innerHTML = '';
    var bs = W ? inf.by[W.base] : { id: 'sqft', f: 1 };
    if (sq !== null && sq > 0) how.appendChild(tn('how', { v: num(show(p.v, st.more)), u: many(st.unit, p.v), f: num(fx(fromR.f / bs.f)), sq: num(show(sq / bs.f, st.more)), sqft: uname(bs.id) }));
    /* how big is that */
    var sz = $('#size'); sz.innerHTML = '';
    if (sq > 0) D.COMPARE.forEach(function (c) {
      sz.appendChild(el('li', { dataset: { c: c.id } }, el('span', { class: 'ic', 'aria-hidden': 'true', text: c.icon }),
        el('span', null, el('b', null, tn('cmp_line', { n: num(small(sq / c.f)) })), el('span', { text: t('cmp_' + c.id) }))));
    });
    else sz.appendChild(el('li', { class: 'muted', text: t('size_empty') }));
    $('#more').checked = st.more;
  }
  function refreshOut() { renderConvert(); computePlot(); renderPrice(); }

  $('#state').addEventListener('change', function () {
    st.stateId = this.value; st.picked = true; save();
    renderVariants(); refreshOut(); queueHist(0);
  });
  $('#val').addEventListener('input', function () { st.val = this.value; save(); renderConvert(); queueHist(1500); });
  $('#unit').addEventListener('change', function () { st.unit = this.value; save(); renderConvert(); queueHist(0); });
  function customIn() {
    st.custom[st.stateId] = { v: $('#custom-f').value.slice(0, 40), u: $('#custom-u').value };
    save(); refreshOut(); queueHist(1500);
  }
  $('#custom-f').addEventListener('input', customIn);
  $('#custom-u').addEventListener('change', customIn);
  $('#more').addEventListener('change', function () { st.more = this.checked; save(); renderConvert(); computePlot(); });

  /* copy + share */
  function resultText() {
    if (!cur || cur.sq === null) return '';
    var inf = cur.inf, lines = [t('app_title') + (W ? '' : ' · ' + sname(inf.st.id)), show(cur.v, st.more) + ' ' + unameTag(cur.r, cur.v) + ' ='];
    inf.rows.forEach(function (r) { if (r.id !== cur.r.id) lines.push('• ' + show(cur.sq / r.f, st.more) + ' ' + many(r.id, cur.sq / r.f)); });
    var w = wordsFor(cur.sq, inf); if (w) lines.push(w.text);
    if (!W) lines.push(t('honest_short'));
    return lines.join('\n');
  }
  function shareUrl() {
    var q = W ? 'v=' + encodeURIComponent(st.val.trim()) + '&u=' + encodeURIComponent(st.unit) : 's=' + encodeURIComponent(st.stateId) + '&v=' + encodeURIComponent(st.val.trim()) + '&u=' + encodeURIComponent(st.unit) + '&p=' + encodeURIComponent(curPick());
    var c = st.custom[st.stateId];
    if (curPick() === 'custom' && c && c.v) q += '&c=' + encodeURIComponent(c.v) + '&cu=' + encodeURIComponent(c.u || 'sqft');
    return location.href.split('#')[0] + '#' + q;
  }
  $('#copy-btn').addEventListener('click', function () { var s = resultText(); if (!s) { EDU.toast(t('err_num')); return; } EDU.copy(s); });
  $('#share-btn').addEventListener('click', function () {
    var s = resultText(), url = shareUrl();
    if (!s) { EDU.toast(t('err_num')); return; }
    var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (navigator.share && touch) navigator.share({ title: t('app_title'), text: s, url: url }).catch(function () { });
    else EDU.copy(s + '\n' + url);
  });

  /* recent conversions */
  var histTimer = null;
  function queueHist(ms) { clearTimeout(histTimer); histTimer = setTimeout(addHist, ms); }
  function addHist() {
    if (!cur || cur.sq === null || !(cur.v > 0)) return;
    var p = curPick(), s0 = C.state(st.stateId);
    if (p === 'custom' && !cur.r.own) p = s0.main ? s0.variants[0].id : 'none';   // own value does not touch this unit
    var c = p === 'custom' ? st.custom[st.stateId] || null : null;
    var h = { s: st.stateId, v: st.val.trim(), u: st.unit, p: p, c: c ? { v: c.v, u: c.u } : null };
    var key = JSON.stringify(h);
    st.hist = [h].concat(st.hist.filter(function (x) { return JSON.stringify(x) !== key; })).slice(0, 8);
    save(); renderHist();
  }
  function renderHist() {
    var box = $('#history'), seen = {}; box.innerHTML = '';
    st.hist.forEach(function (h) {
      var inf = C.units(h.s, { pick: h.p, custom: h.c }), r = inf.by[h.u], p = C.parseNum(h.v);
      if (!r || !p.ok) return;
      var sq = p.v * r.f, target = W ? (h.u === W.base ? W.base2 : W.base) : h.u === 'sqft' ? 'sqyd' : 'sqft';
      var label = show(p.v) + unameTag(r) + h.s + show(sq);
      if (seen[label]) return; seen[label] = 1;
      box.appendChild(el('button', { type: 'button', class: 'chip', onclick: function () {
        st.stateId = h.s; st.picked = true; st.pick[h.s] = h.p; if (h.c) st.custom[h.s] = { v: h.c.v, u: h.c.u };
        st.val = h.v; st.unit = h.u; save();
        fillStates(); renderVariants(); convSig = ''; refreshOut();
        $('#val').focus();
      } }, num(show(p.v)), ' ' + unameTag(r, p.v) + (W ? '' : ' · ' + sname(h.s)) + ' → ', num(show(sq / inf.by[target].f)), ' ' + uname(target)));
    });
    if (!box.children.length) box.appendChild(el('p', { class: 'la-note', text: t('history_empty') }));
  }
  $('#hist-clear').addEventListener('click', function () { st.hist = []; save(); renderHist(); });

  /* ---------------- 2. plot area ---------------- */
  var plotRes = null;
  function lenShort() { return t('ls_' + st.plot.lu); }
  function plotUnit() { return W ? LEN_SQ[st.plot.lu] : 'sqft'; }                     // the area goes on to Price and Convert in this unit
  function lenOf(raw, lu) {
    if (W && EDU.region.k) raw = String(raw).replace(/^(\s*\d+),(\d{1,3}\s*\D*)$/, '$1.$2');                                                    // 3,5 m
    if (W) raw = String(raw).replace(/(\d+)[ -](\d+)\/(\d+)/, function (m, a, b, c) { return +c ? String(+a + b / c) : m; });                  // 12' 6 1/2" from a tape measure
    return C.parseLen(raw, lu);
  }
  function sideField(key, label, wide) {
    var inp = el('input', { id: 'p-' + key, class: 'num', type: 'text', inputmode: st.plot.lu === 'ft' ? 'text' : 'decimal', autocomplete: 'off', value: st.plot.v[key] });
    inp.addEventListener('input', function () { st.plot.v[key] = inp.value.slice(0, 40); save(); computePlot(); });
    return el('div', { class: 'field' + (wide ? ' wide' : '') }, el('label', { for: 'p-' + key, text: label + ' (' + lenShort() + ')' }), inp);
  }
  function renderPlotInputs() {
    var box = $('#plot-inputs'), P = st.plot; box.innerHTML = '';
    $$('#shape button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.s === P.shape ? 'true' : 'false'); });
    $$('#lenu button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.l === P.lu ? 'true' : 'false'); });
    $('#shape-hint').textContent = t('hint_' + P.shape) + (P.lu === 'ft' ? ' ' + t('ft_hint') : '');
    if (P.shape === 'rect') box.appendChild(el('div', { class: 'la-sides' }, sideField('len', t('in_len')), sideField('br', t('in_br'))));
    else if (P.shape === 'tri') box.appendChild(el('div', { class: 'la-sides' }, sideField('ta', t('side_n', { n: 1 })), sideField('tb', t('side_n', { n: 2 })), sideField('tc', t('side_n', { n: 3 }))));
    else if (P.shape === 'quad') box.appendChild(el('div', { class: 'la-sides' },
      sideField('ab', t('side_x', { x: 'AB' })), sideField('bc', t('side_x', { x: 'BC' })), sideField('cd', t('side_x', { x: 'CD' })), sideField('da', t('side_x', { x: 'DA' })),
      sideField('ac', t('diag_x', { x: 'AC' }), true)));
    else if (P.shape === 'ell') box.appendChild(el('div', { class: 'la-sides' }, sideField('ea', t('w_ell_a')), sideField('eb', t('w_ell_b')), sideField('ec', t('w_ell_c')), sideField('ed', t('w_ell_d'))));
    else if (P.shape === 'circle') box.appendChild(el('div', { class: 'la-sides' }, sideField('dia', t('w_dia'), true)));
    else if (P.shape === 'rooms') roomInputs(box);
    else {
      var list = el('div', { class: 'la-tris', id: 'tri-list' });
      P.many.forEach(function (row, i) {
        var cells = [0, 1, 2].map(function (j) {
          var id = 'm-' + i + '-' + j;
          var inp = el('input', { id: id, class: 'num', type: 'text', inputmode: P.lu === 'ft' ? 'text' : 'decimal', autocomplete: 'off', value: row[j] });
          inp.addEventListener('input', function () { row[j] = inp.value.slice(0, 40); save(); computePlot(); });
          return el('div', { class: 'field' }, el('label', { for: id, class: 'tiny muted', text: t('side_n', { n: j + 1 }) }), inp);
        });
        list.appendChild(el('div', { class: 'la-tri', dataset: { i: String(i) } }, el('span', { class: 'n', text: '△' + (i + 1) }), cells,
          el('button', { type: 'button', class: 'btn btn-ghost del', 'aria-label': t('del_tri', { n: i + 1 }), title: t('del_tri', { n: i + 1 }), disabled: P.many.length <= 1, onclick: function () {
            P.many.splice(i, 1); save(); renderPlotInputs(); computePlot();
          } }, '✕')));
      });
      box.appendChild(list);
      box.appendChild(el('div', { class: 'row', style: { marginTop: '10px' } }, el('button', { type: 'button', class: 'btn btn-sm', id: 'add-tri', disabled: P.many.length >= 20, onclick: function () {
        P.many.push(['', '', '']); save(); renderPlotInputs(); computePlot();
        var ins = $$('#tri-list input'); if (ins.length) ins[ins.length - 3].focus();
      } }, '＋ ', t('add_tri'))));
    }
  }
  /* abroad: rooms added together, each with a name, a length and a width */
  function roomName(i) { return st.plot.rooms[i][0].trim() || t('w_room', { n: i + 1 }); }
  function roomInputs(box) {
    var P = st.plot, list = el('div', { class: 'la-tris', id: 'room-list' });
    P.rooms.forEach(function (row, i) {
      list.appendChild(el('div', { class: 'la-room', dataset: { i: String(i) } }, [0, 1, 2].map(function (j) {
        var id = 'r-' + i + '-' + j;
        var inp = el('input', { id: id, class: j ? 'num' : 'no-i18n', type: 'text', inputmode: !j || P.lu === 'ft' ? 'text' : 'decimal', autocomplete: 'off', maxlength: '40', value: row[j], placeholder: j ? null : t('w_room', { n: i + 1 }) });
        inp.addEventListener('input', function () { row[j] = inp.value.slice(0, 40); save(); computePlot(); });
        return el('div', { class: 'field' }, el('label', { for: id, class: 'tiny muted', text: j ? t(j === 1 ? 'in_len' : 'in_br') + ' (' + lenShort() + ')' : t('w_room_name') }), inp);
      }), el('button', { type: 'button', class: 'btn btn-ghost del', 'aria-label': t('w_del_room', { n: roomName(i) }), title: t('w_del_room', { n: roomName(i) }), disabled: P.rooms.length <= 1, onclick: function () {
        P.rooms.splice(i, 1); save(); renderPlotInputs(); computePlot();
      } }, '✕')));
    });
    box.appendChild(list);
    box.appendChild(el('div', { class: 'row', style: { marginTop: '10px' } }, el('button', { type: 'button', class: 'btn btn-sm', id: 'add-room', disabled: P.rooms.length >= 30, onclick: function () {
      P.rooms.push(['', '', '']); save(); renderPlotInputs(); computePlot(); $('#r-' + (P.rooms.length - 1) + '-1').focus();
    } }, '＋ ', t('w_add_room'))));
  }
  $('#shape').addEventListener('click', function (e) { var b = e.target.closest('button[data-s]'); if (!b) return; st.plot.shape = b.dataset.s; save(); renderPlotInputs(); computePlot(); });
  var typed = {};
  $('#lenu').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-l]'); if (!b || b.dataset.l === st.plot.lu) return;
    var from = st.plot.lu, to = b.dataset.l, k = LEN_F[from] / LEN_F[to];
    function conv(s) { var r = lenOf(s, from); return r.ok ? String(Math.round(r.v * k * 100) / 100) : s; }
    var next = {};
    if (W) conv = function (s) {                                                   // from what was typed first: feet → yards → feet gives 40 again, not 39.99
      var o = typed[s] || { s: s, u: from }, r = lenOf(o.s, o.u), v = o.u === to ? o.s : r.ok ? String(Math.round(r.v * LEN_F[o.u] / LEN_F[to] * 100) / 100) : s;
      if (r.ok) next[v] = o; return v;
    };
    Object.keys(st.plot.v).forEach(function (key) { st.plot.v[key] = conv(st.plot.v[key]); });
    st.plot.many = st.plot.many.map(function (r) { return r.map(conv); });
    if (W) st.plot.rooms = st.plot.rooms.map(function (r) { return [r[0], conv(r[1]), conv(r[2])]; });
    typed = next; st.plot.lu = to; save(); renderPlotInputs(); computePlot();
  });

  function computePlot() {
    var P = st.plot, lu = P.lu, ls = lenShort(), sqU = LEN_SQ[lu];
    var steps = [], err = '', area = null, perim = null, perimParts = null, draw = null, bad = [];
    function L(key, raw) {
      var r = lenOf(raw, lu);
      if (!r.ok) { bad.push(key); return null; }
      if (r.fi) steps.push(tn('st_fi', { x: num(raw.trim()), f: num(nf(r.fi.f, 2)), i: num(nf(r.fi.i, 2)), y: num(nf(r.v, 4)), u: ls }));
      return r.v;
    }
    function d2(x) { return num(nf(x, 2)); }
    function triStep(name, a, b, c, h) { steps.push(tn('st_tri', { n: name, a: d2(a), b: d2(b), c: d2(c), s: d2(h.s), area: d2(h.area), u: uname(sqU) })); }
    function triErr(name, h) { return t('err_tri', { n: name, a: nf(h.x, 2), b: nf(h.y, 2), s: nf(h.x + h.y, 2), c: nf(h.z, 2) }); }
    if (P.shape === 'rect') {
      var l = L('len', P.v.len), b = L('br', P.v.br);
      if (l !== null && b !== null) {
        area = l * b; perimParts = [l, b, l, b]; perim = 2 * (l + b);
        steps.push(tn('st_rect', { l: d2(l), b: d2(b), a: d2(area), u: uname(sqU) }));
        draw = { type: 'rect', l: l, b: b };
      }
    } else if (P.shape === 'tri') {
      var a1 = L('ta', P.v.ta), b1 = L('tb', P.v.tb), c1 = L('tc', P.v.tc);
      if (a1 !== null && b1 !== null && c1 !== null) {
        var h = C.heron(a1, b1, c1);
        if (!h.ok) err = triErr('1', h);
        else {
          area = h.area; perimParts = [a1, b1, c1]; perim = a1 + b1 + c1;
          steps.push(document.createTextNode(t('st_heron_intro')));
          steps.push(tn('st_s', { a: d2(a1), b: d2(b1), c: d2(c1), s: d2(h.s) }));
          steps.push(tn('st_heron', { p: d2(h.p), a: d2(h.area), u: uname(sqU) }));
          draw = { type: 'tri', s: [a1, b1, c1] };
        }
      }
    } else if (P.shape === 'quad') {
      var ab = L('ab', P.v.ab), bc = L('bc', P.v.bc), cd = L('cd', P.v.cd), da = L('da', P.v.da), ac = L('ac', P.v.ac);
      if ([ab, bc, cd, da, ac].every(function (x) { return x !== null; })) {
        var h1 = C.heron(ab, bc, ac), h2 = C.heron(cd, da, ac);
        if (!h1.ok) err = triErr('ABC', h1);
        else if (!h2.ok) err = triErr('ACD', h2);
        else {
          steps.push(document.createTextNode(t('st_quad')));
          triStep('ABC', ab, bc, ac, h1); triStep('ACD', cd, da, ac, h2);
          area = h1.area + h2.area; perimParts = [ab, bc, cd, da]; perim = ab + bc + cd + da;
          steps.push(tn('st_sum', { parts: num(nf(h1.area, 2) + ' + ' + nf(h2.area, 2)), a: d2(area), u: uname(sqU) }));
          draw = { type: 'quad', ab: ab, bc: bc, cd: cd, da: da, ac: ac };
        }
      }
    } else if (P.shape === 'ell') {
      var ea = L('ea', P.v.ea), eb = L('eb', P.v.eb), ec = L('ec', P.v.ec), ed = L('ed', P.v.ed);
      if ([ea, eb, ec, ed].every(function (x) { return x !== null; })) {
        if (ec >= ea || ed >= eb) err = t('w_err_ell');
        else {
          area = ea * eb - ec * ed; perimParts = [ea, eb - ed, ec, ed, ea - ec, eb]; perim = 2 * (ea + eb);
          steps.push(tn('w_st_ell', { a: d2(ea), b: d2(eb), c: d2(ec), d: d2(ed), r: d2(area), u: uname(sqU) }));
          draw = { type: 'ell', a: ea, b: eb, c: ec, d: ed };
        }
      }
    } else if (P.shape === 'circle') {
      var dia = L('dia', P.v.dia);
      if (dia !== null) {
        area = Math.PI * dia * dia / 4; perim = Math.PI * dia;
        steps.push(tn('w_st_circle', { r: d2(dia / 2), a: d2(area), u: uname(sqU) }));
        steps.push(tn('w_st_round', { d: d2(dia), p: d2(perim), u: ls }));
        draw = { type: 'circle', d: dia };
      }
    } else if (P.shape === 'rooms') {
      var got = [];
      P.rooms.forEach(function (row, i) {
        if (!row[1].trim() && !row[2].trim()) return;                              // a line still empty
        var rl = L('r-' + i + '-1', row[1]), rb = L('r-' + i + '-2', row[2]);
        if (rl === null || rb === null) return;
        steps.push(tn('w_st_room', { n: roomName(i), l: d2(rl), b: d2(rb), a: d2(rl * rb), u: uname(sqU) }));
        got.push({ n: roomName(i), l: rl, b: rb });
      });
      if (!bad.length && got.length) {
        area = got.reduce(function (x, r) { return x + r.l * r.b; }, 0); perim = got.reduce(function (x, r) { return x + 2 * (r.l + r.b); }, 0);
        if (got.length > 1) steps.push(tn('st_sum', { parts: num(got.map(function (r) { return nf(r.l * r.b, 2); }).join(' + ')), a: d2(area), u: uname(sqU) }));
        draw = { type: 'rooms', rooms: got };
      }
    } else {
      var tris = [], areas = [];
      P.many.forEach(function (row, i) {
        if (err) return;
        var s = row.map(function (x, j) { return L('m-' + i + '-' + j, x); });
        if (s.some(function (x) { return x === null; })) return;
        var hh = C.heron(s[0], s[1], s[2]);
        if (!hh.ok) { err = triErr(String(i + 1), hh); return; }
        triStep(String(i + 1), s[0], s[1], s[2], hh); tris.push(s); areas.push(hh.area);
      });
      if (!err && !bad.length && tris.length) {
        area = areas.reduce(function (x, y) { return x + y; }, 0);
        if (areas.length > 1) steps.push(tn('st_sum', { parts: num(areas.map(function (x) { return nf(x, 2); }).join(' + ')), a: d2(area), u: uname(sqU) }));
        draw = { type: 'many', tris: tris };
      }
    }
    if (bad.length && !err) err = t('err_side');
    $$('#plot-inputs input').forEach(function (i) { i.setAttribute('aria-invalid', bad.indexOf(i.id.replace(/^p-/, '')) >= 0 ? 'true' : 'false'); });
    if (err) { area = null; perim = null; draw = null; }
    var sq = area === null ? null : area * LEN_F[lu] * LEN_F[lu];
    if (sq !== null && (W ? lu === 'yd' : lu !== 'ft')) steps.push(tn('st_sqft', { a: d2(area), u: uname(sqU), f: num(fx(LEN_F[lu] * LEN_F[lu])), s: d2(sq), sqft: uname('sqft') }));
    if (perim !== null && perimParts) steps.push(tn('st_perim', { parts: num(perimParts.map(function (x) { return nf(x, 2); }).join(' + ')), p: d2(perim), u: ls }));
    $('#plot-err').textContent = err;
    var inf = info();
    plotRes = { sq: sq, perim: perim, draw: draw };
    if (W) plotOut(area, sq, inf);
    var pa = $('#plot-area'); pa.innerHTML = ''; pa.dataset.sqft = sq === null ? '' : String(sq);
    var u1 = plotUnit(), u2 = W && lu !== 'm' ? 'sqm' : 'sqft';
    pa.appendChild(num(sq === null ? '–' : show(sq / inf.by[u1].f, st.more))); pa.appendChild(document.createTextNode(' ' + uname(u1)));
    if (W && sq !== null) { pa.appendChild(document.createTextNode(' = ')); pa.appendChild(num(show(sq / inf.by[u2].f, st.more))); pa.appendChild(document.createTextNode(' ' + uname(u2))); }
    else if (sq !== null && lu !== 'ft') { pa.appendChild(document.createTextNode(' = ')); pa.appendChild(num(show(area, st.more))); pa.appendChild(document.createTextNode(' ' + uname(sqU))); }
    var pp = $('#plot-perim'); pp.innerHTML = ''; pp.dataset.v = perim === null ? '' : String(perim);
    if (P.shape === 'many') pp.appendChild(document.createTextNode('–'));
    else {
      pp.appendChild(num(perim === null ? '–' : nf(perim, 2))); pp.appendChild(document.createTextNode(' ' + ls));
      if (perim !== null && lu !== 'm') { pp.appendChild(document.createTextNode(' = ')); pp.appendChild(num(nf(perim * LEN_F[lu] * 0.3048, 2))); pp.appendChild(document.createTextNode(' ' + t('ls_m'))); }
    }
    $('#perim-note').textContent = t(P.shape === 'many' ? 'perim_many' : P.shape === 'rooms' ? 'w_perim_rooms' : 'perim_note');
    var w = sq ? wordsFor(sq, inf) : null, wb = $('#plot-words'); wb.innerHTML = ''; if (w) wb.appendChild(w.node);
    var ol = $('#plot-steps'); ol.innerHTML = '';
    steps.forEach(function (s) { ol.appendChild(el('li', null, s)); });
    if (!steps.length) ol.appendChild(el('li', { class: 'muted', text: t('steps_empty') }));
    buildTable($('#plot-table'), sq, inf, null, false);
    $('#draw-note').textContent = draw ? t(draw.type === 'many' || draw.type === 'rooms' ? 'drawn_sep' : 'draw_note') : '';
    drawPlot();
  }

  /* abroad, under the result: the area as land, and a few percent more for cutting when somebody buys flooring or turf */
  var wBox = null;
  function plotOut(area, sq, inf) {
    if (!wBox) {
      wBox = { land: el('dd', { id: 'w-land' }), extra: el('input', { id: 'w-extra', class: 'num', type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: '6', value: st.plot.extra }), out: el('p', { class: 'la-words', id: 'w-extra-out' }) };
      wBox.row = $('#plot-area').parentNode.parentNode.appendChild(el('div', null, el('dt', { i18n: 'w_land' }), wBox.land));
      wBox.field = el('div', { class: 'la-extra' }, el('label', { for: 'w-extra', i18n: 'w_extra' }), wBox.extra);
      wBox.extra.addEventListener('input', function () { st.plot.extra = wBox.extra.value.slice(0, 6); save(); computePlot(); });
      var tools = $('#plot-to-price').parentNode;
      tools.parentNode.insertBefore(wBox.field, tools); tools.parentNode.insertBefore(wBox.out, tools);
      tools.appendChild(el('button', { type: 'button', class: 'btn btn-sm', id: 'w-copy', onclick: function () {
        if (plotRes.sq === null) { EDU.toast(t('err_side')); return; }
        EDU.copy([t('app_title')].concat($$('#plot-steps li').map(function (x) { return x.textContent; }), [t('area_res') + ': ' + $('#plot-area').textContent, wBox.out.textContent]).filter(Boolean).join('\n'));
      } }, '📋 ', el('span', { i18n: 'copy' })));
      EDU.apply(tools.parentNode);
    }
    wBox.row.hidden = st.plot.shape === 'rooms'; wBox.land.innerHTML = '';
    if (sq === null) wBox.land.textContent = '–';
    else (W.feet ? ['acre', 'hectare'] : ['hectare', 'acre']).forEach(function (id, i) { var v = sq / inf.by[id].f; if (i) wBox.land.appendChild(document.createTextNode(' = ')); wBox.land.appendChild(num(show(v, st.more))); wBox.land.appendChild(document.createTextNode(' ' + many(id, v))); });
    var p = C.parseNum(st.plot.extra), on = st.plot.shape !== 'quad' && st.plot.shape !== 'many';
    wBox.field.hidden = !on; wBox.out.innerHTML = '';
    wBox.extra.setAttribute('aria-invalid', String(on && !p.ok && p.err !== 'empty'));
    if (on && area !== null && p.ok && p.v > 0) wBox.out.appendChild(tn('w_with', { p: num(nf(p.v, 2)), a: num(show(area * (1 + p.v / 100), st.more)), u: uname(plotUnit()) }));
  }

  /* canvas: the plot roughly to scale, theme-aware */
  function drawPlot() {
    var cv = $('#plot-canvas'), w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    var dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    var col = { text: EDU.css('--text') || '#222', muted: EDU.css('--muted') || '#666', line: EDU.css('--primary') || '#36c', fill: EDU.css('--primary-soft') || '#def', acc: EDU.css('--accent') || '#c60' };
    if (onPaper) col = { text: '#111', muted: '#555', line: '#111', fill: '#f2f2f2', acc: '#555' };
    var d = plotRes && plotRes.draw, ls = lenShort();
    g.font = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
    if (!d) { g.fillStyle = col.muted; g.fillText(t('draw_empty'), w / 2, h / 2); cv.setAttribute('aria-label', t('canvas_label')); return; }
    var polys = [], dashed = [], vlabels = [], plabels = [], big = 0, shapes = null;
    function tri(base, s, sign) {   // s = [side1 base, side2, side3]
      var P0 = base, P1 = [base[0] + s[0], base[1]], P2 = C.apex(P0, P1, s[2], s[1], sign);
      return [P0, P1, P2];
    }
    if (d.type === 'rect') polys.push({ pts: [[0, 0], [d.l, 0], [d.l, d.b], [0, d.b]], sides: [d.l, d.b, d.l, d.b], show: [true, true, false, false] });
    else if (d.type === 'tri') polys.push({ pts: tri([0, 0], d.s, 1), sides: d.s, show: [true, true, true] });
    else if (d.type === 'quad') {
      var A = [0, 0], Cc = [d.ac, 0], B = C.apex(A, Cc, d.ab, d.bc, 1), Dd = C.apex(A, Cc, d.da, d.cd, -1);
      polys.push({ pts: [A, B, Cc, Dd], sides: [d.ab, d.bc, d.cd, d.da], show: [true, true, true, true] });
      dashed.push([A, Cc, d.ac]);
      vlabels = [[A, 'A'], [B, 'B'], [Cc, 'C'], [Dd, 'D']];
    } else if (d.type === 'ell') {
      polys.push({ pts: [[0, 0], [d.a, 0], [d.a, d.b - d.d], [d.a - d.c, d.b - d.d], [d.a - d.c, d.b], [0, d.b]], sides: [d.a, d.b - d.d, d.c, d.d, d.a - d.c, d.b], show: [true, false, true, true, false, true] });
    } else if (d.type === 'circle') {
      var ring = []; for (var q0 = 0; q0 < 72; q0++) ring.push([Math.cos(q0 * Math.PI / 36) * d.d / 2, Math.sin(q0 * Math.PI / 36) * d.d / 2]);
      polys.push({ pts: ring, sides: [], show: [] }); dashed.push([ring[36], ring[0], d.d]);
    } else if (d.type === 'rooms') {
      shapes = d.rooms.map(function (r) {
        var a = Math.max(r.l, r.b), b = Math.min(r.l, r.b); big = Math.max(big, a);
        return { p: [[0, 0], [a, 0], [a, b], [0, b]], s: [a, b, a, b], w: a, h: b, show: [true, false, false, true], lab: r.n };
      });
    } else {
      /* each piece with its longest side as the base, then wrap the pieces into the rows that give the biggest drawing */
      shapes = d.tris.map(function (s) {
        big = Math.max(big, s[0], s[1], s[2]);
        var o = s.slice().sort(function (a, b) { return b - a; });           // longest side first = flat base
        var p = tri([0, 0], [o[0], o[1], o[2]], 1);
        var xs = p.map(function (q) { return q[0]; }), ys = p.map(function (q) { return q[1]; });
        var mx = Math.min.apply(null, xs);
        return { p: p.map(function (q) { return [q[0] - mx, q[1]]; }), s: [o[0], o[1], o[2]], w: Math.max.apply(null, xs) - mx, h: Math.max.apply(null, ys), show: [true, true, true] };
      });
    }
    if (shapes) {
      var gap = big * (W ? 0.42 : 0.18), best = null;
      for (var per = 1; per <= shapes.length; per++) {
        var rowsW = [], rowsH = [];
        shapes.forEach(function (sh, i) { var r = Math.floor(i / per); rowsW[r] = (rowsW[r] || -gap) + sh.w + gap; rowsH[r] = Math.max(rowsH[r] || 0, sh.h); });
        var TW = Math.max.apply(null, rowsW), TH = rowsH.reduce(function (a, b) { return a + b; }, 0) + gap * (rowsH.length - 1);
        var scl = Math.min((w - 88) / TW, (h - 88) / TH);
        if (!best || scl > best.scl) best = { per: per, scl: scl, rowsH: rowsH };
      }
      var yTop = 0, xCur = 0;
      shapes.forEach(function (sh, i) {
        var r = Math.floor(i / best.per);
        if (i % best.per === 0) { xCur = 0; yTop = r === 0 ? 0 : yTop - best.rowsH[r - 1] - gap; }
        var base = yTop - best.rowsH[r];
        var p = sh.p.map(function (q) { return [q[0] + xCur, q[1] + base]; });
        polys.push({ pts: p, sides: sh.s, show: sh.show });
        if (sh.lab) plabels.push([[xCur + sh.w / 2, base + sh.h / 2], sh.lab, sh.w, String(i + 1)]);
        else plabels.push([[(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3], '△' + (i + 1)]);
        xCur += sh.w + gap;
      });
    }
    var all = []; polys.forEach(function (p) { all = all.concat(p.pts); });
    var x0 = Math.min.apply(null, all.map(function (q) { return q[0]; })), x1 = Math.max.apply(null, all.map(function (q) { return q[0]; }));
    var y0 = Math.min.apply(null, all.map(function (q) { return q[1]; })), y1 = Math.max.apply(null, all.map(function (q) { return q[1]; }));
    var pad = 44, sc = Math.min((w - 2 * pad) / Math.max(x1 - x0, 1e-9), (h - 2 * pad) / Math.max(y1 - y0, 1e-9));
    var ox = (w - (x1 - x0) * sc) / 2 - x0 * sc, oy = (h + (y1 - y0) * sc) / 2 + y0 * sc;
    function S(q) { return [ox + q[0] * sc, oy - q[1] * sc]; }
    polys.forEach(function (p) {
      var sp = p.pts.map(S);
      g.beginPath(); sp.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath();
      g.globalAlpha = 0.75; g.fillStyle = col.fill; g.fill(); g.globalAlpha = 1;
      g.lineWidth = 2.5; g.strokeStyle = col.line; g.stroke();
      var cx = sp.reduce(function (s, q) { return s + q[0]; }, 0) / sp.length, cy = sp.reduce(function (s, q) { return s + q[1]; }, 0) / sp.length;
      g.fillStyle = col.text;
      sp.forEach(function (q, i) {
        if (!p.show[i]) return;
        var r = sp[(i + 1) % sp.length], mx = (q[0] + r[0]) / 2, my = (q[1] + r[1]) / 2;
        var dx = r[0] - q[0], dy = r[1] - q[1], len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len;
        if (nx * (mx - cx) + ny * (my - cy) < 0) { nx = -nx; ny = -ny; }
        var lab = nf(p.sides[i], 2) + ' ' + ls;
        if (len < g.measureText(lab).width * 1.05 && polys.length > 1) return;   // no room along this side
        g.fillText(lab, mx + nx * (W ? 9 + g.measureText(lab).width / 2 : 15), my + ny * 13);
      });
    });
    dashed.forEach(function (dl) {
      var a = S(dl[0]), b = S(dl[1]);
      g.setLineDash([6, 5]); g.strokeStyle = col.acc; g.lineWidth = 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]);
      g.fillStyle = col.acc; g.fillText(nf(dl[2], 2) + ' ' + ls, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 10);
    });
    g.font = '800 15px system-ui, -apple-system, "Segoe UI", sans-serif';
    var allS = all.map(S), mcx = allS.reduce(function (s, q) { return s + q[0]; }, 0) / allS.length, mcy = allS.reduce(function (s, q) { return s + q[1]; }, 0) / allS.length;
    vlabels.forEach(function (v) {
      var q = S(v[0]), dx = q[0] - mcx, dy = q[1] - mcy, l = Math.sqrt(dx * dx + dy * dy) || 1;
      g.fillStyle = col.line; g.fillText(v[1], q[0] + dx / l * 16, q[1] + dy / l * 16);
    });
    if (d.type === 'rooms') g.font = '700 13px system-ui, -apple-system, "Segoe UI", sans-serif';
    plabels.forEach(function (v) { var q = S(v[0]); g.fillStyle = col.text; g.fillText(v[2] && g.measureText(v[1]).width > v[2] * sc - 5 ? v[3] : v[1], q[0], q[1]); });
    cv.setAttribute('aria-label', t('canvas_label') + ': ' + (plotRes.sq !== null ? show(plotRes.sq / C.STD_BY[plotUnit()].f) + ' ' + uname(plotUnit()) : ''));
  }
  var rsz = null, onPaper = false;
  if (W) ['beforeprint', 'afterprint'].forEach(function (e, i) { window.addEventListener(e, function () { onPaper = !i; drawPlot(); }); });       // dark lines on white paper
  window.addEventListener('resize', function () { clearTimeout(rsz); rsz = setTimeout(drawPlot, 120); });
  EDU.onTheme(function () { setTimeout(drawPlot, 30); });
  $('#plot-to-price').addEventListener('click', function () {
    if (!plotRes || plotRes.sq === null) { EDU.toast(t('err_side')); return; }
    st.price.area = plain(plotRes.sq / C.STD_BY[plotUnit()].f); st.price.au = plotUnit(); save(); priceSig = ''; renderPrice(); showTab('price');
  });
  $('#plot-to-conv').addEventListener('click', function () {
    if (!plotRes || plotRes.sq === null) { EDU.toast(t('err_side')); return; }
    st.val = plain(plotRes.sq / C.STD_BY[plotUnit()].f); st.unit = plotUnit(); save(); renderConvert(); showTab('convert'); queueHist(0);
  });

  /* ---------------- 3. price ---------------- */
  var priceSig = '';
  var PRICE_IN = { 'pr-area': 'area', 'pr-rate': 'rate', 'ca-area': 'aA', 'ca-price': 'pA', 'cb-area': 'aB', 'cb-price': 'pB' };
  var PRICE_SEL = { 'pr-area-u': 'au', 'pr-rate-u': 'ru', 'ca-u': 'uA', 'cb-u': 'uB' };
  function renderPrice() {
    var inf = info(), P = st.price;
    var sig = EDU.lang + '|' + st.stateId + '|' + inf.rows.map(function (r) { return r.id; }).join(',');
    Object.keys(PRICE_SEL).forEach(function (id) {
      var k = PRICE_SEL[id];
      if (sig !== priceSig || !inf.by[P[k]]) P[k] = fillUnitSelect($('#' + id), inf, P[k], 'sqft');
    });
    priceSig = sig;
    Object.keys(PRICE_IN).forEach(function (id) { if (document.activeElement !== $('#' + id)) $('#' + id).value = P[PRICE_IN[id]]; });
    computePrice();
  }
  function computePrice() {
    var inf = info(), P = st.price;
    var a = C.parseNum(P.area), r = C.parseNum(P.rate), ua = inf.by[P.au] || inf.by.sqft, ur = inf.by[P.ru] || inf.by.sqft;
    var e = !a.ok && a.err !== 'empty' ? t('err_' + a.err) : (!r.ok && r.err !== 'empty' ? t('err_' + r.err) : '');
    $('#pr-err').textContent = e;
    var rateSq = r.ok ? r.v / ur.f : null, sq = a.ok ? a.v * ua.f : null;
    var total = rateSq !== null && sq !== null ? sq * rateSq : null;
    var tot = $('#pr-total'); tot.innerHTML = ''; tot.dataset.total = total === null ? '' : String(total);
    tot.appendChild(num(total === null ? '–' : rs(total)));
    $('#pr-words').textContent = total === null ? '' : inWords(total);
    var pc = $('#pr-calc'); pc.innerHTML = '';
    if (W && total !== null) pc.appendChild(tn(ua.id === ur.id ? 'w_calc_same' : 'w_calc', { a: num(show(a.v)), au: many(ua.id, a.v), x: num(show(sq / ur.f)), ru: many(ur.id, sq / ur.f), r: num(rs(r.v)), t: num(rs(total)) }));
    else if (total !== null) pc.appendChild(tn('pr_calc', { a: num(show(a.v)), au: uname(ua.id), sq: num(show(sq)), sqft: uname('sqft'), r: num(rs(r.v)), ru: uname(ur.id), rsq: num(rs(rateSq)), t: num(rs(total)) }));
    var rf = $('#pr-rates-for'); rf.innerHTML = '';
    if (rateSq !== null) rf.appendChild(tn('pr_rates_for', { r: num(rs(r.v)), u: uname(ur.id) }));
    buildTable($('#pr-rates'), rateSq, inf, ur.id, true);
    /* compare two plots */
    function one(av, u, pv) {
      var x = C.parseNum(av), p = C.parseNum(pv), f = (inf.by[u] || inf.by.sqft).f;
      if (!x.ok || !p.ok || !(x.v > 0)) return null;
      return { sq: x.v * f, price: p.v, rate: p.v / (x.v * f) };
    }
    var A = one(P.aA, P.uA, P.pA), B = one(P.aB, P.uB, P.pB), out = $('#cmp-out'); out.innerHTML = ''; out.dataset.cheaper = '';
    if (!A || !B) { out.appendChild(el('p', { class: 'la-note', text: t('pr_fill') })); return; }
    var kv = el('dl', { class: 'la-kv' }), b1 = inf.by[W ? W.base : 'sqft'], b2 = inf.by[W ? W.base2 : 'sqyd'];
    [['plot_a', A], ['plot_b', B]].forEach(function (x) {
      kv.appendChild(el('div', null, el('dt', { text: t(x[0]) }), el('dd', null, tn('pr_each', { r: num(rs(x[1].rate * b1.f)), sqft: uname(b1.id), g: num(rs(x[1].rate * b2.f)), gaj: W ? uname(b2.id) : t('ls_yd'), a: num(show(x[1].sq / b1.f)) }))));
    });
    out.appendChild(kv);
    var hi = Math.max(A.rate, B.rate), lo = Math.min(A.rate, B.rate);
    if (hi === 0 || (hi - lo) / hi < 1e-9) { out.dataset.cheaper = 'same'; out.appendChild(el('p', { class: 'la-win', style: { marginTop: '8px' }, text: t('pr_same', { u: uname(b1.id) }) })); }
    else {
      var win = A.rate < B.rate ? 'a' : 'b';
      out.dataset.cheaper = win;
      out.appendChild(el('p', { class: 'la-win', style: { marginTop: '8px' } }, tn('pr_cheaper', { p: t('plot_' + win), pct: num(nf((hi - lo) / hi * 100, 1)), u: uname(b1.id) })));
    }
    if (Math.abs(A.sq - B.sq) > 1e-9 * Math.max(A.sq, B.sq)) {
      var big = A.sq > B.sq ? 'a' : 'b';
      out.appendChild(el('p', { class: 'la-note' }, tn('pr_bigger', { p: t('plot_' + big), d: num(show(Math.abs(A.sq - B.sq) / b1.f)), u: uname(b1.id) })));
    }
  }
  Object.keys(PRICE_IN).forEach(function (id) { $('#' + id).addEventListener('input', function () { st.price[PRICE_IN[id]] = this.value.slice(0, 40); save(); computePrice(); }); });
  Object.keys(PRICE_SEL).forEach(function (id) { $('#' + id).addEventListener('change', function () { st.price[PRICE_SEL[id]] = this.value; save(); computePrice(); }); });
  $('#pr-from-conv').addEventListener('click', function () {
    if (!cur || cur.sq === null) { EDU.toast(t('err_num')); return; }
    st.price.area = st.val.trim(); st.price.au = st.unit; save(); priceSig = ''; renderPrice();
  });
  $('#pr-from-plot').addEventListener('click', function () {
    if (!plotRes || plotRes.sq === null) { EDU.toast(t('err_side')); return; }
    st.price.area = plain(plotRes.sq / C.STD_BY[plotUnit()].f); st.price.au = plotUnit(); save(); priceSig = ''; renderPrice();
  });

  /* ---------------- print + reset ---------------- */
  $('#print-btn').addEventListener('click', function () { window.print(); });
  $('#reset-btn').addEventListener('click', function () {
    if (!confirm(t('confirm_reset'))) return;
    store.remove(KEY);
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    location.reload();
  });

  /* ---------------- render all ---------------- */
  function renderAll() {
    if (!st.picked && defState() !== st.stateId) { st.stateId = defState(); st.unit = ''; }
    fillStates(); renderVariants(); convSig = ''; renderConvert(); renderHist();
    renderPlotInputs(); computePlot();
    priceSig = ''; renderPrice();
    showTab(st.tab);
  }
  renderAll();
  EDU.onLang(renderAll);
})();
