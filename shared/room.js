/* AI Pathshala Apps: window.EDURoom, live rooms for the team games and Live Survey.
 *
 * Load after cloud-mock.js and cloud.js. A HOST signs in with Google (EDUCloud.signInTeacher) and opens a room with a 6-digit code.
 * PEOPLE open the page with #room=<code>: no account. What each may read or write is decided by firebase/firestore.rules (rooms/{code});
 * Demo mode (localhost, file://, ?mock=1) keeps the same data in this browser and applies the same rules (allow() below), so tabs of one
 * browser play together and nothing goes online.
 *
 *   rooms/{code}         what everybody in the room may see: pub (the game), board (scores or results the host shows), show, ask, locked
 *   people/{uid}         name + team: the host and that person
 *   sent/{uid}_{k}       one answer per person and step k: the host and that person
 *   cards/{uid}          from the host to ONE person (secret word, captain's key, own score): only that person and the host
 *   slips/{hash}_{k}     anonymous answers (rooms made with anon: true): no name, no id, no time in them; only the host reads them
 *
 * EDURoom.on                                   false until the owner has published the rules (LIVE in shared/live.js)
 * EDURoom.host.create({app, title, anon, hours, pub, show, ask, board}) → Promise<code>
 * EDURoom.host.watch(code, cb({room, people, sent, slips}), onError) → stop()     people: [{id, name, team, at}], sent: [{id, k, v, at}], slips: [{k, v}]
 * EDURoom.host.set(code, {pub, board, show, ask, locked, title}) · .cards(code, {uid: value}) · .change(code, uid, {team, name}) · .remove(code, uid)
 * EDURoom.host.end(code) · .del(code) · .list(app) → [{code, title, app, at, closeAt, live}] · .purge()
 * EDURoom.join(code, name, team) → Promise<{id}> · EDURoom.watch(code, cb({room, me, card, sent}), onError, light) → stop() · EDURoom.send(code, k, value) · .leave(code) · .who() → Promise<id>
 * EDURoom.anon.watch(code, cb({room, done:{k:true}}), onError) → stop() · EDURoom.anon.send(code, k, value)
 * EDURoom.board(show, rows, names, by) → what the host's page may publish for that choice (see there)
 * room = {code, app, title, anon, live, locked, ask, show, pub, board, closeAt}. pub, board, card and v are plain values (JSON).
 * Errors: Error with .code of EDUCloud.ERRORS ('session-locked', 'session-ended', 'not-found', 'name-taken', 'permission-denied', 'offline', ...). */
(function () {
  'use strict';
  var C = window.EDUCloud, M = window.EDUCloudMock;
  if (!C || !M || window.EDURoom) return;
  var U = M.util, DEMO = C.isDemo || !C._room, FB = C._room, HOUR = 3600000, DAY = 24 * HOUR;
  var SHOW = ['all', 'teams', 'own', 'none'];
  function err(code, msg) { return U.cloudError(code, msg); }
  function now() { return C.now(); }
  if (!DEMO && FB.clock) FB.clock();         /* a round starts at the same moment on every phone, also on one with a wrong clock */
  function json(v) { return JSON.stringify(v === undefined ? null : v); }
  function parse(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  function codeOk(c) { c = String(c || '').replace(/\D/g, ''); return /^\d{6}$/.test(c) ? c : null; }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function sha(s) { return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(hex); }

  /* ================================================================== two stores with the same five functions
     user(side) → Promise<uid>; get(side, path); find(side, coll, owner); watch(side, path or coll, cb(value), onError) → stop(); write(side, ops)
     ops: [{op: 'new'|'set'|'change'|'del', at: path, data}]; times are ms numbers here; NOW = the server's time. side: 'host'|'guest'|'survey' */
  var NOW = { now: 1 };
  var TIMES = { createdAt: 1, closeAt: 1, expireAt: 1, joinedAt: 1, at: 1 };

  /* ---------------------------------------------------------------- Demo mode */
  function demoStore() {
    var P = 'edu.roommock.', subs = [], mem = {}, LS = null, bc = null, ver = null;
    try { LS = window.localStorage; LS.setItem(P + '_', '1'); LS.removeItem(P + '_'); } catch (e) { LS = null; }
    function read(p) { var s = LS ? LS.getItem(P + p) : mem[p]; return s ? parse(s) : null; }
    function put(p, v) { if (LS) { try { LS.setItem(P + p, json(v)); } catch (e) { throw err('unknown', 'Demo storage is full.'); } } else mem[p] = json(v); }
    function drop(p) { if (LS) LS.removeItem(P + p); else delete mem[p]; }
    function keys(pre) { var out = [], i, k; if (LS) { for (i = 0; i < LS.length; i++) { k = LS.key(i); if (k.indexOf(P + pre) === 0) out.push(k.slice(P.length)); } } else for (k in mem) if (k.indexOf(pre) === 0) out.push(k); return out.sort(); }
    function tabId(name) { try { var v = sessionStorage.getItem(P + name); if (!v) { v = name + '-' + U.rid(16); sessionStorage.setItem(P + name, v); } return v; } catch (e) { return mem['id' + name] || (mem['id' + name] = name + '-' + U.rid(16)); } }
    var teacher = null; C.onTeacher(function (x) { teacher = x; });
    function uidOf(side) { if (side === 'host') { if (!teacher) throw err('permission-denied', 'Please sign in first.'); return teacher.uid; } return tabId(side); }
    try { bc = new BroadcastChannel('edu.roommock'); bc.onmessage = fire; } catch (e) { bc = null; }
    window.addEventListener('storage', function (e) { if (e.key && e.key.indexOf(P) === 0) fire(); });
    var timer = null; function fire() { if (!timer) timer = setTimeout(function () { timer = null; subs.slice().forEach(function (s) { s.look(); }); }, 10); }
    setInterval(function () { if (!subs.length || !LS) return; var v = LS.getItem(P + 'ver'); if (v !== ver) { ver = v; fire(); } }, 700);

    function live(r) { return !!r && r.state === 'open' && Date.now() < r.closeAt; }
    /* the same decisions as firebase/firestore.rules, rooms/{code} */
    function allow(side, uid, act, p, d, hash) {
      var x = p.split('/'), r = read('rooms/' + x[1]), own = side === 'host' && !!r && r.owner === uid, old = read(p), me = read('rooms/' + x[1] + '/people/' + uid);
      if (x.length === 2) {
        if (act === 'get') return !r || live(r) || own || !!me;
        if (act === 'new') return side === 'host' && !r && d.owner === uid && d.closeAt < Date.now() + 15 * DAY;
        if (act === 'change') return own && !Object.keys(d).some(function (k) { return /^(owner|app|anon|createdAt|closeAt|expireAt)$/.test(k); }) && (r.state === 'open' || !d.state || d.state === 'ended');
        return own;
      }
      var id = x[3], mine = side !== 'host' && (id === uid || id.indexOf(uid + '_') === 0);
      if (act === 'get') return own || (x[2] === 'slips' ? !!hash && id.indexOf(hash + '_') === 0 : mine);
      if (act === 'list') return own;
      if (act === 'del') return own || (mine && x[2] !== 'slips' && (x[2] !== 'sent' || !live(r)));
      if (x[2] === 'people') return act === 'new' ? mine && !old && !r.anon && live(r) && !r.locked && r.gone.indexOf(uid) < 0 && d.team >= 0 && d.team <= 9 : own;
      if (x[2] === 'cards') return own;
      if (act !== 'new' || old || !live(r) || r.ask.indexOf(d.k) < 0 || String(d.v).length > (x[2] === 'slips' ? 20000 : 2000)) return false;
      return x[2] === 'sent' ? mine && !r.anon && !!me && id === uid + '_' + d.k : !!hash && r.anon && !r.locked && id === hash + '_' + d.k;
    }
    function no() { return err('permission-denied', 'Not allowed.'); }
    function hashOf(side, p) { return side === 'survey' && p.indexOf('/slips/') > 0 ? sha(uidOf(side) + p.split('/')[1] + p.slice(p.lastIndexOf('_') + 1)) : Promise.resolve(null); }
    var later = function (fn) { return new Promise(function (res) { setTimeout(res, 5); }).then(fn); };
    return {
      user: function (side) { return later(function () { return uidOf(side); }); },
      get: function (side, p) { return hashOf(side, p).then(function (h) { if (!allow(side, uidOf(side), 'get', p, null, h)) throw no(); return read(p); }); },
      find: function (side, coll, owner) { return later(function () { uidOf(side); return keys(coll + '/').filter(function (k) { return k.split('/').length === 2 && read(k).owner === owner; }).map(function (k) { return Object.assign({ _id: k.split('/')[1] }, read(k)); }); }); },
      all: function (side, p) { return later(function () { if (!allow(side, uidOf(side), 'list', p + '/x')) throw no(); return keys(p + '/').map(function (k) { return Object.assign({ _id: k.split('/').pop() }, read(k)); }); }); },
      watch: function (side, p, cb, bad) {
        var last, dead = false, list = p.split('/').length % 2 === 1, s = { look: function () {
          if (dead) return; var v;
          try { var uid = uidOf(side); if (!allow(side, uid, list ? 'list' : 'get', list ? p + '/x' : p)) throw no(); v = list ? keys(p + '/').map(function (k) { return Object.assign({ _id: k.split('/').pop() }, read(k)); }) : read(p); } catch (e) { stop(); bad(e); return; }
          var j = json(v); if (j !== last) { last = j; cb(v); } } };
        function stop() { dead = true; var i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); }
        subs.push(s); setTimeout(s.look, 5); return stop;
      },
      write: function (side, ops) {
        return Promise.all(ops.map(function (o) { return hashOf(side, o.at); })).then(function (hs) {
          var uid = uidOf(side);
          ops.forEach(function (o, i) { if (!allow(side, uid, o.op === 'set' ? 'set' : o.op, o.at, o.data || {}, hs[i])) throw no(); });
          ops.forEach(function (o) {
            if (o.op === 'del') return drop(o.at);
            var d = o.op === 'change' ? Object.assign({}, read(o.at), o.data) : Object.assign({}, o.data); for (var k in d) if (d[k] === NOW) d[k] = Date.now(); put(o.at, d);
          });
          ver = Date.now() + U.rid(4); if (LS) LS.setItem(P + 'ver', ver); if (bc) bc.postMessage(1); fire();
        });
      }
    };
  }

  /* ---------------------------------------------------------------- Firebase */
  function cloudStore() {
    function to(d) { var o = {}; for (var k in d) o[k] = d[k] === NOW ? FB.ST() : (TIMES[k] && typeof d[k] === 'number' ? FB.TS(d[k]) : d[k]); return o; }
    function from(snap) { if (!snap.exists) return null; var d = snap.data({ serverTimestamps: 'estimate' }), o = {}; for (var k in d) o[k] = TIMES[k] ? FB.ms(d[k]) : d[k]; return o; }
    function many(qs) { return qs.docs.map(function (x) { return Object.assign({ _id: x.id }, from(x)); }); }
    function side(s) { return FB[s](); }
    function fail(e) { throw FB.mapError(e); }
    return {
      user: function (s) { return side(s).then(function (x) { return x.uid; }); },
      get: function (s, p) { return side(s).then(function (x) { return FB.timeout(x.db.doc(p).get()); }).then(from).catch(fail); },
      find: function (s, coll, owner) { return side(s).then(function (x) { return FB.timeout(x.db.collection(coll).where('owner', '==', owner).get()); }).then(many).catch(fail); },
      all: function (s, p) { return side(s).then(function (x) { return FB.timeout(x.db.collection(p).get()); }).then(many).catch(fail); },
      watch: function (s, p, cb, bad) {
        var off = null, dead = false, list = p.split('/').length % 2 === 1;
        side(s).then(function (x) {
          if (dead) return;
          off = list ? x.db.collection(p).onSnapshot(function (q) { if (!dead) cb(many(q)); }, function (e) { if (!dead) bad(FB.mapError(e)); })
            : x.db.doc(p).onSnapshot(function (d) { if (!dead) cb(from(d)); }, function (e) { if (!dead) bad(FB.mapError(e)); });
        }, function (e) { if (!dead) bad(e); });
        return function () { dead = true; if (off) off(); };
      },
      write: function (s, ops) {
        return side(s).then(function (x) {
          return FB.commitOps(x.db, ops.map(function (o) {
            return function (b) { var r = x.db.doc(o.at); if (o.op === 'del') b.delete(r); else if (o.op === 'change') b.update(r, to(o.data)); else b.set(r, to(o.data)); };
          }));
        }).catch(fail);
      }
    };
  }
  var D = DEMO ? demoStore() : cloudStore();

  /* ================================================================== the same for both */
  function roomOf(code, r) { return r && { code: code, app: r.app, title: r.title, anon: r.anon, live: r.state === 'open' && now() < r.closeAt, locked: r.locked, ask: r.ask, show: r.show, pub: parse(r.pub), board: parse(r.board), closeAt: r.closeAt }; }
  function need(code) { var c = codeOk(code); if (!c) throw err('not-found', 'No room with this code.'); return c; }
  function start(fn) { return Promise.resolve().then(fn); }
  function fields(x) {
    var d = {};
    ['pub', 'board'].forEach(function (k) { if (k in x) { d[k] = json(x[k]); if (d[k].length > 100000) throw err('invalid-input', 'Too much text for one room.'); } });
    if ('show' in x) { if (SHOW.indexOf(x.show) < 0) throw err('invalid-input', 'show'); d.show = x.show; }
    if ('ask' in x) d.ask = [].concat(x.ask || []).slice(0, 10); if ('locked' in x) d.locked = !!x.locked;
    if ('title' in x) d.title = String(x.title || '').slice(0, 150);
    return d;
  }
  var KEEP = {};      /* code → the room's expireAt: every document in a room carries the same one */
  function keepOf(side, c) { return KEEP[c] ? Promise.resolve(KEEP[c]) : D.get(side, 'rooms/' + c).then(function (r) { if (!r) throw err('not-found', 'No room with this code.'); return (KEEP[c] = r.expireAt); }); }

  var host = {
    create: function (o) {
      return D.user('host').then(function (uid) {
        var t = now(), f = fields({ title: o.title, pub: o.pub, board: o.board, show: o.show || 'all', ask: o.ask, locked: false }), tries = 0;
        var d = Object.assign({ owner: uid, app: o.app, anon: !!o.anon, state: 'open', gone: [], createdAt: NOW, closeAt: t + Math.min(o.hours || 12, 14 * 24) * HOUR, expireAt: t + 30 * DAY }, f);
        function go() {
          var code = String(100000 + (window.crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
          return D.write('host', [{ op: 'new', at: 'rooms/' + code, data: d }]).then(function () { return code; }, function (e) {
            /* a code that is taken is refused like any other write: look, and try another one */
            if (e.code !== 'permission-denied' || ++tries > 4) throw e;
            return D.get('host', 'rooms/' + code).then(function (r) { if (r) return go(); throw e; }, function (x) { if (x.code === 'permission-denied') return go(); throw x; });
          });
        }
        return go();
      });
    },
    watch: function (code, cb, onError) {
      var c = codeOk(code), st = { room: undefined, people: null, sent: null, slips: null }, offs = [], dead = false;
      function bad(e) { if (!dead) { stop(); (onError || function () { })(e); } }
      function out() { if (dead || st.room === undefined) return; if (st.room && (st.room.anon ? !st.slips : !(st.people && st.sent))) return; cb({ room: st.room, people: st.people || [], sent: st.sent || [], slips: st.slips || [] }); }
      function stop() { dead = true; offs.forEach(function (f) { f(); }); }
      if (!c) { setTimeout(function () { bad(err('not-found', 'No room with this code.')); }, 0); return stop; }
      var p = 'rooms/' + c, begun = false;
      offs.push(D.watch('host', p, function (r) {
        if (!r) return bad(err('not-found', 'No room with this code.'));
        KEEP[c] = r.expireAt; st.room = roomOf(c, r);
        if (!begun) {
          begun = true;
          if (r.anon) offs.push(D.watch('host', p + '/slips', function (l) { st.slips = l.map(function (x) { return { k: x.k, v: parse(x.v), id: x._id }; }).sort(function (a, b) { return a.id < b.id ? -1 : 1; }).map(function (x) { return { k: x.k, v: x.v }; }); out(); }, bad));
          else {
            offs.push(D.watch('host', p + '/people', function (l) { st.people = l.map(function (x) { return { id: x._id, name: x.name, team: x.team, at: x.joinedAt }; }).sort(function (a, b) { return a.at - b.at || (a.id < b.id ? -1 : 1); }); out(); }, bad));
            offs.push(D.watch('host', p + '/sent', function (l) { st.sent = l.map(function (x) { return { id: x.uid, k: x.k, v: parse(x.v), at: x.at }; }).sort(function (a, b) { return a.at - b.at; }); out(); }, bad));
          }
        }
        out();
      }, bad));
      return stop;
    },
    set: function (code, x) { return start(function () { return D.write('host', [{ op: 'change', at: 'rooms/' + need(code), data: fields(x) }]); }); },
    cards: function (code, map) {
      return start(function () { var c = need(code); return keepOf('host', c).then(function (keep) { return D.write('host', Object.keys(map).map(function (id) { return map[id] === null ? { op: 'del', at: 'rooms/' + c + '/cards/' + id } : { op: 'set', at: 'rooms/' + c + '/cards/' + id, data: { v: json(map[id]), expireAt: keep } }; })); }); });
    },
    change: function (code, id, x) { return start(function () { var d = {}; if ('team' in x) d.team = x.team | 0; if ('name' in x) d.name = U.normalizeName(x.name); return D.write('host', [{ op: 'change', at: 'rooms/' + need(code) + '/people/' + id, data: d }]); }); },
    /* taken out for good: the same device cannot join this room again */
    remove: function (code, id) {
      return start(function () {
        var c = need(code), p = 'rooms/' + c;
        return Promise.all([D.get('host', p), D.all('host', p + '/sent')]).then(function (r) {
          return D.write('host', [{ op: 'change', at: p, data: { gone: r[0].gone.concat(id).slice(-200) } }, { op: 'del', at: p + '/people/' + id }, { op: 'del', at: p + '/cards/' + id }]
            .concat(r[1].filter(function (x) { return x.uid === id; }).map(function (x) { return { op: 'del', at: p + '/sent/' + x._id }; })));
        });
      });
    },
    end: function (code) { return start(function () { return D.write('host', [{ op: 'change', at: 'rooms/' + need(code), data: { state: 'ended', ask: [] } }]); }); },
    del: function (code) {
      return start(function () {
        var c = need(code), p = 'rooms/' + c;
        return Promise.all(['people', 'sent', 'cards', 'slips'].map(function (n) { return D.all('host', p + '/' + n).then(function (l) { return l.map(function (x) { return { op: 'del', at: p + '/' + n + '/' + x._id }; }); }); }))
          .then(function (r) { var ops = [].concat.apply([], r); return ops.length ? D.write('host', ops) : null; }).then(function () { return D.write('host', [{ op: 'del', at: p }]); });
      });
    },
    list: function (app) {
      return D.user('host').then(function (uid) { return D.find('host', 'rooms', uid); }).then(function (l) {
        return l.filter(function (r) { return !app || r.app === app; }).map(function (r) { return { code: r._id, title: r.title, app: r.app, at: r.createdAt, closeAt: r.closeAt, expireAt: r.expireAt, live: r.state === 'open' && now() < r.closeAt }; }).sort(function (a, b) { return b.at - a.at; });
      });
    },
    /* rooms past their 30 days are deleted when their host comes back */
    purge: function () { return host.list().then(function (l) { return l.filter(function (r) { return r.expireAt < now(); }).reduce(function (p, r) { return p.then(function () { return host.del(r.code); }); }, Promise.resolve()); }); }
  };

  /* why a room does not take somebody: the rules only say no */
  function why(side, c, e) {
    if (e.code !== 'permission-denied') throw e;
    return D.get(side, 'rooms/' + c).then(function (r) {
      if (!r) throw err('not-found', 'No room with this code.');
      if (r.state !== 'open' || now() >= r.closeAt) throw err('session-ended', 'This room is closed.');
      if (r.locked) throw err('session-locked', 'The host has locked the room.');
      throw e;
    }, function () { throw err('session-ended', 'This room is closed.'); });
  }
  function join(code, name, team) {
    return start(function () {
      var c = need(code), n = U.normalizeName(name); if (!n) throw err('invalid-input', 'Please type a name.');
      return D.user('guest').then(function (uid) {
        var p = 'rooms/' + c + '/people/' + uid;
        return D.get('guest', p).then(function (me) {
          if (me) return { id: uid };
          return keepOf('guest', c).then(function (keep) { return D.write('guest', [{ op: 'new', at: p, data: { name: n, team: Math.max(0, Math.min(9, team | 0)), joinedAt: NOW, expireAt: keep } }]); }).then(function () { return { id: uid }; });
        });
      }).catch(function (e) { return why('guest', c, e); });
    });
  }
  /* cb gets me === null for somebody who has not joined (or was taken out), sent = the steps this device has answered here */
  /* light: many steps one after the other (a board game): only the steps that are open when the page opens are looked up, not every new one (each look is a paid read) */
  function watch(code, cb, onError, light) {
    var looked = false, c = codeOk(code), st = { room: undefined, me: undefined, card: null }, sent = {}, offs = [], dead = false;
    function stop() { dead = true; offs.forEach(function (f) { f(); }); }
    function bad(e) { if (dead) return; if (e.code === 'permission-denied' && st.room) { st.room.live = false; return out(); } stop(); (onError || function () { })(e.code === 'permission-denied' ? err('session-ended', 'This room is closed.') : e); }
    function out() { if (!dead && st.room !== undefined && st.me !== undefined) cb({ room: st.room, me: st.me, card: st.card, sent: sent }); }
    if (!c) { setTimeout(function () { bad(err('not-found', 'No room with this code.')); }, 0); return stop; }
    D.user('guest').then(function (uid) {
      if (dead) return; var p = 'rooms/' + c, cardOff = null, seen = {};
      offs.push(D.watch('guest', p, function (r) {
        if (!r) return bad(err('not-found', 'No room with this code.'));
        KEEP[c] = r.expireAt; st.room = roomOf(c, r); out();
        /* after a reload: which of the open steps has this device answered already? */
        if (st.me && !(light && looked)) { looked = true; r.ask.forEach(function (k) { if (seen[k]) return; seen[k] = 1; if (k in sent) return; D.get('guest', p + '/sent/' + uid + '_' + k).then(function (x) { if (x) { sent[k] = parse(x.v); out(); } }, function () { }); }); }
      }, bad));
      offs.push(D.watch('guest', p + '/people/' + uid, function (m) {
        st.me = m && { id: uid, name: m.name, team: m.team };
        if (m && !cardOff) { cardOff = D.watch('guest', p + '/cards/' + uid, function (x) { st.card = x && parse(x.v); out(); }, function () { }); offs.push(cardOff);
          if (st.room) { looked = true; st.room.ask.forEach(function (k) { seen[k] = 1; D.get('guest', p + '/sent/' + uid + '_' + k).then(function (x) { if (x && !(k in sent)) { sent[k] = parse(x.v); out(); } }, function () { }); }); } }
        out();
      }, bad));
      offs.push(onSend(function (cc, k, v) { if (cc === c) { sent[k] = v; out(); } }));
    }).catch(bad);
    return stop;
  }
  var sendLs = []; function onSend(fn) { sendLs.push(fn); return function () { sendLs = sendLs.filter(function (x) { return x !== fn; }); }; }
  function send(code, k, value) {
    return start(function () {
      var c = need(code), v = json(value); if (v.length > 2000) throw err('invalid-input', 'Too long.');
      return D.user('guest').then(function (uid) { return keepOf('guest', c).then(function (keep) { return D.write('guest', [{ op: 'new', at: 'rooms/' + c + '/sent/' + uid + '_' + k, data: { uid: uid, k: k, v: v, at: NOW, expireAt: keep } }]); }); })
        .then(function () { sendLs.forEach(function (f) { f(c, k, value); }); });
    });
  }
  /* the id of this device in every room (the same after leaving and coming back) */
  function who() { return D.user('guest'); }
  function leave(code) {
    return start(function () { var c = need(code), p = 'rooms/' + c; return D.user('guest').then(function (uid) { return D.write('guest', [{ op: 'del', at: p + '/people/' + uid }]); }); });
  }

  /* ---------------------------------------------------------------- anonymous answers */
  function slip(c, k) { return D.user('survey').then(function (uid) { return sha(uid + c + k); }).then(function (h) { return 'rooms/' + c + '/slips/' + h + '_' + k; }); }
  var anon = {
    watch: function (code, cb, onError) {
      var c = codeOk(code), room, done = {}, seen = {}, off = function () { }, off2, dead = false;
      function stop() { dead = true; off(); off2(); }
      function out() { if (!dead && room) cb({ room: room, done: done }); }
      function bad(e) { if (dead) return; if (e.code === 'permission-denied' && room) { room.live = false; return out(); } stop(); (onError || function () { })(e.code === 'permission-denied' ? err('session-ended', 'This survey is closed.') : e); }
      off2 = onSend(function (cc, k) { if (cc === c) { done[k] = true; out(); } });
      if (!c) { setTimeout(function () { bad(err('not-found', 'No room with this code.')); }, 0); return stop; }
      off = D.watch('survey', 'rooms/' + c, function (r) {
        if (!r) return bad(err('not-found', 'No room with this code.'));
        KEEP[c] = r.expireAt; var fresh = r.ask.filter(function (k) { return !seen[k]; });
        /* ask first which of the open steps this device has answered, so an answered question never flashes up as open */
        Promise.all(fresh.map(function (k) { seen[k] = 1; return slip(c, k).then(function (p) { return D.get('survey', p); }).then(function (x) { if (x) done[k] = true; }, function () { }); })).then(function () { room = roomOf(c, r); out(); });
      }, bad);
      return stop;
    },
    send: function (code, k, value) {
      return start(function () {
        var c = need(code), v = json(value); if (v.length > 20000) throw err('invalid-input', 'Too long.');
        return Promise.all([slip(c, k), keepOf('survey', c)]).then(function (r) { return D.write('survey', [{ op: 'new', at: r[0], data: { k: k, v: v, expireAt: r[1] } }]); })
          .then(function () { sendLs.forEach(function (f) { f(c, k, value); }); }, function (e) { return why('survey', c, e); });
      });
    }
  };

  /* Who sees what. rows = [{id, name, team, score}], names = team names (or null without teams).
     Returns {show, rows?, teams?}: everything a phone gets. 'own' and 'none' carry no scores: for 'own' the host's page also sends each
     person their own line with host.cards(); for 'none' nothing leaves the host's page. */
  function board(show, rows, names, by) {      /* by: 'avg' ranks teams by points per person, else by the sum */
    var o = { show: show, by: by === 'avg' ? 'avg' : 'sum' }, list = rows.slice().sort(function (a, b) { return b.score - a.score; });
    if (names && (show === 'all' || show === 'teams')) o.teams = names.map(function (n, i) { var m = rows.filter(function (r) { return r.team === i; }), s = m.reduce(function (a, r) { return a + r.score; }, 0); return { i: i, name: n, n: m.length, sum: s, avg: m.length ? Math.round(s / m.length * 10) / 10 : 0 }; });
    if (show === 'all') o.rows = list.map(function (r) { return { name: r.name, team: r.team, score: r.score }; });
    return o;
  }

  window.EDURoom = {
    on: DEMO || window.EDU_ROOMS === true, isDemo: DEMO, SHOW: SHOW,
    host: host, join: join, watch: watch, send: send, leave: leave, who: who, anon: anon, board: board, codeOk: codeOk, normalizeName: U.normalizeName
  };
})();
