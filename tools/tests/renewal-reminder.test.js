/* Interaction test for Renewal Reminder (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  /* date rules */
  const r = await page.evaluate(() => {
    const E = window.RenewalEngine, d = E.day, it = (o) => Object.assign({ id: 'a', name: 'A', kind: 'sub', cyc: 'm', amt: 100, lead: 3, note: '' }, o);
    const M = E.months([it({ date: '2026-12-25' }), it({ date: '2027-02-01', cyc: 'y', amt: 999 })], d('2026-12-22')).map((m) => m.v);
    return { eom: [1, 2, 3].map((k) => E.nth(it({ date: '2027-01-31' }), k)), leap: E.nth(it({ date: '2024-02-29', cyc: 'y' }), 1), roll: E.rolled(it({ date: '2026-11-20' }), d('2026-12-22')), today: E.rolled(it({ date: '2026-12-22' }), d('2026-12-22')), M };
  });
  expect(r.eom.join() === '2027-02-28,2027-03-31,2027-04-30', 'month ends: ' + r.eom);
  expect(r.leap === '2025-02-28', 'leap day: ' + r.leap);
  expect(r.roll === '2027-01-20' || r.roll === '2026-12-20' ? r.roll === '2027-01-20' : false, 'rolls past today: ' + r.roll);
  expect(r.M.reduce((a, b) => a + b, 0) === 12 * 100 + 999 && r.M[2] === 1099, 'month totals: ' + r.M);

  const at = (n) => page.evaluate((n) => { const d = window.RenewalEngine.now0(); d.setDate(d.getDate() + n); return window.RenewalEngine.iso(d); }, n);
  const add = async (kind, name, days, amt, note) => {
    await page.click(`[data-new="${kind}"]`); await page.fill('#f-name', name); await page.fill('#f-date', await at(days));
    if (amt) await page.fill('#f-amt', String(amt)); if (note) await page.fill('#f-note', note); await page.click('#btn-save');
  };
  /* validation */
  await page.click('[data-new="trial"]'); await page.click('#btn-save');
  expect((await page.textContent('#err')).trim() === t('err_name'), 'asks for a name');
  await page.fill('#f-name', 'X'); await page.click('#btn-save'); expect((await page.textContent('#err')).trim() === t('err_date'), 'asks for a date');
  await page.click('#btn-cancel');
  /* add three items; user text is never read as HTML */
  await add('trial', '<b>Design</b> app', 2, 499, 'Cancel; in Settings, Billing');
  await add('sub', 'Music', 0, 199);
  await add('warranty', 'Fridge', 200);
  expect((await page.$$('#list li')).length === 3, 'three items in the list');
  expect((await page.textContent('#next h3')) === 'Music' && (await page.textContent('#next .when')) === t('today'), 'nearest date comes first');
  expect((await page.textContent('#list li:nth-child(2) h3')) === '<b>Design</b> app', 'name shown as plain text');
  const sums = await page.textContent('#sums'); expect(sums.includes('2,388') && sums.includes('5,988'), 'yearly totals: ' + sums);
  /* calendar file */
  const ics = await page.evaluate(() => window.__appTest.ics());
  expect((ics.match(/BEGIN:VEVENT/g) || []).length === 3 && (ics.match(/RRULE:FREQ=MONTHLY/g) || []).length === 2 && ics.includes('Cancel\\; in Settings\\, Billing') && ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75), 'calendar file is well formed');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-ics')]); expect(dl.suggestedFilename() === 'renewals.ics', 'file name');
  expect((await page.getAttribute('#next a', 'href')).startsWith('https://calendar.google.com/calendar/render?'), 'calendar link');
  /* renewed: moves to the next month; cancelled, undo, deleted */
  await page.click('#next [data-act="kept"]');
  let it = (await page.evaluate(() => window.__appTest.items())).find((i) => i.name === 'Music'); expect(it.date > await at(27), 'renewed to next month: ' + it.date);
  await page.click('#list li:nth-child(1) [data-act="done"]'); expect((await page.$$('#list li')).length === 2, 'cancelled item leaves the list');
  await page.click('#btn-undo'); expect((await page.$$('#list li')).length === 3, 'undo brings it back');
  await page.click('#list li:nth-child(1) [data-act="edit"]'); await page.fill('#f-amt', '-5'); await page.click('#btn-save'); expect((await page.textContent('#err')).trim() === t('err_price'), 'negative price refused');
  await page.fill('#f-amt', '299'); await page.click('#btn-save');
  it = (await page.evaluate(() => window.__appTest.items())).find((i) => i.kind === 'trial'); expect(it.amt === 299, 'edit saved');
  await page.fill('#q', 'fri'); expect((await page.$$('#list li')).length === 1, 'search'); await page.fill('#q', '');
  await page.reload(); await page.waitForTimeout(600); expect((await page.$$('#list li')).length === 3, 'list kept after reload');
};
