/* The start page of the second site (toolsforeveryone.ai): the same talking page as our home page, with its 3D cards, menu, lists and voice, made from the same files (tools/ai-page.html, ai/js, ai/app.css).
   What differs there stands in tools/world/own.mjs (texts, money, countries) and here (which files, which links). Called by tools/build_world_site.js; o: what that script already has.
   An old text that is not found stops the build: then the template or a script has changed, and the line here has to follow. */
'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), W = require('./index'), H = require('../hubs'), B = require('../site_blocks'), SEO = require('../seo'), TP = require('./topic_page'), { esc, json, ROOT } = B, kindOf = t => (H.BY_ID[t.id] || {}).kind;
const url = f => pathToFileURL(path.join(ROOT, f)).href, attr = s => esc(s).replace(/"/g, '&quot;');
function swap(name, s, pairs) { for (const [a, b, n = 1] of pairs) { const k = s.split(a).length - 1; if (k !== n) throw new Error(`${name}: "${a.slice(0, 80)}" is there ${k} times, not ${n}: tools/world/start.js must follow`); s = s.split(a).join(b); } return s; }

/* recorded lines whose words are true there as well */
const LINES = 'back home found one lesson surprise shelf explore learn menu hello thanks more noMore opening notHeard micBlocked micNone micNet divZero nearly'.split(' ');
/* our lessons that are not about India, and a picture of each on the site itself (tools/world/img/lessons/), so that nothing is asked from YouTube before somebody opens one */
const LESSONS = ['YqjCjfTzBSw', 'bLMKevonnRQ', '5S_aMxlrPlk', 'PhjlveaBG7Y', 'TdA0A1TP6vg', 'fZRbcA6GcAo', '-kmmAHC4V74', 'wN1n04Zt854'];
/* holidays that are the same everywhere; the two last ones are not in our Indian list */
const DAYS = ['gfri', 'xmas', 'ny', 'east', 'xeve'], MORE_DAYS = [['val', '02-14', 0, 0, "Valentine's Day"], ['hal', '10-31', 0, 0, 'Halloween']];

/* the drawings on the cards: money of the usual country, Latin letters (a phrasebook and a keyboard for Indian languages keep theirs) */
const ART = {
  business: [["'अ'", "'A'"], ["'த'", "'b'"], ["'ગ'", "'G'"]], everyday: [["['सा', 'रे', 'ग', 'म']", "['Do', 'Re', 'Mi', 'Fa']"], ["'अ'", "'A'"], ["'க'", "'b'"]], marketing: [["'वाह!'", "'Wow!'"]], 'study-skills': [["'क'", "'F'"], ["'ख'", "'J'"]],
  games: [["['कमलपश', 'रबगनह', 'जटतकद', 'सडचखम', 'नगरयव']", "['SUNKM', 'RCLIA', 'TOAEP', 'BNYTG', 'SEAWD']"], ["'क'", "'S'"], ["'त'", "'T'"]],
  'learn-ai': [["['क', 'ख', 'ग']", "['A', 'B', 'C']"], ["[['घ', 1], ['च', .5], ['ट', .28]]", "[['D', 1], ['F', .5], ['K', .28]]"], [".text('घ'", ".text('D'"], ["['न', 'म', 'स्ते']", "['t', 'o', 'ys']"], ["'अ'", "'A'", 3], ["'த'", "'b'"]]
};
const art = (f, s) => swap('shared/art/' + f, s, ART[f.replace('.js', '')] || []).replace(/₹/g, '$');

module.exports = { art, start };
async function start(o) {
  const { put, read, own, list, names, descOf, usual, robots, alternates } = o, src = f => o.fonts(read(f)), bytes = f => fs.readFileSync(path.join(ROOT, f));
  const site = (await import(url('tools/world/own.mjs'))).make({ name: W.NAME, url: W.URL, usual }), { STR, SHELVES } = await import(url('ai/js/strings.js')), { HOLO } = await import(url('ai/js/holo.js')), S = site.patch(STR.en), ui = S.ui;
  const n = list.length, about = B.roundCount(n), fill = s => String(s).replace(/\{n\}/g, n).replace(/\{about\}/g, about);
  const apps = list.map(a => ({ slug: a.slug, cat: a.category, title: names[a.slug], desc: descOf(a), icon: a.icon, tags: (a.tags || []).filter(t => /^[\x20-\x7e]+$/.test(t)).join(' ') })), have = new Set(apps.map(a => a.slug));
  const shelves = SHELVES.map(c => [c, apps.filter(a => a.cat === c)]).filter(x => x[1].length);

  /* ---- the scripts ---- */
  for (const f of ['main', 'brain', 'sound', 'strings', 'voice', 'scene', 'holo', 'facts', 'talk', 'clips', 'vapps', 'facts/en', 'vapps/games', 'vapps/keep']) put(`ai/js/${f}.js`, src(`ai/js/${f}.js`));
  put('ai/js/package.json', read('ai/js/package.json')); put('ai/app.css', src('ai/app.css'));
  put('ai/js/own.js', read('tools/world/own.mjs').replace(/\s*$/, '\n') + `\nexport const SITE = make(${json({ name: W.NAME, url: W.URL, usual })});\n`);
  put('ai/js/vapps/files.js', swap('ai/js/vapps/files.js', read('ai/js/vapps/files.js'), [['PRODID:-//AI Pathshala//', `PRODID:-//${W.NAME}//`], ['@apnipathshala.ai', '@' + new URL(W.URL).host], ["lang + '-IN'", "(lang === 'en' ? 'en-US' : lang + '-IN')"]]));
  put('ai/js/vapps/words/en.js', read('ai/js/vapps/words/en.js').replace(/“200 rupees vegetables”/g, '“vegetables 12”').replace(/this: 200 rupees vegetables\./g, 'this: vegetables 12.').replace(/Ramesh/g, 'Anna'));
  /* parts that are not there: the pages behind More, the language of a place, and everything that could send words away */
  const hubOf = c => H.HUBS.find(x => x.kind === 'cat' && x.cat === c), popular = B.POPULAR.filter(s => have.has(s)).concat(['split-bill', 'pdf-merge-split', 'emi-savings-calculator', 'unit-converter', 'timezone-meeting-planner', 'qr-code-maker']).filter(s => have.has(s));
  const chip = t => ['free/' + t.id + '/', t.name, TP.img(t).replace('.webp', '')], isCat = t => kindOf(t) === 'cat', topics = [{ h: ui.groups, items: W.TOPICS.filter(isCat).map(chip) }, { h: 'What do you want to do?', items: W.TOPICS.filter(t => !isCat(t)).map(chip) }, { h: 'Popular tools', items: popular.map(s => ['apps/' + s + '/', names[s], 'app3d/' + s]) }];
  put('ai/js/pages.js', `/* this site has no pages behind More: privacy, terms and about are pages of their own */\nconst TOPICS = ${json(topics)};\nexport const PAGES = [];\nexport const createPages = () => ({ topics: async () => TOPICS, warm() { }, close() { }, show: async () => '' });\n`);
  put('ai/js/place.js', "/* no language by location here: the country is chosen by hand (own.js) */\nexport const tongueHere = async () => '', allowed = async () => false;\n");
  put('ai/js/send.js', "/* nothing a person says or types is sent anywhere from this site */\nexport const SAVE = false, HELPER = '', clean = t => String(t || ''), save = async () => { throw new Error('off'); }, ask = async () => { throw new Error('off'); };\n");
  for (const f of fs.readdirSync(path.join(ROOT, 'ai/vendor'))) put('ai/vendor/' + f, bytes('ai/vendor/' + f));

  /* ---- what the scripts read ---- */
  put('catalog/en.js', '/* generated by tools/build_world_site.js: do not edit */\nwindow.EDU_CAT = ' + JSON.stringify({ lang: 'en', pop: popular, apps: apps.map(a => ({ s: a.slug, i: a.icon, c: a.cat, t: a.title, d: a.desc, k: a.tags })) }) + ';\n');
  const videos = JSON.parse(read('ai/data/videos.json')), lessons = LESSONS.map(id => videos.find(v => v.id === id)).filter(Boolean).map(v => ({ ...v, app: have.has(v.app) ? v.app : '' })); if (lessons.length !== LESSONS.length) throw new Error('a lesson of tools/world/start.js is no longer in shared/videos.js');
  put('ai/data/videos.json', '[\n' + lessons.map(v => JSON.stringify(v)).join(',\n') + '\n]\n');
  for (const v of lessons) put(`shared/img/lessons/${v.id}.webp`, bytes(`tools/world/img/lessons/${v.id}.webp`));
  const F = JSON.parse(read('ai/data/facts-en.json')); F.hol = F.hol.filter(x => DAYS.includes(x[0])).map(x => [x[0], x[1], 0, 0, x[4]]).concat(MORE_DAYS); F.fixed = ['xmas', 'ny', 'xeve', 'val', 'hal']; F.help = {}; ['tola', 'cent', 'guntha'].forEach(u => { delete F.units[u]; }); F.units.yd2 = 'square yard';
  put('ai/data/facts-en.json', JSON.stringify(F) + '\n');
  put('ai/data/apps-en.json', read('ai/data/apps-en.json').replace('your mummy, maa', 'your mum or mom').replace(/, like pav/g, ''));
  /* the recorded voice: only lines that are still word for word what the page says */
  const clips = JSON.parse(read('ai/voice/clips.json')).en, tools = JSON.parse(read('ai/voice/tools-en.json')), used = new Set(), keep = takes => { takes.forEach(t => used.add(t.f)); return takes; };
  const miss = LINES.filter(k => !clips[k]); if (miss.length) throw new Error('no recording of ' + miss.join(', '));
  put('ai/voice/clips.json', JSON.stringify({ en: Object.fromEntries(LINES.map(k => [k, keep(clips[k])])) }) + '\n');
  const said = apps.filter(a => tools[a.slug] && tools[a.slug][0].t === S.only(a.title, a.desc)); put('ai/voice/tools-en.json', JSON.stringify(Object.fromEntries(said.map(a => [a.slug, keep(tools[a.slug])]))) + '\n');
  for (const f of used) put('ai/voice/' + f, bytes('ai/voice/' + f));
  for (const c of shelves.map(x => x[0])) { const h = hubOf(c); put(`shared/img/hub3d/${h.id}.webp`, bytes(`shared/img/hub3d/${h.id}.webp`)); } put('shared/img/hub3d/LICENSE.txt', bytes('shared/img/hub3d/LICENSE.txt'));

  /* ---- the page ---- */
  const title = W.T.title.replace('{full}', W.FULL).replace('{n}', about + '+'), desc = W.T.desc.replace('{n}', about + '+'), h1 = fill(W.LINE), faq = S.faq.map(([q, a]) => [q, fill(a)]); if (Array.from(title).length > 65 || desc.length > 175) throw new Error('title or description of the start page too long');
  const ld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebSite', '@id': W.URL + '#website', url: W.URL, name: W.FULL, alternateName: W.NAME, description: desc, inLanguage: 'en', isAccessibleForFree: true },
    { '@type': 'WebApplication', '@id': W.URL + '#app', name: ui.app_name, url: W.URL, description: desc, image: W.URL + 'shared/img/og.png', applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any (web browser)', isAccessibleForFree: true, inLanguage: 'en', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: W.FULL, url: W.URL }, isPartOf: { '@id': W.URL + '#website' } },
    { '@type': 'FAQPage', '@id': W.URL + '#faq', inLanguage: 'en', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] };
  const head = [`<title>${esc(title)}</title>`, `<meta name="description" content="${attr(desc)}">`, `<link rel="canonical" href="${W.URL}">`, ...alternates(''), ...o.share(W.URL, title, desc), `<script type="application/ld+json">${json(ld)}</script>`].map(x => '  ' + x).join('\n');
  let h = swap('tools/ai-page.html', read('tools/ai-page.html').replace(/\r\n/g, '\n'), [
    ['  <script>{{router}}</script>\n', ''], ['data-theme="dark">', 'data-theme="dark" data-region="US" data-own>'], ['<!-- made by tools/build_ai.js from tools/ai-page.html: do not edit index.html or <language>/index.html -->', '<!-- generated by tools/build_world_site.js: do not edit -->'],
    ['content="index, follow, max-image-preview:large"', `content="${robots}"`], ['<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>', '<link rel="preconnect" href="https://fonts.bunny.net" crossorigin>'],
    ['https://fonts.googleapis.com/css2?family={{font}}:wght@400..700&family=Anek+Latin:wdth,wght@75..125,400..700&display=swap', 'https://fonts.bunny.net/css2?family=Anek+Latin:wght@400;500;600;700&display=swap'],
    ['<h1 id="site-h"', '<h1 id="site-h" style="text-wrap:balance"'], [' data-title-{{own}}="{{title_own}}"', ''], [' data-{{own}}="{{h1_own}}"', ''], ['<span>AI Pathshala</span>', `<span>${esc(W.NAME)}</span>`],
    ['      <div class="lang" role="group" aria-label="{{langs_h}}"><button type="button" data-lang="en" lang="en" aria-label="English">EN</button><button type="button" data-lang="{{own}}" lang="{{own}}" aria-label="{{own_name}}">{{own_mark}}</button></div>\n', ''], ['href="#languages"', 'href="#country"'],
    ['<a class="course" href="course.html" data-page="course.html">', '<a class="course" href="#explore/learn-ai">'], ['      <div class="acts left"><a class="btn" href="videos.html" data-page="videos.html" data-t="all_videos"></a><a class="btn" href="{{up}}guides/" id="guides" data-t="guides"></a></div>\n', ''],
    ['<li><a href="schools.html" data-page="schools.html" data-in="schools" data-t="schools"></a></li><li><a href="business.html" data-page="business.html" data-in="business" data-t="business"></a></li>', ''],
    ['<li><a href="about.html" data-page="about.html" data-in="about" data-t="about"></a></li><li><a href="contact.html" data-page="contact.html" data-in="contact" data-t="contact"></a></li><li><a href="login.html" data-page="login.html" data-in="signin" data-t="signin"></a></li><li><a href="{{up}}legal/privacy.html" data-in="privacy" data-t="privacy"></a></li><li><a href="library.html" data-page="library.html" data-t="classic"></a></li>',
      '<li><a href="about/" data-t="about"></a></li><li><a href="privacy/" data-t="privacy"></a></li><li><a href="terms/" data-t="terms"></a></li>'],
    ['<div class="acts left"><button type="button" class="btn" id="loc" data-t="loc"></button></div><p class="fine" id="loc-note" role="status"></p><ul class="chips langs">{{langs}}</ul>', '<div class="field"><select id="m-country" aria-labelledby="langs-h"></select></div><p class="fine" id="loc-note" role="status"></p><div class="acts left"><button type="button" class="btn" id="loc" data-t="loc"></button></div>'],
    ['  <script type="module" src="{{ai}}js/main.js"></script>', '  <script defer src="{{up}}shared/region.js"></script>\n  <script type="module" src="{{ai}}js/main.js"></script>']
  ]);
  const V = { lang: 'en', dir: 'ltr', n, head, follow: '', follow_first: '', up: '/', ai: '/ai/', theme_js: SEO.THEME, theme: esc(ui.theme), h1: esc(h1), h1_en: attr(h1), title_en: attr(title), first: esc(ui.gate_h), words: '', langs_h: esc(ui.langs_h), talk: esc(ui.talk), only: esc(ui.only), explore: esc(ui.explore), ask: esc(ui.placeholder), topics: topics.map(t => `        <section><h3>${esc(t.h)}</h3><ul class="chips">` + t.items.map(([to, name, pic]) => `<li><a href="${to}"><img src="/shared/img/${pic}.webp" alt="" width="24" height="24" loading="lazy">${esc(name)}</a></li>`).join('') + '</ul></section>').join('\n'), list_h: esc(ui.list_h(n)),
    list: shelves.map(([c, as]) => `      <section data-cat="${c}" style="--c:${HOLO[c]}"><h3>${esc(S.cats[c])} <span>${as.length}</span></h3><ul>\n` + as.map(a => `        <li><a href="apps/${a.slug}/"><img src="/shared/img/app3d/${a.slug}.webp" alt="" width="48" height="48" loading="lazy"><b>${esc(a.title)}</b><span>${esc(a.desc)}</span></a></li>`).join('\n') + '\n      </ul></section>').join('\n'),
    lessons: lessons.map(v => `        <li><a href="https://www.youtube.com/watch?v=${v.id}"><span class="th"><img src="${site.thumb(v.id)}" alt="" width="320" height="180" loading="lazy"><i>${esc(ui.min(v.min))}</i></span><b>${esc(v.title)}</b></a></li>`).join('\n'),
    faq: faq.map(([q, a], i) => `<details class="ask-a"${i ? '' : ' open'}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n        ') };
  h = h.replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in V)) throw new Error('tools/ai-page.html: ' + m + ' is new: tools/world/start.js must fill it'); return V[k]; });
  h = h.replace(/(<([a-z][a-z0-9]*)\b[^>]*\sdata-t="(\w+)"[^>]*>)[^<]*(<\/\2>)/g, (m, open, tag, k, close) => { if (typeof ui[k] !== 'string') throw new Error('no text for ' + k); return open + esc(fill(ui[k])) + close; });
  h = h.replace(/aria-label="[^"]*" data-l="(\w+)"/g, (m, k) => { if (typeof ui[k] !== 'string') throw new Error('no text for ' + k); return `aria-label="${attr(fill(ui[k]))}" data-l="${k}"`; });
  put('index.html', h);
  return { desc, said: said.length, core: ['./ai/app.css', './ai/js/main.js', './ai/js/own.js', './ai/js/brain.js', './ai/js/sound.js', './ai/js/strings.js', './ai/js/voice.js', './ai/js/pages.js', './ai/js/place.js', './ai/data/videos.json', './catalog/en.js', './shared/region.js', './shared/edu.css', './shared/edu.js', './shared/img/icon-96.png'] };
}
