/* Interaction test for the Colouring Book (run by tools/verify.js in en and hi). */
const fs = require('fs');
module.exports = async function ({ page, expect, t, lang, log }) {
  const A = (f, a, p) => (p || page).evaluate(f, a), wait = (n) => page.waitForTimeout(n);
  const st = (p) => A(() => { const x = window.__appTest; return { mode: x.ui.mode, id: x.pic && x.pic.id, fills: x.fills.slice(), want: x.want, w: x.view.w, x: x.view.x, undo: x.hist ? x.hist.undo.length : 0, redo: x.hist ? x.hist.redo.length : 0, colour: x.ui.colour, focus: x.focus }; }, null, p);
  /* the place on the screen where part i is touched (the middle of its widest spot) */
  const at = (i, p) => A((n) => { const s = document.querySelector('#paper svg'), q = window.__appTest.pic.parts[n], m = s.getScreenCTM(); return [q.x * m.a + m.e, q.y * m.d + m.f]; }, i, p);
  const tap = async (i) => { const [x, y] = await at(i); await page.mouse.click(x, y); }, say = () => page.textContent('#say');
  const colour = (h) => page.click(`#pal [data-c="${h}"]`), open = (id) => page.click(`.cb-card[data-id="${id}"]`), RED = 'e5322d', BLUE = '2f7fe6', YEL = 'ffd91f';

  /* ---------- the pictures themselves ---------- */
  const r = await A(() => {
    const X = window.__appTest, bad = [], box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;top:0;width:800px;height:800px;z-index:99999;background:#fff'; document.body.append(box);
    const n = {}; for (const p of X.pics) {
      n[p.id] = p.parts.length; box.innerHTML = X.markup(p, p.parts.map(() => ''), { live: true, nums: true }); const s = box.firstChild; s.style.cssText = 'width:800px;height:800px;display:block'; if (p.used.length > 12 || p.used.length < 3 || p.parts.some((q) => !q.c)) bad.push(p.id + ' colours');
      /* every part can be hit where its number stands */
      p.parts.forEach((q, i) => { const e = document.elementFromPoint(q.x * 2, q.y * 2); if (!e || e.dataset.p !== String(i)) bad.push(p.id + ' part ' + i); });
      /* the arrow keys reach every part from every start */
      const seen = new Set([0]), go = [0]; while (go.length) { const i = go.pop(); for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']) { const j = X.neighbour(p, i, k); if (!seen.has(j)) { seen.add(j); go.push(j); } } } if (seen.size !== p.parts.length) bad.push(p.id + ' keys reach ' + seen.size);
    }
    box.remove(); return { bad, n, levels: [1, 2, 3].map((l) => X.pics.filter((p) => p.level === l).length) };
  });
  const counts = Object.values(r.n); expect(!r.bad.length, 'pictures: ' + r.bad.slice(0, 6)); expect(counts.length === 24 && Math.min(...counts) >= 6 && counts.filter((c) => c <= 15).length >= 9 && counts.filter((c) => c >= 40).length >= 3 && r.levels.join() === '9,9,6', 'numbers of parts: ' + JSON.stringify(r.n));
  const names = await page.$$eval('.cb-card span', (a) => a.map((e) => e.textContent)); expect(names.length === 24 && new Set(names).size === 24 && names.every((x) => x && !/^[pt]_/.test(x)), 'names ' + names);

  /* ---------- colour freely ---------- */
  await open('fish'); let s = await st(); expect(s.id === 'fish' && await page.isVisible('#desk') && !(await page.isVisible('#shelf')) && s.fills.every((f) => !f), 'opens empty'); expect((await say()) === t('first'), 'the first picture says what to do: ' + await say());
  expect((await page.$$('#pal .cb-c')).length === 24 && new Set(await page.$$eval('#pal .cb-c', (a) => a.map((b) => b.getAttribute('aria-label')))).size === 24, '24 colours with 24 names');
  await colour(BLUE); expect((await say()) === t('col_blue'), 'colour is said'); await tap(0); s = await st(); expect(s.fills[0] === BLUE && s.undo === 1, 'filled'); await tap(0); expect((await st()).undo === 1, 'the same colour again is no step');
  expect((await page.getAttribute('#paper [data-p="0"]', 'aria-label')) === t('part_aria', { n: 1, m: 11, c: t('col_blue') }), 'part speaks');
  await colour(RED); await page.click('#pen-dots'); await tap(1); expect((await st()).fills[1] === RED + 'd' && (await page.getAttribute('#paper [data-p="1"]', 'fill')).startsWith('url(#') && (await say()) === t('col_red') + ' · ' + t('pat_dots'), 'dots');
  await page.click('#pen-stripes'); await tap(2); await page.click('#pen-checks'); await tap(3); s = await st(); expect(s.fills[2] === RED + 's' && s.fills[3] === RED + 'c', 'stripes and checks'); await page.click('#pen-plain');
  /* a finger that slides still colours the part it began on */
  { const [x, y] = await at(0); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y + 90, { steps: 4 }); await page.mouse.up(); expect((await st()).fills[0] === RED, 'sliding'); }
  /* pressing and waiting colours without letting go, and only once */
  { const u = (await st()).undo, [x, y] = await at(5); await page.mouse.move(x, y); await page.mouse.down(); await wait(420); const h = await st(); await page.mouse.up(); expect(h.fills[5] === RED && (await st()).undo === u + 1, 'press and wait'); await page.click('#btn-undo'); }
  /* eraser, undo, redo, keys */
  await page.click('#pen-eraser'); await tap(1); expect((await st()).fills[1] === '', 'rubbed out'); await page.click('#btn-undo'); expect((await st()).fills[1] === RED + 'd' && !(await page.isDisabled('#btn-redo')), 'undo'); await page.click('#btn-redo'); expect((await st()).fills[1] === '' && await page.isDisabled('#btn-redo'), 'redo');
  await page.keyboard.press('Control+z'); await page.keyboard.press('Control+z'); expect((await st()).fills[0] === BLUE, 'Ctrl+Z'); await page.keyboard.press('Control+y'); expect((await st()).fills[0] === RED, 'Ctrl+Y');
  await colour(YEL); expect((await page.getAttribute('#pen-eraser', 'aria-pressed')) === 'false', 'a colour puts the eraser down');
  /* own colour */
  await page.$eval('#pen-own', (e) => { e.value = '#123abc'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await tap(4); expect((await st()).fills[4] === '123abc' && (await say()) === t('own'), 'own colour');
  await A(() => { window.__appTest.ui.own = ''; const o = document.getElementById('pen-own'); o.value = '#7a5cff'; /* the browser's own colour window stays shut: it would swallow the keys that follow */ o.addEventListener('click', (e) => e.preventDefault(), { once: true }); o.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); expect((await st()).colour === '7a5cff', 'the first touch on "own colour" takes the colour it shows'); await page.$eval('#pen-own', (e) => { e.value = '#123abc'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  /* only with the keyboard: go to a part, colour it, rub it out */
  await page.focus('#paper [tabindex="0"]'); await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight'); const f = (await st()).focus; expect(f !== 0 && await page.isVisible('.cb-ring'), 'arrow moves and shows where'); await page.keyboard.press('Enter'); expect((await st()).fills[f] === '123abc', 'Enter colours'); await page.keyboard.press('Delete'); expect((await st()).fills[f] === '', 'Delete rubs out');
  /* start again is one step back */
  const before = (await st()).fills.join(); await page.click('#act-restart'); s = await st(); expect(s.fills.every((c) => !c) && (await say()) === t('cleared') && await page.isDisabled('#act-restart'), 'start again'); await page.click('#btn-undo'); expect((await st()).fills.join() === before, 'and back');
  /* many steps back */
  await A(() => { const a = document.querySelector('#pal [data-c="2fa84f"]'), b = document.querySelector('#pal [data-c="8a3fc7"]'), z = document.querySelector('#paper [data-p="5"]'); z.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, clientX: 1, clientY: 1 })); z.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 })); for (let i = 0; i < 400; i++) { (i % 2 ? a : b).click(); z.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); } });
  s = await st(); expect(s.undo > 400, 'steps: ' + s.undo); await A((n) => { for (let i = 0; i < n; i++) document.getElementById('btn-undo').click(); }, s.undo); s = await st(); expect(s.fills.every((c) => !c) && s.undo === 0 && await page.isDisabled('#btn-undo'), 'all the way back'); await A(() => { for (let i = 0; i < 20; i++) document.getElementById('btn-redo').click(); });

  /* ---------- bigger ---------- */
  await page.click('#btn-zoom'); s = await st(); expect(s.w < 200 && (await page.getAttribute('#btn-zoom', 'aria-label')) === t('zoom_out'), 'bigger'); { const u = s.undo, b = await page.locator('#paper').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 120, y, { steps: 5 }); await page.mouse.up(); const n = await st(); expect(n.x > s.x + 5 && n.undo === u, 'dragging moves the picture and colours nothing'); }
  await page.click('#btn-zoom'); expect((await st()).w === 400, 'whole picture'); await page.keyboard.press('+'); expect((await st()).w < 300, '+ key'); await page.keyboard.press('-'); expect((await st()).w > 399, '- key');

  /* ---------- finish, back to the pictures, kept after a reload ---------- */
  await colour(RED); for (let i = 0; i < 11; i++) if ((await st()).fills[i] !== RED) await tap(i); expect((await say()).includes(t('finished')) && await page.$eval('#btn-back', (e) => e.classList.contains('cb-glow')), 'finished');
  await page.reload(); await wait(500); s = await st(); expect(s.id === 'fish' && s.fills.every((c) => c === RED) && s.undo > 0, 'the open picture comes back with its steps'); await page.click('#btn-back');
  expect(await page.isVisible('#shelf') && (await page.getAttribute('.cb-card[data-id="fish"]', 'aria-label')).endsWith(t('st_done')) && (await page.$$(`.cb-card[data-id="fish"] path[fill="#${RED}"]`)).length === 11, 'small picture with the own colours');
  /* the phone's back button leads from the desk to the pictures */
  await open('kite'); await colour(YEL); await tap(0); await page.goBack(); await wait(200); expect(await page.isVisible('#shelf') && (await page.getAttribute('.cb-card[data-id="kite"]', 'aria-label')).endsWith(t('st_started')), 'browser back');
  /* and Forward leads into the picture again; Back out of it needs one step only */
  await page.goForward(); await wait(200); s = await st(); expect(s.id === 'kite' && s.fills[0] === YEL && await page.isVisible('#desk'), 'browser forward ' + s.id); await page.goBack(); await wait(200); expect(await page.isVisible('#shelf') && !(await st()).id, 'and back once more');
  /* the page is open twice: colours saved by the other window stay, and the small pictures show them */
  { const m = await A(() => { const S = window.EDU.store('colouring-book'), o = S.get('free', {}), n = window.__appTest.pics.find((p) => p.id === 'mango').parts.length; o.mango = Array(n).fill('2fa84f').join(','); S.set('free', o); return o.mango; }); await open('kite'); await colour(RED); await tap(1);
    const z = await A(() => window.EDU.store('colouring-book').get('free')); expect(z.mango === m && z.kite.includes(RED), 'the other window\'s picture is kept: ' + JSON.stringify(z).slice(0, 200));
    await A(() => window.dispatchEvent(new StorageEvent('storage', { key: 'edu.colouring-book.free' }))); expect((await st()).fills[1] === RED, 'the open picture stays'); await page.click('#btn-back'); expect((await page.getAttribute('.cb-card[data-id="mango"]', 'aria-label')).endsWith(t('st_done')), 'the other window\'s colours are in the small picture'); await wait(200); }

  /* ---------- by number ---------- */
  await page.click('#way-num'); expect((await page.$$('.cb-card i')).length === 0, 'the second book is empty'); await open('kite'); const pic = await A(() => { const p = window.__appTest.pic; return { num: p.num, used: p.used }; }); s = await st();
  expect(s.fills.every((c) => !c) && (await page.$$('#pal .cb-c')).length === pic.used.length && (await say()) === t('touch_num', { n: 1 }) && !(await page.isVisible('#pens')), 'by number opens');
  const wrong = pic.num.findIndex((n) => n === 2), right = pic.num.indexOf(0); await tap(wrong); s = await st(); expect(!s.fills[wrong] && (await say()) === t('this_is', { n: 3 }) && await page.$eval('#pal .cb-c:nth-child(3)', (e) => e.classList.contains('cb-hey')), 'a hint, nothing coloured');
  await page.keyboard.press('3'); await tap(wrong); expect((await st()).fills[wrong] === pic.used[2], 'number key and the right part'); await page.click('#pal .cb-c:nth-child(1)'); await tap(right); expect((await st()).fills[right] === pic.used[0], 'right colour');
  await page.click('#btn-undo'); expect(!(await st()).fills[right], 'undo'); for (let n = 0; n < pic.used.length; n++) { if (await page.isVisible('#pal')) await page.click(`#pal .cb-c:nth-child(${n + 1})`); for (let i = 0; i < pic.num.length; i++) if (pic.num[i] === n && !(await st()).fills[i]) await tap(i); }
  s = await st(); expect(s.fills.every((c, i) => c === pic.used[pic.num[i]]) && await page.isVisible('#end') && !(await page.isVisible('#pal')) && (await say()).includes(t('finished')), 'finished by number'); await page.click('#end-next'); s = await st(); expect(s.id === 'butterfly' && await page.isVisible('#pal'), 'next picture ' + s.id);
  expect(await A(() => window.__appTest.books.free.kite.filter(Boolean).length) === 2, 'the free book is untouched');

  /* ---------- picture file, share, paper ---------- */
  await page.click('#btn-back'); await page.click('#way-free'); await open('peacock'); await colour(BLUE); await page.click('#pen-dots'); await tap(0);
  const file = async (id) => { const [d] = await Promise.all([page.waitForEvent('download'), page.click(id)]); return [d.suggestedFilename(), fs.readFileSync(await d.path())]; };
  const [fn, buf] = await file('#act-save'); expect(fn === 'colouring-book-peacock.png' && buf.readUInt32BE(16) === 2000 && buf.readUInt32BE(20) === 2000, 'PNG ' + fn);
  const px = await A(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 2000; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const seen = new Set(); for (let y = 300; y < 460; y += 4) for (let x = 120; x < 300; x += 4) seen.add([...g.getImageData(x, y, 1, 1).data].join()); return { corner: [...g.getImageData(4, 4, 1, 1).data].join(), n: seen.size, blue: seen.has('47,127,230,255') }; }, buf.toString('base64'));
  expect(px.corner === '255,255,255,255' && px.blue && px.n >= 2, 'white paper, blue dots: ' + JSON.stringify(px));
  await A(() => { navigator.canShare = () => true; navigator.share = (d) => { window.__shared = d.files[0].name + ' ' + (d.files[0].size > 20000); return Promise.resolve(); }; }); await page.click('#act-share'); await page.waitForFunction(() => window.__shared); expect(await A(() => window.__shared) === 'colouring-book-peacock.png true', 'share');
  await A(() => { window.__prints = 0; window.print = () => { window.__prints++; }; }); const sheets = () => A(() => ({ n: document.querySelectorAll('.cb-sheet').length, txt: document.querySelectorAll('#cb-print text').length, dots: document.querySelectorAll('#cb-print pattern').length, who: document.querySelectorAll('.cb-who').length, prints: window.__prints }));
  await page.click('#act-print'); await wait(150); let q = await sheets(); expect(q.n === 1 && q.dots === 1 && !q.who && q.prints === 1, 'print with colours ' + JSON.stringify(q)); await page.click('#act-empty'); await wait(150); q = await sheets(); expect(q.n === 1 && !q.dots && q.who === 1 && !q.txt && q.prints === 2, 'print the empty page ' + JSON.stringify(q));
  await page.click('#btn-back'); await page.click('#btn-pages'); expect(await page.isDisabled('#pages-go'), 'nothing chosen'); await page.click('#pages-all'); expect((await page.textContent('#pages-go')).includes('24'), 'all'); await page.click('#pages-none'); for (const id of ['mango', 'tiger', 'stall']) await page.check(`.cb-pages input[value="${id}"]`); await page.click('#pages-go'); await wait(150); q = await sheets(); expect(q.n === 3 && q.who === 3 && !(await page.$('.edu-modal')), 'three empty pages ' + JSON.stringify(q));
  const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString('latin1'); expect((pdf.match(/\/Type\s*\/Page\b/g) || []).length === 3, 'three sheets of paper, not ' + (pdf.match(/\/Type\s*\/Page\b/g) || []).length);
  await page.click('#way-num'); await page.click('#btn-pages'); await page.check('.cb-pages input[value="kite"]'); await page.click('#pages-go'); await wait(150); q = await sheets(); expect(q.n === 1 && q.txt === 10, 'pages with numbers'); await page.click('#way-free');

  /* ---------- on a phone, with fingers: every part of the finest pictures can be touched, two fingers make it bigger ---------- */
  const ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), p = await ctx.newPage(); await p.route(/fonts\.g/, (x) => x.abort());
  try {
    await p.goto(page.url()); await p.waitForTimeout(500);
    for (const id of ['peacock', 'train']) {
      await p.evaluate((i) => document.querySelector(`.cb-card[data-id="${i}"]`).click(), id); const n = r.n[id]; for (let i = 0; i < n; i++) { const [x, y] = await at(i, p); await p.touchscreen.tap(x, y); }
      const z = await st(p); expect(z.fills.every(Boolean), id + ' on a phone: parts not reached ' + z.fills.map((c, i) => c ? '' : i).filter(String)); expect(await A(() => document.documentElement.scrollHeight - innerHeight < 3 && document.documentElement.scrollWidth <= innerWidth, null, p), 'the desk fits the phone'); if (id === 'peacock') await p.tap('#btn-back');
    }
    const cdp = await ctx.newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }), u = (await st(p)).undo;
    await touch('touchStart', [[150, 250], [230, 330]]); for (let i = 1; i < 7; i++) await touch('touchMove', [[150 - i * 10, 250 - i * 10], [230 + i * 10, 330 + i * 10]]); await touch('touchEnd', []); const z = await st(p); expect(z.w < 300 && z.undo === u, 'two fingers: ' + z.w + ', steps ' + u + ' ' + z.undo);
    /* the first finger waited and coloured, then the second one came: the colour is taken back */
    await p.tap('#btn-zoom'); await p.tap(`#pal [data-c="${BLUE}"]`); const f0 = (await st(p)).fills.join(); await touch('touchStart', [[150, 250]]); await p.waitForTimeout(420); const held = (await st(p)).fills.join(); await touch('touchStart', [[150, 250], [230, 330]]); for (let i = 1; i < 7; i++) await touch('touchMove', [[150 - i * 10, 250 - i * 10], [230 + i * 10, 330 + i * 10]]); await touch('touchEnd', []);
    const y = await st(p); expect(held !== f0 && y.fills.join() === f0 && y.w < 300, 'hold, then two fingers: ' + (held !== f0) + ' ' + (y.fills.join() === f0) + ' ' + y.w);
    await p.tap('#btn-more'); expect(await p.isVisible('#act-restart'), 'the sheet with save, share, print'); await p.tap('#act-restart'); expect((await st(p)).fills.every((c) => !c) && !(await p.$('.edu-modal')), 'start again from the sheet'); await p.tap('#btn-more'); expect((await p.$$('.edu-modal .cb-acts .btn')).length === 5, 'the sheet opens again');
    /* Urdu has the highest header, Tamil the longest words: nothing sticks out, down or sideways */
    for (const [l, w, h] of [['ur', 390, 844], ['ur', 360, 640], ['ta', 1000, 700]]) {
      await p.setViewportSize({ width: w, height: h }); await p.goto(page.url().split(/[?#]/)[0] + '?lang=' + l); await p.waitForTimeout(500); if (!await p.isVisible('#desk')) await p.click('.cb-card[data-id="cow"]'); await p.waitForTimeout(200);
      const o = await p.evaluate(() => { const e = document.documentElement; return [e.scrollWidth - innerWidth, e.scrollHeight - innerHeight]; }); expect(o[0] < 2 && o[1] < 3, l + ' ' + w + 'x' + h + ' sticks out by ' + o);
    }
  } finally { await ctx.close(); }

  /* ---------- a big screen: the paper uses the height ---------- */
  { const old = page.viewportSize(); await page.setViewportSize({ width: 1920, height: 1080 }); await wait(200); await open('village'); const b = await page.locator('#paper').boundingBox(); expect(b.width > 900 && Math.abs(b.width - b.height) < 40, 'paper on a big screen ' + JSON.stringify(b)); await page.setViewportSize(old); await wait(150);
    /* nothing can be saved (storage full or closed): the person is told, once, and can go on */
    await A(() => { const k = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw Error('full'); }; window.__put = () => { Storage.prototype.setItem = k; }; }); await colour(BLUE); await tap(0); expect((await st()).fills[0].startsWith(BLUE) && (await page.textContent('body')).includes(t('save_failed')), 'told that saving fails'); await A(() => window.__put()); await page.click('#btn-back'); await wait(150); }

  /* ---------- damaged saved data ---------- */
  await A(() => { const s = window.EDU.store('colouring-book'); window.__appTest.ui.open = ''; s.set('free', { fish: 'zz,1', kite: 5, mango: ['x'], tiger: '<b>,'.repeat(9) }); s.set('num', 'no'); s.set('hist', { key: 'free:nothing', undo: 3 }); s.set('ui', { mode: 7, open: 'nobody', colour: '<b>', pat: 'q', own: 1 }); }); await page.reload(); await wait(400);
  s = await st(); expect(s.mode === 'free' && !s.id && s.colour === RED && await A(() => Object.values(window.__appTest.books.free).every((a) => a.every((c) => c === ''))), 'damaged data is left out'); await open('tiger'); await tap(0); expect((await st()).fills[0] === RED, 'and it still colours'); await page.click('#btn-back');
};
