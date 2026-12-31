/* Interaction test for the Mic, Camera & Keyboard Test (run by tools/verify.js in en and hi).
   Chrome brings a stand-in camera (moving picture) and microphone (silence with a beep). Everything else a person may meet is played here: refused, refused by the system,
   missing, used by another program, unplugged, silent, quiet, too loud, a black picture, a permission that comes after the person has left.
   Watched all the time: every stream the page got is really stopped, and no way leads from a microphone to the loudspeaker. */
module.exports = async function ({ page, lang, expect, t, log }) {
  const S = (fn, arg) => page.evaluate(fn, arg), txt = async (sel) => ((await page.textContent(sel)) || '').trim();
  const until = async (fn, arg, what, ms = 9000) => { try { await page.waitForFunction(fn, arg, { timeout: ms, polling: 50 }); } catch (e) { throw new Error('waited in vain for: ' + what + ' · ' + JSON.stringify(await S(() => ({ mic: __appTest.R.mic, cam: __appTest.R.cam, part: __appTest.part, on: [__appTest.Mic.on, __appTest.Cam.on, __appTest.Q.on] })))); } };
  const shown = (sel) => S((q) => { const e = document.querySelector(q); return !!e && !e.hidden && e.getClientRects().length > 0; }, sel);
  const allOff = async (what) => { const n = await S(() => __w.got.reduce((a, s) => a + s.getTracks().filter((x) => x.readyState !== 'ended').length, 0)); expect(n === 0, what + ': every track is stopped, still running: ' + n); };
  const part = async (key) => { await S((k) => { EDU.pane.view(k); }, key); await page.waitForTimeout(60); };
  const mode = (m) => S((x) => { __w.mode = x; }, m);
  const before = await S(() => JSON.stringify(Object.keys(localStorage).sort()));

  /* ---------- the watchers ---------- */
  await S(() => {
    const w = window.__w = { got: [], calls: [], mode: {}, edges: [], keep: [] }, md = navigator.mediaDevices, real = md.getUserMedia.bind(md), err = (n, m) => { const e = new Error(m || n); Object.defineProperty(e, 'name', { value: n }); return e; };
    const tone = (amp) => { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), d = c.createMediaStreamDestination(); o.frequency.value = 300; g.gain.value = amp; w.conn.call(o, g); w.conn.call(g, d); o.start(); w.keep.push(c); return d.stream; };
    const picture = (col, still) => { const c = document.createElement('canvas'); c.width = 640; c.height = 360; const x = c.getContext('2d'); let i = 0; const id = setInterval(() => { i++; x.fillStyle = col; x.fillRect(0, 0, 640, 360); if (!still) { x.fillStyle = '#fff'; x.fillRect(i % 600, 100, 40, 40); } else { x.fillStyle = i % 2 ? '#000000' : '#010101'; x.fillRect(0, 0, 2, 2); } }, 40); w.keep.push(id); return c.captureStream(25); };
    w.gone = []; const rev = URL.revokeObjectURL.bind(URL); URL.revokeObjectURL = (u) => { w.gone.push(u); rev(u); };
    w.conn = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (to, a, b) { w.edges.push([this, to, a, b]); return w.conn.apply(this, arguments); };
    md.getUserMedia = async (c) => {
      w.calls.push(JSON.parse(JSON.stringify(c))); const m = w.mode; if (m.wait) await new Promise((r) => setTimeout(r, m.wait));
      if (m.both && c.audio && c.video) throw err(m.both[0], m.both[1]);
      for (const k of ['audio', 'video']) if (c[k] && Array.isArray(m[k])) throw err(m[k][0], m[k][1]);
      let s; if (typeof m.audio === 'number' || typeof m.video === 'string') { const tr = []; if (c.audio) tr.push(...(typeof m.audio === 'number' ? tone(m.audio) : await real({ audio: true })).getTracks()); if (c.video) tr.push(...(m.video ? picture(m.video, m.video === '#000') : await real({ video: true })).getTracks()); s = new MediaStream(tr); } else s = await real(c);
      if (m.label) s.getTracks().forEach((x) => Object.defineProperty(x, 'label', { value: m.label }));
      w.got.push(s); return s;
    };
    /* can the sound of a microphone reach the loudspeaker? */
    w.howls = () => { const next = (n) => w.edges.filter((e) => e[0] === n).map((e) => e[1]), seen = new Set(), go = (n) => { if (seen.has(n)) return false; seen.add(n); return n instanceof AudioDestinationNode || next(n).some(go); }; return w.edges.some((e) => e[0] instanceof MediaStreamAudioSourceNode && go(e[0])); };
  });

  /* ---------- the quick check: one button, three answers, everything off again ---------- */
  expect(await shown('#q-go') && await txt('#q-go') === t('q_start'), 'the start button is there');
  expect(await S(() => { const b = document.querySelector('#q-go').getBoundingClientRect(); return document.querySelector('#q-rows').classList.contains('new') && b.top > 0 && b.bottom < innerHeight; }), 'the start button stands on the first screen');
  expect(await txt('#q-mic-t') === t('st_none') && !(await shown('#q-fix')) && !(await shown('#rep')), 'nothing is said before the check');
  await page.click('#q-go');
  await until(() => __appTest.R.mic && /ok|high/.test(__appTest.R.mic.s) && __appTest.R.cam && __appTest.R.cam.s === 'ok', null, 'microphone and camera work');
  expect((await S(() => __w.calls.length)) === 1, 'one question for both devices, asked ' + await S(() => __w.calls.length));
  expect(await S(() => { const c = __w.calls[0]; return !!c.audio && !!c.video && c.video.facingMode.ideal === 'user'; }), 'asks for microphone and front camera together');
  expect(await txt('#q-cam-t') === t('r_ok_cam') && await S(() => document.querySelector('#q-stage').classList.contains('on')), 'the picture is shown');
  expect(await txt('#q-spk-t') === t('st_spk') && await txt('#q-go') === t('end'), 'the speaker is still open');
  expect(await S(() => document.querySelector('#q-v').classList.contains('mirror')), 'the picture is a mirror here too, also when the camera part was never open');
  await page.click('#q-play');
  expect(await S(() => __appTest.Snd.k) === 'b' && await shown('#q-yes') && await txt('#q-spk-t') === t('heard') && await txt('#q-h') === t('heard'), 'the sound plays and the page asks: ' + await txt('#q-h'));
  await page.waitForTimeout(250);
  await page.click('#q-yes');
  await until(() => !__appTest.Q.on, null, 'the check ends by itself');
  expect(await txt('#q-h') === t('sum_ok') && await txt('#q-note') === t('now_off'), 'says that all three work and that everything is off: ' + await txt('#q-h'));
  await allOff('after the check'); expect(!(await S(() => document.querySelector('#q-stage').classList.contains('on'))), 'the picture is gone');
  const rep = await S(() => __appTest.report());
  expect(rep.includes(t('r_ok_cam')) && rep.includes(t('r_ok_spk')) && /\d+ × \d+/.test(rep) && /Chrome \d+/.test(rep), 'the result names size and browser: ' + rep);
  expect(await txt('#rep-t') === rep.trim(), 'what is copied can be read first');
  log('result', rep.replace(/\n/g, ' / '));

  /* ---------- refused: both told once, one box, the next step, and a second try ---------- */
  await mode({ audio: ['NotAllowedError'], video: ['NotAllowedError'] }); await S(() => { __w.calls = []; navigator.permissions.query = async () => ({ state: 'denied' }); });
  await page.click('#q-go');
  await until(() => __appTest.R.mic && __appTest.R.mic.s === 'deny' && __appTest.R.cam.s === 'deny', null, 'refused');
  expect(await S(() => __w.calls.length) === 1, 'a refusal is not asked again');
  expect(await txt('#q-mic-t') === t('f_deny_mic') && await txt('#q-cam-t') === t('f_deny_cam'), 'says which device is refused');
  expect(await S(() => document.querySelectorAll('#q-fix h3').length) === 1 && (await txt('#q-fix ul')).includes(t('s_site')), 'one box with the next step');
  await page.click('#q-play'); await page.waitForTimeout(100); await page.click('#q-no');
  expect(await txt('#q-h') === t('sum_n', { n: '0' }) && await S(() => document.querySelectorAll('#q-fix h3').length) === 2, 'none of three, the speaker has its own steps: ' + await txt('#q-h'));
  await mode({}); await page.click('#q-fix button');
  await until(() => __appTest.R.mic && /ok|high/.test(__appTest.R.mic.s) && __appTest.R.cam && __appTest.R.cam.s === 'ok' && !__appTest.Q.on, null, 'second try works and, with all three answered, ends');
  await allOff('after the second try'); expect(await txt('#q-h') === t('sum_n', { n: '2' }) && await txt('#q-go') === t('q_again') && await shown('#q-play'), 'two of three, and the speaker can be tried again: ' + await txt('#q-h'));
  await page.click('#q-play'); await page.waitForTimeout(100); await page.click('#q-yes'); expect(await txt('#q-h') === t('sum_ok'), 'now all three');

  /* ---------- the camera was refused long ago, about the microphone nobody was ever asked: the browser says no to both together, the microphone still gets its question ---------- */
  await mode({ both: ['NotAllowedError'], video: ['NotAllowedError'] }); await S(() => { __w.calls = []; navigator.permissions.query = async (q) => ({ state: q.name === 'camera' ? 'denied' : 'prompt' }); });
  await page.click('#q-go'); await until(() => __appTest.R.mic && /ok|high/.test(__appTest.R.mic.s) && __appTest.R.cam && __appTest.R.cam.s === 'deny', null, 'camera refused, microphone asked for on its own');
  expect(await S(() => __w.calls.length) === 2 && await S(() => !!__w.calls[1].audio && !__w.calls[1].video), 'asked for the microphone alone, and not for the camera again');
  await page.click('#q-go'); await allOff('after Finish with a refused camera');
  /* a double click on the start button starts, and does not stop at once */
  await mode({}); await page.dblclick('#q-go'); await until(() => __appTest.Mic.on && __appTest.Cam.on && __appTest.Q.on, null, 'a double click starts'); await page.waitForTimeout(550); await page.click('#q-go'); await allOff('after the double click');

  /* ---------- only the camera is missing: the microphone still gets its chance ---------- */
  await mode({}); await page.click('#q-go'); await until(() => __appTest.Mic.on && __appTest.Cam.on, null, 'both on'); await page.click('#q-go'); await allOff('after Finish'); expect(await txt('#q-note') === t('now_off'), 'says that they are off');
  await mode({ video: ['NotFoundError'] }); await page.click('#q-go');
  await until(() => __appTest.R.cam && __appTest.R.cam.s === 'none' && __appTest.R.mic && /ok|high/.test(__appTest.R.mic.s), null, 'camera missing, microphone works');
  expect(await txt('#q-cam-t') === t('f_none_cam') && (await txt('#q-fix')).includes(t('s_plug_cam')), 'says that there is no camera');
  /* leaving: the microphone goes off at once, the address follows */
  await part('mic_label'); await allOff('after leaving the check'); expect(await S(() => location.hash) === '#mic' && await S(() => __appTest.part) === 'mic', 'the part has its own address');

  /* ---------- microphone: every verdict ---------- */
  const mic = async (m, want, text, step, ms) => { await mode({ audio: m }); await page.click('#m-go'); await until((w) => __appTest.R.mic && __appTest.R.mic.s === w, want, 'microphone ' + want, ms); expect(await txt('#m-say') === text, want + ' in words: ' + await txt('#m-say')); if (step) expect((await txt('#m-fix')).includes(step), want + ' has a next step: ' + await txt('#m-fix')); if (await S(() => __appTest.Mic.on)) { await page.click('#m-go'); } await allOff(want); };
  await mic(.2, 'ok', t('r_ok_mic'));
  await mic(0, 'silent', t('f_silent'), t('s_mute'), 12000);
  await mic(.003, 'low', t('f_low'), t('s_near'), 12000);
  await mic(1, 'high', t('f_high'), t('s_far'));
  await mic(['NotReadableError'], 'busy', t('f_busy_mic'), t('s_busy'));
  await mic(['NotFoundError'], 'none', t('f_none_mic'), t('s_plug_mic'));
  await mic(['NotAllowedError', 'Permission denied by system'], 'sys', await S(() => EDU.t('f_sys_mic', { os: MCT.osName })), await S(() => MCT.path('mic') || EDU.t('s_restart')));
  await mic(['TypeError'], 'other', t('f_other', { name: 'TypeError' }), t('s_restart'));
  /* the microphone that does not start: the list of the others stays in reach, and the other one is really asked for. A browser in German calls the usual one "Standard - ...". */
  await S(() => { __w.list = navigator.mediaDevices.enumerateDevices; const d = (kind, deviceId, label) => ({ kind, deviceId, label, groupId: '' }); navigator.mediaDevices.enumerateDevices = async () => [d('audioinput', 'default', 'Standard - Zwei <b>&'), d('audioinput', 'x1', 'Eins' + 'lang'.repeat(60)), d('audioinput', 'x2', 'Zwei <b>&'), d('videoinput', 'v1', 'camera2 0, facing back'), d('videoinput', 'v2', 'camera2 1, facing front'), d('audiooutput', 'default', 'Standard - Laut'), d('audiooutput', 'o1', 'Laut'), d('audiooutput', 'o2', 'Kopf')]; });
  await mode({ audio: ['NotReadableError'] }); await page.click('#m-go'); await until(() => __appTest.R.mic && __appTest.R.mic.s === 'busy' && !document.querySelector('#m-devf').hidden, null, 'the list after a failure'); expect(await S(() => [...document.querySelectorAll('#m-dev option')].map((o) => o.textContent).join('|')) === 'Eins' + 'lang'.repeat(60) + '|Zwei <b>&', 'each microphone once'); expect(await S(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'a very long name does not make the page wider');
  await mode({ audio: .2, label: 'Standard - Zwei <b>&' }); await page.selectOption('#m-dev', 'x2'); await until(() => __appTest.R.mic && __appTest.R.mic.s === 'ok', null, 'the other microphone works');
  expect(await S(() => __w.calls[__w.calls.length - 1].audio.deviceId.exact) === 'x2' && await S(() => document.querySelector('#m-dev').value) === 'x2' && await S(() => __appTest.R.mic.name) === 'Zwei <b>&', 'the list shows the one in use: ' + await S(() => document.querySelector('#m-dev').value + ' ' + __appTest.R.mic.name));
  expect((await S(() => __appTest.report())).includes('Zwei <b>&') && await S(() => !document.querySelector('#rep-t b')), 'a name with < and & stays a name');
  await page.click('#m-go'); await allOff('the other microphone'); await S(() => { __appTest.Mic.id = ''; });
  /* the meter: quiet, good and loud lie in their thirds */
  expect(await S(() => { const p = MCT.pos; return p(-90) === 0 && p(-55) < 1 / 3 && p(-30) > 1 / 3 && p(-30) < 2 / 3 && p(-5) > 2 / 3 && p(0) === 1; }), 'the scale has three equal zones');
  /* a short click is not a voice */
  expect(await S(() => { const l = new MCT.Level(0); let v; for (let i = 0; i < 120; i++) v = l.push(i === 30 ? -20 : -90, .1, i * 50); return v; }) === 'silent', 'one click on the table does not count as a voice');

  /* ---------- unplugged while running ---------- */
  await mode({ audio: .2 }); await page.click('#m-go'); await until(() => __appTest.R.mic && __appTest.R.mic.s === 'ok', null, 'microphone runs');
  expect(await S(() => { const i = document.querySelector('#m-at'), was = i.style.transform, D = document.documentElement; i.style.transform = 'translateX(100%)'; const w = D.scrollWidth, r = document.querySelector('#m-z').getBoundingClientRect().right, x = i.getBoundingClientRect().left; i.style.transform = was; return !i.hidden && w <= D.clientWidth && Math.abs(x - r) < 1; }), 'a very loud voice: the pointer stands at the end of the scale and does not make the page wider');
  await S(() => { const tr = __w.got[__w.got.length - 1].getAudioTracks()[0]; tr.stop(); tr.dispatchEvent(new Event('ended')); });
  expect(await txt('#m-say') === t('f_gone_mic') && !(await S(() => __appTest.Mic.on)) && (await txt('#m-fix')).includes(t('s_replug')), 'says that it was unplugged');

  /* ---------- five seconds recorded, then heard with the microphone off ---------- */
  await page.click('#m-go'); await until(() => __appTest.R.mic && __appTest.R.mic.s === 'ok', null, 'microphone runs again');
  await page.click('#m-rec'); expect(await S(() => __appTest.Rec.st) === 'rec' && (await txt('#m-rect')) === t('rec_now', { n: '5' }), 'counts down from five');
  await until(() => __appTest.Rec.url, null, 'the recording is ready', 12000); await allOff('while the recording plays');
  expect(await S(async () => (await (await fetch(__appTest.Rec.url)).blob()).size) > 1000, 'something was recorded');
  await until(() => __appTest.Rec.st === 'play', null, 'the recording plays by itself'); expect(await txt('#m-rect') === t('rec_play'), 'says so');
  await S(() => __appTest.Rec.au.pause()); await until(() => __appTest.Rec.st === 'ready', null, 'a headset button stops it'); await page.click('#m-again'); await until(() => __appTest.Rec.st === 'play', null, 'listen again');
  const url = await S(() => __appTest.Rec.url); await part('camera_label'); expect(await S(() => !__appTest.Rec.url), 'the recording is forgotten'); expect(await S((u) => __w.gone.includes(u), url), 'and its data are gone');

  /* ---------- camera ---------- */
  await mode({}); await page.click('#c-go'); await until(() => __appTest.R.cam && __appTest.R.cam.s === 'ok' && __appTest.R.cam.fps > 0, null, 'camera works');
  expect(await S(() => location.hash) === '#camera' && await txt('#c-say') === t('r_ok_cam') && /^\d+ × \d+$/.test(await txt('#c-size')) && +(await txt('#c-fps')) > 4, 'size and pictures per second: ' + await txt('#c-size') + ', ' + await txt('#c-fps'));
  expect(await S(() => document.querySelector('#c-v').classList.contains('mirror')), 'mirrored at first'); await page.click('#c-mir'); expect(!(await S(() => document.querySelector('#c-v').classList.contains('mirror'))), 'and not when the tick is off'); await page.click('#c-mir');
  await S(() => { const tr = __w.got[__w.got.length - 1].getVideoTracks()[0]; tr.stop(); tr.dispatchEvent(new Event('ended')); }); expect(await txt('#c-say') === t('f_gone_cam'), 'camera unplugged');
  await mode({ video: '#000' }); await page.click('#c-go'); await until(() => __appTest.R.cam && __appTest.R.cam.s === 'black', null, 'black picture'); expect(await txt('#c-say') === t('f_black') && (await txt('#c-fix')).includes(t('s_cover')), 'a covered lens');
  await page.click('#c-go'); await mode({ video: '#101820' }); await page.click('#c-go'); await until(() => __appTest.R.cam && __appTest.R.cam.dark, null, 'dark picture'); expect(await txt('#c-tip') === t('c_dark'), 'asks for more light'); await page.click('#c-go'); await allOff('camera off');
  /* a picture that stands still is not 25 pictures a second */
  await mode({}); await page.click('#c-go'); await until(() => __appTest.R.cam && __appTest.R.cam.fps > 4, null, 'camera runs'); await S(() => { __appTest.Cam.my = {}; }); await until(() => __appTest.R.cam.fps === 0 && __appTest.R.cam.slow, null, 'the picture stands still', 12000); expect(await txt('#c-tip') === t('c_slow') && await txt('#c-fps') === '0', 'and the page says so');
  /* another camera chosen while the browser still asks: only the last one runs */
  await page.click('#c-go'); await mode({ wait: 300, video: '#304050' }); expect(await shown('#c-devf'), 'two cameras to choose from'); await page.selectOption('#c-dev', 'v1'); await page.click('#c-go'); await page.waitForTimeout(100); await page.selectOption('#c-dev', 'v2'); await until(() => __appTest.R.cam && __appTest.R.cam.s === 'ok', null, 'the second camera'); await page.waitForTimeout(400);
  expect(await S(() => __w.got.reduce((a, s) => a + s.getTracks().filter((x) => x.readyState !== 'ended').length, 0)) === 1 && await S(() => __w.calls[__w.calls.length - 1].video.deviceId.exact) === 'v2', 'one camera at a time'); await page.click('#c-go'); await allOff('after the choice'); await S(() => { __appTest.Cam.id = ''; });
  /* the permission comes when the person has already left */
  await mode({ wait: 700 }); await page.click('#c-go'); expect(await txt('#c-say') === t('ask'), 'says that the browser asks'); await part('spk'); await page.waitForTimeout(1300);
  expect(!(await S(() => __appTest.Cam.on || __appTest.live.length)), 'a late yes switches nothing on'); await allOff('a late permission');
  /* the page goes out of sight */
  await mode({}); await part('mic_label'); await page.click('#m-go'); await until(() => __appTest.Mic.on, null, 'microphone on');
  await S(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await allOff('page hidden'); expect(await txt('#m-note') === t('bg_off'), 'says why it went off'); await S(() => { delete document.hidden; });

  /* ---------- speaker: only one side, swapped sides, no sound, the rising tone ---------- */
  await part('spk'); expect(await S(() => location.hash) === '#sound', 'address of the speaker'); await until(() => __appTest.lists().usual === 'Laut', null, 'the list of speakers'); expect(await S(() => [...document.querySelectorAll('#s-dev option')].map((o) => o.textContent).join('|')) === 'Laut|Kopf', 'each speaker once, the usual one first'); await S(() => { navigator.mediaDevices.enumerateDevices = __w.list; });
  const sides = (k) => S(async (x) => { __w.edges = []; document.querySelector('#s-btns [data-k="' + x + '"]').click(); await new Promise((r) => setTimeout(r, 200)); return __w.edges.filter((e) => e[1] instanceof ChannelMergerNode).map((e) => e[3]).join(); }, k);
  expect(await sides('l') === '0' && await txt('#s-qt') === t('pos_l') + ' · ' + t('s_side'), 'left goes to the left side only'); await page.click('#s-q [data-a="other"]'); expect(await shown('#s-swap'), 'swapped sides are named');
  expect(await sides('r') === '1', 'right goes to the right side only'); await page.click('#s-q [data-a="none"]');
  expect(await txt('#s-fix h3') === t('f_one') && (await txt('#s-fix')).includes(t('s_plug_side')) && !(await shown('#s-swap')), 'one side only has its own words and steps: ' + await txt('#s-fix')); expect((await S(() => __appTest.report())).includes(t('f_one')), 'and stands in the result');
  expect(await S(() => { const s = __appTest.R.side, was = [s.l, s.r], say = (l, r) => { s.l = l; s.r = r; __appTest.render(); return document.querySelector('#s-swap').hidden + ' ' + __appTest.steps('spk').length; }, o = [say('yes', 'yes'), say('other', 'other'), say('yes', 'other').split(' ')[0]]; s.l = was[0]; s.r = was[1]; __appTest.render(); return o.join(); }) === 'true 0,false 0,true', 'both right, both swapped, both from the same side');
  expect(await sides('b') === '0,1' && !(await shown('#s-other')), 'both sides'); await page.click('#s-q [data-a="none"]');
  await S(() => { __appTest.R.side = {}; }); await sides('b'); await page.click('#s-q [data-a="none"]'); expect((await txt('#s-fix')).includes(t('s_out')), 'no sound has a next step');
  await page.click('#s-sweep'); expect(await S(() => __appTest.Snd.k) === 's' && await txt('#s-sweep-t') === t('stop'), 'the rising tone can be stopped'); await page.click('#s-sweep'); expect(await S(() => __appTest.Snd.k) === '', 'and is');
  await page.click('#s-sweep'); await part('keys_title'); expect(await S(() => !__appTest.Snd.k && !__appTest.Snd.ctx), 'leaving ends the sound');

  /* ---------- keyboard: all keys on both boards ---------- */
  const count = () => S(() => Object.keys(__appTest.K.seen).length), key = (type, code, more) => S(([ty, c, m]) => document.dispatchEvent(new KeyboardEvent(ty, Object.assign({ code: c, key: c, bubbles: true, cancelable: true }, m))), [type, code, more || {}]);
  await page.setChecked('#k-pad', true); expect(await S(() => location.hash) === '#keys', 'address of the keyboard');
  for (const [iso, want] of [[false, 104], [true, 105]]) {
    await page.setChecked('#k-iso', iso); await page.click('#k-reset');
    const codes = await S(() => [...document.querySelectorAll('#kb span')].map((s) => s.dataset.c)); expect(codes.length === want && new Set(codes).size === want, (iso ? 'ISO' : 'ANSI') + ' has ' + want + ' keys, got ' + codes.length);
    const lap = await S(() => { const r = [...document.querySelectorAll('#kb span')].map((s) => [s.dataset.c, s.getBoundingClientRect()]); for (let i = 0; i < r.length; i++) for (let j = 0; j < i; j++) { const a = r[i][1], b = r[j][1]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) return r[i][0] + ' on ' + r[j][0]; } return ''; }); expect(!lap, 'no key lies on another: ' + lap);
    const flags = (c) => ({ shiftKey: /^Shift/.test(c), ctrlKey: /^Control/.test(c), altKey: /^Alt/.test(c), metaKey: /^Meta/.test(c) });
    for (const c of codes) { await key('keydown', c, flags(c)); await key('keyup', c); }
    expect(await count() === want && await S(() => document.querySelectorAll('#kb .was').length) === want && await txt('#k-n') === String(want), 'every key lights up and stays marked: ' + await count());
    expect(await txt('#k-held') === '–', 'nothing is stuck');
  }
  await page.setChecked('#k-iso', false); await page.click('#k-reset');
  await page.keyboard.down('a'); await page.keyboard.down('a'); await page.keyboard.down('a'); await page.keyboard.down('Shift'); expect(await txt('#k-rep') === '2' && (await txt('#k-held')).startsWith('2: ') && await S(() => document.querySelectorAll('#kb .down').length) === 2, 'held keys and repeats: ' + await txt('#k-held') + ' / ' + await txt('#k-rep')); await page.keyboard.up('a'); await page.keyboard.up('Shift');
  const y = await S(() => scrollY); await page.keyboard.press('Space'); await page.keyboard.press('Tab'); expect(await S(() => document.activeElement.id) === 'kb' && await S(() => scrollY) === y, 'Tab and Space are caught while the keyboard is tested');
  expect(await S(() => { const was = document.body.getAttribute('data-edu-tab'), hit = () => { const e = new KeyboardEvent('keydown', { code: 'Tab', key: 'Tab', bubbles: true, cancelable: true }); document.dispatchEvent(e); return e.defaultPrevented; }; document.activeElement.blur(); const a = hit(); document.body.setAttribute('data-edu-tab', 'how'); const b = hit(); if (was) document.body.setAttribute('data-edu-tab', was); else document.body.removeAttribute('data-edu-tab'); document.querySelector('#kb').focus(); return a + ' ' + b; }) === 'true false', 'Tab belongs to the page again while the help lies open'); await key('keyup', 'Tab');
  await key('keyup', 'PrintScreen'); expect(await S(() => __appTest.K.seen.PrintScreen) === 1, 'Print Screen counts when it is let go');
  await key('keydown', 'IntlBackslash', { key: '<' }); await key('keyup', 'IntlBackslash'); expect(await S(() => document.querySelector('#k-iso').checked && !!document.querySelector('[data-c="IntlBackslash"].was')), 'the extra key brings the tall Enter key');
  await S(() => { const f = (ty, c, k, at) => { const e = new KeyboardEvent(ty, { code: c, key: k, ctrlKey: true, altKey: c === 'AltRight', bubbles: true }); Object.defineProperty(e, 'timeStamp', { value: at }); document.dispatchEvent(e); }; f('keydown', 'ControlLeft', 'Control', 5000); f('keydown', 'AltRight', 'AltGraph', 5001); }); expect(await S(() => !__appTest.K.seen.ControlLeft && !!__appTest.K.down.AltRight), 'the Ctrl that Windows adds to AltGr does not count'); await key('keyup', 'AltRight');
  await key('keydown', 'KeyY', { key: 'z' }); await key('keyup', 'KeyY', { key: 'z' }); expect((await txt('#k-last')).startsWith('Z') || (await txt('#k-last')).startsWith('Y'), 'last key'); await key('keydown', 'AudioVolumeUp'); await key('keyup', 'AudioVolumeUp'); expect((await txt('#k-oth')).includes('AudioVolumeUp'), 'keys that are not on the picture are listed');
  await key('keydown', '', { key: 'Unidentified' }); expect(!(await S(() => __appTest.K.seen['key:Unidentified'])), 'a phone keyboard without key names is ignored');
  await S(() => { delete __appTest.K.lab.Minus; }); await key('keydown', 'Minus', { key: '\u00df' }); await key('keyup', 'Minus'); expect(await txt('#kb [data-c="Minus"]') === '\u00df', 'a German letter stays one letter: ' + await txt('#kb [data-c="Minus"]'));
  await S(() => { __appTest.K.esc = 0; const real = performance.now; performance.now = () => 400; document.querySelector('#kb').dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); performance.now = real; }); expect(await S(() => document.activeElement.id) === 'kb', 'one Esc in the first second of the page is one Esc'); await S(() => { __appTest.K.esc = 0; }); await key('keyup', 'Escape');
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); expect(await S(() => document.activeElement.id) === 'k-reset', 'Esc twice leaves the picture'); await page.click('#k-reset'); expect(await count() === 0 && await txt('#k-n') === '0', 'reset');

  /* ---------- the screen: colours and touch ---------- */
  await part('mode_screen'); expect(await S(() => location.hash) === '#screen', 'address of the screen');
  await page.dblclick('#d-go'); expect(await S(() => __appTest.over && __appTest.over.dataset.i === '0' && document.querySelector('#app').inert !== false), 'white covers everything');
  await page.keyboard.press('Space'); expect(await S(() => __appTest.over.dataset.i) === '1' && await S(() => getComputedStyle(__appTest.over).backgroundColor) === 'rgb(0, 0, 0)', 'then black'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(380); for (let i = 0; i < 4; i++) await page.mouse.click(300, 300);
  expect(await S(() => __appTest.over.dataset.i) === '5', 'grey is the last colour'); await page.mouse.click(300, 300); expect(await S(() => !__appTest.over && !document.querySelector('.mc-over') && !document.querySelector('#app').inert) && await S(() => document.activeElement.id) === 'd-go', 'and leads back');
  await page.waitForTimeout(150); await page.click('#d-go'); await page.waitForTimeout(150); await page.keyboard.press('Escape'); expect(await S(() => !__appTest.over), 'Esc ends it');
  await page.waitForTimeout(150); await page.click('#t-go'); await page.waitForTimeout(300); const vp = await S(() => [innerWidth, innerHeight]); await page.mouse.move(5, 5); await page.mouse.down(); let left = true;
  for (let yy = 5; yy < vp[1]; yy += 30) { await page.mouse.move(left ? vp[0] - 3 : 3, yy, { steps: 4 }); await page.mouse.move(left ? vp[0] - 3 : 3, Math.min(vp[1] - 3, yy + 30)); left = !left; } await page.mouse.up(); await page.waitForTimeout(100);
  const pc = await S(() => __appTest.over.dataset.pc); expect(+pc === 100, 'one stroke over the screen colours all of it, got ' + pc); await page.click('.mc-hud button'); expect(await txt('#t-res') === t('t_ok') && await S(() => __appTest.R.touch) === 100, 'the result stands on the page');

  /* ---------- addresses, copying, nothing kept, nothing howls ---------- */
  await S(() => { location.hash = '#touch'; }); await page.waitForTimeout(80); expect(await S(() => __appTest.part) === 'screen', '#touch opens the screen'); await S(() => { location.hash = '#camera'; }); await page.waitForTimeout(80); expect(await S(() => __appTest.part) === 'camera' && await shown('#c-go'), 'an address opens its part');
  await S(() => { __w.copied = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (x) => { __w.copied = x; } }, configurable: true }); }); await page.click('#rep-copy'); await page.waitForTimeout(60); expect((await S(() => __w.copied)).includes(t('t_ok')), 'the result is copied');
  expect(await S(() => MCT.path('mic', 'cros', 'ChromeOS', 'Chrome').includes('Privacy controls') && MCT.path('bal', 'ios').includes('Accessibility') && MCT.path('bal', 'android') === ''), 'ways through the settings of other systems');
  expect(!(await S(() => __w.howls())), 'no microphone is ever connected to the speaker'); await part('p_all'); await allOff('at the end');
  const after = await S(() => JSON.stringify(Object.keys(localStorage).sort())); expect(!/mic|camera-test/i.test(after.replace(/mic-camera-test/g, (m) => '')) || after === before, 'nothing is stored: ' + after);
  expect(await S(() => location.hash) === '', 'the first part has the plain address');
};
module.exports.seconds = 200;
