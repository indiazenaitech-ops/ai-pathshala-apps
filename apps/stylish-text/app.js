/* Stylish Text & Name Maker (apps/stylish-text): type once, see the text in forty styles, tap one to copy it; then frames and signs. The letters are made in engine.js. Kept on this device only. */
(function () {
  'use strict';
  const Z = window.STYLE, store = EDU.store('stylish-text'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), all = (q) => Array.from(document.querySelectorAll(q));
  EDU.init({ slug: 'stylish-text', title: 'app_title', waKey: 'shell_wa_tool' });

  /* ---- what is kept: cleaned when it is read back ---- */
  const LONG = 600, IDS = Z.styles.map((s) => s.id), QUICK = [12, 30, 150, 280];
  const s0 = store.get('s', null), o = s0 && typeof s0 === 'object' && !Array.isArray(s0) ? s0 : {}, list = (v, L) => (Array.isArray(v) ? v.filter((x, i) => L.includes(x) && v.indexOf(x) === i) : []), num = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d);
  const S = { text: typeof o.text === 'string' ? Z.clean(o.text).slice(0, LONG) : '', fav: list(o.fav, IDS), frames: list(o.frames, Z.FRAMES), limit: num(o.limit, 1, 9999, 0), style: IDS.includes(o.style) || o.style === 'normal' ? o.style : IDS[0], power: num(o.power, 1, Z.MAX, 4), mix: num(o.mix, 0, 1e6, 0), add: o.add === true };
  const keep = () => store.set('s', S);

  /* can this device draw a mark on this letter? Boxes, or a mark that stands beside its letter, are wider or narrower than the letter alone */
  const pen = document.createElement('canvas').getContext('2d'), tried = new Map();
  Z.able = (c) => { if (!tried.has(c)) { pen.font = '40px ' + getComputedStyle(document.body).fontFamily; const w = (x) => pen.measureText(x).width, a = w(c); tried.set(c, ['\u0332', '\u0336', '\u0301'].every((m) => Math.abs(w(c + m) - a) < 0.6)); } return tried.get(c); };

  /* ---- the text ---- */
  const typed = () => S.text.trim(), src = () => typed() || t('sample'), opt = () => ({ power: S.power, mix: S.mix });
  const value = (kind, id) => (kind === 'frame' ? Z.frame(id, value('style', S.style)) : id === 'normal' ? Z.plain(Z.clean(src())) : Z.make(id, src(), opt()));
  /* a style that changes nothing in this text (bold in Hindi, handwriting for a number) is not shown */
  const useful = (id, v) => (id === 'normal' ? v !== src() : v !== Z.plain(src()) && (!Z.BY[id].az || Z.hasAz(src())));
  const counts = (v) => { const a = Z.count(v), b = v.length; return a === b ? t('count', { a: EDU.fmt(a) }) : t('count2', { a: EDU.fmt(a), b: EDU.fmt(b) }); };
  const verdict = (v) => (Z.count(v) > S.limit ? 'toolong' : v.length > S.limit ? 'maybe' : 'fits');
  const label = (kind, id) => (kind === 'frame' ? t('frame_n', { n: Z.FRAMES.indexOf(id) + 1 }) : t(id === 'normal' ? 'normal' : 's_' + id));

  /* ---- one row: tap it to copy, the star keeps it at the top ---- */
  const STAR = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3.600l2.600 5.300 5.800.800-4.200 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800-4.200-4.100 5.800-.800z"/></svg>';
  const COPY = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 9h10v11H9zM15 9V4H5v11h4"/></svg>';
  let rows = [], done = null, now = 'styles';
  function row(kind, id, box) {
    const nm = el('span', { class: 'nm' }), tx = el('span', { class: 'tx no-i18n', dir: 'auto', translate: 'no' }), ct = el('span', { class: 'ct' }), r = { kind, id, nm, tx, ct, box };
    r.pick = el('button', { type: 'button', class: 'pick', onclick: () => copy(r) }, el('span', { class: 'in' }, nm, tx, ct), el('span', { class: 'ic', html: COPY }));
    r.li = el('li', { class: 'it' }, r.pick);
    if (id !== 'normal') { r.star = el('button', { type: 'button', class: 'star', html: STAR, onclick: () => star(r) }); r.li.append(r.star); }
    return r;
  }
  const mine = (kind) => (kind === 'frame' ? S.frames : S.fav);
  function favourites(kind) {
    rows = rows.filter((r) => !(r.kind === kind && r.box === 'fav')); const L = mine(kind).map((id) => row(kind, id, 'fav')); rows.push(...L);
    $(kind + '-fav').replaceChildren(...L.map((r) => r.li)); $(kind + '-fav-box').hidden = !L.length; if (kind === 'frame') $('frame-h').hidden = !L.length;
  }
  function star(r) {
    const L = mine(r.kind), i = L.indexOf(r.id), main = rows.find((x) => x.kind === r.kind && x.id === r.id && x.box !== 'fav'), at = r.box === 'fav' ? null : r.li.getBoundingClientRect().top;
    if (i < 0) L.push(r.id); else L.splice(i, 1);
    keep(); favourites(r.kind); draw();
    if (at !== null) window.scrollBy({ top: r.li.getBoundingClientRect().top - at, behavior: 'instant' }); else if (main) main.star.focus({ preventScroll: true });        /* the row under the finger stays where it is */
  }
  function copy(r) {
    if (!typed()) { EDU.toast(t('first')); $('txt').focus(); return; }
    const v = r.tx.textContent; done = { kind: r.kind, id: r.id, v }; if (r.kind === 'style') { S.style = r.id; $('letters').value = r.id; keep(); }
    EDU.copy(v); draw();
  }

  /* ---- everything on the screen for the present text ---- */
  function draw() {
    const empty = !typed(), z = src(), n = Z.count(typed()); box.dir = S.text ? 'auto' : document.documentElement.dir;
    for (const r of rows) {        /* only the part that is open: a cheap phone has enough to do */
      if ((r.kind === 'frame' ? 'frames' : 'styles') !== now) continue;
      const v = value(r.kind, r.id), show = r.kind === 'frame' || useful(r.id, v), on = !!done && done.kind === r.kind && done.id === r.id && done.v === v && !empty; r.li.hidden = !show; if (!show) continue;
      if (r.tx.textContent !== v) r.tx.textContent = v; r.tx.classList.toggle('wild', (r.kind === 'frame' ? S.style : r.id) === 'glitch'); r.tx.style.setProperty('--wild', S.power / Z.MAX);
      const name = label(r.kind, r.id); r.pick.setAttribute('aria-label', t('copy_it', { name })); if (r.star) { r.star.setAttribute('aria-label', t('keep_it', { name })); r.star.setAttribute('aria-pressed', String(mine(r.kind).includes(r.id))); }
      r.li.classList.toggle('on', on); r.nm.textContent = on ? t('copied') + ' ' + counts(v) : r.kind === 'frame' ? '' : name; r.nm.hidden = !r.nm.textContent;
      const k = S.limit && !empty ? verdict(v) : ''; r.ct.className = 'ct ' + k; r.ct.textContent = k ? (on ? '' : counts(v) + ' · ') + t(k) : ''; r.ct.hidden = !k;
    }
    all('.grp').forEach((g) => { g.hidden = !g.querySelector('.it:not([hidden])'); });
    document.body.classList.toggle('st-empty', empty);
    const az = Z.hasAz(z), other = Z.hasOther(z); $('no-az').hidden = az || !other; $('only-az').hidden = !(az && other); $('which').hidden = !az;        /* without A to Z there is no letter style to choose */
    $('tune').hidden = !rows.some((r) => r.id === 'glitch' && !r.li.hidden);
    $('n').textContent = S.limit ? n + '/' + S.limit : n; $('n').hidden = empty; $('n').classList.toggle('over', !!S.limit && n > S.limit);
    all('[data-limit]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.limit) === S.limit)));
  }
  let wait = 0; const soon = () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; draw(); }); };

  /* ---- typing. The cross empties the box and then brings the text back ---- */
  const box = $('txt'); let gone = '', at = null;
  const grow = () => { box.style.height = 'auto'; box.style.height = Math.min(box.scrollHeight + 2, 132) + 'px'; };
  function cross() { const back = !S.text && gone, b = $('btn-clear'); b.hidden = !S.text && !gone; b.textContent = back ? '↶' : '✕'; b.setAttribute('aria-label', t(back ? 'undo' : 'clear')); b.title = t(back ? 'undo' : 'clear'); }
  function put(s) { S.text = Z.clean(s).slice(0, LONG).replace(/[\uD800-\uDBFF]$/, ''); if (box.value !== S.text) box.value = S.text; keep(); grow(); cross(); }
  box.maxLength = LONG;
  box.addEventListener('input', () => { S.text = Z.clean(box.value); gone = ''; keep(); grow(); cross(); soon(); });
  box.addEventListener('blur', () => { at = [box.selectionStart, box.selectionEnd]; });
  $('btn-clear').onclick = () => { const was = S.text, back = gone; if (was) { gone = was; put(''); } else { gone = ''; put(back); } at = null; draw(); box.focus(); };

  /* ---- the limit ---- */
  const digits = (s) => Number(s.replace(/\p{Nd}/gu, (c) => { let d = 0; while (d < 9 && /\p{Nd}/u.test(String.fromCodePoint(c.codePointAt(0) - d - 1))) d++; return d; }).replace(/\D/g, '')) || 0;        /* Hindi, Bengali, Urdu, Thai ... numbers too: how far is it from the zero of its script? */
  all('[data-limit]').forEach((b) => { b.onclick = () => { const n = Number(b.dataset.limit); S.limit = S.limit === n ? 0 : n; $('own').value = ''; keep(); draw(); }; });
  $('own').value = S.limit && !QUICK.includes(S.limit) ? S.limit : '';
  $('own').addEventListener('input', () => { S.limit = Math.min(digits($('own').value), 9999); keep(); draw(); });

  /* ---- three parts ---- */
  function part(k, by) {
    all('[data-part]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.part === k))); all('.part').forEach((p) => { p.hidden = p.id !== k; }); now = k; draw();
    if (by) { const y = $('parts').getBoundingClientRect().top - $('top').getBoundingClientRect().bottom; if (y < 0) window.scrollBy({ top: y, behavior: 'instant' }); }        /* a new part starts at its beginning */
  }
  all('[data-part]').forEach((b) => { b.onclick = () => part(b.dataset.part, true); });
  $('to-frames').onclick = () => part('frames', true);

  /* ---- glitch ---- */
  $('power').oninput = () => { S.power = Number($('power').value); keep(); soon(); };
  $('mix').onclick = () => { S.mix = (S.mix + 1) % 1000; keep(); draw(); };

  /* ---- signs: copy one, or put it where the cursor was ---- */
  function sign(c) {
    if (!S.add) { EDU.copy(c); return; }
    const [a, b] = at || [S.text.length, S.text.length], s = S.text.slice(0, a) + c + S.text.slice(b); if (s.length > LONG) return; gone = ''; put(s); at = [a + c.length, a + c.length]; draw();
  }
  function mode() { all('[data-add]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.add === '1') === S.add))); }
  all('[data-add]').forEach((b) => { b.onclick = () => { S.add = b.dataset.add === '1'; keep(); mode(); }; });

  /* ---- build the lists ---- */
  const group = (key, inner) => el('section', { class: 'grp' }, el('h2', { 'data-i18n': key }), inner);
  function build() {
    const n = row('style', 'normal', 'top'); rows.push(n); $('normal').replaceChildren(n.li);
    const by = new Map(); Z.styles.forEach((s) => { const r = row('style', s.id, 'main'); rows.push(r); if (!by.has(s.group)) by.set(s.group, el('ul', { class: 'list' })); by.get(s.group).append(r.li); });
    const tune = $('tune'); $('style-all').replaceChildren(...Array.from(by, ([k, ul]) => group(k, ul))); rows.find((r) => r.id === 'glitch').li.append(tune);
    $('frame-all').replaceChildren(...Z.FRAMES.map((f) => { const r = row('frame', f, 'main'); rows.push(r); return r.li; }));
    $('sign-all').replaceChildren(...Z.SIGNS.map(([k, L]) => el('section', {}, el('h2', { 'data-i18n': k }), el('div', { class: 'signs ' + k + ' no-i18n', dir: 'ltr' }, L.map((c) => el('button', { type: 'button', class: 'sg', text: c, onclick: () => sign(c) }))))));
    favourites('style'); favourites('frame');
  }
  function names() { $('letters').replaceChildren(el('option', { value: 'normal', text: t('normal') }), ...IDS.map((id) => el('option', { value: id, text: t('s_' + id) }))); $('letters').value = S.style; }
  $('letters').onchange = () => { S.style = $('letters').value; keep(); draw(); };

  build(); $('power').max = Z.MAX; $('power').value = S.power; mode();
  const speak = () => { names(); cross(); draw(); };
  EDU.apply(document.getElementById('app')); put(S.text); speak(); EDU.onLang(speak);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { tried.clear(); grow(); soon(); }); window.addEventListener('resize', grow);

  window.__appTest = { s: () => JSON.parse(JSON.stringify(S)), rows: () => rows.map((r) => ({ kind: r.kind, id: r.id, box: r.box, shown: !r.li.hidden, text: r.tx.textContent })), digits };
})();
