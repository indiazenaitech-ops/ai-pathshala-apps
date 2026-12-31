/* The home page in 12 languages (/, /hi/, /ta/ ...): the AI assistant (see CLAUDE.md). Puts it together: loads the site's own catalog, listens, asks the brain, moves the 3D world, speaks. */
import { createBrain } from './brain.js';
import { STR, SHELVES, FONTS, addLang, isolate } from './strings.js';
import { createVoice, RECORDED } from './voice.js';
import { createPages, PAGES } from './pages.js';
import { tongueHere, allowed } from './place.js';
import { SITE } from './own.js';
/* the same places on the device as shared/edu.js: the chosen language, and "My tools" */
const edu = { get(k) { try { return localStorage.getItem('edu.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('edu.' + k, v); } catch (e) { } }, list(k) { try { const a = JSON.parse(edu.get('my.' + k)); return Array.isArray(a) ? a : []; } catch (e) { return []; } } };

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], body = document.body;
const keep = { get(k, d) { try { return localStorage.getItem('aip.agent.' + k) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('aip.agent.' + k, v); } catch (e) { } } };
/* Movement: the device's setting ("Reduce Motion" on an iPhone) unless the person has chosen here (More > moving cards and pictures, edu.motion). offer: a button for it on the
   first screen, for a device with that setting, on the first visits only: many have it switched on to save the battery and take the page for broken */
const asks = matchMedia('(prefers-reduced-motion: reduce)').matches, chosen = edu.get('motion'), calm = chosen ? chosen === 'off' : asks, offer = asks && !chosen && Number(keep.get('still', 0)) < 6;
document.documentElement.dataset.motion = calm ? 'off' : 'on'; if (offer) keep.set('still', Number(keep.get('still', 0)) + 1);
function setMotion(on) { edu.set('motion', on ? 'on' : 'off'); location.reload(); }

const HERE = new URL('../', import.meta.url);        /* the ai/ folder */
let lang = document.documentElement.lang || 'en';        /* each language has its own address */
/* the two languages this page changes between in place: English and its own (Hindi on the English page). Any other one is a page to open */
const PAIR = SITE ? ['en'] : ['en', lang === 'en' ? 'hi' : lang], OWN = PAIR[PAIR.length - 1], BRAND = SITE ? SITE.name : 'AI Pathshala';
const speak = l => { if (SITE) return true; edu.set('lang', l); if (PAIR.includes(l)) return false; location.href = '/' + l + '/'; return true; };
/* "I use a screen reader": the page keeps its own voice off, leaves the 3D world out (the tools are a plain list) and moves the focus to what is new */
let reader = keep.get('reader', '') === '1'; if (reader) body.classList.add('no3d');
let loud = !reader && keep.get('sound', '1') === '1', gated = false, introOn = false, view = 'talk', state = 'idle', last = [], shown = [], lastQuery = '', lastSaid = null, frontAt = 0, talking = false, job = 0;
let scene = null, brain = null, apps = [], videos = [], bySlug = new Map(), byVid = new Map(), shelves = [], centre = null, floorNow = 0, hall = true, fromHall = false;        /* hall: Explore shows the categories, not one category's tools */
const L = () => STR[lang], base = () => (lang === 'en' ? '/' : '/' + lang + '/');
/* a category is a card too (type 'cat'): its topic page, for whoever opens it as a link, and its picture */
const HUB = { 'learn-ai': 'learn-ai', everyday: 'everyday-tools', business: 'business-tools', marketing: 'marketing-tools', 'teacher-tools': 'teacher-tools', 'study-skills': 'study-tools', math: 'maths-tools', science: 'science-labs', coding: 'coding-practice', languages: 'language-learning', data: 'data-tools', 'digital-safety': 'online-safety', games: 'games', team: 'team-games' };
const href = it => it.type === 'cat' ? base() + 'free/' + HUB[it.cat] + '/' : it.type === 'video' ? 'https://www.youtube.com/watch?v=' + it.id : base() + 'apps/' + it.slug + '/' + (it.part ? '#' + it.part : '');
const name = it => it.type === 'cat' ? L().cats[it.cat] : it.type === 'video' ? byVid.get(it.id).title : bySlug.get(it.slug).title[lang];

/* ---------- data ---------- */
/* no single file may hold the page up: what is late by ms counts as missing */
const within = (p, ms, instead) => Promise.race([p, new Promise((ok, no) => setTimeout(() => instead === undefined ? no(new Error('too slow')) : ok(instead), ms))]);
const twice = get => within(get(), 12000).catch(() => new Promise(r => setTimeout(r, 1200)).then(() => within(get(), 30000)));
function catalog(l) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/catalog/' + l + '.js'; s.onload = () => ok(window.EDU_CAT); s.onerror = no; document.head.append(s); }); }
async function load() {
  const [en, own, list] = await Promise.all([twice(() => catalog('en')), SITE ? null : twice(() => catalog(OWN)), twice(() => fetch(new URL('data/videos.json', HERE)).then(r => r.json())).catch(() => [])]), H = new Map((own || en).apps.map(a => [a.s, a]));       /* both catalogs fill the same variable; each is read the moment its own script has run */
  apps = en.apps.map(a => { const h = H.get(a.s) || a; return { slug: a.s, cat: a.c, title: { en: a.t, [OWN]: isolate(h.t, OWN) }, desc: { en: a.d, [OWN]: isolate(h.d, OWN) }, tags: a.k + ' ' + h.k }; });
  bySlug = new Map(apps.map(a => [a.slug, a]));
  videos = list.filter(v => !v.from || Date.parse(v.from) <= Date.now()); byVid = new Map(videos.map(v => [v.id, v]));
  shelves = SHELVES.map(c => ({ cat: c, items: apps.filter(a => a.cat === c).map(a => ({ type: 'tool', slug: a.slug })) })).filter(s => s.items.length);
  brain = createBrain({ apps, videos, popular: en.pop, strings: STR }); if (lang === 'hi') hindi(); if (facts.got) brain.facts(facts.got);
}
/* everyday questions the page answers itself: tomorrow's date, Diwali, 5 km in miles, helplines (facts.js). A moment after everything else, or as soon as somebody asks something */
function facts() {
  return facts.on || (facts.on = Promise.all([import('./facts.js'), ...PAIR.map(l => Promise.all([import('./facts/' + l + '.js'), fetch(new URL('data/facts-' + l + '.json', HERE)).then(r => r.json())]))]).then(([m, ...all]) => {
    const langs = {}; all.forEach(([w, data], i) => { if (SITE) SITE.facts(w.default, data); const s = STR[PAIR[i]]; langs[PAIR[i]] = Object.assign(m.fromWords(s), w.default, { data }); });
    facts.got = m.createFacts(langs); if (brain) brain.facts(facts.got); return facts.got;
  }).catch(() => { facts.on = null; return null; }));
}
/* the table of spoken Hindi (32 KB): at once on the Hindi page, on the English page when somebody speaks or asks something the rules do not know */
let table = null; const hindi = () => table || (table = L().words || SITE ? Promise.resolve() : import('./lang/hi-words.js').then(m => brain.learn(m.default)).catch(() => { table = null; }));
/* the language the microphone listens in: the page's own, or the other one the person chose with the button */
let ear = ''; const tongue = () => ear || lang, other = () => (ear ? lang : lang === 'en' ? 'hi' : 'en');
function retry() { const l = other(), once = button(L().ui.again, 'hot again', () => mic()); return SITE ? [once] : [once, button(STR[l].ui.speak_in, 'quiet other', () => { ear = l === lang ? '' : l; mic(); })]; }
/* what a card shows */
function info(it) {
  if (it.type === 'cat') return { type: 'cat', cat: it.cat, title: name(it), desc: '', note: L().ui.list_h(shelves.find(s => s.cat === it.cat).items.length), icon: '/shared/img/hub3d/' + HUB[it.cat] + '.webp', open: L().ui.open };
  if (it.type === 'video') { const v = byVid.get(it.id); return { type: 'video', cat: 'video', title: v.title, desc: '', note: v.min ? L().ui.min(v.min) : '', open: L().ui.watch }; }
  const a = bySlug.get(it.slug); return { type: 'tool', slug: it.slug, cat: a.cat, title: a.title[lang], desc: a.desc[lang], icon: '/shared/img/app3d/' + it.slug + '.webp', open: L().ui.open };
}
/* the ring on the talking screen: one card for each category */
const ring = () => shelves.map(s => ({ type: 'cat', id: 'cat-' + s.cat, cat: s.cat }));

/* ---------- talking ---------- */
function setState(s) { state = s; body.dataset.state = s; if (scene) scene.setState(s); const t = s === 'listening' ? L().ui.listening + '…' : L().ui.speak; $$('.mic').forEach(b => b.setAttribute('aria-label', t)); $('#q').placeholder = s === 'listening' ? L().ui.listening + '…' : L().ui.placeholder; }
function write(text, held) {        /* held: the words wait for the recorded voice, which shows each one as it is said */
  const h = $('#reply'); h.classList.toggle('long', text.length > 95); h.classList.toggle('held', !!held); h.classList.toggle('brief', !!last[frontAt] && text.startsWith(name(last[frontAt]))); h.textContent = '';
  if (reader) { h.textContent = text; return; }        /* one piece, not a stop at every word */
  text.split(' ').forEach((w, i) => { const s = document.createElement('i'); s.style.setProperty('--i', held ? 0 : i); s.textContent = w; h.append(s, ' '); });
}
/* What a screen reader is told. The words on screen are not a live region: when the page says them aloud itself, two voices would talk at once.
   tell: for what is NOT said aloud. follow: the button that was pressed is gone, or the question was sent, so the person's place moves on with them */
let telling = 0; function tell(text) { const p = $('#tell'); p.textContent = ''; clearTimeout(telling); telling = setTimeout(() => { p.textContent = text; telling = setTimeout(() => { p.textContent = ''; }, 9000); }, 80); }
const lost = () => { const a = document.activeElement; return !a || a === body || !a.getClientRects().length; };
function follow(to) { const e = (reader || lost()) && $(to); if (e) e.focus({ preventScroll: true }); return !!e; }
/* a view opened with the keyboard or by a screen reader (their press has no pointer behind it): on to its heading */
const byHand = e => reader || !e.detail;
function toView() { const h = $(view === 'talk' ? '#reply' : view !== 'explore' ? '#' + view + '-h' : listing ? '#list-h' : '#stage-explore'); if (!h) return; if (!h.hasAttribute('tabindex')) h.tabIndex = -1; h.focus({ preventScroll: true }); }
function reveal(k) { $$('#reply i').forEach((e, i) => { if (i <= k) e.classList.add('on'); }); }
function button(label, cls, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (cls || ''); b.textContent = label; b.onclick = fn; return b; }
function link(it, label, cls) { const a = document.createElement('a'); a.className = cls || ''; a.href = href(it); a.textContent = label; if (it.type === 'video') { a.target = '_blank'; a.rel = 'noopener'; a.title = L().ui.new_tab; } if (it.type === 'cat') a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go('explore', it.cat); if (byHand(e)) toView(); }); return a; }
function open(it) { const a = link(it, ''); a.style.display = 'none'; body.append(a); a.click(); a.remove(); }
function tries(on) { const box = $('#try'); box.hidden = !on; box.textContent = ''; if (on) L().try.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => ask(t); box.append(b); }); }

const phone = () => innerWidth < 560;
/* on a phone the row of answers is swiped: the words follow the card in front. The button to open a tool is on its card (scene.js) */
let firstSay = '', swiped = 0;
function onFront(it, i) {
  if (!last.length || i === frontAt) return;
  { frontAt = i; voice.hush(); if (state === 'speaking') setState('idle'); write(i ? (it.type !== 'tool' ? name(it) : L().only(name(it), bySlug.get(it.slug).desc[lang])) : firstSay); clearTimeout(swiped); const id = job; swiped = setTimeout(() => { if (id !== job || frontAt !== i || !loud || state !== 'idle' || $('#hits').contains(document.activeElement)) return;        /* a link with the focus is read by the screen reader */
    const c = toolClip(it); if (c) { write(c.t, true); setState('speaking'); heard.push(c.key); voice.play(c, { word: reveal }).then(ok => { if (!ok) { reveal(1e3); setState('idle'); } }); } }, 450); }
}
function present(r, said, held) {
  body.classList.toggle('answered', !!(r.items.length || said)); last = r.items; const you = $('#you'); you.hidden = !said; you.textContent = said || '';
  frontAt = 0; write(r.say, held); firstSay = r.say; if (scene) scene.results(r.items);
  const acts = $('#acts'), hits = $('#hits'); acts.textContent = ''; hits.textContent = '';
  if (r.items.length) {
    /* the cards carry the button. Only where the 3D world cannot be, or is still not here after a while, there is an ordinary one */
    if (!scene || reader) { if (body.classList.contains('no3d')) plainOpen(); else { const id = job; setTimeout(() => { if (id === job && !scene) plainOpen(); }, 6000); } } acts.append(button(L().ui.clear, 'quiet', clear));
    r.items.forEach(it => { const li = document.createElement('li'), a = link(it, name(it)); a.onfocus = () => scene && scene.focus(it.slug || it.id); a.onblur = () => scene && scene.focus(null); li.append(a); hits.append(li); });
  } else if (said) acts.append(button(L().ui.clear, 'quiet', clear));
  if (r.page) { const a = document.createElement('a'); a.className = 'btn hot late'; a.href = base() + r.page.href; a.textContent = r.page.name; acts.prepend(a); }        /* a festival's date: its place on the page with all of them. In place of the ordinary Open button (late): two fit beside each other */
  if (r.retry) acts.replaceChildren(...acts.querySelectorAll('.late'), ...retry());        /* two buttons fit beside each other on a phone, three do not */
  if (offer && !said && !r.items.length && !acts.children.length) acts.append(mover()); tries(!r.items.length); measure();
}
const mover = () => button(L().ui.motion_on, 'quiet', () => setMotion(true));
function plainOpen() { const it = last[0]; if (it && !$('#acts .late')) $('#acts').prepend(link(it, it.type === 'video' ? L().ui.watch : L().ui.open_x(name(it)), 'btn hot late')); }
function clear() { home(true); follow(state === 'speaking' ? '#try button' : '#reply'); }
function home(aloud) {
  ear = ''; job++; endIntro(); voice.hush(); voice.stopListening(); talking = false; last = []; shown = []; lastQuery = ''; setState('idle'); if (gated) return gate();
  const clip = aloud === true && loud ? voice.take(lang, 'home') : null; present({ say: clip ? clip.t : L().greet(new Date().getHours()), items: [] }, '', !!clip); if (clip) reply(clip.t, false, null, clip, true);
}
/* clip: a recorded take. held: the words on screen are the words being said */
/* the recorded line of a tool, if it still says what the page says (the site's wording may have changed since) */
function toolClip(it) { if (!it || it.type !== 'tool') return null; const a = bySlug.get(it.slug), c = voice.tool(lang, it.slug); return c && c.t === L().only(a.title[lang], a.desc[lang]) ? c : null; }
function reply(text, spoken, then, clip, held) {
  if (!loud && (!spoken || reader)) { setState('idle'); if (then) then(); return; }
  setState('speaking'); if (!clip) { voice.speak(text, lang, then); return; } heard.push(clip.key); const id = job;
  voice.play(clip, { word: held ? reveal : null, done: held || spoken ? then : () => { tell(text); if (then) then(); } }).then(ok => { if (ok || id !== job) return; reveal(1e3); setState('idle'); tell(text); if (then) then(); });        /* not held: the recording said something shorter than the words on screen */
}
const heard = [];

/* ---------- opening: a browser stays silent until the page is touched, so the first thing is one button ---------- */
const met = { get now() { try { return sessionStorage.getItem('aip.agent.on') === '1'; } catch (e) { return false; } }, set() { try { sessionStorage.setItem('aip.agent.on', '1'); } catch (e) { } } };
function introKey() { const h = new Date().getHours(); return keep.get('met', '') ? 'back' : SITE ? 'hello' : 'intro_' + (h < 5 ? 'late' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'); }
function gate() {
  gated = true; body.classList.add('gate'); body.classList.remove('answered'); $('#you').hidden = true; tries(false); write(L().ui.gate_h); const acts = $('#acts'); acts.textContent = '';
  acts.append(button(L().ui.start, 'hot go', () => begin(true)), button(L().ui.start_quiet, 'quiet', () => begin(false))); const near = SITE && SITE.offer(); if (near) acts.append(button(near.label, 'quiet loc', () => country(near.c, x => { gate(); write(x); tell(x); }))); if (!SITE && firstTime()) acts.append(button(L().ui.loc, 'quiet loc', () => byPlace(x => { write(x); tell(x); }))); if (offer) acts.append(mover()); measure();
}
/* the other site: a country instead of a language. Its money, numbers and dates, kept on this device for every tool */
function country(code, say) { const t = SITE.choose(code); if (t) say(t); }
/* the language of the place: only when it is asked for, and worked out on this device (place.js). Then it is remembered like any other choice */
async function byPlace(tell, quiet) {
  tell(L().ui.loc_wait); let l = ''; try { l = await tongueHere(); } catch (e) { }
  if (!l) { if (quiet) return; if (gated) { ungate(); home(); } go('languages'); $('#loc-note').textContent = L().ui.loc_no; return; }
  edu.set('lang', l); try { sessionStorage.removeItem('aip.home'); } catch (e) { } if (l !== lang) { location.replace('/' + (l === 'en' ? '' : l + '/')); return; }        /* replace: the first address would send Back here again */
  if (gated) gate(); else tell('✓ ' + $('#m-langs a[hreflang=' + l + ']').textContent);
}
const firstTime = () => !edu.get('lang') && !keep.get('met', '');
function ungate() { gated = false; body.classList.remove('gate'); met.set(); }
function begin(sound) { ungate(); loud = sound; keep.set('sound', sound ? '1' : '0'); soundLabel(); if (sound) introduce(introKey(), true).then(ok => { if (!ok) { home(); follow('#reply'); } }); else { home(); follow('#reply'); } }
/* the introduction, one sentence on the screen at a time */
function introduce(key, pressed) {
  const clip = voice.take(lang, key); if (!clip) { home(); return Promise.resolve(false); }
  job++; voice.stopListening(); const id = job, all = clip.t.split(' '), parts = []; let cur = [];
  all.forEach((w, i) => { cur.push(i); if (/[.!?।۔؟]$/.test(w) && cur.map(k => all[k]).join(' ').length > 15) { parts.push(cur); cur = []; } }); if (cur.length) parts.push(cur);
  let at = -1; const show = k => { if (id !== job) return; k = Math.min(k, all.length - 1); if (k < 0) return; const p = parts.findIndex(x => x.includes(k)); if (p !== at) { at = p; write(parts[p].map(i => all[i]).join(' '), true); } reveal(k - parts[p][0]); };
  return voice.play(clip, { word: show, done: () => { if (id !== job) return; endIntro(); setState('idle'); if (pressed) follow('#try button'); } }).then(ok => {
    if (!ok || id !== job) return ok; heard.push(clip.key); if (gated) ungate(); keep.set('met', '1'); introOn = true; $('#you').hidden = true; if (scene) scene.results([]); last = []; setState('speaking'); tries(false);
    const acts = $('#acts'); acts.textContent = ''; if (parts.length > 2) acts.append(button(L().ui.skip, 'quiet', () => { home(); follow('#reply'); })); if (pressed) follow('#acts button'); measure(); voice.warm(lang, ['found', 'one', 'lesson', 'opening', 'home', 'notHeard']); return true;
  });
}
function endIntro() { if (!introOn) return; introOn = false; $('#acts').textContent = ''; tries(true); measure(); }
function ask(text, spoken, guesses) {        /* guesses: what else the microphone may have heard */
  text = text.trim(); if (!text) return; if (!brain) { const id = job; ready.then(() => { if (id === job && brain) ask(text, spoken, guesses); }); return; } endIntro(); if (gated) ungate(); const id = ++job; voice.hush(); $('#q').value = ''; sendable(); talking = !!spoken;
  const you = $('#you'); you.hidden = false; you.textContent = text; setState('thinking');
  if (view !== 'talk') go('talk');
  setTimeout(async () => {
    if (id !== job) return; const look = () => { try { return brain.hear([text].concat(guesses || []), { lang, last, shown, query: lastQuery, said: lastSaid, max: 5 }); } catch (e) { console.error(e); return { say: L().unknown, items: [] }; } };        /* never left thinking */
    await within(facts(), 4000, null); if (!L().words && (spoken || lang === 'hi' || /[\u0900-\u097f]/.test(text))) await within(hindi(), 2500, null); let r = look();
    if ((r.hint || r.cover < 1) && !L().words) { await within(hindi(), 2500, null); r = look(); } if (id !== job) return; const a = r.action || {}; if (r.heard) text = r.heard;
    if (r.near && r.near.length) { r.say = L().nearly; r.items = r.near; } const W = facts.got && facts.got.ways, en = W && brain.inWords(text, lang); if (W) r.items = r.items.map(it => (it.type === 'tool' ? { ...it, part: W.part(it.slug, text, en) } : it));        /* "sip calculator": the tool opens at that part */
    r.retry = spoken && r.hint; if (a.href && !r.say) r.say = L().opening;
    if (a.stop) return home();
    if (a.lang) { if (speak(a.lang)) return; setLang(a.lang, true); }
    if (a.go === 'voice') return go('voice', true);
    if (r.query) { shown = r.query === lastQuery ? shown.concat(r.items) : r.items; lastQuery = r.query; lastSaid = r.said; }
    const aloud = loud || (spoken && !reader), named = aloud && /^(found|one|surprise)$/.test(r.cue || '') ? toolClip(r.items[0]) : null, clip = named || (aloud ? voice.take(lang, r.cue || r.say) : null), held = !!clip && (!!named || !r.cue); if (held) r.say = clip.t;
    if (a.go) { last = []; present({ say: L().greet(new Date().getHours()), items: [] }); go(a.go, a.cat); if (reader || lost()) toView(); reply(r.say, spoken, null, clip); return; }
    present(r, text, held);
    const leave = a.open ? href(a.open) : a.href ? base() + a.href : '';
    if (leave) { let gone = false; const out = () => { if (!gone && id === job) { gone = true; location.href = leave; } }; reply(r.say, spoken, () => setTimeout(out, clip ? 80 : 700), clip, held); setTimeout(out, 2600); return; }
    /* spoken to? then answer aloud and listen for what comes next, like a conversation */
    reply(r.speech || r.say, spoken, spoken && !reader ? () => { if (id === job && talking && view === 'talk') voice.listen(tongue(), true); } : null, clip, held);
    const now = state === 'speaking'; if (!follow(now ? '#you' : '#reply') && !now) tell(r.speech || r.say);
  }, calm ? 60 : 520);
}
const voice = createVoice({
  state: s => { if (view === 'voice') return void (only && only.heard.state(s)); if (s === 'listening') { if (view !== 'talk') go('talk'); $('#q').value = ''; } setState(s); }, beat: () => scene && scene.pulse(.3), level: v => scene && scene.voice(v), said: () => { if (state === 'speaking') setState('idle'); },
  interim: t => { if (view === 'voice') only.heard.interim(t); else $('#q').value = t; }, final: (t, more) => { if (view === 'voice') only.heard.final(t, more); else ask(t, true, more); },
  problem: k => { if (view === 'voice') return void only.heard.problem(k); talking = false; setState('idle'); if (view !== 'talk') go('talk'); $('#you').hidden = true; const t = k === 'blocked' ? L().micBlocked : k === 'none' ? L().micNone : k === 'net' ? L().micNet : L().notHeard, clip = loud ? voice.take(lang, t) : null; write(clip ? clip.t : t, !!clip); if (k === 'silence' || k === 'net') { $('#acts').replaceChildren(...retry()); measure(); } if (clip) reply(clip.t, true, null, clip, true); else tell(t); }
});
function mic() {
  if (state === 'listening') return voice.finish(); job++; endIntro(); if (gated) { ungate(); home(); } reveal(1e3);
  if (!keep.get('told', '')) { keep.set('told', '1'); const n = $('#note'); n.textContent = L().ui.voice_note; n.hidden = false; setTimeout(() => { n.hidden = true; measure(); }, 12000); }
  if (brain) hindi(); voice.listen(tongue());
}

/* ---------- the talk-only screen (#voice, talk.js): nothing to look at, the whole screen is one button. Kept until the person leaves it ---------- */
let only = null, coming = null;
const talkOnly = () => coming || (coming = import('./talk.js').then(m => only = m.createTalk({
  voice, keep, lang: () => lang, L, facts: () => within(facts(), 8000, null), name, about: it => it.type === 'video' ? L().lesson(name(it), byVid.get(it.id).min) : L().only(name(it), bySlug.get(it.slug).desc[lang]), line: it => it.type === 'video' ? null : voice.tool(lang, it.slug),
  think: async (t, more, last) => { await within(Promise.all([ready, facts()]), 20000, null); if (!brain) return null; if (!L().words) await within(hindi(), 2500, null); return brain.hear([t].concat(more), { lang, last, shown: [], query: '', said: null, max: 5, talk: true }); },
  open: it => { location.href = href(it); }, way: a => { if (a.href) location.href = base() + a.href; else { go(a.go, a.cat); toView(); } }, tongue: l => { if (speak(l)) return; setLang(l, true); only.hello(); },
  data: l => fetch(new URL('data/apps-' + l + '.json', HERE)).then(r => (r.ok ? r.json() : null)).catch(() => null), leave: () => { back = true; go('talk'); back = false; home(); toView(); }
})).catch(() => { coming = null; return null; }));

/* ---------- views ---------- */
let ready = Promise.resolve(), listing = false, page = '', back = false;       /* back: arriving by the browser's Back button or an address, not by a tap */
const titleNow = () => body.dataset['title' + lang[0].toUpperCase() + lang[1]], still = () => document.hidden || listing || reader || view === 'page' || view === 'voice';
const pages = createPages({ box: $('#v-page'), L, lang: () => lang, base, apps: () => apps, title: s => bySlug.get(s).title[lang], href: s => base() + 'apps/' + s + '/', go: (v, x) => go(v, x) });
function showPage(o) { const id = page; pages.show(id, o).then(t => { if (t && page === id) document.title = t + ' | ' + BRAND; }); }
function arrive() { back = true; go(location.hash.slice(1) || 'talk'); back = false; }
function go(v, cat) {
  const deep = /^explore\/([\w-]+)$/.exec(v); if (deep) { v = 'explore'; cat = deep[1]; } if (v === 'explore' && shelves.length && !shelves.some(s => s.cat === cat)) cat = '';        /* #explore: the categories, #explore/math: the tools of one */
  const said = /^voice\/(\w+)$/.exec(v); if (said) { v = 'voice'; cat = said[1]; }        /* #voice/notes: one of the apps without a screen (vapps.js) */
  const tongues = v === 'languages' || (!!SITE && v === 'country'); if (tongues) v = 'more'; const was = page; page = PAGES.includes(v) ? v : ''; if (page) v = 'page';
  if (v === 'explore' && (!scene || reader) && body.classList.contains('no3d')) v = 'list';          /* no 3D here: the list is the library */
  const list = v === 'list'; if (list) v = 'explore'; if (!['talk', 'explore', 'learn', 'more', 'page', 'voice'].includes(v)) v = 'talk'; const from = view; view = v;
  if (list !== listing) { listing = list; body.classList.toggle('listing', list); } if (reading && (v !== 'explore' || list)) hush(); if (scene) scene.pause(still()); body.dataset.view = v;
  ['talk', 'explore', 'learn', 'more', 'page', 'voice'].forEach(k => { $('#v-' + k).hidden = k !== v; }); $$('[data-go]').forEach(a => a.dataset.go === (page ? 'more' : v) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const mark = '#' + (tongues ? (SITE ? 'country' : 'languages') : page || (list ? 'list' : v === 'explore' && cat ? 'explore/' + cat : v === 'voice' && typeof cat === 'string' && cat ? 'voice/' + cat : v)); if (location.hash !== mark && !(mark === '#talk' && !location.hash)) history[back || (/^#explore\//.test(mark) && /^#explore\//.test(location.hash)) ? 'replaceState' : 'pushState'](null, '', mark);        /* never a new step for the first view or for Back: Back must lead out of the page */
  if (v !== 'talk' && gated) { ungate(); home(); } if (v !== 'talk' && introOn) home();
  if (v !== 'talk' && state === 'listening') { voice.stopListening(); setState('idle'); }
  if (list) fromHall = !cat && hall; else if (v === 'explore') { hall = !cat; $('#x-up').hidden = $('#x-down').hidden = hall; if (scene) { if (hall) scene.showHall(); else scene.showShelf(shelves.findIndex(s => s.cat === cat)); } }
  if (scene) scene.setMode(v === 'explore' ? 'explore' : 'talk');
  if (v === 'voice' && from !== v) { keep.set('voice', '1'); job++; voice.hush(); document.title = L().ui.only + ' | ' + BRAND; $('#only').focus({ preventScroll: true }); talkOnly().then(t => { if (view !== 'voice') return; if (t) t.enter(cat === true, typeof cat === 'string' ? cat : ''); else go('talk'); }); } else if (said && only) only.want(cat);
  if (from === 'voice' && v !== from) { keep.set('voice', ''); if (only) only.quiet(); if (!page) document.title = titleNow(); if (!scene && !reader && brain) world().then(() => { setLang(lang, true); if (view === 'explore' && !listing) go('explore', cat); }); }
  if (page) showPage({ back, at: cat }); else if (was) { pages.close(); $('#v-page').textContent = ''; document.title = titleNow(); }
  if (v === 'more') { mine(); pages.warm(); $('#v-more').scrollTop = tongues ? $('#m-langs').getBoundingClientRect().top - $('#v-more').getBoundingClientRect().top - 24 : 0; if (tongues && !back) $('#langs-h').focus({ preventScroll: true }); }
  if (list) showList(cat);
  if (v === 'explore' && !list && shelves.length) { const f = hall ? 0 : shelves.findIndex(s => s.cat === cat), all = hall ? ring() : shelves[f].items, i = Math.max(0, all.findIndex(x => centre && (x.slug || x.id) === (centre.slug || centre.id))); onCentre(f, i, all[i]); }
  measure();
}
/* the menu page: the tools saved or used on this device, and the topic pages in the language on screen */
function chip(to, img, text) { const li = document.createElement('li'), a = document.createElement('a'), im = document.createElement('img'); a.href = to; im.src = img; im.alt = ''; im.width = im.height = 24; im.loading = 'lazy'; a.append(im, text); li.append(a); return li; }
function mine() { const own = [...new Set([...edu.list('fav'), ...edu.list('recent')])].filter(s => bySlug.has(s)).slice(0, 16); $('#mine').hidden = !own.length; $('#mine-l').replaceChildren(...own.map(s => chip(base() + 'apps/' + s + '/', '/shared/img/app3d/' + s + '.webp', bySlug.get(s).title[lang]))); }
let topicLang = lang;
function topics() {
  if (topicLang === lang) return; const l = lang;
  pages.topics().then(all => { if (l !== lang) return; topicLang = l; $('#topics').replaceChildren(...all.map(t => { const s = document.createElement('section'), h = document.createElement('h3'), ul = document.createElement('ul'); h.textContent = t.h; ul.className = 'chips'; ul.append(...t.items.map(([to, n, img]) => chip(to[0] === '/' ? to : base() + to, '/shared/img/' + img + '.webp', n))); s.append(h, ul); return s; })); }).catch(() => { });
}
/* the same library as a plain list, on the same page: every shelf one below the other, the buttons above jump to a shelf */
let listLang = '';
function showList(cat) {
  const box = $('#list');
  if (listLang !== lang && shelves.length) {        /* until the catalog is here, the list written in the page stays */
    listLang = lang; box.textContent = ''; $('#list-h').textContent = L().ui.list_h(count());
    shelves.forEach(s => {
      const sec = document.createElement('section'), h = document.createElement('h3'), ul = document.createElement('ul'); sec.dataset.cat = s.cat; sec.style.setProperty('--c', looks[s.cat] || '#a9abb2');
      h.textContent = L().cats[s.cat]; const c = document.createElement('span'); c.textContent = s.items.length; h.append(' ', c); sec.append(h, ul);
      s.items.forEach(it => { const a = link(it, ''), im = document.createElement('img'), t = document.createElement('b'), d = document.createElement('span'), li = document.createElement('li'), app = bySlug.get(it.slug); im.src = '/shared/img/app3d/' + it.slug + '.webp'; im.alt = ''; im.width = im.height = 48; im.loading = 'lazy'; t.textContent = app.title[lang]; d.textContent = app.desc[lang]; a.append(im, t, d); li.append(a); ul.append(li); });
      box.append(sec);
    });
    /* coming back from a tool: the list is where it was left */
    let y = 0; try { y = Number(sessionStorage.getItem('aip.agent.list')) || 0; } catch (e) { } if (!cat) box.scrollTop = y;
  }
  if (cat) toShelf(shelves.findIndex(s => s.cat === cat)); markShelf();
}
function toShelf(i) { const sec = $$('#list section')[i]; if (sec) $('#list').scrollTop = sec.offsetTop; }
function pressShelf(f) { if (f < 0) $('#shelves').scrollLeft = 0; $$('#shelves button').forEach((b, k) => { const on = k === f; if (on && b.getAttribute('aria-pressed') !== 'true') b.parentNode.scrollTo({ left: b.offsetLeft - b.parentNode.clientWidth / 2 + b.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); b.setAttribute('aria-pressed', String(on)); }); }
function markShelf() { const box = $('#list'), secs = $$('#list section'), end = box.scrollTop + box.clientHeight >= box.scrollHeight - 4; let f = 0; secs.forEach((s, i) => { if (s.offsetTop <= box.scrollTop + 60) f = i; }); if (end && box.scrollTop > 0) f = secs.length - 1; floorNow = f; pressShelf(f); }
function measure() {
  if (!scene) return; const el = view === 'explore' ? $('#stage-explore') : $('#stage-talk'); let r = el.getBoundingClientRect();
  if (!r.width) { r = { left: 0, top: 80, width: innerWidth, height: innerHeight * .45 }; } scene.resize({ x: r.left, y: r.top, w: r.width, h: r.height });
}
function onCentre(f, i, it, alone) {        /* alone: the ring is turning by itself, so a screen reader is not told about every card */
  $('#x-t').setAttribute('aria-live', alone ? 'off' : 'polite');
  centre = it; $('#x-open').href = href(it); $('#x-open').textContent = L().ui.open; const isCat = it.type === 'cat'; $('#x-hall').setAttribute('aria-pressed', String(isCat && !listing));
  if (isCat) {
    if (reading) hush(); $('#x-n').textContent = L().ui.of(i + 1, shelves.length); $('#x-t').textContent = name(it); $('#x-d').textContent = info(it).note; $('#x-say').hidden = true; if (!listing) pressShelf(-1); return;
  }
  const s = shelves[f], a = bySlug.get(it.slug); if (view === 'explore' && !listing && !hall && location.hash !== '#explore/' + s.cat) history.replaceState(history.state, '', '#explore/' + s.cat);        /* another shelf by a swipe */
  $('#x-n').textContent = L().cats[s.cat] + (lang === 'ur' ? '، ' : ', ') + L().ui.of(i + 1, s.items.length); $('#x-t').textContent = a.title[lang]; $('#x-d').textContent = a.desc[lang];
  $('#x-say').hidden = !toolClip(it) && !voice.has(lang); if (reading && reading !== it.slug) hush();
  if (!listing) pressShelf(f);
  $('#x-up').disabled = f === 0; $('#x-down').disabled = f === shelves.length - 1; if (!listing) floorNow = f;
}
/* the small speaker under the cards: the card in the middle is read aloud, with its recorded line or the device's own voice. A second touch stops it */
let reading = '';
function hush() { if (reading && scene) scene.reading(false); reading = ''; $('#x-say').setAttribute('aria-pressed', 'false'); voice.hush(); if (state === 'speaking') setState('idle'); }
function hearCard() {
  if (reading) return hush(); if (!centre) return; const it = centre, a = bySlug.get(it.slug), c = toolClip(it), over = () => { if (reading === it.slug) hush(); };
  job++; voice.hush(); setState('speaking'); reading = it.slug; $('#x-say').setAttribute('aria-pressed', 'true'); if (scene) scene.reading(true);
  if (!c) return voice.speak(L().only(a.title[lang], a.desc[lang]), lang, over); heard.push(c.key); voice.play(c, { done: over }).then(ok => { if (!ok) over(); });
}
function onTap(it, role) {
  if (gated) return begin(true);
  if (!it) return; if (role === 'centre' || role === 'result') return open(it);        /* the card in front says it all: one touch opens it */
  /* a card picked out of the ring: it comes to the front, the assistant says what is in it */
  job++; lastQuery = ''; endIntro();
  if (it.type === 'cat') { const say = L().category(name(it), shelves.find(s => s.cat === it.cat).items.length).replace(/([.।۔]) .*$/, '$1'); present({ say, items: [it] }, ''); return reply(say, false, null, loud ? voice.take(lang, 'shelf') : null); }
  const a = bySlug.get(it.slug); const r = { say: L().only(a.title[lang], a.desc[lang]), items: [it] }, c = loud ? toolClip(it) : null; present(r, '', !!c); reply(r.say, false, null, c || (loud ? voice.take(lang, 'surprise') : null), !!c);
}

/* ---------- language ---------- */
const count = () => apps.length || Number(body.dataset.n);
/* the order of the lessons, as in tools/build_ai.js: those of the last 30 days, then those in the reader's language; the others say which language they are in */
const isNew = v => !SITE && Date.now() - Date.parse(v.date) < 30 * 864e5, TONGUE = { en: 'English', hi: 'हिन्दी' };
function setLang(l, silent) {
  if (l !== lang) { edu.set('lang', l); ear = ''; } lang = l; if (RECORDED.includes(l)) voice.loadClips(); voice.loadTools(l); $('#replay').parentNode.hidden = !RECORDED.includes(l); document.documentElement.dir = l === 'ur' ? 'rtl' : 'ltr'; if (!page) document.title = titleNow(); $('#site-h').textContent = $('#site-h').dataset[l]; topics(); mine(); seen();
  if (location.pathname !== base()) history.replaceState(history.state, '', base() + location.search + location.hash); document.documentElement.lang = l; $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  $$('[data-t]').forEach(e => { e.textContent = L().ui[e.dataset.t].replace('{n}', count()); }); [...$('#faq').children].forEach((d, i) => { d.children[0].textContent = L().faq[i][0]; d.children[1].textContent = L().faq[i][1].replace('{n}', count()); }); $$('[data-page]').forEach(a => { a.href = base() + a.dataset.page; }); const more = $('#guides'); if (more) more.href = '/guides/' + (l === 'en' ? '' : l + '/');
  $('#send').setAttribute('aria-label', L().ui.send); $('#x-prev').setAttribute('aria-label', L().ui.prev); $('#x-next').setAttribute('aria-label', L().ui.next); $('#x-up').setAttribute('aria-label', L().ui.up); $('#x-down').setAttribute('aria-label', L().ui.down); $('#x-say').setAttribute('aria-label', L().ui.hear); $('#x-say').title = L().ui.hear; $('#stage-explore').setAttribute('aria-label', L().ui.explore);
  $('#q').setAttribute('aria-label', L().ui.placeholder); $('#only').setAttribute('aria-label', L().ui.only_touch); $('#v-voice').setAttribute('aria-label', L().ui.only); soundLabel(); themeLabel(); setState(state);
  const box = $('#shelves'); box.textContent = ''; shelves.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = L().cats[s.cat]; b.style.setProperty('--c', looks[s.cat] || '#a9abb2'); b.setAttribute('aria-pressed', String(i === floorNow && (listing || !hall))); b.onclick = () => listing ? toShelf(i) : go('explore', s.cat); box.append(b); });
  const ol = $('#lessons'); ol.textContent = ''; videos.filter(v => v.min).sort((a, b) => isNew(b) - isNew(a) || (b.lang === l) - (a.lang === l)).forEach(v => { const li = document.createElement('li'), a = link({ type: 'video', id: v.id }, ''), th = document.createElement('span'), im = document.createElement('img'), m = document.createElement('i'), t = document.createElement('b'); th.className = 'th'; im.loading = 'lazy'; im.width = 320; im.height = 180; im.alt = ''; im.onerror = () => im.remove(); im.src = SITE ? SITE.thumb(v.id) : 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg'; m.textContent = L().ui.min(v.min) + (v.lang === l ? '' : ' · ' + TONGUE[v.lang]); t.textContent = v.title; t.lang = v.lang; t.dir = 'auto'; th.append(im, m); a.append(th, t); li.append(a); ol.append(li); });
  if (scene) scene.relabel(); if (centre && centre.type === 'cat') onCentre(0, shelves.findIndex(x => x.cat === centre.cat), centre); else if (centre) { const s = shelves.findIndex(x => x.items.some(i => i.slug === centre.slug)); onCentre(s, shelves[s].items.findIndex(i => i.slug === centre.slug), centre); }
  if (listing) { const c = shelves[floorNow]; showList(c && c.cat); }
  if (page) showPage({ keep: true });
  if (!silent) home();
}
/* light or dark: the same choice as on every other page of the site (edu.theme) */
const isLight = () => document.documentElement.dataset.theme === 'light';
function theme(light) { document.documentElement.dataset.theme = light ? 'light' : 'dark'; $('meta[name=theme-color]').content = light ? '#f6f4ef' : '#08090b'; if (scene) scene.light(light); }
function themeLabel() { const b = $('#theme'); b.title = L().ui.theme; b.setAttribute('aria-label', L().ui.theme); }
/* the button at the very top (seen only when the Tab key reaches it) and the one under "More" */
function readerLabel() { ['#reader', '#m-reader'].forEach(q => $(q).setAttribute('aria-pressed', String(reader))); }
function setReader(on) {
  reader = on; keep.set('reader', on ? '1' : ''); if (!on && !scene) { location.reload(); return; }        /* the 3D world was never loaded */
  loud = !on && keep.get('sound', '1') === '1'; soundLabel(); readerLabel(); hush(); body.classList.toggle('no3d', on);
  if (!on) { if (view === 'talk') home(); else if (listing) go('explore'); scene.pause(still()); return; }
  if (gated) ungate(); if (view !== 'talk') go('talk'); home(); if (scene) scene.pause(true); write(L().ui.reader_on.replace('{explore}', L().ui.explore)); follow('#reply');
}
function soundLabel() { const b = $('#sound'); b.setAttribute('aria-pressed', String(loud)); b.setAttribute('aria-label', loud ? L().ui.sound_on : L().ui.sound_off); b.title = b.getAttribute('aria-label'); }
function sendable() { $('#send').hidden = !$('#q').value.trim(); }

/* ---------- the site around the page ---------- */
/* the public visitor number (shared/visits.js: one number, nothing about the visitor), after everything else */
let visits = 0;
function seen() { const p = $('#visits'); p.hidden = !visits; p.textContent = visits ? L().ui.visits.replace('{n}', visits.toLocaleString('en-IN')) : ''; }
function countVisit() {
  if (location.hostname !== 'apnipathshala.ai') return;
  document.addEventListener('edu:visits', e => { visits = e.detail; seen(); });
  const add = (src, next) => { const s = document.createElement('script'); s.src = src; s.onload = next; document.head.append(s); };
  add('/shared/firebase-config.js', () => { window.EDU = { lang }; add('/shared/visits.js', () => { delete window.EDU; }); });
}
/* the page keeps working without internet, like the rest of the site (sw.js); the rules that know a tool by people's words come with facts(), so the list waits for them */
function offline() {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return; const first = !navigator.serviceWorker.controller;
  navigator.serviceWorker.register('/sw.js').then(() => first && navigator.serviceWorker.ready).then(async r => { if (r) await facts(); if (r && r.active) r.active.postMessage({ type: 'edu-cache', urls: [location.origin + location.pathname, ...performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(location.origin + '/') && !/\.mp3/.test(u))] }); }).catch(() => { });
}

/* ---------- start ---------- */
/* the 3D world: not for a screen reader and not behind the talk-only screen, so it may also come later */
let looks = {}, built = null; const world = () => built || (built = build()); async function build() {
  try {
    const [m, h] = await within(Promise.all([import('./scene.js'), import('./holo.js')]), 25000); looks = h.HOLO;
    scene = m.createScene($('#world'), { calm, light: isLight(), lang: () => lang, font: () => FONTS[lang], info, onTap, onCentre, onFront }); scene.setOrbit(ring()); scene.setFloors(shelves.map(s => s.items), ring()); $('#x-cards').hidden = false; body.classList.add('has3d'); if (last.length) { scene.results(last); if (!reader) $('#acts .late')?.remove(); } scene.setState(state); if (reader) scene.pause(true);
  } catch (e) { console.error(e); body.classList.add('no3d'); plainOpen(); }
}
(async function start() {
  try { await twice(() => addLang(OWN)); } catch (e) { console.error(e); location.replace('library.html'); return; }        /* its words did not come: the simple page works without them */
  $('#ask').addEventListener('submit', e => { e.preventDefault(); const v = $('#q').value; $('#q').blur(); ask(v); });
  $('#q').addEventListener('input', () => { sendable(); if (state === 'listening') { voice.stopListening(); setState('idle'); } if (scene) scene.pulse(.12); });
  $('#q').addEventListener('focus', () => { body.classList.add('typing'); measure(); }); $('#q').addEventListener('blur', () => setTimeout(() => { body.classList.remove('typing'); measure(); }, 120));
  addEventListener('click', () => voice.unlock(), { capture: true });
  $('#replay').onclick = () => { keep.set('met', ''); if (!reader) { loud = true; keep.set('sound', '1'); soundLabel(); } go('talk'); introduce(introKey(), true); };
  $('#reader').onclick = $('#m-reader').onclick = () => setReader(!reader); readerLabel();
  $('#mic').onclick = mic; $('#mic2').onclick = mic; $('#to-only').onclick = $('#m-only').onclick = () => { voice.prime(); go('voice', true); };
  $('#theme').onclick = () => { theme(!isLight()); edu.set('theme', isLight() ? 'light' : 'dark'); }; if (isLight()) theme(true);
  { const again = () => { const want = edu.get('theme') === 'light'; if (want !== isLight()) theme(want); }; addEventListener('pageshow', e => { if (e.persisted) again(); if (scene) scene.pause(still()); }); addEventListener('storage', e => { if (e.key === 'edu.theme') again(); }); }      /* changed on another page */
  $('#sound').onclick = () => { loud = !loud; keep.set('sound', loud ? '1' : '0'); soundLabel(); if (!loud) { hush(); if (introOn) home(); reveal(1e3); if (state === 'speaking') setState('idle'); } };
  $$('[data-lang]').forEach(b => { b.onclick = () => { if (b.dataset.lang !== lang) setLang(b.dataset.lang, view !== 'talk'); }; });
  $$('[data-go], .brand').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const v = a.dataset.go || 'talk'; if (v === 'talk' && view === 'talk') home(true); else go(v); if (byHand(e) && state !== 'speaking') toView(); }));
  addEventListener('popstate', () => { arrive(); if (reader || lost()) toView(); }); $$('[data-in]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.dataset.in); }));
  /* the ring waits while someone reads or reaches for a button */
  [['pointerenter', true], ['pointerdown', true], ['focusin', true], ['pointerleave', false], ['focusout', false]].forEach(([t, on]) => $('.cap').addEventListener(t, () => scene && scene.hold(on)));
  $('#x-list').onclick = e => { if (hall) $('#list').scrollTop = 0; go('list', hall ? '' : shelves[floorNow]?.cat); if (byHand(e)) toView(); }; $('#m-list').onclick = e => { $('#list').scrollTop = 0; go('list'); if (byHand(e)) toView(); };
  $('#x-cards').onclick = e => { go('explore', fromHall && $('#list').scrollTop < 8 ? '' : shelves[floorNow].cat); if (byHand(e)) toView(); }; $('#x-hall').onclick = e => { go('explore'); if (byHand(e)) toView(); };
  $('#x-open').addEventListener('click', e => { if (!centre || centre.type !== 'cat' || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go('explore', centre.cat); if (byHand(e)) toView(); });
  $('#m-motion').setAttribute('aria-pressed', String(!calm)); $('#m-motion').onclick = () => setMotion(calm); $('#x-cards').hidden = true;
  $('#list').addEventListener('scroll', () => { if (!listing) return; markShelf(); try { sessionStorage.setItem('aip.agent.list', Math.round($('#list').scrollTop)); } catch (e) { } }, { passive: true });
  $('#x-prev').onclick = () => scene?.step(-1); $('#x-next').onclick = () => scene?.step(1); $('#x-up').onclick = () => scene?.setFloor(floorNow - 1); $('#x-down').onclick = () => scene?.setFloor(floorNow + 1); $('#x-say').onclick = hearCard;
  addEventListener('keydown', e => {
    if (view === 'voice') { if ((e.key === ' ' || e.key === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('#only').click(); } return; }
    if (e.target.tagName === 'INPUT') { if (e.key === 'Escape') e.target.blur(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); go('talk'); $('#q').focus(); return; }
    if (e.key === 'Escape' && view === 'talk') { home(); follow('#reply'); return; } if (view !== 'explore' || !scene || listing) return;
    const k = { ArrowLeft: () => scene.step(-1), ArrowRight: () => scene.step(1), ArrowUp: () => scene.setFloor(floorNow - 1), ArrowDown: () => scene.setFloor(floorNow + 1), Enter: () => centre && open(centre) }[e.key];
    if (k && !(e.key === 'Enter' && /^(A|BUTTON)$/.test(e.target.tagName))) { e.preventDefault(); k(); }
  });
  const asked = new URLSearchParams(location.search), question = (asked.get('q') || '').slice(0, 200).trim();
  if (asked.has('q') || asked.has('lang') || asked.has('cards') || location.pathname !== base()) { asked.delete('q'); asked.delete('lang'); asked.delete('cards'); const s = asked.toString(); history.replaceState(null, '', base() + (s ? '?' + s : '') + location.hash); }
  $$('#m-langs a').forEach(a => a.addEventListener('click', e => { const l = a.hreflang; if (e.ctrlKey || e.metaKey || e.shiftKey) return; try { sessionStorage.removeItem('aip.home'); } catch (x) { } e.preventDefault(); if (!speak(l) && l !== lang) setLang(l, true); }));
  if (SITE) { const box = $('#m-country'), note = $('#loc-note'); SITE.fill(box); box.onchange = () => { note.textContent = SITE.looks(box.value); }; note.textContent = SITE.looks(box.value); $('#loc').onclick = () => country(box.value, t => { note.textContent = t; }); } else $('#loc').onclick = () => byPlace(t => { $('#loc-note').textContent = t; });
  $('#more-langs').addEventListener('click', e => { e.preventDefault(); go('languages'); });
  if (!location.hash && !question && keep.get('voice', '') === '1') history.replaceState(null, '', '#voice'); if (location.hash === '#voice') arrive();
  /* our letters never hold up the page: their style sheet (#letters) comes in the background, until then the device's own letters stand there. The 3D cards wait for them at most 2.5 s; if they come later, the cards are written again */
  const sheet = $('#letters'), sheetIn = new Promise(r => { if (!sheet || sheet.media !== 'print') r(); else ['load', 'error'].forEach(e => sheet.addEventListener(e, () => r())); });
  const letters = sheetIn.then(() => Promise.all(PAIR.flatMap(l => ['700 40px', '450 32px'].map(f => document.fonts.load(f + ' "' + FONTS[l] + '"', STR[l].ui.start))))).catch(() => { }); let lettersIn = false, late = false;
  letters.then(() => { lettersIn = true; if (late && scene) scene.relabel(); }); const fontsIn = Promise.race([letters, new Promise(r => setTimeout(r, 2500))]);
  const greeting = RECORDED.includes(lang) ? within(voice.loadClips(), 5000, 0) : Promise.resolve(), clipsIn = within(Promise.all([greeting, voice.loadTools(lang)]), 8000, 0), data = load(); ready = data.catch(() => { });
  /* the first screen does not wait for the tools or the 3D world: as soon as there is a voice to greet with, there is a Start button */
  await greeting; const first = (location.hash.slice(1) || 'talk') === 'talk' && loud && !question && !met.now && !!voice.take(lang, 'back'), early = first && view === 'talk' && state === 'idle' && !job; if (early) { setState('idle'); gate(); }
  try { await data; } catch (e) { console.error(e); $('#reply').textContent = L().ui.load_fail; tell(L().ui.load_fail); return; }
  await fontsIn; late = !lettersIn;
  if (reader) plainOpen(); else if (view !== 'voice') await world(); if (late && lettersIn && scene) scene.relabel();
  await clipsIn; const waiting = early && gated;      /* or has someone started already? then nothing they see is changed */
  setLang(lang, early || !!job || view === 'voice'); arrive(); setTimeout(facts, 1500); if (view === 'voice') { /* it waits for a touch */ } else if (question) ask(question); else if (waiting) introduce(introKey()); else voice.warm(lang, ['found', 'one', 'lesson', 'opening', 'notHeard']);      /* where the browser allows it, it simply starts talking */
  addEventListener('resize', measure); new ResizeObserver(measure).observe($('#stage-talk')); new ResizeObserver(measure).observe($('#stage-explore'));
  document.addEventListener('visibilitychange', () => { if (scene) scene.pause(still()); if (document.hidden) { if (introOn) home(); hush(); reveal(1e3); if (state === 'speaking') setState('idle'); } });
  countVisit(); offline();
  if (firstTime() && (!location.hash || location.hash === '#talk') && gated && await allowed()) byPlace(() => { }, true);        /* the place is already known to this site: no question is needed */
  window.AGENT = { get scene() { return scene; }, get only() { return only; }, ask, heard, last: () => last };      /* for checks in the browser console */
})();
