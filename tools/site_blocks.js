/* Shared pieces of the generated pages: the navigation tiles, the "Popular" and "New" rows, the language links and the
 * home page's structured data. Used by tools/build_catalog.js (index.html), tools/build_lang_pages.js (the 11 language
 * home pages) and tools/build_hubs.js (the /free/<id>/ pages), so all three always show the same thing.
 * Nothing here is typed by hand twice: tiles come from tools/hubs.js, words from the string tables. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const H = require('./hubs');
const ROOT = path.resolve(process.env.EDU_ROOT || path.join(__dirname, '..'));
const SITE = 'https://apnipathshala.ai/';
const LANGS = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'];
const NATIVE = { en: 'English', hi: 'हिन्दी', bn: 'বাংলা', mr: 'मराठी', gu: 'ગુજરાતી', pa: 'ਪੰਜਾਬੀ', or: 'ଓଡ଼ିଆ', ta: 'தமிழ்', te: 'తెలుగు', kn: 'ಕನ್ನಡ', ml: 'മലയാളം', ur: 'اردو' };
const LOCALE = { en: 'en_IN', hi: 'hi_IN', bn: 'bn_IN', mr: 'mr_IN', gu: 'gu_IN', pa: 'pa_IN', or: 'or_IN', ta: 'ta_IN', te: 'te_IN', kn: 'kn_IN', ml: 'ml_IN', ur: 'ur_IN' };
/* The "Popular" row on the home page: the tools people look for most (search data, Nov 2026). Unknown slugs are skipped. */
const POPULAR = ['pdf-compress-convert', 'application-letter-writer', 'resume-builder', 'image-compressor', 'krutidev-unicode', 'background-remover',
  'quiz-maker', 'text-to-handwriting', 'gst-invoice-maker', 'form-photo-resizer', 'read-aloud', 'voice-to-text', 'image-to-text', 'salary-slip-maker'];

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const load = (file, global) => { const sb = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), sb); return sb.window[global]; };
const fill = (s, vars) => String(s == null ? '' : s).replace(/\{(\w+)\}/g, (m, k) => vars && vars[k] !== undefined ? vars[k] : m);
const loc = (o, l) => (o && (o[l] || o.en)) || '';
/* "175+": the tool count rounded down to a five, for titles that should not change with every new tool */
const roundCount = n => Math.floor(n / 5) * 5;
const brandOf = (() => {   /* COMMON.brand per language from shared/edu.js */
  const src = fs.readFileSync(path.join(ROOT, 'shared', 'edu.js'), 'utf8'); const out = {};
  for (const l of LANGS) { const m = src.match(new RegExp('^\\s+' + l + ": \\{ library: '[^']*', brand: '([^']*)'", 'm')); out[l] = m ? m[1] : 'AI Pathshala'; }
  return out;
})();
let HOME = null;
const home = () => HOME || (HOME = load('shared/home-strings.js', 'HOME_STRINGS'));
/* the shell's own strings (EDU.COMMON in shared/edu.js): menu names such as "Guides" and "About us" */
let COMMON = null;
const common = () => {
  if (COMMON) return COMMON;
  try {
    const sb = { window: {}, document: { currentScript: null, addEventListener() { }, documentElement: { setAttribute() { }, getAttribute() { }, classList: { toggle() { } } } }, navigator: {}, location: { search: '' }, URLSearchParams, matchMedia: () => ({ matches: false, addEventListener() { } }) };
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'shared', 'edu.js'), 'utf8').replace(/document\.currentScript[^;]*;/, 'null;'), sb);
    COMMON = sb.window.EDU.COMMON || {};
  } catch (e) { throw new Error('shared/edu.js does not load in the page builders, every page would lose its shared words: ' + e.message); }
  return COMMON;
};
/* a string of the home table in one language (then the shell's strings), English when that language does not have it yet */
const hs = (l, k, vars) => fill((home()[l] && home()[l][k]) || (common()[l] && common()[l][k]) || home().en[k] || (common().en && common().en[k]) || '', vars);
/* everything a language can show on the home page: the shell's strings with the home strings on top */
const homeTable = l => Object.assign({}, common()[l] || {}, home()[l] || home().en);
const hubName = (h, l) => hs(l, H.nameKey(h)), hubBlurb = (h, l) => hs(l, H.blurbKey(h));

/* hreflang links + the language picker's map for a page that exists at enPath (English) and <lang>/enPath */
function langLinks(enPath) {
  const url = l => SITE + (l === 'en' ? '' : l + '/') + enPath;
  return { url, map: Object.fromEntries(LANGS.map(l => [l, url(l)])),
    tags: require('./world').alternates(enPath, LANGS, url) };
}

/* One navigation tile. i18n = true on the home page (shared/home.js re-labels it when the language changes);
   count: a number shown in the corner, or null. */
/* the topic pages that have a 3D icon in shared/img/hub3d/<id>.webp */
const ICON3D = new Set(fs.readdirSync(path.join(ROOT, 'shared', 'img', 'hub3d')).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)));
function tile(h, l, href, count, i18n, img) {
  const name = hubName(h, l), blurb = hubBlurb(h, l);
  return `<a class="nav-tile" href="${esc(href)}" data-hub="${h.id}" style="--cat: var(${h.color})">` +
    /* img = path to shared/img/hub3d/ from this page: a 3D icon (Microsoft Fluent Emoji 3D, MIT) instead of the emoji */
    (img && ICON3D.has(h.id) ? `<span class="nt-ic nt-3d" aria-hidden="true" data-emoji="${h.icon}"><img src="${img}${h.id}.webp" alt="" width="96" height="96" loading="lazy" decoding="async"></span>` : `<span class="nt-ic" aria-hidden="true">${h.icon}</span>`) +
    `<span class="nt-tx"><b${i18n ? ` data-i18n="${H.nameKey(h)}"` : ''}>${esc(name)}</b><span${i18n ? ` data-i18n="${H.blurbKey(h)}"` : ''}>${esc(blurb)}</span></span>` +
    (count != null ? `<span class="nt-n" aria-hidden="true">${count}</span>` : '') + '</a>';
}
function tiles(list, l, hrefOf, apps, i18n, img) {
  return list.map(h => tile(h, l, hrefOf(h), h.kind === 'who' ? null : H.appsOf(h, apps).length, i18n, img)).join('\n        ');
}

/* ---------- home page blocks (English in index.html; tools/build_lang_pages.js makes the other 11) ---------- */
/* hrefs are relative to the home page of that language: /free/<id>/ next to it */
function homeNav(apps, l, img) {
  const href = h => 'free/' + h.id + '/';
  const sec = (id, key, kind, cls) => `<section class="nav-sec" id="${id}" aria-labelledby="${id}-h">
      <h2 id="${id}-h" data-i18n="${key}">${esc(hs(l, key))}</h2>
      <div class="nav-tiles ${cls}">
        ${tiles(H.HUBS.filter(h => h.kind === kind), l, href, apps, true, img)}
      </div>
    </section>`;
  const shelf = (id, icon, key) => `<section class="shelf" id="shelf-${id}" aria-labelledby="sh-${id}-h">
      <h2 id="sh-${id}-h"><span aria-hidden="true">${icon}</span> <span data-i18n="${key}">${esc(hs(l, key))}</span></h2>
      <div class="shelf-row" id="row-${id}">
          ${homeShelf(apps, l, id)}
      </div>
    </section>`;
  const all = H.BY_ID['all-tools'], C = require('./charts');
  /* language pages (tools/learn.js) and printable charts (tools/charts.js) */
  const small = (href, attr, color, icon, key) => `<a class="nav-tile" href="${href}" ${attr} style="--cat: var(${color})"><span class="nt-ic" aria-hidden="true">${icon}</span><span class="nt-tx"><b data-i18n="${key}">${esc(hs(l, key))}</b></span></a>`;
  const charts = `<section class="nav-sec" id="charts" aria-labelledby="charts-h">
      <h2 id="charts-h" data-i18n="learn_print_h">${esc(hs(l, 'learn_print_h'))}</h2>
      <div class="nav-tiles nt-task">
        ${[small('learn/' + (l === 'en' ? 'hindi' : 'english') + '/', 'data-learn="top"', '--c7', '💬', 'learn_top'), small('learn/', 'data-learn=""', '--c2', '🗣️', 'learn_h')].concat(C.CHARTS.filter(c => c.home).map(c => small(`charts/${c.id}/`, `data-chart="${c.id}"`, c.color, c.icon, 'chart_' + c.id)), small('charts/', 'data-chart=""', '--c5', '🖨️', 'charts_h'), small('forms/', 'data-dir="forms/"', '--c4', '📄', 'forms_h'), small('letters/', 'data-dir="letters/"', '--c2', '✉️', 'letters_h'), small('vedic-maths/', 'data-dir="vedic-maths/"', '--c6', '🧮', 'vmaths_h'), small('speeches/makar-sankranti-speech/', 'data-dir="speeches/makar-sankranti-speech/"', '--c1', '🪁', 'sank_h'), small('speeches/republic-day-speech/', 'data-dir="speeches/republic-day-speech/"', '--c3', '🎤', 'speech_h'), small('calendar-2027/', 'data-dir="calendar-2027/"', '--c1', '🗓️', 'calendar_h')).join('\n        ')}
      </div>
    </section>`;
  return [
    sec('who', 'who_h', 'who', 'nt-who'),
    shelf('pop', '🔥', 'shelf_pop'),
    sec('tasks', 'task_h', 'task', 'nt-task'),
    shelf('new', '🆕', 'shelf_new'),
    sec('cats', 'cat_h', 'cat', 'nt-cat').replace(/<\/section>$/, `  <p class="nav-all"><a class="btn btn-primary" id="all-link" data-hub="${all.id}" href="${href(all)}"><span id="all-link-txt">${esc(hs(l, 'all_tools_btn', { n: apps.length }))}</span> <span aria-hidden="true" class="arrow">→</span></a></p>\n    </section>`),
    charts
  ].join('\n      ');
}
/* the "Popular" and "New" rows as plain links (shared/home.js redraws them, with "My tools", when its data arrives) */
function newest(apps) {
  const dated = apps.filter(a => a.added).sort((a, b) => a.added < b.added ? 1 : a.added > b.added ? -1 : 0);
  if (!dated.length) return [];
  const top = Date.parse(dated[0].added) || 0;
  const fresh = dated.filter(a => top - (Date.parse(a.added) || 0) <= 21 * 86400000);
  return (fresh.length >= 6 ? fresh : dated).slice(0, 14);
}
/* a tool's 3D icon (shared/img/app3d/<slug>.webp, Microsoft Fluent Emoji 3D, MIT); base = path from the page to the site root */
const APP3D = new Set(fs.readdirSync(path.join(ROOT, 'shared', 'img', 'app3d')).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)));
function ic3d(a, base, cls) {
  return APP3D.has(a.slug)
    ? `<span class="${cls} i3d" aria-hidden="true" data-emoji="${esc(a.icon)}"><img src="${base}shared/img/app3d/${a.slug}.webp" alt="" width="96" height="96" loading="lazy" decoding="async"></span>`
    : `<span class="${cls}" aria-hidden="true">${esc(a.icon)}</span>`;
}
function mini(a, l, isNew) {
  return `<a class="mini" href="apps/${a.slug}/" data-app="${a.slug}">${ic3d(a, l === 'en' ? '' : '../', 'm-ic')}<span class="m-t">${esc(loc(a.title, l))}</span>${isNew ? `<span class="m-new">${esc(hs(l, 'new_badge'))}</span>` : ''}</a>`;
}
function homeShelf(apps, l, which) {
  const by = Object.fromEntries(apps.map(a => [a.slug, a]));
  const list = which === 'new' ? newest(apps) : POPULAR.map(s => by[s]).filter(Boolean);
  return list.map(a => mini(a, l, which === 'new')).join('\n          ');
}
/* real links to the home page in every language (search engines follow links, not the language picker) */
function homeLangs() {
  return LANGS.map(l => `<a href="${l === 'en' ? SITE : SITE + l + '/'}" lang="${l}" hreflang="${l}"${l === 'ur' ? ' dir="rtl"' : ''}>${NATIVE[l]}</a>`).join(' ');
}
/* where people can follow us: name, address, drawing (the same three stand in shared/edu.js for every other page) */
const FOLLOW = [
  ['YouTube', 'https://www.youtube.com/@Apni_Pathshala_AI?sub_confirmation=1', 'M12 4.500c-3.300 0-6 .1-7.500.4C3 5.200 2.200 6 1.900 7.500 1.600 9 1.500 10.400 1.500 12s.1 3 .4 4.500c.3 1.500 1.100 2.300 2.600 2.600 1.500.3 4.200.4 7.500.4s6-.1 7.500-.4c1.500-.3 2.300-1.100 2.600-2.600.3-1.500.4-2.900.4-4.500s-.1-3-.4-4.500C21.800 6 21 5.200 19.500 4.900 18 4.600 15.300 4.500 12 4.500zM9.800 8.700l5.700 3.300-5.700 3.300z'],
  ['Instagram', 'https://www.instagram.com/apnipathshala_ai/', 'M7.500 2.500h9a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-9a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3v-9a3 3 0 0 0-3-3zM12 7.300a4.700 4.700 0 1 1 0 9.400 4.700 4.700 0 0 1 0-9.400zm0 1.900a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600zM17 5.900a1.100 1.100 0 1 1 0 2.200 1.100 1.100 0 0 1 0-2.200z'],
  ['Facebook', 'https://www.facebook.com/profile.php?id=61595329859117', 'M13.700 21.500v-8.300h2.800l.5-3.300h-3.300V7.800c0-1 .4-1.700 1.800-1.700h1.600V3.200a19 19 0 0 0-2.500-.2c-2.600 0-4.300 1.600-4.300 4.400v2.500H7.500v3.300h2.800v8.300z']
];
const followLinks = () => FOLLOW.map(([n, u, d]) => `<li><a class="f-${n.toLowerCase()}" href="${u}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg><span>${n}</span></a></li>`).join('');
/* JSON-LD of a home page: the organisation, the site (with its search box: ?q= works on every home page) and the
   list of topic pages a visitor can open from here. */
function homeLd(apps, l) {
  const url = SITE + (l === 'en' ? '' : l + '/');
  const graph = [
    { '@type': 'Organization', '@id': SITE + '#org', name: 'AI की पाठशाला', alternateName: ['AI Pathshala', 'Apni Pathshala AI'], url: SITE, logo: SITE + 'shared/img/icon-512.png',
      sameAs: [...FOLLOW.map(x => x[1].split('?sub_')[0]), 'https://github.com/indiazenaitech-ops/ai-pathshala-apps'] },
    { '@type': 'WebSite', '@id': SITE + '#website', url: SITE, name: 'AI Pathshala', alternateName: ['AI की पाठशाला', 'apnipathshala.ai'],
      description: hs('en', 'doc_desc', { n: roundCount(apps.length) }), inLanguage: LANGS, isAccessibleForFree: true, publisher: { '@id': SITE + '#org' },
      potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: url + '?q={search_term_string}' }, 'query-input': 'required name=search_term_string' } },
    { '@type': 'CollectionPage', '@id': url + '#page', url, name: hs(l, 'doc_title', { n: roundCount(apps.length) }), description: hs(l, 'doc_desc', { n: roundCount(apps.length) }), inLanguage: l,
      isPartOf: { '@id': SITE + '#website' }, about: { '@id': SITE + '#org' },
      mainEntity: { '@type': 'ItemList', numberOfItems: H.HUBS.length,
        itemListElement: H.HUBS.map((h, i) => ({ '@type': 'ListItem', position: i + 1, name: hubName(h, l), url: SITE + H.path(h.id, l) })) } }
  ];
  return { '@context': 'https://schema.org', '@graph': graph };
}

/* a description for the search page: whole sentences, as many as fit (Google cuts at about 160 letters); one long sentence ends at its last comma */
const short = (s, n = 160) => { const c = [...s.trim()]; if (c.length <= n) return c.join(''); const t = c.slice(0, n + 1).join(''), end = Math.max(...[...t.matchAll(/[।۔.?!](?=\s)/g)].map(m => m.index), -1); if (end >= 85) return t.slice(0, end + 1);
  const cut = c.slice(0, n).join(''), at = Math.max(cut.lastIndexOf(', '), cut.lastIndexOf('، '), cut.lastIndexOf('; ')), stop = (s.trim().match(/[।۔.]$/) || ['.'])[0]; return cut.slice(0, at > 60 ? at : cut.lastIndexOf(' ')).replace(/[ ,.:;।۔،]+$/, '') + stop; };
module.exports = { short, ic3d, ROOT, SITE, LANGS, NATIVE, LOCALE, POPULAR, esc, json, load, fill, loc, roundCount, brandOf, home, common, homeTable, hs, hubName, hubBlurb, langLinks, tile, tiles, homeNav, homeShelf, homeLangs, homeLd, newest, followLinks };
