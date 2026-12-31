/* Interaction test for WhatsApp Business Link Kit (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t, lang }) {
  const link = () => page.inputValue('#linkOut');
  const kind = () => page.getAttribute('#phoneStatus', 'data-kind');

  // 0. starts on the link tab with a ready template and a "choose a chat" link (no number)
  await page.waitForSelector('#tab-link[aria-selected="true"]');
  let l = await link();
  expect(l.startsWith('https://wa.me/?text='), 'default link has no number, got ' + l.slice(0, 40));
  expect((await page.inputValue('#msg')).length > 20, 'a ready-made message is filled in');

  // 1. '098765 43210' + message -> exact wa.me link (newline %0A, emoji UTF-8)
  await page.fill('#cc', '91');
  await page.fill('#phone', '098765 43210');
  const msg = 'Hello Priya!\nYour order #42 is ready 🎉 & packed';
  await page.fill('#msg', msg);
  l = await link();
  expect(l === 'https://wa.me/919876543210?text=' + encodeURIComponent(msg), 'exact link, got ' + l);
  expect(l.includes('%0A'), 'newline encoded as %0A');
  expect(await kind() === 'mobile', 'Indian mobile recognised, got ' + (await kind()));
  expect((await page.getAttribute('#openWa', 'href')) === l, 'Open in WhatsApp uses the same link');
  // Ctrl+Enter = "Open in WhatsApp" once, and this page must stay (window.open + 'noopener' returns null)
  await page.evaluate(() => { window.__opened = 0; document.getElementById('openWa').addEventListener('click', (e) => { e.preventDefault(); window.__opened++; }); });
  await page.focus('#msg');
  await page.keyboard.press('Control+Enter');
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.__opened) === 1 && page.url().includes('whatsapp-business-kit'), 'Ctrl+Enter opens the chat once and keeps this page, url=' + page.url().slice(0, 50));

  // 2. other ways of writing the same number (incl. Devanagari digits and the 00 prefix)
  for (const v of ['+91 98765 43210', '98765-43210', '919876543210', '0091 9876543210', '(+91) 98765-43210', '+९१ ९८७६५ ४३२१०', '98765 43210 / 91234 56789']) {
    await page.fill('#phone', v);
    l = await link();
    expect(l.startsWith('https://wa.me/919876543210?text='), v + ' -> ' + l.slice(0, 40));
  }
  // landline warns, a short number is an error, a UAE number is international
  await page.fill('#phone', '011 2345 6789');
  expect(await kind() === 'landline', 'landline warning, got ' + (await kind()));
  await page.fill('#phone', '98765');
  expect(await kind() === 'len', 'too few digits, got ' + (await kind()));
  await page.fill('#phone', '+971 50 123 4567');
  expect(await kind() === 'intl' && (await link()).startsWith('https://wa.me/971501234567?'), 'UAE number kept as international');
  await page.fill('#phone', '98765 43210');

  // 3. WhatsApp formatting preview
  await page.fill('#msg', '*Sale* today _only_ ~₹999~ `code` ```mono```\n> quoted line\n- one\n- two\n1. first');
  expect((await page.textContent('#preview strong')) === 'Sale', '*Sale* renders <strong>');
  expect((await page.textContent('#preview em')) === 'only', '_only_ renders <em>');
  expect((await page.textContent('#preview s')) === '₹999', '~₹999~ renders <s>');
  expect(await page.$$eval('#preview .wa-list li', (e) => e.length) === 3, 'bullet + numbered list items');
  expect(await page.$$eval('#preview blockquote', (e) => e.length) === 1, 'quote block');
  expect(await page.$$eval('#preview .wa-mono, #preview .wa-ic', (e) => e.length) === 2, 'monospace + inline code');
  await page.fill('#msg', 'snake_case_name and 2*3*4 stay plain');
  expect(await page.$$eval('#preview strong, #preview em', (e) => e.length) === 0, 'markers inside words are not formatting');

  // 4. bold button wraps the selected word
  await page.fill('#msg', 'Big sale');
  await page.$eval('#msg', (ta) => { ta.focus(); ta.setSelectionRange(0, 3); });
  await page.click('#fmt-bold');
  expect((await page.inputValue('#msg')) === '*Big* sale', 'bold toolbar, got ' + (await page.inputValue('#msg')));

  // 5. template + fill-in details; empty UPI drops its line. Untouched details are grey examples (placeholders)
  expect((await page.inputValue('#f-shop')) === '' && (await page.getAttribute('#f-shop', 'placeholder')).length > 2, 'example shop name is a placeholder, not a value');
  await page.click('[data-tpl="payment"]');
  expect((await page.inputValue('#msg')).includes('{upi}'), 'payment template has {upi}');
  await page.fill('#f-name', 'Ravi');
  await page.fill('#f-amount', '₹12500');
  await page.fill('#f-upi', 'ravi.store@okaxis');
  let pv = await page.textContent('#preview');
  expect(pv.includes('Ravi') && pv.includes('12,500') && pv.includes('ravi.store@okaxis'), 'details filled in: ' + pv.slice(0, 120));
  await page.fill('#f-upi', '');
  pv = await page.textContent('#preview');
  expect(!pv.includes('{upi}') && !pv.includes('UPI'), 'empty UPI line left out');

  // 6. UTM tags on website links (not on WhatsApp links)
  await page.fill('#msg', 'See https://shop.example.in/offers. Chat: https://wa.me/919876543210');
  await page.$eval('#utmBox', (d) => { d.open = true; });
  await page.check('#utmOn');
  await page.fill('#utm-campaign', 'Diwali Sale');
  const text = decodeURIComponent((await link()).split('?text=')[1]);
  expect(text.includes('https://shop.example.in/offers?utm_source=whatsapp&utm_medium=social&utm_campaign=diwali_sale.'), 'utm tags added: ' + text);
  expect(text.includes('Chat: https://wa.me/919876543210') && !/wa\.me\/919876543210\?utm/.test(text), 'wa.me link untouched');
  await page.uncheck('#utmOn');

  // 7. very long Hindi message -> long-link warning
  await page.fill('#msg', 'नमस्ते '.repeat(160));
  expect(await page.isVisible('#longWarn'), 'long link warning visible');
  await page.fill('#msg', 'Hi {name}, ₹{amount} is due on {date}. — {shop}');
  expect(!(await page.isVisible('#longWarn')), 'warning hidden for a short message');

  // 8. customer list: 3 CSV rows -> 3 personal links
  await page.click('#tab-list');
  await page.fill('#listIn', 'Name,Phone,Amount,Due date\nKiran Mehta,98765 43210,1250,2026-10-15\nArjun Rao,+91 91234 56789,"2,500",20-10-2026\nFatima Khan,07000012345,800,25 Oct');
  await page.waitForFunction(() => (document.querySelector('#rows .lrow .lname') || {}).textContent.includes('Kiran Mehta'), null, { timeout: 5000 });
  expect(await page.$$eval('#rows .lrow', (e) => e.length) === 3, '3 rows from 3 CSV lines');
  const hrefs = await page.$$eval('#rows .lopen', (a) => a.map((x) => x.getAttribute('href') || ''));
  expect(hrefs.length === 3 && hrefs.every(Boolean), '3 personal links, got ' + hrefs.length);
  const waLinks = await page.evaluate(() => {
    const sel = document.getElementById('openMode'); sel.value = 'wa'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    return Array.from(document.querySelectorAll('#rows .lopen')).map((a) => a.getAttribute('href'));
  });
  expect(waLinks[0].startsWith('https://wa.me/919876543210?text=') && waLinks[1].startsWith('https://wa.me/919123456789?text=') && waLinks[2].startsWith('https://wa.me/917000012345?text='), 'numbers normalised: ' + waLinks.map((x) => x.slice(0, 28)).join(' | '));
  const m1 = decodeURIComponent(waLinks[0].split('?text=')[1]), m2 = decodeURIComponent(waLinks[1].split('?text=')[1]);
  expect(m1.startsWith('Hi Kiran Mehta, ₹1,250 is due on '), 'row 1 personalised: ' + m1);
  expect(m2.startsWith('Hi Arjun Rao, ₹2,500 is due on 20-10-2026'), 'row 2 personalised: ' + m2);
  expect(m1.includes('2026') && !m1.includes('{date}'), 'ISO date formatted: ' + m1);
  expect(m1.endsWith('— {shop}') && !m1.includes(await page.getAttribute('#f-shop', 'placeholder').catch(() => '##')), 'the example shop name is never sent to a real list: ' + m1);
  expect(await page.$$eval('#rows .lrow .lwarn.soft', (e) => e.length) >= 3, 'each row warns that {shop} is missing');
  // first name only
  await page.check('#firstName');
  const m1b = decodeURIComponent((await page.getAttribute('#rows .lrow:first-child .lopen', 'href')).split('?text=')[1]);
  expect(m1b.startsWith('Hi Kiran, '), 'first name only: ' + m1b);

  // 9. "sent" tick is saved on this device and the next-chat button moves on
  expect((await page.getAttribute('#listProgress', 'data-done')) === '0', 'nothing sent yet');
  await page.check('#rows .lrow:first-child .lsent');
  expect((await page.getAttribute('#listProgress', 'data-done')) === '1', 'one ticked');
  expect((await page.getAttribute('#openNext', 'href')).startsWith('https://wa.me/919123456789'), 'next chat is row 2');
  await page.reload();
  await page.waitForSelector('#tab-list[aria-selected="true"]');
  await page.waitForFunction(() => document.querySelectorAll('#rows .lrow').length === 3, null, { timeout: 5000 });
  expect((await page.getAttribute('#listProgress', 'data-done')) === '1', 'tick survives a reload');
  expect(await page.isChecked('#rows .lrow:first-child .lsent'), 'row 1 still ticked');

  // 10. a bad number is flagged and gets no link
  await page.fill('#listIn', 'Name,Phone\nRaju,12345\nSeema,9.87654E+09\nMeena,9988776655');
  await page.waitForFunction(() => (document.querySelector('#rows .lrow .lname') || {}).textContent.includes('Raju'), null, { timeout: 5000 });
  expect(await page.$$eval('#rows .lrow', (e) => e.length) === 3, 'three rows');
  expect(await page.$$eval('#rows .lrow.bad', (e) => e.length) === 2, 'two rows need a check');
  expect(await page.$$eval('#rows .lopen[href]', (e) => e.length) === 1, 'only the valid row has a link');

  // 10b. typical Indian sheet: serial-number column first, "Fee Due", two numbers in one cell, a wrong date
  await page.fill('#listIn', 'Sr No,Name,Mobile No,Fee Due,Due Date\n1,Aarav Shah,98765 43210 / 91234 56789,1500,2026-02-30\n2,Diya Nair,9988776655,"2,000",2026-11-05\n3,Kabir Das,9000012345,750,2026-11-06');
  await page.waitForFunction(() => (document.querySelector('#rows .lrow .lname') || {}).textContent.includes('Aarav'), null, { timeout: 5000 });
  const map = await page.evaluate(() => ['name', 'phone', 'amount', 'date'].map((k) => document.getElementById('map-' + k).value).join(','));
  expect(map === '1,2,3,4', 'Sr No is not the phone or amount column, Fee Due is the amount: ' + map);
  expect(await page.$$eval('#rows .lrow.bad', (e) => e.length) === 0, 'no row flagged bad');
  const h3 = await page.$$eval('#rows .lopen', (a) => a.map((x) => x.getAttribute('href') || ''));
  expect(h3[0].startsWith('https://wa.me/919876543210?text='), 'first of two numbers used: ' + h3[0].slice(0, 30));
  const a3 = decodeURIComponent(h3[0].split('?text=')[1]);
  expect(a3.includes('₹1,500') && a3.includes('2026-02-30'), 'amount formatted, impossible date kept as typed: ' + a3);
  // CSV download keeps phone numbers as text for Excel ("+91 98765 43210", not +919876543210 -> 9.19877E+11)
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), page.click('#exportCsv')]);
  const csvOut = require('fs').readFileSync(await dl.path(), 'utf8');
  expect(csvOut.split(/\r?\n/)[1].split(',')[2] === '+91 98765 43210', 'CSV phone stays text: ' + csvOut.split(/\r?\n/)[1].slice(0, 60));
  // a double-click on "Open next chat" opens ONE chat and ticks one customer, not the next one too
  await page.evaluate(() => document.addEventListener('click', (e) => { if (e.target.closest('#openNext')) e.preventDefault(); }));
  const click1 = () => page.$eval('#openNext', (a) => a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })));
  await click1(); await page.waitForTimeout(150); await click1(); await page.waitForTimeout(150);
  expect((await page.getAttribute('#listProgress', 'data-done')) === '1', 'double-click ticks one row, got ' + (await page.getAttribute('#listProgress', 'data-done')));
  expect((await page.getAttribute('#openNext', 'href')).startsWith('https://wa.me/919988776655'), 'next chat is row 2');

  // 11. website button snippet
  await page.click('#tab-button');
  await page.fill('#b-phone', '98765 43210');
  let code = await page.textContent('#bCode');
  expect(code.includes('href="https://wa.me/919876543210?text=') && code.includes('right:20px'), 'snippet has the number and sits bottom right');
  await page.click('#b-pos [data-v="left"]');
  await page.click('#b-style [data-v="pill"]');
  code = await page.textContent('#bCode');
  expect(code.includes('left:20px') && code.includes('<span>'), 'left pill button snippet');
  expect(await page.isVisible('#contrastWarn'), 'white text on WhatsApp green warns about contrast');
  await page.click('#b-ink [data-v="dark"]');
  expect(!(await page.isVisible('#contrastWarn')), 'dark text clears the warning');
  expect((await page.getAttribute('#bPreview', 'href')).startsWith('https://wa.me/919876543210'), 'preview button links to the number');
  await page.click('#tab-link');

  // 12. outside India: other messages in ten languages, any country's numbers and money, no UPI, no festival, not the look of the brand; India stays as it is
  const BY = require('../world/regions.js').BY, P = 'edu.whatsapp-business-kit.';
  const saved = () => page.evaluate((p) => JSON.stringify(Object.keys(localStorage).filter((k) => k.indexOf(p) === 0 && k !== p + 'w_state').sort().map((k) => [k, localStorage[k]])), P);
  const visit = async (c) => { await page.evaluate((r) => localStorage.setItem('edu.region', JSON.stringify(r)), BY[c]); await page.reload(); await page.waitForSelector('#f-pay', { state: 'attached' }); await page.waitForTimeout(250); };
  const seen = () => page.evaluate(() => { const c = document.querySelector('#app').cloneNode(true); c.querySelectorAll('[data-in], .edu-about, .edu-related, .edu-foot, #edu-foot-about').forEach((e) => e.remove()); return c.textContent + [...document.querySelectorAll('#app input, #app textarea, #app [title], #app [aria-label]')].filter((e) => !e.closest('[data-in]')).map((e) => ' ' + (e.value || '') + ' ' + (e.placeholder || '') + ' ' + e.title + ' ' + (e.getAttribute('aria-label') || '')).join(''); });
  const INDIAN = /₹|\bUPI\b|\{upi\}|festival|khata|diwali|okaxis|Priya|Sharma|\+91|98765|25D366|\bIndia|🪔|undefined|NaN/i;
  const preview = async () => (await page.innerText('#preview')).replace(/[\u00a0\u202f]/g, ' ');
  const num = async (v) => { await page.fill('#phone', v); return (await link()).replace('https://wa.me/', '').split('?')[0] + ' ' + (await kind()); };
  expect(!(await page.$('#f-pay')) && await page.isVisible('#tab-link') && (await page.$$('#msgLang option')).length === 12 && (await page.$$('#b-swatches .swatch[data-c="#25D366"]')).length === 1, 'India: UPI, 12 languages and its colours as before');
  await page.waitForTimeout(400); const india = await saved(), was = JSON.parse(JSON.parse(india).find((x) => /state$/.test(x[0]))[1]);
  expect(Object.keys(was).sort().join() === 'b,cc,f,firstName,header,list,map,msg,msgLang,openMode,phone,sent,tab,tpl,utm' && Object.keys(was.f).join() === 'name,amount,date,shop,upi,link', 'India: the same saved data: ' + Object.keys(was).join() + ' ' + Object.keys(was.f).join());

  await visit('US');
  expect(await page.inputValue('#cc') === '1' && await page.inputValue('#phone') === '' && await page.inputValue('#msgLang') === (lang === 'en' ? 'en' : lang), 'US: code 1, nothing of what was typed in India');
  expect((await page.$$('#msgLang option')).length === (lang === 'en' ? 10 : 11), 'US: ten languages for the messages');
  for (const [v, want] of [['(202) 555-0123', '12025550123 intl'], ['1 202 555 0123', '12025550123 intl'], ['+1 202-555-0123', '12025550123 intl'], ['202 555 012', '1202555012 len'], ['+44 7700 900123', '447700900123 intl'], ['00 44 7700 900123', '447700900123 intl']]) { const got = await num(v); expect(got === want, 'US: ' + v + ' -> ' + got); }
  await num('202-555-0123'); expect((await page.textContent('#phoneStatus')).includes('+1 202 555 0123'), 'US: the number is shown back');
  await page.selectOption('#msgLang', 'en'); await page.click('[data-tpl="payment"]');
  expect(/\{pay\}/.test(await page.inputValue('#msg')) && !/How to pay/.test(await preview()), 'US: without a way to pay that line is left out');
  await page.fill('#f-amount', '$1,250.5'); await page.fill('#f-pay', 'cash or card'); await page.fill('#f-shop', 'Blue Door Bikes'); await page.fill('#f-date', '2027-03-04');
  let w = await preview(); expect(/Blue Door Bikes: \$1,250\.50 is due on March 4, 2027/.test(w) && /How to pay: cash or card/.test(w), 'US: ' + w);
  for (const k of ['order', 'appt', 'offer', 'stock', 'delivery', 'review', 'thanks']) { await page.click(`[data-tpl="${k}"]`); w = await preview(); expect(!INDIAN.test(w) && w.length > 40 && !/\{(name|amount|date|shop)\}/.test(w), 'US ' + k + ': ' + w); }
  await page.selectOption('#msgLang', 'es'); w = await preview(); expect(/^¡Gracias/.test(w) && /\$1,250\.50/.test(w), 'US: a Spanish message with dollars: ' + w);
  await page.click('#tab-list'); expect((await page.$$('#rows .lrow')).length === 3 && (await page.$$('#rows .lrow.bad')).length === 0, 'US: the example list');
  await page.fill('#listIn', 'Customer,Cell,Balance,Due\nAnn Lee,(202) 555-0123,"$1,300.00",03/04/2027\nBob Ray,202-555-0145,75,03/05/2027\nCy Fox,555-0167,20,03/06/2027'); await page.waitForTimeout(350);
  expect(await page.evaluate(() => ['name', 'phone', 'amount', 'date'].map((k) => document.getElementById('map-' + k).value).join(',')) === '0,1,2,3', 'US: the columns are found');
  expect((await page.$$('#rows .lrow.bad')).length === 1 && /\$1,300/.test(await page.textContent('#rows .lrow')) && /\+1 202 555 0123/.test(await page.textContent('#rows .lrow')), 'US: a number without area code gets no link: ' + (await page.textContent('#rows')).slice(0, 200));
  const [usCsv] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), page.click('#exportCsv')]); expect(/Ann Lee,\+1 202 555 0123,/.test(require('fs').readFileSync(await usCsv.path(), 'utf8')), 'US: the phone stays text in the file');
  await page.click('#tab-button'); await page.fill('#b-phone', '202 555 0123'); const us = await page.textContent('#bCode'); expect(us.includes('href="https://wa.me/12025550123') && /background:#1D4ED8/i.test(us) && !/M12 2\.2a9\.8/.test(us), 'US: the website button in our own look');
  await page.click('#tab-link'); if (lang === 'en') { const all = await seen(); expect(!INDIAN.test(all), 'US: nothing Indian: ' + (INDIAN.exec(all) || '')); expect(!/colour|catalogue/i.test(all) && /\bcolor\b/.test(all), 'US: American spelling: ' + (/colour|catalogue/i.exec(all) || '')); }

  await visit('GB'); expect(await page.inputValue('#cc') === '44' && await num('07700 900123') === '447700900123 intl' && await num('+44 (0)7700 900123') === '447700900123 intl' && await num('44 7700 900123') === '447700900123 intl', 'United Kingdom: the 0 in front falls away'); if (lang === 'en') expect(/Icon and text colour/.test(await seen()), 'United Kingdom: British spelling');
  await visit('DE'); if (lang === 'en') expect(await page.inputValue('#msgLang') === 'de' && /^Hallo Anna|^Vielen Dank, Anna/.test(await preview()), 'Germany: the messages start in German: ' + await preview());
  await page.selectOption('#msgLang', 'de'); await page.click('[data-tpl="order"]'); await page.fill('#f-date', '2027-03-04'); await page.fill('#f-amount', ''); await page.click('#f-amount'); await page.keyboard.type('1250,50');
  w = await preview(); expect(/1\.250,50 €/.test(w) && /4\. März 2027/.test(w), 'Germany: 1.250,50 € and 4. März: ' + w);
  expect(await num('0171/3920012') === '491713920012 intl' && await num('0491 5550123') === '494915550123 intl', 'Germany: 0 in front, also when the area code starts like the country code');
  await page.click('#tab-list'); await page.fill('#listIn', 'Kunde;Handy;Betrag;Fällig\nAnna Berger;0171 3920012;1.250,50;05.03.2027\nLukas Winter;0171 3920045;80;06.03.2027'); await page.waitForTimeout(350);
  expect(/1\.250,50/.test(await page.textContent('#rows .lrow')) && (await page.$$('#rows .lrow.bad')).length === 0, 'Germany: a German list: ' + (await page.textContent('#rows .lrow')).slice(0, 160)); await page.click('#tab-link');
  // a number at home may begin with the digits of the country code itself
  await visit('IT'); expect(await num('06 5550 1234') === '390655501234 intl', 'Italy: the 0 of a landline stays');
  expect(await num('392 555 0123') === '393925550123 intl' && await num('39 392 555 0123') === '393925550123 intl' && await num('+39 06 5550 1234') === '390655501234 intl', 'Italy: a mobile number that begins with 39');
  await page.fill('#cc', '91'); expect(await num('91234 56789') === '919123456789 intl' && await num('91 91234 56789') === '919123456789 intl', 'code 91: a number that begins with 91');
  await page.fill('#cc', '55'); expect(await num('(55) 99123-4567') === '5555991234567 intl' && await num('55 11 99123-4567') === '5511991234567 intl', 'code 55: the area 55');
  await page.fill('#cc', '7'); expect(await num('8 701 555 0123') === '77015550123 intl' && await num('701 555 0123') === '77015550123 intl' && await num('7 701 555 0123') === '77015550123 intl', 'code 7: 8 in front falls away');
  await visit('HU'); expect(await num('06 20 555 0123') === '36205550123 intl', 'Hungary: 06 falls away');
  await visit('SA'); await page.selectOption('#msgLang', 'ar'); await page.click('[data-tpl="payment"]'); expect(/^مرحبًا/.test(await preview()) && await page.$eval('#f-name', (e) => e.dir) === 'rtl', 'Saudi Arabia: Arabic, right to left');

  await page.evaluate(() => localStorage.removeItem('edu.region')); await page.reload(); await page.waitForSelector('#tab-link[aria-selected="true"]'); await page.waitForTimeout(400);
  expect(await saved() === india && !(await page.$('#f-pay')) && await page.inputValue('#phone') === '98765 43210', 'back in India: everything typed there is still there');
};
