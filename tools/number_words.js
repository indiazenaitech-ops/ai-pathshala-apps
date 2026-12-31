#!/usr/bin/env node
/* Amounts in words: one source for every tool that writes them (invoices, receipts, salary slips, certificates ...).
 *   node tools/number_words.js           writes tools/number-words/core.js into apps/<slug>/words.js of the tools below (each tool keeps its own file, so it also works offline and by itself)
 *   node tools/number_words.js --check   writes nothing; exit 1 when a copy differs or a known amount comes out wrong
 * build_all.js runs it first. In every copy: say(n, lang) = words for 0 .. 999 crore; before(words, lang) = the same words in front of a noun ("one paisa", not "the number one"). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '..'), CHECK = process.argv.includes('--check');
const CORE = fs.readFileSync(path.join(__dirname, 'number-words/core.js'), 'utf8').replace(/\r\n/g, '\n').replace(/^\/\*[\s\S]*?\*\/\n/, '');
const TOOLS = { 'cash-counter': 'CASH_WORDS', 'fee-receipt-maker': 'FEE_WORDS', 'gst-invoice-maker': 'GST_WORDS', 'hr-letter-maker': 'HR_WORDS', 'invoice-maker': 'GST_WORDS', 'number-to-words': 'NTW_WORDS',
  'quotation-maker': 'GST_WORDS', 'rent-receipt-maker': 'RENT_WORDS', 'salary-slip-maker': 'SLIP_WORDS', 'bonafide-certificate-maker': 'BCM_WORDS' };
/* what one tool has besides the common part */
const EXTRA = { 'bonafide-certificate-maker': 'number-words/bonafide.js' };
function file(slug, name) {
  const x = EXTRA[slug] ? fs.readFileSync(path.join(__dirname, EXTRA[slug]), 'utf8').replace(/\r\n/g, '\n').replace(/^\/\*[\s\S]*?\*\/\n/, '') : '', more = x ? ', day: day, year: year' : '';
  return `/* Amounts in words, 12 languages. Written by tools/number_words.js from tools/number-words/: change a word there, never here.
 *   ${name}.say(n, lang)         words for a whole number 0 .. 99,99,99,99,999 (999 crore)
 *   ${name}.before(words, lang)  the same words in front of a noun
${x ? ` *   ${name}.day(d, lang), ${name}.year(y, lang)   the day and the year of a date in words\n` : ''} * The sentence around the amount comes from the tool's own texts, so every language puts the currency where it belongs. */
(function (root) {
${CORE.trimEnd()}
${x ? '\n' + x.trimEnd() + '\n' : ''}
  root.${name} = { say: say, before: before${more}, langs: ['en'].concat(Object.keys(N)) };
})(typeof window !== 'undefined' ? window : this);
`;
}
/* amounts whose words were wrong once, or are easy to get wrong: they stay right in every copy */
const KNOWN = [[21000, 'te', 'ఇరవై ఒక్క వేలు'], [2100000, 'te', 'ఇరవై ఒక్క లక్షలు'], [1000, 'te', 'వెయ్యి'], [21, 'te', 'ఇరవై ఒకటి'], [210000000, 'ta', 'இருபத்தோரு கோடி'], [10000000, 'ta', 'ஒரு கோடி'], [88, 'gu', 'ઇઠ્યાસી'], [0, 'or', 'ଶୂନ୍ୟ'],
  [123456, 'en', 'One Lakh Twenty Three Thousand Four Hundred Fifty Six'], [100001, 'hi', 'एक लाख एक'], [9999999999, 'en', 'Nine Hundred Ninety Nine Crore Ninety Nine Lakh Ninety Nine Thousand Nine Hundred Ninety Nine']];
let wrong = 0, wrote = 0, n = 0;
for (const [slug, name] of Object.entries(TOOLS)) {
  const f = path.join(ROOT, 'apps', slug, 'words.js'); if (!fs.existsSync(path.join(ROOT, 'apps', slug, 'index.html'))) continue; n++;
  const want = file(slug, name), have = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') : '';
  if (have !== want) { if (CHECK) { wrong++; console.log(`WRONG ${slug}: its words.js differs from tools/number-words/ (run node tools/number_words.js)`); } else { fs.writeFileSync(f, want); wrote++; } }
  const w = {}; w.window = w; vm.createContext(w); vm.runInContext(want, w); const W = w[name];
  for (const [x, l, s] of KNOWN) if (W.say(x, l) !== s) { wrong++; console.log(`WRONG ${slug} ${l} ${x}: ${W.say(x, l)} instead of ${s}`); }
  for (const l of W.langs) { const seen = new Set(); for (let i = 0; i < 100; i++) seen.add(W.say(i, l)); if (seen.size !== 100) { wrong++; console.log(`WRONG ${slug} ${l}: only ${seen.size} different words for 0 to 99`); } }
  if (W.before(W.say(1, 'te'), 'te') !== 'ఒక' || W.before(W.say(1, 'ta'), 'ta') !== 'ஒரு' || W.before(W.say(1, 'ml'), 'ml') !== 'ഒരു' || W.before(W.say(31, 'te'), 'te') !== 'ముప్పై ఒక్క') { wrong++; console.log(`WRONG ${slug}: the forms in front of a noun`); }
}
console.log(`${wrong ? 'FAILED: ' + wrong + ' wrong' : 'OK'}: amounts in words in ${n} tools${CHECK ? '' : ', ' + wrote + ' written'}`);
process.exit(wrong ? 1 : 0);
