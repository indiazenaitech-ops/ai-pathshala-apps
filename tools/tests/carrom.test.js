/* Interaction test for Carrom (run by tools/verify.js in en and hi).
   Uses window.__gameTest to set positions and fast-forward shots, plus the real sliders and Strike button. */
module.exports = async function ({ page, expect, log }) {
  await page.waitForFunction(() => window.__gameTest && document.getElementById('cv').width > 0);
  const st = () => page.evaluate(() => __gameTest.state());

  // 0) a fresh match: full rosette, player 1 (white) to break from the bottom
  let s = await st();
  expect(s.onBoard.w === 9 && s.onBoard.b === 9 && s.onBoard.q === 1 && s.turn === 0 && s.colors[0] === 'w' && s.mode === 'pvp',
    'new match: 9 white, 9 black, queen; white breaks: ' + JSON.stringify(s.onBoard));

  // helper: a coin on the straight line from the striker to the top-left pocket, the rest of the board set by "others"
  const setLine = (k, others, extra) => page.evaluate(([k, others, extra]) => {
    __gameTest.setup(Object.assign({ coins: [], turn: 0 }, extra));
    const L = __gameTest.lineToPocket(0, 30);
    __gameTest.setup(Object.assign({ coins: [{ k, x: L.x, y: L.y }].concat(others), turn: 0 }, extra));
    return L.angle;
  }, [k, others, extra || {}]);
  const away = [{ k: 'w', x: 12, y: 0 }, { k: 'b', x: 14, y: -12 }, { k: 'b', x: 16, y: 6 }];

  // 1) straight shot pockets own coin -> same player shoots again
  let ang = await setLine('w', away.concat([{ k: 'q', x: 0, y: 0 }]));
  s = await page.evaluate((a) => __gameTest.shoot(a, 0.62), ang);
  log('straight shot', JSON.stringify(s.last));
  expect(s.last.pocketed.length === 1 && /^w/.test(s.last.pocketed[0]) && s.last.again && s.turn === 0, 'straight shot pockets a white coin and white shoots again');
  expect((await page.getAttribute('#msg', 'data-keys')).includes('own_coin') && (await page.getAttribute('#status', 'data-turn')) === '0', 'message and turn shown on the page');

  // 2) striker into a pocket is a foul: turn passes and one pocketed white comes back to the centre
  await page.evaluate(() => __gameTest.setup({ coins: [{ k: 'w', x: 12, y: 0 }, { k: 'b', x: 14, y: -12 }, { k: 'q', x: 0, y: 0 }], turn: 0 }));
  const before = (await st()).onBoard.w;
  s = await page.evaluate(() => __gameTest.shoot(__gameTest.angleTo(-34.775, -34.775), 0.7));
  log('foul', JSON.stringify(s.last), JSON.stringify(s.onBoard));
  expect(s.last.foul && s.last.pocketed.includes('s') && !s.last.again && s.turn === 1, 'pocketing the striker is a foul and the turn passes to black');
  expect(s.onBoard.w === before + 1, 'one white coin came back to the board: ' + before + ' → ' + s.onBoard.w);
  expect((await page.getAttribute('#msg', 'data-keys')).includes('foul_striker'), 'foul message shown');

  // 3) queen cover: queen in -> shoot again; own coin next shot -> covered
  ang = await setLine('q', away);
  s = await page.evaluate((a) => __gameTest.shoot(a, 0.62), ang);
  expect(s.last.pocketed.includes('q') && s.queen.st === 'pending' && s.turn === 0, 'queen pocketed: white must cover it with the next shot');
  ang = await setLine('w', [{ k: 'b', x: 14, y: -12 }, { k: 'b', x: 16, y: 6 }, { k: 'w', x: 12, y: 0 }], { queen: { st: 'pending', by: 'w' } });
  s = await page.evaluate((a) => __gameTest.shoot(a, 0.62), ang);
  expect(s.queen.st === 'covered' && s.queen.by === 'w' && s.last.msgs.includes('queen_covered'), 'own coin on the next shot covers the queen');
  //    queen in, then a miss -> the queen goes back to the centre and the turn passes
  ang = await setLine('q', away);
  await page.evaluate((a) => __gameTest.shoot(a, 0.62), ang);
  s = await page.evaluate(() => __gameTest.shoot(30, 0.15));
  expect(s.queen.st === 'on' && s.onBoard.q === 1 && s.last.msgs.includes('queen_not_covered') && s.turn === 1, 'uncovered queen returns to the centre, turn passes');

  // 4) the real controls: sliders + Strike button animate a shot and the turn changes
  await page.evaluate(() => __gameTest.setup({ coins: [{ k: 'w', x: 12, y: 0 }, { k: 'b', x: 14, y: -12 }, { k: 'q', x: 0, y: 0 }], turn: 0 }));
  const shots0 = (await st()).shots;
  await page.evaluate(() => {
    const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
    set('pos', 40); set('angle', 20); set('power', 25);
  });
  expect(Math.abs((await st()).striker.x - 0.4 * 21.91) < 0.05, 'position slider moves the striker along the base line');
  await page.click('#strike');
  await page.waitForFunction((n) => __gameTest.state().shots > n && document.getElementById('cv').dataset.phase === 'aim', shots0, { timeout: 20000 });
  s = await st();
  expect(s.shots === shots0 + 1 && s.turn === 1, 'Strike button played one shot; nothing went in, so black is next');

  // 5) last white coin with the queen covered: board over, points = black coins left + queen 3
  ang = await setLine('w', [{ k: 'b', x: 14, y: -12 }, { k: 'b', x: 16, y: 6 }], { queen: { st: 'covered', by: 'w' } });
  s = await page.evaluate((a) => __gameTest.shoot(a, 0.62), ang);
  expect(s.boardOver && s.scores[0] === 5 && s.scores[1] === 0, 'board won by white: 2 coins + queen 3 = 5 points, got ' + s.scores);
  expect(await page.isVisible('#end') && await page.isVisible('#next-board'), 'board result card with "Next board"');
  expect((await page.getAttribute('#pts0', 'data-v')) === '5', 'score bar shows 5');

  // 6) saved between boards: reload keeps the score; next board is broken by player 2 with white
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__gameTest);
  s = await st();
  expect(s.boardOver && s.scores[0] === 5, 'match saved on this device');
  await page.click('#next-board');
  s = await st();
  expect(s.boardNo === 2 && s.turn === 1 && s.colors[1] === 'w' && s.onBoard.w === 9 && !s.boardOver, 'board 2: player 2 breaks with white');

  // 7) a match kept from the time when there were always two players (no n, no seats) goes on
  await page.evaluate(() => { const k = 'edu.carrom.match', m = JSON.parse(localStorage.getItem(k)); ['n', 'seat', 'sides', 'k'].forEach(f => delete m[f]); localStorage.setItem(k, JSON.stringify(m)); });
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__gameTest);
  s = await st();
  expect(s.boardNo === 2 && s.n === 2 && s.turn === 1 && s.scores[0] === 5, 'an older saved match is carried on');

  // 8) four people on one device: two pairs, the turn goes to the right, the board turns for whoever plays
  await page.evaluate(() => { window.confirm = () => true; document.getElementById('mode-n4').click(); const n = document.getElementById('name1'); n.value = 'Meera'; n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('new-match').click(); });
  s = await st();
  expect(s.n === 4 && s.turn === 0 && s.view === 0 && s.onBoard.w === 9, 'a match for four begins: ' + JSON.stringify([s.n, s.turn, s.view]));
  const pl0 = await page.textContent('#pl0'), p3 = await page.evaluate(() => EDU.t('player_n', { n: '3' }));
  expect(pl0.includes('Meera') && pl0.includes(p3), 'players 1 and 3 share the white side: ' + pl0.trim().replace(/\s+/g, ' '));
  const order = [];
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => __gameTest.setup({ coins: [{ k: 'w', x: 1, y: 0 }, { k: 'b', x: -3, y: 2 }, { k: 'q', x: 0, y: -4 }], turn: __gameTest.state().turn }));
    s = await page.evaluate(() => { const q = document.getElementById('pos'); q.value = 50; q.dispatchEvent(new Event('input', { bubbles: true })); return __gameTest.state(); });
    order.push([s.turn, s.view, Math.round(s.striker.x), Math.round(s.striker.y)].join());
    await page.evaluate(() => __gameTest.shoot(0, 0.05));
  }
  /* "50" on the slider is to the right of whoever plays: each time another place on the board */
  expect(order.join(' ') === '0,0,11,25 1,1,25,-11 2,2,-11,-25 3,3,-25,11 0,0,11,25', 'four sides, one after the other, each to the right: ' + order.join(' '));
  s = await page.evaluate(() => { __gameTest.setup({ coins: [{ k: 'b', x: 1, y: 0 }], turn: 1 }); const L = __gameTest.lineToPocket(0, 30); __gameTest.setup({ coins: [{ k: 'b', x: L.x, y: L.y }, { k: 'b', x: 10, y: 10 }, { k: 'w', x: 12, y: 0 }], turn: 1 }); return __gameTest.shoot(L.angle, 0.62); });
  expect(s.last.pocketed.join().startsWith('b') && s.turn === 1, 'from the right-hand side black goes into the pocket aimed at, and plays on: ' + JSON.stringify(s.last));
  await page.evaluate(() => { const t = document.getElementById('turn-board'); t.checked = false; t.dispatchEvent(new Event('change', { bubbles: true })); });
  expect((await st()).view === 0, 'the board can stand still');
  await page.evaluate(() => { const t = document.getElementById('turn-board'); t.checked = true; t.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__gameTest); s = await st();
  expect(s.n === 4 && s.turn === 1 && s.view === 1, 'the match for four is kept as well');

  // 9) three people: player 1 alone against two, every second turn
  await page.evaluate(() => { window.confirm = () => true; document.getElementById('mode-n3').click(); document.getElementById('new-match').click(); });
  const names = [];
  for (let i = 0; i < 4; i++) {
    names.push(await page.textContent('#status'));
    await page.evaluate(() => { const t = __gameTest.state().turn; __gameTest.setup({ coins: [{ k: 'w', x: 1, y: 0 }, { k: 'b', x: -3, y: 2 }, { k: 'q', x: 0, y: -4 }], turn: t }); __gameTest.shoot(0, 0.05); });
  }
  const who = await page.evaluate(l => l.map(t => ['Meera', EDU.t('player_n', { n: '2' }), EDU.t('player_n', { n: '3' })].findIndex(n => t.includes(n)) + 1).join(), names);
  expect(who === '1,2,1,3', 'player 1 has every second turn: ' + who);

  // 10) back to two people: nothing turns by itself
  await page.evaluate(() => { document.getElementById('mode-pvp').click(); document.getElementById('new-match').click(); const t = document.getElementById('turn-board'); t.checked = false; t.dispatchEvent(new Event('change', { bubbles: true })); __gameTest.setup({ coins: [{ k: 'w', x: 1, y: 0 }], turn: 1 }); });
  s = await st(); expect(s.n === 2 && s.view === 0 && s.striker.y < 0, 'two people: the board stands still, player 2 plays from the top');
  // 11) "(bottom)" and "(top)" stand at the names only while the board stands still
  const lbl = () => page.evaluate(() => [document.getElementById('name1-l').textContent === EDU.t('name1'), document.getElementById('name1-l').textContent === EDU.t('name_n', { n: '1' })].join());
  expect(await lbl() === 'true,false', 'the board stands still: bottom and top'); await page.evaluate(() => { const t = document.getElementById('turn-board'); t.checked = true; t.dispatchEvent(new Event('change', { bubbles: true })); });
  expect(await lbl() === 'false,true', 'the board turns: only the number'); await page.evaluate(() => { const t = document.getElementById('turn-board'); t.checked = false; t.dispatchEvent(new Event('change', { bubbles: true })); });

  // 12) the card at the end of a board stays inside a small board, with its button in sight, also with long words (Tamil, Malayalam) and sideways
  const was = page.viewportSize();
  for (const [w, h, l] of [[360, 640, 'ta'], [360, 640, 'ml'], [640, 300, 'ta']]) {
    await page.setViewportSize({ width: w, height: h }); await page.evaluate(l => { EDU.setLang(l); document.getElementById('mode-n4').click(); document.getElementById('new-match').click(); }, l); await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const t = __gameTest.state().colors[0] === 'w' ? 0 : 1; __gameTest.setup({ coins: [], turn: t }); const q = __gameTest.lineToPocket(0, 30);
      __gameTest.setup({ coins: [{ k: 'w', x: q.x, y: q.y }, { k: 'b', x: 10, y: 0 }, { k: 'b', x: 14, y: 6 }], turn: t, queen: { st: 'covered', by: 'w' } }); __gameTest.shoot(q.angle, 0.62);
      const c = document.getElementById('stage').getBoundingClientRect(), b = document.getElementById('next-board').getBoundingClientRect(); return { over: __gameTest.state().boardOver, top: Math.round(b.top - c.top), left: Math.round(c.bottom - b.bottom), high: Math.round(b.height) };
    });
    expect(r.over && r.top >= 0 && r.left >= 0 && r.high >= 40, 'the button for the next board is in sight: ' + w + ' ' + l + ' ' + JSON.stringify(r));
  }
  await page.setViewportSize(was); await page.evaluate(() => EDU.setLang('en'));
};
