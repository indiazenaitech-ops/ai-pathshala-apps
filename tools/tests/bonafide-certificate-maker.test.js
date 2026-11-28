/* Interaction test for the Bonafide Certificate Maker (run by tools/verify.js in en and hi).
   Dates in words are worked out by hand here, not by the app. */
module.exports = async function ({ page, expect }) {
  await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
  const text = () => page.evaluate(() => BCM.text());
  const ds = (k) => page.$eval('#pvWrap', (e, k) => e.dataset[k], k);
  const set = async (sel, v) => { await page.fill(sel, String(v)); await page.waitForTimeout(60); };
  const pick = async (sel, v) => { await page.selectOption(sel, v); await page.waitForTimeout(60); };
  const LEFT = /[{}]|<<|>>|\[\[|\]\]|undefined|NaN/;

  /* 0) opens with a complete sample certificate, in English by default */
  await page.waitForSelector('#pvSheet .cert .body p', { timeout: 10000 });
  expect(await ds('sample') === '1', 'starts with sample details');
  expect(await ds('lang') === 'en', 'certificate language is English by default, got ' + await ds('lang'));
  let tx = await text();
  expect(tx.includes('Asha Sample') && tx.includes('BONAFIDE CERTIFICATE'), 'sample bonafide certificate: ' + tx.slice(0, 120));
  expect(!LEFT.test(tx) && !tx.includes('__________'), 'sample has no gaps or leftover markers');
  expect((await page.$$eval('#type option', (o) => o.length)) === 9, '9 certificate types');
  expect((await page.$$eval('#certLang option', (o) => o.length)) === 12, '12 certificate languages');

  /* 1) real details: name, class and date of birth in words */
  await page.evaluate(() => { document.getElementById('schoolCard').open = true; });
  await set('#sc_name', 'Green Valley Test School');
  await set('#sc_place', 'Pune');
  await set('#st_name', 'Rohan Verma');
  await pick('#st_gender', 'm');
  await set('#st_father', 'Rajesh Verma');
  await set('#st_cls', '7');
  await set('#st_sec', 'A');
  await set('#st_dob', '2013-02-28');
  tx = await text();
  expect(await ds('sample') === '0', 'no longer a sample');
  expect(tx.includes('Rohan Verma') && !tx.includes('Asha Sample'), 'typed name replaces the sample');
  expect(tx.includes('in Class 7-A'), 'class and section: ' + tx);
  expect(tx.includes('28/02/2013 (Twenty-Eighth February Two Thousand Thirteen)'), 'date of birth in figures and words');
  expect(tx.includes('Rohan Verma, son of Shri Rajesh Verma, is a bonafide student of this school'), 'boy, father only: ' + tx);
  expect(!/ and Smt|,\s*,|of\s*,/.test(tx), 'no dangling parent words when the mother is empty');
  const pvHtml = await page.$eval('#pvSheet', (e) => e.textContent);
  expect(pvHtml.includes('Rohan Verma') && pvHtml.includes('Twenty-Eighth February'), 'the visible preview shows the details');
  /* leap day and 1 January 2000 */
  await set('#st_dob', '2012-02-29');
  expect((await text()).includes('Twenty-Ninth February Two Thousand Twelve'), '29 Feb 2012 in words');
  await set('#st_dob', '2000-01-01');
  expect((await text()).includes('01/01/2000 (First January Two Thousand)'), '1 Jan 2000 in words');

  /* 2) another certificate type changes the wording */
  await pick('#type', 'character');
  tx = await text();
  expect(tx.includes('CHARACTER CERTIFICATE') && tx.includes('moral character is good') && !/bonafide/i.test(tx), 'character certificate wording: ' + tx.slice(0, 200));
  await pick('#st_status', 'past');
  expect((await text()).includes('studied in Class 7-A') && (await text()).includes('moral character was good'), 'past student: studied / was');
  await pick('#st_status', 'cur');
  await pick('#type', 'dob');
  tx = await text();
  expect(tx.includes('DATE OF BIRTH CERTIFICATE') && tx.includes('admission register'), 'date of birth certificate');
  await pick('#type', 'bonafide');

  /* 3) Hindi certificate (screen language unchanged): Devanagari and gendered wording */
  await pick('#certLang', 'hi');
  await set('#st_name', 'रोहन वर्मा');
  await set('#st_father', 'राजेश वर्मा');
  tx = await text();
  expect(await ds('lang') === 'hi' && /[ऀ-ॿ]{4}/.test(tx) && tx.includes('बोनाफाइड प्रमाण-पत्र'), 'Hindi certificate in Devanagari');
  expect(tx.includes('रोहन वर्मा, पुत्र श्री राजेश वर्मा,') && tx.includes('का बोनाफाइड (वास्तविक) छात्र है') && tx.includes('पढ़ रहा है'), 'boy wording in Hindi: ' + tx);
  expect(tx.includes('उनतीस') === false && tx.includes('एक जनवरी दो हज़ार'), 'date of birth in Hindi words: ' + tx);
  await pick('#st_gender', 'f');
  await set('#st_name', 'रीना वर्मा');
  tx = await text();
  expect(tx.includes('रीना वर्मा, पुत्री श्री राजेश वर्मा,') && tx.includes('की बोनाफाइड (वास्तविक) छात्रा है') && tx.includes('पढ़ रही है'), 'girl wording in Hindi: ' + tx);
  expect(!tx.includes('छात्र है') && !tx.includes('पढ़ रहा है'), 'no boy words left for a girl');
  expect(!LEFT.test(tx), 'no leftover markers in Hindi');
  const dir = await page.$eval('#pvSheet .cert', (e) => e.getAttribute('dir'));
  expect(dir === 'ltr', 'Hindi paper is left to right');
  await pick('#certLang', 'ur');
  expect(await page.$eval('#pvSheet .cert', (e) => e.getAttribute('dir')) === 'rtl', 'Urdu paper is right to left');
  await pick('#certLang', 'en');
  await set('#st_name', 'Rohan Verma');
  await pick('#st_gender', 'm');
  await set('#st_father', 'Rajesh Verma');

  /* 4) reference number goes up after printing, and the certificate is listed */
  const ref0 = await page.inputValue('#d_ref');
  await page.click('#printBtn');
  expect(await page.evaluate(() => window.__printed) === 1, 'print dialog asked for once');
  expect(await page.$$eval('#printRoot .sheet .cert', (c) => c.length) === 1, 'one certificate on the A4 sheet');
  const ref1 = await page.inputValue('#d_ref');
  const n0 = Number(ref0.match(/(\d+)$/)[1]), n1 = Number(ref1.match(/(\d+)$/)[1]);
  expect(n1 === n0 + 1 && ref1.length === ref0.length, 'reference number incremented: ' + ref0 + ' -> ' + ref1);
  expect(await page.$$eval('#regTable tbody tr', (r) => r.length) === 1, 'printed certificate is in the issued list');
  const printedRef = await page.$eval('#printRoot .cert .ref', (e) => e.textContent);
  expect(printedRef === ref0, 'the printed certificate carries the old number ' + printedRef);

  /* 5) batch: a 3-row CSV gives 3 certificates in one print job, plus one bad row with a message */
  const csv = 'name,gender,father,mother,class,section,date_of_birth\n' +
    'Asha Kumari,F,Ramesh Kumar,Sunita Devi,8,B,15/08/2013\n' +
    'Imran Khan,M,Salim Khan,,8,B,01/01/2014\n' +
    'Priya Nair,F,,Lakshmi Nair,9,A,\n' +
    'Bad Row,Q,,,8,B,31/02/2013\n';
  await page.fill('#csvText', csv);
  await page.waitForTimeout(500);
  expect(await page.$eval('#batchSum', (e) => e.dataset.count) === '3', '3 valid students');
  const errs = await page.$$eval('#batchErr li', (l) => l.map((x) => x.textContent));
  expect(errs.length === 2 && errs.every((e) => /5/.test(e)), 'row 5 has 2 problems (gender, date): ' + errs.join(' | '));
  expect(await page.$$eval('#batchPrev .cert', (c) => c.length) === 3, 'preview of the first certificates');
  await page.click('#batchPrint');
  expect(await page.evaluate(() => window.__printed) === 2, 'batch printed in one job');
  const certs = await page.$$eval('#printRoot .cert', (c) => c.map((x) => x.textContent));
  expect(certs.length === 3 && certs[0].includes('Asha Kumari') && certs[1].includes('Imran Khan') && certs[2].includes('Priya Nair'), '3 certificates, one per student');
  expect(certs[0].includes('daughter of Shri Ramesh Kumar and Smt. Sunita Devi') && certs[1].includes('son of Shri Salim Khan,') && certs[2].includes('daughter of Smt. Lakshmi Nair'), 'gender and parents per row');
  const refs = await page.$$eval('#printRoot .cert .ref', (r) => r.map((x) => x.textContent));
  expect(refs[0] === ref1 && refs[1] !== refs[0] && refs[2] !== refs[1], 'consecutive reference numbers: ' + refs.join(', '));
  const ref2 = await page.inputValue('#d_ref');
  expect(Number(ref2.match(/(\d+)$/)[1]) === n1 + 3, 'reference number moved on by 3: ' + ref2);
  expect(await page.$$eval('#regTable tbody tr', (r) => r.length) === 4, '4 certificates in the issued list');

  /* 6) two A5 on one A4: two certificates per sheet */
  await pick('#d_paper', 'a5');
  await page.click('#batchPrint');
  expect(await page.$$eval('#printRoot .sheet', (s) => s.length) === 2 && await page.$$eval('#printRoot .cert.a5', (c) => c.length) === 3, '3 A5 certificates on 2 sheets');
  await pick('#d_paper', 'a4');
  await page.fill('#csvText', '');
  await page.waitForTimeout(400);
};
