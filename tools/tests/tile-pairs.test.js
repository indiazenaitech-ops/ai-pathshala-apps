/* Interaction test for Tile Pairs (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t, log }) {
  const G = (n) => page.evaluate((n) => window.__gameTest[n](), n), st = () => G('state'), tap = (i) => page.click(`#board [data-i="${i}"]`), msg = async () => (await page.textContent('#msg')).trim();
  /* every board can be solved with legal moves and is the same each time */
  const r = await page.evaluate(() => {
    const E = window.TileEngine, bad = []; let slow = 0;
    const run = (id, f) => { const t0 = performance.now(), p = f(), here = p.P.map(() => true), n = {}; if (JSON.stringify(p.on) !== JSON.stringify(f().on)) bad.push('differs ' + id); p.on.forEach((v) => { n[v] = (n[v] || 0) + 1; }); if (Object.values(n).some((c) => c % 2)) bad.push('odd ' + id);
      const w = E.solve(p.K, here, p.on); if (!w) return bad.push('no way ' + id); w.forEach(([a, b]) => { if (!E.isFree(p.K, here, a) || !E.isFree(p.K, here, b) || p.on[a] !== p.on[b]) bad.push('illegal ' + id); here[a] = here[b] = false; }); if (here.some(Boolean)) bad.push('left ' + id); slow = Math.max(slow, performance.now() - t0); };
    for (let n = 1; n <= 150; n++) { run(n, () => E.level(n, 24)); run('d' + n, () => E.daily(20800 + n, 24)); }
    /* a tile under its twin can never go; three in a row: the middle one is blocked */
    const K = E.links([[0, 0, 0], [0, 0, 1]]), R = E.links([[0, 0, 0], [2, 0, 0], [4, 0, 0]]);
    return { bad, slow: Math.round(slow), dead: E.open(K, [true, true], [1, 1]), mid: [0, 1, 2].map((i) => E.isFree(R, [true, true, true], i)).join(), fine: E.open(R, [true, false, true], [1, 1, 1]) };
  });
  expect(!r.bad.length, 'boards: ' + r.bad.slice(0, 5)); expect(r.dead === false && r.fine === true && r.mid === 'true,false,true', 'rules: ' + JSON.stringify(r)); log('slowest board ' + r.slow + ' ms');
  let s = await st(); expect(s.key === 1 && s.left === 20 && (await page.textContent('#left')) === t('left_n', { n: 20 }), 'level 1');
  /* a blocked tile is refused, two different free tiles only move the choice */
  await page.evaluate((i) => document.querySelector(`#board [data-i="${i}"]`).click(), await G('blocked')); expect((await msg()) === t('blocked') && (await st()).sel === -1, 'blocked tile refused');
  const p = (await G('plan'))[0]; await tap(p[0]); expect((await st()).sel === p[0] && (await page.getAttribute(`#board [data-i="${p[0]}"]`, 'aria-pressed')) === 'true', 'chosen'); await tap(p[0]); expect((await st()).sel === -1, 'choice taken back');
  await tap(p[0]); await tap(p[1]); s = await st(); expect(s.left === 18 && s.hist === 1, 'pair gone'); await page.click('#btn-undo'); expect((await st()).left === 20, 'undo');
  await page.click('#btn-hint'); expect((await page.$$('.tl.hint')).length === 2, 'hint shows a pair');
  await page.click('#btn-mix'); s = await st(); expect(s.left === 20 && s.note === 'mixed' && (await G('plan')), 'mixed and still solvable');
  const solve = async () => { for (let n = 0; n < 40; n++) { const w = await G('plan'); if (!w || !w.length) break; await tap(w[0][0]); await tap(w[0][1]); } };
  /* half way, reload, then finish with the keyboard */
  for (let i = 0; i < 3; i++) { const w = (await G('plan'))[0]; await tap(w[0]); await tap(w[1]); } await page.reload(); await page.waitForTimeout(500); expect((await st()).left === 14, 'game kept after reload');
  let w = (await G('plan'))[0]; await page.focus(`#board [data-i="${w[0]}"]`); await page.keyboard.press('Enter'); expect(await page.evaluate(() => document.activeElement.dataset.i) === String(w[0]), 'focus stays on the tile'); await page.focus(`#board [data-i="${w[1]}"]`); await page.keyboard.press('Enter'); expect((await st()).left === 12 && await page.evaluate(() => document.activeElement.classList.contains('tl')), 'keyboard');
  await solve(); s = await st(); expect(s.over && s.max === 2 && await page.isVisible('#done') && !(await page.isVisible('#board')), 'level 1 finished');
  await page.click('#btn-next'); expect((await st()).key === 2, 'level 2');
  await page.click('#btn-levels'); expect(await page.isDisabled('.lvgrid [data-n="3"]'), 'level 3 locked'); await page.click('.lvgrid [data-n="2"]');
  await page.click('#btn-daily'); s = await st(); expect(s.mode === 'daily', 'daily'); await solve(); s = await st(); expect(s.over && (await page.textContent('#pairs')) === t('streak_n', { n: 1 }), 'daily solved'); await page.click('#btn-next'); expect((await st()).key === 2, 'back to the levels');
};
