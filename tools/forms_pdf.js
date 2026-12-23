#!/usr/bin/env node
/* Prints the blank forms of tools/forms.js: forms/files/<id>-<lang>.pdf (A4), .webp (picture of page 1), .jpg (1200 x 630 for shares), and runs
 * tools/forms_xlsx.py for the Excel files and tools/forms_docx.py for the Word files. Then run tools/build_forms.js. Needs the network (Google Fonts: Noto) and python (pymupdf, pillow, openpyxl).
 *   node tools/forms_pdf.js [--only salary-slip] [--lang hi,ta]
 * Labels that do not fit get smaller letters; what still does not fit, a wrong number of pages or a missing font = exit 1. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'forms', 'files');
const { chromium } = require('playwright-core');
const F = require('./forms');
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1].split(','); };
const FONT = { en: 'Noto Sans', hi: 'Noto Sans Devanagari', mr: 'Noto Sans Devanagari', bn: 'Noto Sans Bengali', gu: 'Noto Sans Gujarati', pa: 'Noto Sans Gurmukhi', or: 'Noto Sans Oriya', ta: 'Noto Sans Tamil', te: 'Noto Sans Telugu', kn: 'Noto Sans Kannada', ml: 'Noto Sans Malayalam', ur: 'Noto Nastaliq Urdu' };
const link = l => 'https://fonts.googleapis.com/css2?' + [...new Set(['Noto Sans', FONT[l]])].map(f => 'family=' + f.replace(/ /g, '+') + ':wght@400;700').join('&amp;') + '&amp;family=Noto+Sans+Symbols+2&amp;display=block';
function html(f, l) {
  const ur = l === 'ur', lh = ur ? 1.75 : 1.3, W = f.wide ? 297 : 210, H = f.wide ? 210 : 297;
  return `<!doctype html><html lang="${l}" dir="${ur ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${F.name(f, l)} · apnipathshala.ai</title><link rel="stylesheet" href="${link(l)}"><style>
@page { size: ${W}mm ${H}mm; margin: 0 } * { box-sizing: border-box; margin: 0; padding: 0 } i, em { font-style: normal }
body { background: #fff; color: #111; font-family: "Noto Sans", "${FONT[l]}", "Noto Sans Symbols 2"; font-size: 10.5pt; line-height: ${lh} }
.page { width: ${W}mm; height: ${H}mm; padding: 9mm 11mm 6mm; display: flex; flex-direction: column; gap: 3mm; overflow: hidden; break-after: page } .page:last-child { break-after: auto }
.page.wide { padding: 7mm 9mm 5mm; gap: 2.2mm }
h1 { font-size: 17pt; text-align: center; line-height: ${ur ? 1.8 : 1.3} } h2 { font-size: 11.5pt }
footer { margin-top: auto; text-align: right; font-size: 7pt; color: #777; line-height: 1 }
.sig { flex: 1.6; min-width: 0; text-align: center } .sig i { display: block; border-top: .3mm solid #333; margin-top: 9mm } .sig span { font-size: 9pt; line-height: ${ur ? 1.6 : 1.3} }
.page > .ln, .rc > .ln { flex: none }
.row { display: flex; gap: 6mm; align-items: flex-end } .end { margin-top: auto }
.ln { display: flex; align-items: flex-end; gap: 1.5mm; flex: 1; min-width: 0; min-height: 7mm } .ln span { white-space: nowrap; font-size: calc(10pt * var(--f, 1)); line-height: ${ur ? 1.6 : 1.25} } .ln span:empty { display: none } .ln i { flex: 1; min-width: 12mm; border-bottom: .3mm dotted #333; height: 5mm }
.w2 { flex: 1.6 } .w3 { flex: 3 } .big span { font-weight: 700; font-size: calc(12pt * var(--f, 1)) } .all { grid-column: 1 / -1 } .mid { flex: none; width: 90mm; margin: 0 auto }
.g2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1mm 8mm } .g2 .ln { flex: none }
table { width: 100%; border-collapse: collapse; table-layout: fixed } th, td { border: .3mm solid #333; padding: .7mm 2mm; text-align: start; font-size: 10pt; height: 7mm } th { background: #eee; -webkit-print-color-adjust: exact } .am { width: 42mm } .sum td { font-weight: 700; background: #f5f5f5; -webkit-print-color-adjust: exact }
.att th, .att td { padding: 0; text-align: center; font-size: 8pt; height: 5mm; line-height: 1.1 } .att .r { width: 10mm } .att .nm { width: 52mm } .att .t { width: 9mm } .att tr td:nth-child(5n+2) { border-inline-end-width: .5mm } .att tbody tr:nth-child(5n) td { border-bottom-width: .5mm } .att th { font-size: ${ur ? 6.5 : 7.5}pt }
.keys { flex: 2.6; font-size: 8pt; line-height: 1.5 } .keys b { display: inline-block; min-width: 5mm; padding: 0 1mm; border: .25mm solid #555; border-radius: 1mm; text-align: center }
.tt { flex: 1 } .tt th, .tt td { text-align: center; font-size: 10pt; padding: .5mm } .tt .d { width: 28mm } .tt .br { width: 13mm; background: #eee; -webkit-print-color-adjust: exact; font-weight: 700 } .tt .br span { writing-mode: vertical-rl; white-space: nowrap; ${ur ? '' : 'transform: rotate(180deg); '}display: inline-block } .tt thead tr { height: 9mm } .tt tbody tr { height: 21mm }
.rc { flex: 1; display: flex; flex-direction: column; gap: 1.6mm; min-height: 0 } .rc header { display: flex; align-items: center; justify-content: center; position: relative } .rc header em { position: absolute; inset-inline-end: 0; font-size: 9pt; border: .3mm solid #333; border-radius: 1.5mm; padding: .3mm 2mm }
.two { gap: 1.5mm } .two h1, .rent h1 { font-size: 14pt } .two th, .two td { height: ${ur ? 5.8 : 5.5}mm; padding: 0 2mm; font-size: ${ur ? 7.6 : 9}pt; line-height: ${ur ? 1.55 : 1.2} } .two .ln { min-height: 6mm } .two .ln i { height: 4.6mm }
.cut { border-top: .3mm dashed #777; text-align: center; height: 0; margin: 2.5mm 0 } .cut span { position: relative; top: -2.6mm; background: #fff; padding: 0 3mm; font-size: 8pt; color: #555; line-height: 1.2; display: inline-block }
.pay { font-size: 9pt; flex: 2 } .bx { white-space: nowrap; margin-inline-start: 2.5mm } .bx::before { content: ""; display: inline-block; width: 3mm; height: 3mm; border: .3mm solid #333; margin-inline-end: 1mm; vertical-align: -.3mm }
.lft { flex: 2.2; min-width: 0 } .stamp { width: 21mm; height: 21mm; border: .3mm dashed #555; font-size: 7.5pt; color: #555; display: grid; place-items: center; text-align: center; line-height: ${ur ? 1.6 : 1.2}; padding: 1mm }
.net { border: .5mm solid #111; border-radius: 2mm; display: flex; align-items: center; gap: 4mm; padding: 2mm 4mm; font-size: 13pt } .net i { flex: 1; border-inline-start: .3mm solid #999; padding-inline-start: 4mm; min-height: 9mm; line-height: 9mm; direction: ltr } .sal { gap: 4mm } .sal h1 { margin-top: 2mm } .sg { padding-top: 14mm }
.qp { gap: 1.8mm; padding: 10mm 14mm 7mm } .qp .g2 { gap: .5mm 8mm } .ins { border: .3mm solid #555; border-radius: 1.5mm; padding: 1.5mm 3mm; font-size: 9.5pt } .ins ul { padding-inline-start: 5mm } .sec { padding-top: 2mm } .sec h2 { text-align: center; font-size: 12.5pt; line-height: ${ur ? 1.7 : 1.35} } .sec p { display: flex; justify-content: space-between; gap: 6mm } .sec p b:last-child { white-space: nowrap } .q { flex: 1; display: flex; flex-direction: column; justify-content: space-evenly } .q p { display: flex; align-items: flex-end; gap: 2mm } .q p b { width: 7mm } .q p i { flex: 1; border-bottom: .3mm dotted #333; height: 4.5mm } .q .op, .q .l2 { padding-inline-start: 9mm } .q .l2 { padding-inline-end: 9mm } .or { text-align: center; font-weight: 700 } .p2 { gap: 2.4mm }
.bio { padding: 8mm 8mm 5mm; gap: 2.5mm } .frame { flex: 1; min-height: 0; position: relative; border: 1.1mm double #8a1c2b; border-radius: 1mm; padding: 6mm 14mm 9mm; display: flex; flex-direction: column; gap: 1mm; -webkit-print-color-adjust: exact } .cn { position: absolute; width: 13mm; height: 13mm; border: .5mm solid #8a1c2b } .cn::after { content: ""; position: absolute; inset: 2mm; background: #8a1c2b; transform: rotate(45deg) scale(.55) } .cn:nth-of-type(1) { left: 1.5mm; top: 1.5mm; border-right: 0; border-bottom: 0 } .cn:nth-of-type(2) { right: 1.5mm; top: 1.5mm; border-left: 0; border-bottom: 0 } .cn:nth-of-type(3) { left: 1.5mm; bottom: 1.5mm; border-right: 0; border-top: 0 } .cn:nth-of-type(4) { right: 1.5mm; bottom: 1.5mm; border-left: 0; border-top: 0 }
.bio h1 { font-size: 24pt; color: #8a1c2b } .bio h2 { color: #8a1c2b; font-size: 12.5pt; border-bottom: .4mm solid #d8a94a; line-height: ${ur ? 1.6 : 1.4}; margin-top: ${ur ? 1.5 : 3}mm } .bio h1 + h2 { margin-top: 0 } .bio .bd { display: flex; flex-direction: column; flex: 4 } .bio .bd .ln:last-child:nth-of-type(4) { margin-inline-start: 48.5mm } .bio .bd .ln { flex: 1 } .bio .bd .ln span { min-width: 47mm } .bio .ln span { font-size: calc(10.5pt * var(--f, 1)) } .bio .ph { flex: 10; position: relative } .bio .ph .ln:nth-of-type(-n+6) { margin-inline-end: 44mm } .photo { position: absolute; inset-inline-end: 0; top: 2.5mm; width: 37mm; height: 47mm; border: .4mm solid #8a1c2b; border-radius: 1.5mm; display: grid; place-items: center; color: #888; font-size: 10pt } .bio .bd:nth-of-type(2) { flex: 7 } .bio .g2 .ln { min-height: ${ur ? 8 : 8}mm }
.cv { gap: ${ur ? 1.4 : l === 'en' ? 1.7 : 1.4}mm; padding: 10mm 15mm 6mm } ${ur ? '.cv .ln { min-height: 6.6mm } ' : ''} .cv .ln.big span { font-size: calc(14pt * var(--f, 1)) } .cv h2 { background: #e9eef2; -webkit-print-color-adjust: exact; border-inline-start: 1.2mm solid #1f4e79; color: #1f4e79; padding: .4mm 2.5mm; font-size: 11pt; line-height: ${ur ? 1.7 : 1.4}; margin-top: ${ur ? .8 : 1.5}mm } .cv th { font-size: 8.5pt; text-align: center; line-height: ${ur ? 1.6 : 1.2}; padding: .7mm 1mm } .cv th:nth-child(4) { width: 18mm } .cv th:nth-child(5) { width: 22mm } .cv td { height: ${ur ? 6.4 : 7.2}mm } .cv .top { align-items: flex-start } .hf { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1.7mm } .hf .ln { flex: none } .dc { font-size: 9.5pt; line-height: ${ur ? 1.9 : 1.45} } .cv .sig i { margin-top: 5mm }
</style></head><body>${F.pages(f, l).join('')}</body></html>`;
}
const TINT = '#e8f3f1', DARK = '#0b4f5c', esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const share = (f, l, png) => `<!doctype html><html lang="${l}" dir="${l === 'ur' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><link rel="stylesheet" href="${link(l)}"><style>
* { box-sizing: border-box; margin: 0 } body { width: 1200px; height: 630px; overflow: hidden; background: ${TINT}; font-family: "Noto Sans", "${FONT[l]}"; position: relative; color: #1c1917 }
div { position: absolute; inset-inline-start: 60px; top: 0; bottom: 0; width: 500px; display: flex; flex-direction: column; justify-content: center; gap: 24px }
h1 { font-size: 60px; line-height: ${l === 'ur' ? 1.9 : 1.25}; color: ${DARK} } p { font-size: 29px; line-height: ${l === 'ur' ? 1.9 : 1.4} } b { font-size: 28px; color: ${DARK} }
img { position: absolute; inset-inline-end: ${f.wide ? 30 : 90}px; top: ${f.wide ? 120 : 34}px; width: ${f.wide ? 590 : 480}px; border-radius: 8px; box-shadow: 0 18px 50px rgba(0,0,0,.25); transform: rotate(${l === 'ur' ? -3 : 3}deg) }</style></head>
<body><div><h1>${esc(F.name(f, l))}</h1><p>${esc(F.T[l].kicker + (F.office(f) ? ' + ' + F.office(f).name : ''))}</p><b dir="ltr">apnipathshala.ai</b></div><img src="data:image/png;base64,${png}"></body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const jobs = [], only = arg('--only'), langs = arg('--lang') || F.LANGS; let bad = 0; const made = { 0: [], 1: [] };
  for (const f of F.FORMS) if (!only || only.includes(f.id)) for (const l of langs) jobs.push([f, l]);
  const b = await chromium.launch({ executablePath: require('./chrome-path')(), headless: true });
  const work = async () => {
    const ctx = await b.newContext({ viewport: { width: 1123, height: 1123 }, deviceScaleFactor: 2 }), p = await ctx.newPage(), q = await ctx.newPage(); await q.setViewportSize({ width: 1200, height: 630 });
    for (let j; (j = jobs.shift());) {
      const [f, l] = j, o = path.join(OUT, `${f.id}-${l}`);
      try {
        await p.setContent(html(f, l), { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
        const r = await p.evaluate(() => {
          const over = e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2, cut = []; let min = 1;
          for (const e of document.querySelectorAll('.ln')) { let s = 1; while (over(e) && s > .62) { s -= .04; e.style.setProperty('--f', s); } if (e.scrollWidth > e.clientWidth + 1) cut.push(e.textContent); min = Math.min(min, s); }
          for (const e of document.querySelectorAll('.page, .rc, .sec p, .q, th, td, .stamp, .keys, .pay, .rc header')) if (over(e)) cut.push(e.className + ' ' + e.tagName + ' ' + e.textContent.slice(0, 30));
          return { min, cut, n: document.querySelectorAll('.page').length, fonts: [...document.fonts].filter(x => x.status === 'error').length };
        });
        await p.pdf({ path: o + '.pdf', preferCSSPageSize: true, printBackground: true });
        const n = (fs.readFileSync(o + '.pdf', 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, png = await p.locator('.page').first().screenshot({ path: o + '.png' });
        await q.setContent(share(f, l, png.toString('base64')), { waitUntil: 'load' }); await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(100);
        await q.screenshot({ path: o + '.jpg', type: 'jpeg', quality: 78, scale: 'css' });
        made[f.wide ? 1 : 0].push(o + '.png');
        if (r.cut.length || r.fonts || n !== r.n) { bad++; console.log('FAIL', path.basename(o), 'pages', n, 'of', r.n, 'fonts missing', r.fonts, 'cut:', r.cut.length, r.cut.slice(0, 5).join(' | ')); }
        else console.log('ok  ', path.basename(o), 'smallest letters x' + r.min.toFixed(2));
      } catch (e) { bad++; console.log('FAIL', path.basename(o), String(e).slice(0, 200)); }
    }
    await ctx.close();
  };
  await Promise.all(Array.from({ length: 5 }, work)); await b.close();
  for (const [wide, list] of Object.entries(made)) if (list.length) { const o = cp.spawnSync('python', [path.join(ROOT, 'guides', '_build', 'files_shrink.py'), '--width=' + (+wide ? 1200 : 900), ...list], { encoding: 'utf8' }); if (o.status) { bad++; console.log((o.stdout + o.stderr).trim()); } }
  const x = cp.spawnSync('python', ['-X', 'utf8', path.join(__dirname, 'forms_xlsx.py'), OUT], { input: cp.execFileSync(process.execPath, [path.join(__dirname, 'forms.js'), '--json']), encoding: 'utf8' }); console.log((x.stdout + x.stderr).trim()); if (x.status) bad++;
  const y = cp.spawnSync('python', ['-X', 'utf8', path.join(__dirname, 'forms_docx.py'), OUT], { input: cp.execFileSync(process.execPath, [path.join(__dirname, 'forms.js'), '--json-word']), encoding: 'utf8' }); console.log((y.stdout + y.stderr).trim()); if (y.status) bad++;
  process.exit(bad ? 1 : 0);
})();
