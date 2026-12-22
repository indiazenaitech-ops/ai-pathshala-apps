/* Interaction test for Score Sheet (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, expect, t }) {
  const st = () => page.evaluate(() => window.__appTest.state()), text = async (s) => (await page.textContent(s)).trim();
  const r = await page.evaluate(() => {
    const g = (low, limit, rows) => { const ids = ['a', 'b', 'c'], s = window.ScoreEngine.status({ ids, low, limit, rounds: rows.map((x) => Object.fromEntries(ids.map((i, k) => [i, x[k]]))) }); return [ids.map((i) => s.total[i]).join('/'), Object.keys(s.outAt).join(''), s.lead.join(''), s.order.join(''), s.dealer, s.ended].join(' '); };
    return [g(true, 101, [[80, 0, 20], [21, 10, 0]]), g(true, 101, [[0, 101, 5]]), g(true, 101, [[100, 100, 100], [5, 1, 9]]), g(false, 100, [[100, 100, 0]]), g(false, 100, [[100, 100, 0], [0, 5, 0]]), g(true, 0, [[-5, 3, 0]])];
  });
  expect(JSON.stringify(r) === JSON.stringify(['101/10/20 a b bca c false', '0/101/5 b a acb c false', '105/101/109 abc b bac  true', '100/100/0  ab abc b false', '100/105/0  b bac  true', '-5/3/0  a acb b false']), 'scoring rules: ' + JSON.stringify(r));

  await page.click('#btn-start'); expect((await text('#p-err')) === t('err_two'), 'asks for two players');
  await page.fill('#f-names', 'Asha, <b>Ravi</b>, Meena'); await page.click('#p-form .btn'); let s = await st(); expect(s.people.length === 3, 'three players'); await page.click('#people li:nth-child(3) [data-a="up"]'); s = await st(); expect(s.people[1].name === 'Meena', 'order changed'); await page.click('#people li:nth-child(2) [data-a="up"]');
  s = await st(); const id = s.people.map((p) => p.id); /* Meena, Asha, Ravi */ await page.click('#btn-start'); expect(await page.isVisible('#game') && await page.isHidden('#setup'), 'game starts');
  const put = async (a) => { for (let k = 0; k < a.length; k++) if (a[k] !== null) await page.fill('#e-' + id[k], String(a[k])); await page.click('#entry .btn-primary'); };
  await page.click('#entry .btn-primary'); expect((await text('#e-err')) === t('err_pts'), 'needs points'); await page.fill('#e-' + id[0], 'abc'); await page.click('#entry .btn-primary'); expect(await page.isVisible('#e-err'), 'numbers only');
  await page.click('#rows .er:nth-child(1) .q .btn:nth-child(3)'); await page.fill('#e-' + id[1], '12'); await page.click('#entry .btn-primary'); s = await st(); expect(s.game.rounds.length === 1 && s.game.rounds[0][id[0]] === 80 && s.game.rounds[0][id[2]] === 0, 'quick button and empty = 0'); expect((await text('#cards .pl:nth-child(2)')).includes(t('dealer_l')), 'the deal moves on');
  await put([30, 0, 5]); expect((await text('#cards .pl:nth-child(1)')).includes(t('out_l')) && (await page.$$('#rows .er')).length === 2, 'out at 101');
  await page.reload(); await page.waitForTimeout(400); expect((await page.$$('#rows .er')).length === 2, 'kept after reload');
  await put([null, 95, 0]); s = await st(); expect(await page.isVisible('#win') && (await text('#win-h')).includes(t('win_text', { name: '<b>Ravi</b>' })) && s.old.length === 1 && s.people[2].won === 1, 'winner and tally: ' + await text('#win-h'));
  /* correcting a round changes the winner, and the tally follows */
  await page.click('#tb [data-r="2"]'); await put([null, 3, 99]); s = await st(); expect((await text('#win-h')).includes('Asha') && s.old.length === 1 && s.people[2].won === 0 && s.people[1].won === 1, 'corrected');
  const m = await page.evaluate(() => window.__appTest.result()); expect(m.split('\n')[2] === '1. Asha: 15' && m.includes('Meena: 110'), 'message: ' + m);
  await page.click('#tb [data-r="2"]'); await page.click('#btn-del'); s = await st(); expect(await page.isHidden('#win') && s.old.length === 0 && s.game.rounds.length === 2, 'round deleted, game goes on'); await page.click('#btn-undo'); s = await st(); expect(await page.isVisible('#win') && s.people[1].won === 1, 'undo');
  await page.click('#btn-again'); s = await st(); expect(s.game.rounds.length === 0 && s.game.ids[0] === id[1] && s.old.length === 1, 'play again, next one deals');
  /* most points win, with minus points and no limit */
  await page.click('#btn-quit'); await page.click('[data-k="k_high"]'); await page.fill('#f-limit', '0'); await page.click('#btn-start'); await page.fill('#e-' + id[0], '7'); await page.fill('#e-' + id[1], '4'); await page.click('#rows .er:nth-child(1) .q .btn'); const neg = await page.inputValue('#e-' + id[1]); expect(neg === '-4', 'minus button: ' + neg); await page.click('#entry .btn-primary');
  s = await st(); expect(s.game.rounds[0][id[1]] === -4, 'minus points'); await page.click('#btn-finish'); s = await st(); expect((await text('#win-h')).includes('Meena') && s.old.length === 2, 'finished by hand'); expect(await page.isVisible('#past') && (await page.$$('#old li')).length === 2, 'earlier games');
  await page.click('#btn-clear'); expect(await page.isHidden('#past'), 'cleared'); await page.click('#btn-undo'); expect((await page.$$('#old li')).length === 2, 'cleared, undone');
};
