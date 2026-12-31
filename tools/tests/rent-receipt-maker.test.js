/* Interaction test for the Rent Receipt Maker (run by tools/verify.js in en and hi).
   Every figure is worked out by hand here, not by the app. */
module.exports = async function ({ page, lang, expect }) {
  const set = async (sel, v) => { await page.fill(sel, String(v)); await page.waitForTimeout(60); };
  const total = () => page.$eval('#sumTotal', (e) => Number(e.dataset.value));
  const count = () => page.$eval('#sumTotal', (e) => Number(e.dataset.count));
  const nRc = () => page.$$eval('#pages .rc', (r) => r.length);
  const panState = () => page.$eval('#panNote', (e) => e.dataset.state);

  await page.waitForSelector('#pages .rc', { timeout: 10000 });
  /* defaults: sample, full tax year, ₹15,000 -> 12 receipts, ₹1,80,000 */
  expect(await count() === 12 && await total() === 180000, 'default 12 x 15,000 = 1,80,000, got ' + await count() + ' / ' + await total());
  expect(!(await page.$eval('#sampleBanner', (e) => e.hidden)), 'sample banner while names are empty');

  /* 1) the spec case: Tax Year 2026-27, April-March, ₹15,000, raise to ₹16,000 from November
        April-October = 7 x 15,000 = 1,05,000; November-March = 5 x 16,000 = 80,000; total 1,85,000 */
  await page.selectOption('#ty', '2026');
  await page.selectOption('#fromM', '0');
  await page.selectOption('#toM', '11');
  await set('#tenant', 'Rahul Verma');
  await set('#landlord', 'Meena Iyer');
  await set('#address', 'House 12, Sector 5, Indore 452010');
  await set('#rent', '15000');
  await page.click('#addChange');
  await page.selectOption('#changes select', '7');           // index 7 = November
  await set('#changes .chg-rent', '16,000');
  expect(await count() === 12, '12 receipts, got ' + await count());
  expect(await nRc() === 12, '12 receipts in the preview, got ' + await nRc());
  expect(await total() === 185000, 'total rent 1,85,000, got ' + await total());
  expect((await page.textContent('#sumWords')).trim() === 'Rupees One Lakh Eighty Five Thousand Only', 'words: ' + await page.textContent('#sumWords'));
  const rcs = await page.$$eval('#pages .rc', (r) => r.map((x) => x.textContent));
  expect(rcs[6].includes('15,000') && rcs[6].includes('Rupees Fifteen Thousand Only'), 'October receipt 15,000 in words: ' + rcs[6].slice(0, 160));
  expect(rcs[7].includes('16,000') && rcs[7].includes('Rupees Sixteen Thousand Only'), 'November receipt 16,000 in words: ' + rcs[7].slice(0, 160));
  expect(rcs[0].includes('30/04/2026') && rcs[10].includes('28/02/2027') && rcs[11].includes('31/03/2027'), 'last-day dates incl. February 2027');
  const nos = await page.$$eval('#pages .rc-no', (n) => n.map((x) => x.textContent));
  expect(nos[0] === 'RR-01' && nos[11] === 'RR-12', 'receipt numbers RR-01..RR-12: ' + nos.join(','));
  expect(rcs[0].includes('Rahul Verma') && rcs[0].includes('Meena Iyer'), 'names printed');
  expect(await page.$eval('#sampleBanner', (e) => e.hidden), 'typing names hides the sample banner');

  /* 2) PAN rule: 1,85,000 > 1,00,000 and no PAN -> warning */
  expect(await panState() === 'need', 'PAN needed warning, got ' + await panState());
  expect(await page.$eval('#panNote', (e) => e.classList.contains('warning') && !e.hidden), 'PAN note shown as a warning');
  /* soft format check */
  await set('#pan', 'abc12');
  expect(!(await page.$eval('#panBad', (e) => e.hidden)), 'bad PAN format warns');
  await set('#pan', 'abcpi1234k');
  expect(await page.$eval('#panBad', (e) => e.hidden), 'valid PAN (any case) accepted');
  expect(await panState() === 'have', 'PAN given -> ok state');
  expect((await page.textContent('#pages .rc-pan')) === 'ABCPI1234K', 'PAN printed in capitals');

  /* 3) layout: 3 per page -> 4 pages; 1 per page -> 12 pages; print gets the pages */
  expect((await page.$$eval('#pages .pg', (p) => p.length)) === 4, '4 A4 pages at 3 per page');
  await page.click('[data-layout="1"]');
  expect((await page.$$eval('#pages .pg', (p) => p.length)) === 12, '12 pages at 1 per page');
  await page.click('[data-layout="3"]');
  await page.evaluate(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
  await page.click('#printBtn');
  expect(await page.evaluate(() => window.__printed === 1) && (await page.$$eval('#printRoot .pg', (p) => p.length)) === 4, 'print root has 4 pages');

  /* 4) revenue stamp: cash above 5,000 only */
  expect((await page.$$('#pages .rc-stamp')).length === 0, 'no stamp for UPI');
  await page.click('[data-mode="cash"]');
  expect((await page.$$('#pages .rc-stamp')).length === 12, 'stamp box on all 12 cash receipts');
  /* cheque numbers run on */
  await page.click('[data-mode="cheque"]');
  await set('#chqNo', '000451');
  const rc2 = await page.$$eval('#pages .rc', (r) => r.map((x) => x.textContent));
  expect(rc2[0].includes('000451') && rc2[2].includes('000453'), 'cheque numbers +1 per month');
  expect((await page.$$('#pages .rc-stamp')).length === 0, 'no stamp for cheque');

  /* 5) HRA exemption (old regime), Pune is a 50% city from Tax Year 2026-27:
        basic 4,80,000; HRA 2,16,000; rent 1,85,000 -> limits 2,16,000 / 1,85,000 - 48,000 = 1,37,000 / 2,40,000 -> 1,37,000 */
  await page.click('#tab-hra');
  await set('#hBasic', '480000');
  await set('#hHra', '216000');
  await page.click('#hUseRec');
  await page.selectOption('#hCity', 'pune');
  await page.waitForTimeout(60);
  const ex = () => page.$eval('#hExempt', (e) => [Number(e.dataset.value), Number(e.dataset.taxable)]);
  let e = await ex();
  expect(e[0] === 137000 && e[1] === 79000, 'HRA exempt 1,37,000 taxable 79,000, got ' + e);
  /* basic 3,00,000, other city: 40% = 1,20,000 is the smallest (rent - 10% = 1,55,000) */
  await set('#hBasic', '300000');
  await page.selectOption('#hCity', 'other');
  await page.waitForTimeout(60);
  e = await ex();
  expect(e[0] === 120000 && e[1] === 96000, '40% limit 1,20,000, got ' + e);
  expect((await page.$$eval('#hWork tr.min', (r) => r.length)) === 1, 'smallest limit marked');
  /* Pune was 40% before Tax Year 2026-27 */
  const old = await page.evaluate(() => [RRM.calcHRA(480000, 300000, 300000, 'pune', 2025).exempt, RRM.calcHRA(480000, 300000, 300000, 'pune', 2026).exempt, RRM.calcHRA(480000, 300000, 40000, 'delhi', 2026).exempt]);
  expect(JSON.stringify(old) === JSON.stringify([192000, 240000, 0]), 'metro by year + rent below 10%: ' + JSON.stringify(old));
  await page.click('#tab-rec');

  /* 6) edge cases: one-month range, rent 0, very large rent */
  await page.selectOption('#fromM', '5');
  await page.selectOption('#toM', '5');
  expect(await count() === 1 && await total() === 15000 && await panState() === 'not', 'one month: 1 receipt, 15,000, PAN not needed');
  await set('#rent', '0');
  expect(await count() === 0 && !(await page.$eval('#rentZero', (e) => e.hidden)) && await nRc() === 0, 'rent 0 -> no receipts, message shown');
  await set('#rent', '');
  expect(await count() === 0, 'blank rent -> no receipts, no crash');
  await set('#rent', '99,99,99,999');
  expect((await page.textContent('#sumWords')).startsWith('Rupees Ninety Nine Crore'), 'crore in words: ' + await page.textContent('#sumWords'));

  /* 7) save the tenant, reset, load it back */
  await set('#rent', '15000');
  await page.selectOption('#fromM', '0');
  await page.selectOption('#toM', '11');
  await page.click('#setSave');
  const opts = await page.$$eval('#setPick option', (o) => o.map((x) => x.textContent));
  expect(opts.some((o) => o.includes('Rahul Verma')), 'saved tenant listed: ' + opts.join(' | '));
  const sum = await page.evaluate(() => RRM.summaryText());
  expect(sum.includes('1,85,000') && sum.includes('ABCPI1234K') && sum.split('\n').length > 12, 'WhatsApp summary has total, PAN and 12 months');
  await page.click('#resetBtn');
  await page.waitForTimeout(80);
  expect(await total() === 180000 && (await page.inputValue('#tenant')) === '', 'reset back to defaults');

  /* 8) no sideways scroll at phone width */
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over <= 2, 'no horizontal overflow at 390px, got ' + over);
  await page.setViewportSize({ width: 1280, height: 800 });

  /* 9) India: nothing from the version for abroad is shown or saved */
  const seen = () => page.evaluate(() => ['#tabs', '#pan', '#ty', '[data-mode=upi]', '[data-stamp=auto]', '#weekField', '#addExtra', '#paperField', '#refBox', '[data-mode=card]', '[data-mode=app]', '[data-mode=mo]', '#sumOwed', '#weekRow'].map((q) => { const e = document.querySelector(q), v = e.closest('.edu-view-off'); if (v) v.classList.remove('edu-view-off'); const on = e.getClientRects().length > 0; if (v) v.classList.add('edu-view-off'); return on ? 1 : 0; }).join(''));
  expect((await seen()) === '11111000000000', 'India: PAN, tax year, UPI and stamp are there, nothing else: ' + await seen());
  await page.fill('#rent', '15000.6'); await page.waitForTimeout(80);
  const kept = await page.evaluate(() => { const s = EDU.store('rent-receipt-maker'), f = s.get('form'); return [Object.keys(f).sort().join(), f.rent, s.get('form_w') === null || s.get('form_w') === undefined].join(' '); });
  expect(kept === 'address,changes,chqBank,chqNo,chqSeries,from,landlord,layout,mode,org,pan,prefix,rd,rday,rent,rlang,stamp,startNo,tenant,to,ty 15001 true', 'India: saved data as before: ' + kept);
  expect(!(await page.$('#pageRule')), 'India: A4 as before');

  /* 10) abroad: plain receipts with the money, paper and dates of the country */
  const BY = require('../world/regions').BY, home = page.url().split('#')[0];
  const go = async (c) => {
    await page.evaluate((r) => { localStorage.setItem('edu.region', JSON.stringify(r)); EDU.store('rent-receipt-maker').remove('form_w'); EDU.store('rent-receipt-maker').remove('sets_w'); localStorage.removeItem('edu.paper'); Storage.prototype.setItem = () => {}; }, { c: BY[c].c, n: BY[c].n, cur: BY[c].cur, s: BY[c].s, d: BY[c].d, tag: BY[c].tag, tel: BY[c].tel, k: BY[c].k, p: BY[c].p });
    await page.goto('about:blank'); await page.goto(home); await page.waitForSelector('#pages .rc', { timeout: 15000 }); await page.waitForTimeout(150);
  };
  const rcText = () => page.$$eval('#pages .rc', (r) => r.map((x) => x.textContent));
  const pdf = async () => [...(await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1').matchAll(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/g)].map((a) => Math.round(a[1]) + 'x' + Math.round(a[2]));
  const inside = () => page.$$eval('#pages .slot', (a) => a.filter((s) => { const r = s.querySelector('.rc'); return r.scrollHeight > r.clientHeight + 2 || r.offsetTop + r.offsetHeight > s.offsetTop + s.offsetHeight + 1; }).length);
  const Y = new Date().getFullYear(), idx = (y, m) => String(y * 12 + m - 1);
  if (lang === 'en') {
    for (const [c, sign, paper, size, day, name, cheque] of [['US', '$', 'letter', '612x792', 'Jan 1, ' + Y, 'US dollars', 'Check'], ['GB', '£', 'a4', '595x842', '1 Jan ' + Y, 'British pounds', 'Cheque'], ['DE', '€', 'a4', '595x842', null, 'euros', '']]) {
      await go(c);
      const all = await page.evaluate(() => document.title + ' ' + document.querySelector('#app').innerText + [...document.querySelectorAll('#app input, #app textarea')].filter((e) => !e.closest('[data-in]')).map((e) => e.value + ' ' + e.placeholder).join(' '));
      expect(!/HRA|\bPAN\b|UPI|₹|Rupee|Lakh|stamp|Tax year|regime|WhatsApp summary|Sharma|Patil|Pune|\bPG\b/i.test(all), c + ': nothing Indian: ' + (/HRA|\bPAN\b|UPI|₹|Rupee|Lakh|stamp|Tax year|regime|WhatsApp summary|Sharma|Patil|Pune|\bPG\b/i.exec(all) || [''])[0]);
      expect((await seen()).slice(0, 8) === '00000111', c + ': the fields for abroad: ' + await seen());
      expect(await count() === 12 && (await page.textContent('#sumWords')).endsWith(name), c + ': January to December, ' + await page.textContent('#sumWords'));
      const first = (await rcText())[0]; expect(first.includes('January ' + Y) && (!day || first.includes(day)) && first.includes(sign), c + ': first receipt ' + first);
      const modes = await page.$$eval('#modeSeg button', (b) => b.filter((x) => !x.hidden && getComputedStyle(x).display !== 'none').map((x) => x.textContent).join()); expect(modes.includes('Bank transfer') && (cheque ? modes.includes(cheque) : !/che/i.test(modes)) && modes.includes('Money order') === (c === 'US'), c + ': ways to pay ' + modes);
      expect((await page.inputValue('#paper')) === paper, c + ': paper'); await page.evaluate(() => dispatchEvent(new Event('beforeprint'))); const z = await pdf(); expect(z.length === 4 && z.every((x) => x === size), c + ': four pages ' + z.join(' ')); expect(await inside() === 0, c + ': every receipt fits its third of the page');
    }
    /* any start month, a rent change, a late fee, a part payment: by hand
       July Y to June Y+1, 1,250.50 a month; 1,300 from January (6 x 1,250.50 = 7,503.00; 6 x 1,300 = 7,800.00);
       August: late fee 25, paid 1,000 -> due 1,275.50, balance 275.50; total 15,303.00 + 25 - 275.50 = 15,052.50 */
    await go('US');
    await page.selectOption('#fromM', idx(Y, 7)); expect((await page.inputValue('#toM')) === idx(Y + 1, 6) && await count() === 12, 'the same number of months from the new start');
    await set('#tenant', 'Maria Lopez'); await set('#landlord', 'Daniel Fisher'); await set('#rent', '1250.50');
    await page.click('#addChange'); await page.selectOption('#changes select', idx(Y + 1, 1)); await set('#changes .chg-rent', '1,300');
    await page.click('#addExtra'); await page.selectOption('#extras select', idx(Y, 8)); await set('#extras .x-late', '25'); expect((await page.getAttribute('#extras .x-paid', 'placeholder')) === '$1,275.50', 'the amount due stands in the empty field: ' + await page.getAttribute('#extras .x-paid', 'placeholder')); await set('#extras .x-paid', '1000');
    let r = await rcText(); expect(r[1].includes('August ' + Y) && r[1].includes('Received from Maria Lopez the sum of $1,000.00 (One thousand US dollars)') && r[1].includes('Rent: $1,250.50') && r[1].includes('Late fee: $25.00') && r[1].includes('Balance due: $275.50'), 'part payment: ' + r[1]);
    expect(r[0].includes('One thousand two hundred fifty and 50/100 US dollars') && !r[0].includes('Balance') && r[6].includes('January ' + (Y + 1)) && r[6].includes('$1,300.00'), 'cents in words, new rent from January: ' + r[0]);
    expect(await total() === 15052.5 && (await page.textContent('#sumTotal')) === '$15,052.50' && (await page.textContent('#sumOwed')) === 'Balance due: $275.50', 'total ' + await total() + ' ' + await page.textContent('#sumOwed'));
    expect(await inside() === 0, 'the receipt with a balance fits');
    await set('#extras .x-paid', '1300'); expect((await rcText())[1].includes('Paid in advance: $24.50'), 'more than due: ' + (await rcText())[1]);
    await set('#extras .x-paid', '0'); expect(await count() === 11 && !(await page.$eval('#skipped', (e) => e.hidden)), 'nothing paid: no receipt for that month'); await set('#extras .x-paid', ''); expect(await total() === 15328, 'empty: everything paid, 15,303 + 25, got ' + await total());
    await page.click('[data-mode="app"]'); await set('#ref', 'TX-771'); expect((await rcText())[0].includes('Payment app · TX-771'), 'payment reference');
    await page.click('[data-mode="cheque"]'); await set('#chqNo', '0098'); expect((await rcText())[2].includes('Check · Check No. 0100'), 'check numbers: ' + (await rcText())[2]);
    const txt = await page.evaluate(() => RRM.summaryText()); expect(txt.startsWith('Rent receipts July ' + Y + ' to June ' + (Y + 1)) && txt.includes('Total received: $15,328.00') && !txt.includes('*'), 'text to copy: ' + txt.slice(0, 200));
    await page.click('[data-layout="1"]'); await page.selectOption('#paper', 'a4'); await page.evaluate(() => dispatchEvent(new Event('beforeprint'))); let z = await pdf(); expect(z.length === 12 && z[0] === '595x842', 'one per page on A4: ' + z.length + ' ' + z[0]);
    await page.click('#setSave'); await page.waitForTimeout(100); await page.reload(); await page.waitForSelector('#pages .rc'); expect((await page.inputValue('#tenant')) === 'Maria Lopez' && await total() === 15328 && (await page.inputValue('#paper')) === 'a4' && (await page.$$eval('#setPick option', (o) => o.length)) === 2, 'kept after a reload');
    /* weeks: 5 January 2026 is a Monday; 4 receipts of 2 weeks: 5 to 18 Jan, 19 Jan to 1 Feb, 2 to 15 Feb, 16 Feb to 1 Mar */
    await go('AU'); expect((await page.getAttribute('[data-every="w1"]', 'aria-pressed')) === 'true' && (await page.textContent('#rentLbl')) === 'Rent for each period ($)', 'Australia: by the week, ' + await page.textContent('#rentLbl'));
    await page.click('[data-every="w2"]'); await page.fill('#start', '2026-01-05'); await page.dispatchEvent('#start', 'change'); await set('#count', '4'); await set('#rent', '900'); r = await rcText();
    expect(r.length === 4 && r[1].includes('19 Jan 2026 – 1 Feb 2026') && r[3].includes('16 Feb 2026 – 1 Mar 2026') && await total() === 3600 && (await page.isHidden('#monthRow')), 'two weeks each: ' + r[1]); expect(await inside() === 0, 'the longer period fits');
    await set('#tenant', 'Alexandra Konstantinopoulou Papadimitriou'); await set('#landlord', 'Market Street Property Management Pty Ltd'); await set('#address', 'Unit 4, Building C, 120 to 134 Old Market Street North, Adelaide SA 5000, Australia'); await set('#org', 'Market Street Property Management'); await page.click('#addExtra'); await set('#extras .x-late', '35.5'); await set('#extras .x-paid', '500'); await page.selectOption('#paper', 'letter'); expect(await inside() === 0, 'long names, a late fee and a balance fit a third of a Letter page');
    await go('GB'); const say = await page.evaluate(() => [550, 1050, 1, 1200.05, 1000001, 0.5].map((n) => RRM.words(n)).join(' | ')); expect(say === 'Five hundred and fifty British pounds | One thousand and fifty British pounds | One British pound | One thousand two hundred and 05/100 British pounds | One million and one British pounds | Zero and 50/100 British pounds', 'British words: ' + say);
    /* the empty "Amount paid" follows a new rent, a minus is no amount, and Nepal groups as on the rest of the site */
    await go('US'); await page.click('#addExtra'); await set('#rent', '1700'); const due = () => page.getAttribute('#extras .x-paid', 'placeholder'); expect((await due()) === '$1,700.00', 'the amount due follows the rent: ' + await due());
    await set('#rent', '-50'); expect(await count() === 0 && !(await page.$eval('#rentZero', (e) => e.hidden)), 'a rent below zero is no rent');
    await go('NG'); expect((await page.evaluate(() => RRM.words(2500))) === 'Two thousand five hundred Nigerian naira', 'naira has no s: ' + await page.evaluate(() => RRM.words(2500)));
    await go('NP'); await set('#rent', '150000'); expect(/1,50,000\.00/.test((await rcText())[0]), 'Nepal: ' + (await rcText())[0].slice(0, 160));
    /* another country in the middle: the example changes with it, a person's own receipts stay */
    const move = async (c) => { await page.evaluate((r) => { localStorage.setItem('edu.region', JSON.stringify(r)); }, { c: BY[c].c, n: BY[c].n, cur: BY[c].cur, s: BY[c].s, d: BY[c].d, tag: BY[c].tag, tel: BY[c].tel, k: BY[c].k, p: BY[c].p }); await page.reload(); await page.waitForSelector('#pages .rc'); await page.waitForTimeout(150); };
    await go('US'); await page.selectOption('#toM', idx(Y, 11)); await move('JP'); expect((await page.inputValue('#rent')) === '80000' && (await page.inputValue('#paper')) === 'a4' && await count() === 11, 'Japan after the US, nothing typed: ' + await page.inputValue('#rent'));
    await go('US'); await set('#tenant', 'Maria Lopez'); await set('#rent', '1450'); await move('GB'); expect((await page.inputValue('#rent')) === '1450' && (await rcText())[0].includes('£1,450.00') && (await rcText())[0].includes('Maria Lopez'), 'own data stay when the country changes');
    /* no small coins, and a decimal comma */
    await go('JP'); expect(/^¥[\d,]+$/.test(await page.textContent('#sumTotal')) && /Japanese yen$/.test(await page.textContent('#sumWords')), 'Japan: no decimals, ' + await page.textContent('#sumTotal'));
    await go('DE'); await page.click('#rent'); await page.keyboard.press('Control+A'); await page.keyboard.type('850,75'); await page.waitForTimeout(80); expect((await rcText())[0].includes('€850.75'), 'Germany: a comma typed as the point: ' + (await rcText())[0].slice(0, 160));
  } else {
    await go('US'); const all = await page.evaluate(() => document.title + ' ' + document.querySelector('#app').innerText); expect(!/HRA|PAN|₹|A4/.test(all) && await count() === 12 && (await rcText())[0].includes('$') && await inside() === 0, 'another language with a country abroad: ' + (/HRA|PAN|₹|A4/.exec(all) || [''])[0]);
    await page.click('[data-every="w4"]'); expect((await rcText())[0].includes('2') && await inside() === 0, 'four weeks in another language');
    const tips = await page.$$eval('[data-i18n^="tip"]', (a) => a.filter((e) => !e.hidden).map((e) => e.dataset.i18n + ' ' + e.textContent)); expect(tips.length === 2 && !/HRA|\$|₹|A4/.test(tips.join()), 'no tip about HRA, tax year or a stamp in another language: ' + tips.join(' / '));
  }
  await page.evaluate(() => { localStorage.removeItem('edu.region'); EDU.store('rent-receipt-maker').remove('form_w'); EDU.store('rent-receipt-maker').remove('sets_w'); });
  await page.goto('about:blank'); await page.goto(home); await page.waitForSelector('#pages .rc', { timeout: 15000 });
};
