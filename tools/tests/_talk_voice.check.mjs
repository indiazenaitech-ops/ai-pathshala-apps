/* node tools/tests/_talk_voice.check.mjs [codes] [--show] : the recorded voice of the talk-only screen (ai/voice/talk/), from disk, 12 languages:
   every fixed sentence and helpline is one whole recording, the files are there and fit their times, and real answers to the questions in facts-questions/ can be joined (the share must not fall).
   A sentence changed in ai/js/facts/<code>.js? Then it is said by the device's own voice until it is recorded again: tools/talk-lines.mjs, tools/talk-record.py */
import fs from 'node:fs'; import path from 'node:path';
import { speakable, cover, readList, SIGNS } from '../../ai/js/clips.js'; import { ALL, root, sayer, fixed, trial } from '../talk-lines.mjs';
const pick = process.argv.slice(2).filter(a => ALL.includes(a)), show = process.argv.includes('--show'), LEAST = .97; let failed = 0, files = 0, bytes = 0;
for (const l of pick.length ? pick : ALL) {
  const bad = [], no = m => bad.push(m), dir = path.join(root, 'ai/voice/talk'), f = path.join(dir, l + '.json'); if (!fs.existsSync(f)) { console.log('FAIL ' + l + ': no recordings'); failed++; continue; }
  const data = JSON.parse(fs.readFileSync(f, 'utf8')), w = await sayer(l), I = readList(data, l, w), on = new Set(fs.readdirSync(path.join(dir, l)));
  if (SIGNS[l].some(x => !x)) no('SIGNS'); if (new Set(data.list.map(r => r[0])).size !== data.list.length) no('two recordings with the same file');
  data.list.forEach(([name, text, t], k) => { const W = I.list[k].words, s = path.join(dir, l, name + '.mp3'); if (!on.delete(name + '.mp3')) return no('no file for: ' + text); const size = fs.statSync(s).size; files++; bytes += size;
    if (t.length !== 2 * W.length) no(`${t.length / 2} times for ${W.length} words: ${text}`); if (t.some((x, i) => !Number.isInteger(x) || (i && x < t[i - 1])) || t[0] < -250) no('times out of order: ' + text); const sec = size * 8 / 40000; if (t[t.length - 1] / 1000 > sec || t[t.length - 1] / 1000 < sec - .7) no(`${name}: the last word ends at ${t[t.length - 1]} ms of ${sec.toFixed(2)} s: ${text}`);
    const pace = text.length / (t[t.length - 1] / 1000); if (pace < 4 || pace > 32) no(`${name}: ${pace.toFixed(1)} letters a second: ${text}`); });
  if (on.size) no('files nobody uses: ' + [...on].slice(0, 5).join(' '));
  for (const [k, t] of await fixed(l)) { const s = speakable(t, l, w), c = s && cover(s.words, I); if (!c || c.length !== 1) { no(`${k} is not recorded as a whole: ${t}`); continue; }
    /* a helpline: every digit is really spoken (the voice once left out "zero zero") */
    if (/^h\d+$/.test(k)) { const T = I.list[c[0].r].t, ds = new Set([...'0123456789'].map(d => w.say(+d, l).toLowerCase())); s.words.forEach((x, i) => { const ms = T[2 * i + 1] - T[2 * i]; if (ds.has(x.w) && ms < 100) no(`${k}: "${x.w}" lasts only ${ms} ms, listen to it: ${t}`); }); } }
  /* sums */
  for (const t of ['500 + 1,500 = 2,000', '96 ÷ 4 = 24', '20 - 25 = -5', '3,200 - 1,850 = 1,350', '12 × 15 = 180']) { const s = speakable(t, l, w); if (!s || !cover(s.words, I)) no('a sum cannot be joined: ' + t); }
  const r = await trial(l, I.list, show); if (r.ok / r.n < LEAST) no(`only ${r.ok} of ${r.n} real answers can be joined`);
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${l}: ${data.list.length} recordings, ${r.ok} of ${r.n} real answers, ${r.words.toFixed(1)} words from ${(r.joins + 1).toFixed(1)} pieces`); bad.slice(0, 12).forEach(b => console.log('     ' + b)); failed += bad.length;
}
console.log((failed ? failed + ' PROBLEMS' : 'all right') + `: ${files} files, ${(bytes / 1e6).toFixed(1)} MB`); process.exit(failed ? 1 : 0);
