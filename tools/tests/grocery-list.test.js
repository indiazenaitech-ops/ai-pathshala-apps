/* Interaction test for the Grocery List (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const list = () => page.evaluate(() => window.__appTest.list()), text = () => page.evaluate(() => window.__appTest.text()), pick = (id) => page.click('#shelves [data-id="' + id + '"]');
  expect((await list()).length === 0 && await page.isVisible('#empty') && !(await page.isVisible('#send')), 'starts empty');
  /* every thing has a name in all 12 languages, and a usual amount */
  const bad = await page.evaluate(() => window.GROCERY.flatMap((g) => [g.name].concat(g.items.map((i) => i[1]))).filter((s) => s.split('|').length !== 12 || s.split('|').some((w) => !w.trim())));
  expect(bad.length === 0 && (await page.evaluate(() => window.__appTest.count)) === 71, 'names: ' + bad.join());

  await pick('rice'); await pick('milk'); await pick('potato');
  expect((await list()).map((x) => x.id + x.q + x.u).join() === 'rice5kg,milk1l,potato1kg', 'usual amounts: ' + JSON.stringify(await list()));
  expect((await page.getAttribute('#shelves [data-id="rice"]', 'aria-pressed')) === 'true', 'marked on the shelf');
  await page.selectOption('#to', 'ta'); expect((await text()).split('\n')[1].startsWith('1. உருளைக்கிழங்கு - 1 '), 'sent in Tamil, vegetables first: ' + await text());

  /* search: other languages, other spellings, without the dot under the letter */
  const found = async (q) => { await page.fill('#q', q); return page.$$eval('#shelves [data-id]', (b) => b.map((x) => x.dataset.id).join()); };
  expect(await found('aloo') === 'potato' && await found('प्याज') === 'onion' && await found('துவரம்') === 'toor-dal', 'search in any language');
  expect((await found('SOAP')) === 'bath-soap,dish-soap', 'search ignores case: ' + await found('SOAP'));
  await page.fill('#q', 'pyaz'); expect(!(await page.isVisible('#btn-own')), 'no own thing for a known word'); await page.press('#q', 'Enter'); expect((await list()).some((x) => x.id === 'onion') && (await page.inputValue('#q')) === '', 'Enter adds the known thing');
  await page.fill('#q', '<b>Cake</b> tin'); expect((await page.textContent('#btn-own')).includes(t('add_own', { name: '<b>Cake</b> tin' })), 'offers to add it'); await page.click('#btn-own');
  expect((await list()).length === 5 && (await text()).includes('<b>Cake</b> tin - 1 '), 'own thing keeps its words');
  await page.fill('#q', '<B>cake</B> TIN'); expect(!(await page.isVisible('#btn-own')), 'not twice'); await page.fill('#q', '');

  /* amounts, ticking, undo */
  const li = (n) => '#list li:nth-child(' + n + ')';
  await page.fill(li(1) + ' input[type=number]', '2.5'); await page.selectOption(li(2) + ' select', 'g'); expect((await text()).includes(' - 2.5 '), 'amount changed');
  await page.fill(li(1) + ' input[type=number]', ''); expect((await text()).split('\n')[1] === '1. உருளைக்கிழங்கு', 'no amount is fine'); await page.fill(li(1) + ' input[type=number]', '2');
  await page.click(li(1) + ' input[type=checkbox]');
  expect((await page.textContent('#counts')) === t('left_n', { n: 4 }) + ' · ' + t('bought_n', { n: 1 }) && !(await text()).includes('உருளை'), 'bought things are not sent: ' + await page.textContent('#counts') + ' ' + await text());
  await page.click('#btn-clear'); expect((await list()).length === 4, 'bought removed'); await page.click('#btn-undo'); expect((await list()).length === 5, 'undo');
  await page.click('#btn-untick'); expect((await list()).every((x) => !x.got), 'all unticked');
  await pick('milk'); expect(!(await list()).some((x) => x.id === 'milk') && (await page.textContent('#undo-t')).length > 3, 'second tap removes'); await page.click('#btn-undo');

  /* the message */
  await page.click('#btn-send'); expect((await page.textContent('#msg')) === await text() && (await page.getAttribute('#btn-wa', 'href')) === 'https://wa.me/?text=' + encodeURIComponent(await text()), 'message');
  await page.click('#btn-copy'); await page.keyboard.press('Escape');
  expect((await page.getAttribute('#sheet', 'lang')) === 'ta' && (await page.$$('#sheet p')).length === 5, 'paper copy');
  await page.reload(); await page.waitForTimeout(500); expect((await list()).length === 5 && (await page.inputValue('#to')) === 'ta', 'kept after reload');
  await page.click(li(1) + ' input[type=checkbox]');
};
