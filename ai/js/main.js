/* The AI assistant page (/ai/ and /hi/ai/, see "AI assistant" in CLAUDE.md). Puts it together: loads the site's own catalog, listens, asks the brain, moves the 3D world, speaks. */
import { createBrain } from './brain.js';
import { STR, SHELVES } from './strings.js';
import { createVoice } from './voice.js';
import { createPages, PAGES } from './pages.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], body = document.body;
const keep = { get(k, d) { try { return localStorage.getItem('aip.agent.' + k) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('aip.agent.' + k, v); } catch (e) { } } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const HERE = new URL('../', import.meta.url);        /* the ai/ folder */
let lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';        /* each language has its own address */
let loud = keep.get('sound', '1') === '1', gated = false, introOn = false, hot = null, view = 'talk', state = 'idle', last = [], shown = [], lastQuery = '', talking = false, job = 0;
let scene = null, brain = null, apps = [], videos = [], bySlug = new Map(), byVid = new Map(), shelves = [], centre = null, floorNow = 0, turned = false;
const L = () => STR[lang], base = () => (lang === 'en' ? '/' : '/' + lang + '/');
const href = it => it.type === 'video' ? 'https://www.youtube.com/watch?v=' + it.id : base() + 'apps/' + it.slug + '/';
const name = it => it.type === 'video' ? byVid.get(it.id).title : bySlug.get(it.slug).title[lang];

/* ---------- data ---------- */
function catalog(l) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/catalog/' + l + '.js'; s.onload = () => ok(window.EDU_CAT); s.onerror = no; document.head.append(s); }); }
async function load() {
  const en = await catalog('en'), hi = await catalog('hi'), H = new Map(hi.apps.map(a => [a.s, a]));       /* one after the other: both files fill the same variable */
  apps = en.apps.map(a => { const h = H.get(a.s) || a; return { slug: a.s, cat: a.c, title: { en: a.t, hi: h.t }, desc: { en: a.d, hi: h.d }, tags: a.k + ' ' + h.k }; });
  bySlug = new Map(apps.map(a => [a.slug, a]));
  videos = (await (await fetch(new URL('data/videos.json', HERE))).json()).filter(v => !v.from || Date.parse(v.from) <= Date.now()); byVid = new Map(videos.map(v => [v.id, v]));
  shelves = SHELVES.map(c => ({ cat: c, items: apps.filter(a => a.cat === c).map(a => ({ type: 'tool', slug: a.slug })) })).filter(s => s.items.length);
  brain = createBrain({ apps, videos, popular: en.pop, strings: STR });
  return en.pop;
}
/* what a card shows */
function info(it) {
  if (it.type === 'video') { const v = byVid.get(it.id); return { type: 'video', cat: 'video', title: v.title, desc: '', note: v.min ? L().ui.min(v.min) : '' }; }
  const a = bySlug.get(it.slug); return { type: 'tool', cat: a.cat, title: a.title[lang], desc: a.desc[lang], icon: '/shared/img/app3d/' + it.slug + '.webp' };
}
/* the orbit: popular tools first, neighbours never the same colour */
function orbitList(pop) {
  const pool = [...pop, ...shelves.flatMap(s => s.items.slice(0, 3).map(i => i.slug))].filter((s, i, a) => bySlug.has(s) && a.indexOf(s) === i), out = [];
  while (pool.length && out.length < 30) { const prev = out.slice(-2).map(s => bySlug.get(s).cat), i = Math.max(0, pool.findIndex(s => !prev.includes(bySlug.get(s).cat))); out.push(pool.splice(i, 1)[0]); }
  return out.map(slug => ({ type: 'tool', slug }));
}

/* ---------- talking ---------- */
function setState(s) { state = s; body.dataset.state = s; if (scene) scene.setState(s); const t = s === 'listening' ? L().ui.listening + '…' : L().ui.speak; $$('.mic').forEach(b => b.setAttribute('aria-label', t)); $('#q').placeholder = s === 'listening' ? L().ui.listening + '…' : L().ui.placeholder; }
function write(text, held) {        /* held: the words wait for the recorded voice, which shows each one as it is said */
  const h = $('#reply'); h.classList.toggle('long', text.length > 95); h.classList.toggle('held', !!held); h.textContent = '';
  text.split(' ').forEach((w, i) => { const s = document.createElement('i'); s.style.setProperty('--i', held ? 0 : i); s.textContent = w; h.append(s, ' '); });
}
function reveal(k) { $$('#reply i').forEach((e, i) => { if (i <= k) e.classList.add('on'); }); }
function button(label, cls, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (cls || ''); b.textContent = label; b.onclick = fn; return b; }
function link(it, label, cls) { const a = document.createElement('a'); a.className = cls || ''; a.href = href(it); a.textContent = label; if (it.type === 'video') { a.target = '_blank'; a.rel = 'noopener'; a.title = L().ui.new_tab; } return a; }
function tries(on) { const box = $('#try'); box.hidden = !on; box.textContent = ''; if (on) L().try.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => ask(t); box.append(b); }); }

const phone = () => innerWidth < 560;
/* on a phone the row of answers is swiped: the button always belongs to the card in front */
let frontAt = 0, firstSay = '', swiped = 0;
function onFront(it, i) {
  if (!hot || !last.length) return;
  if (i !== undefined && i !== frontAt) { frontAt = i; voice.hush(); if (state === 'speaking') setState('idle'); write(i ? (it.type === 'video' ? name(it) : L().only(name(it), bySlug.get(it.slug).desc[lang])) : firstSay); clearTimeout(swiped); const id = job; swiped = setTimeout(() => { if (id !== job || frontAt !== i || !loud || state !== 'idle') return; const c = toolClip(it); if (c) { write(c.t, true); setState('speaking'); heard.push(c.key); voice.play(c, { word: reveal }).then(ok => { if (!ok) { reveal(1e3); setState('idle'); } }); } }, 450); }
  hot.href = href(it); hot.setAttribute('aria-label', (it.type === 'video' ? L().ui.watch + ' ' : '') + (it.type === 'video' ? name(it) : L().ui.open_x(name(it)))); if (it.type === 'video') { hot.target = '_blank'; hot.rel = 'noopener'; } else hot.removeAttribute('target'); hot.textContent = it.type === 'video' ? L().ui.watch : L().ui.open; }
function present(r, said, held) {
  last = r.items; const you = $('#you'); you.hidden = !said; you.textContent = said || '';
  write(r.say, held); hot = null; frontAt = 0; firstSay = r.say; if (scene) scene.results(r.items);
  const acts = $('#acts'), hits = $('#hits'); acts.textContent = ''; hits.textContent = '';
  if (r.items.length) {
    const top = r.items[0]; hot = link(top, (top.type === 'video' ? L().ui.watch : L().ui.open_x(name(top))), 'btn hot'); acts.append(hot, button(L().ui.clear, 'quiet', () => home(true))); if (phone() && scene) onFront(top, 0);
    r.items.forEach(it => { const li = document.createElement('li'), a = link(it, name(it)); a.onfocus = () => scene && scene.focus(it.slug || it.id); a.onblur = () => scene && scene.focus(null); li.append(a); hits.append(li); });
  } else if (said) acts.append(button(L().ui.clear, 'quiet', () => home(true)));
  tries(!r.items.length); measure();
}
function home(aloud) {
  job++; endIntro(); voice.hush(); voice.stopListening(); talking = false; last = []; shown = []; lastQuery = ''; setState('idle'); if (gated) return gate();
  const clip = aloud === true && loud ? voice.take(lang, 'home') : null; present({ say: clip ? clip.t : L().greet(new Date().getHours()), items: [] }, '', !!clip); if (clip) reply(clip.t, false, null, clip, true);
}
/* clip: a recorded take. held: the words on screen are the words being said */
/* the recorded line of a tool, if it still says what the page says (the site's wording may have changed since) */
function toolClip(it) { if (!it || it.type !== 'tool') return null; const a = bySlug.get(it.slug), c = voice.tool(lang, it.slug); return c && c.t === L().only(a.title[lang], a.desc[lang]) ? c : null; }
function reply(text, spoken, then, clip, held) {
  if (!spoken && !loud) { setState('idle'); if (then) then(); return; }
  setState('speaking'); if (!clip) { voice.speak(text, lang, then); return; } heard.push(clip.key); const id = job;
  voice.play(clip, { word: held ? reveal : null, done: then }).then(ok => { if (ok || id !== job) return; reveal(1e3); setState('idle'); if (then) then(); });
}
const heard = [];

/* ---------- opening: a browser stays silent until the page is touched, so the first thing is one button ---------- */
const met = { get now() { try { return sessionStorage.getItem('aip.agent.on') === '1'; } catch (e) { return false; } }, set() { try { sessionStorage.setItem('aip.agent.on', '1'); } catch (e) { } } };
function introKey() { const h = new Date().getHours(); return keep.get('met', '') ? 'back' : 'intro_' + (h < 5 ? 'late' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'); }
function gate() {
  gated = true; body.classList.add('gate'); $('#you').hidden = true; tries(false); write(L().ui.gate_h); const acts = $('#acts'); acts.textContent = '';
  acts.append(button(L().ui.start, 'hot go', () => begin(true)), button(L().ui.start_quiet, 'quiet', () => begin(false))); measure();
}
function ungate() { gated = false; body.classList.remove('gate'); met.set(); }
function begin(sound) { ungate(); loud = sound; keep.set('sound', sound ? '1' : '0'); soundLabel(); if (sound) introduce(introKey()).then(ok => { if (!ok) home(); }); else home(); }
/* the introduction, one sentence on the screen at a time */
function introduce(key) {
  const clip = voice.take(lang, key); if (!clip) { home(); return Promise.resolve(false); }
  job++; voice.stopListening(); const id = job, all = clip.t.split(' '), parts = []; let cur = [];
  all.forEach((w, i) => { cur.push(i); if (/[.!?।]$/.test(w) && cur.map(k => all[k]).join(' ').length > 15) { parts.push(cur); cur = []; } }); if (cur.length) parts.push(cur);
  let at = -1; const show = k => { if (id !== job) return; k = Math.min(k, all.length - 1); if (k < 0) return; const p = parts.findIndex(x => x.includes(k)); if (p !== at) { at = p; write(parts[p].map(i => all[i]).join(' '), true); } reveal(k - parts[p][0]); };
  return voice.play(clip, { word: show, done: () => { if (id !== job) return; endIntro(); setState('idle'); } }).then(ok => {
    if (!ok || id !== job) return ok; heard.push(clip.key); if (gated) ungate(); keep.set('met', '1'); introOn = true; $('#you').hidden = true; if (scene) scene.results([]); last = []; setState('speaking'); tries(false);
    const acts = $('#acts'); acts.textContent = ''; if (parts.length > 2) acts.append(button(L().ui.skip, 'quiet', () => home())); measure(); voice.warm(lang, ['found', 'one', 'lesson', 'opening', 'home', 'notHeard']); return true;
  });
}
function endIntro() { if (!introOn) return; introOn = false; $('#acts').textContent = ''; tries(true); measure(); }
function ask(text, spoken) {
  text = text.trim(); if (!text || !brain) return; endIntro(); if (gated) ungate(); const id = ++job; voice.hush(); $('#q').value = ''; sendable(); talking = !!spoken;
  const you = $('#you'); you.hidden = false; you.textContent = text; setState('thinking');
  if (view !== 'talk') go('talk');
  setTimeout(() => {
    if (id !== job) return; const r = brain.ask(text, { lang, last, shown, query: lastQuery, max: 5 }), a = r.action || {};
    if (a.stop) return home();
    if (a.lang) setLang(a.lang, true);
    if (r.query) { shown = r.query === lastQuery ? shown.concat(r.items) : r.items; lastQuery = r.query; }
    const named = (spoken || loud) && /^(found|one|surprise)$/.test(r.cue || '') ? toolClip(r.items[0]) : null, clip = named || (spoken || loud ? voice.take(lang, r.cue || r.say) : null), held = !!clip && (!!named || !r.cue); if (held) r.say = clip.t;
    if (a.go) { last = []; present({ say: L().greet(new Date().getHours()), items: [] }); go(a.go, a.cat); reply(r.say, spoken, null, clip); return; }
    present(r, text, held);
    const leave = a.open ? href(a.open) : a.href ? base() + a.href : '';
    if (leave) { let gone = false; const out = () => { if (!gone && id === job) { gone = true; location.href = leave; } }; reply(r.say, spoken, () => setTimeout(out, clip ? 80 : 700), clip, held); setTimeout(out, 2600); return; }
    /* spoken to? then answer aloud and listen for what comes next, like a conversation */
    reply(r.say, spoken, spoken ? () => { if (id === job && talking && view === 'talk') voice.listen(lang, true); } : null, clip, held);
  }, calm ? 60 : 520);
}
const voice = createVoice({
  state: s => { if (s === 'listening') { if (view !== 'talk') go('talk'); $('#q').value = ''; } setState(s); }, beat: () => scene && scene.pulse(.3), level: v => scene && scene.voice(v), said: () => { if (state === 'speaking') setState('idle'); },
  interim: t => { $('#q').value = t; }, final: t => ask(t, true),
  problem: k => { talking = false; setState('idle'); if (view !== 'talk') go('talk'); $('#you').hidden = true; const t = k === 'blocked' ? L().micBlocked : k === 'none' ? L().micNone : k === 'net' ? L().micNet : L().notHeard, clip = loud ? voice.take(lang, t) : null; write(clip ? clip.t : t, !!clip); if (clip) reply(clip.t, true, null, clip, true); }
});
function mic() {
  if (state === 'listening') return voice.finish(); job++; endIntro(); if (gated) { ungate(); home(); } reveal(1e3);
  if (!keep.get('told', '')) { keep.set('told', '1'); const n = $('#note'); n.textContent = L().ui.voice_note; n.hidden = false; setTimeout(() => { n.hidden = true; measure(); }, 12000); }
  voice.listen(lang);
}

/* ---------- views ---------- */
let listing = false, page = '', back = false;       /* back: arriving by the browser's Back button or an address, not by a tap */
const titleNow = () => L().ui.page_title.replace('{about}', Math.floor(apps.length / 5) * 5), still = () => document.hidden || listing || view === 'page';
const pages = createPages({ box: $('#v-page'), L, lang: () => lang, base, apps: () => apps, title: s => bySlug.get(s).title[lang], href: s => base() + 'apps/' + s + '/', go: (v, x) => go(v, x) });
function showPage(o) { const id = page; pages.show(id, o).then(t => { if (t && page === id) document.title = t + ' | AI Pathshala'; }); }
function arrive() { back = true; go(location.hash.slice(1) || 'talk'); back = false; }
function go(v, cat) {
  const was = page; page = PAGES.includes(v) ? v : ''; if (page) v = 'page';
  if (v === 'explore' && !scene) v = 'list';          /* no 3D here: the list is the library */
  const list = v === 'list'; if (list) v = 'explore'; if (!['talk', 'explore', 'learn', 'more', 'page'].includes(v)) v = 'talk'; view = v;
  if (list !== listing) { listing = list; body.classList.toggle('listing', list); if (list && scene) scene.turn(false); } if (scene) scene.pause(still()); body.dataset.view = v;
  ['talk', 'explore', 'learn', 'more', 'page'].forEach(k => { $('#v-' + k).hidden = k !== v; }); $$('[data-go]').forEach(a => a.dataset.go === (page ? 'more' : v) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const mark = '#' + (page || (list ? 'list' : v)); if (location.hash !== mark) history.pushState(null, '', mark);
  if (v !== 'talk' && gated) { ungate(); home(); } if (v !== 'talk' && introOn) home();
  if (v !== 'talk' && state === 'listening') { voice.stopListening(); setState('idle'); }
  if (scene) { scene.setMode(v === 'explore' ? 'explore' : 'talk'); if (cat && v === 'explore') scene.setFloor(shelves.findIndex(s => s.cat === cat)); }
  if (page) showPage({ back, at: cat }); else if (was) { pages.close(); $('#v-page').textContent = ''; document.title = titleNow(); }
  if (v === 'more') pages.warm();
  if (list) showList(cat);
  if (v === 'explore' && !centre && shelves.length) onCentre(0, 0, shelves[0].items[0]);
  measure();
}
/* the same library as a plain list, on the same page: every shelf one below the other, the buttons above jump to a shelf */
let listLang = '';
function showList(cat) {
  const box = $('#list');
  if (listLang !== lang) {
    listLang = lang; box.textContent = ''; $('#list-h').textContent = L().ui.list_h(apps.length);
    shelves.forEach(s => {
      const sec = document.createElement('section'), h = document.createElement('h3'), ul = document.createElement('ul'); sec.dataset.cat = s.cat; sec.style.setProperty('--c', (looks[s.cat] || ['#888'])[0]);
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
function pressShelf(f) { $$('#shelves button').forEach((b, k) => { const on = k === f; if (on && b.getAttribute('aria-pressed') !== 'true') b.parentNode.scrollTo({ left: b.offsetLeft - b.parentNode.clientWidth / 2 + b.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); b.setAttribute('aria-pressed', String(on)); }); }
function markShelf() { const box = $('#list'), secs = $$('#list section'), end = box.scrollTop + box.clientHeight >= box.scrollHeight - 4; let f = 0; secs.forEach((s, i) => { if (s.offsetTop <= box.scrollTop + 60) f = i; }); if (end && box.scrollTop > 0) f = secs.length - 1; floorNow = f; pressShelf(f); }
function measure() {
  if (!scene) return; const el = view === 'explore' ? $('#stage-explore') : $('#stage-talk'); let r = el.getBoundingClientRect();
  if (!r.width) { r = { left: 0, top: 80, width: innerWidth, height: innerHeight * .45 }; } scene.resize({ x: r.left, y: r.top, w: r.width, h: r.height });
}
function onCentre(f, i, it, alone) {        /* alone: the ring is turning by itself, so a screen reader is not told about every card */
  $('#x-t').setAttribute('aria-live', alone ? 'off' : 'polite');
  const s = shelves[f], a = bySlug.get(it.slug); centre = it;
  $('#x-n').textContent = L().cats[s.cat] + ', ' + L().ui.of(i + 1, s.items.length); $('#x-t').textContent = a.title[lang]; $('#x-d').textContent = a.desc[lang];
  $('#x-open').href = href(it); $('#x-open').textContent = L().ui.open; $('#x-turn').textContent = turned ? L().ui.turn_back : L().ui.turn;
  if (!listing) pressShelf(f);
  $('#x-up').disabled = f === 0; $('#x-down').disabled = f === shelves.length - 1; if (!listing) floorNow = f;
}
let reading = false;
function onTurn(on) {            /* a card turned over in the library is read aloud, unless the sound is off */
  turned = on; $('#x-turn').textContent = on ? L().ui.turn_back : L().ui.turn;
  if (on && loud && view === 'explore') { const c = toolClip(centre); if (c) { reading = true; heard.push(c.key); setState('speaking'); voice.play(c, { done: () => { reading = false; } }).then(ok => { if (!ok) { reading = false; setState('idle'); } }); } }
  else if (!on && reading) { reading = false; voice.hush(); setState('idle'); }
}
function onTap(it, role) {
  if (gated) return begin(true);
  if (!it) { if (role === 'space' && turned) scene.turn(false); return; }
  if (role === 'centre') return scene.turn(!turned);
  if (role === 'result') { const a = link(it, ''); a.style.display = 'none'; body.append(a); a.click(); a.remove(); return; }
  /* a card picked out of the orbit: the assistant introduces it */
  job++; const a = bySlug.get(it.slug); lastQuery = ''; const r = { say: L().only(a.title[lang], a.desc[lang]), items: [it] }; endIntro(); const c = loud ? toolClip(it) : null; present(r, '', !!c); reply(r.say, false, null, c || (loud ? voice.take(lang, 'surprise') : null), !!c);
}

/* ---------- language ---------- */
function setLang(l, silent) {
  lang = l; voice.loadTools(l); if (!page) document.title = titleNow();
  if (/^\/(hi\/)?ai\/$/.test(location.pathname) && location.pathname !== base() + 'ai/') history.replaceState(history.state, '', base() + 'ai/' + location.search + location.hash); document.documentElement.lang = l; $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  $$('[data-t]').forEach(e => { e.textContent = L().ui[e.dataset.t].replace('{n}', apps.length); }); [...$('#faq').children].forEach((d, i) => { d.children[0].textContent = L().faq[i][0]; d.children[1].textContent = L().faq[i][1].replace('{n}', apps.length); }); $$('[data-page]').forEach(a => { a.href = base() + a.dataset.page; }); $('#guides').href = '/guides/' + (l === 'en' ? '' : l + '/');
  $('#send').setAttribute('aria-label', L().ui.send); $('#x-prev').setAttribute('aria-label', L().ui.prev); $('#x-next').setAttribute('aria-label', L().ui.next); $('#x-up').setAttribute('aria-label', L().ui.up); $('#x-down').setAttribute('aria-label', L().ui.down); $('#stage-explore').setAttribute('aria-label', L().ui.explore);
  soundLabel(); setState(state);
  const box = $('#shelves'); box.textContent = ''; shelves.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = L().cats[s.cat]; b.style.setProperty('--c', (looks[s.cat] || ['#888'])[0]); b.setAttribute('aria-pressed', String(i === floorNow)); b.onclick = () => listing ? toShelf(i) : scene ? scene.setFloor(i) : onCentre(i, 0, s.items[0]); box.append(b); });
  const ol = $('#lessons'); ol.textContent = ''; videos.filter(v => v.min).sort((a, b) => (b.lang === l) - (a.lang === l)).forEach(v => { const li = document.createElement('li'), a = link({ type: 'video', id: v.id }, ''), th = document.createElement('span'), im = document.createElement('img'), m = document.createElement('i'), t = document.createElement('b'); th.className = 'th'; im.loading = 'lazy'; im.width = 320; im.height = 180; im.alt = ''; im.onerror = () => im.remove(); im.src = 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg'; m.textContent = L().ui.min(v.min); t.textContent = v.title; t.lang = v.lang; th.append(im, m); a.append(th, t); li.append(a); ol.append(li); });
  if (scene) scene.relabel(); if (centre) { const s = shelves.findIndex(x => x.items.some(i => i.slug === centre.slug)); onCentre(s, shelves[s].items.findIndex(i => i.slug === centre.slug), centre); }
  if (listing) { const c = shelves[floorNow]; showList(c && c.cat); }
  if (page) showPage({ keep: true });
  if (!silent) home();
}
function soundLabel() { const b = $('#sound'); b.setAttribute('aria-pressed', String(loud)); b.setAttribute('aria-label', loud ? L().ui.sound_on : L().ui.sound_off); b.title = b.getAttribute('aria-label'); }
function sendable() { $('#send').hidden = !$('#q').value.trim(); }

/* ---------- start ---------- */
let looks = {};
(async function start() {
  $('#ask').addEventListener('submit', e => { e.preventDefault(); const v = $('#q').value; $('#q').blur(); ask(v); });
  $('#q').addEventListener('input', () => { sendable(); if (state === 'listening') { voice.stopListening(); setState('idle'); } if (scene) scene.pulse(.12); });
  $('#q').addEventListener('focus', () => { body.classList.add('typing'); measure(); }); $('#q').addEventListener('blur', () => setTimeout(() => { body.classList.remove('typing'); measure(); }, 120));
  addEventListener('click', () => voice.unlock(), { capture: true });
  $('#replay').onclick = () => { keep.set('met', ''); loud = true; keep.set('sound', '1'); soundLabel(); go('talk'); introduce(introKey()); };
  $('#mic').onclick = mic; $('#mic2').onclick = mic;
  $('#sound').onclick = () => { loud = !loud; keep.set('sound', loud ? '1' : '0'); soundLabel(); if (!loud) { voice.hush(); if (introOn) home(); reveal(1e3); if (state === 'speaking') setState('idle'); } };
  $$('[data-lang]').forEach(b => { b.onclick = () => { if (b.dataset.lang !== lang) setLang(b.dataset.lang, view !== 'talk'); }; });
  $$('[data-go], .brand').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const v = a.dataset.go || 'talk'; if (v === 'talk' && view === 'talk') home(true); else go(v); }));
  addEventListener('popstate', arrive); $$('[data-in]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.dataset.in); }));
  /* the ring waits while someone reads or reaches for a button */
  [['pointerenter', true], ['pointerdown', true], ['focusin', true], ['pointerleave', false], ['focusout', false]].forEach(([t, on]) => $('.cap').addEventListener(t, () => scene && scene.hold(on)));
  $('#x-list').onclick = () => go('list', shelves[floorNow].cat); $('#m-list').onclick = () => { $('#list').scrollTop = 0; go('list'); };
  $('#x-cards').onclick = () => go('explore', shelves[floorNow].cat); $('#x-cards').hidden = true;
  $('#list').addEventListener('scroll', () => { if (!listing) return; markShelf(); try { sessionStorage.setItem('aip.agent.list', Math.round($('#list').scrollTop)); } catch (e) { } }, { passive: true });
  $('#x-prev').onclick = () => scene.step(-1); $('#x-next').onclick = () => scene.step(1); $('#x-up').onclick = () => scene.setFloor(floorNow - 1); $('#x-down').onclick = () => scene.setFloor(floorNow + 1); $('#x-turn').onclick = () => scene.turn(!turned);
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') { if (e.key === 'Escape') e.target.blur(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); go('talk'); $('#q').focus(); return; }
    if (e.key === 'Escape' && view === 'talk') return home(); if (view !== 'explore' || !scene || listing) return;
    const k = { ArrowLeft: () => scene.step(-1), ArrowRight: () => scene.step(1), ArrowUp: () => scene.setFloor(floorNow - 1), ArrowDown: () => scene.setFloor(floorNow + 1), Enter: () => scene.turn(!turned) }[e.key];
    if (k && !(e.key === 'Enter' && /^(A|BUTTON)$/.test(e.target.tagName))) { e.preventDefault(); k(); }
  });
  let pop = [];
  const clipsIn = Promise.all([voice.loadClips(), voice.loadTools(lang)]);
  try { pop = await load(); } catch (e) { console.error(e); $('#reply').textContent = L().ui.load_fail; return; }
  try { await Promise.race([Promise.all(['700 40px "Anek Latin"', '450 32px "Anek Latin"', '700 40px "Anek Devanagari"', '450 32px "Anek Devanagari"'].map(f => document.fonts.load(f, 'Aअ'))), new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
  try {
    const m = await import('./scene.js'); looks = m.CAT_LOOK;
    scene = m.createScene($('#world'), { calm, lang: () => lang, info, onTap, onCentre, onTurn, onFront }); scene.setOrbit(orbitList(pop)); scene.setFloors(shelves.map(s => s.items)); $('#x-cards').hidden = false;
  } catch (e) { console.error(e); body.classList.add('no3d'); }
  await clipsIn; const first = (location.hash.slice(1) || 'talk') === 'talk' && loud && !met.now && !!voice.take(lang, 'back'); gated = first;
  setLang(lang); arrive(); if (first) introduce(introKey()); else voice.warm(lang, ['found', 'one', 'lesson', 'opening', 'notHeard']);      /* where the browser allows it, it simply starts talking */
  addEventListener('resize', measure); new ResizeObserver(measure).observe($('#stage-talk')); new ResizeObserver(measure).observe($('#stage-explore'));
  document.addEventListener('visibilitychange', () => { if (scene) scene.pause(still()); if (document.hidden) { if (introOn) home(); voice.hush(); reveal(1e3); if (state === 'speaking') setState('idle'); } });
  window.AGENT = { scene, ask, heard };      /* for checks in the browser console */
})();
