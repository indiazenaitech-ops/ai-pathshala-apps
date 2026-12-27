#!/usr/bin/env node
/* Prints the ready letters of tools/letters.js: letters/files/<id>-<lang>.pdf (one A4 page per letter), .jpg (1200 x 630 for shares), and runs
 * tools/forms_docx.py for the Word files. Then run tools/build_letters.js. Needs the network (Google Fonts: Noto) and python (python-docx).
 *   node tools/letters_pdf.js [--lang hi,ta] [--set speeches] [--only sick-leave-application,...]      a letter that needs a second page or a missing font = exit 1 */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { chromium } = require('playwright-core'), SET = process.argv.includes('speeches') ? 'speeches' : 'letters', X = require('./' + SET), OUT = path.resolve(__dirname, '..', SET, 'files');
const title = x => SET === 'speeches' ? `<h2>${esc(x.title)}</h2>` : '';      /* a letter has no headline */
const at = process.argv.indexOf('--lang'), langs = at < 0 ? X.LANGS : process.argv[at + 1].split(',');
const o1 = process.argv.indexOf('--only'), only = o1 < 0 ? null : process.argv[o1 + 1].split(',');
const FONT = { en: 'Noto Sans', hi: 'Noto Sans Devanagari', mr: 'Noto Sans Devanagari', bn: 'Noto Sans Bengali', gu: 'Noto Sans Gujarati', pa: 'Noto Sans Gurmukhi', or: 'Noto Sans Oriya', ta: 'Noto Sans Tamil', te: 'Noto Sans Telugu', kn: 'Noto Sans Kannada', ml: 'Noto Sans Malayalam', ur: 'Noto Nastaliq Urdu' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const head = l => `<!doctype html><html lang="${l}" dir="${l === 'ur' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>apnipathshala.ai</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?${[...new Set(['Noto Sans', FONT[l]])].map(f => 'family=' + f.replace(/ /g, '+') + ':wght@400;700').join('&amp;')}&amp;display=block">`;
/* lines to write on by hand are longer than on the screen */
const paper = (p, l) => `${head(l)}<style>@page { size: 210mm 297mm; margin: 0 } * { box-sizing: border-box; margin: 0 } body { font-family: "Noto Sans", "${FONT[l]}"; font-size: 13pt; line-height: ${l === 'ur' ? 2.2 : 1.7}; color: #111; background: #fff }
section { width: 210mm; height: 297mm; padding: 20mm 22mm 10mm; break-after: page; display: flex; flex-direction: column; overflow: hidden } section:last-child { break-after: auto } h2 { font-size: 16pt; margin-bottom: 5mm } div { white-space: pre-line; flex: 1; min-height: 0; overflow-wrap: anywhere } footer { font-size: 7pt; color: #888; text-align: end; line-height: 1 }</style></head><body>${X.lettersOf(p, l).map(x => `<section>${title(x)}<div>${esc(x.text.replace(/_{10}/g, '_'.repeat(15)))}</div><footer dir="ltr">apnipathshala.ai</footer></section>`).join('')}</body></html>`;
const share = (p, l, png) => `${head(l)}<style>* { box-sizing: border-box; margin: 0 } body { width: 1200px; height: 630px; overflow: hidden; background: #f6efe2; font-family: "Noto Sans", "${FONT[l]}"; position: relative; color: #1c1917 }
div { position: absolute; inset-inline-start: 60px; top: 0; bottom: 0; width: 540px; display: flex; flex-direction: column; justify-content: center; gap: 22px } h1 { font-size: 58px; line-height: ${l === 'ur' ? 1.9 : 1.25}; color: #0b4f5c } p { font-size: 27px; line-height: ${l === 'ur' ? 1.9 : 1.45} } b { font-size: 28px; color: #0b4f5c; align-self: flex-start }
img { position: absolute; inset-inline-end: 80px; top: 40px; width: 460px; border-radius: 8px; box-shadow: 0 18px 50px rgba(0,0,0,.25); transform: rotate(${l === 'ur' ? -3 : 3}deg) }</style></head><body><div><h1>${esc(X.name(p, l))}</h1><p>${esc(SET === 'speeches' ? X.texts(p, l).names[0] : X.T[l].crumb)} · PDF + Word</p><b dir="ltr">apnipathshala.ai</b></div><img src="data:image/png;base64,${png}"></body></html>`;

const words = j => { const d = JSON.parse(j); for (const l in d) if (!langs.includes(l)) delete d[l]; else for (const k in d[l]) if (only && !only.includes(k.split(':')[1])) delete d[l][k]; return JSON.stringify(d); };        /* only what was asked for: a Word file gets other bytes every time */
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const jobs = [], b = await chromium.launch({ executablePath: require('./chrome-path')(), headless: true }); let bad = 0;
  for (const p of X.PAGES.filter(p => !only || only.includes(p.id))) for (const l of langs) jobs.push([p, l]);
  const work = async () => {
    const c = await b.newContext({ viewport: { width: 1200, height: 1200 } }), g = await c.newPage(), q = await c.newPage(); await q.setViewportSize({ width: 1200, height: 630 });
    for (let j; (j = jobs.shift());) {
      const [p, l] = j, o = path.join(OUT, `${p.id}-${l}`);
      try {
        await g.setContent(paper(p, l), { waitUntil: 'load' }); await g.evaluate(() => document.fonts.ready); await g.waitForTimeout(150);
        await g.evaluate(() => { const over = () => [...document.querySelectorAll('div')].some(e => e.scrollHeight > e.clientHeight + 2); for (let pt = 12.5; pt >= 11 && over(); pt -= .5) document.body.style.fontSize = pt + 'pt'; });      /* a long text: slightly smaller letters */
        const r = await g.evaluate(() => ({ cut: [...document.querySelectorAll('div')].filter(e => e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 1).length, fonts: [...document.fonts].filter(x => x.status === 'error').length, min: Math.min(...[...document.querySelectorAll('div')].map(e => { const s = document.createRange(); s.selectNodeContents(e); return e.clientHeight - s.getBoundingClientRect().height; })) }));
        await g.pdf({ path: o + '.pdf', preferCSSPageSize: true, printBackground: true });
        const n = (fs.readFileSync(o + '.pdf', 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, png = await g.locator('section').first().screenshot();
        await q.setContent(share(p, l, png.toString('base64')), { waitUntil: 'load' }); await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(100);
        await q.screenshot({ path: o + '.jpg', type: 'jpeg', quality: 78 });
        if (r.cut || r.fonts || n !== p.letters.length) { bad++; console.log('FAIL', path.basename(o), JSON.stringify(r), 'pages', n); } else console.log('ok  ', path.basename(o), n, 'pages, room left', Math.round(r.min), 'px');
      } catch (e) { bad++; console.log('FAIL', path.basename(o), String(e).slice(0, 200)); }
    }
    await c.close();
  };
  await Promise.all(Array.from({ length: 5 }, work)); await b.close();
  const y = cp.spawnSync('python', ['-X', 'utf8', path.join(__dirname, 'forms_docx.py'), OUT], { input: words(cp.execFileSync(process.execPath, [path.join(__dirname, SET + '.js'), '--json-word'], { encoding: 'utf8', maxBuffer: 1 << 26 })), encoding: 'utf8' }); console.log((y.stdout + y.stderr).trim()); if (y.status) bad++;
  process.exit(bad ? 1 : 0);
})();
