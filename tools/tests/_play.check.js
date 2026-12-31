#!/usr/bin/env node
/* "How do you want to play?" (shared/play.js) and "How do my friends join?" in every game for more than one person.
 *   node tools/tests/_play.check.js                       rooms off (what visitors have today), rooms on (Demo mode), a computer, the second site      exit code 0 = PASS
 *   node tools/tests/_play.check.js --only ludo,carrom    some games      --part off|on|wide|world  one part      --lang ta,ur  instead of en hi ta ur
 * A new game: one line in GAMES. Pictures: tools/shots/play/<slug>-<lang>.png */
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright-core'), ROOT = path.resolve(__dirname, '..', '..');
const TYPE = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
/* the ways of each game in their order, the one that is on at the first visit, how many people, and the button of the live room (only while rooms are on) */
const GAMES = {
  ludo: { ways: 'one cpu', now: 'cpu', n: [2, 4], room: 'tb-open' }, 'snakes-ladders': { ways: 'one cpu', n: [2, 4], room: 'tb-open' }, 'chowka-bara': { ways: 'one cpu', n: [2, 4], room: 'tb-open' },
  carrom: { ways: 'one cpu', n: [2, 4], room: 'tb-open' }, chess: { ways: 'one cpu', n: 2, room: 'tb-open' }, 'memory-match': { ways: 'one solo', n: [2, 4], room: 'tb-open' }, 'pen-paper-games': { ways: 'one cpu', n: 2, room: 'tb-open' }, 'indian-board-games': { ways: 'one cpu', n: 2, room: 'tb-open' }, 'hand-cricket': { ways: 'one cpu', n: 2 },
  'raja-mantri': { ways: 'one cpu', n: [2, 8], room: 'live' }, 'name-place-animal-thing': { ways: 'paper solo', n: [2, 10], on: 'paper', room: 'live' },
  'truth-dare': { ways: 'one' }, 'party-games': { ways: 'lead' }, 'team-activities': { ways: 'lead' },
  'find-the-spy': { ways: 'own one', n: [3, 20], room: 'live' }, 'same-wave': { ways: 'one own', n: [2, 20] }, 'talk-and-fix': { ways: 'own one paper', n: [2, 8] }, 'team-survival': { ways: 'own one paper', n: [3, 12] },
  'team-race': { ways: 'own', n: [2, 100], room: 'live' }, 'team-bingo': { ways: 'own paper', n: [3, 100], room: 'live' }, 'secret-words': { ways: 'call lead', room: 'live' }
};
const args = process.argv.slice(2), arg = k => args.includes('--' + k) ? args[args.indexOf('--' + k) + 1].split(',') : null, only = arg('only') || Object.keys(GAMES), parts = arg('part') || ['off', 'on', 'wide', 'world'], langs = arg('lang') || ['en', 'hi', 'ta', 'ur'];
let ok = 0, bad = 0; const check = (c, m) => { if (c) ok++; else { bad++; console.log('FAIL  ' + m); } };
const strings = slug => { const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'apps', slug, 'strings.js'), 'utf8'))(w); return w.APP_STRINGS; };

/* one page: rooms are off on every address but this computer's own */
async function open(b, root, base, slug, l, size, more) {
  const x = await b.newContext(Object.assign({ viewport: { width: size[0], height: size[1] }, serviceWorkers: 'block' }, size[0] < 700 ? { isMobile: true, hasTouch: true } : {})); x.setDefaultTimeout(9000); const errs = [], out = [];
  await x.route('**/*', r => {
    const u = new URL(r.request().url()); if (u.origin !== base) { if (!/^fonts\./.test(u.hostname)) out.push(u.href); return r.abort(); }
    let f = path.join(root, decodeURIComponent(u.pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    return fs.existsSync(f) ? r.fulfill({ contentType: TYPE[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
  });
  const p = await x.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto(base + '/apps/' + slug + '/' + (l ? '?lang=' + l : '') + (more || '')); await p.waitForSelector('.wtp', { state: 'visible' }); await p.waitForTimeout(350);
  return { p, x, errs, out, close: () => x.close() };
}
/* what stands in the row, and where */
const read = p => p.evaluate(() => {
  const w = document.querySelector('.wtp'), r = w.getBoundingClientRect(), bar = document.querySelector('.edu-tabs'), b = bar && getComputedStyle(bar).position === 'fixed' ? bar.getBoundingClientRect().top : innerHeight, head = document.querySelector('.edu-top').getBoundingClientRect().bottom;
  const items = [...w.querySelectorAll('.wtp-b')].map(e => ({ tag: e.tagName, id: e.id, w: e.dataset.w || e.id.replace('wtp-', ''), on: e.getAttribute('aria-pressed'), t: e.querySelector('b').textContent, s: (e.querySelector('small') || {}).textContent || '', h: e.offsetHeight, over: [e, ...e.querySelectorAll('b, small')].some(z => z.scrollWidth > z.clientWidth + 1 && getComputedStyle(z).display !== 'inline'), r: e.getBoundingClientRect().right, l: e.getBoundingClientRect().left }));
  return { items, top: r.top, bottom: r.bottom, head, dock: b, y: scrollY, wide: document.documentElement.scrollWidth - innerWidth, google: /Google/.test(document.querySelector('main').innerText) };
});

async function off(b, slug, l, root, base) {
  const g = GAMES[slug], world = root !== ROOT, C = (c, m) => check(c, slug + ' ' + l + (world ? ' (second site)' : '') + ': ' + m), o = await open(b, root, base, slug, world ? '' : l, [360, 640]), p = o.p, r = await read(p), want = g.ways.split(' ');
  if (!world) { fs.mkdirSync(path.join(ROOT, 'tools/shots/play'), { recursive: true }); await p.screenshot({ path: path.join(ROOT, 'tools/shots/play', slug + '-' + l + '.png') }); }
  C(r.items.map(i => i.w).join(' ') === want.join(' '), 'the ways: ' + r.items.map(i => i.w)); C(!r.google && !(await p.$('#tb-open, #live')), 'nothing about a room or a sign-in while rooms are off');
  C(r.y === 0 && r.top >= r.head - 1 && r.bottom <= r.dock, 'in sight without scrolling: ' + [r.top, r.bottom, r.dock].map(Math.round)); C(r.wide <= 1 && r.items.every(i => !i.over && i.l >= 0 && i.r <= 361), 'every word inside its button'); C(r.items.every(i => i.t && !/[{}]/.test(i.t + i.s)), 'complete texts');
  if (want.length > 1) { C(r.items.every(i => i.tag === 'BUTTON' && i.h >= 44), 'buttons, large enough'); C(r.items.filter(i => i.on === 'true').length === 1, 'one of them is on: ' + r.items.map(i => i.on)); } else C(r.items[0].tag === 'P', 'one way only: a sentence, no button that does nothing');
  if (g.n) { const i = r.items.find(i => i.w === (g.on || (want.includes('own') ? 'own' : 'one'))); C([].concat(g.n).every(n => (i.s.match(/\d+/g) || []).includes(String(n)) || n === 2 && /ఇద్దరు/.test(i.s) /* Telugu has a word for two people */), 'it says how many people: ' + i.s); }
  /* the same answer in the Help part: its words are the words of the buttons */
  if (await p.$('.wtp [data-w]') && want.length > 1) for (const w of want) { const q = '.wtp [data-w="' + w + '"]'; if (!(await p.isVisible(q))) break; await p.click(q); await p.waitForTimeout(60); C(await p.evaluate(w => { const e = document.querySelector('.wtp [data-w="' + w + '"]'); return !document.querySelector('.wtp').offsetHeight || (e && e.getAttribute('aria-pressed') === 'true'); }, w), 'a tap on "' + w + '" chooses it'); }
  await p.click('#edu-tab-how'); C(await p.isVisible('[data-join]'), '"How do my friends join?" is in the Help part'); const S = strings(slug)[world ? 'en' : l], a = await p.textContent('[data-join]');
  C(a.includes(S.friends_h) && (world || a.includes(S.friends_a)) && !(await p.$('#join-room')) && !/Google/.test(a), 'the answer, and nothing about rooms');
  for (const m of a.matchAll(/“([^”]+)”/g)) C(await p.evaluate(t => [...document.querySelectorAll('.wtp b, button, a.btn')].some(e => e.textContent.replace(/^[^\p{L}\p{N}]+/u, '').trim() === t.trim()), m[1]) || r.items.some(i => i.t === m[1]), 'the button the answer names is there: ' + m[1]);
  C(o.errs.length === 0, 'no error: ' + o.errs.slice(0, 2)); C(o.out.length === 0, 'nothing goes online: ' + o.out.slice(0, 2)); await o.close();
}
/* the static page, for search engines: the question stands in "About" too */
function onDisk(slug) { for (const l of ['en', 'hi', 'ta', 'ur']) { const h = fs.readFileSync(path.join(ROOT, l === 'en' ? '' : l, 'apps', slug, 'index.html'), 'utf8'), S = strings(slug)[l], e = s => s.replace(/&/g, '&amp;'), i = h.indexOf('class="edu-about-faq"'); check(h.includes('>' + e(S.friends_h) + '</h2>') && h.includes('>' + e(S.friends_a) + '</p></section>'), slug + ' ' + l + ': in the HTML of the Help part'); check(i > 0 && h.indexOf('<h3>' + e(S.friends_h) + '</h3>', i) > 0, slug + ' ' + l + ': in the HTML of "About"'); } }
function words() { const L = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur']; for (const s of only) { const S = strings(s); for (const l of L) check(S[l].friends_h && S[l].friends_a && !/[{}]|undefined/.test(S[l].friends_a) && (S[l].friends_a.match(/“/g) || []).length === (S.en.friends_a.match(/“/g) || []).length, s + ' ' + l + ': friends_h, friends_a'); } }

/* rooms on (Demo mode): the third way is there, and the Help part says how it goes */
async function on(b, slug, l) {
  const g = GAMES[slug], C = (c, m) => check(c, slug + ' ' + l + ' (rooms on): ' + m), o = await open(b, ROOT, 'http://127.0.0.1:9', slug, l, [360, 640]), p = o.p, r = await read(p), last = r.items[r.items.length - 1];
  C(!!g.room === (last.id === (g.room || 'none')), 'the way over separate phones: ' + r.items.map(i => i.id)); C(r.bottom <= r.dock && r.wide <= 1 && r.items.every(i => !i.over), 'in sight, every word inside: ' + Math.round(r.bottom) + ' of ' + Math.round(r.dock));
  C(!!g.room === !!(await p.$('#join-room')), 'the Help part speaks of it only here'); if (g.room) { const t = await p.textContent('#join-room'); C(/Google/.test(t) && t.startsWith(last.t), 'with the words of the button: ' + t.slice(0, 40)); }
  C(o.errs.length === 0, 'no error: ' + o.errs.slice(0, 2)); await o.close();
}
/* a computer with a mouse: "on this computer", in one line, and the same words in the Help part. A game that was begun goes on without a question */
async function wide(b, slug) {
  const g = GAMES[slug], C = (c, m) => check(c, slug + ' (computer): ' + m), o = await open(b, ROOT, 'https://apnipathshala.ai', slug, 'en', [1280, 800]), p = o.p, r = await read(p), i = r.items.find(i => i.w === 'one');
  if (i) C(/computer/.test(i.t), 'it says "computer": ' + i.t); C(r.bottom <= 800 && r.wide <= 0, 'in sight'); C(!/on this phone”/.test(await p.textContent('[data-join]')), 'the Help part says so too');
  if (/^(ludo|snakes-ladders|chowka-bara)$/.test(slug)) { await p.click('#rollBtn'); C(await p.waitForSelector('.wtp', { state: 'hidden', timeout: 6000 }).then(() => true, () => false), 'the row is away once the game has begun'); await p.reload(); await p.waitForSelector('#board', { state: 'visible' }); await p.waitForTimeout(300); C(await p.isHidden('.wtp'), 'and a game that was begun is carried on without a question'); }
  C(o.errs.length === 0, 'no error: ' + o.errs.slice(0, 2)); await o.close();
}

(async () => {
  words(); if (parts.includes('off')) only.forEach(onDisk); const b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }), jobs = [], W = path.join(ROOT, '_world_site');
  for (const s of only) { if (!GAMES[s]) { check(false, 'no such game ' + s); continue; }
    if (parts.includes('off')) for (const l of langs) jobs.push([s + ' ' + l, () => off(b, s, l, ROOT, 'https://apnipathshala.ai')]); if (parts.includes('on')) for (const l of langs) jobs.push([s + ' ' + l + ' rooms on', () => on(b, s, l)]);
    if (parts.includes('wide')) jobs.push([s + ' computer', () => wide(b, s)]); if (parts.includes('world') && fs.existsSync(path.join(W, 'apps', s))) jobs.push([s + ' second site', () => off(b, s, 'en', W, 'https://toolsforeveryone.ai')]); }
  try { await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) await j[1]().catch(e => check(false, j[0] + ' stopped: ' + String(e.message).split('\n').slice(0, 2).join(' '))); })); } finally { await b.close(); }
  console.log((bad ? 'FAIL' : 'PASS') + '  ' + ok + ' ok, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
})();
