/* Interaction test for Land Area Converter & Calculator (run by tools/verify.js in en and hi).
   ctx = { page, lang, expect(cond, msg), t(key, vars) -> string in ctx.lang, log } */
module.exports = async function ({ page, expect, t }) {
  const row = (tbl, u) => `${tbl} tr[data-u="${u}"]`;
  const v = async (tbl, u) => Number(await page.getAttribute(row(tbl, u), 'data-v'));
  const txt = async (sel) => ((await page.textContent(sel)) || '').replace(/\s+/g, ' ').trim();
  const near = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-6) * Math.max(1, Math.abs(b));

  /* opens on 1 bigha (UP, pucca) with the full table */
  await page.click('#tab-convert');
  expect(await page.inputValue('#state') === 'up', 'default state is UP, got ' + await page.inputValue('#state'));
  expect(await page.inputValue('#unit') === 'bigha', 'default unit is bigha');
  expect(near(await v('#conv-table', 'sqft'), 27225), '1 pucca bigha (UP) = 27,225 sq ft, got ' + await v('#conv-table', 'sqft'));
  const rows = await page.$$eval('#conv-table tbody tr[data-u]', (r) => r.length);
  expect(rows >= 14, 'table lists local + standard units, got ' + rows);

  /* 1 acre */
  await page.selectOption('#unit', 'acre');
  await page.fill('#val', '1');
  expect(near(await v('#conv-table', 'sqft'), 43560), '1 acre = 43,560 sq ft');
  expect((await txt(row('#conv-table', 'sqft') + ' td')).includes('43,560'), 'sq ft cell shows 43,560');
  expect((await txt(row('#conv-table', 'sqm') + ' td')).includes('4,046.86'), '1 acre shows 4,046.86 m²: ' + await txt(row('#conv-table', 'sqm') + ' td'));
  expect((await txt(row('#conv-table', 'hectare') + ' td')).includes('0.4047'), '1 acre shows 0.4047 ha: ' + await txt(row('#conv-table', 'hectare') + ' td'));
  expect(near(await v('#conv-table', 'bigha'), 1.6), '1 acre = 1.6 pucca bigha');

  /* 1 guntha */
  await page.selectOption('#unit', 'guntha');
  expect(near(await v('#conv-table', 'sqft'), 1089), '1 guntha = 1,089 sq ft');

  /* switching state changes the bigha factor */
  await page.selectOption('#unit', 'bigha');
  await page.selectOption('#state', 'wb');
  expect(near(await v('#conv-table', 'sqft'), 14400), 'West Bengal bigha = 14,400 sq ft, got ' + await v('#conv-table', 'sqft'));
  expect(near(await v('#conv-table', 'katha'), 20), 'WB: 1 bigha = 20 katha');
  await page.selectOption('#state', 'rj');
  await page.click('#variants button[data-v="kachha"]');
  expect(near(await v('#conv-table', 'sqft'), 17424), 'Rajasthan kachha bigha = 17,424 sq ft');
  await page.selectOption('#state', 'up');
  expect(near(await v('#conv-table', 'sqft'), 27225), 'back in UP the bigha is 27,225 sq ft again');

  /* a custom village value overrides, and its parts follow */
  await page.click('#variants button[data-v="custom"]');
  await page.fill('#custom-f', '20000');
  expect(near(await v('#conv-table', 'sqft'), 20000), 'custom bigha = 20,000 sq ft, got ' + await v('#conv-table', 'sqft'));
  await page.selectOption('#unit', 'biswa');
  expect(near(await v('#conv-table', 'sqft'), 1000), 'custom biswa follows (1/20 of 20,000)');
  await page.click('#variants button[data-v="pucca"]');
  await page.selectOption('#unit', 'bigha');

  /* bad input */
  await page.fill('#val', '-3');
  expect((await txt('#err')) === t('err_neg'), 'negative area is refused');
  await page.fill('#val', 'abc');
  expect((await txt('#err')) === t('err_num'), 'text is refused');
  await page.fill('#val', '1');

  /* plot: rectangle 30 ft × 40 ft */
  await page.click('#tab-plot');
  await page.click('#shape button[data-s="rect"]');
  await page.click('#lenu button[data-l="ft"]');
  await page.fill('#p-len', '30');
  await page.fill('#p-br', '40');
  expect(near(Number(await page.getAttribute('#plot-area', 'data-sqft')), 1200), 'rectangle 30 × 40 ft = 1,200 sq ft');
  expect((await txt(row('#plot-table', 'sqyd') + ' td')).includes('133.33'), '1,200 sq ft = 133.33 gaj: ' + await txt(row('#plot-table', 'sqyd') + ' td'));
  expect(near(Number(await page.getAttribute('#plot-perim', 'data-v')), 140), 'perimeter 140 ft');
  await page.fill('#p-len', '30\'6"');
  expect(near(Number(await page.getAttribute('#plot-area', 'data-sqft')), 1220), "30'6\" × 40 ft = 1,220 sq ft");

  /* four sides + diagonal = two Heron triangles: 600 + √446400 */
  await page.click('#shape button[data-s="quad"]');
  for (const [k, x] of [['ab', '40'], ['bc', '30'], ['cd', '42'], ['da', '32'], ['ac', '50']]) await page.fill('#p-' + k, x);
  const quad = 600 + Math.sqrt(62 * 20 * 30 * 12);
  expect(near(Number(await page.getAttribute('#plot-area', 'data-sqft')), quad, 1e-9), 'quadrilateral = ' + quad + ', got ' + await page.getAttribute('#plot-area', 'data-sqft'));
  expect((await page.$$eval('#plot-steps li', (l) => l.length)) >= 4, 'steps are shown');

  /* impossible triangle shows the friendly message */
  await page.click('#shape button[data-s="tri"]');
  await page.fill('#p-ta', '1'); await page.fill('#p-tb', '2'); await page.fill('#p-tc', '10');
  const e = await txt('#plot-err');
  expect(e.length > 10 && e.includes('10'), 'invalid triangle message shown: ' + e);
  expect((await page.getAttribute('#plot-area', 'data-sqft')) === '', 'no area for an impossible triangle');
  await page.fill('#p-tc', '2.5');
  expect((await txt('#plot-err')) === '', 'message clears when the triangle is valid');

  /* price: ₹1,200 per sq ft = ₹10,800 per gaj */
  await page.click('#tab-price');
  await page.selectOption('#pr-rate-u', 'sqft');
  await page.fill('#pr-rate', '1200');
  expect(near(await v('#pr-rates', 'sqyd'), 10800), '₹1,200 per sq ft = ₹10,800 per gaj');
  expect((await txt(row('#pr-rates', 'sqyd') + ' td')).includes('10,800'), 'gaj rate cell shows ₹10,800');
  await page.selectOption('#pr-area-u', 'sqft');
  await page.fill('#pr-area', '1200');
  expect(near(Number(await page.getAttribute('#pr-total', 'data-total')), 1440000), '1,200 sq ft × ₹1,200 = ₹14,40,000');
  expect((await txt('#pr-words')) === t('amt_lakh', { n: '14.4' }), 'total in words: ' + await txt('#pr-words'));
  expect(['a', 'b', 'same'].includes(await page.getAttribute('#cmp-out', 'data-cheaper')), 'compare two plots gives a verdict');
};
