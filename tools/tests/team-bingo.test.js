/* Team Bingo: the host starts a game, a player opens the link (same card in another language), ticks to bingo, the host checks the claim. */
module.exports = async ({ page, lang, expect, t, log, base, shotsDir }) => {
  const path = require('path'), S = (n) => path.join(shotsDir, lang + '-' + n + '.png');
  const url = (l, hash) => base + 'apps/team-bingo/?lang=' + l + (hash || '');
  const expectNoErr = []; const other = lang === 'en' ? 'ur' : 'ta';
  const engine = (p, fn, arg) => p.evaluate(fn, arg);

  /* own lines: too few are refused, in plain words */
  await page.click('.pk[data-p="own"]'); await page.fill('#ownText', 'one\ntwo\nTWO\nthree'); await page.click('#start');
  expect(await page.isVisible('#setErr'), 'too few own lines are refused');
  expect((await page.textContent('#ownN')).includes('3'), 'equal lines count once');

  /* the door to the live rooms is on the start page (tools/tests/_live_team-bingo.check.js plays them) */
  expect(await page.isVisible('#live') && !(await page.isVisible('#liveBox')), 'the live button is there, no room is open');

  /* meeting pack, 3 x 3, one line */
  await page.click('.pk[data-p="meet"]'); await page.click('#size [data-v="3"]'); await page.click('#goal [data-v="line"]'); await page.click('#start');
  await page.waitForSelector('#host:not([hidden])');
  const link = await page.textContent('#link'), hash = link.slice(link.indexOf('#')); expect(link.length < 400, 'link is short: ' + link.length); log('link', link.length);
  expect(await page.locator('#lines .ln').count() === 40, '40 lines to tick');

  /* the player, in this language */
  const pl = await page.context().newPage(); pl.on('pageerror', (e) => expectNoErr.push(String(e)));
  await pl.setViewportSize({ width: 390, height: 844 }); await pl.goto(url(lang, hash));
  await pl.click('#pform button'); expect(await pl.isVisible('#pErr'), 'an empty name is refused');
  await pl.fill('#pName', '  Asha   K '); await pl.click('#pform button'); await pl.waitForSelector('#mycard');
  const should = await engine(page, () => { const g = __appTest.host.g; return __appTest.engine.card(g, 'asha k'); });
  const texts = (p) => p.$$eval('#mycard .cell', (x) => x.map((c) => c.querySelector('.tx').textContent));
  const right = await engine(pl, (c) => c.map((n) => n < 0 ? null : APP_CONTENT[EDU.lang].meet[n]), should);
  const seen = await texts(pl); expect(seen.length === 9 && seen.every((x, i) => right[i] === null || x === right[i]), 'the card is the one the seed and the name give');

  /* the same link in another language: the same squares */
  const p2 = await page.context().newPage(); p2.on('pageerror', (e) => expectNoErr.push(String(e)));
  await p2.goto(url(other, hash)); await p2.evaluate(() => { history.replaceState(null, '', location.href); });
  if (await p2.isVisible('#pcard')) await p2.click('#rename');
  await p2.fill('#pName', 'ASHA k'); await p2.click('#pform button'); await p2.waitForSelector('#mycard');
  const want2 = await engine(p2, (c) => c.map((n) => n < 0 ? null : APP_CONTENT[EDU.lang].meet[n]), should), seen2 = await texts(p2);
  expect(seen2.every((x, i) => want2[i] === null || x === want2[i]) && seen2.join() !== seen.join(), 'same squares in ' + other);
  await p2.close();

  /* ticks: row 1, with a reload in the middle */
  const cell = (p, i) => p.click('#mycard [data-i="' + i + '"]');
  await cell(pl, 0); await cell(pl, 1); expect(await pl.isVisible('#near'), 'one more square'); expect(!(await pl.isVisible('#win')), 'no bingo yet');
  await pl.reload(); await pl.waitForSelector('#mycard'); expect(await pl.locator('#mycard .on').count() === 2, 'ticks survive a reload');
  await cell(pl, 2); await pl.waitForSelector('#win'); const claim = await pl.textContent('#claim'); log('claim', claim);
  expect(claim.startsWith('🎯 BINGO Asha K, '), 'claim line: ' + claim); await pl.screenshot({ path: S('player-bingo') });

  /* the host checks it */
  await page.bringToFront(); for (const n of [should[0], should[1]]) await page.click('#lines [data-i="' + n + '"]');
  await page.fill('#chkIn', claim); await page.click('#chk button'); expect(await page.isVisible('#res [data-v="ok"]'), 'the claim is right');
  expect((await page.textContent('#res [data-v="ticks"]')) === t('v_some', { a: 2, b: 3 }), 'two of three have happened');
  await page.click('#lines [data-i="' + should[2] + '"]'); expect((await page.textContent('#res [data-v="ticks"]')).includes(t('v_all')), 'now all three');
  expect(await page.locator('#res .mark').count() === 3, 'the line is marked'); await page.screenshot({ path: S('host-check'), fullPage: true });
  await page.click('#winB'); expect((await page.textContent('#wins')).includes('Asha K') && await page.isVisible('#talk'), 'winner and question');
  await page.fill('#chkIn', claim.replace('Asha', 'Ravi')); await page.click('#chk button'); expect(await page.isVisible('#res [data-v="bad"]'), 'another name with this code is refused');
  await page.fill('#chkIn', 'asha k'); await page.click('#chk button'); expect(await page.isVisible('#res .pickline'), 'a name alone shows the card'); await page.selectOption('#res .pickline', '0'); await page.click('#winB');
  expect(await page.locator('#wins li').count() === 1, 'nobody is counted twice');
  await page.reload(); expect(await page.locator('#wins li').count() === 1 && (await page.textContent('#link')) === link, 'the host page survives a reload');
  await page.click('#ckGo'); await page.waitForTimeout(1300); expect((await page.textContent('#clock')) !== '15:00', 'the clock runs'); await page.click('#ckGo');

  /* paper: 12 different cards on 6 pages */
  const paper = await page.evaluate(() => { __appTest.sheets(); const c = [...document.querySelectorAll('#sheets .cardgrid')].map((x) => x.textContent); return { n: c.length, d: new Set(c).size, p: document.querySelectorAll('#sheets .page').length }; });
  expect(paper.n === 12 && paper.d === 12 && paper.p === 6, 'paper cards ' + JSON.stringify(paper));

  /* names pack: at most two squares for a colleague, never the own name */
  await page.click('#end'); await page.click('.edu-modal .btn-primary'); await page.click('.pk[data-p="people"]'); await page.click('#size [data-v="4"]'); await page.click('#start');
  const h2 = (await page.textContent('#link')).replace(/^[^#]+/, ''); await pl.bringToFront(); await pl.goto(url(lang, h2)); await pl.fill('#pName', 'Meena'); await pl.click('#pform button');
  const who = async (i, name) => { await cell(pl, i); await pl.fill('#whoIn', name); await pl.click('#whoOk'); };
  await who(0, 'meena'); expect(await pl.isVisible('#whoErr'), 'not the own name'); await pl.fill('#whoIn', 'Ravi'); await pl.click('#whoOk'); await who(1, 'Ravi'); await who(2, ' ravi ');
  expect((await pl.textContent('#whoErr')) === t('who_twice', { name: 'ravi' }), 'a third square is refused'); await pl.fill('#whoIn', 'Sam 🙂'); await pl.click('#whoOk'); await who(3, 'Lata');
  const c2 = await pl.textContent('#claim'); log('claim', c2); expect(c2.includes('👥 Ravi / Ravi / Sam 🙂 / Lata'), 'names travel in the claim'); await pl.screenshot({ path: S('player-people'), fullPage: true });
  await page.bringToFront(); await page.fill('#chkIn', c2); await page.click('#chk button'); expect(await page.isVisible('#res [data-v="ok"]') && (await page.textContent('#res .sq')).includes('Lata'), 'the host sees who to ask');

  /* a damaged link, and the way on */
  await pl.goto('about:blank'); await pl.goto(url(lang, h2.slice(0, 20))); expect(await pl.isVisible('#bad'), 'damaged link is explained'); await pl.click('#mine'); expect(await pl.isVisible('#host') || await pl.isVisible('#setup'), 'a way to start'); await pl.goBack(); expect(await pl.isVisible('#bad'), 'Back works');
  await pl.close(); expect(expectNoErr.length === 0, 'no page errors: ' + expectNoErr.join());
};
