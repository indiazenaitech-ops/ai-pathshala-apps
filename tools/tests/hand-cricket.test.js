/* Interaction test for Hand Cricket (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const T = (f, a) => page.evaluate(f, a), text = async (s) => (await page.textContent(s)).trim(), G = () => T(() => JSON.parse(JSON.stringify(window.__gameTest.g()))), rest = () => page.waitForFunction(() => !window.__gameTest.busy(), null, { timeout: 8000 });
  const cpu = (n) => T((x) => window.__gameTest.set(x), n), tap = async (n) => { await page.click('#pad [data-n="' + n + '"]'); await rest(); }, ball = async (you, it) => { await cpu(it); await tap(you); };

  /* the computer's number is fixed before the tap, and is the one that is shown */
  await page.click('#r-wk [data-v="1"]'); await page.click('#btn-play'); expect((await text('#big')) === t('toss_h') && await page.isHidden('#pad'), 'toss'); await page.click('#b-odd'); const set = await T(() => window.__gameTest.cpu()); await tap(1); expect((await G()).last[1] === set, 'the number was fixed before the tap');
  /* toss lost: the computer decides */
  await page.click('#btn-change'); await page.click('#btn-play'); await page.click('#b-odd'); await ball(2, 4); let g = await G(); expect(g.ph === 'told' && (await text('#big')).includes('= 6') && (await text('#small')).includes(t(g.x)), 'the computer chose'); await page.click('#b-go'); g = await G(); expect(g.ph === 'play' && g.m.first === (g.x === 'opt_bat' ? 1 : 0), 'its choice is kept');

  /* toss won, bat first: 4 and 6, then out; target 11 */
  await page.click('#btn-change'); await page.click('#btn-play'); await page.click('#b-even'); await ball(3, 5); expect((await text('#small')) === t('choose_p'), 'toss won'); await page.click('#b-bat'); expect((await text('#small')) === t('bat_p'), 'you bat');
  await ball(4, 1); expect((await text('#big')) === '+4' && (await text('#c0')).includes('4/0'), 'four runs'); await ball(6, 2); expect((await text('#c0')).includes('10/0') && (await page.$$('.bl')).length === 2, 'ten');
  await page.reload(); await page.waitForTimeout(300); expect((await text('#c0')).includes('10/0'), 'match kept after a reload'); await ball(5, 5); expect((await text('#big')) === t('out_h') && (await text('#c0')).includes('10/1') && (await text('#info')).includes('11') && (await text('#small')) === t('bowl_p'), 'out, target 11');
  /* the batter's own number counts: the computer shows 6, you 1 */
  await ball(1, 6); expect((await text('#c1')).includes('6/0') && (await text('#info')).includes(t('need_n', { n: 5 })), 'needs 5'); await ball(2, 2); expect((await text('#big')) === t('win_you') && (await text('#small')).includes(t('best_l', { n: 10 })), 'you won, best 10'); let s = await T(() => window.__gameTest.s()); expect(s.w === 1 && s.l === 0 && s.t === 0, 'score book');

  /* losing and a tie, with the limit of one over */
  await page.click('#b-change'); await page.click('#r-ov [data-v="1"]'); await page.click('#r-wk [data-v="3"]'); await page.click('#btn-play'); await page.click('#b-even'); await ball(1, 1); await page.click('#b-bat'); expect((await text('#info')) === t('balls_n', { n: 6 }), 'six balls'); for (let i = 0; i < 6; i++) await ball(1, 2); g = await G(); expect(g.m.inn === 1 && g.m.s[0].r === 6, 'the over is up'); for (let i = 0; i < 6; i++) await ball(2, 1); expect((await text('#big')) === t('res_tie'), 'tie');
  await page.click('#b-again'); await page.click('#b-even'); await ball(1, 1); await page.click('#b-bowl'); await ball(1, 6); for (let i = 0; i < 3; i++) await ball(3, 3); g = await G(); expect(g.m.inn === 1 && g.m.s[0].r === 6, 'three wickets'); for (let i = 0; i < 3; i++) await ball(2, 2); expect((await text('#big')) === t('win_cpu'), 'the computer won'); s = await T(() => window.__gameTest.s()); expect(s.w === 1 && s.l === 1 && s.t === 1, 'three results');

  /* what it noticed: the bars add up to the balls played; it can forget */
  const seen = await T(() => [...document.querySelectorAll('.bars small')].reduce((a, x) => a + +x.textContent, 0)); expect(seen === s.bat.length + s.bowl.length && seen > 12, 'bars ' + seen); await page.click('#ai-x'); expect((await text('#ai-b')) === t('ai_none') && await page.isHidden('#ai-x'), 'forgotten');
  expect(await T(() => { const E = window.HandCricket, m = E.start({ lvl: 'hard', wk: 1, balls: 0 }); m.first = 0; let n = 0; for (let i = 0; i < 400; i++) if (E.pick(m, 'bowl', '6666666666') === 6) n++; return n; }) > 280, 'it learns a habit');

  /* two players: the first number stays hidden */
  await page.click('#b-change'); await page.click('#r-opp [data-v="two"]'); expect(await page.isHidden('#f-lvl') && await page.isHidden('#ai'), 'no computer'); await page.click('#btn-play'); await page.click('#b-odd'); await page.click('#pad [data-n="4"]'); expect((await text('#small')) === t('pass_p', { name: t('p2') }) && !(await page.getAttribute('#h0', 'aria-label')).includes('4') && (await page.$$('#pad :focus')).length === 0, 'hidden'); expect(await T(() => new Set([...document.querySelectorAll('.num')].map((b) => { const c = getComputedStyle(b); return c.backgroundColor + c.borderColor + c.boxShadow + c.transform; })).size) === 1, 'the tapped button looks like the others'); await tap(2); expect((await text('#small')) === t('toss_w', { name: t('p2') }), 'player 2 won the toss'); await page.click('#b-bat');
  await page.keyboard.press('3'); await page.keyboard.press('5'); await rest(); g = await G(); expect(g.m.first === 1 && g.m.s[0].r === 5 && (await text('#c1')).includes('5/0'), 'keys, player 2 bats'); await page.click('#btn-snd'); expect((await text('#btn-snd')) === t('snd_off'), 'sound off'); await page.click('#btn-change'); expect(await page.isVisible('#setup'), 'settings again');
};
