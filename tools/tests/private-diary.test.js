/* Interaction test for Private Diary (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const T = (f, a) => page.evaluate(f, a), text = async (s) => (await page.textContent(s)).trim(), saved = () => T(() => window.__appTest.saved()), raw = () => T(() => localStorage.getItem('edu.private-diary.d') || ''), iso = (k) => T((k) => window.DIARY.iso(window.DIARY.now() + k), k), ready = () => page.waitForFunction(() => window.__appTest);
  const today = await iso(0), yest = await iso(-1), PASS = 'test-only ताला 7';
  expect(!await page.isVisible('#shut') && await page.isDisabled('#d-next') && (await text('#when')).startsWith(t('today')), 'opens on today');

  /* write, mood, another day, one more tap takes the mood away */
  await page.click('[data-m="4"]'); await page.fill('#text', 'Rain & <b>chai</b>\nनया दिन'); await saved(); let r = JSON.parse(await raw()); expect(r.e[today].m === 4 && r.e[today].t.includes('<b>chai</b>') && (await text('#kept')) === t('kept'), 'saved');
  await page.click('#d-prev'); expect((await page.inputValue('#text')) === '' && !await page.isDisabled('#d-next'), 'yesterday is empty'); await page.click('[data-m="2"]'); await page.click('[data-m="2"]'); await saved(); expect(!JSON.parse(await raw()).e[yest], 'mood taken back'); await page.click('[data-m="5"]'); await page.fill('#text', 'Cricket with friends'); await saved();
  const month = (d) => d.slice(0, 7), n = month(today) === month(yest) ? 2 : 1; await page.click('#d-next'); expect((await text('#stat')) === t('stat', { n, s: 2 }) && (await page.inputValue('#text')).includes('chai'), 'numbers and today again'); expect((await text(`[data-d="${today}"] span`)) === '🙂', 'mood in the calendar');
  const a = await text('#ask'); await page.click('#b-idea'); expect((await text('#ask')) !== a, 'another idea');

  /* earlier year, search */
  const old = (+today.slice(0, 4) - 4) + today.slice(4); await page.fill('#date', old); await page.fill('#text', 'Four years ago'); await saved(); await page.fill('#date', today); expect((await text('#past-l span')) === 'Four years ago', 'on this day');
  await page.fill('#q', 'CHAI दिन'); expect((await page.$$('#hits .hit')).length === 1 && (await page.$$('#hits span b')).length === 0, 'search'); await page.fill('#q', 'zebra'); expect(await page.isVisible('#none'), 'nothing found'); await page.fill('#q', 'cricket'); await page.click('#hits .hit'); expect((await page.inputValue('#text')) === 'Cricket with friends', 'opens the day found'); await page.fill('#q', '');

  /* the lock: short, different, right */
  await page.fill('#p1', '123'); await page.click('#b-on'); expect((await text('#e-set')) === t('short'), 'short'); await page.fill('#p1', PASS); await page.fill('#p2', PASS + 'x'); await page.click('#b-on'); expect((await text('#e-set')) === t('diff'), 'different'); await page.fill('#p2', PASS); await page.click('#b-on'); await page.waitForSelector('#b-off', { state: 'visible' });
  const all = () => T(() => JSON.stringify(Object.entries(localStorage))); expect(!(await all()).includes('chai') && !(await all()).includes(PASS) && !(await raw()).includes(today), 'nothing readable is left');
  await page.fill('#text', 'Cricket with friends, we won'); await page.click('#b-lock'); await page.waitForSelector('#shut', { state: 'visible' }); expect(!(await T(() => document.body.innerHTML + document.getElementById('text').value)).includes('we won') && !await page.isVisible('#book'), 'locked screen shows nothing');
  await page.reload(); await ready(); expect(await page.isVisible('#shut'), 'still locked'); await page.fill('#p-open', 'wrong one'); await page.click('#b-open'); await page.waitForSelector('#e-open', { state: 'visible' }); expect((await text('#e-open')) === t('bad'), 'wrong password'); await page.fill('#p-open', PASS); await page.click('#b-open'); await page.waitForSelector('#book', { state: 'visible' }); expect(await T((y) => window.__appTest.e()[y].t, yest) === 'Cricket with friends, we won', 'opened with the last words');

  /* backup is locked too; restore adds the days */
  const [d1] = await Promise.all([page.waitForEvent('download'), page.click('#b-backup')]), file = require('fs').readFileSync(await d1.path()); expect(!file.toString().includes('won') && JSON.parse(file).box.lock === 1, 'locked backup');
  await T(() => localStorage.removeItem('edu.private-diary.d')); await page.reload(); await ready(); expect(await page.isVisible('#book') && Object.keys(await T(() => window.__appTest.e())).length === 0, 'empty again'); await page.click('[data-m="1"]'); await page.fill('#text', 'New words'); await saved();
  await page.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"other"}') }); await page.waitForTimeout(150); expect(!await page.$('#p-ask'), 'other file refused'); await page.setInputFiles('#file', { name: 'b.json', mimeType: 'application/json', buffer: file }); await page.fill('#p-ask', PASS); await page.press('#p-ask', 'Enter'); await page.waitForFunction((y) => !!window.__appTest.e()[y], yest); const e = await T(() => window.__appTest.e()); expect(e[today].m === 1 && e[today].t.startsWith('New words') && e[today].t.includes('chai') && Object.keys(e).length === 3, 'both texts of today kept');

  /* lock on and off again; paper and text file */
  await page.fill('#p1', PASS); await page.fill('#p2', PASS); await page.click('#b-on'); await page.waitForSelector('#b-off', { state: 'visible' }); await page.click('#b-off'); await page.fill('#p-ask', PASS); await page.press('#p-ask', 'Enter'); await page.waitForSelector('#p1', { state: 'visible' }); await saved(); expect((await raw()).includes('New words'), 'lock off');
  const [d2] = await Promise.all([page.waitForEvent('download'), page.click('#b-text')]), txt = require('fs').readFileSync(await d2.path(), 'utf8'); expect(txt.includes('Four years ago') && txt.includes(t('m1')), 'text file'); await T(() => dispatchEvent(new Event('beforeprint'))); expect((await text('#paper')).includes('New words') && (await page.$$('#paper p b')).length === 0, 'paper');
};
