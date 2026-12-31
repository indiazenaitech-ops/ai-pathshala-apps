/* Interaction test for Spot the Scam (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t, log }) {
  const answers = await page.evaluate(() => {
    const o = {};
    (window.SPOT_MSGS || []).forEach(m => { o[m.id] = m.scam; });
    return o;
  });
  expect(Object.keys(answers).length === 16, '16 practice messages expected, got ' + Object.keys(answers).length);
  const content = await page.evaluate(() => Object.keys(window.APP_CONTENT || {}).length);
  expect(content === 12, 'content in 12 languages');
  // Facts: the genuine PTM notice must say Saturday 10 Oct (11 Oct 2026 is a Sunday) in every language.
  const ptm = await page.evaluate(() => Object.keys(APP_CONTENT).filter(L => !/(^|\D)10(\D|$)/.test(APP_CONTENT[L].msgs.school.text) || /(^|\D)11(\D|$)/.test(APP_CONTENT[L].msgs.school.text)));
  expect(ptm.length === 0, 'PTM notice date is 10 Oct in all languages (bad: ' + ptm.join(',') + ')');

  const curId = () => page.getAttribute('#phone', 'data-id');
  const num = async sel => parseInt((await page.textContent(sel)).replace(/[^\d]/g, ''), 10);
  const correctBtn = id => (answers[id] ? '#ans-scam' : '#ans-safe');
  const wrongBtn = id => (answers[id] ? '#ans-safe' : '#ans-scam');
  const lastToast = () => page.evaluate(() => { const w = document.querySelectorAll('.edu-toast'); return w.length ? w[w.length - 1].textContent : ''; });

  // --- solo game: 8 messages ---
  await page.click('#len-8');
  await page.click('#start');
  await page.waitForSelector('#phone');
  expect((await num('#score')) === 0, 'score starts at 0');

  // Q1: answer correctly
  let id = await curId();
  const seen = [id];
  await page.click(correctBtn(id));
  await page.waitForSelector('#verdict');
  expect((await page.getAttribute('#verdict', 'data-right')) === '1', 'Q1 should be judged right');
  expect((await num('#score')) === 1, 'score is 1 after a correct answer');
  expect((await num('#streak')) === 1, 'streak is 1 after a correct answer');
  if (answers[id]) {
    const marks = await page.$$eval('#phone mark.rf', a => a.length);
    const items = await page.$$eval('#flag-list li', a => a.length);
    expect(marks > 0, 'red flags are highlighted inside the scam message');
    expect(items > 0, 'red-flag list is shown');
  } else {
    expect((await page.$$eval('#phone mark.ok', a => a.length)) > 0, 'safe signs highlighted in the genuine message');
  }
  await page.click('#next');

  // Q2: answer wrongly
  id = await curId();
  expect(!seen.includes(id), 'next message is a different one');
  seen.push(id);
  await page.click(wrongBtn(id));
  await page.waitForSelector('#verdict');
  expect((await page.getAttribute('#verdict', 'data-right')) === '0', 'Q2 should be judged wrong');
  expect((await num('#score')) === 1, 'score stays 1 after a wrong answer');
  expect((await num('#streak')) === 0, 'streak resets to 0 after a wrong answer');

  // Keyboard: Enter on "Next" goes on; a second Enter must NOT answer the new message by accident.
  expect((await page.evaluate(() => document.activeElement.id)) === 'next', 'focus moves to Next after answering');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#ans-safe');
  const q3 = await curId();
  for (let k = 0; k < 2; k++) {
    await page.keyboard.press('Enter');
    expect(!(await page.$('#verdict')) && (await curId()) === q3, 'an extra Enter press does not answer or skip the next message');
  }
  expect((await page.evaluate(() => document.activeElement.id)) === 'ask', 'focus is on the question, not on the Safe button');

  // Q3..Q8: correct (Q3 via keyboard "1"/"2")
  for (let i = 2; i < 8; i++) {
    id = await curId();
    expect(!seen.includes(id), 'no repeated message in one game');
    seen.push(id);
    // Before the answer, a fake link must not give the answer away.
    const lnk = await page.$('#phone .lnk');
    if (lnk) { await lnk.click(); expect((await lastToast()) === t('link_game'), 'neutral toast for a link before answering'); }
    if (i === 2) await page.keyboard.press(answers[id] ? '2' : '1');
    else await page.click(correctBtn(id));
    await page.waitForSelector('#next');
    if (i === 2) {
      // The help lives in the "How to use" tab: Enter opens it, and Enter inside it does not skip the message.
      await page.focus('#edu-tab-how');
      await page.keyboard.press('Enter');
      expect(await page.evaluate(() => EDU.pane.now === 'how' && document.querySelector('#howto').open && !!document.querySelector('#howto').getClientRects().length), 'Enter on the help tab opens the help');
      expect(!!(await page.$('#verdict')), 'Enter on the help tab does not go to the next message');
      await page.keyboard.press('Enter');
      expect(!!(await page.$('#verdict')), 'Enter inside the help does not go to the next message');
      await page.keyboard.press('Escape');
    }
    await page.click('#next');
  }
  await page.waitForSelector('#play-results:not([hidden]) #final-score');
  const final = (await page.textContent('#final-score')).trim();
  expect(final.startsWith('7'), 'final score should be 7/8, got ' + final);
  expect((await page.$$eval('#review .review-row', a => a.length)) === 8, '8 review rows');
  expect((await page.$$eval('#review .review-row.badr', a => a.length)) === 1, 'exactly 1 wrong answer in review');
  const safeCount = seen.filter(x => !answers[x]).length;
  expect(safeCount >= 2, 'a game mixes in genuine messages (got ' + safeCount + ')');

  // "See again" modal shows the annotated message
  await page.click('#review .review-row .btn');
  await page.waitForSelector('.edu-modal .phone');
  expect((await page.$$eval('.edu-modal .phone mark', a => a.length)) > 0, 'review modal shows highlighted message');
  await page.keyboard.press('Escape');

  // --- persistence ---
  await page.reload();
  await page.waitForSelector('#best-score');
  const best = (await page.textContent('#best-score')).trim();
  expect(best.startsWith('7'), 'best score survives reload, got ' + best);
  expect((await num('#played')) === 1, 'games played = 1');

  // unfinished game survives a reload; on a phone the score bar is not hidden under the sticky header
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#start');
  await page.waitForSelector('#phone');
  id = await curId();
  await page.click(correctBtn(id));
  await page.reload();
  await page.waitForSelector('#continue');
  await page.click('#continue');
  await page.waitForSelector('#verdict');
  expect((await curId()) === id, 'continued game shows the same message');
  expect((await num('#score')) === 1, 'continued game keeps its score');
  const cover = await page.evaluate(() => document.querySelector('#play-game .topbar').getBoundingClientRect().top - document.querySelector('.edu-top').getBoundingClientRect().bottom);
  expect(cover >= 0, 'score bar is below the sticky header on a phone (gap ' + cover + ')');
  await page.setViewportSize({ width: 1280, height: 800 });

  // --- class mode: the whole class plays all 16 messages ---
  await page.click('#tab-class');
  await page.click('#class-start');
  await page.waitForSelector('#class-phone');
  // vote boxes clean up odd input
  await page.fill('#v-safe', '1e5'); await page.press('#v-safe', 'Tab');
  expect((await page.inputValue('#v-safe')) === '999', 'huge vote count is capped at 999');
  await page.fill('#v-safe', '-5'); await page.press('#v-safe', 'Tab');
  expect((await page.inputValue('#v-safe')) === '0', 'negative vote count becomes 0');
  let expected = 0, sawPower = false, sawLink = false;
  for (let i = 0; i < 16; i++) {
    const cid = await page.getAttribute('#class-phone', 'data-id');
    if (!sawLink && await page.$('#class-phone .lnk')) {
      await page.click('#class-phone .lnk');
      expect((await lastToast()) === t('link_game'), 'class mode: neutral toast before the reveal');
      sawLink = true;
    }
    if (i === 0) {
      for (let k = 0; k < 3; k++) await page.click('#v-scam-plus');
      await page.click('#v-safe-plus');
      expect((await page.inputValue('#v-scam')) === '3', 'scam votes = 3');
      expect((await page.inputValue('#v-safe')) === '1', 'safe votes = 1');
    } else {
      const safeV = i % 3 === 0 ? 4 : i % 3 === 1 ? 20 : 6, scamV = i % 3 === 0 ? 4 : i % 3 === 1 ? 7 : 25;
      await page.fill('#v-safe', String(safeV));
      await page.fill('#v-scam', String(scamV));
    }
    const v = { safe: +(await page.inputValue('#v-safe')), scam: +(await page.inputValue('#v-scam')) };
    const res = v.safe === v.scam ? -1 : ((v.scam > v.safe) === answers[cid] ? 1 : 0);
    if (res === 1) expected++;
    await page.click('#reveal');
    await page.waitForSelector('#class-verdict');
    expect((await page.getAttribute('#class-verdict', 'data-res')) === String(res), `class verdict for ${cid} (votes ${v.safe}/${v.scam})`);
    expect((await num('#class-score')) === expected, 'class score after message ' + (i + 1));
    if (i === 0) expect((await page.textContent('#bar-scam')).includes('75'), 'scam bar shows 75%');
    if (i === 4) {
      // a reload of the smartboard browser keeps the class game where it was
      await page.reload();
      await page.waitForSelector('#class-phone');
      expect((await page.getAttribute('#class-phone', 'data-id')) === cid, 'class game resumes on the same message after reload');
      expect(!!(await page.$('#class-verdict')), 'revealed answer survives reload');
      expect((await num('#class-score')) === expected, 'class score survives reload');
      expect((await page.textContent('#panel-class .topbar strong')).includes('5'), 'class progress survives reload');
    }
    if (cid === 'power') {
      sawPower = true;
      expect((await page.$$eval('#class-phone .ph-text bdi', a => a.map(x => x.textContent))).some(x => /^\d{5} X+$/.test(x)), 'phone number inside the text is kept left-to-right');
    }
    await page.click('#class-next');
  }
  await page.waitForSelector('#class-final');
  expect((await page.textContent('#class-final')).replace(/\s/g, '') === expected + '/16', 'class final score ' + expected + '/16');
  expect(sawPower, 'class mode shows every message');

  // --- golden rules ---
  await page.evaluate(() => document.querySelectorAll('.edu-toast').forEach(x => x.remove()));
  await page.click('#tab-rules');
  expect((await page.$$eval('#rules .rule', a => a.length)) === 7, '7 golden rules');
  expect(await page.isVisible('#poster'), 'poster visible');

  // --- outside India: 24 other messages, own help lines on the poster, Letter where people print on it; India and its scores stay as they are ---
  const BY = require('../world/regions.js').BY, P = 'edu.phishing-spotter.';
  const INDIAN = /\b(OTP|UPI|KYC|CVV|1930|SMS|lakh|crore|passbook|Chakshu|Sanchar|gov\.in|nic\.in|sbi|KBC|Aadhaar|rupee)\b|₹|\+91/i;
  const saved = () => page.evaluate((p) => JSON.stringify(Object.keys(localStorage).filter((k) => k.indexOf(p) === 0 && k.indexOf(p + 'w_') !== 0).sort().map((k) => [k, localStorage[k]])), P);
  const pageRule = () => page.evaluate(() => { const at = []; const walk = (l) => { for (const r of l) { if (r.type === 6) at.push(r.cssText); else if (r.cssRules) walk(r.cssRules); } }; for (const s of document.styleSheets) { try { walk(s.cssRules); } catch (x) {} } return at.pop(); });
  expect(/A4/i.test(await pageRule()) && !(await page.$('#segPaper')) && await page.isVisible('.hl-big') && (await page.textContent('#poster .helpline')).includes('cybercrime.gov.in'), 'India: the poster on A4 with its helpline');
  const india = await saved();
  expect(/"edu\.phishing-spotter\.best"/.test(india), 'India: scores are saved where they were');
  const visit = async (c) => { await page.evaluate((r) => localStorage.setItem('edu.region', JSON.stringify(r)), BY[c]); await page.reload(); await page.waitForSelector('#segPaper', { state: 'attached' }); };
  const all = () => page.evaluate(() => window.SPOT_MSGS.map((m) => Object.assign({ m }, window.APP_CONTENT.en.msgs[m.id])));
  const shown = () => page.evaluate(() => { const c = document.querySelector('#app').cloneNode(true); c.querySelectorAll('[data-in], .edu-about, .edu-related').forEach((e) => e.remove()); return c.textContent; });
  await visit('US');
  expect((await page.textContent('.edu-title')).includes('Spot the Scam Quiz'), 'US: its name');
  let msgs = await all();
  expect(msgs.length === 24 && msgs.filter((x) => x.m.scam).length === 16, 'US: 24 messages, 16 of them scams');
  for (const x of msgs) {
    const txt = [x.ctx, x.who, x.text, x.why, x.todo, x.m.from].join(' ');
    expect(x.ctx && x.text && x.why && x.todo && !/undefined|NaN/.test(txt), x.m.id + ' is complete');
    expect(!INDIAN.test(txt), x.m.id + ': nothing Indian: ' + (txt.match(INDIAN) || ''));
    // no address that could exist, no number that could be called
    expect(!/\b[a-z0-9-]+\.(?!example\b)(com|net|org|xyz|top|info|link|site|online|io|co|us|uk|de|gov)\b/i.test(txt), x.m.id + ': only .example addresses');
    expect(!(txt.match(/\+[\dX][\dX ]{6,}/g) || []).some((q) => !/XXX XXX/.test(q)), x.m.id + ': numbers are masked');
    expect(x.m.scam ? /\[\[(?!ok)/.test(x.text) : /\[\[ok\|/.test(x.text) && !/\[\[(?!ok)/.test(x.text), x.m.id + ': its signs are marked');
  }
  const flags = [...new Set(msgs.flatMap((x) => [...x.text.matchAll(/\[\[(\w+)\|/g)].map((q) => q[1])))];
  for (const f of flags) expect((await page.evaluate((k) => [EDU.t('flag_' + k), EDU.t('fdesc_' + k)], f)).every((v) => v && !/^f(lag|desc)_/.test(v)), 'the red flag "' + f + '" is explained');
  expect(!INDIAN.test(await shown()), 'US: nothing Indian on the page: ' + ((await shown()).match(INDIAN) || ''));
  expect((await page.textContent('#own-out')).includes('ReportFraud.ftc.gov') && !(await page.$('#own-report')), 'US: the official address to report to');
  expect(/letter/i.test(await pageRule()), 'US: Letter paper');
  await page.click('#tab-rules');
  await page.fill('#own-bank', '555 010 0123');
  expect((await page.textContent('#own-out')).includes('555 010 0123'), 'the own line stands on the poster');
  await page.click('#segPaper [data-v="a4"]');
  expect(/A4/i.test(await pageRule()), 'A4 can be chosen');
  await page.click('#tab-play');
  await page.click('#len-24'); await page.click('#len-8'); await page.click('#start');
  const right = Object.fromEntries(msgs.map((x) => [x.m.id, x.m.scam]));
  for (let i = 0; i < 8; i++) {
    const q = await curId();
    await page.click(right[q] ? '#ans-scam' : '#ans-safe');
    await page.waitForSelector('#next');
    expect((await page.getAttribute('#verdict', 'data-right')) === '1' && !INDIAN.test(await shown()), 'US: ' + q + ' answered, nothing Indian in the explanation');
    await page.click('#next');
  }
  expect((await page.textContent('#final-score')).trim() === '8/8', 'US: 8 of 8');
  await page.click('#tab-class'); await page.click('#class-start'); await page.waitForSelector('#class-phone');
  expect((await page.textContent('#panel-class .topbar strong')).includes('12'), 'US: a group vote has 12 messages');
  await visit('GB');
  msgs = await all();
  expect(msgs.some((x) => x.text.includes('Hi Mum') && x.text.includes('£')) && !msgs.some((x) => /\$|neighbor\b|apartment/.test(x.text + x.ctx)), 'United Kingdom: Mum, pounds and a flat');
  expect((await page.textContent('#own-out')).includes('reportfraud.police.uk') && (await page.textContent('#own-out')).includes('Northern Ireland') && (await page.textContent('#own-out')).includes('555 010 0123'), 'United Kingdom: its own address, the own line is kept');
  await page.evaluate((p) => localStorage.removeItem(p + 'w_paper'), P);
  await visit('JP');
  expect(/A4/i.test(await pageRule()) && !!(await page.$('#own-report')) && (await page.textContent('.own-card')).includes('Japan') && (await all()).some((x) => x.text.includes('¥')), 'Japan: A4, yen, and people write themselves where to report');
  // where to report belongs to one country: it must not stand under the name of another
  await page.click('#tab-rules'); await page.fill('#own-report', '<b>Japan line 12</b>');
  expect((await page.textContent('#own-out')).includes('<b>Japan line 12</b>'), 'Japan: the own line to report to, shown as plain text');
  await visit('FR');
  expect((await page.inputValue('#own-report')) === '' && !(await page.textContent('#own-out')).includes('Japan') && (await page.textContent('#own-out')).includes('555 010 0123'), 'France: the line written for Japan is gone, the bank is kept');
  await visit('JP');
  expect((await page.inputValue('#own-report')) === '<b>Japan line 12</b>', 'Japan again: its line is back');
  await visit('NG');
  msgs = await all();
  expect(msgs.some((x) => x.text.includes('\u20a6')) && !msgs.some((x) => /\u20a6[\d,]+\.\d/.test(x.text)), 'Nigeria: naira without kobo');
  await visit('CA');
  msgs = await all();
  expect(!msgs.some((x) => /\bparcel\b/.test(x.text + x.ctx + x.why + x.todo)) && msgs.some((x) => /neighbour/.test(x.text)), 'Canada: packages and neighbours');
  await page.evaluate(() => localStorage.removeItem('edu.region'));
  await page.reload(); await page.waitForSelector('#tab-play');
  expect(await saved() === india && (await page.evaluate(() => window.SPOT_MSGS.length)) === 16, 'back in India: 16 messages, scores untouched');
  log('played', seen.join(','), 'class', expected + '/16');
};
