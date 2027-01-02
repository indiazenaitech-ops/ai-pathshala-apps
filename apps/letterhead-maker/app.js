/* Letterhead Maker: a head and a foot for letters, from the words and the logo of the person, in ten plain designs.
   layout.js decides where everything stands, once for all: preview, print window, picture (PNG) and Word file (word.js). Nothing leaves the device (EDU.store).
   The reminders for companies: India, Companies Act 2013, section 12(3)(c); UK, gov.uk/running-a-limited-company/signs-stationery-and-promotional-material. */
(function () {
  'use strict';
  var SLUG = 'letterhead-maker', $ = EDU.$, $$ = EDU.$$, t = EDU.t, el = EDU.el, store = EDU.store(SLUG), L = window.LAYOUT, W = window.LETTERS;
  EDU.init({ slug: SLUG, title: 'app_title', waKey: 'shell_wa_tool', paper: 'own' });
  var ABROAD = EDU.abroad, REG = EDU.region || {}, LAND = !ABROAD ? 'in' : REG.c === 'GB' ? 'gb' : 'xx';
  var TEXTS = { name: 90, tag: 140, addr: 400, phone: 90, email: 120, web: 120, name2: 90, tag2: 140, addr2: 400, regno: 90, office: 400, gstin: 20, more: 600, letter: 20000 };
  var PARTS = ['England and Wales', 'Scotland', 'Northern Ireland', 'Wales'], SW = ['#1d4f5c', '#1f3a8a', '#0f766e', '#166534', '#7c2d12', '#9d174d', '#5b21b6', '#2b3036'];
  var SHEET = { a4: { w: 595.3, h: 841.9, css: 'A4', mm: [210, 297] }, letter: { w: 612, h: 792, css: '8.5in 11in', mm: [215.9, 279.4] } };

  /* ================================================================ what is kept, cleaned when it is read back */
  function str(v, max) { return (typeof v === 'string' || typeof v === 'number' ? String(v) : '').replace(/\r\n?/g, '\n').slice(0, max); }
  function norm(x) {
    x = x && typeof x === 'object' && !Array.isArray(x) ? x : {}; var o = {};
    Object.keys(TEXTS).forEach(function (k) { o[k] = str(x[k], TEXTS[k]); });
    ['two', 'co', 'pic'].forEach(function (k) { o[k] = x[k] === true; }); ['same', 'cut', 'withLetter'].forEach(function (k) { o[k] = x[k] !== false; });
    o.box = x.box === true; o.part = PARTS.indexOf(x.part) >= 0 ? x.part : PARTS[0];
    o.logo = typeof x.logo === 'string' && x.logo.length < 420000 && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(x.logo) ? x.logo : '';
    o.design = L.IDS.indexOf(x.design) >= 0 ? x.design : 'line'; o.color = /^#[0-9a-f]{6}$/i.test(x.color) ? x.color.toLowerCase() : SW[0];
    o.where = x.where === 'head' || x.where === 'foot' ? x.where : ''; o.lsize = [0.75, 1, 1.35].indexOf(x.lsize) >= 0 ? x.lsize : 1; o.next = x.next === 'small' ? 'small' : 'same';
    o.paper = x.paper === 'letter' ? 'letter' : 'a4'; return o;
  }
  var S = norm(store.get('me', null)), art = null, full = false;
  function save() { var ok = store.set('me', S) !== false; if (!ok && !full) EDU.toast(t('store_full'), 6000); full = !ok; return ok; }
  var saving = 0; function keep() { clearTimeout(saving); saving = setTimeout(save, 300); }
  window.addEventListener('pagehide', function () { if (saving) { clearTimeout(saving); save(); } });

  /* ================================================================ widths of words. The Word file is read on another device: where a phone has narrower letters than Arial or Georgia, the real ones are counted */
  var cv = document.createElement('canvas').getContext('2d'), seen = new Map(), REAL = { 'Arial400': 2040.1, 'Arial700': 2145.2, 'Georgia700': 2301.8, 'Georgia400': 1991.7 }, PROBE = 'Handmade Goods & Repairs 0123 Registered', ratio = {};
  function M(s, f) {
    var k = f.font + (f.b ? 700 : 400), id = k + f.size + '|' + s, v = seen.get(id); if (v !== undefined) return v;
    if (!ratio[k]) { cv.font = L.fontOf({ font: f.font, size: 100, b: f.b }); ratio[k] = Math.max(1, Math.min(1.25, (REAL[k] || 0) / (cv.measureText(PROBE).width || 1))); }
    cv.font = L.fontOf(f); v = cv.measureText(s).width * (W.isIndic(s) || W.arab(s) ? 1 : ratio[k]);
    if (seen.size > 6000) seen.clear(); seen.set(id, v); return v;
  }

  /* ================================================================ the words for the head and foot */
  function empty() { return !S.logo && !['name', 'tag', 'addr', 'phone', 'email', 'web', 'name2', 'tag2', 'addr2', 'regno', 'office', 'gstin', 'more'].some(function (k) { return S[k].trim(); }); }
  /* "Registered office:" in the language of the words behind it */
  function langOf(s) { var m = /[A-Za-z\u00C0-\u024F\u0900-\u0D7F\u0600-\u06FF]/.exec(s || ''), c = m ? m[0].charCodeAt(0) : 0; if (c >= 0x600 && c < 0x700) return 'ur'; if (c < 0x900) return 'en'; if (c < 0x980) return EDU.lang === 'mr' ? 'mr' : 'hi'; return ['bn', 'pa', 'gu', 'or', 'ta', 'te', 'kn', 'ml'][Math.floor((c - 0x980) / 0x80)] || 'en'; }
  function said(key, s) { var T = window.APP_STRINGS || {}, l = T[langOf(s)] || T.en || {}; return l[key] || t(key); }
  function up(s) { return s.replace(/\s+/g, '').toUpperCase(); }
  function ids() {
    var o = [], no = S.regno.replace(/\s+/g, ' ').trim();
    if (S.co && no) o.push(LAND === 'in' ? 'CIN: ' + up(no) : LAND === 'gb' ? 'Registered in ' + S.part + ', no. ' + up(no) : no);
    if (LAND === 'in' && S.gstin.trim()) o.push('GSTIN: ' + up(S.gstin));
    return o.concat(L.tidy(S.more));
  }
  function details() {
    var d = { design: S.design, color: S.color, where: S.where, next: S.next, logoSize: S.lsize, logo: art ? { w: art.w, h: art.h } : null, dual: S.two };
    ['name', 'tag', 'addr', 'phone', 'email', 'web', 'name2', 'tag2', 'addr2'].forEach(function (k) { d[k] = S[k]; });
    d.ids = ids(); d.office = '';
    if (empty()) { d.name = t('sample_biz'); d.tag = t('sample_tag'); d.addr = t('sample_addr'); d.phone = ABROAD ? '555 010 0123' : '98765 43210'; d.email = 'info@example.com'; d.sample = true; }
    else if (S.co && S.same && d.addr.trim()) d.addr = said('f_office', d.addr) + ': ' + L.flat(d.addr);
    else if (S.co && !S.same && S.office.trim()) d.office = said('f_office', S.office) + ': ' + L.flat(S.office);
    d.logoAlt = t('logo') + (d.name ? ': ' + d.name : ''); return d;
  }
  function pap() { return EDU.paper.pick(S.paper) === 'letter' ? 'letter' : 'a4'; }
  function paper() { return SHEET[pap()]; }
  function plan(over) { var d = details(); for (var k in over) d[k] = over[k]; var p = L.compose(d, paper(), M); p.sample = !!d.sample; return p; }

  /* ================================================================ the logo: read once, made smaller, the empty edge cut off; the white around it can go */
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function shrink(src, w, h, k) { var c = src, cw = w, ch = h, n; while (k < 0.5) { n = canvas(cw / 2, ch / 2); n.getContext('2d').drawImage(c, 0, 0, n.width, n.height); c = n; cw = n.width; ch = n.height; k *= 2; } n = canvas(cw * k, ch * k); var g = n.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, n.width, n.height); return n; }
  function low3(d, i) { return Math.min(d[i], d[i + 1], d[i + 2]); }
  function trim(c) {
    var w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, x, y, i, clear = 0, white = 0, n = 0;
    for (x = 0; x < w; x++) for (y = 0; y < h; y += x === 0 || x === w - 1 ? 1 : Math.max(1, h - 1)) { i = (y * w + x) * 4; n++; if (d[i + 3] < 20) clear++; else if (d[i + 3] > 235 && low3(d, i) >= 236) white++; }
    var see = clear > n * 0.5, box = !see && white > n * 0.9, x0 = w, x1 = -1, y0 = h, y1 = -1;
    if (see || box) for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = (y * w + x) * 4; if (d[i + 3] < 20 || (box && low3(d, i) >= 236)) continue; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < x0 || x1 - x0 < 4 || y1 - y0 < 4) return { c: c, box: box };
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(w - 1, x1 + 1); y1 = Math.min(h - 1, y1 + 1);
    var o = canvas(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d', { willReadFrequently: true }).drawImage(c, -x0, -y0); return { c: o, box: box };
  }
  /* white that touches the edge becomes see-through; white inside the logo stays */
  function cutWhite(c) {
    var g = c.getContext('2d', { willReadFrequently: true }), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, hit = new Uint8Array(w * h), q = [], x, y;
    function go(p) { if (!hit[p] && (d[p * 4 + 3] < 20 || low3(d, p * 4) >= 222)) { hit[p] = 1; q.push(p); } }
    for (x = 0; x < w; x++) { go(x); go((h - 1) * w + x); } for (y = 0; y < h; y++) { go(y * w); go(y * w + w - 1); }
    while (q.length) { var p = q.pop(), px = p % w; if (px) go(p - 1); if (px < w - 1) go(p + 1); if (p >= w) go(p - w); if (p < w * (h - 1)) go(p + w); }
    for (var i = 0; i < hit.length; i++) if (hit[i]) { var k = i * 4, a = Math.min(1, Math.max(0, (250 - low3(d, k)) / 28)); if (d[k + 3] < 20) continue; if (a <= 0) d[k + 3] = 0; else { for (var j = 0; j < 3; j++) d[k + j] = Math.max(0, Math.min(255, (d[k + j] - 255 * (1 - a)) / a)); d[k + 3] = Math.round(255 * a); } }
    g.putImageData(im, 0, 0); return c;
  }
  function picture(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { if (i.naturalWidth) ok(i); else no(new Error('empty')); }; i.onerror = no; i.src = src; }); }
  function blobOf(c, type, q) { return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no(new Error('no picture')); }, type || 'image/png', q); }); }
  async function readLogo(file) {
    var url = URL.createObjectURL(file);
    try {
      var i = await picture(url), k = Math.min(1, 1100 / Math.max(i.naturalWidth, i.naturalHeight)), r = trim(shrink(i, i.naturalWidth, i.naturalHeight, k)), c = r.c, f = Math.min(1, 720 / c.width, 420 / c.height), data = '';
      for (var n = 0; n < 5; n++) { var s = f < 1 ? shrink(c, c.width, c.height, f) : c; data = s.toDataURL('image/png'); if (data.length < 300000) break; if (r.box || !/image\/png|webp/.test(file.type)) { var j = canvas(s.width, s.height), g = j.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, j.width, j.height); g.drawImage(s, 0, 0); data = j.toDataURL('image/jpeg', 0.9); if (data.length < 300000) break; } f *= 0.75; }
      return { data: data, box: r.box };
    } finally { URL.revokeObjectURL(url); }
  }
  /* the logo as it is drawn now: { c: canvas, url, bytes, w, h } */
  var turn = 0;
  async function prepare() {
    var me = ++turn, a = null;
    if (S.logo) try { var i = await picture(S.logo), c = canvas(i.naturalWidth, i.naturalHeight), jpg = /^data:image\/jpeg/.test(S.logo) && !(S.box && S.cut); c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0); if (S.box && S.cut) cutWhite(c); var b = await blobOf(c, jpg ? 'image/jpeg' : 'image/png', 0.92); a = { c: c, w: c.width, h: c.height, type: jpg ? 'jpeg' : 'png', data: new Uint8Array(await b.arrayBuffer()), url: URL.createObjectURL(b) }; await picture(a.url); } catch (e) { a = null; }
    if (me !== turn) { if (a) URL.revokeObjectURL(a.url); return; }
    var old = art; art = a; if (old) setTimeout(function () { URL.revokeObjectURL(old.url); }, 4000); form(); draw();
  }

  /* ================================================================ drawing: the strip on phones, the sheets, the ten designs */
  function urls() { return art ? { logo: art.url } : {}; }
  function headBox(p, P) { return { x: 0, y: 0, w: P.w, h: Math.ceil(p.head.end + 10) }; }
  function footBox(p, P) { var y = Math.floor(p.foot.lines.length ? p.foot.top : P.h - 16); return { x: 0, y: y, w: P.w, h: P.h - y }; }
  function hasFoot(p) { return !!(p.foot.lines.length || p.foot.pics.length); }
  var now = null, thumbs = 0, wait = 0;
  function sheetsOf(p, letter) { return L.pages(p, letter, paper(), M); }
  function draw() {
    cancelAnimationFrame(wait); wait = requestAnimationFrame(paintAll);
  }
  function paintAll() {
    var P = paper(), p = now = plan(), u = urls(), head = L.framed(p, P).concat(L.headPrims(p, P)), foot = L.framed(p, P).concat(L.footPrims(p, P));
    $('#strip').innerHTML = L.svg(head, P, headBox(p, P), u) + (hasFoot(p) ? L.svg(foot, P, footBox(p, P), u) : '');
    var list = sheetsOf(p, S.letter); if (p.next && list.length === 1) list.push(L.framed(p, P).concat(L.prims(p.next, p.next.at, P, p.side), L.footPrims(p, P)));        /* the head of page two is shown before there is a page two */
    var box = $('#pages'); box.style.setProperty('--shape', String(P.w / P.h)); box.innerHTML = list.slice(0, 12).map(function (q) { return '<div class="paper">' + L.svg(q, P, null, u) + '</div>'; }).join('');
    $('#pvText').textContent = (L.plain(p.head) + '\n' + L.plain(p.foot)).trim();
    $('#sampleNote').hidden = !p.sample; $('#inkNote').hidden = !p.ink; $('#pngFoot').hidden = !p.foot.lines.length;
    press('#where', p.where); $('#picBox').hidden = !(S.pic || W.isIndic(words()) || W.arab(words()));
    clearTimeout(thumbs); thumbs = setTimeout(designs, $('#designs').firstChild ? 260 : 0);
  }
  function words() { return S.name + S.tag + S.addr + (S.two ? S.name2 + S.tag2 + S.addr2 : '') + S.office + S.more; }
  function designs() {
    var P = paper(), u = urls(), b = $('#designs');
    if (!b.firstChild) L.IDS.forEach(function (id) { b.appendChild(el('button', { type: 'button', 'data-id': id }, el('span', { class: 'pic', 'aria-hidden': 'true' }), el('span', { class: 'nm' }))); });
    $$('button', b).forEach(function (q) {
      var id = q.dataset.id, p = plan({ design: id }), f = L.framed(p, P), top = 168;
      q.firstChild.innerHTML = L.svg(f.concat(L.headPrims(p, P)), P, { x: 0, y: 0, w: P.w, h: top }, u) + L.svg(f.concat(L.footPrims(p, P)), P, { x: 0, y: P.h - 66, w: P.w, h: 66 }, u);
      q.lastChild.textContent = t('d_' + id); q.setAttribute('aria-pressed', String(id === S.design));
    });
  }
  function press(sel, v) { $$(sel + ' button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); }); }
  function view() { var b = $('.edu-views button[aria-pressed="true"]'), v = b ? b.dataset.view : ''; $('#pv').classList.toggle('away', v === 'tab_details' || v === 'h_design'); $('#strip').classList.toggle('away', v === 'h_letter' || v === 'step_save'); }
  window.addEventListener('resize', view);

  /* ================================================================ the form */
  function gstOk(s) {
    if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(s)) return false;
    var C = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ', n = 0; for (var i = 0; i < 14; i++) { var v = C.indexOf(s[i]) * (i % 2 ? 2 : 1); n += Math.floor(v / 36) + v % 36; } return C[(36 - n % 36) % 36] === s[14];
  }
  function checks(all) {
    var g = up(S.gstin), c = up(S.regno), on = document.activeElement;
    var gb = LAND === 'in' && !!g && !gstOk(g) && (all || g.length >= 15 || on !== $('#gstin')), cb = LAND === 'in' && S.co && !!c && !/^[A-Z0-9]{21}$/.test(c) && (all || c.length > 21 || on !== $('#regno'));
    $('#gstBad').hidden = !gb; $('#gstin').classList.toggle('bad', gb); $('#cinBad').hidden = !cb; $('#regno').classList.toggle('bad', cb);
    if (!S.co) return;
    var list = LAND === 'in' ? [['r_name', S.name.trim()], ['r_office', S.same ? S.addr.trim() : S.office.trim()], ['CIN', /^[A-Z0-9]{21}$/.test(c)], ['f_phone', S.phone.trim()], ['f_email', S.email.trim()], ['r_web', S.web.trim(), true]]
      : LAND === 'gb' ? [['r_name_gb', /(\b(limited|ltd|plc|llp|cyf|cyfyngedig|ccc)\b)/i.test(S.name)], ['r_no', c], ['f_part', true], ['r_office', S.same ? S.addr.trim() : S.office.trim()]] : [];
    var ul = $('#coList'), html = list.map(function (q) { var ok = !!q[1]; return '<li' + (ok ? ' class="ok"' : '') + '><span aria-hidden="true">' + (ok ? '✓' : '○') + '</span><span>' + EDU.esc(q[0] === 'CIN' ? 'CIN' : t(q[0])) + (ok || q[2] ? '' : ' · <b>' + EDU.esc(t('miss')) + '</b>') + '</span></li>'; }).join('');
    if (ul.innerHTML !== html) ul.innerHTML = html; ul.hidden = !list.length;
  }
  function form() {
    $$('[data-f]').forEach(function (e) { var v = S[e.dataset.f]; if (e.value !== v) e.value = v; if (e.classList.contains('no-i18n') || e.tagName !== 'INPUT' && e.tagName !== 'TEXTAREA') return; e.dir = ['phone', 'email', 'web'].indexOf(e.dataset.f) >= 0 ? 'ltr' : 'auto'; });
    ['two', 'co', 'same', 'cut', 'pic'].forEach(function (k) { $('#' + k).checked = S[k]; }); $('#with').checked = S.withLetter;
    $('#twoBox').hidden = !S.two; $('#coBox').hidden = !S.co; $('#officeBox').hidden = S.same; $('#partBox').hidden = LAND !== 'gb'; $('#cutBox').hidden = !S.logo || !S.box; $('#withBox').hidden = !S.letter.trim();
    $('#regL').textContent = LAND === 'in' ? t('f_cin') : LAND === 'gb' ? t('r_no') : t('f_regline'); $('#coWhat').textContent = t(LAND === 'gb' ? 'co_gb' : 'co_what'); $('#coOld').hidden = LAND !== 'in';
    var i = $('#logoPic'); i.hidden = !art; if (art && i.src !== art.url) i.src = art.url; $('#logoDel').hidden = !S.logo; $('#sizeBox').hidden = !S.logo;
    press('#lsize', S.lsize); press('#next', S.next); $('#paper').value = pap(); $('#part').value = S.part;
    $$('#sw button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.c === S.color)); }); $('#ownCol').value = S.color; $('#ownCol').setAttribute('aria-label', t('own')); $('#ownCol').title = t('own');
    $$('#sw button').forEach(function (b, n) { b.setAttribute('aria-label', t('theme_label') + ' ' + (n + 1)); });
    $('#clearBtn').hidden = empty() && !S.letter.trim(); checks();
  }
  function changed() { form(); draw(); keep(); }

  PARTS.forEach(function (p) { $('#part').appendChild(el('option', { value: p, text: p })); });
  SW.forEach(function (c) { $('#sw').appendChild(el('button', { type: 'button', style: 'background:' + c, 'data-c': c })); }); $('#sw').appendChild(el('input', { type: 'color', id: 'ownCol' }));
  $$('[data-f]').forEach(function (e) { e.addEventListener('input', function () { S[e.dataset.f] = str(e.value, TEXTS[e.dataset.f]); worked(); changed(); }); e.addEventListener('blur', function () { checks(); }); });
  ['two', 'co', 'same', 'pic'].forEach(function (k) { $('#' + k).addEventListener('change', function () { S[k] = this.checked; changed(); }); });
  $('#with').addEventListener('change', function () { S.withLetter = this.checked; keep(); }); $('#cut').addEventListener('change', function () { S.cut = this.checked; keep(); prepare(); });
  $('#part').addEventListener('change', function () { S.part = this.value; changed(); });
  $('#sw').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { S.color = b.dataset.c; changed(); } }); $('#ownCol').addEventListener('input', function () { S.color = this.value.toLowerCase(); changed(); });
  function seg(sel, fn) { $(sel).addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { fn(b.dataset.v); changed(); } }); }
  seg('#where', function (v) { S.where = v; }); seg('#lsize', function (v) { S.lsize = +v; }); seg('#next', function (v) { S.next = v; });
  $('#designs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S.design = b.dataset.id; $$('#designs button').forEach(function (q) { q.setAttribute('aria-pressed', String(q === b)); }); changed(); });
  $('#paper').addEventListener('change', function () { var v = this.value === 'letter' ? 'letter' : 'a4'; EDU.paper.set(v); if (pap() !== v) S.paper = v; rule(); changed(); });
  EDU.paper.onChange(function () { if ($('#paper').value !== pap()) { rule(); changed(); } });
  $('#bigBtn').addEventListener('click', function () { var on = $('#pages').classList.toggle('big'); this.setAttribute('aria-pressed', String(on)); });

  $('#logoBtn').addEventListener('click', function () {
    EDU.pickFile('image/png,image/jpeg,image/webp').then(function (f) {
      if (!f) return null;
      return readLogo(f).then(function (r) { S.logo = r.data; S.box = r.box; S.cut = true; if (!save()) { S.logo = ''; S.box = false; save(); } forget(); return prepare(); }, function () { EDU.toast(t('logo_bad'), 5000); });
    });
  });
  $('#logoDel').addEventListener('click', function () { undoable(t('deleted') + ': ' + t('logo'), function () { S.logo = ''; S.box = false; }); });

  /* today, written out, on the line where the cursor stands (or at the top) */
  $('#dateBtn').addEventListener('click', function () {
    var e = $('#letter'), d = new Date(), s = ABROAD ? EDU.dayText(d.getFullYear(), d.getMonth() + 1, d.getDate()) : d.toLocaleDateString(langOf(S.letter || S.name) === 'en' ? 'en-IN' : EDU.lang + '-IN', { day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn' });
    var at = document.activeElement === e || e.selectionStart ? e.selectionStart : 0, v = e.value; if (!v) s += '\n\n';
    else if (!at) s += '\n\n'; S.letter = str(v.slice(0, at) + s + v.slice(at), TEXTS.letter); worked(); changed(); e.focus(); e.setSelectionRange(at + s.length, at + s.length);
  });

  /* ================================================================ undo: everything from before */
  var before = null;
  function undoable(msg, fn) { before = { S: norm(S), at: Date.now() }; fn(); S = norm(S); save(); $('#undoT').textContent = msg; $('#undo').hidden = false; form(); prepare(); }
  function forget() { before = null; $('#undo').hidden = true; } function worked() { if (before && Date.now() - before.at > 15000) forget(); }
  $('#undoBtn').addEventListener('click', function () { if (!before) return; S = before.S; forget(); save(); form(); prepare(); });
  $('#clearBtn').addEventListener('click', function () { undoable(t('restart') + ' ✓', function () { var keepIt = { design: S.design, color: S.color, paper: S.paper }; S = norm(keepIt); }); $('#name').focus(); });

  /* ================================================================ saving */
  function ready() { if (!empty()) return true; EDU.toast(t('need_name'), 4000); EDU.pane.reveal('#name'); $('#name').focus(); $('#name').scrollIntoView({ block: 'center' }); return false; }
  function fileName(tail) { var n = (S.name.trim() || S.name2.trim()).replace(/[\u0000-\u001f\/\\:*?"<>|.]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); return (n ? n + ' ' : '') + tail; }
  /* a part of the page as a picture, 300 dots to the inch */
  function render(list, P, box, paperWhite) { var k = 300 / 72, c = canvas(box.w * k, box.h * k), g = c.getContext('2d'); if (paperWhite) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.scale(k, k); g.translate(-box.x, -box.y); L.paint(g, list, art ? { logo: art.c } : {}); return c; }
  async function bytes(c) { return { type: 'png', data: new Uint8Array(await (await blobOf(c)).arrayBuffer()) }; }
  async function wordFile() {
    var P = paper(), p = plan(), letter = S.withLetter ? S.letter : '', doc = L.toWord(p, P, letter, S.pic), media = new Map(), all = [doc.head, doc.next, doc.foot].filter(Boolean);
    for (var i = 0; i < all.length; i++) for (var j = 0; j < all[i].pics.length; j++) {
      var q = all[i].pics[j], c = null; if (media.has(q.id)) continue;
      if (q.id === 'logo') { if (art) media.set('logo', { type: art.type, data: art.data }); continue; }
      if (q.id === 'mono') c = render([{ t: 'mono', p: q }], P, q);
      else if (q.id[0] === 'c') { c = canvas(8, 8); var g = c.getContext('2d'); g.fillStyle = q.id.slice(1); g.fillRect(0, 0, 8, 8); }
      else c = render(q.id === 'head' ? L.headPrims(p, P) : q.id === 'next' ? L.prims(p.next, p.next.at, P, p.side) : L.footPrims(p, P), P, q);
      media.set(q.id, await bytes(c));
    }
    var lang = langOf(p.text); doc.title = S.name.trim() || S.name2.trim(); doc.locale = !ABROAD ? 'en-IN' : EDU.mdy ? 'en-US' : 'en-GB'; doc.lang = lang === 'en' ? 'hi-IN' : lang === 'ur' ? 'ur-PK' : lang + '-IN';
    return window.DOCX.write(doc, media);
  }
  function busy(b, fn) { return function () { if (!ready()) return; checks(true); b.disabled = true; Promise.resolve().then(fn).catch(function (e) { if (window.console) console.warn(e); EDU.toast(t('png_fail'), 5000); }).then(function () { b.disabled = false; }); }; }
  $('#wordBtn').addEventListener('click', busy($('#wordBtn'), async function () { EDU.download(fileName('letterhead') + '.docx', await wordFile()); EDU.toast(t('saved')); }));
  async function png(what) { var P = paper(), p = plan(), foot = what === 'foot', c = render(foot ? L.footPrims(p, P) : L.headPrims(p, P), P, foot ? footBox(p, P) : headBox(p, P), true); return blobOf(c); }
  $('#pngBtn').addEventListener('click', busy($('#pngBtn'), async function () { EDU.download(fileName('letterhead') + '.png', await png('head')); EDU.toast(t('saved')); }));
  $('#pngFoot').addEventListener('click', busy($('#pngFoot'), async function () { EDU.download(fileName('letterhead foot') + '.png', await png('foot')); EDU.toast(t('saved')); }));

  var css = el('style', { id: 'pageRule' }), oldTitle = ''; document.head.appendChild(css);
  function rule() { var s = paper(); css.textContent = '@page { size: ' + s.css + '; margin: 0; } #printRoot .sheet { width: ' + s.mm[0] + 'mm; height: ' + (s.mm[1] - 0.6) + 'mm; } #printRoot svg { width: ' + s.mm[0] + 'mm; height: ' + s.mm[1] + 'mm; }'; }
  function buildPrint() {
    rule(); var P = paper(), p = plan(), letter = S.withLetter && !p.sample ? S.letter : '', list = sheetsOf(p, letter), u = urls();
    if (p.next && list.length === 1 && !letter.trim()) list.push(L.framed(p, P).concat(L.prims(p.next, p.next.at, P, p.side), L.footPrims(p, P)));        /* empty sheets: the first one, and the one for page two */
    $('#printRoot').innerHTML = list.map(function (q) { return '<div class="sheet">' + L.svg(q, P, null, u) + '</div>'; }).join('');
    if (!oldTitle) oldTitle = document.title; document.title = fileName('letterhead');
  }
  window.addEventListener('beforeprint', buildPrint); window.addEventListener('afterprint', function () { if (oldTitle) document.title = oldTitle; oldTitle = ''; });
  $('#printBtn').addEventListener('click', function () { if (!ready()) return; checks(true); buildPrint(); Promise.all($$('#printRoot image').map(function (i) { return picture(i.getAttribute('href')).then(function (q) { return q.decode ? q.decode() : null; }).catch(function () { }); })).then(function () { setTimeout(function () { window.print(); }, 60); }); });

  /* ================================================================ start */
  $('#letLink').href = EDU.pageHref('apps/application-letter-writer/');
  rule(); form(); paintAll(); if (S.logo) prepare(); view();
  EDU.onLang(function () { form(); draw(); });
  window.__appTest = { state: function () { return S; }, set: function (o) { var x = norm(S); for (var k in o) x[k] = o[k]; S = norm(x); save(); form(); return prepare(); }, plan: plan, pages: function () { return sheetsOf(plan(), S.letter); }, word: wordFile, png: png, buildPrint: buildPrint, readLogo: readLogo, norm: norm, art: function () { return art; }, gstOk: gstOk, paper: paper, M: M, idle: function () { return new Promise(function (ok) { requestAnimationFrame(function () { setTimeout(ok, 320); }); }); } };
  EDU.part({ letter: 'h_letter', design: 'h_design' }); view();
})();
