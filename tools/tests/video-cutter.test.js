/* Interaction test for Video Cutter & Compressor (run by tools/verify.js in en and hi).
   The test clips are made in the page, a few seconds each. Every picture carries its own number as a row of 12 black and white fields, the first
   picture of every second is white below the row, and a beep begins with it. The finished files are read back picture by picture and sample by sample,
   so the test sees which pictures are in them, how long each stays, which way is up, and whether sound and picture are still in step. */
const HELP = `(() => {
  const lib = () => VCUT.load(), canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  window.CLIP = async o => { const M = await lib(), { w = 320, h = 240, fps = 30, len = 6, rot = 0, sound = 'aac', codec = 'avc', gop = 2, vfr = false, noisy = false, bitrate = 8e5, webm = false, video = true, name = 'clip.mp4' } = o, sr = 48000;
    const [c, x] = canvas(w, h), out = new M.Output({ format: webm ? new M.WebMOutputFormat() : new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
    const vs = video ? new M.CanvasSource(c, { codec, quality: new M.Quality({ bitrate }), keyFrameInterval: gop }) : null; if (vs) out.addVideoTrack(vs, { rotation: rot }); const as = sound ? new M.AudioSampleSource({ codec: sound, quality: new M.Quality({ bitrate: 96e3 }) }) : null; if (as) out.addAudioTrack(as);
    await out.start(); let n = 0, t = 0, sec = -1, seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, times = [];
    while (t < len - 1e-6) { const s = Math.floor(t + 1e-6), white = s !== sec;
      if (white) { sec = s; if (as) { const N = Math.round(sr * Math.min(1, len - s)), d = new Float32Array(N); for (let i = 0; i < sr * .06 && i < N; i++) d[i] = .6 * Math.sin(6.28319 * 1000 * i / sr); const a = new M.AudioSample({ data: d, format: 'f32', numberOfChannels: 1, sampleRate: sr, timestamp: s }); await as.add(a); a.close(); } }
      x.fillStyle = white ? '#fff' : 'hsl(' + (n * 7) % 360 + ' 50% 40%)'; x.fillRect(0, 0, w, h); if (noisy && !white) for (let i = 0; i < 700; i++) { x.fillStyle = 'rgb(' + (rnd() * 255 | 0) + ',' + (rnd() * 255 | 0) + ',' + (rnd() * 255 | 0) + ')'; x.fillRect(rnd() * w, h * .3 + rnd() * h, 24, 24); }
      const k = w / 12; for (let b = 0; b < 12; b++) { x.fillStyle = n >> b & 1 ? '#fff' : '#000'; x.fillRect(b * k, 0, k + 1, h / 4); }
      const e = Math.min(vfr ? [1 / 30, 1 / 15, .2, 1 / 60][n % 4] : 1 / fps, len - t); times.push(t); if (vs) await vs.add(t, e); n++; t += e; }
    if (vs) vs.close(); if (as) as.close(); await out.finalize(); const f = new File([out.target.buffer], name, { type: webm ? 'video/webm' : 'video/mp4' }); f.times = times; return f; };
  /* side: which way the row of fields lies in the finished picture: 0 on top, 1 on the right (read downwards), 2 below, 3 on the left */
  window.READ = async (blob, side, holes) => { const M = await lib(), I = new M.Input({ source: new M.BlobSource(blob), formats: M.ALL_FORMATS }), v = await I.getPrimaryVideoTrack(), a = await I.getPrimaryAudioTrack(), S = side || 0;
    const r = { size: blob.size, type: (await I.getFormat()).name, len: await v.computeDuration(), alen: a ? await a.computeDuration() : 0, w: await v.getDisplayWidth(), h: await v.getDisplayHeight(), rot: await v.getRotation(), vc: await v.getCodec(), ac: a ? await a.getCodec() : null, nums: [], t: [], flash: [], beep: [], hole: 0, side: [0, 0] };
    let g = null; for await (const s of new M.VideoSampleSink(v).samples()) { const W = s.displayWidth, H = s.displayHeight; g = g || canvas(W, H); const x = g[1]; s.draw(x, 0, 0); r.t.push(s.timestamp); s.close(); const px = x.getImageData(0, 0, W, H).data;
      const lum = (u, q) => { const [X, Y] = S === 0 ? [u, q] : S === 1 ? [1 - q, u] : S === 2 ? [1 - u, 1 - q] : [q, 1 - u], i = (Math.min(H - 1, Y * H | 0) * W + Math.min(W - 1, X * W | 0)) * 4; return (px[i] + px[i + 1] + px[i + 2]) / 3; };
      let n = 0; for (let b = 0; b < 12; b++) if (lum((b + .5) / 12, .12) > 128) n |= 1 << b; r.nums.push(n); if ([.2, .5, .8].every(u => lum(u, .6) > 215)) r.flash.push(r.t[r.t.length - 1]);
      /* below the row every clip is coloured: black there is a hole in the picture; side: how much darker the outermost columns are than the ones next to them */
      if (holes) { let dark = 0; for (let u = 0; u < 48; u++) for (let q = 0; q < 36; q++) if (lum((u + .5) / 48, .3 + .68 * q / 36) < 24) dark++; r.hole = Math.max(r.hole, dark); const at = X => { const i = ((H >> 1) * W + X) * 4; return (px[i] + px[i + 1] + px[i + 2]) / 3; }; r.side[0] += at(6) - at(0); r.side[1] += at(W - 7) - at(W - 1); } }
    if (a) { let was = -9; for await (const s of new M.AudioSampleSink(a).samples()) { const d = new Float32Array(s.numberOfFrames); s.copyTo(d, { planeIndex: 0, format: 'f32-planar' }); for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > .15) { const T = s.timestamp + i / s.sampleRate; if (T - was > .3) r.beep.push(T); was = T; } s.close(); } }
    I.dispose(); r.side = r.side.map(x => Math.round(x / r.nums.length)); r.first = r.nums[0]; r.last = r.nums[r.nums.length - 1]; r.n = r.nums.length; r.row = r.nums.every((q, i) => !i || q === r.nums[i - 1] + 1); return r; };
  window.GIVE = f => { const d = new DataTransfer(); d.items.add(f); const e = document.querySelector('#file'); e.files = d.files; e.dispatchEvent(new Event('change')); };
})()`;

module.exports = async ({ page, lang, expect, t, log }) => {
  const near = (a, b, by) => Math.abs(a - b) <= by, reqs = [];
  page.on('request', q => reqs.push([q.method(), q.url(), (q.postDataBuffer() || '').length]));
  await page.addScriptTag({ content: HELP });
  const ev = (f, a) => page.evaluate(f, a), press = s => page.click(s), txt = s => page.locator(s).innerText();
  const S = () => ev(() => { const s = __appTest.S; return { a: s.a, b: s.b, at: s.at, view: s.view, err: s.err, n: s.results.length, note: document.querySelector('#note').hidden ? '' : document.querySelector('#note').textContent, sum: document.querySelector('#sum').textContent, off: document.querySelector('#goBtn').disabled }; });
  const give = async o => { await ev(async o => { window.CUR = await CLIP(o); if (__appTest.S.view === 'work') document.querySelector('#backBtn').click(); __appTest.S.was = __appTest.S.i; GIVE(CUR); }, o); await page.waitForFunction(() => __appTest.S.view === 'edit' && __appTest.S.i && __appTest.S.i !== __appTest.S.was && (__appTest.live() || !document.querySelector('#still').hidden || !document.querySelector('#noView').hidden), null, { timeout: 20000 }); await press('#switch [data-p="cut"]'); };
  const type = async (id, v) => { await page.click('#' + id); await page.fill('#' + id, String(v)); await page.keyboard.press('Enter'); };
  const make = async (side, holes) => { await press('#goBtn'); await page.waitForFunction(() => !__appTest.S.work, null, { timeout: 60000 }); const s = await S(); expect(s.view === 'work' && s.n > 0, 'a file is made; instead: ' + s.err); return ev(async ([side, holes]) => { const o = []; for (const r of __appTest.S.results) o.push(Object.assign(await READ(r.file, side, holes), { name: r.name })); return o; }, [side, holes]); };
  const back = () => press('#backBtn'), step = (r, by) => r.flash.length > 0 && r.flash.every(f => r.beep.some(b => near(b, f, by))), brief = r => JSON.stringify(Object.assign({}, r, { nums: 0, t: 0 }));

  /* ---- files that are no video */
  expect(await page.locator('#start').isVisible() && await page.locator('#openBtn').isVisible(), 'the first screen asks for a video');
  await ev(() => GIVE(new File(['this is a letter'], 'letter.mp4', { type: 'video/mp4' }))); await page.waitForFunction(m => document.querySelector('#startMsg').textContent === m, t('e_open'));
  await ev(async () => GIVE(await CLIP({ video: false, len: 1 }))); await page.waitForFunction(m => document.querySelector('#startMsg').textContent === m, t('e_novideo'));

  /* ---- exact cut: from the typed start to the typed end, sound in step */
  await give({ name: 'Diya <b>birthday</b> 1.mp4' });
  expect(await txt('#fName') === 'Diya <b>birthday</b> 1.mp4', 'the file name is shown as text');
  expect((await S()).off, 'nothing changed, nothing to make');
  await type('aIn', '0:01.4'); await type('bIn', '4,6'); let s = await S(); expect(near(s.a, 1.4, .001) && near(s.b, 4.6, .001), 'both ways of writing a time are read: ' + s.a + ' ' + s.b); expect(await ev(() => ['०:०१.४', '১:০৫', '௧:௦௫.௫', '۱٫۵', '1:x'].map(__appTest.parseTime).join()) === '1.4,65,65.5,1.5,NaN', 'digits of other scripts are read');
  for (const q of ['size', 'shape', 'split', 'cut']) { await press('#switch [data-p="' + q + '"]'); expect(await ev(q => !document.querySelector('#goCard').classList.contains('idle') && [...document.querySelectorAll('.vc-panel')].filter(x => !x.hidden).map(x => x.id).join() === 'p_' + q, q), 'panel ' + q + ' alone is open, the button stays at hand'); }
  let [r] = await make(); expect(near(r.len, 3.2, .04) && near(r.alen, 3.2, .06), 'exact cut is 3.2 s long: ' + r.len + ' / ' + r.alen); expect(r.first === 42 && r.last === 137 && r.row, 'pictures 42 to 137: ' + r.first + ' ' + r.last);
  expect(r.type === 'MP4' && r.vc === 'avc' && r.ac === 'aac' && near(r.flash[0], .6, .02) && r.flash.length === 3 && step(r, .03), 'white pictures and beeps stay together to the end: ' + brief(r)); expect(/^Diya b birthday b 1_cut\.mp4$/.test(r.name.replace(/ +/g, ' ')), 'a clean file name: ' + r.name);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#rList a')]); expect(dl.suggestedFilename() === r.name, 'the file is saved under its name'); const file = await dl.path(); expect(require('fs').statSync(file).size === r.size, 'and is complete');
  await page.waitForFunction(m => document.querySelector('#rList').textContent.includes(m), t('saved_mark'));

  /* ---- fast cut: begins at the full picture before, says so, never longer than asked at the end */
  await back(); await press('#modeSeg [data-mode="copy"]'); await type('aIn', '2.9'); await page.waitForFunction(m => document.querySelector('#howHint').textContent.includes(m), t('fast_at', { t: '\u20660:02.0\u2069' }));
  await page.waitForFunction(() => document.querySelector('#sum').textContent.includes('0:02.6'), null, { timeout: 3000 }).catch(() => expect(false, 'the line above the button gives the real length of the copy, 2.6 s'));
  [r] = await make(); expect(near(r.len, 2.6, .04) && r.first === 60 && r.last === 137 && r.row && step(r, .03) && near(r.flash[0], 0, .01), 'fast cut from 2.0 to 4.6: ' + brief(r));

  /* ---- a wrong file must not cost the open video; the note follows the language */
  await back(); await ev(() => GIVE(new File(['this is a letter'], 'letter.mp4', { type: 'video/mp4' }))); await page.waitForFunction(m => __appTest.S.view === 'edit' && document.querySelector('#note').textContent === m, t('e_open')); expect((await S()).a > 2.8 && (await txt('#fName')).startsWith('Diya'), 'the open video and its cut are still there');
  const other = lang === 'en' ? 'ta' : 'en', word = await ev(l => window.APP_STRINGS && APP_STRINGS[l] && APP_STRINGS[l].e_open, other); await ev(l => EDU.setLang(l), other); if (word) await page.waitForFunction(m => document.querySelector('#note').textContent === m, word); await ev(l => EDU.setLang(l), lang); await page.waitForFunction(m => document.querySelector('#note').textContent === m, t('e_open')); await make();

  /* ---- taking a piece out, both ways */
  await back(); await press('#keepSeg [data-keep="0"]'); await press('#modeSeg [data-mode="anew"]'); await type('aIn', '1.2'); await type('bIn', '3.7');
  [r] = await make(); expect(near(r.len, 3.5, .06) && r.nums.includes(35) && !r.nums.some(n => n > 35 && n < 111) && r.last === 179, 'pictures 36 to 110 are gone: ' + brief(r)); expect(near(r.flash[2], 1.5, .02) && step(r, .03), 'in step after the gap: ' + brief(r));
  await back(); await press('#modeSeg [data-mode="copy"]'); [r] = await make(); expect(!r.nums.some(n => n > 35 && n < 111) && r.last === 179 && r.first === 0 && step(r, .03), 'nothing of the removed piece in the fast way: ' + brief(r));
  await back(); await type('aIn', '1.5'); await type('bIn', '2.5'); await press('#switch [data-p="split"]'); await press('#splitChips [data-v="own"]'); await page.fill('#ownSec', '2'); let q2 = await make(); expect(q2.length === 2 && q2[0].last === 44 && q2[1].first >= 120 && q2[1].first < 122 && q2[1].last === 179, 'fast, a piece out and split: ' + q2.map(q => q.first + '-' + q.last)); await back(); await press('#splitChips [data-v="0"]'); await press('#switch [data-p="cut"]');
  await type('bIn', '4.5'); await page.waitForFunction(m => document.querySelector('#howHint').textContent === m, t('gap_exact'), { timeout: 5000 }).catch(() => expect(false, 'no full picture after the gap: said, and made the exact way')); [r] = await make(); expect(near(r.len, 3, .05) && r.nums.includes(44) && r.nums.includes(135) && !r.nums.some(n => n > 44 && n < 135) && r.last === 179, 'the rest after the piece is kept: ' + brief(r));

  /* ---- parts add up to the whole */
  await back(); await press('#keepSeg [data-keep="1"]'); await press('#modeSeg [data-mode="anew"]'); await page.focus('#hA'); await page.keyboard.press('Home'); await page.focus('#hB'); await page.keyboard.press('End'); s = await S(); expect(s.a === 0 && s.b > 5.9, 'keys move the handles');
  await press('#switch [data-p="split"]'); await press('#splitChips [data-v="own"]'); await page.fill('#ownSec', '2'); expect((await txt('#goTxt')).includes('3'), 'three parts are announced: ' + await txt('#goTxt'));
  let p = await make(); expect(p.length === 3 && p[0].first === 0 && p[1].first === p[0].last + 1 && p[2].first === p[1].last + 1 && p[2].last === 179 && p.reduce((n, q) => n + q.n, 0) === 180, 'every picture once: ' + p.map(q => q.first + '-' + q.last)); expect(near(p.reduce((n, q) => n + q.len, 0), 6, .06) && p.every(q => q.len <= 2.03 && step(q, .03)), 'lengths add up: ' + p.map(q => q.len));
  expect(p.map(q => q.name.slice(-6)).join() === '_1.mp4,_2.mp4,_3.mp4' && await page.locator('#allBtn').isVisible(), 'numbered names, one button for all'); expect((await page.locator('#rList li small').allInnerTexts()).map(x => x.replace(/[^\d/].*$/s, '')).every((x, k) => !x || x === (k + 1) + '/3') && (await txt('#rList')).includes('2/3'), 'every part shows its number, also when a long name is cut off'); await back();
  await press('#modeSeg [data-mode="copy"]').catch(() => { }); await ev(() => { document.querySelector('#modeSeg [data-mode="copy"]').click(); }); p = await make(); expect(p.length === 3 && p.reduce((n, q) => n + q.n, 0) === 180 && p.every(q => q.row), 'fast parts: every picture once: ' + p.map(q => q.first + '-' + q.last)); await back();
  await page.fill('#ownSec', '1'); await page.waitForTimeout(300); expect(await ev(() => __appTest.wish().anew), 'full pictures 2 s apart: parts of 1 s are made the exact way');

  /* ---- no sound, one picture, keyboard on the crop frame, nothing left of the video */
  await press('#splitChips [data-v="0"]'); await press('#soundBtn'); [r] = await make(); expect(!r.ac && r.n === 180, 'without sound every picture is still there'); await back();
  await press('#switch [data-p="shape"]'); await press('#shapeChips [data-v="1"]'); await page.focus('#crop'); await page.keyboard.press('Home'); await ev(() => __appTest.seek(1.5)); const [jpg] = await Promise.all([page.waitForEvent('download'), page.click('#picBtn')]); const pic = await ev(() => { const c = __appTest.S.pic, k = document.createElement('canvas'), x = k.getContext('2d', { willReadFrequently: true }); k.width = c.w; k.height = c.h; x.drawImage(c.canvas, 0, 0); let n = 0; for (let b = 0; b < 9; b++) if (x.getImageData((b + .5) * 320 / 12 | 0, 28, 1, 1).data[0] > 128) n |= 1 << b; return [c.w, c.h, n]; });
  expect(/\.jpg$/.test(jpg.suggestedFilename()) && pic[0] === 240 && pic[1] === 240 && pic[2] === 45, 'the shown picture (number 45), cut to the left square: ' + pic);
  await press('#switch [data-p="cut"]'); await press('#keepSeg [data-keep="0"]'); s = await S(); expect(s.a > 1 && s.b < 5 && !s.off, 'remove begins with a piece in the middle'); await type('aIn', '0'); await type('bIn', '99'); s = await S(); expect(s.off && s.note === t('all_gone'), 'the whole video cannot be removed');

  /* ---- a sideways phone video stays upright, turned by hand, cropped */
  await give({ rot: 90, len: 2, name: 'phone.mp4' }); let i = await ev(() => { const q = __appTest.S.i; return [q.w, q.h, q.rot]; }); expect(i.join() === '240,320,90', 'upright size: ' + i);
  await type('aIn', '0.5'); [r] = await make(1); expect(r.w === 240 && r.h === 320 && r.rot === 0 && r.first === 15 && r.row, 'exact: written upright: ' + brief(r)); await back();
  await press('#turnBtn'); [r] = await make(2); expect(r.w === 320 && r.h === 240 && r.first === 15 && r.row, 'exact and turned: ' + brief(r)); await back();
  await press('#modeSeg [data-mode="copy"]'); [r] = await make(2); expect(r.w === 320 && r.h === 240 && r.first === 0 && r.row, 'fast and turned: ' + brief(r)); await back();
  await press('#switch [data-p="shape"]'); await press('#shapeChips [data-v="0.5625"]'); s = await S(); [r] = await make(2); expect(near(r.w / r.h, 9 / 16, .02) && r.h === 240, 'crop to 9:16: ' + r.w + ' ' + r.h);

  /* ---- a large picture written anew has no black holes and no dark lines at the sides (1080p as 480p is 853.3 dots wide) */
  await give({ w: 1920, h: 1080, len: 3, bitrate: 3e6, name: 'large.mp4' }); await press('#turnBtn'); [r] = await make(1, true); expect(r.w === 1080 && r.h === 1920 && r.n === 90 && r.row && !r.hole && step(r, .03), 'large and turned, every picture whole: ' + brief(r)); await back();
  for (let k = 0; k < 3; k++) await press('#turnBtn'); await press('#switch [data-p="size"]'); await press('#picChips [data-v="480"]'); [r] = await make(0, true); expect(r.w === 854 && r.h === 480 && r.n === 90 && !r.hole && r.side.every(x => x < 15), '480p without dark sides: ' + brief(r));
  await give({ len: 0.1, name: 'blink.mp4' }); await type('aIn', '0.09'); s = await S(); expect(s.a === 0 && s.b > 0.05 && s.b < 0.15, 'a clip shorter than a cut stays whole: ' + s.a + ' ' + s.b);

  /* ---- a clip whose pictures come unevenly keeps their times */
  await give({ vfr: true, len: 3 }); await type('aIn', '0.6'); [r] = await make(); const want = await ev(() => CUR.times.filter(x => x > .6 && x < 3).map(x => x - .6)); expect(r.t.length === want.length + 1 && want.every((x, k) => near(r.t[k + 1], x, .002)) && near(r.len, 2.4, .05) && step(r, .07), 'uneven pictures at their own times: ' + brief(r));

  /* ---- no sound at all, WebM in, HEVC in */
  await give({ sound: null, webm: true, codec: 'vp9', len: 2, name: 'screen.webm' }); expect(await page.locator('#soundBtn').isDisabled(), 'no sound to switch off'); await type('bIn', '1.5'); [r] = await make(); expect(r.type === 'MP4' && !r.ac && r.n === 45, 'WebM becomes MP4'); await back(); await press('#modeSeg [data-mode="copy"]'); [r] = await make(); expect(r.type === 'WebM' && r.vc === 'vp9' && r.n === 45 && (await txt('#rNote')) === t('webm'), 'fast: stays WebM and says so');
  if (await ev(async () => (await VCUT.load()).canEncodeVideo('hevc', { width: 320, height: 240 }))) { await give({ codec: 'hevc', len: 2, name: 'iphone.mov' }); await type('aIn', '0.5'); [r] = await make(); expect(r.vc === 'avc' && r.first === 15 && step(r, .03), 'HEVC becomes H.264'); } else log('this browser makes no HEVC test clip');

  /* ---- the largest file size is never passed, sound stays in step */
  await give({ w: 640, h: 360, len: 5, noisy: true, bitrate: 6e6, name: 'fair.mp4' }); await press('#switch [data-p="size"]'); await press('#maxChips [data-v="100"]'); s = await S(); expect(s.off && s.sum === t('fits_size'), 'already smaller: ' + s.sum); await press('#maxChips [data-v="own"]');
  for (const mb of [1.2, 0.4]) { await page.fill('#ownMb', String(mb)); [r] = await make(); log(mb + ' MB: ' + r.size + ' bytes, ' + r.w + ' x ' + r.h); expect(r.size <= mb * 1e6 && r.size > mb * 3e5 && r.n === 150 && step(r, .04), 'at most ' + mb + ' MB: ' + brief(r)); await back(); }
  await page.fill('#ownMb', '0.01'); expect((await S()).sum.includes('KB'), 'a size too small to write is read as the smallest one'); await type('ownMb', '0.2'); await ev(() => { __appTest.S.i.dur = 3000; __appTest.S.b = 3000; __appTest.update(); }); s = await S(); expect(s.off && s.note.includes('MB'), 'too long for that size is said beforehand: ' + s.note);

  /* ---- stop, an almost full device, a page put away while it works */
  await give({ w: 640, h: 360, len: 5, noisy: true, bitrate: 4e6 }); await type('bIn', '4.8'); await ev(() => { const o = VCUT.make; VCUT.make = (i, j, h) => o(i, j, Object.assign({}, h, { progress: x => { h.progress(x); if (x > .1) document.querySelector('#stopBtn').click(); } })); window.OLD = o; });
  await press('#goBtn'); await page.waitForFunction(() => !__appTest.S.work && __appTest.S.view === 'edit'); s = await S(); expect(s.n === 0 && !s.err && !s.off, 'stopped, back at the video'); expect(await ev(async () => { let n = 0; const d = await navigator.storage.getDirectory(); for await (const [k, h] of d.entries()) if (/^vcut-/.test(k)) for await (const f of h.keys()) n++; return n; }) <= 1, 'no half file stays on the device');
  await ev(() => { VCUT.make = OLD; VCUT.test.free = 1e5; }); await press('#goBtn'); await page.waitForFunction(() => !__appTest.S.work && __appTest.S.view === 'edit' && !document.querySelector('#note').hidden); s = await S(); expect(/KB/.test(s.note) && s.note === s.err, 'full storage is explained: ' + s.note);
  await ev(() => { delete VCUT.test.free; let n = 0; VCUT.make = async (i, j, h) => { if (n++) return OLD(i, j, h); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); setTimeout(() => { delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); }, 600); throw VCUT.E('failed'); }; });
  [r] = await make(); expect(r.n === 144, 'after the page was away the work is done once more'); await ev(() => { VCUT.make = OLD; });

  /* ---- a browser that cannot write videos, one that cannot read this one */
  await ev(() => { VCUT.test.noEncode = true; }); await give({ len: 4 }); s = await txt('#howHint'); expect(s.startsWith(t('no_write')) && await page.locator('#modeSeg [data-mode="anew"]').isDisabled(), 'only the fast cut, with the reason'); await type('aIn', '2.5'); [r] = await make(); expect(r.first === 60 && r.row, 'and it works'); await back(); await press('#switch [data-p="size"]'); expect(await page.locator('#maxChips [data-v="16"]').isDisabled(), 'no sizes without an encoder');
  await ev(() => { VCUT.test.noEncode = false; VCUT.test.noDecode = true; }); await give({ len: 4 }); expect((await txt('#howHint')).startsWith(t('no_read')), 'cannot read: said'); await ev(() => { VCUT.test.noDecode = false; });

  /* ---- nothing of the video has left the page */
  const out = reqs.filter(q => q[0] !== 'GET' || q[2] || !/^(blob:|data:|file:|http:\/\/(127\.0\.0\.1|localhost)|https:\/\/cdn\.jsdelivr\.net\/npm\/(@mediabunny|mediabunny)|https:\/\/fonts\.)/.test(q[1])); expect(!out.length, 'no request carries the file: ' + JSON.stringify(out.slice(0, 3)));
  log('all steps passed in ' + lang);
};
module.exports.seconds = 240;
