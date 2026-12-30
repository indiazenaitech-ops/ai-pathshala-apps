/* node tools/tests/_full.check.js: a tool fills a phone's whole screen. Opened from one of our pages: at the first touch; anywhere: with the button in the header.
 * A tool's own full screen and its projector view still work on top of it, and a computer sees no change. Pictures: tools/shots/full-*.png
 * Parts to run side by side: --part use | views | header (none = all three). */
const { chromium } = require('../node_modules/playwright-core'), path = require('path'), R = path.resolve(__dirname, '..', '..');
const PORT = Number(require('child_process').execFileSync(process.execPath, ['-e', "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})"])), sv = require('child_process').spawn(process.execPath, [path.join(R, 'tools/serve.js'), String(PORT)], { stdio: 'ignore' }); process.on('exit', () => sv.kill());
const at = process.argv.indexOf('--part'), PART = n => at < 0 || process.argv[at + 1] === n;
const B = 'http://localhost:' + PORT + '/', LANGS = ['', 'hi/', 'bn/', 'mr/', 'gu/', 'pa/', 'or/', 'ta/', 'te/', 'kn/', 'ml/', 'ur/'];
(async () => {
  await new Promise(r => setTimeout(r, 700)); const b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }); let bad = 0; const say = (ok, what) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + what); };
  const phone = async (w = 390, h = 700) => { const c = await b.newContext({ viewport: { width: w, height: h }, screen: { width: w, height: h + 140 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.setDefaultTimeout(20000); await c.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p; };
  const go = async (p, u, from) => { await p.goto(B + u, { waitUntil: 'load', referer: from ? B + 'free/games/' : undefined }); await p.waitForSelector('html.edu-shown', { state: 'attached' }); await p.waitForTimeout(400); };
  /* real = what the browser shows, seen = what a tool is told */
  const st = p => p.evaluate(() => { const g = Object.getOwnPropertyDescriptor(Document.prototype, 'fullscreenElement').get, n = e => e ? e.id || e.tagName : ''; return { real: n(g.call(document)), seen: n(document.fullscreenElement), cls: document.documentElement.classList.contains('edu-fullscreen-on'), pref: localStorage.getItem('edu.full') }; });
  const is = async (p, real, seen, what) => { await p.waitForTimeout(500); const s = await st(p); say(s.real === real && s.seen === seen, what + '  ' + JSON.stringify(s)); return s; };
  const plain = p => p.touchscreen.tap(195, 612), out = p => p.evaluate(() => Document.prototype.exitFullscreen.call(document));

  if (PART('use')) { const p = await phone(); await go(p, 'apps/chess/'); await p.tap('.edu-title'); await is(p, '', '', 'from a search engine: a touch changes nothing');
    await p.tap('#edu-full'); let s = await is(p, 'HTML', '', 'the button in the header: the page has the screen'); say(s.pref === '1' && !s.cls, 'remembered; the tool is not told');
    say(await p.isVisible('.edu-top') && await p.isVisible('#edu-tabs'), 'header and tabs stay'); await p.tap('#edu-tab-more'); await p.waitForTimeout(300); say(await p.isVisible('.edu-sheet .edu-related'), 'the More tab is complete'); await p.tap('#edu-tab-more');
    await p.screenshot({ path: path.join(R, 'tools/shots/full-on.png') });
    await p.tap('#edu-full'); s = await is(p, '', '', 'the button again: back to normal'); say(s.pref === '0', 'remembered');
    await go(p, 'apps/sudoku/', true); await p.tap('.edu-title'); await is(p, '', '', 'who switched it off is left alone'); say(!p.errs.length, 'no page errors ' + p.errs.join(' | ')); await p.context().close(); }

  if (PART('use')) { const p = await phone(); await p.goto(B + 'free/games/', { waitUntil: 'load' }); await p.tap('a[href*="apps/chess/"]'); await p.waitForSelector('html.edu-shown', { state: 'attached' }); await p.waitForTimeout(400);
    await p.tap('.edu-title'); await is(p, 'HTML', '', 'opened from our page: the first touch fills the screen');
    const btn = p.locator('.board-card button', { hasText: 'Full screen' }).first(); await btn.tap(); const s = await st(p); await p.waitForTimeout(500); const n = await st(p); say(n.real && n.real !== 'HTML' && n.seen === n.real, "chess's own full screen on top of it " + JSON.stringify(n));
    await p.evaluate(() => EDU.fullscreen()); await is(p, 'HTML', '', 'closing it leaves the page on the whole screen');
    await out(p); await is(p, '', '', "the phone's own Back leaves it"); await go(p, 'apps/sudoku/', true); await p.tap('.edu-title'); await is(p, 'HTML', '', 'the next tool does it again');
    await out(p); await p.waitForTimeout(6300); say((await st(p)).pref === '0', 'who leaves it and stays is not asked again'); say(!p.errs.length, 'no page errors ' + p.errs.join(' | ')); await p.context().close(); }

  if (PART('views')) { const p = await phone(); await go(p, 'apps/emi-savings-calculator/', true); const inp = p.locator('#app input:visible').first(); if (await inp.count()) { await inp.tap(); await is(p, '', '', 'a touch on a box to type in changes nothing'); } else say(false, 'no input found'); await p.context().close(); }

  /* a tool that takes the whole page itself: the header's button closes it; a question box ends the full screen, the next touch brings it back */
  if (PART('views')) { const p = await phone(); await go(p, 'apps/logic-gates/'); await p.evaluate(() => document.addEventListener('click', function f() { document.removeEventListener('click', f); EDU.fullscreen(); })); await p.tap('.edu-title'); await is(p, 'HTML', 'HTML', 'a tool fills the page itself'); await p.tap('#edu-full'); await is(p, '', '', 'the button in the header closes it'); say(!p.errs.length, 'no page errors ' + p.errs.join(' | ')); await p.context().close(); }
  if (PART('views')) { const p = await phone(); p.on('dialog', d => d.accept()); await go(p, 'apps/chess/', true); await p.tap('.edu-title'); await is(p, 'HTML', '', 'full'); await p.evaluate(() => { confirm('new game?'); }); await out(p).catch(() => {}); await is(p, '', '', 'a question box ended it'); await p.tap('.edu-title'); const s = await is(p, 'HTML', '', 'the next touch brings it back'); say(s.pref !== '0', 'and nothing is switched off'); await p.context().close(); }

  /* tools with a projector view of the whole page */
  if (PART('views')) for (const [slug, sel] of [['vedic-maths', '#present'], ['secret-words', '#full']]) { const p = await phone(); await go(p, 'apps/' + slug + '/', true); await p.tap('.edu-title'); await is(p, 'HTML', '', slug + ': first touch');
    const shown = await p.evaluate(s => { const e = document.querySelector(s); if (e) EDU.pane.reveal && EDU.pane.reveal(e); return !!e && !!e.offsetParent; }, sel); if (!shown) { console.log('     (its button is not in sight before a game)'); await p.context().close(); continue; }
    await p.locator(sel).evaluate(e => e.click()); let s = await is(p, 'HTML', 'HTML', slug + ': its own view starts'); await p.locator(sel).evaluate(e => e.click()); await is(p, 'HTML', '', slug + ': and ends, the page keeps the screen'); say(!p.errs.length, 'no page errors ' + p.errs.join(' | ')); await p.context().close(); }

  /* the header still fits on a small phone: the names of all tools, in every language (a name may take two lines, as before) */
  if (PART('header')) { const cat = {}; new Function('window', require('fs').readFileSync(path.join(R, 'catalog.js'), 'utf8'))(cat); const apps = (cat.EDU_CATALOG && (cat.EDU_CATALOG.apps || cat.EDU_CATALOG)) || []; say(apps.length > 200, apps.length + ' names');
    await Promise.all(LANGS.map(async l => { const code = l.slice(0, 2) || 'en', p = await phone(360, 640); await go(p, l + 'apps/chess/'); await p.waitForTimeout(500); const game = await p.evaluate(() => document.querySelector('.edu-title').clientWidth);        /* a game has the music note in the star's place */
      await go(p, l + 'apps/certificate-maker/'); await p.waitForTimeout(500);
      const names = apps.map(a => { const n = a.name || a.title || a.t || {}; return typeof n === 'string' ? n : n[code] || n.en; }).filter(Boolean);
      const r = await p.evaluate(names => { const q = x => document.querySelector(x), t = q('.edu-title'), full = q('#edu-full'), f = full.getBoundingClientRect(), a = q('.edu-top').getBoundingClientRect(), old = t.textContent;
        const cut = () => names.filter(n => { t.textContent = n; return t.scrollHeight - t.clientHeight > 6; }), now = cut(), w = t.clientWidth; full.remove(); const before = cut(), w0 = t.clientWidth; t.textContent = old; return { over: document.documentElement.scrollWidth - innerWidth, inside: f.left >= 0 && f.right <= innerWidth && f.bottom <= a.bottom, size: Math.round(f.width), h: Math.round(a.height), name: w, nameBefore: w0, names: names.length, cut: now.length, cutBefore: before.length, eg: now.slice(0, 2) }; }, names);
      say(r.over <= 0 && r.inside && r.size >= 36 && r.names > 200 && r.cut <= r.cutBefore + 6 && game >= r.name - 1, code + ' at 360 px, in a game ' + game + ' ' + JSON.stringify(r));
      await p.screenshot({ path: path.join(R, 'tools/shots/full-' + code + '.png'), clip: { x: 0, y: 0, width: 360, height: 120 } }); await p.context().close(); })); }

  if (PART('views')) { const c = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await c.newPage(); await go(p, 'apps/chess/', true); await p.click('.edu-title'); await is(p, '', '', 'computer: a click changes nothing'); await p.click('#edu-full'); await is(p, 'HTML', 'HTML', 'computer: the button works as before'); await p.click('#edu-tab-more'); await p.waitForTimeout(300); say(await p.isVisible('.edu-sheet .edu-related'), 'computer: More is complete in full screen'); await p.click('#edu-full'); await is(p, '', '', 'computer: and back'); await c.close(); }
  await b.close(); console.log('=== full: ' + (bad ? 'FAIL ' + bad : 'PASS') + ' ==='); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('STOP', e.message.slice(0, 400)); process.exit(1); });
