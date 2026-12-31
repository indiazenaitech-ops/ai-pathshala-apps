/* HCF, LCM & Factors with Steps (apps/hcf-lcm-factors): the page. The sums are in engine.js (window.HLF). Nothing leaves this device. */
(function () {
  'use strict';
  const H = window.HLF, B = BigInt, store = EDU.store('hcf-lcm-factors'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  /* abroad the English text says GCF; where schools say HCF (Britain, Ireland, Australia ...) it stays HCF */
  if (EDU.abroad && 'GB IE AU NZ SG HK NG ZA KE MY GH PK BD LK NP'.split(' ').includes(EDU.region.c)) window.APP_WORLD = {};
  H.HOME.points = !!(EDU.abroad && EDU.region.k);
  EDU.init({ slug: 'hcf-lcm-factors', title: 'app_title' });
  const MANY = 10, PARTS = 6, LIMIT = 10000, SET = 10, SHEET = 12, METHODS = ['pf', 'lad', 'euc', 'list'], JOBS = ['simp', 'miss', 'share'], TOPICS = ['mix', 'hl', 'word', 'fac', 'ratio'];

  /* ---- what is remembered, cleaned when it is read ---- */
  const s0 = store.get('s', null), o = s0 && typeof s0 === 'object' && !Array.isArray(s0) ? s0 : {}, str = (v, d) => (typeof v === 'string' ? v.slice(0, 120) : d), pick = (v, list, d) => (list.includes(v) ? v : d);
  const strs = (v, min, max, d) => { const a = Array.isArray(v) ? v.slice(0, max).map((x) => str(x, '')) : d.slice(); while (a.length > min && !a[a.length - 1].trim()) a.pop(); while (a.length < min) a.push(''); return a; };
  const S = { nums: strs(o.nums, 2, MANY, ['12', '18']), m: pick(o.m, METHODS, 'pf'), f: str(o.f, '60'), p: str(o.p, '100'), job: pick(o.job, JOBS, 'simp'), simp: strs(o.simp, 2, PARTS, ['12', '18']), miss: strs(o.miss, 4, 4, ['3', '4', '15', '']), amt: str(o.amt, '1000'), share: strs(o.share, 2, PARTS, ['2', '3']), topic: pick(o.topic, TOPICS, 'mix'), lv: pick(o.lv, [0, 1, 2], 0), view: pick(o.view, ['v_hl', 'v_fac', 'col_ratio', 'v_pra'], 'v_hl') };
  const P = { set: [], at: 0, marks: [], tries: 0 };
  const okQ = (q) => q && H.KINDS.mix.includes(q.kind) && Array.isArray(q.nums) && q.nums.length > 0 && q.nums.length < 5 && q.nums.every((n) => Number.isInteger(n) && n > 0 && n <= H.MAX) && /^\d{1,30}$/.test(q.ans) && (q.kind !== 'term' || (q.nums.length === 4 && [0, 1, 2, 3].includes(q.at)));
  { const q = store.get('q', null); if (q && Array.isArray(q.set) && q.set.length === SET && q.set.every(okQ) && Array.isArray(q.marks) && Number.isInteger(q.at) && q.at >= 0 && q.at <= SET) { P.set = q.set; P.at = q.at; P.marks = q.set.map((x, i) => pick(q.marks[i], [0, 1, 2, 3], 0)); P.tries = pick(q.tries, [0, 1], 0); } }
  const keep = () => store.set('s', S), keepQ = () => store.set('q', { set: P.set, at: P.at, marks: P.marks, tries: P.tries });

  /* ---- how numbers are written ---- */
  const iso = (x) => '\u2066' + x + '\u2069', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = (k) => String(k).replace(/\d/g, (d) => SUP[d]);
  const powers = (f) => f.map(([p, k]) => p + (k > 1 ? sup(k) : '')).join(' × '), prod = (l) => l.join(' × ');
  /* a result with its groups of three (12,34,567 in India); steps stay plain, so that a comma always parts two numbers */
  const grp = (n) => { const [i, d] = String(n).split('.'); return (i.length > 4 ? EDU.fmt(B(i)) : i) + (d ? '.' + d : ''); };
  const mixed = ([p, q]) => (p < q ? '' : p / q + (p % q ? '\u00a0' : '')) + (p % q ? p % q + '\u2044' + q : '');        /* with the fraction slash: fonts draw it as a small fraction */
  const text = (v, frac) => { if (frac) return mixed(v); const w = H.writeOf(v); return w.dec ? w.int + '.' + w.dec : w.q ? mixed(v) : String(w.int); };
  const round = (v, d) => { const w = H.writeOf(H.near(v, d), d); return w.dec ? w.int + '.' + w.dec : String(w.int); };
  const eq = (name, how, val) => name + ' = ' + (how === String(val) ? '' : how + ' = ') + val;

  /* ---- a working is a list of lines; from it come the page and the text to copy ----
     ['h', heading] ['s', sentence] ['m', maths] ['e', maths, the result] ['l', label, {head, tail, count}, isHit] ['t', ladder] */
  const listText = (c) => [...c.head, ...(c.tail.length ? ['…'] : []), ...c.tail].join(', ');
  function line(x) {
    const [k, a, b, hit] = x;
    if (k === 'h') return el('h3', { text: a }); if (k === 's') return el('p', { class: 'hl-say', text: a });
    if (k === 'm' || k === 'e') return el('p', { class: 'hl-m no-i18n' + (k === 'e' ? ' end' : ''), text: a });
    if (k === 'l') { const box = el('p', { class: 'hl-m no-i18n' }); const put = (n, i) => { if (i) box.append(', '); box.append(hit && hit(n) ? el('b', { class: 'hl-hit', text: String(n) }) : String(n)); }; b.head.forEach(put); if (b.tail.length) { box.append(', …'); b.tail.forEach((n) => put(n, 1)); } return el('div', { class: 'hl-list' }, el('span', { text: a + (b.tail.length && b.count ? ' · ' + t('s_all', { n: iso(b.count) }) : '') }), box); }
    const rows = a.rows.map((r) => el('tr', {}, el('th', { scope: 'row', text: String(r.p) }), ...r.nums.map((n) => el('td', { text: String(n) })), el('td', { class: 'ok', text: r.all ? '✓' : '' })));
    return el('div', { class: 'scroll-x', tabindex: '0', role: 'group', 'aria-label': t('m_lad') }, el('table', { class: 'hl-lad no-i18n' }, el('tbody', {}, ...rows, el('tr', {}, el('td', { class: 'ok' }), ...a.last.map((n) => el('td', { text: String(n) })), el('td', { class: 'ok' })))));
  }
  const plain = (W) => W.map(([k, a, b]) => (k === 'h' ? '\n' + a : k === 'l' ? a + ': ' + listText(b) : k === 't' ? a.rows.map((r) => r.p + ' | ' + r.nums.join(', ') + (r.all ? ' ✓' : '')).join('\n') + '\n  | ' + a.last.join(', ') : a)).join('\n');
  const show = (box, W) => box.replaceChildren(...W.map(line));
  const say = (box, msg) => { box.hidden = !msg; if (box.textContent !== msg) box.textContent = msg; };

  /* ---- HCF and LCM: the working in the chosen way; only = 'h' or 'l' for one of the two ---- */
  function working(list, m, only) {
    const W = [], h = only !== 'l', l = only !== 'h', HS = t('hcf_s'), LS = t('lcm_s'), all = (x) => iso(x.join(', '));
    if (m === 'pf') { const r = H.byPrimes(list); W.push(['s', t('s_pf')]); r.rows.forEach((x) => { const s = prod(H.spread(x.f)), p = powers(x.f); W.push(['m', x.n + ' = ' + (s || x.n) + (p !== s ? ' = ' + p : '')]); });
      if (h) { W.push(['s', t(r.h.length ? 's_pf_h' : 's_no')]); W.push(['e', eq(HS, powers(r.h) || '1', r.hcf)]); } if (l) { W.push(['s', t('s_pf_l')]); W.push(['e', eq(LS, powers(r.l) || '1', r.lcm)]); } }
    if (m === 'lad') { const r = H.ladder(list), a = r.rows.filter((x) => x.all).map((x) => x.p); if (r.rows.length) { W.push(['s', t('s_lad')]); W.push(['t', r]); }
      W.push(['s', t(a.length ? 's_lad_h' : 's_no')]); W.push(['e', eq(HS, prod(a) || '1', r.hcf)]); if (r.rows.length) W.push(['s', t('s_lad_l')]); W.push(['e', eq(LS, prod(r.rows.map((x) => x.p)) || '1', r.lcm)]); }
    if (m === 'euc') { const r = H.euclid(list), steps = (ls) => ls.forEach(([a, b, q, z]) => W.push(['m', a + ' = ' + b + ' × ' + q + ' + ' + z])), two = list.length === 2; W.push(['s', t('s_euc')]);
      for (const x of r.h) { if (!two) W.push(['h', t('hcf_of', { n: all([x.a, x.b]) })]); steps(x.lines); if (!two) W.push(['m', HS + ' = ' + x.g]); if (String(x.g) === '1') break; } W.push(['e', HS + ' = ' + r.hcf]);
      W.push(['s', t('s_euc_l')]); for (const x of r.m) { if (!two) W.push(['h', t('lcm_of', { n: all([x.a, x.b]) })]); if (x.lines) steps(x.lines); W.push(['m', x.a + ' × ' + x.b + ' ÷ ' + x.g + ' = ' + x.l]); } W.push(['e', LS + ' = ' + r.lcm]); }
    if (m === 'list') { const r = H.lists(list), g = Number(r.hcf); r.factors.forEach((x) => W.push(['l', t('s_fac_of', { n: iso(x.n) }), x, (d) => g % d === 0])); W.push(['l', t('s_com'), r.common]); W.push(['s', t('s_com_h')]); W.push(['e', HS + ' = ' + r.hcf]);
      r.multiples.forEach((x) => W.push(['l', t('s_mul_of', { n: iso(x.n) }), x, (d) => String(d) === String(r.lcm)])); W.push(['s', t('s_com_l')]); W.push(['e', LS + ' = ' + r.lcm]); }
    if (!only && list.length === 2) { const g = H.hcf(list), k = H.lcm(list); W.push(['s', t('s_chk')]); W.push(['m', g + ' × ' + k + ' = ' + B(g) * k]); W.push(['m', list[0] + ' × ' + list[1] + ' = ' + H.times(list)]); }
    return W;
  }
  const NUM = { list: [], W: [] };
  const big = (id, v) => { const e = $(id), s = grp(v); e.textContent = s; e.className = 'hl-val no-i18n' + (s.length > 17 ? ' long' : s.length > 9 ? ' mid' : ''); return s.length > 13; };
  const field = (n, v, mode) => { const i = el('input', { class: 'hl-box no-i18n', type: 'text', dir: 'ltr', inputmode: mode, enterkeyhint: 'next', autocomplete: 'off', maxlength: '120', 'aria-label': t('num_n', { n: n + 1 }) }); i.value = v; return i; };
  const inputs = (box) => [...box.querySelectorAll('input')];
  /* Enter goes to the next box, from the last one the keyboard closes and the answer is in sight */
  const enter = (box) => box.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const a = inputs(box), n = a[a.indexOf(e.target) + 1]; if (n) { n.focus(); n.select(); } else e.target.blur(); });
  const pasted = (e) => { try { return (e.clipboardData || window.clipboardData).getData('text') || ''; } catch (x) { return ''; } };

  function numBoxes() { $('n-boxes').replaceChildren(...S.nums.map((v, i) => { const f = field(i, v, 'numeric'); f.oninput = () => { S.nums[i] = f.value; keep(); numbers(); };
    f.onpaste = (e) => { const p = H.pieces(pasted(e), !S.nums.some((x, k) => k !== i && x.trim())); if (p.length < 2) return; e.preventDefault(); const rest = S.nums.slice(i + 1).filter((x) => x.trim()); S.nums = strs([...S.nums.slice(0, i), ...p, ...(i ? rest : [])], 2, 30, []); keep(); numBoxes(); numbers(); $('n-boxes').querySelectorAll('input')[Math.min(S.nums.length, i + p.length) - 1].focus(); }; return f; })); $('n-add').hidden = S.nums.length >= MANY; }
  function numbers() {
    const list = [], f = inputs($('n-boxes')), alone = S.nums.filter((v) => v.trim()).length < 2; let bad = '', minus = false, more = false;
    S.nums.forEach((v, i) => { let wrong = ''; more = more || !/^[-+]?\d*$/.test(H.plain(v)); H.pieces(v, alone).forEach((p) => { const r = H.whole(p); if (r.bad) wrong = wrong || r.bad; else { list.push(r.n); minus = minus || r.minus; } }); if (f[i]) { if (wrong) f[i].setAttribute('aria-invalid', 'true'); else f[i].removeAttribute('aria-invalid'); } bad = bad || wrong; });
    const msg = bad ? 'e_' + bad : list.length > MANY ? 'e_many' : list.length < 2 ? 'e_two' : ''; say($('n-msg'), msg ? t(msg) : ''); $('n-res').hidden = $('n-work-card').hidden = !!msg; $('n-minus').hidden = !!msg || !minus; $('n-read').hidden = !!msg; $('n-read').classList.toggle('hl-onpaper', !more); if (!msg) $('n-read').textContent = t('n_read', { n: iso(list.join(', ')) }); NUM.list = msg ? [] : list; if (msg) return;
    const w = [big('v-hcf', H.hcf(list)), big('v-lcm', H.lcm(list))]; $('n-res').classList.toggle('one', w[0] || w[1]); work();
  }
  function work() { document.querySelectorAll('#n-pick button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === S.m))); if (NUM.list.length) { NUM.W = working(NUM.list, S.m); show($('n-work'), NUM.W); } }
  enter($('n-boxes'));
  $('n-add').onclick = () => { S.nums.push(''); keep(); numBoxes(); numbers(); inputs($('n-boxes')).pop().focus(); };
  $('n-clear').onclick = () => { S.nums = ['', '']; keep(); numBoxes(); numbers(); inputs($('n-boxes'))[0].focus(); };
  $('n-copy').onclick = () => { const n = iso(NUM.list.join(', ')); EDU.copy([t('hcf_of', { n }) + ' = ' + H.hcf(NUM.list), t('lcm_of', { n }) + ' = ' + H.lcm(NUM.list), '', t('working') + ': ' + t('m_' + S.m), plain(NUM.W)].join('\n')); };
  /* a comma typed here parts two numbers in every country (the site turns it into a decimal point for visitors who write 12,50) */
  window.addEventListener('input', (e) => { if (e.data === ',' && H.HOME.points && e.target.closest && e.target.closest('#n-boxes')) { e.stopPropagation(); e.target.oninput(); } }, true);
  $('n-print').onclick = () => { document.body.classList.remove('hl-paper'); window.print(); };

  /* ---- factors and primes ---- */
  function factors() {
    const p = H.pieces(H.ungroup(S.f)), r = p.length === 1 ? H.whole(p[0]) : { bad: 'whole' }; say($('f-msg'), r.bad ? t('e_' + r.bad) : ''); $('f-out').hidden = !!r.bad; $('f-in').setAttribute('aria-invalid', String(!!r.bad)); const n = r.bad ? 0 : r.n, f = n ? H.factor(n) : [], prime = f.length === 1 && f[0][1] === 1; $('f-tree-card').hidden = n < 2 || prime; F.n = n; F.prime = prime; if (!n) return;
    const steps = H.tree(n), all = H.divisors(n), pairs = H.pairs(n), N = iso(n); const minus = r.minus ? t('n_minus') + ' ' : ''; let why = '';
    if (prime) { why = t('f_two', { n: N }); if (n > 3) { const [a, b] = H.tried(n); why += ' ' + t('f_try', { p: iso(a), q: iso(b), n: N }); } } else if (n > 1) why = t('f_div', { m: iso(steps[0][1] + ' × ' + steps[0][2] + ' = ' + n) });
    $('f-say').textContent = n === 1 ? t('f_one') : t(prime ? 'f_yes' : 'f_no', { n: N }); $('f-why').textContent = minus + why; $('f-why').hidden = !minus && !why;
    const box = (cls, role) => el(cls, { class: 'hl-long no-i18n', tabindex: '0' });
    const list = box('div'); list.setAttribute('role', 'group'); list.setAttribute('aria-label', t('f_all')); list.append(el('p', { class: 'hl-m', text: all.join(', ') }));
    const two = el('div', { class: 'hl-long no-i18n', tabindex: '0', role: 'group', 'aria-label': t('f_pairs') }, el('ul', { class: 'hl-pairs' }, ...pairs.map(([a, b]) => el('li', {}, el('p', { class: 'hl-m', text: a + ' × ' + b })))));
    $('f-list').replaceChildren(el('h3', { text: t('f_all') + ' (' + all.length + ')' }), list, el('h3', { text: t('f_pairs') }), two);
    $('f-steps').replaceChildren(...steps.map(([a, b, c]) => el('li', { text: a + ' = ' + b + ' × ' + c }))); const s = prod(H.spread(f)), w = powers(f); $('f-pf').textContent = n + ' = ' + s + (w !== s ? ' = ' + w : ''); tree();
  }
  const F = { n: 0, prime: false, w: 0 };
  /* The tree on any screen: the prime of each split stands on the left, the rest goes on below. How far the rest moves to the right (dx) depends on the room;
     a very long tree goes straight down, so nothing is ever wider than the screen. */
  function tree() {
    const box = $('f-tree'), room = box.clientWidth || 300; F.w = room; if (F.n < 2 || F.prime) return box.replaceChildren(); const st = H.tree(F.n), wide = (n) => Math.max(38, String(n).length * 9.6 + 20), W = Math.min(room, 560) - 4; let dx = 44, ld, x0, right;
    for (; dx >= 0; dx -= 2) { ld = Math.max(34, ...st.map(([, p, r]) => (wide(p) + wide(r)) / 2 + 10 - dx)); x0 = Math.max(wide(st[0][0]) / 2, ...st.map(([, p], i) => ld + wide(p) / 2 - i * dx)); right = Math.max(...st.map(([a, , r], i) => Math.max(x0 + i * dx + wide(a) / 2, x0 + (i + 1) * dx + wide(r) / 2))); if (right <= W) break; } dx = Math.max(0, dx);
    const DY = st.length > 12 ? 46 : 56, h = st.length * DY + 40, L = [], N = [], k = Math.max(right + 4, 60), node = (x, y, n, p) => { const w = wide(n); N.push('<g' + (p ? ' class="p"' : '') + '><rect x="' + (x - w / 2).toFixed(1) + '" y="' + (y - 16) + '" width="' + w.toFixed(1) + '" height="32" rx="' + (p ? 16 : 8) + '"/><text x="' + x.toFixed(1) + '" y="' + (y + 1) + '">' + n + '</text></g>'); }, join = (a, b, c, d) => L.push('<line x1="' + a.toFixed(1) + '" y1="' + (b + 16) + '" x2="' + c.toFixed(1) + '" y2="' + (d - 16) + '"/>');
    st.forEach(([a, p, r], i) => { const x = x0 + 2 + i * dx, y = 20 + i * DY, end = i === st.length - 1; if (!i) node(x, y, a, false); join(x, y, x - ld, y + DY); join(x, y, x + dx, y + DY); node(x - ld, y + DY, p, true); node(x + dx, y + DY, r, end); });
    box.innerHTML = '<svg class="hl-tree" aria-hidden="true" width="' + k.toFixed(0) + '" height="' + h + '" viewBox="0 0 ' + k.toFixed(0) + ' ' + h + '">' + L.join('') + N.join('') + '</svg>';        /* numbers only: nothing typed by a person gets in here as text */
  }
  function primes() { const p = H.pieces(H.ungroup(S.p)), r = p.length === 1 ? H.whole(p[0]) : { bad: 1 }, ok = !r.bad && !r.minus && r.n > 1 && r.n <= LIMIT; $('p-msg').hidden = ok; $('p-out').hidden = !ok; $('p-in').setAttribute('aria-invalid', String(!ok)); if (!ok) return; const l = H.primesTo(r.n); $('p-count').textContent = t('p_count', { n: iso(r.n), k: iso(l.length) }); $('p-list').textContent = l.join(', '); }
  $('f-in').oninput = () => { S.f = $('f-in').value; keep(); factors(); }; $('p-in').oninput = () => { S.p = $('p-in').value; keep(); primes(); };
  [$('f-in'), $('p-in')].forEach((i) => { i.onkeydown = (e) => { if (e.key === 'Enter') i.blur(); }; });
  window.addEventListener('resize', () => { if ($('f-tree').clientWidth && $('f-tree').clientWidth !== F.w) tree(); });

  /* ---- ratio ---- */
  const colon = () => el('span', { 'aria-hidden': 'true', text: ':' });
  let last = null, fr = false;
  function ratioBoxes() {
    const a = S[S.job], miss = S.job === 'miss', f = a.map((v, i) => { const b = field(i, v, 'decimal'); if (miss) b.placeholder = '?'; b.onfocus = () => { last = b; }; b.oninput = () => { if (!miss && b.value.includes(':')) return spread(i, b.value); a[i] = b.value; keep(); ratio(); }; b.onpaste = (e) => { const s = pasted(e); if (miss || !s.includes(':')) return; e.preventDefault(); spread(i, s); }; return b; });
    last = null; $('r-boxes').replaceChildren(...(miss ? [el('div', { class: 'hl-eq' }, f[0], colon(), f[1]), el('span', { 'aria-hidden': 'true', text: '=' }), el('div', { class: 'hl-eq' }, f[2], colon(), f[3])] : f.flatMap((b, i) => (i ? [colon(), b] : [b])))); $('r-add').hidden = miss || a.length >= PARTS; $('r-leave').hidden = !miss; $('r-amt').hidden = S.job !== 'share';
  }
  /* "2:3:5" typed or pasted into one box goes into the boxes */
  function spread(i, s) { const a = S[S.job], p = s.split(':').map((x) => x.trim()); S[S.job] = [...a.slice(0, i), ...p, ...a.slice(i + p.length)].slice(0, PARTS); keep(); ratioBoxes(); ratio(); const f = inputs($('r-boxes')), n = f[Math.min(f.length, i + p.length) - 1]; n.focus(); if (n.value) n.select(); }
  const result = (label, val) => el('div', { class: 'hl-res', style: { marginTop: '14px' } }, el('b', { text: label }), el('div', { class: 'hl-val no-i18n' + (val.length > 26 ? ' long' : val.length > 13 ? ' mid' : ''), text: val }));
  const terms = (l) => l.join(' : ');
  /* a : b = c : d, one of them null -> the working */
  const missWork = (v, txt) => { const r = H.missing(v), [i, j] = r.pair, x = text(r.x), k = text(v[r.mate]), pr = text(r.prod); return { x, near: H.writeOf(r.x).q ? round(r.x, 2) : '', W: [['s', t('s_cross')], ['m', (r.at === 0 || r.at === 3 ? (r.at ? txt[0] + ' × x' : 'x × ' + txt[3]) + ' = ' + txt[1] + ' × ' + txt[2] : txt[0] + ' × ' + txt[3] + ' = ' + (r.at === 1 ? 'x × ' + txt[2] : txt[1] + ' × x'))], ['m', 'x = ' + txt[i] + ' × ' + txt[j] + ' ÷ ' + txt[r.mate] + ' = ' + pr + ' ÷ ' + k], ['e', 'x = ' + x]] }; };
  const shareWork = (amt, r, txt) => { const S1 = r.S, sum = String(r.sum), one = text(r.one), W = []; if (String(S1.m) !== '1') W.push(...scale(txt, S1)); W.push(['s', t('s_sum')], ['m', S1.ints.join(' + ') + ' = ' + sum], ['s', t('s_one')], ['m', amt + ' ÷ ' + sum + ' = ' + one], ['s', t('s_each')]); S1.ints.forEach((n, i) => { const x = text(r.exact[i]), y = r.even ? x : fixed(r.rounded[i], r.d); W.push(['m', n + ' × ' + one + ' = ' + x + (r.even || x === y ? '' : ' ≈ ' + y)]); }); W.push(['s', t('s_tot')], ['m', r.rounded.map((x) => (r.even ? text(x) : fixed(x, r.d))).join(' + ') + ' = ' + amt]); return W; };
  const fixed = (v, d) => { const u = B(10) ** B(d), n = (v[0] * u) / v[1]; return n / u + '.' + String(n % u).padStart(d, '0'); };
  const scale = (txt, r) => [['s', t(fr ? 's_frac' : 's_dec', { n: iso(r.m) })], ['m', terms(txt) + ' = ' + terms(r.ints)]];
  function ratio() {
    document.querySelectorAll('#r-pick button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === S.job)));
    const job = S.job, a = S[job], f = inputs($('r-boxes')), used = a.map((v) => !!v.trim()), P1 = a.map((v, i) => (used[i] ? H.part(v) : null)); let bad = ''; P1.forEach((p, i) => { const w = p && p.bad; if (w) f[i].setAttribute('aria-invalid', 'true'); else f[i].removeAttribute('aria-invalid'); if (w) bad = bad || (w === 'long' ? 'e_long' : 'e_ratio'); });
    let am = null; if (job === 'share') { am = H.part(S.amt, true); if (am.bad !== 'long' && am.kind === 'frac') am = { bad: 'pos' }; $('r-amt-in').setAttribute('aria-invalid', String(!!am.bad)); if (am.bad) bad = bad || (am.bad === 'long' ? 'e_long' : 'e_amt'); }
    const parts = P1.filter((p) => p && !p.bad), res = $('r-res'); let W = [], R = [];
    if (!bad && job !== 'miss' && parts.length < 2) bad = 'e_two'; if (!bad && job === 'miss' && parts.length < 3) bad = 'e_three';
    say($('r-msg'), bad ? t(bad) : ''); res.hidden = $('r-work-card').hidden = !!bad; if (bad) return; const txt = parts.map((p) => text(p.v, p.kind === 'frac')); fr = parts.some((p) => p.kind === 'frac');
    if (job === 'simp') { const r = H.simplify(parts); R = [result(t('r_low'), terms(r.out))]; if (String(r.m) !== '1') W.push(...scale(txt, r)); if (String(r.g) !== '1') W.push(['s', t('s_div', { n: iso(r.g) })], ['e', terms(r.ints) + ' = ' + terms(r.out)]); else W.push(['s', t('s_is_low')], ['e', terms(r.out)]); }
    if (job === 'miss') { if (parts.length === 4) { const v = parts.map((p) => p.v), x = H.mul(v[0], v[3]), y = H.mul(v[1], v[2]), same = x[0] === y[0] && x[1] === y[1]; R = [el('p', { class: 'hl-verdict', text: t(same ? 'r_eq' : 'r_ne') })]; W = [['s', t('s_cross')], ['m', txt[0] + ' × ' + txt[3] + ' = ' + text(x)], ['m', txt[1] + ' × ' + txt[2] + ' = ' + text(y)]]; }
      else { let k = 0; const v = a.map((s, i) => (used[i] ? P1[i].v : null)), tx = a.map((s, i) => (used[i] ? txt[k++] : 'x')), r = missWork(v, tx); W = r.W; R = [result(t('r_miss'), r.x + (r.near ? ' ≈ ' + r.near : ''))]; } }
    if (job === 'share') { const r = H.shareOut(am.v, am.places || 0, parts), amt = text(am.v); W = shareWork(amt, r, txt); R = [el('ul', { class: 'hl-shares' }, ...r.rounded.map((x, i) => el('li', {}, el('span', { text: t('r_part', { n: iso(i + 1) }) + ' (' + iso(txt[i]) + ')' }), el('b', { class: 'no-i18n', text: grp(r.even ? text(x) : fixed(x, r.d)) }))))]; if (!r.even) R.push(el('p', { class: 'hl-note', text: t('r_round', { n: iso(amt) }) })); }
    res.replaceChildren(...R); show($('r-work'), W);
  }
  enter($('r-boxes')); $('r-amt-in').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); inputs($('r-boxes'))[0].focus(); } };
  $('r-amt-in').oninput = () => { S.amt = $('r-amt-in').value; keep(); ratio(); }; $('r-amt-in').onfocus = () => { last = $('r-amt-in'); };
  $('r-add').onclick = () => { S[S.job].push(''); keep(); ratioBoxes(); ratio(); inputs($('r-boxes')).pop().focus(); };
  /* number keyboards of phones have no "/": this key writes it into the box in use, and the keyboard stays open */
  $('r-slash').onpointerdown = (e) => e.preventDefault(); $('r-slash').onclick = () => { const b = last && last.isConnected ? last : inputs($('r-boxes'))[0]; b.focus(); b.setRangeText('/', b.selectionStart, b.selectionEnd, 'end'); b.dispatchEvent(new Event('input')); };

  /* ---- practice ---- */
  const R = EDU.randInt, hide4 = (q) => q.nums.map((n, i) => (i === q.at ? '?' : n)), four = (l) => l[0] + ' : ' + l[1] + ' = ' + l[2] + ' : ' + l[3];
  const whole = (s) => iso(s.replace(/ : /g, '\u00a0:\u00a0'));        /* a ratio in a sentence never breaks in the middle */
  function ask(q) { const [a, b, c] = q.nums.map((n) => iso(q.kind === 'money' ? grp(n) : n)), r = (i) => whole(q.nums[i] + ' : ' + q.nums[i + 1]); if (q.kind === 'hcf' || q.kind === 'lcm') return t(q.kind + '_of', { n: iso(q.nums.join(', ')) }) + ' = ?'; if (q.kind === 'term') return t('q_term', { m: whole(four(hide4(q))) }); if (q.kind === 'money') return t('q_money', { a, r: r(1) }).replace(/₹\u2066/, '\u2066₹'); if (q.kind === 'paint') return t('q_paint', { a: c, r: r(0) }); return t('q_' + q.kind, { a, b }); }
  const frac = (n) => [B(n), B(1)];
  function solve(q) {
    const n = q.nums; switch (q.kind) {
      case 'hcf': return working(n, 'pf', 'h'); case 'lcm': return working(n, 'pf', 'l');
      case 'tile': case 'rope': case 'pack': return [['s', t('q_hcf')], ...working(n, 'pf', 'h')]; case 'bell': case 'track': case 'sweets': return [['s', t('q_lcm')], ...working(n, 'pf', 'l')];
      case 'count': return [['l', t('s_fac_of', { n: iso(n[0]) }), { head: H.divisors(n[0]), tail: [] }]];
      case 'big': return [['m', n[0] + ' = ' + prod(H.spread(H.factor(n[0])))]];
      case 'after': { const W = []; for (let x = n[0] + 1; x < Number(q.ans); x++) { const [, p, r] = H.tree(x)[0]; W.push(['m', x + ' = ' + p + ' × ' + r]); } W.push(['s', t('f_yes', { n: iso(q.ans) })]); return W; }
      case 'term': { const v = n.map(frac), x = n.map(String); v[q.at] = null; x[q.at] = 'x'; return missWork(v, x).W; }
      case 'paint': return [['m', four([n[0], n[1], n[2], 'x'])], ...missWork([frac(n[0]), frac(n[1]), frac(n[2]), null], [String(n[0]), String(n[1]), String(n[2]), 'x']).W];
      default: { const pr = [H.part(String(n[1])), H.part(String(n[2]))]; return shareWork(String(n[0]), H.shareOut(frac(n[0]), 0, pr), n.slice(1).map(String)); }
    }
  }
  const fresh = () => { P.set = H.makeSet(S.topic, S.lv, SET, R).map((q) => ({ kind: q.kind, nums: q.nums, at: q.at, ans: String(q.ans) })); P.at = 0; P.marks = P.set.map(() => 0); keepQ(); };
  function question() {
    const end = P.at >= P.set.length; $('q-run').hidden = end; $('q-end').hidden = !end; const right = P.marks.filter((m) => m === 1).length; if (end) { $('q-score').textContent = t('q_done', { n: iso(right), k: iso(P.set.length) }); return; }
    const q = P.set[P.at], m = P.marks[P.at]; $('q-no').textContent = t('q_n', { n: iso(P.at + 1), k: iso(P.set.length) }); $('q-dots').textContent = P.marks.map((x) => (x === 1 || x === 2 ? '●' : x === 3 ? '◐' : '○')).join(''); $('q-text').textContent = ask(q);
    $('q-in').disabled = $('q-check').disabled = !!m; $('q-show').hidden = !!m; $('q-next').hidden = !m; const ans = t('q_is', { n: iso(grp(q.ans)) }), box = $('q-msg'); box.classList.toggle('success', m === 1 || m === 2);
    say(box, m === 3 ? ans : m ? t('correct') + ' ' + ans : P.tries ? t('wrong') + ' · ' + t('try_again') : ''); if (m) show($('q-work'), solve(q)); else $('q-work').replaceChildren();
  }
  const mark = (m) => { P.marks[P.at] = m; keepQ(); question(); $('q-next').focus({ preventScroll: true }); };
  $('q-form').onsubmit = (e) => { e.preventDefault(); const q = P.set[P.at], r = H.whole(H.plain(H.ungroup($('q-in').value))); if (!q || P.marks[P.at]) return; if (r.bad && r.bad !== 'zero') { say($('q-msg'), t('e_whole')); $('q-in').focus(); return; } if (!r.bad && !r.minus && String(r.n) === q.ans) return mark(P.tries ? 2 : 1); P.tries = 1; keepQ(); question(); $('q-in').focus(); $('q-in').select(); };
  $('q-show').onclick = () => mark(3);
  $('q-next').onclick = () => { P.at++; P.tries = 0; $('q-in').value = ''; keepQ(); question(); if (P.at < P.set.length) $('q-in').focus({ preventScroll: true }); else $('q-score').focus({ preventScroll: true }); };
  const again = () => { P.tries = 0; $('q-in').value = ''; fresh(); question(); };
  $('q-new').onclick = () => { again(); $('q-in').focus({ preventScroll: true }); }; $('q-topic').onchange = () => { S.topic = $('q-topic').value; keep(); again(); }; $('q-level').onchange = () => { S.lv = Number($('q-level').value); keep(); again(); };
  const topicName = (k) => t({ mix: 'mode_mixed', hl: 'v_hl', word: 'grp_word', fac: 'v_fac', ratio: 'col_ratio' }[k]), LEVELS = ['lvl_easy', 'lvl_medium', 'lvl_hard'];
  /* the worksheet: fresh sums each time, the answers on a page of their own; it takes whatever paper the printer has */
  function sheet() {
    const set = H.makeSet(S.topic, S.lv, SHEET, R), head = topicName(S.topic) + ' · ' + t(LEVELS[S.lv]);
    $('sheet').replaceChildren(el('h2', { text: head }), el('div', { class: 'who' }, el('span', { text: t('col_name') + ':' }), el('span', { text: t('c_date') + ':' })), el('ol', { class: 'sums' }, ...set.map((q) => el('li', { text: ask(q) }))), el('p', { class: 'foot', text: t('app_title') + ' · ' + t('brand') }),
      el('div', { class: 'key' }, el('h2', { text: t('ws_answers') + ' · ' + head }), el('ol', {}, ...set.map((q) => el('li', { text: grp(q.ans) })))));
    P.sheet = set.map((q) => ({ kind: q.kind, nums: q.nums, at: q.at, ans: String(q.ans) }));
  }
  $('q-print').onclick = () => { sheet(); document.body.classList.add('hl-paper'); setTimeout(() => window.print(), 60); };
  window.addEventListener('afterprint', () => document.body.classList.remove('hl-paper'));

  /* ---- all words again after a change of language ---- */
  const choice = (id, list, now, go) => $(id).replaceChildren(...list.map(([k, w]) => el('button', { type: 'button', 'data-m': k, 'aria-pressed': String(k === now), text: w, onclick: () => go(k) }))), options = (id, list, v) => { $(id).replaceChildren(...list.map(([k, w]) => el('option', { value: String(k), text: w }))); $(id).value = String(v); };
  function draw() {
    choice('n-pick', METHODS.map((m) => [m, t('m_' + m)]), S.m, (m) => { S.m = m; keep(); work(); }); choice('r-pick', JOBS.map((j) => [j, t('r_' + j)]), S.job, (j) => { S.job = j; keep(); ratioBoxes(); ratio(); });
    options('q-topic', TOPICS.map((k) => [k, topicName(k)]), S.topic); options('q-level', LEVELS.map((k, i) => [i, t(k)]), S.lv); numBoxes(); numbers(); factors(); primes(); ratioBoxes(); ratio(); question();
  }
  $('f-in').value = S.f; $('p-in').value = S.p; $('r-amt-in').value = S.amt; if (!P.set.length) fresh();
  EDU.onLang(draw); draw(); if (S.view !== 'v_hl') EDU.pane.view(S.view);
  const part = EDU.part({ hcf: 'v_hl', gcf: 'v_hl', factors: 'v_fac', ratio: 'col_ratio', practice: 'v_pra' });        /* a part by its address */
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.edu-views [data-view]'); if (b) { S.view = b.getAttribute('data-view'); keep(); part.leave(S.view); } });
  window.__appTest = { S: () => S, P: () => P, working, solve, ask, sheet, tree };
})();
