/* Eight apps for every day that need no screen: notes, shopping list, money diary, phone book, reminder, letter, voice recorder, timer. How an app is made: ../vapps.js.
   Check: node tools/tests/_vapps.check.mjs */
import { SITE } from '../own.js';

/* what is kept on the device, with the way back: undo gives what was changed, or null */
function shelf(h) {
  let v = h.get([]), past = []; if (!Array.isArray(v)) v = [];
  return { get v() { return v; }, put(next, what) { past.push([v, what]); if (past.length > 40) past.shift(); h.set(v = next); }, undo(last) { const p = past.pop(); if (p) { h.set(v = p[0]); return p[1]; } if (!last || !v.length) return null; const w = last(v[v.length - 1]); h.set(v = v.slice(0, -1)); return w; } };
}
const back = (h, d, last) => { const w = d.undo(last); return w === null ? h.t('noundo') : h.t('undone', { t: w }); };
const wipe = (h, d) => { if (!d.v.length) return h.t('empty'); h.ask(() => { d.put([], h.name); return h.t('cleared'); }, () => h.t('kept'), true); return h.t('clear_ask'); };
/* "to Ramesh" is one word in many languages (রমেশকে, ரமேஷுக்கு): the name with an ending */
const ending = (h, name, t) => h.plain(t).split(' ').some(w => h.plain(name).split(' ').some(n => h.kin(n, w)));
const best = (h, list, t) => { const p = h.plain(t); return !p ? null : list.find(x => h.plain(x.t) === p) || list.find(x => h.alike(x.t, t)) || list.find(x => h.plain(x.t).split(' ').some(w => w.length > 1 && h.alike(w, t))) || list.find(x => ending(h, x.t, t)) || null; };

/* ---------- notes: everything that is no command is written down ---------- */
function notes(h) {
  const d = shelf(h), T = h.t, name = x => x.t, add = t => { t = h.end(h.big(t)); d.put([...d.v, { t, at: Date.now() }], t); return T('wrote', { t }); };
  return {
    free: true, start(text) { const t = h.after(text); return t ? add(t) : d.v.length ? T('lines', { n: d.v.length }) : ''; }, hear: add, read: () => d.v.length ? d.v.map(name).join(' ') : T('empty'), undo: () => back(h, d, name), clear: () => wipe(h, d),
    doc: () => d.v.length ? { name: h.name, file: h.files.txt(h.name, d.v.map(name)) } : null
  };
}

/* ---------- shopping list ---------- */
function list(h) {
  const d = shelf(h), T = h.t, name = x => x.t, all = a => a.map(name).join(', ');
  return {
    free: true, start: () => d.v.length ? T('things', { n: d.v.length }) : '',
    hear(t) {
      const off = h.cut(t, 'remove'); if (off !== null) { const gone = [], no = []; let v = d.v; h.split(off).forEach(x => { x = x.replace(/^(the|some|my|a|an) (?=\S)/i, ''); const f = best(h, v, x); if (f) { gone.push(f); v = v.filter(y => y !== f); } else no.push(x); }); if (gone.length) d.put(v, all(gone)); return h.join(gone.length ? T('off', { t: all(gone) }) : '', no.length ? T('notthere', { t: no.join(', ') }) : ''); }
      const bare = h.trim(h.into(h.trim(h.trim(t, 'polite'), 'add')), 'add'), own = h.lang === 'en' ? bare.replace(/^(i|we) (want|need)( to (buy|get))? (?=\S)/i, '') : bare !== t ? bare.replace(/^(আমার|আমাদের|ମୋର|ଆମର) (?=\S)/, '') : bare, news = [], old = []; h.split(own).forEach(x => { x = h.big(x.replace(/[.।۔]+$/, '')); (d.v.concat(news).some(y => h.plain(y.t) === h.plain(x)) ? old : news).push({ t: x }); }); if (news.length) d.put([...d.v, ...news], all(news));
      return h.join(news.length ? T('added', { t: all(news) }) : '', old.length ? T('already', { t: all(old) }) : '');
    },
    read: () => d.v.length ? h.join(T('things', { n: d.v.length }), all(d.v) + h.dot) : T('empty'), undo: () => back(h, d, name), clear: () => wipe(h, d),
    doc: () => d.v.length ? { name: h.name, file: h.files.txt(h.name, d.v.map(x => '- ' + x.t)) } : null
  };
}

/* "I paid the maid her salary" is money that went out */
/* "the bill came to 500" is spent; "my salary came" is received */
const CAME = /^(came|aaya|aayi|aaye|आया|आयी|आई|आए|आ गया|आ गई|आ गए|आला|आली|आले|रुपये आले|এসেছে|এলো|এল|આવ્યો|આવ્યા|આવી|આવ્યું|રૂપિયા આવ્યા|ਆਈ|ਆਇਆ|ਆਏ|ਰੁਪਏ ਆਏ|ଆସିଲା|ଆସିଛି|வந்தது|வந்துச்சு|வந்திருக்கு|வந்துள்ளது|వచ్చింది|వచ్చాయి|ಬಂತು|ಬಂದಿದೆ|ಬಂದಿತು|വന്നു|آئی|آیا|آئے|روپے آئے)$/i, BILL = /\bbill|बिल|खर्च|বিল|খরচ|બિલ|ખર્ચ|ਬਿੱਲ|ਬਿਲ|ਖਰਚ|ବିଲ|ଖର୍ଚ୍ଚ|பில்|செலவு|బిల్|ఖర్చు|ಬಿಲ್|ಖರ್ಚು|ബിൽ|ചെലവ്|(^|\s)بل(\s|$)|خرچ/i;
const GAVE = { en: /\b(gave|paid|pay|given)\b/i, hi: /(^|\s)(दी|दिया|दिए|दे दी|चुकाया|चुकाई)(\s|[।.]|$)/, bn: /দিলাম|দিয়েছি|দিয়েছি/, mr: /दिला|दिले|दिली/, gu: /આપ્યો|આપ્યા|આપી|ચૂકવ્યો|ચૂકવ્યા/, pa: /ਦਿੱਤੀ|ਦਿੱਤਾ|ਦਿੱਤੇ/, or: /ଦେଲି|ଦେଇଛି/, ta: /கொடுத்தேன்|குடுத்தேன்|கொடுத்தோம்|கட்டினேன்/, te: /ఇచ్చాను|ఇచ్చా|ఇచ్చాం|కట్టాను/, kn: /ಕೊಟ್ಟೆ|ಕೊಟ್ಟಿದ್ದೇನೆ|ಕೊಟ್ಟೆವು|ಕಟ್ಟಿದೆ/, ml: /കൊടുത്തു|നൽകി|അടച്ചു/, ur: /(^|\s)(دی|دیا|دیے|دے دی)(\s|۔|$)/ };
/* ---------- money diary: { d: day number, a: amount, t: what for, in: received } ---------- */
function money(h) {
  const d = shelf(h), T = h.t, rs = h.money, say = x => T(x.in ? 'got' : 'spent', { a: rs(x.a) + (x.t ? ', ' + x.t : '') }), sum = (f, into) => d.v.filter(x => f(x) && !!x.in === into).reduce((n, x) => n + x.a, 0);
  /* the amount: the number next to "rupees", or else the last one that counts nothing else ("2 kg onions 60") */
  function parse(t) {
    t = h.halves(SITE ? SITE.cash(t, ' rs ') : t); const R = h.F.read(t); if (!R) return null; const N = R.map((x, i) => [x, i]).filter(([x]) => x.k === 'n' && x.v > 0); if (!N.length) return null; const near = N.find(([, i]) => (R[i + 1] && R[i + 1].k === 'rs') || (R[i - 1] && R[i - 1].k === 'rs')), free = N.filter(([, i]) => !(R[i + 1] && /^(u:|dozen|people|day|week|month|year)/.test(R[i + 1].k))), n = near || free[free.length - 1]; if (!n) return null;
    let day = h.today(); const when = R.filter(x => /^(dt|yest|yest2|kal|parso|today|w:\d)$/.test(x.k)); if (when.length) { let k = h.F.day(t, { past: true }); if (k > day && when.some(x => x.k[0] === 'w')) k -= 7; if (k <= day && k > day - 400) day = k; else when.length = 0; }
    const pay = h.within(t, 'wages'), got_ = h.within(pay ? h.without(t, [pay]) : t, 'got'), into = got_ && CAME.test(got_) && BILL.test(t) ? '' : got_; let what = h.without(t, [n[0].src, ...R.filter(x => x.k === 'rs').map(x => x.src), ...(day !== h.today() || when.some(x => x.k === 'today') ? when.filter(x => x.src).map(x => x.src) : []), into, pay]); what = [h.trim(h.trim(what, 'spent'), 'got'), pay].map((x, i) => (i || !pay || !(h.one(h.plain(x), 'got') || h.one(h.plain(x), 'spent')) ? x : '')).filter(Boolean).map((x, i, all) => (pay && i === all.length - 1 ? h.whole(t, x) : pay || BILL.test(t) ? x.split(' ').filter(y => !CAME.test(y)).join(' ') : x)).filter(Boolean).join(' '); return { d: day, a: Math.round(n[0].v * 100) / 100, t: what.replace(/[.।۔,]+$/, ''), in: !!into || (!!pay && !GAVE[h.lang].test(t)) };
  }
  /* "50 tea and 30 samosa", "tea 50 samosa 30": more than one thing in one sentence */
  function many(t) {
    if (SITE) t = SITE.cash(t, ' '); t = t.replace(/(\d),(?=\d\d)/g, '$1'); const one = parse(t); if (!one) return null; let parts = h.split(t); const R = h.F.read(t) || [];
    if (parts.length < 2 && !R.some(x => /^(u:|dozen|people|day|week|month|year|dt)/.test(x.k))) { const s = t.replace(/[₹]/g, ' ').trim(), a = s.match(/\D*[^\d\s]\D*\s\d+(?:\.\d+)?(?=\s|$)/g), b = s.match(/\d+(?:\.\d+)?\s+[^\d]+/g); parts = /^\D/.test(s) && /\d$/.test(s) ? a || [] : /^\d/.test(s) && /\D$/.test(s) ? b || [] : []; }
    const all = parts.length > 1 ? parts.map(parse) : []; if (all.length < 2 || !all.every(x => x && x.t)) return [one]; return all.map(x => ({ ...x, d: x.d === h.today() ? one.d : x.d }));
  }
  const total = () => { const now = h.today(), m = h.F.parts(now), mine = x => { const p = h.F.parts(x.d); return p.m === m.m && p.y === m.y; }; return h.join(T('today', { a: rs(sum(x => x.d === now, false)) }), T('month', { a: rs(sum(mine, false)), b: rs(sum(mine, true)) })); };
  const add = v => { const x = v[v.length - 1]; d.put([...d.v, ...v], v.map(say).join(' ')); return h.join(x.d === h.today() ? '' : h.date(x.d) + h.dot, ...v.map(say), v.every(y => y.in) || x.d !== h.today() ? '' : T('today', { a: rs(sum(y => y.d === h.today(), false)) })); };
  return {
    start(text) { const t = h.after(text), x = t && many(t); return x ? add(x) : d.v.length ? total() : ''; }, hear(t, more) { const x = [t, ...more].map(many).find(Boolean); return x ? add(x) : T('amount'); }, total: () => d.v.length ? total() : T('empty'),
    read: () => d.v.length ? h.join(...d.v.slice(-5).reverse().map(x => h.join(x.d === h.today() ? '' : h.short(x.d) + h.dot, say(x)))) : T('empty'), undo: () => back(h, d, say), clear: () => wipe(h, d),
    doc() { if (!d.v.length) return null; const v = [...d.v].sort((a, b) => a.d - b.d), iso = n => { const p = h.F.parts(n); return [p.y, String(p.m + 1).padStart(2, '0'), String(p.d).padStart(2, '0')].join('-'); }; return { name: h.name, file: h.files.csv([[T('h_date'), T('h_what'), T('h_out'), T('h_in')], ...v.map(x => [iso(x.d), x.t, x.in ? '' : x.a, x.in ? x.a : '']), [T('h_total'), '', sum(() => true, false), sum(() => true, true)]]) }; }
  };
}

/* ---------- phone book: a number is heard in parts, too, and always said back digit by digit ---------- */
function phone(h) {
  const d = shelf(h), T = h.t, say = n => n.replace(/^\+/, '').replace(SITE ? /(\d{3})(?=\d{4})/g : /(\d{5})(?=\d)/g, '$1,').split('').join(' ').replace(/ ,/g, ','); let pend = null, now = null, dial = null;
  const is = p => { now = p; return T('p_is', { t: p.t, n: say(p.n) }); }, call = p => { now = p; dial = { n: p.n, at: Date.now() }; return T('p_touch', { t: p.t }); };
  function keep(p) { if (!p.t) { pend = p; return T('p_whose'); } if (p.n.length === 12 && p.n.startsWith('91')) p.n = '+' + p.n; pend = null; const old = d.v.find(x => h.plain(x.t) === h.plain(p.t)); now = { t: h.big(p.t), n: p.n }; d.put([...d.v.filter(x => x !== old), now], now.t); return T('p_kept', { t: now.t, n: say(now.n) }); }
  return {
    start: () => d.v.length ? T('p_names', { n: d.v.length }) : '', first(t) { const p = !pend && d.v.find(x => h.plain(x.t) === h.plain(t)); return p ? is(p) : null; },
    tap() { if (!dial) return false; const x = dial; dial = null; if (Date.now() - x.at > 90000) return false; h.dial(x.n); return true; },
    call: () => now ? call(now) : T('p_whose'),
    hear(t) {
      t = t.replace(/\s(बता|सुना|बोल|پڑھ|بتا|سنا|بول)\s(दो|دو)[.।۔]?$/, '');        /* "tell me" ends in the word for two */
      let c = h.cut(t, 'call'); if (c !== null && !/\d{4}/.test(t)) { const p = best(h, d.v, h.trim(c, 'about')); return p ? call(p) : T('notthere', { t: c }); }
      c = h.cut(t, 'remove'); if (c !== null) { const p = best(h, d.v, h.trim(c, 'about')); if (!p) return T('notthere', { t: c }); d.put(d.v.filter(x => x !== p), p.t); if (now === p) now = null; return T('off', { t: p.t }); }
      const { n, rest } = h.numberIn(t), bare = h.trim(rest, 'about'), name = bare && !h.plain(rest).endsWith(h.plain(bare)) ? h.of(bare) : bare;
      if (!n) { if (!name) return null; if (pend && pend.n && !pend.t) return keep({ t: name, n: pend.n }); const p = best(h, d.v, name); if (p) { pend = null; return is(p); } pend = { t: name }; return T('p_need', { t: name }); }
      const same = pend && (!name || h.alike(name, pend.t || '')), who = name || (pend && pend.t) || '', num = (same && pend.n ? pend.n : '') + n; if (num.length > 13) { pend = { t: who }; return T('p_long', { n: say(num) }); }
      if (num.length < 10) { const p = pend = { t: who, n: num }; h.ask(() => keep(p), () => { pend = { t: who }; return who ? T('p_need', { t: who }) : T('p_whose'); }); return T('p_more', { n: say(num) }); } return keep({ t: who, n: num });
    },
    read: () => d.v.length ? h.join(T('p_names', { n: d.v.length }), d.v.map(x => x.t).sort((a, b) => a.localeCompare(b)).join(', ') + h.dot) : T('empty'), undo: () => { pend = null; now = null; return back(h, d, x => x.t); }, clear: () => { pend = null; return wipe(h, d); },
    doc: () => d.v.length ? { name: h.name, file: h.files.vcf(d.v) } : null
  };
}

/* ---------- reminder: what, which day, what time; a file for the calendar of the phone ---------- */
function remind(h) {
  const d = shelf(h), T = h.t, now = () => { const n = new Date(); return h.today() * 1440 + n.getHours() * 60 + n.getMinutes(); }, ahead = () => d.v.filter(x => x.d * 1440 + x.m >= now()).sort((a, b) => a.d * 1440 + a.m - b.d * 1440 - b.m); let x = {}, step = '', only = null;
  const at = e => { const p = h.F.parts(e.d), two = n => String(n).padStart(2, '0'); return p.y + two(p.m + 1) + two(p.d) + 'T' + two(Math.floor(e.m / 60)) + two(e.m % 60) + '00'; }, line = e => [e.t, h.short(e.d), h.clock(e.m)].join(', ');
  function ask(say) {
    if (!x.t) { step = 'what'; return h.join(say, T('r_what')); } if (x.d === undefined) { step = 'day'; return h.join(say, T('r_day')); } if (x.m === undefined) { step = 'time'; return h.join(say, T('r_time')); }
    if (x.d * 1440 + x.m <= now()) { delete x.m; step = 'time'; return h.join(T('r_past')); }
    h.ask(() => { const e = only = { t: x.t, d: x.d, m: x.m, id: Date.now().toString(36) + Math.floor(h.rnd() * 1e6).toString(36) }; d.put([...ahead(), e], e.t); x = {}; step = ''; const r = h.save(); only = null; return r; }, () => { x = {}; step = ''; return T('r_drop'); }, true); return h.join(say, T('r_ok', { t: x.t, d: h.date(x.d), c: h.clock(x.m) }));
  }
  /* the day and the time may stand in the same sentence as the thing: "call the doctor tomorrow at 5 in the evening" */
  const tidy = t => t.replace(/[.।۔]+$/, '').replace(/\btonight\b/i, 'today night').replace(/\bthis (?=morning|afternoon|evening|noon)/i, 'today '), day = t => h.F.day(t);
  /* "in 2 hours": the day and the time in one */
  const soon = t => { const s = h.later(t); if (isNaN(s)) return false; const n = now() + Math.ceil(s / 60); x.d = Math.floor(n / 1440); x.m = n % 1440; return true; };
  /* half past ten at a quarter to ten in the evening is tonight's */
  const later = (t, m) => (x.d === h.today() && m < 720 && !h.part(t) && !/[ap]\.?\s?m\b/i.test(t) && x.d * 1440 + m <= now() && x.d * 1440 + m + 720 > now() ? m + 720 : m);
  const what = (t, name) => {
    t = tidy(h.asked(t)); x = { t: '' }; const near = soon(t), a = near ? NaN : day(t); let m = near ? NaN : h.time(t, !name);
    /* an alarm at 6 is the next 6 o'clock there is; somebody is woken in the morning */
    if ((name || h.wakes(t)) && !isNaN(m) && !h.part(t) && !/[ap]\.?\s?m\b/i.test(t) && m >= 720 && h.time(t + ' ' + h.W.w.am.split('|')[0], false) === m - 720) { const n = now() % 1440; if (h.wakes(t) || !isNaN(a) || !(n < m && n >= m - 720)) m -= 720; } if (!isNaN(a)) x.d = a; if (!isNaN(a) && isNaN(m)) x.part = h.part(t); if (!isNaN(m)) x.m = isNaN(a) ? m : later(t, m); if (x.m !== undefined && x.d === undefined) x.d = h.today() + (h.today() * 1440 + x.m > now() ? 0 : 1); x.t = h.big(near || x.m !== undefined || !isNaN(a) ? h.undated(t, x.m !== undefined, near) : t.replace(/^(to|that|about) (?=\S)/i, '')).replace(/ணும்னு$/, 'ணும்').replace(/ണമെന്ന്$/, 'ണം').replace(/ాలని$/, 'ాలి'); if (name && h.plain(x.t).split(' ').every(w => !w || ['go', 'when', 'add', 'polite', 'spent'].some(k => h.one(w, k)))) x.t = name; return ask(); };
  /* a whole new reminder, said while the day or the time of the last one was asked for */
  const fresh = t => { const own = h.after(t); if (own) return own; const near = !isNaN(h.later(t)), m = !isNaN(h.time(t, true)), a = !isNaN(day(t)); return (near || m || a) && h.undated(tidy(t), near || m, near).split(/\s+/).filter(w => w && !h.one(w, 'go')).length > (near || (m && a) ? 0 : 2) ? t : ''; };
  return {
    free: true, start(text) { const t = h.after(text), a = h.alarm(text || ''); return a ? what(a.t, a.name) : t ? what(t) : ask(); }, new: () => { x = {}; return ask(); }, first(t) { if ((step !== 'day' && step !== 'time') || h.yes(t) !== 'no') return null; x = {}; step = ''; return T('r_drop'); },
    hear(t, more) {
      const al = h.alarm(t); if (al) return what(al.t, al.name); if (step && step !== 'what') { const f = fresh(t); if (f) return what(f); if (soon(t)) return ask(); } else return what(h.after(t) || t);
      if (step === 'day') { const all = [t, ...more], n = all.map(g => h.F.day(g, { lone: true })).find(v => !isNaN(v)); if (n === undefined || n < h.today()) return T('r_day'); x.d = n; const m = h.time(t, true); if (!isNaN(m)) x.m = later(t, m); else x.part = h.part(t) || x.part; return ask(h.date(n) + h.dot); }
      if (step === 'time') { const part = x.part && !h.part(t) ? ' ' + x.part : '', m = [t, ...more].map(g => h.time(g + part)).find(v => !isNaN(v)); if (m === undefined) return T('r_time'); const n = day(t); if (!isNaN(n) && n >= h.today()) x.d = n; x.m = later(t + part, m); return ask(); }
    },
    read: () => { const v = ahead(); return v.length ? T('r_next', { t: v.map(line).join('; ') }) : T('empty'); }, undo: () => back(h, d, e => e.t), clear: () => wipe(h, d),
    doc() { const v = only ? [only] : ahead(); return v.length ? { name: only ? only.t.slice(0, 40) : h.name, day: only ? only.d : undefined, file: h.files.ics(v.map(e => ({ t: e.t, at: at(e), id: e.id }))), after: T('r_saved') } : null; }
  };
}

/* ---------- letter: the sixteen letters of apps/application-letter-writer (its texts come with the data file; the check compares TYPES with that tool) ---------- */
export const GROUPS = { g_leave: ['leave_school', 'leave_college', 'leave_office', 'sick_leave'], g_bank: ['bank_passbook', 'bank_mobile', 'bank_address', 'bank_close'], g_school: ['tc_request', 'bonafide', 'fee_concession'], g_complaint: ['complaint_electricity', 'complaint_municipal'], g_job: ['job_application', 'resignation', 'experience_certificate'] };
export const TYPES = {
  leave_school: { org: 'school', close: 'close_st', f: ['cls', 'roll', 'from', 'todate', 'reason'] }, leave_college: { org: 'college', close: 'close_st', f: ['course', 'roll', 'from', 'todate', 'reason'] }, leave_office: { org: 'company', f: ['desig', 'from', 'todate', 'reason'] }, sick_leave: { org: 'company', f: ['from', 'todate', 'illness'] },
  bank_passbook: { org: 'bank', f: ['acc', 'item', 'reason'] }, bank_mobile: { org: 'bank', f: ['acc', 'newmob'] }, bank_address: { org: 'bank', f: ['acc', 'newaddr'] }, bank_close: { org: 'bank', f: ['acc', 'reason'] },
  tc_request: { org: 'school', close: 'close_st', f: ['cls', 'roll', 'reason'] }, bonafide: { org: 'school', close: 'close_st', f: ['cls', 'roll', 'reason'] }, fee_concession: { org: 'school', close: 'close_st', f: ['cls', 'roll', 'reason'] },
  complaint_electricity: { org: 'elec', f: ['cons', 'addr', 'since', 'problem'] }, complaint_municipal: { org: 'muni', f: ['addr', 'since', 'problem'] }, job_application: { org: 'company', f: ['post', 'qual', 'exp'] }, resignation: { org: 'company', f: ['desig', 'lastday', 'reason'] }, experience_certificate: { org: 'company', f: ['desig', 'wfrom', 'wto'] }
};
const PAST = { since: 1, wfrom: 1, wto: 1 }, DATE = { from: 1, todate: 1, lastday: 1, ...PAST }, NUMBER = { acc: 1, cons: 1, newmob: 1, mobile: 1 }, PHONE = { newmob: 1, mobile: 1 }, WHY = { reason: 1, illness: 1, problem: 1 }, OWN = ['name', 'org', 'city', 'cls', 'course', 'roll', 'desig', 'acc', 'cons', 'addr', 'mobile'], GAP = '__________';
function letter(h) {
  const { c, t: X, g, ty, f: F } = h.D.letters, T = h.t, kept = h.get({}), plainly = s => s.replace(/\s*\([^)]*\)/g, ''); let type = '', group = '', v = {}, i = 0, asks = [], part = '';        /* part: the first digits of a mobile number that is said in pieces */
  const names = ids => ids.map((k, n) => (n + 1) + ', ' + plainly((g[k] || ty[k]).replace(/\s*\(/g, ', ').replace(/\)/g, ''))).join(h.dot + ' '), key = k => (k === 'org' ? 'org_' + TYPES[type].org : k), label = k => plainly(F[k === 'org' ? 'org_' + ({ elec: 'office', muni: 'office' }[TYPES[type].org] || TYPES[type].org) : k]);
  const choose = () => { type = ''; asks = []; if (!group) return T('l_which', { t: names(Object.keys(GROUPS)) }); return T('l_pick', { t: names(GROUPS[group]) }); };
  function ask() {
    const k = asks[i]; if (!k) return T('l_ready'); const old = OWN.includes(k) && kept[key(k)], like = X[type].s[WHY[k] ? 'reason' : k]; return h.join(label(k).replace(/([^?؟])$/, h.lang === 'ur' ? '$1؟' : '$1?'), k === 'item' ? '1, ' + c.passbook + '. 2, ' + c.atm + h.dot : '', old ? T('l_same', { t: NUMBER[k] ? h.digits(old) : old }) : like ? T('l_like', { t: like }) : '');
  }
  function open(id) { type = id; v = {}; i = 0; asks = ['name', 'org', 'city', ...TYPES[id].f, 'mobile']; return h.join(T('l_start', { t: ty[id].replace(/\s*\(/g, ', ').replace(/\)/g, '') }), ask()); }
  /* which letter somebody means: a word that few letters have in their name counts for more than one that many have; a group when several fit alike ('=' + the first of them), and the list of groups ('?') when those stand in different groups */
  /* what people call them in borrowed or shorter words */
  const LOAN = { g_leave: 'leave|chhutti|chutti|सुट्टी|लीव|लीव्ह|छुट्टी|रजा|लिव्ह|লিভ|ছুটি|લીવ|રજા|ਲੀਵ|ਛੁੱਟੀ|ଲିଭ|ଛୁଟି|லீவ்|லீவு|விடுப்பு|లీవ్|లీవు|సెలవు|ಲೀವ್|ರಜೆ|ലീവ്|അവധി|لیو|چھٹی', resignation: 'resign|इस्तीफ|रिजाइन|राजीनामा|রিজাইন|পদত্যাগ|ইস্তফা|રાજીનામ|રિઝાઇન|ਅਸਤੀਫ|ਰਿਜ਼ਾਈਨ|ଇସ୍ତଫା|ராஜினாமா|రాజీనామా|రిజైన్|ರಾಜೀನಾಮೆ|രാജി|استعف', g_complaint: 'complaint|कंप्लेंट|कम्प्लेंट|शिकायत|तक्रार|কমপ্লেন|অভিযোগ|ફરિયાદ|કમ્પ્લેન|ਸ਼ਿਕਾਇਤ|ਕੰਪਲੇਂਟ|ଅଭିଯୋଗ|கம்ப்ளைண்ட்|புகார்|కంప్లైంట్|ఫిర్యాదు|ಕಂಪ್ಲೇಂಟ್|ದೂರು|കംപ്ലൈന്റ്|പരാതി|شکایت' };
  const loan = t => { const w = h.plain(t).split(' '); return ['resignation', 'g_complaint', 'g_leave'].find(k => LOAN[k].split('|').some(x => w.some(y => y.startsWith(h.plain(x))))) || ''; };
  let best_ = 0;        /* how many words fitted, the last time */
  function pick(t, ids) {
    const words = s => [...new Set(h.plain(s).split(' '))].filter(w => w.length > 1 && !h.mine(w) && !['go', 'about', 'polite', 'when', 'spent'].some(k => h.one(w, k))), W = words(t), N = ids.map(k => words(g[k] || ty[k])), hits = N.map(P => W.filter(w => P.some(p => h.alike(p, w) || h.kin(p, w)))), r = ids.map((k, n) => [k, hits[n].reduce((s, w) => s + 1 / hits.filter(x => x.includes(w)).length, 0)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
    best_ = r.length ? Math.max(...hits.map(x => x.length)) : 0; if (!r.length) return ''; const same = r.filter(x => r[0][1] - x[1] < 0.01); return same.length < 2 ? r[0][0] : new Set(same.map(x => groupOf(x[0]) || x[0])).size > 1 ? '?' : '=' + r[0][0];
  }
  const groupOf = id => Object.keys(GROUPS).find(k => GROUPS[k].includes(id));
  function which(t, more) {
    const at = group ? GROUPS[group] : Object.keys(GROUPS), n = h.nums(t, more).find(x => x >= 1 && x <= at.length); if (n && h.plain(t).split(' ').length < 4) { if (group) return open(at[n - 1]); group = at[n - 1]; return choose(); }
    if (h.within(t, 'tc') || h.plain(t).split(' ').some(w => h.forms(w).some(f => h.one(f, 'tc')))) return open('tc_request'); const all = Object.keys(TYPES), p = pick(t, group ? GROUPS[group] : all), many = best_; if (!group && p) { const q = pick(t, Object.keys(GROUPS)); if (q && !/^[=?]/.test(q) && best_ >= many && GROUPS[q].length > 1 && (/^[=?]/.test(p) || groupOf(p) === q)) { group = q; return choose(); } } if (p && !/^[=?]/.test(p)) return open(p); if (p[0] === '=') { group = groupOf(p.slice(1)); return choose(); } const q = pick(t, Object.keys(GROUPS)); if (q && !/^[=?]/.test(q)) { group = q; return choose(); } const o = !p || p === '?' ? loan(t) : ''; if (o === 'resignation') return open(o); if (o) { group = o; return choose(); } return p ? choose() : '';
  }
  function hold(k, t, more) {
    if (h.is(t, 'same') && OWN.includes(k) && kept[key(k)]) return kept[key(k)];
    if (DATE[k]) { const n = [t, ...more].map(x => h.F.day(x, { past: !!PAST[k], lone: true })).find(x => !isNaN(x)); return n === undefined ? null : n; }
    if (NUMBER[k]) return h.numberIn(t).n || null; if (k === 'item') { const n = h.nums(t, more).find(x => x === 1 || x === 2); return n ? (n === 2 ? 'atm' : 'passbook') : h.within(t, 'card') ? 'atm' : [c.passbook, c.atm].findIndex(x => h.plain(t).split(' ').some(w => w.length > 2 && h.plain(x).split(' ').some(y => h.alike(w, y)))) === 1 ? 'atm' : 'passbook'; }
    t = t.replace(/[.।۔]+$/, ''); return h.lang !== 'en' ? t : WHY[k] || k === 'exp' ? t : k === 'cls' || k === 'roll' ? t.toUpperCase() : t.replace(/(^|\s)([a-z])/g, (m, a, b) => a + b.toUpperCase());
  }
  function blocks(gap, aloud) {
    const Y = TYPES[type], tt = X[type], val = k => (v[k] === undefined || v[k] === '' ? gap : aloud && NUMBER[k] ? h.digits(v[k]) : v[k]), dt = k => (v[k] === undefined ? gap : h.short(v[k])), m = { name: val('name'), org: val('org'), city: val('city') }, put = s => s.replace(/\{(\w+)\}/g, (a, k) => (m[k] === undefined ? a : m[k])), has = k => Y.f.includes(k);
    m.cls = has('course') ? val('course') : val('cls'); m.desig = val('desig'); m.acc = val('acc'); m.cons = val('cons'); m.addr = has('newaddr') ? val('newaddr') : val('addr'); m.mob = val('newmob'); m.item = c[v.item || 'passbook']; ['post', 'qual', 'exp'].forEach(k => { m[k] = val(k); }); ['reason', 'illness', 'problem'].forEach(k => { if (has(k)) m.reason = val(k); });
    if (has('since')) m.from = dt('since'); if (has('lastday')) m.to = dt('lastday'); if (has('wfrom')) { m.from = dt('wfrom'); m.to = dt('wto'); }
    if (has('from')) { let a = v.from, b = v.todate; if (a !== undefined && b !== undefined && b < a) [a, b] = [b, a]; m.period = a !== undefined && b !== undefined && a !== b ? c.range.replace('{from}', h.short(a)).replace('{to}', h.short(b)).replace('{days}', b - a + 1) : a !== undefined || b !== undefined ? c.one.replace('{from}', h.short(a === undefined ? b : a)) : c.range.replace('{from}', gap).replace('{to}', gap).replace('{days}', '____'); }
    const comma = h.lang === 'ur' ? '،' : ',', with_ = s => (/[,،.:;]$/.test(s) ? s : s + comma), sign = [c[Y.close || 'close'], m.name], sig = (l, k) => { if (v[k]) sign.push(l + ': ' + val(k)); }; [['l_cls', 'cls'], ['l_cls', 'course'], ['l_roll', 'roll'], ['l_desig', 'desig'], ['l_acc', 'acc'], ['l_cons', 'cons']].forEach(([l, k]) => { if (has(k)) sig(c[l], k); }); sig(c.l_mobile, 'mobile');
    return [{ lines: [c.to, with_(tt.to), with_(m.org), m.city] }, { lines: [c.date + ' ' + h.short(h.today())] }, { lines: [c.subject + ' ' + put(tt.subj)], bold: true }, { lines: [c.sal] }, ...tt.body.map(p => ({ lines: [put(p).replace(/([.।۔!?])[.।۔]+/g, '$1')] })), { lines: [c.thanks] }, { lines: sign }];
  }
  const step = () => { i++; part = ''; return ask(); };
  const put = (k, x) => { v[k] = x; if (OWN.includes(k)) { kept[key(k)] = x; h.set(kept); } return h.join(T('wrote', { t: DATE[k] ? h.date(x) : NUMBER[k] ? h.digits(x) : k === 'item' ? c[x] : x }), step()); };
  return {
    /* the name of a group may be a command, too: "leave" */
    first: t => !type && Object.keys(GROUPS).some(k => h.plain(g[k]) === h.plain(t)) ? which(t, []) : '',
    free: true, busy: () => !!(type && asks[i]), start(text) { return (text && which(text, [])) || choose(); }, new: () => { group = ''; return choose(); },
    skip() { if (!type) return null; if (asks[i]) { delete v[asks[i]]; return step(); } return ask(); }, back() { part = ''; if (!type) { group = ''; return choose(); } if (!i) { group = groupOf(type); return choose(); } i--; return ask(); },
    hear(t, more) {
      if (!type) return which(t, more) || h.join(T('lost'), choose()); const k = asks[i]; if (!k) return null; let x = hold(k, t, more); if (x === null) return DATE[k] ? T('r_day') : T('number');
      if (PHONE[k]) { x = part + x; if (x.length > 13) { part = ''; return T('p_long', { n: h.digits(x) }); } if (x.length < 10) { part = x; h.ask(() => put(k, x), () => { part = ''; return ask(); }); return T('p_more', { n: h.digits(x) }); } } return put(k, x);
    },
    read: () => type ? blocks(T('l_empty'), true).map(b => h.end(b.lines.join(', ').replace(/,\s*,/g, ',').replace(/____/g, T('l_empty')).replace(/([^\d\s])\/(?=\D)/g, '$1, ').replace(/\s*\(([^)]*)\)/g, ', $1,').replace(/[,،]$/, ''))).join(' ') : choose(), clear: () => { h.ask(() => { h.set({}); Object.keys(kept).forEach(k => delete kept[k]); v = {}; i = 0; return h.join(T('cleared'), choose()); }, () => T('kept'), true); return T('clear_ask'); },
    doc: () => type && Object.keys(v).length ? { name: plainly(ty[type]), file: h.files.docx(plainly(ty[type]), blocks(GAP), h.lang) } : null
  };
}

/* ---------- voice recorder: the screen itself starts and stops it. Kept as one row of numbers, so that more can be added; saved as a WAV file ---------- */
const RATE = 16000, MOST = 15 * 60;
function record(h) {
  const T = h.t; let on = null, wait = false, took = null, saved = true, warned = false, id = 0;
  const got = () => T('rec_got', { t: h.len(Math.max(1, took.length / RATE)) }), glue = (a, b) => { if (!a) return b; const x = new Float32Array(a.length + b.length); x.set(a); x.set(b, a.length); return x; }, file = () => h.wav(took, RATE);
  async function begin() {
    if (on) return; const me = ++id; on = { me }; let s = null; try { s = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); } catch (e) { if (on && on.me === me) { on = null; h.put({ say: h.blocked(), keep: false }); } return; }
    if (!on || on.me !== me) { s.getTracks().forEach(t => t.stop()); return; } const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', ''].find(t => !t || (window.MediaRecorder && MediaRecorder.isTypeSupported(t))), parts = []; let r; try { r = new MediaRecorder(s, type ? { mimeType: type } : {}); } catch (e) { on = null; s.getTracks().forEach(t => t.stop()); h.put({ say: h.blocked(), keep: false }); return; }
    on = { me, r, s, from: Date.now() }; const left = MOST - (took ? took.length / RATE : 0); on.end = setTimeout(() => { full = true; stop(); }, left * 1000); let full = false; r.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
    r.onstop = async () => { s.getTracks().forEach(t => t.stop()); wait = true; try { const b = await new Blob(parts, { type: r.mimeType }).arrayBuffer(), C = window.OfflineAudioContext || window.webkitOfflineAudioContext, a = await new C(1, 1, RATE).decodeAudioData(b); let x = a.getChannelData(0); if (!took && x.length < RATE * 1.2) { wait = false; h.put({ say: T('rec_short'), keep: false }); return; } if (a.numberOfChannels > 1) { const y = a.getChannelData(1); x = x.map((n, i) => (n + y[i]) / 2); } took = glue(took, new Float32Array(x)); saved = false; warned = false; } catch (e) { } wait = false; h.put(took ? h.join(full ? T('rec_full') : '', got()) : { say: T('rec_go'), keep: false }); };
    h.tone('go'); setTimeout(() => { if (on && on.me === me && r.state === 'inactive') { r.start(1000); h.show(T('rec'), 'recording'); } }, 260);
  }
  function stop() { const x = on; on = null; if (!x) return; clearTimeout(x.end); if (x.r && x.r.state !== 'inactive') { h.tone('end'); x.r.stop(); } else if (x.s) { x.s.getTracks().forEach(t => t.stop()); h.show(T('rec_go'), 'idle'); } }
  let ready = true;        /* the next touch records */
  return {
    always: true, start: () => T('rec_go'), tap() { if (wait) return true; if (on) { if (on.r && on.r.state === 'recording') { ready = false; stop(); } return true; } if (!ready) return false; h.mute(); begin(); return true; },
    play: () => took ? { say: '', sound: new Blob([file()], { type: 'audio/wav' }) } : T('rec_go'), add: () => { ready = true; return T('rec_go'); }, new: () => { if (took && !saved && !warned) { warned = true; return T('rec_lost'); } took = null; saved = true; ready = true; return T('rec_go'); }, read: () => (took ? got() : T('rec_go')),
    hear: () => null, doc() { if (!took) return null; saved = true; return { name: h.name, file: ['wav', new Blob([file()], { type: 'audio/wav' })] }; },
    leave(now) { if (!now && took && !saved && !warned) { warned = true; return T('rec_lost'); } if (on) { took = null; const x = on; on = null; clearTimeout(x.end); if (x.r) { x.r.onstop = null; if (x.r.state !== 'inactive') x.r.stop(); } if (x.s) x.s.getTracks().forEach(t => t.stop()); } return null; }, quiet_() { if (on) { ready = false; stop(); } }
  };
}

/* ---------- timer: goes on when the app is closed, as long as the page is open ---------- */
let clock = null;
function timer(h) {
  const T = h.t, left = () => T('t_left', { t: h.len(Math.max(1, (clock.end - Date.now()) / 1000)) });
  function set(sec) {
    if (clock) stop(); const me = clock = { end: Date.now() + sec * 1000, len: sec, awake: h.awake() }; const look = () => { if (clock !== me) return; const ms = me.end - Date.now(); if (ms > 0) { me.t = setTimeout(look, Math.min(ms, 20000)); return; } stop(); h.put({ say: T('t_up', { t: h.len(sec) }), sound: bell(h), ring: 6 }); }; look(); return T('t_on', { t: h.len(sec) });
  }
  /* "add 5 minutes", but not "1 hour and 10 minutes" */
  const more_ = t => { const p = h.within(t, 'add'); return !!p && !(h.one(p, 'and') && !h.plain(t).startsWith(p) && (h.F.read(t) || []).filter(x => /^u:/.test(x.k)).length > 1); };
  function stop() { const c = clock; clock = null; if (c) { clearTimeout(c.t); c.awake(); } }
  return {
    start(text) { const s = h.span(text || ''); return !isNaN(s) && s <= 86400 ? set(s) : clock ? left() : T('t_how'); }, hear(t, more) { const c = isNaN(h.later(t)) && !isNaN(h.time(t, true)) && !(h.F.read(t) || []).some(x => /^u:(min|s)$/.test(x.k)); if (c) return h.go('remind', h.name + ' ' + t); const s = [t, ...more].map(h.span).find(x => !isNaN(x) && x <= 86400); return !s ? T('t_how') : clock && more_(t) ? set(Math.max(0, Math.round((clock.end - Date.now()) / 1000)) + s) : set(s); }, left: () => (clock ? left() : T('t_none')), read: () => (clock ? left() : T('t_none')), end: () => { if (!clock) return T('t_none'); stop(); return T('t_off'); }
  };
}
/* three strokes of a bell */
function bell(h) { const R = 16000, x = new Float32Array(R * 2.4); [0, .55, 1.1].forEach(at => { for (let i = 0; i < R * 1.3 && at * R + i < x.length; i++) { const t = i / R, e = Math.exp(-3.2 * t) * Math.min(1, i / 60); x[Math.floor(at * R) + i] += .34 * e * (Math.sin(2 * Math.PI * 880 * t) + .5 * Math.sin(2 * Math.PI * 1320 * t) + .25 * Math.sin(2 * Math.PI * 2640 * t)); } }); return new Blob([h.wav(x, R)], { type: 'audio/wav' }); }

export default { notes, list, money, phone, remind, letter, record, timer };
