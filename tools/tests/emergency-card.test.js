/* Interaction test for Emergency Card & Helplines (run by tools/verify.js in en and hi). It never dials: only the href of a helpline is read. */
const fs = require('fs');
module.exports = async function ({ page, expect, t }) {
  const d = () => page.evaluate(() => window.__appTest.d()), n = (s) => page.locator(s).count(), txt = (s) => page.locator(s).first().textContent(), wait = (ms) => page.waitForTimeout(ms || 220);
  const part = (id) => page.evaluate((i) => window.EDU.pane.reveal(document.getElementById(i)), id), val = (s) => page.locator(s).inputValue();
  await page.waitForFunction(() => window.__appTest);
  /* no test may ever dial or open WhatsApp: such clicks are stopped and counted. Printing is counted too. */
  const arm = () => page.evaluate(() => {
    window.__t = { tel: 0, wa: 0, print: 0, paper: '' }; window.print = () => { window.__t.print++; window.dispatchEvent(new Event('beforeprint')); window.__t.paper = document.getElementById('paper').textContent; };
    document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="tel:"], a[href*="wa.me"]'); if (!a) return; if (a.href.startsWith('tel:')) window.__t.tel++; else if (!e.defaultPrevented) window.__t.wa++; e.preventDefault(); });
    try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (s) => { window.__t.clip = s; return Promise.resolve(); } } }); } catch (e) { }
  });
  const T = () => page.evaluate(() => window.__t); await arm();
  /* the words that are drawn into the lock screen picture */
  const drawn = () => page.evaluate(() => { const P = CanvasRenderingContext2D.prototype, old = P.fillText, got = []; P.fillText = function (s) { got.push(s); return old.apply(this, arguments); }; const b = document.querySelector('#bgs [aria-pressed="true"]'); b.click(); P.fillText = old; return got.join('\n').replace(/[\u2066-\u2069]/g, '').replace(/\u00a0/g, ' '); });

  /* 1. first visit: a sample card marked as an example, and nothing can go out before there is a name and a phone number */
  expect((await txt('#faces')).includes(t('s_name')) && (await txt('#faces')).includes(t('print_col_ex')) && (await n('#faces .wc')) === 2, 'a sample card with front and back, marked as example');
  expect((await n('[data-i18n="privacy"]')) === 1, 'the privacy line is there once'); expect(await page.isVisible('[data-i18n="opt_h"]') && (await txt('[data-i18n="opt_h"]')) === t('opt_h'), 'the form says that a name and one number are enough');
  await page.click('#b-print'); await page.click('#b-wa'); await page.click('#b-save'); await page.click('#b-copy'); await wait();
  expect((await T()).print === 0 && (await T()).wa === 0 && !(await T()).clip, 'nothing is printed, sent or copied from the sample'); expect(await page.isVisible('#name'), 'a blocked button leads to the form');
  await part('need'); await wait(100); expect(await page.isVisible('#need') && !(await page.isVisible('#who-pr')), 'the second part says what is missing');
  expect((await page.locator('#bgs span').allTextContents()).join() === [t('red'), t('style_dark'), t('style_light')].join(), 'the three backgrounds have their names on the first visit');
  expect((await page.locator('.ex:visible').allTextContents()).join() === Array(3).fill(t('print_col_ex')).join(), 'page, picture and message are marked as example');

  /* 2. the form */
  await page.fill('#name', 'Kamla <b>Devi</b>'); await page.click('#go'); await wait(100); expect(await page.isVisible('#name'), 'no phone number yet: stays in the form');
  await page.selectOption('#blood', 'AB−'); await page.fill('#age', '६५'); await wait(); let c = (await d()).cards[0]; const Y = new Date().getFullYear();
  expect(c.age === '65' && c.year === Y && (await txt('#faces')).includes('65 (' + Y + ')'), 'age typed in Hindi digits, with its year: ' + c.age);
  await page.fill('#age', '999'); await page.locator('#age').blur(); expect((await val('#age')) === '' && (await d()).cards[0].age === '', 'an impossible age does not stay in the field'); await page.fill('#age', '65');
  await page.fill('#dob', (Y + 3) + '-01-01'); await page.locator('#dob').blur(); expect((await val('#dob')) === '' && (await d()).cards[0].dob === '' && (await d()).cards[0].age === '65', 'nor a day of birth in the future');
  await page.fill('#dob', '1958-03-12'); await wait(); c = (await d()).cards[0]; expect(c.dob === '1958-03-12' && c.age === '' && (await val('#age')) === '' && /12.*1958/.test(await txt('#faces')), 'date of birth takes the place of the age');
  await page.fill('#age', '66'); await wait(); expect((await val('#dob')) === '' && (await d()).cards[0].dob === '', 'and the age that of the date'); await page.fill('#dob', '1958-03-12');
  await page.fill('[data-who="0"]', 'Priya, daughter'); await page.fill('[data-tel="0"]', '98765'); await page.locator('[data-tel="0"]').blur(); expect((await txt('.odd')) === t('tel_q', { n: 5 }) && await page.isVisible('.odd'), 'a number that is too short is asked about');
  await page.fill('[data-tel="0"]', '98765 43210'); expect(!(await page.isVisible('.odd')), 'and the hint goes when it is right');
  await page.click('#more'); await page.fill('[data-who="1"]', 'Ravi, son'); await page.fill('[data-tel="1"]', '+91 98765 43211'); await page.click('#more'); expect((await n('[data-tel]')) === 3 && !(await page.isVisible('#more')), 'three numbers at most');
  await page.fill('#alg', 'Penicillin'); await page.fill('#ill', 'Diabetes'); await page.fill('#med', 'Metformin 500 mg'); await page.fill('#doc', 'Dr Rao, 080 2222 3333'); await page.fill('#lng', 'Hindi'); await page.fill('#addr', 'Shivaji Nagar'); await page.fill('#note', 'Uses a hearing aid'); await wait();
  expect(!(await page.isVisible('#secret')), 'phone numbers are no secret'); await page.fill('#note', 'आधार १२३४ ५६७८ ९०१२'); await wait(); expect(await page.isVisible('#secret'), 'an Aadhaar number is noticed, in Hindi digits too');
  await page.fill('#note', 'Account 12345678901234'); await wait(); expect(await page.isVisible('#secret'), 'a long account number too'); await page.fill('#note', 'Uses a hearing aid'); await wait(); expect(!(await page.isVisible('#secret')), 'warning gone');
  const front = await txt('#faces [data-side="front"]'), back = await txt('#faces [data-side="back"]');
  expect(front.includes('Kamla <b>Devi</b>') && (await n('#faces .wf-n b')) === 0 && front.includes('AB−') && front.includes('98765 43210') && front.includes('+91 98765 43211') && (await n('#faces .wf-c')) === 2, 'front of the card, typed tags stay text, the empty third number is left out');
  expect(['Penicillin', 'Diabetes', 'Metformin', 'Dr Rao', 'Hindi', 'Shivaji Nagar', 'Uses a hearing aid', '112'].every((s) => back.includes(s)), 'back of the card');

  /* 3. a second person takes the shared numbers over, but not herself */
  await page.click('#add'); expect((await d()).cards.length === 2 && (await val('#name')) === '', 'a new empty card'); await page.click('#add'); expect((await d()).cards.length === 2, 'no second empty card');
  await page.fill('#name', 'Priya Devi'); const first = (await d()).cards[0].id; await page.selectOption('#same', first); await wait(); c = (await d()).cards[1];
  expect(c.who.length === 1 && c.who[0].n === 'Ravi, son' && c.doc.startsWith('Dr Rao') && c.addr === 'Shivaji Nagar' && c.alg === '' && c.ill === '', 'numbers, doctor and address copied, nothing about health');
  expect((await txt('#undo-t')) === t('same_ok') && await page.isVisible('#undo'), 'asks to check it once'); await page.click('#btn-undo'); expect((await d()).cards[1].who[0].p === '', 'undo');
  await page.fill('[data-who="0"]', 'Amit, husband'); await page.fill('[data-tel="0"]', '98111 22333'); await wait(); await page.selectOption('#same', first); await wait(); expect((await d()).cards[1].who.map((w) => w.n).join('|') === 'Amit, husband|Ravi, son', 'a number that was typed on this card stays when others are copied: ' + JSON.stringify((await d()).cards[1].who));
  await page.selectOption('#same', first); await wait(); expect((await d()).cards[1].who.length === 2, 'copied twice: nobody comes twice'); await page.click('#btn-undo'); await page.fill('[data-who="0"]', ''); await page.fill('[data-tel="0"]', ''); await page.fill('[data-who="1"]', ''); await page.fill('[data-tel="1"]', ''); await wait(); await page.selectOption('#same', first); await wait();
  await page.click('#del'); expect((await d()).cards.length === 1 && (await txt('#undo-t')) === t('deleted', { name: 'Priya Devi' }), 'card deleted'); await page.click('#btn-undo'); await wait(); expect((await d()).cards.length === 2 && (await val('#name')) === 'Priya Devi', 'and back again');

  /* 4. the phone's own contact list (Android): only what the person chose */
  await page.evaluate(() => { Object.defineProperty(navigator, 'contacts', { configurable: true, value: { select: () => Promise.resolve([{ name: ['Anil'], tel: ['99999 11111'] }, { name: ['Sunita'], tel: [] }, { name: ['Mohan'], tel: ['99999 22222'] }, { name: ['Four'], tel: ['99999 33333'] }]) } }); });
  await page.click('.people .chip[data-id="' + (await d()).cards[1].id + '"]'); await page.click('#pick'); await wait(); expect((await d()).cards[1].who.map((w) => w.n).join() === 'Ravi, son,Anil,Mohan', 'contacts fill the free places: ' + JSON.stringify((await d()).cards[1].who));

  /* 5. wallet cards on paper */
  await part('need'); await wait(); expect(!(await page.isVisible('#need')) && (await page.locator('.ex:visible').count()) === 0 && (await n('#pages .cut')) === 2 && (await n('[data-print]')) === 2, 'two people, two cards on the page');
  await page.selectOption('#copies', '4'); await wait(); expect((await n('#pages .cut')) === 8 && (await page.evaluate(() => window.__appTest.pages())) === 2, 'eight cards need two pages');
  await page.locator('[data-print]').nth(1).uncheck(); await page.selectOption('#copies', '1'); await wait(); expect((await n('#pages .cut')) === 1, 'only the chosen person'); await page.locator('[data-print]').nth(1).check(); await wait();
  await page.check('#qr'); await wait(); await page.click('#b-print'); await wait(); let w = await T(); expect(w.print === 1 && w.paper.includes('Kamla <b>Devi</b>') && w.paper.includes('Priya Devi'), 'printed with both people');
  await page.emulateMedia({ media: 'print' });
  const mm = await page.evaluate(() => { const k = 25.4 / 96, r = (e) => e.getBoundingClientRect(), f = [...document.querySelectorAll('#paper .wc')], q = document.querySelector('#paper svg'), pr = document.querySelector('#paper .cut'); return { n: f.length, w: f.map((e) => r(e).width * k), h: f.map((e) => r(e).height * k), qr: r(q).width * k, side: Math.abs(r(f[0]).top - r(f[1]).top) < 1, pair: r(pr).width * k, cut: getComputedStyle(pr).outlineStyle, fold: getComputedStyle(pr, '::after').borderInlineStartStyle, page: r(document.querySelector('#paper .pg')).height * k, cropped: [...document.querySelectorAll('#paper .wf-b')].filter((b) => b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1).length, form: document.getElementById('v-card').offsetHeight + document.getElementById('v-out').offsetHeight }; });
  expect(mm.n === 4 && mm.w.every((x) => Math.abs(x - 85.6) < 0.2) && mm.h.every((x) => Math.abs(x - 54) < 0.2) && mm.side && Math.abs(mm.pair - 171.2) < 0.3, 'every side is 85.6 x 54 mm, front and back next to each other: ' + JSON.stringify(mm));
  expect(mm.cut === 'dashed' && mm.fold === 'dotted' && mm.page <= 297 && mm.cropped === 0 && mm.form === 0, 'cut line, fold line, nothing cropped, only the cards on paper: ' + JSON.stringify(mm)); await page.emulateMedia({ media: null });

  /* 6. the QR code holds the text itself, and its little squares are large enough to scan */
  const q = await page.evaluate(() => { const c = window.__appTest.d().cards[0], r = window.__appTest.qr(c), m = window.QRGen.encode(r.text, r.ecl, {}), size = m.size, path = document.querySelector('#pages .cut svg path').getAttribute('d'); let on = 0, drawn = 0; m.modules.forEach((row) => row.forEach((v) => { on += v ? 1 : 0; })); path.replace(/h(\d+)v1/g, (a, k) => { drawn += +k; }); return Object.assign(r, { on, drawn, size2: size }); });
  expect(q.text.includes('Kamla <b>Devi</b>') && q.text.includes('98765 43210') && q.text.includes('Penicillin') && q.text.includes('AB-') && !q.text.includes('−') && !/https?:/.test(q.text) && q.on === q.drawn && q.size === q.size2 && Math.abs(mm.qr - q.mm) < 0.2 && q.cell >= (q.ecl === 'L' ? 0.419 : 0.459) && q.mm <= 40, 'QR code: ' + JSON.stringify(q).slice(0, 300));
  await page.click('.people .chip[data-id="' + first + '"]'); await page.fill('#med', 'दवाई '.repeat(39)); await page.fill('#ill', 'बीमारी '.repeat(16)); await wait(); await part('need'); await wait();
  expect(await page.isVisible('#qr-no') && (await txt('#qr-no')).includes(t('qr_no')) && (await n('#pages svg')) === 1, 'a text that is too long for a QR code is said, the other card keeps its code');
  for (const [k, v] of [['alg', 80], ['ill', 80], ['med', 200]]) await page.fill('#' + k, 'W'.repeat(v)); await wait(); await part('need'); await wait(); expect(await page.isVisible('#qr-no') && !(await page.isVisible('#long')) && (await n('#pages svg')) === 1 && (await n('#pages .cut')) === 2, 'when a code leaves too little room for the words, the card is printed without it and the tool says so');

  /* 7. as much text as the fields take: either everything is on the card, or the tool says so and does not print */
  const long = { name: 50, alg: 120, ill: 120, med: 200, doc: 100, lng: 40, addr: 120, note: 120 }; for (const k of Object.keys(long)) await page.fill('#' + k, 'Wwwwwww mmmmmm '.repeat(14).slice(0, long[k]).trim()); await wait(300);
  await part('need'); await page.uncheck('#qr'); await wait(); let fit = await page.evaluate(() => ({ over: document.querySelectorAll('#pages [data-over]').length, cropped: [...document.querySelectorAll('#pages .wc:not([data-over]) .wf-b')].filter((b) => b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1).length, lock: window.__appTest.lock() }));
  expect(fit.cropped === 0 && (fit.over > 0) === (await page.isVisible('#long')) && fit.lock.over === (await page.isVisible('#lock-long')), 'long texts: ' + JSON.stringify(fit)); const before = (await T()).print; await page.click('#b-print'); await wait(); expect((await T()).print === before + (fit.over ? 0 : 1), 'a card that would be cropped is not printed');
  if (fit.over) { await page.evaluate(() => window.dispatchEvent(new Event('beforeprint'))); expect((await txt('#paper')).includes(t('long_c')) && (await n('#paper .wc')) === 0, 'nor with the printing command of the browser'); }
  await page.fill('#med', 'x'.repeat(200)); await wait(); await part('need'); await wait(); expect((await page.evaluate(() => [...document.querySelectorAll('#pages .wc:not([data-over]) .wf-b')].every((b) => b.scrollWidth <= b.clientWidth + 1))), 'one endless word is broken');
  for (const [k, v] of Object.entries({ name: 'Kamla Devi', alg: 'Penicillin', ill: 'Diabetes', med: 'Metformin 500 mg', doc: 'Dr Rao', lng: 'Hindi', addr: 'Shivaji Nagar', note: '' })) await page.fill('#' + k, v); await wait(300);

  /* 8. lock screen: 1080 x 2400, plain above 780 (clock) and below 2020 (buttons), three backgrounds, no address */
  await part('need'); await wait(); const looks = [];
  for (const bg of ['red', 'dark', 'light']) {
    await page.click('[data-bg="' + bg + '"]'); await wait(120);
    const r = await page.evaluate(() => { const cv = document.getElementById('lock'), x = cv.getContext('2d'), plain = (y0, y1) => { for (let y = y0; y < y1; y += 7) { const p = x.getImageData(0, y, 1080, 1).data; for (let i = 4; i < p.length; i += 4) if (Math.abs(p[i] - p[i % 4]) > 3 || Math.abs(p[i + 1] - p[1]) > 3) return y; } return 0; }, side = x.getImageData(0, 800, 70, 1200).data; let ink = 0; const mid = x.getImageData(100, 900, 880, 1000).data; for (let i = 0; i < mid.length; i += 400) if (Math.abs(mid[i] - mid[400]) > 60) ink++; let edge = 0; for (let y = 0; y < 1200; y++) for (let k = 0; k < 70; k++) if (Math.abs(side[(y * 70 + k) * 4] - side[y * 280]) > 3) edge++; return { w: cv.width, h: cv.height, top: plain(0, 780), low: plain(2020, 2400), edge, ink, first: [...x.getImageData(5, 5, 1, 1).data].join(), l: window.__appTest.lock() }; });
    expect(r.w === 1080 && r.h === 2400 && r.top === 0 && r.low === 0 && r.edge === 0 && r.ink > 20 && r.l.top >= 790 && r.l.bottom <= 2010 && !r.l.over, bg + ' lock screen keeps clear of the clock and the buttons: ' + JSON.stringify(r)); looks.push(r.first);
  }
  expect(new Set(looks).size === 3, 'three different backgrounds'); await page.click('[data-bg="red"]');
  let pic = await drawn(); expect(['Kamla Devi', 'AB−', 'Priya, daughter', '98765 43210', 'Penicillin', 'Metformin 500 mg'].every((s) => pic.includes(s)) && !pic.includes('Shivaji') && !/1958/.test(pic), 'the picture has the important lines, not the address or the date of birth: ' + pic);
  await part('name'); await page.fill('#age', '68'); await wait(); await part('need'); await wait(); pic = await drawn(); expect(pic.includes('68 (' + Y + ')'), 'an age is on the picture: ' + pic); await part('name'); await page.fill('#dob', '1958-03-12'); await wait(); await part('need'); await wait();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#b-save')]), png = fs.readFileSync(await dl.path()); expect(/^emergency-card-\d+\.png$/.test(dl.suggestedFilename()) && png.readUInt32BE(16) === 1080 && png.readUInt32BE(20) === 2400, 'saved picture is 1080 x 2400');

  /* 9. WhatsApp: the link carries exactly the text that is shown, address included; another language for the labels only */
  let msg = await txt('#msg'); const href = await page.getAttribute('#b-wa', 'href'); expect(href === 'https://wa.me/?text=' + encodeURIComponent(msg) && ['Kamla Devi', '98765 43210', 'Penicillin', 'Shivaji Nagar', t('c112')].every((s) => msg.includes(s)), 'WhatsApp text: ' + msg);
  await page.click('#b-copy'); expect((await T()).clip === msg, 'copied text'); await page.selectOption('#lang', 'ur'); await wait(300); msg = await txt('#msg'); const ur = await page.evaluate(() => [window.APP_STRINGS.ur.title_c, document.querySelector('#pages .wf').dir, document.documentElement.lang]);
  expect(msg.startsWith(ur[0]) && ur[1] === 'rtl' && ur[2] !== 'ur' && msg.includes('\u206698765 43210\u2069') && msg.includes('\u2066Metformin 500 mg\u2069'), 'Urdu labels on the card, the page keeps its language, numbers keep their order'); await page.selectOption('#lang', ur[2]); await wait();

  /* 10. helplines: every number that was found on a government page on the date shown, 112 first, large, and readable without a phone */
  const want = ['112', '108', '102', '100', '101', '181', '1098', '14567', '1930', '14416', '14446', '1033', '139', '1906', '1554']; await part('lines');
  const got = await page.evaluate(() => [...document.querySelectorAll('#lines a')].map((a) => ({ href: a.getAttribute('href'), n: a.querySelector('b').textContent, name: a.querySelector('strong').textContent.trim(), when: a.querySelector('small').textContent.trim(), h: a.offsetHeight, cp: a.parentNode.querySelector('.cp').dataset.copy })));
  expect(got.map((x) => x.n).join() === want.join() && got.every((x) => x.href === 'tel:' + x.n && x.cp === x.n && x.name && x.when && x.h >= 56), 'helplines: ' + JSON.stringify(got.map((x) => [x.href, x.h]))); expect(new Set(got.map((x) => x.when)).size === want.length, 'every number says when to call');
  expect((await txt('#checked')).includes('2026') && (await txt('#checked')).includes('26'), 'the day of the check is shown'); await page.evaluate(() => document.querySelector('[data-copy="1930"]').click()); expect((await T()).clip === '1930', 'a number can be copied');
  const p0 = (await T()).print; await page.click('#b-list'); await wait(); w = await T(); expect(w.print === p0 + 1 && want.every((x) => w.paper.includes(x)) && !w.paper.includes('Kamla'), 'the list is printed, without the family');

  /* 11. kept after a reload; broken data does not break the tool; the last card can go too */
  await page.reload(); await page.waitForFunction(() => window.__appTest); expect((await d()).cards.length === 2 && (await val('#name')) === 'Kamla Devi' && (await val('#dob')) === '1958-03-12', 'kept after reload');
  const bad = await page.evaluate(() => { const E = window.ECARD, c = E.clean({ cards: [null, 5, 'x', { id: 'a', name: 7, blood: 'Z', dob: '2030-02-31', age: '900', who: [null, { n: {}, p: 12345 }, 3], alg: ['x'] }, { id: 'a', name: '<b>' }], cur: 'nope' }); return { n: c.cards.length, a: c.cards[0], ids: c.cards[0].id !== c.cards[1].id, cur: c.cur === c.cards[0].id, none: E.clean('x').cards.length, arr: E.clean({ cards: {} }).cards.length }; });
  expect(bad.n === 2 && bad.a.name === '7' && bad.a.blood === '' && bad.a.dob === '' && bad.a.age === '' && bad.a.who[0].p === '12345' && bad.a.alg === '' && bad.ids && bad.cur && bad.none === 1 && bad.arr === 1, 'broken data is cleaned: ' + JSON.stringify(bad));
  await page.evaluate(() => window.EDU.store('emergency-card').set('book', { cards: Array.from({ length: 60 }, (x, i) => ({ id: 'c' + i, name: 'Child ' + (i + 1), who: [{ n: 'Home', p: '9876543210' }] })), cur: 'c59' })); await page.reload(); await page.waitForFunction(() => window.__appTest);
  expect((await d()).cards.length === 60 && (await val('#name')) === 'Child 60' && await page.isVisible('#add') && (await page.evaluate(() => window.__appTest.pages())) === 15, 'sixty cards are all there after a reload');
  await page.evaluate(() => { const s = window.EDU.store('emergency-card'); s.set('book', { cards: 'oops', cur: 4 }); s.set('opt', [1]); }); await page.reload(); await page.waitForFunction(() => window.__appTest); expect((await d()).cards.length === 1 && (await txt('#faces')).includes(t('print_col_ex')), 'starts again after a broken record');
  await page.fill('#name', 'A'); await page.click('#del'); expect((await d()).cards.length === 1 && (await val('#name')) === '' && await page.isVisible('#undo'), 'the last card can be deleted'); await page.click('#btn-undo'); expect((await val('#name')) === 'A', 'and brought back');
  expect(w.tel === 0, 'no helpline was called');
};
