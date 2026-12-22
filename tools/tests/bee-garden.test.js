/* Interaction test for Bee Garden (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const state = () => page.evaluate(() => window.__gameTest.state()), board = () => page.evaluate(() => window.__gameTest.board()), cell = (i) => '#board [data-i="' + i + '"]';
  /* the first gardens can all be opened without a guess, and no step of the solver is wrong */
  const bad = await page.evaluate(() => { const E = window.BeeEngine, out = []; for (let n = 1; n <= 60; n++) { const b = E.level(n), o = new Set(); E.spread(b, o, b.start); if (!E.solve(b).ok || E.deduce(b, o).some((s) => s.cells.some((c) => !!b.bee[c] === s.safe))) out.push(n); } return out; });
  expect(bad.length === 0, 'gardens that need a guess: ' + bad);

  const b = await board(), bees = b.bee.map((v, i) => v ? i : -1).filter((i) => i >= 0); let s = await state();
  expect(s.key === 1 && s.opened.includes(b.start) && s.opened.length > 1 && !s.over, 'starts with an open corner of the garden');

  /* marking: button, right click, key M; a marked square does not open; a wrong mark is found by Hint */
  await page.click('#btn-mark'); await page.click(cell(bees[0])); s = await state(); expect(s.marks.join() === String(bees[0]) && (await page.textContent('#left')).includes(t('bees_n', { n: bees.length - 1 })), 'marked and counted');
  await page.click('#btn-open'); await page.click(cell(bees[0])); s = await state(); expect(s.woke.length === 0 && s.marks.length === 1, 'a marked square stays closed');
  await page.click(cell(bees[0]), { button: 'right' }); expect((await state()).marks.length === 0, 'right click takes the mark away');
  const free = b.bee.findIndex((v, i) => !v && !s.opened.includes(i)); await page.click(cell(free), { button: 'right' }); await page.click('#btn-hint');
  expect((await state()).shown.cells[0] === free && (await page.textContent('#msg')) === t('h_wrong'), 'hint finds the wrong mark'); await page.focus(cell(free)); await page.keyboard.press('m'); expect((await state()).marks.length === 0, 'key M');
  /* a long press marks, and lifting the finger does not open the square */
  const box = await (await page.$(cell(bees[0]))).boundingBox(); await page.mouse.move(box.x + 8, box.y + 8); await page.mouse.down(); await page.waitForTimeout(520); await page.mouse.up(); s = await state();
  expect(s.marks.join() === String(bees[0]) && s.woke.length === 0, 'long press marks'); await page.click(cell(bees[0]), { button: 'right' });

  /* waking a bee costs a star, not the game */
  await page.click(cell(bees[0])); s = await state(); expect(s.woke.length === 1 && !s.over && (await page.textContent('#msg')) === t('w_bee'), 'a bee woke up');
  await page.click('#btn-restart'); expect((await state()).woke.length === 0, 'start again');

  /* play the whole garden with hints only: each hint is new, and has a reason */
  let guard = 0; const seen = new Set();
  while (!(s = await state()).over && guard++ < 80) {
    await page.click('#btn-hint'); const h = (await state()).shown, msg = await page.textContent('#msg'); expect(!!h && h.cells.length > 0 && !/[{}]/.test(msg) && msg.length > 10, 'hint ' + guard + ': ' + msg); if (!h) break; seen.add(h.safe);
    for (const c of h.cells) { if ((await state()).over) break; if (h.safe) { if (!(await state()).opened.includes(c)) await page.click(cell(c)); } else await page.click(cell(c), { button: 'right' }); }
  }
  s = await state(); expect(s.over && s.woke.length === 0 && s.stars === 3 && s.max === 2 && await page.isVisible('#done') && seen.has(true), 'solved with hints: ' + JSON.stringify({ over: s.over, stars: s.stars, max: s.max }));
  await page.click('#btn-next'); s = await state(); expect(s.key === 2 && !s.over, 'next level');

  /* a tap on a number whose bees are marked opens the rest */
  const c2 = await board(), all = c2.bee.map((v, i) => v ? i : -1).filter((i) => i >= 0); for (const i of all) await page.click(cell(i), { button: 'right' });
  const num = await page.evaluate(() => { const st = window.__gameTest.state(), g = window.__gameTest.board(), N = window.BeeEngine.around(g.w, g.h); return st.opened.find((i) => g.num[i] && N[i].some((c) => !st.opened.includes(c) && !st.marks.includes(c))); });
  if (num !== undefined) { const was = (await state()).opened.length; await page.click(cell(num)); s = await state(); expect(s.opened.length > was && s.woke.length === 0, 'number opens its squares'); }

  /* kept after a reload; daily; levels window */
  const kept = JSON.stringify((await state()).opened.sort()); await page.reload(); await page.waitForFunction(() => window.__gameTest); expect(JSON.stringify((await state()).opened.sort()) === kept, 'kept after a reload');
  await page.click('#btn-daily'); s = await state(); expect(s.mode === 'daily' && !s.over && (await board()).w === 8, 'daily'); await page.click('#btn-daily');
  await page.click('#btn-levels'); await page.click('.lvgrid [data-n="1"]'); s = await state(); expect(s.key === 1 && !s.over, 'level 1 again');
  await page.click('#btn-daily'); await page.click('#btn-hint'); await page.evaluate(() => window.scrollTo(0, 0));
};
