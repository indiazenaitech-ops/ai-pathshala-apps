#!/usr/bin/env node
/* Prints the calendar of tools/calendar.js: calendar-2027/files/year-<lang>.pdf (one A4 page), months-<lang>.pdf (12 A4 pages, across), a picture of
 * each (.webp) and year-<lang>.jpg (1200 x 630 for shares). Then run tools/build_calendar.js. Needs the network (Google Fonts: Noto) and python.
 *   node tools/calendar_pdf.js [--lang hi,ta]
 * Text that does not fit gets smaller letters; what still does not fit, a wrong number of pages or a missing font = exit 1. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const C = require('./calendar'), ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, C.DIR, 'files');
const { chromium } = require('playwright-core');
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1].split(','); };
const FONT = { en: 'Noto Sans', hi: 'Noto Sans Devanagari', mr: 'Noto Sans Devanagari', bn: 'Noto Sans Bengali', gu: 'Noto Sans Gujarati', pa: 'Noto Sans Gurmukhi', or: 'Noto Sans Oriya', ta: 'Noto Sans Tamil', te: 'Noto Sans Telugu', kn: 'Noto Sans Kannada', ml: 'Noto Sans Malayalam', ur: 'Noto Nastaliq Urdu' };
const link = l => 'https://fonts.googleapis.com/css2?' + [...new Set(['Noto Sans', FONT[l]])].map(f => 'family=' + f.replace(/ /g, '+') + ':wght@400;700').join('&amp;') + '&amp;display=block';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), RED = '#c2410c', INK = '#1c1917';
const cls = (hol, day, col) => [col === 0 ? 'su' : '', hol.some(h => h.day === day && h.g) ? 'g' : hol.some(h => h.day === day) ? 'r' : ''].filter(Boolean).join(' ');
const head = (l, css) => `<!doctype html><html lang="${l}" dir="${l === 'ur' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(C.T[l].name)} · apnipathshala.ai</title><link rel="stylesheet" href="${link(l)}"><style>
* { box-sizing: border-box; margin: 0; padding: 0 } html { -webkit-print-color-adjust: exact } body { background: #fff; color: ${INK}; font-family: "Noto Sans", "${FONT[l]}" } i, em { font-style: normal } ${css}</style></head><body>`;

function year(l) {
  const D = C.data(l), sh = C.short(l), ur = l === 'ur';
  return head(l, `@page { size: 210mm 297mm; margin: 0 } .page { width: 210mm; height: 297mm; padding: 8mm 9mm 5mm; display: flex; flex-direction: column; overflow: hidden }
h1 { font-size: 26pt; line-height: ${ur ? 1.95 : 1.25}; text-align: center; color: ${RED} }
.m { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm 4.5mm; margin-top: 2mm } .m section { border: .3mm solid #e7d3c8; border-radius: 2.5mm; overflow: hidden; height: 50mm; display: flex; flex-direction: column }
.m h2 { font-size: 11.5pt; line-height: ${ur ? 1.65 : 1.5}; text-align: center; background: ${RED}; color: #fff } table { width: 100%; flex: 1; border-collapse: collapse; table-layout: fixed; font-variant-numeric: tabular-nums } th { font-size: ${ur ? 6 : 7.5}pt; color: #78716c; font-weight: 400; line-height: ${ur ? 1.7 : 1.3}; white-space: nowrap } td { font-size: 10pt; text-align: center; line-height: 1.2 } .su { color: ${RED}; font-weight: 700 } td i { display: inline-block; min-width: 5.6mm; line-height: 5.2mm; border-radius: 50% } .g i { background: ${RED}; color: #fff; font-weight: 700 } .r i { box-shadow: inset 0 0 0 .3mm #0f766e; color: #0f766e; font-weight: 700 }
.h { margin-top: 3.5mm } .h h2 { font-size: 11.5pt; color: ${RED}; line-height: ${ur ? 1.7 : 1.5} } .h ul { list-style: none; columns: 3; column-gap: 5mm } .h li { font-size: calc(${ur ? 8 : 8.8}pt * var(--f, 1)); line-height: ${ur ? 1.75 : 1.5}; break-inside: avoid; white-space: nowrap; overflow: hidden } .h b { display: inline-block; min-width: ${ur ? 22 : 17}mm; font-weight: 700 }
footer { margin-top: auto; font-size: 6.6pt; color: #78716c; display: flex; gap: 5mm; justify-content: space-between; align-items: flex-end; line-height: ${ur ? 1.7 : 1.35} } footer b { white-space: nowrap; font-size: 8pt }`)
    + `<div class="page"><h1>${esc(D.T.name)}</h1><div class="m">${D.months.map(m => `<section><h2>${esc(m.name)}</h2><table><thead><tr>${sh.map((d, i) => `<th${i ? '' : ' class="su"'}>${esc(d)}</th>`).join('')}</tr></thead><tbody>${m.weeks.map(w => `<tr>${w.map((n, i) => n ? `<td class="${cls(m.hol, n, i)}"><i>${n}</i></td>` : '<td></td>').join('')}</tr>`).join('')}</tbody></table></section>`).join('')}</div>
<div class="h"><h2>${esc(D.T.hol)}</h2><ul>${D.list.filter(h => h.g).map(h => `<li class="fit"><b>${h.day} ${esc(D.months[h.m].name)}</b> ${esc(h.name)}${h.moon ? ' *' : ''}</li>`).join('')}</ul></div><footer><span>* ${esc(D.S.moon)} ${esc(D.S.src)}</span><b dir="ltr">apnipathshala.ai</b></footer></div></body></html>`;
}
function months(l) {
  const D = C.data(l), ur = l === 'ur', long = ['ta', 'ml', 'te', 'kn'].includes(l);
  return head(l, `@page { size: 297mm 210mm; margin: 0 } .page { width: 297mm; height: 210mm; padding: 7mm 9mm 5mm; display: flex; flex-direction: column; overflow: hidden; break-after: page } .page:last-child { break-after: auto }
h1 { font-size: 27pt; line-height: ${ur ? 1.65 : 1.25}; color: ${RED}; text-align: center; margin-bottom: 1.5mm } .c { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); border: .4mm solid #a8a29e }
.c b { background: #44403c; color: #fff; text-align: center; font-size: ${long ? 10.5 : 12}pt; line-height: ${ur ? 1.9 : 1.6}; font-weight: 700 } .c b:first-child { background: ${RED} }
.c div { border-top: .25mm solid #a8a29e; border-inline-start: .25mm solid #d6d3d1; padding: 1.2mm 1.8mm; overflow: hidden; min-height: 0 } .c .x { background: #fafaf9 } .c i { display: block; font-size: 21pt; line-height: 1.1; font-weight: 700 } .c .su i { color: ${RED} } .c em { display: block; font-size: calc(${ur ? 8.5 : 8.8}pt * var(--f, 1)); line-height: ${ur ? 1.6 : 1.25}; color: #0f766e; margin-top: .8mm; overflow-wrap: anywhere } .c .g { background: #fff1e8 } .c .g i, .c em.gz { color: ${RED} } .c em.gz { font-weight: 700 }
footer { font-size: 7.5pt; color: #78716c; display: flex; justify-content: space-between; margin-top: 1.6mm; line-height: ${ur ? 1.7 : 1.3} }`)
    + D.months.map(m => `<div class="page"><h1>${esc(m.title)}</h1><div class="c" style="grid-template-rows: auto repeat(${m.weeks.length}, minmax(0, 1fr))">${D.days.map(d => `<b>${esc(d)}</b>`).join('')}${m.weeks.map(w => w.map((n, i) => n ? `<div class="fit ${cls(m.hol, n, i)}"><i>${n}</i>${m.hol.filter(h => h.day === n).map(h => `<em${h.g ? ' class="gz"' : ''}>${esc(h.name)}${h.moon ? ' *' : ''}</em>`).join('')}</div>` : '<div class="x"></div>').join('')).join('')}</div><footer><span>${m.hol.some(h => h.moon) ? '* ' + esc(D.S.moon) : ''}</span><b dir="ltr">apnipathshala.ai</b></footer></div>`).join('') + '</body></html>';
}
const share = (l, png) => head(l, `body { width: 1200px; height: 630px; overflow: hidden; background: #fff1e8; position: relative } div { position: absolute; inset-inline-start: 64px; top: 0; bottom: 0; width: 540px; display: flex; flex-direction: column; justify-content: center; gap: 26px }
h1 { font-size: 72px; line-height: ${l === 'ur' ? 1.9 : 1.25}; color: ${RED} } p { font-size: 32px; line-height: ${l === 'ur' ? 1.9 : 1.4} } b { font-size: 28px; color: ${RED} } img { position: absolute; inset-inline-end: 70px; top: 30px; width: 480px; border-radius: 10px; box-shadow: 0 18px 50px rgba(0,0,0,.25); transform: rotate(${l === 'ur' ? -3 : 3}deg) }`)
  + `<div><h1>${esc(C.T[l].name)}</h1><p>${esc(C.T[l].hol.replace(/ ?2027/, ''))} · PDF</p><b dir="ltr">apnipathshala.ai</b></div><img src="data:image/png;base64,${png}"></body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const jobs = [], langs = arg('--lang') || C.LANGS; let bad = 0; const made = { 900: [], 1200: [] };
  for (const l of langs) jobs.push(['year', l], ['months', l]);
  const b = await chromium.launch({ executablePath: require('./chrome-path')(), headless: true });
  const work = async () => {
    const ctx = await b.newContext({ viewport: { width: 1123, height: 1123 }, deviceScaleFactor: 2 }), p = await ctx.newPage(), q = await ctx.newPage(); await q.setViewportSize({ width: 1200, height: 630 });
    for (let j; (j = jobs.shift());) {
      const [kind, l] = j, o = path.join(OUT, `${kind}-${l}`), want = kind === 'year' ? 1 : 12;
      try {
        await p.setContent((kind === 'year' ? year : months)(l), { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
        const r = await p.evaluate(() => {
          const over = e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1, cut = []; let min = 1;
          for (const e of document.querySelectorAll('.fit')) { let s = 1; while (over(e) && s > .62) { s -= .04; e.style.setProperty('--f', s); } if (over(e)) cut.push(e.textContent); min = Math.min(min, s); }
          for (const e of document.querySelectorAll('.page, .m section, .c')) if (over(e)) cut.push(e.className + ' ' + e.textContent.slice(0, 25));
          return { min, cut, fonts: [...document.fonts].filter(x => x.status === 'error').length };
        });
        await p.pdf({ path: o + '.pdf', preferCSSPageSize: true, printBackground: true });
        const n = (fs.readFileSync(o + '.pdf', 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, png = await p.locator('.page').nth(kind === 'year' ? 0 : 2).screenshot({ path: o + '.png' });
        if (kind === 'year') { await q.setContent(share(l, png.toString('base64')), { waitUntil: 'load' }); await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(100); await q.screenshot({ path: o + '.jpg', type: 'jpeg', quality: 78, scale: 'css' }); }
        made[kind === 'year' ? 900 : 1200].push(o + '.png');
        if (r.cut.length || r.fonts || n !== want) { bad++; console.log('FAIL', path.basename(o), 'pages', n, 'fonts missing', r.fonts, 'cut:', r.cut.length, r.cut.slice(0, 5).join(' | ')); } else console.log('ok  ', path.basename(o), 'smallest letters x' + r.min.toFixed(2));
      } catch (e) { bad++; console.log('FAIL', path.basename(o), String(e).slice(0, 200)); }
    }
    await ctx.close();
  };
  await Promise.all(Array.from({ length: 5 }, work)); await b.close();
  for (const w of [900, 1200]) { const o = cp.spawnSync('python', [path.join(ROOT, 'guides', '_build', 'files_shrink.py'), '--width=' + w, ...made[w]], { encoding: 'utf8' }); if (o.status) { bad++; console.log((o.stdout + o.stderr).trim()); } }
  process.exit(bad ? 1 : 0);
})();
