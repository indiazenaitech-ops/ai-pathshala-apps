/* Morse Code & Binary Translator (apps/morse-code): the page. Tables, timing, reading and the course are in engine.js (window.MORSE). Nothing leaves this device.
   The address may name the part: #morse #binary #hex #tap #learn #table. */
(function () {
  'use strict';
  const M = window.MORSE, t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), store = EDU.store('morse-code');
  EDU.init({ slug: 'morse-code', title: 'app_title', music: false });
  const VIEWS = { morse: 'v_morse', binary: 'base2', hex: 'base2', tap: 'v_key', learn: 'tab_learn', table: 'view_table' }, GAPS = [1, 2, 4], MAX_TEXT = 5000, MAX_CODE = 60000, MAX_BITS = 200000, TILES = 300, WAV_MIN = 10;
  const HI = 'Hi \u{1f60a}', iso = (s) => '\u2068' + s + '\u2069', list3 = (a) => iso(a.slice(0, 12).join('  ') + (a.length > 12 ? ' \u2026' : ''));

  /* ---------------- what is remembered, cleaned when it is read ---------------- */
  const o = (() => { const x = store.get('s', null); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; })(), pick = (v, l, d) => (l.includes(v) ? v : d), str = (v, n, d) => (typeof v === 'string' ? v.slice(0, n) : d), num = (v, a, b, d) => (typeof v === 'number' && v >= a && v <= b ? Math.round(v) : d);
  const S = {
    view: pick(o.view, Object.values(VIEWS), 'v_morse'), dir: pick(o.dir, ['t', 'm'], 't'), text: str(o.text, MAX_TEXT, 'SOS'), code: str(o.code, MAX_CODE, ''), fresh: o.fresh !== false, style: pick(o.style, Object.keys(M.STYLES), 'plain'),
    wpm: num(o.wpm, 5, 35, 12), hz: num(o.hz, 350, 1000, 600), gap: pick(o.gap, GAPS, 1),
    bdir: pick(o.bdir, ['t', 'c'], 't'), bt: str(o.bt, MAX_TEXT, HI), bc: str(o.bc, MAX_BITS, ''), bfresh: o.bfresh !== false, base: pick(o.base, ['bin', 'hex'], 'bin'), sep: o.sep !== false,
    mode: pick(o.mode, ['one', 'two'], 'one'), pace: pick(o.pace, Object.keys(M.PACE), 'mid'),
    how: pick(o.how, ['hear', 'tap'], 'hear'), lesson: num(o.lesson, 0, M.LESSONS.length - 1, 0), show: o.show === true, done: (Array.isArray(o.done) ? o.done : []).filter((n) => Number.isInteger(n) && n >= 0 && n < M.LESSONS.length), w: {}
  };
  if (o.w && typeof o.w === 'object') M.known(M.LESSONS.length).forEach((c) => { const v = o.w[c]; if (typeof v === 'number' && v >= .25 && v <= 8) S.w[c] = v; });
  let timer = 0; const write = () => { clearTimeout(timer); timer = 0; store.set('s', S); }, keep = () => { clearTimeout(timer); timer = setTimeout(write, 300); };
  window.addEventListener('pagehide', () => { if (timer) write(); });

  /* ---------------- drawings: dots and dashes as shapes, the same on screen and paper ---------------- */
  const PLAY = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 4.500v15l12.500-7.500z" fill="currentColor"/></svg>', STOP = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';
  function sig(code) { let x = 0; const p = code.split('').map((c) => { const w = c === '-' ? 27 : 10, r = `<rect x="${x}" y="0" width="${w}" height="10" rx="5"/>`; x += w + 6; return r; }).join(''); const s = el('span'); s.innerHTML = `<svg class="sig" viewBox="0 0 ${Math.max(x - 6, 1)} 10" preserveAspectRatio="xMinYMid meet" aria-hidden="true" focusable="false">${p}</svg>`; return s.firstChild; }        /* only dots and dashes get in here */
  const spoken = (code) => code.split('').map((c) => t(c === '-' ? 'w_dash' : 'w_dot')).join(', ');
  const NAMES = { '<KA>': 'sg_ka', '<SN>': 'sg_sn', '<SK>': 'sg_sk', '<HH>': 'sg_hh' };

  /* ---------------- sound: one tone, switched on and off exactly in time ---------------- */
  let ac = null, run = null;
  function audio() { const A = window.AudioContext || window.webkitAudioContext; if (!ac && A) try { ac = new A(); } catch (e) { ac = null; } if (ac && ac.state !== 'running' && ac.resume) { const p = ac.resume(); if (p && p.catch) p.catch(() => { }); } return ac; }
  function voice() { const s = ac.createOscillator(), g = ac.createGain(); s.frequency.value = S.hz; g.gain.value = 0; s.connect(g); g.connect(ac.destination); s.start(); return { s, g: g.gain }; }
  const VOL = .45;
  function quiet(v) { if (!v) return; try { const n = ac.currentTime; v.g.cancelScheduledValues(n); v.g.setTargetAtTime(0, n, .008); v.s.stop(n + .08); } catch (e) { } }
  function stop() { const r = run; run = null; if (!r) return; clearTimeout(r.timer); cancelAnimationFrame(r.raf); quiet(r.v); if (r.o.show) r.o.show(-1, false); if (r.o.over) r.o.over(false); }
  /* o: wpm, gap, mute, from (start at this place of the list), wait (ms of rest first), show(i, on), over(finished) */
  function play(list, o) {
    stop(); const from = o.from || 0, p = M.plan(from ? list.slice(from) : list, o.wpm || S.wpm, o.gap || S.gap); if (!p.marks.length) return false;
    const r = run = { o, p, from, next: 0, seen: 0, i: -2, on: false, v: null, t0: 0, a0: 0 }, a = o.mute ? null : audio(); if (!o.mute && !a) EDU.toast(t('no_sound'));
    const begin = () => {
      if (run !== r) return; const rest = o.wait || 70; r.t0 = performance.now() + rest; if (a && a.state === 'running') { r.v = voice(); r.a0 = a.currentTime + rest / 1000; } else if (a) EDU.toast(t('no_sound')); feed(); look();
    };
    /* a few seconds ahead at a time: a long text would be ten thousand orders at once */
    function feed() {
      if (run !== r || !r.v) return; const until = performance.now() - r.t0 + 3000;
      while (r.next < p.marks.length && p.marks[r.next].at < until) { const m = p.marks[r.next++], a = r.a0 + m.at / 1000, b = a + m.len / 1000, e = .005; r.v.g.setValueAtTime(0, a); r.v.g.linearRampToValueAtTime(VOL, a + e); r.v.g.setValueAtTime(VOL, b - e); r.v.g.linearRampToValueAtTime(0, b); }
      if (r.next < p.marks.length) r.timer = setTimeout(feed, 700);
    }
    function look() {
      if (run !== r) return; const ms = performance.now() - r.t0, k = p.marks; while (r.seen < k.length && ms >= k[r.seen].at + k[r.seen].len) r.seen++;
      const m = k[r.seen], on = !!m && ms >= m.at; let i = m ? m.i : -1; if (m && !on) { const s = p.spans[m.i]; if (ms < s[0]) i = -1; }
      if (i !== r.i || on !== r.on) { r.i = i; r.on = on; if (o.show) o.show(i < 0 ? -1 : i + from, on); }
      if (ms >= p.end + 60) { run = null; clearTimeout(r.timer); quiet(r.v); if (o.show) o.show(-1, false); if (o.over) o.over(true); return; }
      r.raf = requestAnimationFrame(look);
    }
    if (a && a.state !== 'running') Promise.race([Promise.resolve(a.resume && a.resume()), new Promise((ok) => setTimeout(ok, 500))]).then(begin, begin); else begin();
    return true;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); lift(); } });

  /* ---------------- text and Morse ---------------- */
  const T = $('t-in'), C = $('m-in'), coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  let L = [], tiles = [], note = null;        /* L = the signs on the screen; note = the last change that can be taken back */
  function grow(a) { if (!a.offsetParent) return; a.style.height = 'auto'; a.style.height = Math.min(236, a.scrollHeight + 2) + 'px'; }
  const put = (a, v) => { if (a.value !== v) a.value = v; };
  /* A browser may break a line after any "-", also in the middle of a letter's code. In the box stands the dash that holds together; everything that leaves the box gets the ordinary one.
     With slashes only, a line may end behind each of them (an invisible sign says so). */
  const firm = (s) => (S.style === 'say' ? s : (S.style === 'scout' ? s.replace(/\/+/g, '$&\u200b') : s).replace(S.style === 'round' ? /[-–]/g : /-/g, '\u2011')), loose = (s) => s.replace(/\u200b/g, '').replace(/\u2011/g, S.style === 'round' ? '–' : '-');
  ['copy', 'cut'].forEach((k) => C.addEventListener(k, (e) => { const a = C.selectionStart, z = C.selectionEnd; if (a === z || !e.clipboardData) return; e.clipboardData.setData('text/plain', loose(C.value.slice(a, z))); e.preventDefault(); if (k === 'cut') { C.setRangeText('', a, z, 'end'); C.oninput(); } }));
  function translate() {
    let r; const M1 = [];
    if (S.dir === 't') {
      r = M.write(S.text); put(C, firm(M.spell(r.list, S.style)));
      if (S.long) M1.push([t('m_long', { n: EDU.fmt(MAX_TEXT) })]);
      if (M.looksMorse(S.text) && S.text.replace(/\s/g, '').length > 2) M1.push([t('m_iscode'), 'b_iscode', () => { S.dir = 'm'; S.code = S.text; paint(); }]);
      else if (M.looksBits(S.text)) M1.push([t('m_iscode'), 'b_iscode', () => { S.bdir = 'c'; S.base = 'bin'; S.bc = S.text; S.bfresh = false; paint2(); go('base2'); }]);
      const own = r.bad.filter((c) => /\p{L}/u.test(c)), rest = r.bad.filter((c) => !/\p{L}/u.test(c));
      if (own.length) M1.push(own.some(M.indic) ? [t('m_script'), 'b_latin', () => { const was = S.text; type(M.latin(was)); note = { key: 'm_latin', was, now: S.text }; translate(); }] : [t('m_script')]);
      if (rest.length) M1.push([t('m_none', { list: list3(rest) })]);
      if (r.swap.length) M1.push([t('m_swap', { list: iso(r.swap.slice(0, 8).map((x) => x[0] + ' \u2192 ' + x[1]).join(', ')) })]);
    } else {
      r = M.read(S.code); put(T, M.textOf(r.list)); const text = M.looksText(S.code);
      if (S.long) M1.push([t('m_long', { n: EDU.fmt(MAX_CODE) })]);
      if (text) M1.push([t('m_istext'), 'b_istext', () => { type(S.code); }]); else if (r.bad.length) M1.push([t('m_unknown', { list: list3(r.bad.map((x) => x.slice(0, 24))) })]);
    }
    if (note && (note.now === undefined ? !L0(r.list) : S.text === note.now)) M1.unshift([t(note.key), 'undo', () => { const n = note; note = null; if (n.dir === 'm') { S.dir = 'm'; S.code = n.was; paint(); } else type(n.was); }]); else note = null;
    L = r.list; messages($('m-msg'), M1); strip(); length(); $('t-clear').hidden = $('m-clear').hidden = !S.text && S.dir === 't' || !S.code && S.dir === 'm'; [T, C].forEach(grow); keep();
  }
  const L0 = (l) => l.length > 0;
  /* a message is built again only when it says something new: a screen reader reads it once */
  function messages(box, list) { const key = JSON.stringify([EDU.lang, list.map((x) => x.slice(0, 2))]); box.hidden = !list.length; if (box.dataset.key !== key) { box.dataset.key = key; box.replaceChildren(...list.map(([text, b]) => el('div', {}, el('p', { text }), b ? el('button', { type: 'button', class: 'btn', 'data-b': b, text: t(b) }) : null))); } Array.from(box.querySelectorAll('button')).forEach((b) => { b.onclick = list.find((x) => x[1] === b.dataset.b)[2]; }); }
  function type(v) { S.dir = 't'; S.long = v.length > MAX_TEXT; S.text = v.slice(0, MAX_TEXT); S.code = ''; S.fresh = false; paint(); }
  function paint() { if (S.dir === 't') put(T, S.text); else put(C, firm(S.code)); translate(); }
  T.oninput = () => { stop(); S.dir = 't'; S.fresh = false; S.long = T.value.length > MAX_TEXT; S.text = T.value.slice(0, MAX_TEXT); translate(); };
  let before = ''; C.addEventListener('beforeinput', (e) => { before = C.value; const a = C.selectionStart; if (e.inputType === 'deleteContentBackward' && a === C.selectionEnd && before[a - 1] === '\u200b') C.setSelectionRange(a - 1, a - 1); });
  C.oninput = () => {
    stop(); let v = C.value;
    /* phones turn two spaces into ". ": here that would be a dot nobody sent */
    if (before.endsWith(' ') && v === before.slice(0, -1) + '. ') { v = before + ' '; C.value = v; } before = v;
    S.dir = 'm'; S.fresh = false; S.long = v.length > MAX_CODE; S.code = loose(v.slice(0, MAX_CODE)); translate();
  };
  /* the example goes away with the first letter typed over it */
  [[T, 'fresh'], [C, 'fresh'], [$('b-in'), 'bfresh'], [$('c-in'), 'bfresh']].forEach(([a, k]) => { const all = () => { if (S[k]) setTimeout(() => { if (S[k] && document.activeElement === a) a.select(); }, 0); }; a.addEventListener('focus', all); a.addEventListener('click', all);
    /* somebody is quicker than that */
    a.addEventListener('beforeinput', (e) => { if (S[k] && !e.isComposing && /^insert/.test(e.inputType || '') && a.selectionStart === a.selectionEnd) a.select(); }); });
  const pasted = (e) => { try { return (e.clipboardData || window.clipboardData).getData('text') || ''; } catch (x) { return ''; } }, whole = (a) => !a.value.trim() || (a.selectionStart === 0 && a.selectionEnd === a.value.length);
  /* code pasted into the text box belongs into the other one, and the other way round */
  T.addEventListener('paste', (e) => { const p = pasted(e); if (!whole(T) || !M.looksMorse(p)) return; e.preventDefault(); stop(); S.dir = 'm'; S.fresh = false; S.long = p.length > MAX_CODE; S.code = p.trim().slice(0, MAX_CODE); paint(); });
  C.addEventListener('paste', (e) => { const p = pasted(e); if (!whole(C) || !M.looksText(p)) return; e.preventDefault(); stop(); type(p.trim()); });
  const wipe = (a) => { stop(); const was = S.dir === 't' ? S.text : S.code, dir = S.dir; type(''); if (was.trim().length > 12) { note = { key: 'm_gone', was, dir, now: '' }; translate(); } a.focus(); };
  $('t-clear').onclick = () => wipe(T); $('m-clear').onclick = () => wipe(C);
  const copied = (b, text) => { if (!text) return; EDU.copy(text); b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 1200); };
  $('t-copy').onclick = () => copied($('t-copy'), T.value); $('m-copy').onclick = () => copied($('m-copy'), loose(C.value));
  $('m-style').onchange = () => { S.style = $('m-style').value; if (S.dir === 'm') { const r = M.read(S.code); S.code = M.spell(r.list, S.style); C.value = firm(S.code); } translate(); };
  /* On a phone a dot and a dash are far apart on the keyboard: five keys of our own instead of it */
  if (coarse) { C.setAttribute('inputmode', 'none'); C.addEventListener('focus', () => { $('m-keys').hidden = false; }); T.addEventListener('focus', () => { $('m-keys').hidden = true; }); }
  Array.from($('m-keys').children).forEach((b) => {
    b.onpointerdown = (e) => e.preventDefault();        /* the cursor stays where it is */
    b.onclick = () => {
      if (S.fresh) { C.value = ''; S.fresh = false; } let a = C.selectionStart, z = C.selectionEnd, k = b.dataset.k; const v = C.value;
      if (!k) { if (a === z) { if (v[a - 1] === '\u200b') a--; a = v.slice(0, a).endsWith(' / ') ? a - 3 : Math.max(0, a - 1); } } else if (k[0] === ' ') { while (a > 0 && /[ /]/.test(v[a - 1])) a--; if (!a) return; }
      if (k === '.' && S.style === 'round') k = '•'; if (k === '-') k = firm(k); C.setRangeText(k, a, z, 'end'); C.focus({ preventScroll: true }); C.oninput();
    };
  });

  /* letter by letter */
  function strip() {
    const box = $('strip'); let word = el('span', { class: 'mc-w' }); const all = []; tiles = [];
    L.slice(0, TILES).forEach((x, i) => {
      if (x.gap) { if (word.children.length) all.push(word); if (x.gap === 'l') all.push(el('span', { class: 'mc-br' })); word = el('span', { class: 'mc-w' }); return; }
      const e = tiles[i] = el('span', { class: 'mc-t' + (x.code ? '' : ' none') }, el('b', { text: x.ch }), x.code ? sig(x.code) : x.raw ? el('span', { class: 'raw', text: x.raw.length > 14 ? x.raw.slice(0, 13) + '\u2026' : x.raw }) : null, NAMES[x.ch] ? el('small', { text: t(NAMES[x.ch]) }) : null); word.append(e);
    });
    if (word.children.length) all.push(word); box.replaceChildren(...all); $('strip-card').hidden = !all.length; const more = L.length > TILES; $('strip-more').hidden = !more; if (more) $('strip-more').textContent = t('enc_limit', { n: TILES });
  }
  function mark(i) { tiles.forEach((x, k) => x && x.classList.toggle('now', k === i)); const x = tiles[i], b = $('strip'); if (x) { const y = x.offsetTop; if (y < b.scrollTop || y + x.offsetHeight > b.scrollTop + b.clientHeight) b.scrollTop = y - 10; } }

  /* play, light, WAV */
  const clock = (ms) => { const s = Math.max(1, Math.round(ms / 1000)); return (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'); };
  let on = false, at = 0;
  function length() { const p = M.plan(L, S.wpm, S.gap), none = !p.marks.length; $('p-len').textContent = none ? '' : clock(p.end); ['p-play', 'p-light', 'p-wav', 't-copy', 'm-copy'].forEach((i) => { $(i).disabled = i[0] === 'p' ? none : !L.length; }); }
  function button() { $('p-icon').innerHTML = on ? STOP : PLAY; $('p-word').textContent = t(on ? 'stop' : 'play'); }
  function sound(from) { at = from || 0; on = play(L, { from: at, show: (i) => { if (i >= 0) at = i; mark(i); }, over: () => { on = false; button(); } }); button(); }
  $('p-play').onclick = () => { if (on) stop(); else sound(0); };
  const speed = () => { $('p-wpm-out').textContent = t('wpm', { n: S.wpm }); $('p-hz-out').textContent = S.hz + ' Hz'; };
  const again = () => { length(); if (on) sound(at); keep(); };        /* a change while it plays: on from the same letter */
  $('p-wpm').oninput = () => { S.wpm = Number($('p-wpm').value); speed(); length(); keep(); }; $('p-wpm').onchange = again;
  $('p-hz').oninput = () => { S.hz = Number($('p-hz').value); speed(); if (run && run.v) run.v.s.frequency.value = S.hz; keep(); }; $('p-gap').onchange = () => { S.gap = Number($('p-gap').value); again(); };
  $('p-wav').onclick = () => {
    const p = M.plan(L, S.wpm, S.gap); if (!p.marks.length) return; if (p.end > WAV_MIN * 60000) return EDU.toast(t('e_wav', { n: WAV_MIN }), 5000);
    const name = M.textOf(L).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24), blob = new Blob([M.wav(p, S.hz)], { type: 'audio/wav' }); box.wav = blob; EDU.download('morse-' + (name || 'code') + '.wav', blob, 'audio/wav');
  };

  /* The light. First the warning, every time the page is opened; never faster than LIGHT_WPM, and the guard refuses a fourth flash within a second whatever happens. */
  const may = M.guard(); let warned = false, lamp = null, withSound = true;
  const box = { flashes: [], wav: null };        /* for the test */
  $('p-light').onclick = () => {
    stop(); if (warned) return shine(); let close = null;
    const c = el('input', { type: 'checkbox', id: 'w-sound' }); c.checked = withSound; const ok = el('button', { type: 'button', class: 'btn btn-primary', id: 'w-ok', text: t('b_light'), onclick: () => { warned = true; withSound = c.checked; close(); shine(); } }), no = el('button', { type: 'button', class: 'btn', id: 'w-no', text: t('cancel'), onclick: () => { close(); $('p-light').focus(); } });
    close = EDU.modal(el('div', {}, el('p', { id: 'w-text', text: t('warn_1') }), el('p', { text: t('warn_2', { n: M.LIGHT_WPM }) }), el('label', { class: 'check', style: { minHeight: '40px' } }, c, el('span', { text: t('with_sound') })), el('div', { class: 'mc-row' }, ok, no)), { title: t('warn_h') }); no.focus();
  };
  function lift() { if (!lamp) return; const l = lamp; lamp = null; document.removeEventListener('keydown', l.key, true); l.el.remove(); stop(); $('p-light').focus({ preventScroll: true }); }
  function shine() {
    const face = el('div', { class: 'lamp' }), b = el('b', { class: 'no-i18n', dir: 'ltr' }), end = el('button', { type: 'button', class: 'btn', id: 'light-stop', text: t('stop') }), e = el('div', { id: 'light', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('light') }, face, el('div', { class: 'foot' }, el('p', {}, b, ' ', el('span', { text: t('tap_stop') })), end));
    lamp = { el: e, key: (k) => { if (k.key === 'Escape' || k.key === 'Tab') { k.preventDefault(); k.stopPropagation(); if (k.key === 'Escape') lift(); } } }; e.onclick = lift; document.addEventListener('keydown', lamp.key, true); document.body.append(e); end.focus();
    const mine = lamp; play(L, {
      wpm: Math.min(S.wpm, M.LIGHT_WPM), mute: !withSound, wait: 1000,
      show: (i, on) => { if (lamp !== mine) return; b.textContent = i < 0 ? '' : L[i].ch; const yes = on && may(performance.now()); face.classList.toggle('on', yes); if (yes) box.flashes.push(performance.now()); },
      over: () => { face.classList.remove('on'); setTimeout(() => { if (lamp === mine) lift(); }, 700); }
    });
  }

  /* ---------------- text and bytes ---------------- */
  const B = $('b-in'), D = $('c-in'); let gone = null;
  function bytes() {
    const M1 = []; let r;
    if (S.bdir === 't') { r = M.chars(S.bt); put(D, M.code(r.flatMap((x) => x.bytes), S.base, S.sep)); if (S.blong) M1.push([t('m_long', { n: EDU.fmt(MAX_TEXT) })]); if (M.looksBits(S.bt)) M1.push([t('m_iscode'), 'b_iscode', () => { S.bdir = 'c'; S.base = 'bin'; S.bc = S.bt; paint2(); }]); }
    else {
      const d = M.digits(S.bc, S.base), hex = S.base === 'hex', letters = M.looksWords(S.bc, S.base); r = M.fromBytes(d.bytes); put(B, M.shown(r)); if (S.blong) M1.push([t('m_long', { n: EDU.fmt(MAX_BITS) })]);
      if (letters) M1.push([t('m_istext'), 'b_istext', () => { S.bdir = 't'; S.bt = S.bc.slice(0, MAX_TEXT); paint2(); }]); else if (d.bad.length) M1.push([t(hex ? 'm_nothex' : 'm_notbits', { list: list3(d.bad) })]);
      if (d.seven) M1.push([t('m_seven')]); if (d.left && !letters) M1.push([t(hex ? 'm_lefthex' : 'm_left', { list: iso(d.left) })]); const no = r.filter((x) => x.cp < 0); if (no.length) M1.push([t('m_noletter', { list: list3(no.map((x) => M.code(x.bytes, S.base, true))) })]);
    }
    if (gone && !S.bt && S.bdir === 't') M1.unshift([t('m_gone'), 'undo', () => { Object.assign(S, gone); gone = null; paint2(); }]); else gone = null;
    messages($('b-msg'), M1); const box = $('by'), n = r.reduce((a, x) => a + x.bytes.length, 0); box.classList.toggle('hex', S.base === 'hex'); $('by-card').hidden = !r.length;
    box.replaceChildren(...r.slice(0, TILES).map((x) => { const f = x.cp < 0 ? '\ufffd' : M.face(x.cp); return el('span', { class: 'mc-t' + (x.cp < 0 ? ' none' : '') }, el('b', { class: f.startsWith('U+') ? 'nm' : '', text: f }), ...x.bytes.map((y) => el('span', { text: M.code([y], S.base, false) }))); }));
    $('by-n').textContent = t('cnt_ch', { n: iso(EDU.fmt(r.length)) }); $('by-b').textContent = t('cnt_by', { n: iso(EDU.fmt(n)) }); const more = r.length > TILES; $('by-more').hidden = !more; if (more) $('by-more').textContent = t('enc_limit', { n: TILES });
    $('b-copy').disabled = $('c-copy').disabled = !r.length; $('b-clear').hidden = $('c-clear').hidden = S.bdir === 't' ? !S.bt : !S.bc; D.setAttribute('data-i18n-placeholder', S.base === 'hex' ? 'ph_hex' : 'ph_bin'); D.placeholder = t(S.base === 'hex' ? 'ph_hex' : 'ph_bin'); D.setAttribute('inputmode', S.base === 'hex' ? 'text' : 'numeric');
    Array.from($('c-base').children).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === S.base))); [B, D].forEach(grow); keep();
  }
  function paint2() { if (S.bdir === 't') put(B, S.bt); else put(D, S.bc); bytes(); }
  B.oninput = () => { S.bdir = 't'; S.bfresh = false; S.blong = B.value.length > MAX_TEXT; S.bt = B.value.slice(0, MAX_TEXT); bytes(); };
  D.oninput = () => { S.bdir = 'c'; S.bfresh = false; S.blong = D.value.length > MAX_BITS; S.bc = D.value.slice(0, MAX_BITS); bytes(); };
  B.addEventListener('paste', (e) => { const p = pasted(e); if (!whole(B) || !M.looksBits(p)) return; e.preventDefault(); S.bdir = 'c'; S.bfresh = false; S.base = 'bin'; S.bc = p.trim().slice(0, MAX_BITS); paint2(); });
  D.addEventListener('paste', (e) => { const p = pasted(e); if (!whole(D)) return; const hex = /^(\s|0x|\\x|[%,:;-]|[0-9a-f]{2})+$/i.test(p) && /[2-9a-f]/i.test(p.replace(/0x/gi, '')); if (hex) S.base = 'hex'; else if (M.looksBits(p)) S.base = 'bin'; });
  /* the other way of writing: what could be read is written anew; what could not be read is tried again as it stands */
  function rewrite(base) { if (S.bdir === 'c') { const d = M.digits(S.bc, S.base); if (!d.bad.length && d.bytes.length) S.bc = M.code(d.bytes, base, S.sep) + (base === S.base && d.left ? (S.sep ? ' ' : '') + d.left : ''); D.value = S.bc; } S.base = base; bytes(); }
  Array.from($('c-base').children).forEach((b) => { b.onclick = () => rewrite(b.dataset.v); }); $('c-sep').onchange = () => { S.sep = $('c-sep').checked; rewrite(S.base); };
  const wipe2 = (a) => { const was = { bdir: S.bdir, bt: S.bt, bc: S.bc }, long = (S.bdir === 't' ? S.bt : S.bc).length > 12; S.bdir = 't'; S.bt = S.bc = ''; S.bfresh = S.blong = false; gone = long ? was : null; paint2(); a.focus(); }; $('b-clear').onclick = () => wipe2(B); $('c-clear').onclick = () => wipe2(D);
  $('b-copy').onclick = () => copied($('b-copy'), B.value); $('c-copy').onclick = () => copied($('c-copy'), D.value);

  /* ---------------- the key ---------------- */
  const K = { taps: [], old: '', down: 0, tone: null, raf: 0, cut: 0, last: null, said: '' }, HOLD = 4000;
  const toneOn = () => { const a = audio(); if (!a) return; quiet(K.tone); K.tone = voice(); K.tone.g.setTargetAtTime(VOL, a.currentTime, .004); }, toneOff = () => { quiet(K.tone); K.tone = null; };
  function press(b) { if (K.down) return; stop(); K.down = performance.now(); b.classList.add('down'); toneOn(); clearTimeout(K.cut); K.cut = setTimeout(release, HOLD); beat(); }
  function release() { if (!K.down) return; clearTimeout(K.cut); K.taps.push({ at: K.down, len: Math.max(1, performance.now() - K.down) }); K.down = 0; toneOff(); $('k-key').classList.remove('down'); result(); beat(); }
  /* the two keys send a sign of the right length by themselves */
  function send(s, b) { stop(); const len = M.unit(S.wpm) * (s === '-' ? 3 : 1), n = performance.now(); K.taps.push({ at: n, len, s }); play([{ ch: '', code: s }], {}); if (b) { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), Math.min(len, 180)); } result(); beat(); }
  function beat() {
    cancelAnimationFrame(K.raf); const P = M.PACE[S.pace], step = () => {
      const l = K.taps[K.taps.length - 1], rest = l && !K.down ? performance.now() - l.at - l.len : 0; $('k-rest').style.transform = 'scaleX(' + (rest >= P.word ? 0 : Math.max(0, rest / P.word)).toFixed(3) + ')';
      const now = !l ? 0 : K.down ? 1 : rest >= P.word ? 3 : rest >= P.letter ? 2 : 1; if (now !== K.last) { K.last = now; result(); } if (l && now < 3 && !K.down) K.raf = requestAnimationFrame(step);
    }; step();
  }
  function result() {
    const r = M.tapped(K.taps, S.pace, K.down || performance.now()), box = $('k-out'), l = r.list, last = l[l.length - 1], empty = !l.length && !K.old, open = r.open || !!K.down;
    /* what is long finished becomes plain text */
    if (K.taps.length > 300 && r.word && !K.down) { K.old += M.textOf(l) + ' '; K.taps = []; return result(); }
    box.classList.toggle('empty', empty); if (empty) box.textContent = t('k_empty'); else box.replaceChildren(document.createTextNode(K.old), ...l.map((x, i) => el('span', { class: x.gap ? '' : x.ch === '?' ? 'bad' : open && i === l.length - 1 ? 'open' : '', text: x.gap ? ' ' : x.ch }))); box.scrollTop = 1e5;
    const w = $('k-now'); w.replaceChildren(...(last && last.code && !r.word ? [last.code.length > 12 ? document.createTextNode('\u2026') : sig(last.code)] : [])); ['k-copy', 'k-clear', 'k-del'].forEach((i) => { $(i).disabled = empty; });
    const done = K.old.length + l.length + (open ? 'o' : 'd'); if (!open && last && last.ch && done !== K.said) { K.said = done; $('k-say').textContent = ''; $('k-say').textContent = last.ch; }
  }
  const text2 = () => (K.old + M.textOf(M.tapped(K.taps, S.pace, performance.now()).list)).trim();
  function erase() { if (!K.taps.length) K.old = K.old.trimEnd().slice(0, -1); else { const l = M.tapped(K.taps, S.pace, performance.now()).list, x = l[l.length - 1]; K.taps.splice(-x.n); } K.last = null; result(); beat(); }
  const key = $('k-key'), noMenu = (e) => e.preventDefault(); let finger = null;
  key.onpointerdown = (e) => { if (finger !== null || e.button) return; finger = e.pointerId; try { key.setPointerCapture(e.pointerId); } catch (x) { } press(key); };
  const up = (e) => { if (e.pointerId !== finger) return; finger = null; release(); audio(); }; key.onpointerup = up; key.onpointercancel = up; key.onlostpointercapture = up; key.oncontextmenu = noMenu;
  /* a screen reader or a switch presses without a pointer: one press is one dot */
  key.onclick = (e) => { if (e.detail === 0 && !e.pointerType) { K.taps.push({ at: performance.now(), len: M.unit(S.wpm), s: '.' }); play([{ ch: '', code: '.' }], {}); result(); beat(); } };
  const two = (id, f) => Array.from($(id).children).forEach((b) => { b.onpointerdown = (e) => { if (!e.button) { b.dataset.p = '1'; f(b.dataset.s, b); } }; b.onclick = (e) => { if (b.dataset.p) { delete b.dataset.p; audio(); return; } f(b.dataset.s, b); }; b.oncontextmenu = noMenu; }); two('k-two', send);
  $('k-del').onclick = erase; $('k-clear').onclick = () => { K.taps = []; K.old = ''; K.last = null; K.said = ''; result(); beat(); }; $('k-copy').onclick = () => copied($('k-copy'), text2());
  function mode() { Array.from($('k-mode').children).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === S.mode))); const one = S.mode === 'one'; key.hidden = !one; $('k-two').hidden = one; $('k-hint').textContent = (coarse ? '' : t(one ? 'k_hint' : 'k_hint2') + ' ') + t('k_pause'); }
  Array.from($('k-mode').children).forEach((b) => { b.onclick = () => { S.mode = b.dataset.v; mode(); keep(); }; });
  $('k-pace').onchange = () => { S.pace = $('k-pace').value; pace(); K.last = null; result(); keep(); }; const pace = () => { const P = M.PACE[S.pace]; $('k-rest').parentNode.style.setProperty('--at', (100 * P.letter / P.word).toFixed(1) + '%'); };
  /* after a touch or a click on another button here, the Space bar belongs to the key again */
  $('s-key').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && e.detail && b !== key && !b.closest('#k-chart')) (S.mode === 'one' ? key : $('k-two').firstElementChild).focus({ preventScroll: true }); });

  /* ---------------- keyboard ---------------- */
  const now = () => { const b = document.querySelector('.edu-views button[aria-pressed="true"]'); return b ? b.getAttribute('data-view') : 'v_morse'; }, busy = (e) => EDU.pane.now !== 'tool' || lamp || document.querySelector('.edu-modal') || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || (e.target.closest && e.target.closest('input, textarea, select'));
  const sign = (e) => (e.key === '.' ? '.' : e.key === '-' || e.key === '_' ? '-' : '');
  document.addEventListener('keydown', (e) => {
    if (busy(e)) return; const v = now(), a = document.activeElement;
    if (v === 'v_key') {
      const mine = a === document.body || a === key || (a && a.closest('.edu-views'));
      if (e.key === ' ' && S.mode === 'one' && mine) { e.preventDefault(); if (!e.repeat) press(key); } else if (S.mode === 'two' && sign(e)) { e.preventDefault(); if (!e.repeat) send(sign(e), $('k-two').children[sign(e) === '.' ? 0 : 1]); } else if (e.key === 'Backspace') { e.preventDefault(); if (!$('k-del').disabled) erase(); }
    } else if (v === 'tab_learn' && Q && Q.state === 'ask') {
      if (S.how === 'hear') { const c = e.key.toUpperCase(); if (e.key.length === 1 && M.known(S.lesson).includes(c)) { e.preventDefault(); answer(c); } } else if (sign(e)) { e.preventDefault(); if (!e.repeat) tapSign(sign(e), $('l-two').children[sign(e) === '.' ? 0 : 1]); }
    }
  });
  document.addEventListener('keyup', (e) => { if (e.key === ' ' && K.down && finger === null) { e.preventDefault(); release(); } }); window.addEventListener('blur', () => { finger = null; release(); });

  /* ---------------- the course ---------------- */
  let Q = null, wait = 0; const one = (c) => [{ ch: c, code: M.CODE[c] }], hear = (c) => play(one(c), {});
  function lesson() {
    clearTimeout(wait); stop(); Q = null; $('l-intro').hidden = false; $('l-run').hidden = $('l-end').hidden = true; const two = M.LESSONS[S.lesson].split('');
    $('l-new').replaceChildren(...two.map((c) => { const b = el('button', { type: 'button', class: 'mc-key', 'aria-label': c + ': ' + spoken(M.CODE[c]) }, el('b', { class: 'no-i18n', text: c }), sig(M.CODE[c])); b.onclick = () => { play(one(c), { show: (i) => b.classList.toggle('down', i >= 0) }); }; return b; }));
  }
  const options = () => { $('l-pick').replaceChildren(...M.LESSONS.map((x, i) => el('option', { value: String(i), text: i + 1 + ' \u00b7 ' + x.split('').join(' ') + (S.done.includes(i) ? ' \u2713' : '') }))); $('l-pick').value = String(S.lesson); };
  const how = () => Array.from($('l-how').children).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === S.how)));
  function begin() {
    const l = M.round(S.lesson, S.w, Math.random); Q = { list: l.map((c) => ({ c })), at: 0, total: l.length, ok: 0, weak: [], state: 'ask', sent: '' }; $('l-intro').hidden = $('l-end').hidden = true; $('l-run').hidden = false;
    const O = M.ORDER, order = O.letters.concat(O.figures, O.marks), all = M.known(S.lesson).sort((a, b) => order.indexOf(a) - order.indexOf(b)), box = $('l-ans'); box.classList.toggle('few', all.length < 9); $('l-run').classList.toggle('many', all.length > 20); box.replaceChildren(...all.map((c) => el('button', { type: 'button', 'data-c': c, text: c, onclick: () => answer(c) }))); ask();
  }
  function ask() {
    clearTimeout(wait); if (!Q) return; if (Q.at >= Q.list.length) return finish(); const c = Q.list[Q.at].c, h = S.how === 'hear', first = Q.at === 0; Q.state = 'ask'; Q.sent = '';
    asked(); $('l-hear').hidden = $('l-show-box').hidden = !h; $('l-ans').hidden = !h; $('l-ans').classList.remove('over'); $('l-ask').hidden = $('l-two').hidden = h; $('l-ask').textContent = c; $('l-next').hidden = true; Array.from($('l-ans').children).forEach((b) => { b.className = ''; b.disabled = false; }); Array.from($('l-two').children).forEach((b) => { b.disabled = false; });
    const b = $('l-bar'), n = Q.list.length; b.setAttribute('aria-valuemax', n); b.setAttribute('aria-valuenow', Q.at); b.firstElementChild.style.width = 100 * Q.at / n + '%'; hint(); if (h) wait = setTimeout(() => { if (Q && Q.state === 'ask') hear(c); }, first ? 350 : 250);
  }
  const asked = () => { $('l-q').textContent = t(S.how === 'hear' ? 'q_hear' : 'q_tap'); $('l-bar').setAttribute('aria-label', t('q_n', { n: Q.at + 1, k: Q.list.length })); };
  /* the answer below the question: right, or which sign it was */
  const said = () => { const c = Q.list[Q.at].c; $('l-is').replaceChildren(el('span', { text: Q.state === 'right' ? t('correct') : t('q_was', { c: iso(c) }) }), sig(M.CODE[c])); };
  function hint() { const b = $('l-is'); b.className = 'mc-is big'; if (S.how === 'tap') b.replaceChildren(...(Q.sent ? [sig(Q.sent)] : [])); else b.replaceChildren(...(S.show || !(window.AudioContext || window.webkitAudioContext) ? [sig(M.CODE[Q.list[Q.at].c])] : [])); }
  function settle(right) {
    const x = Q.list[Q.at], c = x.c, b = $('l-is'); stop(); clearTimeout(wait); S.w[c] = M.learned(S.w[c], right); progress(); if (right && !x.again) Q.ok++; Q.state = right ? 'right' : 'wrong'; keep(); b.className = 'mc-is big ' + (right ? 'good' : 'bad');
    said(); if (right) { wait = setTimeout(next, box.quick || 800); return; }
    /* what went wrong comes again soon, until it is right */
    if (!Q.weak.includes(c)) Q.weak.push(c); Q.list.splice(Math.min(Q.list.length, Q.at + 3), 0, { c, again: true }); if (S.how === 'hear') wait = setTimeout(() => hear(c), 350); else wait = setTimeout(() => hear(c), 700); Array.from($('l-two').children).forEach((b) => { b.disabled = true; }); $('l-ans').classList.add('over'); $('l-next').hidden = false; $('l-next').focus({ preventScroll: true });
  }
  function answer(c) { if (!Q || Q.state !== 'ask') return; const right = c === Q.list[Q.at].c; Array.from($('l-ans').children).forEach((b) => { if (b.dataset.c === Q.list[Q.at].c) b.className = 'good'; else if (b.dataset.c === c) b.className = 'bad'; }); settle(right); }
  function tapSign(s, b) { if (!Q || Q.state !== 'ask') return; const c = M.CODE[Q.list[Q.at].c]; Q.sent += s; play([{ ch: '', code: s }], {}); if (b) { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 140); } hint(); if (!c.startsWith(Q.sent)) settle(false); else if (c === Q.sent) settle(true); }
  function next() { if (!Q || Q.state === 'ask') return; Q.at++; ask(); }
  function finish() {
    stop(); const good = Q.ok >= .8 * Q.total, last = S.lesson === M.LESSONS.length - 1; if (good && !S.done.includes(S.lesson)) S.done.push(S.lesson); keep(); options(); $('l-run').hidden = true; $('l-end').hidden = false; Q.state = 'end'; score();
    $('l-on').hidden = last; $('l-on').classList.toggle('btn-primary', good); $('l-again').classList.toggle('btn-primary', !good || last); $('l-score').focus({ preventScroll: true });
  }
  function score() { $('l-score').textContent = t('q_done', { n: iso(Q.ok), k: iso(Q.total) }); $('l-weak').textContent = Q.weak.length ? t('l_weak', { list: iso(Q.weak.join('  ')) }) : ''; }
  /* delete what the course remembers; until the next answer it can be brought back */
  let lost = null; const progress = () => { const some = S.done.length > 0 || Object.keys(S.w).length > 0; if (some) lost = null; $('l-reset-box').hidden = !some && !lost; $('l-reset').textContent = t(lost ? 'undo' : 'reset_progress'); };
  $('l-reset').onclick = () => { if (lost) { Object.assign(S, lost); lost = null; } else { lost = { done: S.done, w: S.w, lesson: S.lesson }; Object.assign(S, { done: [], w: {}, lesson: 0 }); } options(); lesson(); keep(); progress(); };
  two('l-two', tapSign); $('l-start').onclick = $('l-again').onclick = begin; $('l-next').onclick = next; $('l-hear').onclick = () => { if (Q && Q.at < Q.list.length) hear(Q.list[Q.at].c); }; $('l-show').onchange = () => { S.show = $('l-show').checked; if (Q && Q.state === 'ask') hint(); keep(); };
  const goTo = (n) => { S.lesson = n; options(); lesson(); keep(); }; $('l-pick').onchange = () => goTo(Number($('l-pick').value)); $('l-on').onclick = () => { goTo(Math.min(S.lesson + 1, M.LESSONS.length - 1)); $('l-start').focus({ preventScroll: true }); };
  Array.from($('l-how').children).forEach((b) => { b.onclick = () => { S.how = b.dataset.v; how(); keep(); if (Q && Q.state !== 'end') begin(); }; });

  /* ---------------- the table ---------------- */
  const cell = (c, code, name) => { const b = el('button', { type: 'button', class: 'mc-cell', 'aria-label': (name || c) + ': ' + spoken(code) }, el('b', { text: name || c, dir: name ? 'auto' : 'ltr' }), sig(code)); b.onclick = () => play([{ ch: c, code }], { show: (i) => b.classList.toggle('now', i >= 0) }); return b; };
  const grid = (list) => el('div', { class: 'mc-grid no-i18n' }, ...list.map((c) => cell(c, M.CODE[c]))), SIG = [['sg_ka', '-.-.-'], ['sg_k', '-.-'], ['sg_as', '.-...'], ['sg_sn', '...-.'], ['sg_hh', '........'], ['sg_sk', '...-.-'], ['sg_sos', '...---...']];
  function table() {
    const h = (k) => el('h2', { text: t(k) }), O = M.ORDER;
    $('tab').replaceChildren(h('tab_letters'), grid(O.letters), h('t_nums'), grid(O.figures), h('g_pun'), grid(O.marks), h('t_signs'), el('div', { class: 'mc-grid names' }, ...SIG.map(([k, c]) => cell(k, c, t(k)))), h('t_more'), grid(O.more)); $('k-chart').replaceChildren(grid(O.letters.slice(0, 26).concat(O.figures)));
  }
  $('tab-print').onclick = () => { stop(); window.print(); };

  /* ---------------- parts and languages ---------------- */
  const fit = () => [T, C, B, D].forEach(grow), paper = () => { document.body.dataset.part = S.view; }, go = (v) => { S.view = v; paper(); EDU.pane.view(v); keep(); setTimeout(fit, 0); };        /* on paper: only the part that is open */
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.edu-views [data-view]'); if (!b) { if (now() === 'v_key' || now() === 'tab_learn') audio(); return; } stop(); clearTimeout(wait); S.view = b.getAttribute('data-view'); if (VIEWS[location.hash.slice(1).toLowerCase()]) history.replaceState(null, '', location.pathname + location.search); paper(); keep(); fit(); if (S.view === 'v_key' || S.view === 'tab_learn') audio(); });
  /* a text box cannot run on to the next page: on paper its words stand as plain text */
  window.addEventListener('beforeprint', () => { [['pt', T], ['pb', B], ['pc', D]].forEach(([i, a]) => { $(i).textContent = a.value; }); $('pm').replaceChildren(...loose(C.value).split(/(\s+|\/+)/).filter(Boolean).map((x) => (/[\s/]/.test(x) ? document.createTextNode(x) : el('span', { text: x })))); });        /* the code of one letter stays in one line */
  window.addEventListener('resize', fit); function address() { const h = location.hash.slice(1).toLowerCase(); if (h === 'hex' || h === 'binary') rewrite(h === 'hex' ? 'hex' : 'bin'); return VIEWS[h] || ''; } window.addEventListener('hashchange', () => { const v = address(); if (v) go(v); });
  const choose = (id, list, v) => { $(id).replaceChildren(...list.map(([k, w]) => el('option', { value: String(k), text: w }))); $(id).value = String(v); };
  const HOW = M.write('ab c').list;
  function words() {
    [['t-copy', 'copy', 'type_text'], ['m-copy', 'copy', 'l_morse'], ['b-copy', 'copy', 'type_text'], ['c-copy', 'copy', 'l_code'], ['k-copy', 'copy', 'k_res'], ['t-clear', 'clear', 'type_text'], ['m-clear', 'clear', 'l_morse'], ['b-clear', 'clear', 'type_text'], ['c-clear', 'clear', 'l_code'], ['k-clear', 'clear', 'k_res']].forEach(([i, a, b]) => { const s = t(a) + ': ' + t(b); $(i).setAttribute('aria-label', s); $(i).title = t(a); }); $('p-wav').setAttribute('aria-label', t('save_wav')); $('p-wav').title = t('save_wav');
    choose('m-style', Object.keys(M.STYLES).map((k) => [k, M.spell(HOW, k).replace(/ /g, '\u00a0')]), S.style); choose('p-gap', GAPS.map((g) => [g, g === 1 ? t('sp_normal') : t('gap_n', { n: g })]), S.gap); choose('k-pace', [['quick', t('p_quick')], ['mid', t('p_mid')], ['slow', t('p_slow')]], S.pace);
    speed(); button(); mode(); how(); options(); progress(); table(); result(); paint(); paint2(); if (!Q) lesson(); else if (Q.state === 'end') score(); else { asked(); if (Q.state !== 'ask') said(); }
  }
  $('p-wpm').value = S.wpm; $('p-hz').value = S.hz; $('c-sep').checked = S.sep; $('l-show').checked = S.show; pace(); EDU.onLang(words); words(); go(address() || S.view); beat();
  window.__appTest = { M, S: () => S, L: () => L, K: () => K, Q: () => Q, box, run: () => run, ac: () => ac, words };
})();
