#!/usr/bin/env node
/* The converter box in the Kruti Dev guide: node tools/tests/_kruti_guide.check.js   (12 languages at 360 px, one on a computer; about 15 s)
 * Both ways, the same result as the tool's engine, unknown characters marked, copy, the key chart as text, nothing wider than the screen, nothing sent anywhere
 * (the Urdu pages load their font from Google, like every Urdu page of the site). */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(__dirname, '..', '..'), { chromium } = require('playwright-core'), G = require('../../guides/_build/kruti.js');
const LANGS = Object.keys(G.T), SHOTS = path.join(ROOT, 'tools', 'shots', 'kruti'), TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', json: 'application/json', svg: 'image/svg+xml' };
fs.mkdirSync(SHOTS, { recursive: true });
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }); r.end(d || ''); }); });
let ok = 0; const bad = [], t = (x, m) => { if (x) ok++; else { bad.push(m); console.log('FAIL', m); } };
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`, b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }), jobs = [...LANGS.map(l => [l, 360]), ['hi', 1200]];
  const work = async () => { for (let j; (j = jobs.shift());) {
    const [l, w] = j, c = await b.newContext({ viewport: { width: w, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage(), errs = [], at = `${l} ${w}: `;
    p.on('pageerror', e => errs.push(e.message)); p.on('request', r => { if (!r.url().startsWith(base) && !r.url().startsWith('data:') && !(l === 'ur' && /^https:\/\/fonts\.g/.test(r.url()))) errs.push('asks ' + r.url()); }); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
    await p.goto(`${base}guides/${l === 'en' ? '' : l + '/'}kruti-dev-to-unicode/`); await p.waitForFunction(() => window.KRUTI && window.EDU); await p.waitForTimeout(500);
    const out = () => p.locator('#g-kd-out').textContent(), type = async s => { await p.fill('#g-kd-in', s); await p.waitForTimeout(250); }, tr = G.T[l];
    await type('fd;k /keZ izkFkZuk'); t(await out() === 'किया धर्म प्रार्थना', at + 'Kruti Dev to Unicode: ' + await out()); t((await p.locator('#g-kd-st').textContent()).includes(tr.status_ok), at + 'says that all is converted');
    await p.click('#g-kd-copy'); t(await p.evaluate(() => navigator.clipboard.readText()) === 'किया धर्म प्रार्थना', at + 'copy');
    await p.click('[data-dir="u2k"]'); t(await p.inputValue('#g-kd-in') === 'किया धर्म प्रार्थना' && await out() === 'fd;k /keZ izkFkZuk', at + 'and back: ' + await out()); t((await p.locator('#g-kd-outl').textContent()) === tr.out_k, at + 'the names follow the direction');
    await p.click('[data-dir="k2u"]'); await type('fd;k 中'); t(await p.locator('#g-kd-out mark').count() === 1, at + 'a character it does not know is marked');
    await type(''); t((await out()) === tr.empty_out, at + 'empty again'); await p.click('#g-kd-ex'); await p.waitForTimeout(150); t((await out()).startsWith('भारत सरकार'), at + 'sample');
    const d = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, keys: document.querySelectorAll('#keys kbd').length, h1: document.querySelector('main h1').textContent })); t(d.wide <= 0, at + 'wider than the screen by ' + d.wide); t(d.keys > 150, at + 'keys ' + d.keys); t(!errs.length, at + errs.join(' | '));
    if (['en', 'hi', 'ur', 'ta'].includes(l)) { await p.locator('#convert').scrollIntoViewIfNeeded(); await p.evaluate(() => document.getElementById('convert').scrollIntoView()); await p.screenshot({ path: path.join(SHOTS, `${l}-${w}.png`) }); await p.evaluate(() => document.getElementById('keys').scrollIntoView()); await p.screenshot({ path: path.join(SHOTS, `${l}-${w}-keys.png`) }); }
    await c.close();
  } };
  await Promise.all(Array.from({ length: 4 }, work)); await b.close(); srv.close(); console.log(`=== Kruti Dev guide: ${bad.length ? 'FAIL' : 'PASS'} (${ok} ok, ${bad.length} wrong) ===`); process.exit(bad.length ? 1 : 0);
});
