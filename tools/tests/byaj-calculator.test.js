/* Interaction test for the Interest (Byaj) Calculator (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const near = (a, b) => Math.abs(a - b) < 0.006;
  /* worked out by hand */
  const r = await page.evaluate(() => {
    const E = window.ByajEngine, w = (o) => E.work(Object.assign({ amt: 10000, rate: 2, per: 'm', from: '2025-01-01', till: '2026-01-01', comp: 0, count: 'cal', pays: [] }, o));
    return {
      simple: w({}), days: w({ till: '2025-03-16' }), exact: w({ rate: 12, per: 'y', count: 'day' }), leap: w({ rate: 12, per: 'y', count: 'day', from: '2024-01-01', till: '2025-01-01' }),
      month: w({ comp: 1 }), quarter: w({ rate: 12, per: 'y', comp: 3 }), part: w({ comp: 12, till: '2026-07-01' }),
      pay: w({ pays: [{ date: '2025-07-01', amt: 6200 }] }), small: w({ pays: [{ date: '2025-07-01', amt: 200 }] }), over: w({ pays: [{ date: '2025-07-01', amt: 20000 }] }),
      mid: w({ from: '2025-01-15', till: '2025-04-15', pays: [{ date: '2025-02-20', amt: 10 }] }),
      end31: w({ from: '2025-01-31', till: '2026-01-31', comp: 1 }),
      span: [E.span('2025-01-31', '2025-02-28'), E.span('2024-02-29', '2025-02-28'), E.span('2025-01-31', '2025-03-01'), E.span('2025-12-20', '2026-01-10')], plus: [E.plus('2025-01-31', 1), E.plus('2025-03-15', -12), E.plus('2025-11-30', 3)], bad: E.ok('2025-02-30')
    };
  });
  expect(near(r.simple.interest, 2400) && near(r.simple.total, 12400) && near(r.simple.year, 24), '2 per 100 a month for a year is 2400');
  expect(near(r.days.interest, 500), '2 months 15 days = 2.5 months: ' + r.days.interest);
  expect(near(r.exact.interest, 1200) && near(r.leap.interest, 10000 * 0.12 * 366 / 365), 'exact days, 365-day year');
  expect(near(r.month.total, 10000 * Math.pow(1.02, 12)) && near(r.month.yearC, (Math.pow(1.02, 12) - 1) * 100), 'compound every month: ' + r.month.total);
  expect(near(r.end31.total, r.month.total), 'monthly from the 31st is still 12 equal months: ' + r.end31.total);
  expect(near(r.quarter.total, 10000 * Math.pow(1.03, 4)), 'compound every 3 months');
  expect(near(r.part.total, 12400 * 1.12), 'after the last full year simple interest runs on the new amount: ' + r.part.total);
  expect(near(r.pay.total, 5000 + 600) && near(r.pay.interest, 1800), 'payment covers 1200 interest, then 5000 of the amount: ' + r.pay.total);
  expect(near(r.small.total, 12200) && near(r.small.interest, 2400), 'payment smaller than the interest');
  expect(near(r.over.extra, 8800) && near(r.over.total, 0) && near(r.over.interest, 1200), 'paid too much: ' + r.over.extra);
  expect(near(r.mid.interest, 600), 'a payment that does not lower the amount does not change the counting: ' + r.mid.interest);
  expect(JSON.stringify(r.span) === '[{"m":1,"d":0},{"m":12,"d":0},{"m":1,"d":1},{"m":0,"d":21}]', 'months and days: ' + JSON.stringify(r.span));
  expect(r.plus.join() === '2025-02-28,2024-03-15,2026-02-28' && r.bad === false, 'month ends: ' + r.plus);

  /* the page */
  const res = () => page.evaluate(() => window.__appTest.result()), text = async (s) => (await page.textContent(s)).trim();
  expect(near((await res()).total, 12400) && (await text('#r-total')) === '₹12,400', 'opens with an example: ' + await text('#r-total'));
  await page.fill('#f-amt', '50000'); await page.fill('#f-from', '2025-04-10'); await page.fill('#f-till', '2026-04-10'); await page.fill('#f-rate', '1.5'); expect(near((await res()).total, 59000), 'live result');
  expect((await text('#r-year')) === t('yearly', { n: '18' }), 'yearly rate');
  await page.selectOption('#f-comp', '6'); expect(near((await res()).total, 50000 * 1.09 * 1.09) && (await text('#r-year')).includes('18.81'), 'every 6 months'); await page.selectOption('#f-comp', '0');
  await page.click('#btn-pay'); await page.fill('#pays .pay:last-child input[type=number]', '14500'); expect(await text('#err') === t('err_pay'), 'payment needs a date');
  await page.fill('#pays .pay:last-child input[type=date]', '2025-10-10'); expect(near((await res()).total, 40000 + 3600) && (await page.$$('#rows tr')).length === 4, 'part payment: ' + (await res()).total);
  await page.reload(); await page.waitForTimeout(500); expect(near((await res()).total, 43600), 'kept after reload');
  await page.click('#btn-copy'); await page.click('#pays .btn'); expect(near((await res()).total, 59000), 'payment removed');
  await page.fill('#f-till', '2025-04-10'); expect(await text('#err') === t('err_dates') && !(await page.isVisible('#res')), 'same day is refused'); await page.fill('#f-till', '2026-04-10');
  await page.fill('#f-amt', ''); expect(await text('#err') === t('err_amt'), 'asks for the amount'); await page.fill('#f-amt', '1234.5'); await page.fill('#f-rate', '0'); expect((await text('#r-total')) === '₹1,234.50', 'no interest: ' + await text('#r-total'));
  await page.fill('#f-amt', '100000'); await page.fill('#f-rate', '2'); await page.selectOption('#f-comp', '3');
};
