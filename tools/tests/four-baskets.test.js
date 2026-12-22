/* Interaction test for Four Baskets (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t, log }) {
  const state = () => page.evaluate(() => window.__gameTest.state());
  const tap = async (ws) => { for (const w of ws) await page.click(`#board [data-w="${w}"]`); };
  const text = async (s) => (await page.textContent(s)).trim();
  const of = (s, i) => s.words.filter((w) => Math.floor(w / 6) === s.g[i]);
  /* puzzles: 4 baskets of 4 different words, repeatable, each round of 5 uses all 20 baskets, every word valid in all languages */
  const bad = await page.evaluate(() => {
    const E = window.BasketEngine, bad = [], seen = new Set();
    for (const make of [E.level, (n) => E.daily(20700 + n)]) for (let n = 1; n <= 400; n++) {
      const p = make(n); seen.add(JSON.stringify(p.words));
      if (new Set(p.words).size !== 16 || p.g.length !== 4 || p.g.some((g) => p.words.filter((w) => E.basket(w) === g).length !== 4)) bad.push('shape ' + n);
      if (JSON.stringify(p) !== JSON.stringify(make(n))) bad.push('differs ' + n);
    }
    for (let r = 0; r < 20; r++) if (new Set([1, 2, 3, 4, 5].flatMap((k) => E.level(r * 5 + k).g)).size !== 20) bad.push('round ' + r);
    if (seen.size !== 800) bad.push('repeated puzzles');
    for (const l in window.BASKETS) if (window.BASKETS[l].length !== 20 || window.BASKETS[l].some((x) => x.split('|').length !== 7)) bad.push('data ' + l);
    return bad;
  });
  expect(!bad.length, 'puzzles: ' + bad.slice(0, 5));

  let s = await state(); const A = of(s, 0), B = of(s, 1), C = of(s, 2), D = of(s, 3);
  expect(await page.isDisabled('#btn-check'), 'needs four words');
  await tap([A[0], A[1], A[2], B[0], B[1]]); expect((await state()).sel.length === 4, 'a fifth word is not taken');
  await page.click('#btn-check'); expect(await text('#msg') === t('one_away'), 'says one away'); expect(await text('#left') === t('chances_n', { n: 3 }), 'one chance used');
  await page.click('#btn-check'); expect(await text('#msg') === t('repeat') && (await state()).left === 3, 'the same four cost nothing');
  await page.click('#btn-clear'); await tap([A[0], A[1], B[0], B[1]]); await page.click('#btn-check'); expect(await text('#msg') === t('wrong_g'), 'says wrong');
  await page.click('#btn-clear'); await page.click('#btn-mix'); await tap(A); await page.click('#btn-check'); expect((await page.$$('#full .bk')).length === 1 && (await page.$$('#board .w')).length === 12, 'basket filled');
  /* reload keeps the game; language does not change the puzzle */
  await page.reload(); await page.waitForTimeout(500); s = await state(); expect(s.found.length === 1 && s.wrong === 2, 'kept after reload');
  for (const x of [B, C, D]) { await tap(x); await page.click('#btn-check'); }
  s = await state(); expect(s.won && s.max === 2 && await text('#done-h') === t('win_h'), 'level won'); expect(await text('#done-p') === t('score_r', { n: 2 }), 'score');
  const r = await page.evaluate(() => window.__gameTest.result()); expect(r.split('\n').length === 9 && r.includes(t('app_title')), 'result text: ' + r);
  await page.click('#btn-share'); await page.waitForTimeout(200); expect(await page.isVisible('#shared'), 'result copied');
  /* lose level 2: right baskets shown, level 3 opens */
  await page.click('#btn-next'); s = await state(); expect(s.key === 2, 'level 2'); const g = [0, 1, 2, 3].map((i) => of(s, i));
  for (let i = 0; i < 4; i++) { await page.click('#btn-clear', { force: true }).catch(() => { }); await tap([g[0][i], g[1][i], g[2][i], g[3][i]]); await page.click('#btn-check'); if (i < 3) await page.click('#btn-clear'); }
  s = await state(); expect(s.over && !s.won && (await page.$$('#full .miss')).length === 4 && await text('#done-h') === t('lose_h'), 'level lost, baskets shown'); expect(s.max === 3, 'next level open');
  /* daily puzzle, keyboard */
  await page.click('#btn-daily'); s = await state(); expect(s.mode === 'daily', 'daily'); await page.focus('#board .w'); await page.keyboard.press('Enter'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter'); expect((await state()).sel.length === 2, 'keyboard'); await page.click('#btn-clear');
  for (let i = 0; i < 4; i++) { await tap(of(s, i)); await page.click('#btn-check'); }
  expect((await text('#done-p')).includes(t('streak_n', { n: 1 })), 'streak 1'); await page.reload(); await page.waitForTimeout(500); expect((await state()).won, 'daily result kept');
  await page.click('#btn-daily'); await page.click('#btn-levels'); expect(await page.isDisabled('.lvgrid [data-n="4"]'), 'level 4 locked'); await page.click('.lvgrid [data-n="3"]');
  log('font ' + JSON.stringify(await page.evaluate(() => window.__gameTest.font())));
};
