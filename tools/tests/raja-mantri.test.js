/* Raja Mantri Chor Sipahi on one phone. The rules on their own first, then whole games by hand: who sees which slip and when, a reload in between,
   right and wrong guesses, the score sheet, one person with three computer players, eight people, the versions and the points in the settings. */
module.exports = async ({ page, lang, expect, log }) => {
  const ev = (f, a) => page.evaluate(f, a), text = (s) => page.$eval(s, (e) => e.textContent), g = () => ev(() => { const s = __appTest.s(); return s && JSON.parse(JSON.stringify(s.g)); }), ready = () => page.waitForFunction(() => window.__appTest && window.EDU && EDU.lang && document.documentElement.classList.contains('edu-shown'));
  const W = await ev((l) => APP_CONTENT[l], lang); await ready();

  /* ---------- the rules ---------- */
  const bad = await ev(() => {
    const E = RajaEngine, C = APP_CONTENT, out = [], ok = (c, m) => { if (!c) out.push(m); }, sum = (a) => a.reduce((x, y) => x + y, 0);
    ok(Object.keys(C).length === 12 && Object.keys(C).every((l) => E.ALL.every((r) => typeof C[l][r] === 'string' && C[l][r].trim()) && E.SETS[C[l].set] && new Set(E.ALL.map((r) => C[l][r])).size >= E.ALL.length - 1), 'words for every slip in 12 languages');
    ok(E.gains(['R', 'M', 'S', 'C'], E.points('mantri', 4), 'M', 3).join() === '1000,800,500,0', 'right: everyone keeps the points'); ok(E.gains(['R', 'M', 'S', 'C'], E.points('mantri', 4), 'M', 2).join() === '1000,0,500,800', 'wrong: Mantri and Chor swap'); ok(E.gains(['C', 'R', 'S', 'M'], E.points('sipahi', 4), 'S', 3).join() === '500,1000,0,800', 'wrong: Sipahi and Chor swap');
    for (const set of Object.keys(E.SETS)) for (let n = 4; n <= 8; n++) {
      const r = E.roles(set, n), f = E.SETS[E.fit(set, n)]; ok(r.length === n && new Set(r).size === n && r.includes('C') && r.includes(f.head) && r.includes(f.seek), set + n + ' slips');
      for (let i = 0; i < 30; i++) { const x = E.start({ seats: Array.from({ length: n }, (_, k) => ({ n: '', cpu: k > 1 })), set, rounds: 5 }); E.deal(x); while (E.turn(x) >= 0) { const l = E.left(x); ok(E.take(x, l[E.chance(l.length)]), 'take'); } ok(new Set(x.has).size === n && E.call(x) && !E.hidden(x).includes(E.head(x)) && !E.hidden(x).includes(E.seeker(x)) && E.hidden(x).includes(E.thief(x)) && E.guess(x, E.blind(x)), 'a round'); ok(sum(E.totals(x)) === sum(Object.values(x.pts)), 'the sum of a round is always the same'); ok(JSON.stringify(E.clean(JSON.parse(JSON.stringify(x)))) === JSON.stringify(x), 'a saved game comes back'); }
    }
    ok([null, 5, {}, { v: 1 }, { v: 1, seats: [1, 2, 3, 4] }].every((x) => E.clean(x) === null), 'a broken saved game is thrown away'); return out.slice(0, 4);
  });
  expect(bad.length === 0, 'rules: ' + bad.join(' | '));

  /* ---------- helpers: what the page may show ---------- */
  const names4 = ['Asha', 'Asha', '<b>Ravi</b>', 'Venkatanarasimharaju'];
  const roleWords = async () => ev(() => { const L = APP_CONTENT[EDU.lang]; return [...document.querySelectorAll('#mat .w, #mat .job, .edu-modal .w')].map((e) => e.textContent).filter((x) => RajaEngine.ALL.some((r) => L[r] === x)).length; });
  const press = async (sel, down) => { const b = await (await page.$(sel)).boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); if (down) await page.mouse.down(); };
  const role = (s, i) => s.floor[s.has[i]];
  /* everyone takes a slip; look = check the holding with the mouse */
  const deal = async (look) => {
    let n = 0; for (;;) {
      let s = await g(); if (s.ph !== 'take') return n; expect((await roleWords()) === 0 && !(await page.$('#slip')), 'nobody sees a slip while the phone changes hands'); expect(await page.$$eval('.lies', (l) => l.every((b) => b.disabled)), 'the slips cannot be taken before "I am ..."');
      await page.click('#iam'); const free = await page.$$eval('.lies:not(:disabled)', (l) => l.map((b) => b.id)); expect(free.length === s.floor.length - s.has.filter((x) => x >= 0).length, 'free slips: ' + free.length); await page.click('#' + free[free.length - 1]);
      s = await g(); const i = await ev(() => __appTest.s().look), w = W[role(s, i)]; expect((await roleWords()) === 0 && await page.isDisabled('#fold'), 'the slip is still folded, and the phone cannot go on before it was seen');
      if (look) { await press('#slip', true); expect((await text('#my-role')) === w, 'held: the slip shows ' + w); if (n === 0) { await page.mouse.move(2, 300); await page.mouse.up(); } else await page.mouse.up(); expect((await roleWords()) === 0 && !(await page.$('#my-role')), 'the finger leaves: folded again'); }
      else { await page.click('#five'); expect((await text('#my-role')) === w, 'the five seconds button shows it too'); }
      if (look && n === 1) { await page.reload(); await ready(); expect(!(await page.$('#slip')) && await page.isVisible('#iam'), 'after a reload the page asks again who has the phone'); await page.click('#iam'); expect(!(await page.$('#my-role')) && (await ev(() => __appTest.s().look)) === i && await page.isVisible('#slip'), 'the same slip, folded'); await page.focus('#slip'); await page.keyboard.down('Enter'); expect((await text('#my-role')) === w, 'the keyboard can hold it too'); await page.keyboard.up('Enter'); expect(!(await page.$('#my-role')), 'and lets it go'); }
      await page.click('#fold'); n++;
    }
  };
  const all = (s) => s.seats.map((_, i) => role(s, i)), pointAt = async (right) => { const s = await g(), r = all(s), c = r.indexOf('C'), can = await page.$$eval('button.seat', (l) => l.map((b) => Number(b.id.slice(5)))); await page.click('#seat-' + (right ? c : can.find((i) => i !== c))); await page.click('#point'); };

  /* ---------- four people ---------- */
  /* how do we play? The row says it (shared/play.js); alone there is no number of people to choose */
  const rowOf = () => page.$$eval('#ways .wtp-b', (l) => l.map((b) => (b.id || '') + ' ' + b.getAttribute('aria-pressed')));
  { const r = await rowOf(); expect(r[0] === 'wtp-one true' && r[1] === 'men-1 false', 'together on this phone comes first: ' + r); expect(/2/.test(await page.textContent('#wtp-one small')) && /8/.test(await page.textContent('#wtp-one small')), 'it says how many people'); }
  await page.click('#men-4'); await page.click('#rounds-5'); expect(await page.$$eval('#name-list input', (l) => l.length) === 4, 'four names'); if (!(await page.isVisible('#name-0'))) await page.click('#names summary'); for (let i = 0; i < 4; i++) await page.fill('#name-' + i, names4[i]);
  const set4 = await ev(() => __appTest.engine.fit(APP_CONTENT[EDU.lang].set, 4)); expect(set4 === (lang === 'en' || lang === 'hi' ? 'mantri' : set4), 'usual version'); await page.click('#go'); let s = await g(); expect(s.seats.length === 4 && s.set === set4 && s.rounds === 5 && s.ph === 'take', 'four slips fall');
  expect((await deal(true)) === 4, 'four people have taken a slip'); expect((await roleWords()) === 0, 'all have one, nothing is shown');
  await page.click('#peek'); await page.click('#peek-2'); expect(!(await page.$('#my-role')), 'peek starts folded'); await press('#slip', true); expect((await text('#my-role')) === W[role(await g(), 2)], 'somebody can look once more'); await page.mouse.up(); expect(!(await page.$('#my-role')), 'and it folds again'); await page.click('#m-ok');
  await page.click('#call'); s = await g(); let r = all(s); const E = await ev(() => RajaEngine.SETS); const shown = await page.$$eval('#mat .seat', (l) => l.map((x) => (x.querySelector('.w') ? x.querySelector('.w').textContent : ''))); expect(shown.every((w, i) => w === (r[i] === E[s.set].head || r[i] === E[s.set].seek ? W[r[i]] : '')), 'only Raja and the searcher are open: ' + shown.join('/')); expect((await page.$$('button.seat')).length === 2 && await page.isDisabled('#point'), 'two can be the thief');
  expect(!(await page.$('#mat .nm b')) && (await page.$eval('#mat', (e) => e.textContent)).includes('<b>Ravi</b>'), 'names are text, never HTML'); expect((await page.$$eval('#mat .nm bdi', (l) => new Set(l.map((e) => e.textContent)).size)) === 4, 'two people with one name are told apart');
  await pointAt(true); s = await g(); r = all(s); expect(s.log[0].ok && s.log[0].g.every((v, i) => v === s.pts[r[i]]), 'right: ' + s.log[0].g); expect((await page.$$eval('#sheet tbody td', (l) => l.map((e) => Number(e.textContent)))).join() === s.log[0].g.join(), 'the sheet shows the round');
  await page.click('#next'); await deal(false); await page.click('#call'); await pointAt(false); s = await g(); r = all(s); const sk = r.indexOf(E[s.set].seek), c = r.indexOf('C'); expect(!s.log[1].ok && s.log[1].g[sk] === 0 && s.log[1].g[c] === s.pts[E[s.set].seek], 'wrong: the two swap ' + s.log[1].g);
  await page.reload(); await ready(); expect(await page.isVisible('#next') && (await page.$$('#sheet tbody tr')).length === 2, 'a reload keeps the game');
  /* settings during a game count from the next one */
  await page.click('#set-sipahi'); expect((await g()).set === set4 && await page.isVisible('#from-next'), 'a change in the settings does not touch the running game');
  for (let k = 3; k <= 5; k++) { await page.click('#next'); await deal(false); await page.click('#call'); await pointAt(k % 2 === 0); } expect(await ev(() => RajaEngine.last(__appTest.s().g)), 'the last round'); await page.click('#next'); s = await g(); expect(s.ph === 'over', 'over');
  const sums = s.seats.map((_, i) => s.log.reduce((a, l) => a + l.g[i], 0)); expect((await page.$$eval('#sheet tfoot td', (l) => l.map((e) => Number(e.textContent)))).join() === sums.join(), 'totals ' + sums); expect((await page.$$('.places li')).length === 4 && (await page.$eval('.places li', (e) => e.textContent)).includes(String(Math.max(...sums))), 'the highest total is first');
  await page.click('#again'); s = await g(); expect(s.r === 1 && !s.log.length && s.set === 'sipahi', 'play again: a new sheet, the chosen version'); await page.click('#new'); await page.click('#m-yes'); expect(!(await g()) && await page.isVisible('#go'), 'new game asks first, then goes back');

  /* ---------- settings: versions and points ---------- */
  await page.click('#set-mantri'); expect((await page.$$('#set input[type=number]')).length === 4, 'four points'); await page.fill('#pts-S', '650'); await page.dispatchEvent('#pts-S', 'change'); await page.fill('#pts-M', '-5'); await page.dispatchEvent('#pts-M', 'change'); expect((await page.inputValue('#pts-M')) === '800', 'points below zero are not taken'); await page.fill('#pts-R', '1e9'); await page.dispatchEvent('#pts-R', 'change'); expect((await page.inputValue('#pts-R')) === '1000', 'nor very large ones');
  await page.click('#men-4'); await page.click('#go'); s = await g(); expect(s.pts.S === 650 && s.pts.R === 1000, 'own points count'); await page.click('#new'); await page.click('#m-yes'); await page.click('#pts-usual'); expect((await page.inputValue('#pts-S')) === '500' && await page.isDisabled('#pts-usual'), 'the usual points again');

  /* ---------- one person and three computer players ---------- */
  await page.click('#men-1'); expect(!(await page.isVisible('#men-4')) && (await rowOf())[1] === 'men-1 true', 'alone: no question how many'); await page.click('#rounds-10'); await page.click('#go'); let chance = 0, mine = 0;
  for (let k = 1; k <= 10; k++) {
    s = await g(); expect(s.r === k && !(await page.$('#iam')), 'alone: no passing on'); await page.click('.lies:not(:disabled)'); s = await g(); expect((await text('#my-role')) === W[role(s, 0)], 'my slip is open'); await page.click('#fold'); expect((await roleWords()) === 1, 'only my own slip can be seen'); await page.click('#call');
    if (await page.$('#cpu-go')) { chance++; expect(!(await page.$('button.seat')), 'the computer searches'); await page.click('#cpu-go'); } else { mine++; await pointAt(k % 2 === 1); } s = await g(); expect(s.ph === 'end' && (await page.$$('#mat .seat .w')).length === 4, 'all open'); await page.click('#next');
  }
  s = await g(); expect(s.ph === 'over' && s.log.length === 10, 'ten rounds'); log('alone: ' + mine + ' times my turn to search, ' + chance + ' times the computer'); await page.click('#home-go');

  /* ---------- eight people ---------- */
  await page.click('#wtp-one'); await page.click('#men-8'); await page.click('#go'); s = await g(); expect(s.floor.length === 8 && new Set(s.floor).size === 8, 'eight different slips'); expect((await deal(false)) === 8, 'eight people'); await page.click('#call'); expect((await page.$$('button.seat')).length === 6, 'six can be the thief'); await pointAt(false); expect(await page.isVisible('#next'), 'a round of eight'); expect((await page.$$('#sheet thead th')).length === 9, 'eight columns');
  await page.click('#new'); await page.click('#m-yes'); await page.click('#set-babu'); await page.click('#men-5'); expect((await page.$$('#hand .paper')).length === 5, 'the version for four gives way to five slips'); await page.click('#men-4'); await page.click('#go'); s = await g(); expect(s.set === 'babu' && s.floor.slice().sort().join() === 'B,C,D,S', 'Babu, Dakat, Police, Chor'); await page.click('#new'); await page.click('#m-yes');
};
