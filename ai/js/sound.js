/* Words by their sound. A phone's speech recogniser writes the same word in many ways (रिज्यूम, रेज्यूमे, रिज़्यूमे; कंप्रेस, कम्प्रेस), and people
   type as they speak. sound() gives such spellings one form, apart() says how far two forms are from each other, and ears() finds the known word
   that sounds like the one that was said. Nothing here knows a language: the Indian scripts share one plan (the same place in each script's
   table is the same sound), Urdu and Latin letters have a small table of their own. */

/* place in the script's table -> sound. Long and short vowels are one; the vowel that is not written is not there */
const PLAN = { 0x01: 'M', 0x02: 'M', 0x05: 'a', 0x06: 'a', 0x07: 'i', 0x08: 'i', 0x09: 'u', 0x0a: 'u', 0x0b: 'ri', 0x0d: 'e', 0x0e: 'e', 0x0f: 'e', 0x10: 'e', 0x11: 'o', 0x12: 'o', 0x13: 'o', 0x14: 'o',
  0x15: 'k', 0x16: 'K', 0x17: 'g', 0x18: 'G', 0x19: 'n', 0x1a: 'c', 0x1b: 'C', 0x1c: 'j', 0x1d: 'J', 0x1e: 'n', 0x1f: 'T', 0x20: 'H', 0x21: 'D', 0x22: 'X', 0x23: 'n', 0x24: 't', 0x25: 'W', 0x26: 'd', 0x27: 'Y', 0x28: 'n', 0x29: 'n',
  0x2a: 'p', 0x2b: 'f', 0x2c: 'b', 0x2d: 'B', 0x2e: 'm', 0x2f: 'y', 0x30: 'r', 0x31: 'r', 0x32: 'l', 0x33: 'l', 0x34: 'l', 0x35: 'v', 0x36: 's', 0x37: 's', 0x38: 's', 0x39: 'h',
  0x3e: 'a', 0x3f: 'i', 0x40: 'i', 0x41: 'u', 0x42: 'u', 0x43: 'ri', 0x45: 'e', 0x46: 'e', 0x47: 'e', 0x48: 'e', 0x49: 'o', 0x4a: 'o', 0x4b: 'o', 0x4c: 'o', 0x5c: 'D', 0x5d: 'X', 0x5f: 'y', 0x70: 'M' };
const URDU = Object.fromEntries('ا:a آ:a ع:a أ:a ب:b پ:p ت:t ط:t ٹ:T ث:s س:s ص:s ش:s ج:j چ:c ح:h ہ:h ه:h ھ:h خ:K د:d ڈ:D ذ:j ز:j ض:j ظ:j ژ:j ر:r ڑ:D غ:g ف:f ق:k ک:k گ:g ل:l م:m ن:n ں:M و:u ؤ:u ی:i ے:i ئ:i'.split(' ').map(x => x.split(':')));
const LATIN = [[/ph/g, 'f'], [/ck|q/g, 'k'], [/x/g, 'ks'], [/tch|chh|ch/g, 'Q'], [/sh/g, 's'], [/kh/g, 'K'], [/gh/g, 'G'], [/jh/g, 'J'], [/th/g, 'W'], [/dh/g, 'Y'], [/bh/g, 'B'], [/c(?=[eiy])/g, 's'], [/c/g, 'k'], [/Q/g, 'c'], [/z/g, 'j'], [/w/g, 'v'], [/aa/g, 'a'], [/ee|ie(?=[a-z])/g, 'i'], [/oo/g, 'u'], [/ai|ay|ei/g, 'e'], [/au|ou/g, 'o'], [/y$/g, 'i']];

export function sound(w) {
  let s = '';
  if (/^[a-z0-9']+$/.test(w)) { s = w.replace(/'/g, ''); LATIN.forEach(([a, b]) => { s = s.replace(a, b); }); }
  else for (const ch of w) { const c = ch.charCodeAt(0); s += c >= 0x900 && c < 0xd80 ? PLAN[c & 0x7f] || '' : c >= 0x600 && c < 0x700 ? URDU[ch] || '' : /[a-z0-9]/.test(ch) ? ch : ''; }
  return s.replace(/M$/, '').replace(/M/g, 'n').replace(/m(?=[pfbB])/g, 'n').replace(/(?<=[ie])y|y(?=[ie])/g, '').replace(/(.)\1+/g, '$1');
}
/* the bones of a word, for Hindi written in Latin letters: "hatana" is हटाना. No a, and t and d are one with their hard sisters */
export function bones(w) { return sound(w.replace(/^([a-z]{2,}[b-df-hj-np-tv-z])e$/, '$1')).replace(/a/g, '').replace(/T/g, 't').replace(/D/g, 'd').replace(/H/g, 'W').replace(/X/g, 'Y').replace(/n(?=[^iueo])/g, 'n').replace(/e/g, 'i').replace(/o/g, 'u').replace(/(.)\1+/g, '$1'); }

/* sounds that are often taken for each other */
const VOWEL = 'aiueo', NEAR = {}; 'kK gG cC jJ TH DX tW dY pf bB tT dD WH YX sC bv vB kg cj td TD pb iy uv sj rD rX nm fB lr'.split(' ').forEach(p => { NEAR[p] = NEAR[p[1] + p[0]] = .45; }); ['lr', 'pb', 'pf', 'td', 'TD', 'kg', 'cj'].forEach(p => { NEAR[p] = NEAR[p[1] + p[0]] = .7; }); ['ei', 'ou', 'ao', 'ae'].forEach(p => { NEAR[p] = NEAR[p[1] + p[0]] = .4; });
const drop = c => (VOWEL.includes(c) ? .5 : c === 'h' || c === 'n' || c === 'y' ? .6 : 1), swap = (a, b) => (a === b ? 0 : NEAR[a + b] || (VOWEL.includes(a) && VOWEL.includes(b) ? .9 : 1.2));
export function apart(a, b, most) {
  let p = [0]; for (let j = 0; j < b.length; j++) p.push(p[j] + drop(b[j]));
  for (let i = 0; i < a.length; i++) {
    const q = [p[0] + drop(a[i])]; let low = q[0];
    for (let j = 0; j < b.length; j++) { q.push(Math.min(p[j] + swap(a[i], b[j]), p[j + 1] + drop(a[i]), q[j] + drop(b[j]))); if (q[j + 1] < low) low = q[j + 1]; }
    if (low > most) return 99; p = q;
  }
  return p[b.length];
}
/* plain typing mistakes in Latin letters: one letter wrong, missing, too many or two in the wrong order; two in a long word */
function typo(a, b) {
  const most = a.length >= 9 ? 2 : 1; if (Math.abs(a.length - b.length) > most) return 99; let pp = null, p = Array.from({ length: b.length + 1 }, (x, i) => i);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), p[j] + 1, q[j - 1] + 1); if (pp && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) q[j] = Math.min(q[j], pp[j - 2] + 1); } pp = p; p = q; }
  return p[b.length] <= most ? p[b.length] : 99;
}

/* list: the words the assistant knows, the most useful first. hear(word) -> { w: the known word, off: 0 for the same sound } or null */
export function ears(list) {
  const same = new Map(), bare = new Map(), eng = new Map(), byLen = new Map(), latin = [], memo = new Map(), LAT = /^[a-z][a-z0-9]*$/;
  list.forEach(w => {
    if (w.length < 2) return; const k = sound(w); if (LAT.test(w)) { if (w.length > 2) { const b = bones(w); if (b.length > 3 && !eng.has(b)) eng.set(b, w); } if (w.length > 3) latin.push(w); return; }
    if (k.length > 2 && !same.has(k)) { same.set(k, w); if (k.length > 3) { const n = k.length; byLen.set(n, (byLen.get(n) || []).concat([[k, w]])); } } const b = bones(w); if (b.length > 2 && !bare.has(b)) bare.set(b, w);
  });
  const find = w => {
    if (LAT.test(w)) {
      if (w.length < 4) return null; const b = bones(w); if (b.length > 2 && bare.has(b)) return { w: bare.get(b), off: 0 };
      if (w.length < 5) return null; let best = null, off = 99; for (const x of latin) if (x[0] === w[0]) { const d = typo(w, x); if (d < off) { off = d; best = x; } } return best && off < 99 ? { w: best, off } : null;
    }
    const k = sound(w); if (same.has(k)) return { w: same.get(k), off: 0 }; const b = bones(w); if (eng.has(b)) return { w: eng.get(b), off: .1 };        /* an English word in Indian letters: काइट, पॉलिसी */
    if (k.length < 4) return null;
    const most = k.length < 5 ? .4 : k.length < 6 ? .5 : Math.min(1.7, k.length * .17); let best = null, off = 99;
    for (let n = k.length - 3; n <= k.length + 3; n++) for (const [x, y] of byLen.get(n) || []) { if (x[0] !== k[0] && swap(x[0], k[0]) > .5) continue; const d = apart(k, x, most); if (d <= most && d < off) { off = d; best = y; } }
    return best ? { w: best, off } : null;
  };
  const hear = w => { if (!memo.has(w)) memo.set(w, find(w)); return memo.get(w); };
  hear.same = k => same.get(k); return hear;
}
