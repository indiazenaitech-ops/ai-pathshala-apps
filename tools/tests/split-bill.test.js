/* Interaction test for Split Bill & Trip Expenses (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, lang, expect, t }) {
  const settle = () => page.waitForTimeout(150);
  const nets = async () => page.$$eval('#balList .bal', els => els.map(e => ({ id: e.dataset.member, net: +e.dataset.net, name: e.querySelector('.bal-name').textContent })));
  const plan = async () => page.$$eval('#settleList .settle', els => els.map(e => ({ from: e.dataset.from, to: e.dataset.to, amt: +e.dataset.amt })));

  // 1. the example group is useful at once: 3 members, 4 expenses, 2 transfers and totals that reconcile
  await page.waitForSelector('#balList .bal');
  let b = await nets();
  expect(b.length === 3, 'example group has 3 members');
  expect(b.reduce((s, x) => s + x.net, 0) === 0, 'example nets sum to zero');
  expect((await plan()).length === 2, 'example settles in 2 transfers');
  expect((await page.textContent('#stTotal')).replace(/\s/g, '') === '₹11,149.50', 'example total ₹11,149.50, got ' + (await page.textContent('#stTotal')));
  expect(await page.isVisible('#exNote'), 'example note shown');

  // 2. a fresh group: A, B, C
  await page.click('#btnNewGroup');
  await page.fill('#grpName', 'Test trip');
  await page.click('#btnGrpOk');
  await settle();
  expect(!(await page.isVisible('#exNote')), 'new group is not marked as example');
  for (const [n, u] of [['Asha', 'asha@okbank'], ['Bala', ''], ['Chitra', '']]) {
    await page.fill('#memName', n); await page.fill('#memUpi', u); await page.click('#btnAddMember'); await settle();
  }
  expect((await page.$$('#memList .mem')).length === 3, '3 members added');
  // duplicate name is refused
  await page.fill('#memName', 'asha'); await page.click('#btnAddMember'); await settle();
  expect((await page.textContent('#memMsg')).trim() === t('err_dup_member', { name: 'asha' }), 'duplicate member message');
  expect((await page.$$('#memList .mem')).length === 3, 'still 3 members');

  // 3. A pays 900 split equally -> B and C owe 300 each, 2 transfers
  await page.click('#btnAddExpense');
  await page.fill('#exTitle', 'Taxi');
  await page.fill('#exAmount', '900');
  await page.selectOption('#exPayer', { index: 0 });
  await page.click('#btnSaveExpense');
  await settle();
  b = await nets();
  const A = b[0], B = b[1], C = b[2];
  expect(A.net === 60000 && B.net === -30000 && C.net === -30000, 'nets after 900 equal split: ' + JSON.stringify(b.map(x => x.net)));
  let p = await plan();
  expect(p.length === 2 && p.every(x => x.to === A.id && x.amt === 30000), '2 transfers of ₹300 to A, got ' + JSON.stringify(p));
  const upi = await page.$eval('#settleList .settle a[href^="upi://"]', a => a.getAttribute('href'));
  expect(upi === 'upi://pay?pa=asha%40okbank&pn=Asha&am=300.00&cu=INR&tn=' + encodeURIComponent(t('upi_note', { group: 'Test trip' }).slice(0, 50)), 'UPI deep link, got ' + upi);
  expect((await page.$$('#settleList a[href^="https://wa.me/"]')).length === 2, 'WhatsApp reminder per transfer');

  // 4. paise rounding: 1000 split 3 ways must reconcile exactly
  await page.click('#btnAddExpense');
  await page.fill('#exTitle', 'Snacks');
  await page.fill('#exAmount', '1000');
  await page.selectOption('#exPayer', { index: 1 });
  await page.click('#btnSaveExpense');
  await settle();
  b = await nets();
  expect(b.reduce((s, x) => s + x.net, 0) === 0, 'nets reconcile to the paisa after a 3-way split of 1000');
  expect(await page.$eval('#expList', el => el.querySelectorAll('.exp').length) === 2, '2 expenses listed');

  // 5. restaurant bill with 5% GST splits in proportion
  await page.click('#btnAddExpense');
  await page.fill('#exTitle', 'Dinner');
  await page.selectOption('#exPayer', { index: 2 });
  await page.click('#mode-items');
  await settle();
  const setItem = async (idx, name, price, qty, who) => {
    const row = `#itemList .item[data-item="${idx}"]`;
    await page.fill(row + ' .name', name); await page.fill(row + ' .price', price); await page.fill(row + ' .qty', qty);
    for (const w of who) await page.click(`${row} .who-chips .chip:nth-of-type(${w})`);
  };
  await setItem(0, 'Biryani', '300', '1', [1]);          // Asha 300
  await page.click('#btnAddItem');
  await setItem(1, 'Dal', '100', '1', [2]);              // Bala 100
  await page.fill('#exGst', '5');
  await settle();
  const bill = (await page.textContent('#billSum')).replace(/\s/g, '');
  expect(bill.includes('₹420'), 'bill total 400 + 5% = ₹420, got ' + bill);
  expect(bill.includes('₹315') && bill.includes('₹105'), 'GST shared in proportion: Asha 315, Bala 105; got ' + bill);
  await page.click('#btnSaveExpense');
  await settle();
  b = await nets();
  // Chitra paid 420: Asha owes 315, Bala owes 105 from this bill
  expect(b[2].net === -30000 - 33333 - 33334 + 42000 || b.reduce((s, x) => s + x.net, 0) === 0, 'nets still reconcile');
  expect(b.reduce((s, x) => s + x.net, 0) === 0, 'nets sum to zero after restaurant bill');
  expect(await page.$eval('#expList', el => el.querySelectorAll('.exp').length) === 3, '3 expenses listed');
  expect((await page.textContent('#stTotal')).replace(/\s/g, '') === '₹2,320', 'total spent ₹2,320, got ' + (await page.textContent('#stTotal')));

  // 6. removing a member who still owes is refused
  const before = (await page.$$('#memList .mem')).length;
  await page.click('#memList .mem:nth-child(2) .iconbtn.danger');
  await settle();
  expect((await page.$$('#memList .mem')).length === before, 'member with a balance is not removed');
  expect((await page.textContent('#memMsg')).trim().length > 0, 'explains why the member cannot be removed');

  // 7. mark the first transfer as paid -> one transfer fewer, state survives reload
  p = await plan();
  const n0 = p.length;
  await page.click('#settleList .settle button.btn');
  await settle();
  expect((await plan()).length === n0 - 1, 'one transfer fewer after marking paid');
  expect(await page.$eval('#expList', el => el.querySelectorAll('.exp.settle').length) === 1, 'settlement recorded in the list');
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(900);
  expect(await page.$eval('#expList', el => el.querySelectorAll('.exp').length) === 4, 'state restored after reload');
  expect((await page.inputValue('#grpSel')) !== '', 'group selected after reload');

  // 8. a member added later is not charged for an earlier restaurant bill whose items were for "everyone"
  const netsBefore = (await nets()).map(x => x.net);
  await page.fill('#memName', 'Dev'); await page.click('#btnAddMember'); await settle();
  const after = await nets();
  expect(after.length === netsBefore.length + 1 && after[after.length - 1].net === 0, 'new member owes nothing for old bills');
  expect(after.slice(0, -1).every((x, i) => x.net === netsBefore[i]), 'old balances unchanged by a new member');


  // 9. India has no tip calculator, no tip buttons, 5 % GST in a new bill, UPI and WhatsApp
  const { BY } = require('../world/regions');
  const visit = async (c) => {
    const r = c && BY[c];
    await page.evaluate((v) => {
      Object.keys(localStorage).filter((k) => k.indexOf('edu.split-bill.') === 0).forEach((k) => localStorage.removeItem(k));
      if (v) localStorage.setItem('edu.region', v); else localStorage.removeItem('edu.region');
    }, r ? JSON.stringify({ c: r.c, n: r.n, cur: r.cur, s: r.s, d: r.d, tag: r.tag, tel: r.tel, k: r.k, p: r.p }) : '');
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(600);
  };
  const txt = async (sel) => (await page.textContent(sel)).replace(/\s/g, '');
  const openBill = async () => { await page.click('#btnAddExpense'); await page.click('#mode-items'); await settle(); };
  await visit('');
  expect(await page.$('#tipCard') === null, 'India: no tip calculator'); expect(await txt('#stTotal') === '₹11,149.50', 'India: the example adds up to ₹11,149.50');
  await openBill(); expect(await page.inputValue('#exGst') === '5' && await page.inputValue('#exSc') === '0' && await page.$('#exTips') === null, 'India: 5 % GST, no tip buttons');
  expect((await page.textContent('label[for="exSc"]')) === await page.evaluate((l) => window.APP_STRINGS[l].f_service, lang), 'India: service charge');
  expect(await page.$$eval('#settleList a.btn-wa', (a) => a.length) > 0 && await page.$('.remind') === null && await page.isVisible('#memUpi'), 'India: WhatsApp reminders and UPI');

  // 10. Abroad the tip calculator comes first: amount, tip, people, each pays
  await visit('US');
  expect(await page.$eval('main', (m) => { const c = m.querySelectorAll('.card'); return c[0].id; }) === 'tipCard', 'US: the tip calculator is the first card');
  expect(await txt('#tpEach') === '$35.40' && await txt('#tpTip') === '$10.80' && await txt('#tpTotal') === '$70.80', 'US: $60, 18 %, 2 people is $35.40 each, got ' + await txt('#tpEach'));
  expect(await page.$$eval('#tpChips .chip', (a) => a.map((x) => x.textContent).join(' ')) === '15% 18% 20% 25%', 'US: 15, 18, 20 and 25 %');
  await page.fill('#tpBill', '84.50'); await page.click('#tpChips .chip[data-p="20"]'); await page.fill('#tpPeople', '1');
  expect(await txt('#tpEach') === '$101.40' && await txt('#tpTip') === '$16.90' && await page.getAttribute('#tpChips .chip[data-p="20"]', 'aria-pressed') === 'true', 'US: one person, 20 % of $84.50 is $16.90');
  await page.fill('#tpPeople', '3'); expect(await txt('#tpEach') === '$33.80', 'US: three people pay $33.80');
  await page.check('#tpRound'); expect(await txt('#tpEach') === '$34' && await txt('#tpTotal') === '$102' && await txt('#tpTip') === '$17.50' && /20\.7/.test(await page.textContent('#tpNote')), 'US: rounded up to $34 each, the tip is then 20.7 %');
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(500); expect(await txt('#tpEach') === '$34', 'US: the numbers are still there after a reload'); await page.uncheck('#tpRound');
  await page.fill('#tpPct', '12.5'); expect(await txt('#tpTip') === '$10.56', 'US: a tip of your own, 12.5 % of $84.50 (cents rounded), got ' + await txt('#tpTip'));
  await page.fill('#tpPct', '150'); expect((await page.textContent('#tpNote')).trim().length > 0 && await page.isDisabled('#tpCopy'), 'US: 150 % is refused with words');
  await page.fill('#tpBill', ''); await page.fill('#tpPct', '18'); expect(await txt('#tpEach') === '$0', 'US: nothing typed is $0'); expect(await page.isDisabled('#tpCopy'), 'US: nothing to copy yet');
  // each always covers the bill, and is never more than a cent per person too much
  const off = await page.evaluate(() => { let w = ''; for (let i = 0; i < 4000 && !w; i++) { const b = Math.floor(Math.random() * 90000) + 1, p = Math.floor(Math.random() * 40), n = 1 + Math.floor(Math.random() * 12), r = SPLIT.tipCalc(b, p, n, false), u = SPLIT.tipCalc(b, p, n, true); if (r.total !== b + r.tip || r.each * n < r.total || r.each * n - r.total >= n || u.each % 100 || u.each * n !== b + u.tip || u.tip < r.tip) w = [b, p, n].join(); } return w; });
  expect(!off, 'US: 4,000 random bills are covered to the cent: ' + off);
  // the restaurant bill says tip, starts without tax, and has the same buttons
  await openBill(); expect(await page.inputValue('#exGst') === '0', 'US: no tax until you type one'); await page.locator('#itemList .price').first().fill('50'); await page.click('#exTips .chip[data-p="20"]');
  expect(await page.inputValue('#exSc') === '20' && /60/.test(await page.textContent('#billSum .tot')), 'US: 20 % tip on $50 makes $60');
  if (lang === 'en') {
    expect((await page.textContent('label[for="exSc"]')) === 'Tip %' && /Tip 20%/.test(await page.textContent('#billSum')), 'US: it is called a tip');
    const all = await page.evaluate(() => [...document.querySelectorAll('#tipCard, .grp, .sb-layout, .help, .edu-intro, .privacy')].map((e) => { const c = e.cloneNode(true); c.querySelectorAll('[data-in]').forEach((x) => x.remove()); return c.textContent + [...c.querySelectorAll('[placeholder]')].map((x) => x.placeholder).join(' '); }).join(' '));
    expect(!/service charge|UPI|GST|hisaab|paisa|hostel|₹|undefined/i.test(all), 'US: no word from India: ' + (/.{15}(service charge|UPI|GST|hisaab|paisa|hostel|₹|undefined).{15}/i.exec(all) || [''])[0]);
  }
  expect(await page.$$eval('.remind', (a) => a.length) > 0 && await page.isHidden('#btnWaSummary'), 'US: a reminder without WhatsApp');
  await visit('GB'); expect(await page.$$eval('#tpChips .chip', (a) => a.map((x) => x.dataset.p).join(' ')) === '0 5 10 15 18 20 25' && await page.inputValue('#tpPct') === '10' && await txt('#tpEach') === '£33', 'UK: 10 % first, £33 each, got ' + await txt('#tpEach'));
  expect(await page.$$eval('#settleList a.btn-wa', (a) => a.length) > 0, 'UK: WhatsApp reminders');
  await visit('DE'); await page.click('#tpBill'); await page.keyboard.type('47,50'); expect(await page.inputValue('#tpBill') === '47.50' && await txt('#tpTip') === '€4.75', 'Germany: 47,50 typed with a comma is €47.50, got ' + await page.inputValue('#tpBill'));
  await visit('JP'); expect(await page.inputValue('#tpPct') === '0' && await txt('#tpEach') === '¥2,400', 'Japan: no tip to start with, got ' + await txt('#tpEach')); await page.fill('#tpPeople', '7'); expect(!/\./.test(await txt('#tpEach')), 'Japan: whole yen, got ' + await txt('#tpEach'));
  // a currency without small coins: every sum of a restaurant bill is whole, and the parts still add up
  await openBill(); await page.locator('#itemList .price').first().fill('4703'); await page.fill('#exGst', '10'); await page.fill('#exSc', '0'); await settle();
  const yen = await page.textContent('#billSum'); expect(!/\d\.\d/.test(yen) && /5,173/.test(yen), 'Japan: 4,703 yen and 10 % are 5,173 whole yen, got ' + yen.replace(/\s+/g, ' '));
  // the first numbers of a country are not kept: after a change of country the calculator starts with those of the new one
  await visit('US'); await page.evaluate((v) => localStorage.setItem('edu.region', v), JSON.stringify(BY.JP)); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(500);
  expect(await page.inputValue('#tpPct') === '0' && await txt('#tpEach') === '¥2,400', 'US, then Japan: nothing typed, so it starts as in Japan, got ' + await txt('#tpEach'));
  await visit(''); expect(await page.$('#tipCard') === null && await txt('#stTotal') === '₹11,149.50', 'back in India: as before');
};
