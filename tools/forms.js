/* The blank forms of /forms/<id>/ : which ones, their words and what is printed. Texts: tools/form-strings.js; the labels on a form are
 * those of the tool that fills the same form (apps/<slug>/strings.js), so paper and screen say the same.
 * Pages: tools/build_forms.js. PDFs, pictures and Excel files: node tools/forms_pdf.js (Excel: tools/forms_xlsx.py, Word: tools/forms_docx.py). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), W = require('./chart-words');
const { IDS, T } = require('./form-strings'), LANGS = Object.keys(T);
/* wide = printed across the page; xl / word = there is an Excel / a Word file too; app = the tool that fills it */
const FORMS = [
  { id: 'attendance-sheet', icon: '📋', color: '--c4', wide: 1, xl: 1, app: 'attendance-register', more: ['attendance-calculator', 'timetable-maker'] },
  { id: 'fee-receipt', icon: '🧾', color: '--c1', app: 'fee-receipt-maker', more: ['gst-invoice-maker', 'udhaar-khata'], guide: 'fee-receipt-format' },
  { id: 'salary-slip', icon: '💼', color: '--c5', xl: 1, app: 'salary-slip-maker', guide: 'in-hand-salary-calculator', more: ['salary-tax-calculator', 'gst-invoice-maker'] },
  { id: 'rent-receipt', icon: '🏠', color: '--c3', app: 'rent-receipt-maker', more: ['gst-invoice-maker', 'monthly-hisab'] },
  { id: 'class-timetable', icon: '🗓️', color: '--c7', wide: 1, xl: 1, app: 'timetable-maker', more: ['attendance-register', 'printable-calendar-maker'] },
  { id: 'question-paper', icon: '📃', color: '--c1', word: 1, app: 'question-paper-maker', more: ['quiz-maker', 'worksheet-generator', 'marks-report-card'], guide: 'question-paper-format-for-teachers' },
  { id: 'marriage-biodata', icon: '💍', color: '--c2', word: 1, note: 'wnote2', app: 'biodata-maker', more: ['passport-photo-sheet', 'pdf-compress-convert'], guide: 'marriage-biodata-format' },
  { id: 'fresher-resume', icon: '👔', color: '--c5', word: 1, note: 'wnote2', app: 'resume-builder', more: ['passport-photo-sheet', 'pdf-compress-convert'], guide: 'resume-format-for-freshers' }
];
const BY_ID = Object.fromEntries(FORMS.map(f => [f.id, f]));
const ON_HUBS = ['for-teachers', 'for-office', 'for-shops', 'for-home', 'printables', 'document-makers', 'teacher-tools', 'business-tools', 'all-tools'];
const pathOf = (id, l) => (l === 'en' ? '' : l + '/') + 'forms/' + (id ? id + '/' : '');
const at = f => IDS.indexOf(f.id), name = (f, l) => T[l].f[at(f)][0];
const ofApp = slug => FORMS.filter(f => f.app === slug || f.more.includes(slug));
/* the file to type in, if there is one */
const office = f => f.xl ? { ext: 'xlsx', name: 'Excel', type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } : f.word ? { ext: 'docx', name: 'Word', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' } : null;
const note = (f, l) => T[l][f.note || (f.xl ? 'xnote' : 'wnote')];
const officeText = (f, l) => T[l].xl.replace('Excel', office(f).name);
const cap = s => s.replace(/\b(?!and\b)[a-z]/g, c => c.toUpperCase());
function texts(f, l) {
  const S = T[l], [p, x] = S.f[at(f)], O = office(f), put = (s, n) => (O ? s.replace('Excel', O.name) : s).replace(/\{p\}/g, n).replace(/\{x\}/g, x);
  return { name: p, title: put(O ? S.tx : S.tp, l === 'en' ? cap(p) : p), desc: put(O ? S.dx : S.d, p), intro: l === 'en' ? x[0].toUpperCase() + x.slice(1) + '.' : x + (['hi', 'bn', 'pa', 'or'].includes(l) ? '।' : l === 'ur' ? '۔' : '.') };
}

/* ---------- the words on the forms ---------- */
const cache = {};
const load = (app, file, key) => cache[app + file] || (cache[app + file] = (() => { const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'apps', app, file + '.js'), 'utf8'))(w); return w[key]; })());
const strings = app => load(app, 'strings', 'APP_STRINGS'), words = app => load(app, 'content', 'APP_CONTENT');
function L(l) {
  const a = strings('attendance-register')[l], f = strings('fee-receipt-maker')[l], s = strings('salary-slip-maker')[l], r = strings('rent-receipt-maker')[l], t = strings('timetable-maker')[l], q = strings('question-paper-maker')[l];
  return { a, f, s, r, t, q, school: T[l].school, month: s.month, year: s.year, cls: a.class_label, days: W.words('days-and-months', l, ['', '', ''])[0].items.slice(0, 6).map(x => x.w) };
}
/* everything written on a form, as plain rows: used for the text on the page and for the Excel files */
function content(id, l) {
  const { a, f, s, r, t, q, ...x } = L(l), sec = (c, sub, n, m, o) => ({ h: q.p_section.replace('{x}', c), sub, marks: q.p_marks_each.replace('{n}', n).replace('{m}', m).replace('{t}', n * m), n, m, ...o });
  return {
    'attendance-sheet': () => ({ head: [x.school, x.cls, x.month, x.year, a.sign_teacher], cols: [a.col_roll, a.col_name, '1 – 31', a.st_P, a.st_A], keys: [[a.sh_P, a.st_P], [a.sh_A, a.st_A], [a.sh_T, a.st_T], [a.sh_V, a.st_V], [a.sh_H, a.st_H || a.holiday]], sign: [a.sign_teacher, a.sign_principal], days: 31, rows: 60 }),
    'fee-receipt': () => ({ head: [f.f_inst, f.f_addr, f.r_no, f.r_date, f.r_student, f.r_class, f.r_roll, f.r_parentname, f.r_period], cols: [f.r_particulars, f.r_amount], rows: [f.head_tuition, f.head_exam, f.head_transport, f.head_other], sums: [f.r_total, f.r_concession, f.r_late, f.r_paid, f.r_balance], words: f.r_words, mode: f.r_mode, modes: [f.mode_cash, f.mode_upi, f.mode_cheque, f.mode_bank], copies: [f.r_office, f.r_parent], cut: f.r_cut, sign: [f.r_recvby, f.r_sign] }),
    'salary-slip': () => ({ head: [s.co_name, s.co_addr], emp_h: s.s_emp_details, emp: [s.emp_name, s.emp_id, s.emp_desig, s.emp_dept, s.emp_doj, s.s_uan, s.s_pan, s.s_bank, s.s_days, s.s_paid, s.s_lop], month: s.month, earn_h: s.s_earn, ded_h: s.s_ded, amount: s.s_amount, earn: [s.e_basic, s.e_hra, s.e_da, s.e_conv, s.e_special, s.e_ot, s.e_bonus], ded: [s.s_pf, s.s_esi, s.d_pt, s.d_tds, s.d_adv], total_e: s.s_total_earn, total_d: s.s_total_ded, net: s.s_net, words: s.net_words, sign: [s.s_sign, s.emp_name] }),
    'rent-receipt': () => ({ head: [r.r_no, r.r_date, r.r_tenant, r.r_landlord, r.address, x.month, f.r_amount, s.net_words, r.r_mode, r.r_pan], modes: [r.mode_cash, r.mode_upi, r.mode_cheque, r.mode_bank], stamp: r.r_stamp, sign: r.r_sign, cut: f.r_cut, copies: 3 }),
    'class-timetable': () => ({ head: [x.school, x.cls, t.class_teacher], corner: t.col_day, time: t.col_time, days: x.days, periods: Array.from({ length: 8 }, (_, i) => t.period_n.replace('{n}', i + 1)), lunch: t.brk_lunch, after: 4 }),
    'question-paper': () => ({ head: [q.f_school, q.f_exam], meta: [q.p_class, q.p_subject, q.p_date, q.p_time], max: q.p_max, total: '50', student: [q.p_name, q.p_roll], instr_h: q.p_instr, instr: q.s_instr.split('\n'), or: q.p_or,
      sections: [sec('A', q.s_sec_a, 10, 1, { mcq: 6 }), sec('B', q.s_sec_b, 5, 2), sec('C', q.s_sec_c, 6, 5, { lines: 2, or: 1 })] }),
    'marriage-biodata': () => { const b = words('biodata-maker')[l], w = b.l, pick = (k, list) => ({ h: b.sec[k], rows: list.split(' ').map(x => w[x]) });      /* no horoscope in Urdu */
      return { heading: b.heading, photo: strings('biodata-maker')[l].sec_photo, sections: [pick('personal', 'name dob tob pob height education occupation income mother_tongue hobbies'), pick('family', 'father father_occ mother mother_occ brother sister native')]
        .concat(l === 'ur' ? [] : Object.assign(pick('horoscope', 'rashi nakshatra gotra manglik'), { two: 1 }), pick('contact', 'contact_person phone address')) }; },
    'fresher-resume': () => { const c = words('resume-builder')[l], u = strings('resume-builder')[l];
      return { name: u.f_name, contact: [c.l.phone, c.l.email, u.f_city], h: c.h, cols: [c.l.course, u.f_inst, c.l.board, c.l.year, c.l.marks], project: u.f_ptitle, org: u.f_org, role: u.f_role, summary: u.ph_summary, personal: [c.l.dob, c.l.father, c.l.nationality, c.l.address], decl: c.decl, place: c.l.place, date: c.l.date, signature: c.l.signature }; }
  }[id]();
}
/* the lines of text shown on the page: what a person finds on the paper */
function parts(id, l) {
  const c = content(id, l);
  return { 'attendance-sheet': () => [c.head.slice(0, 4), c.cols, c.keys.map(k => k.join(' = ')), c.sign], 'fee-receipt': () => [c.head, c.rows, c.sums, [c.words, c.mode + ': ' + c.modes.join(', ')], c.copies.concat(c.sign)], 'salary-slip': () => [c.head.concat(c.month), c.emp, c.earn.concat(c.total_e), c.ded.concat(c.total_d), [c.net, c.words, c.sign[0]]],
    'rent-receipt': () => [c.head.slice(0, 5), c.head.slice(5), c.modes, [c.stamp, c.sign]], 'class-timetable': () => [c.head, c.days, c.periods.concat(c.lunch), [c.time]], 'question-paper': () => [c.head.concat(c.meta, c.max + ': ' + c.total), c.student.concat(c.instr_h), ...c.sections.map(s => [s.h, s.sub, s.marks])],
    'marriage-biodata': () => [[c.heading, c.photo], ...c.sections.map(s => [s.h, ...s.rows])], 'fresher-resume': () => [[c.name, ...c.contact], [c.h.summary], [c.h.education, ...c.cols], [c.h.skills], [c.h.projects, c.h.internships], [c.h.languages, c.h.achievements], [c.h.personal, ...c.personal], [c.h.declaration, c.place, c.date, c.signature]] }[id]();
}

/* ---------- the printed page(s) ---------- */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const line = (label, cls) => `<p class="ln ${cls || ''}"><span>${esc(label)}</span><i></i></p>`, sig = label => `<p class="sig"><i></i><span>${esc(label)}</span></p>`, boxes = a => a.map(m => `<span class="bx">${esc(m)}</span>`).join('');
const top = (f, l) => `<h1>${esc(l === 'en' ? cap(name(f, l)) : name(f, l))}</h1>`;
const print = {
  'attendance-sheet': (c, f, l) => [0, 30].map(from => `<div class="page wide">${top(f, l)}<div class="row">${line(c.head[0], 'w3')}${line(c.head[1])}${line(c.head[2])}${line(c.head[3])}</div>
    <table class="att"><thead><tr><th class="r">${esc(c.cols[0])}</th><th class="nm">${esc(c.cols[1])}</th>${Array.from({ length: 31 }, (_, i) => `<th>${i + 1}</th>`).join('')}<th class="t">${esc(c.keys[0][0])}</th><th class="t">${esc(c.keys[1][0])}</th></tr></thead><tbody>${Array.from({ length: 30 }, (_, i) => `<tr><td class="r">${from + i + 1}</td><td class="nm"></td>${'<td></td>'.repeat(33)}</tr>`).join('')}</tbody></table>
    <div class="row end"><p class="keys">${c.keys.map(k => `<b>${esc(k[0])}</b> ${esc(k[1])}`).join(' &nbsp; ')}</p>${line(c.sign[0], 'w2')}${line(c.sign[1], 'w2')}</div>@@</div>`),
  'fee-receipt': (c, f, l) => [`<div class="page two">${c.copies.map((copy, i) => `<section class="rc">${line(c.head[0], 'big')}${line(c.head[1])}<header>${top(f, l)}<em>${esc(copy)}</em></header>
    <div class="g2">${c.head.slice(2).map((h, j) => line(h, j === 6 ? 'all' : '')).join('')}</div>
    <table><thead><tr><th>${esc(c.cols[0])}</th><th class="am">${esc(c.cols[1])}</th></tr></thead><tbody>${c.rows.map(x => `<tr><td>${esc(x)}</td><td></td></tr>`).join('')}<tr><td>&nbsp;</td><td></td></tr>${c.sums.map((x, k) => `<tr class="${k === 0 || k === 3 ? 'sum' : ''}"><td>${esc(x)}</td><td></td></tr>`).join('')}</tbody></table>
    ${line(c.words)}<div class="row end"><p class="pay">${esc(c.mode)}: ${boxes(c.modes)}</p>${line(c.sign[1], 'w2')}</div></section>${i ? '' : `<p class="cut"><span>✂ ${esc(c.cut)}</span></p>`}`).join('')}@@</div>`],
  'salary-slip': (c, f, l) => [`<div class="page sal">${line(c.head[0], 'big')}${line(c.head[1])}${top(f, l)}${line(c.month, 'mid')}<h2>${esc(c.emp_h)}</h2><div class="g2">${c.emp.map(x => line(x)).join('')}</div>
    <table><thead><tr><th>${esc(c.earn_h)}</th><th class="am">${esc(c.amount)}</th><th>${esc(c.ded_h)}</th><th class="am">${esc(c.amount)}</th></tr></thead><tbody>${Array.from({ length: 8 }, (_, i) => `<tr><td>${esc(c.earn[i] || '')}&nbsp;</td><td></td><td>${esc(c.ded[i] || '')}</td><td></td></tr>`).join('')}<tr class="sum"><td>${esc(c.total_e)}</td><td></td><td>${esc(c.total_d)}</td><td></td></tr></tbody></table>
    <p class="net"><b>${esc(c.net)}</b><i>₹</i></p>${line(c.words)}${line('')}<div class="row end sg">${sig(c.sign[1])}${sig(c.sign[0])}</div>@@</div>`],
  'rent-receipt': (c, f, l) => [`<div class="page rent">${[0, 1, 2].map(i => `<section class="rc">${top(f, l)}<div class="g2">${c.head.slice(0, 4).map(h => line(h)).join('')}${line(c.head[4], 'all')}${line(c.head[5])}${line(c.head[6])}${line(c.head[7], 'all')}</div>
    <div class="row end"><div class="lft"><p class="pay">${esc(c.head[8])}: ${boxes(c.modes)}</p>${line(c.head[9])}</div><p class="stamp">${esc(c.stamp)}</p>${sig(c.sign)}</div></section>${i < 2 ? `<p class="cut"><span>✂ ${esc(c.cut)}</span></p>` : ''}`).join('')}@@</div>`],
  'class-timetable': (c, f, l) => [`<div class="page wide">${top(f, l)}<div class="row">${line(c.head[0], 'w3')}${line(c.head[1])}${line(c.head[2], 'w2')}</div>
    <table class="tt"><thead><tr><th class="d">${esc(c.corner)}</th>${c.periods.map((p, i) => `<th>${esc(p)}</th>${i === c.after - 1 ? '<th class="br"></th>' : ''}`).join('')}</tr><tr class="tm"><th class="d">${esc(c.time)}</th>${c.periods.map((p, i) => `<td></td>${i === c.after - 1 ? '<td class="br"></td>' : ''}`).join('')}</tr></thead><tbody>${c.days.map((d, k) => `<tr><th class="d">${esc(d)}</th>${c.periods.map((p, i) => `<td></td>${i === c.after - 1 && !k ? `<td class="br" rowspan="6"><span>${esc(c.lunch)}</span></td>` : ''}`).join('')}</tr>`).join('')}</tbody></table>@@</div>`],
  'question-paper': (c, f, l) => { let n = 0;
    const q = (s, i) => `<div class="q"><p><b>${++n}.</b><i></i><em>(${s.m})</em></p>${s.mcq > i ? `<p class="op">${'abcd'.split('').map(x => `<span>(${x})</span><i></i>`).join('')}</p>` : s.lines ? '<p class="l2"><i></i></p>' : ''}</div>`;
    const part = s => `<header class="sec"><h2>${esc(s.h)}</h2><p><b>${esc(s.sub)}</b><b>${esc(s.marks)}</b></p></header>${Array.from({ length: s.n }, (_, i) => q(s, i)).join('')}${s.or ? `<p class="or">${esc(c.or)}</p><div class="q"><p class="l2"><i></i></p><p class="l2"><i></i></p></div>` : ''}`;
    return [`<div class="page qp">${line(c.head[0], 'big')}${line(c.head[1])}<div class="g2">${c.meta.map(x => line(x)).join('')}<p class="ln"><span>${esc(c.max)}: <b>${c.total}</b></span></p>${line(c.student[1])}${line(c.student[0], 'all')}</div><div class="ins"><b>${esc(c.instr_h)}</b><ul>${c.instr.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>${part(c.sections[0])}@@</div>`,
      `<div class="page qp p2">${part(c.sections[1])}${part(c.sections[2])}@@</div>`]; },
  'marriage-biodata': c => [`<div class="page bio"><div class="frame">${'<b class="cn"></b>'.repeat(4)}<h1>${esc(c.heading)}</h1>${c.sections.map((s, i) => `<h2><span>${esc(s.h)}</span></h2><div class="${s.two ? 'g2' : 'bd'}${i ? '' : ' ph'}">${i ? '' : `<p class="photo">${esc(c.photo)}</p>`}${s.rows.map(x => line(x)).join('')}${i === c.sections.length - 1 ? line('') : ''}</div>`).join('')}</div>@@</div>`],
  'fresher-resume': c => { const h = x => `<h2>${esc(x)}</h2>`, blank = n => line('').repeat(n);
    return [`<div class="page cv">${line(c.name, 'big')}<div class="row">${c.contact.map(x => line(x)).join('')}</div>${h(c.h.summary)}${blank(2)}${h(c.h.education)}
    <table><thead><tr>${c.cols.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${`<tr>${'<td></td>'.repeat(5)}</tr>`.repeat(3)}</tbody></table>${h(c.h.skills)}${blank(2)}${h(c.h.projects)}${line(c.project)}${blank(1)}${line(c.project)}${blank(1)}${h(c.h.internships)}<div class="row">${line(c.role)}${line(c.org)}</div>${blank(1)}
    <div class="row top"><div class="hf">${h(c.h.languages)}${blank(2)}</div><div class="hf">${h(c.h.achievements)}${blank(2)}</div></div>${h(c.h.personal)}<div class="g2">${c.personal.slice(0, 3).map(x => line(x)).join('')}</div>${line(c.personal[3])}${h(c.h.declaration)}<p class="dc">${esc(c.decl)}</p><div class="row end">${line(c.place)}${line(c.date)}${sig(c.signature)}</div>@@</div>`]; }
};
const pages = (f, l) => print[f.id](content(f.id, l), f, l).map(h => h.replace('@@', `<footer dir="ltr">apnipathshala.ai</footer>`));
module.exports = { FORMS, BY_ID, IDS, T, LANGS, ON_HUBS, pathOf, name, ofApp, office, officeText, note, texts, content, parts, pages };

const kind = process.argv.includes('--json-word') ? 'word' : process.argv.includes('--json') ? 'xl' : '';
if (require.main === module && kind) process.stdout.write(JSON.stringify(Object.fromEntries(LANGS.map(l => [l, Object.fromEntries(FORMS.filter(f => f[kind]).map(f => [f.id, Object.assign(content(f.id, l), { title: name(f, l) })]))]))));
