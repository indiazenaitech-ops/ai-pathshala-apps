/* Interaction test for Electricity Bill & Energy Calculator (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, log }) {
  const close = (a, b, eps) => Math.abs(a - b) <= (eps === undefined ? 0.011 : eps);
  const setVal = async (sel, v) => { await page.fill(sel, String(v)); await page.waitForTimeout(80); };
  const data = async (sel, k) => +(await page.getAttribute(sel, 'data-' + k));

  await page.waitForSelector('#audit-total', { state: 'attached' });
  // sample home is loaded within 5 s and has a total
  expect((await page.$$('#audit-rows .ap-row')).length === 11, 'sample home lists 11 appliances');

  // --- appliances: fan 75 W × 2 × 8 h × 30 d = 36 kWh
  await page.click('#clear-btn');
  await page.waitForTimeout(100);
  expect((await page.$$('#audit-rows .ap-row')).length === 0, 'clear empties the list');
  await setVal('#days', 30);
  await page.selectOption('#add-sel', 'fan');
  await page.click('#add-btn');
  await setVal('#audit-rows .ap-row:nth-child(1) input[data-f="w"]', 75);
  await setVal('#audit-rows .ap-row:nth-child(1) input[data-f="q"]', 2);
  await setVal('#audit-rows .ap-row:nth-child(1) input[data-f="h"]', 8);
  expect(close(await data('#audit-total', 'units'), 36), 'fan 75 W × 2 × 8 h × 30 d = 36 kWh, got ' + await data('#audit-total', 'units'));

  // add 4 incandescent bulbs × 5 h (for the LED test) → +36 kWh = 72 total; bulbs rank first
  await page.selectOption('#add-sel', 'bulb');
  await page.click('#add-btn');
  await setVal('#audit-rows .ap-row:nth-child(2) input[data-f="q"]', 4);
  await setVal('#audit-rows .ap-row:nth-child(2) input[data-f="h"]', 5);
  expect(close(await data('#audit-total', 'units'), 72), 'fan 36 + bulbs 36 = 72 kWh');
  const top = await page.$$eval('#top3 .chip', a => a.map(x => x.dataset.id));
  expect(top.length === 2 && top[0] === 'bulb' || top[0] === 'fan', 'top-3 chips list both appliances, got ' + top);
  expect((await page.$$eval('#rank-list .rk-item', a => a.length)) === 2, 'ranked list has 2 rows');

  // --- bill: custom 3-slab table, 250 units, telescopic = 300 + 500 + 350 = 1150 + fixed charge
  await page.click('#tab-bill');
  await page.selectOption('#b-state', 'custom');
  await page.uncheck('#b-use-audit');
  await setVal('#b-units', 250);
  // make exactly 3 slabs: delete extras from the Delhi default (5 slabs)
  while ((await page.$$('#slab-rows .sl-row')).length > 3) { await page.click('#slab-rows .sl-row:last-child button'); await page.waitForTimeout(60); }
  await setVal('#slab-rows .sl-row:nth-child(1) input[data-f="upto"]', 100);
  await setVal('#slab-rows .sl-row:nth-child(1) input[data-f="rate"]', 3);
  await setVal('#slab-rows .sl-row:nth-child(2) input[data-f="upto"]', 200);
  await setVal('#slab-rows .sl-row:nth-child(2) input[data-f="rate"]', 5);
  await setVal('#slab-rows .sl-row:nth-child(3) input[data-f="rate"]', 7);
  await setVal('#b-load', 2);
  await setVal('#b-fixed', 50);
  await setVal('#b-duty', 0);
  await setVal('#b-fuel', 0);
  await page.uncheck('#b-sub');
  await page.click('#b-tele button[data-v="1"]');
  await page.waitForTimeout(100);
  const energy = await data('#b-total', 'energy'), total = await data('#b-total', 'total');
  expect(close(energy, 1150), '250 units telescopic on 3/5/7 = 1150, got ' + energy);
  expect(close(total, 1250), '1150 + fixed 2 kW × ₹50 = 1250, got ' + total);
  const slabAmounts = await page.$$eval('#bill-result tr.slab-row', a => a.map(x => +x.dataset.amount));
  expect(slabAmounts.join(',') === '300,500,350', 'slab by slab 300, 500, 350, got ' + slabAmounts);

  // non-telescopic: 250 × 7 = 1750 (+100 fixed)
  await page.click('#b-tele button[data-v="0"]');
  await page.waitForTimeout(100);
  expect(close(await data('#b-total', 'energy'), 1750), 'non-telescopic 250 × 7 = 1750');
  expect(close(await data('#b-total', 'total'), 1850), 'non-telescopic total 1850');

  // duty, surcharge and free units: 50 free → 200 billed = 800; fuel 10 % = 80; duty 10 % of (800+100+80) = 98; total 1078
  await page.click('#b-tele button[data-v="1"]');
  await page.check('#b-sub');
  await setVal('#b-free', 50);
  await setVal('#b-fuel', 10);
  await setVal('#b-duty', 10);
  expect(close(await data('#b-total', 'energy'), 800), '50 free units → 200 billed → ₹800, got ' + await data('#b-total', 'energy'));
  expect(close(await data('#b-total', 'total'), 1078), 'with 10 % fuel and 10 % duty the total is 1078, got ' + await data('#b-total', 'total'));
  await setVal('#b-fuel', 0); await setVal('#b-duty', 0); await page.uncheck('#b-sub');

  // --- savings: LED swap for 4 bulbs × 5 h × 30 d = 4 × 51 × 5 × 30 / 1000 = 30.6 kWh; at ₹7 = ₹214.20
  await page.click('#tab-save');
  for (const k of ['led', 'ac24', 'fridge5', 'bldc', 'standby']) await page.uncheck('#sw-' + k);
  await page.check('#sw-led');
  await setVal('#sv-rate', 7);
  expect(close(await data('#sv-kwh', 'kwh'), 30.6), 'LED swap saves 30.6 kWh, got ' + await data('#sv-kwh', 'kwh'));
  expect(close(await data('#sv-kwh', 'rs'), 214.2), 'LED swap saves ₹214.20 at ₹7, got ' + await data('#sv-kwh', 'rs'));
  await page.check('#sw-bldc');   // fan 75 → 30: 2 × 45 × 8 × 30 / 1000 = 21.6
  expect(close(await data('#sv-kwh', 'kwh'), 52.2), 'LED + BLDC = 30.6 + 21.6 = 52.2 kWh, got ' + await data('#sv-kwh', 'kwh'));

  // --- meter 4520 − 4380 = 140; solar 3 kW × 4 × 30 = 360
  await page.click('#tab-meter');
  await setVal('#m-prev', 4380);
  await setVal('#m-cur', 4520);
  expect((await data('#m-units', 'units')) === 140, 'meter 4520 − 4380 = 140');
  await setVal('#m-cur', 4000);
  expect((await page.$('#m-err')) !== null, 'reading going backwards shows an error');
  await setVal('#m-cur', 4520);
  await setVal('#s-kw', 3);
  await setVal('#s-per', 4);
  expect(close(await data('#s-units', 'units'), 360), 'solar 3 kW → 360 units a month');

  // --- science: 100 W × 5 h × 30 = 15 units; 220 V × 5 A = 1100 W; answer toggle
  await page.click('#tab-science');
  await setVal('#sc-v', 220); await setVal('#sc-i', 5);
  expect((await data('#sc-p-out', 'p')) === 1100, 'P = 220 × 5 = 1100 W');
  await setVal('#sc-pw', 100); await setVal('#sc-h', 5); await setVal('#sc-d', 30);
  expect(close(await data('#sc-e-out', 'kwh'), 15), 'NCERT: 100 W × 5 h × 30 = 15 units');
  expect(await page.$eval('#ans-1', e => e.hidden), 'answer 1 hidden at first');
  await page.click('#sc-q li:nth-child(1) button');
  expect(!(await page.$eval('#ans-1', e => e.hidden)), 'answer 1 shown after click');

  // --- reload keeps the list, the tab and the custom table
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#audit-total', { state: 'attached' });
  await page.waitForTimeout(300);
  expect((await page.$$('#audit-rows .ap-row')).length === 2, 'reload keeps 2 appliance rows');
  expect(close(await data('#audit-total', 'units'), 72), 'reload keeps 72 kWh');
  expect((await page.getAttribute('#tab-science', 'aria-selected')) === 'true', 'reload keeps the open tab');
  expect((await page.inputValue('#b-state')) === 'custom' && (await page.$$('#slab-rows .sl-row')).length === 3, 'reload keeps the custom 3-slab table');
  expect((await data('#m-units', 'units')) === 140, 'reload keeps the meter readings');

  // --- reset (confirm auto-accepted) → sample home back, Delhi table
  await page.click('#reset-btn');
  await page.waitForTimeout(800);
  await page.waitForSelector('#audit-total', { state: 'attached' });
  expect((await page.$$('#audit-rows .ap-row')).length === 11, 'reset restores the sample home');
  expect((await page.inputValue('#b-state')) === 'delhi', 'reset restores the Delhi sample tariff');
  expect((await page.getAttribute('#tab-audit', 'aria-selected')) === 'true', 'reset returns to the first tab');
  log('electricity-bill-calculator checks done');
  /* ---------- outside India: world.js ---------- */
  const { BY } = require('../world/regions'), kept = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.includes('electricity-bill-calculator'))))), India = await page.evaluate(() => document.querySelectorAll('main [data-in]').length);
  const visit = async (c) => { await page.evaluate((x) => (x ? localStorage.setItem('edu.region', JSON.stringify(x)) : localStorage.removeItem('edu.region')), c && (({ c: a, n, cur, s, d, tag, tel, k, p }) => ({ c: a, n, cur, s, d, tag, tel, k, p }))(BY[c])); await page.reload(); await page.waitForFunction(() => document.querySelector('#audit-total') || window.__appTest); };
  const seen = () => page.evaluate(() => [(() => { const m = document.querySelector('main').cloneNode(true); m.querySelectorAll('.edu-about, .edu-related, script, style').forEach((e) => e.remove()); return m.textContent; })(), document.title].concat([...document.querySelectorAll('main input')].map((i) => i.value + ' ' + i.placeholder)).join(' '));

  const say = async (s) => (await page.textContent(s)).trim(), count = async (s) => (await page.$$(s)).length, type = async (id, v) => { await page.evaluate((i) => EDU.pane.reveal(i), id); await page.fill(id, v); };
  /* prices as people write them; a bill in two steps with a standing charge and tax, by hand: (500 × 0.10 + 200 × 0.20 + 30.4167 × 0.50) × 1.05 */
  const w = await page.evaluate(() => { const W = window.EBC_WORLD, p = W.price; return { p: [p('0.245'), p('24.5p'), p('17¢'), p('30 ct'), p('0,30'), p('12,5'), p('£0.25', '£'), p('1,250'), p('abc'), p('0.17/kWh'), p('24.5 pence per kWh'), p('30 ct/kWh'), p('27 Rp./kWh', 'CHF'), p('1444 rp', 'Rp'), p('1.444,70', '', true), p('1.444', '', true), p('1.444'), p('0.144', '', true), p('2.204.500'), p('1,234.5'), p('53.8p a day')], b: W.bill(700, W.M, { price: 0.1, price2: 0.2, above: 500, day: 0.5, tax: 5 }).total, half: W.bill(350, W.M / 2, { price: 0.1, price2: 0.2, above: 500 }).total, k: W.kwh({ w: 1500, q: 2, h: 4, d: 3.5 }, 10) }; });
  expect(JSON.stringify(w.p.map((x) => (Number.isNaN(x) ? 'no' : +x.toFixed(4)))) === '[0.245,0.245,0.17,0.3,0.3,12.5,0.25,1250,"no",0.17,0.245,0.3,0.27,1444,1444.7,1444,1.444,0.144,2204500,1234.5,0.538]', 'prices ' + w.p); expect(close(w.b, 110.47) && close(w.half, 45) && close(w.k, 60), 'bill ' + w.b + ' ' + w.half + ' ' + w.k);
  for (const [c, cur, heater, name] of [['US', '$', 1500, 'Space heater'], ['GB', '£', 2000, 'Tumble dryer'], ['DE', '€', 2000, 'Electric heater'], ['JP', '¥', 1200, 'Electric heater']]) {
    await visit(c); const all = await seen(); expect((await count('#tabs')) === 0 && (await count('main [data-in]')) === 0 && !/₹|DISCOM|slab|Delhi|tariff|subsid|BLDC|geyser|NCERT|Class 10|5-star|undefined|NaN/i.test(all), c + ': Indian parts are gone ' + (/.{20}(₹|DISCOM|slab|Delhi|tariff|subsid|BLDC|geyser|NCERT|Class 10|5-star|undefined|NaN).{20}/i.exec(all) || [''])[0]);
    expect((await page.title()).includes('Electricity Cost Calculator') && (await page.inputValue('#o-w')).replace(',', '') === String(heater) && (await say('#o-res .eb-big')).startsWith(cur) && all.includes(name), c + ': heater ' + await page.inputValue('#o-w'));
  }
  await visit('US'); expect((await say('#w-ex')).startsWith('An example: $0.20'), 'an example price is called one'); await type('#w-price', '0.17'); expect((await say('#o-res .eb-big')) === '$0.26' && (await say('#o-res .big dd')) === '$31.03' && !(await say('#w-ex')).includes('example'), 'heater at 17 cents: ' + await say('#o-res'));
  await type('#w-price', '17'); expect((await say('#w-ex')).includes('$17.00'), 'seventeen dollars?'); await page.click('#w-fix'); expect((await page.inputValue('#w-price')) === '0.17' && (await say('#o-res .eb-big')) === '$0.26', 'seventeen cents'); await type('#w-price', '17¢'); expect((await say('#o-res .eb-big')) === '$0.26', 'typed with the sign');
  await page.evaluate(() => EDU.pane.reveal('#o-id')); await page.selectOption('#o-id', 'ev'); expect((await page.inputValue('#o-w')) === '7,200' && (await say('#o-res .eb-big')) === '$1.22', 'electric car'); await page.click('#o-add'); expect((await count('#h-rows .ap-row')) === 9 && (await say('#h-rows .ap-name')).includes('Electric car'), 'added to my home');
  await page.evaluate(() => EDU.pane.reveal('#h-clear')); const answer = (yes) => page.evaluate((y) => { window.__asked = 0; window.confirm = () => { window.__asked++; return y; }; }, yes), asked = () => page.evaluate(() => window.__asked); await answer(false); await page.click('#h-clear'); await page.click('#h-sample'); await page.click('#reset-btn'); expect((await asked()) === 3 && (await count('#h-rows .ap-row')) === 9, 'a list of one\'s own is not lost without a question: ' + await asked()); await answer(true); await page.click('#h-clear'); expect((await count('#h-rows .ap-row')) === 0 && await page.isVisible('#h-empty'), 'cleared'); await page.selectOption('#h-sel', 'heater'); await page.click('#h-add'); await page.fill('#h-rows .ap-w input', '1000'); await page.fill('#h-rows .ap-h input', '2'); expect((await say('#h-res .big dd')) === '$124.10' && (await say('#h-res .eb-big')).startsWith('$10.34'), '730 kWh a year ' + await say('#h-res'));
  /* (124.10 + 12 × 15.21) × 1.1 */ await type('#w-day', '15.21'); await type('#w-tax', '10'); expect((await say('#h-res .big dd')) === '$337.28' && (await say('#h-res')).includes('Fixed charge$15.21') && (await say('#w-more')).includes('Fixed charge a month ($)'), 'with fixed charge and tax ' + await say('#h-res')); await type('#w-day', ''); await type('#w-tax', '');
  await type('#w-p2', '30'); expect(await page.isVisible('#w-fix2'), 'a second price of thirty dollars?'); await page.click('#w-fix2'); expect((await page.inputValue('#w-p2')) === '0.3' && !await page.isVisible('#w-fix2'), 'thirty cents'); await type('#w-p2', '');
  await type('#s-h', '1'); expect((await say('#s-res .big dd')) === '$62.05', 'one hour less'); await type('#n-old', '500'); await type('#n-new', '200'); await type('#n-cost', '510'); expect((await say('#n-res')).includes('$51.00') && (await say('#n-res')).includes('10 years'), 'a new one'); await type('#a-w', '10'); expect((await say('#a-res')).includes('87.6 kWh') && (await say('#a-res .big dd')) === '$14.89', 'always on');
  await type('#m-a', '12,000'); await type('#m-b', '12,300'); await type('#m-d', '30'); expect((await say('#m-res .eb-big')).startsWith('300') && (await say('#m-res')).includes('$51.00'), 'meter'); await type('#m-b', '11000'); expect((await say('#m-res')).includes('must not be lower'), 'meter backwards');
  await page.evaluate(() => dispatchEvent(new Event('beforeprint'))); expect((await say('#print-area')).includes('Space heater') && (await say('#print-area .pa-sum')).includes('$124.10') && !(await say('#print-area')).includes('example'), 'paper abroad'); await page.reload(); await page.waitForFunction(() => window.__appTest); expect((await page.inputValue('#w-price')) === '0.17' && (await count('#h-rows .ap-row')) === 1, 'kept abroad');
  await visit('DE'); await type('#o-w', '2.500'); expect((await page.evaluate(() => window.__appTest.s().one.w)) === 2500, 'German thousands'); await type('#o-w', '2,400'); expect((await page.evaluate(() => window.__appTest.s().one.w)) === 2400, 'the number as the page writes it'); await type('#o-h', '1,5'); await type('#w-price', '0,31'); expect((await page.evaluate(() => window.__appTest.s().one.h)) === 1.5 && (await say('#o-res .eb-big')) === '€0.74', 'comma as decimal sign ' + await say('#o-res .eb-big'));
  await type('#o-w', '1.5 kW'); expect((await page.evaluate(() => window.__appTest.s().one.w)) === 1500, 'kilowatts'); expect((await page.textContent('main')).includes('0.24 or 24 ct'), 'cents in the tip');
  await visit('GB'); expect((await say('#w-ex')).includes('£0.20') && (await count('#h-rows .ap-row')) === 8, 'pounds start on their own'); await type('#w-day', '53.8p'); expect((await page.evaluate(() => window.__appTest.s().day)) === 0.538, 'a standing charge in pence'); await type('#w-day', '53.8'); expect((await say('#w-odd')).includes('£53.80 a day'), 'pounds or pence?'); await page.click('#w-fix2'); expect(Math.abs(await page.evaluate(() => window.__appTest.s().day) - 0.538) < 1e-9 && (await page.inputValue('#w-day')) === '0.538', 'pence'); /* 0.538 × 365 / 12 */ expect((await say('#h-res')).includes('Standing charge£16.36'), 'charge a month ' + await say('#h-res'));
  await visit('ID'); await type('#w-price', '1.444'); expect((await page.evaluate(() => window.__appTest.s().price)) === 1444 && (await page.inputValue('#w-price')) === '1.444', 'rupiah'); await page.dispatchEvent('#w-price', 'change'); expect((await page.inputValue('#w-price')) === '1,444' && (await say('#o-res .eb-big')).includes('2,888'), 'rupiah on the page ' + await say('#o-res .eb-big')); await type('#w-price', '1.699,53'); expect((await page.evaluate(() => window.__appTest.s().price)) === 1699.53, 'rupiah with decimals');
  await visit(''); expect((await count('main [data-in]')) === India && (await count('#audit-rows .ap-row')) === 11 && (await page.inputValue('#b-state')) === 'delhi' && (await count('#w-app')) === 0, 'India as before');
};
