/* Interaction test for the Packing List (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const ids = () => page.evaluate(() => window.__appTest.ids()), state = () => page.evaluate(() => window.__appTest.state()), kind = (k) => page.click('#kinds [data-kind="' + k + '"]');
  const days = (n) => page.evaluate((v) => { const d = document.getElementById('days'); d.value = v; d.dispatchEvent(new Event('input')); }, n), pieces = (id) => page.evaluate((i) => { const b = document.querySelector('[data-id="' + i + '"]').closest('li').querySelector('.n'); return b ? b.textContent : ''; }, id);
  const bad = await page.evaluate(() => window.PACKING.flatMap((g) => [g.name].concat(g.items.map((i) => i[1]))).filter((s) => s.split('|').length !== 12 || s.split('|').some((w) => !w.trim())));
  expect(bad.length === 0, 'names: ' + bad.join());

  /* the plain list, and what each kind of trip adds */
  const plain = await ids(); expect(plain.includes('id-card') && plain.includes('towel') && !plain.includes('admit-card') && !plain.includes('sweater'), 'plain trip: ' + plain);
  await kind('train'); await kind('cold'); let now = await ids(); expect(now.includes('chain-and-lock-for-the-bags') && now.includes('sweater') && now.length > plain.length, 'train and cold add things');
  await kind('train'); await kind('cold'); expect((await ids()).join() === plain.join(), 'and take them away again');
  await kind('exam'); now = await ids(); expect(now.includes('admit-card') && !now.includes('towel') && !(await page.isVisible('#days-row')), 'an exam alone is a short list: ' + now);
  await kind('rain'); expect((await ids()).includes('umbrella-or-raincoat') && !(await ids()).includes('towel'), 'rain on the exam day');
  await kind('train'); expect((await ids()).includes('towel') && (await ids()).includes('admit-card'), 'travelling to an exam');
  await kind('train'); await kind('rain'); await kind('exam');

  /* clothes by days, at most for a week */
  await days(1); expect(await pieces('shirts-tops-or-kurtas') === '' && await pieces('underwear') === '× 2', 'one day');
  await days(4); expect(await pieces('shirts-tops-or-kurtas') === '× 4' && await pieces('trousers-skirts-or-salwars') === '× 2' && await pieces('underwear') === '× 5', 'four days');
  await days(30); expect(await pieces('shirts-tops-or-kurtas') === '× 7' && await pieces('underwear') === '× 8', 'a month: clothes for a week');
  await page.click('#less'); expect((await state()).days === 29, 'less'); await days(3);

  /* tick, show what is left, own things */
  const m = plain.length; await page.check('[data-id="towel"]'); expect((await page.textContent('#count')) === t('packed_n', { n: 1, m }), 'counted: ' + await page.textContent('#count'));
  await page.click('#btn-left'); expect(!(await page.$('[data-id="towel"]')) && await page.$('[data-id="comb"]'), 'only what is left'); await page.click('#btn-left');
  await page.fill('#own', '  Dadi ka <b>achaar</b> '); await page.press('#own', 'Enter'); await page.fill('#own', 'dadi KA <b>achaar</b>'); await page.press('#own', 'Enter');
  expect((await state()).own.join() === 'Dadi ka <b>achaar</b>' && (await page.textContent('#list')).includes('<b>achaar</b>'), 'own thing once, as plain text');
  expect((await page.evaluate(() => window.__appTest.text())).includes('☑ ') && (await page.evaluate(() => window.__appTest.text())).includes('× 3'), 'text to copy');

  /* take off, undo, bring back */
  const cross = (id) => page.evaluate((i) => document.querySelector('[data-id="' + i + '"]').closest('li').querySelector('button').click(), id);
  await cross('comb'); expect(!(await ids()).includes('comb') && (await page.textContent('#gone-t')) === t('gone_n', { n: 1 }), 'taken off'); await page.click('#btn-undo'); expect((await ids()).includes('comb') && !(await page.isVisible('#gone')), 'undo');
  await cross('comb'); await page.click('#btn-back'); expect((await ids()).includes('comb'), 'brought back');

  /* everything packed, still there after a reload, unticked for the way home */
  await page.evaluate(() => { let b; while ((b = document.querySelector('#list input:not(:checked)'))) b.click(); }); expect(await page.isVisible('#done'), 'all packed');
  await page.reload(); await page.waitForFunction(() => window.__appTest); expect((await state()).got.length === m + 1 && await page.isVisible('#done'), 'kept after a reload');
  await page.click('#btn-untick'); expect((await state()).got.length === 0 && !(await page.isVisible('#done')), 'unticked'); await page.click('#btn-undo'); expect((await state()).got.length === m + 1, 'undo brings the ticks back');
  await page.click('#btn-untick'); await kind('train'); await page.check('[data-id="id-card"]'); await page.evaluate(() => window.scrollTo(0, 0));
};
