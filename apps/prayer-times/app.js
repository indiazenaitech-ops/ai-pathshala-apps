/* Prayer Times & Ramadan Calendar (apps/prayer-times). Sums: engine.js, towns: data.js + content.js. Choices stay on this device (EDU.store('prayer-times')). */
(function () {
  'use strict';
  const R = window.PRAY, W = window.PLACES, store = EDU.store('prayer-times'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  EDU.init({ slug: 'prayer-times', title: 'app_title', waKey: 'shell_wa_tool', paper: 'own' });

  /* ---------- places ---------- */
  const TOWNS = W.list.map((x, i) => ({ id: x[0], lat: x[1], lon: x[2], tz: W.zones[x[3]], cc: x[4], i })), BY = Object.create(null); TOWNS.forEach((x) => { BY[x.id] = x; });
  const SOUTH_ASIA = ['IN', 'PK', 'BD', 'NP', 'LK'], KEYS = Object.keys(R.METHODS), EVENTS = [0, 2, 3, 4, 5];
  /* the way of calculating that is usual in a country: a first choice only, the person can change it */
  const WAYS = { karachi: ['IN', 'PK', 'BD', 'NP', 'LK', 'AF', 'MM', 'MV', 'BH', 'OM', 'JO', 'TN', 'MY'], makkah: ['SA', 'QA', 'YE'], egypt: ['EG', 'SD', 'LY', 'SY', 'LB', 'IQ'], isna: ['US', 'CA', 'UZ'], turkey: ['TR'], singapore: ['SG', 'ID', 'BN'], uae: ['AE'], tehran: ['IR'] };
  /* the half hour more before Isha in Ramadan belongs to the Saudi timetable; the timetable of Qatar keeps 90 minutes */
  const NINETY = ['QA', 'YE'];
  /* Hanafi Asr is usual in these countries; not along the coast of Kerala, in Lakshadweep and in Bhatkal */
  const HANAFI = ['IN', 'PK', 'BD', 'NP', 'AF', 'UZ'], COAST = ['thiruvananthapuram', 'kochi', 'kozhikode', 'malappuram', 'kannur', 'kasaragod', 'thrissur', 'kollam', 'palakkad', 'kavaratti', 'bhatkal'];
  const near = (p, cc) => TOWNS.reduce((a, x) => { if (cc && x.cc !== cc) return a; const d = R.km(p, x); return !a || d < a.d ? { x, d } : a; }, null);
  const same = (a, b) => { try { const f = (z) => new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone; return a === b || f(a) === f(b); } catch (e) { return false; } };
  const deviceZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };
  /* the first town: by the country the visitor chose and the device's clock */
  let guessed = null;
  function guess() {
    const z = deviceZone(), cc = EDU.abroad && EDU.region ? EDU.region.c : ''; if (guessed && guessed.k === z + cc) return guessed.id; const here = TOWNS.filter((x) => (!cc || x.cc === cc) && same(x.tz, z)); guessed = { k: z + cc, id: (here[0] || TOWNS.find((x) => cc && x.cc === cc) || TOWNS.find((x) => same(x.tz, z)) || TOWNS[0]).id }; return guessed.id;
  }

  /* ---------- what is kept ---------- */
  const str = (s, n) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n), num = (v, a, b, d) => { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };
  const okPlace = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 && R.zoneOK(p.tz);
  function clean(s) {
    s = s && typeof s === 'object' ? s : {}; const o = { town: '', here: null, m: {}, own: { f: num(s.own && s.own.f, 5, 25, 18), i: num(s.own && s.own.i, 5, 25, 18) }, asr: [1, 2].includes(s.asr) ? s.asr : 0, high: ['angle', 'seventh', 'middle'].includes(s.high) ? s.high : 'angle', hs: {}, add: {}, h: ['12', '24'].includes(s.h) ? s.h : '', head: str(s.head, 60), sub: str(s.sub, 90), paper: ['a4', 'letter'].includes(s.paper) ? s.paper : '' };
    if (okPlace(s.here)) o.here = { lat: s.here.lat, lon: s.here.lon, tz: s.here.tz, name: str(s.here.name, 40) }; o.town = BY[s.town] || (s.town === 'here' && o.here) ? s.town : '';
    Object.keys(s.m || {}).slice(0, 60).forEach((c) => { if (KEYS.includes(s.m[c])) o.m[c] = s.m[c]; }); Object.keys(s.hs || {}).slice(0, 60).forEach((c) => { const n = Math.round(num(s.hs[c], -2, 2, 0)); if (n) o.hs[c] = n; });
    Object.keys(s.add || {}).slice(0, 60).forEach((c) => { const a = s.add[c]; if (Array.isArray(a)) { const l = EVENTS.map((_, k) => Math.round(num(a[k], -60, 60, 0))); if (l.some((x) => x)) o.add[c] = l; } }); return o;
  }
  let S = clean(store.get('s', null)), undo = null, off = 0, per = '', P, now = Date.now(), n0, next = null, comp = null;
  const save = () => { if (undo) { undo = null; $('btn-undo').hidden = true; } store.set('s', S); };

  /* ---------- words ---------- */
  const list = (k) => t(k).split('|'), C = () => window.APP_CONTENT[EDU.lang] || window.APP_CONTENT.en, townName = (x) => C().towns[x.i], ENG = window.APP_CONTENT.en;
  const land = (x) => (!x.cc || (x.cc === 'IN' && !EDU.abroad) ? '' : x.cc === 'IN' ? (Intl.DisplayNames ? new Intl.DisplayNames([EDU.lang], { type: 'region' }).of('IN') : 'India') : C().countries[x.cc] || '');
  function place() {
    const id = S.town || guess(); if (id !== 'here') { const x = BY[id]; return { id, key: id, name: townName(x), cc: x.cc, lat: x.lat, lon: x.lon, tz: x.tz }; }
    const h = S.here, a = near(h); return { id, key: 'here', name: h.name || (a.d < 30 ? townName(a.x) : t('my_place')), cc: a.d < 600 ? a.x.cc : '', lat: h.lat, lon: h.lon, tz: h.tz, own: true };
  }
  const tag = () => (EDU.abroad ? EDU.tag : EDU.lang + '-IN'), F = {};
  function day(n, o) { const k = tag() + JSON.stringify(o); if (!F[k]) { try { F[k] = new Intl.DateTimeFormat(tag(), Object.assign({ numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC' }, o)); } catch (e) { F[k] = new Intl.DateTimeFormat('en-IN', Object.assign({ timeZone: 'UTC' }, o)); } } return F[k].format(new Date(n * R.DAY)); }
  const LONG = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, SHORT = { day: 'numeric', month: 'short' }, WEEK = { weekday: 'short', day: 'numeric', month: 'short' }, INMONTH = { weekday: 'short', day: 'numeric' }, MONTH = { month: 'long', year: 'numeric' };
  const half = () => (S.h ? S.h === '12' : !!new Intl.DateTimeFormat(EDU.tag || 'en-IN', { hour: 'numeric' }).resolvedOptions().hour12);
  const two = (x) => String(x).padStart(2, '0');
  const left = (s) => Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60);        /* always with the hours: 7:00 alone reads like a clock time */
  function clock(ms, bare) { const w = R.wall(P.tz, ms); return half() ? (w.h % 12 || 12) + ':' + two(w.i) + (bare ? '' : w.h < 12 ? ' am' : ' pm') : two(w.h) + ':' + two(w.i); }

  const ltr = (x) => (EDU.lang === 'ur' ? '\u2066' + x + '\u2069' : x), inText = (ms) => ltr(clock(ms));      /* a time inside a right-to-left sentence keeps its order */

  /* ---------- the sums for the chosen place ---------- */
  const way = () => S.m[P.cc] || KEYS.find((k) => WAYS[k] && WAYS[k].includes(P.cc)) || 'mwl', school = () => S.asr || (HANAFI.includes(P.cc) && !COAST.includes(P.id === 'here' ? near(P).x.id : P.id) ? 2 : 1);
  const usual = () => (SOUTH_ASIA.includes(P.cc) ? -1 : 0), shift = () => usual() + (S.hs[P.cc] || 0), hijri = (n) => R.hijri(n, shift()), hText = (n) => { const h = hijri(n); return h.d + ' ' + list('hm')[h.m - 1] + ' ' + h.y; };
  function at(n, fast) {
    const k = way(), M = R.METHODS[k], mine = S.add[P.key] || [0, 0, 0, 0, 0], add = (M.add || [0, 0, 0, 0, 0, 0]).slice(); EVENTS.forEach((e, i) => { add[e] += mine[i]; });
    return R.day(n, P, { f: k === 'own' ? S.own.f : M.f, i: k === 'own' ? S.own.i : M.i, m: M.m && !NINETY.includes(P.cc) && (fast || hijri(n).m === 9) ? M.r : M.m, g: M.g, asr: school(), high: S.high, add });
  }
  const label = () => { const m = way(), a = list('asr_opt')[school() - 1].split(' (')[0]; return list('methods')[KEYS.indexOf(m)] + (m === 'own' ? ' (' + S.own.f + '° · ' + S.own.i + '°)' : '') + ' · ' + list('names')[3] + ': ' + a; };
  /* what must be said about some days, and in a month about which of them: [days] -> [texts] */
  function remarks(days) {
    const o = [], pol = days.filter((x) => x.polar), rule = days.filter((x) => x.rule), turn = days.filter((x) => turns(x.n)), when = (l) => (l.length === days.length ? '' : day(l[0].n, SHORT) + (l.length > 1 ? ' – ' + day(l[l.length - 1].n, SHORT) : '') + ': ');
    if (pol.length) { const a = pol.map((x) => Math.round(Math.abs(x.lat) * 10) / 10), lo = Math.min(...a), hi = Math.max(...a); o.push(when(pol) + t(pol[0].polar === 'up' ? 'n_up' : 'n_down', { n: lo === hi ? lo : lo + '–' + hi })); }
    if (rule.length) o.push(when(rule) + t('n_rule', { r: list('highs')[['angle', 'seventh', 'middle'].indexOf(S.high)] })); if (turn.length) o.push(when(turn) + t('n_clock')); return o;
  }
  /* London's mosques: Fajr up to 44 minutes later and Isha up to 69 minutes earlier than the angles give (their table of 2026) */
  const differ = () => (Math.abs(P.lat) >= 48 ? [t('n_far')] : []);
  const turns = (n) => R.offset(P.tz, (n - .5) * R.DAY - P.lon / 15 * 36e5) !== R.offset(P.tz, (n + .5) * R.DAY - P.lon / 15 * 36e5);

  /* ---------- today ---------- */
  function upcoming() { let last = null, first = null; [n0 - 1, n0, n0 + 1, n0 + 2].forEach((n) => { const d = at(n); EVENTS.forEach((e) => { const x = { n, e, at: d.t[e], end: e ? 0 : d.t[1] }; if (x.at <= now) { if (!last || x.at > last.at) last = x; } else if (!first || x.at < first.at) first = x; }); }); return { last: last && last.end && last.end <= now ? null : last, first }; }
  function tick() {
    now = Date.now(); if (!next || now >= next.first.at || R.today(P.tz, now) !== n0 || (next.last && next.last.end && now >= next.last.end)) { draw(); return; }
    const s = Math.max(0, Math.ceil((next.first.at - now) / 1000)); $('count').textContent = left(s);
    const say = t('left_sr', { h: Math.floor(Math.ceil(s / 60) / 60), m: Math.ceil(s / 60) % 60 }); if ($('count-sr').textContent !== say) { $('count-sr').textContent = say; there(); }
  }
  function there() { const far = R.offset(P.tz, now) !== -new Date(now).getTimezoneOffset(); $('there').hidden = !far; if (far) $('there').textContent = t('there', { p: P.name, t: inText(now) }); }
  function today() {
    const n = n0 + off, d = at(n), names = list('names'), ram = hijri(n).m === 9; next = upcoming();
    $('d-date').textContent = day(n, LONG); $('d-hijri').textContent = hText(n); $('nextup').hidden = !!off; $('back-box').hidden = !off;
    $('next').textContent = t('next_p', { p: names[next.first.e] }); $('next-at').textContent = t('at_t', { t: inText(next.first.at) });
    $('times').replaceChildren(...d.t.map((x, e) => el('li', { class: (e === 1 ? 'sub' : '') + (next.last && next.last.n === n && next.last.e === e ? ' on' : ''), 'data-e': e }, el('span', { class: 'nm', text: names[e] }), ram && (e === 0 || e === 4) ? el('span', { class: 'tag', text: t(e ? 'iftar' : 'sehri') }) : '', el('span', { class: 'tm no-i18n', dir: 'ltr', text: clock(x) }))));
    $('notes').replaceChildren(...remarks([Object.assign({ n }, d)]).concat(differ()).map((x) => el('li', { class: 'callout', text: x }))); $('how-line').textContent = label(); $('btn-wa').href = EDU.waLink(message());
    const r = R.ramadan(n0, shift()), wait = r.from - n0; $('soon').hidden = !(wait > 0 && wait <= 75) || !!off; $('soon-say').textContent = t('ram_soon', { y: r.y, d: day(r.from, LONG) });
  }
  function message() { const n = n0 + off, d = at(n), names = list('names'), ram = hijri(n).m === 9; return ['*' + P.name + '*', day(n, LONG) + ' · ' + hText(n), ''].concat(d.t.map((x, e) => names[e] + (ram && e === 0 ? ' (' + t('sehri') + ')' : ram && e === 4 ? ' (' + t('iftar') + ')' : '') + ': ' + inText(x)), remarks([Object.assign({ n }, d)]), ['', label(), t('calc')]).join('\n'); }

  /* ---------- the table of a month ---------- */
  function period() {
    const r = R.ramadan(n0, shift()), a = R.parts(n0); if (!per) per = r.from - n0 <= 75 ? 'r' : a.y + '-' + a.m; const isR = per === 'r'; let from, len;
    if (isR) { from = r.from; len = 30; } else { const [y, m] = per.split('-').map(Number); from = R.num(y, m, 1); len = R.num(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1) - from; }
    const days = Array.from({ length: len }, (_, i) => Object.assign({ n: from + i, i: i + 1 }, at(from + i, isR))); return { r, isR, from, len, days, title: isR ? t('ram_opt', { y: r.y }) : day(from, MONTH) };
  }
  const HEAD = (q) => { const n = list('names'); return [q.isR ? '' : t('col_date'), q.isR ? t('col_date') : '☾', q.isR ? n[0] + ' · ' + t('sehri') : n[0], n[1], n[2], n[3], q.isR ? n[4] + ' · ' + t('iftar') : n[4], n[5]]; };
  function month() {
    const q = period(), sel = $('per'), a = R.parts(n0), key = q.isR ? [2, 6] : [], head = HEAD(q), names = list('names');
    sel.replaceChildren(el('option', { value: 'r', text: t('ram_opt', { y: q.r.y }) + ' (' + R.parts(q.r.from).y + ')' }), ...Array.from({ length: 12 }, (_, i) => { const m = (a.m - 1 + i) % 12 + 1, y = a.y + Math.floor((a.m - 1 + i) / 12); return el('option', { value: y + '-' + m, text: day(R.num(y, m, 1), MONTH) }); })); sel.value = per; if (!sel.value) { per = ''; return month(); }
    $('ram-first').hidden = !q.isR; $('first-n').hidden = !q.isR || n0 > q.from + 1; $('f-date').textContent = day(q.from, { weekday: 'long', day: 'numeric', month: 'long' }); const c = S.hs[P.cc] || 0; $('f-prev').disabled = c >= 2; $('f-next').disabled = c <= -2;
    /* on a phone: Ramadan = day, date, sehri, iftar; another month = date and the five prayers */
    const hide = q.isR ? [3, 4, 5, 7] : [1, 3], cls = (k) => (hide.includes(k) ? 'x' : '') + (key.includes(k) ? ' key' : ''), show = q.isR ? head.map((h, k) => (k === 2 ? t('sehri') : k === 6 ? t('iftar') : h)) : head;
    $('tab').className = q.isR ? 'ram' : 'mon'; $('tab').tHead.replaceChildren(el('tr', {}, ...show.map((h, k) => { const e = el('th', { scope: 'col', class: cls(k).replace(' key', ''), text: h }); if (q.isR && k === 0) e.append(el('span', { class: 'sr', text: list('hm')[8] })); if (!q.isR && k === 1) e.setAttribute('aria-label', list('hm')[hijri(q.from).m - 1]); return e; })));
    $('tab').tBodies[0].replaceChildren(...q.days.map((d) => el('tr', { class: d.n === n0 ? 'now' : '' }, ...[q.isR ? d.i + (d.i === 30 ? '*' : '') : day(d.n, INMONTH), q.isR ? day(d.n, WEEK) : hijri(d.n).d].concat(d.t.map((x) => clock(x, true))).map((x, k) => el('td', { class: cls(k) + (k > 1 ? ' n' : ''), text: x })))));
    $('notes2').replaceChildren(...(q.isR ? [el('li', { class: 'muted', text: '* ' + t('row30') })] : []), ...remarks(q.days).concat(differ()).map((x) => el('li', { class: 'callout', text: x })));
    $('btn-wa2').hidden = !q.isR; if (q.isR) $('btn-wa2').href = EDU.waLink(['*' + (S.head || q.title + ' · ' + P.name) + '*'].concat(S.head ? [q.title + ' · ' + P.name] : [], S.sub || [], ['', t('col_date') + ' · ' + names[0] + ' (' + t('sehri') + ') · ' + t('iftar')], q.days.map((d) => d.i + (d.i === 30 ? '*' : '') + ') ' + day(d.n, SHORT) + ' · ' + clock(d.t[0]) + ' · ' + clock(d.t[4])), ['', '* ' + t('row30'), t('calc')]).join('\n'));
  }
  const size = () => EDU.paper.pick(S.paper);
  function paper() {
    const q = period(), head = HEAD(q), key = q.isR ? [2, 6] : [], end = q.from + q.len - 1, span = q.isR ? day(q.from, { day: 'numeric', month: 'long', year: 'numeric' }) + ' – ' + day(end, { day: 'numeric', month: 'long', year: 'numeric' }) : hText(q.from) + ' – ' + hText(end);
    $('page-size').textContent = '@page { size: ' + (size() === 'letter' ? 'letter' : 'A4') + ' portrait; margin: 10mm; }';
    const notes = remarks(q.days);
    $('paper').replaceChildren(el('div', { class: size() + (notes.length > 1 ? ' more' : '') }, el('h1', { dir: 'auto', text: S.head || q.title + ' · ' + P.name }), S.sub ? el('p', { dir: 'auto', style: { fontSize: '11pt' }, text: S.sub }) : '', S.head ? el('h2', { text: q.title + ' · ' + P.name }) : '', el('p', { text: span }),
      el('table', {}, el('thead', {}, el('tr', {}, ...head.map((h, k) => el('th', { class: k === (q.isR ? 0 : 1) ? 'c1' : k === (q.isR ? 1 : 0) ? 'c2' : '', text: h })))), el('tbody', {}, ...q.days.map((d) => el('tr', { class: R.parts(d.n).w === 5 ? 'fri' : '' }, ...[q.isR ? d.i + (d.i === 30 ? '*' : '') : day(d.n, WEEK), q.isR ? day(d.n, WEEK) : hijri(d.n).d].concat(d.t.map((x) => clock(x, true))).map((x, k) => el('td', { class: (key.includes(k) ? 'key' : '') + (k > 1 ? ' n' : ''), text: x })))))),
      el('p', { text: [q.isR ? '* ' + t('row30') : '', t('calc')].concat(notes).filter(Boolean).join(' ') }), el('p', { text: label() })));
  }
  const file = () => ('prayer-times-' + (per === 'r' ? 'ramadan-' + R.parts(R.ramadan(n0, shift()).from).y : per) + '-' + P.key).replace(/[^a-z0-9-]/gi, '') + '.ics';
  function ics() {
    const q = period(), names = list('names'), all = q.days.flatMap((d) => (q.isR ? [0, 4] : EVENTS).map((e) => ({ at: d.t[e], k: e, title: q.isR ? t(e ? 'iftar' : 'sehri') : names[e], place: P.name, note: (q.isR ? q.title + ' · ' + d.i + (d.i === 30 ? '. ' + t('row30') : '') + '\n' : '') + t('calc') + '\n' + label() })));
    return R.calendar(all, q.title + ' · ' + P.name);
  }

  /* ---------- Qibla ---------- */
  const SVG = (n, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); Object.keys(a).forEach((k) => e.setAttribute(k, a[k])); return e; };
  let Q = 0; $('ticks').append(...Array.from({ length: 72 }, (_, i) => SVG('line', { x1: 0, x2: 0, y1: -75, y2: i % 18 ? (i % 6 ? -72 : -69) : -65, 'stroke-width': i % 6 ? 1 : 2.2, transform: 'rotate(' + i * 5 + ')' })));
  function qibla() {
    const close = R.km(P, { lat: 21.4225, lon: 39.8262 }) < 30, dirs = list('dirs'); $('q-near').hidden = !close; $('q-main').hidden = close; Q = R.qibla(P.lat, P.lon); const show = Q.toFixed(1).replace(/^360\.0$/, '0.0');
    $('deg').textContent = show + '°'; $('q-dir').textContent = dirs[Math.round(Q / 45) % 8]; $('q-km').textContent = t('q_km', { n: EDU.fmt(Math.round(R.km(P, { lat: 21.4225, lon: 39.8262 }) / 10) * 10) }); $('needle').setAttribute('transform', 'rotate(' + show + ')'); $('dial').setAttribute('aria-label', t('v_qibla') + ': ' + show + '° ' + t('q_true'));
    $('north').replaceChildren(...[0, 2, 4, 6].map((k) => { const e = SVG('text', k ? { 'data-a': k * 45, 'font-size': 11, 'font-weight': 500, fill: 'var(--muted)' } : { 'data-a': 0 }); e.textContent = dirs[k]; return e; })); upright(0);
    const s = R.sunAt(n0, P); $('q-sun').hidden = !s; if (s) $('q-sun').textContent = t('q_sun', { t: inText(s) }); if (comp) turn(comp.a); else $('q-say').textContent = '';
  }
  /* the words of the four sides stay upright and outside the ring, however the dial is turned */
  function upright(h) { $('north').querySelectorAll('text').forEach((e) => { const a = +e.getAttribute('data-a'), half = (e.getComputedTextLength() || e.textContent.length * 6) / 2, r = 88 + Math.abs(Math.sin((a - h) * Math.PI / 180)) * (half - 6); e.setAttribute('transform', 'rotate(' + a + ') translate(0 ' + (-r).toFixed(1) + ') rotate(' + (h - a).toFixed(1) + ') translate(0 4)'); }); }
  const gap = (a, b) => ((a - b + 540) % 360) - 180;
  function turn(a) { if (!comp || a === null) return; const hit = Math.abs(gap(Q, a)) <= 5; $('rose').setAttribute('transform', 'rotate(' + (-a).toFixed(1) + ')'); upright(a); $('qib').classList.toggle('hit', hit); const s = t(hit ? 'q_ok' : 'q_turn'); if ($('q-say').textContent !== s) $('q-say').textContent = s; }
  function onTurn(e) {
    let a = typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0 ? e.webkitCompassHeading : (e.absolute || e.type === 'deviceorientationabsolute') && typeof e.alpha === 'number' ? 360 - e.alpha : null; if (a === null || !comp) return;
    a = (a + ((window.screen.orientation && window.screen.orientation.angle) || 0) + 360) % 360; comp.a = comp.a === null ? a : (comp.a + gap(a, comp.a) * .3 + 360) % 360; $('top-mark').setAttribute('visibility', 'visible'); turn(comp.a);
  }
  function compassOff(say) { if (comp) { clearTimeout(comp.wait); comp = null; } removeEventListener('deviceorientationabsolute', onTurn); removeEventListener('deviceorientation', onTurn); $('rose').removeAttribute('transform'); upright(0); $('top-mark').setAttribute('visibility', 'hidden'); $('qib').classList.remove('hit'); $('btn-comp').setAttribute('aria-pressed', 'false'); $('q-say').textContent = say || ''; }
  async function compassOn() {
    const D = window.DeviceOrientationEvent; if (!D) return compassOff(t('q_none')); $('btn-comp').disabled = true; let ok = true; try { ok = !D.requestPermission || await D.requestPermission() === 'granted'; } catch (e) { ok = false; } $('btn-comp').disabled = false; if (!ok) return compassOff(t('q_none'));
    comp = { a: null, wait: setTimeout(() => { if (comp && comp.a === null) compassOff(t('q_none')); }, 3000) }; $('btn-comp').setAttribute('aria-pressed', 'true'); $('q-say').textContent = t('q_turn'); addEventListener('deviceorientationabsolute', onTurn); addEventListener('deviceorientation', onTurn);
  }

  /* ---------- choosing a town ---------- */
  const plain = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u093c\u09bc\u0a3c\u0abc\u0b3c\u200c\u200d\u064b-\u0652]/g, '').replace(/ø/g, 'o').replace(/ı/g, 'i').replace(/[-,()'’.]/g, ' ').replace(/\s+/g, ' ').trim();
  /* a town is found by its name in any of the languages, whatever the page speaks: people type in more than one script */
  let idx = null, idxLang = '';
  function search(q) {
    if (idxLang !== EDU.lang) { idxLang = EDU.lang; idx = TOWNS.map((x) => ({ x, w: [...new Set([townName(x), ENG.towns[x.i], W.alias[x.id] || ''].concat(Object.keys(window.APP_CONTENT).map((l) => window.APP_CONTENT[l].towns[x.i])).map(plain).filter(Boolean))], c: plain([land(x), x.cc === 'IN' ? 'India' : ''].concat(Object.keys(window.APP_CONTENT).map((l) => window.APP_CONTENT[l].countries[x.cc] || '')).join(' ')) })); }
    q = plain(q); if (!q) { const cc = P.cc, l = TOWNS.filter((x) => x.cc === cc).concat(TOWNS.filter((x) => x.cc !== cc)); return { l: l.slice(0, 12), more: l.length - 12 }; }
    const l = idx.map((o) => ({ x: o.x, s: o.w.some((w) => w.startsWith(q)) ? 0 : o.w.some((w) => (' ' + w).includes(' ' + q)) ? 1 : o.w.some((w) => w.includes(q)) ? 2 : (' ' + o.c).includes(' ' + q) ? 3 : 9 })).filter((o) => o.s < 9).sort((a, b) => a.s - b.s || a.x.i - b.x.i).map((o) => o.x); return { l: l.slice(0, 24), more: Math.max(0, l.length - 24) };
  }
  function hits() {
    const r = search($('find').value); $('hits').replaceChildren(...r.l.map((x) => { const b = el('button', { type: 'button', 'data-town': x.id }, el('b', { text: townName(x) }), land(x) ? el('small', { text: land(x) }) : ''); if (P.id === x.id) b.setAttribute('aria-current', 'true'); b.onclick = () => choose(x.id); return el('li', {}, b); }));
    $('hits-say').textContent = !r.l.length ? t('none_town') : r.more ? t('more_towns', { n: r.more }) : ''; if (!r.l.length) $('own-place').open = true;
  }
  function picker(open) { $('pick').hidden = !open; $('btn-town').setAttribute('aria-expanded', String(open)); if (open) { $('find').value = ''; $('own-place').open = S.town === 'here'; if (S.town === 'here') ownForm(); hits(); $('find').focus({ preventScroll: true }); } }
  function choose(id) { S.town = id; off = 0; save(); picker(false); all(); $('btn-town').focus({ preventScroll: true }); }
  function zones() { const s = $('o-tz'); if (s.options.length) return; let l; try { l = Intl.supportedValuesOf('timeZone'); } catch (e) { l = []; } l = [...new Set(l.concat(W.zones, P.tz))].filter((z, _, a) => W.zones.includes(z) || !a.some((y) => y !== z && W.zones.includes(y) && y === ({ 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Rangoon': 'Asia/Yangon' })[z])).sort(); s.replaceChildren(...l.map((z) => el('option', { value: z, text: z.replace(/_/g, ' ') }))); }
  function ownForm() { zones(); const h = S.here; $('o-name').value = h ? h.name : ''; $('o-lat').value = h ? h.lat : ''; $('o-lon').value = h ? h.lon : ''; $('o-tz').value = h ? h.tz : P.tz; $('own-err').hidden = true; }
  const deg = (s, max) => { s = String(s).trim().replace(',', '.').replace('−', '-'); const m = s.match(/^([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([nsew])?$/i); if (!m) return null; const v = parseFloat(m[1]) * (/[sw]/i.test(m[2] || '') ? -1 : 1); return Math.abs(v) <= max ? v : null; };
  /* the clock of the nearest town; close to a border the device's own clock decides, when a town with that clock is about as near */
  function zoneAt(p) { const a = near(p), z = deviceZone(), b = TOWNS.reduce((m, x) => { if (!same(x.tz, z)) return m; const d = R.km(p, x); return !m || d < m.d ? { x, d } : m; }, null); return (b && b.d < 2 * a.d + 20 ? b : a).x.tz; }
  const zoneFor = () => { const a = deg($('o-lat').value, 90), b = deg($('o-lon').value, 180); if (a !== null && b !== null) $('o-tz').value = zoneAt({ lat: a, lon: b }); };
  const bad = (k) => { $('own-err').textContent = t(k); $('own-err').hidden = false; };
  function here() {
    const b = $('btn-here'); if (!navigator.geolocation) return bad('here_err'); b.disabled = true; $('own-err').hidden = true;
    navigator.geolocation.getCurrentPosition((g) => { b.disabled = false; const r = (x) => Math.round(x * 100) / 100, lat = r(g.coords.latitude), lon = r(g.coords.longitude), z = deviceZone(); S.here = { lat, lon, tz: R.zoneOK(z) ? z : zoneAt({ lat, lon }), name: '' }; choose('here'); }, () => { b.disabled = false; bad('here_err'); }, { timeout: 20000, maximumAge: 6e5 });
  }

  /* ---------- settings ---------- */
  const fill = (s, l, v) => { s.replaceChildren(...l.map((x) => el('option', { value: x[0], text: x[1] }))); s.value = v; };
  function settings() {
    const c = S.hs[P.cc] || 0, mine = S.add[P.key] || [0, 0, 0, 0, 0], names = list('names');
    fill($('s-m'), KEYS.map((k, i) => { const M = R.METHODS[k]; return [k, list('methods')[i] + (M.f ? ' · ' + ltr(M.f + '°' + (M.i ? ' / ' + M.i + '°' : '')) : '')]; }), way()); fill($('s-asr'), list('asr_opt').map((x, i) => [i + 1, x]), school()); fill($('s-high'), list('highs').map((x, i) => [['angle', 'seventh', 'middle'][i], x]), S.high); $('s-h').value = half() ? '12' : '24'; angles();
    fill($('s-hs'), [-2, -1, 0, 1, 2].map((k) => { const h = R.hijri(n0, usual() + k); return [k, h.d + ' ' + list('hm')[h.m - 1] + (k ? ' ' + ltr((k > 0 ? '(+' : '(−') + Math.abs(k) + ')') : '')]; }), c); $('high-box').hidden = Math.abs(P.lat) < 44;
    $('mins').replaceChildren(...EVENTS.map((e, i) => { const b = el('input', { type: 'number', inputmode: 'text', min: -60, max: 60, step: 1, 'data-add': i, value: mine[i] }); b.oninput = () => { const l = (S.add[P.key] || [0, 0, 0, 0, 0]).slice(); l[i] = Math.round(num(b.value, -60, 60, 0)); if (l.some((x) => x)) S.add[P.key] = l; else delete S.add[P.key]; save(); draw(); }; b.onchange = () => { b.value = (S.add[P.key] || [0, 0, 0, 0, 0])[i]; }; return el('label', {}, el('span', { text: names[e] }), b); }));
  }
  function angles() { document.querySelectorAll('.ang').forEach((e) => { e.hidden = way() !== 'own'; }); $('s-f').value = S.own.f; $('s-i').value = S.own.i; }

  /* ---------- everything together ---------- */
  function draw() {
    P = place(); now = Date.now(); n0 = R.today(P.tz, now); $('town').textContent = P.name + (P.own ? '' : land(BY[P.id]) ? ', ' + land(BY[P.id]) : ''); $('first').hidden = !!S.town; $('first').textContent = t('pick_first', { p: P.name });
    today(); there(); tickOnly(); month(); qibla();
  }
  function tickOnly() { const s = Math.max(0, Math.ceil((next.first.at - now) / 1000)); $('count').textContent = left(s); $('count-sr').textContent = t('left_sr', { h: Math.floor(Math.ceil(s / 60) / 60), m: Math.ceil(s / 60) % 60 }); }
  function all() { draw(); settings(); if (!$('pick').hidden) hits(); }
  function moon(d) { const c = Math.max(-2, Math.min(2, (S.hs[P.cc] || 0) + d)); if (c) S.hs[P.cc] = c; else delete S.hs[P.cc]; save(); draw(); $('s-hs').value = c; }

  $('btn-town').onclick = () => picker($('pick').hidden); $('find').oninput = hits; $('find').onkeydown = (e) => { if (e.key === 'Escape') { picker(false); $('btn-town').focus(); } else if (e.key === 'Enter') { e.preventDefault();        /* else the same key press opens the list again: the button has the focus by then */
    const b = $('hits').querySelector('button'); if (b && $('find').value.trim()) b.click(); } };
  $('own-place').ontoggle = () => { if ($('own-place').open) ownForm(); }; $('btn-here').onclick = here; $('o-lat').onchange = $('o-lon').onchange = zoneFor;
  $('own-form').onsubmit = (e) => { e.preventDefault(); const lat = deg($('o-lat').value, 90), lon = deg($('o-lon').value, 180); if (lat === null || lon === null) { bad('err_ll'); return $(lat === null ? 'o-lat' : 'o-lon').focus(); } S.here = { lat, lon, tz: $('o-tz').value || P.tz, name: str($('o-name').value, 40) }; choose('here'); };
  $('d-prev').onclick = () => { off = Math.max(-400, off - 1); today(); }; $('d-next').onclick = () => { off = Math.min(400, off + 1); today(); }; $('btn-today').onclick = () => { off = 0; draw(); $('d-next').focus({ preventScroll: true }); };
  $('how-line').onclick = () => { EDU.pane.reveal('#s-m'); $('s-m').focus(); }; $('btn-copy').onclick = () => EDU.copy(message()); $('btn-soon').onclick = () => { per = 'r'; month(); EDU.pane.view('v_month'); };
  $('s-m').onchange = () => { S.m[P.cc] = $('s-m').value; save(); draw(); angles(); }; $('s-asr').onchange = () => { S.asr = +$('s-asr').value; save(); draw(); }; $('s-high').onchange = () => { S.high = $('s-high').value; save(); draw(); }; $('s-h').onchange = () => { S.h = $('s-h').value; save(); draw(); }; $('s-hs').onchange = () => moon(+$('s-hs').value - (S.hs[P.cc] || 0));
  [['s-f', 'f'], ['s-i', 'i']].forEach((x) => { $(x[0]).oninput = () => { S.own[x[1]] = num($(x[0]).value, 5, 25, 18); save(); draw(); }; $(x[0]).onchange = () => { $(x[0]).value = S.own[x[1]]; }; });
  $('btn-reset').onclick = () => { const was = S; S = clean({ town: was.town, here: was.here, head: was.head, sub: was.sub, paper: was.paper }); store.set('s', S); undo = was; all(); $('btn-undo').hidden = false; }; $('btn-undo').onclick = () => { if (undo) { S = undo; undo = null; store.set('s', S); $('btn-undo').hidden = true; all(); $('btn-reset').focus({ preventScroll: true }); } };
  $('per').onchange = () => { per = $('per').value; month(); $('per').focus({ preventScroll: true }); }; $('f-prev').onclick = () => moon(1); $('f-next').onclick = () => moon(-1);
  $('p-head').oninput = () => { S.head = str($('p-head').value, 60); save(); month(); }; $('p-sub').oninput = () => { S.sub = str($('p-sub').value, 90); save(); month(); }; $('p-size').onchange = () => { const v = $('p-size').value; EDU.paper.set(v); if (size() !== v) { S.paper = v; save(); } }; EDU.paper.onChange(() => { $('p-size').value = size(); });
  addEventListener('resize', () => { if (comp && !$('qib').getClientRects().length) return compassOff();      /* another tab: the compass rests */
    upright(comp && comp.a !== null ? comp.a : 0); }); addEventListener('beforeprint', paper); $('btn-print').onclick = () => { paper(); window.print(); }; $('btn-ics').onclick = () => { EDU.download(file(), ics(), 'text/calendar'); EDU.toast(t('ics_ok'), 5000); }; $('btn-comp').onclick = () => { if (comp) compassOff(); else compassOn(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  EDU.onLang(all); P = place(); $('p-head').value = S.head; $('p-sub').value = S.sub; $('p-size').value = size(); all(); setInterval(() => { if (!document.hidden) tick(); }, 1000);
  window.__appTest = { s: () => S, place: () => P, at: (n) => at(n), day: (n) => at(n).t.map((x) => { const w = R.wall(P.tz, x); return two(w.h) + ':' + two(w.i); }), n0: () => n0, next: () => next, ics, file, message, period, draw, tick, way, school };
})();
