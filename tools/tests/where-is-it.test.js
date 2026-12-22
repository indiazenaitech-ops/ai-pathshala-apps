/* Interaction test for Where Did I Keep It? (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const list = () => page.evaluate(() => window.__appTest.list()), text = async (s) => (await page.textContent(s)).trim(), save = () => page.click('#form .btn-primary');
  const add = async (n, p, o = '') => { await page.fill('#f-name', n); await page.fill('#f-place', p); await page.fill('#f-note', o); await save(); };
  const names = () => page.$$eval('#list b', (a) => a.map((x) => x.textContent));
  expect(await text('#empty') === t('empty') && !(await page.isVisible('#find')), 'empty page explains');
  await save(); expect(await text('#err') === t('err_name'), 'asks for a name');
  await page.fill('#f-name', 'x'); await save(); expect(await text('#err') === t('err_place'), 'asks for the place');
  await add('<b>Passport</b>', 'Cupboard, Top Shelf', 'blue file'); expect(await page.inputValue('#f-place') === 'Cupboard, Top Shelf', 'place stays for the next thing');
  await add('Charger', 'cupboard, top shelf'); await add('Drill', 'Box 10'); await add('Sweater', 'Box 2');
  const n = await names(); expect(n[0] === 'Sweater' && n[1] === 'Drill' && n.length === 4, 'grouped by place, Box 2 before Box 10: ' + n);
  expect((await page.$$('#list .card')).length === 3, 'same place in other letters is one group');
  await page.fill('#q', 'SHELF pass'); expect((await names()).join() === '<b>Passport</b>', 'search words in any order');
  await page.fill('#q', 'zzz'); expect(await text('#empty') === t('none'), 'nothing found'); await page.fill('#q', '');
  /* lend and get back */
  await page.click('#list [data-act="give"]'); await page.click('#g-form .btn-primary'); expect(await text('#g-form [role=alert]') === t('err_name'), 'asks who');
  await page.fill('#g-who', 'Asha'); await page.fill('#g-date', '2026-11-05'); await page.click('#g-form .btn-primary');
  const o = await text('#list .out'); expect(o.includes('Asha') && o.includes('2026'), 'shows who has it: ' + o);
  await page.click('#tab-out'); expect((await names()).join() === 'Sweater', 'only lent things');
  await page.click('#list [data-act="edit"]'); await page.fill('#f-note', 'red'); await save(); expect((await list()).find((x) => x.name === 'Sweater').who === 'Asha', 'edit keeps the person');
  /* CSV out and in, no doubles */
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-csv')]); const csv = require('fs').readFileSync(await dl.path());
  await page.click('#list [data-act="del"]'); expect((await list()).length === 3, 'deleted');
  await page.setInputFiles('#file', { name: 'a.csv', mimeType: 'text/csv', buffer: csv }); await page.waitForTimeout(300);
  const l = await list(); expect(l.length === 4 && l.find((x) => x.name === 'Sweater').since === '2026-11-05' && l.filter((x) => x.name === '<b>Passport</b>').length === 1, 'CSV brings back only what is missing');
  await page.setInputFiles('#file', { name: 'b.csv', mimeType: 'text/csv', buffer: Buffer.from('hello') }); await page.waitForTimeout(300); expect((await list()).length === 4, 'a wrong file changes nothing');
  await page.click('#list [data-act="back"]'); expect((await page.$$('#list .out')).length === 0, 'came back');
  await page.click('#list [data-act="del"]'); await page.click('#btn-undo'); expect((await list()).length === 4, 'undo');
  await page.reload(); await page.waitForTimeout(500); expect((await names()).length === 4, 'kept after reload');
};
