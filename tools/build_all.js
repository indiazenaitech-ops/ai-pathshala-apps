#!/usr/bin/env node
/* Rebuild everything that is generated, in the right order:
 *   node tools/build_all.js            catalog -> topic pages -> share tags and related links -> language pages -> AI assistant page -> sitemap
 *   node tools/build_all.js --check    the same, then the string-table check and the search-engine audit (exit 1 on errors)
 * Run it after adding or changing an app, a hub (tools/hubs.js) or any string table, then commit apps/, free/, catalog/
 * and the 11 language folders too. It does not publish anything: see tools/publish.sh for that. */
'use strict';
const cp = require('child_process'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const CHECK = process.argv.includes('--check');
const steps = [
  ['number_words.js'],                  /* apps/<slug>/words.js: amounts in words, from tools/number-words/ */
  ['build_catalog.js'],                 /* catalog.js, catalog/<lang>.js, APPS.md, index.html blocks */
  ['build_hubs.js'],                    /* free/<id>/ and <lang>/free/<id>/ */
  ['build_learn.js'],                   /* learn/<language>/ and <lang>/learn/<language>/ (their PDFs: learn_pdf.js, only after a change) */
  ['build_charts.js'],                  /* charts/<id>/ and <lang>/charts/<id>/ (their PDFs: charts_pdf.js, only after a change) */
  ['build_forms.js'],                   /* forms/<id>/ and <lang>/forms/<id>/ (their files: forms_pdf.js, only after a change) */
  ['build_letters.js'],                 /* letters/<id>/ and <lang>/letters/<id>/ (their files: letters_pdf.js, only after a change) */
  ['build_speeches.js'],                /* speeches/<id>/ (their files: letters_pdf.js --set speeches) */
  ['build_calendar.js'], ['build_festivals.js'],                /* calendar-2027/ and <lang>/calendar-2027/ (their files: calendar_pdf.js, only after a change) */
  ['build_maths.js'],                   /* vedic-maths/ and vedic-maths/<lesson>/, shared/maths.js (their PDFs: maths_pdf.js, only after a change) */
  ['build_voice_apps.js'],              /* voice-apps/ and <lang>/voice-apps/: the apps that need no screen */
  ['build_entries.js'],                 /* quick/<id>/ and <lang>/quick/<id>/: pages for one question each (tools/entries/) */
  ['build_world.js'],                   /* world/ (the world version: English, choice of country), shared/region.js, shared/world.js */
  ['inject_og.js', '--write'],          /* title, share tags, JSON-LD and "more tools" links in every app page */
  ['build_lang_pages.js'],              /* <lang>/library.html, apps and site pages */
  ['build_ai.js'],                      /* the home page in 12 languages, ai/ and hi/ai/ */
  ['build_catalog.js'],                 /* once more: the sitemap lists the pages made above */
  ['build_world_site.js']               /* _world_site/ (not in this repository): the whole second site, toolsforeveryone.ai; published by publish_world_site.js */
];
if (CHECK) steps.push(['build_hubs.js', '--check'], ['seo_audit.js', '--strict']);
for (const [file, ...args] of steps) {
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, file), ...args], { cwd: ROOT, encoding: 'utf8' });
  const out = (r.stdout || '').trim().split(/\r?\n/);
  /* inject_og prints one line per app: keep its summary only */
  console.log(`[${file}${args.length ? ' ' + args.join(' ') : ''}] ` + (file === 'inject_og.js' ? out[out.length - 1] : out.join('\n  ')));
  if (r.status !== 0) { console.error((r.stderr || '').trim()); process.exit(r.status || 1); }
}
