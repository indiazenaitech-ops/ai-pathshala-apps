#!/usr/bin/env node
/* The calendar page in 12 languages: calendar-2027/ and <lang>/calendar-2027/ (part of tools/build_all.js).
 * Months, holidays and texts: tools/calendar.js; the files in calendar-2027/files/: tools/calendar_pdf.js; look: shared/chart.css.
 * Generated files: never edit by hand. */
'use strict';
const C = require('./calendar'), F = require('./festivals'), B = require('./site_blocks'), P = require('./page_shell'), CH = require('./charts'), FO = require('./forms');
const { SITE, LANGS, esc, brandOf } = B, files = C.DIR + 'files/';
const apps = B.load('catalog.js', 'EDU_CATALOG'), bySlug = Object.fromEntries(apps.map(a => [a.slug, a]));
{ const bad = [];
  for (const l of LANGS) { if (!C.T[l]) { bad.push(l + ' is missing'); continue; }
    for (const k of Object.keys(C.T.en)) if (!C.T[l][k]) bad.push(l + '.' + k);
    if (B.hs(l, 'calendar_h') !== C.T[l].name) bad.push(l + ': calendar_h in home-strings.js differs from name');
    for (const f of ['year-*.pdf', 'year-*.webp', 'year-*.jpg', 'months-*.pdf', 'months-*.webp']) if (!P.has(files + f.replace('*', l))) bad.push(files + f.replace('*', l) + ' (run tools/calendar_pdf.js)'); }
  if (bad.length) { console.error('calendar: ' + bad.slice(0, 20).join(', ')); process.exit(1); } }

function page(l) {
  const D = C.data(l), T = D.T, sh = C.short(l), L = B.langLinks(C.DIR), url = L.url(l), up = l === 'en' ? '../' : '../../', root = up + (l === 'en' ? '' : l + '/'), home = SITE + (l === 'en' ? '' : l + '/');
  const pdf = k => `${files}${k}-${l}.pdf`, dl = CH.T[l].dl, iso = h => new Date(Date.UTC(C.YEAR, 0, 1 + h.d)).toISOString().slice(0, 10);
  const ld = P.ld({ l, url, title: T.title, desc: T.desc, type: 'WebPage', crumbs: [[brandOf[l], home], [T.name, url]],
    more: { associatedMedia: ['year', 'months'].map(k => ({ '@type': 'MediaObject', name: `${T.name}: ${T[k]} (PDF)`, contentUrl: SITE + pdf(k), encodingFormat: 'application/pdf' })), primaryImageOfPage: { '@type': 'ImageObject', contentUrl: `${SITE}${files}year-${l}.webp`, width: 900, height: 1273 } } });
  const btn = (k, cls) => `<a class="btn ${cls}" href="${up + pdf(k)}" download><span aria-hidden="true">⬇</span> ${esc(T[k])} (PDF)</a>`;
  const to = Object.fromEntries(F.DAYS.map(x => [x[0], x[1]]));
  const month = m => `<section class="cal-m" id="m${m.m + 1}">
        <h2>${esc(m.title)}</h2>
        <table><thead><tr>${sh.map((d, i) => `<th scope="col" abbr="${esc(D.days[i])}"${i ? '' : ' class="su"'}>${esc(d)}</th>`).join('')}</tr></thead><tbody>${m.weeks.map(w => `<tr>${w.map((n, i) => { const h = m.hol.filter(x => x.day === n), c = [i ? '' : 'su', h.some(x => x.g) ? 'g' : h.length ? 'r' : ''].filter(Boolean).join(' '); return n ? `<td${c ? ` class="${c}"` : ''}>${h.length ? `<span title="${esc(h.map(x => x.name).join(' · '))}">${n}</span>` : n}</td>` : '<td></td>'; }).join('')}</tr>`).join('')}</tbody></table>${m.hol.length ? `
        <ul>${m.hol.map(h => `<li${h.g ? ' class="g"' : ''}><b>${h.day}</b> ${esc(h.name)}${h.moon ? ' *' : ''}</li>`).join('')}</ul>` : ''}
      </section>`;
  return P.shell({ l, url, L, up, root, by: 'build_calendar.js', title: T.title, desc: T.desc, og: `${SITE}${files}year-${l}.jpg`, ld, conf: { id: '', dir: C.DIR, lang: l, s: { wa_hub: T.title + ' {url}' } }, color: '--c1', cls: 'chart-page cal-page',
    css: ['edu.css', 'hub.css', 'chart.css'], js: ['edu.js', 'hub.js'], icon: '🗓️', crumbs: [[T.name]], intro: T.intro, act: `<p class="ch-act no-print">${btn('year', 'btn-primary')} ${btn('months', '')}</p>`, langs: LANGS,
    body: `<p class="cal-also no-print"><a class="btn" href="${F.ID}/"><span aria-hidden="true">🪔</span> ${esc(F.T[l].h1)}</a></p>
    <div class="cal-grid">
      ${D.months.map(month).join('\n      ')}
    </div>
    <p class="ch-note">* ${esc(D.S.moon)}</p>
    <section class="cal-list" aria-labelledby="cal-hol-h">
      <h2 class="hub-h" id="cal-hol-h">${esc(T.hol)}</h2>
      <table><tbody>${D.list.filter(h => h.g).map(h => `<tr><td><time datetime="${iso(h)}">${h.day} ${esc(D.months[h.m].name)}</time></td><td>${esc(h.wd)}</td><th scope="row">${to[h.id] ? `<a href="${F.ID}/#${to[h.id]}">${esc(h.name)}</a>` : esc(h.name)}${h.moon ? ' *' : ''}</th></tr>`).join('')}</tbody></table>
      <p class="ch-note">${esc(D.S.src)} ${esc(D.S.bank)}</p>
    </section>
    <ul class="ch-cards cal-files no-print">${['year', 'months'].map(k => `<li><a class="ch-card" href="${up + pdf(k)}" download><img src="${up}${files}${k}-${l}.webp" width="${k === 'year' ? 900 : 1200}" height="${k === 'year' ? 1273 : 849}" alt="" loading="lazy" decoding="async"><b>⬇ ${esc(T[k])} (PDF)</b></a></li>`).join('')}</ul>
    <section class="ch-tools no-print" aria-labelledby="ch-tools-h">
      <h2 class="hub-h" id="ch-tools-h">${esc(FO.T[l].fill)}</h2>
      ${P.toolCards(C.APPS.map(s => bySlug[s]), l, up, a => `../apps/${a.slug}/`)}
      <p class="cal-also"><a class="btn" href="../charts/"><span aria-hidden="true">🖨️</span> ${esc(CH.T[l].crumb)}</a> <a class="btn" href="../forms/"><span aria-hidden="true">📄</span> ${esc(FO.T[l].crumb)}</a></p>
    </section>` });
}
let written = 0; for (const l of LANGS) written += P.put(C.pathOf(l) + 'index.html', page(l));
console.log(`calendar: ${LANGS.length} pages (${written} changed)`);
