#!/usr/bin/env node
/* The blank forms in a browser: node tools/tests/_forms.check.js   (all 108 pages at 360 and 1100 px, about 30 s)
 * Right language, files that exist and open (PDF pages, Excel sheet), the words of the form as text, nothing wider than the screen, links that lead
 * somewhere, the language switch. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..'), { chromium } = require('playwright-core'), F = require('../forms');
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', json: 'application/json', webmanifest: 'application/json', woff2: 'font/woff2' };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
/* pages in each PDF: the small files keep their page list compressed, so python (pymupdf) counts */
const PAGES = JSON.parse(require('child_process').execFileSync('python', ['-c', 'import pymupdf,glob,json,os,sys; print(json.dumps({os.path.basename(f): len(pymupdf.open(f)) for f in glob.glob(sys.argv[1] + "/*.pdf")}))', path.join(ROOT, 'forms', 'files')], { encoding: 'utf8' }));
let ok = 0; const bad = [], t = (x, m) => { if (x) ok++; else bad.push(m); };

srv.listen(0, async () => {
  const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }), jobs = [], titles = new Set();
  for (const l of F.LANGS) for (const f of [null, ...F.FORMS]) jobs.push([l, f]);
  const work = async () => {
    const p = await b.newPage({ viewport: { width: 360, height: 800 } }); let errs = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
    for (let j; (j = jobs.shift());) {
      const [l, f] = j, rel = F.pathOf(f && f.id, l), html = fs.readFileSync(path.join(ROOT, rel, 'index.html'), 'utf8'); errs = [];
      t(new RegExp(`<html lang="${l}" dir="${l === 'ur' ? 'rtl' : 'ltr'}"[ >]`).test(html), rel + ': wrong language'); t(!/undefined|\{[pxn]\}|null/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), rel + ': unfilled text');
      const title = /<title>(.*?)<\/title>/.exec(html)[1]; t(!titles.has(title), rel + ': title used twice'); titles.add(title); t([...title].length <= 70, rel + ': long title');
      for (const [, h] of html.matchAll(/(?:href|src)="(\.\.?\/[^"#]*)"/g)) { const at = path.join(ROOT, rel, h); t(fs.existsSync(at) && (!h.endsWith('/') || fs.existsSync(path.join(at, 'index.html'))), `${rel}: no such file ${h}`); }
      if (f) {
        const one = x => fs.readFileSync(path.join(ROOT, 'forms', 'files', `${f.id}-${l}.${x}`));
        t(PAGES[`${f.id}-${l}.pdf`] === (['attendance-sheet', 'question-paper'].includes(f.id) ? 2 : 1), rel + ': PDF pages'); const O = F.office(f); if (O) t(one(O.ext).slice(0, 2).toString() === 'PK', rel + ': ' + O.name + ' file');
        t(html.includes(`forms/files/${f.id}-${l}.pdf" download`) && (l === 'en' || html.includes(`forms/files/${f.id}-en.pdf" download`)) && (!O || html.includes(`forms/files/${f.id}-${l}.${O.ext}" download`)), rel + ': download buttons');
        t((/<section class="fo-has"[\s\S]*?<\/section>/.exec(html) || [''])[0].split(' · ').length > 12, rel + ': words of the form');
      } else t((html.match(/class="ch-card fo-card/g) || []).length === F.FORMS.length, rel + ': cards');
      await p.setViewportSize({ width: 360, height: 800 }); await p.goto(base + rel, { waitUntil: 'load' });
      for (const w of [360, 1100]) { await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(60); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); t(o <= 1, `${rel} at ${w}: ${o} px too wide`); }
      t(await p.evaluate(() => document.querySelector('h1').getBoundingClientRect().height > 10 && getComputedStyle(document.body).direction) === (l === 'ur' ? 'rtl' : 'ltr'), rel + ': direction or headline');
      if (l === 'hi') { await p.selectOption('select', 'ta'); await p.waitForURL('**/ta/' + F.pathOf(f && f.id, 'en'), { timeout: 5000 }).then(() => ok++, () => bad.push(rel + ': language switch went to ' + p.url())); }
      t(!errs.length, rel + ': ' + errs.slice(0, 3).join(' | '));
    }
  };
  await Promise.all(Array.from({ length: 5 }, work)); await b.close(); srv.close();
  bad.sort().forEach(x => console.log('FAIL  ' + x)); console.log(`=== forms: ${bad.length ? 'FAIL' : 'PASS'} (${ok} checks ok, ${bad.length} errors) ===`); process.exit(bad.length ? 1 : 0);
});
