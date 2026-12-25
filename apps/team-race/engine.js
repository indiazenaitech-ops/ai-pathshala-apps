/* Team Race: everything that must be the same on every device. No DOM and no Math.random in here.
   window.RACE = questions from a seed, the link, the result code, reading a pasted chat, the ranking. */
(function () {
  'use strict';

  /* ---------- seeded generator (mulberry32) ---------- */
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
    return h >>> 0;
  }
  function Rng(text) {
    var a = hash(text);
    function next() {
      a = (a + 0x6D2B79F5) | 0;
      var x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    }
    var R = {
      int: function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
      pick: function (list) { return list[Math.floor(next() * list.length)]; },
      shuffle: function (list) { var b = list.slice(); for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(next() * (i + 1)), x = b[i]; b[i] = b[j]; b[j] = x; } return b; },
      some: function (list, n) { return R.shuffle(list).slice(0, n); }
    };
    return R;
  }

  /* ---------- pictures: 'e:<emoji>' (all from 2016 or older) or 's:<shape>' drawn by the page as SVG ---------- */
  var PICS = '🍎 🍌 🍇 🍉 🍍 🌽 🍄 🌵 🌻 🌙 ⭐ ⚡ 🔥 ⚽ 🎈 🎁 🔔 🔑 📎 💡 ⏰ 📷 🚗 🚲 🚀 🏠 🐘 🐟 🐢 🦋 🐧 🐸 🎸 👑 👓 🎩 📚 ☕ 🍕 🌈'.split(' ').map(function (x) { return 'e:' + x; });
  /* pairs that look alike but differ in form, never in colour only */
  var ALIKE = [['🔒', '🔓'], ['🙂', '🙃'], ['🔍', '🔎'], ['📁', '📂'], ['🌓', '🌗'], ['🔔', '🔕'], ['🔈', '🔊'], ['🕒', '🕘'], ['🐶', '🐱'], ['🌲', '🎄'], ['😀', '😎'], ['🐭', '🐰'], ['👆', '👇'], ['🚌', '🚲'], ['🌙', '🌓'], ['🐻', '🐼']]
    .map(function (p) { return ['e:' + p[0], 'e:' + p[1]]; });
  var FINE = [['arrow0', 'arrow90'], ['arrow0', 'arrow45'], ['arrow180', 'arrow135'], ['arrow270', 'arrow315'], ['half0', 'half180'], ['half0', 'half90'], ['dots3', 'dots4'], ['dots4', 'dots5'], ['hook', 'hookm'], ['flag', 'flagm'], ['poly5', 'poly6'], ['tri0', 'tri180'], ['ring', 'gap']]
    .map(function (p) { return ['s:' + p[0], 's:' + p[1]]; });
  /* pattern symbols: each has its own form and its own colour */
  var FORMS = ['circle', 'square', 'tri0', 'star', 'diamond', 'cross', 'heart', 'poly6'].map(function (x) { return 's:' + x; });

  function fourNumbers(R, a, near, banned) {
    var set = [a], tries = 0;
    near = R.shuffle(near);
    for (var i = 0; i < near.length && set.length < 4; i++) { var v = a + near[i]; if (v >= 0 && set.indexOf(v) < 0 && (banned || []).indexOf(v) < 0) set.push(v); }
    while (set.length < 4 && tries < 60) { tries++; var w = a + tries; if (set.indexOf(w) < 0 && (banned || []).indexOf(w) < 0) set.push(w); }
    var opts = R.shuffle(set);
    return { opts: opts, a: opts.indexOf(a) };
  }

  /* ---------- the eight kinds ---------- */
  var KINDS = [
    { id: 'odd', icon: '🔍', pts: 10 }, { id: 'count', icon: '👀', pts: 15 }, { id: 'sum', icon: '➕', pts: 10 }, { id: 'next', icon: '➡️', pts: 15 },
    { id: 'memory', icon: '📸', pts: 25 }, { id: 'order', icon: '🔢', pts: 25 }, { id: 'more', icon: '⚖️', pts: 10 }, { id: 'turned', icon: '🔄', pts: 20 }
  ];

  function odd(R, lv) {
    var cols = [3, 4, 5][lv], n = cols * cols, pair;
    if (lv === 0) pair = R.int(0, 2) ? R.some(PICS, 2) : R.pick(ALIKE.slice(8));
    else if (lv === 1) pair = R.int(0, 1) ? R.pick(ALIKE) : R.pick(FINE);
    else pair = R.int(0, 3) ? R.pick(FINE) : R.pick(ALIKE.slice(0, 8));
    if (R.int(0, 1)) pair = [pair[1], pair[0]];
    var a = R.int(0, n - 1), cells = [];
    for (var i = 0; i < n; i++) cells.push(i === a ? pair[1] : pair[0]);
    return { cols: cols, cells: cells, a: a };
  }

  function count(R, lv) {
    var cols = [4, 5, 6][lv], n = [12, 20, 30][lv], c = R.int([2, 4, 6][lv], [6, 9, 13][lv]), pics = R.some(PICS, 3 + lv), cells = [], i;
    for (i = 0; i < n; i++) cells.push(i < c ? pics[0] : pics[1 + R.int(0, pics.length - 2)]);
    var o = fourNumbers(R, c, lv ? [-3, -2, -1, 1, 2, 3] : [-2, -1, 1, 2, 3]);
    return { cols: cols, cells: R.shuffle(cells), target: pics[0], opts: o.opts, a: o.a };
  }

  function sum(R, lv) {
    var a, b, c, v, text, near = [-10, -3, -2, -1, 1, 2, 3, 10], type = R.int(0, 2);
    if (lv === 0) {
      if (type < 2) { a = R.int(2, 10); b = R.int(2, 10); v = a + b; text = a + ' + ' + b; } else { a = R.int(6, 18); b = R.int(2, Math.min(9, a - 1)); v = a - b; text = a + ' − ' + b; }
      near = [-3, -2, -1, 1, 2, 3];
    } else if (lv === 1) {
      if (type === 0) { a = R.int(12, 49); b = R.int(5, 39); v = a + b; text = a + ' + ' + b; }
      else if (type === 1) { a = R.int(21, 70); b = R.int(4, 19); v = a - b; text = a + ' − ' + b; }
      else { a = R.int(3, 10); b = R.int(2, 9); v = a * b; text = a + ' × ' + b; near = [-a, a, -b, b, -1, 1, 2]; }
    } else {
      if (type === 0) { a = R.int(6, 12); b = R.int(4, 9); c = R.int(2, 9); v = a * b + c; text = a + ' × ' + b + ' + ' + c; near = [-10, -a, a, -b, b, -1, 1, 10]; }
      else if (type === 1) { a = R.int(45, 95); b = R.int(12, 38); c = R.int(3, 9); v = a - b + c; text = a + ' − ' + b + ' + ' + c; near = [-10, -2 * c, -1, 1, 2, 10]; }
      else { b = R.int(3, 9); v = R.int(4, 12); a = b * v; text = a + ' ÷ ' + b; near = [-3, -2, -1, 1, 2, 3]; }
    }
    var o = fourNumbers(R, v, near);
    return { text: text, opts: o.opts, a: o.a };
  }

  function next(R, lv) {
    var seq = [], i, o, ans, type = R.int(0, 9);
    if (type < 5) {                                    /* forms that repeat, shown at least twice */
      var pats = [['AB', 'ABC', 'AAB', 'ABB'], ['ABC', 'AAB', 'ABB', 'AABB', 'ABAC'], ['ABCD', 'AABC', 'ABAC', 'ABBC', 'AABB']][lv], p = R.pick(pats), f = R.some(FORMS, 4), len = p.length * 2 + R.int(0, p.length - 1);
      if (len < 5) len += 2;
      for (i = 0; i <= len; i++) seq.push(f['ABCD'.indexOf(p[i % p.length])]);
      ans = seq.pop(); var opts = R.shuffle(f);
      return { seq: seq, opts: opts, a: opts.indexOf(ans) };
    }
    if (type === 5) {                                  /* an arrow that keeps turning */
      var step = lv === 2 ? R.pick([45, 315, 135, 225]) : R.pick([90, 270]), at = R.int(0, 3) * 90;
      for (i = 0; i < 6; i++) seq.push('s:arrow' + ((at + step * i) % 360));
      ans = seq.pop(); var all = [0, 90, 180, 270].map(function (d) { return 's:arrow' + ((d + +ans.slice(7)) % 360); });
      all = R.shuffle(all); return { seq: seq, opts: all, a: all.indexOf(ans) };
    }
    var banned = [], d, s, k = lv === 0 ? 0 : R.int(0, lv === 1 ? 2 : 3);
    if (k === 0) {                                     /* the same step each time */
      d = R.int(2, [5, 9, 13][lv]); s = R.int(1, [9, 20, 40][lv]);
      var down = lv > 0 && R.int(0, 1); if (down) s = s + d * 5;
      for (i = 0; i < 5; i++) seq.push(s + (down ? -d : d) * i);
      ans = seq[4] + (down ? -d : d);
    } else if (k === 1) {                              /* times two or three */
      d = lv === 2 && R.int(0, 1) ? 3 : 2; s = R.int(1, d === 3 ? 4 : 6);
      for (i = 0; i < 5; i++) seq.push(s * Math.pow(d, i));
      if (d === 3) seq.pop();
      ans = seq[seq.length - 1] * d; d = ans - seq[seq.length - 1]; banned = [ans - 1, ans - s];
    } else if (k === 2) {                              /* the step grows by one or two */
      d = R.int(1, 3); s = R.int(1, 10); var g = R.int(1, lv), v = s;
      for (i = 0; i < 5; i++) { seq.push(v); v += d + g * i; }
      ans = v; d = seq[4] - seq[3]; banned = [seq[4] + d];
    } else {                                           /* add the last two */
      var x = R.int(1, 4), y = x + R.int(1, 4); seq = [x, y];
      for (i = 0; i < 4; i++) seq.push(seq[i] + seq[i + 1]);
      ans = seq[5] + seq[4]; d = 3; banned = [seq[5] * 2];
    }
    o = fourNumbers(R, ans, [-Math.abs(d), Math.abs(d), -3, -2, -1, 1, 2, 3, 4], banned);
    return { seq: seq, opts: o.opts, a: o.a };
  }

  function memory(R, lv) {
    var n = lv === 0 ? 4 : lv === 1 ? 5 : R.int(6, 7), row = R.some(PICS, n), opts = R.shuffle(row);
    return { row: row, ms: [2600, 3400, 4600][lv], opts: opts, a: row.map(function (x) { return opts.indexOf(x); }) };
  }

  function order(R, lv) {
    var n = [6, 9, 12][lv], nums = [], i;
    if (lv === 0) for (i = 1; i <= n; i++) nums.push(i);
    else while (nums.length < n) { i = R.int(1, lv === 1 ? 30 : 99); if (nums.indexOf(i) < 0) nums.push(i); }
    nums = R.shuffle(nums);
    var a = nums.map(function (_, j) { return j; }).sort(function (p, q) { return nums[p] - nums[q]; });
    return { cols: lv === 2 ? 4 : 3, nums: nums, a: a };
  }

  /* answers of 'more': 0 = A, 1 = both the same, 2 = B */
  function more(R, lv) {
    var mode = R.pick(['dots', 'dots', 'sum', 'scale']), same = R.int(0, 3) === 0, x, y, A, B;
    function cells(n) { var c = []; for (var i = 0; i < 20; i++) c.push(i); return R.some(c, n); }
    if (mode === 'dots') {
      x = R.int([3, 5, 8][lv], [8, 11, 14][lv]); y = same ? x : x + R.int([2, 1, 1][lv], [4, 3, 2][lv]) * (R.int(0, 1) && x > 6 ? -1 : 1);
      A = cells(x); B = cells(y);
      if (R.int(0, 1)) { var z = A; A = B; B = z; z = x; x = y; y = z; }
    } else {
      var hi = [9, 20, 45][lv], parts = mode === 'scale' ? [R.int(1, 3), R.int(1, 3)] : [2, 2];
      var make = function (n, total) { var out = [], left = total; for (var i = n; i > 1; i--) { var q = R.int(1, left - (i - 1)); out.push(q); left -= q; } out.push(left); return R.shuffle(out); };
      x = R.int(6, hi); y = same ? x : Math.max(4, x + R.pick([-3, -2, -1, 1, 2, 3])); if (!same && y === x) y = x + 1;
      A = make(parts[0], x); B = make(parts[1], y);
      if (A.length === B.length && A.slice().sort().join() === B.slice().sort().join()) { A = make(3, x); B = [y]; if (mode === 'sum') { A = make(2, x); B = make(3, y); } }
    }
    return { mode: mode, A: A, B: B, a: x > y ? 0 : x === y ? 1 : 2 };
  }

  /* ---------- turned shapes: lists of [x, y] squares ---------- */
  function norm(c) {
    var mx = Math.min.apply(null, c.map(function (p) { return p[0]; })), my = Math.min.apply(null, c.map(function (p) { return p[1]; }));
    return c.map(function (p) { return [p[0] - mx, p[1] - my]; }).sort(function (p, q) { return p[1] - q[1] || p[0] - q[0]; });
  }
  function turn(c, n) { for (var i = 0; i < n; i++) c = c.map(function (p) { return [-p[1], p[0]]; }); return norm(c); }
  function flip(c) { return norm(c.map(function (p) { return [-p[0], p[1]]; })); }
  function key(c) { return norm(c).join(';'); }
  function turnKey(c) { return [0, 1, 2, 3].map(function (n) { return key(turn(c, n)); }).sort()[0]; }
  function shape(R, n, any) {
    for (;;) {
      var c = [[0, 0]], has = { '0,0': 1 };
      while (c.length < n) { var p = R.pick(c), d = R.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), q = [p[0] + d[0], p[1] + d[1]]; if (!has[q]) { has[q] = 1; c.push(q); } }
      c = norm(c);
      if (c.some(function (s) { return s[0] > 3 || s[1] > 3; })) continue;
      if (any) return c;
      if (turnKey(c) === turnKey(flip(c))) continue;                                              /* its mirror picture must be another shape */
      if (key(c) === key(turn(c, 2))) continue;                                                   /* and all four turns must look different */
      return c;
    }
  }
  function turned(R, lv) {
    var ref = shape(R, [4, 5, 6][lv] + R.int(0, 1)), right = turn(ref, R.int(1, 3)), mirrors = [1, 2, 3][lv], opts = [right];
    R.some([0, 1, 2, 3], mirrors).forEach(function (n) { opts.push(turn(flip(ref), n)); });
    while (opts.length < 4) {                                                                     /* the rest are other shapes of the same size */
      var other = turn(shape(R, ref.length, true), R.int(0, 3)), k = turnKey(other);
      if (k !== turnKey(ref) && k !== turnKey(flip(ref)) && opts.every(function (x) { return turnKey(x) !== k; })) opts.push(other);
    }
    opts = R.shuffle(opts);
    return { ref: ref, opts: opts, a: opts.map(key).indexOf(key(right)) };
  }

  var MAKE = [odd, count, sum, next, memory, order, more, turned];
  function question(kind, level, text) { var q = MAKE[kind](Rng(text), level); q.k = kind; return q; }

  /* ---------- a race: what the link carries ---------- */
  var ROUNDS = [3, 5, 8], PLAY = 30000, BREAK = 7000, MAXQ = 31, NONE = 7, V = 1;
  var DROP = /[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2028\u2029\u2060-\u206f\ufeff🏁·•|<>]/gu;
  function clean(s, n) {
    s = typeof s === 'string' ? s.slice(0, 400).replace(/[\r\n\t]/g, ' ').replace(DROP, '').replace(/\s+/g, ' ').trim() : '';
    if (s.normalize) s = s.normalize('NFC');
    var list; try { list = Array.from(new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s), function (x) { return x.segment; }); } catch (e) { list = Array.from(s); }
    var out = ''; for (var i = 0; i < list.length && i < n && (out + list[i]).length <= n * 3; i++) out += list[i];
    return out.trim();
  }
  function whole(x, lo, hi) { return typeof x === 'number' && Math.floor(x) === x && x >= lo && x <= hi; }
  /* g = { seed, n rounds, lv, mask of kinds, teams: [] (everyone for themselves) or 2 to 6 names ('' = built-in name), at: start in seconds or 0, no } */
  function toLink(g) {
    var teams = g.teams.some(Boolean) ? g.teams : g.teams.length;
    return EDU.pack([V, g.seed, g.n, g.lv, g.mask, teams, g.at || 0, g.no || 1]);
  }
  function fromLink(str) {
    if (typeof str !== 'string' || str.length > 3000 || !/^[\w-]+$/.test(str)) return null;
    var x = EDU.unpack(str);
    if (!Array.isArray(x) || x[0] !== V || !whole(x[1], 0, 4294967295) || ROUNDS.indexOf(x[2]) < 0 || !whole(x[3], 0, 2) || !whole(x[4], 1, 255)) return null;
    var t = x[5], teams = [];
    if (whole(t, 0, 6) && t !== 1) for (var i = 0; i < t; i++) teams.push('');
    else if (Array.isArray(t) && t.length >= 2 && t.length <= 6) teams = t.map(function (s) { return clean(s, 20); });
    else return null;
    return { seed: x[1], n: x[2], lv: x[3], mask: x[4], teams: teams, at: whole(x[6], 1, 99999999999) ? x[6] : 0, no: whole(x[7], 1, 999) ? x[7] : 1 };
  }
  /* which kind comes in which round: a new mix for every race, no kind twice before all were used */
  function plan(g) {
    var on = [], out = [], i = 0; for (var k = 0; k < 8; k++) if (g.mask & (1 << k)) on.push(k);
    while (out.length < g.n) {
      var part = Rng(g.seed + '|plan|' + i++).shuffle(on);
      if (out.length && part.length > 1 && part[0] === out[out.length - 1]) part.push(part.shift());
      out = out.concat(part);
    }
    return out.slice(0, g.n);
  }
  function ask(g, round, i) { var k = plan(g)[round]; return question(k, g.lv, g.seed + '|' + round + '|' + i); }
  function tryOut(g, i) { var p = plan(g); return question(p[i % p.length], g.lv, g.seed + '|try|' + i); }

  /* where a race is that began at t0: every round is 7 seconds of getting ready and 30 seconds of playing */
  function phase(n, t0, now) {
    if (now < t0) return { p: 'wait', left: t0 - now };
    var r = Math.floor((now - t0) / (PLAY + BREAK)), at = (now - t0) % (PLAY + BREAK);
    if (r >= n) return { p: 'done' };
    return at < BREAK ? { p: 'ready', r: r, left: BREAK - at } : { p: 'play', r: r, left: PLAY + BREAK - at };
  }

  /* ---------- the result code: 2 signs race, 1 team and practice, 1 per round (right answers), 3 check ---------- */
  var ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  function b32(n, len) { var s = ''; for (var i = 0; i < len; i++) { s = ABC[n & 31] + s; n >>>= 5; } return s; }
  function raceId(seed) { return b32(hash('race|' + seed), 2); }
  function nameKey(s) { var k = String(s); if (k.normalize) k = k.normalize('NFC'); return k.toLowerCase().replace(/[\ufe00-\ufe0f\u20e3]/g, '').replace(/[^\p{L}\p{N}\p{M}]/gu, ''); }
  function check(seed, body, name) { return b32(hash(seed + '|' + body + '|' + nameKey(name)), 3); }
  function points(g, counts) { var p = plan(g); return counts.map(function (c, i) { return c * KINDS[p[i]].pts; }); }
  function add(list) { return list.reduce(function (a, b) { return a + b; }, 0); }
  function code(g, name, team, counts, practice) {
    var body = raceId(g.seed) + b32((team === null ? NONE : team) + (practice ? 8 : 0), 1) + counts.map(function (c) { return b32(Math.min(MAXQ, c), 1); }).join('');
    return body + check(g.seed, body, name);
  }
  function fixCode(s) { return s.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1'); }
  /* → { team, practice, counts, pts, total } or null when the code does not fit this race and name */
  function readCode(g, str, name) {
    var c = fixCode(String(str)); if (c.length !== g.n + 6 || c.slice(0, 2) !== raceId(g.seed)) return null;
    var body = c.slice(0, -3); if (check(g.seed, body, name) !== c.slice(-3)) return null;
    var x = ABC.indexOf(c[2]), team = x & 7, counts = body.slice(3).split('').map(function (s) { return ABC.indexOf(s); });
    if (team === NONE ? g.teams.length > 0 : team >= g.teams.length) return null;
    var p = points(g, counts);
    return { code: c, team: team === NONE ? null : team, practice: !!(x & 8), counts: counts, pts: p, total: add(p) };
  }
  function line(g, name, team, teamName, counts, practice, word) {
    return '🏁 ' + name + (team === null ? '' : ' · ' + teamName) + ' · ' + add(points(g, counts)) + ' · ' + code(g, name, team, counts, practice) + (practice ? ' (' + word + ')' : '');
  }

  /* ---------- reading a pasted chat (any app, any language) ---------- */
  function readChat(text, games) {
    text = String(text).slice(0, 400000).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/[\u00a0\u202f]/g, ' ').replace(/\r\n?/g, '\n');
    var good = [], bad = [], re = /[·•|]\s*(\d{1,5})\s*[·•|]\s*([0-9A-Za-z]{2,24})(?![0-9A-Za-z])/g, m, from = 0, spans = [];
    while ((m = re.exec(text))) {
      var before = text.slice(Math.max(from, m.index - 260), m.index), flag = before.lastIndexOf('🏁');
      if (flag >= 0) before = before.slice(flag + 2); else before = before.slice(before.replace(/\s+$/, '').lastIndexOf('\n') + 1);
      from = re.lastIndex; spans.push([m.index - before.length - (flag >= 0 ? 3 : 0), from]);
      var show = (before + text.slice(m.index, from)).replace(/\s+/g, ' ').trim(), c = fixCode(m[2]), id = c.slice(0, 2);
      if (flag < 0 && (c.length < 9 || !/\d/.test(m[2]))) continue;                                 /* not a result line at all */
      var g = games.filter(function (x) { return raceId(x.seed) === id; })[0];
      if (!g) { bad.push({ line: show, why: [9, 11, 14].indexOf(c.length) < 0 ? 'cut' : 'other' }); continue; }
      if (c.length !== g.n + 6) { bad.push({ line: show, why: 'cut' }); continue; }
      var solo = ABC.indexOf(c[2]) % 8 === NONE, part = before.trim();
      if (!solo) part = part.replace(/\s*[·•|][^·•|]*$/, '');
      part = part.replace(/\s+/g, ' ').trim();
      /* the name ends the text before the points; without the flag sign other words may stand before it, so try shorter and shorter ends */
      var names = [part]; for (var i = 0; i < part.length; i++) if (/[\s:>)\]]/.test(part[i])) names.push(part.slice(i + 1).trim());
      var hit = null, nm = '';
      for (i = 0; i < names.length && !hit; i++) if (names[i] && names[i].length <= 100) { hit = readCode(g, c, names[i]); nm = names[i]; }
      if (!hit || hit.total !== +m[1]) { bad.push({ line: show, why: 'code' }); continue; }
      if (hit.practice) { bad.push({ line: show, why: 'practice' }); continue; }
      hit.name = clean(nm, 24); hit.seed = g.seed; hit.line = show; good.push(hit);
    }
    /* flag lines that hold no complete ending */
    text.split('\n').reduce(function (pos, ln) {
      var f = ln.indexOf('🏁'), at = pos + f;
      if (f >= 0 && /[·•|]/.test(ln.slice(f)) && !spans.some(function (s) { return at >= s[0] - 2 && at < s[1]; })) bad.push({ line: ln.slice(f + 2).replace(/\s+/g, ' ').trim().slice(0, 160), why: 'cut' });
      return pos + ln.length + 1;
    }, 0);
    return { good: good, bad: bad };
  }
  function person(e) { return (nameKey(e.name) || e.name) + '|' + (e.team === null ? '-' : e.team); }
  /* puts new lines into the results that are already there. A race's results: { got: [entry], over: { code+name: 'in' | 'out' } } */
  function merge(races, read) {
    var out = { fresh: 0, again: 0, bad: read.bad.slice() }, seen = {};
    read.good.forEach(function (e) {
      var r = races.filter(function (x) { return x.g.seed === e.seed; })[0], id = e.code + nameKey(e.name);
      if (seen[id]) { out.again++; return; }
      seen[id] = 1;
      if (r.over[id] === 'out') { out.bad.push({ line: e.line, why: 'out', id: id, seed: e.seed }); return; }
      if (r.got.some(function (x) { return x.code + nameKey(x.name) === id; })) return;
      if (r.over[id] !== 'in' && r.got.some(function (x) { return person(x) === person(e); })) { out.bad.push({ line: e.line, why: 'same', id: id, seed: e.seed }); return; }
      r.got.push(e); out.fresh++;
    });
    return out;
  }

  /* ---------- ranking ---------- */
  function rank(list, val) {
    list.sort(function (a, b) { return b[val] - a[val]; });
    list.forEach(function (x, i) { x.rank = i && list[i - 1][val] === x[val] ? list[i - 1].rank : i + 1; });
    return list;
  }
  function teamScore(totals, by) {
    if (!totals.length) return 0;
    if (by === 'sum') return add(totals);
    if (by === 'three') return add(totals.slice().sort(function (a, b) { return b - a; }).slice(0, 3));
    return Math.round(add(totals) / totals.length * 10) / 10;
  }
  /* races: [{ g, got }]; the scores of a team in each race are added up */
  function teams(races, count, by) {
    var list = [];
    for (var t = 0; t < count; t++) {
      var score = 0, played = 0, ids = {};
      races.forEach(function (r) { var tot = r.got.filter(function (e) { return e.team === t; }).map(function (e) { ids[person(e)] = 1; return e.total; }); played += tot.length; score += teamScore(tot, by); });
      list.push({ team: t, score: Math.round(score * 10) / 10, people: Object.keys(ids).length, played: played });
    }
    return rank(list.filter(function (x) { return x.played; }), 'score').concat(list.filter(function (x) { return !x.played; }));
  }
  function people(races) {
    var by = {}, list = [];
    races.forEach(function (r) {
      var seen = {};
      r.got.forEach(function (e) {
        var id = person(e); seen[id] = (seen[id] || 0) + 1; var n = seen[id]; if (n > 1) id += '#' + n;
        if (!by[id]) { by[id] = { id: id, name: e.name + (n > 1 ? ' (' + n + ')' : ''), team: e.team, total: 0, races: 0 }; list.push(by[id]); }
        by[id].total += e.total; by[id].races++;
      });
    });
    return rank(list, 'total');
  }
  function bestPerRound(r) {
    return plan(r.g).map(function (k, i) {
      var top = r.got.reduce(function (m, e) { return Math.max(m, e.pts[i]); }, 0);
      return { kind: k, top: top, names: top ? r.got.filter(function (e) { return e.pts[i] === top; }).map(function (e) { return e.name; }) : [] };
    });
  }

  window.RACE = {
    KINDS: KINDS, ROUNDS: ROUNDS, PLAY: PLAY, BREAK: BREAK, MAXQ: MAXQ, PICS: PICS, ALIKE: ALIKE, FINE: FINE, FORMS: FORMS,
    hash: hash, Rng: Rng, question: question, plan: plan, ask: ask, tryOut: tryOut, phase: phase, clean: clean, toLink: toLink, fromLink: fromLink,
    raceId: raceId, nameKey: nameKey, code: code, readCode: readCode, points: points, add: add, line: line, readChat: readChat, merge: merge, teams: teams, people: people, bestPerRound: bestPerRound
  };
})();
