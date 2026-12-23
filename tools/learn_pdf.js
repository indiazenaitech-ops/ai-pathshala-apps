#!/usr/bin/env node
/* Prints the "learn a language" PDFs: learn/pdf/<language>-through-<language>.pdf (all 456 lines, A4), .webp (picture of page 1)
 * and .jpg (1200 x 630, for WhatsApp and other shares). Then run tools/build_learn.js. Needs the network (Google Fonts: Noto, Open
 * Font License, only while building) and python with pymupdf + pillow (guides/_build/files_shrink.py makes the PDFs small).
 *   node tools/learn_pdf.js [--lang hi,ta] [--learn en,kn] [--jobs 5]      all 132 take about two minutes
 * Text wider than its column, a missing font or fewer than 3 pages = exit 1. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'learn', 'pdf');
const { chromium } = require('playwright-core');
const D = require('./learn'), T = D.T;
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1].split(','); };
const FONT = { en: 'Noto Sans', hi: 'Noto Sans Devanagari', mr: 'Noto Sans Devanagari', bn: 'Noto Sans Bengali', gu: 'Noto Sans Gujarati', pa: 'Noto Sans Gurmukhi', or: 'Noto Sans Oriya', ta: 'Noto Sans Tamil', te: 'Noto Sans Telugu', kn: 'Noto Sans Kannada', ml: 'Noto Sans Malayalam', ur: 'Noto Nastaliq Urdu' };
const COLOR = '#b45309', TINT = '#fff4e2';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const font = list => '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?' + [...new Set(list)].map(f => 'family=' + f.replace(/ /g, '+') + ':wght@400;700').join('&amp;') + '&amp;display=block">';
const title = (l, x) => D.text(l, x)[0].replace(/ \(PDF\)$/, '');

function html(l, x) {
  const ur = l === 'ur', fam = ['Noto Sans', FONT[l], FONT[x]];
  return `<!doctype html><html lang="${l}" dir="${ur ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(title(l, x))} · apnipathshala.ai</title>${font(fam)}<style>
* { box-sizing: border-box; margin: 0; padding: 0 } html { -webkit-print-color-adjust: exact }
body { width: 190mm; background: #fff; color: #1c1917; font-family: "Noto Sans", "${FONT[l]}", "${FONT[x]}"; font-size: 9pt; line-height: ${ur ? 1.9 : 1.32} }
h1 { font-size: 17pt; line-height: ${ur ? 1.9 : 1.3}; color: ${COLOR}; text-align: center } .k { text-align: center; color: #57534e; margin: 1mm 0 4mm }
main { columns: 2; column-gap: 6mm }
section { margin-bottom: 3mm } h2 { font-size: 10pt; line-height: ${ur ? 1.9 : 1.4}; color: ${COLOR}; background: ${TINT}; border-radius: 1.5mm; padding: .6mm 2mm; break-after: avoid }
p { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 2.5mm; padding: .9mm 2mm; border-bottom: .2mm solid #e7e5e4; break-inside: avoid } p:nth-child(2) { break-before: avoid }
b { font-size: ${x === 'ur' ? 10 : 9.6}pt } [lang="ur"] b, b[lang="ur"] { line-height: 1.9 } i { font-style: normal; font-size: 7.6pt; color: #57534e; font-family: "Noto Sans"; line-height: 1.3 }
</style></head><body><h1>${esc(title(l, x))}</h1><div class="k">${esc(D.fill(T[l].kick, l))}</div><main>${D.topics(l, x).map(g => `<section><h2>${esc(g.h)}</h2>${g.rows.map(r => `<p><span>${esc(r.m)}</span><span><b lang="${x}" dir="auto">${esc(r.t)}</b>${r.r ? `<br><i dir="ltr">${esc(r.r)}</i>` : ''}</span></p>`).join('')}</section>`).join('')}</main></body></html>`;
}
/* the share picture: the title and three lines of the page */
function share(l, x) {
  const ur = l === 'ur', t = Object.fromEntries(D.topics(l, x).map(g => [g.id, g.rows])), rows = [t.greetings[3], t.basics[3], t.questions[8]];
  return `<!doctype html><html lang="${l}" dir="${ur ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">${font(['Noto Sans', FONT[l], FONT[x]])}<style>
* { box-sizing: border-box; margin: 0 } body { width: 1200px; height: 630px; overflow: hidden; background: ${TINT}; color: #1c1917; font-family: "Noto Sans", "${FONT[l]}", "${FONT[x]}"; padding: 44px 60px; display: flex; flex-direction: column; justify-content: space-between }
h1 { font-size: 50px; line-height: ${ur ? 1.8 : 1.25}; color: ${COLOR} } ul { list-style: none; padding: 0; display: grid; gap: 14px }
li { background: #fff; border-radius: 18px; padding: 12px 28px; display: grid; grid-template-columns: 5fr 6fr; gap: 24px; align-items: center; font-size: 28px; line-height: ${ur ? 1.8 : 1.3} } b { font-size: 34px; line-height: ${x === 'ur' ? 1.8 : 1.35} } i { font-style: normal; font-size: 22px; color: #57534e; font-family: "Noto Sans" }
footer { display: flex; justify-content: space-between; font-size: 26px; line-height: ${ur ? 1.8 : 1.3} } footer b { font-size: 28px; color: ${COLOR} }</style></head>
<body><h1>${esc(title(l, x))}</h1><ul>${rows.map(r => `<li><span>${esc(r.m)}</span><span><b lang="${x}" dir="auto">${esc(r.t)}</b>${r.r ? `<br><i dir="ltr">${esc(r.r)}</i>` : ''}</span></li>`).join('')}</ul><footer><span>${esc(D.fill(T[l].kick, l))}</span><b dir="ltr">apnipathshala.ai</b></footer></body></html>`;
}
const foot = '<div style="width:100%;padding:0 10mm;font:7pt sans-serif;color:#78716c;display:flex;justify-content:space-between"><b>apnipathshala.ai/learn</b><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const jobs = [], made = []; let bad = 0;
  for (const l of arg('--lang') || D.LANGS) for (const x of D.targets(l)) if (!arg('--learn') || arg('--learn').includes(x)) jobs.push([l, x]);
  const b = await chromium.launch({ executablePath: require('./chrome-path')(), headless: true });
  const work = async () => {
    const ctx = await b.newContext({ viewport: { width: 718, height: 1000 } }), p = await ctx.newPage(), q = await ctx.newPage(); await q.setViewportSize({ width: 1200, height: 630 });
    for (let j; (j = jobs.shift());) {
      const [l, x] = j, f = path.join(OUT, `${D.SLUG[x]}-through-${D.SLUG[l]}`);
      try {
        await p.setContent(html(l, x), { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
        /* a long word gets smaller letters rather than a break in the middle */
        const r = await p.evaluate(() => ({ cut: [...document.querySelectorAll('p > span')].filter(e => { for (let z = 1; e.scrollWidth > e.clientWidth && z > .7;) { z -= .05; e.style.fontSize = z * 9 + 'pt'; for (const k of e.querySelectorAll('b')) k.style.fontSize = z * 9.6 + 'pt'; } return e.scrollWidth > e.clientWidth + 1; }).map(e => e.textContent), fonts: [...document.fonts].filter(x => x.status === 'error').length }));
        await p.pdf({ path: f + '.pdf', format: 'A4', printBackground: true, tagged: false, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: foot, margin: { top: '9mm', bottom: '12mm', left: '10mm', right: '10mm' } });
        const pages = (fs.readFileSync(f + '.pdf', 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
        await q.setContent(share(l, x), { waitUntil: 'load' }); await q.evaluate(() => document.fonts.ready);
        const tall = await q.evaluate(() => { const u = document.querySelector('ul'); for (let z = 1; document.body.scrollHeight > 630 && z > .7;) { z -= .04; u.style.zoom = z; } return document.body.scrollHeight > 631 || [...document.querySelectorAll('li > span')].some(e => e.scrollWidth > e.clientWidth + 1); });
        await q.screenshot({ path: f + '.jpg', type: 'jpeg', quality: 74 }); made.push(f + '.pdf');
        if (r.cut.length || r.fonts || pages < 3 || tall) { bad++; console.log('FAIL', path.basename(f), 'pages', pages, 'fonts missing', r.fonts, 'share picture too full', tall, 'cut', r.cut.slice(0, 4).join(' | ')); }
        else console.log('ok  ', path.basename(f), pages, 'pages');
      } catch (e) { bad++; console.log('FAIL', path.basename(f), String(e).slice(0, 200)); }
    }
    await ctx.close();
  };
  await Promise.all(Array.from({ length: +(arg('--jobs') || [5])[0] }, work)); await b.close();
  /* small files, and a picture of page 1; two at a time */
  const half = Math.ceil(made.length / 2), run = list => new Promise(done => { if (!list.length) return done(0); const c = cp.spawn('python', [path.join(ROOT, 'guides/_build/files_shrink.py'), '--width=600', ...list], { stdio: ['ignore', 'ignore', 'inherit'] }); c.on('close', done); c.on('error', () => done(1)); });
  const codes = await Promise.all([run(made.slice(0, half)), run(made.slice(half))]); if (codes.some(Boolean)) { bad++; console.log('FAIL files_shrink.py'); }
  const kb = made.map(f => fs.statSync(f).size / 1024); console.log(`${made.length} PDFs, biggest ${Math.max(0, ...kb).toFixed(0)} KB, all ${(kb.reduce((a, k) => a + k, 0) / 1024).toFixed(1)} MB; ${bad} problems`);
  process.exit(bad ? 1 : 0);
})();
