/* Interaction test for Team Building Activities (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const st = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__appTest.s())));
  const run = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__appTest.r())));
  const text = async (s) => (await page.textContent(s)).replace(/[\u2066-\u2069]/g, '').trim();
  const count = async (s) => (await page.$$(s)).length;
  const vis = (s) => page.isVisible(s);
  const wait = (ms) => page.waitForTimeout(ms || 80);

  /* ---- the collection itself ---- */
  const d = await page.evaluate(() => {
    const A = window.TEAM_ACTS, C = window.APP_CONTENT[EDU.lang].acts, E = window.TeamEngine, bad = [];
    A.forEach((a, i) => { const c = C[i]; if (!c || c[2].length < 3 || c[2].length > 6 || c[2].length !== a.t.length || c[4].length !== a.alt.length || !a.alt || a.q.length !== 2 || a.q[0] === a.q[1] || c.some((x) => !x.length)) bad.push(a.id); if (a.at.includes('c') !== a.alt.includes('c')) bad.push(a.id + ' call'); });
    let none = 0; for (const n of [2, 7, 25, 100]) for (const m of [5, 10, 15, 30, 45]) for (const at of ['r', 'c', 'o']) for (const k of ['', 'know', 'talk', 'solve', 'make', 'thank', 'energy']) { const f = E.find({ n, t: m, at, k }, {}); if (!f.fit.length && !f.near.length) none++; if (f.fit.some((x) => n < x.a.p[0] || n > x.a.p[1] || m < x.a.m[0] || m > x.a.m[1] || !x.a.at.includes(at))) none++; }
    const uneven = []; for (let n = 2; n <= 100; n++) for (const g of [2, 4, 5, 6]) { const z = E.split(Array.from({ length: n }), E.teams(n, g)).map((x) => x.length); if (Math.max(...z) - Math.min(...z) > 1 || Math.min(...z) < 2 || z.reduce((p, q) => p + q, 0) !== n) uneven.push(n + '/' + g); }
    return { n: A.length, names: new Set(C.map((c) => c[0])).size, bad, none, uneven };
  });
  expect(d.n >= 30 && d.names === d.n && !d.bad.length, 'activities: ' + JSON.stringify(d.bad));
  expect(!d.none && !d.uneven.length, 'every choice gives something that fits, teams are even: ' + d.none + ' ' + d.uneven.slice(0, 4));

  /* ---- choose ---- */
  const start = await count('#list .act');
  expect(start > 5 && !(await count('#list .df')), 'sensible first list: ' + start);
  await page.click('#f-m [data-v="30"]');
  await page.click('#f-at [data-v="o"]');
  await page.selectOption('#f-k', 'solve');
  let ids = await page.$$eval('#list .act', (l) => l.map((b) => b.dataset.id));
  expect(ids.includes('river') && !ids.includes('mirror') && !ids.includes('object'), 'outdoors, 30 minutes, solve: ' + ids);
  await page.fill('#f-n', '4');
  ids = await page.$$eval('#list .act:not(:has(.df))', (l) => l.map((b) => b.dataset.id));
  expect(!ids.includes('river') && ids.includes('rain'), 'river needs six people: ' + ids);
  /* nothing fits: the nearest, and what is different */
  await page.fill('#f-n', '100');
  await page.click('#f-m [data-v="45"]');
  await page.click('#f-at [data-v="c"]');
  await page.selectOption('#f-k', 'energy');
  expect((await text('#list h2')) === t('fit_0') && (await count('#list .act')) >= 3 && (await count('#list .df')) === await count('#list .act'), 'nearest ones say what is different');
  await page.click('#all');
  expect((await count('#list .act')) === d.n, 'all activities');
  await page.fill('#f-n', '9999');
  await page.press('#f-n', 'Tab');
  await wait(60);
  expect((await page.inputValue('#f-n')) === '100' && (await st()).n === 100, 'at most 100 people');
  await page.fill('#f-n', '');
  await page.press('#f-n', 'Tab');
  expect((await page.inputValue('#f-n')) === '100', 'an empty box keeps the number');

  /* ---- surprise, then one activity ---- */
  await page.fill('#f-n', '10');
  await page.click('#f-m [data-v="15"]');
  await page.click('#f-at [data-v="r"]');
  await page.selectOption('#f-k', '');
  await page.click('#surprise');
  const first = await text('#one h2');
  expect(first.length > 2 && !(await vis('#find')) && !(await page.$('#one-df')), 'a surprise that fits');
  await page.click('#again');
  expect((await text('#one h2')) !== first, 'another surprise');
  await page.click('#back');
  await page.waitForSelector('#find', { state: 'visible' });
  await page.click('[data-id="tower"]');
  expect((await count('#one .steps li')) === 4 && (await vis('#go')) && (await text('#one')).includes(t('safe_h')), 'tower: steps and safety');
  await page.click('#fav');
  await page.click('#to-plan');
  expect((await st()).fav.join() === 'tower' && (await st()).plan[0].min === 15, 'favourite and plan');

  /* ---- run: steps, clock, teams, points ---- */
  await page.click('#go');
  expect((await vis('#run')) && !(await vis('#r-time')) && (await page.evaluate(() => document.querySelector('#screen').inert)), 'get ready');
  await page.click('#r-teams');
  expect((await count('#tm-out li')) === 3, '10 people in teams of about 4');
  await page.fill('#tm-names', 'Asha\nRavi\n<b>Meena</b>\n\nJohn, Sara\nDev');
  await page.fill('#tm-k', '4');
  await page.press('#tm-k', 'Tab');
  const sizes = await page.evaluate(() => [...document.querySelectorAll('#tm-out .no-i18n')].map((x) => x.textContent.split(', ').length).sort().join());
  const all = await page.evaluate(() => [...document.querySelectorAll('#tm-out .no-i18n')].flatMap((x) => x.textContent.split(', ')).sort().join('|'));
  expect((await count('#tm-out li')) === 3 && sizes === '2,2,2', 'six names, at least two in a team: ' + sizes);
  expect(all.includes('<b>Meena</b>') && all.includes('Sara') && !(await count('#tm-out b b')), 'every name once, as text: ' + all);
  await page.click('#tm-x');
  await page.click('#r-pts');
  expect((await count('#pts .pt')) === 3, 'points for three teams');
  await page.click('#pts .pt:nth-child(2) button:last-of-type');
  await page.click('#pts .pt:nth-child(2) button:last-of-type');
  await page.click('#r-next');
  await page.click('#r-next');
  expect((await vis('#r-time')) && (await text('#r-clock')) === '1:30', 'planning time follows 15 minutes: ' + await text('#r-clock'));
  await page.click('#r-go');
  await wait(1300);
  const moving = await text('#r-clock');
  expect(moving === '1:29' || moving === '1:28', 'the clock runs: ' + moving);
  await page.click('#r-go');
  const still = await text('#r-clock');
  await wait(1200);
  expect((await text('#r-clock')) === still, 'and pauses');
  await page.click('#r-plus');
  expect((await page.evaluate(() => window.__appTest.clock().left)) > 145, 'one minute more');
  await page.evaluate(() => { const T = window.__appTest.clock(); T.left = 1; });
  await page.click('#r-go');
  await wait(1500);
  expect((await text('#r-up')) === t('times_up') && (await text('#r-clock')) === '0:00', 'time is up');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#run', { state: 'hidden' });
  expect((await vis('#one')) && !(await st()).done.tower, 'leaving early is not done');

  /* ---- a reload in the middle: carry on, points kept ---- */
  await page.reload();
  await page.waitForFunction(() => window.__appTest);
  await page.click('#cont');
  const r = await run();
  expect(r.items[0].id === 'tower' && r.s === 2 && r.pts[1] === 2 && (await text('#pts .pt:nth-child(2) b')) === '2', 'carried on: ' + JSON.stringify(r));
  await page.focus('#r-text');
  const [fwd, bck] = ['ArrowRight', 'ArrowLeft'];
  await page.keyboard.press(fwd);
  await page.keyboard.press(bck);
  await page.keyboard.press(fwd);
  await page.click('#r-next');
  await page.click('#r-next');
  expect((await text('#r-lab')) === t('ask_h') && (await count('#r-text p')) === 2, 'two questions to talk over');
  await page.click('#r-next');
  expect((await text('#r-text')).includes(t('well_done')) && (await st()).done.tower, 'done is written down');
  await page.click('#r-next');
  await page.waitForSelector('#run', { state: 'hidden' });
  expect(!(await vis('#cont')) && (await vis('#c-fav')) && (await vis('#c-new')), 'nothing left open');
  await page.click('#c-fav');
  expect((await count('#list .act')) === 1, 'only the favourite');
  await page.click('#c-fav');
  await page.click('#c-new');
  expect(!(await page.$('#list [data-id="tower"]')), 'done ones hidden');

  /* ---- a plan ---- */
  await page.click('#nav-plan');
  await page.click('#f-len [data-v="60"]');
  await page.click('#make');
  let s = await st();
  const sum = (p) => p.reduce((n, x) => n + (x.brk || x.min), 0);
  expect(sum(s.plan) === 60 && s.plan.some((x) => x.brk) && new Set(s.plan.map((x) => x.id)).size === s.plan.length, 'a plan of 60 minutes: ' + JSON.stringify(s.plan));
  await page.click('#undo-b');
  expect((await st()).plan.length === 1, 'undo brings my own plan back');
  await page.click('#make');
  s = await st();
  const [a, b] = s.plan;
  await page.click('#it0 .dn');
  let q = await st();
  expect(q.plan[0].id === b.id && q.plan[1].id === a.id, 'order changed');
  expect(await page.isDisabled('#it0 .up'), 'the first cannot go up');
  await page.click('#add-brk');
  await page.click('#it' + s.plan.length + ' .hi');
  expect((await st()).plan[s.plan.length].brk === 10 && (await count('#sum .bad')) === 1, '10 minutes too long');
  await page.click('#it' + s.plan.length + ' .rm');
  expect((await st()).plan.length === s.plan.length, 'break removed');
  const share = await page.evaluate(() => window.__appTest.planText());
  const names = await page.$$eval('#plan button.nm', (l) => l.map((x) => x.textContent));
  expect(names.length > 3 && names.every((n) => share.includes(n)) && share.includes(t('brk')) && /https:\/\//.test(share), 'the text to share');
  const paper = await page.evaluate(() => { window.dispatchEvent(new Event('beforeprint')); return [document.querySelectorAll('#paper section').length, document.querySelectorAll('#paper td').length]; });
  expect(paper[0] === names.length && paper[1] === s.plan.length * 2, 'the paper: ' + paper);

  /* the group changed after the plan was made: say which activities need another group */
  await page.evaluate(() => { window.__appTest.s().n = 2; });
  await page.click('#nav-plan');
  const warned = await count('#plan .pw');
  await page.evaluate(() => { window.__appTest.s().n = 10; });
  await page.click('#nav-plan');
  expect(warned > 0 && (await count('#plan .pw')) === 0, 'the plan notices another group size: ' + warned);

  /* the whole plan, one after the other */
  await page.click('#run-plan');
  let taps = 0, breaks = 0;
  while (taps < 90) { const x = await run(); if (x.end) break; if (x.items[x.i].brk) breaks++; await page.click('#r-next'); taps++; }
  s = await st();
  expect((await run()).end && breaks === 1 && s.plan.filter((x) => x.id).every((x) => s.done[x.id]), 'the plan runs to its end: ' + taps + ' taps');
  await page.click('#r-x');
  await page.waitForSelector('#run', { state: 'hidden' });
  await page.click('#clear');
  expect((await st()).plan.length === 0 && await vis('#plan-0'), 'plan cleared');

  /* ---- back and forward: one layer at a time, and forward opens it again ---- */
  await page.click('#nav-find');
  await page.click('#c-new');
  await page.click('#f-m [data-v="10"]');
  await page.click('[data-id="spoon"]');
  await page.goBack();
  await page.waitForSelector('#find', { state: 'visible' });
  await page.goForward();
  await page.waitForSelector('#one', { state: 'visible' });
  await page.click('#go');
  await page.goBack();
  await page.waitForSelector('#run', { state: 'hidden' });
  await page.goForward();
  await page.waitForSelector('#run', { state: 'visible' });
  await page.click('#r-teams');
  /* two people with the same name, then another name twice */
  await page.fill('#tm-names', 'Asha\nAsha\nRavi');
  await page.fill('#tm-names', 'Asha\nRavi\nRavi');
  expect((await page.evaluate(() => window.__appTest.names().slice().sort().join())) === 'Asha,Ravi,Ravi', 'the teams follow the names');
  await page.fill('#tm-names', '');
  await page.goBack();
  await page.waitForSelector('#teams', { state: 'hidden' });
  expect(await vis('#run'), 'back closes the team maker first');
  await page.click('#r-x');
  await page.waitForSelector('#run', { state: 'hidden' });
  await page.click('#back');
  await page.waitForSelector('#find', { state: 'visible' });

  /* on a call every step also says how it works on a call */
  await page.click('#f-at [data-v="c"]');
  await page.click('[data-id="spoon"]');
  await page.click('#go');
  await page.click('#r-next');
  expect((await text('#r-lab')) === t('step_n', { a: 1, b: 3 }) && (await text('#r-sub')).startsWith(t('alt_c')), 'the call version stands beside the step: ' + await text('#r-sub'));
  await page.click('#r-x');
  await page.waitForSelector('#run', { state: 'hidden' });
  await page.click('#back');
  await page.waitForSelector('#find', { state: 'visible' });

  /* a ready plan fills its time, also for a very small or a very big group, and never runs over */
  const plans = await page.evaluate(() => { const E = window.TeamEngine, bad = []; for (const n of [2, 3, 5, 10, 40, 100]) for (const at of ['r', 'c', 'o']) for (const len of [30, 60, 90]) for (let i = 0; i < 25; i++) { const p = E.plan(len, { n, at, t: 15, k: '' }, {}, Math.random), x = E.total(p); if (x > len || x < len - 10 || p.some((q) => q.id && (n < E.BY[q.id].p[0] || n > E.BY[q.id].p[1] || !E.BY[q.id].at.includes(at) || q.min < E.BY[q.id].m[0] || q.min > E.BY[q.id].m[1])) || new Set(p.filter((q) => q.id).map((q) => q.id)).size !== p.filter((q) => q.id).length) bad.push([n, at, len, x].join('/')); } return bad; });
  expect(!plans.length, 'plans fill the session: ' + plans.slice(0, 5));

  /* ---- broken saved data does no harm ---- */
  await page.evaluate(() => { EDU.store('team-activities').set('s', { n: 'x', t: 7, at: 9, k: {}, fav: ['nope', 'tower', 3], done: { tower: 'gestern', __proto__: 1 }, plan: [{ id: 'constructor' }, null, { brk: 'a' }, { id: 'spoon', min: 999 }], run: { items: 'no' }, names: 5 }); });
  await page.reload();
  await page.waitForFunction(() => window.__appTest);
  s = await st();
  expect(s.n === 10 && s.t === 15 && s.fav.join() === 'tower' && !Object.keys(s.done).length && s.plan.length === 2 && s.plan[1].min === 5 && !s.run, 'cleaned: ' + JSON.stringify(s));
};
