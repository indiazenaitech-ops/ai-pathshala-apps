#!/usr/bin/env node
/* How fast does a page open on a cheap phone with a slow connection? Opens the page in headless Chrome as a 390 px
 * phone with the CPU slowed 4x and a "slow 4G" line (1.6 Mbit/s down, 150 ms delay), from a local server that gzips like
 * GitHub Pages does, and reports what was downloaded and when the page appeared.
 *   node tools/perf_home.js                 the home page (three runs, the middle one is reported)
 *   node tools/perf_home.js hi/ free/pdf-tools/        other pages
 * Numbers are for comparing before and after a change on the same computer, not absolute truths. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), zlib = require('zlib');
const { chromium } = require('./node_modules/playwright-core');
const ROOT = path.resolve(process.env.EDU_ROOT || path.join(__dirname, '..'));
const CHROME = require('./chrome-path')();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const cache = new Map();
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const type = MIME[path.extname(f)] || 'application/octet-stream';
  if (/text|json|svg|manifest/.test(type)) {
    if (!cache.has(f)) cache.set(f, zlib.gzipSync(fs.readFileSync(f), { level: 6 }));
    r.writeHead(200, { 'Content-Type': type, 'Content-Encoding': 'gzip', 'Cache-Control': 'no-store' }); return r.end(cache.get(f));
  }
  r.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
});
const pagesArg = process.argv.slice(2).filter(a => !a.startsWith('--'));
const PAGES = pagesArg.length ? pagesArg : [''];
const RUNS = 3;

async function once(browser, url) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let bytes = 0, reqs = 0, jsBytes = 0; const byType = {};
  cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; reqs++; });
  const types = {}; cdp.on('Network.responseReceived', e => { types[e.requestId] = e.type; });
  cdp.on('Network.loadingFinished', e => { const t = types[e.requestId] || 'Other'; byType[t] = (byType[t] || 0) + e.encodedDataLength; if (t === 'Script') jsBytes += e.encodedDataLength; });
  await page.addInitScript(() => {
    window.__lcp = 0; window.__long = 0; window.__cls = 0;
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) { }
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__long += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true }); } catch (e) { }
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) { }
  });
  await page.goto(url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(2500);
  const m = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    const fcp = (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime || 0;
    return { fcp, lcp: window.__lcp, dcl: nav.domContentLoadedEventEnd || 0, load: nav.loadEventEnd || 0, blocked: window.__long, cls: window.__cls, nodes: document.getElementsByTagName('*').length, height: document.documentElement.scrollHeight };
  });
  await ctx.close();
  return Object.assign(m, { bytes, reqs, jsBytes, byType });
}
(async () => {
  await new Promise(res => srv.listen(0, '127.0.0.1', res));
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const out = {};
  for (const p of PAGES) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await once(browser, base + p));
    runs.sort((a, b) => a.lcp - b.lcp);
    const m = runs[Math.floor(RUNS / 2)];
    out[p || '/'] = m;
    const s = x => (x / 1000).toFixed(1) + ' s', kb = x => Math.round(x / 1024) + ' KB';
    console.log(`${p || '/'}: ${m.reqs} requests, ${kb(m.bytes)} over the wire (scripts ${kb(m.jsBytes)}); first paint ${s(m.fcp)}, main content ${s(m.lcp)}, scripts done ${s(m.dcl)}, loaded ${s(m.load)}; main thread blocked ${Math.round(m.blocked)} ms; layout shift ${m.cls.toFixed(3)}; ${m.nodes} elements; page height ${m.height} px`);
  }
  fs.mkdirSync(path.join(__dirname, 'reports'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'reports', 'perf_home.json'), JSON.stringify({ at: new Date().toISOString(), pages: out }, null, 1));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
