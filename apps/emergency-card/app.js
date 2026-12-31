/* Emergency Card & Helplines (apps/emergency-card). The cards stay on this device (EDU.store('emergency-card')); nothing here ever dials by itself. */
(function () {
  'use strict';
  const E = window.ECARD, store = EDU.store('emergency-card'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), W = window.EC_WORLD || null, SAMPLE_TEL = W ? W.tel : '98765 43210', KEY = W ? 'w_' : '';      /* W = outside India (world.js): kinds of card, one's own numbers, other languages and paper */
  EDU.init({ slug: 'emergency-card', title: 'app_title', waKey: 'shell_wa_tool' });
  let D = E.clean(store.get(KEY + 'book', null)), before = null, note = '', timer = 0;
  const opt = Object.assign({ lang: '', qr: false, copies: 1, bg: 'red', off: [] }, (() => { const o = store.get(KEY + 'opt', null); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; })());
  const CODES = W ? W.langs.map((l) => l[0]) : EDU.LANGS.map((l) => l.code), info = W ? W.info : EDU.langInfo, BGS = { red: ['#7d0f12', '#c22a22'], dark: ['#07090b', '#1c2229'], light: ['#f6f1e8', '#dde7ea'] };
  if (!CODES.includes(opt.lang)) opt.lang = ''; opt.qr = opt.qr === true; if (![1, 2, 3, 4].includes(opt.copies)) opt.copies = 1; if (!BGS[opt.bg]) opt.bg = 'red'; opt.off = Array.isArray(opt.off) ? opt.off.filter((x) => typeof x === 'string') : [];
  const save = () => store.set(KEY + 'book', D), saveOpt = () => store.set(KEY + 'opt', opt), cur = () => D.cards.find((c) => c.id === D.cur), copy = (x) => JSON.parse(JSON.stringify(x));

  /* ---------- words of the card: its own language if one was chosen ---------- */
  const usual = () => (W && EDU.lang === 'en' ? W.home : EDU.lang), L = () => opt.lang || usual(), words = W ? W.words : (lang) => (k) => (window.APP_STRINGS[lang] || {})[k] || window.APP_STRINGS.en[k] || k;
  const nice = (lang) => (s) => new Intl.DateTimeFormat(W ? W.tag(lang) : lang + '-IN', { numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(s + 'T00:00:00Z'));
  /* Urdu on the card is in the plain (Naskh) letters: small Nastaliq is hard to read and needs double the height */
  const stack = (lang) => { const f = info(lang).font; return (f && lang !== 'ur' ? '"' + f + '", ' : '') + 'system-ui, "Segoe UI", Roboto, "Noto Sans", "Nirmala UI", sans-serif'; };
  const fonts = {};
  function ensureFont(lang) {                                        /* the shell loads only the page language's letters */
    const f = info(lang).font; if (!f || lang === 'ur' || fonts[f] || EDU.langInfo(EDU.lang).font === f || (location.protocol === 'file:' && !navigator.onLine)) return; fonts[f] = 1;
    document.head.appendChild(el('link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=' + f.replace(/ /g, '+') + ':wght@400;600;700&display=swap', onload: () => document.fonts && document.fonts.ready.then(outSoon) }));
  }
  function sample(lang) { if (W) return Object.assign(E.blank(), { id: 'sample' }, W.sample(lang, cur().kind)); const T = words(lang); return Object.assign(E.blank(), { id: 'sample', name: T('s_name'), blood: 'B+', age: '65', year: +E.CHECKED.slice(0, 4), who: [{ n: T('who_ph'), p: SAMPLE_TEL }], alg: T('s_alg'), ill: T('s_ill'), med: T('s_med') }); }
  const title = (c) => c.name.trim() || t('new_p');

  /* ---------- the two sides of a wallet card ---------- */
  function svg(q) {
    const n = q.size, Q = E.QR.quiet, all = n + 2 * Q; let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n;) { if (!q.modules[y][x]) { x++; continue; } const a = x; while (x < n && q.modules[y][x]) x++; d += 'M' + (a + Q) + ' ' + (y + Q) + 'h' + (x - a) + 'v1h-' + (x - a) + 'z'; }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + all + ' ' + all + '" shape-rendering="crispEdges" aria-hidden="true"><path fill="#000" d="' + d + '"/></svg>';
  }
  function code(c, lang) {                                           /* too long: first without the heading and the 112 line, then with the shorter English labels. A plain "-" in B-: some readers show the real minus sign as rubbish */
    const at = (l, brief) => E.text(c, words(l), nice(l), brief).replace(/−/g, '-'), list = [at(lang), at(lang, true)]; if (lang !== 'en') list.push(at('en', true)); return E.qr(list, window.QRGen);
  }
  const user = (tag, cls, text) => el(tag, { class: cls + ' no-i18n', dir: 'auto', text });
  function side(c, back, lang, q) {
    const T = words(lang), dir = info(lang).dir, f = el('div', { class: 'wf', lang, dir, style: { fontFamily: stack(lang) } }), box = el('div', { class: 'wc', 'data-side': back ? 'back' : 'front' }, f), a = E.age(c, T, nice(lang));
    if (!back) {
      f.append(el('div', { class: 'wf-top' }, el('b', { class: 'no-i18n', text: 'SOS' }), el('span', { text: T('title_c') })),
        el('div', { class: 'wf-b' }, el('div', { class: 'wf-id' }, el('div', {}, user('p', 'wf-n', c.name.trim()), a ? el('p', { class: 'wf-a', text: a[0] + ': \u2068' + a[1] + '\u2069' }) : '', W && c.kind === 'child' && c.school.trim() ? el('p', { class: 'wf-a' }, T('school') + ': ', el('bdi', { class: 'no-i18n', text: c.school.trim() })) : ''), c.blood ? el('div', { class: 'wf-bl' }, el('span', { text: T('f_blood') }), el('b', { class: 'no-i18n', dir: 'ltr', text: c.blood })) : ''),
          el('div', {}, E.callers(c).length ? el('p', { class: 'wf-h', text: T('call_c') }) : '', ...E.callers(c).map((w) => el('div', { class: 'wf-c' }, w.n ? user('span', '', w.n) : '', el('b', { class: 'no-i18n', dir: 'ltr', text: w.p }))))));
    } else {
      const facts = E.facts(c, T, W ? ['school'] : null); if (!facts.length && !q) f.classList.add('bare');
      f.append(el('div', { class: 'wf-b' }, el('div', { class: 'wf-back' + (q ? ' has-qr' : ''), style: { '--qr': q ? q.mm : 0 } }, el('div', {}, ...facts.map((x) => el('p', { class: 'wf-f ' + x[0] }, x[1] ? el('span', { text: x[1] + ': ' }) : '', el('bdi', { class: 'no-i18n', text: E.glue(x[2]) })))), q ? el('div', { html: svg(q.q) }) : '')),
        el('p', { class: 'wf-112', text: T('c112') }));
    }
    fit(box, f); return box;
  }
  /* both sides; a code that leaves too little room for the words is left out, and "no" says so */
  function both(c, lang, want) {
    const q = want ? code(c, lang) : null, a = side(c, false, lang); let b = side(c, true, lang, q), no = want && !q;
    if (q && b.dataset.over) { const bare = side(c, true, lang); if (!bare.dataset.over) { b = bare; no = true; } }
    return { a, b, no, over: !!(a.dataset.over || b.dataset.over) };
  }
  /* the largest letters with which everything is on the card; below 0.62 (5 points) nobody reads it any more: data-over */
  function fit(box, f) {
    const b = f.querySelector('.wf-b'), ok = () => b.scrollHeight <= b.clientHeight && b.scrollWidth <= b.clientWidth; $('measure').append(box); let fs = 1.16;
    if (!f.classList.contains('bare')) for (; ; fs -= 0.03) { f.style.setProperty('--fs', fs.toFixed(2)); if (ok()) break; if (fs <= 0.62) { box.dataset.over = '1'; break; } }
    f.style.setProperty('--fs', (fs * 0.985).toFixed(3)); box.dataset.fs = fs.toFixed(2); box.remove();
  }

  /* ---------- part 1: the form ---------- */
  function undoable(msg, fn) { const old = copy(D); fn(); before = old; note = msg; save(); form(); people(); }
  $('btn-undo').onclick = () => { if (before) { D = before; before = null; save(); form(); people(); } };
  function undoBar() { $('undo').hidden = !before; $('undo-t').textContent = note; }
  function select(id, to) { D.cur = id; before = null; save(); form(); people(); if (to) $('name').focus(); }
  function people() {
    const chips = (add) => D.cards.map((c) => el('button', { type: 'button', class: 'chip no-i18n', 'data-id': c.id, 'aria-pressed': String(c.id === D.cur), text: title(c), onclick: () => { select(c.id); if (!add) out(); } }));
    $('people1').replaceChildren(...chips(true), el('button', { type: 'button', class: 'chip', id: 'add', hidden: D.cards.length >= E.CARDS, text: '+ ' + t('add_p'), onclick: () => { const free = D.cards.find(E.isEmpty); if (free) return select(free.id, true); const c = E.blank(); D.cards.push(c); select(c.id, true); } }));
    $('people2').replaceChildren(...(D.cards.length > 1 ? chips(false) : [])); $('people2').hidden = D.cards.length < 2;
  }
  function rows() {
    const c = cur(); $('more').hidden = c.who.length >= E.PEOPLE; $('pick').hidden = !(navigator.contacts && navigator.contacts.select);
    $('who').replaceChildren(...c.who.map((w, i) => {
      const n = el('input', { type: 'text', maxlength: String(E.MAX.n), autocomplete: 'off', 'data-who': i, placeholder: i ? null : W ? W.sample(L(), c.kind).who[0].n : t('who_ph') }), p = el('input', { type: 'tel', maxlength: '20', autocomplete: 'off', dir: 'ltr', 'data-tel': i, placeholder: i ? null : SAMPLE_TEL }), odd = el('p', { class: 'odd', role: 'status' });
      const look = () => { const k = E.odd(w.p); odd.hidden = !k; odd.textContent = k ? t('tel_q', { n: k }) : ''; }; n.value = w.n; p.value = w.p; look();
      n.oninput = () => { w.n = n.value; typed(); }; p.oninput = () => { w.p = p.value; if (!odd.hidden) look(); typed(); }; p.addEventListener('blur', look);
      return el('div', { class: 'whorow' }, el('div', { class: 'pair2' }, el('label', { class: 'field' }, el('span', { text: t('who') }), n), el('label', { class: 'field' }, el('span', { text: t('phone') }), p)), odd);
    }));
  }
  function form() {
    const c = cur(), today = new Date(); $('blood').replaceChildren(el('option', { value: '', text: t('b_none') }), ...E.BLOOD.map((b) => el('option', { value: b, text: '\u200e' + b + '\u200e' })));
    ['name', 'blood', 'dob', 'age'].concat(E.FREE).forEach((k) => { $(k).value = c[k]; }); $('dob').max = E.iso(today); rows(); if (W) kindShow();
    const other = D.cards.filter((x) => x.id !== c.id && (E.callers(x).length || x.doc.trim() || x.addr.trim())); $('samebox').hidden = !other.length; $('same').replaceChildren(el('option', { value: '', text: '' }), ...other.map((x) => el('option', { value: x.id, text: title(x) }))); $('same').value = '';
    undoBar(); faces();
  }
  function typed() { before = null; undoBar(); save(); clearTimeout(timer); timer = setTimeout(faces, 140); }
  ['name'].concat(E.FREE).filter((k) => !E.EXTRA[k]).forEach((k) => { $(k).oninput = () => { cur()[k] = $(k).value; if (k === 'name') document.querySelectorAll('.people .chip[data-id="' + D.cur + '"]').forEach((b) => { b.textContent = title(cur()); }); typed(); }; });
  $('blood').onchange = () => { cur().blood = $('blood').value; typed(); };
  $('dob').oninput = () => { const c = cur(), v = $('dob').value; c.dob = E.dobOk(v) ? v : ''; if (c.dob) { c.age = $('age').value = ''; c.year = 0; } typed(); };
  $('age').oninput = () => { const c = cur(), v = E.digits($('age').value); c.age = v !== '' && +v <= 120 ? String(+v) : ''; c.year = c.age === '' ? 0 : new Date().getFullYear(); if (c.age !== '') c.dob = $('dob').value = ''; typed(); };
  ['dob', 'age'].forEach((k) => $(k).addEventListener('blur', () => { const v = cur()[k]; if ($(k).value && $(k).value !== v) $(k).value = v; }));   /* 999 years or a day in the future: not on the card, so not in the field either */
  $('more').onclick = () => { const c = cur(); if (c.who.length < E.PEOPLE) { c.who.push({ n: '', p: '' }); save(); rows(); document.querySelector('[data-who="' + (c.who.length - 1) + '"]').focus(); } };
  $('pick').onclick = async () => {                                  /* Android phones: the person chooses from the phone's own list, the tool sees only what was chosen */
    let got = []; try { got = await navigator.contacts.select(['name', 'tel'], { multiple: true }); } catch (e) { return; } const c = cur();
    (got || []).forEach((g) => { const p = String((g.tel || [])[0] || '').slice(0, E.MAX.p), n = String((g.name || [])[0] || '').slice(0, E.MAX.n); if (!p) return; let w = c.who.find((x) => !x.n.trim() && !x.p.trim()); if (!w && c.who.length < E.PEOPLE) c.who.push(w = {}); if (w) Object.assign(w, { n, p }); });
    rows(); typed();
  };
  $('same').onchange = () => { const from = D.cards.find((c) => c.id === $('same').value); if (from) undoable(t('same_ok'), () => { D.cards = D.cards.map((c) => (c.id === D.cur ? E.borrow(c, from) : c)); }); };
  $('del').onclick = () => { const c = cur(); if (E.isEmpty(c) && D.cards.length < 2) return; undoable(t('deleted', { name: title(c) }), () => { const i = D.cards.indexOf(c); D.cards.splice(i, 1); if (!D.cards.length) D.cards.push(E.blank()); D.cur = D.cards[Math.min(i, D.cards.length - 1)].id; }); };
  $('form').onsubmit = (e) => e.preventDefault(); $('go').onclick = () => { if (!E.ready(cur())) return must(); EDU.pane.reveal($('need')); out(); };
  function faces() {
    const c = cur(), none = E.isEmpty(c), lang = L(), d = none ? sample(lang) : c; ensureFont(lang); $('secret').hidden = !E.secretIn(c);
    const p = both(d, lang, opt.qr && !none), two = [p.a, p.b], over = p.over;
    $('faces').replaceChildren(...two.map((x, i) => el('figure', {}, x, el('figcaption', {}, none ? el('b', { text: t('print_col_ex') + ' · ' }) : '', t(i ? 'back' : 'front'))))); $('faces').dataset.sample = none ? '1' : '0'; if (over) $('faces').append(el('p', { class: 'callout danger small', role: 'status', id: 'over', text: t('long_c') }));
  }

  /* ---------- part 2: print and share ---------- */
  function must() { const c = cur(), to = c.name.trim() ? document.querySelector('[data-tel]') : $('name'); EDU.toast(t('need'), 4000); EDU.pane.reveal(to); to.focus(); }
  $('need-go').onclick = must;
  const good = () => D.cards.filter(E.ready), chosen = () => good().filter((c) => !opt.off.includes(c.id));
  let P = { pages: [], over: [], noqr: [], ready: false }, outTimer = 0;
  const outSoon = () => { clearTimeout(outTimer); outTimer = setTimeout(() => { faces(); out(); }, 60); };
  function sheets() {
    const lang = L(), T = words(lang), real = good().length > 0, list = real ? chosen() : [sample(lang)], cells = []; P = { pages: [], over: [], noqr: [], ready: real && list.length > 0 };
    list.forEach((c) => {
      const p = both(c, lang, opt.qr); if (p.no) P.noqr.push(title(c)); if (p.over) P.over.push(title(c));
      for (let i = 0; i < opt.copies; i++) { const pair = el('div', { class: 'cut', 'data-card': c.id }, p.a.cloneNode(true), p.b.cloneNode(true)); pair.dir = info(lang).dir; cells.push(pair); }
    });
    for (let i = 0; i < cells.length; i += 4) P.pages.push(el('div', { class: 'pgbox' }, el('div', { class: 'pg' }, el('p', { lang, dir: info(lang).dir, style: { fontFamily: stack(lang) }, text: '✂ ' + T('cut') }), ...cells.slice(i, i + 4))));
  }
  function out() {
    clearTimeout(outTimer); const c = cur(), ok = E.ready(c), all = good(), lang = L(), d = ok ? c : sample(lang); ensureFont(lang); $('need').hidden = ok; sheets(); $('ex-card').hidden = all.length > 0; $('ex-lock').hidden = $('ex-wa').hidden = ok;
    $('who-pr').hidden = all.length < 2; $('prints').replaceChildren(...all.map((x) => { const i = el('input', { type: 'checkbox', 'data-print': x.id }); i.checked = !opt.off.includes(x.id); i.onchange = () => { opt.off = opt.off.filter((k) => k !== x.id && D.cards.some((y) => y.id === k)).concat(i.checked ? [] : [x.id]); saveOpt(); paperPreview(); }; return el('div', {}, el('label', { class: 'check' }, i, el('span', { class: 'no-i18n', text: x.name.trim() }))); }));
    paperPreview(true); $('msg').lang = lang; $('msg').dir = info(lang).dir; $('msg').textContent = E.text(d, words(lang), nice(lang)); $('b-wa').href = ok ? 'https://wa.me/?text=' + encodeURIComponent($('msg').textContent) : 'https://wa.me/'; if (W) sendLinks(ok);
    document.querySelectorAll('#bgs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bg === opt.bg))); $('ghost').className = 'ghost no-i18n' + (opt.bg === 'light' ? ' ink' : ''); lock($('lock'), d, lang, opt.bg); $('lock-long').hidden = !lock.last.over;
  }
  function paperPreview(done) {
    if (!done) sheets(); const names = (a) => (good().length > 1 && a.length ? a.join(', ') + ': ' : ''); $('pages').replaceChildren(...P.pages); $('pages').classList.toggle('many', P.pages.length > 1); $('pages').hidden = !P.pages.length;
    $('long').hidden = !P.over.length; $('long').textContent = names(P.over) + t('long_c'); $('qr-no').hidden = !P.noqr.length; $('qr-no').textContent = names(P.noqr) + t('qr_no');
  }
  $('qr').onchange = () => { opt.qr = $('qr').checked; saveOpt(); paperPreview(); faces(); }; $('copies').onchange = () => { opt.copies = +$('copies').value; saveOpt(); paperPreview(); };
  $('lang').onchange = () => { opt.lang = $('lang').value === usual() ? '' : $('lang').value; saveOpt(); if (W) rows(); faces(); out(); };

  /* ---------- the picture for the lock screen: 1080 x 2400, words only between the clock and the buttons ---------- */
  const TOP = 790, END = 2010, X0 = 80, X1 = 1000, PRIVATE = W ? ['addr', 'school', 'fetch', 'key'] : ['addr'], STRIP = W ? 'c_lock' : 'c112';      /* anyone can look at a lost phone; W has another meaning inside lock() */
  function lock(cv, c, lang, bg) {
    const x = cv.getContext('2d'), T = words(lang), rtl = info(lang).dir === 'rtl', fam = stack(lang), dark = bg === 'dark', a = X0 + 46, b = X1 - 46, W = b - a;
    const ink = dark ? '#ffffff' : '#14171a', red = dark ? '#ff9d92' : '#a3201a', seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter(lang, { granularity: 'grapheme' }) : null, letters = (s) => (seg ? Array.from(seg.segment(s), (g) => g.segment) : Array.from(s));
    const round = (l, u, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(l, u, w, h, r); else x.rect(l, u, w, h); };
    const font = (px, w) => { x.font = w + ' ' + Math.round(px) + 'px ' + fam; };
    function wrap(s, max, first) {                                    /* first = room on the first line, when a label stands before it */
      const res = [], all = max; let line = ''; if (first !== undefined) { max = first; if (x.measureText(s.split(/[ \n\t]+/)[0]).width > first) { res.push(''); max = all; } } res.push = (l) => { max = all; return Array.prototype.push.call(res, l); };
      s.split(/[ \n\t]+/).filter(Boolean).forEach((word) => { const next = line ? line + ' ' + word : word; if (x.measureText(next).width <= max) { line = next; return; } if (line) res.push(line); line = '';
        if (x.measureText(word).width <= max) { line = word; return; } letters(word).forEach((g) => { if (line && x.measureText(line + g).width > max) { res.push(line); line = ''; } line += g; }); });
      if (line) res.push(line); return res;
    }
    function put(s, y, px, w, color, max, end) { font(px, w); x.fillStyle = color; x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl === !end ? 'right' : 'left'; x.fillText(s, rtl === !end ? b : a, y, max || W); }
    function run(s, y0, paint) {
      let y = y0 + 118; const block = (text, px, w, color, max) => { font(px * s, w); wrap(text, max || W).forEach((l) => { y += px * s * 1.34; if (paint) put(l, y - px * s * 0.34, px * s, w, color, max); }); };
      const line = () => { y += 20 * s; if (paint) { x.fillStyle = dark ? '#3a434d' : '#dcdcdc'; x.fillRect(a, y, W, 3); } y += 20 * s; };
      const top = y; let room = W; if (c.blood) { const bw = 236, bh = 168, bx = rtl ? a : b - bw; room = W - bw - 34; if (paint) { x.fillStyle = '#b3261e'; round(bx, top + 22, bw, bh, 26); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.direction = 'ltr'; font(104, 800); x.fillText(c.blood, bx + bw / 2, top + 112, bw - 24); font(32, 600); x.fillText(T('f_blood'), bx + bw / 2, top + 164, bw - 20); } }
      y += 10; block(c.name.trim(), 80, 800, ink, room); if (c.age !== '') { const g = E.age(c, T, String); y += 6 * s; block(g[0] + ': \u2068' + g[1].replace(' ', '\u00a0') + '\u2069', 42, 600, ink, room); } if (c.blood) y = Math.max(y, top + 204); line();
      block(T('call_c'), 38, 700, red); E.callers(c).forEach((w, i) => {      /* name and number on one line if there is room */
        const px = 76 * s; if (i) y += 8 * s; font(46 * s, 600); const nw = w.n ? x.measureText(w.n).width : 0; font(px, 800); const pw = Math.min(W, x.measureText(w.p).width), one = nw && nw + pw + 30 <= W;
        if (nw && !one) block(w.n, 46, 600, ink); y += px * 1.24; if (!paint) return; if (one) put(w.n, y - px * 0.24, 46 * s, 600, ink); font(px, 800); x.fillStyle = ink; x.direction = 'ltr'; const right = one ? !rtl : rtl; x.textAlign = right ? 'right' : 'left'; x.fillText(w.p, right ? b : a, y - px * 0.24, W);
      });
      const more = E.facts(c, T, PRIVATE); if (more.length) line(); more.forEach((f, i) => {
        const px = 48 * s, lab = f[1] ? f[1] + ':' : '', wt = f[0] === 'alg' ? 800 : 500; if (i) y += 14 * s; font(42 * s, 700); const lw = lab ? x.measureText(lab).width + 14 : 0; font(px, wt);
        wrap(E.knot(f[2]), W, W - lw).forEach((l, k) => { y += px * 1.34; if (!paint) return; const base = y - px * 0.34; if (!k && lab) put(lab, base, 42 * s, 700, red); font(px, wt); x.fillStyle = ink; x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl ? 'right' : 'left'; if (l) x.fillText(E.ltr(l, rtl), rtl ? b - (k ? 0 : lw) : a + (k ? 0 : lw), base, W - (k ? 0 : lw)); });
      });
      return y + 30 + 92;                                             /* the strip with 112 at the bottom */
    }
    let s = 1.2, h = run(s, 0, false); while (h > END - TOP && s > 0.56) { s -= 0.04; h = run(s, 0, false); }
    const y0 = Math.round(TOP + Math.max(0, (END - TOP - h) / 2)), y1 = Math.min(END, y0 + h), g = x.createLinearGradient(0, 0, 0, 2400); g.addColorStop(0, BGS[bg][0]); g.addColorStop(1, BGS[bg][1]); x.fillStyle = g; x.fillRect(0, 0, 1080, 2400);
    x.save(); round(X0, y0, X1 - X0, y1 - y0, 40); x.clip(); x.fillStyle = dark ? '#171c22' : '#ffffff'; x.fillRect(X0, y0, X1 - X0, y1 - y0); x.fillStyle = '#b3261e'; x.fillRect(X0, y0, X1 - X0, 104);
    font(62, 800); const sw = x.measureText('SOS').width + 30; x.fillStyle = '#fff'; x.textAlign = rtl ? 'right' : 'left'; x.direction = 'ltr'; x.fillText('SOS', rtl ? b : a, y0 + 74); font(44, 700); x.direction = rtl ? 'rtl' : 'ltr'; x.fillText(T('title_c'), rtl ? b - sw : a + sw, y0 + 68, W - sw);
    run(s, y0, true); x.fillStyle = dark ? '#3b1a18' : '#fbe5e2'; x.fillRect(X0, y1 - 92, X1 - X0, 92); font(42, 700); x.fillStyle = dark ? '#ffd9d4' : '#7a1510'; x.textAlign = 'center'; x.direction = rtl ? 'rtl' : 'ltr'; x.fillText(T(STRIP), 540, y1 - 32, W); x.restore();
    lock.last = { top: y0, bottom: y1, s: +s.toFixed(2), over: h > END - TOP };
  }
  const LOOK = { red: 'red', dark: 'style_dark', light: 'style_light' };
  $('bgs').append(...Object.keys(BGS).map((k) => el('button', { type: 'button', class: 'chip', 'data-bg': k, onclick: () => { opt.bg = k; saveOpt(); out(); } }, el('i', { style: { background: 'linear-gradient(' + BGS[k] + ')' } }), el('span', { 'data-i18n': LOOK[k], text: t(LOOK[k]) }))));
  $('b-save').onclick = () => { if (!E.ready(cur())) return must(); out(); if (lock.last.over) return EDU.toast(t('long_c'), 5000); EDU.downloadCanvas($('lock'), 'emergency-card-' + (D.cards.indexOf(cur()) + 1) + '.png'); };
  $('b-wa').onclick = (e) => { if (!E.ready(cur())) { e.preventDefault(); must(); } }; $('b-copy').onclick = () => (E.ready(cur()) ? EDU.copy($('msg').textContent) : must());

  /* ---------- printing ---------- */
  function paper(kind) {
    if (W && (kind === 'list' || !P.ready)) return $('paper').replaceChildren(listSheet());
    if (kind === 'list' || !P.ready) return $('paper').replaceChildren(el('div', { class: 'sheet2' }, el('h2', { text: t('v_help') }), el('table', {}, el('tbody', {}, ...E.LINES.map((n) => el('tr', {}, el('td', { class: 'no-i18n', dir: 'ltr', text: n }), el('td', {}, el('b', { text: t('h' + n) }), el('br'), t('w' + n)))))), el('p', { text: checked() })));
    if (P.over.length) return $('paper').replaceChildren(el('div', { class: 'sheet2' }, el('p', { text: P.over.join(', ') + ': ' + t('long_c') })));   /* Ctrl+P: never a card with words cut off */
    $('paper').replaceChildren(...P.pages.map((p) => p.cloneNode(true)));
  }
  const print = (kind) => { paper(kind); (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => window.print()); };
  $('b-print').onclick = () => { if (!good().length) return must(); sheets(); paperPreview(true); if (!P.ready) return $('prints').querySelector('input').focus(); if (P.over.length) { EDU.toast($('long').textContent, 5000); return $('long').scrollIntoView({ block: 'center' }); } print('cards'); };
  $('b-list').onclick = () => print('list');
  window.addEventListener('beforeprint', () => { if (!$('v-help').offsetParent) sheets(); paper($('v-help').offsetParent ? 'list' : 'cards'); });

  /* ---------- part 3: helplines ---------- */
  const checked = () => t('checked', { d: nice(EDU.lang)(E.CHECKED) });
  const PHONE = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>';
  function lines() {
    $('lines').replaceChildren(...E.LINES.map((n, i) => el('li', { class: 'card' + (i ? '' : ' first') }, el('a', { class: 'call', href: 'tel:' + n, 'data-n': n }, el('b', { class: 'no-i18n', dir: 'ltr', text: n }), el('span', {}, el('strong', { text: t('h' + n) }), el('small', { text: t('w' + n) })), el('span', { style: { flex: 'none' }, html: PHONE })),
      el('button', { type: 'button', class: 'cp', 'data-copy': n, 'aria-label': t('copy_n', { n }), text: t('copy'), onclick: () => EDU.copy(n) }))));
    $('checked').textContent = checked();
  }

  /* ---------- outside India (world.js) ---------- */
  let N = null, kindShow, sendLinks, listSheet, numList;
  function world() {
    const NROWS = 14, X0 = { type: 'text', autocomplete: 'off' }, s1 = (v, n) => (typeof v === 'string' ? v : '').slice(0, n), num = (v) => E.plain(s1(v, 14)).replace(/[^0-9 +*#-]/g, '').trim(), says = (k) => { const p = el('p', { class: 'muted small', 'data-i18n': k }); p.textContent = t(k); return p; };
    /* what is kept: by = the emergency number typed by hand, per country (never carried into another one), e = the one here (null = the one of the country), rows = the numbers for the fridge */
    const HERE = EDU.region.c;
    N = (() => { const o = store.get('w_nums', null) || {}, by = {}, r = Array.isArray(o.rows) ? o.rows.filter((x) => x && typeof x === 'object').slice(0, NROWS).map((x) => (W.rows.includes(x.k) ? { k: x.k, p: s1(x.p, 20) } : { n: s1(x.n, 50), p: s1(x.p, 20) })) : null; Object.keys(o.by && typeof o.by === 'object' ? o.by : {}).forEach((k) => { if (/^[A-Z]{2}$/.test(k) && typeof o.by[k] === 'string') by[k] = num(o.by[k]); }); return { e: HERE in by ? by[HERE] : null, by, rows: r || W.rows.map((k) => ({ k, p: '' })), addr: s1(o.addr, 160), fam: o.fam === true }; })();
    const keep = () => store.set('w_nums', N), now = () => (N.e === null ? (W.start ? W.start[0] : '') : N.e); W.now = now();
    /* the emergency number: the same field on the card's page and on the list */
    const srcs = [], fields = [];
    const numField = (id) => { const i = el('input', { type: 'tel', id, maxlength: '14', autocomplete: 'off', dir: 'ltr' }), h = el('p', { class: 'muted small', role: 'status' }); fields.push(i); srcs.push(h);
      i.oninput = () => { const v = num(i.value); N.e = W.start && v === W.start[0] ? null : v; if (N.e) N.by[HERE] = v; else { delete N.by[HERE]; if (v === '' && W.start) N.by[HERE] = ''; } W.now = now(); keep(); fields.forEach((f) => { if (f !== i) f.value = W.now; }); say(); clearTimeout(timer); timer = setTimeout(faces, 140); };
      return el('div', { class: 'wbox num1' }, el('label', { class: 'field' }, el('b', { 'data-i18n': 'w_num', text: t('w_num') }), i), h); };
    const say = () => srcs.forEach((h) => { h.textContent = !W.now ? t('w_num_no') : W.start && W.now === W.start[0] ? t('w_num_h', { n: W.now, s: W.start[1], d: nice(EDU.lang)(W.checked) }) : ''; h.hidden = !h.textContent; });

    /* the form: who the card is for, the language of the labels, the lines of one kind */
    const first = $('name').closest('.card'), kinds = el('div', { class: 'seg kinds', id: 'segKind', role: 'group', 'aria-labelledby': 'l-kind' }, ...W.kinds.map((k) => el('button', { type: 'button', 'data-v': k, 'data-i18n': 'w_' + k, text: t('w_' + k), onclick: () => { cur().kind = k; typed(); form(); } }))), hint = el('p', { class: 'muted small', id: 'kind-h', role: 'status' });
    const lang = $('lang').closest('label'); lang.removeAttribute('style'); first.prepend(el('div', { class: 'wbox' }, el('b', { id: 'l-kind', 'data-i18n': 'w_kind', text: t('w_kind') }), kinds, hint), el('div', { class: 'wbox' }, lang, says('w_lang_h')));
    first.append(numField('num1'));
    const line = (k, tag) => { const i = el('input', Object.assign({ id: k, maxlength: String(E.MAX[k]) }, X0)); i.oninput = () => { cur()[k] = i.value; typed(); }; return el('label', { class: 'field', id: 'f-' + k }, el('b', { 'data-i18n': 'w_' + k, text: t('w_' + k) }), i); };
    $('med').closest('label').after(line('school'), line('fetch'), line('key'));
    kindShow = () => { const c = cur(), k = c.kind; kinds.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === k))); hint.hidden = k === 'adult'; hint.textContent = k === 'adult' ? '' : t('w_' + k + '_h'); Object.keys(E.EXTRA).forEach((x) => { $('f-' + x).hidden = !E.uses(c, x); $(x).value = c[x]; }); };

    /* the message: copy, text message, email, WhatsApp */
    $('b-wa').className = 'btn'; $('b-copy').className = 'btn btn-primary'; const acts = $('b-wa').parentNode, link = (id, k) => el('a', { class: 'btn', id, href: '#', 'data-i18n': k, text: t(k), onclick: (e) => { if (!E.ready(cur())) { e.preventDefault(); must(); } } });
    acts.replaceChildren($('b-copy'), link('b-sms', 'w_sms'), link('b-mail', 'w_mail'), $('b-wa')); $('b-sms').hidden = !matchMedia('(pointer: coarse)').matches;
    sendLinks = (ok) => { const m = $('msg').textContent, c = cur(); $('b-sms').href = ok ? 'sms:?&body=' + encodeURIComponent(m) : '#'; $('b-mail').href = ok ? 'mailto:?subject=' + encodeURIComponent(words(L())('title_c') + ': ' + c.name.trim()) + '&body=' + encodeURIComponent(m.replace(/\n/g, '\r\n')) : '#'; };

    /* Letter or A4 */
    const sheet = document.head.appendChild(el('style')), segs = [], now2 = () => (W.papers[opt.paper] ? opt.paper : W.paper);
    const paperNow = () => { const p = W.papers[now2()], r = document.documentElement.style; r.setProperty('--pw', p[0]); r.setProperty('--ph', p[1] - 1); sheet.textContent = '@page { size: ' + p[2] + '; margin: 0; }'; segs.forEach((s) => s.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === now2())))); };
    const papers = (id) => { const s = el('div', { class: 'seg papers', id, role: 'group', 'aria-labelledby': id + '-l' }, ...Object.keys(W.papers).map((k) => el('button', { type: 'button', class: 'no-i18n', 'data-v': k, text: W.papers[k][3], onclick: () => { opt.paper = k === W.paper ? '' : k; saveOpt(); paperNow(); } }))); segs.push(s); return el('div', { class: 'paperrow' }, el('span', { id: id + '-l', 'data-i18n': 'w_paper', text: t('w_paper') }), s); };
    $('b-print').parentNode.before(papers('segPaper'));

    /* the phone list for the fridge */
    const list = el('div', { class: 'nums', id: 'nums' }), addr = el('textarea', { id: 'n-addr', rows: '2', maxlength: '160' }), fam = el('input', { type: 'checkbox', id: 'n-fam' }), add = el('button', { type: 'button', class: 'btn', id: 'n-add', 'data-i18n': 'more_p', text: t('more_p') });
    addr.oninput = () => { N.addr = addr.value; keep(); }; fam.onchange = () => { N.fam = fam.checked; keep(); }; add.onclick = () => { if (N.rows.length < NROWS) { N.rows.push({ n: '', p: '' }); keep(); numList(); list.lastElementChild.querySelector('input').focus(); } };
    const label = (r) => (r.k ? t(r.k) : r.n);
    $('v-help').append(el('div', { class: 'stack' }, says('w_list_h'), el('div', { class: 'card stack' }, numField('num2'), list, el('div', { class: 'acts' }, add), says('w_blank')),
      el('div', { class: 'card stack' }, el('label', { class: 'field' }, el('b', { 'data-i18n': 'w_addr', text: t('w_addr') }), addr), el('label', { class: 'check', id: 'n-famrow' }, fam, el('span', { 'data-i18n': 'w_fam', text: t('w_fam') })), papers('segPaper2'),
        el('button', { type: 'button', class: 'btn btn-primary', id: 'n-print', 'data-i18n': 'w_print', text: t('w_print'), onclick: () => print('list') }))));
    numList = () => {
      fields.forEach((f) => { f.value = W.now; }); say(); paperNow(); addr.value = N.addr; fam.checked = N.fam; add.hidden = N.rows.length >= NROWS;
      list.replaceChildren(...N.rows.map((r, i) => {
        const n = el('input', Object.assign({ 'data-nn': i, maxlength: '50', placeholder: t('w_row'), 'aria-label': t('w_row') }, X0)), p = el('input', { type: 'tel', 'data-np': i, placeholder: t('phone'), maxlength: '20', autocomplete: 'off', dir: 'ltr' }), call = el('a', { class: 'btn ib', href: '#', html: PHONE }), del = el('button', { type: 'button', class: 'btn ib', 'data-nd': i, text: '✕', onclick: () => { N.rows.splice(i, 1); keep(); numList(); ($('nums').querySelectorAll('[data-nd]')[Math.min(i, N.rows.length - 1)] || add).focus(); } });
        const look = () => { const d = E.digits(r.p), ok = d.length >= 3, who = label(r).trim() || r.p; call.classList.toggle('off', !ok); call.href = ok ? 'tel:' + (/^\s*\+/.test(E.plain(r.p)) ? '+' : '') + d : '#'; call.tabIndex = ok ? 0 : -1; p.setAttribute('aria-label', t('phone') + ': ' + (label(r).trim() || i + 1)); call.setAttribute('aria-label', t('w_call', { n: who })); del.setAttribute('aria-label', t('w_del', { n: who || i + 1 })); };
        n.value = label(r); p.value = r.p; n.oninput = () => { delete r.k; r.n = n.value; keep(); look(); }; p.oninput = () => { r.p = p.value; keep(); look(); }; look();
        return el('div', { class: 'numrow' }, n, p, call, del);
      }));
    };
    listSheet = () => {
      const T = words(EDU.lang), nc = nice(EDU.lang), home = N.fam ? D.cards.filter((c) => c.name.trim()) : [], rows = N.rows.filter((r) => label(r).trim() || r.p.trim());
      return el('div', { class: 'sheet2 sheet3' }, el('h2', { text: t('w_sheet') }), el('div', { class: 'n1' }, el('b', { class: 'no-i18n', dir: 'ltr', text: W.now || '________' }), el('span', { text: t('w_say') })),
        el('div', { class: 'ad' }, el('span', { text: t('w_addr') }), el('div', { class: 'no-i18n', dir: 'auto', text: N.addr.trim() || '\u00a0\n\u00a0' })),
        el('table', {}, el('tbody', {}, ...rows.map((r) => el('tr', {}, el('td', { class: 'no-i18n', dir: 'auto', text: label(r) }), el('td', { class: 'no-i18n', dir: 'ltr', text: E.plain(r.p) }))))),
        home.length ? el('h3', { text: t('w_home') }) : '', ...home.map((c) => { const a = E.age(c, T, nc), bits = E.facts(c, T, ['ill', 'doc', 'lng', 'addr', 'note', 'school', 'fetch', 'key']); return el('p', { class: 'no-i18n', dir: 'auto' }, el('b', { text: c.name.trim() }), (a ? ', ' + a[0].toLowerCase() + ' ' + a[1] : '') + (bits.length ? ': ' : ''), bits.map((f) => f[1] + ': ' + f[2]).join(' · ')); }));
    };
  }

  function all() {
    $('lang').replaceChildren(...(W ? W.langs.map((l) => el('option', { value: l[0], text: l[1], lang: l[0] })) : EDU.LANGS.map((l) => el('option', { value: l.code, text: l.native, lang: l.code })))); $('lang').value = L(); $('qr').checked = opt.qr; $('copies').value = String(opt.copies);
    form(); people(); out(); if (W) numList(); else lines();
  }
  /* the second part is drawn again when it comes into sight: what was typed in the first part is in it */
  new MutationObserver(() => { if (!$('v-out').classList.contains('edu-view-off')) out(); }).observe($('v-out'), { attributes: true, attributeFilter: ['class'] });
  if (W) world();
  EDU.onLang(all); all(); if (document.fonts) document.fonts.ready.then(outSoon);
  window.__appTest = { nums: () => N && copy(Object.assign({ now: W.now }, N)), d: () => copy(D), opt: () => copy(opt), lock: () => copy(lock.last), pages: () => P.pages.length, text: () => $('msg').textContent, qr: (c) => { const q = code(c || cur(), L()); return q && { text: q.text, mm: q.mm, size: q.q.size, ecl: q.q.ecl, cell: q.mm / (q.q.size + 2 * E.QR.quiet) }; } };
})();
