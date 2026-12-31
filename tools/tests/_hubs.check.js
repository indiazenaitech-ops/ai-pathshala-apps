#!/usr/bin/env node
/* Check the navigation: the home page's tiles and search, and the topic pages (tools/build_hubs.js).
 *   node tools/tests/_hubs.check.js            every topic page in en, hi and ur + four of them in the other 9 languages
 *   node tools/tests/_hubs.check.js --all      every topic page in all 12 languages (all topics x 12 pages, slower)
 * At phone width (390 px): the page loads with no errors, opens in its language (Urdu right to left), keeps its own
 * title, has a heading in the right script, does not scroll sideways, lists exactly the tools tools/hubs.js says, and
 * every link on it leads to a page that exists. Then: "search in this list", the language switch (opens that
 * language's page), the home page (tiles, old ?cat= links, search and clearing it, in en / hi / ur) and a topic page
 * opened from a downloaded folder (file://). Screenshots: tools/shots/hubs/. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const { chromium } = require('../node_modules/playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const CHROME = require('../chrome-path')();
const H = require('../hubs');
const H8 = H.HUBS.filter(h => h.kind === 'task').length;
const ALL = process.argv.includes('--all');
const LANGS = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'];
const FULL = ['en', 'hi', 'ur'], SAMPLE = ['pdf-tools', 'for-students', 'typing-tools', 'all-tools'];
const SCRIPT = { hi: /[ऀ-ॿ]/, mr: /[ऀ-ॿ]/, bn: /[ঀ-৿]/, pa: /[਀-੿]/, gu: /[઀-૿]/, or: /[଀-୿]/, ta: /[஀-௿]/, te: /[ఀ-౿]/, kn: /[ಀ-೿]/, ml: /[ഀ-ൿ]/, ur: /[؀-ۿ]/ };
const SHOTS = path.join(__dirname, '..', 'shots', 'hubs');
const apps = (() => { const sb = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'catalog.js'), 'utf8'), sb); return sb.window.EDU_CATALOG; })();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const errors = []; let ok = 0;
const check = (cond, msg) => { if (cond) ok++; else errors.push(msg); };
/* does a link on the page at `rel` lead to a file of the site? */
const exists = (base, href) => {
  if (!href.startsWith(base)) return true;                 /* another site (YouTube, the public address of a language page) */
  let p = decodeURIComponent(href.slice(base.length).split('#')[0].split('?')[0]);
  if (p === '' || p.endsWith('/')) p += 'index.html';
  return fs.existsSync(path.join(ROOT, p));
};

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  await new Promise(res => srv.listen(0, '127.0.0.1', res));
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const open = async (rel, viewport) => {
    const ctx = await browser.newContext({ viewport: viewport || { width: 390, height: 844 }, locale: 'en-IN' });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push('page error: ' + String(e).slice(0, 160)));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
    page.on('response', r => { if (r.url().startsWith(base) && r.status() >= 400) errs.push(r.status() + ' ' + r.url().slice(base.length)); });
    await page.goto(base + rel, { waitUntil: 'load' }); await page.waitForTimeout(350);
    return { ctx, page, errs };
  };

  /* several pages at the same time; each has its own browser context, so they do not touch each other */
  const pool = async (jobs, fn) => { await Promise.all(Array.from({ length: 6 }, async () => { for (let j; (j = jobs.shift());) await fn(...j); })); };

  /* ---------- topic pages ---------- */
  await pool(LANGS.flatMap(l => H.HUBS.filter(h => ALL || FULL.includes(l) || SAMPLE.includes(h.id)).map(h => [l, h])), async (l, h) => {
    const rel = H.path(h.id, l), where = rel;
    const staticTitle = ((fs.readFileSync(path.join(ROOT, rel, 'index.html'), 'utf8').match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    const { ctx, page, errs } = await open(rel + (l === 'en' ? '?lang=en' : ''));
    const s = await page.evaluate(() => ({ lang: window.EDU && EDU.lang, html: document.documentElement.lang, dir: document.documentElement.dir, title: document.title, ready: !!window.EDU_READY,
      h1s: [...document.querySelectorAll('h1')].map(e => e.textContent.trim()).filter(Boolean), cards: document.querySelectorAll('.hub-apps > li').length,
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, nav: !!document.querySelector('.edu-nav'), foot: !!document.querySelector('.edu-foot'),
      links: [...document.querySelectorAll('main a[href]')].map(a => a.href), filter: !document.getElementById('hub-filter').hidden }));
    errs.forEach(e => errors.push(where + ': ' + e));
    check(s.ready && s.nav && s.foot, `${where}: the site header and footer did not appear`);
    check(s.lang === l && s.html === l, `${where}: language is ${s.lang}/${s.html}`);
    check(l !== 'ur' || s.dir === 'rtl', `${where}: Urdu page is not right-to-left`);
    check(s.h1s.length === 1, `${where}: ${s.h1s.length} headings (h1), expected 1`);
    check(l === 'en' || (s.h1s[0] && SCRIPT[l].test(s.h1s[0])), `${where}: heading is not in the ${l} script: "${s.h1s[0]}"`);
    check(s.title === staticTitle && s.title.length > 10, `${where}: title changed to "${s.title}"`);
    check(s.sw <= s.cw + 1, `${where}: scrolls sideways at 390 px (${s.sw} > ${s.cw})`);
    check(s.cards === H.appsOf(h, apps).length && s.cards > 0, `${where}: ${s.cards} tools listed, expected ${H.appsOf(h, apps).length}`);
    check(s.filter === (s.cards >= 10), `${where}: "search in this list" should ${s.cards >= 10 ? '' : 'not '}show for ${s.cards} tools`);
    const dead = s.links.filter(u => !exists(base, u));
    check(!dead.length, `${where}: ${dead.length} links lead nowhere: ${dead.slice(0, 3).join(' ')}`);
    if (['pdf-tools', 'for-students', 'all-tools'].includes(h.id) && FULL.includes(l)) await page.screenshot({ path: path.join(SHOTS, `${h.id}-${l}-mobile.png`), fullPage: h.id !== 'all-tools' });
    await ctx.close();
  });

  /* ---------- "search in this list" + language switch ---------- */
  {
    const { ctx, page, errs } = await open('free/all-tools/?lang=en');
    const total = await page.locator('.hub-apps > li').count();
    await page.fill('#hub-q', 'pdf'); await page.waitForTimeout(150);
    const shown = await page.locator('.hub-apps > li:not([hidden])').count();
    const groups = await page.locator('.hub-group:not([hidden])').count();
    check(shown > 2 && shown < total / 3, `all-tools: searching "pdf" shows ${shown} of ${total}`);
    check(groups > 0 && groups < 13, `all-tools: ${groups} category blocks left after searching "pdf"`);
    await page.fill('#hub-q', 'zzzzqq'); await page.waitForTimeout(150);
    check(await page.locator('#hub-none').isVisible(), 'all-tools: no "nothing matches" message');
    await page.fill('#hub-q', ''); await page.waitForTimeout(150);
    check(await page.locator('.hub-apps > li:not([hidden])').count() === total, 'all-tools: clearing the search does not bring the list back');
    errs.forEach(e => errors.push('all-tools search: ' + e));
    await ctx.close();
  }
  for (const [from, to, want] of [['free/pdf-tools/?lang=en', 'hi', 'hi/free/pdf-tools/'], ['hi/free/pdf-tools/', 'ur', 'ur/free/pdf-tools/'], ['ur/free/calculators/', 'en', 'free/calculators/']]) {
    const { ctx, page } = await open(from);
    await page.selectOption('#edu-lang', to); await page.waitForTimeout(900);
    const u = page.url().slice(base.length).split('?')[0], lang = await page.evaluate(() => document.documentElement.lang);
    check(u === want && lang === to, `language switch on ${from} to ${to}: landed on ${u} (${lang})`);
    await ctx.close();
  }
  { /* a saved language follows the visitor to a topic page opened in English */
    const { ctx, page } = await open('library.html?lang=ta');
    await page.evaluate(() => EDU.setLang('ta'));
    await page.goto(base + 'free/calculators/', { waitUntil: 'load' }); await page.waitForTimeout(900);
    check(page.url().slice(base.length).split('?')[0] === 'ta/free/calculators/', 'a visitor who chose Tamil is not taken to the Tamil topic page: ' + page.url());
    await ctx.close();
  }

  /* ---------- home page ---------- */
  await pool(FULL.flatMap(l => [`library.html?lang=${l}`].concat(l === 'en' ? [] : [l + '/library.html']).map(rel => [l, rel])), async (l, rel) => {
    const where = 'home ' + rel;
    const { ctx, page, errs } = await open(rel);
    await page.waitForFunction(() => !!window.EDU_CAT && window.EDU_CAT.lang === document.documentElement.lang, null, { timeout: 8000 }).catch(() => errors.push(where + ': the search data (catalog/<lang>.js) did not load'));
    await page.waitForTimeout(300);
    const s = await page.evaluate(() => ({ lang: document.documentElement.lang, tiles: document.querySelectorAll('#browse .nav-tile').length,
      who: document.querySelectorAll('#who .nav-tile').length, tasks: document.querySelectorAll('#tasks .nav-tile').length, cats: document.querySelectorAll('#cats .nav-tile').length,
      links: [...document.querySelectorAll('#browse a[href], #site-langs a[href]')].map(a => a.href), cardsOnPage: document.querySelectorAll('.app-card').length,
      pop: document.querySelectorAll('#row-pop .mini').length, neu: document.querySelectorAll('#row-new .mini').length, h1: document.getElementById('home-title').textContent.trim(),
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, height: document.documentElement.scrollHeight, names: [...document.querySelectorAll('#browse .nt-tx b')].map(e => e.textContent.trim()) }));
    errs.forEach(e => errors.push(where + ': ' + e));
    check(s.lang === l, `${where}: language is ${s.lang}`);
    check(s.who === 6 && s.tasks === H8 && s.cats === 14, `${where}: tiles ${s.who}/${s.tasks}/${s.cats}, expected 6/${H8}/14`);
    check(s.cardsOnPage === 0, `${where}: ${s.cardsOnPage} tool cards on the page before any search (it should be navigation only)`);
    check(s.pop >= 6 && s.neu >= 4, `${where}: rows have ${s.pop} popular and ${s.neu} new tools`);
    check(s.sw <= s.cw + 1, `${where}: scrolls sideways at 390 px`);
    check(l === 'en' || s.names.every(n => SCRIPT[l].test(n) || /^[A-Z0-9 &]+$/.test(n)), `${where}: tile names not in the ${l} script: ${(SCRIPT[l] ? s.names.filter(n => !SCRIPT[l].test(n)) : []).slice(0, 4).join(' | ')}`);
    check(l === 'en' || SCRIPT[l].test(s.h1), `${where}: heading not in the ${l} script`);
    const dead = s.links.filter(u => !exists(base, u));
    check(!dead.length, `${where}: ${dead.length} links lead nowhere: ${dead.slice(0, 3).join(' ')}`);
    /* every tile opens the page of the language on screen */
    const wrong = s.links.filter(u => u.startsWith(base) && /\/(free|apps)\//.test(u) && (l === 'en' ? /^(hi|ur|bn|mr|gu|pa|or|ta|te|kn|ml)\//.test(u.slice(base.length)) : !u.slice(base.length).startsWith(l + '/')));
    check(!wrong.length, `${where}: ${wrong.length} links open another language's page: ${wrong.slice(0, 2).join(' ')}`);
    /* search */
    await page.fill('#q', 'pdf'); await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({ cards: document.querySelectorAll('#list .app-card').length, browse: document.getElementById('browse').hidden, hubs: document.querySelectorAll('#res-hubs a').length, first: (document.querySelector('#list .app-card') || {}).href || '' }));
    check(r.cards >= 4 && r.browse && r.hubs >= 1, `${where}: searching "pdf" gave ${r.cards} tools, ${r.hubs} topics, navigation hidden: ${r.browse}`);
    check(exists(base, r.first), `${where}: first search result leads nowhere: ${r.first}`);
    if (rel.startsWith('library')) await page.screenshot({ path: path.join(SHOTS, `home-search-${l}-mobile.png`) });
    await page.click('#clear-q'); await page.waitForTimeout(250);
    const c = await page.evaluate(() => ({ browse: document.getElementById('browse').hidden, results: document.getElementById('results').hidden, q: document.getElementById('q').value }));
    check(!c.browse && c.results && c.q === '', `${where}: clearing the search does not bring the navigation back`);
    if (rel.startsWith('library')) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: path.join(SHOTS, `home-${l}-mobile.png`), fullPage: true }); }
    await ctx.close();
  });
  for (const [rel, want] of [['index.html?cat=math', 'free/maths-tools/'], ['hi/?cat=everyday', 'hi/free/everyday-tools/'], ['index.html?for=business', 'free/business-tools/']]) {
    const { ctx, page } = await open(rel); await page.waitForTimeout(600);
    check(page.url().slice(base.length).split('?')[0] === want, `old link ${rel} should open ${want}, opened ${page.url().slice(base.length)}`);
    await ctx.close();
  }
  { /* a language chosen on another language's home page (test server, downloaded copy): the tiles follow it */
    const { ctx, page } = await open('hi/library.html');
    await page.evaluate(() => EDU.setLang('ta')); await page.waitForTimeout(900);
    const hrefs = await page.evaluate(() => [...document.querySelectorAll('#browse .nav-tile, #browse .mini')].map(a => a.href));
    check(hrefs.length > 30 && hrefs.every(u => /^ta\/(free|apps|charts|learn|forms|letters|speeches|calendar-2027|vedic-maths|voice-apps|quick)\//.test(u.slice(base.length)) && exists(base, u)), 'home hi/ switched to Tamil: links do not open the Tamil pages: ' + hrefs.find(u => !/^ta\//.test(u.slice(base.length))));
    await ctx.close();
  }
  { /* desktop screenshots for a human to look at */
    for (const l of FULL) { const { ctx, page } = await open(`library.html?lang=${l}`, { width: 1280, height: 800 }); await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOTS, `home-${l}-desktop.png`), fullPage: true }); await ctx.close(); }
    const { ctx, page } = await open('free/for-teachers/?lang=en', { width: 1280, height: 800 }); await page.screenshot({ path: path.join(SHOTS, 'for-teachers-en-desktop.png'), fullPage: true }); await ctx.close();
  }

  /* ---------- from a downloaded folder (file://) ---------- */
  for (const rel of ['free/pdf-tools/index.html', 'hi/free/pdf-tools/index.html', 'index.html']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', e => errs.push(String(e).slice(0, 160)));
    await page.goto('file:///' + path.join(ROOT, rel).replace(/\\/g, '/') + (rel === 'index.html' ? '?lang=en' : ''), { waitUntil: 'load' }); await page.waitForTimeout(900);
    const s = await page.evaluate(() => ({ ready: !!window.EDU_READY, hrefs: [...document.querySelectorAll('main a.hub-app, #browse a.nav-tile, main .nav-tile')].map(a => a.getAttribute('href')) }));
    check(s.ready && !errs.length, `file:// ${rel}: did not start (${errs.join(' | ')})`);
    check(s.hrefs.length > 0 && s.hrefs.every(h => /index\.html(\?|$)/.test(h)), `file:// ${rel}: links without index.html: ${s.hrefs.filter(h => !/index\.html/.test(h)).slice(0, 3).join(' ')}`);
    await ctx.close();
  }

  await browser.close(); srv.close();
  errors.slice(0, 60).forEach(e => console.log('error  ' + e));
  console.log(`=== navigation and topic pages: ${errors.length ? 'FAIL' : 'PASS'} (${ok} checks ok, ${errors.length} errors) ===  screenshots: tools/shots/hubs/`);
  process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
