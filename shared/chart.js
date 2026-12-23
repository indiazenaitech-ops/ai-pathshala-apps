/* Printable charts (/charts/<id>/, tools/build_charts.js) and language pages (/learn/<language>/, tools/build_learn.js). The page is complete without this script.
   It only adds: tap (or Enter) on a box to hear it, when the device has a voice for that language. */
(function () {
  'use strict';
  var boxes = [].slice.call(document.querySelectorAll('[data-s]')), hint = document.getElementById('ch-hear');
  if (!boxes.length || !window.EDU || !EDU.getVoices) return;
  var page = (window.EDU_HUB || {}).lang || 'en', code = boxes[0].getAttribute('data-l') || page;
  EDU.getVoices().then(function (voices) {
    if (!EDU.voiceFor(voices, code)) return;
    if (hint) hint.hidden = false;
    var on = null;
    var say = function (el) {
      if (on) on.classList.remove('on');
      on = el; el.classList.add('on');
      /* an empty data-s: say the bold words of the line ("Big / Small" with a pause instead of the stroke) */
      EDU.speak(el.getAttribute('data-s') || el.querySelector('b').textContent.replace(/\s*\/\s*/g, ', '), { lang: code, rate: 0.85, onend: function () { if (on === el) { el.classList.remove('on'); on = null; } } });
    };
    /* one stop for the Tab key, arrow keys move inside the chart: nobody has to press Tab 400 times */
    boxes.forEach(function (el, i) { el.classList.add('ch-tap'); el.setAttribute('tabindex', i ? '-1' : '0'); });
    var root = document.getElementById('app');
    root.addEventListener('click', function (e) { var el = e.target.closest('[data-s]'); if (el && !String(getSelection())) say(el); });
    root.addEventListener('keydown', function (e) {
      var el = e.target.closest && e.target.closest('[data-s]'), i = boxes.indexOf(el);
      if (i < 0) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); say(el); return; }
      var rtl = document.documentElement.dir === 'rtl', to = e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') ? i + 1 : e.key === (rtl ? 'ArrowRight' : 'ArrowLeft') ? i - 1 : -1;
      if (!boxes[to]) return;
      e.preventDefault(); el.setAttribute('tabindex', '-1'); boxes[to].setAttribute('tabindex', '0'); boxes[to].focus();
    });
  });
})();
