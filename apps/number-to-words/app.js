/* Numbers in words, million and lakh, Roman numerals (apps/number-to-words): the page. The thinking is in engine.js (window.NTW), the words of 12 languages in words.js. Nothing leaves this device. */
(function () {
  'use strict';
  const N = window.NTW, store = EDU.store('number-to-words'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i);
  const R = EDU.region, ABROAD = !!EDU.abroad, VIEW = { words: 'v_words', million: 'v_million', roman: 'v_roman' }, UNITS = ['thousand', 'lakh', 'crore', 'lakhcrore', 'million', 'billion', 'trillion'];

  /* ---- how numbers are written: 1,25,450.50 in India, 125,450.50 abroad ---- */
  const HOME = { in: !ABROAD || EDU.tag === 'en-IN' };
  const COMMA = ABROAD && !!R.k, LAKH = !ABROAD || HOME.in || ['PK', 'BD', 'NP'].includes(R.c), home = (v) => N.fig(v, HOME), COMMAS_IN = { in: true }, COMMAS = {};
  /* places after the point: 2, none for a yen, 3 for a Kuwaiti dinar */
  const PLACES = (() => { if (!ABROAD) return 2; try { if (new Intl.NumberFormat('en', { style: 'currency', currency: R.cur }).resolvedOptions().maximumFractionDigits === 3) return 3; } catch (e) { } return R.d; })();
  /* the words for units can be pasted in any of the 12 languages: 2.5 करोड़ */
  const UW = {}; Object.values(window.APP_STRINGS || {}).forEach((x) => { ['thousand', 'lakh', 'crore', 'million', 'billion', 'trillion'].forEach((k) => { if (x['w_' + k]) UW[x['w_' + k].normalize('NFKC').toLowerCase().replace(/[\u200b-\u200f]/g, '')] = N.POW[k]; }); });
  /* On a check, as people in the USA write it; the texts themselves say cheque */
  if (ABROAD && ['US', 'PH', 'MX'].includes(R.c)) { const e = window.APP_STRINGS.en, w = window.APP_WORLD = window.APP_WORLD || {}; Object.keys(e).forEach((k) => { const s = w[k] || e[k]; if (/cheque/i.test(s)) w[k] = s.replace(/cheque/g, 'check').replace(/Cheque/g, 'Check'); }); }

  EDU.init({ slug: 'number-to-words', title: 'app_title', waKey: 'shell_wa_tool', paper: true });

  /* ---- what is remembered, cleaned when it is read ---- */
  const o = (() => { const v = store.get('s', null); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; })(), str = (v, d) => (typeof v === 'string' ? v.slice(0, 60) : d), pick = (v, list, d) => (list.includes(v) ? v : d), LANGS = EDU.LANGS.map((l) => l.code);
  const sample = N.make(false, ABROAD ? (R.d ? '1234' : '125000') : '125450', ABROAD && R.d ? '5' : ''), SAMPLE = home(sample) + (sample.dec ? '0' : '');
  const S = { n: str(o.n, SAMPLE), wl: pick(o.wl, LANGS, ''), cs: pick(o.cs, ['t', 's', 'u'], ABROAD ? 's' : 't'), m: str(o.m, ABROAD ? '25' : '2.5'), u: pick(o.u, UNITS, ABROAD ? 'lakh' : 'million'), r: str(o.r, '44'), max: pick(o.max, ['20', '100', '1000', '3999'], '100') };
  const keep = () => store.set('s', S);

  /* ---- small helpers ---- */
  const say = (e, msg) => { e.hidden = !msg; if (e.textContent !== msg) e.textContent = msg; };
  const own = (lang, key, vars) => { const all = window.APP_STRINGS || {}, s = (all[lang] && all[lang][key]) || (all.en && all.en[key]) || key; return s.replace(/\{(\w+)\}/g, (a, k) => (vars && vars[k] !== undefined ? vars[k] : a)); };        /* a text in the language of the words */
  const btn = (text, on, more) => el('button', Object.assign({ class: 'btn', type: 'button', text, onclick: on }, more || {}));
  const bdi = (text, cls) => el('bdi', { class: cls || '', text });
  /* Roman letters are read out one by one */
  const rom = (r, cls) => el('span', { class: 'no-i18n nw-l ' + (cls || 'nw-rom'), dir: 'ltr' }, el('span', { 'aria-hidden': 'true', text: r }), el('span', { class: 'sr', text: [...r].join(' ') }));
  function speak(text, lang) { EDU.speak(text, { lang }).then((ok) => { if (!ok) EDU.toast(t('no_voice')); }); }
  /* one way of writing it: name, buttons, text. x = { k: the name, text, lang: words that can be read aloud, cls } */
  function line(x) {
    const act = el('div', { class: 'nw-act' }); if (x.lang) act.append(btn('\ud83d\udd0a', () => speak(x.lang === 'en' ? x.text.toLowerCase() : x.text, x.lang), { class: 'btn nw-say no-i18n', 'aria-label': t('read_aloud') + ': ' + x.k }));
    act.append(btn(t('copy'), () => EDU.copy(x.text), { 'aria-label': t('copy') + ': ' + x.k }));
    return el('div', { class: 'nw-line' }, el('div', { class: 'nw-top' }, el('b', { text: x.k }), act), x.roman ? el('p', { class: 'nw-out nw-rom', 'data-k': x.id }, rom(x.text, 'nw-l')) : el('p', { class: 'nw-out no-i18n ' + (x.cls || ''), lang: x.lang ? EDU.langInfo(x.lang).tag : null, dir: x.dir || (x.lang ? 'auto' : 'ltr'), 'data-k': x.id, text: x.text }), x.note ? el('p', { class: 'nw-note', text: x.note }) : null);
  }

  /* ---- in words ---- */
  /* the money of a country in English: one, many, one hundredth, many. A currency that is not in the list gets its English name and a fraction: Swiss francs and 45/100 */
  const cents = ['cent', 'cents'], dollar = ['dollar', 'dollars', ...cents], fils = ['fils', 'fils'], MONEY = {
    USD: dollar, CAD: dollar, AUD: dollar, NZD: dollar, SGD: dollar, HKD: dollar, JMD: dollar, TTD: dollar, BBD: dollar, BSD: dollar, BZD: dollar, FJD: dollar, LRD: dollar, NAD: dollar, GBP: ['pound', 'pounds', 'penny', 'pence'], EUR: ['euro', 'euros', ...cents], ZAR: ['rand', 'rand', ...cents],
    KES: ['shilling', 'shillings', ...cents], NGN: ['naira', 'naira', 'kobo', 'kobo'], GHS: ['cedi', 'cedis', 'pesewa', 'pesewas'], ZMW: ['kwacha', 'kwacha', 'ngwee', 'ngwee'], BWP: ['pula', 'pula', 'thebe', 'thebe'], AED: ['dirham', 'dirhams', ...fils], KWD: ['dinar', 'dinars', ...fils], BHD: ['dinar', 'dinars', ...fils],
    SAR: ['riyal', 'riyals', 'halala', 'halalas'], QAR: ['riyal', 'riyals', 'dirham', 'dirhams'], OMR: ['rial', 'rials', 'baisa', 'baisa'], PKR: ['rupee', 'rupees', 'paisa', 'paise'], NPR: ['rupee', 'rupees', 'paisa', 'paise'], LKR: ['rupee', 'rupees', ...cents], MUR: ['rupee', 'rupees', ...cents], BDT: ['taka', 'taka', 'poisha', 'poisha'], MYR: ['ringgit', 'ringgit', 'sen', 'sen'] };
  const AMERICAN = ['US', 'CA', 'PH', 'MX'].includes(R.c), CHECK = ['US', 'CA'].includes(R.c);        /* no "and" in one hundred five; the fraction on a check */
  const wordsLang = () => (ABROAD && EDU.lang === 'en' ? 'en' : S.wl || EDU.lang), en = (s, name) => { const x = N.letters(s.toLowerCase(), S.cs); return name && S.cs === 's' ? x.replace(name.toLowerCase(), name) : x; };        /* name = Swiss francs keep their capital */
  const enNum = (int) => (LAKH && ABROAD && !N.over(int) ? N.indian(int, 'en') : N.intl(int, ABROAD && !AMERICAN));
  const curName = (n) => { try { const p = new Intl.NumberFormat('en', { style: 'currency', currency: R.cur, currencyDisplay: 'name', maximumFractionDigits: 0, minimumFractionDigits: 0 }).formatToParts(n).find((x) => x.type === 'currency'); return p ? p.value : R.cur; } catch (e) { return R.cur; } };
  /* what may stand around the number that is typed: Rs. 500 only, 500 रुपये मात्र, 500 euros */
  const RUPEES = ['INR', 'PKR', 'NPR', 'LKR', 'MUR'].includes(ABROAD ? R.cur : 'INR'), MINE = '\u20b9\u20a8' + (ABROAD ? R.s + EDU.cur : '');
  const READ = { comma: COMMA, units: UW, skip: N.skipper([...(ABROAD ? [R.cur, R.s, ...(MONEY[R.cur] || []).slice(0, 2)] : ['inr', 'रुपए', 'रूपये', 'रूपए', 'रू', 'টাকার', '৳', 'ரூ', 'రూ', 'ರೂ', 'രൂപ', 'રૂ', 'ਰੁ', 'ਰੁ', 'روپیہ']), ...(RUPEES ? ['rs', 're', 'rupee', 'rupees', 'रु', 'रुपये', 'रुपया'] : []), ...(ABROAD ? [] : Object.values(window.APP_STRINGS || {}).flatMap((x) => String(x.words_rs || '').split('{w}'))), ...(ABROAD && !MONEY[R.cur] ? [curName(1), curName(2)] : [])]) };
  const read = (s) => N.parse(s, READ);
  /* the decimals are read digit by digit: point zero five */
  const tail = (v, lang) => (v.dec ? ' ' + own(lang, 'point_w') + ' ' + [...v.dec].map((d) => N.indian(d, lang)).join(' ') : '');
  const whole = (v, words, lang) => { const s = words + tail(v, lang); return v.neg ? own(lang, 'neg_w', { w: s }) : s; };
  /* one hundredth is a word of its own: एक पैसा, એક પૈસો, ایک پیسہ */
  const ONE_P = { en: [['Paise', 'Paisa']], hi: [['पैसे', 'पैसा']], mr: [['पैसे', 'पैसा']], ur: [['پیسے', 'پیسہ']], pa: [['ਪੈਸੇ', 'ਪੈਸਾ']], gu: [['પૈસા', 'પૈસો']], te: [['పైసలు', 'పైసా']] };
  /* the whole amount as a sentence for a cheque, null when it is too large for the words */
  function amount(m, lang) {
    const none = !Number(m.dec);
    if (ABROAD) {
      const c = MONEY[R.cur], w = enNum(m.int), one = m.int === '1', name = c ? '' : curName(one ? 1 : 2), big = w + ' ' + (c ? c[one ? 0 : 1] : name), end = AMERICAN ? '' : ' only'; if (none) return en(big + end, name);
      const small = c ? enNum(String(Number(m.dec))) + ' ' + c[Number(m.dec) === 1 ? 2 : 3] : m.dec + '/1' + '0'.repeat(m.dec.length); return en((m.int === '0' && c ? small : big + ' and ' + small) + end, name);
    }
    const w = N.indian(m.int, lang); if (w === null) return null; const p = none ? '' : N.before(N.indian(String(Number(m.dec)), lang), lang);
    let s = none ? own(lang, 'words_rs', { w }) : m.int === '0' ? own(lang, 'paise_w', { p }) : own(lang, 'words_rs_paise', { w, p }); if (m.dec === '01') (ONE_P[lang] || []).concat(lang === 'gu' && m.int === '0' ? [['પૂરા', 'પૂરો']] : []).forEach(([a, b]) => { s = s.replace(a, b); }); return lang === 'en' ? en(s) : s;
  }
  /* every line for one number */
  function ways(v) {
    const lang = wordsLang(), out = [], m = N.money(v, PLACES), fits = !N.over(v.int), other = v.sign && !MINE.includes(v.sign), a = amount(m, lang);        /* other = $500 typed in India: no rupees are written for it */
    if (a && !other) out.push({ id: 'money', k: t('amount_words'), text: a, lang: ABROAD ? 'en' : lang, cls: 'first', note: [m.rounded ? t('n_round', { n: N.fig({ ...m, neg: false }, HOME) }) : '', m.neg ? t('n_minus') : ''].filter(Boolean).join(' ') });
    if (CHECK && !other) out.push({ id: 'check', k: t('c_check'), text: en(N.intl(m.int) + ' and ' + m.dec + '/100'), lang: 'en', note: t('c_note') });
    const inWords = lang === 'en' ? (ABROAD ? enNum(v.int) : N.indian(v.int, 'en')) : N.indian(v.int, lang), polish = (s, l) => (l === 'en' ? en(s) : s);
    if (inWords !== null) out.push({ id: 'num', k: t('r_num'), text: polish(whole(v, inWords, lang), lang), lang });
    if ((LAKH || lang !== 'en') && v.int.length > 5) out.push({ id: 'intl', k: t('intl_title'), text: en(whole(v, N.intl(v.int), 'en')), lang: 'en' });
    const w = { ...v, dec: v.typed }, f1 = N.fig(w, LAKH ? COMMAS_IN : HOME), f2 = N.fig(w, COMMAS); out.push({ id: 'in', k: t(LAKH ? 'r_in' : 'm_full'), text: f1, cls: 'nw-num' }); if (LAKH && f2 !== f1) out.push({ id: 'out', k: t('r_intl'), text: f2, cls: 'nw-num' });
    if (LAKH && v.int.length > 6) { const u = N.units(v); out.push({ id: 'units', k: t('v_million'), text: withUnit(N.shift(v, -N.POW[u.bestIn]), u.bestIn) + ' = ' + withUnit(N.shift(v, -N.POW[u.bestIntl]), u.bestIntl), dir: 'auto' }); }
    if (!v.dec && !v.neg && v.int.length < 5 && Number(v.int) > 0 && Number(v.int) < 4000) out.push({ id: 'rom', k: t('r_rom'), text: N.roman(Number(v.int)), roman: true });
    return { out, note: LAKH && (!fits || a === null) ? t('n_big') : '' };
  }
  let later = 0;
  function words() {
    $('n-in').classList.toggle('long', S.n.length > 13);
    const v = read(S.n), bad = v.bad ? t(v.bad === 'long' ? 'err_big' : 'e_text', { n: SAMPLE }) : '', lang = wordsLang(); say($('n-msg'), bad); if (bad) $('n-in').setAttribute('aria-invalid', 'true'); else $('n-in').removeAttribute('aria-invalid');
    $('f-case').hidden = lang !== 'en' && !ABROAD; $('n-card').hidden = !!(v.bad || v.empty); $('n-case').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === S.cs)));
    const w = v.bad || v.empty ? { out: [], note: '' } : ways(v); $('n-lines').replaceChildren(...w.out.map(line)); say($('n-note'), w.note);
    clearTimeout(later); later = setTimeout(() => { const s = bad || (w.out[0] ? w.out[0].k + ': ' + w.out[0].text : ''); if ($('n-live').textContent !== s) $('n-live').textContent = s; }, 1100); return w;
  }
  $('n-in').oninput = () => { S.n = $('n-in').value; keep(); words(); }; $('n-x').onclick = () => { S.n = $('n-in').value = ''; keep(); words(); $('n-in').focus(); };
  $('n-lang').append(...EDU.LANGS.map((l) => el('option', { value: l.code, lang: l.tag || l.code, text: l.native + (l.code === 'en' ? '' : ' (' + l.name + ')') }))); $('f-lang').hidden = ABROAD && EDU.lang === 'en';
  $('n-lang').onchange = () => { S.wl = $('n-lang').value; keep(); words(); }; $('n-case').querySelectorAll('button').forEach((b) => { b.onclick = () => { S.cs = b.dataset.v; keep(); words(); }; });

  /* ---- million and lakh ---- */
  const INDIAN = ['lakh', 'crore', 'lakhcrore'], unitFmt = (u) => (INDIAN.includes(u) || (u === 'thousand' && LAKH) ? COMMAS_IN : LAKH ? COMMAS : HOME), ONE = { lakh: 'one_lakh', crore: 'one_crore', lakhcrore: 'one_lc' };
  const withUnit = (v, u) => (v.int === '1' && !v.dec && !v.neg && ONE[u] ? t(ONE[u]) : N.fig(v, unitFmt(u)) + ' ' + t('w_' + u));
  let M = null;
  function million() {
    $('m-in').classList.toggle('long', S.m.length > 8);
    const v = read(S.m), V = v.bad || v.empty ? null : v.unit ? v : N.shift(v, N.POW[S.u]), long = V && V.int.length > N.MAXD, bad = long ? 'long' : v.bad; M = null;
    say($('m-msg'), bad ? t(bad === 'long' ? 'err_big' : 'e_text', { n: '2.5' }) : ''); if (bad) $('m-in').setAttribute('aria-invalid', 'true'); else $('m-in').removeAttribute('aria-invalid');
    const ok = V && !long; $('m-res').hidden = $('m-full').hidden = $('m-more').hidden = !ok; if (!ok) return;
    const all = N.units(V), from = v.unit ? '' : S.u, amt = (u) => N.shift(V, -N.POW[u]), up = (u, other) => (u === from ? other : u), a = up(all.bestIn, 'lakh'), b = up(all.bestIntl, 'million');
    const goal = v.unit ? [a, b] : INDIAN.includes(from) ? [b] : from === 'thousand' ? [a, b] : [a], src = from ? withUnit(v, from) : N.fig(V, LAKH ? COMMAS_IN : HOME), res = [...new Set(goal)].map((u) => withUnit(amt(u), u));
    $('m-eq').replaceChildren(el('small', {}, bdi(src + ' =')), ...res.flatMap((s, i) => [i ? el('br') : '', bdi((i ? '= ' : '') + s)]));
    M = { V, text: src + ' = ' + res.join(' = '), res };
    const f1 = N.fig(V, COMMAS_IN), f2 = LAKH ? N.fig(V, COMMAS) : home(V); $('m-lines').replaceChildren(...[...(LAKH ? [] : [{ id: 'mout', k: t('r_intl'), text: f2, cls: 'nw-num' }]), { id: 'min', k: t('r_in'), text: f1, cls: 'nw-num' }, ...(LAKH && f1 !== f2 ? [{ id: 'mout', k: t('r_intl'), text: f2, cls: 'nw-num' }] : [])].map(line));
    const rest = ['lakhcrore', 'crore', 'lakh', 'thousand', 'million', 'billion', 'trillion'].filter((u) => u !== from && !goal.includes(u)).map((u) => [u, amt(u)]).filter(([, x]) => x.int !== '0' || /^0{0,2}[1-9]/.test(x.dec));
    $('m-list').replaceChildren(...rest.map(([u, x]) => el('li', {}, bdi(withUnit(x, u))))); $('m-more').hidden = !rest.length;
  }
  function table() {
    const g = (n) => N.fig(N.make(false, n, ''), HOME), w = (n, u) => g(n) + ' ' + t('w_' + u), eq = (...a) => el('li', {}, ...a.flatMap((s, i) => [i ? ' = ' : '', bdi(s)]));
    $('m-tab').replaceChildren(eq(t('one_lakh'), w('100', 'thousand')), eq(w('10', 'lakh'), w('1', 'million')), eq(t('one_crore'), w('100', 'lakh'), w('10', 'million')), eq(w('100', 'crore'), w('1', 'billion')), eq(t('one_lc'), w('1', 'trillion')));
  }
  function units() { $('m-unit').replaceChildren(...UNITS.map((u) => el('option', { value: u, text: t('w_' + u) }))); $('m-unit').value = S.u; }
  $('m-in').oninput = () => { S.m = $('m-in').value; keep(); million(); }; $('m-unit').onchange = () => { S.u = $('m-unit').value; keep(); million(); }; $('m-copy').onclick = () => { if (M) EDU.copy(M.text); };
  $('m-go').onclick = () => { if (!M) return; S.n = $('n-in').value = home(M.V); keep(); words(); EDU.pane.reveal($('s-words')); part.leave('v_words'); window.scrollTo(0, 0); $('n-in').focus({ preventScroll: true }); $('n-in').blur(); };

  /* ---- Roman numerals ---- */
  let RES = '';
  const howOf = (p) => el('li', {}, el('b', { class: 'nw-rom' }, rom(p.r, '')), ' = ' + (p.how ? p.how + ' = ' : '') + p.v);
  function roman() {
    $('r-in').classList.toggle('long', S.r.length > 13);
    const raw = N.digits(S.r).trim(), num = /\d/.test(raw), box = $('r-in'); let msg = '', n = 0, r = ''; RES = '';
    if (num) { const v = read(raw); if (v.bad || v.neg || v.dec || v.int.length > 4 || !(Number(v.int) > 0) || Number(v.int) > 3999) msg = t('e_range'); else { n = Number(v.int); r = N.roman(n); } }
    else if (raw) { const u = N.unroman(raw); n = u.n || 0; r = u.r || ''; if (u.why) msg = (u.why === 'big' ? t('e_range') : t('e_' + u.why, { c: u.ch })) + (n ? ' ' + t('e_fix', { n, r }) : ''); }
    say($('r-msg'), msg); if (msg) box.setAttribute('aria-invalid', 'true'); else box.removeAttribute('aria-invalid');
    $('r-res').hidden = $('r-how').hidden = !n; $('r-clock').hidden = n !== 4; const big = $('r-big'); big.className = 'nw-big no-i18n' + (r.length > 9 ? ' long' : ''); if (!n) { big.textContent = ''; return; }
    RES = num || msg ? r : String(n); big.replaceChildren(...(num || msg ? [rom(r)] : [bdi(String(n), 'nw-num')])); $('r-parts').replaceChildren(...N.parts(n).map(howOf));
  }
  const type = (c) => { const b = $('r-in'); if (c && /\d/.test(N.digits(b.value))) b.value = ''; b.value = c ? (b.value + c).slice(0, 40) : [...b.value].slice(0, -1).join(''); S.r = b.value; keep(); roman(); };
  $('r-keys').append(...Object.entries(N.VAL).map(([c, v]) => el('button', { type: 'button', 'aria-label': c + ', ' + v, onclick: () => type(c) }, el('b', { class: 'nw-rom', text: c }), el('small', { text: String(v) }))), el('button', { type: 'button', class: 'nw-del', id: 'r-del', text: '\u232b', onclick: () => type('') }));
  $('r-in').oninput = () => { S.r = $('r-in').value; keep(); roman(); }; $('r-x').onclick = () => { $('r-in').value = S.r = ''; keep(); roman(); $('r-in').focus(); }; $('r-copy').onclick = () => { if (RES) EDU.copy(RES); };

  let DATE = '';
  function date() {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec($('d-in').value), ok = m && Number(m[1]) > 0 && Number(m[1]) < 4000; DATE = ''; $('d-copy').hidden = !ok; $('d-say').textContent = ''; if (!ok) { $('d-big').textContent = ''; return; }
    const [y, mo, d] = m.slice(1).map(Number), list = (EDU.mdy ? [mo, d, y] : [d, mo, y]).map(N.roman); DATE = list.join('.');
    $('d-big').replaceChildren(el('span', { class: 'nw-rom', dir: 'ltr' }, el('span', { 'aria-hidden': 'true' }, ...list.flatMap((x, i) => [i ? el('wbr') : '', x + (i < 2 ? '.' : '')])), el('span', { class: 'sr', text: list.map((x) => [...x].join(' ')).join(', ') })));
    try { const x = new Date(2000, mo - 1, d); x.setFullYear(y); $('d-say').textContent = new Intl.DateTimeFormat(ABROAD && EDU.lang === 'en' ? EDU.tag : EDU.langInfo(EDU.lang).tag, { day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn' }).format(x); } catch (e) { }
  }
  $('d-in').oninput = $('d-in').onchange = date; $('d-copy').onclick = () => { if (DATE) EDU.copy(DATE); };
  { const d = new Date(), p = (x) => String(x).padStart(2, '0'); $('d-in').value = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }

  /* ---- the chart ---- */
  const chart = () => Array.from({ length: 100 }, (x, i) => el('li', { class: i % 10 === 9 ? 'ten' : '' }, el('span', { class: 'nw-num', text: String(i + 1) }), rom(N.roman(i + 1)))), seven = () => Object.entries(N.VAL).map(([c, v]) => el('span', {}, el('b', { class: 'nw-rom', text: c }), ' = ' + v));
  $('c-list').append(...chart()); $('c-seven').append(...seven());
  $('c-print').onclick = () => {
    $('sheet').replaceChildren(el('h2', { text: t('c_title') }), el('ul', { class: 'nw-chart no-i18n' }, ...chart()), el('p', { class: 'nw-seven no-i18n' }, ...seven()), el('p', { class: 'foot no-i18n', text: location.hostname || '' }));
    document.body.classList.add('nw-paper'); setTimeout(() => window.print(), 60);
  };
  window.addEventListener('afterprint', () => { document.body.classList.remove('nw-paper'); $('sheet').replaceChildren(); });

  /* ---- ten questions, without a clock ---- */
  const Q = { list: [], i: 0, right: 0, missed: [], chosen: null };
  const face = (n, to) => (to === 'roman' ? rom(N.roman(n)) : el('span', { class: 'nw-num', text: String(n) }));
  /* a sentence with one number or numeral in it, marked */
  const ask = (key, k, node) => { const [a, b] = t(key, { [k]: '\u0001' }).split('\u0001'); return [a, node, b || '']; };
  function fresh() { Q.list = N.quiz(Number(S.max), 10, Math.random); Q.i = Q.right = 0; Q.missed = []; Q.chosen = null; question(); }
  function question(focus) {
    const q = Q.list[Q.i], end = !q; $('q-no').textContent = end ? '' : t('q_n', { n: Q.i + 1, k: Q.list.length }); $('q-say').replaceChildren(); $('q-next').hidden = !end && Q.chosen === null; $('q-next').textContent = t(end ? 'q_new' : Q.i === Q.list.length - 1 ? 'next' : 'next_q');
    if (end) {
      $('q-ask').textContent = t('quiz_result', { score: Q.right, total: Q.list.length }); $('q-ans').replaceChildren(); $('q-ans').hidden = true;
      if (Q.missed.length) $('q-say').append(el('p', {}, el('b', { text: t('q_again') })), el('ul', { class: 'nw-parts no-i18n' }, ...Q.missed.map((n) => el('li', {}, String(n) + ' = ', rom(N.roman(n)))))); if (focus) $('q-ask').focus({ preventScroll: true }); return;
    }
    $('q-ans').hidden = false; $('q-ask').replaceChildren(...(q.to === 'roman' ? ask('q_rom', 'n', face(q.n, 'num')) : ask('q_num', 'r', face(q.n, 'roman'))));
    $('q-ans').replaceChildren(...q.opts.map((n) => el('button', { type: 'button', 'data-n': String(n), onclick: () => answer(n) }, face(n, q.to)))); if (focus) $('q-ask').focus({ preventScroll: true }); if (Q.chosen !== null) marked();
  }
  function answer(n) { if (Q.chosen !== null) return; const q = Q.list[Q.i]; Q.chosen = n; if (n === q.n) Q.right++; else Q.missed.push(q.n); marked(); $('q-next').focus({ preventScroll: true }); }
  function marked() {
    const q = Q.list[Q.i], ok = Q.chosen === q.n; $('q-ans').querySelectorAll('button').forEach((b) => { const n = Number(b.dataset.n); b.disabled = true; b.className = n === q.n ? 'good' : n === Q.chosen ? 'badly' : 'off'; if (n === q.n || n === Q.chosen) b.prepend((n === q.n ? '\u2713' : '\u2717') + ' '); });
    $('q-say').replaceChildren(el('p', {}, el('b', { text: t(ok ? 'correct' : 'wrong') }), ' ', el('span', { class: 'no-i18n', dir: 'ltr' }, q.n + ' = ', rom(N.roman(q.n))), el('br'), el('span', { class: 'no-i18n', dir: 'ltr' }, ...N.parts(q.n).flatMap((p, i) => [i ? ', ' : '', rom(p.r), ' = ' + p.v])))); $('q-next').hidden = false;
  }
  $('q-next').onclick = () => { if (!Q.list[Q.i]) { fresh(); $('q-ask').focus({ preventScroll: true }); return; } Q.i++; Q.chosen = null; question(true); };
  $('q-max').value = S.max; $('q-max').onchange = () => { S.max = $('q-max').value; keep(); fresh(); };

  /* ---- the whole page, again after a change of the language ---- */
  function draw() {
    $('n-lang').value = wordsLang(); $('f-lang').hidden = ABROAD && EDU.lang === 'en'; $('r-del').setAttribute('aria-label', t('r_del')); units(); table(); words(); million(); roman(); date(); question();
  }
  $('n-in').value = S.n; $('m-in').value = S.m; $('r-in').value = S.r; if (!ABROAD) $('t-chart').href = EDU.pageHref('charts/numbers-1-to-100/');
  ['n-in', 'm-in', 'r-in'].forEach((i) => { $(i).addEventListener('focus', () => $(i).select()); $(i).addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) $(i).blur(); }); });
  Q.list = N.quiz(Number(S.max), 10, Math.random); draw(); EDU.onLang(draw);
  const part = EDU.part(VIEW); EDU.part({ chart: 1 }, () => { EDU.pane.reveal($('chart')); setTimeout(() => $('chart').scrollIntoView({ block: 'center' }), 60); });
  window.__appTest = { N, S, ways: (s) => ways(read(s)), quiz: Q };
})();
