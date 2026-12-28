/* The converter box in the Kruti Dev guide (HTML: guides/_build/kruti.js; engine: apps/krutidev-unicode/convert.js, the same as in the tool). Nothing is sent anywhere. */
(function () {
  'use strict';
  var K = window.KRUTI, box = document.getElementById('convert'), $ = function (id) { return document.getElementById(id); };
  if (!K || !box) return;
  var D = JSON.parse($('g-kd-s').textContent), T = D.t, M = K.MARK, input = $('g-kd-in'), out = $('g-kd-out'), st = $('g-kd-st'), keep = $('g-kd-keep'), dir = 'k2u', result = '', timer = 0;
  function span(cls, text) { var e = document.createElement(cls === 'g-kd-bad' ? 'mark' : 'span'); e.className = cls; e.textContent = text; return e; }
  function sum(o) { return Object.keys(o).reduce(function (n, k) { return n + o[k]; }, 0); }
  function show() {
    clearTimeout(timer); timer = 0;
    var r = (dir === 'k2u' ? K.toUnicode : K.toKruti)(input.value, { keepEnglish: keep.checked, sanskrit: false, keepWords: '' }), bad = false, part = '';
    result = r.text; out.textContent = '';
    if (!result) { out.appendChild(span('muted', T.empty_out)); st.textContent = ''; return; }
    function flush() { if (part) out.appendChild(bad ? span('g-kd-bad', part) : document.createTextNode(part)); part = ''; }
    for (var i = 0; i < r.marked.length; i++) {
      var c = r.marked.charAt(i);
      if (c === M.US) { flush(); bad = true; } else if (c === M.UE) { flush(); bad = false; }
      else if (c !== M.KS && c !== M.KE && c !== M.AS && c !== M.AE) part += c;
    }
    flush();
    var n = sum(r.unknown), near = Object.keys(r.approx);
    st.textContent = n ? '⚠️ ' + T.status_unknown.replace('{n}', n) : near.length ? '⚠️ ' + T.hint_approx + ' ' + near.join(' ') : '✓ ' + T.status_ok;
  }
  function turn(to) {
    dir = to; var k = to === 'k2u';
    [].forEach.call(box.querySelectorAll('[data-dir]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-dir') === to)); });
    $('g-kd-inl').textContent = k ? T.in_k : T.in_u; $('g-kd-outl').textContent = k ? T.out_u : T.out_k; input.placeholder = k ? T.ph_k : T.ph_u;
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-dir]'); if (!b || b.getAttribute('data-dir') === dir) return;
    var was = result; turn(b.getAttribute('data-dir')); if (was) input.value = was; show();
  });
  input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(show, input.value.length > 30000 ? 450 : 90); });
  /* pasted Unicode text while "Kruti Dev to Unicode" is chosen: the person wants the other way */
  input.addEventListener('paste', function () { setTimeout(function () { if (dir === 'k2u' && K.devanagariShare(input.value) > .3) { turn('u2k'); EDU.toast(T.auto_u2k); show(); } }, 0); });
  keep.addEventListener('change', show);
  $('g-kd-ex').addEventListener('click', function () { input.value = D.sample[dir === 'k2u' ? 0 : 1]; show(); });
  $('g-kd-copy').addEventListener('click', function () { if (timer) show(); if (result) EDU.copy(result); else EDU.toast(T.nothing); });
  if (input.value) show();                       /* the browser kept the text after Back */
})();
