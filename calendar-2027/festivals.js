/* calendar-2027/festivals/ (tools/build_festivals.js): how many days are left, worked out here with the person's own day, and the next festival on top. */
(function () {
  'use strict';
  var DAY = 864e5, now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()), $$ = EDU.$$, next = null;
  function day(s) { var p = s.split('-'); return Math.round((Date.UTC(+p[0], p[1] - 1, +p[2]) - today) / DAY); }
  function words(a, b) {
    if (a <= 0 && b >= 0) return EDU.t('fe_today');
    if (a === 1) return EDU.t('fe_tom');
    if (b === -1) return EDU.t('fe_yes');
    return a > 0 ? EDU.t('fe_in', { n: a }) : EDU.t('fe_ago', { n: -b });
  }
  $$('.fe-left').forEach(function (s) {
    var a = day(s.getAttribute('data-day')), b = s.hasAttribute('data-till') ? day(s.getAttribute('data-till')) : a;
    s.textContent = words(a, b);
  });
  $$('.fe-day').forEach(function (x) {
    var over = day(x.getAttribute('data-day')) < 0;
    x.classList.toggle('is-over', over);
    if (!over && !next) next = x;
  });
  var box = document.getElementById('fe-next');
  if (!box) return;
  if (!next) { box.hidden = true; return; }
  var a = document.createElement('a'), h = document.createElement('b');
  a.href = '#' + next.id;
  h.textContent = box.getAttribute('data-h') + ': ' + document.querySelector('.fe-jump a[href="#' + next.id + '"] b').textContent;
  a.appendChild(h);
  a.appendChild(next.querySelector('.fe-date').cloneNode(true));
  box.appendChild(a);
})();
