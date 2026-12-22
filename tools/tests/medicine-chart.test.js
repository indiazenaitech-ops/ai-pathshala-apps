/* Interaction test for Medicine Chart & Tracker (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  /* rules */
  const r = await page.evaluate(() => {
    const E = window.MedEngine, m = (o) => Object.assign({ id: 'a', name: 'A', who: '', qty: 1, form: 'tab', food: 'any', slots: [0, 3], days: [], from: '2026-12-01', until: '', stock: null, note: '' }, o);
    const w = m({ id: 'b', name: 'B, forte', days: [1, 4], slots: [0], until: '2026-12-31' });
    return {
      due: [E.due(w, '2026-12-21'), E.due(w, '2026-12-22'), E.due(w, '2026-12-24'), E.due(w, '2027-01-04'), E.due(m({}), '2026-11-30')], order: E.doses([m({}), w], '2026-12-21').map((d) => d.key).join(),
      left: [E.daysLeft(m({ stock: 10 })), E.daysLeft(m({ stock: 9, qty: 0.5 })), E.daysLeft(m({ stock: 4, slots: [0], days: [1, 4] })), E.daysLeft(m({ stock: -1 })), E.daysLeft(m({}))], dst: E.plus('2026-03-28', 2),
      ics: E.calendar([m({}), m({ id: 'c', name: 'C' }), w, m({ id: 'd', until: '2026-12-05' })], ['08:00', '14:00', '18:00', '21:30'], '2026-12-22', (x) => x.name + ': 1', (s) => 'slot' + s, '20261222T000000Z')
    };
  });
  expect(r.due.join() === 'true,false,true,false,false', 'due days: ' + r.due); expect(r.order === 'a:0,b:0,a:3', 'order of the day: ' + r.order);
  expect(r.left.join() === '5,9,14,0,', 'days of stock: ' + r.left); expect(r.dst === '2026-03-30', 'date steps');
  const ev = r.ics.split('BEGIN:VEVENT').slice(1);
  expect(ev.length === 3 && ev[0].includes('DTSTART:20261222T080000') && ev[0].includes('SUMMARY:slot0: A\\, C') && ev[1].includes('T213000'), 'same time is one reminder, finished medicine is left out: ' + ev.length);
  expect(ev[2].includes('DTSTART:20261224T080000') && ev[2].includes('RRULE:FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=20261231T235959') && ev[2].includes('B\\, forte'), 'weekly reminder'); expect(r.ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75), 'line length');

  /* the page */
  const err = async () => (await page.textContent('#err')).trim();
  await page.click('#form .btn-primary'); expect(await err() === t('err_name'), 'asks for a name');
  await page.fill('#f-name', '<b>Red</b> tablet'); await page.click('#form .btn-primary'); expect(await err() === t('err_when'), 'asks for a time');
  await page.check('#p-slots input[value="0"]'); await page.check('#p-slots input[value="3"]'); await page.fill('#f-qty', '0'); await page.click('#form .btn-primary'); expect(await err() === t('err_qty'), 'asks for the amount');
  await page.fill('#f-qty', '1'); await page.fill('#f-who', 'Maa'); await page.fill('#f-stock', '12'); await page.selectOption('#f-food', 'after'); await page.click('#form .btn-primary');
  expect((await page.$$('#doses .dose')).length === 2 && (await page.textContent('#doses .dose b')) === '<b>Red</b> tablet', 'two doses today, name shown as text');
  expect((await page.textContent('#list')).includes(t('days_left', { n: 6 })), 'stock for 6 days'); expect((await page.inputValue('#f-who')) === 'Maa', 'the person is kept for the next medicine');
  await page.click('#doses .dose'); expect((await page.textContent('#count')).trim() === t('taken_n', { a: 1, b: 2 }), 'one of two taken'); expect((await page.textContent('#list')).includes(t('low', { n: 5 })), 'stock goes down, warns at 5 days');
  await page.click('#doses .dose'); expect((await page.evaluate(() => window.__appTest.list()[0].stock)) === 12, 'taking the tick back restores the stock'); await page.click('#doses .dose');
  /* second person, printed chart */
  await page.fill('#f-name', 'Syrup'); await page.fill('#f-who', 'Papa'); await page.fill('#f-qty', '5'); await page.selectOption('#f-form', 'ml'); await page.check('#p-slots input[value="1"]'); await page.click('#form .btn-primary');
  await page.emulateMedia({ media: 'print' }); expect((await page.$$('#sheet section')).length === 2 && await page.isVisible('#sheet table') && !(await page.isVisible('#form')), 'print shows only the charts, one page for each person'); await page.emulateMedia({ media: null });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-ics')]); expect(dl.suggestedFilename() === 'medicines.ics', 'calendar file');
  /* edit, delete, undo, reload */
  await page.click('#list li:nth-child(2) [data-act="edit"]'); expect((await page.inputValue('#f-qty')) === '5', 'edit fills the form'); await page.fill('#f-qty', '7.5'); await page.click('#form .btn-primary'); expect((await page.textContent('#list li:nth-child(2)')).includes('7.5'), 'edit saved');
  await page.click('#list li:nth-child(2) [data-act="del"]'); expect((await page.$$('#list li')).length === 1, 'deleted'); await page.click('#btn-undo'); expect((await page.$$('#list li')).length === 2, 'undo');
  await page.reload(); await page.waitForTimeout(600); expect((await page.$$('#list li')).length === 2 && (await page.$$('#doses .dose[aria-pressed="true"]')).length === 1, 'list and ticks kept after reload');
};
