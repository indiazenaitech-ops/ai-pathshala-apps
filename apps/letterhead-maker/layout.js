/* Letterhead Maker: where everything stands. One plan for the preview, the print window, the picture and the Word file.
   All sizes in points (72 = one inch). A head and a foot are lines of an exact height with up to three pieces (start, centre, end), and pictures or coloured areas that
   stand at a place of the page. word.js turns the lines into paragraphs with tabs; prims() turns them into words and boxes at places, svg() and paint() draw those.
   LAYOUT.compose(D, P, M)   D: the details (see app.js), P: { w, h } the paper, M(text, style) -> width -> plan
   LAYOUT.pages(plan, letter, P, M) -> [[prims], ...]          the sheets, with the letter on them
   LAYOUT.svg(prims, P, box) -> string;  LAYOUT.paint(ctx, prims, pictures)
   LAYOUT.DESIGNS, .IDS, .tone (colours that can be read), .rtl, .toWord(plan, ...) */
(function () {
  'use strict';
  var L = window.LETTERS, SIDE = 56.7, SEP = ' \u00b7 ';
  var CSS = { Arial: 'Arial, "Liberation Sans", "Helvetica Neue", Roboto, "Nirmala UI", "Noto Sans", sans-serif', Georgia: 'Georgia, "Noto Serif", "Nirmala UI", "Times New Roman", serif' };

  /* arr: how the words stand. where: where address and phone stand, unless the person says otherwise. rule: the line under the head */
  var DESIGNS = {
    line: { arr: 'start', font: 'Arial', where: 'head', rule: 'thick', size: 25 },
    centre: { arr: 'centre', font: 'Georgia', where: 'head', rule: 'double', size: 26, tint: 1 },
    split: { arr: 'split', font: 'Arial', where: 'head', rule: 'thin', size: 24, tint: 1 },
    band: { arr: 'start', font: 'Arial', where: 'foot', band: 'full', size: 25 },
    strip: { arr: 'start', font: 'Arial', where: 'foot', strip: 1, size: 25, tint: 1 },
    bar: { arr: 'start', font: 'Georgia', where: 'head', bar: 1, size: 24 },
    soft: { arr: 'centre', font: 'Arial', where: 'head', band: 'soft', size: 25, tint: 1 },
    frame: { arr: 'centre', font: 'Georgia', where: 'head', frame: 1, rule: 'thin', size: 25, tint: 1 },
    initial: { arr: 'split', font: 'Arial', where: 'head', mono: 1, rule: 'medium', size: 24 },
    side: { arr: 'end', font: 'Georgia', where: 'foot', rule: 'thin', size: 25, tint: 1 }
  };
  var IDS = Object.keys(DESIGNS);

  /* ------------------------------------------------------------------ colours that can be read */
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function hex(a) { return '#' + a.map(function (v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join(''); }
  function lum(h) { var v = rgb(h).map(function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
  function mix(a, b, k) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, i) { return v + (y[i] - v) * k; })); }
  var tone = {
    ink: function (h) { for (var i = 0; i < 20 && 1.05 / (lum(h) + 0.05) < 4.6; i++) h = mix(h, '#000000', 0.12); return h; },          /* on white paper */
    on: function (h) { return 1.05 / (lum(h) + 0.05) >= 4 ? '#ffffff' : '#15181b'; },                                                       /* on the colour itself */
    soft: function (h) { return mix(h, '#ffffff', 0.87); },
    dark: function (h) { return lum(h) < 0.4; }
  };

  /* ------------------------------------------------------------------ words */
  function rtl(s) { var m = /[A-Za-z\u00C0-\u024F\u0900-\u0DFF\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.exec(s || ''); return !!m && L.arab(m[0]); }
  function high(size, s) { return size * (L.arab(s) ? 1.6 : L.isIndic(s) ? 1.44 : 1.26); }
  function st(font, size, c, b) { return { font: font, size: size, c: c.replace('#', '').toLowerCase(), b: !!b }; }
  /* what belongs together in an Indian script (a letter with its signs) must not be cut */
  function signs(s) { try { return Array.from(new Intl.Segmenter().segment(s), function (q) { return q.segment; }); } catch (e) { return s.match(/[^\u0300-\u036f\u0900-\u0903\u093a-\u094f\u0981-\u0983\u09bc-\u09cd\u0a01-\u0a03\u0a3c-\u0a4d\u0a81-\u0a83\u0abc-\u0acd\u0b01-\u0b03\u0b3c-\u0b57\u0b82\u0bbe-\u0bcd\u0c00-\u0c04\u0c3e-\u0c56\u0c81-\u0c83\u0cbc-\u0cd6\u0d00-\u0d03\u0d3b-\u0d57\u200d][\u0300-\u036f\u0900-\u0903\u093a-\u094f\u0981-\u0983\u09bc-\u09cd\u0a01-\u0a03\u0a3c-\u0a4d\u0a81-\u0a83\u0abc-\u0acd\u0b01-\u0b03\u0b3c-\u0b57\u0b82\u0bbe-\u0bcd\u0c00-\u0c04\u0c3e-\u0c56\u0c81-\u0c83\u0cbc-\u0cd6\u0d00-\u0d03\u0d3b-\u0d57\u200d]*/g) || Array.from(s); } }
  function Setter(M) {
    /* the fonts of two devices are never quite the same width: a little air is kept */
    function wide(s, f) { return M(s, f) * 1.03; }
    function wrap(s, f, w) {
      var out = [], cur = '';
      s.split(/ +/).forEach(function (q) {
        if (!q) return; var next = cur ? cur + ' ' + q : q;
        if (wide(next, f) <= w) { cur = next; return; }
        if (cur) out.push(cur); cur = q;
        if (wide(q, f) > w) { cur = ''; signs(q).forEach(function (z) { if (cur && wide(cur + z, f) > w) { out.push(cur); cur = z; } else cur += z; }); }
      });
      if (cur) out.push(cur); return out;
    }
    /* lines of about the same length look calm; a last line of one word does not */
    function even(s, f, w) {
      var best = wrap(s, f, w), n = best.length; if (n < 2) return best;
      for (var k = 0.95; k > 0.4; k -= 0.05) { var t = wrap(s, f, w * k); if (t.length > n) break; best = t; } return best;
    }
    /* a long name: first smaller letters, then two lines, then three */
    function name(s, font, size, c, w) {
      var f, k, low = [0.74, 0.62, 0.5], t;
      for (var n = 1; n <= 3; n++) for (k = 1; k >= low[n - 1] - 0.001; k -= 0.04) { f = st(font, Math.round(size * k * 2) / 2, c, true); t = wrap(s, f, w); if (t.length <= n) return { f: f, t: even(s, f, w) }; }
      f = st(font, size * 0.42, c, true); return { f: f, t: even(s, f, w) };
    }
    /* phone, e-mail, website, numbers: each stays whole, the line is broken between them */
    function items(list, f, w) {
      var out = [], cur = [], n = 0, sp = wide(SEP, f);
      list.forEach(function (q) { var x = wide(q, f); if (cur.length && n + sp + x > w) { out.push(cur); cur = []; n = 0; } if (!cur.length && x > w) { wrap(q, f, w).forEach(function (z) { out.push([z]); }); return; } n += (cur.length ? sp : 0) + x; cur.push(q); });
      if (cur.length) out.push(cur); return out;
    }
    return { wide: wide, wrap: wrap, even: even, name: name, items: items };
  }
  /* an address of up to five lines, on one line: "Shop 4, MG Road, Pune". A comma is there already? Then no second one */
  function flat(s) { return tidy(s).reduce(function (a, q) { return !a ? q : a + (/[,\u060c.;:\-]$/.test(a) ? ' ' : L.arab(q) ? '\u060c ' : ', ') + q; }, ''); }
  function tidy(s) { return String(s || '').split('\n').map(function (q) { return q.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
  function one(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

  /* ------------------------------------------------------------------ the plan of the head and the foot */
  function compose(D, P, M) {
    var d = DESIGNS[D.design] || DESIGNS.line, T = Setter(M), W = P.w - 2 * SIDE, acc = D.color, ink = tone.ink(acc), DARK = '#1f2328', GREY = '#444b52';
    var name = one(D.name), tag = one(D.tag), dual = !!D.dual && !!(one(D.name2) || one(D.tag2) || flat(D.addr2)), main = name || tag || flat(D.addr) || one(D.name2), R = rtl(main);
    var where = D.where === 'head' || D.where === 'foot' ? D.where : d.where, inHead = where === 'head';
    var addr = flat(D.addr), addr2 = dual ? flat(D.addr2) : '', reach = [D.phone, D.email, D.web].map(one).filter(Boolean), ids = (D.ids || []).map(one).filter(Boolean);
    var full = d.band === 'full', soft = d.band === 'soft', top = full || soft ? 20 : d.strip ? 27 : d.frame ? 42 : 28, on = tone.on(acc);
    var nc = full ? on : d.tint ? ink : DARK, tc = full ? on : GREY, small = 9.5, F = d.font;
    var ft = st('Arial', 11, tc), fs = st('Arial', small, GREY), pics = [], lines = [], y = top;

    /* one line. p: [{ at: 's' | 'c' | 'e', runs: [{ s, ltr }], f }] */
    function row(p, o) { p = p.filter(function (q) { return q && q.runs.length; }); var h = p.reduce(function (a, q) { return Math.max(a, high(q.f.size, q.runs.map(function (r) { return r.s; }).join(''))); }, 0); o = o || {}; return { h: Math.round((o.h || h || 6) * 2) / 2, before: o.before || 0, parts: p, l: o.l || 0, rtl: o.rtl === undefined ? R : o.rtl, rule: o.rule }; }
    function gap(h) { return row([], { h: Math.max(1, h) }); }
    function words(s, f, at) { return { at: at, runs: s ? [{ s: s, ltr: !L.arab(s) }] : [], f: f }; }
    function joined(list, f, at) { var r = []; list.forEach(function (q, i) { if (i) r.push({ s: SEP }); r.push({ s: q, ltr: !L.arab(q) }); }); return { at: at, runs: r, f: f }; }
    function total(list) { return list.reduce(function (a, q) { return a + q.h + q.before + (q.rule ? thick(q.rule) : 0); }, 0); }
    function box(w, h) { var k = (D.logoSize || 1), g = D.logo; if (!g || !(g.w > 0) || !(g.h > 0)) return null; var s = Math.min(w * k / g.w, h * k / g.h); return { w: g.w * s, h: g.h * s }; }
    function atStart(x, w) { return R && !dual ? P.w - x - w : x; }

    var plate = full ? 5 : 0, logo = null, mono = !D.logo && d.mono && name && !dual ? 46 : 0, A = [], B = [], under = [];
    function pic(x, yy) {
      if (mono) { pics.push({ id: 'mono', x: x, y: yy, w: mono, h: mono, letter: signs(name.replace(/^[^A-Za-z0-9\u00C0-\u024F\u0600-\u06FF\u0900-\u0DFF]+/, '') || name)[0].toUpperCase(), c: acc, on: on, font: F, alt: '' }); return; }
      if (plate) pics.push({ id: 'box', c: '#ffffff', x: x, y: yy, w: logo.w + 2 * plate, h: logo.h + 2 * plate });
      pics.push({ id: 'logo', x: x + plate, y: yy + plate, w: logo.w, h: logo.h, alt: D.logoAlt || 'Logo' });
    }

    /* -- two languages side by side, the logo between them */
    if (dual) {
      logo = box(84, 56); var lw = logo ? logo.w + 2 * plate + 24 : 22, cw = (W - lw) / 2, sides = [[name, tag, addr], [one(D.name2), one(D.tag2), addr2]];
      if (R && !rtl(sides[1].join(' '))) sides.reverse();
      var nm = sides.map(function (s) { return s[0] ? T.name(s[0], F, 18, nc, cw) : { t: [], f: ft }; }), tg = sides.map(function (s) { return s[1] ? T.even(s[1], st('Arial', 10, tc), cw) : []; }), ad = sides.map(function (s) { return inHead && s[2] ? T.even(s[2], fs, cw) : []; });
      var pair = function (a, fa, b, fb, to, before) { for (var i = 0; i < Math.max(a.length, b.length); i++) to.push(row([words(a[i] || '', fa, 's'), words(b[i] || '', fb, 'e')], { rtl: false, before: i ? 0 : before })); };
      /* two names of different size stand on one line of writing */
      pair(nm[0].t, nm[0].f, nm[1].t, nm[1].f, A, 0); pair(tg[0], st('Arial', 10, tc), tg[1], st('Arial', 10, tc), A, 1); pair(ad[0], fs, ad[1], fs, B, 3);
      if (inHead && reach.length) T.items(reach, fs, W).forEach(function (q, i) { under.push(row([joined(q, fs, 'c')], { before: i ? 0 : 5 })); });
      var hi = total(A) + (full ? 0 : total(B)), lh = logo ? logo.h + 2 * plate : 0; if (lh > hi) { (A[0] || B[0] || (A[0] = gap(1))).before += (lh - hi) / 2; (full ? A : B).push(gap((lh - hi) / 2)); }
      if (logo) pic((P.w - logo.w) / 2 - plate, top + Math.max(0, (hi - lh) / 2));
    } else if (d.arr === 'centre') {
      logo = box(230, 50); if (logo) { pic((P.w - logo.w) / 2, top); A.push(gap(logo.h + 6)); }
      if (name) { var c1 = T.name(name, F, d.size, nc, W); c1.t.forEach(function (s) { A.push(row([words(s, c1.f, 'c')])); }); }
      if (tag) T.even(tag, ft, W).forEach(function (s, i) { A.push(row([words(s, ft, 'c')], { before: i ? 0 : 1 })); });
      if (inHead) { if (addr) T.even(addr, fs, W * 0.92).forEach(function (s, i) { B.push(row([words(s, fs, 'c')], { before: i ? 0 : 3 })); }); if (reach.length) T.items(reach, fs, W).forEach(function (q) { B.push(row([joined(q, fs, 'c')])); }); }
    } else {
      logo = box(150, 54); var pw = logo ? logo.w + 2 * plate : mono, ind = pw ? pw + 14 : 0, av = W - ind, end = d.arr === 'end' ? 'e' : 's', left = [], right = [];
      if (d.arr === 'split' && inHead) reach.forEach(function (q) { var f = st('Arial', small, GREY); while (T.wide(q, f) > W * 0.42 && f.size > 6.5) f.size -= 0.5; if (T.wide(q, f) > W * 0.42) T.wrap(q, f, W * 0.42).forEach(function (z) { right.push([z, f]); }); else right.push([q, f]); });
      var rw = right.reduce(function (a, q) { return Math.max(a, T.wide(q[0], q[1])); }, 0), lav = av - (rw ? rw + 16 : 0);
      if (name) { var n1 = T.name(name, F, d.size, nc, av); n1.t.forEach(function (s) { A.push(row([words(s, n1.f, end)], { l: ind })); }); }
      if (tag) T.even(tag, ft, lav).forEach(function (s, i) { left.push([s, ft, i ? 0 : 1]); });
      if (inHead && addr) T.even(addr, fs, lav).forEach(function (s, i) { left.push([s, fs, i ? 0 : 3]); });
      if (right.length) {
        /* the lines on the right stand beside the small lines on the left, the last ones level; a short name gives them its line too */
        var nl = A[A.length - 1], np = nl && nl.parts[0]; if (right.length > left.length && np && T.wide(np.runs[0].s, np.f) + 16 + T.wide(right[0][0], right[0][1]) <= av) { var r0 = right.shift(); np = words(r0[0], r0[1], 'e'); nl.parts.push(np); }
        while (left.length < right.length) left.push(['', fs, 0]); var off = left.length - right.length;
        left.forEach(function (q, i) { var r = right[i - off]; A.push(row([words(q[0], q[1], 's'), r ? words(r[0], r[1], 'e') : null], { l: ind, before: q[2] })); });
      } else {
        var tags = tag ? left.filter(function (q) { return q[1] === ft; }) : [];
        tags.forEach(function (q) { A.push(row([words(q[0], q[1], end)], { l: ind, before: q[2] })); });
        left.slice(tags.length).forEach(function (q) { B.push(row([words(q[0], q[1], end)], { l: full ? 0 : ind, before: q[2] })); });
        if (inHead && reach.length) T.items(reach, fs, full ? W : av).forEach(function (q) { B.push(row([joined(q, fs, end)], { l: full ? 0 : ind })); });
      }
      var tall = total(A) + (full ? 0 : total(B)), ph = logo ? logo.h + 2 * plate : mono; if (ph > tall) { if (A[0] || B[0]) (A[0] || B[0]).before += (ph - tall) / 2; else A.push(gap((ph - tall) / 2)); (full || !B.length ? A : B).push(gap((ph - tall) / 2)); }
      if (pw) pic(atStart(SIDE, pw), top + Math.max(0, (tall - ph) / 2));
    }

    /* -- the design around the words */
    lines = A;
    if (full) { var ya = top + total(A) + 14; pics.unshift({ id: 'box', c: acc, x: 0, y: 0, w: P.w, h: ya }); lines.push(gap(B.length || under.length ? 20 : 14)); lines = lines.concat(B, under); }
    else lines = lines.concat(B, under);
    var hy = total(lines);
    if (soft) { lines.push(gap(12)); pics.unshift({ id: 'box', c: tone.soft(acc), x: 0, y: 0, w: P.w, h: top + total(lines) }); }
    if (d.strip) pics.unshift({ id: 'box', c: acc, x: 0, y: 0, w: P.w, h: 9 });
    if (d.bar) pics.unshift({ id: 'box', c: acc, x: atStart(SIDE - 15, 5), y: top, w: 5, h: Math.max(20, hy) });
    var RULE = { thick: { w: 2, c: acc }, medium: { w: 1.5, c: acc }, double: { w: 0.75, c: acc, k: 'double' }, thin: { w: 0.75, c: mix(acc, '#9aa1a8', 0.55) } }[d.rule];
    if (RULE) lines.push(row([], { h: d.arr === 'split' || d.rule === 'thick' ? 7 : 6, rule: RULE }));
    var end1 = top + total(lines); lines.push(gap(22));

    /* -- from page two: only the name, small */
    var next = null;
    if (D.next === 'small') {
      var nx = [], np2 = [], t2 = 26, f2 = st(F, 11.5, full ? on : nc, true), at2 = d.arr === 'centre' ? 'c' : d.arr === 'end' ? 'e' : 's', cut = function (s, w) { return T.wrap(s, f2, w)[0] || ''; };
      if (full || soft) t2 = 12; if (d.frame) t2 = 40;
      if (dual) { var s2 = [name, one(D.name2)]; if (R && !rtl(s2[1])) s2.reverse(); f2.size = 10.5; nx.push(row([words(cut(s2[0], W * 0.47), f2, 's'), words(cut(s2[1], W * 0.47), f2, 'e')], { rtl: false })); }
      else nx.push(row([words(cut(name || tag, W), f2, at2)]));
      if (full || soft) { nx.push(gap(8)); np2.push({ id: 'box', c: full ? acc : tone.soft(acc), x: 0, y: 0, w: P.w, h: t2 + total(nx) }); }
      if (d.strip) np2.push({ id: 'box', c: acc, x: 0, y: 0, w: P.w, h: 9 });
      if (d.bar) np2.push({ id: 'box', c: acc, x: atStart(SIDE - 15, 5), y: t2, w: 5, h: total(nx) });
      if (RULE) nx.push(row([], { h: 4, rule: RULE }));
      var ne = t2 + total(nx); nx.push(gap(18)); next = { lines: nx, pics: np2, at: t2, end: ne, bottom: t2 + total(nx) };
    }

    /* -- the foot: address and phone when they stand there, then registered office, numbers, licences */
    var fl = [], fp = [], ff = st('Arial', 8.5, GREY), at = d.arr === 'end' && !dual ? 'e' : 'c', fa = [];
    if (!inHead) { [addr, addr2].forEach(function (s) { if (s) T.even(s, ff, W).forEach(function (q) { fa.push(row([words(q, ff, at)], { rtl: rtl(s) })); }); }); if (reach.length) T.items(reach, ff, W).forEach(function (q) { fa.push(row([joined(q, ff, at)])); }); }
    if (one(D.office)) T.even(flat(D.office), ff, W).forEach(function (q) { fa.push(row([words(q, ff, at)], { rtl: rtl(D.office) })); });
    if (ids.length) T.items(ids, ff, W).forEach(function (q) { fa.push(row([joined(q, ff, at)], { rtl: rtl(q.join(' ')) })); });
    if (fa.length) { if (!d.strip && !full) fl.push(row([], { h: 6, rule: { w: 0.75, c: RULE ? RULE.c : mix(acc, '#9aa1a8', 0.55), at: 'top' } })); fl = [gap(12)].concat(fl, fa); }
    var footAt = d.strip || full ? 18 : d.frame ? 36 : 24, fh = total(fl);
    if (d.strip || full) fp.push({ id: 'box', c: acc, x: 0, y: P.h - 9, w: P.w, h: 9 });
    return {
      design: D.design, rtl: R, text: main, color: acc, ink: full && tone.dark(acc), font: 'Arial', size: 11, side: SIDE, where: where, dual: dual,
      frame: d.frame ? { w: 1.25, at: 22, c: acc } : null,
      head: { lines: lines, pics: pics, at: top, end: end1, bottom: top + total(lines) }, next: next,
      foot: { lines: fl, pics: fp, at: footAt, h: fh, top: P.h - footAt - fh }, bottom: Math.max(56, footAt + fh)
    };
  }
  function thick(r) { return r.k === 'double' ? 3 * r.w : r.w; }

  /* ------------------------------------------------------------------ lines -> words and boxes at places. Word puts the writing line of an exact line at 80 % of its height */
  function prims(b, y, P, side) {
    var out = b.pics.map(function (p) { return p.id === 'box' ? { t: 'box', x: p.x, y: p.y, w: p.w, h: p.h, c: p.c } : p.id === 'mono' ? { t: 'mono', p: p } : { t: 'pic', p: p }; }), x0 = side, x1 = P.w - side;
    b.lines.forEach(function (l) {
      y += l.before; if (l.rule && l.rule.at === 'top') rule(l.rule);
      l.parts.forEach(function (p) {
        var a = p.at === 'c' ? 'm' : (p.at === 's') !== !!l.rtl ? 'l' : 'r', s = p.runs.map(function (r) { return r.s; }).join(''), way = p.runs.length > 1 ? !!l.rtl : rtl(s);
        out.push({ t: 'text', x: a === 'm' ? (x0 + x1) / 2 : a === 'l' ? x0 + (l.rtl ? 0 : l.l) : x1 - (l.rtl ? l.l : 0), y: y + 0.8 * l.h, s: way && p.runs.length > 1 ? p.runs.map(function (r) { return r.ltr ? '\u2066' + r.s + '\u2069' : r.s; }).join('') : s, f: p.f, a: a, rtl: way });
      });
      y += l.h; if (l.rule && l.rule.at !== 'top') rule(l.rule);
    });
    function rule(r) { if (r.k === 'double') { out.push({ t: 'box', x: x0, y: y, w: x1 - x0, h: r.w, c: r.c }, { t: 'box', x: x0, y: y + 2 * r.w, w: x1 - x0, h: r.w, c: r.c }); } else out.push({ t: 'box', x: x0, y: y, w: x1 - x0, h: r.w, c: r.c }); y += thick(r); }
    return out;
  }
  /* the frame around the page: Word measures to the outer edge */
  function framed(p, P) { if (!p.frame) return []; var f = p.frame, a = f.at, w = f.w, c = f.c; return [[a, a, P.w - 2 * a, w], [a, P.h - a - w, P.w - 2 * a, w], [a, a, w, P.h - 2 * a], [P.w - a - w, a, w, P.h - 2 * a]].map(function (q) { return { t: 'box', x: q[0], y: q[1], w: q[2], h: q[3], c: c }; }); }
  function headPrims(p, P) { return prims(p.head, p.head.at, P, p.side); }
  function footPrims(p, P) { return prims(p.foot, p.foot.top, P, p.side); }

  /* the letter on its sheets, broken into lines the way Word does it (nearly: the last word of a line may differ) */
  function pages(p, letter, P, M) {
    var first = framed(p, P).concat(headPrims(p, P), footPrims(p, P)), later = p.next ? framed(p, P).concat(prims(p.next, p.next.at, P, p.side), footPrims(p, P)) : first;
    var list = [first.slice()], y = p.head.bottom, end = P.h - p.bottom, W = P.w - 2 * p.side, f = st('Arial', p.size, '#15181b'), T = Setter(M);
    if (letter && letter.trim()) letter.replace(/\s+$/, '').split('\n').forEach(function (q) {
      var way = q.trim() ? rtl(q) : p.rtl, h = p.size * 1.15 * (L.isIndic(q) ? 1.33 : 1.15), rows = q.trim() ? T.wrap(q.replace(/\t/g, '    '), f, W * 1.03) : [''];
      rows.forEach(function (s) { if (y + h > end + 0.5) { list.push(later.slice()); y = p.next ? p.next.bottom : p.head.bottom; } if (s) list[list.length - 1].push({ t: 'text', x: way ? P.w - p.side : p.side, y: y + h * 0.78, s: s, f: f, a: way ? 'r' : 'l', rtl: way }); y += h; });
    });
    return list;
  }

  /* ------------------------------------------------------------------ drawing */
  function esc(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function n2(v) { return Math.round(v * 100) / 100; }
  function monoText(p) { var z = p.h * 0.6 * (L.isIndic(p.letter) ? 0.86 : 1); return { x: p.x + p.w / 2, y: p.y + p.h / 2 + z * 0.35, z: z }; }
  /* box: { x, y, w, h } the part of the page to show; pics: { logo: address of the picture } */
  function svg(list, P, box, pics) {
    var b = box || { x: 0, y: 0, w: P.w, h: P.h };
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + [b.x, b.y, b.w, b.h].map(n2).join(' ') + '" aria-hidden="true" focusable="false"><rect x="0" y="0" width="' + n2(P.w) + '" height="' + n2(P.h) + '" fill="#fff"/>' + list.map(function (q) {
      if (q.t === 'box') return '<rect x="' + n2(q.x) + '" y="' + n2(q.y) + '" width="' + n2(q.w) + '" height="' + n2(q.h) + '" fill="' + q.c + '"/>';
      if (q.t === 'pic') return pics && pics[q.p.id] ? '<image x="' + n2(q.p.x) + '" y="' + n2(q.p.y) + '" width="' + n2(q.p.w) + '" height="' + n2(q.p.h) + '" preserveAspectRatio="none" href="' + esc(pics[q.p.id]) + '"/>' : '';
      if (q.t === 'mono') { var m = monoText(q.p); return '<rect x="' + n2(q.p.x) + '" y="' + n2(q.p.y) + '" width="' + n2(q.p.w) + '" height="' + n2(q.p.h) + '" fill="' + q.p.c + '"/><text x="' + n2(m.x) + '" y="' + n2(m.y) + '" text-anchor="middle" font-size="' + n2(m.z) + '" font-weight="700" fill="' + q.p.on + '" style="font-family:' + esc(CSS[q.p.font]) + '">' + esc(q.p.letter) + '</text>'; }
      return '<text x="' + n2(q.x) + '" y="' + n2(q.y) + '" text-anchor="' + (q.a === 'm' ? 'middle' : (q.a === 'l') !== q.rtl ? 'start' : 'end') + '"' + (q.rtl ? ' direction="rtl"' : ' direction="ltr"') + ' font-size="' + q.f.size + '"' + (q.f.b ? ' font-weight="700"' : ' font-weight="400"') + ' fill="#' + q.f.c + '" style="font-family:' + esc(CSS[q.f.font]) + '">' + esc(q.s) + '</text>';
    }).join('') + '</svg>';
  }
  function fontOf(f) { return (f.b ? '700 ' : '400 ') + f.size + 'px ' + CSS[f.font]; }
  function paint(g, list, pics) {
    g.textBaseline = 'alphabetic';
    list.forEach(function (q) {
      if (q.t === 'box') { g.fillStyle = q.c; g.fillRect(q.x, q.y, q.w, q.h); }
      else if (q.t === 'pic') { if (pics[q.p.id]) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(pics[q.p.id], q.p.x, q.p.y, q.p.w, q.p.h); } }
      else if (q.t === 'mono') { var m = monoText(q.p); g.fillStyle = q.p.c; g.fillRect(q.p.x, q.p.y, q.p.w, q.p.h); g.fillStyle = q.p.on; g.direction = 'ltr'; g.textAlign = 'center'; g.font = '700 ' + m.z + 'px ' + CSS[q.p.font]; g.fillText(q.p.letter, m.x, m.y); }
      else { g.fillStyle = '#' + q.f.c; g.font = fontOf(q.f); g.direction = q.rtl ? 'rtl' : 'ltr'; g.textAlign = q.a === 'm' ? 'center' : q.a === 'l' ? 'left' : 'right'; g.fillText(q.s, q.x, q.y); }
    });
  }

  /* ------------------------------------------------------------------ the plan -> what word.js writes. asPic: the whole head as one picture */
  function toWord(p, P, letter, asPic) {
    /* Word knows one distance from the top edge for every head: the one of page two may start higher or lower, the difference is a line of air */
    var W = P.w - 2 * p.side, start = p.next ? Math.min(p.head.at, p.next.at) : p.head.at;
    function conv(b, z) { var o = conv2(b, z), d = z === 'foot' ? 0 : b.at - start; if (d > 0) o.lines.unshift({ h: d, runs: [] }); return o; }
    function conv2(b, z) {
      if (asPic && (z !== 'foot' || b.lines.length)) {
        var alt = plain(b), h = z === 'foot' ? b.h + 0.01 : b.end - b.at;
        return { pics: [{ id: z, x: 0, y: z === 'foot' ? b.top : 0, w: P.w, h: z === 'foot' ? P.h - b.top : b.end + 1, alt: alt }], lines: z === 'foot' ? [{ h: h, runs: [] }] : [{ h: h, runs: [] }, { h: b.bottom - b.end, runs: [] }] };
      }
      return { pics: b.pics.map(function (q) { return q.id === 'box' ? { id: 'c' + q.c, x: q.x, y: q.y, w: q.w, h: q.h } : q; }), lines: b.lines.map(function (l) {
        var o = { h: l.h, before: l.before, rtl: l.rtl, runs: [], tabs: [] }; if (l.rule) o.rule = { w: l.rule.w, c: l.rule.c.replace('#', ''), k: l.rule.k, at: l.rule.at };
        var only = l.parts.length === 1 ? l.parts[0].at : ''; if (l.l) o.l = l.l;
        if (only === 'c') o.jc = 'center'; else if (only === 'e') { o.jc = 'right'; o.l = 0; }
        l.parts.forEach(function (q) { if (!only && q.at !== 's') { o.tabs.push({ x: q.at === 'c' ? W / 2 : W, k: q.at === 'c' ? 'center' : 'right' }); o.runs.push({ tab: true }); } q.runs.forEach(function (r) { o.runs.push({ s: r.s, st: q.f, ltr: !!r.ltr && !!l.rtl }); }); });
        return o;
      }) };
    }
    var body = letter && letter.trim() ? letter.replace(/\s+$/, '').split('\n').map(function (q) { return { s: q, rtl: q.trim() ? rtl(q) : p.rtl }; }) : [];
    return { w: P.w, h: P.h, side: p.side, top: p.next ? p.next.bottom : p.head.bottom, bottom: p.bottom, headAt: start, footAt: p.foot.at, head: conv(p.head, 'head'), next: p.next ? conv(p.next, 'next') : null, foot: conv(p.foot, 'foot'), frame: p.frame ? { w: p.frame.w, at: p.frame.at, c: p.frame.c.replace('#', '') } : null, body: body, rtl: p.rtl, font: p.font, size: p.size, mainText: p.text };
  }
  /* the words of a head or foot, line by line */
  function plain(b) { return b.lines.map(function (l) { return l.parts.map(function (q) { return q.runs.map(function (r) { return r.s; }).join(''); }).join(' | '); }).filter(Boolean).join('\n'); }

  window.LAYOUT = { DESIGNS: DESIGNS, IDS: IDS, compose: compose, pages: pages, headPrims: headPrims, footPrims: footPrims, prims: prims, svg: svg, paint: paint, fontOf: fontOf, toWord: toWord, plain: plain, tone: tone, rtl: rtl, flat: flat, tidy: tidy, framed: framed };
})();
