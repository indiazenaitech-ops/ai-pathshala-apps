/* Interaction test for Truth or Dare (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const text = async (s) => (await page.textContent(s)).replace(/[\u2066-\u2069]/g, '').trim();
  const n = async (s) => (await page.$$(s)).length;
  const state = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__appTest.s())));
  expect((await text('#head')) === t('turn_any') && !await page.isVisible('#card'), 'starts without names');
  await page.click('#truth');
  expect((await text('#label')) === t('truth') && (await text('#text')).length > 5, 'a truth card');
  await page.click('#did');
  /* two players take turns, only "Done" gives a point */
  for (const name of ['Asha', '<b>Ravi</b>']) {
    await page.fill('#f-name', name);
    await page.press('#f-name', 'Enter');
  }
  expect((await n('#people li')) === 2 && (await text('#head')) === t('turn_of', { n: 'Asha' }), 'Asha first: ' + await text('#head'));
  await page.click('#dare');
  expect((await text('#label')) === t('dare'), 'a dare card');
  await page.click('#did');
  expect((await text('#head')) === t('turn_of', { n: '<b>Ravi</b>' }), 'then Ravi: ' + await text('#head'));
  await page.click('#any');
  await page.click('#pass');
  const s = await state();
  expect(s.people[0].p === 1 && s.people[1].p === 0 && s.at === 0, 'points: ' + JSON.stringify(s.people));
  /* the whole truth deck without a repeat, own card included */
  await page.fill('#f-own', 'My own question?');
  await page.press('#f-own', 'Enter');
  expect((await n('#own li')) === 1, 'own card kept');
  await page.evaluate(() => { window.__appTest.s().used.t = []; });
  await page.click('#truth');
  const seen = new Set([await text('#text')]);
  for (let i = 0; i < 24; i++) {
    await page.click('#another');
    seen.add(await text('#text'));
  }
  expect(seen.size === 25 && seen.has('My own question?'), 'different cards: ' + seen.size);
  /* the other two games */
  await page.click('[data-j="h"]');
  expect((await text('#head')) === t('hand_h') && await page.isVisible('#card') && !await page.isVisible('#extra'), 'raise your hand');
  const first = await text('#text');
  await page.click('#next');
  expect((await text('#text')) !== first, 'next card');
  await page.click('[data-j="w"]');
  expect((await text('#head')) === t('who_h'), 'who is most likely');
  await page.reload();
  await page.waitForFunction(() => window.__appTest);
  expect(await page.isVisible('#card') && (await state()).people.length === 2, 'kept after reload');
  await page.click('[data-j="td"]');
  await page.click('#zero');
  expect((await state()).people.every((p) => p.p === 0) && await page.isVisible('#choose'), 'new game');
  await page.click('#own button');
  await page.click('#people li:first-child button');
  expect((await n('#own li')) === 0 && (await n('#people li')) === 1, 'removed');
};
