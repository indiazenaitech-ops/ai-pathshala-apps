/* What the page knows without touching a device: which system and browser this is, where its settings are, how loud is loud, and how a keyboard looks.
   No page elements here: app.js does the rest. */
(function () {
  'use strict';
  var L = window.MCT = {};

  /* ---------------- system and browser ---------------- */
  var ua = navigator.userAgent || '', pad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  L.os = /iPhone|iPod/.test(ua) || pad ? 'ios' : /Android/.test(ua) ? 'android' : /CrOS/.test(ua) ? 'cros' : /Windows/.test(ua) ? 'win' : /Macintosh|Mac OS X/.test(ua) ? 'mac' : /Linux/.test(ua) ? 'linux' : '';
  L.osName = { ios: pad ? 'iPadOS' : 'iOS', android: 'Android', cros: 'ChromeOS', win: 'Windows', mac: 'macOS', linux: 'Linux', '': '' }[L.os];
  L.browser = 'Browser'; L.version = '';
  [[/Edg(?:A|iOS)?\/(\d+)/, 'Edge'], [/(?:OPR|OPT|Opera)\/(\d+)/, 'Opera'], [/SamsungBrowser\/(\d+)/, 'Samsung Internet'], [/(?:Firefox|FxiOS)\/(\d+)/, 'Firefox'], [/(?:CriOS|Chrome|Chromium)\/(\d+)/, 'Chrome'], [/Version\/(\d+)[^ ]* .*Safari/, 'Safari']]
    .some(function (x) { var m = ua.match(x[0]); if (m) { L.browser = x[1]; L.version = m[1]; } return !!m; });
  /* Windows 10 and 11 call themselves the same: the browser tells them apart when it is asked */
  try {
    navigator.userAgentData.getHighEntropyValues(['platformVersion']).then(function (v) {
      var n = parseInt(v.platformVersion, 10); if (L.os === 'win' && n > 0) L.osName = n >= 13 ? 'Windows 11' : 'Windows 10'; else if (L.os === 'android' && n > 0) L.osName = 'Android ' + n;
    }).catch(function () { });
  } catch (e) { }
  L.phone = L.os === 'ios' || L.os === 'android';

  /* the way through the settings, in the words of the system itself: mic and cam = may the browser use it, in and out = the loudness and which device, bal = the balance between left and right */
  L.path = function (what, os, osName, browser) {
    os = os || L.os; osName = osName || L.osName; browser = browser || L.browser;
    var name = what === 'cam' ? 'Camera' : 'Microphone';
    if (what === 'bal') { if (os === 'ios') return 'Settings > Accessibility > Audio & Visual'; what = 'out'; }
    if (os === 'win') return what === 'in' ? 'Settings > System > Sound > Input' : what === 'out' ? 'Settings > System > Sound' : 'Settings > ' + (osName === 'Windows 10' ? 'Privacy' : 'Privacy & security') + ' > ' + name;
    if (os === 'mac') return what === 'in' ? 'System Settings > Sound > Input' : what === 'out' ? 'System Settings > Sound > Output' : 'System Settings > Privacy & Security > ' + name;
    if (what === 'in' || what === 'out') return '';
    if (os === 'android') return 'Settings > Apps > ' + browser + ' > Permissions';
    if (os === 'cros') return 'Settings > Privacy and security > Privacy controls';
    if (os === 'ios') return browser === 'Safari' ? 'Settings > Apps > Safari > ' + name : 'Settings > Privacy & Security > ' + name;
    return '';
  };

  /* the browser's error, as one of our causes */
  L.why = function (e) {
    var n = (e && e.name) || '';
    if (n === 'NotAllowedError' || n === 'PermissionDeniedError' || n === 'SecurityError') return /system/i.test(e.message || '') ? 'sys' : 'deny';
    if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') return 'none';
    if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') return 'busy';
    return 'other';
  };

  /* ---------------- how loud ----------------
     dB below full scale, averaged over about 45 ms. A voice in a call lies around -35 to -15. */
  var SIL = L.SIL = -65, LOW = L.LOW = -42, LOUD = L.LOUD = -12, ENOUGH = 4;        /* four measurements, a fifth of a second, are more than a click on the table. Too loud is said only when the sound is cut off or close to it. */
  L.pos = function (db) { return db <= SIL ? 0 : db < LOW ? (db - SIL) / (LOW - SIL) / 3 : db < LOUD ? 1 / 3 + (db - LOW) / (LOUD - LOW) / 3 : Math.min(1, 2 / 3 + (db - LOUD) / -LOUD / 3); };
  L.Level = function (now) { this.t0 = now; this.list = []; this.heard = false; this.v = 'wait'; };
  /* wait = nothing yet, silent, low, ok, high. Once a voice was heard, a pause changes nothing. */
  L.Level.prototype.push = function (db, peak, now) {
    var l = this.list, ok = 0, some = 0, clip = 0; l.push([now, db, peak]); while (l.length && now - l[0][0] > 3000) l.shift();
    l.forEach(function (x) { if (x[1] >= SIL) some++; if (x[1] >= LOW) ok++; if (x[1] >= -8 || x[2] >= .985) clip++; });
    if (ok >= ENOUGH) this.heard = true;
    this.v = clip >= ENOUGH ? 'high' : this.heard ? 'ok' : now - this.t0 < 4500 ? 'wait' : some >= ENOUGH ? 'low' : 'silent';
    return this.v;
  };

  /* ---------------- the keyboard ----------------
     Places in units of one letter key, 15 units for the main block. ANSI = the wide Enter key (India, US), ISO = the tall one with one more key beside the left Shift (UK, most of Europe).
     The names are those of KeyboardEvent.code: they mean the place of a key, whatever letter the person's own layout puts there. */
  var ROWS = [
    ['Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal', '1234567890-='],
    ['KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight', 'QWERTYUIOP[]'],
    ['KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote', "ASDFGHJKL;'"],
    ['KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash', 'ZXCVBNM,./']
  ].map(function (r) { return [r[0].split(' '), r[1].split('')]; });
  L.board = function (o) {
    var K = [], main = 0; function k(c, t, x, y, w, h) { K.push({ c: c, t: t, x: x, y: y, w: w || 1, h: h || 1 }); }
    function row(n, x, y) { ROWS[n][0].forEach(function (c, i) { k(c, ROWS[n][1][i], x + i, y); }); }
    var Y = [0, 1.3, 2.3, 3.3, 4.3, 5.3], i, iso = !!o.iso;
    k('Escape', 'Esc', 0, 0); for (i = 0; i < 12; i++) k('F' + (i + 1), 'F' + (i + 1), 2 + i + Math.floor(i / 4) * .5, 0);
    k('Backquote', '`', 0, Y[1]); row(0, 1, Y[1]); k('Backspace', '\u232B', 13, Y[1], 2);
    k('Tab', 'Tab', 0, Y[2], 1.5); row(1, 1.5, Y[2]);
    k('CapsLock', 'Caps', 0, Y[3], 1.75); row(2, 1.75, Y[3]);
    if (iso) { k('Backslash', '\\', 12.75, Y[3]); k('Enter', '\u21B5', 13.75, Y[2], 1.25, 2); } else { k('Backslash', '\\', 13.5, Y[2], 1.5); k('Enter', '\u21B5', 12.75, Y[3], 2.25); }
    if (iso) { k('ShiftLeft', '\u21E7', 0, Y[4], 1.25); k('IntlBackslash', '<', 1.25, Y[4]); } else k('ShiftLeft', '\u21E7', 0, Y[4], 2.25);
    row(3, 2.25, Y[4]); k('ShiftRight', '\u21E7', 12.25, Y[4], 2.75);
    var low = o.mac ? [['ControlLeft', 'Ctrl', 1.25], ['AltLeft', '\u2325', 1.25], ['MetaLeft', '\u2318', 1.5], ['Space', '', 7], ['MetaRight', '\u2318', 1.5], ['AltRight', '\u2325', 1.25], ['ControlRight', 'Ctrl', 1.25]]
      : [['ControlLeft', 'Ctrl', 1.25], ['MetaLeft', 'Win', 1.25], ['AltLeft', 'Alt', 1.25], ['Space', '', 6.25], ['AltRight', 'Alt', 1.25], ['MetaRight', 'Win', 1.25], ['ContextMenu', '\u2630', 1.25], ['ControlRight', 'Ctrl', 1.25]], x = 0;
    low.forEach(function (q) { k(q[0], q[1], x, Y[5], q[2]); x += q[2]; });
    var w = 15; main = K.length;
    if (o.nav) {
      [['PrintScreen', 'PrtSc', 0, 0], ['ScrollLock', 'ScrLk', 1, 0], ['Pause', 'Pause', 2, 0], ['Insert', 'Ins', 0, 1], ['Home', 'Home', 1, 1], ['PageUp', 'PgUp', 2, 1], ['Delete', 'Del', 0, 2], ['End', 'End', 1, 2], ['PageDown', 'PgDn', 2, 2],
        ['ArrowUp', '\u2191', 1, 4], ['ArrowLeft', '\u2190', 0, 5], ['ArrowDown', '\u2193', 1, 5], ['ArrowRight', '\u2192', 2, 5]].forEach(function (q) { k(q[0], q[1], 15.25 + q[2], Y[q[3]]); }); w = 18.25;
      if (o.pad) {
        [['NumLock', 'Num', 0, 1], ['NumpadDivide', '/', 1, 1], ['NumpadMultiply', '*', 2, 1], ['NumpadSubtract', '-', 3, 1], ['Numpad7', '7', 0, 2], ['Numpad8', '8', 1, 2], ['Numpad9', '9', 2, 2], ['NumpadAdd', '+', 3, 2, 1, 2], ['Numpad4', '4', 0, 3], ['Numpad5', '5', 1, 3], ['Numpad6', '6', 2, 3],
          ['Numpad1', '1', 0, 4], ['Numpad2', '2', 1, 4], ['Numpad3', '3', 2, 4], ['NumpadEnter', '\u21B5', 3, 4, 1, 2], ['Numpad0', '0', 0, 5, 2], ['NumpadDecimal', '.', 2, 5]].forEach(function (q) { k(q[0], q[1], 18.5 + q[2], Y[q[3]], q[4], q[5]); }); w = 22.5;
      }
    }
    return { keys: K, w: w, h: 6.3, main: main };
  };
  /* the keys that write something: the ones a report names when they never arrived */
  L.WRITE = ['Backquote'].concat(ROWS[0][0], ROWS[1][0], ['Backslash'], ROWS[2][0], ROWS[3][0], ['Space', 'Enter', 'Backspace', 'Tab', 'ShiftLeft', 'ShiftRight']);
  var NAMES = L.NAMES = {}; L.board({ nav: true, pad: true }).keys.forEach(function (q) { NAMES[q.c] = q.t; }); NAMES.Space = 'Space'; NAMES.Enter = 'Enter'; NAMES.Backspace = 'Backspace'; NAMES.ShiftLeft = 'Shift (left)'; NAMES.ShiftRight = 'Shift (right)'; NAMES.IntlBackslash = '<';
  NAMES.ControlLeft = 'Ctrl (left)'; NAMES.ControlRight = 'Ctrl (right)'; NAMES.AltLeft = 'Alt (left)'; NAMES.AltRight = 'Alt (right)'; NAMES.CapsLock = 'Caps Lock'; NAMES.ContextMenu = 'Menu'; NAMES.NumpadEnter = 'Enter (number pad)'; NAMES.NumLock = 'Num Lock'; NAMES.ScrollLock = 'Scroll Lock'; NAMES.PrintScreen = 'Print Screen';
  if (L.os === 'mac') { NAMES.MetaLeft = 'Cmd (left)'; NAMES.MetaRight = 'Cmd (right)'; NAMES.AltLeft = 'Option (left)'; NAMES.AltRight = 'Option (right)'; } else { NAMES.MetaLeft = L.os === 'win' ? 'Windows' : 'Meta'; NAMES.MetaRight = NAMES.MetaLeft; }
  L.isMod = function (c) { return /^(Control|Shift|Alt|Meta)(Left|Right)$/.test(c); };
})();
