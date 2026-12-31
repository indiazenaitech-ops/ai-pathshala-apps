#!/usr/bin/env node
/* The festival dates page in 12 languages: calendar-2027/festivals/ and <lang>/calendar-2027/festivals/ (part of tools/build_all.js, after build_calendar.js).
 * One page with a section and an address (#holi, #diwali ...) for each festival: a page of its own for each would say too little.
 * Days and texts: tools/festivals.js; days left: calendar-2027/festivals.js; look: shared/chart.css (.fe-...). Generated files: never edit by hand. */
'use strict';
const F = require('./festivals'), C = require('./calendar'), B = require('./site_blocks'), P = require('./page_shell'), FO = require('./forms'), Y = require('./speeches');
const { SITE, LANGS, esc, brandOf } = B, bySlug = Object.fromEntries(B.load('catalog.js', 'EDU_CATALOG').map(a => [a.slug, a]));
const tokens = s => [...s.matchAll(/\{[^}]+\}/g)].map(x => x[0]);
{ const bad = [], en = F.T.en;
  for (const l of LANGS) { const X = F.T[l]; if (!X) { bad.push(l + ' is missing'); continue; }
    for (const k of Object.keys(en)) if (!X[k] || (Array.isArray(en[k]) && X[k].length !== en[k].length)) bad.push(l + '.' + k);
    for (const k of Object.keys(en.say)) if (!X.say[k]) bad.push(`${l}.say.${k}`); else if (l !== 'ta' && l !== 'ml' && tokens(X.say[k]).some(x => !en.say[k].includes(x))) bad.push(`${l}.say.${k}: another date than in English`); }
  if (bad.length) { console.error('festivals: ' + bad.slice(0, 20).join(', ')); process.exit(1); } }

function page(l) {
  const { T, list, S } = F.data(l), L = B.langLinks(F.DIR + F.ID + '/'), url = L.url(l), up = l === 'en' ? '../../' : '../../../', root = up + (l === 'en' ? '' : l + '/'), home = SITE + (l === 'en' ? '' : l + '/'), cal = C.T[l].name;
  const ld = P.ld({ l, url, title: T.title, desc: T.desc, type: 'WebPage', crumbs: [[brandOf[l], home], [cal, B.langLinks(F.DIR).url(l)], [T.name, url]], more: {} });
  const left = (a, b) => `<span class="fe-left" data-day="${a}"${b ? ` data-till="${b}"` : ''}></span>`, chip = k => `<li class="fe-${k}">${esc(T[k][0])}</li>`;
  const speech = x => Y.IDS.includes(x.slug + '-speech') ? `\n        <p><a href="../../speeches/${x.slug}-speech/">${esc(Y.name(Y.PAGES.find(p => p.id === x.slug + '-speech'), l))}</a></p>` : '';
  /* people in India also type the question in Hindi with English letters: one line of it on the English page */
  const latin = x => l === 'en' ? `\n        <p class="fe-latin" lang="hi-Latn">${esc(`${x.plain.replace(' and ', ' aur ')} ${F.YEAR} ${x.fix ? 'kis din' : 'kab'} ${x.pair ? 'hain' : 'hai'}? ${x.latin}.`)}</p>` : '';
  const one = x => `<section class="fe-day" id="${x.slug}" data-day="${x.till || x.date}">
        <h2><span aria-hidden="true">${x.icon}</span> ${esc(x.head)}</h2>
        <p class="fe-date"><time datetime="${x.date}">${esc(x.when)}</time> ${left(x.date, x.till)}</p>${x.here ? `
        <p class="fe-date fe-here"><b>${esc(x.here.where)}:</b> <time datetime="${x.here.date}">${esc(x.here.when)}</time> ${left(x.here.date)}</p>` : ''}
        <p>${esc(x.text)}</p>${latin(x)}${speech(x)}
        <ul class="fe-marks">${x.marks.map(chip).join('')}</ul>
      </section>`;
  return P.shell({ l, url, L, up, root, by: 'build_festivals.js', title: T.title, desc: T.desc, og: `${SITE}${F.DIR}files/year-${l}.jpg`, ld,
    conf: { id: F.ID, dir: F.DIR, lang: l, s: { wa_hub: T.title + ' {url}', fe_today: T.today, fe_tom: T.tom, fe_in: T.in, fe_yes: T.yes, fe_ago: T.ago } }, color: '--c2', cls: 'chart-page fe-page',
    css: ['edu.css', 'hub.css', 'chart.css'], js: ['edu.js', 'hub.js', `/${F.DIR}festivals.js`], icon: '🪔', crumbs: [[cal, '../'], [T.name]], h1: T.h1, intro: T.intro, act: '', langs: LANGS,
    body: `<p class="ch-note">${esc(S.src)}${T.warn ? ' ' + esc(T.warn) : ''}</p>
    <div class="fe-next no-print" id="fe-next" data-h="${esc(T.next)}"></div>
    <nav class="fe-jump no-print" aria-labelledby="fe-jump-h">
      <h2 class="hub-h" id="fe-jump-h">${esc(T.jump)}</h2>
      <ul>${list.map(x => `<li><a href="#${x.slug}"><b>${esc(x.plain)}</b> <span>${esc(x.short)}</span></a></li>`).join('')}</ul>
    </nav>
    <div class="fe-list">
      ${list.map(one).join('\n      ')}
    </div>
    <section class="fe-help" aria-labelledby="fe-help-h">
      <h2 class="hub-h" id="fe-help-h">${esc(T.lab)}</h2>
      <dl>${['g', 'r', 'st', 'moon'].map(k => `<div><dt class="fe-${k}">${esc(T[k][0])}</dt><dd>${esc(T[k][1])}</dd></div>`).join('')}</dl>
      <p>${esc(T.row)} ${esc(S.bank)}</p>
      <p class="fe-all no-print">${esc(T.all)}<a class="btn" href="../"><span aria-hidden="true">🗓️</span> ${esc(cal)}</a></p>
    </section>
    <section class="ch-tools no-print" aria-labelledby="ch-tools-h">
      <h2 class="hub-h" id="ch-tools-h">${esc(FO.T[l].fill)}</h2>
      ${P.toolCards(C.APPS.map(s => bySlug[s]), l, up, a => `../../apps/${a.slug}/`)}
    </section>` });
}
let written = 0; for (const l of LANGS) written += P.put(F.pathOf(l) + 'index.html', page(l));
console.log(`festivals: ${LANGS.length} pages, ${F.DAYS.length} days (${written} changed)`);
