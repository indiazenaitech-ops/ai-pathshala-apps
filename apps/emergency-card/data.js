/* Emergency Card & Helplines: the helpline list and the pure rules (no page here), used by app.js and by the test. */
(function (root) {
  'use strict';
  /* Every number was seen on a page of the Government of India on this day (tools/tests/emergency-card.test.js keeps the list):
     112 181 1098: ncw.gov.in/other-useful-helplines, depwd.gov.in · 100 101 102: incredibleindia.gov.in/en/emergency · 108 102: nhm.gov.in (referral transport)
     1930: cybercrime.gov.in, i4c.mha.gov.in · 14567 (8 am to 8 pm): dosje.gov.in/schemes-and-services/elderline · 14446: nashamukt.dosje.gov.in/helpline
     14416: telemanas.mohfw.gov.in · 1033: newsonair.gov.in · 139: depwd.gov.in · 1906: pmuy.gov.in · 1554: indiancoastguard.gov.in, mumbaicity.gov.in */
  const CHECKED = '2026-12-26';
  const LINES = ['112', '108', '102', '100', '101', '181', '1098', '14567', '1930', '14416', '14446', '1033', '139', '1906', '1554'];
  const BLOOD = ['A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−'];
  const MAX = { name: 50, n: 50, p: 20, alg: 120, ill: 120, med: 200, doc: 100, lng: 40, addr: 120, note: 120, school: 60, fetch: 100, key: 80 };
  const W = root.EC_WORLD || null, EXTRA = W ? { school: 'child', fetch: 'child', key: 'older' } : {};      /* outside India (world.js): three kinds of card, and lines that only one kind has */
  const FREE = ['alg', 'ill', 'med', 'doc', 'lng', 'addr', 'note'].concat(Object.keys(EXTRA)), PEOPLE = 3, CARDS = 100, uses = (c, k) => !EXTRA[k] || EXTRA[k] === c.kind;

  const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const str = (v, max) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').slice(0, max);
  /* the digits of any Indian script (and Urdu) as 0 to 9 */
  const plain = (s) => String(s).replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f\u09e6-\u09ef\u0a66-\u0a6f\u0ae6-\u0aef\u0b66-\u0b6f\u0be6-\u0bef\u0c66-\u0c6f\u0ce6-\u0cef\u0d66-\u0d6f]/g,
    (c) => { const n = c.charCodeAt(0); return String(n < 0x700 ? n & 15 : (n - 0x66) & 15); });
  const digits = (s) => plain(s).replace(/\D/g, '');
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function dobOk(s) { if (!/^\d{4}-\d\d-\d\d$/.test(s || '')) return false; const d = new Date(s + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === s && s >= '1900-01-01' && s <= iso(new Date()); }

  function blank() { const c = { id: uid(), name: '', blood: '', dob: '', age: '', year: 0, who: [{ n: '', p: '' }], alg: '', ill: '', med: '', doc: '', lng: '', addr: '', note: '' }; return W ? Object.assign(c, { kind: W.kinds[0], school: '', fetch: '', key: '' }) : c; }
  function cleanCard(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
    const c = blank(); if (typeof x.id === 'string' && /^[\w-]{1,40}$/.test(x.id)) c.id = x.id;
    c.name = str(x.name, MAX.name); c.blood = BLOOD.includes(x.blood) ? x.blood : ''; c.dob = dobOk(x.dob) ? x.dob : '';
    const a = digits(str(x.age, 3)); c.age = !c.dob && a !== '' && +a <= 120 ? String(+a) : ''; c.year = c.age === '' ? 0 : x.year > 2000 && x.year < 2200 ? Math.floor(x.year) : new Date().getFullYear();
    const w = (Array.isArray(x.who) ? x.who : []).filter((q) => q && typeof q === 'object').slice(0, PEOPLE).map((q) => ({ n: str(q.n, MAX.n), p: str(q.p, MAX.p) })); if (w.length) c.who = w;
    FREE.forEach((k) => { c[k] = str(x[k], MAX[k]); }); if (W && W.kinds.includes(x.kind)) c.kind = x.kind;
    return c;
  }
  function clean(x) {
    const seen = {}, cards = (x && Array.isArray(x.cards) ? x.cards : []).slice(0, CARDS).map(cleanCard).filter((c) => { if (!c) return false; if (seen[c.id]) c.id = uid(); seen[c.id] = 1; return true; });
    if (!cards.length) cards.push(blank());
    return { cards, cur: cards.some((c) => c.id === (x && x.cur)) ? x.cur : cards[0].id };
  }
  const isEmpty = (c) => !c.name.trim() && !c.blood && !c.dob && !c.age && c.who.every((w) => !w.n.trim() && !w.p.trim()) && FREE.every((k) => !c[k].trim());
  const callers = (c) => c.who.filter((w) => digits(w.p).length >= 3).map((w) => ({ n: w.n.trim(), p: plain(w.p).trim() }));
  const ready = (c) => !!c.name.trim() && callers(c).length > 0;
  /* a phone number in India has 10 digits, 11 with a 0 in front, 12 with 91: anything else is worth a second look (0 = nothing to say) */
  const odd = (p) => { const n = digits(p).length; return n && (W ? n < 7 || n > 15 : n < 10 || n > 13) ? n : 0; };
  /* 12 digits that are no phone number (Aadhaar), or 13 to 19 (bank card, account) */
  function secret(s, tel) {
    if (W) return W.secret(plain(s), tel);
    return (plain(s).match(/\+?\d(?:[ -]?\d){11,}/g) || []).some((m) => { const d = m.replace(/\D/g, ''); return m[0] !== '+' && d.slice(0, 2) !== '00' && d.length <= 19 && !(d.length === 12 && /^91[6-9]/.test(d)); });
  }
  const secretIn = (c) => ['name'].concat(FREE).some((k) => uses(c, k) && secret(c[k])) || c.who.some((w) => secret(w.n) || secret(w.p, true));

  /* take the family's numbers, doctor, language and address over from another card. What is already on this card stays; the same number does not come
     twice (0 or +91 in front makes no difference); the card's own person is not on their own list. */
  function borrow(to, from) {
    const first = (s) => s.trim().toLowerCase().split(/[\s,(]+/)[0], me = first(to.name), tail = (p) => digits(p).slice(W ? -8 : -10);
    const own = to.who.filter((w) => w.n.trim() || w.p.trim()), who = own.concat(callers(from).filter((w) => (!me || first(w.n) !== me) && !own.some((o) => tail(o.p) === tail(w.p)))).slice(0, PEOPLE);
    const c = JSON.parse(JSON.stringify(to)); if (who.length) c.who = who.map((w) => ({ n: w.n, p: w.p }));
    ['doc', 'lng', 'addr'].concat(W && c.kind === 'child' && from.kind === 'child' ? ['school', 'fetch'] : []).forEach((k) => { if (!c[k].trim()) c[k] = from[k]; });
    return c;
  }

  /* the card as lines [kind, label, value]; T gives the words, nice(date) the date */
  function age(c, T, nice) { return c.dob ? [T('dob'), nice(c.dob)] : c.age !== '' ? [T('tab_age'), c.age + ' (' + c.year + ')'] : null; }
  function facts(c, T, skip) { return [['alg', 'alg'], ['ill', 'ill'], ['med', 'med']].concat(Object.keys(EXTRA).map((k) => [k, k]), [['doc', 'doc'], ['lng', 'lng'], ['addr', 'addr'], ['note', '']]).filter((f) => uses(c, f[0]) && (c[f[0]] || '').trim() && !(skip || []).includes(f[0])).map((f) => [f[0], f[1] && T(f[1]), c[f[0]].trim().replace(/\s*\n\s*/g, ', ')]); }
  function text(c, T, nice, brief) {
    const a = age(c, T, nice), out = (brief ? [] : [T('title_c')]).concat(T('name') + ': ' + c.name.trim());
    if (c.blood) out.push(T('f_blood') + ': ' + c.blood); if (a) out.push(a.join(': '));
    out.push(T('call_c') + ':'); callers(c).forEach((w) => out.push((w.n ? w.n + ': ' : '') + w.p));
    facts(c, T).forEach((f) => out.push((f[1] ? f[1] + ': ' : '') + f[2])); const end = T(W ? 'c_msg' : 'c112'); if (!brief && end) out.push(end);
    return out.map((l) => ltr(l, RTL.test(T('name')))).join('\n');
  }

  /* in a line with Urdu letters "98765 43210", "500 mg 1-0-0" and "B+" would be shown in the wrong order: marks that nobody sees keep them as written */
  const RTL = /[\u0590-\u08ff]/, ltr = (s, always) => (always || RTL.test(s) ? s.replace(W ? /\(?\+?[A-Za-z0-9](?:[A-Za-z0-9 \u00a0.,/()+−-]*[A-Za-z0-9)+−])?/g : /\+?[A-Za-z0-9](?:[A-Za-z0-9 \u00a0.,/()+−-]*[A-Za-z0-9)+−])?/g, '\u2066$&\u2069') : s);      /* (202) 555-0123 abroad */
  /* a phone number and "500 mg" stay on one line */
  const knot = (s) => s.replace(/(\d) (?=\d|(?:mg|ml|mcg|g|kg)\b)/gi, '$1\u00a0'), glue = (s) => ltr(knot(s));

  /* QR code: on the card at most 40 mm wide. Large squares matter more to a cheap phone than spare ones for repair (tried with two readers on a drawn, blurred
     300 dpi print): level M only while its squares stay at 0.46 mm, else level L down to 0.42 mm; smaller than that counts as "too long". */
  const QR = { max: 40, min: 22, quiet: 2, cell: { M: 0.46, L: 0.42 } };
  function qr(texts, gen) {
    for (const s of texts) for (const e of ['M', 'L']) {
      const q = gen.encode(s, e, {}); if (!q.ok) continue; const n = q.size + 2 * QR.quiet; if (n * QR.cell[e] > QR.max) continue;
      return { q, text: s, mm: Math.max(QR.min, Math.min(QR.max, n * 0.5)) };
    }
    return null;
  }
  root.ECARD = { EXTRA, uses, CHECKED, LINES, BLOOD, MAX, FREE, PEOPLE, CARDS, QR, iso, plain, digits, dobOk, blank, clean, isEmpty, callers, ready, odd, secret, secretIn, borrow, age, facts, text, knot, glue, ltr, qr };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.ECARD;
