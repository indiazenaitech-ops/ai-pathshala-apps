/* The pages behind "More", drawn from data/pages-<lang>.json (made by tools/build_ai.js from the site's own pages). */
const REAL = /(^|\.)apnipathshala\.ai$/.test(location.hostname), HOME = 'https://apnipathshala.ai/';
export const PAGES = ['schools', 'business', 'about', 'contact', 'signin', 'updates', 'privacy', 'terms'];

export function createPages({ box, L, lang, base, apps, title, href, go }) {
  const data = {}; let open = '';
  const load = l => data[l] || (data[l] = fetch(new URL('../data/pages-' + l + '.json', import.meta.url)).then(r => { if (!r.ok) throw new Error('pages ' + r.status); return r.json(); }).catch(e => { delete data[l]; throw e; }));
  const places = () => { try { return JSON.parse(sessionStorage.getItem('aip.agent.pages')) || {}; } catch (e) { return {}; } };
  box.addEventListener('scroll', () => { if (!open) return; const p = places(); p[open] = Math.round(box.scrollTop); try { sessionStorage.setItem('aip.agent.pages', JSON.stringify(p)); } catch (e) { } }, { passive: true });
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== null && k !== undefined && k !== '')); return e; };

  function draw(D, id) {
    const P = D.pages[id], mail = D.mail.join('@'), url = () => HOME + (lang() === 'en' ? '' : lang() + '/') + (P.path || '');
    const say = s => s.replace(/\{app:([\w-]+)\}/g, (m, a) => (apps().some(x => x.slug === a) ? title(a) : a)).replace(/\{n\}/g, apps().length);
    const chips = slugs => {
      const live = slugs.filter(s => apps().some(a => a.slug === s)), ul = el('ul', 'chips');
      live.forEach(s => { const im = el('img'); im.src = '/shared/img/app3d/' + s + '.webp'; im.alt = ''; im.width = im.height = 24; im.loading = 'lazy'; const a = el('a', '', im, title(s)); a.href = href(s); ul.append(el('li', '', a)); });
      return live.length ? ul : null;
    };
    async function copy(text, b) {
      const was = b.textContent; try { await navigator.clipboard.writeText(text); } catch (e) { const t = el('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
      b.textContent = L().ui.copied; setTimeout(() => { b.textContent = was; }, 1800);
    }
    function act(a) {
      const link = a.href || a.mail || a.wa || a.signin, e = el(link ? 'a' : 'button', 'btn' + (a.hot ? ' hot' : ''), a.label); if (!link) e.type = 'button';
      if (a.href) e.href = a.href; if (a.ext) { e.target = '_blank'; e.rel = 'noopener'; }
      if (a.mail) e.href = 'mailto:' + mail + '?subject=' + encodeURIComponent(a.mail.subject) + (a.mail.body ? '&body=' + encodeURIComponent(a.mail.body) : '');
      if (a.wa) { e.href = 'https://wa.me/?text=' + encodeURIComponent(a.wa.replace('{url}', url())); e.target = '_blank'; e.rel = 'noopener'; }
      /* Google sign-in only works on the real address, so from a preview it opens there */
      if (a.signin) { e.href = (REAL ? base() : HOME + (lang() === 'en' ? '' : lang() + '/')) + 'login.html#open'; if (!REAL) { e.target = '_blank'; e.rel = 'noopener'; } }
      if (a.go) e.onclick = () => go(a.go, a.cat || a.at); if (a.jump) e.onclick = () => jump(a.jump); if (a.copy) e.onclick = () => copy(a.copy === 'mail' ? mail : a.copy, e);
      return e;
    }
    const acts = list => el('div', 'acts left', ...list.map(act));
    const defs = (rows, cls = 'defs', tag = 'ul') => el(tag, cls, ...rows.map(([t, d]) => el('li', '', el('b', '', say(t)), el('span', '', say(d)))));
    const bits = b => [...(b.p ? [el('p', '', say(b.p))] : []), ...(b.list ? [el('ul', 'dots', ...b.list.map(t => el('li', '', say(t))))] : []), ...(b.defs ? [defs(b.defs)] : []), ...(b.steps ? [defs(b.steps, 'defs steps', 'ol')] : [])];

    const inn = el('div', 'sheet-in page'), back = el('button', 'btn quiet back', L().ui.back_more); back.type = 'button'; back.onclick = () => go('more');
    const h = el('h2', '', P.h); h.id = 'page-h'; h.tabIndex = -1; inn.append(back, h, el('p', 'lead', say(P.lead)));
    if (P.meta) inn.append(el('p', 'fine meta', P.meta.join(' ')));
    if (P.acts) inn.append(acts(P.acts));
    if (P.facts) inn.append(el('ul', 'facts', ...P.facts.map(([n, t]) => el('li', '', el('b', '', say(n)), ' ' + t))));
    if (P.toc) {
      const ol = el('ol', ''); P.blocks.filter(b => b.id && b.id !== 'summary').forEach(b => { const x = el('button', '', b.h); x.type = 'button'; x.onclick = () => jump(b.id); ol.append(el('li', '', x)); });
      inn.append(el('details', 'toc', el('summary', '', P.toc), ol));
    }
    P.blocks.forEach(b => {
      if (b.form) return inn.append(form(D, b));
      const s = el('section', ''); if (b.id) s.dataset.at = b.id; if (b.h) s.append(el('h3', '', b.h)); if (b.p) s.append(...bits(b)); (b.body || []).forEach(x => s.append(...bits(x)));
      if (b.address) { const a = el('a', 'address', mail); a.href = 'mailto:' + mail; s.append(a); }
      if (b.message) { const text = b.message.replace('{url}', HOME + (lang() === 'en' ? '' : lang() + '/')); s.append(el('p', 'message', text), acts([{ label: 'WhatsApp', wa: text, hot: 1 }, { label: b.copy, copy: text }])); }
      (b.chapters || []).forEach(c => {
        const rows = c.rows.map(r => [r, chips(r.apps)]).filter(r => r[1]);
        if (rows.length) s.append(el('h4', '', c.t + ', ' + c.c), el('ul', 'rows', ...rows.map(([r, k]) => el('li', '', el('div', '', el('small', '', r.u), el('b', '', r.t)), k))));
      });
      (b.uses || []).forEach(u => {
        const tag = u.tags && new RegExp(u.tags, 'i'), mine = apps().filter(a => u.cats.includes(a.cat) || (tag && a.cat === 'business' && tag.test(a.slug + ' ' + a.tags))).map(a => a.slug);
        const slugs = [...new Set([...mine, ...u.apps])].filter(x => apps().some(a => a.slug === x)).slice(0, 8);
        s.append(el('div', 'use', el('h4', '', u.t), el('p', '', u.d), chips(slugs), u.more ? acts([{ label: b.see, go: 'list', cat: u.more }]) : ''));
      });
      (b.faq || []).forEach(([q, a], i) => { const d = el('details', 'ask-a', el('summary', '', q), el('p', '', say(a))); d.open = !i; s.append(d); });
      if (b.acts) s.append(acts(b.acts)); inn.append(s);
    });
    return inn;
  }

  /* ---------- "Stay updated": the site's own sign-up, in this design ----------
     Only on apnipathshala.ai does it reach the real list. Anywhere else (localhost, a preview) the site's code stays in its demo mode. */
  let cloud = null;
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.append(s); });
  const connect = () => cloud || (cloud = (async () => {
    if (REAL) await script('/shared/firebase-config.js'); else window.EDU_FIREBASE = null;
    await script('/shared/cloud-mock.js'); await script('/shared/cloud.js');
    if (!REAL && !window.EDUCloud.isDemo) throw new Error('not in demo mode'); return window.EDUCloud;
  })().catch(e => { cloud = null; throw e; }));

  function form(D, b) {
    const T = D.form, s = el('section', 'join'); s.dataset.at = b.id; if (b.form !== 'home') s.append(el('h3', '', T.su_title), el('p', '', T['su_intro_' + b.form]));
    if (b.form === 'schools') {
      const pdf = l => { const a = el('a', 'btn', T['su_pack_' + l]); a.href = '/downloads/ai-classroom-starter-pack-' + l + '.pdf'; a.target = '_blank'; a.rel = 'noopener'; return a; };
      s.append(el('div', 'use', el('h4', '', T.su_pack_title), el('p', '', T.su_pack_text), el('div', 'acts left', ...(lang() === 'hi' ? ['hi', 'en'] : ['en', 'hi']).map(pdf))));
    }
    const f = el('form', ''), I = {}; f.noValidate = true;
    const err = k => { const e = el('p', 'err'); e.id = 'j-' + k + '-e'; e.hidden = true; return e; };
    const field = (k, label, input, need) => { input.id = 'j-' + k; I[k] = input; const lb = el('label', '', label), er = err(k); lb.htmlFor = input.id; if (need) { input.required = true; input.setAttribute('aria-describedby', er.id); } return el('div', 'field', lb, input, er); };
    const text = (type, max, auto) => { const x = el('input'); x.type = type; x.maxLength = max; x.autocomplete = auto; return x; };
    const pick = list => { const x = el('select'); list.forEach(([v, t]) => { const o = el('option', '', t); o.value = v; x.append(o); }); return x; };
    const tick = (k, t, on) => { const c = el('input'); c.type = 'checkbox'; c.checked = on; c.id = 'j-' + k; I[k] = c; return el('label', 'tick', c, el('span', '', t)); };
    const roles = ['teacher', 'principal', 'student', 'parent', 'org', 'other'], tops = ['apps', 'videos', 'training'];
    /* a field people never see: simple bots fill it in */
    const trap = el('input'); trap.tabIndex = -1; trap.autocomplete = 'off'; trap.name = 'website'; const hide = el('div', 'sr', trap); hide.setAttribute('aria-hidden', 'true');
    const pv = el('button', 'plain', T.su_privacy); pv.type = 'button'; pv.onclick = () => go('privacy', 'updates');
    const send = el('button', 'btn hot', T.su_submit), out = el('p', 'err'); send.type = 'submit'; out.setAttribute('role', 'alert'); out.hidden = true;
    f.append(
      el('div', 'grid', field('email', T.su_email, text('email', 254, 'email'), 1), field('role', T.su_role, pick([['', T.su_role_choose], ...roles.map(r => [r, T['su_role_' + r]])]), 1), field('name', T.su_name, text('text', 60, 'name')), field('org', T.su_org, text('text', 80, 'organization')), field('place', T.su_place, text('text', 60, 'address-level2')), field('lang', T.su_lang, pick(D.langs))),
      el('fieldset', '', el('legend', '', T.su_topics), ...tops.map(t => tick('t-' + t, T['su_t_' + t], t !== 'training')), err('topics')),
      hide, tick('consent', T.su_consent, false), err('consent'), pv, ...(REAL ? [] : [el('p', 'fine', T.su_demo_note)]), el('div', 'acts left', send), out, el('p', 'fine', T.su_safe));
    I.lang.value = lang();
    const wrong = (k, key) => { const e = f.querySelector('#j-' + k + '-e'); e.hidden = !key; e.textContent = key ? T[key] : ''; if (I[k]) { if (key) I[k].setAttribute('aria-invalid', 'true'); else I[k].removeAttribute('aria-invalid'); } return key ? I[k] || I['t-apps'] : null; };
    let busy = false;
    f.onsubmit = async e => {
      e.preventDefault(); if (busy) return; out.hidden = true;
      const topics = tops.filter(t => I['t-' + t].checked), okMail = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:".]{2,}$/.test(I.email.value.trim());
      const first = [wrong('email', okMail ? '' : 'su_err_email'), wrong('role', I.role.value ? '' : 'su_err_role'), wrong('topics', topics.length ? '' : 'su_err_topics'), wrong('consent', I.consent.checked ? '' : 'su_err_consent')].find(Boolean);
      if (first) { first.focus(); return; }
      const done = demo => { const h = el('h3', '', T.su_ok_title); h.tabIndex = -1; s.replaceChildren(h, el('p', '', demo ? T.su_ok_demo : T.su_ok_text)); h.focus(); };
      if (trap.value) return done(false);
      busy = true; send.disabled = true; send.textContent = T.su_sending;
      try {
        const c = await connect(), r = await c.registerInterest({ email: I.email.value, name: I.name.value, role: I.role.value, org: I.org.value, place: I.place.value, prefLang: I.lang.value, topics, consent: true, lang: lang(), page: b.form });
        done(!!((r && r.demo) || c.isDemo));
      } catch (x) { out.textContent = T[{ offline: 'su_err_offline', 'quota-exceeded': 'su_err_quota', 'invalid-input': 'su_err_invalid' }[x && x.code] || 'su_err_other']; out.hidden = false; }
      busy = false; send.disabled = false; send.textContent = T.su_submit;
    };
    s.append(f); return s;
  }

  function jump(at) { const s = box.querySelector('[data-at="' + at + '"]'); if (s) box.scrollTop += s.getBoundingClientRect().top - box.getBoundingClientRect().top - 12; }
  let turn = 0;
  return {
    /* the topic pages, for the menu page after a change of language */
    topics: () => load(lang()).then(D => D.topics),
    warm: () => load(lang()).catch(() => { }), close() { open = ''; turn++; },
    /* back: return to where the page was left. at: a part of the page to start from. keep: the same page in another language */
    async show(id, { back, at, keep } = {}) {
      const me = ++turn, y = keep ? box.scrollTop : back ? places()[id] || 0 : 0; let D;
      try { D = await load(lang()); } catch (e) { if (me === turn) { open = ''; box.replaceChildren(el('div', 'sheet-in page', el('p', 'lead', L().ui.page_fail))); } return ''; }
      if (me !== turn) return ''; open = ''; box.replaceChildren(draw(D, id)); box.scrollTop = y; if (at) jump(at); open = id;
      if (!keep && !back) box.querySelector('#page-h').focus({ preventScroll: true }); return D.pages[id].title;
    }
  };
}
