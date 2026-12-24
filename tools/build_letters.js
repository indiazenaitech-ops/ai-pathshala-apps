#!/usr/bin/env node
/* Ready letters: one static page per topic and language, plus one page with all topics.
 *   node tools/build_letters.js      writes letters/ and <lang>/letters/ (part of tools/build_all.js)
 * Which letters: tools/letters.js; texts: tools/letter-strings.js; the files in letters/files/: tools/letters_pdf.js.
 * Page frame: tools/page_shell.js, look: shared/chart.css, copy and print buttons: shared/hub.js. Generated files: never edit by hand. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const X = require('./letters'), F = require('./forms'), B = require('./site_blocks'), P = require('./page_shell');
const { SITE, LANGS, esc, brandOf } = B, T = X.T;
const bySlug = Object.fromEntries(B.load('catalog.js', 'EDU_CATALOG').map(a => [a.slug, a]));
/* "Copy" as the whole site says it (shared/edu.js) */
const COMMON = (() => {
  const no = () => { }, el = { setAttribute: no, getAttribute: () => null, removeAttribute: no, style: { setProperty: no }, appendChild: no, classList: { add: no } };
  const sb = { document: { currentScript: null, documentElement: el, createElement: () => el, addEventListener: no, head: el, body: el, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null },
    navigator: { languages: ['en'] }, location: { search: '', href: 'http://localhost/', protocol: 'http:' }, localStorage: { getItem: () => null, setItem: no, removeItem: no }, URLSearchParams, console };
  sb.window = sb.self = sb; vm.runInNewContext(fs.readFileSync(path.join(B.ROOT, 'shared', 'edu.js'), 'utf8'), sb); return sb.EDU.COMMON;
})();
const WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', LEAVE_DIR = 'leave-application-format/';

{ const bad = [];
  for (const l of LANGS) { if (!T[l]) { bad.push(l + ' is missing'); continue; }
    if (B.hs(l, 'letters_h') !== T[l].crumb) bad.push(l + ': letters_h in home-strings.js differs from crumb');
    if (!COMMON[l].copy || !X.S[l].btn_print) bad.push(l + ': no word for copy or print');
    for (const p of X.PAGES) { for (const x of ['pdf', 'docx', 'jpg']) if (!P.has(`letters/files/${p.id}-${l}.${x}`)) bad.push(`letters/files/${p.id}-${l}.${x} (run tools/letters_pdf.js)`); X.lettersOf(p, l); } }
  for (const p of X.PAGES) for (const s of p.more) if (!bySlug[s]) bad.push('no tool ' + s);
  if (bad.length) { console.error('letters: ' + bad.slice(0, 20).join(', ')); process.exit(1); } }

function page(p, l) {
  const S = T[l], t = p && X.texts(p, l), id = p ? p.id : '', L = B.langLinks('letters/' + (id ? id + '/' : ''));
  const url = L.url(l), up = (l === 'en' ? '../' : '../../') + (p ? '../' : ''), root = up + (l === 'en' ? '' : l + '/'), home = SITE + (l === 'en' ? '' : l + '/');
  const title = p ? t.title : S.it, desc = p ? t.intro + ' ' + S.how.split(/[,;،]/)[0].replace(/\s*\(____\)/, '').trim() + (/[।۔.]$/.test(S.how) ? S.how.slice(-1) : '.') : S.ii, letters = p ? X.lettersOf(p, l) : [];
  const file = (x, ext) => `letters/files/${x.id}-${l}.${ext}`, og = SITE + file(p || X.PAGES[0], 'jpg'), guide = `guides/${l === 'en' ? '' : l + '/'}${LEAVE_DIR}`;
  const ld = P.ld({ l, url, title, desc, type: p ? 'WebPage' : 'CollectionPage', crumbs: [[brandOf[l], home], [S.crumb, home + 'letters/']].concat(p ? [[t.name, url]] : []),
    more: p ? { associatedMedia: [['pdf', 'application/pdf', 'PDF'], ['docx', WORD, 'Word']].map(([x, type, n]) => ({ '@type': 'MediaObject', name: `${t.name} (${n})`, contentUrl: SITE + file(p, x), encodingFormat: type })),
        hasPart: letters.map(x => ({ '@type': 'CreativeWork', name: x.title, url: `${url}#letter-${x.n}`, inLanguage: l })) }
      : { mainEntity: { '@type': 'ItemList', numberOfItems: X.PAGES.length, itemListElement: X.PAGES.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: X.name(x, l), url: SITE + X.pathOf(x.id, l) })) } } });
  const act = p ? `<p class="ch-act no-print"><a class="btn btn-primary" href="${up + file(p, 'pdf')}" download><span aria-hidden="true">⬇</span> ${esc(F.T[l].dl)}</a> <a class="btn" href="${up + file(p, 'docx')}" download><span aria-hidden="true">📝</span> ${esc(F.T[l].xl.replace('Excel', 'Word'))}</a></p>` : '';
  const card = (href, icon, color, name, sub) => `<li><a class="hub-app" href="${href}" style="--cat: var(${color})"><span class="ic" aria-hidden="true">${icon}</span><span class="tx"><b>${esc(name)}</b><span>${esc(sub)}</span></span><span class="go" aria-hidden="true">→</span></a></li>`;
  const cards = `<ul class="hub-apps">${X.PAGES.filter(x => x !== p).map(x => card((p ? '../' : '') + x.id + '/', x.icon, x.color, X.name(x, l), X.lettersOf(x, l).map(y => y.title).join(' · ')))
    .concat(P.has(guide + 'index.html') ? [card(up + guide, '🌴', '--c3', X.LEAVE.T[l].h, X.LEAVE.T[l].t.slice(0, 3).join(' · '))] : []).join('\n      ')}</ul>`;
  const body = p ? `<section class="let-sec" id="letters" aria-labelledby="let-h">
      <h2 class="hub-h" id="let-h">${esc(t.name)}: ${letters.length}</h2>
      <p class="ch-note no-print">${esc(S.how)}</p>
      <ol class="let-toc no-print">${letters.map(x => `<li><a href="#letter-${x.n}">${esc(x.title)}</a></li>`).join('')}</ol>
      <div class="let-grid">${letters.map(x => `
        <article class="let-card" id="letter-${x.n}">
          <h3>${esc(x.title)}</h3>
          <div class="let-paper" lang="${l}">${esc(x.text)}</div>
          <p class="let-btns no-print"><button type="button" class="btn btn-primary" data-let="copy">${esc(COMMON[l].copy)}</button> <button type="button" class="btn" data-let="print">${esc(X.S[l].btn_print)}</button> <a class="btn" href="../../apps/${X.APP}/?type=${x.type}${x.item ? '&amp;item=' + x.item : ''}">${esc(X.LEAVE.T[l].app)}</a></p>
        </article>`).join('')}
      </div>
    </section>
    <section class="let-tips no-print" aria-labelledby="let-tips-h">
      <h2 class="hub-h" id="let-tips-h">${esc(S.tips)}</h2>
      <ul>${t.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    </section>
    <section class="ch-tools no-print" aria-labelledby="ch-tools-h">
      <h2 class="hub-h" id="ch-tools-h">${esc(F.T[l].fill)}</h2>
      ${P.toolCards([X.APP, ...p.more].map(s => bySlug[s]), l, up, a => `../../apps/${a.slug}/`)}
    </section>
    <section class="ch-more no-print" aria-labelledby="ch-more-h">
      <h2 class="hub-h" id="ch-more-h">${esc(S.more)}</h2>
      ${cards}
    </section>` : cards;
  return P.shell({ l, url, L, up, root, by: 'build_letters.js', title, desc, og, ld, conf: { id, dir: 'letters/', lang: l, s: { wa_hub: title + ' {url}' } }, color: p ? p.color : '--c2', cls: 'chart-page letter-page',
    css: ['edu.css', 'hub.css', 'chart.css'], js: ['edu.js', 'hub.js'], icon: p ? p.icon : '✉️', crumbs: p ? [[S.crumb, '../'], [t.name]] : [[S.crumb]], h1: p ? title : '', intro: p ? t.intro : S.ii, act, langs: LANGS, body });
}
let pages = 0, written = 0;
for (const l of LANGS) for (const p of [null, ...X.PAGES]) { written += P.put(X.pathOf(p && p.id, l) + 'index.html', page(p, l)); pages++; }
console.log(`letters: ${pages} pages (${written} changed): ${X.PAGES.length} topics x ${LANGS.length} languages, ${X.PAGES.reduce((n, p) => n + p.letters.length, 0)} letters`);
