/* Interaction test for SWP & Retirement Calculator (run by tools/verify.js in en and hi). The thirty plans below were worked out by a second script of its own (decimals with 50 digits, month by month and
   with closed sums), not with the tool's engine. 50,000 less 1,000 a month at 10% is the worked example of a public SWP calculator (groww.in/calculators/swp-calculator, looked up on 1 January 2027). */
/* savings, first amount, rise, growth: months, a smaller last amount, taken out in all, left after 60 years, bad start [months, later growth] or 0 = too short; and for n months: savings needed, first amount */
const PLANS = [[5000000,30000,6.0,8.0,205,6970.01,10163606.72,0.0,[157,10.4205],300,6789021.32,22094.4954],
    [500000,2500,2.5,5.0,263,3944.99,861432.76,0.0,[208,6.5899],300,550774.96,2269.5295],
    [50000,1000,0.0,10.0,65,240.22,64240.22,0.0,0,24,21851.45,2288.1782],
    [1000000,10000,0.0,0.0,100,0,1000000.0,0.0,0,120,1200000.0,8333.3333],
    [1000000,9000,5.0,0.0,94,6687.95,1000000.0,0.0,0,150,1816025.91,4955.8764],
    [2500000,20000,6.0,7.5,142,1757.57,3936645.54,0.0,[113,11.4237],240,3984340.97,12549.1268],
    [10000000,50000,5.0,8.0,290,155021.61,27017475.93,0.0,[208,9.6498],360,11484642.25,43536.4018],
    [7500000,60000,7.0,9.0,147,112061.03,13262008.94,0.0,[113,12.8362],180,8928598.79,50399.8455],
    [300000,1500,0.0,4.0,329,214.23,492214.23,0.0,[242,5.1271],480,360100.85,1249.6499],
    [1200000,4000,3.0,6.0,577,5616.09,5017219.1,0.0,[374,6.7005],360,934510.69,5136.3778],
    [850000,3500,2.0,4.5,344,582.06,1599387.99,0.0,[266,5.6227],420,970246.13,3066.2323],
    [400000,5000,0.0,12.0,158,4222.3,789222.3,0.0,[89,16.0435],90,298762.45,6694.2817],
    [20000000,75000,6.0,10.0,720,0,479815362.8,208130687.49,[402,11.4414],720,19471108.43,77037.2167],
    [100000,100000,0.0,8.0,1,0,100000.0,0.0,0,12,1157242.03,8641.2347],
    [999999,7777,4.5,6.25,147,2985.12,1472528.17,0.0,[118,9.5265],199,1309524.4,5938.7914],
    [6000000,45000,0.0,11.0,720,0,32400000.0,751024553.88,[249,12.5141],300,4633393.95,58272.6189],
    [1500000,25000,8.0,7.0,61,36697.52,1796677.81,0.0,0,60,1474113.39,25439.02],
    [3000000,12000,10.0,9.0,247,12672.43,8744652.35,0.0,[199,11.1297],400,5057912.86,7117.5603],
    [750000,2750,3.5,5.5,375,4552.66,1816702.88,0.0,[287,6.5764],333,688402.21,2996.0683],
    [12000000,100000,5.0,6.0,131,16847.79,16739213.46,0.0,[108,10.0335],264,22929124.91,52335.1853],
    [80000,900,2.0,3.0,94,230.73,89825.34,0.0,0,100,85576.3,841.3545],
    [250000,1250,1.0,2.0,220,1252.13,299958.9,0.0,[189,3.5085],250,280847.89,1112.702],
    [4000000,16000,0.0,5.0,720,0,11520000.0,6730346.45,[514,6.0786],600,3537831.99,18090.175],
    [9900000,33000,6.0,6.0,315,63983.41,23790170.24,0.0,[259,7.343],500,15552925.89,21005.6939],
    [640000,3200,2.5,6.0,306,4197.39,1345518.63,0.0,[223,7.4014],365,710421.17,2882.797],
    [5500000,55000,4.0,12.0,170,46415.28,12214318.87,0.0,[105,15.706],222,6274053.88,48214.4409],
    [1750000,8000,5.0,4.0,208,803.88,2536487.49,0.0,[179,5.8791],275,2384708.07,5870.7396],
    [33333,333,3.0,3.0,102,248.34,37891.29,0.0,0,121,39676.58,279.7592],
    [2000000,30000,0.0,30.0,720,0,21600000.0,40520409008650.44,[102,32.9081],48,854024.48,70255.5976],
    [700000,3000,30.0,15.0,133,26027.16,2056619.63,0.0,[113,20.6265],84,339489.07,6185.7662]];
module.exports = async function ({ page, expect, t, log, lang }) {
  const fs = require('fs'), BY = require('../world/regions').BY, clean = (s) => String(s || '').replace(/[\u2066-\u2069]/g, '').replace(/[\u00a0\u202f]/g, ' ').trim();
  const text = async (s) => clean(await page.textContent(s)), all = async (s) => (await page.$$eval(s, (l) => l.map((e) => e.textContent))).map(clean), seen = (s) => page.isVisible(s), app = (f, a) => page.evaluate(f, a);
  const errs = []; page.on('pageerror', (e) => errs.push(e.message)); const near = (a, b, d) => Math.abs(a - b) <= (d === undefined ? 0.02 : d), T = async (k, v) => clean(await app(([a, b]) => EDU.t(a, b), [k, v]));
  const big = () => text('#out .sw-big'), mid = () => text('#out .sw-mid'), lines = () => all('#out p'), fill = async (o) => { for (const k of Object.keys(o)) await page.fill('#f-' + k, String(o[k])); }, ask = (q) => page.click('#q [data-q="' + q + '"]'), msg = async () => ((await seen('#msg')) ? text('#msg') : '');
  const some = async (k, n) => (n === 1 ? T(k + '_1') : T(k + '_n', { n: String(n) })), time = async (m) => { const y = Math.floor(m / 12), r = m % 12; return [y ? await some('year', y) : '', r || !y ? await some('month', r) : ''].filter(Boolean).join(' '); };
  const back = async (c, hash) => { await app((r) => { localStorage.clear(); if (r) localStorage.setItem('edu.region', JSON.stringify(r)); }, c ? { c: BY[c].c, n: BY[c].n, cur: BY[c].cur, s: BY[c].s, d: BY[c].d, tag: BY[c].tag, tel: BY[c].tel, k: BY[c].k, p: BY[c].p } : null); const u = page.url().replace(/#.*$/, ''); await page.goto('about:blank'); await page.goto(u + (hash || '')); await page.waitForFunction(() => window.__appTest); };
  const cells = async () => (await page.$$eval('#tab tbody tr', (l) => l.map((r) => [...r.children].map((c) => c.textContent)))).map((r) => r.map((c) => (clean(c).startsWith('\u2212') ? -1 : 1) * parseFloat(clean(c).replace(/[^\d.]/g, ''))));

  /* ================= as it opens: 50 lakh, 30,000 rising 6%, growth 8% ================= */
  expect(await seen('#ex') && !(await seen('#btn-reset')) && await page.inputValue('#f-s') === '50,00,000' && await page.inputValue('#f-w') === '30,000', 'opens with the example');
  expect(await big() === await time(205) && await mid() === await time(157), '17 years 1 month, bad start 13 years 1 month: ' + await big() + ' / ' + await mid());
  { const l = await lines(), d = new Date(), end = new Date(d.getFullYear(), d.getMonth() + 204, 1); expect(l.includes(await T('a_last', { a: '₹6,970' })) && l.includes(await T('a_all', { a: '₹1,01,63,607' })) && l.includes(await T('a_end', { a: '₹80,783' })) && l.includes(await T('b_say', { q: '10.42%', n: '17' })), 'the lines below: ' + l.join(' | ')); expect(l.some((x) => x.includes(String(end.getFullYear()))), 'until which month'); }
  expect(await text('#rule') === t('rule') && await text('#no-adv') === t('no_adv') && await seen('#no-adv'), 'the rule and "not advice" stand on the page');
  { const r = await cells(); expect(r.length === 18 && r[0].join() === '1,30000,360000,399010,5039010' && r[17].slice(2).join() === '6970,0,0', 'the table: ' + r[0]); let b = 5000000; expect(r.every((x) => { const ok = near(b - x[2] + x[3], x[4], 0.5); b = x[4]; return ok; }), 'every row adds up as it stands'); expect(near(r.reduce((s, x) => s + x[2], 0), 10163607, 18), 'the years together are what was taken out in all'); }
  await page.click('#which [data-t="bad"]'); { const r = await cells(); expect(r.length === 14 && r[0][4] === 4181208 && r[1][3] < 0 && r[13][4] === 0, 'the table of the bad start: ' + r[0]); } await page.click('#which [data-t="plan"]');
  expect((await page.$$('#chart path')).length === 3 && await seen('#key') && (await all('#key span')).join() === [t('plan'), t('bad')].join(), 'two lines and their names');
  await page.waitForFunction(() => document.getElementById('say').textContent, null, { timeout: 5000 }); { const s = await text('#say'); expect(s.startsWith(t('a_lasts') + ': ' + await time(205)) && s.includes(t('b_h') + ': ' + await time(157)), 'one sentence for the ear: ' + s); }
  /* the readout of the chart */
  { await page.locator('#chart').scrollIntoViewIfNeeded(); await page.waitForTimeout(150); const b = await (await page.$('#chart')).boundingBox(); await page.mouse.move(b.x + b.width * 0.6, b.y + 60); const x = await text('#tip'); expect(/₹/.test(x) && x.includes(t('bad')), 'a touch on the chart tells the numbers: ' + x); await page.mouse.move(2, 2); }

  /* ================= thirty plans against the second script ================= */
  { const got = await app((P) => P.map(([s, w, g, r, , , , , , n]) => { const M = window.__appTest.M, o = { save: s, w, rise: g, rate: r, months: n }, p = M.run(o), b = M.badStart(o, p); return [p.months, p.last, p.out, p.left, b.short ? 0 : [b.months, b.q], M.needed(o).save, M.monthly(o).w, p.over]; }), PLANS); let wrong = 0;
    PLANS.forEach((p, i) => { const x = got[i], ok = x[0] === p[4] && near(x[1], p[5]) && near(x[2], p[6], 0.05) && (p[7] ? x[7] && Math.abs(x[3] / p[7] - 1) < 1e-9 : !x[7] && x[3] === 0) && (p[8] ? x[4][0] === p[8][0] && near(x[4][1], p[8][1], 0.0001) : x[4] === 0) && near(x[5], p[10], 0.02) && near(x[6], p[11], 0.0002); if (!ok) { wrong++; log('plan ' + p + ' gives ' + JSON.stringify(x)); } }); expect(wrong === 0 && PLANS.length === 30, wrong + ' of 30 plans differ from the second script'); }

  /* 50,000 less 1,000 a month at 10%: 42,565 after a year */
  await fill({ s: '50000', w: '1000', g: '0', r: '10' }); { const r = await cells(); expect(r[0].join() === '1,1000,12000,4565,42565', 'the public example: ' + r[0]); expect(!(await seen('#ex')) && await seen('#btn-reset') && await text('#btn-reset') === t('reset'), 'no example any more'); }
  expect((await lines()).includes(t('b_short')) && !(await page.$('#out .sw-mid')) && !(await seen('#which')) && !(await seen('#key')), 'under 10 years nothing is compared');

  /* zero growth, no rise: plain division */
  await fill({ s: '1200000', w: '10000', g: '0', r: '0' }); expect(await big() === await time(120) && (await cells()).every((r) => r[3] === 0), 'no growth: 120 months: ' + await big()); expect(!(await lines()).some((x) => x.includes(clean(t('a_last', { a: '' })).slice(0, 8))), 'no smaller last amount');
  /* more than 60 years: never "for ever" */
  await fill({ s: '5000000', w: '10000', g: '0', r: '8' }); expect(await big() === t('a_over') && (await lines()).some((x) => x.startsWith(clean(t('a_left', { a: '\u0001' })).split('\u0001')[0])) && (await cells()).length === 60, 'money is left after 60 years: ' + await big()); expect(!/\bfor ever\b|forever|हमेशा/i.test(await text('main')), 'and nobody says for ever'); expect(await mid() === t('a_over'), 'the bad start too: ' + await mid());
  /* the first amount is more than the savings; exactly the savings */
  await fill({ s: '20000', w: '30000' }); expect(await msg() === t('e_first') && !(await seen('#out')) && !(await seen('#years')) && await page.getAttribute('#f-w', 'aria-invalid') === 'true', 'more than there is: ' + await msg()); await fill({ s: '30000' }); expect(await big() === await time(1) && await msg() === '', 'just one month');

  /* a zero too many is seen in the words; how people type amounts */
  await fill({ s: '5000000' }); expect(await text('#w-s') === await T('w_l', { n: '50' }), 'fifty lakh in words: ' + await text('#w-s')); await fill({ s: '50000000' }); expect(await text('#w-s') === await T('w_cr', { n: '5' }), 'a zero more: 5 crore: ' + await text('#w-s'));
  for (const [v, want] of [['50L', 5e6], ['1.5cr', 1.5e7], ['1,5 crore', 1.5e7], ['50,00,000', 5e6], ['₹ 50 lakh', 5e6], ['५०००००', 5e5], ['12.50', 12.5], ['25k', 25000]]) { const x = await app((a) => window.__appTest.read(a, true), v); expect(near(x, want, 1e-6), '"' + v + '" is ' + x); }
  for (const [v, want] of [['6,5', 6.5], ['6.5%', 6.5], ['६', 6], ['.5', 0.5]]) { const x = await app((a) => window.__appTest.read(a, false), v); expect(near(x, want, 1e-9), 'per cent "' + v + '" is ' + x); }
  await fill({ s: 'abc' }); expect(await msg() === t('f_save') + ': ' + t('e_num'), 'letters: ' + await msg()); await fill({ s: '' }); expect(await msg() === t('e_fill') && !(await page.getAttribute('#f-s', 'aria-invalid')), 'empty is not a mistake'); await fill({ s: '0' }); expect(await msg() === t('e_fill'), 'nothing saved yet'); await fill({ s: '-5' }); expect((await msg()).endsWith(t('e_num')), 'less than nothing');
  await fill({ s: '99999999999999' }); expect((await msg()).endsWith(t('e_big')), 'too large'); await fill({ s: '5000000', w: '30000', r: '45' }); expect((await msg()).endsWith(await T('e_rng', { a: '0', b: '30' })), 'growth from 0 to 30: ' + await msg()); await fill({ r: '-2' }); expect((await msg()).endsWith(await T('e_rng', { a: '0', b: '30' })), 'no loss as the typed growth'); await fill({ r: '8', g: '6' }); expect(await big() === await time(205), 'and back');

  /* ================= the three questions lead back to each other ================= */
  for (const [s, w, g, r, y] of [[0, 30000, 6, 8, 25], [0, 45000, 0, 0, 12], [0, 18000, 4, 6.5, 35]]) {
    await ask('needed'); await fill({ w, y, g, r }); const need = await app(() => window.__appTest.R.o.save), said = parseInt((await big()).replace(/\D/g, ''), 10); expect(said === Math.round(need) && !(await seen('#f-s')) && await seen('#f-y'), 'savings needed: ' + await big());
    await ask('monthly'); await fill({ s: String(said) }); expect(Math.abs(parseInt((await big()).replace(/\D/g, ''), 10) - w) <= 1, 'these savings give ' + w + ' back: ' + await big());
    await ask('lasts'); await fill({ w }); const m = await app(() => window.__appTest.R.plan.months); expect(Math.abs(m - y * 12) <= 1, 'and last ' + y + ' years: ' + m + ' months');
  }
  await ask('needed'); await fill({ w: 30000, y: 25, g: 6, r: 8 }); expect(await big() === '₹67,89,021' && (await lines()).includes(await T('w_l', { n: '67.89' })), '25 years need: ' + await big()); expect(await mid() === await time(await app(() => window.__appTest.R.bad.months)), 'how long that lasts after a bad start');
  await fill({ y: '61' }); expect((await msg()).endsWith(await T('e_rng', { a: '1', b: '60' })), 'at most 60 years'); await fill({ y: '25' }); await ask('monthly'); await fill({ s: '5000000' }); expect(await big() === '₹22,094', '50 lakh for 25 years give: ' + await big()); { const r = await cells(); expect(r.length === 25 && r[24][4] === 0, 'the last year ends at 0'); }

  /* ================= copy, table file, print ================= */
  await ask('lasts'); await fill({ s: '5000000', w: '30000', g: '6', r: '8' });
  await app(() => { window.__copied = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (s) => { window.__copied = s; return Promise.resolve(); } } }); }); await page.click('#btn-copy'); await page.waitForFunction(() => window.__copied !== null, null, { timeout: 5000 }); { const c = await app(() => window.__copied); expect(c.includes('₹50,00,000') && c.includes(await time(205)) && c.includes(t('no_adv')) && !/[\u2066-\u2069]/.test(c), 'copied: ' + c.slice(0, 80)); }
  { const [d] = await Promise.all([page.waitForEvent('download'), page.click('#btn-csv')]), f = fs.readFileSync(await d.path(), 'utf8').replace(/^\ufeff/, '').trim().split(/\r?\n/); expect(/\.csv$/.test(d.suggestedFilename()) && f.length === 19 && f[1] === '1,30000.00,360000.00,399009.77,5039009.77,4181208.27', 'the file for a spreadsheet: ' + f[1]); }
  await app(() => window.__appTest.sheet()); { const s = await text('#sheet'); expect(s.includes('₹50,00,000') && s.includes(await time(205)) && s.includes(await time(157)) && s.includes(t('rule')) && s.includes(t('no_adv')) && (await page.$$('#sheet tbody tr')).length === 4 + 18 && await page.$('#sheet svg'), 'the sheet for paper'); }
  await page.emulateMedia({ media: 'print' }); expect(await seen('#sheet') && !(await seen('#calc')) && !(await seen('#years')), 'only the sheet is printed'); await page.emulateMedia({ media: null });

  /* ================= start, end, years, growth: fill in three, get the fourth ================= */
  await ask('growth'); await page.click('#find [data-u="b"]'); await fill({ a: '100000', n: '10', p: '8' }); expect(await big() === '₹2,15,892' && (await lines()).includes(t('gain') + ': ₹1,15,892') && await text('#rule') === t('g_rule') && await text('#ch-h') === t('grow_h'), 'lump sum: ' + await big()); expect((await cells()).length === 10 && !(await seen('#which')) && await seen('#link'), 'its table');
  await page.click('#find [data-u="r"]'); await fill({ b: '200000' }); expect(await big() === '7.18%', 'CAGR of a doubling in 10 years: ' + await big()); await fill({ b: '50000' }); expect(await big() === '\u22126.7%', 'a loss: ' + await big());
  await page.click('#find [data-u="n"]'); await fill({ b: '200000', p: '8' }); expect(await big() === await time(109), 'years until it doubles at 8%: ' + await big()); await fill({ p: '-3' }); expect(await msg() === t('g_never') && !(await seen('#out')), 'it never gets there'); await fill({ p: '0' }); expect(await msg() === t('g_never'), 'not without growth');
  await page.click('#find [data-u="a"]'); await fill({ p: '8', n: '10' }); expect(await big() === '₹92,639', 'what is needed at the start: ' + await big()); await fill({ n: '2.5' }); expect((await cells()).length === 3 && (await cells())[2][0] === 2.5, 'half a year at the end');
  { const h = await page.getAttribute('#link', 'href'); expect(/emi-savings-calculator\/#sip$/.test(h) && fs.existsSync(require('path').join(__dirname, '../../apps/emi-savings-calculator/index.html')), 'to the SIP calculator: ' + h); }

  /* ================= start again and back, what is remembered ================= */
  await page.reload(); await page.waitForFunction(() => window.__appTest); expect(await page.getAttribute('#q [data-q="growth"]', 'aria-pressed') === 'true' && await page.inputValue('#f-n') === '2.5', 'after a reload everything is there'); await page.click('#btn-reset'); expect(await seen('#ex') && await text('#btn-reset') === t('undo') && await page.inputValue('#f-n') === '10', 'the example again'); await page.click('#btn-reset'); expect(await page.inputValue('#f-n') === '2.5' && !(await seen('#ex')), 'and back');
  for (const bad of ['{"q":"x","v":{"s":"boo","w":-3,"r":1e99},"ex":false}', '[]', '"x"', '{"ex":false}', '{"q":"growth","u":"zz","ex":false,"v":null}']) { await app((b) => { const k = Object.keys(localStorage).find((x) => x.includes('swp-retirement-income')); localStorage.setItem(k, b); }, bad); await page.reload(); await page.waitForFunction(() => window.__appTest); await ask('lasts'); expect((await seen('#out')) || (await seen('#msg')), 'broken memory opens: ' + bad); expect(!/NaN|undefined|Infinity/.test(await text('main')), 'and shows no nonsense'); }
  await back(null); await page.focus('#f-s'); await page.keyboard.type('700000'); expect(await page.inputValue('#f-s') === '700000', 'a touch marks the old number, typing replaces it'); await page.keyboard.press('Enter'); expect(await app(() => document.activeElement.id) === 'f-w' && await page.inputValue('#f-s') === '7,00,000', 'Enter leads on'); await page.fill('#f-w', '9000'); await page.focus('#f-r'); await page.keyboard.press('Enter'); expect(!(await app(() => document.activeElement.matches('.sw-in'))), 'after the last box the keyboard closes');

  /* ================= parts by address: shown, not remembered ================= */
  for (const [h, q, u] of [['#needed', 'needed'], ['#monthly', 'monthly'], ['#lumpsum', 'growth', 'b'], ['#cagr', 'growth', 'r'], ['#lasts', 'lasts']]) { await back(null, h); expect(await page.getAttribute('#q [data-q="' + q + '"]', 'aria-pressed') === 'true' && (!u || await page.getAttribute('#find [data-u="' + u + '"]', 'aria-pressed') === 'true') && await app(() => window.__appTest.S.q) === 'lasts', 'address ' + h); }

  /* ================= abroad: 500,000, 2,500 rising 2.5%, growth 5% ================= */
  if (lang === 'en' || !lang) {
    await back('US'); expect(await page.inputValue('#f-s') === '500,000' && await page.inputValue('#f-w') === '2,500' && await big() === '21 years 11 months' && await mid() === '17 years 4 months' && (await lines()).includes('The last amount is smaller: $3,945.'), 'the example abroad: ' + await big() + ' / ' + await mid());
    { const x = await text('main'); expect(!/₹|lakh|crore|SWP|SIP/i.test(x), 'no rupee, no lakh, no SWP: ' + (/.{20}(₹|lakh|crore|SWP|SIP).{10}/i.exec(x) || [''])[0]); } expect(await text('#w-s') === '500 thousand' && near(await app(() => window.__appTest.read('1.5m', true)), 1500000, 1e-6), 'words abroad'); await ask('growth'); expect(await page.getAttribute('#find [data-u="r"]', 'aria-pressed') === 'true' && /savings-growth\/$/.test(await page.getAttribute('#link', 'href')) && await big() === '7.18%', 'abroad it opens with the yearly growth rate');
    await back('DE'); expect(near(await app(() => window.__appTest.read('500.000', true)), 500000) && near(await app(() => window.__appTest.read('1.234,50', true)), 1234.5) && near(await app(() => window.__appTest.read('2,5', false)), 2.5, 1e-9), 'Germany writes 500.000 and 2,5'); { const c = await app(() => window.__appTest.csv()); expect(c.replace(/^\ufeff/, '').split('\r\n')[1].startsWith('1;2500,00;30000,00;'), 'and wants ; in the file: ' + c.split('\r\n')[1]); } await app(() => localStorage.clear());
    await back(null);
  }
  expect(errs.length === 0, 'no script errors: ' + errs.join(' | '));
};
