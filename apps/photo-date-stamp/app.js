/* Photo with Date & Place Stamp: date, time, place and own words on photos, all on the device.
   The rule of this tool: every value keeps its source. What the file says ("photo"), what this device measured ("phone") and what
   somebody typed ("typed") stand in separate groups on the picture, each under its own caption, and the caption of typed words cannot be
   switched off. A date or place that the photo brings along cannot be replaced by a typed one. Nothing is looked up or sent anywhere. */
(function () {
  'use strict';
  var $ = EDU.$, $$ = EDU.$$, el = EDU.el, t = EDU.t, PM = window.PhotoMeta;
  var store = EDU.store('photo-date-stamp');
  var app = $('#app');

  EDU.init({ slug: 'photo-date-stamp', title: 'app_title', waKey: 'shell_wa_tool' });

  var MAX = 100, MAX_AREA = 50.5e6, PREV_MAX = 1400, SHARE_MAX = 10, SHARE_BYTES = 48 * 1048576, FRESH = 15 * 60000, NEAR = 60000;
  var UA = navigator.userAgent || '';
  var APPLE = /iP(hone|ad|od)/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  var ANDROID = /Android/.test(UA);
  var TOUCH = APPLE || ANDROID || !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  var PC = !TOUCH;                                             /* "measured by the computer" instead of "by the phone" */
  var CALM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------------------------------------------------------------- small helpers */
  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function partsOf(ms) { var d = new Date(ms); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), mi: d.getMinutes(), s: d.getSeconds() }; }
  function offsetOf(ms) { var n = -new Date(ms).getTimezoneOffset(), a = Math.abs(n); return (n < 0 ? '-' : '+') + p2(Math.floor(a / 60)) + ':' + p2(a % 60); }
  function wall(o) { return Date.UTC(o.y, o.m - 1, o.d, o.h || 0, o.mi || 0, o.s || 0); }     /* the time on the clock as one number, for comparing */
  function today() { var d = partsOf(Date.now()); return d.y + '-' + p2(d.m) + '-' + p2(d.d); }
  function toBlob(c, q) { return new Promise(function (res) { try { c.toBlob(res, 'image/jpeg', q); } catch (e) { res(null); } }); }
  function pause(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  function show(e, on) { (typeof e === 'string' ? $(e) : e).hidden = !on; }

  /* ---------------------------------------------------------------- settings: kept on this device, cleaned when read */
  var LIST = { pos: ['bottom', 'top', 'under'], size: ['s', 'm', 'l'], col: ['black', 'white', 'yellow', 'blue'], form: ['medium', 'long', 'num', 'iso'], tongue: ['page', 'en'] };
  function clean(r) {
    r = r && typeof r === 'object' && !Array.isArray(r) ? r : {};
    function txt(v, n) { return typeof v === 'string' ? v.replace(/\r/g, '').slice(0, n) : ''; }
    function one(k) { return LIST[k].indexOf(r[k]) >= 0 ? r[k] : LIST[k][k === 'size' ? 1 : 0]; }
    var w = r.show && typeof r.show === 'object' ? r.show : {};
    return {
      place: txt(r.place, 120).replace(/\n/g, ' '), day: txt(r.day, 10), used: typeof r.used === 'number' && isFinite(r.used) ? r.used : 0, lines: cut(txt(r.lines, 400)),
      pos: one('pos'), size: one('size'), col: one('col'), form: one('form'), tongue: one('tongue'), clock: r.clock === '12' || r.clock === '24' ? r.clock : '',
      show: { time: w.time !== false, zone: w.zone === true, pos: w.pos !== false, code: w.code !== false },
      logo: typeof r.logo === 'string' && /^data:image\/png;base64,/.test(r.logo) && r.logo.length < 400000 ? r.logo : '',
      camPlace: r.camPlace === true, plain: r.plain === true
    };
  }
  function cut(s) { return s.split('\n').slice(0, 8).join('\n'); }
  var S = clean(store.get('s', {}));
  function save() { store.set('s', S); }
  /* yesterday's place must not land on today's photos, also when the page stayed open all night. Work that goes on past midnight keeps its place */
  function freshDay() {
    if (!S.place || S.day === today()) return;
    if (Date.now() - S.used < 4 * 3600000 && S.used <= Date.now()) return;
    S.place = ''; $('#placeIn').value = ''; save();
  }
  freshDay();

  /* ---------------------------------------------------------------- state */
  var items = [], idx = 0, serial = 0, sampleSrc = null;
  var prevSrc = null, prevOf = null, prevTok = 0;               /* prevOf = the photo that prevSrc shows */
  var logo = null;
  var running = false, stopFlag = false, doneTx = null, badList = [], shrunk = 0;
  var pickNote = [], undo = null, undoTimer = 0;
  var editing = '';                                             /* '' | 'date' | 'pos' */
  var geoNote = null;                                           /* {k, a, bad} */
  function isSample() { return items.length === 1 && items[0].sample; }
  function cur() { return items[idx]; }

  /* ---------------------------------------------------------------- words, dates, places */
  function L() { return S.tongue === 'en' ? 'en' : EDU.lang; }
  function st(k, v) {                                            /* a text in the language of the stamp */
    if (L() === EDU.lang) return t(k, v);
    var s = window.APP_STRINGS.en[k] || k;
    return s.replace(/\{(\w+)\}/g, function (m, n) { return v && v[n] !== undefined ? v[n] : m; });
  }
  function tag(code) { return EDU.abroad ? EDU.tag : EDU.langInfo(code).tag; }
  function intl(code, o, d) {
    o = Object.assign({ timeZone: 'UTC', numberingSystem: 'latn' }, o);
    try { return new Intl.DateTimeFormat(tag(code), o).format(d); } catch (e) { return new Intl.DateTimeFormat('en-GB', o).format(d); }
  }
  function dateText(o, form, code) {
    var d = new Date(Date.UTC(o.y, o.m - 1, o.d));
    if (form === 'iso') return o.y + '-' + p2(o.m) + '-' + p2(o.d);
    if (form === 'num') return intl(code, { day: '2-digit', month: '2-digit', year: 'numeric' }, d);
    if (form === 'long') return intl(code, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, d);
    return intl(code, { day: 'numeric', month: 'short', year: 'numeric' }, d);
  }
  function clock() {
    if (S.clock) return S.clock;
    try { return new Intl.DateTimeFormat(tag(EDU.lang), { hour: 'numeric' }).resolvedOptions().hour12 === false ? '24' : '12'; } catch (e) { return '12'; }
  }
  function timeText(h, mi, how, code) {
    if ((how || clock()) === '24') return p2(h) + ':' + p2(mi);
    return intl(code || L(), { hour: 'numeric', minute: '2-digit', hour12: true }, new Date(Date.UTC(2020, 0, 1, h, mi))).replace(/[\u202f ]/g, '\u00a0');
  }
  function whenText(d, code) {
    var s = dateText(d, S.form, code);
    if (d.h === null || d.h === undefined) return s;
    return s + ' · ' + iso(timeText(d.h, d.mi, '', code)) + (S.show.zone && d.off ? ' ' + iso('UTC' + d.off) : '');
  }
  function iso(s) { return '\u2066' + s + '\u2069'; }             /* keeps figures and Latin letters together inside Urdu */
  function deg(n, dec) { return Math.abs(n).toFixed(dec) + '°'; }
  function llText(p) {
    var k = p.dec === undefined ? 5 : Math.min(5, p.dec);
    return deg(p.lat, k) + '\u00a0' + (p.lat < 0 ? 'S' : 'N') + ', ' + deg(p.lng, k) + '\u00a0' + (p.lng < 0 ? 'W' : 'E');
  }
  function accText(a) { return a < 1000 ? '±' + Math.max(1, Math.ceil(a)) + '\u00a0m' : '±' + (Math.ceil(a / 100) / 10) + '\u00a0km'; }
  /* a plus code with ten signs means about 14 m: for a place that is known less well the shorter code is given, or none */
  function codeOf(p) {
    var rough = p.src === 'typed' ? (p.dec >= 4 ? 0 : p.dec >= 2 ? 1 : 2) : !p.acc || p.acc <= 100 ? 0 : p.acc <= 1000 ? 1 : 2;
    return rough === 2 ? '' : PM.plusCode(p.lat, p.lng, rough ? 8 : 10);
  }
  function srcKey(s) { return s === 'photo' ? 'src_photo' : s === 'typed' ? 'src_typed' : PC ? 'src_pc' : 'src_phone'; }

  /* ---------------------------------------------------------------- what stands on the stamp: groups by source */
  function wordsOf(it) {
    if (it.sample && !S.place.trim() && !S.lines.trim()) return { place: st('place_ph'), lines: st('lines_ph').split(/\\n|\n/) };
    return { place: S.place.replace(/\s+/g, ' ').trim(), lines: S.lines.split('\n').map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean) };
  }
  function groupsOf(it) {
    var g = { photo: [], phone: [], typed: [] }, d = it.date, p = it.pos, code = L(), w = wordsOf(it), late = false;
    if (d && S.show.time) g[d.src].push({ k: 'date', tx: whenText(d, code) });
    if (p && S.show.pos) g[p.src].push({ k: 'pos', tx: iso(llText(p) + (p.acc ? '  ' + accText(p.acc) : '')) });
    if (p && S.show.code && codeOf(p)) g[p.src].push({ k: 'code', tx: st('code_line', { c: iso(codeOf(p)) }) });
    if (w.place) g.typed.push({ k: 'place', tx: w.place });
    w.lines.forEach(function (x) { g.typed.push({ k: 'line', tx: x }); });
    if (p && p.src === 'phone' && p.at) late = !d || d.src === 'typed' || !S.show.time || Math.abs(wall(d) - wall(partsOf(p.at))) > 120000;
    var out = [];
    if (g.photo.length) out.push({ src: 'photo', cap: st('cap_photo'), rows: g.photo });
    if (g.phone.length) {
      var at = p && p.at ? partsOf(p.at) : null;
      out.push({ src: 'phone', rows: g.phone, cap: late && at ? st(PC ? 'cap_pc_at' : 'cap_phone_at', { t: iso(timeText(at.h, at.mi) + (sameDay(at, d) ? '' : ', ' + dateText(at, 'medium', code))) }) : st(PC ? 'cap_pc' : 'cap_phone') });
    }
    if (g.typed.length) out.push({ src: 'typed', cap: st('cap_typed'), rows: g.typed });
    return out;
  }
  function sameDay(a, b) { return !!b && a.y === b.y && a.m === b.m && a.d === b.d; }
  function stampText(it) { return groupsOf(it).map(function (g) { return g.cap + ': ' + g.rows.map(function (r) { return r.tx; }).join(', '); }).join(' · '); }

  /* ---------------------------------------------------------------- drawing the stamp */
  var LOOK = {
    black: { bg: 'rgba(10,14,20,.76)', solid: '#0f141c', fg: '#ffffff', cap: '#ffd58a', bar: '#ffb020' },
    white: { bg: 'rgba(255,255,255,.88)', solid: '#ffffff', fg: '#101418', cap: '#7a4300', bar: '#d97706' },
    yellow: { bg: 'rgba(255,214,0,.93)', solid: '#ffd600', fg: '#111111', cap: '#513500', bar: '#111111' },
    blue: { bg: 'rgba(10,40,95,.86)', solid: '#0a2860', fg: '#ffffff', cap: '#b4daff', bar: '#5db0ff' }
  };
  var FONT = '"Noto Sans", system-ui, -apple-system, "Segoe UI", "Nirmala UI", Roboto, sans-serif';
  var FAM = { ur: '"Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Urdu Typesetting", ' + FONT };
  var RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/, LTR = /[A-Za-z\u0900-\u0DFF]/, INDIC = /[\u0900-\u0DFF]/;
  function family(s) { return RTL.test(s) ? FAM.ur : FONT; }
  function dirOf(s) { var i, c; for (i = 0; i < s.length; i++) { c = s.charAt(i); if (RTL.test(c)) return 'rtl'; if (LTR.test(c)) return 'ltr'; } return L() === 'ur' ? 'rtl' : 'ltr'; }
  function signs(s) {
    if (window.Intl && Intl.Segmenter) { try { return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), function (x) { return x.segment; }); } catch (e) { /* below */ } }
    return Array.from(s);
  }
  var probe = mk(4, 4).getContext('2d');
  var KIND = { cap: [0.84, 600], date: [1.2, 700], pos: [1, 600], code: [1, 500], place: [1.06, 700], line: [1, 500] };

  /* one text as finished lines: {tx, font, w, h, base} */
  function wrap(tx, k, f, width) {
    var px = f * KIND[k][0], font = KIND[k][1] + ' ' + px.toFixed(2) + 'px ' + family(tx), out = [], line = '';
    var lh = px * (RTL.test(tx) ? 2.05 : INDIC.test(tx) ? 1.5 : 1.34), base = lh * (RTL.test(tx) ? 0.63 : 0.5) + px * (RTL.test(tx) ? 0 : 0.35);
    probe.font = font;
    function wide(s) { return probe.measureText(s).width; }
    function put(s) { out.push({ tx: s, font: font, w: wide(s), h: lh, base: base }); }
    tx.split(' ').forEach(function (word) {
      var next = line ? line + ' ' + word : word;
      if (wide(next) <= width) { line = next; return; }
      if (line) put(line);
      line = '';
      if (wide(word) <= width) { line = word; return; }
      signs(word).forEach(function (g) { if (line && wide(line + g) > width) { put(line); line = ''; } line += g; });
    });
    if (line) put(line);
    return out;
  }
  function column(groups, f, width) {
    var out = [], h = 0, w = 0;
    groups.forEach(function (g, i) {
      if (i) h += f * 0.5;
      [{ k: 'cap', tx: g.cap }].concat(g.rows).forEach(function (r) {
        wrap(r.tx, r.k, f, width).forEach(function (x) { x.cap = r.k === 'cap'; x.y = h; h += x.h; w = Math.max(w, x.w); out.push(x); });
      });
    });
    return { rows: out, h: h, w: w };
  }
  function band(groups, W, f) {
    var pad = f * 0.8, bar = f * 0.34, lw = 0, lh = 0, inner, cols, gap = f * 1.6, all, a, b;
    if (logo) { var k = Math.min(f * 7 / logo.width, f * 4.4 / logo.height, W * 0.22 / logo.width); lw = logo.width * k; lh = logo.height * k; }
    inner = W - pad * 2 - bar - (lw ? lw + pad * 1.4 : 0);
    var typed = groups.filter(function (g) { return g.src === 'typed'; }), known = groups.filter(function (g) { return g.src !== 'typed'; });
    a = column(groups, f, inner); a.x = 0; cols = [a]; all = a.h;
    if (typed.length && known.length && inner > f * 32) {        /* side by side when that covers less of the photo */
      a = column(known, f, inner * 0.56);
      b = column(typed, f, inner - gap - a.w);
      if (Math.max(a.h, b.h) < all) { cols = [a, b]; a.x = 0; b.x = a.w + gap; all = Math.max(a.h, b.h); }
    }
    return { f: f, pad: pad, bar: bar, cols: cols, h: Math.ceil(Math.max(all, lh ? lh + pad * 0.5 : 0) + pad * 1.5), lw: lw, lh: lh, W: W, rtl: L() === 'ur' };
  }
  /* the letters grow with the picture; a stamp on the photo never covers more than half of it */
  function measure(it, W, H, free) {
    var groups = groupsOf(it);
    if (!groups.length) return null;
    var f = Math.max(9, Math.min(W * 0.0265, H * 0.052) * { s: 0.85, m: 1, l: 1.3 }[S.size]), b = band(groups, W, f), n = 0;
    while (!free && b.h > H * 0.5 && f > 5 && n++ < 14) { f *= Math.max(0.65, Math.min(0.94, Math.sqrt(H * 0.5 / b.h))); b = band(groups, W, f); }
    return b;
  }
  function paint(x, b, y, solid) {
    var c = LOOK[S.col], W = b.W;
    x.save();
    x.fillStyle = solid ? c.solid : c.bg; x.fillRect(0, y, W, b.h);
    x.fillStyle = c.bar; x.fillRect(b.rtl ? W - b.bar : 0, y, b.bar, b.h);
    var start = b.bar + b.pad, top = y + b.pad * 0.75;
    x.textBaseline = 'alphabetic';
    b.cols.forEach(function (col) {
      col.rows.forEach(function (r) {
        x.font = r.font; x.fillStyle = r.cap ? c.cap : c.fg;
        try { x.direction = dirOf(r.tx); } catch (e) { /* old browser */ }
        x.textAlign = b.rtl ? 'right' : 'left';
        x.fillText(r.tx, b.rtl ? W - start - col.x : start + col.x, top + r.y + r.base);
      });
    });
    if (b.lw) {
      var m = b.pad * 0.35, lx = b.rtl ? b.pad : W - b.pad - b.lw, ly = y + (b.h - b.lh) / 2;
      x.fillStyle = '#ffffff'; x.beginPath();
      if (x.roundRect) x.roundRect(lx - m, ly - m, b.lw + 2 * m, b.lh + 2 * m, m); else x.rect(lx - m, ly - m, b.lw + 2 * m, b.lh + 2 * m);
      x.fill(); x.imageSmoothingQuality = 'high'; x.drawImage(logo, lx, ly, b.lw, b.lh);
    }
    x.restore();
  }
  /* photo + stamp on one canvas of W x H (higher when the stamp stands below the photo); null = this browser cannot make a picture so large */
  function compose(img, it, W, H) {
    var free = S.pos === 'under', b = measure(it, W, H, free), extra = b && free ? b.h : 0;
    var c = mk(W, H + extra), x = c.getContext('2d');
    if (!x) return null;
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
    try { if (x.getImageData(0, 0, 1, 1).data[3] !== 255) return null; } catch (e) { return null; }
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, W, H);
    if (b) paint(x, b, free ? H : S.pos === 'top' ? 0 : H - b.h, free);
    c.band = b;
    return c;
  }

  /* ---------------------------------------------------------------- the sample picture (drawn, no photo of anybody) */
  function drawSample() {
    var W = 1600, H = 1200, c = mk(W, H), x = c.getContext('2d'), i;
    function box(a, b, w, h, col) { x.fillStyle = col; x.fillRect(a, b, w, h); }
    function shape(p, col) { x.fillStyle = col; x.beginPath(); p.forEach(function (q, k) { x[k ? 'lineTo' : 'moveTo'](q[0], q[1]); }); x.closePath(); x.fill(); }
    var g = x.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, '#6fb1e4'); g.addColorStop(1, '#e8f1f2'); x.fillStyle = g; x.fillRect(0, 0, W, 660);
    x.fillStyle = 'rgba(255,255,255,.8)';
    [[260, 170, 1], [1180, 120, 1.25], [760, 240, 0.7]].forEach(function (q) { [[0, 0, 46], [52, -20, 58], [116, 4, 44], [58, 14, 60]].forEach(function (r) { x.beginPath(); x.arc(q[0] + r[0] * q[2], q[1] + r[1] * q[2], r[2] * q[2], 0, 7); x.fill(); }); });
    shape([[0, 560], [240, 430], [520, 545], [820, 420], [1180, 560], [1600, 450], [1600, 720], [0, 720]], '#9db9a6');
    shape([[0, 640], [380, 560], [900, 640], [1300, 570], [1600, 630], [1600, 760], [0, 760]], '#6f9a72');
    g = x.createLinearGradient(0, 720, 0, H); g.addColorStop(0, '#7db3c9'); g.addColorStop(1, '#3f7f9d'); x.fillStyle = g; x.fillRect(0, 720, W, H - 720);
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 5;
    for (i = 0; i < 26; i++) { var rx = (i * 263) % 1600, ry = 770 + (i * 71) % 400; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx + 90 + (i % 4) * 30, ry); x.stroke(); }
    shape([[0, 700], [230, 730], [330, 850], [250, 1200], [0, 1200]], '#a98a5d');
    shape([[1600, 700], [1390, 740], [1330, 860], [1430, 1200], [1600, 1200]], '#a98a5d');
    /* the bridge */
    [[420, 640], [760, 640], [1100, 640]].forEach(function (q) { box(q[0] - 44, q[1], 88, 330, '#b9bdc2'); box(q[0] + 16, q[1], 28, 330, '#9aa0a7'); box(q[0] - 74, q[1] - 6, 148, 44, '#cfd3d7'); });
    box(0, 566, W, 76, '#d7dadd'); box(0, 626, W, 16, '#a7adb3'); box(0, 508, W, 12, '#7c858e');
    for (i = 0; i < 27; i++) box(20 + i * 60, 508, 9, 60, '#7c858e');
    /* scaffold round the third pillar and the people who work there */
    x.strokeStyle = '#e07b1f'; x.lineWidth = 11;
    for (i = 0; i < 4; i++) { x.beginPath(); x.moveTo(1002, 700 + i * 78); x.lineTo(1198, 700 + i * 78); x.stroke(); }
    [1002, 1198].forEach(function (a) { x.beginPath(); x.moveTo(a, 646); x.lineTo(a, 960); x.stroke(); });
    x.lineWidth = 7; x.beginPath(); x.moveTo(1002, 934); x.lineTo(1198, 778); x.moveTo(1002, 778); x.lineTo(1198, 934); x.stroke();
    function person(a, b, s, vest) {
      box(a - 15 * s, b + 74 * s, 13 * s, 56 * s, '#33415c'); box(a + 3 * s, b + 74 * s, 13 * s, 56 * s, '#33415c');
      box(a - 22 * s, b + 14 * s, 45 * s, 64 * s, vest); box(a - 22 * s, b + 40 * s, 45 * s, 9 * s, '#fff3b0');
      x.fillStyle = '#8d5a3b'; x.beginPath(); x.arc(a, b - 4 * s, 17 * s, 0, 7); x.fill();
      x.fillStyle = '#ffcf33'; x.beginPath(); x.arc(a, b - 9 * s, 20 * s, Math.PI, 0); x.fill(); box(a - 25 * s, b - 11 * s, 50 * s, 6 * s, '#ffcf33');
    }
    person(1060, 646, 0.94, '#f2711c'); person(146, 636, 1.05, '#1f9d63'); person(226, 652, 1, '#f2711c');
    /* a crane */
    box(1408, 150, 26, 420, '#e3a51a'); box(1150, 150, 400, 20, '#e3a51a'); shape([[1421, 90], [1434, 150], [1408, 150]], '#e3a51a'); box(1500, 170, 44, 46, '#8a8f96');
    x.strokeStyle = '#59616a'; x.lineWidth = 5; x.beginPath(); x.moveTo(1200, 170); x.lineTo(1200, 400); x.moveTo(1421, 92); x.lineTo(1160, 150); x.moveTo(1421, 92); x.lineTo(1540, 150); x.stroke();
    box(1140, 400, 120, 34, '#b6bbc0');
    return c;
  }
  function sampleItem() {
    var d = partsOf(Date.now()); d.h = 10; d.mi = 42; d.s = 0; d.src = 'phone'; d.off = offsetOf(Date.now());
    var p = EDU.abroad ? { lat: 40.44062, lng: -79.99589 } : { lat: 19.9479, lng: 73.8421 };
    p.acc = 6; p.src = 'phone';
    return { id: 0, sample: true, name: '', date: d, pos: p, state: 'ok' };
  }
  function useSample() { items = [sampleItem()]; idx = 0; }

  /* ---------------------------------------------------------------- reading photos */
  function decode(file) {
    function viaImg() {
      return new Promise(function (res, rej) {
        var url = URL.createObjectURL(file), im = new Image();
        im.onload = function () { URL.revokeObjectURL(url); if (im.naturalWidth) res(im); else rej(new Error('empty')); };
        im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('decode')); };
        im.src = url;
      });
    }
    if (!window.createImageBitmap) return viaImg();
    return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(viaImg);
  }
  function dims(img) { return { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height }; }
  function letGo(img) { if (img && img.close) img.close(); }
  function isPicture(f) { return /^image\//.test(f.type || '') || /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(f.name || ''); }

  /* pressed = when the phone's own camera was opened from here; such a photo may take its time from the phone's clock when the file has none */
  function readItem(it, pressed) {
    return PM.read(it.file).then(function (m) {
      it.kind = m.kind;
      if (m.date) { it.date = Object.assign({ src: 'photo', off: m.off }, m.date); }
      if (m.pos) it.pos = { lat: m.pos.lat, lng: m.pos.lng, acc: m.pos.acc, src: 'photo' };
      var lm = it.file.lastModified || 0;
      if (!it.date && pressed && lm > pressed - 5000 && lm < Date.now() + 5000) it.date = Object.assign(partsOf(lm), { src: 'phone', off: offsetOf(lm) });
      it.state = 'ok';
    });
  }
  function addFiles(list, pressed) {
    var files = Array.prototype.slice.call(list || []);
    if (!files.length || running) return Promise.resolve();
    freshDay(); if (S.place) { S.used = Date.now(); save(); }
    var good = files.filter(isPicture), fresh = [], over = false;
    if (good.length) {
      if (isSample()) items = [];
      var first = items.length;
      good.forEach(function (f) {
        if (items.length >= MAX) { over = true; return; }
        var it = { id: ++serial, file: f, name: f.name || 'photo.jpg', date: null, pos: null, state: 'reading' };
        items.push(it); fresh.push(it);
      });
      idx = Math.min(first, items.length - 1);
    }
    pickNote = [];
    if (files.length > good.length) pickNote.push({ k: 'skipped', n: files.length - good.length });
    if (over) pickNote.push({ k: 'too_many', n: MAX });
    changedList();
    app.dataset.reading = String(fresh.length);
    /* one after another: the piece read of each file is small */
    return fresh.reduce(function (p, it) {
      return p.then(function () { return readItem(it, pressed); }).then(function () { if (it === cur()) { renderVals(); drawPreview(); } });
    }, Promise.resolve()).then(function () { app.dataset.reading = '0'; render(); });
  }
  function changedList() { closeEd(); geoNote = null; clearDone(); shareAt = 0; dropUndo(); loadPreview(); render(); }

  /* ---------------------------------------------------------------- preview */
  function loadPreview() {
    var my = ++prevTok, it = cur();
    if (it.sample) { prevSrc = sampleSrc; prevOf = it; drawPreview(); app.dataset.busy = running ? '1' : '0'; return; }
    app.dataset.busy = '1'; $('#prevCard').dataset.wait = '1';
    decode(it.file).then(function (img) {
      if (my !== prevTok) { letGo(img); return; }
      var d = dims(img), k = Math.min(1, PREV_MAX / Math.max(d.w, d.h)), c = mk(d.w * k, d.h * k), x = c.getContext('2d');
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
      x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
      letGo(img);
      it.w = d.w; it.h = d.h; it.bad = false; prevSrc = c; prevOf = it;
    }).catch(function () { if (my === prevTok) { it.bad = true; prevSrc = null; prevOf = it; } }).then(function () {
      if (my !== prevTok) return;
      drawPreview(); renderVals(); renderSave();
      app.dataset.busy = running ? '1' : '0';
    });
  }
  function put(c, from) { c.width = from.width; c.height = from.height; c.getContext('2d').drawImage(from, 0, 0); }
  function drawPreview() {
    var c = $('#prev'), it = cur(), done;
    if (prevOf !== it) return;                                    /* the next photo is still being opened: its values never stand on the photo before it */
    $('#prevCard').dataset.wait = '0';
    done = prevSrc ? compose(prevSrc, it, prevSrc.width, prevSrc.height) : null;
    show('#prevMsg', !!it.bad); if (it.bad) $('#prevMsg').textContent = t(it.kind === 'heic' ? 'err_heic' : 'err_open');
    show('#noneMsg', !it.bad && it.state === 'ok' && !!done && !done.band);
    show('#bigBtn', !!done);
    if (!done) { c.width = 16; c.height = 12; c.dataset.w = '0'; c.setAttribute('aria-label', t('h_preview')); return; }
    put(c, done);
    c.dataset.w = c.width; c.dataset.h = c.height; c.dataset.band = done.band ? done.band.h : 0; c.dataset.f = done.band ? done.band.f.toFixed(1) : 0;
    c.setAttribute('aria-label', t('h_preview') + ': ' + stampText(it));
    if ($('#big').open) drawBig(done);
  }
  function drawBig(from) { var b = $('#bigCanvas'); put(b, from || $('#prev')); b.setAttribute('aria-label', $('#prev').getAttribute('aria-label')); }
  var soon = false;
  function drawSoon() { if (soon) return; soon = true; (window.requestAnimationFrame || setTimeout)(function () { soon = false; drawPreview(); }); }
  function openDlg(d) { if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else d.setAttribute('open', ''); }
  function closeDlg(d) { if (typeof d.close === 'function') { if (d.open) d.close(); } else { d.removeAttribute('open'); d.dispatchEvent(new Event('close')); } }
  function openBig() { if (!prevSrc || prevOf !== cur()) return; drawBig(); openDlg($('#big')); }
  $('#bigBtn').addEventListener('click', openBig);
  $('#bigClose').addEventListener('click', function () { closeDlg($('#big')); });
  $('#bigCanvas').addEventListener('click', function () { closeDlg($('#big')); });

  /* ---------------------------------------------------------------- the list of photos */
  $('#pick').addEventListener('click', function () { $('#fileIn').click(); });
  $('#fileIn').addEventListener('change', function () { var f = Array.prototype.slice.call(this.files); this.value = ''; addFiles(f); });
  $('#filesIn').addEventListener('change', function () {
    /* "Open from files" is offered because this photo came without its place: the same photos again take the place of those in the list */
    var f = Array.prototype.slice.call(this.files), it = cur(), pics = f.filter(isPicture); this.value = '';
    if (!f.length || running) return;
    if (pics.length) items = items.filter(function (x) { return x.sample || x.shot || x.pos || !(x === it || pics.some(function (p) { return p.size === x.file.size || p.name === x.name; })); });
    if (!items.length) useSample();
    addFiles(f);
  });
  function isFiles(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; }
  ['dragenter', 'dragover'].forEach(function (k) { document.addEventListener(k, function (e) { if (isFiles(e)) { e.preventDefault(); $('#photosCard').classList.add('over'); } }); });
  ['dragleave', 'drop'].forEach(function (k) { document.addEventListener(k, function () { $('#photosCard').classList.remove('over'); }); });
  document.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } });

  function go(n) { if (running || items.length < 2) return; idx = (n + items.length) % items.length; closeEd(); geoNote = null; loadPreview(); render(); }
  $('#prevBtn').addEventListener('click', function () { go(idx - 1); });
  $('#nextBtn').addEventListener('click', function () { go(idx + 1); });
  function lacks(it) { return it.state === 'ok' && !it.bad && !it.sample && (!it.date || !it.pos); }
  $('#gaps').addEventListener('click', function () { for (var i = 1; i <= items.length; i++) { var k = (idx + i) % items.length; if (lacks(items[k])) { go(k); return; } } });

  function dropUndo() { undo = null; clearTimeout(undoTimer); show('#undoBar', false); }
  function remove(which) {
    if (running || isSample()) return;
    var old = items.slice(), at = idx, n = which === 'all' ? items.length : 1;
    items = which === 'all' ? [] : items.filter(function (x, i) { return i !== idx; });
    if (!items.length) useSample(); else idx = Math.min(at, items.length - 1);
    pickNote = []; changedList();
    undo = { items: old, idx: at };
    $('#undoTx').textContent = t('removed_n', { n: n }); show('#undoBar', true);
    undoTimer = setTimeout(dropUndo, 15000);
  }
  $('#delOne').addEventListener('click', function () { remove('one'); });
  $('#delAll').addEventListener('click', function () { remove('all'); });
  $('#undoBtn').addEventListener('click', function () { if (!undo || running) return; var u = undo; items = u.items; idx = u.idx; changedList(); });

  function renderPhotos() {
    var sample = isSample(), a = 0, b = 0;
    app.dataset.sample = sample ? '1' : '0'; app.dataset.count = sample ? '0' : String(items.length);
    $('#countLine').textContent = sample ? t('sample_line') : t('count_line', { n: items.length });
    $('#countLine').classList.toggle('muted', sample);
    show('#delRow', !sample); show('#delAll', items.length > 1);
    show('#pickMsg', pickNote.length > 0); $('#pickMsg').textContent = pickNote.map(function (x) { return t(x.k, { n: x.n }); }).join(' ');
    items.forEach(function (it) { if (it.state !== 'ok' || it.bad || it.sample) return; if (!it.date) a++; if (!it.pos) b++; });
    show('#gaps', items.length > 1 && a + b > 0); $('#gaps').textContent = t('gaps', { a: a, b: b }) + ' ' + (EDU.lang === 'ur' ? '‹' : '›');
    show('#nav', items.length > 1);
    $('#navCount').textContent = (idx + 1) + ' / ' + items.length; $('#navName').textContent = cur().name;
    show('#unsaved', unsaved() > 0);
  }
  function unsaved() { return items.filter(function (it) { return it.shot && !it.kept; }).length; }

  /* ---------------------------------------------------------------- the values of this photo and where they come from */
  function chip(src) { return el('span', { class: 'pds-src', dataset: { src: src }, text: t(srcKey(src)) }); }
  function act(id, key, fn, main) { return el('button', { type: 'button', class: 'btn btn-sm' + (main ? ' btn-primary' : ''), id: id, text: t(key), onclick: fn }); }
  function fresh(it) { return !it.sample && it.date && it.date.src !== 'typed' && it.date.h !== null && Math.abs(wall(partsOf(Date.now())) - wall(it.date)) <= FRESH; }
  function weak(it) { return !!it.pos && it.pos.src === 'phone' && it.pos.acc > 100; }

  function renderVals() {
    var it = cur(), on = !it.sample && !it.bad, d = it.date, p = it.pos, box, acts;
    show('#vals', on);
    if (!on) return;
    /* date */
    box = $('#dateBox'); box.textContent = ''; acts = el('div', { class: 'pds-acts' });
    box.appendChild(el('div', { class: 'pds-top' }, el('span', { text: t('col_time') }), d ? chip(d.src) : null));
    if (it.state === 'reading') box.appendChild(el('p', { class: 'pds-why', text: t('loading') }));
    else if (d) {
      box.appendChild(el('p', { class: 'pds-val no-i18n', id: 'dateVal', text: dateText(d, S.form === 'iso' ? 'iso' : 'long', EDU.lang) + (d.h === null ? '' : ' · ' + iso(timeText(d.h, d.mi, '', EDU.lang))) }));
      if (d.src === 'typed' && editing !== 'date') acts.appendChild(act('dateEdit', 'change', function () { openEd('date'); }));
    } else {
      box.appendChild(el('p', { class: 'pds-val', id: 'dateNone', text: t('no_date') }));
      if (!p) box.appendChild(el('p', { class: 'pds-why', text: t('why_gone') }));
      if (editing !== 'date') acts.appendChild(act('dateType', 'type_date', function () { openEd('date'); }));
    }
    box.appendChild(acts);
    /* place */
    box = $('#posBox'); box.textContent = ''; acts = el('div', { class: 'pds-acts' });
    box.appendChild(el('div', { class: 'pds-top' }, el('span', { text: t('r_pos') }), p ? chip(p.src) : null));
    if (it.state === 'reading') box.appendChild(el('p', { class: 'pds-why', text: t('loading') }));
    else if (p) {
      box.appendChild(el('p', { class: 'pds-val no-i18n', id: 'posVal' }, el('bdi', { dir: 'ltr', text: llText(p) }), ' ', el('small', {}, p.acc ? el('bdi', { dir: 'ltr', text: accText(p.acc) }) : t('acc_none'))));
      if (codeOf(p)) box.appendChild(el('p', { class: 'small no-i18n', id: 'codeVal' }, t('r_code') + ': ', el('bdi', { dir: 'ltr', text: codeOf(p) })));
      if (p.src === 'typed' && editing !== 'pos') acts.appendChild(act('posEdit', 'change', function () { openEd('pos'); }));
      if (weak(it) && fresh(it) && !measuring) {
        if (!geoNote) box.appendChild(el('p', { class: 'pds-why', text: t('geo_weak', { a: accText(p.acc) }) }));
        acts.appendChild(act('posAgain', 'again_pos', askPlace, true));
      }
    } else {
      box.appendChild(el('p', { class: 'pds-val', id: 'posNone', text: t('no_pos') }));
      if (it.want) box.appendChild(el('p', { class: 'pds-why', text: t('measuring', { a: '' }) }));
      else if (editing !== 'pos') {
        if (fresh(it) && !measuring) acts.appendChild(act('posGet', PC ? 'get_pos_pc' : 'get_pos', askPlace, true));
        if (!measuring) acts.appendChild(act('posType', 'type_pos', function () { openEd('pos'); }));
        if (d && d.src === 'photo' && !it.shot && !fresh(it) && APPLE) box.appendChild(el('p', { class: 'pds-why', text: t('tip3') }));
        if (d && d.src === 'photo' && !it.shot && !fresh(it) && ANDROID) {
          box.appendChild(el('p', { class: 'pds-why', text: t('why_gallery') }));
          acts.appendChild(act('posFiles', 'from_files', function () { $('#filesIn').click(); }));
        }
      }
    }
    box.appendChild(acts);
    var g = $('#geoMsg'); show(g, !!geoNote);
    if (geoNote) { g.textContent = t(geoNote.k, { a: geoNote.a || '', n: geoNote.n || 0 }); g.style.color = geoNote.bad ? 'var(--danger)' : ''; }
  }

  /* ---------------------------------------------------------------- typing what is missing (never over what the photo or the phone says) */
  function without(k) { return items.filter(function (x) { return x !== cur() && x.state === 'ok' && !x.bad && !x.sample && !x[k] && !(k === 'pos' && x.want); }); }
  function openEd(k) {
    var it = cur(), v = k === 'date' ? it.date : it.pos;
    if (v && v.src !== 'typed') return;
    closeEd(); editing = k; geoNote = null;
    var others = without(k).length;
    if (k === 'date') {
      $('#dIn').value = v ? v.y + '-' + p2(v.m) + '-' + p2(v.d) : ''; $('#tIn').value = v && v.h !== null ? p2(v.h) + ':' + p2(v.mi) : '';
      $('#dAll').checked = false; $('#dAllTx').textContent = t('also_date', { n: others }); show('#dAllBox', others > 0); show('#dDel', !!v);
    } else {
      $('#llIn').value = v ? Math.abs(v.lat).toFixed(v.dec) + (v.lat < 0 ? ' S, ' : ' N, ') + Math.abs(v.lng).toFixed(v.dec) + (v.lng < 0 ? ' W' : ' E') : ''; $('#llIn').placeholder = llHint();
      show('#llErr', false); $('#pAll').checked = false; $('#pAllTx').textContent = t('also_pos', { n: others }); show('#pAllBox', others > 0); show('#pDel', !!v);
    }
    show(k === 'date' ? '#dateEd' : '#posEd', true); renderVals();
    $(k === 'date' ? '#dIn' : '#llIn').focus();
  }
  function closeEd() { editing = ''; show('#dateEd', false); show('#posEd', false); }
  function llHint() { return EDU.abroad ? '40.44062, -79.99589' : '28.61394, 77.20902'; }
  function finishEd(k, v, all) {
    var list = [cur()].concat(all && v ? without(k) : []);
    list.forEach(function (it) { it[k] = v ? Object.assign({}, v) : null; });
    closeEd(); clearDone(); render(); drawPreview();
    var b = $(k === 'date' ? '#dateEdit' : '#posEdit') || $(k === 'date' ? '#dateType' : '#posType'); if (b) b.focus();
  }
  $('#dateEd').addEventListener('submit', function (e) {
    e.preventDefault();
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec($('#dIn').value), h = /^(\d\d):(\d\d)/.exec($('#tIn').value);
    if (!m || +m[1] < 1900 || +m[1] > 2100) { $('#dIn').focus(); if ($('#dIn').reportValidity) $('#dIn').reportValidity(); return; }      /* the browser says what is missing, in its own words */
    finishEd('date', { y: +m[1], m: +m[2], d: +m[3], h: h ? +h[1] : null, mi: h ? +h[2] : 0, s: 0, src: 'typed', off: '' }, $('#dAll').checked);
  });
  $('#posEd').addEventListener('submit', function (e) {
    e.preventDefault();
    var p = PM.parseLL($('#llIn').value);
    if (!p) { $('#llErr').textContent = t('err_pos', { x: iso(llHint()) }); show('#llErr', true); $('#llIn').focus(); return; }
    finishEd('pos', { lat: p.lat, lng: p.lng, dec: p.dec, acc: null, src: 'typed' }, $('#pAll').checked);
  });
  $('#dNo').addEventListener('click', function () { closeEd(); renderVals(); });
  $('#pNo').addEventListener('click', function () { closeEd(); renderVals(); });
  $('#dDel').addEventListener('click', function () { finishEd('date', null); });
  $('#pDel').addEventListener('click', function () { finishEd('pos', null); });

  /* ---------------------------------------------------------------- the place from this device: only after a button was pressed */
  var G = { id: null, fix: null, state: 'off', on: 0 };
  function geoStart() {
    if (!navigator.geolocation || !navigator.geolocation.watchPosition) { G.state = 'none'; tell(); return; }
    if (G.id !== null) return;
    G.fix = null; G.state = 'finding'; tell(); listen();
  }
  function listen() {
    G.on = Date.now();
    G.id = navigator.geolocation.watchPosition(function (p) {
      var c = p.coords, now = Date.now();
      if (!c || !isFinite(c.latitude) || !isFinite(c.longitude)) return;
      var f = { lat: c.latitude, lng: c.longitude, acc: c.accuracy > 0 ? c.accuracy : null, at: now, src: 'phone' };
      /* a better measurement replaces the old one, and so does any new one when the old one is no longer fresh */
      if (!G.fix || (f.acc || 1e9) <= (G.fix.acc || 1e9) || now - G.fix.at > 4000) G.fix = f;
      G.state = 'ok'; tell();
    }, function (e) {
      if (e && e.code === 1) { geoStop(); G.state = 'denied'; } else if (!G.fix) G.state = 'none';
      tell();
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 27000 });
  }
  /* a device that lies still may report its place only once: ask it again before the last answer is a minute old */
  function geoFresh() { if (G.id !== null && G.fix && Date.now() - Math.max(G.fix.at, G.on) > 25000) { navigator.geolocation.clearWatch(G.id); listen(); } }
  function geoStop() { if (G.id !== null) { navigator.geolocation.clearWatch(G.id); G.id = null; } G.state = 'off'; }
  function tell() { giveWaiting(); if (measuring) measureTick(); if ($('#cam').open) renderCam(); }
  function nowFix() { return G.fix && Date.now() - G.fix.at <= NEAR ? G.fix : null; }
  function fixCopy() { var f = G.fix; return { lat: f.lat, lng: f.lng, acc: f.acc, at: f.at, src: 'phone' }; }

  /* photos taken in the last quarter of an hour may still get their place: the time of the measurement is printed when it is not the time of the photo */
  var measuring = null;
  function askPlace() {
    if (measuring) return;
    measuring = { first: 0, timer: setTimeout(measureEnd, 30000), end: 0 };
    geoNote = { k: 'measuring' }; closeEd();
    geoStop(); app.dataset.geo = 'finding'; geoStart(); renderVals(); $('#rowPos').focus();
  }
  function measureTick() {
    if (G.state === 'denied' || G.state === 'none') { measureEnd(); return; }
    if (!G.fix) return;
    if (!measuring.first) { measuring.first = Date.now(); measuring.end = setTimeout(measureEnd, 9000); }
    geoNote = { k: 'measuring', a: iso(G.fix.acc ? accText(G.fix.acc) : '') };
    if (G.fix.acc && G.fix.acc <= 15) { measureEnd(); return; }
    renderVals();
  }
  function measureEnd() {
    if (!measuring) return;
    clearTimeout(measuring.timer); clearTimeout(measuring.end); measuring = null;
    var state = G.state, n = 0;
    if (G.fix && state !== 'denied') {
      items.forEach(function (it) {
        if (it.sample || it.bad || !fresh(it)) return;
        if (!it.pos || (weak(it) && (G.fix.acc || 1e9) < it.pos.acc)) { it.pos = fixCopy(); it.want = 0; n++; }
      });
      geoNote = G.fix.acc > 100 ? { k: 'geo_weak', a: iso(accText(G.fix.acc)) } : { k: 'pos_added', n: n };
      app.dataset.geo = 'ok';
    } else { geoNote = { k: state === 'denied' ? 'geo_denied' : 'geo_none', bad: true }; app.dataset.geo = state === 'denied' ? 'denied' : 'none'; }
    if (!$('#cam').open) geoStop();
    clearDone(); render(); drawPreview();
  }
  /* a photo taken before the phone had found the place gets the first place found within half a minute */
  function giveWaiting() {
    var now = Date.now(), hit = false, wait = false;
    items.forEach(function (it) {
      if (!it.want) return;
      if (now - it.want > 30000 || G.state === 'denied') { it.want = 0; hit = true; return; }
      if (!it.pos && G.fix && G.fix.at >= it.want - NEAR) { it.pos = fixCopy(); it.want = 0; hit = true; return; }
      wait = true;
    });
    if (hit && !running) ready = null;
    if (hit && !$('#cam').open) { render(); drawPreview(); }
    if (!wait && !$('#cam').open && !measuring && G.id !== null) geoStop();
  }

  /* ---------------------------------------------------------------- the camera in the page: the time is that of the shutter, the place that of the phone */
  var cam = { stream: null, track: null, back: true, timer: 0, tok: 0, taken: 0, busy: false, first: 0 };
  $('#take').addEventListener('click', function () {
    if (running) return;
    if (!isSample() && items.length >= MAX) { pickNote = [{ k: 'too_many', n: MAX }]; renderPhotos(); return; }
    freshDay();
    cam.taken = 0; $('#camMsg').textContent = '';
    openDlg($('#cam')); camStart();
    if (S.camPlace) geoStart();
    renderCam();
    cam.timer = setInterval(function () { geoFresh(); renderCam(); giveWaiting(); }, 500);
  });
  function camStart() {
    var my = ++cam.tok;
    camOff(); show('#camFail', false); $('#shutter').disabled = true; app.dataset.cam = 'starting';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { camFail('cam_none'); return; }
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: cam.back ? 'environment' : 'user' }, width: { ideal: 2560 }, height: { ideal: 1920 } } }).then(function (s) {
      if (my !== cam.tok || !$('#cam').open) { s.getTracks().forEach(function (x) { x.stop(); }); return; }
      var v = $('#camVideo');
      cam.stream = s; cam.track = s.getVideoTracks()[0];
      cam.track.addEventListener('ended', function () { if (my === cam.tok) camFail('cam_none'); });
      v.srcObject = s;
      v.onloadeddata = function () { if (my === cam.tok) { $('#shutter').disabled = false; app.dataset.cam = 'on'; renderCam(); } };
      var pl = v.play(); if (pl && pl.catch) pl.catch(function () { /* it starts with the next touch */ });
      var caps = cam.track.getCapabilities ? cam.track.getCapabilities() : {};
      show('#camLight', !!caps.torch); $('#camLight').setAttribute('aria-pressed', 'false');
      if (navigator.mediaDevices.enumerateDevices) navigator.mediaDevices.enumerateDevices().then(function (l) { show('#camFlip', l.filter(function (d) { return d.kind === 'videoinput'; }).length > 1); }).catch(function () { });
    }).catch(function (e) { if (my === cam.tok && $('#cam').open) camFail(e && /NotAllowed|Security/.test(e.name) ? 'cam_denied' : 'cam_none'); });
  }
  function camOff() { if (cam.stream) cam.stream.getTracks().forEach(function (x) { x.stop(); }); cam.stream = cam.track = null; $('#camVideo').srcObject = null; }
  function camFail(k) { camOff(); $('#shutter').disabled = true; app.dataset.cam = 'off'; $('#camFailTx').textContent = t(k); show('#camApp', TOUCH); show('#camFlip', false); show('#camLight', false); show('#camFail', true); }
  function renderCam() {
    var on = S.camPlace, f = on ? nowFix() : null, b = $('#camPos'), tx = t('cam_place');
    if (on) tx = f ? iso(f.acc ? accText(f.acc) : llText(f)) : G.state === 'denied' || G.state === 'none' ? t('try_again') : t('measuring', { a: '' });
    $('#camPosTx').textContent = tx;
    b.setAttribute('aria-pressed', String(on)); b.dataset.weak = on && (!f || f.acc > 100) ? '1' : '0';
    var msg = $('#camMsg'), say = '';
    if (on && G.state === 'denied') say = t('geo_denied'); else if (on && G.state === 'none' && !f) say = t('geo_none'); else if (f && f.acc > 100) say = t('geo_weak', { a: iso(accText(f.acc)) });
    else if (cam.full) say = t('too_many', { n: MAX });
    if (msg.textContent !== say) msg.textContent = say;
    $('#camDone').textContent = t('done') + (cam.taken ? ' (' + cam.taken + ')' : '');
    /* the stamp, as it will be, over the living picture */
    var v = $('#camVideo'), c = $('#camBand'), W = v.videoWidth, H = v.videoHeight;
    if (!W || app.dataset.cam !== 'on') { c.getContext('2d').clearRect(0, 0, c.width, c.height); return; }
    var k = Math.min(1, 1280 / Math.max(W, H)), w = Math.round(W * k), h = Math.round(H * k), x = c.getContext('2d');
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else x.clearRect(0, 0, w, h);
    var it = camItem(Date.now()), m = measure(it, w, h, false);
    if (m) paint(x, m, S.pos === 'top' ? 0 : h - m.h, false);
    c.setAttribute('aria-label', stampText(it));
  }
  function camItem(now) { return { date: Object.assign(partsOf(now), { src: 'phone', off: offsetOf(now) }), pos: S.camPlace && nowFix() ? fixCopy() : null, state: 'ok' }; }
  $('#shutter').addEventListener('click', function () {
    var v = $('#camVideo'), now = Date.now(), W = v.videoWidth, H = v.videoHeight;
    if (cam.busy || !W) return;
    if (!isSample() && items.length >= MAX) { cam.full = true; renderCam(); return; }
    cam.busy = true; S.used = now; save();
    var c = mk(W, H), it = camItem(now), d = it.date;
    c.getContext('2d').drawImage(v, 0, 0, W, H);
    if (!CALM) { $('#camFlash').classList.add('on'); setTimeout(function () { $('#camFlash').classList.remove('on'); }, 90); }
    toBlob(c, 0.95).then(function (b) {
      c.width = c.height = 1; cam.busy = false;
      if (!b) { if (!$('#cam').open) camEnd(); return; }
      if (isSample()) { items = []; dropUndo(); }
      if (!cam.taken) cam.first = items.length;
      it.id = ++serial; it.file = b; it.shot = true; it.kept = false; it.kind = 'jpeg'; it.w = W; it.h = H;
      it.name = 'photo_' + d.y + '-' + p2(d.m) + '-' + p2(d.d) + '_' + p2(d.h) + '-' + p2(d.mi) + '-' + p2(d.s) + '.jpg';
      if (!it.pos && S.camPlace && G.state !== 'denied') it.want = now;
      items.push(it); cam.taken++; cam.full = items.length >= MAX;
      app.dataset.count = String(items.length);
      if ($('#cam').open) renderCam(); else camEnd();
    });
  });
  $('#camPos').addEventListener('click', function () {
    var again = S.camPlace && (G.state === 'denied' || G.state === 'none') && !nowFix();
    if (!again) { S.camPlace = !S.camPlace; save(); }
    geoStop(); G.fix = null;
    if (S.camPlace) geoStart();
    renderCam();
  });
  $('#camLight').addEventListener('click', function () {
    var b = this, on = b.getAttribute('aria-pressed') !== 'true';
    if (cam.track) cam.track.applyConstraints({ advanced: [{ torch: on }] }).then(function () { b.setAttribute('aria-pressed', String(on)); }).catch(function () { show(b, false); });
  });
  $('#camFlip').addEventListener('click', function () { cam.back = !cam.back; camStart(); });
  $('#camRetry').addEventListener('click', camStart);
  $('#camPick').addEventListener('click', function () { closeDlg($('#cam')); $('#fileIn').click(); });
  $('#camApp').addEventListener('click', function () { cam.pressed = Date.now(); $('#capIn').click(); });
  $('#capIn').addEventListener('change', function () { var f = Array.prototype.slice.call(this.files); this.value = ''; if (!f.length) return; closeDlg($('#cam')); addFiles(f, cam.pressed); });
  $('#camDone').addEventListener('click', function () { closeDlg($('#cam')); });
  $('#cam').addEventListener('close', function () {
    clearInterval(cam.timer); cam.tok++; camOff(); app.dataset.cam = 'off'; cam.full = false;
    if (!cam.busy) camEnd();                                      /* else the last photo is still being made: it ends when that is done */
  });
  function camEnd() {
    if (cam.taken) { idx = Math.min(cam.first, items.length - 1); pickNote = []; changedList(); }
    if (items.some(function (it) { return it.want; })) setTimeout(giveWaiting, 30500); else if (!measuring) geoStop();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (isSample()) { freshDay(); renderWords(); drawPreview(); renderSave(); }
    if ($('#cam').open && $('#camFail').hidden && (!cam.track || cam.track.readyState === 'ended')) camStart();
  });
  window.addEventListener('beforeunload', function (e) { if (unsaved()) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------------------------------------------------------------- your words */
  $('#placeIn').addEventListener('input', function () { S.place = this.value.slice(0, 120); S.day = today(); S.used = Date.now(); save(); words(); });
  $('#linesIn').addEventListener('input', function () { var v = cut(this.value.slice(0, 400)); if (v !== this.value) this.value = v; S.lines = v; save(); words(); });
  function words() { clearDone(); drawSoon(); renderSave(); }
  function renderWords() {
    if (document.activeElement !== $('#placeIn')) $('#placeIn').value = S.place;
    if (document.activeElement !== $('#linesIn')) $('#linesIn').value = S.lines;
    $('#linesIn').placeholder = t('lines_ph').replace(/\\n/g, '\n');
  }

  /* ---------------------------------------------------------------- settings */
  function renderSettings() {
    $$('.pds-opts').forEach(function (g) {
      var k = g.dataset.set, v = k === 'clock' ? clock() : S[k];
      $$('button', g).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); });
    });
    var now = partsOf(Date.now()), f = $('#form');
    if (document.activeElement !== f) {
      f.textContent = '';
      LIST.form.forEach(function (k) { f.appendChild(el('option', { value: k, text: dateText(now, k, L()) })); });
      f.value = S.form;
    }
    $$('[data-set="clock"] button').forEach(function (b) { b.textContent = iso(timeText(14, 5, b.dataset.v)); });
    $$('#shows input').forEach(function (i) { i.checked = S.show[i.dataset.show]; });
    show('#langField', EDU.lang !== 'en'); $('[data-set="tongue"] [data-v="page"]').textContent = EDU.langInfo(EDU.lang).native;
    var c = $('#logoPrev'), x = c.getContext('2d');
    show(c, !!logo); show('#logoDel', !!logo);
    x.clearRect(0, 0, 56, 56);
    if (logo) { var k = Math.min(52 / logo.width, 52 / logo.height); x.drawImage(logo, (56 - logo.width * k) / 2, (56 - logo.height * k) / 2, logo.width * k, logo.height * k); }
  }
  function changed() { save(); clearDone(); render(); drawSoon(); }
  $$('.pds-opts').forEach(function (g) { g.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { S[g.dataset.set] = b.dataset.v; changed(); } }); });
  $('#form').addEventListener('change', function () { if (LIST.form.indexOf(this.value) >= 0) { S.form = this.value; save(); clearDone(); renderVals(); drawSoon(); } });
  $('#shows').addEventListener('change', function (e) { var k = e.target.dataset.show; if (k) { S.show[k] = e.target.checked; save(); clearDone(); renderSave(); drawSoon(); } });
  $('#logoPick').addEventListener('click', function () { $('#logoIn').click(); });
  $('#logoIn').addEventListener('change', function () {
    var f = this.files && this.files[0]; this.value = '';
    if (!f) return;
    decode(f).then(function (img) {
      var d = dims(img), k = Math.min(1, 260 / Math.max(d.w, d.h)), src = img, w = d.w, h = d.h;
      while (w / 2 > d.w * k) { var n = mk(w / 2, h / 2); n.getContext('2d').drawImage(src, 0, 0, n.width, n.height); src = n; w = n.width; h = n.height; }      /* halving keeps a large logo clean */
      var c = mk(d.w * k, d.h * k), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); letGo(img);
      logo = c; S.logo = c.toDataURL('image/png'); if (S.logo.length >= 400000) S.logo = '';
      show('#logoMsg', false); changed();
    }).catch(function () { $('#logoMsg').textContent = t('err_logo'); show('#logoMsg', true); });
  });
  $('#logoDel').addEventListener('click', function () { logo = null; S.logo = ''; changed(); $('#logoPick').focus(); });
  function logoBack() {
    if (!S.logo) return;
    var im = new Image();
    im.onload = function () { var c = mk(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0); logo = c; render(); drawPreview(); };
    im.onerror = function () { S.logo = ''; };
    im.src = S.logo;
  }
  $('#resetAll').addEventListener('click', function () {
    if (running || !confirm(t('confirm_reset'))) return;
    S = clean({}); logo = null; show('#logoMsg', false); $('#placeIn').value = ''; $('#linesIn').value = '';
    store.remove('s'); clearDone(); render(); drawPreview();
  });

  /* ---------------------------------------------------------------- save and share: one photo at a time, nothing is kept in memory */
  var shareAt = 0, ready = null, CANSHARE = false;
  try { CANSHARE = TOUCH && !!navigator.canShare && navigator.canShare({ files: [new File([new Uint8Array([255, 216, 255])], 'a.jpg', { type: 'image/jpeg' })] }); } catch (e) { CANSHARE = false; }
  var ONLYSHARE = CANSHARE && APPLE;                             /* an iPhone puts shared photos into its gallery; a row of downloads does not work well there */
  function clearDone() { doneTx = null; badList = []; shrunk = 0; ready = null; app.dataset.done = '0'; }
  function good() { return isSample() ? [] : items.filter(function (it) { return !it.bad; }); }
  function outName(it, used) {
    var base = String(it.name || 'photo').replace(/\.[^.]*$/, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').slice(0, 80) || 'photo', n = base + '_stamped', k = 2, out = n;
    while (used[out.toLowerCase()]) out = n + '_' + (k++);
    used[out.toLowerCase()] = 1;
    return out + '.jpg';
  }
  /* the finished photo at its full size; only when this browser cannot make such a large picture it gets a little smaller, and that is said */
  function finished(it) {
    return decode(it.file).then(function (img) {
      var d = dims(img);
      function attempt(sc, tries) {
        var c = compose(img, it, Math.max(1, Math.round(d.w * sc)), Math.max(1, Math.round(d.h * sc)));
        return (c ? toBlob(c, 0.92) : Promise.resolve(null)).then(function (b) {
          if (c) c.width = c.height = 1;
          if (b && b.size) return { blob: b, small: sc < 1 };
          return tries ? attempt(sc * 0.75, tries - 1) : null;
        });
      }
      return attempt(Math.min(1, Math.sqrt(MAX_AREA / (d.w * d.h))), 4).then(function (r) { letGo(img); if (!r) throw new Error('canvas'); return r; });
    });
  }
  function toDisk(name, blob) {
    var url = URL.createObjectURL(blob), a = el('a', { href: url, download: name, style: { display: 'none' } });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 15000);
  }
  function known(it) { return it.state === 'reading' ? pause(60).then(function () { return known(it); }) : null; }      /* never without the date and place that are still being read */
  function work(list, each) {
    var i = 0, n = 0, used = {}, names = {};
    running = true; stopFlag = false; clearDone(); dropUndo(); app.dataset.busy = '1'; render();
    items.forEach(function (it) { names[it.id] = outName(it, used); });          /* the same names, whichever part of the photos is worked on */
    function next() {
      if (stopFlag || i >= list.length) return Promise.resolve();
      var it = list[i], pct = Math.round(i * 100 / list.length);
      $('#progFill').style.width = pct + '%'; $('#progBar').setAttribute('aria-valuenow', String(pct)); $('#progLine').textContent = t('progress_line', { i: i + 1, n: list.length });
      return pause(20).then(function () { return known(it); }).then(function () { return finished(it); }).then(function (r) { if (r.small) shrunk++; it.bad = false; n++; return each(it, r.blob, names[it.id]); }).then(function (x) { if (x === 'full') { n--; i = list.length; } })
        .catch(function () { it.bad = true; badList.push(it.name); }).then(function () { i++; app.dataset.done = String(n); return next(); });
    }
    return next().then(function () { running = false; app.dataset.busy = '0'; return n; });
  }
  $('#save').addEventListener('click', function () {
    var list = good();
    if (running || !list.length) return;
    if (items.length > 1) list = items.slice();                    /* one that could not be shown is tried once more */
    work(list, function (it, blob, name) {
      toDisk(name, blob); it.kept = true;
      return (both(it) ? pause(350).then(function () { toDisk(plainName(name), it.file); }) : Promise.resolve()).then(function () { return pause(list.length > 1 ? 350 : 0); });
    }).then(function (n) {
      doneTx = { k: stopFlag ? 'stopped_n' : 'saved_n', n: n }; render();
    });
  });
  /* a photo taken here exists nowhere else: on request the picture without the stamp goes along */
  function both(it) { return S.plain && !!it.shot; }
  function plainName(n) { return n.replace(/_stamped((?:_\d+)?\.jpg)$/, '$1'); }
  /* one share sheet takes ten files and 50 MB in Chrome (more = refused with the same error as a press that is too old), so a part ends before that */
  function partEnd(list, a) { var n = 0, i = a; while (i < list.length && n + (both(list[i]) ? 2 : 1) <= SHARE_MAX) n += both(list[i++]) ? 2 : 1; return i; }
  $('#share').addEventListener('click', function () {
    var list = good();
    if (running || !list.length) return;
    if (ready) { send(); return; }
    if (shareAt >= list.length) shareAt = 0;
    var files = [], part = [], bytes = 0;
    work(list.slice(shareAt, partEnd(list, shareAt)), function (it, blob, name) {
      bytes += blob.size + (both(it) ? it.file.size : 0);
      if (files.length && bytes > SHARE_BYTES) return 'full';
      files.push(new File([blob], name, { type: 'image/jpeg' })); part.push(it);
      if (both(it)) files.push(new File([it.file], plainName(name), { type: 'image/jpeg' }));
    }).then(function () {
      if (stopFlag || !files.length) { render(); return; }
      ready = { files: files, part: part, next: shareAt + part.length }; send();        /* a photo that could not be opened is no longer in the list */
    });
  });
  function send() {
    var r = ready;
    navigator.share({ files: r.files }).then(function () {
      r.part.forEach(function (it) { it.kept = true; });
      shareAt = r.next >= good().length ? 0 : r.next; ready = null; app.dataset.shared = String(r.files.length); render();
    }).catch(function (e) {
      var why = e && e.name;
      if (why === 'NotAllowedError' && !r.again) r.again = true;                         /* the browser wants a new press after a long wait */
      else { ready = null; if (why !== 'AbortError' && why !== 'InvalidStateError') CANSHARE = ONLYSHARE = false; }      /* refused right after a press: then the photos can be saved instead */
      render();
    });
    render();
  }
  $('#plain').addEventListener('change', function () { S.plain = this.checked; save(); clearDone(); renderSave(); });
  $('#stopBtn').addEventListener('click', function () { stopFlag = true; });

  function renderSave() {
    var list = good(), n = list.length, a = shareAt < n ? shareAt : 0, b = partEnd(list, a);
    show('#pubNote', list.some(function (it) { return it.pos && (S.show.pos || S.show.code); }) || (n > 0 && !!S.place.trim()));
    $('#save').textContent = t('save_n', { n: n }); $('#save').disabled = !n; show('#save', !running && !ONLYSHARE);
    $('#share').textContent = ready ? t('share_again') : b - a < n ? t('share_part', { a: a + 1, b: b }) : t('share_n', { n: n });
    $('#share').disabled = !n; $('#share').classList.toggle('btn-primary', ONLYSHARE); show('#share', CANSHARE && !running);
    show('#plainBox', !running && list.some(function (it) { return it.shot; })); $('#plain').checked = S.plain;
    show('#iosHint', ONLYSHARE && n > 0 && !running);
    show('#progBox', running); show('#manyHint', n > 1 && !ONLYSHARE);
    var line = running ? '' : doneTx ? t(doneTx.k, { n: doneTx.n }) + (shrunk ? ' ' + t('row_shrunk') : '') : !n && isSample() ? t('sample_line') : '';
    show('#doneLine', !!line); $('#doneLine').textContent = line;
    show('#badLine', badList.length > 0 && !running); $('#badLine').textContent = t('not_opened', { list: '' }); $('#badLine').appendChild(el('bdi', { class: 'no-i18n', text: badList.join(', ') }));
  }

  /* ---------------------------------------------------------------- start */
  function render() { renderPhotos(); renderVals(); renderWords(); renderSettings(); renderSave(); }
  EDU.onLang(function () { if (!running) ready = null; useFont(); render(); drawPreview(); if ($('#cam').open) renderCam(); });
  /* the letters of the page's language (Urdu most of all) may arrive after the first drawing: draw again then */
  function useFont() {
    if (!document.fonts || !document.fonts.load) return;
    var info = EDU.langInfo(EDU.lang);
    if (info.font) Promise.all([document.fonts.load('500 20px "' + info.font + '"', info.native), document.fonts.load('700 20px "' + info.font + '"', info.native)]).then(drawSoon).catch(function () { });
  }
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', drawSoon);
  sampleSrc = drawSample();
  useSample(); useFont(); logoBack(); render(); loadPreview();

  window.__appTest = {
    S: function () { return S; }, items: function () { return items; }, text: function () { return stampText(cur()); }, groups: function (i) { return groupsOf(items[i === undefined ? idx : i]); },
    go: go, G: G, add: addFiles, finished: finished, compose: compose, measure: measure, isSample: isSample, LOOK: LOOK, geoState: function () { return G.state; }
  };
})();
