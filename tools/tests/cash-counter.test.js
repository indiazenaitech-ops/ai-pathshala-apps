/* Interaction test for the Cash Counter (run by tools/verify.js in en and hi). All expected amounts are hand-worked. */
module.exports = async function ({ page, lang, expect, t }) {
  const settle = () => page.waitForTimeout(120);
  const txt = async sel => (await page.textContent(sel)).trim();
  const data = (sel, k) => page.$eval(sel, (e, k2) => e.dataset[k2], k);
  const total = () => data('#grand', 'total');
  const count = async (id, v) => { await page.fill('.den[data-id="' + id + '"] .den-in', v); await settle(); };
  const val = id => page.inputValue('.den[data-id="' + id + '"] .den-in');

  // 1. opens empty but explained, with the default Indian notes and coins (no ₹2000)
  await page.waitForSelector('#denList .den');
  const ids = await page.$$eval('#denList .den', els => els.map(e => e.dataset.id).join(','));
  expect(ids === 'n500,n200,n100,n50,n20,n10,c20,c10,c5,c2,c1', 'default denominations, got ' + ids);
  expect(await total() === '0' && await page.isVisible('#emptyHelp') && await txt('#grandWords') === '', 'starts empty with the help note');

  // 2. typing and + / −: 3 × 500 + 2 × 100 + 4 × 5 = 1720
  await count('n500', '3');
  await page.click('.den[data-id="n100"] .den-plus'); await page.click('.den[data-id="n100"] .den-plus');
  await count('c5', '4');
  expect(await total() === '1720', '3×500 + 2×100 + 4×5 = 1720, got ' + await total());
  expect(await data('.den[data-id="n500"] .den-total', 'amt') === '1500', 'line total 3 × 500 = 1500');
  expect(await data('#nNotes', 'n') === '5' && await data('#nCoins', 'n') === '4', '5 notes and 4 coins');
  expect(!(await page.isVisible('#emptyHelp')), 'help note hides once cash is counted');
  await page.click('.den[data-id="n100"] .den-minus'); await settle();
  expect(await total() === '1620' && await val('n100') === '1', 'minus takes one ₹100 away: 1620');
  await page.click('.den[data-id="n200"] .den-minus'); await settle();
  expect(await total() === '1620' && await val('n200') === '', 'minus never goes below zero');
  const w = await page.evaluate(() => window.CASH_WORDS.say(1620, EDU.lang));
  expect(await txt('#grandWords') === t('words_rs', { w }), 'amount in words: ' + await txt('#grandWords'));
  if (lang === 'en') expect(await txt('#grandWords') === 'Rupees One Thousand Six Hundred Twenty Only', 'English words for 1620');
  if (lang === 'hi') expect(await txt('#grandWords') === 'रुपये एक हज़ार छह सौ बीस मात्र', 'Hindi words for 1620: ' + await txt('#grandWords'));

  // 3. bad input never breaks the total
  await count('n20', '-5'); expect(await val('n20') === '' && await total() === '1620', 'negative count is refused');
  await count('n20', '2.7'); expect(await val('n20') === '2' && await total() === '1660', 'decimals are cut to the whole part');
  await count('n20', 'abc'); expect(await val('n20') === '' && await total() === '1620', 'letters are refused');
  await count('n20', '12345678'); expect(await val('n20') === '123456' && await total() === String(1620 + 123456 * 20), 'huge count is capped at 6 digits');
  await count('n20', '');

  // 4. expected amount: excess, short, exact, bad
  await page.fill('#expected', '1600'); await settle();
  expect(await data('#diff', 'diff') === '2000' && await txt('#diff') === t('diff_excess', { amt: '₹20' }), 'excess by ₹20: ' + await txt('#diff'));
  await page.fill('#expected', '2000.50'); await settle();
  expect(await data('#diff', 'diff') === '-38050', 'short by ₹380.50');
  await page.fill('#expected', '1,620'); await settle();
  expect(await data('#diff', 'diff') === '0' && await txt('#diff') === t('diff_match'), 'exact match (commas allowed)');
  await page.fill('#expected', '-5'); await settle();
  expect(await txt('#expErr') === t('err_amount') && await txt('#diff') === '', 'negative expected amount is refused');
  await page.fill('#expected', ''); await settle();

  // 5. another denomination: ₹2000 note
  await page.click('#addDen summary');
  await page.fill('#newVal', '2000'); await page.click('#btnAddDen'); await settle();
  expect(await page.$('.den[data-id="n2000"]') !== null, '₹2000 row added');
  await count('n2000', '2');
  expect(await total() === '5620', '1620 + 2 × 2000 = 5620');
  await page.fill('#newVal', '2000'); await page.click('#btnAddDen'); await settle();
  expect(await txt('#denErr') === t('err_denom'), 'duplicate denomination is refused');
  for (const bad of ['0', '500', '2.5', '-10', 'x']) {
    await page.fill('#newVal', bad); await page.click('#btnAddDen'); await settle();
    expect(await txt('#denErr') === t('err_denom'), 'bad denomination "' + bad + '" is refused');
  }
  await page.fill('#newVal', '');
  await page.click('.den[data-id="n2000"] .den-rm'); await settle();
  expect(await page.$('.den[data-id="n2000"]') === null && await total() === '1620', 'removing ₹2000 takes its amount away');

  // 6. one-tap example: notes 3000+800+1200+350+200+150 = 5700 (54 notes), coins 80+55+18+6 = 159 (34 coins) -> 5859; expected 5900 -> short 41
  await page.click('#btnClear'); await settle();
  expect(await total() === '0' && await page.isVisible('#emptyHelp'), 'clear empties the counts');
  await page.click('#btnSample'); await settle();
  expect(await total() === '5859', 'example total 5859, got ' + await total());
  expect(await data('#nNotes', 'n') === '54' && await data('#nCoins', 'n') === '34', 'example has 54 notes and 34 coins');
  expect(await data('#diff', 'diff') === '-4100' && await txt('#diff') === t('diff_short', { amt: '₹41' }), 'example is short by ₹41');
  expect(await page.inputValue('#by') === t('s_by'), 'example fills counted-by');
  expect((await page.$$('#slip tbody tr')).length === 10, 'slip lists the 10 denominations counted');
  const slip = await page.evaluate(() => window.CASH.slipText());
  expect(slip.includes(t('slip_title')) && slip.includes('5,859') && slip.includes(t('s_by')) && slip.includes(t('diff_short', { amt: '₹41' })), 'share text has title, total, name and difference');

  // 7. history + CSV
  await page.click('#btnSave'); await settle();
  await page.click('#tabHistory'); await settle();
  expect((await page.$$('#histList .h-item')).length === 1 && await data('#histList .h-item', 'total') === '5859', 'saved to history');
  const csv = await page.evaluate(() => window.CASH.historyCsv());
  const line = csv.split(/\r?\n/)[1] || '';
  expect(line.includes(',5859,5900,-41,54,34,') && line.includes('500x6; 200x4; 100x12; 50x7; 20x10; 10x15; 10cx8; 5cx11; 2cx9; 1cx6'), 'CSV row: ' + line);

  // 8. change to return
  await page.click('#tabChange'); await settle();
  expect(await txt('#chEmpty') === t('ch_empty'), 'change tab explains itself when empty');
  const breakup = () => page.$$eval('#chList li', els => els.map(e => e.dataset.k + e.dataset.v + 'x' + e.dataset.n).join(' '));
  await page.fill('#due', '347'); await page.fill('#given', '500'); await settle();
  expect(await data('#chAmt', 'change') === '15300', '500 − 347 = 153');
  expect(await breakup() === 'n100x1 n50x1 c2x1 c1x1' && await data('#chPieces', 'n') === '4', '153 = 100 + 50 + 2 + 1, got ' + await breakup());
  await page.fill('#due', '347.50'); await settle();
  expect(await data('#chAmt', 'change') === '15250' && await breakup() === 'n100x1 n50x1 c2x1', '152.50 -> 100 + 50 + 2 and 50 paise over');
  expect(await txt('#chPaise') === t('ch_paise', { amt: '₹0.50' }), 'paise note: ' + await txt('#chPaise'));
  await page.click('#givenChips .chip[data-v="2000"]'); await settle();
  expect(await page.inputValue('#given') === '2000' && await data('#chAmt', 'change') === '165250', '2000 − 347.50 = 1652.50');
  expect(await breakup() === 'n500x3 n100x1 n50x1 c2x1' && await data('#chPieces', 'n') === '6', '1652 = 3×500 + 100 + 50 + 2');
  await page.fill('#given', '300'); await settle();
  expect(await txt('#chInfo') === t('ch_less', { amt: '₹47.50' }) && !(await page.isVisible('#chBody')), 'less than the bill: ' + await txt('#chInfo'));
  await page.fill('#given', '347.5'); await settle();
  expect(await txt('#chInfo') === t('ch_exact'), 'exact amount');
  await page.fill('#given', '-20'); await settle();
  expect(await txt('#chErr') === t('err_amount'), 'negative amount is refused');
  await page.fill('#given', '99999999999999'); await settle();
  expect(await txt('#chErr') === t('err_amount'), 'absurdly large amount is refused');
  await page.fill('#given', '500'); await settle();

  // 9. everything survives a reload; history entries can be deleted
  await page.reload(); await page.waitForSelector('#denList .den', { state: 'attached' }); await page.waitForTimeout(400);
  expect(await total() === '5859' && await page.inputValue('#due') === '347.50', 'counts and change inputs survive a reload');
  expect(await page.$eval('#tabChange', e => e.getAttribute('aria-selected')) === 'true', 'open tab is remembered');
  await page.click('#tabHistory'); await settle();
  expect((await page.$$('#histList .h-item')).length === 1, 'history survives a reload');
  await page.click('#histList .h-del'); await settle();
  expect((await page.$$('#histList .h-item')).length === 0 && await txt('#histEmpty') === t('hist_empty'), 'history entry deleted');
  await page.click('#tabCount'); await settle();

  // 10. outside India: the country's own notes and coins, starting cash, what goes to the bank; India and what was saved there stay as they are
  const BY = require('../world/regions.js').BY, P = 'edu.cash-counter.';
  const saved = () => page.evaluate((p) => JSON.stringify(Object.keys(localStorage).filter((k) => k.indexOf(p) === 0 && k.indexOf(p + 'w_') !== 0).sort().map((k) => [k, localStorage[k]])), P);
  const seen = () => page.evaluate(() => { const c = document.querySelector('#app').cloneNode(true); c.querySelectorAll('[data-in], .edu-about, .edu-related').forEach((e) => e.remove()); return c.textContent + [...document.querySelectorAll('#app input, #app [title], #app [aria-label]')].map((e) => ' ' + (e.value || '') + ' ' + (e.placeholder || '') + ' ' + e.title + ' ' + (e.getAttribute('aria-label') || '')).join(''); });
  const list = () => page.$$eval('#denList .den', (l) => l.map((e) => e.dataset.id).join(' '));
  const visit = async (c) => { await page.evaluate((r) => localStorage.setItem('edu.region', JSON.stringify(r)), BY[c]); await page.reload(); await page.waitForSelector('#start', { state: 'attached' }); await page.waitForTimeout(250); };
  const INDIAN = /₹|rupee|paise|lakh|crore|WhatsApp|denomination|bill book|\bRs\b|undefined|NaN/i;
  expect(!(await page.$('#start')) && !(await page.$('#pick')) && !(await page.$('#btnBlank')) && !(await page.$('#rolls')), 'India: none of the parts for abroad');
  const india = await saved(), was = JSON.parse(JSON.parse(india).find((x) => /state$/.test(x[0]))[1]);
  expect(Object.keys(was).sort().join() === 'by,counts,custom,date,due,expected,given,note,tab', 'India: the same saved data as before: ' + Object.keys(was).join());

  await visit('US');
  expect((await page.textContent('.edu-title')).includes('Cash Drawer Counter'), 'US: its name');
  expect(await list() === 'n100 n50 n20 n10 n5 n1 c0.25 c0.1 c0.05 c0.01', 'US: bills and coins people have: ' + await list());
  expect(await total() === '0', 'US: nothing of the count in India');
  await count('n20', '12'); await count('n10', '8'); await count('n5', '10'); await count('n1', '35'); await count('c0.25', '41'); await count('c0.1', '3'); await count('c0.01', '7');
  // 240 + 80 + 50 + 35 = 405; 10.25 + 0.30 + 0.07 = 10.62
  expect(await total() === '415.62' && await txt('#grand') === '$415.62', 'US: 415.62, got ' + await total());
  expect(await txt('#amtNotes') === '$405.00' && await txt('#amtCoins') === '$10.62' && await txt('.den[data-id="c0.25"] .num') === '25¢', 'US: bills $405.00, coins $10.62');
  await page.fill('#start', '150'); await settle();
  // 265.62 out: 12 × 20 = 240, 2 × 10 = 20, 1 × 5, 0.62 = 2 quarters + 1 dime + 2 pennies
  const bank = () => page.$$eval('#bankList li', (l) => l.map((e) => e.dataset.id + 'x' + e.dataset.n).join(' '));
  expect(await data('#bankOut', 'out') === '26562' && await bank() === 'n20x12 n10x2 n5x1 c0.25x2 c0.1x1 c0.01x2', 'US: take out 265.62: ' + await bank());
  expect((await txt('#bankKeep')).includes('$150.00') && await txt('#diff') === '', 'US: 150 stays, no over or short before the sales are typed');
  await page.fill('#expected', '270.62'); await settle();
  expect(await data('#diff', 'diff') === '-500' && await txt('#diff') === t('diff_short', { amt: '$5.00' }), 'US: 150 + 270.62 should be there: short by $5.00, got ' + await txt('#diff'));
  await page.fill('#expected', '$265.12'); await settle(); expect(await data('#diff', 'diff') === '50', 'US: a dollar sign is understood, over by $0.50');
  await page.fill('#start', '99999'); await settle(); expect(await bank() === '' && /\$99,583\.38/.test(await txt('#bankOut')), 'US: less than the starting cash: ' + await txt('#bankOut'));
  await page.fill('#start', '150'); await settle();
  // full rolls: a roll of quarters is 40 × 25¢ = $10
  await page.check('#rolls'); await settle(); await count('r0.25', '2'); await count('r0.01', '1');
  expect(await total() === '436.12' && await data('#nCoins', 'n') === String(51 + 80 + 50), 'US: two rolls of quarters and one of pennies: ' + await total() + ', coins ' + await data('#nCoins', 'n'));
  await page.uncheck('#rolls'); await settle(); expect(await total() === '415.62', 'US: rolls off again');
  // choose: $2 bill on, pennies off
  await page.click('#addDen summary'); await page.click('#pick [data-id="n2"]'); await settle();
  expect(/n5 n2 n1/.test(await list()), 'US: the $2 bill stands in its place'); await page.click('#pick [data-id="c0.01"]'); await settle();
  expect(!/c0\.01/.test(await list()) && await total() === '415.55', 'US: without pennies: ' + await total());
  await page.fill('#newVal', '0.5'); await page.selectOption('#newKind', 'c'); await page.click('#btnAddDen'); await settle(); expect(/c0\.5 c0\.25/.test(await list()), 'US: a value typed by hand');
  await page.fill('#newVal', '20'); await page.selectOption('#newKind', 'n'); await page.click('#btnAddDen'); await settle(); expect(await txt('#denErr') !== '', 'US: a value that is there already is refused');
  // the printed sheet, also blank
  const sheet = await txt('#slip'); expect(/\$20[^$]*12\$240\.00/.test(sheet) && /Starting cash\$150\.00/.test(sheet) && !INDIAN.test(sheet), 'US: the sheet: ' + sheet.slice(0, 200));
  await page.evaluate(() => { window.__p = 0; window.print = () => { window.__p++; window.__blank = document.querySelector('#slip').textContent; }; });
  await page.click('#btnBlank'); await settle(); const blank = await page.evaluate(() => [window.__p, window.__blank]); expect(blank[0] === 1 && /\$100/.test(blank[1]) && !/415/.test(blank[1]), 'US: a blank sheet has every value and no counts');
  await page.waitForTimeout(600);
  await page.click('#btnSave'); await settle();
  const row = (await page.evaluate(() => window.CASH.historyCsv())).split(/\r?\n/)[1]; expect(/,415\.55,150,415\.12,0\.43,265\.\d\d?,65,/.test(row), 'US: the row for a spreadsheet: ' + row);
  await page.click('#tabChange'); await page.fill('#due', '13.37'); await page.fill('#given', '20'); await settle();
  expect(await data('#chAmt', 'change') === '663' && await breakup() === 'n5x1 n1x1 c0.5x1 c0.1x1' && (await txt('#chPaise')).includes('$0.03'), 'US: 6.63 without pennies: ' + await breakup() + ' ' + await txt('#chPaise'));
  await page.click('#tabCount'); const us = await seen(); expect(!INDIAN.test(us), 'US: nothing Indian: ' + (INDIAN.exec(us) || ''));
  expect(/[A-Z][a-z]{2} \d{1,2}, \d{4}/.test(sheet), 'US: the date as people write it there');

  await visit('GB'); expect(await total() === '0' && await list() === 'n50 n20 n10 n5 c2 c1 c0.5 c0.2 c0.1 c0.05 c0.02 c0.01', 'United Kingdom: its own list and count: ' + await list());
  await page.click('#btnSample'); await settle(); const gb = await seen(); expect(!INDIAN.test(gb) && /Till count sheet/.test(gb) && (lang !== 'en' || /£50 note/.test(gb)) && /50p/.test(gb) && !/\bbills?\b/i.test(gb), 'United Kingdom: notes, pence and a till: ' + (/\bbills?\b/i.exec(gb) || INDIAN.exec(gb) || ''));
  expect(+(await data('#diff', 'diff')) < 0 && !(await page.$('#rolls')), 'United Kingdom: the example is a little short');
  await visit('DE'); expect(/^n200 n100 n50/.test(await list()) && await page.$('#pick [data-id="n500"][aria-pressed="false"]') !== null, 'Germany: euro, the 500 note only to choose');
  await page.click('#start'); await page.keyboard.type('12,50'); await count('n20', '1'); expect(await page.inputValue('#start') === '12.50' && await data('#bankOut', 'out') === '0' && (await txt('#bankKeep')).includes('€20.00'), 'Germany: 12,50 is understood; one 20 note cannot leave 12.50: ' + await txt('#bankKeep'));
  await visit('JP'); await count('n1000', '3'); await count('c500', '1'); expect(await txt('#grand') === '¥3,500', 'Japan: yen without decimals: ' + await txt('#grand'));
  await page.fill('#start', '10.5'); await settle(); expect(await txt('#expErr') !== '', 'Japan: no decimals'); await page.fill('#start', '');
  await visit('NG'); expect(await list() === 'n1000 n500 n200 n100 n50 n20 n10 n5' && await page.$('#pick [data-id="c2"][aria-pressed="false"]') !== null && (await txt('#pickSrc')).includes('cbn.gov.ng'), 'Nigeria: its eight notes, the coins only to choose: ' + await list());
  await count('n1000', '3'); await count('n5', '7'); expect(await total() === '3035' && /₦3,035\.00/.test(await txt('#grand')), 'Nigeria: ' + await txt('#grand')); await page.click('#btnClear'); await settle();
  // long amounts on a phone: the value of a note never runs into the button beside it
  const size = page.viewportSize(); await page.setViewportSize({ width: 390, height: 844 });
  const touch = () => page.$$eval('.den', (l) => l.filter((d) => { const r = document.createRange(); r.selectNodeContents(d.querySelector('.den-name .num')); return r.getBoundingClientRect().right > d.querySelector('button').getBoundingClientRect().left; }).map((d) => d.dataset.id).join(' '));
  for (const c of ['JP', 'NG', 'ID', 'VN']) { await visit(c); if (await page.isVisible('#btnSample')) await page.$eval('#btnSample', (e) => e.click()); else for (let i = 0; i < 5; i++) await page.evaluate((k) => document.querySelectorAll('#pick [data-id]')[k].click(), i); await settle(); const over = await touch(); expect((await list()) !== '' && over === '', c + ' on a phone: too wide: ' + over); }
  await page.setViewportSize(size); await visit('NG'); await page.$eval('#btnClear', (e) => e.click()); await settle();
  await visit('AE'); expect(await list() === '' && !(await page.isVisible('#btnSample')) && (await txt('#pickSrc')).includes('AED'), 'a country without a list: nothing is claimed, the visitor taps');
  for (const x of ['n100', 'n50', 'n10', 'c1', 'c0.5']) await page.click(`#pick [data-id="${x}"]`); await count('n50', '2'); await count('c0.5', '3');
  expect(await total() === '101.5' && await list() === 'n100 n50 n10 c1 c0.5', 'its own list: ' + await list() + ' ' + await total());
  await visit('AE'); expect(await list() === 'n100 n50 n10 c1 c0.5' && await total() === '101.5', 'and it is remembered');
  await visit('KW'); await page.fill('#newVal', '0.25'); await page.click('#btnAddDen'); await settle(); await count('n0.25', '3'); expect(/0\.750/.test(await txt('#grand')), 'Kuwait: three decimals: ' + await txt('#grand'));

  await page.evaluate(() => localStorage.removeItem('edu.region')); await page.reload(); await page.waitForSelector('#denList .den', { state: 'attached' }); await page.waitForTimeout(300);
  expect(await saved() === india && await total() === '5859' && await list() === 'n500 n200 n100 n50 n20 n10 c20 c10 c5 c2 c1', 'back in India: the count saved there was not touched');
};
