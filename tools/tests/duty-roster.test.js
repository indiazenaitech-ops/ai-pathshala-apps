/* Interaction test for Duty Roster Maker (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const st = () => page.evaluate(() => window.__appTest.state()), text = async (s) => (await page.textContent(s)).trim();
  /* the sharing itself: every size of team, all rules kept */
  const r = await page.evaluate(() => {
    const E = window.RosterEngine, bad = [], P = (n, off = -2) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, off }));
    for (const [n, need, days] of [[4, [1, 1, 1], 28], [5, [1, 1, 1], 14], [12, [3, 2, 2], 28], [3, [1, 1], 7], [30, [9, 8, 8], 28]]) for (const week of [true, false]) for (let s = 1; s < 5; s++) {
      const p = P(n), o = { need, rest: true, multi: false, week }, R = E.make(p, o, days, s, {}, s), ids = p.map((x) => x.id), c = ids.map((i) => E.count(R, i, need.length)), all = c.map((x) => x.all), k = [n, week, s].join();
      if (E.gaps(R, ids, need).length) bad.push('gap ' + k); if (E.clashes(R, ids, o).length) bad.push('clash ' + k); if (Math.max(...all) - Math.min(...all) > 2) bad.push('unfair ' + k + ' ' + all);
      ids.forEach((i) => { if (R.grid[i].filter((x) => x === 'W').length !== days / 7) bad.push('offs ' + k); if (R.grid[i].some((x) => x.length > 1)) bad.push('two ' + k); });
    }
    const few = E.make(P(2), { need: [1, 1, 1], rest: true, week: true }, 7, 1, {}, 1), h = E.make(P(3, -1), { need: [1, 1, 1, 1], multi: true }, 7, 1, {}, 1);
    return { bad, few: E.gaps(few, ['p0', 'p1'], [1, 1, 1]).reduce((a, x) => a + x.n, 0), home: ['p0', 'p1', 'p2'].map((i) => E.count(h, i, 4).all).sort().join() };
  });
  expect(!r.bad.length, 'fair rosters: ' + r.bad.slice(0, 5)); expect(r.few === 9, 'two people cannot do it all: ' + r.few); expect(r.home === '10,9,9' || r.home === '9,9,10', 'chores shared: ' + r.home);

  expect(await page.isHidden('#result'), 'starts without a roster'); await page.click('#btn-make'); expect((await text('#m-err')) === t('err_people'), 'asks for people');
  await page.fill('#f-names', 'Asha, Ravi,  <b>Imran</b> ,, Meena'); await page.click('#p-form .btn'); let s = await st(); expect(s.people.length === 4 && s.people[2].name === '<b>Imran</b>', 'many names at once'); expect(await page.isHidden('#btn-ex'), 'example gone');
  await page.selectOption('#people [data-off]', '0'); await page.click('#btn-make'); s = await st(); const id = s.people.map((p) => p.id);
  expect(await page.isVisible('#result') && s.roster.n === 14 && s.roster.grid[id[0]].filter((c) => c === 'W').length === 2 && await page.isHidden('#gap') && await page.isHidden('#clash'), 'a roster for 14 days, no gaps');
  s.roster.grid[id[0]].forEach((c, d) => expect((c === 'W') === ((s.roster.dow + d) % 7 === 0), 'Sunday off'));
  expect((await page.$$('#weeks table')).length === 2 && await page.isVisible('#today'), 'two weeks and today');
  /* someone is away: a gap appears, and only that gap is filled */
  const pid = id.find((i) => /[0-5]/.test(s.roster.grid[i][3])), cell = `#weeks [data-p="${pid}"][data-day="3"]`; await page.click(cell); await page.click('.pick .btn:last-child');
  expect(await page.isVisible('#gap') && (await text('#gap-t')) === t('gap_n', { n: 1 }) && await page.evaluate((c) => document.activeElement === document.querySelector(c), cell), 'gap shown, focus back');
  await page.click('#btn-fill'); let a = await st(); const diff = (x, y) => id.reduce((n, i) => n + x.roster.grid[i].filter((c, d) => c !== y.roster.grid[i][d]).length, 0);
  expect(a.roster.grid[pid][3] === 'L' && diff(a, s) <= 2, 'only the gap changes: ' + diff(a, s)); const free = id.filter((i) => s.roster.grid[i][3] === '').length; expect(free ? await page.isHidden('#gap') || await page.isVisible('#gap-no') : await page.isVisible('#gap-no'), 'filled, or says that nobody is free');
  /* leave stays when the roster is made again; undo brings the old one back */
  await page.click('#btn-make'); let b = await st(); expect(b.roster.grid[pid][3] === 'L', 'leave kept'); await page.click('#btn-undo'); expect(diff(await st(), a) === 0, 'undo');
  /* a change by hand that breaks the rest rule is pointed out */
  await page.click(`#weeks [data-p="${id[1]}"][data-day="4"]`); await page.click('.pick .btn:nth-child(3)'); await page.click(`#weeks [data-p="${id[1]}"][data-day="5"]`); await page.click('.pick .btn:nth-child(1)'); expect(await page.isVisible('#clash') && (await text('#clash')).includes('Ravi'), 'morning after night is pointed out');
  await page.click('#btn-more'); b = await st(); expect(b.roster.n === 21 && Object.values(b.roster.grid).every((g) => g.length === 21), '7 more days'); for (let i = 0; i < 6; i++) await page.click('#btn-more'); b = await st(); expect(b.roster.n === 56 && b.roster.start > s.roster.start, 'old weeks leave: ' + b.roster.n + ' ' + b.roster.start);
  /* message for all and for one person */
  let m = await page.evaluate(() => window.__appTest.message()); expect(m.includes(t('s3') + ': ') && m.includes('Ravi'), 'message'); await page.selectOption('#f-who', id[3]); m = await page.evaluate(() => window.__appTest.message()); expect(m.includes('Meena') && !m.includes('Ravi') && m.split('\n').length === 57, 'one person');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-csv')]); expect(/^duty-roster-.*\.csv$/.test(dl.suggestedFilename()), 'csv');
  await page.evaluate(() => { window.print = () => {}; }); await page.click('#btn-print'); expect((await page.$$('#sheet table')).length === 4 && (await page.$$('#sheet button')).length === 0, 'print sheet');
  /* duties: rename, remove, own number; people: remove and undo */
  await page.fill('#duties [data-d="1"]', 'Gate 2'); await page.fill('#duties [data-need="1"]', '99'); await page.press('#duties [data-need="1"]', 'Tab'); b = await st(); expect(b.duties[1].name === 'Gate 2' && b.duties[1].need === 20, 'duty changed'); expect(await page.isVisible('#gap'), 'more needed, so a gap');
  await page.click('#duties [data-rm="0"]'); b = await st(); expect(b.duties.length === 2 && Object.values(b.roster.grid).flat().every((c) => !c.includes('2')), 'duty removed'); await page.click(`#people [data-del="${id[2]}"]`); expect((await st()).people.length === 3 && !(await text('#weeks')).includes('Imran'), 'person removed'); await page.click('#btn-undo'); expect((await st()).people.length === 4 && (await text('#weeks')).includes('<b>Imran</b>'), 'person back');
  /* chores at home: more than one a day */
  await page.click('[data-set="home"]'); expect(await page.isHidden('#result') && (await page.inputValue('#duties [data-d="0"]')) === t('h1'), 'chores'); await page.selectOption('#f-len', '7'); await page.click('#btn-make'); b = await st(); expect(b.multi && b.roster.n === 7 && await page.isHidden('#gap') && Object.values(b.roster.grid).flat().some((c) => c.length > 1 || /\d/.test(c)), 'chores shared');
  await page.reload(); await page.waitForTimeout(400); expect(await page.isVisible('#result') && JSON.stringify((await st()).roster.grid) === JSON.stringify(b.roster.grid), 'kept after reload');
};
