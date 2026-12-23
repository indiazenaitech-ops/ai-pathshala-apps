#!/usr/bin/env node
/* Printable charts: one static page per chart and language, plus one page with all charts.
 *   node tools/build_charts.js      writes charts/ and <lang>/charts/ (run after tools/build_catalog.js)
 * The whole chart is text on the page (people and search engines read it without a script or a download); the A4 PDF and
 * its picture are made by tools/charts_pdf.js and shown only when they exist. What is on a chart: tools/charts.js; words:
 * tools/chart-strings.js; look: shared/chart.css; tapping to hear: shared/chart.js; header and language switch:
 * shared/hub.js. Generated files: never edit by hand. */
'use strict';
const fs = require('fs'), path = require('path');
const C = require('./charts'), B = require('./site_blocks'), P = require('./page_shell'), PICS = require('./word-pics');
const { ROOT, SITE, LANGS, NATIVE, LOCALE, esc, json, brandOf } = B, T = C.T;
const apps = B.load('catalog.js', 'EDU_CATALOG'), bySlug = Object.fromEntries(apps.map(a => [a.slug, a]));

{ const bad = [];      /* the same texts in all 12 languages */
  for (const l of LANGS) { if (!T[l]) { bad.push(l + ' is missing'); continue; }
    for (const k of Object.keys(T.en)) if (!T[l][k] || (Array.isArray(T.en[k]) && T[l][k].filter(Boolean).length !== T.en[k].length)) bad.push(l + '.' + k);
    if (!/\{n\}/.test(T[l].of)) bad.push(l + '.of has no {n}');
    /* the navigation home has its own copy of the names (shared/home-strings.js) */
    if (B.hs(l, 'charts_h') !== T[l].crumb) bad.push(l + ': charts_h in home-strings.js differs from crumb');
    for (const c of C.CHARTS) if (c.home && B.hs(l, 'chart_' + c.id) !== C.name(c, l)) bad.push(l + ': chart_' + c.id + ' in home-strings.js differs'); }
  if (bad.length) { console.error('chart-strings.js: ' + bad.join(', ')); process.exit(1); } }

const say = (s, lang) => ` data-s="${esc(s)}"${lang ? ` data-l="${lang}"` : ''}`;
const en = (l, el, t) => `<small${el !== l ? ` lang="${el}"${l === 'ur' ? ' dir="ltr"' : ''}` : ''}>${esc(t)}</small>`;
const body = {
  n: l => `<ol class="ch-grid ch-num">\n${C.numbers(l).map(x => `<li${say(x.w)}><b>${x.n}</b>${x.d ? `<i>${x.d}</i>` : ''}<span>${esc(x.w)}</span>${en(l, x.el, x.e)}</li>`).join('\n')}\n</ol>`,
  t: l => { const all = Array.from({ length: 20 }, (_, i) => i + 1);
    return `<nav class="ch-jump no-print" aria-label="${esc(T[l].t[0])}">${all.map(n => `<a href="#t${n}">${n}</a>`).join('')}</nav>\n<div class="ch-tables">\n${all.map(n => `<section id="t${n}"><h2>${esc(T[l].of.replace('{n}', n))}</h2><ul dir="ltr">${all.slice(0, 10).map(k => `<li>${n} × ${k} = <b>${n * k}</b></li>`).join('')}</ul></section>`).join('\n')}\n</div>`; },
  w: (l, id, up) => C.words(id, l).map(g => `<section class="ch-sec">${g.h ? `<h2>${esc(g.h)} <span>${g.items.length}</span></h2>` : ''}\n<ul class="ch-grid ch-words${g.items[0].k ? ' ch-plain' : ''}">\n${g.items.map(x => `<li${say(x.w)}>${x.k ? `<i>${x.k}</i>` : x.p[0] === '#' ? `<i class="ch-sw" style="background: ${x.p}"></i>` : `<img src="${up}shared/img/words/${PICS.file(x.p)}.webp" width="128" height="128" alt="" loading="lazy" decoding="async">`}<b>${esc(x.w)}</b>${x.e || x.r ? `<small>${x.e ? `<span${x.el !== l ? ` lang="${x.el}"` : ''}${l === 'ur' ? ' dir="ltr"' : ''}>${esc(x.e)}</span>` : ''}${x.r ? ` <em>${esc(x.r)}</em>` : ''}</small>` : ''}</li>`).join('\n')}\n</ul></section>`).join('\n'),
  a: l => C.alphabet(l).map(g => `<section class="ch-sec">${g.h ? `<h2>${esc(g.h)} <span>${g.items.length}</span></h2>` : ''}\n<ul class="ch-grid ch-abc">\n${g.items.map(x => `<li${say(x.s)}><b>${esc(x.c)}</b>${x.e ? `<i aria-hidden="true">${x.e}</i>` : ''}<span>${esc(x.w)}</span></li>`).join('\n')}\n</ul></section>`).join('\n'),
  b: l => { const S = C.signs(l), la = S.dl !== l ? ` lang="${S.dl}"` : '';
    return `<div class="ch-signs${l === 'en' ? ' ch-en' : ''}" style="--n: ${S.head.length}; --m: ${l === 'ta' ? 4 : S.head.length > 13 ? 5 : S.head.length > 12 || S.head.length < 8 ? 7 : 6}">\n<ul class="ch-row ch-head"${la}>${S.head.map(h => `<li><b>${esc(h)}</b></li>`).join('')}</ul>\n${S.rows.map(r => `<ul class="ch-row"${la}>${r.cells.map(c => `<li${say(c.t, S.dl !== l ? S.dl : '')}><b>${esc(c.t)}</b>${c.r ? `<small lang="en">${esc(c.r)}</small>` : ''}</li>`).join('')}</ul>`).join('\n')}\n</div>`; }
};

function page(c, l) {
  const S = T[l], X = c && S[c.k], id = c ? c.id : '', L = B.langLinks('charts/' + (id ? id + '/' : ''));
  const url = L.url(l), up = (l === 'en' ? '../' : '../../') + (c ? '../' : ''), root = up + (l === 'en' ? '' : l + '/'), home = SITE + (l === 'en' ? '' : l + '/');
  const [title, desc, intro] = c ? X.slice(1) : [S.idx_title, S.idx_desc, S.idx_intro];
  const file = (x, ext) => `charts/pdf/${x.id}-${l}.${ext}`, pdf = c && P.has(file(c, 'pdf')) ? file(c, 'pdf') : '', pic = x => P.has(file(x, 'webp')) ? up + file(x, 'webp') : '';
  const og = c && P.has(file(c, 'jpg')) ? SITE + file(c, 'jpg') : SITE + 'shared/img/og-everyone-en.png';
  const ld = P.ld({ l, url, title, desc, type: c ? ['WebPage', 'LearningResource'] : 'CollectionPage', crumbs: [[brandOf[l], home], [S.crumb, home + 'charts/']].concat(c ? [[X[0], url]] : []),
    more: Object.assign(c ? { learningResourceType: 'Chart' } : { mainEntity: { '@type': 'ItemList', numberOfItems: C.CHARTS.length, itemListElement: C.CHARTS.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: C.name(x, l), url: SITE + C.pathOf(x.id, l) })) } },
      pdf ? { associatedMedia: { '@type': 'MediaObject', name: X[0] + ' (PDF)', contentUrl: SITE + pdf, encodingFormat: 'application/pdf' }, primaryImageOfPage: { '@type': 'ImageObject', contentUrl: SITE + file(c, 'webp'), width: 900, height: 1273 } } : {}) });
  const card = x => { const p = pic(x); return `<li><a class="ch-card" href="${c ? '../' : ''}${x.id}/">${p ? `<img src="${p}" width="900" height="1273" alt="" loading="lazy" decoding="async">` : `<span class="ch-ic" aria-hidden="true">${x.icon}</span>`}<b>${esc(C.name(x, l))}</b></a></li>`; };
  const dl = pdf ? `<a class="btn btn-primary " href="${up + pdf}" download><span aria-hidden="true">⬇</span> ${esc(S.dl)}</a>` : '';
  const tools = c ? c.tools.map(s => bySlug[s]).filter(Boolean) : [];
  const note = c && C.NOTE[l] && C.NOTE[l][c.k];
  return P.shell({ l, url, L, up, root, by: 'build_charts.js', title, desc, og, ld, conf: { id, dir: 'charts/', lang: l, s: { wa_hub: title + ' {url}' } }, color: c ? c.color : '--c6', cls: 'chart-page',
    css: ['edu.css', 'hub.css', 'chart.css'], js: ['edu.js', 'hub.js', 'chart.js'], icon: c ? c.icon : '🖨️', crumbs: c ? [[S.crumb, '../'], [X[0]]] : [[S.crumb]], intro, act: c ? `<p class="ch-act no-print">${dl}</p>` : '', langs: LANGS,
    body: c ? `${c.k === 't' ? '' : `<p class="ch-hear no-print" id="ch-hear" hidden><span aria-hidden="true">🔊</span> ${esc(S.hear)}</p>\n    `}${body[c.body](l, c.id, up)}${note ? `\n    <p class="ch-note">${esc(note)}</p>` : ''}
    ${pdf ? `<figure class="ch-pdf no-print"><a href="${up + pdf}" download><img src="${pic(c)}" width="900" height="1273" alt="${esc(X[0] + ' · ' + S.kicker)}" loading="lazy" decoding="async"></a><figcaption><b>${esc(X[0])}</b><span>${esc(S.kicker)}</span>${dl}</figcaption></figure>` : ''}
    ${tools.length ? `<section class="ch-tools no-print" aria-labelledby="ch-tools-h">
      <h2 class="hub-h" id="ch-tools-h">${esc(S.tools)}</h2>
      ${P.toolCards(tools, l, up, a => `../../apps/${a.slug}/`)}
    </section>` : ''}
    <section class="ch-more no-print" aria-labelledby="ch-more-h">
      <h2 class="hub-h" id="ch-more-h">${esc(S.more)}</h2>
      <ul class="ch-cards">${C.CHARTS.filter(x => x !== c).map(card).join('\n      ')}</ul>
    </section>` : `<ul class="ch-cards ch-all">${C.CHARTS.map(card).join('\n      ')}</ul>` });
}

let pages = 0, written = 0;
for (const l of LANGS) for (const c of [null, ...C.CHARTS]) { written += P.put(C.pathOf(c && c.id, l) + 'index.html', page(c, l)); pages++; }
console.log(`charts: ${pages} pages (${written} changed): ${C.CHARTS.length} charts x ${LANGS.length} languages, ${C.CHARTS.reduce((n, c) => n + LANGS.filter(l => P.has(`charts/pdf/${c.id}-${l}.pdf`)).length, 0)} PDFs`);
