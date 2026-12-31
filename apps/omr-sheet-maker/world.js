/* OMR Sheet Maker outside India (AGENTS.md "Outside India"): window.OMR_WORLD, only there. A bubble answer sheet by its size, no Indian exam. Loaded after strings.js and before app.js. */
(function () {
  'use strict';
  if (!window.EDU || !EDU.abroad) return;
  var R = EDU.region, X = window.APP_WORLD;
  /* texts: APP_WORLD is written for the United States; <key>_x = for the countries that write "practise" and give marks */
  Object.keys(X).forEach(function (k) { if (/_x$/.test(k) && R.tag !== 'en-US') X[k.slice(0, -2)] = X[k]; });
  /* another language abroad: its own words where they are right here too, the rest in English */
  var OWN = ' tab_practice f_school f_title f_instr lbl_sign_c lbl_sign_i instr_default h_marking m_same m_pos m_neg key_help stencil_tip tip3 tip7 ';
  Object.keys(window.APP_STRINGS).forEach(function (L) {
    Object.keys(X).forEach(function (k) { if (L === 'en' || !window.APP_STRINGS[L][k] || OWN.indexOf(' ' + k + ' ') < 0) window.APP_STRINGS[L][k] = X[k]; });
  });
  function size(n, min, title) { return { id: 'w' + n, key: 'w_pre', n: n, title: title, min: min, pos: 1, neg: 0 }; }
  window.OMR_WORLD = {
    papers: { letter: [215.9, 279.4, 'letter', 'US Letter'], a4: [210, 297, 'A4', 'A4'] },
    paper: R.p ? 'letter' : 'a4',
    presets: [size(10, 10, 'w_quiz'), size(20, 20, 'w_quiz'), size(25, 25, 'w_quiz'), size(50, 50, 'def_title'), size(75, 75, 'def_title'), size(100, 90, 'def_title'),
      { id: 'w100s', key: 'w_pre_sec', n: 100, title: 'def_title', min: 90, pos: 1, neg: 0, secs: [['sec_n', 25], ['sec_n', 25], ['sec_n', 25], ['sec_n', 25]] }],
    def: function () {
      return { v: 1, n: 50, opts: 4, lab: 'abc', start: 1, secOn: false, secs: [], school: '', title: '', titleKey: 'def_title', instr: '',
        f: { name: true, roll: true, digits: 6, cls: true, subj: false, date: true, tid: false, score: true, sign: false, instr: true }, copies: 1, minutes: 50, preset: '' };
    }
  };
})();
