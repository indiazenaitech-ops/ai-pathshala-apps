/* Secret Words: a whole game on the host's page, with the captain's page and the board page opened from their links */
module.exports = async ({ page, lang, expect, t, log }) => {
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const words = (p, sel) => p.$$eval(sel + ' .tile .w', (a) => a.map((x) => x.textContent.replace(/\u00ad/g, '')));
  const own = (p, sel) => p.$$eval(sel + ' .tile', (a) => a.map((x) => { const o = [0, 1, 2, 3].find((k) => x.classList.contains('o' + k)); return o === undefined ? -1 : o; }));
  const hidden = async (p, sel) => (await own(p, sel)).every((x) => x === -1);
  const cell = (i) => '#board .tile:nth-child(' + (i + 1) + ')';
  const open = async (i) => { await page.click(cell(i)); await page.waitForTimeout(340); await page.click(cell(i)); await page.waitForTimeout(60); };
  const hashOf = (u) => u.slice(u.indexOf('#'));
  const capLink = async () => { const s = decodeURIComponent((await page.getAttribute('#wa-c', 'href')).split('text=')[1]); return s.slice(s.search(/(https?|file):/)).trim(); };
  const seat = async (h, l) => { const p = await page.context().newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(page.url().split(/[?#]/)[0] + '?lang=' + l + h); await p.waitForSelector('#peek:not([hidden])'); await p.waitForTimeout(250); return p; };

  /* setup: the same name twice is refused, too few own words are refused */
  expect(await page.isVisible('#setup') && !(await page.isVisible('#play')), 'the page starts with the setup');
  await page.fill('#na', 'Sales 🚀'); await page.fill('#nb', 'sales 🚀'); await page.click('#go');
  expect(await page.isVisible('#err'), 'two equal team names give a message');
  await page.fill('#nb', 'Support'); await page.click('[data-set="kind"] [data-v="own"]'); await page.fill('#list', 'one\ntwo\nTWO\nthree'); await page.click('#go');
  expect((await page.textContent('#err')).includes('3') && await page.isVisible('#setup'), 'fewer than 25 different own words are refused');
  await page.click('[data-set="kind"] [data-v="words"]'); await page.click('[data-set="rounds"] [data-v="3"]'); await page.click('#go');
  await page.waitForSelector('#board .tile');

  /* the host's board shows no key */
  const board = await words(page, '#board');
  expect(board.length === 25 && new Set(board).size === 25, '25 different words on the board');
  expect(await hidden(page, '#board'), 'the host sees no owners before a word is opened');
  const url = await capLink(); expect(url.includes('#c=') && url.length < 400, 'the captain link is short (' + url.length + ')');

  /* the captain's page: same board, 9 + 8 + 7 + 1, a warning */
  const cap = await seat(hashOf(url), lang), K = await own(cap, '#peek');
  expect((await words(cap, '#peek')).join() === board.join(), 'the captain sees the same 25 words in the same places');
  const n = [0, 1, 2, 3].map((o) => K.filter((x) => x === o).length), first = n[0] === 9 ? 0 : 1;
  expect(n[first] === 9 && n[1 - first] === 8 && n[2] === 7 && n[3] === 1, 'the key has 9, 8, 7 and 1 (' + n + ')');
  expect((await cap.textContent('#secret')).includes(await t('c_warn')) && (await cap.textContent('#peek .legend')).includes('Sales 🚀'), 'warning and team names on the captain page');
  await cap.click('#peek .tile:nth-child(3)'); await cap.reload(); await cap.waitForTimeout(300);
  expect(await cap.$eval('#peek .tile:nth-child(3)', (b) => b.classList.contains('gone')), 'a crossed-off word stays crossed off'); await cap.close();
  const ta = await seat(hashOf(url), 'ta');
  expect((await own(ta, '#peek')).join() === K.join() && (await words(ta, '#peek')).every((w) => /[\u0b80-\u0bff]/.test(w)), 'in Tamil: the same key with Tamil words'); await ta.close();

  /* a whole round */
  const at = (o) => K.map((x, i) => (x === o ? i : -1)).filter((i) => i >= 0), mine = at(first), theirs = at(1 - first), plain = at(2);
  const onTurn = () => page.$eval('#ta', (x) => (x.classList.contains('on') ? 0 : 1));
  expect(await onTurn() === first, 'the team with 9 words starts');
  await page.fill('#cw', board[0]); await page.selectOption('#cn', '1'); await page.click('#cs');
  expect(await page.isVisible('#warn'), 'a clue that is on the board gives a warning');
  await page.click('#change'); await page.fill('#cw', 'Xyz'); await page.selectOption('#cn', '1'); await page.click('#cs');
  expect((await page.textContent('#said')).includes('Xyz') && (await page.textContent('#guess')).includes('2'), 'the clue is shown, with 2 tries');
  await page.click(cell(mine[0])); expect(await hidden(page, '#board'), 'one tap does not open a word'); await page.waitForTimeout(340);
  await page.click(cell(mine[0]));
  expect((await own(page, '#board'))[mine[0]] === first && await onTurn() === first && (await page.textContent('#guess')).includes('1'), 'a right word: go on, one try left');
  await open(mine[1]); expect(await onTurn() === 1 - first, 'after number + 1 words the turn ends');
  await open(plain[0]); expect(await onTurn() === first, 'a plain word ends the turn');
  await open(theirs[0]); expect(await onTurn() === 1 - first && (await page.textContent(first ? '#ta .n' : '#tb .n')) === '7', 'a word of the other team ends the turn and counts for them');
  await page.click('#undo'); expect(await onTurn() === first && (await own(page, '#board'))[theirs[0]] === -1, 'undo closes the word again');
  await page.reload(); await page.waitForSelector('#board .tile');
  expect((await own(page, '#board')).filter((x) => x >= 0).length === 3 && (await words(page, '#board')).join() === board.join(), 'a reload keeps the game');
  await page.click('#end'); expect(await onTurn() === 1 - first, 'End turn passes the turn'); await page.click('#end');
  for (const i of mine.slice(2)) await open(i);
  expect(await page.isVisible('#next') && (await page.textContent('.won')).includes(first ? 'Support' : 'Sales 🚀'), 'all 9 words found: the team wins the round');
  expect((await own(page, '#board')).join() === K.join(), 'after the round the whole key is shown');

  /* next round: new words, a new link, the other team starts; then the trap word */
  await page.click('#next'); const url2 = await capLink(), board2 = await words(page, '#board');
  expect(url2 !== url && !board2.some((w) => board.includes(w)), 'the next round has new words and a new link');
  expect(await onTurn() === 1 - first, 'the other team starts round 2');
  const cap2 = await seat(hashOf(url2), lang), K2 = await own(cap2, '#peek'); await cap2.close();
  await open(K2.indexOf(3)); expect(await page.isVisible('.won') && await page.isVisible('#next'), 'the trap word ends the round at once');
  expect(/2\D*$/.test(await page.textContent(first ? '#tb small' : '#ta small')), 'the other team gets the point');

  /* one room: the key only while the button is held */
  await page.click('#next'); await page.click('[data-set="way"] [data-v="room"]'); await page.click('#look'); await page.waitForSelector('#hold');
  expect(await hidden(page, '.edu-modal'), 'the key is hidden at first');
  await page.locator('#hold').scrollIntoViewIfNeeded(); await page.hover('#hold'); await page.mouse.down(); await page.waitForTimeout(80);
  expect((await own(page, '.edu-modal')).filter((x) => x === 3).length === 1, 'while it is held the key is shown');
  await page.mouse.up(); await page.waitForTimeout(80); expect(await hidden(page, '.edu-modal'), 'let go: hidden again');
  await page.keyboard.press('Escape');

  /* own words, a board link without a key, a broken link, back to the start */
  await page.click('#fresh'); await page.click('#m-yes'); await page.click('[data-set="kind"] [data-v="own"]');
  await page.fill('#list', Array.from({ length: 30 }, (_, i) => 'Term <b>' + i).join('\n')); await page.click('#go'); await page.waitForSelector('#board .tile');
  await page.click('[data-set="way"] [data-v="link"]');
  const mineW = await words(page, '#board'), c3 = await seat(hashOf(await capLink()), lang);
  expect((await words(c3, '#peek')).join() === mineW.join() && mineW[0].includes('<b>'), 'own words travel in the link and are shown as plain text'); await c3.close();
  const bl = await page.evaluate(() => window.SECRET.link({ kind: 'pics', seed: 'abc', round: 2 }, false)), b = await seat(bl, 'ur');
  expect((await words(b, '#peek')).length === 25 && await hidden(b, '#peek') && (await b.$$('#peek .e')).length === 25, 'the board link shows words and pictures, no key'); await b.close();
  const bad = await seat('#c=abcd1234zz', lang); expect(await bad.isVisible('#bad'), 'a broken link gives a friendly message');
  await bad.click('#home'); expect(await bad.isVisible('#board') || await bad.isVisible('#setup'), 'and a way to start');
  await bad.goBack(); await bad.waitForTimeout(150); expect(await bad.isVisible('#bad'), 'Back works'); await bad.close();
  await page.click('#fresh'); await page.click('#m-yes'); await page.click('[data-set="kind"] [data-v="pics"]'); await page.click('#go'); await page.waitForTimeout(300);
  expect(errs.length === 0, 'no errors in any page: ' + errs.join(' | ')); log('board: ' + board.slice(0, 5).join(', '));
};
