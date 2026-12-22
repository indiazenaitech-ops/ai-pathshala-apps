/* Interaction test for Habit Tracker (run by tools/verify.js in en and hi). */
const fs = require('fs'), os = require('os'), path = require('path');
module.exports = async function ({ page, expect, t }) {
  const st = () => page.evaluate(() => window.__appTest.state()), text = async (s) => (await page.textContent(s)).trim();
  const r = await page.evaluate(() => {
    const E = window.HabitEngine, L = (...d) => Object.fromEntries(d.map((x) => ['2026-12-' + String(x).padStart(2, '0'), 1])), T = E.num('2026-12-22'); /* a Tuesday; Mondays: 7, 14, 21 */
    const s = (l, g) => { const x = E.stats(l, g, T); return [x.streak, x.best, x.total, x.week].join(); };
    return { mon: E.str(E.monday(T)), same: E.str(E.monday(E.num('2026-12-21'))), sun: E.str(E.monday(E.num('2026-12-20'))), a: s(L(20, 21, 22), 7), b: s(L(1, 2, 3, 4, 20, 21), 7), c: s(L(1, 2, 20), 7), none: s({}, 7), w: s(L(7, 8, 14, 20, 21), 2), w1: s(L(7, 8, 14), 2), w2: s(L(1, 2, 7, 9, 15, 16, 21, 22), 2), year: E.stats({ '2026-12-31': 1, '2027-01-01': 1 }, 7, E.num('2027-01-01')).streak };
  });
  expect(r.mon === '2026-12-21' && r.same === '2026-12-21' && r.sun === '2026-12-14', 'weeks start on Monday: ' + JSON.stringify(r));
  expect(r.a === '3,3,3,2' && r.b === '2,4,6,1' && r.c === '0,2,3,0' && r.none === '0,0,0,0' && r.year === 2, 'days in a row: ' + JSON.stringify(r)); expect(r.w === '2,2,5,1' && r.w1 === '0,1,3,0' && r.w2 === '4,4,8,2', 'weeks in a row: ' + JSON.stringify(r));

  expect(await page.isVisible('#empty') && await page.isDisabled('#btn-print'), 'starts empty');
  await page.click('#btn-save'); expect((await text('#err')) === t('err_name'), 'asks for a name');
  await page.click('#ideas .btn'); let s = await st(); expect(s.H.length === 1 && s.H[0].name === t('i1') && (await page.$$('#ideas .btn')).length === 7, 'idea added');
  await page.fill('#f-name', '<b>Yoga</b>'); await page.selectOption('#f-goal', '3'); await page.click('#icons .btn:nth-child(9)'); await page.click('#btn-save'); s = await st(); expect(s.H[1].goal === 3 && s.H[1].icon === '🧘' && (await text('#list')).includes('<b>Yoga</b>'), 'own habit');
  /* tick today, take back, tick again; both = all done */
  const day = (h, n) => `#list [data-h="${s.H[h].id}"][data-n="${n}"]`;
  await page.click(day(0, s.today)); expect((await text('#list .hb')).includes(t('row_d', { n: 1 })) && (await text('#today')) === t('today_n', { n: 1, m: 2 }), 'ticked'); await page.click(day(0, s.today)); expect((await text('#list .hb')).includes(t('row_d', { n: 0 })), 'taken back');
  await page.click(day(0, s.today)); expect(await page.evaluate(() => document.activeElement.classList.contains('d')), 'focus stays'); await page.click(day(1, s.today)); expect((await text('#today')).includes(t('all_done')), 'all done');
  /* last week: a whole week of 7 joins the streak only when nothing is missing */
  await page.click('#btn-prev'); for (let i = 0; i < 7; i++) await page.click(day(0, s.week - 7 + i)); expect((await text('#list .hb')).includes(t('best_n', { n: s.today === s.week ? 8 : 7 })), 'last week ticked: ' + await text('#list .hb')); await page.click('#btn-now');
  for (let n = s.week; n < s.today; n++) await page.click(day(0, n)); expect((await text('#list .hb')).includes(t('row_d', { n: 8 + s.today - s.week })), 'joined streak');
  expect(await page.isDisabled('#btn-next') && (s.today === s.week + 6 || await page.isDisabled(day(0, s.today + 1))), 'no ticks in the future');
  /* change, delete, undo */
  await page.click(`#list [data-edit="${s.H[1].id}"]`); await page.fill('#f-name', 'Yoga'); await page.selectOption('#f-goal', '1'); await page.click('#btn-save'); s = await st(); expect(s.H[1].name === 'Yoga' && s.H[1].goal === 1 && Object.keys(s.H[1].log).length === 1, 'changed, ticks kept');
  /* backup, delete, restore */
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-backup')]), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'habit-')), f = path.join(dir, 'b.json'), bad = path.join(dir, 'x.json'); await dl.saveAs(f); fs.writeFileSync(bad, '{"habits":[{"name":"x"}]}');
  await page.click(`#list [data-edit="${s.H[1].id}"]`); await page.click('#btn-del'); expect((await st()).H.length === 1 && await page.isVisible('#undo'), 'deleted'); await page.click('#btn-undo'); expect((await st()).H.length === 2, 'undo');
  await page.click(`#list [data-edit="${s.H[1].id}"]`); await page.click('#btn-del'); await page.setInputFiles('#file', bad); await page.waitForTimeout(150); expect((await st()).H.length === 1, 'a file of another kind is refused');
  await page.setInputFiles('#file', f); await page.waitForTimeout(250); const b = await st(); expect(b.H.length === 2 && b.H[1].name === 'Yoga' && Object.keys(b.H[1].log).length === 1 && JSON.stringify(b.H[0].log) === JSON.stringify(s.H[0].log), 'backup opened'); fs.rmSync(dir, { recursive: true });
  await page.reload(); await page.waitForTimeout(400); expect((await st()).H.length === 2, 'kept after reload');
  await page.evaluate(() => { window.print = () => {}; }); await page.click('#btn-print'); expect((await page.$$('#sheet tbody tr')).length === 2 && (await page.$$('#sheet thead th')).length >= 29, 'month sheet');
};
