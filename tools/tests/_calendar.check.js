/* The calendar pages, read from disk in 12 languages: every day of the year under its own weekday, every holiday of the planner on its day,
 * the files with the right number of pages, the links from the other pages; the festival dates page (calendar-2027/festivals/) with every date, weekday and link. node tools/tests/_calendar.check.js */
'use strict';
const fs = require('fs'), path = require('path'), C = require('../calendar'), F = require('../festivals'), ROOT = path.resolve(__dirname, '..', '..');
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
  is(read((l === 'en' ? '' : l + '/') + 'library.html').includes(C.T[l].name), l + ': on the home page');
  for (const x of C.ON_HUBS) is(read(`${l === 'en' ? '' : l + '/'}free/${x}/index.html`).split(`../../${C.DIR}"`).length === 2, `${l}: once on ${x}`); is(read(`${l === 'en' ? '' : l + '/'}apps/holiday-planner/index.html`).includes(`../../${C.DIR}`), l + ': on the planner');
}
/* festival dates: one section per festival in the order of the year, its date the one of the planner, its weekday the right one, and a way in from the calendar, the topic pages and the planner */
const EN = [], MAP = read('sitemap.xml'); is(/@media print \{[^\n]*\.fe-left \{ display: none; \}[^\n]*\.fe-g \{ background: none; color: #c2410c; \}/.test(read('shared/chart.css')), 'on paper: no days left, no white letters without a background');
for (const l of F.LANGS) {
  const p = l === 'en' ? '' : l + '/', h = read(F.pathOf(l) + 'index.html'), D = C.data(l), at = Object.fromEntries(D.list.map(x => [x.id, x])), T = F.T[l], days = T.days || D.days, cal = read(C.pathOf(l) + 'index.html');
  const secs = h.split('<section class="fe-day" ').slice(1).map(s => s.split('</section>')[0]); is(secs.length === F.DAYS.length && secs.length === 36, `${l}: ${secs.length} festivals`);
  secs.forEach((s, i) => {
    const [id, slug, , mark] = F.DAYS[i], day = new Date(Date.UTC(C.YEAR, 0, 1 + at[id].d)), iso = day.toISOString().slice(0, 10), t = (s.match(/<time datetime="([^"]+)">([^<]+)</) || []), head = un((s.match(/<h2>([\s\S]*?)<\/h2>/) || [])[1] || ''), text = un(s);
    if (l === 'en') EN[i] = iso;
    is(s.startsWith(`id="${slug}"`) && t[1] === iso && iso === EN[i], `${l}: ${slug} on ${iso}, not ${t[1]}`);
    is(t[2] && t[2].includes(days[day.getUTCDay()]) && t[2].includes(String(day.getUTCDate())) && t[2].includes(D.months[day.getUTCMonth()].name) && t[2].includes(String(C.YEAR)), `${l}: ${slug} reads ${t[2]}`);
    is(head.includes(String(C.YEAR)) && /[?؟]/.test(head) && s.includes(`data-day="${iso}"`), `${l}: the heading or the count of ${slug}`); is(!/[{}]|undefined|NaN/.test(text), `${l}: a hole in the text of ${slug}`);
    is(s.includes('class="fe-moon"') === !!at[id].moon && s.includes('class="fe-st"') === (mark === 'st') && s.includes(`class="fe-${at[id].g ? 'g' : 'r'}"`), `${l}: the marks of ${slug}`);
    is(h.split(`href="#${slug}"`).length === 2 && (!at[id].g || cal.includes(`href="${F.ID}/#${slug}"`)), `${l}: the ways to ${slug}`);
  });
  /* two festivals in one heading: "are", not "is"; Vishu: the word that Kerala may keep another day (Kerala's own list was not to be had) */
  const ask = { en: [/ and /, /When are /], hi: [/ और /, /हैं\?$/], mr: [/ आणि /, /आहेत\?$/], pa: [/ ਅਤੇ /, /ਹਨ\?$/], ur: [/ اور /, /ہیں؟$/] }[l], heads = secs.map(s => un((s.match(/<h2>([\s\S]*?)<\/h2>/) || [])[1] || '').trim());
  if (ask) is(heads.some(h => ask[0].test(h)) && heads.every(h => ask[0].test(h) === ask[1].test(h)), `${l}: one or many in ${heads.find(h => ask[0].test(h) !== ask[1].test(h))}`);
  is(/Kerala|केरल|কেরল|केरळ|કેરળ|ਕੇਰਲ|କେରଳ|கேரள|కేరళ|ಕೇರಳ|കേരള|کیرالہ/.test(un(secs[F.DAYS.findIndex(d => d[0] === 'vais')])), l + ': Vishu in Kerala');
  is(secs.map((s, i) => at[F.DAYS[i][0]].d).every((d, i, a) => !i || a[i - 1] <= d), l + ': festivals in the order of the year'); is(un(h).includes(D.S.src.split('.')[0].slice(0, 20)), l + ': the source is named');
  is(cal.includes(`href="${F.ID}/"`), l + ': the calendar links to the festivals'); is(MAP.includes(`/${F.pathOf(l)}</loc>`), l + ': festivals in the sitemap');
  for (const x of C.ON_HUBS) is(read(`${p}free/${x}/index.html`).split(`../../${C.DIR}${F.ID}/"`).length === 2, `${l}: festivals once on ${x}`);
  for (const x of ['holiday-planner', 'festival-poster-maker']) is(read(`${p}apps/${x}/index.html`).includes(`../../${C.DIR}${F.ID}/"`), `${l}: festivals under ${x}`);
}
is(['en', 'hi'].every(l => read(`ai/data/pages-${l}.json`).length === 0 || read(`ai/data/pages-${l}.json`).includes(C.DIR) || fs.readdirSync(path.join(ROOT, 'ai/data')).some(f => read('ai/data/' + f).includes(C.DIR))), 'in the assistant');
console.log(bad.length ? `FAIL ${bad.length}: ${bad.slice(0, 12).join('; ')}` : `PASS (${ok} ok)`); process.exit(bad.length ? 1 : 0);
