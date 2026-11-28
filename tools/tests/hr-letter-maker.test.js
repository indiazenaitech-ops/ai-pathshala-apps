/* Interaction test for the Offer & Experience Letter Maker (run by tools/verify.js in en and hi).
   The letter language starts as English whatever the screen language is. */
module.exports = async function ({ page, lang, expect }) {
  const text = () => page.evaluate(() => HRL.text());
  const set = async (sel, v) => { await page.fill(sel, String(v)); await page.waitForTimeout(40); };
  const hidden = (sel) => page.$eval(sel, (e) => e.hidden);

  /* 0) a complete sample letter on first paint */
  await page.waitForSelector('#letter .paper .lt-edit p', { timeout: 10000 });
  let tx = await text();
  expect(tx.includes('Sample Traders Pvt. Ltd.') && tx.includes('Asha Example'), 'sample company and employee are filled in');
  expect(!/[{}<>\[\]]|undefined|NaN|__________/.test(tx), 'sample letter has no gaps or leftover markers: ' + tx.slice(0, 120));
  expect(!(await hidden('#sampleBanner')), 'sample banner is shown');
  expect((await page.$$eval('#type option', (o) => o.length)) === 12, '12 letter types');
  expect((await page.$$eval('#letterLang option', (o) => o.length)) === 12, '12 letter languages');
  expect((await page.$eval('#letter', (e) => e.dataset.lang)) === 'en', 'letter language starts as English');
  expect((await page.$$eval('#eTitle option', (o) => o.map((x) => x.value).join(','))) === 'm,f,w,x', 'title choices Mr / Ms / Mrs / Mx');

  /* 1) employee details: name, designation and salary in words appear in the offer letter */
  await page.selectOption('#type', 'offer');
  await page.selectOption('#eTitle', 'm');
  await set('#eName', 'Rahul Verma');
  await set('#eDesig', 'Store Manager');
  await set('#d_ctc', '4,50,000');
  tx = await text();
  expect(tx.includes('Mr. Rahul Verma') && tx.includes('Dear Rahul Verma,'), 'name with title and greeting');
  expect(tx.includes('Store Manager'), 'designation in the letter');
  expect(tx.includes('₹4,50,000 (Rupees Four Lakh Fifty Thousand Only)'), 'CTC in figures and Indian words: ' + (tx.match(/₹[^)]*\)/) || [''])[0]);
  expect((await page.$eval('.amt-words[data-k="ctc"]', (e) => e.textContent)) === 'Rupees Four Lakh Fifty Thousand Only', 'words shown under the amount box');
  expect(await page.evaluate(() => HRL.inWords(123456789, 'en')) === 'Rupees Twelve Crore Thirty Four Lakh Fifty Six Thousand Seven Hundred Eighty Nine Only', 'crore in words');
  expect(await page.evaluate(() => HRL.inWords(0, 'en')) === 'Rupees Zero Only', 'zero in words');

  /* 2) switching the letter type changes the wording */
  const offerText = tx;
  await page.selectOption('#type', 'experience');
  tx = await text();
  expect(tx !== offerText && tx.includes('This is to certify that Mr. Rahul Verma') && tx.includes('TO WHOM IT MAY CONCERN'), 'experience certificate wording');
  expect(!tx.includes('Offer of employment') && !tx.includes('Dear Rahul'), 'offer wording is gone');
  expect(tx.includes('His last designation was Store Manager'), 'he/his for Mr');
  await page.selectOption('#eTitle', 'f');
  tx = await text();
  expect(tx.includes('Ms. Rahul Verma') && tx.includes('Her last designation') && tx.includes('found her sincere'), 'she/her for Ms');
  expect((await page.inputValue('#eTtext')) === 'Ms.', 'title text is filled in from the choice');
  await page.selectOption('#eTitle', 'w');
  tx = await text();
  expect(tx.includes('Mrs. Rahul Verma') && tx.includes('Her last designation'), 'Mrs is written and uses she/her');
  await page.selectOption('#eTitle', 'x');
  tx = await text();
  expect(tx.includes('Mx. Rahul Verma') && tx.includes('Their last designation') && tx.includes('found them sincere'), 'they/them for Mx');
  await page.selectOption('#eTitle', 'm');
  await set('#eTtext', 'Dr.');
  tx = await text();
  expect(tx.includes('This is to certify that Dr. Rahul Verma') && tx.includes('His last designation'), 'typed title is used, verbs still follow the choice');
  await set('#eTtext', '');
  expect((await text()).includes('This is to certify that Rahul Verma ('), 'an empty title writes just the name');

  /* last working day before joining: friendly warning */
  await page.fill('#eDoj', '2025-05-10');
  await page.fill('#eLwd', '2025-01-10');
  await page.waitForTimeout(60);
  expect(!(await hidden('#warnBox')), 'warning when the last day is before joining');
  await page.fill('#eLwd', '2026-10-31');
  await page.waitForTimeout(60);
  expect(await hidden('#warnBox'), 'warning goes away when dates are right');

  /* 3) Hindi letter: Devanagari text and gendered verbs; the screen language does not change */
  await page.selectOption('#letterLang', 'hi');
  await page.selectOption('#eTitle', 'm');
  tx = await text();
  expect(/[ऀ-ॿ]{3}/.test(tx) && tx.includes('प्रमाणित किया जाता है'), 'Hindi wording in Devanagari');
  expect(tx.includes('श्री Rahul Verma') && tx.includes('मेहनती रहे'), 'masculine form for Mr: ' + tx.slice(0, 80));
  await page.selectOption('#eTitle', 'f');
  tx = await text();
  expect(tx.includes('सुश्री Rahul Verma') && tx.includes('मेहनती रहीं') && !tx.includes('श्रीमती'), 'Ms = सुश्री (married or not) with feminine verbs');
  expect((await page.inputValue('#eTtext')) === 'सुश्री', 'title text follows the letter language');
  await page.selectOption('#eTitle', 'w');
  tx = await text();
  expect(tx.includes('श्रीमती Rahul Verma') && tx.includes('मेहनती रहीं'), 'Mrs = श्रीमती with feminine verbs');
  const ta = await page.evaluate(() => [HRL.preview('experience', 'ta', 'f'), HRL.preview('experience', 'ta', 'w')]);
  expect(!ta[0].includes('திருமதி') && !ta[0].includes('செல்வி') && ta[1].includes('திருமதி Rahul Verma'), 'Tamil: Ms writes just the name, Mrs writes திருமதி');
  expect((await page.evaluate(() => document.documentElement.lang)) === lang, 'screen language did not change');
  await page.selectOption('#letterLang', 'ur');
  expect((await page.getAttribute('#letter .paper', 'dir')) === 'rtl' && /[؀-ۿ]{3}/.test(await text()), 'Urdu letter is right-to-left');
  await page.selectOption('#letterLang', 'en');

  /* every type in every letter language builds with no leftover markers */
  const bad = await page.evaluate(() => {
    const out = [];
    for (const ty of HRL.types) for (const l of Object.keys(APP_CONTENT)) for (const g of ['m', 'f', 'w', 'x']) {
      const s = HRL.preview(ty, l, g);
      if (/[{}<>\[\]]|undefined|NaN/.test(s)) out.push(ty + '/' + l + '/' + g + ': ' + s.slice(0, 60));
    }
    return out;
  });
  expect(!bad.length, 'clean letters for all types and languages: ' + bad.slice(0, 3).join(' | '));

  /* 4) hand edits are kept and printed; reset brings the standard text back; the reference number goes up */
  await page.evaluate(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
  const before = Number(await page.inputValue('#refNo'));
  await page.evaluate(() => {
    const ed = document.getElementById('letterEdit');
    const p = ed.querySelector('p:last-of-type');
    p.textContent += ' EDITED-BY-HAND-42';
    ed.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(!(await hidden('#editedBox')), 'note about hand edits is shown');
  await page.click('#printBtn');
  expect(await page.evaluate(() => window.__printed === 1), 'print called once');
  const printed = await page.evaluate(() => document.getElementById('printRoot').textContent);
  expect(printed.includes('EDITED-BY-HAND-42') && printed.includes('Rahul Verma'), 'print uses the edited text');
  expect((await page.$$eval('#printRoot .paper', (p) => p.length)) === 1, 'one letter in the print job');
  const after = Number(await page.inputValue('#refNo'));
  expect(after === before + 1, 'reference number went up after printing: ' + before + ' -> ' + after);
  expect((await text()).includes('EDITED-BY-HAND-42'), 'edit survives a re-render');
  await page.click('#refNext');
  expect(Number(await page.inputValue('#refNo')) === before + 2, 'Next number button adds one');
  expect((await text()).includes('STPL/HR/') && (await text()).includes(('00' + (before + 2)).slice(-3)), 'letter shows the new reference number');
  await page.click('#resetWording');
  tx = await text();
  expect(!tx.includes('EDITED-BY-HAND-42') && await hidden('#editedBox'), 'reset wording brings back the standard text');

  /* 5) batch: 3 good rows + 1 bad row -> 3 letters, 1 row error, one print job */
  await page.selectOption('#type', 'increment');
  await page.evaluate(() => { document.getElementById('batchCard').open = true; });
  await page.fill('#csvText', [
    'name,title,title_text,designation,date_of_joining,new_ctc,old_ctc,effective_date',
    'Anil Kumar,Mr,,Driver,2021-04-01,"2,40,000",220000,2027-04-01',
    'Sunita Devi,Mrs,Smt.,Cook,01-06-2022,216000,200000,01/04/2027',
    '"Mohammed Irfan, Jr.",Mr,,Helper,2023-07-15,180000,,2027-04-01',
    'Bad Date Person,Mr,,Helper,31-02-2024,180000,,2027-04-01'
  ].join('\n'));
  await page.click('#batchMake');
  await page.waitForTimeout(100);
  expect((await page.$$eval('#batchPages .paper', (p) => p.length)) === 3, '3 letters from 3 good rows');
  const errs = await page.$$eval('#batchErrs li', (l) => l.map((x) => x.textContent));
  expect(errs.length === 1 && errs[0].includes('5') && errs[0].includes('31-02-2024'), 'row error names the row and the bad date: ' + errs.join(' | '));
  const bt = await page.$eval('#batchPages', (e) => e.textContent);
  expect(bt.includes('Smt. Sunita Devi') && bt.includes('Mr. Anil Kumar') && bt.includes('Sunita Devi') && bt.includes('Rupees Two Lakh Sixteen Thousand Only') && bt.includes('Mohammed Irfan, Jr.'), 'rows filled into the letters');
  const r0 = Number(await page.inputValue('#refNo'));
  await page.click('#batchPrint');
  expect((await page.$$eval('#printRoot .paper', (p) => p.length)) === 3 && await page.evaluate(() => window.__printed === 2), 'print all = 3 letters in one job');
  expect(Number(await page.inputValue('#refNo')) === r0 + 3, 'reference number moves on by 3 after the batch');
};
