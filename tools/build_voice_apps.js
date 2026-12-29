#!/usr/bin/env node
/* The page about the apps that need no screen, in 12 languages: voice-apps/ and <lang>/voice-apps/ (part of tools/build_all.js). Texts: tools/voice_apps/ (start with index.js), look: shared/chart.css + shared/voice-apps.css.
 * A blind visitor reads it with a screen reader: plain headings, one link per app, no picture that says something. Generated files: never edit by hand. */
'use strict';
const path = require('path'), { pathToFileURL } = require('url'), V = require('./voice_apps'), B = require('./site_blocks'), P = require('./page_shell'), { SITE, LANGS, esc, brandOf } = B, REL = require('./seo-strings.json').common, bySlug = Object.fromEntries(B.load('catalog.js', 'EDU_CATALOG').map(a => [a.slug, a]));
const mod = f => import(pathToFileURL(path.join(B.ROOT, f)).href);
(async () => {
  const { KEEP, GAMES } = await mod('ai/js/vapps.js'), bad = [], W = {}; for (const l of LANGS) { if (!V.T[l]) bad.push('tools/voice_apps/' + l + '.json'); if (!P.has('ai/js/vapps/words/' + l + '.js')) bad.push('ai/js/vapps/words/' + l + '.js'); else W[l] = (await mod('ai/js/vapps/words/' + l + '.js')).default; const t = V.T[l]; if (t) for (const k in V.T.en) if (!t[k] || (Array.isArray(V.T.en[k]) && t[k].length !== V.T.en[k].length)) bad.push(l + '.' + k); }
  if (bad.length && !process.argv.includes('--draft')) { console.error('voice apps: missing ' + bad.join(', ')); process.exit(1); }
  let n = 0, written = 0; for (const l of LANGS) {
    const T = V.T[l], w = W[l]; if (!T || !w) continue; const L = B.langLinks(V.DIR), url = L.url(l), up = l === 'en' ? '../' : '../../', home = SITE + (l === 'en' ? '' : l + '/'), go = id => '../#voice' + (id ? '/' + id : ''), all = [...KEEP, ...GAMES];
    const ld = P.ld({ l, url, title: T.title, desc: T.desc, type: 'CollectionPage', crumbs: [[brandOf[l], home], [T.name, url]], more: { accessModeSufficient: ['auditory', 'textual'], mainEntity: { '@type': 'ItemList', numberOfItems: all.length, itemListElement: all.map((id, i) => ({ '@type': 'ListItem', position: i + 1, name: w.name[id], url: home + '#voice/' + id })) } } });
    const list = (ids, h, k) => `<section class="va-sec" aria-labelledby="va-${k}"><h2 class="hub-h" id="va-${k}">${esc(h)}</h2>
      <ul class="va-list">${ids.map(id => `<li class="card"><h3>${esc(w.name[id])}</h3><p>${esc(w.how[id])}</p><p class="va-go no-print"><a class="btn" href="${go(id)}">${esc(T.open.replace('{name}', w.name[id]))}</a></p></li>`).join('\n      ')}</ul></section>`;
    const body = `<section class="card va-how" aria-labelledby="va-how"><h2 id="va-how">${esc(T.how_h)}</h2><ol>${T.how.map(x => `<li>${esc(x)}</li>`).join('')}</ol></section>
    ${list(KEEP, T.day, 'day')}
    ${list(GAMES, T.games, 'games')}
    <section class="va-sec va-faq" aria-labelledby="va-faq"><h2 class="hub-h" id="va-faq">${esc(T.faq_h)}</h2>${T.faq.map(([q, a]) => `<div class="card"><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join('')}</section>
    <section class="ch-tools no-print" aria-labelledby="ch-tools-h"><h2 class="hub-h" id="ch-tools-h">${esc(REL[l].rel_title)}</h2>${P.toolCards(V.APPS.slice(0, 6).map(s => bySlug[s]).filter(Boolean), l, up, a => `../apps/${a.slug}/`)}</section>`;
    written += P.put(V.pathOf(l) + 'index.html', P.shell({ l, url, L, up, root: '../', by: 'build_voice_apps.js', title: T.title, desc: T.desc, og: `${SITE}shared/img/og-ai-${l}.png`, ld, conf: { id: '', dir: V.DIR, lang: l, s: { wa_hub: T.title + ' {url}' } }, color: '--c2', cls: 'chart-page va-page', css: ['edu.css', 'hub.css', 'chart.css', 'voice-apps.css'], js: ['edu.js', 'hub.js'], icon: '🎙️', crumbs: [[T.name]], intro: T.intro, act: `<p class="ch-act no-print"><a class="btn btn-primary" href="${go('')}"><span aria-hidden="true">🎙️</span> ${esc(T.start)}</a></p>`, langs: LANGS, body })); n++;
  }
  console.log(`voice apps: ${n} pages (${written} changed)`);
})().catch(e => { console.error(e); process.exit(1); });
