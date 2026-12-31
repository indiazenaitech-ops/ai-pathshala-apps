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
  'tip-calculator': () => { const X = engine('apps/split-bill/engine.js', { EDU: FAKE }).SPLIT, r = X.tipCalc(8450, 18, 4, false); return { bill: X.rs(8450), tip: X.rs(r.tip), total: X.rs(r.total), each: X.rs(r.each) }; },
  'sip-calculator': () => { const F = engine('apps/emi-savings-calculator/engine.js').FINCALC, v = r => F.sip({ amt: 5000, ret: r, yrs: 10, step: 0, lump: 0, inf: 0 }), rs = x => '₹' + Math.round(x).toLocaleString('en-IN'), k = x => Math.round(x / 1000) * 1000; return { inv: rs(v(8).invested), v8: rs(k(v(8).value)), v12: rs(k(v(12).value)), diff: rs(k(v(12).value) - k(v(8).value)) }; },
  'aadhaar-pan-front-back-one-page': () => { const L = engine('apps/pdf-compress-convert/layout.js').PDFLAY, cm = v => (v / L.MM / 10).toFixed(1), s = L.two([{ w: 856, h: 540 }, { w: 856, h: 540 }], L.PAGE.a4, L.MARGIN.small, true, false).slots[0]; return { w: cm(s.w), h: cm(s.h) }; }
};
/* a page's texts with the numbers filled in; a placeholder that nothing fills is a mistake. An amount in Urdu stands apart, or the ₹ jumps behind the number */
function texts(id, l, world) {
  const p = BY_ID[id], S = k => wordsOf(p.app, world)(k, l), v = EX[id] ? EX[id](l, world, S) : {};
  const fill = x => (typeof x === 'string' ? x.replace(/\{(\w+)\}/g, (all, k) => { if (v[k] === undefined) throw new Error(`entries: ${l} ${id}: nothing for ${all}`); return l === 'ur' && /₹/.test(v[k]) ? '\u2066' + v[k] + '\u2069' : v[k]; }) : Array.isArray(x) ? x.map(fill) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, fill(y)])) : x);
  const t = textOf(id, l, world); if (!t) throw new Error(`entries: no texts for ${id} in ${l}`); return Object.assign(fill(t), { S });
}
const ui = (l, world) => textOf('ui', l, world);
/* a page as a tile: icon, name, line */
const tile = (p, l, world, href) => { const t = textOf(p.id, l, world); return `<a class="nav-tile" href="${href}" style="--cat: var(${p.color})"><span class="nt-ic" aria-hidden="true">${p.icon}</span><span class="nt-tx"><b>${esc(t.name)}</b><span>${esc(t.line)}</span></span></a>`; };
/* text for the page: a sum such as "4 : 300 = 6 : ?" stays on one line */
const tx = x => esc(x).replace(/([\d?]) ([:×÷=+]) (?=[\d?])/g, '$1&nbsp;$2&nbsp;');
/* the other pages that fit best: of the same topics first */
const others = (p, world) => pagesOf(world).filter(x => x !== p).map((x, i) => [x.topics.filter(t => p.topics.includes(t)).length + (x.app === p.app ? 1 : 0), i, x]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 4).map(x => x[2]);

function body(id, l, o) {
  const p = BY_ID[id], t = texts(id, l, o.world), u = ui(l, o.world), w = widget(id, { S: t.S, w: t.w || {}, l, world: o.world });
  const html = `<section class="card en-tool" data-entry="${id}" aria-labelledby="en-h">
      <h2 id="en-h">${esc(t.tool_h)}</h2>
      ${w.html}
    </section>
    <div class="en-full no-print"><a class="btn btn-primary" id="en-go" href="${o.apps}${p.app}/#${p.part}">${esc(t.go)} <span aria-hidden="true" class="arrow">→</span></a><p>${esc(t.goline)}</p></div>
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
