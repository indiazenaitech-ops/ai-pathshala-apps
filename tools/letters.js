/* The ready letters of /letters/<id>/ : which letters are on which page, and their text. Wording: the Application & Letter Writer
 * (apps/application-letter-writer/content.js), so page and tool say the same; page texts: tools/letter-strings.js.
 * Pages: tools/build_letters.js. PDF, Word and share pictures: node tools/letters_pdf.js. The leave letters: seven in their guide (guides/_build/letters.js)
 * and 16 more, by situation, on the four pages of LEAVE_PAGES: all their words are in tools/leave/<lang>.json (check: tools/tests/_leave.check.js). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), { IDS: OWN, T } = require('./letter-strings'), LANGS = Object.keys(T);
const load = (file, key) => { const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'apps', 'application-letter-writer', file), 'utf8'))(w); return w[key]; };
const C = load('content.js', 'APP_CONTENT'), S = load('strings.js', 'APP_STRINGS'), LEAVE = require('../guides/_build/letters.js');
const APP = 'application-letter-writer', BLANK = '__________';
/* a letter: [type in the tool, own name (number in n) or the tool's name, extra]; extra: item, x = number in x that replaces the sample reason / experience */
/* the leave letters people search for one by one ("2 days leave letter in Kannada for class teacher"): [who gets it, who signs, the same kind of letter in the tool] for each of the 16 texts */
const LV = Object.fromEntries(LANGS.map(l => [l, JSON.parse(fs.readFileSync(path.join(__dirname, 'leave', l + '.json'), 'utf8'))]));
const LEAVE_PAGES = [
  { id: 'sick-leave-application', icon: '🤒', color: '--c1', more: ['medicine-chart', 'attendance-calculator'], letters: [['head', 'pupil'], ['class', 'pupil'], ['class', 'parent'], ['head', 'pupil']] },
  { id: 'leave-letter-1-2-3-days', icon: '📅', color: '--c3', more: ['age-date-calculator', 'attendance-calculator'], letters: [['class', 'pupil'], ['head', 'pupil'], ['head', 'pupil'], ['head', 'pupil']] },
  { id: 'teacher-leave-letter', icon: '👩‍🏫', color: '--c4', more: ['timetable-maker', 'holiday-planner'], letters: [['head', 'staff'], ['head', 'staff'], ['head', 'staff'], ['head', 'staff']] },
  { id: 'office-leave-application', icon: '🏢', color: '--c7', more: ['holiday-planner', 'hr-letter-maker'], letters: [['boss', 'staff'], ['boss', 'staff', 'sick_leave'], ['boss', 'staff'], ['boss', 'staff']] }
].map((p, i) => Object.assign(p, { leave: i }));
const IDS = LEAVE_PAGES.map(p => p.id).concat(OWN);
const PAGES = LEAVE_PAGES.concat([
  { id: 'bank-application', icon: '🏦', color: '--c5', more: ['upi-qr-standee', 'password-checker'], letters: [['bank_passbook', 0, { item: 'passbook' }], ['bank_passbook', 1, { item: 'atm', x: 0 }], ['bank_mobile'], ['bank_address'], ['bank_close']] },
  { id: 'school-application', icon: '🏫', color: '--c4', more: ['fee-receipt-maker', 'attendance-calculator'], letters: [['tc_request'], ['bonafide'], ['fee_concession']] },
  { id: 'job-application', icon: '💼', color: '--c7', more: ['resume-builder', 'biodata-maker'], letters: [['job_application', 2], ['job_application', 3, { x: 1 }]] },
  { id: 'resignation-letter', icon: '👋', color: '--c2', more: ['hr-letter-maker', 'salary-slip-maker'], letters: [['resignation', 4], ['resignation', 5, { x: 2 }], ['experience_certificate']] },
  { id: 'complaint-letter', icon: '📣', color: '--c1', more: ['electricity-bill-calculator', 'pdf-compress-convert'], letters: [['complaint_electricity', 6], ['complaint_municipal', 7], ['complaint_municipal', 8, { x: 3 }]] }
]);
const BY_ID = Object.fromEntries(PAGES.map(p => [p.id, p]));
const ON_HUBS = ['for-students', 'for-teachers', 'for-office', 'for-home', 'document-makers', 'everyday-tools', 'all-tools'];
/* the leave letters: their guide has its own folder per language (guides/kn/...), its short name is the tool's name for that letter, without "(school)" */
const leaveOf = l => ({ path: 'guides/' + (l === 'en' ? '' : l + '/') + 'leave-application-format/', name: S[l].ty_leave_school.replace(/\s*\(.*\)\s*$/, ''), icon: '🌴' });
const pathOf = (id, l) => (l === 'en' ? '' : l + '/') + 'letters/' + (id ? id + '/' : '');
/* aka: other names people type, most of them in Latin letters; the last one of tools/leave/ is for the guide */
const aka = (i, l) => ({ label: LV[l].aka[0], names: LV[l].aka[i + 1] });
const texts = (p, l) => { const [name, title, intro, ...tips] = p.leave === undefined ? T[l].p[OWN.indexOf(p.id)] : LV[l].p[p.leave]; return { name, title, intro, tips }; };
const name = (p, l) => texts(p, l).name;
const ofApp = slug => slug === APP ? PAGES : PAGES.filter(p => p.more.includes(slug));
const fill = (s, m) => s.replace(/\{(\w+)\}/g, (x, k) => { if (m[k] === undefined) throw new Error('letters: no value for {' + k + '}'); return m[k]; });

/* {d} a date, {c} class, {g} designation, {n} a name, {h} a time, {k} a number: all written in by hand */
function leaveLetters(p, l) {
  const c = C[l].c, t = C[l].t, withComma = s => (/[,،.:;]$/.test(s) ? s : s + (l === 'ur' ? '،' : ',')), to = { head: t.leave_school.to, class: LEAVE.T[l].ct, boss: t.leave_office.to };
  const map = { d: BLANK, c: '______', g: BLANK, n: BLANK, h: '______', k: '____' };
  return p.letters.map(([who, by, type], i) => {
    const [title, subj, ...body] = LV[l].l[p.leave * 4 + i], sign = [by === 'pupil' ? c.close_st : c.close, BLANK], add = k => sign.push(c[k] + ': ' + BLANK);
    if (by === 'pupil') { add('l_cls'); add('l_roll'); } else add(by === 'parent' ? 'l_mobile' : 'l_desig');
    const text = [[c.to, withComma(to[who]), BLANK + BLANK], [c.date + ' ' + BLANK], [c.subject + ' ' + subj], [c.sal], ...body.map(b => [fill(b, map)]), [c.thanks], sign].map(b => b.join('\n')).join('\n\n');
    return { n: i + 1, type: type || (by === 'staff' ? 'leave_office' : 'leave_school'), title, text };
  });
}
/* the letters of a page: { n, type, item, title, text } */
function lettersOf(p, l) {
  if (p.leave !== undefined) return leaveLetters(p, l);
  const c = C[l].c, w = T[l], comma = l === 'ur' ? '،' : ',', withComma = s => (/[,،.:;]$/.test(s) ? s : s + comma);
  return p.letters.map(([type, own, o], i) => {
    const t = C[l].t[type], e = o || {}, x = e.x === undefined ? null : w.x[e.x], school = p.id === 'school-application', bank = p.id === 'bank-application';
    const map = { cls: '______', acc: BLANK, addr: BLANK + BLANK, mob: BLANK, cons: BLANK, desig: BLANK, post: BLANK, qual: BLANK, from: BLANK, to: BLANK,
      item: c[e.item || 'passbook'], reason: x || t.s.reason || BLANK, exp: x || BLANK };
    const sign = [school ? c.close_st : c.close, BLANK], add = k => sign.push(c[k] + ': ' + BLANK);
    if (school) { add('l_cls'); add('l_roll'); }
    if (bank) add('l_acc');
    if (p.id === 'resignation-letter') add('l_desig');
    if (type === 'complaint_electricity') add('l_cons');
    if (!school && type !== 'bank_mobile' && type !== 'resignation') add('l_mobile');
    const text = [[c.to, withComma(t.to), BLANK + BLANK], [c.date + ' ' + BLANK], [c.subject + ' ' + fill(t.subj, map)], [c.sal], ...t.body.map(b => [fill(b, map)]), [c.thanks], sign].map(b => b.join('\n')).join('\n\n');
    return { n: i + 1, type, item: e.item, title: own === undefined ? S[l]['ty_' + type] : w.n[own], text };
  });
}
module.exports = { PAGES, LEAVE_PAGES, LV, aka, BY_ID, IDS, T, LANGS, ON_HUBS, APP, S, LEAVE, leaveOf, BLANK, pathOf, texts, name, ofApp, lettersOf };

/* for tools/forms_docx.py */
if (require.main === module && process.argv.includes('--json-word')) process.stdout.write(JSON.stringify(Object.fromEntries(LANGS.map(l => [l, Object.fromEntries(PAGES.map(p => ['letters:' + p.id, { title: name(p, l), letters: lettersOf(p, l).map(x => x.text) }]))]))));
