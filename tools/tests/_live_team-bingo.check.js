#!/usr/bin/env node
/* Team Bingo live (Demo mode): a host and people in one browser (Tamil, Urdu, English; one comes late, one leaves) play a round with own lines that
 * are called, a round of "find a colleague" and a round of "it happened".   node tools/tests/_live_team-bingo.check.js
 * exit code 0 = PASS; pictures in tools/shots/live-team-bingo/ */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright-core'), ROOT = path.resolve(__dirname, '..', '..'), B = 'http://127.0.0.1:9', DIR = path.join(ROOT, 'tools', 'shots', 'live-team-bingo');
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png' };
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }), x = await b.newContext({ viewport: { width: 1280, height: 800 } }); x.setDefaultTimeout(6000);
  const errs = [], t0 = Date.now(); let bad = 0;
  await x.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.origin !== B) return r.abort(); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (u.pathname.endsWith('/')) f += 'index.html'; fs.existsSync(f) ? r.fulfill({ contentType: T[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
  const ck = (c, m) => { if (!c) bad++; console.log(((Date.now() - t0) / 1000).toFixed(1), c ? 'ok  ' : 'FAIL', m); return c; };
  const tab = async (l, h, w) => { const p = await x.newPage(); if (w) await p.setViewportSize({ width: w, height: 844 }); p.on('pageerror', (e) => errs.push(l + ' ' + e.message)); p.on('dialog', (d) => d.accept());
    /* everything the room gives to this tab is kept, to search it for what this person must not get */
    await p.addInitScript(() => { window.__got = []; let R; Object.defineProperty(window, 'EDURoom', { configurable: true, get: () => R, set: (v) => { const w = v.watch; v.watch = (c, cb, e) => w(c, (s) => { window.__got.push(JSON.stringify(s)); cb(s); }, e); R = v; } }); });
    await p.goto(B + '/apps/team-bingo/?lang=' + l + (h || '')); await p.waitForSelector('html.edu-shown', { state: 'attached', timeout: 3000 }); return p; };
  const ok = (p, f, a) => p.waitForFunction(f, a, { polling: 80, timeout: 6000 }).then(() => true, () => false), shot = async (p, n) => { await p.bringToFront(); await p.waitForTimeout(80); await p.screenshot({ path: path.join(DIR, n + '.png'), fullPage: true }); };
  /* a click without waiting for frames: tabs in the background draw only about once a second */
  const click = (p, sel) => p.waitForSelector(sel, { state: 'attached' }).then(() => p.$eval(sel, (e) => { if (e.disabled || !e.getClientRects().length) throw Error('cannot be clicked: ' + e.outerHTML.slice(0, 90)); e.click(); }));
  const has = (p, sel) => ok(p, (s) => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; }, sel), gone = (p, sel) => ok(p, (s) => !document.querySelector(s), sel);
  const room = (h) => h.evaluate(() => { const c = JSON.parse(localStorage.getItem('edu.team-bingo.room')), r = JSON.parse(localStorage.getItem('edu.roommock.rooms/' + c)); return { pub: JSON.parse(r.pub), board: JSON.parse(r.board), ask: r.ask, all: JSON.stringify(r) }; });
  const last = (p) => p.evaluate(() => JSON.parse(window.__got[window.__got.length - 1])), sid = async (p) => (await last(p)).me.id;
  const cells = async (h, p) => h.evaluate(([g, id]) => BINGO.cardFor(BINGO.check(g), id), [(await room(h)).pub.g, await sid(p)]);
  const texts = (p) => p.$$eval('#mycard .tx', (l) => l.map((e) => e.textContent)), tap = (p, i) => click(p, '#mycard [data-i="' + i + '"]');
  try {
    const h = await tab('en'); await click(h, '.pk[data-p="own"]'); await h.fill('#ownText', Array.from({ length: 20 }, (_, i) => 'Value ' + (i + 1)).join('\n')); await click(h, '#size [data-v="3"]'); await click(h, '#goal [data-v="line"]');
    await click(h, '#live'); await click(h, '#lvTn [data-v="2"]'); await h.fill('#lvT1', 'Sales'); await click(h, '#room-signin'); await shot(h, 'host-before'); await click(h, '#room-open'); await h.waitForSelector('#room-num'); const code = (await h.textContent('#room-num')).replace(/\D/g, '');
    ck(!(await h.isVisible('#lvTeams')) && !(await h.isVisible('#help')), 'teams are chosen before the room, the how-to for links is hidden');
    const join = async (l, name, team) => { const p = await tab(l, '#room=' + code, 390); await p.fill('#room-name', name); await p.click('.room-team:nth-child(' + team + ')'); await click(p, '#room-join'); await has(p, '#room-me'); return p; };
    const [ta, ur, en] = await Promise.all([join('ta', 'மீனா', 1), join('ur', 'علی', 2), join('en', 'Bob', 2)]); ck(await has(ta, '#live-wait'), 'lobby'); await shot(ta, 'lobby-ta'); ck(await ok(h, () => document.querySelectorAll('#room-people li').length === 3), 'three people');

    /* round 1: own lines are called */
    await click(h, '#lvStart'); for (const p of [ta, ur, en]) ck(await has(p, '#mycard'), 'a card on the phone');
    const cs = await Promise.all([ta, ur, en].map(texts)); ck(new Set(cs.map(String)).size === 3, 'three different cards');
    ck(await h.evaluate(() => { const g = BINGO.check(__appTest.engine.bare(BINGO.make('meet', 3, 'line', null, 'SMPL72'))), s = new Set(); for (let i = 0; i < 100; i++) s.add(BINGO.cardFor(g, 'guest-' + i).join()); return s.size === 100; }), '100 people, 100 cards');
    await click(h, '#lvCall'); ck(await ok(ta, () => document.querySelectorAll('#lvLast b').length === 1), 'the call is on the phone'); const r1 = await room(h); ck(r1.pub.calls.length === 1 && r1.ask.join() === 'r1c0,r1c1,r1c2', 'one call, three open steps');
    /* Ali claims a row that was not called */
    const uc = await cells(h, ur); for (const i of [0, 1, 2]) await tap(ur, i); await click(ur, '#lvSend'); ck(await has(ur, '#lvWrong li'), 'wrong claim: the phone says which lines are missing'); ck(await gone(ur, '#lvSend'), 'the same squares cannot be sent again'); await shot(ur, 'wrong-ur');
    ck(await ok(h, () => document.querySelectorAll('#lvBad li').length === 1 && !document.querySelector('#lvWin li')), 'the host sees why'); await shot(h, 'host-wrong');
    ck(!(await ta.evaluate(() => window.__got.join())).includes('"w":"call"') && !(await room(h)).all.includes('"w":'), 'nobody else gets the verdict');
    const callAll = async (c) => { for (const n of c) { const b = '#lvNow .lines [data-f="l' + n + '"]'; if ((await h.getAttribute(b, 'aria-pressed')) === 'false') await click(h, b); } };
    await callAll(uc.slice(0, 3)); ck(await ok(ur, (n) => document.querySelectorAll('#lvAll li').length === n, new Set([...r1.pub.calls, ...uc.slice(0, 3)]).size), 'calls so far on the phone');
    await ur.reload(); ck(await ok(ur, () => document.querySelectorAll('#mycard .on').length === 3), 'reload: same ticks'); ck(String(await texts(ur)) === String(cs[1]), 'reload: same card');
    await click(ur, '#lvSend'); ck(await has(ur, '#lvOk'), 'second claim counts'); ck(await ok(ur, () => /1.*5/.test((document.getElementById('lvPlace') || {}).textContent || '')), 'first place, 5 points'); await shot(ur, 'ok-ur');
    await h.reload(); ck(await ok(h, () => document.querySelectorAll('#lvWin li').length === 1 && !!document.querySelector('#lvCall')), 'the host reloads in the round');
    /* a late person, and the second winner */
    const late = await join('en', 'Late Lata', 1); ck(await has(late, '#mycard') && !cs.map(String).includes(String(await texts(late))), 'late: an own card at once');
    const ec = await cells(h, en); await callAll([ec[0], ec[1], ec[2]]); for (const i of [0, 1, 2]) await tap(en, i); await click(en, '#lvSend'); ck(await has(en, '#lvOk'), 'Bob has bingo');
    const pts = (p) => p.$$eval('#room-scores .sc', (l) => l.map((e) => e.textContent)); ck(await ok(ta, () => document.querySelectorAll('#room-scores ol').length === 2 && /5/.test(document.querySelector('#room-scores ol:last-of-type .sc').textContent)), 'everybody sees all scores'); await shot(ta, 'play-ta'); await shot(h, 'host-calls');
    ck(await ok(h, () => document.querySelectorAll('#lvWin li').length === 2) && (await h.$$eval('#lvWin li', (l) => l.map((e) => e.textContent))).every((s, i) => s.includes(['+5', '+3'][i])), 'winners in the order of arrival: 5 and 3');

    /* who sees the scores */
    await h.selectOption('#room-show', 'teams'); ck(await ok(ta, () => document.querySelectorAll('#room-scores ol').length === 1), 'only team totals'); ck(await gone(en, '#lvPlace') && await has(en, '#lvOk'), 'teams: no place of a person');
    await h.selectOption('#room-show', 'own'); ck(await has(en, '#room-own') && await has(en, '#lvPlace') && await ok(ta, () => !document.querySelector('#room-scores ol')), 'each person only their own'); ck(!(await room(h)).all.includes('Bob'), 'own: no name in the room');
    await h.selectOption('#room-show', 'none'); ck(await gone(en, '#lvPlace') && await has(en, '#room-noscore') && await has(en, '#lvOk'), 'only the host: the phone knows its bingo counts, no points'); await h.waitForTimeout(300); ck(!/"p":\d|"own":\d/.test(JSON.stringify((await last(en)).card)) && !JSON.stringify((await last(en)).own || '').match(/\d/), 'none: no number leaves the host');
    await click(h, '#room-hide'); ck(await gone(h, '#lvWin') && await gone(h, '#room-table'), 'hidden on the host screen too'); await click(h, '#room-hide'); await h.selectOption('#room-show', 'all');

    /* round 2: find a colleague, the host decides */
    await click(h, '#lvNext summary'); await h.selectOption('#lvPack', 'people'); await click(h, '#lvStart'); await click(h, '.edu-modal .btn-primary'); ck(await ok(ta, () => /2/.test(document.querySelector('.phead h2').textContent) && !document.querySelector('#mycard .on')), 'new round, new card'); ck(await gone(ur, '#lvOk'), 'the old verdict is gone');
    const who = async (p, i, n) => { await tap(p, i); await p.fill('#whoIn', n); await click(p, '#whoOk'); };
    await who(ta, 0, 'மீனா'); ck(await ta.isVisible('#whoErr'), 'not the own name'); await ta.fill('#whoIn', 'Ravi <b>'); await click(ta, '#whoOk'); await who(ta, 1, 'Bob'); await who(ta, 2, 'علی'); await shot(ta, 'people-ta'); await click(ta, '#lvSend'); ck(await has(ta, '#lvWaiting'), 'the phone waits for the host');
    ck(await ok(h, () => document.querySelectorAll('.lvclaim .sq li').length === 3 && document.querySelector('.lvclaim .sq').textContent.includes('Ravi <b>')), 'the host sees the names to ask about'); await shot(h, 'host-people');
    for (const i of [6, 7, 8]) await who(ur, i, ['Bob', 'Bob', 'Lata'][i - 6]); await click(ur, '#lvSend'); ck(await ok(h, () => document.querySelectorAll('.lvclaim').length === 2), 'two claims in the order of arrival');
    await click(h, '.lvclaim [data-f^="n"]'); ck(await has(ta, '#lvWrong'), 'the host did not count it'); ck(await has(ta, '#lvSend'), 'another try is open'); await click(h, '.lvclaim [data-f^="y"]'); ck(await has(ur, '#lvOk'), 'the other one counts');
    await click(ta, '#lvSend'); await click(h, '.lvclaim [data-f^="n"]'); await click(ta, '#lvSend'); await click(h, '.lvclaim [data-f^="n"]'); ck(await ok(ta, () => { const e = document.getElementById('lvSend'); return e && !e.disabled; }), 'after three refusals a fourth step is open'); ck((await room(h)).ask.length === 4, 'four steps'); await click(ta, '#lvSend'); await click(h, '.lvclaim [data-f^="y"]'); ck(await has(ta, '#lvOk'), 'and it counts');
    ck(await ok(h, () => /10/.test(document.querySelector('#room-table ol:last-of-type li').textContent)), 'points of both rounds are added');

    /* somebody leaves, the host goes on: round 3, things that happen */
    await click(late, '#room-leave'); ck(await ok(h, () => document.querySelectorAll('#room-people li').length === 3), 'one person has left');
    await h.selectOption('#lvPack', 'meet'); await click(h, '#lvStart'); await click(h, '.edu-modal .btn-primary'); ck(await ok(en, () => /3/.test(document.querySelector('.phead h2').textContent)), 'round 3'); const mc = await cells(h, en); for (const i of [0, 1, 2]) await tap(en, i); await click(h, '#lvNow [data-f="l' + mc[0] + '"]'); await click(en, '#lvSend');
    ck(await ok(h, () => /1.*3/.test((document.querySelector('.lvclaim .callout') || {}).textContent || '')), 'the host has ticked one of three'); await shot(h, 'host-happen'); await h.setViewportSize({ width: 390, height: 844 }); await shot(h, 'host-phone'); await h.setViewportSize({ width: 1280, height: 800 }); ck((await room(h)).pub.calls.length === 0, 'the ticks of the host stay with the host'); for (const n of [mc[1], mc[2]]) await click(h, '#lvNow [data-f="l' + n + '"]'); ck(await has(en, '#lvOk'), 'all ticked: it counts by itself'); await shot(en, 'happen-en');
    const wide = await Promise.all([ta, ur, en, h].map((p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))); ck(wide.every((w) => w <= 1), 'nothing wider than the screen ' + wide);

    await click(h, '#room-end'); ck(await has(en, '#room-closed'), 'the room is closed'); await click(h, '#live-back'); ck(await has(h, '#start') && await has(h, '#help'), 'back to the version without a room'); await click(h, '.pk[data-p="meet"]'); await click(h, '#start'); ck(await has(h, '#link'), 'which still makes a link');
    ck(!errs.length, 'no page errors ' + errs.slice(0, 3));
  } catch (e) { bad++; console.log('STOP', e.message.slice(0, 500), errs.slice(0, 3)); } finally { await b.close(); }
  console.log('=== Team Bingo live: ' + (bad ? 'FAIL' : 'PASS') + ' ==='); process.exit(bad ? 1 : 0);
})();
