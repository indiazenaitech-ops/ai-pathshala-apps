/* Interaction test for Bangle Sort (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t, log }) {
  const G = (f, a) => page.evaluate(([n, x]) => window.__gameTest[n](x), [f, a]);
  const tap = (i) => page.click(`#board .st[data-i="${i}"]`);
  /* every level has a solution that really works, and is the same each time */
  const r = await page.evaluate(() => {
    const E = window.BangleEngine, bad = []; let slow = 0;
    for (let n = 1; n <= 120; n++) {
      const t0 = performance.now(); let s = E.level(n); slow = Math.max(slow, performance.now() - t0);
      if (!s) { bad.push('none ' + n); continue; }
      if (JSON.stringify(s) !== JSON.stringify(E.level(n))) bad.push('differs ' + n);
      for (const [a, b] of E.solve(s)) { if (!E.can(s, a, b)) bad.push('illegal ' + n); s = E.move(s, a, b); }
      if (!E.won(s)) bad.push('unsolved ' + n);
    }
    return { bad, slow: Math.round(slow), dead: E.solve([[0, 1, 0, 1], [1, 0, 1, 0]]) };
  });
  expect(!r.bad.length, 'levels: ' + r.bad.slice(0, 5)); expect(r.dead === null, 'a dead end is recognised'); log('slowest level made in ' + r.slow + ' ms');
  /* a wrong place is refused and costs no move */
  await G('load', [[0, 1, 1, 0], [1, 0, 0, 1], []]);
  await tap(0); await tap(1); expect((await G('state')).moves === 0, 'different colour is refused');
  await tap(2); let s = await G('state'); expect(s.moves === 1 && s.st[2].length === 1, 'moves to the empty stand');
  await page.click('#btn-undo'); s = await G('state'); expect(s.moves === 0 && s.st[2].length === 0, 'undo');
  await G('load', [[0, 1, 0, 1], [1, 0, 1, 0]]); await page.click('#btn-hint'); expect((await page.textContent('#msg')).trim() === t('stuck'), 'says when there is no way forward');
  /* solve level 1 by hand: one hint, then the plan */
  await page.click('#btn-restart'); await page.click('#btn-hint'); expect((await page.$$('.st.hint')).length === 2, 'hint marks two stands');
  for (let n = 0; n < 60; n++) { const p = await G('plan'); if (!p || !p.length) break; await tap(p[0][0]); await tap(p[0][1]); }
  s = await G('state'); expect(s.over && s.max === 2 && await page.isVisible('#done'), 'level 1 finished');
  await page.click('#btn-next'); await page.click('#btn-signs'); expect((await page.textContent('#board .b')).trim().length > 0, 'signs are shown');
  expect((await page.textContent('#where')).trim() === t('level_n', { n: 2 }), 'level 2');
  /* keyboard, levels, reload */
  await page.focus('#board .st'); await page.keyboard.press('Enter'); await page.keyboard.press('ArrowRight'); expect(await page.evaluate(() => document.activeElement.dataset.i) === '1', 'arrow keys move between stands'); await page.keyboard.press('Escape');
  await page.click('#btn-levels'); expect(await page.isDisabled('.lvgrid [data-n="3"]'), 'level 3 locked'); await page.click('.lvgrid [data-n="1"]'); await page.click('#btn-levels'); await page.click('.lvgrid [data-n="2"]');
  const p = (await G('plan'))[0]; await tap(p[0]); await tap(p[1]); await page.reload(); await page.waitForTimeout(600);
  s = await G('state'); expect(s.level === 2 && s.moves === 1, 'game kept after reload: ' + JSON.stringify([s.level, s.moves]));
};
