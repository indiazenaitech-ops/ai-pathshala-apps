#!/usr/bin/env node
/* The maths lessons: /vedic-maths/ (all lessons) and /vedic-maths/<lesson>/, one static page per lesson and language.   node tools/build_maths.js   (part of build_all.js)
 * Which lessons, texts, sums: tools/maths/ (start with index.js). It also writes shared/maths.js (the sums + tools/maths/page.js, what the page does).
 * PDFs and share pictures in vedic-maths/files/: node tools/maths_pdf.js. Page frame: tools/page_shell.js, look: shared/hub.css, shared/chart.css, shared/maths.css. Generated: never edit by hand. */
'use strict';
const fs = require('fs'), path = require('path'), X = require('./maths'), B = require('./site_blocks'), P = require('./page_shell'), W = require('./chart-words'), WS = require('./chart-word-strings'), COMMON = require('./common_words');
const { SITE, LANGS, esc, brandOf } = B, { M, T, LESSONS, GROUPS, text } = X, bySlug = Object.fromEntries(B.load('catalog.js', 'EDU_CATALOG').map(a => [a.slug, a]));
const days = l => { const d = W.words('days-and-months', l, WS.S[l].m)[0].items.map(x => x.w); return [d[6], ...d.slice(0, 6)]; };      /* Sunday first */
{ const bad = []; for (const l of LANGS) { if (!T[l]) bad.push('tools/maths/' + l + '.json'); for (const f of ['vedic-maths-tricks-' + l + '.pdf', 'vedic-maths-' + l + '.jpg']) if (!P.has(X.DIR + 'files/' + f)) bad.push(X.DIR + 'files/' + f + ' (run tools/maths_pdf.js)'); }
  if (bad.length && !process.argv.includes('--draft')) { console.error('maths: missing ' + bad.slice(0, 12).join(', ')); process.exit(1); } }
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m), cut = (s, n) => s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[ ,.:;।۔]+$/, '') + ' …';
const pdf = l => X.DIR + 'files/vedic-maths-tricks-' + l + '.pdf', og = l => SITE + X.DIR + 'files/vedic-maths-' + l + '.jpg';
const pdfBtn = (l, up, main) => `<a class="btn${main ? ' btn-primary' : ''}" href="${up + pdf(l)}" download><span aria-hidden="true">⬇</span> ${esc(T[l].ui.b_pdf)}</a>`;
/* numbers run from left to right; a sample with Urdu words runs from right to left, its arrow too */
const sample = s => /[؀-ۿ]/.test(s) ? `<bdi class="mx-n rt">${esc(s).replace(/→/g, '←')}</bdi>` : `<bdi class="mx-n">${esc(s)}</bdi>`;
/* the same in a text without markup (search results, WhatsApp): signs that keep a sum from left to right in an Urdu line */
const inText = (s, l) => l === 'ur' && !/[؀-ۿ]/.test(s) ? '\u2066' + s + '\u2069' : s;
const tools = (l, up, list) => P.toolCards(list.map(s => bySlug[s]), l, up, a => `${(l === 'en' ? up : up.slice(3))}apps/${a.slug}/`);
/* a worked example: the question, the picture if there is one, the steps */
function example(x, l, p) {
  const tx = text(x.id, l), L = M.L[x.id], pic = L.pic ? L.pic(p) : '';
  return `<li class="mx-ex"><h3>${sample(L.sum(p)) || M.question(x.id, tx, p, days(l))}</h3>${pic}<ol class="mx-steps">${M.steps(x.id, tx, p, days(l)).map(s => `<li${s.end ? ' class="end"' : ''}><span>${s.h}</span></li>`).join('')}</ol></li>`;
}
function lesson(x, l) {
  const tx = text(x.id, l), u = T[l].ui, L = M.L[x.id], at = X.pathOf(x.slug, ''), links = B.langLinks(X.DIR + x.slug + '/'), url = links.url(l), up = l === 'en' ? '../../' : '../../../', root = up + (l === 'en' ? '' : l + '/'), home = SITE + (l === 'en' ? '' : l + '/'), rtl = l === 'ur', pl = s => M.plain(s, rtl);
  const i = LESSONS.indexOf(x), prev = LESSONS[i - 1], next = LESSONS[i + 1], title = fill(u.title_l, { name: tx.name }), desc = cut(fill(u.desc_l, { tagline: tx.tagline, sample: inText(tx.sample, l) }), 175);
  const ld = P.ld({ l, url, title, desc, type: ['WebPage', 'LearningResource'], crumbs: [[brandOf[l], home], [u.crumb, home + X.DIR], [tx.name, url]], more: { learningResourceType: 'lesson', teaches: tx.name, isPartOf: { '@type': 'Course', '@id': home + X.DIR + '#course', name: u.h1, url: home + X.DIR, description: u.intro, inLanguage: l, provider: { '@type': 'Organization', name: 'AI Pathshala', url: SITE } } } });
  const step = (y, cls, label) => y ? `<a class="mx-go ${cls}" href="../${y.slug}/"><small>${esc(label)}</small><b>${esc(X.name(y.id, l))}</b></a>` : '<span></span>';
  const body = `<div class="mx-cols">
    <section class="card mx-how" aria-labelledby="mx-how"><h2 id="mx-how">${esc(u.h_how)}</h2><ol>${tx.how.map(s => `<li>${pl(s)}</li>`).join('')}</ol></section>
    <section class="card mx-why" aria-labelledby="mx-why"><h2 id="mx-why">${esc(u.h_why)}</h2><p>${pl(tx.why)}</p>${tx.note ? `<h2>${esc(u.h_note)}</h2><p>${pl(tx.note)}</p>` : ''}</section>
    </div>
    <section class="mx-sec" aria-labelledby="mx-exs"><h2 class="hub-h" id="mx-exs">${esc(u.h_examples)}</h2><ul class="mx-exs">${L.ex.map(p => example(x, l, p)).join('')}</ul></section>
    <div class="mx-cols no-print" id="mx-live">
      <section class="card" aria-labelledby="mx-try-h"><h2 id="mx-try-h">${esc(u.h_try)}</h2><div id="mx-try"></div></section>
      <section class="card" aria-labelledby="mx-quiz-h"><h2 id="mx-quiz-h">${esc(u.h_quiz)}</h2><div id="mx-quiz"></div></section>
    </div>
    <nav class="mx-nav no-print" aria-label="${esc(u.b_all)}">${step(prev, 'prev', u.b_prev)}<a class="btn" href="../">${esc(u.b_all)}</a>${step(next, 'next', u.b_nextl)}</nav>
    <section class="ch-tools no-print" aria-labelledby="ch-tools-h"><h2 class="hub-h" id="ch-tools-h">${esc(u.h_tools)}</h2>
      ${tools(l, up, ['vedic-maths'].concat(Object.keys(X.APPS).filter(s => s !== 'vedic-maths' && X.APPS[s].includes(x.id))).concat(['math-practice', 'worksheet-generator', 'brain-puzzles']).filter((s, k, a) => a.indexOf(s) === k).slice(0, 4))}
    </section>`;
  const conf = { id: x.id, tx: { q: tx.q, q_check: tx.q_check, steps: tx.steps }, ui: Object.fromEntries(Object.entries(u).filter(([k]) => /^(b_show|b_check|b_next|your_|right|wrong|score|yes|no$|remainder|f_|bad|abacus)/.test(k))), days: x.id === 'weekday' ? days(l) : undefined };
  return P.shell({ l, url, L: links, up, root, by: 'build_maths.js', title, desc, og: og(l), ld, conf: { id: x.slug, dir: X.DIR, lang: l, s: { wa_hub: tx.name + ': ' + inText(tx.sample, l) + ' {url}' }, m: conf }, color: x.color, cat: 'math', cls: 'chart-page maths-page', css: ['edu.css', 'hub.css', 'chart.css', 'maths.css'], js: ['edu.js', 'hub.js', 'maths.js'], icon: x.icon,
    crumbs: [[u.crumb, '../'], [tx.name]], h1: tx.name, intro: tx.tagline, act: `<p class="mx-sample">${sample(tx.sample)}</p>`, body, langs: LANGS });
}
function index(l) {
  const u = T[l].ui, links = B.langLinks(X.DIR), url = links.url(l), up = l === 'en' ? '../' : '../../', root = up + (l === 'en' ? '' : l + '/'), home = SITE + (l === 'en' ? '' : l + '/');
  const ld = P.ld({ l, url, title: u.title, desc: u.intro, type: 'CollectionPage', crumbs: [[brandOf[l], home], [u.crumb, url]], more: { mainEntity: { '@type': 'ItemList', numberOfItems: LESSONS.length, itemListElement: LESSONS.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: X.name(x.id, l), url: url + x.slug + '/' })) }, associatedMedia: { '@type': 'MediaObject', name: u.crumb + ' (PDF)', contentUrl: SITE + pdf(l), encodingFormat: 'application/pdf' } } });
  let n = 0; const body = GROUPS.map(([g, icon, color, list]) => `<section class="mx-sec" id="${g.slice(2)}" aria-labelledby="mx-${g}" style="--cat: var(${color})"><h2 class="hub-h" id="mx-${g}"><span aria-hidden="true">${icon}</span> ${esc(u[g])}</h2>
      <ol class="mx-list" start="${n + 1}">${list.map(([id, slug]) => { const tx = text(id, l), x = X.BY[id]; n++; return `<li><a class="mx-card" href="${slug}/"><span class="no" aria-hidden="true">${n}</span><span class="tx"><b><span aria-hidden="true">${x.icon}</span> ${esc(tx.name)}</b>${sample(tx.sample)}<span>${esc(tx.tagline)}</span></span></a></li>`; }).join('')}</ol></section>`).join('\n    ') + `
    <div class="mx-cols">
      <section class="card" aria-labelledby="mx-order"><h2 id="mx-order">${esc(u.order_h)}</h2><ol>${u.order.map(s => `<li>${esc(s)}</li>`).join('')}</ol></section>
      <section class="card" aria-labelledby="mx-about"><h2 id="mx-about">${esc(u.about_h)}</h2><p>${esc(u.about)}</p></section>
    </div>
    <section class="ch-tools no-print" aria-labelledby="ch-tools-h"><h2 class="hub-h" id="ch-tools-h">${esc(u.h_tools)}</h2>
      ${tools(l, up, ['vedic-maths', 'math-practice', 'worksheet-generator', 'brain-puzzles', 'sudoku', 'fraction-lab'])}
    </section>`;
  return P.shell({ l, url, L: links, up, root, by: 'build_maths.js', title: u.title, desc: cut(u.intro, 175), og: og(l), ld, conf: { id: '', dir: X.DIR, lang: l, s: { wa_hub: u.title + ' {url}' } }, color: '--c6', cat: 'math', cls: 'chart-page maths-page', css: ['edu.css', 'hub.css', 'chart.css', 'maths.css'], js: ['edu.js', 'hub.js'], icon: '🧮', crumbs: [[u.crumb]], h1: u.h1, intro: u.intro, act: `<p class="ch-act no-print">${pdfBtn(l, up, true)}</p>`, body, langs: LANGS });
}
let pages = 0, written = P.put('shared/maths.js', '/* generated by tools/build_maths.js from apps/vedic-maths/app.js (first part), tools/maths/engine.js and tools/maths/page.js: do not edit */\n' + X.VEDIC + X.ENGINE + fs.readFileSync(path.join(__dirname, 'maths/page.js'), 'utf8').replace(/\r\n/g, '\n'));
for (const l of LANGS) { if (!T[l]) continue; written += P.put(X.pathOf('', l) + 'index.html', index(l)); pages++; for (const x of LESSONS) { written += P.put(X.pathOf(x.slug, l) + 'index.html', lesson(x, l)); pages++; } }
console.log(`maths lessons: ${pages} pages (${written} changed)`);
