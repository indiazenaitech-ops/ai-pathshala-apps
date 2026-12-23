#!/usr/bin/env node
/* Blank forms: one static page per form and language, plus one page with all forms.
 *   node tools/build_forms.js      writes forms/ and <lang>/forms/ (part of tools/build_all.js)
 * Which forms and what is on them: tools/forms.js; texts: tools/form-strings.js; the files in forms/files/: tools/forms_pdf.js.
 * Page frame: tools/page_shell.js, look: shared/chart.css. Generated files: never edit by hand. */
'use strict';
const F = require('./forms'), B = require('./site_blocks'), P = require('./page_shell');
const { SITE, LANGS, esc, brandOf } = B, T = F.T;
const apps = B.load('catalog.js', 'EDU_CATALOG'), bySlug = Object.fromEntries(apps.map(a => [a.slug, a]));

{ const bad = [];      /* the same texts in all 12 languages, every file there */
  for (const l of LANGS) { if (!T[l]) { bad.push(l + ' is missing'); continue; }
    for (const k of Object.keys(T.en)) if (!T[l][k] || (k === 'f' && T[l].f.filter(x => x[0] && x[1]).length !== F.FORMS.length)) bad.push(l + '.' + k);
    if (B.hs(l, 'forms_h') !== T[l].crumb) bad.push(l + ': forms_h in home-strings.js differs from crumb');
    for (const f of F.FORMS) for (const x of ['pdf', 'webp', 'jpg'].concat(F.office(f) ? F.office(f).ext : [])) if (!P.has(`forms/files/${f.id}-${l}.${x}`)) bad.push(`forms/files/${f.id}-${l}.${x} (run tools/forms_pdf.js)`); }
  for (const f of F.FORMS) for (const s of [f.app, ...f.more]) if (!bySlug[s]) bad.push('no tool ' + s);
  if (bad.length) { console.error('forms: ' + bad.slice(0, 20).join(', ')); process.exit(1); } }

const size = f => f.wide ? [1200, 849] : [900, 1273];
function page(f, l) {
  const S = T[l], X = f && F.texts(f, l), id = f ? f.id : '', L = B.langLinks('forms/' + (id ? id + '/' : ''));
  const url = L.url(l), up = (l === 'en' ? '../' : '../../') + (f ? '../' : ''), root = up + (l === 'en' ? '' : l + '/'), home = SITE + (l === 'en' ? '' : l + '/');
  const title = f ? X.title : S.idx_title, names = F.FORMS.map(x => F.name(x, l)), desc = f ? X.desc : `${names.join(', ')}. ${S.idx_intro}`;
  const file = (x, ext, lang) => `forms/files/${x.id}-${lang || l}.${ext}`;
  const files = f ? [['pdf', 'application/pdf']].concat(F.office(f) ? [[F.office(f).ext, F.office(f).type]] : []) : [];
  const ld = P.ld({ l, url, title, desc, type: f ? 'WebPage' : 'CollectionPage', crumbs: [[brandOf[l], home], [S.crumb, home + 'forms/']].concat(f ? [[X.name, url]] : []),
    more: f ? { associatedMedia: files.map(([x, t]) => ({ '@type': 'MediaObject', name: `${X.name} (${x === 'pdf' ? 'PDF' : F.office(f).name})`, contentUrl: SITE + file(f, x), encodingFormat: t })), primaryImageOfPage: { '@type': 'ImageObject', contentUrl: SITE + file(f, 'webp'), width: size(f)[0], height: size(f)[1] } }
      : { mainEntity: { '@type': 'ItemList', numberOfItems: F.FORMS.length, itemListElement: F.FORMS.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: F.name(x, l), url: SITE + F.pathOf(x.id, l) })) } } });
  const btn = (x, text, cls, lang) => `<a class="btn ${cls}" href="${up + file(f, x, lang)}" download>${x === 'xlsx' ? '<span aria-hidden="true">📊</span>' : x === 'docx' ? '<span aria-hidden="true">📝</span>' : '<span aria-hidden="true">⬇</span>'} ${esc(text)}</a>`;
  const act = f ? `<p class="ch-act no-print">${btn('pdf', S.dl, 'btn-primary')}${F.office(f) ? ' ' + btn(F.office(f).ext, F.officeText(f, l), '') : ''}${l === 'en' ? '' : ' ' + btn('pdf', S.en_pdf, 'btn-ghost', 'en')}</p>` : '';
  const img = (x, lazy, alt) => `<img src="${up + file(x, 'webp')}" width="${size(x)[0]}" height="${size(x)[1]}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
  const card = x => `<li><a class="ch-card fo-card${x.wide ? ' fo-wide' : ''}" href="${f ? '../' : ''}${x.id}/">${img(x, true, '')}<b>${esc(F.name(x, l))}</b></a></li>`;
  const guide = f && f.guide ? `guides/${l === 'en' ? '' : l + '/'}${f.guide}/` : '';
  return P.shell({ l, url, L, up, root, by: 'build_forms.js', title, desc, og: SITE + (f ? file(f, 'jpg') : file(F.FORMS[0], 'jpg')), ld, conf: { id, dir: 'forms/', lang: l, s: { wa_hub: title + ' {url}' } }, color: f ? f.color : '--c4', cls: 'chart-page form-page',
    css: ['edu.css', 'hub.css', 'chart.css'], js: ['edu.js', 'hub.js'], icon: f ? f.icon : '📄', crumbs: f ? [[S.crumb, '../'], [X.name]] : [[S.crumb]], intro: f ? X.intro : S.idx_intro, act, langs: LANGS,
    body: f ? `<p class="fo-pic${f.wide ? ' fo-wide' : ''}"><a href="${up + file(f, 'pdf')}">${img(f, false, X.name + ' · ' + S.kicker)}</a></p>
    <section class="fo-has" aria-labelledby="fo-has-h">
      <h2 class="hub-h" id="fo-has-h">${esc(S.has)}</h2>
      <ul>${F.parts(f.id, l).map(g => `<li>${g.map(esc).join(' · ')}</li>`).join('')}</ul>${F.office(f) ? `\n      <p class="ch-note">${esc(f.xl ? S.xnote : S.wnote)}</p>` : ''}
    </section>
    <section class="ch-tools no-print" aria-labelledby="ch-tools-h">
      <h2 class="hub-h" id="ch-tools-h">${esc(S.fill)}</h2>
      ${P.toolCards([f.app, ...f.more].map(s => bySlug[s]), l, up, a => `../../apps/${a.slug}/`)}${guide && P.has(guide + 'index.html') ? `\n      <p><a class="btn" href="${up + guide}"><span aria-hidden="true">📘</span> ${esc(guideTitle(guide))}</a></p>` : ''}
    </section>
    <section class="ch-more no-print" aria-labelledby="ch-more-h">
      <h2 class="hub-h" id="ch-more-h">${esc(S.more)}</h2>
      <ul class="ch-cards">${F.FORMS.filter(x => x !== f).map(card).join('\n      ')}</ul>
    </section>` : `<ul class="ch-cards ch-all">${F.FORMS.map(card).join('\n      ')}</ul>` });
}
const guideTitle = g => /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(require('fs').readFileSync(require('path').join(B.ROOT, g, 'index.html'), 'utf8'))[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();

let pages = 0, written = 0;
for (const l of LANGS) for (const f of [null, ...F.FORMS]) { written += P.put(F.pathOf(f && f.id, l) + 'index.html', page(f, l)); pages++; }
console.log(`forms: ${pages} pages (${written} changed): ${F.FORMS.length} forms x ${LANGS.length} languages`);
