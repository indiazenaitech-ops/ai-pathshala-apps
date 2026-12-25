/* Team Race. First the question makers, the code and the chat reader on their own (thousands of seeds), then the real flow:
   host makes a link, two players on two pages (two languages) see the same questions, results go through a pasted chat. */
const fs = require('fs'), path = require('path'), vm = require('vm');

function engine() {
  const pack = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), unpack = (s) => { try { return JSON.parse(Buffer.from(s, 'base64url').toString('utf8')); } catch (e) { return null; } };
  const sb = { window: {}, EDU: { pack, unpack }, Intl }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../apps/team-race/engine.js'), 'utf8'), sb); return sb.window.RACE;
}

/* a second, independent way to answer: looks only at what the player sees and returns every answer that would be right */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const canon = (c) => { const x = Math.min(...c.map((p) => p[0])), y = Math.min(...c.map((p) => p[1])); return c.map((p) => (p[0] - x) * 10 + p[1] - y).sort((a, b) => a - b).join(); };
const rot = (c) => c.map(([x, y]) => [y, -x]), turns = (c) => { const o = []; for (let i = 0; i < 4; i++) { o.push(canon(c)); c = rot(c); } return o; };
function calc(s) { const p = s.replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/'); if (!/^[\d+\-*/ ]+$/.test(p)) throw new Error('sum ' + s); return Function('return ' + p)(); }
function following(seq) {                                                   /* every simple rule that fits all shown items says what comes next */
  const out = new Set(), n = seq.length;
  for (let p = 1; p <= Math.floor(n / 2); p++) if (seq.every((x, i) => i < p || x === seq[i - p])) out.add(seq[n - p]);
  if (seq.every((x) => typeof x === 'number')) {
    const d = seq.slice(1).map((x, i) => x - seq[i]), e = d.slice(1).map((x, i) => x - d[i]);
    if (d.every((x) => x === d[0])) out.add(seq[n - 1] + d[0]);
    if (e.every((x) => x === e[0])) out.add(seq[n - 1] + d[d.length - 1] + e[0]);
    if (seq.every((x, i) => !i || x * seq[0] === seq[i - 1] * seq[1])) out.add(seq[n - 1] * seq[1] / seq[0]);
    if (seq.every((x, i) => i < 2 || x === seq[i - 1] + seq[i - 2])) out.add(seq[n - 1] + seq[n - 2]);
    if (d.length > 3 && d.every((x, i) => i < 2 || x === d[i - 2])) out.add(seq[n - 1] + d[d.length - 2]);
    if (d.every((x, i) => !i || x === d[i - 1] * 2)) out.add(seq[n - 1] + d[d.length - 1] * 2);
  } else if (seq.every((x) => /^s:arrow\d+$/.test(x))) {
    const a = seq.map((x) => +x.slice(7)), s = (a[1] - a[0] + 360) % 360; if (a.every((x, i) => !i || (x - a[i - 1] + 360) % 360 === s)) out.add('s:arrow' + (a[n - 1] + s) % 360);
  }
  return out;
}
function rightOnes(q) {
  const all = (l, f) => l.map((x, i) => (f(x, i) ? i : -1)).filter((i) => i >= 0);
  if (q.k === 0) return all(q.cells, (x) => q.cells.filter((y) => y === x).length === 1);
  if (q.k === 1) return all(q.opts, (x) => x === q.cells.filter((y) => y === q.target).length);
  if (q.k === 2) return all(q.opts, (x) => x === calc(q.text));
  if (q.k === 3) { const f = following(q.seq); return all(q.opts, (x) => f.has(x)); }
  if (q.k === 6) { const v = (l) => (q.mode === 'dots' ? new Set(l).size : l.reduce((a, b) => a + b, 0)), a = v(q.A), b = v(q.B); return [a > b, a === b, a < b].map((x, i) => (x ? i : -1)).filter((i) => i >= 0); }
  if (q.k === 7) { const r = turns(q.ref); return all(q.opts, (o) => r.includes(canon(o))); }
}
function makers(R, ok) {
  const age = [...new Set(R.PICS.concat(...R.ALIKE))].map((s) => s.slice(2)); ok(age.every((e) => { const c = e.codePointAt(0); return c < 0x1F6F7 || (c >= 0x1F910 && c <= 0x1F927 && c !== 0x1F91F) || (c >= 0x1F933 && c <= 0x1F945) || (c >= 0x1F947 && c <= 0x1F94B) || (c >= 0x1F950 && c <= 0x1F95E) || (c >= 0x1F980 && c <= 0x1F991) || c === 0x1F9C0; }) && new Set(R.PICS).size === R.PICS.length, 'only emoji of 2016 or older');
  const spots = {}; let made = 0;
  for (let k = 0; k < 8; k++) for (let lv = 0; lv < 3; lv++) for (let s = 0; s < 1500; s++) {
    const id = s * 7919 + '|' + (s % 8) + '|' + s, q = R.question(k, lv, id), at = 'kind ' + k + ' level ' + lv + ' seed ' + id; made++;
    if (s < 60) ok(same(q, R.question(k, lv, id)), at + ': same seed, same question');
    if (k === 4) { ok(q.row.length >= 4 && q.row.length <= 7 && new Set(q.row).size === q.row.length && new Set(q.opts).size === q.row.length && same(q.a.map((i) => q.opts[i]), q.row), at); continue; }
    if (k === 5) { ok(new Set(q.nums).size === q.nums.length && same(q.a.map((i) => q.nums[i]), q.nums.slice().sort((a, b) => a - b)), at); continue; }
    const r = rightOnes(q); ok(r.length === 1 && r[0] === q.a, at + ': right answers ' + r + ', given ' + q.a + ' ' + JSON.stringify(q));
    if (q.opts) { ok(q.opts.length === 4 && new Set(q.opts.map((o) => (Array.isArray(o) ? canon(o) : o))).size === 4, at + ': four different answers'); if (k < 4) ok(q.opts.every((o) => typeof o !== 'number' || (o >= 0 && Number.isInteger(o))), at); }
    if (k === 0) ok(!q.cells.some((c) => c.slice(0, 2) !== 'e:' && c.slice(0, 2) !== 's:'), at);
    if (k === 3 && typeof q.seq[0] === 'number') ok(q.seq.every((x) => x >= 0 && x < 2000), at + ' range');
    if (k === 7) { const m = turns(q.ref.map(([x, y]) => [-x, y])); ok(!turns(q.ref).includes(m[0]) && q.opts.some((o) => m.includes(canon(o))) && canon(q.opts[q.a]) !== canon(q.ref) && new Set(turns(q.ref)).size === 4, at + ': a mirror picture is there, the right one is turned'); }
    const sp = (spots[k] = spots[k] || {}); sp[q.a] = (sp[q.a] || 0) + 1;
  }
  Object.keys(spots).forEach((k) => ok(Object.keys(spots[k]).length >= (k === '6' ? 3 : 4), 'kind ' + k + ': the right place changes'));
  return made;
}
function papers(R, ok) {
  const g = { seed: 123456789, n: 5, lv: 1, mask: 255, teams: ['', '', ''], at: 0, no: 1 }, g2 = { ...g, seed: 987654321, no: 2 }, solo = { ...g, seed: 555, teams: [] };
  ok(same(R.fromLink(R.toLink(g)), g) && R.toLink(g).length < 80 && R.fromLink(R.toLink({ ...g, teams: ['Sales <b>', '', 'ஆ'] })).teams[0] === 'Sales b', 'link there and back');
  const B = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  ['', 'abc', '%%%', 'x'.repeat(5000), B({}), B([1]), B([2, 1, 5, 1, 255, 3]), B([1, 1, 4, 1, 255, 3]), B([1, 1, 5, 1, 0, 3]), B([1, 1, 5, 1, 255, 1]), B([1, 1, 5, 1, 255, Array(900).fill('x')]), B([1, 'a', 5, 1, 255, 3]), B([1, 1.5, 5, 1, 255, 3]), B(null)].forEach((s) => ok(R.fromLink(s) === null, 'bad link ' + s.slice(0, 20)));
  ok(same(R.fromLink(B([1, 1, 5, 1, 255, [5, { a: 1 }]])).teams, ['', '']), 'wrong types become empty names');
  for (const n of R.ROUNDS) for (let m = 1; m < 256; m++) { const p = R.plan({ ...g, n, mask: m, seed: m * 31 + n }), on = [0, 1, 2, 3, 4, 5, 6, 7].filter((k) => m & (1 << k)); ok(p.length === n && p.every((k) => on.includes(k)) && new Set(p).size === Math.min(n, on.length) && (on.length < 2 || p.every((k, i) => !i || k !== p[i - 1])), 'plan'); }
  const mk = (x, name, team, c, prac) => R.line(x, name, team, team === null ? '' : ['Tigers', 'बाज़', 'ڈولفن'][team], c, prac, 'practice'), L = [mk(g, 'Asha', 0, [9, 5, 7, 3, 4]), mk(g, 'Ravi Kumar', 1, [6, 6, 6, 6, 6]), mk(g, 'مریم', 2, [31, 0, 1, 2, 3]), mk(g, '😀', 0, [1, 1, 1, 1, 1]), mk(g, 'Asha', 1, [2, 2, 2, 2, 2])];
  const chat = ['10:32:15 From Asha Rao to Everyone:', '\t' + L[0], '[25/12/26, 10:33:01 AM] Ravi: ' + L[1], '\u200e[25/12/26, 10:33] ~ مریم: \u2067' + L[2] + '\u2069', 'Meera  10:34 AM', 'hello 🏁 everyone | 5 | things to do', L[3].replace(/ /g, '\u00a0'), 'Asha P 10:35', L[4],
    '> ' + L[0], '[10:36] Someone: ' + mk(g, 'Zoya', 0, [3, 3, 3, 3, 3]).replace('🏁 ', '').toLowerCase(), mk(g, 'Asha', 0, [1, 2, 3, 4, 5]), L[0].replace(/· (\d+) ·/, (m, d) => '· ' + (+d + 10) + ' ·'), L[1].replace('Ravi', 'Rafi'), mk(g, 'Omar', 0, [1, 2, 3, 4, 5], true), mk({ ...g, seed: 42 }, 'Other', 0, [1, 2, 3, 4, 5]), L[0].slice(0, -4), '🏁 Tina · Tigers · 2', mk(g2, 'Asha', 0, [1, 0, 0, 0, 0])].join('\r\n');
  const races = [{ g, got: [], over: {} }, { g: g2, got: [], over: {} }], read = R.readChat(chat, [g, g2]), out = R.merge(races, read), why = out.bad.map((b) => b.why).sort().join();
  ok(races[0].got.map((e) => e.name).join('|') === 'Asha|Ravi Kumar|مریم|😀|Asha|zoya' && races[1].got.length === 1, 'names out of a chat: ' + races[0].got.map((e) => e.name).join('|'));
  ok(out.again === 1 && why === 'code,code,cut,cut,cut,other,practice,same', 'not counted: ' + out.again + ' ' + why); ok(same(races[0].got[0].counts, [9, 5, 7, 3, 4]), 'rounds in the code');
  const twice = R.merge(races, R.readChat(chat, [g, g2])); ok(races[0].got.length === 6 && twice.fresh === 0, 'pasting again changes nothing');
  /* one changed sign in a line is noticed */
  let missed = 0, tried = 0; for (let i = 0; i < 400; i++) { const l = mk(g, 'Name' + i, i % 3, [i % 30, (i * 7) % 20, 3, 4, i % 9]), at = l.length - 11 + (i % 11), c = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'[(i * 13) % 32]; if (l[at] === c) continue; tried++; if (R.readChat(l.slice(0, at) + c + l.slice(at + 1), [g]).good.length) missed++; } ok(tried > 300 && missed <= 1, 'typing mistakes noticed, missed ' + missed + ' of ' + tried);
  const s = R.readChat('Chat\n' + mk(solo, 'Eka 2', null, [1, 2, 3, 4, 5]), [solo]).good[0]; ok(s && s.name === 'Eka 2' && s.team === null, 'everyone for themselves');
  /* 100 people, fair ranking of unequal teams */
  const big = { g, got: [], over: {} }, lines = []; for (let i = 0; i < 100; i++) lines.push(mk(g, 'P' + i, i < 70 ? 0 : i < 97 ? 1 : 2, i < 70 ? [2, 2, 2, 2, 2] : i < 97 ? [3, 3, 3, 3, 3] : [4, 4, 4, 4, 4])); R.merge([big], R.readChat(lines.join('\n'), [g]));
  const order = (by) => R.teams([big], 3, by).map((x) => x.team).join(''); ok(big.got.length === 100 && order('avg') === '210' && order('sum') === '012' && order('three') === '210', 'average, total, best three'); ok(R.people([big])[2].rank === 1 && R.people([big])[3].rank === 4, 'equal points share a place');
  const both = R.teams([races[0], races[1]], 3, 'sum').find((x) => x.team === 0), one = R.teams([races[0]], 3, 'sum').find((x) => x.team === 0); ok(both.score > one.score, 'races add up');
  ok(R.clean('  A\u202e·|🏁<b>\n B ', 24) === 'Ab B' && Array.from(R.clean('ab'.repeat(200), 24)).length === 24 && R.clean({}, 5) === '' && R.nameKey('Ａ') !== undefined, 'names are cleaned');
  ok(R.phase(3, 1000, 500).p === 'wait' && R.phase(3, 0, 6999).p === 'ready' && R.phase(3, 0, 7000).p === 'play' && R.phase(3, 0, 37000).r === 1 && R.phase(3, 0, 111000).p === 'done', 'clock');
}

module.exports = async function ({ page, lang, expect, t, log }) {
  const R = engine(); if (lang === 'en') { log(makers(R, expect) + ' questions checked, each with one right answer'); papers(R, expect); }
  const text = async (p, s) => (await p.textContent(s)).trim(), n = async (p, s) => (await p.$$(s)).length;
  /* host */
  await page.click('#sample'); await page.waitForSelector('#try-box .q button'); await page.keyboard.press('Escape'); expect((await n(page, '#try-box')) === 0, 'sample question closes');
  await page.click('#len [data-v="3"]'); await page.click('#team-n [data-v="2"]'); expect((await n(page, '.names input')) === 2, 'two teams'); await page.fill('.names [data-team="1"]', 'Blue <i> Ocean');
  for (const k of [4, 5, 6, 7]) await page.uncheck('[data-kind="' + k + '"]'); await page.click('#make'); await page.waitForSelector('#link');
  const url = await text(page, '#link'), hash = url.split('#')[1]; expect(/^https:\/\/apnipathshala\.ai\/apps\/team-race\/#r=[\w-]+$/.test(url) && url.length < 200, 'short link without a language: ' + url); expect(await page.isVisible('#empty'), 'no results yet');
  const g = R.fromLink(hash.slice(2)), plan = R.plan(g); expect(g.n === 3 && g.teams[0] === '' && g.teams[1] === 'Blue i Ocean' && plan.every((k) => k < 4), 'the link carries the settings');
  /* two players: one in this language, one in Tamil; the clock of their pages is moved on by hand */
  const base = page.url().split('?')[0].split('#')[0], other = 'ta', ctx = page.context(), errors = [];
  async function player(name, team, lg) {
    const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(String(e))); await p.addInitScript(() => { const d = Date.now.bind(Date); let plus = Number(sessionStorage.plus || 0); Date.now = () => d() + plus; window.__skip = (ms) => { plus += ms; sessionStorage.plus = plus; }; });
    await p.goto(base + '?lang=' + lg + '#' + hash); await p.waitForSelector('#join'); return p;
  }
  const a = await player('Asha', 0, lang); await a.fill('#name', '   '); await a.click('#ready'); expect((await text(a, '#name-err')) === t('name_e') && (await text(a, '#team-err')) === t('team_e'), 'name and team are needed');
  await a.fill('#name', 'Asha 😀'); await a.click('.teams [data-team="0"]'); await a.click('#ready'); await a.waitForSelector('#go'); await a.click('#go'); await a.waitForSelector('#count'); await a.evaluate(() => window.__skip(7000)); await a.waitForSelector('#play[data-round="0"]');
  const seen = async (p) => p.evaluate(() => { const q = document.querySelector('#play .q'); return q.className + '|' + [...q.querySelectorAll('.ask, .grid-q > *, .row-q > *, .opts > *')].map((x) => x.innerHTML).join('~'); });
  const answer = async (p, r, i, ok) => { const q = R.ask(g, r, i); await p.click('#play .q button[data-i="' + (ok ? q.a : (q.a + 1) % 4) + '"]'); await p.waitForTimeout(ok ? 420 : 2250); };
  const first = await seen(a); await answer(a, 0, 0, true); await answer(a, 0, 1, true); await answer(a, 0, 2, false); expect((await text(a, '#score')) === t('pts_n', { n: 2 * R.KINDS[plan[0]].pts }), 'two right, one wrong: ' + (await text(a, '#score')));
  const fourth = await seen(a); await a.reload(); await a.waitForSelector('#play[data-round="0"]'); expect((await seen(a)) === fourth, 'a reload goes on with the same question'); expect((await text(a, '#score')) === t('pts_n', { n: 2 * R.KINDS[plan[0]].pts }), 'a reload keeps the points');
  for (let r = 1; r < 3; r++) { await a.evaluate(() => window.__skip(30000)); await a.waitForSelector('#count'); await a.evaluate(() => window.__skip(7000)); await a.waitForSelector('#play[data-round="' + r + '"]'); await answer(a, r, 0, true); }
  await a.evaluate(() => window.__skip(30000)); await a.waitForSelector('#line'); const want = [2, 1, 1], pts = R.add(R.points(g, want)), l1 = await text(a, '#line'); expect(l1 === '🏁 Asha 😀 · ' + t('team_0') + ' · ' + pts + ' · ' + R.code(g, 'Asha 😀', 0, want, false), 'result line: ' + l1);
  await a.click('#again'); await a.waitForSelector('#count'); await a.evaluate(() => window.__skip(120000)); await a.waitForSelector('#prac'); const lp = await text(a, '#line'); expect(lp.endsWith('(' + t('practice') + ')'), 'a second try is practice'); await a.click('#see-first'); expect((await text(a, '#line')) === l1, 'the first result is kept'); await a.reload(); await a.waitForSelector('#line'); expect((await text(a, '#line')) === l1, 'and is there after a reload'); await a.close();
  /* the second player has their own device: forget the first one's */
  const keep = await page.evaluate(() => { const k = 'edu.team-race.tries', v = localStorage[k]; delete localStorage[k]; return v; }); expect(keep.includes('Asha'), 'saved on the device');
  const b = await player('Meena', 1, other); expect((await b.evaluate(() => document.documentElement.lang)) === other && (await n(b, '.teams i')) === 0, 'opened in Tamil, names are only text'); await b.fill('#name', 'மீனா'); await b.click('.teams [data-team="1"]'); await b.click('#ready'); await b.click('#go'); await b.evaluate(() => window.__skip(7000)); await b.waitForSelector('#play[data-round="0"]');
  expect((await seen(b)) === first, 'same question in another language'); await answer(b, 0, 0, true); await b.evaluate(() => window.__skip(111000)); await b.waitForSelector('#line'); const l2 = await text(b, '#line'); expect(l2.startsWith('🏁 மீனா · Blue i Ocean · '), l2);
  await b.goto(base + '?lang=' + other + '#r=broken'); await b.waitForSelector('#bad-link'); await b.click('#own'); await b.waitForSelector('#make, #next-race'); await b.close(); expect(!errors.length, errors.join());
  /* back to the host: the whole chat */
  await page.fill('#chat', ['10:01 From Asha to Everyone: ' + l1, '[10:02] மீனா', l2, l1, lp, l1.replace(' ' + pts + ' ', ' 999 '), 'thank you all'].join('\n')); await page.waitForSelector('#podium');
  expect((await text(page, '#found')).includes(t('found', { n: 2 })) && (await n(page, '#bad li')) === 2, 'two counted, two shown with the reason'); expect((await text(page, '#ranks li:first-child')).includes(t('team_0')) && (await text(page, '#ranks li:first-child .sc')) === String(pts), 'ranking'); expect((await n(page, '#best > div')) >= 1 && (await n(page, '#board i i')) === 0, 'best in each round');
  await page.reload(); await page.waitForSelector('#podium'); expect((await n(page, '#top li')) === 2, 'the host page survives a reload');
  /* a second race adds up */
  await page.click('#next-race'); await page.waitForSelector('#locked'); await page.click('#make'); await page.waitForSelector('#empty'); const g2 = R.fromLink((await text(page, '#link')).split('#r=')[1]); expect(g2.seed !== g.seed && g2.no === 2 && g2.teams[1] === 'Blue i Ocean', 'race 2, same teams');
  await page.fill('#chat', l1 + '\n' + R.line(g2, 'மீனா', 1, 'x', [5, 5, 5], false, '')); await page.waitForSelector('#podium'); expect((await n(page, '#ranks .bar')) === 1, 'only race 2'); await page.click('#all [data-v="1"]'); const p2 = R.add(R.points(g2, [5, 5, 5])) + R.points(g, [1, 0, 0])[0];
  expect((await text(page, '#ranks li:first-child .sc')) === (lang ? p2.toLocaleString('en-IN') : ''), 'points of both races: ' + (await text(page, '#ranks li:first-child .sc')) + ' / ' + p2);
  const [csv] = await Promise.all([page.waitForEvent('download'), page.click('#save-csv')]), rows = fs.readFileSync(await csv.path(), 'utf8').trim().split(/\r?\n/); expect(rows.length === 4, 'CSV of both races ' + rows.length); const [pic] = await Promise.all([page.waitForEvent('download'), page.click('#save-pic')]); expect(pic.suggestedFilename() === 'team-race.png' && fs.statSync(await pic.path()).size > 5000, 'picture');
};
