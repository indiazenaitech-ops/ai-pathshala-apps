/* Decide Together: first the scoring by itself (no page), then a whole game: link, chat line, one phone handed round, paper, one order together, the result. */
module.exports = async ({ page, lang, expect, t, log, base, shotsDir }) => {
  const path = require('path'), D = require('../../apps/team-survival/engine.js'), shot = (p, n, full) => p.screenshot({ path: path.join(shotsDir, lang + '-' + n + '.png'), fullPage: !!full });
  const url = (l, hash) => base + 'apps/team-survival/?lang=' + l + (hash || ''), errs = [], ID = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], REV = [...ID].reverse();
  page.on('pageerror', (e) => errs.push(String(e)));

  /* ---------- the scoring ---------- */
  expect(D.steps(ID) === 0, 'the same order = 0'); expect(D.steps(REV) === 50 && D.MAX === 50, 'the reversed order = 50');
  let top = 0, seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; }, any = () => { const o = ID.slice(); for (let i = 9; i > 0; i--) { const j = rnd(i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  let odd = 0; for (let i = 0; i < 20000; i++) { const d = D.steps(any()); top = Math.max(top, d); odd += d % 2; } expect(top <= 50 && odd === 0, 'no order is further away than the reversed one, best seen ' + top);
  const swap = [1, 0, 2, 3, 4, 5, 6, 7, 8, 9]; expect(D.steps(swap) === 2, 'two neighbours swapped = 2');
  expect(D.steps([9, 1, 2, 3, 4, 5, 6, 7, 8, 0]) === 18, 'first and last swapped = 18');
  let r = D.result([ID, REV], swap); expect(r.avg === 25 && r.team === 2 && r.gain === 23 && r.closer === 1 && r.n === 2, 'two people: average 25, team 2, gained 23: ' + JSON.stringify(r));
  r = D.result([swap, swap], swap); expect(r.gain === 0 && r.closer === 0 && r.most === null, 'a tie is neither won nor lost, and nobody disagreed');
  r = D.result([ID, ID, ID], REV); expect(r.gain === -50 && r.closer === 3, 'the team can be further away'); r = D.result([], ID); expect(r.avg === null && r.gain === null && r.team === 0, 'nobody alone: only the team');
  r = D.result([REV], ID); expect(r.avg === null && r.most === null, 'one person: no average, so the own result is not given away'); expect(D.result([swap, ID], ID).avg === 1 && D.result([swap, ID, ID], ID).avg === 1, 'the average is rounded');
  let m = D.disagree([ID, REV]); expect(m.x === 0 && m.a === 1 && m.b === 10, 'a tie takes the first thing'); m = D.disagree([ID, [4, 0, 1, 2, 3, 5, 6, 7, 8, 9]]); expect(m.x === 4 && m.a === 1 && m.b === 5, 'thing 4 had the most different places');
  /* codes: there and back, only in their own game */
  let wrong = 0, other = 0; for (let i = 0; i < 1500; i++) { const g = D.make(i % 8), o = any(), c = D.code(g, o); if (String(D.decode(g, c)) !== String(o)) wrong++; if (D.decode(D.make(i % 8), c)) other++; const d = D.steps(g.mix); if (!D.isOrder(g.mix) || d < 28 || d > 38) wrong++; }
  expect(wrong === 0 && other < 12, 'codes go there and back; in another game they are refused (slipped through: ' + other + ' of 1500)');
  const g0 = D.open('1.3.K7Q2M'); expect(D.mix(g0).join('') === g0.mix.join('') && g0.mix.join('') === '6150789324', 'the same link gives the same first order for ever');
  for (const bad of ['', '1.8.K7Q2M', '2.3.K7Q2M', '1.3.K7Q', '1.3.K7Q2MX', '<b>', null]) expect(D.open(bad) === null, 'bad link refused: ' + bad);
  expect(D.letters(g0, 'a b, c.d E F G H I J').join('') === g0.mix.join('') && !D.letters(g0, 'ABCDEFGHII') && !D.letters(g0, 'ABC'), 'letters from paper');
  const c1 = D.code(g0, ID), rd = D.read(g0, '[10:42, 29/12/2026] +91 98 Asha: 🧭 Asha <b>K</b>: ' + c1 + '\r\nhello all, see you 12:30-13\nRavi ' + c1.toLowerCase() + '\n🧭 Meena: AAAAA-BB\n' + c1);
  expect(rd.good.map((x) => x.name).join('|') === 'Asha <b>K</b>|Ravi|' && rd.bad === 1, 'lines from the chat: ' + JSON.stringify(rd));
  expect(D.read(g0, '🧭 Decide Together: open this link: https://apnipathshala.ai/apps/team-survival/#t=1.3.K7Q2M\n🧭 Asha: ' + c1).bad === 0, 'the invitation copied along with the chat is not a mistake');

  /* ---------- choose and start ---------- */
  expect(await page.locator('.sto').count() === 8, '8 stories'); await page.click('.sto[data-s="2"]'); expect((await page.textContent('#preview')) === t('s2_p'), 'the story is shown before the start');
  await page.click('#start'); await page.waitForSelector('#host:not([hidden])');
  const link = (await page.textContent('#link')).trim(), hash = link.slice(link.indexOf('#')), g = D.open(hash.slice(3)); expect(g && g.s === 2 && link.length < 90, 'a short link: ' + link); log('link', link);
  expect(await page.isDisabled('#steps [data-step="2"]'), 'no result before the team has decided');

  /* ---------- a player on the own phone, in another language ---------- */
  const pl = await page.context().newPage(), ol = lang === 'en' ? 'ta' : 'ur'; pl.on('pageerror', (e) => errs.push(String(e))); await pl.setViewportSize({ width: 390, height: 844 }); await pl.goto(url(ol, hash));
  const order = (p, box) => p.$$eval(box + ' .rank li', (x) => x.map((y) => Number(y.dataset.x))); expect(String(await order(pl, '#myRank')) === String(g.mix), 'the same first order on every device');
  expect((await pl.textContent('#myRank li .nm')) === (await pl.evaluate((x) => APP_STRINGS[EDU.lang]['s2_' + x].split(' | ')[0], g.mix[0])), 'in the language of the player');
  await pl.click('#plDone'); expect(await pl.isVisible('#plErr'), 'a name is needed'); await pl.fill('#plName', '  Asha  <b>x</b> '); await pl.click('#plDone'); expect(await pl.isVisible('#askYes'), 'an untouched list is asked about once'); await pl.click('.edu-modal .btn:not(#askYes)');
  /* arrows */
  await pl.click('#myRank li:nth-child(1) .dn'); expect(String(await order(pl, '#myRank')) === String([g.mix[1], g.mix[0], ...g.mix.slice(2)]), 'the arrow moves a thing down');
  expect(await pl.isDisabled('#myRank li:nth-child(1) .up') && await pl.isDisabled('#myRank li:nth-child(10) .dn'), 'no arrow out of the list');
  await pl.focus('#myRank li:nth-child(2) .up'); await pl.keyboard.press('Enter'); expect(String(await order(pl, '#myRank')) === String(g.mix), 'and back up with the keyboard');
  /* drag the last thing to the top */
  const drag = async (p, box, from, to) => { await p.locator(box + ' li:nth-child(' + to + ')').scrollIntoViewIfNeeded(); await p.evaluate((b) => document.querySelector(b).scrollIntoView({ block: 'center' }), box + ' .rank'); const a = await p.locator(box + ' li:nth-child(' + from + ') .grab').boundingBox(), b = await p.locator(box + ' li:nth-child(' + to + ') .grab').boundingBox(); await p.mouse.move(a.x + 12, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(a.x + 12, (a.y + b.y) / 2, { steps: 6 }); await p.mouse.move(b.x + 12, b.y + b.height / 2, { steps: 8 }); await p.mouse.up(); };
  await drag(pl, '#myRank', 8, 3); const want = g.mix.slice(); want.splice(2, 0, want.splice(7, 1)[0]); expect(String(await order(pl, '#myRank')) === String(want), 'dragged from 8 to 3: ' + await order(pl, '#myRank') + ' / ' + want);
  await drag(pl, '#myRank', 3, 8); expect(String(await order(pl, '#myRank')) === String(g.mix), 'and dragged back'); await drag(pl, '#myRank', 8, 3); await shot(pl, 'player');
  await pl.reload(); expect(String(await order(pl, '#myRank')) === String(want) && (await pl.inputValue('#plName')).startsWith('Asha'), 'the order survives a reload'); await pl.click('#plDone'); await pl.waitForSelector('#claim');
  const claim = await pl.textContent('#claim'); expect(claim === '🧭 Asha <b>x</b>: ' + D.code(g, want), 'the line for the chat: ' + claim); expect(!(await pl.isVisible('.why')) && !/\d+\s*\/\s*50/.test(claim), 'no result before the team has decided'); await shot(pl, 'player-sent', true);

  /* ---------- the host takes it in ---------- */
  await page.bringToFront(); await page.fill('#pasteIn', 'just chat'); await page.click('#paste button'); expect(await page.isVisible('#aErr') && await page.locator('#who li button').count() === 0, 'a wrong line is explained');
  await page.fill('#pasteIn', '[10:42] Asha: ' + claim + '\nok\n🧭 Ravi: ' + D.code(g, REV) + '\n🧭 Meena: AAAAA-22'); await page.click('#paste button');
  expect(await page.locator('#who li').count() === 2 && (await page.textContent('#aErr')) === t('bad_n', { n: 1 }), 'two came in, one does not fit'); expect((await page.textContent('#who')).includes('Asha <b>x</b>'), 'a name is only text');
  await page.fill('#pasteIn', '🧭 ravi: ' + D.code(g, swap)); await page.click('#paste button'); expect(await page.locator('#who li').count() === 2, 'the same name again takes the place of the first'); expect((await page.textContent('#aErr')) === t('same_n', { name: 'ravi' }), 'and it is said, because it may be two people');
  await page.fill('#pasteIn', '🧭 ravi: ' + D.code(g, swap)); await page.click('#paste button'); expect(!(await page.isVisible('#aErr')), 'the same line twice is no matter'); expect(String(await page.evaluate(() => __appTest.host.people[1].o)) === String(swap), 'with the new order');
  expect(!/\b\d+\b/.test((await page.textContent('#who')).replace(/✕/g, '')), 'no result of a person on the shared page');

  /* one device handed round */
  await page.click('#ways [data-w="1"]'); await page.click('#passGo'); expect(await page.isVisible('#passBox') && !(await page.isVisible('#who')), 'only the own list is on the screen'); expect(String(await order(page, '#psRank')) === String(g.mix), 'everybody starts from the same list');
  await page.click('#psSkip'); expect(await page.locator('#who li').count() === 2, 'anyone can pass'); await page.click('#passGo'); await page.click('#psRank li:nth-child(1) .dn'); await page.click('#psDone'); expect((await page.textContent('#who')).includes(t('person', { n: 1 })), 'a name is not needed');
  await page.click('#passGo'); expect(String(await order(page, '#psRank')) === String(g.mix), 'the next person does not see the order before'); await page.fill('#psName', 'RAVI'); await page.click('#psRank li:nth-child(2) .dn'); await page.click('#psDone'); expect((await page.textContent('#who')).includes('RAVI 2'), 'two people with one name both stay');
  /* paper */
  await page.click('#ways [data-w="2"]'); await page.fill('#paLet', 'ABCDEFGHIA'); await page.click('#paper button'); expect((await page.textContent('#aErr')) === t('let_e'), 'a letter twice is explained'); await page.fill('#paName', 'Lata'); await page.fill('#paLet', 'j i h g f e d c b a'); await page.click('#paper button');
  expect(String(await page.evaluate(() => __appTest.host.people[4].o)) === String([...g.mix].reverse()), 'letters from paper become an order');
  const paper = await page.evaluate(() => { __appTest.sheet(false); const a = document.querySelector('#sheet').textContent; __appTest.sheet(true); const b = document.querySelectorAll('#sheet tr').length; return { why: a.includes(EDU.t('why_h')), rows: b }; }); expect(!paper.why && paper.rows === 10, 'the sheet gives nothing away, the page of the leader has 10 reasons');
  await page.click('#who li:nth-child(5) button'); await page.click('#askYes'); expect(await page.locator('#who li').count() === 4, 'an order can be taken away'); await shot(page, 'host-alone', true);
  await page.reload(); expect(await page.locator('#who li').count() === 4, 'the game survives a reload');

  /* ---------- together ---------- */
  await page.click('#goTeam'); await page.waitForSelector('#team:not([hidden])'); const md = D.disagree(await page.evaluate(() => __appTest.host.people.map((p) => p.o)));
  expect((await page.textContent('#diff')).includes(t('s2_' + md.x).split(' | ')[0]), 'something to talk about'); expect(!/Asha|RAVI/i.test(await page.textContent('#team')), 'without names');
  const q = await page.textContent('#q'); await page.click('#qNext'); expect((await page.textContent('#q')) !== q, 'another question'); await page.selectOption('#ckTime', '5'); expect((await page.textContent('#clock')) === '5:00', 'five minutes'); await page.click('#ckGo'); await page.waitForTimeout(1300); expect((await page.textContent('#clock')) !== '5:00', 'the clock runs');
  await page.evaluate(() => { __appTest.host.t0 -= 400000; }); await page.waitForSelector('#tup:not([hidden])'); expect((await page.textContent('#clock')) === '0:00', 'time is up, the list stays open'); await page.selectOption('#ckTime', '0'); expect(!(await page.isVisible('#clock')), 'the clock can be left out');
  /* the team makes the explained order, but for one swap */
  for (let i = 0; i < 10; i++) for (let k = 0; k < 10; k++) { const o = await order(page, '#tmRank'), at = o.indexOf(swap[i]); if (at === i) break; await page.click('#tmRank li:nth-child(' + (at + 1) + ') .up'); }
  expect(String(await order(page, '#tmRank')) === String(swap), 'the order of the team'); await shot(page, 'host-team'); await page.click('#agree'); await page.click('.edu-modal .btn:not(#askYes)'); expect(await page.isVisible('#team') && !(await page.isVisible('#why')), 'not agreed yet: nothing is shown'); await page.click('#agree'); await page.click('#askYes'); await page.waitForSelector('#why');

  /* ---------- the result ---------- */
  const all = await page.evaluate(() => __appTest.host.people.map((p) => p.o)), rr = D.result(all, swap); expect(rr.team === 2 && rr.avg > 2, 'result ' + JSON.stringify(rr)); expect((await page.textContent('#say')).includes(t('won', { n: rr.gain })), 'what talking brought');
  expect((await page.textContent('#sum .bar.a b')) === String(rr.avg) && (await page.textContent('#sum .bar.t b')) === '2', 'the two bars'); expect((await page.textContent('#closer')) === t('clo0'), 'nobody was closer: ' + await page.textContent('#closer'));
  expect(!/Asha|Ravi/i.test(await page.textContent('#result')), 'no name and no own result on the shared page'); expect(await page.locator('#why li').count() === 10 && await page.locator('#talk li').count() === 3 && await page.locator('#src a').count() === 2, 'reasons, questions, sources'); await shot(page, 'result', true);
  await page.click('#own'); await page.click('.edu-modal .stack .btn'); expect((await page.textContent('#ownR')) === t('own_r', { name: 'Asha <b>x</b>', n: D.steps(want) }), 'the own result, alone'); await page.keyboard.press('Escape');
  expect(await page.isDisabled('#steps [data-step="0"]'), 'the order is fixed now'); await page.reload(); expect(await page.isVisible('#why'), 'the result survives a reload');
  await pl.bringToFront(); await pl.click('#plShow'); await pl.click('#askYes'); expect((await pl.textContent('#myRes .bar b')) === String(D.steps(want)) && await pl.locator('.why li').count() === 10, 'the player sees the own result'); await shot(pl, 'player-result', true);

  /* ---------- without the alone part, and a story just for fun ---------- */
  await page.bringToFront(); await page.click('#again'); await page.click('#askYes'); await page.click('.sto[data-s="7"]'); await page.click('#start'); await page.click('#goTeam'); expect(!(await page.isVisible('#diff')), 'nothing to compare'); await page.click('#agree'); await page.click('#askYes');
  expect((await page.textContent('#say')) === t('need2') && !(await page.isVisible('#own')) && await page.locator('#sum .bar').count() === 1, 'only the team is shown'); expect(await page.locator('#src a').count() === 0 && (await page.textContent('#src')).includes(t('src_fun')), 'just for fun is said');

  /* ---------- a browser that keeps nothing (storage blocked), and a long name without a space ---------- */
  const nc = await page.context().browser().newContext({ viewport: { width: 390, height: 844 } }), np = await nc.newPage(); np.on('pageerror', (e) => errs.push(String(e))); await np.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); });
  await np.goto(url(lang)); expect((await np.textContent('#lead')).length > 20, 'the first screen says what the game is'); await np.click('#start'); expect(await np.isVisible('#host'), 'the game starts without saved data');
  await np.evaluate(() => { const D = __appTest.engine, g = __appTest.host.g; document.querySelector('#pasteIn').value = '🧭 ' + 'W'.repeat(24) + ': ' + D.code(g, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); }); await np.click('#paste button'); await np.click('#goTeam'); await np.click('#agree'); await np.click('#askYes'); await np.click('#own');
  expect(await np.evaluate(() => { const b = document.querySelector('.edu-modal .stack .btn'), m = document.querySelector('.edu-modal'); return b.getBoundingClientRect().right <= m.getBoundingClientRect().right && b.scrollWidth <= b.clientWidth + 1; }), 'a long name stays inside its window'); await nc.close();

  /* ---------- damaged things ---------- */
  await page.evaluate(() => { const s = EDU.store('team-survival'); s.set('host', { g: '1.1.ABCDE', people: [{ name: 5 }, null, { name: 'Ok', o: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }, { name: 'No', o: [1, 1] }], team: 'x', step: 9, limit: 'z', done: true }); s.set('mine', [3, { id: 1 }]); s.set('pick', 'x'); }); await page.reload(); expect(await page.locator('#who li').count() === 1 && !(await page.isVisible('#why')), 'half a saved game opens');
  await pl.goto('about:blank'); await pl.goto(url(lang, '#t=1.9.zz')); expect(await pl.waitForSelector('#bad', { state: 'visible', timeout: 9000 }).then(() => true, () => false), 'a damaged link is explained'); await pl.click('#mine'); expect(await pl.isVisible('#host') || await pl.isVisible('#setup'), 'and there is a way on'); await pl.close();
  expect(errs.length === 0, 'no page errors: ' + errs.join());
};
