#!/usr/bin/env node
/* Board games on several phones (shared/table.js) in Demo mode: the host and three people in tabs of one browser, with the real games.
 *   node tools/tests/_table.check.js                 both parts of every game, one after the other      exit code 0 = PASS
 *   node tools/tests/_table.check.js --only ludo     one game (several at once in several windows are fine)
 * A new game: one entry in GAMES. A game that is quite different (two places, no dice) brings its own test: own = a file beside this one, as chess does. Pictures: tools/shots/table-<slug>-*.png */
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright-core'), ROOT = path.resolve(__dirname, '..', '..'), BASE = 'http://127.0.0.1:9';
const TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
/* play: one step of the person on turn, by the buttons on the page (runs in the page) · bad: a turn that is not allowed · end: a position one step before the end, seat 0 on turn */
const GAMES = {
  ludo: {
    play: () => { const b = document.querySelector('#rollBtn'), m = document.querySelector('.tok.can'); if (m) m.dispatchEvent(new MouseEvent('click', { bubbles: true })); else if (b && !b.disabled) b.click(); },
    bad: [[6, 0], [6, 0], [5, 0]],
    end: s => { s.players.forEach((p, i) => { p.tokens = i ? [3 + i, -1, -1, -1] : [56, 56, 56, 55]; p.place = 0; }); s.places = []; s.rules.first = true; s.rules.exact = false; s.turn = 0; s.phase = 'roll'; s.sixes = 0; s.moves = []; return s; },
    calm: s => s, board: '#board'
  },
  'snakes-ladders': {
    play: () => { const b = document.querySelector('#rollBtn'); if (b && !b.disabled) b.click(); },
    bad: [6, 6, 6, 6, 1],
    end: s => { s.pos = s.pos.map((p, i) => i ? 10 + i : 99); s.rules.exact = false; s.turn = 0; s.sixes = 0; s.turnStart = 99; return s; },
    calm: s => { s.pos = s.pos.map((p, i) => i + 1); s.turnStart = s.pos[s.turn]; return s; },      /* a game is short: back to the start, or it is over before the test is */
    board: '#board'
  },
  'chowka-bara': {
    play: () => { const b = document.querySelector('#rollBtn'), m = document.querySelector('#picks .cb-pick'); if (m) m.click(); else if (b && !b.disabled) b.click(); },
    bad: [[8, 0], [8, 0], [8, 0]],
    end: s => { s.players.forEach((p, i) => { p.pawns = i ? [2 + i, -1, -1, -1] : [24, 24, 24, 23]; p.cut = !i; p.place = 0; }); s.places = []; s.rules.first = true; s.rules.exact = false; s.turn = 0; s.phase = 'throw'; s.run = 0; return s; },
    calm: s => s, board: '#board'
  },
  chess: { own: './_table_chess.js', board: '#play-board', ready: '#type-btn' },
  carrom: { own: './_table_carrom.js', board: '#cv', ready: '#strike' },
  'pen-paper-games': { own: './_table_pick.js', board: '#stage', ready: '#new-game' },
  'indian-board-games': { own: './_table_pick.js', board: '#board', ready: '#newGame' },
  'memory-match': { own: './_table_pick.js', board: '#board', ready: '#newGame' }
};
const args = process.argv.slice(2), only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : Object.keys(GAMES);
let ok = 0, bad = 0; const check = (c, m) => { if (c) ok++; else { bad++; console.log('FAIL  ' + m); } };

function words() {
  global.window = {}; require(path.join(ROOT, 'shared/table-strings.js')); const S = window.TABLE_STRINGS, K = window.TABLE_KEYS, ph = s => (String(s).match(/\{\w+\}/g) || []).sort().join();
  check(Object.keys(S).length === 12, '12 languages'); for (const l in S) { check(S[l]._n === K.length, l + ' has ' + S[l]._n + ' of ' + K.length + ' texts'); K.forEach(k => check(S[l][k] && ph(S[l][k]) === ph(S.en[k]), l + ' ' + k)); }
}

async function game(b, slug) {
  const g = GAMES[slug], x = await b.newContext({ viewport: { width: 1280, height: 860 } }); x.setDefaultTimeout(9000); const errs = [], out = [], C = (c, m) => check(c, slug + ': ' + m); let slow = true;
  await x.route('**/*', async r => {
    const u = new URL(r.request().url()); if (u.origin !== BASE) { if (!/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) out.push(u.href); return r.abort(); }
    if (slow && /room-ui\.js$/.test(u.pathname)) await new Promise(z => setTimeout(z, 900));      /* a slow connection: what does the host see meanwhile? */
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    return fs.existsSync(f) ? r.fulfill({ contentType: TYPE[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  const tab = async (hash, l, w) => { const p = await x.newPage(); if (w) await p.setViewportSize({ width: w, height: 844 }); p.on('pageerror', e => errs.push(slug + ' ' + (l || 'en') + ': ' + e.message)); p.on('dialog', d => d.accept()); await p.goto(BASE + '/apps/' + slug + '/?lang=' + (l || 'en') + (hash || '')); return p; };
  const until = (p, f, a, ms) => p.waitForFunction(f, a, { timeout: ms || 9000 }).then(() => true, () => false), shot = async (p, n) => { await p.bringToFront(); await p.waitForTimeout(60); return p.screenshot({ path: path.join(ROOT, 'tools/shots/table-' + slug + '-' + n + '.png') }); };
  const st = p => p.evaluate(() => EDU_TABLE_GAME.state()), pub = p => p.evaluate(async () => JSON.parse(localStorage.getItem('edu.' + location.pathname.split('/')[2] + '.tb') || 'null'));
  const same = async (pages, ms) => { const t = Date.now(); for (;;) { const s = await Promise.all(pages.map(p => p.evaluate(() => JSON.stringify(EDU_TABLE_GAME.state())))); if (s.every(z => z === s[0])) return true; if (Date.now() - t > (ms || 6000)) { if (process.env.SHOW) console.log(s.join('\n')); return false; }
    if (Date.now() - t > 700) await Promise.all(pages.map(p => p.evaluate('(' + g.play + ')()').catch(() => { })));      /* somebody stands in the middle of a turn (a 6): they play on */
    await pages[0].waitForTimeout(80); } };
  const quick = p => p.evaluate(() => { if (window.__gameTest && __gameTest.fast) __gameTest.fast(true); });
  /* everybody plays by themselves until fn says stop */
  const auto = async (pages, fn, ms) => { const t = Date.now(); while (Date.now() - t < ms) { await Promise.all(pages.map(p => p.evaluate('(' + g.play + ')()').catch(() => { }))); if (await fn()) return true; await pages[0].waitForTimeout(25); } return false; };

  /* ---- the own game first: it must be there again afterwards */
  const focus = (p, sel) => until(p, x => { const e = document.activeElement; return !!e && e !== document.body && e.matches(x) && e.getClientRects().length > 0; }, sel);
  const h = await tab('', 'en'); await h.emulateMedia({ reducedMotion: 'reduce' }); C(await h.waitForSelector('#tb-open', { state: 'visible' }).then(() => true, () => false), 'the button is there'); C(!(await h.evaluate(() => !!window.EDURoom)), 'nothing of the rooms is loaded before it is pressed');
  const mine = await h.evaluate(s => localStorage.getItem('edu.' + s + '.game'), slug);
  await h.click('#tb-open'); C(await h.isHidden(g.board), 'the own game is hidden meanwhile');
  const steps = () => h.evaluate(() => { const l = [...document.querySelectorAll('.live-steps > li')]; return { n: l.length, now: l.findIndex(e => e.getAttribute('aria-current') === 'step') + 1, moment: !!document.querySelector('#live-moment') }; });
  { const s = await steps(); C(s.n === 3 && s.now === 1 && s.moment, 'at once: three steps and "One moment", before anything has arrived ' + JSON.stringify(s)); C(!(await h.evaluate(() => !!window.EDURoomUI)), '(it really had not arrived)'); }
  await h.waitForSelector('#room-signin'); slow = false; C((await steps()).now === 1 && !(await steps()).moment, 'step 1: sign in'); await h.click('#room-signin'); await h.waitForSelector('#room-open'); C((await steps()).now === 2 && await h.isVisible('#tb-name'), 'step 2: the name, then the link'); C(await focus(h, '.live-steps .now .ls-h'), 'the focus goes on to step 2 (screen reader, Tab key)'); await h.click('#room-open'); await h.waitForSelector('#room-num'); C(await focus(h, '#room-panel'), 'and on to the link');
  const code = (await h.textContent('#room-num')).replace(/\D/g, ''); C(/^\d{6}$/.test(code), 'a room code'); C(await h.isDisabled('#tb-start'), 'nobody plays alone'); await h.fill('#tb-name', 'Meera');
  /* the big actions first, and why Start does not go yet */
  { const s = await h.evaluate(() => { const y = q => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().top) : -1; }, w = document.querySelector('#room-wa'), n = document.getElementById(document.querySelector('#tb-start').getAttribute('aria-describedby')); return { wa: y('#room-wa'), copy: y('#room-copy'), num: y('#room-num'), seats: y('#tb-seats'), start: y('#tb-start'), href: decodeURIComponent(w.href), share: !!navigator.share === !!document.querySelector('#room-share'), why: n && n.textContent, count: document.querySelector('#tb-count').textContent, del: document.querySelector('#room-more').open }; });
    C(s.wa > 0 && s.wa < s.copy && s.copy < s.num && s.num < s.seats && s.seats < s.start, 'WhatsApp, copy, code, who is here, Start: in this order ' + JSON.stringify([s.wa, s.copy, s.num, s.seats, s.start])); C(/wa\.me|whatsapp/.test(s.href) && s.href.includes('#room=' + code), 'the message carries the link'); C(s.share, 'the share menu only where there is one'); C(/1/.test(s.count) && /4/.test(s.count) && /3/.test(s.count), 'one of four is here, three places are free: ' + s.count); C(s.why, 'the reason beside the grey Start: ' + s.why); C(!s.del, 'closing and deleting stand apart'); }
  const J = async (n, l, w, late) => { const p = await tab('#room=' + code, l, w); await p.emulateMedia({ reducedMotion: 'reduce' }); await p.waitForSelector('#room-name'); if (n === 'Asha') C(await until(p, () => /Meera/.test(document.querySelector('#room-invite').textContent)), 'the guest reads who invites'); C(await p.isVisible('#room-hint') === !!late && await p.locator('#room-alone:visible').count() === (late ? 1 : 0), late ? 'full: said before a name is typed, with a way to play alone' : 'no word about a full room'); await p.fill('#room-name', n); await p.click('#room-join'); await p.waitForSelector(late ? g.board : '#tb-wait', { state: 'visible' }); if (!late) C(await focus(p, '.room-bar'), 'the focus goes on to "You are in"'); return p; };
  const a = await J('Asha', 'hi', 390), r = await J('Ravi', 'ur', 390);
  C(await until(h, () => document.querySelectorAll('#tb-seats li').length === 3), 'the host sees who plays'); C(/3/.test(await h.textContent('#tb-count')) && /1/.test(await h.textContent('#tb-count')) && !(await h.isDisabled('#tb-start')), 'three of four are here, one place is free, Start goes'); C(/Asha/.test(await a.textContent('#room-me')) && await a.isVisible('#tb-wait'), 'the guest is in and waits'); C(await until(a, () => document.querySelectorAll('#tb-seats li').length === 3), 'and so do the people'); C(await a.isHidden(g.board), 'no board before the start');
  await h.selectOption('#tb-cpus', '1'); C(await until(a, () => document.querySelectorAll('#tb-seats li').length === 4), 'a computer player joins'); await shot(h, 'lobby'); await shot(a, 'wait'); await h.setViewportSize({ width: 390, height: 844 }); await h.screenshot({ path: path.join(ROOT, 'tools/shots/table-' + slug + '-lobby-phone.png'), fullPage: true }); await h.setViewportSize({ width: 1280, height: 860 });
  const w = await J('Zoya', 'ta', 390); C(await until(h, () => /Zoya/.test(document.querySelector('#tb-seats').textContent)), 'a person takes the place of the computer player'); await h.click('#tb-play'); await h.selectOption('#tb-cpus', '1').catch(() => { }); await h.click('#tb-play');

  /* ---- the start */
  await h.click('#tb-start'); C(await until(h, () => document.body.classList.contains('table-on')), 'the game starts'); for (const p of [a, r, w]) C(await p.waitForSelector(g.board, { state: 'visible' }).then(() => true, () => false), 'the board on every phone');
  for (const p of [h, a, r, w]) await quick(p);
  C(await same([h, a, r, w]), 'the same position everywhere'); C(await h.isHidden('#newBtn, #startBtn'), 'no "New game" of the own game'); await shot(h, 'host'); await shot(a, 'phone'); await shot(r, 'phone-ur'); await shot(w, 'phone-ta');
  const seat = async p => p.evaluate(() => EDU_TABLE_GAME.turn(EDU_TABLE_GAME.state())), names = (await pub(h)).seats.map(s => s.name), page = { Meera: h, Asha: a, Ravi: r, Zoya: w }, at = async () => page[names[await seat(h)]];
  C(names.length === 4 && names[0] === 'Meera', 'the host has the first turn of the first game');
  /* only the person on turn can throw */
  { const can = await Promise.all([h, a, r, w].map(p => p.evaluate(() => !document.querySelector('#rollBtn').disabled))); C(can.filter(Boolean).length === 1 && can[0], 'only the person on turn can throw: ' + can); }

  /* ---- many turns */
  let n0 = (await pub(h)).n; C(await auto([h, a, r, w], async () => (await pub(h)).n >= n0 + 16, 45000), '16 turns: ' + ((await pub(h)).n - n0)); C(await same([h, a, r, w]), 'still the same position everywhere'); C(errs.length === 0, 'no error so far');

  /* ---- a page is opened again in the middle of a turn: the same throw comes again */
  const step = async who => auto([h, a, r, w].filter(p => p !== who), async () => (await at()) === who && await who.evaluate(() => !document.querySelector('#rollBtn').disabled), 20000);
  C(await step(a), 'Asha is on turn'); const d1 = await a.evaluate(() => { const T = EDU_TABLE_GAME, z = EDURoom; let v = []; const f = T.rnd; v = [f(), f(), f()]; return v; });
  await a.reload(); await a.waitForSelector(g.board, { state: 'visible' }); C(await until(a, () => !document.querySelector('#rollBtn').disabled), 'on turn again after opening the page again'); const d2 = await a.evaluate(() => { const f = EDU_TABLE_GAME.rnd; return [f(), f(), f()]; }); C(JSON.stringify(d1) === JSON.stringify(d2), 'the same throws again');
  await a.reload(); await a.waitForSelector(g.board, { state: 'visible' }); await quick(a);

  /* ---- a turn that is not allowed */
  C(await until(a, () => !document.querySelector('#rollBtn').disabled), 'Asha still on turn'); let P = await pub(h); const before = JSON.stringify(P.S);
  /* by chance the dice may really fall like that (Ludo 6, 6, 5: once in 216): then another one */
  const bad = await h.evaluate(([S, d, l]) => l.find(v => !EDU_TABLE_GAME.check(JSON.parse(JSON.stringify(S)), v, EDUTable.stream(d))), [P.S, P.d, [g.bad, g.bad.slice(0, -1).concat([Array.isArray(g.bad[0]) ? [4, 0] : 2])]]); C(P.d !== undefined && bad, 'a turn the rules do not allow');
  await a.evaluate(([k, v]) => EDURoom.send(EDURoomUI.code(), k, v).catch(e => { window.E = e.code; }), ['t' + P.n, bad]); C(await until(h, n => JSON.parse(localStorage.getItem('edu.' + location.pathname.split('/')[2] + '.tb')).n === n, P.n + 1), 'the host does not take it'); C(JSON.stringify((await pub(h)).S) === before, 'and nothing moved');
  C(await until(a, () => !document.querySelector('#rollBtn').disabled), 'Asha plays the turn again'); n0 = P.n + 1; C(await auto([a], async () => (await pub(h)).n > n0, 8000), 'the real turn is taken'); C(await same([h, a, r, w]), 'and everybody sees it');
  /* somebody sends a turn although it is not theirs */
  P = await pub(h); { const who = await at(), other = [a, r, w].find(p => p !== who); await other.evaluate(([k, v]) => EDURoom.send(EDURoomUI.code(), k, v).catch(() => { }), ['t' + P.n, g.bad]); await h.waitForTimeout(400); C((await pub(h)).n === P.n, 'nobody plays for somebody else'); }

  /* ---- the host's page is opened again */
  /* the host's page is opened again, with another position */
  const put = async f => { await h.evaluate(([f]) => { EDUTable.close(); const k = 'edu.' + location.pathname.split('/')[2] + '.tb', G = JSON.parse(localStorage.getItem(k)); G.S = eval('(' + f + ')')(G.S); G.n++; G.last = null; localStorage.setItem(k, JSON.stringify(G)); }, [String(f)]); const w0 = await pub(h); await h.reload(); await h.waitForSelector(g.board, { state: 'visible' }); await quick(h); const w1 = await pub(h), o = z => [z.n, z.ph, z.S && z.S.turn, z.S && (z.S.pos || z.S.players.map(p => p.tokens.join()))].join(' | '); if (JSON.stringify(w0.S) !== JSON.stringify(w1.S)) console.log('put: wrote ' + o(w0) + '  found ' + o(w1)); };
  { const s = await same([h, a, r, w]), S = s && JSON.stringify((await pub(h)).S); await h.reload(); await h.waitForSelector(g.board, { state: 'visible' }); await quick(h); C(await same([h, a, r, w]), 'the host opens the page again: same position'); C(JSON.stringify((await pub(h)).S) === S, 'nothing was lost'); } await put(g.calm); C(await same([h, a, r, w]), 'a new position reaches everybody'); n0 = (await pub(h)).n; C(await auto([h, a, r, w], async () => (await pub(h)).n >= n0 + 8, 20000), 'and the game goes on'); C(await same([h, a, r, w]), 'the same everywhere');

  /* ---- somebody does not play: the computer takes over, and they come back */
  C(await step(r), 'Ravi is on turn'); await h.evaluate(() => { EDUTable.wait.late = 300; }); C(await until(h, () => !!document.querySelector('#tb-late-do')), 'the host is told'); await shot(h, 'late'); n0 = (await pub(h)).n; await h.click('#tb-late-do'); await h.evaluate(() => { EDUTable.wait.late = 45000; });
  C(await until(h, n => JSON.parse(localStorage.getItem('edu.' + location.pathname.split('/')[2] + '.tb')).n > n, n0), 'the computer plays for Ravi'); C(await until(r, () => !!document.querySelector('#tb-back')), 'Ravi sees it'); await shot(r, 'auto');
  C(await auto([h, a, w], async () => (await pub(h)).n >= n0 + 9, 20000), 'two rounds without Ravi'); await r.click('#tb-back'); C(await until(r, () => !document.querySelector('#tb-back')), 'Ravi is back'); C(await step(r), 'and plays again'); C(await same([h, a, r, w]), 'the same everywhere after that');
  await h.click('#tb-room'); await h.waitForSelector('.tb-ctl', { state: 'visible' }); C(await h.isVisible('#room-num'), 'code and players open during the game'); await shot(h, 'players'); await h.click('#tb-close'); await h.setViewportSize({ width: 390, height: 844 }); await shot(h, 'host-phone'); await h.setViewportSize({ width: 1280, height: 860 }); C(await h.isHidden('#room-num'), 'and close');

  /* ---- a message that is lost is offered again; the place of a person who leaves goes to the computer */
  C(await step(w), 'Zoya is on turn'); await w.evaluate(() => { const s = EDURoom.send; EDURoom.send = () => { EDURoom.send = s; return Promise.reject({ code: 'unavailable' }); }; }); n0 = (await pub(h)).n; await auto([w], async () => await w.isVisible('#tb-retry'), 8000); C(await w.isVisible('#tb-retry'), 'not sent: Zoya is told'); C((await pub(h)).n === n0, 'nothing arrived'); await w.click('#tb-retry'); C(await until(h, n => JSON.parse(localStorage.getItem('edu.' + location.pathname.split('/')[2] + '.tb')).n > n, n0), 'sent again');
  /* the host's own connection: the first loss is repaired quietly, a longer one is said, and it goes away by itself */
  C(await step(h), 'the host is on turn'); await h.evaluate(() => { const H = EDURoom.host, s = H.set; EDUTable.wait.lost = 500; window.OFF = 1; H.set = function () { return window.OFF ? Promise.reject({ code: 'unavailable' }) : s.apply(H, arguments); }; }); n0 = (await pub(h)).n; await auto([h], async () => (await pub(h)).n > n0, 9000);
  C(await until(h, () => !!document.querySelector('#tb-lost')), 'the host is told that nothing goes out'); await h.evaluate(() => { window.OFF = 0; EDUTable.wait.lost = 6000; }); await h.evaluate(() => { EDUTable.wait.lost = 500; }); C(await until(h, () => !document.querySelector('#tb-lost')), 'and it is sent again by itself'); C(await same([h, a, r, w]), 'the same everywhere again');
  await w.click('#room-leave'); C(await until(h, () => JSON.parse(localStorage.getItem('edu.' + location.pathname.split('/')[2] + '.tb')).seats[3].auto), 'Zoya leaves: the computer plays');
  /* her page is now the start page of the game, in the host's own browser: it opens as a second host, and only one of the two may run the game */
  C(await until(h, () => !!document.querySelector('#tb-twin')), 'a second tab: the first one says so and stops'); await w.close(); await h.click('#tb-here'); await h.waitForSelector(g.board, { state: 'visible' }); await quick(h); C(await h.isHidden('#tb-twin'), 'the host goes on in the first tab'); await put(g.calm); C(await same([h, a, r]), 'the position from the start once more: the game is not over before the next steps'); n0 = (await pub(h)).n; C(await auto([h, a, r], async () => (await pub(h)).n >= n0 + 8, 20000), 'the game goes on'); C(await same([h, a, r]), 'the same everywhere');

  /* ---- late arrival: watches */
  const z = await J('Kabir', 'ml', 390, true).catch(() => null); C(!!z && await z.waitForSelector(g.board, { state: 'visible' }).then(() => true, () => false), 'who comes late sees the game'); if (z) { await quick(z); C(await until(z, () => !!document.querySelector('#tb-watch')), 'and is told that they watch'); C(await same([h, z]), 'in the same position'); C(await z.isDisabled('#rollBtn'), 'but cannot throw'); await shot(z, 'watch'); }

  /* ---- the end */
  await step(h); await put(g.end);
  C(await same([h, a, r, z].filter(Boolean)), 'the position before the end'); C(await auto([h], async () => (await pub(h)).ph === 'over', 9000), 'the game ends'); C(await until(a, () => !!document.querySelector('#tb-over')), 'the others are told'); C(await same([h, a, r]), 'the last position everywhere'); await h.waitForTimeout(500); C(await h.isHidden('#tb-lost'), 'no word about a lost connection'); await shot(h, 'over'); await shot(a, 'over-phone');
  await h.keyboard.press('Escape'); await h.click('#tb-again'); C(await until(a, () => document.body.classList.contains('table-lobby')), 'back to the waiting room together'); await h.waitForSelector('#tb-start'); const l2 = await h.locator('#tb-seats li').allTextContents(); C(l2.length === 4 && /Kabir/.test(l2.join()), 'Kabir plays in the next one: ' + l2);
  await h.click('#tb-start'); C(await until(h, () => document.body.classList.contains('table-on')), 'the second game'); const nm = (await pub(h)).seats.map(s => s.name); C(nm[0] !== 'Meera', 'somebody else begins: ' + nm); for (const p of [h, a, r, z].filter(Boolean)) await quick(p); C(await same([h, a, r, z].filter(Boolean)), 'the same start everywhere'); n0 = (await pub(h)).n; C(await auto([h, a, r, z].filter(Boolean), async () => (await pub(h)).n >= n0 + 8, 20000), 'it runs');

  /* ---- back to the own game */
  await h.click('#tb-room'); await h.click('#tb-stop'); await h.click('#live-back'); C(await h.isVisible('#tb-open') && await h.isVisible(g.board), 'back to the own game'); C(await focus(h, '#tb-open'), 'the focus is back on the button that opened the room'); C(await h.evaluate(s => localStorage.getItem('edu.' + s + '.game'), slug) === mine, 'it is as it was');
  C(errs.length === 0, 'no error on any page: ' + errs.slice(0, 3)); C(out.length === 0, 'nothing went online: ' + out.slice(0, 3)); await x.close();
}

/* a link that leads nowhere, in a browser of its own: a plain sentence, and the game alone */
async function nowhere(b, slug) {
  const x = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await x.newPage(), C = (c, m) => check(c, slug + ' (wrong link): ' + m); x.setDefaultTimeout(9000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await x.route('**/*', r => { const u = new URL(r.request().url()); if (u.origin !== BASE) return r.abort(); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); return fs.existsSync(f) ? r.fulfill({ contentType: TYPE[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
  await p.goto(BASE + '/apps/' + slug + '/?lang=en#room=999999'); await p.waitForSelector('#room-alone'); C((await p.textContent('#room-msg')).length > 15, 'a sentence says what is wrong'); await p.click('#room-alone');
  await p.waitForSelector('.wtp', { state: 'visible' }); C(await p.isVisible(GAMES[slug].board) && !(await p.isDisabled(GAMES[slug].ready || '#rollBtn')) && !(await p.evaluate(() => location.hash)), 'one touch later the game can be played alone'); C(!errs.length, 'no error ' + errs[0]); await x.close();
}

(async () => {
  words(); const b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true });
  try { for (const s of only) { if (!GAMES[s]) { check(false, 'no such game ' + s); continue; } const t = Date.now(); await nowhere(b, s).catch(e => check(false, s + ' wrong link stopped: ' + e.message.split('\n')[0])); await (GAMES[s].own ? require(GAMES[s].own)(b, s, { check, ROOT, BASE, TYPE }) : game(b, s)).catch(e => check(false, s + ' stopped: ' + String(e.message).split('\n').slice(0, 3).join(' '))); console.log(s + ': ' + Math.round((Date.now() - t) / 1000) + ' s'); } } finally { await b.close(); }
  console.log((bad ? 'FAIL' : 'PASS') + '  ' + ok + ' ok, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
})();
