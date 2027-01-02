#!/usr/bin/env node
/* Builds catalog.js (window.EDU_CATALOG) + the per-language search files catalog/<lang>.js + APPS.md + sitemap.xml +
   the generated blocks of library.html, all from apps/<slug>/meta.json (and tools/hubs.js for the navigation).
   node tools/build_catalog.js [--zip <url>] [--only-passing]
   --only-passing: an app is "fresh" when tools/reports/<slug>.json says ok AND was written after the
   newest file in apps/<slug>/ (+ its test). Fresh apps are listed from the working tree and written to
   tools/.publish_stage for staging; apps already published (tracked in git HEAD) but not fresh right now
   (e.g. being edited) stay in the catalog using their committed meta.json and are not re-staged.
   Site outputs:
   - catalog.js also sets window.EDU_SITE = { zip, press? } (press = printable flyer/kit if press/ exists).
   - catalog/<lang>.js: window.EDU_CAT = { lang, pop, apps }: names, descriptions and search tags in ONE language (about a
     tenth of catalog.js). The home page loads only the file of the language on screen, after the page is drawn.
     catalog/count.js: just the number of tools and the ZIP / flyer links, for pages that need nothing else.
   - sitemap.xml lists home, the site pages, the topic pages (free/<id>/), the legal pages, press/index.html (if present),
     every catalogued app, the language versions that exist, and every guide page. <lastmod> is the date of the last
     git commit that changed the page (today for a page with uncommitted changes), not the date the files were copied.
   - library.html: the blocks between <!-- build:home-... --> markers are replaced: title and description tags, JSON-LD
     (Organization, WebSite with its search, the list of topic pages), the navigation tiles, the "Popular" and "New"
     rows, the language links and the small data script. Text that carries data-i18n gets its English words, so the
     page reads properly before any script runs. Nothing else in library.html is touched. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const HUB = require('./hubs'), B = require('./site_blocks');
const ROOT = path.resolve(__dirname, '..');
const SITE_URL = 'https://apnipathshala.ai/';
const DEFAULT_ZIP = 'https://github.com/indiazenaitech-ops/ai-pathshala-apps/archive/refs/heads/main.zip';
const LANGS = ['en', 'hi', 'bn', 'mr', 'gu', 'pa', 'or', 'ta', 'te', 'kn', 'ml', 'ur'];
const argv = process.argv.slice(2);
const zipIdx = argv.indexOf('--zip');
const zip = (zipIdx >= 0 ? argv[zipIdx + 1] : '') || DEFAULT_ZIP;
const onlyPassing = argv.includes('--only-passing');
const CATS = ['learn-ai', 'teacher-tools', 'math', 'science', 'coding', 'languages', 'study-skills', 'digital-safety', 'business', 'marketing', 'everyday', 'data', 'games', 'team'];
/* categories for work and everyday use (not school subjects): no class level in the JSON-LD */
const WORK_CATS = { business: 'BusinessApplication', marketing: 'BusinessApplication', everyday: 'UtilitiesApplication', data: 'BusinessApplication', games: 'GameApplication' };

function newestMtime(p) {
  let m = 0;
  if (!fs.existsSync(p)) return 0;
  const st = fs.statSync(p);
  if (!st.isDirectory()) return st.mtimeMs;
  for (const f of fs.readdirSync(p)) m = Math.max(m, newestMtime(path.join(p, f)));
  return m;
}
/* tools/.publish_hold: one slug per line (# comments ok). Apps another session is still building/QA-ing are
   never treated as publish-ready, even with a PASS report; already-published versions stay as they are. */
const HOLD = (() => { try { return new Set(fs.readFileSync(path.join(__dirname, '.publish_hold'), 'utf8').split(/\r?\n/).map(l => l.replace(/#.*/, '').trim()).filter(Boolean)); } catch (e) { return new Set(); } })();
function fresh(slug) {
  if (HOLD.has(slug)) return false;
  const rp = path.join(__dirname, 'reports', slug + '.json');
  if (!fs.existsSync(rp)) return false;
  const r = JSON.parse(fs.readFileSync(rp, 'utf8'));
  if (!r.ok || r.quick) return false;   /* a --quick run (3 languages) never counts as publish-ready */
  const verifiedAt = Date.parse(r.at) || fs.statSync(rp).mtimeMs;
  const changed = Math.max(newestMtime(path.join(ROOT, 'apps', slug)), newestMtime(path.join(__dirname, 'tests', slug + '.test.js')));
  return verifiedAt >= changed - 1000;
}
function committedMeta(slug) {
  try { return JSON.parse(cp.execSync(`git show HEAD:apps/${slug}/meta.json`, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString()); }
  catch (e) { return null; }
}
/* write only when the content changed (keeps mtimes and git diffs quiet); atomic rename so a reader never sees half a file */
function writeIfChanged(file, content) {
  try { if (fs.readFileSync(file, 'utf8') === content) return false; } catch (e) { }
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, content);
  require('./swap_file.js')(tmp, file);
  return true;
}
const day = ms => new Date(ms || Date.now()).toISOString().slice(0, 10);
const xmlEsc = s => String(s).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));

/* When each app first appeared: the home page shows the newest ones on its "New tools" shelf. The dates come from
   git (the commit that added apps/<slug>/meta.json) and are kept in tools/app_dates.json, so a build without git
   history (a downloaded ZIP, a shallow clone) still knows them; an app that git has not seen yet gets today's date. */
const DATES_FILE = path.join(__dirname, 'app_dates.json');
const DATES = (() => { try { return JSON.parse(fs.readFileSync(DATES_FILE, 'utf8')); } catch (e) { return {}; } })();
(() => {
  try {
    const out = cp.execSync('git log --diff-filter=A --name-only --format=@%as -- "apps/*/meta.json"', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).toString();
    let d = null;
    for (const line of out.split(/\r?\n/)) {
      if (line[0] === '@') { d = line.slice(1); continue; }
      const m = line.match(/^apps\/([^/]+)\/meta\.json$/);
      if (m && d && (!DATES[m[1]] || d < DATES[m[1]])) DATES[m[1]] = d;   /* log is newest first: keep the oldest */
    }
  } catch (e) { }
})();
const apps = [], skipped = [], stage = [], held = [], lastmod = {};
for (const slug of fs.readdirSync(path.join(ROOT, 'apps')).sort()) {
  if (slug.startsWith('_')) continue;
  const dir = path.join(ROOT, 'apps', slug);
  const mp = path.join(dir, 'meta.json');
  let m = null;
  if (onlyPassing) {
    if (fs.existsSync(mp) && fresh(slug)) { m = JSON.parse(fs.readFileSync(mp, 'utf8')); stage.push(slug); }
    else if ((m = committedMeta(slug))) held.push(slug);
    else { skipped.push(slug); continue; }
  } else {
    if (!fs.existsSync(mp) || !fs.existsSync(path.join(dir, 'index.html'))) { skipped.push(slug); continue; }
    /* an app on hold that was never published (still being built or checked) stays out of a plain build too */
    if (HOLD.has(slug) && !committedMeta(slug)) { skipped.push(slug); continue; }
    m = JSON.parse(fs.readFileSync(mp, 'utf8'));
  }
  lastmod[m.slug] = day(newestMtime(dir));
  if (!DATES[m.slug]) DATES[m.slug] = day();
  apps.push({ slug: m.slug, icon: m.icon, category: m.category, grades: m.grades, audience: m.audience, needs: m.needs || [], tags: m.tags || [], order: m.order, added: DATES[m.slug], title: m.title, desc: m.desc });
}
writeIfChanged(DATES_FILE, JSON.stringify(Object.fromEntries(Object.keys(DATES).sort().map(k => [k, DATES[k]])), null, 1) + '\n');
apps.sort((a, b) => CATS.indexOf(a.category) - CATS.indexOf(b.category) || a.title.en.localeCompare(b.title.en));

/* printable flyer / press kit made by the social-kit step (optional) */
let press = null;
const pressDir = path.join(ROOT, 'press');
if (fs.existsSync(pressDir) && fs.statSync(pressDir).isDirectory()) {
  const files = [];
  (function walk(d, rel) { for (const f of fs.readdirSync(d)) { if (f.startsWith('.')) continue; const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p, rel + f + '/'); else files.push(rel + f); } })(pressDir, '');
  const pdfs = files.filter(f => /\.pdf$/i.test(f));
  const pick = re => pdfs.find(f => re.test(f));
  press = {};
  const hi = pick(/(one-?pager|flyer|brochure)[^/]*[-_]hi\.pdf$/i), en = pick(/(one-?pager|flyer|brochure)[^/]*[-_]en\.pdf$/i);
  const any = pick(/(one-?pager|flyer|brochure)/i) || pdfs[0];
  if (hi) press.flyer_hi = 'press/' + hi;
  if (en) press.flyer_en = 'press/' + en;
  if (any || hi || en) press.flyer = 'press/' + (en || any || hi);
  if (files.includes('index.html')) press.kit = 'press/index.html';
  if (!press.flyer && press.kit) press.flyer = press.kit;
  if (!Object.keys(press).length) press = null;
}

let out = '/* generated by tools/build_catalog.js — do not edit */\n';
out += 'window.EDU_CATALOG = ' + JSON.stringify(apps, null, 1) + ';\n';
out += 'window.EDU_SITE = ' + JSON.stringify(press ? { zip, press } : { zip }) + ';\n';
fs.writeFileSync(path.join(ROOT, 'catalog.js'), out);
if (onlyPassing) fs.writeFileSync(path.join(__dirname, '.publish_stage'), stage.join('\n'));
/* catalog/<lang>.js: what the home page's search and rows need, in one language (short keys keep it small):
   s slug, i icon, c category, g classes, n needs, t title, d description, e English title (other languages), k search tags, a date added */
const catDir = path.join(ROOT, 'catalog');
fs.mkdirSync(catDir, { recursive: true });
for (const l of LANGS) {
  const rows = apps.map(a => {
    const r = { s: a.slug, i: a.icon, c: a.category, g: a.grades, t: (a.title && a.title[l]) || a.title.en, d: (a.desc && a.desc[l]) || a.desc.en, k: (a.tags || []).join(' ').toLowerCase(), a: a.added };
    if (a.needs && a.needs.length) r.n = a.needs;
    if (l !== 'en') r.e = a.title.en;
    if (a.order) r.o = a.order;
    return r;
  });
  writeIfChanged(path.join(catDir, l + '.js'), '/* generated by tools/build_catalog.js — do not edit */\nwindow.EDU_CAT = ' + JSON.stringify({ lang: l, pop: B.POPULAR, apps: rows }) + ';\n');
}
writeIfChanged(path.join(catDir, 'count.js'), '/* generated by tools/build_catalog.js — do not edit */\nwindow.EDU_TOOLS = ' + apps.length + ';\nwindow.EDU_SITE = ' + JSON.stringify(press ? { zip, press } : { zip }) + ';\n');
console.log(`catalog.js: ${apps.length} apps` + (onlyPassing ? ` (fresh: ${stage.length}, held at published version: ${held.join(' ') || '-'}, not ready: ${skipped.length})` : ''));

/* APPS.md (shown on GitHub): live links */
const rows = apps.map(a => `| ${a.icon} | [${a.title.en}](${SITE_URL}apps/${a.slug}/) | ${a.category} | ${a.grades} | ${a.desc.en.replace(/\|/g, '/')} |`);
writeIfChanged(path.join(ROOT, 'APPS.md'), `# App list (${apps.length})\n\nLive: ${SITE_URL} · For schools: ${SITE_URL}schools.html · Offline ZIP: ${zip}\n\n| | App | Category | Classes | What it does |\n|---|---|---|---|---|\n${rows.join('\n')}\n`);

/* ---------- sitemap.xml ---------- */
/* <lastmod>: the day of the last commit that touched the page's files; a page with uncommitted changes gets today.
   Without git (a downloaded ZIP) it falls back to the file dates. */
const GIT = (() => {
  const last = new Map(), dirLast = new Map(), dirty = new Set();
  const bump = (m, k, d) => { if (!m.has(k) || m.get(k) < d) m.set(k, d); };
  const dirsOf = f => { const p = f.split('/'), out = []; for (let i = 1; i < p.length; i++) out.push(p.slice(0, i).join('/') + '/'); return out; };
  try {
    const out = cp.execSync('git log --format=@%cs --name-only --no-renames', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }).toString();
    let d = null;
    for (const line of out.split(/\r?\n/)) {
      if (line[0] === '@') { d = line.slice(1); continue; }
      if (!line || !d) continue;
      if (!last.has(line)) last.set(line, d);          /* newest first: the first date seen is the latest */
      for (const dir of dirsOf(line)) bump(dirLast, dir, d);
    }
    const st = cp.execSync('git status --porcelain --no-renames -uall', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }).toString();
    for (const line of st.split(/\r?\n/)) if (line.length > 3) { const f = line.slice(3).replace(/^"|"$/g, ''); dirty.add(f); for (const dir of dirsOf(f)) dirty.add(dir); }
  } catch (e) { return null; }
  return last.size ? { last, dirLast, dirty } : null;
})();
/* date of a set of files or folders (a folder ends with "/"): the newest of them */
function dateOf(...rels) {
  let best = '';
  for (const rel of rels) {
    let d;
    if (GIT) d = GIT.dirty.has(rel) ? day() : (rel.endsWith('/') ? GIT.dirLast.get(rel) : GIT.last.get(rel));
    if (!d && fs.existsSync(path.join(ROOT, rel))) d = day(newestMtime(path.join(ROOT, rel)));
    if (d && d > best) best = d;
  }
  return best || day();
}
const OTHER = LANGS.filter(l => l !== 'en');
const urls = [];
const add = (rel, pri, ...files) => urls.push({ loc: SITE_URL + rel, lastmod: dateOf(...files), pri });
add('', '1.0', 'index.html', 'ai/js/', 'ai/app.css', 'shared/home-strings.js', 'tools/hubs.js', 'catalog.js');
for (const [pg, str] of [['schools.html', 'schools-strings.js'], ['business.html', 'business-strings.js'], ['course.html', 'course-strings.js']]) if (fs.existsSync(path.join(ROOT, pg))) add(pg, '0.9', pg, 'shared/' + str);
/* topic pages (tools/build_hubs.js): they change when their texts or their list of tools change */
const hubFiles = ['tools/hubs.js', 'tools/hub-strings.json', 'tools/build_hubs.js', 'catalog.js'];
for (const h of HUB.HUBS) if (fs.existsSync(path.join(ROOT, HUB.path(h.id, 'en'), 'index.html'))) add(HUB.path(h.id, 'en'), '0.9', ...hubFiles);
for (const [pg, str] of [['about.html', 'about-strings.js'], ['contact.html', 'contact-strings.js'], ['videos.html', 'videos-strings.js'], ['login.html', 'login-strings.js']]) if (fs.existsSync(path.join(ROOT, pg))) add(pg, '0.6', pg, 'shared/' + str);
for (const pg of ['legal/privacy.html', 'legal/terms.html']) if (fs.existsSync(path.join(ROOT, pg))) add(pg, '0.3', pg, pg.replace('.html', '-strings.js'));
if (press && press.kit) add('press/', '0.5', 'press/');
for (const a of apps) add(`apps/${a.slug}/`, '0.8', `apps/${a.slug}/`);
/* language pages made by tools/build_lang_pages.js and tools/build_hubs.js (only those that exist) */
for (const l of OTHER) {
  if (fs.existsSync(path.join(ROOT, l, 'index.html'))) urls.push({ loc: `${SITE_URL}${l}/`, lastmod: urls[0].lastmod, pri: '0.9' });
  for (const h of HUB.HUBS) if (fs.existsSync(path.join(ROOT, HUB.path(h.id, l), 'index.html'))) add(HUB.path(h.id, l), '0.8', ...hubFiles);
  for (const pg of ['schools.html', 'business.html', 'about.html', 'contact.html', 'videos.html', 'course.html', 'login.html'])
    if (fs.existsSync(path.join(ROOT, l, pg))) add(`${l}/${pg}`, '0.6', pg, 'shared/' + pg.replace('.html', '-strings.js'));
  for (const a of apps) if (fs.existsSync(path.join(ROOT, l, 'apps', a.slug, 'index.html'))) add(`${l}/apps/${a.slug}/`, '0.7', `apps/${a.slug}/`);
}
/* "learn a language" pages (tools/build_learn.js) */
{ const D = require('./learn'), files = ['tools/learn.js', 'tools/learn-strings.js', 'apps/indian-languages-phrasebook/content.js'];
  for (const l of LANGS) for (const x of [null, ...D.targets(l)]) if (fs.existsSync(path.join(ROOT, D.pathOf(l, x), 'index.html'))) add(D.pathOf(l, x), l === 'en' || x === 'en' ? '0.9' : '0.8', ...files); }
/* printable charts (tools/build_charts.js) */
{ const C = require('./charts'), files = ['tools/charts.js', 'tools/chart-strings.js', 'charts/pdf/'];
  for (const l of LANGS) for (const id of ['', ...C.CHARTS.map(c => c.id)]) if (fs.existsSync(path.join(ROOT, C.pathOf(id, l), 'index.html'))) add(C.pathOf(id, l), l === 'en' ? '0.9' : '0.8', ...files); }
/* blank forms (tools/build_forms.js) */
{ const F = require('./forms'), files = ['tools/forms.js', 'tools/form-strings.js', 'forms/files/'];
  for (const l of LANGS) for (const id of ['', ...F.IDS]) if (fs.existsSync(path.join(ROOT, F.pathOf(id, l), 'index.html'))) add(F.pathOf(id, l), l === 'en' ? '0.9' : '0.8', ...files); }
/* ready letters (tools/build_letters.js) */
{ const X = require('./letters'), files = ['tools/letters.js', 'tools/leave/', 'tools/letter-strings.js', 'letters/files/', 'apps/application-letter-writer/content.js'];
  for (const l of LANGS) for (const id of ['', ...X.IDS]) if (fs.existsSync(path.join(ROOT, X.pathOf(id, l), 'index.html'))) add(X.pathOf(id, l), l === 'en' ? '0.9' : '0.8', ...files); }
/* ready speeches (tools/build_speeches.js) */
{ const X = require('./speeches'); for (const l of LANGS) for (const id of X.IDS) if (fs.existsSync(path.join(ROOT, X.pathOf(id, l), 'index.html'))) add(X.pathOf(id, l), l === 'en' ? '0.9' : '0.8', 'tools/speeches.js', 'tools/speech-strings.js', 'tools/speech-farewell-strings.js', 'tools/speech-sankranti-strings.js', 'tools/speech-sankranti-b.js', 'tools/speech-sankranti-c.js', 'tools/speech-saraswati-strings.js', 'tools/speech-shivaji-strings.js', 'tools/speech-shivratri-strings.js', 'tools/speech-holi-strings.js', 'speeches/files/'); }
/* the calendar (tools/build_calendar.js) */
{ const K = require('./calendar'), files = ['tools/calendar.js', K.DIR + 'files/']; for (const l of LANGS) if (fs.existsSync(path.join(ROOT, K.pathOf(l), 'index.html'))) add(K.pathOf(l), '0.9', ...files);
  const F = require('./festivals'); for (const l of LANGS) if (fs.existsSync(path.join(ROOT, F.pathOf(l), 'index.html'))) add(F.pathOf(l), '0.9', 'tools/festivals.js', 'tools/festivals/', 'tools/calendar.js'); }
/* the maths lessons (tools/build_maths.js) */
{ const X = require('./maths'); for (const l of LANGS) for (const s of ['', ...X.LESSONS.map(x => x.slug)]) if (fs.existsSync(path.join(ROOT, X.pathOf(s, l), 'index.html'))) add(X.pathOf(s, l), l === 'en' ? '0.9' : '0.8', 'tools/maths/', 'apps/vedic-maths/content.js', X.DIR + 'files/'); }
/* the apps that need no screen (tools/build_voice_apps.js) */
{ const X = require('./voice_apps'); for (const l of LANGS) if (fs.existsSync(path.join(ROOT, X.pathOf(l), 'index.html'))) add(X.pathOf(l), l === 'en' ? '0.9' : '0.8', 'tools/voice_apps/', 'ai/js/vapps/words/' + l + '.js'); }
/* the pages for one question (tools/build_entries.js) */
{ const X = require('./entries'); for (const l of LANGS) for (const p of [{ id: '', js: [] }, ...X.pagesOf(false)]) if (fs.existsSync(path.join(ROOT, X.pathOf(p.id, l), 'index.html'))) add(X.pathOf(p.id, l), l === 'en' ? '0.9' : '0.8', 'tools/entries/', 'shared/entries.js', 'shared/entries.css', ...p.js); }
/* free how-to guides, one static page per language (guides/index.html, guides/<slug>/, guides/<lang>/, guides/<lang>/<slug>/;
   built by guides/_build/build.js). Folders starting with _ and the img/ i18n/ assets are skipped. */
const guidesDir = path.join(ROOT, 'guides');
if (fs.existsSync(path.join(guidesDir, 'index.html'))) {
  const pages = [];
  (function walk(dir, rel, depth) {
    if (fs.existsSync(path.join(dir, 'index.html'))) pages.push(rel);
    if (depth >= 2) return;
    for (const f of fs.readdirSync(dir).sort()) {
      if (f.startsWith('_') || f.startsWith('.') || f === 'img' || f === 'i18n') continue;
      if (fs.statSync(path.join(dir, f)).isDirectory()) walk(path.join(dir, f), rel + f + '/', depth + 1);
    }
  })(guidesDir, 'guides/', 0);
  for (const rel of pages) add(rel, '0.7', rel + 'index.html');
}
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => `  <url><loc>${xmlEsc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.pri}</priority></url>`).join('\n') + '\n</urlset>\n';
writeIfChanged(path.join(ROOT, 'sitemap.xml'), sitemap);
console.log(`sitemap.xml: ${urls.length} urls` + (GIT ? '' : ' (no git history: file dates used)'));

/* ---------- library.html: the generated blocks ---------- */
const idx = path.join(ROOT, 'library.html');
try {
  let html = fs.readFileSync(idx, 'utf8');
  const nl = /\r\n/.test(html) ? '\r\n' : '\n';
  html = html.replace(/\r\n/g, '\n');
  const before = html;
  const block = (name, content, indent) => {
    const re = new RegExp('(<!-- build:' + name + '[^>]*-->)[\\s\\S]*?(<!-- \\/build:' + name + ' -->)');
    if (!re.test(html)) { console.log('library.html: no ' + name + ' markers, skipped'); return; }
    html = html.replace(re, (m0, a, b) => a + '\n' + indent + content + '\n' + indent + b);
  };
  const n = B.roundCount(apps.length), esc = B.esc;
  const title = B.hs('en', 'doc_title', { n }), desc = B.hs('en', 'doc_desc', { n }), img = SITE_URL + 'shared/img/og-everyone-en.png';
  const L = B.langLinks(''), self = Object.fromEntries(Object.entries(L.map).map(([l, u]) => [l, u + 'library.html']));      /* every language has the assistant as their home page (tools/build_ai.js); this page stays beside it, out of search results */
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${esc(title)}</title>`);
  block('home-head', [
    `<meta name="description" content="${esc(desc)}">`,
    `<link rel="canonical" href="${self.en}">`,
    `<script>window.EDU_LANG_URLS = ${B.json(self)};</script>`,
    '<meta property="og:type" content="website">', '<meta property="og:site_name" content="AI Pathshala">', `<meta property="og:url" content="${SITE_URL}">`,
    `<meta property="og:title" content="${esc(title)}">`, `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:image" content="${img}">`, '<meta property="og:image:type" content="image/png">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(title)}">`, '<meta property="og:locale" content="en_IN">',
    '<meta name="twitter:card" content="summary_large_image">', `<meta name="twitter:title" content="${esc(title)}">`, `<meta name="twitter:description" content="${esc(desc)}">`, `<meta name="twitter:image" content="${img}">`
  ].join('\n  '), '  ');
  block('home-nav', B.homeNav(apps, 'en', 'shared/img/hub3d/'), '      ');
  block('home-langs', `<p>${B.homeLangs()}</p>`, '      ');
  /* what shared/home.js needs before its search file arrives: how many tools there are and the ZIP / flyer links */
  block('home-data', `<script>window.EDU_TOOLS = ${apps.length}; window.EDU_CAT_HUB = ${B.json(HUB.CAT_HUB)}; window.EDU_SITE = ${B.json(press ? { zip, press } : { zip })};</script>`, '  ');
  /* English words for every element that carries data-i18n (text only), the heading and the numbers */
  html = html.replace(/(<([a-z][a-z0-9]*)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/gi, (m, open, tag, key, old, close) => { const v = B.hs('en', key, { n: apps.length }); return v ? open + esc(v) + close : m; });
  html = html.replace(/(<h1 id="home-title">)[\s\S]*?(<\/h1>)/, (m, a, b) => a + esc(B.hs('en', 'lib_title', { n: apps.length })) + b);
  html = html.replace(/(<b id="stat-tools">)[^<]*(<\/b>)/, (m, a, b) => a + apps.length + b);
  if (html !== before) { fs.writeFileSync(idx, html.replace(/\n/g, nl)); console.log(`library.html: generated blocks updated (${apps.length} apps, ${HUB.HUBS.length} topic pages)`); }
} catch (e) { console.log('library.html blocks skipped: ' + e.message); }
