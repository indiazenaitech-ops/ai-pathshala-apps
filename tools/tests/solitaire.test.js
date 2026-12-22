/* Interaction test for Solitaire (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const count = () => page.evaluate(() => { const g = window.__gameTest.g(), a = g.s.concat(g.w, g.t.flatMap((p) => p.d.concat(p.u))); g.f.forEach((n, s) => { for (let i = 0; i < n; i++) a.push(s * 13 + i); }); return new Set(a).size === 52 && a.length === 52; });
  const snap = () => page.evaluate(() => JSON.stringify(window.__gameTest.g())), moves = () => page.evaluate(() => window.__gameTest.G().m.length), text = async (s) => (await page.textContent(s)).trim();
  /* takes the next move of a sure way to the end and does it with the mouse: a tap where the card goes there by itself, else a drag */
  const step = async () => {
    const m = await page.evaluate(() => { const T = window.__gameTest, E = window.SolitaireEngine, g = T.g(), m = T.way()[0]; if (m.k) return { k: 1 }; const c = E.cardsOf(g, m)[0], b = E.best(g, m.from, m.i || 0), q = m.to === 'f' ? 3 + E.suit(c) : +m.to[1], u = m.to === 'f' ? [] : g.t[q].u; return { c, tap: b && b.to === m.to, q, top: m.to === 'f', on: u.length ? u[u.length - 1] : -1 }; });
    if (m.k) return page.click('#stock'); const pt = async (c) => { await page.waitForTimeout(190); const r = await (await page.$('.sc[data-c="' + c + '"]')).boundingBox(); return [r.x + r.width / 2, r.y + r.height * .15, r]; };
    const [x, y, r] = await pt(m.c); if (m.tap) return page.mouse.click(x, y); const f = await (await page.$('#felt')).boundingBox(), w = f.width / 7; let to = f.y + r.height * (m.top ? .15 : 1.4); if (m.on >= 0) to = (await pt(m.on))[1] + r.height * .3;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 9, y + 9); await page.mouse.move(f.x + w * (m.q + .5), to, { steps: 3 }); await page.mouse.up();
  };
  expect(await count() && await moves() === 0, 'a full pack is dealt');
  await page.click('#stock'); expect(await moves() === 1 && await page.evaluate(() => window.__gameTest.g().w.length === 1), 'one card turned'); await page.click('#btn-undo'); expect(await moves() === 0, 'undo');

  /* a fixed deal played with the mouse for 30 moves, then to the end by the engine: rules hold and it is won */
  await page.evaluate(() => { const E = window.SolitaireEngine; window.__gameTest.start('free', { key: 'free', seed: E.find(4242, 1), n: 1, m: [], won: 0 }); });
  for (let k = 0; k < 30; k++) { const a = await moves(); await step(); expect(await moves() === a + 1 && await count(), 'move ' + k); }
  const mid = await snap(); await page.reload(); await page.waitForTimeout(400); expect(await snap() === mid, 'the game is kept'); for (let k = 0; k < 30; k++) await page.click('#btn-undo'); expect(await moves() === 0, 'back to the start');
  await page.click('#btn-hint'); expect(await page.evaluate(() => !!window.__gameTest.hint()) && (await page.$$('#felt .hint')).length > 0, 'hint shown');
  await page.evaluate(() => { const T = window.__gameTest, E = window.SolitaireEngine, G = T.G(), g = E.copy(T.g()), l = [], way = T.way().slice(); while (!E.clear(g)) { const m = way.shift(); E.play(g, m); l.push(m.k ? 'd' : m.from + '.' + (m.i || 0) + '.' + m.to); } T.start('free', Object.assign({}, G, { m: l })); }); expect(await page.isVisible('#btn-end'), 'offers to finish');
  await page.click('#btn-end'); await page.waitForSelector('#done:not([hidden])', { timeout: 20000 }); expect(await page.evaluate(() => window.SolitaireEngine.won(window.__gameTest.g())) && (await text('#wins')).includes('1'), 'won and counted');

  await page.click('#btn-again'); expect(await moves() === 0 && !await page.isVisible('#done'), 'a new game'); await page.click('#btn-new'); await page.click('#new-3'); await page.click('#stock'); expect(await page.evaluate(() => window.__gameTest.g().w.length === 3), 'three cards turned'); expect((await text('#where')) === t('turn3'), 'says so');
  /* wrong drags change nothing */
  const was = await snap(), box = await (await page.$('#felt')).boundingBox(); await page.waitForTimeout(200); const c = await page.evaluate(() => { const E = window.SolitaireEngine, g = window.__gameTest.g(); for (let i = 0; i < 7; i++) for (let q = 0; q < 7; q++) if (q !== i && Math.abs(q - i) > 1 && [q - 1, q, q + 1].every((k) => k < 0 || k > 6 || k === i || !E.legal(g, { from: 't' + i, i: 0, to: 't' + k }))) return [g.t[i].u[0], q]; return null; });
  if (c) { const r = await (await page.$('.sc[data-c="' + c[0] + '"]')).boundingBox(); await page.mouse.move(r.x + r.width / 2, r.y + 10); await page.mouse.down(); await page.mouse.move(box.x + box.width / 7 * (c[1] + .5), r.y + r.height, { steps: 4 }); await page.mouse.up(); expect(await snap() === was, 'a wrong place is refused'); }
  await page.click('#btn-daily'); expect((await text('#where')) === t('daily') && await count(), 'daily puzzle'); const d = await snap(); await page.click('#btn-daily'); expect(await snap() === was, 'my own game is still there'); await page.click('#btn-daily'); expect(await snap() === d, 'the same puzzle all day');
  /* a game that cannot be won says so */
  const dead = await page.evaluate(() => { const E = window.SolitaireEngine; for (let s = 1; s < 400; s++) if (E.solve(E.deal(s, 3), 3000) === false) return s; return 0; }); expect(dead > 0, 'found a dead deal'); await page.evaluate((s) => window.__gameTest.start('free', { key: 'free', seed: s, n: 3, m: [], won: 0 }), dead); await page.click('#btn-hint'); expect((await text('#msg')) === t('lost'), 'tells that it cannot be won');
};
