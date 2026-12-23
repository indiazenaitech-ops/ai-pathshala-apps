#!/usr/bin/env node
/* The ready leave letters as one printable A4 PDF per language: guides/pdf/leave-letters-<lang>.pdf (7 pages, one letter
 * each). Text: guides/_build/letters.js. Fonts: Google's Noto fonts (Open Font License), loaded while building only.
 *   node guides/_build/pdf.js [kn,bn]   then   node guides/_build/build.js */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require(path.resolve(__dirname, '../../tools/node_modules/playwright-core'));
const LET = require('./letters.js');
const OUT = path.resolve(__dirname, '..', 'pdf');
const FONT = { hi: 'Devanagari', mr: 'Devanagari', bn: 'Bengali', gu: 'Gujarati', pa: 'Gurmukhi', or: 'Oriya', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function html(L) {
  const fam = L === 'ur' ? 'Noto Nastaliq Urdu' : FONT[L] ? 'Noto Sans ' + FONT[L] : 'Noto Sans', w = LET.T[L];
  return `<!doctype html><html lang="${L}" dir="${L === 'ur' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(w.h)}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;700&family=${fam.replace(/ /g, '+')}:wght@400;700&display=block" rel="stylesheet">
<style>@page{size:A4;margin:22mm 20mm 16mm}*{box-sizing:border-box;margin:0}
body{font-family:"${fam}","Noto Sans",sans-serif;font-size:13.5pt;line-height:${L === 'ur' ? 2.3 : 1.75};color:#111}
section{break-after:page;height:255mm;display:flex;flex-direction:column}section:last-child{break-after:auto}
h1{font-size:12pt;color:#8a4a12;border-bottom:1px solid #d9c7b0;padding-bottom:3mm;margin-bottom:8mm}
div{white-space:pre-line;flex:1}footer{font-size:9pt;color:#777;direction:ltr;text-align:center}</style></head><body>
${LET.lettersOf(L).map(l => `<section><h1>${l.n}. ${esc(l.title)}</h1><div>${esc(l.text)}</div><footer>apnipathshala.ai</footer></section>`).join('\n')}
</body></html>`;
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: require('../../tools/chrome-path')(), headless: true });
  const langs = (process.argv[2] || Object.keys(LET.T).join(',')).split(',');
  await Promise.all(langs.map(async L => {
    const page = await browser.newPage();
    await page.setContent(html(L), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const fam = await page.evaluate(() => document.fonts.size && [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family).join(', '));
    const file = path.join(OUT, LET.pdfName(L));
    await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true });
    const n = (fs.readFileSync(file, 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    console.log(L, Math.round(fs.statSync(file).size / 1024) + ' KB', n + ' pages', [...new Set(String(fam).split(', '))].join(', '));
    if (n !== 7) process.exitCode = 1;
  }));
  await browser.close();
})();
