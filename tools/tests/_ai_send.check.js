/* node tools/tests/_ai_send.check.js [ta ur ...]
   "May I send this?" on the talk-only screen: nothing may leave the device before a clear spoken yes, and then only the words. The addresses are stand-ins: nothing goes online.
   All 12 languages: one unknown question, refused, then allowed; English and Hindi: every way it can go (helper on, off, no answer, does not know, a new question instead of an answer). */
const path = require('path'), T = path.join(__dirname, '..'), { spawn } = require('child_process'), { chromium } = require(path.join(T, 'node_modules', 'playwright-core')), exe = require(path.join(T, 'chrome-path'))();
const src = require('fs').readFileSync(path.join(__dirname, '_ai_only.check.js'), 'utf8'), fake = eval('(' + src.slice(src.indexOf('const fake = ') + 13, src.indexOf('\nconst ALL')).replace(/;\s*$/, '') + ')');
const PORT = 8000 + Math.floor(Math.random() * 900), URL = 'http://localhost:' + PORT + '/', server = spawn(process.execPath, [path.join(T, 'serve.js'), String(PORT)], { stdio: 'ignore' });
const ALL = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'], pick = process.argv.slice(2).filter(x => ALL.includes(x)), codes = pick.length ? pick : ALL;
const Q = { en: 'who invented the telephone', hi: 'टेलीफोन किसने बनाया था', bn: 'টেলিফোন কে আবিষ্কার করেছিলেন', mr: 'टेलिफोनचा शोध कोणी लावला', gu: 'ટેલિફોનની શોધ કોણે કરી', pa: 'ਟੈਲੀਫੋਨ ਦੀ ਖੋਜ ਕਿਸਨੇ ਕੀਤੀ', or: 'ଟେଲିଫୋନ କିଏ ଉଦ୍ଭାବନ କରିଥିଲେ', ta: 'தொலைபேசியை கண்டுபிடித்தவர் யார்', te: 'టెలిఫోన్ ఎవరు కనిపెట్టారు', kn: 'ಟೆಲಿಫೋನ್ ಯಾರು ಕಂಡುಹಿಡಿದರು', ml: 'ടെലിഫോൺ കണ്ടുപിടിച്ചത് ആരാണ്', ur: 'ٹیلیفون کس نے ایجاد کیا تھا' };
let tools = 0; const bad = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + m); if (!c) bad.push(m); };
(async () => {
  const { factFile } = await import('./_facts_load.mjs'); await new Promise(r => setTimeout(r, 700));
  const b = await chromium.launch({ executablePath: exe, headless: true }), DESK = { viewport: { width: 1000, height: 700 } };
  const open = async (l, send) => {
    const cx = await b.newContext(DESK), p = await cx.newPage(), errs = [], sent = []; p.on('pageerror', e => errs.push(e.message)); await cx.grantPermissions(['microphone'], { origin: URL.slice(0, -1) }).catch(() => { });
    const o = { helper: () => ({ status: 200, body: { answer: 'Graham Bell', known: true } }), store: () => ({ status: 200, body: {} }) };
    await p.route('**/*', async r => { const q = r.request(), u = q.url(); if (u.includes('/voice/talk/')) return r.fulfill({ status: 404, body: '' });      /* the recorded voice has its own check: _ai_clips */
      if (u.startsWith(URL) && !u.includes('/__')) return r.continue(); if (u.includes('/__')) { const k = u.includes('/__helper') ? 'helper' : 'store'; sent.push([k, q.postDataJSON(), q.headers()]); const a = o[k](); return r.fulfill({ status: a.status, contentType: 'application/json', body: JSON.stringify(a.body) }); } if (!/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)) sent.push(['OUTSIDE', u]); return r.abort(); });
    await p.addInitScript(fake, ALL); await p.addInitScript(([l, s]) => { if (location.protocol !== 'http:') return; localStorage.setItem('edu.lang', l); if (l === 'en') sessionStorage.setItem('aip.home', 'en'); window.AIP_SEND = s; }, [l, { save: !!send.save, helper: send.helper ? '/__helper' : '', firestore: '/__store' }]);
    await p.goto(URL + (l === 'en' ? '' : l + '/') + '#voice', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.AGENT, null, { timeout: 40000 });
    const state = () => p.evaluate(() => document.querySelector('#v-voice').dataset.state), until = async (f, ms = 12000) => { try { await p.waitForFunction(f, null, { timeout: ms }); return true; } catch (e) { return false; } };
    const quiet = async () => { let n = 0; for (let i = 0; i < 160 && n < 6; i++) { await p.waitForTimeout(50); n = (await state()) === 'idle' ? n + 1 : 0; } };
    await p.mouse.click(500, 600); await quiet();
    const ask = async t => { await p.evaluate(t => { __hear = [t]; __said.length = 0; }, t); await p.mouse.click(500, 600); await until(() => document.querySelector('#v-voice').dataset.state === 'listening', 5000); await until(() => !['listening'].includes(document.querySelector('#v-voice').dataset.state)); await quiet(); return p.evaluate(() => __said.map(x => x[1]).join(' ')); };
    /* a question may first be answered with a tool: "no" to that leads to the question about sending */
    const to = async (t, no, S) => { const a = await ask(t); if (!a.includes(S.notit)) return a; tools++; return ask(no); };
    return { p, cx, errs, sent, o, ask, to };
  };
  const words = async l => { const D = await factFile(l), S = D.say; return { S, yes: D.yn.yes.split('|')[0], no: D.yn.no.split('|')[0], again: D.words.again.split('|')[0], slow: D.words.slow.split('|')[0] }; }, start = s => s.split(/[{]/)[0].trim().slice(0, 24);
  const saved = s => s[1].writes[0].update.fields;
  async function each(l) {
    const { S, yes, no, again, slow } = await words(l), g = await open(l, { save: true }), a = await g.to(Q[l], no, S);
    ok(a.includes(start(S.ask_save)) && a.includes(Q[l]), l + ': asks before sending and reads the words back: ' + a.slice(0, 70)); ok(!g.sent.length, l + ': nothing sent yet');
    ok((await g.ask(no)).includes(S.notsent) && !g.sent.length, l + ': "' + no + '": nothing sent'); let r = await g.ask(again); ok(r.includes(S.notsent) && !r.includes(Q[l]), l + ': "' + again + '" after a no does not ask the old question again: ' + r.slice(0, 60)); await g.ask(yes); ok(!g.sent.length, l + ': a yes after that sends nothing');
    /* "slower" and "again" while it waits for the yes: the question is asked again, and still waits */
    await g.to(Q[l], no, S); r = await g.ask(slow); ok(r.includes(S.slow) && r.includes(Q[l]) && !g.sent.length, l + ': "' + slow + '": the question once more, slower'); r = await g.ask(again); ok(r.includes(Q[l]) && !g.sent.length, l + ': "' + again + '": the question once more'); const d = await g.ask(yes); ok(d.includes(S.saved), l + ': "' + yes + '": ' + d);
    ok(g.sent.length === 1 && g.sent[0][0] === 'store' && saved(g.sent[0]).q.stringValue === Q[l] && saved(g.sent[0]).lang.stringValue === l && Object.keys(saved(g.sent[0])).length === 2, l + ': the words and the language are sent once, nothing else'); ok(!g.errs.length, l + ': no script errors ' + g.errs.join(' | ')); await g.cx.close();
  }
  async function ways(l) {
    const { S, yes, no } = await words(l); let g = await open(l, { save: true, helper: true }), a = await g.to(Q[l], no, S);
    ok(a.includes(S.ask_ai) && !g.sent.length, l + ': helper on: asks first'); a = await g.ask(yes); ok(a.includes('Graham Bell') && a.includes(S.ai[1]) && a.includes(start(S.ai[0])), l + ': says that an AI answers, and that it can be wrong: ' + a.slice(0, 90)); ok(g.sent.length === 1 && g.sent[0][0] === 'helper' && g.sent[0][1].q === Q[l], l + ': only the helper got the words'); ok(!g.sent[0][2].cookie, l + ': no cookies');
    a = await g.to(Q[l], no, S); ok(a.includes(S.ask_ai2) && !a.includes(S.ask_ai) && g.sent.length === 1, l + ': the second time a short question, still no sending without a yes');
    a = await g.ask(l === 'en' ? 'what day is it tomorrow' : 'कल कौन सा दिन है'); ok(/20\d\d/.test(a) && g.sent.length === 1, l + ': another question instead of an answer is not a yes: ' + a.slice(0, 50)); a = await g.ask(yes); ok(g.sent.length === 1, l + ': a yes later on sends nothing');
    g.o.helper = () => ({ status: 200, body: { answer: 'I do not know', known: false } }); await g.to(Q[l], no, S); a = await g.ask(yes); ok(a.includes('I do not know') && a.includes(start(S.ask_save)) && g.sent.filter(x => x[0] === 'store').length === 0, l + ': the helper does not know: offers to note it, sends nothing by itself'); a = await g.ask(yes); ok(a.includes(S.saved) && g.sent.filter(x => x[0] === 'store').length === 1, l + ': then a yes notes it');
    g.o.helper = () => ({ status: 503, body: {} }); g.o.store = () => ({ status: 403, body: {} }); await g.to(Q[l], no, S); a = await g.ask(yes); ok(a.includes(S.ai_fail) && a.includes(start(S.ask_save)), l + ': the helper is down: says so'); a = await g.ask(yes); ok(a.includes(S.save_fail), l + ': saving refused: says that nothing was sent');
    const n = g.sent.length; await g.to(Q[l] + ' 98765 43210', no, S); await g.ask(yes); ok(!/9876/.test(JSON.stringify(g.sent[n][1])), l + ': a phone number is taken out'); ok(!g.errs.length && !g.sent.some(x => x[0] === 'OUTSIDE'), l + ': no script errors, no outside address'); await g.cx.close();
    g = await open(l, {}); a = await g.ask(Q[l]); ok(!a.includes(S.notit) && !a.includes(start(S.ask_save)), l + ': both off: as before'); a = await g.ask(yes); ok(!g.sent.length, l + ': both off: nothing can be sent'); await g.cx.close();
  }
  const jobs = [...codes.filter(l => l === 'en' || l === 'hi').map(l => () => ways(l)), ...codes.map(l => () => each(l))]; await Promise.all([1, 2, 3, 4].map(async () => { while (jobs.length) await jobs.shift()().catch(e => ok(false, 'stopped: ' + e.message.split('\n')[0])); }));
  await b.close(); server.kill(); console.log(tools + ' questions were first answered with a tool'); console.log(bad.length ? '\n' + bad.length + ' FAILED' : '\nPASS'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('FAIL  the check itself stopped: ' + e.message.split('\n')[0]); server.kill(); process.exit(1); });
