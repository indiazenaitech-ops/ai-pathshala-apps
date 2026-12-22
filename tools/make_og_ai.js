#!/usr/bin/env node
/* The share pictures of the AI assistant page: shared/img/og-ai-en.png and og-ai-hi.png (1200x630), a real picture of the page.
 *   node tools/make_og_ai.js        run again when the look of the home page changes */
'use strict';
const path = require('path'), cp = require('child_process'), { chromium } = require('./node_modules/playwright-core');
const PORT = 8794, OUT = path.join(__dirname, '..', 'shared', 'img');
const server = cp.spawn(process.execPath, [path.join(__dirname, 'serve.js'), String(PORT)], { stdio: 'ignore' }); process.on('exit', () => server.kill());
(async () => {
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ executablePath: require('./chrome-path')(), headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
  for (const [l, dir] of [['en', ''], ['hi', 'hi/']]) {
    const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto(`http://localhost:${PORT}/${dir}`); await p.waitForFunction(() => window.AGENT, null, { timeout: 20000 });
    await p.addStyleTag({ content: '.menu, .top-r, #acts, .ask-wrap { display: none !important; } .gate .say { padding-bottom: 34px !important; } #world { transform: translateY(-34px); } #reply { position: fixed !important; left: 0; right: 0; bottom: 34px; margin: 0 auto !important; font-size: 50px !important; line-height: 1.3 !important; max-width: none !important; text-align: center; } #reply i { opacity: 1 !important; animation: none !important; }' });
    await p.waitForTimeout(6000);        /* past the greeting, which would show the time of day */
    await p.evaluate(t => { const h = document.querySelector('#reply'), set = () => { if (h.textContent !== t) h.textContent = t; }; set(); new MutationObserver(set).observe(h, { childList: true, characterData: true, subtree: true }); dispatchEvent(new Event('resize')); }, l === 'en' ? 'Just say what you need' : 'बस काम बताइए'); await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(OUT, `og-ai-${l}.png`) }); await p.close();
  }
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
