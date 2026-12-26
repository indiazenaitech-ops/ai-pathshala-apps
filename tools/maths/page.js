/* What a maths lesson does in the browser: "try your own numbers" and practice questions. The page is complete without it. Part of shared/maths.js (tools/build_maths.js). */
(function () {
  'use strict';
  var C = window.EDU_HUB && window.EDU_HUB.m, M = window.MATHS; if (!C || !window.EDU || !document.getElementById('mx-try')) return;
  var $ = EDU.$, el = EDU.el, L = M.L[C.id], U = C.ui, tryBox = $('#mx-try'), quiz = $('#mx-quiz');
  function fill(s, v) { return s.replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }); }
  /* the digits of any Indian script, spaces and commas */
  function num(s) { s = String(s).replace(/[\s,]/g, '').replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯۰-۹٠-٩]/g, function (c) { var n = c.charCodeAt(0); return n >= 0x6f0 && n <= 0x6f9 ? n - 0x6f0 : n >= 0x660 && n <= 0x669 ? n - 0x660 : (n & 127) - 0x66; }); return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; }
  function steps(p) { return '<ol class="mx-steps">' + M.steps(C.id, C.tx, p, C.days).map(function (s) { return '<li' + (s.end ? ' class="end"' : '') + '><span>' + s.h + '</span></li>'; }).join('') + '</ol>'; }

  /* ---- an abacus to touch ---- */
  if (C.id === 'abacus') (function () {
    var N = 7, now = 0, box = el('div', { class: 'mx-touch' }), say = el('output', { class: 'mx-big', 'aria-live': 'polite' });
    function draw(focus) { box.innerHTML = M.abacus(now, N, true); say.innerHTML = M.esc(U.abacus_now) + ' <bdi>' + now + '</bdi>'; if (focus) { var g = box.querySelector(focus); if (g) g.focus(); } }
    function move(g) {
      var r = +g.getAttribute('data-r'), b = +g.getAttribute('data-b'), u = Math.pow(10, N - 1 - r), d = Math.floor(now / u) % 10, up = d > 4 ? 5 : 0, lo = d % 5;
      if (!b) up = 5 - up; else lo = b <= lo ? b - 1 : b;          /* a bead takes those between it and the bar along */
      now += (up + lo - d) * u; draw('[data-r="' + r + '"][data-b="' + b + '"]');
    }
    box.addEventListener('click', function (e) { var g = e.target.closest('.bd'); if (g) move(g); });
    box.addEventListener('keydown', function (e) { var g = e.target.closest && e.target.closest('.bd'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); move(g); } });
    tryBox.appendChild(el('p', { class: 'muted', text: U.abacus_help })); tryBox.appendChild(box); tryBox.appendChild(say); tryBox.appendChild(el('button', { type: 'button', class: 'btn', text: U.abacus_clear, onclick: function () { now = 0; draw(); } })); tryBox.appendChild(el('hr')); draw();
  })();

  /* ---- own numbers ---- */
  (function () {
    var form = el('form', { class: 'mx-form', novalidate: '' }), out = el('div', { class: 'mx-out', 'aria-live': 'polite' }), first = L.from ? L.from(L.ex[0]) : L.ex[0], inputs = {};
    L.fields.forEach(function (f) {
      var id = 'mx-' + f[0], i;
      if (Array.isArray(f[2])) { i = el('select', { id: id }); f[2].forEach(function (o) { i.appendChild(el('option', { value: String(o[0]), text: o[1] })); }); }
      else i = el('input', f[2] === 'date' ? { id: id, type: 'date', min: '1800-01-01', max: '2199-12-31' } : { id: id, type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '9' });
      i.value = String(first[f[0]] === undefined ? '' : first[f[0]]); inputs[f[0]] = i;
      form.appendChild(el('label', { class: 'field', for: id }, el('span', { text: U[f[1]] }), i));
    });
    form.appendChild(el('button', { type: 'submit', class: 'btn btn-primary', text: U.b_show }));
    function bad(msg, i) { out.innerHTML = '<p class="mx-bad" role="alert">' + M.esc(msg) + '</p>'; if (i) i.focus(); }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var v = {};
      for (var k = 0; k < L.fields.length; k++) { var f = L.fields[k], i = inputs[f[0]]; if (f[2] === 'date') { v[f[0]] = i.value; continue; } v[f[0]] = num(i.value); if (!Array.isArray(f[2]) && !(v[f[0]] >= f[2] && v[f[0]] <= f[3] && v[f[0]] % 1 === 0)) return bad(fill(U.bad, { min: f[2], max: f[3] }), i); }
      var p = L.make ? L.make(v) : v; if (typeof p === 'string') return bad(fill(U[p], v), inputs[L.fields.filter(function (f) { return !Array.isArray(f[2]); })[0][0]]);
      out.innerHTML = '<div class="mx-ex">' + (L.pic ? L.pic(p) : '') + steps(p) + '</div>';
    });
    tryBox.appendChild(form); tryBox.appendChild(out);
  })();

  /* ---- practice: the questions get harder after five right ones ---- */
  (function () {
    var ok = 0, n = 0, p, done, q = el('div', { class: 'mx-q', id: 'mx-q', tabindex: '-1' }), ans = el('div', { class: 'mx-ans' }), res = el('div', { class: 'mx-res', 'aria-live': 'polite' }), score = el('p', { class: 'muted mx-score' });
    function end(right) {
      if (done) return; done = true; n++; if (right) ok++;
      res.innerHTML = '<p class="' + (right ? 'mx-ok' : 'mx-bad') + '">' + (right ? '✓ ' : '✗ ') + M.esc(right ? U.right : U.wrong) + '</p>' + steps(p); score.textContent = fill(U.score, { r: ok, n: n });
      var b = el('button', { type: 'button', class: 'btn btn-primary', text: U.b_next, onclick: function () { next(true); } }); res.appendChild(b); b.focus({ preventScroll: true });
    }
    function buttons(list, right) { list.forEach(function (x) { ans.appendChild(el('button', { type: 'button', class: 'btn', text: x[1], onclick: function () { end(x[0] === right); } })); }); }
    function next(focus) {
      var was = JSON.stringify(p), t = 0; do p = L.gen(ok < 5 ? 1 : ok < 10 ? 2 : 3); while (JSON.stringify(p) === was && t++ < 10);
      done = false; res.innerHTML = ''; ans.innerHTML = ''; q.innerHTML = '<p>' + M.question(C.id, C.tx, p, C.days) + '</p>' + (L.asks ? L.pic(p, true) : '');
      var a = L.solve(p).answer;
      if (L.yesno || L.days) {
        buttons(L.yesno ? [[true, U.yes], [false, U.no]] : C.days.map(function (d, i) { return [i, d]; }), a); ans.setAttribute('role', 'group'); ans.setAttribute('aria-labelledby', 'mx-q');
        if (focus) q.focus({ preventScroll: true }); return;          /* the question, not the first answer: a held Enter must not answer it */
      }
      var two = a && typeof a === 'object', f = el('form', { class: 'mx-form', novalidate: '' }), i = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', id: 'mx-ans', 'aria-describedby': 'mx-q', maxlength: '12' }), r = two && el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', id: 'mx-rest', 'aria-describedby': 'mx-q', maxlength: '2' });
      f.appendChild(el('label', { class: 'field', for: 'mx-ans' }, el('span', { text: U.your_answer }), i)); if (two) f.appendChild(el('label', { class: 'field', for: 'mx-rest' }, el('span', { text: U.remainder }), r)); f.appendChild(el('button', { type: 'submit', class: 'btn btn-primary', text: U.b_check }));
      f.addEventListener('submit', function (e) { e.preventDefault(); if (!i.value.trim()) { i.focus(); return; } if (two && !r.value.trim()) { r.focus(); return; } end(two ? num(i.value) === a.q && num(r.value) === a.r : Math.abs(num(i.value) - a) < 1e-9); });
      ans.appendChild(f); if (focus) i.focus();
    }
    [q, ans, res, score].forEach(function (x) { quiz.appendChild(x); }); next();
  })();
})();
