#!/usr/bin/env node
/* Secret Words live (Demo mode): a host and five phones play two rounds in one browser; the key may reach only the two captains.
 *   node tools/tests/_live_secret-words.check.js      exit code 0 = PASS; pictures in tools/shots/live-secret-words/ */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright-core'), ROOT = path.resolve(__dirname, '..', '..'), B = 'http://127.0.0.1:9', OUT = path.join(ROOT, 'tools', 'shots', 'live-secret-words');
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png' };
/* every state a tab is given by the room is kept in __got, every write of the host in __w */
const SPY = () => {
  window.__got = []; window.__w = []; let R;
  Object.defineProperty(window, 'EDURoom', { configurable: true, get: () => R, set: (v) => {
    const w = v.watch; v.watch = (c, cb, e) => w(c, (s) => { window.__got.push(JSON.stringify(s)); window.__last = s; cb(s); }, e);
    ['set', 'cards'].forEach((k) => { const f = v.host[k]; v.host[k] = (c, x) => { window.__w.push([k, JSON.stringify(x)]); return window.__down ? Promise.reject(Object.assign(new Error('x'), { code: 'offline' })) : f(c, x); }; }); R = v;
  } });
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }), x = await b.newContext({ viewport: { width: 1280, height: 900 } }), errs = []; x.setDefaultTimeout(7000); await x.addInitScript(SPY);
  await x.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.origin !== B) return r.abort(); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (u.pathname.endsWith('/')) f += 'index.html'; fs.existsSync(f) ? r.fulfill({ contentType: T[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
  let bad = 0; const t0 = Date.now(), ck = (c, m) => { if (!c) bad++; console.log(((Date.now() - t0) / 1000).toFixed(1), c ? 'ok  ' : 'FAIL', m); };
  const tab = async (l, h, w) => { const p = await x.newPage(); if (w) await p.setViewportSize({ width: w, height: 844 }); p.on('pageerror', (e) => errs.push(l + ' ' + e.message)); p.on('dialog', (d) => d.accept()); await p.goto(B + '/apps/secret-words/?lang=' + l + (h || '')); await p.waitForSelector('html.edu-shown', { state: 'attached', timeout: 3000 }); return p; };
  const ok = (p, f, a) => p.waitForFunction(f, a, { polling: 60 }).then(() => true, () => false), shot = (p, s) => p.screenshot({ path: path.join(OUT, s + '.png'), fullPage: true });
  const own = (p) => p.$$eval('#lp-board .tile', (a) => a.map((e) => [0, 1, 2, 3].findIndex((k) => e.classList.contains('o' + k)))), words = (p, s) => p.$$eval(s + ' .tile .w', (a) => a.map((e) => e.textContent.replace(/\u00ad/g, '')));
  const cap = (p) => ok(p, () => !!document.getElementById('lp-secret')), noKey = (p, k) => p.evaluate((k) => !window.__got.some((s) => s.includes(k)), k), press = (q) => h.$eval(q, (e) => e.click()), card = (p) => p.evaluate(() => (window.__last.card || {}).g || null);
  let h; try {
    h = await tab('en'); ck(await h.isVisible('#setup') && await h.isVisible('#live'), 'without a room: the start screen, with the live button');
    await h.click('#live'); await h.click('#room-signin'); await h.click('#room-open'); await h.waitForSelector('#room-num'); const code = (await h.textContent('#room-num')).replace(/\D/g, '');
    const join = async (l, nm, tm) => { const p = await tab(l, '#room=' + code, 390); await p.fill('#room-name', nm); await p.click('.room-team:nth-child(' + tm + ')'); await p.click('#room-join'); await p.waitForSelector('#lp-me'); return p; };
    const M = await join('ta', 'Meena', 1), A = await join('ur', 'Ali', 2), Bo = await join('en', 'Bob', 1), C = await join('en', 'Cara', 2);
    ck(await ok(h, () => { const s = [0, 1].map((i) => document.getElementById('lcap' + i)); return s.every((e) => e.options.length === 3) && s[0].selectedOptions[0].text === 'Meena' && s[1].selectedOptions[0].text === 'Ali'; }), 'a captain is suggested for each team'); await shot(h, 'host-lobby');
    await h.fill('#na', 'Sales'); await h.fill('#nb', 'Support'); await h.click('[data-set="timer"] [data-v="2"]'); await h.click('#go');

    /* the key: two captains, nobody else */
    for (const p of [M, A]) ck(await cap(p), 'a captain gets the key'); for (const p of [Bo, C]) await p.waitForSelector('#lp-board .tile');
    const key = (await card(M)).k, K = key.split('').map(Number), n = [0, 1, 2, 3].map((o) => K.filter((v) => v === o).length), pub = await C.evaluate(() => window.__last.room.pub), first = pub.f;
    ck(/^[0-3]{25}$/.test(key) && (await card(A)).k === key && n[first] === 9 && n[1 - first] === 8 && n[2] === 7 && n[3] === 1, 'the same key for both, 9 + 8 + 7 + 1'); ck((await own(M)).join() === K.join(), 'the captain sees it on the board');
    for (const p of [Bo, C]) ck(await noKey(p, key) && (await own(p)).every((v) => v < 0) && (await card(p)) === null, 'no key in anything another person gets');
    ck(await C.evaluate(([s, f, k]) => window.SECRET.key(s, f).join('') !== k && !JSON.stringify(window.__last.room).includes(k), [pub.s, first, key]) && !('score' in pub), 'the public seed does not lead to the key');
    ck((await words(M, '#lp-board')).every((w) => /[\u0b80-\u0bff]/.test(w)) && (await words(A, '#lp-board')).every((w) => /[\u0600-\u06ff]/.test(w)) && (await words(C, '#lp-board')).join() === (await words(h, '#board')).join(), 'everybody has the same board in their own language');
    ck(await h.$$eval('#board .tile', (a) => a.every((e) => !/\bo[0-3]\b/.test(e.className))), 'the host sees no key');

    /* a clue from the phone, suggestions, words */
    const caps = [M, A], guess = [Bo, C], at = (o) => K.map((v, i) => (v === o ? i : -1)).filter((i) => i >= 0), mine = at(first), theirs = at(1 - first), plain = at(2), cell = (i) => '#board .tile:nth-child(' + (i + 1) + ')', open = async (i) => { const tap = (e) => e.click(); await h.$eval(cell(i), tap); await h.waitForTimeout(330); await h.$eval(cell(i), tap); };
    const clue = async (p, w, k) => { await p.fill('#lw', w); await p.selectOption('#ln', String(k)); await p.click('#lsend'); }, suggest = async (p, i) => { await p.click('#lp-board .tile:nth-child(' + (i + 1) + ')'); await p.click('#lp-sugg'); };
    ck(!(await caps[1 - first].$('#lw')), 'only the captain on turn has the form'); await shot(caps[first], 'captain-turn');
    await clue(caps[first], (await words(caps[first], '#lp-board'))[4], 2); ck(await caps[first].isVisible('#lerr'), 'a word of the board is refused as a clue');
    await clue(caps[first], '<b>Sky</b>', 2); ck(await ok(h, () => (document.getElementById('said') || {}).textContent === '<b>Sky</b> · 2'), 'the clue arrives at the host, as plain text');
    ck(await ok(guess[1 - first], () => /Sky.* · 2/.test((document.getElementById('lp-said') || {}).textContent) && /^[12]:\d\d$/.test(document.getElementById('lp-time').textContent)), 'and on every phone, with the clock'); ck(!(await guess[1 - first].$('#lp-tap')) && !(await caps[first].$('#lp-tap')), 'the other team and the captain cannot suggest');
    await guess[first].waitForSelector('#lp-tap'); await suggest(guess[first], mine[0]); ck(await ok(h, (i) => !!document.querySelector('#board .tile:nth-child(' + (i + 1) + ') .v') && /\((.*)(Bob|Cara)/.test(document.getElementById('votes').textContent), mine[0]), 'the host sees the suggestion and who made it');
    await shot(guess[first], 'guess'); await shot(h, 'host-votes'); const w0 = await h.evaluate(() => window.__w.length);
    await open(mine[0]); ck(await ok(C, ([i, o]) => document.querySelector('#lp-board .tile:nth-child(' + (i + 1) + ')').classList.contains('o' + o), [mine[0], first]) && (await own(C)).filter((v) => v >= 0).length === 1, 'the opened word turns on the phones, and only that one');
    await h.waitForTimeout(500); ck(await h.evaluate((k) => window.__w.length - k, w0) === 1 && await ok(h, () => document.getElementById('votes').hidden), 'one write for one opened word');
    await open(plain[0]); ck(await ok(caps[1 - first], () => !!document.getElementById('lw')), 'a plain word: the other captain is asked');

    /* the host edits; a reload of host and person in the middle */
    await caps[1 - first].fill('#lw', 'Half'); await caps[1 - first].selectOption('#ln', '3'); const D = await join('ta', 'Dev <i>', 1 + (first ? 0 : 1)); await D.waitForSelector('#lp-board .tile');
    ck((await own(D)).filter((v) => v >= 0).length === 2 && await noKey(D, key), 'a late person sees the board as it is, no key'); ck(await caps[1 - first].inputValue('#lw') === 'Half', 'news does not clear what the captain is typing');
    await h.reload(); await h.waitForSelector('#board .tile'); await caps[1 - first].reload(); ck(await cap(caps[1 - first]) && await h.$$eval('#board .tile', (a) => a.filter((e) => /\bo[0-3]\b/.test(e.className)).length) === 2, 'reload of host and captain: nothing is lost');
    await caps[1 - first].waitForSelector('#lw'); await clue(caps[1 - first], 'Half', 1); ck(await ok(h, () => /Half/.test((document.getElementById('said') || {}).textContent)), 'the clue after the reload');

    /* another captain in the middle of the round; one who leaves */
    const others0 = [M, A, Bo, C], o = 1 - first, id = (nm) => h.$$eval('#lcap0 option, #lcap1 option', (a, nm) => a.find((e) => e.textContent.includes(nm)).value, nm), before = await guess[first].evaluate(() => window.__got.length);
    ck(before > 0 && await noKey(guess[first], key), 'the next captain has not had the key before'); await h.selectOption('#lcap' + first, await id(first ? 'Cara' : 'Bob')); ck(await cap(guess[first]) && (await card(guess[first])).k === key, 'the new captain gets the key');
    ck(await ok(caps[first], () => !!document.getElementById('lp-out') && !document.getElementById('lp-secret')) && !JSON.stringify(await card(caps[first])).includes(key) && (await own(caps[first])).filter((v) => v >= 0).length === 2, 'the card of the captain before is replaced, the key is gone from that phone'); await shot(caps[first], 'was-captain');
    await caps[o].click('#room-leave'); ck(await ok(h, () => !!document.querySelector('.lno')), 'a captain leaves: the host is told'); await caps[o].close(); if (caps[o] === M) others0.shift(); else others0.splice(1, 1); ck(await noKey(guess[o], key), 'and nobody else gets the key by itself');
    await h.selectOption('#lcap' + o, await id(o ? 'Cara' : 'Bob')); ck(await cap(guess[o]) && await ok(h, () => !document.querySelector('.lno')), 'a new captain is chosen');
    await D.waitForSelector('#lp-tap'); await suggest(D, theirs[0]); ck(await ok(h, () => /Dev <i>/.test(document.getElementById('votes').textContent)), 'the late person suggests');

    /* the connection of the host is gone for a moment */
    await h.evaluate(() => { window.__down = 1; }); await open(theirs[0]); await h.waitForTimeout(600); await h.evaluate(() => { window.__down = 0; }); await open(theirs[1]); ck(await ok(D, (l) => l.every((i) => /\bo[01]\b/.test(document.querySelector('#lp-board .tile:nth-child(' + (i + 1) + ')').className)), theirs.slice(0, 2)), 'a write that failed is made good');
    ck(await ok(h, () => document.querySelector('#ta').classList.contains('on') !== document.querySelector('#tb').classList.contains('on')) && !(await C.$('#room-scores')), 'no scores before a round is over');

    /* the end of the round and the scores */
    for (const i of mine.slice(1)) { if (!(await h.$('.won'))) { if (await h.$eval(first ? '#tb' : '#ta', (e) => !e.classList.contains('on'))) await press('#end'); await open(i); } }
    ck(await ok(h, () => !!document.querySelector('#head .won') && !!document.querySelector('#room-table')), 'round won'); ck(await ok(D, () => !!document.getElementById('lp-won')) && (await own(D)).join() === K.join(), 'the phones see who won and the whole key');
    ck(await ok(D, () => document.querySelectorAll('#room-scores li').length === 2 + 4), 'everyone sees team and people'); const sc = await D.$$eval('#room-scores ol:first-of-type .sc', (a) => a.map((e) => +e.textContent)); ck(sc[0] === 19 && sc[1] === 2, 'points: 9 words + 10, and 2 words (' + sc + ')');
    await shot(D, 'end-ta'); await shot(h, 'host-end');
    await h.selectOption('#room-show', 'teams'); ck(await ok(D, () => document.querySelectorAll('#room-scores li').length === 2), 'team totals only'); await h.selectOption('#room-show', 'own'); ck(await ok(D, () => /\b2\b/.test((document.getElementById('room-own') || {}).textContent) && !document.querySelector('#room-scores li')), 'own points only');
    await h.selectOption('#room-show', 'none'); ck(await ok(D, () => !!document.getElementById('room-noscore') && !document.querySelector('#room-scores li') && !document.getElementById('room-own')) && await D.evaluate(() => !JSON.stringify(window.__last).includes('"score"')), 'only the host: nothing on the phones'); await press('#room-hide'); ck(await ok(h, () => !!document.getElementById('live-hidden') && !document.getElementById('room-table')), 'hidden on the screen of the host too'); await press('#room-hide'); await h.selectOption('#room-show', 'all');

    /* round 2: a new key, the old cards are empty; the trap word */
    const next = await h.$$eval('#lcaps select', (a) => a.map((e) => e.selectedOptions[0].textContent)); ck(next[o].includes('Dev'), 'somebody new is suggested as captain (' + next + ')'); await press('#next');
    ck(await cap(D), 'round 2: the new captain has a key'); const key2 = (await card(D)).k; ck(key2 !== key && !(await C.evaluate((k) => JSON.stringify(window.__last.room).includes(k), key2)), 'it is another one, and not in the room');
    const others = []; for (const p of others0) if (!p.isClosed()) others.push(p); let holders = 0; for (const p of others) { await p.waitForTimeout(150); const c = await card(p).catch(() => null); if (c && c.k) { holders++; ck(c.k === key2 && next.some((y) => y.includes('Meena') || y.includes('Bob') || y.includes('Cara') || y.includes('Ali')), 'the other captain has the new key only'); } } ck(holders === 1, 'the cards of the captains before are without a key');
    await open(key2.indexOf('3')); ck(await ok(h, () => !!document.querySelector('#head .won')) && await ok(D, () => !!document.getElementById('lp-won')), 'the trap word ends the round'); ck(await ok(h, () => [...document.querySelectorAll('.lsum')].every((e) => /won 1/.test(e.textContent)) || /won 2/.test(document.querySelector('#lafter').textContent)), 'rounds are counted over the games');
    const W = await h.evaluate(() => window.__w.length); console.log('     host writes since its reload:', W);

    /* another game in the same room, own words, pictures; then the way back */
    await press('#fresh'); ck(await ok(D, () => !!document.getElementById('lp-wait')) && await h.isVisible('#setup') && await h.isVisible('#room-table'), 'new game: people wait, the points stay'); await press('[data-set="kind"] [data-v="own"]'); await h.fill('#list', Array.from({ length: 27 }, (_, i) => 'Term <b>' + i).join('\n')); await press('#go');
    ck(await ok(C, () => /^Term <b>\d/.test((document.querySelector('#lp-board .w') || { textContent: '' }).textContent.replace(/\u00ad/g, ''))), 'own words, as plain text'); await press('#fresh'); await press('#m-yes'); await press('[data-set="kind"] [data-v="pics"]'); await press('#go'); ck(await ok(C, () => document.querySelectorAll('#lp-board .e').length === 25), 'pictures'); await shot(C, 'pics');
    await press('#live-back'); ck(await h.isVisible('#setup') && !(await h.isVisible('#lcaps')) && !(await h.isVisible('#lv')), 'back to the version without a room'); await press('[data-set="kind"] [data-v="words"]'); await press('#go'); ck(await h.isVisible('#cap') && await h.isVisible('#wa-c') && (await h.textContent('#round')).includes('1'), 'which plays as before');
    await press('#fresh'); await press('#m-yes'); await press('#live'); ck(await ok(h, () => document.querySelectorAll('#board .e').length === 25), 'and the room is still there'); await press('#room-del'); ck(await ok(h, () => !!document.getElementById('room-open')) && !(await h.isVisible('#play')), 'delete the room: no board is left');
    ck(!errs.length, 'no errors ' + errs.slice(0, 3));
  } catch (e) { bad++; console.log('STOP', e.message.slice(0, 500), errs.slice(0, 3)); for (const [i, p] of x.pages().entries()) await p.screenshot({ path: path.join(OUT, 'stop' + i + '.png') }).catch(() => { }); } finally { await b.close(); }
  console.log('=== Secret Words live: ' + (bad ? 'FAIL' : 'PASS') + ' ==='); process.exit(bad ? 1 : 0);
})();
