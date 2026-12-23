/* Interaction test for Tournament Fixture Maker (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const text = async (s) => (await page.textContent(s)).replace(/[\u2066-\u2069]/g, '').trim();
  const n = async (s) => (await page.$$(s)).length;
  const card = (k) => '.match >> nth=' + k + ' >> ';
  const score = async (k, a, b) => { await page.fill(card(k) + 'input >> nth=0', a); await page.fill(card(k) + 'input >> nth=1', b); };
  await page.click('#make');
  expect(await page.isVisible('#bad'), 'asks for names');
  await page.fill('#f-teams', 'Lions\nTigers\nlions');
  await page.click('#make');
  expect((await text('#bad')).includes('Lions') || (await text('#bad')).includes('lions'), 'same name twice');
  /* knockout for 5 in our own order: three go through, 4 matches */
  await page.fill('#f-name', '<b>Cup</b>');
  await page.fill('#f-teams', 'A1\nB2\nC3\nD4\nE5');
  await page.uncheck('#f-mix');
  await page.fill('#f-date', '2027-01-26');
  await page.fill('#f-time', '09:00');
  await page.fill('#f-per', '2');
  await page.click('#make');
  expect((await text('#cup-h')) === '<b>Cup</b>' && (await n('.match')) === 4 && (await n('#matches section')) === 3, 'five teams: ' + await n('.match'));
  expect(!await page.isVisible('#views') && (await text('.match >> nth=2')).includes('27'), 'third match on day two: ' + await text('.match >> nth=2'));
  expect(await page.isDisabled(card(3) + 'input >> nth=0'), 'final waits');
  await score(0, '3', '3');
  expect(await page.isVisible(card(0) + '.ask'), 'level score asks who won');
  await page.selectOption(card(0) + 'select', '1');
  expect((await text(card(1) + '.nm >> nth=1')) === 'E5' || (await text(card(1) + '.nm >> nth=0')) === 'E5', 'E5 goes on: ' + await text('.match >> nth=1'));
  await score(1, '2', '1');
  await score(2, '0', '4');
  await score(3, '5', '1');
  const winner = await text(card(3) + '.nm >> nth=0');
  expect((await text('#champ')).includes(winner), 'champion: ' + await text('#champ'));
  await page.reload();
  await page.waitForFunction(() => window.__appTest);
  expect((await text('#champ')).includes(winner), 'kept after reload');
  await page.selectOption(card(0) + 'select', '0');
  expect(!await page.isVisible('#champ'), 'another first winner clears what followed');
  /* league of 3 with a final; making it asks before scores are cleared */
  await page.click('#edit');
  await page.fill('#f-teams', 'A1\nB2\nC3');
  await page.selectOption('#f-fmt', 'lg');
  await page.selectOption('#f-fin', '2');
  await page.click('#make');
  await page.click('#sure');
  expect((await n('.match')) === 4 && await page.isVisible('#views'), 'three league matches and a final');
  for (let k = 0; k < 3; k++) {
    const first = await text(card(k) + '.nm >> nth=0'), second = await text(card(k) + '.nm >> nth=1');
    await score(k, first < second ? '2' : '1', first < second ? '1' : '2');
  }
  expect((await text(card(3) + '.nm >> nth=0')) === 'A1' && (await text(card(3) + '.nm >> nth=1')) === 'B2', 'final from the table: ' + await text('.match >> nth=3'));
  await page.click('[data-v="t"]');
  const row = await page.$$eval('#tbody tr:first-child > *', (c) => c.map((x) => x.textContent.replace(/[\u2066-\u2069]/g, '')).join());
  expect(row === '1,A1,4,2,2,0,0,+2', 'table: ' + row);
  const msg = decodeURIComponent((await page.getAttribute('#wa', 'href')).split('text=')[1]);
  expect(msg.includes('A1') && msg.includes(t('tab_t')), 'message');
};
