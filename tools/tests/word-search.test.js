/* Interaction test for the Word Search (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const state = () => page.evaluate(() => window.__gameTest.state()), grid = () => page.evaluate(() => window.__gameTest.grid()), cell = (i) => '#board [data-i="' + i + '"]';
  /* every word has 12 names; every grid in every language holds its words on a straight line */
  const bad = await page.evaluate(() => {
    const out = [], E = window.SearchEngine, W = window.WORDS; W.themes.forEach((x) => [x[1]].concat(x[2]).forEach((s) => { if (s.split('|').length !== 12 || s.split('|').some((w) => !w.trim())) out.push(s); }));
    for (const l of W.codes) for (let n = 1; n <= 50; n += 3) { const g = E.level(l, n); if (g.words.length < 4 || g.cells.some((c) => !c)) out.push(l + n); g.words.forEach((w) => { if (w.cells.map((c) => g.cells[c]).join('') !== E.letters(E.text(w.theme, w.i, l)).join('') || E.line(g.size, w.cells[0], w.cells[w.cells.length - 1]).join() !== w.cells.join()) out.push(l + n + ':' + w.i); }); }
    if (E.letters('ब्रह्मपुत्र').length !== 4 || E.letters('மாம்பழம்').length !== 5 || E.letters('ക്യാരറ്റ്').length !== 3) out.push('letters'); return out;
  });
  expect(bad.length === 0, 'grids: ' + bad.slice(0, 5).join(' / '));

  const drag = async (a, b) => { const p = await (await page.$(cell(a))).boundingBox(), q = await (await page.$(cell(b))).boundingBox(); await page.mouse.move(p.x + p.width / 2, p.y + p.height / 2); await page.mouse.down(); await page.mouse.move(q.x + q.width / 2, q.y + q.height / 2, { steps: 6 }); await page.mouse.up(); };
  const g = await grid(), end = (w) => w.cells[w.cells.length - 1]; await page.evaluate(() => document.getElementById('board').scrollIntoView({ block: 'center' }));
  await drag(g.words[0].cells[0], end(g.words[0])); let s = await state(); expect(s.found === 1 && (await page.$$('#words .got')).length === 1, 'found by dragging: ' + JSON.stringify(s));
  await drag(end(g.words[1]), g.words[1].cells[0]); expect((await state()).found === 2, 'dragging backwards counts too');
  await drag(g.words[1].cells[0], end(g.words[1])); expect((await state()).found === 2, 'a word counts once');
  /* two taps; a wrong pair of taps finds nothing; the same letter twice lets go */
  await page.click(cell(g.words[2].cells[0])); expect((await state()).first === g.words[2].cells[0] && (await page.textContent('#msg')) === t('last_l'), 'first letter chosen');
  await page.click(cell(end(g.words[2]))); expect((await state()).found === 3 && (await state()).first === -1, 'found with two taps');
  await page.click(cell(g.words[3].cells[0])); await page.click(cell(g.words[3].cells[0])); expect((await state()).first === -1, 'let go');
  /* hint, and the keyboard for the rest */
  await page.click('#btn-hint'); s = await state(); expect(s.hints === 1 && s.mark === g.words[3].cells[0] && !/[{}]/.test(await page.textContent('#msg')), 'hint marks the first letter');
  await page.reload(); await page.waitForFunction(() => window.__gameTest); s = await state(); expect(s.found === 3 && s.hints === 1, 'kept after a reload');
  for (const w of g.words.slice(3)) { await page.focus(cell(w.cells[0])); await page.keyboard.press('Enter'); await page.focus(cell(end(w))); await page.keyboard.press('Enter'); }
  s = await state(); expect(s.over && s.stars === 2 && s.max === 2 && await page.isVisible('#done'), 'all found: ' + JSON.stringify(s)); await page.click('#btn-next'); expect((await state()).key === 2, 'next level');

  /* letters in Tamil, list in the page's language; right to left in Urdu */
  await page.selectOption('#sel-grid', 'ta'); s = await state(); const ta = await grid(); expect(s.lang === 'ta' && ta.cells.every((c) => /[\u0B80-\u0BFF]/.test(c)), 'Tamil letters'); const lang = await page.evaluate(() => window.EDU.lang), name = await page.evaluate(([w, l]) => window.SearchEngine.text(w.theme, w.i, l), [ta.words[0], lang]);
  expect((await page.textContent('#words')).includes(name), 'list stays in the page language');
  await page.evaluate(() => document.getElementById('board').scrollIntoView({ block: 'center' })); await drag(ta.words[0].cells[0], end(ta.words[0])); expect((await state()).found === 1 && /[\u0B80-\u0BFF]/.test(await page.textContent('#words .got')), 'both languages shown when found');
  await page.selectOption('#sel-grid', 'ur'); const ur = await grid(), a = await (await page.$(cell(0))).boundingBox(), b = await (await page.$(cell(1))).boundingBox(); expect(a.x > b.x, 'Urdu runs from right to left'); await drag(ur.words[0].cells[0], end(ur.words[0])); expect((await state()).found === 1, 'found in Urdu');
  await page.selectOption('#sel-grid', lang); await page.click('#btn-daily'); s = await state(); expect(s.mode === 'daily' && s.found === 0 && s.lang === lang, 'daily'); await page.click('#btn-daily');
  await page.click('#btn-levels'); await page.click('.lvgrid [data-n="1"]'); expect((await state()).key === 1 && (await state()).found === 0, 'level 1 again');
  await page.click('#btn-daily'); const d = await grid(); await page.evaluate(() => document.getElementById('board').scrollIntoView({ block: 'center' })); for (const w of d.words.slice(0, 4)) await drag(w.cells[0], end(w)); await page.evaluate(() => window.scrollTo(0, 0));
};
