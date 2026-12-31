/* Land Area Converter outside India (AGENTS.md "Outside India"): window.LAND_WORLD, only there. No states, bigha, cent, guntha or ground:
   the units everybody has, more shapes (rooms added together, L-shape, circle), the visitor's money. Loaded after data.js and before calc.js. */
(function () {
  'use strict';
  if (!window.EDU || !EDU.abroad) return;
  var D = window.LAND_DATA, R = EDU.region, M2 = 1 / D.SQM, X = window.APP_WORLD;
  /* where homes and plots are usually advertised in square feet the tool opens in feet, everywhere else in metres; one tap changes it */
  var FEET = ' US GB CA IE HK SG MY AE PK BD LK JM TT BB BS BZ LR '.indexOf(' ' + R.c + ' ') >= 0;
  var AMERICAN = R.tag === 'en-US', SOCCER = ' CA AU NZ '.indexOf(' ' + R.c + ' ') >= 0;

  D.STD = [
    { id: 'sqft', f: 1 }, { id: 'sqyd', f: 9 }, { id: 'sqm', f: M2 }, { id: 'acre', f: 43560 }, { id: 'hectare', f: 10000 * M2 },
    { id: 'are', f: 100 * M2 }, { id: 'sqin', f: 1 / 144 }, { id: 'sqkm', f: 1e6 * M2 }, { id: 'sqmi', f: 640 * 43560 }
  ];
  D.STATES = [{ id: 'other', main: null, units: [], chain: [], pri: FEET ? ['sqft', 'sqyd', 'sqm', 'acre', 'hectare'] : ['sqm', 'hectare', 'are', 'sqft', 'acre'], def: FEET ? 'acre' : 'hectare' }];
  D.LANG_STATE = {};
  /* sizes from the rules of each game: tennis 78 × 36 ft (doubles), table tennis 2.74 × 1.525 m, basketball 28 × 15 m (NBA 94 × 50 ft), football 105 × 68 m, American football 360 × 160 ft with end zones */
  D.COMPARE = R.c === 'US' ? [
    { id: 'tt', f: 2.74 * 1.525 * M2, icon: '🏓' }, { id: 'tennis', f: 78 * 36, icon: '🎾' }, { id: 'basket', f: 94 * 50, icon: '🏀' }, { id: 'football', f: 360 * 160, icon: '🏈' }
  ] : [
    { id: 'tt', f: 2.74 * 1.525 * M2, icon: '🏓' }, { id: 'tennis', f: 23.77 * 10.97 * M2, icon: '🎾' }, { id: 'basket', f: 28 * 15 * M2, icon: '🏀' }, { id: 'football', f: 105 * 68 * M2, icon: '⚽' }
  ];

  /* texts: APP_WORLD is written for the United States; <key>_m = the text for countries that measure in metres, <key>_x = for every other country than the US */
  Object.keys(X).forEach(function (k) {
    if (/_m$/.test(k) && X[k.slice(0, -2)] !== undefined) { if (!FEET) X[k.slice(0, -2)] = X[k]; }
    else if (/_x$/.test(k) && X[k.slice(0, -2)] !== undefined) { if (R.c !== 'US') X[k.slice(0, -2)] = X[k]; }
  });
  Object.keys(X).forEach(function (k) {
    if (!AMERICAN) X[k] = X[k].replace(/\b([Mm])eter(s?)\b/g, '$1etre$2');
    if (/^u_/.test(k)) X[k] = X[k].replace(/ /g, '\u00a0');                       // "sq ft" stays on one line
    if (SOCCER) X[k] = X[k].replace(/\bfootball pitch\b/g, 'soccer field');
  });
  /* another language abroad: its own words where they are right here too, the rest in English */
  var OWN = ' shape_label hint_rect hint_tri hint_quad hint_many in_br canvas_label perim perim_note perim_many st_rect st_heron_intro st_quad st_perim len_m pr_rate pr_fill pr_rates_title u_sqft u_sqm u_are u_hectare u_acre u_sqkm ';
  Object.keys(window.APP_STRINGS).forEach(function (L) {
    Object.keys(X).forEach(function (k) { if (L === 'en' || !window.APP_STRINGS[L][k] || OWN.indexOf(' ' + k + ' ') < 0) window.APP_STRINGS[L][k] = X[k]; });
  });

  var home = FEET ? ['1500', '1800'] : ['150', '180'];
  window.LAND_WORLD = {
    key: 'w' + R.cur + '_state', feet: FEET, lu: FEET ? 'ft' : 'm', base: FEET ? 'sqft' : 'sqm', base2: FEET ? 'sqm' : 'sqft',
    also: FEET ? ['acre', 'hectare', 'sqyd', 'sqm'] : ['hectare', 'acre', 'sqft', 'are'],
    shapes: ['rect', 'rooms', 'ell', 'tri', 'circle', 'quad', 'many'],
    plot: FEET ? { len: '30', br: '40', ta: '30', tb: '40', tc: '50', ab: '40', bc: '30', cd: '42', da: '32', ac: '50', ea: '30', eb: '24', ec: '12', ed: '10', dia: '20' }
      : { len: '12', br: '8', ta: '6', tb: '8', tc: '10', ab: '12', bc: '9', cd: '13', da: '10', ac: '15', ea: '10', eb: '8', ec: '4', ed: '3', dia: '6' },
    many: FEET ? [['30', '40', '50'], ['50', '45', '40']] : [['6', '8', '10'], ['10', '9', '8']],
    rooms: FEET ? [['Living room', '18', '14'], ['Bedroom', '12', '11'], ['Kitchen', '12', '10']] : [['Living room', '5.5', '4'], ['Bedroom', '4', '3.5'], ['Kitchen', '3.5', '3']],
    price: { area: home[0], au: FEET ? 'sqft' : 'sqm', rate: String(EDU.sample(FEET ? 4000 : 40000)), ru: FEET ? 'sqft' : 'sqm',
      aA: home[0], uA: FEET ? 'sqft' : 'sqm', pA: String(EDU.sample(6000000)), aB: home[1], uB: FEET ? 'sqft' : 'sqm', pB: String(EDU.sample(6600000)) },
    /* what only this version keeps: the rooms and the percent for cutting */
    load: function (st, saved, str) {
      var p = saved.plot || {}, rooms = Array.isArray(p.rooms) && p.rooms.length ? p.rooms : this.rooms;
      st.plot.rooms = rooms.slice(0, 30).map(function (r) { r = Array.isArray(r) ? r : []; return [str(r[0], ''), str(r[1], ''), str(r[2], '')]; });
      st.plot.extra = str(p.extra, '');
    },
    money: function (v, nf, sci) {
      var a = Math.abs(v), whole = Math.abs(a - Math.round(a)) < Math.max(1e-9, a * 1e-12) || (!R.d && a >= 100);
      return EDU.cur + (a >= 1e15 ? sci(v) : whole ? nf(Math.round(v), 0) : a < 0.1 ? EDU.fmt(v, { maximumSignificantDigits: 2 }) : EDU.fmt(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    }
  };
})();
