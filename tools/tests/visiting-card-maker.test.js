/* Interaction test for Visiting Card Maker (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t, lang }) {
  const settle = () => page.waitForTimeout(150);                 // input renders are debounced by 30 ms
  const payload = async () => (await page.textContent('#qrPayload')).trim();
  const frontText = () => page.textContent('#front .vc');
  const fits = (sel) => page.$eval(sel, (n) => n.scrollHeight <= n.clientHeight + 1 && n.scrollWidth <= n.clientWidth + 1);

  // 1. the sample card renders straight away in the page language, flagged as a sample
  await page.waitForSelector('#front .vc', { timeout: 15000 });
  expect(await page.isVisible('#sampleNote'), 'sample note shown');
  expect((await frontText()).includes(t('sample_name')), 'sample name on the front: ' + t('sample_name'));
  expect(await page.$eval('#front .vc', (n) => n.classList.contains('tpl-shop')), 'sample uses the shop design');
  expect(await page.isVisible('#back .vc'), 'back side shown');

  // 2. typing a name replaces the sample; the vCard QR carries it
  await page.fill('#fName', 'Anil Mehta');
  await settle();
  expect(!(await page.isVisible('#sampleNote')), 'sample note gone after typing');
  expect((await frontText()).includes('Anil Mehta'), 'typed name appears on the front');
  expect(!(await frontText()).includes(t('sample_name')), 'sample name gone');
  expect((await page.inputValue('#fEmail')) === '', 'sample email cleared when the card becomes real');
  await page.fill('#fDesig', 'Sales Manager');
  await page.fill('#fBiz', 'Mehta Traders');
  await page.fill('#fPhone', '+91 98200 11223');
  await page.fill('#fEmail', 'anil@example.com');
  await page.fill('#fWeb', 'mehtatraders.in');
  await page.fill('#fAddr', 'Shop 4, MG Road\nPune 411001');
  await settle();
  let p = await payload();
  expect(p.startsWith('BEGIN:VCARD'), 'vCard payload starts with BEGIN:VCARD, got ' + p.slice(0, 30));
  expect(p.includes('FN:Anil Mehta') && p.includes('ORG:Mehta Traders') && p.includes('TITLE:Sales Manager'), 'vCard has name, org, title');
  expect(p.includes('TEL;TYPE=CELL,VOICE:+919820011223'), 'phone normalised in vCard, got ' + p);
  expect(p.includes('URL:https://mehtatraders.in'), 'website gets https://');
  expect(p.includes('ADR;TYPE=WORK:;;Shop 4\\, MG Road\\, Pune 411001;;;;'), 'address on one line, commas escaped: ' + p);
  expect(p.trim().endsWith('END:VCARD'), 'vCard ends properly');
  expect(+(await page.getAttribute('#back .vc', 'data-qr')) >= 21, 'QR drawn on the back');
  expect(+(await page.getAttribute('#front .vc', 'data-qr')) === 0, 'no QR on the front by default');
  expect(await page.$eval('#back .vc .qrbox svg path', (e) => e.getAttribute('d').length > 100), 'QR drawn as SVG');

  // 3. UPI and WhatsApp QR
  await page.click('#qr-upi');
  await settle();
  expect(await page.isVisible('#qrWarn'), 'UPI QR needs a UPI ID');
  await page.fill('#fUpi', 'Mehta.Traders@okbank');
  await settle();
  p = await payload();
  expect(p === 'upi://pay?pa=mehta.traders@okbank&pn=Mehta%20Traders&cu=INR', 'UPI payload, got ' + p);
  await page.click('#qr-wa');
  await settle();
  p = await payload();
  expect(p === 'https://wa.me/919820011223', 'WhatsApp link from the phone number, got ' + p);
  await page.fill('#fWa', '9820099887');
  await settle();
  expect((await payload()) === 'https://wa.me/919820099887', 'WhatsApp number wins over the phone');
  expect((await page.$$eval('#front .vc .vc-line', (e) => e.length)) >= 5, 'phone, WhatsApp, email, website, address lines on the front');
  await page.fill('#fWa', '+91 98200 11223');
  await settle();
  expect(await page.$eval('#front .vc', (n) => !!n.querySelector('.vc-line.tel .wa-ic')), 'same WhatsApp number shows a WhatsApp mark next to the phone');
  await page.click('#qrs-front');
  await settle();
  expect(+(await page.getAttribute('#front .vc', 'data-qr')) >= 21 && +(await page.getAttribute('#back .vc', 'data-qr')) === 0, 'QR moved to the front');
  await page.click('#qr-vcard');
  await page.click('#qrs-back');
  await settle();

  // 4. GSTIN check (warning only)
  await page.fill('#fGstin', '09ABCPS1234K1ZZ');
  await settle();
  expect(await page.isVisible('#gstinWarn'), 'bad GSTIN check digit warns');
  await page.fill('#fGstin', '09ABCPS1234K1ZK');
  await settle();
  expect(!(await page.isVisible('#gstinWarn')), 'valid GSTIN accepted');
  expect((await frontText()).includes('09ABCPS1234K1ZK'), 'GSTIN printed on the card');

  // 5. every design fits the card, in both sizes, with and without a logo and a long name
  const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#c2410c'; x.fillRect(0, 0, 300, 200); x.fillStyle = '#fff'; x.fillRect(100, 50, 100, 100); return c.toDataURL('image/png').split(',')[1]; });
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('#btnLogo')]);
  await fc.setFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await page.waitForSelector('#front .vc .vc-logo img', { timeout: 5000 });
  const tpls = ['classic', 'shop', 'clinic', 'minimal', 'bold', 'creative', 'elegant', 'split', 'tutor', 'services'];
  for (const size of ['89', '85']) {
    await page.click('#size-' + size);
    for (const id of tpls) {
      await page.click('#tp-' + id);
      await settle();
      expect(await page.$eval('#front .vc', (n, id) => n.classList.contains('tpl-' + id), id), 'design ' + id + ' applied');
      expect(await fits('#front .vc'), id + '/' + size + ' front fits');
      expect(await fits('#back .vc'), id + '/' + size + ' back fits');
      expect(+(await page.getAttribute('#front .vc', 'data-fs')) >= 0.7, id + '/' + size + ' every field + logo keeps a readable size, got ' + (await page.getAttribute('#front .vc', 'data-fs')));
    }
  }
  await page.click('#size-89');
  await page.click('#tp-classic');
  // a typical card (no tagline, website or GSTIN) keeps nearly full-size text
  await page.fill('#fTag', ''); await page.fill('#fWeb', ''); await page.fill('#fGstin', '');
  await settle();
  expect(+(await page.getAttribute('#front .vc', 'data-fs')) >= 0.85, 'typical card keeps nearly full-size text, got ' + (await page.getAttribute('#front .vc', 'data-fs')));
  await page.fill('#fWeb', 'mehtatraders.in'); await page.fill('#fGstin', '09ABCPS1234K1ZK');
  await page.fill('#fName', 'Dr. Venkatanarasimharajuvaripeta Subramaniam Iyer');
  await page.fill('#fBiz', 'Sri Venkateswara Electricals, Hardware, Plumbing and Sanitaryware Stores');
  await settle();
  expect(await fits('#front .vc'), 'very long name and business still fit');
  expect(+(await page.getAttribute('#front .vc', 'data-fs')) < 1, 'long text was shrunk to fit');
  expect(await page.isVisible('#fitWarn') || +(await page.getAttribute('#front .vc', 'data-fs')) >= 0.8, 'fit warning shows when text is shrunk a lot');
  await page.fill('#fName', 'Anil Mehta');
  await page.fill('#fBiz', 'Mehta Traders');
  await settle();

  // 6. bilingual back: Hindi text typed for the back shows on the back only
  await page.click('#back-bilingual');
  await settle();
  expect(await page.isVisible('#blBox'), 'back-language fields shown');
  await page.selectOption('#blLang', 'hi');
  await page.fill('#bName', 'अनिल मेहता');
  await page.fill('#bBiz', 'मेहता ट्रेडर्स');
  await settle();
  const backText = await page.textContent('#back .vc');
  expect(backText.includes('अनिल मेहता') && backText.includes('मेहता ट्रेडर्स'), 'Hindi back side, got ' + backText.slice(0, 80));
  expect(backText.includes('+91 98200 11223'), 'contacts reused on the back');
  expect((await page.getAttribute('#back .vc', 'lang')) === 'hi', 'back carries lang=hi');
  expect(!(await frontText()).includes('अनिल मेहता'), 'front stays in the front language');
  expect(await fits('#back .vc'), 'bilingual back fits');
  // the bilingual back is a white card in the front layout: its text must stay dark ink on every design (shop, split,
  // services and creative have dark *brand* backs; a bilingual back must not inherit that white ink)
  for (const id of ['shop', 'split', 'services', 'creative']) {
    await page.click('#tp-' + id);
    await settle();
    const col = await page.$eval('#back .vc', (n) => [n.classList.contains('on-dark'), getComputedStyle(n.querySelector('.vc-name')).color, getComputedStyle(n).backgroundColor]);
    expect(!col[0] && col[1] !== 'rgb(255, 255, 255)' && col[2] === 'rgb(255, 255, 255)', id + ': bilingual back keeps dark text on a white card, got ' + col.join(' / '));
    expect(await fits('#back .vc') && +(await page.getAttribute('#back .vc', 'data-fs')) >= 0.7, id + ': bilingual Hindi back with logo + QR fits at a readable size, fs=' + (await page.getAttribute('#back .vc', 'data-fs')));
  }
  await page.click('#tp-classic');
  // front changed to the back's language -> the back flips to another language (never Hindi/Hindi)
  await page.selectOption('#cLang', 'hi');
  await settle();
  expect((await page.inputValue('#blLang')) !== 'hi', 'front set to Hindi: the back language flips away from Hindi, got ' + (await page.inputValue('#blLang')));
  await page.selectOption('#cLang', 'auto');
  await page.selectOption('#blLang', 'hi');
  await settle();
  // far too much text: the face is marked "cut" and the warning says so (danger), instead of silently clipping
  const bigAddr = 'Plot 14, Phase 2, Industrial Area, Near Old Bus Stand, Behind Shivaji Statue, Rajaji Nagar Extension, Bengaluru 560010, Karnataka, India';
  await page.fill('#fTag', 'Wiring · Fans · Lights · Geysers · Inverters · AC service · Home delivery · Open 9 am to 9 pm all days');
  await page.fill('#fAddr', bigAddr);
  await page.fill('#fDesig', 'Proprietor and Chief Electrical Consultant for Residential and Commercial Projects');
  await page.fill('#fPhone2', '+91 80 2345 6789'); await page.fill('#fInsta', '@mehta.traders.official'); await page.fill('#fFb', 'fb.com/mehtatradersbengaluru');
  await settle();
  const tight = await page.$eval('#front .vc', (n) => ({ tight: n.classList.contains('tight'), cut: n.classList.contains('cut'), fs: +n.dataset.fs, caption: !!n.querySelector('.qrtxt') }));
  expect(tight.fs < 0.8 ? tight.tight : true, 'tight mode kicks in below 0.8: ' + JSON.stringify(tight));
  const warnState = await page.$eval('#fitWarn', (e) => ({ hidden: e.hidden, danger: e.classList.contains('danger'), text: e.textContent }));
  expect(!warnState.hidden && warnState.danger === tight.cut && warnState.text.length > 20, 'fit warning matches the cut state: ' + JSON.stringify(warnState));
  expect(tight.cut === !(await fits('#front .vc')), 'cut flag is true exactly when the face really overflows');
  await page.fill('#fTag', ''); await page.fill('#fAddr', 'Shop 4, MG Road\nPune 411001'); await page.fill('#fDesig', 'Sales Manager'); await page.fill('#fPhone2', ''); await page.fill('#fInsta', ''); await page.fill('#fFb', '');
  await settle();
  expect(await page.$eval('#front .vc', (n) => !n.classList.contains('cut') && !n.classList.contains('tight')), 'normal text: no tight / cut state');
  await page.click('#back-none');
  await settle();
  expect(!(await page.isVisible('#back .vc')), 'one-sided card hides the back');
  expect(+(await page.getAttribute('#front .vc', 'data-qr')) >= 21, 'QR moves to the front when there is no back');
  await page.click('#back-brand');
  await settle();

  // 7. the printed A4 sheet: 10 cards (2 x 5) plus a mirrored page of backs, 8 with bleed, real paper size
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  const slots = await page.$$eval('#printRoot .pg', (pgs) => pgs.map((pg) => pg.querySelectorAll('.slot').length));
  expect(slots.length === 2 && slots[0] === 10 && slots[1] === 10, 'fronts + backs pages with 10 cards each, got ' + slots.join('/'));
  const geo = await page.$$eval('#printRoot .pg:first-child .slot', (els) => els.map((e) => [parseFloat(e.style.left), parseFloat(e.style.top), parseFloat(e.style.width), parseFloat(e.style.height)]));
  expect(geo.every((g) => g[2] === 89 && g[3] === 51), 'slots are 89 x 51 mm');
  expect(new Set(geo.map((g) => g[0])).size === 2 && new Set(geo.map((g) => g[1])).size === 5, '2 columns x 5 rows');
  const left0 = geo[0][0], left1 = geo[1][0];
  const bgeo = await page.$$eval('#printRoot .pg:nth-child(2) .slot', (els) => els.map((e) => parseFloat(e.style.left)));
  expect(bgeo[0] === left1 && bgeo[1] === left0, 'backs are mirrored column-wise for duplex');
  expect(geo.every((g) => g[0] >= 5 && g[0] + g[2] <= 205 && g[1] >= 5 && g[1] + g[3] <= 292), 'all cards inside printable A4 area');
  expect((await page.$$eval('#printRoot .pg .marks', (e) => e.length)) === 2, 'crop marks drawn on both pages');
  await page.emulateMedia({ media: 'print' });
  const pgSize = await page.$eval('#printRoot .pg', (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
  const printFits = await page.$$eval('#printRoot .slot .vc', (els) => els.every((n) => n.scrollHeight <= n.clientHeight + 1 && n.scrollWidth <= n.clientWidth + 1));
  const uiHidden = await page.$eval('#detailsCard', (e) => e.getClientRects().length === 0);
  await page.emulateMedia({ media: null });
  expect(pgSize[0] === 794 && pgSize[1] === 1123, 'page is A4 (794 x 1123 px), got ' + pgSize.join('x'));
  expect(printFits, 'every printed card fits its slot');
  expect(uiHidden, 'the editor is hidden in print');
  const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1');
  const m = pdf.match(/\/Count (\d+)/);
  expect(m && +m[1] === 2, 'PDF has exactly 2 pages, got ' + (m && m[1]));
  await page.check('#optBleed');
  await settle();
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  const bleedGeo = await page.$$eval('#printRoot .pg:first-child .slot', (els) => els.map((e) => [parseFloat(e.style.width), parseFloat(e.style.height)]));
  expect(bleedGeo.length === 8 && bleedGeo.every((g) => g[0] === 95 && g[1] === 57), 'with bleed: 8 slots of 95 x 57 mm, got ' + bleedGeo.length);
  await page.uncheck('#optBleed');
  await page.uncheck('#optBacks');
  await settle();
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  expect((await page.$$eval('#printRoot .pg', (e) => e.length)) === 1, 'no backs page when backs are off');
  await page.check('#optBacks');

  // 8. team mode: CSV with a header and 3 people -> 3 cards, one page of fronts + one of backs
  await page.click('#teamBox summary');
  await page.fill('#teamCsv', 'Name,Designation,Mobile,WhatsApp,Email\nSunita Rao,Accounts,+91 99000 44556,,sunita@example.com\nImran Khan,Service Engineer,9700077889,9700077889,\n"Patel, Rakesh",Driver,9000011111,,');
  await page.waitForTimeout(500);
  expect((await page.$$eval('#teamBody tr', (e) => e.length)) === 3, '3 team rows parsed');
  expect((await page.textContent('#teamCount')).includes('3'), 'team count shows 3');
  expect((await page.textContent('#teamBody tr:nth-child(3) td.nm')).trim() === 'Patel, Rakesh', 'quoted CSV name kept');
  await page.click('#teamBody tr:nth-child(2) .btn');
  await settle();
  expect((await frontText()).includes('Imran Khan') && (await frontText()).includes('Mehta Traders'), 'team member preview uses the business details');
  expect(await page.isVisible('#btnTeamMe'), 'back-to-my-card button shown');
  // a binary file renamed .csv is refused with a message, and the list is untouched
  const [fcBad] = await Promise.all([page.waitForEvent('filechooser'), page.click('#btnTeamFile')]);
  await fcBad.setFiles({ name: 'staff.csv', mimeType: 'text/csv', buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0, 0xff, 0xfe, 1, 2]) });
  await page.waitForTimeout(500);
  expect(await page.isVisible('#teamMsg'), 'binary junk CSV shows the bad-file message');
  expect((await page.$$eval('#teamBody tr', (e) => e.length)) === 3, 'team list unchanged after a bad file');
  await page.click('#btnTeamPrint');
  await page.waitForTimeout(300);
  const teamSlots = await page.$$eval('#printRoot .pg', (pgs) => pgs.map((pg) => pg.querySelectorAll('.slot').length));
  expect(teamSlots.length === 2 && teamSlots[0] === 3 && teamSlots[1] === 3, 'team print: 3 fronts + 3 backs, got ' + teamSlots.join('/'));
  expect((await page.textContent('#printRoot .pg:first-child .slot:nth-child(1)')).includes('Sunita Rao'), 'first printed card is Sunita');
  await page.click('#btnTeamMe');
  await settle();
  expect((await frontText()).includes('Anil Mehta'), 'back to my own card');

  // 9. save, new card, reload
  await page.click('#btnSave');
  expect((await page.$$eval('#savedRow .sv', (e) => e.length)) === 1, 'one saved card');
  await page.click('#btnNew');
  await settle();
  expect((await page.inputValue('#fName')) === '' && (await page.inputValue('#fBiz')) === 'Mehta Traders', 'new card keeps the business, clears the person');
  await page.fill('#fName', 'Sunita Rao');
  await settle();
  await page.click('#btnSave');
  expect((await page.$$eval('#savedRow .sv', (e) => e.length)) === 2, 'two saved cards');
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForSelector('#front .vc', { timeout: 15000 });
  expect((await page.$$eval('#savedRow .sv', (e) => e.length)) === 2, 'saved cards survive a reload');
  expect((await page.inputValue('#fName')) === 'Sunita Rao', 'current card kept after reload');
  expect((await page.$$eval('#teamBody tr', (e) => e.length)) === 3, 'team list kept after reload');
  await page.click('#savedRow .sv:first-child .sv-use');
  await settle();
  expect((await page.inputValue('#fName')) === 'Anil Mehta', 'saved card opens');

  // 10. PNG export: a real 300 dpi image downloads
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('#btnPngFront')]);
  expect(/^visiting-card-anil-mehta-front\.png$/.test(dl.suggestedFilename()), 'png file name, got ' + dl.suggestedFilename());
  await page.fill('#fName', 'अनिल मेहता'); await page.fill('#fBiz', 'मेहता ट्रेडर्स');
  await settle();
  const [dl2] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('#btnPngFront')]);
  expect(dl2.suggestedFilename() === 'visiting-card-front.png', 'Indic-only name: clean file name, got ' + dl2.suggestedFilename());
  await page.fill('#fName', 'Anil Mehta'); await page.fill('#fBiz', 'Mehta Traders');
  await settle();

  // 11. Urdu card: RTL direction and still fits
  await page.selectOption('#cLang', 'ur');
  await page.waitForTimeout(600);
  expect((await page.getAttribute('#front .vc', 'dir')) === 'rtl', 'Urdu card is RTL');
  expect(await fits('#front .vc'), 'Urdu card fits');
  await page.selectOption('#cLang', 'auto');
  await settle();

  // 12. India keeps its own fields: GSTIN, UPI, two sizes, no paper choice, and nothing new is saved
  const inShown = async () => page.evaluate(() => ['#fGstin', '#qr-upi', '#regField', '#paperField', '#size-90'].map((s) => { const e = document.querySelector(s); return e.hidden || getComputedStyle(e).display === 'none' || !!e.closest('[data-in]') && getComputedStyle(e.closest('[data-in]')).display === 'none' ? 0 : 1; }).join(''));
  expect((await inShown()) === '11000', 'India: GSTIN and UPI, none of the fields for abroad: ' + await inShown());
  const kept = await page.evaluate(() => { const s = EDU.store('visiting-card-maker').get('state'); return ['reg' in s.card, 'at' in s.card, 'paper' in s.print, s.card.size, [...document.querySelectorAll('#blLang option')].length, document.querySelector('#pageRule') === null].join(); });
  expect(kept === 'false,false,false,89,12,true', 'India: saved data, languages and paper as before: ' + kept);

  // 13. abroad: a business card with the size, paper, phone numbers and languages of the country
  const BY = require('../world/regions').BY;
  const go = async (c) => {
    await page.evaluate((r) => { localStorage.setItem('edu.region', JSON.stringify(r)); EDU.store('visiting-card-maker').remove('state'); Storage.prototype.setItem = () => {}; }, { c: BY[c].c, n: BY[c].n, cur: BY[c].cur, s: BY[c].s, d: BY[c].d, tag: BY[c].tag, tel: BY[c].tel, k: BY[c].k, p: BY[c].p });
    await page.goto('about:blank'); await page.goto(home); await page.waitForSelector('#front .vc', { timeout: 15000 }); await settle();
  };
  const home = page.url().split('#')[0];
  const sheet = async () => { await page.evaluate(() => window.dispatchEvent(new Event('beforeprint'))); return page.$eval('#printRoot .pg', (pg) => { const S = [...pg.querySelectorAll('.slot')].map((e) => ['left', 'top', 'width', 'height'].map((k) => parseFloat(e.style[k]))); return { n: S.length, w: S[0][2], h: S[0][3], left: Math.min(...S.map((a) => a[0])), top: Math.min(...S.map((a) => a[1])), right: Math.max(...S.map((a) => a[0] + a[2])), bottom: Math.max(...S.map((a) => a[1] + a[3])) }; }); };
  const pdfSize = async () => { await page.evaluate(() => window.dispatchEvent(new Event('beforeprint'))); const x = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1'); return [...x.matchAll(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/g)].map((a) => Math.round(a[1]) + 'x' + Math.round(a[2])).join(' '); };
  const near = (a, b) => Math.abs(a - b) < 0.02;
  if (lang === 'en') {
    for (const [c, size, paper, pdf0, back, typed, wa] of [['US', '3.5 × 2 in', 'letter', '612x792', 'es', '(303) 555-0199', '13035550199'], ['GB', '85 × 55 mm', 'a4', '595x842', 'fr', '020 7946 0958', '442079460958'], ['DE', '85 × 55 mm', 'a4', '595x842', 'de', '030 23125 456', '493023125456'], ['AU', '90 × 55 mm', 'a4', '595x842', 'zh', '0491 570 006', '61491570006'], ['IT', '85 × 55 mm', 'a4', '595x842', 'it', '02 5550 1234', '390255501234'], ['JP', '91 × 55 mm', 'a4', '595x842', 'ja', '+81 3 5550 1234', '81355501234']]) {
      await go(c);
      const all = await page.evaluate(() => document.querySelector('#app').innerText + ' ' + document.querySelector('.edu-title, h1').textContent + [...document.querySelectorAll('#app input, #app textarea')].filter((e) => e.offsetParent).map((e) => e.value + e.placeholder).join(' '));
      expect(!/visiting card|GSTIN|UPI|Designation|\+91|98765|Sharma|Noida|yourshop\.in|A4 sheet|Hindi/i.test(all) && /business card/i.test(await page.title()), c + ': nothing of the Indian card is left: ' + (/visiting card|GSTIN|UPI|Designation|\+91|98765|Sharma|Noida|yourshop\.in|A4 sheet|Hindi/i.exec(all) || [''])[0] + ' ' + await page.title());
      expect((await inShown()) === '00111' && (await page.textContent('#sizeBadge')) === size && (await page.textContent('#segSize button')) === size && (await page.inputValue('#paperSel')) === paper, c + ': size ' + await page.textContent('#sizeBadge') + ', paper ' + await page.inputValue('#paperSel'));
      expect((await frontText()).includes('Emma Baker') && await fits('#front .vc') && await fits('#back .vc'), c + ': the example card fits');
      await page.fill('#fName', 'Daniel Fisher'); await settle();
      expect((await page.inputValue('#fPhone')) === '' && (await page.inputValue('#fEmail')) === '', c + ': the example goes when you type');
      await page.fill('#fPhone', typed); await page.fill('#fReg', 'Reg. No. 12 / 34-a'); await page.click('#qr-vcard'); await settle();
      let q = await payload(); expect(q.includes(':+' + wa) && q.includes('NOTE:Reg. No. 12 / 34-a') && (await frontText()).includes('Reg. No. 12 / 34-a'), c + ': contact with the number as dialled from abroad, and the free line as typed: ' + q);
      await page.click('#qr-wa'); await settle(); expect((await payload()) === 'https://wa.me/' + wa, c + ': WhatsApp link ' + await payload());
      await page.click('#back-bilingual'); await settle(); expect((await page.inputValue('#blLang')) === back, c + ': second language ' + await page.inputValue('#blLang'));
      let s = await sheet(); const P = paper === 'letter' ? [215.9, 279.4] : [210, 297];
      expect(s.n === 10 && s.left >= 6 && s.top >= 5.9 && s.right <= P[0] - 6 && s.bottom <= P[1] - 5.9, c + ': ten cards inside the paper: ' + JSON.stringify(s));
      const z = await pdfSize(); expect(z.split(' ').every((x) => x === pdf0) && z.split(' ').length === 2, c + ': two pages of the right paper: ' + z);
      await page.check('#optBleed'); await settle(); s = await sheet(); expect(s.n === 8 && s.left >= 5 && s.top >= 5 && s.right <= P[0] - 5 && s.bottom <= P[1] - 5, c + ': eight cards with bleed: ' + JSON.stringify(s)); await page.uncheck('#optBleed');
      if (c === 'US') {
        s = await sheet(); expect(near(s.w, 88.9) && near(s.h, 50.8) && near(s.left, 19.05) && near(s.top, 12.7) && near(s.right, 215.9 - 19.05), 'US: 3.5 x 2 inch cards edge to edge, half an inch from the top: ' + JSON.stringify(s));
        await page.click('#size-85'); s = await sheet(); expect(s.n === 8 && s.bottom < 279.4 - 10, 'US: the higher card, eight on a sheet'); await page.click('#size-89');
        const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('#btnPngFront')]); expect(d.suggestedFilename() === 'business-card-daniel-fisher-front.png', 'US: file name ' + d.suggestedFilename());
        const buf = require('fs').readFileSync(await d.path()); expect(buf.readUInt32BE(16) === 1050 && buf.readUInt32BE(20) === 600, 'US: the picture is 1050 x 600, got ' + buf.readUInt32BE(16) + ' x ' + buf.readUInt32BE(20));
        await page.selectOption('#paperSel', 'a4'); await settle(); expect(/^595x842/.test(await pdfSize()), 'US: A4 can be chosen'); await page.waitForTimeout(400); await page.reload(); await page.waitForSelector('#front .vc'); expect((await page.inputValue('#paperSel')) === 'a4' && (await page.inputValue('#fReg')) === 'Reg. No. 12 / 34-a', 'US: paper and free line are kept');
        await page.click('#teamBox summary'); await page.fill('#teamCsv', 'Name,Job title,Phone\nSofia Miller,Accounts,303 555 0142'); await page.waitForTimeout(500); expect((await page.textContent('#teamBody')).includes('Accounts'), 'US: the column "Job title" is read');
        await page.fill('#teamCsv', 'Full Name\tJob Title\tCell Phone\tEmail Address\nLucas Porter\tDriver\t303 555 0143\tlucas@example.com'); await page.waitForTimeout(500); const row = await page.$$eval('#teamBody td', (a) => a.slice(1, 6).map((x) => x.textContent).join('|')); expect(row === 'Lucas Porter|Driver|303 555 0143||lucas@example.com', 'US: pasted from Excel, with "Cell Phone" and "Email Address": ' + row);
        const sp = await page.evaluate(() => document.querySelector('#app').textContent); expect(/Bold color/.test(sp) && !/colour/i.test(sp), 'US: American spelling');
      }
    }
    // a Latin name on an Arabic card stands on the right, with the rest
    await go('AE'); await page.click('#back-bilingual'); await settle(); const ar = await page.$eval('#back .vc', (n) => { const b = n.getBoundingClientRect(), e = [...n.querySelectorAll('[dir="auto"]')].find((x) => x.textContent === 'Emma Baker'), r = document.createRange(); r.selectNodeContents(e); return n.lang + ' ' + (r.getBoundingClientRect().left > b.left + b.width / 2 ? 'right' : 'left'); }); expect(ar === 'ar right', 'Arabic back side: the name stands ' + ar);
    // every language offered: the caption under the QR is in it, right to left where people read so, and it fits
    await go('GB'); await page.click('#back-bilingual');
    const codes = await page.$$eval('#blLang option', (o) => o.map((x) => x.value)); expect(codes.length === 42 && new Set(codes).size === 42, 'languages for the card: ' + codes.length);
    for (const l of codes.filter((x) => x !== 'en')) { await page.selectOption('#blLang', l); await settle(); const f = await page.$eval('#back .vc', (n) => [n.dir, (n.querySelector('.qrtxt') || {}).textContent || '', n.dataset.cut || '', n.lang]); expect(f[0] === (/^(ar|he|ur)$/.test(l) ? 'rtl' : 'ltr') && f[1] && f[1] !== 'Scan to save my contact' && !f[2] && f[3] === l, 'card in ' + l + ': ' + f.join(' | ')); }
    /* a card that is a little too full gets a little smaller, not half the size (Chrome 159 keeps the old text size when only --fs changes) */
    await go('US'); for (const [i, v] of [['#fName', 'Søren Müller-Østergård'], ['#fDesig', 'Head of Sales & Service'], ['#fBiz', 'Müller Söhne GmbH'], ['#fTag', 'Wiring · Lighting · Repairs'], ['#fPhone', '303-555-0188'], ['#fEmail', 's.mueller@example.com'], ['#fWeb', 'https://example.com/x'], ['#fAddr', '12 Long Street, Building B'], ['#fReg', '12 345']]) await page.fill(i, v);
    await settle(); const fsz = await page.$eval('#front .vc', (n) => +n.dataset.fs); expect(fsz >= 0.85 && await fits('#front .vc'), 'a full card: text at ' + fsz + ' of its size');
    /* another country in the middle: the untouched example, size and paper follow it; a person's own card stays */
    const move = async (c) => { await page.waitForTimeout(400); await page.evaluate((r) => { localStorage.setItem('edu.region', JSON.stringify(r)); }, { c: BY[c].c, n: BY[c].n, cur: BY[c].cur, s: BY[c].s, d: BY[c].d, tag: BY[c].tag, tel: BY[c].tel, k: BY[c].k, p: BY[c].p }); await page.reload(); await page.waitForSelector('#front .vc'); await settle(); return [await page.textContent('#sizeBadge'), await page.inputValue('#paperSel'), await page.inputValue('#blLang'), await page.inputValue('#fPhone')].join('|'); };
    await go('US'); await page.click('#optMarks'); await settle(); let mv = await move('DE'); expect(mv === '85 × 55 mm|a4|de|030 23125 123', 'Germany after the US, nothing typed: ' + mv);
    await go('US'); await page.fill('#fName', 'Søren Müller-Weiß'); await page.fill('#fPhone', '+1 303 555 0199'); mv = await move('GB'); expect(mv === '3.5 × 2 in|a4|es|+1 303 555 0199' && (await frontText()).includes('Søren'), 'own card kept, paper of the new country: ' + mv);
    { const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('#btnPngFront')]); expect(d.suggestedFilename() === 'business-card-soren-muller-weiss-front.png', 'file name with accents: ' + d.suggestedFilename()); }
    await go('NG'); await page.click('#back-bilingual'); await settle(); expect((await page.inputValue('#blLang')) === 'fr' && (await page.textContent('#swatches')) !== null && /Bold colour/.test(await page.evaluate(() => document.querySelector('#app').textContent)), 'Nigeria: French is offered first for the back, British spelling: ' + await page.inputValue('#blLang'));
  } else {
    await go('US'); await page.selectOption('#paperSel', 'letter'); await settle();
    expect((await page.textContent('#btnPrint')).includes('Letter') && !(await page.textContent('#printInfo')).includes('A4') && (await inShown()) === '00111', 'another language with a country abroad: ' + (await page.textContent('#btnPrint')).trim());
    /* its texts were written for India: what is only true there is hidden or cut */
    const old = await page.evaluate(() => [...document.querySelectorAll('#app [data-i18n], [data-i18n^="tip_"]')].filter((e) => !e.closest('[hidden], [data-in]')).map((e) => e.dataset.i18n + ': ' + e.textContent).filter((s) => /UPI|GSTIN|89 ×|A4|^bleed_hint.*(10|8)|^wa_bad.*10/.test(s) && !/^paper/.test(s)));
    expect(!old.length, 'no Indian card size, UPI or sheet count in another language: ' + old.join(' / '));
    const ph = await page.getAttribute('#teamCsv', 'placeholder'); expect(ph.includes('(303) 555-0123') && !/91|98/.test(ph), 'the example list has a number of the country: ' + ph);
    await page.click('#qr-wa'); await page.fill('#fPhone', '12'); await page.fill('#fWa', ''); await settle(); const bad = await page.evaluate(() => EDU.t('wa_bad')); expect(!/10/.test(bad) && /WhatsApp/.test(bad), 'no 10-digit rule abroad: ' + bad);
  }
  await page.evaluate(() => { localStorage.removeItem('edu.region'); EDU.store('visiting-card-maker').remove('state'); Storage.prototype.setItem = () => {}; });
  await page.goto('about:blank'); await page.goto(home); await page.waitForSelector('#front .vc', { timeout: 15000 });
};
