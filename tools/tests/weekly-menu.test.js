/* Interaction test for the Weekly Menu Maker (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const menu = () => page.evaluate(() => window.__appTest.menu()), text = async (s) => (await page.textContent(s)).trim(), lang = await page.evaluate(() => EDU.lang);
  const plan = async () => { if (!await page.$('#plan[open]')) await page.click('#plan-s'); }; const shut = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(150); };
  expect(!await page.isVisible('#out') && !await page.isVisible('#veg-box'), 'starts empty');
  await page.selectOption('#diet', 'jain'); await page.click('#btn-make'); let M = await menu();
  expect(M.days.length === 7 && M.days.every((d) => d.b.length && d.l.length === 3 && d.d.length && !d.t), 'seven days, three meals');
  const bad = await page.evaluate(() => window.__appTest.menu().days.flatMap(window.MenuEngine.dayIds).filter((id) => !window.MenuEngine.allowed(id, 'jain'))); expect(!bad.length, 'only Jain dishes: ' + bad);
  expect(!await page.$('#i-onion') && !await page.$('#i-potato'), 'no onion or potato to buy'); expect((await page.$$('.day[open]')).length === 2, 'today and tomorrow are open');

  const was = M.days[0].d[0].id; await page.click('#s-0d0'); M = await menu(); expect(M.days[0].d[0].id !== was, 'another dish'); const seen = new Set([was, M.days[0].d[0].id]); await page.click('#s-0d0'); M = await menu(); expect(!seen.has(M.days[0].d[0].id), 'a third one, not the first again');
  await page.click('#n-0b0'); expect(/recipe-finder\/(index\.html)?#r=/.test(await page.getAttribute('#d-recipe', 'href')), 'link to the recipe'); await page.fill('#d-own', '<b>Khichdi</b>'); await page.click('.ownf [type=submit]'); M = await menu(); expect(M.days[0].b[0].own === '<b>Khichdi</b>' && (await text('#n-0b0')).includes('<b>Khichdi</b>'), 'own dish'); await page.waitForTimeout(150);
  await page.click('#n-1l0'); await page.check('#d-keep'); await shut(); const kept = (await menu()).days[1].l[0].id; expect((await text('#n-1l0')).startsWith('📌'), 'marked as kept');
  await plan(); await page.click('#btn-make'); M = await menu(); expect(M.days[1].l.some((x) => x.id === kept) && M.days[1].l.length === 3 && M.days[0].b.length === 1 && M.days[0].b[0].own, 'kept dishes stay in a new menu'); expect(await page.isVisible('#undo'), 'can be undone');
  await page.click('#a-0b'); await page.selectOption('#d-pick', { index: 1 }); expect((await menu()).days[0].b.length === 2, 'dish added'); await page.waitForTimeout(150);
  await page.click('#n-0b0'); await page.click('#d-del'); expect((await menu()).days[0].b.length === 1, 'dish deleted'); await page.waitForTimeout(150); await page.click('#btn-undo'); expect((await menu()).days[0].b.length === 2, 'undone');

  /* sixteen weeks: a dish that needs soaking has its reminder on the day before */
  await plan(); await page.selectOption('#diet', 'veg'); await plan(); await page.click('#btn-make'); const soak = await page.evaluate(() => { const E = window.MenuEngine; let n = 0; for (let k = 0; k < 16; k++) { const w = E.make(Array.from({ length: 7 }, (_, i) => ({ wd: i })), { diet: 'veg', reg: '', meals: ['b', 'l', 'd'], veg: [] }); w.forEach((d, i) => ['b', 'l'].forEach((m) => d[m].forEach((x) => { if (window.MENU.dishes[x.id].h >= 4) { if (!i || !E.soak(w, i - 1).some((s) => s.id === x.id && s.when === 'today')) n += 1000; n++; } }))); } return n; }); expect(soak > 0 && soak < 1000, 'soaking reminders: ' + soak);
  const box = (await page.getAttribute('#shop-list input', 'id')), item = await text('label[for="' + box + '"]'); await page.check('#' + box); await page.click('#btn-shop'); expect(!(await text('#msg')).split('\n').includes('☐ ' + item), 'what is at home is not sent'); await shut();
  await page.click('#btn-send'); await page.selectOption('#to', 'ta'); const ta = await page.evaluate(() => window.__appTest.names[window.__appTest.menu().days[0].l[0].id].ta); expect((await text('#msg')).includes(ta) && await page.getAttribute('#msg', 'lang') === 'ta', 'menu in Tamil'); const all = (await text('#msg')).length; await page.click('.sendbox [data-k="today"]'); expect((await text('#msg')).length < all / 3, 'only today'); await page.selectOption('#to', lang); await shut();

  await plan(); await page.selectOption('#diet', 'nonveg'); expect(await page.isVisible('#veg-box'), 'days without meat'); for (const k of [0, 1, 2, 3, 4, 5, 6]) await page.click('#veg [data-k="' + k + '"]'); await page.click('#meals [data-k="t"]'); await plan(); await page.click('#btn-make'); M = await menu();
  expect(M.days.every((d) => d.t && d.t.length) && await page.evaluate(() => window.__appTest.menu().days.flatMap(window.MenuEngine.dayIds).every((id) => window.MENU.dishes[id].y === 'v')), 'tiffin added; no meat on those days');
  const save = JSON.stringify(await menu()); await page.reload(); await page.waitForTimeout(400); expect(JSON.stringify(await menu()) === save, 'kept after reload');
};
