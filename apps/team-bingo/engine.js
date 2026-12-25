/* Team Bingo: the rules, with no page code. A link carries { v, s: seed, p: pack, z: size, g: goal, o: own lines }.
   Every device works out the same card from the link and the player's name, in every language: cards hold line numbers, not words.
   Do not change the hash, the shuffle or V1_LINES: cards already printed or sent would no longer fit their game. */
(function (root) {
  'use strict';
  const PACKS = ['people', 'meet', 'office', 'fest', 'own'], SIZES = [3, 4, 5], GOALS = ['line', 'two', 'corners', 'full'];
  const V1_LINES = 40;                                  // cards of version 1 use the first 40 lines of a built-in set
  const NEED = { 3: 9, 4: 16, 5: 24 };                  // own lines needed for a card of this size
  const ABC = '23456789BCDFGHJKMNPQRSTVWXYZ';           // no vowels (no accidental words), no 0/O, 1/I/L
  const CORNERS = 100, FULL = 101, MAX_OWN = 40, OWN_LEN = 45, NAME_LEN = 30;
  const HIDDEN = /[\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g;

  const cut = (s, n) => Array.from(s).slice(0, n).join('').trim();
  /* text typed by people: one line, tidy spaces, a length limit */
  const clean = (s, n) => cut(String(typeof s === 'string' || typeof s === 'number' ? s : '').replace(/[\u202a-\u202e\u2066-\u2069\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim(), n);
  const cleanName = (s) => clean(String(s === undefined || s === null ? '' : s).replace(/🎯|👥/gu, ' '), NAME_LEN);
  /* the same name for the game: "  ASHA   k " = "Asha K" */
  const key = (s) => String(s).normalize('NFKC').replace(HIDDEN, '').replace(/\ufe0f/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

  function hash(str) {                                  // FNV-1a over UTF-16 units, then a final mix
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h = Math.imul(h ^ (c & 255), 16777619); h = Math.imul(h ^ (c >>> 8), 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
    return h >>> 0;
  }
  function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function ownLines(text) {
    const seen = new Set(), out = [];
    for (const raw of String(text || '').slice(0, 20000).split(/\r?\n/)) { const s = clean(raw, OWN_LEN), k = key(s); if (!s || !k || seen.has(k)) continue; seen.add(k); out.push(s); if (out.length === MAX_OWN) break; }
    return out;
  }
  function newSeed() { const a = new Uint32Array(6); crypto.getRandomValues(a); return Array.from(a, (x) => ABC[x % ABC.length]).join(''); }
  function make(pack, size, goal, own, seed) { const g = { v: 1, s: seed || newSeed(), p: PACKS.indexOf(pack), z: size, g: GOALS.indexOf(goal) }; if (pack === 'own') g.o = own.join('\n'); return check(g); }
  /* anything unpacked from a link: a complete game, or null */
  function check(x) {
    if (!x || typeof x !== 'object' || x.v !== 1 || typeof x.s !== 'string' || !/^[2-9B-Z]{4,12}$/.test(x.s) || !Number.isInteger(x.p) || !PACKS[x.p] || !SIZES.includes(x.z) || !Number.isInteger(x.g) || !GOALS[x.g]) return null;
    const g = { v: 1, s: x.s, p: x.p, z: x.z, g: x.g, pack: PACKS[x.p], goal: GOALS[x.g], own: null };
    if (g.pack === 'own') { if (typeof x.o !== 'string') return null; g.own = ownLines(x.o); if (g.own.length < NEED[g.z]) return null; g.o = g.own.join('\n'); }
    g.count = g.own ? g.own.length : V1_LINES;
    g.id = [1, g.s, g.p, g.z, g.g, g.own ? hash(g.o).toString(36) : ''].join('|');
    return g;
  }
  const bare = (g) => { const o = { v: 1, s: g.s, p: g.p, z: g.z, g: g.g }; if (g.own) o.o = g.o; return o; };

  /* the card: size x size line numbers, row by row; -1 = the free square in the middle (not on 4 x 4, which has no middle) */
  function card(g, name) {
    const r = rng(hash('card|' + g.id + '|' + key(name))), a = Array.from({ length: g.count }, (_, i) => i), n = g.z * g.z, free = n % 2 ? (n - 1) / 2 : -1;
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
    const out = []; let k = 0; for (let i = 0; i < n; i++) out.push(i === free ? -1 : a[k++]);
    return out;
  }
  /* line ids: rows 0.., then columns, then the two diagonals; CORNERS; FULL */
  function cells(z, id) {
    const L = Array.from({ length: z }, (_, i) => i);
    if (id === FULL) return Array.from({ length: z * z }, (_, i) => i);
    if (id === CORNERS) return [0, z - 1, z * (z - 1), z * z - 1];
    if (id < z) return L.map((i) => id * z + i);
    if (id < 2 * z) return L.map((i) => i * z + id - z);
    return L.map((i) => (id === 2 * z ? i * z + i : i * z + z - 1 - i));
  }
  function claims(g) {
    if (g.goal === 'corners') return [[CORNERS]]; if (g.goal === 'full') return [[FULL]];
    const ids = Array.from({ length: 2 * g.z + 2 }, (_, i) => i); if (g.goal === 'line') return ids.map((i) => [i]);
    const out = []; ids.forEach((a) => ids.forEach((b) => { if (a < b) out.push([a, b]); })); return out;
  }
  const squares = (z, ids) => { const s = new Set(), free = z % 2 ? (z * z - 1) / 2 : -1; ids.forEach((id) => cells(z, id).forEach((c) => { if (c !== free) s.add(c); })); return [...s].sort((a, b) => a - b); };
  /* the first goal that is complete, or null; has(cell) says whether a square is ticked */
  const reached = (g, has) => claims(g).find((ids) => squares(g.z, ids).every(has)) || null;
  const missing = (g, has) => Math.min(...claims(g).map((ids) => squares(g.z, ids).filter((c) => !has(c)).length));

  function code(g, name, ids) { let h = hash('code|' + g.id + '|' + key(name) + '|' + ids.join('+')), s = ''; for (let i = 0; i < 4; i++) { s += ABC[h % ABC.length]; h = Math.floor(h / ABC.length); } return s; }
  const find = (g, name, c) => claims(g).find((ids) => code(g, name, ids) === c) || null;

  /* what the host typed or pasted: { name, code, ids, people }. Any language: only the name and the code are used. */
  function read(g, text) {
    let s = String(text || '').slice(0, 4000).replace(/[\u202a-\u202e\u2066-\u2069\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim(), people = [], tag = false;
    const m = /🎯\s*BINGO/iu.exec(s) || /(^|\s)BINGO(?=\s)/.exec(s); if (m) { s = s.slice(m.index + m[0].length).trim(); tag = true; }
    const w = s.lastIndexOf('👥'); if (w >= 0) { people = s.slice(w + 2).split('/').map((x) => clean(x, 20)); s = s.slice(0, w).trim(); }
    const all = [...s.matchAll(/(^|[^\p{L}\p{M}\p{N}])([2-9B-DF-HJKMNP-TV-Z]{4})(?![\p{L}\p{M}\p{N}])/giu)], last = all[all.length - 1];
    if (last) {
      const c = last[2].toUpperCase(), pre = s.slice(0, last.index + last[1].length).trim(), stops = []; for (let i = 0; i < pre.length; i++) if (pre[i] === ',' || pre[i] === '،') stops.push(i);
      for (const p of [...stops.map((i) => pre.slice(0, i)), pre]) { const n = cleanName(p), ids = key(n) && find(g, n, c); if (ids) return { name: n, code: c, ids, people }; }
      if (tag || stops.length) { const n = cleanName(stops.length > 1 ? pre.slice(0, stops[stops.length - 2]) : stops.length ? pre.slice(0, stops[0]) : pre); if (key(n)) return { name: n, code: c, ids: null, people }; }
    }
    if (tag && s.includes(',')) s = s.slice(0, s.indexOf(','));
    return { name: key(cleanName(s)) ? cleanName(s) : '', code: '', ids: null, people };
  }
  /* people needed when one colleague may fill two squares, plus the player */
  const players = (z, goal) => { const n = z * z - (z % 2); return Math.ceil((goal === 'line' ? z : goal === 'two' ? 2 * z : goal === 'corners' ? 4 : n) / 2) + 1; };

  /* live rooms: the card belongs to the person's id in the room, so a reload or a new name does not change it */
  const PLACE = [5, 3, 2], points = (place) => PLACE[place] || 1, MAX_TRY = 10;
  const cardFor = (g, id) => card(g, 'live:' + id);
  /* what a phone sent: { m: ticked squares, w: the name in each of them } */
  function claim(g, x) {
    const out = { m: [], w: {} }, n = g.z * g.z, m = x && Array.isArray(x.m) ? x.m : [], w = x && Array.isArray(x.w) ? x.w : [];
    m.slice(0, n).forEach((i, k) => { if (Number.isInteger(i) && i >= 0 && i < n && !out.m.includes(i)) { out.m.push(i); out.w[i] = clean(w[k], 20); } });
    return out;
  }
  /* the best full goal among the ticked squares: { ids, miss: its lines that are not in known }; known = null: nothing to compare with; null = no goal is full */
  function best(g, cells, ticked, known) {
    let b = null; claims(g).forEach((ids) => { const q = squares(g.z, ids); if (!q.every((i) => ticked.includes(i))) return; const miss = known ? q.map((i) => cells[i]).filter((n) => !known.includes(n)) : []; if (!b || miss.length < b.miss.length) b = { ids, miss }; });
    return b;
  }

  root.BINGO = { PACKS, SIZES, GOALS, NEED, CORNERS, FULL, MAX_OWN, OWN_LEN, V1_LINES, clean, cleanName, key, ownLines, newSeed, make, check, bare, card, cells, claims, squares, reached, missing, code, find, read, players, points, MAX_TRY, cardFor, claim, best };
})(typeof window === 'undefined' ? globalThis : window);
