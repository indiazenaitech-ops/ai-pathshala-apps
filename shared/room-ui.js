/* AI Pathshala Apps: window.EDURoomUI, the screens every live room shares (shared/room.js): the host's sign-in, the code with its QR picture,
 * who is in, "Who sees the scores?", closing and deleting; and for people the join form, their place in the room and the scores the host shows.
 * Words: shared/room-strings.js. Looks: shared/room.css. Needs shared/qr.js. The game itself draws in the box it gets.
 *
 * EDURoomUI.code()                      the code in the address (#room=123456), or null
 * EDURoomUI.host(mount, o) → {stop()}   o = {slug, title, teams: () => [names] or null, make: () => ({pub, ask, show}), anon, hours, scores: true,
 *                                            onState(state, api, box), onClose(), lead: key of the line under the three steps ('' = none), first: () => node above the button "Get the link",
 *                                            tuck: true = the names and lock, close, delete stand in a part that opens, below the game's own box}
 *     state = {room, people, sent, slips, hidden}: hidden = the host hides scores on their own screen. onState runs on every change: draw into box.
 *     api = {code, set(x), deal({id: secret}), publish(rows, names, 'avg'), change(id, x), t}: deal() = something only that person sees; publish() = the scores of
 *     everyone, rows [{id, name, team, score}]: what leaves this page follows "Who sees the scores?", also when the host changes it later.
 * EDURoomUI.player(mount, o) → {stop()} o = {slug, title, onState(state, api, box), nameNote, light (see EDURoom.watch), alone: true = the game can be played alone,
 *                                            from: (room) => who invites, or '', full: (room) => a sentence when there is no place left, or '',
 *                                            onGone: () => when the host took this person out or deleted the room; the message stands there already}: state = {room, me, card, own, sent}, api = {code, send(k, v), t}
 * EDURoomUI.scores(room, me, own)       the scores a person may see (or the line that says the host is not showing them)
 * EDURoomUI.table(rows, names)          the host's own table · .errText(e) · .tr(key, vars) · .signin(mount, onHost) */
(function () {
  'use strict';
  var EDU = window.EDU, R = window.EDURoom, C = window.EDUCloud;
  if (!EDU || !R || window.EDURoomUI) return;
  var el = EDU.el, IN_APP = /\b(FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Snapchat|Line\/)|; wv\)/i.test(navigator.userAgent || '');
  function tr(key, vars) {
    var S = window.ROOM_STRINGS || {}, v = (S[EDU.lang] && S[EDU.lang][key]) || (S.en && S.en[key]) || (window.EDULive && EDULive.word(key)) || key;
    return vars ? v.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; }) : v;
  }
  function errText(e) {
    var c = (e && e.code) || '', k = { offline: 'e_offline', 'quota-exceeded': 'e_quota', 'not-found': 'e_nf', 'session-locked': 'e_locked', 'session-ended': 'e_ended', 'invalid-input': 'e_name', 'permission-denied': 'e_denied' }[c];
    return tr(k || 'e_other');
  }
  function btn(id, key, cls, fn, vars) { return el('button', { type: 'button', class: 'btn ' + (cls || ''), id: id, text: tr(key, vars), onclick: fn }); }
  function user(s, tag, cls) { return el(tag || 'bdi', { class: 'no-i18n ' + (cls || ''), dir: 'auto', text: s }); }
  /* a sentence with something a person typed in it */
  function line(tag, key, vars, props) { var p = el(tag, props || {}); tr(key).split(/(\{\w+\})/).forEach(function (x) { var m = /^\{(\w+)\}$/.exec(x); p.append(m && vars[m[1]] !== undefined ? user(String(vars[m[1]])) : x); }); return p; }
  function note(box, text, bad) { var n = box.querySelector('.room-note'); if (!n) { n = el('p', { class: 'room-note', role: 'status' }); box.prepend(n); } n.textContent = text || ''; n.hidden = !text; n.classList.toggle('bad', !!bad); }
  function local() { return R.isDemo || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); }
  /* while the rooms are only on trial (?live=1, see shared/live.js) the link keeps that word: without it the other phone would open the game, but not the room */
  function url(code) { var u = local() ? location.href.split('#')[0] : EDU.shareUrl(); if (!local() && /[?&]live=1(&|$)/.test(location.search)) u += (u.indexOf('?') < 0 ? '?' : '&') + 'live=1'; return u + '#room=' + code; }
  function codeNow() { var m = /[#&]room=([\d-]{6,8})/.exec(location.hash); return m ? R.codeOk(m[1]) : null; }
  function qr(text) {
    var r = window.QRGen && window.QRGen.encode(text, 'M'); if (!r || !r.ok) return null;
    var n = r.size, d = '', x, y; for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (r.modules[y][x]) d += 'M' + (x + 2) + ' ' + (y + 2) + 'h1v1h-1z';
    return el('div', { class: 'room-qr', html: '<svg viewBox="0 0 ' + (n + 4) + ' ' + (n + 4) + '" shape-rendering="crispEdges" role="img" aria-label="' + EDU.esc(tr('qr')) + '"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>' });
  }
  function busy(b, p) { b.disabled = true; b.classList.add('is-busy'); return p.then(function (v) { b.disabled = false; b.classList.remove('is-busy'); return v; }, function (e) { b.disabled = false; b.classList.remove('is-busy'); throw e; }); }

  /* ---------------------------------------------------------------- sign-in of the host */
  /* the three steps of a host (shared/live.js), with what belongs under them */
  function page(n, nodes, lead) {
    return el('section', { class: 'card stack room-in' }, EDULive.steps(n, nodes), lead === '' ? null : el('p', { class: 'muted small room-lead', text: tr(lead || 'live_p') }), R.isDemo ? el('p', { class: 'muted small', id: 'room-demo', text: tr('demo') }) : null);
  }
  function signin(mount, onHost, lead) {
    /* finding out whether this person is signed in can take some seconds: the steps are there meanwhile */
    mount.replaceChildren(page(1, [el('p', { text: tr('s1p') }), EDULive.moment()], lead));
    var dead = false, had = false, off = C.onTeacher(function (u) {
      if (dead) return; if (u) { if (!had) { had = true; onHost(u); } return; } had = false;
      var b = el('button', { type: 'button', class: 'btn btn-primary btn-lg', id: 'room-signin', text: tr('signin') });
      var box = page(1, [el('p', { text: tr('s1p') }), el('div', { class: 'row' }, b), el('p', { class: 'muted small', text: tr('signin_p') }), IN_APP && !C.isDemo ? el('p', { class: 'callout warning', text: tr('inapp') }) : null], lead);
      b.onclick = function () { busy(b, C.signInTeacher()).catch(function (e) { if (!e.cancelled) note(box, errText(e), true); }); };
      mount.replaceChildren(box);
    });
    return function () { dead = true; if (off) off(); };
  }

  /* ---------------------------------------------------------------- the host */
  function host(mount, o) {
    document.body.classList.add('room-on');                    /* hides what is only about playing without a room (class no-room) */
    var store = EDU.store(o.slug), code = null, stopWatch = null, dead = false, st = null, hidden = !!store.get('roomHide', false), rows = null, names = null, by = 'sum', due = 0, sentBoard = '', dealt = {}, sentCard = {}, want = null, box = null, panel = null, foot = null, chain = Promise.resolve();
    var failed = false;
    function fail(e) { failed = true; if (!dead && panel) note(panel, errText(e), true); }
    function well(x) { if (failed) { failed = false; var n = panel && panel.querySelector('.room-note.bad'); if (n) n.remove(); } return x; }      /* the next write arrived: the old message is no longer true */
    function queue(fn) { chain = chain.then(fn).then(well, fail); return chain; }      /* one write after the other, so an old board never lands on top of a new one */
    /* cards and boards: a write that is lost is not marked as sent, and is tried again by itself (5 times, then with the host's next step) */
    var tries = 0;
    function sure(fn, undo) { return queue(function () { return fn().then(function () { tries = 0; }, function (e) { undo(); if (tries++ < 5) setTimeout(function () { if (!dead && st) board(); }, 4000); throw e; }); }); }

    function first() {
      var c = store.get('room', null); if (c) return enter(c);
      var b = el('button', { type: 'button', class: 'btn btn-primary btn-lg', id: 'room-open', text: tr('open_room') }), bx = page(2, [o.first ? o.first() : null, el('div', { class: 'row' }, b), el('p', { class: 'muted small', text: tr('keep_note') })], o.lead);
      b.onclick = function () { note(bx, tr('opening')); var m = o.make(); if (!m) { note(bx, ''); return; }
        busy(b, R.host.create({ app: o.slug, title: o.title(), anon: !!o.anon, hours: m.hours || o.hours || 12, pub: m.pub, ask: m.ask, show: m.show || 'all', board: m.board || null })).then(function (c2) { store.set('room', c2); enter(c2); }, function (e) { note(bx, errText(e), true); }); };
      mount.replaceChildren(bx);
      R.host.purge().catch(function () { });
    }
    function enter(c) {
      code = c; rows = null; sentBoard = ''; sentCard = {}; dealt = store.get('deal', {}) || {};
      panel = el('section', { class: 'card room-panel', id: 'room-panel' }); box = el('div', { class: 'room-game', id: 'room-game' }); foot = el('div', { class: 'room-foot' }); mount.replaceChildren(panel, box, foot);
      if (stopWatch) stopWatch();
      stopWatch = R.host.watch(c, function (s) {
        /* the host has just chosen who sees the scores: news that left the server before that must not bring the old choice back */
        if (want) { if (s.room.show === want) want = null; else s.room.show = want; }
        st = s; twins(s.people); draw(); }, function (e) { if (e.code === 'not-found' || e.code === 'permission-denied') { forget(); first(); } else fail(e); });
    }
    function forget() { store.set('room', null); store.set('roomOwn', false); want = null; store.set('deal', {}); code = null; st = null; if (stopWatch) stopWatch(); stopWatch = null; }
    /* two people with one name: the later one gets a number, so scores and votes stay clear */
    var renamed = {};
    function twins(people) {
      var seen = {}; people.forEach(function (p) { seen[p.name.toLowerCase()] = (seen[p.name.toLowerCase()] || 0) + 1; }); var first1 = {};
      people.forEach(function (p) { var k = p.name.toLowerCase(); if (!first1[k]) { first1[k] = 1; return; } if (renamed[p.id]) return; renamed[p.id] = 1; var n = 2, base = Array.from(p.name).slice(0, 16).join(''); while (seen[(base + ' ' + n).toLowerCase()]) n++; seen[(base + ' ' + n).toLowerCase()] = 1; queue(function () { return R.host.change(code, p.id, { name: base + ' ' + n }); }); });
    }
    var api = {
      get code() { return code; }, t: tr,
      set: function (x) { return queue(function () { return R.host.set(code, x); }); },
      change: function (id, x) { return queue(function () { return R.host.change(code, id, x); }); },
      deal: function (map) { Object.keys(map).forEach(function (id) { dealt[id] = map[id]; }); store.set('deal', dealt); return cards(); },
      publish: function (r, n, b) { rows = r; names = n || null; by = b === 'avg' ? 'avg' : 'sum'; soon(); }
    };
    /* many answers arrive in the same second: one board for all of them (each board is read by every person in the room, and the free limit counts reads) */
    function soon() { if (due) return; due = setTimeout(function () { due = 0; if (!dead && st) board(); }, 1200); }
    function own(id) { if (!rows || st.room.show === 'none') return null; var r = rows.filter(function (x) { return x.id === id; })[0]; return st.room.show === 'own' && r ? r.score : null; }
    function cards() {
      var map = {}; st.people.forEach(function (p) { var v = { g: dealt[p.id] === undefined ? null : dealt[p.id], own: own(p.id) }, j = JSON.stringify(v); if (sentCard[p.id] === j || (sentCard[p.id] === undefined && v.g === null && v.own === null && !store.get('roomOwn', false))) return; sentCard[p.id] = j; if (v.own !== null) store.set('roomOwn', true); map[p.id] = v; });
      return Object.keys(map).length ? sure(function () { return R.host.cards(code, map); }, function () { Object.keys(map).forEach(function (id) { if (sentCard[id] === JSON.stringify(map[id])) sentCard[id] = ''; }); }) : chain;
    }
    function board() {
      if (!st) return chain; if (!rows) return cards(); var b = R.board(st.room.show, rows, names, by), j = JSON.stringify(b);
      if (j !== sentBoard) { sentBoard = j; sure(function () { return R.host.set(code, { board: b }); }, function () { if (sentBoard === j) sentBoard = ''; }); }
      return cards();
    }
    function setShow(v) { if (v === st.room.show) return; st.room.show = want = v; var b = rows ? R.board(v, rows, names, by) : { show: v }; sentBoard = JSON.stringify(b); queue(function () { return R.host.set(code, { show: v, board: b }); }); cards(); draw(); }

    function draw() {
      if (dead || !st) return; var r = st.room, at = document.activeElement, focus = at && (panel.contains(at) || foot.contains(at)) ? at.id : null, list = mount.querySelector('#room-people'), open = list ? list.open : st.people.length < 13;
      panel.setAttribute('aria-label', r.live ? EDULive.word('s2') : tr('ended')); var link = url(code), kids = [], tuck = foot.querySelector('#room-more'), low = o.tuck ? el('details', { class: 'room-more', id: 'room-more', open: tuck ? tuck.open : false }, el('summary', { id: 'room-manage', text: tr('manage') })) : null, msg = tr('wa_msg', { title: o.title(), code: code, url: link });
      if (r.live) {
        kids.push(EDULive.step(2, 'h2'));
        if (r.locked) kids.push(el('p', { class: 'callout', id: 'room-locked', text: tr('locked_p') }), el('div', { class: 'row' }, btn('room-unlock', 'unlock', '', function () { api.set({ locked: false }); })));
        else kids.push(el('div', { class: 'room-go' }, el('a', { class: 'btn btn-primary btn-lg', id: 'room-wa', target: '_blank', rel: 'noopener', href: EDU.waLink(msg), text: tr('wa_send') }),
          navigator.share ? btn('room-share', 'share', '', function () { navigator.share({ title: o.title(), text: msg }).catch(function () { }); }) : null, btn('room-copy', 'copy_link', '', function () { EDU.copy(link); })));
        kids.push(el('div', { class: 'room-top' }, r.locked ? null : qr(link), el('div', { class: 'room-code' },
          el('p', { class: 'small muted', text: tr('code_l') }), el('p', { class: 'room-num no-i18n', id: 'room-num', dir: 'ltr', text: code.slice(0, 3) + ' ' + code.slice(3) }), r.locked ? null : el('p', { class: 'small', text: tr('join_how') }))));
      } else kids.push(el('p', { class: 'callout warning', id: 'room-closed', text: tr('ended') }), el('div', { class: 'row' }, btn('room-new', 'open_room', 'btn-primary', function () { forget(); first(); if (o.onClose) o.onClose(); })));      /* a closed room is no dead end: the next one */
      if (!r.anon) {
        var tn = o.teams ? o.teams() : null;
        (low ? { push: function (x) { low.append(x); } } : kids).push(el('details', { class: 'room-people', id: 'room-people', open: open }, el('summary', { id: 'room-count', text: tr('people_n', { n: EDU.fmt(st.people.length) }) }),
          st.people.length ? el('ul', {}, st.people.map(function (p) {
            return el('li', {}, user(p.name, 'b'), tn ? el('select', { id: 'mv-' + p.id, 'aria-label': tr('move', { name: p.name }), onchange: function () { api.change(p.id, { team: Number(this.value) }); } }, tn.map(function (n, i) { return el('option', { value: i, selected: i === p.team, class: 'no-i18n', text: n }); })) : null,
              el('button', { type: 'button', class: 'btn btn-sm btn-ghost', 'aria-label': tr('remove', { name: p.name }), title: tr('remove', { name: p.name }), text: '✕', onclick: function () { if (confirm(tr('remove_q', { name: p.name }))) queue(function () { return R.host.remove(code, p.id); }); } }));
          })) : el('p', { class: 'muted', text: tr('none_yet') })));
      }
      if (o.scores !== false && !r.anon) {
        kids.push(el('div', { class: 'room-see' }, el('label', { for: 'room-show' }, el('b', { text: tr('see_h') })), el('select', { id: 'room-show', onchange: function () { setShow(this.value); } }, (tn ? ['all', 'teams', 'own', 'none'] : ['all', 'own', 'none']).map(function (v) { return el('option', { value: v, selected: v === r.show, text: tr('see_' + v) }); })),
          btn('room-hide', hidden ? 'show_mine' : 'hide_mine', 'btn-sm', function () { hidden = !hidden; store.set('roomHide', hidden); draw(); }), el('p', { class: 'small muted', text: tr('see_p') + ' ' + tr('share_note') })));
      }
      var end = el('div', { class: 'row room-end' }, r.live ? btn('room-lock', r.locked ? 'unlock' : 'lock', 'btn-sm', function () { api.set({ locked: !r.locked }); }) : null, r.live ? btn('room-end', 'end_room', 'btn-sm', function () { if (confirm(tr('end_q'))) queue(function () { return R.host.end(code); }); }) : null,
        btn('room-del', 'del', 'btn-sm btn-danger', function () { if (!confirm(tr('del_q'))) return; var c = code; busy(this, R.host.del(c)).then(function () { forget(); first(); if (o.onClose) o.onClose(); }, fail); }));
      if (low) { low.append(end); foot.replaceChildren(low); } else kids.push(end);
      var n = panel.querySelector('.room-note'); panel.replaceChildren.apply(panel, (n ? [n] : []).concat(kids)); if (focus && document.getElementById(focus)) document.getElementById(focus).focus();
      st.hidden = hidden; o.onState(st, api, box); if (rows) soon(); else cards();
    }
    var offIn = signin(mount, first, o.lead);
    EDU.onLang(function () { if (dead) return; if (st) draw(); else if (C) { offIn(); offIn = signin(mount, first, o.lead); } });
    return { stop: function () { dead = true; document.body.classList.remove('room-on'); offIn(); if (stopWatch) stopWatch(); }, redraw: draw };
  }

  /* ---------------------------------------------------------------- a person in the room */
  function player(mount, o) {
    document.body.classList.add('room-on');
    var code = codeNow(), dead = false, stopWatch = null, st = null, was = false, joining = false, box = el('div', { class: 'room-game', id: 'room-game' }), bar = null, store = EDU.store(o.slug);
    var api = { get code() { return code; }, t: tr, send: function (k, v) { return R.send(code, k, v); } };
    /* there is always a way on: the game without this room */
    function alone() { return btn('room-alone', o.alone ? 'alone' : 'live_back', '', function () { location.replace(location.pathname + location.search); }); }
    function message(key, isKey, wait, again) { mount.replaceChildren(el('section', { class: 'card stack room-in' }, el('p', { class: wait ? 'muted' : 'callout warning', id: 'room-msg', role: 'status', text: isKey === false ? key : tr(key) }), wait ? null : el('div', { class: 'row' }, again ? btn('room-again', 'live_retry', 'btn-primary', function () { location.reload(); }) : null, alone()))); }
    /* somebody who was in: the host took them out, or the room is no longer there (the code they came with was right, so nothing about the code) */
    function gone(key) { message(key); if (o.onGone) o.onGone(); }
    /* a room that is locked or full: said before somebody types a name */
    function hint() { var h = mount.querySelector('#room-hint'); if (!h || !st) return; var full = o.full ? o.full(st.room) : '', x = st.room.locked ? tr('e_locked') : full; if (h.dataset.x === x) return; h.dataset.x = x; h.replaceChildren(x ? el('p', { class: 'callout', text: x }) : '', x ? el('div', { class: 'row' }, alone()) : ''); h.hidden = !x; }
    function form(err) {
      var r = st.room, tn = r.pub && Array.isArray(r.pub.teams) ? r.pub.teams.slice(0, 10).map(String) : null, bx = el('section', { class: 'card stack room-in' }), name = el('input', { id: 'room-name', maxlength: '20', autocomplete: 'nickname', class: 'no-i18n', dir: 'auto', value: String(store.get('nick', '') || '') }), who = o.from ? o.from(r) : '';
      var team = 0, picks = tn ? el('div', { class: 'row room-teams', role: 'radiogroup', 'aria-label': tr('team_l') }, tn.map(function (n, i) { return el('label', { class: 'room-team' }, el('input', { type: 'radio', name: 'room-team', value: i, checked: i === 0, onchange: function () { team = i; } }), user(n, 'span')); })) : null;
      var b = el('button', { type: 'submit', class: 'btn btn-primary btn-lg', id: 'room-join', text: tr('join_btn') });
      var f = el('form', { class: 'stack', onsubmit: function (e) { e.preventDefault(); if (!R.normalizeName(name.value)) { note(bx, tr('e_name'), true); name.focus(); return; } joining = true; note(bx, ''); store.set('nick', name.value);
        busy(b, R.join(code, name.value, team)).then(function () { joining = false; }, function (x) { joining = false; note(bx, errText(x), true); }); } },
        line('h2', who ? 'invited' : 'invited_0', { name: who, title: o.from ? o.title() : r.title || o.title() }, { tabindex: '-1', id: 'room-invite' }), el('div', { id: 'room-hint', class: 'stack', hidden: true }), el('label', { for: 'room-name', text: tr('name_l') }), name, el('p', { class: 'small muted', text: o.nameNote || tr('name_p') }), tn ? el('p', { text: tr('team_l') }) : null, picks, el('div', { class: 'row' }, b), el('p', { class: 'small muted', text: tr('keep_note') }));
      bx.append(f); if (R.isDemo) bx.append(el('p', { class: 'muted small', text: tr('demo') })); mount.replaceChildren(bx); hint(); if (err) note(bx, err, true);
    }
    function draw() {
      if (dead || !st) return;
      if (!st.me) { bar = null; if (was) return gone('gone'); if (!st.room.live) return message('e_ended'); if (!joining && !mount.querySelector('#room-name')) form(); hint(); return; }
      was = true;
      if (!bar) { bar = el('div', { class: 'room-bar', role: 'group' }); mount.replaceChildren(bar, box); }
      bar.setAttribute('aria-label', tr('in_h', { name: st.me.name })); bar.replaceChildren(line('p', 'in_h', { name: st.me.name }, { id: 'room-me' }), st.room.live ? btn('room-leave', 'leave', 'btn-sm btn-ghost', function () { if (!confirm(tr('leave_q'))) return; R.leave(code).then(function () { stopWatch(); location.hash = ''; location.reload(); }, function (e) { note(mount, errText(e), true); }); }) : el('p', { class: 'badge', id: 'room-closed', text: tr('ended') }), st.room.live ? '' : alone());
      o.onState({ room: st.room, me: st.me, card: st.card ? st.card.g : null, own: st.card ? st.card.own : null, sent: st.sent }, api, box);
    }
    if (!code) { message('e_nf'); return { stop: function () { } }; }
    message('moment', true, true);
    stopWatch = R.watch(code, function (s) { if (s.room.app !== o.slug) { stopWatch(); return message('e_nf'); } st = s; draw(); }, function (e) { if (was && (e.code === 'not-found' || e.code === 'permission-denied')) return gone('e_ended'); message(errText(e), false, false, e.code === 'offline' || e.code === 'quota-exceeded'); }, o.light);
    EDU.onLang(function () { if (dead || !st) return; if (!st.me && !was) { mount.replaceChildren(); } draw(); });
    return { stop: function () { dead = true; document.body.classList.remove('room-on'); stopWatch(); } };
  }

  /* ---------------------------------------------------------------- scores */
  function bars(list, names, me) {
    var top = Math.max.apply(null, list.map(function (x) { return x.score; }).concat(1)), last = null, place = 0;
    return el('ol', { class: 'room-rows' }, list.map(function (x, i) { if (x.score !== last) { place = i + 1; last = x.score; } return el('li', { class: me && x.name === me.name && x.team === me.team ? 'mine' : '' }, el('span', { class: 'pl', text: EDU.fmt(place) }), user(x.name, 'b'), names && names[x.team] !== undefined ? user(names[x.team], 'span', 'tm') : null, el('span', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: { width: Math.max(2, Math.round(x.score / top * 100)) + '%' } })), el('span', { class: 'sc', text: EDU.fmt(x.score) })); }));
  }
  function teamBars(teams, by) { var f = by === 'avg' ? 'avg' : 'sum'; return bars(teams.filter(function (x) { return x.n; }).sort(function (a, b) { return b[f] - a[f]; }).map(function (x) { return { name: x.name, score: x[f] }; }), null, null); }
  function scores(room, me, own) {
    var b = room.board, out = el('section', { class: 'card stack room-scores', id: 'room-scores' });
    if (typeof own === 'number' && room.show === 'own') out.append(el('p', { class: 'room-own', id: 'room-own', text: tr('my_score', { n: EDU.fmt(own) }) }));
    if (b && b.show === room.show) { if (Array.isArray(b.teams)) out.append(el('h3', { text: tr('team_scores') }), teamBars(b.teams, b.by)); if (Array.isArray(b.rows)) out.append(el('h3', { text: tr('all_scores') }), bars(b.rows, b.teams ? b.teams.map(function (x) { return x.name; }) : null, me)); }
    if (b && b.show === room.show && ((b.rows && !b.rows.length) || (b.teams && !b.teams.some(function (x) { return x.n; })))) out.hidden = true;      /* nobody has a line in it yet: no empty headings */
    if (!out.children.length) out.append(el('p', { class: 'muted', id: 'room-noscore', text: tr('no_scores') })); return out;
  }
  function table(rows, names, by) {
    var b = R.board('all', rows, names, by), out = el('section', { class: 'card stack room-scores', id: 'room-table' });
    if (b.teams) out.append(el('h3', { text: tr('team_scores') }), teamBars(b.teams, b.by)); out.append(el('h3', { text: tr('all_scores') }), bars(b.rows, names)); return out;
  }
  window.EDURoomUI = { code: codeNow, url: url, qr: qr, host: host, player: player, scores: scores, table: table, signin: signin, errText: errText, tr: tr, note: note, user: user, line: line };
})();
