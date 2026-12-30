#!/usr/bin/env node
/* Publishes the world version at its own address (toolsforeveryone.ai). Only on the owner's PC, and only after the owner said so.
 *   node tools/publish_world_site.js "message" [--dry-run]
 * It builds the site, checks the files, and puts them into the site's own repository (_world_site/ is a git folder of its own; REPO below). Uploads go in parts of at most about 8 MB: larger ones broke off
 * (HTTP 408). Never forces anything: when the other side has something newer, it stops. */
'use strict';
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '..'), OUT = path.join(R, '_world_site'), REPO = process.env.WORLD_REPO || 'https://github.com/indiazenaitech-ops/tools-for-everyone.git', MAX = 8e6;
const DRY = process.argv.includes('--dry-run'), msg = process.argv.slice(2).find(a => !a.startsWith('--')) || 'Update'; const node = (...a) => execFileSync(process.execPath, a, { cwd: R, stdio: 'inherit' }), git = (...a) => execFileSync('git', a, { cwd: OUT, encoding: 'utf8', maxBuffer: 1e8 });
node('tools/build_world_site.js'); node('tools/tests/_world_site.check.js', '--part', 'disk');
if (!fs.existsSync(path.join(OUT, '.git'))) { git('init', '-q', '-b', 'main'); git('remote', 'add', 'origin', REPO); git('config', 'core.autocrlf', 'false'); }
/* the same author as in the main repository */
for (const k of ['user.name', 'user.email']) git('config', k, execFileSync('git', ['log', '-1', '--format=' + (k === 'user.name' ? '%an' : '%ae')], { cwd: R, encoding: 'utf8' }).trim());
if (!DRY) { git('fetch', '-q', 'origin'); let there = ''; try { there = git('rev-parse', '-q', '--verify', 'origin/main').trim(); } catch (e) { } if (there) { try { git('merge-base', '--is-ancestor', 'origin/main', 'HEAD'); } catch (e) { console.error('The repository online has something this folder does not have. Look at it first.'); process.exit(1); } } }
const changed = git('status', '--porcelain', '-uall', '-z').split('\0').filter(Boolean).map(l => l.slice(3)); if (!changed.length) console.log('nothing new');
/* pages last: a page must not be online before its files */
const size = f => { try { return fs.statSync(path.join(OUT, f)).size; } catch (e) { return 0; } }, order = f => /^index\.html$|sitemap|robots|CNAME/.test(f) ? 2 : f.endsWith('.html') ? 1 : 0; changed.sort((a, b) => order(a) - order(b) || (a < b ? -1 : 1));
const parts = []; let cur = [], sum = 0; for (const f of changed) { if (cur.length && sum + size(f) > MAX) { parts.push(cur); cur = []; sum = 0; } cur.push(f); sum += size(f); } if (cur.length) parts.push(cur);
parts.forEach((p, i) => { console.log(`part ${i + 1} of ${parts.length}: ${p.length} files, ${(p.reduce((t, f) => t + size(f), 0) / 1e6).toFixed(1)} MB`); if (DRY) return;
  for (let k = 0; k < p.length; k += 150) git('add', '-A', '--', ...p.slice(k, k + 150)); git('commit', '-q', '-m', msg + (parts.length > 1 ? ` (${i + 1} of ${parts.length})` : '') + '\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>'); git('push', '-q', 'origin', 'HEAD:main'); });
if (!DRY && !parts.length) git('push', '-q', 'origin', 'HEAD:main');
console.log(DRY ? 'dry run: nothing was uploaded' : 'uploaded; live in a few minutes. Then: node tools/tests/_world_site.check.js --live');
