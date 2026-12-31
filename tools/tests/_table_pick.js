/* Games in which the host chooses before the start what is played and how big (pick, choice, told in shared/table.js): pen-paper-games, indian-board-games, memory-match.
 * Started by _table.check.js:  node tools/tests/_table.check.js --only pen-paper-games
 * Meera is the host (laptop), Asha (Hindi), Ravi (Urdu) and Zoya (Tamil) have the link (phones), all in tabs of one browser (Demo mode). Every game is played to its end by the buttons and
 * fields on the page, by chance; in between a page is opened again, a phone sleeps, the connection is lost, a turn is sent twice, by the wrong person or against the rules. SEED=5 = other games. */
'use strict';
const fs = require('fs'), path = require('path');
const G = {
  'pen-paper-games': {
    key: 'state', board: '#stage', max: 2, hidden: ['#tabs', '#mode', '#new-game', '#give-up', '#reset-score', '#opts', '#tb-open'],
    /* an own game of Tic-Tac-Toe for two, two moves old */
    own: async p => { await p.evaluate(() => document.querySelector('[data-mode="two"]').click()); await p.click('[data-cell="4"]'); await p.click('[data-cell="0"]'); }, more: async p => p.click('[data-cell="8"]'), mine: s => { const g = JSON.parse(s).games.ttt; return g.mode === 'two' && g.board.filter(Boolean).length; },
    play: () => { const q = s => [...document.querySelectorAll(s)], l = q('#ttt-board button:not(:disabled):not([aria-disabled])').concat(q('#c4-cols button:not(:disabled)'), q('#dots-svg .hit:not([aria-disabled])')); if (!l.length) return false; l[Math.floor(RND() * l.length)].dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; },
    /* first a game that always lasts 40 lines: the pages opened again, the lost connection and the rest need the time (and so does the third one, where the computer helps out) */
    games: [{ '#tb-game': 'dots', '#tb-size': '4' }, { '#tb-game': 'c4' }, { '#tb-game': 'dots', '#tb-size': '3' }, { '#tb-game': 'ttt', '#tb-size': '5' }, { '#tb-game': 'ttt', '#tb-size': '3' }],
    first: { g: 'ttt', size: 3 },
    /* turns that are not allowed in the position S */
    bad: S => S.g === 'ttt' ? [[], [S.board.findIndex(Boolean)], [25], [-1], [1.5], ['3'], [null], [[0]], S.board.map((v, i) => v ? -1 : i).filter(i => i >= 0).slice(0, 2), { 0: 1 }] : (free => {
      const one = free.find(i => EDU_TABLE_GAME.check(S, [i]));      /* a line that closes no box: a whole turn, so a second one must not follow */
      return [[], [S.lines.findIndex(Boolean)], [S.lines.length], [-1], [1.5], ['3'], [null], [[0]], [one, free.find(i => i !== one)], [one, one], { 0: 1 }];
    })(S.lines.map((v, i) => v ? -1 : i).filter(i => i >= 0)),
    /* the rules alone, from the page: what check() and load() refuse */
    rules: () => {
      const T = EDU_TABLE_GAME, o = {}, go = (S, l) => l.reduce((s, a) => s && T.check(s, [].concat(a)), S), start = c => { localStorage.setItem('edu.pen-paper-games.tbPick', JSON.stringify(c)); document.querySelector('#tb-open').click(); };
      const E = (g, n, extra) => Object.assign({ g, size: n, board: [], line: null, blocked: false, last: -1, turn: 1, over: false, winner: 0, moves: 0 }, extra), t3 = E('ttt', 3, { board: Array(9).fill(0) });
      const w = go(t3, [0, 3, 1, 4, 2]); o.win = w && w.over && w.winner === 1 && T.turn(w) === -1; o.after = w && T.check(w, [5]); o.pass = T.check(t3, []); o.two = T.check(t3, [0, 1]);
      const n = 3, d = { g: 'dots', size: 3, lines: Array(24).fill(0), boxes: Array(9).fill(0), last: -1, pts: { 1: 0, 2: 0 }, again: false, turn: 1, over: false, winner: 0, moves: 0 }, q = PPG.dots.geom(n, n), box = l => { const r = Math.floor(0), h = [0, 3], v = [q.H, q.H + 1]; return h.concat(v); }, b = box();
      let s = go(d, [b[0], b[1], b[2]]); o.half = T.check(s, [b[3]]); s = T.check(s, [b[3], 11]); o.again = s && s.pts[2] === 1 && s.turn === 1 && s.moves === 5;
      o.broken = [null, {}, { g: 'bulls' }, E('ttt', 7), E('ttt', 3, { board: Array(16).fill(0) }), E('ttt', 3, { board: 5 }), Object.assign({}, d, { lines: 'x' })].filter(v => { try { return T.check(v, [0]); } catch (e) { return 'error ' + e.message; } }).length;
      /* what no page may send, for the two games with one move per turn */
      const c4 = E('c4', 0, { board: Array(42).fill(0) }), full = go(c4, [3, 3, 3, 3, 3, 3]), odd = [[], [-1], [1.5], ['3'], [null], [[0]], [true], [0, 1], { 0: 1 }, null, 'x', 3];
      o.c4 = !!T.check(c4, [3]) && !!full && !T.check(full, [3]) && !!T.check(full, [2]) && !T.check(c4, [7]); o.wrong = odd.concat([[9]]).filter(a => T.check(t3, a)).length + odd.filter(a => T.check(c4, a)).length + (T.check(go(t3, [4]), [4]) ? 1 : 0);
      o.told = [T.told({ g: 'dots', size: 4 }), T.told({ g: 'c4', size: 0 }), T.told({ g: 'bulls', size: 4 }), T.told({ g: 'ttt', size: 99 }), T.told({})]; return o;
    },
    ruled: (C, o) => { C(o.win && !o.after && !o.pass && !o.two, 'three in a row ends the game, no pass, no two moves ' + JSON.stringify(o)); C(!o.half && o.again, 'a closed box plays again: only the whole turn counts'); C(!o.broken, 'broken positions are refused'); C(o.c4, 'a full column takes nothing more'); C(o.wrong === 0, 'turns that are none are refused ' + o.wrong); C(o.told.join('|') === 'Dots and Boxes · 4 × 4|Four in a Row|||' || /^Dots and Boxes · 4 × 4\|Four in a Row\|\|Tic-Tac-Toe\|$/.test(o.told.join('|')), 'the choice in words: ' + o.told.join('|')); },
    also: async (C, h) => { await h.click('#tab-bulls'); C(await h.isHidden('#tb-open') && await h.isHidden('#tbDoor'), 'Bulls and Cows offers no room'); await h.click('#tab-ttt'); C(await h.waitForSelector('#tb-open', { state: 'visible' }).then(() => true, () => false), 'the other games do'); }
  },
  'indian-board-games': {
    key: 'g_nav', board: '#board', max: 2, hidden: ['#tabs', '#newGame', '#undo', '#hint', '[data-set]', '#playAgain', '#tb-open'],
    /* an own game of Navakankari for two, two pieces placed */
    own: async p => { await p.click('#tab-nav'); await p.evaluate(() => { const b = document.querySelector('[data-set="mode"][data-val="2p"]'); b.click(); }); await p.locator('[data-pt="4"]').click({ force: true }); await p.locator('[data-pt="10"]').click({ force: true }); }, more: async p => p.locator('[data-pt="0"]').click({ force: true }), mine: s => { const g = JSON.parse(s); return g.set.mode === '2p' && g.hist.length; },
    /* touches the points one after the other as a person would: a piece, a place for it, a piece to take away */
    play: () => {
      const T = EDU_TABLE_GAME, S = T.state(), n = document.querySelector('#nextRound'), tap = i => document.querySelector('#board [data-pt="' + i + '"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); if (!S || S.res) return false; if (n) { n.click(); return true; }
      const E = S.g === 'apl' ? IBG.hunt : S.g === 'pal' ? IBG.pal : IBG.morris, l = E.moves(S.s), m = l[Math.floor(RND() * l.length)], was = JSON.stringify(S), html = document.querySelector('#board').innerHTML; if (m === undefined) return false;
      if (S.g === 'pal') tap(m); else { if (m.from >= 0) tap(m.from); if (m.from >= 0 && !document.querySelector('#board .selr')) return false; tap(m.to); if (S.g === 'nav' && m.rem >= 0) tap(m.rem); }
      return JSON.stringify(T.state()) !== was;
    },
    games: [{ '#tb-game': 'nav', '#tb-fly': 'off' }, { '#tb-game': 'pal', '#tb-seeds': '6', '#tb-pasu': 'off', '#tb-rounds': '3' }, { '#tb-game': 'apl', '#tb-board': 'bagh' }, { '#tb-game': 'apl', '#tb-board': 'apl', '#tb-target': '5' }, { '#tb-game': 'pal', '#tb-seeds': '5', '#tb-pasu': 'on', '#tb-rounds': '1' }, { '#tb-game': 'nav', '#tb-fly': 'on' }],
    first: { g: 'nav', fly: 'on' },
    shape: c => { const s = EDU_TABLE_GAME.state(), t = s.s; return s.g === c['#tb-game'] && (s.g === 'nav' ? t.fly === (c['#tb-fly'] === 'on') : s.g === 'pal' ? t.S === +c['#tb-seeds'] && t.pasu === (c['#tb-pasu'] === 'on') && t.rounds === +c['#tb-rounds'] : t.v === c['#tb-board'] && t.target === 5); },
    bad: S => [[], [-1, S.s.b.findIndex(Boolean), -1], [-1, 24, -1], [-1, -1, -1], [0, 1], [-1, S.s.b.findIndex(v => !v), 99], ['next'], [null, null, null], [[-1, 0, -1]], ['-1', '0', '-1'], { 0: -1 }],
    rules: () => {
      const T = EDU_TABLE_GAME, o = {}, st = (g, s) => ({ g, s: JSON.parse(JSON.stringify(s)), keys: [], res: null }), M = IBG.morris, P = IBG.pal, H = IBG.hunt, rnd = (n => () => (n = (n * 48271) % 2147483647) / 2147483647)(77), run = (S, max) => { let k = 0, big = 0; for (; k < max && S && !S.res; k++) { const E = T.turn(S) < 0 ? null : S.g === 'apl' ? H : S.g === 'pal' ? P : M; const l = S.s.roundOver ? ['next'] : E.moves(S.s), m = l[Math.floor(rnd() * l.length)]; S = T.check(S, m === 'next' ? ['next'] : typeof m === 'number' ? [m] : [m.from, m.to, S.g === 'apl' ? m.over : m.rem]); big = Math.max(big, JSON.stringify(S).length); } return { over: !!(S && S.res), why: S && S.res && S.res.reason, big, k }; };
      /* many whole games by the rules alone: they all end, and the position never grows too big for a room */
      const all = []; for (let i = 0; i < 25; i++) all.push(run(st('nav', M.init({ fly: i % 2 === 0 })), 900), run(st('apl', H.init(i % 2 ? 'bagh' : 'apl', { target: 5 })), 900), run(st('pal', P.init({ seeds: 5, pasu: true, rounds: 3 })), 900));
      o.ends = all.every(a => a.over); o.big = Math.max.apply(null, all.map(a => a.big)); o.why = [...new Set(all.map(a => a.why))].sort().join();
      /* the same position three times */
      let S = st('nav', M.init({})); S.s.hand = [0, 0, 0]; [0, 1, 9, 21].forEach(i => { S.s.b[i] = 1; }); [5, 13, 23, 22].forEach(i => { S.s.b[i] = 2; }); S.s.quiet = 4; let n = 0; const loop = [[1, 4, -1], [22, 19, -1], [4, 1, -1], [19, 22, -1]]; while (S && !S.res && n < 40) S = T.check(S, loop[n++ % 4]); o.rep = S && S.res && S.res.reason; o.repN = n;
      /* the next round belongs to the one who begins it; a mill takes a piece away in the same turn */
      const r = P.init({ seeds: 5, rounds: 3 }); r.roundOver = true; r.pits = r.pits.map(() => 0); r.st = [35, 35]; const q = st('pal', r); o.next = T.turn(q); const w = T.check(q, ['next']); o.nextOk = w && T.turn(w) === o.next && w.s.round === 2 && !T.check(q, [0]);
      const m = st('nav', M.init({})); m.s.b[0] = m.s.b[1] = 1; m.s.b[10] = m.s.b[20] = 2; m.s.hand = [0, 7, 7]; o.mill = !T.check(m, [-1, 2, -1]) && !!T.check(m, [-1, 2, 10]) && !T.check(m, [-1, 2, 0]);
      o.broken = [null, {}, { g: 'nav' }, { g: 'x', s: M.init({}), keys: [] }, { g: 'nav', s: Object.assign(M.init({}), { b: [1] }), keys: [], res: null }, { g: 'nav', s: Object.assign(M.init({}), { turn: 3 }), keys: [], res: null }, { g: 'pal', s: M.init({}), keys: [], res: null }].filter(v => { try { return T.check(v, [-1, 0, -1]); } catch (e) { return 'error ' + e.message; } }).length;
      o.told = [T.told({ g: 'apl', board: 'bagh', target: 7 }), T.told({ g: 'apl', board: 'apl', target: 15 }), T.told({ g: 'pal', seeds: 6, pasu: 'off', rounds: 1 }), T.told({ g: 'nav', fly: 'on' }), T.told({ g: 'x' }), T.told(null)]; return o;
    },
    ruled: (C, o) => { C(o.ends && o.big < 12000, 'whole games by the rules alone all end, and stay small: ' + JSON.stringify([o.ends, o.big, o.why])); C(o.rep === 'rep', 'the same position three times is a draw ' + o.rep + ' after ' + o.repN); C(o.next === 1 && o.nextOk, 'the next round is begun by the other one ' + o.next); C(o.mill, 'three in a line: a piece must be taken, and the right one'); C(!o.broken, 'broken positions are refused'); C(o.told.join('|') === "Bagh-Chal · 5×5|Aadu Puli · 23 points · Tigers win after capturing: All 15|Pallanguzhi · Seeds in each pit: 6 · Pasu rule (4 seeds): Off · One round|Navakankari · Flying with 3 pieces: On||", 'the choice in words: ' + o.told.join('|')); }
  },
  'memory-match': {
    key: 'game', board: '#board', max: 4, hidden: ['#deck', '#size', '#modeSeg', '#playersBox', '#printBtn', '#newGame', '#againBtn', '#changeBtn', '#bestCard', '#tb-open'],
    /* an own game for two people, two cards turned */
    own: async p => { await p.evaluate(() => { document.querySelector('[data-mode="players"]').click(); }); const l = await p.evaluate(() => { const c = __gameTest.state().pairs; return [0, c.findIndex((v, i) => i && v !== c[0])]; }); for (const i of l) await p.click('.mm-card[data-i="' + i + '"]'); await p.waitForFunction(() => __gameTest.state().st.every(v => !v), null, { timeout: 5000 }); },
    more: async p => p.click('.mm-card[data-i="3"]'), mine: s => { const g = JSON.parse(s); return g.mode === 'players' && 2 * g.moves + g.up.length; },
    /* a person who often remembers (not in the first game, which must last long enough: calm): in this check all tabs are one browser, so the deck of the host's page can be read here (on real phones it cannot) */
    play: () => {
      const S = EDU_TABLE_GAME.state(), l = [...document.querySelectorAll('#board .mm-card:not(.up):not(.done):not(.ask)')].map(b => +b.dataset.i), D = JSON.parse(localStorage.getItem('edu.memory-match.tbDeck')); if (!S || S.done || !l.length) return false;
      let i = l[Math.floor(RND() * l.length)]; if (S.up.length && D && D.id === S.id && !localStorage.getItem('calm') && RND() < 0.6) i = l.find(k => D.cards[k].p === D.cards[S.up[0]].p); document.querySelector('.mm-card[data-i="' + i + '"]').click(); return JSON.stringify(EDU_TABLE_GAME.state()) !== JSON.stringify(S);
    },
    games: [{ '#tb-deck': 'letters', '#tb-size': '4x5' }, { '#tb-deck': 'maths', '#tb-size': '4x4' }, { '#tb-deck': 'words', '#tb-size': '6x6' }, { '#tb-deck': 'fruits', '#tb-size': '2x3' }, { '#tb-deck': 'shapes', '#tb-size': '3x4' }],
    first: { deck: 'fruits', size: '3x4' },
    shape: c => { const s = EDU_TABLE_GAME.state(), n = eval(c['#tb-size'].replace('x', '*')); return s.deck === c['#tb-deck'] && s.size === c['#tb-size'] && s.st.length === n && document.querySelectorAll('.mm-card').length === n && s.f.every(v => v === null); },
    bad: S => [[], [S.st.length], [-1], [1.5], ['3'], [null], [[0]], [true], [0, 1], ['next'], { 0: 1 }].concat(S.st.map((v, i) => v ? [i] : 0).filter(Boolean).slice(0, 1)),
    rules: () => {
      const T = EDU_TABLE_GAME, o = {}, keep = localStorage.getItem('edu.memory-match.tbDeck'), items = [4, 7, 9], cards = [[0, 0], [1, 0], [0, 1], [2, 0], [1, 1], [2, 1]].map(c => ({ p: c[0], s: c[1] })), z = v => Array(6).fill(v);
      const S = { v: 1, id: 'test', deck: 'fruits', size: '2x3', np: 3, st: z(0), f: z(null), by: z(-1), up: [], miss: [], pair: [], moves: 0, scores: [0, 0, 0], turn: 0, done: false }, go = (s, l) => l.reduce((s, i) => s && T.check(s, [i]), s);
      const g = T.check(S, [2]); o.guest = g && g.st[2] === 3 && g.f.every(v => v === null) && !T.check(g, [1]);      /* without the deck: only asked for */
      localStorage.setItem('edu.memory-match.tbDeck', JSON.stringify({ id: 'test', items, cards, seen: [] }));
      const one = go(S, [0]), hit = go(S, [0, 2]), miss = go(S, [0, 1]), all = go(S, [0, 1, 0, 2, 1, 4, 3, 5]);
      o.one = one && one.st[0] === 1 && JSON.stringify(one.f[0]) === '[4,0]' && one.f.filter(Boolean).length === 1 && one.turn === 0 && !T.check(one, [0]);
      o.hit = hit && hit.scores[0] === 1 && hit.turn === 0 && hit.by[0] === 0 && hit.st[0] === 2 && !T.check(hit, [2]); o.miss = miss && miss.turn === 1 && miss.st.every(v => v === 0) && miss.f.every(v => v === null) && JSON.stringify(miss.miss) === '[[0,4,0],[1,7,0]]' && miss.moves === 1;
      o.all = all && all.done && T.turn(all) === -1 && all.scores.join() === '0,3,0' && all.moves === 4 && !T.check(all, [0]);
      o.broken = [null, {}, Object.assign({}, S, { size: '9x9' }), Object.assign({}, S, { st: z(1) }), Object.assign({}, S, { f: z([99, 0]), st: z(1) }), Object.assign({}, S, { np: 5 }), Object.assign({}, S, { turn: 3 }), Object.assign({}, S, { deck: 'shapes', size: '6x6' }), Object.assign({}, S, { f: null })].filter(v => { try { return T.check(v, [0]) || T.turn(v) >= 0; } catch (e) { return 'error ' + e.message; } }).length;
      if (keep) localStorage.setItem('edu.memory-match.tbDeck', keep); else localStorage.removeItem('edu.memory-match.tbDeck'); o.told = [T.told({ deck: 'maths', size: '4x4' }), T.told({ deck: 'x', size: '4x4' }), T.told({ deck: 'food' }), T.told(null)]; return o;
    },
    ruled: (C, o) => { C(o.guest, 'a phone without the deck can only ask'); C(o.one, 'one card: only its own face is told'); C(o.hit, 'a pair: a point and one more turn'); C(o.miss, 'no pair: both closed again, the next one is on turn'); C(o.all, 'every pair found: the game is over ' + JSON.stringify(o.all)); C(!o.broken, 'broken positions are refused'); C(/^Easy sums.* · Medium · 4×4\|\|\|$|^[^|]+ · Medium · 4×4\|\|\|$/.test(o.told.join('|')), 'the choice in words: ' + o.told.join('|')); },
    /* the fourth person, the ranking, the deck that stays at home, the pace of the pictures, the computer */
    after: async ({ C, h, a, r, all, who, J, again, choose, begin, toEnd, one, same, pub, shot, until, turnOf, onTurn, sees, wake }) => {
      await again(); const z = await J('Zoya', 'ta'); await z.waitForSelector('#tb-wait', { state: 'visible' }); all.push(z); C(await until(h, () => document.querySelectorAll('#tb-seats li').length === 4), 'four people'); await choose({ '#tb-deck': 'letters', '#tb-size': '5x6' }); await begin('four phones');
      C((await pub()).seats.map(s => s.name).sort().join() === 'Asha,Meera,Ravi,Zoya', 'everybody has a place');
      /* what is under a closed card is nowhere in the room, on nobody's page and not in the messages */
      for (let i = 0; i < 9; i++) await one(); const S = (await pub()).S, D = await h.evaluate(() => JSON.parse(localStorage.getItem('edu.memory-match.tbDeck'))); C(D && D.cards.length === 30, 'the deck is with the host');
      C(S.f.every((f, i) => (f !== null) === (S.st[i] > 0)), 'only open cards have a face'); C(!/"cards"|"items"|"p":/.test(JSON.stringify(await pub())), 'the position does not hold the deck');
      { const room = await a.evaluate(() => Object.keys(localStorage).filter(k => !/tbDeck/.test(k)).map(k => localStorage.getItem(k)).join('\n')); C(!new RegExp('"cards":\\[\\{"p":\\d+,"s":[01]\\}(,\\{"p":\\d+,"s":[01]\\}){29}').test(room), 'nor anything else that is sent'); }
      for (const p of all) { await p.waitForTimeout(450); C(await p.evaluate(() => { const S = EDU_TABLE_GAME.state(); return [...document.querySelectorAll('.mm-card')].every((b, i) => S.st[i] > 0 || !b.querySelector('.mm-face').textContent); }), 'nothing is written on the back of a closed card'); }
      await shot(h, 'four'); await shot(z, 'four-phone-ta', true); await shot(r, 'four-phone-ur', true); C(await z.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'four names fit the phone');
      /* at the usual pace: the missed pair stays in sight for everybody, and the next one has to wait for it */
      for (const p of all) await p.evaluate(() => __gameTest.fast(false)); let w = await onTurn(), P = await pub(); while (P.S.up.length) { await one(); w = await onTurn(); P = await pub(); } C(await same(all) && await until(w.page, () => !document.querySelector('.mm-card.miss')), 'nothing is left in sight from the turn before');
      { const shut = P.S.st.map((v, i) => v ? -1 : i).filter(i => i >= 0), i = shut[0], j = shut.find(k => D.cards[k].p !== D.cards[i].p), tap = (p, k) => p.evaluate(k => document.querySelector('.mm-card[data-i="' + k + '"]').click(), k);
        await tap(w.page, i); C(await until(h, ([k, n]) => JSON.parse(localStorage.getItem(k)).n > n, ['edu.memory-match.tb', w.n]) && await same(all), 'the first card is open everywhere'); for (const p of all) C(await p.evaluate(k => document.querySelector('.mm-card[data-i="' + k + '"]').classList.contains('up'), i), 'in sight'); await w.page.waitForTimeout(30); await tap(w.page, j);
        C(await until(h, ([k, n]) => JSON.parse(localStorage.getItem(k)).n > n, ['edu.memory-match.tb', w.n + 1]) && await same(all), 'the second one too'); const up = await Promise.all(all.map(p => p.evaluate(l => l.every(k => { const b = document.querySelector('.mm-card[data-i="' + k + '"]'); return b.classList.contains('up') && b.classList.contains('miss') && b.querySelector('.mm-face').textContent; }), [i, j]))); C(up.every(Boolean), 'everybody sees the pair that was missed'); await shot(z, 'miss-phone');
        const q = await onTurn(), k = shut.find(x => x !== i && x !== j); C(q.name !== w.name, 'the next one is on turn'); await tap(q.page, k); C(await h.evaluate(k => EDU_TABLE_GAME.state().st[k] === 0, k), 'and waits until it is closed again');
        for (const p of all) C(await until(p, l => l.every(k => !document.querySelector('.mm-card[data-i="' + k + '"]').classList.contains('up')), [i, j], 4000), 'closed again on every phone'); await tap(q.page, k); C(await until(h, k => EDU_TABLE_GAME.state().st[k] > 0, k, 4000), 'then the card turns'); }
      for (const p of all) await p.evaluate(() => __gameTest.fast(true));
      /* somebody leaves the room: the computer plays on with them, and the ranking names all four */
      await z.evaluate(() => EDURoom.leave(EDURoomUI.code())); await z.close();      /* (closed at once: in this one browser the page would open the host's room) */ who.Zoya = null; C(await until(h, ([k]) => JSON.parse(localStorage.getItem(k)).seats.some(s => s.name === 'Zoya' && s.gone), ['edu.memory-match.tb'], 15000), 'the host knows that Zoya has left'); all.pop();
      C(await toEnd() && await same(all), 'the game of four is played to its end'); for (const p of all) C(await until(p, () => document.querySelectorAll('#resRank li').length === 4 && !document.querySelector('#result').hidden && !document.querySelector('#againBtn').offsetParent), 'the ranking of four'); { const P = await pub(), t = await a.evaluate(() => [...document.querySelectorAll('#resRank .nm')].map(e => e.textContent.replace('🏆 ', ''))); C(P.S.scores.reduce((x, y) => x + y) === 15, 'all 15 pairs are counted ' + P.S.scores); const want = P.S.scores.map((s, i) => [s, i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]).map(x => P.seats[x[1]].name); C(t.join() === want.join(), 'in the right order: ' + t + ' / ' + want); } await shot(a, 'rank-phone', true); await shot(h, 'rank');
      /* the host only looks on; the computer fills a place and does not know more than the others */
      await again(); await h.click('#tb-play'); await h.selectOption('#tb-cpus', '1'); await choose({ '#tb-deck': 'animals', '#tb-size': '6x6' }); await h.click('#tb-start'); C(await sees(h) && await same(all), 'two guests and the computer'); const n = (await pub()).seats.map(s => s.name); C(!n.includes('Meera') && n.length === 3, 'without the host: ' + n); C(await toEnd() && await same(all), 'and is played to its end');
      { const won = await h.evaluate(() => { const T = EDU_TABLE_GAME; return T.state().scores; }); C(won.reduce((x, y) => x + y) === 18, 'all pairs are found ' + won); }
    }
  }
};

module.exports = async function (b, slug, { check, ROOT, BASE, TYPE }) {
  const g = G[slug], x = await b.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' }); x.setDefaultTimeout(9000); const errs = [], out = [], C = (c, m) => check(c, slug + ': ' + m), SEED = +(process.env.SEED || 1);
  await x.route('**/*', r => {
    const u = new URL(r.request().url()); if (u.origin !== BASE) { if (!/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) out.push(u.href); return r.abort(); }
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    return fs.existsSync(f) ? r.fulfill({ contentType: TYPE[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  await x.addInitScript(n => { let s = n; for (const c of location.search) s = (s * 31 + c.charCodeAt(0)) % 2147483647;      /* another luck on every page */ window.RND = () => (s = (s * 48271) % 2147483647) / 2147483647; }, SEED * 7919 + 13);
  const quick = p => p.evaluate(() => { if (window.__gameTest && __gameTest.fast) __gameTest.fast(true); });
  const tab = async (hash, l, w) => { const p = await x.newPage(); if (w) await p.setViewportSize({ width: w, height: 844 }); p.on('pageerror', e => errs.push(l + ': ' + e.message)); p.on('dialog', d => d.accept()); await p.goto(BASE + '/apps/' + slug + '/?lang=' + l + (hash || '')); return p; };
  const until = (p, f, a, ms) => p.waitForFunction(f, a, { timeout: ms || 9000 }).then(() => true, () => false), shot = async (p, n, full) => { await p.bringToFront(); await p.waitForTimeout(60); return p.screenshot({ path: path.join(ROOT, 'tools/shots/table-' + slug + '-' + n + '.png'), fullPage: !!full }); };
  const K = 'edu.' + slug + '.tb', text = (p, q) => p.evaluate(s => (document.querySelector(s) || {}).textContent || '', q), own = () => h.evaluate(k => localStorage.getItem(k), 'edu.' + slug + '.' + g.key), pub = () => h.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), K), sees = p => p.waitForSelector(g.board, { state: 'visible' }).then(() => true, () => false);
  const send = (p, k, v) => p.evaluate(([k, v]) => EDURoom.send(EDURoomUI.code(), k, v).then(() => 'ok', e => e.code || e.message), [k, v]), wake = (p, off) => p.evaluate(o => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => o }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (o ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, off);
  const same = async (pages, ms) => { const t = Date.now(); for (;;) { const s = await Promise.all((pages || all).map(p => p.evaluate(() => JSON.stringify(EDU_TABLE_GAME.state())))); if (s.every(z => z === s[0] && z !== 'null')) return true; if (Date.now() - t > (ms || 7000)) { console.log(s.map(z => z.slice(0, 600)).join('\n')); return false; } await h.waitForTimeout(40); } };
  let h, all, who = {};
  const play = p => p.evaluate('(' + g.play + ')()').catch(() => false), onTurn = async () => { const P = await pub(), i = await h.evaluate(S => EDU_TABLE_GAME.turn(S), P.S); return i < 0 ? null : { i, name: P.seats[i].name, page: who[P.seats[i].name], n: P.n }; };
  /* the person on turn plays one turn by the buttons on the page, until the host's page has it */
  const one = async () => { const w = await onTurn(); if (!w) return false; if (!w.page) return until(h, ([k, n]) => JSON.parse(localStorage.getItem(k)).n > n, [K, w.n], 15000); const t = Date.now(); while (Date.now() - t < 9000) { await play(w.page); if ((await pub()).n > w.n) return true; await h.waitForTimeout(15); } console.log('stuck: ' + JSON.stringify(w.name) + ' ' + JSON.stringify(await pub()).slice(0, 900)); return false; };
  const turnOf = async name => { for (let i = 0; i < 400; i++) { const w = await onTurn(); if (!w) return false; if (w.name === name) return (await until(w.page, () => window.EDU_TABLE_GAME.state(), 0)) && await same([h, w.page]); if (!(await one())) return false; } return false; };
  const toEnd = async () => { for (let i = 0; i < 900; i++) { if ((await pub()).ph === 'over') return true; if (!(await one())) return (await pub()).ph === 'over';      /* the computer may have made the last turn in between */ } return false; };
  const choose = async c => { for (const q in c) await h.selectOption(q, c[q]); }, told = p => p.evaluate(o => EDU_TABLE_GAME.told(o), null).catch(() => ''), saysWhat = async p => { const o = (await pub()).o || await h.evaluate(() => EDU_TABLE_GAME.choice()); const w = await p.evaluate(o => EDU_TABLE_GAME.told(o), o); return w.length > 2 && await until(p, w => (document.querySelector('#tb-what') || {}).textContent === w, w); };
  const begin = async (m, press) => { await (press ? press() : h.click('#tb-start')); for (const p of all) C(await sees(p), 'the board on every phone: ' + m); for (const p of all) await quick(p); C(await same(), 'the same position everywhere: ' + m); };
  const again = async () => { await h.click('#tb-again'); C(await until(all[1], () => document.body.classList.contains('table-lobby')), 'back to the waiting room together'); await h.waitForSelector('#tb-start', { state: 'visible' }); };

  /* ---- the own game first: it must be there again afterwards */
  h = await tab('', 'en'); C(await h.waitForSelector('#tb-open', { state: 'visible' }).then(() => true, () => false), 'the button is there'); C(!(await h.evaluate(() => !!window.EDURoom)), 'nothing of the rooms is loaded before it is pressed');
  g.ruled(C, await h.evaluate(g.rules)); await h.evaluate(k => localStorage.removeItem(k), 'edu.' + slug + '.tbPick'); if (g.also) await g.also(C, h);
  await g.own(h); await h.waitForTimeout(260); const mine = await own(); C(g.mine(mine) === 2, 'an own game has begun ' + g.mine(mine));
  await h.click('#tb-open:visible'); C(await h.isHidden(g.board), 'the own game is hidden meanwhile'); await h.waitForSelector('#room-signin'); await h.click('#room-signin'); await h.waitForSelector('#room-open'); await h.fill('#tb-name', 'Meera'); await h.click('#room-open'); await h.waitForSelector('#room-num');
  const code = (await h.textContent('#room-num')).replace(/\D/g, ''); C(/^\d{6}$/.test(code), 'a room code'); C(await h.isDisabled('#tb-start'), 'nobody plays alone'); C(JSON.stringify((await pub()).o || await h.evaluate(() => EDU_TABLE_GAME.choice())) === JSON.stringify(g.first), 'the own game is offered first ' + JSON.stringify((await pub()).o));
  { const y = await h.evaluate(() => ['#room-wa', '#tb-pick', '#tb-count', '#tb-start'].map(q => Math.round(document.querySelector(q).getBoundingClientRect().top))); C(y.every((v, i) => !i || v > y[i - 1]), 'link, choice, who is here, Start: in this order ' + y); }
  const J = async (n, l, late) => { const p = await tab('#room=' + code, l, 390); await p.waitForSelector('#room-name'); if (!late) { C(await until(p, () => /Meera/.test(document.querySelector('#room-invite').textContent)), n + ' reads who invites'); const w = await p.evaluate(o => EDU_TABLE_GAME.told(o), await h.evaluate(() => EDU_TABLE_GAME.choice())); C(await until(p, w => document.body.innerText.includes(w), w), n + ' reads which game it is before a name is typed: ' + w); } await p.fill('#room-name', n); await p.click('#room-join'); who[n] = p; return p; };
  who.Meera = h; const a = await J('Asha', 'hi'); await a.waitForSelector('#tb-wait', { state: 'visible' }); C(await until(h, () => !document.querySelector('#tb-start').disabled), 'two are here: Start goes'); C(await a.isHidden(g.board), 'no board before the start');
  /* the choice changes while others wait */
  for (const c of g.games.slice().reverse()) { await choose(c); C(await saysWhat(a), 'Asha reads the new choice: ' + JSON.stringify(c) + ' ' + await text(a, '#tb-what')); }
  await shot(h, 'lobby'); await h.setViewportSize({ width: 390, height: 844 }); await shot(h, 'lobby-phone', true); C(await h.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'the lobby fits a phone'); await h.setViewportSize({ width: 1280, height: 860 }); await shot(a, 'wait');
  const r = await J('Ravi', 'ur', g.max === 2); await r.waitForSelector('#tb-wait', { state: 'visible' }); all = [h, a, r]; C(await saysWhat(r), 'Ravi reads it in Urdu: ' + await text(r, '#tb-what'));
  C(await until(h, n => document.querySelectorAll('#tb-seats li').length === n, Math.min(3, g.max)), 'who plays'); if (g.max === 2) C(/Ravi/.test(await text(h, '#tb-note')), 'the host reads that Ravi watches');

  /* ---- the first game */
  await h.evaluate(() => localStorage.setItem('calm', 1)); await begin('game 1', async () => {      /* Start pressed twice, as many people do: one game, and the second press is no turn on the board that stands there now */
    const g0 = (await pub()).g, B = h.locator('#tb-start'); await B.scrollIntoViewIfNeeded(); const q = await B.boundingBox(), at = [q.x + q.width / 2, q.y + q.height / 2]; await h.evaluate(() => { window.CL = []; window.addEventListener('click', e => CL.push(e), true); });
    await Promise.all([h.mouse.click(...at), h.mouse.click(...at)]); await h.waitForTimeout(300); const P = await pub(); C(P.g === g0 + 1 && P.ph === 'play' && !P.last && await h.evaluate(() => CL.length === 2 && CL[1].defaultPrevented && !EDU_TABLE_GAME.state().over), 'Start pressed twice starts one game and plays no turn: ' + JSON.stringify([g0, P.g, P.last]));
  }); C((await onTurn()).name === 'Meera', 'the host has the first turn of the first game'); for (const q of g.hidden) C(await h.isHidden(q) && await a.isHidden(q), 'not in a room: ' + q); if (g.max === 2) C(await until(r, () => !!document.querySelector('#tb-watch')), 'Ravi is told that he watches');
  await shot(h, 'host'); await shot(a, 'phone', true); await shot(r, 'phone-ur', true); C(!(await play(a)) && !(await play(r)), 'only the person on turn can play'); C(JSON.stringify((await pub()).S) === JSON.stringify(await h.evaluate(() => EDU_TABLE_GAME.state())), 'and nothing moved');
  for (let i = 0; i < 2 * all.length; i++) C(await one(), 'turn ' + (i + 1)); C(await same(), 'the same after some turns'); C(!errs.length, 'no error so far ' + errs.slice(0, 2));

  /* turns the rules forbid, sent by a page that has been tampered with */
  C(await turnOf('Asha'), 'Asha is on turn');
  for (const v of await a.evaluate('(' + g.bad + ')(' + JSON.stringify((await pub()).S) + ')')) { const P = await pub(), z = await send(a, 't' + P.n, v); if (z !== 'ok') { C(false, 'could not be sent: ' + JSON.stringify(v) + ' ' + z); continue; } if (!(await until(h, ([k, n]) => JSON.parse(localStorage.getItem(k)).n > n, [K, P.n]))) { C(false, 'answered: ' + JSON.stringify(v)); continue; } const Q = await pub(); C(Q.n === P.n + 1 && JSON.stringify(Q.S) === JSON.stringify(P.S) && !Q.last, 'not taken: ' + JSON.stringify(v)); }
  C(await same() && (await onTurn()).name === 'Asha', 'nothing moved, Asha is still on turn'); { const P = await pub(), v = P.S; for (const p of all.slice(2).concat(h)) await send(p, 't' + P.n, [0]); await h.waitForTimeout(400); C((await pub()).n === P.n && JSON.stringify((await pub()).S) === JSON.stringify(v), 'nobody plays for somebody else'); }
  C(await one() && await same(), 'and the real turn is taken');

  /* the same turn sent twice */
  C(await turnOf('Asha'), 'Asha is on turn again'); { const P = await pub(), sent = await a.evaluate(() => { const s = EDURoom.send, l = []; window.SENT = l; EDURoom.send = function (c, k, v) { l.push([k, v]); return s.apply(EDURoom, arguments); }; }); C(await one(), 'Asha plays'); const l = await a.evaluate(() => SENT); C(l.length === 1 && l[0][0] === 't' + P.n, 'one message for one turn: ' + JSON.stringify(l)); const z = await send(a, l[0][0], l[0][1]); C(z === 'permission-denied', 'a second one is refused: ' + z); await h.waitForTimeout(250); C((await pub()).n === P.n + 1 && await same(), 'and the turn is played once'); }

  /* pages opened again, in the middle of a turn and just after one the host's page has not answered */
  C(await turnOf('Asha'), 'Asha is on turn'); await a.reload(); C(await sees(a) && await same(), 'Asha opens the page again: same position'); await quick(a); C(await one() && await same(), 'and plays'); { const S = JSON.stringify((await pub()).S); await h.reload(); C(await sees(h) && await same(), 'the host opens the page again: same position'); await quick(h); C(JSON.stringify((await pub()).S) === S, 'nothing was lost'); } C(await one() && await same(), 'and the game goes on');
  if (await turnOf('Asha')) {
    await h.evaluate(() => { const H = EDURoom.host, s = H.set; EDUTable.wait.lost = 500; window.OFF = 1; H.set = function () { return window.OFF ? Promise.reject({ code: 'unavailable' }) : s.apply(H, arguments); }; }); C(await one(), 'the turn is with the host, whose phone is offline now'); await a.reload(); C(await sees(a), 'opened again before the answer'); await quick(a); await a.waitForTimeout(200); C(!(await play(a)), 'the turn cannot be made twice');
    C(await until(h, () => !!document.querySelector('#tb-lost')), 'the host is told that nothing goes out'); await h.evaluate(() => { window.OFF = 0; }); C(await until(h, () => !document.querySelector('#tb-lost')), 'and it is sent again by itself'); await h.evaluate(() => { EDUTable.wait.lost = 6000; }); C(await same(), 'the same everywhere again');
  }
  /* a turn that cannot be sent is offered again */
  if (await turnOf('Asha')) { await a.evaluate(() => { const s = EDURoom.send; EDURoom.send = () => { EDURoom.send = s; return Promise.reject({ code: 'unavailable' }); }; }); const n = (await pub()).n; for (let i = 0; i < 60 && !(await a.isVisible('#tb-retry')); i++) { await play(a); await a.waitForTimeout(20); } C(await a.isVisible('#tb-retry'), 'not sent: Asha is told'); if (process.env.SHOW) console.log(await text(a, '.tb-say'), await text(a, '#status'), JSON.stringify(await pub())); C((await pub()).n === n, 'nothing arrived'); await shot(a, 'lost'); await a.click('#tb-retry'); C(await until(h, ([k, n]) => JSON.parse(localStorage.getItem(k)).n > n, [K, n]) && await same(), 'sent again'); }
  else C(false, 'the first game was too short for all of this: other SEED');
  /* a phone that sleeps */
  await wake(r, true); for (let i = 0; i < 4; i++) await one(); await wake(r, false); C(await same(), 'who slept for some turns sees the right position');
  await h.evaluate(() => localStorage.removeItem('calm')); C(await toEnd() && await same(), 'the first game is played to its end'); C(await until(a, () => !!document.querySelector('#tb-over')), 'the guests wait for the next one'); await shot(h, 'over'); await shot(a, 'over-phone', true); await a.reload(); C(await sees(a) && await same() && await until(a, () => !!document.querySelector('#tb-over')), 'opened again after the end: the last position'); await quick(a);

  /* ---- the other games */
  for (let i = 1; i < g.games.length; i++) {
    const c = g.games[i], m = 'game ' + (i + 1) + ' ' + Object.values(c).join(' '); await again(); await choose(c); C(await saysWhat(a), 'everybody reads which one is next: ' + await text(a, '#tb-what'));
    await begin(m); if (g.shape) C(await h.evaluate('(' + g.shape + ')(' + JSON.stringify(c) + ')'), 'the board that was chosen: ' + m); if (i === 1) C((await onTurn()).name !== 'Meera', 'somebody else begins');
    if (i === 2) {      /* somebody does not play for a while: the computer helps out, and they come back */
      C(await turnOf('Asha'), 'Asha is on turn'); await h.evaluate(() => { EDUTable.wait.late = 300; }); C(await h.waitForSelector('#tb-late-do').then(() => true, () => false), 'the host is told that Asha has not played for a while'); await h.evaluate(() => { EDUTable.wait.late = 600000; }); const n = (await pub()).n; who.Asha = null; await h.click('#tb-late-do');
      C(await until(h, ([k, n]) => JSON.parse(localStorage.getItem(k)).n > n, [K, n], 15000), 'the computer plays for Asha'); C(await until(a, () => !!document.querySelector('#tb-back')), 'she sees it'); C(await one() && await one(), 'the game goes on'); await wake(h, true); C(await one() && await one(), 'also while the host looks at another page'); await wake(h, false); await shot(a, 'auto', true);
      if ((await pub()).ph === 'play') { await a.click('#tb-back'); C(await until(a, () => !document.querySelector('#tb-back')) && await same(), 'and is back'); } who.Asha = a;
    }
    await shot(h, 'g' + (i + 1)); await shot(a, 'g' + (i + 1) + '-phone', true); C(await toEnd() && await same(), 'played to its end: ' + m); await shot(h, 'g' + (i + 1) + '-over'); C(!errs.length, 'no error in ' + m + ' ' + errs.slice(0, 2));
  }

  /* ---- a third or fourth person, and against the computer alone */
  if (g.after) await g.after({ C, h, a, r, all, who, J, again, choose, begin, toEnd, one, same, pub, shot, until, turnOf, onTurn, saysWhat, text, sees, quick, wake });
  else { await again(); await h.click('#tb-play'); await h.click('#tb-start'); C(await sees(h) && await same(), 'a game of two guests'); const n = (await pub()).seats.map(s => s.name); C(!n.includes('Meera') && n.length === 2, 'without the host: ' + n); C(!(await play(h)), 'the host only looks on'); C(await toEnd() && await same(), 'and is played to its end'); }
  for (const p of all.slice(1)) C(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nothing is wider than the phone');

  /* ---- back to the own game */
  await h.click('#tb-room'); if (await h.isVisible('#tb-stop')) await h.click('#tb-stop'); else { await h.click('#tb-close'); await h.click('#tb-again'); } await h.click('#live-back'); C(await h.isVisible('#tb-open:visible') && await h.isVisible(g.board), 'back to the own game'); C(await own() === mine, 'it is as it was'); await g.more(h); await h.waitForTimeout(260); C(g.mine(await own()) === 3, 'and goes on with the next move ' + g.mine(await own()));
  C(!errs.length, 'no error on any page: ' + errs.slice(0, 3)); C(!out.length, 'nothing went online: ' + out.slice(0, 3)); await x.close();
};
