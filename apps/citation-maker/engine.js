/* Citation & Reference Maker (apps/citation-maker): the rules of the styles, without any page. window.CITE.
   A reference is a list of pieces [text, italic]. The rules are written in our own words after the free pages of the style bodies and of university libraries
   (APA Style, MLA Style Center, IEEE Author Center, US National Library of Medicine; for Chicago 18 and Harvard "Cite them right": university library guides).
   A source is one flat object of texts:
   { type, by, ed, tr (names, one on each line), orgs {name: true|false}, title, cont, pub, place, y, m, d, edn, vol, iss, pp, doi, url, acc (yyyy-mm-dd), num, deg, dept, db, ver, me, isEd, asis, keep [words] } */
(function (root) {
  'use strict';
  const TYPES = ['book', 'chapter', 'web', 'journal', 'news', 'video', 'report', 'thesis', 'law', 'ai'];
  const STYLES = ['apa', 'mla', 'chi', 'chd', 'har', 'ieee', 'van', 'sch'];
  const TEXT = { title: 600, cont: 300, pub: 200, place: 120, y: 16, edn: 60, vol: 24, iss: 24, pp: 60, doi: 300, url: 1500, acc: 10, num: 160, dept: 160, db: 120, ver: 60, me: 80 }, NAMES = { by: 8000, ed: 3000, tr: 1000 };
  const EN = '\u2013', LQ = '\u201c', RQ = '\u201d', LS = '\u2018', RS = '\u2019';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], SEASONS = { 21: 'Spring', 22: 'Summer', 23: 'Fall', 24: 'Winter' };
  const s = (v) => (typeof v === 'string' ? v : typeof v === 'number' && isFinite(v) ? String(v) : '').replace(/[\u202a-\u202e\u2066-\u2069\u200b\ufeff]/g, '').replace(/[\u0000-\u0009\u000b-\u001f]+/g, ' ');
  const one = (v) => s(v).replace(/\s+/g, ' ').trim(), low = (v) => v.toLowerCase(), same = (a, b) => !!a && !!b && low(one(a)).replace(/[^\p{L}\p{N}]/gu, '') === low(one(b)).replace(/[^\p{L}\p{N}]/gu, '');

  /* ================= clean source ================= */
  function tidy(v) {
    v = v && typeof v === 'object' ? v : {}; const x = { type: TYPES.includes(v.type) ? v.type : 'book' };
    for (const k in NAMES) x[k] = s(v[k]).slice(0, NAMES[k]).split(/\n/).map(one).filter(Boolean).join('\n');
    for (const k in TEXT) x[k] = one(v[k]).slice(0, TEXT[k]);
    x.y = x.y.replace(/^(n\.? ?d\.?|no date|nd)$/i, ''); x.pp = x.pp.replace(/^pp?\.\s*/i, '').replace(/\s*[\u2010-\u2015\u2212]\s*|\s*-+\s*/g, '-'); x.acc = /^\d{4}-\d\d-\d\d$/.test(x.acc) ? x.acc : '';
    { const D = /^(?:https?:\/\/)?(?:dx\.)?doi\.org\/(10\.\S+)$/i; x.doi = x.doi.replace(/^doi\s*:?\s*/i, '').replace(D, '$1').replace(/[.,;]+$/, ''); const u = D.exec(x.url); if (u && !x.doi) { x.doi = u[1]; x.url = ''; } }
    if (x.url && !/^[a-z][a-z0-9+.-]*:/i.test(x.url) && /^[\w-]+(\.[\w-]+)+/.test(x.url)) x.url = 'https://' + x.url;
    const m = Math.floor(Number(v.m)) || 0, d = Math.floor(Number(v.d)) || 0; x.m = (m >= 1 && m <= 12) || SEASONS[m] ? m : 0; x.d = x.m && x.m < 13 && d >= 1 && d <= 31 ? d : 0;
    x.deg = ['phd', 'ma', 'ba'].includes(v.deg) ? v.deg : 'phd'; x.isEd = v.isEd === true; x.asis = v.asis === true;
    x.keep = [...new Set((Array.isArray(v.keep) ? v.keep : []).filter((k) => typeof k === 'string').map((k) => low(k)))].slice(0, 60);
    x.orgs = {}; { const o = v.orgs && typeof v.orgs === 'object' ? v.orgs : {}, lines = [x.by, x.ed, x.tr].join('\n'); Object.keys(o).slice(0, 80).forEach((k) => { const n = one(k); if (typeof o[k] === 'boolean' && n && lines.includes(n)) x.orgs[n] = o[k]; }); }
    return x;
  }

  /* ================= names ================= */
  const ORG = /\b(universit\w*|college|school|institut\w*|ministry|department|government|council|commission|committee|board|bank|association|society|foundation|trust|organi[sz]ation|agency|bureau|authority|centre|center|corporation|company|ltd|limited|inc|pvt|group|union|nations|academy|federation|forum|museum|library|press|news|times|services?|network|laborator\w*|labs?|office|parliament|congress|assembly|court|club|channel|project|division|directorate|secretariat|programme|program|fund|hospital|clinic|archives?|gallery|alliance|consortium|coalition|initiative|panel|survey|mission|embassy|republic|police|army|navy|railways?|airlines|airways|industries|technologies|systems|solutions|software|studios?|productions|publishers|publishing|publications|prakashan|books|media|radio|television|magazine|gazette|tribune|chronicle|review|journal|weekly|today|express|encyclop\w*|britannica|dictionar\w*|wikipedia|international|national|global|geographic|research|education|learning|sciences?|studies|statistics|rights|wildlife|team|collective|collaborat\w*|investigators|parishad|sabha|samiti|sangh|sangathan|vidyalaya|vishwavidyalaya|vidyapeeth|akademi|sansthan|mantralaya|aayog|ayog|ashram|editors|editorial|staff)\b/i;
  /* family names that are also such words (Frank Press, B. P. Mandal is no organisation at all): with a first letter, or before a comma, they are a person's name */
  const WEAK = /^(press|court|bank|trust|board|club|group|staff|times|union|college|school|gallery|review|journal|today|express|learning|science|studies|research|books|mission|media|news|council|office|library|company|channel|forum|division|fund|national|international|global|project|team|weekly|survey|panel)$/i, SEVA = /\b(seva|mahila|mitra|shikshan|prasarak|sanshodhak|sahitya|utsav|vikas|kala|kreeda|krida|yuva|yuvak|vidya|sanskrutik|granth\w*|lekhak|kamgar|shetkari)\s+mandals?\b|\bprasar bharati\b/i, SIGN = /(^|\s)(NCERT|CBSE|CISCE|ICSE|UGC|AICTE|UNESCO|UNICEF|UNDP|UNEP|UNHCR|WHO|FAO|ILO|IMF|WTO|WWF|NATO|NASA|ESA|ISRO|DRDO|CSIR|ICAR|ICMR|IIT|IIM|IISC|AIIMS|RBI|SEBI|NITI|BBC|CNN|NDTV|NPR|PBS|MIT|IEEE|IPCC|OECD|OXFAM|CRY)(?=\s|$)/;
  const INI = /^(?:\p{Lu}\.-?)+$|^\p{Lu}$|^(?:\p{Lu}\.?-)+\p{Lu}\.?$/u, SUF = /^(jr|sr)\.?$|^(ii|iii|iv|2nd|3rd|4th)$/i, PART = /^(van|von|der|den|de|da|di|del|della|dos|das|du|la|le|bin|binti|ibn|al|ter|ten|zu|af|av)$/;
  const HON = /^(Dr|Prof|Professor|Mr|Mrs|Ms|Miss|Shri|Smt)\.?\s+(?=\S)/;
  const autoOrg = (n) => {
    n = n.replace(/,?\s+(2nd|3rd|4th)$/i, ''); const w = n.split(/[\s,]+/).filter(Boolean);
    if (ORG.test(n)) { const c = n.split(/\s*,\s*/), hit = w.filter((q) => ORG.test(q)); if (!(hit.length === 1 && WEAK.test(hit[0]) && w.length < 5 && !/^the /i.test(n) && ((c.length === 2 && c[0] === hit[0]) || (hit[0] === w[w.length - 1] && w.slice(0, -1).some((q) => INI.test(q)))))) return true; }
    return SEVA.test(n) || SIGN.test(n) || /\s(of|for|with|without|the)\s/i.test(n) || /\s(in|on|to|at|from)\s(?!['\u2019])/.test(n) || /\S\sIndia$/.test(n) || /^\p{Lu}{3,}$/u.test(n) || /[@\d]|\.(com|org|in|net|gov|edu)\b/i.test(n) || /^the /i.test(n);
  };
  const caps = (w) => /^\p{Lu}{2,3}$/u.test(w);
  function person(n) {
    let q = n.replace(HON, '').replace(HON, ''), suf = '';
    const c = q.split(/\s*,\s*/).filter(Boolean);
    if (c.length > 1) { if (SUF.test(c[c.length - 1])) suf = c.pop(); if (c.length > 1) return { l: c[0], f: full(c.slice(1).join(' ')), s: suffix(suf) }; q = c[0]; }
    const w = q.split(' ').filter(Boolean); if (w.length > 2 && !suf && SUF.test(w[w.length - 1])) suf = w.pop();
    if (w.length < 2) return { l: w[0] || q, f: '', s: suffix(suf) };
    const mixed = w.some((t) => /\p{Ll}/u.test(t)), ini = (t) => INI.test(t) || (mixed && caps(t));
    let k = w.length; while (k > 1 && ini(w[k - 1])) k--;
    if (k < w.length && !ini(w[0])) return { l: w.slice(0, k).join(' '), f: full(w.slice(k).join(' ')), s: suffix(suf) };          /* Ramanujan A. K. */
    let i = w.length - 1; while (i > 1 && PART.test(w[i - 1])) i--;
    return { l: w.slice(i).join(' '), f: full(w.slice(0, i).join(' ')), s: suffix(suf) };
  }
  const suffix = (x) => (!x ? '' : /^jr/i.test(x) ? 'Jr.' : /^sr/i.test(x) ? 'Sr.' : /^\d/.test(x) ? low(x) : x.toUpperCase());
  /* J.K., JK, J K -> J. K. */
  function full(f) { return f.split(' ').filter(Boolean).map((t) => (/^(\p{Lu}\.){2,}$/u.test(t) ? t.replace(/\.(?=.)/g, '. ') : /^\p{Lu}$/u.test(t) ? t + '.' : caps(t) ? [...t].join('. ') + '.' : t)).join(' '); }
  function initials(f, mode) {
    const o = f.split(' ').filter(Boolean).map((t) => t.split('-').filter(Boolean).map((p) => { const ch = [...p][0]; if (low(ch) === ch.toUpperCase()) return p; return ch.toUpperCase() + (mode === 'van' ? '' : '.'); }).join(mode === 'van' ? '' : '-'));
    return o.some((t) => t.length > 3 && low(t) === t.toUpperCase()) ? o.join(' ') : o.join(mode === 'van' || mode === 'har' ? '' : ' ');
  }
  /* "Asha Verma, Ravi Das": two people, not a family name and a first name */
  const two = (c) => c.length === 2 && ((/\s/.test(c[0]) && c[0].split(' ').some((t) => INI.test(t))) || c.every((p) => p.split(' ').length > 1 && !p.split(' ').some((t) => INI.test(t) || caps(t) || PART.test(t))));
  /* "Verma et al.": names are missing; said to the person, never printed */
  const LESS = /(?:^|\s*,?\s+)(?:et\.? ?al\.?|(?:and|&) others|others)\s*$/i, less = (x) => [x.by, x.ed, x.tr].some((v) => String(v || '').split('\n').some((l) => LESS.test(l)));
  /* one text, one name on each line (also "A and B", "A; B", "A, B., & C, D.") -> [{l, f, s, o, raw}] */
  function names(text, orgs, asOrg) {
    const out = []; orgs = orgs || {};
    const org = (n) => (n in orgs ? orgs[n] : asOrg || autoOrg(n)), put = (n) => { n = one(n).replace(/\s*\((eds?|editors?)\.?\)\s*/i, '').replace(/^[,;&]+|[,;&]+$/g, '').trim(); if (!n) return; out.push(org(n) ? { l: n, f: '', s: '', o: true, raw: n } : { ...person(n), o: false, raw: n }); };
    String(text || '').split('\n').map((v) => one(one(v).replace(LESS, ''))).filter(Boolean).forEach((line) => {
      if (orgs[line] === false || org(line)) return put(line);
      line.split(/\s*;\s*/).forEach((part) => part.split(/\s*,?\s+(?:and|&)\s+|\s*&\s*/i).forEach((q) => {
        const c = q.split(/\s*,\s*/).filter(Boolean); if ((c.length <= 2 && !two(c)) || (c.length === 3 && SUF.test(c[2]))) return put(q);
        if (c.length % 2 === 0 && c.every((t, i) => i % 2 === 0 || t.split(' ').every((z) => INI.test(z) || caps(z)))) { for (let i = 0; i < c.length; i += 2) put(c[i] + ', ' + c[i + 1]); return; }
        c.forEach(put);
      }));
    });
    return out.slice(0, 200);
  }
  const people = (x) => ({ a: names(x.by, x.orgs, x.type === 'video' || x.type === 'ai'), e: names(x.ed, x.orgs), t: names(x.tr, x.orgs) });
  const first = (n) => (n.f ? n.f + ' ' : '') + n.l + (n.s ? (/^\d|^I/.test(n.s) ? ' ' : ', ') + n.s : ''), inv = (n) => n.l + (n.f ? ', ' + n.f : '') + (n.s ? ', ' + n.s : ''), iniFirst = (n, m) => { const i = initials(n.f, m); return (i ? i + ' ' : '') + n.l + (n.s ? ' ' + n.s : ''); };
  const iniLast = (n, m) => { const i = initials(n.f, m); return n.l + (i ? ', ' + i : '') + (n.s ? ', ' + n.s : ''); }, van = (n) => (n.o ? n.l : [n.l, initials(n.f, 'van'), n.s.replace(/\.$/, '').replace(/^III$/, '3rd').replace(/^II$/, '2nd').replace(/^IV$/, '4th')].filter(Boolean).join(' '));
  /* "A", "A and B", "A, B and C", "A, B, and C" */
  const and = (l, w, serial) => (l.length < 2 ? l.join('') : l.length === 2 ? l[0] + ' ' + w + ' ' + l[1] : l.slice(0, -1).join(', ') + (serial ? ', ' : ' ') + w + ' ' + l[l.length - 1]);

  /* ================= capitals in titles ================= */
  const KNOWN = new Set(('i india indian indians bharat hindu hindus hinduism hindi hindustani urdu tamil tamils telugu marathi bengali bengal gujarati gujarat punjabi punjab kannada malayalam odia odisha assamese sanskrit prakrit pali vedic vedas veda upanishads upanishad ramayana mahabharata gita bhagavad purana puranas islam islamic muslim muslims christian christians christianity buddhist buddhists buddhism sikh sikhs sikhism jain jains jainism jewish judaism bible quran gandhi nehru tagore ambedkar patel bose tilak vivekananda aurobindo kabir tulsidas kalidasa ashoka akbar shivaji mughal mughals maratha marathas maurya gupta chola delhi mumbai bombay kolkata calcutta chennai madras bengaluru bangalore hyderabad pune ahmedabad jaipur lucknow varanasi kerala karnataka maharashtra rajasthan bihar assam kashmir goa himalaya himalayas himalayan ganga ganges yamuna indus deccan bollywood ' +
    'asia asian africa african europe european america american americans americas australia australian antarctica arctic atlantic pacific mediterranean england english britain british scotland scottish ireland irish wales welsh france french germany german germans italy italian spain spanish portugal portuguese greece greek greeks rome roman romans russia russian soviet china chinese japan japanese korea korean pakistan pakistani bangladesh nepal nepali lanka lankan tibet tibetan afghanistan iran iranian iraq israel palestine arab arabs arabic arabia egypt egyptian turkey turkish canada canadian mexico mexican brazil brazilian argentina chile cuba caribbean nigeria nigerian kenya ghana ethiopia uganda zaire rwanda vietnam vietnamese thailand indonesia malaysia singapore philippines york london paris berlin tokyo beijing moscow washington california texas chicago boston oxford cambridge harvard manchester persian latin hebrew dutch swedish norwegian danish finnish polish hungarian austrian swiss vienna victorian elizabethan ' +
    'january february march april june july august september october november december monday tuesday wednesday thursday friday saturday sunday shakespeare darwin einstein newton marx marxist freud plato aristotle socrates austen dickens homer dante hamlet macbeth everest mount google facebook youtube twitter instagram whatsapp wikipedia microsoft android chatgpt bitcoin jesus christ krishna rama shiva buddha allah nobel olympic olympics parkinson alzheimer covid').split(' '));
  ('chandigarh nagpur surat indore bhopal patna kanpur agra amritsar mysore mysuru kochi cochin visakhapatnam jharkhand chhattisgarh uttarakhand haryana manipur mizoram nagaland tripura meghalaya sikkim telangana ladakh jammu puducherry pondicherry andaman nicobar lakshadweep brahmaputra godavari kaveri narmada gurugram srinagar shimla darjeeling ayodhya mathura vrindavan hampi ajanta ellora harappa harappan mohenjo-daro sindhi konkani maithili zoroastrian parsi parsis sufi sufism gandhian ' +
    'mahatma jawaharlal indira rajiv narendra rabindranath subhas savitribai jyotirao phule periyar premchand ramanujan aryabhata chanakya kautilya patanjali sushruta charaka lakshmibai charles isaac albert karl william george james john henry thomas robert elizabeth napoleon hitler lincoln churchill stalin lenin mandela sherlock ' +
    'finland sweden norway denmark netherlands belgium switzerland austria poland hungary romania bulgaria ukraine ukrainian croatia serbia syria syrian lebanon kuwait qatar yemen oman bahrain bhutan maldives myanmar burma burmese cambodia laos philippines filipino taiwan mongolia kazakhstan uzbekistan algeria morocco tunisia libya sudan somalia tanzania zambia zimbabwe botswana namibia mozambique madagascar congo cameroon senegal colombia peru venezuela ecuador bolivia uruguay paraguay panama jamaica haiti guatemala honduras nicaragua ' +
    'indo anglo afro sino hawaii florida virginia alaska michigan ohio illinois pennsylvania massachusetts seattle detroit philadelphia houston denver miami atlanta toronto montreal vancouver quebec ontario sydney melbourne brisbane dublin edinburgh glasgow liverpool birmingham madrid barcelona lisbon amsterdam brussels geneva zurich milan venice athens istanbul cairo nairobi lagos dubai karachi lahore dhaka kathmandu bangkok hanoi jakarta manila shanghai seoul kyoto osaka baghdad tehran jerusalem mecca medina catholic protestant tiktok linkedin netflix').split(' ').forEach((w) => KNOWN.add(w));
  ['march', 'august', 'turkey', 'polish', 'homer'].forEach((w) => KNOWN.delete(w));
  /* names of two or more words: all their words keep the capital (the longest first) */
  const PHRASES = ('world health organization|great barrier reef|united arab emirates|jammu and kashmir|new south wales|south china sea|first world war|second world war|bay of bengal|subhas chandra bose|' +
    'united states|united kingdom|united nations|european union|african union|soviet union|new delhi|new york|new zealand|new jersey|new mexico|new orleans|new england|new hampshire|new testament|old testament|south africa|south african|south africans|south korea|south korean|north korea|north korean|south america|south american|north america|north american|latin america|latin american|central america|central asia|central asian|south asia|south asian|southeast asia|southeast asian|east asia|east asian|west africa|west african|east africa|east african|north africa|middle east|middle eastern|middle ages|saudi arabia|sri lanka|sri lankan|hong kong|costa rica|puerto rico|el salvador|sierra leone|burkina faso|cape town|los angeles|san francisco|san diego|las vegas|north carolina|south carolina|north dakota|south dakota|west virginia|rhode island|west bengal|east bengal|uttar pradesh|madhya pradesh|andhra pradesh|arunachal pradesh|himachal pradesh|tamil nadu|navi mumbai|' +
    'great britain|northern ireland|great depression|cold war|world war|world bank|white house|supreme court|lok sabha|rajya sabha|red fort|taj mahal|indus valley|arabian sea|red sea|black sea|dead sea|mediterranean sea|indian ocean|atlantic ocean|pacific ocean|arctic ocean|western ghats|eastern ghats|thar desert|sahara desert|great lakes|silk road|roman empire|ottoman empire|british empire|mughal empire|gupta empire|maurya empire|french revolution|russian revolution|american revolution|industrial revolution|green revolution|harry potter|sherlock holmes|bhagat singh|sardar patel|abdul kalam|karl marx|isaac newton|charles darwin|abraham lincoln').split('|').map((p) => p.split(' '));
  const phrased = (w) => { const l = w.map((x) => low(core(x))), on = new Set(); l.forEach((c, i) => PHRASES.forEach((p) => { if (p[0] === c && p.every((q, k) => l[i + k] === q) && !p.some((q, k) => k < p.length - 1 && /[,:;.!?]["'\u2019\u201d)]*$/.test(w[i + k]))) p.forEach((q, k) => { if (!SMALL.has(q)) on.add(i + k); }); })); return on; };
  const ACR = new Set('ncert cbse icse ugc unesco unicef nato nasa isro dna rna hiv aids covid usa uk uae un eu ai gst gdp pdf html css nep iit iim aiims rbi bjp bbc cnn tv ii iii iv vi vii viii ix xi xii xiv xv xvi xix xx xxi'.split(' '));
  const SMALL = new Set('a an the and but or nor for so yet as at by in of on to from with into onto over than via per vs'.split(' ')), SMALL_MLA = new Set([...SMALL, ...'about above across after against along among around before behind below beneath beside besides between beyond during inside near outside past since through throughout toward towards under underneath until upon within without'.split(' ')]);
  const core = (w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').replace(/['\u2019]s$/i, ''), startsNew = (prev, colon) => !prev || (colon ? /[:?!.\u2014][\u201d\u2019"')\]]*$/ : /[?!.\u2014][\u201d\u2019"')\]]*$/).test(prev) && !/\b(vs|dr|mr|mrs|st|no|vol)\.$/i.test(prev);
  const lat = (w) => /[A-Za-z\u00c0-\u024f]/.test(w), inner = (w) => /\p{L}.*\p{Lu}/u.test(core(w)), up1 = (w) => w.replace(/\p{L}/u, (c) => c.toUpperCase()), isUp = (w) => { const m = /\p{L}/u.exec(core(w)); return !!m && m[0] !== low(m[0]); };
  /* how a title is typed: 'caps' ALL CAPITALS, 'title' Every Word, 'sent' Only the first word, '' cannot say */
  function shape(t) {
    const w = String(t).split(' ').filter(lat); if (!w.length) return ''; const letters = w.join('').replace(/[^\p{L}]/gu, ''); if (letters.length > 4 && w.length > 1 && letters === letters.toUpperCase()) return 'caps';
    let n = 0, u = 0; const ph = phrased(w); w.forEach((x, i) => { const c = core(x); if (c.length < 4 || startsNew(w[i - 1], true) || inner(x) || SMALL_MLA.has(low(c)) || KNOWN.has(low(c)) || ph.has(i)) return; n++; if (isUp(x)) u++; });
    if (!n) w.forEach((x, i) => { const c = core(x); if (c.length < 2 || startsNew(w[i - 1], true) || inner(x) || SMALL_MLA.has(low(c)) || KNOWN.has(low(c)) || ph.has(i)) return; n++; if (isUp(x)) u++; });
    return !n ? '' : u / n > .75 ? 'title' : u / n < .4 ? 'sent' : '';
  }
  /* to: 'sent' (capital = also after a colon) or 'title' (small = which little words stay small) */
  function recase(t, to, o) {
    o = o || {}; const sh = shape(t) || (to === 'title' ? 'sent' : ''), changed = []; if (o.asis || !sh || !to) return { t, changed }; if (sh === to) return { t: to === 'sent' && o.colon ? String(t).replace(/(:\s+["'\u201c\u2018(]*)(\p{Ll})(?=\S*(?:\s|$))/gu, (m, a, c, at, all) => (inner(all.slice(at + a.length).split(' ')[0]) ? m : a + c.toUpperCase())) : t, changed };      /* half and half: small letters may go up, nothing is made small */
    const w = String(t).split(' '), keep = new Set(o.keep || []), small = o.small || SMALL, last = w.reduce((a, x, i) => (lat(x) ? i : a), 0), ph = phrased(w);
    const word = (x, i) => {
      if (!lat(x)) return x; const c = low(core(x)), begin = startsNew(w.slice(0, i).filter(Boolean).pop() || '', to === 'sent' ? o.colon : true);
      if (sh === 'caps') { if (ACR.has(c) || (/\d/.test(c) && to !== 'title')) return x; x = low(x); } else if (inner(x) && !/-/.test(core(x))) return x;
      if (to === 'title') { if (sh === 'sent' && isUp(x)) return x; return begin || i === last || !small.has(c) ? x.replace(/(^|[-\u2010\u2013])(\P{L}*)(\p{L}[\p{L}\u2019']*)/gu, (m, a, b, z) => (a && small.has(low(z)) ? m : a + b + up1(z))) : low(x); }
      if ((KNOWN.has(c) || ph.has(i)) && c !== 'i' && !keep.has('-' + c)) return low(x).replace(/(^|-)(\P{L}*)(\p{L})/gu, (m, a, b, z) => (a && !ph.has(i) ? m : a + b + z.toUpperCase())); if (c === 'i') return up1(x);
      const can = /-/.test(x) ? low(x).replace(/\p{L}+/gu, (z) => (KNOWN.has(z) && z !== 'i' ? up1(z) : z)) : low(x); if (begin) return up1(can); const id = core(low(x)); if (!isUp(x) && sh !== 'caps') return x; if (sh === 'title' && /-/.test(x) && x.split('-').some(inner)) return x; changed.push(id); return keep.has(id) ? up1(can) : can;
    };
    return { t: w.map(word).join(' '), changed: [...new Set(changed)] };
  }
  /* straight quotation marks to round ones */
  const curly = (t) => String(t).replace(/(^|[\s([{\u2014\u2013\u2018\u201c/-])"/g, '$1' + LQ).replace(/"/g, RQ).replace(/(^|[\s([{\u2014\u2013\u201c/])'(?=\S)/g, '$1' + LS).replace(/'/g, RS).replace(/(\S) -- (\S)|(\S)---(\S)/g, (m, a, b, c, d) => (a || c) + '\u2014' + (b || d));
  const SENT = { apa: 1, har: 1, van: 1, ieee: 1 }, wants = (st, kind) => (st === 'sch' ? '' : st === 'ieee' && kind === 'book' ? 'title' : SENT[st] ? 'sent' : 'title');
  const kindOf = (x) => (['book', 'report', 'video'].includes(x.type) ? (x.type === 'book' ? 'book' : 'own') : 'part');
  const caseOf = (x, st, field) => (x.type === 'law' || x.type === 'ai' ? { t: x[field], changed: [] } : recase(x[field], wants(st, field === 'cont' || x.type === 'book' || x.type === 'video' ? 'book' : 'part'), { keep: x.keep, asis: x.asis, colon: st === 'apa' || st === 'ieee', small: st === 'mla' ? SMALL_MLA : SMALL }));
  const title = (x, st) => curly(caseOf(x, st, 'title').t), book = (x, st) => curly(caseOf(x, st, 'cont').t);
  /* the words of the titles that lost their capital letter in this style (a name may need it back) */
  const lowered = (x, st) => { const l = [...caseOf(x, st, 'title').changed, ...(x.type === 'chapter' ? caseOf(x, st, 'cont').changed : [])]; return [...new Set(l)].filter((w) => !SMALL.has(w)); };
  const altered = (x, st) => caseOf(x, st, 'title').t !== x.title || (x.type === 'chapter' && caseOf(x, st, 'cont').t !== x.cont);
  const shown = (w, x) => { const all = (x.title + ' ' + x.cont).split(' ').map(core), h = all.find((c) => low(c) === w); return h ? up1(low(h)) : up1(w); };

  /* ================= a reference is put together ================= */
  function W() {
    const p = []; const o = {
      p, t(x, it) { if (x) { const l = p[p.length - 1]; if (l && l[1] === !!it) l[0] += x; else p.push([x, !!it]); } return o; }, i(x) { return o.t(x, true); },
      end() { return p.length ? p[p.length - 1][0].slice(-1) : ''; }, tail() { return p.map((r) => r[0]).join('').slice(-3); },
      dot() { const z = o.tail().trimEnd(); if (z && !/[.?!\u2026][\u201d\u2019]{0,2}$/.test(z)) o.t('.'); return o; }, sp() { if (p.length && !/\s$/.test(o.end())) o.t(' '); return o; }, say(x, it) { return x ? o.dot().sp().t(x, it) : o; }, runs() { const l = p.map((r) => [r[0], r[1]]); while (l.length && !(l[l.length - 1][0] = l[l.length - 1][0].trimEnd())) l.pop(); return l; }
    }; return o;
  }
  const textOf = (runs) => runs.map((r) => r[0]).join('');
  /* a title in quotation marks; end = '.' or ',' goes inside. A quotation inside gets the other marks. */
  function quote(t, end, single) {
    let q = single ? t.replace(/\u2018([^\u2018\u2019]*(?:\p{L}\u2019\p{L}[^\u2018\u2019]*)*)\u2019(?!\p{L})/gu, LQ + '$1' + RQ) : t.replace(/\u201c/g, LS).replace(/\u201d/g, RS);
    if (end && !single) { const m = /\u2019$/.test(q) && (q.match(/\u2018/g) || []).length ? RS : '', base = m ? q.slice(0, -1) : q; if (!(end === '.' && /[.?!]$/.test(base))) q = base + end + m; }
    return (single ? LS : LQ) + q + (single ? RS : RQ);
  }
  const ord = (n) => { const a = n % 100, b = n % 10; return n + (a > 10 && a < 14 ? 'th' : b === 1 ? 'st' : b === 2 ? 'nd' : b === 3 ? 'rd' : 'th'); }, WORDS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
  function edition(v, word) {
    let q = v.replace(/\.$/, '').replace(/\s*\b(edition|edn|ed)\b\.?\s*$/i, '').trim(); if (!q) return ''; const w = WORDS.indexOf(low(q)), n = /^(\d{1,3})(st|nd|rd|th)?$/i.exec(q); if (w === 0 || (n && +n[1] === 1)) return '';
    if (w > 0) return ord(w + 1) + ' ' + word; if (n) return ord(+n[1]) + ' ' + word; if (/^rev(ised|\.)?$/i.test(q)) return 'Rev. ' + word; return up1(q) + ' ' + word;
  }
  /* ---- pages ---- */
  const MORE = /[-,+]|\bff?\b/, isArt = (p) => /^(e\d|art\b|art\.|article\b)/i.test(p), artNo = (p) => p.replace(/^(article|art\.?)\s*(no\.?|number)?\s*/i, '');
  function range(a, b, st) {
    if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return [a, b]; if (b.length < a.length) b = a.slice(0, a.length - b.length) + b; if (a.length !== b.length) return [a, b]; let k = 0; while (k < a.length && a[k] === b[k]) k++; if (k === a.length) return [a, b];
    if (st === 'van') return [a, b.slice(k)]; if (st === 'mla') return [a, a.length < 3 ? b : b.slice(Math.min(k, b.length - 2))];
    if (st === 'chi' || st === 'chd') { const n = +a; if (n < 100 || n % 100 === 0) return [a, b]; return [a, n % 100 < 10 ? b.slice(k) : b.slice(Math.min(k, b.length - 2))]; }
    return [a, b];
  }
  const pages = (p, st) => p.split(/\s*,\s*/).filter(Boolean).map((q) => { const m = /^([^-]+)-([^-]+)$/.exec(q); return m ? range(m[1], m[2], st).join(st === 'mla' || st === 'van' ? '-' : EN) : q; }).join(', ');
  const pLabel = (p, st) => (MORE.test(p) ? 'pp. ' : 'p. ') + pages(p, st), num = (v, w) => (/^[\w./-]*\d[\w./-]*$/.test(v) && !/^no\b/i.test(v) ? w + v : v);
  /* ---- dates ---- */
  const AB = { mla: ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'], ieee: ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'Jun.', 'Jul.', 'Aug.', 'Sep.', 'Oct.', 'Nov.', 'Dec.'], van: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
  const mon = (m, st) => (!m ? '' : SEASONS[m] ? (st === 'mla' ? low(SEASONS[m]) : SEASONS[m]) : (AB[st] || MONTHS)[m - 1]), yr = (y) => y.replace(/(\d)\s*[-\u2013]\s*(\d)/, '$1' + EN + '$2');
  const DMY = (d, st) => [d.d || '', mon(d.m, st), yr(d.y)].filter(Boolean).join(' '), MDY = (d, st) => { const m = mon(d.m, st); return !m ? yr(d.y) : m + (d.d ? ' ' + d.d : '') + (d.y ? (d.d ? ', ' : ' ') + yr(d.y) : ''); }, YMD = (d) => [yr(d.y), mon(d.m, 'van'), d.d || ''].filter(Boolean).join(' '), MD = (d, st) => (d.m ? mon(d.m, st) + (d.d ? ' ' + d.d : '') : '');
  const acc = (x) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(x.acc); return m ? { y: m[1], m: +m[2], d: +m[3] } : null; };
  const link = (x) => (x.doi ? 'https://doi.org/' + x.doi : x.url), bare = (u) => u.replace(/^https?:\/\//i, ''), cap = (t) => t.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
  const DEG = { apa: { phd: 'Doctoral dissertation', ma: 'Master\u2019s thesis', ba: 'Bachelor\u2019s thesis' }, mla: { phd: 'PhD dissertation', ma: 'Master\u2019s thesis', ba: 'Bachelor\u2019s thesis' }, chi: { phd: 'PhD diss.', ma: 'Master\u2019s thesis', ba: 'Bachelor\u2019s thesis' }, har: { phd: 'PhD thesis', ma: 'Master\u2019s thesis', ba: 'Bachelor\u2019s thesis' }, ieee: { phd: 'Ph.D. dissertation', ma: 'Master\u2019s thesis', ba: 'Bachelor\u2019s thesis' }, van: { phd: 'dissertation', ma: 'master\u2019s thesis', ba: 'bachelor\u2019s thesis' } };
  const lawName = (x) => curly(x.title), hasYear = (x) => !!x.y && x.title.includes(x.y);

  /* ---- APA 7 ---- */
  const apaList = (l) => { const n = l.map((q) => (q.o ? q.l : iniLast(q, 'apa'))); return n.length < 2 ? n.join('') : n.length <= 20 ? n.slice(0, -1).join(', ') + ', & ' + n[n.length - 1] : n.slice(0, 19).join(', ') + ', . . . ' + n[n.length - 1]; };
  function apa(x, P, c) {
    const w = W(), T = title(x, 'apa'), whole = ['news', 'web', 'video', 'ai', 'report'].includes(x.type), who = apaList(P.a) + (x.isEd && P.a.length ? (P.a.length > 1 ? ' (Eds.)' : ' (Ed.)') : '');
    if (x.type === 'law') { w.t([lawName(x), curly(x.num)].filter(Boolean).join(', ')); if (x.y && !hasYear(x)) w.t(' (' + yr(x.y) + ')'); if (x.cont) w.t(' (' + x.cont + ')'); w.dot(); return w.t(link(x) ? ' ' + link(x) : ''); }
    const date = x.y ? yr(x.y) + (c.suf || '') + (whole && x.m ? ', ' + MD(x, 'apa') : '') : 'n.d.' + (c.suf ? '-' + c.suf : ''), par = (l) => { l = l.filter(Boolean); return l.length ? ' (' + l.join(', ') + ')' : ''; };
    const ed = edition(x.edn, 'ed.'), vol = x.vol ? 'Vol. ' + x.vol : '', tr = P.t.length ? and(P.t.map((n) => iniFirst(n, 'apa')), '&', true) + ', Trans.' : '', e2 = P.e.length ? and(P.e.map((n) => (n.o ? n.l : iniFirst(n, 'apa'))), '&', true) + (P.e.length > 1 ? ' (Eds.), ' : ' (Ed.), ') : '';
    const head = { book: () => { w.i(T); const a = [ed, vol].filter(Boolean).join(', '), l = [P.e.length ? e2.replace(/ \((Eds?\.)\), $/, ', $1') : '', tr, a].filter(Boolean); if (l.length) w.t(' (' + l.join('; ') + ')'); }, video: () => w.i(T).t(' [Video]'), web: () => w.i(T), report: () => w.i(T).t(par([x.num ? curly(num(x.num, 'Report No. ')) : ''])),
      thesis: () => { const pubd = x.db || link(x); w.i(T).t(par([x.num ? num(x.num, 'Publication No. ') : ''])).t(' [' + (pubd ? DEG.apa[x.deg] + (x.pub ? ', ' + x.pub : '') : 'Unpublished ' + low(DEG.apa[x.deg])) + ']'); },
      ai: () => { if (x.title) w.i(T).t(' [Generative AI chat]'); else w.i(x.cont).t((x.ver ? ' (' + x.ver + ')' : '') + ' [Large language model]'); } }[x.type] || (() => w.t(T));
    if (who) { w.t(who).dot().sp().t('(' + date + '). '); head(); } else { head(); w.dot().sp().t('(' + date + ')'); }
    const by = who, pub = (n) => { if (n && !same(n, by)) w.say(curly(n)); };
    if (x.type === 'book' || x.type === 'report') pub(x.pub);
    if (x.type === 'chapter') { w.dot().sp().t('In ' + e2).i(book(x, 'apa')).t(par([ed, vol, x.pp ? pLabel(x.pp, 'apa') : ''])); pub(x.pub); }
    if (x.type === 'journal' || x.type === 'news') { w.dot().sp().i(curly(x.cont)); if (x.vol || x.iss) { w.t(', '); if (x.vol) w.i(x.vol); if (x.iss) w.t('(' + x.iss + ')'); } if (x.pp) w.t(', ' + (isArt(x.pp) ? 'Article ' + artNo(x.pp) : pages(x.pp, 'apa'))); }
    if (x.type === 'web' || x.type === 'video') pub(x.cont); if (x.type === 'thesis') { if (x.db) w.say(x.db); else if (!link(x)) pub(x.pub); } if (x.type === 'ai' && x.title) w.say(x.cont + (x.ver ? ' (' + x.ver + ')' : ''));
    w.dot(); const u = link(x), a = acc(x); if (u) w.sp().t(!x.y && a && !x.doi ? 'Retrieved ' + MDY(a) + ', from ' + u : u); return w;
  }

  /* ---- MLA 9 ---- */
  const press = (p) => (/\buniversity\b/i.test(p) && /\bpress\b/i.test(p) ? p.replace(/\bUniversity\b/g, 'U').replace(/\bPress\b/g, 'P').replace(/\bU P\b/g, 'UP') : p).replace(/,?\s+(Company|Co\.|Corporation|Corp\.|Inc\.|Ltd\.?|Limited|Pvt\.? Ltd\.?|Private Limited)$/i, ''), mlaList = (l) => (l.length === 1 ? inv(l[0]) : l.length === 2 ? inv(l[0]) + ', and ' + first(l[1]) : l.length ? inv(l[0]) + ', et al.' : ''), mlaBy = (l) => (l.length > 2 ? first(l[0]) + ' et al.' : and(l.map(first), 'and'));
  function mla(x, P, c) {
    const w = W(), T = title(x, 'mla'), u = x.doi ? link(x) : bare(x.url), a = acc(x), own = (x.type === 'book' || x.type === 'report') && P.a.length === 1 && P.a[0].o && same(P.a[0].l, x.pub);
    let who = own || x.type === 'video' || x.type === 'ai' || x.type === 'law' ? '' : mlaList(P.a); if (who && x.isEd) who += P.a.length > 1 ? ', editors' : ', editor'; if (who) w.t(c.again ? '---' + (x.isEd ? who.slice(mlaList(P.a).length) : '') : who).dot().sp();
    const ed = edition(x.edn, 'ed.').replace(/^Rev/, 'rev'), vol = x.vol ? 'vol. ' + x.vol : '', date = x.type === 'journal' || x.type === 'news' || x.type === 'web' || x.type === 'video' || x.type === 'ai' || x.type === 'report' ? DMY(x, 'mla') : yr(x.y), pp = x.pp ? (isArt(x.pp) ? 'article ' + artNo(x.pp) : pLabel(x.pp, 'mla')) : '';
    /* one container: its name in italics, then the parts with commas; a database is a second container and takes the address */
    const box = (name, parts, loc) => { parts = parts.filter(Boolean); if (loc && !x.db && u) parts.push(u); if (name) w.i(curly(name)).t(parts.length ? ', ' : ''); w.t(name || parts[0] === u ? parts.join(', ') : cap(parts.join(', '))); if (loc && x.db) w.dot().sp().i(x.db).t(u ? ', ' + u : ''); w.dot(); if (loc && u && !x.doi && a && !x.y) w.sp().t('Accessed ' + DMY(a, 'mla') + '.'); return w; };
    const by = (l, v) => (l.length ? v + ' ' + mlaBy(l) : '');
    if (x.type === 'law') { if (x.cont) w.t(x.cont).dot().sp(); w.t(lawName(x)).dot().sp(); return box('', [curly(x.num), x.y && !hasYear(x) ? DMY(x, 'mla') : ''], true); }
    if (x.type === 'ai') { if (x.title) w.t(quote(curly(x.title), '') + ' prompt').dot().sp(); return box(x.cont, [x.ver ? (/^(model|version)\b/i.test(x.ver) ? x.ver : 'model ' + x.ver) : '', P.a.map((n) => n.l).join(', '), date], true); }
    if (x.type === 'book' || x.type === 'report') { w.i(T).dot().sp(); return box('', [by(P.t, 'translated by'), by(P.e, 'edited by'), ed, vol, x.type === 'report' && x.num ? curly(num(x.num, 'report no. ')) : '', press(curly(x.pub)), date], true); }
    if (x.type === 'thesis') { w.i(T).dot().sp(); if (x.y) w.t(yr(x.y) + '. '); w.t([press(x.pub).replace(/\bUniversity\b/g, 'U'), DEG.mla[x.deg]].filter(Boolean).join(', ')).dot(); if (x.db) w.sp().i(x.db).t(u ? ', ' + u : '').dot(); else if (u) w.sp().t(u).dot(); return w; }
    w.t(quote(T, '.')).sp();
    if (x.type === 'chapter') return box(book(x, 'mla'), [by(P.t, 'translated by'), by(P.e, 'edited by'), ed, vol, press(curly(x.pub)), date, pp], true);
    if (x.type === 'video') return box(x.cont, [P.a.length ? 'uploaded by ' + and(P.a.map(first), 'and') : '', date], true);
    return box(x.cont, x.type === 'web' ? [date] : [vol, x.iss ? 'no. ' + x.iss : '', date, pp], true);
  }

  /* ---- Chicago 18: bibliography, notes, and author-date ---- */
  const chiList = (l) => { const n = l.map((q, i) => (i ? first(q) : inv(q))); return n.length > 6 ? n.slice(0, 3).join(', ') + ', et al.' : n.length < 2 ? n.join('') : n.length === 2 ? n[0] + ', and ' + n[1] : and(n, 'and', true); }, chiBy = (l) => (l.length > 6 ? first(l[0]) + ' et al.' : and(l.map(first), 'and', true)), noThe = (t) => t.replace(/^The\s+(?=\S)/, '');
  const chiAi = (x) => x.cont + (x.ver ? ' (' + x.ver + ')' : '');
  function chiJournal(w, x, ad, p) {
    const S = ad ? MD({ m: x.m }, '') : MDY({ m: x.m, y: x.y }, ''), pg = p ? pages(p, 'chi') : ''; w.i(noThe(curly(x.cont)));
    if (ad) { if (x.vol) w.t(' ' + x.vol + (x.iss ? ' (' + x.iss + ')' : S ? ' (' + S + ')' : '')); else if (x.iss) w.t(', no. ' + x.iss + (S ? ' (' + S + ')' : '')); else if (S) w.t(' (' + S + ')'); }
    else { if (x.vol) w.t(' ' + x.vol + (x.iss ? ', no. ' + x.iss : '')); else if (x.iss) w.t(', no. ' + x.iss); if (S || x.y) w.t(' (' + (S || yr(x.y)) + ')'); }
    if (pg) w.t(': ' + artNo(pg)); return w;
  }
  function chi(x, P, c, ad) {
    const w = W(), T = title(x, 'chi'), Y = x.y ? yr(x.y) + (ad && c.suf ? c.suf : '') : 'n.d.' + (ad && c.suf ? '-' + c.suf : ''), a = acc(x), u = link(x); let who = chiList(P.a); if (who && x.isEd) who += P.a.length > 1 ? ', eds.' : ', ed.';
    const paper = x.type === 'news' && !who && x.cont, fin = () => { if (u) w.say(u); return w.dot(); }, head = (f) => { if (paper) { w.i(noThe(curly(x.cont))).dot().sp(); if (ad) w.t(Y).dot().sp(); return f(); } if (who) { w.t(who).dot().sp(); if (ad) w.t(Y).dot().sp(); f(); } else { f(); if (ad) w.dot().sp().t(Y); } };
    const ed = edition(x.edn, 'ed.'), day = ad ? MD(x, '') : MDY(x, ''), seen = !x.y && a && u && !x.doi ? 'Accessed ' + MDY(a) : '';
    if (x.type === 'law') { w.t([lawName(x), curly(x.num)].filter(Boolean).join(', ')); if (x.y && !hasYear(x)) w.t(' (' + yr(x.y) + ')'); if (x.cont) w.t(' (' + x.cont + ')'); return fin(); }
    if (x.type === 'ai') { w.t(P.a.length ? who : x.cont).dot().sp(); if (ad) w.t(Y).dot().sp(); if (x.title) w.t('Response to ' + quote(curly(x.title), '.')).sp(); w.t([P.a.length || x.title ? chiAi(x) : '', day].filter(Boolean).join(', ')); return fin(); }
    if (x.type === 'book' || x.type === 'report') { head(() => w.i(T)); if (ed) w.say(ed); if (x.vol) w.say('Vol. ' + x.vol); if (x.type === 'report' && x.num) w.say(curly(num(x.num, 'Report No. '))); if (P.t.length) w.say('Translated by ' + chiBy(P.t)); if (P.e.length) w.say('Edited by ' + chiBy(P.e)); w.say(ad ? curly(x.pub) : [curly(x.pub), x.type === 'report' && x.m ? MDY(x) : Y].filter(Boolean).join(', ')); return fin(); }
    head(() => w.t(quote(T, '.')));
    if (x.type === 'chapter') { w.dot().sp().t('In ').i(book(x, 'chi')); if (ed) w.t(', ' + low(ed)); if (x.vol) w.t(', vol. ' + x.vol); if (P.e.length) w.t(', edited by ' + chiBy(P.e)); if (P.t.length) w.t(', translated by ' + chiBy(P.t)); w.say(ad ? curly(x.pub) : [curly(x.pub), Y].filter(Boolean).join(', ')); return fin(); }
    if (x.type === 'journal') { w.dot().sp(); chiJournal(w, x, ad, x.pp); return fin(); }
    if (x.type === 'news') { if (paper) w.say(day); else { w.dot().sp().i(noThe(curly(x.cont))); if (day) w.t(', ' + day); } if (seen) w.say(seen); return fin(); }
    if (x.type === 'web') { if (x.cont && !same(x.cont, who)) w.say(curly(x.cont)); if (day) w.say(day); if (seen) w.say(seen); return fin(); }
    if (x.type === 'video') { w.say([x.cont, day].filter(Boolean).join(', ')).say('Video'); if (seen) w.say(seen); return fin(); }
    w.say([DEG.chi[x.deg], x.pub, ad ? '' : Y].filter(Boolean).join(', ')); if (x.db) w.say(x.db + (x.num ? ' (' + x.num + ')' : '')); return fin();
  }
  /* the note under the text: the full one, for the first time */
  function chiNote(x, P, p) {
    const w = W(), T = title(x, 'chi'), Y = x.y ? yr(x.y) : 'n.d.', u = link(x), a = acc(x), by = P.a.length > 2 ? first(P.a[0]) + ' et al.' : and(P.a.map(first), 'and'), nb = (l) => (l.length > 2 ? first(l[0]) + ' et al.' : and(l.map(first), 'and')), pg = p ? pages(p, 'chi') : '', ed = low(edition(x.edn, 'ed.')), day = MDY(x), seen = !x.y && a && u && !x.doi ? 'accessed ' + MDY(a) : '';
    const c = (t, it) => { if (t) { if (w.p.length) w.t(', '); w.t(t, it); } return w; }, fin = () => { c(u); return w.dot(); };
    if (x.type === 'law') { w.t([lawName(x), curly(x.num)].filter(Boolean).join(', ')); if (x.y && !hasYear(x)) w.t(' (' + yr(x.y) + ')'); if (x.cont) w.t(' (' + x.cont + ')'); c(pg); return fin(); }
    if (x.type === 'ai') { w.t('Text generated by ' + chiAi(x)); c(P.a.map((n) => n.l).join(', ')); c(day); return fin(); }
    c(by); if (by && x.isEd) w.t(P.a.length > 1 ? ', eds.' : ', ed.');
    if (x.type === 'book' || x.type === 'report') { c(T, true); c(ed); if (x.vol) c('vol. ' + x.vol); if (x.type === 'report' && x.num) c(curly(num(x.num, 'Report No. '))); if (P.t.length) c('trans. ' + nb(P.t)); if (P.e.length) c('ed. ' + nb(P.e)); w.t(' (' + [curly(x.pub), Y].filter(Boolean).join(', ') + ')'); c(pg); return fin(); }
    if (x.type === 'thesis') { if (w.p.length) w.t(', '); w.t(quote(T, '') + ' (' + [DEG.chi[x.deg], x.pub, Y].filter(Boolean).join(', ') + ')'); c(pg); return fin(); }
    if (w.p.length) w.t(', '); const rest = [same(x.cont, by) ? '' : curly(x.cont), day, x.type === 'video' ? 'video' : '', seen].filter(Boolean).join(', '); if ((x.type === 'web' || x.type === 'video') && !rest && !u) return w.t(quote(T, '.')); w.t(quote(T, ',')).sp();
    if (x.type === 'chapter') { w.t('in ').i(book(x, 'chi')); c(ed); if (x.vol) c('vol. ' + x.vol); if (P.e.length) c('ed. ' + nb(P.e)); if (P.t.length) c('trans. ' + nb(P.t)); w.t(' (' + [curly(x.pub), Y].filter(Boolean).join(', ') + ')'); c(pg); return fin(); }
    if (x.type === 'journal') { chiJournal(w, x, false, p); return fin(); }
    if (x.type === 'news') { w.i(noThe(curly(x.cont))); c(day); c(seen); return fin(); }
    if (!rest) return w.t(u).dot(); w.t(rest); return fin();
  }
  const PREP = new Set([...SMALL_MLA].filter((k) => !/^(a|an|the|and|but|or|nor)$/.test(k)));
  const AUX = new Set('is are was were am be been being do does did can could will would shall should may might must has have had our your their his her its my this that these those not when while who which if because'.split(' '));
  /* the first n words, without a little word or "is" at the end; never only a question word */
  const ASK = /^(what|why|how|who|when|where|which|whose|is|are|do|does|did|can|will|should)$/i;
  const firstWords = (w, n) => { if (w.length <= n + 1 && ASK.test(core(w[0]))) return w; const z = (k) => { const c = low(core(k)); return SMALL_MLA.has(c) || AUX.has(c) || /^\d+$/.test(k); }, k = w.slice(0, n); while (k.length > 1 && z(k[k.length - 1])) k.pop(); if (k.length < 2 && ASK.test(core(k[0] || ''))) { let i = k.length; while (i < w.length && z(w[i])) i++; return w.slice(0, i + 1 >= w.length - 1 ? w.length : i + 1); } return k; };
  const shortTitle = (t) => { let q = t.split(/:\s|\u2014/)[0].replace(/^(The|A|An)\s+(?=\S)/, ''), w = q.split(' '); if (w.length > 4) { w = firstWords(w, 4); } return up1(w.join(' ').replace(/[,;.]+$/, '')); };
  function chiShort(x, P, p, kin) {
    const w = W(), t = shortTitle(title(x, 'chi')), pg = p ? ', ' + pages(p, 'chi') : ''; if (x.type === 'ai') return w.t([chiAi(x), MDY(x)].filter(Boolean).join(', ')).dot(); if (x.type === 'law') return w.t(lawName(x) + pg).dot();
    const kn = kin && P.a[0] && !P.a[0].o ? initials(P.a[0].f, 'apa') : '', by = P.a.length > 2 ? (kn ? kn + ' ' : '') + P.a[0].l + ' et al.' : (kn ? kn + ' ' : '') + and(P.a.map((n) => n.l), 'and'); if (by) w.t(by + ', '); if (x.type === 'book' || x.type === 'report') w.i(t); else w.t(quote(t, pg ? ',' : '.')); return w.t(pg ? (x.type === 'book' || x.type === 'report' ? pg : pg.slice(1)) : '').dot();
  }

  /* ---- Harvard, after "Cite them right" 13 ---- */
  function har(x, P, c) {
    const w = W(), T = title(x, 'har'), Y = (x.y ? yr(x.y) : 'no date') + (c.suf ? (x.y ? '' : ' ') + c.suf : ''), a = acc(x), u = link(x), ini = (n) => (n.o ? n.l : iniLast(n, 'har')), ef = (n) => (n.o ? n.l : iniFirst(n, 'har'));
    const who = () => { if (P.a.length > 10) w.t(ini(P.a[0]) + ' ').i('et al.'); else w.t(and(P.a.map(ini), 'and')); if (x.isEd && P.a.length) w.t(P.a.length > 1 ? ' (eds)' : ' (ed.)'); };
    const fin = () => { if (u) { w.dot().sp().t('Available at: ' + u); if (x.doi) w.t('.'); else if (a) w.t(' (Accessed: ' + DMY(a) + ').'); } else w.dot(); return w; }, ed = edition(x.edn, 'edn'), paper = x.type === 'news' && !P.a.length && x.cont;
    const head = (own, f) => { if (paper) { w.i(curly(x.cont)).t(' (' + Y + ') '); f(); } else if (P.a.length) { who(); w.t(' (' + Y + ') '); f(); } else { f(); w.t(' (' + Y + ')'); } };
    if (x.type === 'law') { w.i([lawName(x) + (x.y && !hasYear(x) ? ' ' + yr(x.y) : ''), curly(x.num)].filter(Boolean).join(', ')); if (x.cont) w.t(' (' + x.cont + ')'); return fin(); }
    if (x.type === 'ai') { const co = P.a.map((n) => n.l).join(', '); if (u && x.title) { w.t(co || x.cont).t(' (' + Y + ') ').i(T).t(' [AI chat]'); return fin(); } w.t([co, x.cont].filter(Boolean).join(' ') + ' (' + Y + ') ' + x.cont + ' response' + (x.me ? ' to ' + x.me : '') + (x.m ? ', ' + DMY({ d: x.d, m: x.m, y: '' }) : '')); return fin(); }
    if (['book', 'report', 'web', 'video', 'thesis'].includes(x.type)) {
      head(true, () => w.i(T)); if (x.type === 'report' && x.num) w.t(', ' + curly(x.num)); if (ed) w.say(ed); if (x.type === 'book' && x.vol) w.say('Vol. ' + x.vol); if (P.t.length) w.say('Translated by ' + and(P.t.map(ef), 'and')); if (P.e.length) w.say('Edited by ' + and(P.e.map(ef), 'and'));
      if (x.type === 'thesis') w.say(DEG.har[x.deg]).say(x.pub); if ((x.type === 'book' || x.type === 'report') && x.pub && !(u && same(x.pub, P.a.map((n) => n.l).join('')))) w.say(curly(x.pub)); if (x.type === 'video' && x.m) w.say(DMY({ d: x.d, m: x.m, y: '' })); return fin();
    }
    head(false, () => w.t(quote(T, '', true))); const sep = P.a.length || paper ? ', ' : ' ';
    if (x.type === 'chapter') { w.t(sep + 'in '); if (P.e.length) w.t(and(P.e.map(ef), 'and') + (P.e.length > 1 ? ' (eds) ' : ' (ed.) ')); w.i(book(x, 'har')); if (ed) w.say(ed); if (x.vol) w.say('Vol. ' + x.vol); if (P.t.length) w.say('Translated by ' + and(P.t.map(ef), 'and')); if (x.pub) w.say(curly(x.pub)); if (x.pp) w.t(', ' + pLabel(x.pp, 'har')); return fin(); }
    if (!paper) w.t(sep).i(curly(x.cont)); const vi = x.vol + (x.iss ? '(' + x.iss + ')' : ''); if (vi) w.t(', ' + vi); if (x.type === 'news' && x.m) w.t(', ' + DMY({ d: x.d, m: x.m, y: '' })); if (x.pp) w.t(', ' + (isArt(x.pp) ? 'article ' + artNo(x.pp) : pLabel(x.pp, 'har'))); return fin();
  }

  /* ---- IEEE ---- */
  const univ = (t) => t.replace(/\bUniversity\b/g, 'Univ.'), ieeeList = (l) => { const n = l.map((q) => (q.o ? q.l : iniFirst(q, 'ieee'))); return n.length > 6 ? n[0] + ' et al.' : and(n, 'and', true); };
  function ieee(x, P) {
    const w = W(), T = title(x, 'ieee'), who = ieeeList(P.a), Y = x.y ? yr(x.y) : 'n.d.', a = acc(x), date = MDY(x, 'ieee') || 'n.d.', on = (k) => { if (x.url) { w.dot().sp(); if (k && a) w.t('Accessed: ' + MDY(a, 'ieee') + '. '); w.t(k === 'v' ? '[Online Video]. Available: ' : '[Online]. Available: ').t(x.url); } else w.dot(); return w; }, doi = () => { if (x.doi) { w.t(', doi: ' + x.doi + '.'); return w; } return on(); };
    const ed = low(edition(x.edn, 'ed.')), vol = x.vol ? 'vol. ' + x.vol : '', house = [[x.place, univ(curly(x.pub))].filter(Boolean).join(': '), Y].filter(Boolean).join(', ');
    if (x.type === 'law') { w.t([lawName(x), curly(x.num), x.cont, x.y && !hasYear(x) ? yr(x.y) : ''].filter(Boolean).join(', ')); return on('a'); }
    if (x.type === 'web') { if (who) w.t(who).dot().sp(); w.t(quote(T, '.')); if (x.cont) w.say(curly(x.cont)); return on('a'); }
    if (x.type === 'ai') { if (who) w.t(who).dot().sp(); if (x.title) w.t(quote(curly(x.title), '.')).sp(); w.t(x.cont + (x.ver ? ' (' + x.ver + ')' : '')).dot(); if (x.m) w.sp().t('Accessed: ' + MDY(x, 'ieee')).dot(); if (x.url) w.sp().t('[Online]. Available: ' + x.url); return w; }
    if (x.type === 'video') { if (who) w.t(who).dot().sp(); w.i(T).dot().sp().t('(' + date + ').'); if (!who && x.cont) w.sp().t(x.cont + '.'); return on('v'); }
    if (x.type === 'book') { if (who) w.t(who + (x.isEd ? (P.a.length > 1 ? ', Eds. ' : ', Ed. ') : ', ')); w.i(T); [vol, P.t.length ? 'trans. ' + ieeeList(P.t) : '', P.e.length ? ieeeList(P.e) + (P.e.length > 1 ? ', Eds.' : ', Ed.') : '', ed].filter(Boolean).forEach((z) => w.t(', ' + z)); w.dot().sp().t(house); return doi(); }
    if (who) w.t(who + ', '); w.t(quote(T, ',')).sp();
    if (x.type === 'chapter') { w.t('in ').i(book(x, 'ieee')); if (vol) w.t(', ' + vol); if (P.t.length) w.t(', trans. ' + ieeeList(P.t)); if (P.e.length) w.t(', ' + ieeeList(P.e) + (P.e.length > 1 ? ', Eds.' : ', Ed.')); if (ed) w.t(', ' + ed); if (P.e.length && !ed) w.t(', '); else w.dot().sp(); w.t(house); if (x.pp) w.t(', ' + pLabel(x.pp, 'ieee')); return doi(); }
    if (x.type === 'thesis') { w.t([DEG.ieee[x.deg], x.dept, univ(x.pub), x.place, Y].filter(Boolean).join(', ')); return doi(); }
    if (x.type === 'report') { w.t([same(x.pub, who) ? '' : curly(x.pub), x.place, x.num ? curly(num(x.num, 'Rep. ')) : '', date].filter(Boolean).join(', ')); return doi(); }
    const art = isArt(x.pp); w.i(curly(x.cont)); [vol, x.iss ? 'no. ' + x.iss : '', x.type === 'journal' && x.pp && !art ? pLabel(x.pp, 'ieee') : '', x.type === 'journal' ? MDY({ y: x.y, m: x.m }, 'ieee') || 'n.d.' : date, art ? 'Art. no. ' + artNo(x.pp) : '', x.type === 'news' && x.pp && !art ? pLabel(x.pp, 'ieee') : ''].filter(Boolean).forEach((z) => w.t(', ' + z)); return doi();
  }

  /* ---- Vancouver (ICMJE and NLM): all plain ---- */
  const vanList = (l) => l.slice(0, 6).map(van).join(', ') + (l.length > 6 ? ', et al' : '');
  function vanc(x, P) {
    const w = W(), T = title(x, 'van'), a = acc(x), net = !x.doi && !!x.url, I = net ? ' [Internet]' : '', cited = net && a ? ' [cited ' + YMD(a) + ']' : '', fin = () => { if (x.doi) w.say('doi: ' + x.doi); else if (net) w.say('Available from: ' + x.url); if (x.doi || !net) return w.dot(); return w.t('.'); };
    const ed = (e) => vanList(e) + (e.length > 1 ? ', editors' : ', editor'), house = (when) => (x.place || '[place unknown]') + ': ' + (curly(x.pub) || '[publisher unknown]') + '; ' + (when || '[date unknown]');
    if (x.type === 'law') { w.t([lawName(x), curly(x.num)].filter(Boolean).join(', ')); if (x.y && !(hasYear(x) && !x.m)) w.t(' (' + MDY(x) + ')'); if (x.cont) w.t(' (' + x.cont + ')'); return fin(); }
    if (x.type === 'ai') { const o = P.a.map((n) => n.l).join(', '); if (o) w.t(o).dot().sp(); w.t(x.cont + (x.ver ? ' (' + x.ver + ')' : '') + I).dot(); if (x.title) w.sp().t('Answer to: ' + curly(x.title)); const d = YMD(x); if (d) w.t((/[?!]$/.test(w.end()) ? ' ' : '; ') + d + cited); return fin(); }
    if (P.a.length) w.t(vanList(P.a) + (x.isEd ? (P.a.length > 1 ? ', editors' : ', editor') : '')).dot().sp();
    if (x.type === 'book' || x.type === 'report') { w.t(T + I); const e = edition(x.edn, 'ed.'); if (e) w.say(e); if (x.vol) w.say('Vol. ' + x.vol); if (P.t.length) w.say(vanList(P.t) + (P.t.length > 1 ? ', translators' : ', translator')); if (P.e.length) w.say(ed(P.e)); w.say(house(x.type === 'report' ? YMD(x) : yr(x.y)) + cited); if (x.type === 'report' && x.num) w.say(/^[\w./-]+$/.test(x.num) ? 'Report No.: ' + x.num : curly(x.num)); return fin(); }
    if (x.type === 'thesis') { w.t(T + ' [' + DEG.van[x.deg] + ']').say(house(yr(x.y)) + cited); return fin(); }
    if (x.type === 'web') { w.t(T + I); const h = [x.place, curly(x.cont)].filter(Boolean).join(': '), d = YMD(x) || (net ? '[date unknown]' : ''); w.say([h, d].filter(Boolean).join('; ') + cited); return fin(); }
    if (x.type === 'video') { w.t(T + ' [video]').say(([curly(x.cont), YMD(x)].filter(Boolean).join('; ') + cited).trim()); return fin(); }
    if (x.type === 'chapter') { w.t(T).dot().sp().t('In: '); if (P.e.length) w.t(ed(P.e)).dot().sp(); w.t(book(x, 'van') + I); const e = edition(x.edn, 'ed.'); if (e) w.say(e); if (x.vol) w.say('Vol. ' + x.vol); w.say(house(yr(x.y)) + cited); if (x.pp) w.say('p. ' + pages(x.pp, 'van')); return fin(); }
    w.t(T).dot().sp().t(curly(x.cont)).t(I).dot().sp().t((YMD(x) || '[date unknown]') + cited); const vi = x.vol + (x.iss ? '(' + x.iss + ')' : ''); if (vi) w.t(';' + vi); if (x.pp) w.t((vi || !/[:]/.test(x.pp) ? ':' : ';') + artNo(pages(x.pp, 'van'))); return fin();
  }

  /* ---- a simple list for school: no style body behind it, our own plain pattern ---- */
  function sch(x, P) {
    const w = W(), T = curly(x.title), who = P.a.length ? (P.a.length === 1 ? inv(P.a[0]) : and(P.a.map((n, i) => (i ? first(n) : inv(n))), 'and')) + (x.isEd ? (P.a.length > 1 ? ' (editors)' : ' (editor)') : '') : '', a = acc(x), u = link(x), day = DMY(x), ed = edition(x.edn, 'edition').replace(/^Rev\. /, 'Revised '), house = [[x.place, curly(x.pub)].filter(Boolean).join(': '), yr(x.y)].filter(Boolean).join(', '), pg = x.pp ? (MORE.test(x.pp) ? 'pages ' : 'page ') + pages(x.pp, 'sch') : '';
    const fin = () => { w.dot(); if (u) w.sp().t(u).t(a && !x.doi ? ' (seen on ' + DMY(a) + ')' : ''); return w; };
    if (x.type === 'ai') { w.t(x.cont + (P.a.length ? ' (' + P.a.map((n) => n.l).join(', ') + ')' : '')); if (x.title) w.dot().sp().t('Answer to ' + quote(T, '.')); if (day) w.say(day); return fin(); }
    if (x.type === 'law') { w.t(T); w.say([curly(x.num), x.cont, hasYear(x) ? '' : day].filter(Boolean).join(', ')); return fin(); }
    if (who) w.t(who).dot().sp();
    if (x.type === 'book' || x.type === 'report') { w.i(T); if (ed) w.say(ed); if (x.vol) w.say('Volume ' + x.vol); if (x.type === 'report' && x.num) w.say(curly(num(x.num, 'Report No. '))); if (P.t.length) w.say('Translated by ' + and(P.t.map(first), 'and')); if (P.e.length) w.say('Edited by ' + and(P.e.map(first), 'and')); if (house) w.say(house); return fin(); }
    if (x.type === 'thesis') { w.i(T).say([DEG.har[x.deg], x.pub, x.place, yr(x.y)].filter(Boolean).join(', ')); return fin(); }
    w.t(quote(T, '.')); if (x.cont) { w.sp(); if (x.type === 'web' || x.type === 'video') w.t(curly(x.cont)); else w.i(curly(x.cont)); }
    if (x.type === 'chapter') { if (ed) w.say(ed); if (x.vol) w.say('Volume ' + x.vol); if (P.e.length) w.say('Edited by ' + and(P.e.map(first), 'and')); const h = [house, pg].filter(Boolean).join(', '); if (h) w.say(cap(h)); return fin(); }
    [x.type !== 'web' && x.vol ? 'volume ' + x.vol : '', x.type !== 'web' && x.iss ? 'number ' + x.iss : '', day, pg].filter(Boolean).forEach((z, i) => w.t((i || x.cont ? ', ' : ' ') + z)); return fin();
  }

  /* ================= the reference, and the short form for the text ================= */
  /* no date in IEEE: "(n.d.)" with a full stop before and after it */
  const undated = (w) => { w.p.forEach((r) => { if (!r[1]) r[0] = r[0].replace(/,\u201d n\.d\./, '.\u201d n.d.').replace(/([,.]*|\u201d) n\.d\.,?/, (m, z) => (z === '\u201d' ? z : '.') + ' (n.d.).'); }); return w; };
  const MAKE = { apa, mla, chi: (x, P, c) => chi(x, P, c, false), chd: (x, P, c) => chi(x, P, c, true), har, ieee: (x, P) => (x.y || x.type === 'video' ? ieee(x, P) : undated(ieee(x, P))), van: vanc, sch };
  /* what no source can do without shows as "…" as long as it is not written: the gap is seen, and commas and quotation marks still stand right */
  const gap = (x) => { if (!x.title && x.type !== 'ai') x.title = '\u2026'; if (!x.cont && ['journal', 'chapter', 'news', 'ai'].includes(x.type)) x.cont = '\u2026'; return x; };
  const round = (P) => { const q = (n) => ({ ...n, l: curly(n.l), f: curly(n.f) }); return { a: P.a.map(q), e: P.e.map(q), t: P.t.map(q) }; };
  function reference(x, st, c) { x = gap(tidy(x)); return MAKE[st](x, round(people(x)), c || {}).runs(); }
  const NUMBERED = { ieee: 1, van: 1 }, OWNTITLE = { book: 1, report: 1, web: 1, video: 1, thesis: 1 };
  function inText(x, st, c) {
    x = gap(tidy(x)); c = c || {}; const P = round(people(x)), p = one(c.p || '').replace(/^pp?\.\s*/i, '').replace(/\s*[\u2010-\u2015-]\s*/g, '-'), n = c.n || 1, suf = c.suf || '', L = P.a.map((q, i) => (!i && c.kin && !q.o ? (c.kin === 'f' ? q.f : initials(q.f, st === 'har' ? 'har' : 'apa')) + ' ' + q.l : q.l)), out = [], line = (k, f) => { const w = W(); f(w); out.push([k, w.runs()]); };
    if (st === 'ieee') { line('in', (w) => w.t('[' + n + (p ? ', ' + pLabel(p, 'ieee') : '') + ']')); return out; } if (st === 'van') { line('in', (w) => w.t('(' + n + (p ? ' p' + pages(p, 'van') : '') + ')')); return out; }
    if (st === 'chi') { out.push(['note1', chiNote(x, P, p).runs()], ['note2', chiShort(x, P, p, c.kin).runs()]); return out; }
    const T = title(x, st === 'chd' ? 'chi' : st), Y = x.y ? yr(x.y) + suf : (st === 'har' ? 'no date' + (suf ? ' ' + suf : '') : 'n.d.' + (suf ? '-' + suf : ''));
    if (x.type === 'law') { if (st === 'har') { line('in', (w) => w.t('(').i(lawName(x) + (x.y && !hasYear(x) ? ' ' + yr(x.y) : '')).t((p ? ', ' + p : '') + ')')); return out; } const y = x.y && !hasYear(x) ? (st === 'chd' ? ' ' : ', ') + yr(x.y) : ''; line('in', (w) => w.t('(' + (st === 'mla' ? (x.cont ? x.cont + ', ' : '') + lawName(x) : lawName(x) + y) + (p ? (st === 'mla' ? ' ' : ', ') + p : '') + ')')); return out; }
    if (st === 'mla') {
      const own = (x.type === 'book' || x.type === 'report') && P.a.length === 1 && P.a[0].o && same(P.a[0].l, x.pub), noBy = own || x.type === 'video' || x.type === 'ai' || !L.length;
      line('in', (w) => { w.t('('); if (!noBy) w.t(L.length > 2 ? L[0] + ' et al.' : and(L, 'and')); if (!noBy && c.twice) w.t(', '); if (noBy || c.twice) { const q = x.type === 'ai' && !x.title ? x.cont : mlaShort(T); if (['book', 'report', 'thesis'].includes(x.type) || (x.type === 'ai' && !x.title)) w.i(q); else w.t(quote(q, '')); } w.t((p ? ' ' + pages(p, 'mla') : '') + ')'); }); return out;
    }
    if (x.type === 'ai' && !L.length) L.push(x.cont); if (x.type === 'ai' && st === 'har' && !(link(x) && x.title)) L[0] = [L[0], x.cont].filter((v, i, a) => v && a.indexOf(v) === i).join(' ');
    const paper = (st === 'chd' || st === 'har') && x.type === 'news' && !L.length && x.cont, many = st === 'har' ? 3 : 2;
    const by = (w, amp) => { if (paper) return w.i(st === 'chd' ? noThe(curly(x.cont)) : curly(x.cont)); if (!L.length) { const q = st === 'apa' ? curly(recase(shortTitle2(x.title), 'title', {}).t) : shortTitle2(T); if (OWNTITLE[x.type] && !(st === 'chd' && ['web', 'video', 'thesis'].includes(x.type)) && !(st === 'sch' && ['web', 'video'].includes(x.type))) return w.i(q); return w.t(st === 'har' ? quote(q, '', true) : quote(q, (st === 'apa' || st === 'sch') && amp ? ',' : '')); } if (L.length > many) { w.t(L[0] + ' '); return st === 'har' ? w.i('et al.') : w.t('et al.'); } return w.t(and(L, amp && st === 'apa' ? '&' : 'and')); };
    line('in', (w) => { w.t('('); by(w, true); if (st !== 'chd' && !/,\u201d$/.test(w.tail())) w.t(','); w.t(' ' + Y + (p ? ', ' + (st === 'chd' ? pages(p, 'chi') : pLabel(p, st)) : '') + ')'); });
    line('say', (w) => { by(w, false); w.t(' (' + Y + (p ? ', ' + (st === 'chd' ? pages(p, 'chi') : pLabel(p, st)) : '') + ')'); }); return out;
  }
  const mlaShort = (t) => { const q = t.split(/:\s|\u2014/)[0].replace(/^(The|A|An)\s+(?=\S)/, ''), w = q.split(' '); if (w.length <= 3) return q.replace(/[.,]$/, ''); const k = firstWords(w, 3), i = k.findIndex((z, j) => j > 0 && PREP.has(low(core(z))) && !k.slice(0, j).every((y) => ASK.test(core(y)) || SMALL_MLA.has(low(core(y))))); return (i > 0 ? k.slice(0, i) : k).join(' ').replace(/[.,]$/, ''); }, shortTitle2 = (t) => { const w = curly(t).split(/:\s/)[0].split(' '); return (w.length > 6 ? firstWords(w, 5) : w).join(' ').replace(/[.,]$/, ''); };

  /* ================= a whole list: order, 2024a and 2024b ================= */
  const coll = new Intl.Collator('en', { sensitivity: 'base', numeric: true, ignorePunctuation: true }), sortTitle = (t) => t.replace(/^(the|a|an)\s+(?=\S)/i, '');
  function keys(x, st) {
    const P = people(x), own = st === 'mla' && ((x.type === 'book' || x.type === 'report') && P.a.length === 1 && P.a[0].o && same(P.a[0].l, x.pub)), hide = own || (st === 'mla' && (x.type === 'video' || x.type === 'ai')) || x.type === 'law', l = hide ? [] : P.a.map((n) => (n.o ? sortTitle(n.l) : n.l + '\u0001' + n.f + (n.s ? '\u0001' + n.s : '')));
    if (!l.length && st === 'mla' && x.type === 'law' && x.cont) l.push(x.cont); if (!l.length && (st === 'chi' || st === 'chd' || st === 'har') && x.type === 'news' && x.cont) l.push(sortTitle(x.cont)); if (!l.length && x.type === 'ai' && (st !== 'mla' || !x.title)) l.push(x.cont); return { l, t: sortTitle(x.title), y: x.y, m: x.m, d: x.d, who: P.a.length ? P.a.map(inv).join('|') + (x.isEd ? '|ed' : '') : '' };
  }
  function compare(a, b, st) {
    const A = a.l.length ? a.l : [a.t], B = b.l.length ? b.l : [b.t]; for (let i = 0; i < Math.max(A.length, B.length); i++) { if (i >= A.length) return -1; if (i >= B.length) return 1; const p = A[i].split('\u0001'), q = B[i].split('\u0001'); for (let j = 0; j < Math.max(p.length, q.length); j++) { const c = coll.compare(p[j] || '', q[j] || ''); if (c) return c; } }
    if (st !== 'mla' && st !== 'chi' && st !== 'sch') { if (!a.y !== !b.y) return a.y ? (st === 'apa' ? 1 : -1) : (st === 'apa' ? -1 : 1); const c = coll.compare(a.y, b.y); if (c) return c; if (st === 'apa') { const z = a.m - b.m || a.d - b.d; if (z) return z; } } return coll.compare(a.t, b.t);
  }
  const DATED = { apa: 1, chd: 1, har: 1, sch: 1 };
  /* two people with one family name in one list (A. Kumar, R. Kumar): their first letters stand in the text too. Same first letters: MLA writes the whole first name, the others leave it. Harvard asks for it only in one year. */
  const kin = (x, st) => { const n = people(x).a[0]; return !n || n.o || !n.f || x.type === 'ai' || x.type === 'law' || (st === 'mla' && x.type === 'video') ? null : { l: low(n.l), i: low(initials(n.f, 'har')), f: low(n.f), y: x.y }; };
  function namesakes(l, st) {
    if (NUMBERED[st]) return; const g = {}, word = (k) => (/^\p{L}{2}/u.test(k.f) ? k.f.split(' ')[0] : ''), diff = (a, b) => !!word(a) && !!word(b) && word(a) !== word(b); l.forEach((q) => { const k = kin(q.x, st); if (k) { const id = k.l + (st === 'har' ? '#' + k.y : ''); (g[id] = g[id] || []).push({ q, k }); } });
    Object.values(g).forEach((v) => { const two = v.some((a) => v.some((b) => a.k.i !== b.k.i && ((!a.k.i.startsWith(b.k.i) && !b.k.i.startsWith(a.k.i)) || diff(a.k, b.k)))); v.forEach(({ q, k }) => { q.kin = st === 'mla' && v.some((z) => z.k.i === k.i && diff(z.k, k)) ? 'f' : two ? 'i' : ''; }); });
  }
  /* items in the order of use -> [{x, i (place in the given list), n, suf, again}] in the order of the style */
  function arrange(items, st, own) {
    const l = items.map((x, i) => { const q = tidy(x); return { x: q, i, k: keys(q, st) }; }); namesakes(l, st); if (!own && !NUMBERED[st]) l.sort((a, b) => compare(a.k, b.k, st) || a.i - b.i);
    if (DATED[st]) { const g = {}; l.forEach((q) => { if (q.k.who && q.x.type !== 'law') (g[low(q.k.who) + '#' + q.x.y] = g[low(q.k.who) + '#' + q.x.y] || []).push(q); }); Object.values(g).forEach((v) => { if (v.length > 1) v.slice().sort((a, b) => compare(a.k, b.k, st)).forEach((q, i) => { q.suf = i < 26 ? String.fromCharCode(97 + i) : 'z' + (i - 25); }); }); }
    l.forEach((q, i) => { q.n = i + 1; q.again = st === 'mla' && !own && i > 0 && !!q.k.l.length && !!q.k.who && q.k.who.replace(/\|ed$/, '') === l[i - 1].k.who.replace(/\|ed$/, '') && !!l[i - 1].k.l.length; q.twice = st === 'mla' && !!q.k.l.length && l.some((o) => o !== q && o.k.l.join('|') === q.k.l.join('|')); }); return l;
  }
  const HEAD = { apa: 'References', mla: 'Works Cited', chi: 'Bibliography', chd: 'References', har: 'References', ieee: 'References', van: 'References', sch: 'Bibliography' };
  function compose(items, st, own) { return arrange(items, st, own).map((q) => ({ i: q.i, n: q.n, suf: q.suf || '', x: q.x, label: st === 'ieee' ? '[' + q.n + ']' : st === 'van' ? q.n + '.' : '', runs: reference(q.x, st, q), cite: inText(q.x, st, q) })); }

  /* ================= BibTeX ================= */
  const nameLines = (l) => { const o = {}; return { t: l.map((n) => { if (n.o) { if (!autoOrg(n.l)) o[n.l] = true; return n.l; } const v = inv(n); if (autoOrg(v) || two(v.split(/\s*,\s*/)) || /;| and | & /i.test(v)) o[v] = false; return v; }).join('\n'), o }; };
  const texOut = (v) => v.replace(/[{}\\]/g, (c) => (c === '\\' ? '\\textbackslash ' : '')).replace(/([&%$#_])/g, '\\$1').replace(/~/g, '\\textasciitilde ').replace(/\^/g, '\\textasciicircum ');
  const B_TYPE = { book: 'book', chapter: 'incollection', web: 'online', journal: 'article', news: 'article', video: 'video', report: 'techreport', thesis: 'phdthesis', law: 'legislation', ai: 'online' }, MAC = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function bibtex(items) {
    const used = new Set(); return items.map((v) => {
      const x = tidy(v), P = people(x), L = [], more = (k) => (less({ by: x[k] }) ? ' and others' : ''), put = (k, t, raw) => { if (t) L.push('  ' + k + ' = ' + (raw === 2 ? t : '{' + (raw ? t.replace(/[{}]/g, (c) => (c === '{' ? '%7B' : '%7D')) : texOut(t)) + '}')); }, nm = (l) => l.map((n) => (n.o ? '{' + texOut(n.l) + '}' : / and /i.test(inv(n)) ? '{' + texOut(inv(n)) + '}' : texOut(n.s ? n.l + ', ' + n.s + ', ' + n.f : inv(n)))).join(' and ');
      const cs = (t) => { const o = texOut(t); return x.asis ? '{{' + o + '}}' : '{' + o.split(' ').map((q, i) => { const c = core(q); return c && (x.keep.includes(low(c)) || (shape(t) !== 'caps' && inner(q) && !/[\\{}]/.test(q))) ? q.replace(c, '{' + c + '}') : q; }).join(' ') + '}'; };
      const base = ((P.a[0] || {}).l || core(sortTitle(x.title).split(' ')[0] || '') || x.type).normalize('NFKD').replace(/[^A-Za-z0-9]/g, '').slice(0, 24) || x.type; let id = low(base) + x.y.replace(/\D/g, ''), k = 0; const id0 = id; while (used.has(id)) id = id0 + (k < 26 ? String.fromCharCode(97 + k++) : '_' + k++); used.add(id);
      const type = x.type === 'thesis' ? { phd: 'phdthesis', ma: 'mastersthesis', ba: 'thesis' }[x.deg] : B_TYPE[x.type], a = nm(P.a); if (a) L.push('  ' + (x.isEd ? 'editor' : 'author') + ' = {' + a + more('by') + '}'); if (P.e.length) L.push('  editor' + (x.isEd ? 'a' : '') + ' = {' + nm(P.e) + more('ed') + '}'); if (P.t.length) L.push('  translator = {' + nm(P.t) + more('tr') + '}');
      put('title', cs(x.title), 2); if (x.cont) { if (x.type === 'chapter') put('booktitle', cs(x.cont), 2); else put(x.type === 'journal' || x.type === 'news' ? 'journal' : x.type === 'law' ? 'location' : x.type === 'ai' ? 'howpublished' : 'organization', x.cont); }
      if (x.type === 'news') put('entrysubtype', 'newspaper'); if (!x.by && x.ed && x.type !== 'chapter') put('entrysubtype', 'title first'); if (x.type === 'ai') put('entrysubtype', 'ai chat'); if (x.type === 'thesis' && x.deg === 'ba') put('type', 'Bachelor\'s thesis'); put(x.type === 'thesis' ? 'school' : x.type === 'report' ? 'institution' : 'publisher', x.pub); put('address', x.type === 'law' ? '' : x.place);
      put('edition', x.edn); put('volume', x.vol); if (['report', 'thesis', 'law'].includes(x.type)) put('number', x.num); else put('number', x.iss); put('pages', x.pp.replace(/-/g, '--')); put('year', x.y); if (x.m) put('month', x.m > 12 ? '{' + SEASONS[x.m] + '}' : MAC[x.m - 1], 2); if (x.d) put('day', String(x.d));
      put('doi', x.doi, 1); put('url', x.url, 1); put('urldate', x.acc); put('database', x.db); put('version', x.ver); put('department', x.dept); put('recipient', x.me); return '@' + type + '{' + id + ',\n' + L.join(',\n') + '\n}\n';
    }).join('\n');
  }
  const ACC = { '`': '\u0300', '\'': '\u0301', '^': '\u0302', '~': '\u0303', '"': '\u0308', '=': '\u0304', '.': '\u0307', u: '\u0306', v: '\u030c', H: '\u030b', c: '\u0327', k: '\u0328', r: '\u030a', d: '\u0323', b: '\u0331' }, CMD = { ss: '\u00df', o: '\u00f8', O: '\u00d8', l: '\u0142', L: '\u0141', ae: '\u00e6', AE: '\u00c6', oe: '\u0153', OE: '\u0152', aa: '\u00e5', AA: '\u00c5', i: '\u0131', j: '\u0237', textendash: EN, textemdash: '\u2014', textbackslash: '\\', textasciitilde: '~', textasciicircum: '^', ldots: '\u2026', dots: '\u2026', textquoteright: RS, textquoteleft: LS, textquotedblleft: LQ, textquotedblright: RQ, textregistered: '\u00ae', texttrademark: '\u2122', S: '\u00a7', pounds: '\u00a3', textrupee: '\u20b9' };
  function texIn(v) {
    return v.replace(/\\([`'^~"=.])\s*\{?\s*(?:\\([ij])\b|(\p{L}))\s*\}?|\\([uvHckrdb])(?:\s*\{\s*(?:\\([ij])\b|(\p{L}))\s*\}|\s+(\p{L}))/gu, (m, a, i1, c1, b, i2, c2, c3) => ((i1 || i2 || c1 || c2 || c3) + ACC[a || b]).normalize('NFC')).replace(/\\(textit|textbf|emph|textsc|text|mbox|url|enquote|uppercase|MakeUppercase|textsuperscript)\s*(?=\{)/g, '')
      .replace(/\\([A-Za-z]+)(?:\s*\{\}|\s|(?=[^A-Za-z]|$))/g, (m, c) => (c in CMD ? CMD[c] : '')).replace(/\\([&%$#_{}])/g, (m, c) => (c === '{' ? '\u0001' : c === '}' ? '\u0002' : c)).replace(/\\ /g, ' ').replace(/(^|[^\\])~/g, '$1 ').replace(/---/g, '\u2014').replace(/--/g, EN).replace(/``/g, LQ).replace(/''/g, RQ).replace(/[{}]/g, '').replace(/\u0001/g, '{').replace(/\u0002/g, '}').normalize('NFC');
  }
  const deep = (v) => { let d = 0; for (let i = 0; i < v.length; i++) { if (v[i] === '\\') { i++; continue; } if (v[i] === '{') d++; else if (v[i] === '}') { d--; if (!d && i < v.length - 1) return false; } } return v.length > 1 && v[0] === '{'; };
  function readBib(src) {
    const S = {}, out = []; MAC.forEach((m, i) => { S[m] = MONTHS[i]; }); let i = 0; const n = src.length, ws = () => { while (i < n && /[\s,]/.test(src[i])) i++; };
    const group = () => { const o = src[i], q = o === '"'; let d = 0, b = ++i; for (; i < n; i++) { const c = src[i]; if (c === '\\') { i++; continue; } if (c === '{') d++; else if (c === '}') { if (!q && d === 0) break; d--; } else if (q && c === '"' && d === 0) break; } return src.slice(b, i++); };
    const value = () => { let v = ''; for (;;) { while (i < n && /\s/.test(src[i])) i++; if (src[i] === '{' || src[i] === '"') v += group(); else { const m = /^[^\s,#{}()"]+/.exec(src.slice(i, i + 200)); if (!m) break; i += m[0].length; v += /^\d+$/.test(m[0]) ? m[0] : low(m[0]) in S ? S[low(m[0])] : m[0]; } while (i < n && /\s/.test(src[i])) i++; if (src[i] === '#') { i++; continue; } break; } return v; };
    while (i < n && out.length < 3000) {
      i = src.indexOf('@', i); if (i < 0) break; const h = /^@\s*([A-Za-z]+)\s*([{(])/.exec(src.slice(i, i + 80)); if (!h) { i++; continue; } i += h[0].length; const type = low(h[1]); if (type === 'comment' || type === 'preamble') { i--; group(); continue; }
      if (type !== 'string') { while (i < n && !/[,})]/.test(src[i])) i++; } const f = {}; for (;;) { ws(); if (i >= n || src[i] === '}' || src[i] === ')') { i++; break; } const k = /^([A-Za-z][\w:-]*)\s*=\s*/.exec(src.slice(i, i + 80)); if (!k) { i++; const j = src.slice(i).search(/[,}]/); if (j < 0) { i = n; break; } i += j; continue; } i += k[0].length; const v = value(); if (type === 'string') S[low(k[1])] = v; else if (!(low(k[1]) in f)) f[low(k[1])] = v; }
      if (type !== 'string') { const x = fromBib(type, f); if (x) out.push(x); }
    } return out;
  }
  function fromBib(type, f) {
    const g = (...k) => { for (const q of k) if (f[q]) { const v = one(texIn(f[q])); if (v) return v; } return ''; }, raw = (k) => one(String(f[k] || '').replace(/^\\url\s*\{([\s\S]*)\}$/, '$1').replace(/\\([%_#&~])/g, '$1').replace(/%7B/gi, '{').replace(/%7D/gi, '}')), x = { orgs: {} }, sub = low(g('entrysubtype'));
    x.type = { article: /news|magazine/.test(sub) ? 'news' : 'journal', incollection: 'chapter', inbook: f.booktitle ? 'chapter' : 'book', inproceedings: 'chapter', conference: 'chapter', techreport: 'report', report: 'report', phdthesis: 'thesis', mastersthesis: 'thesis', thesis: 'thesis', online: 'web', electronic: 'web', www: 'web', webpage: 'web', video: 'video', movie: 'video', audio: 'video', legislation: 'law', statute: 'law', legal: 'law', misc: f.url || /url|http/.test(f.howpublished || '') || !f.publisher ? 'web' : 'book', unpublished: 'web', dataset: 'web', software: 'web' }[type] || 'book'; if (sub === 'ai chat') x.type = 'ai'; if (sub === 'video') x.type = 'video';
    /* names: "A and B", a name in brackets is an organisation */
    const nm = (v) => { const o = []; let d = 0, b = 0; const t = v.replace(/\s+/g, ' '); for (let i = 0; i < t.length; i++) { if (t[i] === '\\') { i++; continue; } if (t[i] === '{') d++; else if (t[i] === '}') d--; else if (!d && /^ and /i.test(t.slice(i, i + 5))) { o.push(t.slice(b, i)); i += 4; b = i; } } o.push(t.slice(b)); return o.map((q) => q.trim()).filter((q) => q && low(q) !== 'others').map((q) => { const org = deep(q) && !/^\{\\/.test(q), z = one(texIn(q)), c = z.split(/\s*,\s*/); if (org && !(c.length > 1 && /^\p{L}[\p{L}.' -]*$/u.test(c[1]) && / and /i.test(z) && !autoOrg(z))) return { l: z, f: '', s: '', o: true }; if (c.length === 3 && SUF.test(c[1])) return { l: c[0], f: full(c[2]), s: suffix(c[1]), o: false }; if (c.length === 1 && autoOrg(z)) return { l: z, f: '', s: '', o: true }; return { ...person(z), o: false }; }); };
    const add = (k, v) => { if (!v) return; const q = nameLines(nm(v)); x[k] = (x[k] ? x[k] + '\n' : '') + q.t + (/\sand\s+others\s*$/i.test(v) ? '\net al.' : ''); Object.assign(x.orgs, q.o); };
    add('by', f.author); if (f.editor) { if (!f.author && x.type !== 'chapter' && sub !== 'title first') { add('by', f.editor); x.isEd = true; add('ed', f.editora); } else add('ed', f.editor); } add('tr', f.translator);
    x.keep = []; const cs = (k) => { let v = String(f[k] || '').trim(); if (!v) return ''; if (deep(v)) { if (k === 'title') x.asis = true; v = v.slice(1, -1); } const m = v.match(/\{[^\\{}][^{}]*\}/g) || []; const t = one(texIn(v)); if (shape(t) !== 'sent') m.forEach((q) => q.slice(1, -1).split(' ').map(core).filter(Boolean).forEach((c) => { if (!inner(c) || shape(t) === 'caps') x.keep.push(low(c)); })); return t; };
    x.title = cs('title'); if (g('subtitle')) x.title += ': ' + g('subtitle'); const how = g('howpublished').replace(/^https?:\S+$/i, '');
    x.cont = x.type === 'chapter' ? cs('booktitle') || cs('maintitle') : x.type === 'journal' || x.type === 'news' ? g('journaltitle', 'journal') : x.type === 'law' ? g('location') : x.type === 'ai' ? how : x.type === 'web' || x.type === 'video' ? g('organization', 'publisher', 'journaltitle', 'journal', 'eprinttype') || how : '';
    x.pub = x.type === 'web' || x.type === 'video' ? '' : g('publisher', 'school', 'institution', 'organization'); x.place = x.type === 'law' ? '' : g('address', 'location'); x.edn = g('edition'); x.vol = g('volume'); if (['report', 'thesis', 'law'].includes(x.type)) x.num = g('number', 'eprint'); else x.iss = g('number', 'issue'); x.pp = g('pages', 'eid', 'articleno');
    if (x.type === 'thesis') { const d = low(g('type')) + type; x.deg = /bachelor|bathesis/.test(d) ? 'ba' : /master|mathesis|m\.?phil/.test(d) ? 'ma' : 'phd'; } when(x, g('date') || g('year'), g('month'), g('day')); x.doi = raw('doi'); x.url = raw('url') || (/https?:\S+/.exec(raw('howpublished')) || [''])[0]; x.acc = /^\d{4}-\d\d-\d\d/.test(g('urldate')) ? g('urldate').slice(0, 10) : ''; x.db = g('database'); x.ver = g('version'); x.dept = g('department'); x.me = g('recipient'); return x.title || x.by ? tidy(x) : null;
  }
  const monthOf = (v) => { v = low(one(v)).replace(/\.$/, ''); if (!v) return 0; if (/^\d+$/.test(v)) return +v; const s3 = MAC.indexOf(v.slice(0, 3)); if (s3 >= 0 && !/^mar?g/.test(v)) return s3 + 1; return { spring: 21, summer: 22, fall: 23, autumn: 23, winter: 24 }[v] || 0; };
  function when(x, date, m, d) { const q = /^(\d{4})[-/](\d{1,2})(?:[-/](\d{1,2}))?$/.exec(date); if (q) { x.y = q[1]; x.m = +q[2]; x.d = +(q[3] || 0); return; } x.y = date.replace(/\/+$/, ''); const e = /^(\d{1,2})\s+(\D+)$|^(\D+?)\s+(\d{1,2})$/.exec(m); x.m = monthOf(e ? e[2] || e[3] : m.split(/[-/\u2013]/)[0]); x.d = +(d || (e ? e[1] || e[4] : 0)) || 0; }

  /* ================= RIS ================= */
  const R_TYPE = { book: 'BOOK', chapter: 'CHAP', web: 'ELEC', journal: 'JOUR', news: 'NEWS', video: 'VIDEO', report: 'RPRT', thesis: 'THES', law: 'STAT', ai: 'ELEC' };
  function ris(items) {
    return items.map((v) => {
      const x = tidy(v), P = people(x), L = [], put = (k, t) => { if (t) L.push(k + '  - ' + t); }, nm = (k, l) => l.forEach((n) => put(k, n.o ? n.l + (/ /.test(n.l) && !/,/.test(n.l) ? '' : ',') : inv(n))); put('TY', R_TYPE[x.type]); nm(x.isEd ? 'ED' : 'AU', P.a); if (less({ by: x.by })) put(x.isEd ? 'ED' : 'AU', 'et al.'); nm(x.isEd ? 'A3' : x.type === 'chapter' ? 'A2' : 'ED', P.e); nm('A4', P.t);
      put('TI', x.title); put(x.type === 'law' ? 'CY' : 'T2', x.cont); put('PB', x.pub); if (x.type !== 'law') put('CY', x.place); put('PY', x.y); if (x.m) put('DA', x.y + '/' + (x.m > 12 ? '//' + SEASONS[x.m] : String(x.m).padStart(2, '0') + '/' + (x.d ? String(x.d).padStart(2, '0') : '') + '/')); put('ET', x.edn || x.ver); put('VL', x.vol); put('IS', x.iss); put('M1', x.num);
      { const m = /^([^-,]+)-([^-,]+)$/.exec(x.pp); if (m) { put('SP', m[1]); put('EP', m[2]); } else put('SP', x.pp); } if (x.type === 'thesis') put('M3', DEG.har[x.deg].replace(RS, '\'')); if (x.type === 'ai') put('M3', 'AI chat'); put('DO', x.doi); put('UR', x.url); put('Y2', x.acc.replace(/-/g, '/')); put('DP', x.db); put('C5', x.asis ? 'as typed' : ''); put('C6', x.dept); put('C4', !x.by && x.ed && x.type !== 'chapter' ? 'title first' : ''); put('C7', x.me); put('C8', x.keep.join('|')); L.push('ER  - '); return L.join('\r\n') + '\r\n';
    }).join('\r\n');
  }
  function readRis(src) {
    const out = []; let f = null, k = ''; const add = (t, v) => { (f[t] = f[t] || []).push(v); };
    src.split(/\r\n|\r|\n/).forEach((line) => { const m = /^\s*([A-Z][A-Z0-9])\s{1,2}-(?:\s(.*))?$/.exec(line); if (m) { k = m[1]; const v = one(m[2] || ''); if (k === 'TY') { f = { TY: [v] }; return; } if (!f) return; if (k === 'ER') { const x = fromRis(f); if (x) out.push(x); f = null; return; } if (v) add(k, v); } else if (f && k && f[k] && one(line)) f[k][f[k].length - 1] += ' ' + one(line); }); if (f) { const x = fromRis(f); if (x) out.push(x); } return out.slice(0, 3000);
  }
  function fromRis(f) {
    const g = (...k) => { for (const q of k) if (f[q] && f[q][0]) return f[q][0]; return ''; }, ty = g('TY').toUpperCase(), x = { orgs: {} }; x.type = { BOOK: 'book', EDBOOK: 'book', EBOOK: 'book', CHAP: 'chapter', ECHAP: 'chapter', CONF: 'chapter', CPAPER: 'chapter', JOUR: 'journal', EJOUR: 'journal', JFULL: 'journal', ABST: 'journal', INPR: 'journal', NEWS: 'news', MGZN: 'news', BLOG: 'news', VIDEO: 'video', MPCT: 'video', SOUND: 'video', RPRT: 'report', GOVDOC: 'report', THES: 'thesis', STAT: 'law', LEGAL: 'law', BILL: 'law', CASE: 'law' }[ty] || 'web'; if (g('M3') === 'AI chat') x.type = 'ai';
    const add = (k, l) => { if (!l || !l.length) return; const more = l.some((v) => LESS.test(v)); l = l.filter((v) => !LESS.test(v)); const q = nameLines(l.map((v) => { const z = v.replace(/,\s*$/, ''), c = z.split(/\s*,\s*/); if (v !== z || (c.length === 1 && (/ /.test(z) || autoOrg(z)))) return { l: z, f: '', s: '', o: true }; return c.length === 1 ? { l: z, f: '', s: '', o: false } : { ...person(z), o: false }; })); x[k] = (x[k] ? x[k] + '\n' : '') + q.t + (more ? '\net al.' : ''); Object.assign(x.orgs, q.o); };
    const au = [...(f.AU || []), ...(f.A1 || [])], ed = x.type === 'chapter' ? [...(f.A2 || []), ...(f.ED || [])] : f.ED || []; if (!au.length && ed.length && x.type !== 'chapter' && g('C4') !== 'title first') { add('by', ed); x.isEd = true; add('ed', f.A3); } else { add('by', au); add('ed', ed); } add('tr', f.A4);
    x.title = g('TI', 'T1', 'CT'); const cont = x.type === 'journal' ? g('T2', 'JO', 'JF', 'JA') : g('T2', 'BT', 'JO', 'JF'); if (!x.title && g('BT')) x.title = g('BT'); x.cont = x.type === 'law' ? g('CY') : x.type === 'book' || x.type === 'report' || x.type === 'thesis' ? '' : cont || (x.type === 'web' || x.type === 'video' ? g('PB') : ''); x.pub = x.type === 'web' || x.type === 'video' ? '' : g('PB'); x.place = x.type === 'law' ? '' : g('CY', 'PP');
    const da = g('DA', 'PY', 'Y1').split('/'), py = g('PY', 'Y1', 'DA').split('/')[0]; x.y = py || da[0]; x.m = monthOf(da[1] || '') || monthOf(da[3] || ''); x.d = +(da[2] || 0) || 0; if (x.type === 'ai') x.ver = g('ET'); else x.edn = g('ET'); x.vol = g('VL'); x.iss = g('IS'); x.num = g('M1'); if (['journal', 'news'].includes(x.type) && !x.iss) { x.iss = x.num; x.num = ''; } const sp = g('SP').replace(/[\u2013\u2014]/g, '-'), ep = g('EP'); x.pp = sp && ep && ep !== sp && !sp.includes('-') ? sp + '-' + ep : sp || ep;
    if (x.type === 'thesis') x.deg = /bachelor/i.test(g('M3')) ? 'ba' : /master|m\.?phil/i.test(g('M3')) ? 'ma' : 'phd'; x.doi = g('DO'); x.url = g('UR', 'LK', 'L2'); { const q = /^(\d{4})\/(\d\d?)\/(\d\d?)/.exec(g('Y2')); x.acc = q ? q[1] + '-' + q[2].padStart(2, '0') + '-' + q[3].padStart(2, '0') : ''; } x.db = g('DP'); x.asis = g('C5') === 'as typed'; x.dept = g('C6'); x.me = g('C7'); x.keep = g('C8') ? g('C8').split('|') : []; return x.title || x.by ? tidy(x) : null;
  }
  function read(text) { text = String(text || '').replace(/^\ufeff/, ''); if (/^\s*TY\s{1,2}-/m.test(text)) return readRis(text); if (/@\s*[A-Za-z]+\s*[{(]/.test(text)) return readBib(text); return []; }

  /* ================= to paste, and the Word file ================= */
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '');
  const html = (l, o) => { o = o || {}; const font = 'font-family:\'Times New Roman\',serif;font-size:12pt;', lh = 'line-height:' + (o.dbl ? '200%' : '100%') + ';'; return (o.head ? '<p style="margin:0 0 ' + (o.dbl ? '0' : '12pt') + ';text-align:center;' + lh + font + '"><b>' + esc(o.head) + '</b></p>' : '') + l.map((r) => '<p style="margin:0 0 ' + (o.dbl ? '0' : '6pt') + ' .5in;text-indent:-.5in;' + lh + font + '">' + (r.label ? esc(r.label) + '&nbsp;&nbsp;' : '') + r.runs.map((q) => (q[1] ? '<i>' + esc(q[0]) + '</i>' : esc(q[0]))).join('') + '</p>').join(''); };
  const inline = (runs) => '<span>' + runs.map((q) => (q[1] ? '<i>' + esc(q[0]) + '</i>' : esc(q[0]))).join('') + '</span>', plain = (l, head) => (head ? head + '\r\n\r\n' : '') + l.map((r) => (r.label ? r.label + ' ' : '') + textOf(r.runs)).join('\r\n\r\n') + '\r\n';
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })(), crc = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(files) {
    const enc = new TextEncoder(), parts = [], dir = []; let at = 0; const put = (b) => { parts.push(b); at += b.length; }, u = (l) => { const b = new Uint8Array(l.reduce((a, q) => a + q[1], 0)), v = new DataView(b.buffer); let i = 0; l.forEach(([n, k]) => { if (k === 2) v.setUint16(i, n, true); else v.setUint32(i, n, true); i += k; }); return b; };
    files.forEach(([name, text]) => { const nm = enc.encode(name), d = enc.encode(text), c = crc(d), h = [[20, 2], [0x0800, 2], [0, 2], [0, 2], [0x5a21, 2], [c, 4], [d.length, 4], [d.length, 4], [nm.length, 2], [0, 2]], off = at; put(u([[0x04034b50, 4], ...h])); put(nm); put(d); dir.push([u([[0x02014b50, 4], [20, 2], ...h, [0, 2], [0, 2], [0, 2], [0, 4], [off, 4]]), nm]); });
    const start = at; dir.forEach(([a, b]) => { put(a); put(b); }); const size = at - start; put(u([[0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [start, 4], [0, 2]])); const out = new Uint8Array(at); let i = 0; parts.forEach((b) => { out.set(b, i); i += b.length; }); return out;
  }
  function docx(l, o) {
    o = o || {}; const pg = o.paper === 'letter' ? [12240, 15840] : [11906, 16838], sp = o.dbl ? '<w:spacing w:before="0" w:after="0" w:line="480" w:lineRule="auto"/>' : '<w:spacing w:before="0" w:after="120" w:line="240" w:lineRule="auto"/>', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
    const run = (t, it, b) => '<w:r>' + (it || b ? '<w:rPr>' + (b ? '<w:b/><w:bCs/>' : '') + (it ? '<w:i/><w:iCs/>' : '') + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + esc(t) + '</w:t></w:r>';
    const body = (o.head ? '<w:p><w:pPr><w:keepNext/>' + sp + '<w:jc w:val="center"/></w:pPr>' + run(o.head, false, true) + '</w:p>' : '') + l.map((r) => '<w:p><w:pPr>' + sp + '<w:ind w:left="720" w:hanging="720"/></w:pPr>' + (r.label ? run(r.label) + '<w:r><w:tab/></w:r>' : '') + r.runs.map((q) => run(q[0], q[1])).join('') + '</w:p>').join('');
    return zip([['[Content_Types].xml', X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'],
      ['_rels/.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/_rels/document.xml.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['word/styles.xml', X + '<w:styles ' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>'],
      ['word/document.xml', X + '<w:document ' + NS + '><w:body>' + body + '<w:sectPr><w:pgSz w:w="' + pg[0] + '" w:h="' + pg[1] + '"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>']]);
  }

  root.CITE = { less, TYPES, STYLES, TEXT, NAMES, SEASONS, MONTHS, HEAD, NUMBERED, tidy, names, people, autoOrg, first, inv, shape, recase, lowered, altered, shown, wants, kindOf, reference, inText, arrange, compose, textOf, bibtex, ris, read, readBib, readRis, html, inline, plain, docx, esc, link, isLatin: lat };
})(typeof window !== 'undefined' ? window : globalThis);
