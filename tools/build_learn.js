#!/usr/bin/env node
/* "Learn a language" pages: 132 pairs (every language through every other one) and one page with all languages for each language.
 *   node tools/build_learn.js      writes learn/ and <lang>/learn/ (run after tools/build_catalog.js)
 * All 456 lines are text on the page; the PDF and its picture are made by tools/learn_pdf.js and shown only when they exist.
 * Data: tools/learn.js; words: tools/learn-strings.js; frame: tools/page_shell.js; look: shared/learn.css; tapping to hear:
 * shared/chart.js; header and language switch: shared/hub.js. Generated files: never edit by hand. */
'use strict';
const D = require('./learn'), B = require('./site_blocks'), P = require('./page_shell');
const { SITE, LANGS, NATIVE, esc, brandOf } = B, T = D.T, CH = require('./chart-strings');
const apps = B.load('catalog.js', 'EDU_CATALOG'), bySlug = Object.fromEntries(apps.map(a => [a.slug, a]));
/* one letter of each script, as the picture of the language */
const LETTER = { en: 'A', hi: 'अ', bn: 'অ', mr: 'ळ', gu: 'અ', pa: 'ੳ', or: 'ଅ', ta: 'அ', te: 'అ', kn: 'ಅ', ml: 'അ', ur: 'ا' };
const COLOR = { en: '--c1', hi: '--c2', bn: '--c3', mr: '--c4', gu: '--c5', pa: '--c6', or: '--c1', ta: '--c2', te: '--c3', kn: '--c4', ml: '--c5', ur: '--c6' };

{ const bad = [], len = s => Array.from(s).length;      /* the same texts in all 12 languages, none too long for a search result */
  for (const l of LANGS) for (const k of Object.keys(T.en)) if (!T[l] || (!T[l][k] && !(l === 'en' && k === 'e')) || (Array.isArray(T.en[k]) && T[l][k].length !== 3)) bad.push(l + '.' + k);
  if (!bad.length) for (const l of LANGS) for (const x of [null, ...D.targets(l)]) { const [t, d] = D.text(l, x); if (len(t) > 62 || len(d) > 172 || /undefined|[{}]/.test(D.text(l, x).join(''))) bad.push(`${l}/${x}: ${len(t)} and ${len(d)} letters`); }
  for (const l of LANGS) if (B.hs(l, 'learn_h') !== T[l].crumb || B.hs(l, 'learn_top') !== D.card(l, D.targets(l)[0])) bad.push(l + ': learn_h or learn_top in shared/home-strings.js differs');
  if (bad.length) { console.error('learn-strings.js: ' + bad.join(', ')); process.exit(1); } }

/* every page has a sister in the other languages, except in the language it teaches: that link goes to the page with all languages */
function links(x) {
  const L = B.langLinks('learn/' + (x ? D.SLUG[x] + '/' : '')); if (!x) return L;
  const url = l => SITE + D.pathOf(l, l === x ? null : x), own = LANGS.filter(l => l !== x);
  return { url, map: Object.fromEntries(LANGS.map(l => [l, url(l)])), tags: own.map(l => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`).concat(`<link rel="alternate" hreflang="x-default" href="${url(own[0])}">`) };
}
const tile = (l, x, pre) => `<li><a class="ln-card" href="${pre}${D.SLUG[x]}/" style="--cat: var(${COLOR[x]})"><b class="ln-l" lang="${x}" aria-hidden="true">${LETTER[x]}</b><span><b>${esc(D.card(l, x))}</b><small lang="${x}" dir="auto">${NATIVE[x]}</small></span></a></li>`;

function page(l, x) {
  const S = T[l], L = links(x), url = L.url(l), up = (l === 'en' ? '../' : '../../') + (x ? '../' : ''), root = up + (l === 'en' ? '' : l + '/'), home = SITE + (l === 'en' ? '' : l + '/');
  const [title, desc, intro] = D.text(l, x), list = D.targets(l), name = x && D.card(l, x);
  const file = ext => `learn/pdf/${D.SLUG[x]}-through-${D.SLUG[l]}.${ext}`, pdf = x && P.has(file('pdf')) ? file('pdf') : '', kick = D.fill(S.kick, l);
  const og = x && P.has(file('jpg')) ? SITE + file('jpg') : SITE + 'shared/img/og-everyone-en.png';
  const ld = P.ld({ l, url, title, desc, type: x ? ['WebPage', 'LearningResource'] : 'CollectionPage', crumbs: [[brandOf[l], home], [S.crumb, home + 'learn/']].concat(x ? [[name, url]] : []),
    more: x ? Object.assign({ learningResourceType: 'Phrasebook', about: { '@type': 'Language', name: D.name('en', x), alternateName: x } }, pdf ? { associatedMedia: { '@type': 'MediaObject', name: title.replace(/ \(PDF\)$/, '') + ' (PDF)', contentUrl: SITE + pdf, encodingFormat: 'application/pdf' } } : {})
      : { mainEntity: { '@type': 'ItemList', numberOfItems: list.length, itemListElement: list.map((y, i) => ({ '@type': 'ListItem', position: i + 1, name: D.card(l, y), url: SITE + D.pathOf(l, y) })) } } });
  const dl = pdf ? `<a class="btn btn-primary" href="${up + pdf}" download><span aria-hidden="true">⬇</span> ${esc(CH[l].dl)}</a>` : '';
  const groups = x ? D.topics(l, x) : [], tools = D.APPS.map(s => bySlug[s]).filter(Boolean);
  let first = true;
  const row = r => { const s = first ? ` data-l="${x}"` : ''; first = false;
    return `<li data-s${s}><span>${esc(r.m)}</span><span class="ln-w"><b lang="${x}" dir="auto">${esc(r.t)}</b>${r.r ? `<br><i lang="${x}-Latn" dir="ltr">${esc(r.r)}</i>` : ''}</span></li>`; };
  return P.shell({ l, url, L, up, root, by: 'build_learn.js', title, desc, og, ld, conf: { id: x ? D.SLUG[x] : '', dir: 'learn/', lang: l, none: x || '', s: { wa_hub: title + ' {url}' } }, color: x ? COLOR[x] : '--c2', cls: 'chart-page learn-page',
    css: ['edu.css', 'hub.css', 'chart.css', 'learn.css'], js: ['edu.js', 'hub.js', 'chart.js'], icon: x ? `<span lang="${x}">${LETTER[x]}</span>` : '🗣️', crumbs: x ? [[S.crumb, '../'], [name]] : [[S.crumb]], h1: title.replace(/ \(PDF\)$/, ''), intro, act: x ? `<p class="ch-act no-print">${dl}</p>` : '', langs: LANGS.filter(y => y !== x),
    body: x ? `<nav class="ln-jump no-print" aria-label="${esc(S.jump)}">${groups.map(g => `<a href="#${g.id}"><span aria-hidden="true">${g.icon}</span> ${esc(g.h)}</a>`).join('')}</nav>
    <p class="ch-hear no-print" id="ch-hear" hidden><span aria-hidden="true">🔊</span> ${esc(CH[l].hear)}</p>
    <div class="ln-topics">
${groups.map(g => `<section id="${g.id}"><h2><span aria-hidden="true">${g.icon}</span> ${esc(g.h)}</h2>\n<ul>\n${g.rows.map(row).join('\n')}\n</ul></section>`).join('\n')}
    </div>
    ${pdf ? `<figure class="ch-pdf no-print"><a href="${up + pdf}" download><img src="${up + file('webp')}" width="600" height="849" alt="${esc(name + ' · ' + kick)}" loading="lazy" decoding="async"></a><figcaption><b>${esc(name)}</b><span>${esc(kick)}</span>${dl}</figcaption></figure>` : ''}
    <section class="ch-tools no-print" aria-labelledby="ln-tools-h">
      <h2 class="hub-h" id="ln-tools-h">${esc(S.play)}</h2>
      ${P.toolCards(tools, l, up, a => `../../apps/${a.slug}/`)}
    </section>
    <section class="ch-more no-print" aria-labelledby="ln-more-h">
      <h2 class="hub-h" id="ln-more-h"><a href="../">${esc(S.more)}</a></h2>
      <ul class="ln-cards">${list.filter(y => y !== x).map(y => tile(l, y, '../')).join('\n      ')}</ul>
    </section>` : `<ul class="ln-cards ln-all">${list.map(y => tile(l, y, '')).join('\n      ')}</ul>
    <section class="ch-tools no-print" aria-labelledby="ln-tools-h">
      <h2 class="hub-h" id="ln-tools-h">${esc(S.play)}</h2>
      ${P.toolCards(tools, l, up, a => `../apps/${a.slug}/`)}
    </section>` });
}

let pages = 0, written = 0, pdfs = 0;
for (const l of LANGS) for (const x of [null, ...D.targets(l)]) { written += P.put(D.pathOf(l, x) + 'index.html', page(l, x)); pages++; if (x && P.has(`learn/pdf/${D.SLUG[x]}-through-${D.SLUG[l]}.pdf`)) pdfs++; }
console.log(`learn: ${pages} pages (${written} changed), ${D.N} lines each, ${pdfs} PDFs`);
