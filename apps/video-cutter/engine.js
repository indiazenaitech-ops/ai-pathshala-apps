/* Video Cutter: everything that touches the video file. No page, no texts: app.js does those.

   Reading and writing the files is done by Mediabunny 1.66.8 (MPL-2.0, https://mediabunny.dev), loaded unchanged from jsDelivr when a video is opened;
   the pictures themselves are decoded and encoded by the browser (WebCodecs). The video never leaves the device: only the library is fetched.
   The .min.mjs file is loaded with import(): jsDelivr sends the .cjs file with a type that browsers refuse to run as a script.

   A result is made of pieces [from, to] of the video, one after the other:
     copy    the encoded pictures go into the new file as they are. Quick and without loss, but a piece can only begin at a full ("key") picture.
             Turning is a note in the file, as phones do it.
     anew    every picture is decoded, turned, cropped, resized and encoded again (H.264), so a piece begins and ends exactly where it was set.
   Sound is copied wherever the new file can hold it (steps of about 0.02 s) and otherwise written anew.
   Times always count from the first moment of the video (info.base is what the file itself adds to them). */
(function () {
  'use strict';
  var VER = '1.66.8';
  var LIB = 'https://cdn.jsdelivr.net/npm/mediabunny@' + VER + '/dist/bundles/mediabunny.min.mjs';
  /* only for browsers that cannot write AAC sound themselves; this file waits for a global "Mediabunny" */
  var AAC = 'https://cdn.jsdelivr.net/npm/@mediabunny/aac-encoder@' + VER + '/dist/bundles/mediabunny-aac-encoder.min.js';
  var MB = 1e6, EPS = 1e-4;
  var CANCEL = { code: 'cancel' };
  function E(code, more) { var e = new Error(code); e.code = code; if (more) for (var k in more) e[k] = more[k]; return e; }
  function even(v) { return Math.max(2, Math.round(v / 2) * 2); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ------------------------------------------------------------------ the library */
  var M = null, loading = null, tries = 0;
  function load() {
    if (M) return Promise.resolve(M);
    if (loading) return loading;
    var imp;
    try { imp = new Function('u', 'return import(u)'); } catch (e) { return Promise.reject(E('old')); }
    if (typeof BigInt64Array === 'undefined' || typeof WritableStream === 'undefined') return Promise.reject(E('old'));
    /* a browser remembers a failed import() for that exact address: another try asks for a new one */
    var url = LIB + (tries++ ? '?try=' + tries : '');
    loading = Promise.resolve().then(function () { return imp(url); }).then(function (m) { M = m; return m; }, function (e) {
      loading = null; throw E(e && e.name === 'SyntaxError' ? 'old' : 'offline');
    });
    return loading;
  }
  var aac = null;
  function loadAAC() {
    if (aac) return aac;
    aac = new Promise(function (ok, no) {
      window.Mediabunny = M;
      var s = document.createElement('script'); s.src = AAC; s.crossOrigin = 'anonymous';
      s.onload = function () { try { window.MediabunnyAacEncoder.registerAacEncoder(); ok(); } catch (e) { aac = null; no(E('failed')); } };
      s.onerror = function () { aac = null; s.remove(); no(E('offline')); };
      document.head.appendChild(s);
    });
    return aac;
  }

  /* ------------------------------------------------------------------ this device */
  var small = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (!navigator.deviceMemory && /iPhone|iPad|Android/i.test(navigator.userAgent));
  function memLimit() { var m = navigator.deviceMemory || (/iPhone|iPad|Android/i.test(navigator.userAgent) ? 3 : 8); return (m <= 2 ? 150 : m <= 4 ? 300 : 700) * MB; }
  /* finished videos lie in the browser's own private folder on the device, not in memory; each open page has a folder of its own, and folders of pages that are gone are emptied */
  var ME = 'vcut-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), root = null, asked = null, seq = 0;
  function folder() { return asked || (asked = makeFolder()); }
  async function makeFolder() {
    try {
      if (!window.isSecureContext || typeof FileSystemFileHandle === 'undefined' || !FileSystemFileHandle.prototype.createWritable) return null;
      /* the lock comes first: another page of the tool that is opened at this moment must not take the new folder for an old one */
      if (navigator.locks) await new Promise(function (ok) { navigator.locks.request(ME, function () { ok(); return new Promise(function () { /* until the page closes */ }); }).catch(ok); });
      var top = await navigator.storage.getDirectory(), dir = await top.getDirectoryHandle(ME, { create: true });
      var h = await dir.getFileHandle('try', { create: true }), w = await h.createWritable(); await w.write(new Uint8Array(4)); await w.close(); await dir.removeEntry('try');
      if (navigator.locks) {
        var held = ((await navigator.locks.query()).held || []).map(function (l) { return l.name; });
        for await (var n of top.keys()) if (/^vcut-/.test(n) && n !== ME && held.indexOf(n) < 0) top.removeEntry(n, { recursive: true }).catch(function () { });
      }
      root = dir;
    } catch (e) { root = null; }
    return root;
  }
  async function room() {
    var dir = await folder(), free = 0;
    if (dir) try { var q = await navigator.storage.estimate(); free = Math.max(0, (q.quota || 0) - (q.usage || 0)); } catch (e) { free = 0; }
    var mem = memLimit();
    return { disk: !!dir && free > mem, free: dir ? free : 0, max: Math.max(mem, dir ? free * 0.95 : 0) };
  }
  async function place(need) {
    var r = await room();
    if (window.VCUT.test.free !== undefined) r = { disk: true, free: window.VCUT.test.free, max: window.VCUT.test.free };
    if (need > r.max) throw E(r.free ? 'storage' : 'big', { need: need, free: r.free, max: r.max });
    if (r.disk) {
      var name = (++seq) + '.tmp', h = await root.getFileHandle(name, { create: true }), w = await h.createWritable();
      return {
        disk: true, target: new M.StreamTarget(w, { chunked: true, chunkSize: 4 * 1024 * 1024 }),
        done: function () { return h.getFile(); },
        drop: async function () { try { await w.abort(); } catch (e) { /* closed already */ } try { await root.removeEntry(name); } catch (e) { /* gone already */ } },
        forget: function () { root.removeEntry(name).catch(function () { }); }
      };
    }
    var t = new M.BufferTarget();
    return { disk: false, target: t, done: async function () { return new Blob([t.buffer]); }, drop: async function () { }, forget: function () { } };
  }

  /* ------------------------------------------------------------------ opening a file */
  async function open(file) {
    await load();
    var input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS }), v, a;
    try { if (!(await input.canRead())) throw 0; v = await input.getPrimaryVideoTrack(); a = await input.getPrimaryAudioTrack(); } catch (e) { input.dispose(); throw E('unreadable'); }
    if (!v) { input.dispose(); throw E(a ? 'novideo' : 'unreadable'); }
    try {
      var i = { file: file, name: file.name || 'video', size: file.size, input: input, v: v, a: a };
      var first = await v.getFirstTimestamp(), end = await input.computeDuration();
      i.base = first > 0.5 ? first : 0; i.dur = end - i.base; i.vEnd = await v.computeDuration() - i.base;
      /* sound is written in blocks and often ends a blink after the last picture: that is no extra time, and must not make one part more */
      if (i.dur > i.vEnd && i.dur - i.vEnd < 0.1) i.dur = i.vEnd;
      if (!(i.dur > 0.05) || !isFinite(i.dur)) throw E('unreadable');
      i.rot = await v.getRotation(); i.w = await v.getDisplayWidth(); i.h = await v.getDisplayHeight(); i.vc = await v.getCodec(); i.vcs = await v.getCodecParameterString();
      if (!i.w || !i.h || !i.vc) throw E(i.vc ? 'unreadable' : 'codec');
      var st = await v.computePacketStats(120).catch(function () { return null; }); i.fps = st && st.averagePacketRate > 1 ? clamp(st.averagePacketRate, 1, 240) : 30;
      i.ab = 0; i.ac = null;
      if (a) { i.ac = await a.getCodec(); i.ch = await a.getNumberOfChannels(); i.sr = await a.getSampleRate(); var sa = await a.computePacketStats(120).catch(function () { return null; }); i.ab = sa && sa.averageBitrate > 0 ? sa.averageBitrate : 128e3; i.aRead = i.ac ? await a.canDecode().catch(function () { return false; }) : false; }
      i.vb = Math.max(2e4, i.size * 8 / i.dur - i.ab);
      i.canRead = await v.canDecode().catch(function () { return false; });
      if (window.VCUT.test.noDecode) i.canRead = false;
      i.big = Math.min(i.w, i.h);
      i.canWrite = await writable(i.w, i.h, i.big > 1080 ? 1080 : 0); i.canBig = i.big <= 1080 || (i.canWrite && await writable(i.w, i.h, 0));
      i.anew = i.canRead && i.canWrite; i.box = boxOf(i); i.canCopy = !!i.box;
      i.hdr = await v.hasHighDynamicRange().catch(function () { return false; });
      i.sink = new M.EncodedPacketSink(v);
      if (!i.anew && !i.canCopy) throw E('codec');
      return i;
    } catch (e) { input.dispose(); throw e.code ? e : E('unreadable'); }
  }
  function close(i) { if (i) try { i.input.dispose(); } catch (e) { /* closed already */ } }
  async function writable(w, h, short) {
    if (window.VCUT.test.noEncode || typeof VideoEncoder === 'undefined') return false;
    var k = short ? short / Math.min(w, h) : 1; if (k > 1) k = 1;
    try { return await M.canEncodeVideo('avc', { width: even(w * k), height: even(h * k), quality: new M.Quality({ bitrate: 3e6 }) }); } catch (e) { return false; }
  }
  /* Which encoder writes the pictures. On computers the one in software: some graphics chips (seen on Intel under Windows) already read a picture while it is still
     being drawn, and black holes stay in the video. It is also the quicker one there. Phones keep their chip, their processor is too weak for this. */
  var phone = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  async function encoder(w, h) {
    if (phone) return 'no-preference';
    try { return await M.canEncodeVideo('avc', { width: w, height: h, quality: new M.Quality({ bitrate: 3e6 }), hardwareAcceleration: 'prefer-software' }) ? 'prefer-software' : 'no-preference'; } catch (e) { return 'no-preference'; }
  }
  /* the encoder shares out its bits by the pictures a second; told nothing it counts with 30, and other videos come out too small or too big */
  function told(fps) { return function (c) { c.framerate = Math.max(1, Math.round(fps * 100) / 100); }; }
  /* the kind of file that can hold the pictures as they are */
  function boxOf(i) {
    if (['avc', 'hevc', 'av1'].indexOf(i.vc) >= 0) return 'mp4';
    if (['vp8', 'vp9'].indexOf(i.vc) >= 0) return 'webm';
    return new M.Mp4OutputFormat().getSupportedVideoCodecs().indexOf(i.vc) >= 0 ? 'mp4' : null;
  }

  /* ------------------------------------------------------------------ full pictures: where a copied piece can begin */
  async function keyBefore(i, t) { var p = await i.sink.getKeyPacket(t + i.base + EPS, { verifyKeyPackets: true }) || await i.sink.getFirstKeyPacket({ verifyKeyPackets: true }); return p ? Math.max(0, p.timestamp - i.base) : 0; }
  async function keyAfter(i, t) {
    var p = await i.sink.getKeyPacket(t + i.base + EPS, { verifyKeyPackets: true });
    if (p && p.timestamp - i.base >= t - EPS) return p.timestamp - i.base;
    p = p ? await i.sink.getNextKeyPacket(p, { verifyKeyPackets: true }) : await i.sink.getFirstKeyPacket({ verifyKeyPackets: true });
    return p ? p.timestamp - i.base : null;
  }

  /* ------------------------------------------------------------------ which pieces go into which file
     o: { a, b, remove, split (seconds, 0 = one file), anew }  ->  [[[from, to], ...], ...] */
  function chunks(len, n) {
    if (!n || len <= n + 0.045) return [len];
    var out = [], k = Math.floor(len / n + 1e-6), rest = len - k * n;
    for (var j = 0; j < k; j++) out.push(n);
    /* nobody wants a last part of half a second: the last two share */
    if (rest > 0.045) { if (rest < 1) { out[k - 1] = (n + rest) / 2; out.push((n + rest) / 2); } else out.push(rest); }
    return out;
  }
  function pieces(i, o) { return o.remove ? [[0, o.a], [o.b, i.dur]].filter(function (s) { return s[1] - s[0] > 0.04; }) : [[o.a, o.b]]; }
  async function layout(i, o) {
    var segs = pieces(i, o), files = [];
    if (o.anew) {
      var total = segs.reduce(function (n, s) { return n + s[1] - s[0]; }, 0), at = 0;
      chunks(total, o.split).forEach(function (len) {
        var from = at, to = at + len, x = 0, list = [];
        segs.forEach(function (s) { var l = s[1] - s[0], p = Math.max(from, x), q = Math.min(to, x + l); if (q - p > 1e-3) list.push([s[0] + p - x, s[0] + q - x]); x += l; });
        files.push(list); at = to;
      });
      return files;
    }
    if (o.remove) {
      var after = await keyAfter(i, o.b); segs = [];
      if (o.a > 0.04) segs.push([0, o.a]);
      if (after !== null && i.dur - after > 0.04) segs.push([after, i.dur]);
      if (!segs.length) return [];
    } else segs = [[await keyBefore(i, o.a), o.b]];
    if (!o.split) return [segs];
    var file = [], full = 0;
    for (var g = 0; g < segs.length; g++) for (var t = segs[g][0], z = segs[g][1], guard = 0; t < z - 0.04 && guard < 2000; guard++) {
      var e = Math.min(t + o.split - full, z), cut = e < z - 0.04;
      if (cut) e = await keyBefore(i, e); else e = z;
      if (e > t + EPS) { file.push([t, e]); full += e - t; t = e; } else if (!full) return null;        /* full pictures are further apart than a part may be long */
      if (cut || full > o.split - 0.04) { files.push(file); file = []; full = 0; }
    }
    if (file.length) files.push(file);
    return files;
  }

  /* ------------------------------------------------------------------ size and quality
     o: { turn, ratio (w/h or 0), pos 0..1, short (0 = as it is), target (bytes, 0 = none), sound }, len = seconds of the longest file */
  function cropOf(w, h, ratio, pos) {
    if (!ratio) return null;
    var cw = w, ch = h; if (w / h > ratio) cw = h * ratio; else ch = w / ratio;
    cw = Math.min(even(cw), w); ch = Math.min(even(ch), h);
    if (w - cw < 3 && h - ch < 3) return null;
    return { left: Math.round((w - cw) * pos), top: Math.round((h - ch) * pos), width: cw, height: ch };
  }
  function dims(i, o, short) {
    var side = o.turn % 180 !== 0, w = side ? i.h : i.w, h = side ? i.w : i.h, c = cropOf(w, h, o.ratio, o.pos), cw = c ? c.width : w, ch = c ? c.height : h, k = short ? Math.min(1, short / Math.min(cw, ch)) : 1;
    return { crop: c, w: even(cw * k), h: even(ch * k), k: k, part: cw * ch / (w * h) };
  }
  var SHORTS = [1080, 720, 540, 480, 360, 240, 144];
  function enough(w, h, fps) { return w * h * Math.min(fps, 30) * (w * h > 5e5 ? 0.036 : 0.045); }        /* bits a second below which a picture falls apart into blocks */
  function plan(i, o, len) {
    var p = { anew: o.anew, sound: 'none', ab: 0, vb: i.vb, fps: 0, lost: false }, box = o.anew ? 'mp4' : i.box, cuts = o.sound && i.a;
    p.box = box;
    if (cuts) {
      if ((box === 'mp4' && (i.ac === 'aac' || (i.ac === 'mp3' && !o.anew))) || (box === 'webm' && (i.ac === 'opus' || i.ac === 'vorbis'))) { p.sound = 'copy'; p.ab = i.ab; }
      else if (i.aRead) { p.sound = 'anew'; p.ab = i.ch > 1 ? 128e3 : 96e3; }
      else p.lost = true;
    }
    if (!o.anew) { var side = o.turn % 180 !== 0; p.w = side ? i.h : i.w; p.h = side ? i.w : i.h; p.est = (i.vb + p.ab) * len / 8; return p; }
    var d = dims(i, o, o.short), fps = Math.min(i.fps, 60), like = { hevc: 1.5, vp9: 1.4, av1: 1.7 }[i.vc] || 1, px = d.w * d.h;
    /* about as good as it was, but never more bits than the picture can use */
    var vb = clamp(i.vb * like * d.part * Math.pow(d.k, 1.5) * 1.08, px * Math.min(fps, 30) * 0.03, px * Math.min(fps, 30) * (o.short ? 0.085 : 0.22));
    if (o.short) vb = Math.min(vb, Math.max(i.vb * like, 1.5e5));
    if (o.target) {
      var all = o.target * 0.96 * 8 / len - (fps * 16 + 300) * 8;        /* what the file itself needs besides pictures and sound */
      if (p.sound !== 'none') {
        var want = all > 2e6 ? 128e3 : all > 8e5 ? 96e3 : all > 3e5 ? 64e3 : 40e3;
        if (p.sound === 'copy' && p.ab > want * 1.25 && i.aRead) { p.sound = 'anew'; p.ab = want; } else if (p.sound === 'anew') p.ab = Math.min(p.ab, want);
      }
      var left = all - p.ab;
      if (fps > 36) { p.fps = 30; fps = 30; }
      p.auto = !o.short;
      if (!o.short && left < vb) {
        var list = [0].concat(SHORTS), s;
        for (s = 0; s < list.length; s++) { if (list[s] && list[s] >= i.big) continue; d = dims(i, o, list[s]); if (left >= enough(d.w, d.h, fps)) break; }
        px = d.w * d.h;
      }
      p.tooSmall = left < Math.max(3e4, enough(d.w, d.h, fps) * 0.45);
      p.least = Math.ceil((enough(Math.min(d.w, 480), Math.min(d.h, 480), 30) * 0.5 + 40e3 + 6e3) * len / 8 / 0.95 / MB);
      vb = Math.min(left, clamp(vb, 0, px * Math.min(fps, 30) * 0.22));
    }
    p.w = d.w; p.h = d.h; p.crop = d.crop; p.vb = Math.max(2e4, Math.round(vb)); p.est = (p.vb + p.ab) * len / 8; if (o.target) p.est = Math.min(p.est, o.target);
    return p;
  }

  /* ------------------------------------------------------------------ making one file
     job: { segs, plan, turn, target } ; hooks: { signal: { stop }, progress(0..1), again(n) }  ->  { blob, w, h, len, drop } */
  async function make(i, job, hooks) {
    var p = Object.assign({}, job.plan), first = p.anew ? await encoder(p.w, p.h) : 'no-preference', hw = first, read = 'no-preference', soft = 0, vb0 = p.vb;
    if (p.sound === 'anew' && p.box === 'mp4' && !(await canAAC(i, p.ab))) {
      /* Windows writes AAC only with 96 kbit a second and more, some browsers not at all: then the add-on does it. Without internet the next best */
      try { await loadAAC(); } catch (e) { var more = await canAAC(i, 96e3) ? 96e3 : await canAAC(i, 128e3) ? 128e3 : 0; if (!more) throw e; if (job.target) p.vb = Math.max(2e4, p.vb - (more - p.ab)); p.ab = more; vb0 = p.vb; }
    }
    for (var pass = 1; ; pass++) {
      try {
        var r = await once(i, job, p, hw, read, hooks);
        if (!job.target || r.blob.size <= job.target) return r;
        r.drop(); throw E('over', { by: r.blob.size / job.target });
      } catch (e) {
        if (e === CANCEL || hooks.signal.stop) throw CANCEL;
        if (e.code === 'over') {
          if (!p.anew) throw e;        /* a copy cannot be made smaller: the page asks for a new one */
          if (pass > 8) throw E('small');
          /* first with fewer bits; when the encoder cannot go lower with this picture, a smaller picture (its bits follow its area) */
          if (pass === 1 && e.by < 1.6) p.vb = Math.round(p.vb * Math.min(0.88, 0.93 / e.by));
          else { var f = clamp(Math.sqrt(0.8 / e.by), 0.5, 0.86); if (Math.min(p.w, p.h) * f < 96) throw E('small'); p.w = even(p.w * f); p.h = even(p.h * f); p.vb = Math.round(vb0 * Math.pow(0.95, pass)); }
          if (hooks.again) hooks.again(pass + 1); continue;
        }
        if (e.code) throw e;
        if (/quota/i.test(e.name + ' ' + e.message)) { var q = await room(); throw E('storage', { need: p.est, free: q.free }); }
        window.VCUT.last = String(e && e.stack || e);
        /* a phone's own video chip sometimes gives up: once more the other way, then with a smaller picture */
        if (p.anew && soft === 0) { soft = 1; hw = first === 'no-preference' ? 'prefer-software' : 'no-preference'; read = 'prefer-software'; continue; }
        if (p.anew && soft === 1 && Math.min(p.w, p.h) > 720) { soft = 2; hw = first; read = 'no-preference'; var k = 720 / Math.min(p.w, p.h); p.w = even(p.w * k); p.h = even(p.h * k); p.vb = Math.round(p.vb * Math.pow(k, 1.5)); continue; }
        throw E('failed');
      }
    }
  }
  function canAAC(i, bits) { return M.canEncodeAudio('aac', { numberOfChannels: Math.min(2, i.ch), sampleRate: rate(i), quality: new M.Quality({ bitrate: bits }) }).catch(function () { return false; }); }
  function rate(i) { return i.sr === 44100 ? 44100 : 48000; }

  async function once(i, job, p, hw, read, hooks) {
    var total = job.segs.reduce(function (n, s) { return n + s[1] - s[0]; }, 0), bytes = 0, spot = await place(p.est * 1.1 + 3 * MB), S = hooks.signal;
    var out = new M.Output({ format: p.box === 'webm' ? new M.WebMOutputFormat() : new M.Mp4OutputFormat({ fastStart: spot.disk ? false : 'in-memory' }), target: spot.target });
    var count = function (k) { bytes += k.byteLength; }, vs, as = null, its = [], v = null, a = null;
    function check() { if (S.stop) throw CANCEL; }
    try {
      if (p.anew) {
        vs = new M.VideoSampleSource({ codec: 'avc', quality: new M.Quality({ bitrate: p.vb }), keyFrameInterval: 2, hardwareAcceleration: hw, onEncodedPacket: count, onEncoderConfig: told(p.fps || Math.min(i.fps, 120)) });
        out.addVideoTrack(vs);
      } else { vs = new M.EncodedVideoPacketSource(i.vc); out.addVideoTrack(vs, { rotation: (i.rot + job.turn) % 360, flip: await i.v.getFlip() }); }
      if (p.sound === 'copy') as = new M.EncodedAudioPacketSource(i.ac);
      else if (p.sound === 'anew') as = new M.AudioSampleSource({ codec: p.box === 'webm' ? 'opus' : 'aac', quality: new M.Quality({ bitrate: p.ab }), onEncodedPacket: count, transform: { numberOfChannels: Math.min(2, i.ch), sampleRate: rate(i) } });
      if (as) out.addAudioTrack(as);
      await out.start();

      var vMeta = p.anew ? null : { decoderConfig: await i.v.getDecoderConfig() }, aMeta = p.sound === 'copy' ? { decoderConfig: await i.a.getDecoderConfig() } : null, at = 0, lastA = -1;
      for (var n = 0; n < job.segs.length; n++) {
        var from = job.segs[n][0] + i.base, to = job.segs[n][1] + i.base, ctx = { from: from, end: to };
        var vi = p.anew ? fresh(ctx, to) : copied(ctx, to); its.push(vi);
        v = await vi.next(); var ai = as ? (p.sound === 'copy' ? soundCopy(ctx.from, to) : soundFresh(ctx.from, to)) : null; a = ai ? await ai.next() : { done: true }; if (ai) its.push(ai);
        while (!v.done || !a.done) {
          check();
          if (!a.done && (v.done || a.value.t < v.value.t)) {
            if (v.done && a.value.t >= ctx.end - 0.012) { a.value.skip(); break; }
            await a.value.add(at - ctx.from); a = await ai.next();
          } else {
            var t = v.value.t; await v.value.add(at - ctx.from); v = await vi.next();
            var done = clamp((at + t - ctx.from) / total, 0, 1); hooks.progress(done);
            if (job.target && done > 0.02) { var by = bytes / job.target; if (by > 1 || by / done > (done > 0.6 ? 1.12 : done > 0.3 ? 1.3 : done > 0.1 ? 1.9 : 4)) throw E('over', { by: Math.max(by, by / done) }); }
          }
        }
        await vi.return(); if (ai) await ai.return();
        at += ctx.end - ctx.from;
      }
      vs.close(); if (as) as.close();
      check(); await out.finalize(); check();
      var f = await spot.done(); if (!f.size) throw new Error('empty file');
      hooks.progress(1);
      return { blob: new Blob([f], { type: p.box === 'webm' ? 'video/webm' : 'video/mp4' }), w: p.w, h: p.h, len: at, box: p.box, drop: function () { spot.forget(); } };
    } catch (e) {
      [v, a].forEach(function (q) { try { if (q && q.value) q.value.skip(); } catch (x) { /* used already */ } });
      for (var k = 0; k < its.length; k++) try { await its[k].return(); } catch (x) { /* finished already */ }
      try { await out.cancel(); } catch (x) { /* was not running */ }
      await spot.drop(); throw e;
    }

    /* the encoded pictures from the full picture before ctx.from up to the first one that would be shown at `to` or later: a gap-free row that every player can show */
    async function* copied(ctx, to) {
      var key = await i.sink.getKeyPacket(ctx.from + EPS, { verifyKeyPackets: true }) || await i.sink.getFirstKeyPacket({ verifyKeyPackets: true }); if (!key) throw E('codec');
      var t0 = ctx.from = key.timestamp, end = t0;
      for await (var q of i.sink.packets(key)) {
        if (q.timestamp < t0 - EPS) continue;        /* pictures that lean on the part before */
        if (q.timestamp >= to - EPS) break;
        var len = Math.min(q.duration || 1 / i.fps, to - q.timestamp); end = Math.max(end, q.timestamp + len); ctx.end = end;
        yield { t: q.timestamp, skip: function () { }, add: (function (q, len) { return async function (shift) { var m = vMeta; vMeta = null; bytes += q.byteLength; await vs.add(q.clone({ timestamp: q.timestamp + shift, duration: len }), m || undefined); }; })(q, len) };
      }
      ctx.end = end;
    }
    /* every picture shown between ctx.from and `to`; each lasts until the next one, however unevenly they come */
    async function* fresh(ctx, to) {
      var sink = new M.VideoSampleSink(i.v, { hardwareAcceleration: read }), held = null, heldAt = 0, gap = p.fps ? 1 / p.fps : 0, due = -1, last = i.vEnd + i.base;
      function item(s, t, len) { return { t: t, skip: function () { s.close(); }, add: async function (shift) {
        var q = null;
        try {
          s.setTimestamp(t + shift); s.setDuration(Math.max(len, 1e-3));
          /* drawn to fill the new picture, because 1080p as 480p is 853.3 dots wide and would keep a dark line at both sides. Only a video that changes its shape on the way (a recorded window) is fitted in */
          q = await s.transform({ width: p.w, height: p.h, fit: s.displayWidth === i.w && s.displayHeight === i.h ? 'fill' : 'contain', rotate: job.turn, crop: p.crop || undefined });
          await vs.add(q);
        } finally { s.close(); if (q) q.close(); }
      } }; }
      try {
        for await (var s of sink.samples(ctx.from, to)) {
          var t = Math.max(s.timestamp, ctx.from);
          if (t >= to - EPS) { s.close(); break; }
          if (gap) { if (due >= 0 && t < due - gap * 0.3) { s.close(); continue; } due = due < 0 || t > due + gap ? t + gap : due + gap; }
          if (held) { var h = held; held = null; var was = heldAt; held = s; heldAt = t; yield item(h, was, t - was); } else { held = s; heldAt = t; }
        }
        if (held) { var x = held, stop = to <= last + 0.02 ? to : Math.min(to, Math.max(last, heldAt + (x.duration || 1 / i.fps))); held = null; yield item(x, heldAt, stop - heldAt); }
      } finally { if (held) held.close(); }
    }
    async function* soundCopy(from, to) {
      var sink = new M.EncodedPacketSink(i.a), p0 = await sink.getPacket(from) || await sink.getFirstPacket(); if (!p0) return;
      for await (var q of sink.packets(p0)) {
        var mid = q.timestamp + q.duration / 2; if (mid < from) continue; if (mid >= to) break;
        yield { t: q.timestamp, skip: function () { }, add: (function (q) { return async function (shift) { var t = Math.max(0, q.timestamp + shift, lastA + 1e-3), m = aMeta; aMeta = null; lastA = t; bytes += q.byteLength; await as.add(q.clone({ timestamp: t }), m || undefined); }; })(q) };
      }
    }
    async function* soundFresh(from, to) {
      var sink = new M.AudioSampleSink(i.a);
      for await (var s of sink.samples(from, to)) {
        var sr = s.sampleRate, a = Math.max(0, Math.round((from - s.timestamp) * sr)), b = Math.min(s.numberOfFrames, Math.round((to - s.timestamp) * sr)), t = s.timestamp + a / sr;
        if (b - a < 1) { s.close(); continue; }
        var x = s; if (a > 0 || b < s.numberOfFrames) { x = s.trim(a, b); s.close(); }
        yield { t: t, skip: (function (x) { return function () { x.close(); }; })(x), add: (function (x, t) { return async function (shift) { try { x.setTimestamp(Math.max(0, t + shift)); await as.add(x); } finally { x.close(); } }; })(x, t) };
      }
    }
  }

  /* ------------------------------------------------------------------ single pictures */
  async function frameAt(i, t, opt) { var s = new M.CanvasSink(i.v, opt || {}), w = await s.getCanvas(clamp(t, 0, i.vEnd - 1e-3) + i.base) || await s.getCanvas(await i.v.getFirstTimestamp()); return w && w.canvas; }
  /* small pictures for the strip: the full pictures nearest to n moments, so that not much has to be decoded */
  async function strip(i, n, h, draw, alive) {
    var sink = new M.CanvasSink(i.v, { height: h, poolSize: 1 }), at = [];
    for (var j = 0; j < n; j++) at.push(await keyBefore(i, (j + 0.5) / n * i.dur) + i.base);
    var k = 0; for await (var w of sink.canvasesAtTimestamps(at)) { if (!alive()) break; if (w) draw(k, w.canvas); k++; }
  }

  /* ------------------------------------------------------------------ a small video of our own to try the tool with: a kite over the hills, 12 seconds */
  async function sample() {
    await load(); if (!(await writable(640, 360, 0))) throw E('codec');
    var W = 640, H = 360, FPS = 24, LEN = 12, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
    var out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() }), vs = new M.CanvasSource(c, { codec: 'avc', quality: new M.Quality({ bitrate: 9e5 }), keyFrameInterval: 2, hardwareAcceleration: await encoder(W, H), onEncoderConfig: told(FPS) }), as = null;
    out.addVideoTrack(vs);
    if (await M.canEncodeAudio('aac', { numberOfChannels: 1, sampleRate: 44100, quality: new M.Quality({ bitrate: 96e3 }) }).catch(function () { return false; })) { as = new M.AudioSampleSource({ codec: 'aac', quality: new M.Quality({ bitrate: 96e3 }) }); out.addAudioTrack(as); }
    await out.start();
    var SR = 44100, NOTE = [262, 330, 392, 523, 392, 330, 294, 349, 440, 587, 440, 349];
    for (var s = 0; s < LEN; s++) {
      if (as) { var d = new Float32Array(SR); for (var n = 0; n < SR; n++) { var q = n / SR; d[n] = 0.22 * Math.exp(-2.4 * q) * Math.min(1, q * 80) * (Math.sin(6.28319 * NOTE[s] * q) + 0.3 * Math.sin(12.56637 * NOTE[s] * q)); } var smp = new M.AudioSample({ data: d, format: 'f32', numberOfChannels: 1, sampleRate: SR, timestamp: s }); await as.add(smp); smp.close(); }
      for (var f = 0; f < FPS; f++) { paint(s + f / FPS); await vs.add(s + f / FPS, 1 / FPS); }
    }
    vs.close(); if (as) as.close(); await out.finalize();
    return new File([out.target.buffer], 'kite.mp4', { type: 'video/mp4' });
    function hill(y, amp, col, k) { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (var j = 0; j <= 32; j++) x.lineTo(j * 20, y + Math.sin(j * k + y) * amp); x.lineTo(W, H); x.fill(); }
    function paint(t) {
      var g = x.createLinearGradient(0, 0, 0, H), u = t / LEN; g.addColorStop(0, 'hsl(' + (205 + 18 * u) + ' 78% ' + (58 - 14 * u) + '%)'); g.addColorStop(1, 'hsl(' + (40 - 12 * u) + ' 92% ' + (86 - 8 * u) + '%)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(110 + 24 * t, 70 + 9 * t, 30, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.85)'; [[60, 60, 1], [330, 100, 0.8], [560, 48, 1.1]].forEach(function (o) { var X = (o[0] + t * 14) % (W + 120) - 60; [[0, 0, 20], [22, -9, 18], [44, 0, 20], [22, 6, 20]].forEach(function (b) { x.beginPath(); x.arc(X + b[0] * o[2], o[1] + b[1] * o[2], b[2] * o[2], 0, 7); x.fill(); }); });
      hill(280, 16, '#5aa860', 0.33); hill(318, 12, '#3c8047', 0.27);
      var kx = 330 + 150 * Math.sin(t * 0.9), ky = 150 + 60 * Math.sin(t * 1.7 + 1), r = 0.35 * Math.sin(t * 1.3);
      x.strokeStyle = 'rgba(40,40,40,.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(kx, ky + 46); x.quadraticCurveTo(kx - 40, 280, 300, H); x.stroke();
      x.save(); x.translate(kx, ky); x.rotate(r); [['#ff5a5f', 1], ['#ff9a1f', -1]].forEach(function (o) { x.fillStyle = o[0]; x.beginPath(); x.moveTo(0, -50); x.lineTo(36 * o[1], 0); x.lineTo(0, 50); x.fill(); }); x.strokeStyle = '#2f80ed'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 50); for (var k = 1; k < 9; k++) x.lineTo(8 * Math.sin(k + t * 7), 50 + k * 9); x.stroke(); x.restore();
    }
  }

  window.VCUT = { E: E, CANCEL: CANCEL, MB: MB, load: load, open: open, close: close, keyBefore: keyBefore, keyAfter: keyAfter, layout: layout, chunks: chunks, plan: plan, cropOf: cropOf, make: make, frameAt: frameAt, strip: strip, sample: sample, room: room, small: small, last: '', test: {}, get lib() { return M; } };
})();
