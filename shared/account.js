/* AI Pathshala: the optional account panel ("Sign in" in the header of every online page).
 *
 * Loaded only when someone opens it (EDU.account.open() in shared/edu.js loads firebase-config.js, cloud-mock.js,
 * cloud.js, account-strings.js and this file). Nothing goes online before that.
 *
 * What an account is: the Google sign-in that the Live Class Quiz already uses (EDUCloud.signInTeacher). Signing in
 * stores a small profile for that person only (firebase/firestore.rules: teachers/{uid} = name, date). It is for adults;
 * every tool works without it. Signed in, a person can:
 *   - join the "new tools and lessons" email list with one tap (EDUCloud.joinUpdates → interest/{uid}, with consent),
 *   - host live quizzes and polls, and have their name ready on the AI course certificate,
 *   - sign out, or delete the account and everything in it (EDUCloud.deleteTeacherAccount).
 * The header only keeps a first-name hint on this device (EDU.account.setHint) so it can greet without loading this.
 * On localhost and with ?mock=1 the cloud layer runs in Demo mode: the same screens, nothing is sent anywhere. */
(function () {
  'use strict';
  var EDU = window.EDU;
  if (!EDU || window.EDUAccount) return;
  var el = EDU.el;
  var ROLES = ['teacher', 'principal', 'student', 'parent', 'org', 'other'];
  var G_ICON = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" focusable="false"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.100 3.600l6.800-6.800C35.800 2.400 30.300 0 24 0 14.600 0 6.500 5.400 2.600 13.200l7.900 6.100C12.400 13.600 17.700 9.500 24 9.500z"/><path fill="#4285F4" d="M46.100 24.500c0-1.600-.1-3.100-.4-4.500H24v9h12.400c-.5 2.900-2.200 5.300-4.600 7l7.200 5.600c4.200-3.900 7.100-9.600 7.100-17.100z"/><path fill="#FBBC05" d="M10.500 28.700A14.400 14.400 0 0 1 9.500 24c0-1.600.3-3.200.8-4.700l-7.900-6.100A24 24 0 0 0 0 24c0 3.900.9 7.500 2.600 10.800l7.900-6.100z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.200-5.600c-2.200 1.500-5 2.400-8.700 2.400-6.300 0-11.600-4.200-13.500-9.900l-7.900 6.100C6.500 42.600 14.600 48 24 48z"/></svg>';

  function tr(key, vars) {
    var S = window.ACCOUNT_STRINGS || {};
    var v = (S[EDU.lang] && S[EDU.lang][key]) || (S.en && S.en[key]);
    if (v === undefined) v = EDU.t(key);
    if (vars) v = String(v).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
    return v;
  }
  function cloud() { return window.EDUCloud || null; }
  function ss(k, v) { try { if (v === undefined) return window.sessionStorage.getItem(k); if (v === null) window.sessionStorage.removeItem(k); else window.sessionStorage.setItem(k, v); } catch (e) { } return null; }

  var st = EDU.store('acct');
  var S = { user: undefined, watching: false, box: null, close: null, busy: false, note: '', noteBad: false, focusUpdates: false };

  function displayName(u) { return (u && (u.name || String(u.email || '').split('@')[0])) || ''; }
  function isJoined(u) { var m = st.get('upd', {}); return !!(u && m && m[u.uid]); }
  function setJoined(u) { var m = st.get('upd', {}) || {}; m[u.uid] = 1; st.set('upd', m); EDU.store('cta').set('joined', 1); }

  /* follow the sign-in state for as long as the page lives: keeps the header hint right */
  function watch() {
    if (S.watching) return;
    var c = cloud(); if (!c) return;
    S.watching = true;
    c.onTeacher(function (u) {
      var first = S.user === undefined, was = S.user;
      S.user = u || null;
      ss('edu.acct.pending', null);
      EDU.account.setHint(u ? { n: displayName(u) } : null);
      if (u && !first && !was) EDU.toast(tr('welcome_toast', { name: displayName(u).split(/\s+/)[0] }));
      S.busy = false;
      render();
    });
  }

  function note(msg, bad) { S.note = msg || ''; S.noteBad = !!bad; render(); }

  function signIn() {
    var c = cloud(); if (!c || S.busy) return;
    S.busy = true; S.note = tr('working'); S.noteBad = false; render();
    ss('edu.acct.pending', '1');          /* a blocked popup becomes a full-page redirect: finish after coming back */
    Promise.resolve().then(function () { return c.signInTeacher(); }).then(function (u) {
      if (u === null) return;             /* redirecting to Google */
      S.busy = false; S.note = ''; render();
    }, function (e) {
      ss('edu.acct.pending', null);
      S.busy = false;
      if (e && e.cancelled) return note(tr('err_popup'), true);
      note(tr(e && e.code === 'offline' ? 'err_net' : 'err_generic'), true);
    });
  }
  function signOut() {
    var c = cloud(); if (!c) return;
    Promise.resolve().then(function () { return c.signOut(); }).then(function () { EDU.toast(tr('signed_out')); }, function () { note(tr('err_generic'), true); });
  }
  function removeAccount() {
    var c = cloud(); if (!c || !window.confirm(tr('delete_confirm'))) return;
    S.busy = true; render();
    Promise.resolve().then(function () { return c.deleteTeacherAccount(); }).then(function () {
      S.busy = false; EDU.toast(tr('deleted'));
    }, function (e) { S.busy = false; if (!(e && e.cancelled)) note(tr('err_generic'), true); else render(); });
  }
  function joinUpdates(role) {
    var c = cloud(), u = S.user; if (!c || !u || S.busy) return;
    S.busy = true; render();
    Promise.resolve().then(function () {
      return c.joinUpdates({ consent: true, role: role || 'other', lang: EDU.lang, prefLang: EDU.lang });
    }).then(function () {
      S.busy = false; setJoined(u); S.note = ''; render();
      EDU.toast(tr('upd_done'));
    }, function () { S.busy = false; note(tr('upd_fail'), true); });
  }

  function pageLink(file, hash) { return EDU.ROOT + file + '?lang=' + EDU.lang + (hash || ''); }
  function goUpdatesForm(e) {
    var form = document.getElementById('updates');
    if (!form) return;                      /* another page: the link itself goes to the home page form */
    e.preventDefault();
    if (S.close) S.close();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function viewOut() {
    var c = cloud();
    var g = el('button', { class: 'btn btn-lg acct-google', type: 'button', id: 'acct-google', disabled: S.busy || !c, onclick: signIn, html: G_ICON });
    g.appendChild(el('span', { text: tr('google') }));
    return [
      el('p', { class: 'acct-lead', text: tr('lead_out') }),
      el('ul', { class: 'acct-benefits' },
        el('li', null, el('span', { 'aria-hidden': 'true', text: '📩' }), el('span', { text: tr('b1') })),
        el('li', null, el('span', { 'aria-hidden': 'true', text: '🧑‍🏫' }), el('span', { text: tr('b2') })),
        el('li', null, el('span', { 'aria-hidden': 'true', text: '🎓' }), el('span', { text: tr('b3') }))),
      g,
      S.note ? el('p', { class: 'acct-note' + (S.noteBad ? ' bad' : ''), role: 'status', text: S.note }) : null,
      c && c.isDemo ? el('p', { class: 'acct-demo', text: tr('demo') }) : null,
      el('p', { class: 'acct-small' }, tr('adult'), ' ',
        el('a', { href: EDU.ROOT + 'legal/terms.html?lang=' + EDU.lang, text: EDU.t('shell_terms') }), ' · ',
        el('a', { href: EDU.ROOT + 'legal/privacy.html?lang=' + EDU.lang + '#account', text: EDU.t('shell_privacy') })),
      el('p', { class: 'acct-alt' }, el('a', { href: pageLink('index.html', '#updates'), id: 'acct-email-instead', onclick: goUpdatesForm, text: tr('or_email') }))
    ];
  }
  function viewIn(u) {
    var name = displayName(u), first = name.split(/\s+/)[0] || name;
    var upd;
    if (isJoined(u)) {
      upd = el('div', { class: 'acct-card ok' }, el('h3', null, '✅ ', tr('upd_title')),
        el('p', { text: tr('upd_on', { email: u.email || '' }) }),
        el('p', { class: 'acct-small', text: tr('upd_leave', { email: EDU.SITE.contact }) }));
    } else {
      var role = el('select', { id: 'acct-role', 'aria-label': tr('role_label') });
      role.appendChild(el('option', { value: '', text: tr('role_label') + '…' }));
      ROLES.forEach(function (r) { role.appendChild(el('option', { value: r, text: tr('role_' + r) })); });
      upd = el('div', { class: 'acct-card' + (S.focusUpdates ? ' hot' : '') }, el('h3', null, '📩 ', tr('upd_title')),
        el('p', { text: tr('upd_off') }),
        el('div', { class: 'row' }, role,
          el('button', { class: 'btn btn-primary', type: 'button', id: 'acct-join', disabled: S.busy, onclick: function () { joinUpdates(role.value); }, text: tr('upd_btn') })),
        el('p', { class: 'acct-small', text: tr('upd_consent', { email: u.email || '' }) }));
    }
    var c = cloud();
    return [
      el('div', { class: 'acct-who' },
        el('span', { class: 'acct-av', 'aria-hidden': 'true', text: (Array.from(name.trim())[0] || '✓').toUpperCase() }),
        el('div', null, el('strong', { text: tr('hello', { name: first }) }), u.email ? el('span', { class: 'acct-email no-i18n', text: u.email }) : null)),
      upd,
      S.note ? el('p', { class: 'acct-note' + (S.noteBad ? ' bad' : ''), role: 'status', text: S.note }) : null,
      el('div', { class: 'acct-links' },
        el('a', { class: 'btn', href: pageLink('index.html', '#shelves') }, el('span', { 'aria-hidden': 'true', text: '⭐ ' }), EDU.t('my_tools')),
        el('a', { class: 'btn', href: pageLink('course.html') }, el('span', { 'aria-hidden': 'true', text: '🎓 ' }), EDU.t('nav_course')),
        el('a', { class: 'btn', href: EDU.ROOT + 'apps/live-quiz/index.html?lang=' + EDU.lang }, el('span', { 'aria-hidden': 'true', text: '🧑‍🏫 ' }), tr('quiz_link'))),
      c && c.isDemo ? el('p', { class: 'acct-demo', text: tr('demo') }) : null,
      el('div', { class: 'acct-foot' },
        el('button', { class: 'btn', type: 'button', id: 'acct-out', onclick: signOut, text: tr('signout') }),
        el('button', { class: 'btn btn-ghost btn-sm acct-del', type: 'button', id: 'acct-del', disabled: S.busy, onclick: removeAccount, text: tr('delete') }))
    ];
  }
  function render() {
    var box = S.box; if (!box || !box.isConnected) return;
    var h = box.parentNode && box.parentNode.querySelector('h2');
    box.textContent = '';
    if (S.user === undefined) {
      if (h) h.textContent = tr('title_out');
      box.appendChild(el('p', { class: 'acct-lead', text: EDU.t('loading') }));
      return;
    }
    if (h) h.textContent = S.user ? tr('title_in') : tr('title_out');
    (S.user ? viewIn(S.user) : viewOut()).forEach(function (n) { if (n) box.appendChild(n); });
  }

  function addStyle() {
    if (document.getElementById('acct-css')) return;
    var css = '.acct{display:grid;gap:14px;min-width:0}.acct p{margin:0}.acct-lead{color:var(--muted)}' +
      '.acct-benefits{list-style:none;margin:0;padding:0;display:grid;gap:9px}.acct-benefits li{display:flex;gap:10px;align-items:flex-start;font-weight:600}.acct-benefits li>span:first-child{flex:none;font-size:1.2rem;line-height:1.3}' +
      '.acct-google{width:100%;gap:10px;background:#fff;color:#1f1f1f;border-color:#c9cdd1}.acct-google:hover{background:#f6f8fa}' +
      '.acct-note{font-weight:600;color:var(--muted)}.acct-note.bad{color:var(--danger)}.acct-small{font-size:.82rem;color:var(--muted)}.acct-alt{text-align:center;font-size:.9rem}' +
      '.acct-demo{font-size:.82rem;background:var(--warning-soft);color:var(--text);border-radius:8px;padding:6px 10px}' +
      '.acct-who{display:flex;align-items:center;gap:12px;min-width:0}.acct-who>div{display:grid;min-width:0}.acct-who strong{font-size:1.1rem}.acct-email{color:var(--muted);font-size:.88rem;overflow:hidden;text-overflow:ellipsis}' +
      '.acct-av{flex:none;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:var(--primary);color:var(--primary-ink);font-size:1.4rem;font-weight:800}' +
      '.acct-card{border:1px solid var(--border);border-radius:12px;padding:12px 14px;display:grid;gap:8px;background:var(--surface-2)}.acct-card h3{margin:0;font-size:1rem}.acct-card.ok{background:var(--success-soft);border-color:transparent}' +
      '.acct-card.hot{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 22%,transparent)}.acct-card .row select{flex:1 1 150px;min-width:0}' +
      '.acct-links{display:flex;flex-wrap:wrap;gap:8px}.acct-links .btn{flex:1 1 auto}' +
      '.acct-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid var(--border);padding-top:12px}.acct-del{color:var(--danger)}' +
      ':root[lang="ur"] .acct-benefits li{line-height:2}';
    var s = document.createElement('style'); s.id = 'acct-css'; s.textContent = css; document.head.appendChild(s);
  }

  /* open({ updates: true }): updates = the person asked for the email list, so that part is outlined after sign-in */
  function open(opts) {
    opts = opts || {};
    addStyle();
    watch();
    S.focusUpdates = !!opts.updates; S.note = ''; S.noteBad = false;
    if (S.close) S.close();
    S.box = el('div', { class: 'acct', id: 'acct-panel' });
    S.close = EDU.modal(S.box, { title: tr('title_out'), onClose: function () { S.box = null; S.close = null; } });
    render();
    var c = cloud();
    if (c && c.ready) c.ready().catch(function () { if (S.user === undefined) { S.user = null; render(); } });
    return S.close;
  }

  EDU.onLang(render);
  window.EDUAccount = { open: open, sync: watch, user: function () { return S.user || null; } };
})();
