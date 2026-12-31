#!/usr/bin/env node
/* Both sites the way a search engine meets them: every page read from disk before any script runs (no browser, no network, under a minute).
 *   node tools/tests/_search.check.js                both sites: this folder and _world_site/ (run node tools/build_all.js first)
 *   node tools/tests/_search.check.js --only world   one of them (in, world);  --all  every finding instead of the first ones
 * It stops on: a title or description that stands on two pages or is missing; a page without exactly one <h1>, without an <h2> or with an empty heading that no script can fill (it has neither an id nor a data- name);
 * a link, picture, script or style that leads to nothing, also a link to a #place that the page does not have; a page that no other page of its language
 * links to; a tool that is on no topic page but the list of all tools; language pairs (hreflang) that do not answer each other, also between the two sites;
 * a sitemap line that is not a page to be found (missing, noindex, forwarding, other canonical, twice) and a page that the sitemap forgot.
 * Lengths, share pictures and structured data: tools/seo_audit.js. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.env.EDU_ROOT || path.join(__dirname, '..', '..')), arg = n => { const i = process.argv.indexOf(n); return i < 0 ? '' : process.argv[i + 1] || ''; };
const LANGS = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'], CODES = new Set([...LANGS, 'en-IN', 'x-default']), SHOW = process.argv.includes('--all') ? 1e9 : 6;
const NOT = new Set(['tools', 'node_modules', 'firebase', 'docs', 'downloads', '_world_site']), NOTREL = /^(apps\/_template|guides\/(_build|i18n))\//;
const SITES = [{ id: 'in', dir: ROOT, host: 'https://apnipathshala.ai/' }, { id: 'world', dir: path.join(ROOT, '_world_site'), host: 'https://toolsforeveryone.ai/' }];
/* places that a page makes by itself when it opens: the start pages answer to these words (ai/), a tool to its own settings (#a=b) and to the words its script knows (#coin) */
const codes = {}, code = slug => codes[slug] || (codes[slug] = (d => fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(d, f), 'utf8')).join('\n') : '')(path.join(ROOT, 'apps', slug)));
const MADE = (rel, place) => /[=&/%:,]/.test(place) || /^(?:[a-z]{2}\/)?(?:ai\/)?index\.html$/.test(rel) ||
  (m => m && /location\.hash|EDU\.part\b/.test(code(m[1])) && new RegExp(`['"#|(]${place.replace(/[^\w-]/g, '.')}['"|)]|\\b${place.replace(/[^\w-]/g, '.')}:`).test(code(m[1])))(rel.match(/^(?:[a-z]{2}\/)?apps\/([^/]+)\/index\.html$/));

const dec = s => String(s || '').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const attr = (tag, name) => { const m = tag.match(new RegExp('\\s' + name + '=(?:"([^"]*)"|\'([^\']*)\')', 'i')); return m ? dec(m[1] !== undefined ? m[1] : m[2]) : null; };
const plain = s => dec(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const bad = {}, say = (kind, site, text) => { const k = `${site.id}: ${kind}`; (bad[k] = bad[k] || []).push(text); };

for (const S of SITES) {
  S.files = new Set(); S.pages = {};
  (function walk(dir, rel) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.') || (!rel && S.id === 'in' && NOT.has(e.name))) continue;
      const r = rel + e.name; if (e.isDirectory()) walk(path.join(dir, e.name), r + '/'); else S.files.add(r);
    }
  })(S.dir, '');
  for (const rel of S.files) {
    if (!/\.html$/i.test(rel) || NOTREL.test(rel)) continue;
    const html = fs.readFileSync(path.join(S.dir, rel), 'utf8'), head = (html.match(/<head[\s\S]*?<\/head>/i) || [''])[0], meta = n => { const t = (head.match(/<meta\b[^>]*>/gi) || []).find(x => (attr(x, 'name') || '').toLowerCase() === n); return t ? (attr(t, 'content') || '').trim() : ''; };
    const quiet = html.replace(/<!--[\s\S]*?-->|<(script|style|template|textarea)\b[^>]*>[\s\S]*?<\/\1>/gi, m => m.startsWith('<!--') ? '' : m.slice(0, m.indexOf('>') + 1)), body = quiet.slice(quiet.search(/<body/i));
    const p = S.pages[rel] = { rel, url: S.host + rel.replace(/(^|\/)index\.html$/, '$1'), hidden: /http-equiv=["']refresh/i.test(head) || /noindex/i.test(meta('robots')) || /^(google[0-9a-f]+|[0-9a-f]{32})\.html$/.test(rel) || rel === '404.html' };
    p.lang = (rel.match(/^(?:guides\/)?(hi|bn|mr|gu|pa|or|ta|te|kn|ml|ur)\//) || [])[1] || 'en';
    p.what = rel.replace(/^(guides\/)?(?:hi|bn|mr|gu|pa|or|ta|te|kn|ml|ur)\//, '$1');                    /* the same page in any language */
    p.title = plain((head.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || ''); p.desc = meta('description');
    const c = (head.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i) || [])[0]; p.canonical = c ? attr(c, 'href') : '';
    p.alt = {}; for (const t of head.match(/<link\b[^>]*rel=["']alternate["'][^>]*>/gi) || []) { const h = attr(t, 'hreflang'); if (!h) continue; if (p.alt[h]) say('one language twice in hreflang', S, `${rel} ${h}`); p.alt[h] = attr(t, 'href'); }
    p.heads = [...body.matchAll(/<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/gi)].map(m => ({ n: +m[1], empty: !plain(m[3]) && !/<img\b[^>]*alt="[^"]/.test(m[3]) && !/\s(id|data-[\w-]+)="/.test(m[2] + m[3]), id: attr(' ' + m[2], 'id') || '' }));
    p.ids = new Set([...quiet.matchAll(/\s(?:id|name)="([^"]+)"/g)].map(m => dec(m[1])));
    p.links = [...body.matchAll(/<a\b[^>]*>/gi)].map(m => attr(m[0], 'href')).filter(h => h !== null);
    p.parts = [...quiet.matchAll(/<(?:img|script|source|video|audio)\b[^>]*>/gi)].flatMap(m => [attr(m[0], 'src'), attr(m[0], 'poster')]).concat([...quiet.matchAll(/<link\b[^>]*rel=["'](?:stylesheet|icon|apple-touch-icon|manifest|preload|modulepreload)["'][^>]*>/gi)].map(m => attr(m[0], 'href'))).filter(Boolean);
  }
}
/* where an address leads: { S, rel, place } or null for other hosts */
function target(S, p, href) {
  if (/^(mailto|tel|sms|data|blob|javascript|whatsapp|upi|geo):/i.test(href)) return null;
  let u; try { u = new URL(href, p.url); } catch (e) { return { S, rel: href }; }
  const T = SITES.find(s => u.href.startsWith(s.host)); if (!T) return null;
  let rel = decodeURIComponent(u.pathname.slice(1)); if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  return { S: T, rel, place: u.hash ? decodeURIComponent(u.hash.slice(1)) : '' };
}
const only = arg('--only'), result = [];
for (const S of SITES.filter(s => !only || s.id === only)) {
  const all = Object.values(S.pages), open = all.filter(p => !p.hidden), come = {}, topics = {};
  if (!open.length) { say('no pages', S, S.dir); continue; }
  /* 1. titles, descriptions, headings, canonical */
  for (const k of ['title', 'desc']) {
    const seen = {}; for (const p of open) { const v = p[k].toLowerCase().replace(/[\s:|·,.]+/g, ' ').trim(); if (!v) say(`no ${k}`, S, p.rel); else (seen[v] = seen[v] || []).push(p.rel); }
    for (const v in seen) if (seen[v].length > 1) say(`the same ${k} on two pages`, S, `"${v.slice(0, 70)}": ${seen[v].slice(0, 4).join(', ')}${seen[v].length > 4 ? ' and ' + (seen[v].length - 4) + ' more' : ''}`);
  }
  for (const p of open) {
    const h1 = p.heads.filter(h => h.n === 1).length; if (h1 !== 1) say(`not one <h1> but ${h1}`, S, p.rel);
    if (!p.heads.some(h => h.n === 2)) say('no <h2>', S, p.rel);
    for (const h of p.heads) if (h.empty) say('an empty heading', S, `${p.rel} h${h.n}${h.id ? '#' + h.id : ''}`);
    if (p.canonical !== p.url) say('canonical is not the page itself', S, `${p.rel}: ${p.canonical || 'none'}`);
  }
  /* 2. links, places, parts */
  for (const p of all) {
    for (const href of p.links) {
      const t = target(S, p, href); if (!t) continue; const to = t.S.pages[t.rel];
      if (!t.S.files.has(t.rel)) { if (!t.S.files.has(t.rel + '/index.html')) say('a link to nothing', S, `${p.rel} -> ${href}`); else if (!p.hidden) say('a link without the / at the end (one more step for everyone)', S, `${p.rel} -> ${href}`); continue; }
      if (!to) continue;
      if (t.place && !to.ids.has(t.place) && !MADE(t.rel, t.place)) say('a link to a place that is not on the page', S, `${p.rel} -> ${href}`);
      if (t.S === S && to !== p && !p.hidden) { (come[t.rel] = come[t.rel] || []).push(p); if (/^free\/[^/]+\/index\.html$/.test(p.what) && p.what !== 'free/all-tools/index.html') topics[t.rel] = 1; }
    }
    for (const src of p.parts) { const t = target(S, p, src); if (t && !t.S.files.has(t.rel)) say('a picture, script or style that is not there', S, `${p.rel} -> ${src}`); }
  }
  for (const p of open) {
    if (p.what === 'index.html') continue;                                                                    /* the start page of each language */
    const near = (come[p.rel] || []).filter(q => q.what !== p.what && q.lang === p.lang);
    if (!near.length) say('no other page of its language links to it', S, `${p.rel}${(come[p.rel] || []).length ? ' (only its own pages in other languages, or pages of another language)' : ''}`);
    if (/^apps\/[^/]+\/index\.html$/.test(p.what) && !topics[p.rel]) say('a tool on no topic page', S, p.rel);
  }
  /* 3. language pairs: every page of the set gives the same set, stands on it itself, and speaks the language that is promised */
  let pairs = 0;
  for (const p of open) {
    const codes = Object.keys(p.alt); if (!codes.length) {
      const twin = SITES.find(s => s !== S).pages[p.rel]; if (S.id === 'world' && twin && !twin.hidden && /^(apps|free)\//.test(p.rel)) say('both sites have the page, but it names no languages', S, p.rel);
      continue;
    }
    if (!Object.values(p.alt).includes(p.url)) say('hreflang leaves out the page itself', S, p.rel);
    if (!p.alt['x-default']) say('hreflang without x-default', S, p.rel);
    const mine = JSON.stringify(codes.sort().map(c => [c, p.alt[c]]));
    for (const c of codes) {
      pairs++; if (!CODES.has(c)) say('an unknown language code', S, `${p.rel} ${c}`);
      const t = target(S, p, p.alt[c]), q = t && t.S.pages[t.rel];
      if (!q) { say('hreflang to a page that is not there', S, `${p.rel} ${c} ${p.alt[c]}`); continue; }
      if (q.hidden || q.canonical !== p.alt[c]) say('hreflang to a page that is not to be found', S, `${p.rel} ${c} ${p.alt[c]}`);
      if (q !== p && JSON.stringify(Object.keys(q.alt).sort().map(x => [x, q.alt[x]])) !== mine) say('a language pair that does not answer', S, `${p.rel} ${c} ${p.alt[c]}`);
      if (c !== 'x-default' && q.lang !== c.slice(0, 2)) say('hreflang names another language', S, `${p.rel} ${c} ${p.alt[c]}`);
    }
  }
  /* 4. the sitemap */
  const xml = S.files.has('sitemap.xml') ? fs.readFileSync(path.join(S.dir, 'sitemap.xml'), 'utf8') : '', locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => dec(m[1])), listed = new Set();
  if (!locs.length) say('no sitemap', S, 'sitemap.xml');
  for (const u of locs) {
    if (listed.has(u)) say('twice in the sitemap', S, u); listed.add(u);
    const t = u.startsWith(S.host) && target(S, { url: S.host }, u), q = t && S.pages[t.rel];
    if (!q) say('a sitemap line that is not a page', S, u); else if (q.hidden || q.canonical !== u) say('a sitemap line that search engines must not list', S, u);
  }
  for (const p of open) if (!listed.has(p.url)) say('missing in the sitemap', S, p.rel);
  if (!/^Sitemap: /m.test(S.files.has('robots.txt') ? fs.readFileSync(path.join(S.dir, 'robots.txt'), 'utf8') : '')) say('robots.txt does not name the sitemap', S, 'robots.txt');
  result.push(`${S.id}: ${open.length} pages, ${all.length - open.length} not for search, ${locs.length} in the sitemap, ${pairs} language links, ${Object.keys(come).length} pages linked`);
}
console.log(result.join('\n'));
let n = 0; for (const k of Object.keys(bad).sort()) { n += bad[k].length; console.log(`  ${k} (${bad[k].length}): ${bad[k].slice(0, SHOW).join('  |  ')}`); }
console.log(n ? `FAIL ${n} findings` : `PASS (${SITES.reduce((a, s) => a + Object.keys(s.pages).length, 0)} pages read)`);
process.exit(n ? 1 : 0);
