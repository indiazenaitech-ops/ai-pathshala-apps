/* Interaction test for OMR Sheet Maker & Practice (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, lang, expect, t }) {
  const settle = (ms) => page.waitForTimeout(ms || 300);            // preview re-render is debounced by 140 ms
  const pv = () => page.$eval('#preview', (e) => ({ q: +e.dataset.questions, b: +e.dataset.bubbles, p: +e.dataset.pages, secs: e.querySelectorAll('.q-sec').length }));
  await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });

  // 1. opens ready: a 50-question, 4-option sheet = 200 answer circles on one A4 page
  await page.waitForSelector('#preview .omr-page', { timeout: 15000 });
  let s = await pv();
  expect(s.q === 50 && s.b === 200 && s.p === 1, 'default sheet: 50 questions, 200 bubbles, 1 page: ' + JSON.stringify(s));
  expect((await page.$$('#preview .rc')).length === 6, 'roll number grid has 6 digit columns');

  // 2. 5 options and a 2-per-page short test
  await page.click('#segOpts button[data-v="5"]');
  await page.fill('#fCount', '20'); await page.dispatchEvent('#fCount', 'change');
  await page.click('#segCopies button[data-v="2"]');
  await settle();
  s = await pv();
  expect(s.q === 20 && s.b === 200 && s.p === 1 && (await page.$$('#preview .omr-frame')).length === 2, '20 questions x 5 options, 2 copies on one page: ' + JSON.stringify(s));
  await page.click('#segCopies button[data-v="1"]');
  await page.click('#segOpts button[data-v="4"]');

  // 3. NEET preset: 180 questions in 4 subject sections
  await page.click('[data-preset="neet180"]');
  await settle();
  s = await pv();
  expect(s.q === 180 && s.b === 720 && s.secs === 4, 'NEET 180: 720 bubbles, 4 sections on the sheet: ' + JSON.stringify(s));
  expect((await page.inputValue('#fCount')) === '180' && (await page.$$('#secList .sec-row')).length === 4, 'NEET 180: count 180 and 4 section rows');
  expect((await page.inputValue('#secList .sec-row:nth-child(2) .sec-name')) === t('sub_chem'), 'second section is Chemistry');
  expect(((await page.textContent('#secList .sec-row:nth-child(4) .sec-rng')) || '').includes('136') , 'Zoology runs 136–180');
  await page.click('#btnPrint');
  expect((await page.evaluate(() => window.__printed)) === 1 && (await page.$$('#printRoot .ob')).length === 720, 'print fills the print area with the sheet');

  // 4. practise: pen mode on, fill answers, a change is blocked
  await page.click('#tab-practice');
  expect(await page.isVisible('#pane-practice') && (await page.$$('#prSheet .pr-row')).length === 180, 'practice sheet has 180 rows');
  await page.check('#fPen');
  const fill = async (q, o) => page.click(`#pr-r-${q} .pr-b[data-o="${o}"]`);
  const marked = (q) => page.$$eval(`#pr-r-${q} .pr-b`, (bs) => bs.findIndex((b) => b.getAttribute('aria-checked') === 'true'));
  await fill(0, 0); await fill(1, 1); await fill(2, 2); await fill(3, 0); await fill(4, 3); await fill(6, 1);
  expect(await page.isDisabled('#fPen'), 'pen mode cannot be switched off once the test has started');
  await fill(0, 2);
  expect((await marked(0)) === 0, 'pen mode: Q1 stays A after trying to change it to C');
  await page.click('#pr-r-5 .pr-flag');
  expect((await page.getAttribute('#prCounts', 'data-answered')) === '6' && (await page.getAttribute('#prCounts', 'data-review')) === '1', '6 answered, 1 marked for review');
  expect(await page.$eval('#jump .jp[data-q="0"]', (e) => e.classList.contains('a')) && await page.$eval('#jump .jp[data-q="5"]', (e) => e.classList.contains('r')), 'jump strip shows answered and marked');
  // keyboard: focus Q9, press "d" -> fills D and moves on
  await page.focus('#pr-r-8 .pr-b[data-o="0"]');
  await page.keyboard.press('d');
  expect((await marked(8)) === 3, 'keyboard D fills option D of Q9');

  // 5. a reload keeps the attempt (paused)
  await settle(400);
  await page.reload();
  await page.waitForSelector('#prSheet .pr-row', { timeout: 15000 });
  expect((await marked(1)) === 1 && (await marked(8)) === 3 && (await page.getAttribute('#prCounts', 'data-answered')) === '7', 'answers survive a reload');
  expect((await page.textContent('#btnRun')).trim() === t('resume'), 'after reload the timer is paused');
  await page.evaluate(() => { window.print = () => {}; });

  // 6. submit, enter a key and check the score with +4 / -1
  await page.click('#btnSubmit');
  await settle();
  expect(await page.isVisible('#pane-check'), 'submit opens Check & score');
  await page.fill('#fKey', '1-A 2-C 3-C 4-A 5-B 6-D 7-B 8-A 9-X 10-AB');
  expect((await page.getAttribute('#keyStatus', 'data-count')) === '10', 'key read for 10 questions');
  await page.click('#btnPrintKey');
  expect((await page.$$('#printRoot .ob.on')).length === 10 && (await page.$$('#printRoot .qn.bn')).length === 1 && (await page.getAttribute('#printRoot', 'data-mode')) === 'key', 'answer key sheet: 10 filled circles, 1 bonus question marked');
  await page.click('#btnCheck');
  await settle();
  // Q1 A=A ok, Q2 B vs C wrong, Q3 C ok, Q4 A ok, Q5 D vs B wrong, Q6 blank, Q7 B ok, Q8 blank, Q9 bonus (+4), Q10 blank.
  // 4 right x 4 = 16, 2 wrong x -1 = -2, bonus +4 -> 18 out of 10 x 4 = 40. Q9 was filled D but is a bonus.
  const r = await page.$eval('#resultBody', (e) => ({ score: +e.dataset.score, max: +e.dataset.max, c: +e.dataset.c, w: +e.dataset.w, b: +e.dataset.b }));
  expect(r.score === 18 && r.max === 40 && r.c === 4 && r.w === 2 && r.b === 3, 'score 18/40 with 4 right, 2 wrong, 3 blank: ' + JSON.stringify(r));
  expect((await page.$$('#wrongList li')).length === 2 && (await page.$$('#strip .st.c')).length === 4 && (await page.$$('#strip .st.x')).length === 1, 'wrong list and colour strip');
  expect((await page.$$('#secTable tbody tr')).length === 1, 'section-wise table shows only the section that has keyed questions (Physics)');
  expect((await page.getAttribute('#histTable', 'data-rows')) === '1', 'attempt saved in history');

  // 7. per-section marking (+4 -1 for Physics, +1 0 elsewhere) and a wrong / short key
  await page.uncheck('#mSame');
  await page.fill('#markBox .mp[data-i="0"]', '3');
  await page.click('#btnCheck');
  await settle();
  // Physics holds Q1-Q10: 4 right x 3 = 12, 2 wrong x -1 = -2, bonus +3 -> 13 out of 30
  const r2 = await page.$eval('#resultBody', (e) => ({ score: +e.dataset.score, max: +e.dataset.max }));
  expect(r2.score === 13 && r2.max === 30, 'per-section marks: 13/30: ' + JSON.stringify(r2));
  expect((await page.getAttribute('#histTable', 'data-rows')) === '1', 'checking the same attempt again updates the same history row');
  await page.fill('#fKey', '1-A 2-Q 999-B 3-E');
  const ks = await page.textContent('#keyStatus');
  expect((await page.getAttribute('#keyStatus', 'data-count')) === '1' && ks.includes('999') && ks.includes('Q'), 'bad key parts are reported: ' + ks);

  // 8. typed answers from a paper sheet, sequence format
  await page.check('#mSame');
  await page.click('#segSrc button[data-v="typed"]');
  await page.fill('#fKey', 'ABCDA');
  await page.fill('#fTyped', 'AB-DC');
  await page.click('#btnCheck');
  await settle();
  const r3 = await page.$eval('#resultBody', (e) => ({ score: +e.dataset.score, c: +e.dataset.c, w: +e.dataset.w, b: +e.dataset.b }));
  expect(r3.c === 3 && r3.w === 1 && r3.b === 1 && r3.score === 11, 'typed paper answers: 3 right, 1 wrong, 1 blank = 11: ' + JSON.stringify(r3));
  expect((await page.getAttribute('#histTable', 'data-rows')) === '2', 'second result added to history');

  // 9. outside India: sizes instead of the entrance exams, one point and no penalty, Letter where people print on it; India and its saved sheets stay as they are
  const BY = require('../world/regions.js').BY, P = 'edu.omr-sheet-maker.';
  const INDIAN = /OMR|NEET|JEE|SSC|CUET|Olympiad|coaching|Jaipur|roll n|invigilator|candidate|apnipathshala|mock/i;
  await page.evaluate((p) => { for (const k of Object.keys(localStorage)) if (k.indexOf(p) === 0) localStorage.removeItem(k); }, P);
  await page.reload();
  await page.waitForSelector('#preview .omr-page', { timeout: 15000 });
  const paper = () => page.evaluate(() => { const e = document.querySelector('#preview .omr-page'), c = getComputedStyle(e), mm = (v) => Math.round(parseFloat(v) / 96 * 254) / 10; const at = []; for (const s of document.styleSheets) { try { for (const r of s.cssRules) if (r.type === 6) at.push(r.cssText); } catch (x) {} } return { w: mm(c.width), h: mm(c.height), rule: at.pop() }; });
  let pp = await paper();
  expect(pp.w === 210 && pp.h === 297 && /A4/i.test(pp.rule), 'India: A4: ' + JSON.stringify(pp));
  expect(await page.$$eval('#presets [data-preset]', (l) => l.map((b) => b.dataset.preset).join()) === 'neet180,neet200,jee75,jee90,ssc100,cuet50,ct20,ct25,ct50,oly50' && !(await page.$('#segPaper')) && !(await page.$('#f_score')), 'India: the same patterns and no paper to choose');
  expect((await page.textContent('#preview .h-foot')).includes('apnipathshala.ai') && await page.isChecked('#f_sign'), 'India: the sheet as before');
  await page.click('[data-preset="ssc100"]'); await settle();
  const saved = () => page.evaluate((p) => JSON.stringify(Object.keys(localStorage).filter((k) => k.indexOf(p) === 0 && k.indexOf(p + 'w_') !== 0 && !/attempt/.test(k)).sort().map((k) => [k, localStorage[k]])), P);
  const india = await saved();
  const old = await page.evaluate((p) => ({ f: Object.keys(JSON.parse(localStorage[p + 'cfg']).f).join(), s: JSON.parse(localStorage[p + 'scheme']) }), P);
  expect(old.f === 'name,roll,digits,cls,subj,date,tid,sign,instr' && old.s.pos === 2 && old.s.neg === 0.5, 'India: saved data as before: ' + JSON.stringify(old));

  const visit = async (c) => { await page.evaluate((r) => localStorage.setItem('edu.region', JSON.stringify(r)), BY[c]); await page.reload(); await page.waitForSelector('#preview .omr-page', { timeout: 15000 }); await page.waitForSelector('#segPaper', { state: 'attached' }); };
  const seen = () => page.evaluate(() => { const c = document.querySelector('#app').cloneNode(true); c.querySelectorAll('[data-in], .edu-about, .edu-related').forEach((e) => e.remove()); return c.textContent + [...document.querySelectorAll('#app input, #app textarea')].map((e) => ' ' + e.value + ' ' + e.placeholder).join(''); });
  await visit('US');
  expect((await page.textContent('.edu-title')).includes('Bubble Answer Sheet Maker'), 'US: its name');
  pp = await paper();
  expect(pp.w === 215.9 && pp.h === 279.4 && /letter/i.test(pp.rule) && await page.getAttribute('#segPaper [data-v="letter"]', 'aria-pressed') === 'true', 'US: Letter: ' + JSON.stringify(pp));
  const us = await seen(); expect(!INDIAN.test(us), 'US: nothing of an Indian exam: ' + (us.match(INDIAN) || ''));
  expect((await page.textContent('#preview')).includes('Student ID') && (await page.textContent('#preview')).includes('Score') && !(await page.isChecked('#f_sign')) && (await page.textContent('#preview .h-foot')).includes('Tools for Everyone'), 'US: Student ID and Score on the sheet, no signatures');
  expect(await page.$$eval('#presets [data-preset]', (l) => l.map((b) => b.dataset.preset).join()) === 'w10,w20,w25,w50,w75,w100,w100s', 'the sizes');
  await page.click('[data-preset="w100s"]'); await settle(); s = await pv();
  expect(s.q === 100 && s.secs === 4 && s.p === 1, '100 questions in 4 sections on one Letter page: ' + JSON.stringify(s));
  await page.click('[data-preset="w25"]'); await settle();
  await page.click('#segCopies button[data-v="2"]'); await settle();
  expect((await page.$$('#preview .omr-frame')).length === 2 && await page.$eval('#preview .cut', (e) => Math.abs(parseFloat(getComputedStyle(e).top) / 96 * 25.4 - 139.7) < 0.2), 'two sheets on one Letter page, the line in the middle');
  const inside = await page.$$eval('#preview .omr-frame', (l) => l.every((f) => { const b = f.getBoundingClientRect(); return [...f.querySelectorAll('.ob, .rb')].every((x) => { const r = x.getBoundingClientRect(); return r.left >= b.left && r.right <= b.right && r.bottom <= b.bottom; }); }));
  expect(inside, 'every circle lies on its half of the page');
  await page.fill('#fCount', '300'); await page.dispatchEvent('#fCount', 'change'); await settle(); s = await pv();
  expect(s.q === 300 && s.b === 1200, '300 questions still work: ' + JSON.stringify(s));
  await page.click('#btnDemo'); await settle();
  const put = async (q, o) => page.click(`#pr-r-${q} .pr-b[data-o="${o}"]`);
  await put(0, 1); await put(1, 0); await put(2, 0);
  await page.click('#btnSubmit'); await settle(); await page.click('#btnCheck'); await settle();
  const r4 = await page.$eval('#resultBody', (e) => ({ score: +e.dataset.score, max: +e.dataset.max, w: +e.dataset.w }));
  expect(r4.score === 2 && r4.max === 10 && r4.w === 1, 'US: one point each, nothing taken off: ' + JSON.stringify(r4));
  expect(/^[A-Z][a-z]{2} \d{1,2}, \d{4}/.test((await page.textContent('#histBody td')).trim()), 'US: the date as people write it there: ' + await page.textContent('#histBody td'));
  await page.click('#tab-make'); await page.click('#segPaper [data-v="a4"]'); await settle(); pp = await paper();
  expect(pp.w === 210 && pp.h === 297 && /A4/i.test(pp.rule), 'A4 can be chosen');
  await visit('US'); expect((await paper()).h === 297, 'the paper is remembered');
  await page.click('#segPaper [data-v="letter"]'); await visit('GB');
  expect((await paper()).h === 297, 'Letter picked in the US, where it is the usual paper: A4 again in the United Kingdom');
  await page.evaluate((p) => localStorage.removeItem(p + 'w_paper'), P);

  await visit('GB');
  pp = await paper(); await page.click('#tab-check'); const gb = await seen(); await page.click('#tab-make');
  expect(pp.w === 210 && pp.h === 297 && !INDIAN.test(gb) && !/\bPeriod\b|canceled|Practice on/.test(gb), 'United Kingdom: A4, nothing Indian: ' + JSON.stringify(pp) + (gb.match(INDIAN) || gb.match(/\bPeriod\b|canceled|Practice on/) || ''));
  if (lang === 'en') expect(gb.includes('2. Practise on screen') && gb.includes('Marks for a right answer'), 'United Kingdom: practise and marks');

  await page.evaluate(() => localStorage.removeItem('edu.region'));
  await page.reload(); await page.waitForSelector('#preview .omr-page', { timeout: 15000 });
  expect(await saved() === india && (await pv()).q === 100, 'back in India: the sheet saved there was not touched');
};
