#!/usr/bin/env node
/* The home page in 12 languages (/, /hi/, /ta/ ...): the talking AI assistant, made from tools/ai-page.html, ai/js/strings.js
 * (English, Hindi), ai/js/lang/<code>.js (the other ten) and the site's own texts. Run by tools/build_all.js, so a new tool, video or changed text reaches it by itself.
 *   node tools/build_ai.js
 * Writes: index.html, <language>/index.html    the page, with its words, every tool, topic and lesson in plain HTML
 *         ai/index.html, hi/ai/index.html      its first address (22 December 2026): these only lead to the home page
 *         ai/data/videos.json                  the lessons, from shared/videos.js
 *         ai/data/pages-<language>.json        the pages behind "More", from shared/*-strings.js and legal/
 *         ai/data/facts-<language>.json        what it answers by itself (ai/js/facts.js): holidays, units, cities, helplines, days and months, from the tools' own tables
 *         ai/data/apps-<language>.json         for the apps without a screen (ai/js/vapps.js): letters, words and lists from the letter writer, the spelling bee and the word game
 * Written by hand: ai/js, ai/app.css, ai/vendor (three.js, MIT). Recorded: ai/voice (see "AI assistant" in CLAUDE.md). */
'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const H = require('./hubs'), C = require('./charts'), D = require('./learn'), F0 = require('./forms'), X0 = require('./letters'), Y0 = require('./speeches'), K0 = require('./calendar'), V0 = require('./maths'), VA = require('./voice_apps'), B = require('./site_blocks'), { ROOT, SITE, LOCALE, esc, json, load, roundCount, brandOf } = B;
const SEO = require('./seo');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (rel, s) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); let old = null; try { old = fs.readFileSync(f, 'utf8'); } catch (e) { } if (old !== s) fs.writeFileSync(f, s); };
/* a list written inside a page's script: var NAME = [ ... ]; */
const listIn = (file, name) => { const m = new RegExp('var ' + name + ' = (\\[[\\s\\S]*?\\n\\s*\\]);').exec(read(file)); if (!m) throw new Error(name + ' not found in ' + file); return new Function('return ' + m[1])(); };
const ONLY = process.argv.slice(2).filter(a => /^[a-z]{2}$/.test(a)), PAGES_L = B.LANGS.filter(l => l === 'en' || !ONLY.length || ONLY.includes(l));      /* node tools/build_ai.js ta ur : only these (and English) */
/* the topic pages, in three groups, with the names the site uses */
/* items: [address, name, picture]; the last four groups are the language pages, the printable charts, the blank forms and the ready letters */
const topicsOf = l => [['who_h', 'who'], ['task_h', 'task'], ['cat_h', 'cat']].map(([k, kind]) => ({ h: B.hs(l, k), items: H.HUBS.filter(h => h.kind === kind).map(h => ['free/' + h.id + '/', B.hubName(h, l), 'hub3d/' + h.id]).concat(kind === 'who' ? [[VA.DIR, VA.T[l].name, 'app3d/voice-to-text']] : []) }))
  .concat({ h: D.T[l].crumb, items: D.targets(l).map(x => ['learn/' + D.SLUG[x] + '/', D.card(l, x), 'app3d/indian-languages-phrasebook']) }, { h: V0.T[l].ui.crumb, items: ['', ...V0.TOP].map(id => V0.link(id, l)).map(x => [x.path, x.name, 'app3d/' + V0.APP]) }, { h: C.T[l].crumb, items: [[K0.DIR, K0.T[l].name, 'app3d/holiday-planner']].concat(C.CHARTS.map(c => ['charts/' + c.id + '/', C.name(c, l), 'app3d/' + c.pic])) }, { h: F0.T[l].crumb, items: F0.FORMS.map(f => ['forms/' + f.id + '/', F0.name(f, l), 'app3d/' + f.app]) }, { h: X0.T[l].crumb, items: Y0.PAGES.map(p => [`speeches/${p.id}/`, Y0.name(p, l), 'app3d/' + p.more[0]]).concat([['/' + X0.leaveOf(l).path, X0.leaveOf(l).name, 'app3d/' + X0.APP]], X0.PAGES.map(p => ['letters/' + p.id + '/', X0.name(p, l), 'app3d/' + (p.id === 'job-application' || p.id === 'resignation-letter' ? p.more[0] : X0.APP)])) });
const YT = 'https://www.youtube.com/@Apni_Pathshala_AI';

/* ---------- the pages behind "More" ---------- */
function morePages() {
  const conf = {}; new Function('window', read('shared/firebase-config.js'))(conf); const mail = conf.EDU_CONTACT_EMAIL.split('@');
  const press = (load('catalog.js', 'EDU_SITE') || {}).press || {}, langs = B.LANGS.map(l => [l, B.NATIVE[l]]);
  const ALIGN = listIn('shared/schools.js', 'ALIGN'), USES = listIn('shared/business.js', 'USES');
  const F = { about: load('shared/about-strings.js', 'ABOUT_STRINGS'), contact: load('shared/contact-strings.js', 'CONTACT_STRINGS'), signin: load('shared/login-strings.js', 'LOGIN_STRINGS'), schools: load('shared/schools-strings.js', 'SCHOOLS_STRINGS'),
    business: load('shared/business-strings.js', 'BUSINESS_STRINGS'), form: load('shared/signup-strings.js', 'SIGNUP_STRINGS'), privacy: load('legal/privacy-strings.js', 'APP_STRINGS'), terms: load('legal/terms-strings.js', 'APP_STRINGS') };

  function legal(kind, s) {
    const html = read('legal/' + kind + '.html'), blocks = [], t = k => { if (!s[k]) throw new Error(kind + ': no text for ' + k); return s[k]; };
    for (const [, attr, inner] of html.matchAll(/<section([^>]*)>([\s\S]*?)<\/section>/g)) {
      const b = { id: /id="([\w-]+)"/.exec(attr)[1], h: '', body: [] }, own = inner.split('contact-box')[0]; let term = '';
      for (const [, tag, k] of own.matchAll(/<(h2|p|li|strong|span)\b[^>]*?data-i18n="(\w+)"/g)) {
        const at = b.body[b.body.length - 1];
        if (tag === 'h2') b.h = t(k); else if (tag === 'p') b.body.push({ p: t(k) });
        else if (tag === 'li') { if (at && at.list) at.list.push(t(k)); else b.body.push({ list: [t(k)] }); }
        else if (tag === 'strong') term = t(k);
        else if (term) { if (at && at.defs) at.defs.push([term, t(k)]); else b.body.push({ defs: [[term, t(k)]] }); term = ''; }
      }
      if (inner.includes('contact-box')) { b.acts = [{ label: s.write_email, mail: { subject: s[kind[0] + '_mail_subject'] }, hot: 1 }]; b.address = 1; }
      blocks.push(b);
    }
    const other = kind === 'privacy' ? 'terms' : 'privacy';
    return { title: s[kind + '_title'], h: s[kind + '_title'], lead: s[kind[0] + '_intro'], meta: [s.effective, kind === 'privacy' ? s.p_updated : '', s.lang_note].filter(Boolean), toc: s.on_page,
      blocks: [...blocks, { p: s.also_read + ':', acts: [{ label: s['read_' + other], go: other }] }] };
  }

  for (const l of PAGES_L) {
    const g = k => new Proxy(F[k][l], { get: (o, key) => { if (!o[key]) throw new Error(l + ' ' + k + ': no text for ' + String(key)); return o[key]; } });
    const a = g('about'), c = g('contact'), i = g('signin'), s = g('schools'), b = g('business'), sub = YT + '?sub_confirmation=1';
    const pairs = (o, keys, p) => keys.map(k => [o[p + k + '_t'], o[p + k]]), faq = (o, keys) => keys.map(k => [o['faq_' + k + '_q'], o['faq_' + k + '_a']]);
    const flyer = press['flyer_' + l] || press.flyer;
    const pages = {
      schools: { title: s.page_title, h: s.hero_title, lead: s.hero_lead, path: 'schools.html',
        acts: [{ label: s.open_lib, go: 'explore', hot: 1 }, { label: s.get_updates, jump: 'updates' }, { label: 'WhatsApp', wa: s.wa_schools }], facts: [['{n}', s.stat_apps], ['12', s.stat_langs], ['₹0', s.stat_cost], ['0', s.stat_ads]],
        blocks: [{ h: s.what_title, body: [{ p: s.what_text }] }, { h: s.safe_title, body: [{ list: [1, 2, 3, 4, 5, 6].map(k => s['safe_' + k]) }] },
          { h: s.day_title, body: [{ steps: pairs({ ...F.schools[l], day_1: s.day_1.replace('{timer}', '{app:class-timer}').replace('{picker}', '{app:name-picker}') }, [1, 2, 3, 4], 'day_') }] },
          { h: s.parents_title, message: s.parents_msg, copy: s.copy_msg },
          { h: s.align_title, body: [{ p: s.align_note }], chapters: ALIGN.map(x => ({ t: s[x.subj], c: s.class_n.replace('{n}', x.cls), rows: x.rows.map(r => ({ u: s.unit_n.replace('{n}', r[0]), t: s[r[1]], apps: r[2] })) })) },
          { id: 'updates', form: 'schools' }, ...(flyer ? [{ h: s.flyer_title, body: [{ p: s.flyer_text }], acts: [{ label: s.flyer_btn, href: '/' + flyer, ext: 1 }] }] : []),
          { h: s.yt_title, body: [{ p: s.yt_text }], acts: [{ label: s.subscribe_yt, href: sub, ext: 1 }] }, { h: s.faq_title, faq: faq(s, ['cost', 'data', 'net', 'android', 'lang', 'who', 'cbse', 'req']) }, { h: s.share_title, body: [{ p: s.share_text }], acts: [{ label: 'WhatsApp', wa: s.wa_schools }] }] },
      business: { title: b.page_title, h: b.hero_title, lead: b.hero_lead, path: 'business.html',
        acts: [{ label: b.open_tools, go: 'explore', cat: 'business', hot: 1 }, { label: b.get_updates, jump: 'updates' }, { label: 'WhatsApp', wa: b.wa_business }], facts: [['{n}', b.stat_tools], ['12', b.stat_langs], ['₹0', b.stat_cost], ['0', b.stat_ads]],
        blocks: [{ h: b.why_title, body: [{ defs: pairs(b, [1, 2, 3, 4, 5, 6], 'why_') }] },
          { h: b.uses_title, uses: USES.map(u => ({ t: b['use_' + u.key + '_t'], d: b['use_' + u.key], cats: u.cats || [], tags: u.tags ? u.tags.source : '', apps: u.slugs, more: u.more ? u.more[1] : '' })), see: b.see_all },
          { id: 'updates', form: 'business' }, { h: b.custom_title, body: [{ p: b.custom_text }], acts: [{ label: b.custom_btn, mail: { subject: b.custom_subject, body: b.custom_body } }] },
          { h: b.yt_title, body: [{ p: b.yt_text }], acts: [{ label: b.subscribe_yt, href: sub, ext: 1 }] }, { h: b.faq_title, faq: faq(b, ['data', 'net', 'it', 'cost', 'custom', 'lang', 'who']) }, { h: b.share_title, body: [{ p: b.share_text }], acts: [{ label: 'WhatsApp', wa: b.wa_business }] }] },
      about: { title: a.page_title, h: a.hero_title, lead: a.hero_lead, path: 'about.html', acts: [{ label: a.browse_btn, go: 'explore', hot: 1 }, { label: a.contact_btn, go: 'contact' }],
        blocks: [{ h: a.mission_title, body: [{ p: a.mission_text }] }, { h: a.who_title, body: [{ p: a.who_text }] }, { h: a.values_title, body: [{ defs: pairs({ ...F.about[l], v4: a.v4.replace('{langs}', langs.map(n => n[1]).join(', ')) }, [1, 2, 3, 4, 5, 6], 'v') }] },
          { h: a.what_title, body: [{ defs: pairs(a, ['apps', 'videos', 'guides'], 'w_') }], acts: [{ label: a.w_videos_btn, href: YT, ext: 1 }, { label: a.w_guides_btn, href: '/guides/' + (l === 'en' ? '' : l + '/') }] }, { h: a.cta_title, body: [{ p: a.cta_text }], acts: [{ label: a.contact_btn, go: 'contact' }] }] },
      contact: { title: c.page_title, h: c.hero_title, lead: c.hero_lead, path: 'contact.html',
        blocks: [{ h: c.email_t, body: [{ p: c.email_text }], address: 1, acts: [{ label: c.email_btn, mail: { subject: c.email_subject }, hot: 1 }, { label: c.copy_btn, copy: 'mail' }] }, { h: c.yt_t, body: [{ p: c.yt_text }], acts: [{ label: c.yt_btn, href: YT, ext: 1 }] },
          { h: c.topics_title, body: [{ list: [c.t1, c.t2, c.t3, c.t4] }] }, { h: c.note_title, body: [{ p: c.note_text }], acts: [{ label: c.privacy_link, go: 'privacy' }] }, { h: c.share_t, body: [{ p: c.share_text }], acts: [{ label: 'WhatsApp', wa: c.wa_contact }] }] },
      signin: { title: i.page_title, h: i.hero_title, lead: i.hero_lead, path: 'login.html', acts: [{ label: i.signin_btn, signin: 1, hot: 1 }, { label: i.browse_btn, go: 'explore' }],
        blocks: [{ h: i.why_title, body: [{ defs: pairs(i, [1, 2, 3], 'w') }] }, { h: i.safe_title, body: [{ list: [i.s1, i.s2, i.s3, i.s4] }], acts: [{ label: F.privacy[l].read_privacy, go: 'privacy', at: 'account' }] }, { h: i.faq_title, faq: [1, 2, 3, 4].map(k => [i['q' + k], i['a' + k]]) }] },
      updates: { title: F.form[l].su_title, h: F.form[l].su_title, lead: F.form[l].su_intro_home, path: '#updates', blocks: [{ id: 'updates', form: 'home' }] },
      privacy: legal('privacy', F.privacy[l]), terms: legal('terms', F.terms[l])
    };
    write('ai/data/pages-' + l + '.json', JSON.stringify({ mail, langs, topics: topicsOf(l), form: F.form[l], pages }) + '\n');
  }
}

/* ---------- what the assistant answers by itself (ai/js/facts.js) ---------- */
function facts(STR, UNITS) {
  const HOLI = load('apps/holiday-planner/engine.js', 'HOLI'), W = require('./chart-words'), S = (f, g) => load('apps/' + f, g || 'APP_STRINGS');
  const names = S('holiday-planner/strings.js'), unit = S('unit-converter/strings.js'), city = S('timezone-meeting-planner/content.js', 'APP_CONTENT'), help = S('emergency-card/strings.js');
  for (const l of PAGES_L) {
    const N = names[l].names.split('|'), [week, year] = W.words('days-and-months', l, ['', '', '']).map(g => g.items.map(x => x.w)), short = [week[6], ...week.slice(0, 6)], units = {}, helps = {}, cities = Object.assign({}, city[l].cities); delete cities.UTC;
    if (N.length !== HOLI.LIST.length || week.length !== 7 || year.length !== 12) throw new Error(l + ': names of the holidays, days or months');
    for (const u in UNITS) if (u !== 'mon') { units[u] = unit[l]['u_' + u]; if (!units[u]) throw new Error(l + ': no name for the unit ' + u); }
    for (const k in help[l]) if (/^h\d+$/.test(k)) helps[k.slice(1)] = [help[l][k], help[l]['w' + k.slice(1)]];
    const hol = HOLI.LIST.map((x, i) => [x.id, new Date(Date.UTC(HOLI.YEAR, 0, x.d + 1)).toISOString().slice(5, 10), x.moon ? 1 : 0, x.g ? 1 : 0, N[i]]);
    write('ai/data/facts-' + l + '.json', JSON.stringify({ year: HOLI.YEAR, hol, days: STR[l].days || short, short, months: STR[l].months || year, units, help: helps, cities }) + '\n');
  }
}

/* ---------- letters, words and lists for the apps without a screen (ai/js/vapps.js) ---------- */
/* English words that can be described in one sentence; the meanings come from the spelling bee */
const VOCAB = 'cat dog sun bus cup hen pen fish milk book tree ball frog duck star rain kite boat hand nest ship bell apple water school mango chair mother flower garden orange monkey pencil window rabbit friend bread clock river elephant holiday village kitchen festival umbrella birthday family doctor hospital island breakfast library butterfly vegetable calendar tongue scissors volcano planet seed magnet shadow'.split(' ');
function saidApps(alike) {
  const S = f => load('apps/' + f, /strings/.test(f) ? 'APP_STRINGS' : 'APP_CONTENT'), names = S('application-letter-writer/strings.js'), letters = S('application-letter-writer/content.js'), bee = S('spelling-bee/content.js'), npat = S('name-place-animal-thing/content.js');
  const pick = (l, start) => Object.fromEntries(Object.keys(names.en).filter(k => k.startsWith(start) && !/^f_(letter_lang|type)$/.test(k)).map(k => { if (!names[l][k]) throw new Error(l + ': no ' + k + ' in the letter writer'); return [start === 'g_' ? k : k.slice(start.length), names[l][k]]; }));
  for (const l of PAGES_L) {
    const split = k => npat[l][k].split(', ').map(w => w.replace(/\s*\([^)]*\)/g, '').trim()).filter(Boolean), lists = Object.fromEntries(['animal', 'food', 'fruit', 'flower', 'colour', 'sport', 'job', 'body'].map(k => [k, split(k)]));
    const words = [...new Set([...lists.animal, ...lists.fruit, ...split('thing'), ...lists.body])].filter(w => !/\s/.test(w) && w.length > 2 && w.length < 10);
    const vocab = Object.fromEntries(VOCAB.map(w => { const m = bee[l].m[w]; if (!m) throw new Error(l + ': no meaning of ' + w); return [w, m.replace(/\s*\([^)]*\)/g, '').trim()]; }).filter(([w, m]) => l === 'en' || !m.split(/[ ,،]+/).some(x => alike(x, w))));        /* "केक" would give "cake" away */
    write('ai/data/apps-' + l + '.json', JSON.stringify({ letters: { c: letters[l].c, t: letters[l].t, g: pick(l, 'g_'), ty: pick(l, 'ty_'), f: pick(l, 'f_') }, words, lists, vocab }) + '\n');
  }
}

/* ---------- the page itself ---------- */
(async () => {
  const { STR, SHELVES, FONTS, MARK, addLang } = await import(pathToFileURL(path.join(ROOT, 'ai/js/strings.js')).href), { HOLO } = await import(pathToFileURL(path.join(ROOT, 'ai/js/holo.js')).href);      /* HOLO: the colour of each category */
  for (const l of PAGES_L) await addLang(l);
  const RECORDED = ['en', 'hi'];      /* as in ai/js/voice.js: these open with a Start button */
  const apps = load('catalog.js', 'EDU_CATALOG'), n = apps.length, about = roundCount(n);
  const videos = listIn('shared/videos.js', 'VIDEOS').map(v => ({ id: v.id, lang: v.lang, cat: v.cat, date: v.date, title: v.title, min: v.min || 0, app: v.app || '', from: v.from || '' }));
  write('ai/data/videos.json', '[\n' + videos.map(v => JSON.stringify(v)).join(',\n') + '\n]\n');
  morePages(); facts(STR, (await import(pathToFileURL(path.join(ROOT, 'ai/js/facts.js')).href)).UNITS); saidApps((await import(pathToFileURL(path.join(ROOT, 'ai/js/vapps.js')).href)).alike);
  const known = new Set(SHELVES), lost = apps.filter(a => !known.has(a.category)); const plain = SHELVES.filter(c => !HOLO[c]); if (plain.length) throw new Error('no colour in HOLO (ai/js/holo.js) for ' + plain.join(', ')); if (lost.length) throw new Error('no shelf for ' + lost.map(a => a.slug + ' (' + a.category + ')').join(', '));

  const src = read('tools/ai-page.html'), url = l => SITE + (l === 'en' ? '' : l + '/');
  const home = Object.fromEntries(PAGES_L.map(l => [l, { title: B.hs(l, 'doc_title', { n: about }), desc: B.hs(l, 'doc_desc', { n: about }), h1: B.hs(l, 'lib_title', { n }) }]));
  /* Runs before anything is drawn. On the English page: people who chose (or whose phone uses) another of our languages go to
     that language's home page. A downloaded copy (file://) cannot run modules,
     and old links to a category or to "My tools" belong to library.html. */
  const router = me => `(function () {
    var L = location, q = new URLSearchParams(L.search), codes = ${JSON.stringify(B.LANGS)}, me = '${me}', want = q.get('lang'), get = function (s, k) { try { return window[s].getItem(k); } catch (e) { return null; } };
    if (L.protocol === 'file:' || q.get('cat') || q.get('for') || /^#(shelves|who|tasks|cats)$/.test(L.hash)) return L.replace('library.html' + L.search + L.hash);
    if (codes.indexOf(want) < 0) want = me === 'en' ? get('sessionStorage', 'aip.home') || get('localStorage', 'edu.lang') || (navigator.languages || [navigator.language || 'en']).map(function (x) { return String(x).toLowerCase().split('-')[0]; }).filter(function (x) { return codes.indexOf(x) >= 0; })[0] : me;
    else if (want === 'en') try { sessionStorage.setItem('aip.home', 'en'); } catch (e) { }
    if (codes.indexOf(want) < 0 || want === me) return;
    if (want !== 'en') q.delete('lang');
    var s = q.toString(); L.replace('/' + (want === 'en' ? '' : want + '/') + (s ? '?' + s : '') + L.hash);
  })();`;
  for (const l of PAGES_L) {
    const S = STR[l], ui = S.ui, put = s => String(s).replace(/\{n\}/g, n).replace(/\{about\}/g, about);
    const { title, desc, h1 } = home[l], up = '/', ai = '/ai/',      /* from the root: the language switch changes the address without loading a page */
      img = SITE + 'shared/img/og-ai-' + l + '.png', faq = S.faq.map(([q, a]) => [q, put(a)]);
    if (Array.from(title).length > 65 || Array.from(desc).length > 170) throw new Error(l + ': title or description too long for search results');
    const ld = { '@context': 'https://schema.org', '@graph': [...B.homeLd(apps, l)['@graph'],
      { '@type': 'WebApplication', '@id': url(l) + '#app', name: ui.app_name, url: url(l), description: desc, image: img, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any (web browser)', isAccessibleForFree: true, inLanguage: l,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, publisher: { '@type': 'Organization', name: 'AI Pathshala', url: SITE }, isPartOf: { '@id': SITE + '#website' } },
      { '@type': 'FAQPage', '@id': url(l) + '#faq', inLanguage: l, mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] };
    const head = [`<title>${esc(title)}</title>`, `<meta name="description" content="${esc(desc)}">`, `<link rel="canonical" href="${url(l)}">`,
      ...B.langLinks('').tags,
      '<meta property="og:type" content="website">', `<meta property="og:site_name" content="${esc(brandOf[l])}">`, `<meta property="og:url" content="${url(l)}">`, `<meta property="og:title" content="${esc(title)}">`, `<meta property="og:description" content="${esc(desc)}">`,
      `<meta property="og:image" content="${img}">`, '<meta property="og:image:type" content="image/png">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', `<meta property="og:image:alt" content="${esc(ui.app_name)}">`, `<meta property="og:locale" content="${LOCALE[l]}">`,
      '<meta name="twitter:card" content="summary_large_image">', `<meta name="twitter:title" content="${esc(title)}">`, `<meta name="twitter:description" content="${esc(desc)}">`, `<meta name="twitter:image" content="${img}">`,
      `<script type="application/ld+json">${json(ld)}</script>`].map(x => '  ' + x).join('\n');
    const shelves = SHELVES.map(c => [c, apps.filter(a => a.category === c)]).filter(x => x[1].length);
    const list = shelves.map(([c, as]) => `      <section data-cat="${c}" style="--c:${HOLO[c]}"><h3>${esc(S.cats[c])} <span>${as.length}</span></h3><ul>\n` + as.map(a => `        <li><a href="apps/${a.slug}/"><img src="${up}shared/img/app3d/${a.slug}.webp" alt="" width="48" height="48" loading="lazy"><b>${esc(a.title[l] || a.title.en)}</b><span>${esc(a.desc[l] || a.desc.en)}</span></a></li>`).join('\n') + '\n      </ul></section>').join('\n');
    const today = new Date(), isNew = v => today - new Date(v.date) < 30 * 864e5, full = videos.filter(v => v.min && (!v.from || new Date(v.from) <= today)).sort((x, y) => isNew(y) - isNew(x) || (y.lang === l) - (x.lang === l));        /* as in ai/js/main.js: the lessons of the last 30 days, then those in the reader's language */
    const lessons = full.map(v => `        <li><a href="https://www.youtube.com/watch?v=${v.id}"><span class="th"><img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="" width="320" height="180" loading="lazy"><i>${esc(ui.min(v.min) + (v.lang === l ? '' : ' · ' + B.NATIVE[v.lang]))}</i></span><b>${esc(v.title)}</b></a></li>`).join('\n');
    const own = l === 'en' ? 'hi' : l;        /* the page changes between English and this one without loading (PAIR in ai/js/main.js) */
    const fill = { lang: l, dir: l === 'ur' ? 'rtl' : 'ltr', n, head, up, ai, router: router(l), theme_js: SEO.THEME, theme: esc(ui.theme), h1: esc(h1), h1_en: esc(home.en.h1), h1_own: esc(home[own].h1), title_en: esc(home.en.title), title_own: esc(home[own].title), first: esc(RECORDED.includes(l) ? ui.gate_h : S.hello),
      own, own_name: B.NATIVE[own], own_mark: MARK[own], font: FONTS[own].replace(/ /g, '+'), words: l === 'en' ? '' : own === 'hi' ? `<link rel="modulepreload" href="${ai}js/lang/hi-words.js" fetchpriority="low">` : `<link rel="modulepreload" href="${ai}js/lang/${own}.js">`, langs_h: esc(ui.langs_h), talk: esc(ui.talk), only: esc(ui.only), explore: esc(ui.explore), ask: esc(ui.placeholder),
      topics: topicsOf(l).map(t => `        <section><h3>${esc(t.h)}</h3><ul class="chips">` + t.items.map(([to, name, pic]) => `<li><a href="${to}"><img src="${up}shared/img/${pic}.webp" alt="" width="24" height="24" loading="lazy">${esc(name)}</a></li>`).join('') + '</ul></section>').join('\n'),
      langs: B.LANGS.map(x => `<li><a href="${url(x)}" lang="${x}" hreflang="${x}"${x === 'ur' ? ' dir="rtl"' : ''}>${B.NATIVE[x]}</a></li>`).join(''), list_h: esc(ui.list_h(n)), list, lessons, follow: `      <div class="follow"><p data-t="follow"></p><ul>${B.followLinks()}</ul></div>\n`, follow_first: `      <div class="follow first"><p data-t="follow"></p><ul>${B.followLinks()}</ul></div>\n`, faq: faq.map(([q, a], i) => `<details class="ask-a"${i ? '' : ' open'}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n        ') };
    let h = src.replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in fill)) throw new Error('tools/ai-page.html: ' + m); return fill[k]; });
    h = h.replace(/(<([a-z][a-z0-9]*)\b[^>]*\sdata-t="(\w+)"[^>]*>)[^<]*(<\/\2>)/g, (m, open, tag, k, close) => { if (typeof ui[k] !== 'string') throw new Error(l + ': no text for ' + k); return open + esc(put(ui[k])) + close; });
    h = h.replace(/aria-label="[^"]*" data-l="(\w+)"/g, (m, k) => { if (typeof ui[k] !== 'string') throw new Error(l + ': no text for ' + k); return 'aria-label="' + esc(put(ui[k])).replace(/"/g, '&quot;') + '" data-l="' + k + '"'; });        /* the name of a button that shows only a picture: there before the script is */
    write((l === 'en' ? '' : l + '/') + 'index.html', h);
    if (l !== 'en' && l !== 'hi') continue;
    const to = l === 'en' ? '/' : '/' + l + '/';
    write(to.slice(1) + 'ai/index.html', `<!doctype html>\n<html lang="${l}">\n<!-- made by tools/build_ai.js: the assistant is the home page now -->\n<head>\n  <meta charset="utf-8">\n  <title>${esc(title)}</title>\n  <link rel="canonical" href="${url(l)}">\n  <script>location.replace('${to}' + location.search + location.hash);</script>\n  <meta http-equiv="refresh" content="0; url=${to}">\n</head>\n<body><p><a href="${to}">${esc(title)}</a></p></body>\n</html>\n`);
  }
  console.log(`home page: ${n} tools, ${videos.filter(v => v.min).length} full lessons, ${PAGES_L.length} languages`);
})().catch(e => { console.error(e); process.exit(1); });
