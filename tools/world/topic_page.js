/* One topic page of toolsforeveryone.ai (free/<id>/): the tools of a topic as plain links with their descriptions, three questions with answers, related topics. Texts: topics.js. Called by tools/build_world_site.js; o: what that script already has.
   The layout is the one of our own topic pages (shared/hub.css, shared/hub.js: search in the list, moving drawings on the tiles). */
'use strict';
const W = require('./index'), H = require('../hubs'), B = require('../site_blocks'), SEO = require('../seo'), { esc, json } = B;
const BY = Object.fromEntries(W.TOPICS.map(t => [t.id, t])), hub = t => H.BY_ID[t.id] || {}, icon = t => t.icon || hub(t).icon, color = t => t.color || hub(t).color, img = t => (t.img || 'hub3d/' + t.id) + '.webp';
/* the tools on a page, in order: picked by hand, or the category's own and then the added ones */
function toolsOf(t, list) { const by = new Map(list.map(a => [a.slug, a])), h = hub(t); if (t.all) return list; const own = t.pick ? [] : list.filter(a => a.category === h.cat).map(a => a.slug), all = own.concat(t.pick || t.also || []);
  const odd = all.filter((s, i) => !by.has(s) || all.indexOf(s) !== i); if (odd.length) throw new Error('tools/world/topics.js: ' + t.id + ': not on this site, or twice: ' + odd.join(', ')); return all.map(s => by.get(s)); }
/* the topic page of a category, and every topic page a tool stands on (its category's first) */
const ofCat = c => W.TOPICS.find(t => hub(t).kind === 'cat' && hub(t).cat === c);
const topicsOf = (a, list) => { const first = ofCat(a.category); return [first, ...W.TOPICS.filter(t => t !== first && !t.all && toolsOf(t, list).some(x => x.slug === a.slug))]; };
const tile = (t, up, n) => `<a class="nav-tile" href="${up}free/${t.id}/" data-hub="${t.id}" style="--cat: var(${color(t)})"><span class="nt-ic nt-3d" aria-hidden="true" data-emoji="${icon(t)}"><img src="${up}shared/img/${img(t)}" alt="" width="96" height="96" loading="lazy" decoding="async"></span><span class="nt-tx"><b>${esc(t.name)}</b><span>${esc(t.line)}</span></span><span class="nt-n" aria-hidden="true">${n}</span></a>`;
function page(t, o) {
  const { list, names, descOf, robots, alternates, share } = o, up = '../../', items = toolsOf(t, list), n = items.length, about = B.roundCount(list.length) + '+', fill = s => s.replace(/\{n\}/g, about), url = W.URL + 'free/' + t.id + '/', title = fill(t.title), desc = fill(t.desc), intro = fill(t.intro);
  const card = a => `<li><a class="hub-app art" data-cat="${a.category}" data-art="${a.slug}" href="${up}apps/${a.slug}/" data-k="${esc((a.title.en + ' ' + W.tagsOf(a).join(' ') + ' ' + a.slug).toLowerCase())}">${B.ic3d(a, up, 'ic')}<span class="tx"><b>${esc(names[a.slug])}</b><span>${esc(descOf(a))}</span></span><span class="go" aria-hidden="true">→</span></a></li>`;
  const ul = as => `<ul class="hub-apps">\n        ${as.map(card).join('\n        ')}\n      </ul>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', '@id': url + '#page', url, name: title, description: desc, inLanguage: 'en', isAccessibleForFree: true, isPartOf: { '@type': 'WebSite', '@id': W.URL + '#website', url: W.URL, name: W.FULL }, publisher: { '@type': 'Organization', name: W.FULL, url: W.URL },
      mainEntity: { '@type': 'ItemList', numberOfItems: n, itemListElement: items.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: names[a.slug], url: W.URL + 'apps/' + a.slug + '/' })) } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: W.NAME, item: W.URL }, { '@type': 'ListItem', position: 2, name: t.name, item: url }] }] };
  const groups = t.all ? W.CATS.map(c => [ofCat(c), list.filter(a => a.category === c)]).filter(x => x[1].length) : null;
  const body = groups ? `<nav class="hub-jump no-print" aria-label="Topics">${groups.map(([g, as]) => `<a class="chip" href="#c-${g.id}">${icon(g)} ${esc(g.name)} <span class="tiny">${as.length}</span></a>`).join(' ')}</nav>\n    ` + groups.map(([g, as]) => `<section class="hub-group" id="c-${g.id}" style="--cat: var(${color(g)})">
      <h2><span aria-hidden="true">${icon(g)}</span> <a href="../${g.id}/">${esc(g.name)}</a> <span class="hub-count">${as.length}</span></h2>
      ${ul(as)}
    </section>`).join('\n    ') : `<section aria-labelledby="hub-list-h">
      <h2 class="hub-h" id="hub-list-h">${n} free tools</h2>
      ${ul(items)}
    </section>`;
  const more = t.all ? W.TOPICS.filter(x => !x.all && hub(x).kind !== 'cat') : t.more.map(id => BY[id]);
  const qa = t.qa.length ? `<section class="edu-about hub-qa" aria-labelledby="hub-qa-h">
      <h2 id="hub-qa-h">Questions people ask</h2>
      <div class="edu-about-faq">
${t.qa.map(([q, a]) => `        <div><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join('\n')}
      </div>
    </section>` : '';
  const conf = { id: t.id, nav: 'world', s: { none: 'No tool in this list matches your search.', tools_n: '{n} free tools', wa_hub: title + ' {url}' } };
  return `<!doctype html>
${SEO.htmlTag('en', { cat: hub(t).kind === 'cat' ? hub(t).cat : '' }).replace(/>$/, ' data-region="US" data-own>')}
<head>
  ${SEO.THEME}
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <!-- generated by tools/build_world_site.js: do not edit -->
  <meta name="description" content="${esc(desc)}">
  <meta name="edu-title-lang" content="en">
  <link rel="canonical" href="${url}">
  ${(hub(t).id ? alternates('free/' + t.id + '/') : []).concat(`<meta name="robots" content="${robots}">`, share(url, title, desc)).join('\n  ')}
  <link rel="icon" href="${up}shared/img/icon-32.png">
  <link rel="apple-touch-icon" href="${up}shared/img/icon-192.png">
  <link rel="manifest" href="${up}manifest.webmanifest">
  <meta name="theme-color" content="#0b4f5c">
  <link rel="stylesheet" href="${up}shared/edu.css">
  <link rel="stylesheet" href="${up}shared/hub.css">
  <style>body .edu-top .edu-top-in .edu-tools { margin-inline-start: auto; } .edu-about.hub-qa { margin: 26px 0 0; padding-inline: 0; max-width: none; } .hub-qa h2 { font-size: 1.12rem; margin: 0 0 10px; }</style>
  <script type="application/ld+json">${json(ld)}</script>
  <script>window.EDU_WORLD = {}; window.EDU_HUB = ${json(conf)};</script>
</head>
<body class="hub-page edu-site">
  <main id="app" class="edu-main" style="--cat: var(${color(t)})">
    <nav class="hub-crumbs" aria-label="${esc(W.NAME)}"><a href="${up}" id="hub-home">Home</a> <span aria-hidden="true">›</span> <span aria-current="page">${esc(t.name)}</span></nav>
    <header class="hub-head">
      <span class="hub-ic" aria-hidden="true">${icon(t)}</span>
      <div>
        <h1>${esc(title)}</h1>
        <p class="hub-intro">${esc(intro)}</p>
      </div>
    </header>
    <form class="hub-filter no-print" id="hub-filter" role="search"${n >= 10 ? '' : ' hidden'}>
      <span aria-hidden="true">🔍</span>
      <input type="search" id="hub-q" placeholder="Search in this list…" aria-label="Search in this list…" autocomplete="off" enterkeyhint="search">
      <span class="hub-filter-n" id="hub-n" aria-live="polite"></span>
    </form>
    ${body}
    <p class="muted center" id="hub-none" hidden>${esc(conf.s.none)}</p>
    ${require('./entry_page').onTopic(t)}
    ${qa}
    <section class="hub-more" aria-labelledby="hub-more-h">
      <h2 class="hub-h" id="hub-more-h">Browse more</h2>
      <div class="nav-tiles">
        ${more.map(x => tile(x, up, toolsOf(x, list).length)).join('\n        ')}
      </div>
    </section>
    ${t.all ? '' : `<p class="nav-all"><a class="btn btn-primary" href="../all-tools/">See all ${list.length} tools <span aria-hidden="true" class="arrow">→</span></a></p>`}
    <section class="card hub-safe" aria-labelledby="hub-safe-h">
      <h2 id="hub-safe-h">🔒 Free and private</h2>
      <p>Every tool here is free, with no sign-up and no ads. Your files and data stay on your own device, and most tools keep working without internet once opened. Choose your country on the start page, and money, numbers and dates follow it.</p>
    </section>
  </main>
  <script src="${up}shared/edu.js"></script>
  <script src="${up}shared/hub.js"></script>
</body>
</html>
`;
}
module.exports = { page, topicsOf, ofCat, toolsOf, img, icon };
