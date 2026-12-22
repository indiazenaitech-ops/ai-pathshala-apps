/* Dates in all 12 languages: node tools/tests/_dates.check.js
   Chrome has no Punjabi or Odia day and month names; shared/edu.js adds them. This opens a real app page and checks that
   dates there have no English and no "M12", and that the other languages, plain numbers and times are left alone. */
const { chromium } = require('playwright-core'), path = require('path'), chrome = require('../chrome-path.js');
(async () => {
  const browser = await chromium.launch({ executablePath: chrome() }), bad = [];
  const ok = (c, m) => { if (!c) bad.push(m); };
  const url = 'file:///' + path.resolve(__dirname, '../../apps/word-search/index.html').split(path.sep).join('/');
  const run = (page) => page.evaluate(() => {
    const d = new Date(2026, 11, 24, 19, 5), e = new Date(2027, 0, 3), out = {};
    const OPT = {
      long: { day: 'numeric', month: 'long', year: 'numeric' }, week: { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }, day: { weekday: 'short' }, narrow: { weekday: 'narrow' }, month: { month: 'long', year: 'numeric' }, styled: { dateStyle: 'medium', timeStyle: 'short' }, full: { dateStyle: 'full' },
      numbers: { day: '2-digit', month: '2-digit', year: 'numeric' }, time: { hour: 'numeric', minute: '2-digit' }
    };
    for (const l of ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur']) {
      const tag = l + '-IN', r = out[l] = {};
      for (const k in OPT) { const o = Object.assign({ numberingSystem: 'latn' }, OPT[k]); r[k] = [new Intl.DateTimeFormat(tag, o).format(d), new Intl.DateTimeFormat(tag + '-u-nu-latn', OPT[k]).format(d.getTime()), k === 'time' ? d.toLocaleTimeString(tag, o) : d.toLocaleDateString(tag, Object.assign({}, o, o.timeStyle ? { timeStyle: undefined } : {}))]; }
      const f = new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric' });
      r.range = [f.formatRange(d, e)]; r.parts = [f.formatToParts(d).map((p) => p.value).join('') === f.format(d)]; r.map = [[d, e].map(f.format).join('|')];
      r.zone = [new Intl.DateTimeFormat(tag, { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }).format(Date.UTC(2026, 11, 31, 23))];
      r.plain = [new Date(NaN).toLocaleDateString(tag, OPT.long), d.toLocaleDateString(tag), d.toLocaleString(tag)];
      r.inst = [f instanceof Intl.DateTimeFormat, Intl.DateTimeFormat(tag) instanceof Intl.DateTimeFormat, f.resolvedOptions().day];
    }
    return out;
  });
  const page = await browser.newPage(); await page.goto(url); await page.waitForFunction(() => window.EDU);
  const got = await run(page);
  const blank = await browser.newPage(); await blank.goto('about:blank'); const native = await run(blank);
  for (const l in got) {
    if (l !== 'pa' && l !== 'or') { ok(JSON.stringify(got[l]) === JSON.stringify(native[l]), l + ' changed'); continue; }
    for (const k of ['long', 'week', 'day', 'narrow', 'month', 'styled', 'full', 'range', 'map', 'zone']) for (const s of got[l][k]) ok(!/[A-Za-z]/.test(s.replace(/\b[AP]M\b/, '')) && !/undefined/.test(s), l + ' ' + k + ': ' + s);
    for (const k of ['numbers', 'time', 'plain', 'inst', 'parts']) ok(JSON.stringify(got[l][k]) === JSON.stringify(native[l][k]), l + ' ' + k + ' changed: ' + got[l][k] + ' / ' + native[l][k]);
    console.log(l, ['week', 'month', 'day', 'styled', 'range', 'zone'].map((k) => got[l][k][0]).join('  |  '), '   before:', native[l].week[0]);
  }
  /* every name, against the calendar */
  const names = (tag) => ['month', 'weekday'].map((k) => Array.from({ length: k === 'month' ? 12 : 7 }, (_, i) => new Intl.DateTimeFormat(tag, { [k]: 'long' }).format(k === 'month' ? new Date(2026, i, 15) : new Date(2026, 10, 1 + i))));
  for (const tag of ['pa-IN', 'or-IN']) { const mine = await page.evaluate(names, tag), std = names(tag); /* Node knows the standard names */ ok(JSON.stringify(mine) === JSON.stringify(std), tag + ' names: ' + JSON.stringify(mine) + ' standard: ' + JSON.stringify(std)); }
  await browser.close();
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'dates check: PASS'); process.exit(bad.length ? 1 : 0);
})();
