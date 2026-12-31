#!/usr/bin/env node
/* The world version at its own address (toolsforeveryone.ai): writes the whole second site, ready to publish, into _world_site/ (not kept in this repository).
 *   node tools/build_world_site.js [--out <folder>]
 * One source, two sites: the tools are the same files as ours, and so is the talking start page (tools/world/start.js, own.mjs). What is different there: English only; amounts in US dollars until a visitor chooses a country; no sign-in and none of the tools that need one
 * (LESS in tools/world/index.js); no Google Fonts (Bunny Fonts, the same fonts from the EU); its own name, icon, privacy page, terms and about page. Texts: tools/world/index.js and pages.js, icon: tools/world/icon.js.
 * Run tools/build_all.js first. Check: node tools/tests/_world_site.check.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), W = require('./world'), PAGES = require('./world/pages'), TP = require('./world/topic_page'), EN = require('./entries'), EP = require('./world/entry_page'), B = require('./site_blocks'), H = require('./hubs'), SEO = require('./seo'), { apps } = require('./build_world'), { start, art } = require('./world/start'), { BY } = require('./world/regions'), { esc, json, ROOT, SITE } = B;
const OUT = path.resolve(process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : path.join(ROOT, '_world_site')), HOST = new URL(W.URL).host, LANGS = ['hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'];
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), robots = W.OPEN ? 'index, follow, max-image-preview:large' : 'noindex, nofollow', list = apps.filter(a => !W.LESS.includes(a.slug)), have = new Set(list.map(a => a.slug));
const TEXT = /\.(js|html|css|json|svg|txt|webmanifest|md)$/, seen = new Set(); let written = 0;
function put(rel, data) { const f = path.join(OUT, rel), buf = Buffer.isBuffer(data) ? data : Buffer.from(data); seen.add(rel.replace(/\\/g, '/')); let old = null; try { old = fs.readFileSync(f); } catch (e) { } if (old && old.equals(buf)) return; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, buf); written++; }
/* our name, address and fonts in the tools' own files */
const FONTS = s => s.replace(/https:\/\/fonts\.googleapis\.com\//g, 'https://fonts.bunny.net/').replace(/https:\/\/fonts\.gstatic\.com/g, 'https://fonts.bunny.net');
const own = s => FONTS(s).replace(/https:\/\/apnipathshala\.ai\//g, W.URL).replace(/apnipathshala\.ai/g, HOST).replace(/AI Pathshala/g, W.NAME).replace(/yourshop\.in\/diwali-offer/g, 'example.com/winter-sale')
  .replace(/((?:\.\.\/)+)(?:apps\/)?([a-z0-9-]+)\/(?:index\.html)?(?=["'])/g, (m, up, s) => W.INDIA.has(s) || W.LESS.includes(s) ? SITE + 'apps/' + s + '/' : m);

/* ---- the shared script, told where it stands. The same script fills the static texts here, so page and script say the same ---- */
const us = BY.US, USUAL = { c: us.c, n: us.n, cur: us.cur, s: us.s, d: us.d, tag: us.tag, tel: us.tel, k: us.k, p: us.p };
const edu = FONTS(read('shared/edu.js')); if (edu.split('  var OWN = null;').length !== 2) throw new Error('shared/edu.js: "var OWN = null;" is not there once');
const EDUJS = edu.replace('  var OWN = null;', () => `  var OWN = ${json({ url: W.URL, usual: USUAL })};`);
function texts(slug) {
  const no = () => { }, el = { setAttribute: no, getAttribute: () => null, hasAttribute: () => true, removeAttribute: no, style: { setProperty: no }, appendChild: no, classList: { add: no } };
  const sb = { document: { currentScript: null, documentElement: el, createElement: () => el, addEventListener: no, head: el, body: el, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null }, navigator: { languages: ['en'] },
    location: { search: '', href: W.URL + 'apps/' + slug + '/', pathname: '/apps/' + slug + '/', protocol: 'https:', hostname: HOST }, localStorage: { getItem: () => null, setItem: no, removeItem: no }, URLSearchParams, console: { log: no, warn: no, error: no } };
  sb.window = sb.self = sb; vm.runInNewContext(own(read(`apps/${slug}/strings.js`)), sb); vm.runInNewContext(EDUJS, sb); return sb.EDU;
}

/* ---- the tools ---- */
const names = {}, E = {}; for (const a of list) { E[a.slug] = texts(a.slug); names[a.slug] = E[a.slug].has('app_title') ? E[a.slug].t('app_title') : a.title.en; }
const descOf = a => { const d = own(W.DESC[a.slug] || a.desc.en); if (/₹|\bUPI\b|\bGST\b|\blakh|\bcrore/i.test(d)) console.warn('  still Indian: ' + a.slug + ': ' + d); return d; };
const last = {}; for (const m of read('sitemap.xml').matchAll(/<loc>https:\/\/apnipathshala\.ai\/apps\/([a-z0-9-]+)\/<\/loc><lastmod>([\d-]+)/g)) last[m[1]] = m[2];
function titleOf(a) { const c = W.TITLES[a.slug]; if (!c) throw new Error('tools/world/titles.js: no search title for ' + a.slug); const full = `${c} | ${W.NAME}`; return Array.from(full).length <= SEO.MAX_TITLE ? full : c; }
/* which page is meant for whom: ours for India (English) and the 11 languages, this one for English everywhere else. Our pages carry the same list (langLinks in build_lang_pages.js, inject_og.js) once OPEN is true. A page that only this site has names nobody. */
const alternates = p => W.OPEN && W.twin(p) ? [`<link rel="alternate" hreflang="en" href="${W.URL + p}">`, `<link rel="alternate" hreflang="x-default" href="${W.URL + p}">`, `<link rel="alternate" hreflang="en-IN" href="${SITE + p}">`, ...LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${SITE + l + '/' + p}">`)] : [];
const share = (u, t, d) => [`<meta property="og:type" content="website">`, `<meta property="og:site_name" content="${esc(W.FULL)}">`, `<meta property="og:url" content="${u}">`, `<meta property="og:title" content="${esc(t)}">`, `<meta property="og:description" content="${esc(d)}">`, `<meta property="og:image" content="${W.URL}shared/img/og.png">`, `<meta name="twitter:card" content="summary_large_image">`];
/* parts only for India (data-in) are never shown here: their words and the addresses of their links go, so that no search engine reads them; the elements stay, because the tool's script may look for them */
function noIndia(h) {
  const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i, ANY = () => /<(\/?)([a-z][\w-]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi, re = ANY(); let out = '', from = 0, m;
  while ((m = re.exec(h))) {
    if (/^(script|style)$/i.test(m[2]) && !m[1]) { const e = h.indexOf('</' + m[2], re.lastIndex); if (e < 0) break; re.lastIndex = e; continue; }
    if (m[1] || VOID.test(m[2]) || !/\sdata-in(?=[\s=]|$)/.test(m[3])) continue;
    const in_ = ANY(); let depth = 1, k; in_.lastIndex = re.lastIndex; while (depth && (k = in_.exec(h))) if (!VOID.test(k[2]) && !/\/$/.test(k[3])) depth += k[1] ? -1 : 1;
    if (depth) throw new Error('data-in: no end found: ' + m[0].slice(0, 120));
    out += h.slice(from, re.lastIndex) + h.slice(re.lastIndex, k.index).split(/(<(?:script|style)\b[\s\S]*?<\/(?:script|style)>|<[^>]*>)/i).map((x, i) => (i % 2 ? x.replace(/^(<a\b[^>]*?)\shref="[^"]*"/i, '$1') : x.replace(/\S[^\n]*/g, ''))).join(''); from = re.lastIndex = k.index;
  }
  return out + h.slice(from);
}
function toolPage(a) {
  const e = E[a.slug], u = W.URL + 'apps/' + a.slug + '/', title = titleOf(a), desc = SEO.clip(descOf(a), 160), topics = TP.topicsOf(a, list), name = names[a.slug];
  const ld = { '@context': 'https://schema.org', '@type': 'WebApplication', name, url: u, description: desc, image: W.URL + 'shared/img/og.png', applicationCategory: { business: 'BusinessApplication', marketing: 'BusinessApplication', data: 'BusinessApplication', everyday: 'UtilitiesApplication', games: 'GameApplication', team: 'GameApplication' }[a.category] || 'EducationalApplication', operatingSystem: 'Any (web browser)', isAccessibleForFree: true, inLanguage: 'en', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: W.NAME, url: W.URL } };
  const crumb = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: W.NAME, item: W.URL }, { '@type': 'ListItem', position: 2, name: topics[0].name, item: W.URL + 'free/' + topics[0].id + '/' }, { '@type': 'ListItem', position: 3, name, item: u }] };
  const head = [SEO.THEME, `<meta name="description" content="${esc(desc)}">`, '<meta name="edu-title-lang" content="en">', `<link rel="canonical" href="${u}">`, ...alternates('apps/' + a.slug + '/'), `<meta name="robots" content="${robots}">`, ...share(u, title, desc), `<script type="application/ld+json">${json(ld)}</script>`, `<script type="application/ld+json">${json(crumb)}</script>`, '<link rel="manifest" href="../../manifest.webmanifest">'];
  let h = own(read(`apps/${a.slug}/index.html`).replace(SEO.BLOCK_RE, '').replace(/[ \t]*<!-- og:start[^>]*-->[\s\S]*?<!-- og:end -->\r?\n?/, '').replace(/[ \t]*<link rel="(?:canonical|manifest)"[^>]*>\r?\n?/g, '').replace(/[ \t]*<meta (?:name|property)="(?:description|robots|og:[^"]*|twitter:[^"]*)"[^>]*>\r?\n?/g, ''));
  h = h.replace(/<html([^>]*)>/i, (m, x) => `<html${x} data-region="US" data-own>`).replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${esc(title)}</title>\n  <!-- generated by tools/build_world_site.js: do not edit -->\n  ${head.join('\n  ')}`);
  /* the static texts, in the words of this site */
  h = h.replace(/(<([a-z][a-z0-9]*)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/gi, (m, open, tag, k, old, close) => { if (!e.has(k)) return m; const v = e.t(k); return typeof v !== 'string' || /\{\w+\}|₹|\b(?:UPI|GST|FSSAI|PPF)\b/.test(v) ? open + close : open + esc(v) + close; });
  h = h.replace(/\s(placeholder|title|aria-label|alt)="[^"]*"(?=[^>]*\sdata-i18n-\1="([^"]+)")/gi, (m, at, k) => e.has(k) ? ` ${at}="${esc(e.t(k))}"` : m);
  h = h.split(/(<(?:script|style)\b[\s\S]*?<\/(?:script|style)>)/i).map((x, i) => i % 2 ? x : x.replace(/>[^<]*₹[^<]*</g, m => e.local(m))).join('');
  h = SEO.withStaticTitle(h.replace(/<h1 class="edu-static-title"[^>]*>[^<]*<\/h1>\r?\n?/g, ''), name);
  const more = SEO.related(a, list, 6).map(r => `      <li><a href="../${r.slug}/">${B.ic3d(r, '../../', 'ic')}<span>${esc(names[r.slug])}</span></a></li>`).join('\n');
  const qa = [[`Is ${name} free?`, 'Yes. It is completely free to use, with no sign-up and no ads.'], ['Do I need to install anything?', 'No. It opens in the web browser on a phone, tablet or computer.'], ['Does it know my country?', 'Choose your country on the start page: money, numbers and dates then follow it, in every tool.']];
  if (e.has('friends_a')) qa.unshift([e.t('friends_h'), e.t('friends_a')]);      /* a game for several people: how the others join (its own Help part says the same) */
  const block = `  <section class="edu-about no-print" data-lang="en" aria-labelledby="edu-about-h">\n    <h2 id="edu-about-h">About ${esc(name)}</h2>\n    <p>${esc(descOf(a))}</p>\n    <div class="edu-about-faq">\n${qa.map(([q, x]) => `      <div><h3>${esc(q)}</h3><p>${esc(x)}</p></div>`).join('\n')}\n    </div>\n  </section>\n`
    + `  <nav class="edu-related no-print" data-lang="en" aria-labelledby="edu-rel-h">\n    <h2 id="edu-rel-h" data-i18n="rel_title">More free tools like this</h2>\n    <ul>\n${more}\n    </ul>\n    <p class="edu-related-hubs">${topics.slice(0, 4).map(t => `<a href="../../free/${t.id}/"><span aria-hidden="true">${TP.icon(t)}</span> ${esc(t.name)}</a>`).join(' ')}${EP.underTool(a.slug)}</p>\n    <a class="edu-related-all" href="../../free/all-tools/" data-i18n="rel_all">See all free tools</a>\n  </nav>\n`;
  return noIndia(h).replace(/(<\/main>[ \t]*\r?\n?)/i, m => m + block);
}
const copy = (dir, to, skip) => { for (const f of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) { const r = dir + '/' + f.name; if (skip && skip(r)) continue; if (f.isDirectory()) copy(r, to + '/' + f.name, skip); else { const d = fs.readFileSync(path.join(ROOT, r)); put(to + '/' + f.name, TEXT.test(f.name) && /^apps\//.test(dir) ? own(d.toString('utf8')) : d); } } };
for (const a of list) { copy('apps/' + a.slug, 'apps/' + a.slug, r => /\/(index\.html|meta\.json)$/.test(r)); put(`apps/${a.slug}/index.html`, toolPage(a)); }

/* rooms with a code need a sign-in: always off there, whatever our own switch says */
function noRooms(s) { const r = s.replace(/var LIVE = (?:true|false), TRIAL = [^;]+;/, 'var LIVE = false, TRIAL = false;'); if (!/var LIVE = false, TRIAL = false;/.test(r)) throw new Error('shared/live.js: the switch looks different now'); return r; }

/* ---- the shared files the tools use, and what those use themselves ---- */
put('shared/edu.js', EDUJS); const NEVER = /^(account|cloud|cloud-mock|firebase-config|signup|visits|home|home-strings|videos|videos-strings|about|contact|schools|business|course|login)(-[a-z]+)?\.(js|css)$/;
const queue = ['edu.css', 'music.js', 'hub.css', 'hub.js', 'entries.css', 'entries.js', 'tiles.js', 'region.js', 'art.js'], done = new Set(); for (const a of list) for (const f of fs.readdirSync(path.join(ROOT, 'apps', a.slug))) if (/\.(js|html|css)$/.test(f)) for (const m of read(`apps/${a.slug}/${f}`).matchAll(/shared\/([\w./-]+\.(?:js|css|json))/g)) queue.push(m[1]);
const NOT_THIS = f => f === 'edu.js' || NEVER.test(f);
while (queue.length) { const f = queue.shift(); if (done.has(f) || NOT_THIS(f) || !fs.existsSync(path.join(ROOT, 'shared', f))) continue; done.add(f); const s = f === 'live.js' ? noRooms(read('shared/live.js')) : FONTS(read('shared/' + f)); put('shared/' + f, s); for (const m of s.matchAll(/shared\/([\w./-]+\.(?:js|css|json))/g)) queue.push(m[1]); }
for (const f of fs.readdirSync(path.join(ROOT, 'shared/art'))) put('shared/art/' + f, art(f, read('shared/art/' + f)));
for (const f of fs.readdirSync(path.join(ROOT, 'shared/img/app3d'))) if (have.has(f.replace(/\.\w+$/, '')) || /licen/i.test(f)) put('shared/img/app3d/' + f, fs.readFileSync(path.join(ROOT, 'shared/img/app3d', f)));
for (const f of fs.readdirSync(path.join(__dirname, 'world/img'))) if (/\.\w+$/.test(f)) put('shared/img/' + f, fs.readFileSync(path.join(__dirname, 'world/img', f)));

/* ---- the start page and the written pages ---- */
(async () => {
const S = await start({ put, read, own, fonts: FONTS, list, names, descOf, usual: USUAL, robots, alternates, share }), n = B.roundCount(list.length) + '+';
const fill = s => s.replace(/\{name\}/g, W.NAME).replace(/\{full\}/g, W.FULL).replace(/\{host\}/g, HOST).replace(/\{n\}/g, n);
const written_page = (id, up, title, desc, body, bots) => `<!doctype html>
<html lang="en" dir="ltr" data-theme="dark" data-region="US" data-own>
<head>
  ${SEO.THEME}
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} | ${esc(W.FULL)}</title>
  <!-- generated by tools/build_world_site.js: do not edit -->
  <meta name="description" content="${esc(SEO.clip(desc, 160))}">
  <meta name="edu-title-lang" content="en">
  ${id === '404' ? '' : `<link rel="canonical" href="${W.URL + id}/">\n  `}<meta name="robots" content="${bots}">
  <link rel="icon" href="${up}shared/img/icon-32.png">
  <link rel="apple-touch-icon" href="${up}shared/img/icon-192.png">
  <meta name="theme-color" content="#0b4f5c">
  <link rel="stylesheet" href="${up}shared/edu.css">
  <style>body .edu-top .edu-top-in .edu-tools { margin-inline-start: auto; } .w-page { max-width: 760px; margin-inline: auto; line-height: 1.65; } .w-page h1 { font-size: clamp(1.7rem, 5vw, 2.4rem); margin: 6px 0 10px; } .w-page h2 { font-size: 1.2rem; margin: 26px 0 6px; } .w-page p, .w-page ul { margin: 0 0 12px; } .w-page li { margin: 0 0 6px; } .w-page a { text-decoration: underline; }</style>
</head>
<body class="hub-page edu-site">
  <main id="app" class="edu-main"><article class="w-page"><h1>${esc(title)}</h1>${body}</article></main>
  <script>window.EDU_WORLD = {};</script>
  <script src="${up}shared/edu.js"></script>
  <script>EDU.init({ slug: 'world', title: null, nav: 'world', strings: { en: { wa_world: '${W.NAME}: {url}' } }, waKey: 'wa_world' });
  EDU.$$('[data-mail]').forEach(function (e) { var a = document.createElement('a'); a.href = 'mailto:' + EDU.SITE.contact; a.textContent = EDU.SITE.contact; e.appendChild(a); });</script>
</body>
</html>
`;
for (const t of W.TOPICS) { put(`free/${t.id}/index.html`, TP.page(t, { list, names, descOf, robots, alternates, share })); const f = 'shared/img/' + TP.img(t); put(f, fs.readFileSync(path.join(ROOT, f))); }
for (const p of [null, ...EN.pagesOf(true)]) put(EN.pathOf(p ? p.id : '') + 'index.html', EP.page(p, { robots, alternates, share }));
for (const [id, p] of Object.entries(PAGES)) put(id + '/index.html', written_page(id, '../', p.title, fill(p.desc), fill(p.body), robots));
put('404.html', written_page('404', '/', 'This page is not here', 'The address has no page.', '<p>The address may have a typing mistake, or the page has moved.</p><p><a class="btn btn-primary" href="/free/all-tools/">See all tools</a></p>', 'noindex'));

/* ---- what a site needs besides ---- */
put('CNAME', HOST + '\n'); put('.nojekyll', ''); put('LICENSE', read('LICENSE'));
put('README.md', `# ${W.FULL}\n\n${W.URL}\n\nThe complete toolbox: ${list.length} free tools that run in the browser, without sign-up or ads.\n\nEverything here is generated: the source is https://github.com/indiazenaitech-ops/ai-pathshala-apps (\`node tools/build_world_site.js\`). Please do not change files here.\n`);
put('manifest.webmanifest', JSON.stringify({ id: './', name: W.FULL, short_name: 'Tools', description: S.desc, lang: 'en', start_url: './', scope: './', display: 'standalone', background_color: '#07161b', theme_color: '#0b4f5c', icons: [['icon-192', '192x192', 'any'], ['icon-512', '512x512', 'any'], ['icon-maskable-512', '512x512', 'maskable']].map(([f, sizes, purpose]) => ({ src: `shared/img/${f}.png`, sizes, type: 'image/png', purpose })) }, null, 2) + '\n');
put('sw.js', FONTS(read('sw.js')).replace(/var CORE = \[[\s\S]*?\];/, () => `var CORE = ${JSON.stringify(['./', ...S.core]).replace(/"/g, "'")};`).replace(/fonts\\\.googleapis\\\.com\|fonts\\\.gstatic\\\.com/, 'fonts\\.bunny\\.net').replace(/apnipathshala\.ai/g, HOST));
fs.readdirSync(ROOT).filter(f => /^[0-9a-f]{32}\.txt$/.test(f)).forEach(f => put(f, read(f)));        /* the key for IndexNow (tools/indexnow.js --world) */
put('googlee0d3bcab9554d6d5.html', 'google-site-verification: googlee0d3bcab9554d6d5.html');        /* proof for the owner's Search Console that the site is theirs: must stay */
put('robots.txt', W.OPEN ? `User-agent: *\nAllow: /\n\nSitemap: ${W.URL}sitemap.xml\n` : 'User-agent: *\nAllow: /\n');
const day = Object.values(last).sort().pop(), urls = [['', day], ...list.map(a => ['apps/' + a.slug + '/', last[a.slug] || day]), ...W.TOPICS.map(t => ['free/' + t.id + '/', day]), ...['', ...EN.pagesOf(true).map(p => p.id)].map(id => [EN.pathOf(id), day]), ...Object.keys(PAGES).map(p => [p + '/', day])];
put('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(([p, d]) => `  <url><loc>${W.URL + p}</loc><lastmod>${d}</lastmod></url>`).join('\n') + '\n</urlset>\n');

/* files of an earlier build that are no longer made */
let gone = 0; const sweep = d => { for (const f of fs.readdirSync(path.join(OUT, d), { withFileTypes: true })) { const r = d ? d + '/' + f.name : f.name; if (r === '.git') continue; if (f.isDirectory()) { sweep(r); if (!fs.readdirSync(path.join(OUT, r)).length) fs.rmdirSync(path.join(OUT, r)); } else if (!seen.has(r)) { fs.unlinkSync(path.join(OUT, r)); gone++; } } }; sweep('');
let size = 0; for (const r of seen) size += fs.statSync(path.join(OUT, r)).size;
console.log(`world site: ${list.length} tools, ${S.said} of them introduced by the recorded voice, ${seen.size} files, ${(size / 1e6).toFixed(0)} MB in ${OUT} (${written} written, ${gone} removed)${W.OPEN ? '' : ', hidden from search engines'}`);
})().catch(e => { console.error(e); process.exit(1); });
