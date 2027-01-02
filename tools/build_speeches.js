#!/usr/bin/env node
/* Ready speeches: one static page per speech and language.   node tools/build_speeches.js   (part of tools/build_all.js)
 * Which: tools/speeches.js; texts: tools/speech-strings.js; the files in speeches/files/: node tools/letters_pdf.js --set speeches.
 * Page frame: tools/page_shell.js, look and buttons as on /letters/ (shared/chart.css, shared/hub.js). Generated files: never edit by hand. */
'use strict';
const X = require('./speeches'), F = require('./forms'), LET = require('./letters'), B = require('./site_blocks'), P = require('./page_shell'), COMMON = require('./common_words');
const { SITE, LANGS, esc, brandOf } = B, bySlug = Object.fromEntries(B.load('catalog.js', 'EDU_CATALOG').map(a => [a.slug, a]));
const WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
{ const bad = []; for (const l of LANGS) for (const p of X.PAGES) { for (const x of ['pdf', 'docx', 'jpg']) if (!P.has(`speeches/files/${p.id}-${l}.${x}`)) bad.push(`speeches/files/${p.id}-${l}.${x} (run tools/letters_pdf.js --set speeches)`); if (p === X.PAGES[0] && B.hs(l, 'speech_h') !== X.name(p, l)) bad.push(l + ': speech_h in home-strings.js differs from crumb'); for (const s of p.more) if (!bySlug[s]) bad.push('no tool ' + s); }
  if (bad.length) { console.error('speeches: ' + bad.slice(0, 20).join(', ')); process.exit(1); } }

function page(p, l) {
  const t = X.texts(p, l), L = B.langLinks(`speeches/${p.id}/`), url = L.url(l), up = l === 'en' ? '../../' : '../../../', root = up + (l === 'en' ? '' : l + '/'), home = SITE + (l === 'en' ? '' : l + '/');
  const all = X.lettersOf(p, l), file = ext => `speeches/files/${p.id}-${l}.${ext}`;
  const ld = P.ld({ l, url, title: t.title, desc: t.intro, type: 'WebPage', crumbs: [[brandOf[l], home], [t.crumb, url]], more: {
    associatedMedia: [['pdf', 'application/pdf', 'PDF'], ['docx', WORD, 'Word']].map(([x, type, n]) => ({ '@type': 'MediaObject', name: `${t.crumb} (${n})`, contentUrl: SITE + file(x), encodingFormat: type })),
    hasPart: all.map(x => ({ '@type': 'CreativeWork', name: x.title, url: `${url}#letter-${x.n}`, inLanguage: l })) } });
  const act = `<p class="ch-act no-print"><a class="btn btn-primary" href="${up + file('pdf')}" download><span aria-hidden="true">⬇</span> ${esc(F.T[l].dl)}</a> <a class="btn" href="${up + file('docx')}" download><span aria-hidden="true">📝</span> ${esc(F.T[l].xl.replace('Excel', 'Word'))}</a></p>`;
  const card = (href, icon, color, name, sub) => `<li><a class="hub-app" href="${href}" style="--cat: var(${color})"><span class="ic" aria-hidden="true">${icon}</span><span class="tx"><b>${esc(name)}</b><span>${esc(sub)}</span></span><span class="go" aria-hidden="true">→</span></a></li>`;
  const tips = `<section class="let-tips no-print" aria-labelledby="let-tips-h">
      <h2 class="hub-h" id="let-tips-h">${esc(t.th)}</h2>
      <ul>${t.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    </section>`;
  const wishes = t.w ? `
    <section class="let-wishes no-print" aria-labelledby="wishes">
      <h2 class="hub-h" id="wishes">${esc(t.wh)}</h2>
      <ul class="let-grid">${t.w.map(x => `
        <li class="let-card"><div class="let-paper" lang="${l}">${esc(x)}</div><p class="let-btns"><button type="button" class="btn btn-primary" data-let="copy">${esc(COMMON[l].copy)}</button> <a class="btn" href="https://wa.me/?text=${encodeURIComponent(x)}" target="_blank" rel="noopener">WhatsApp</a></p></li>`).join('')}
      </ul>
    </section>` : '';
  const body = `${p.facts ? tips + '\n    ' : ''}<section class="let-sec" id="letters" aria-label="${esc(t.crumb)}">
      <p class="ch-note no-print">${esc(t.how)}</p>
      <ol class="let-toc no-print">${all.map(x => `<li><a href="#letter-${x.n}">${esc(x.title)}</a></li>`).join('')}${t.w ? `<li><a href="#wishes">${esc(t.wh)}</a></li>` : ''}</ol>
      <div class="let-grid">${all.map(x => `
        <article class="let-card" id="letter-${x.n}">
          <h2>${esc(x.title)}</h2>
          <div class="let-paper" lang="${l}">${esc(x.text)}</div>
          <p class="let-btns no-print"><button type="button" class="btn btn-primary" data-let="copy">${esc(COMMON[l].copy)}</button> <button type="button" class="btn" data-let="print">${esc(LET.S[l].btn_print)}</button></p>
        </article>`).join('')}
      </div>
    </section>${wishes}${p.facts ? '' : '\n    ' + tips}
    <section class="ch-tools no-print" aria-labelledby="ch-tools-h">
      <h2 class="hub-h" id="ch-tools-h">${esc(COMMON[l].library)}</h2>
      ${P.toolCards(p.more.map(s => bySlug[s]), l, up, a => `../../apps/${a.slug}/`)}
    </section>
    <nav class="ch-more no-print" aria-label="${esc(LET.T[l].crumb)}">
      <ul class="hub-apps">${X.PAGES.filter(x => x !== p).map(x => card('../' + x.id + '/', x.icon, x.color, X.name(x, l), X.texts(x, l).names.join(' · '))).concat(card('../../letters/', '✉️', '--c5', LET.T[l].crumb, LET.PAGES.map(x => LET.name(x, l)).join(' · '))).join('')}</ul>
    </nav>`;
  return P.shell({ l, url, L, up, root, by: 'build_speeches.js', title: t.title, desc: t.intro, og: SITE + file('jpg'), ld, conf: { id: p.id, dir: 'speeches/', lang: l, s: { wa_hub: t.title + ' {url}' } }, color: p.color, cls: 'chart-page letter-page speech-page',
    css: ['edu.css', 'hub.css', 'chart.css'], js: ['edu.js', 'hub.js'], icon: p.icon, crumbs: [[t.crumb]], h1: t.title, intro: t.intro, act, langs: LANGS, body });
}
let pages = 0, written = 0;
for (const l of LANGS) for (const p of X.PAGES) { written += P.put(X.pathOf(p.id, l) + 'index.html', page(p, l)); pages++; }
console.log(`speeches: ${pages} pages (${written} changed)`);
