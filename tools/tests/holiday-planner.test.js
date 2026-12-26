/* Interaction test for Holiday & Leave Planner 2027 (run by tools/verify.js in en and hi). The clock is set to December 2026, before the year begins. */
module.exports = async function ({ page, expect, t }) {
  await page.clock.setFixedTime(new Date('2026-12-23T10:00:00')); await page.reload(); await page.waitForFunction(() => window.__appTest);
  const T = (f, a) => page.evaluate(f, a), text = async (s) => (await page.textContent(s)).trim(), plan = () => T(() => window.__appTest.plan().map((c) => [window.HOLI.iso(c.a), window.HOLI.iso(c.b), c.leave.map((n) => window.HOLI.iso(n)).join()])), n = async (s) => (await page.$$(s)).length;
  expect((await n('#gaz input:checked')) === 17 && (await n('#res input')) === 32 && (await n('#res input:checked')) === 0 && (await n('.mon')) === 12, 'official list ticked');

  /* five-day week, 3 leave days: Ram Navami + Mahavir Jayanti = 5 days for one leave on Friday 16 April */
  await page.fill('#leave', '3'); let p = await plan(); expect(p.length === 3 && p[0].join('|') === '2027-04-15|2027-04-19|2027-04-16' && (await text('#used')) === t('used', { n: 3, m: 3, t: 13 }), 'best three days'); expect((await n('#plan li')) === 3 && (await text('#plan li .pill')) === t('days_n', { n: 5 }) && (await n('#free li')) === 4, 'shown'); expect((await n('#year .l')) === 3 && (await n('#year .h')) === 16, 'year');
  await page.selectOption('#min', '9'); p = await plan(); expect(p.length === 1 && p[0][0] === '2027-05-15' && p[0][1] === '2027-05-23' && p[0][2].split(',').length === 3, 'nine days for three'); await page.fill('#leave', '0'); expect((await plan()).length === 0 && await page.isVisible('#none-b'), 'no leave, no plan'); await page.fill('#leave', '3'); await page.selectOption('#min', '4');

  /* six-day week: no long weekend by itself; a holiday that is not given changes the plan */
  await page.selectOption('#w', '1'); await T(() => EDU.pane.reveal('#none-f')); expect((await n('#free li')) === 0 && await page.isVisible('#none-f'), 'only Sundays off'); await page.selectOption('#w', '2'); await page.uncheck('[data-h="ram"]'); p = await plan(); expect(!p.some((x) => x[0] === '2027-04-15') && (await n('#year .h')) === 15, 'Ram Navami not given');
  await page.click('#more summary'); await page.check('[data-h="rakh"]'); expect((await n('#year .h')) === 16, 'Raksha Bandhan given');

  /* own holiday, wrong date, delete, calendar file, paper, reload */
  await page.click('#add button'); expect((await text('#err')) === t('err_name'), 'name needed'); await page.fill('#n-name', 'Town fair <b>'); await page.fill('#n-date', '2028-01-05'); await page.click('#add button'); expect((await text('#err')) === t('err_date'), 'only 2027'); await page.fill('#n-date', '2027-07-09'); await page.click('#add button'); expect((await text('#own b')) === 'Town fair <b>' && (await n('#free li')) === 5 && !await page.isVisible('#err'), 'own holiday');
  const ics = await T(() => window.__appTest.ics()); expect(ics.split('BEGIN:VEVENT').length === 1 + 18 + 3 && ics.includes('SUMMARY:Town fair <b>') && ics.includes('DTSTART;VALUE=DATE:20270817'), 'calendar file'); expect(decodeURIComponent((await page.getAttribute('#btn-wa', 'href')).split('text=')[1]).includes(t('best_h')), 'message');
  await T(() => dispatchEvent(new Event('beforeprint'))); expect((await n('#paper .mon')) === 12 && (await text('#paper')).includes('Town fair <b>'), 'paper');
  await page.reload(); await page.waitForFunction(() => window.__appTest); expect((await n('#own b')) === 1 && (await page.inputValue('#leave')) === '3' && !await page.isChecked('[data-h="ram"]'), 'kept'); await page.click('#own button'); expect((await n('#own b')) === 0 && (await n('#free li')) === 4 - 0, 'removed');
};
