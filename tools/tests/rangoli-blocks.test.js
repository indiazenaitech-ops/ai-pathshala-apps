/* Interaction test for Rangoli Blocks (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const st = () => page.evaluate(() => window.__gameTest.state());
  const meta = () => page.evaluate(() => window.__gameTest.meta());
  /* the dealer never gives three blocks that cannot be placed */
  const bad = await page.evaluate(() => {
    const E = window.RangoliEngine; let bad = 0;
    for (let g = 0; g < 15; g++) {
      let b = Array(64).fill(0);
      for (let r = 0; r < 25; r++) {
        const p = E.deal(b);
        if (!E.solvable(b, p, { n: 2e5 })) { if (E.anyFit(b, E.SH[0])) bad++; break; }
        for (const s of p) {
          const o = []; for (let i = 0; i < 64; i++) if (E.fits(b, E.SH[s], i % 8, i >> 3)) o.push(i);
          if (!o.length) break;
          const k = o[(r * 7 + g) % o.length]; b = E.put(b, E.SH[s], k % 8, k >> 3, 1); for (const c of E.cellsOf(E.lines(b))) b[c] = 0;
        }
      }
    }
    return bad;
  });
  expect(bad === 0, 'dealt blocks can be placed: ' + bad);

  const setup = (row, extra) => page.evaluate(([row, extra]) => {
    const T = window.__gameTest, b = Array(64).fill(0); for (let x = 0; x < row; x++) b[56 + x] = 1;
    return T.load(Object.assign({ b, tray: [{ s: T.shape([[0, 0]]), k: 2 }, { s: T.shape([[0, 0], [1, 0]]), k: 3 }, null], score: 0, combo: 0, petals: 0, round: 0 }, extra));
  }, [row, extra || {}]);
  await page.$eval('#board', (e) => e.scrollIntoView({ block: 'center' }));
  /* tap a block, tap the board: the row clears and a petal is coloured */
  expect(await setup(7), 'test board loads');
  await page.click('.pc[data-i="0"]');
  await page.click('#board i:nth-child(64)'); await page.waitForTimeout(500);
  let s = await st();
  expect(s.b.every((v) => !v) && s.petals === 1 && s.score === 11, 'full row clears: score ' + s.score + ' petals ' + s.petals);
  expect((await page.textContent('#petals')).trim() === t('petals_n', { n: 1 }), 'petal label');
  await page.click('#btn-undo'); s = await st();
  expect(s.b.filter(Boolean).length === 7 && s.petals === 0, 'undo brings the row back');
  /* drag a block to the top left corner */
  const a = await (await page.$('.pc[data-i="1"]')).boundingBox(), c = await (await page.$('#board i:first-child')).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
  await page.mouse.move(c.x + c.width * 2, c.y + c.height, { steps: 6 }); await page.mouse.move(c.x + c.width, c.y + c.height / 2, { steps: 4 }); await page.mouse.up();
  s = await st(); expect(s.b[0] === 3 && s.b[1] === 3 && !s.tray[1], 'dragged block lands in the corner');
  /* the twelfth petal completes a rangoli */
  const done = (await meta()).done;
  await setup(7, { petals: 11 }); await page.click('.pc[data-i="0"]'); await page.click('#board i:nth-child(64)'); await page.waitForTimeout(500);
  s = await st(); expect(s.round === 1 && s.petals === 0 && (await meta()).done === done + 1, 'rangoli completed');
  /* keyboard */
  await setup(0); await page.focus('#board');
  for (const k of ['1', 'ArrowLeft', 'ArrowUp', 'Enter']) await page.keyboard.press(k);
  s = await st(); expect(s.b.filter((v) => v === 2).length === 1, 'keyboard places a block');
  /* no room left */
  await page.evaluate(() => { const T = window.__gameTest, b = Array.from({ length: 64 }, (_, i) => ((i % 8) + (i >> 3)) % 2); T.load({ b, tray: [{ s: T.shape([[0, 0], [1, 0]]), k: 3 }, null, null], score: 40, combo: 0, petals: 0, round: 0 }); });
  expect(await page.isVisible('#over'), 'game over shows'); expect((await page.textContent('#over-p')).trim() === t('over_p', { n: 40 }), 'final score');
  await page.click('#btn-again'); s = await st(); expect(s.score === 0 && s.b.every((v) => !v) && !(await page.isVisible('#over')), 'new game starts');
};
