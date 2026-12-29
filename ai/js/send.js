/* The only two places from which words may leave the device, and only after the person has just said yes to exactly that (talk.js asks aloud, `consent` in facts.js decides):
   save(words, lang)          keeps a question nobody could answer for the makers of the site: words and language, no voice, no name, no account. Firestore `asks`, create only (firebase/firestore.rules)
   ask(words, lang, guesses)  asks the AI helper (helper/worker.js): resolves to { answer, known }
   Loaded by talk.js after the yes, not before. Check: tools/tests/_ai_only.check.js */
const T = window.AIP_SEND || {};                  /* a test's own addresses */
export const SAVE = 'save' in T ? T.save : true;         /* the rule for `asks` is published in Firebase since 29 December 2026 */
export const HELPER = 'helper' in T ? T.helper : '';     /* address of the helper; empty = off */

/* what a person might not have meant to send: numbers of five digits and more (phone, Aadhaar, account, PIN code), mail addresses, web addresses */
export const clean = t => String(t || '').normalize('NFC').replace(/\S+@\S+/g, ' ').replace(/(https?:\/\/|www\.)\S+/gi, ' ').replace(/\p{Nd}[\p{Nd}\s-]{3,}\p{Nd}/gu, m => m.replace(/[^\p{Nd}]/gu, '').length > 4 ? ' ' : m).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
const late = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('late')), ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });
const post = (url, body, ms) => late(fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', referrerPolicy: 'strict-origin', cache: 'no-store', body: JSON.stringify(body) }).then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }), ms);
const config = () => window.EDU_FIREBASE ? Promise.resolve(window.EDU_FIREBASE) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../../shared/firebase-config.js', import.meta.url).href; s.onload = () => window.EDU_FIREBASE ? ok(window.EDU_FIREBASE) : no(new Error('config')); s.onerror = no; document.head.append(s); });

export async function save(words, lang) {
  const q = clean(words); if (!SAVE || q.length < 2) throw new Error('off'); const c = await config(), id = [...crypto.getRandomValues(new Uint8Array(20))].map(x => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join(''), db = 'projects/' + c.projectId + '/databases/(default)/documents';
  await post((T.firestore || 'https://firestore.googleapis.com') + '/v1/' + db + ':commit?key=' + encodeURIComponent(c.apiKey), { writes: [{ update: { name: db + '/asks/' + id, fields: { q: { stringValue: q }, lang: { stringValue: lang } } }, updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }] }, 12000);
}
export async function ask(words, lang, guesses = []) {
  const q = clean(words); if (!HELPER || q.length < 2) throw new Error('off');
  const r = await post(HELPER, { q, lang, also: guesses.map(clean).filter(x => x && x !== q).slice(0, 4) }, 25000); if (!r || typeof r.answer !== 'string' || !r.answer.trim()) throw new Error('empty'); return { answer: r.answer.trim().slice(0, 700), known: r.known !== false };
}
