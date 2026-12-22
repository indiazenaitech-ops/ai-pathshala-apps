/* Interaction test for Hidden Picture (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const st = () => page.evaluate(() => window.__gameTest.state()), pic = () => page.evaluate(() => window.__gameTest.picture()), sel = (y, x) => `#board .x[data-y="${y}"][data-x="${x}"]`, tap = (y, x) => page.click(sel(y, x));
  const r = await page.evaluate(() => {
    const E = window.PictureEngine, bad = [];
    for (const [e, names, s] of window.PICTURES) {
      const p = s.split('/').map((l) => [...l].map((c) => c === '#' ? 1 : 0)), v = E.solve(E.clues(p));
      if (!v.ok || JSON.stringify(v.g.map((l) => l.map((c) => c === 1 ? 1 : 0))) !== JSON.stringify(p) || names.split('|').length !== 12) bad.push(e);
    }
    for (let k = 28; k < 120; k++) { const p = E.pattern(k), v = E.solve(E.clues(p)); if (!v.ok || JSON.stringify(p) !== JSON.stringify(E.pattern(k)) || !p.every((l) => l.includes(1))) bad.push(k); }
    /* hints alone finish a picture */
    const cl = E.clues(E.pattern(50)), g = cl.rows.map((l) => Array(10).fill(0)); for (let s; (s = E.step(g, cl));) s.cells.forEach(([y, x, c]) => { g[y][x] = c; }); if (!E.won(g, cl)) bad.push('hints');
    return { bad, runs: [E.runs([1, 1, 0, 1]), E.runs([0, 0])], f: E.forced([0, 0, 0, 0, 0], [4]), no: E.forced([1, 0, 1, 0, 0], [2]) };
  });
  expect(!r.bad.length, 'pictures that need guessing: ' + r.bad); expect(JSON.stringify(r.runs) === '[[2,1],[0]]' && r.f.join() === '0,1,1,1,0' && r.no === null, 'line rules');

  /* level 1 by hand: fill, wrong cell, check, undo, hint */
  let p = await pic(); expect((await st()).key === 1 && p.length === 5, 'opens level 1');
  await tap(0, 0); expect((await st()).g[0][0] === 1, 'filled'); await page.click('#btn-check'); expect((await page.$$('.x.bad')).length === 1 && (await page.textContent('#msg')) === t('wrong_n', { n: 1 }), 'mistake shown');
  await tap(0, 0); expect((await st()).g[0][0] === 0, 'second tap clears'); await page.click('#btn-cross'); await tap(0, 0); expect((await st()).g[0][0] === 2, 'marked empty'); await page.click('#btn-check'); expect((await page.textContent('#msg')) === t('ok_so_far'), 'no mistakes');
  await page.click('#btn-fill'); await page.click('#btn-hint'); expect((await page.$$('.x.new')).length > 0 && (await page.$$('.cl.now')).length === 1, 'hint'); const h = (await st()).hist; await page.click('#btn-undo'); expect((await st()).hist === h - 1, 'undo');
  /* one stroke fills a whole row and is one step */
  await page.click('#btn-restart'); const a = await (await page.$(sel(1, 0))).boundingBox(), b = await (await page.$(sel(1, 4))).boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 2); await page.mouse.up();
  let s = await st(); expect(s.g[1].join() === '1,1,1,1,1' && s.hist === 1, 'stroke: ' + s.g[1]);
  /* keyboard */
  await page.click('#btn-restart'); await page.focus('#board .x[tabindex="0"]'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('x'); s = await st(); expect(s.g[0].join() === '0,1,2,0,0', 'keys: ' + s.g[0]);
  /* solve it */
  await page.reload(); await page.waitForTimeout(500); expect((await st()).g[0].join() === '0,1,2,0,0', 'kept after reload');
  const solve = async () => { p = await pic(); for (let y = 0; y < p.length; y++) for (let x = 0; x < p.length; x++) if (p[y][x] && (await st()).g[y][x] !== 1) await tap(y, x); };
  await solve(); s = await st(); expect(s.over && s.max === 2 && await page.isVisible('#done') && (await page.textContent('#done-pic')).startsWith('❤️'), 'solved'); await page.click('#btn-next'); expect((await st()).key === 2, 'level 2');
  await page.click('#btn-levels'); expect(await page.isDisabled('.lvgrid [data-n="3"]'), 'level 3 locked'); await page.click('.lvgrid [data-n="2"]');
  /* the daily puzzle */
  await page.click('#btn-daily'); s = await st(); expect(s.mode === 'daily' && s.g.length === 10, 'daily'); await page.click('#btn-hint'); await solve(); s = await st(); expect(s.over && (await page.textContent('#streak')) === t('streak_n', { n: 1 }), 'daily solved');
  await page.click('#btn-next'); expect((await st()).key === 2, 'back to the levels'); await page.click('#btn-daily'); await page.click('#btn-restart'); for (let i = 0; i < 3; i++) await page.click('#btn-hint');
};
