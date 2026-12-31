/* Tithi & Panchang Calendar (apps/tithi-panchang). Sums: engine.js, names: content.js, towns: data.js. Choices stay on this device (EDU.store('tithi-panchang')). */
(function () {
  'use strict';
  const R = window.PAN, W = window.PLACES, store = EDU.store('tithi-panchang'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), MIN = R.MIN;
  EDU.init({ slug: 'tithi-panchang', title: 'app_title', waKey: 'shell_wa_tool' });

  /* ---------- places ---------- */
  const TOWNS = W.list.map((x, i) => ({ id: x[0], lat: x[1], lon: x[2], tz: W.zones[x[3]], cc: x[4], i })), BY = Object.create(null); TOWNS.forEach((x) => { BY[x.id] = x; });
  const FIRST = R.num(1900, 1, 1), LAST = R.num(2100, 12, 31), WAYS = ['north', 'south', 'gujarat'], INDEX = { 3: 0, 10: 1, 25: 1, 14: 2, 18: 3, 29: 4 };
  const km = (a, b) => { const r = Math.PI / 180, s = Math.sin((b.lat - a.lat) * r / 2), c = Math.sin((b.lon - a.lon) * r / 2); return 12742 * Math.asin(Math.min(1, Math.sqrt(s * s + Math.cos(a.lat * r) * Math.cos(b.lat * r) * c * c))); };
  const near = (p) => TOWNS.reduce((a, x) => { const d = km(p, x); return !a || d < a.d ? { x, d } : a; }, null);
  const same = (a, b) => { try { const f = (z) => new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone; return a === b || f(a) === f(b); } catch (e) { return false; } };
  const deviceZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };
  /* the first town: by the country the visitor chose and the device's clock; where no town has that very zone, the one whose clock is nearest to it */
  let guessed = null;
  function guess() {
    const z = deviceZone(), cc = EDU.abroad && EDU.region ? EDU.region.c : ''; if (guessed && guessed.k === z + cc) return guessed.id;
    /* minutes between the two clocks, in January and in July together; without a chosen country a town on another continent counts one more */
    const y = new Date().getFullYear(), hands = (tz) => [1, 7].map((m) => R.offset(tz, Date.UTC(y, m - 1, 15))), mine = R.zoneOK(z) ? hands(z) : null, part = z.split('/')[0] + '/', seen = {};
    const gap = (x) => { if (seen[x.tz] === undefined) { const h = mine && hands(x.tz); seen[x.tz] = same(x.tz, z) ? -1 : h ? Math.abs(h[0] - mine[0]) + Math.abs(h[1] - mine[1]) + (cc || x.tz.startsWith(part) ? 0 : 1) : 1e6; } return seen[x.tz]; };
    const inside = TOWNS.filter((x) => cc && x.cc === cc); guessed = { k: z + cc, id: (inside.length ? inside : TOWNS).reduce((m, x) => (gap(x) < gap(m) ? x : m)).id }; return guessed.id;
  }

  /* ---------- what is kept ---------- */
  const str = (s, n) => String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  const okPlace = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 && R.zoneOK(p.tz);
  /* "1990-08-15" -> day number, null when it is no date between 1900 and 2100 */
  function dateNum(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s)); if (!m) return null; const n = R.num(+m[1], +m[2], +m[3]), p = R.parts(n); return p.d === +m[3] && p.m === +m[2] && p.y === +m[1] && n >= FIRST && n <= LAST ? n : null; }
  const timeMin = (s) => { const m = /^([01]\d|2[0-3]):([0-5]\d)/.exec(String(s)); return m ? +m[1] * 60 + +m[2] : null; };
  function born(b) { b = b && typeof b === 'object' ? b : {}; return { kind: b.kind === 'd' ? 'd' : 'b', name: str(b.name, 40), date: dateNum(b.date) === null ? '' : b.date, time: timeMin(b.time) === null ? '' : String(b.time).slice(0, 5), town: BY[b.town] ? b.town : '' }; }
  function clean(s) {
    s = s && typeof s === 'object' ? s : {}; const o = { town: '', here: null, way: WAYS.includes(s.way) ? s.way : '', h: ['12', '24'].includes(s.h) ? s.h : '', paper: ['a4', 'letter'].includes(s.paper) ? s.paper : '', b: born(s.b) };
    if (okPlace(s.here)) o.here = { lat: s.here.lat, lon: s.here.lon, tz: s.here.tz, name: str(s.here.name, 40) }; o.town = BY[s.town] || (s.town === 'here' && o.here) ? s.town : ''; return o;
  }
  let S = clean(store.get('s', null)), P, now = Date.now(), n0, sel = null, mon = null, undo = null, live = null;
  const save = () => { store.set('s', S); };

  /* ---------- words ---------- */
  const list = (k) => t(k).split('|'), C = () => window.APP_CONTENT[EDU.lang] || window.APP_CONTENT.en, townName = (x) => C().towns[x.i], ENG = window.APP_CONTENT.en;
  const land = (x) => (!x.cc || (x.cc === 'IN' && !EDU.abroad) ? '' : x.cc === 'IN' ? (Intl.DisplayNames ? new Intl.DisplayNames([EDU.lang], { type: 'region' }).of('IN') : 'India') : C().countries[x.cc] || '');
  function place() {
    const id = S.town || guess(); if (id !== 'here') { const x = BY[id]; return { id, name: townName(x), cc: x.cc, lat: x.lat, lon: x.lon, tz: x.tz }; }
    const h = S.here, a = near(h); return { id, near: a.x.id, name: h.name || (a.d < 30 ? townName(a.x) : t('my_place')), cc: a.d < 600 ? a.x.cc : '', lat: h.lat, lon: h.lon, tz: h.tz, own: true };
  }
  const tag = () => (EDU.abroad ? EDU.tag : EDU.lang + '-IN'), F = {};
  function day(n, o) { const k = tag() + JSON.stringify(o); if (!F[k]) { try { F[k] = new Intl.DateTimeFormat(tag(), Object.assign({ numberingSystem: 'latn', calendar: 'gregory', timeZone: 'UTC' }, o)); } catch (e) { F[k] = new Intl.DateTimeFormat('en-IN', Object.assign({ timeZone: 'UTC' }, o)); } } return F[k].format(new Date(n * R.DAY)); }
  const LONG = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, WEEK = { weekday: 'short', day: 'numeric', month: 'short' }, FULL = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }, SHORT = { day: 'numeric', month: 'short' }, PLAIN = { day: 'numeric', month: 'long', year: 'numeric' }, MONTH = { month: 'long', year: 'numeric' };
  const half = () => (S.h ? S.h === '12' : !!new Intl.DateTimeFormat(EDU.tag || 'en-IN', { hour: 'numeric' }).resolvedOptions().hour12), two = (x) => String(x).padStart(2, '0');
  const comma = () => (EDU.lang === 'ur' ? '، ' : ', ');
  const ltr = (x) => (EDU.lang === 'ur' ? '\u2066' + x + '\u2069' : x);
  /* the end of a tithi is cut to the minute, as almanacs do it; sunrise, sunset and moonrise are rounded */
  function clock(ms, p) { const w = R.wall((p || P).tz, ms); return half() ? (w.h % 12 || 12) + ':' + two(w.i) + (w.h < 12 ? ' am' : ' pm') : two(w.h) + ':' + two(w.i); }
  const near1 = (ms) => clock(ms + 30e3), dayAt = (ms, p) => R.today((p || P).tz, ms);
  /* a time seen from day n: with its date when it is another day */
  const when = (ms, n, p) => { const d = dayAt(ms, p); return (d === n ? '' : day(d, WEEK) + comma()) + ltr(clock(ms, p)); };
  const tithiName = (k) => (k === 14 ? C().tithi[14] : k === 29 ? C().tithi[15] : C().half[k > 14 ? 1 : 0] + ' ' + C().tithi[k % 15]);
  const monthName = (x) => (x.extra ? t('adhik', { m: C().month[x.m] }) : C().month[x.m]);
  /* how this family names the months: the choice, else the language, else the town */
  function way() { if (S.way) return S.way; const L = EDU.lang, id = P.near || P.id; return L === 'gu' ? 'gujarat' : ['mr', 'ta', 'te', 'kn', 'ml'].includes(L) ? 'south' : W.gujarat.includes(id) ? 'gujarat' : W.south.includes(id) ? 'south' : 'north'; }
  const other = () => (way() === 'north' ? 'south' : 'north');
  function title(x) { const k = x.t.k, s = list('spec')[INDEX[k]]; if (k % 15 === 10) { const m = R.month(x.t.moon); return C().ekadashi[(m.extra ? 24 : m.m * 2) + (k > 14 ? 1 : 0)] + ' ' + s; } return s; }
  /* the full moon and the new moon are known by their month: Purnima · Ashadha */
  const full = (x) => title(x) + (x.t.k === 14 || x.t.k === 29 ? ' · ' + monthName(R.named(x.t, way())) : '');
  const inDays = (n) => (n < 0 ? '' : n === 0 ? t('v_today') : n === 1 ? t('tomorrow') : t('in_n', { n }));

  /* ---------- the picture of the moon ---------- */
  const NS = 'http://www.w3.org/2000/svg', svg = (n, a) => { const e = document.createElementNS(NS, n); Object.keys(a).forEach((k) => e.setAttribute(k, a[k])); return e; };
  function moon(ms) {
    const a = R.mod(R.apart(ms), 360), b = a > 180 ? 360 - a : a, rx = Math.abs(Math.cos(b * Math.PI / 180)) * 40, left = (a > 180) !== (P.lat < 0), s = svg('svg', { viewBox: '-44 -44 88 88', class: 'moon', 'aria-hidden': 'true' });
    s.append(svg('circle', { r: 41, class: 'rim' }), svg('path', { class: 'lit', d: 'M0 -40 A40 40 0 0 1 0 40 A' + rx.toFixed(2) + ' 40 0 0 ' + (b < 90 ? 0 : 1) + ' 0 -40 Z', transform: left ? 'scale(-1 1)' : 'scale(1 1)' })); return s;
  }

  /* ---------- one day ---------- */
  const turns = (n) => R.offset(P.tz, R.instant(n, 0, P.tz)) !== R.offset(P.tz, R.instant(n + 1, 0, P.tz));
  /* a month that stood for two, 1963 and 1983 */
  const lost = (x) => { const m = R.named(x, way()).m; return R.month(x.moon).two ? t('b_lost', { a: C().month[m], b: C().month[(m + 1) % 12] }) : ''; };
  /* what must be said about a day */
  function remarks(d) {
    const o = [], a = d.tithis[0], at = R.sunrises(a.n, P).at; if (d.polar) o.push(t(d.polar === 'down' ? 'n_down' : 'n_up'));
    if (!d.polar && at.length > 1) o.push(t('n_two', { x: tithiName(a.k), a: day(at[0], WEEK), b: day(at[1], WEEK) }));
    d.tithis.forEach((x) => { if (!d.polar && x.from > d.rise && x.to < d.next) o.push(t('n_skip', { x: tithiName(x.k) })); });
    if (!d.polar && (d.rise - a.from < 5 * MIN || a.to - d.rise < 5 * MIN)) o.push(t('n_edge'));
    const m = R.month(a.moon); if (m.extra) o.push(t('n_extra', { m: monthName(m), a: day(R.sunrises(a.moon * 30, P).d, PLAIN), b: day(R.sunrises(a.moon * 30 + 29, P).d, PLAIN) })); if (m.two) o.push(lost(a)); if (turns(d.n)) o.push(t('n_clock')); return o;
  }
  const months = (x) => [way(), other()].map((w) => ({ w, name: monthName(R.named(x, w)), ends: list('ends')[w === 'north' ? 0 : 1] }));
  /* not through t(): for visitors abroad it turns Indian first names into others, and Vikram Samvat became Victor Samvat */
  const year = (x) => { const y = R.named(x, way()); return (window.APP_STRINGS[EDU.lang] || window.APP_STRINGS.en).years.replace('{a}', y.vikram).replace('{b}', y.shaka); };
  function today() {
    const n = sel === null ? n0 : sel, d = R.day(n, P), a = d.tithis[0], rows = list('rows'), up = R.moonUp(n, P), on = n === n0 ? R.tithiAt(now) : -1, early = on >= 0 && on < a.n; live = n === n0 ? R.tithi(on + 1) : null;
    $('d-date').textContent = day(n, LONG); $('back-box').hidden = n === n0; $('d-prev').disabled = n <= FIRST; $('d-next').disabled = n >= LAST;
    $('moon-box').replaceChildren(moon(n === n0 ? now : d.set)); $('tithi').textContent = tithiName(a.k); $('till').textContent = t('until', { t: when(a.to, n) }); $('half').textContent = list('halves')[a.k > 14 ? 1 : 0];
    if (on === a.n && d.tithis.length > 1) $('till').append(' ', el('span', { class: 'tag', text: t('now') }));
    /* before sunrise the tithi of the evening before may still run */
    $('now-is').hidden = !early; if (early) $('now-is').textContent = t('now_is', { x: tithiName(R.mod(on, 30)), t: when(R.tithi(on + 1), n) });
    $('then').replaceChildren(...d.tithis.slice(1).map((x) => el('li', {}, el('b', { text: tithiName(x.k) }), el('span', { text: t('until', { t: when(x.to, n) }) }), on === x.n ? el('span', { class: 'tag', text: t('now') }) : '')));
    const tile = (k, ms) => { const e = dayAt(ms + 30e3); return el('li', {}, el('span', { text: rows[k] }), el('b', { class: 'no-i18n', dir: 'ltr', text: near1(ms) }), e !== n ? el('small', { text: day(e, WEEK) }) : ''); };
    $('sky').replaceChildren(...(d.polar ? [] : [tile(3, d.rise), tile(4, d.set)]), up !== null ? tile(5, up) : d.polar ? '' : el('li', {}, el('span', { text: rows[5] }), el('b', { class: 'none', text: t('no_rise') })));
    const m = months(a), row = (k, l) => el('div', {}, el('dt', { text: rows[k] }), el('dd', {}, ...l));
    $('facts').replaceChildren(row(0, d.naks.map((x) => el('span', {}, el('b', { text: C().nak[x.k] }), ' ' + t('until', { t: when(x.to, n) })))),
      row(1, m[0].name === m[1].name ? [el('span', {}, el('b', { text: m[0].name }))] : m.map((x, i) => el('span', {}, el(i ? 'span' : 'b', { text: x.name }), ' ', el('small', { text: '(' + x.ends + ')' })))), row(2, [el('span', { text: year(a) })]));
    $('notes').replaceChildren(...remarks(d).map((x) => el('li', { class: 'callout', text: x }))); $('btn-wa').href = EDU.waLink(message());
  }
  function message() {
    const n = sel === null ? n0 : sel, d = R.day(n, P), rows = list('rows'), up = R.moonUp(n, P), m = months(d.tithis[0]);
    return ['*' + P.name + '*', day(n, LONG), ''].concat(d.tithis.map((x) => tithiName(x.k) + ' ' + t('until', { t: when(x.to, n) })), '', d.naks.map((x) => rows[0] + ': ' + C().nak[x.k] + ' ' + t('until', { t: when(x.to, n) })),
      rows[1] + ': ' + (m[0].name === m[1].name ? m[0].name : m.map((x) => x.name + ' (' + x.ends + ')').join(' · ')), year(d.tithis[0]), d.polar ? [] : [rows[3] + ': ' + ltr(near1(d.rise)), rows[4] + ': ' + ltr(near1(d.set))], up === null && d.polar ? [] : rows[5] + ': ' + (up === null ? t('no_rise') : when(up + 30e3, n)), '', t('calc')).join('\n');
  }

  /* ---------- the days people look for ---------- */
  const secondDay = (x) => list('also')[x.why === 'fast' ? 1 : x.why === 'shraddha' ? 2 : 0], reason = (x) => list('whys')[['dashami', 'none', 'next', 'long', 'fast', 'shraddha'].indexOf(x.why)];
  const mark = (x) => { const s = list('mark2')[x.why === 'fast' ? 1 : x.why === 'shraddha' ? 2 : 0]; return x.t.k % 15 === 10 ? C().ekadashi[(R.month(x.t.moon).extra ? 24 : R.month(x.t.moon).m * 2) + (x.t.k > 14 ? 1 : 0)] + ' ' + s : s; };
  const span = (x) => t('span', { a: day(dayAt(x.t.from), WEEK) + comma() + ltr(clock(x.t.from)), b: day(dayAt(x.t.to), WEEK) + comma() + ltr(clock(x.t.to)) });
  const row = (x, from) => el('li', {}, el('div', { class: 'dt' }, el('span', { text: day(x.d, { weekday: 'short' }) }), el('b', { text: day(x.d, { day: 'numeric' }) }), el('span', { text: day(x.d, { month: 'short' }) })),
    el('div', {}, el('p', { class: 'nm' }, full(x) + ' ', from !== undefined && x.d >= from ? el('small', { text: inDays(x.d - from) }) : ''), el('p', { text: span(x) }), x.moon ? el('p', { text: t('up_at', { t: when(x.moon + 30e3, x.d) }) }) : '',
      x.v !== null ? el('p', { text: secondDay(x).replace('{d}', day(x.v, WEEK)) }) : '', x.v !== null ? el('p', { class: 'why', text: reason(x) }) : ''));
  function soon() { const k = (x) => (x.d >= n0 ? x.d : x.v); $('soon').replaceChildren(...R.specials(n0, n0 + 33, P).sort((a, b) => k(a) - k(b)).slice(0, 6).map((x) => row(x, n0))); }

  /* ---------- a month ---------- */
  const weekStart = () => { try { const l = new Intl.Locale(tag()), i = l.getWeekInfo ? l.getWeekInfo() : l.weekInfo; return EDU.abroad && i ? i.firstDay % 7 : 0; } catch (e) { return 0; } };
  function sheet() {
    if (!mon) { const p = R.parts(sel === null ? n0 : sel); mon = { y: p.y, m: p.m }; } const from = R.num(mon.y, mon.m, 1), to = R.num(mon.m === 12 ? mon.y + 1 : mon.y, mon.m === 12 ? 1 : mon.m + 1, 1) - 1, w0 = weekStart(), lead = (R.parts(from).w - w0 + 7) % 7, sp = R.specials(from, to, P), on = {}, on2 = {};
    sp.forEach((x) => { (on[x.d] = on[x.d] || []).push(x); if (x.v !== null) (on2[x.v] = on2[x.v] || []).push(x); }); const days = []; for (let n = from; n <= to; n++) days.push(Object.assign({ sp: on[n] || [], sp2: on2[n] || [] }, R.day(n, P)));
    const cells = Array(lead).fill(null).concat(days); while (cells.length % 7) cells.push(null); const weeks = []; for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    const names = [...new Set([days[0], days[Math.floor(days.length / 2)], days[days.length - 1]].concat(days).map((d) => d.tithis[0]).sort((a, b) => a.n - b.n).map((x) => monthName(R.named(x, way()))))], ys = [...new Set(days.map((d) => year(d.tithis[0])))];
    return { from, to, days, weeks, w0, sp, title: day(from, MONTH), lunar: names.join(' · '), years: ys.join(' | '), first: days.find((d) => !d.polar) };
  }
  const weekday = (w0, i, width) => day(R.num(2023, 1, 1) + (w0 + i) % 7, { weekday: width });      /* 1 January 2023 was a Sunday */
  function month() {
    const q = sheet(), ys = $('m-y'), narrow = ['bn', 'ta', 'ml', 'te', 'kn'].includes(EDU.lang); fill($('m-m'), Array.from({ length: 12 }, (_, i) => [i + 1, day(R.num(2023, i + 1, 1), { month: 'long' })]), mon.m); if (!ys.options.length) fill(ys, Array.from({ length: 201 }, (_, i) => [1900 + i, String(1900 + i)]), mon.y); ys.value = mon.y;
    $('m-prev').disabled = mon.y === 1900 && mon.m === 1; $('m-next').disabled = mon.y === 2100 && mon.m === 12; $('lunar').textContent = q.lunar + ' · ' + q.years;
    $('grid').tHead.replaceChildren(el('tr', {}, ...Array.from({ length: 7 }, (_, i) => el('th', { scope: 'col', 'aria-label': weekday(q.w0, i, 'long'), text: weekday(q.w0, i, narrow ? 'narrow' : 'short') }))));
    $('grid').tBodies[0].replaceChildren(...q.weeks.map((w) => el('tr', {}, ...w.map((d) => {
      if (!d) return el('td'); const k = d.tithis[0].k, b = el('button', { type: 'button', class: d.sp.length ? 'sp' : d.sp2.length ? 'sp2' : '', 'data-n': d.n, 'aria-label': [day(d.n, LONG), tithiName(k)].concat(d.sp.map(title), d.sp2.map(mark)).join(', ') }, el('b', { text: R.parts(d.n).d }), el('span', { class: 't' }, moon(d.rise), k === 29 ? 30 : k % 15 + 1), el('span', { class: 'w', text: tithiName(k) }), ...d.sp.filter((x) => x.t.k !== k).map((x) => el('span', { class: 'w s', text: title(x) })), ...d.sp2.map((x) => el('span', { class: 'w v', text: mark(x) })));
      if (d.n === n0) b.setAttribute('aria-current', 'date'); b.onclick = () => { sel = d.n === n0 ? null : d.n; today(); EDU.pane.view('v_today'); }; return el('td', {}, b); }))));
    $('spec').replaceChildren(...q.sp.map((x) => row(x)));
  }
  function go(step) { const i = mon.y * 12 + mon.m - 1 + step; mon = { y: Math.floor(i / 12), m: i % 12 + 1 }; month(); }
  const size = () => S.paper || (EDU.region && EDU.region.p ? 'letter' : 'a4');
  function paper() {
    const q = sheet(), end = (x, n) => { const d = dayAt(x.to); return t('until', { t: (d === n ? '' : day(d, { weekday: 'short' }) + '\u00a0') + ltr(clock(x.to)).replace(' ', '\u00a0') }); };
    $('page-size').textContent = '@page { size: ' + (size() === 'letter' ? 'letter' : 'A4') + ' landscape; margin: 9mm; }';
    $('paper').replaceChildren(el('div', { class: size() + (q.weeks.length > 5 ? ' six' : '') }, el('h1', { text: q.title + ' · ' + P.name }), el('p', { text: t('app_title') + ' · ' + q.lunar + ' · ' + q.years }),
      el('table', {}, el('thead', {}, el('tr', {}, ...Array.from({ length: 7 }, (_, i) => el('th', { text: weekday(q.w0, i, 'long') })))), el('tbody', {}, ...q.weeks.map((w) => el('tr', {}, ...w.map((d) => { if (!d) return el('td');
        const all = d.tithis.length > 1 ? d.tithis.slice(0, -1) : d.tithis; return el('td', { class: d.sp.length ? 'sp' : '' }, el('div', {}, el('div', { class: 'hd' }, el('b', { text: R.parts(d.n).d }), d.polar ? '' : el('small', { dir: 'ltr', text: near1(d.rise) + ' · ' + near1(d.set) })),
          ...all.map((x) => el('div', {}, el('span', { class: d.sp.some((y) => y.t.n === x.n && INDEX[x.k] % 2 === 0 && x.k > 13) ? 'ev' : 'tt', text: tithiName(x.k) }), ' ', el('span', { class: 'tm', text: end(x, d.n) }))), ...d.sp.map((x) => (x.t.k === 14 || x.t.k === 29 ? '' : el('div', { class: 'ev', text: title(x) }))), ...d.sp2.map((x) => el('div', { class: 'ev2', text: mark(x) })),
          el('div', { class: 'nk', text: C().nak[d.naks[0].k] + ' ' + end(d.naks[0], d.n) }))); }))))),
      el('p', {}, q.first ? el('span', { text: day(q.first.n, SHORT) + ': ' + list('rows')[3] + ' ' + ltr(near1(q.first.rise)) + comma() + list('rows')[4] + ' ' + ltr(near1(q.first.set)) + ' · ' }) : '', t('calc'))));
  }

  /* ---------- a birthday or a day of remembrance by tithi ---------- */
  function birth() {
    const b = S.b, n = dateNum(b.date); if (n === null) return null; const p = b.town ? BY[b.town] : P, m = timeMin(b.time), ms = m === null ? R.sun(n, p).rise : R.instant(n, m, p.tz), i = R.tithiAt(ms), x = R.T(i), a = R.num(R.parts(n0).y, 1, 1);
    /* without the time: the first change of the tithi on that day, if there is one */
    const from = R.instant(n, 0, p.tz), to = R.instant(n + 1, 0, p.tz), j = R.tithiAt(from), turn = m === null && R.tithi(j + 1) < to ? j : null, L = R.yearly(i, b.kind === 'd', P, a, 11);
    return { n, p, x, extra: R.month(x.moon).extra, lost: lost(x), turn, list: L, next: L.find((y) => y.d >= n0) };
  }
  const place2 = () => (S.b.town ? townName(BY[S.b.town]) : P.name), years = (n) => (n === 1 ? t('b_1') : t('b_n', { n })), monthsOf = (x) => { const m = months(x); return m[0].name === m[1].name ? m[0].name : m.map((y) => y.name + ' (' + y.ends + ')').join(' · '); };
  const label = () => { const b = S.b, s = list('b_title')[b.kind === 'd' ? 1 : 0]; return b.name ? b.name + ': ' + s : s; };
  function extras(y) { return [y.extra ? monthName(R.month(R.T(y.n).moon)) : '', y.two !== null ? t('b_two', { d: day(y.two, WEEK) }) : '', y.none ? t('b_none') : '', y.noon ? t('b_noon') : ''].filter(Boolean); }
  function tithiDay(typed) {
    const b = S.b, d = b.kind === 'd' ? 1 : 0, q = birth(); $('k-b').textContent = list('kind')[0]; $('k-d').textContent = list('kind')[1]; $('b-date-l').textContent = list('b_date')[d]; $('b-town-n').textContent = place2(); $('b-res').hidden = !q; $('b-first').hidden = !!q; $('b-low').hidden = !(b.date || b.time || b.name || b.town || undo); $('b-undo').hidden = !undo;
    if (!q) { $('b-first').textContent = typed ? t('b_err', { a: day(FIRST, PLAIN), b: day(LAST, PLAIN) }) : t('b_first'); return; }
    $('b-tithi').textContent = tithiName(q.x.k); $('b-month').textContent = monthsOf(q.x);
    $('b-notes').replaceChildren(...[q.turn !== null ? t('b_change', { x: tithiName(R.mod(q.turn, 30)), y: tithiName(R.mod(q.turn + 1, 30)), t: ltr(clock(R.tithi(q.turn + 1), q.p)) }) : '', q.extra ? t('b_extra') : '', q.lost].filter(Boolean).map((x) => el('li', { class: 'callout', text: x })));
    $('b-next').hidden = !q.next; if (q.next) $('b-next').textContent = t('b_next', { d: day(q.next.d, LONG) }) + ' · ' + inDays(q.next.d - n0);
    $('b-list').replaceChildren(...q.list.map((y) => { const e = extras(y); return el('li', { class: y.d < n0 ? 'past' : '', 'data-d': y.d }, el('b', { text: day(y.d, FULL) }), el('span', { text: years(y.years) }), e.length ? el('small', { text: e.join(' · ') }) : ''); }));
    $('b-rule').textContent = P.name + ' · ' + list('b_rule')[d]; $('b-wa').href = EDU.waLink(bMessage());
  }
  function bMessage() { const q = birth(); return ['*' + label() + '*', tithiName(q.x.k) + ' · ' + monthsOf(q.x), P.name, ''].concat(q.list.map((y) => day(y.d, FULL) + ' · ' + years(y.years) + extras(y).map((x) => ' · ' + x).join('')), '', list('b_rule')[S.b.kind === 'd' ? 1 : 0]).join('\n'); }
  function form() { const b = S.b; $('b-date').value = b.date; $('b-time').value = b.time; $('b-name').value = b.name; document.querySelectorAll('[name="b-kind"]').forEach((r) => { r.checked = r.value === b.kind; }); }

  /* ---------- calendar files: whole days, with a reminder on the evening before ---------- */
  function calendar(name, all) {
    const e = (s) => String(s).replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\n/g, '\\n'), ymd = (n) => { const p = R.parts(n); return p.y + two(p.m) + two(p.d); };
    const bytes = (c) => { const x = c.codePointAt(0); return x < 128 ? 1 : x < 2048 ? 2 : x < 65536 ? 3 : 4; };      /* a line holds at most 75 bytes */
    const fold = (s) => { let o = '', w = 0; for (const c of s) { const b = bytes(c); if (w + b > 74) { o += '\r\n '; w = 1; } o += c; w += b; } return o; };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//tithi-panchang//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + e(name)].concat(...all.map((x) => ['BEGIN:VEVENT', 'UID:tithi-' + x.id + '-' + ymd(x.d) + '@tithi-panchang', 'DTSTAMP:' + new Date(now).toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + ymd(x.d), 'DTEND;VALUE=DATE:' + ymd(x.d + 1), 'SUMMARY:' + e(x.title), 'DESCRIPTION:' + e(x.note), 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(x.title), 'TRIGGER:-PT6H', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR').map(fold).join('\r\n') + '\r\n';
  }
  function yearFile() {
    const o = []; R.specials(n0, n0 + 365, P).forEach((x) => { const note = [span(x), x.moon ? t('up_at', { t: when(x.moon + 30e3, x.d) }) : '', x.v !== null ? secondDay(x).replace('{d}', day(x.v, WEEK)) + '. ' + reason(x) : '', P.name + ' · ' + t('calc')].filter(Boolean).join('\n'); if (x.d >= n0) o.push({ id: x.t.k, d: x.d, title: full(x), note });
      if (x.v !== null && x.v >= n0) o.push({ id: x.t.k + 'b', d: x.v, title: full(x) + ' · ' + secondDay(x).split(':')[0], note }); }); return calendar(t('app_title') + ' · ' + P.name, o.sort((a, b) => a.d - b.d));
  }
  function birthFile() { const q = birth(), name = label(); return calendar(name, q.list.filter((y) => y.d >= n0).map((y) => ({ id: S.b.kind + q.x.n, d: y.d, title: name + ' · ' + years(y.years), note: [tithiName(q.x.k) + ' · ' + monthsOf(q.x)].concat(extras(y), P.name + ' · ' + t('calc')).join('\n') }))); }

  /* ---------- choosing a town ---------- */
  const plain = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u093c\u09bc\u0a3c\u0abc\u0b3c\u200c\u200d\u064b-\u0652]/g, '').replace(/ø/g, 'o').replace(/[-,()'’.&]/g, ' ').replace(/\s+/g, ' ').trim();
  /* a town is found by its name in any of the languages, whatever the page speaks: people type in more than one script */
  let idx = null;
  function search(q, cc) {
    if (!idx) { const all = Object.keys(window.APP_CONTENT).map((l) => window.APP_CONTENT[l]); idx = TOWNS.map((x) => ({ x, w: [...new Set([W.alias[x.id] || '', x.id].concat(all.map((c) => c.towns[x.i])).map(plain).filter(Boolean))], c: plain([x.cc === 'IN' ? 'India' : ''].concat(all.map((c) => c.countries[x.cc] || '')).join(' ')) })); }
    q = plain(q); if (!q) { const l = TOWNS.filter((x) => x.cc === cc).concat(TOWNS.filter((x) => x.cc !== cc)); return { l: l.slice(0, 12), more: l.length - 12 }; }
    const l = idx.map((o) => ({ x: o.x, s: o.w.some((w) => w.startsWith(q)) ? 0 : o.w.some((w) => (' ' + w).includes(' ' + q)) ? 1 : o.w.some((w) => w.includes(q)) ? 2 : (' ' + o.c).includes(' ' + q) ? 3 : 9 })).filter((o) => o.s < 9).sort((a, b) => a.s - b.s || a.x.i - b.x.i).map((o) => o.x); return { l: l.slice(0, 24), more: Math.max(0, l.length - 24) };
  }
  /* pre: "" for the place of the page, "b-" for the place of birth */
  function hits(pre) {
    const r = search($(pre + 'find').value, P.cc), cur = pre ? S.b.town : P.id; $(pre + 'hits').replaceChildren(...r.l.map((x) => { const b = el('button', { type: 'button', 'data-town': x.id }, el('b', { text: townName(x) }), land(x) ? el('small', { text: land(x) }) : ''); if (cur === x.id) b.setAttribute('aria-current', 'true'); b.onclick = () => choose(pre, x.id); return el('li', {}, b); }));
    $(pre + 'hits-say').textContent = !r.l.length ? (pre ? t('none_town').split(/[.।۔]/)[0] + (EDU.lang === 'ur' ? '۔' : '.') : t('none_town')) : r.more ? t('more_towns', { n: r.more }) : ''; if (!pre && !r.l.length) $('own-place').open = true;
  }
  function picker(pre, open) { $(pre + 'pick').hidden = !open; $(pre ? 'b-town' : 'btn-town').setAttribute('aria-expanded', String(open)); if (open) { $(pre + 'find').value = ''; if (!pre) { $('own-place').open = S.town === 'here'; if (S.town === 'here') ownForm(); } hits(pre); $(pre + 'find').focus({ preventScroll: true }); } }
  function choose(pre, id) { if (pre) { S.b.town = id; undo = null; save(); picker(pre, false); tithiDay(); $('b-town').focus({ preventScroll: true }); return; } S.town = id; save(); picker('', false); all(); $('btn-town').focus({ preventScroll: true }); }
  function zones() { const s = $('o-tz'); if (s.options.length) return; let l; try { l = Intl.supportedValuesOf('timeZone'); } catch (e) { l = []; } const OLD = { 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Rangoon': 'Asia/Yangon' }; l = [...new Set(l.map((z) => OLD[z] || z).concat(W.zones, P.tz))].sort(); fill(s, l.map((z) => [z, z.replace(/_/g, ' ')]), P.tz); }
  function ownForm() { zones(); const h = S.here; $('o-name').value = h ? h.name : ''; $('o-lat').value = h ? h.lat : ''; $('o-lon').value = h ? h.lon : ''; $('o-tz').value = h ? h.tz : P.tz; $('own-err').hidden = true; }
  const deg = (s, max) => { s = String(s).trim().replace(',', '.').replace('−', '-'); const m = s.match(/^([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([nsew])?$/i); if (!m) return null; const v = parseFloat(m[1]) * (/[sw]/i.test(m[2] || '') ? -1 : 1); return Math.abs(v) <= max ? v : null; };
  /* the clock of the nearest town; close to a border the device's own clock decides, when a town with that clock is about as near */
  function zoneAt(p) { const a = near(p), z = deviceZone(), b = TOWNS.reduce((m, x) => { if (!same(x.tz, z)) return m; const d = km(p, x); return !m || d < m.d ? { x, d } : m; }, null); return (b && b.d < 2 * a.d + 20 ? b : a).x.tz; }
  const zoneFor = () => { const a = deg($('o-lat').value, 90), b = deg($('o-lon').value, 180); if (a !== null && b !== null) $('o-tz').value = zoneAt({ lat: a, lon: b }); }, bad = (k) => { $('own-err').textContent = t(k); $('own-err').hidden = false; };
  function here() {
    const b = $('btn-here'); if (!navigator.geolocation) return bad('here_err'); b.disabled = true; $('own-err').hidden = true;
    navigator.geolocation.getCurrentPosition((g) => { b.disabled = false; const r = (x) => Math.round(x * 100) / 100, lat = r(g.coords.latitude), lon = r(g.coords.longitude), z = deviceZone(); S.here = { lat, lon, tz: R.zoneOK(z) ? z : zoneAt({ lat, lon }), name: '' }; choose('', 'here'); }, () => { b.disabled = false; bad('here_err'); }, { timeout: 20000, maximumAge: 6e5 });
  }

  /* ---------- everything together ---------- */
  function fill(s, l, v) { s.replaceChildren(...l.map((x) => el('option', { value: x[0], text: x[1] }))); s.value = v; }
  function there() { const far = R.offset(P.tz, now) !== -new Date(now).getTimezoneOffset(); $('there').hidden = !far; if (far) $('there').textContent = t('there', { p: P.name, t: ltr(clock(now)) }); }
  function draw() {
    now = Date.now(); P = place(); n0 = R.today(P.tz, now); if (sel === n0) sel = null; $('town').textContent = P.name + (P.own || !land(BY[P.id]) ? '' : ', ' + land(BY[P.id])); $('first').hidden = !!S.town; $('first').textContent = t('pick_first', { p: P.name }); there(); today(); soon(); month(); tithiDay();
  }
  function all() { draw(); fill($('s-way'), list('ways').map((x, i) => [WAYS[i], x]), way()); $('s-h').value = half() ? '12' : '24'; ['', 'b-'].forEach((p) => { if (!$(p + 'pick').hidden) hits(p); }); }
  function tick() { now = Date.now(); if (R.today(P.tz, now) !== n0 || (live !== null && now >= live)) draw(); else there(); }

  $('btn-town').onclick = () => picker('', $('pick').hidden); $('b-town').onclick = () => picker('b-', $('b-pick').hidden);
  ['', 'b-'].forEach((p) => { $(p + 'find').oninput = () => hits(p); $(p + 'find').onkeydown = (e) => { if (e.key === 'Escape') { picker(p, false); $(p ? 'b-town' : 'btn-town').focus(); } else if (e.key === 'Enter') { e.preventDefault(); const b = $(p + 'hits').querySelector('button'); if (b && $(p + 'find').value.trim()) b.click(); } }; });
  $('own-place').ontoggle = () => { if ($('own-place').open) ownForm(); }; $('btn-here').onclick = here; $('o-lat').onchange = $('o-lon').onchange = zoneFor;
  $('own-form').onsubmit = (e) => { e.preventDefault(); const lat = deg($('o-lat').value, 90), lon = deg($('o-lon').value, 180); if (lat === null || lon === null) { bad('err_ll'); return $(lat === null ? 'o-lat' : 'o-lon').focus(); } S.here = { lat, lon, tz: $('o-tz').value || P.tz, name: str($('o-name').value, 40) }; choose('', 'here'); };
  const step = (k) => { const n = (sel === null ? n0 : sel) + k; if (n < FIRST || n > LAST) return; sel = n === n0 ? null : n; today(); }; $('d-prev').onclick = () => step(-1); $('d-next').onclick = () => step(1); $('btn-today').onclick = () => { sel = null; today(); $('d-next').focus({ preventScroll: true }); };
  $('btn-copy').onclick = () => EDU.copy(message()); $('s-way').onchange = () => { S.way = $('s-way').value; save(); draw(); }; $('s-h').onchange = () => { S.h = $('s-h').value; save(); draw(); };
  $('m-prev').onclick = () => go(-1); $('m-next').onclick = () => go(1); $('m-m').onchange = () => { mon.m = +$('m-m').value; month(); }; $('m-y').onchange = () => { mon.y = +$('m-y').value; month(); }; $('p-size').onchange = () => { S.paper = $('p-size').value; save(); };
  addEventListener('beforeprint', paper); $('btn-print').onclick = () => { paper(); window.print(); }; $('btn-ics').onclick = () => { EDU.download('panchang-' + P.id + '.ics', yearFile(), 'text/calendar'); EDU.toast(t('ics_ok'), 5000); };
  const field = (id, k) => { $(id).oninput = () => { const v = $(id).value; S.b[k] = k === 'name' ? str(v, 40) : k === 'date' ? (dateNum(v) === null ? '' : v) : timeMin(v) === null ? '' : v.slice(0, 5); undo = null; save(); tithiDay(k === 'date' && !!v && !S.b.date); }; }; field('b-date', 'date'); field('b-time', 'time'); field('b-name', 'name');
  document.querySelectorAll('[name="b-kind"]').forEach((r) => { r.onchange = () => { if (r.checked) { S.b.kind = r.value; undo = null; save(); tithiDay(); } }; });
  $('b-clear').onclick = () => { undo = S.b; S.b = born({ kind: undo.kind }); save(); picker('b-', false); form(); tithiDay(); $('b-undo').focus({ preventScroll: true }); }; $('b-undo').onclick = () => { if (!undo) return; S.b = undo; undo = null; save(); form(); tithiDay(); $('b-clear').focus({ preventScroll: true }); };
  $('b-ics').onclick = () => { EDU.download('tithi.ics', birthFile(), 'text/calendar'); EDU.toast(t('ics_ok'), 5000); }; $('b-copy').onclick = () => EDU.copy(bMessage());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  EDU.onLang(all); P = place(); form(); $('p-size').value = size(); all(); setInterval(() => { if (!document.hidden) tick(); }, 15000);
  window.__appTest = { s: () => S, place: () => P, n0: () => n0, sel: () => sel, way, message, bMessage, yearFile, birthFile, birth, sheet, paper, go: (y, m, z) => { mon = { y, m }; S.paper = z || ''; month(); paper(); }, draw, tick, tithiName, title, search: (q) => search(q, P.cc).l.map((x) => x.id) };
})();
