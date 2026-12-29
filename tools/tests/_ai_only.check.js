#!/usr/bin/env node
/* node tools/tests/_ai_only.check.js : the talk-only screen (#voice) with a stand-in recogniser and a stand-in voice that writes down what it says: the way in, touch and speak, answers,
   tools (next, open), commands, the way out (two touches; one key), kept after a reload, a second language, a device without the voice, very large words that fit, light and dark.
   Four parts at once; one alone: --part phone | desktop | langs-1 | langs-2. Pictures: tools/shots/ai/only-*.png */
'use strict';
const PART = (i => i < 0 ? '' : process.argv[i + 1])(process.argv.indexOf('--part')), PARTS = ['phone', 'desktop', 'langs-1', 'langs-2'];
if (!PART) {
  Promise.all(PARTS.map(part => new Promise(done => { let out = ''; const c = require('child_process').spawn(process.execPath, [__filename, '--part', part]); c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; }); c.on('close', code => { console.log('\n######## ' + part + '\n' + out.trim()); done([part, code]); }); }))).then(all => { const lost = all.filter(x => x[1] !== 0).map(x => x[0]); console.log(lost.length ? '\nFAIL in: ' + lost.join(', ') : '\nPASS: all parts'); process.exit(lost.length ? 1 : 0); });
} else {
const path = require('path'), fs = require('fs'), T = path.join(__dirname, '..'), { chromium } = require(path.join(T, 'node_modules', 'playwright-core'));
let exe = require(path.join(T, 'chrome-path.js')); exe = typeof exe === 'function' ? exe() : exe.find ? exe.find() : exe.chromePath ? exe.chromePath() : exe.path || exe;
const PORT = Number(require('child_process').execFileSync(process.execPath, ['-e', "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})"])), URL = 'http://localhost:' + PORT + '/';
const server = require('child_process').spawn(process.execPath, [path.join(T, 'serve.js'), String(PORT)], { stdio: 'ignore' }); process.on('exit', () => server.kill());
const SHOTS = path.join(T, 'shots', 'ai'); fs.mkdirSync(SHOTS, { recursive: true });
const bad = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) bad.push(m); };
/* __hear: what the recogniser will hear, one entry for each time it is started: 'words', ['first guess', 'second guess'] or {error: 'no-speech'}.
   __said: every sentence spoken, [language, text, rate]; __slow: how long one sentence takes (ms) */
const fake = codes => {
  window.__hear = []; window.__rec = []; window.__said = []; window.__slow = 25; window.__cancel = 0;
  class R {
    start() { const turn = window.__hear.shift() || { error: 'no-speech' }; window.__rec.push(this.lang); this.timers = []; const at = (ms, f) => this.timers.push(setTimeout(() => { if (!this.dead) f(); }, ms)); at(10, () => this.onstart && this.onstart());
      if (turn.error) return at(400, () => { this.onerror({ error: turn.error }); this.end(); });
      const g = [].concat(turn); at(350, () => this.onresult({ results: [Object.assign([{ transcript: g[0].split(' ')[0] }], { isFinal: false })] })); at(600, () => { this.onresult({ results: [Object.assign(g.map(t => ({ transcript: t })), { isFinal: true })] }); if (!this.continuous) at(60, () => this.end()); }); }
    end() { if (this.dead) return; this.dead = true; this.onend && this.onend(); } stop() { setTimeout(() => this.end(), 40); } abort() { this.dead = true; this.timers.forEach(clearTimeout); } }
  window.SpeechRecognition = window.webkitSpeechRecognition = R;
  const line = []; let now = null; const next = () => { if (now || !line.length) return; now = line.shift(); const me = now; if (now.volume !== 0) window.__said.push([now.lang, now.text, now.rate]); setTimeout(() => { if (now !== me) return; now = null; me.onend && me.onend({}); next(); }, window.__slow); };
  const s = { get speaking() { return !!now; }, pending: false, getVoices: () => codes.map(c => ({ lang: c + '-IN', name: c, localService: true, default: false })), addEventListener() { }, resume() { }, pause() { }, cancel() { window.__cancel++; line.length = 0; const old = now; now = null; if (old && old.onerror) setTimeout(() => old.onerror({ error: 'canceled' }), 0); }, speak(u) { line.push(u); next(); } };
  Object.defineProperty(window, 'speechSynthesis', { value: s }); window.SpeechSynthesisUtterance = function (t) { this.text = t; this.volume = 1; this.rate = 1; this.lang = ''; };
};
const ALL = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'];
(async () => {
  await new Promise(r => setTimeout(r, 900));
  const b = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
  const DESK = { viewport: { width: 1280, height: 800 } }, PHONE = { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' };
  const open = async (kind, at, l, voices = ALL, theme = '') => {
    const cx = await b.newContext(kind), p = await cx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.route('**/voice/talk/**', r => r.fulfill({ status: 404, body: '' }));      /* the recorded voice has its own check: _ai_clips */
    await p.route('**/__store/**', r => { errs.push('a question was sent without a yes'); return r.abort(); }); await cx.grantPermissions(['microphone'], { origin: URL.slice(0, -1) }).catch(() => { });
    await p.addInitScript(fake, voices); await p.addInitScript(([l, theme]) => { if (location.protocol !== 'http:') return; if (!localStorage.getItem('edu.lang')) { localStorage.setItem('edu.lang', l); if (theme) localStorage.setItem('edu.theme', theme); } if (l === 'en') sessionStorage.setItem('aip.home', 'en'); window.AIP_SEND = { firestore: '/__store' }; /* never the real database */ }, [l, theme]);
    await p.goto(URL + at, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.AGENT, null, { timeout: 30000 });
    const W = ms => p.waitForTimeout(ms), st = () => p.evaluate(() => document.querySelector('#v-voice').dataset.state), text = () => p.locator('#only-text').innerText(), url = () => p.evaluate(() => location.hash);
    const until = async (f, a, ms = 9000) => { try { await p.waitForFunction(f, a, { timeout: ms }); return true; } catch (e) { return false; } }, idle = () => until(() => document.querySelector('#v-voice').dataset.state === 'idle');
    const press = () => kind.hasTouch ? p.touchscreen.tap(180, 640) : p.mouse.click(640, 700);
    /* touch, say something, wait until the answer has been said; gives what was spoken after the touch */
    const ask = async (...t) => { await p.evaluate(t => { __hear = [t]; __said.length = 0; }, t.length > 1 ? t : t[0]); await press(); await until(() => document.querySelector('#v-voice').dataset.state === 'listening', null, 4000); await until(() => !['listening', 'thinking'].includes(document.querySelector('#v-voice').dataset.state)); await idle(); return p.evaluate(() => __said.map(x => x[1]).join(' ')); };
    const fits = () => p.evaluate(() => { const w = document.querySelector('.only-w'), x = document.querySelector('#only-x').getBoundingClientRect(), svg = document.querySelector('#only svg').getBoundingClientRect(); return { side: document.documentElement.scrollWidth <= innerWidth && w.scrollWidth <= w.clientWidth, tall: w.scrollHeight - w.clientHeight, x: x.left >= 0 && x.right <= innerWidth && x.height >= 48, apart: x.bottom <= svg.top || x.left >= svg.right || x.right <= svg.left }; });
    return { cx, p, errs, W, st, text, url, until, idle, press, ask, fits, shot: n => p.screenshot({ path: path.join(SHOTS, 'only-' + n + '.png') }) };
  };

  if (PART.startsWith('langs')) {
    const Q = l => JSON.parse(fs.readFileSync(path.join(T, 'tests', 'facts-questions', l + '.json'), 'utf8')), codes = ALL.filter(l => l !== 'en' && l !== 'hi').filter((l, i) => i % 2 === (PART.endsWith('1') ? 0 : 1));
    await Promise.all([0, 1].map(async k => { for (const l of codes.filter((c, i) => i % 2 === k)) {
      const { cx, p, errs, text, until, idle, press, ask, fits, shot } = await open(PHONE, l + '/#voice', l, ALL, l === 'ta' || l === 'ur' ? 'light' : 'dark'); await until(() => document.querySelector('#only-text').textContent);
      const first = await text(); await press(); await until(() => __said.length > 0); await idle(); const hello = await text(), f0 = await fits(); await shot(l + '-hello');
      const own = await p.evaluate(l => __said.length && __said.every(x => x[0].startsWith(l)), l), help = await ask(Q(l).cmd_help ? Q(l).cmd_help[0] : 'help'), f1 = await fits(); await shot(l + '-help'); const tom = await ask(Q(l).tomorrow[0]), num = await ask(Q(l).ambulance ? Q(l).ambulance[0] : Q(l).women[0]);
      ok(first && hello.length > first.length && own, l + ': the first touch explains the screen in its own voice'); ok(f0.side && f0.x && f0.apart && f0.tall <= 0 && f1.side && f1.tall <= 0, l + ': the words fit (' + [f0.tall, f1.tall] + ')'); ok(help.length > 40, l + ': help is said'); ok(/\d/.test(tom) && /\d/.test(num) && !/\d{3}/.test(num.replace(/\d{4}/g, '')), l + ': tomorrow and a helpline: ' + num.slice(0, 60)); ok(!errs.length, l + ': no script errors' + (errs[0] ? ': ' + errs[0] : '')); await cx.close();
    } }));
    if (PART.endsWith('1')) {
    /* no voice for the language: Gujarati is read by the Hindi voice, Urdu only stands on the screen and is told to a screen reader */
    const m = await open(PHONE, 'gu/#voice', 'gu', ['en', 'hi']); await m.press(); await m.until(() => __said.length > 0); await m.idle(); ok(await m.p.evaluate(() => __said.every(x => x[0].startsWith('hi') && !/[\u0a80-\u0aff]/.test(x[1]))), 'gu without its voice: the Hindi voice reads it, in Hindi letters: ' + await m.p.evaluate(() => (__said[0] || [])[1])); await m.cx.close();
    const u = await open(PHONE, 'ur/#voice', 'ur', ['en', 'hi']); await u.press(); await u.until(() => __said.length > 0); await u.idle(); const said = await u.p.evaluate(() => __said.map(x => x[0] + ' ' + x[1]).join(' ')); ok(/^en/.test(said) && /no voice/.test(said) && await u.p.evaluate(() => document.querySelector('#only-text').getAttribute('aria-live')) === 'assertive', 'ur without a voice: says so once in English, and the text is announced'); await u.cx.close(); }
  } else {
    const kind = PART === 'phone' ? PHONE : DESK, who = PART, o = await open(kind, 'hi/', 'hi'), { cx, p, errs, W, st, text, url, until, idle, press, ask, fits, shot } = o; await p.waitForFunction(() => AGENT.last && document.querySelector('#acts .btn'));
    /* the way in: the second hidden button at the top, reached with the Tab key and by screen readers */
    const names = []; for (let i = 0; i < 4; i++) { await p.keyboard.press('Tab'); names.push(await p.evaluate(() => document.activeElement.id)); if (names[i] === 'to-only') break; } ok(names.includes('to-only'), who + ': the Tab key reaches "talk only": ' + names);
    await shot(who + '-way-in'); await p.keyboard.press('Enter'); await until(() => __said.length > 0); ok(await url() === '#voice' && await p.evaluate(() => document.activeElement.id) === 'only', who + ': it opens the screen, and the place is its one button');
    ok(await until(() => /छु|छू/.test(__said.map(x => x[1]).join(' '))), who + ': hello explains it: ' + (await p.evaluate(() => __said.map(x => x[1]).join(' '))).slice(0, 90)); await idle(); let f = await fits(); ok(f.side && f.tall <= 0 && f.x && f.apart, who + ': hello fits the screen (' + f.tall + ')'); await shot(who + '-hello');
    ok(await p.evaluate(() => ['.top', '.dock', '#world'].every(s => { const e = document.querySelector(s); return !e || getComputedStyle(e).display === 'none'; })), who + ': nothing else is on the screen');
    /* listening: the whole screen changes its colour */
    await p.evaluate(() => { __hear = ['कल क्या तारीख है']; __said.length = 0; }); const calm = await p.evaluate(() => getComputedStyle(document.querySelector('#v-voice')).backgroundColor); await press(); await until(() => document.querySelector('#v-voice').dataset.state === 'listening'); await W(120); const hot = await p.evaluate(() => getComputedStyle(document.querySelector('#v-voice')).backgroundColor); ok(calm !== hot && (await p.evaluate(() => __rec[__rec.length - 1])) === 'hi-IN', who + ': it listens in Hindi and the screen changes colour'); await shot(who + '-listening');
    await until(() => __said.length > 0); await idle(); ok(/^कल .*20\d\d है/.test(await text()), who + ': tomorrow: ' + await text()); await shot(who + '-answer');
    let a = await ask('एम्बुलेंस का नंबर क्या है'); ok(/1 0 8/.test(a) && /108/.test(await text()), who + ': the ambulance number is said digit by digit'); a = await ask('7 का पहाड़ा'); ok(/गुणा|गुना/.test(a) && /70/.test(a), who + ': the table of 7 is said: ' + a.slice(0, 60)); f = await fits(); ok(f.side && f.tall <= 0, who + ': the long table fits (' + f.tall + ')'); await shot(who + '-table');
    a = await ask('12 गुणा 13'); ok(/156/.test(a), who + ': a sum: ' + a.slice(0, 50));
    /* commands */
    a = await ask('फिर से बोलो'); ok(/156/.test(a), who + ': "again" repeats it'); await ask('धीरे बोलो'); const slow = await p.evaluate(() => __said.map(x => x[2])); ok(slow[slow.length - 1] < 1 && /156/.test(await p.evaluate(() => __said.map(x => x[1]).join(' '))), who + ': "slower" speaks slower and says it once more: ' + slow[slow.length - 1]); await ask('तेज़ बोलो');
    await p.evaluate(() => { __hear = []; __said.length = 0; }); await press(); await until(() => __said.length > 0); await idle(); ok(/सुनाई|सुना/.test(await text()), who + ': nothing heard: ' + await text());
    /* speaking: a touch makes it quiet and it listens */
    await p.evaluate(() => { __slow = 1500; __hear = ['मदद', 'कल क्या तारीख है']; }); await press(); await until(() => document.querySelector('#v-voice').dataset.state === 'speaking'); await press(); ok(await until(() => document.querySelector('#v-voice').dataset.state === 'listening', null, 3000), who + ': a touch while it speaks: quiet, and it listens'); await p.evaluate(() => { __slow = 25; }); await until(() => /20\d\d/.test(document.querySelector('#only-text').textContent)); await idle();
    /* tools: offered, the next one, open */
    a = await ask('किराए की रसीद बनानी है'); ok(/खोल/.test(a), who + ': a tool is offered: ' + a.slice(0, 110)); const one = await text(); await shot(who + '-tool'); a = await ask('अगला'); ok(await text() !== one, who + ': the next one: ' + a.slice(0, 60)); a = await ask('ggg hhh jjj'); ok(!/खोलूँ|undefined|null/.test(a) && a.length > 10, who + ': not understood: ' + a.slice(0, 80));
    await ask('कैलेंडर'); ok(!/undefined|null|NaN/.test(await text()), who + ': a page or a tool: ' + (await text()).slice(0, 80));
    /* kept after a reload; it waits for a touch, says nothing by itself */
    await p.goto('about:blank'); await p.goto(URL + 'hi/'); await p.waitForFunction(() => window.AGENT); await until(() => location.hash === '#voice'); await W(900); ok(await url() === '#voice' && await p.evaluate(() => !document.querySelector('#v-voice').hidden && __said.length === 0), who + ': kept for the next visit, and silent until touched');
    ok(await p.evaluate(() => !AGENT.scene), who + ': no 3D world is built for it'); a = await ask('होली कब है'); ok(/होली/.test(a) && /20\d\d/.test(a), who + ': a festival, with the first touch after coming back: ' + a.slice(0, 70));
    /* another language by voice */
    await p.evaluate(() => { __hear = ['speak in English']; __said.length = 0; }); await press(); ok(await until(() => document.documentElement.lang === 'en' && __said.some(x => x[0].startsWith('en') && /touch/i.test(x[1])), null, 12000), who + ': "speak in English" changes the language and says hello there'); await idle(); a = await ask('how many days until Diwali'); ok(/Diwali/.test(a) && /days/.test(a), who + ': and answers in English: ' + a.slice(0, 80));
    /* out: one stray touch only warns; the second leaves. A key leaves at once */
    const x = p.locator('#only-x'); await p.evaluate(() => { __said.length = 0; }); await x.click(); await until(() => __said.length > 0); ok(await url() === '#voice', who + ': one touch on Close only says so: ' + (await text()).slice(0, 70)); await x.click(); ok(await until(() => location.hash !== '#voice' && document.querySelector('#v-voice').hidden), who + ': the second touch closes it'); await until(() => document.querySelector('#acts .btn, #q')); ok(await p.evaluate(() => getComputedStyle(document.querySelector('.top')).display !== 'none' && !localStorage.getItem('aip.agent.voice')), who + ': the ordinary page is back, and it is not kept any more'); ok(await until(() => AGENT.scene, null, 30000), who + ': the 3D cards come after all');
    /* told in words on the ordinary page */
    await p.fill('#q', 'I am blind'); await p.press('#q', 'Enter'); ok(await until(() => location.hash === '#voice'), who + ': "I am blind" on the ordinary page opens it'); await idle(); await p.locator('#only-x').focus(); await p.keyboard.press('Enter'); ok(await until(() => location.hash !== '#voice'), who + ': with a key Close works at once');
    /* open: the tool's own page */
    await p.goto(URL + 'hi/#voice'); await p.evaluate(() => location.reload()); await p.waitForFunction(() => window.AGENT); await until(() => document.querySelector('#only-text').textContent); await ask('किराए की रसीद बनानी है'); await p.evaluate(() => { __hear = ['हाँ खोलो']; }); await press(); let went = true; try { await p.waitForURL(/apps\/rent-receipt-maker/, { timeout: 12000 }); } catch (e) { went = false; } ok(went, who + ': "yes, open it" opens the tool: ' + p.url().replace(URL, '/'));
    ok(!errs.length, who + ': no script errors' + (errs[0] ? ': ' + errs[0] : '')); await cx.close();
    /* the light look, and a small old phone lying on its side */
    const g = await open(kind, 'hi/#voice', 'hi', ALL, 'light'); await g.press(); await g.until(() => __said.length > 0); await g.idle(); await g.shot(who + '-light'); await g.p.evaluate(() => { __hear = ['7 का पहाड़ा']; }); await g.press(); await g.until(() => document.querySelector('#v-voice').dataset.state === 'listening'); await g.W(150); await g.shot(who + '-light-listening');
    if (who === 'phone') { await g.idle(); await g.p.setViewportSize({ width: 640, height: 340 }); await g.W(200); const s = await g.fits(); ok(s.side && s.x && s.apart, who + ': on its side'); await g.shot('phone-side'); await g.p.setViewportSize({ width: 320, height: 568 }); await g.W(200); const t = await g.fits(); ok(t.side && t.x && t.apart, who + ': 320 wide (' + t.tall + ' more to scroll)'); await g.shot('phone-320'); }
    ok(!g.errs.length, who + ': light: no script errors'); await g.cx.close();
  }
  await b.close(); server.kill(); console.log(bad.length ? '\n' + bad.length + ' FAILED' : '\nPASS'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('FAIL  the check itself stopped: ' + e.message.split('\n').slice(0, 3).join(' ')); server.kill(); process.exit(1); });
}
