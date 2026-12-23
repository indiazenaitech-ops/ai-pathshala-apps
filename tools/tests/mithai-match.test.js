/* Interaction test for Mithai Match (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const T = (f, a) => page.evaluate(f, a), text = async (s) => (await page.textContent(s)).trim(), tray = () => T(() => window.__gameTest.g().c.join()), used = () => T(() => window.__gameTest.g().used), cell = (i) => page.locator('.cell[data-i="' + i + '"]');
  const rest = () => page.waitForFunction(() => !window.__gameTest.busy(), null, { timeout: 15000 }), same = async (m) => expect(await T(() => window.__gameTest.drift() === 0 && window.__gameTest.shown().join() === window.__gameTest.g().c.join()), 'the picture shows the real tray ' + m);
  const tapSwap = async (m) => { await cell(m[0]).click(); await cell(m[1]).click(); await rest(); };
  const slide = async (m) => { await cell(m[0]).scrollIntoViewIfNeeded(); const a = await cell(m[0]).boundingBox(), b = await cell(m[1]).boundingBox(); await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(380); await rest(); };

  /* rules and boards: the first and the last levels can be won in the moves given */
  const lost = await T(() => { const E = window.MithaiEngine, out = []; const run = (p, n) => { const g = E.start(p); while (!E.won(g) && g.left > 0) { const m = E.best(g); E.play(g, m[0], m[1]); } if (!E.won(g)) out.push(n); }; for (const n of [1, 2, 9, 11, 50, 123, 200]) run(E.level(n), n); run(E.daily(20809), 'day'); return out.join(); }); expect(!lost, 'cannot be won: ' + lost); expect(await T(() => window.MITHAI_BOARDS.L.length === 400 && window.MITHAI_BOARDS.D.length === 732), 'boards');

  /* a swap that makes nothing is refused and costs nothing */
  const no = await T(() => { const E = window.MithaiEngine, c = window.__gameTest.g().c; for (let i = 0; i < 55; i++) if (i % 7 < 6 && !E.legal(c, i, i + 1)) return [i, i + 1]; }), first = await tray(); await tapSwap(no); expect(await tray() === first && await used() === 0 && (await text('#msg')) === t('no_swap'), 'refused');

  /* level 1 by tapping, with the picture checked after every swap; level 2 by sliding */
  for (let k = 0; k < 40 && !await T(() => window.__gameTest.over()); k++) { const n = await used(); await tapSwap(await T(() => window.__gameTest.best())); expect(await used() === n + 1, 'swapped'); await same('level 1'); } expect(await page.isVisible('#done') && (await text('#done-h')) === t('win_h') && await page.isHidden('#btn-more'), 'level 1 done');
  await page.click('#btn-next'); expect((await text('#where')) === t('level_n', { n: 2 }) && await page.isHidden('#done'), 'level 2'); for (let k = 0; k < 40 && !await T(() => window.__gameTest.over()); k++) { const n = await used(); await slide(await T(() => window.__gameTest.best())); expect(await used() === n + 1, 'slid'); } await same('level 2'); expect((await text('#done-h')) === t('win_h'), 'level 2 done by sliding'); await page.click('#btn-next');

  /* hint, reload, start again */
  const three = await tray(); await page.click('#btn-hint'); expect((await page.$$('.cell.hint')).length === 2, 'hint'); await tapSwap(await T(() => window.__gameTest.hint())); const now = await tray(); await page.reload(); await page.waitForTimeout(400); expect(await tray() === now && await used() === 1, 'game kept'); await same('after a reload'); await page.click('#btn-restart'); expect(await tray() === three && await used() === 0, 'the same tray again');

  /* moves run out: five more, free */
  await T(() => { window.__gameTest.g().left = 1; window.__gameTest.g().want.fill(99); }); await tapSwap(await T(() => window.__gameTest.best())); expect((await text('#done-h')) === t('lose_h') && await page.isVisible('#btn-more') && await page.isHidden('#btn-next'), 'no moves left'); await page.click('#btn-more'); expect(await page.isHidden('#done') && (await text('#left')) === '5', 'five more'); await page.click('#btn-restart');

  /* keys, levels, daily, sound */
  await cell(8).focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown'); expect(await T(() => document.activeElement.dataset.i) === '16', 'arrow keys'); await page.keyboard.press('Enter'); expect((await page.$$('.cell.on')).length === 1, 'Enter picks'); await page.keyboard.press('Enter');
  await page.click('#btn-levels'); expect(await page.isDisabled('.lvgrid [data-n="4"]') && !await page.isDisabled('.lvgrid [data-n="3"]'), 'locked levels'); await page.click('.lvgrid [data-n="1"]'); expect((await text('#best')).includes('★') && await used() === 0, 'level 1 again');
  await page.click('#btn-daily'); expect((await text('#where')) === t('daily'), 'daily'); await tapSwap(await T(() => window.__gameTest.best())); await page.click('#btn-daily'); expect((await text('#where')) === t('level_n', { n: 1 }), 'back to my level'); await page.click('#btn-daily'); expect(await used() === 1, 'the daily game is kept'); await page.click('#btn-sound'); expect((await text('#btn-sound')).includes(t('snd_off')), 'sound off');
};
