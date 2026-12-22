/* Interaction test for Tailor Measurement Book (run by tools/verify.js in en and hi). */
const fs = require('fs');
module.exports = async function ({ page, expect, t }) {
  const n = async (s) => (await page.$$(s)).length, text = async (s) => (await page.textContent(s)).trim(), d = () => page.evaluate(() => window.__appTest.d());
  const at = (k) => page.evaluate((k) => { const x = new Date(); x.setDate(x.getDate() + k); return window.TAILOR.iso(x); }, k);
  /* the rules */
  const r = await page.evaluate(() => { const T = window.TAILOR, bad = T.clean({ people: [{ id: 'a', name: 'A', m: { blouse: { chest: '34', evil: 'x' }, tent: { len: 1 } } }, { id: 'a', name: 'B' }, null], orders: [{ id: 'o', who: 'a', g: 'blouse', due: '2026-12-30', price: 100, paid: 900, st: 'zz' }, { id: 'p', who: 'gone', g: 'blouse', due: '2026-12-30' }, { id: 'q', who: 'a', g: 'blouse', due: '2026-99-99' }] }); return { bad, none: [null, [], {}, { people: [] }].map(T.clean), ph: ['98765 43210', '098765-43210', '+91 98765 43210', '12'].map(T.phone), gap: T.gap('2027-01-02', new Date(2026, 11, 30, 23, 59)) }; });
  expect(r.bad.people.length === 1 && JSON.stringify(r.bad.people[0].m) === '{"blouse":{"chest":"34"}}' && r.bad.orders.length === 1 && r.bad.orders[0].paid === 100 && r.bad.orders[0].st === 'new', 'odd data is cleaned: ' + JSON.stringify(r.bad));
  expect(r.none.every((x) => x === null) && r.ph.join() === '919876543210,919876543210,919876543210,' && r.gap === 3, 'rules: ' + r.ph + ' ' + r.gap);
  /* an order needs a customer first */
  await page.click('#new-o'); expect(await page.isVisible('#cform') && !await page.isVisible('#oform'), 'customer form opens first');
  await page.click('#c-save'); expect((await text('#c-err')) === t('err_name'), 'asks for a name');
  await page.fill('#f-name', '<b>Asha</b> Rao'); await page.fill('#f-tel', '98765 43210'); expect((await n('#sizes input')) === 9, 'blouse has 9 sizes');
  await page.fill('[data-m="chest"]', '34 1/2'); await page.fill('[data-m="len"]', '14.5'); await page.selectOption('#f-g', 'pant'); expect((await n('#sizes input')) === 7 && !await page.inputValue('[data-m="len"]'), 'pant has its own sizes');
  await page.fill('[data-m="len"]', '38'); await page.selectOption('#f-g', 'blouse'); expect((await page.inputValue('[data-m="chest"]')) === '34 1/2', 'sizes stay when the clothing changes'); await page.click('#c-save');
  expect((await text('[data-c] h3')) === '<b>Asha</b> Rao' && (await n('[data-c] details')) === 2, 'customer saved, name shown as text');
  /* orders */
  await page.click('[data-c] .btn-primary'); await page.fill('#o-n', '2'); await page.fill('#o-due', await at(1)); await page.fill('#o-price', '1200'); await page.fill('#o-paid', '1500'); await page.click('#o-save'); expect((await text('#o-err')) === t('e_paid'), 'paid more than the price is refused');
  await page.fill('#o-paid', '200'); await page.click('#o-save'); expect((await text('[data-o] .when')) === t('tomorrow') && (await text('#sum')).includes('1,000') && (await n('.hot')) === 1, 'order due tomorrow, 1,000 to collect');
  await page.click('#new-o'); await page.selectOption('#o-g', 'pant'); await page.fill('#o-due', await at(-2)); await page.click('#o-save'); expect((await n('[data-o]')) === 2 && (await text('[data-o]:first-child .when')) === t('ago_n', { n: 2 }), 'late order comes first');
  const two = '[data-o]:last-child '; await page.click(two + '[data-a="ready"]'); const wa = decodeURIComponent(await page.getAttribute(two + 'a', 'href')); expect(wa.startsWith('https://wa.me/919876543210?text=') && wa.includes('1,000') && wa.includes(t('g_blouse') + ' × 2'), 'ready message: ' + wa);
  await page.click(two + '[data-a="full"]'); expect(!await page.isVisible('#sum'), 'paid in full'); await page.click('#btn-undo'); expect((await text('#sum')).includes('1,000'), 'undo');
  await page.click(two + '[data-a="given"]'); expect((await n('[data-o]')) === 1, 'given order leaves the list'); await page.selectOption('#show', 'bal'); expect((await n('[data-o]')) === 1 && (await text('#sum')).includes('1,000'), 'but its balance is not forgotten');
  /* backup, delete, undo, restore */
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-bak')]), file = await dl.path(), body = fs.readFileSync(file); expect(/^tailor-book-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()) && JSON.parse(body).orders.length === 2, 'backup file');
  await page.click('[data-tab="c"]'); await page.click('[data-c] > .acts [data-a="del"]'); expect((await n('[data-c]')) === 0 && (await d()).orders.length === 0, 'customer and orders deleted'); await page.click('#btn-undo'); expect((await d()).orders.length === 2, 'delete undone');
  await page.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await page.waitForTimeout(200); expect((await d()).people.length === 1, 'a wrong file changes nothing');
  await page.click('[data-c] > .acts [data-a="del"]'); await page.setInputFiles('#file', { name: 'b.json', mimeType: 'application/json', buffer: body }); await page.waitForSelector('[data-c]'); expect((await d()).orders.length === 2, 'backup opened');
  await page.fill('#q', '4321'); expect((await n('[data-c]')) === 1, 'finds by phone'); await page.fill('#q', 'zzz'); expect((await n('[data-c]')) === 0 && await page.isVisible('#none'), 'search'); await page.fill('#q', '');
  await page.reload(); await page.waitForFunction(() => window.__appTest); expect((await d()).people[0].m.blouse.chest === '34 1/2' && (await n('[data-c]')) === 1, 'kept after reload');
};
