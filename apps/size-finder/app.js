/* Ring, Bangle & Shoe Size Finder (apps/size-finder): type a length, or lay the thing on a screen that was set to true size with a card or a coin. Kept on this device only. */
(function () {
  'use strict';
  const Z = window.SIZES, store = EDU.store('size-finder'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), all = (q) => document.querySelectorAll(q);
  EDU.init({ slug: 'size-finder', title: 'app_title', waKey: 'shell_wa_tool' });

  /* ---- outside India: sizes, coin and paper of the visitor's country (sizes: US, UK, EU, or the numbers of Italy, Spain and Switzerland; India comes last) ---- */
  const X = EDU.abroad, C = EDU.region.c, among = (s) => (' ' + s + ' ').includes(' ' + C + ' '), INCH = X && among('US LR'), SYS = { us: 'US', uk: 'UK', eu: 'EU', it: among('IT ES CH') ? C : 'IT, ES' };
  const HOME = among('IT ES CH') ? 'it' : among('GB IE AU NZ ZA') ? 'uk' : EDU.region.p ? 'us' : 'eu', LETTER = X && !!EDU.region.p;
  /* a round coin nearly everybody there has, with the size its mint gives (looked up 31 Dec 2026); names only in English */
  const COINS = { US: ['Quarter', '25¢', 24.26], CA: ['Quarter', '25¢', 23.88], GB: ['£2 coin', '£2', 28.4], AU: ['$1 coin', '$1', 25] }, COIN = !X ? ['', '', Z.COIN] : COINS[C] || (EDU.region.cur === 'EUR' ? ['1 euro coin', '€1', 23.25] : null), en = () => EDU.lang === 'en', meter = (s) => (EDU.mdy && en() ? s.replace(/etres\b/g, 'eters') : s), coinOk = () => !X || !!COIN && en();

  /* ---- what is kept ---- */
  const s0 = store.get('s', null), o = s0 && typeof s0 === 'object' ? s0 : {}, pick = (v, L, d) => (L.includes(v) ? v : d), str = (v) => (typeof v === 'string' ? v.slice(0, 12) : ''), num = (v, [a, b], d) => (typeof v === 'number' && v >= a && v <= b ? v : d);
  const S = { m: pick(o.m, ['ring', 'bangle', 'shoe', 'ruler'], 'ring'), ringWay: pick(o.ringWay, ['tape', 'scr'], 'tape'), bangleWay: pick(o.bangleWay, ['tape', 'scr'], 'tape'), u: pick(o.u, ['cm', 'mm', 'inch'], INCH ? 'inch' : 'cm'), who: pick(o.who, Z.WHO, 'women'), ring: str(o.ring), bangle: str(o.bangle), shoe: str(o.shoe),
    ringD: num(o.ringD, Z.ON.ring, 16.6), bangleD: num(o.bangleD, Z.ON.bangle, 57.2), mark: num(o.mark, [0, 2000], 50), by: pick(o.by, ['card', 'coin'], 'card'), cal: Z.cleanCal(o.cal), people: Z.cleanPeople(o.people) };
  if (X) S.sys = pick(o.sys, ['us', 'uk', 'eu', 'it'], ''); const sysOf = (shoe) => { const s = S.sys || HOME; return shoe && s === 'it' ? 'eu' : s; };
  const keep = () => store.set('s', S), iso = (x) => (EDU.lang === 'ur' ? '\u2066' + x + '\u2069' : String(x)), mm = (n) => iso(Z.one(n) + '\u00a0mm');

  /* ---- the screen: how many css pixels are one millimetre, and is that still true? ---- */
  const touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), root = document.documentElement;
  const now = () => ({ d: window.devicePixelRatio || 1, a: Math.min(screen.width, screen.height), b: Math.max(screen.width, screen.height), w: touch ? root.clientWidth : window.GestureEvent && window.innerWidth ? Math.round(100 * window.outerWidth / window.innerWidth) : 0 });      /* Safari on a computer keeps d when the page is zoomed: there w is the zoom in percent */
  const pinched = () => { const v = window.visualViewport; return !!v && Math.abs(v.scale - 1) > 0.02; };
  let again = false, trial = 0, wide = false;        /* again: asked for by hand; trial: pixels per millimetre while setting */
  const onScreen = () => S.m === 'ruler' || (S.m !== 'shoe' && S[S.m + 'Way'] === 'scr');
  const px = () => { const c = Z.findCal(S.cal, now()); return c ? c.p : 0; };

  /* − slider + : the small buttons go in fine steps and repeat while they are held */
  function dial(box, get, set) {
    const r = el('input', { type: 'range', 'data-i18n-aria-label': 'size_l' }), ends = [-1, 1].map((k) => {
      const b = el('button', { type: 'button', class: 'btn fine', text: k < 0 ? '−' : '+', 'data-i18n-aria-label': k < 0 ? 'smaller' : 'bigger' }); let h, held = false; const go = () => { const v = Number(r.value) + k * fine; r.value = v; set(EDU.clamp(v, Number(r.min), Number(r.max))); };
      const off = () => { clearTimeout(h); clearInterval(h); }; b.onpointerdown = () => { off(); held = false; h = setTimeout(() => { held = true; h = setInterval(go, 70); }, 420); }; ['pointerup', 'pointerleave', 'pointercancel'].forEach((e) => b.addEventListener(e, off)); b.oncontextmenu = (e) => e.preventDefault(); b.onclick = () => { if (!held) go(); held = false; }; return b;
    }); let fine = 0.1;
    r.oninput = () => set(Number(r.value)); box.append(ends[0], r, ends[1]);
    return (min, max, step) => { fine = step; r.min = min; r.max = max; r.step = step / 2; r.value = get(); };
  }
  const calDial = dial($('cal-dial'), () => trial, (v) => { trial = v; shape(); });
  const sizeDial = dial($('dial'), () => S[S.m + 'D'], (v) => { S[S.m + 'D'] = Math.round(v * 100) / 100; keep(); disc(); result(); });

  function shape() {
    const card = S.by === 'card', b = $('cal-shape'), [L, H] = Z.CARD; b.className = card ? 'plate' : 'coin'; const w = (card ? (wide ? L : H) : COIN[2]) * trial, h = (card ? (wide ? H : L) : COIN[2]) * trial;
    b.style.width = w + 'px'; b.style.height = h + 'px'; b.classList.toggle('wide', card && wide); $('cal-stage').style.height = h + 24 + 'px';
  }
  function setting() {
    if (X) { $('by').hidden = !coinOk(); if (!coinOk()) S.by = 'card'; else { $('by-coin').textContent = COIN[0]; root.style.setProperty('--coin', JSON.stringify(COIN[1])); } }
    const n = now(); if (!trial) { trial = Z.guess(S.cal, n, touch); } wide = $('cal-stage').clientWidth > Z.CARD[0] * trial * 1.15;
    $('cal-new').hidden = S.cal.length > 0; $('cal-moved').hidden = !S.cal.length || again; $('cal-say').textContent = t(S.by === 'card' ? 'cal_card' : 'cal_coin'); $('cal-any').hidden = S.by !== 'card' || (X && !en());
    all('[data-by]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.by === S.by))); calDial(Math.max(1, trial * 0.55), Math.min(20, trial * 1.7), 0.01); shape();
  }
  $('cal-ok').onclick = () => { const n = now(), old = Z.findCal(S.cal, n); S.cal = Z.cleanCal(S.cal.filter((x) => x !== old).concat({ p: Math.round(trial * 1000) / 1000, d: n.d, a: n.a, b: n.b, w: n.w })); again = false; trial = 0; keep(); draw(); if (window.scrollY > 0) glide(0); };
  $('cal-again').onclick = () => { again = true; trial = px(); draw(); show(); };
  /* on a low screen the drawing would start below the edge: bring the setting to the top, and go back up afterwards */
  const glide = (y) => window.scrollTo({ top: Math.max(0, y), behavior: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  function show() { const c = $('cal'); if (!c.hidden && $('cal-stage').getBoundingClientRect().top > window.innerHeight - 240) glide(c.getBoundingClientRect().top + window.scrollY - 66); }
  all('[data-by]').forEach((b) => { b.onclick = () => { S.by = b.dataset.by; keep(); setting(); }; });

  /* ---- a circle for the inside of a ring or bangle ---- */
  function disc() {
    const p = px(), d = S[S.m + 'D'], b = $('disc'); if (!p) return; b.style.width = b.style.height = d * p + 'px'; $('stage').style.height = S.m === 'ring' ? 29 * p + 'px' : d * p + 24 + 'px';
    if (X) { const r = S.m === 'ring' ? Z.ringIn(d * Math.PI, sysOf()) : null; $('read').textContent = (r ? iso(SYS[sysOf()] + ' ' + r.n) + ' · ' : S.m === 'bangle' ? iso(Z.frac(d) + ' in') + ' · ' : '') + mm(d); return; }
    const r = S.m === 'ring' ? Z.ring(d * Math.PI) : Z.bangle(d); $('read').textContent = r ? iso(r.n) + ' · ' + mm(d) : mm(d);
  }

  /* ---- the size ---- */
  const length = () => { const n = Z.parse(S[S.m].replace({ cm: /\s*(cm|सेमी)\.?\s*$/i, mm: /\s*(mm|मिमी)\.?\s*$/i, inch: /\s*(inch|inches|in|"|”|इंच)\.?\s*$/i }[S.u], ''));      /* "5.2 cm" is fine too */
    return n === null ? null : n * Z.MM[S.u]; };
  /* what was measured now: { ring: mm round } | { bangle: mm across } | { shoe: { L, who } } | null */
  function found() {
    if (S.m === 'ruler') return null; if (onScreen()) return !px() || again || pinched() ? null : S.m === 'ring' ? { ring: S.ringD * Math.PI } : { bangle: S.bangleD };
    const L = length(); if (L === null) return null; if (S.m === 'ring') return Z.ring(L) ? { ring: L } : null; if (S.m === 'bangle') return Z.bangle(L / Math.PI) ? { bangle: L / Math.PI } : null; return Z.shoe(L, S.who) ? { shoe: { L, who: S.who } } : null;
  }
  const cells = (L) => $('sys').replaceChildren(...L.map(([a, b, on]) => el('div', { class: on ? 'on' : '' }, el('dt', { text: a }), el('dd', { text: iso(b) }))));
  const say = (id, s) => { $(id).textContent = s || ''; $(id).hidden = !s; };
  const span = (a, b) => (b ? t('a_to_b', { a: iso(a), b: iso(b) }) : iso(a)), euro = (r) => span(r.eu, r.eu2), usa = (r) => span(r.us, r.us2);
  function result() {
    const f = found(), ask = !onScreen() && S.m !== 'ruler', lim = S.m === 'shoe' ? Z.LIM[S.who] : Z.LIM[S.m]; $('out').hidden = !f; $('empty').hidden = !ask || !!f;
    if (ask && !f) { const typed = S[S.m].trim() !== '', k = Z.MM[S.u]; $('empty').textContent = typed ? t('bad_len', { a: iso(Z.one(lim[0] / k)), b: iso(Z.one(lim[1] / k)), u: S.u === 'inch' ? t('inch').toLowerCase() : S.u }) : t('empty'); $('empty').className = typed ? 'callout warning' : 'muted'; }
    if (!f) return; $('sys').className = ''; if (X) { abroad(f); return; }
    if (f.ring) {
      const r = Z.ring(f.ring); $('o-l').textContent = t('r_ring'); $('o-n').textContent = iso(r.n); cells([['US', r.us], ['UK', r.uk], ['EU', r.eu]]); say('o-mm', t('in_mm', { d: mm(r.d), c: mm(r.c) }));
      say('o-btw', r.btw && t('btw', { a: iso(r.lo), b: iso(r.hi) })); say('o-note', t('ring_tell', { c: mm(r.c) }) + (r.other !== r.n ? ' ' + t('ring_diff', { n: iso(r.other) }) : ''));
    } else if (f.bangle) {
      const r = Z.bangle(f.bangle); $('o-l').textContent = t('r_bangle'); $('o-n').textContent = iso(r.n); $('sys').className = 'many'; cells([r.k - 1, r.k, r.k + 1].map((k) => [Z.bname(k), Z.one(Z.bmm(k)) + ' mm', k === r.k])); say('o-mm', t(S.bangleWay === 'scr' ? 'in_d' : 'in_h', { d: mm(r.d) }));
      say('o-btw', r.btw && t('btw_open', { a: iso(r.a), b: iso(r.b) })); say('o-note', t('b_means'));
    } else {
      const r = Z.shoe(f.shoe.L, f.shoe.who), kid = r.who === 'kids'; $('o-l').textContent = t(kid ? 'r_kid' : 'r_shoe'); $('o-n').textContent = iso(r.n); $('sys').replaceChildren(...[['EU', euro(r)], ['US', usa(r)]].map(([a, b]) => el('div', {}, el('dt', { text: a }), el('dd', { text: b }))));
      say('o-mm', ''); say('o-btw', kid && t('kid_note')); say('o-note', t('shoe_note'));
    }
  }

  /* the same three answers for a visitor from abroad: the country's own size is the big one */
  function abroad(f) {
    const big = (u, n) => { $('o-n').replaceChildren(el('small', { text: u }), ' ' + n); $('o-n').classList.toggle('long', String(n).length > 6); }, others = (r, L) => cells(L.filter((k) => k !== sysOf(f.shoe)).map((k) => [SYS[k], r[k]]));
    if (f.ring) {
      const r = Z.ringIn(f.ring, sysOf()); $('o-l').textContent = en() ? t('r_ring') : t('m_ring'); big(SYS[sysOf()], r.n); others(r, ['us', 'uk', 'eu', 'it']); say('o-mm', t('in_mm', { d: mm(r.d), c: mm(r.c) }));
      say('o-btw', r.btw && t('btw', { a: iso(r.a), b: iso(r.b) })); say('o-note', t('ring_tell', { c: mm(r.c) }));
    } else if (f.bangle) {
      const r = Z.bangle(f.bangle), at = (k) => (INCH ? Z.frac(Z.bmm(k)) + ' in' : Z.one(Z.bmm(k)) + ' mm'), other = INCH ? Z.one(Z.bmm(r.k)) : Z.frac(Z.bmm(r.k)); $('o-l').textContent = t('r_bangle'); big(INCH ? 'in' : 'mm', INCH ? Z.frac(Z.bmm(r.k)) : Z.one(Z.bmm(r.k))); cells([[INCH ? 'mm' : 'in', other], [t('c_in'), r.n]]);
      say('o-mm', t(S.bangleWay === 'scr' ? 'in_d' : 'in_h', { d: mm(r.d) })); say('o-btw', r.btw && t('btw_open', { a: iso(at(r.lo)), b: iso(at(r.hi)) })); say('o-note', t('b_means'));
    } else {
      const r = Z.shoe(f.shoe.L, f.shoe.who), kid = r.who === 'kids', all3 = { us: usa(r), uk: iso(r.n), eu: euro(r) }, m = sysOf(true); $('o-l').textContent = en() ? t(kid ? 'r_kid' : 'r_shoe') : t('m_shoe'); big(SYS[m], all3[m]);
      cells(['us', 'uk', 'eu'].filter((k) => k !== m).map((k) => [SYS[k], all3[k]]).concat([['cm', Z.one(r.L / 10)]])); say('o-mm', ''); say('o-btw', kid && t('kid_note')); say('o-note', t('shoe_note'));
    }
  }
  const systems = (r, s, L) => [s].concat(L.filter((k) => k !== s)).map((k) => SYS[k] + '\u00a0' + r[k]).join(', ');
  function linesAbroad(p) {
    const L = [], plain = (k, s) => t(k) + ': ' + s; let r;
    if (p.ring) { r = Z.ringIn(p.ring, sysOf()); const s = systems(r, sysOf(), ['us', 'uk', 'eu']); L.push(['💍', en() ? t('t_ring', { n: s, c: mm(r.c), d: mm(r.d) }) : plain('m_ring', iso(s) + ' (' + mm(r.d) + ')')]); }
    if (p.bangle) { r = Z.bangle(p.bangle); L.push(['⭕', en() ? t('t_bangle', { n: r.n, d: INCH ? Z.frac(Z.bmm(r.k)) + ' in, ' + mm(Z.bmm(r.k)) : mm(Z.bmm(r.k)) }) : plain('m_bangle', iso(r.n) + ' (' + mm(Z.bmm(r.k)) + ')')]); }
    if (p.shoe) { r = Z.shoe(p.shoe.L, p.shoe.who); const s = systems({ us: usa(r), uk: r.n, eu: euro(r) }, sysOf(true), ['us', 'uk', 'eu']); L.push(['👟', plain('m_shoe', s) + ' (' + cm(r.L) + ')']); }
    return L;
  }

  /* ---- the ruler ---- */
  let rul = { up: true, len: 0, zero: 14 };
  function ruler() {
    const p = px(), box = $('ruler'), W = box.clientWidth; if (!p || !W) return; const up = W < 620, dock = parseFloat(getComputedStyle(document.body).getPropertyValue('padding-bottom')) || 0;
    const top = box.getBoundingClientRect().top + window.scrollY, len = up ? Math.max(330, Math.min(window.innerHeight - Math.min(top, 64) - dock - 10, 1500)) : W, H = up ? len : 168, w = up ? W : len, max = (len - 14 - 8) / p; rul = { up, len, zero: 14, p, max };
    box.style.height = H + 'px'; const P = [], N = [], line = (at, size, far) => { const a = Math.round((14 + at * p) * 2) / 2, e = far ? (up ? w : H) : 0, f = far ? e - size : size; P.push(up ? `M${e} ${a}H${f}` : `M${a} ${e}V${f}`); }, word = (at, n, far) => { const a = 14 + at * p, off = far ? (up ? w : H) - 40 : 38; N.push(up ? `<text x="${off}" y="${a + 6}" text-anchor="${far ? 'end' : 'start'}">${n}</text>` : `<text x="${a}" y="${far ? off + 3 : off + 6}" text-anchor="middle">${n}</text>`); };
    for (let i = 0; i <= max; i++) { line(i, i % 10 ? (i % 5 ? 12 : 20) : 30); if (i % 10 === 0) word(i, i / 10); }
    for (let i = 0; i * Z.IN / 16 <= max; i++) { line(i * Z.IN / 16, i % 16 ? (i % 8 ? (i % 4 ? (i % 2 ? 7 : 11) : 15) : 21) : 32, true); if (i % 16 === 0) word(i * Z.IN / 16, i / 16, true); }
    const unit = (s, far) => { const x = up ? (far ? w - 62 : 62) : 8, y = up ? 20 : far ? H - 58 : 62; return `<text class="u" x="${x}" y="${y}" text-anchor="${up && far ? 'end' : 'start'}">${s}</text>`; };
    $('ticks').innerHTML = `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" aria-hidden="true"><path d="${P.join('')}"/>${N.join('')}${unit('cm')}</svg>`; const u = el('span', { class: 'inch', text: t('inch').toLowerCase() }); u.style.cssText = up ? `right:62px;top:4px` : `left:8px;bottom:56px`; $('ticks').append(u); mark();
  }
  function mark() {
    const m = EDU.clamp(S.mark, 0, rul.max || 0), b = $('mark'); b.className = rul.up ? 'up' : 'flat'; b.style.transform = rul.up ? `translateY(${14 + m * rul.p}px)` : `translateX(${14 + m * rul.p}px)`; const s = INCH ? iso(Z.frac(m) + ' in') + ' · ' + iso(Z.one(Math.round(m) / 10) + ' cm') : iso(Z.one(Math.round(m) / 10) + ' cm') + ' · ' + iso((m / Z.IN).toFixed(1)) + ' ' + t('inch').toLowerCase();
    $('mark-t').textContent = s; b.setAttribute('aria-valuenow', Math.round(m)); b.setAttribute('aria-valuemax', Math.floor(rul.max || 0)); b.setAttribute('aria-valuetext', s);
  }
  (function () {
    const b = $('mark'), box = $('ruler'); let grab = null; const at = (e) => { const r = box.getBoundingClientRect(); return ((rul.up ? e.clientY - r.top : e.clientX - r.left) - 14) / rul.p; }, put = (v) => { S.mark = Math.round(EDU.clamp(v, 0, rul.max)); mark(); };
    b.addEventListener('pointerdown', (e) => { grab = at(e) - EDU.clamp(S.mark, 0, rul.max); b.setPointerCapture(e.pointerId); e.preventDefault(); b.focus({ preventScroll: true }); }); b.addEventListener('pointermove', (e) => { if (grab !== null) put(at(e) - grab); }); ['pointerup', 'pointercancel'].forEach((k) => b.addEventListener(k, () => { grab = null; keep(); }));
    box.addEventListener('click', (e) => { if (!e.target.closest('#mark')) { put(at(e)); keep(); } });
    b.addEventListener('keydown', (e) => { const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, PageDown: 10, PageUp: -10 }[e.key]; if (!k) return; e.preventDefault(); put(EDU.clamp(S.mark, 0, rul.max) + k); keep(); });
  })();

  /* ---- the family ---- */
  let back = null;
  function undoable(msg, change) { back = JSON.stringify(S.people); change(); keep(); family(); $('undo-t').textContent = msg; $('undo').hidden = false; }
  $('btn-undo').onclick = () => { S.people = Z.cleanPeople(JSON.parse(back || '[]')); back = null; $('undo').hidden = true; keep(); family(); };
  const cm = (L) => iso(Z.one(L / 10) + '\u00a0cm'), whole = (s) => s.replace(/(UK|EU|US) /g, '$1\u00a0');      /* a number stays on the line of its unit */
  function lines(p) {
    if (X) return linesAbroad(p);
    const L = []; if (p.ring) { const r = Z.ring(p.ring); L.push(['💍', t('t_ring', { n: iso(r.n), c: mm(r.c), d: mm(r.d) })]); } if (p.bangle) { const r = Z.bangle(p.bangle); L.push(['⭕', t('t_bangle', { n: iso(r.n), d: mm(Z.bmm(r.k)) })]); }
    if (p.shoe) { const r = Z.shoe(p.shoe.L, p.shoe.who); L.push(['👟', whole(t(r.who === 'kids' ? 't_kid' : 't_shoe', { n: iso(r.n), e: euro(r), u: usa(r), l: cm(r.L) }))]); } return L;
  }
  const text = (p) => p.n + '\n' + lines(p).map((x) => x[1]).join('\n').replace(/\u00a0/g, ' ') + '\n' + t('t_note') + '\n' + EDU.shareUrl();
  function family() {
    $('fam').hidden = !S.people.length; $('names').replaceChildren(...S.people.map((p) => el('option', { value: p.n })));
    $('list').replaceChildren(...S.people.map((p) => el('li', {}, el('h3', { class: 'no-i18n', text: p.n }), ...lines(p).map(([i, s]) => el('p', {}, el('span', { 'aria-hidden': 'true', text: i }), el('span', { text: s }))),
      el('div', { class: 'acts' }, el('a', { class: 'btn btn-wa', href: EDU.waLink(text(p)), target: '_blank', rel: 'noopener', text: 'WhatsApp' }), el('button', { class: 'btn', type: 'button', 'data-a': 'copy', text: t('copy'), onclick: () => EDU.copy(text(p)) }), el('button', { class: 'btn', type: 'button', 'data-a': 'del', text: t('delete'), onclick: () => undoable(t('deleted', { name: p.n }), () => { S.people = S.people.filter((x) => x !== p); }) })))));
  }
  $('save').onsubmit = (e) => {
    e.preventDefault(); const f = found(), n = $('f-name').value.trim().slice(0, 40); $('n-err').hidden = !!n; if (!n) { $('f-name').focus(); return; } if (!f) return;
    const was = S.people.find((p) => p.n.toLowerCase() === n.toLowerCase());
    undoable(t('saved_n', { name: was ? was.n : n }), () => { if (was) Object.assign(was, f); else S.people = Z.cleanPeople([Object.assign({ n }, f)].concat(S.people)); }); $('f-name').value = '';
  };
  $('f-name').oninput = () => { $('n-err').hidden = true; $('undo').hidden = true; };      /* the bar must not lie over the form of the next person */

  /* ---- all sizes in one table ---- */
  function chart() {
    if (X) { chartAbroad(); return; }
    const d = $('chart'); d.hidden = S.m === 'ruler'; if (d.hidden || !d.open) return; const f = found(), H = [], R = []; let on = -1;      /* on: the row of the size that was found */
    if (S.m === 'ring') { H.push(t('c_in'), t('c_d'), t('c_c'), 'US', 'UK', 'EU'); if (f) on = Z.ring(f.ring).n - 1; for (let n = 1; n <= 32; n++) { const r = Z.ring(40 + n); R.push([n, Z.one(r.d), n + 40, r.us, r.uk, r.eu]); } }
    else if (S.m === 'bangle') { H.push(t('c_size'), t('inch'), t('c_d'), t('c_c')); if (f) on = Z.bangle(f.bangle).k - 9; for (let k = 9; k <= 26; k++) R.push([Z.bname(k), Math.floor(k / 8) + (k % 8 ? ' + ' + (k % 8) * 2 + '/16' : ''), Z.one(Z.bmm(k)), Math.round(Z.bmm(k) * Math.PI)]); }
    else {
      H.push(t('c_inuk'), t('c_foot'), 'EU', 'US'); const kid = S.who === 'kids', [a, b] = kid ? [3, 16] : S.who === 'men' ? [4, 13] : [2, 10], mine = f && Z.shoe(f.shoe.L, S.who).k;
      for (let n = a; n <= b; n++) { const r = Z.shoe((n + (kid ? 10 : 23)) * Z.IN / 3, S.who); if (!r) continue; if (r.k === mine) on = R.length; const two = (x, y) => (y ? x + ', ' + y : x); R.push([r.n, Z.one(r.L / 10), two(r.eu, r.eu2), two(r.us, r.us2)]); }
    }
    $('chart-t').replaceChildren(el('thead', {}, el('tr', {}, ...H.map((h) => el('th', { scope: 'col', text: h })))), el('tbody', {}, ...R.map((r, j) => el('tr', { class: j === on ? 'on' : '' }, ...r.map((c, i) => el(i ? 'td' : 'th', i ? { text: iso(c) } : { scope: 'row', text: iso(c) }))))));
  }
  function table(H, R, on) { $('chart-t').replaceChildren(el('thead', {}, el('tr', {}, ...H.map((h) => el('th', { scope: 'col', text: h })))), el('tbody', {}, ...R.map((r, j) => el('tr', { class: j === on ? 'on' : '' }, ...r.map((c, i) => el(i ? 'td' : 'th', i ? { text: iso(c) } : { scope: 'row', text: iso(c) })))))); }
  function chartAbroad() {
    const d = $('chart'); d.hidden = S.m === 'ruler'; if (d.hidden || !d.open) return; const f = found(), s = sysOf(S.m === 'shoe'), R = []; let on = -1;
    if (S.m === 'ring') {
      const L = Z.ringRows(s), K = [s].concat(['us', 'uk', 'eu', 'it'].filter((k) => k !== s)), last = K.filter((k) => k !== 'it' || s === 'it'), me = f && Z.ringIn(f.ring, s);
      L.forEach((r) => { if (me && r.k === me.k) on = R.length; R.push(last.map((k) => r[k]).concat(Z.one(r.d), Z.one(r.s), s === 'it' ? [] : r.it)); }); table(last.map((k) => SYS[k]).concat(t('c_d'), t('c_c'), s === 'it' ? [] : 'IT, ES, ' + t('c_in')), R, on);
    } else if (S.m === 'bangle') {
      if (f) on = Z.bangle(f.bangle).k - 9; for (let k = 9; k <= 26; k++) { const r = [Z.one(Z.bmm(k)), Z.frac(Z.bmm(k))]; if (INCH) r.reverse(); R.push(r.concat(Math.round(Z.bmm(k) * Math.PI), Z.bname(k))); }
      const H = [t('c_d'), t('inch')]; if (INCH) H.reverse(); table(H.concat(t('c_c'), t('c_in')), R, on);
    } else {
      const kid = S.who === 'kids', [a, b] = kid ? [3, 16] : S.who === 'men' ? [5, 13] : [2, 10], mine = f && Z.shoe(f.shoe.L, S.who).k, two = (x, y) => (y ? x + ', ' + y : x), K = [s].concat(['us', 'uk', 'eu'].filter((k) => k !== s));
      for (let n = a; n <= b; n += 0.5) { const r = Z.shoe((n + (kid ? 10 : 23)) * Z.IN / 3, S.who); if (!r) continue; if (r.k === mine) on = R.length; const v = { us: two(r.us, r.us2), uk: r.n, eu: two(r.eu, r.eu2) }; R.push(K.map((k) => v[k]).concat(INCH ? [Z.frac(r.L), Z.one(r.L / 10)] : Z.one(r.L / 10))); }
      table(K.map((k) => SYS[k]).concat(INCH ? t('foot') + ' (in)' : [], t('c_foot')), R, on);
    }
  }
  $('chart').addEventListener('toggle', chart);

  /* ---- the sheet for the printer: everything in real millimetres ---- */
  /* abroad: Letter or A4, a strip with the sizes used there and a second one in mm (US sizes where mm are used), and a short chart */
  function sheetAbroad() {
    const W = 90, strip = (s) => { let o = `<path d="M0 5L5 .3H${W - 1}V9.700H5Z"/><text x="8" y="6.200">${s === 'eu' ? 'mm' : SYS[s]}</text>`; Z.ringRows(s).forEach((r) => { const whole = s === 'us' || s === 'uk' ? r.k % 2 === 0 : r[s] % 5 === 0, i = s === 'us' || s === 'uk' ? r.k / 2 : r[s] / 5; o += `<path d="M${r.s.toFixed(3)} .3v${whole ? 2.6 : 1.4}"/>`; if (whole && !(s === 'uk' && r.uk.length > 1)) o += `<text x="${r.s.toFixed(3)}" y="${i % 2 ? 5.400 : 8.600}" text-anchor="middle">${r[s]}</text>`; }); return `<svg viewBox="-.3 0 ${W} 10" width="${W}mm" height="10mm">${o}</svg>`; };
    const s = sysOf(), two = s === 'eu' || s === 'it' ? 'us' : 'eu', far = LETTER ? 240 : 250, H = far + 8, inch = el('i', { text: t('inch').toLowerCase() }).innerHTML; $('strips').innerHTML = strip(s) + strip(two);
    let r = `<path d="M.2 .2H26.800V${H - 0.2}H.2Z"/>`, i; for (i = 0; i <= far; i++) r += `<path d="M0 ${i + 4}h${i % 10 ? (i % 5 ? 3 : 4.500) : 7}"/>` + (i % 10 ? '' : `<text x="8" y="${i + 5.200}">${i / 10}</text>`); for (i = 0; i * Z.IN / 16 <= far; i++) r += `<path d="M27 ${i * Z.IN / 16 + 4}h-${i % 16 ? (i % 8 ? (i % 4 ? (i % 2 ? 1.600 : 2.500) : 3.200) : 4.500) : 6}"/>` + (i % 16 || !i ? '' : `<text x="20" y="${i * Z.IN / 16 + 5.200}" text-anchor="end">${i / 16}</text>`);
    $('p-ruler').innerHTML = `<svg viewBox="0 0 27 ${H}" width="27mm" height="${H}mm">${r}<text class="s" x="12.500" y="5">cm</text><text class="s" transform="translate(17 15.500) rotate(90)" text-anchor="middle">${inch}</text></svg>`;
    const K = [s].concat(['us', 'uk', 'eu'].filter((k) => k !== s)), P = Array.from({ length: 9 }, (_, j) => { const c = 36.5 + 2.55 * (4 + j); return Z.ringRow(Math.round((c - Z.STEP[s][0]) / Z.STEP[s][1]), s); }); $('p-chart').hidden = false; $('p-chart').replaceChildren(el('tbody', {}, ...K.map((k) => el('tr', {}, el('th', { text: SYS[k] }), ...P.map((r) => el('td', { text: String(r[k]) })))), el('tr', {}, el('th', { text: t('c_d') }), ...P.map((r) => el('td', { text: Z.one(r.s / Math.PI) })))));
    $('p-line').style.setProperty('width', INCH ? '4in' : '100mm', 'important'); $('p-line-t').textContent = INCH ? '4 in' : '10 cm'; $('p-by').textContent = EDU.WORLD.name + ' · ' + EDU.shareUrl().replace(/^https?:\/\//, '').split('/')[0];
    let c = $('p-css'); if (!c) { c = el('style', { id: 'p-css' }); document.head.append(c); } c.textContent = LETTER ? '@page { size: 8.5in 11in; margin: 10mm; } @media print { #sheet { height: 257mm; } #sheet #p-by { top: 247mm; } }' : '';
  }
  function sheet() {
    if (X) { sheetAbroad(); return; }
    const inch = el('i', { text: t('inch').toLowerCase() }).innerHTML, strip = () => { let s = '<path d="M0 5L5 .3H80V9.700H5Z"/>', n; for (n = 1; n <= 32; n++) s += `<path d="M${40 + n} .3v${n % 5 ? 2 : 4}"/>`; for (n = 5; n <= 30; n += 5) s += `<text x="${40 + n}" y="7.600" text-anchor="middle">${n}</text>`; return `<svg viewBox="-.3 0 81 10" width="81mm" height="10mm">${s}</svg>`; };
    let r = '<path d="M.2 .2H26.800V257.800H.2Z"/>', i; for (i = 0; i <= 250; i++) r += `<path d="M0 ${i + 4}h${i % 10 ? (i % 5 ? 3 : 4.500) : 7}"/>` + (i % 10 ? '' : `<text x="8" y="${i + 5.200}">${i / 10}</text>`); for (i = 0; i * Z.IN / 8 <= 250; i++) r += `<path d="M27 ${i * Z.IN / 8 + 4}h-${i % 8 ? (i % 4 ? 2.500 : 4) : 6}"/>` + (i % 8 || !i ? '' : `<text x="20" y="${i * Z.IN / 8 + 5.200}" text-anchor="end">${i / 8}</text>`);
    $('strips').innerHTML = strip() + strip(); $('p-ruler').innerHTML = `<svg viewBox="0 0 27 258" width="27mm" height="258mm">${r}<text class="s" x="12.500" y="5">cm</text><text class="s" transform="translate(17 15.500) rotate(90)" text-anchor="middle">${inch}</text></svg>`;
  }
  $('btn-print').onclick = () => window.print();

  /* ---- everything on its place ---- */
  const PIC = {
    ring: '<path d="M33 92V32a15 15 0 0 1 30 0v60"/><path d="M41 32v-4a7 7 0 0 1 14 0v4z"/><path class="hi" d="M29 56h38v9H29z"/><path class="hi" d="M67 56l20 9v9L67 65M75 60v5M81 63v5"/>',
    bangle: '<path d="M26 46V20a6 6 0 0 1 12 0v22M38 42V13a6 6 0 0 1 12 0v29M50 42V15a6 6 0 0 1 12 0v27M62 42V22a5.500 5.500 0 0 1 11 0v26c0 16-6 18-7 26v18M26 58c0 12 8 14 8 22v12"/><path d="M34 70c8 2 18 0 22-7"/><path class="hi" d="M22 46h55v10H22zM32 46v5M41 46v5M50 46v5M59 46v5M68 46v5"/>',
    shoe: '<path d="M37 88c-8 0-12-7-11-16 1-9 4-13 2-22-2-10-3-14-1-19 3-7 10-9 17-7 9 3 13 10 12 21-1 10-6 16-7 25-1 9-2 18-12 18z"/><path d="M32 17a4 5 0 1 0 .1 0M43 15a3 3.500 0 1 0 .1 0M50 18a2.500 3 0 1 0 .1 0M55 23a2.200 2.600 0 1 0 .1 0"/><path class="hi" d="M22 12h64M22 88h64M78 16v68M74 21l4-6 4 6M74 79l4 6 4-6"/>',
  };
  let seen = '';
  function draw() {
    const m = S.m, scr = onScreen(), p = px(), out = pinched(), set = scr && !out && (!p || again); seen = JSON.stringify([now(), out]);
    all('[data-m]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m))); $('ways').hidden = m === 'shoe' || m === 'ruler'; $('who').hidden = m !== 'shoe'; $('box').classList.toggle('ruling', m === 'ruler' && !set && !out);
    if (!$('ways').hidden) all('[data-w]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.w === S[m + 'Way'])); b.textContent = t(b.dataset.w === 'scr' ? (m === 'ring' ? 'w_ring' : 'w_bangle') : m === 'ring' ? 'w_strip' : 'w_hand'); });
    all('[data-who]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.who === S.who)));
    if (X) { const f = $('f-sys'), K = m === 'shoe' ? ['us', 'uk', 'eu'] : ['us', 'uk', 'eu', 'it']; $('sys-row').hidden = m === 'bangle' || m === 'ruler' || (scr && (set || out)); f.replaceChildren(...K.map((k) => el('option', { value: k, text: SYS[k] }))); f.value = sysOf(m === 'shoe'); }
    $('pinch').hidden = !(scr && out); $('cal').hidden = !set; const talk = !scr; $('say').hidden = set || (scr && out); $('pic').hidden = !talk; if (talk) $('pic').innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${PIC[m]}</svg>`;
    $('say-t').textContent = meter(t(m === 'ruler' ? 's_ruler' : m === 'shoe' ? 's_shoe' : scr ? (m === 'ring' ? 's_ringon' : 's_bangleon') : m === 'ring' ? 's_strip' : 's_hand'));
    $('type').hidden = scr; if (!scr) { $('len-l').textContent = t(m === 'shoe' ? 'foot' : m === 'bangle' ? 'round' : 'len'); if ($('f-len').value !== S[m]) $('f-len').value = S[m]; units(); }
    const lay = scr && !set && !out, circle = lay && m !== 'ruler'; $('lay').hidden = !circle; $('ruler').hidden = !(lay && m === 'ruler'); $('set-row').hidden = !lay;
    if (set) setting(); else trial = 0; if (circle) { sizeDial(...Z.ON[m], 0.1); disc(); } if (lay && m === 'ruler') ruler(); result(); chart();
  }
  function units() { const f = $('f-u'), k = { cm: 1, mm: 10, inch: 1 / 2.54 }[S.u], ex = { ring: 5.2, bangle: 18, shoe: S.who === 'kids' ? 16 : 24 }[S.m] * k; f.value = S.u; $('f-len').placeholder = INCH && S.u === 'inch' ? Z.frac(ex * Z.IN, 8) : Z.one(ex); }
  if (X) { $('f-sys').onchange = () => { S.sys = $('f-sys').value; keep(); if (!$('lay').hidden) disc(); result(); chart(); family(); sheet(); }; const w = document.querySelector('[data-m="bangle"]'); w.parentNode.append(w); }
  all('[data-m]').forEach((b) => { b.onclick = () => { S.m = b.dataset.m; again = false; $('undo').hidden = true; keep(); draw(); show(); }; });
  all('[data-w]').forEach((b) => { b.onclick = () => { S[S.m + 'Way'] = b.dataset.w; again = false; $('undo').hidden = true; keep(); draw(); show(); }; });
  all('[data-who]').forEach((b) => { b.onclick = () => { S.who = b.dataset.who; keep(); draw(); }; });
  $('f-len').oninput = () => { $('undo').hidden = true; S[S.m] = $('f-len').value.slice(0, 12); keep(); result(); chart(); }; $('f-u').onchange = () => { S.u = $('f-u').value; keep(); units(); result(); chart(); };
  /* zoom, another screen, a turned phone: look whether the setting still belongs to this state */
  const look = () => { if (JSON.stringify([now(), pinched()]) !== seen) { trial = 0; draw(); } else if (S.m === 'ruler' && !$('ruler').hidden) ruler(); };
  let wait; const soon = () => { clearTimeout(wait); wait = setTimeout(look, 120); }; window.addEventListener('resize', soon); window.addEventListener('orientationchange', soon); if (window.visualViewport) visualViewport.addEventListener('resize', soon);
  window.addEventListener('focus', soon); window.addEventListener('pageshow', soon); if (window.screen && screen.addEventListener) screen.addEventListener('change', soon);      /* the window was moved to another screen */
  (function sharp() { if (!window.matchMedia) return; const q = matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)'); if (q.addEventListener) q.addEventListener('change', () => { soon(); sharp(); }, { once: true }); })();
  function words() { $('f-u').replaceChildren(...['cm', 'mm', 'inch'].map((u) => el('option', { value: u, text: meter(t(u)) }))); if (!$('undo').hidden) { $('undo').hidden = true; back = null; } sheet(); draw(); family(); }
  EDU.onLang(words); words(); window.__appTest = { s: () => S, px, now, look, found };
})();
