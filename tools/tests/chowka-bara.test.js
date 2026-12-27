/* Interaction test for Chowka Bara (run by tools/verify.js in en and hi).
   Uses the hook window.__gameTest (setThrows / fast / load / state) to make the game deterministic.
   Covers: a throw brings a pawn in, a cut (one more throw, the inner ring opens), going round again without a cut, no cutting on an X square,
   the exact number for the middle, the end, "only 4 or 8" as a house rule, a computer turn, the game after a reload,
   and what shared/table.js needs for separate phones (window.EDU_TABLE_GAME). */
module.exports = async function ({ page, expect, t }) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => window.__gameTest.fast(true));
  const st = () => page.evaluate(() => window.__gameTest.state());
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 10000 });
  const throwIt = async list => { await page.evaluate(a => window.__gameTest.setThrows(a), list); await page.click('#rollBtn'); };
  /* a position: Red (seat 0) against Yellow (seat 1), Red to throw */
  const load = (red, yellow, cut) => page.evaluate(([r, y, c]) => {
    const s = window.__gameTest.state();
    s.players[0].pawns = r; s.players[1].pawns = y; s.players[0].cut = !!c; s.players[1].cut = false; s.players.forEach(p => { p.place = 0; });
    s.places = []; s.turn = 0; s.phase = 'throw'; s.run = 0; s.moves = [];
    return window.__gameTest.load(s);
  }, [red, yellow, cut]);

  // 0) a game is ready at once: Red (person) against Yellow (computer)
  let s = await st();
  expect(s.players.length === 2 && s.players[1].type === 'cpu' && s.turn === 0 && s.rules.pawns === 4, 'default: Red person against Yellow computer, 4 pawns, Red to throw');
  expect((await page.$$('#pawnLayer .pw')).length === 8, 'the board shows 8 pawns');
  expect((await page.$$('#ways .cb-way svg')).length === 16, 'the picture of the 16 ways is complete');

  // 1) new game, 2 people
  await page.click('#newBtn');
  await page.click('#presets [data-preset="2"]');
  await page.fill('#name-0', 'Asha <b>');
  await page.click('#startBtn');
  s = await st();
  expect(s.players.every(p => p.type === 'human') && s.players[0].name === 'Asha <b>', 'two people, names saved');
  expect((await page.textContent('#msgMain')).includes('Asha <b>'), 'the name is shown as it was typed');

  // 2) any throw brings a pawn in (moves by itself: only one distinct move)
  await throwIt([3]);
  await until(() => window.__gameTest.state().turn === 1);
  s = await st();
  expect(s.players[0].pawns.filter(p => p === 3).length === 1, 'a 3 brings a pawn in, 3 steps from its X square');
  expect((await page.$$('#shells .open')).length === 3 && (await page.textContent('#log li')).includes('Asha'), 'three shells are open, the log tells it');

  // 3) a cut: Red on 2, a yellow pawn 3 squares ahead
  await page.click('#autoBtn');
  expect(await page.getAttribute('#autoBtn', 'aria-pressed') === 'false', 'moving by itself is switched off');
  await load([2, -1, -1, -1], [13, -1, -1, -1]);
  expect((await page.textContent('#pl-0')).includes(t('in_no')), 'the inner ring is still closed for Red');
  await throwIt([3]);
  await until(() => window.__gameTest.state().phase === 'move');
  expect((await page.$$('#picks .cb-pick')).length === 2 && (await page.$$('#hlLayer .dest.cut')).length === 1, 'two moves to choose from, one of them cuts');
  expect((await page.getAttribute('#pick-0', 'aria-label')).includes(t('pick_cut', { victim: t('color_2') })), 'the button says what the move does');
  await page.click('#pick-0');
  await until(() => window.__gameTest.state().players[1].pawns[0] === -1);
  s = await st();
  expect(s.players[0].pawns[0] === 5 && s.players[0].cut === true, 'the yellow pawn is cut, the inner ring opens');
  expect(s.turn === 0 && s.phase === 'throw' && !(await page.isDisabled('#rollBtn')), 'a cut gives another throw');
  expect((await page.textContent('#msgSub')).includes(t('ev_again')) && (await page.textContent('#pl-0')).includes(t('in_yes')), 'the page says so');

  // 4) without a cut the pawn goes round the outer ring again
  await load([15, 24, 24, 24], [-1, -1, -1, -1]);
  await throwIt([1]);
  await until(() => window.__gameTest.state().phase === 'move'); await page.click('#pick-0');
  await until(() => window.__gameTest.state().turn === 1);
  s = await st();
  expect(s.players[0].pawns[0] === 0, 'closed: the pawn is on its X square again');
  await load([15, 24, 24, 24], [-1, -1, -1, -1], true);
  await throwIt([1]);
  await until(() => window.__gameTest.state().phase === 'move'); await page.keyboard.press('1');
  await until(() => window.__gameTest.state().turn === 1);
  s = await st();
  expect(s.players[0].pawns[0] === 16, 'open: the pawn goes into the inner ring (with the key 1)');

  // 5) no cutting on an X square
  await load([1, 24, 24, 24], [12, -1, -1, -1]);
  await throwIt([3]);
  await until(() => window.__gameTest.state().phase === 'move'); await page.click('#pick-0');
  await until(() => window.__gameTest.state().turn === 1);
  s = await st();
  expect(s.players[0].pawns[0] === 4 && s.players[1].pawns[0] === 12, 'X square: both pawns stay');

  // 6) 4 and 8 give another throw, the third one in a row ends the turn
  await load([0, 24, 24, 24], [-1, -1, -1, -1], true);
  await page.evaluate(() => window.__gameTest.setThrows([4, 8, 4]));
  for (const p of [4, 12]) { await page.click('#rollBtn'); await until(() => window.__gameTest.state().phase === 'move'); await page.click('#pick-0'); await until(x => window.__gameTest.state().players[0].pawns[0] === x, p); }
  expect((await st()).turn === 0, 'two times: Red still throws');
  await page.click('#rollBtn'); await until(() => window.__gameTest.state().turn === 1);
  s = await st();
  expect(s.players[0].pawns[0] === 12, 'the third one is lost');

  // 7) house rule "only 4 or 8": the own small question first, then the new game
  await page.click('#newBtn');
  expect(await page.isVisible('#askYes') && !(await page.isVisible('#startBtn')), 'a game is on: the page asks first');
  await page.click('#askYes');
  await page.selectOption('#rule-enter', '48'); await page.selectOption('#rule-pawns', '2');
  await page.click('#startBtn');
  await throwIt([2]);
  await until(() => window.__gameTest.state().turn === 1);
  s = await st();
  expect(s.rules.enter === '48' && s.players[0].pawns.join() === '-1,-1', 'a 2 brings nobody in');
  await throwIt([8]);
  await until(() => window.__gameTest.state().phase === 'move'); await page.click('#picks .cb-pick');
  await until(() => window.__gameTest.state().phase === 'throw');
  s = await st();
  expect(s.players[1].pawns.indexOf(0) >= 0 && s.turn === 1, 'an 8 puts a pawn on its X square and gives another throw');

  // 8) the middle needs the exact number; the end shows the results
  await page.click('#newBtn'); await page.click('#askYes'); await page.click('#usualRules'); await page.click('#startBtn');
  await load([22, 24, 24, 24], [3, -1, -1, -1], true);
  await throwIt([3]);
  await until(() => window.__gameTest.state().turn === 1);
  expect((await st()).players[0].pawns[0] === 22, 'one too many: the pawn stays');
  await load([22, 24, 24, 24], [3, -1, -1, -1], true);
  await throwIt([2]);
  await until(() => window.__gameTest.state().phase === 'move'); await page.click('#pick-0');
  await page.waitForSelector('#resWin', { state: 'visible' });
  s = await st();
  expect(s.phase === 'over' && s.places.join() === '0,1' && (await page.textContent('#resWin')).includes('Asha <b>'), 'the results name the winner');
  await page.click('#resX');

  // 9) the computer plays by itself
  await page.click('#autoBtn');
  await page.click('#newBtn'); await page.click('#presets [data-preset="cpu"]'); await page.click('#startBtn');
  await throwIt([3, 4, 2]);
  await until(() => { const g = window.__gameTest.state(); return g.turn === 0 && g.stats.reduce((a, b) => a + b, 0) === 3; });
  s = await st();
  expect(s.players[1].type === 'cpu' && s.players[1].pawns.filter(p => p >= 0).reduce((a, b) => a + b, 0) === 6, 'the computer threw 4 and 2 and moved 6 steps');
  expect((await page.$$('#log li')).length >= 3, 'the list of moves tells it');

  // 10) saved on the device
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(400);
  const again = await st();
  expect(again.players[1].pawns.join() === s.players[1].pawns.join() && again.turn === 0, 'the game goes on after opening the page again');

  // 11) separate phones: what shared/table.js needs
  const r = await page.evaluate(async () => {
    const G = window.EDU_TABLE_GAME, E = window.ChowkaEngine, out = {}, J = x => JSON.stringify(x), own = localStorage.getItem('edu.chowka-bara.game');
    const wait = f => new Promise((ok, no) => { const t0 = Date.now(); (function look() { if (f()) return ok(); if (Date.now() - t0 > 8000) return no(new Error('waited too long: ' + f)); setTimeout(look, 10); })(); });
    const dice = d => () => { d = (d * 1103515245 + 12345) % 2147483648; return d / 2147483648; };
    window.__gameTest.fast(true);
    const seen = []; let before, no = 7;
    G.rnd = dice(no); G.onTurn = (acts, S) => { seen.push({ acts, S, before, ok: J(G.check(before, acts, dice(no))) === J(S), plain: J(G.check(before, acts)) === J(S), same: J(G.state()) === J(S) }); before = S; no += 13; G.rnd = dice(no); };
    G.start([{ name: 'Meera', kind: 'me' }, { name: 'Computer', kind: 'cpu' }, { name: 'Ravi', kind: 'away' }]); before = G.state();
    document.body.classList.add('table-on'); out.hidden = getComputedStyle(document.querySelector('#newBtn')).display === 'none'; document.body.classList.remove('table-on');
    out.names = document.querySelector('#players').textContent.includes('Ravi'); out.plain = !/Meera|human|away/.test(J(before)) && J(before).length < 3000;
    const click = () => { const p = document.querySelector('#picks .cb-pick'), b = document.querySelector('#rollBtn'); if (p) p.click(); else if (!b.disabled) b.click(); };
    let made = 0, refused = 0, quiet = 0;
    for (let round = 0; round < 8; round++) {
      await wait(() => { click(); return G.turn(G.state()) === 2 || G.turn(G.state()) < 0; });
      if (G.turn(G.state()) < 0) break;
      const S0 = J(G.state()); await new Promise(ok => setTimeout(ok, 80)); if (J(G.state()) === S0 && document.querySelector('#rollBtn').disabled) quiet++;
      let s = E.revive(G.state()), acts = [], n = s.turnNo;      /* Ravi's phone */
      while (s.turnNo === n && s.phase !== 'over') { const v = E.valueOf(E.shells(Math.random)); s = E.cast(s, v).state; if (s.phase === 'move') { const m = E.choose(s, 'medium'); acts.push([v, m.t]); s = E.move(s, m.t).state; } else acts.push([v, -1]); }
      for (const bad of [acts.concat([[1, 0]]), [[5, 0]], [], [[1, 9]]]) { let answer = null; G.play(bad, x => { answer = x; }); if (answer === false && J(G.state()) === S0) refused++; }
      const expected = J(G.check(G.state(), acts)); let done = null; const k = seen.length; G.play(acts, x => { done = x; }); await wait(() => done !== null);
      if (done === true && J(E.pack(s)) === expected && (J(G.state()) === expected || seen.length > k)) made++; before = JSON.parse(expected);
    }
    out.made = made; out.refused = refused; out.quiet = quiet; out.turns = seen.length; out.fine = seen.every(x => x.ok && x.plain && x.same);
    const S = G.state(); G.kinds(['away', 'away', 'away']); out.kinds = J(G.state()) === J(S) && document.querySelector('#rollBtn').disabled;
    out.load = G.load(JSON.parse(J(S)), ['away', 'away', 'me']) !== false && J(G.state()) === J(S) && G.load({ v: 9 }, ['me']) === false;
    out.over = G.turn(Object.assign({}, S, { phase: 'over' })) === -1;
    G.rnd = G.onTurn = null; G.leave(); out.own = localStorage.getItem('edu.chowka-bara.game') === own && window.__gameTest.state().players.length === 2;
    return out;
  });
  expect(r.hidden && r.names, 'separate phones: no "New game", the names are shown');
  expect(r.plain, 'the position carries no names and no kinds of players');
  expect(r.turns >= 8 && r.fine, 'every turn of a person and of the computer: check() gives the same position (' + r.turns + ')');
  expect(r.made >= 1 && r.refused === r.made * 4 && r.quiet === r.made, 'the turns of another phone are played, wrong ones refused, nothing moves by itself (' + JSON.stringify(r) + ')');
  expect(r.kinds && r.load && r.over, 'kinds(), load() and turn()');
  expect(r.own, 'back to the own game, untouched');
};
