/* Interaction test for Work Hours & Overtime (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const near = (a, b) => Math.abs(a - b) < 1e-6, text = async (s) => (await page.textContent(s)).trim(), total = () => page.evaluate(() => window.__appTest.total()), st = () => page.evaluate(() => window.__appTest.state());
  const r = await page.evaluate(() => {
    const E = window.HoursEngine, w = (date, from, to, brk = 0) => ({ id: date + from, date, from, to, brk }), S = { by: 'hour', rate: 60, norm: 8, ot: 2 };
    const L = [w('2026-01-05', '09:00', '19:30', 30), w('2026-01-06', '22:00', '06:00'), w('2026-01-07', '09:00', '13:00')];
    return { a: E.sum(L, [{ amt: 500 }], S), day: E.sum(L, [], { by: 'day', rate: 800, norm: 8, ot: 1.5 }), two: E.sum([w('2026-01-05', '08:00', '13:00'), w('2026-01-05', '14:00', '19:00')], [], S),
      c: [!!E.clash(L, w('2026-01-07', '05:00', '07:00')), !!E.clash(L, w('2026-01-07', '06:00', '09:00')), !!E.clash(L, w('2026-01-05', '10:00', '11:00'), '2026-01-0509:00')] };
  });
  expect(r.a.min === 1320 && r.a.ot === 120 && r.a.days === 3, 'hours: ' + JSON.stringify(r.a)); expect(near(r.a.earned, 20 * 60 + 2 * 120) && near(r.a.left, 940), 'hourly pay: ' + r.a.earned);
  expect(near(r.day.earned, 20 * 100 + 2 * 150), 'daily pay, a short day counts for its hours: ' + r.day.earned); expect(r.two.ot === 120 && r.two.days === 1, 'two entries on one day are added before overtime'); expect(r.c.join() === 'true,false,false', 'overlap: ' + r.c);

  const M = (await st()).month, add = async (d, a, b, brk = '', note = '') => { await page.fill('#f-date', M + '-' + d); await page.fill('#f-from', a); await page.fill('#f-to', b); await page.fill('#f-break', String(brk)); await page.fill('#f-note', note); await page.click('#btn-save'); };
  expect(await page.isVisible('#empty') && !(await page.isVisible('#outs')), 'starts empty');
  await page.click('#btn-save'); expect((await text('#err')) === t('err_time'), 'asks for the times');
  await add('03', '09:00', '18:30', 30, '<b>Site A</b>'); await add('04', '21:00', '06:00', 60); expect((await total()).min === 1020 && (await text('#list')).includes(t('next_day')) && (await text('#list')).includes('<b>Site A</b>'), 'two days: ' + (await total()).min);
  await add('05', '05:00', '08:00'); expect((await text('#err')).length > 5 && (await st()).W.length === 2, 'overlap with the night shift is refused'); await add('05', '10:00', '10:30', 30); expect((await text('#err')) === t('err_break'), 'break too long');
  await page.fill('#f-break', '0'); await page.click('#btn-save'); expect((await st()).W.length === 3, 'corrected and saved');
  expect((await page.$$('#nums div')).length === 3, 'no money boxes before a rate is set');
  await page.fill('#s-rate', '80'); expect(near((await total()).earned, 16.5 * 80 + 1 * 160), 'pay: ' + (await total()).earned);
  await page.fill('#g-amt', ''); await page.click('#gform .btn-primary'); expect((await text('#g-err')) === t('err_amt'), 'asks for the amount');
  await page.fill('#g-date', M + '-05'); await page.fill('#g-amt', '1000'); await page.click('#gform .btn-primary'); expect(near((await total()).left, 480) && (await text('#nums .main')).includes('₹480') && (await text('#nums .main')).includes(t('balance')), 'balance: ' + await text('#nums .main'));
  await page.selectOption('#s-by', 'day'); await page.fill('#s-rate', '400'); expect((await text('#nums .main')).includes(t('paid_more')), 'paid ahead'); await page.selectOption('#s-ot', '1'); expect(near((await total()).earned, 17.5 * 50), 'no extra for overtime'); await page.selectOption('#s-by', 'hour'); await page.selectOption('#s-ot', '2'); await page.fill('#s-rate', '80');
  /* edit, delete, undo, months */
  await page.click('#list li:last-child [data-act="edit"]'); expect((await page.inputValue('#f-to')) === '18:30', 'edit opens the entry'); await page.fill('#f-to', '18:00'); await page.click('#btn-save'); expect((await total()).min === 1020, 'edit saved: ' + (await total()).min);
  await page.click('#list li:last-child [data-act="del"]'); expect((await st()).W.length === 2, 'deleted'); await page.click('#btn-undo'); expect((await st()).W.length === 3, 'undo');
  await page.click('#btn-prev'); expect(await page.isVisible('#empty'), 'other month is empty'); await page.click('#btn-next'); await page.click('#btn-copy');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-csv')]); expect(dl.suggestedFilename() === 'work-hours-' + M + '.csv', 'CSV');
  /* start now, reload, a start from earlier today or yesterday */
  await page.click('#btn-clock'); expect((await text('#btn-clock')).includes(t('stop_now')) && (await text('#since')).length > 3, 'clock runs'); await page.reload(); await page.waitForTimeout(500); expect((await st()).run && (await st()).W.length === 3, 'still running after reload');
  const began = (h) => page.evaluate((h) => { const d = new Date(Date.now() - h * 36e5), p = (n) => String(n).padStart(2, '0'); EDU.store('work-hours').set('run', { date: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()), from: p(d.getHours()) + ':' + p(d.getMinutes()) }); EDU.store('work-hours').set('work', []); }, h);
  await began(30); await page.reload(); await page.waitForTimeout(400); await page.click('#btn-clock'); expect((await st()).run && (await text('#err')) === t('err_time') && (await page.inputValue('#f-from')) !== '' && (await page.inputValue('#f-to')) === '', 'a forgotten finish is asked for');
  const [h, m] = (await page.inputValue('#f-from')).split(':').map(Number); await page.fill('#f-to', String((h + 8) % 24).padStart(2, '0') + ':' + String(m).padStart(2, '0')); await page.click('#btn-save'); expect((await st()).run === null && (await st()).W.length === 1 && (await total()).min === 480, 'corrected finish saved');
  await began(3); await page.reload(); await page.waitForTimeout(400); await page.click('#btn-clock'); expect((await st()).run === null && Math.abs((await total()).min - 180) <= 1, 'three hours: ' + (await total()).min);
  await page.click('#btn-clock'); await page.click('#btn-clock'); expect((await st()).W.length <= 2, 'start and finish at once'); await page.click('#btn-prev'); await page.click('#btn-next');
};
