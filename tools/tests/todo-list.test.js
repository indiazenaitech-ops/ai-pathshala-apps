/* Interaction test for the To-Do List (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const list = () => page.evaluate(() => window.__appTest.list()), text = async (s) => (await page.textContent(s)).trim(), iso = (n) => page.evaluate((k) => { const d = new Date(); d.setDate(d.getDate() + k); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }, n);
  const heads = () => page.$$eval('#list .sec h3', (h) => h.map((x) => x.textContent)), tickBox = async (name) => { const id = (await list()).find((x) => x.x === name && !x.done).id; await page.click('#c-' + id); };
  const today = await iso(0), last8 = await iso(-8);
  const r = await page.evaluate(() => { const E = window.TodoEngine; return [E.next({ r: 'd', d: '2026-12-20' }, '2026-12-22'), E.next({ r: 'w', d: '2026-12-08' }, '2026-12-22'), E.next({ r: 'm', d: '2027-02-28', a: '2027-01-31' }, '2027-02-28'), E.next({ r: 'y', d: '2028-02-29' }, '2028-02-29'), E.lines('1. Milk\n- [ ] Fee\n\n2 eggs').join('|')].join(' '); });
  expect(r === '2026-12-23 2026-12-29 2027-03-31 2029-02-28 Milk|Fee|2 eggs', 'dates: ' + r);

  await page.click('#n-form [type=submit]'); expect((await text('#n-err')) === t('err_what'), 'asks what to do');
  await page.fill('#n-what', '1. Milk\n2. <b>Fee</b>\n- [ ] Call'); await page.click('#n-form [type=submit]'); let L = await list(); expect(L.length === 3 && L[1].x === '<b>Fee</b>' && L[0].d === today, 'three tasks from three lines');
  await page.click('#more summary'); await page.fill('#n-what', 'Plants'); await page.selectOption('#n-rep', 'w'); await page.fill('#n-date', last8); await page.fill('#n-who', 'Asha'); await page.keyboard.press('Enter'); L = await list(); expect(L.length === 4 && L[3].r === 'w' && L[3].w === 'Asha' && L[3].d === last8, 'repeating task, added with Enter'); expect(await page.inputValue('#n-date') === today && await page.inputValue('#n-who') === '' && await page.inputValue('#n-rep') === '', 'the form starts fresh');
  await page.fill('#n-what', 'Paint'); await page.fill('#n-who', 'asha'); await page.click('#n-form [data-k="some_day"]'); await page.check('#n-star'); await page.click('#n-form [type=submit]');
  let h = await heads(); expect(h.join('|') === [t('late_h') + ' (1)', t('today') + ' (3)', t('some_day') + ' (1)'].join('|'), 'groups: ' + h);
  expect((await page.$$('#who .btn')).length === 2, 'one person, whatever the capitals');

  /* a weekly task from 8 days ago comes back on its own weekday, 6 days from now */
  await tickBox('Plants'); L = await list(); const p = L.find((x) => x.x === 'Plants' && !x.done); expect(p.d === await iso(6) && L.some((x) => x.done === today && x.p === p.id), 'moves on by itself: ' + p.d); expect((await text('#undo-t')).includes('Plants'), 'says so');
  await page.reload(); await page.waitForTimeout(400); L = await list(); expect(L.length === 6 && L.find((x) => x.id === p.id).d === p.d, 'kept after reload');
  await page.click('#done summary'); await page.click('#done li input'); L = await list(); expect(L.length === 5 && L.find((x) => x.id === p.id).d === last8, 'tick taken away: the old day is back');
  await page.click('#btn-move'); L = await list(); expect(L.find((x) => x.id === p.id).d === today, 'late ones moved to today'); await page.click('#btn-undo'); expect((await list()).find((x) => x.id === p.id).d === last8, 'undo');
  await page.click('#btn-move'); await tickBox('Plants'); expect((await list()).find((x) => x.id === p.id && !x.done).d === await iso(6), 'moving to today keeps the weekday');

  await tickBox('Milk'); L = await list(); expect(L.find((x) => x.x === 'Milk').done === today && await page.isVisible('#undo'), 'ticked');
  await page.click('#who .btn:nth-child(2)'); expect((await page.$$('#list .sec li')).length === 2, 'only this person'); const m = await page.evaluate(() => window.__appTest.text()); expect(m.includes('Asha') && m.includes('⭐ Paint') && !m.includes('Milk') && !m.includes('Fee'), 'message for one person: ' + m);
  await page.click('#btn-send'); expect((await page.getAttribute('#btn-wa', 'href')).includes('Paint'), 'WhatsApp link'); await page.keyboard.press('Escape'); await page.click('#who .btn:nth-child(1)');
  const call = (await list()).find((x) => x.x === 'Call').id; await page.click('[data-id="' + call + '"] .pen'); await page.fill('#e-what', 'Call home'); await page.fill('#e-date', await iso(1)); await page.click('#e-form [type=submit]'); L = await list(); expect(L.find((x) => x.id === call).x === 'Call home' && L.find((x) => x.id === call).d === await iso(1), 'changed'); expect((await text('[data-id="' + call + '"] small')).includes(t('tomorrow')), 'says tomorrow');
  await page.click('[data-id="' + call + '"] .pen'); await page.click('#e-form [type=button]:not([data-k])'); expect(!(await list()).some((x) => x.id === call), 'deleted'); await page.click('#btn-undo'); expect((await list()).some((x) => x.id === call), 'delete undone');
  await tickBox('<b>Fee</b>'); expect(await page.isVisible('#clear-today'), 'all done for today');
  if (!await page.$('#done[open]')) await page.click('#done summary'); await page.click('#btn-clear'); expect(!(await list()).some((x) => x.done), 'finished ones cleared');
};
