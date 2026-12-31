#!/usr/bin/env node
/* Search-engine audit of the whole static site: reads every HTML page from disk (no network) and checks what a
 * crawler sees before any script runs.
 *   node tools/seo_audit.js            summary on the console + tools/reports/seo_audit.json
 *   node tools/seo_audit.js --strict   exit 1 when there are errors (broken links, bad canonical / hreflang / JSON-LD)
 * Checks per page: <title> (present, length, duplicates), meta description (present, length, duplicates), canonical
 * (present, points at the page itself), hreflang (all 12 + x-default, every target exists and links back), <html lang>,
 * JSON-LD (parses; which types), Open Graph (title, description, url, image file exists), internal links (target file
 * exists), sitemap.xml (every indexable page listed, every listed URL exists), robots.txt, static <h1>, and the weight
 * of the home page (HTML + the scripts and styles it loads).
 * Pages for one question (quick/, tools/entries/) are held to more: title <= 60, description <= 155, all languages, the small tool in the page, FAQ data, and a way to them from the home page (errors, not notes).
 * Lengths are counted in characters; Google cuts titles at roughly 60 Latin characters and descriptions at about 160. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.env.EDU_ROOT || path.join(__dirname, '..'));
const SITE = 'https://apnipathshala.ai/';
const LANGS = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'];
const STRICT = process.argv.includes('--strict');
/* folders that are not pages of the site */
const SKIP_DIR = new Set(['tools', 'node_modules', '.git', 'firebase', 'docs', 'downloads', '_world_site']);        /* _world_site = the second site, tests/_world_site.check.js */
const SKIP_REL = [/^apps\/_template\//, /^guides\/_build\//, /^guides\/i18n\//];
/* short links and helper pages that are not meant for search results (they redirect, or say noindex) */
const isRedirect = html => /<meta[^>]+http-equiv=["']refresh/i.test(html) || /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html);

const pages = [];
(function walk(dir, rel) {
  for (const f of fs.readdirSync(dir).sort()) {
    if (f.startsWith('.')) continue;
    const p = path.join(dir, f), r = rel + f;
    const st = fs.statSync(p);
    if (st.isDirectory()) { if (!rel && SKIP_DIR.has(f)) continue; walk(p, r + '/'); }
    else if (/\.html$/i.test(f) && !SKIP_REL.some(re => re.test(r))) pages.push(r);
  }
})(ROOT, '');

const urlOf = rel => SITE + rel.replace(/(^|\/)index\.html$/, '$1');
const relOf = url => { let r = url.slice(SITE.length).split('#')[0].split('?')[0]; if (r === '' || r.endsWith('/')) r += 'index.html'; return r; };
const exists = rel => { try { return fs.statSync(path.join(ROOT, rel)).isFile(); } catch (e) { return false; } };
const dec = s => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const len = s => Array.from(s).length;
const attr = (tag, name) => { const m = tag.match(new RegExp('\\s' + name + '=(?:"([^"]*)"|\'([^\']*)\')', 'i')); return m ? dec(m[1] !== undefined ? m[1] : m[2]) : null; };
const metas = (head, key, val) => (head.match(/<meta\b[^>]*>/gi) || []).filter(t => (attr(t, key) || '').toLowerCase() === val).map(t => attr(t, 'content') || '');
const kind = rel => {
  const m = rel.match(/^(?:(hi|bn|mr|gu|pa|or|ta|te|kn|ml|ur)\/)?(.*)$/), rest = m[2];
  if (/^apps\/[^/]+\/index\.html$/.test(rest)) return 'app';
  if (/^free\//.test(rest)) return 'hub';
  if (/^quick\//.test(rest)) return 'quick';
  if (/^guides\//.test(rel)) return 'guide';
  if (/^legal\//.test(rel)) return 'legal';
  if (rest === 'index.html') return 'home';
  return 'site';
};
const langOf = rel => { let m = rel.match(/^(hi|bn|mr|gu|pa|or|ta|te|kn|ml|ur)\//); if (m) return m[1]; m = rel.match(/^guides\/(hi|bn|mr|gu|pa|or|ta|te|kn|ml|ur)\//); return m ? m[1] : 'en'; };

const info = {}, errors = [], warns = [];
const err = (rel, msg) => errors.push(rel + ': ' + msg), warn = (rel, msg) => warns.push(rel + ': ' + msg);
for (const rel of pages) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const head = (html.match(/<head[\s\S]*?<\/head>/i) || [''])[0];
  const body = html.slice(html.indexOf('</head>') + 7);
  const p = info[rel] = { rel, url: urlOf(rel), kind: kind(rel), lang: langOf(rel), bytes: Buffer.byteLength(html), redirect: isRedirect(html) };
  p.title = dec(((head.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').trim());
  p.desc = (metas(head, 'name', 'description')[0] || '').trim();
  p.htmlLang = (html.match(/<html[^>]*\slang="([^"]+)"/i) || [])[1] || '';
  p.canonical = ((head.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i) || [])[0] || '').replace(/^$/, '');
  p.canonical = p.canonical ? attr(p.canonical, 'href') : '';
  p.hreflang = {};
  for (const t of head.match(/<link\b[^>]*rel=["']alternate["'][^>]*>/gi) || []) { const h = attr(t, 'hreflang'); if (h) p.hreflang[h] = attr(t, 'href'); }
  if (p.hreflang['en-IN']) { p.hreflang.en = p.hreflang['x-default'] = p.hreflang['en-IN']; delete p.hreflang['en-IN']; }        /* a page that the world site has too (tools/world/index.js, alternates): that one is checked by tests/_world_site.check.js */
  p.og = { title: metas(head, 'property', 'og:title')[0], desc: metas(head, 'property', 'og:description')[0], url: metas(head, 'property', 'og:url')[0], image: metas(head, 'property', 'og:image')[0], locale: metas(head, 'property', 'og:locale')[0] };
  p.twitter = metas(head, 'name', 'twitter:card')[0] || '';
  p.ld = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try {
      const j = JSON.parse(m[1]);
      (function types(o) { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(types); if (o['@type']) p.ld.push([].concat(o['@type']).join('+')); if (o['@graph']) types(o['@graph']); })(j);
      p.ldBytes = (p.ldBytes || 0) + m[1].length;
    } catch (e) { err(rel, 'JSON-LD does not parse: ' + e.message.slice(0, 60)); }
  }
  /* what is in the body before scripts run */
  const text = body.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ');
  p.h1 = (text.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi) || []).filter(h => !/^<h1[^>]*\bprint-only\b/i.test(h)).map(h => dec(h.replace(/<[^>]+>/g, '')).trim());
  p.words = dec(text.replace(/<[^>]+>/g, ' ')).split(/\s+/).filter(Boolean).length;
  p.links = [];
  for (const m of text.matchAll(/<a\b[^>]*\shref="([^"]*)"/gi)) p.links.push(dec(m[1]));
  p.scripts = [...html.matchAll(/<script\b[^>]*\ssrc="([^"]*)"/gi)].map(m => m[1]);
  p.entry = /<section\b[^>]*\sdata-entry="[a-z-]+"/.test(text);
  p.styles = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/gi)].map(m => attr(m[0], 'href'));
}

/* ---------- per-page checks ---------- */
const indexable = pages.filter(r => !info[r].redirect);
const dupe = (field) => { const by = {}; for (const r of indexable) { const v = info[r][field]; if (v) (by[v] = by[v] || []).push(r); } return Object.entries(by).filter(([, l]) => l.length > 1); };
const stat = { pages: pages.length, indexable: indexable.length, byKind: {}, noTitle: 0, titleLong: 0, titleShort: 0, noDesc: 0, descLong: 0, descShort: 0, noCanonical: 0, canonicalOther: 0,
  noHreflang: 0, hreflangIncomplete: 0, hreflangBroken: 0, hreflangNoReturn: 0, langMismatch: 0, noLd: 0, noOg: 0, ogImageMissing: 0, noH1: 0, brokenLinks: 0, notInSitemap: 0, sitemapMissingFile: 0 };
const titleLens = [], descLens = [], longTitleBy = {}, longDescBy = {};
const tally = (o, p) => { const k = p.kind + (p.lang === 'en' ? ':en' : ':other'); o[k] = (o[k] || 0) + 1; };
for (const rel of indexable) {
  const p = info[rel];
  stat.byKind[p.kind] = (stat.byKind[p.kind] || 0) + 1;
  if (!p.title) { stat.noTitle++; err(rel, 'no <title>'); }
  else { const n = len(p.title); titleLens.push(n); if (n > 65) { stat.titleLong++; tally(longTitleBy, p); if (p.lang === 'en') warn(rel, `title is ${n} characters: "${p.title}"`); } if (n < 20) { stat.titleShort++; warn(rel, `title is only ${n} characters: "${p.title}"`); } }
  if (!p.desc) { stat.noDesc++; warn(rel, 'no meta description'); }
  else { const n = len(p.desc); descLens.push(n); if (n > 170) { stat.descLong++; tally(longDescBy, p); } if (n < 70) stat.descShort++; }
  if (!p.canonical) { stat.noCanonical++; warn(rel, 'no canonical'); }
  else if (p.canonical !== p.url) { stat.canonicalOther++; warn(rel, 'canonical points elsewhere: ' + p.canonical); }
  if (p.htmlLang !== p.lang && p.kind !== 'legal') { stat.langMismatch++; warn(rel, `<html lang="${p.htmlLang}"> on a ${p.lang} page`); }
  const hl = Object.keys(p.hreflang);
  if (!hl.length) stat.noHreflang++;
  else {
    const teaches = (/^(?:\w\w\/)?learn\/([a-z]+)\/index\.html$/.exec(rel) || [])[1], SLUG = require('./learn').SLUG;      /* a page that teaches Tamil has no Tamil version */
    const own = /^(hi\/)?ai\/index\.html$/.test(rel) ? ['en', 'hi'] : teaches ? LANGS.filter(l => SLUG[l] !== teaches) : LANGS;      /* the AI assistant page has its old address in English and Hindi */
    if (own.some(l => !p.hreflang[l]) || !p.hreflang['x-default']) { stat.hreflangIncomplete++; warn(rel, 'hreflang set is incomplete: ' + hl.join(' ')); }
    if (p.hreflang[p.lang] !== p.url) { stat.hreflangBroken++; err(rel, `hreflang ${p.lang} is not this page: ${p.hreflang[p.lang]}`); }
    for (const l of hl) {
      const target = p.hreflang[l];
      if (!target || target.indexOf(SITE) !== 0) continue;
      const tr = relOf(target);
      if (!info[tr]) { stat.hreflangBroken++; err(rel, `hreflang ${l} target is missing: ${target}`); }
      else if (l !== 'x-default' && info[tr].hreflang[p.lang] !== p.url) { stat.hreflangNoReturn++; err(rel, `hreflang ${l} target does not link back`); }
    }
  }
  if (!p.ld.length) stat.noLd++;
  if (!p.og.title || !p.og.image) stat.noOg++;
  else if (p.og.image.indexOf(SITE) === 0 && !exists(relOf(p.og.image))) { stat.ogImageMissing++; err(rel, 'og:image file is missing: ' + p.og.image); }
  if (!p.h1.filter(Boolean).length) stat.noH1++;
  if (p.kind === 'quick') {
    if (len(p.title) > 60 || len(p.desc) > 155 || !p.desc) err(rel, `title ${len(p.title)} (60) or description ${len(p.desc)} (155) letters`);
    if (hl.length < LANGS.length + 1) err(rel, 'not in all languages: ' + hl.join(' '));
    if (p.h1.filter(Boolean).length !== 1 || p.canonical !== p.url) err(rel, 'heading or canonical is wrong');
    if (!/quick\/index\.html$/.test(rel) && (!p.entry || !p.ld.includes('FAQPage'))) err(rel, 'no small tool or no questions in the page');
  }
  for (const href of p.links) {
    if (!href || /^(#|mailto:|tel:|javascript:|data:|whatsapp:)/i.test(href)) continue;
    let target;
    if (/^https?:\/\//i.test(href)) { if (href.indexOf(SITE) !== 0) continue; target = relOf(href); }
    else if (href.startsWith('//')) continue;
    else {
      const base = href.startsWith('/') ? '' : path.posix.dirname(rel) + '/';
      let t = path.posix.normalize(base + href.replace(/^\//, '').split('#')[0].split('?')[0]);
      if (t === '.' || t === './') t = '';
      if (t.startsWith('..')) continue;
      if (t === '' || href.split('#')[0].split('?')[0].endsWith('/')) t = (t ? t.replace(/\/$/, '') + '/' : '') + 'index.html';
      target = t;
    }
    if (!exists(target) && !(fs.existsSync(path.join(ROOT, target)) && exists(target + '/index.html'))) { stat.brokenLinks++; err(rel, 'broken link: ' + href); }
  }
}
const dupTitles = dupe('title'), dupDescs = dupe('desc');

/* ---------- sitemap + robots ---------- */
let sitemapUrls = [];
try { sitemapUrls = [...fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => dec(m[1])); } catch (e) { err('sitemap.xml', 'cannot be read'); }
const inMap = new Set(sitemapUrls);
for (const u of sitemapUrls) if (u.indexOf(SITE) === 0 && !exists(relOf(u))) { stat.sitemapMissingFile++; err('sitemap.xml', 'lists a page that does not exist: ' + u); }
const notListed = indexable.filter(r => !inMap.has(info[r].url) && info[r].canonical === info[r].url);
stat.notInSitemap = notListed.length;
const robots = (() => { try { return fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8'); } catch (e) { return ''; } })();
if (!/^Sitemap:\s*https:\/\/apnipathshala\.ai\/sitemap\.xml/m.test(robots)) err('robots.txt', 'no Sitemap line');

/* ---------- how many clicks from the home page (static links only) ---------- */
const depth = { 'index.html': 0 }; let frontier = ['index.html'];
const linkTargets = rel => {
  const out = [];
  for (const href of info[rel].links) {
    if (!href || /^(#|mailto:|tel:|javascript:|data:|https?:|\/\/)/i.test(href)) { if (href && href.indexOf(SITE) === 0) out.push(relOf(href)); continue; }
    let t = path.posix.normalize(path.posix.dirname(rel) + '/' + href.split('#')[0].split('?')[0]);
    if (t.startsWith('..')) continue;
    if (t === '.' || t === './') t = 'index.html';
    else if (!/\.html$/.test(t)) t = t.replace(/\/$/, '') + '/index.html';
    out.push(t);
  }
  return out;
};
while (frontier.length) { const next = []; for (const r of frontier) for (const t of linkTargets(r)) if (info[t] && depth[t] === undefined) { depth[t] = depth[r] + 1; next.push(t); } frontier = next; }
const enApps = indexable.filter(r => info[r].kind === 'app' && info[r].lang === 'en');
const depthHist = {}; for (const r of enApps) { const d = depth[r] === undefined ? 'unreachable' : depth[r]; depthHist[d] = (depthHist[d] || 0) + 1; }
const orphans = indexable.filter(r => depth[r] === undefined), orphan = orphans.length;
for (const r of orphans) if (info[r].kind === 'quick' && info[r].lang === 'en') err(r, 'no page links here');
const orphanKinds = {}; for (const r of orphans) { const k = info[r].kind + (info[r].lang === 'en' ? '' : ':other-language'); orphanKinds[k] = (orphanKinds[k] || 0) + 1; }

/* ---------- home page weight ---------- */
function weight(rel) {
  const p = info[rel]; if (!p) return null;
  const local = u => u && !/^(https?:)?\/\//i.test(u);
  const size = u => { try { return fs.statSync(path.join(ROOT, path.posix.normalize(path.posix.dirname(rel) + '/' + u.split('?')[0]))).size; } catch (e) { return 0; } };
  const js = p.scripts.filter(local).map(u => [u, size(u)]), css = p.styles.filter(local).map(u => [u, size(u)]);
  const sum = a => a.reduce((t, x) => t + x[1], 0);
  return { html: p.bytes, jsonld: p.ldBytes || 0, staticLinks: p.links.length, js: sum(js), css: sum(css), total: p.bytes + sum(js) + sum(css), files: js.concat(css).sort((a, b) => b[1] - a[1]).slice(0, 8) };
}
const home = weight('index.html'), homeHi = weight('hi/index.html');

const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; };
const report = {
  at: new Date().toISOString(), stat,
  titles: { median: pct(titleLens, .5), p90: pct(titleLens, .9), max: Math.max(0, ...titleLens), duplicates: dupTitles.length, over65By: longTitleBy },
  descriptions: { median: pct(descLens, .5), p90: pct(descLens, .9), max: Math.max(0, ...descLens), duplicates: dupDescs.length, over170By: longDescBy },
  sitemap: { urls: sitemapUrls.length, notListed: notListed.slice(0, 40) },
  reach: { clicksFromHomeToEnglishApps: depthHist, pagesNotReachableByStaticLinks: orphan, notReachableByKind: orphanKinds, notReachableSample: orphans.slice(0, 25) },
  home, homeHi,
  jsonldTypes: (() => { const by = {}; for (const r of indexable) for (const t of info[r].ld) { const k = info[r].kind + ':' + t; by[k] = (by[k] || 0) + 1; } return by; })(),
  duplicateTitles: dupTitles.slice(0, 30).map(([t, l]) => ({ title: t, pages: l.slice(0, 6), n: l.length })),
  duplicateDescriptions: dupDescs.slice(0, 30).map(([t, l]) => ({ desc: t.slice(0, 90), pages: l.slice(0, 6), n: l.length })),
  errors: errors.slice(0, 400), errorCount: errors.length, warnings: warns.slice(0, 400), warningCount: warns.length
};
fs.mkdirSync(path.join(__dirname, 'reports'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'reports', 'seo_audit.json'), JSON.stringify(report, null, 1));

const kb = n => (n / 1024).toFixed(0) + ' KB';
console.log(`pages: ${stat.pages} (${stat.indexable} indexable) ` + Object.entries(stat.byKind).map(([k, n]) => k + ' ' + n).join(', '));
console.log(`titles: median ${report.titles.median}, longest ${report.titles.max} characters; over 65: ${stat.titleLong} ${JSON.stringify(longTitleBy)}; missing: ${stat.noTitle}; duplicated: ${dupTitles.length}`);
console.log(`descriptions: median ${report.descriptions.median}, longest ${report.descriptions.max}; over 170: ${stat.descLong} ${JSON.stringify(longDescBy)}; under 70: ${stat.descShort}; missing: ${stat.noDesc}; duplicated: ${dupDescs.length}`);
console.log(`canonical: missing ${stat.noCanonical}, pointing elsewhere ${stat.canonicalOther}`);
console.log(`hreflang: pages without ${stat.noHreflang}, incomplete ${stat.hreflangIncomplete}, broken ${stat.hreflangBroken}, no return link ${stat.hreflangNoReturn}; <html lang> mismatch ${stat.langMismatch}`);
console.log(`structured data: pages without JSON-LD ${stat.noLd}; Open Graph missing ${stat.noOg}, image file missing ${stat.ogImageMissing}`);
console.log(`static <h1> missing: ${stat.noH1}; broken internal links: ${stat.brokenLinks}`);
console.log(`sitemap: ${sitemapUrls.length} URLs; indexable pages not listed ${stat.notInSitemap}; listed but missing ${stat.sitemapMissingFile}`);
console.log(`clicks from home to English app pages (static links): ${JSON.stringify(depthHist)}; pages no static link reaches: ${orphan} ${JSON.stringify(orphanKinds)}`);
if (home) console.log(`home page: HTML ${kb(home.html)} (JSON-LD ${kb(home.jsonld)}, ${home.staticLinks} static links) + JS ${kb(home.js)} + CSS ${kb(home.css)} = ${kb(home.total)} before compression; biggest: ${home.files.slice(0, 4).map(f => f[0] + ' ' + kb(f[1])).join(', ')}`);
console.log(`${errors.length} errors, ${warns.length} warnings (details: tools/reports/seo_audit.json)`);
if (errors.length) console.log(errors.slice(0, 12).map(e => '  ! ' + e).join('\n'));
if (STRICT && errors.length) process.exit(1);
