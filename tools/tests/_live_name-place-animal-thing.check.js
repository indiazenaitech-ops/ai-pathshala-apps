#!/usr/bin/env node
/* Name, Place, Animal, Thing in a room (Demo mode): the host, who plays too, and three phones play a whole game in one browser; the clock is moved forward.
 *   node tools/tests/_live_name-place-animal-thing.check.js      exit code 0 = PASS; pictures in tools/shots/npat-live-*.png */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright-core'), ROOT = path.resolve(__dirname, '..', '..'), B = 'http://127.0.0.1:9', SLUG = 'name-place-animal-thing';
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png' };
(async () => {
  const b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }), x = await b.newContext({ viewport: { width: 1280, height: 800 } }), errs = [], t0 = Date.now(); let bad = 0, tabs = 0;
  x.setDefaultTimeout(9000); await x.clock.install();
  await x.route('**/*', r => { const u = new URL(r.request().url()); if (u.origin !== B) return r.abort(); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (u.pathname.endsWith('/')) f += 'index.html'; return fs.existsSync(f) ? r.fulfill({ contentType: T[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
  const ck = (c, m) => { console.log(((Date.now() - t0) / 1000).toFixed(1), c ? 'ok  ' : 'FAIL', m); if (!c) bad++; };
  const tab = async (l, h, w) => {
    const p = await x.newPage();
    /* tabs of one browser share its storage, phones do not: each keeps its own words */
    await p.addInitScript(id => { const own = k => /name-place-animal-thing.*draft$/.test(k) ? k + '@' + id : k; for (const f of ['getItem', 'setItem', 'removeItem']) { const real = Storage.prototype[f]; Storage.prototype[f] = function (k, ...v) { return real.call(this, own(String(k)), ...v); }; } }, ++tabs);
    if (w) await p.setViewportSize({ width: w, height: 844 }); p.on('pageerror', e => errs.push(l + ' ' + e.message)); p.on('dialog', d => d.accept());
    await p.goto(B + '/apps/' + SLUG + '/?lang=' + l + (h || '')); await p.waitForSelector('html.edu-shown', { state: 'attached' }); return p;
  };
  const shot = (p, s, full) => p.screenshot({ path: path.join(__dirname, '..', 'shots', 'npat-live-' + s + '.png'), fullPage: !!full }), ok = (p, f, a) => p.waitForFunction(f, a, { polling: 100 }).then(() => true, () => false);
  const write = async (p, words) => { const f = p.locator('#round form.write input'); for (let i = 0; i < words.length; i++) if (words[i]) await f.nth(i).fill(words[i]); };
  const cells = (p, who) => p.evaluate(w => { const s = [...document.querySelectorAll('#words .wb-p')].find(e => e.querySelector('.nm').textContent === w); return s ? [...s.querySelectorAll('.wd')].map(e => e.dataset.v) .join() : 'none'; }, who);
  const open = p => ok(p, () => { const i = document.querySelector('#round form.write input'); return !!i && !i.disabled; });
  const round = async (h, P, letter) => { await h.evaluate(l => window.__appTest.letter(l), letter); };
  try {
    const h = await tab('en'); await h.click('#live'); await h.click('#room-signin'); await h.click('#room-open'); await h.waitForSelector('#room-num'); const code = (await h.textContent('#room-num')).replace(/\D/g, '');
    const P = []; for (const [l, nm] of [['ta', 'Meena'], ['ur', 'Ali'], ['en', 'Bob']]) { const p = await tab(l, '#room=' + code, 390); await p.fill('#room-name', nm); await p.click('#room-join'); await p.waitForSelector('#live-wait'); P.push(p); }
    const [M, A, Bo] = P, all = [h, ...P], ff = async ms => { await x.clock.fastForward(ms); await h.waitForTimeout(150); };
    ck(await ok(h, () => document.querySelectorAll('#room-people li').length === 3), 'three people are in the room'); await shot(M, 'lobby-ta'); await shot(h, 'host', true);
    ck(await A.evaluate(() => !document.getElementById('go') && document.getElementById('view').hidden), 'a guest sees the room only');
    await h.fill('#host-name', 'Saroj');

    /* round 1: the same word, a wrong letter, an empty box, "Stop!" by a guest */
    await round(h, P, 'B'); await h.click('#live-go'); for (const p of P) ck(await ok(p, () => !!document.getElementById('round')), 'the round is on the phone'); await ff(3200); for (const p of all) ck(await open(p), 'the boxes are open');
    ck((await Promise.all(all.map(p => p.textContent('#round .tile')))).join() === 'B,B,B,B', 'the same letter everywhere');
    const cl = await Promise.all(all.map(p => p.textContent('#clock'))), sec = cl.map(s => +s.split(':')[0] * 60 + +s.split(':')[1]); ck(Math.max(...sec) - Math.min(...sec) <= 2 && sec[0] > 50, 'the same clock ' + cl);
    ck(await M.isDisabled('#stop'), 'Stop! only when every box is filled');
    await write(h, ['Bharat', 'Bhopal', 'Bear', 'Bag']); await write(M, ['Beena', 'bhopal ', 'Buffalo', 'Bottle']); await write(A, ['Bilal', 'Delhi', 'Bear', '']); await write(Bo, ['Bob', 'Bengaluru', 'Bat']); await shot(M, 'write-ta'); await shot(A, 'write-ur'); await shot(h, 'write-host');
    await Bo.reload(); ck(await open(Bo) && await Bo.locator('#round form.write input').nth(1).inputValue() === 'Bengaluru', 'a reload keeps the words'); await write(Bo, [null, null, null, 'Ball']);
    await M.click('#stop'); for (const p of all) ck(await ok(p, () => { const e = document.getElementById('stop-by'); return !!e && !e.hidden && /Meena/.test(e.textContent); }), 'everyone reads who called stop'); await shot(Bo, 'stopped');
    await ff(5600); for (const p of all) ck(await ok(p, () => !!document.getElementById('words')), 'the round is over'); ck(await ok(h, () => /4/.test(document.getElementById('live-in').textContent) && document.querySelectorAll('#words .wb-p').length === 4), 'all four sheets have arrived'); await ff(1500);
    ck(await cells(h, 'Saroj') === '10,5,5,10', 'host 10,5,5,10: ' + await cells(h, 'Saroj')); ck(await cells(h, 'Meena') === '10,5,10,10', 'Meena 10,5,10,10: ' + await cells(h, 'Meena')); ck(await cells(h, 'Ali') === '10,0,5,0', 'Ali 10,0,5,0: ' + await cells(h, 'Ali')); ck(await cells(h, 'Bob') === '10,10,10,10', 'Bob 10,10,10,10: ' + await cells(h, 'Bob'));
    ck(await ok(A, () => document.querySelectorAll('#words .wb-p').length === 4), 'everyone sees all words'); ck(await cells(A, 'Meena') === '10,5,10,10', 'with the same points'); await shot(A, 'check-ur', true); await shot(h, 'check-host', true);

    /* the host strikes out a word and allows one */
    const word = (n, c) => h.locator('#words .wb-p', { has: h.locator('.nm', { hasText: n }) }).locator('.wd').nth(c); await word('Bob', 3).click(); ck(await ok(h, () => [...document.querySelectorAll('#words .wd')].filter(e => e.dataset.v === '0').length === 3), 'a word struck out'); ck(await cells(h, 'Bob') === '10,10,10,0', 'Bob 10,10,10,0');
    await word('Ali', 1).click(); ck(await ok(h, () => [...document.querySelectorAll('#words .wd')].filter(e => e.dataset.v === '0').length === 2), 'a word allowed'); ck(await cells(h, 'Ali') === '10,10,5,0', 'Ali 10,10,5,0'); await ff(2500);
    ck(await ok(Bo, () => { const s = [...document.querySelectorAll('#words .wb-p')].find(e => e.querySelector('.nm').textContent === 'Bob'); return s && [...s.querySelectorAll('.wd')].map(e => e.dataset.v).join() === '10,10,10,0'; }), 'the phone shows the change');

    /* nobody sees points while the host does not show them; the points are not sent either */
    /* sent() looks for points in what the room holds; asked first while they are shown, so that it is known to find them */
    const sent = () => h.evaluate(c => { const r = JSON.parse(localStorage.getItem('edu.roommock.rooms/' + c)), p = JSON.parse(r.pub); return p.res.length === 4 ? p.res.some(x => x.w.some(w => w.length > 1)) || !!(r.board && /"(rows|teams|score)"/.test(r.board)) : 'no words'; }, code);
    ck(await sent() === true, 'the points are in the room while everybody may see them'); await h.selectOption('#room-show', 'none'); await ff(2500); ck(await ok(M, () => [...document.querySelectorAll('#words .wd')].every(e => !e.dataset.v)), 'no points on the phones when the host hides them');
    ck(await sent() === false, 'and none in the room'); await h.selectOption('#room-show', 'all'); await ff(2500);

    /* round 2: the host reloads, the time runs out */
    await round(h, P, 'M'); await h.click('#next'); await ff(3200); for (const p of all) ck(await open(p), 'round 2 is open'); ck(await M.locator('#round form.write input').first().inputValue() === '', 'empty boxes again');
    await h.reload(); ck(await open(h), 'the host is still in the round after a reload'); await write(M, ['Meena', 'Madurai', 'Monkey', 'Mug']); await write(A, ['Mariam']); await ff(62000); for (const p of all) ck(await ok(p, () => !!document.getElementById('words')), 'time is up'); await ff(1500);
    ck(await ok(h, () => document.querySelectorAll('#words .wb-p').length === 4), 'all sheets, the empty ones too'); ck(await cells(h, 'Meena') === '10,10,10,10', 'Meena 40: ' + await cells(h, 'Meena'));

    /* rounds 3 to 5, ended by the host */
    for (let r = 3; r <= 5; r++) { await h.click('#next'); await ff(3200); ck(await open(M), 'round ' + r); if (r === 3) ck(await h.isVisible('#live-end') && await h.evaluate(() => document.querySelector('.room-panel').offsetParent === null), 'the host sees the round, not the room panel'); await h.click('#live-end'); await ff(5600); await ok(h, () => !!document.getElementById('words')); await ff(1200); }
    await h.click('#next'); for (const p of all) ck(await ok(p, () => !!document.getElementById('win')), 'the end'); await ff(2500); ck(await ok(Bo, () => /Meena/.test(document.getElementById('win').textContent)), 'Meena has won'); ck(await ok(A, () => document.querySelectorAll('#room-scores li').length === 4), 'everyone sees all scores'); await shot(M, 'end-ta', true); await shot(h, 'end-host', true);
    const row = await h.$$eval('#room-table li', l => l.map(e => e.textContent)); ck(row.some(s => /Meena/.test(s) && /75/.test(s)) && row.some(s => /Saroj/.test(s) && /30/.test(s)) && row.some(s => /Bob/.test(s) && /30/.test(s)) && row.some(s => /Ali/.test(s) && /35/.test(s)), 'totals 75, 30, 30, 35: ' + row.join(' | '));

    /* another game in the same room; then out of it */
    await h.click('#live-new'); await ff(3200); for (const p of P) ck(await open(p), 'a new game in the same room'); await h.click('#live-end'); await ff(5600); await ok(h, () => !!document.getElementById('words')); const back = await h.$('#live-back'); ck(!!back, 'the way back is there'); await back.click(); ck(await ok(h, () => !!document.getElementById('go')), 'back to the version without a room');
    ck(!errs.length, 'no errors ' + errs.slice(0, 3));
  } catch (e) { bad++; console.log('STOP', e.message.slice(0, 500), errs.slice(0, 3)); } finally { await b.close(); }
  console.log('=== Name, Place, Animal, Thing live: ' + (bad ? 'FAIL' : 'PASS') + ' ==='); process.exit(bad ? 1 : 0);
})();
