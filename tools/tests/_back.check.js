#!/usr/bin/env node
/* Back must always lead out of our pages (Google: "back button hijacking"). Comes from another page, opens ours, waits, presses Back:
 * the other page must be there again. Then with two steps inside the home page: as many Backs as steps, plus one.
 *   node tools/tests/_back.check.js */
'use strict';
const path = require('path'), { chromium } = require('../node_modules/playwright-core'), PORT = 8894, U = 'http://localhost:' + PORT + '/';
const sv = require('child_process').spawn(process.execPath, [path.join(__dirname, '..', 'serve.js'), String(PORT)], { stdio: 'ignore' }); process.on('exit', () => sv.kill());
(async () => {
  await new Promise(r => setTimeout(r, 700)); const b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }); let bad = 0;
  const one = async (name, url, steps) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-IN' }), p = await c.newPage(), start = 'data:text/html,<title>before</title>before';
    try {
      await p.goto(start); await p.goto(U + url); await p.waitForTimeout(3000); for (const s of steps) { await p.evaluate(h => { document.querySelector(h).click(); }, s); await p.waitForTimeout(400); }
      let n = 0; while (n < 6 && !/^data:/.test(p.url())) { n++; await p.goBack({ waitUntil: 'commit' }).catch(() => { }); await p.waitForTimeout(400); }
      const ok = /^data:/.test(p.url()) && n === steps.length + 1; if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', name, 'Backs needed:', n, 'expected:', steps.length + 1, ok ? '' : p.url());
    } catch (e) { bad++; console.log('BAD ', name, e.message.slice(0, 160)); } await c.close();
  };
  await Promise.all([one('home', '', []), one('home, two views', '', ['.dock [data-go="explore"]', '.dock [data-go="more"]']), one('home hi', 'hi/', []), one('topic page', 'free/games/', [])]);
  await Promise.all([one('app', 'apps/carrom/', []), one('app ta', 'ta/apps/percentage-calculator/', []), one('team game', 'apps/team-bingo/', []), one('guide', 'guides/marriage-biodata-format/', [])]);
  await b.close(); sv.kill(); console.log(bad ? '=== back: FAIL (' + bad + ') ===' : '=== back: PASS ==='); process.exit(bad ? 1 : 0);
})();
