/* Interaction test for Marks & Report Cards (run by tools/verify.js in en and hi).
   Uses ids / data-* attributes only, so it works in every language. */
const fs = require('fs');

module.exports = async function ({ page, lang, expect, t, log }) {
  const val = (roll, sel) => page.$eval(`#marks-body tr[data-roll="${roll}"] ${sel}`, (td) => td.getAttribute('data-val'));
  const rows = () => page.$$eval('#marks-body tr', (trs) => trs.length);
  const clsText = () => page.$eval('#class-select', (s) => s.options[s.selectedIndex].text);
  const firstName = () => page.$eval('#marks-body tr input.nm', (i) => i.value);

  /* 0) the untouched sample class follows the language picker; it is in the page language at start */
  await page.waitForSelector('#marks-body tr', { timeout: 10000 });
  const C = await page.evaluate(() => window.APP_CONTENT);
  expect((await clsText()).startsWith(C[lang].cls), 'sample class is in the page language: ' + await clsText());
  const other = lang === 'hi' ? 'ta' : 'hi';
  await page.selectOption('#edu-lang', other);
  await page.waitForFunction((n) => document.querySelector('#marks-body tr input.nm').value === n, C[other].students[0], { timeout: 5000 });
  expect((await clsText()).startsWith(C[other].cls), 'untouched sample is re-made in the new language, got ' + await clsText());
  await page.selectOption('#edu-lang', lang);
  await page.waitForFunction((n) => document.querySelector('#marks-body tr input.nm').value === n, C[lang].students[0], { timeout: 5000 });
  expect(await firstName() === C[lang].students[0], 'sample switched back to ' + lang);

  /* 1) sample class: 8 students, totals, grades, shared ranks, pass/fail */
  const n = await rows();
  expect(n === 8, 'sample class should have 8 students, got ' + n);
  expect(await val(2, '.c-total') === '517', 'roll 2 total should be 517');
  expect(await val(2, '.c-grade') === 'A1', 'roll 2 (94%) should be A1');
  expect(await val(2, '.c-rank') === '1', 'roll 2 should be rank 1');
  expect(await val(3, '.c-rank') === '2' && await val(6, '.c-rank') === '2', 'equal totals (481) must share rank 2');
  expect(await val(1, '.c-rank') === '4', 'after a tie the next rank is 4');
  expect(await val(7, '.c-result') === 'fail', 'roll 7 is below 33% in one subject → fail');
  expect(await val(5, '.c-result') === 'fail', 'roll 5 is absent (AB) in one subject → fail');
  expect(await val(8, '.c-pct') === '64.73', 'roll 8: 356/550 = 64.73%, got ' + await val(8, '.c-pct'));

  /* 2) validation + keyboard navigation */
  const cell = (r, s) => `#marks-body tr[data-roll="${r}"] input.mk[data-s="${s}"]`;
  await page.fill(cell(1, 0), '150');
  expect(await page.$eval(cell(1, 0), (e) => e.classList.contains('bad') && e.getAttribute('aria-invalid') === 'true'), 'mark above max is flagged red');
  expect(await val(1, '.c-result') === 'inc', 'a row with an invalid mark is incomplete');
  await page.fill(cell(1, 0), '-4');
  expect(await page.$eval(cell(1, 0), (e) => e.classList.contains('bad')), 'a negative mark is flagged red');
  await page.fill(cell(1, 0), '100');
  await page.press(cell(1, 0), 'Enter');
  const act = await page.evaluate(() => ({ r: document.activeElement.dataset.r, c: document.activeElement.dataset.c }));
  expect(act.r === '1' && act.c === '2', 'Enter moves to the next student in the same subject, got ' + JSON.stringify(act));
  await page.fill(cell(1, 1), '100');
  await page.fill(cell(1, 2), '१००');   // Devanagari digits typed on a Hindi keyboard
  expect(await val(1, '.c-total') === '490', 'roll 1 total after edits should be 490, got ' + await val(1, '.c-total'));
  expect(await val(1, '.c-rank') === '2' && await val(3, '.c-rank') === '3' && await val(6, '.c-rank') === '3', 'ranks re-computed after editing');
  /* Enter on the last filled name opens a new row; the empty row can be removed again */
  await page.press('#marks-body tr[data-roll="8"] input.nm', 'Enter');
  expect(await rows() === 9, 'Enter on the last name adds a row');
  expect(await page.evaluate(() => document.activeElement.classList.contains('nm') && document.activeElement.dataset.r === '8'), 'focus is on the new name cell');
  await page.click('#marks-body tr:last-child button.del');
  expect(await rows() === 8, 'empty row removed');

  /* 3) analysis */
  await page.click('#tab-analysis');
  await page.waitForSelector('#an-pass');
  expect(await page.$eval('#an-pass', (e) => e.getAttribute('data-val')) === '6', '6 of 8 students pass');
  expect(await page.$eval('#an-bars .bar-col[data-grade="A2"]', (e) => e.getAttribute('data-count')) === '3', 'three A2 grades in the chart');
  expect(await page.$$eval('#an-top li', (li) => li.length) === 4, 'top 3 list has 4 students (two share rank 3)');
  expect(await page.$$eval('#an-support li', (li) => li.length) === 2, 'two students need support');

  /* 4) report cards + print all (window.print stubbed) */
  await page.click('#tab-cards');
  await page.waitForSelector('#rc-preview .rc');
  await page.evaluate(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
  await page.click('#rc-print-all');
  await page.waitForFunction(() => window.__printed === 1, null, { timeout: 5000 });
  const cards = await page.$$eval('#print-root .rc', (c) => c.length);
  expect(cards === 8, 'print all builds one report card per student, got ' + cards);
  await page.click('#print-sheet');
  await page.waitForFunction(() => window.__printed === 2, null, { timeout: 5000 });
  expect(await page.$$eval('#print-root .sheet-table:not(.sheet-sub) tbody tr', (r) => r.length) === 8, 'result sheet has one row per student');

  /* 5) new blank class + paste a table copied from Excel (tab separated, Hindi roll header).
        The blank "Subject 1" is NOT removed by hand: the paste must replace it. Two students share a name. */
  await page.click('#new-class');
  await page.fill('#nc-name', 'Test 6-B');
  await page.check('#nc-mode-blank');
  await page.click('#nc-create');
  await page.waitForSelector('#panel-setup:not([hidden])');
  await page.fill('#paste', 'अनुक्रमांक\tName\tMaths (50)\tScience (50)\n1\tRiya\t45\t40\n2\tKaran\t30\t49\n3\tSita\t45\t40\n4\tDev\t10\tAB\n5\tRiya\t16.499\t40\n');
  await page.click('#add-students');
  await page.waitForSelector('#panel-marks:not([hidden])');
  const n2 = await rows();
  expect(n2 === 5, 'pasted table should create 5 students (two named Riya), got ' + n2);
  const subs = await page.$$eval('#marks-head .c-sub', (th) => th.length);
  expect(subs === 2, 'the empty placeholder subject is replaced by the pasted subjects, got ' + subs + ' subject columns');
  expect(await val(1, '.c-total') === '85' && await val(1, '.c-rank') === '1' && await val(3, '.c-rank') === '1', 'tied toppers share rank 1');
  expect(await val(2, '.c-rank') === '3', 'next rank after a two-way tie is 3');
  expect(await val(4, '.c-result') === 'fail', 'Dev (10/50 and AB) fails');
  expect(await val(5, '.c-result') === 'pass', '16.499/50 shows as 33.00% and must pass, got ' + await val(5, '.c-result'));
  const classes = await page.$$eval('#class-select option', (o) => o.length);
  expect(classes === 2, 'two classes saved, got ' + classes);

  /* per-subject grade chart leaves the absent student out (like the subject average) */
  await page.click('#tab-analysis');
  await page.waitForSelector('#dist-sel');
  await page.selectOption('#dist-sel', { label: 'Science' });
  await page.waitForSelector('#an-bars');
  const dist = Object.fromEntries(await page.$$eval('#an-bars .bar-col', (b) => b.map((x) => [x.dataset.grade, x.dataset.count])));
  expect(dist.A1 === '1' && dist.B1 === '3' && dist.E === '0', 'Science (/50): 49 → A1, three 40s (80%) → B1, AB not counted as E; got ' + JSON.stringify(dist));

  /* 6) CSV export */
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.click('#export-csv')]);
  const csv = fs.readFileSync(await dl.path(), 'utf8').replace(/^﻿/, '');
  const lines = csv.split(/\r\n/);
  expect(lines.length === 6, 'CSV has header + 5 rows, got ' + lines.length);
  expect(lines[0].includes(t('col_total')) && lines[0].includes('Maths (50)'), 'CSV header has subjects and total');
  expect(/^1,Riya,45,40,85,85\.00,A2,1,/.test(lines[1]), 'CSV row for Riya: ' + lines[1]);
  log('csv ok: ' + lines[1]);

  /* 7) a plain list with the same name twice adds two students; pasting it again only updates */
  await page.click('#tab-setup');
  await page.fill('#paste', 'Meena\nMeena\n');
  await page.click('#add-students');
  await page.waitForSelector('#panel-marks:not([hidden])');
  expect(await rows() === 7, 'two students named Meena are both added, got ' + await rows());
  await page.click('#tab-setup');
  await page.fill('#paste', 'Meena\nMeena\n');
  await page.click('#add-students');
  await page.waitForSelector('#panel-marks:not([hidden])');
  expect(await rows() === 7, 're-pasting the same list updates instead of adding, got ' + await rows());

  /* 8) reload keeps the class, the tab and the marks */
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForSelector('#marks-body tr');
  expect(await rows() === 7 && (await clsText()).startsWith('Test 6-B'), 'class and students survive a reload');

  /* 9) storage full: the teacher is told instead of losing marks silently */
  await page.evaluate(() => {
    window.__setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (/marks-report-card/.test(k)) throw new DOMException('full', 'QuotaExceededError'); return window.__setItem.call(this, k, v); };
  });
  await page.fill('#marks-body tr[data-roll="2"] input.mk[data-s="0"]', '31');
  await page.waitForFunction((m) => [...document.querySelectorAll('.edu-toast')].some((x) => x.textContent === m), t('err_storage'), { timeout: 3000 });
  await page.evaluate(() => { Storage.prototype.setItem = window.__setItem; document.querySelectorAll('.edu-toast').forEach((x) => x.remove()); });

  /* 10) outside India: the teacher's own scale, no ranks and no pass or fail unless switched on, excused subjects, earlier terms beside the new one, Letter; India and its saved marks stay as they are */
  const BY = require('../world/regions.js').BY, P = 'edu.marks-report-card.';
  const kept = () => page.evaluate((p) => JSON.stringify(Object.keys(localStorage).filter((k) => k.indexOf(p) === 0 && k.indexOf(p + 'w_') !== 0).sort().map((k) => [k, localStorage[k]])), P);
  const ready = async () => { await page.waitForTimeout(350); await page.reload({ waitUntil: 'load' }); await page.waitForSelector('#marks-body tr, #panel-setup:not([hidden]), #panel-cards:not([hidden])', { state: 'attached' }); };
  const visit = async (c) => { await page.evaluate((r) => localStorage.setItem('edu.region', JSON.stringify(r)), BY[c]); await ready(); };
  const tab = (n) => page.evaluate((x) => document.querySelector('#tab-' + x).click(), n);
  const count = (q) => page.$$eval(q, (l) => l.length), text = (q) => page.$eval(q, (e) => e.textContent), value = (q) => page.$eval(q, (e) => e.value);
  const type = (q, v, i) => page.evaluate(([a, b, n]) => { const e = document.querySelectorAll(a)[n || 0]; e.value = b; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [q, v, i]);
  const flip = (q) => page.evaluate((a) => document.querySelector(a).click(), q);
  const inIndia = async (when) => {
    expect(await count('#scale-card, #cl-teacher, #rc-paper, #sc-signs') === 0, 'India ' + when + ': no new fields');
    expect(await count('#help-scale .gbadge') === 8 && (await text('#help-scale')).indexOf('91–100') > 0, 'India ' + when + ': the scale as before');
    expect(await count('#marks-head th') === 7 + await count('#marks-head .c-sub') + 1, 'India ' + when + ': total, %, grade, rank and result as before');
    const d = JSON.parse(await page.evaluate((p) => localStorage[p + 'data'], P));
    expect(Object.keys(d).sort().join() === 'classes,cur,rc,sample,school,tab,v' && Object.keys(d.classes[0]).sort().join() === 'days,each,id,name,passPct,showRank,students,subjects,term', 'India ' + when + ': saved marks have the same fields: ' + Object.keys(d) + ' / ' + Object.keys(d.classes[0]));
  };
  await tab('marks'); await ready(); await inIndia('before');
  const india = await kept(), shown = await text('#marks'); await page.evaluate(() => { window.print = () => {}; });

  await visit('US'); await page.evaluate(() => { window.print = () => {}; });
  expect((await clsText()).startsWith('Grade 5') && await firstName() === 'Emma Baker', 'US: its own sample class, got ' + await clsText());
  const ind = /(.{0,40})(CBSE|Roll No|\bPTM|Social Science|Sharma|on WhatsApp|₹)(.{0,30})/i.exec(await page.evaluate(() => [...document.querySelectorAll('.help, #panel-setup, #panel-marks, #panel-cards, .edu-intro, .bar')].map((e) => e.textContent).join(' ')));
  expect(!ind, 'US: nothing Indian in the tool, got ' + (ind && ind[0]));
  expect(await count('#marks-body .c-rank, #marks-body .c-result') === 0, 'US: no rank and no result column');
  expect(await val(1, '.c-pct') === '92' && await val(1, '.c-grade') === 'A' && await val(8, '.c-grade') === 'F', 'US: A to F with whole percentages');
  expect(await val(7, '.c-total') === '456' && await val(7, '.c-pct') === '91', 'US: an excused subject is left out: 456 of 500, got ' + await val(7, '.c-pct'));
  await type(cell(1, 0), 'A');
  expect(await page.$eval(cell(1, 0), (e) => e.getAttribute('aria-invalid')) === 'true', 'US: "A" is a grade, not absent');
  await type(cell(1, 0), 'abs'); expect(await value(cell(1, 0)) === 'AB' && await val(1, '.c-total') === '460', 'US: absent counts as 0');
  await type(cell(1, 0), '105'); expect(await page.$eval(cell(1, 0), (e) => e.classList.contains('bad')), 'US: more than the maximum is red');
  await tab('setup'); await flip('#cl-extra'); await tab('marks');
  expect(await val(1, '.c-total') === '565', 'US: extra credit counts when it is allowed, got ' + await val(1, '.c-total'));
  await type(cell(1, 0), '92'); await tab('setup');
  /* the scale is a table to edit */
  expect(await count('#scale-rows .scale-row') === 5 && await value('#scale-start') === 'af' && await value('#cl-pass') === '60', 'US: five grades to start with, passing from 60');
  await type('#scale-rows .g-min', '85', 1);
  expect((await text('#scale-show')).replace(/\s+/g, ' ').indexOf('C 70–84%') >= 0 && await value('#scale-start') === 'own', 'US: ranges follow the new limit: ' + await text('#scale-show'));
  await type('#scale-rows .g-min', '70', 1); expect(await page.isVisible('#scale-warn') || await page.$eval('#scale-warn', (e) => !e.hidden), 'US: two grades with the same limit give a warning');
  await type('#scale-rows .g-min', '85', 1); expect(await page.$eval('#scale-warn', (e) => e.hidden), 'US: the warning goes again');
  await type('#scale-rows .g-min', '400', 1); expect(await value('#scale-rows .scale-row:nth-child(2) .g-min') === '85', 'US: 400 is no percentage');
  await tab('marks'); expect(await val(2, '.c-grade') === 'C', 'US: 82% is a C on the changed scale, got ' + await val(2, '.c-grade'));
  await tab('setup'); await page.selectOption('#scale-dec', '1'); expect((await text('#scale-show')).indexOf('70–84.9%') > 0, 'US: one decimal, no gap in the ranges');
  await tab('marks'); expect(await val(2, '.c-pct') === '81.5', 'US: one decimal in the table, got ' + await val(2, '.c-pct'));
  await tab('setup'); await page.selectOption('#scale-dec', '0'); await page.selectOption('#scale-start', 'pm');
  expect(await count('#scale-rows .scale-row') === 13, 'US: plus and minus'); await tab('analysis'); expect(await count('#an-bars .bar-col') === 13 && await count('#an-top') === 0, 'US: chart with 13 grades, no top three');
  await tab('setup'); await page.selectOption('#scale-start', 'lv'); await flip('#scale-add'); await type('#scale-rows .g-name', '5', 4); await type('#scale-rows .g-min', '96', 4);
  await tab('marks'); expect(await val(3, '.c-grade') === '4' && await val(1, '.c-grade') === '4', 'US: levels');
  await tab('setup'); expect(await value('#scale-rows .g-name') === '5', 'US: the new grade stands on top'); await page.selectOption('#scale-start', 'af');
  /* the card */
  await type('#cl-teacher', 'Hannah Weiss'); await type('#sc-name', 'Oakwood School'); await tab('cards');
  let card = await text('#rc-preview .rc');
  expect(/Hannah Weiss/.test(card) && /Days absent/.test(card) && /Principal/.test(card) && !/Student ID/.test(card) && await count('#rc-preview .rc-box') === 0 && await count('#rc-preview .rc-table thead th') === 3, 'US: a plain card: ' + card.slice(0, 200));
  expect(await value('#rc-paper') === 'letter', 'US: Letter'); await flip('#rc-print-all'); await page.waitForTimeout(150);
  expect((await text('#page-size')).indexOf('size: letter portrait') > 0 && await count('#print-root.on-letter .rc') === 8, 'US: eight cards on Letter');
  await tab('setup'); for (const q of ['#cl-rank', '#cl-showpass', '#cl-showno']) await flip(q); await type('#sc-signs', 'Teacher, Parent'); await tab('cards');
  card = await text('#rc-preview .rc'); expect(await count('#rc-preview .rc-box') === 2 && /Student ID/.test(card) && await count('#rc-preview .rc-sig') === 2, 'US: rank, result, number and two lines to sign when switched on');
  await tab('marks'); expect(await val(3, '.c-rank') === '1' && await val(8, '.c-result') === 'fail', 'US: rank and result columns when switched on');
  /* next term: the grades of the first one stand beside the new ones */
  await flip('#new-class'); await page.waitForSelector('#nc-term'); expect(await value('#nc-name') === 'Grade 5' && await value('#nc-term') === '', 'US: the next term of this class is asked for, got ' + await value('#nc-name') + ' / ' + await value('#nc-term')); await type('#nc-term', 'Quarter 2'); await flip('#nc-mode-all'); await flip('#nc-create'); await page.waitForTimeout(200);
  await tab('cards'); const heads = await page.$$eval('#rc-preview .rc-table thead th', (l) => l.map((x) => x.textContent));
  expect(heads.length === 4 && /^Quarter 1/.test(heads[1]) && await text('#rc-preview .rc-table tbody td.rc-past') === 'A', 'US: the first term beside the second: ' + heads);
  /* absent stands on the card, with what it means, also when the points are left out */
  await tab('marks'); await type(cell(1, 0), 'AB'); await tab('cards');
  expect(await page.$$eval('#rc-preview .rc-table tbody tr:first-child td', (l) => l.slice(-2).map((x) => x.textContent).join()) === 'AB,F' && /AB = absent, counted as 0/.test(await text('#rc-preview .rc-scale')), 'US: AB on the card: ' + await text('#rc-preview .rc-table tbody tr'));
  const [us] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), flip('#export-csv')]);
  const cols = await page.evaluate(() => ['col_rank', 'col_result', 'days_present', 'remarks'].map((k) => EDU.t(k)).join(','));
  expect(fs.readFileSync(await us.path(), 'utf8').indexOf(cols) > 0, 'US: CSV with the columns that are switched on');
  await ready(); expect(await count('#class-select option') === 2 && await kept() === india, 'US: saved, and what was saved in India is untouched');
  const clear = () => page.evaluate((p) => { window.__no = true; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k.indexOf(p + 'w_') !== 0) return set.call(this, k, v); }; Object.keys(localStorage).filter((k) => k.indexOf(p + 'w_') === 0).forEach((k) => localStorage.removeItem(k)); }, P);

  await clear(); await visit('GB');
  expect((await clsText()).startsWith('Year 6 · Autumn Term') && (await text('#marks-head')).indexOf('Maths') > 0, 'GB: Year 6, Autumn Term, Maths, got ' + await clsText());
  expect(/a block of marks/.test(await page.evaluate(() => EDU.t('marks_help'))), 'GB: marks, not scores'); await tab('cards');
  expect(await value('#rc-paper') === 'a4' && /Head teacher/.test(await text('#rc-preview .rc')), 'GB: A4 and a head teacher');
  /* a sample nobody changed follows the country */
  await visit('DE'); expect((await clsText()).startsWith('Grade 5 · Term 1'), 'DE: the untouched sample follows the country, got ' + await clsText());
  await tab('setup'); await page.selectOption('#scale-start', 'num'); expect(await value('#cl-pass') === '50', 'DE: from 1 to 6 a 4 passes, got ' + await value('#cl-pass')); await type('#scale-rows .g-min', '89,5', 0); await page.selectOption('#scale-dec', '1');
  expect((await text('#scale-show')).indexOf('89.5–100%') >= 0 && (await text('#scale-show')).indexOf('80–89.4%') > 0, 'DE: 1 to 6, a limit typed with a decimal comma: ' + await text('#scale-show'));
  await tab('marks'); expect(await val(1, '.c-grade') === '1' && await val(8, '.c-grade') === '4', 'DE: 1 is best, got ' + await val(8, '.c-grade'));

  /* a backup brings its own scale with it, whatever tab is open */
  const [bk] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), flip('#backup')]), bkText = fs.readFileSync(await bk.path(), 'utf8');
  await flip('#reset-all'); await tab('marks'); expect(await val(1, '.c-grade') === 'A', 'DE: A to F after a reset');
  await page.evaluate((x) => { EDU.pickFile = () => Promise.resolve(new File([x], 'b.json', { type: 'application/json' })); }, bkText); await flip('#restore'); await page.waitForTimeout(250);
  expect(await val(1, '.c-grade') === '1' && await val(8, '.c-grade') === '4', 'DE: the scale of the backup counts at once, got ' + await val(1, '.c-grade'));

  await clear(); await page.evaluate(() => localStorage.removeItem('edu.region')); await ready();
  await inIndia('after'); expect(await kept() === india && await text('#marks') === shown, 'back in India everything stands as it was left');
};
