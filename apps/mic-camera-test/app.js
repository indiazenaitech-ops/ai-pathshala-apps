/* Mic, Camera & Keyboard Test: does it work before the call begins?
   Rules this script keeps: the microphone is only measured and never connected to the speaker; camera and microphone go off when a part is left, when the page is out of sight
   and when the check is finished; nothing is saved (not even the settings) and nothing is sent. What it knows about systems, loudness and keys: lib.js. */
(function () {
  'use strict';
  var L = window.MCT, $ = EDU.$, $$ = EDU.$$, t = EDU.t, el = EDU.el;
  EDU.init({ slug: 'mic-camera-test', title: 'app_title', waKey: 'shell_wa_tool', music: false });
  function noop() { }
  function now() { return performance.now(); }
  function n0(x) { return EDU.fmt(Math.round(x)); }
  function put(id, text) { var e = typeof id === 'string' ? $('#' + id) : id; if (e.textContent !== text) e.textContent = text; }
  function show(id, yes) { $('#' + id).hidden = !yes; }
  function clean(label) { return String(label || '').replace(/^(Default|Communications) - /, '').replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, ''); }
  function same(a, b) { a = clean(a); b = clean(b); return !!b && (a === b || (a.length > b.length + 2 && a.slice(-b.length - 3) === ' - ' + b)); }        /* a browser in German writes "Standard - ..." for the device the system uses */
  function big(s) { var u = s.toLocaleUpperCase(); return u.length === s.length ? u : s; }        /* the German sharp s would become two letters */

  var PARTS = { all: 'p_all', mic: 'mic_label', camera: 'camera_label', sound: 'spk', keys: 'keys_title', screen: 'mode_screen' };
  var part = 'all', turn = 0, live = [], GONE = { gone: true }, away = false;
  /* what was found out so far; in memory only */
  var R = { mic: null, cam: null, side: {}, touch: -1 };
  var Q = { on: false, ran: false };
  var Mic = { on: false, ask: false, id: '', hist: [] }, Cam = { on: false, ask: false, id: '' }, Snd = { k: '', ask: '', id: '' }, Rec = { st: '' };
  var lists = { a: [], v: [], o: [] };

  /* ================ camera and microphone ================ */
  function halt(s) { if (s) s.getTracks().forEach(function (x) { try { x.stop(); } catch (e) { } }); }
  function cause(e) { return e && e.name === 'unsup' ? 'unsup' : L.why(e); }
  /* whoever has left in the meantime gets nothing: the camera that comes late goes off again at once */
  function take(c) {
    var my = turn, md = navigator.mediaDevices; if (!md || !md.getUserMedia) return Promise.reject({ name: 'unsup' });
    return new Promise(function (res) { res(md.getUserMedia(c)); }).then(function (s) { if (my !== turn) { halt(s); throw GONE; } live.push(s); return s; }, function (e) { throw my !== turn ? GONE : e; });
  }
  function want(dev) {        /* the same wishes as a call: the browser's own noise filter and loudness for the voice, HD and the front camera for the picture */
    if (dev === 'mic') return { audio: Mic.id ? { deviceId: { exact: Mic.id } } : true };
    var v = { width: { ideal: 1280 }, height: { ideal: 720 } }; if (Cam.id) v.deviceId = { exact: Cam.id }; else v.facingMode = { ideal: 'user' }; return { video: v };
  }
  function perm(dev) { return new Promise(function (res) { res(navigator.permissions.query({ name: dev === 'mic' ? 'microphone' : 'camera' })); }).then(function (p) { return p.state; }).catch(function () { return ''; }); }
  function one(dev, before) {        /* before: why both together did not work. After a refusal only a device that is allowed is asked for, so nobody is asked twice;
       or one the browser has never asked about, because the other one was refused long ago and that alone made the browser say no to both */
    var my = turn, D = dev === 'mic' ? Mic : Cam; D.ask = true;
    var may = before && /deny|sys/.test(cause(before)) ? Promise.all([perm(dev), perm(dev === 'mic' ? 'cam' : 'mic')]).then(function (p) { return p[0] === 'granted' || (p[0] === 'prompt' && p[1] === 'denied'); }) : Promise.resolve(true);
    return may.then(function (yes) { if (my !== turn) throw GONE; if (!yes) throw before; return take(want(dev)); })
      .catch(function (e) { if (e !== GONE && D.id && (cause(e) === 'none' || (part === 'all' && /busy|other/.test(cause(e))))) { D.id = ''; return take(want(dev)); } throw e; })        /* the chosen device is gone: any other will do. The quick check has no list, so there another one is tried as well when the chosen one is busy */
      .then(dev === 'mic' ? micOn : camOn).catch(function (e) { if (e !== GONE) fail(dev, e); });
  }
  function fail(dev, e) { var D = dev === 'mic' ? Mic : Cam; D.ask = false; if (dev === 'mic') micOff(); else camOff(); R[dev] = { s: cause(e), err: String((e && e.name) || 'Error') }; devices(); changed(); }
  function openBoth() {
    Mic.ask = Cam.ask = true; R.mic = R.cam = null; wake(); render();
    return take({ audio: want('mic').audio, video: want('cam').video }).then(function (s) { try { micOn(new MediaStream(s.getAudioTracks())); } catch (e) { fail('mic', e); } try { camOn(new MediaStream(s.getVideoTracks())); } catch (e) { fail('cam', e); } }, function (e) {
      if (e === GONE) return; if (cause(e) === 'unsup') { fail('mic', e); fail('cam', e); return; }
      return one('mic', e).then(function () { return one('cam', e); });
    });
  }
  function openOne(dev) { turn++; if (dev === 'mic') { micOff(); wake(); } else camOff(); R[dev] = null; away = false; (dev === 'mic' ? Mic : Cam).ask = true; render(); return one(dev); }
  function wake() { var AC = window.AudioContext || window.webkitAudioContext; try { if (!Mic.ctx) Mic.ctx = new AC(); if (Mic.ctx.state === 'suspended') Mic.ctx.resume().catch(noop); } catch (e) { } }        /* within the touch, or a phone keeps it silent */
  function stopAll() { turn++; Mic.ask = Cam.ask = false; drop(); micOff(); camOff(); hush(true); live.forEach(halt); live = []; Q.on = false; }
  function busy() { return Mic.on || Cam.on || Mic.ask || Cam.ask || !!Snd.k || !!Rec.st; }

  /* ---- microphone: measured, never played ---- */
  function micOn(s) {
    var tr = s.getAudioTracks()[0]; Mic.ask = false; Mic.s = s; Mic.gate = 0; Mic.hist = [];
    if (!Mic.ctx) wake();
    Mic.src = Mic.ctx.createMediaStreamSource(s); Mic.an = Mic.ctx.createAnalyser(); Mic.an.fftSize = 2048; Mic.src.connect(Mic.an);        /* the end of the line: nothing leads from here to the speaker */
    Mic.buf = new Float32Array(2048); Mic.on = true; Mic.lv = new L.Level(now()); Mic.tr = tr;
    R.mic = { s: 'wait', name: clean(tr.label) };
    tr.addEventListener('ended', function () { if (Mic.s !== s) return; var name = R.mic && R.mic.name; drop(); micOff(); R.mic = { s: 'gone', name: name }; changed(); });
    Mic.timer = setInterval(micTick, 50); devices(); changed();
  }
  function micTick() {
    var c = Mic.ctx, i, v, sum = 0, peak = 0, at = now(); if (!Mic.on) return;
    if (c.state !== 'running') { Mic.lv.t0 = at; if (c.state !== 'closed') c.resume().catch(noop); return; }
    Mic.an.getFloatTimeDomainData(Mic.buf); for (i = 0; i < 2048; i++) { v = Math.abs(Mic.buf[i]); sum += v * v; if (v > peak) peak = v; }
    var rms = Math.sqrt(sum / 2048), db = rms > 1e-8 && !Mic.tr.muted ? 20 * Math.log10(rms) : -160, own = at < Mic.gate, p = own ? 0 : L.pos(db);        /* our own test sound does not count as a voice */
    Mic.at = p > (Mic.at || 0) ? p : (Mic.at || 0) * .82 + p * .18;
    if (own) Mic.lv.t0 = at; else { v = Mic.lv.push(db, peak, at); if (v !== R.mic.s) { R.mic.s = v; changed(); if (!Mic.on) return; } }
    Mic.hist.push(Mic.at); if (Mic.hist.length > 200) Mic.hist.shift(); meter();
  }
  function micOff() {
    clearInterval(Mic.timer); Mic.on = false; halt(Mic.s); if (Mic.src) try { Mic.src.disconnect(); } catch (e) { }
    if (Mic.ctx) { try { Mic.ctx.close().catch(noop); } catch (e) { } } Mic.ctx = Mic.src = Mic.an = Mic.s = Mic.tr = null; Mic.at = 0; if (R.mic && R.mic.s === 'wait') R.mic = null; meter();
  }
  function zone(p) { return p < 1 / 3 ? 0 : p < 2 / 3 ? 1 : 2; }
  function meter() {
    var p = Mic.on ? Mic.at || 0 : 0, z = zone(p), i;
    if (part === 'all') { i = $('#q-bar i'); i.style.transform = 'scaleX(' + p.toFixed(3) + ')'; i.dataset.z = z; return; } if (part !== 'mic') return;
    $('#m-at').style.transform = 'translateX(' + (p * 100).toFixed(1) + '%)'; $('#m-at').hidden = !Mic.on; $$('#m-z span').forEach(function (e, k) { e.classList.toggle('on', Mic.on && p > .02 && k === z); });
    var c = $('#m-cv'), w = c.clientWidth, h = c.clientHeight, d = window.devicePixelRatio || 1, x; if (!w) return; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); var n = Math.floor(w / 7), col = [EDU.css('--info'), EDU.css('--success'), EDU.css('--danger')], off = EDU.css('--border');
    for (i = 0; i < n; i++) { var v = Mic.hist[Mic.hist.length - n + i] || 0, bh = Math.max(3, v * (h - 12)); if (!Mic.on) { v = 0; bh = 3; } x.fillStyle = v > .02 ? col[zone(v)] : off; x.fillRect(i * 7 + 2, (h - bh) / 2, 4, bh); }
  }

  /* ---- camera ---- */
  function camOn(s) {
    var tr = s.getVideoTracks()[0], v = part === 'camera' ? $('#c-v') : $('#q-v'), my = {}; Cam.ask = false; Cam.on = true; Cam.s = s; Cam.v = v; Cam.my = my; Cam.t0 = now(); Cam.fr = []; Cam.all = 0; Cam.dim = 0;
    var set = {}; try { set = tr.getSettings(); } catch (e) { } Cam.back = set.facingMode === 'environment';
    R.cam = { s: 'wait', name: clean(tr.label) };
    v.srcObject = s; var pl = v.play(); if (pl && pl.catch) pl.catch(noop);
    if (v.requestVideoFrameCallback) { var f = function () { if (Cam.my !== my) return; Cam.fr.push(now()); Cam.all++; if (Cam.fr.length > 300) Cam.fr.shift(); v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); }
    tr.addEventListener('ended', function () { if (Cam.my !== my) return; var name = R.cam && R.cam.name; camOff(); R.cam = { s: 'gone', name: name }; changed(); });
    Cam.timer = setInterval(camTick, 400); devices(); changed();
  }
  var tiny = document.createElement('canvas'); tiny.width = 32; tiny.height = 18;
  function camTick() {
    var v = Cam.v, at = now(), age = at - Cam.t0, k, r = R.cam, was = r.s + r.dark + r.slow; if (!Cam.on) return;
    if (!v.requestVideoFrameCallback) { k = v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality().totalVideoFrames : v.webkitDecodedFrameCount || 0; for (var i = 0; i < k - Cam.all && i < 60; i++) Cam.fr.push(at - i); Cam.all = Math.max(Cam.all, k); if (Cam.fr.length > 300) Cam.fr.splice(0, Cam.fr.length - 300); }
    var last = Cam.fr.filter(function (x) { return at - x < 3000; }), run = at - Cam.fr[0]; if ((last.length > 4 && age > 1200) || run > 3000) r.fps = Math.round(last.length / Math.min(3, Math.max(.4, (run > 3000 ? run : at - last[0]) / 1000)));        /* also when hardly any picture comes, or none any more */
    if (v.videoWidth) { r.w = v.videoWidth; r.h = v.videoHeight; }
    var mean = 0, max = 0;
    if (v.videoWidth && Cam.all) { try { var x = tiny.getContext('2d', { willReadFrequently: true }), d; x.drawImage(v, 0, 0, 32, 18); d = x.getImageData(0, 0, 32, 18).data; for (k = 0; k < d.length; k += 4) { var y = .3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2]; mean += y; if (y > max) max = y; } mean /= 576; } catch (e) { mean = max = 255; } }
    Cam.dim = mean < 9 && max < 32 ? Cam.dim + 1 : 0;
    if (Cam.all >= 3 && !Cam.dim) r.s = 'ok'; else if ((Cam.dim >= 5 && age > 2500) || (!Cam.all && age > 6000)) r.s = 'black';
    r.dark = r.s === 'ok' && age > 2500 && mean < 45; r.slow = r.s === 'ok' && age > 4000 && r.fps < 12;
    if (part === 'camera') { put('c-size', r.w ? r.w + ' × ' + r.h : '–'); put('c-fps', r.fps >= 0 ? n0(r.fps) : '–'); }
    if (r.s + r.dark + r.slow !== was) changed();
  }
  function camOff() { clearInterval(Cam.timer); Cam.on = false; Cam.my = null; halt(Cam.s); Cam.s = null; if (Cam.v) { try { Cam.v.pause(); } catch (e) { } Cam.v.srcObject = null; } if (R.cam && R.cam.s === 'wait') R.cam = null; }

  /* ---- the lists of devices: names are empty until somebody has allowed access ---- */
  function devices() {
    var md = navigator.mediaDevices; if (!md || !md.enumerateDevices) return;
    md.enumerateDevices().then(function (all) {
      function of(kind) { return all.filter(function (d) { return d.kind === kind && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications'; }); }
      var outs = of('audiooutput').filter(function (d) { return d.label; }), first = all.filter(function (d) { return d.kind === 'audiooutput' && d.deviceId === 'default'; })[0], twin = first && outs.filter(function (d) { return same(first.label, d.label); })[0], usual = clean((twin || first || {}).label);
      lists = { a: of('audioinput'), v: of('videoinput'), usual: usual || '–', o: outs.filter(function (d) { return clean(d.label) !== usual; }) };        /* the speaker the system uses stands first, once */
      if (Mic.on && R.mic) lists.a.forEach(function (d) { if (d.deviceId === inUse(Mic, lists.a, Mic.tr) && d.label) R.mic.name = clean(d.label); });
      selects(); render();
    }).catch(noop);
  }
  function fillSelect(id, list, sel, name, first) {
    var s = $('#' + id), key = EDU.lang + (first || '') + list.map(function (d) { return d.deviceId + d.label; }).join('|'); if (s.dataset.k !== key) { s.dataset.k = key; s.textContent = ''; if (first) s.appendChild(el('option', { value: '', text: first })); list.forEach(function (d, i) { s.appendChild(el('option', { value: d.deviceId, text: name(d, i) })); }); }
    s.value = list.some(function (d) { return d.deviceId === sel; }) ? sel : first ? '' : list[0] ? list[0].deviceId : '';
  }
  function inUse(D, list, track) { var id = ''; try { id = track.getSettings().deviceId || ''; } catch (e) { } var hit = list.filter(function (d) { return d.deviceId === id; })[0] || list.filter(function (d) { return track && same(track.label, d.label); })[0]; return hit ? hit.deviceId : D.id; }
  function selects() {
    fillSelect('m-dev', lists.a, Mic.on ? inUse(Mic, lists.a, Mic.tr) : Mic.id, function (d, i) { return clean(d.label) || t('mic_n', { n: EDU.fmt(i + 1) }); });
    fillSelect('c-dev', lists.v, Cam.on ? inUse(Cam, lists.v, Cam.s.getVideoTracks()[0]) : Cam.id, function (d, i) { var f = /facing (front|back)/i.exec(d.label); return f ? t(f[1].toLowerCase() === 'front' ? 'front' : 'back') + ' ' + EDU.fmt(i + 1) : clean(d.label) || t('cam_n', { n: EDU.fmt(i + 1) }); });
    fillSelect('s-dev', lists.o, Snd.id, function (d) { return clean(d.label); }, lists.usual || '–');
  }

  /* ================ five seconds of recording ================ */
  function drop() {        /* forgets the recording, also one that is being made */
    clearInterval(Rec.timer); var m = Rec.mr, a = Rec.au, u = Rec.url; Rec = { st: '' };
    if (m && m.state !== 'inactive') try { m.stop(); } catch (e) { }
    if (a) { a.pause(); a.removeAttribute('src'); } if (u) URL.revokeObjectURL(u);
  }
  function record() {
    if (!Mic.on) { drop(); openOne('mic').then(function () { if (Mic.on) record(); }); return; }
    drop(); var bits = [], my = Rec = { st: 'rec', left: 5 }, type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].filter(function (x) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x); })[0];
    try { my.mr = type ? new MediaRecorder(Mic.s, { mimeType: type }) : new MediaRecorder(Mic.s); } catch (e) { drop(); Rec.bad = true; render(); return; }
    my.mr.ondataavailable = function (e) { if (e.data && e.data.size) bits.push(e.data); };
    my.mr.onstop = function () {
      if (Rec !== my) return; clearInterval(my.timer); micOff();        /* first the microphone goes off, then the recording plays: nothing can howl, and a phone uses its loud speaker */
      if (!bits.length) { drop(); Rec.bad = true; render(); return; }
      my.url = URL.createObjectURL(new Blob(bits, { type: my.mr.mimeType || type })); my.au = new Audio(my.url); my.st = 'ready'; my.au.onended = my.au.onpause = function () { if (Rec === my) { my.st = 'ready'; render(); } }; listen();
    };
    my.mr.start(); var t0 = now(); my.timer = setInterval(function () { var s = (now() - t0) / 1000; my.left = Math.max(1, Math.ceil(5 - s)); $('#m-prog span').style.width = Math.min(100, s * 20) + '%'; put('m-rect', t('rec_now', { n: EDU.fmt(my.left) })); if (s >= 5 && my.mr.state === 'recording') my.mr.stop(); }, 100);
    render();
  }
  function listen() { var my = Rec; if (!my.au) return; my.st = 'play'; render(); var p; try { my.au.currentTime = 0; } catch (e) { } p = my.au.play(); if (p && p.catch) p.catch(function () { if (Rec === my) { my.st = 'ready'; render(); } }); }

  /* ================ the speaker ================ */
  function session(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) { } }        /* iPhone: as loud as in a call, also with the silent switch on */
  function hush(all) {
    clearTimeout(Snd.timer); var g = Snd.out, c = Snd.ctx, was = Snd.k; if (was) Mic.gate = Math.min(Mic.gate, now() + 500); Snd.k = ''; Snd.out = null; Snd.my = null;
    if (g && c) try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + .03); setTimeout(function () { try { g.disconnect(); } catch (e) { } }, 60); } catch (e) { }
    if (all) { Snd.ask = ''; if (c) { Snd.ctx = null; setTimeout(function () { try { c.close().catch(noop); } catch (e) { } }, 80); } } if (was) session('auto');
  }
  function play(kind) {        /* l, r, b = both, s = the rising tone. Two soft bell notes, twice. */
    hush(); var AC = window.AudioContext || window.webkitAudioContext, c, my = {}; try { c = Snd.ctx || (Snd.ctx = new AC()); } catch (e) { R.side[kind] = 'none'; changed(); return; }
    if (!Mic.on) session('playback'); if (c.state === 'suspended') c.resume().catch(noop); Snd.k = Snd.ask = kind; Snd.my = my; delete R.side[kind]; var long = kind === 's' ? 7 : 2.4; Mic.gate = now() + long * 1000 + 700; render();
    Promise.resolve(c.setSinkId ? c.setSinkId(Snd.id) : 0).catch(noop).then(function () {
      if (Snd.my !== my) return; var out = Snd.out = c.createGain(), m = c.createChannelMerger(2), at = c.currentTime + .06; out.channelCount = 1; out.channelCountMode = 'explicit';
      if (kind !== 'r') out.connect(m, 0, 0); if (kind !== 'l') out.connect(m, 0, 1); m.connect(c.destination);
      function tone(f, from, len, vol) { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.0001, from); g.gain.exponentialRampToValueAtTime(vol, from + .02); g.gain.exponentialRampToValueAtTime(.0001, from + len); o.connect(g); g.connect(out); o.start(from); o.stop(from + len + .02); }
      if (kind === 's') { var o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(80, at); o.frequency.exponentialRampToValueAtTime(10000, at + long - .2); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(.06, at + .3); g.gain.setValueAtTime(.06, at + long - .5); g.gain.linearRampToValueAtTime(.0001, at + long - .1); o.connect(g); g.connect(out); o.start(at); o.stop(at + long); }
      else [[0, 523.25], [.32, 783.99], [1.15, 523.25], [1.47, 783.99]].forEach(function (x) { tone(x[1], at + x[0], .85, .24); tone(x[1] * 2, at + x[0], .45, .05); });
      Snd.timer = setTimeout(function () { if (Snd.my === my) { hush(); render(); } }, long * 1000 + 150);
    });
  }
  function answer(a) { if (!Snd.ask) return; R.side[Snd.ask] = a; hush(); Snd.ask = ''; changed(); }
  function spk() {        /* '' = not asked yet, bad = nothing heard, one = only one side sounds, ok */
    var l = R.side.l, r = R.side.r, v = Object.keys(R.side).map(function (k) { return R.side[k]; }); if (!v.length) return ''; if (v.every(function (x) { return x === 'none'; })) return 'bad';
    return l === 'none' || r === 'none' || (l && r && l !== r) ? 'one' : 'ok';
  }

  /* ================ in words ================ */
  function text(dev) {        /* one line for the state of a device */
    if (dev === 'spk') return { ok: t('r_ok_spk'), one: t('f_one'), bad: t('f_spk') }[spk()] || '';
    var r = R[dev]; if (!r || r.s === 'wait') return ''; var s = r.s; return s === 'ok' ? t(dev === 'mic' ? 'r_ok_mic' : 'r_ok_cam') : /^(silent|low|high|black|unsup)$/.test(s) ? t('f_' + s) : s === 'other' ? t('f_other', { name: r.err }) : t('f_' + s + '_' + dev, { os: L.osName || 'System' });
  }
  function good(dev) { return dev === 'spk' ? spk() === 'ok' : !!R[dev] && (R[dev].s === 'ok' || R[dev].s === 'high'); }
  function steps(dev) {        /* what the person can do now, the likely thing first: [text, the way through the settings] */
    var s = dev === 'spk' ? spk() : R[dev] && R[dev].s, desk = L.os === 'win' || L.os === 'mac', p = L.path(dev), o = []; function add(k, path) { o.push([k, path || '']); }
    if (s === 'deny') { if (L.browser === 'Safari' && L.os === 'mac') add('s_safari', 'Safari > Settings > Websites'); else add('s_site'); if (p && L.phone) add('s_priv', p); }
    else if (s === 'sys') { if (p) add('s_sys', p); else add('s_restart'); }
    else if (s === 'busy') { add('s_busy'); if (p && desk) add('s_priv', p); add('s_restart'); }
    else if (s === 'none') { add('s_plug_' + dev); if (p && desk) add('s_priv', p); }
    else if (s === 'gone') add('s_replug');
    else if (s === 'silent' || s === 'low' || s === 'high') { add(s === 'silent' ? 's_mute' : s === 'low' ? 's_near' : 's_far'); if (s !== 'high' && lists.a.length > 1) add('s_pick'); if (L.path('in')) add('s_in', L.path('in')); }
    else if (s === 'black') { add('s_cover'); add('s_restart'); }
    else if (s === 'bad') { add('s_out'); add('s_else'); if (L.os === 'ios') add('s_silent'); if (L.path('out')) add('s_outp', L.path('out')); }
    else if (s === 'one') { if (L.phone) add('s_mono'); add('s_plug_side'); if (L.path('bal')) add('s_bal', L.path('bal')); }
    else if (s === 'unsup') add('s_open'); else if (s === 'other') { add('s_busy'); add('s_restart'); }
    return o;
  }
  var NAME = { mic: 'mic_label', cam: 'camera_label', spk: 'spk' };
  function line(x) { var b = t(x[0], { path: '\u0001', x: t('mic_label') }).split('\u0001'), li = el('li', null, b[0]); if (b.length > 1) { li.appendChild(el('span', { class: 'path no-i18n', dir: 'ltr', text: x[1] })); li.appendChild(document.createTextNode(b[1])); } return li; }
  function fixes(id, devs, title) {        /* devices with the same steps share one block. title: 0 = the words stand above already, 1 = the names of the devices, 2 = what is wrong */
    var box = $('#' + id), blocks = [], key; devs.forEach(function (d) { var s = steps(d), k = JSON.stringify(s).replace(/Camera/g, 'Microphone'), same = blocks.filter(function (b) { return b.k === k; })[0]; if (!s.length) return; if (same) { same.d.push(d); s.forEach(function (x) { if (x[1] && !same.s.some(function (y) { return y[1] === x[1]; })) same.s.push(x); }); } else blocks.push({ k: k, d: [d], s: s.slice() }); });
    key = EDU.lang + JSON.stringify(blocks) + devs.map(text).join(); box.hidden = !blocks.length; if (box.dataset.k === key) return; box.dataset.k = key; box.textContent = '';
    blocks.forEach(function (b) {
      if (title) box.appendChild(el('h3', { text: title === 2 ? text(b.d[0]) : b.d.map(function (d) { return t(NAME[d]); }).join(' · ') })); box.appendChild(el('ul', null, b.s.map(line)));
      var again = b.d.filter(function (d) { return d !== 'spk' && /^(deny|sys|busy|none|gone|other)$/.test(R[d].s); });
      if (again.length) box.appendChild(el('button', { type: 'button', class: 'btn', text: t('try_again'), 'data-dev': again.join(' '), onclick: function () { if (part === 'all') { Q.on = true; away = false; } if (again.length === 2) openBoth(); else openOne(again[0]); } }));
    });
  }

  /* ================ the quick check ================ */
  function start() { stopAll(); R.side = {}; Q.on = Q.ran = true; Q.led = away = false; openBoth(); }
  function changed() {
    if (Q.on && !Mic.ask && !Cam.ask && spk() && R.mic && R.cam && (!Mic.on || good('mic')) && (!Cam.on || good('cam'))) stopAll();        /* everything is answered: off with both */
    render();
    if (part !== 'all' || !Q.on || Q.led || Mic.ask || Cam.ask || spk() || Snd.ask || !R.mic || R.mic.s === 'wait') return;        /* now it is the speaker's turn: on a small phone its button is brought into sight, once */
    Q.led = true; var b = $('#q-play'); if (b.getBoundingClientRect().bottom > window.innerHeight - 80) b.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function row(dev, s, tx) { $('#q-' + dev).dataset.s = s; put('q-' + dev + '-t', tx); }
  function renderAll() {
    var ask = Mic.ask || Cam.ask, m = good('mic'), c = good('cam'), s = spk(), all = R.mic && R.mic.s !== 'wait' && R.cam && R.cam.s !== 'wait' && s, n = m + c + (s === 'ok'), h = $('#q-h'), wait = t('ask');
    row('mic', R.mic && R.mic.s !== 'wait' ? m ? 'ok' : 'bad' : '', text('mic') || (Mic.ask ? wait : Mic.on ? t('st_say') : t('st_none')));
    row('cam', R.cam && R.cam.s !== 'wait' ? c ? 'ok' : 'bad' : '', text('cam') || (Cam.ask ? wait : Cam.on ? t('st_pic') : t('st_none')));
    row('spk', s ? s === 'ok' ? 'ok' : 'bad' : '', Snd.ask ? t('heard') : text('spk') || (Q.on && !ask ? t('st_spk') : t('st_none')));
    put(h, ask ? wait : Snd.ask ? t('heard') : all ? n === 3 ? t('sum_ok') : t('sum_n', { n: EDU.fmt(n) }) : Q.on ? Mic.on && R.mic.s === 'wait' ? t('st_say') : !s ? t('st_spk') : t('sum_n', { n: EDU.fmt(n) }) : t('q_h'));
    h.parentNode.className = 'mc-say' + (all && !ask && !Snd.ask ? n === 3 ? ' ok' : ' bad' : '');
    $('#q-rows').classList.toggle('new', !Q.ran && !R.mic && !R.cam && !s); $('#q-stage').classList.toggle('on', Cam.on); show('q-bar', Mic.on); show('q-spk-b', (Q.on && !ask) || (Q.ran && !!s) || !!Snd.ask);
    show('q-yes', !!Snd.ask); show('q-no', !!Snd.ask); $('#q-play').classList.toggle('btn-primary', Q.on && !s && !Snd.ask && !(Mic.on && R.mic.s === 'wait'));
    fixes('q-fix', ask ? [] : ['mic', 'cam', 'spk'], 1);
    var go = $('#q-go'); put(go, Q.on ? t('end') : Q.ran ? t('q_again') : t('q_start')); go.classList.toggle('btn-primary', !Q.on);
    put('q-note', Q.on ? Cam.on ? t('c_note') : '' : away ? t('bg_off') : Q.ran ? t('now_off') : t('q_note')); mirror();
  }

  /* ================ the other parts ================ */
  function renderMic() {
    var s = $('#m-say'), r = R.mic, tx = Mic.ask ? t('ask') : Mic.on || r ? text('mic') || t('st_say') : t('m_idle'); put(s, tx); s.className = 'mc-say' + (r && r.s !== 'wait' && !Mic.ask ? good('mic') && r.s !== 'high' ? ' ok' : ' bad' : '');
    var can = !!window.MediaRecorder && !Rec.bad, busyRec = Rec.st === 'rec';
    show('m-devf', lists.a.length > 1); $('#m-dev').disabled = busyRec; show('m-rec', can && !busyRec && (Mic.on || !!Rec.url)); $('#m-rec').classList.toggle('btn-primary', Mic.on); show('m-again', !!Rec.url); $('#m-again').disabled = Rec.st === 'play';
    show('m-go', Mic.on || !Rec.url); put('m-go', t(Mic.on ? 'mic_off' : 'mic_on')); $('#m-go').classList.toggle('btn-primary', !Mic.on); $('#m-go').disabled = Mic.ask;
    show('m-prog', busyRec); show('m-rect', busyRec || Rec.st === 'play' || (Mic.on && !can)); put('m-rect', busyRec ? t('rec_now', { n: EDU.fmt(Rec.left) }) : Rec.st === 'play' ? t('rec_play') : can ? '' : t('rec_no'));
    fixes('m-fix', Mic.ask ? [] : ['mic'], 0); put('m-note', away ? t('bg_off') : t('m_note')); meter();
  }
  function renderCam() {
    var s = $('#c-say'), r = R.cam; put(s, Cam.ask ? t('ask') : Cam.on || r ? text('cam') || t('st_pic') : t('c_idle')); s.className = 'mc-say' + (r && r.s !== 'wait' && !Cam.ask ? good('cam') ? ' ok' : ' bad' : '');
    $('#c-stage').classList.toggle('on', Cam.on); show('c-nums', !!r && !!r.w); if (r && r.w) { put('c-size', r.w + ' × ' + r.h); put('c-fps', r.fps >= 0 ? n0(r.fps) : '–'); }
    var tip = r && Cam.on ? r.dark ? 'c_dark' : r.slow ? 'c_slow' : '' : ''; show('c-tip', !!tip); if (tip) put('c-tip', t(tip));
    show('c-devf', lists.v.length > 1); put('c-go', t(Cam.on ? 'cam_off' : 'cam_on')); $('#c-go').classList.toggle('btn-primary', !Cam.on); $('#c-go').disabled = Cam.ask;
    fixes('c-fix', Cam.ask ? [] : ['cam'], 0); put('c-note', away ? t('bg_off') : t('c_note')); mirror();
  }
  function mirror() { var on = $('#c-mir').checked && !Cam.back; $('#c-v').classList.toggle('mirror', on); $('#q-v').classList.toggle('mirror', on); }
  function renderSnd() {
    $$('#s-btns button').forEach(function (b) { b.classList.toggle('play', Snd.k === b.dataset.k); b.dataset.a = R.side[b.dataset.k] || ''; }); put('s-sweep-t', Snd.k === 's' ? t('stop') : t('sweep')); $('#s-sweep').classList.toggle('active', Snd.k === 's');
    var a = Snd.ask, side = a === 'l' || a === 'r'; show('s-q', !!a); show('s-other', side); show('s-mono', side && L.phone); if (a) put('s-qt', side ? t(a === 'l' ? 'pos_l' : 'pos_r') + ' · ' + t('s_side') : t('heard'));
    show('s-swap', spk() === 'ok' && (R.side.l === 'other' || R.side.r === 'other')); fixes('s-fix', a ? [] : ['spk'], 2); show('s-devf', $('#s-dev').options.length > 1 && lists.usual !== '–' && !!(window.AudioContext && AudioContext.prototype.setSinkId));
  }

  /* ---- keyboard ---- */
  var K = { seen: {}, down: {}, rep: 0, last: '', esc: 0, lab: {}, wide: null, iso: false, pad: null }, kb = $('#kb');
  /* where keyboards with the tall Enter key are usual (deskthority.net, Region-specific layouts); everywhere else the wide one */
  K.iso = /^(GB|IE|DE|AT|CH|FR|BE|IT|ES|PT|DK|SE|NO|FI|IS|CZ|SK|HU|HR|SI|RS|EE|LU|MT|BR|MX|AR|CL|CO|PE|UY|PY|BO|EC|VE|CR|PA|GT|HN|SV|NI|DO)$/.test((EDU.region && EDU.region.c) || '');
  function kbDraw() {
    var w = $('#p-keys').clientWidth || window.innerWidth; K.wide = w >= 620; if (K.pad === null) K.pad = window.innerWidth >= 1000; var b = L.board({ iso: K.iso, mac: L.os === 'mac', nav: K.wide, pad: K.wide && K.pad }); K.on = {}; kb.textContent = ''; kb.style.aspectRatio = b.w + ' / ' + b.h * (K.wide ? 1 : 1.3); show('k-padl', K.wide);
    b.keys.forEach(function (k) { var i = el('i', { text: K.lab[k.c] || k.t }), s = el('span', { 'data-c': k.c, style: { left: k.x / b.w * 100 + '%', top: k.y / b.h * 100 + '%', width: k.w / b.w * 100 + '%', height: k.h / b.h * 100 + '%' } }, i); K.on[k.c] = s; kb.appendChild(s); });
    $('#k-iso').checked = K.iso; $('#k-pad').checked = K.pad; kbState();
  }
  function kName(c) { return K.lab[c] || L.NAMES[c] || c.replace(/^key:/, ''); }
  function kbState() {
    var c, held = Object.keys(K.down), other = []; for (c in K.on) { K.on[c].classList.toggle('was', !!K.seen[c]); K.on[c].classList.toggle('down', !!K.down[c]); }
    for (c in K.seen) if (!K.on[c]) other.push(kName(c));
    put('k-n', EDU.fmt(Object.keys(K.seen).length)); put('k-last', K.last ? kName(K.last) + (K.seen[K.last] > 1 ? ' × ' + EDU.fmt(K.seen[K.last]) : '') : '–'); put('k-held', held.length ? (held.length > 1 ? EDU.fmt(held.length) + ': ' : '') + held.map(kName).join(' + ') : '–'); put('k-rep', EDU.fmt(K.rep)); show('k-othb', other.length > 0); put('k-oth', other.join(' · ')); report();
  }
  function kbKey(e, down) {
    if (part !== 'keys' || over) return; var a = document.activeElement, open = (document.body.getAttribute('data-edu-tab') || 'tool') !== 'tool', mine = a === kb || (!open && (!a || a === document.body || a === document.documentElement)), c = e.code || (e.key && !/^(Unidentified|Process|Dead)$/.test(e.key) ? 'key:' + e.key : '');
    if (!c) return;
    /* keys do their work only for somebody who is in another field or reads the help beside the tool; a shortcut with Ctrl or Cmd always works */
    if (mine && !((e.ctrlKey || e.metaKey) && !L.isMod(c))) e.preventDefault();
    [['Shift', e.shiftKey], ['Control', e.ctrlKey], ['Alt', e.altKey], ['Meta', e.metaKey]].forEach(function (m) { if (!m[1] && c.indexOf(m[0]) !== 0) { delete K.down[m[0] + 'Left']; delete K.down[m[0] + 'Right']; } });        /* a release that never came */
    if (down) {
      if (e.repeat) { K.rep++; K.last = c; return kbState(); }
      if (c === 'AltRight' && e.key === 'AltGraph' && K.last === 'ControlLeft' && e.timeStamp - K.at < 6) { delete K.down.ControlLeft; if (!--K.seen.ControlLeft) delete K.seen.ControlLeft; }        /* Windows adds a Ctrl of its own to AltGr */
      if (!K.lab[c] && /^(Key|Digit|Semi|Quote|Bracket|Back[sq]|Minus|Equal|Comma|Period|Slash|Intl)/.test(c) && c !== 'Backspace' && e.key && e.key.length === 1 && !e.shiftKey && !e.altKey && !e.ctrlKey && e.key.trim()) { K.lab[c] = big(e.key); if (K.on[c]) K.on[c].firstChild.textContent = K.lab[c]; }        /* what this person's own layout writes */
      if (c === 'IntlBackslash' && !K.iso) { K.iso = true; kbDraw(); } if (/^Numpad|^NumLock/.test(c) && K.wide && !K.pad) { K.pad = true; kbDraw(); }
      K.seen[c] = (K.seen[c] || 0) + 1; K.last = c; K.at = e.timeStamp; if (c !== 'CapsLock') K.down[c] = 1;
      if (c === 'Escape' && a === kb) { if (K.esc && now() - K.esc < 900) { K.esc = 0; delete K.down.Escape; $('#k-reset').focus(); } else K.esc = now(); } else K.esc = 0;
    } else { if (!K.seen[c]) { K.seen[c] = 1; K.last = c; } delete K.down[c]; if (/^Meta/.test(c)) K.down = {}; }        /* Print Screen comes only when it is let go; a Mac forgets the others while Cmd is held */
    kbState(); if (down) put('k-live', kName(c));
  }
  document.addEventListener('keydown', function (e) { kbKey(e, true); }); document.addEventListener('keyup', function (e) { kbKey(e, false); });
  window.addEventListener('blur', function () { if (Object.keys(K.down).length) { K.down = {}; kbState(); } });
  try { navigator.keyboard.getLayoutMap().then(function (m) { m.forEach(function (v, c) { if (v && v.trim()) K.lab[c] = big(v); }); if (part === 'keys') kbDraw(); }).catch(noop); } catch (e) { }
  function kbReset() { K.seen = {}; K.down = {}; K.rep = 0; K.last = ''; put('k-live', ''); kbState(); kb.focus({ preventScroll: true }); }

  /* ================ the whole screen: colours and touch ================ */
  var over = null, COLS = [['#ffffff', 'col_white'], ['#000000', 'col_black'], ['#ff0000', 'col_red'], ['#00ff00', 'col_green'], ['#0000ff', 'col_blue'], ['#808080', 'col_grey']];
  COLS.forEach(function (c) { $('#d-cols').appendChild(el('i', { style: { background: c[0] } })); });
  function cover(cls, label, back, onEnd) {
    var o = el('div', { class: 'mc-over ' + cls, role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: '-1' }), full = false, rest = $$('body > *').filter(function (e) { return !e.inert && e.tagName !== 'SCRIPT'; });
    function change() { if (document.fullscreenElement === o) full = true; else if (full) end(); }
    function end() { if (over !== o) return; over = null; document.removeEventListener('fullscreenchange', change); if (document.fullscreenElement === o) EDU.fullscreen(o); rest.forEach(function (e) { e.inert = false; }); o.remove(); if (onEnd) onEnd(); render(); back.focus({ preventScroll: true }); }
    over = o; o.end = end; document.body.appendChild(o); rest.forEach(function (e) { e.inert = true; }); document.addEventListener('fullscreenchange', change); o.addEventListener('contextmenu', function (e) { e.preventDefault(); }); o.focus({ preventScroll: true }); if (!document.fullscreenElement) EDU.fullscreen(o); return o;
  }
  function colours() {
    var i = 0, t0 = now(), p = el('p', { role: 'status', class: 'no-i18n' }), o = cover('', t('d_h'), $('#d-go')), tm; o.appendChild(p);
    function draw() { o.style.background = COLS[i][0]; o.dataset.i = i; p.textContent = t(COLS[i][1]) + ' · ' + t('d_hint'); p.classList.remove('away'); clearTimeout(tm); tm = setTimeout(function () { p.classList.add('away'); }, i ? 1400 : 3200); }
    function step(d) { i += d; if (i >= COLS.length) o.end(); else { i = Math.max(0, i); draw(); } }
    o.addEventListener('click', function () { if (now() - t0 > 350) step(1); });        /* the second half of a double click does not skip white */
    o.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); o.end(); } else if (/^(Enter| |ArrowRight|ArrowDown|PageDown)$/.test(e.key)) { e.preventDefault(); step(1); } else if (/^(ArrowLeft|ArrowUp|PageUp)$/.test(e.key)) { e.preventDefault(); step(-1); } }); draw();
  }
  function touch() {
    var cv = el('canvas'), b = el('b', { role: 'status' }), f = el('span', { class: 'muted' }), fin = el('button', { type: 'button', class: 'btn btn-primary', text: t('finish') }), hud = el('div', { class: 'mc-hud no-i18n' }, b, f, fin), x = cv.getContext('2d'), W, H, nx, ny, hit, got, ptr = {}, most = 0, soon = 0;
    var o = cover('touch', t('t_h'), $('#t-go'), function () { window.removeEventListener('resize', size); if (got) R.touch = Math.floor(got / (nx * ny) * 100); }); o.appendChild(cv); o.appendChild(hud);
    function size() { var d = window.devicePixelRatio || 1; W = o.clientWidth; H = o.clientHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); nx = Math.max(4, Math.round(W / 46)); ny = Math.max(4, Math.round(H / 46)); hit = {}; got = 0; draw(); }
    function cell(k) { var i = k % nx, j = Math.floor(k / nx), w = W / nx, h = H / ny; x.fillStyle = hit[k] ? EDU.css('--success') : EDU.css('--surface-2'); x.fillRect(i * w + 1, j * h + 1, w - 2, h - 2); }
    function draw() { x.clearRect(0, 0, W, H); for (var k = 0; k < nx * ny; k++) cell(k); say(); }
    function say() { soon = 0; var pc = Math.floor(got / (nx * ny) * 100); put(b, pc === 100 ? t('t_ok') : t('t_pct', { n: EDU.fmt(pc) })); put(f, t('t_max', { n: EDU.fmt(most) })); o.dataset.pc = pc; }
    function mark(px, py) { var i = Math.min(nx - 1, Math.max(0, Math.floor(px / W * nx))), j = Math.min(ny - 1, Math.max(0, Math.floor(py / H * ny))), k = j * nx + i; if (hit[k]) return; hit[k] = 1; got++; cell(k); if (!soon) soon = requestAnimationFrame(say); }
    function to(e) { var q = ptr[e.pointerId], list = e.getCoalescedEvents ? e.getCoalescedEvents() : [], r = o.getBoundingClientRect(); if (!q) return; if (!list.length) list = [e]; list.forEach(function (v) { var X = v.clientX - r.left, Y = v.clientY - r.top, n = Math.ceil(Math.hypot(X - q[0], Y - q[1]) / 12) || 1; for (var i = 1; i <= n; i++) mark(q[0] + (X - q[0]) * i / n, q[1] + (Y - q[1]) * i / n); q[0] = X; q[1] = Y; }); }
    function up(e) { delete ptr[e.pointerId]; if (!Object.keys(ptr).length) o.classList.remove('busy'); }
    o.addEventListener('pointerdown', function (e) { if (hud.contains(e.target)) return; e.preventDefault(); var r = o.getBoundingClientRect(); ptr[e.pointerId] = [e.clientX - r.left, e.clientY - r.top]; most = Math.max(most, Object.keys(ptr).length); o.classList.add('busy'); mark(e.clientX - r.left, e.clientY - r.top); say(); });
    o.addEventListener('pointermove', to); ['pointerup', 'pointercancel'].forEach(function (n) { o.addEventListener(n, up); }); fin.onclick = o.end;
    o.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); o.end(); } }); window.addEventListener('resize', size); size();
  }

  /* ================ the result to copy ================ */
  function report() {
    var out = [], d = new Date(), k = Object.keys(K.seen), tail = function (r) { return [r.name, r.w ? r.w + ' × ' + r.h : '', r.fps >= 0 ? t('c_fps') + ': ' + n0(r.fps) : '', r.err || ''].filter(Boolean).join(', '); };
    [['mic', R.mic], ['cam', R.cam]].forEach(function (x) { var r = x[1]; if (r && r.s !== 'wait') { var a = tail(r); out.push(t(NAME[x[0]]) + ': ' + text(x[0]) + (a ? ' (' + a + ')' : '')); } });
    if (spk()) { var A = { yes: 'yes', other: 'a_other', none: 'a_none' }, side = ['l', 'r'].filter(function (s) { return R.side[s]; }).map(function (s) { return t(s === 'l' ? 'pos_l' : 'pos_r') + ': ' + t(A[R.side[s]]); }); out.push(t('spk') + ': ' + text('spk') + (side.length ? ' (' + side.join(', ') + ')' : '')); }
    if (k.length) { var miss = L.WRITE.filter(function (c) { return !K.seen[c]; }); out.push(t('keys_title') + ': ' + t('k_n') + ' ' + EDU.fmt(k.length) + (k.length >= 25 && miss.length ? ' (' + t('k_miss') + ': ' + miss.map(kName).join(' ') + ')' : '')); }
    if (R.touch >= 0) out.push(t('t_h') + ': ' + (R.touch === 100 ? t('t_ok') : t('t_pct', { n: EDU.fmt(R.touch) })));
    show('rep', out.length > 0); if (!out.length) return ''; var tm; try { tm = new Intl.DateTimeFormat(EDU.tag, { hour: '2-digit', minute: '2-digit', numberingSystem: 'latn' }).format(d); } catch (e) { tm = d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
    out.unshift(t('app_title') + ' · ' + EDU.dayText(d.getFullYear(), d.getMonth() + 1, d.getDate()) + ', ' + tm, [L.osName, (L.browser + ' ' + L.version).trim()].filter(Boolean).join(' · ')); var s = out.join('\n'); put('rep-t', s); return s;
  }

  /* ================ drawing, and moving from part to part ================ */
  function render() { if (part === 'all') renderAll(); else if (part === 'mic') renderMic(); else if (part === 'camera') renderCam(); else if (part === 'sound') renderSnd(); show('t-res', R.touch >= 0); if (R.touch >= 0) put('t-res', R.touch === 100 ? t('t_ok') : t('t_pct', { n: EDU.fmt(R.touch) })); report(); }
  function enter(p, quiet) {
    if (over) over.end(); stopAll(); part = p; away = false; if (!quiet) try { history.replaceState(history.state, '', location.pathname + location.search + (p === 'all' ? '' : '#' + p)); } catch (e) { }
    if (p === 'keys') { var ph = matchMedia('(pointer: coarse)').matches && !Object.keys(K.seen).length; show('k-phone', ph); show('k-esc', !ph); kbDraw(); if (!ph) kb.focus({ preventScroll: true }); } if (p === 'sound') devices(); render();
  }
  function go(hash) { hash = String(hash || '').replace('#', ''); if (hash === 'touch') hash = 'screen'; if (!PARTS[hash]) hash = 'all'; if (hash !== part) { EDU.pane.view(PARTS[hash]); look(); } }
  function look() { for (var p in PARTS) if (!$('#p-' + p).classList.contains('edu-view-off')) { if (p !== part) enter(p); return; } }
  if (EDU.pane.views.length && window.MutationObserver) { var mo = new MutationObserver(look); for (var q in PARTS) mo.observe($('#p-' + q), { attributes: true, attributeFilter: ['class'] }); }
  /* a tab that lies over the tool, another window, another page: off */
  if (window.MutationObserver) new MutationObserver(function () { if (document.body.getAttribute('data-edu-tab') !== 'tool' && window.innerWidth < 900 && busy()) { stopAll(); render(); } }).observe(document.body, { attributes: true, attributeFilter: ['data-edu-tab'] });
  function hide() { if (busy()) { away = Mic.on || Cam.on || Mic.ask || Cam.ask; stopAll(); render(); } }
  document.addEventListener('visibilitychange', function () { if (document.hidden) hide(); }); window.addEventListener('pagehide', hide);
  window.addEventListener('hashchange', function () { go(location.hash); });

  /* the second half of a double click does not switch off what the first has switched on */
  $('#q-go').onclick = function (e) { if (e.detail > 1) return; if (Q.on) { stopAll(); render(); } else start(); };
  $('#q-play').onclick = function () { play('b'); }; $('#q-yes').onclick = function () { answer('yes'); }; $('#q-no').onclick = function () { answer('none'); };
  $('#m-go').onclick = function (e) { if (e.detail > 1) return; if (Mic.on) { stopAll(); render(); } else openOne('mic'); }; $('#m-rec').onclick = record; $('#m-again').onclick = listen;
  function other(dev, id) { var D = dev === 'mic' ? Mic : Cam, r = R[dev]; D.id = id; if (D.on || D.ask || (r && /^(deny|sys|busy|none|gone|other|black)$/.test(r.s))) openOne(dev); }        /* also the way out when the first one does not start */
  $('#m-dev').onchange = function () { other('mic', this.value); }; $('#c-dev').onchange = function () { other('cam', this.value); };        /* the old camera goes off first: a phone runs only one at a time */
  $('#c-go').onclick = function (e) { if (e.detail > 1) return; if (Cam.on) { stopAll(); render(); } else openOne('cam'); }; $('#c-mir').onchange = mirror;
  $$('#s-btns button').forEach(function (b) { b.onclick = function () { play(b.dataset.k); }; }); $('#s-sweep').onclick = function () { if (Snd.k === 's') { hush(); render(); } else play('s'); }; $$('#s-q button').forEach(function (b) { b.onclick = function () { answer(b.dataset.a); }; });
  $('#s-dev').onchange = function () { Snd.id = this.value; hush(); render(); };
  $('#k-reset').onclick = kbReset; $('#k-iso').onchange = function () { K.iso = this.checked; kbDraw(); }; $('#k-pad').onchange = function () { K.pad = this.checked; kbDraw(); }; $('#k-touch').onclick = function () { go('touch'); $('#t-go').focus({ preventScroll: true }); }; kb.addEventListener('pointerdown', function () { kb.focus({ preventScroll: true }); });
  $('#d-go').onclick = colours; $('#t-go').onclick = touch;
  $('#rep-copy').onclick = function () { EDU.copy(report()); };
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', function () { if (Mic.on || Cam.on || part === 'sound' || lists.a.length || lists.v.length) devices(); });
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (part === 'keys' && !over) kbDraw(); meter(); }, 120); });
  EDU.onLang(function () { selects(); if (part === 'keys') kbState(); render(); }); EDU.onTheme(meter);

  window.__appTest = { R: R, Q: Q, K: K, Mic: Mic, Cam: Cam, Snd: Snd, get Rec() { return Rec; }, get part() { return part; }, get live() { return live; }, get over() { return over; }, lists: function () { return lists; }, go: go, stopAll: stopAll, report: report, steps: steps, render: render };
  render(); if (location.hash) go(location.hash);
})();
