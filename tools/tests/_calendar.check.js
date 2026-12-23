/* The calendar pages, read from disk in 12 languages: every day of the year under its own weekday, every holiday of the planner on its day,
 * the files with the right number of pages, the links from the other pages. node tools/tests/_calendar.check.js */
'use strict';
const fs = require('fs'), path = require('path'), C = require('../calendar'), ROOT = path.resolve(__dirname, '..', '..');
let ok = 0; const bad = [], is = (v, what) => { if (v) ok++; else bad.push(what); }, read = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return ''; } };
/* the small PDFs keep their page list compressed, so python (pymupdf) counts */
const PAGES = JSON.parse(require('child_process').execFileSync('python', ['-c', 'import pymupdf,glob,json,os,sys; print(json.dumps({os.path.basename(f): len(pymupdf.open(f)) for f in glob.glob(sys.argv[1] + "/*.pdf")}))', path.join(ROOT, C.DIR, 'files')], { encoding: 'utf8' })), pages = f => PAGES[path.basename(f)], un = s => s.replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, '&');
for (const l of C.LANGS) {
  const h = read(C.pathOf(l) + 'index.html'), D = C.data(l), months = h.split('<section class="cal-m"').slice(1); let days = 0, hol = 0;
  is(months.length === 12, l + ': 12 months'); is(D.list.length === 49 && D.list.filter(x => x.g).length === 17, l + ': 49 holidays, 17 gazetted');
  months.forEach((m, i) => {
    const rows = m.split('<tbody>')[1].split('</tbody>')[0].split('<tr>').slice(1).map(r => r.split('<td').slice(1).map(c => +(c.replace(/^[^>]*>/, '').replace(/<[^>]*>/g, '')) || 0));
    is(rows.every(r => r.length === 7), `${l} ${i + 1}: seven days a week`);
    rows.forEach(r => r.forEach((n, col) => { if (n) { days++; if (new Date(Date.UTC(C.YEAR, i, n)).getUTCDay() !== col) bad.push(`${l}: ${n}.${i + 1} under the wrong weekday`); } }));
    for (const x of D.months[i].hol) { hol++; is(un(m).includes(`<b>${x.day}</b> ${x.name}`), `${l}: ${x.name} on ${x.day}.${i + 1}`); }
  });
  is(days === 365, `${l}: ${days} days`); is(hol === 49, `${l}: ${hol} holidays`);
  is(pages(`${C.DIR}files/year-${l}.pdf`) === 1 && pages(`${C.DIR}files/months-${l}.pdf`) === 12, l + ': pages of the PDFs');
  for (const k of ['year', 'months']) is(h.includes(`files/${k}-${l}.pdf" download`), `${l}: link to ${k}`);
  is(read(l === 'en' ? 'library.html' : l === 'hi' ? 'hi/library.html' : l + '/index.html').includes(C.T[l].name), l + ': on the home page');
  for (const x of C.ON_HUBS) is(read(`${l === 'en' ? '' : l + '/'}free/${x}/index.html`).split(`../../${C.DIR}"`).length === 2, `${l}: once on ${x}`); is(read(`${l === 'en' ? '' : l + '/'}apps/holiday-planner/index.html`).includes(`../../${C.DIR}`), l + ': on the planner');
}
is(['en', 'hi'].every(l => read(`ai/data/pages-${l}.json`).length === 0 || read(`ai/data/pages-${l}.json`).includes(C.DIR) || fs.readdirSync(path.join(ROOT, 'ai/data')).some(f => read('ai/data/' + f).includes(C.DIR))), 'in the assistant');
console.log(bad.length ? `FAIL ${bad.length}: ${bad.slice(0, 12).join('; ')}` : `PASS (${ok} ok)`); process.exit(bad.length ? 1 : 0);
