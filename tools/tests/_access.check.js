/* node tools/tests/_access.check.js [--part 1/2] [--only apps/chess/,library.html] [--out file.json] [--base https://apnipathshala.ai/]
   Can a blind person use it? axe-core (the usual WCAG A and AA rules) on every tool and main page at phone size, and one rule of our own: a part that answers a
   finger must also be reachable with keys, or stand in FINGER below with the other way to do the same. It cannot tell how a page sounds: listen to a new kind of page with a real screen reader. */
const { chromium } = require('../node_modules/playwright-core'), fs = require('fs'), path = require('path'), cp = require('child_process'), R = path.resolve(__dirname, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; }, [part, of] = arg('--part', '1/1').split('/').map(Number), only = arg('--only', ''), out = arg('--out', ''), base = arg('--base', '');
const axe = fs.readFileSync(require.resolve('../node_modules/axe-core/axe.min.js'), 'utf8'), has = f => fs.existsSync(path.join(R, f)), file = u => /\/$|^$/.test(u) ? u + 'index.html' : u;

/* the same thing can be done another way */
const FINGER = {
  'apps/whiteboard/': 'drawing: the page says it needs sight', 'apps/rangoli-maker/': 'drawing: the page says it needs sight',
  'apps/fraction-lab/': 'plus and minus buttons', 'apps/ludo/': 'keys 1 to 4 and Enter', 'apps/name-picker/': 'Spin button', 'quick/spin-the-wheel/': 'Spin button', 'ur/quick/spin-the-wheel/': 'Spin button', 'quick/typing-speed-test/': 'the box right below the text, also with Tab', 'ur/quick/typing-speed-test/': 'the box right below the text, also with Tab', 'apps/snakes-ladders/': 'Roll button',
  'apps/photo-enhancer/': 'slider for before and after', 'apps/confusion-matrix-lab/': 'slider and buttons for the threshold', 'apps/kmeans-clustering/': 'the form with x and y',
  'apps/linear-regression-lab/': 'Paste data and the sliders', 'apps/neural-network-playground/': 'the form with x and y', 'apps/sticker-meme-maker/': 'arrow buttons'
};
/* looked at one by one and left on purpose */
const LEFT = {
  'label-content-name-mismatch': 'the spoken name says more than the short sign on the button (A+ = Bigger text, He = Helium, Seat 1: Diya)',
  'apps/math-practice/ target-size': 'only while the bar at the bottom lies over them; they scroll clear',
  'apps/acid-base-ph-lab/ target-size': 'the same choices are big buttons below the scale'
};
const site = ['', 'hi/', 'ur/', 'library.html', 'about.html', 'contact.html', 'schools.html', 'business.html', 'login.html', 'videos.html', 'course.html', 'charts/', 'forms/', 'letters/', 'learn/', 'calendar-2027/', 'calendar-2027/festivals/', 'vedic-maths/', 'voice-apps/', 'quick/', 'quick/days-from-today/', 'quick/spin-the-wheel/', 'ur/quick/ratio-calculator/', 'quick/roman-numerals/', ...(require('../entries').BY_ID['islamic-date-today'] ? ['quick/islamic-date-today/'] : []), 'ur/quick/cm-to-feet-and-inches/', 'quick/moon-phase-today/', 'quick/typing-speed-test/', 'ur/quick/jpg-to-pdf/', 'quick/remove-password-from-pdf/', 'vedic-maths/lattice-multiplication/', 'guides/', 'guides/leave-application-format/', 'legal/privacy.html', 'free/games/', 'hi/apps/age-date-calculator/', 'ur/apps/age-date-calculator/'].filter(u => has(file(u)));
const tools = fs.readdirSync(path.join(R, 'apps')).filter(s => s[0] !== '_' && has('apps/' + s + '/index.html')).map(s => 'apps/' + s + '/');
const jobs = (only ? only.split(',') : [...site, ...tools]).filter((x, i) => i % of === part - 1);

let at = base;
if (!base) {
  const port = Number(cp.execFileSync(process.execPath, ['-e', "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})"]));
  const sv = cp.spawn(process.execPath, [path.join(R, 'tools', 'serve.js'), String(port)], { stdio: 'ignore', env: { ...process.env, PACKED: '1' } }); process.on('exit', () => sv.kill()); at = 'http://localhost:' + port + '/';
}
const hook = () => { window.__ptr = new Set(); const o = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (t) { try { if (/^(click|pointerdown|mousedown|touchstart)$/.test(t) && this instanceof Element) window.__ptr.add(this); } catch (e) {} return o.apply(this, arguments); }; };
const finger = () => {
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const FOC = 'a[href],button,input,select,textarea,summary,label,[tabindex]:not([tabindex="-1"]),[contenteditable="true"]', main = document.querySelector('main') || document.body;
  const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : '');
  return [...new Set([...window.__ptr].filter(e => e.isConnected && main.contains(e) && e !== main && vis(e) && !e.closest(FOC) && !e.querySelector(FOC)).map(name))];
};
/* a page that is still fading in shows paler colours than it will have */
const still = async () => { const end = Date.now() + 8000; while (Date.now() < end && document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().endTime !== Infinity)) await new Promise(r => setTimeout(r, 100)); };
const rules = async () => { const r = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'], resultTypes: ['violations'] }); return r.violations.map(v => ({ id: v.id, wcag: v.tags.some(t => /^wcag/.test(t)), n: v.nodes.length, ex: v.nodes.slice(0, 3).map(n => n.target.join(' ') + ' :: ' + n.html.slice(0, 140)) })); };

/* the home page with "I use a screen reader", and the Help sheet of a tool: keys only */
const alone = c => base ? null : c.route(u => u.hostname !== 'localhost', r => r.abort());        /* nothing from outside: a slow font server must not decide the result */
const flows = async b => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage(), r = []; await alone(c); p.setDefaultTimeout(30000);
  await p.addInitScript(() => { window.__loud = 0; const mute = new Set(), u = URL.createObjectURL; URL.createObjectURL = b => { const s = u.call(URL, b); if (b.size < 4000) mute.add(s); return s; };        /* the tenth of a second of silence that wakes the sound up is not a voice */
    const o = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (!mute.has(this.src)) window.__loud++; return o.call(this); }; if (window.speechSynthesis) { const s = speechSynthesis.speak; speechSynthesis.speak = function (u) { window.__loud++; return s.call(this, u); }; } });
  const at1 = () => p.evaluate(() => (document.activeElement || {}).id || ''), loud = () => p.evaluate(() => window.__loud);
  await p.goto(at, { waitUntil: 'load' }); await p.waitForTimeout(1500); await p.keyboard.press('Tab'); r.push(['home: the first Tab reaches "I use a screen reader"', await at1() === 'reader']);
  await p.evaluate(() => { window.__loud = 0; /* not the greeting tried on opening */ }); await p.keyboard.press('Enter'); await p.waitForTimeout(1200); r.push(['home: it is on, the place is the answer, our voice is off', await p.getAttribute('#reader', 'aria-pressed') === 'true' && await at1() === 'reply' && await loud() === 0]);
  await p.fill('#q', 'calculate my age'); await p.keyboard.press('Enter'); await p.waitForTimeout(1200); r.push(['home: a question moves the place to its answer, in silence', await at1() === 'reply' && await loud() === 0 && await p.locator('#hits a').count() > 0]);
  await p.goto(at + 'apps/age-date-calculator/', { waitUntil: 'load' }); await p.waitForTimeout(800); const under = () => p.evaluate(() => [...document.querySelector('main').children].filter(e => !e.classList.contains('edu-sheet')).map(e => e.inert));
  await p.click('#edu-tab-how'); await p.waitForTimeout(500); const open = await under(); await p.keyboard.press('Escape'); await p.waitForTimeout(400); const shut = await under(); r.push(['tool: the Help sheet covers the tool for a screen reader too, and gives it back', open.length > 0 && open.every(Boolean) && !shut.some(Boolean)]);
  await c.close(); return r;
};

(async () => {
  if (!base) await new Promise(r => setTimeout(r, 700));
  const b = await chromium.launch({ executablePath: require('../chrome-path')(), headless: true }), res = [];
  const look = async u => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce', bypassCSP: true }), p = await c.newPage(); p.setDefaultTimeout(30000); await alone(c);
    try { await p.addInitScript(hook); await p.goto(at + u, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200); await p.evaluate(still); const touch = await p.evaluate(finger); await p.evaluate(axe); return { u, touch, a: await p.evaluate(rules) }; } finally { await c.close(); } };
  const work = async () => { while (jobs.length) { const u = jobs.shift(); try { res.push(await look(u)); } catch (e) { try { res.push(await look(u)); } catch (f) { res.push({ u, touch: [], a: [], err: f.message.split('\n')[0] }); } } } };
  await Promise.all([1, 2, 3, 4, 5].map(work)); let bad = 0; if (part === 1 && !only) for (const [n, ok] of await flows(b)) { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + n); } await b.close(); if (out) fs.writeFileSync(out, JSON.stringify(res));
  let left = 0; const advice = {};
  for (const x of res) { const n = '/' + x.u; if (x.err) { bad++; console.log('FAIL ' + n + ' did not open: ' + x.err); }
    for (const v of x.a) { if (LEFT[v.id] || LEFT[x.u + ' ' + v.id]) { left++; continue; } if (!v.wcag) { (advice[v.id] = advice[v.id] || []).push(n); continue; } bad++; console.log('FAIL ' + n + ' ' + v.id + ' x' + v.n + '  ' + v.ex.join(' | ')); }
    if (x.touch.length && !FINGER[x.u]) { bad++; console.log('FAIL ' + n + ' answers only a finger or mouse: ' + x.touch.join(', ')); } }
  for (const [k, v] of Object.entries(advice)) console.log('advice ' + k + ' on ' + v.length + ': ' + v.slice(0, 8).join(' '));
  console.log('=== screen readers and keys: ' + (bad ? 'FAIL ' + bad : 'PASS') + ', ' + res.length + ' pages, ' + left + ' left on purpose ==='); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('STOP ' + e.message.slice(0, 300)); process.exit(1); });
