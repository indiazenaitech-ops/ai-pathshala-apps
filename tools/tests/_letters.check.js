#!/usr/bin/env node
/* The ready letters and speeches in a browser: node tools/tests/_letters.check.js   (all 84 pages at 360 and 1100 px, about 30 s)
 * Right language, all letters as text, files that exist and hold one page per letter, copy and print of one letter, the tool opens on the same letter,
 * nothing wider than the screen, links that lead somewhere, the language switch. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..'), { chromium } = require('playwright-core'), LET = require('../letters'), SETS = { letters: LET, speeches: require('../speeches') };
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', json: 'application/json', webmanifest: 'application/json', woff2: 'font/woff2' };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
const FILES = JSON.parse(require('child_process').execFileSync('python', ['-X', 'utf8', '-c', `
import pymupdf,docx,glob,json,os,sys
d={}
for f in glob.glob(sys.argv[1]+"/*/files/*.pdf"): d[os.path.basename(f)]=len(pymupdf.open(f))
for f in [x for k in ("letters","speeches") for x in glob.glob(sys.argv[1]+"/"+k+"/files/*.docx")]:
    ps=docx.Document(f).paragraphs; d[os.path.basename(f)]=[1+sum(bool(p.paragraph_format.page_break_before) for p in ps), "\\n".join(p.text for p in ps if p.text.strip())]
print(json.dumps(d))`, ROOT], { encoding: 'utf8', maxBuffer: 1 << 26 }));
let ok = 0; const bad = [], t = (x, m) => { if (x) ok++; else bad.push(m); }, flat = s => s.replace(/_+/g, '_').replace(/\s+/g, ' ').trim();

srv.listen(0, async () => {
  const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }), jobs = [], titles = new Set();
  for (const set in SETS) for (const l of LET.LANGS) for (const f of [...(set === 'letters' ? [null] : []), ...SETS[set].PAGES]) jobs.push([l, f, set]);
  const work = async () => {
    const c = await b.newContext({ viewport: { width: 360, height: 800 } }), p = await c.newPage(); let errs = [];
    await p.addInitScript(() => { window.print = () => { window.__printed = [...document.querySelectorAll('.let-card')].filter(e => e.classList.contains('is-print')).map(e => e.id); }; Object.defineProperty(navigator, 'clipboard', { value: { writeText: s => { window.__copied = s; return Promise.resolve(); } } }); });
    p.on('pageerror', e => errs.push(String(e))); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
    for (let j; (j = jobs.shift());) {
      const [l, f, set] = j, X = SETS[set], rel = X.pathOf(f && f.id, l), html = fs.readFileSync(path.join(ROOT, rel, 'index.html'), 'utf8'), L = f ? X.lettersOf(f, l) : []; errs = [];
      t(new RegExp(`<html lang="${l}" dir="${l === 'ur' ? 'rtl' : 'ltr'}"[ >]`).test(html), rel + ': wrong language'); t(!/undefined|\{\w+\}|null/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), rel + ': unfilled text');
      const title = /<title>(.*?)<\/title>/.exec(html)[1]; t(!titles.has(title), rel + ': title used twice'); titles.add(title); t([...title].length <= 75, rel + ': long title');
      for (const [, h] of html.matchAll(/(?:href|src)="(\.\.?\/[^"#?]*)[^"]*"/g)) { const at = path.join(ROOT, rel, h); t(fs.existsSync(at) && (!h.endsWith('/') || fs.existsSync(path.join(at, 'index.html'))), `${rel}: no such file ${h}`); }
      if (f) {
        const w = FILES[`${f.id}-${l}.docx`] || []; t(FILES[`${f.id}-${l}.pdf`] === L.length, rel + ': PDF pages'); t(w[0] === L.length, rel + ': Word pages');
        for (const x of L) t(flat(w[1] || '').includes(flat(x.text)), `${rel}: letter ${x.n} differs in the Word file`);
        t(html.includes(`${set}/files/${f.id}-${l}.pdf" download`) && html.includes(`${set}/files/${f.id}-${l}.docx" download`), rel + ': download buttons');
      } else t((html.match(/class="hub-app"/g) || []).length === X.PAGES.length + 1, rel + ': cards');
      await p.setViewportSize({ width: 360, height: 800 }); await p.goto(base + rel, { waitUntil: 'load' });
      for (const w of [360, 1100]) { await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(60); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); t(o <= 1, `${rel} at ${w}: ${o} px too wide`); }
      t(await p.evaluate(() => document.querySelector('h1').getBoundingClientRect().height > 10 && getComputedStyle(document.body).direction) === (l === 'ur' ? 'rtl' : 'ltr'), rel + ': direction or headline');
      if (f) {
        const n = L.length - 1; await p.locator('[data-let=copy]').nth(n).click(); t(await p.evaluate(() => window.__copied) === L[n].text, rel + ': copy');
        await p.locator('[data-let=print]').nth(n).click(); t(String(await p.evaluate(() => window.__printed)) === 'letter-' + L[n].n, rel + ': print one letter');
        await p.emulateMedia({ media: 'print' }); t(await p.evaluate(() => [...document.querySelectorAll('.let-paper')].filter(e => e.getClientRects().length).length === 1 && !document.querySelector('h1').getClientRects().length), rel + ': something else is printed too'); await p.emulateMedia({ media: null });
      }
      if (l === 'hi') { await p.selectOption('select', 'ta'); await p.waitForURL('**/ta/' + X.pathOf(f && f.id, 'en'), { timeout: 5000 }).then(() => ok++, () => bad.push(rel + ': language switch went to ' + p.url())); await p.evaluate(() => localStorage.clear());      /* a chosen language follows the visitor to the next page */ }
      /* the button "write it in the tool" opens the same kind of letter */
      if (f && X.APP && (l === 'en' || l === 'ur')) for (const x of L) { await p.goto(`${base}apps/${X.APP}/?lang=${l}&type=${x.type}${x.item ? '&item=' + x.item : ''}`, { waitUntil: 'load' }); await p.waitForTimeout(150); const subj = x.text.split('\n\n')[2]; if (f.leave !== undefined) t(await p.evaluate(ty => !!ty && document.querySelectorAll('select, [role=radio], .is-on, [aria-pressed]').length > 0, x.type), rel + ': the tool did not open'); else if (!subj.includes('_')) t(flat(await p.evaluate(() => document.body.innerText)).includes(flat(subj)), `${rel}: the tool shows another letter for ${x.type} ${x.item || ''}`); }
      t(!errs.length, rel + ': ' + errs.slice(0, 3).join(' | '));
    }
    await c.close();
  };
  await Promise.all(Array.from({ length: 6 }, work)); await b.close(); srv.close();
  bad.sort().forEach(x => console.log('FAIL  ' + x)); console.log(`=== letters and speeches: ${bad.length ? 'FAIL' : 'PASS'} (${ok} checks ok, ${bad.length} errors) ===`); process.exit(bad.length ? 1 : 0);
});
