/* Interaction test for Mileage & Vehicle Log (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  /* maths, worked out by hand */
  const r = await page.evaluate(() => {
    const E = window.VehicleEngine, f = (date, odo, qty, amt, full = true) => ({ id: date + odo, type: 'fuel', date, odo, qty, amt, full });
    const L = [f('2026-01-01', 1000, 5, 500), f('2026-01-10', 1200, 2, 200, false), f('2026-01-20', 1400, 6, 600), f('2026-02-10', 1700, 5, 0), { id: 's', type: 'service', date: '2026-01-15', odo: 1300, qty: 0, amt: 900 }, { id: 'o', type: 'other', date: '2025-01-01', odo: null, qty: 0, amt: 50 }];
    return { S: E.summary(L, 500, '2026-02-15'), late: E.summary(L, 300, '2026-02-15').left, r1: E.range(L, '2026-01-12'), r2: E.range(L, '2026-03-01'), top: E.tanks([f('2026-01-01', 100, 5, 1), f('2026-01-05', 300, 4, 1), f('2026-01-05', 300, 1, 1)]).map((x) => x.avg), one: E.summary([L[0]], 0, '2026-02-15') };
  });
  expect(r.S.tanks.length === 2 && near(r.S.tanks[0].avg, 400 / 8) && near(r.S.tanks[1].avg, 60), 'part fill counts in the next full tank');
  expect(near(r.S.avg, 700 / 13) && r.S.best === 60 && r.S.last === 60, 'average is total km by total fuel: ' + r.S.avg);
  expect(near(r.S.perKm, 2), 'cost per km uses only tanks with a price: ' + r.S.perKm);
  expect(r.S.month === 0 && r.S.year === 2200, 'month and year cost: ' + r.S.month + ' ' + r.S.year);
  expect(r.S.left === 100 && r.late === -100 && r.S.dist === 700, 'service distance');
  expect(r.r1.join() === '1200,1300' && r.r2.join() === '1700,999999', 'allowed readings: ' + r.r1 + ' / ' + r.r2);
  expect(r.top.length === 1 && near(r.top[0], 40), 'top-up at the same reading joins that tank: ' + r.top); expect(r.one.avg === null && r.one.left === null, 'one fill gives no mileage');

  /* the page */
  const day = (n) => page.evaluate((n) => { const d = new Date(); d.setDate(d.getDate() + n); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); }, n);
  const add = async (type, d, odo, qty, amt, full = true) => {
    await page.selectOption('#f-type', type); await page.fill('#f-date', await day(d)); await page.fill('#f-odo', String(odo)); if (type === 'fuel') { await page.fill('#f-qty', String(qty)); await page.setChecked('#f-full', full); } await page.fill('#f-amt', String(amt)); await page.click('#btn-save');
  };
  await page.click('#v-form .btn-primary'); expect((await page.textContent('#v-err')).trim() === t('err_vname'), 'asks for a vehicle name');
  await page.fill('#v-name', '<i>Scooter</i>'); await page.click('#v-form .btn-primary'); expect(await page.isVisible('#form') && (await page.textContent('#v-sel option')) === '<i>Scooter</i>', 'vehicle added');
  await page.click('#btn-save'); expect((await page.textContent('#err')).trim() === t('err_odo'), 'asks for the reading');
  await add('fuel', -20, 1000, 5, 500); expect((await page.textContent('#nums')).includes(t('need_two')), 'one fill: explains');
  await add('fuel', -10, 1250, 5, 525); expect((await page.textContent('#nums .main b')).startsWith('50 '), 'mileage 50');
  await add('fuel', -5, 1100, 5, 525); expect((await page.textContent('#err')).includes('1,250'), 'a lower reading later is refused'); await page.fill('#f-odo', '1490'); await page.click('#btn-save');
  expect((await page.textContent('#nums .main b')).startsWith('49 ') && (await page.$$('#bars .mrow')).length === 2, 'average 49, two bars');
  await add('service', -4, 1500, 0, 800); expect((await page.textContent('#svc')).trim() === t('svc_left', { n: '3,000' }), 'service due');
  await page.fill('#f-every', '0'); await page.press('#f-every', 'Tab'); expect((await page.textContent('#svc')).trim() === t('svc_none'), 'no interval, no service message');
  /* edit, delete, undo, reload */
  await page.click('#list li:nth-child(1) [data-act="edit"]'); await page.fill('#f-amt', '850.5'); await page.click('#btn-save'); expect((await page.textContent('#list li:nth-child(1)')).includes('850.5'), 'edit saved');
  await page.click('#list li:nth-child(1) [data-act="del"]'); expect((await page.$$('#list li')).length === 3, 'deleted'); await page.click('#btn-undo'); expect((await page.$$('#list li')).length === 4, 'undo');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-csv')]); expect(dl.suggestedFilename() === 'vehicle-log.csv', 'CSV');
  await page.click('#btn-vadd'); await page.fill('#v-name', 'EV'); await page.selectOption('#v-unit', 'kwh'); await page.click('#v-form .btn-primary'); expect((await page.textContent('#l-qty')).includes(t('unit_kwh')) && (await page.$$('#list li')).length === 0, 'second vehicle has its own list and unit');
  await page.reload(); await page.waitForTimeout(600); expect((await page.evaluate(() => window.__appTest.vehicles().map((v) => v.list.length))).join() === '4,0', 'kept after reload');
  await page.selectOption('#v-sel', { index: 0 }); expect((await page.$$('#list li')).length === 4, 'switch vehicle');
};
