/* The spoken answers (ai/js/facts.js) as the page loads them: English and one other language. const facts = await loadFacts('ta') */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { createFacts, fromWords } from '../../ai/js/facts.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), file = f => import(pathToFileURL(path.join(root, f)).href).then(m => m.default);
export async function factFile(l) { const own = l === 'en' || l === 'hi' ? {} : await file('ai/js/lang/' + l + '.js').then(fromWords); return { ...own, ...await file('ai/js/facts/' + l + '.js'), data: JSON.parse(fs.readFileSync(path.join(root, 'ai/data/facts-' + l + '.json'), 'utf8')) }; }
export async function loadFacts(...codes) { const langs = {}; for (const l of new Set(['en', ...codes])) langs[l] = await factFile(l); return createFacts(langs); }
