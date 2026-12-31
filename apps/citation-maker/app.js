/* Citation & Reference Maker (apps/citation-maker): the page. The rules of the styles are in engine.js (window.CITE). Nothing leaves this device and nothing is looked up. */
(function () {
  'use strict';
  EDU.init({ slug: 'citation-maker', title: 'app_title' });
  const C = window.CITE, store = EDU.store('citation-maker'), t = EDU.t, el = EDU.el, $ = (i) => document.getElementById(i), OUT = !!EDU.abroad, REG = (OUT && EDU.region) || {};
  const NAME = { apa: 'APA 7', mla: 'MLA 9', chi: '', chd: '', har: 'Harvard', ieee: 'IEEE', van: 'Vancouver', sch: '' }, styleName = (s) => NAME[s] || t('n_' + s), LISTS = 40, ITEMS = 600;
  const HOME = OUT ? String(REG.n || '').replace(/^The /, '') : 'India', obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), pick = (v, l, d) => (l.includes(v) ? v : d);

  /* ---- which fields a kind of source has: [first ones, more] ---- */
  const FORM = {
    book: [['by', 'isEd', 'title', 'date', 'pub', 'place'], ['edn', 'vol', 'ed', 'tr', 'doi', 'url', 'acc', 'db']], chapter: [['by', 'title', 'cont', 'ed', 'pp', 'date', 'pub', 'place'], ['edn', 'vol', 'tr', 'doi', 'url', 'acc', 'db']],
    web: [['by', 'title', 'cont', 'date', 'url', 'acc'], ['place']], journal: [['by', 'title', 'cont', 'date', 'vol', 'iss', 'pp', 'doi'], ['url', 'acc', 'db']], news: [['by', 'title', 'cont', 'date', 'pp', 'url', 'acc'], ['vol', 'iss']],
    video: [['by', 'title', 'cont', 'date', 'url', 'acc'], []], report: [['by', 'title', 'date', 'pub', 'num', 'url', 'acc', 'place'], ['doi']], thesis: [['by', 'title', 'deg', 'pub', 'date', 'place'], ['dept', 'num', 'db', 'url', 'acc', 'doi']],
    law: [['title', 'num', 'date', 'cont', 'url', 'acc'], []], ai: [['cont', 'by', 'title', 'date', 'url', 'acc'], ['ver', 'me']]
  }, DATE = { book: 'y', chapter: 'y', web: 'dmy', journal: 'dmy', news: 'dmy', video: 'dmy', report: 'dmy', thesis: 'y', law: 'dmy', ai: 'dmy' };
  const LABEL = { by: 'meta_author', title: 'meta_title', cont: '', pub: 'f_pub', place: 'f_place', edn: 'f_edn', vol: 'f_vol', iss: 'f_iss', pp: 'pages_label', url: 'f_url', acc: 'f_acc', num: 'f_num', deg: 'f_deg', dept: 'f_dept', db: 'f_db', ver: 'f_ver', me: 'f_me', ed: 'f_ed', tr: 'f_tr' };
  const OTHER = { chapter: { title: 'f_ct', cont: 'f_bt' }, web: { cont: 'f_site' }, journal: { cont: 'f_jour' }, news: { cont: 'f_news' }, video: { by: 'f_chan', cont: 'f_plat' }, report: { pub: 'f_pub' }, thesis: { pub: 'f_uni', num: 'f_pno' }, law: { title: 'f_act', num: 'f_lno', cont: 'f_land' }, ai: { cont: 'f_tool', by: 'f_co', title: 'f_ask' } };
  const HINT = { by: 'h_by', ed: 'h_by', tr: 'h_by', edn: 'h_edn', pp: 'h_pp', doi: 'h_doi', db: 'h_db' }, WANT = { book: ['by', 'title', 'y', 'pub', 'place'], chapter: ['by', 'title', 'cont', 'ed', 'pp', 'y', 'pub', 'place'], web: ['by', 'title', 'cont', 'y', 'url'], journal: ['by', 'title', 'cont', 'y', 'vol', 'pp'], news: ['by', 'title', 'cont', 'y'], video: ['by', 'title', 'y', 'url'], report: ['by', 'title', 'y'], thesis: ['by', 'title', 'y', 'pub'], law: ['title', 'num', 'y'], ai: ['cont', 'title', 'y'] };
  const fieldsOf = (ty) => [...FORM[ty][0], ...FORM[ty][1]], label = (k, ty) => (k === 'doi' ? 'DOI' : k === 'y' ? t('col_year') : k === 'm' ? t('col_month') : k === 'd' ? t('f_day') : t((OTHER[ty] || {})[k] || LABEL[k]));
  /* a field is shown only when this style writes it: tried out once for every style and kind */
  const seen = {}, asText = (x, s) => JSON.stringify([C.reference(x, s), C.inText(x, s)]);
  function used(k, ty, s) {
    const id = s + ty + k; if (id in seen) return seen[id]; if (['by', 'title', 'cont', 'url', 'y', 'deg', 'isEd'].includes(k)) return (seen[id] = true);
    const B = { type: ty, by: 'A. Verma', title: 'Rivers', cont: 'Water', pub: 'Sun', y: '2020', m: 3 }, V = { ed: 'B. Rao', tr: 'C. Das', doi: '10.1/x', acc: '2026-01-02', num: '7', m: 5, d: 4, pp: '3-9' }, two = [{ ...B }, { ...B, y: '', m: 0, url: 'https://a.org/b' }, { ...B, url: 'https://a.org/b' }];
    return (seen[id] = two.some((x) => { const a = { ...x }; if (k === 'd') { if (!x.m) return false; } else delete a[k]; return asText(a, s) !== asText({ ...x, [k]: V[k] || '4' }, s); }));
  }
  /* abroad and in India: invented examples; they show what belongs into a field */
  const A = OUT ? ['Emma Clark', 'David Miller', 'London'] : ['Asha Verma', 'Rohan Nair', 'New Delhi'], EX = {
    book: { by: A[0], title: 'The Story of Our Rivers', pub: 'Sunrise Books', y: '2021', place: A[2], edn: '2', vol: '1', tr: A[1], url: 'https://www.example.org/rivers' }, chapter: { by: A[0], title: 'Why Rivers Change Their Path', cont: 'Water and People', ed: A[1], pp: '45-62', y: '2020', pub: 'Sunrise Books', place: A[2], edn: '2' },
    web: { by: A[0], title: 'How a River Is Born', cont: 'River Watch', y: '2024', m: 6, d: 14, url: 'https://www.example.org/river', place: A[2] }, journal: { by: A[0] + '\n' + A[1], title: 'Rainfall and River Levels in Ten Towns', cont: 'Journal of Water Studies', y: '2022', m: 3, vol: '14', iss: '3', pp: '201-215', doi: '10.1234/jws.2022.014' },
    news: { by: A[1], title: 'City Plans a New Park Along the River', cont: 'The Morning Paper', y: '2025', m: 3, d: 9, url: 'https://www.example.org/news/park' }, video: { by: 'River Watch', title: 'A Drop of Water on Its Way to the Sea', cont: 'YouTube', y: '2023', m: 1, d: 5, url: 'https://www.example.org/watch' },
    report: { by: 'River Institute', title: 'State of the Rivers', y: '2023', num: '12', pub: 'River Institute', place: A[2], url: 'https://www.example.org/report' }, thesis: { by: A[0], title: 'Floods and Farming in One Valley', deg: 'phd', pub: 'Sunrise University', y: '2019', place: A[2] },
    law: OUT ? { title: 'Clean Rivers Act 2015', num: 'No. 12', y: '2015', cont: HOME } : { title: 'The Right to Information Act, 2005', num: 'Act No. 22 of 2005', y: '2005', cont: 'India' }, ai: { by: 'OpenAI', cont: 'ChatGPT', title: 'Why do rivers flood?', y: '2026', m: 2, d: 3, ver: 'GPT-5', me: A[0] }
  };
  const MAKER = { chatgpt: 'OpenAI', claude: 'Anthropic', gemini: 'Google', copilot: 'Microsoft', 'meta ai': 'Meta', perplexity: 'Perplexity AI', deepseek: 'DeepSeek', grok: 'xAI', 'le chat': 'Mistral AI' };

  /* ---- what is remembered, cleaned when it is read ---- */
  const uid = () => 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), blank = (ty) => C.tidy({ type: ty, cont: ty === 'law' ? HOME : ty === 'video' ? 'YouTube' : '' });
  function build(v) {
    v = obj(v); const lists = (Array.isArray(v.lists) ? v.lists : []).slice(0, LISTS).map((l) => { l = obj(l); return { id: typeof l.id === 'string' && l.id ? l.id.slice(0, 40) : uid(), name: typeof l.name === 'string' ? l.name.slice(0, 60) : '', own: l.own === true, items: (Array.isArray(l.items) ? l.items : []).slice(0, ITEMS).filter((x) => x && typeof x === 'object').map(C.tidy).filter((x) => x.title || x.by || x.cont) }; });
    if (!lists.length) lists.push({ id: uid(), name: '', own: false, items: [] }); const cur = lists.some((l) => l.id === v.cur) ? v.cur : lists[0].id, n = lists.find((l) => l.id === cur).items.length;
    return { st: pick(v.st, C.STYLES, 'apa'), paper: pick(v.paper, ['a4', 'letter'], OUT && REG.p ? 'letter' : 'a4'), sp: pick(v.sp, ['s', '1', '2'], 's'), lists, cur, draft: v.draft ? C.tidy(v.draft) : blank('book'), aside: v.aside ? C.tidy(v.aside) : null, told: v.told === true, edit: Number.isInteger(v.edit) && v.edit >= 0 && v.edit < n ? v.edit : -1, pg: typeof v.pg === 'string' ? v.pg.slice(0, 20) : '' };
  }
  let S = build(store.get('s', null)), before = null, timer = 0;
  const flush = () => { clearTimeout(timer); timer = 0; store.set('s', S); }, keep = () => { before = null; $('undo').hidden = true; clearTimeout(timer); timer = setTimeout(flush, 200); };
  /* the lists as another tab, or this page before it was left, has saved them; the form here stays */
  function again(v) { const n = build(v), was = S.edit >= 0 ? JSON.stringify(list().items[S.edit]) : ''; S.lists = n.lists; if (!S.lists.some((l) => l.id === S.cur)) S.cur = n.cur; if (was) S.edit = list().items.findIndex((x) => JSON.stringify(x) === was); before = null; $('undo').hidden = true; drawList(); live(); }
  window.addEventListener('storage', (e) => { if (e.key !== 'edu.citation-maker.s' || !e.newValue) return; let v = null; try { v = JSON.parse(e.newValue); } catch (x) { return; } again(v); });
  window.addEventListener('pageshow', (e) => { const v = e.persisted && store.get('s', null); if (v) again(v); });
  window.addEventListener('pagehide', () => { if (timer) flush(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); });
  function undoable(msg, fn) { const old = JSON.stringify(S); fn(); drawAll(); keep(); before = old; $('undo').firstElementChild.textContent = msg; $('undo').hidden = false; }
  $('btn-undo').onclick = () => { if (!before) return; S = build(JSON.parse(before)); drawAll(); keep(); };
  const list = () => S.lists.find((l) => l.id === S.cur) || S.lists[0], listName = (l) => l.name.trim() || t('l_name', { n: S.lists.indexOf(l) + 1 }), touched = (x) => !!(x.title || x.by || x.url || x.doi || (x.y && x.type !== 'law'));

  /* ---- the form: every field is made once and only shown, hidden and named again ---- */
  const inp = {}, box = {}, chips = {}, area = (k, n) => el('textarea', { rows: String(n), class: 'no-i18n', dir: 'auto', autocomplete: 'off', spellcheck: 'false', id: 'f-' + k, maxlength: String(C.NAMES[k] || C.TEXT[k]) });
  const line = (k, o) => el('input', { type: 'text', class: 'no-i18n', dir: 'auto', autocomplete: 'off', id: 'f-' + k, maxlength: String(C.TEXT[k]), ...o }), MONTHS = () => { const f = new Intl.DateTimeFormat(EDU.tag, { month: 'long', timeZone: 'UTC' }); return C.MONTHS.map((m, i) => { try { return f.format(new Date(Date.UTC(2024, i, 15))); } catch (e) { return m; } }); };
  function wrap(k, input, full) { const id = 'h-' + k; inp[k] = input; if (HINT[k] || k === 'acc') input.setAttribute('aria-describedby', id); box[k] = el('div', { class: full ? 'full' : '' }, el('label', { class: 'field' }, el('span', {}), input), HINT[k] || k === 'acc' ? el('p', { class: 'cm-h', id }) : null, ['by', 'ed', 'tr'].includes(k) ? (chips[k] = el('div', { class: 'cm-chips', hidden: true })) : null); }
  ['by', 'ed', 'tr'].forEach((k) => wrap(k, area(k, k === 'by' ? 2 : 1), true)); wrap('title', area('title', 2), true); wrap('cont', line('cont', { list: 'cm-tools' }), true); ['pub', 'url', 'doi', 'db', 'dept', 'me'].forEach((k) => wrap(k, line(k, k === 'url' ? { inputmode: 'url', dir: 'ltr' } : k === 'doi' ? { dir: 'ltr' } : {}), true));
  ['place', 'edn', 'vol', 'iss', 'pp', 'num', 'ver'].forEach((k) => wrap(k, line(k), k === 'num' || k === 'place')); wrap('acc', el('input', { type: 'date', id: 'f-acc', class: 'no-i18n', min: '1990-01-01', max: '2100-12-31' }), true); wrap('deg', el('select', { id: 'f-deg' }, ...['phd', 'ma', 'ba'].map((d) => el('option', { value: d }))), true);
  box.title.append(el('div', { id: 'case', hidden: true }, el('p', { class: 'cm-h', id: 'case-t' }), el('div', { class: 'cm-chips', id: 'case-c' }), el('label', { class: 'cm-ck' }, (inp.asis = el('input', { type: 'checkbox', id: 'f-asis' })), el('span', {}))));
  box.isEd = el('label', { class: 'cm-ck full' }, (inp.isEd = el('input', { type: 'checkbox', id: 'f-isEd' })), el('span', {}));
  { const y = line('y', { inputmode: 'numeric', dir: 'ltr' }), m = el('select', { id: 'f-m' }), d = el('input', { type: 'text', id: 'f-d', class: 'no-i18n', dir: 'ltr', inputmode: 'numeric', maxlength: '2', autocomplete: 'off' }), W = (k, i) => { inp[k] = i; return (box[k] = el('label', { class: 'field' }, el('span', {}), i)); }; const parts = { y: W('y', y), m: W('m', m), d: W('d', d) }; box.date = el('div', { class: 'full cm-date' }, ...(EDU.mdy ? ['m', 'd', 'y'] : ['d', 'm', 'y']).map((k) => parts[k])); }
  document.body.append(el('datalist', { id: 'cm-tools' }));
  const TEXTS = ['by', 'ed', 'tr', 'title', 'cont', 'pub', 'url', 'doi', 'db', 'dept', 'me', 'place', 'edn', 'vol', 'iss', 'pp', 'num', 'ver', 'y', 'acc'], today = () => { const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
  let auto = ''; const grow = () => ['by', 'ed', 'tr', 'title'].forEach((k) => { const v = inp[k].value; inp[k].rows = Math.min(10, Math.max(k === 'by' || k === 'title' ? 2 : 1, k === 'title' ? Math.ceil(v.length / 34) : v.split('\n').length)); });
  function readForm() {
    const x = { type: S.draft.type, orgs: S.draft.orgs, keep: S.draft.keep }; TEXTS.forEach((k) => { x[k] = inp[k].value; }); x.m = +inp.m.value || 0; x.d = +inp.d.value || 0; x.deg = inp.deg.value; x.isEd = inp.isEd.checked; x.asis = inp.asis.checked;
    const late = x.m && x.d && x.m < 13 && x.d > new Date(Date.UTC(+x.y || 2024, x.m, 0)).getUTCDate(), bad = !!inp.d.value.trim() && (!(x.d >= 1 && x.d <= 31) || !!late); if (bad) x.d = 0; inp.d.setAttribute('aria-invalid', String(bad)); S.draft = C.tidy(x);
  }
  function fillForm() {
    const x = S.draft, L = TEXTS.filter((k) => k !== 'acc'); L.forEach((k) => { inp[k].value = x[k]; }); inp.acc.value = x.acc; inp.m.value = String(x.m || ''); inp.d.value = x.d ? String(x.d) : ''; inp.d.setAttribute('aria-invalid', 'false'); inp.deg.value = x.deg; inp.isEd.checked = x.isEd; inp.asis.checked = x.asis; auto = ''; grow();
    $('f-more-d').open = FORM[x.type][1].some((k) => k !== 'acc' && x[k] && used(k, x.type, S.st));
  }
  /* which fields, in which order, with which names */
  function drawForm() {
    const ty = S.draft.type, s = S.st, e = EX[ty], show = (k) => used(k, ty, s), noDate = ['apa', 'mla', 'chi', 'chd'].includes(s); $('ty').value = ty; $('ty-w').textContent = t('w_' + ty);
    const put = (host, l) => { host.replaceChildren(...l.filter((k) => box[k] && (k === 'date' || show(k))).map((k) => box[k])); };
    put($('f-main'), FORM[ty][0]); put($('f-more'), FORM[ty][1]); $('f-more-d').hidden = !$('f-more').children.length;
    const D = ['y', 'm', 'd'].filter((k) => DATE[ty].includes(k) && show(k)); ['y', 'm', 'd'].forEach((k) => { box[k].hidden = !D.includes(k); box[k].firstChild.textContent = label(k, ty); }); box.date.className = 'full cm-date n' + D.length;
    const old = inp.m.value; inp.m.replaceChildren(el('option', { value: '', text: '\u00a0' }), ...MONTHS().map((m, i) => el('option', { value: String(i + 1), text: m })), ...(ty === 'journal' ? [21, 22, 23, 24].map((n, i) => el('option', { value: String(n), text: t('s_' + (i + 1)) })) : [])); inp.m.value = [...inp.m.options].some((o) => o.value === old) ? old : ''; if (inp.m.value !== old) readForm();
    Object.keys(LABEL).forEach((k) => { if (!box[k]) return; const q = box[k].querySelector('.field > span'); q.textContent = k === 'cont' && !(OTHER[ty] || {}).cont ? '' : label(k, ty); if (HINT[k]) box[k].querySelector('.cm-h').textContent = t(k === 'by' && ty === 'ai' ? 'h_co' : HINT[k]); if (inp[k].tagName !== 'SELECT' && k !== 'acc') inp[k].placeholder = String(e[k] || ''); }); box.doi.querySelector('.field > span').textContent = 'DOI'; box.doi.querySelector('.cm-h').textContent = t('h_doi'); inp.doi.placeholder = e.doi || '10.1234/abc'; inp.y.placeholder = e.y || ''; inp.d.placeholder = e.d ? String(e.d) : '';
    box.acc.querySelector('.cm-h').textContent = noDate ? t('h_acc') : ''; box.isEd.lastChild.textContent = t('c_ed'); ['phd', 'ma', 'ba'].forEach((d, i) => { inp.deg.options[i].textContent = t('d_' + d); }); $('cm-tools').replaceChildren(...(ty === 'ai' ? ['ChatGPT', 'Claude', 'Gemini', 'Copilot', 'Meta AI', 'Perplexity', 'DeepSeek'] : ty === 'video' ? ['YouTube', 'Vimeo', 'Facebook', 'Instagram'] : []).map((v) => el('option', { value: v })));
  }
  /* how every name is read; a touch changes person and organisation */
  function drawNames(k) {
    const x = S.draft, host = chips[k], l = C.people(x)[{ by: 'a', ed: 'e', tr: 't' }[k]]; host.hidden = !x[k] || (!l.length && !C.less({ by: x[k] })); if (host.hidden) { host.replaceChildren(); return; }
    host.replaceChildren(C.less({ by: x[k] }) ? el('p', { class: 'cm-h cm-less', text: t('less') }) : '', l.length ? el('p', { class: 'cm-h', text: t('nm_tap'), style: { width: '100%', margin: '0' } }) : '', ...l.slice(0, 40).map((n) => el('button', { type: 'button', class: 'cm-chip', onclick: () => { S.draft.orgs = { ...S.draft.orgs, [n.raw]: !n.o }; readForm(); drawNames(k); [...host.querySelectorAll('button')].find((b) => b.dataset.n === n.raw)?.focus(); live(); keep(); }, 'data-n': n.raw }, el('span', { 'aria-hidden': 'true', text: n.o ? '🏛️ ' : '👤 ' }), el('bdi', { class: 'no-i18n', text: n.o ? n.l : C.inv(n) }), el('span', { class: 'sr', text: ' (' + t(n.o ? 'sec_org' : 'opt_human') + ')' }))));
  }
  /* small and capital letters in the title */
  function drawCase() {
    const x = S.draft, ch = C.altered(x, S.st), was = C.altered({ ...x, asis: false }, S.st); $('case').hidden = !was; if (!was) return; const down = C.wants(S.st, x.type === 'book' || x.type === 'video' ? 'book' : 'part') === 'sent', W = ch ? C.lowered(x, S.st).slice(0, 40) : []; $('case').querySelector('label span').textContent = t('c_asis'); $('case-t').textContent = t(down ? 'k_low' : 'k_up'); $('case-t').hidden = !ch || (down && !W.length); $('case-c').hidden = !W.length;
    $('case-c').replaceChildren(...W.map((w) => { const on = x.keep.includes(w); return el('button', { type: 'button', class: 'cm-chip no-i18n', 'aria-pressed': String(on), 'data-w': w, text: on ? C.shown(w, x) : w, onclick: () => { S.draft.keep = on ? S.draft.keep.filter((q) => q !== w) : [...S.draft.keep, w]; readForm(); drawCase(); [...$('case-c').children].find((b) => b.dataset.w === w)?.focus(); live(); keep(); } }); }));
  }

  /* ---- the result ---- */
  const show = (host, runs) => host.replaceChildren(...runs.map((r) => (r[1] ? el('i', { text: r[0] }) : document.createTextNode(r[0])))), KIND = { in: 'c_in', say: 'c_say', note1: 'c_n1', note2: 'c_n2' };
  let NOW = null; const sample = (ty) => { const e = EX[ty], x = { type: ty, deg: 'phd' }; FORM[ty][0].forEach((k) => { if (k === 'date') { [...DATE[ty]].forEach((q) => { x[q] = e[q]; }); } else x[k] = k === 'acc' && e.url ? today() : e[k]; }); return C.tidy(x); };
  function live() {
    const typed = touched(S.draft), x = typed ? S.draft : sample(S.draft.type), items = list().items.slice(), at = S.edit >= 0 ? S.edit : items.length; items[at] = x; const only = typed ? C.arrange(items, S.st, list().own).find((q) => q.i === at) : C.arrange([x], S.st)[0]; if (typed && S.pg) only.p = S.pg;
    NOW = { x, typed, runs: C.reference(x, S.st, only), label: S.st === 'ieee' ? '[' + only.n + ']' : S.st === 'van' ? only.n + '.' : '', cites: C.inText(x, S.st, only) }; ['r-card', 'peek'].forEach((i) => $(i).classList.toggle('cm-ex', !typed));
    show($('r-ref'), NOW.runs); show($('peek-t'), NOW.runs); $('r-cites').replaceChildren(...NOW.cites.map(([k, r]) => { const p = el('p', { class: 'cm-ref no-i18n', dir: 'auto' }); show(p, r); return el('div', { class: 'cm-cite', 'data-k': k }, el('p', { class: 'cm-lab', text: t(KIND[k]) }), p, el('button', { type: 'button', class: 'btn cm-ib cm-act', 'aria-label': t('copy') + ': ' + t(KIND[k]), title: t('copy'), onclick: () => rich(C.inline(r), C.textOf(r)) }, el('span', { 'aria-hidden': 'true', text: '⧉' }))); }));
    $('r-add').textContent = t(S.edit >= 0 ? 'update_item' : 'add_l'); $('r-cancel').hidden = S.edit < 0; const gaps = WANT[x.type].filter((k) => !x[k] && (k === 'y' || used(k, x.type, S.st)) && !(k === 'place' && S.st === 'sch')); $('r-miss').textContent = typed && gaps.length ? t('miss', { l: gaps.map((k) => label(k, x.type)).join(' · ') }) : '';
    const note = x.type === 'ai' ? (S.st === 'chi' || S.st === 'chd' ? 'note_chi' : S.st === 'ieee' || S.st === 'van' ? 'note_no' : 'note_ai') : x.type === 'law' && (S.st === 'chi' || S.st === 'chd') ? 'note_chi' : x.type === 'law' ? 'note_law' : S.st === 'sch' ? 'note_sch' : ''; $('r-note').hidden = !note; $('r-note').textContent = note ? t(note) : '';
  }
  /* italics and the hanging indent go along to Word; where that is not possible, the plain text */
  async function rich(html, plain) {
    window.__appTest.last = { html, plain }; let ok = false;
    try { if (navigator.clipboard && window.ClipboardItem && window.isSecureContext) { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }) })]); ok = true; } } catch (e) { ok = false; }
    if (!ok) {
      const b = el('div', { contenteditable: 'true', 'aria-hidden': 'true', style: { position: 'fixed', top: '0', left: '-9999px', opacity: '0' } }), back = document.activeElement, on = (e) => { e.clipboardData.setData('text/html', html); e.clipboardData.setData('text/plain', plain); e.preventDefault(); ok = true; }; b.innerHTML = html; document.body.append(b);
      const q = getSelection(), r = document.createRange(); r.selectNodeContents(b); q.removeAllRanges(); q.addRange(r); document.addEventListener('copy', on, true); try { document.execCommand('copy'); } catch (e) { ok = false; } document.removeEventListener('copy', on, true); q.removeAllRanges(); b.remove(); if (back && back.focus) back.focus({ preventScroll: true });
    }
    if (ok) EDU.toast(t('copied')); else EDU.copy(plain);
  }

  /* ---- my list ---- */
  const tip = () => { $('st-tip').hidden = S.told || S.lists.some((l) => l.items.length); };
  const dbl = () => (S.sp === 's' ? S.st === 'apa' || S.st === 'mla' : S.sp === '2'), head = () => C.HEAD[S.st], fileName = (x) => (listName(list()) + ' ' + head()).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim() + '.' + x;
  let ROWS = [];
  function drawList() {
    const l = list(), n = l.items.length, num = !!C.NUMBERED[S.st]; $('l-pick').replaceChildren(...S.lists.map((q) => el('option', { value: q.id, text: listName(q) + ' (' + q.items.length + ')' }))); $('l-pick').value = l.id; if (document.activeElement !== $('l-name')) $('l-name').value = l.name; $('l-name').placeholder = t('l_name', { n: S.lists.indexOf(l) + 1 });
    $('l-full').hidden = !n; $('l-empty').hidden = !!n; $('l-ord-w').hidden = num || n < 2; $('l-num').hidden = !num || n < 2; $('l-ord').value = l.own ? 'o' : 's'; $('l-h').textContent = head(); tip(); ROWS = C.compose(l.items, S.st, l.own); const move = (num || l.own) && n > 1;
    $('l-items').replaceChildren(...ROWS.map((r, row) => {
      const p = el('p', { class: 'cm-ref no-i18n', dir: 'auto' }), c = el('span', { class: 'no-i18n', dir: 'auto' }), what = C.textOf(r.runs).slice(0, 60); show(p, r.label ? [[r.label + '\u00a0\u00a0', false], ...r.runs] : r.runs); show(c, (r.cite.find((q) => q[0] === 'note2') || r.cite[0])[1]);
      const b = (key, sign, fn, off) => el('button', { type: 'button', class: 'btn btn-ghost cm-ib', 'data-a': key, 'aria-label': t(key) + ': ' + what, title: t(key), disabled: off || null, onclick: fn }, el('span', { 'aria-hidden': 'true', text: sign }));
      const go = (d) => { const L = l.items, i = r.i; [L[i], L[i + d]] = [L[i + d], L[i]]; if (S.edit === i) S.edit = i + d; else if (S.edit === i + d) S.edit = i; drawList(); live(); keep(); const q = $('l-items').children[row + d]; if (q) (q.querySelector('[data-a="' + (d < 0 ? 'mv_up' : 'mv_down') + '"]:not([disabled])') || q.querySelector('.cm-bs button:not([disabled])')).focus(); };
      return el('li', {}, p, C.less(l.items[r.i]) ? el('p', { class: 'cm-h cm-less', text: t('less') }) : null, el('div', { class: 'cm-u' }, c, el('span', { class: 'cm-bs' }, move ? b('mv_up', '↑', () => go(-1), !row) : null, move ? b('mv_down', '↓', () => go(1), row === n - 1) : null, b('copy', '⧉', () => rich(C.html([r]), C.plain([r]).trim())), b('edit', '✎', () => edit(r.i)), b('delete', '✕', () => { undoable(t('deleted'), () => { l.items.splice(r.i, 1); if (S.edit === r.i) S.edit = -1; else if (S.edit > r.i) S.edit--; }); $('l-pick').focus({ preventScroll: true }); }))));
    }));
  }
  /* an unfinished form waits (S.aside) and comes back afterwards; what was changed in another source is kept */
  function edit(i) {
    const L = list().items, wait = S.edit < 0 && touched(S.draft); if (wait) { S.aside = S.draft; EDU.toast(t('was_draft')); } else if (S.edit >= 0 && S.edit !== i && own(S.draft).title && JSON.stringify(own(S.draft)) !== JSON.stringify(own(L[S.edit]))) { L[S.edit] = own(S.draft); EDU.toast(t('saved')); }
    S.draft = C.tidy(L[i]); S.edit = i; S.pg = ''; drawAll(); keep(); EDU.pane.reveal($('s-make')); $('s-make').scrollIntoView({ block: 'start' }); inp.title.focus({ preventScroll: true });
  }
  /* only what belongs to this kind of source goes into the list */
  const own = (x) => { const L = fieldsOf(x.type), y = { type: x.type, orgs: x.orgs, keep: x.keep, asis: x.asis, deg: x.type === 'thesis' ? x.deg : 'phd' }; L.forEach((k) => { if (k === 'date') { [...DATE[x.type]].forEach((q) => { y[q] = x[q]; }); } else y[k] = x[k]; }); return C.tidy(y); };
  const clearForm = (ty) => { S.draft = S.aside || blank(ty); S.aside = null; S.edit = -1; S.pg = ''; };
  function add() {
    const x = own(S.draft); if (!x.title && !(x.type === 'ai' && x.cont && touched(x))) { EDU.toast(t('e_title')); inp.title.focus(); return; } const l = list(); if (S.edit < 0 && l.items.length >= ITEMS) { EDU.toast(t('e_full')); return; }
    if (S.edit >= 0) { l.items[S.edit] = x; clearForm(x.type); drawAll(); keep(); EDU.pane.reveal($('s-list')); EDU.toast(t('saved')); } else { l.items.push(x); clearForm(x.type); drawAll(); keep(); EDU.toast(t('added', { n: l.items.length })); $('ty').focus({ preventScroll: true }); $('s-make').scrollIntoView({ block: 'start' }); }
  }
  function bring(text) {
    const got = C.read(text), l = list(), key = (x) => { const by = C.people(x).a.map((n) => n.l).join(); return [x.type, x.title, by, x.y, ...(x.title && (by || x.y) && x.type !== 'ai' ? [] : [x.cont, x.url, x.m, x.d, x.me])].join('|').toLowerCase(); }, have = new Set(l.items.map(key)); let n = 0, twice = 0; const more = []; got.forEach((x) => { x = own(x); if (have.has(key(x))) { twice++; return; } have.add(key(x)); if (l.items.length + more.length < ITEMS) { more.push(x); n++; } });
    if (!got.length) { EDU.toast(t('in_no')); $('in-t').focus(); return 0; } const msg = [n ? t('in_ok', { n }) : '', twice ? t('in_dup', { n: twice }) : ''].filter(Boolean).join(' · '); if (!n) { EDU.toast(msg); return 0; } undoable(msg, () => { l.items.push(...more); }); $('in-t').value = ''; $('in-d').open = false; EDU.pane.reveal($('s-list')); return n;
  }

  /* ---- paper ---- */
  function sheet() {
    const rows = ROWS.length ? ROWS : NOW && NOW.typed ? [NOW] : [], h = $('sheet'); h.className = 'cm-sheet no-i18n' + (dbl() ? ' dbl' : ''); $('cm-page').textContent = '@page { size: ' + (S.paper === 'letter' ? 'letter' : 'A4') + ' portrait; margin: 25.4mm; }';
    h.replaceChildren(...(rows.length ? [el('h2', { text: head() }), ...rows.map((r) => { const p = el('p', { dir: 'auto' }); show(p, r.runs); if (r.label) p.prepend(el('span', { class: 'n', text: r.label })); return p; })] : []));
  }
  window.addEventListener('beforeprint', sheet);

  /* ---- all of it ---- */
  function drawAll() {
    const opt = (l, f) => l.map((v) => el('option', { value: v, text: f(v) })); $('st').replaceChildren(...opt(C.STYLES, styleName)); $('st').value = S.st; $('st-use').textContent = t('u_' + S.st); $('ty').replaceChildren(...opt(C.TYPES, (v) => t(v === 'video' ? 'kind_video' : 't_' + v))); $('p-size').value = S.paper; $('p-sp').value = S.sp; $('r-pg').value = S.pg;
    drawForm(); fillForm(); ['by', 'ed', 'tr'].forEach(drawNames); drawCase(); live(); drawList();
  }
  const changed = (k) => { grow(); if (k === 'url' && inp.url.value.trim() && !inp.acc.value) inp.acc.value = today(); if (k === 'cont' && S.draft.type === 'ai') { const m = MAKER[inp.cont.value.trim().toLowerCase()]; if (m && (!inp.by.value.trim() || inp.by.value === auto)) { inp.by.value = auto = m; } } readForm(); if (chips[k] || k === 'cont') drawNames(chips[k] ? k : 'by'); if (k === 'title' || k === 'cont' || k === 'asis') drawCase(); live(); keep(); };
  [...TEXTS, 'd', 'm', 'deg', 'isEd', 'asis'].forEach((k) => { inp[k].addEventListener(inp[k].tagName === 'SELECT' || inp[k].type === 'checkbox' ? 'change' : 'input', () => changed(k)); });
  $('st').onchange = () => { S.st = $('st').value; S.told = true; $('st-use').textContent = t('u_' + S.st); drawForm(); fillForm(); ['by', 'ed', 'tr'].forEach(drawNames); drawCase(); live(); drawList(); keep(); };
  $('ty').onchange = () => { const x = S.draft, ty = $('ty').value, std = blank(x.type).cont, y = { ...x, type: ty }; if (!x.cont || x.cont === std) y.cont = blank(ty).cont; else if (x.type === 'law' || ty === 'law') y.cont = blank(ty).cont; S.draft = C.tidy(y); drawForm(); fillForm(); ['by', 'ed', 'tr'].forEach(drawNames); drawCase(); live(); keep(); };
  /* the small preview goes when the result itself is in sight */
  if (window.IntersectionObserver) new IntersectionObserver((l) => { $('peek').classList.toggle('off', l[l.length - 1].isIntersecting); }, { rootMargin: '0px 0px -150px 0px' }).observe($('r-card'));
  $('peek').onclick = () => { $('r-card').scrollIntoView({ block: 'start' }); $('r-card').focus({ preventScroll: true }); };
  $('f-clear').onclick = () => { if (!touched(S.draft) && S.edit < 0) { S.draft = blank(S.draft.type); drawAll(); keep(); return; } undoable(t('deleted'), () => clearForm(S.draft.type)); };
  $('r-add').onclick = add; $('r-cancel').onclick = () => { clearForm(S.draft.type); drawAll(); keep(); EDU.pane.reveal($('s-list')); }; $('r-copy').onclick = () => rich(C.html([NOW]), C.plain([NOW]).trim()); $('r-pg').oninput = () => { S.pg = $('r-pg').value; live(); keep(); };
  $('l-pick').onchange = () => { S.cur = $('l-pick').value; S.edit = -1; drawList(); live(); keep(); }; const naming = (on) => { $('l-name-w').hidden = !on; $('l-ren').setAttribute('aria-expanded', String(on)); if (on) { $('l-name').focus(); $('l-name').select(); } };
  $('l-new').onclick = () => { if (S.lists.length >= LISTS) { EDU.toast(t('e_full')); return; } const l = { id: uid(), name: '', own: false, items: [] }; S.lists.push(l); S.cur = l.id; S.edit = -1; drawList(); live(); keep(); naming(true); }; $('l-ren').onclick = () => naming($('l-name-w').hidden);
  $('l-name').oninput = () => { list().name = $('l-name').value; const o = $('l-pick').selectedOptions[0]; if (o) o.textContent = listName(list()) + ' (' + list().items.length + ')'; keep(); }; $('l-name').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); naming(false); $('l-ren').focus(); } };
  $('l-del').onclick = () => { naming(false); undoable(t('deleted'), () => { const i = S.lists.indexOf(list()); S.lists.splice(i, 1); if (!S.lists.length) S.lists.push({ id: uid(), name: '', own: false, items: [] }); S.cur = S.lists[Math.min(i, S.lists.length - 1)].id; S.edit = -1; }); };
  $('l-ord').onchange = () => { list().own = $('l-ord').value === 'o'; drawList(); live(); keep(); }; $('l-copy').onclick = () => rich(C.html(ROWS, { head: head(), dbl: dbl() }), C.plain(ROWS, head()));
  const save = (ext, data, mime) => { window.__appTest.file = { name: fileName(ext), data }; EDU.download(fileName(ext), data, mime); };
  $('l-word').onclick = () => { const b = C.docx(ROWS, { head: head(), dbl: dbl(), paper: S.paper }); save('docx', new Blob([b], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })); window.__appTest.docx = b; }; $('l-txt').onclick = () => save('txt', '\ufeff' + C.plain(ROWS, head()), 'text/plain'); $('l-bib').onclick = () => save('bib', C.bibtex(ROWS.map((r) => r.x)), 'application/x-bibtex'); $('l-ris').onclick = () => save('ris', C.ris(ROWS.map((r) => r.x)), 'application/x-research-info-systems');
  $('l-print').onclick = () => { sheet(); window.print(); }; $('in-go').onclick = () => bring($('in-t').value); $('in-file').onclick = async () => { const f = await EDU.pickFile('.bib,.ris,.txt,.bibtex'); if (!f) return; if (f.size > 8e6) { EDU.toast(t('in_no')); return; } bring(await EDU.readText(f)); };
  $('p-size').onchange = () => { S.paper = $('p-size').value; keep(); }; $('p-sp').onchange = () => { S.sp = $('p-sp').value; keep(); };
  window.__appTest = { get S() { return JSON.parse(JSON.stringify(S)); }, get now() { return NOW; }, load: (v) => { S = build(v); drawAll(); keep(); }, bring, C, used, FORM, EX, sheet, flush, last: null };
  drawAll(); EDU.onLang(drawAll);
})();
