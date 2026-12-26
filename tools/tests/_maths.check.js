/* node tools/tests/_maths.check.js [--lang en,ta] [--part 1/2]: the maths lessons (/vedic-maths/) in a browser, 324 pages at 360 px and three languages at 1100 px:
 * nothing wider than the screen, no page errors, the texts are in the HTML, own numbers and practice work in every lesson, the abacus moves, wrong input gets a
 * message, links and files exist. The sums themselves: _maths_sums.check.js (from disk). */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright-core'), X = require('../maths'), ROOT = path.resolve(__dirname, '..', '..'), { M, T, LESSONS } = X;
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; }, LANGS = arg('--lang') ? arg('--lang').split(',') : X.LANGS, [pn, pt] = (arg('--part') || '1/1').split('/').map(Number), PORT = 8810 + pn;
let bad = 0, ok = 0; const t = (c, m) => { if (c) ok++; else { bad++; if (bad < 60) console.log('FAIL ' + m); } };
const sv = require('child_process').spawn(process.execPath, [path.join(ROOT, 'tools/serve.js'), String(PORT)], { stdio: 'ignore' }); process.on('exit', () => sv.kill());
const jobs = []; for (const l of LANGS) for (const x of [null, ...LESSONS]) for (const w of ['en', 'ta', 'ur'].includes(l) ? [360, 1100] : [360]) jobs.push([l, x, w]); const mine = jobs.filter((_, i) => i % pt === pn - 1);
/* the answer a person would type */
const typed = a => a && typeof a === 'object' && !Array.isArray(a) ? [a.q, a.r] : [a];
async function lesson(p, l, x, tag) {
  const u = T[l].ui, L = M.L[x.id], first = L.from ? L.from(L.ex[0]) : L.ex[0];
  /* own numbers: the first example gives the same steps as the page's own worked example */
  await p.click('#mx-try form [type=submit]'); const a = await p.locator('#mx-try .mx-out .mx-steps li').allInnerTexts(), b = await p.locator('.mx-exs .mx-ex').first().locator('.mx-steps li').allInnerTexts();
  t(a.length && a.join('|') === (x.id === 'digitsum' ? a : b).join('|'), `${tag}: own numbers ${JSON.stringify(first)}: ${a.join(' | ').slice(0, 120)}`);
  const f = L.fields.find(q => typeof q[2] === 'number'); if (f) { await p.fill('#mx-' + f[0], '99999999'.slice(0, 9)); await p.click('#mx-try form [type=submit]'); t(await p.locator('#mx-try .mx-bad').count() === (99999999 > f[3] ? 1 : 0), tag + ': a number out of range gets a message'); await p.fill('#mx-' + f[0], 'abc'); await p.click('#mx-try form [type=submit]'); t(await p.locator('#mx-try .mx-bad').innerText() === u.bad.replace('{min}', f[2]).replace('{max}', f[3]), tag + ': letters get a message'); }
  /* practice: one right, one wrong */
  for (const right of [true, false]) {
    const ask = await p.locator('#mx-quiz .mx-q').innerText(); t(ask.trim().length > 3 && !/[{}]|undefined/.test(ask), tag + ': question ' + ask);
    const s = await p.evaluate(() => window.__p); const ans = M.L[x.id].solve(s).answer;
    if (L.yesno || L.days) { const i = L.yesno ? (ans ? 0 : 1) : ans, n = await p.locator('#mx-quiz .mx-ans > button').count(); await p.locator('#mx-quiz .mx-ans > button').nth(right ? i : (i + 1) % n).click(); }
    else if (typeof ans === 'boolean') { bad++; console.log('FAIL ' + tag + ': yes or no without buttons'); return; }
    else { const v = typed(ans); await p.fill('#mx-ans', String(right ? v[0] : v[0] + 1)); if (v.length > 1) { await p.click('#mx-quiz form [type=submit]'); t(await p.locator('#mx-quiz .mx-res p').count() === 0, tag + ': an empty remainder is asked for'); } if (v.length > 1) await p.fill('#mx-rest', String(v[1])); await p.click('#mx-quiz form [type=submit]'); }
    t(await p.locator('#mx-quiz .mx-res ' + (right ? '.mx-ok' : '.mx-bad')).count() === 1, `${tag}: ${right ? 'right' : 'wrong'} answer to "${ask}"`);
    t((await p.locator('#mx-quiz .mx-res .mx-steps li').count()) > 0, tag + ': the steps follow'); await p.click('#mx-quiz .mx-res .btn'); t(await p.evaluate(() => ['mx-q', 'mx-ans'].includes(document.activeElement.id)), tag + ': the cursor is at the next question');
  }
  t((await p.locator('.mx-score').innerText()).replace(/\D+/g, ' ').trim() === '1 2' || (await p.locator('.mx-score').innerText()).replace(/\D+/g, ' ').trim() === '2 1', tag + ': score');
  if (x.id === 'abacus') { await p.locator('.mx-touch [data-r="6"][data-b="0"]').click(); await p.locator('.mx-touch [data-r="6"][data-b="2"]').click(); await p.locator('.mx-touch [data-r="5"][data-b="1"]').click(); t(/\b17\b/.test(await p.locator('.mx-big').innerText()), tag + ': beads ' + await p.locator('.mx-big').innerText()); await p.locator('.mx-touch [data-r="5"][data-b="1"]').click(); t(/\b7\b/.test(await p.locator('.mx-big').innerText()), tag + ': a bead goes back'); }
}
(async () => {
  for (const l of LANGS) for (const f of [`vedic-maths-tricks-${l}.pdf`, `vedic-maths-${l}.jpg`]) t(fs.existsSync(path.join(ROOT, X.DIR, 'files', f)), 'missing ' + f);
  await new Promise(r => setTimeout(r, 500)); const b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true });
  await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { for (let j; (j = mine.shift());) { const [l, x, w] = j, rel = X.pathOf(x && x.slug, l), tag = rel + ' ' + w;
    const c = await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(15000); await p.route(u => u.hostname !== 'localhost', r => r.abort()); p.on('pageerror', e => t(false, tag + ': ' + e.message));
    /* remember which question the page asks */
    await p.addInitScript(() => { let v; Object.defineProperty(window, 'MATHS', { configurable: true, get: () => v, set: m => { v = m; for (const k in m.L) { const g = m.L[k].gen; m.L[k].gen = n => (window.__p = g(k === 'digitsum' ? 1 : n)); } } }); });
    try {
      const html = fs.readFileSync(path.join(ROOT, rel, 'index.html'), 'utf8'), u = T[l].ui; t(html.includes(x ? M.plain(X.text(x.id, l).how[0], l === 'ur') : M.esc(u.about)), tag + ': its text is in the HTML'); t(!/undefined|NaN|\{\w+\}<|>\{\w+\}/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), tag + ': a hole in the text');
      await p.goto(`http://localhost:${PORT}/${rel}`, { waitUntil: 'domcontentloaded' }); await p.waitForSelector(x ? '#mx-quiz .mx-ans > *' : '.mx-card'); await p.waitForTimeout(150);
      if (x) await lesson(p, l, x, tag); else t(await p.locator('.mx-card').count() === 26, tag + ': 26 lessons');
      if (l !== 'en' && w === 360) t(await p.evaluate(() => { const s = EDU.shareUrl(); return !/lang=/.test(s) && s.includes('/' + document.documentElement.lang + '/vedic-maths/'); }), tag + ': the address to share');
      const wide = await p.evaluate(() => { const W = document.documentElement.clientWidth; return document.documentElement.scrollWidth > W ? [...document.querySelectorAll('main *')].filter(e => { const r = e.getBoundingClientRect(); return r.right > W + 1 || r.left < -1; }).slice(0, 3).map(e => e.className + ' ' + e.textContent.slice(0, 40)).join(' / ') || 'page' : ''; }); t(!wide, tag + ': wider than the screen: ' + wide);
      if (x) { const cut = await p.evaluate(() => [...document.querySelectorAll('.mx-steps li > span, .mx-ex h3, .mx-sample, .mx-go, .mx-ans .btn')].filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').map(e => e.textContent.slice(0, 40)).slice(0, 2).join(' / ')); t(!cut, tag + ': text runs out: ' + cut); }
      if (w === 360) for (const h of await p.evaluate(() => [...document.querySelectorAll('main a[href]')].map(a => a.href).filter(h => h.startsWith(location.origin)))) { const f = decodeURIComponent(new URL(h).pathname.slice(1)); if (!fs.existsSync(path.join(ROOT, f, /\.\w+$/.test(f) ? '' : 'index.html'))) t(false, tag + ': link to ' + f); }
    } catch (e) { t(false, tag + ': ' + String(e).split('\n')[0]); } await c.close(); } }));
  await b.close(); console.log(`=== maths lessons: ${bad ? 'FAIL ' + bad : 'PASS'} (${ok} checks ok) ===`); process.exit(bad ? 1 : 0);
})();
