/* Pregnancy Due Date Calculator (apps/due-date-calculator). Nothing is stored unless "Keep on this device" is on: then one entry, EDU.store('due-date-calculator') 's'.
   No congratulations, no reminders, nothing about the sex of the baby, symptoms or risks: see the specification before adding anything. */
(function () {
  'use strict';
  const D = window.DUE, SLUG = 'due-date-calculator', KEY = 's', store = EDU.store(SLUG), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), all = (q) => Array.from(document.querySelectorAll(q));
  EDU.init({ slug: SLUG, title: 'app_title', waKey: 'shell_wa_tool' });

  /* ---------- what the visitor entered ---------- */
  const str = (s, n) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n), uid = () => 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  /* a cycle that is irregular or not known is counted with 28 days, and the page says so */
  const SOFT = ['irr', 'unk'], time = (s) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(s) ? s : '');
  function clean(x) {
    x = x && typeof x === 'object' ? x : {}; const d = x.d && typeof x.d === 'object' ? x.d : {}, one = (v, list, def) => (list.includes(v) ? v : def), cyc = parseInt(x.cyc, 10);
    return { way: one(x.way, D.WAYS, 'lmp'), base: one(x.base, D.WAYS.slice(0, 3), 'lmp'), d: Object.fromEntries(D.WAYS.map((w) => [w, D.num(d[w]) === null ? '' : d[w]])), cyc: SOFT.includes(x.cyc) ? x.cyc : cyc >= D.CYC[0] && cyc <= D.CYC[1] ? cyc : 28, emb: x.emb === 3 ? 3 : 5,
      ap: (Array.isArray(x.ap) ? x.ap : []).filter((a) => a && D.num(a.d) !== null).slice(0, 100).map((a) => ({ id: /^a\w{1,24}$/.test(a.id) ? a.id : uid(), d: a.d, tm: time(a.tm), x: str(a.x, 60) })) };
  }
  /* another language is another page of our site: when it is chosen, the entries go along in the name of this tab, and the next page takes them out at once. Nothing is stored */
  const BAG = SLUG + ':', bag = () => { const n = String(window.name); if (!n.startsWith(BAG)) return null; window.name = ''; try { return JSON.parse(n.slice(BAG.length)); } catch (e) { return null; } };
  const saved = store.get(KEY, null); let keep = !!saved && typeof saved === 'object', refused = false, S = clean(keep ? saved : null), before = null, gone = null, apBad = '', today = D.now();
  const brought = bag(); if (brought && !keep) S = clean(brought); const blank = () => !S.ap.length && !D.WAYS.some((w) => S.d[w]);
  document.addEventListener('change', (e) => { if (e.target.id === 'edu-lang' && window.EDU_LANG_URLS && location.hostname === 'apnipathshala.ai' && !keep && !blank()) { window.name = BAG + JSON.stringify(S); setTimeout(bag, 15000); } }, true); addEventListener('pageshow', bag);
  /* the site lists the tools opened last on its home page: this one is taken off that list again as long as nothing may be kept */
  function traces(on) { const my = EDU.store('my'), a = my.get('recent', []); if (on) return EDU.my.touch(SLUG); if (Array.isArray(a) && a.includes(SLUG)) { const rest = a.filter((s) => s !== SLUG); if (rest.length) my.set('recent', rest); else my.remove('recent'); } }
  const save = () => { if (keep && !store.set(KEY, S)) { keep = false; refused = true; keepers(); } };
  traces(keep);

  /* ---------- words and dates ---------- */
  const show = (n, o) => { try { return new Intl.DateTimeFormat(EDU.langInfo(EDU.lang).tag, Object.assign({ numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC' }, o)).format(new Date(n * 864e5)); } catch (e) { return D.iso(n); } };
  const full = (n) => show(n, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), long = (n) => show(n, { day: 'numeric', month: 'long', year: 'numeric' }), short = (n) => show(n, { day: 'numeric', month: 'short' }), mid = (n) => show(n, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const days = (n) => t(n === 1 ? 'day_1' : 'day_n', { n }), wks = (n) => t(n === 1 ? 'week_1' : 'week_n', { n });
  const span = (w, d) => (w && d ? wks(w) + ' ' + days(d) : w ? wks(w) : days(d));

  /* ---------- the count ---------- */
  function read(way) { const n = D.num(S.d[way]); if (n === null) return null; const x = way === 'lmp' ? (SOFT.includes(S.cyc) ? 28 : S.cyc) : way === 'ivf' ? S.emb : 0; return { way, n, x, bad: D.wrong(way, n, x, today), edd: D.due(way, n, x) }; }
  /* the doctor's date always wins; an impossible one only matters while it is being entered */
  function pick() { const doc = read('doc'), base = read(S.way === 'doc' ? S.base : S.way); if (doc && !doc.bad) return doc; if (doc && S.way === 'doc') return null; return base && !base.bad ? base : null; }

  /* ---------- drawing ---------- */
  const LABEL = { lmp: 'l_lmp', conc: 'w_conc', ivf: 'l_ivf', doc: 'l_doc' }, ERR = { future: 'e_future', old: 'e_old', far: 'e_far' };
  function form() {
    all('#ways button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === S.way))); $('d-l').textContent = t(LABEL[S.way]); $('f-cyc').hidden = S.way !== 'lmp'; $('f-emb').hidden = S.way !== 'ivf';
    $('d').min = D.iso(S.way === 'doc' ? today - 28 : today - 308); $('d').max = D.iso(S.way === 'doc' ? today + D.TERM : today); if ($('d').value !== S.d[S.way]) $('d').value = S.d[S.way];
    if (!$('cyc').options.length) { SOFT.forEach((v) => $('cyc').append(el('option', { value: v }))); for (let n = D.CYC[0]; n <= D.CYC[1]; n++) $('cyc').append(el('option', { value: String(n) })); $('emb').append(el('option', { value: '5' }), el('option', { value: '3' })); }
    all('#cyc option, #emb option').forEach((o) => { o.textContent = SOFT.includes(o.value) ? t(o.value) : days(+o.value); }); $('cyc').value = String(S.cyc); $('emb').value = String(S.emb);
  }
  function draw() {
    const mine = read(S.way), r = pick(), a = r && D.at(r.edd, today), doc = r && r.way === 'doc';
    $('err').hidden = !(mine && mine.bad); $('err').textContent = mine && mine.bad ? t(ERR[mine.bad]) : ''; $('irr').hidden = !(S.way === 'lmp' && SOFT.includes(S.cyc));
    $('res').hidden = $('sum').hidden = !r; $('hint').hidden = !!r; $('ans').hidden = !r && !!(mine && mine.bad); $('edd-l').textContent = t(doc ? 'l_doc' : 'due_h'); $('doc-l').hidden = !!doc; $('doc-c').hidden = !doc || S.way === 'doc'; $('wk-e').hidden = !!r; $('wk-b').hidden = !r;
    if (r) {
      $('edd').textContent = full(a.edd); $('now').textContent = a.age < 0 ? t('start_l') + ': ' + long(a.start) : t('today_p', { x: span(a.week, a.day) });
      $('bar').firstElementChild.style.inlineSize = Math.max(0, Math.min(100, a.age / D.TERM * 100)) + '%';
      $('tri').textContent = (a.age < 0 ? [] : [t('tri_' + a.tri)]).concat(a.left > 0 ? t('left', { d: days(a.left) }) : a.left ? t('past', { d: days(-a.left) }) : t('due_now')).join(' · ');
      $('est').textContent = t('est', { a: long(a.start + 37 * 7), b: long(a.start + 42 * 7) }); $('doc-x').textContent = doc && mine && !mine.bad ? t('doc_x', { date: long(mine.edd) }) : '';
      $('calc').replaceChildren(...working(r, a).map((x) => el('div', {}, el('dt', { text: x[0] }), el('dd', { text: x[1] })))); weeks(a);
    } else { $('list').replaceChildren(); $('calc').replaceChildren(); }
    list(a);
  }
  /* the sum, line by line: a date, what is added or taken away, the result */
  function working(r, a) {
    const sum = (n) => (n < 0 ? '− ' : '+ ') + days(Math.abs(n)), L = [[t(LABEL[r.way]), long(r.n)]];
    if (r.way === 'lmp') { L.push([wks(40), sum(D.TERM)]); if (r.x !== 28) L.push([t('l_cyc') + ': ' + days(r.x), sum(r.x - 28)]); }
    if (r.way === 'conc' || r.way === 'ivf') L.push([wks(38), sum(D.CONC)]); if (r.way === 'ivf') L.push([t('l_emb'), sum(-r.x)]);
    if (r.way !== 'doc') L.push([t('due_h'), long(a.edd)]); else L.push([wks(40), sum(-D.TERM)]);
    if (r.way !== 'lmp' || r.x !== 28) L.push([t('start_l'), long(a.start)]); return L;
  }
  const apText = (x) => x.x || t('ap_1'), sorted = () => S.ap.slice().sort((p, q) => (p.d + p.tm < q.d + q.tm ? -1 : 1)), inWeek = (w) => sorted().filter((x) => { const n = D.num(x.d); return n >= w.a && n < w.a + 7; });
  /* a name in another script stands on its own, so that it cannot turn the line around it (Urdu runs from right to left) */
  const line = (d, x) => [[d].concat(x.tm || [], '').join(' · '), el('bdi', { text: apText(x) })];
  const range = (p, q) => { const o = { day: 'numeric', month: 'short', year: 'numeric', numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC' }; try { return new Intl.DateTimeFormat(EDU.langInfo(EDU.lang).tag, o).formatRange(new Date(p * 864e5), new Date(q * 864e5)); } catch (e) { return show(p, o) + ' · ' + show(q, o); } };
  const thirds = (edd) => [1, 2, 3].map((k) => { const W = D.weeks(edd).filter((w) => w.tri === k); return { k, W, when: range(W[0].a, W[W.length - 1].a + (k === 3 ? 0 : 6)) }; });
  function weeks(a) {
    $('wk-n').textContent = t('wk_n', { day: show(a.start, { weekday: 'long' }) });
    $('list').replaceChildren(...thirds(a.edd).map((p) => el('section', {}, el('h3', {}, t('tri_' + p.k), el('small', { text: p.when })), el('ol', { class: 'dd-wk' }, ...p.W.map((w) => {
      const now = a.age >= 0 && w.w === a.week, li = el('li', { 'data-n': w.w }, el('b', {}, el('span', { 'aria-hidden': 'true', text: String(w.w) }), el('span', { class: 'sr', text: wks(w.w) })), el('span', { text: short(w.a) }));
      if (w.w === 40) { li.classList.add('due'); li.append(el('em', { text: t('due_h') })); } if (now) { li.setAttribute('aria-current', 'date'); li.append(el('em', { text: t('this_w') })); }
      inWeek(w).forEach((x) => li.append(el('em', { class: 'ap' }, ...line(short(D.num(x.d)), x)))); return li;
    })))));
  }
  function list(a) {
    $('ap-err').hidden = !apBad; $('ap-err').textContent = apBad ? t(apBad) : ''; $('ap-0').hidden = !!S.ap.length || !!before; $('undo').hidden = !before; $('undo-t').textContent = before ? t('removed', { name: '\u2068' + apText(gone) + '\u2069' }) : '';
    $('ap-list').replaceChildren(...sorted().map((x) => {
      const n = D.num(x.d), at = a && n >= a.start && n <= a.start + 44 * 7 ? D.at(a.edd, n) : null, b = el('button', { class: 'btn', type: 'button', text: t('delete'), 'aria-label': t('delete') + ': ' + apText(x) });
      b.onclick = () => { before = S.ap.slice(); gone = x; S.ap = S.ap.filter((y) => y.id !== x.id); save(); draw(); $('btn-undo').focus(); };
      return el('li', { 'data-id': x.id }, el('div', {}, el('strong', { class: 'no-i18n' }, el('bdi', { text: apText(x) })), el('span', { class: 'no-i18n', text: [mid(n)].concat(x.tm || [], at ? span(at.week, at.day) : []).join(' · ') })), b);
    }));
  }
  function keepers() { all('.k-box').forEach((c) => { c.checked = keep; }); all('.k-text').forEach((p) => { p.textContent = t(refused ? 'k_no' : keep ? 'k_on' : 'k_off'); }); }

  /* ---------- the date ---------- */
  all('#ways button').forEach((b) => { b.onclick = () => { S.way = b.dataset.w; if (S.way !== 'doc') S.base = S.way; save(); form(); draw(); }; });
  /* while the year is being typed the field already holds dates like the year 0202: wait until it is whole */
  function typed(done) { const v = $('d').value, half = v && +v.slice(0, 4) < 1900; if (half && !done) { if (S.d[S.way]) { S.d[S.way] = ''; save(); } return draw(); } S.d[S.way] = D.num(v) === null ? '' : v; save(); draw(); }
  $('d').oninput = () => typed(false); $('d').onblur = () => { if ($('d').value !== S.d[S.way]) typed(true); };
  $('cyc').onchange = () => { const v = $('cyc').value; S.cyc = SOFT.includes(v) ? v : +v; save(); draw(); }; $('emb').onchange = () => { S.emb = +$('emb').value; save(); draw(); };
  $('doc-rm').onclick = () => { S.d.doc = ''; save(); draw(); const b = document.querySelector('#ways [data-w="' + S.way + '"]'); b.focus({ preventScroll: true }); };

  /* ---------- appointments ---------- */
  $('ap-f').onsubmit = (e) => {
    e.preventDefault(); const n = D.num($('ap-d').value); apBad = n === null ? 'ap_e' : n - today > 500 ? 'e_far' : today - n > 500 ? 'e_old' : ''; if (apBad) { draw(); return $('ap-d').focus(); }
    if (S.ap.length < 100) S.ap.push({ id: uid(), d: $('ap-d').value, tm: time($('ap-t').value), x: str($('ap-x').value, 60) }); before = null; $('ap-f').reset(); save(); draw(); $('ap-d').focus({ preventScroll: true });
  };
  $('btn-undo').onclick = () => { if (!before) return; S.ap = before; before = null; save(); draw(); $('ap-list').querySelector('[data-id="' + gone.id + '"] button').focus(); };

  /* ---------- keep on this device, delete everything ---------- */
  all('.k-box').forEach((c) => { c.onchange = () => { keep = c.checked; refused = false; if (keep) save(); else store.remove(KEY); traces(keep); keepers(); }; });
  function wipe() { store.remove(KEY); keep = refused = false; S = clean(null); before = gone = null; traces(false); $('ap-f').reset(); apBad = ''; $('paper').replaceChildren(); $('work').open = false; form(); $('d').value = ''; draw(); keepers(); EDU.toast(t('done'), 3000); }
  all('.k-wipe').forEach((b) => { b.onclick = () => {
    if (!keep && blank()) return wipe();
    const yes = el('button', { class: 'btn btn-primary', type: 'button', id: 'yes', text: t('wipe') }), no = el('button', { class: 'btn', type: 'button', text: t('cancel') }), close = EDU.modal(el('div', { class: 'stack' }, el('p', { text: t('wipe_q') }), el('div', { class: 'row' }, yes, no)), { title: t('wipe') }); yes.onclick = () => { close(); wipe(); }; no.onclick = () => close();
  }; });
  /* the same page in another window: what is entered there is taken over here, so that an old window never writes over it. Turned off or deleted there: not written again from here */
  addEventListener('storage', (e) => {
    if (e.key !== null && e.key !== 'edu.' + SLUG + '.' + KEY) return; const x = store.get(KEY, null);
    if (x && typeof x === 'object') { if (!keep && !blank()) return; keep = true; refused = false; S = clean(x); before = gone = null; form(); draw(); keepers(); } else if (keep) { keep = false; keepers(); }
  });

  /* ---------- paper and calendar file ---------- */
  function paper() {
    const r = pick(), a = r && D.at(r.edd, today), ap = sorted(), P = []; $('page-size').textContent = '@page { size: ' + ($('p-size').value === 'letter' ? 'letter' : 'A4') + ' portrait; margin: 10mm; }';
    if (r) P.push(el('h1', { text: t('due_h') + ': ' + full(a.edd) }), el('p', { text: t('est', { a: long(a.start + 37 * 7), b: long(a.start + 42 * 7) }) }), el('p', { text: t('wk_n', { day: show(a.start, { weekday: 'long' }) }) }),
      el('div', { class: 'pp-g' }, ...thirds(a.edd).map((p) => el('section', {}, el('h2', {}, t('tri_' + p.k), el('small', { text: p.when })), el('ol', {}, ...p.W.map((w) => el('li', { class: w.w === 40 ? 'due' : null }, el('b', { text: String(w.w) }), el('span', { text: short(w.a) }), ...(w.w === 40 ? [el('em', { text: t('due_h') })] : []))))))));
    if (ap.length) P.push(el('h2', { text: t('ap_h') }), el('ul', {}, ...ap.map((x) => el('li', {}, ...line(mid(D.num(x.d)), x))))); if (P.length) P.push(el('p', { text: t('src') })); $('paper').replaceChildren(...P);
  }
  addEventListener('beforeprint', paper); $('btn-print').onclick = () => { paper(); window.print(); }; $('p-size').value = EDU.region && EDU.region.p ? 'letter' : 'a4';
  /* from this week on, and the appointments still to come. The number of a week keeps its id, so a corrected file replaces the dates in calendars that support it */
  function ics() {
    const r = pick(); if (!r) return ''; const a = D.at(r.edd, today), y = D.iso(a.edd).slice(0, 4);
    return D.calendar(t('wk_h'), D.weeks(a.edd).filter((w) => w.w > 0 && w.a + 7 > today).map((w) => ({ id: 'w' + w.w + '-' + y, day: w.a, title: w.w === 40 ? t('due_h') : wks(w.w) })).concat(sorted().filter((x) => D.num(x.d) >= today).map((x) => ({ id: x.id, day: D.num(x.d), time: x.tm, title: apText(x) }))));
  }
  $('btn-ics').onclick = () => { EDU.download('weeks-calendar.ics', ics(), 'text/calendar'); EDU.toast(t('ics_ok'), 6000); };

  /* ---------- midnight: the page may stay open for days ---------- */
  function tick() { const n = D.now(); if (n !== today) { today = n; form(); draw(); } }
  setInterval(tick, 20000); ['focus', 'pageshow'].forEach((e) => addEventListener(e, tick)); document.addEventListener('visibilitychange', tick);

  function words() { form(); draw(); keepers(); }
  EDU.onLang(words); words(); window.__appTest = { state: () => S, keep: () => keep, ics, pick, today: () => today };
})();
