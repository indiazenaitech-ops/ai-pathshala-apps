/* Interaction test for Kirana Shelves (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const T = (f, a) => page.evaluate(f, a), board = () => T(() => JSON.stringify(window.__gameTest.b())), n = () => T(() => window.__gameTest.g().m.length), text = async (s) => (await page.textContent(s)).trim();
  const it = (k, j) => page.$('.it[data-k="' + k + '"][data-j="' + j + '"]'), mid = async (k, j) => { const r = await (await it(k, j)).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const tapMove = async (m) => { await (await it(m.a, m.i)).click(); await (await it(m.b, m.j)).click(); };
  const dragMove = async (m) => { await (await it(m.a, m.i)).scrollIntoViewIfNeeded(); const a = await mid(m.a, m.i), b = await mid(m.b, m.j); await page.mouse.move(a[0], a[1]); await page.mouse.down(); await page.mouse.move(a[0] + 12, a[1] + 6); await page.mouse.move(b[0], b[1], { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(380); };

  /* rules */
  const rules = await T(() => { const E = window.ShelfEngine, b = [[[4, 5, 0], [1, 1, 0]], [[1, 0, 2]], [[2, 2, 0]]], out = [E.move(b, { a: 1, i: 0, b: 0, j: 2 }), JSON.stringify(b), E.move(b, { a: 1, i: 1, b: 0, j: 2 }), E.move(b, { a: 1, i: 2, b: 0, j: 0 }), E.move(b, { a: 1, i: 2, b: 2, j: 2 }), JSON.stringify(b), E.solve([[[1, 2, 1]], [[2, 1, 2]]])]; return JSON.stringify(out); });
  expect(rules === JSON.stringify([1, '[[[4,5,0]],[[0,0,2]],[[2,2,0]]]', -1, -1, 1, '[[[4,5,0]],[[0,0,0]],[[0,0,0]]]', false]), 'rules: ' + rules);
  expect(await T(() => window.GOODS.length === 24 && window.GOODS.every((g) => g[1].split('|').length === 12) && window.SHELF_BOARDS.L.length === 400 && window.SHELF_BOARDS.D.length === 732), 'goods and boards');

  /* level 1 by tapping, level 2 by dragging, level 3 by the hints */
  for (const m of await T(() => window.__gameTest.way())) await tapMove(m); expect(await page.isVisible('#done') && await T(() => window.__gameTest.over()), 'level 1 done'); await page.click('#btn-next'); expect((await text('#where')) === t('level_n', { n: 2 }) && await page.isVisible('#board'), 'level 2');
  for (const m of await T(() => window.__gameTest.way())) { const a = await n(); await dragMove(m); expect(await n() === a + 1, 'dragged'); } expect(await page.isVisible('#done'), 'level 2 done by dragging'); await page.click('#btn-next');
  for (let k = 0; k < 60 && !await T(() => window.__gameTest.over()); k++) { await page.click('#btn-hint'); const m = await T(() => window.__gameTest.hint()); expect(m && (await page.$$('.it.hint')).length === 1 && (await page.$$('.sh.to')).length === 1, 'hint ' + k); await tapMove(m); } expect(await T(() => window.__gameTest.over()), 'level 3 done by hints'); await page.click('#btn-next');

  /* undo, a full shelf, reload, start again */
  const first = await board(), w = (await T(() => window.__gameTest.way())).slice(0, 5); for (const m of w) await tapMove(m); const five = await board(); expect(await n() === 5 && five !== first, 'five moves'); await page.reload(); await page.waitForTimeout(400); expect(await board() === five, 'game kept'); for (let k = 0; k < 5; k++) await page.click('#btn-undo'); expect(await board() === first, 'undone');
  const full = await T(() => { const b = window.__gameTest.b(), E = window.ShelfEngine; for (let k = 0; k < b.length; k++) if (!E.front(b[k]).includes(0)) for (let a = 0; a < b.length; a++) if (a !== k) { const i = E.front(b[a]).findIndex(Boolean); return { a, i, b: k, j: 0 }; } return null; }); if (full) { await dragMove(full); expect(await board() === first && (await text('#msg')) === t('no_room'), 'full shelf refuses'); }
  await (await it(0, await T(() => window.ShelfEngine.front(window.__gameTest.b()[0]).findIndex(Boolean)))).focus(); await page.keyboard.press('Enter'); expect((await page.$$('.it.on')).length === 1, 'Enter picks up'); await page.keyboard.press('Enter'); expect(!(await page.$$('.it.on')).length, 'Enter puts back');

  /* levels, daily, sound */
  await page.click('#btn-levels'); expect(await page.isDisabled('.lvgrid [data-n="5"]') && !await page.isDisabled('.lvgrid [data-n="4"]'), 'locked levels'); await page.click('.lvgrid [data-n="1"]'); expect((await text('#best')).length > 0 && await n() === 0, 'level 1 again');
  await page.click('#btn-daily'); expect((await text('#where')) === t('daily'), 'daily'); const d = await board(); await tapMove((await T(() => window.__gameTest.way()))[0]); await page.click('#btn-daily'); expect((await text('#where')) === t('level_n', { n: 1 }), 'back to my level'); await page.click('#btn-daily'); expect(await n() === 1 && await board() !== d, 'the daily game is kept'); await page.click('#btn-restart'); expect(await board() === d, 'start again');
  await page.click('#btn-sound'); expect((await text('#btn-sound')).includes(t('snd_off')), 'sound off');
};
