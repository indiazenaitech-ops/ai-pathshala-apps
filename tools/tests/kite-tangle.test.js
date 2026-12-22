/* Interaction test for Kite Tangle (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const G = (f, a) => page.evaluate(([n, x]) => window.__gameTest[n](x), [f, a]);
  const tap = async (i) => { const [x, y] = await G('point', i); await page.mouse.click(x, y); };
  const centre = () => page.$eval('#board', (e) => e.scrollIntoView({ block: 'center' }));
  /* every board can be solved, and the same seed always gives the same board */
  const bad = await page.evaluate(() => {
    const E = window.KiteEngine, out = [];
    const cfgs = Array.from({ length: 60 }, (_, i) => E.config(i + 1)).concat([20261222, 20261223, 20261224, 20261225].map(E.daily));
    cfgs.forEach((c, n) => {
      const b = E.generate(c), again = E.generate(c); if (JSON.stringify(b.P) !== JSON.stringify(again.P)) out.push('differs ' + n);
      const live = new Set(b.P.keys()); let moved = true;
      while (moved) { moved = false; for (const i of live) if (!E.blocker(b, i)) { b.occ.forEach((v, k) => { if (v === i) b.occ[k] = -1; }); live.delete(i); moved = true; } }
      if (live.size) out.push('stuck ' + n);
    });
    return out;
  });
  expect(!bad.length, 'boards solvable and repeatable: ' + bad);

  await centre();
  /* a blocked kite costs a heart */
  let blocked = -1; for (const i of await G('order')) if (!(await G('free', i))) { blocked = i; break; }
  expect(blocked >= 0, 'level 1 has a blocked kite');
  await tap(blocked);
  expect((await G('state')).hearts === 2, 'blocked kite costs one heart');
  await page.waitForTimeout(700);
  await page.click('#btn-hint');
  await page.click('#btn-restart');
  expect((await G('state')).hearts === 3, 'restart gives the hearts back');
  /* clear the board by tapping free kites */
  await centre();
  for (let n = 0; n < 200; n++) { let f = -1; for (const i of await G('order')) if (await G('free', i)) { f = i; break; } if (f < 0) break; await tap(f); }
  const s = await G('state'); expect(s.left === 0 && s.hearts === 3, 'board cleared with 3 hearts: ' + JSON.stringify(s));
  await page.waitForSelector('#done:not([hidden])', { timeout: 5000 });
  expect((await page.textContent('#done-h')).trim() === t('win_h'), 'win message');
  await page.click('#btn-next');
  expect((await G('state')).level === 2, 'goes to level 2');
  expect((await page.textContent('#where')).trim() === t('level_n', { n: 2 }), 'level label');
  /* three wrong taps end the game */
  await page.click('#btn-daily');
  expect((await G('state')).mode === 'daily', 'daily puzzle opens');
  await centre();
  let wrong = 0; for (const i of await G('order')) { if (wrong === 3) break; if (!(await G('free', i))) { await tap(i); wrong++; } }
  await page.waitForSelector('#done:not([hidden])', { timeout: 5000 });
  expect((await page.textContent('#done-h')).trim() === t('lose_h'), 'lose message');
  await page.click('#btn-replay'); await page.click('#btn-daily');
  /* levels dialog, and the place in the game survives a reload */
  await page.click('#btn-levels'); expect(await page.isDisabled('.lvgrid [data-n="3"]'), 'level 3 is still locked');
  await page.click('.lvgrid [data-n="2"]');
  await page.reload(); await page.waitForTimeout(600);
  const r = await G('state'); expect(r.level === 2 && r.max === 2, 'progress kept after reload: ' + JSON.stringify(r));
};
