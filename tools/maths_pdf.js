#!/usr/bin/env node
/* The maths lessons as a booklet: vedic-maths/files/vedic-maths-tricks-<lang>.pdf (A4: every lesson with its steps and one worked example, 4 questions each, the
 * answers on the last page) and vedic-maths-<lang>.jpg (1200 x 630 for shares). Then run tools/build_maths.js. Needs the network (Google Fonts: Noto).
 *   node tools/maths_pdf.js [--lang hi,ta]
 * The questions are the same in every language and every time. A missing font, a cut text or a wrong number of lessons = exit 1. */
'use strict';
const fs = require('fs'), path = require('path'), X = require('./maths'), W = require('./chart-words'), WS = require('./chart-word-strings'), ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, X.DIR, 'files'), { chromium } = require('playwright-core');
const { M, T, LESSONS, GROUPS, text } = X, at = process.argv.indexOf('--lang'), LANGS = at < 0 ? X.LANGS : process.argv[at + 1].split(','), esc = M.esc;
const FONT = { en: 'Noto Sans', hi: 'Noto Sans Devanagari', mr: 'Noto Sans Devanagari', bn: 'Noto Sans Bengali', gu: 'Noto Sans Gujarati', pa: 'Noto Sans Gurmukhi', or: 'Noto Sans Oriya', ta: 'Noto Sans Tamil', te: 'Noto Sans Telugu', kn: 'Noto Sans Kannada', ml: 'Noto Sans Malayalam', ur: 'Noto Nastaliq Urdu' };
const link = l => 'https://fonts.googleapis.com/css2?' + [...new Set(['Noto Sans', FONT[l], 'Noto Sans Symbols 2'])].map(f => 'family=' + f.replace(/ /g, '+') + (f.endsWith('2') ? '' : ':wght@400;700')).join('&amp;') + '&amp;display=block';
const days = l => { const d = W.words('days-and-months', l, WS.S[l].m)[0].items.map(x => x.w); return [d[6], ...d.slice(0, 6)]; }, INK = '#1c1917', RED = '#c2410c';
/* the look of the pages in light colours */
const CSS = fs.readFileSync(path.join(ROOT, 'shared/maths.css'), 'utf8');
const head = (l, css) => `<!doctype html><html lang="${l}" dir="${l === 'ur' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${esc(T[l].ui.h1)} · apnipathshala.ai</title><link rel="stylesheet" href="${link(l)}"><style>
:root { --text: ${INK}; --muted: #57534e; --bg: #fff; --surface: #fff; --surface-2: #e7e5e4; --border: #d6d3d1; --holo: #2563eb; --holo-ink: #1d4ed8; --accent: #0f766e; --primary: #ea580c; --glass: #fff; --glass-line: #d6d3d1; --glass-in: none }
${CSS}
* { box-sizing: border-box; margin: 0 } html { -webkit-print-color-adjust: exact } body { background: #fff; color: ${INK}; font-family: "Noto Sans", "${FONT[l]}", "Noto Sans Symbols 2", sans-serif } ${css}</style></head><body>`;
/* the same questions for everybody */
const QUIZ = (() => { const real = Math.random; let s = 20270126; Math.random = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const o = Object.fromEntries(LESSONS.filter(x => !['abacus', 'magic'].includes(x.id)).map(x => { const seen = new Map(); for (let i = 0; seen.size < 4 && i < 200; i++) { const p = M.L[x.id].gen(i < 2 ? 1 : 2); if (JSON.stringify(p) !== JSON.stringify(M.L[x.id].ex[0]) && (!M.L[x.id].sum(p) || M.L[x.id].sum(p) !== M.L[x.id].sum(M.L[x.id].ex[0]))) seen.set(JSON.stringify(p), p); } return [x.id, [...seen.values()]]; })); Math.random = real; return o; })();
const WORDS = ['divis', 'digitsum', 'kaprekar', 'weekday'];        /* these questions need their sentence */
const ask = (id, l, p) => WORDS.includes(id) ? M.question(id, text(id, l), p, days(l)) : `<bdi class="mx-n">${esc(M.L[id].sum(p))}</bdi>`;
const answer = (id, l, p) => { const a = M.L[id].solve(p).answer; return id === 'weekday' ? esc(days(l)[a]) : typeof a === 'boolean' ? (a ? '✓' : '✗') : a && typeof a === 'object' ? `<bdi>${a.q}</bdi> ${esc(T[l].ui.remainder)} <bdi>${a.r}</bdi>` : `<bdi>${a}</bdi>`; };

function book(l) {
  const u = T[l].ui, ur = l === 'ur', pl = s => M.plain(s, ur); let n = 0;
  const one = x => { const tx = text(x.id, l), L = M.L[x.id], p = L.ex[0]; n++;
    return `<article><h3><i>${n}</i><span>${esc(tx.name)}</span></h3><p class="tg">${esc(tx.tagline)}</p><ol class="how">${tx.how.map(s => `<li>${pl(s)}</li>`).join('')}</ol>
      <div class="ex">${L.sum(p) ? `<b class="s"><bdi class="mx-n">${esc(L.sum(p))}</bdi></b>` : ''}${L.pic ? L.pic(p) : ''}<ol class="mx-steps">${M.steps(x.id, tx, p, days(l)).map(s => `<li${s.end ? ' class="end"' : ''}><span>${s.h}</span></li>`).join('')}</ol></div>
      <p class="why"><b>${esc(u.h_why)}:</b> ${pl(tx.why)}</p>${QUIZ[x.id] ? `<ul class="q${WORDS.includes(x.id) ? ' w' : ''}">${QUIZ[x.id].map(q => `<li>${ask(x.id, l, q)}</li>`).join('')}</ul>` : ''}</article>`; };
  return head(l, `@page { size: 210mm 297mm; margin: 11mm 10mm 13mm; @bottom-center { content: "apnipathshala.ai  ·  " counter(page); font: 8pt "Noto Sans"; color: #78716c } }
body { font-size: ${ur ? 8.6 : 9.2}pt; line-height: ${ur ? 2 : 1.5} } h1 { font-size: 23pt; line-height: ${ur ? 2 : 1.3}; color: ${RED} } header p { font-size: 10.5pt; margin: 1mm 0 2mm } header { border-bottom: .5mm solid ${RED}; padding-bottom: 2mm; margin-bottom: 4mm }
h2 { font-size: 13pt; line-height: ${ur ? 2.1 : 1.5}; color: #fff; background: ${RED} padding-box; border-top: .5mm solid transparent; border-radius: 2mm; padding: ${ur ? '2.2mm 3mm 0' : '0 3mm'}; margin: 0 0 3mm; break-after: avoid; break-inside: avoid } .g { columns: 2; column-gap: 6mm; padding: 0 .4mm } .g h2 { margin-top: 1mm }
article { break-inside: avoid; outline: .3mm solid #d6d3d1; outline-offset: -.8mm; border-radius: 2.5mm; padding: 3.5mm 4mm; /* the frame lies inside the box: on the edge it would show on the page before */ margin: 0 0 4mm } h3 { display: flex; gap: 2mm; align-items: center; font-size: 11.5pt; line-height: ${ur ? 1.9 : 1.35}; margin: 0 } h3 i { font-style: normal; flex: none; min-width: 6.5mm; text-align: center; background: #ffedd5; color: ${RED}; border-radius: 1.5mm; line-height: 1.5 }
.tg { color: #57534e } .how { padding-inline-start: 1.5em; margin: 1.5mm 0 } .ex { background: #f5f5f4; border-radius: 2mm; padding: 2mm 2.5mm; margin: 1.5mm 0 } .ex .s { display: block; font-size: 11pt } .mx-steps { gap: .4mm; line-height: inherit } .mx-steps li { grid-template-columns: 5mm minmax(0, 1fr); gap: 1.8mm } .mx-steps li::before { font-size: 6.5pt; line-height: 1.6 }
.mx-pic { max-width: 50mm; margin: 1mm auto 2mm } .mx-magic { max-width: 30mm } .mx-lattice { max-width: 38mm } .mx-abacus { max-width: 42mm } .mx-lines { max-width: 44mm } .q { list-style: none; padding: 1.5mm 0 0; margin: 1.5mm 0 0; border-top: .25mm dashed #a8a29e; display: grid; grid-template-columns: 1fr 1fr; gap: .6mm 3mm; font-weight: 700 } .q.w { grid-template-columns: 1fr; font-weight: 400 } .q li::before { content: "✎ "; color: ${RED}; font-weight: 400 }
.ans { break-before: page } .ans ul { list-style: none; padding: 0; columns: 2; column-gap: 8mm } .ans li { break-inside: avoid; margin-bottom: 1.6mm } .ans li b { color: ${RED} } .end p { margin-top: 3mm }`)
    + `<header><h1>${esc(u.h1)}</h1><p>${esc(u.intro.replace(/[^.।۔]*[.।۔]\s*$/, ''))}</p></header><div class="g">${GROUPS.map(([g, , , list]) => `<h2>${esc(u[g])}</h2>${list.map(([id]) => one(X.BY[id])).join('')}`).join('')}</div>
    <section class="ans"><h2>✓ ${esc(u.h_quiz)}</h2><ul>${LESSONS.map((x, i) => QUIZ[x.id] ? `<li><b>${i + 1}. ${esc(text(x.id, l).name)}:</b> ${QUIZ[x.id].map(p => answer(x.id, l, p)).join(' · ')}</li>` : '').join('')}</ul><div style="margin-top:5mm"><h2>${esc(u.about_h)}</h2><p>${esc(u.about)}</p></div></section></body></html>`;
}
const share = (l, png) => head(l, `body { width: 1200px; height: 630px; overflow: hidden; background: #fff1e8; position: relative } .t { position: absolute; inset-inline-start: 60px; top: 0; bottom: 0; width: 600px; display: flex; flex-direction: column; justify-content: center; gap: 24px } h1 { font-size: 58px; line-height: ${l === 'ur' ? 1.9 : 1.25}; color: ${RED} } .f { display: flex; flex-wrap: wrap; gap: 12px; direction: ltr } .f b { background: #fff; border: 2px solid #fdba74; border-radius: 16px; padding: 8px 18px; font-size: 30px } .u { font-size: 28px; color: ${RED} } img { position: absolute; inset-inline-end: 60px; top: 34px; width: 430px; padding: 22px 20px; background: #fff; border-radius: 10px; box-shadow: 0 18px 50px rgba(0,0,0,.25); transform: rotate(${l === 'ur' ? -3 : 3}deg) }`)
  + `<div class="t"><h1>${esc(T[l].ui.h1)}</h1><div class="f"><b>97 × 96 = 9312</b><b>65² = 4225</b><b>√1764 = 42</b><b>6174</b></div><b class="u" dir="ltr">apnipathshala.ai</b></div><img src="data:image/png;base64,${png}"></body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const jobs = LANGS.slice(); let bad = 0, b = await chromium.launch({ executablePath: require('./chrome-path')(), headless: true });
  await Promise.all([1, 2, 3].map(async () => {
    const c = await b.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1.5 }), p = await c.newPage(), q = await c.newPage(); await q.setViewportSize({ width: 1200, height: 630 });
    for (let l; (l = jobs.shift());) try {
      await p.emulateMedia({ media: 'print' }); await p.setContent(book(l), { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
      const r = await p.evaluate(() => ({ n: document.querySelectorAll('article').length, tall: [...document.querySelectorAll('article')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.innerText.slice(0, 30)), fonts: [...document.fonts].filter(x => x.status === 'error').length }));
      const f = path.join(OUT, `vedic-maths-tricks-${l}.pdf`); await p.pdf({ path: f, preferCSSPageSize: true, printBackground: true });
      const pages = (fs.readFileSync(f, 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length, png = await p.screenshot({ clip: { x: 0, y: 0, width: 794, height: 1123 } });
      await q.setContent(share(l, png.toString('base64')), { waitUntil: 'load' }); await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(150); const cut = await q.evaluate(() => { const t = document.querySelector('.t'), h = t.querySelector('h1'); for (let z = 58; z > 38 && (t.scrollHeight > t.clientHeight || h.scrollWidth > h.clientWidth || h.offsetHeight > 330); z -= 2) h.style.fontSize = z + 'px'; return t.scrollHeight > t.clientHeight || t.scrollWidth > t.clientWidth; });
      await q.screenshot({ path: path.join(OUT, `vedic-maths-${l}.jpg`), type: 'jpeg', quality: 80, scale: 'css' });
      const ok = r.n === 26 && !r.tall.length && !r.fonts && !cut; if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', l, pages + ' pages', Math.round(fs.statSync(f).size / 1024) + ' KB', ok ? '' : JSON.stringify(r) + (cut ? ' share picture: text cut' : ''));
    } catch (e) { bad++; console.log('FAIL', l, String(e).slice(0, 300)); }
    await c.close();
  })); await b.close(); process.exit(bad ? 1 : 0);
})();
