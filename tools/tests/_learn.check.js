#!/usr/bin/env node
/* The "learn a language" pages in a browser: node tools/tests/_learn.check.js   (all 144 pages, about 40 s)
 * On a phone: no script errors, nothing wider than the screen, one h1, 456 lines with words in the right script, a PDF behind the
 * button, links that exist. The header's language list opens the same page in the other language, or, for the language the page
 * teaches, the page with all languages. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..'), { chromium } = require('playwright-core'), D = require('../learn');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.pdf': 'application/pdf', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json' };
const SCRIPT = { en: 'Latin', hi: 'Devanagari', mr: 'Devanagari', bn: 'Bengali', gu: 'Gujarati', pa: 'Gurmukhi', or: 'Oriya', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam', ur: 'Arabic' };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d || ''); }); });
let ok = 0; const bad = []; const t = (c, m) => { if (c) ok++; else bad.push(m); };
(async () => {
  await new Promise(done => srv.listen(0, '127.0.0.1', done)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }), jobs = [];
  for (const l of D.LANGS) for (const x of [null, ...D.targets(l)]) jobs.push([l, x]);
  const work = async () => {
    for (let j; (j = jobs.shift());) {
      const [l, x] = j, rel = D.pathOf(l, x), html = fs.readFileSync(path.join(ROOT, rel, 'index.html'), 'utf8');
      if (x) {
        const words = [...html.matchAll(/<li data-s[^>]*><span>([^<]*)<\/span><span class="ln-w"><b [^>]*>([^<]*)<\/b>/g)], re = s => new RegExp('\\p{Script=' + SCRIPT[s] + '}', 'u');
        t(words.length === D.N, `${rel}: ${words.length} lines, expected ${D.N}`);
        const odd = words.filter(m => (!re(x).test(m[2]) && !/^[A-Z0-9 .!/]+$/.test(m[2])) || (!re(l).test(m[1]) && !/^[A-Z0-9 .!/]+$/.test(m[1]))); t(!odd.length, `${rel}: not in its own script: ${odd.slice(0, 3).map(m => m[1] + ' = ' + m[2]).join(' | ')}`);
        const pdf = `learn/pdf/${D.SLUG[x]}-through-${D.SLUG[l]}.pdf`; t(fs.existsSync(path.join(ROOT, pdf)) && html.includes(pdf), rel + ': no PDF');
      }
      const ctx = await b.newContext({ viewport: { width: 390, height: 800 } }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(base)) errs.push(r.status() + ' ' + r.url().slice(base.length)); });
      try {
        await p.goto(base + rel); await p.waitForFunction(() => document.querySelector('.edu-top'), null, { timeout: 9000 });
        await p.evaluate(() => Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 5000))])); await p.waitForTimeout(100);
        const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, h1: [...document.querySelectorAll('h1')].filter(e => e.offsetHeight).length, dir: document.documentElement.dir,
          cut: [...document.querySelectorAll('.ln-topics li > span, .ln-card')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent).slice(0, 4),
          links: [...document.querySelectorAll('main a[href]')].map(a => a.href).filter(h => h.startsWith(location.origin)).map(h => decodeURIComponent(h.split('#')[0].split('?')[0].slice(location.origin.length + 1))) }));
        t(r.over <= 0, `${rel}: ${r.over} px too wide`); t(r.h1 === 1, `${rel}: ${r.h1} headings`); t(r.dir === (l === 'ur' ? 'rtl' : 'ltr'), rel + ': direction'); t(!r.cut.length, `${rel}: cut text ${r.cut.join(' | ')}`);
        for (const h of new Set(r.links)) t(fs.existsSync(path.join(ROOT, h, h === '' || h.endsWith('/') ? 'index.html' : '')), `${rel}: dead link ${h}`);
        const to = !x ? (l === 'hi' ? 'ta' : 'hi') : l === 'en' ? x : l === 'hi' && x === 'en' ? 'en' : x === 'ta' || l === 'ta' ? 'te' : '';      /* also: to the language the page teaches */
        if (to && to !== l) { const want = base + D.pathOf(to, to === x ? null : x); await Promise.all([p.waitForURL(u => u.href.split('?')[0] === want, { timeout: 6000 }), p.selectOption('.edu-top select', to)]).then(() => t(1), () => t(0, `${rel}: choosing ${to} opened ${p.url().slice(base.length)}, not ${want.slice(base.length)}`)); }
        t(!errs.length, `${rel}: ${errs.slice(0, 3).join(' | ')}`);
      } catch (e) { t(0, `${rel}: ${e.message.split('\n')[0]}`); }
      await ctx.close();
    }
  };
  await Promise.all(Array.from({ length: 6 }, work)); await b.close(); srv.close();
  bad.sort().slice(0, 60).forEach(x => console.log('FAIL  ' + x)); console.log(`=== learn: ${bad.length ? 'FAIL' : 'PASS'} (${ok} checks ok, ${bad.length} errors) ===`); process.exit(bad.length ? 1 : 0);
})();
