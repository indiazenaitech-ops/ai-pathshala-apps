/* Interaction test for Crochet Chart & Row Counter (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const T = (f, a) => page.evaluate(f, a), text = async (s) => (await page.textContent(s)).trim(), cur = () => T(() => window.__appTest.cur()), set = (id, v) => T(([i, x]) => { const n = document.getElementById(i); n.value = x; n.dispatchEvent(new Event(n.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, v]);
  /* the rules: every way of working makes every stitch once */
  const wrong = await T(() => { const E = window.CrochetEngine, p = { w: 4, h: 3, pal: ['#ffffff', '#ff0000'], cells: 'aabbabbbaaab' }, r = (o, n) => JSON.stringify(E.runs(Object.assign({}, p, o), n)), out = []; if (r({ way: 'rows' }, 1) !== '[[1,1],[0,3]]' || r({ way: 'rows' }, 2) !== '[[0,1],[1,3]]') out.push('rows'); if (r({ way: 'round' }, 2) !== '[[1,3],[0,1]]') out.push('round'); if (r({ way: 'cross' }, 1) !== '[[0,2],[1,2]]') out.push('cross'); if (r({ way: 'rows', left: true }, 1) !== '[[0,3],[1,1]]') out.push('left'); return out.join(); });
  expect(!wrong, 'rows read wrongly: ' + wrong);

  /* counter only */
  expect(await page.isVisible('#none'), 'empty at first'); await page.click('#btn-count'); expect(await page.isHidden('#cells') && (await text('#num')) === '1', 'new counter');
  await set('every', '3'); await set('goal', '4'); await page.click('#st-plus'); await page.click('#st-plus'); expect((await text('#st')) === '2', 'stitches');
  await page.click('#btn-done'); expect((await text('#num')) === '2' && (await text('#st')) === '0' && await page.isHidden('#say'), 'row 2, stitches from 0');
  await page.click('#btn-done'); expect((await text('#say')) === t('remind', { n: 3 }), 'special row');
  await page.click('#btn-back1'); expect((await text('#num')) === '2' && await page.isHidden('#say'), 'one back');
  for (let i = 0; i < 3; i++) await page.click('#btn-done');
  expect((await text('#say')) === t('finished') && await page.isDisabled('#btn-done'), 'finished');
  await page.fill('#name', 'Scarf <b>'); await page.fill('#notes', 'ch 20, turn'); await page.reload(); await page.waitForTimeout(300);
  expect((await page.inputValue('#name')) === 'Scarf <b>' && (await page.inputValue('#notes')) === 'ch 20, turn' && (await text('#num')) === '✓', 'kept after a reload');
  await page.click('#btn-all'); expect((await text('#cards b')) === 'Scarf <b>', 'name shown as text');

  /* empty chart: draw, fill, undo, follow */
  const go = '.modal .btn-primary, [role="dialog"] .btn-primary';
  await page.click('#btn-blank'); await page.fill('#bw', '6'); await page.fill('#bh', '5'); await page.click(go);
  let p = await cur(); expect(p.w === 6 && p.h === 5 && await page.isVisible('#tools'), 'empty chart in drawing mode');
  const spot = async (x, y) => { await page.locator('#chart').scrollIntoViewIfNeeded(); return T(([a, b]) => { const c = document.getElementById('chart'), r = c.getBoundingClientRect(), k = +c.dataset.cell; return [r.left + 30 + (a + 0.5) * k, r.top + 2 + (b + 0.5) * k]; }, [x, y]); };
  const click = async (x, y) => { const [a, b] = await spot(x, y); await page.mouse.click(a, b); await page.waitForTimeout(280); };
  await click(5, 4); p = await cur(); expect(p.cells === 'a'.repeat(29) + 'b', 'one stitch: ' + p.cells);
  const [a, b] = await spot(0, 0), [c, d] = await spot(5, 0); await page.mouse.move(a, b); await page.mouse.down(); await page.mouse.move(c, d); await page.mouse.up();
  p = await cur(); expect(p.cells.startsWith('bbbbbba'), 'a drawn line has no gaps: ' + p.cells); await page.waitForTimeout(280);
  await page.click('#btn-fill'); await click(2, 2); p = await cur(); expect(p.cells === 'b'.repeat(30), 'filled');
  await page.click('#btn-undo'); await page.click('#btn-undo'); p = await cur(); expect(p.cells === 'a'.repeat(29) + 'b', 'two undone'); await page.click('#btn-draw');
  const row = async () => (await text('#step .runs')).replace(/\s/g, '');
  expect((await text('#step')).includes(t('dir_rl')) && (await row()) === 'B×1A×5', 'row 1 from the right');
  await page.check('#left'); expect((await text('#step')).includes(t('dir_lr')) && (await row()) === 'A×5B×1', 'left hand'); await page.uncheck('#left');
  await set('way', 'cross'); expect((await row()) === 'A×6', 'cross stitch starts at the top'); await set('way', 'rows');
  await set('s10', '20'); await set('r10', '25'); expect((await text('#dims')).includes(t('size_n', { w: 3, h: 2 })), 'size: ' + await text('#dims'));
  await T(() => window.__appTest.sheet()); expect((await page.$$('#sheet .all li')).length === 5, 'print list');
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#btn-png')]); expect(/\.png$/.test(file.suggestedFilename()), 'picture saved'); await page.click('#btn-all');

  /* photo: a red square on white, two colours */
  await T(() => { const k = document.createElement('canvas'); k.width = k.height = 200; const g = k.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 200, 200); g.fillStyle = '#cc2222'; g.fillRect(50, 50, 100, 100); window.__appTest.load(k); });
  await set('pw', '20'); await set('pk', '4'); await page.waitForTimeout(200); await page.click('#btn-make'); p = await cur();
  expect(p.w === 20 && p.h === 20 && p.pal.join() === '#ffffff,#cc2222' && [...p.cells].filter((x) => x === 'b').length === 100, 'photo chart: ' + p.pal + ' ' + p.w + 'x' + p.h);
  expect((await text('#counts')).includes('300 (75%)') && (await text('#counts')).includes('100 (25%)'), 'colour counts');
  const wide = () => T(() => { const k = document.getElementById('chart'), c = +k.dataset.cell; return [c, Math.abs(k.getBoundingClientRect().width - 20 * c - 60) < 1.5]; });
  await page.click('#btn-draw'); const small = await wide(); await page.click('#btn-big'); const big = await wide(); expect(small[1] && big[1] && big[0] >= 24 && big[0] > small[0] * 1.4, 'the bigger chart is really bigger: ' + small + ' ' + big);
  await click(9, 9); p = await cur(); const now = p.cells[189]; await page.click('#pal button:nth-child(1)'); await click(9, 9); p = await cur(); expect(now === 'b' && p.cells[189] === 'a', 'a tap on the big chart hits the right stitch'); await page.click('#btn-big');
  await page.click('#btn-all'); expect((await page.$$('#cards .item')).length === 3, 'three projects');
  await page.click('#cards .item:first-child > .btn'); await page.click(go); expect((await page.$$('#cards .item')).length === 2, 'project taken away');
  await page.setInputFiles('#file', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('nothing') }); await page.waitForTimeout(300); expect(await page.isHidden('#v-photo'), 'a broken photo is refused');
};
