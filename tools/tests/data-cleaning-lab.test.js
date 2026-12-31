/* Interaction test for Data Cleaning Lab (run by tools/verify.js in en and hi). */
const fs = require('fs');
module.exports = async function ({ page, lang, expect, log }) {
  await page.waitForSelector('#grid tbody tr');
  const H = await page.evaluate((l) => window.APP_CONTENT[l].headers, lang);
  const rows = async () => Number(await page.getAttribute('#out-count', 'data-rows'));
  const waitRows = (n) => page.waitForFunction((x) => document.querySelector('#out-count').dataset.rows === String(x), n, { timeout: 8000 });
  const cell = (r, c) => page.textContent(`#grid tbody tr:nth-child(${r + 1}) td[data-c="${c}"]`);
  const addStep = async (type, fill) => {
    await page.selectOption('#step-type', type);
    if (fill) await fill();
    const n = await page.$$eval('#recipe li', (l) => l.length);
    await page.click('#step-add');
    await page.waitForFunction((k) => document.querySelectorAll('#recipe li').length === k, n + 1, { timeout: 8000 });
  };
  const download = async (sel) => {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click(sel)]);
    return dl.path();
  };

  // 1) the messy sample: 22 rows, 3 exact copies + 1 copy with other spaces/capitals
  expect(await rows() === 22, 'sample has 22 rows, got ' + await rows());
  const before = Number(await page.getAttribute('#score-before', 'data-value'));

  // exact duplicates only: 3 rows go
  await addStep('dedupe', async () => { await page.uncheck('#f-loose'); });
  await waitRows(19);
  // undo, then the default (ignore spaces and capitals): 4 rows go
  await page.click('#undo');
  await waitRows(22);
  await addStep('dedupe');
  await waitRows(18);
  expect(/4/.test(await page.textContent('#recipe li:nth-child(1) .dc-res')), 'dedupe step reports 4 rows removed');

  // 2) mobile numbers: "+91 98765 43210" → "9876543210", "09812345678" → "9812345678"
  expect((await cell(0, 2)).trim() === '+91 98765 43210', 'first mobile is raw before the step');
  await addStep('phone', async () => { await page.selectOption('#f-col', H[2]); });
  expect(await cell(0, 2) === '9876543210', '+91 98765 43210 → 9876543210, got ' + await cell(0, 2));
  expect(await cell(1, 2) === '9812345678', '09812345678 → 9812345678, got ' + await cell(1, 2));
  expect(await page.getAttribute('#grid tbody tr:nth-child(1) td[data-c="2"]', 'class') === 'chg', 'changed cell is highlighted');

  // 3) dates: 5/3/2026 (D/M/Y) → 05-03-2026; "12 Jan 2026" → 12-01-2026; 31/02/2026 cannot be read
  await addStep('date', async () => { await page.selectOption('#f-col', H[4]); await page.selectOption('#f-from', 'dmy'); await page.selectOption('#f-to', 'dmy'); });
  expect(await cell(0, 4) === '05-03-2026', '5/3/2026 → 05-03-2026, got ' + await cell(0, 4));
  expect(await cell(2, 4) === '12-01-2026', '12 Jan 2026 → 12-01-2026, got ' + await cell(2, 4));
  expect(/1/.test(await page.textContent('#recipe li:nth-child(3) .dc-res.warning')), 'one date (31/02/2026) is flagged');

  // 4) money: ₹1,20,000 and 1.2 lakh → 120000; (500) → -500
  await addStep('money', async () => { await page.selectOption('#f-col', H[5]); });
  expect(await cell(0, 5) === '120000' && await cell(1, 5) === '120000', '₹1,20,000 and 1.2 lakh → 120000');
  const after = Number(await page.getAttribute('#score-after', 'data-value'));
  expect(after > before, `quality score goes up (${before} → ${after})`);
  log('score', before, '→', after);

  // 5) export the clean CSV and the recipe, clear the steps, import the recipe → identical output
  const csv1 = fs.readFileSync(await download('#download'), 'utf8');
  const recipePath = await download('#export-recipe');
  const recipe = JSON.parse(fs.readFileSync(recipePath, 'utf8'));
  expect(recipe.recipe === 'data-cleaning-lab' && recipe.steps.length === 4, 'recipe file has 4 steps');
  await page.click('#clear-steps');
  await waitRows(22);
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('#import-recipe')]);
  await fc.setFiles(recipePath);
  await waitRows(18);
  const csv2 = fs.readFileSync(await download('#download'), 'utf8');
  expect(csv1 === csv2 && csv1.length > 500, 'replaying the exported recipe on the original sample gives the same CSV');
  expect(csv1.split('\n')[1].indexOf('9876543210') > 0, 'clean CSV has the 10-digit mobile number');

  // 6) the recipe survives a reload
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#grid tbody tr');
  expect(await page.$$eval('#recipe li', (l) => l.length) === 4 && await rows() === 18, 'recipe and result remembered after reload');

  // 7) Suggest steps on a fresh sample adds more steps and improves the score further
  await page.click('#suggest');
  await page.waitForFunction(() => document.querySelectorAll('#recipe li').length > 4, null, { timeout: 8000 });
  const after2 = Number(await page.getAttribute('#score-after', 'data-value'));
  expect(after2 >= after, 'suggested steps do not lower the score');

  // 8) outside India: phone numbers, money and dates by the country's own rules, its own sample; India and what was saved there stay as they are
  const BY = require('../world/regions.js').BY, P = 'edu.data-cleaning-lab.';
  const kept = () => page.evaluate((p) => JSON.stringify(Object.keys(localStorage).filter((k) => k.indexOf(p) === 0 && k.indexOf(p + 'w_') !== 0).sort().map((k) => [k, localStorage[k]])), P);
  const ready = async () => { await page.reload({ waitUntil: 'load' }); await page.waitForSelector('#grid tbody tr', { state: 'attached' }); };
  const visit = async (c) => { await page.evaluate((r) => localStorage.setItem('edu.region', JSON.stringify(r)), BY[c]); await ready(); };
  const type = (v) => page.evaluate((x) => { const s = document.querySelector('#step-type'); s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); }, v);
  const opts = (id) => page.$$eval(id + ' option', (l) => l.map((o) => o.value).join(' '));
  const press = (id) => page.evaluate((x) => document.querySelector(x).click(), id);
  const col = (n) => page.$$eval('#grid tbody tr td[data-c="' + n + '"]', (l) => l.map((x) => x.textContent.trim()));
  const inIndia = async (when) => {
    await type('phone'); expect(await page.$('#f-fmt') === null && await page.$('#delim') === null, 'India ' + when + ': no phone style and no separator to choose');
    await type('money'); expect(await page.$('#f-dec') === null && await page.$('#f-out') === null, 'India ' + when + ': amounts as before');
    await type('date'); expect(await opts('#f-to') === 'dmy ymd' && await page.$('#f-hint') === null, 'India ' + when + ': the two date forms as before, got ' + await opts('#f-to'));
  };
  await ready();
  await inIndia('before');
  const india = await kept(), shown = await page.$eval('#grid', (e) => e.textContent), rec = await page.$eval('#recipe', (e) => e.textContent);
  const CASES = {
    US: { phone: '(212) 555-0147', fmt: 'us intl home', from: 'mdy', to: 'mdy', first: '03/05/2026', dec: 'dot', money: '75000.5', sign: '$1,200', city: 'New York', delim: ',' },
    GB: { phone: '+442079460137', fmt: 'intl home', from: 'dmy', to: 'dmys', first: '05/03/2026', dec: 'dot', money: '75000.5', sign: '\u00a31,200', city: 'London', delim: ',' },
    DE: { phone: '+495550100137', fmt: 'intl home', from: 'dmy', to: 'dmyp', first: '05.03.2026', dec: 'comma', money: '75000,5', sign: '1.200 \u20ac', city: 'Berlin', delim: ';' }
  };
  for (const c in CASES) {
    const x = CASES[c]; await visit(c);
    expect(await rows() === 22 && await page.$$eval('#recipe li', (l) => l.length) === 0, c + ': starts with its own sample and no steps');
    const body = await page.evaluate(() => document.body.textContent), ind = /\u20b9|\blakh\b|\bcrore\b|Sharma|Mumbai|98765/i.exec(body);
    expect(!ind, c + ': nothing Indian on the page' + (ind ? ', got ' + body.slice(Math.max(0, ind.index - 60), ind.index + 40) : ''));
    expect((await col(3))[0] === x.city && (await col(5))[0] === x.sign, c + ': sample from the country, got ' + (await col(3))[0] + ' ' + (await col(5))[0]);
    await type('date');
    expect(await page.$eval('#f-from', (e) => e.value) === x.from && await page.$eval('#f-to', (e) => e.value) === x.to, c + ': dates read and written the way of the country');
    const hint = (await page.textContent('#f-hint')).match(/\d+/g).map(Number);
    expect(hint.length === 3 && (x.from === 'mdy' ? hint[1] > 0 && hint[0] === 0 : hint[0] > 0 && hint[1] === 0) && hint[2] > 0, c + ': the column says how its dates can be read, got ' + hint);
    await type('phone'); expect(await opts('#f-fmt') === x.fmt, c + ': phone styles, got ' + await opts('#f-fmt'));
    await type('money'); expect(await page.$eval('#f-dec', (e) => e.value) === x.dec && await page.$eval('#f-out', (e) => e.value) === x.dec, c + ': decimal sign ' + x.dec);
    expect(await page.$eval('#delim', (e) => e.value) === x.delim, c + ': separator of the file');
    await press('#suggest'); await waitRows(18);
    expect((await col(2))[0] === x.phone, c + ': phone ' + (await col(2))[0]);
    expect((await col(4))[0] === x.first, c + ': 03/05 read right, got ' + (await col(4))[0]);
    expect((await col(5)).indexOf(x.money) >= 0, c + ': amounts, got ' + (await col(5)).slice(0, 8));
    const s = await page.evaluate(() => [Number(document.querySelector('#score-before').dataset.value), Number(document.querySelector('#score-after').dataset.value)]);
    expect(s[1] >= 85 && s[1] > s[0] + 40, c + ': score rises, got ' + s);
    const out = fs.readFileSync(await download('#download'), 'utf8');
    expect(out.split('\n')[1].split(x.delim).length === 7, c + ': file with ' + x.delim + ' between the columns');
    const steps = JSON.parse(fs.readFileSync(await download('#export-recipe'), 'utf8')).steps, one = (t) => steps.find((q) => q.type === t);
    expect(one('phone').fmt === x.fmt.split(' ')[0] && one('date').from === x.from && one('money').dec === x.dec, c + ': the recipe keeps the choices');
    expect(await kept() === india, c + ': what was saved in India is untouched');
    /* the same recipe is there again after a reload */
    await ready(); expect(await rows() === 18 && (await col(2))[0] === x.phone, c + ': recipe remembered');
    await page.evaluate((p) => Object.keys(localStorage).filter((k) => k.indexOf(p + 'w_') === 0).forEach((k) => localStorage.removeItem(k)), P);
  }
  /* the reading rules themselves */
  await visit('US');
  const n = await page.evaluate(() => ['$1,200', '1.234,50', 'CHF 12.50', '(500)', '2.5k', '12,50', 'Room 5', '1.2.3'].map((v) => window.DCL.parseNumber(v)));
  expect(JSON.stringify(n) === JSON.stringify([1200, 1234.5, 12.5, -500, 2500, 12.5, null, null]), 'numbers read, got ' + JSON.stringify(n));
  const ph = await page.evaluate(() => ['+44 (0)20 7946 0137', '(212) 555-0147', '555-0142', '12345'].map((v) => window.DCL.normPhone(v)));
  expect(JSON.stringify(ph) === JSON.stringify(['442079460137', '12125550147', '', '']), 'phone numbers read, got ' + JSON.stringify(ph));
  /* the dialling code without its plus, also where a number has only 7, 8 or 9 digits; ways of writing money and dates that people there use */
  const read = async (c, tel, money, dates) => {
    await visit(c); const got = await page.evaluate(([a, b, d]) => [a.map((v) => window.DCL.normPhone(v)), b.map((v) => window.DCL.parseNumber(v)), d.map((v) => { const x = window.DCL.parseDate(v, 'dmy'); return x ? [x.y, x.m, x.d].join('-') : null; })], [Object.keys(tel), Object.keys(money), Object.keys(dates)]);
    expect(JSON.stringify(got) === JSON.stringify([Object.values(tel), Object.values(money), Object.values(dates)]), c + ': reads its own numbers, got ' + JSON.stringify(got));
  };
  await read('SG', { '65 9123 4567': '6591234567', '9123 4567': '6591234567', '6512 3456': '6565123456' }, { '$1,200': 1200 }, {});
  await read('AE', { '971 4 123 4567': '97141234567', '04 123 4567': '97141234567' }, { 'AED 1,200': 1200 }, {});
  await read('BR', { '55 99123 4567': '5555991234567', '55 11 91234 5678': '5511912345678' }, { 'R$ 1.200,50': 1200.5 }, {});
  await read('HU', { '06 30 123 4567': '36301234567', '+36 30 123 4567': '36301234567' }, { '1 200 Ft': 1200 }, { '2026. 3. 9.': '2026-3-9' });
  await read('SE', { '46 70 123 45 67': '46701234567' }, { '1 200:-': 1200, '1 200,50 kr': 1200.5 }, { '2026-03-09': '2026-3-9' });
  await read('JP', { '090-1234-5678': '819012345678' }, { '1\u4e07': 10000, '1,200\u5186': 1200 }, { '2026\u5e743\u67089\u65e5': '2026-3-9' });
  await read('NG', { '234 803 123 4567': '2348031234567' }, { 'N1,200': 1200, '1 million naira': 1000000 }, {});
  await read('US', { '011 44 20 7946 0123': '442079460123' }, { '$(1,200.50)': -1200.5, '5 dollars': 5 }, {});
  /* where people write 1.200,50 a column of 1.200 and 4.500 is not clean yet, and the mean after a step reads the numbers as the step wrote them */
  await visit('DE');
  const de = await page.evaluate(() => { const D = window.DCL, q = (l) => D.quality({ headers: ['a'], rows: l.map((x) => [x]) }).per[0].invalid, st = (o) => D.run({ headers: ['a'], rows: [['1,234'], ['2,468'], ['']] }, [{ type: 'money', col: 'a', dec: 'comma', out: o, bad: 'keep', on: true }, { type: 'fill', col: 'a', how: 'mean', on: true }]).table.rows[2][0]; return [q(['1.200', '4.500', '15000']), q(['1234,50', '12,5', '900']), st('dot'), st('comma')]; });
  expect(JSON.stringify(de) === JSON.stringify([2, 0, '1.85', '1,85']), 'DE: point and comma kept apart, got ' + JSON.stringify(de));
  /* another country in the middle: the steps for the sample follow, a chosen separator goes with a reset */
  await page.evaluate((p) => Object.keys(localStorage).filter((k) => k.indexOf(p + 'w_') === 0).forEach((k) => localStorage.removeItem(k)), P);
  await visit('US'); await press('#suggest'); await waitRows(18); await page.selectOption('#delim', ';'); await visit('GB'); await waitRows(18);
  expect((await col(4))[0] === '05/03/2026' && (await col(2))[0] === '+442079460137', 'from the US to the UK: the same steps, dates and phones the British way, got ' + (await col(4))[0] + ' ' + (await col(2))[0]);
  expect(await page.$eval('#delim', (e) => e.value) === ';', 'GB: the chosen separator is remembered'); await press('#reset'); expect(await page.$eval('#delim', (e) => e.value) === ',', 'GB: reset gives the separator of the country again');
  await page.evaluate((p) => Object.keys(localStorage).filter((k) => k.indexOf(p + 'w_') === 0).forEach((k) => localStorage.removeItem(k)), P);
  await page.evaluate(() => localStorage.removeItem('edu.region')); await ready();
  await inIndia('after');
  const now = await kept(), diff = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(Math.max(0, i - 60), i + 60) + ' | now ' + b.slice(Math.max(0, i - 60), i + 60); };
  expect(now === india, 'back in India the saved things are the same: ' + diff(india, now));
  expect(await page.$eval('#grid', (e) => e.textContent) === shown && await page.$eval('#recipe', (e) => e.textContent) === rec, 'back in India the list and the steps are the same');
};
