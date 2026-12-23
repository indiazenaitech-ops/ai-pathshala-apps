#!/usr/bin/env node
/* Prints the charts of tools/charts.js: charts/pdf/<id>-<lang>.pdf (one A4 page), .webp (picture of the page) and .jpg
 * (1200 x 630, for WhatsApp and other shares). Then run tools/build_charts.js. Needs the network (Google Fonts: Noto, Open
 * Font License, only while building) and python with pymupdf + pillow (guides/_build/files_shrink.py makes the PDFs small).
 *   node tools/charts_pdf.js [--only barakhadi,alphabet] [--lang bn,kn]
 * A box whose text does not fit gets smaller letters; what still does not fit, a second page or a missing font = exit 1. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'charts', 'pdf');
const { chromium } = require('playwright-core');
const C = require('./charts'), T = C.T, PICS = require('./word-pics');
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1].split(','); };
const FONT = { latn: 'Noto Sans', deva: 'Noto Sans Devanagari', beng: 'Noto Sans Bengali', gujr: 'Noto Sans Gujarati', guru: 'Noto Sans Gurmukhi', orya: 'Noto Sans Oriya', taml: 'Noto Sans Tamil', telu: 'Noto Sans Telugu', knda: 'Noto Sans Kannada', mlym: 'Noto Sans Malayalam', arab: 'Noto Nastaliq Urdu' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const COLOR = { n: '#b45309', t: '#0f766e', a: '#7c3aed', b: '#be185d', w: '#0f766e' }, TINT = { w: '#eef8f6', n: '#fff4e2', t: '#e4f6f3', a: '#f2ebfe', b: '#fdeaf3' };

/* scripts whose two-part vowel signs need wider columns */
const WIDE = { ta: [.8, .95, .85, .85, .85, .95, 1, 1, 1, 1.25, 1.25, 1.4], ml: [.85, 1, .95, .95, .95, .95, 1, 1.1, 1.1, 1.4, 1.4, 1.4, 1.1, .95, .95] };
const body = {
  n: l => `<div class="n">${C.numbers(l).map(x => `<p class="fit"><b>${x.n}</b>${x.d ? `<i>${x.d}</i>` : ''}<span><em>${esc(x.w)}</em><small>${esc(x.e)}</small></span></p>`).join('')}</div>`,
  t: l => `<div class="t">${Array.from({ length: 20 }, (_, i) => i + 1).map(n => `<section><h2>${esc(T[l].of.replace('{n}', n))}</h2>${Array.from({ length: 10 }, (_, k) => `<p dir="ltr"><span>${n} × ${k + 1}</span><span>=</span><b>${n * (k + 1)}</b></p>`).join('')}</section>`).join('')}</div>`,
  w: (l, id) => { const G = C.words(id, l), N = G[0].items.length, plain = !!G[0].items[0].k, cols = plain ? 4 : N === 12 ? 3 : 4; return `<div class="w${plain ? ' plain' : ''} n${N}" style="--c: ${cols}; grid-template-rows: ${G.map(g => (g.h ? '8.5mm ' : '') + `repeat(${Math.ceil(g.items.length / cols)}, minmax(0, 1fr))`).join(' ')}">${G.map(g => (g.h ? `<h2>${esc(g.h)}</h2>` : '') + g.items.map((x, i) => `<p class="fit"${g.h && i === g.items.length - 1 && g.items.length % cols ? ` style="grid-column-end: span ${cols - g.items.length % cols + 1}"` : ''}>${x.k ? `<i>${x.k}</i>` : x.p[0] === '#' ? `<i class="sw" style="background: ${x.p}"></i>` : `<i>${PICS.isDrawn(x.p) ? PICS.svg(x.p) : x.p}</i>`}<b>${esc(x.w)}</b><small>${esc([x.e, x.r].filter(Boolean).join(' · '))}</small></p>`).join('')).join('')}</div>`; },
  a: l => { const G = C.alphabet(l), cols = l === 'en' ? 5 : l === 'ur' ? 6 : 7; return `<div class="a" style="--c: ${cols}; grid-template-rows: ${G.map(g => (g.h ? '6.5mm ' : '') + `repeat(${Math.ceil(g.items.length / cols)}, minmax(0, 1fr))`).join(' ')}">${G.map(g => (g.h ? `<h2>${esc(g.h)}</h2>` : '') + g.items.map((x, i) => `<p class="fit"${i % cols === 0 ? ' style="grid-column: 1"' : ''}><b>${esc(x.c)}</b>${x.e ? `<i>${x.e}</i>` : ''}<span>${esc(x.w)}</span></p>`).join('')).join('')}</div>`; },
  b: l => { const S = C.signs(l); return `<div class="b${l === 'en' ? ' en' : ''}" style="--c: ${S.head.length}; --r: ${S.rows.length + 1}${WIDE[l] ? '; grid-template-columns: ' + WIDE[l].map(w => `minmax(0, ${w}fr)`).join(' ') : ''}">${S.head.map(h => `<p class="h fit"><b>${esc(h)}</b></p>`).join('')}${S.rows.map(r => r.cells.map((c, i) => `<p class="fit${i ? '' : ' f'}"><b>${esc(c.t)}</b>${c.r ? `<small>${esc(c.r)}</small>` : ''}</p>`).join('')).join('')}</div>`; }
};
function html(c, l) {
  const fam = ['Noto Sans', FONT[C.SCRIPT[l]], 'Noto Sans Devanagari', 'Noto Color Emoji'].filter((x, i, a) => a.indexOf(x) === i), ur = l === 'ur';
  const css = 'https://fonts.googleapis.com/css2?' + fam.map(f => 'family=' + f.replace(/ /g, '+') + (f.includes('Emoji') ? '' : ':wght@400;700')).join('&') + '&display=block';
  return `<!doctype html><html lang="${l}" dir="${ur ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(T[l][c.k][0])} · apnipathshala.ai</title><link rel="stylesheet" href="${css.replace(/&/g, '&amp;')}"><style>
@page { size: A4; margin: 0 } * { box-sizing: border-box; margin: 0; padding: 0 } html { -webkit-print-color-adjust: exact }
body { width: 210mm; height: 297mm; padding: 9mm 10mm 7mm; display: flex; flex-direction: column; background: #fff; color: #1c1917; font-family: ${fam.map(f => `"${f}"`).join(', ')}; overflow: hidden }
h1 { font-size: 21pt; line-height: ${ur ? 1.9 : 1.3}; text-align: center; color: ${COLOR[c.body]}; margin-bottom: 3mm }
footer { display: flex; justify-content: space-between; font-size: 8pt; color: #78716c; padding-top: 2.5mm; line-height: ${ur ? 1.8 : 1.3} }
body > div { flex: 1; min-height: 0 } p { overflow: hidden; min-width: 0; min-height: 0 } i, em { font-style: normal }
.n { display: grid; grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(25, minmax(0, 1fr)); grid-auto-flow: column; gap: 0 2.5mm }
.n p { display: flex; align-items: center; gap: 1.5mm; border-bottom: .2mm solid #d6d3d1; padding: 0 1mm; white-space: nowrap }
.n p:nth-child(10n) { background: ${TINT.n} }
.n b { font-size: ${l === 'ta' || l === 'ml' ? 12 : 13}pt; min-width: ${l === 'ta' || l === 'ml' ? 7.6 : 8.5}mm; text-align: ${ur ? 'right' : 'left'} } .n i { font-size: ${ur ? 8.5 : 9.5}pt; color: ${COLOR.n}; min-width: ${ur ? 4.6 : 6}mm }
.n span { display: flex; flex-direction: ${ur ? 'row' : 'column'}; justify-content: ${ur ? 'space-between' : 'center'}; align-items: ${ur ? 'center' : 'stretch'}; flex: 1; min-width: 0; line-height: ${ur ? 1.75 : 1.22}${ur ? '; gap: 2mm' : ''} }
.n em { font-size: calc(${['ta', 'te', 'kn', 'ml'].includes(l) ? 9.2 : ur ? 9.5 : 10.5}pt * var(--f, 1)); font-weight: 700 } .n small { font-size: ${ur ? 6.2 : 7}pt; color: #57534e }
.t { display: grid; grid-template-columns: repeat(5, 1fr); grid-template-rows: repeat(4, minmax(0, 1fr)); gap: 3mm }
.t section { border: .3mm solid ${COLOR.t}; border-radius: 2.5mm; padding: 0 2.6mm 1mm; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden }
.t h2 { font-size: ${l === 'ta' ? 8.4 : l === 'ml' ? 8 : 9.5}pt; text-align: center; color: ${COLOR.t}; background: ${TINT.t}; margin: 0 -2.6mm; line-height: ${ur ? 2 : 1.7}; white-space: nowrap }
.t p { display: grid; grid-template-columns: 1fr 5mm 9mm; font-size: 11pt; line-height: 1.3; font-variant-numeric: tabular-nums } .t b { text-align: right } .t span + span { text-align: center }
.a { display: grid; grid-template-columns: repeat(var(--c), minmax(0, 1fr)); gap: 1.6mm }
.a h2 { grid-column: 1 / -1; font-size: 11.5pt; line-height: 6.5mm; color: ${COLOR.a}; overflow: visible }
.a p { border: .25mm solid #ddd6fe; background: ${TINT.a}; border-radius: 2.5mm; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center }
.a b { font-size: calc(${l === 'en' ? 34 : ur ? 20 : 26}pt * var(--f, 1)); line-height: ${ur ? 1.75 : 1.32}; white-space: nowrap } .a i { font-size: calc(${l === 'en' ? 32 : 19}pt * var(--f, 1)); line-height: 1.2; font-family: "Noto Color Emoji" } .a span { font-size: calc(${l === 'en' ? 15 : 10.5}pt * var(--f, 1)); line-height: ${ur ? 1.8 : 1.3}; white-space: nowrap }
.w { display: grid; grid-template-columns: repeat(var(--c), minmax(0, 1fr)); gap: 2.4mm } .w h2 { grid-column: 1 / -1; font-size: 13pt; line-height: 8.5mm; color: ${COLOR.w}; overflow: visible }
.w p { border: .3mm solid #b9dcd6; background: ${TINT.w}; border-radius: 3mm; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 1mm }
.w i { font-size: 46pt; line-height: 1.15; font-family: "Noto Color Emoji"; height: 1.18em; margin-bottom: 1.4mm; display: grid; place-items: center } .w i svg { width: 1.12em; height: 1.12em; overflow: visible; display: block } .n20 i { font-size: 50pt } .n16 i { font-size: 64pt }
.w i.sw { width: 44mm; height: 34mm; border-radius: 5mm; border: .4mm solid #57534e55; margin-bottom: 2mm }
.w b { font-size: calc(${ur ? 14 : ['ta', 'ml'].includes(l) ? 12.5 : 15}pt * var(--f, 1)); line-height: ${ur ? 1.9 : 1.35}; max-width: 100% } .n16 b, .n12 b { font-size: calc(${ur ? 17 : ['ta', 'ml'].includes(l) ? 15 : 18}pt * var(--f, 1)) } .w small { font-size: calc(11pt * var(--f, 1)); line-height: 1.3; color: #57534e; font-family: "Noto Sans", "Noto Sans Devanagari"${ur ? '; direction: ltr' : ''} } .n16 small, .n12 small { font-size: calc(13pt * var(--f, 1)) }
.plain p { display: grid; grid-template-columns: 9mm minmax(0, 1fr); grid-template-rows: auto auto; align-content: center; column-gap: 1.5mm; text-align: start } .plain i { grid-row: 1 / 3; margin: 0; font-family: inherit; font-size: 15pt; font-weight: 700; color: ${COLOR.w}; height: auto; align-self: center } .plain b { font-size: calc(${ur ? 12.5 : 14}pt * var(--f, 1)) } .plain small { font-size: calc(10pt * var(--f, 1)); text-align: ${ur ? 'right' : 'left'} }
.b { display: grid; grid-template-columns: repeat(var(--c), minmax(0, 1fr)); grid-template-rows: repeat(var(--r), minmax(0, 1fr)); border: .3mm solid ${COLOR.b}; border-width: .3mm 0 0 .3mm }
.b p { border: .2mm solid #e7b9cf; border-width: 0 .2mm .2mm 0; display: flex; align-items: center; justify-content: center; gap: 1mm; white-space: nowrap; line-height: ${ur ? 1.8 : 1.25} }
.b b { font-size: calc(${ur ? 15 : l === 'ta' ? 13 : 12.5}pt * var(--f, 1)); font-weight: ${ur ? 400 : 700} } .b small { font-size: calc(6.6pt * var(--f, 1)); color: #57534e }
.b .h { background: ${COLOR.b}; color: #fff } .b .f { background: ${TINT.b} }
.b.en p { flex-direction: column; gap: 0; line-height: 1.12 } .b.en b { font-size: calc(11pt * var(--f, 1)) }
</style></head><body><h1>${esc(T[l][c.k][0])}</h1>${body[c.body](l, c.id)}<footer><span>${esc(T[l].kicker)}</span><b dir="ltr">apnipathshala.ai</b></footer></body></html>`;
}
const share = (c, l, png) => `<!doctype html><html lang="${l}" dir="${l === 'ur' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;700&amp;family=${FONT[C.SCRIPT[l]].replace(/ /g, '+')}:wght@400;700&amp;display=block"><style>
* { box-sizing: border-box; margin: 0 } body { width: 1200px; height: 630px; overflow: hidden; background: ${TINT[c.body]}; font-family: "Noto Sans", "${FONT[C.SCRIPT[l]]}"; position: relative; color: #1c1917 }
div { position: absolute; inset-inline-start: 64px; top: 0; bottom: 0; width: 560px; display: flex; flex-direction: column; justify-content: center; gap: 26px }
h1 { font-size: 68px; line-height: ${l === 'ur' ? 1.9 : 1.25}; color: ${COLOR[c.body]} } p { font-size: 30px; line-height: ${l === 'ur' ? 1.9 : 1.4} } b { font-size: 28px; color: ${COLOR[c.body]} }
img { position: absolute; inset-inline-end: 56px; top: 34px; width: 480px; border-radius: 10px; box-shadow: 0 18px 50px rgba(0,0,0,.25); transform: rotate(${l === 'ur' ? -3 : 3}deg) }</style></head>
<body><div><h1>${esc(T[l][c.k][0])}</h1><p>${esc(T[l].kicker)}</p><b dir="ltr">apnipathshala.ai</b></div><img src="data:image/png;base64,${png}"></body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const jobs = [], only = arg('--only'), langs = arg('--lang') || C.LANGS; let bad = 0; const made = [];
  for (const c of C.CHARTS) if (!only || only.includes(c.id)) for (const l of langs) jobs.push([c, l]);
  const b = await chromium.launch({ executablePath: require('./chrome-path')(), headless: true });
  const work = async () => {
    const ctx = await b.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 }), p = await ctx.newPage(), q = await ctx.newPage(); await q.setViewportSize({ width: 1200, height: 630 });
    for (let j; (j = jobs.shift());) {
      const [c, l] = j, f = path.join(OUT, `${c.id}-${l}`);
      try {
        await p.setContent(html(c, l), { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
        const r = await p.evaluate(() => {
          const over = e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 || [...e.children].some(k => k.scrollWidth > k.clientWidth + 1 && getComputedStyle(k).display !== 'inline');
          let min = 1; const cut = [];
          for (const e of document.querySelectorAll('.fit')) { let s = 1; while (over(e) && s > .6) { s -= .04; e.style.setProperty('--f', s); } if (over(e)) cut.push(e.textContent); min = Math.min(min, s); }
          for (const e of document.querySelectorAll('.t section, .t p, body > div')) if (over(e)) cut.push(e.textContent.slice(0, 30));
          return { min, cut, fonts: [...document.fonts].filter(x => x.status === 'error').length, body: document.body.scrollHeight > document.body.clientHeight + 1 };
        });
        await p.pdf({ path: f + '.pdf', preferCSSPageSize: true, printBackground: true });
        const pages = (fs.readFileSync(f + '.pdf', 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, png = await p.screenshot({ path: f + '.png' });
        await q.setContent(share(c, l, png.toString('base64')), { waitUntil: 'load' }); await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(100);
        await q.screenshot({ path: f + '.jpg', type: 'jpeg', quality: 78, scale: 'css' });
        made.push(f + '.png');
        if (r.cut.length || r.fonts || r.body || pages !== 1) { bad++; console.log('FAIL', path.basename(f), 'pages', pages, 'fonts missing', r.fonts, 'page too full', r.body, 'cut:', r.cut.length, r.cut.slice(0, 5).join(' | ')); }
        else console.log('ok  ', path.basename(f), 'smallest letters x' + r.min.toFixed(2));
      } catch (e) { bad++; console.log('FAIL', path.basename(f), String(e).slice(0, 200)); }
    }
    await ctx.close();
  };
  await Promise.all(Array.from({ length: 5 }, work)); await b.close();
  const o = cp.spawnSync('python', [path.join(ROOT, 'guides', '_build', 'files_shrink.py'), '--width=900', ...made], { encoding: 'utf8' }); console.log((o.stdout + o.stderr).trim()); if (o.status) bad++;
  process.exit(bad ? 1 : 0);
})();
