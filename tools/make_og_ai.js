#!/usr/bin/env node
/* The share pictures of the AI assistant page: shared/img/og-ai-<language>.png (1200x630), a real picture of the page.
 *   node tools/make_og_ai.js [en ta ...]        run again when the look of the home page changes */
'use strict';
const path = require('path'), cp = require('child_process'), { chromium } = require('./node_modules/playwright-core');
const PORT = 8794, OUT = path.join(__dirname, '..', 'shared', 'img');
const server = cp.spawn(process.execPath, [path.join(__dirname, 'serve.js'), String(PORT)], { stdio: 'ignore' }); process.on('exit', () => server.kill());
(async () => {
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch({ executablePath: require('./chrome-path')(), headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
  const { STR, addLang } = await import(require('url').pathToFileURL(path.join(__dirname, '..', 'ai/js/strings.js')).href), only = process.argv.slice(2), made = [];
  for (const l of require('./site_blocks').LANGS.filter(l => !only.length || only.includes(l))) {
    await addLang(l); const dir = l === 'en' ? '' : l + '/';
    const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto(`http://localhost:${PORT}/${dir}`); await p.waitForFunction(() => window.AGENT, null, { timeout: 20000 });
    await p.addStyleTag({ content: `.menu, .top-r, #acts, .ask-wrap, #site-h, #note { display: none !important; } .say { box-sizing: border-box !important; height: 150px !important; min-height: 0 !important; padding: 0 !important; } #world { transform: translateY(4px) scale(1.16); } #reply { position: fixed !important; left: 0; right: 0; bottom: 34px; margin: 0 auto !important; font-size: 50px !important; line-height: ${l === 'ur' ? 1.9 : 1.3} !important; max-width: none !important; text-align: center; } #reply i { opacity: 1 !important; animation: none !important; }` });
    await p.waitForTimeout(6000);        /* past the greeting, which would show the time of day */
    await p.evaluate(t => { const h = document.querySelector('#reply'), set = () => { if (h.textContent !== t) h.textContent = t; }; set(); new MutationObserver(set).observe(h, { childList: true, characterData: true, subtree: true }); dispatchEvent(new Event('resize')); }, STR[l].og); await p.waitForTimeout(1500);
    made.push(path.join(OUT, `og-ai-${l}.png`)); await p.screenshot({ path: made[made.length - 1] }); await p.close();
  }
  await b.close();
  /* 256 colours: a third of the size, no difference to the eye */
  cp.execFileSync('python', ['-X', 'utf8', '-c', "import sys\nfrom PIL import Image\nfor f in sys.argv[1:]: Image.open(f).convert('RGB').quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(f, optimize=True)", ...made]);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
