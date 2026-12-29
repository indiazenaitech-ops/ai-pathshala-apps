/* The apps without a screen (ai/js/vapps.js) outside a browser, for _vapps.check.mjs and for trying a sentence by hand:
     node tools/tests/_vapps_load.mjs hi "नोट्स" "कल दूध लाना है" "पढ़ो" "सेव करो"          (each argument is one touch and what is said; "a|b": the recogniser's guesses)
   What is kept, saved, dialled or played is collected instead of going to a device. */
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
const ROOT = new URL('../../', import.meta.url), store = {};
export const kept = store, saved = [], dialled = [], put = [];
const el = () => ({ click() { saved.push({ name: this.download, blob: globalThis.__blob }); }, remove() { }, style: {} });
globalThis.window = Object.assign(globalThis.window || {}, { AIP_DIAL: u => dialled.push(u) });
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
globalThis.document = { createElement: el, body: { append() { } }, hidden: false, addEventListener() { }, removeEventListener() { }, querySelector: () => null };
globalThis.location = { href: '' }; URL.createObjectURL = b => { globalThis.__blob = b; return 'blob:x'; }; URL.revokeObjectURL = () => { };
if (!globalThis.navigator) globalThis.navigator = { userAgent: 'node' };
const read = f => JSON.parse(readFileSync(new URL(f, ROOT), 'utf8'));
export async function open(lang) {
  const [{ createApps }, { createFacts, fromWords }, { STR, addLang }] = await Promise.all([import('../../ai/js/vapps.js'), import('../../ai/js/facts.js'), import('../../ai/js/strings.js')]); if (!STR[lang]) await addLang(lang);
  const langs = {}; for (const l of [...new Set([lang, 'en'])]) langs[l] = Object.assign(fromWords(STR[l]), (await import('../../ai/js/facts/' + l + '.js')).default, { data: read('ai/data/facts-' + l + '.json') });
  const facts = createFacts(langs), prefs = {}, apps = createApps({ lang: () => lang, facts: async () => facts, data: async l => read('ai/data/apps-' + l + '.json'), keep: { get: (k, d) => prefs[k] || d, set: (k, v) => { prefs[k] = v; } }, voice: {}, put: r => put.push(r), show() { }, mute() { }, tone() { }, blocked: () => 'blocked' });
  if (!await apps.load()) throw new Error(lang + ': the apps did not load');
  /* what talk.js does with one utterance */
  const say = t => { const [a, ...more] = t.split('|'); const r = apps.on ? apps.hear(a, more) : apps.start(a, more); return r || { say: '(not for an app)' }; };
  return { apps, facts, say, prefs };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , lang, ...lines] = process.argv, { say } = await open(lang), extra = r => (r.sound ? '  [sound ' + r.sound.size + ']' : '') + (r.cmd ? '  [' + r.cmd + ']' : '');
  for (const l of lines) { const n = saved.length, r = say(l); console.log('> ' + l + '\n  ' + (r.say || '') + (r.aloud ? '\n  (' + r.aloud + ')' : '') + extra(r)); for (const f of saved.slice(n)) console.log('  FILE ' + f.name + ' ' + f.blob.size + ' bytes' + (/docx|wav/.test(f.name) ? '' : '\n' + (await f.blob.text()).replace(/^/gm, '    | '))); if (dialled.length) console.log('  DIAL', dialled.join()); }
  process.exit(0);        /* a saved file is held for two minutes */
}
