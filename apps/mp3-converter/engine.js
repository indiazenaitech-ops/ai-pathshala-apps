/* MP3 Converter: everything that touches the sound itself. No page, no texts: app.js does those.

   Reading and writing the files is done by Mediabunny 1.66.8 (MPL-2.0, https://mediabunny.dev), loaded unchanged from jsDelivr when files are chosen, the same version
   as in the Video Cutter. MP3 is written by its add-on of the same version, which holds LAME 3.100 (LGPL, https://lame.sourceforge.io). The sound is decoded by the
   browser (WebCodecs, or decodeAudioData where that is missing). No file ever leaves the device: only the libraries are fetched.

   One result is made in a chain that holds only a moment of sound at a time, so that three hours need no more memory than three minutes:
     pcm()    decoded sound between two times, gaps filled with silence, as Float32 per channel
     steady() the same for damaged files: what cannot be decoded in the middle becomes silence, and the rest goes on
     mixer()  surround and stereo to one or two channels
     level()  measured first (ITU-R BS.1770), then made louder or quieter, and held below -1 dB by a limiter
     rates()  another sample rate, when the new file cannot hold the old one
     encoder  MP3, M4A or WAV, written straight to the device's own private storage
   Times always count from the first moment of the file (info.base is what the file itself adds to them). */
(function () {
  'use strict';
  var VER = '1.66.8', NPM = 'https://cdn.jsdelivr.net/npm/';
  var LIB = NPM + 'mediabunny@' + VER + '/dist/bundles/mediabunny.min.mjs';
  /* both add-ons wait for a global "Mediabunny" */
  var MP3 = NPM + '@mediabunny/mp3-encoder@' + VER + '/dist/bundles/mediabunny-mp3-encoder.min.js';
  var AAC = NPM + '@mediabunny/aac-encoder@' + VER + '/dist/bundles/mediabunny-aac-encoder.min.js';        /* only for browsers that cannot write AAC sound themselves */
  var MB = 1e6, CANCEL = { code: 'cancel' }, CEIL = 0.891;        /* -1 dB */
  var TARGET = -16, BOOST = 30;        /* loudness every file gets, in LUFS, and the most that is added to a quiet one, in dB */
  function E(code, more) { var e = new Error(code); e.code = code; if (more) for (var k in more) e[k] = more[k]; return e; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ------------------------------------------------------------------ the libraries */
  var M = null, loading = null, tries = 0, adds = {};
  function load() {
    if (M) return Promise.resolve(M);
    if (loading) return loading;
    var imp;
    try { imp = new Function('u', 'return import(u)'); } catch (e) { return Promise.reject(E('old')); }
    if (typeof BigInt64Array === 'undefined' || typeof WritableStream === 'undefined') return Promise.reject(E('old'));
    /* a browser remembers a failed import() for that exact address: another try asks for a new one */
    var url = LIB + (tries++ ? '?try=' + tries : '');
    loading = Promise.resolve().then(function () { return imp(url); }).then(function (m) { M = window.Mediabunny = m; return m; }, function (e) {
      loading = null; throw E(e && e.name === 'SyntaxError' ? 'old' : 'offline');
    });
    return loading;
  }
  function addOn(url, start) {
    if (adds[url]) return adds[url];
    return (adds[url] = load().then(function () { return new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = url; s.crossOrigin = 'anonymous';
      s.onload = function () { try { start(); ok(); } catch (e) { no(E('failed')); } };
      s.onerror = function () { s.remove(); no(E('offline')); };
      document.head.appendChild(s);
    }); }).catch(function (e) { delete adds[url]; throw e; }));
  }
  function loadMp3() { return addOn(MP3, function () { window.MediabunnyMp3Encoder.registerMp3Encoder(); }); }
  function loadAac() { return addOn(AAC, function () { window.MediabunnyAacEncoder.registerAacEncoder(); }); }

  /* ------------------------------------------------------------------ this device */
  var phone = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  function memLimit() { var m = navigator.deviceMemory || (phone ? 3 : 8); return (m <= 2 ? 150 : m <= 4 ? 300 : 700) * MB; }
  /* finished files lie in the browser's own private folder on the device, not in memory; each open page has a folder of its own, and folders of pages that are gone are emptied */
  var ME = 'mp3c-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), root = null, asked = null, seq = 0, inMem = 0;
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
        for await (var n of top.keys()) if (/^mp3c-/.test(n) && n !== ME && held.indexOf(n) < 0) top.removeEntry(n, { recursive: true }).catch(function () { });
      }
      root = dir;
    } catch (e) { root = null; }
    return root;
  }
  async function room() {
    if (V.test.free !== undefined) return { disk: true, free: V.test.free, max: V.test.free };
    var dir = V.test.noDisk ? null : await folder(), free = 0, mem = Math.max(20 * MB, memLimit() - inMem);
    if (dir) try { var q = await navigator.storage.estimate(); free = Math.max(0, (q.quota || 0) - (q.usage || 0)); } catch (e) { free = 0; }
    return { disk: !!dir && free > mem, free: dir ? free : 0, max: Math.max(mem, dir ? free * 0.95 : 0) };
  }
  async function place(need) {
    var r = await room();
    if (need > r.max) throw E(r.free ? 'storage' : 'big', { need: need, free: r.free, max: r.max });
    if (r.disk) {
      var name = (++seq) + '.tmp', h = await root.getFileHandle(name, { create: true }), w = await h.createWritable();
      return {
        disk: true, target: new M.StreamTarget(w, { chunked: true, chunkSize: 1024 * 1024 }),
        done: function () { return h.getFile(); },
        drop: async function () { try { await w.abort(); } catch (e) { /* closed already */ } try { await root.removeEntry(name); } catch (e) { /* gone already */ } },
        forget: function () { root.removeEntry(name).catch(function () { }); }
      };
    }
    var t = new M.BufferTarget(), size = 0;
    return { disk: false, target: t, done: async function () { size = t.buffer.byteLength; inMem += size; return new Blob([t.buffer]); }, drop: async function () { }, forget: function () { inMem -= size; size = 0; } };
  }

  /* ------------------------------------------------------------------ opening a file */
  /* everything the library reads, except HLS lists: such a file would make it fetch sound from the web, and this tool takes nothing from there */
  function source(file) { return new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS.filter(function (f) { return f !== M.HLS; }) }); }
  function locked(id) { return typeof id === 'string' && /^(drms|enca|aavd|p608)$/i.test(id); }
  function kindName(c, id) { return ({ ac3: 'AC-3', eac3: 'E-AC-3', dts: 'DTS', truehd: 'TrueHD', aac: 'AAC', mp3: 'MP3', opus: 'Opus', vorbis: 'Vorbis', flac: 'FLAC' })[c] || (typeof id === 'string' && /^[\x20-\x7e]{2,16}$/.test(id) ? id.trim().toUpperCase().replace(/^SAMR$/, 'AMR').replace(/^SAWB$/, 'AMR-WB') : '') || '?'; }
  /* what the page needs to know about a file; which = number of the sound track, or -1 for the main one */
  async function open(file, which) {
    await load(); if (!file.size) throw E('unreadable');
    var input = source(file), i = { name: file.name || 'sound', size: file.size, tracks: [], tags: {}, whole: false };
    try {
      var all = null;
      try { if (await input.canRead()) all = await input.getAudioTracks(); } catch (e) { all = null; }
      if (!all) return await openPlain(file, i);
      i.video = (await input.getVideoTracks()).length > 0;
      if (!all.length) throw E(i.video ? 'nosound' : 'unreadable');
      var main = await input.getPrimaryAudioTrack();
      for (var n = 0; n < all.length; n++) i.tracks.push({ lang: await all[n].getLanguageCode().catch(function () { return ''; }), name: await all[n].getName().catch(function () { return ''; }) });
      i.track = which >= 0 && all[which] ? which : Math.max(0, all.indexOf(main));
      var a = all[i.track], id = await a.getInternalCodecId().catch(function () { return ''; });
      if (locked(id)) throw E('locked');
      i.codec = await a.getCodec(); if (!i.codec) throw E('codec', { kind: kindName('', id) });
      i.ch = await a.getNumberOfChannels(); i.sr = await a.getSampleRate();
      var first = await input.getFirstTimestamp(); i.base = first > 0.5 ? first : 0;
      i.dur = await a.computeDuration() - i.base; if (!(i.dur > 0) || !isFinite(i.dur)) throw E('empty');
      /* a video that was not copied to its end: its list of contents promises more than there is (only here does that length belong to the sound alone) */
      try { if (/^(MP4|QuickTime)/.test((await input.getFormat()).name)) i.torn = await a.getDurationFromMetadata() - i.base > i.dur * 1.02 + 1; } catch (e) { i.torn = false; }
      var st = await a.computePacketStats(150).catch(function (e) { if (/ncrypt/.test(e && e.message)) throw E('locked'); return null; });
      i.ab = st && st.averageBitrate > 0 ? st.averageBitrate : 0;
      i.whole = V.test.noDecode || !(await a.canDecode().catch(function () { return false; }));
      if (i.whole && (/^(pcm|ulaw|alaw)/.test(i.codec) || i.codec === 'dts' || i.codec === 'truehd')) throw E('codec', { kind: kindName(i.codec) });
      /* a browser without WebCodecs: only by trying is it known whether its own player reads this kind of sound */
      if (i.whole) await decodeWhole(input, a, i, file);
      try { var g = await input.getMetadataTags(); i.tags = { title: String(g.title || '').trim(), artist: String(g.artist || '').trim() }; } catch (e) { i.tags = {}; }
      return i;
    } catch (e) { if (e.code) throw e; V.last = String(e && e.stack || e); throw E(/ncrypt/.test(e && e.message) ? 'locked' : 'unreadable'); }
    finally { input.dispose(); }
  }
  /* a kind of file the library does not know: perhaps the browser's own player does (AIFF and CAF in Safari) */
  async function openPlain(file, i) {
    if (file.size > memLimit() / 4) throw E('unreadable');
    var b; try { b = await context(44100).decodeAudioData(await file.arrayBuffer()); } catch (e) { throw E('unreadable'); }
    i.plain = i.whole = true; i.track = 0; i.tracks = [{}]; i.codec = '?'; i.ch = b.numberOfChannels; i.sr = b.sampleRate; i.base = 0; i.dur = b.duration; i.ab = i.size * 8 / i.dur; return i;
  }
  function context(sr) { try { return new OfflineAudioContext(2, 1, sr); } catch (e) { return new OfflineAudioContext(2, 1, 44100); } }
  /* all of the sound at once, by the browser's own player: the sound is first taken out of the video, that needs far less memory */
  async function decodeWhole(input, a, i, file) {
    var most = memLimit() * 0.8; if (i.dur * i.ch * i.sr * 4 > most) throw E('long', { max: most / (i.ch * i.sr * 4) });
    var F = { aac: M.Mp4OutputFormat, ac3: M.Mp4OutputFormat, eac3: M.Mp4OutputFormat, mp3: M.Mp3OutputFormat, opus: M.OggOutputFormat, vorbis: M.OggOutputFormat, flac: M.FlacOutputFormat }[i.codec], b = null;
    if (F) try {
      var out = new M.Output({ format: new F(), target: new M.BufferTarget() }), s = new M.EncodedAudioPacketSource(i.codec); out.addAudioTrack(s); await out.start();
      await copyPackets(a, s, i.base, 1e9, null); s.close(); await out.finalize(); b = await context(i.sr).decodeAudioData(out.target.buffer);
    } catch (e) { b = null; }
    if (!b && file.size < most / 2) try { b = await context(i.sr).decodeAudioData(await file.arrayBuffer()); } catch (e) { b = null; }
    if (!b) throw E('codec', { kind: kindName(i.codec) });
    return b;
  }
  async function copyPackets(a, s, base, to, step) {
    var meta = { decoderConfig: await a.getDecoderConfig() }, end = 0;
    for await (var q of new M.EncodedPacketSink(a).packets()) {
      var t = q.timestamp - base; if (t >= to) break;
      await s.add(q.clone({ timestamp: t }), meta || undefined); meta = null; end = Math.max(end, t + q.duration);
      if (step) await step(t);
    }
    return end;        /* where the last piece ends */
  }

  /* ------------------------------------------------------------------ what the new file will be
     o: { from, to, fmt: 'mp3' | 'm4a' | 'wav', kbps, mono, loud } */
  function plan(i, o) {
    var p = { ch: o.mono ? 1 : Math.min(2, i.ch), kbps: o.kbps, copy: false }, len = Math.max(0, o.to - o.from), all = o.from < 0.02 && o.to > i.dur - 0.02;
    if (o.fmt === 'wav') { p.est = len * i.sr * p.ch * 2 + 200; return p; }
    if (o.fmt === 'm4a') p.kbps = Math.min(p.kbps, p.ch === 1 ? 192 : 320);
    /* the sound is of this kind already and not finer than what is asked for: taken over as it is, without any loss */
    p.copy = all && !o.loud && !i.plain && i.ch === p.ch && i.ab > 0 && i.ab <= p.kbps * 1060 && i.codec === (o.fmt === 'mp3' ? 'mp3' : 'aac');
    p.est = (p.copy ? i.ab : p.kbps * 1000) * len / 8 + 2500; return p;
  }
  /* The rate of the new file. MP3: only the three rates of MPEG-1, which every player and car radio knows. M4A: the two that every encoder has. WAV: as it is. */
  function rateFor(fmt, sr) {
    if (fmt === 'wav') return sr;
    if (sr === 48000 || sr === 44100 || (sr === 32000 && fmt === 'mp3')) return sr;
    if (sr % 11025 === 0) return 44100;
    return fmt === 'mp3' && (sr === 8000 || sr === 16000) ? 32000 : 48000;
  }

  /* ------------------------------------------------------------------ making one file
     job: { from, to, fmt, kbps, mono, loud, title, artist } ; hooks: { signal: { stop }, progress(0..1) }  ->  { blob, len, copy, cut (seconds that could be read of a damaged file, or 0), gap (seconds in the middle that became silence), drop } */
  async function make(file, i, job, hooks) {
    var S = hooks.signal, p = plan(i, job), spot = null, out = null, input = null, it = null;
    function check() { if (S.stop) throw CANCEL; }
    await load(); if (!p.copy) { if (job.fmt === 'mp3') await loadMp3(); }
    var tick = breather(check);
    try {
      spot = await place(p.est * 1.03 + 0.2 * MB); check();
      var a = null, tags = {};
      if (!i.plain) { input = source(file); a = (await input.getAudioTracks())[i.track]; try { tags = await input.getMetadataTags(); } catch (e) { tags = {}; } }
      out = new M.Output({ format: format(job, spot, p), target: spot.target }); out.setMetadataTags(tagsOf(tags, job));
      var len = 0, cut = 0, lost = { gap: 0 };
      if (p.copy) {
        var cs = new M.EncodedAudioPacketSource(i.codec); out.addAudioTrack(cs); await out.start();
        len = await copyPackets(a, cs, i.base, 1e9, function (t) { hooks.progress(clamp(t / i.dur, 0, 1)); return tick(); }); if (!len) throw E('broken');
        cs.close(); if (i.torn || len < i.dur - 1) cut = len;
      } else {
        var buffer = i.whole ? (i.plain ? await context(i.sr).decodeAudioData(await file.arrayBuffer()) : await decodeWhole(input, a, i, file)) : null, total = job.to - job.from, p0 = 0;
        var play = function () { return buffer ? fromBuffer(buffer, job.from, job.to) : steady(a, job.from + i.base, job.to + i.base, lost); }, gain = 1, mix = null;
        if (job.loud) {
          /* listen to all of it; with `by` the way it will sound when it is made that much louder */
          var listen = async function (by, a0, a1) {
            var meter = null, l = null, top = 0; it = play(); mix = null;
            for (;;) {
              var q = await next(it); if (q.done || q.bad) break; mix = mix || mixer(job.mono); var m = mix(q.value.d); if (!meter) { meter = Meter(q.value.sr, m.length); if (by) l = Limiter(m.length, q.value.sr, by); }
              if (meter.sr === q.value.sr) { if (l) m = l.push(m); else top = Math.max(top, highest(m)); meter.add(m); } hooks.progress(a0 + clamp(q.value.t / total, 0, 1) * (a1 - a0)); await tick();
            }
            await it.return(); it = null; p0 = a1; return { lufs: meter ? meter.read() : TARGET, top: top };
          };
          var h1 = await listen(0, 0, 0.35), most = Math.pow(10, BOOST / 20); gain = Math.min(most, Math.pow(10, (TARGET - h1.lufs) / 20));
          /* claps and knocks count as loud, but they are held down in the end: what is left would be too quiet. So listen again to what comes out */
          if (h1.top * gain > CEIL * 1.5) { var h2 = await listen(gain, 0.35, 0.6); gain = Math.min(most, gain * Math.pow(10, clamp(TARGET - h2.lufs, 0, 8) / 20)); }
        }
        var src = null, sr0 = 0, rate = 0, lim = null, res = null, hold = null, frames = 0, sent = 0, at = 0, chans = 0;
        lost.gap = 0; it = play(); mix = null;
        /* the encoder gets half seconds, not the blinks a decoder gives out: far fewer messages between the workers */
        var give = async function (d, last) {
          if (d && d[0].length) { if (!hold) hold = Block(chans, Math.ceil(rate / 2)); var from = 0, n = d[0].length; while (from < n) { from += hold.fill(d, from); if (hold.full()) await flush(); } }
          if (last && hold && hold.n) await flush();
        };
        var flush = async function () {
          var s = new M.AudioSample({ data: hold.take(), format: 'f32-planar', numberOfChannels: chans, sampleRate: rate, timestamp: sent / rate }); sent += s.numberOfFrames;
          try { await src.add(s); } finally { s.close(); }
        };
        for (;;) {
          var r = await next(it);
          if (r.bad && at < 1) throw E('broken');
          if (r.bad || r.done) { if (at && (r.bad || at < total - 1)) cut = job.from + at; break; }        /* a file that was not copied to its end just stops: its list of contents promises more */
          var x = r.value; mix = mix || mixer(job.mono); var d = mix(x.d);
          if (!src) {
            chans = d.length; rate = rateFor(job.fmt, x.sr); src = await sink(job.fmt, p.kbps, chans, rate); out.addAudioTrack(src); await out.start();
            if (job.loud || mix.wide()) lim = Limiter(chans, x.sr, gain);
          }
          if (x.sr !== sr0) { if (res) await give(res.end()); sr0 = x.sr; res = sr0 === rate ? null : Resampler(sr0, rate, chans); }        /* some broadcasts change their rate on the way */
          frames += d[0].length; at = x.t + d[0].length / x.sr;
          if (lim) d = lim.push(d); if (res) d = res.push(d);
          await give(d); hooks.progress(p0 + clamp(at / total, 0, 1) * (1 - p0)); await tick();
        }
        await it.return(); it = null;
        if (!src || !frames) throw E(total > 1 ? 'broken' : 'empty');
        if (lim) { var tail = lim.end(); await give(res ? res.push(tail) : tail); }
        if (res) await give(res.end());
        await give(null, true); src.close(); len = sent / rate; if (!cut && i.torn && job.to > i.dur - 0.1) cut = i.dur;
      }
      check(); await out.finalize(); out = null; check();
      var f = await spot.done(); if (!f.size) throw new Error('empty file');
      hooks.progress(1);
      return { blob: new Blob([f], { type: TYPE[job.fmt] }), len: len, copy: p.copy, cut: cut, gap: lost.gap, drop: spot.forget };
    } catch (e) {
      if (it) try { await it.return(); } catch (x) { /* finished already */ }
      if (out) try { await out.cancel(); } catch (x) { /* was not running */ }
      if (spot) await spot.drop();
      if (e === CANCEL || S.stop) throw CANCEL; if (e.code && typeof e.code === 'string') throw e;
      V.last = String(e && e.stack || e);
      if (/quota/i.test(e.name + ' ' + e.message)) { var z = await room(); throw E('storage', { need: p.est, free: z.free }); }
      throw E(/ncrypt/.test(e && e.message) ? 'locked' : 'failed');
    } finally { if (input) input.dispose(); }
  }
  var TYPE = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav' };
  function latin(s) { return /^[\x20-\xff]*$/.test(s || ''); }
  function format(job, spot, p) {
    if (job.fmt === 'mp3') return new M.Mp3OutputFormat();
    if (job.fmt === 'm4a') return new M.Mp4OutputFormat({ fastStart: spot.disk ? false : 'in-memory' });
    return new M.WavOutputFormat({ large: p.est > 4e9, metadataFormat: latin(job.title) && latin(job.artist) ? 'info' : 'id3' });        /* the older kind of label in a WAV file knows only Latin letters */
  }
  async function sink(fmt, kbps, ch, sr) {
    if (fmt === 'wav') return new M.AudioSampleSource({ codec: 'pcm-s16' });
    var q = new M.Quality({ bitrate: kbps * 1000 });
    if (fmt === 'm4a' && !(await M.canEncodeAudio('aac', { numberOfChannels: ch, sampleRate: sr, quality: q }).catch(function () { return false; }))) await loadAac();
    return new M.AudioSampleSource({ codec: fmt === 'mp3' ? 'mp3' : 'aac', quality: q });
  }
  /* what the old file said about the song stays with it; title and artist as the person wrote them */
  function tagsOf(old, job) {
    var t = {}; ['album', 'albumArtist', 'genre', 'comment'].forEach(function (k) { if (typeof old[k] === 'string' && old[k]) t[k] = old[k].slice(0, 2000); });
    ['trackNumber', 'tracksTotal'].forEach(function (k) { if (old[k] > 0 && old[k] < 1e4 && old[k] % 1 === 0) t[k] = old[k]; }); if (!t.trackNumber) delete t.tracksTotal;
    if (old.date instanceof Date && !isNaN(old.date)) t.date = old.date;
    var pic = (old.images || []).filter(function (x) { return x.data && x.data.length < 3e6 && /^image\//.test(x.mimeType); }); if (pic.length) t.images = pic.slice(0, 1);
    if (job.title) t.title = job.title; if (job.artist) t.artist = job.artist; return t;
  }
  /* the page stays alive while the work runs: every 30 ms the browser gets a moment. No timer: browsers slow those down in a page that is out of sight */
  function breather(check) {
    var last = performance.now(), ch = new MessageChannel(), go = null; ch.port1.onmessage = function () { var g = go; go = null; if (g) g(); };
    return function () { check(); if (performance.now() - last < 30) return; return new Promise(function (ok) { go = function () { last = performance.now(); ok(); }; ch.port2.postMessage(0); }); };
  }
  async function next(it) {
    try { return await it.next(); } catch (e) { V.last = String(e && e.stack || e); if (/ncrypt/.test(e && e.message)) throw E('locked'); return { bad: true }; }
  }

  /* ------------------------------------------------------------------ the decoded sound from `from` to `to`: { d: [Float32Array per channel], sr, t (seconds since from) } */
  async function* pcm(a, from, to) {
    var sink = new M.AudioSampleSink(a), at = from;
    for await (var s of sink.samples(from, to)) {
      var sr = s.sampleRate, n = s.numberOfFrames, ch = s.numberOfChannels, t = s.timestamp, d = [];
      for (var c = 0; c < ch; c++) { var b = new Float32Array(n); s.copyTo(b, { planeIndex: c, format: 'f32-planar' }); d.push(b); }
      s.close();
      /* a gap in the recording, or sound that begins later than the picture, becomes silence, so that every moment stays where it was */
      if (t - at > 0.02) { var left = Math.round((Math.min(t, to) - at) * sr); while (left > 0) { var z = Math.min(left, sr); yield { d: d.map(function () { return new Float32Array(z); }), sr: sr, t: at - from }; left -= z; at += z / sr; } }
      var skip = t < from || at - t > 0.02 ? Math.max(0, Math.round((at - t) * sr)) : 0, end = Math.min(n, Math.round((to - t) * sr));
      if (end - skip < 1) continue;
      if (skip || end < n) d = d.map(function (b) { return b.subarray(skip, end); });
      yield { d: d, sr: sr, t: at - from }; at = t + end / sr;        /* follows the clock of the file: only a jump is a gap, never a slow drift */
    }
  }
  /* A decoder gives up at the first piece it cannot read. An old recording with one bad spot must not end there: another decoder starts a little later, each time twice as far away,
     and the time between becomes silence. When nothing more can be read until the end, the first error counts: the file is cut there. */
  async function* steady(a, from, to, lost) {
    var end = from, at = from, step = 0.05, first = null, gaps = 0, some = false;
    for (;;) {
      try {
        for await (var x of pcm(a, at, to)) {
          if (first) {
            var hole = at + x.t - end; first = null; step = 0.05; gaps++; lost.gap += hole;
            for (var n = Math.round(hole * x.sr), done = 0; done < n; done += z) { var z = Math.min(n - done, x.sr), d = []; for (var c = 0; c < x.d.length; c++) d.push(new Float32Array(z)); yield { d: d, sr: x.sr, t: end - from + done / x.sr }; }
          }
          end = at + x.t + x.d[0].length / x.sr; some = true; yield { d: x.d, sr: x.sr, t: at - from + x.t };
        }
        if (first) throw first; return;
      } catch (e) {
        if (/ncrypt/.test(e && e.message) || e === first) throw e;
        first = first || e; at = Math.max(at, end) + step; step *= 2; if (!some && at - from > 2 || at > to - 0.05 || gaps > 200) throw first;
      }
    }
  }
  async function* fromBuffer(b, from, to) {
    var sr = b.sampleRate, k = Math.round(from * sr), end = Math.min(b.length, Math.round(to * sr));
    for (var n = k; n < end; n += sr) { var d = []; for (var c = 0; c < b.numberOfChannels; c++) d.push(b.getChannelData(c).slice(n, Math.min(end, n + sr))); yield { d: d, sr: sr, t: (n - k) / sr }; }
  }

  /* ------------------------------------------------------------------ channels: front and centre in full, the ones at the back a little softer, the bass box left out (as ITU-R BS.775 mixes down) */
  var H = Math.SQRT1_2, DOWN = { 3: [[1, 0], [0, 1], [H, H]], 4: [[1, 0], [0, 1], [H, 0], [0, H]], 5: [[1, 0], [0, 1], [H, H], [H, 0], [0, H]], 6: [[1, 0], [0, 1], [H, H], [0, 0], [H, 0], [0, H]], 7: [[1, 0], [0, 1], [H, H], [0, 0], [H / 2, H / 2], [H, 0], [0, H]], 8: [[1, 0], [0, 1], [H, H], [0, 0], [H, 0], [0, H], [H, 0], [0, H]] };
  function mixer(mono) {
    var out = 0, wide = false;
    function f(d) {
      var ch = d.length, n = d[0].length; if (!out) out = mono ? 1 : Math.min(2, ch);
      if (ch > 2) {
        wide = true; var w = DOWN[ch] || DOWN[8], l = new Float32Array(n), r = new Float32Array(n);
        for (var c = 0; c < ch && c < 8; c++) { var a = w[c][0], b = w[c][1], x = d[c]; if (a || b) for (var j = 0; j < n; j++) { l[j] += x[j] * a; r[j] += x[j] * b; } }
        d = [l, r];
      }
      if (out === 1 && d.length === 2) { var m = new Float32Array(n), p = d[0], q = d[1]; for (var k = 0; k < n; k++) m[k] = 0.5 * (p[k] + q[k]); return [m]; }
      return out === 2 && d.length === 1 ? [d[0], d[0]] : d;        /* one channel for a while in a file with two */
    }
    f.wide = function () { return wide; }; return f;
  }

  /* ------------------------------------------------------------------ loudness as people hear it, ITU-R BS.1770: two filters, blocks of 0.4 s, silence and quiet pauses do not count.
     The filters are written for any sample rate; at 48,000 they are those of the standard. One channel comes out of both loudspeakers, so it counts twice. */
  function highest(d) { var top = 0; for (var c = 0; c < d.length; c++) for (var j = 0, x = d[c]; j < x.length; j++) { var v = x[j] < 0 ? -x[j] : x[j]; if (v > top) top = v; } return top; }
  function Meter(sr, ch) {
    var k = Math.tan(Math.PI * 1681.974450955533 / sr), G = Math.pow(10, 3.999843853973347 / 20), g = Math.pow(G, 0.4996667741545416), q = k / 0.7071752369554196, n = 1 + q + k * k;
    var b0 = (G + g * q + k * k) / n, b1 = 2 * (k * k - G) / n, b2 = (G - g * q + k * k) / n, a1 = 2 * (k * k - 1) / n, a2 = (1 - q + k * k) / n;
    k = Math.tan(Math.PI * 38.13547087602444 / sr); q = k / 0.5003270373238773; n = 1 + q + k * k; var c1 = 2 * (k * k - 1) / n, c2 = (1 - q + k * k) / n;
    var hop = Math.round(sr / 10), left = hop, sum = 0, hops = [], st = []; for (var c = 0; c < ch; c++) st.push(new Float64Array(4));
    return {
      sr: sr,
      add: function (d) {
        var len = d[0].length, pos = 0;
        while (pos < len) {
          var e = Math.min(len, pos + left);
          for (var c = 0; c < ch; c++) {
            var x = d[c], z = st[c], u1 = z[0], u2 = z[1], v1 = z[2], v2 = z[3], s = 0;
            for (var j = pos; j < e; j++) { var i = x[j], w = b0 * i + u1; u1 = b1 * i - a1 * w + u2; u2 = b2 * i - a2 * w; var y = w + v1; v1 = -2 * w - c1 * y + v2; v2 = w - c2 * y; s += y * y; }
            z[0] = Math.abs(u1) < 1e-20 ? 0 : u1; z[1] = Math.abs(u2) < 1e-20 ? 0 : u2; z[2] = Math.abs(v1) < 1e-20 ? 0 : v1; z[3] = Math.abs(v2) < 1e-20 ? 0 : v2; sum += s;
          }
          left -= e - pos; pos = e; if (!left) { hops.push(sum / hop * (ch === 1 ? 2 : 1)); sum = 0; left = hop; }
        }
      },
      read: function () {
        var h = hops.slice(); if (h.length < 4) { var used = hop - left, m = h.reduce(function (p, q) { return p + q * hop; }, 0) + sum * (ch === 1 ? 2 : 1), t = h.length * hop + used; if (!t) return TARGET; h = [m / t, m / t, m / t, m / t]; }
        var e = []; for (var j = 3; j < h.length; j++) e.push((h[j] + h[j - 1] + h[j - 2] + h[j - 3]) / 4);
        function lufs(x) { return -0.691 + 10 * Math.log10(x); } function mean(l) { return l.reduce(function (p, q) { return p + q; }, 0) / l.length; }
        e = e.filter(function (x) { return x > 0 && lufs(x) > -70; }); if (!e.length) return TARGET;        /* nothing but silence: leave it */
        var gate = lufs(mean(e)) - 10; e = e.filter(function (x) { return lufs(x) > gate; }); return lufs(mean(e));
      }
    };
  }

  /* ------------------------------------------------------------------ louder or quieter, and never above the ceiling: 5 ms before a peak the volume goes down gently and comes back within about 0.2 s.
     need = what a sample allows, low = the smallest need of the next N samples, soft = low with a slow way back, and the volume is the mean of the last N of those: it can never be above need. */
  function Limiter(ch, sr, gain) {
    var N = Math.max(8, Math.round(sr * 0.005)), back = 1 - Math.exp(-1 / (sr * 0.06)), x = [], soft = new Float64Array(N).fill(1), sum = N, env = 1, i = 0, last = 1, idx = new Float64Array(N + 1), val = new Float64Array(N + 1), h = 0, t = 0;
    for (var c = 0; c < ch; c++) x.push(new Float32Array(N));
    function run(d, n, zero) {
      var out = [], o = 0; for (var c = 0; c < ch; c++) out.push(new Float32Array(n));
      for (var j = 0; j < n; j++, i++) {
        var top = 0, k = i % N, c1;
        /* the sample that came N steps ago leaves now, its place takes the new one */
        var old = i >= N; if (old) for (c1 = 0; c1 < ch; c1++) out[c1][o] = x[c1][k];
        for (c1 = 0; c1 < ch; c1++) { var v = zero ? 0 : d[c1][j] * gain; x[c1][k] = v; v = v < 0 ? -v : v; if (v > top) top = v; }
        var need = top > CEIL ? CEIL / top : 1;
        while (t !== h && val[(t + N) % (N + 1)] >= need) t = (t + N) % (N + 1);
        idx[t] = i; val[t] = need; t = (t + 1) % (N + 1); if (idx[h] <= i - N) h = (h + 1) % (N + 1);
        var low = val[h]; env = low < env ? low : env + (low - env) * back;
        sum += env - soft[k]; soft[k] = env;
        if (old) { for (c1 = 0; c1 < ch; c1++) out[c1][o] *= last; o++; }
        last = sum / N;
      }
      return out.map(function (b) { return b.subarray(0, o); });
    }
    return { push: function (d) { return run(d, d[0].length, false); }, end: function () { return run(null, N, true); } };
  }

  /* ------------------------------------------------------------------ another sample rate: every new sample is a weighted sum of the old ones around it (windowed sinc, 16 waves to each side) */
  function Resampler(from, to, ch) {
    function gcd(a, b) { return b ? gcd(b, a % b) : a; }
    var g = gcd(from, to), L = to / g, D = from / g, cut = Math.min(1, to / from) * 0.94, W = Math.ceil(16 / cut), tab = [], buf = [], have = W - 1, base = 0, out = 0, got = 0;
    /* base = number of the old sample at buf[W - 1]; W - 1 zeros stand before the first */
    for (var c = 0; c < ch; c++) buf.push(new Float32Array(from + 4 * W));
    function phase(p) {
      if (tab[p]) return tab[p]; var w = new Float32Array(2 * W), s = 0;
      for (var j = 0; j < 2 * W; j++) { var x = j - (W - 1) - p / L, u = x / W, y = Math.abs(u) >= 1 ? 0 : (x === 0 ? 1 : Math.sin(Math.PI * cut * x) / (Math.PI * cut * x)) * (0.42 + 0.5 * Math.cos(Math.PI * u) + 0.08 * Math.cos(2 * Math.PI * u)); w[j] = y; s += y; }
      for (j = 0; j < 2 * W; j++) w[j] /= s; return (tab[p] = w);
    }
    function run(limit) {
      /* new sample number `out` lies at old position out * D / L; it needs the old ones up to W after it */
      var n = 0, first = out; while (Math.floor(out * D / L) + W < base + have - (W - 1) && out < limit) { out++; n++; }
      var r = []; for (var c = 0; c < ch; c++) { var b = buf[c], o = new Float32Array(n); for (var j = 0; j < n; j++) { var num = (first + j) * D, at = Math.floor(num / L), w = phase(num % L), k = at - base, s = 0; for (var q = 0, e = 2 * W; q < e; q++) s += b[k + q] * w[q]; o[j] = s; } r.push(o); }
      var drop = Math.floor(out * D / L) - base; if (drop > 0) { drop = Math.min(drop, have); for (c = 0; c < ch; c++) buf[c].copyWithin(0, drop, have); have -= drop; base += drop; }
      return r;
    }
    function add(d, n) {
      if (have + n > buf[0].length) buf = buf.map(function (b) { var q = new Float32Array((have + n) * 2); q.set(b.subarray(0, have)); return q; });
      for (var c = 0; c < ch; c++) { if (d) buf[c].set(d[c], have); else buf[c].fill(0, have, have + n); } have += n;
    }
    return { push: function (d) { got += d[0].length; add(d, d[0].length); return run(Infinity); }, end: function () { add(null, W + 1); return run(Math.round(got * L / D)); } };
  }
  function Block(ch, size) {
    var b = new Float32Array(ch * size), o = { n: 0, fill: function (d, from) { var k = Math.min(size - o.n, d[0].length - from); for (var c = 0; c < ch; c++) b.set(d[c].subarray(from, from + k), c * size + o.n); o.n += k; return k; }, full: function () { return o.n === size; },
      take: function () { var n = o.n, r = new Float32Array(ch * n); for (var c = 0; c < ch; c++) for (var j = 0; j < n; j++) { var v = b[c * size + j]; r[c * n + j] = v > 1 ? 1 : v < -1 ? -1 : v; } o.n = 0; return r; } }; return o;
  }

  /* ------------------------------------------------------------------ all results as one ZIP: only a list around the finished files, which stay where they are, so it needs no memory */
  var crcs = null;
  async function crc(blob) {
    if (!crcs) { crcs = new Int32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? -306674912 ^ (c >>> 1) : c >>> 1; crcs[n] = c; } }
    var v = -1, step = 4 * 1024 * 1024; for (var at = 0; at < blob.size; at += step) { var b = new Uint8Array(await blob.slice(at, at + step).arrayBuffer()); for (var j = 0; j < b.length; j++) v = crcs[(v ^ b[j]) & 255] ^ (v >>> 8); } return (v ^ -1) >>> 0;
  }
  async function zip(files) {        /* [{ name, blob }] */
    var parts = [], central = [], at = 0, d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, day = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate(), end = 0;
    for (var k = 0; k < files.length; k++) {
      var f = files[k], name = new TextEncoder().encode(f.name), c = await crc(f.blob), h = new DataView(new ArrayBuffer(30)), z = new DataView(new ArrayBuffer(46)), both = [h, z];
      h.setUint32(0, 0x04034b50, true); z.setUint32(0, 0x02014b50, true); z.setUint16(4, 20, true);
      both.forEach(function (v, j) { var o = j ? 6 : 4; v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 6, time, true); v.setUint16(o + 8, day, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, f.blob.size, true); v.setUint32(o + 18, f.blob.size, true); v.setUint16(o + 22, name.length, true); });
      z.setUint32(42, at, true); parts.push(h.buffer, name, f.blob); central.push(z.buffer, name); at += 30 + name.length + f.blob.size; end += 46 + name.length;
    }
    if (at + end > 4e9) throw E('big'); var e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, end, true); e.setUint32(16, at, true);
    return new Blob(parts.concat(central, [e.buffer]), { type: 'application/zip' });
  }

  /* ------------------------------------------------------------------ a small tune of our own to try the tool with: plucked strings, 10 seconds, from left to right (WAV) */
  function sample() {
    var sr = 44100, len = 10, n = sr * len, d = [new Float32Array(n), new Float32Array(n)], NOTE = [262, 294, 330, 392, 440, 392, 330, 294, 330, 392, 440, 523, 587, 523, 440, 392, 330, 294, 262];
    NOTE.forEach(function (f, k) { var from = Math.round(k * 0.5 * sr), pan = k / (NOTE.length - 1); for (var j = 0; j < sr * 1.4 && from + j < n; j++) { var q = j / sr, v = 0.2 * Math.exp(-3 * q) * Math.min(1, q * 200) * (Math.sin(6.28319 * f * q) + 0.45 * Math.sin(12.56637 * f * q) * Math.exp(-3 * q) + 0.2 * Math.sin(18.84956 * f * q) * Math.exp(-6 * q)); d[0][from + j] += v * (1 - 0.7 * pan); d[1][from + j] += v * (0.3 + 0.7 * pan); } });
    return new File([wav(d, sr)], 'sitar.wav', { type: 'audio/wav' });
  }
  function wav(d, sr) {
    var ch = d.length, n = d[0].length, b = new DataView(new ArrayBuffer(44 + n * ch * 2)), w = function (o, s) { for (var j = 0; j < s.length; j++) b.setUint8(o + j, s.charCodeAt(j)); };
    w(0, 'RIFF'); b.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, ch, true); b.setUint32(24, sr, true); b.setUint32(28, sr * ch * 2, true); b.setUint16(32, ch * 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * ch * 2, true);
    for (var j = 0, o = 44; j < n; j++) for (var c = 0; c < ch; c++, o += 2) b.setInt16(o, Math.round(clamp(d[c][j], -1, 1) * 32767), true);
    return b.buffer;
  }

  var V = window.VCONV = { E: E, CANCEL: CANCEL, MB: MB, TARGET: TARGET, load: load, loadMp3: loadMp3, loadAac: loadAac, open: open, plan: plan, make: make, zip: zip, sample: sample, wav: wav, room: room, rateFor: rateFor, Meter: Meter, Limiter: Limiter, Resampler: Resampler, last: '', test: {}, get lib() { return M; } };
})();
