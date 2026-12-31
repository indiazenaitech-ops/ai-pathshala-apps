/* What stands on a page quick/<id>/ (and on the list quick/), the same for both sites: the small tool, the way into the full tool, the worked example, the text, the questions, other pages.
   body(id, l, o) -> { html, faq (for search engines, the same questions as on the page), conf (EDU_HUB.s and .c) }; o: { world, up (to the root of the site), topics [[name, href]] } */
'use strict';
const E = require('./index'), widget = require('./widgets'), { esc } = require('../site_blocks');
const { T, BY_ID, wordsOf, engine, textOf, pagesOf } = E;

/* ---- the numbers in the worked examples, from the engines of the tools ---- */
const FAKE = { abroad: true, region: { c: 'US', d: 2 }, tag: 'en-US', cur: '$', sample: v => v };        /* EDU as a visitor from the United States has it: the first country of the world site */
const EX = {
  'days-from-today': (l, world, S) => {
    const D = engine('apps/age-date-calculator/engine.js').ADC_DATES, s = { y: 2027, m: 1, d: 1 }, months = widget.months(l), at = n => D.addDays(s, n);
    const day = o => (world ? `${months[o.m - 1]} ${o.d}, ${o.y}` : `${o.d} ${months[o.m - 1]} ${o.y}`), week = o => S('wd' + D.weekday(o));
    return { start: day(s), w0: week(s), d30: day(at(30)), d60: day(at(60)), d90: day(at(90)), w90: week(at(90)) };
  },
  'hours-between-two-times': (l, world, S) => {
    const X = engine('apps/time-calculator/engine.js').TCX, n = (v, u) => S(u + (v === 1 ? '1' : 'n'), l).replace('{n}', v), len = (a, b, brk) => { let v = X.clock(b, 0, true).ms - X.clock(a, 0, true).ms; if (v < 0) v += X.DAY; return v - brk * X.MIN; };
    const say = v => { const p = X.split(v); return [p.h && n(p.h, 'h'), p.m && n(p.m, 'm')].filter(Boolean).join(' '); }, a = len('9:15', '17:00', 30), b = len('22:30', '6:15', 0);
    return { words: say(a), dec: a / X.HOUR, nwords: say(b), ndec: b / X.HOUR };
  },
  stopwatch: () => { const X = engine('apps/class-timer/engine.js').CTX, sw = X.stopwatch(), t = [58200, 115500, 175100]; sw.toggle(1); t.forEach(v => sw.lap(1 + v)); if (sw.ends().join() !== '1,2') throw new Error('entries: the stopwatch example says the wrong lap'); const l = sw.splits(); return Object.fromEntries(t.flatMap((v, i) => [['t' + (i + 1), X.fmtSw(v)], ['l' + (i + 1), X.fmtSw(l[i])]])); },
  'random-number-generator': (l, world, S) => ({ norep: S('norep'), sorted: S('sorted') }),
  'ratio-calculator': () => { const H = engine('apps/hcf-lcm-factors/engine.js').HLF, v = s => H.part(s), r = H.missing([v('24').v, v('36').v, v('10').v, null]); return { low: H.simplify([v('24'), v('36')]).out.join(' : '), miss: String(H.writeOf(r.x).int) }; },
  'roman-numerals': () => { const N = engine('apps/number-to-words/engine.js').NTW, r = a => a.map(N.roman).join(' · '); return { dmy: r([31, 12, 1999]), mdy: r([12, 31, 1999]), birth: r([15, 8, 1990]), birthus: r([8, 15, 1990]) }; },
  'cm-to-feet-and-inches': () => { const F = engine('apps/unit-converter/units.js').UC_FEET, a = F.split(1.7, 1), b = F.split(1.7); return { ft: a.ft, in: a.in, all: (a.ft * 12 + a.in).toFixed(1), form: b.in, dec: (1.7 / F.join(1, 0)).toFixed(2) }; },
  'islamic-date-today': (l, world, S) => { const P = engine('apps/prayer-times/engine.js').PRAY, names = S('hm').split('|'), day = shift => { const h = P.hijri(P.num(2027, 1, 1), shift); return h.d + ' ' + names[h.m - 1] + ' ' + h.y; }; return { south: day(P.usual('IN')), saudi: day(P.usual('SA')) }; },
  'moon-phase-today': (l, world) => {
    /* noon on 1 January 2027 at home, and the two moments after it on the clocks of three countries */
    const P = engine('apps/tithi-panchang/engine.js').PAN, M = widget.months(l), home = world ? 'America/New_York' : 'Asia/Kolkata', noon = Date.UTC(2027, 0, 1, world ? 17 : 6, world ? 0 : 30), at = (ms, z) => P.wall(z, ms + 30e3), day = w => (world ? `${M[w.m - 1]} ${w.d}, ${w.y}` : `${w.d} ${M[w.m - 1]} ${w.y}`), clock = w => (w.h % 12 || 12) + ':' + String(w.i).padStart(2, '0') + (w.h < 12 ? '\u00a0am' : '\u00a0pm');
    const dark = P.nextMoon(noon, false), full = P.nextMoon(noon, true), far = world ? 'Australia/Sydney' : 'America/New_York', both = (ms, z) => [day(at(ms, z)), clock(at(ms, z))], [n, nt] = both(dark, home), [f, ft] = both(full, home), [o, ot] = both(dark, far), [z, zt] = both(full, 'Pacific/Auckland'); if (P.phase(noon) !== 7) throw new Error('entries: the moon example names the wrong phase');
    return { lit: Math.round(P.face(noon).lit * 100), new: n, newt: nt, full: f, fullt: ft, far: o, fart: ot, nz: z, nzt: zt };
  },
  'typing-speed-test': () => { const Y = engine('apps/typing-tutor/engine.js').TYPE, r = Y.run('a'.repeat(300), 'en', false), type = s => { r.st = Y.judge(Y.graphemes(s, 'en'), r.T); Y.commit(r, r.st); }; for (let i = 0; i < 10; i++) type('a'.repeat(i) + 'x'); for (let i = 9; i < 250; i++) type('a'.repeat(i + 1)); return { wpm: Y.speed(r, 60000), right: Y.correct(r), all: r.strokes, acc: Y.shown(r, Y.accuracy(r)) }; },
  'cd-calculator': () => { const v = (years, rate) => engine('apps/savings-growth/engine.js').SAVE.run('one', { amount: 10000, rate, years }).value, m = x => '$' + x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return { v: m(v(5, 4)), i: m(v(5, 4) - 10000), last: m(v(5, 4) - v(4, 4)), half: m(v(0.5, 4) - 10000) }; },
  'fd-calculator': () => { const F = engine('apps/emi-savings-calculator/engine.js').FINCALC, fd = (months, payout) => F.fd({ P: 100000, rate: 7, months, payout }), rs = x => '₹' + Math.round(x).toLocaleString('en-IN'); return { v: rs(fd(12, 'cum').maturity), i: rs(fd(12, 'cum').interest), y: fd(12, 'cum').yieldPct.toFixed(2), m: rs(fd(12, 'month').monthly), five: rs(fd(60, 'cum').maturity) }; },
  'tip-calculator': () => { const X = engine('apps/split-bill/engine.js', { EDU: FAKE }).SPLIT, r = X.tipCalc(8450, 18, 4, false); return { bill: X.rs(8450), tip: X.rs(r.tip), total: X.rs(r.total), each: X.rs(r.each) }; },
  'sip-calculator': () => { const F = engine('apps/emi-savings-calculator/engine.js').FINCALC, v = r => F.sip({ amt: 5000, ret: r, yrs: 10, step: 0, lump: 0, inf: 0 }), rs = x => '₹' + Math.round(x).toLocaleString('en-IN'), k = x => Math.round(x / 1000) * 1000; return { inv: rs(v(8).invested), v8: rs(k(v(8).value)), v12: rs(k(v(12).value)), diff: rs(k(v(12).value) - k(v(8).value)) }; },
  'aadhaar-pan-front-back-one-page': () => { const L = engine('apps/pdf-compress-convert/layout.js').PDFLAY, cm = v => (v / L.MM / 10).toFixed(1), s = L.two([{ w: 856, h: 540 }, { w: 856, h: 540 }], L.PAGE.a4, L.MARGIN.small, true, false).slots[0]; return { w: cm(s.w), h: cm(s.h) }; }
};
/* a page's texts with the numbers filled in; a placeholder that nothing fills is a mistake. An amount in Urdu stands apart, or the ₹ jumps behind the number */
function texts(id, l, world) {
  const p = BY_ID[id], S = k => wordsOf(p.app, world)(k, l), v = EX[id] ? EX[id](l, world, S) : {};
  const fill = (x, own) => (typeof x === 'string' ? x.replace(/\{(\w+)\}/g, (all, k) => { if (v[k] === undefined && own) return all; if (v[k] === undefined) throw new Error(`entries: ${l} ${id}: nothing for ${all}`); return l === 'ur' && /₹/.test(v[k]) ? '\u2066' + v[k] + '\u2069' : v[k]; }) : Array.isArray(x) ? x.map(y => fill(y, own)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, fill(y, own)])) : x);
  /* t.w = the words of the small tool: a {n} that is none of the numbers above is filled in the browser */
  const t = textOf(id, l, world); if (!t) throw new Error(`entries: no texts for ${id} in ${l}`); return Object.assign(fill(Object.assign({}, t, { w: 0 })), { w: fill(t.w, true), S });
}
const ui = (l, world) => textOf('ui', l, world);
/* a page as a tile: icon, name, line */
const tile = (p, l, world, href) => { const t = textOf(p.id, l, world); return `<a class="nav-tile" href="${href}" style="--cat: var(${p.color})"><span class="nt-ic" aria-hidden="true">${p.icon}</span><span class="nt-tx"><b>${esc(t.name)}</b><span>${esc(t.line)}</span></span></a>`; };
/* text for the page: a sum such as "4 : 300 = 6 : ?" stays on one line */
const tx = x => esc(x).replace(/([\d?]|\b[IVXLCDM]) ([:×÷=+]) (?=[\d?])/g, '$1&nbsp;$2&nbsp;');
/* the other pages that fit best: of the same topics first */
const others = (p, world) => pagesOf(world).filter(x => x !== p).map((x, i) => [x.topics.filter(t => p.topics.includes(t)).length + (x.app === p.app ? 1 : 0), i, x]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 4).map(x => x[2]);

function body(id, l, o) {
  const p = BY_ID[id], t = texts(id, l, o.world), u = ui(l, o.world), w = widget(id, { S: t.S, w: t.w || {}, l, world: o.world, apps: o.apps });
  const html = `<section class="card en-tool" data-entry="${id}" aria-labelledby="en-h">
      <h2 id="en-h">${esc(t.tool_h)}</h2>
      ${w.html}
    </section>
    <div class="en-full no-print"><a class="btn btn-primary" id="en-go" href="${o.apps}${p.app}/#${p.part}">${esc(t.go)} <span aria-hidden="true" class="arrow">→</span></a><p>${esc(t.goline)}</p></div>${w.more ? `
    <section class="en-chart-box" aria-labelledby="en-chart-h"><h2 id="en-chart-h">${esc(w.more.h)}</h2>${w.more.html}</section>` : ''}
    <section class="en-text" aria-labelledby="en-ex-h"><h2 id="en-ex-h">${esc(u.ex_h)}</h2><p class="en-ex">${tx(t.ex)}</p></section>
    <section class="en-text" aria-labelledby="en-how-h"><h2 id="en-how-h">${esc(u.how_h)}</h2>
      ${t.how.map(x => `<p>${tx(x)}</p>`).join('\n      ')}
    </section>
    <section class="edu-about hub-qa" data-lang="${l}" aria-labelledby="hub-qa-h">
      <h2 id="hub-qa-h">${esc(u.qa_h)}</h2>
      <div class="edu-about-faq">
${t.qa.map(([q, a]) => `        <div><h3>${tx(q)}</h3><p>${tx(a)}</p></div>`).join('\n')}
      </div>
    </section>
    <section class="en-more no-print" data-follow aria-labelledby="en-more-h">
      <h2 class="hub-h" id="en-more-h">${esc(u.more_h)}</h2>
      <div class="nav-tiles">
        ${others(p, o.world).map(x => tile(x, l, o.world, '../' + x.id + '/')).join('\n        ')}
      </div>
      <p class="en-links"><a class="chip" href="../">${esc(u.all)}</a> ${o.topics.map(([n, h]) => `<a class="chip" href="${h}">${esc(n)}</a>`).join(' ')}</p>
    </section>`;
  return { t, html, s: w.s, c: w.c || undefined, faq: { '@type': 'FAQPage', '@id': o.url + '#faq', inLanguage: l, mainEntity: t.qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) } };
}
/* the list of all pages: quick/ */
const listBody = (l, world) => `<div class="nav-tiles en-all">
      ${pagesOf(world).map(p => tile(p, l, world, p.id + '/')).join('\n      ')}
    </div>`;
/* the scripts of a page, from the root of the site */
const scripts = id => ['/shared/edu.js', '/shared/hub.js', ...(id ? BY_ID[id].js.map(f => '/' + f).concat('/shared/entries.js') : [])];
module.exports = { body, listBody, scripts, texts, ui, tile };
