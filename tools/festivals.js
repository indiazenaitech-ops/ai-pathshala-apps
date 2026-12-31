/* The festival dates page, calendar-2027/festivals/ in 12 languages: which days are on it, in which order, and their texts put together.
 * Days, names and the marks "holiday" and "moon" come from apps/holiday-planner (correct a date there); texts: tools/festivals/a.js, b.js, c.js;
 * pages: tools/build_festivals.js; "days left": calendar-2027/festivals.js. For a new year: the order of the government first (tools/calendar.js), then
 * SURE below tells which sentences no longer fit. */
'use strict';
const C = require('./calendar'), { YEAR, LANGS } = C, DIR = C.DIR, ID = 'festivals', T = Object.assign({}, require('./festivals/a'), require('./festivals/b'), require('./festivals/c'));
/* id in the planner's list, address on the page (the same in every language), sign, st = the state decides whether central offices close
   (12 days from which each state gets three; the order of 16 July 2026, paragraph 3), fix = always on the same date, so people ask for the weekday */
const DAYS = [['sank', 'makar-sankranti', '🪁', 'st'], ['pong', 'pongal', '🌾', 'st'], ['rep', 'republic-day', '🎖️', 'fix'], ['bas', 'basant-panchami', '📚', 'st'], ['mshi', 'maha-shivratri', '🔱', 'st'], ['fitr', 'eid-ul-fitr', '🌙'],
  ['hdah', 'holika-dahan', '🔥'], ['holi', 'holi', '🎨', 'st'], ['gfri', 'good-friday', '✝️'], ['east', 'easter', '🕊️'], ['ugadi', 'ugadi-gudi-padwa', '🥭', 'st'], ['vais', 'baisakhi-vishu', '🌾', 'st'], ['bihu', 'bengali-new-year', '🥁', 'st'],
  ['ram', 'ram-navami', '🏹', 'st'], ['mahv', 'mahavir-jayanti', '🙏'], ['zuha', 'bakrid', '🌙'], ['budh', 'buddha-purnima', '🌸'], ['muh', 'muharram', '🕌'], ['rath', 'rath-yatra', '🛕', 'st'], ['ind', 'independence-day', '🎖️', 'fix'],
  ['milad', 'milad-un-nabi', '🌙'], ['rakh', 'raksha-bandhan', '🎗️'], ['jan', 'janmashtami', '🦚', 'st'], ['gane', 'ganesh-chaturthi', '🌺', 'st'], ['onam', 'onam', '🌼', 'st'], ['gan', 'gandhi-jayanti', '👓', 'fix'], ['sap', 'durga-puja', '🌺', '', 'mnav'],
  ['duss', 'dussehra', '🏹'], ['karwa', 'karwa-chauth', '🌕', 'st'], ['nark', 'naraka-chaturdashi', '🪔'], ['diw', 'diwali', '🪔'], ['gov', 'govardhan-puja', '⛰️'], ['bhai', 'bhai-dooj', '🎁'], ['chh', 'chhath-puja', '🌅', 'st'],
  ['gnj', 'guru-nanak-jayanti', '🙏'], ['xmas', 'christmas', '🎄', 'fix']];
/* what the sentences say, as numbers: [from, to, days between] and [day, weekday] (0 = Sunday). A date that moves stops the build here. */
const SURE = [['sank', 'pong', 1], ['mshi', 'holi', 17], ['hdah', 'holi', 1], ['gfri', 'east', 2], ['ugadi', 'ram', 8], ['vais', 'bihu', 1], ['bihu', 'ram', 0], ['ram', 'mahv', 4], ['zuha', 'budh', 3], ['ind', 'milad', 0], ['rakh', 'jan', 8], ['gan', 'duss', 7], ['sap', 'ash', 1],
  ['ash', 'mnav', 1], ['mnav', 'duss', 1], ['duss', 'diw', 20], ['karwa', 'diw', 11], ['nark', 'diw', 1], ['diw', 'gov', 1], ['gov', 'bhai', 1], ['diw', 'chh', 6], ['xeve', 'xmas', 1]];
const WEEKDAY = { rep: 2, mshi: 6, hdah: 1, holi: 2, gfri: 5, ram: 4, mahv: 1, zuha: 1, budh: 4, rath: 1, ind: 0, rakh: 2, jan: 3, gane: 6, onam: 0, gan: 6, duss: 6, karwa: 1, diw: 5, bhai: 0, gnj: 0, xmas: 6, jamat: 5 };
const LATIN = ['Ravivar', 'Somvar', 'Mangalvar', 'Budhvar', 'Guruvar', 'Shukravar', 'Shanivar'];
/* two festivals in one name ("Baisakhi and Vishu") are asked for in the plural; the other languages need no other form */
const PAIR = { en: [' and ', 'When are {n} in {y}?'], hi: [' और ', '{n} {y} कब हैं?'], mr: [' आणि ', '{n} {y} कधी आहेत?'], pa: [' ਅਤੇ ', '{n} {y} ਕਦੋਂ ਹਨ?'], ur: [' اور ', '{n} {y} کب ہیں؟'] }, pair = (l, name) => !!PAIR[l] && name.includes(PAIR[l][0]);
const pathOf = l => C.pathOf(l) + ID + '/';
/* the order of day, month and year as people write it in each language (Western digits, as everywhere on the site) */
const long = (l, w, d, m) => l === 'ml' ? `${YEAR} ${m} ${d}, ${w}` : l === 'ur' ? `${w}، ${d} ${m} ${YEAR}` : `${w}, ${d} ${m} ${YEAR}`;
const brief = (l, w, d, m) => l === 'ml' ? `${m} ${d}, ${w}` : l === 'ur' ? `${w}، ${d} ${m}` : `${w}, ${d} ${m}`;

function data(l) {
  const X = T[l], cal = C.data(l), days = X.days || cal.days, at = Object.fromEntries(cal.list.map(h => [h.id, h]));
  const day = (id, plus = 0) => { const h = at[id]; if (!h) throw new Error(`festivals: no day "${id}"`); const t = new Date(Date.UTC(YEAR, 0, 1 + h.d + plus)); return [days[t.getUTCDay()], t.getUTCDate(), cal.months[t.getUTCMonth()].name, t]; };
  const say = s => s.replace(/\{([a-z]+)([+-]\d)?\}/g, (_, id, plus) => brief(l, ...day(id, +plus || 0)));
  const iso = id => day(id)[3].toISOString().slice(0, 10), fill = s => s.replace('{c}', DAYS.length);
  const list = DAYS.map(([id, slug, icon, mark, till]) => {
    const h = at[id], name = X.N[id] || h.name, d = day(id), text = X.say[id], fix = mark === 'fix';
    if (!text) throw new Error(`festivals: ${l}.say.${id}`);
    return { id, slug, icon, name, plain: name.replace(/ ?\(.*$/, ''), date: iso(id), till: till ? iso(till) : '', short: `${d[1]} ${d[2]}`, when: till ? X.till.replace('{a}', brief(l, ...d)).replace('{b}', long(l, ...day(till))) : long(l, ...d),
      here: (X.here || {})[id] && { where: X.here[id][0], when: long(l, ...day(X.here[id][1])), date: iso(X.here[id][1]) }, head: (fix ? X.fq : pair(l, name) ? PAIR[l][1].replace('{y}', YEAR) : X.q).replace('{n}', name), pair: pair(l, name), text: say(text), marks: [h.g ? 'g' : 'r', mark === 'st' && 'st', h.moon && 'moon'].filter(Boolean), latin: `${LATIN[d[3].getUTCDay()]}, ${d[1]} ${d[2]} ${YEAR}`, fix };
  });
  return { T: Object.assign({}, X, { desc: fill(X.desc), intro: fill(X.intro) }), list, S: cal.S };
}
/* the numbers in the sentences against the list, once */
{ const L = Object.fromEntries(C.data('en').list.map(h => [h.id, h.d])), bad = SURE.filter(([a, b, n]) => L[b] - L[a] !== n).map(x => x.join(' ')).concat(Object.keys(WEEKDAY).filter(id => new Date(Date.UTC(YEAR, 0, 1 + L[id])).getUTCDay() !== WEEKDAY[id]));
  if (bad.length) throw new Error('festivals: these sentences no longer fit the dates: ' + bad.join(', ')); }
module.exports = { ID, DIR, YEAR, LANGS, T, DAYS, pathOf, data };
