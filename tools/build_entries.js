#!/usr/bin/env node
/* Pages for one question each on apnipathshala.ai: quick/<id>/ and <lang>/quick/<id>/, and the list quick/ (part of tools/build_all.js). What they are and how to add one: tools/entries/index.js; the same pages of toolsforeveryone.ai: tools/build_world_site.js.
 * Generated files: never edit by hand. --check: only say what is missing or too long. */
'use strict';
const E = require('./entries'), PG = require('./entries/page'), B = require('./site_blocks'), H = require('./hubs'), P = require('./page_shell'), { SITE, LANGS, brandOf } = B, bad = [];
const chars = s => [...s].length;
/* every language has every text, in the same shape; a title fits into a search result */
const shape = x => (typeof x === 'string' ? 's' : Array.isArray(x) ? '[' + x.map(shape) + ']' : '{' + Object.keys(x).sort().map(k => k + shape(x[k])) + '}');
for (const l of LANGS) for (const id of ['ui', ...E.pagesOf(false).map(p => p.id)]) {
  const t = (E.T[l] || {})[id], en = E.T.en[id]; if (!t) { bad.push(`${l}: no texts for ${id}`); continue; }
  if (shape(t) !== shape(en)) bad.push(`${l} ${id}: not the same parts as in English`);
  if (chars(t.title) > 60) bad.push(`${l} ${id}: title has ${chars(t.title)} letters (60)`); if (chars(t.desc) > 155) bad.push(`${l} ${id}: description has ${chars(t.desc)} letters (155)`);
}
if (bad.length && !process.argv.includes('--draft')) { console.error('entries:\n  ' + bad.join('\n  ')); process.exit(1); }
if (process.argv.includes('--check')) { console.log('entries: texts complete'); process.exit(0); }
let n = 0, written = 0;
for (const l of LANGS) for (const p of [null, ...E.pagesOf(false)]) {
  const id = p ? p.id : ''; if (!(E.T[l] || {})[id || 'ui']) continue;
  const L = B.langLinks(E.DIR + (id ? id + '/' : '')), url = L.url(l), up = (l === 'en' ? '../' : '../../') + (id ? '../' : ''), root = id ? '../../' : '../', home = SITE + (l === 'en' ? '' : l + '/'), u = PG.ui(l), list = [u.name, home + E.DIR];
  const b = p && PG.body(id, l, { world: false, apps: root + 'apps/', url, topics: p.topics.filter(t => H.BY_ID[t]).map(t => [B.hubName(H.BY_ID[t], l), root + 'free/' + t + '/']) }), t = p ? b.t : u;
  const ld = P.ld({ l, url, title: t.title, desc: t.desc, type: p ? 'WebPage' : 'CollectionPage', crumbs: [[brandOf[l], home], ...(p ? [list, [t.name, url]] : [list])], more: p ? {} : { mainEntity: { '@type': 'ItemList', numberOfItems: E.pagesOf(false).length, itemListElement: E.pagesOf(false).map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: E.T[l][x.id].name, url: home + E.DIR + x.id + '/' })) } } });
  if (p) ld['@graph'].push(b.faq);
  written += P.put(E.pathOf(id, l) + 'index.html', P.shell({ l, url, L, up, root, by: 'build_entries.js', title: t.title, desc: t.desc, og: SITE + 'shared/img/og-everyone-en.png', ld, conf: { id, dir: E.DIR, lang: l, s: Object.assign({ wa_hub: t.title + ' {url}' }, p ? b.s : {}), c: p ? b.c : undefined }, color: p ? p.color : '--c3', cls: 'en-page',
    css: ['edu.css', 'hub.css', 'entries.css'], js: PG.scripts(id), icon: p ? p.icon : '⚡', crumbs: p ? [[u.name, '../'], [t.name]] : [[u.name]], h1: t.h1, intro: t.intro, act: '', body: p ? b.html : PG.listBody(l, false), langs: LANGS }));
  n++;
}
console.log(`entries: ${n} pages (${written} changed)` + (bad.length ? `, DRAFT: ${bad.length} texts missing` : ''));
