/* Interaction test for Fruit Merge (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const T = (f, a) => page.evaluate(f, a), G = () => T(() => window.__gameTest.state()), run = (n) => T((n) => window.__gameTest.run(n), n), text = async (s) => (await page.textContent(s)).trim(), load = (g) => T((g) => window.__gameTest.load(g), g);
  const box = await page.locator('#box').boundingBox(), tap = (px) => page.mouse.click(box.x + box.width * px / 100, box.y + box.height * 0.6);
  expect((await page.$$('#chain button')).length === 11 && (await text('#chain [data-k="10"]')) === t('f11'), 'eleven fruits with names');

  /* a tap drops the fruit where the finger is; the next one waits */
  await load({ b: [], cur: 2, next: 2, score: 0, top: 0 }); await tap(30); let g = await G(); expect(g.b.length === 1 && Math.abs(g.b[0][1] - 30) < 2 && g.cur === 2, 'dropped at the finger'); await tap(80); expect((await G()).b.length === 1, 'one at a time'); await run(120); g = await G(); expect(Math.abs(g.b[0][2] - (140 - 7.6)) < 0.5, 'lies on the floor');
  /* two equal fruits become the next one; undo takes the last fruit back */
  await tap(30); await run(120); g = await G(); expect(g.b.length === 1 && g.b[0][0] === 3 && g.score === 6 && g.top === 3 && (await text('#score')) === '6', 'two lemons make a guava'); await page.click('#btn-undo'); g = await G(); expect(g.b.length === 1 && g.b[0][0] === 2 && g.score === 0 && await page.isDisabled('#btn-undo'), 'undone');
  /* keys */
  await load({ b: [], cur: 0, next: 1, score: 0, top: 0 }); await page.focus('#box'); const at = await T(() => window.__gameTest.aim()); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Space'); g = await G(); expect(g.b.length === 1 && Math.abs(g.b[0][1] - (at - 8)) < 0.5, 'keys');
  /* two watermelons vanish for 100 points */
  await load({ b: [[10, 29.4, 110, 0], [10, 70.5, 110.6, 0]], cur: 0, next: 1, score: 50, top: 10 }); await load({ b: [[10, 29.4, 110.6, 0], [10, 70.6, 73, 0]], cur: 0, next: 1, score: 50, top: 10 }); await run(200); g = await G(); expect(g.b.length === 0 && g.score === 150, 'two watermelons');
  /* the end: a pile over the line, best score, play again, kept after a reload */
  await load({ b: [[10, 30, 110.6, 0], [9, 70, 114.6, 0], [8, 28, 60, 0], [7, 72, 70, 0], [6, 30, 22, 0], [5, 70, 38, 0], [4, 72, 14, 0]], cur: 0, next: 1, score: 900, top: 10 }); await run(400); expect(await page.isVisible('#over') && (await text('#over-p')) === t('over_p', { n: '900' }) && (await text('#over-best')) === t('best_new'), 'the end'); await page.click('#btn-again'); g = await G(); expect(g.b.length === 0 && g.score === 0 && !await page.isVisible('#over') && (await text('#best')) === t('best_n', { n: '900' }), 'again');
  await tap(50); await run(100); await page.click('#btn-sound'); await page.reload(); await page.waitForTimeout(400); g = await G(); expect(g.b.length === 1 && (await text('#best')) === t('best_n', { n: '900' }) && (await text('#btn-sound')).includes(t('snd_off')), 'kept'); expect(!await load({ b: [[44, 1, 1, 0]], cur: 0 }), 'a broken game is refused');
};
