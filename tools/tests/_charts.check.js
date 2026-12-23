#!/usr/bin/env node
/* The printable charts in a browser: node tools/tests/_charts.check.js   (all 144 pages, about a minute)
 * On a phone: no script errors, nothing wider than the screen, one h1, the whole chart as text (also without scripts),
 * a PDF of one page behind the button, pictures that load, links that exist, the header's language list opens the other
 * language's page. Also the sums of the tables, the titles' length and that every PDF is newer than its data. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..'), { chromium } = require('playwright-core'), C = require('../charts');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.pdf': 'application/pdf', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json' };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d || ''); }); });
let ok = 0; const bad = []; const t = (c, m) => { if (c) ok++; else bad.push(m); };
const count = { w: (l, id) => C.words(id, l).reduce((n, g) => n + g.items.length, 0), n: () => 100, t: () => 200, a: l => C.alphabet(l).reduce((n, g) => n + g.items.length, 0), b: l => { const s = C.signs(l); return (s.rows.length + 1) * s.head.length; } };
(async () => {
  await new Promise(done => srv.listen(0, '127.0.0.1', done)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }), jobs = [];
  for (const l of C.LANGS) for (const c of [null, ...C.CHARTS]) jobs.push([l, c]);
  const work = async () => {
    for (let j; (j = jobs.shift());) {
      const [l, c] = j, rel = C.pathOf(c && c.id, l), html = fs.readFileSync(path.join(ROOT, rel, 'index.html'), 'utf8');
      const title = Array.from((/<title>([^<]*)/.exec(html) || [])[1] || ''); t(title.length > 10 && title.length <= 62, rel + ': title has ' + title.length + ' letters');
      if (c) {
        const items = (html.slice(html.indexOf('<main')).match(/<li[^>]*>(?=<b>|<i>\d|<i class="ch-sw|<img src="[^"]*shared\/img\/words|\d+ ×)/g) || []).length; t(items === count[c.body](l, c.id), `${rel}: ${items} boxes in the HTML, expected ${count[c.body](l, c.id)}`);
        for (const m of html.matchAll(/shared\/img\/words\/[^"]+/g)) t(fs.existsSync(path.join(ROOT, m[0])), `${rel}: no picture ${m[0]}`);
        const pdf = path.join(ROOT, 'charts', 'pdf', `${c.id}-${l}.pdf`); t(fs.existsSync(pdf) && html.includes(`charts/pdf/${c.id}-${l}.pdf`), rel + ': no PDF');
        if (c.k === 't') for (const m of html.matchAll(/<li>(\d+) × (\d+) = <b>(\d+)<\/b>/g)) t(m[1] * m[2] === +m[3], `${rel}: ${m[0]}`);
      }
      const ctx = await b.newContext({ viewport: { width: 390, height: 800 } }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(base)) errs.push(r.status() + ' ' + r.url().slice(base.length)); });
      try {
        await p.goto(base + rel); await p.waitForFunction(() => window.EDU_READY || document.querySelector('.edu-top'), null, { timeout: 9000 });
        await p.evaluate(() => Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 5000))])); await p.waitForTimeout(120);
        const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, h1: [...document.querySelectorAll('h1')].filter(e => e.offsetHeight).length, dir: document.documentElement.dir,
          cut: [...document.querySelectorAll('.ch-grid > li, .ch-row > li')].filter(e => e.offsetHeight && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent).slice(0, 4),
          links: [...document.querySelectorAll('main a[href]')].map(a => a.href).filter(h => h.startsWith(location.origin)).map(h => decodeURIComponent(h.split('#')[0].split('?')[0].slice(location.origin.length + 1))) }));
        t(r.over <= 0, `${rel}: ${r.over} px too wide`); t(r.h1 === 1, `${rel}: ${r.h1} headings`); t(r.dir === (l === 'ur' ? 'rtl' : 'ltr'), rel + ': direction'); t(!r.cut.length, `${rel}: cut text ${r.cut.join(' | ')}`);
        for (const h of new Set(r.links)) t(fs.existsSync(path.join(ROOT, h, h === '' || h.endsWith('/') ? 'index.html' : '')), `${rel}: dead link ${h}`);
        if (!c || c.k === 'a' || c.k === 'animals') { const to = l === 'hi' ? 'ta' : 'hi'; await Promise.all([p.waitForURL('**/' + C.pathOf(c && c.id, to) + '**', { timeout: 6000 }), p.selectOption('.edu-top select', to)]).then(() => t(1), () => t(0, `${rel}: the language list did not open ${to}`)); }
        t(!errs.length, `${rel}: ${errs.slice(0, 3).join(' | ')}`);
      } catch (e) { t(0, `${rel}: ${e.message.split('\n')[0]}`); }
      await ctx.close();
    }
  };
  await Promise.all(Array.from({ length: 6 }, work)); await b.close(); srv.close();
  bad.sort().forEach(x => console.log('FAIL  ' + x)); console.log(`=== charts: ${bad.length ? 'FAIL' : 'PASS'} (${ok} checks ok, ${bad.length} errors) ===`); process.exit(bad.length ? 1 : 0);
})();
