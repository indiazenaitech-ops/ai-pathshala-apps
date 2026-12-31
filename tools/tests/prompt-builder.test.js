/* Interaction test for Prompt Builder (run by tools/verify.js in en and hi). */
module.exports = async function ({ page, lang, expect, t }) {
  await page.waitForSelector('#preview', { state: 'attached' });
  const C = await page.evaluate((L) => window.APP_CONTENT[L], lang);
  const score = async () => +(await page.textContent('#q-score')).trim();
  const preview = async () => (await page.textContent('#preview')) || '';
  const dialogs = [];
  page.on('dialog', (d) => dialogs.push(d.message()));
  const other = lang === 'ta' ? 'bn' : 'ta';   // a second page language for the switching checks

  // 1) First visit: the "explain" template is loaded in the UI language, prompt is assembled in that language.
  expect((await page.inputValue('#f-task')) === C.templates.explain.task, 'default template task loaded in ' + lang);
  let pv = await preview();
  expect(pv.includes(C.asm.lang), 'preview contains the answer-language line');
  expect(pv.includes(C.asm.audv.c6_8), 'preview contains the audience phrase');
  expect((await score()) === 85, 'template has all six parts but unfilled [blanks] → 85, got ' + (await score()));
  expect((await page.$$('#q-tips .tip-br')).length === 1, 'tip about [square brackets] is shown');
  // An untouched template follows the page language (re-localised), and comes back.
  await page.selectOption('#edu-lang', other);
  const O = await page.evaluate((L) => window.APP_CONTENT[L], other);
  expect((await page.inputValue('#f-task')) === O.templates.explain.task, 'untouched template re-localised to ' + other);
  expect((await page.inputValue('#f-lang')) === other, 'answer language follows the page language while untouched');
  await page.selectOption('#edu-lang', lang);
  expect((await page.inputValue('#f-task')) === C.templates.explain.task, 'template back in ' + lang);
  await page.fill('#f-task', C.templates.explain.task.replace(/\[[^\]]*\]/g, 'friction'));
  expect((await score()) === 100, 'filling the [blank] gives 100, got ' + (await score()));
  expect((await page.$$('#q-tips .tip-br')).length === 0, 'bracket tip disappears');

  // 2) Clear the form (confirm is auto-accepted).
  await page.click('#btn-reset');
  expect((await page.inputValue('#f-task')) === '', 'task cleared');
  expect(await page.isHidden('#preview'), 'preview hidden when the form is empty');
  expect((await score()) === 0, 'score 0 after clearing');

  // 3) Build a prompt by hand; the quality meter adds up the parts.
  await page.fill('#f-role', 'a friendly maths teacher');
  await page.fill('#f-task', 'Explain fractions with 3 examples from an Indian market');
  expect((await score()) === 45, 'role + task = 45, got ' + (await score()));
  await page.selectOption('#f-aud', 'c6_8');
  await page.selectOption('#f-fmt', 'table');
  expect((await score()) === 75, 'role + task + audience + format = 75, got ' + (await score()));
  pv = await preview();
  expect(pv.includes(C.asm.role.replace('{x}', 'a friendly maths teacher')), 'role sentence assembled in ' + lang);
  expect(pv.includes(C.asm.fmt.table), 'table format sentence in preview');

  // Switching the page language must not turn typed English into a mixed-language prompt.
  await page.selectOption('#edu-lang', other);
  expect((await page.inputValue('#f-lang')) === lang, 'typed prompt keeps its answer language when the page language changes');
  pv = await preview();
  expect(pv.includes(C.asm.role.replace('{x}', 'a friendly maths teacher')), 'scaffold stays in ' + lang + ' after the page language changes');
  await page.selectOption('#edu-lang', lang);

  // Numbered rules lose their "1." marker, but a decimal such as 3.5 is kept.
  await page.fill('#f-cons', ['1. Keep it short', '3.5 marks for each answer'].join(String.fromCharCode(10)));
  pv = await preview();
  expect(pv.includes('- Keep it short') && pv.includes('- 3.5 marks for each answer'), 'list markers stripped, decimals kept');
  await page.fill('#f-cons', '');

  await page.click('#chips .chip[data-chip="0"]');
  expect((await page.inputValue('#f-cons')).trim() === C.chips[0].text, 'quick-add chip inserts its rule');
  expect((await page.getAttribute('#chips .chip[data-chip="0"]', 'aria-pressed')) === 'true', 'chip shows as pressed');
  await page.fill('#f-context', 'Class 6, NCERT Maths chapter on fractions');
  expect((await score()) === 100, 'all six parts = 100, got ' + (await score()));
  expect((await page.$$('#q-list li.ok')).length === 6, 'six ticks in the checklist');

  // 4) Answer language: Tamil, then Urdu (right-to-left preview).
  await page.selectOption('#f-lang', 'ta');
  const TA = await page.evaluate(() => window.APP_CONTENT.ta.asm);
  pv = await preview();
  expect(pv.includes(TA.lang) && pv.includes(TA.audv.c6_8), 'prompt re-assembled in Tamil');
  expect(pv.includes(TA.role.replace('{x}', 'a friendly maths teacher')), 'Tamil role frame used');
  await page.selectOption('#f-lang', 'ur');
  expect((await page.getAttribute('#preview', 'dir')) === 'rtl', 'Urdu preview is right-to-left');

  // 5) Personal-data warning.
  await page.fill('#f-context', 'Call Ramesh on 98765 43210 about the test');
  expect(await page.isVisible('#pii'), 'phone number triggers the personal-data warning');
  expect(await page.isVisible('#preview-card #pii'), 'warning is shown next to the Copy button');
  await page.fill('#f-context', 'Aadhaar 2345 6789 0123, email ravi@example.com');
  const piiText = await page.textContent('#pii');
  expect(piiText.includes(t('pii_aadhaar')) && piiText.includes(t('pii_email')), 'Aadhaar-like number and email both named in the warning');
  await page.fill('#f-context', 'Class 6, NCERT Maths chapter on fractions');
  expect(await page.isHidden('#pii'), 'warning disappears when the number is removed');

  // 6) Save a favourite.
  await page.fill('#fav-name', 'Fractions table');
  await page.click('#btn-save');
  expect((await page.$$('#favs .fav')).length === 1, 'one favourite saved');
  expect((await page.textContent('#favs .fav-name')).includes('Fractions table'), 'favourite has its name');
  await page.click('#btn-save');
  expect((await page.$$('#favs .fav')).length === 1, 'pressing Save again does not add a copy');

  // 7) Template gallery fills the form in the answer language (Urdu).
  await page.click('.tpl[data-tpl="mcq10"]');
  const UR = await page.evaluate(() => window.APP_CONTENT.ur);
  expect((await page.inputValue('#f-fmt')) === 'quiz', 'MCQ template sets the quiz format');
  expect((await page.inputValue('#f-task')) === UR.templates.mcq10.task, 'template text is in the answer language');

  // 8) Everything survives a reload.
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(600);
  expect((await page.$$('#favs .fav')).length === 1, 'favourite persists after reload');
  expect((await page.inputValue('#f-fmt')) === 'quiz', 'draft persists after reload');
  expect((await page.inputValue('#f-lang')) === 'ur', 'answer language persists after reload');

  // 9) Load the favourite back, switch the answer language back, copy.
  await page.click('#favs .fav-load');
  expect((await page.inputValue('#f-task')) === 'Explain fractions with 3 examples from an Indian market', 'favourite loads back');
  await page.selectOption('#f-lang', lang);
  pv = await preview();
  expect(pv.includes(C.asm.rules) && pv.includes(C.chips[0].text), 'rules section assembled');
  await page.click('#btn-copy');
  await page.waitForSelector('.edu-toast', { timeout: 3000 });

  // 10) A shared link (#p=...) opens the same prompt on another device.
  const shared = { role: 'a Class 8 maths teacher', task: 'Make 5 word problems on percentages using Indian prices in Rs', context: 'Class 8, NCERT chapter Comparing Quantities', aud: 'c6_8', fmt: 'list', tone: 'friendly', len: 'short', cons: 'Give an answer key at the end.', ex: '', alang: lang };
  const packed = await page.evaluate((o) => EDU.pack(o), shared);
  const base = page.url().split('#')[0];
  // (a) pasted into a tab where the app is already open: only the #hash changes
  await page.goto(base + '#p=' + packed);
  await page.waitForTimeout(400);
  expect((await page.inputValue('#f-task')) === shared.task, 'shared link (same tab) fills the task');
  expect(dialogs.filter((m) => m === t('confirm_load')).length === 1, 'same-tab shared link asks before replacing an unsaved prompt');
  // (b) opened fresh (e.g. from WhatsApp) over an unsaved prompt: asks first, too
  await page.fill('#f-task', 'My unsaved work on fractions for Class 6 students');
  await page.goto('about:blank');
  await page.goto(base + '#p=' + packed, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  expect(dialogs.filter((m) => m === t('confirm_load')).length === 2, 'fresh page load of a shared link asks before replacing an unsaved prompt');
  expect((await page.inputValue('#f-task')) === shared.task, 'shared link fills the task');
  expect((await page.inputValue('#f-fmt')) === 'list', 'shared link sets the format');
  expect(!page.url().includes('#p='), 'share hash is removed after loading');
  expect((await score()) === 100, 'shared prompt scores 100, got ' + (await score()));

  // 11) A damaged favourite (bad timestamp, empty prompt) must not break the app.
  await page.evaluate(() => localStorage.setItem('edu.prompt-builder.favs', JSON.stringify([
    { id: 'a', name: 'old', at: 1e20, s: { task: 'Explain the water cycle to Class 5' } }, { id: 'b', s: 'broken' }, null])));
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(400);
  expect((await page.$$('#favs .fav')).length === 1, 'damaged favourites skipped, good one shown');
  expect((await preview()).includes(shared.task), 'prompt still renders with damaged storage');


  // 12) India keeps its own lists: 11 templates, Class 1 to 12, six formats, twelve languages, nothing new in the saved draft.
  const { BY } = require('../world/regions');
  const visit = async (c) => {
    const r = c && BY[c];
    await page.evaluate((v) => {
      Object.keys(localStorage).filter((k) => k.indexOf('edu.prompt-builder.') === 0).forEach((k) => localStorage.removeItem(k));
      if (v) localStorage.setItem('edu.region', v); else localStorage.removeItem('edu.region');
    }, r ? JSON.stringify({ c: r.c, n: r.n, cur: r.cur, s: r.s, d: r.d, tag: r.tag, tel: r.tel, k: r.k, p: r.p }) : '');
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(500);
  };
  const values = (sel) => page.$$eval(sel + ' option', (a) => a.map((o) => o.value).join(' '));
  const tplIds = () => page.$$eval('.tpl', (a) => a.map((o) => o.getAttribute('data-tpl')).join(' '));
  const indian = async (when) => {
    expect((await tplIds()) === 'lesson5e mcq10 explain rubric parentletter story essayfb timetable debate summary interview', when + ': the 11 templates');
    expect((await values('#f-aud')) === ' c1_5 c6_8 c9_10 c11_12 ug teachers parents general', when + ': the audiences');
    expect((await values('#f-fmt')) === ' list table paragraph quiz steps letter', when + ': the formats');
    expect((await values('#f-lang')) === 'en hi bn mr gu pa or ta te kn ml ur', when + ': the twelve languages');
    expect((await page.inputValue('#f-task')) === C.templates.explain.task, when + ': the first template');
    expect((await page.textContent('#chips')).includes(C.chips[1].label), when + ': the NCERT chip');
    expect(!('out' in await page.evaluate(() => JSON.parse(localStorage.getItem('edu.prompt-builder.draft')))), when + ': the draft has no new field');
  };
  await visit(''); await indian('India');

  // 13) Abroad, in English: other templates, readers and languages, and nothing Indian. In another language the page stays as it is.
  await visit('US');
  if (lang !== 'en') await indian('US in ' + lang);
  else {
    expect((await tplIds()) === 'email resume cover interview summary feedback notes post product ideas compare trip meals explain study quiz lesson code', 'US: 18 other templates');
    expect((await page.inputValue('#f-lang')) === 'en-us', 'US: American spelling first');
    expect((await page.inputValue('#f-task')).startsWith('Write an email'), 'US: starts with an email');
    expect((await score()) === 85, 'US: a template with blanks scores 85, got ' + (await score()));
    const all = [];
    for (const id of (await tplIds()).split(' ')) { await page.click('.tpl[data-tpl="' + id + '"]'); const p = await preview(); expect((await score()) === 85, 'US ' + id + ': all six parts filled, blanks left, got ' + (await score())); all.push(p); }
    const whole = all.join(' ') + ' ' + await page.evaluate(() => [...document.querySelectorAll('.edu-intro, #howto, #tpl-card, .pb-layout, #safety-card, #favs-card')].map((e) => e.textContent).join(' ') + [...document.querySelectorAll('main [placeholder]')].map((e) => e.placeholder).join(' '));
    expect(!/undefined|NCERT|CBSE|India|Class \d|Aadhaar|₹|cricket/i.test(whole), 'US: nothing Indian: ' + ((/.{20}(undefined|NCERT|CBSE|India|Class \d|Aadhaar|₹|cricket).{20}/i.exec(whole) || [''])[0]));
    expect(/Resume bullet points/.test(whole) && /\$800/.test(whole), 'US: resume, and a budget in dollars');
    expect(/does not call an AI/.test(await page.textContent('#preview-note')), 'US: says that no AI is called');
    // the answer language is only named: the prompt itself stays English
    await page.click('.tpl[data-tpl="trip"]'); await page.selectOption('#f-lang', 'es');
    pv = await preview();
    expect(pv.includes('Write the whole answer in Spanish.') && pv.includes('Task: Plan a trip'), 'US: answer in Spanish, prompt in English');
    expect((await page.getAttribute('#preview', 'dir')) === 'ltr', 'US: prompt box reads from the left');
    await page.click('#btn-save');
    expect((await page.textContent('#favs')).includes('Spanish'), 'US: the saved prompt names its language');
    // private data: a card number, a phone number, an email address
    for (const [x, key] of [['Card 4111 1111 1111 1111', 'pii_aadhaar'], ['SSN 078-05-1120', 'pii_aadhaar'], ['Call (212) 555-0123', 'pii_phone'], ['Ring 020 7946 0018', 'pii_phone'], ['Tel +49 30 901820', 'pii_phone'], ['mail emma@example.com', 'pii_email']]) {
      await page.fill('#f-context', x); expect(await page.isVisible('#pii') && (await page.textContent('#pii')).includes(await page.evaluate((k) => EDU.t(k), key)), 'US: warns about ' + x);
    }
    await page.fill('#f-context', 'Order 1234 5678 9012 3456 from 2026-12-31, 1,250 pieces'); expect(await page.isHidden('#pii'), 'US: an order number, a date and an amount are no private data');
    // a prompt shared from India opens without a gap
    const from = await page.evaluate((o) => EDU.pack(o), { role: 'a teacher', task: 'Explain fractions with examples', context: 'A school class', aud: 'c11_12', fmt: 'list', tone: 'friendly', len: 'short', cons: '', ex: '', alang: 'hi' });
    await page.goto(base + '#p=' + from); await page.waitForTimeout(400);
    pv = await preview(); expect((await page.inputValue('#f-aud')) === 'c9_10' && (await page.inputValue('#f-lang')) === 'hi' && pv.includes('in Hindi.') && !pv.includes('undefined'), 'US: a prompt shared from India opens');
    // Australian and French ways to write a phone number, a card right after a date; and no alarm without a reason
    for (const [x, key] of [['Call 0412 345 678', 'pii_phone'], ['Call (02) 9876 5432', 'pii_phone'], ['Call 01 23 45 67 89', 'pii_phone'], ['valid 12/27 4111 1111 1111 1111', 'pii_aadhaar']]) {
      await page.fill('#f-context', x); expect(await page.isVisible('#pii') && (await page.textContent('#pii')).includes(await page.evaluate((k) => EDU.t(k), key)), 'warns about ' + x);
    }
    // the chosen language of the answer stays after Clear
    await visit('US'); await page.selectOption('#f-lang', 'es'); await page.click('#btn-reset'); await page.waitForTimeout(150);
    expect((await page.inputValue('#f-lang')) === 'es' && (await page.inputValue('#f-task')) === '', 'US: Clear empties the form and keeps Spanish');
    // a change of country: an untouched template and the first language follow, without a question
    await visit('US'); await page.click('.tpl[data-tpl="trip"]'); await page.waitForTimeout(150); expect((await preview()).includes('$'), 'US: the trip counts in dollars');
    await page.evaluate((v) => localStorage.setItem('edu.region', v), JSON.stringify(BY.DE)); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(500);
    pv = await preview(); expect(pv.includes('€') && !pv.includes('$') && (await page.inputValue('#f-lang')) === 'en-gb', 'US, then Germany: the trip counts in euros, got ' + (pv.match(/.{20}(€|\$).{10}/) || [''])[0]);
    await visit('GB');
    expect((await page.textContent('#tpls')).includes('CV bullet points') && (await page.inputValue('#f-lang')) === 'en-gb', 'UK: CV and British spelling');
    await visit('DE');
    expect((await values('#f-lang')).startsWith('en-gb en-us de '), 'Germany: German right after English');
    // and in Hindi the page has its own lists again
    await page.selectOption('#edu-lang', 'hi'); await page.waitForTimeout(200);
    const HI = await page.evaluate(() => window.APP_CONTENT.hi);
    expect((await values('#f-aud')).includes('c11_12') && (await page.inputValue('#f-task')) === HI.templates.explain.task, 'Germany, page in Hindi: the lists and the template of the page');
    await page.selectOption('#edu-lang', 'en'); await page.waitForTimeout(200);
    expect((await tplIds()).startsWith('email ') && !(await preview()).includes('undefined'), 'back in English: the lists for abroad');
  }
  await visit('');
  await indian('India again');
};
