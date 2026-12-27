/* Interaction test for Name, Place, Animal, Thing (run by tools/verify.js in en and hi): the paper game with points 10 / 5 / 0 and a correction,
   the letters that count, the game alone with its honest checks, the clock, columns, answer sheets, own dialog, reload. */
module.exports = async function ({ page, lang, expect, t }) {
  const A = fn => page.evaluate(fn), S = () => A(() => window.__appTest.state()), txt = s => page.locator(s).first().textContent(), hi = lang === 'hi';
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const L = hi ? ['क', 'अ', 'म', 'स', 'र'] : ['S', 'A', 'M', 'T', 'R'];
  const next = l => page.evaluate(x => window.__appTest.letter(x), l);
  const fresh = async () => { await A(() => { Object.keys(localStorage).filter(k => k.includes('name-place-animal-thing')).forEach(k => localStorage.removeItem(k)); }); await page.reload(); await page.waitForFunction(() => window.__appTest && document.documentElement.classList.contains('edu-shown')); };
  await fresh();

  // 1) what counts for a letter
  expect(await A(() => window.__appTest.takes('क') === 'का · कि · कु · के · को' && window.__appTest.takes('अआ') === 'आ' && window.__appTest.takes('க') === 'கா · கி · கு · கெ · கொ' && window.__appTest.takes('A') === ''), 'the line says which vowel signs count');

  // 2) a paper game: two players, five letters, one tap starts it
  await page.click('#n-less'); await page.click('#n-less'); expect(await txt('#n') === '2', 'two players'); expect(await page.locator('#n-less').isDisabled(), 'not fewer than two');
  await page.fill('[data-p="0"]', 'Asha'); await page.fill('[data-p="1"]', 'Ravi');
  await next(L[0]); await page.click('#go');
  let s = await S(); expect(s.phase === 'play' && s.rounds === 5 && s.cols.join() === 'name,place,animal,thing' && s.people.join() === 'Asha,Ravi', 'one tap starts a game with four columns and five letters');
  expect(await txt('.tile') === L[0], 'the letter is on the screen'); expect(/^0?1:00$|^0:5\d$/.test(await txt('#clock')), 'the clock shows a minute'); expect((await page.locator('.cols li').count()) === 4, 'four columns are named');
  await page.waitForTimeout(1300); expect(/^0:5\d$/.test(await txt('#clock')), 'the clock runs');
  await page.click('#stop'); s = await S(); expect(s.phase === 'score', 'Stop ends the letter');
  // Ravi: 10 -> 5 -> 0 -> 10 by taps, then by the keys 1, 5 and 0
  const cell = (p, c) => page.locator(`[data-row="${p}"] .cell`).nth(c);
  expect(await cell(1, 0).innerText() === '10', 'a box starts with 10');
  await cell(1, 0).click(); expect(await cell(1, 0).innerText() === '5', 'one tap: 5'); await cell(1, 0).click(); expect(await cell(1, 0).innerText() === '0', 'two taps: 0'); await cell(1, 0).click(); expect(await cell(1, 0).innerText() === '10', 'three taps: 10 again');
  await cell(1, 1).focus(); await page.keyboard.press('5'); await cell(1, 2).focus(); await page.keyboard.press('0');
  expect((await cell(1, 1).getAttribute('aria-label')) === t('cell_a').replace('{name}', 'Ravi').replace('{col}', t('c_place')).replace('{n}', '5'), 'a box says who, which column and how many points');
  expect((await txt('[data-sum="1"] b')) === '25' && (await txt('[data-sum="0"] b')) === '40', 'the sums add up: 40 and 25');
  await page.reload(); await page.waitForFunction(() => window.__appTest); expect((await txt('[data-sum="1"] b')) === '25', 'the points are still there after a reload');
  // the other letters
  for (let i = 1; i < 5; i++) { await next(L[i]); await page.click('#next'); expect(await txt('.tile') === L[i] && (await S()).phase === 'play', 'letter ' + (i + 1)); if (i === 2) { await page.reload(); await page.waitForFunction(() => window.__appTest); expect(await txt('.tile') === L[i], 'the same letter after a reload'); } await page.click('#stop'); if (i === 4) { await cell(0, 0).click(); await cell(0, 1).click(); } }
  s = await S(); expect(new Set(s.used).size === 5, 'no letter twice');
  await page.click('#next'); s = await S(); expect(s.phase === 'over' && s.done.length === 5, 'five letters, then the result');
  expect((await txt('#win')).includes('Asha') && (await page.locator('#ranks li').first().innerText()).includes('190'), 'Asha has won with 190');
  // a correction later changes the winner: Asha's first letter 40 -> 0
  await page.click('#all summary'); await page.click('[data-fix="0"]'); for (let c = 0; c < 4; c++) { await page.locator('#fix-box [data-row="0"] .cell').nth(c).focus(); await page.keyboard.press('0'); } await page.click('#fix-ok');
  expect((await txt('#win')).includes('Ravi') && (await page.locator('#ranks li').first().innerText()).includes('185'), 'after the correction Ravi leads with 185');

  // 3) end a game: the own dialog asks only when something would be lost
  await next(L[0]); await page.click('#again'); s = await S(); expect(s.phase === 'play' && s.people.join() === 'Asha,Ravi' && s.done.length === 0, 'Play again keeps the players');
  await page.click('#stop'); await page.click('#leave'); expect(await page.locator('#q-end').isVisible(), 'it asks first'); await page.click('#q-keep'); expect((await S()).phase === 'score', 'Keep playing keeps the game'); await page.click('#leave'); await page.click('#q-end'); expect(await page.locator('#go').isVisible(), 'ended: the start is back');

  // 4) time runs out by itself
  await page.click('#secs [data-v="30"]'); await next(L[1]); await page.click('#go'); await A(() => { window.__appTest.state().end = Date.now() - 5; }); await page.waitForTimeout(400); expect((await S()).phase === 'score', 'the end of the time ends the letter'); expect((await txt('#sc-h')) === t('time_up'), 'and says so');
  await page.click('#leave'); await page.click('#q-end');

  // 5) columns: add, take away, own column
  await page.click('#chips [data-c="food"]'); await page.fill('#own-1', 'Cricketer'); let on = await A(() => [...document.querySelectorAll('#chips [aria-pressed=true]')].map(b => b.dataset.c).join());
  expect(on === 'name,place,animal,thing,food,own1', 'Food and an own column are on'); expect(await page.locator('#chips [data-c="film"]').isDisabled(), 'not more than six'); expect((await txt('#cols-now')).includes('Cricketer'), 'the start names them');
  expect(await A(() => document.querySelectorAll('.sheet').length === 2 && [...document.querySelectorAll('.sheet')].every(x => x.querySelectorAll('thead th').length === 8 && x.querySelectorAll('tbody tr').length === 8)), 'two answer sheets with these columns');
  await page.click('#chips [data-c="own1"]'); await page.click('#chips [data-c="food"]');

  // 6) alone: what the phone can check, and examples
  await page.click('#mode [data-v="solo"]'); await page.click('#secs [data-v="0"]'); await next(L[0]); await page.click('#go');
  const w = hi ? ['कविता', 'दिल्ली', 'कविता', ''] : ['Sita', 'Delhi', 'sita', '']; for (const [i, c] of ['name', 'place', 'animal', 'thing'].entries()) await page.fill('#w-' + c, w[i]);
  await page.click('#done'); s = await S(); expect(['ok', 'letter', 'twice', 'empty'].join() === s.cols.map(c => s.why[c]).join(), 'right letter, wrong letter, same word twice, empty: ' + JSON.stringify(s.why));
  expect((await txt('#sum')) === '+10', 'only the first counts'); expect((await page.locator('.rev .more').count()) === 4, 'examples for every column');
  expect(await page.evaluate(([l, h]) => [...document.querySelectorAll('.rev .more .no-i18n')].every(x => x.textContent.split(' · ').every(y => window.NpatEngine.starts(y, l))), [s.letter, hi]), 'every example begins with the letter');
  await page.click('.rev [data-col="name"] .cell'); expect((await txt('#sum')) === '+0' && (await page.locator('.rev [data-col="name"] .cell').getAttribute('aria-pressed')) === 'false', 'one may say no to an own word'); await page.click('.rev [data-col="name"] .cell');
  for (let i = 1; i < 5; i++) { await next(L[i]); await page.click('#next'); await page.click('#done'); }
  await page.click('#next'); expect((await txt('#solo-pts')).replace(/\s/g, '') === '10/200', 'the result alone: 10 of 200'); expect((await txt('#best')).includes(t('best_new')), 'the first result is the highest so far');
  await page.click('#new');

  // 7) English letters in every language
  if (hi) { await page.click('#script-seg [data-v="en"]'); await next('B'); await page.click('#go'); s = await S(); expect(s.letters.length === 23 && s.letter === 'B', 'English letters on the Hindi page'); expect((await txt('.takes')) === '', 'nothing more to say for an English letter'); await page.click('#leave'); }
  else expect(await page.locator('#set-script').isHidden(), 'no letter switch on the English page');

  // 8) no fixed time: the clock counts up; leave a paper game ready for the pictures
  await page.click('#mode [data-v="paper"]'); await page.click('#n-more'); await page.click('#n-more'); await next(hi ? 'B' : 'A'); await page.click('#go'); expect(/^0:0\d$/.test(await txt('#clock')) && !(await page.locator('.fill').count()), 'without a limit the clock counts up'); await page.click('#stop'); await cell(1, 0).click(); await cell(2, 2).click(); await cell(2, 2).click();
  const cut = await A(() => [...document.querySelectorAll('.tile')].some(x => x.scrollHeight > x.clientHeight + 1)); expect(!cut, 'the letter fits its tile');
};
