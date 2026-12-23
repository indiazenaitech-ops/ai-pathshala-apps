/* Interaction test for Kitchen Cups to Grams (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const text = async (s) => (await page.textContent(s)).replace(/[\u2066\u2069]/g, '').replace(/\s+/g, ' ').trim();
  const n = async (s) => (await page.$$(s)).length;
  const big = (s) => t('about', { a: s });
  const shown = async (want, what) => { const got = await text('#one-big'); expect(got === big(want), what + ': ' + got); };
  await shown('122 ' + t('u_g'), 'a cup of maida');
  expect((await n('#f-i option')) === 28, '28 ingredients');
  await page.selectOption('#f-i', 'sugar');
  await page.fill('#f-a', '1 1/2');
  await page.selectOption('#f-u', 'tbsp');
  await shown('19 ' + t('u_g'), 'spoons of sugar');
  await page.selectOption('#f-i', 'butter');
  await page.fill('#f-a', '115');
  await page.selectOption('#f-u', 'g');
  await shown('1/2 ' + t('u_cup'), 'grams to cups');
  await page.selectOption('#f-i', 'maida');
  await page.fill('#f-a', '1');
  await page.selectOption('#f-u', 'cup');
  await page.selectOption('#f-cup', '200');
  await shown('101 ' + t('u_g'), 'a smaller cup');
  await page.selectOption('#f-cup', '240');
  for (const v of ['', 'abc', '0', '1/0']) {
    await page.fill('#f-a', v);
    expect(await page.isVisible('#one-bad') && !await page.isVisible('#one-out'), 'asks for a number: ' + v);
  }
  /* a recipe for 4 made for 6 */
  await page.click('[data-j="rec"]');
  const li = (k) => text('#rec-list li:nth-child(' + k + ')');
  const first = await li(1);
  expect((await n('#rec-list li')) === 3 && first.includes('3 ' + t('u_cups')) && first.includes('365 ' + t('u_g')), 'maida for 6: ' + first);
  expect((await li(3)).includes('150 ' + t('u_g')), 'butter for 6: ' + await li(3));
  await page.click('#add');
  expect((await n('.line')) === 4 && (await n('#rec-list li')) === 3, 'an empty line is not counted');
  const last = '.line:last-child ';
  await page.selectOption(last + 'select >> nth=0', 'other');
  await page.fill(last + '.nm', '<b>Eggs</b>');
  await page.fill(last + 'input:not(.nm)', '2');
  await page.selectOption(last + 'select >> nth=1', 'pc');
  expect((await li(4)) === '<b>Eggs</b>3 ' + t('u_pc'), 'something else: ' + await li(4));
  const msg = decodeURIComponent((await page.getAttribute('#wa', 'href')).split('text=')[1]);
  expect(msg.includes('<b>Eggs</b>: '), 'message');
  await page.fill('#f-to', '');
  expect(await page.isVisible('#rec-bad') && !await page.isVisible('#acts'), 'for how many');
  await page.fill('#f-to', '2');
  expect((await li(1)).includes('1 ' + t('u_cup')), 'half');
  await page.click(last + 'button');
  expect((await n('.line')) === 3, 'line removed');
  /* oven */
  await page.click('[data-j="oven"]');
  const heat = await text('#oven-list');
  expect((await text('#oven-level')) === t('o_mod') && heat.includes('355') && heat.includes('160 °C') && !await page.isVisible('#w-cup') && !await page.isVisible('#note'), '180 °C: ' + heat);
  await page.selectOption('#f-hu', 'f');
  await page.fill('#f-h', '350');
  expect((await text('#oven-list div:first-child dd')) === '175', '350 °F');
  await page.selectOption('#f-hu', 'gas');
  expect(await page.isVisible('#oven-bad'), 'gas mark 350 refused');
  await page.fill('#f-h', '6');
  expect((await text('#oven-level')) === t('o_hot'), 'gas mark 6');
  await page.reload();
  await page.waitForFunction(() => window.__appTest);
  expect((await page.inputValue('#f-h')) === '6' && await page.isVisible('#s-oven'), 'kept after reload');
};
