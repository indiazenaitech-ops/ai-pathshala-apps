#!/usr/bin/env node
/* Two phones in one live room, in FIREBASE mode: the real pages of the games with the real shared/cloud.js, room.js and table.js, against a
 * fake Firebase SDK and an in-memory Firestore that applies a JavaScript port of the rules for rooms/{code}. No Firebase project, no sign-in,
 * no Java, no internet. Demo mode (tools/tests/_table.check.js, _room.check.js) cannot see what happens here: accounts, refused reads, order.
 *
 *   node firebase/tests/rooms_mode.sim.js                 all board games and all group games      exit code 0 = PASS
 *   node firebase/tests/rooms_mode.sim.js --only ludo     one of them
 *
 * Every phone is a browser context of its own (own storage, own accounts). The address is https://apnipathshala.ai/apps/<game>/?live=1, as in
 * the owner's test (firebase/HOST_TEST.md); the files come from this folder. The backend lives in this Node process. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..', '..');
const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright-core')), CHROME = require('../../tools/chrome-path')();
const SITE = 'https://apnipathshala.ai', SDK = 'https://cdn.jsdelivr.net/npm/firebase@12.19.0/';
const TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
/* one step of the person on turn in the games with a dice; the others are only opened, joined and started here (their moves: tools/tests/_table_*.js) */
const DICE = {
  ludo: () => { const b = document.querySelector('#rollBtn'), m = document.querySelector('.tok.can'); if (m) m.dispatchEvent(new MouseEvent('click', { bubbles: true })); else if (b && !b.disabled) b.click(); },
  'snakes-ladders': () => { const b = document.querySelector('#rollBtn'); if (b && !b.disabled) b.click(); },
  'chowka-bara': () => { const b = document.querySelector('#rollBtn'), m = document.querySelector('#picks .cb-pick'); if (m) m.click(); else if (b && !b.disabled) b.click(); }
};
const BOARD = { ludo: '#board', 'snakes-ladders': '#board', 'chowka-bara': '#board', chess: '#play-board', carrom: '#cv', 'pen-paper-games': '#stage', 'indian-board-games': '#board', 'memory-match': '#board' };
const GROUP = ['raja-mantri', 'name-place-animal-thing', 'find-the-spy', 'team-race', 'team-bingo', 'secret-words'];
const ALL = Object.keys(BOARD).concat(GROUP), at = process.argv.indexOf('--only'), only = at > 0 ? process.argv[at + 1].split(',') : ALL;
let ok = 0, bad = 0, LAST = null; const check = (c, m) => { if (c) ok++; else { bad++; console.log('FAIL  ' + m); } return c; };

global.window = {}; require('./sim/fake-backend.js');
const RULES = fs.readFileSync(path.join(ROOT, 'firebase', 'firestore.rules'), 'utf8');
const mBad = RULES.match(/!n\.matches\('\(\?s\)\.\*\[\[:cntrl:\]\/([^\]]*)\]\.\*'\)/), mSkel = RULES.match(/n\.lower\(\)\.replace\('\[([^\]]*)\]', ''\)/);
const fakeSdk = fs.readFileSync(path.join(__dirname, 'sim', 'fake-sdk.js'), 'utf8');

/* the backend in the page: every call goes to this process, every listener comes back */
const BRIDGE = `(() => { let n = 0; const cbs = {}; const call = (m, a) => window.__fs(m, a).then(r => { if (r.err) { const e = new Error(r.msg || r.err); e.code = r.err; throw e; } return r.v; });
  const listen = m => (client, auth, a, b, c, d) => { const id = 'L' + (++n), q = m === 'listenQuery'; cbs[id] = q ? [c, d] : [b, c]; window.__fs(m, [client, auth, a, q ? b : null, id]); return id; };
  window.__fsEvent = (id, good, v) => { const f = cbs[id]; if (!f) return; if (good) f[0](v); else { const e = new Error(v); e.code = v; f[1](e); } };
  window.__FakeFirestore = { get: (...a) => call('get', a), query: (...a) => call('query', a), commit: (...a) => call('commit', a), listenDoc: listen('listenDoc'), listenQuery: listen('listenQuery'), unlisten: id => { delete cbs[id]; window.__fs('unlisten', [id]); } }; })();`;

async function phone(browser, B, name, errs, out) {
  const x = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }), ids = {}; x.setDefaultTimeout(20000);
  await x.exposeBinding('__fs', async ({ page }, m, a) => {
    const send = (id, good, v) => { page.evaluate(([i, g, w]) => window.__fsEvent && window.__fsEvent(i, g, w), [id, good, v]).catch(() => { }); };
    try {
      if (m === 'unlisten') { if (ids[a[0]]) B.unlisten(ids[a[0]]); return { v: null }; }
      if (m === 'listenDoc') { ids[a[4]] = B.listenDoc(a[0], a[1], a[2], v => send(a[4], true, v), e => send(a[4], false, e.code)); return { v: null }; }
      if (m === 'listenQuery') { ids[a[4]] = B.listenQuery(a[0], a[1], a[2], a[3], v => send(a[4], true, v), e => send(a[4], false, e.code)); return { v: null }; }
      return { v: await B[m](...a) };
    } catch (e) { if (process.env.SHOW || !e.code) console.log(name, m, e.code || e.stack); return { err: e.code || 'internal', msg: e.message }; }
  });
  await x.addInitScript(BRIDGE);
  await x.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.href === SDK + 'firebase-app-compat.js') return r.fulfill({ contentType: TYPE['.js'], body: fakeSdk.replace("|| 'dev'; } catch", "|| '" + name + "'; } catch") });
    if (u.href.startsWith(SDK)) return r.fulfill({ contentType: TYPE['.js'], body: '/* fake: all in firebase-app-compat.js */' });
    if (u.origin !== SITE) { if (!/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) out.push(u.href); return r.abort(); }
    let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    return fs.existsSync(f) ? r.fulfill({ contentType: TYPE[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  const p = await x.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('dialog', d => d.accept()); if (process.env.SHOW) p.on('console', m => console.log(name + ' says', m.text().slice(0, 300))); return p;
}
/* SHOTS=<folder> keeps pictures of every step; SHOW=1 prints what the pages say in the console */
const until = (p, f, a, ms) => p.waitForFunction(f, a, { timeout: ms || 20000 }).then(() => true, () => false);
const shot = (p, slug, n) => process.env.SHOTS ? p.screenshot({ path: path.join(process.env.SHOTS, 'fb-' + slug + '-' + n + '.png') }) : null;

async function run(browser, slug) {
  const errs = [], out = []; const C = (c, m) => check(c, slug + ': ' + m), table = !!BOARD[slug], B = new window.FakeFirestoreBackend({ badNameClass: mBad[1], skelClass: mSkel[1] }); LAST = B;
  const h = await phone(browser, B, 'host', errs, out), g = await phone(browser, B, 'guest', errs, out);
  /* ---- the first phone: sign in, open the room */
  await h.goto(SITE + '/apps/' + slug + '/?live=1'); await h.click(table ? '#tb-open' : '#live'); await h.waitForSelector('#room-signin'); C(!(await h.isVisible('#room-demo').catch(() => false)), 'not Demo mode'); await shot(h, slug, '1-signin');
  await h.click('#room-signin'); await h.waitForSelector('#room-open'); if (table) { await h.waitForSelector('#tb-name'); await h.fill('#tb-name', 'Meera'); } await shot(h, slug, '2-open');
  await h.click('#room-open'); if (!C(await h.waitForSelector('#room-num').then(() => true, () => false), 'the room opens (' + (await h.textContent('.room-note').catch(() => '')) + ')')) { await shot(h, slug, 'fail'); return done(); } const code = (await h.textContent('#room-num')).replace(/\D/g, ''); await shot(h, slug, '3-link');
  const link = (decodeURIComponent(await h.getAttribute('#room-wa', 'href')).match(/https:\/\/apnipathshala\.ai\/\S+#room=\d{6}/) || [''])[0];
  C(link === SITE + '/apps/' + slug + '/?live=1#room=' + code, 'the message carries a link that works during the trial: ' + link);
  /* ---- the second phone: the link, a name. One account, however many parts of the page ask for it */
  await g.goto(link); if (!C(await g.waitForSelector('#room-name').then(() => true, () => false), 'the guest sees the invitation (' + (await g.textContent('#room-msg').catch(() => '')) + ')')) { await shot(g, slug, 'fail'); return done(); }
  await g.waitForTimeout(150); C(await g.evaluate(() => window.__fakeSignIns) === 1, 'one account for this phone, not ' + (await g.evaluate(() => window.__fakeSignIns)));
  await shot(g, slug, '4-invited'); await g.fill('#room-name', 'Asha'); await g.click('#room-join');
  C(await until(g, () => /Asha/.test((document.querySelector('#room-me') || {}).textContent || '')), 'the guest is in'); await shot(g, slug, '5-in');
  const people = B.paths('rooms/' + code + '/people/'); C(people.length === 1, 'one person in the room');
  C(await until(h, t => document.querySelectorAll(t ? '#tb-seats li' : '#room-people li').length === (t ? 2 : 1), table), 'the host sees them'); await shot(h, slug, '6-here');
  const uid = await g.evaluate(() => JSON.parse(localStorage.getItem('fakeauth.guest.edu-student')).uid); C(people[0].endsWith('/' + uid), 'they joined with the account this phone keeps');
  if (table) {
    await h.click('#tb-start'); C(await h.waitForSelector(BOARD[slug], { state: 'visible' }).then(() => true, () => false), 'the board on the first phone'); C(await g.waitForSelector(BOARD[slug], { state: 'visible' }).then(() => true, () => false), 'and on the second');
    const pub = () => JSON.parse(B.data('rooms/' + code).pub), same = async () => (await h.evaluate(() => JSON.stringify(EDU_TABLE_GAME.state()))) === (await g.evaluate(() => JSON.stringify(EDU_TABLE_GAME.state())));
    await shot(h, slug, '7-play'); await shot(g, slug, '8-play');
    if (DICE[slug]) {
      const step = '(' + DICE[slug] + ')()', t = Date.now(); while (pub().n < 6 && Date.now() - t < 60000) { await h.evaluate(step); await g.evaluate(step); await h.waitForTimeout(150); }
      C(pub().n >= 6, 'turns go from one phone to the other: ' + pub().n); let eq = false; for (let i = 0; i < 40 && !eq; i++) { eq = await same(); if (!eq) await h.waitForTimeout(150); } C(eq, 'both show the same position'); await shot(g, slug, '9-turns');
    } else C(await same(), 'both show the same position');
    /* the second phone is opened again: it is still the same person */
    await g.reload(); C(await g.waitForSelector(BOARD[slug], { state: 'visible' }).then(() => true, () => false), 'after a reload the guest is still in the game');
  }
  /* ---- the end: everything is deleted */
  if (table) { await h.click('#tb-room'); await h.click('#room-manage'); await shot(h, slug, '10-manage'); }
  await h.click('#room-end'); C(await until(h, () => !!document.querySelector('#room-closed') && !!document.querySelector('#room-new')), 'closed: the host reads it and can open the next room'); C(await until(g, () => !!document.querySelector('#room-closed')), 'and the guest reads it');
  { const c = await g.evaluate(() => ({ way: !!document.querySelector('#room-alone'), wait: ((document.querySelector('#live-wait') || {}).innerText || '').trim(), roll: (document.querySelector('#rollBtn') || { disabled: true }).disabled, keep: /Keep this page open/.test(document.querySelector('main').innerText) })); C(c.way && c.roll && !c.keep && (!c.wait || /This room is closed/.test(c.wait)), 'in a closed room nobody waits for the host or is asked to play, and there is a way on ' + JSON.stringify(c)); }
  await shot(h, slug, '11-closed-host'); await shot(g, slug, '12-closed-guest');
  await h.click('#room-del'); C(await h.waitForSelector('#room-open').then(() => true, () => false), 'after deleting the host can open the next room'); C(B.paths('rooms/').length === 0, 'nothing is left of the room: ' + B.paths('rooms/').join());
  C(await until(g, () => !!document.querySelector('#room-msg') || !!document.querySelector('#room-closed')), 'the guest is told'); await shot(g, slug, '13-gone');
  return done();
  async function done() {
    C(!errs.length, 'no errors on the pages ' + errs.slice(0, 3).join(' | ')); C(!out.length, 'nothing else asked from the internet ' + out.slice(0, 3).join());
    const no = B.denials.filter(d => !(d.op === 'listen')); C(!no.length, 'nothing was refused ' + JSON.stringify(no.slice(0, 4)));
    const c = B.snapshot(); console.log(slug.padEnd(26) + 'reads ' + Object.values(c).reduce((a, x) => a + x.reads + x.ruleReads, 0) + '  writes ' + Object.values(c).reduce((a, x) => a + x.writes, 0)); await h.context().close(); await g.context().close();
  }
}
(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  try { for (const s of only) await run(browser, s).catch(e => check(false, s + ': ' + String(e.message).split('\n').slice(0, 4).join(' ') + ' ' + JSON.stringify(LAST && LAST.denials.slice(-4)))); } finally { await Promise.race([browser.close().catch(() => { }), new Promise(z => setTimeout(z, 5000))]); }
  console.log(`rooms in Firebase mode, two phones: ${ok} checks passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
