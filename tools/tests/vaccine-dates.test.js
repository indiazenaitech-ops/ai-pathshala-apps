/* Interaction test for Child Vaccination Dates (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const T = (f, a) => page.evaluate(f, a), text = async (s) => (await page.textContent(s)).trim(), day = (k) => T((k) => window.VACC.iso(window.VACC.now() - k), k), cls = (g) => page.getAttribute('[data-g="' + g + '"]', 'class'), kids = () => T(() => window.__appTest.kids());
  const add = async (name, dob) => { if (!await page.isVisible('#name')) await page.click('#box summary'); await page.fill('#name', name); await page.fill('#dob', dob); await page.click('#btn-add'); };
  expect(await page.isVisible('#name') && !await page.isVisible('#kid'), 'form first'); await add('', await day(50)); expect((await text('#err')) === t('err_name'), 'name needed'); await add('Asha', '1950-01-01'); expect((await text('#err')) === t('err_date'), 'date of a child');

  /* born 44 days ago: the 6-week visit is due now, the birth doses are not ticked yet */
  await add('Asha', await day(44)); expect(!await page.isVisible('#name') && (await page.$$('.visit')).length === 10, 'chart'); expect((await cls('birth')).includes('late') && (await cls('6w')).includes('now') && (await cls('10w')).includes('soon') && await page.isVisible('#late'), 'states');
  expect((await text('#nx-a')).startsWith(t('a_6w')) && (await text('#nx-n')) === t('s_now') && (await text('#nx-v')).includes('PCV-1'), 'next: 6 weeks');
  await page.click('[data-all="birth"]'); expect((await cls('birth')).includes('done') && !await page.isVisible('#late'), 'birth doses given'); await page.click('[data-all="6w"]'); expect((await text('#nx-a')).startsWith(t('a_10w')) && (await text('#nx-n')) === t('in_n', { n: 26 }), 'next: 10 weeks');
  await page.uncheck('[data-c="pcv1"]'); expect((await cls('6w')).includes('now') && (await kids())[0].got.length === 7, 'one dose not given'); await page.check('[data-c="pcv1"]');

  /* calendar file: only visits still to come; the message leaves out what is given */
  const ics = await T(() => window.__appTest.ics()); expect(ics.split('BEGIN:VEVENT').length === 9 && ics.includes('TRIGGER:-PT15H') && ics.includes('DTSTART;VALUE=DATE:' + (await day(-26)).replace(/-/g, '')), 'eight visits in the calendar');
  const wa = decodeURIComponent((await page.getAttribute('#btn-wa', 'href')).split('text=')[1]); expect(wa.includes('Asha') && wa.includes('Pentavalent-2') && !wa.includes('BCG'), 'message');

  /* a second child, 12 years old; change, delete, undo, reload */
  await add('Ravi <b>', await day(12 * 366)); expect((await page.$$('#kids button')).length === 2 && (await text('#kid-h')) === 'Ravi <b>' && (await text('#nx-a')).startsWith(t('a_16y')) && await page.isVisible('#late'), 'older child');
  await page.click('#btn-edit'); await page.fill('#name', 'Ravi'); await page.click('#btn-add'); expect((await kids()).length === 2 && (await text('#kid-h')) === 'Ravi', 'changed'); await page.click('#btn-del'); expect((await kids()).length === 1 && (await text('#kid-h')) === 'Asha', 'deleted'); await page.click('#btn-undo'); expect((await text('#kid-h')) === 'Ravi', 'undone');
  await page.reload(); await page.waitForTimeout(300); expect((await kids()).length === 2 && (await text('#kid-h')) === 'Asha' && (await kids())[0].got.length === 8, 'kept');

  /* paper and backup */
  await T(() => dispatchEvent(new Event('beforeprint'))); expect((await page.$$('#paper tbody tr')).length === 27 && (await text('#paper')).split('☑').length === 9, 'chart on paper');
  const put = (d) => page.setInputFiles('#file', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(d)) }); await put({ a: 1 }); await page.waitForTimeout(200); expect((await kids()).length === 2, 'a wrong file changes nothing');
  await put({ app: 'vaccine-dates', v: 1, kids: [{ id: '"><i>', name: 'Meera', dob: await day(400), got: ['bcg', 'zzz'] }, { name: 'x', dob: 'no' }] }); await page.click('#yes'); expect((await kids()).length === 1 && (await kids())[0].got.join() === 'bcg' && (await text('#kid-h')) === 'Meera', 'restored');
};
