#!/usr/bin/env node
/* Prints the ready sheets of guides/_build/files.js from the site's own apps: guides/pdf/<name>.pdf + a picture of the first
 * page guides/pdf/<name>.webp, and the number of pages in guides/_build/files.json.
 * Fonts: Google Noto and Comic Neue (letters as children write them) (Open Font License), loaded while building only.
 *   node guides/_build/files_pdf.js [--only hw] [--lang bn,kn] [--new: only sheets that are not there yet]   then   node guides/_build/build.js */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..'), OUT = path.join(ROOT, 'guides', 'pdf'), INFO = path.join(__dirname, 'files.json');
const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright-core'));
const F = require('./files.js');
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1].split(','); };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const FAMS = ['Comic Neue', 'Noto Sans', 'Noto Sans Devanagari', 'Noto Sans Bengali', 'Noto Sans Gujarati', 'Noto Sans Gurmukhi', 'Noto Sans Oriya', 'Noto Sans Tamil', 'Noto Sans Telugu', 'Noto Sans Kannada', 'Noto Sans Malayalam', 'Noto Nastaliq Urdu'];
const CSS = 'https://fonts.googleapis.com/css2?' + FAMS.map(f => 'family=' + f.replace(/ /g, '+') + ':wght@400;700').join('&') + '&display=block';
const NOTO = '"Noto Sans", "Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans Gujarati", "Noto Sans Gurmukhi", "Noto Sans Oriya", "Noto Sans Tamil", "Noto Sans Telugu", "Noto Sans Kannada", "Noto Sans Malayalam", "Noto Nastaliq Urdu", sans-serif';
const SAMPLE = 'aAअঅઅਅଅஅఅಅഅا';
const srv = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html';
  fs.readFile(f, (e, d) => {
    /* the same free fonts on every sheet, whatever this computer has: the font list goes into the page, and the app starts when
       the fonts are here (it measures them) with the settings of this sheet (?sheet=) */
    const m = d && /apps.([a-z0-9-]+).(index\.html|app\.js|data\.js)$/.exec(f);
    if (m && m[2] === 'index.html') d = String(d).replace('<head>', `<head><link rel="stylesheet" href="${CSS.replace(/&/g, '&amp;')}">`);
    if (m && m[2] === 'data.js') d = String(d).replace(/var ROUND = [^;]+;/, `var ROUND = '"Comic Neue"';`);
    if (m && m[2] === 'app.js') d = `Promise.all(${JSON.stringify(FAMS)}.map(x => document.fonts.load('40px "' + x + '"', ${JSON.stringify(SAMPLE)}))).then(() => {
      EDU.store('${m[1]}').set('state', JSON.parse(new URLSearchParams(location.search).get('sheet')));
      ${String(d).replace(/var PAGE_FONT = [^;]+;/, () => `var PAGE_FONT = '${NOTO}';`)}
      window.SHEET_READY = true;
    });`;
    r.writeHead(e ? 404 : 200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d || '');
  });
});
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + srv.address().port + '/', info = fs.existsSync(INFO) ? JSON.parse(fs.readFileSync(INFO, 'utf8')) : {};
  const jobs = [], seen = new Set();
  for (const g of arg('--only') || Object.keys(F.SETS)) for (const L of arg('--lang') || F.LANGS) for (const f of F.SETS[g].files(L)) if (!seen.has(f.name) && !(process.argv.includes('--new') && fs.existsSync(path.join(OUT, f.name + '.pdf')))) { seen.add(f.name); jobs.push([g, f]); }
  const browser = await chromium.launch({ executablePath: require('../../tools/chrome-path')(), headless: true });
  let bad = 0;
  const work = async () => {
    for (let j; (j = jobs.shift());) {
      const [g, f] = j, S = F.SETS[g], L = f.lang, name = f.name, ctx = await browser.newContext({ viewport: { width: 1000, height: 1300 }, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' });
      const page = await ctx.newPage();
      try {
        await page.goto(`${base}${L === 'en' ? '' : L + '/'}apps/${S.app}/?sheet=${encodeURIComponent(JSON.stringify(f.state))}`);
        await page.waitForFunction(() => window.SHEET_READY); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700);
        const n = await page.evaluate(() => { const p = [...document.querySelectorAll('svg.page')]; p.forEach(s => { const d = document.createElement('div'); d.style.cssText = 'position:relative;break-inside:avoid;break-after:' + (s === p[p.length - 1] ? 'auto' : 'page'); s.style.breakAfter = 'auto'; s.replaceWith(d); const a = document.createElement('a'); a.href = 'https://apnipathshala.ai/'; a.textContent = ' '; a.style.cssText = 'position:absolute;z-index:1;left:60mm;right:60mm;bottom:0;height:9mm'; d.append(a, s); }); return p.length; });
        const lone = await page.evaluate(() => [...document.querySelectorAll('g.row')].filter(r => r.dataset.text && r.dataset.traces === '0').map(r => r.dataset.text)); if (lone.length) { bad++; console.log('FAIL', name, 'nothing to trace beside', lone.join(' ')); }
        await page.locator('svg.page').first().screenshot({ path: path.join(OUT, name + '.png') });
        await page.pdf({ path: path.join(OUT, name + '.pdf'), preferCSSPageSize: true, printBackground: true });
        const got = (fs.readFileSync(path.join(OUT, name + '.pdf'), 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
        info[name] = n; if (got !== n || !n) { bad++; console.log('FAIL', name, 'pages', got, 'expected', n); }
        console.log(name, Math.round(fs.statSync(path.join(OUT, name + '.pdf')).size / 1024) + ' KB', n + ' pages');
      } catch (e) { bad++; console.log('FAIL', name, String(e).slice(0, 200)); }
      await ctx.close();
    }
  };
  await Promise.all(Array.from({ length: 6 }, work));
  await browser.close(); srv.close();
  const shots = fs.readdirSync(OUT).filter(f => f.endsWith('.png')).map(f => path.join(OUT, f));
  if (shots.length) { const o = require('child_process').spawnSync('python', [path.join(__dirname, 'files_shrink.py'), ...shots], { encoding: 'utf8' }); console.log(o.stdout + o.stderr); if (o.status) bad++; }
  fs.writeFileSync(INFO, JSON.stringify(Object.fromEntries(Object.entries(info).sort()), null, 1) + '\n');
  process.exit(bad ? 1 : 0);
})();
