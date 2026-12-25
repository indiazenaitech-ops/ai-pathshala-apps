/* Find the Spy. The link and the draw on their own first, then the real thing: a host starts a game with a pasted list,
   two players open the link on their own pages (one in another language), hints, a tied vote, the spy's last guess, points,
   the next round, a private link, one phone for all, bad input and bad links. */
module.exports = async ({ page, lang, expect, log }) => {
  const other = lang === 'en' ? 'ta' : 'en', ev = (f, a) => page.evaluate(f, a), text = (p, s) => p.$eval(s, (e) => e.textContent), ready = (p) => p.waitForFunction(() => window.__appTest && window.EDU && EDU.lang), secretIn = (h, w) => w.filter((x) => h.includes(x));
  await ready(page);

  /* ---------- the engine and the words ---------- */
  const bad = await ev(() => {
    const E = SPY, C = APP_CONTENT, out = [], ok = (c, m) => { if (!c) out.push(m); }, L = Object.keys(C);
    ok(L.length === 12, 'twelve languages'); L.forEach((l) => { ok(C[l].length === 6 && C[l].every((p) => p.length === 20 && p.every((w) => w.length === 2 && w[0] && w[1] && w[0].toLowerCase() !== w[1].toLowerCase())), l + ' words'); });
    for (let n = 3; n <= 20; n++) for (let s = 0; s < 40; s++) {
      const g = { seed: s * 104729 + n, packs: 63, none: !!(s % 2), spies: 1 + (s % E.maxSpies(n)), laps: 2, names: Array.from({ length: n }, (_, i) => 'P' + i), own: [] }, d = E.decode(EDU.unpack(EDU.pack(E.encode(g)))), seen = new Set();
      ok(d && d.names.length === n && d.spies === g.spies && d.none === g.none, 'link ' + n + ' ' + s); if (!d) continue;
      for (let r = 1; r <= 10; r++) { const x = E.round(d, r), y = E.round(g, r); ok(JSON.stringify(x) === JSON.stringify(y), 'same link, same round'); ok(x.spies.length === g.spies && new Set(x.spies).size === g.spies && x.spies.every((i) => i >= 0 && i < n), 'spies ' + n); ok(new Set(x.order).size === n, 'everyone speaks once'); ok(!seen.has(x.pack + ':' + x.pair), 'no word twice'); seen.add(x.pack + ':' + x.pair); }
    }
    return out.slice(0, 5);
  });
  expect(bad.length === 0, 'engine: ' + bad.join(' | '));

  /* ---------- names: too few, too many, equal ---------- */
  await page.fill('#names', ''); await page.click('#go'); expect(await page.isVisible('#err') && !(await ev(() => __appTest.s())), 'no names: a message, no game');
  await page.fill('#names', 'A\nB'); await page.click('#go'); expect(await page.isVisible('#err'), 'two names are too few');
  await page.fill('#names', Array.from({ length: 30 }, (_, i) => 'Person ' + (i + 1)).join(', ')); await page.click('#go'); expect((await text(page, '#err')).includes('30') && !(await ev(() => __appTest.s())), 'thirty names are too many');
  await page.fill('#names', '1. Asha\n2. Asha\n3. 😀🎉\n4. Venkatanarasimharajuvaripeta Srinivas Rao\n5. <b>Ravi</b>\n\n   \n6. मीना');
  expect(!(await page.isVisible('#err')), 'the message goes away while typing');
  await page.click('#pack-1'); await page.click('#pack-1'); await page.click('#go'); await page.waitForSelector('#w-link');
  const names = await ev(() => __appTest.s().g.names); expect(names.length === 6 && new Set(names).size === 6 && names.every((n) => [...n].length <= 24), 'equal, emoji and long names: ' + names.join(' / ')); expect(!(await page.$('#stage b b, #stage bdi b')), 'names are text, never HTML');

  /* ---------- the truth of round 1, worked out apart from what the pages show ---------- */
  const truth = (r, l) => ev(([r, l]) => { const s = __appTest.s(), x = SPY.round(s.g, r), w = (APP_CONTENT[l])[x.pack][x.pair]; return { spies: x.spies, order: x.order, team: w[x.team], odd: w[1 - x.team] }; }, [r, l]);
  const one = await truth(1, lang), oneO = await truth(1, other), spy = one.spies[0], mate = one.order.find((i) => !one.spies.includes(i));
  const html = () => ev(() => document.getElementById('view').innerHTML); const quiet = async (at, x) => { const h = await html(), found = secretIn(h.replace(/<[^>]*>/g, '|').split('|').map((s) => s.trim()), [x.team, x.odd]); expect(found.length === 0, 'the host page does not show the word at: ' + at); };
  await quiet('cards', one); await quiet('cards', oneO);

  /* ---------- two players, two languages ---------- */
  const url = await ev(() => __appTest.link()), hash = url.slice(url.indexOf('#')), base = page.url().split('#')[0].split('?')[0]; expect(/^#g=[\w-]+$/.test(hash) && url.length < 700, 'one short link: ' + url.length);
  const open = async (l, h) => { const p = await page.context().newPage(); await p.goto(base + '?lang=' + l + h); await ready(p); return p; };
  const see = async (p) => { await p.bringToFront();   /* a tab behind another one is slow to click */ const b = await (await p.$('#card')).boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); const w = await text(p, '#card .w'); await p.mouse.up(); expect(!(await p.$('#card .w')), 'the word goes away when the finger lifts'); return w; };
  const pl = await open(other, hash); expect((await pl.$$('.pick button')).length === 6, 'the player sees six names');
  await pl.click('.pick li:nth-child(' + (spy + 1) + ') button'); await pl.click('#no'); await pl.click('.pick li:nth-child(' + (mate + 1) + ') button'); expect((await text(pl, '.who')) === names[mate], 'is this you?'); await pl.click('#yes');
  expect(!(await pl.innerText('#view')).includes(oneO.team), 'the word is hidden until the card is held'); expect((await see(pl)) === oneO.team, 'a team member in ' + other + ' gets the team word');
  expect((await pl.$$eval('.order li', (l) => l.findIndex((x) => x.classList.contains('now')))) === one.order.indexOf(mate), 'the turn is right');
  await pl.reload(); await ready(pl); expect(!(await pl.$('.pick')) && (await see(pl)) === oneO.team, 'the name is remembered after a reload');
  const ps = await open(lang, await ev((i) => { const u = __appTest.link(i); return u.slice(u.indexOf('#')); }, spy)); expect(!(await ps.$('.pick')) && !(await ps.$('#other')) && (await text(ps, '#mine')).includes(names[spy]), 'a private link opens one card only'); expect((await see(ps)) === one.odd, 'the spy gets the close word');
  expect(!(await ps.innerText('#view')).includes(names[spy] + ' ' + one.team), 'the spy page does not tell');

  /* ---------- hints ---------- */
  await page.bringToFront();
  await page.click('#begin'); const laps = await ev(() => __appTest.s().g.laps);
  for (let k = 0; k < 6 * laps; k++) { expect((await text(page, '#speaker')) === names[one.order[k % 6]], 'speaker ' + k); if (k < 2) await page.fill('#hint', 'hint ' + k); await page.click('#next'); if (k === 0) { await page.click('#back'); expect((await page.inputValue('#hint')) === 'hint 0', 'Previous keeps the hint'); await page.click('#next'); } }
  await quiet('talk', one); expect((await text(page, '.order')).includes('hint 1'), 'the hints stay on the screen'); expect(/^[12]:\d\d$/.test(await text(page, '#clock')), 'the clock runs');
  await page.reload(); await ready(page); expect((await ev(() => __appTest.s().ph)) === 'talk', 'a reload keeps the game');

  /* ---------- a tied vote, a second vote, the last guess ---------- */
  await page.click('#next'); await page.click('#v' + mate); await page.click('#v' + spy); expect(await page.isVisible('#tie') && !(await page.$('#next')), 'equal votes are not a result');
  await page.click('#revote'); expect((await page.$$('.votes li')).length === 2, 'the second vote is between two'); await page.click('#v' + spy); await page.click('#next'); await quiet('before the result', one);
  await page.click('#reveal'); await page.waitForSelector('#found'); await quiet('before the guess', one); await page.click('#words'); const both = await text(page, '.words'); expect(both.includes(one.team) && both.includes(one.odd), 'both words are shown'); await page.click('#g-no');
  const pts = () => ev(() => [...document.querySelectorAll('#points li')].reduce((o, l) => (o[l.children[0].textContent] = Number(l.children[1].textContent), o), {})); let p = await pts(); expect((await text(page, '#spies')).includes(names[spy]) && names.every((n, i) => p[n] === (one.spies.includes(i) ? 0 : 1)), 'team wins: one point each, none for the spy ' + JSON.stringify(p));

  /* ---------- round 2: same link, new word; the spy is not found ---------- */
  await page.click('#nextr'); expect((await page.isVisible('#same')) && (await text(page, '#same')).includes('2'), 'the host page says round 2'); const two = await truth(2, lang), twoO = await truth(2, other); await pl.bringToFront(); await pl.click('#nextr'); expect((await text(pl, '#pround')).includes('2') && (await see(pl)) === (two.spies.includes(mate) ? twoO.odd : twoO.team), 'the player goes on to round 2');
  await page.bringToFront(); expect((await ev(() => __appTest.link())).endsWith('.2'), 'a link copied now opens round 2'); await page.click('#begin'); for (let k = 0; k < 6 * laps; k++) await page.click('#next'); await page.click('#next');
  const wrong = [0, 1, 2, 3, 4, 5].find((i) => !two.spies.includes(i)); for (let k = 0; k < 6; k++) await page.click('#v' + wrong); expect(await page.isDisabled('#v' + wrong), 'no more votes than people'); await page.click('#next'); await page.click('#reveal'); await page.waitForSelector('#win'); p = await pts();
  expect(names.every((n, i) => p[n] === (one.spies.includes(i) ? 0 : 1) + (two.spies.includes(i) ? 2 : 0)), 'the spy wins two points ' + JSON.stringify(p));

  /* ---------- change players: the points stay ---------- */
  await page.click('#change'); await page.click('#m-yes'); await page.waitForSelector('#names', { state: 'visible' }); await page.click('#mode-none'); await page.fill('#names', names.join('\n') + '\nNew One'); await page.click('#go'); await page.waitForSelector('#w-pass');
  const again = await ev(() => { const s = __appTest.s(); return { base: s.base, n: s.g.names, none: s.g.none, hash: __appTest.link().replace(/^[^#]*/, ''), x: SPY.round(s.g, 1) }; }); expect(again.n.length === 7 && again.none && again.n.every((n) => (again.base[n] || 0) === (p[n] || 0)) && again.hash !== hash, 'points stay with the names, and there is a new link');

  /* ---------- one phone for all, the spy without a word ---------- */
  await page.click('#w-pass'); for (let i = 0; i < 7; i++) { await page.click('#iam'); expect(await page.isDisabled('#passon'), 'first look, then pass on'); await page.click('#five'); const w = await text(page, '#card .w'); const tw = await ev(() => { const s = __appTest.s(), x = SPY.round(s.g, 1); return APP_CONTENT[EDU.lang][x.pack][x.pair][x.team]; }); expect(again.x.spies.includes(i) ? !w.includes(tw) : w === tw, 'card ' + i + ' on one phone'); await page.click('#passon'); }
  await page.click('#begin'); expect(await page.isVisible('#peek'), 'a forgotten word can be looked up');

  /* ---------- broken links, Back ---------- */
  for (const h of ['#g=abc', '#g=' + 'A'.repeat(80), '#p=' + hash.slice(3), hash.slice(0, -9)]) { const b = await open(lang, h); expect(await b.isVisible('#bad'), 'broken link ' + h.slice(0, 12)); await b.click('#own'); expect(await b.isVisible('#names') || await b.isVisible('#stage'), 'and a way on'); await b.goBack(); await b.waitForSelector('#bad'); await b.close(); }
  await pl.close(); await ps.close(); await page.bringToFront(); await page.click('#stop'); await page.click('#m-yes'); expect(await page.isVisible('#names') && !(await ev(() => __appTest.s())), 'a new game');
  log('names ' + names.length + ', link ' + url.length + ' characters, laps ' + laps);
};
