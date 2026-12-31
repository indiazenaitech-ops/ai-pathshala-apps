/* Report Card Maker outside India (AGENTS.md "Outside India"): window.MRC_WORLD, only there. A grade scale the teacher edits (A to F to start with), the teacher's own names for the terms,
   no ranks and no pass or fail unless somebody wants them, excused subjects, extra credit, earlier terms beside the new one, Letter paper where people print on it.
   Loaded after strings.js and content.js, before app.js. */
(function () {
  'use strict';
  if (!window.EDU || !EDU.abroad) return;
  var R = EDU.region, X = window.APP_WORLD, US = R.tag === 'en-US', british = R.c === 'GB' || R.c === 'IE', YEAR = { GB: 1, NZ: 1, AU: 0 }, year = Object.prototype.hasOwnProperty.call(YEAR, R.c);
  /* texts: APP_WORLD is written for the United States. Elsewhere people say marks and maths (in Canada marks and math); <key>_y = where a class is a "Year", <key>_g = the names of the terms in Britain and Ireland */
  if (!US) Object.keys(X).forEach(function (k) {
    X[k] = X[k].replace(/\bscore(s?)\b/g, 'mark$1').replace(/\bScore(s?)\b/g, 'Mark$1').replace(/\bMath\b/g, R.c === 'CA' ? 'Math' : 'Maths').replace(/\bpassing grade\b/g, 'pass mark').replace(/\bPassing grade\b/g, 'Pass mark');
  });
  [[!US, '_x'], [year, '_y'], [british, '_g']].forEach(function (v) {
    if (v[0]) Object.keys(X).forEach(function (k) { if (k.slice(-2) === v[1]) X[k.slice(0, -2)] = X[k]; });
  });
  if (R.c === 'IE') X.class_name_ph = 'e.g. 5th Class';
  /* another language abroad: its own words where they are right here too, the rest in English */
  var OWN = ' new_class delete_class print_sheet confirm_delete_class confirm_remove_subject tab_marks tab_analysis term pass_pct err_pass rule_each rule_hint max_marks err_maxmarks legend_bad legend_low mk_summary mk_summary_none an_incomplete no_data ' +
    'subject_analysis col_passed pass_rule_each pass_rule_overall all_passed remarks remarks_ph auto_remarks auto_done rc_obtained rc_total sheet_title an_pass ';
  Object.keys(window.APP_STRINGS).forEach(function (L) {
    Object.keys(X).forEach(function (k) { if (L === 'en' || !window.APP_STRINGS[L][k] || OWN.indexOf(' ' + k + ' ') < 0) window.APP_STRINGS[L][k] = X[k]; });
  });

  /* ---------------- grade scales: only starting points, the teacher changes them ---------------- */
  var S = function (rows) { return rows.map(function (r) { return { g: r[0], min: r[1], d: r[2] || '' }; }); };
  var PRESETS = {
    af: S([['A', 90, 'Excellent'], ['B', 80, 'Good'], ['C', 70, 'Satisfactory'], ['D', 60, 'Needs improvement'], ['F', 0, 'Not yet passing']]),
    pm: S([['A+', 97], ['A', 93], ['A-', 90], ['B+', 87], ['B', 83], ['B-', 80], ['C+', 77], ['C', 73], ['C-', 70], ['D+', 67], ['D', 63], ['D-', 60], ['F', 0]]),
    lv: S([['4', 90, 'Exceeds the standard'], ['3', 75, 'Meets the standard'], ['2', 60, 'Approaching the standard'], ['1', 0, 'Beginning']]),
    es: S([['E', 90, 'Excellent'], ['S', 70, 'Satisfactory'], ['N', 0, 'Needs improvement']]),
    num: S([['1', 90, 'Very good'], ['2', 80, 'Good'], ['3', 65, 'Satisfactory'], ['4', 50, 'Sufficient'], ['5', 25, 'Poor'], ['6', 0, 'Very poor']])
  };
  function copy(rows) { return rows.map(function (r) { return { g: r.g, min: r.min, d: r.d }; }); }
  function fixScale(s) {
    if (!Array.isArray(s)) return copy(PRESETS.af);
    s = s.filter(function (r) { return r && typeof r === 'object'; }).slice(0, 20).map(function (r) {
      var m = parseFloat(r.min); return { g: String(r.g == null ? '' : r.g).slice(0, 8), min: isFinite(m) ? Math.min(100, Math.max(0, m)) : 0, d: String(r.d == null ? '' : r.d).slice(0, 40) };
    });
    return usable(s).length >= 2 ? s : copy(PRESETS.af);
  }
  /* highest first, without unfinished rows */
  function usable(s) { return s.filter(function (r) { return r.g.trim(); }).sort(function (a, b) { return b.min - a.min; }); }
  /* five colours: by the letter when it is a scale of letters from A, else by the place in the scale */
  function colours(rows) {
    var abc = rows.every(function (r) { return /^[A-GU][*+\-−–]?$/i.test(r.g.trim()); }) && /^a/i.test(rows[0].g.trim()), n = rows.length;
    return rows.map(function (r, i) {
      if (abc) { var k = 'ABCD'.indexOf(r.g.trim().charAt(0).toUpperCase()); return ['ga', 'gb', 'gc', 'gd'][k] || 'ge'; }
      return ['ga', 'gb', 'gc', 'gd', 'ge'][n < 2 ? 0 : Math.round(i * 4 / (n - 1))];
    });
  }
  /* the scale as app.js wants it; the lowest grade takes everything below. dec = how many decimals the percentages on the card have, so that the ranges leave no gap */
  function grades(scale, dec) {
    var rows = usable(scale); if (rows.length < 2) rows = usable(PRESETS.af);
    var f = Math.pow(10, dec), cl = colours(rows), up = function (v) { return Math.ceil(v * f - 1e-9) / f; };
    return rows.map(function (r, i) {
      var lo = i === rows.length - 1 ? 0 : up(r.min), hi = i ? Math.round(up(rows[i - 1].min) * f - 1) / f : 100, n = function (v) { return EDU.fmt(v, { maximumFractionDigits: 2 }); };
      return { g: r.g.trim(), min: i === rows.length - 1 ? -Infinity : r.min, range: hi <= lo ? n(lo) : n(lo) + '–' + n(hi), cls: cl[i], d: r.d.trim() };
    });
  }
  /* what counts as passing to begin with: everything above the lowest grade; from 1 to 6 it is 4 and better */
  function passOf(scale) {
    var s = usable(scale), four = s.length === 6 && s[0].g.trim() === '1' && s[5].g.trim() === '6' ? s[3] : null;
    return four ? four.min : s.length > 1 ? s[s.length - 2].min : 50;
  }
  function presetOf(scale) { var j = JSON.stringify(scale); return Object.keys(PRESETS).filter(function (k) { return JSON.stringify(PRESETS[k]) === j; })[0] || 'own'; }

  /* ---------------- the sample class ---------------- */
  var now = new Date(), y = now.getFullYear() - (now.getMonth() >= 6 ? 0 : 1), span = y + '-' + String((y + 1) % 100 + 100).slice(1);        /* school years begin in different months: only the names we know carry a year */
  var MATH = US || R.c === 'CA' ? 'Math' : R.c === 'GB' || year || british ? 'Maths' : 'Mathematics';
  window.MRC_WORLD = {
    presets: Object.keys(PRESETS), preset: function (k) { return copy(PRESETS[k]); }, presetOf: presetOf, fixScale: fixScale, grades: grades, passOf: passOf, usable: usable,
    paper: R.p ? 'letter' : 'a4', signs: british ? 'Class teacher, Head teacher, Parent or carer' : 'Teacher, Principal, Parent or guardian',
    content: {
      cls: year ? 'Year ' + (5 + YEAR[R.c]) : R.c === 'IE' ? '5th Class' : 'Grade 5', term: US ? 'Quarter 1, ' + span : british ? 'Autumn Term ' + y : 'Term 1',
      subjects: US ? ['Reading', 'Writing', 'Math', 'Science', 'Social Studies', 'Art'] : ['English', MATH, 'Science', 'History', 'Geography', 'Art'],
      students: ['Emma Baker', 'Noah Fisher', 'Sofia Reyes', 'Omar Haddad', 'Olivia Brooks', 'Ethan Cole', 'Grace Kim', 'Lucas Meyer'],
      marks: [[92, 88, 95, 91, 89, 97], [78, 74, 85, 82, 80, 90], [96, 94, 91, 97, 95, 98], [71, 68, 79, 75, 73, 84], [85, 90, 82, 88, 86, 93], [64, 58, 70, 66, 72, 81], [89, 86, 97, 94, 90, 'EX'], [55, 52, 48, 61, 57, 75]],
      present: [44, 45, 43, 41, 45, 39, 44, 36], days: 45,
      remarks: ['Excellent work. Keep it up!', 'Works hard and is kind to others.', 'Takes an active part in class.', 'Good progress this term.', 'Would benefit from reading every day.', 'Should practise number facts at home.', 'Is ready for more challenging work.', 'Please contact me to talk about next steps.'],
      auto: {
        a: 'Excellent work this term. Keep it up!',
        b: 'Very good work. A little more review at home will lead to the top.',
        c: 'Good effort. More practice will make the basics secure.',
        d: 'Can do better. Daily practice and asking for help in class will make a difference.',
        e: 'Needs extra support. Please contact me so that we can make a plan together.'
      }
    }
  };
  if (US) window.MRC_WORLD.content.remarks[5] = 'Should practice math facts at home.';
})();
