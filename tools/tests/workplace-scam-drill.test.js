/* Interaction test for Workplace Scam & Cyber Drill (run by tools/verify.js in en and hi).
   Plays the whole drill: every one of the scenarios is reached, answered and scored. */
module.exports = async function ({ page, expect, t }) {
  await page.waitForSelector('#card[data-id]', { timeout: 10000 });
  const data = await page.evaluate(() => window.DRILL_DATA.map((d) => ({ id: d.id, scam: d.scam, senderFlag: !!d.senderFlag })));
  const N = data.length;
  expect(N === 32, 'there are 32 scenarios, got ' + N);
  const byId = {};
  data.forEach((d) => { byId[d.id] = d; });
  expect(data.filter((d) => !d.scam).length >= 6, 'the drill mixes in genuine messages');

  const seen = new Set();
  let firstScamChecked = false;
  for (let i = 0; i < N; i++) {
    const id = await page.getAttribute('#card', 'data-id');
    expect(!seen.has(id), 'scenario shown twice: ' + id);
    seen.add(id);
    const d = byId[id];
    const title = (await page.textContent('#scTitle')).trim();
    expect(title.length > 5, 'scenario ' + id + ' has a title');

    // the very first scam: mark every red flag (sender line + flagged phrases) before answering
    if (d.scam && !firstScamChecked) {
      const codes = await page.$$eval('#card .chunk.live[data-code]', (els) => els.map((e) => e.getAttribute('data-key')));
      expect(new Set(codes).size === codes.length, 'tappable parts have unique keys: ' + codes.join(','));
      const parts = await page.$$('#card .chunk.live[data-code]');
      for (const h of parts) await h.click();
      const marked = await page.textContent('#markedN');
      expect(marked.includes(String(codes.length)), 'marked count shows ' + codes.length + ': ' + marked);
    }

    // answer: the first scenario wrongly on purpose, all others correctly
    const wrong = i === 0;
    const ans = (d.scam !== wrong) ? '#ansScam' : '#ansSafe';
    await page.click(ans);
    await page.waitForSelector('#verdict', { timeout: 5000 });
    const right = await page.getAttribute('#verdict', 'data-right');
    expect(right === (wrong ? '0' : '1'), `verdict for ${id} should be ${wrong ? 'wrong' : 'right'}, got ${right}`);
    expect(await page.isVisible('.callout.accent'), 'what-to-do advice shown for ' + id);

    if (d.scam) {
      const nFlags = await page.$$eval('#flagList li', (e) => e.length);
      expect(nFlags >= 1, 'scam ' + id + ' lists at least one red flag');
      if (!firstScamChecked) {
        firstScamChecked = true;
        const fr = await page.textContent('#flagsResult');
        expect(fr === t('flags_result', { found: String(nFlags), total: String(nFlags) }), 'all red flags found: ' + fr);
        // tapping a highlighted part explains that flag
        await page.click('#card .chunk.rf');
        expect(await page.isVisible('#flagExplain'), 'flag explanation opens');
      }
    }
    await page.click('#next');
  }
  expect(seen.size === N, 'every scenario was reached: ' + seen.size);

  // results: 31 of 32 correct
  await page.waitForSelector('#finalScore', { timeout: 5000 });
  const fs = (await page.textContent('#finalScore')).replace(/\s/g, '');
  expect(fs === `${N - 1}/${N}`, 'final score 31/32, got ' + fs);
  expect((await page.$$eval('#review .review-row', (e) => e.length)) === N, 'review lists every scenario');
  expect((await page.$$eval('#review .review-row.badr', (e) => e.length)) === 1, 'exactly one missed scenario in the review');

  // certificate picks up the score
  await page.click('#getCert');
  await page.fill('#certName', 'Asha Verma');
  const cert = await page.textContent('#cert');
  expect(cert.includes('Asha Verma'), 'name on the certificate');
  expect(cert.includes(t('cert_score', { score: String(N - 1), n: String(N), pct: '97' })), 'score on the certificate');
  expect(await page.isHidden('#certNoResult'), 'no "drill not done" warning');

  // what-to-do tab: six habits, 1930, printable checklist
  await page.click('#tab-todo');
  expect((await page.$$eval('#acts .act', (e) => e.length)) === 6, 'six habit cards');
  expect((await page.textContent('#panel-todo')).includes('1930'), '1930 helpline shown');
  await page.click('#printChecklist');
  expect((await page.getAttribute('#app', 'data-print')) === 'checklist', 'checklist print mode');
  await page.emulateMedia({ media: 'print' });
  expect(await page.isVisible('#acts') && !(await page.isVisible('#tabs')), 'only the checklist prints');
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));

  // team quiz: 2 teams, 6 scenarios, award points, finish with a winner
  await page.click('#tab-team');
  await page.click('[data-n="2"]');
  await page.click('[data-count="6"]');
  await page.fill('#team0', 'Accounts');
  await page.click('#teamStart');
  const qIds = new Set();
  for (let q = 0; q < 6; q++) {
    await page.waitForSelector('#reveal', { timeout: 5000 });
    qIds.add(await page.getAttribute('#teamCard', 'data-id'));
    await page.click('#reveal');
    await page.click('#award [data-team="0"]');
    if (q % 2 === 0) await page.click('#award [data-team="1"]');
    await page.click('#teamNext');
  }
  expect(qIds.size === 6, 'six different quiz scenarios');
  await page.waitForSelector('#winner', { timeout: 5000 });
  expect((await page.textContent('#winner')).includes('Accounts'), 'team Accounts wins: ' + (await page.textContent('#winner')));
  const sc = await page.$$eval('#scoreboard .tscore', (e) => e.map((x) => x.textContent.trim()));
  expect(sc[0] === '6' && sc[1] === '3', 'team scores 6 and 3, got ' + sc.join(','));

  // progress survives a reload
  await page.reload();
  await page.waitForSelector('#teamDone', { timeout: 5000 });
  await page.click('#tab-drill');
  await page.waitForSelector('#finalScore', { timeout: 5000 });
  expect((await page.textContent('#finalScore')).replace(/\s/g, '') === `${N - 1}/${N}`, 'results kept after reload');

  // --- outside India: 24 other scenarios, own lines and official addresses on the posters, Letter where people print on it; India and its results stay as they are ---
  const BY = require('../world/regions.js').BY, P = 'edu.workplace-scam-drill.';
  const INDIAN = /\b(OTP|UPI|KYC|GSTIN?|TDS|PAN|1930|SMS|lakh|crore|Aadhaar|DPDP|Diwali|e-challan|digital arrest|pen drive|gov\.in|nic\.in|rupee)\b|\u20b9|\+91/i;
  const saved = () => page.evaluate((p) => JSON.stringify(Object.keys(localStorage).filter((k) => k.indexOf(p) === 0 && k.indexOf(p + 'w_') !== 0).sort().map((k) => [k, localStorage[k]])), P);
  // the last @page rule for sheets and for the certificate, as the browser reads them
  const pages = () => page.evaluate(() => { const o = {}; const walk = (l) => { for (const r of l) { if (r.type === 6) o[r.selectorText || ''] = r.style.getPropertyValue('size'); else if (r.cssRules) walk(r.cssRules); } }; for (const s of document.styleSheets) { try { walk(s.cssRules); } catch (x) {} } return o; });
  const shown = () => page.evaluate(() => { const c = document.querySelector('#app').cloneNode(true); c.querySelectorAll('[data-in], .edu-about, .edu-related, .edu-foot').forEach((e) => e.remove()); return c.textContent; });
  let at = await pages();
  expect(/a4/i.test(at['']) && /a4 landscape/i.test(at.cert) && !(await page.$('.paper-field')) && !(await page.$('.own-card')), 'India: A4, no choice of paper, no own lines');
  await page.click('#tab-todo');
  expect(await page.isVisible('.hl-big') && (await page.textContent('.helpline')).includes('sancharsaathi.gov.in'), 'India: its helplines');
  await page.click('#tab-drill');
  const india = await saved();
  const visit = async (c) => { await page.evaluate((r) => localStorage.setItem('edu.region', JSON.stringify(r)), BY[c]); await page.reload(); await page.waitForSelector('.own-card', { state: 'attached' }); };
  const all = () => page.evaluate(() => window.DRILL_DATA.map((d) => Object.assign({ d }, window.APP_CONTENT.en.scenarios[d.id])));
  await visit('US');
  expect((await page.textContent('.edu-title')).includes('Phishing Quiz for Employees'), 'US: its name');
  const list = await all();
  expect(list.length === 24 && list.filter((x) => x.d.scam).length === 17, 'US: 24 scenarios, 17 of them scams');
  for (const x of list) {
    const txt = [x.title, x.ctx, x.who, x.subject, x.text.replace(/\[\[\w+\|/g, ''), x.why, x.todo, x.d.from, x.d.to].join(' ');
    expect(x.title && x.ctx && x.text && x.why && x.todo && !/undefined|NaN/.test(txt), x.d.id + ' is complete');
    expect(!INDIAN.test(txt), x.d.id + ': nothing Indian: ' + (txt.match(INDIAN) || ''));
    // no address that could exist, no number that could be called
    expect(!/\b[a-z0-9-]+\.(?!example\b)(com|net|org|xyz|top|info|link|site|online|io|co|us|uk|de|gov)\b/i.test(txt), x.d.id + ': only .example addresses');
    expect(!(txt.match(/\+[\dX][\dX ]{6,}/g) || []).some((q) => !/XXX XXX/.test(q)), x.d.id + ': numbers are masked');
    expect(x.d.scam ? /\[\[(?!ok)/.test(x.text) : /\[\[ok\|/.test(x.text) && !/\[\[(?!ok)/.test(x.text) && !x.d.senderFlag, x.d.id + ': its signs are marked');
  }
  const flags = [...new Set(list.flatMap((x) => [...x.text.matchAll(/\[\[(\w+)\|/g)].map((q) => q[1])))];
  for (const f of flags) expect((await page.evaluate((k) => [EDU.t('flag_' + k), EDU.t('fdesc_' + k)], f)).every((v) => v && !/^f(lag|desc)_/.test(v)), 'the red flag "' + f + '" is explained');
  const scam = Object.fromEntries(list.map((x) => [x.d.id, x.d.scam]));
  for (let i = 0; i < 24; i++) {
    const id = await page.getAttribute('#card', 'data-id');
    await page.click(scam[id] ? '#ansScam' : '#ansSafe');
    await page.waitForSelector('#verdict');
    const txt = await shown();
    expect((await page.getAttribute('#verdict', 'data-right')) === '1' && !INDIAN.test(txt), 'US: ' + id + ' answered, nothing Indian on the page: ' + (txt.match(INDIAN) || ''));
    if (scam[id]) expect((await page.$$('#flagList li')).length === (list.find((x) => x.d.id === id).text.match(/\[\[/g).length + (list.find((x) => x.d.id === id).d.senderFlag && !/\[\[sender/.test(list.find((x) => x.d.id === id).text) ? 1 : 0)) || (await page.$$('#flagList li')).length >= 2, 'US: ' + id + ' lists its red flags');
    // the last answer in an evening when the day in UTC is already tomorrow: the certificate needs the visitor's own day
    if (i === 23) await page.evaluate(() => { const h = new Date().getUTCHours() + 1; window.realOffset = Date.prototype.getTimezoneOffset; Date.prototype.getTimezoneOffset = () => h * 60; });
    await page.click('#next');
  }
  expect((await page.textContent('#finalScore')).replace(/\s/g, '') === '24/24', 'US: 24 of 24');
  const day = await page.evaluate((p) => { Date.prototype.getTimezoneOffset = window.realOffset; return [JSON.parse(localStorage.getItem(p + 'w_lastResult')).date, new Date(Date.now() - 864e5).toISOString().slice(0, 10)]; }, P);
  expect(day[0] === day[1], 'US: the certificate has the day of the visitor, got ' + day.join(' instead of '));
  at = await pages();
  expect(/letter/i.test(at['']) && /letter/i.test(at.cert), 'US: Letter for posters and certificate: ' + JSON.stringify(at));
  await page.click('#getCert');
  await page.fill('#certName', 'Emma Baker');
  expect(/Emma Baker/.test(await page.textContent('#cert')) && /24/.test(await page.textContent('#cert')) && !INDIAN.test(await page.textContent('#cert')), 'US: the certificate');
  const ratio = await page.evaluate(() => { const r = document.querySelector('#cert').getBoundingClientRect(); return r.width / r.height; });
  expect(Math.abs(ratio - 279.4 / 215.9) < 0.02, 'US: the certificate has the shape of Letter paper, got ' + ratio.toFixed(3));
  await page.click('#tab-todo');
  expect((await page.textContent('.helpline')).includes('ic3.gov') && !(await page.$('#own-report')) && !(await page.$('#poster [data-in]')), 'US: the official addresses to report to');
  await page.fill('#own-it', 'Help desk, room 12');
  expect((await page.$$eval('#acts .own-line', (a) => a.filter((e) => e.textContent === 'Help desk, room 12').length)) === 6, 'the own line stands on all six posters');
  // a long address without a space must stay inside the frame, or the browser shrinks the whole sheet
  await page.fill('#own-it', 'it-security-helpdesk@a-subsidiary-with-a-long-name.example');
  await page.evaluate(() => document.querySelector('#app').setAttribute('data-print', 'posters')); await page.emulateMedia({ media: 'print' });
  const wide = await page.$$eval('#acts .act', (a) => a.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
  await page.emulateMedia({ media: null }); await page.evaluate(() => document.querySelector('#app').removeAttribute('data-print'));
  expect(wide === 0, 'a long address stays inside the poster, too wide: ' + wide);
  await page.fill('#own-it', 'Help desk, room 12');
  await page.click('#panel-todo .seg-paper [data-v="a4"]');
  at = await pages();
  expect(/a4/i.test(at['']) && /a4/i.test(at.cert), 'A4 can be chosen');
  await page.click('#tab-team');
  expect((await page.$$eval('[data-count]', (a) => a.map((e) => e.dataset.count))).join() === '6,10,24', 'US: a team quiz of 6, 10 or 24');
  await visit('GB');
  const gb = (await all()).map((x) => [x.title, x.ctx, x.text].join(' ')).join(' ');
  expect(/\u00a3/.test(gb) && /car park/.test(gb) && /P60/.test(gb) && !/\$|parking garage|W-2/.test(gb), 'United Kingdom: pounds, car park, P60');
  await page.click('#tab-todo');
  expect((await page.textContent('.helpline')).includes('reportfraud.police.uk') && (await page.textContent('.helpline')).includes('Northern Ireland') && (await page.textContent('.helpline')).includes('Help desk, room 12'), 'United Kingdom: its own address, the own line is kept');
  await page.evaluate((p) => localStorage.removeItem(p + 'w_paper'), P);
  await visit('JP');
  at = await pages();
  expect(/a4/i.test(at['']) && !!(await page.$('#own-report')) && (await page.textContent('.own-card')).includes('Japan') && (await all()).some((x) => x.text.includes('\u00a5')), 'Japan: A4, yen, and people write themselves where to report');
  // where to report belongs to one country: it must not stand under the name of another
  await page.click('#tab-todo'); await page.fill('#own-report', '<b>Japan line 12</b>');
  expect((await page.textContent('.helpline')).includes('<b>Japan line 12</b>'), 'Japan: the own line to report to, shown as plain text');
  await visit('FR');
  expect((await page.inputValue('#own-report')) === '' && !(await page.textContent('.helpline')).includes('Japan') && (await page.textContent('.helpline')).includes('Help desk, room 12'), 'France: the line written for Japan is gone, the IT desk is kept');
  await visit('JP');
  expect((await page.inputValue('#own-report')) === '<b>Japan line 12</b>', 'Japan again: its line is back');
  await visit('CA');
  const ca = (await all()).map((x) => [x.title, x.ctx, x.subject, x.text, x.todo].join(' ')).join(' ');
  expect(/elevator/.test(ca) && /favour/.test(ca) && !/\blift\b|Organiser|\bparcel\b/.test(ca), 'Canada: elevator, package, favour');
  await page.evaluate(() => localStorage.removeItem('edu.region'));
  await page.reload(); await page.waitForSelector('#tab-drill');
  expect(await saved() === india && (await page.evaluate(() => window.DRILL_DATA.length)) === 32, 'back in India: 32 scenarios, results untouched');
};
