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

  /* ---- outside India: other units, more shapes, the visitor's money; India and what is saved there stay as they are ---- */
  const BY = require('../world/regions.js').BY, SLUG = 'edu.land-area-converter.';
  const store = () => page.evaluate(p => JSON.stringify(Object.keys(localStorage).filter(k => k.indexOf(p) === 0 && k.indexOf(p + 'w') !== 0).sort().map(k => [k, localStorage[k]])), SLUG);
  await page.evaluate(p => Object.keys(localStorage).filter(k => k.indexOf(p) === 0).forEach(k => localStorage.removeItem(k)), SLUG);
  await page.reload();
  expect(await page.$$eval('#tabs button', l => l.map(b => b.dataset.tab).join()) === 'convert,plot,price' && await page.isVisible('#state') && await page.isVisible('#variants'), 'India: Convert first, with the state');
  expect(await page.$$eval('#shape button', l => l.map(b => b.dataset.s).join()) === 'rect,tri,quad,many' && await page.$$eval('#lenu button', l => l.map(b => b.dataset.l).join()) === 'ft,m,yd' && !(await page.$('#w-extra')), 'India: the four shapes and nothing of the version for abroad');
  expect(await page.$$eval('#size li', l => l.map(b => b.dataset.c).join()) === 'pitch,badminton,flat,kabaddi,football', 'India: the same comparisons');
  await page.fill('#val', '2.5'); await page.selectOption('#unit', 'acre');
  const india = await store();
  expect(!/rooms|extra/.test(india), 'India: nothing new in what is saved');
  const visit = async c => { await page.evaluate(r => { localStorage.setItem('edu.region', JSON.stringify(r)); history.replaceState(null, '', location.pathname); }, BY[c]); await page.reload(); await page.waitForSelector('#w-extra', { state: 'attached' }); };
  const seen = () => page.evaluate(() => { const c = document.querySelector('#app').cloneNode(true); c.querySelectorAll('[data-in], .edu-about, .edu-related').forEach(e => e.remove()); return c.textContent; });
  const INDIAN = /bigha|biswa|katha|guntha|\bcent\b|dismil|\bgaj\b|breadth|₹|lakh|crore|patwari|tehsil|kabaddi|cricket|BHK|WhatsApp|State \/ UT/i;
  const sqft = async () => Number(await page.getAttribute('#plot-area', 'data-sqft'));

  await visit('US');
  expect((await txt('.edu-title')).includes('Square Footage & Acreage Calculator'), 'US: its name: ' + await txt('.edu-title'));
  expect(await page.$$eval('#tabs button', l => l.map(b => b.dataset.tab).join()) === 'plot,convert,price' && await page.isVisible('#p-plot') && await page.getAttribute('#lenu [data-l="ft"]', 'aria-pressed') === 'true', 'US: opens on the area of a shape, in feet');
  const us = await seen(); expect(!INDIAN.test(us), 'US: nothing Indian on the page: ' + (us.match(INDIAN) || ''));
  expect((await txt('#plot-area')).replace(/\u00a0/g, ' ') === '1,200 sq ft = 111.48 sq m' && (await txt('#w-land')).startsWith('0.02755 acres'), 'US: 30 × 40 ft: ' + await txt('#plot-area') + ' / ' + await txt('#w-land'));
  for (const u of ['yd', 'm', 'yd', 'ft']) await page.click('#lenu [data-l="' + u + '"]');
  expect(await page.inputValue('#p-len') === '30' && await page.inputValue('#p-br') === '40', 'yards, meters and back to feet: still 30 × 40, got ' + await page.inputValue('#p-br'));
  await page.fill('#p-len', '12\' 6 1/2"'); expect(near(await sqft(), (12 + 6.5 / 12) * 40), 'inches with a fraction: ' + await sqft());
  await page.fill('#p-len', '30');
  await page.emulateMedia({ media: 'print' });
  expect(await page.$eval('#plot-canvas', e => getComputedStyle(e).objectFit) === 'contain' && !(await page.isVisible('#plot-inputs')) && await page.isVisible('#plot-steps') && await page.$eval('#p-plot', e => e.scrollHeight) < 900, 'on paper the drawing keeps its shape and all fits on one sheet: ' + await page.$eval('#p-plot', e => e.scrollHeight));
  await page.emulateMedia({ media: 'screen' });
  await page.click('#shape [data-s="rooms"]');
  expect(near(await sqft(), 18 * 14 + 12 * 11 + 12 * 10), 'three rooms added up: ' + await sqft());
  await page.click('#add-room'); expect((await txt('#plot-err')) === '' && near(await sqft(), 504), 'an empty line does not count');
  await page.fill('#r-3-0', 'Hall'); await page.fill('#r-3-1', "10'6\""); expect((await txt('#plot-err')).length > 5, 'a room with one side only is not finished');
  await page.fill('#r-3-2', '4'); expect(near(await sqft(), 546), "+ 10'6\" × 4 = 546: " + await sqft());
  await page.fill('#w-extra', '10'); expect((await txt('#w-extra-out')).replace(/\u00a0/g, ' ') === 'With 10% extra: 600.6 sq ft', 'extra for cutting: ' + await txt('#w-extra-out'));
  await page.click('#room-list .la-room:nth-child(1) .del'); expect(near(await sqft(), 294), 'a room taken out: ' + await sqft());
  await page.click('#shape [data-s="ell"]'); expect(near(await sqft(), 600) && near(Number(await page.getAttribute('#plot-perim', 'data-v')), 108), 'L-shape 30 × 24 − 12 × 10 = 600');
  await page.fill('#p-ec', '30'); expect((await txt('#plot-err')).length > 10 && (await page.getAttribute('#plot-area', 'data-sqft')) === '', 'a corner as long as the whole is refused');
  await page.fill('#p-ec', '12');
  await page.click('#shape [data-s="circle"]'); expect(near(await sqft(), Math.PI * 100), 'circle of 20 ft');
  await page.click('#plot-to-price'); expect(await page.inputValue('#pr-area') === '314.1593' && await page.inputValue('#pr-area-u') === 'sqft', 'the area goes to Price');
  await page.fill('#pr-area', '1500'); await page.fill('#pr-rate', '212.5');
  expect((await txt('#pr-total')) === '$318,750' && near(await v('#pr-rates', 'sqm'), 212.5 * 10.763910417), 'US: 1,500 sq ft × $212.50: ' + await txt('#pr-total'));
  expect((await txt('#cmp-out')).includes('$200 per') && await page.getAttribute('#cmp-out', 'data-cheaper') === 'b', 'two homes compared: ' + await txt('#cmp-out'));
  await page.click('#tab-convert');
  expect(!(await page.isVisible('#state')) && !(await page.isVisible('#variants')) && await page.inputValue('#unit') === 'acre' && near(await v('#conv-table', 'sqft'), 43560), 'US: no state, 1 acre');
  expect(await page.$$eval('#conv-table tr[data-u]', l => l.map(e => e.dataset.u).join()) === 'sqft,sqyd,sqm,acre,hectare,are,sqin,sqkm,sqmi' && near(await v('#conv-table', 'sqmi'), 1 / 640) && near(await v('#conv-table', 'sqin'), 43560 * 144), 'the units abroad');
  await page.fill('#val', '2'); expect((await txt('#headline-from')) === '2 acres =' && near(Number(await page.getAttribute('#headline', 'data-sqft')), 87120), '2 acres');
  await page.reload(); await page.waitForSelector('#w-extra', { state: 'attached' });
  expect(await page.isVisible('#p-convert') && await page.inputValue('#val') === '2' && await page.inputValue('#r-0-0').catch(() => '') === '', 'the last part is remembered');
  await page.click('#tab-plot'); await page.click('#shape [data-s="rooms"]'); expect(await page.inputValue('#r-0-0') === 'Bedroom' && await page.inputValue('#r-2-0') === 'Hall' && await page.inputValue('#w-extra') === '10', 'the rooms are remembered');

  await visit('DE');
  const de = await seen(); expect(!INDIAN.test(de) && !/\bmeters?\b/i.test(de), 'Germany: nothing Indian, metre written the British way: ' + (de.match(INDIAN) || de.match(/\bmeters?\b/i) || ''));
  expect((await txt('.edu-title')).includes('Square Metre & Area Calculator') && await page.getAttribute('#lenu [data-l="m"]', 'aria-pressed') === 'true' && (await txt('#plot-area')).replace(/\u00a0/g, ' ') === '96 sq m = 1,033.34 sq ft', 'Germany: metres first: ' + await txt('#plot-area'));
  await page.fill('#p-len', '3,5'); await page.fill('#p-br', '2,25'); expect((await txt('#plot-area')).replace(/\u00a0/g, ' ').startsWith('7.88 sq m'), 'Germany: 3,5 × 2,25 = 7.875, shown as 7.88: ' + await txt('#plot-area')); await page.fill('#p-br', '8');
  await page.fill('#p-len', '12,5'); expect(near(await sqft(), 100 / 0.09290304), 'Germany: 12,5 m is twelve and a half: ' + await sqft());
  await page.click('#lenu [data-l="ft"]'); await page.fill('#p-len', '10,5'); await page.fill('#p-br', '10'); expect(near(await sqft(), 105), 'also in feet: ' + await sqft());
  await page.click('#tab-price'); expect((await txt('#pr-total')) === '€300,000' && await page.inputValue('#pr-rate-u') === 'sqm', 'Germany: price per sq m: ' + await txt('#pr-total'));
  expect((await txt('#pr-rates tr[data-u="sqkm"] td')) === '€2,000,000,000', 'whole amounts without cents, also big ones: ' + await txt('#pr-rates tr[data-u="sqkm"] td'));
  await page.click('#tab-convert'); expect(await page.inputValue('#unit') === 'hectare' && near(Number(await page.getAttribute('#headline', 'data-sqft')), 10000 / 0.09290304), 'Germany: 1 hectare');
  await visit('GB');
  expect((await txt('#cmp-note, [data-i18n="cmp_note"]')).includes('football pitch') && !INDIAN.test(await seen()), 'United Kingdom: football pitch, nothing Indian');

  await page.evaluate(() => localStorage.removeItem('edu.region'));
  await page.reload();
  expect(await store() === india && await page.inputValue('#val') === '2.5' && await page.inputValue('#unit') === 'acre', 'back in India: what was saved there was not touched');
};
