/* Layout in all 12 languages: no page may be wider than the screen, and on the navigation home the floating icons
   must not cover the headline; on phones the sticky header takes two rows at most. Measures several pages at once (about a minute).   node tools/tests/_layout.check.js */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const { chromium } = require('../node_modules/playwright-core');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html';
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d || ''); });
});
const LANGS = ['', 'hi/', 'bn/', 'mr/', 'gu/', 'pa/', 'or/', 'ta/', 'te/', 'kn/', 'ml/', 'ur/'];

(async () => {
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const B = 'http://127.0.0.1:' + srv.address().port + '/', jobs = [];
  for (const l of LANGS) {
    const home = l + 'library.html';
    for (const w of [360, 800, 1100, 1280, 1440, 1920]) jobs.push([home, w, true]);
    for (const u of ['about.html', 'free/pdf-tools/', 'charts/barakhadi/', 'letters/', 'letters/bank-application/', 'speeches/republic-day-speech/', 'calendar-2027/', 'calendar-2027/festivals/', 'vedic-maths/', 'voice-apps/', 'quick/', 'quick/stopwatch/', 'quick/days-from-today/', 'quick/random-number-generator/', 'quick/aadhaar-pan-front-back-one-page/', 'vedic-maths/learn-abacus/', 'forms/attendance-sheet/', l === 'ta/' ? 'learn/malayalam/' : 'learn/tamil/']) for (const w of [360, 800, 1100, 1280]) jobs.push([l + u, w, false]);
  }
  for (const u of LANGS) for (const w of u === '' || u === 'hi/' ? [360, 800, 1100, 1280] : [360, 1100]) jobs.push([u, w, false]);      /* the assistant */
  for (const l of LANGS) for (const w of [360, 390]) for (const u of [`guides/${l}leave-application-format/`, l + 'apps/age-date-calculator/', l + 'schools.html', 'legal/privacy.html?lang=' + (l.slice(0, 2) || 'en')]) jobs.push([u, w, false]);
  /* pages without an animated start are opened once and then measured at each width; phones (under 400) always get their own fresh page */
  const n = jobs.length, groups = [], byUrl = {};
  for (const [u, w, isHome] of jobs) if (isHome || w < 400 || /^([a-z]{2}\/)?$/.test(u)) groups.push([u, [w], isHome]); else (byUrl[u] = byUrl[u] || (groups.push([u, [], false]), groups[groups.length - 1]))[1].push(w);
  let measured = 0; const bad = [], b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true });
  const worker = async () => {
    for (let j; (j = groups.shift());) {
      const [u, widths, isHome] = j; let w = widths[0]; const c = await b.newContext({ viewport: { width: w, height: 900 } }), p = await c.newPage();
      try {
        await p.goto(B + u); await p.waitForFunction(() => window.EDU_READY || document.querySelector('#stage, canvas'), null, { timeout: 9000 }).catch(() => { }); await p.waitForTimeout(isHome || /^([a-z]{2}\/)?$/.test(u) ? 1300 : 250);
        /* measure the page as people see it: with its own letters, not the stand-in font of the first moment */
        await p.evaluate(() => Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 6000))])); await p.waitForTimeout(120);
        for (w of widths) {
        if (w !== widths[0]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(150); }
        const r = await p.evaluate(isHome => {
          const over = document.documentElement.scrollWidth - document.documentElement.clientWidth; let hit = [];
          const h = isHome && document.querySelector('.lib-hero h1');
          if (h) {
            const g = document.createRange(); g.selectNodeContents(h); const R = [...g.getClientRects()].filter(r => r.width > 1);
            hit = [...document.querySelectorAll('.orb')].map((o, i) => { const q = o.getBoundingClientRect(); return q.width && R.some(r => r.left < q.right - 6 && r.right > q.left + 6 && r.top < q.bottom - 6 && r.bottom > q.top + 6) ? i + 1 : 0; }).filter(Boolean);
          }
          let rows = 0, last = -99; const top = innerWidth < 400 && document.querySelector('.edu-top-in');
          if (top) [...top.children].filter(e => e.offsetHeight && getComputedStyle(e).position !== 'absolute').map(e => { const q = e.getBoundingClientRect(); return (q.top + q.bottom) / 2; }).sort((x, y) => x - y).forEach(y => { if (y - last > 14) rows++; last = y; });
          return { over, hit, rows, empty: !document.body.innerText.trim(), noHead: isHome && !h };
        }, isHome);
        if (r.over > 0) bad.push(`${u || '/'} at ${w} px is ${r.over} px too wide`);
        if (r.hit.length) bad.push(`${u || '/'} at ${w} px: icons ${r.hit} cover the headline`);
        if (r.rows > 2) bad.push(`${u || '/'} at ${w} px: the header takes ${r.rows} rows`);
        if (r.empty || r.noHead) bad.push(`${u || '/'} at ${w} px did not load`); measured++;
        }
      } catch (e) { bad.push(`${u || '/'} at ${w} px: ${e.message.split('\n')[0]}`); }
      await c.close();
    }
  };
  await Promise.all(Array.from({ length: 10 }, worker));
  await b.close(); srv.close();
  bad.sort().forEach(x => console.log('FAIL  ' + x));
  console.log(`=== layout: ${bad.length ? 'FAIL' : 'PASS'} (${measured} of ${n} pages measured, ${bad.length} problems) ===`);
  process.exit(bad.length || measured !== n ? 1 : 0);
})();
